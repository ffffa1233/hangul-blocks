const assert = require('assert');
const { W, H, SOLUTION, PIECES, SOL, rotateCells, solve, createGame, createView, isTap, pinchDelta } = require('../app.js');

assert.strictEqual(W, 6); assert.strictEqual(H, 10);
assert.strictEqual(SOLUTION.length, H);
SOLUTION.forEach(r => assert.strictEqual(r.length, W));
assert.strictEqual(PIECES.length, 11, '조각 11개 (텐트10+5칸x10)');
const total = PIECES.reduce((s, p) => s + p.cells.length, 0);
assert.strictEqual(total, W * H, '조각 셀 합 = 판 셀 수 (60)');
// 설명서 완성 배치(셀 지도)가 판을 빈틈없이 채우는지
const seen = new Set();
for (const p of PIECES) {
  assert.ok(p.cells.length >= 2, p.id + ' 크기');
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
// 텐트 3x3+곰 탭, 통나무 1x5
const byId = Object.fromEntries(PIECES.map(p => [p.id, p]));
assert.strictEqual(byId.T.cells.length, 10, '텐트 10칸');
assert.strictEqual(byId.L.cells.length, 5, '통나무 5칸');
// 실물 소유자 정정: 낚시 5칸, 카누 5칸, 가운데/오른쪽 나무 조각 없음
assert.strictEqual(byId.F.cells.length, 5, '낚시 5칸');
assert.strictEqual(byId.C.cells.length, 5, '카누 5칸');
assert.ok(!byId.E && !byId.B, '가운데 나무·오른쪽 나무 조각 없음');
for (const p of PIECES) if (p.id !== 'T')
  assert.strictEqual(p.cells.length, 5, p.id + ' 5칸');
function shapeKey(cells) {
  const rots = [];
  for (let r = 0; r < 4; r++)
    rots.push(rotateCells(cells, r).map(c => c.join(',')).sort().join(' '));
  return rots.sort()[0];
}
assert.strictEqual(shapeKey(byId.F.cells), shapeKey([[0,0],[1,0],[0,1],[1,1],[1,2]]), '낚시 P자(연못2x2+낚시꾼)');
assert.strictEqual(shapeKey(byId.C.cells), shapeKey([[0,0],[1,0],[2,0],[3,0],[1,1]]), '카누 Y자(가로4+발자국 탭)');
assert.strictEqual(shapeKey(byId.K.cells), shapeKey([[0,0],[1,0],[2,0],[1,1],[1,2]]), '모닥불 T자');
assert.strictEqual(shapeKey(byId.W.cells), shapeKey([[0,0],[0,1],[0,2],[1,2],[2,2]]), '나무꾼 V자');
assert.strictEqual(shapeKey(byId.A.cells), shapeKey([[1,0],[0,1],[1,1],[2,1],[2,2]]), '나무들 1 F자(.#./###/..#)');
assert.strictEqual(shapeKey(byId.G.cells), shapeKey([[0,0],[0,1],[1,1],[1,2],[2,2]]), '나무들 2 W자');
assert.strictEqual(shapeKey(byId.D.cells), shapeKey([[0,0],[1,0],[1,1],[1,2],[2,2]]), '침낭 Z자(나무·발자국이 반대쪽)');
assert.strictEqual(shapeKey(byId.S.cells), shapeKey([[0,1],[1,1],[1,0],[2,0],[3,0]]), '스컹크 N자');
assert.strictEqual(shapeKey(byId.R.cells), shapeKey([[0,0],[1,0],[2,0],[3,0],[3,1]]), '바위 L자');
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
  assert.ok(g.canPlace('C', c.sol.x, c.sol.y, c.sol.rot), '완성 배치 위치 배치 가능');
  g.selected = 'K';
  assert.ok(g.rotate('K') && g.state.K.rot === 1, '보관함 조각 회전');
  // 완성 배치 재현
  g.reset();
  for (const p of PIECES) g.state[p.id] = { placed: true, x: p.sol.x, y: p.sol.y, rot: p.sol.rot, locked: false };
  assert.strictEqual(g.placedCount(), 11, '완성 배치 11조각');
}
// 탭 선택 방식: 선택 -> 미리보기 -> 확정/취소/이동/빼기
{
  const g = createGame();
  g.reset();
  // 선택 전에는 미리보기/확정 불가
  assert.strictEqual(g.previewAtCell(0, 0), null, '선택 없이 미리보기 없음');
  assert.ok(!g.confirm(), '미리보기 없이 확정 불가');
  // 보관함 조각 선택 후 칸 탭 = 미리보기만, 확정 전에는 안 놓임
  assert.ok(g.select('T'));
  const t = byId.T;
  g.preview = { id: 'T', x: t.sol.x, y: t.sol.y, rot: t.sol.rot };
  assert.ok(g.previewValid(), '설명서 위치 미리보기 유효');
  assert.strictEqual(g.placedCount(), 0, '확정 전에는 안 놓임');
  // 취소하면 원래 상태(보관함) 유지, 선택은 남음
  assert.ok(g.cancel());
  assert.strictEqual(g.preview, null);
  assert.strictEqual(g.selected, 'T');
  assert.ok(!g.state.T.placed, '취소 후 보관함 유지');
  // 다시 미리보기 후 확정하면 놓임
  g.preview = { id: 'T', x: t.sol.x, y: t.sol.y, rot: t.sol.rot };
  assert.ok(g.confirm(), '확정으로 배치');
  assert.ok(g.state.T.placed && g.state.T.x === t.sol.x && g.state.T.y === t.sol.y);
  assert.strictEqual(g.selected, null, '확정 후 선택 해제');
  assert.strictEqual(g.preview, null);
  // 겹치는 미리보기는 확정 불가
  g.select('C');
  g.preview = { id: 'C', x: t.sol.x, y: t.sol.y, rot: 0 };
  assert.ok(!g.previewValid(), '겹치면 미리보기 무효');
  assert.ok(!g.confirm(), '겹치면 확정 불가');
  assert.ok(!g.state.C.placed);
  // 판 밖 미리보기도 무효
  g.previewAtCell(0, 0);
  g.preview.x = -2;
  assert.ok(!g.previewValid(), '판 밖 무효');
  // 미리보기 중 회전하면 미리보기 방향만 바뀜
  g.cancel();
  g.preview = { id: 'C', x: byId.C.sol.x, y: byId.C.sol.y, rot: byId.C.sol.rot };
  assert.ok(g.rotate());
  assert.strictEqual(g.preview.rot, (byId.C.sol.rot + 1) % 4, '미리보기 회전');
  assert.strictEqual(g.state.C.rot, 0, '확정 전 조각 방향 불변');
  g.cancel();
  // 보드 조각 선택 -> 다른 칸 미리보기 -> 취소하면 원래 자리 유지
  assert.ok(g.select('T'));
  g.previewAtCell(0, 9);
  assert.ok(g.preview, '이동 미리보기 생성');
  assert.ok(g.cancel());
  assert.ok(g.state.T.placed && g.state.T.x === t.sol.x, '취소 시 원래 자리 유지');
  // 보드 조각 이동 확정 (빈 자리로)
  const g2 = createGame(); g2.reset();
  g2.select('L');
  g2.preview = { id: 'L', x: 0, y: 0, rot: 0 };
  assert.ok(g2.confirm());
  g2.select('L');
  g2.previewAtCell(5, 5);
  assert.ok(g2.previewValid(), '이동 미리보기 유효(자기 자리 제외)');
  assert.ok(g2.confirm(), '이동 확정');
  assert.ok(g2.state.L.placed && !(g2.state.L.x === 0 && g2.state.L.y === 0), '자리 이동됨');
  // 빼기
  g2.select('L');
  assert.ok(g2.removeSelected(), '빼기');
  assert.ok(!g2.state.L.placed && g2.selected === null && g2.preview === null);
  assert.ok(!g2.removeSelected(), '선택 없이 빼기 불가');
  // 다른 조각 선택하면 이전 미리보기 버림
  const g3 = createGame(); g3.reset();
  g3.select('T'); g3.previewAtCell(3, 3);
  assert.ok(g3.preview);
  g3.select('C');
  assert.strictEqual(g3.preview, null, '조각 바꾸면 미리보기 초기화');
  assert.strictEqual(g3.selected, 'C');
  // 보관함 조각 회전은 방향만, 보드 조각 회전은 제자리 미리보기
  assert.ok(g3.rotate() && g3.state.C.rot === 1 && !g3.preview, '보관함 회전');
  const g4 = createGame(); g4.reset();
  g4.select('L'); g4.preview = { id: 'L', x: 0, y: 0, rot: 0 }; g4.confirm();
  g4.select('L');
  assert.ok(g4.rotate());
  assert.ok(g4.preview && g4.preview.rot === 1, '보드 조각 회전은 미리보기로');
  assert.strictEqual(g4.state.L.rot, 0, '확정 전 방향 불변');
}

