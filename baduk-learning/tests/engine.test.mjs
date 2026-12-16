import { createRequire } from "node:module";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const E = require("../engine.js");
const D = require("../data.js");

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log("ok -", name);
}
function play(game, color, x, y) {
  const r = E.applyMove(game, color, x === null ? { pass: true } : { x, y });
  assert.equal(r.ok, true, `move ${color} ${x},${y} should be legal (${r.reason || ""})`);
  return r;
}

// Capture
test("capture removes stones with no liberties", () => {
  let g = E.createGame(9);
  g = play(g, E.BLACK, 3, 4).game;
  g = play(g, E.WHITE, 4, 4).game;
  g = play(g, E.BLACK, 5, 4).game;
  g = play(g, E.WHITE, 0, 0).game;
  g = play(g, E.BLACK, 4, 3).game;
  g = play(g, E.WHITE, 0, 1).game;
  const r = play(g, E.BLACK, 4, 5);
  assert.equal(r.captured, 1);
  assert.equal(r.game.board[E.idx(9, 4, 4)], E.EMPTY);
  assert.equal(r.game.capturedBy[E.BLACK], 1);
});

// Suicide illegal
test("suicide is illegal", () => {
  let g = E.createGame(9);
  // White surrounds (4,4) on three sides, black stone above completes the ring
  g.board[E.idx(9, 3, 4)] = E.WHITE;
  g.board[E.idx(9, 5, 4)] = E.WHITE;
  g.board[E.idx(9, 4, 3)] = E.WHITE;
  g.board[E.idx(9, 4, 5)] = E.WHITE;
  g.turn = E.BLACK;
  const r = E.applyMove(g, E.BLACK, { x: 4, y: 4 });
  assert.equal(r.ok, false);
  assert.equal(r.reason, "suicide");
});

// Ko
test("simple ko forbids immediate recapture", () => {
  let g = E.createGame(9);
  for (const [x, y] of [[3,4],[5,4],[4,3]]) g.board[E.idx(9, x, y)] = E.BLACK;
  for (const [x, y] of [[4,4],[3,5],[5,5],[4,6]]) g.board[E.idx(9, x, y)] = E.WHITE;
  g.turn = E.BLACK;
  const r = play(g, E.BLACK, 4, 5);
  assert.equal(r.captured, 1);
  const recapture = E.applyMove(r.game, E.WHITE, { x: 4, y: 4 });
  assert.equal(recapture.ok, false);
  assert.equal(recapture.reason, "ko");
  // After a move elsewhere, recapture becomes legal.
  let g2 = play(r.game, E.WHITE, 0, 0).game;
  g2 = play(g2, E.BLACK, 0, 1).game;
  assert.equal(E.applyMove(g2, E.WHITE, { x: 4, y: 4 }).ok, true);
});

// Occupied / out of board
test("occupied and out-of-board moves are illegal", () => {
  let g = E.createGame(9);
  g = play(g, E.BLACK, 4, 4).game;
  assert.equal(E.applyMove(g, E.WHITE, { x: 4, y: 4 }).reason, "occupied");
  assert.equal(E.applyMove(g, E.WHITE, { x: 9, y: 0 }).reason, "out");
});

// Pass + scoring
test("two passes end the game and area scoring counts territory + komi", () => {
  let g = E.createGame(9, 6.5);
  // Black wall across the middle: rows 0-3 black territory-ish, wall at y=4
  for (let x = 0; x < 9; x++) g.board[E.idx(9, x, 4)] = E.BLACK;
  for (let x = 0; x < 9; x++) g.board[E.idx(9, x, 5)] = E.WHITE;
  g.turn = E.BLACK;
  g = play(g, E.BLACK, null).game;
  assert.equal(g.over, false);
  g = play(g, E.WHITE, null).game;
  assert.equal(g.over, true);
  const s = E.score(g);
  // Black: 9 stones + 36 empty above = 45. White: 9 + 27 below = 36 + 6.5 komi.
  assert.equal(s.black, 45);
  assert.equal(s.white, 36);
  assert.equal(s.winner, E.BLACK);
  assert.ok(Math.abs(s.diff - 2.5) < 1e-9);
});

test("empty board scores komi for white", () => {
  const s = E.score(E.createGame(19, 6.5));
  assert.equal(s.black, 0);
  assert.equal(s.winner, E.WHITE);
});

