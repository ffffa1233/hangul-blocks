#!/usr/bin/env python3
"""문장 은행 84개의 미국식/영국식 내장 음성을 미리 생성한다.

기기 TTS에 영국식 음성이 없어도 앱 안에서 영국식이 나도록, 문장별 mp3를
base64로 담은 voices-us.js / voices-uk.js 를 만든다. 재생 시점에 억양별로
한 번만 불러오므로 첫 화면 로딩에는 포함되지 않는다.

음성: Kokoro-82M (Apache-2.0) — 미국식 af_heart(en-us), 영국식 bf_emma(en-gb).
문장을 추가/수정하면 이 스크립트를 다시 돌려 음성 파일을 재생성해야 한다.
문장 id가 바뀌면 옛 음성은 버려진다.

준비:
  pip install kokoro-onnx
  모델 파일(kokoro-v1.0.onnx, voices-v1.0.bin)을 받아 경로를 넘긴다.
  https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)
  ffmpeg 필요 (mp3 인코딩).

사용:
  python3 tools/make-voices.py --model /path/kokoro-v1.0.onnx \
      --voices /path/voices-v1.0.bin [--cache /path/wav-cache]
"""
import argparse
import base64
import json
import math
import os
import struct
import subprocess
import sys
import wave

APP_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ACCENTS = [
    # (파일, 전역 변수, Kokoro 보이스, 음소 언어, 표시 이름)
    ("voices-us.js", "PSVoiceUS", "af_heart", "en-us", "미국식 내장 음성 (Kokoro af_heart)"),
    ("voices-uk.js", "PSVoiceUK", "bf_emma", "en-gb", "영국식 내장 음성 (Kokoro bf_emma)"),
]


def load_sentences():
    out = subprocess.check_output(
        ["node", "-e",
         "const d=require(process.argv[1]);"
         "process.stdout.write(JSON.stringify(d.SENTENCES.map(s=>({id:s.id,text:s.text}))))",
         os.path.join(APP_DIR, "data.js")],
        text=True)
    sentences = json.loads(out)
    ids = [s["id"] for s in sentences]
    if len(ids) != len(set(ids)):
        raise SystemExit("문장 id 중복")
    return sentences


def word_fractions(kokoro, text, lang):
    """단어별 시작 위치를 전체 길이 대비 비율로 추정한다 (A-B 구간 재생용).

    음소 개수가 단어 길이보다 실제 발화 시간에 가깝고, 쉼표 뒤 쉼도 더한다.
    음소 단어 수가 원문 단어 수와 다르면 글자 수로 대신한다.
    """
    words = text.split()
    phonemes = kokoro.tokenizer.phonemize(text, lang).split()
    if len(phonemes) == len(words):
        weights = [max(1, len(p.strip(".,;:!?"))) for p in phonemes]
    else:
        weights = [max(1, len(w.strip(".,;:!?"))) for w in words]
    for i, w in enumerate(words):
        if w.endswith((",", ";", ":")):
            weights[i] += 2
        elif w.endswith((".", "!", "?")) and i < len(words) - 1:
            weights[i] += 3
    total = float(sum(weights))
    fractions, acc = [], 0.0
    for weight in weights:
        fractions.append(round(acc / total, 3))
        acc += weight
    return fractions


def normalize(samples):
    """클립마다 음량을 맞춘다: RMS 목표 -20dBFS, 피크 0.89 이하."""
    rms = math.sqrt(float((samples.astype("float64") ** 2).mean())) or 1.0
    gain = min(0.1 / rms, 0.89 / max(1e-6, float(abs(samples).max())))
    return samples * gain


def write_wav(path, samples, sample_rate):
    ints = [max(-32767, min(32767, int(s * 32767))) for s in samples]
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sample_rate)
        w.writeframes(struct.pack("<%dh" % len(ints), *ints))


def encode_mp3_base64(wav_path):
    mp3 = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", wav_path,
         "-codec:a", "libmp3lame", "-b:a", "32k", "-ac", "1", "-f", "mp3", "-"])
    return "data:audio/mpeg;base64," + base64.b64encode(mp3).decode()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--voices", required=True)
    ap.add_argument("--cache", default="")
    args = ap.parse_args()
    if args.cache:
        os.makedirs(args.cache, exist_ok=True)

    from kokoro_onnx import Kokoro
    kokoro = Kokoro(args.model, args.voices)
    sentences = load_sentences()
    print(f"문장 {len(sentences)}개", flush=True)

    def generate(sentence, voice, lang, speed):
        """캐시에 있으면 재사용하고, 없으면 생성한다. (경로, 길이초) 반환."""
        wav_path = os.path.join(args.cache or "/tmp",
                                f"{voice}-{sentence['id']}-{speed:.2f}.wav")
        if args.cache and os.path.exists(wav_path):
            with wave.open(wav_path) as w:
                return wav_path, w.getnframes() / w.getframerate()
        samples, sample_rate = kokoro.create(
            sentence["text"], voice=voice, speed=speed, lang=lang)
        samples = normalize(samples)
        write_wav(wav_path, samples, sample_rate)
        return wav_path, len(samples) / sample_rate

    for filename, global_name, voice, lang, label in ACCENTS:
        clips = {}
        total_dur = 0.0
        for i, s in enumerate(sentences):
            words = len(s["text"].split())
            wav_path, duration = generate(s, voice, lang, 1.0)
            wpm = words / (duration / 60)
            # 기본 속도는 중앙값 185wpm으로 섀도잉 모델로는 빠르다.
            # 클립마다 155wpm 근처로 맞추되, 과한 속도 조절은 음질을 해쳐 제한한다.
            if not 140 <= wpm <= 175:
                speed = min(1.1, max(0.7, round(155 / wpm, 2)))
                wav_path, duration = generate(s, voice, lang, speed)
                wpm = words / (duration / 60)
            if not 110 <= wpm <= 200:
                print(f"  ! {s['id']} 속도 {wpm:.0f}wpm ({duration:.1f}s)", flush=True)
            clips[s["id"]] = {
                "d": round(duration, 2),
                "w": word_fractions(kokoro, s["text"], lang),
                "a": encode_mp3_base64(wav_path),
            }
            total_dur += duration
            if (i + 1) % 10 == 0 or i + 1 == len(sentences):
                print(f"{voice}: {i + 1}/{len(sentences)}", flush=True)
        header = (
            "// 미리 생성한 내장 음성 — tools/make-voices.py 로 재생성한다. 직접 고치지 말 것.\n"
            f"// {label}. Kokoro-82M, Apache-2.0 "
            "(https://huggingface.co/hexgrad/Kokoro-82M).\n"
            f"// 문장 {len(clips)}개, 총 {total_dur:.0f}초, mp3 32kbps mono base64.\n")
        body = json.dumps({"voice": label, "clips": clips}, ensure_ascii=False,
                          separators=(",", ":"))
        path = os.path.join(APP_DIR, filename)
        with open(path, "w", encoding="utf-8") as f:
            f.write(header)
            f.write(f"window.{global_name}={body};\n")
        print(f"{filename}: {os.path.getsize(path) / 1e6:.2f}MB, 총 {total_dur:.0f}초",
              flush=True)


if __name__ == "__main__":
    main()