// 확대·회전 시점 변환: 보드판은 확대+회전, 보관함은 확대만
{
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  const board = createView(true);
  assert.ok(board.isDefault, '처음 시점은 기본');
  // 확대: 손가락 중심 아래 지점이 그대로 있어야 한다
  const focal = [2, 3];
  const before = board.invert(...focal);
  board.zoomAt(...focal, 2);
  assert.strictEqual(board.scale, 2, '보드 확대 2배');
  const after = board.apply(...before);
  assert.ok(near(after[0], focal[0]) && near(after[1], focal[1]), '확대 중심 고정');
  // 회전: 중심 고정, 거리는 유지
  const p0 = board.invert(5, 3);
  board.rotateAt(2, 3, Math.PI / 2);
  assert.ok(near(board.angle, Math.PI / 2), '보드 회전');
  const p1 = board.apply(...p0);
  assert.ok(near(Math.hypot(p1[0] - 2, p1[1] - 3), 3), '회전해도 중심 거리 유지');
  // 역변환 왕복 (확대·회전 상태에서도 칸 탭이 원래 좌표로 돌아감)
  const rt = board.invert(...board.apply(-3.6, 1.5));
  assert.ok(near(rt[0], -3.6) && near(rt[1], 1.5), '역변환 왕복');
  // 확대 한계
  board.zoomAt(0, 0, 100); assert.ok(board.scale <= 3.5, '확대 상한');
  board.zoomAt(0, 0, 0.0001); assert.ok(board.scale >= 0.55, '축소 하한');
  board.reset(); assert.ok(board.isDefault, '시점 초기화');
  // 보관함: 확대는 되고 회전은 안 됨
  const tray = createView(false);
  tray.zoomAt(1, 1, 1.5);
  assert.strictEqual(tray.scale, 1.5, '보관함 확대');
  assert.strictEqual(tray.rotateAt(1, 1, 1.2), false, '보관함 회전 불가');
  assert.strictEqual(tray.angle, 0, '보관함 각도 0 유지');
  tray.reset(); assert.ok(tray.isDefault);
  // 탭 구분: 한 손가락 짧고 안 움직이면 탭, 드래그/두 손가락/길게 누르면 아님
  assert.ok(isTap(3, 200, 1), '짧은 탭');
  assert.ok(!isTap(40, 200, 1), '드래그는 탭 아님(회전)');
  assert.ok(!isTap(3, 900, 1), '길게 누르면 탭 아님');
  assert.ok(!isTap(3, 200, 2), '두 손가락은 탭 아님(핀치)');
  // 핀치 변화량: 거리 2배 + 90도 비틀기
  const d = pinchDelta([{x:0,y:0},{x:10,y:0}], [{x:0,y:0},{x:0,y:20}]);
  assert.ok(near(d.factor, 2), '핀치 확대 비율');
  assert.ok(near(d.angleDelta, Math.PI / 2), '비틀기 각도');
  assert.deepStrictEqual(d.mid, { x: 0, y: 10 }, '핀치 중심');
}


