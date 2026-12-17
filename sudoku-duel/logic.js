// Sudoku logic: seeded RNG, solution generation, unique-solution hole digging.
// Works in browser (window.SudokuLogic) and Node (module.exports / ESM default via createRequire in tests use vm).
(function (global) {
  'use strict';

  var DIFFICULTIES = {
    easy:   { key: 'easy',   label: '하', minClues: 38, maxClues: 42, targetClues: 40 },
    medium: { key: 'medium', label: '중', minClues: 30, maxClues: 34, targetClues: 32 },
    hard:   { key: 'hard',   label: '상', minClues: 24, maxClues: 28, targetClues: 26 },
    master: { key: 'master', label: '마스터', minClues: 21, maxClues: 23, targetClues: 22 }
  };

  // String seed -> 32-bit hash (xmur3-ish)
  function hashSeed(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  }

  // mulberry32 PRNG
  function makeRng(seedInt) {
    var a = seedInt >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rng) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  // Candidate bitmask helpers. Board: Array(81) of 0..9.
  function candidatesMask(board, idx) {
    var r = Math.floor(idx / 9), c = idx % 9, used = 0, i, v;
    for (i = 0; i < 9; i++) {
      v = board[r * 9 + i]; if (v) used |= 1 << v;
      v = board[i * 9 + c]; if (v) used |= 1 << v;
    }
    var br = r - (r % 3), bc = c - (c % 3);
    for (var dr = 0; dr < 3; dr++) for (var dc = 0; dc < 3; dc++) {
      v = board[(br + dr) * 9 + (bc + dc)]; if (v) used |= 1 << v;
    }
    return (~used) & 0x3FE; // bits 1..9
  }

  function popcount(x) { var n = 0; while (x) { x &= x - 1; n++; } return n; }

  // Count solutions, stop at cap. MRV heuristic for speed.
  function countSolutions(boardIn, cap) {
    var board = boardIn.slice();
    var count = 0;
    function solve() {
      if (count >= cap) return;
      var best = -1, bestMask = 0, bestN = 10;
      for (var i = 0; i < 81; i++) {
        if (board[i] === 0) {
          var mask = candidatesMask(board, i);
          var n = popcount(mask);
          if (n === 0) return;
          if (n < bestN) { bestN = n; best = i; bestMask = mask; if (n === 1) break; }
        }
      }
      if (best === -1) { count++; return; }
      for (var d = 1; d <= 9; d++) {
        if (bestMask & (1 << d)) {
          board[best] = d;
          solve();
          board[best] = 0;
          if (count >= cap) return;
        }
      }
    }
    solve();
    return count;
  }

  function generateSolution(rng) {
    var board = new Array(81).fill(0);
    function fill(pos) {
      if (pos === 81) return true;
      var mask = candidatesMask(board, pos);
      var digits = [];
      for (var d = 1; d <= 9; d++) if (mask & (1 << d)) digits.push(d);
      shuffle(digits, rng);
      for (var k = 0; k < digits.length; k++) {
        board[pos] = digits[k];
        if (fill(pos + 1)) return true;
        board[pos] = 0;
      }
      return false;
    }
    fill(0);
    return board;
  }

  function isValidSolution(board) {
    if (!board || board.length !== 81) return false;
    function unitOk(cells) {
      var seen = 0;
      for (var i = 0; i < 9; i++) {
        var v = board[cells[i]];
        if (v < 1 || v > 9 || (seen & (1 << v))) return false;
        seen |= 1 << v;
      }
      return true;
    }
    var r, c, cells;
    for (r = 0; r < 9; r++) { cells = []; for (c = 0; c < 9; c++) cells.push(r * 9 + c); if (!unitOk(cells)) return false; }
    for (c = 0; c < 9; c++) { cells = []; for (r = 0; r < 9; r++) cells.push(r * 9 + c); if (!unitOk(cells)) return false; }
    for (var br = 0; br < 9; br += 3) for (var bc = 0; bc < 9; bc += 3) {
      cells = [];
      for (var dr = 0; dr < 3; dr++) for (var dc = 0; dc < 3; dc++) cells.push((br + dr) * 9 + bc + dc);
      if (!unitOk(cells)) return false;
    }
    return true;
  }

  // One dig attempt from a fresh solution. Returns { puzzle, solution, clues }.
  function digAttempt(rng, targetClues) {
    var solution = generateSolution(rng);
    var puzzle = solution.slice();
    var order = shuffle(Array.from({ length: 81 }, function (_, i) { return i; }), rng);
    var clues = 81;
    // Dig holes in shuffled order, keep removal only if solution stays unique.
    // Two passes help reach low clue counts for hard/master.
    for (var pass = 0; pass < 2 && clues > targetClues; pass++) {
      for (var k = 0; k < order.length && clues > targetClues; k++) {
        var idx = order[k];
        if (puzzle[idx] === 0) continue;
        var saved = puzzle[idx];
        puzzle[idx] = 0;
        if (countSolutions(puzzle, 2) !== 1) {
          puzzle[idx] = saved;
        } else {
          clues--;
        }
      }
    }
    return { puzzle: puzzle, solution: solution, clues: clues };
  }

  // Generate a puzzle. seed: string. difficulty: 'easy'|'medium'|'hard'|'master'
  // Returns { puzzle, solution, clues, seed, difficulty }
  // Master (target 22 clues): a single dig usually stalls at 23-25 clues, so
  // retry with seed-derived fresh solutions until <=23 clues (max 40 attempts,
  // keep the best). Deterministic: same seed always yields the same puzzle.
  // Measured: 22-23 clues, ~0.1s average. Uniqueness is guaranteed by digging.
  function generatePuzzle(seed, difficulty) {
    var diff = DIFFICULTIES[difficulty] || DIFFICULTIES.medium;
    if (diff.key !== 'master') {
      var single = digAttempt(makeRng(hashSeed(String(seed) + '|' + diff.key)), diff.targetClues);
      return { puzzle: single.puzzle, solution: single.solution, clues: single.clues, seed: String(seed), difficulty: diff.key };
    }
    var best = null;
    for (var attempt = 0; attempt < 40; attempt++) {
      var r = digAttempt(makeRng(hashSeed(String(seed) + '|master|' + attempt)), diff.targetClues);
      if (!best || r.clues < best.clues) best = r;
      if (best.clues <= diff.maxClues) break;
    }
    return { puzzle: best.puzzle, solution: best.solution, clues: best.clues, seed: String(seed), difficulty: diff.key };
  }

  function randomSeed(rng) {
    var chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    var s = '';
    var r = rng || Math.random;
    for (var i = 0; i < 6; i++) s += chars[Math.floor(r() * chars.length)];
    return s;
  }

  // Puzzle code: SD-<difficulty letter>-<seed>  e.g. SD-M-K7QX2A
  var DIFF_LETTER = { easy: 'E', medium: 'M', hard: 'H', master: 'X' };
  var LETTER_DIFF = { E: 'easy', M: 'medium', H: 'hard', X: 'master' };

  function makeCode(seed, difficulty) {
    return 'SD-' + (DIFF_LETTER[difficulty] || 'M') + '-' + String(seed).toUpperCase();
  }

  function parseCode(code) {
    if (!code) return null;
    var m = String(code).trim().toUpperCase().match(/^SD-([EMHX])-([A-Z0-9]{4,10})$/);
    if (!m) return null;
    return { difficulty: LETTER_DIFF[m[1]], seed: m[2] };
  }

  // Help modes: 'nohint' (default, pure — no red marks/mistakes/hints) | 'hint'
  var HELP_MODES = {
    nohint: { key: 'nohint', label: '노힌트 모드' },
    hint:   { key: 'hint',   label: '힌트 모드' }
  };
  function normalizeHelpMode(v) { return v === 'hint' ? 'hint' : 'nohint'; }
  function helpModeLabel(v) { return HELP_MODES[normalizeHelpMode(v)].label; }

  // Result code for code-duel comparison. No-hint results omit mistakes/hints.
  function makeResultCode(code, seconds, mistakes, hintsUsed, helpMode) {
    if (helpMode === 'nohint') {
      return code + ' 결과 ' + formatTime(seconds) + ' · ' + HELP_MODES.nohint.label;
    }
    var base = code + ' 결과 ' + formatTime(seconds) + ' · 실수 ' + mistakes + ' · 힌트 ' + hintsUsed;
    return helpMode === 'hint' ? base + ' · ' + HELP_MODES.hint.label : base;
  }

  // Elapsed whole seconds from wall-clock stamps, excluding paused time.
  // pauseStartMs: when the current pause began, or null/0 when running.
  // Timestamp-based so background-tab timer throttling cannot undercount.
  function elapsedSeconds(startMs, nowMs, pausedMs, pauseStartMs) {
    if (!startMs) return 0;
    var paused = pausedMs || 0;
    if (pauseStartMs) paused += Math.max(0, nowMs - pauseStartMs);
    return Math.max(0, Math.floor((nowMs - startMs - paused) / 1000));
  }

  // Stable app height: mobile address-bar show/hide changes only the
  // viewport height. Re-measure only when the width changes (rotation /
  // window resize), so the board never resizes while scrolling.
  function shouldUpdateAppHeight(prevW, newW) {
    return !prevW || Math.abs(newW - prevW) > 1;
  }

  function formatTime(sec) {
    sec = isFinite(sec) ? Math.max(0, Math.floor(sec)) : 0;
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  var api = {
    DIFFICULTIES: DIFFICULTIES,
    hashSeed: hashSeed,
    makeRng: makeRng,
    countSolutions: countSolutions,
    generateSolution: generateSolution,
    isValidSolution: isValidSolution,
    generatePuzzle: generatePuzzle,
    randomSeed: randomSeed,
    makeCode: makeCode,
    parseCode: parseCode,
    makeResultCode: makeResultCode,
    HELP_MODES: HELP_MODES,
    normalizeHelpMode: normalizeHelpMode,
    helpModeLabel: helpModeLabel,
    elapsedSeconds: elapsedSeconds,
    shouldUpdateAppHeight: shouldUpdateAppHeight,
    formatTime: formatTime
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SudokuLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
