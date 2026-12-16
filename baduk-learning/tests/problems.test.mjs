import { createRequire } from "node:module";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const E = require("../engine.js");
const P = require("../problems.js");

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log("ok -", name);
}

const t0 = Date.now();
const all = P.getAll();
const genMs = Date.now() - t0;
console.log(`  generated bank: ${all.length} problems in ${genMs}ms`);

const byLevel = [0, 1, 2, 3, 4].map((l) => all.filter((p) => p.level === l));

test("at least 500 problems per level, 2500+ total, handcrafted kept", () => {
  assert.ok(all.length >= 2500, `total ${all.length}`);
  for (const [l, ps] of byLevel.entries()) {
    assert.ok(ps.length >= 500, `level ${l} has ${ps.length}`);
    assert.equal(ps.filter((p) => p.source === "generated").length, 500, `level ${l} generated`);
  }
  const ids = new Set(all.map((p) => p.id));
  for (let i = 1; i <= 18; i++) {
    assert.ok(ids.has("p" + String(i).padStart(2, "0")), `handcrafted p${i} missing`);
  }
  assert.deepEqual(P.counts(), byLevel.map((ps) => ps.length));
});

test("at least 8 categories per level, 50 generated each", () => {
  for (const [l, ps] of byLevel.entries()) {
    const generated = ps.filter((p) => p.source === "generated");
    const byCat = new Map();
    for (const p of generated) byCat.set(p.category, (byCat.get(p.category) || 0) + 1);
    assert.ok(byCat.size >= 8, `level ${l} categories ${byCat.size}`);
    for (const [cat, n] of byCat) assert.equal(n, 50, `level ${l} ${cat} count ${n}`);
    console.log(`  level ${l}: ${[...byCat.keys()].join(", ")}`);
  }
});

function boardHash(p) {
  const norm = (pts) => pts.map(([x, y]) => x + "," + y).sort().join(";");
  return [p.size, p.toMove, norm(p.black), norm(p.white), norm(p.answers)].join("|");
}
function normalizedShape(p) {
  const allPts = [...p.black, ...p.white, ...p.answers];
  const minX = Math.min(...allPts.map((pt) => pt[0]));
  const minY = Math.min(...allPts.map((pt) => pt[1]));
  const norm = (pts) => pts.map(([x, y]) => (x - minX) + "," + (y - minY)).sort().join(";");
  return norm(p.black) + "|" + norm(p.white) + "|" + norm(p.answers);
}

test("unique ids and unique board+answer hashes", () => {
  assert.equal(new Set(all.map((p) => p.id)).size, all.length);
  assert.equal(new Set(all.map(boardHash)).size, all.length);
});

test("core pattern diversity: >=60 distinct core shapes per level", () => {
  for (const [l, ps] of byLevel.entries()) {
    const generated = ps.filter((p) => p.source === "generated");
    const core = new Set(generated.map((p) => p.coreKey));
    const shapes = new Set(generated.map(normalizedShape));
    console.log(`  level ${l}: distinct core shapes ${core.size}, normalized boards ${shapes.size}`);
    assert.ok(core.size >= 60, `level ${l} core shapes ${core.size}`);
    assert.ok(shapes.size >= 60, `level ${l} normalized shapes ${shapes.size}`);
  }
});

test("problem text is complete Korean with no placeholders left", () => {
  for (const p of all) {
    assert.ok(p.title.includes(p.category), `${p.id} title lacks category`);
    for (const field of ["prompt", "hint", "explanation"]) {
      assert.ok(p[field] && p[field].length >= 10, `${p.id} ${field} too short`);
      assert.ok(!p[field].includes("{me}") && !p[field].includes("{opp}"), `${p.id} placeholder left`);
    }
    assert.ok([7, 9, 13].includes(p.size), `${p.id} size ${p.size}`);
    assert.ok(p.answers.length >= 1, `${p.id} no answers`);
  }
});