// AI legality at every difficulty, empty + midgame, all board sizes
function seededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
test("AI returns legal moves at every difficulty (empty boards)", () => {
  for (const size of [9, 13, 19]) {
    for (let level = 0; level <= 4; level++) {
      const g = E.createGame(size);
      const move = E.chooseMove(g, E.BLACK, level, seededRng(size * 10 + level));
      if (!move.pass) assert.equal(E.isLegal(g, E.BLACK, move.x, move.y), true,
        `size ${size} level ${level} move ${move.x},${move.y}`);
    }
  }
});

test("AI returns legal moves in a midgame position and captures when obvious", () => {
  for (let level = 0; level <= 4; level++) {
    let g = E.createGame(19);
    const rng = seededRng(42 + level);
    // Play 60 heuristic moves to reach a plausible midgame.
    for (let i = 0; i < 60 && !g.over; i++) {
      const color = g.turn;
      const move = E.chooseMove(g, color, 2, rng);
      const r = E.applyMove(g, color, move.pass ? { pass: true } : move);
      assert.equal(r.ok, true, `midgame move ${i} illegal`);
      g = r.game;
    }
    const move = E.chooseMove(g, g.turn, level, seededRng(7 + level));
    if (!move.pass) assert.equal(E.isLegal(g, g.turn, move.x, move.y), true);
  }
  // Obvious capture: white stone in atari, levels 1+ should usually take it;
  // deterministically, level 4 must take it.
  let g = E.createGame(9);
  for (const [x, y] of [[3,4],[5,4],[4,3]]) g.board[E.idx(9, x, y)] = E.BLACK;
  g.board[E.idx(9, 4, 4)] = E.WHITE;
  g.turn = E.BLACK;
  const move = E.chooseMove(g, E.BLACK, 4, seededRng(1));
  assert.deepEqual(move, { x: 4, y: 5 });
});

test("beginner AI passes instead of filling its own eyes in the endgame", () => {
  // Filled board: only two black eyes and two white eyes remain empty.
  for (const turn of [E.BLACK, E.WHITE]) {
    for (let level = 0; level <= 4; level++) {
      const g = E.createGame(9);
      for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
        g.board[E.idx(9, x, y)] = x < 4 ? E.BLACK : E.WHITE;
      }
      for (const [x, y] of [[1, 1], [2, 2], [6, 1], [7, 2]]) g.board[E.idx(9, x, y)] = E.EMPTY;
      g.turn = turn;
      const move = E.chooseMove(g, turn, level, seededRng(level + 1));
      assert.deepEqual(move, { pass: true }, `level ${level} turn ${turn} should pass, got ${JSON.stringify(move)}`);
    }
  }
});

test("master AI on 19x19 midgame is reasonably fast", () => {
  let g = E.createGame(19);
  const rng = seededRng(99);
  for (let i = 0; i < 80 && !g.over; i++) {
    const move = E.chooseMove(g, g.turn, 2, rng);
    g = E.applyMove(g, g.turn, move.pass ? { pass: true } : move).game;
  }
  const t0 = Date.now();
  const move = E.chooseMove(g, g.turn, 4, seededRng(3));
  const elapsed = Date.now() - t0;
  console.log(`  master 19x19 move took ${elapsed}ms`);
  assert.ok(elapsed < 5000, `too slow: ${elapsed}ms`);
  if (!move.pass) assert.equal(E.isLegal(g, g.turn, move.x, move.y), true);
});

// ---- Problem verification -------------------------------------------------
function eyeCount(board, size, color) {
  let eyes = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (board[E.idx(size, x, y)] !== E.EMPTY) continue;
      const ns = E.neighbors(size, x, y);
      if (ns.every(([nx, ny]) => board[E.idx(size, nx, ny)] === color)) eyes += 1;
    }
  }
  return eyes;
}

test("content counts: 5 levels x 4 lessons, 40+ glossary, 12+ idioms, 15+ problems", () => {
  assert.equal(D.levels.length, 5);
  for (const level of D.levels) assert.equal(level.lessons.length, 4, level.name);
  assert.ok(D.glossary.length >= 40, `glossary ${D.glossary.length}`);
  assert.ok(D.idioms.length >= 12, `idioms ${D.idioms.length}`);
  assert.ok(D.idioms.some((i) => i.term === "대마불사"));
  assert.ok(D.idioms.some((i) => i.term === "호구"));
  assert.ok(D.problems.length >= 15, `problems ${D.problems.length}`);
});

