import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../logic.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('난이도 5단계 구성', () => {
  assert.strictEqual(L.LEVELS.length, 5);
  assert.deepStrictEqual(L.LEVELS.map(l => l.cols), [5, 7, 9, 11, 13]);
  assert.deepStrictEqual(L.LEVELS.map(l => l.rows), [5, 7, 9, 11, 13]);
  // 단계가 오를수록 벽이 얇아져 통로가 상대적으로 좁아진다
  for (let i = 1; i < 5; i++) assert.ok(L.LEVELS[i].wall < L.LEVELS[i - 1].wall);
  assert.strictEqual(L.levelConfig(0).level, 1);
  assert.strictEqual(L.levelConfig(99).level, 5);
});

test('모든 단계·여러 시드에서 해답 경로 존재', () => {
  for (let level = 1; level <= 5; level++) {
    for (let s = 0; s < 30; s++) {
      const maze = L.generateMaze(level, 'seed-' + level + '-' + s);
      const path = L.solve(maze);
      assert.ok(path, `level ${level} seed ${s} 경로 없음`);
      assert.deepStrictEqual(path[0], [0, 0]);
      assert.deepStrictEqual(path[path.length - 1], [maze.cols - 1, maze.rows - 1]);
      // 경로가 벽을 통과하지 않는지
      for (let i = 1; i < path.length; i++) {
        const [x1, y1] = path[i - 1], [x2, y2] = path[i];
        assert.strictEqual(Math.abs(x2 - x1) + Math.abs(y2 - y1), 1);
        const wall = x2 > x1 ? 'e' : x2 < x1 ? 'w' : y2 > y1 ? 's' : 'n';
        assert.strictEqual(maze.cells[y1][x1][wall], false);
      }
    }
  }
});

test('같은 시드는 같은 미로', () => {
  const a = L.generateMaze(3, 'abc'), b = L.generateMaze(3, 'abc');
  assert.deepStrictEqual(a.cells, b.cells);
  const c = L.generateMaze(3, 'xyz');
  assert.notDeepStrictEqual(a.cells, c.cells);
});

test('외곽 벽은 닫혀 있다', () => {
  const maze = L.generateMaze(2, 'outer');
  for (let x = 0; x < maze.cols; x++) {
    assert.strictEqual(maze.cells[0][x].n, true);
    assert.strictEqual(maze.cells[maze.rows - 1][x].s, true);
  }
  for (let y = 0; y < maze.rows; y++) {
    assert.strictEqual(maze.cells[y][0].w, true);
    assert.strictEqual(maze.cells[y][maze.cols - 1].e, true);
  }
});

test('벽 충돌: 벽 위 점은 닿고 통로 가운데는 안전', () => {
  const maze = L.generateMaze(1, 'hit');
  const segs = L.wallSegments(maze);
  // 위쪽 외곽 벽 (y=0) 위의 점
  assert.strictEqual(L.hitWall(maze, segs, 0.5, 0).hit, true);
  assert.strictEqual(L.hitWall(maze, segs, 0.5, 0.02).hit, true);
  // 출발 칸 가운데
  assert.strictEqual(L.hitWall(maze, segs, 0.5, 0.5).hit, false);
  // 도착 칸 가운데
  assert.strictEqual(L.hitWall(maze, segs, maze.goal.x, maze.goal.y).hit, false);
});

test('해답 경로 중심선을 따라가면 벽에 닿지 않는다', () => {
  for (let level = 1; level <= 5; level++) {
    const maze = L.generateMaze(level, 'walk-' + level);
    const segs = L.wallSegments(maze);
    const path = L.solve(maze);
    for (let i = 1; i < path.length; i++) {
      const [x1, y1] = path[i - 1], [x2, y2] = path[i];
      const r = L.segmentHit(maze, segs, x1 + 0.5, y1 + 0.5, x2 + 0.5, y2 + 0.5);
      assert.strictEqual(r.hit, false, `level ${level} step ${i}`);
    }
  }
});

test('벽을 가로지르는 빠른 이동도 잡는다 (터널링 방지)', () => {
  const maze = L.generateMaze(1, 'tunnel');
  const segs = L.wallSegments(maze);
  // 출발 칸에서 위쪽 외곽 벽 너머로 한 번에 점프
  const r = L.segmentHit(maze, segs, 0.5, 0.5, 0.5, -0.6);
  assert.strictEqual(r.hit, true);
  assert.ok(r.segment);
});

test('점-선분 거리', () => {
  const s = { x1: 0, y1: 0, x2: 2, y2: 0 };
  assert.strictEqual(L.pointSegmentDistance(1, 1, s), 1);
  assert.strictEqual(L.pointSegmentDistance(3, 0, s), 1);
  assert.strictEqual(L.pointSegmentDistance(1, 0, s), 0);
});

console.log(`\n${passed} passed`);
