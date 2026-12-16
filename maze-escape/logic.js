// 미로 생성 + 벽 충돌 판정 (브라우저/Node 공용, 단위는 "칸")
(function (root) {
  'use strict';

  var LEVELS = [
    { level: 1, cols: 5, rows: 5, wall: 0.20, label: '아주 쉬워요' },
    { level: 2, cols: 7, rows: 7, wall: 0.18, label: '쉬워요' },
    { level: 3, cols: 9, rows: 9, wall: 0.16, label: '보통이에요' },
    { level: 4, cols: 11, rows: 11, wall: 0.14, label: '조금 어려워요' },
    { level: 5, cols: 13, rows: 13, wall: 0.12, label: '도전해요' }
  ];

  function levelConfig(level) {
    var n = Math.max(1, Math.min(5, Math.round(level) || 1));
    return LEVELS[n - 1];
  }

  function hashSeed(seed) {
    var s = String(seed == null ? Math.random() : seed), h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = hashSeed(seed);
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 재귀 백트래킹 미로. cells[y][x] = {n,e,s,w} 벽 여부
  function generateMaze(level, seed) {
    var cfg = levelConfig(level), cols = cfg.cols, rows = cfg.rows;
    var rand = rng(seed == null ? Date.now() + '-' + Math.random() : seed);
    var cells = [], visited = [];
    for (var y = 0; y < rows; y++) {
      cells.push([]); visited.push([]);
      for (var x = 0; x < cols; x++) {
        cells[y].push({ n: true, e: true, s: true, w: true });
        visited[y].push(false);
      }
    }
    var stack = [[0, 0]]; visited[0][0] = true;
    var dirs = [
      { dx: 0, dy: -1, wall: 'n', opp: 's' },
      { dx: 1, dy: 0, wall: 'e', opp: 'w' },
      { dx: 0, dy: 1, wall: 's', opp: 'n' },
      { dx: -1, dy: 0, wall: 'w', opp: 'e' }
    ];
    while (stack.length) {
      var cur = stack[stack.length - 1], cx = cur[0], cy = cur[1];
      var options = dirs.filter(function (d) {
        var nx = cx + d.dx, ny = cy + d.dy;
        return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !visited[ny][nx];
      });
      if (!options.length) { stack.pop(); continue; }
      var d = options[Math.floor(rand() * options.length)];
      var nx2 = cx + d.dx, ny2 = cy + d.dy;
      cells[cy][cx][d.wall] = false;
      cells[ny2][nx2][d.opp] = false;
      visited[ny2][nx2] = true;
      stack.push([nx2, ny2]);
    }
    return {
      level: cfg.level, cols: cols, rows: rows, wall: cfg.wall,
      cells: cells,
      start: { x: 0.5, y: 0.5 },
      goal: { x: cols - 0.5, y: rows - 0.5 },
      seed: seed
    };
  }

  // 벽을 선분 목록으로 (칸 단위 좌표). 중복 제거.
  function wallSegments(maze) {
    var segs = [], seen = {};
    function add(x1, y1, x2, y2) {
      var k = [x1, y1, x2, y2].join(',');
      if (seen[k]) return; seen[k] = true;
      segs.push({ x1: x1, y1: y1, x2: x2, y2: y2 });
    }
    for (var y = 0; y < maze.rows; y++) for (var x = 0; x < maze.cols; x++) {
      var c = maze.cells[y][x];
      if (c.n) add(x, y, x + 1, y);
      if (c.w) add(x, y, x, y + 1);
      if (c.e) add(x + 1, y, x + 1, y + 1);
      if (c.s) add(x, y + 1, x + 1, y + 1);
    }
    return segs;
  }

  function pointSegmentDistance(px, py, s) {
    var dx = s.x2 - s.x1, dy = s.y2 - s.y1;
    var len2 = dx * dx + dy * dy || 1e-9;
    var t = Math.max(0, Math.min(1, ((px - s.x1) * dx + (py - s.y1) * dy) / len2));
    var qx = s.x1 + t * dx, qy = s.y1 + t * dy;
    return Math.hypot(px - qx, py - qy);
  }

  // 점이 벽에 닿았는가. tolerance만큼 벽을 얇게 봐줘서 유아 손가락에 관대하게.
  function hitWall(maze, segments, px, py, tolerance) {
    var radius = maze.wall / 2 - (tolerance == null ? 0.035 : tolerance);
    if (radius < 0.01) radius = 0.01;
    var best = null, bestD = Infinity;
    for (var i = 0; i < segments.length; i++) {
      var d = pointSegmentDistance(px, py, segments[i]);
      if (d < bestD) { bestD = d; best = segments[i]; }
      if (d < radius) return { hit: true, segment: segments[i], distance: d };
    }
    return { hit: false, segment: best, distance: bestD };
  }

  // 포인터 이동 구간을 촘촘히 샘플링해 벽 통과(터널링) 방지
  function segmentHit(maze, segments, x1, y1, x2, y2, tolerance) {
    var dist = Math.hypot(x2 - x1, y2 - y1);
    var steps = Math.max(1, Math.ceil(dist / 0.02));
    for (var i = 1; i <= steps; i++) {
      var t = i / steps;
      var r = hitWall(maze, segments, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, tolerance);
      if (r.hit) return { hit: true, segment: r.segment, x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t };
    }
    return { hit: false };
  }

  // BFS 해답 경로 (셀 좌표 목록) — 없으면 null
  function solve(maze) {
    var cols = maze.cols, rows = maze.rows;
    var prev = {}, queue = [[0, 0]], seen = { '0,0': true };
    var dirs = [
      { dx: 0, dy: -1, wall: 'n' }, { dx: 1, dy: 0, wall: 'e' },
      { dx: 0, dy: 1, wall: 's' }, { dx: -1, dy: 0, wall: 'w' }
    ];
    while (queue.length) {
      var cur = queue.shift(), cx = cur[0], cy = cur[1];
      if (cx === cols - 1 && cy === rows - 1) {
        var path = [], k = cx + ',' + cy;
        while (k) { var p = k.split(','); path.unshift([+p[0], +p[1]]); k = prev[k]; }
        return path;
      }
      for (var i = 0; i < dirs.length; i++) {
        var d = dirs[i];
        if (maze.cells[cy][cx][d.wall]) continue;
        var nx = cx + d.dx, ny = cy + d.dy, key = nx + ',' + ny;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || seen[key]) continue;
        seen[key] = true; prev[key] = cx + ',' + cy; queue.push([nx, ny]);
      }
    }
    return null;
  }

  var api = {
    LEVELS: LEVELS, levelConfig: levelConfig, generateMaze: generateMaze,
    wallSegments: wallSegments, pointSegmentDistance: pointSegmentDistance,
    hitWall: hitWall, segmentHit: segmentHit, solve: solve, rng: rng
  };
  root.MazeLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
