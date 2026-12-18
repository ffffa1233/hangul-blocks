'use strict';
const L = window.PSLogic, D = window.PSData;
const $ = id => document.getElementById(id);
const store = {
  get(k, fb) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch { return fb; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let custom = L.sanitizeCustom(store.get('ps-custom', []));
let attempts = L.sanitizeAttempts(store.get('ps-attempts', []));
let category = 'review', index = 0, ab = [];
let accent = 'en-US';            // 듣기·인식 공통 억양 (중복 선택 제거)
let loopOn = false;
let speakingLang = null, speakToken = 0;
let recBlobUrl = null, recSeconds = 0, recWpm = 0, lastAccuracy = null;
let recording = false, mineAudio = null;

function banner(msg) { const b = $('banner'); if (msg) { b.textContent = msg; b.hidden = false; } else b.hidden = true; }
function sentences() { return category === 'custom' ? custom : D.SENTENCES.filter(s => s.category === category); }
function current() { const list = sentences(); return list[Math.min(index, list.length - 1)] || null; }
const accentName = lang => lang === 'en-GB' ? '영국식' : '미국식';

// ---------- 문장 ----------
function renderCats() {
  $('catRow').innerHTML = '';
  D.CATEGORIES.forEach(c => {
    const b = document.createElement('button');
    b.className = 'btn cat' + (c.id === category ? ' on' : '');
    b.textContent = c.name;
    b.disabled = recording;
    b.onclick = () => { category = c.id; index = 0; ab = []; render(); };
    $('catRow').appendChild(b);
  });
}
function render() {
  renderCats();
  const list = sentences(), cur = current();
  $('sentIdx').textContent = list.length ? (index + 1) + ' / ' + list.length : '문장 없음';
  $('delCustomBtn').hidden = !(category === 'custom' && cur);
  $('abClear').hidden = !ab.length;
  const el = $('sentence'); el.innerHTML = '';
  if (!cur) { el.textContent = '아래 “내 문장 추가”에서 문장을 추가해 보세요.'; $('trapBox').innerHTML = ''; return; }
  const trapWords = new Set(L.trapTags(cur.text, D.TRAPS).map(t => t.word));
  L.wordsOf(cur.text).forEach((w, i) => {
    const s = document.createElement('span');
    s.className = 'w' + (trapWords.has(L.normWord(w)) ? ' trap' : '') +
      (ab.length && i >= Math.min(...ab) && i <= Math.max(...ab) ? ' ab' : '');
    s.textContent = w;
    s.onclick = () => { if (recording) return; ab = ab.length >= 2 ? [i] : (ab[0] === i ? [] : [...ab, i]); render(); };
    el.appendChild(s); el.appendChild(document.createTextNode(' '));
  });
  $('trapBox').innerHTML = '';
  L.trapTags(cur.text, D.TRAPS).forEach(t => {
    const d = document.createElement('span'); d.className = 'trapchip';
    d.textContent = `${t.word} · US ${t.us} / UK ${t.uk} — ${t.note}`;
    $('trapBox').appendChild(d);
  });
  updateWpm();
}
$('prevBtn').onclick = () => { const n = sentences().length; if (n) { index = (index - 1 + n) % n; ab = []; render(); } };
$('nextBtn').onclick = () => { const n = sentences().length; if (n) { index = (index + 1) % n; ab = []; render(); } };
$('abClear').onclick = () => { ab = []; render(); };
$('addCustomBtn').onclick = () => {
  const text = $('customInput').value.trim(); if (!text) return;
  custom.push({ id: 'c' + Date.now(), text, category: 'custom' });
  store.set('ps-custom', custom); $('customInput').value = '';
  category = 'custom'; index = custom.length - 1; render();
};
$('delCustomBtn').onclick = () => {
  const cur = current(); if (!cur) return;
  custom = custom.filter(s => s.id !== cur.id); store.set('ps-custom', custom);
  index = Math.max(0, index - 1); render();
};

// ---------- 1. 듣기 (TTS) ----------
function fillVoices() {
  if (!('speechSynthesis' in window)) {
    banner('이 브라우저는 음성 합성(TTS)을 지원하지 않아요. Chrome/Edge/Safari 최신 버전을 써 주세요.');
    return;
  }
  const voices = speechSynthesis.getVoices();
  const missing = [];
  [['voiceUS', 'en-US'], ['voiceUK', 'en-GB']].forEach(([id, lang]) => {
    const sel = $(id); const prev = sel.value; sel.innerHTML = '';
    const matched = voices.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(lang.toLowerCase()));
    const others = voices.filter(v => !matched.includes(v) && v.lang.toLowerCase().startsWith('en'));
    [...matched, ...others].forEach(v => {
      const o = document.createElement('option');
      o.value = v.name; o.textContent = `${v.name} (${v.lang})${matched.includes(v) ? '' : ' · 대체'}`;
      sel.appendChild(o);
    });
    if (!sel.options.length) {
      const o = document.createElement('option'); o.textContent = '사용 가능한 영어 보이스 없음'; sel.appendChild(o);
    }
    if (prev) sel.value = prev;
    if (voices.length && !matched.length) missing.push(lang);
  });
  if (missing.length) banner(`${missing.join(', ')} 보이스가 이 기기에 없어 다른 영어 보이스로 대체 재생합니다. 기기 설정에서 해당 음성을 추가하면 더 정확해요.`);
}
if ('speechSynthesis' in window) { fillVoices(); speechSynthesis.onvoiceschanged = fillVoices; }
else fillVoices();

function setAccent(lang) {
  accent = lang;
  $('accentUS').classList.toggle('on', lang === 'en-US');
  $('accentUK').classList.toggle('on', lang === 'en-GB');
  updatePlayLabels();
}
$('accentUS').onclick = () => setAccent('en-US');
$('accentUK').onclick = () => setAccent('en-GB');

function speakText() {
  const cur = current(); if (!cur) return '';
  const words = L.wordsOf(cur.text);
  if (ab.length === 2) return words.slice(Math.min(...ab), Math.max(...ab) + 1).join(' ');
  return cur.text;
}
function updatePlayLabels() {
  $('playBtn').textContent = speakingLang === accent
    ? `■ 정지 (${accentName(accent)} 재생 중)`
    : `▶ 원문 듣기 (${accentName(accent)})`;
  $('cmpUS').innerHTML = (speakingLang === 'en-US' ? '■ US 정지 ' : '🇺🇸 US ') + '<span class="kbd">1</span>';
  $('cmpUK').innerHTML = (speakingLang === 'en-GB' ? '■ UK 정지 ' : '🇬🇧 UK ') + '<span class="kbd">2</span>';
}
function stopSpeak() {
  speakToken++; speakingLang = null;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  updatePlayLabels();
}
function speak(lang) {
  if (recording) return;
  if (speakingLang === lang) { stopSpeak(); return; }   // 재생 버튼이 곧 정지 버튼
  if (!('speechSynthesis' in window)) { banner('TTS를 지원하지 않는 브라우저예요.'); return; }
  const text = speakText(); if (!text) return;
  stopMine();
  const token = ++speakToken;
  speakingLang = lang; updatePlayLabels();
  const once = () => {
    if (token !== speakToken) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang; u.rate = L.clampRate($('rate').value);
    const name = $(lang === 'en-GB' ? 'voiceUK' : 'voiceUS').value;
    const v = speechSynthesis.getVoices().find(x => x.name === name);
    if (v) u.voice = v;
    u.onend = u.onerror = () => {
      if (token !== speakToken) return;
      if (loopOn) { setTimeout(once, 500); return; }
      speakingLang = null; updatePlayLabels();
    };
    speechSynthesis.speak(u);
  };
  speechSynthesis.cancel(); once();
}
$('playBtn').onclick = () => speak(accent);
$('cmpUS').onclick = () => speak('en-US');
$('cmpUK').onclick = () => speak('en-GB');
function setLoop(on) {
  loopOn = on;
  $('loopBtn').setAttribute('aria-pressed', String(on));
  $('loopBtn').textContent = on ? '🔁 반복 켜짐' : '🔁 반복 꺼짐';
}
$('loopBtn').onclick = () => setLoop(!loopOn);
$('rate').oninput = e => $('rateVal').textContent = (+e.target.value).toFixed(2).replace(/0$/, '') + 'x';

// ---------- 2. 따라 말하기 (녹음 + STT 동시) ----------
let recorder = null, chunks = [], recStart = 0, stream = null;
let audioCtx = null, analyser = null, rafId = 0, timerId = 0, levelSmooth = 0, livePeaks = [];
let stt = null, sttFinal = '', sttDead = false;

function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return m + ':' + s.toFixed(1).padStart(4, '0');
}
function setRecUI(live, status) {
  $('recPanel').classList.toggle('live', live);
  $('recBtn').classList.toggle('on', live);
  $('recBtn').innerHTML = live
    ? '■ 녹음 정지 <span class="kbd">Space</span>'
    : '● 녹음 시작 <span class="kbd">Space</span>';
  if (status) $('recStatus').textContent = status;
  // 녹음 중에는 충돌하는 버튼 전부 비활성화
  ['prevBtn', 'nextBtn', 'playBtn', 'cmpUS', 'cmpUK', 'accentUS', 'accentUK',
   'loopBtn', 'addCustomBtn', 'delCustomBtn', 'saveAttemptBtn'].forEach(id => { $(id).disabled = live; });
  $('playMine').disabled = live || !recBlobUrl;
  document.querySelectorAll('#catRow .cat').forEach(b => { b.disabled = live; });
}
function liveDraw() {
  if (!analyser) return;
  const buf = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(buf);
  let sum = 0, peak = 0;
  for (let i = 0; i < buf.length; i++) { sum += buf[i] * buf[i]; peak = Math.max(peak, Math.abs(buf[i])); }
  const rms = Math.sqrt(sum / buf.length);
  levelSmooth = Math.max(rms * 3.2, levelSmooth * 0.88);
  $('levelBar').style.width = Math.min(100, levelSmooth * 100).toFixed(1) + '%';
  livePeaks.push(peak); if (livePeaks.length > 220) livePeaks.shift();
  const cv = $('wave'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  g.strokeStyle = '#2b3d63'; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
  g.fillStyle = '#f87171';
  const bw = W / 220;
  livePeaks.forEach((p, i) => {
    const h = Math.max(3, p * H * 0.92);
    g.fillRect(W - (livePeaks.length - i) * bw, H / 2 - h / 2, Math.max(1, bw - 1), h);
  });
  rafId = requestAnimationFrame(liveDraw);
}
function startSTT() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  sttFinal = ''; sttDead = false;
  if (!SR) {
    $('sttLive').textContent = '이 브라우저는 발음 인식을 지원하지 않아 녹음만 합니다. (Chrome/Edge 권장)';
    return;
  }
  stt = new SR();
  stt.lang = accent; stt.interimResults = true; stt.continuous = true; stt.maxAlternatives = 1;
  stt.onresult = e => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) sttFinal += e.results[i][0].transcript + ' ';
      else interim += e.results[i][0].transcript;
    }
    $('sttLive').textContent = '인식 중: ' + (sttFinal + interim).trim();
  };
  stt.onerror = e => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      sttDead = true;
      $('sttLive').textContent = '발음 인식 권한이 없어 녹음만 계속합니다.';
    }
    // no-speech 등은 무시하고 녹음 계속
  };
  stt.onend = () => {
    if (recording && !sttDead) { try { stt.start(); } catch {} }  // 침묵으로 끊기면 재시작
    else renderDiff();
  };
  try { stt.start(); } catch { sttDead = true; }
}
function renderDiff() {
  const cur = current(); const text = sttFinal.trim();
  if (!cur || !text) {
    if (!recording && recSeconds > 0 && !sttDead)
      $('sttOut').textContent = '인식된 말이 없어요. 마이크 가까이에서 또렷하게 말해 보세요.';
    return;
  }
  lastAccuracy = L.accuracy(cur.text, text);
  $('sttOut').textContent = `인식: “${text}” · 단어 일치율 ${lastAccuracy}% (${accentName(accent)} 인식)`;
  const trapWords = new Set(D.TRAPS.map(t => t.word));
  $('diffOut').innerHTML = '';
  L.wordDiff(cur.text, text).forEach(d => {
    const s = document.createElement('span');
    s.className = d.type + (trapWords.has(L.normWord(d.word)) ? ' traptag' : '');
    s.textContent = (d.type === 'extra' ? '+' : '') + d.word;
    $('diffOut').appendChild(s); $('diffOut').appendChild(document.createTextNode(' '));
  });
}
async function toggleRecord() {
  if (recording) { recorder.stop(); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) {
    banner('이 브라우저는 녹음을 지원하지 않아요. 마이크 녹음은 HTTPS 또는 localhost에서만 동작합니다.');
    $('recStatus').textContent = '녹음을 쓸 수 없는 브라우저예요.';
    return;
  }
  stopSpeak(); stopMine();
  $('recStatus').textContent = '마이크 권한을 확인하는 중…';
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    banner('마이크 권한이 거부됐거나 사용할 수 없어요. 브라우저 주소창의 마이크 권한을 허용해 주세요. (HTTPS/localhost 필요)');
    $('recStatus').textContent = '마이크 권한이 필요해요. 허용한 뒤 다시 눌러 주세요.';
    return;
  }
  chunks = []; livePeaks = []; levelSmooth = 0; lastAccuracy = null;
  $('diffOut').innerHTML = ''; $('sttLive').textContent = '';
  $('sttOut').textContent = '녹음 중… 끝나면 인식 결과가 여기에 나와요.';
  recorder = new MediaRecorder(stream);
  recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
  recorder.onstop = onRecStop;
  // 실시간 레벨·파형
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioCtx.createAnalyser(); analyser.fftSize = 2048;
    audioCtx.createMediaStreamSource(stream).connect(analyser);
    liveDraw();
  } catch { analyser = null; }
  recording = true; recStart = Date.now();
  $('recTimer').textContent = '0:00.0';
  timerId = setInterval(() => { $('recTimer').textContent = fmtTime((Date.now() - recStart) / 1000); }, 100);
  setRecUI(true, `🔴 녹음 중 — ${accentName(accent)}로 따라 말하세요`);
  recorder.start();
  startSTT();
}
async function onRecStop() {
  recording = false;
  clearInterval(timerId); cancelAnimationFrame(rafId);
  if (stt) { try { stt.stop(); } catch {} }
  if (stream) stream.getTracks().forEach(t => t.stop());
  if (audioCtx) { try { await audioCtx.close(); } catch {} audioCtx = null; analyser = null; }
  $('levelBar').style.width = '0%';
  recSeconds = (Date.now() - recStart) / 1000;
  $('recTimer').textContent = fmtTime(recSeconds);
  const blob = new Blob(chunks, { type: (recorder && recorder.mimeType) || 'audio/webm' });
  if (recBlobUrl) URL.revokeObjectURL(recBlobUrl);
  recBlobUrl = URL.createObjectURL(blob);
  setRecUI(false, `녹음 완료 (${recSeconds.toFixed(1)}초). 3단계에서 비교해 보세요.`);
  updateWpm(); renderDiff();
  try { await drawWave(await blob.arrayBuffer()); }
  catch { banner('파형 분석에 실패했어요. 녹음 재생은 가능합니다.'); }
}
$('recBtn').onclick = toggleRecord;