// ---- independent effect verification (does not reuse generator verify) ----
function eyeCount(board, size, color) {
  let eyes = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (board[E.idx(size, x, y)] !== E.EMPTY) continue;
    if (E.neighbors(size, x, y).every(([nx, ny]) => board[E.idx(size, nx, ny)] === color)) eyes += 1;
  }
  return eyes;
}
function ladderCaptures(state, target, mover, depth) {
  const enemy = E.opponent(mover);
  const grp = E.groupAt(state.board, state.size, target[0], target[1]);
  if (!grp || grp.color !== enemy) return true;
  if (depth <= 0 || grp.liberties.size !== 1) return false;
  const li = [...grp.liberties][0];
  const esc = E.applyMove(state, enemy, { x: li % state.size, y: Math.floor(li / state.size) });
  if (!esc.ok) return false;
  const grp2 = E.groupAt(esc.game.board, state.size, target[0], target[1]);
  if (!grp2) return true;
  for (const li2 of grp2.liberties) {
    const r = E.applyMove(esc.game, mover, { x: li2 % state.size, y: Math.floor(li2 / state.size) });
    if (!r.ok) continue;
    const grp3 = E.groupAt(r.game.board, state.size, target[0], target[1]);
    if (!grp3) return true;
    if (grp3.liberties.size === 1 && ladderCaptures(r.game, target, mover, depth - 1)) return true;
  }
  return false;
}
function scoreGain(base, color, x, y) {
  const before = E.score(base).diff;
  const r = E.applyMove(base, color, { x, y });
  if (!r.ok) return null;
  const after = E.score(r.game).diff;
  return color === E.BLACK ? after - before : before - after;
}

