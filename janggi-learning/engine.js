// 장기 엔진: 규칙, 수 생성, AI (브라우저/Node 공용)
// 좌표: x 0~8 (왼쪽→오른쪽), y 0~9 (위=한, 아래=초). 진영: 'cho'(초, 아래) / 'han'(한, 위)
(function (root) {
  'use strict';
  var W = 9, H = 10;
  var VALUES = { K: 1000, R: 13, C: 7, H: 5, E: 3, A: 3, P: 2 };
  var NAMES = { K: '궁', A: '사', E: '상', H: '마', R: '차', C: '포', P: '졸' };
  var HANJA = {
    cho: { K: '楚', A: '士', E: '象', H: '馬', R: '車', C: '包', P: '卒' },
    han: { K: '漢', A: '士', E: '象', H: '馬', R: '車', C: '包', P: '兵' }
  };
  function idx(x, y) { return y * W + x; }
  function inBoard(x, y) { return x >= 0 && x < W && y >= 0 && y < H; }
  function palaceOf(side) { return side === 'han' ? { x0: 3, x1: 5, y0: 0, y1: 2 } : { x0: 3, x1: 5, y0: 7, y1: 9 }; }
  function inPalace(side, x, y) { var p = palaceOf(side); return x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1; }
  function palaceCenter(side) { return side === 'han' ? { x: 4, y: 1 } : { x: 4, y: 8 }; }
  // 궁성 대각선 연결 여부 (두 칸이 궁성 안에서 대각선으로 이어지는가)
  function palaceDiag(side, x1, y1, x2, y2) {
    if (!inPalace(side, x1, y1) || !inPalace(side, x2, y2)) return false;
    if (Math.abs(x1 - x2) !== Math.abs(y1 - y2)) return false;
    var c = palaceCenter(side);
    // 대각선은 궁성 중심을 지나는 X자 두 줄뿐이다.
    // 변의 가운데 점(예: 궁성 위쪽 가운데)은 X자 위에 있지 않으므로
    // 모서리와 대각선으로 이어지지 않는다.
    function onLine(x, y, sign) { return (x - c.x) === sign * (y - c.y); }
    return (onLine(x1, y1, 1) && onLine(x2, y2, 1)) ||
           (onLine(x1, y1, -1) && onLine(x2, y2, -1));
  }
  function emptyBoard() { return new Array(W * H).fill(null); }
  function cloneBoard(b) { return b.slice(); }
  function piece(side, type) { return { side: side, type: type }; }
  function other(side) { return side === 'cho' ? 'han' : 'cho'; }

  // 차림 이름은 자기 진영에서 볼 때 왼쪽부터 마·상 네 기물의 순서를 읽은 것이다.
  // 예: 마상상마(안상)는 왼쪽부터 마-상-상-마, 상마마상(바깥상)은 상-마-마-상.
  var ARRANGEMENTS = {
    '마상마상': ['H', 'E', 'H', 'E'], '상마상마': ['E', 'H', 'E', 'H'],
    '마상상마': ['H', 'E', 'E', 'H'], '상마마상': ['E', 'H', 'H', 'E']
  };
  function initialBoard(choArr, hanArr) {
    choArr = ARRANGEMENTS[choArr] || ARRANGEMENTS['마상마상'];
    hanArr = ARRANGEMENTS[hanArr] || ARRANGEMENTS['상마상마'];
    var b = emptyBoard();
    function backRank(side, y, seq) {
      var row = ['R', null, null, 'A', null, 'A', null, null, 'R'];
      // 자기 왼쪽부터의 자리: 초는 화면 왼쪽부터, 한은 화면 오른쪽부터가 자기 왼쪽이다.
      var slots = side === 'cho' ? [1, 2, 6, 7] : [7, 6, 2, 1];
      slots.forEach(function (x, i) { row[x] = seq[i]; });
      for (var x = 0; x < 9; x++) if (row[x]) b[idx(x, y)] = piece(side, row[x]);
    }
    backRank('han', 0, hanArr);
    backRank('cho', 9, choArr);
    b[idx(4, 1)] = piece('han', 'K');
    b[idx(4, 8)] = piece('cho', 'K');
    [1, 7].forEach(function (x) { b[idx(x, 2)] = piece('han', 'C'); b[idx(x, 7)] = piece('cho', 'C'); });
    [0, 2, 4, 6, 8].forEach(function (x) { b[idx(x, 3)] = piece('han', 'P'); b[idx(x, 6)] = piece('cho', 'P'); });
    return b;
  }

  // 의사합법수 (자기 궁이 장군 상태가 되는 수 포함)
  function pseudoMoves(board, x, y) {
    var p = board[idx(x, y)]; if (!p) return [];
    var moves = [];
    function add(tx, ty) {
      if (!inBoard(tx, ty)) return false;
      var t = board[idx(tx, ty)];
      if (t && t.side === p.side) return false;
      moves.push({ fx: x, fy: y, tx: tx, ty: ty, piece: p.type, side: p.side, capture: t ? t.type : null });
      return !t;
    }
    var dirs4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    var i, d, nx, ny;
    if (p.type === 'K' || p.type === 'A') {
      for (i = 0; i < 4; i++) { nx = x + dirs4[i][0]; ny = y + dirs4[i][1]; if (inPalace(p.side, nx, ny)) add(nx, ny); }
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (dd) {
        nx = x + dd[0]; ny = y + dd[1];
        if (inPalace(p.side, nx, ny) && palaceDiag(p.side, x, y, nx, ny)) add(nx, ny);
      });
    } else if (p.type === 'P') {
      var fwd = p.side === 'cho' ? -1 : 1;
      add(x, y + fwd); add(x - 1, y); add(x + 1, y);
      // 상대 궁성 안에서만 전진 대각선도 가능 (자기 궁성에서는 대각선 불가)
      [-1, 1].forEach(function (dx) {
        nx = x + dx; ny = y + fwd;
        var foe = other(p.side);
        if (inPalace(foe, nx, ny) && palaceDiag(foe, x, y, nx, ny)) add(nx, ny);
      });
    } else if (p.type === 'H' || p.type === 'E') {
      // 마: 직선 1점 뒤 바깥쪽 대각선 1점 (도착점은 직선 방향 2, 옆 방향 1)
      // 상: 직선 1점 뒤 바깥쪽 대각선 2점 (도착점은 직선 방향 3, 옆 방향 2)
      // 멱: 직선 첫 점이 막히면 그 방향의 두 도착점 모두 못 가고,
      //     상은 대각선 첫 점(직선 방향 2, 옆 방향 1)이 막혀도 그 도착점으로 못 간다.
      dirs4.forEach(function (dd) {
        var bx = x + dd[0], by = y + dd[1];
        if (!inBoard(bx, by) || board[idx(bx, by)]) return; // 직선 멱 막힘
        var px = dd[1], py = dd[0]; // 직선 방향에 수직인 단위 벡터
        [-1, 1].forEach(function (s) {
          if (p.type === 'H') {
            add(x + dd[0] * 2 + px * s, y + dd[1] * 2 + py * s);
          } else {
            var mx = x + dd[0] * 2 + px * s, my = y + dd[1] * 2 + py * s;
            if (!inBoard(mx, my) || board[idx(mx, my)]) return; // 대각선 멱 막힘
            add(x + dd[0] * 3 + px * s * 2, y + dd[1] * 3 + py * s * 2);
          }
        });
      });
    } else if (p.type === 'R' || p.type === 'C') {
      var lines = dirs4.map(function (dd) { return { dx: dd[0], dy: dd[1], diag: false }; });
      // 궁성 대각선 방향 추가
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (dd) {
        ['cho', 'han'].forEach(function (s) {
          if (inPalace(s, x, y) && palaceDiag(s, x, y, x + dd[0], y + dd[1])) lines.push({ dx: dd[0], dy: dd[1], diag: true, palace: s });
        });
      });
      lines.forEach(function (ln) {
        var screen = false;
        nx = x; ny = y;
        while (true) {
          nx += ln.dx; ny += ln.dy;
          if (!inBoard(nx, ny)) break;
          if (ln.diag && !inPalace(ln.palace, nx, ny)) break;
          var t = board[idx(nx, ny)];
          if (p.type === 'R') {
            if (!add(nx, ny)) break;
          } else {
            if (!screen) {
              if (t) { if (t.type === 'C') break; screen = true; } // 포는 포를 넘어갈 수 없음
            } else {
              if (!t) { moves.push({ fx: x, fy: y, tx: nx, ty: ny, piece: 'C', side: p.side, capture: null }); }
              else {
                if (t.side !== p.side && t.type !== 'C') moves.push({ fx: x, fy: y, tx: nx, ty: ny, piece: 'C', side: p.side, capture: t.type });
                break;
              }
            }
          }
        }
      });
    }
    return moves;
  }
  function findKing(board, side) {
    for (var i = 0; i < board.length; i++) { var p = board[i]; if (p && p.side === side && p.type === 'K') return { x: i % W, y: Math.floor(i / W) }; }
    return null;
  }
  // (x,y)가 bySide 기물에 공격받는지. 전체 기물의 수를 생성하는 대신
  // 차·포는 목표점에서 줄을 거슬러 보고, 마·상·졸·궁·사는 닿을 수 있는
  // 후보 칸의 기물만 의사합법수로 확인한다(멱·궁성 규칙은 그 확인이 보장).
  function isAttacked(board, x, y, bySide) {
    var target = board[idx(x, y)];
    if (target && target.side === bySide) return false; // 자기 기물 자리는 공격 대상이 아니다
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    ['cho', 'han'].forEach(function (s) {
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (dd) {
        if (inPalace(s, x, y) && palaceDiag(s, x, y, x + dd[0], y + dd[1])) {
          dirs.push([dd[0], dd[1], s]);
        }
      });
    });
    for (var i = 0; i < dirs.length; i++) {
      var dx = dirs[i][0], dy = dirs[i][1], palace = dirs[i][2];
      var nx = x, ny = y, screen = false;
      while (true) {
        nx += dx; ny += dy;
        if (!inBoard(nx, ny)) break;
        if (palace && !inPalace(palace, nx, ny)) break;
        var t = board[idx(nx, ny)];
        if (!t) continue;
        if (!screen) {
          if (t.side === bySide && t.type === 'R') return true;
          if (t.type === 'C') break; // 포는 포의 다리가 될 수 없어 줄이 막힌다
          screen = true;
        } else {
          if (t.side === bySide && t.type === 'C' && !(target && target.type === 'C')) return true; // 포는 포를 잡지 못한다
          break;
        }
      }
    }
    // 마·상·졸·궁·사 후보 칸 (도착점 기준 역방향 오프셋)
    var cand = [];
    [[1, 2], [1, -2], [-1, 2], [-1, -2], [2, 1], [2, -1], [-2, 1], [-2, -1]]
      .forEach(function (o) { cand.push([x + o[0], y + o[1], 'H']); });
    [[2, 3], [2, -3], [-2, 3], [-2, -3], [3, 2], [3, -2], [-3, 2], [-3, -2]]
      .forEach(function (o) { cand.push([x + o[0], y + o[1], 'E']); });
    [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
      .forEach(function (o) {
        cand.push([x + o[0], y + o[1], 'P']);
        cand.push([x + o[0], y + o[1], 'K']);
        cand.push([x + o[0], y + o[1], 'A']);
      });
    for (var j = 0; j < cand.length; j++) {
      var cx = cand[j][0], cy = cand[j][1];
      if (!inBoard(cx, cy)) continue;
      var p = board[idx(cx, cy)];
      if (!p || p.side !== bySide || p.type !== cand[j][2]) continue;
      var ms = pseudoMoves(board, cx, cy);
      for (var k = 0; k < ms.length; k++) if (ms[k].tx === x && ms[k].ty === y) return true;
    }
    return false;
  }
  // 빅장: 두 궁이 같은 세로줄에서 사이에 기물 없이 마주 보는 상태
  function isBikjang(board) {
    var cho = findKing(board, 'cho'), han = findKing(board, 'han');
    if (!cho || !han || cho.x !== han.x) return false;
    for (var y = han.y + 1; y < cho.y; y++) if (board[idx(cho.x, y)]) return false;
    return true;
  }
  // 한수쉼: 장군을 받지 않았을 때 차례를 넘기는 합법적인 선택
  function passMove(side) {
    return { pass: true, fx: -1, fy: -1, tx: -1, ty: -1, piece: null, side: side, capture: null };
  }
  function inCheck(board, side) {
    var k = findKing(board, side); if (!k) return true;
    return isAttacked(board, k.x, k.y, other(side));
  }
  function applyMove(board, m) {
    var b = cloneBoard(board);
    if (m.pass) return b;
    b[idx(m.tx, m.ty)] = b[idx(m.fx, m.fy)];
    b[idx(m.fx, m.fy)] = null;
    return b;
  }
  function legalMoves(board, side) {
    var out = [];
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var p = board[idx(x, y)];
      if (!p || p.side !== side) continue;
      pseudoMoves(board, x, y).forEach(function (m) {
        if (m.capture === 'K') return; // 궁을 직접 잡는 수는 두지 않음(외통으로 종료)
        var b = applyMove(board, m);
        if (!inCheck(b, side)) out.push(m);
      });
    }
    return out;
  }
  function legalMovesFrom(board, x, y) {
    var p = board[idx(x, y)]; if (!p) return [];
    return pseudoMoves(board, x, y).filter(function (m) {
      return m.capture !== 'K' && !inCheck(applyMove(board, m), p.side);
    });
  }
  function gameStatus(board, sideToMove) {
    var moves = legalMoves(board, sideToMove);
    var check = inCheck(board, sideToMove);
    // 둘 수가 없어도 장군이 아니면 한수쉼을 할 수 있어 패배가 아니다.
    if (moves.length === 0 && check) return { over: true, winner: other(sideToMove), reason: '외통수', check: check };
    return { over: false, check: check, moveCount: moves.length, canPass: !check, bikjang: isBikjang(board) };
  }
  function materialScore(board, side) {
    var s = 0;
    board.forEach(function (p) { if (p) s += (p.side === side ? 1 : -1) * (VALUES[p.type] || 0); });
    return s;
  }
  // 한(후수) 덤 1.5점 관례를 점수 표시에 반영
  function scoreDisplay(board) {
    var cho = 0, han = 1.5;
    board.forEach(function (p) { if (!p || p.type === 'K') return; if (p.side === 'cho') cho += VALUES[p.type]; else han += VALUES[p.type]; });
    return { cho: cho, han: han };
  }
  function evaluate(board, side) {
    var s = materialScore(board, side) * 10;
    // 졸 전진 보너스, 차/포 중앙 파일 보너스 (가벼운 위치 평가)
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var p = board[idx(x, y)]; if (!p || p.type === 'K') continue;
      var v = 0;
      if (p.type === 'P') v = (p.side === 'cho' ? (6 - y) : (y - 3)) * 0.6;
      if ((p.type === 'R' || p.type === 'C') && x === 4) v += 0.5;
      if (p.type === 'H' && x >= 2 && x <= 6 && y >= 2 && y <= 7) v += 0.4;
      s += (p.side === side ? 1 : -1) * v;
    }
    return s;
  }
  function orderMoves(moves) {
    return moves.sort(function (a, b) { return (VALUES[b.capture] || 0) - (VALUES[a.capture] || 0); });
  }
  function negamax(board, side, depth, alpha, beta) {
    var moves = orderMoves(legalMoves(board, side));
    if (moves.length === 0) {
      if (inCheck(board, side)) return -100000 - depth; // 외통
      if (depth === 0) return evaluate(board, side);
      return -negamax(board, other(side), depth - 1, -beta, -alpha); // 한수쉼
    }
    if (depth === 0) return evaluate(board, side);
    var best = -Infinity;
    for (var i = 0; i < moves.length; i++) {
      var sc = -negamax(applyMove(board, moves[i]), other(side), depth - 1, -beta, -alpha);
      if (sc > best) best = sc;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }
  // difficulty: 1 쉬움(깊이1+실수), 2 보통(깊이2), 3 어려움(깊이3)
  function aiMove(board, side, difficulty, rng) {
    rng = rng || Math.random;
    var moves = orderMoves(legalMoves(board, side));
    if (!moves.length) return inCheck(board, side) ? null : passMove(side);
    var depth = difficulty >= 3 ? 3 : difficulty === 2 ? 2 : 1;
    var scored = moves.map(function (m) {
      return { m: m, sc: -negamax(applyMove(board, m), other(side), depth - 1, -Infinity, Infinity) };
    }).sort(function (a, b) { return b.sc - a.sc; });
    if (difficulty <= 1 && scored.length > 3 && rng() < 0.45) {
      var pool = scored.slice(0, Math.min(8, scored.length));
      return pool[Math.floor(rng() * pool.length)].m;
    }
    var top = scored.filter(function (s) { return s.sc === scored[0].sc; });
    return top[Math.floor(rng() * top.length)].m;
  }
  function moveNotation(m) {
    if (m.pass) return '한수쉼';
    // 좌표는 왼쪽 아래를 (1,1)로 본다
    return NAMES[m.piece] + '(' + (m.fx + 1) + ',' + (10 - m.fy) + ')→(' + (m.tx + 1) + ',' + (10 - m.ty) + ')' + (m.capture ? ' ×' + NAMES[m.capture] : '');
  }
  function seededRng(seed) {
    var s = seed >>> 0 || 1;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  var api = {
    W: W, H: H, VALUES: VALUES, NAMES: NAMES, HANJA: HANJA, ARRANGEMENTS: ARRANGEMENTS,
    idx: idx, inBoard: inBoard, inPalace: inPalace, emptyBoard: emptyBoard, piece: piece, other: other,
    initialBoard: initialBoard, pseudoMoves: pseudoMoves, legalMoves: legalMoves, legalMovesFrom: legalMovesFrom,
    applyMove: applyMove, inCheck: inCheck, isAttacked: isAttacked, isBikjang: isBikjang, passMove: passMove, findKing: findKing, gameStatus: gameStatus,
    materialScore: materialScore, scoreDisplay: scoreDisplay, evaluate: evaluate, aiMove: aiMove,
    moveNotation: moveNotation, seededRng: seededRng, cloneBoard: cloneBoard
  };
  root.Janggi = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