// ---------- 3. 비교 ----------
function stopMine() {
  if (mineAudio) { mineAudio.pause(); mineAudio = null; }
  $('playMine').innerHTML = '▶ 내 녹음 <span class="kbd">3</span>';
}
$('playMine').onclick = () => {
  if (!recBlobUrl || recording) return;
  if (mineAudio) { stopMine(); return; }
  stopSpeak();
  mineAudio = new Audio(recBlobUrl);
  $('playMine').innerHTML = '■ 내 녹음 정지 <span class="kbd">3</span>';
  mineAudio.onended = stopMine;
  mineAudio.play().catch(stopMine);
};
function updateWpm() {
  const cur = current(); const target = +$('targetWpm').value || 150;
  if (!cur || !recSeconds) { $('wpmOut').textContent = ''; recWpm = 0; return; }
  recWpm = L.wpm(L.wordsOf(cur.text).length, recSeconds);
  const d = L.wpmDiff(recWpm, target);
  $('wpmOut').textContent = `내 속도 ${recWpm} WPM · 목표 ${target} 대비 ${d >= 0 ? '+' : ''}${d}`;
}
$('targetWpm').oninput = updateWpm;

// 최종 파형 + 피치 윤곽 (자기상관)
async function drawWave(buf) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const audio = await ctx.decodeAudioData(buf);
  const data = audio.getChannelData(0), sr = audio.sampleRate;
  recSeconds = audio.duration; $('recTimer').textContent = fmtTime(recSeconds); updateWpm();
  const cv = $('wave'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  const cols = 220, per = Math.floor(data.length / cols);
  g.fillStyle = '#38bdf8';
  for (let i = 0; i < cols; i++) {
    let mx = 0; for (let j = 0; j < per; j += 16) mx = Math.max(mx, Math.abs(data[i * per + j] || 0));
    const h = Math.max(2, mx * H * 0.42);
    g.fillRect(i * W / cols, H * 0.26 - h / 2, W / cols - 1, h);
  }
  g.strokeStyle = '#f59e0b'; g.lineWidth = 3; g.beginPath();
  let started = false;
  const frame = Math.floor(sr * 0.04);
  for (let f = 0; f * frame < data.length; f++) {
    const seg = data.subarray(f * frame, (f + 1) * frame);
    let energy = 0; for (let j = 0; j < seg.length; j += 4) energy += seg[j] * seg[j];
    if (energy / (seg.length / 4) < 0.0004) { started = false; continue; }
    let best = -1, bestLag = 0;
    for (let lag = Math.floor(sr / 400); lag < sr / 70; lag++) {
      let s = 0; for (let j = 0; j + lag < seg.length; j += 2) s += seg[j] * seg[j + lag];
      if (s > best) { best = s; bestLag = lag; }
    }
    const hz = sr / bestLag;
    const x = f * frame / data.length * W;
    const y = H * 0.95 - (Math.log2(hz / 70) / Math.log2(400 / 70)) * H * 0.38;
    if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y);
  }
  g.stroke();
  ctx.close();
}