test("every answer in all 2500+ problems is legal and achieves its effect", () => {
  const t = Date.now();
  for (const p of all) {
    const seen = new Set();
    for (const [x, y] of [...p.black, ...p.white]) {
      assert.ok(E.inBoard(p.size, x, y), `${p.id} stone out of board`);
      assert.ok(!seen.has(x + "," + y), `${p.id} overlapping stone`);
      seen.add(x + "," + y);
    }
    const base = E.createGame(p.size);
    for (const [x, y] of p.black) base.board[E.idx(p.size, x, y)] = E.BLACK;
    for (const [x, y] of p.white) base.board[E.idx(p.size, x, y)] = E.WHITE;
    base.turn = p.toMove;
    const checked = new Set();
    for (let y = 0; y < p.size; y++) for (let x = 0; x < p.size; x++) {
      const v = base.board[E.idx(p.size, x, y)];
      if (v === E.EMPTY || checked.has(E.idx(p.size, x, y))) continue;
      const grp = E.groupAt(base.board, p.size, x, y);
      grp.stones.forEach(([sx, sy]) => checked.add(E.idx(p.size, sx, sy)));
      assert.ok(grp.liberties.size > 0, `${p.id} setup group without liberties`);
    }
    const mover = p.toMove, enemy = E.opponent(mover), c = p.check;
    for (const [ax, ay] of p.answers) {
      const r = E.applyMove(base, mover, { x: ax, y: ay });
      assert.equal(r.ok, true, `${p.id} answer ${ax},${ay} illegal: ${r.reason}`);
      const after = r.game;
      if (c.type === "capture") {
        assert.ok(r.captured >= c.min, `${p.id} captured ${r.captured} < ${c.min}`);
      } else if (c.type === "atari") {
        const g = E.groupAt(after.board, p.size, c.target[0], c.target[1]);
        assert.ok(g && g.liberties.size === 1, `${p.id} target not in atari`);
      } else if (c.type === "liberties") {
        const g = E.groupAt(after.board, p.size, c.target[0], c.target[1]);
        assert.ok(g && g.liberties.size >= c.min, `${p.id} liberties too few`);
      } else if (c.type === "connect") {
        const g = E.groupAt(after.board, p.size, c.points[0][0], c.points[0][1]);
        assert.ok(g && g.stones.some(([x, y]) => x === c.points[1][0] && y === c.points[1][1]),
          `${p.id} not connected`);
      } else if (c.type === "cut") {
        for (const [bx, by] of c.blockers) {
          assert.equal(after.board[E.idx(p.size, bx, by)], mover, `${p.id} blocker missing`);
        }
        const g = E.groupAt(after.board, p.size, c.points[0][0], c.points[0][1]);
        assert.ok(!g || !g.stones.some(([x, y]) => x === c.points[1][0] && y === c.points[1][1]),
          `${p.id} still connected`);
      } else if (c.type === "eyes") {
        const eyes = eyeCount(after.board, p.size, c.color);
        if (c.min != null) assert.ok(eyes >= c.min, `${p.id} eyes ${eyes} < ${c.min}`);
        if (c.max != null) assert.ok(eyes <= c.max, `${p.id} eyes ${eyes} > ${c.max}`);
      } else if (c.type === "koCapture") {
        assert.equal(r.captured, 1, `${p.id} ko capture count`);
        const own = E.groupAt(after.board, p.size, ax, ay);
        assert.equal(own.liberties.size, 1, `${p.id} ko shape`);
        const li = [...own.liberties][0];
        const recap = E.applyMove(after, enemy, { x: li % p.size, y: Math.floor(li / p.size) });
        assert.equal(recap.ok, false, `${p.id} immediate recapture allowed`);
        assert.equal(recap.reason, "ko", `${p.id} recapture reason`);
      } else if (c.type === "doubleAtari") {
        for (const [tx, ty] of c.targets) {
          const g = E.groupAt(after.board, p.size, tx, ty);
          assert.ok(g && g.liberties.size === 1, `${p.id} double atari target`);
        }
      } else if (c.type === "semeai") {
        const g = E.groupAt(after.board, p.size, c.target[0], c.target[1]);
        const own = E.groupAt(after.board, p.size, ax, ay);
        assert.ok(g && g.liberties.size === c.enemyLiberties, `${p.id} semeai liberties`);
        assert.ok(own && own.liberties.size > g.liberties.size, `${p.id} semeai not winning`);
      } else if (c.type === "snapback") {
        const own = E.groupAt(after.board, p.size, ax, ay);
        assert.ok(own && own.liberties.size === 1, `${p.id} sacrifice not in atari`);
        const li = [...own.liberties][0];
        const cap = E.applyMove(after, enemy, { x: li % p.size, y: Math.floor(li / p.size) });
        assert.ok(cap.ok && cap.captured >= 1, `${p.id} opponent capture failed`);
        const recap = E.applyMove(cap.game, mover, { x: ax, y: ay });
        assert.ok(recap.ok && recap.captured >= c.recaptureMin,
          `${p.id} recapture ${recap.ok ? recap.captured : recap.reason} < ${c.recaptureMin}`);
      } else if (c.type === "ladder") {
        const g = E.groupAt(after.board, p.size, c.target[0], c.target[1]);
        assert.ok(g && g.liberties.size === 1, `${p.id} ladder not atari`);
        assert.ok(ladderCaptures(after, c.target, mover, 60), `${p.id} ladder does not capture`);
      } else if (c.type === "net") {
        const g = E.groupAt(after.board, p.size, c.target[0], c.target[1]);
        assert.ok(g && g.liberties.size <= c.maxLiberties, `${p.id} net liberties`);
        for (const li of g.liberties) {
          const esc = E.applyMove(after, enemy, { x: li % p.size, y: Math.floor(li / p.size) });
          if (!esc.ok) continue;
          const g2 = E.groupAt(esc.game.board, p.size, c.target[0], c.target[1]);
          if (!g2) continue;
          let answered = false;
          for (const li2 of g2.liberties) {
            const resp = E.applyMove(esc.game, mover, { x: li2 % p.size, y: Math.floor(li2 / p.size) });
            if (!resp.ok) continue;
            const g3 = E.groupAt(resp.game.board, p.size, c.target[0], c.target[1]);
            if (!g3 || g3.liberties.size === 1) { answered = true; break; }
          }
          assert.ok(answered, `${p.id} net escape exists`);
        }
      } else if (c.type === "value") {
        const gain = scoreGain(base, mover, ax, ay);
        assert.ok(gain >= c.minGain, `${p.id} gain ${gain} < ${c.minGain}`);
        for (let y = 0; y < p.size; y++) for (let x = 0; x < p.size; x++) {
          if (x === ax && y === ay) continue;
          if (base.board[E.idx(p.size, x, y)] !== E.EMPTY) continue;
          const other = scoreGain(base, mover, x, y);
          assert.ok(other === null || other < gain,
            `${p.id} rival move ${x},${y} gain ${other} >= answer ${gain}`);
        }
      } else {
        assert.fail(`${p.id} unknown check type ${c.type}`);
      }
    }
  }
  console.log(`  verified ${all.length} problems in ${Date.now() - t}ms`);
});