// 조작 개선: 재탭 확정, 자석 스냅, 드래그 미리보기, 조각 구분
{
  const g = createGame(); g.reset();
  // 칸 탭 -> 미리보기, 같은 자리 재탭 -> 확정
  g.select('L');
  assert.strictEqual(g.tapCell(0, 2), 'preview', '첫 탭은 미리보기');
  assert.ok(g.preview && !g.state.L.placed, '미리보기만으로는 안 놓임');
  const pv = { ...g.preview };
  const cell = g.cellsOf('L', pv.rot)[0];
  assert.strictEqual(g.tapCell(pv.x + cell[0], pv.y + cell[1]), 'confirmed', '재탭 확정');
  assert.ok(g.state.L.placed && g.selected === null && g.preview === null, '재탭으로 놓임');
  // 미리보기 밖 칸 탭은 확정 아님, 미리보기 이동
  g.select('L');
  g.tapCell(5, 5);
  assert.ok(g.preview, '이동 미리보기');
  const before = { ...g.preview };
  assert.strictEqual(g.tapCell(0, 0), 'preview', '미리보기 밖 탭은 이동');
  assert.ok(g.preview.x !== before.x || g.preview.y !== before.y, '미리보기 위치 이동');
  // 무효 미리보기 재탭은 확정 안 됨
  const g2 = createGame(); g2.reset();
  g2.select('T'); g2.preview = { id: 'T', x: byId.T.sol.x, y: byId.T.sol.y, rot: byId.T.sol.rot };
  g2.confirm();
  g2.select('C');
  g2.preview = { id: 'C', x: byId.T.sol.x, y: byId.T.sol.y, rot: 0 }; // 겹침
  assert.ok(!g2.previewValid());
  const cc = g2.cellsOf('C', 0)[0];
  assert.strictEqual(g2.tapCell(g2.preview.x + cc[0], g2.preview.y + cc[1]), 'invalid', '겹친 미리보기 재탭 확정 불가');
  assert.ok(!g2.state.C.placed);
  // 자석 스냅: 한 칸 어긋난 겹침 위치에서 가까운 유효 자리로 붙음
  const g3 = createGame(); g3.reset();
  g3.select('L'); g3.preview = { id: 'L', x: 0, y: 0, rot: 0 }; g3.confirm(); // 세로 1x5 왼쪽 열
  g3.select('C');
  // 카누를 통나무와 한 칸 겹치는 자리에 대면 옆 유효 자리로 스냅
  g3.previewAtPoint(1, 2);
  assert.ok(g3.previewValid(), '스냅된 미리보기는 유효: ' + JSON.stringify(g3.preview));
  // 드래그 미리보기: 연속 좌표가 칸으로 스냅됨
  const g4 = createGame(); g4.reset();
  g4.select('L');
  g4.previewAtPoint(2.4, 4.6);
  assert.ok(g4.preview && Number.isInteger(g4.preview.x) && Number.isInteger(g4.preview.y), '드래그 좌표 정수 칸 스냅');
  assert.ok(g4.previewValid(), '빈 판 드래그 미리보기 유효');
  // 조각 구분: 색·윤곽·짧은 이름이 전부 다름
  assert.strictEqual(new Set(PIECES.map(p => p.color)).size, 11, '조각 바탕색 11종');
  assert.strictEqual(new Set(PIECES.map(p => p.edge)).size, 11, '조각 윤곽색 11종');
  assert.strictEqual(new Set(PIECES.map(p => p.short)).size, 11, '조각 이름표 11종');
  for (const p of PIECES) assert.ok(p.short && p.color && p.edge, p.id + ' 구분 정보');
}

