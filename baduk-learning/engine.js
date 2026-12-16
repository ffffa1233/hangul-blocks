/*
 * Baduk (Go) engine — no dependencies.
 * Works in the browser (window.BadukEngine) and in Node (module.exports).
 *
 * Board: flat array, 0 = empty, 1 = black, 2 = white.
 * Rules: captures, simple ko (the position from one move ago may not be
 * recreated immediately), suicide is illegal, pass, resign, and simplified
 * area scoring with komi. Dead stones are NOT removed automatically.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BadukEngine = api;
})(typeof self !== "undefined" ? self : globalThis, function () {
  "use strict";
  const EMPTY = 0, BLACK = 1, WHITE = 2;
  const opponent = (c) => (c === BLACK ? WHITE : BLACK);
  const idx = (size, x, y) => y * size + x;
  const inBoard = (size, x, y) => x >= 0 && y >= 0 && x < size && y < size;

  function neighbors(size, x, y) {
    const out = [];
    if (x > 0) out.push([x - 1, y]);
    if (x < size - 1) out.push([x + 1, y]);
    if (y > 0) out.push([x, y - 1]);
    if (y < size - 1) out.push([x, y + 1]);
    return out;
  }

  function createGame(size, komi) {
    return {
      size: size || 19,
      komi: komi == null ? 6.5 : komi,
      board: new Array((size || 19) * (size || 19)).fill(EMPTY),
      turn: BLACK,
      capturedBy: { 1: 0, 2: 0 }, // stones captured BY black / BY white
      consecutivePasses: 0,
      prevBoardKey: null, // board key before the last move (simple ko)
      lastMove: null, // {x,y,color} | {pass:true,color}
      moveNumber: 0,
      over: false,
      resignedBy: null,
      history: [], // {color, x, y, pass, captured}
    };
  }

  function cloneGame(g) {
    return {
      size: g.size, komi: g.komi, board: g.board.slice(), turn: g.turn,
      capturedBy: { 1: g.capturedBy[1], 2: g.capturedBy[2] },
      consecutivePasses: g.consecutivePasses, prevBoardKey: g.prevBoardKey,
      lastMove: g.lastMove ? { ...g.lastMove } : null,
      moveNumber: g.moveNumber, over: g.over, resignedBy: g.resignedBy,
      history: g.history.slice(),
    };
  }

  const boardKey = (board) => board.join("");

  // Flood-fill the group containing (x,y). Returns {stones:[[x,y]..], liberties:Set of idx, color}
  function groupAt(board, size, x, y) {
    const color = board[idx(size, x, y)];
    if (color === EMPTY) return null;
    const stones = [], liberties = new Set(), seen = new Set([idx(size, x, y)]);
    const stack = [[x, y]];
    while (stack.length) {
      const [cx, cy] = stack.pop();
      stones.push([cx, cy]);
      for (const [nx, ny] of neighbors(size, cx, cy)) {
        const ni = idx(size, nx, ny), v = board[ni];
        if (v === EMPTY) liberties.add(ni);
        else if (v === color && !seen.has(ni)) { seen.add(ni); stack.push([nx, ny]); }
      }
    }
    return { color, stones, liberties };
  }

  /*
   * Try to play. Does not mutate `game`.
   * move: {x, y} or {pass:true}
   * Returns {ok:true, game:newState, captured:n} or {ok:false, reason}
   * reason: 'over' | 'occupied' | 'out' | 'suicide' | 'ko' | 'turn'
   */
  function applyMove(game, color, move) {
    if (game.over) return { ok: false, reason: "over" };
    if (color !== game.turn) return { ok: false, reason: "turn" };
    const next = cloneGame(game);
    if (move && move.pass) {
      next.consecutivePasses += 1;
      next.prevBoardKey = boardKey(game.board);
      next.lastMove = { pass: true, color };
      next.moveNumber += 1;
      next.turn = opponent(color);
      next.history.push({ color, pass: true, captured: 0 });
      if (next.consecutivePasses >= 2) next.over = true;
      return { ok: true, game: next, captured: 0 };
    }
    const { x, y } = move || {};
    if (!inBoard(game.size, x, y)) return { ok: false, reason: "out" };
    if (game.board[idx(game.size, x, y)] !== EMPTY) return { ok: false, reason: "occupied" };

    const board = game.board.slice();
    board[idx(game.size, x, y)] = color;
    const enemy = opponent(color);
    let captured = 0;
    const checked = new Set();
    for (const [nx, ny] of neighbors(game.size, x, y)) {
      const ni = idx(game.size, nx, ny);
      if (board[ni] === enemy && !checked.has(ni)) {
        const grp = groupAt(board, game.size, nx, ny);
        grp.stones.forEach(([sx, sy]) => checked.add(idx(game.size, sx, sy)));
        if (grp.liberties.size === 0) {
          captured += grp.stones.length;
          grp.stones.forEach(([sx, sy]) => { board[idx(game.size, sx, sy)] = EMPTY; });
        }
      }
    }
    const own = groupAt(board, game.size, x, y);
    if (own.liberties.size === 0) return { ok: false, reason: "suicide" };
    if (game.prevBoardKey !== null && boardKey(board) === game.prevBoardKey) {
      return { ok: false, reason: "ko" };
    }
    next.board = board;
    next.capturedBy[color] += captured;
    next.consecutivePasses = 0;
    next.prevBoardKey = boardKey(game.board);
    next.lastMove = { x, y, color };
    next.moveNumber += 1;
    next.turn = enemy;
    next.history.push({ color, x, y, captured });
    return { ok: true, game: next, captured };
  }

  function resign(game, color) {
    const next = cloneGame(game);
    next.over = true;
    next.resignedBy = color;
    return next;
  }

  function legalMoves(game, color) {
    const moves = [];
    for (let y = 0; y < game.size; y++) {
      for (let x = 0; x < game.size; x++) {
        if (game.board[idx(game.size, x, y)] !== EMPTY) continue;
        const r = applyMove(game, color, { x, y });
        if (r.ok) moves.push({ x, y, captured: r.captured });
      }
    }
    return moves;
  }

  const isLegal = (game, color, x, y) => applyMove(game, color, { x, y }).ok;

  /*
   * Simplified area scoring: stones on the board + empty regions bordered
   * by a single colour. Komi goes to White. Dead stones are not removed,
   * so players should capture or agree before passing twice.
   */
  function score(game) {
    const { size, board } = game;
    let black = 0, white = 0;
    const seen = new Set();
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const v = board[idx(size, x, y)];
        if (v === BLACK) black += 1;
        else if (v === WHITE) white += 1;
        else if (!seen.has(idx(size, x, y))) {
          // flood an empty region, note bordering colours
          const region = [], borders = new Set(), stack = [[x, y]];
          seen.add(idx(size, x, y));
          while (stack.length) {
            const [cx, cy] = stack.pop();
            region.push([cx, cy]);
            for (const [nx, ny] of neighbors(size, cx, cy)) {
              const ni = idx(size, nx, ny), nv = board[ni];
              if (nv === EMPTY && !seen.has(ni)) { seen.add(ni); stack.push([nx, ny]); }
              else if (nv !== EMPTY) borders.add(nv);
            }
          }
          if (borders.size === 1) {
            if (borders.has(BLACK)) black += region.length;
            else white += region.length;
          }
        }
      }
    }
    const whiteTotal = white + game.komi;
    return {
      black, white, komi: game.komi, whiteTotal,
      diff: black - whiteTotal,
      winner: black > whiteTotal ? BLACK : whiteTotal > black ? WHITE : 0,
    };
  }

  // ---- Heuristic evaluation (from Black's perspective) -------------------
  function evaluate(game) {
    const s = score(game);
    let value = (s.black - s.whiteTotal) * 1.0;
    value += (game.capturedBy[BLACK] - game.capturedBy[WHITE]) * 0.6;
    // Groups in atari are liabilities; groups with few liberties are weak.
    const seen = new Set();
    for (let y = 0; y < game.size; y++) {
      for (let x = 0; x < game.size; x++) {
        const v = game.board[idx(game.size, x, y)];
        if (v === EMPTY || seen.has(idx(game.size, x, y))) continue;
        const grp = groupAt(game.board, game.size, x, y);
        grp.stones.forEach(([sx, sy]) => seen.add(idx(game.size, sx, sy)));
        const libs = grp.liberties.size, n = grp.stones.length;
        let term = 0;
        if (libs === 1) term = -(6 + n * 2.2);       // about to be captured
        else if (libs === 2) term = -(1.2 + n * 0.35);
        else term = Math.min(libs, 8) * 0.08;
        value += v === BLACK ? term : -term;
      }
    }
    return value;
  }

  // Quick per-move heuristic for `color`. Higher is better for the mover.
  function moveHeuristic(game, color, move, result) {
    const { size } = game;
    const enemy = opponent(color);
    const after = result.game;
    let h = 0;
    h += result.captured * 14; // capturing is usually big
    const own = groupAt(after.board, size, move.x, move.y);
    const ownLibs = own ? own.liberties.size : 0;
    if (ownLibs === 1 && result.captured === 0) h -= 9 + own.stones.length * 1.6; // self-atari
    else h += Math.min(ownLibs, 6) * 0.55;

    let adjacentOwn = 0, adjacentEnemy = 0, adjacentEmpty = 0;
    const enemyGroups = new Map(), ownGroups = new Map();
    for (const [nx, ny] of neighbors(size, move.x, move.y)) {
      const v = game.board[idx(size, nx, ny)];
      if (v === EMPTY) adjacentEmpty += 1;
      else {
        const grp = groupAt(game.board, size, nx, ny);
        const key = grp.stones.map(([sx, sy]) => idx(size, sx, sy)).sort((a, b) => a - b)[0];
        if (v === enemy) { adjacentEnemy += 1; enemyGroups.set(key, grp); }
        else { adjacentOwn += 1; ownGroups.set(key, grp); }
      }
    }
    // Putting enemy groups into atari / reducing their liberties.
    for (const grp of enemyGroups.values()) {
      if (grp.liberties.size === 2) h += 5 + grp.stones.length * 1.8; // now atari
      else if (grp.liberties.size === 3) h += 1.4 + grp.stones.length * 0.4;
    }
    // Saving own groups that were in atari.
    for (const grp of ownGroups.values()) {
      if (grp.liberties.size === 1 && result.captured === 0) h += 4 + grp.stones.length * 1.7;
      else if (grp.liberties.size === 2) h += 1.1 + grp.stones.length * 0.3;
    }
    if (ownGroups.size >= 2) h += 3.2; // connecting two groups
    if (enemyGroups.size >= 2) h += 2.4; // cutting / peeping between enemy groups

    // Filling your own eye is almost always bad; playing inside the
    // opponent's eye without capturing is usually bad too.
    if (adjacentEmpty === 0 && adjacentOwn >= 3 && result.captured === 0) h -= 16;
    if (adjacentEmpty === 0 && adjacentEnemy >= 3 && result.captured === 0) h -= 7;

    // Shape / position sense: prefer contact and useful distance from edge.
    const edgeDist = Math.min(move.x, move.y, size - 1 - move.x, size - 1 - move.y);
    const moveCount = game.moveNumber;
    if (moveCount < size) {
      // Opening: 3rd/4th line is efficient, 1st line is slow, centre is vague early.
      if (edgeDist === 2 || edgeDist === 3) h += 2.2;
      else if (edgeDist === 0) h -= 2.6;
      else if (edgeDist === 1) h -= 0.6;
      if (adjacentOwn + adjacentEnemy === 0 && edgeDist >= 2) h += 0.8;
    } else {
      if (edgeDist === 0 && adjacentEnemy === 0) h -= 1.1;
    }
    if (adjacentOwn + adjacentEnemy > 0) h += 0.9; // contact fights matter later
    // Second-line / influence: empty neighbours are potential territory.
    h += adjacentEmpty * 0.22;
    return h;
  }

  function scoredCandidates(game, color) {
    const out = [];
    for (let y = 0; y < game.size; y++) {
      for (let x = 0; x < game.size; x++) {
        if (game.board[idx(game.size, x, y)] !== EMPTY) continue;
        const r = applyMove(game, color, { x, y });
        if (!r.ok) continue;
        out.push({ x, y, captured: r.captured, game: r.game, h: moveHeuristic(game, color, { x, y }, r) });
      }
    }
    out.sort((a, b) => b.h - a.h);
    return out;
  }

  /*
   * Choose a move for `color`. difficulty: 0 기초, 1 초급, 2 중급, 3 고급, 4 마스터.
   * Returns {x,y} or {pass:true}. Never returns an illegal move.
   * rng: optional () => [0,1) for deterministic tests.
   */
  function chooseMove(game, color, difficulty, rng) {
    const rand = typeof rng === "function" ? rng : Math.random;
    if (game.over || color !== game.turn) return { pass: true };
    const candidates = scoredCandidates(game, color);
    if (!candidates.length) return { pass: true };
    const level = Math.max(0, Math.min(4, difficulty | 0));
    const pick = (arr) => arr[Math.min(arr.length - 1, Math.floor(rand() * arr.length))];

    // If every move is terrible (e.g. only eye-filling left), pass instead
    // at every level. Otherwise a beginner AI fills its own eyes in the
    // endgame and the user can never end the game by passing twice.
    const best = candidates[0];
    if (level <= 1 && best.h < -11) return { pass: true };

    if (level === 0) {
      // 기초: mostly random, sometimes notices a capture.
      const captures = candidates.filter((c) => c.captured > 0);
      if (captures.length && rand() < 0.45) { const c = pick(captures); return { x: c.x, y: c.y }; }
      const near = candidates.filter((c) => c.h > -4);
      const c = pick(near.length ? near : candidates);
      return { x: c.x, y: c.y };
    }
    if (level === 1) {
      // 초급: takes captures and ataris, otherwise loose heuristic + noise.
      const captures = candidates.filter((c) => c.captured > 0);
      if (captures.length && rand() < 0.85) {
        const c = captures.sort((a, b) => b.captured - a.captured)[0];
        return { x: c.x, y: c.y };
      }
      const pool = candidates.slice(0, Math.min(14, candidates.length))
        .map((c) => ({ c, v: c.h + rand() * 7 }));
      pool.sort((a, b) => b.v - a.v);
      return { x: pool[0].c.x, y: pool[0].c.y };
    }
    if (level === 2) {
      // 중급: 1-ply heuristic with a little noise.
      if (best.h < -11) return { pass: true };
      const pool = candidates.slice(0, Math.min(8, candidates.length))
        .map((c) => ({ c, v: c.h + rand() * 2.6 }));
      pool.sort((a, b) => b.v - a.v);
      return { x: pool[0].c.x, y: pool[0].c.y };
    }
    if (level === 3) {
      // 고급: heuristic + resulting position evaluation.
      if (best.h < -10) return { pass: true };
      const sign = color === BLACK ? 1 : -1;
      const pool = candidates.slice(0, Math.min(22, candidates.length))
        .map((c) => ({ c, v: c.h * 1.15 + sign * evaluate(c.game) * 0.85 + rand() * 0.7 }));
      pool.sort((a, b) => b.v - a.v);
      return { x: pool[0].c.x, y: pool[0].c.y };
    }
    // 마스터: look at the opponent's best reply for the top candidates.
    // Candidate caps keep 19x19 responsive on a phone.
    if (best.h < -9) return { pass: true };
    const sign = color === BLACK ? 1 : -1;
    const topK = game.size >= 19 ? 8 : game.size >= 13 ? 12 : 16;
    const replyK = game.size >= 19 ? 10 : 14;
    let bestMove = null, bestValue = -Infinity;
    for (const cand of candidates.slice(0, topK)) {
      let value = cand.h * 0.9 + sign * evaluate(cand.game);
      if (!cand.game.over) {
        const replies = scoredCandidates(cand.game, opponent(color)).slice(0, replyK);
        let worst = Infinity; // opponent will choose the reply worst for us
        for (const reply of replies) {
          const rv = sign * evaluate(reply.game) - reply.h * 0.55;
          if (rv < worst) worst = rv;
        }
        if (worst !== Infinity) value = value * 0.35 + worst * 0.95;
      }
      value += rand() * 0.25;
      if (value > bestValue) { bestValue = value; bestMove = cand; }
    }
    return bestMove ? { x: bestMove.x, y: bestMove.y } : { pass: true };
  }

  const LETTERS = "ABCDEFGHJKLMNOPQRST"; // I is skipped by convention
  function coordName(size, x, y) {
    return LETTERS[x] + (size - y);
  }

  return {
    EMPTY, BLACK, WHITE, opponent, idx, inBoard, neighbors,
    createGame, cloneGame, groupAt, applyMove, resign, legalMoves,
    isLegal, score, evaluate, chooseMove, coordName, boardKey,
  };
});
