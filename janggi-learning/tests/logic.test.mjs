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
  // 한의 자기 왼쪽은 화면 오른쪽이므로 상마상마는 화면 왼쪽부터 마-상-마-상으로 보인다
  assert.equal(b[J.idx(1, 0)].type, 'H');
  assert.equal(b[J.idx(2, 0)].type, 'E');
});

test('차림 이름은 자기 왼쪽부터 읽은 마·상 순서와 정확히 일치', () => {
  const seq = { '마상마상': 'HEHE', '상마상마': 'EHEH', '마상상마': 'HEEH', '상마마상': 'EHHE' };
  for (const [name, expected] of Object.entries(seq)) {
    const b = J.initialBoard(name, name);
    assert.equal([1, 2, 6, 7].map(x => b[J.idx(x, 9)].type).join(''), expected, '초 ' + name);
    assert.equal([7, 6, 2, 1].map(x => b[J.idx(x, 0)].type).join(''), expected, '한 ' + name);
  }
});

test('궁·사는 궁성 안에서만, 대각선 포함', () => {
  const b = boardWith([['cho', 'K', 4, 8], ['han', 'K', 4, 1]]);
  assert.deepEqual(movesFrom(b, 4, 8), ['3,7', '3,8', '3,9', '4,7', '4,9', '5,7', '5,8', '5,9']);
  const b2 = boardWith([['cho', 'K', 3, 9], ['han', 'K', 4, 1]]);
  // 모서리 궁은 대각선(4,8) 포함 3칸
  assert.deepEqual(movesFrom(b2, 3, 9), ['3,8', '4,8', '4,9']);
  // 궁성 변의 가운데 점은 X자 대각선 위에 없어 대각선 이동이 없다
  for (const [x, y, expected] of [
    [4, 7, ['3,7', '4,8', '5,7']],
    [3, 8, ['3,7', '3,9', '4,8']],
    [5, 8, ['4,8', '5,7', '5,9']],
    [4, 9, ['3,9', '4,8', '5,9']]
  ]) {
    const bb = boardWith([['cho', 'K', x, y], ['han', 'K', 4, 1]]);
    assert.deepEqual(movesFrom(bb, x, y), expected, `궁 ${x},${y}`);
    const ba = boardWith([['cho', 'A', x, y], ['han', 'K', 4, 1]]);
    assert.deepEqual(movesFrom(ba, x, y), expected, `사 ${x},${y}`);
  }
});

test('마 이동: 가운데·변·모서리 도착점 정확히 일치(중복 없음)', () => {
  const cases = [
    // 직선 1점 + 대각선 1점: 도착점은 (직선 2, 옆 1) 여덟 점
    [4, 5, ['2,4', '2,6', '3,3', '3,7', '5,3', '5,7', '6,4', '6,6']],
    [0, 5, ['1,3', '1,7', '2,4', '2,6']],
    [8, 5, ['6,4', '6,6', '7,3', '7,7']],
    [4, 0, ['2,1', '3,2', '5,2', '6,1']],
    [4, 9, ['2,8', '3,7', '5,7', '6,8']],
    [0, 0, ['1,2', '2,1']],
    [8, 9, ['6,8', '7,7']]
  ];
  for (const [x, y, expected] of cases) {
    const b = boardWith([['cho', 'H', x, y]]);
    assert.deepEqual(movesFrom(b, x, y), expected, `마 ${x},${y}`);
  }
});

test('상 이동: 가운데·변·모서리 도착점 정확히 일치(중복 없음)', () => {
  const cases = [
    // 직선 1점 + 대각선 2점: 도착점은 (직선 3, 옆 2) 여덟 점
    [4, 5, ['1,3', '1,7', '2,2', '2,8', '6,2', '6,8', '7,3', '7,7']],
    [0, 5, ['2,2', '2,8', '3,3', '3,7']],
    [8, 5, ['5,3', '5,7', '6,2', '6,8']],
    [4, 0, ['1,2', '2,3', '6,3', '7,2']],
    [4, 9, ['1,7', '2,6', '6,6', '7,7']],
    [0, 0, ['2,3', '3,2']],
    [8, 9, ['5,7', '6,6']]
  ];
  for (const [x, y, expected] of cases) {
    const b = boardWith([['cho', 'E', x, y]]);
    assert.deepEqual(movesFrom(b, x, y), expected, `상 ${x},${y}`);
  }
});

test('마·상 직선 멱: 네 방향 각각 그 방향 두 도착점만 막힘', () => {
  // [멱 위치, 막히는 도착점들] — 마와 상 공통으로 직선 첫 점이 멱이다
  const horse = [
    [[4, 4], ['3,3', '5,3']], [[4, 6], ['3,7', '5,7']],
    [[3, 5], ['2,4', '2,6']], [[5, 5], ['6,4', '6,6']]
  ];
  const elephant = [
    [[4, 4], ['2,2', '6,2']], [[4, 6], ['2,8', '6,8']],
    [[3, 5], ['1,3', '1,7']], [[5, 5], ['7,3', '7,7']]
  ];
  for (const [type, table] of [['H', horse], ['E', elephant]]) {
    const all = movesFrom(boardWith([['cho', type, 4, 5]]), 4, 5);
    for (const [[bx, by], removed] of table) {
      for (const blockerSide of ['cho', 'han']) {
        const b = boardWith([['cho', type, 4, 5], [blockerSide, 'P', bx, by]]);
        assert.deepEqual(movesFrom(b, 4, 5), all.filter(m => !removed.includes(m)),
          `${type} 멱 ${bx},${by} (${blockerSide})`);
      }
    }
  }
});

