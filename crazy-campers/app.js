'use strict';
/* Crazy Campers 복제 퍼즐 데이터
   판: 도전 카드 격자와 실물 사진 기준 가로 6 x 세로 10 (60칸).
   아래 SOLUTION은 설명서 완성 그림(세로 판, CRAZY CAMPERS 글자 오른쪽)을
   셀 단위로 판독한 배치다. 조각 모양은 이 셀 지도에서 도출했으므로
   설명서 배치가 빈틈없이 채워진다. 실물 사진 대조: 텐트 3x3+곰 탭(10),
   통나무 1x5, 모닥불 T자, 나무꾼·바위·카누·스컹크 L자, 낚시 P자,
   침낭 U자(나무·발자국 발), 나무 조각 6칸/4칸. */
const W = 6, H = 10;
const SOLUTION = [
  'FFRRRR',
  'FFTTTR',
  'LFTTTC',
  'LATTTC',
  'LAATCC',
  'LKAAAC',
  'LKKKSS',
  'WKBDDS',
  'WBBBDS',
  'WWWDDS',
];
const PIECE_INFO = {
  F: { name: '낚시와 연못', deco: [[0,0,'pond'],[1,1,'🐟'],[1,2,'🎣']] },
  R: { name: '바위와 아이', deco: [[2,0,'🌲'],[4,0,'🧒'],[5,1,'🪨']] },
  T: { name: '텐트와 곰', deco: [[3,2,'tent'],[3,4,'🐻']] },
  C: { name: '카누 든 두 사람', deco: [[5,3,'canoe'],[4,4,'🧑']] },
  L: { name: '통나무와 강아지', deco: [[0,4,'log'],[0,2,'🧑'],[0,3,'🐶'],[0,6,'🐻']] },
  A: { name: '나무들 1', deco: [[2,4,'🌲'],[4,5,'🌲']] },
  K: { name: '모닥불과 기타', deco: [[1,6,'🎸'],[2,6,'🔥'],[3,6,'🧒']] },
  W: { name: '나무꾼과 장작', deco: [[0,7,'🪓'],[0,9,'🪵'],[2,9,'🌲']] },
  D: { name: '침낭', deco: [[3,7,'🌲'],[4,8,'bag']] },
  S: { name: '스컹크와 아이', deco: [[4,6,'🌲'],[5,6,'🧒'],[5,8,'🦨']] },
  B: { name: '나무들 2', deco: [[2,8,'🌲']] },
};
function solutionCells() {
  const map = {};
  SOLUTION.forEach((row, y) => [...row].forEach((ch, x) => {
    (map[ch] = map[ch] || []).push([x, y]);
  }));
  return map;
}
const SOL = solutionCells();
const PIECES = Object.keys(PIECE_INFO).map(id => {
  const cells = SOL[id];
  const minX = Math.min(...cells.map(c => c[0]));
  const minY = Math.min(...cells.map(c => c[1]));
  return {
    id, name: PIECE_INFO[id].name,
    cells: cells.map(([x, y]) => [x - minX, y - minY]),
    sol: { x: minX, y: minY, rot: 0 },
    deco: PIECE_INFO[id].deco.map(([x, y, t]) => [x - minX, y - minY, t]),
  };
});
function rotateCells(cells, rot) {
  let cur = cells;
  for (let i = 0; i < (rot % 4); i++) cur = cur.map(([x, y]) => [y, -x]);
  const minX = Math.min(...cur.map(c => c[0]));
  const minY = Math.min(...cur.map(c => c[1]));
  return cur.map(([x, y]) => [x - minX, y - minY]);
}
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

