'use strict';
/* Crazy Campers 복제 퍼즐 데이터
   판: 도전 카드 격자와 실물 사진 기준 가로 6 x 세로 10 (60칸).
   아래 SOLUTION은 설명서 완성 그림(세로 판, CRAZY CAMPERS 글자 오른쪽)을
   셀 단위로 판독한 배치다. 실물 사진 전수 대조로 고친 모양:
   텐트 3x3+곰 탭(10), 통나무 1x5, 모닥불 T자, 나무꾼 V자, 바위·침낭 L자,
   낚시 연못 2x2+낚시꾼·발자국 일렬(6칸), 스컹크 N자 계단형,
   나무들 1 P자(5칸, 설명서 아래쪽 빨간 표시 조각: 나무 두 그루와
   발자국, 2줄에 3칸+2칸), 나무들 2 T자(5칸, 가로 3+줄기 2),
   카누 T자(4칸, 가로 3+발자국 줄기 1). 합계 60칸.
   완성 배치는 이 모양들로 빈틈없이 채워지는 배치를 솔버로 찾았고,
   나무들 1은 설명서 빨간 표시 위치(아래쪽 가운데)에 놓인다. */
const W = 6, H = 10;
const SOLUTION = [
  'FFRRRR',
  'FFDDTR',
  'LFDTTT',
  'LFDTTT',
  'LBDTTT',
  'LBBBSS',
  'LBSSSK',
  'WWWKKK',
  'WAAACK',
  'WAACCC',
];
const PIECE_INFO = {
  F: { name: '낚시와 연못', deco: [[0,0,'pond'],[1,1,'🐟'],[1,2,'🎣'],[1,3,'👣']] },
  R: { name: '바위와 아이', deco: [[2,0,'🌲'],[4,0,'🧒'],[5,1,'🪨']] },
  T: { name: '텐트와 곰', deco: [[4,3,'tent'],[4,1,'🐻']] },
  C: { name: '카누 든 두 사람', deco: [[4,9,'canoe'],[4,8,'👣'],[3,9,'🧑']] },
  L: { name: '통나무와 강아지', deco: [[0,4,'log'],[0,2,'🧑'],[0,3,'🐶'],[0,6,'🐻']] },
  A: { name: '나무들 1', deco: [[2,8,'🌲'],[2,9,'🌲'],[1,9,'👣'],[3,8,'👣']] },
  K: { name: '모닥불과 기타', deco: [[3,7,'🎸'],[5,7,'🔥'],[5,6,'🧒']] },
  W: { name: '나무꾼과 장작', deco: [[0,7,'🪓'],[0,9,'🪵'],[2,7,'🌲']] },
  D: { name: '침낭', deco: [[2,1,'🌲'],[2,3,'bag'],[3,1,'👣']] },
  S: { name: '스컹크와 아이', deco: [[5,5,'🦨'],[4,5,'🧒'],[2,6,'🌲'],[3,6,'🌲']] },
  B: { name: '나무들 2', deco: [[1,5,'🌲'],[2,5,'🌲'],[3,5,'👣']] },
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
    // 미리보기: 놓일 자리에 반투명 조각 + 초록/빨강 칸
    const pv = game.preview;
    if (pv) {
      const valid = game.previewValid();
      for (const [cx, cy] of cellsOf(pv.id, pv.rot))
        el('rect', { x: BX + (pv.x + cx) * CELL + 1, y: BY + (pv.y + cy) * CELL + 1,
          width: CELL - 2, height: CELL - 2, rx: 6, 'pointer-events': 'none',
          fill: valid ? 'rgba(46,204,113,.55)' : 'rgba(231,76,60,.55)' }, svg);
      const piece = PIECES.find(p => p.id === pv.id);
      const g = pieceGroup(piece, null, pv.rot);
      g.setAttribute('transform', `translate(${BX + pv.x * CELL},${BY + pv.y * CELL})`);
      g.setAttribute('opacity', '0.55');
      g.style.pointerEvents = 'none';
      svg.appendChild(g);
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
    const [px, py] = svgPoint(evt);
    const cx = Math.floor((px - BX) / CELL), cy = Math.floor((py - BY) / CELL);
    return (cx >= 0 && cx < W && cy >= 0 && cy < H) ? [cx, cy] : null;
  }
  function attachTap() {
    svg.querySelectorAll('.piece').forEach(g => {
      g.addEventListener('click', evt => {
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
      if (evt.target.closest && evt.target.closest('.piece')) return;
      const cell = boardCellAt(evt);
      if (cell && game.selected) { game.previewAtCell(cell[0], cell[1]); render(); }
    };
  }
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
      state[id] = { placed: true, x: p.sol.x, y: p.sol.y, rot: 0, locked: false };
    }
    if (demo === 'preview') {
      game.select('T');
      const t = PIECES.find(q => q.id === 'T');
      game.preview = { id: 'T', x: t.sol.x, y: t.sol.y, rot: 0 };
    }
    render();
  }
}