test("isCorrectMove accepts listed answers and same-effect alternatives only", () => {
  for (const p of all) {
    for (const [ax, ay] of p.answers) {
      assert.equal(P.isCorrectMove(p, ax, ay), true, `${p.id} listed answer rejected`);
    }
  }
  // Known alternatives: ladder chased the other way, net closed from the
  // other side. Both achieve the stated effect and must not be marked wrong.
  const ladder = all.find((p) => p.id === "g1-1-0");
  assert.equal(P.isCorrectMove(ladder, 1, 8), true, "ladder alternative rejected");
  const net = all.find((p) => p.id === "g1-2-0");
  assert.equal(P.isCorrectMove(net, 10, 5), true, "net alternative rejected");
  // Count problems with an unlisted same-effect move (ladder/net/connect).
  let altProblems = 0;
  for (const p of all) {
    if (!["ladder", "net", "connect"].includes(p.check.type)) continue;
    const listed = new Set(p.answers.map(([x, y]) => x + "," + y));
    let hasAlt = false;
    for (let y = 0; y < p.size && !hasAlt; y++) for (let x = 0; x < p.size; x++) {
      if (!listed.has(x + "," + y) && P.isCorrectMove(p, x, y)) { hasAlt = true; break; }
    }
    if (hasAlt) altProblems += 1;
  }
  console.log(`  problems with an accepted alternative answer: ${altProblems}`);
  assert.ok(altProblems >= 100, `expected many alternative answers, got ${altProblems}`);
  // Proxy checks (eyes/cut/value) must never accept an unlisted move: the
  // eye-kill descriptor alone passes for almost any move on the board.
  for (const p of all) {
    if (!["eyes", "cut", "value"].includes(p.check.type)) continue;
    const listed = new Set(p.answers.map(([x, y]) => x + "," + y));
    for (let y = 0; y < p.size; y++) for (let x = 0; x < p.size; x++) {
      if (!listed.has(x + "," + y)) {
        assert.equal(P.isCorrectMove(p, x, y), false, `${p.id} unlisted ${x},${y} accepted`);
      }
    }
  }
});

test("deterministic regeneration: same ids and hashes in a fresh module", () => {
  const path = require.resolve("../problems.js");
  delete require.cache[path];
  const P2 = require("../problems.js");
  // Visiting the top level first must yield the identical bank.
  assert.deepEqual(P2.generateLevel(4).map(boardHash), byLevel[4].map(boardHash));
  for (let l = 0; l < 5; l++) {
    const a = byLevel[l], b = P2.generateLevel(l);
    assert.equal(b.length, a.length);
    assert.equal(b[0].id, a[0].id);
    assert.equal(b[b.length - 1].id, a[a.length - 1].id);
    assert.deepEqual(b.map(boardHash), a.map(boardHash), `level ${l} bank differs`);
  }
});

test("generation is fast enough for lazy per-level loading", () => {
  // Full-bank generation measured above; UI loads one level at a time.
  assert.ok(genMs < 5000, `full generation ${genMs}ms`);
});

console.log(`\n${passed} tests passed`);