/* 공통 게임 상태: 3D(scene3d.js)와 2.5D 폴백(init2D)이 같은 로직을 쓴다 */
function createGame() {
  const state = {};
  const byId = Object.fromEntries(PIECES.map(p => [p.id, p]));
  let selected = null;
  function cellsOf(id, rot) { return rotateCells(byId[id].cells, rot); }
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
    for (const p of PIECES) state[p.id] = { placed: false, x: 0, y: 0, rot: 0, locked: false };
  }
  function rotate(id) {
    id = id || selected;
    if (!id || state[id].locked) return false;
    selected = id;
    const nr = (state[id].rot + 1) % 4;
    if (state[id].placed) {
      const { x, y, rot } = state[id];
      state[id].placed = false;
      if (canPlace(id, x, y, nr)) state[id] = { placed: true, x, y, rot: nr, locked: false };
      else { state[id] = { placed: true, x, y, rot, locked: false }; return false; }
    } else state[id].rot = nr;
    return true;
  }
  return {
    state, cellsOf, canPlace, reset, rotate,
    get selected() { return selected; }, set selected(v) { selected = v; },
    placedCount: () => PIECES.filter(p => state[p.id].placed).length,
  };
}

if (typeof module !== 'undefined') {
  module.exports = { W, H, SOLUTION, PIECES, SOL, rotateCells, placementsFor, solve, createGame };
}
if (typeof document !== 'undefined') {
  window.CC = { W, H, PIECES, createGame, init2D };
}

