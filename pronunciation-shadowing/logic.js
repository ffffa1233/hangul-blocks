// Pure logic: WPM, word diff, trap tagging, storage sanitize. Browser + Node.
(function (root) {
  'use strict';
  function wordsOf(text) {
    return String(text || '').trim().split(/\s+/).filter(Boolean);
  }
  // Number words STT may return as digits (and vice versa): thirty <-> 30.
  const NUMBER_WORDS = {
    zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5',
    six: '6', seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11',
    twelve: '12', thirteen: '13', fourteen: '14', fifteen: '15',
    sixteen: '16', seventeen: '17', eighteen: '18', nineteen: '19',
    twenty: '20', thirty: '30', forty: '40', fifty: '50', sixty: '60',
    seventy: '70', eighty: '80', ninety: '90', hundred: '100', thousand: '1000'
  };
  function normWord(w) {
    // Drop apostrophes (straight + curly) so don't/dont, it's/its match.
    const base = String(w || '').toLowerCase().replace(/['’‘`]/g, '').replace(/[^a-z0-9]/g, '');
    return NUMBER_WORDS[base] || base;
  }
  function wpm(wordCount, seconds) {
    if (!wordCount || !seconds || seconds <= 0) return 0;
    return Math.round(wordCount / (seconds / 60));
  }
  function wpmDiff(actual, target) { return actual - target; }
  function clampTargetWpm(v) {
    if (v === '' || v == null) return 150;
    v = +v;
    return Number.isFinite(v) ? Math.min(300, Math.max(60, Math.round(v))) : 150;
  }
  // Text to speak for an A-B selection: [] whole, [a] from A to the end, [a,b] A..B.
  function rangeText(text, ab) {
    const words = wordsOf(text);
    if (!Array.isArray(ab) || !ab.length) return String(text || '');
    if (ab.length === 1) return words.slice(Math.max(0, ab[0])).join(' ');
    return words.slice(Math.min(ab[0], ab[1]), Math.max(ab[0], ab[1]) + 1).join(' ');
  }
  // Voice identity: same name can exist for several languages.
  function voiceKey(name, lang) { return String(name || '') + '\u0001' + String(lang || ''); }
  // ---- TTS voice accent classification (US vs UK must never silently merge) ----
  // Android engines report lang inconsistently: en-GB, en_GB, en-gb, sometimes
  // just "en" with the accent only in the name ("Google UK English Female").
  function normalizeVoiceLang(lang) {
    let s = String(lang || '').trim().toLowerCase().replace(/_/g, '-');
    s = s.replace(/^eng(?=-|$)/, 'en').replace(/-gbr(?=-|$)/, '-gb')
      .replace(/-usa(?=-|$)/, '-us').replace(/-uk(?=-|$)/, '-gb');
    return s;
  }
  const UK_NAME_HINT = /(uk english|british|united kingdom|english \(uk\)|english \(united kingdom\)|en-gb|england)/i;
  const US_NAME_HINT = /(us english|american|united states|english \(us\)|english \(united states\)|en-us)/i;
  // Known Apple voice names, used only when lang carries no region at all.
  const UK_KNOWN_NAMES = ['daniel', 'kate', 'serena', 'oliver', 'martha', 'arthur'];
  const US_KNOWN_NAMES = ['samantha', 'alex', 'fred', 'aaron', 'nicky'];
  // Returns 'en-US' | 'en-GB' | 'en-other' | null (not an English voice).
  function voiceAccent(voice) {
    if (!voice) return null;
    const lang = normalizeVoiceLang(voice.lang);
    const name = String(voice.name || '');
    if (/^en-us($|-)/.test(lang)) return 'en-US';
    if (/^en-gb($|-)/.test(lang)) return 'en-GB';
    if (/^en($|-)/.test(lang)) {
      if (lang !== 'en') return 'en-other'; // en-AU, en-IN, ... a third accent
      // Generic "en": the name is the only accent signal left.
      if (UK_NAME_HINT.test(name)) return 'en-GB';
      if (US_NAME_HINT.test(name)) return 'en-US';
      const first = name.trim().toLowerCase().split(/[\s(]/)[0];
      if (UK_KNOWN_NAMES.includes(first)) return 'en-GB';
      if (US_KNOWN_NAMES.includes(first)) return 'en-US';
      return 'en-other';
    }
    return null;
  }
  // Novelty voices (macOS lists many en-US ones first) must not become the
  // default reading voice; natural/neural and well-known voices rank higher.
  const NOVELTY_NAME = /(novelty|whisper|zarvox|trinoids|boing|bubbles|cellos|organ|bad news|good news|bells|hysterical|deranged|pipe organ|albert|junior|ralph|kathy|princess|bruce|agnes|vicki|victoria \(|wobble|jester|superstar|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley)/i;
  function voiceScore(voice) {
    const name = String((voice && voice.name) || '');
    let score = 0;
    if (/(natural|neural|premium|enhanced)/i.test(name)) score += 40;
    if (/(google|microsoft|samsung)/i.test(name)) score += 20;
    if (/\b(samantha|alex|daniel|kate|serena|aria|jenny|ryan|sonia|libby|maisie|guy|christopher|eric|michelle)\b/i.test(name)) score += 15;
    if (voice && voice.default) score += 5;
    if (NOVELTY_NAME.test(name)) score -= 100;
    return score;
  }
  function classifyVoices(voices) {
    const out = { 'en-US': [], 'en-GB': [], other: [] };
    (voices || []).forEach(v => {
      const a = voiceAccent(v);
      if (a === 'en-US' || a === 'en-GB') out[a].push(v);
      else if (a === 'en-other') out.other.push(v);
    });
    // Stable best-first order inside each accent.
    ['en-US', 'en-GB', 'other'].forEach(k =>
      out[k] = out[k].map((v, i) => [v, i])
        .sort((x, y) => voiceScore(y[0]) - voiceScore(x[0]) || x[1] - y[1])
        .map(x => x[0]));
    return out;
  }
  // Pick the voice for one accent. An explicit user choice (preferredKey)
  // always wins, even if it is the other accent — but then exact=false so
  // the UI can say so. Without a choice, only a voice OF THAT ACCENT is
  // picked; if the device has none, voice=null and the caller must ask the
  // engine by lang only. Never silently substitute the other accent: that
  // is exactly what made US and UK sound identical.
  function pickVoice(voices, accent, preferredKey) {
    const list = voices || [];
    if (preferredKey === 'auto') {
      // Explicit "device default": no voice forced, lang request only.
      const hasExact = (classifyVoices(list)[accent] || []).length > 0;
      return { voice: null, exact: false, chosen: true, auto: true, missing: !hasExact };
    }
    if (preferredKey) {
      const chosen = list.find(v => voiceKey(v.name, v.lang) === preferredKey);
      if (chosen) return { voice: chosen, exact: voiceAccent(chosen) === accent, chosen: true, missing: false };
    }
    const exact = classifyVoices(list)[accent] || [];
    if (exact.length) return { voice: exact[0], exact: true, chosen: false, missing: false };
    return { voice: null, exact: false, chosen: false, missing: true };
  }
  // Whole-device picture for the status line: what will actually play for
  // each accent, whether both end up the same voice, and what is missing.
  function voiceStatus(voices, usKey, ukKey) {
    const us = pickVoice(voices, 'en-US', usKey);
    const uk = pickVoice(voices, 'en-GB', ukKey);
    const sameVoice = !!(us.voice && uk.voice &&
      voiceKey(us.voice.name, us.voice.lang) === voiceKey(uk.voice.name, uk.voice.lang));
    const sameName = !!(us.voice && uk.voice && !sameVoice &&
      String(us.voice.name || '').trim().toLowerCase() ===
      String(uk.voice.name || '').trim().toLowerCase());
    // missing = the device has no voice of that accent at all, even if the
    // user picked a substitute; install guidance still applies then.
    const groups = classifyVoices(voices);
    const missing = [];
    if (!groups['en-US'].length) missing.push('en-US');
    if (!groups['en-GB'].length) missing.push('en-GB');
    return { us, uk, sameVoice, sameName, missing,
      loaded: !!(voices && voices.length) };
  }
  // Step (in frames) so pitch analysis touches at most maxFrames frames,
  // however long the recording is.
  function pitchFrameStep(totalFrames, maxFrames) {
    const cap = maxFrames > 0 ? maxFrames : 400;
    if (!totalFrames || totalFrames <= cap) return 1;
    return Math.ceil(totalFrames / cap);
  }
  function canSaveAttempt(hasRecording, accuracy) {
    return !!hasRecording || accuracy != null;
  }
  let idCounter = 0;
  function uniqueId(existingIds, seed) {
    const taken = new Set((existingIds || []).map(String));
    let id = String(seed || ('c' + Date.now()));
    while (taken.has(id)) id = String(seed || 'c') + '-' + (++idCounter) + '-' + Date.now().toString(36);
    return id;
  }
  // LCS word diff: returns [{type:'same'|'miss'|'extra', word}]
  function wordDiff(original, transcript) {
    const a = wordsOf(original), b = wordsOf(transcript);
    const na = a.map(normWord), nb = b.map(normWord);
    const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--)
      for (let j = b.length - 1; j >= 0; j--)
        dp[i][j] = na[i] === nb[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const out = []; let i = 0, j = 0;
    while (i < a.length && j < b.length) {
      if (na[i] === nb[j]) { out.push({ type: 'same', word: a[i] }); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push({ type: 'miss', word: a[i] }); i++; }
      else { out.push({ type: 'extra', word: b[j] }); j++; }
    }
    while (i < a.length) out.push({ type: 'miss', word: a[i++] });
    while (j < b.length) out.push({ type: 'extra', word: b[j++] });
    return out;
  }
  // ---- STT transcript accumulation (duplication-proof) ----
  // Some browsers (notably Android Chrome) keep resultIndex at 0 and/or
  // re-emit cumulative final results on every onresult event. Appending
  // "new" finals per event therefore duplicates the sentence endlessly.
  // The accumulator instead REBUILDS the transcript from the full results
  // list on every event (idempotent), merges overlapping/cumulative
  // segments, and archives the finished session before an auto-restart so
  // a re-emitted phrase after restart is not appended again.
  const MAX_TRANSCRIPT_WORDS = 400;
  function capWords(text) {
    const w = wordsOf(text);
    return w.length > MAX_TRANSCRIPT_WORDS ? w.slice(0, MAX_TRANSCRIPT_WORDS).join(' ') : String(text || '').trim();
  }
  // Merge two transcript pieces without duplicating overlap:
  // - addition already contains all of base (cumulative result) -> addition
  // - base already ends with all of addition (re-emitted final) -> base
  // - base suffix == addition prefix (>=2 words) -> append only the rest
  function mergeTranscript(base, addition) {
    const a = wordsOf(base), b = wordsOf(addition);
    if (!a.length) return capWords(b.join(' '));
    if (!b.length) return capWords(a.join(' '));
    const na = a.map(normWord), nb = b.map(normWord);
    const startsWith = (x, y) => y.length <= x.length && y.every((w, i) => x[i] === w);
    const endsWith = (x, y) => y.length <= x.length && y.every((w, i) => x[x.length - y.length + i] === w);
    if (startsWith(nb, na)) return capWords(b.join(' '));
    if (endsWith(na, nb)) return capWords(a.join(' '));
    for (let k = Math.min(a.length, b.length) - 1; k >= 2; k--) {
      if (endsWith(na, nb.slice(0, k))) return capWords(a.concat(b.slice(k)).join(' '));
    }
    return capWords(a.concat(b).join(' '));
  }
  function createTranscriptAccumulator() {
    let archived = '', sessionFinal = '', interim = '';
    function snapshot() {
      const final = mergeTranscript(archived, sessionFinal);
      // Interim may already include the final text; merge, never blind-append.
      const display = mergeTranscript(final, interim);
      return { final, interim, display };
    }
    return {
      // results: SpeechRecognitionResultList-like (array-like of
      // {isFinal, 0:{transcript}}). resultIndex is deliberately ignored.
      update(results) {
        const finals = [], interims = [];
        for (let i = 0; i < (results ? results.length : 0); i++) {
          const r = results[i];
          const text = r && r[0] ? String(r[0].transcript || '') : '';
          if (!text.trim()) continue;
          (r.isFinal ? finals : interims).push(text);
        }
        sessionFinal = finals.reduce(mergeTranscript, '');
        interim = interims.reduce(mergeTranscript, '');
        return snapshot();
      },
      // Call before auto-restarting recognition: freeze this session's
      // final text; the next session rebuilds from its own results and
      // mergeTranscript drops any phrase it re-emits.
      beginSession() {
        archived = mergeTranscript(archived, sessionFinal);
        sessionFinal = ''; interim = '';
        return snapshot();
      },
      reset() { archived = ''; sessionFinal = ''; interim = ''; return snapshot(); },
      snapshot,
      finalText() { return snapshot().final; },
      displayText() { return snapshot().display; }
    };
  }
  function accuracy(original, transcript) {
    const total = wordsOf(original).length;
    if (!total) return 0;
    const same = wordDiff(original, transcript).filter(d => d.type === 'same').length;
    return Math.round(same / total * 100);
  }
  function trapTags(text, traps) {
    const set = new Set(wordsOf(text).map(normWord));
    return (traps || []).filter(t => set.has(normWord(t.word)));
  }
  function sanitizeAttempts(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(x => x && typeof x === 'object').map(x => ({
      date: typeof x.date === 'string' ? x.date.slice(0, 40) : '',
      mode: x.mode === 'en-GB' ? 'en-GB' : 'en-US',
      sentence: typeof x.sentence === 'string' ? x.sentence.slice(0, 500) : '',
      wpm: Number.isFinite(+x.wpm) ? Math.max(0, Math.min(600, Math.round(+x.wpm))) : 0,
      accuracy: x.accuracy == null ? null : Math.max(0, Math.min(100, Math.round(+x.accuracy) || 0)),
      memo: typeof x.memo === 'string' ? x.memo.slice(0, 200) : ''
    })).filter(x => x.sentence).slice(0, 200);
  }
  function sanitizeCustom(raw) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    return raw.filter(x => x && typeof x.text === 'string' && x.text.trim())
      .slice(0, 200)
      .map((x, i) => {
        // Keep a stored id only if it is present and not already used;
        // duplicates/missing ids get a fresh unique one so deleting one
        // custom sentence can never delete another.
        let id = x.id == null ? '' : String(x.id);
        if (!id || seen.has(id)) id = uniqueId([...seen], 'c-restored-' + i);
        seen.add(id);
        return { id, text: x.text.trim().slice(0, 500), ko: typeof x.ko === 'string' ? x.ko.trim().slice(0, 500) : '', keywords: sanitizeKeywords(x.keywords), category: 'custom' };
      });
  }

  function sanitizeKeywords(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(x => x && typeof x.word === 'string' && x.word.trim())
      .slice(0, 8).map(x => ({ word: x.word.trim().slice(0, 60),
        meaning: typeof x.meaning === 'string' ? x.meaning.trim().slice(0, 200) : '' }));
  }
  // Search across English, Korean translation and key words.
  function filterSentences(list, query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return (list || []).slice();
    return (list || []).filter(s => [s.text, s.ko || '',
      ...(s.keywords || []).flatMap(k => [k.word, k.meaning])]
      .join(' ').toLowerCase().includes(q));
  }
  function shuffled(list, rand) {
    const a = (list || []).slice(); const r = rand || Math.random;
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function pickExam(list, count, rand) {
    return shuffled(list, rand).slice(0, Math.max(0, Math.min(count || 5, (list || []).length)));
  }
  // 4-choice vocab question: correct meaning + 3 distinct distractors.
  function vocabChoices(sentence, pool, rand) {
    const kws = (sentence && sentence.keywords) || [];
    if (!kws.length) return null;
    const kw = kws[Math.floor((rand || Math.random)() * kws.length)];
    const others = [];
    const seen = new Set([kw.meaning]);
    outer: for (const s of shuffled(pool, rand)) for (const k of (s.keywords || [])) {
      if (k.meaning && !seen.has(k.meaning)) { seen.add(k.meaning); others.push(k.meaning); }
      if (others.length >= 3) break outer;
    }
    if (others.length < 3) return null;
    return { word: kw.word, answer: kw.meaning, choices: shuffled([kw.meaning, ...others], rand) };
  }
  // Speed score: 100 at target WPM, loses 2 points per 1% away from target.
  function speedScore(actualWpm, targetWpm) {
    const t = clampTargetWpm(targetWpm);
    if (!(actualWpm > 0)) return null;
    return Math.max(0, Math.round(100 - Math.abs(actualWpm - t) / t * 200));
  }
  // Pronunciation exam score: STT accuracy 70% + WPM closeness to target 30%.
  function pronScore(accuracyPct, actualWpm, targetWpm) {
    const acc = Math.max(0, Math.min(100, +accuracyPct || 0));
    return Math.round(acc * 0.7 + (speedScore(actualWpm, targetWpm) || 0) * 0.3);
  }
  function gradeOf(score) {
    if (score == null) return null;
    if (score >= 90) return { grade: 'A', label: '아주 잘했어요' };
    if (score >= 80) return { grade: 'B', label: '잘했어요' };
    if (score >= 70) return { grade: 'C', label: '조금만 더 연습하면 돼요' };
    if (score >= 50) return { grade: 'D', label: '연습이 더 필요해요' };
    return { grade: 'E', label: '천천히 다시 해 보세요' };
  }
  // Step-3 evaluation of one recording. Plain, concrete output:
  // score/grade, missed + extra words (with original word indices so the
  // UI can wire A-B repeat practice), trap-word check, speed verdict and
  // specific advice lines. Score formula is the same as the pron exam
  // (accuracy 70% + speed 30%) and is spelled out in `formula`.
  function evaluateRecording(opts) {
    const o = opts || {};
    const original = String(o.original || '');
    const transcript = String(o.transcript || '').trim();
    const target = clampTargetWpm(o.targetWpm);
    const actualWpm = o.actualWpm > 0 ? Math.round(o.actualWpm) : 0;
    const origWords = wordsOf(original);
    const hasTranscript = !!transcript;
    const diff = hasTranscript ? wordDiff(original, transcript) : [];
    const missed = [], extra = [];
    let oi = 0;
    diff.forEach(d => {
      if (d.type === 'miss') missed.push({ word: d.word, index: oi++ });
      else if (d.type === 'same') oi++;
      else extra.push(d.word);
    });
    const matched = origWords.length - missed.length;
    const acc = hasTranscript ? accuracy(original, transcript) : null;
    const spd = speedScore(actualWpm, target);
    const wpmDelta = actualWpm ? actualWpm - target : null;
    const speedVerdict = !actualWpm ? 'no-data'
      : Math.abs(wpmDelta) <= Math.max(10, target * 0.1) ? 'ok'
      : wpmDelta > 0 ? 'fast' : 'slow';
    // Trap words in this sentence: heard = the word appears in the STT
    // result (recognition-based check, not a guarantee of exact accent).
    const heard = new Set(wordsOf(transcript).map(normWord));
    const traps = trapTags(original, o.traps).map(t => ({
      word: t.word, us: t.us, uk: t.uk, note: t.note,
      index: origWords.findIndex(w => normWord(w) === normWord(t.word)),
      heard: hasTranscript && heard.has(normWord(t.word))
    }));
    // Practice ranges: group missed words that are close together and add
    // one word of context on each side for the A-B repeat loop.
    const practice = [];
    missed.forEach(m => {
      const last = practice[practice.length - 1];
      if (last && m.index - last.end <= 2) { last.end = m.index; last.words.push(m.word); }
      else practice.push({ start: m.index, end: m.index, words: [m.word] });
    });
    practice.forEach(p => {
      p.range = [Math.max(0, p.start - 1), Math.min(origWords.length - 1, p.end + 1)];
      delete p.start; delete p.end;
    });
    let score = null, formula = '';
    if (acc != null && spd != null) {
      score = Math.round(acc * 0.7 + spd * 0.3);
      formula = `점수 = 단어 일치율 ${acc}% × 70% + 속도 점수 ${spd}점 × 30% = ${score}점`;
    } else if (acc != null) {
      score = acc;
      formula = `녹음 길이가 없어 속도 점수를 뺐어요. 점수 = 단어 일치율 ${acc}%`;
    } else {
      formula = '인식 결과가 없어 점수를 계산할 수 없어요.';
    }
    const advice = [];
    if (!hasTranscript) {
      advice.push('인식된 말이 없어요. 마이크 가까이에서 또렷하게 말하고 다시 녹음해 보세요.');
    } else if (missed.length) {
      advice.push(`놓친 단어: ${missed.map(m => "'" + m.word + "'").join(', ')}. ` +
        '아래 버튼으로 그 구간만 반복해서 듣고 따라 말해 보세요.');
    } else {
      advice.push('모든 단어가 인식됐어요. 이제 억양을 원문과 번갈아 들으며 비교해 보세요.');
    }
    if (extra.length) {
      advice.push(`원문에 없는 말이 인식됐어요: ${extra.map(w => "'" + w + "'").join(', ')}. ` +
        '그 부분은 단어를 끊어서 또렷하게 말해 보세요.');
    }
    traps.filter(t => hasTranscript && !t.heard).forEach(t => {
      advice.push(`함정 단어 '${t.word}': 인식되지 않았어요. 미국식 ${t.us}, 영국식 ${t.uk} — ${t.note}.`);
    });
    if (speedVerdict === 'fast') {
      advice.push(`속도가 목표보다 ${wpmDelta} WPM 빨라요. 단어 사이를 조금 쉬면서 말해 보세요.`);
    } else if (speedVerdict === 'slow') {
      advice.push(`속도가 목표보다 ${-wpmDelta} WPM 느려요. 원문을 듣고 바로 이어서 말해 보세요.`);
    } else if (speedVerdict === 'ok') {
      advice.push(`속도는 목표(${target} WPM)와 비슷해요.`);
    }
    return {
      hasTranscript, accuracy: acc, matched, total: origWords.length,
      missed, extra, traps, practice,
      actualWpm, targetWpm: target, wpmDelta, speedScore: spd, speedVerdict,
      score, grade: gradeOf(score), formula, advice
    };
  }
  // Exam scoring with retry: first score appends, re-record after scoring
  // replaces the same question's score (never double-counts) and refreshes
  // the wrong list for that item. Returns 'recorded' | 'replaced' | null.
  function applyExamScore(exam, item, score) {
    if (!exam || !item || !Array.isArray(exam.scores) || !Array.isArray(exam.wrong)) return null;
    const i = exam.i;
    if (!Number.isInteger(i) || i < 0) return null;
    const replacing = exam.answered && exam.scores.length > i;
    if (!replacing && exam.scores.length !== i) return null; // out of order
    exam.scores[i] = score;
    exam.wrong = exam.wrong.filter(w => w !== item && (!w || w.id !== item.id));
    if (score < 80) exam.wrong.push(item);
    exam.answered = true;
    return replacing ? 'replaced' : 'recorded';
  }
  // After scoring a pronunciation question, recording again is a retry.
  function canExamRecord(exam, recState) {
    return !!exam && exam.type === 'pron' && recState !== 'stopping';
  }
  function sanitizeExams(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(x => x && typeof x === 'object').map(x => ({
      date: typeof x.date === 'string' ? x.date.slice(0, 40) : '',
      type: ['dictation', 'vocab', 'pron'].includes(x.type) ? x.type : 'dictation',
      count: Math.max(0, Math.min(50, Math.round(+x.count) || 0)),
      score: Math.max(0, Math.min(100, Math.round(+x.score) || 0)),
      wrong: Array.isArray(x.wrong) ? x.wrong.filter(w => typeof w === 'string').slice(0, 50).map(w => w.slice(0, 500)) : []
    })).filter(x => x.count > 0).slice(0, 100);
  }
  function clampRate(r) { r = +r; return Number.isFinite(r) ? Math.min(1.3, Math.max(0.6, r)) : 1; }
  // ---- Record-start robustness ----
  // Why a record tap cannot start right now, as a user-visible message.
  // Every blocked tap must explain itself; a silent no-op reads as "the
  // button is broken" (the reported bug). Returns null when start is OK
  // (or when the tap means "stop", i.e. already recording).
  function recordBlockReason(state) {
    const s = state || {};
    if (s.recording) return null; // tap = stop
    if (s.exam) return '시험 중에는 메인 녹음을 쓸 수 없어요. 시험을 먼저 끝내 주세요.';
    if (s.starting) return '마이크를 여는 중이에요. 권한 창이 떴다면 “허용”을 눌러 주세요. ' +
      '반응이 없으면 잠시 뒤 자동으로 풀리니 다시 눌러 주세요.';
    if (!s.supported) return '이 브라우저는 녹음을 지원하지 않아요. ' +
      '마이크 녹음은 HTTPS 또는 localhost에서만 동작합니다.';
    return null;
  }
  function examRecordBlockReason(exam, recState) {
    if (!exam) return '시험이 진행 중이 아니에요. 시험을 먼저 시작해 주세요.';
    if (exam.type !== 'pron') return '이 시험은 녹음 시험이 아니에요.';
    if (recState === 'stopping') return '채점 중이에요. 잠시만 기다려 주세요.';
    return null;
  }
  // A getUserMedia promise can hang forever (permission prompt dismissed
  // or ignored on Android), leaving a "starting" flag stuck and the
  // button dead. After the timeout the flag is reset and a late-arriving
  // stream is discarded.
  function isStuckStarting(startedAt, now, timeoutMs) {
    return !!startedAt && now - startedAt >= (timeoutMs || 15000);
  }
  // Plain-Korean explanation for getUserMedia / MediaRecorder failures,
  // keyed by DOMException name. Unknown errors still name themselves.
  function micErrorMessage(name) {
    switch (name) {
      case 'NotAllowedError': case 'SecurityError':
        return '마이크 권한이 거부됐어요. 브라우저 주소창의 마이크 권한을 허용해 주세요. (HTTPS/localhost 필요)';
      case 'NotFoundError': case 'OverconstrainedError':
        return '사용할 수 있는 마이크를 찾지 못했어요. 마이크 연결을 확인해 주세요.';
      case 'NotReadableError': case 'AbortError':
        return '마이크를 다른 앱이 쓰고 있거나 열지 못했어요. 통화·녹음 앱을 닫고 다시 눌러 주세요.';
      case 'NotSupportedError':
        return '이 브라우저는 이 녹음 형식을 지원하지 않아요. Chrome/Edge 최신 버전을 써 주세요.';
      case 'InvalidStateError':
        return '녹음 상태가 꼬였어요. 잠시 뒤 다시 눌러 주세요.';
      default:
        return '녹음을 시작하지 못했어요' + (name ? ` (${name})` : '') + '. 다시 눌러 주세요.';
    }
  }
  // Pick a MediaRecorder mimeType this browser actually supports.
  // Android Chrome wants webm/opus, Safari wants mp4/aac; passing an
  // unsupported type makes the constructor/start throw on some builds,
  // so probe instead of assuming. Returns '' = let the browser choose.
  const RECORDER_MIME_CANDIDATES = [
    'audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac',
    'audio/ogg;codecs=opus', 'audio/ogg'
  ];
  function pickRecorderMimeType(isSupported) {
    if (typeof isSupported !== 'function') return '';
    for (const t of RECORDER_MIME_CANDIDATES) {
      try { if (isSupported(t)) return t; } catch { /* keep probing */ }
    }
    return '';
  }
  // ---- tinyasr offline recognition helpers ----
  // Plain-Korean explanation + whether falling back to browser STT for
  // the NEXT recording makes sense. Kinds come from tinyasr.js errors
  // (err.kind) or are inferred from the message for older errors.
  function tinyErrorInfo(err) {
    const kind = (err && err.kind) || '';
    const msg = String((err && err.message) || err || '');
    if (kind === 'unsupported' || /압축 해제|DecompressionStream|WebAssembly|Worker/.test(msg))
      return { kind: 'unsupported', fallback: true,
        message: '이 브라우저는 오프라인 인식을 지원하지 않아요. 브라우저 인식으로 바꿨어요.' };
    if (kind === 'download' || /다운로드|fetch|network|NetworkError|Failed to fetch/i.test(msg))
      return { kind: 'download', fallback: false,
        message: '모델을 받지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요. ' +
          '브라우저 인식으로 바꾸면 바로 녹음할 수 있어요.' };
    if (kind === 'stall')
      return { kind: 'stall', fallback: false,
        message: '모델 다운로드가 멈춰서 중단했어요. 연결이 안정될 때 다시 시도해 주세요. ' +
          '브라우저 인식으로 바꾸면 바로 녹음할 수 있어요.' };
    if (kind === 'timeout')
      return { kind: 'timeout', fallback: false,
        message: '오프라인 인식이 너무 오래 걸려 중단했어요. 녹음은 남아 있으니 다시 인식을 눌러 보세요.' };
    if (kind === 'corrupt')
      return { kind: 'corrupt', fallback: false,
        message: '저장된 모델 파일이 깨져 있어 지웠어요. 다시 인식을 누르면 새로 받아요.' };
    if (kind === 'worker')
      return { kind: 'worker', fallback: false,
        message: '인식 엔진이 멈췄어요. 녹음은 남아 있으니 다시 인식을 눌러 보세요.' };
    return { kind: 'unknown', fallback: false,
      message: '오프라인 인식에 실패했어요' + (msg ? ': ' + msg : '') +
        ' 녹음은 남아 있으니 다시 인식을 눌러 보세요.' };
  }
  // Transcription must never hang the UI forever (worker crash, wedged
  // wasm). Budget scales with audio length: 60s base + 5x realtime.
  function transcribeTimeoutMs(pcmLength, sampleRate) {
    const sr = sampleRate > 0 ? sampleRate : 16000;
    const sec = Math.max(0, (+pcmLength || 0) / sr);
    return Math.round(60000 + sec * 5000);
  }
  // Old model caches (previous CACHE versions) must be deleted or they
  // eat the storage quota forever and can shadow nothing but space.
  function isStaleTinyCache(name, current) {
    return typeof name === 'string' && name.startsWith('tinyasr-') && name !== current;
  }
  // Speech span inside a recording (first/last frame above an energy
  // threshold), so exam WPM in offline mode is not diluted by the
  // silence before/after speaking. Returns seconds, 0 when silent.
  function speechSeconds(pcm, sampleRate) {
    const sr = sampleRate > 0 ? sampleRate : 16000;
    if (!pcm || !pcm.length) return 0;
    const frame = Math.max(1, Math.floor(sr * 0.02)); // 20ms
    let first = -1, last = -1;
    for (let off = 0; off < pcm.length; off += frame) {
      let sum = 0; const end = Math.min(pcm.length, off + frame);
      for (let i = off; i < end; i++) sum += pcm[i] * pcm[i];
      if (Math.sqrt(sum / (end - off)) > 0.01) {
        if (first < 0) first = off;
        last = end;
      }
    }
    if (first < 0) return 0;
    return Math.max(0.3, (last - first) / sr);
  }
  // ---- 내장 음성 (미리 생성한 문장별 mp3) ----
  // clip = { d: 전체 길이(초), w: 단어별 시작 위치(전체 대비 비율), a: data URI }
  // A-B 구간은 단어 시작 비율로 잘라 재생한다. 비율은 음소 수 기반 추정이라
  // 앞뒤로 여유를 둬서 첫/끝 단어가 잘리지 않게 한다.
  function clipSlice(clip, ab) {
    const d = clip && +clip.d > 0 ? +clip.d : 0;
    const w = clip && Array.isArray(clip.w) ? clip.w : [];
    if (!d || !Array.isArray(ab) || !ab.length || !w.length)
      return { start: 0, end: d };
    const lo = Math.min(Math.max(0, Math.min(...ab)), w.length - 1);
    const hi = ab.length === 1 ? w.length - 1
      : Math.min(Math.max(0, Math.max(...ab)), w.length - 1);
    const start = Math.max(0, (w[lo] || 0) * d - 0.08);
    const endFrac = hi + 1 < w.length ? w[hi + 1] : 1;
    const end = Math.min(d, endFrac * d + 0.18);
    return { start, end: Math.max(end, Math.min(d, start + 0.2)) };
  }
  // 내 문장 온라인 TTS: 한 번에 보낼 수 있는 길이로 단어 경계에서 나눈다.
  function chunkText(text, maxLen) {
    const max = maxLen > 0 ? maxLen : 180;
    const words = wordsOf(text);
    const chunks = [];
    let cur = '';
    for (const word of words) {
      if (cur && (cur.length + 1 + word.length) > max) { chunks.push(cur); cur = word; }
      else cur = cur ? cur + ' ' + word : word;
      while (cur.length > max) { chunks.push(cur.slice(0, max)); cur = cur.slice(max); }
    }
    if (cur) chunks.push(cur);
    return chunks;
  }
  function onlineTtsUrl(text, lang) {
    return 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=' +
      encodeURIComponent(lang === 'en-GB' ? 'en-GB' : 'en-US') +
      '&q=' + encodeURIComponent(String(text || ''));
  }
  // ---- 억양 평가 (영국식/미국식 가까움) ----
  // 단어 인식(STT)은 미국식으로 읽어도 만점이 나온다. 그래서 녹음을
  // 내장 기준 음성 2개(미국식·영국식)와 음향 비교한다: 로그멜 특징을
  // 뽑아 DTW 거리로 어느 쪽에 가까운지 본다. 절대적인 발음 실력이
  // 아니라 "기준 음성 중 어느 쪽에 가까운가"의 상대 지표이며, 화자
  // 음색·마이크·소음에 영향을 받는다. 검증(2027-01-02): 기준 음성과
  // 다른 합성 화자 6명 × 12문장 = 72개 중 68개(94%)가 맞는 쪽으로
  // 판정됐고, 체크포인트 단어 판정은 246개 중 84%였다. 실사람 녹음
  // 검증은 아직 없다. 그래서 화면에도 한계를 그대로 적는다.
  const ACCENT_BATH = new Set(('dance class glass grass path bath ask answer ' +
    'example plant chance advance demand rather master after laugh half calm ' +
    'father banana drama pasta').split(' '));
  const ACCENT_LOT = new Set(('hot lot job stop problem copy top box shop clock ' +
    'hospital possible office offer often dollar follow tomorrow sorry borrow ' +
    'chocolate coffee dog long wrong strong song').split(' '));
  const ACCENT_KIND = {
    trap: { label: '함정 단어', prio: 0 },
    bath: { label: '모음 (dance류)', prio: 1,
      us: '/æ/ (댄스)', uk: '/ɑː/ (단스)', note: 'UK는 길게 벌린 모음, US는 짧은 애' },
    lot: { label: '모음 (hot류)', prio: 1,
      us: '/ɑː/', uk: '/ɒ/', note: 'UK는 입술을 둥글게 한 짧은 오, US는 아에 가까움' },
    flap: { label: 't 소리', prio: 2,
      us: '혀끝 치는 소리', uk: '또렷한 t', note: 'US는 t가 d처럼 짧게, UK는 t를 또렷하게' },
    rhotic: { label: 'r 소리', prio: 3,
      us: 'r 발음', uk: 'r 없이 모음', note: 'UK는 모음 뒤 r를 발음하지 않음 (다음 단어가 모음으로 시작하면 연결될 수 있음)' }
  };
  // 문장에서 미국식/영국식이 갈리는 체크포인트 단어를 찾는다.
  // 최대 5개, 함정 단어를 먼저 고르고 문장 순서로 돌려준다.
  function accentCheckpoints(text, traps) {
    const trapMap = new Map((traps || []).map(t => [normWord(t.word), t]));
    const found = [];
    wordsOf(text).forEach((w, i) => {
      const n = normWord(w);
      let kind = null;
      if (trapMap.has(n)) kind = 'trap';
      else if (ACCENT_BATH.has(n)) kind = 'bath';
      else if (ACCENT_LOT.has(n)) kind = 'lot';
      else if (/(tter|tto|tle|ity|ety|aty|oty|uting|eting|iting|ating|oter|uter|ater|eter|iter|otal|etal|ital|pital)$/.test(n)) kind = 'flap';
      else if (/[aeiou]r([^aeiouy]|$)/.test(n)) kind = 'rhotic';
      if (!kind) return;
      const t = trapMap.get(n);
      const meta = ACCENT_KIND[kind];
      found.push({
        index: i, word: w.replace(/[^A-Za-z'’-]/g, '') || w, kind,
        label: meta.label, prio: meta.prio,
        us: t ? t.us : meta.us, uk: t ? t.uk : meta.uk,
        note: t ? t.note : meta.note
      });
    });
    return found.sort((a, b) => a.prio - b.prio || a.index - b.index)
      .slice(0, 5).sort((a, b) => a.index - b.index);
  }
  // 로그멜 특징: 25ms 프레임/10ms 이동, 멜 26개 + 변화량(delta).
  // 무음 프레임은 빼고, 문장 평균·분산을 맞춰 화자 음색 차이를 줄인다.
  // 반환 frames는 [n x 52] 평탄 배열, kept는 남은 프레임의 원래 위치.
  function melFeatures(pcm, sampleRate) {
    const sr = sampleRate > 0 ? sampleRate : 16000;
    if (!pcm || pcm.length < sr * 0.3) return null;
    const x = new Float32Array(pcm.length);
    x[0] = pcm[0];
    for (let i = 1; i < pcm.length; i++) x[i] = pcm[i] - 0.97 * pcm[i - 1];
    const fl = Math.round(sr * 0.025), hop = Math.round(sr * 0.01);
    const total = Math.max(1, Math.floor((x.length - fl) / hop) + 1);
    const NFFT = 512, NBIN = NFFT / 2 + 1, NMEL = 26;
    // 멜 필터뱅크
    const hz2mel = f => 2595 * Math.log10(1 + f / 700);
    const mel2hz = m => 700 * (Math.pow(10, m / 2595) - 1);
    const bins = [];
    for (let i = 0; i < NMEL + 2; i++) {
      const f = mel2hz(hz2mel(100) + (hz2mel(sr / 2) - hz2mel(100)) * i / (NMEL + 1));
      bins.push(Math.floor((NFFT + 1) * f / sr));
    }
    const fb = [];
    for (let m = 0; m < NMEL; m++) {
      const row = new Float32Array(NBIN);
      for (let k = bins[m]; k < bins[m + 1] && k < NBIN; k++)
        row[k] = (k - bins[m]) / Math.max(1, bins[m + 1] - bins[m]);
      for (let k = bins[m + 1]; k < bins[m + 2] && k < NBIN; k++)
        row[k] = (bins[m + 2] - k) / Math.max(1, bins[m + 2] - bins[m + 1]);
      fb.push(row);
    }
    const win = new Float32Array(fl);
    for (let i = 0; i < fl; i++) win[i] = 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (fl - 1));
    const melAll = new Float32Array(total * NMEL);
    const energy = new Float32Array(total);
    const re = new Float32Array(NFFT), im = new Float32Array(NFFT);
    let maxEnergy = -Infinity;
    for (let t = 0; t < total; t++) {
      re.fill(0); im.fill(0);
      let sum = 0;
      for (let i = 0; i < fl; i++) {
        const v = (x[t * hop + i] || 0) * win[i];
        re[i] = v; sum += v * v;
      }
      energy[t] = Math.log(Math.max(sum / fl, 1e-12));
      if (energy[t] > maxEnergy) maxEnergy = energy[t];
      fftInPlace(re, im);
      for (let m = 0; m < NMEL; m++) {
        let s = 0; const row = fb[m];
        for (let k = 0; k < NBIN; k++) if (row[k]) s += row[k] * (re[k] * re[k] + im[k] * im[k]);
        melAll[t * NMEL + m] = Math.log(Math.max(s, 1e-10));
      }
    }
    const kept = [];
    for (let t = 0; t < total; t++) if (energy[t] > maxEnergy - 7) kept.push(t);
    if (kept.length < 30) return null; // 0.3초 미만 발화는 판정 불가
    const n = kept.length, dim = NMEL * 2;
    const frames = new Float32Array(n * dim);
    const mean = new Float32Array(NMEL), sd = new Float32Array(NMEL);
    kept.forEach(t => { for (let m = 0; m < NMEL; m++) mean[m] += melAll[t * NMEL + m] / n; });
    kept.forEach(t => {
      for (let m = 0; m < NMEL; m++) { const d = melAll[t * NMEL + m] - mean[m]; sd[m] += d * d / n; }
    });
    for (let m = 0; m < NMEL; m++) sd[m] = Math.sqrt(sd[m]) + 1e-6;
    kept.forEach((t, i) => {
      for (let m = 0; m < NMEL; m++)
        frames[i * dim + m] = (melAll[t * NMEL + m] - mean[m]) / sd[m];
    });
    for (let i = 0; i < n; i++) {
      const prev = Math.max(0, i - 1), next = Math.min(n - 1, i + 1);
      const denom = next - prev || 1;
      for (let m = 0; m < NMEL; m++)
        frames[i * dim + NMEL + m] =
          (frames[next * dim + m] - frames[prev * dim + m]) / denom;
    }
    return { frames, n, dim, kept: Int32Array.from(kept), totalFrames: total };
  }
  function fftInPlace(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let tmp = re[i]; re[i] = re[j]; re[j] = tmp;
        tmp = im[i]; im[i] = im[j]; im[j] = tmp;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len;
      const wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cwr = 1, cwi = 0;
        for (let k = 0; k < len / 2; k++) {
          const a = i + k, b = a + len / 2;
          const vr = re[b] * cwr - im[b] * cwi;
          const vi = re[b] * cwi + im[b] * cwr;
          re[b] = re[a] - vr; im[b] = im[a] - vi;
          re[a] += vr; im[a] += vi;
          const nwr = cwr * wr - cwi * wi;
          cwi = cwr * wi + cwi * wr; cwr = nwr;
        }
      }
    }
  }
  // DTW 거리 (프레임 수로 나눈 평균). a/b는 melFeatures 결과 또는
  // {frames, n, dim} 구간. withPath면 정렬 경로도 돌려준다.
  function dtwDistance(a, b, withPath) {
    if (!a || !b || !a.n || !b.n) return withPath ? null : Infinity;
    const n = a.n, m = b.n, dim = a.dim;
    const band = Math.max(30, Math.floor(0.25 * Math.max(n, m)));
    const INF = 1e18;
    const D = new Float64Array(n * m).fill(INF);
    for (let i = 0; i < n; i++) {
      const lo = Math.max(0, Math.floor(i * m / n) - band);
      const hi = Math.min(m, Math.floor(i * m / n) + band + 1);
      for (let j = lo; j < hi; j++) {
        let s = 0;
        const ao = i * dim, bo = j * dim;
        for (let d = 0; d < dim; d++) { const diff = a.frames[ao + d] - b.frames[bo + d]; s += diff * diff; }
        let best = INF;
        if (i === 0 && j === 0) best = 0;
        else {
          if (i > 0) best = Math.min(best, D[(i - 1) * m + j]);
          if (j > 0) best = Math.min(best, D[i * m + j - 1]);
          if (i > 0 && j > 0) best = Math.min(best, D[(i - 1) * m + j - 1]);
        }
        D[i * m + j] = Math.sqrt(s) + (best >= INF ? 0 : best);
      }
    }
    const dist = D[n * m - 1] / (n + m);
    if (!withPath) return dist;
    const path = [];
    let i = n - 1, j = m - 1;
    while (i > 0 || j > 0) {
      path.push([i, j]);
      let bi = i, bj = j, bv = INF;
      if (i > 0 && j > 0 && D[(i - 1) * m + j - 1] < bv) { bv = D[(i - 1) * m + j - 1]; bi = i - 1; bj = j - 1; }
      if (i > 0 && D[(i - 1) * m + j] < bv) { bv = D[(i - 1) * m + j]; bi = i - 1; bj = j; }
      if (j > 0 && D[i * m + j - 1] < bv) { bv = D[i * m + j - 1]; bi = i; bj = j - 1; }
      if (bi === i && bj === j) break;
      i = bi; j = bj;
    }
    path.push([0, 0]); path.reverse();
    return { dist, path };
  }
  function featureSlice(feat, fromFrame, toFrame) {
    const from = Math.max(0, fromFrame), to = Math.min(feat.n, toFrame);
    if (to - from < 1) return null;
    return {
      frames: feat.frames.subarray(from * feat.dim, to * feat.dim),
      n: to - from, dim: feat.dim
    };
  }
  // 기준 음성에서 단어 구간(시작 비율 기준)을 잘라낸다.
  function refWordSlice(feat, fracs, wordIndex) {
    if (!feat || !Array.isArray(fracs) || wordIndex >= fracs.length) return null;
    const pad = 0.015;
    const lo = (fracs[wordIndex] - pad) * feat.totalFrames;
    const hi = ((wordIndex + 1 < fracs.length ? fracs[wordIndex + 1] : 1) + pad) * feat.totalFrames;
    let from = -1, to = -1;
    for (let i = 0; i < feat.n; i++) {
      if (feat.kept[i] >= lo && feat.kept[i] < hi) { if (from < 0) from = i; to = i + 1; }
    }
    return from < 0 ? null : featureSlice(feat, from, to);
  }
  // 억양 평가 본체. user/uk/us는 melFeatures 결과, fracs는 기준 음성의
  // 단어 시작 비율. margin > 0이면 영국식 쪽, < 0이면 미국식 쪽.
  // 점수는 검증 분포(영국식 녹음 margin 평균 +0.26, 미국식 -0.46)에
  // 맞춘 상대 지표다. |margin|이 작으면 판정 어려움으로 둔다.
  // 긴 녹음은 프레임을 평균해 줄인다. 안 줄이면 DTW 계산이 프레임 수의
  // 제곱으로 늘어 폰에서 화면이 멈출 수 있다.
  function downsampleFeature(feat, maxFrames) {
    let f = feat;
    while (f && f.n > maxFrames) {
      const n = Math.ceil(f.n / 2);
      const frames = new Float32Array(n * f.dim);
      for (let i = 0; i < n; i++) {
        const a = Math.min(f.n - 1, i * 2), b = Math.min(f.n - 1, i * 2 + 1);
        for (let d = 0; d < f.dim; d++)
          frames[i * f.dim + d] = (f.frames[a * f.dim + d] + f.frames[b * f.dim + d]) / 2;
      }
      f = { ...f, frames, n };
    }
    return f;
  }
  function accentEvaluate(opts) {
    const o = { ...(opts || {}) };
    if (!o.user || !o.uk || !o.us) return null;
    // 기준 음성은 단어 위치(kept) 매핑이 필요해 줄이지 않는다(약 5초라 짧다).
    o.user = downsampleFeature(o.user, 900);
    const aligned = dtwDistance(o.user, o.uk, true);
    const distUk = aligned.dist;
    const distUs = dtwDistance(o.user, o.us);
    if (!Number.isFinite(distUk) || !Number.isFinite(distUs)) return null;
    const margin = distUs - distUk;
    const target = o.target === 'en-GB' ? 'en-GB' : 'en-US';
    const raw = target === 'en-GB' ? 50 + margin * 110 : 50 - margin * 90;
    const score = Math.max(3, Math.min(98, Math.round(raw)));
    const verdict = Math.abs(margin) < 0.05 ? 'unclear' : margin > 0 ? 'uk' : 'us';
    const checkpoints = accentCheckpoints(o.text, o.traps).map(cp => {
      const ukSeg = refWordSlice(o.uk, o.ukFracs, cp.index);
      const usSeg = refWordSlice(o.us, o.usFracs, cp.index);
      // 내 녹음에서 해당 단어 구간: 영국식 기준과의 정렬 경로로 찾는다.
      let userSeg = null;
      if (ukSeg && Array.isArray(o.ukFracs)) {
        const lo = (o.ukFracs[cp.index] - 0.015) * o.uk.totalFrames;
        const hi = ((cp.index + 1 < o.ukFracs.length ? o.ukFracs[cp.index + 1] : 1) + 0.015) * o.uk.totalFrames;
        let refFrom = -1, refTo = -1;
        for (let i = 0; i < o.uk.n; i++)
          if (o.uk.kept[i] >= lo && o.uk.kept[i] < hi) { if (refFrom < 0) refFrom = i; refTo = i; }
        if (refFrom >= 0) {
          let uFrom = -1, uTo = -1;
          aligned.path.forEach(([ui, ri]) => {
            if (ri >= refFrom && ri <= refTo) { if (uFrom < 0) uFrom = ui; uTo = ui; }
          });
          if (uFrom >= 0) userSeg = featureSlice(o.user, uFrom, uTo + 1);
        }
      }
      let cpMargin = null, cpVerdict = 'unclear';
      if (userSeg && ukSeg && usSeg && userSeg.n >= 3 && ukSeg.n >= 3 && usSeg.n >= 3) {
        cpMargin = dtwDistance(userSeg, usSeg) - dtwDistance(userSeg, ukSeg);
        cpVerdict = Math.abs(cpMargin) < 0.12 ? 'unclear' : cpMargin > 0 ? 'uk' : 'us';
      }
      return { ...cp, margin: cpMargin, verdict: cpVerdict };
    });
    return { margin, distUk, distUs, verdict, score, target, checkpoints };
  }
  const api = {
    tinyErrorInfo, transcribeTimeoutMs, isStaleTinyCache, speechSeconds,
    clipSlice, chunkText, onlineTtsUrl,
    accentCheckpoints, melFeatures, dtwDistance, accentEvaluate,
    wordsOf, normWord, wpm, wpmDiff, clampTargetWpm, rangeText, voiceKey,
    normalizeVoiceLang, voiceAccent, voiceScore, classifyVoices, pickVoice, voiceStatus,
    pitchFrameStep, canSaveAttempt, uniqueId,
    wordDiff, accuracy, trapTags, sanitizeAttempts, sanitizeCustom, clampRate,
    mergeTranscript, createTranscriptAccumulator,
    sanitizeKeywords, filterSentences, shuffled, pickExam, vocabChoices, pronScore, sanitizeExams,
    speedScore, gradeOf, evaluateRecording,
    applyExamScore, canExamRecord,
    recordBlockReason, examRecordBlockReason, isStuckStarting,
    micErrorMessage, pickRecorderMimeType, RECORDER_MIME_CANDIDATES
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PSLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
