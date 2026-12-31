'use strict';
/* Crazy Campers 복제 퍼즐 데이터
   판: 가로 6 x 세로 10 (60칸).
   실물 소유자 정정 반영: 낚시와 연못 5칸, 카누 든 두 사람 5칸,
   가운데 나무·오른쪽 나무라는 조각은 없다. 나무 조각은 실물 사진에서
   확인되는 두 개(F자 나무, W자 나무)다.
   조각 구성은 텐트 10칸 + 5칸 조각 10개 = 60칸, 총 11개다.
   (사용자는 총 12조각이라고 했으나, 12개가 되려면 5칸 조각 하나가
   2칸+3칸으로 갈라져야 하는데 사진·설명서 경계선에서 그런 조각을
   찾지 못했고, 제품 구성 안내도 11조각이다. 확인되면 그때 나눈다.)
   낚시는 연못 2x2 + 낚시꾼 1칸(P자), 카누는 가로 4칸 + 발자국 탭
   1칸(Y자)이다. 침낭(10번)은 나무 칸과 발자국 칸이 침낭 줄의
   서로 반대쪽에 붙은 Z자 5칸이다 (U자 아님, 실물 사진 확인). 완성 배치(SOLUTION)는 이 조각들로 판을 빈틈없이
   채우는 배치이며 솔버로도 해답 존재를 검증한다. */