test('상 대각선 멱: 여덟 길목 각각 해당 도착점 하나만 막힘', () => {
  const all = movesFrom(boardWith([['cho', 'E', 4, 5]]), 4, 5);
  // [대각선 첫 점, 막히는 도착점]
  const table = [
    [[3, 3], '2,2'], [[5, 3], '6,2'], [[3, 7], '2,8'], [[5, 7], '6,8'],
    [[2, 4], '1,3'], [[2, 6], '1,7'], [[6, 4], '7,3'], [[6, 6], '7,7']
  ];
  for (const [[bx, by], removed] of table) {
    for (const blockerSide of ['cho', 'han']) {
      const b = boardWith([['cho', 'E', 4, 5], [blockerSide, 'P', bx, by]]);
      assert.deepEqual(movesFrom(b, 4, 5), all.filter(m => m !== removed),
        `상 대각선 멱 ${bx},${by} (${blockerSide})`);
    }
  }
  // 길목이 아닌 점(예: 5,4)의 기물은 상을 막지 않는다
  const b = boardWith([['cho', 'E', 4, 5], ['han', 'P', 5, 4]]);
  assert.deepEqual(movesFrom(b, 4, 5), all);
});

test('마·상 도착점: 상대 기물은 잡고 자기 기물 자리로는 못 감', () => {
  const h = boardWith([['cho', 'H', 4, 5], ['han', 'R', 3, 3], ['cho', 'P', 5, 3]]);
  const hm = J.pseudoMoves(h, 4, 5);
  assert.equal(hm.find(m => m.tx === 3 && m.ty === 3).capture, 'R');
  assert.ok(!hm.some(m => m.tx === 5 && m.ty === 3));
  const e = boardWith([['cho', 'E', 4, 5], ['han', 'R', 2, 2], ['cho', 'P', 6, 2]]);
  const em = J.pseudoMoves(e, 4, 5);
  assert.equal(em.find(m => m.tx === 2 && m.ty === 2).capture, 'R');
  assert.ok(!em.some(m => m.tx === 6 && m.ty === 2));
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
  // 궁성 변 가운데 졸은 대각선 길이 없어 전진·옆으로만 간다
  assert.deepEqual(movesFrom(p2, 4, 2), ['3,2', '4,1', '5,2']);
  const p3 = boardWith([['cho', 'P', 4, 1], ['cho', 'K', 4, 8], ['han', 'K', 3, 0]]);
  assert.ok(movesFrom(p3, 4, 1).includes('3,0'));
  assert.ok(movesFrom(p3, 4, 1).includes('5,0'));
  const p4 = boardWith([['cho', 'P', 3, 2], ['cho', 'K', 4, 8], ['han', 'K', 5, 0]]);
  assert.ok(movesFrom(p4, 3, 2).includes('4,1')); // 모서리→중심 대각선
  // 한 병도 대칭: 초 궁성 중심에서 전진 대각선, 변 가운데에서는 불가
  const p5 = boardWith([['han', 'P', 4, 8], ['cho', 'K', 3, 9], ['han', 'K', 4, 1]]);
  assert.ok(movesFrom(p5, 4, 8).includes('3,9'));
  assert.ok(movesFrom(p5, 4, 8).includes('5,9'));
  const p6 = boardWith([['han', 'P', 4, 7], ['cho', 'K', 3, 9], ['han', 'K', 4, 1]]);
  assert.deepEqual(movesFrom(p6, 4, 7), ['3,7', '4,8', '5,7']);
  // 차·포는 궁성 변 가운데에서 대각선으로 새지 않는다
  const rEdge = boardWith([['cho', 'R', 4, 7], ['han', 'K', 4, 1]]);
  assert.ok(!movesFrom(rEdge, 4, 7).includes('3,8'));
  assert.ok(!movesFrom(rEdge, 4, 7).includes('5,8'));
  const rCenter = boardWith([['cho', 'R', 4, 8], ['han', 'K', 4, 1]]);
  for (const d of ['3,7', '5,7', '3,9', '5,9']) assert.ok(movesFrom(rCenter, 4, 8).includes(d));
  // 포 궁성 대각선: 모서리 포가 중심 기물을 다리로 반대 모서리를 잡는다
  const cDiag = boardWith([['cho', 'C', 3, 9], ['cho', 'A', 4, 8], ['han', 'R', 5, 7], ['han', 'K', 4, 1]]);
  assert.ok(movesFrom(cDiag, 3, 9).includes('5,7'));
  const cEdge = boardWith([['cho', 'C', 4, 7], ['cho', 'P', 3, 8], ['han', 'R', 2, 9], ['han', 'K', 4, 1]]);
  assert.ok(!movesFrom(cEdge, 4, 7).includes('2,9'));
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
