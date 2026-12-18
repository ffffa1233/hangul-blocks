import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
globalThis.Janggi = require('../engine.js');
const J = globalThis.Janggi;
const P = require('../problems.js');
const D = require('../data.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function boardWith(list) {
  const b = J.emptyBoard();
  list.forEach(([s, t, x, y]) => { b[J.idx(x, y)] = J.piece(s, t); });
  return b;
}
function movesFrom(b, x, y) { return J.pseudoMoves(b, x, y).map(m => m.tx + ',' + m.ty).sort(); }

test('초기 배치: 기물 32개, 점수 초72 한73.5, 초 합법수 존재', () => {
  const b = J.initialBoard();
  assert.equal(b.filter(Boolean).length, 32);
  assert.deepEqual(J.scoreDisplay(b), { cho: 72, han: 73.5 });
  assert.ok(J.legalMoves(b, 'cho').length > 20);
  assert.equal(J.inCheck(b, 'cho'), false);
  assert.equal(J.inCheck(b, 'han'), false);
});

test('차림 4종 모두 기물 수와 궁 위치 유지', () => {
  for (const name of Object.keys(J.ARRANGEMENTS)) {
    const b = J.initialBoard(name, name);
    assert.equal(b.filter(Boolean).length, 32, name);
    assert.deepEqual(J.findKing(b, 'cho'), { x: 4, y: 8 });
  }
  const b = J.initialBoard('마상마상', '상마상마');
  assert.equal(b[J.idx(1, 9)].type, 'H');
  assert.equal(b[J.idx(2, 9)].type, 'E');
  assert.equal(b[J.idx(1, 0)].type, 'E');
  assert.equal(b[J.idx(2, 0)].type, 'H');
});

test('궁·사는 궁성 안에서만, 대각선 포함', () => {
  const b = boardWith([['cho', 'K', 4, 8], ['han', 'K', 4, 1]]);
  assert.deepEqual(movesFrom(b, 4, 8), ['3,7', '3,8', '3,9', '4,7', '4,9', '5,7', '5,8', '5,9']);
  const b2 = boardWith([['cho', 'K', 3, 9], ['han', 'K', 4, 1]]);
  // 모서리 궁은 대각선(4,8) 포함 3칸
  assert.deepEqual(movesFrom(b2, 3, 9), ['3,8', '4,8', '4,9']);
});

test('마·상 멱 막힘', () => {
  const open = boardWith([['cho', 'H', 4, 5], ['cho', 'K', 4, 8], ['han', 'K', 4, 1]]);
  assert.equal(movesFrom(open, 4, 5).length, 8);
  const blocked = boardWith([['cho', 'H', 4, 5], ['cho', 'P', 4, 4], ['cho', 'K', 4, 8], ['han', 'K', 4, 1]]);
  assert.equal(movesFrom(blocked, 4, 5).length, 6);
  const elephant = boardWith([['cho', 'E', 4, 5], ['cho', 'K', 4, 8], ['han', 'K', 4, 1]]);
  assert.equal(movesFrom(elephant, 4, 5).length, 8);
  const eBlocked = boardWith([['cho', 'E', 4, 5], ['han', 'P', 5, 4], ['cho', 'K', 4, 8], ['han', 'K', 4, 1]]);
  assert.equal(movesFrom(eBlocked, 4, 5).length, 6); // 길목 하나가 두 방향을 막음
});

test('포는 다리가 있어야 하고 포를 넘거나 잡지 못한다', () => {
  const noScreen = boardWith([['cho', 'C', 4, 5], ['cho', 'K', 3, 8], ['han', 'K', 3, 1]]);
  assert.equal(movesFrom(noScreen, 4, 5).length, 0);
  const withScreen = boardWith([['cho', 'C', 4, 5], ['cho', 'P', 4, 4], ['han', 'R', 4, 2], ['cho', 'K', 3, 8], ['han', 'K', 4, 1]]);
  assert.ok(movesFrom(withScreen, 4, 5).includes('4,2'));
  const cannonScreen = boardWith([['cho', 'C', 4, 5], ['han', 'C', 4, 4], ['han', 'R', 4, 2], ['cho', 'K', 3, 8], ['han', 'K', 4, 1]]);
  assert.ok(!movesFrom(cannonScreen, 4, 5).includes('4,2'));
  assert.ok(!movesFrom(cannonScreen, 4, 5).includes('4,4'));
});

