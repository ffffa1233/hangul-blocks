// 문제 절차 생성기: 무작위 국면을 만들고 엔진으로 정답 존재를 검증해
// problems.js 로 내보낸다. 실행: node tools/generate-problems.mjs
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const E = require('../engine.js');
const here = dirname(fileURLToPath(import.meta.url));

// 결정적 난수
let seed = 20261218;
function rng() {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (n) => Math.floor(rng() * n);
const pick = (arr) => arr[ri(arr.length)];

function buildState(placements) {
  const board = new Array(64).fill(null);
  for (const [sq, p] of placements) board[sq] = p;
  return { board, turn: 'w', castling: '', ep: -1, halfmove: 0, fullmove: 1 };
}
function kingsOk(board) {
  const wk = board.indexOf('K'), bk = board.indexOf('k');
  if (wk < 0 || bk < 0) return false;
  const df = Math.abs((wk & 7) - (bk & 7)), dr = Math.abs((wk >> 3) - (bk >> 3));
  return df > 1 || dr > 1;
}
function legalPosition(state) {
  if (!kingsOk(state.board)) return false;
  if (E.inCheck(state, 'b')) return false; // 백 차례에 흑 킹이 체크면 불법
  // 폰이 1/8랭크에 있으면 불법
  for (let f = 0; f < 8; f++) {
    const top = state.board[f], bottom = state.board[56 + f];
    if (top === 'p' || top === 'P' || bottom === 'p' || bottom === 'P') return false;
  }
  return true;
}

function matingMoves(state) {
  return E.legalMoves(state).filter((m) => {
    const next = E.makeMove(state, m);
    return E.inCheck(next, 'b') && E.legalMoves(next).length === 0;
  });
}
// 2수 메이트의 첫 수들 (1수 메이트는 제외, 모든 응수에 메이트 존재)
function mateIn2Keys(state) {
  if (matingMoves(state).length) return [];
  const keys = [];
  for (const m of E.legalMoves(state)) {
    const next = E.makeMove(state, m);
    const replies = E.legalMoves(next);
    if (!replies.length) continue; // 스테일메이트
    if (replies.every((r) => matingMoves(E.makeMove(next, r)).length > 0)) keys.push(m);
  }
  return keys;
}
// 퀸을 강제로 따는 첫 수 (즉시 퀸 캡처는 제외, 모든 응수 후 퀸 캡처 가능)
function winQueenKeys(state) {
  const moves = E.legalMoves(state);
  if (moves.some((m) => m.captured === 'q')) return []; // 이미 바로 딸 수 있으면 제외
  const keys = [];
  for (const m of moves) {
    if (!m.captured && !E.inCheck(E.makeMove(state, m), 'b')) {
      // 체크도 캡처도 아닌 수는 퀸 공격이어야 함
      const next = E.makeMove(state, m);
      const qSq = next.board.indexOf('q');
      if (qSq < 0 || !E.isAttacked(next.board, qSq, 'w')) continue;
    }
    const next = E.makeMove(state, m);
    const replies = E.legalMoves(next);
    if (!replies.length) continue;
    const ok = replies.every((r) => {
      const after = E.makeMove(next, r);
      return E.legalMoves(after).some((w) => w.captured === 'q');
    });
    if (ok) keys.push(m);
  }
  return keys;
}

const edgeSquares = [];
for (let i = 0; i < 64; i++) {
  const f = i & 7, r = i >> 3;
  if (f === 0 || f === 7 || r === 0 || r === 7) edgeSquares.push(i);
}
function randomSquares(n, pool) {
  const used = new Set(), out = [];
  while (out.length < n) {
    const sq = pool ? pick(pool) : ri(64);
    if (!used.has(sq)) { used.add(sq); out.push(sq); }
  }
  return out;
}
// 기물 구성으로 무작위 국면 생성. bkEdge: 흑 킹을 가장자리에 둘 확률
function randomPosition(whitePieces, blackPieces, bkEdge = 0.8) {
  const total = 2 + whitePieces.length + blackPieces.length;
  const squares = [];
  const used = new Set();
  const bk = rng() < bkEdge ? pick(edgeSquares) : ri(64);
  squares.push(bk); used.add(bk);
  while (squares.length < total) {
    const sq = ri(64);
    if (!used.has(sq)) { used.add(sq); squares.push(sq); }
  }
  const placements = [[squares[0], 'k'], [squares[1], 'K']];
  whitePieces.forEach((p, i) => placements.push([squares[2 + i], p]));
  blackPieces.forEach((p, i) => placements.push([squares[2 + whitePieces.length + i], p]));
  return buildState(placements);
}

function generate(count, sampler, keyFn, goal, title, seen) {
  const out = [];
  let tries = 0;
  while (out.length < count && tries < count * 4000) {
    tries++;
    const state = sampler();
    if (!legalPosition(state)) continue;
    const fen = E.toFEN(state);
    if (seen.has(fen)) continue;
    const keys = keyFn(state);
    if (!keys.length) continue;
    seen.add(fen);
    out.push({ fen, goal, solution: E.moveToUCI(keys[0]), title });
  }
  if (out.length < count) throw new Error(`${title}: ${out.length}/${count} 생성 실패 (시도 ${tries})`);
  console.log(`${title}: ${out.length}개 (시도 ${tries})`);
  return out;
}

const seen = new Set();
const levels = { basic: [], beginner: [], intermediate: [], advanced: [] };

// 기초: 퀸/룩 1수 메이트
levels.basic.push(...generate(60, () => randomPosition(['Q'], []), matingMoves, 'mate1', '퀸으로 1수 메이트', seen));
levels.basic.push(...generate(50, () => randomPosition(['R', pick(['R', 'B', 'N'])], [pick(['p', 'p', 'n'])]), matingMoves, 'mate1', '룩으로 1수 메이트', seen));

// 초급: 다양한 기물 1수 메이트 + 쉬운 2수 메이트
levels.beginner.push(...generate(35, () => randomPosition(['Q', pick(['N', 'B', 'R'])], [pick(['p', 'n', 'b']), pick(['p', 'p'])]), matingMoves, 'mate1', '1수 메이트', seen));
levels.beginner.push(...generate(25, () => randomPosition([pick(['N', 'B']), 'Q'], ['p']), matingMoves, 'mate1', '1수 메이트', seen));
levels.beginner.push(...generate(50, () => randomPosition(['Q', 'R'], [pick(['p', 'p', 'n'])]), mateIn2Keys, 'mate2', '2수 메이트', seen));

// 중급: 2수 메이트 + 포크 등으로 퀸 따기
levels.intermediate.push(...generate(45, () => randomPosition(['Q'], ['p', 'p']), mateIn2Keys, 'mate2', '2수 메이트', seen));
levels.intermediate.push(...generate(25, () => randomPosition(['R', 'B'], ['p']), mateIn2Keys, 'mate2', '2수 메이트', seen));
levels.intermediate.push(...generate(40, () => randomPosition([pick(['N', 'N', 'B', 'R'])], ['q'], 0.3), winQueenKeys, 'winQueen', '퀸을 따세요', seen));

// 고급: 수비 기물이 있는 2수 메이트 + 퀸 따기
levels.advanced.push(...generate(45, () => randomPosition(['Q'], [pick(['r', 'n', 'b']), 'p']), mateIn2Keys, 'mate2', '2수 메이트', seen));
levels.advanced.push(...generate(35, () => randomPosition([pick(['R', 'B', 'N']), pick(['B', 'N'])], ['p', 'p']), mateIn2Keys, 'mate2', '2수 메이트', seen));
levels.advanced.push(...generate(30, () => randomPosition([pick(['N', 'B', 'R', 'Q'])], ['q', pick(['p', 'n', 'r'])], 0.3), winQueenKeys, 'winQueen', '퀸을 따세요', seen));

const body = `// 절차 생성·검증된 문제 은행 (tools/generate-problems.mjs 로 생성, 엔진으로 정답 검증)
// goal: mate1=1수 메이트, mate2=2수 메이트, winQueen=퀸 강제 캡처. solution은 대표 정답(UCI).
(function (global) {
  'use strict';
  var PROBLEMS = ${JSON.stringify(levels)};
  if (typeof module !== 'undefined' && module.exports) module.exports = PROBLEMS;
  global.ChessProblems = PROBLEMS;
})(typeof window !== 'undefined' ? window : globalThis);
`;
writeFileSync(join(here, '..', 'problems.js'), body);
console.log('총', Object.values(levels).reduce((a, b) => a + b.length, 0), '문제 -> problems.js');