// ---------- 기록 ----------
function renderAttempts() {
  const ul = $('attempts'); ul.innerHTML = '';
  attempts.slice(0, 30).forEach(a => {
    const li = document.createElement('li');
    li.innerHTML = `<b>${esc(a.date)}</b> · ${esc(a.mode)} · ${a.wpm} WPM` +
      (a.accuracy != null ? ` · 일치율 ${a.accuracy}%` : '') +
      `<br>${esc(a.sentence)}${a.memo ? '<br>메모: ' + esc(a.memo) : ''}`;
    ul.appendChild(li);
  });
  if (!attempts.length) ul.innerHTML = '<li>아직 기록이 없어요.</li>';
}
$('saveAttemptBtn').onclick = () => {
  const cur = current(); if (!cur) return;
  attempts.unshift({
    date: new Date().toLocaleString('ko-KR'), mode: accent, sentence: cur.text,
    wpm: recWpm, accuracy: lastAccuracy, memo: $('memoInput').value.trim()
  });
  attempts = L.sanitizeAttempts(attempts);
  store.set('ps-attempts', attempts); $('memoInput').value = ''; renderAttempts();
};

// 단축키
document.addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  if (e.code === 'Space') { e.preventDefault(); toggleRecord(); }
  else if (e.key === '1') speak('en-US');
  else if (e.key === '2') speak('en-GB');
  else if (e.key === '3') $('playMine').click();
  else if (e.key.toLowerCase() === 'r') setLoop(!loopOn);
});
setAccent('en-US');
render(); renderAttempts();
