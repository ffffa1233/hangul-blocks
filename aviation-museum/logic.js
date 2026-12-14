(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.MuseumLogic = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // Simplified lift coefficient: linear to ~15deg, then stall drop.
  function liftCoefficient(angleDeg) {
    const a = clamp(Number(angleDeg) || 0, -5, 30);
    if (a <= 15) return 0.25 + 0.09 * a; // cambered wing: some lift at 0deg
    const peak = 0.25 + 0.09 * 15;
    return Math.max(0.35, peak - 0.11 * (a - 15));
  }
  function airDensity(altitudeM) {
    const h = clamp(Number(altitudeM) || 0, 0, 12000);
    return 1.225 * Math.exp(-h / 8500);
  }
  function liftForce({ speedKmh, angleDeg, wingArea, altitudeM }) {
    const v = (Number(speedKmh) || 0) / 3.6;
    const rho = airDensity(altitudeM);
    const cl = liftCoefficient(angleDeg);
    return 0.5 * rho * v * v * (Number(wingArea) || 0) * cl; // newtons
  }
  function flightState({ liftN, weightKg, angleDeg }) {
    const weightN = (Number(weightKg) || 0) * 9.81;
    if (angleDeg > 15 && liftN < weightN * 1.15) return "stall";
    if (liftN >= weightN * 1.05) return "climb";
    if (liftN >= weightN * 0.92) return "level";
    return "sink";
  }
  function sizeRatio(a, b) {
    if (!b) return 0;
    return a / b;
  }
  function comparePhrase(valueM, objectM, objectName, unit) {
    const r = sizeRatio(valueM, objectM);
    if (r >= 1) return `${objectName} 약 ${r.toFixed(r >= 10 ? 0 : 1)}${unit} 길이`;
    return `${objectName}의 약 ${Math.round(r * 100)}% 길이`;
  }
  function isSnapped(piece, target, tolerance) {
    const dx = piece.x - target.x, dy = piece.y - target.y;
    return Math.hypot(dx, dy) <= tolerance;
  }
  function stampProgress(stamps, total) {
    const done = Object.values(stamps || {}).filter(Boolean).length;
    return { done, total, percent: total ? Math.round((done / total) * 100) : 0, complete: total > 0 && done >= total };
  }
  function quizScore(answers, questions) {
    let correct = 0;
    questions.forEach((q, i) => { if (answers[i] === q.answer) correct++; });
    return { correct, total: questions.length, percent: questions.length ? Math.round(correct / questions.length * 100) : 0 };
  }
  function aircraftAtYear(history, year) {
    const sorted = [...history].sort((a, b) => a.year - b.year);
    let current = sorted[0];
    for (const item of sorted) if (year >= item.year) current = item;
    return current;
  }
  function validateAircraft(list) {
    const problems = [];
    for (const a of list) {
      if (!(a.length > 0)) problems.push(`${a.name}: length`);
      if (!(a.wingspan > 0)) problems.push(`${a.name}: wingspan`);
      if (!a.name || !a.type) problems.push(`${a.name || "?"}: meta`);
    }
    return problems;
  }
  // Crop of the ORIGINAL photo for a puzzle piece: piece occupies w% x h% of
  // the stage at target (tx,ty)%. background-size % is relative to the piece,
  // so scaling the photo to (100/w*100)% makes it exactly stage-sized;
  // background-position % then shifts it so the target region shows.
  function photoCrop({ tx, ty, w, h }) {
    return {
      sizeX: 10000 / w, sizeY: 10000 / h,
      posX: w >= 100 ? 0 : tx / (100 - w) * 100,
      posY: h >= 100 ? 0 : ty / (100 - h) * 100
    };
  }


  // ----- Photo puzzle: 20 subjects, true jigsaw pieces cut from the -----
  // ----- ORIGINAL photo (round tab / blank interlock, 암수 걸림)     -----
  const puzzleSubjects = [
    { key: "boeing747", name: "보잉 747" },
    { key: "a380", name: "에어버스 A380" },
    { key: "b787", name: "보잉 787" },
    { key: "a350", name: "에어버스 A350" },
    { key: "concorde", name: "콩코드" },
    { key: "kf21", name: "KF-21 보라매" },
    { key: "f35", name: "F-35A 전투기" },
    { key: "helicopter", name: "수리온 헬리콥터" },
    { key: "uh60", name: "UH-60 블랙호크" },
    { key: "dc3", name: "더글러스 DC-3" },
    { key: "wright", name: "라이트 플라이어" },
    { key: "seaplane", name: "수상비행기" },
    { key: "drone", name: "무인항공기 드론" },
    { key: "spaceship", name: "우주 로켓" },
    { key: "electric-plane", name: "전기 비행기" },
    { key: "evtol", name: "UAM 하늘택시" },
    { key: "engine-cutaway", name: "제트엔진 단면" },
    { key: "wind-tunnel", name: "풍동 실험" },
    { key: "job-controller", name: "관제탑 관제사" },
    { key: "airport-checkin", name: "공항 체크인" }
  ];
  // Rows of [rowHeight%, [pieceWidths%...]]; every layout tiles the full
  // photo exactly (widths per row sum to 100, heights sum to 100).
  // Column boundaries mostly line up (merged cells), so every internal
  // edge segment is shared by exactly two pieces and can carry one
  // complementary tab/blank pair.
  const PUZZLE_LAYOUTS = {
    4:  [[50, [50, 50]], [50, [50, 50]]],
    7:  [[34, [66, 34]], [33, [33, 33, 34]], [33, [33, 67]]],
    10: [[34, [25, 25, 50]], [33, [25, 25, 25, 25]], [33, [50, 25, 25]]],
    13: [[25, [25, 25, 50]], [25, [25, 25, 25, 25]], [25, [50, 25, 25]], [25, [25, 50, 25]]]
  };
  // Jigsaw geometry in "board units": x = percent * 1.5, y = percent
  // (board aspect 3:2), so tab depth is physically round on screen.
  const PUZZLE_TAB = 4.6; // tab depth / piece overflow margin, board units
  function puzzleLayout(count) {
    const rows = PUZZLE_LAYOUTS[count];
    if (!rows) return [];
    const pieces = [];
    let ty = 0;
    rows.forEach(([h, widths], row) => {
      let tx = 0;
      widths.forEach((w, col) => {
        pieces.push({ id: "p" + pieces.length, tx, ty, w, h, row, col, edges: [] });
        tx += w;
      });
      ty += h;
    });
    // Assign one tab/blank pair per shared internal edge segment.
    // edge: { side, at, sign, r } — at = knob centre in board % along the
    // shared boundary (y% for left/right sides, x% for top/bottom),
    // sign +1 = round tab protruding out, -1 = blank indenting in.
    const EPS = 0.001;
    for (let i = 0; i < pieces.length; i++) {
      for (let j = i + 1; j < pieces.length; j++) {
        const a = pieces[i], b = pieces[j];
        const seed = (i * 31 + j * 17 + count * 7) % 2 === 0 ? 1 : -1;
        // vertical shared edge: a right of b, or b right of a
        const vOverlap = Math.min(a.ty + a.h, b.ty + b.h) - Math.max(a.ty, b.ty);
        if (vOverlap > 6 && Math.abs(a.tx + a.w - b.tx) < EPS) {
          const at = Math.max(a.ty, b.ty) + vOverlap / 2;
          const r = Math.min(PUZZLE_TAB * 0.92, vOverlap * 0.30);
          a.edges.push({ side: "right", at, sign: seed, r, mate: b.id });
          b.edges.push({ side: "left", at, sign: -seed, r, mate: a.id });
        } else if (vOverlap > 6 && Math.abs(b.tx + b.w - a.tx) < EPS) {
          const at = Math.max(a.ty, b.ty) + vOverlap / 2;
          const r = Math.min(PUZZLE_TAB * 0.92, vOverlap * 0.30);
          b.edges.push({ side: "right", at, sign: seed, r, mate: a.id });
          a.edges.push({ side: "left", at, sign: -seed, r, mate: b.id });
        }
        // horizontal shared edge: a above b, or b above a
        const hOverlap = Math.min(a.tx + a.w, b.tx + b.w) - Math.max(a.tx, b.tx);
        if (hOverlap > 6 && Math.abs(a.ty + a.h - b.ty) < EPS) {
          const at = Math.max(a.tx, b.tx) + hOverlap / 2;
          const r = Math.min(PUZZLE_TAB * 0.92, hOverlap * 1.5 * 0.30);
          a.edges.push({ side: "bottom", at, sign: -seed, r, mate: b.id });
          b.edges.push({ side: "top", at, sign: seed, r, mate: a.id });
        } else if (hOverlap > 6 && Math.abs(b.ty + b.h - a.ty) < EPS) {
          const at = Math.max(a.tx, b.tx) + hOverlap / 2;
          const r = Math.min(PUZZLE_TAB * 0.92, hOverlap * 1.5 * 0.30);
          b.edges.push({ side: "bottom", at, sign: -seed, r, mate: a.id });
          a.edges.push({ side: "top", at, sign: seed, r, mate: b.id });
        }
      }
    }
    return pieces;
  }
  // SVG path of one jigsaw piece. Cell rect sits at (ox,oy) sized
  // (w*1.5) x h board units; tabs protrude PUZZLE_TAB beyond the cell,
  // blanks indent into it. Outer edges stay flat.
  function jigsawPath(piece, ox, oy) {
    const W = piece.w * 1.5, H = piece.h, T = PUZZLE_TAB;
    const x0 = ox, y0 = oy, x1 = ox + W, y1 = oy + H;
    const fmt = (n) => Math.round(n * 100) / 100;
    // Walk one side from (sx,sy) in direction (dx,dy), outward normal
    // (nx,ny), inserting a round knob for each feature. Feature "along"
    // is distance from the side's start corner in board units.
    function side(sx, sy, dx, dy, nx, ny, feats) {
      let d = "";
      for (const f of [...feats].sort((p, q) => p.along - q.along)) {
        const r = f.r, depth = T * 0.94 * f.sign, c = f.along;
        const pt = (along, out) => `${fmt(sx + dx * along + nx * out)} ${fmt(sy + dy * along + ny * out)}`;
        d += ` L ${pt(c - r, 0)}`;
        d += ` C ${pt(c - 0.72 * r, 0.04 * depth)} ${pt(c - 0.78 * r, 0.38 * depth)} ${pt(c - 0.46 * r, 0.56 * depth)}`;
        d += ` C ${pt(c - 0.68 * r, 0.88 * depth)} ${pt(c - 0.36 * r, depth)} ${pt(c, depth)}`;
        d += ` C ${pt(c + 0.36 * r, depth)} ${pt(c + 0.68 * r, 0.88 * depth)} ${pt(c + 0.46 * r, 0.56 * depth)}`;
        d += ` C ${pt(c + 0.78 * r, 0.38 * depth)} ${pt(c + 0.72 * r, 0.04 * depth)} ${pt(c + r, 0)}`;
      }
      return d;
    }
    const feats = (name, horiz, reversed) => piece.edges
      .filter(e => e.side === name)
      .map(e => {
        const along = horiz ? (e.at - piece.tx) * 1.5 : (e.at - piece.ty);
        return { along: reversed ? (horiz ? W : H) - along : along, sign: e.sign, r: e.r };
      });
    let d = `M ${fmt(x0)} ${fmt(y0)}`;
    d += side(x0, y0, 1, 0, 0, -1, feats("top", true, false));
    d += ` L ${fmt(x1)} ${fmt(y0)}`;
    d += side(x1, y0, 0, 1, 1, 0, feats("right", false, false));
    d += ` L ${fmt(x1)} ${fmt(y1)}`;
    d += side(x1, y1, -1, 0, 0, 1, feats("bottom", true, true));
    d += ` L ${fmt(x0)} ${fmt(y1)}`;
    d += side(x0, y1, 0, -1, -1, 0, feats("left", false, true));
    d += " Z";
    return d;
  }
  // ----- Narration (speech) text helpers -----
  function cleanNarrationText(text) {
    return String(text || "")
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
      .replace(/\s+/g, " ")
      .replace(/\s+([,.!?])/g, "$1")
      .trim();
  }
  function buildNarrationText(parts, maxChars) {
    const cap = maxChars || 1000;
    const seen = new Set(); const out = [];
    for (const part of parts || []) {
      const t = cleanNarrationText(part);
      if (t.length < 2 || seen.has(t)) continue;
      seen.add(t); out.push(t);
      if (out.join(" ").length >= cap) break;
    }
    let text = out.join(" ");
    if (text.length > cap) {
      text = text.slice(0, cap);
      const cut = Math.max(text.lastIndexOf(". "), text.lastIndexOf("! "), text.lastIndexOf("? "));
      if (cut > cap * 0.55) text = text.slice(0, cut + 1);
    }
    return text.trim();
  }
  function narrationChunks(text, maxChunk) {
    const limit = maxChunk || 170;
    const clean = cleanNarrationText(text);
    if (!clean) return [];
    const sentences = clean.match(/[^.!?。]+[.!?。]+|[^.!?。]+$/g) || [clean];
    const chunks = [];
    let current = "";
    const pushLong = (sentence) => {
      let rest = sentence.trim();
      while (rest.length > limit) {
        let cut = rest.lastIndexOf(", ", limit);
        if (cut < limit * 0.45) cut = rest.lastIndexOf(" ", limit);
        if (cut < 20) cut = limit;
        chunks.push(rest.slice(0, cut + 1).trim());
        rest = rest.slice(cut + 1).trim();
      }
      if (rest) current = current ? current + " " + rest : rest;
    };
    for (const raw of sentences) {
      const sentence = raw.trim();
      if (!sentence) continue;
      if (sentence.length > limit) {
        if (current) { chunks.push(current); current = ""; }
        pushLong(sentence);
      } else if ((current + " " + sentence).trim().length <= limit) {
        current = current ? current + " " + sentence : sentence;
      } else {
        if (current) chunks.push(current);
        current = sentence;
      }
    }
    if (current) chunks.push(current);
    return chunks.filter(Boolean);
  }
  return { clamp, photoCrop, puzzleSubjects, puzzleLayout, jigsawPath, PUZZLE_TAB, cleanNarrationText, buildNarrationText, narrationChunks, liftCoefficient, airDensity, liftForce, flightState, sizeRatio, comparePhrase, isSnapped, stampProgress, quizScore, aircraftAtYear, validateAircraft };
});
