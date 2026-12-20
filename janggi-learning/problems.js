// 장기 문제 생성기: 시드 기반 절차 생성 + 엔진 검증 (정답 유일성/목표 달성 판정)
// 판정은 저장된 정답과의 일치가 아니라 목표 달성 여부로 한다.
(function (root) {
  'use strict';
  var J = root.Janggi || (typeof require !== 'undefined' ? require('./engine.js') : null);
  var LEVELS = [
    { id: 'basic', name: '기초', count: 120, desc: '장군 걸기와 기물 잡기' },
    { id: 'beginner', name: '초급', count: 120, desc: '외통수 1수' },
    { id: 'intermediate', name: '중급', count: 120, desc: '외통수 2수' },
    { id: 'advanced', name: '고급', count: 120, desc: '수비 기물이 많은 외통수 2수' }
  ];
  function mateMoves(board, side) {
    return J.legalMoves(board, side).filter(function (m) {
      var nb = J.applyMove(board, m);
      return J.inCheck(nb, J.other(side)) && J.legalMoves(nb, J.other(side)).length === 0;
    });
  }
  function checkingMoves(board, side) {
    return J.legalMoves(board, side).filter(function (m) {
      return J.inCheck(J.applyMove(board, m), J.other(side));
    });
  }
  // 장군을 거는 첫 수로 2수 외통이 되는 수들
  function mate2FirstMoves(board, side) {
    var foe = J.other(side);
    return checkingMoves(board, side).filter(function (m) {
      var nb = J.applyMove(board, m);
      var replies = J.legalMoves(nb, foe);
      if (!replies.length) return false; // 1수 외통은 제외
      return replies.every(function (r) { return mateMoves(J.applyMove(nb, r), side).length > 0; });
    });
  }
  function randomPosition(rng, nAttack, nDefend, attackTypes, defendTypes) {
    var b = J.emptyBoard();
    var kx = 3 + Math.floor(rng() * 3), ky = Math.floor(rng() * 3);
    b[J.idx(kx, ky)] = J.piece('han', 'K');
    b[J.idx(4, 8)] = J.piece('cho', 'K');
    // 실제 대국에서 나올 수 있는 배치만 만든다:
    // 사는 궁성 안에만, 기물 개수는 실제 보유 수(차·포·마·상·사 각 2, 졸 5) 이내,
    // 한의 병은 뒤로 못 가므로 시작 줄(y=3)보다 뒤(y<3)에 두지 않는다.
    var LIMIT = { K: 1, A: 2, E: 2, H: 2, R: 2, C: 2, P: 5 };
    function place(n, side, types, yMax) {
      var placed = 0, guard = 0;
      while (placed < n && guard++ < 80) {
        var counts = {};
        b.forEach(function (p) { if (p && p.side === side) counts[p.type] = (counts[p.type] || 0) + 1; });
        var usable = types.filter(function (t) { return (counts[t] || 0) < LIMIT[t]; });
        if (!usable.length) break;
        var type = usable[Math.floor(rng() * usable.length)];
        var x, y;
        if (type === 'A') { // 사는 궁성 안에서만
          x = 3 + Math.floor(rng() * 3);
          y = side === 'han' ? Math.floor(rng() * 3) : 7 + Math.floor(rng() * 3);
        } else if (side === 'han' && type === 'P') {
          x = Math.floor(rng() * 9); y = 3 + Math.floor(rng() * Math.max(1, yMax - 3));
        } else {
          x = Math.floor(rng() * 9); y = Math.floor(rng() * yMax);
        }
        if (b[J.idx(x, y)]) continue;
        b[J.idx(x, y)] = J.piece(side, type);
        placed++;
      }
    }
    place(nAttack, 'cho', attackTypes, 6);
    place(nDefend, 'han', defendTypes, 5);
    return b;
  }
  function serialize(board) {
    var out = [];
    board.forEach(function (p, i) { if (p) out.push([p.side, p.type, i % 9, Math.floor(i / 9)]); });
    return out;
  }
  function deserialize(list) {
    var b = J.emptyBoard();
    list.forEach(function (t) { b[J.idx(t[2], t[3])] = J.piece(t[0], t[1]); });
    return b;
  }
  function generate(levelId, index) {
    var levelIdx = LEVELS.findIndex(function (l) { return l.id === levelId; });
    if (levelIdx < 0) levelIdx = 0;
    var rng = J.seededRng(1000003 * (levelIdx + 1) + index * 7919 + 17);
    for (var attempt = 0; attempt < 20000; attempt++) {
      var board, goal, solutions;
      if (levelId === 'basic') {
        var captureMode = index % 2 === 1;
        board = randomPosition(rng, 2 + Math.floor(rng() * 2), 2 + Math.floor(rng() * 2), ['R', 'C', 'H', 'P'], ['R', 'C', 'H', 'E', 'P']);
        if (J.inCheck(board, 'han') || J.inCheck(board, 'cho') || J.isBikjang(board)) continue; // 시작부터 빅장인 배치는 제외
        if (captureMode) {
          var caps = J.legalMoves(board, 'cho').filter(function (m) { return m.capture; });
          if (!caps.length) continue;
          var best = Math.max.apply(null, caps.map(function (m) { return J.VALUES[m.capture]; }));
          if (best < 5) continue;
          solutions = caps.filter(function (m) { return J.VALUES[m.capture] === best; });
          if (solutions.length !== 1) continue;
          goal = { type: 'capture', value: best, text: '가장 값진 기물을 잡으세요' };
        } else {
          solutions = checkingMoves(board, 'cho');
          if (solutions.length !== 1) continue;
          if (mateMoves(board, 'cho').length) continue;
          goal = { type: 'check', text: '장군을 거는 수를 찾으세요' };
        }
      } else if (levelId === 'beginner') {
        board = randomPosition(rng, 2 + Math.floor(rng() * 3), Math.floor(rng() * 3), ['R', 'C', 'H', 'P', 'E'], ['A', 'P', 'H', 'E']);
        if (J.inCheck(board, 'han') || J.inCheck(board, 'cho') || J.isBikjang(board)) continue; // 시작부터 빅장인 배치는 제외
        solutions = mateMoves(board, 'cho');
        if (solutions.length !== 1) continue;
        goal = { type: 'mate1', text: '한 수로 외통수를 두세요' };
      } else {
        var advanced = levelId === 'advanced';
        board = randomPosition(rng, advanced ? 4 : 3 + Math.floor(rng() * 2), advanced ? 3 + Math.floor(rng() * 2) : 1 + Math.floor(rng() * 3),
          ['R', 'C', 'H', 'P'], ['A', 'P', 'H', 'E', 'R']);
        if (J.inCheck(board, 'han') || J.inCheck(board, 'cho') || J.isBikjang(board)) continue; // 시작부터 빅장인 배치는 제외
        if (mateMoves(board, 'cho').length) continue;
        solutions = mate2FirstMoves(board, 'cho');
        if (solutions.length !== 1) continue;
        if (advanced) {
          var replies = J.legalMoves(J.applyMove(board, solutions[0]), 'han');
          if (replies.length < 2) continue;
        }
        goal = { type: 'mate2', text: '장군을 걸어 두 수 안에 외통수를 두세요' };
      }
      return {
        level: levelId, index: index, pieces: serialize(board), goal: goal,
        solution: solutions[0], side: 'cho'
      };
    }
    throw new Error('문제 생성 실패: ' + levelId + ' ' + index);
  }
  // 목표 달성 판정. stage: mate2의 첫 수(0)/마무리 수(1)
  function judge(problem, board, move, stage) {
    var nb = J.applyMove(board, move);
    var g = problem.goal;
    if (g.type === 'check') return { ok: J.inCheck(nb, 'han'), done: J.inCheck(nb, 'han') };
    if (g.type === 'capture') {
      var ok = !!move.capture && J.VALUES[move.capture] >= g.value;
      return { ok: ok, done: ok };
    }
    if (g.type === 'mate1') {
      var mate = J.inCheck(nb, 'han') && J.legalMoves(nb, 'han').length === 0;
      return { ok: mate, done: mate };
    }
    if (g.type === 'mate2') {
      if (stage === 0) {
        var forcing = mate2FirstMoves(board, 'cho').some(function (m) {
          return m.fx === move.fx && m.fy === move.fy && m.tx === move.tx && m.ty === move.ty;
        });
        if (!forcing) return { ok: false, done: false };
        var replies = J.legalMoves(nb, 'han');
        // 상대 응수는 가장 오래 버티는(응수 수가 많은) 쪽을 고른다
        replies.sort(function (a, b2) {
          return J.legalMoves(J.applyMove(nb, b2), 'cho').length - J.legalMoves(J.applyMove(nb, a), 'cho').length;
        });
        return { ok: true, done: false, reply: replies[0], boardAfterReply: J.applyMove(nb, replies[0]) };
      }
      var mate2 = J.inCheck(nb, 'han') && J.legalMoves(nb, 'han').length === 0;
      return { ok: mate2, done: mate2 };
    }
    return { ok: false, done: false };
  }
  var api = { LEVELS: LEVELS, generate: generate, judge: judge, mateMoves: mateMoves, mate2FirstMoves: mate2FirstMoves, serialize: serialize, deserialize: deserialize };
  root.JanggiProblems = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
