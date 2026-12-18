// Pure logic: WPM, word diff, trap tagging, storage sanitize. Browser + Node.
(function (root) {
  'use strict';
  function wordsOf(text) {
    return String(text || '').trim().split(/\s+/).filter(Boolean);
  }
  function normWord(w) {
    return String(w || '').toLowerCase().replace(/[^a-z0-9']/g, '');
  }
  function wpm(wordCount, seconds) {
    if (!wordCount || !seconds || seconds <= 0) return 0;
    return Math.round(wordCount / (seconds / 60));
  }
  function wpmDiff(actual, target) { return actual - target; }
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
  function accuracy(original, transcript) {
    const total = wordsOf(original).length;
    if (!total) return 0;
    const same = wordDiff(original, transcript).filter(d => d.type === 'same').length;
    return Math.round(same / total * 100);
  }
  function trapTags(text, traps) {
    const set = new Set(wordsOf(text).map(normWord));
    return (traps || []).filter(t => set.has(t.word));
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
    return raw.filter(x => x && typeof x.text === 'string' && x.text.trim())
      .map(x => ({ id: String(x.id || Date.now()), text: x.text.trim().slice(0, 500), category: 'custom' }))
      .slice(0, 200);
  }
  function clampRate(r) { r = +r; return Number.isFinite(r) ? Math.min(1.3, Math.max(0.6, r)) : 1; }
  const api = { wordsOf, normWord, wpm, wpmDiff, wordDiff, accuracy, trapTags, sanitizeAttempts, sanitizeCustom, clampRate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PSLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
