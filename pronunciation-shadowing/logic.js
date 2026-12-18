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
  // Pronunciation exam score: STT accuracy 70% + WPM closeness to target 30%.
  function pronScore(accuracyPct, actualWpm, targetWpm) {
    const acc = Math.max(0, Math.min(100, +accuracyPct || 0));
    const t = clampTargetWpm(targetWpm);
    const speed = actualWpm > 0 ? Math.max(0, 100 - Math.abs(actualWpm - t) / t * 200) : 0;
    return Math.round(acc * 0.7 + speed * 0.3);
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
  const api = {
    wordsOf, normWord, wpm, wpmDiff, clampTargetWpm, rangeText, voiceKey,
    pitchFrameStep, canSaveAttempt, uniqueId,
    wordDiff, accuracy, trapTags, sanitizeAttempts, sanitizeCustom, clampRate,
    mergeTranscript, createTranscriptAccumulator,
    sanitizeKeywords, filterSentences, shuffled, pickExam, vocabChoices, pronScore, sanitizeExams,
    applyExamScore, canExamRecord
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PSLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
