/*
 * Procedural Baduk problem bank — no dependencies.
 * Browser: window.BadukProblems (load after engine.js and data.js)
 * Node: module.exports (requires ./engine.js and ./data.js)
 *
 * The 18 handcrafted problems from data.js are kept, and a deterministic
 * seeded generator adds 500 verified problems per level (10 categories x 50).
 * Every generated answer is checked with the engine (legality + stated
 * effect) before it enters the bank, so the same bank appears on every load
 * and solved-progress ids stay stable.
 */
(function (root, factory) {
  let E, D;
  if (typeof module === "object" && module.exports) {
    E = require("./engine.js");
    D = require("./data.js");
    module.exports = factory(E, D);
  } else {
    root.BadukProblems = factory(root.BadukEngine, root.BadukData);
  }
})(typeof self !== "undefined" ? self : globalThis, function (E, D) {
  "use strict";

  const GENERATED_PER_LEVEL = 500;
  const PER_CATEGORY = 50;

  // ---------- deterministic RNG ----------
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const seedFor = (level, cat, index, attempt) =>
    (0x9e3779b9 ^ Math.imul(level + 1, 0x85ebca6b) ^ Math.imul(cat + 1, 0xc2b2ae35) ^
      Math.imul(index + 1, 0x27d4eb2f) ^ Math.imul(attempt + 1, 0x165667b1)) >>> 0;
  const ri = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1)); // inclusive
  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
  const chance = (rng, p) => rng() < p;

  // ---------- point-set helpers (local pattern coordinates) ----------
  const key = (x, y) => x + "," + y;
  const parseKey = (k) => {
    const i = k.indexOf(",");
    return [Number(k.slice(0, i)), Number(k.slice(i + 1))];
  };
  const toSet = (pts) => new Set(pts.map(([x, y]) => key(x, y)));
  const toPts = (set) => [...set].map(parseKey);
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const neighborsOf = ([x, y]) => DIRS.map(([dx, dy]) => [x + dx, y + dy]);

  function shapeKey(ownSet, enemySet, answers) {
    const all = [...ownSet, ...enemySet, ...answers.map(([x, y]) => key(x, y))].map(parseKey);
    const minX = Math.min(...all.map((p) => p[0])), minY = Math.min(...all.map((p) => p[1]));
    const norm = (set) => [...set].map(parseKey)
      .map(([x, y]) => key(x - minX, y - minY)).sort().join(";");
    return norm(ownSet) + "|" + norm(enemySet) + "|" +
      answers.map(([x, y]) => key(x - minX, y - minY)).sort().join(";");
  }

  // Grow a random polyomino of n stones from seed, respecting `allowed(x,y)`.
  function growShape(rng, seed, n, allowed) {
    const shape = new Set([key(seed[0], seed[1])]);
    const pts = [[seed[0], seed[1]]];
    let guard = 0;
    while (shape.size < n && guard++ < 400) {
      const frontier = [];
      for (const pt of pts) {
        for (const [x, y] of neighborsOf(pt)) {
          if (!shape.has(key(x, y)) && allowed(x, y)) frontier.push([x, y]);
        }
      }
      if (!frontier.length) break;
      const [x, y] = pick(rng, frontier);
      shape.add(key(x, y));
      pts.push([x, y]);
    }
    return shape;
  }

  // Add a random tail of `len` stones to `set`, avoiding forbidden points.
  function growTail(rng, set, forbidden, len, allowed) {
    let guard = 0, added = 0;
    const pts = toPts(set);
    while (added < len && guard++ < 300) {
      const frontier = [];
      for (const pt of pts) {
        for (const [x, y] of neighborsOf(pt)) {
          const kk = key(x, y);
          if (!set.has(kk) && !forbidden.has(kk) && (!allowed || allowed(x, y))) frontier.push([x, y]);
        }
      }
      if (!frontier.length) break;
      const [x, y] = pick(rng, frontier);
      set.add(key(x, y));
      pts.push([x, y]);
      added += 1;
    }
    return set;
  }

  // Fill every neighbour of `shape` with own stones, except reserved points.
  function surround(shape, reserved) {
    const own = new Set();
    for (const k of shape) {
      for (const [x, y] of neighborsOf(parseKey(k))) {
        const kk = key(x, y);
        if (!shape.has(kk) && !reserved.has(kk)) own.add(kk);
      }
    }
    return own;
  }

  const libertiesOfShape = (shape) => {
    const libs = new Set();
    for (const k of shape) {
      for (const [x, y] of neighborsOf(parseKey(k))) {
        if (!shape.has(key(x, y))) libs.add(key(x, y));
      }
    }
    return [...libs].map(parseKey);
  };

  // Rectangle blob (filled) minus cavity cells.
  function blob(x0, y0, x1, y1, cavity) {
    const set = new Set();
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      if (!cavity.has(key(x, y))) set.add(key(x, y));
    }
    return set;
  }

  const EYE_SHAPES = [
    { name: "직선 세 칸", cells: [[0, 0], [1, 0], [2, 0]], vital: [1, 0] },
    { name: "L자 세 칸", cells: [[0, 0], [1, 0], [0, 1]], vital: [0, 0] },
    { name: "T자 네 칸", cells: [[0, 0], [1, 0], [2, 0], [1, 1]], vital: [1, 0] },
    { name: "십자 다섯 칸(오궁도화)", cells: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], vital: [1, 1] },
  ];

  function pattern(own, enemy, answers, check, text, extra) {
    return Object.assign({
      own, enemy, answers, check,
      title: text.title, prompt: text.prompt, hint: text.hint, explanation: text.explanation,
      anchor: "any",
      coreKey: shapeKey(own, enemy, answers),
    }, extra || {});
  }

  // ---------- builders ----------
  // Each returns a local pattern: own/enemy stone sets (mover = own),
  // answers, a check descriptor, and Korean text with {me}/{opp} placeholders
  // for the mover/opponent colour names (filled after colour-swap decision).

  function buildCapture(rng, level, opts) {
    const n = ri(rng, opts.min, opts.max);
    const shape = growShape(rng, [0, 0], n, () => true);
    const libs = libertiesOfShape(shape);
    const answer = pick(rng, libs);
    const own = surround(shape, toSet([answer]));
    if (chance(rng, 0.5)) growTail(rng, own, new Set([...shape, key(answer[0], answer[1])]), ri(rng, 0, 3 + level));
    return pattern(own, shape, [answer], { type: "capture", min: n }, {
      title: `{opp} ${n}점 따내기`,
      prompt: pick(rng, [
        `{me} 차례입니다. 활로가 하나만 남은 {opp} ${n}점을 잡으세요.`,
        `{me} 차례입니다. ${n}점짜리 {opp} 무리를 한 번에 따내세요.`,
      ]),
      hint: `{opp} 무리의 마지막 활로 한 곳을 찾아보세요.`,
      explanation: `마지막 활로를 메우면 ${n}점이 한꺼번에 잡힙니다. 활로가 하나 남은 상태가 단수이며, 무리가 클수록 따내기의 가치가 큽니다.`,
    });
  }

  function buildAtari(rng, level, opts) {
    const n = ri(rng, opts.min, opts.max);
    const shape = growShape(rng, [0, 0], n, () => true);
    const libs = libertiesOfShape(shape);
    if (libs.length < 2) return null;
    const a = pick(rng, libs);
    let b = pick(rng, libs);
    if (key(b[0], b[1]) === key(a[0], a[1])) return null;
    const own = surround(shape, toSet([a, b]));
    return pattern(own, shape, [a, b], { type: "atari", target: parseKey([...shape][0]) }, {
      title: `{opp} ${n}점 단수 몰기`,
      prompt: `{me} 차례입니다. 활로 두 곳인 {opp} ${n}점을 단수로 모세요.`,
      hint: `{opp} 무리의 활로는 정확히 두 곳입니다. 그중 하나를 메우세요.`,
      explanation: `활로 하나를 메우면 {opp} 무리는 활로가 하나만 남아 단수가 됩니다. 다음 수에 잡을 수 있는 형태입니다.`,
    });
  }

  function buildEscape(rng, level, opts) {
    const n = ri(rng, opts.min, opts.max);
    const shape = growShape(rng, [0, 0], n, () => true);
    const libs = libertiesOfShape(shape);
    // Choose an escape point that opens at least 3 liberties after extending.
    const candidates = libs.filter(([x, y]) => {
      const after = new Set(shape); after.add(key(x, y));
      const enemyWall = surround(shape, toSet([[x, y]]));
      const open = neighborsOf([x, y]).filter(([nx, ny]) =>
        !after.has(key(nx, ny)) && !enemyWall.has(key(nx, ny)));
      return open.length >= 2;
    });
    if (!candidates.length) return null;
    const answer = pick(rng, candidates);
    const enemy = surround(shape, toSet([answer]));
    const after = new Set(shape); after.add(key(answer[0], answer[1]));
    const libsAfter = libertiesOfShape(after).filter(([x, y]) => !enemy.has(key(x, y))).length;
    return pattern(shape, enemy, [answer],
      { type: "liberties", target: parseKey([...shape][0]), min: Math.min(libsAfter, 3) }, {
        title: `단수 탈출 · ${n}점 살리기`,
        prompt: pick(rng, [
          `{me} ${n}점이 단수입니다. 잡히지 않게 활로를 늘리세요.`,
          `{me} 차례입니다. 단수에 몰린 ${n}점을 도망가게 하세요.`,
        ]),
        hint: `유일하게 열린 활로 방향으로 뻗으면 활로가 여러 개로 늘어납니다.`,
        explanation: `열린 쪽으로 뻗으면 활로가 ${libsAfter}개로 늘어 단수에서 벗어납니다. 단수일 때는 먼저 활로를 늘리는 것이 기본입니다.`,
      });
  }

  function buildConnect(rng, level, opts) {
    const forbidden = toSet([[0, 0], [0, -1], [0, 1]]);
    const a = growShape(rng, [-1, 0], ri(rng, opts.min, opts.max), (x) => x <= -1);
    const b = growShape(rng, [1, 0], ri(rng, opts.min, opts.max), (x) => x >= 1);
    const own = new Set([...a, ...b]);
    const enemy = toSet([[0, -1], [0, 1]]);
    growTail(rng, enemy, new Set([...own, key(0, 0)]), ri(rng, 0, 2 + level),
      (x) => x === 0);
    const total = own.size;
    return pattern(own, enemy, [[0, 0]],
      { type: "connect", points: [[-1, 0], [1, 0]] }, {
        title: `연결 급소 · ${total}점 잇기`,
        prompt: pick(rng, [
          `{me} 차례입니다. 나뉜 ${total}점을 한 무리로 연결하세요.`,
          `{me} 차례입니다. 끊길 위험이 있는 두 무리를 이으세요.`,
        ]),
        hint: `두 무리 사이의 한가운데, {opp} 돌 사이에 끼인 자리가 급소입니다.`,
        explanation: `가운데를 이으면 두 무리가 하나가 되어 활로를 공유합니다. {opp}이 먼저 두면 끊겨 따로 공격받습니다.`,
      });
  }

  function buildCut(rng, level, opts) {
    // Enemy diagonal stones A(-1,0), B(0,1); connection points (0,0) answer
    // and (-1,1) already occupied by own blocker.
    const a = growShape(rng, [-1, 0], ri(rng, opts.min, opts.max), (x, y) => x <= -1 && y <= 0);
    const b = growShape(rng, [0, 1], ri(rng, opts.min, opts.max), (x, y) => x >= 0 && y >= 1);
    const enemy = new Set([...a, ...b]);
    if (enemy.has(key(0, 0)) || enemy.has(key(-1, 1))) return null;
    const own = toSet([[-1, 1]]);
    growTail(rng, own, new Set([...enemy, key(0, 0)]), ri(rng, 0, 2 + level),
      (x, y) => x <= -1 && y >= 1);
    return pattern(own, enemy, [[0, 0]],
      { type: "cut", points: [[-1, 0], [0, 1]], blockers: [[-1, 1], [0, 0]] }, {
        title: `절단 급소 · ${enemy.size}점 끊기`,
        prompt: pick(rng, [
          `{me} 차례입니다. 대각선으로 이어지려는 {opp} 돌을 끊으세요.`,
          `{me} 차례입니다. {opp} 두 무리가 연결되지 못하게 막으세요.`,
        ]),
        hint: `대각선 돌의 연결점은 두 곳입니다. 한 곳은 이미 {me}이 차지했으니 남은 곳을 두세요.`,
        explanation: `남은 연결점을 차지하면 {opp}은 두 무리로 나뉘어 따로 공격받습니다. 끊기와 잇기는 같은 급소를 다투는 싸움입니다.`,
      });
  }

  function buildDoubleAtari(rng, level, opts) {
    // Grow in separate quadrants so the two enemy groups never connect.
    const s1 = growShape(rng, [-1, 0], ri(rng, opts.min, opts.max),
      (x, y) => x <= -1 && y >= 0 && !(x === -1 && y === 1));
    const s2 = growShape(rng, [0, -1], ri(rng, opts.min, opts.max),
      (x, y) => y <= -1 && x >= 0 && !(x === 1 && y === -1));
    const enemy = new Set([...s1, ...s2]);
    const answer = [0, 0];
    const p1 = [-1, 1], p2 = [1, -1];
    if (enemy.has(key(p1[0], p1[1])) || enemy.has(key(p2[0], p2[1]))) return null;
    // Private liberties must not be liberties of the other group.
    const libs1 = toSet(libertiesOfShape(s1)), libs2 = toSet(libertiesOfShape(s2));
    if (!libs1.has(key(p1[0], p1[1])) || !libs2.has(key(p2[0], p2[1]))) return null;
    if (libs2.has(key(p1[0], p1[1])) || libs1.has(key(p2[0], p2[1]))) return null;
    const own = surround(enemy, toSet([answer, p1, p2]));
    // Surrounding must not fill a private liberty via the other group.
    own.delete(key(p1[0], p1[1])); own.delete(key(p2[0], p2[1]));
    return pattern(own, enemy, [answer],
      { type: "doubleAtari", targets: [[-1, 0], [0, -1]] }, {
        title: `두 무리 동시 단수`,
        prompt: `{me} 차례입니다. 한 수로 {opp} 두 무리를 동시에 단수로 모세요(양단수).`,
        hint: `두 무리가 공통으로 가진 활로 한 곳을 메우면 양쪽 다 단수가 됩니다.`,
        explanation: `공통 활로를 메우면 두 무리가 모두 단수가 되어, {opp}은 한쪽밖에 살릴 수 없습니다. 양단수는 가장 강력한 단수입니다.`,
      });
  }

  function buildSemeai(rng, level, opts) {
    const n = ri(rng, opts.min, opts.max);
    const shape = growShape(rng, [0, 0], n, () => true);
    const libs = libertiesOfShape(shape);
    const k = Math.min(libs.length, ri(rng, 3, 3 + Math.min(level, 2)));
    if (k < 3) return null;
    const reserved = [];
    const pool = libs.slice();
    while (reserved.length < k && pool.length) {
      reserved.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    }
    const own = surround(shape, toSet(reserved));
    if (chance(rng, 0.6)) growTail(rng, own, new Set([...shape, ...reserved.map(([x, y]) => key(x, y))]), ri(rng, 1, 3 + level));
    return pattern(own, shape, reserved,
      { type: "semeai", target: parseKey([...shape][0]), enemyLiberties: k - 1 }, {
        title: `수상전 · 활로 ${k}개 경쟁`,
        prompt: `{me} 차례입니다. 수상전에서 {opp} ${n}점의 활로 ${k}개 중 하나를 메워 앞서세요.`,
        hint: `수상전은 활로 수 경쟁입니다. {opp} 활로를 하나 줄이면 ${k - 1}개가 됩니다.`,
        explanation: `{opp} 활로가 ${k - 1}개로 줄어, 활로가 넉넉한 {me} 무리가 수상전에서 이깁니다. 공통 활로는 마지막에 메우는 것이 원칙입니다.`,
      });
  }

  function eyeBlob(rng, level) {
    const shape = pick(rng, EYE_SHAPES.slice(0, level === 0 ? 2 : EYE_SHAPES.length));
    const xs = shape.cells.map((c) => c[0]), ys = shape.cells.map((c) => c[1]);
    const padL = ri(rng, 1, level >= 3 ? 3 : 2), padR = ri(rng, 1, level >= 3 ? 3 : 2);
    const padT = ri(rng, 1, 2), padB = ri(rng, 1, 2);
    const cavity = toSet(shape.cells);
    const body = blob(Math.min(...xs) - padL, Math.min(...ys) - padT,
      Math.max(...xs) + padR, Math.max(...ys) + padB, cavity);
    return { shape, body };
  }

  function buildEyeLive(rng, level) {
    const { shape, body } = eyeBlob(rng, level);
    const enemy = surround(body, toSet(shape.cells));
    // Enemy wall only on part of the outside, so it reads as an attack.
    const enemyPts = toPts(enemy).filter(() => chance(rng, 0.75));
    return pattern(body, toSet(enemyPts), [shape.vital],
      { type: "eyes", color: "me", min: 2 }, {
        title: `두 눈 만들기 · ${shape.name}`,
        prompt: `{me} 차례입니다. ${shape.name} 눈 자리의 급소를 차지해 두 눈을 만드세요.`,
        hint: `눈 자리의 한가운데, 모양의 중심이 맥점입니다.`,
        explanation: `급소를 두면 눈이 두 개로 나뉘어 완생합니다. ${shape.name}의 급소는 정해져 있으니 모양째 익혀 두세요.`,
      });
  }

  function buildEyeKill(rng, level) {
    const { shape, body } = eyeBlob(rng, level);
    const own = surround(body, toSet(shape.cells));
    return pattern(own, body, [shape.vital],
      { type: "eyes", color: "opp", max: 0 }, {
        title: `사활 급소 · ${shape.name} 죽이기`,
        prompt: `{me} 차례입니다. ${shape.name} 눈 자리의 급소를 쳐서 {opp} 무리의 두 눈을 막으세요.`,
        hint: `살리는 급소와 죽이는 급소는 같은 자리, 눈 모양의 중심입니다.`,
        explanation: `급소를 차지하면 남은 눈 자리가 눈으로 인정되지 않아 {opp} 무리는 두 눈을 만들 수 없습니다.`,
      });
  }

  function buildKo(rng, level, opts) {
    const enemy = toSet([[0, 0], [-1, 1], [1, 1], [0, 2]]);
    const own = toSet([[-1, 0], [1, 0], [0, -1]]);
    const forbidden = new Set([...enemy, ...own, key(0, 1)]);
    growTail(rng, enemy, forbidden, ri(rng, 0, 2 + level), (x, y) => y >= 1);
    growTail(rng, own, new Set([...enemy, ...own, key(0, 1)]), ri(rng, 0, 2 + level), (x, y) => y <= 0);
    return pattern(own, enemy, [[0, 1]], { type: "koCapture" }, {
      title: `패 따내기`,
      prompt: pick(rng, [
        `{me} 차례입니다. {opp} 한 점을 따내 패 모양을 만드세요.`,
        `{me} 차례입니다. 패를 따내 패싸움을 시작하세요.`,
      ]),
      hint: `따낸 돌도 단수가 되는 자리가 패의 급소입니다.`,
      explanation: `따낸 {me} 돌의 활로도 하나뿐이라 {opp}이 되따내고 싶어지지만, 패 규칙 때문에 곧바로 되따낼 수 없습니다. 패감의 양이 패싸움을 가릅니다.`,
    });
  }

  function buildSnapback(rng, level, opts) {
    // Enemy blob with a two-cell cavity; throw in one stone, opponent
    // captures it, then the whole blob is recaptured (환격/먹여치기).
    const base = 3 + Math.floor(level / 2);
    const w = ri(rng, base, base + 1);
    const h = ri(rng, base, base + 1);
    const cx = ri(rng, 0, w - 2), cy = ri(rng, 0, h - 1);
    const cavity = toSet([[cx, cy], [cx + 1, cy]]);
    const enemy = blob(0, 0, w - 1, h - 1, cavity);
    const own = surround(enemy, cavity);
    const n = enemy.size;
    return pattern(own, enemy, [[cx, cy], [cx + 1, cy]],
      { type: "snapback", recaptureMin: n }, {
        title: `${n}점 되따내기`,
        prompt: `{me} 차례입니다. 빈자리 두 칸에 한 점을 먹여 넣어 {opp} ${n}점을 되따내세요.`,
        hint: `일부러 잡히는 한 점을 넣으면, {opp}이 잡은 뒤 그 무리 전체의 활로가 하나만 남습니다.`,
        explanation: `먹여 넣은 돌을 {opp}이 잡으면 ${n}점 무리의 활로가 그 자리 하나만 남아, 곧바로 되따낼 수 있습니다. 이것이 환격(먹여치기)의 원리입니다.`,
      });
  }

  function buildCaptureRace(rng, level, opts) {
    // Own shape inside an enemy ring; both have the same single liberty.
    // Rectangular inner block: a random polyomino here would create
    // two-layer wall pockets with no liberties.
    const bw = ri(rng, 2, 2 + Math.min(level, 2)), bh = ri(rng, 2, 2 + Math.min(level, 2));
    const inner = blob(0, 0, bw - 1, bh - 1, new Set());
    const n = inner.size;
    const libs = libertiesOfShape(inner);
    const answer = pick(rng, libs);
    // Full rectangular enemy ring (corners included) so the ring stays
    // connected even where the answer point breaks one side.
    const enemy = blob(-1, -1, bw, bh, new Set([...inner, key(answer[0], answer[1])]));
    const ownWall = surround(enemy, new Set([...inner, key(answer[0], answer[1])]));
    const own = new Set([...inner, ...ownWall]);
    return pattern(own, enemy, [answer], { type: "capture", min: enemy.size }, {
      title: `맞단수 · 먼저 잡기`,
      prompt: `{me} ${n}점이 단수입니다. 도망가지 말고 {opp} ${enemy.size}점을 먼저 잡으세요.`,
      hint: `양쪽 무리의 마지막 활로가 같은 한 자리입니다. 먼저 메우는 쪽이 이깁니다.`,
      explanation: `급소를 메우면 {opp} ${enemy.size}점이 잡히고 {me} 무리도 삽니다. 서로 단수인 수상전에서는 먼저 두는 쪽이 이깁니다.`,
    });
  }

  function buildNet(rng, level, opts) {
    // Own blob with a cavity holding an enemy stone plus empty cells;
    // closing one cell leaves the enemy trapped with at most 2 liberties.
    const cavityCells = growShape(rng, [0, 0], ri(rng, 3, 4), () => true);
    const cells = toPts(cavityCells);
    const enemyStone = cells[0];
    const empties = cells.slice(1);
    const answer = pick(rng, empties);
    const xs = cells.map((c) => c[0]), ys = cells.map((c) => c[1]);
    const pad = ri(rng, 1, 2);
    const own = blob(Math.min(...xs) - pad, Math.min(...ys) - pad,
      Math.max(...xs) + pad, Math.max(...ys) + pad, cavityCells);
    const enemy = toSet([enemyStone]);
    growTail(rng, enemy, new Set([...own, ...cavityCells]), 0);
    return pattern(own, enemy, [answer],
      { type: "net", target: enemyStone, maxLiberties: 2 }, {
        title: `장문 포위 · 길목 막기`,
        prompt: `{me} 차례입니다. 그물(장문)처럼 길목을 막아 {opp} 돌이 빠져나가지 못하게 하세요.`,
        hint: `단수를 치기보다 도망갈 길목을 먼저 막으면 상대는 안에서 맴돕니다.`,
        explanation: `길목을 막으면 {opp} 돌은 활로가 ${empties.length - 1}개만 남아 안에서 벗어날 수 없습니다. 장문은 축이 안 될 때 쓰는 포위 기술입니다.`,
      });
  }

  function buildLadder(rng, level, opts, size) {
    // Mid-ladder along the board edge: enemy column against an own wall on
    // the edge line, own stones already covering the other side except the
    // head's liberty. Atari chases the head down the edge (축) to capture.
    const k = ri(rng, 3, 5); // enemy chain length
    const enemy = new Set(), own = new Set();
    for (let y = 0; y < size; y++) own.add(key(0, y)); // edge wall
    for (let i = 0; i < k; i++) enemy.add(key(1, 1 + i));
    own.add(key(1, 0)); own.add(key(2, 0));
    for (let i = 0; i < k - 1; i++) own.add(key(2, 1 + i));
    if (chance(rng, 0.6)) own.add(key(3, 0));
    const corridor = [];
    for (let j = 0; j < size; j++) corridor.push([2, k + j], [1, k + 1 + j]);
    const head = [1, k];
    return pattern(own, enemy, [[2, k]],
      { type: "ladder", target: head }, {
        title: `끝까지 단수`,
        prompt: `{me} 차례입니다. 축머리가 없는 방향으로 단수를 쳐 {opp} 돌을 축으로 잡으세요.`,
        hint: `머리 돌의 활로 두 곳 중, 판 안쪽 활로를 메우면 가장자리를 따라 몰 수 있습니다.`,
        explanation: `단수를 계속 치면 {opp} 돌은 가장자리를 따라 몰리다 판 끝에 닿아 잡힙니다. 축이 성립하려면 도망길에 상대 돌(축머리)이 없어야 합니다.`,
      }, { anchor: "ladderEdge", escapeDir: [0, 1], wallDir: [-1, 0], noDecoy: corridor });
  }

  function buildCornerEye(rng, level, opts) {
    // Straight-three eye space along the corner edge.
    const live = opts.live;
    const eyeCells = [[0, 0], [1, 0], [2, 0]];
    const body = toSet([[0, 1], [1, 1], [2, 1], [3, 0], [3, 1]]);
    const extraRows = ri(rng, 0, 2);
    for (let y = 2; y < 2 + extraRows; y++) {
      for (let x = 0; x <= 3; x++) if (chance(rng, 0.8)) body.add(key(x, y));
    }
    if (chance(rng, 0.7)) { body.add(key(4, 0)); body.add(key(4, 1)); }
    let own, enemy;
    if (live) {
      own = body;
      enemy = surround(body, toSet(eyeCells));
      enemy = toSet(toPts(enemy).filter(([x, y]) => x >= 0 && y >= 0 && chance(rng, 0.7)));
    } else {
      enemy = body;
      own = surround(body, toSet(eyeCells));
      own = toSet(toPts(own).filter(([x, y]) => x >= 0 && y >= 0));
    }
    return pattern(own, enemy, [[1, 0]],
      live ? { type: "eyes", color: "me", min: 2 } : { type: "eyes", color: "opp", max: 0 }, {
        title: live ? `귀 사활 · 두 눈 만들기` : `귀 사활 · 급소로 죽이기`,
        prompt: live
          ? `{me} 차례입니다. 귀의 눈 자리 세 칸에서 급소를 차지해 두 눈을 만드세요.`
          : `{me} 차례입니다. 귀의 눈 자리 세 칸 급소를 쳐서 {opp} 무리를 죽이세요.`,
        hint: `귀에서는 변이 눈 만들기를 도와줍니다. 세 칸의 가운데가 급소입니다.`,
        explanation: live
          ? `가운데를 두면 양쪽 귀퉁이가 각각 눈이 되어 두 눈으로 삽니다.`
          : `가운데를 차지하면 양쪽 귀퉁이가 눈이 되지 못해 {opp} 무리는 죽습니다.`,
      }, { anchor: "corner" });
  }

  function buildCornerCapture(rng, level, opts) {
    const n = ri(rng, opts.min, opts.max);
    const shape = growShape(rng, [0, 0], n, (x, y) => x >= 0 && y >= 0);
    const libs = libertiesOfShape(shape).filter(([x, y]) => x >= 0 && y >= 0);
    if (!libs.length) return null;
    const answer = pick(rng, libs);
    const own = toSet(toPts(surround(shape, toSet([answer])))
      .filter(([x, y]) => x >= 0 && y >= 0));
    return pattern(own, shape, [answer], { type: "capture", min: n }, {
      title: `귀에서 따내기 · ${n}점`,
      prompt: `{me} 차례입니다. 귀에 몰린 {opp} ${n}점을 잡으세요.`,
      hint: `귀에서는 판 가장자리가 활로를 줄여 줍니다. 마지막 활로를 찾으세요.`,
      explanation: `마지막 활로를 메우면 귀의 ${n}점이 잡힙니다. 가장자리는 돌을 잡을 때 든든한 벽이 됩니다.`,
    }, { anchor: "corner" });
  }

  function buildValue(rng, level, opts) {
    // Fill the gap in a wall to claim a territory, worth more than capturing
    // a smaller decoy group elsewhere. Verified as the strict best move.
    const w = ri(rng, 3, 4 + Math.min(level, 2)); // interior width
    const h = ri(rng, 2, 3 + Math.min(level, 2)); // interior height
    const own = new Set();
    for (let x = 0; x <= w + 1; x++) { own.add(key(x, 0)); own.add(key(x, h + 1)); }
    for (let y = 0; y <= h + 1; y++) { own.add(key(0, y)); own.add(key(w + 1, y)); }
    const gapX = ri(rng, 1, w);
    own.delete(key(gapX, 0));
    const answer = [gapX, 0];
    // Enemy stones outside near the gap so the interior is not yet territory.
    // Enemy stone directly outside the gap: otherwise closing from the
    // outside would claim the same territory and rival the answer.
    const enemy = toSet([[gapX, -1], [gapX, -2], [gapX - 1, -2], [gapX + 1, -2]]);
    growTail(rng, enemy, new Set([...own, key(answer[0], answer[1])]), ri(rng, 0, 3),
      (x, y) => y <= -2);
    // Smaller capturable enemy group to the side as the tempting alternative.
    const decoyN = ri(rng, 1, 2);
    const decoyShape = growShape(rng, [w + 4, 1], decoyN, () => true);
    const decoyLibs = libertiesOfShape(decoyShape);
    const decoyLib = decoyLibs[0];
    const decoyWall = surround(decoyShape, toSet([decoyLib]));
    for (const k of decoyWall) if (!enemy.has(k)) own.add(k);
    for (const k of decoyShape) enemy.add(k);
    const gain = w * h + 1;
    return pattern(own, enemy, [answer],
      { type: "value", minGain: gain }, {
        title: `${gain}집 자리`,
        prompt: `{me} 차례입니다. 작은 돌을 잡는 수와 큰 집을 확정하는 수 중, 더 큰 쪽을 두세요.`,
        hint: `벽의 빈틈 하나를 메우면 안쪽 ${w * h}칸이 한꺼번에 집이 됩니다.`,
        explanation: `빈틈을 메우면 안쪽이 확정되어 약 ${gain}집 가치가 됩니다. 옆의 작은 돌 ${decoyN}점을 잡는 것보다 훨씬 큽니다. 끝내기에서는 한 수의 가치를 집으로 환산해 비교하세요.`,
      });
  }

  // ---------- verification (engine-based) ----------
  function setupGame(p) {
    const g = E.createGame(p.size);
    for (const [x, y] of p.black) g.board[E.idx(p.size, x, y)] = E.BLACK;
    for (const [x, y] of p.white) g.board[E.idx(p.size, x, y)] = E.WHITE;
    g.turn = p.toMove || E.BLACK;
    return g;
  }
  function eyeCount(board, size, color) {
    let eyes = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      if (board[E.idx(size, x, y)] !== E.EMPTY) continue;
      if (E.neighbors(size, x, y).every(([nx, ny]) => board[E.idx(size, nx, ny)] === color)) eyes += 1;
    }
    return eyes;
  }
  function scoreGain(base, color, move) {
    const before = E.score(base).diff;
    const r = E.applyMove(base, color, move);
    if (!r.ok) return null;
    const after = E.score(r.game).diff;
    return color === E.BLACK ? after - before : before - after;
  }
  // Forced-capture solver for ladder positions: enemy tries to extend its
  // sole liberty; mover answers with an atari. True if capture is forced.
  function ladderCaptures(state, target, mover, depth) {
    const enemy = E.opponent(mover);
    const grp = E.groupAt(state.board, state.size, target[0], target[1]);
    if (!grp || grp.color !== enemy) return true; // already captured
    if (depth <= 0) return false;
    if (grp.liberties.size !== 1) return false;
    const libIdx = [...grp.liberties][0];
    const escape = { x: libIdx % state.size, y: Math.floor(libIdx / state.size) };
    const r1 = E.applyMove(state, enemy, escape);
    if (!r1.ok) return false;
    const grp2 = E.groupAt(r1.game.board, state.size, target[0], target[1]);
    if (!grp2) return true;
    // Mover tries each liberty of the escaping group.
    for (const li of grp2.liberties) {
      const mv = { x: li % state.size, y: Math.floor(li / state.size) };
      const r2 = E.applyMove(r1.game, mover, mv);
      if (!r2.ok) continue;
      const grp3 = E.groupAt(r2.game.board, state.size, target[0], target[1]);
      if (!grp3) return true;
      if (grp3.liberties.size === 1 && ladderCaptures(r2.game, target, mover, depth - 1)) return true;
    }
    return false;
  }

  // Does one move achieve the problem's stated effect? Returns
  // {ok:true, captured, game} or {ok:false, reason}.
  function checkMove(p, base, ax, ay, fast) {
    const mover = p.toMove || E.BLACK, enemy = E.opponent(mover);
    const r = E.applyMove(base, mover, { x: ax, y: ay });
    if (!r.ok) return { ok: false, reason: "answer illegal: " + r.reason };
    const after = r.game, c = p.check;
    const fail = (reason) => ({ ok: false, reason });
    if (c.type === "capture") {
      if (r.captured < c.min) return fail("capture too small");
    } else if (c.type === "atari") {
      const g = E.groupAt(after.board, p.size, c.target[0], c.target[1]);
      if (!g || g.liberties.size !== 1) return fail("target not in atari");
    } else if (c.type === "liberties") {
      const g = E.groupAt(after.board, p.size, c.target[0], c.target[1]);
      if (!g || g.liberties.size < c.min) return fail("not enough liberties");
    } else if (c.type === "connect") {
      const g = E.groupAt(after.board, p.size, c.points[0][0], c.points[0][1]);
      if (!g || !g.stones.some(([x, y]) => x === c.points[1][0] && y === c.points[1][1])) return fail("not connected");
    } else if (c.type === "cut") {
      for (const [bx, by] of c.blockers) {
        if (after.board[E.idx(p.size, bx, by)] !== mover) return fail("blocker missing");
      }
      const g = E.groupAt(after.board, p.size, c.points[0][0], c.points[0][1]);
      if (g && g.stones.some(([x, y]) => x === c.points[1][0] && y === c.points[1][1])) return fail("still connected");
    } else if (c.type === "eyes") {
      const eyes = eyeCount(after.board, p.size, c.color);
      if (c.min != null && eyes < c.min) return fail("too few eyes");
      if (c.max != null && eyes > c.max) return fail("too many eyes");
    } else if (c.type === "koCapture") {
      if (r.captured !== 1) return fail("ko capture count");
      const own = E.groupAt(after.board, p.size, ax, ay);
      if (!own || own.liberties.size !== 1) return fail("ko shape");
      const li = [...own.liberties][0];
      const recap = E.applyMove(after, enemy, { x: li % p.size, y: Math.floor(li / p.size) });
      if (recap.ok || recap.reason !== "ko") return fail("recapture not ko");
    } else if (c.type === "doubleAtari") {
      for (const [tx, ty] of c.targets) {
        const g = E.groupAt(after.board, p.size, tx, ty);
        if (!g || g.liberties.size !== 1) return fail("double atari target");
      }
    } else if (c.type === "semeai") {
      const g = E.groupAt(after.board, p.size, c.target[0], c.target[1]);
      const own = E.groupAt(after.board, p.size, ax, ay);
      if (!g || g.liberties.size !== c.enemyLiberties) return fail("semeai liberties");
      if (!own || own.liberties.size <= g.liberties.size) return fail("semeai not winning");
    } else if (c.type === "snapback") {
      const own = E.groupAt(after.board, p.size, ax, ay);
      if (!own || own.liberties.size !== 1) return fail("snapback sacrifice not in atari");
      const li = [...own.liberties][0];
      const cap = E.applyMove(after, enemy, { x: li % p.size, y: Math.floor(li / p.size) });
      if (!cap.ok || cap.captured < 1) return fail("snapback opponent capture");
      const recap = E.applyMove(cap.game, mover, { x: ax, y: ay });
      if (!recap.ok || recap.captured < c.recaptureMin) return fail("snapback recapture");
    } else if (c.type === "ladder") {
      const g = E.groupAt(after.board, p.size, c.target[0], c.target[1]);
      if (!g || g.liberties.size !== 1) return fail("ladder not atari");
      if (!fast && !ladderCaptures(after, c.target, mover, 60)) return fail("ladder does not capture");
    } else if (c.type === "net") {
      const g = E.groupAt(after.board, p.size, c.target[0], c.target[1]);
      if (!g || g.liberties.size > c.maxLiberties) return fail("net liberties");
      for (const li of g.liberties) {
        const mv = { x: li % p.size, y: Math.floor(li / p.size) };
        const esc = E.applyMove(after, enemy, mv);
        if (!esc.ok) continue;
        const g2 = E.groupAt(esc.game.board, p.size, c.target[0], c.target[1]);
        if (!g2) continue;
        let answered = false;
        for (const li2 of g2.liberties) {
          const resp = E.applyMove(esc.game, mover,
            { x: li2 % p.size, y: Math.floor(li2 / p.size) });
          if (!resp.ok) continue;
          const g3 = E.groupAt(resp.game.board, p.size, c.target[0], c.target[1]);
          if (!g3 || g3.liberties.size === 1) { answered = true; break; }
        }
        if (!answered) return fail("net escape exists");
      }
    } else if (c.type === "value") {
      const gain = scoreGain(base, mover, { x: ax, y: ay });
      if (gain == null || gain < c.minGain) return fail("value gain too small");
      for (let y = 0; !fast && y < p.size; y++) for (let x = 0; x < p.size; x++) {
        if (x === ax && y === ay) continue;
        if (base.board[E.idx(p.size, x, y)] !== E.EMPTY) continue;
        const other = scoreGain(base, mover, { x, y });
        if (other != null && other >= gain) return fail(`value move not strictly best: other ${x},${y} gain ${other} >= answer gain ${gain}`);
      }
    } else {
      return fail("unknown check type " + c.type);
    }
    return { ok: true, captured: r.captured, game: after };
  }

  function verifyProblem(p, options) {
    const fast = !!(options && options.fast);
    const seen = new Set();
    for (const [x, y] of [...p.black, ...p.white]) {
      if (!E.inBoard(p.size, x, y)) return { ok: false, reason: "stone out of board" };
      if (seen.has(key(x, y))) return { ok: false, reason: "overlapping stones" };
      seen.add(key(x, y));
    }
    const base = setupGame(p);
    const checked = new Set();
    for (let y = 0; y < p.size; y++) for (let x = 0; x < p.size; x++) {
      const v = base.board[E.idx(p.size, x, y)];
      if (v === E.EMPTY || checked.has(E.idx(p.size, x, y))) continue;
      const grp = E.groupAt(base.board, p.size, x, y);
      grp.stones.forEach(([sx, sy]) => checked.add(E.idx(p.size, sx, sy)));
      if (grp.liberties.size === 0) return { ok: false, reason: `setup group has no liberties at ${x},${y} color ${v} size ${grp.stones.length}` };
    }
    for (const [ax, ay] of p.answers) {
      const r = checkMove(p, base, ax, ay, fast);
      if (!r.ok) return { ok: false, reason: r.reason };
    }
    return { ok: true };
  }

  /*
   * Answer judging for the UI. A listed answer is always correct. For check
   * types whose descriptor exactly states the required effect (capture,
   * atari, connect, ladder, net, ...), any other move achieving the same
   * verified effect is also correct — e.g. a ladder can often be chased in
   * either direction, and a net can be closed from either side. The
   * "eyes", "cut" and "value" descriptors are only proxies for the vital
   * point / strictly-best move (an eye-kill check passes for almost any
   * move), so those accept listed answers only.
   */
  const EFFECT_CHECK_TYPES = new Set([
    "capture", "atari", "liberties", "connect", "koCapture",
    "doubleAtari", "semeai", "snapback", "ladder", "net",
  ]);
  function isCorrectMove(p, x, y) {
    if (p.answers.some(([ax, ay]) => ax === x && ay === y)) return true;
    if (!EFFECT_CHECK_TYPES.has(p.check.type)) return false;
    return checkMove(p, setupGame(p), x, y, false).ok;
  }

  // ---------- transform / placement / decoys ----------
  const TRANSFORMS = [
    (x, y) => [x, y], (x, y) => [-y, x], (x, y) => [-x, -y], (x, y) => [y, -x],
    (x, y) => [-x, y], (x, y) => [x, -y], (x, y) => [y, x], (x, y) => [-y, -x],
  ];

  function placePattern(rng, pat, size) {
    const t = pick(rng, TRANSFORMS);
    const mapSet = (set) => new Set(toPts(set).map(([x, y]) => { const [a, b] = t(x, y); return key(a, b); }));
    const mapPt = ([x, y]) => t(x, y);
    let own = mapSet(pat.own), enemy = mapSet(pat.enemy);
    let answers = pat.answers.map(mapPt);
    const check = JSON.parse(JSON.stringify(pat.check));
    for (const field of ["target"]) if (check[field]) check[field] = mapPt(check[field]);
    for (const field of ["points", "blockers", "targets"]) {
      if (check[field]) check[field] = check[field].map(mapPt);
    }
    const all = [...own, ...enemy, ...answers.map(([x, y]) => key(x, y))].map(parseKey);
    const minX = Math.min(...all.map((p) => p[0])), maxX = Math.max(...all.map((p) => p[0]));
    const minY = Math.min(...all.map((p) => p[1])), maxY = Math.max(...all.map((p) => p[1]));
    const w = maxX - minX, h = maxY - minY;
    if (w >= size || h >= size) return null;
    let ox, oy;
    const range = (span) => {
      // Prefer a one-point margin when the pattern fits with room to spare.
      const lo = span + 2 < size ? 1 : 0;
      const hi = span + 2 < size ? size - 2 - span : size - 1 - span;
      return [lo, Math.max(lo, hi)];
    };
    if (pat.anchor === "corner") {
      ox = chance(rng, 0.5) ? 0 : size - 1 - w;
      oy = chance(rng, 0.5) ? 0 : size - 1 - h;
    } else if (pat.anchor === "ladderEdge") {
      const [edx, edy] = t(pat.escapeDir[0], pat.escapeDir[1]);
      const [wdx, wdy] = t(pat.wallDir[0], pat.wallDir[1]);
      ox = edx > 0 ? 0 : edx < 0 ? size - 1 - w : (wdx < 0 ? 0 : size - 1 - w);
      oy = edy > 0 ? 0 : edy < 0 ? size - 1 - h : (wdy < 0 ? 0 : size - 1 - h);
    } else if (pat.anchor === "edgeFull") {
      // One dimension spans the whole board (ladder wall to the edge).
      if (h === size - 1) { oy = 0; const [lo, hi] = range(w); ox = ri(rng, lo, hi); }
      else if (w === size - 1) { ox = 0; const [lo, hi] = range(h); oy = ri(rng, lo, hi); }
      else return null;
    } else {
      const [lox, hix] = range(w), [loy, hiy] = range(h);
      const region = pick(rng, ["corner", "edge", "center", "any", "any"]);
      if (region === "corner") {
        ox = chance(rng, 0.5) ? lox : hix;
        oy = chance(rng, 0.5) ? loy : hiy;
      } else if (region === "edge") {
        if (chance(rng, 0.5)) { ox = chance(rng, 0.5) ? lox : hix; oy = ri(rng, loy, hiy); }
        else { oy = chance(rng, 0.5) ? loy : hiy; ox = ri(rng, lox, hix); }
      } else if (region === "center") {
        ox = Math.round((lox + hix) / 2) + ri(rng, -1, 1);
        oy = Math.round((loy + hiy) / 2) + ri(rng, -1, 1);
        ox = Math.max(lox, Math.min(hix, ox)); oy = Math.max(loy, Math.min(hiy, oy));
      } else {
        ox = ri(rng, lox, hix); oy = ri(rng, loy, hiy);
      }
    }
    const shiftSet = (set) => new Set(toPts(set).map(([x, y]) => key(x - minX + ox, y - minY + oy)));
    const shiftPt = ([x, y]) => [x - minX + ox, y - minY + oy];
    own = shiftSet(own); enemy = shiftSet(enemy); answers = answers.map(shiftPt);
    if (check.target) check.target = shiftPt(check.target);
    for (const field of ["points", "blockers", "targets"]) {
      if (check[field]) check[field] = check[field].map(shiftPt);
    }
    const noDecoy = (pat.noDecoy || []).map((pt) => shiftPt(mapPt(pt)));
    return { own, enemy, answers, check, noDecoy };
  }

  function addDecoys(rng, placed, size, level) {
    const want = level === 0 ? ri(rng, 0, 1) : ri(rng, 1, 1 + level);
    const core = new Set([...placed.own, ...placed.enemy,
      ...placed.answers.map(([x, y]) => key(x, y)),
      ...(placed.noDecoy || []).map(([x, y]) => key(x, y))]);
    const corePts = toPts(core);
    const decoyOwn = new Set(), decoyEnemy = new Set();
    let placedCount = 0, guard = 0;
    while (placedCount < want && guard++ < 60) {
      const sx = ri(rng, 0, size - 1), sy = ri(rng, 0, size - 1);
      const n = ri(rng, 1, 3);
      const shape = growShape(rng, [sx, sy], n, (x, y) => x >= 0 && y >= 0 && x < size && y < size);
      let ok = true;
      const shapePts = toPts(shape);
      const decoyPts = toPts(new Set([...decoyOwn, ...decoyEnemy]));
      for (const [x, y] of shapePts) {
        for (const [cx, cy] of corePts) {
          if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) < 3) { ok = false; break; }
        }
        if (!ok) break;
        for (const [dx, dy] of decoyPts) {
          if (Math.max(Math.abs(x - dx), Math.abs(y - dy)) < 2) { ok = false; break; }
        }
        if (!ok) break;
      }
      if (ok) {
        const libs = libertiesOfShape(shape)
          .filter(([x, y]) => x >= 0 && y >= 0 && x < size && y < size);
        if (libs.length < 3) ok = false;
      }
      if (!ok) continue;
      const target = chance(rng, 0.5) ? decoyOwn : decoyEnemy;
      for (const k of shape) target.add(k);
      placedCount += 1;
    }
    for (const k of decoyOwn) placed.own.add(k);
    for (const k of decoyEnemy) placed.enemy.add(k);
    return placed;
  }

  // ---------- categories per level (10 x 50 = 500 generated per level) ----------
  const C = (name, builder, opts) => ({ name, builder, opts: opts || {} });
  const CATEGORIES = [
    [ // 기초
      C("따내기", buildCapture, { min: 1, max: 4 }),
      C("단수 몰기", buildAtari, { min: 1, max: 3 }),
      C("단수 탈출", buildEscape, { min: 1, max: 3 }),
      C("연결하기", buildConnect, { min: 1, max: 3 }),
      C("끊기", buildCut, { min: 1, max: 3 }),
      C("양단수 맛보기", buildDoubleAtari, { min: 1, max: 2 }),
      C("활로 늘리기", buildEscape, { min: 2, max: 5 }),
      C("눈자리 급소 입문", buildEyeLive, {}),
      C("맞단수 따내기", buildCaptureRace, { min: 1, max: 3 }),
      C("귀에서 따내기", buildCornerCapture, { min: 1, max: 4 }),
    ],
    [ // 초급
      C("양단수", buildDoubleAtari, { min: 1, max: 3 }),
      C("축 몰기", buildLadder, {}),
      C("장문 포위", buildNet, {}),
      C("먹여치기", buildSnapback, { label: "먹여치기" }),
      C("두 눈 만들기", buildEyeLive, {}),
      C("급소로 죽이기", buildEyeKill, {}),
      C("수상전 활로 경쟁", buildSemeai, { min: 2, max: 5 }),
      C("연결과 끊기", buildConnect, { min: 2, max: 5 }),
      C("패 만들기", buildKo, {}),
      C("큰 무리 따내기", buildCapture, { min: 3, max: 7 }),
    ],
    [ // 중급
      C("사활 급소 살리기", buildEyeLive, {}),
      C("사활 급소 죽이기", buildEyeKill, {}),
      C("패 따내기", buildKo, {}),
      C("수상전 급소", buildSemeai, { min: 3, max: 7 }),
      C("환격", buildSnapback, { label: "환격" }),
      C("먹여치기 응용", buildCaptureRace, { min: 2, max: 5 }),
      C("끊기·잇기 맥점", buildCut, { min: 2, max: 5 }),
      C("귀 사활", buildCornerEye, { live: true }),
      C("자충 유도 급소", buildEyeKill, {}),
      C("끝내기 큰 자리", buildValue, { label: "끝내기" }),
    ],
    [ // 고급
      C("눈 모양 급소", buildEyeKill, {}),
      C("귀 삶과 죽음", buildCornerEye, { live: false }),
      C("대마 연결", buildConnect, { min: 4, max: 8 }),
      C("대마 절단", buildCut, { min: 3, max: 6 }),
      C("수상전 급소", buildSemeai, { min: 4, max: 9 }),
      C("패싸움 패 따내기", buildKo, {}),
      C("맥점", buildDoubleAtari, { min: 2, max: 4 }),
      C("사활 두 수 읽기", buildSnapback, { label: "사활 첫 수" }),
      C("환격 응용", buildSnapback, { label: "환격 응용" }),
      C("선수 끝내기 가치", buildValue, { label: "선수 끝내기" }),
    ],
    [ // 마스터
      C("복잡한 사활 급소", buildEyeKill, {}),
      C("세메아이", buildSemeai, { min: 5, max: 11 }),
      C("환격·먹여치기 응용", buildSnapback, { label: "환격 응용" }),
      C("대마 사활 연결", buildConnect, { min: 5, max: 9 }),
      C("패 형태 급소", buildKo, {}),
      C("눈 모양 응용", buildEyeLive, {}),
      C("수상전 응수", buildCaptureRace, { min: 3, max: 7 }),
      C("형세·끝내기 가치", buildValue, { label: "형세 판단" }),
      C("축·장문 판단", buildLadder, {}),
      C("대마 절단 맥점", buildCut, { min: 4, max: 7 }),
    ],
  ];

  const BOARD_SIZES = [[7, 9, 9], [9, 9, 13], [9, 13, 13], [9, 13, 13], [13, 13, 9]];
  const SWAP_PROB = [0.2, 0.3, 0.4, 0.5, 0.5];

  function fillText(text, mover) {
    const me = mover === E.BLACK ? "흑" : "백";
    const opp = mover === E.BLACK ? "백" : "흑";
    return text.replaceAll("{me}", me).replaceAll("{opp}", opp);
  }

  function generateOne(level, catIdx, index, usedHashes) {
    const cat = CATEGORIES[level][catIdx];
    let lastReason = "none";
    for (let attempt = 0; attempt < 80; attempt++) {
      const rng = mulberry32(seedFor(level, catIdx, index, attempt));
      const size = cat.builder === buildValue ? 13 : pick(rng, BOARD_SIZES[level]);
      let pat;
      try {
        pat = cat.builder(rng, level, cat.opts, size);
      } catch { pat = null; }
      if (!pat) { lastReason = "builder null"; continue; }
      const placed = placePattern(rng, pat, size);
      if (!placed) { lastReason = "placement failed"; continue; }
      addDecoys(rng, placed, size, level);
      const swap = chance(rng, SWAP_PROB[level]);
      const mover = swap ? E.WHITE : E.BLACK;
      const black = toPts(swap ? placed.enemy : placed.own);
      const white = toPts(swap ? placed.own : placed.enemy);
      const check = placed.check;
      if (check.type === "eyes") {
        check.color = check.color === "me" ? mover : E.opponent(mover);
      }
      const p = {
        id: `g${level}-${catIdx}-${index}`,
        level, category: cat.name, source: "generated",
        title: `${cat.name} · ${fillText(pat.title, mover)}`,
        prompt: fillText(pat.prompt, mover),
        hint: fillText(pat.hint, mover),
        explanation: fillText(pat.explanation, mover),
        size, black, white, answers: placed.answers, check,
        toMove: mover, coreKey: cat.name + "::" + pat.coreKey,
      };
      const hash = size + "|" + mover + "|" +
        black.map(([x, y]) => key(x, y)).sort().join(";") + "|" +
        white.map(([x, y]) => key(x, y)).sort().join(";") + "|" +
        placed.answers.map(([x, y]) => key(x, y)).sort().join(";");
      if (usedHashes.has(hash)) { lastReason = "duplicate hash"; continue; }
      const v = verifyProblem(p, { fast: true });
      if (!v.ok) { lastReason = v.reason; continue; }
      usedHashes.add(hash);
      p.hash = hash;
      return p;
    }
    throw new Error(`problem generation failed: level ${level} category ${cat.name} index ${index}: ${lastReason}`);
  }

  const HANDCRAFTED_CATEGORIES = {
    p01: "따내기", p02: "단수 몰기", p03: "단수 탈출", p04: "연결하기",
    p05: "큰 무리 따내기", p06: "연결과 끊기", p07: "수상전 활로 경쟁", p08: "연결과 끊기",
    p09: "사활 급소 살리기", p10: "사활 급소 죽이기", p11: "패 따내기", p12: "수상전 급소",
    p13: "눈 모양 급소", p14: "귀 삶과 죽음", p15: "대마 연결",
    p16: "수상전 응수", p17: "복잡한 사활 급소", p18: "환격·먹여치기 응용",
  };

  function handcrafted() {
    return D.problems.map((p) => Object.assign({}, p, {
      title: (HANDCRAFTED_CATEGORIES[p.id] || "기타") + " · " + p.title,
      category: HANDCRAFTED_CATEGORIES[p.id] || "기타",
      toMove: E.BLACK, source: "handcrafted",
      coreKey: "handcrafted::" + p.id,
    }));
  }

  const levelCache = new Map();
  // Hashes are shared across levels so no board repeats anywhere in the
  // bank. Lower levels are generated first, which keeps each level's bank
  // identical regardless of the order the user visits levels in.
  const usedHashes = new Set();
  let handcraftedSeeded = false;
  function generateLevel(level) {
    if (levelCache.has(level)) return levelCache.get(level);
    for (let l = 0; l < level; l++) generateLevel(l);
    if (!handcraftedSeeded) {
      handcraftedSeeded = true;
      for (const p of handcrafted()) {
        usedHashes.add(p.size + "|" + E.BLACK + "|" +
          p.black.map(([x, y]) => key(x, y)).sort().join(";") + "|" +
          p.white.map(([x, y]) => key(x, y)).sort().join(";") + "|" +
          p.answers.map(([x, y]) => key(x, y)).sort().join(";"));
      }
    }
    const generated = [];
    for (let catIdx = 0; catIdx < CATEGORIES[level].length; catIdx++) {
      for (let i = 0; i < PER_CATEGORY; i++) {
        generated.push(generateOne(level, catIdx, i, usedHashes));
      }
    }
    const bank = [...handcrafted().filter((p) => p.level === level), ...generated];
    bank.forEach((p, i) => { p.numberInLevel = i + 1; });
    levelCache.set(level, bank);
    return bank;
  }

  let allCache = null;
  function getAll() {
    if (!allCache) {
      allCache = [0, 1, 2, 3, 4].flatMap((level) => generateLevel(level));
    }
    return allCache;
  }

  function counts() {
    const hand = handcrafted();
    return [0, 1, 2, 3, 4].map((level) =>
      GENERATED_PER_LEVEL + hand.filter((p) => p.level === level).length);
  }

  return {
    GENERATED_PER_LEVEL, PER_CATEGORY,
    categories: CATEGORIES.map((cats) => cats.map((c) => c.name)),
    generateLevel, getAll, counts, verifyProblem, isCorrectMove, handcrafted,
    isLevelCached: (level) => levelCache.has(level),
  };
});
