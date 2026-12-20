// 체스 엔진: 완전한 규칙(캐슬링·앙파상·프로모션·체크/메이트/스테일메이트),
// 합법 수 생성, 평가, 알파베타 AI. 브라우저 전역 + Node 모듈 겸용.
// 보드 인덱스: 0=a8, 7=h8, 56=a1, 63=h1. 백 기물은 대문자, 흑은 소문자.
(function (global) {
  'use strict';

  var START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  var VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

  // 기물-위치 점수표 (백 기준, a8부터). 흑은 상하 반전해 사용.
  var PST = {
    p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10,
        5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5,
        5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40,
        -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
        -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30,
        -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10,
        -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
        -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10,
        -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5,
        -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
        -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10,
        -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5,
        -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
        -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
        -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10,
        20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
  };

  function isWhite(p) { return p && p === p.toUpperCase(); }
  function colorOf(p) { return isWhite(p) ? 'w' : 'b'; }
  function opp(c) { return c === 'w' ? 'b' : 'w'; }
  function fileOf(i) { return i & 7; }
  function rankOf(i) { return 8 - (i >> 3); } // 1..8
  function sqName(i) { return 'abcdefgh'[fileOf(i)] + rankOf(i); }
  function sqIndex(name) {
    var f = 'abcdefgh'.indexOf(name[0]);
    var r = parseInt(name[1], 10);
    return (8 - r) * 8 + f;
  }

  function parseFEN(fen) {
    var parts = fen.trim().split(/\s+/);
    var rows = parts[0].split('/');
    var board = new Array(64).fill(null);
    for (var r = 0; r < 8; r++) {
      var f = 0;
      var row = rows[r] || '';
      for (var c = 0; c < row.length; c++) {
        var ch = row[c];
        if (/\d/.test(ch)) f += parseInt(ch, 10);
        else { board[r * 8 + f] = ch; f++; }
      }
    }
    return {
      board: board,
      turn: parts[1] === 'b' ? 'b' : 'w',
      castling: parts[2] && parts[2] !== '-' ? parts[2] : '',
      ep: parts[3] && parts[3] !== '-' ? sqIndex(parts[3]) : -1,
      halfmove: parseInt(parts[4] || '0', 10) || 0,
      fullmove: parseInt(parts[5] || '1', 10) || 1
    };
  }

  function toFEN(s) {
    var out = [];
    for (var r = 0; r < 8; r++) {
      var empty = 0, row = '';
      for (var f = 0; f < 8; f++) {
        var p = s.board[r * 8 + f];
        if (!p) empty++;
        else { if (empty) { row += empty; empty = 0; } row += p; }
      }
      if (empty) row += empty;
      out.push(row);
    }
    return out.join('/') + ' ' + s.turn + ' ' + (s.castling || '-') + ' ' +
      (s.ep >= 0 ? sqName(s.ep) : '-') + ' ' + s.halfmove + ' ' + s.fullmove;
  }

  function initialState() { return parseFEN(START_FEN); }

  var KNIGHT_D = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
  var KING_D = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  var ROOK_D = [[1,0],[-1,0],[0,1],[0,-1]];
  var BISHOP_D = [[1,1],[1,-1],[-1,1],[-1,-1]];

  // sq 칸이 byColor 기물에게 공격받는가
  function isAttacked(board, sq, byColor) {
    var f = fileOf(sq), r = sq >> 3, i, df, dr, nf, nr, p;
    // 폰: 백 폰은 아래쪽(행+1)에서 위로 공격
    var pawnRow = byColor === 'w' ? r + 1 : r - 1;
    if (pawnRow >= 0 && pawnRow < 8) {
      var pawn = byColor === 'w' ? 'P' : 'p';
      if (f > 0 && board[pawnRow * 8 + f - 1] === pawn) return true;
      if (f < 7 && board[pawnRow * 8 + f + 1] === pawn) return true;
    }
    var knight = byColor === 'w' ? 'N' : 'n';
    for (i = 0; i < 8; i++) {
      nf = f + KNIGHT_D[i][0]; nr = r + KNIGHT_D[i][1];
      if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8 && board[nr * 8 + nf] === knight) return true;
    }
    var king = byColor === 'w' ? 'K' : 'k';
    for (i = 0; i < 8; i++) {
      nf = f + KING_D[i][0]; nr = r + KING_D[i][1];
      if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8 && board[nr * 8 + nf] === king) return true;
    }
    var sliders = [
      [ROOK_D, byColor === 'w' ? 'RQ' : 'rq'],
      [BISHOP_D, byColor === 'w' ? 'BQ' : 'bq']
    ];
    for (var sIdx = 0; sIdx < 2; sIdx++) {
      var dirs = sliders[sIdx][0], pieces = sliders[sIdx][1];
      for (i = 0; i < 4; i++) {
        df = dirs[i][0]; dr = dirs[i][1];
        nf = f + df; nr = r + dr;
        while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
          p = board[nr * 8 + nf];
          if (p) { if (pieces.indexOf(p) >= 0) return true; break; }
          nf += df; nr += dr;
        }
      }
    }
    return false;
  }

  function kingSquare(board, color) {
    var k = color === 'w' ? 'K' : 'k';
    for (var i = 0; i < 64; i++) if (board[i] === k) return i;
    return -1;
  }
  function inCheck(state, color) {
    var ks = kingSquare(state.board, color);
    return ks >= 0 && isAttacked(state.board, ks, opp(color));
  }

  function pseudoMoves(state) {
    var board = state.board, turn = state.turn, moves = [];
    function add(from, to, extra) {
      var m = { from: from, to: to, piece: board[from], captured: board[to] || null };
      if (extra) for (var k in extra) m[k] = extra[k];
      moves.push(m);
    }
    for (var i = 0; i < 64; i++) {
      var p = board[i];
      if (!p || colorOf(p) !== turn) continue;
      var f = fileOf(i), r = i >> 3, type = p.toLowerCase(), j, nf, nr, to, target;
      if (type === 'p') {
        var dir = turn === 'w' ? -1 : 1;
        var startRow = turn === 'w' ? 6 : 1;
        var promoRow = turn === 'w' ? 0 : 7;
        var oneR = r + dir;
        if (oneR >= 0 && oneR < 8 && !board[oneR * 8 + f]) {
          to = oneR * 8 + f;
          if (oneR === promoRow) ['q','r','b','n'].forEach(function (pr) { add(i, to, { promotion: pr }); });
          else add(i, to);
          var twoR = r + dir * 2;
          if (r === startRow && !board[twoR * 8 + f]) add(i, twoR * 8 + f, { doublePush: true });
        }
        [-1, 1].forEach(function (df) {
          nf = f + df; nr = r + dir;
          if (nf < 0 || nf > 7 || nr < 0 || nr > 7) return;
          to = nr * 8 + nf;
          target = board[to];
          if (target && colorOf(target) !== turn) {
            if (nr === promoRow) ['q','r','b','n'].forEach(function (pr) { add(i, to, { promotion: pr }); });
            else add(i, to);
          } else if (!target && to === state.ep) {
            add(i, to, { epCapture: true, captured: turn === 'w' ? 'p' : 'P' });
          }
        });
      } else if (type === 'n' || type === 'k') {
        var dirs = type === 'n' ? KNIGHT_D : KING_D;
        for (j = 0; j < 8; j++) {
          nf = f + dirs[j][0]; nr = r + dirs[j][1];
          if (nf < 0 || nf > 7 || nr < 0 || nr > 7) continue;
          to = nr * 8 + nf; target = board[to];
          if (!target || colorOf(target) !== turn) add(i, to);
        }
        if (type === 'k') addCastling(state, i, add);
      } else {
        var sdirs = type === 'r' ? ROOK_D : type === 'b' ? BISHOP_D : KING_D;
        for (j = 0; j < sdirs.length; j++) {
          nf = f + sdirs[j][0]; nr = r + sdirs[j][1];
          while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
            to = nr * 8 + nf; target = board[to];
            if (!target) add(i, to);
            else { if (colorOf(target) !== turn) add(i, to); break; }
            nf += sdirs[j][0]; nr += sdirs[j][1];
          }
        }
      }
    }
    return moves;
  }

  function addCastling(state, kingSq, add) {
    var board = state.board, turn = state.turn;
    var home = turn === 'w' ? 60 : 4; // e1 / e8
    if (kingSq !== home) return;
    var enemy = opp(turn);
    if (isAttacked(board, home, enemy)) return;
    var rights = turn === 'w' ? ['K', 'Q'] : ['k', 'q'];
    // 킹사이드: f,g 비어 있고 공격받지 않음, h에 룩
    if (state.castling.indexOf(rights[0]) >= 0 &&
        !board[home + 1] && !board[home + 2] &&
        board[home + 3] === (turn === 'w' ? 'R' : 'r') &&
        !isAttacked(board, home + 1, enemy) && !isAttacked(board, home + 2, enemy)) {
      add(home, home + 2, { castle: 'K' });
    }
    // 퀸사이드: d,c,b 비어 있고 d,c 공격받지 않음, a에 룩
    if (state.castling.indexOf(rights[1]) >= 0 &&
        !board[home - 1] && !board[home - 2] && !board[home - 3] &&
        board[home - 4] === (turn === 'w' ? 'R' : 'r') &&
        !isAttacked(board, home - 1, enemy) && !isAttacked(board, home - 2, enemy)) {
      add(home, home - 2, { castle: 'Q' });
    }
  }

  function makeMove(state, m) {
    var board = state.board.slice();
    var piece = board[m.from];
    var turn = state.turn;
    board[m.from] = null;
    if (m.epCapture) board[m.to + (turn === 'w' ? 8 : -8)] = null;
    board[m.to] = m.promotion
      ? (turn === 'w' ? m.promotion.toUpperCase() : m.promotion)
      : piece;
    if (m.castle === 'K') { board[m.to - 1] = board[m.to + 1]; board[m.to + 1] = null; }
    if (m.castle === 'Q') { board[m.to + 1] = board[m.to - 2]; board[m.to - 2] = null; }

    var castling = state.castling;
    function drop(ch) { castling = castling.replace(ch, ''); }
    if (piece === 'K') { drop('K'); drop('Q'); }
    if (piece === 'k') { drop('k'); drop('q'); }
    // 룩이 움직이거나 잡히면 해당 권리 소멸
    var rookRights = { 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };
    if (rookRights[m.from]) drop(rookRights[m.from]);
    if (rookRights[m.to]) drop(rookRights[m.to]);

    return {
      board: board,
      turn: opp(turn),
      castling: castling,
      ep: m.doublePush ? (m.from + m.to) / 2 : -1,
      halfmove: (piece.toLowerCase() === 'p' || m.captured) ? 0 : state.halfmove + 1,
      fullmove: state.fullmove + (turn === 'b' ? 1 : 0)
    };
  }

  function legalMoves(state) {
    return pseudoMoves(state).filter(function (m) {
      var next = makeMove(state, m);
      return !inCheck(next, state.turn);
    });
  }

  function gameStatus(state) {
    var moves = legalMoves(state);
    var check = inCheck(state, state.turn);
    if (moves.length === 0) {
      if (check) return { over: true, result: opp(state.turn), reason: 'checkmate' };
      return { over: true, result: 'draw', reason: 'stalemate' };
    }
    if (state.halfmove >= 100) return { over: true, result: 'draw', reason: 'fifty' };
    // 기물 부족 무승부 (K vs K, K+마이너 vs K, 같은 색 칸 비숍끼리 K+B vs K+B)
    var pieces = state.board.filter(Boolean).map(function (p) { return p.toLowerCase(); });
    var nonKing = pieces.filter(function (p) { return p !== 'k'; });
    var sameColorBishops = false;
    if (nonKing.length === 2 && nonKing[0] === 'b' && nonKing[1] === 'b') {
      var bishopSq = [];
      state.board.forEach(function (p, i) {
        if (p && p.toLowerCase() === 'b') bishopSq.push({ sq: i, color: colorOf(p) });
      });
      sameColorBishops = bishopSq.length === 2 && bishopSq[0].color !== bishopSq[1].color &&
        ((fileOf(bishopSq[0].sq) + (bishopSq[0].sq >> 3)) % 2) ===
        ((fileOf(bishopSq[1].sq) + (bishopSq[1].sq >> 3)) % 2);
    }
    if (nonKing.length === 0 || sameColorBishops ||
        (nonKing.length === 1 && (nonKing[0] === 'b' || nonKing[0] === 'n'))) {
      return { over: true, result: 'draw', reason: 'material' };
    }
    return { over: false, check: check, moves: moves };
  }

  function perft(state, depth) {
    if (depth === 0) return 1;
    var moves = legalMoves(state), nodes = 0;
    for (var i = 0; i < moves.length; i++) nodes += perft(makeMove(state, moves[i]), depth - 1);
    return nodes;
  }

  function moveToUCI(m) {
    return sqName(m.from) + sqName(m.to) + (m.promotion || '');
  }
  function findMove(state, uci) {
    var moves = legalMoves(state);
    for (var i = 0; i < moves.length; i++) if (moveToUCI(moves[i]) === uci) return moves[i];
    return null;
  }

  function moveToSAN(state, m) {
    if (m.castle === 'K') return withSuffix(state, m, 'O-O');
    if (m.castle === 'Q') return withSuffix(state, m, 'O-O-O');
    var type = m.piece.toLowerCase();
    var san = '';
    if (type === 'p') {
      if (m.captured) san += 'abcdefgh'[fileOf(m.from)] + 'x';
      san += sqName(m.to);
      if (m.promotion) san += '=' + m.promotion.toUpperCase();
    } else {
      san += type.toUpperCase();
      // 같은 기물이 같은 칸으로 갈 수 있으면 구분 표기
      var others = legalMoves(state).filter(function (o) {
        return o.to === m.to && o.from !== m.from && o.piece === m.piece;
      });
      if (others.length) {
        var sameFile = others.some(function (o) { return fileOf(o.from) === fileOf(m.from); });
        var sameRank = others.some(function (o) { return rankOf(o.from) === rankOf(m.from); });
        if (!sameFile) san += 'abcdefgh'[fileOf(m.from)];
        else if (!sameRank) san += rankOf(m.from);
        else san += sqName(m.from);
      }
      if (m.captured) san += 'x';
      san += sqName(m.to);
    }
    return withSuffix(state, m, san);
  }
  function withSuffix(state, m, san) {
    var next = makeMove(state, m);
    if (inCheck(next, next.turn)) san += legalMoves(next).length === 0 ? '#' : '+';
    return san;
  }

  // 백 기준 평가 (양수면 백 유리)
  function evaluate(state) {
    var score = 0;
    for (var i = 0; i < 64; i++) {
      var p = state.board[i];
      if (!p) continue;
      var type = p.toLowerCase();
      if (isWhite(p)) score += VALUES[type] + PST[type][i];
      else score -= VALUES[type] + PST[type][(7 - (i >> 3)) * 8 + (i & 7)];
    }
    return score;
  }

  function orderMoves(moves) {
    return moves.sort(function (a, b) {
      var sa = (a.captured ? VALUES[a.captured.toLowerCase()] * 10 - VALUES[a.piece.toLowerCase()] / 10 : 0) +
        (a.promotion ? 900 : 0);
      var sb = (b.captured ? VALUES[b.captured.toLowerCase()] * 10 - VALUES[b.piece.toLowerCase()] / 10 : 0) +
        (b.promotion ? 900 : 0);
      return sb - sa;
    });
  }

  var MATE = 100000;
  var searchNodes = 0, NODE_LIMIT = 40000; // 캡처 많은 국면에서 화면이 오래 멈추지 않게
  function search(state, depth, alpha, beta, ply) {
    if (++searchNodes > NODE_LIMIT) return (state.turn === 'w' ? 1 : -1) * evaluate(state);
    if (depth === 0) return quiesce(state, alpha, beta, ply);
    var moves = orderMoves(legalMoves(state));
    if (moves.length === 0) {
      if (inCheck(state, state.turn)) return -MATE + ply;
      return 0;
    }
    if (state.halfmove >= 100) return 0;
    var best = -Infinity;
    for (var i = 0; i < moves.length; i++) {
      var score = -search(makeMove(state, moves[i]), depth - 1, -beta, -alpha, ply + 1);
      if (score > best) best = score;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }
  function quiesce(state, alpha, beta, ply) {
    if (++searchNodes > NODE_LIMIT) return (state.turn === 'w' ? 1 : -1) * evaluate(state);
    var standPat = (state.turn === 'w' ? 1 : -1) * evaluate(state);
    if (ply > 8) return standPat;
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    var captures = orderMoves(legalMoves(state).filter(function (m) { return m.captured || m.promotion; }));
    for (var i = 0; i < captures.length; i++) {
      // 델타 가지치기: 잡아도 alpha에 한참 못 미치면 건너뜀 (캡처 많은 국면에서 탐색 폭발 방지)
      if (!captures[i].promotion && captures[i].captured &&
          standPat + VALUES[captures[i].captured.toLowerCase()] + 200 < alpha) continue;
      var score = -quiesce(makeMove(state, captures[i]), -beta, -alpha, ply + 1);
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  // 난이도: 1=쉬움(깊이1+실수), 2=보통(깊이2), 3=어려움(깊이3)
  function bestMove(state, level, rng) {
    rng = rng || Math.random;
    searchNodes = 0;
    var moves = orderMoves(legalMoves(state));
    if (!moves.length) return null;
    var depth = level === 1 ? 1 : level === 2 ? 2 : 3;
    var scored = moves.map(function (m) {
      return { move: m, score: -search(makeMove(state, m), depth - 1, -Infinity, Infinity, 1) };
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    if (level === 1) {
      // 쉬움: 최선과 250점 이내 수 중 무작위, 가끔 더 큰 실수
      var pool = scored.filter(function (s) { return s.score >= scored[0].score - 250; });
      if (rng() < 0.15) pool = scored.slice(0, Math.min(scored.length, 8));
      return pool[Math.floor(rng() * pool.length)].move;
    }
    if (level === 2) {
      var near = scored.filter(function (s) { return s.score >= scored[0].score - 40; });
      return near[Math.floor(rng() * near.length)].move;
    }
    return scored[0].move;
  }

  var api = {
    START_FEN: START_FEN, VALUES: VALUES,
    parseFEN: parseFEN, toFEN: toFEN, initialState: initialState,
    isAttacked: isAttacked, inCheck: inCheck, legalMoves: legalMoves,
    makeMove: makeMove, gameStatus: gameStatus, perft: perft,
    moveToUCI: moveToUCI, findMove: findMove, moveToSAN: moveToSAN,
    evaluate: evaluate, bestMove: bestMove, sqName: sqName, sqIndex: sqIndex,
    colorOf: colorOf, opp: opp
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.ChessEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