const W = 6, H = 10;
const SOLUTION = [
  'RRTKKK',
  'RTTTKL',
  'RTTTKL',
  'RTTTGL',
  'FFFGGL',
  'FFGGSL',
  'CCCCSS',
  'WCADDS',
  'WAAADS',
  'WWWADD',
];
const SHAPES = {
  F: [[0,0],[1,0],[0,1],[1,1],[1,2]],
  R: [[0,0],[1,0],[2,0],[3,0],[3,1]],
  T: [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2],[1,3]],
  C: [[0,0],[1,0],[2,0],[3,0],[1,1]],
  L: [[0,0],[0,1],[0,2],[0,3],[0,4]],
  K: [[0,0],[1,0],[2,0],[1,1],[1,2]],
  W: [[0,0],[0,1],[0,2],[1,2],[2,2]],
  A: [[1,0],[0,1],[1,1],[2,1],[2,2]],
  G: [[0,0],[0,1],[1,1],[1,2],[2,2]],
  D: [[0,0],[1,0],[1,1],[1,2],[2,2]],
  S: [[0,1],[1,1],[1,0],[2,0],[3,0]],
};
const PIECE_INFO = {
  F: { name: '낚시와 연못', deco: [[0,0,'pond'],[1,1,'🐟'],[1,2,'🎣']] },
  R: { name: '바위와 아이', deco: [[0,0,'🌲'],[2,0,'🧒'],[3,1,'🪨']] },
  T: { name: '텐트와 곰', deco: [[1,1,'tent'],[1,3,'🐻']] },
  C: { name: '카누 든 두 사람', deco: [[1,0,'canoe'],[1,1,'👣']] },
  L: { name: '통나무와 강아지', deco: [[0,2,'log'],[0,0,'🧑'],[0,1,'🐶'],[0,4,'🐻']] },
  K: { name: '모닥불과 기타', deco: [[0,0,'👣'],[1,0,'🎸'],[1,1,'🔥'],[1,2,'🧑']] },
  W: { name: '나무꾼과 장작', deco: [[0,0,'🪓'],[0,2,'🪵'],[2,2,'🌲']] },
  A: { name: '나무들 1 (F자)', deco: [[1,0,'🌲'],[1,1,'🌲'],[2,2,'👣']] },
  G: { name: '나무들 2 (W자)', deco: [[0,0,'👣'],[0,1,'🌲'],[1,2,'🌲']] },
  D: { name: '침낭', deco: [[0,0,'🌲'],[1,1,'bag'],[2,2,'👣']] },
  S: { name: '스컹크와 아이', deco: [[0,1,'🌲'],[1,1,'🌲'],[2,0,'🧒'],[3,0,'🦨']] },
};
function solutionCells() {
  const map = {};
  SOLUTION.forEach((row, y) => [...row].forEach((ch, x) => {
    (map[ch] = map[ch] || []).push([x, y]);
  }));
  return map;
}
const SOL = solutionCells();
function rotateCells(cells, rot) {
  let cur = cells;
  for (let i = 0; i < (rot % 4); i++) cur = cur.map(([x, y]) => [y, -x]);
  const minX = Math.min(...cur.map(c => c[0]));
  const minY = Math.min(...cur.map(c => c[1]));
  return cur.map(([x, y]) => [x - minX, y - minY]);
}
const PIECES = Object.keys(PIECE_INFO).map(id => {
  const cells = SHAPES[id];
  const target = SOL[id];
  const tMinX = Math.min(...target.map(c => c[0]));
  const tMinY = Math.min(...target.map(c => c[1]));
  const targetKey = target.map(([x, y]) => (x - tMinX) + ',' + (y - tMinY)).sort().join(' ');
  let sol = { x: tMinX, y: tMinY, rot: 0 };
  for (let rot = 0; rot < 4; rot++) {
    const key = rotateCells(cells, rot).map(c => c.join(',')).sort().join(' ');
    if (key === targetKey) { sol = { x: tMinX, y: tMinY, rot }; break; }
  }
  return { id, name: PIECE_INFO[id].name, cells, sol, deco: PIECE_INFO[id].deco };
});
function placementsFor(piece) {
  const out = [], seen = new Set();
  for (let rot = 0; rot < 4; rot++) {
    const cells = rotateCells(piece.cells, rot);
    const key = JSON.stringify(cells.slice().sort());
    if (seen.has(key)) continue;
    seen.add(key);
    const mw = Math.max(...cells.map(c => c[0])), mh = Math.max(...cells.map(c => c[1]));
    for (let x = 0; x + mw < W; x++) for (let y = 0; y + mh < H; y++)
      out.push({ rot, x, y, cells: cells.map(([cx, cy]) => [cx + x, cy + y]) });
  }
  return out;
}
/* 정확 덮개 솔버: 고정된 조각(pre)을 제외하고 나머지로 판을 채울 수 있는지 검사 (테스트용) */
function solve(preIds) {
  const board = new Array(W * H).fill(null);
  const byId = Object.fromEntries(PIECES.map(p => [p.id, p]));
  for (const id of preIds) {
    for (const [x, y] of SOL[id]) board[y * W + x] = id;
  }
  const remaining = PIECES.filter(p => !preIds.includes(p.id)).map(p => p.id);
  const pls = {};
  for (const id of remaining) pls[id] = placementsFor(byId[id])
    .filter(pl => pl.cells.every(([x, y]) => !board[y * W + x]));
  const result = {};
  function search(rem) {
    if (!rem.length) return board.every(Boolean);
    // 빈 칸 중 놓을 수 있는 경우의 수가 가장 적은 칸 선택
    let best = null, bestOpts = null;
    for (let i = 0; i < W * H; i++) {
      if (board[i]) continue;
      const x = i % W, y = (i / W) | 0, opts = [];
      for (const id of rem) for (const pl of pls[id])
        if (pl.cells.some(([cx, cy]) => cx === x && cy === y) &&
            pl.cells.every(([cx, cy]) => !board[cy * W + cx])) opts.push([id, pl]);
      if (!opts.length) return false;
      if (!bestOpts || opts.length < bestOpts.length) { best = i; bestOpts = opts; if (opts.length === 1) break; }
    }
    for (const [id, pl] of bestOpts) {
      for (const [x, y] of pl.cells) board[y * W + x] = id;
      result[id] = pl;
      if (search(rem.filter(r => r !== id))) return true;
      delete result[id];
      for (const [x, y] of pl.cells) board[y * W + x] = null;
    }
    return false;
  }
  return search(remaining) ? result : null;
}

/* 공통 게임 상태: 3D(scene3d.js)와 2.5D 폴백(init2D)이 같은 로직을 쓴다.
   조작은 탭 선택 방식: 조각 선택 -> 보드 칸 탭으로 미리보기 ->
   확정해야 실제로 놓이고, 취소하면 원래 상태 유지. 드래그 없음. */