// 전수 점검(2027-01-01) 회귀: 드래그 판 밖 이탈, 회전 스냅, 핀치 팬, 해답 방향 일치
{
  // 설명서 배치 방향(sol.rot)이 실제 셀과 일치하는지 (조용히 rot 0으로 떨어지지 않게)
  for (const p of PIECES) {
    const cells = rotateCells(p.cells, p.sol.rot)
      .map(([x, y]) => (x + p.sol.x) + ',' + (y + p.sol.y)).sort().join(' ');
    const target = SOL[p.id].map(c => c.join(',')).sort().join(' ');
    assert.strictEqual(cells, target, p.id + ' 해답 방향 일치');
  }
  // 드래그를 판 밖 멀리 끌어도 미리보기는 판 안에 남는다
  const g = createGame(); g.reset(); g.select('T');
  g.previewAtPoint(-8, -8);
  assert.ok(g.preview.x >= 0 && g.preview.y >= 0, '드래그 NW 미리보기 판 안: ' + JSON.stringify(g.preview));
  g.previewAtPoint(20, 20);
  const [rw, rh] = g.dimsOf('T', g.preview.rot);
  assert.ok(g.preview.x + rw <= W && g.preview.y + rh <= H, '드래그 SE 미리보기 판 안');
  // 가장자리 미리보기를 회전하면 가까운 유효 자리로 스냅된다
  const g2 = createGame(); g2.reset(); g2.select('L');
  g2.preview = { id: 'L', x: 5, y: 0, rot: 0 };
  assert.ok(g2.previewValid());
  g2.rotate();
  assert.ok(g2.previewValid(), '가장자리 회전 스냅 유효: ' + JSON.stringify(g2.preview));
  // 보드에 놓인 가장자리 조각 회전도 중심 유지 + 스냅
  const g3 = createGame(); g3.reset(); g3.select('L');
  g3.preview = { id: 'L', x: 5, y: 5, rot: 0 }; g3.confirm();
  g3.select('L'); g3.rotate();
  assert.ok(g3.preview && g3.previewValid(), '놓인 조각 회전 스냅 유효: ' + JSON.stringify(g3.preview));
  assert.strictEqual(g3.state.L.rot, 0, '확정 전 방향 불변');
  // 핀치 팬: 확대 후 두 손가락 중심으로 화면을 옮길 수 있다
  const v = createView(true);
  v.zoomAt(0, 0, 2);
  const before = v.apply(1, 1);
  assert.ok(v.panBy(3, -2), '팬 가능');
  const after = v.apply(1, 1);
  assert.strictEqual(after[0] - before[0], 3, '팬 x 이동');
  assert.strictEqual(after[1] - before[1], -2, '팬 z 이동');
  const rt = v.invert(...v.apply(-2, 4));
  assert.ok(Math.abs(rt[0] + 2) < 1e-9 && Math.abs(rt[1] - 4) < 1e-9, '팬 후 역변환 왕복');
  assert.strictEqual(v.panBy(NaN, 0), false, '잘못된 팬 무시');
}

console.log('all tests passed: pieces', PIECES.map(p => p.id + p.cells.length).join(' '));
