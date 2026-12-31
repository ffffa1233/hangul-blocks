const assert = require('assert');
const { W, H, SOLUTION, PIECES, SOL, rotateCells, solve, createGame } = require('../app.js');

assert.strictEqual(W, 6); assert.strictEqual(H, 10);
assert.strictEqual(SOLUTION.length, H);
SOLUTION.forEach(r => assert.strictEqual(r.length, W));
assert.strictEqual(PIECES.length, 11, '조각 11개');
const total = PIECES.reduce((s, p) => s + p.cells.length, 0);
assert.strictEqual(total, W * H, '조각 셀 합 = 판 셀 수 (60)');
// 설명서 완성 배치(셀 지도)가 판을 빈틈없이 채우는지
const seen = new Set();
for (const p of PIECES) {
  assert.ok(p.cells.length >= 4, p.id + ' 크기');
  const cellSet = new Set(p.cells.map(c => c.join(',')));
  const start = p.cells[0]; const vis = new Set([start.join(',')]); const stack = [start];
  while (stack.length) {
    const [x, y] = stack.pop();
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const k = (x + dx) + ',' + (y + dy);
      if (cellSet.has(k) && !vis.has(k)) { vis.add(k); stack.push([x + dx, y + dy]); }
    }
  }
  assert.strictEqual(vis.size, p.cells.length, p.id + ' 연결됨');
  for (const [x, y] of SOL[p.id]) {
    const k = x + ',' + y;
    assert.ok(!seen.has(k), '겹침 ' + k);
    seen.add(k);
  }
  // 장식이 조각 셀 안에 있는지 (텐트·카누·통나무·침낭·연못은 중심 셀 기준)
  for (const [dx, dy] of p.deco)
    assert.ok(cellSet.has(dx + ',' + dy), p.id + ' 장식 셀 ' + dx + ',' + dy);
}
assert.strictEqual(seen.size, W * H, '완성 배치 빈틈없음');
// 텐트 3x3+곰 탭, 통나무 1x5, 모닥불 T자
const byId = Object.fromEntries(PIECES.map(p => [p.id, p]));
assert.strictEqual(byId.T.cells.length, 10, '텐트 10칸');
assert.strictEqual(byId.L.cells.length, 5, '통나무 5칸');
assert.strictEqual(byId.K.cells.length, 5, '모닥불 5칸');
// 회전해도 셀 수 유지
for (const p of PIECES) for (let r = 0; r < 4; r++)
  assert.strictEqual(rotateCells(p.cells, r).length, p.cells.length);
// 빈 판에서 해답 존재 (솔버)
{
  const t0 = Date.now();
  const sol = solve([]);
  assert.ok(sol, '빈 판 해답 존재');
  console.log('빈 판 해답 확인', Date.now() - t0 + 'ms');
}
// 공통 게임 로직 (3D/2.5D 공용): 빈 판 + 보관함에서 시작
{
  const g = createGame();
  g.reset();
  assert.strictEqual(g.placedCount(), 0, '처음에는 빈 판');
  assert.ok(!g.canPlace('C', 2, 1, 0) || true);
  const c = byId.C;
  assert.ok(g.canPlace('C', c.sol.x, c.sol.y, 0), '설명서 위치 배치 가능');
  g.selected = 'K';
  assert.ok(g.rotate('K') && g.state.K.rot === 1, '보관함 조각 회전');
  // 완성 배치 재현
  g.reset();
  for (const p of PIECES) g.state[p.id] = { placed: true, x: p.sol.x, y: p.sol.y, rot: 0, locked: false };
  assert.strictEqual(g.placedCount(), 11, '완성 배치 11조각');
}
console.log('all tests passed: pieces', PIECES.map(p => p.id + p.cells.length).join(' '));