function createGame() {
  const state = {};
  const byId = Object.fromEntries(PIECES.map(p => [p.id, p]));
  let selected = null;
  let preview = null; // {id, x, y, rot} 놓일 자리 미리보기 (확정 전에는 state 불변)
  function cellsOf(id, rot) { return rotateCells(byId[id].cells, rot); }
  function dimsOf(id, rot) {
    const cells = cellsOf(id, rot);
    return [Math.max(...cells.map(c => c[0])) + 1, Math.max(...cells.map(c => c[1])) + 1];
  }
  function canPlace(id, x, y, rot) {
    for (const [cx, cy] of cellsOf(id, rot)) {
      const gx = x + cx, gy = y + cy;
      if (gx < 0 || gy < 0 || gx >= W || gy >= H) return false;
      for (const oid in state) {
        if (oid === id || !state[oid].placed) continue;
        if (cellsOf(oid, state[oid].rot).some(([ox, oy]) => ox + state[oid].x === gx && oy + state[oid].y === gy)) return false;
      }
    }
    return true;
  }
  function reset() {
    selected = null;
    preview = null;
    for (const p of PIECES) state[p.id] = { placed: false, x: 0, y: 0, rot: 0, locked: false };
  }
  /* 조각 탭: 선택만 한다. 다른 조각을 고르면 미리보기는 버린다. */
  function select(id) {
    if (!id || state[id].locked) return false;
    if (selected !== id) preview = null;
    selected = id;
    return true;
  }
  function deselect() { selected = null; preview = null; }
  /* 보드 칸 탭: 선택한 조각이 그 칸을 중심으로 놓일 자리를 미리보기.
     이미 미리보기 중이면 위치만 갱신한다. */
  function previewAtCell(cx, cy) {
    if (!selected) return null;
    const rot = preview && preview.id === selected ? preview.rot : state[selected].rot;
    const [rw, rh] = dimsOf(selected, rot);
    preview = {
      id: selected,
      x: cx - Math.round((rw - 1) / 2),
      y: cy - Math.round((rh - 1) / 2),
      rot,
    };
    return preview;
  }
  function previewValid() {
    return !!preview && canPlace(preview.id, preview.x, preview.y, preview.rot);
  }
  /* 확정: 미리보기가 놓을 수 있을 때만 실제로 놓는다(이동 포함). */
  function confirm() {
    if (!previewValid()) return false;
    state[preview.id] = { placed: true, x: preview.x, y: preview.y, rot: preview.rot, locked: false };
    preview = null;
    selected = null;
    return true;
  }
  /* 취소: 미리보기만 버린다. 조각은 원래 자리(보관함/보드)에 그대로. */
  function cancel() {
    if (!preview) return false;
    preview = null;
    return true;
  }
  /* 빼기: 선택한 보드 조각을 보관함으로. */
  function removeSelected() {
    if (!selected || !state[selected].placed) return false;
    state[selected] = { placed: false, x: 0, y: 0, rot: state[selected].rot, locked: false };
    preview = null;
    selected = null;
    return true;
  }
  /* 회전: 미리보기 중이면 미리보기 방향만 돌리고(중심 유지),
     아니면 선택한 조각 방향을 돌린다. 보드 조각은 제자리 미리보기로. */
  function rotate(id) {
    id = id || selected;
    if (!id || state[id].locked) return false;
    if (selected !== id) select(id);
    if (preview && preview.id === id) {
      const [rw, rh] = dimsOf(id, preview.rot);
      const cx = preview.x + (rw - 1) / 2, cy = preview.y + (rh - 1) / 2;
      preview.rot = (preview.rot + 1) % 4;
      const [nw, nh] = dimsOf(id, preview.rot);
      preview.x = Math.round(cx - (nw - 1) / 2);
      preview.y = Math.round(cy - (nh - 1) / 2);
    } else if (state[id].placed) {
      preview = { id, x: state[id].x, y: state[id].y, rot: (state[id].rot + 1) % 4 };
    } else {
      state[id].rot = (state[id].rot + 1) % 4;
    }
    return true;
  }
  return {
    state, cellsOf, dimsOf, canPlace, reset, rotate,
    select, deselect, previewAtCell, previewValid, confirm, cancel, removeSelected,
    get selected() { return selected; }, set selected(v) { selected = v; },
    get preview() { return preview; }, set preview(v) { preview = v; },
    placedCount: () => PIECES.filter(p => state[p.id].placed).length,
  };
}


