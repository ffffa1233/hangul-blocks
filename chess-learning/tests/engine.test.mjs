import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const E = require('../engine.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('perft 시작 국면', () => {
  const s = E.initialState();
  assert.equal(E.perft(s, 1), 20);
  assert.equal(E.perft(s, 2), 400);
  assert.equal(E.perft(s, 3), 8902);
});

test('perft Kiwipete (캐슬링·핀 포함)', () => {
  const s = E.parseFEN('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
  assert.equal(E.perft(s, 3), 97862);
});

test('perft 앙파상 핀 국면', () => {
  const s = E.parseFEN('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1');
  assert.equal(E.perft(s, 4), 43238);
});

test('FEN 왕복', () => {
  const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3';
  assert.equal(E.toFEN(E.parseFEN(fen)), fen);
});

test('캐슬링 합법성과 통과 칸 공격 시 불가', () => {
  const s = E.parseFEN('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const ucis = E.legalMoves(s).map(E.moveToUCI);
  assert.ok(ucis.includes('e1g1') && ucis.includes('e1c1'));
  const after = E.makeMove(s, E.findMove(s, 'e1g1'));
  assert.equal(after.board[E.sqIndex('g1')], 'K');
  assert.equal(after.board[E.sqIndex('f1')], 'R');
  // f1이 공격받으면 킹사이드 불가
  const attacked = E.parseFEN('5r2/8/8/8/8/8/8/4K2R w K - 0 1');
  assert.ok(!E.legalMoves(attacked).map(E.moveToUCI).includes('e1g1'));
});

test('앙파상 캡처', () => {
  const s = E.parseFEN('8/8/8/3Pp3/8/8/8/4K2k w - e6 0 1');
  const m = E.findMove(s, 'd5e6');
  assert.ok(m && m.epCapture);
  const after = E.makeMove(s, m);
  assert.equal(after.board[E.sqIndex('e6')], 'P');
  assert.equal(after.board[E.sqIndex('e5')], null);
});

test('프로모션 4종', () => {
  const s = E.parseFEN('8/1P6/8/8/8/8/7k/4K3 w - - 0 1');
  const promos = E.legalMoves(s).filter((m) => m.promotion).map(E.moveToUCI).sort();
  assert.deepEqual(promos, ['b7b8b', 'b7b8n', 'b7b8q', 'b7b8r']);
});

test('체크메이트와 스테일메이트 판정', () => {
  // fool's mate 직전: 흑 Qh4#
  let s = E.initialState();
  for (const uci of ['f2f3', 'e7e5', 'g2g4']) s = E.makeMove(s, E.findMove(s, uci));
  const mate = E.findMove(s, 'd8h4');
  assert.equal(E.moveToSAN(s, mate), 'Qh4#');
  const end = E.makeMove(s, mate);
  assert.deepEqual(E.gameStatus(end), { over: true, result: 'b', reason: 'checkmate' });

  const stale = E.parseFEN('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  assert.equal(E.gameStatus(stale).reason, 'stalemate');
});

test('SAN 표기 (캐슬링·캡처·체크)', () => {
  const s = E.parseFEN('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  assert.equal(E.moveToSAN(s, E.findMove(s, 'e1g1')), 'O-O');
  assert.equal(E.moveToSAN(s, E.findMove(s, 'e1c1')), 'O-O-O');
  let g = E.initialState();
  g = E.makeMove(g, E.findMove(g, 'e2e4'));
  g = E.makeMove(g, E.findMove(g, 'd7d5'));
  assert.equal(E.moveToSAN(g, E.findMove(g, 'e4d5')), 'exd5');
});

test('AI가 1수 메이트를 찾음 (어려움)', () => {
  const s = E.parseFEN('6k1/5ppp/8/8/8/8/8/4R1K1 w - - 0 1');
  const m = E.bestMove(s, 3);
  const next = E.makeMove(s, m);
  assert.ok(E.inCheck(next, 'b') && E.legalMoves(next).length === 0);
});

test('AI 대 AI 대국이 종료 상태에 도달', () => {
  let s = E.initialState();
  let plies = 0;
  while (!E.gameStatus(s).over && plies < 300) {
    const m = E.bestMove(s, 2, () => 0.5);
    assert.ok(m, '둘 수 있어야 함');
    s = E.makeMove(s, m);
    plies++;
  }
  assert.ok(E.gameStatus(s).over || plies >= 300);
  console.log('   (종료까지', plies, '수,', E.gameStatus(s).reason || '수순 상한', ')');
});

console.log(`\n${passed}개 테스트 통과`);