test("every problem answer is legal and achieves its stated effect", () => {
  for (const p of D.problems) {
    // No overlapping stones, all groups have liberties in the setup.
    const seen = new Set();
    for (const [x, y] of [...p.black, ...p.white]) {
      const k = `${x},${y}`;
      assert.ok(!seen.has(k), `${p.id} overlapping stone ${k}`);
      seen.add(k);
      assert.ok(E.inBoard(p.size, x, y), `${p.id} stone out of board`);
    }
    const base = E.createGame(p.size);
    for (const [x, y] of p.black) base.board[E.idx(p.size, x, y)] = E.BLACK;
    for (const [x, y] of p.white) base.board[E.idx(p.size, x, y)] = E.WHITE;
    const checkedGroups = new Set();
    for (let y = 0; y < p.size; y++) for (let x = 0; x < p.size; x++) {
      const v = base.board[E.idx(p.size, x, y)];
      if (v === E.EMPTY || checkedGroups.has(E.idx(p.size, x, y))) continue;
      const grp = E.groupAt(base.board, p.size, x, y);
      grp.stones.forEach(([sx, sy]) => checkedGroups.add(E.idx(p.size, sx, sy)));
      assert.ok(grp.liberties.size > 0, `${p.id} setup group at ${x},${y} has no liberties`);
    }

    for (const [ax, ay] of p.answers) {
      const g = E.cloneGame(base);
      g.turn = E.BLACK;
      const r = E.applyMove(g, E.BLACK, { x: ax, y: ay });
      assert.equal(r.ok, true, `${p.id} answer ${ax},${ay} illegal: ${r.reason}`);
      const after = r.game, check = p.check;
      if (check.type === "capture") {
        assert.ok(r.captured >= check.min, `${p.id} captured ${r.captured} < ${check.min}`);
      } else if (check.type === "atari") {
        const grp = E.groupAt(after.board, p.size, check.target[0], check.target[1]);
        assert.ok(grp, `${p.id} atari target gone`);
        assert.equal(grp.liberties.size, 1, `${p.id} target liberties ${grp.liberties.size}`);
      } else if (check.type === "liberties") {
        const grp = E.groupAt(after.board, p.size, check.target[0], check.target[1]);
        assert.ok(grp.liberties.size >= check.min, `${p.id} liberties ${grp.liberties.size}`);
      } else if (check.type === "connect") {
        const grp = E.groupAt(after.board, p.size, check.points[0][0], check.points[0][1]);
        const keys = new Set(grp.stones.map(([x, y]) => `${x},${y}`));
        assert.ok(keys.has(`${check.points[1][0]},${check.points[1][1]}`), `${p.id} not connected`);
      } else if (check.type === "cut") {
        for (const [bx, by] of check.blockers) {
          assert.equal(after.board[E.idx(p.size, bx, by)], E.BLACK, `${p.id} blocker ${bx},${by} not black`);
        }
        const grp = E.groupAt(after.board, p.size, check.points[0][0], check.points[0][1]);
        const keys = new Set(grp.stones.map(([x, y]) => `${x},${y}`));
        assert.ok(!keys.has(`${check.points[1][0]},${check.points[1][1]}`), `${p.id} white still connected`);
      } else if (check.type === "eyes") {
        const eyes = eyeCount(after.board, p.size, check.color);
        if (check.min != null) assert.ok(eyes >= check.min, `${p.id} eyes ${eyes} < ${check.min}`);
        if (check.max != null) assert.ok(eyes <= check.max, `${p.id} eyes ${eyes} > ${check.max}`);
      } else if (check.type === "koCapture") {
        assert.equal(r.captured, 1, `${p.id} ko capture count`);
        const own = E.groupAt(after.board, p.size, ax, ay);
        assert.equal(own.liberties.size, 1, `${p.id} capturing stone should be in atari (ko shape)`);
        const recap = E.applyMove(after, E.WHITE, { x: own.liberties.values().next().value % p.size, y: Math.floor(own.liberties.values().next().value / p.size) });
        assert.equal(recap.ok, false, `${p.id} immediate recapture should be ko-illegal`);
        assert.equal(recap.reason, "ko");
      } else {
        assert.fail(`${p.id} unknown check type ${check.type}`);
      }
    }
  }
});

console.log(`\n${passed} tests passed`);