/* 시점 변환 (보드판/보관함 공용): 확대(scale) + 회전(angle) + 이동(tx,tz).
   보드판은 회전 허용, 보관함(퍼즐판)은 확대만 허용한다.
   변환식: [x']   [ cos  sin] [x]
           [z'] = scale * [-sin  cos] [z] + [tx,tz]
   (Three.js rotation.y 와 같은 방향이라 3D/2.5D가 같은 수학을 쓴다) */
function createView(allowRotate) {
  const MIN = 0.55, MAX = 3.5;
  let scale = 1, angle = 0, tx = 0, tz = 0;
  function apply(x, z) {
    const c = Math.cos(angle), s = Math.sin(angle);
    return [scale * (c * x + s * z) + tx, scale * (-s * x + c * z) + tz];
  }
  function invert(x, z) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const dx = x - tx, dz = z - tz;
    return [(c * dx - s * dz) / scale, (s * dx + c * dz) / scale];
  }
  function refocal(fx, fz, px, pz) {
    const c = Math.cos(angle), s = Math.sin(angle);
    tx = fx - scale * (c * px + s * pz);
    tz = fz - scale * (-s * px + c * pz);
  }
  /* 손가락 중심(fx,fz) 아래 지점이 그대로 있도록 확대/축소 */
  function zoomAt(fx, fz, factor) {
    if (!isFinite(factor) || factor <= 0) return scale;
    const [px, pz] = invert(fx, fz);
    scale = Math.min(MAX, Math.max(MIN, scale * factor));
    refocal(fx, fz, px, pz);
    return scale;
  }
  /* 중심 지점을 고정하고 회전. 회전 불가(보관함)면 아무것도 안 한다. */
  function rotateAt(fx, fz, delta) {
    if (!allowRotate || !isFinite(delta)) return false;
    const [px, pz] = invert(fx, fz);
    angle += delta;
    refocal(fx, fz, px, pz);
    return true;
  }
  function reset() { scale = 1; angle = 0; tx = 0; tz = 0; }
  return {
    apply, invert, zoomAt, rotateAt, reset,
    get scale() { return scale; }, get angle() { return angle; },
    get tx() { return tx; }, get tz() { return tz; },
    get allowRotate() { return !!allowRotate; },
    get isDefault() { return scale === 1 && angle === 0 && tx === 0 && tz === 0; },
  };
}
/* 탭 판정: 한 손가락, 짧고 거의 안 움직였을 때만 탭이다.
   핀치/비틀기/드래그 회전은 탭이 아니므로 선택·미리보기를 건드리지 않는다. */
function isTap(moved, dt, pointerCount) {
  return (pointerCount || 1) === 1 && moved < 14 && dt < 700;
}
/* 두 손가락 제스처 변화량: 거리 비율(확대), 각도 변화(비틀기), 중심점 */
function pinchDelta(prev, curr) {
  const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const d0 = dist(prev[0], prev[1]), d1 = dist(curr[0], curr[1]);
  let da = ang(curr[0], curr[1]) - ang(prev[0], prev[1]);
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  return {
    factor: d0 > 0 ? d1 / d0 : 1,
    angleDelta: da,
    mid: { x: (curr[0].x + curr[1].x) / 2, y: (curr[0].y + curr[1].y) / 2 },
  };
}

if (typeof module !== 'undefined') {
  module.exports = { W, H, SOLUTION, PIECES, SOL, rotateCells, placementsFor, solve, createGame, createView, isTap, pinchDelta };
}
if (typeof document !== 'undefined') {
  window.CC = { W, H, PIECES, createGame, createView, isTap, pinchDelta, init2D };
}