test('차 궁성 대각선, 졸 전진·옆·궁성 대각선', () => {
  const b = boardWith([['cho', 'R', 3, 9], ['cho', 'K', 5, 9], ['han', 'K', 4, 1]]);
  assert.ok(movesFrom(b, 3, 9).includes('4,8'));
  assert.ok(movesFrom(b, 3, 9).includes('5,7'));
  const p = boardWith([['cho', 'P', 4, 6], ['cho', 'K', 4, 8], ['han', 'K', 4, 1]]);
  assert.deepEqual(movesFrom(p, 4, 6), ['3,6', '4,5', '5,6']);
  const p2 = boardWith([['cho', 'P', 4, 2], ['cho', 'K', 4, 8], ['han', 'K', 3, 0]]);
  assert.ok(movesFrom(p2, 4, 2).includes('3,1'));
  assert.ok(movesFrom(p2, 4, 2).includes('5,1'));
});

test('장군 상태에서 궁을 노출하는 수는 합법수가 아니다', () => {
  const b = boardWith([['cho', 'K', 4, 8], ['cho', 'A', 4, 7], ['han', 'R', 4, 2], ['han', 'K', 3, 1]]);
  assert.equal(J.inCheck(b, 'cho'), false); // 사가 막고 있음
  const legal = J.legalMoves(b, 'cho');
  assert.ok(!legal.some(m => m.fx === 4 && m.fy === 7 && m.tx !== 4));
});

test('외통수 판정', () => {
  const b = boardWith([['han', 'K', 4, 0], ['cho', 'R', 4, 3], ['cho', 'R', 3, 1], ['cho', 'K', 4, 8]]);
  // 차가 4,1로 장군하면 궁 도망 칸 없음 (3,0은 다른 차가, 5,0/3,1/5,1은 장군 차가 커버)
  const mates = P.mateMoves(b, 'cho');
  assert.ok(mates.some(m => m.tx === 4 && m.ty === 1));
  const after = J.applyMove(b, mates.find(m => m.tx === 4 && m.ty === 1));
  assert.equal(J.gameStatus(after, 'han').over, true);
  assert.equal(J.gameStatus(after, 'han').winner, 'cho');
});

test('AI가 합법수를 두고 외통을 찾는다', () => {
  const b = J.initialBoard();
  for (const d of [1, 2, 3]) {
    const m = J.aiMove(b, 'cho', d, J.seededRng(d));
    assert.ok(J.legalMoves(b, 'cho').some(x => x.fx === m.fx && x.fy === m.fy && x.tx === m.tx && x.ty === m.ty));
  }
  const mateBoard = boardWith([['han', 'K', 4, 0], ['cho', 'R', 4, 3], ['cho', 'R', 3, 1], ['cho', 'K', 4, 8]]);
  const m = J.aiMove(mateBoard, 'cho', 2, J.seededRng(1));
  const after = J.applyMove(mateBoard, m);
  assert.equal(J.legalMoves(after, 'han').length, 0);
});

test('문제 생성: 단계별 120개, 정답 유일성·판정 검증 (표본)', () => {
  for (const level of P.LEVELS) {
    assert.ok(level.count >= 100);
    for (let i = 0; i < level.count; i += 7) {
      const prob = P.generate(level.id, i);
      const board = P.deserialize(prob.pieces);
      assert.equal(J.inCheck(board, 'han'), false);
      const r = P.judge(prob, board, prob.solution, 0);
      assert.ok(r.ok, level.id + ' ' + i);
      if (prob.goal.type === 'mate2') {
        const finish = P.mateMoves(r.boardAfterReply, 'cho')[0];
        assert.ok(finish && P.judge(prob, r.boardAfterReply, finish, 1).done);
      }
      // 유일성: 목표를 달성하는 첫 수가 정확히 하나
      const achievers = J.legalMoves(board, 'cho').filter(m => P.judge(prob, board, m, 0).ok);
      assert.equal(achievers.length, 1, level.id + ' ' + i + ' achievers=' + achievers.length);
    }
  }
});

test('학습 데이터: 단계별 레슨 4개 이상, 용어 25개 이상', () => {
  for (const level of D.LEVELS) {
    assert.ok(D.LESSONS.filter(l => l.level === level.id).length >= 4, level.id);
  }
  assert.ok(D.TERMS.length >= 25);
  for (const lesson of D.LESSONS) {
    assert.ok(lesson.body.length >= 2 && lesson.points.length >= 1, lesson.title);
  }
});

console.log(passed + ' tests passed');

// 전통 색상: 한 빨강, 초 파랑
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
assert.ok(css.includes('--han:#dc2626'), '한은 빨강');
assert.ok(css.includes('--cho:#2563eb'), '초는 파랑');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.ok(html.includes('초(파랑)'), '안내 문구 초 파랑');
console.log('전통 색상 테스트 통과');