function init2D() {
  const svg = document.getElementById('scene');
  const NS = 'http://www.w3.org/2000/svg';
  const CELL = 44, BX = 30, BY = 26;           // 판 원점(px, viewBox 기준)
  const TRAY_X = BX + W * CELL + 62;           // 조각 보관 영역
  const game = createGame();
  const state = game.state; // id -> {placed, x, y, rot, locked}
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
  function pieceGroup(piece, scale) {
    const g = el('g', { class: 'piece', 'data-id': piece.id });
    const cells = cellsOf(piece.id, state[piece.id].rot);
    for (const [x, y] of cells)
      el('rect', { x: x * CELL + 1.5, y: y * CELL + 1.5, width: CELL - 3, height: CELL - 3, rx: 7,
        fill: state[piece.id].locked ? '#b98d55' : '#cfa66e',
        stroke: game.selected === piece.id ? '#ff7a1a' : '#8a6a3f', 'stroke-width': game.selected === piece.id ? 4 : 2 }, g);
    const dg = el('g', { transform: `rotate(${state[piece.id].rot * 90})` }, g);
    // 장식은 원래 방향 좌표로 그리되 조각 회전에 맞춰 함께 돌린다
    const orig = piece.cells;
    const rotCells = cells;
    const minOx = Math.min(...orig.map(c => c[0])), minOy = Math.min(...orig.map(c => c[1]));
    // 회전 변환: 원래 셀 중심 -> 회전된 셀 중심
    const mapPt = ([x, y]) => {
      let px = x, py = y;
      for (let i = 0; i < state[piece.id].rot; i++) { const t = px; px = py; py = -t; }
      return [px, py];
    };
    const mapped = orig.map(mapPt);
    const mMinX = Math.min(...mapped.map(c => c[0])), mMinY = Math.min(...mapped.map(c => c[1]));
    const inner = el('g', {}, g);
    for (const [dx, dy, t] of piece.deco) {
      const [mx, my] = mapPt([dx, dy]);
      const holder = el('g', { transform: `translate(${(mx - mMinX - dx) * CELL},${(my - mMinY - dy) * CELL}) rotate(${state[piece.id].rot * 90} ${(dx + .5) * CELL} ${(dy + .5) * CELL})` }, inner);
      decoSVG(holder, { deco: [[dx, dy, t]] });
    }
    g.style.cursor = state[piece.id].locked ? 'default' : 'grab';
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
    // 판 테두리
    el('rect', { x: BX - 22, y: BY - 20, width: W * CELL + 74, height: H * CELL + 40, rx: 34, fill: '#b98d55', stroke: '#8a6a3f', 'stroke-width': 3 }, svg);
    el('rect', { x: BX, y: BY, width: W * CELL, height: H * CELL, fill: '#d9b57e', stroke: '#8a6a3f', 'stroke-width': 2 }, svg);
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++)
      el('circle', { cx: BX + (x + .5) * CELL, cy: BY + (y + .5) * CELL, r: 3.2, fill: '#a37c46' }, svg);
    for (const [tx, ty] of [[BX - 12, BY - 8], [BX + W * CELL + 34, BY - 8], [BX - 12, BY + H * CELL + 6], [BX + W * CELL + 34, BY + H * CELL + 6]]) {
      const t = el('text', { x: tx, y: ty + 10, 'text-anchor': 'middle', 'font-size': 30 }, svg); t.textContent = '🌲';
    }
    const title = el('text', { x: BX + W * CELL + 38, y: BY + H * CELL / 2, 'text-anchor': 'middle',
      'font-size': 21, 'font-weight': 'bold', fill: '#5d3d17', 'letter-spacing': 3,
      transform: `rotate(90 ${BX + W * CELL + 38} ${BY + H * CELL / 2})` }, svg);
    title.textContent = 'CRAZY CAMPERS';
    // 놓인 조각
    for (const p of PIECES) if (state[p.id].placed) {
      const g = pieceGroup(p);
      g.setAttribute('transform', `translate(${BX + state[p.id].x * CELL},${BY + state[p.id].y * CELL})`);
      svg.appendChild(g);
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
      svg.appendChild(g);
      const label = el('text', { x: tx + 78, y: ty + 124, 'text-anchor': 'middle', 'font-size': 13, fill: 'currentColor' }, svg);
      label.textContent = p.name;
    });
    const placedCount = PIECES.filter(p => state[p.id].placed).length;
    document.getElementById('status').textContent =
      placedCount === PIECES.length ? '🎉 완성! 캠핑장이 다 찼어요.' : `${placedCount} / ${PIECES.length} 조각 배치`;
    document.getElementById('status').className = placedCount === PIECES.length ? 'done' : '';
    attachDrag();
  }
  function svgPoint(evt) {
    const r = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    return [(evt.clientX - r.left) / r.width * vb.width, (evt.clientY - r.top) / r.height * vb.height];
  }
  function attachDrag() {
    svg.querySelectorAll('.piece').forEach(g => {
      g.addEventListener('pointerdown', evt => {
        const id = g.getAttribute('data-id');
        if (state[id].locked) return;
        evt.preventDefault();
        game.selected = id;
        const wasPlaced = state[id].placed;
        const orig = { ...state[id] };
        if (wasPlaced) state[id].placed = false;
        render();
        // 드래그용 복제 그룹
        const piece = PIECES.find(p => p.id === id);
        const drag = pieceGroup(piece);
        drag.style.pointerEvents = 'none';
        drag.setAttribute('opacity', '0.92');
        svg.appendChild(drag);
        const cells = cellsOf(id, state[id].rot);
        const mw = Math.max(...cells.map(c => c[0])) + 1, mh = Math.max(...cells.map(c => c[1])) + 1;
        const move = e => {
          const [px, py] = svgPoint(e);
          drag.setAttribute('transform', `translate(${px - mw * CELL / 2},${py - mh * CELL / 2})`);
        };
        move(evt);
        const up = e => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          const [px, py] = svgPoint(e);
          const gx = Math.round((px - mw * CELL / 2 - BX) / CELL);
          const gy = Math.round((py - mh * CELL / 2 - BY) / CELL);
          if (canPlace(id, gx, gy, state[id].rot)) {
            state[id] = { placed: true, x: gx, y: gy, rot: state[id].rot, locked: false };
          } else if (wasPlaced && canPlace(id, orig.x, orig.y, orig.rot)) {
            state[id] = orig;
          } else {
            state[id].placed = false;
          }
          render();
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      });
      g.addEventListener('dblclick', () => rotateSelected(g.getAttribute('data-id')));
    });
  }
  function rotateSelected(id) { game.rotate(id); render(); }
  document.getElementById('rotate').addEventListener('click', () => rotateSelected());
  document.getElementById('reset').addEventListener('click', () => reset());
  window.addEventListener('keydown', e => { if (e.key === 'r' || e.key === 'R') rotateSelected(); });
  // 시안용: ?demo=placed|full 이면 조각을 설명서 배치 위치에 놓은 상태로 시작
  const demo = new URLSearchParams(location.search).get('demo');
  reset();
  if (demo) {
    for (const id of (demo === 'full' ? PIECES.map(p => p.id) : ['F', 'R', 'C', 'L', 'K'])) {
      const p = PIECES.find(q => q.id === id);
      state[id] = { placed: true, x: p.sol.x, y: p.sol.y, rot: 0, locked: false };
    }
    render();
  }
}