function init2D() {
  const svg = document.getElementById('scene');
  const NS = 'http://www.w3.org/2000/svg';
  const CELL = 44, BX = 30, BY = 26;           // 판 원점(px, viewBox 기준)
  const TRAY_X = BX + W * CELL + 62;           // 조각 보관 영역
  const game = createGame();
  const state = game.state; // id -> {placed, x, y, rot, locked}
  // 시점: 보드판은 확대+회전, 보관함(퍼즐판)은 확대만
  const boardView = createView(true);
  const trayView = createView(false);
  let suppressClickUntil = 0;
  function viewMatrix(v) {
    const c = Math.cos(v.angle), sn = Math.sin(v.angle), k = v.scale;
    return `matrix(${k * c} ${-k * sn} ${k * sn} ${k * c} ${v.tx} ${v.tz})`;
  }
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  const cellsOf = game.cellsOf;
  const canPlace = game.canPlace;
  function reset() {
    game.reset();
    render();
  }
  function decoSVG(g, piece) {
    for (const [x, y, t] of piece.deco) {
      const cx = (x + .5) * CELL, cy = (y + .5) * CELL;
      if (t === 'tent') {
        el('polygon', { points: `${cx - 62},${cy + 62} ${cx},${cy - 66} ${cx + 62},${cy + 62}`, fill: '#d8d5cc', stroke: '#8f8b80', 'stroke-width': 3 }, g);
        el('polygon', { points: `${cx - 18},${cy + 62} ${cx},${cy + 8} ${cx + 18},${cy + 62}`, fill: '#5b5648' }, g);
      } else if (t === 'canoe') {
        el('ellipse', { cx, cy: cy + CELL * .5, rx: 15, ry: CELL * 1.85, fill: '#d92b20', stroke: '#8f150d', 'stroke-width': 3 }, g);
      } else if (t === 'pond') {
        el('ellipse', { cx: cx + 8, cy: cy + 10, rx: 31, ry: 25, fill: '#2f9be8' }, g);
      } else if (t === 'log') {
        el('rect', { x: cx - 15, y: cy - CELL * 2.3, width: 30, height: CELL * 4.6, rx: 14, fill: '#6d4423', stroke: '#4a2c14', 'stroke-width': 3 }, g);
      } else if (t === 'bag') {
        el('rect', { x: cx - 16, y: cy - 20, width: 32, height: CELL * 1.9, rx: 15, fill: '#2b6fd9', stroke: '#174a96', 'stroke-width': 3 }, g);
        const tx = el('text', { x: cx, y: cy + 4, 'text-anchor': 'middle', 'font-size': 22 }, g); tx.textContent = '🧒';
      } else {
        const tx = el('text', { x: cx, y: cy + 11, 'text-anchor': 'middle', 'font-size': 30 }, g);
        tx.textContent = t;
      }
    }
  }
  function pieceGroup(piece, scale, rotOverride) {
    const rot = rotOverride === undefined ? state[piece.id].rot : rotOverride;
    const g = el('g', { class: 'piece', 'data-id': piece.id });
    const cells = cellsOf(piece.id, rot);
    for (const [x, y] of cells)
      el('rect', { x: x * CELL + 1.5, y: y * CELL + 1.5, width: CELL - 3, height: CELL - 3, rx: 7,
        fill: state[piece.id].locked ? '#b98d55' : '#cfa66e',
        stroke: game.selected === piece.id ? '#ff7a1a' : '#8a6a3f', 'stroke-width': game.selected === piece.id ? 4 : 2 }, g);
    const dg = el('g', { transform: `rotate(${rot * 90})` }, g);
    // 장식은 원래 방향 좌표로 그리되 조각 회전에 맞춰 함께 돌린다
    const orig = piece.cells;
    const rotCells = cells;
    const minOx = Math.min(...orig.map(c => c[0])), minOy = Math.min(...orig.map(c => c[1]));
    // 회전 변환: 원래 셀 중심 -> 회전된 셀 중심
    const mapPt = ([x, y]) => {
      let px = x, py = y;
      for (let i = 0; i < rot; i++) { const t = px; px = py; py = -t; }
      return [px, py];
    };
    const mapped = orig.map(mapPt);
    const mMinX = Math.min(...mapped.map(c => c[0])), mMinY = Math.min(...mapped.map(c => c[1]));
    const inner = el('g', {}, g);
    for (const [dx, dy, t] of piece.deco) {
      const [mx, my] = mapPt([dx, dy]);
      const holder = el('g', { transform: `translate(${(mx - mMinX - dx) * CELL},${(my - mMinY - dy) * CELL}) rotate(${rot * 90} ${(dx + .5) * CELL} ${(dy + .5) * CELL})` }, inner);
      decoSVG(holder, { deco: [[dx, dy, t]] });
    }
    g.style.cursor = state[piece.id].locked ? 'default' : 'pointer';
    g.style.touchAction = 'none';
    if (scale) g.setAttribute('transform', `scale(${scale})`);
    return g;
  }
  function traySlot(i) {
    const col = i % 2, row = (i / 2) | 0;
    return [TRAY_X + col * 168, BY + row * 132];
  }
  function render() {
    svg.innerHTML = '';
    const trayG = el('g', { transform: viewMatrix(trayView) }, svg);
    const boardG = el('g', { transform: viewMatrix(boardView) }, svg);
    // 판 테두리
    el('rect', { x: BX - 22, y: BY - 20, width: W * CELL + 74, height: H * CELL + 40, rx: 34, fill: '#b98d55', stroke: '#8a6a3f', 'stroke-width': 3 }, boardG);
    el('rect', { x: BX, y: BY, width: W * CELL, height: H * CELL, fill: '#d9b57e', stroke: '#8a6a3f', 'stroke-width': 2 }, boardG);
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++)
      el('circle', { cx: BX + (x + .5) * CELL, cy: BY + (y + .5) * CELL, r: 3.2, fill: '#a37c46' }, boardG);
    for (const [tx, ty] of [[BX - 12, BY - 8], [BX + W * CELL + 34, BY - 8], [BX - 12, BY + H * CELL + 6], [BX + W * CELL + 34, BY + H * CELL + 6]]) {
      const t = el('text', { x: tx, y: ty + 10, 'text-anchor': 'middle', 'font-size': 30 }, boardG); t.textContent = '🌲';
    }
    const title = el('text', { x: BX + W * CELL + 38, y: BY + H * CELL / 2, 'text-anchor': 'middle',
      'font-size': 21, 'font-weight': 'bold', fill: '#5d3d17', 'letter-spacing': 3,
      transform: `rotate(90 ${BX + W * CELL + 38} ${BY + H * CELL / 2})` }, boardG);
    title.textContent = 'CRAZY CAMPERS';
    // 놓인 조각
    for (const p of PIECES) if (state[p.id].placed) {
      const g = pieceGroup(p);
      g.setAttribute('transform', `translate(${BX + state[p.id].x * CELL},${BY + state[p.id].y * CELL})`);
      boardG.appendChild(g);
    }
    // 보관함 조각
    const tray = PIECES.filter(p => !state[p.id].placed);
    tray.forEach((p, i) => {
      const [tx, ty] = traySlot(i);
      const cells = cellsOf(p.id, state[p.id].rot);
      const mw = Math.max(...cells.map(c => c[0])) + 1, mh = Math.max(...cells.map(c => c[1])) + 1;
      const scale = Math.min(156 / (mw * CELL), 104 / (mh * CELL), 0.72);
      const g = pieceGroup(p);
      g.setAttribute('transform', `translate(${tx},${ty}) scale(${scale})`);
      trayG.appendChild(g);
      const label = el('text', { x: tx + 78, y: ty + 124, 'text-anchor': 'middle', 'font-size': 13, fill: 'currentColor' }, trayG);
      label.textContent = p.name;
    });
    // 미리보기: 놓일 자리에 반투명 조각 + 초록/빨강 칸
    const pv = game.preview;
    if (pv) {
      const valid = game.previewValid();
      for (const [cx, cy] of cellsOf(pv.id, pv.rot))
        el('rect', { x: BX + (pv.x + cx) * CELL + 1, y: BY + (pv.y + cy) * CELL + 1,
          width: CELL - 2, height: CELL - 2, rx: 6, 'pointer-events': 'none',
          fill: valid ? 'rgba(46,204,113,.55)' : 'rgba(231,76,60,.55)' }, boardG);
      const piece = PIECES.find(p => p.id === pv.id);
      const g = pieceGroup(piece, null, pv.rot);
      g.setAttribute('transform', `translate(${BX + pv.x * CELL},${BY + pv.y * CELL})`);
      g.setAttribute('opacity', '0.55');
      g.style.pointerEvents = 'none';
      boardG.appendChild(g);
    }
    const placedCount = game.placedCount();
    const statusEl = document.getElementById('status');
    if (placedCount === PIECES.length) statusEl.textContent = '🎉 완성! 캠핑장이 다 찼어요.';
    else if (pv) statusEl.textContent = game.previewValid()
      ? '미리보기 중 — 확정하면 놓여요.' : '그 자리엔 놓을 수 없어요.';
    else if (game.selected) statusEl.textContent =
      `${PIECES.find(p => p.id === game.selected).name} 선택 — 보드 칸을 누르세요. (${placedCount}/${PIECES.length})`;
    else statusEl.textContent = `조각을 눌러 고르세요. (${placedCount}/${PIECES.length})`;
    statusEl.className = placedCount === PIECES.length ? 'done' : '';
    document.getElementById('confirm').disabled = !game.previewValid();
    document.getElementById('cancel').disabled = !pv;
    document.getElementById('rotate').disabled = !game.selected;
    document.getElementById('remove').disabled =
      !(game.selected && state[game.selected].placed);
    attachTap();
  }
  function svgPoint(evt) {
    const r = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    return [(evt.clientX - r.left) / r.width * vb.width, (evt.clientY - r.top) / r.height * vb.height];
  }
  function boardCellAt(evt) {
    const [px, py] = boardView.invert(...svgPoint(evt));
    const cx = Math.floor((px - BX) / CELL), cy = Math.floor((py - BY) / CELL);
    return (cx >= 0 && cx < W && cy >= 0 && cy < H) ? [cx, cy] : null;
  }
  function attachTap() {
    svg.querySelectorAll('.piece').forEach(g => {
      g.addEventListener('click', evt => {
        if (Date.now() < suppressClickUntil) return; // 제스처 뒤 클릭은 탭 아님
        const id = g.getAttribute('data-id');
        // 다른 조각이 선택된 상태에서 보드 조각을 누르면 그 칸으로 미리보기 이동
        if (game.selected && game.selected !== id && state[id].placed) {
          const cell = boardCellAt(evt);
          if (cell) { game.previewAtCell(cell[0], cell[1]); render(); return; }
        }
        game.select(id);
        render();
      });
    });
    svg.onclick = evt => {
      if (Date.now() < suppressClickUntil) return;
      if (evt.target.closest && evt.target.closest('.piece')) return;
      const cell = boardCellAt(evt);
      if (cell && game.selected) { game.previewAtCell(cell[0], cell[1]); render(); }
    };
  }

  /* 확대·회전 제스처: 보드판은 핀치 확대 + 두 손가락 비틀기/한 손가락
     드래그 회전, 보관함은 핀치 확대만(회전 없음). 탭(짧고 안 움직임)은
     기존 click 선택으로 가고, 제스처가 되면 뒤따르는 click을 막는다. */
  const pointers = new Map();
  let gestureRegion = null, gestureMoved = false, lastPinch = null, lastDragAngle = null;
  function regionAt(evt) {
    const g = evt.target.closest && evt.target.closest('.piece');
    if (g) return state[g.getAttribute('data-id')].placed ? 'board' : 'tray';
    const [px, py] = boardView.invert(...svgPoint(evt));
    return (px >= BX - 30 && px <= BX + W * CELL + 60 && py >= BY - 30 && py <= BY + H * CELL + 30)
      ? 'board' : 'tray';
  }
  function boardCenterScreen() {
    return boardView.apply(BX + W * CELL / 2, BY + H * CELL / 2);
  }
  svg.addEventListener('pointerdown', e => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      gestureRegion = regionAt(e); gestureMoved = false; lastPinch = null;
      const [cx, cy] = boardCenterScreen();
      const [px, py] = svgPoint(e);
      lastDragAngle = Math.atan2(py - cy, px - cx);
    } else if (pointers.size === 2) {
      gestureMoved = true; // 두 손가락이면 탭 아님
      lastPinch = [...pointers.values()];
    }
  });
  svg.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    const prevPt = pointers.get(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && lastPinch) {
      const curr = [...pointers.values()];
      const d = pinchDelta(lastPinch, curr);
      lastPinch = curr;
      const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
      const mid = [(d.mid.x - r.left) / r.width * vb.width, (d.mid.y - r.top) / r.height * vb.height];
      const view = gestureRegion === 'board' ? boardView : trayView;
      view.zoomAt(mid[0], mid[1], d.factor);
      if (gestureRegion === 'board') boardView.rotateAt(mid[0], mid[1], -d.angleDelta);
      render();
    } else if (pointers.size === 1 && gestureRegion === 'board') {
      const moved = Math.hypot(e.clientX - prevPt.x, e.clientY - prevPt.y);
      const [cx, cy] = boardCenterScreen();
      const [px, py] = svgPoint(e);
      const ang = Math.atan2(py - cy, px - cx);
      let da = ang - lastDragAngle;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      lastDragAngle = ang;
      if (moved > 2 || gestureMoved) {
        gestureMoved = true;
        const [fx, fy] = boardCenterScreen();
        boardView.rotateAt(fx, fy, -da);
        render();
      }
    }
  });
  function endPointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinch = null;
    if (pointers.size === 0) {
      if (gestureMoved) suppressClickUntil = Date.now() + 350;
      gestureRegion = null; gestureMoved = false;
    }
  }
  svg.addEventListener('pointerup', endPointer);
  svg.addEventListener('pointercancel', endPointer);
  svg.addEventListener('wheel', e => {
    e.preventDefault();
    const [px, py] = svgPoint(e);
    const view = regionAt(e) === 'board' ? boardView : trayView;
    view.zoomAt(px, py, Math.exp(-e.deltaY * 0.0015));
    render();
  }, { passive: false });
  const viewResetBtn = document.getElementById('viewreset');
  if (viewResetBtn) viewResetBtn.addEventListener('click', () => {
    boardView.reset(); trayView.reset(); render();
  });
  document.getElementById('confirm').addEventListener('click', () => { game.confirm(); render(); });
  document.getElementById('cancel').addEventListener('click', () => { game.cancel(); render(); });
  document.getElementById('remove').addEventListener('click', () => { game.removeSelected(); render(); });
  document.getElementById('rotate').addEventListener('click', () => { game.rotate(); render(); });
  document.getElementById('reset').addEventListener('click', () => reset());
  window.addEventListener('keydown', e => {
    if (e.key === 'r' || e.key === 'R') { game.rotate(); render(); }
    if (e.key === 'Enter') { game.confirm(); render(); }
    if (e.key === 'Escape') { game.cancel(); render(); }
  });
  // 시안용: ?demo=placed|full|preview 이면 조각을 설명서 배치 위치에 놓은 상태로 시작
  const demo = new URLSearchParams(location.search).get('demo');
  reset();
  if (demo) {
    for (const id of (demo === 'full' ? PIECES.map(p => p.id) : ['F', 'R', 'C', 'L', 'K'])) {
      const p = PIECES.find(q => q.id === id);
      state[id] = { placed: true, x: p.sol.x, y: p.sol.y, rot: p.sol.rot, locked: false };
    }
    if (demo === 'zoom') {
      const [cx, cy] = boardCenterScreen();
      boardView.zoomAt(cx, cy, 1.55);
      boardView.rotateAt(cx, cy, -0.5);
      trayView.zoomAt(TRAY_X + 160, BY + 300, 1.35);
    }
    if (demo === 'preview') {
      game.select('T');
      const t = PIECES.find(q => q.id === 'T');
      game.preview = { id: 'T', x: t.sol.x, y: t.sol.y, rot: t.sol.rot };
    }
    render();
  }
}
