// 체스 학습 앱 화면 로직
(function () {
  'use strict';
  var E = window.ChessEngine, D = window.ChessData, P = window.ChessProblems;
  // 백은 윤곽 글리프(♔-♙), 흑은 채운 글리프(♚-♟). 색이 강제 변환돼도 모양으로 구분된다.
  var GLYPH_W = { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' };
  var GLYPH_B = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  function glyphFor(type, color) { return (color === 'w' ? GLYPH_W : GLYPH_B)[type]; }
  var PIECE_KO = { k: '킹', q: '퀸', r: '룩', b: '비숍', n: '나이트', p: '폰' };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // ---------- 진행 기록 (깨진 저장값 방어) ----------
  var STORE_KEY = 'chess-learning-progress-v1';
  var progress = { lessonsDone: [], problemsSolved: {} };
  try {
    var raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (raw && Array.isArray(raw.lessonsDone)) {
      var lessonIds = D.LESSONS.map(function (l) { return l.id; });
      progress.lessonsDone = raw.lessonsDone.filter(function (x, i, arr) {
        return lessonIds.indexOf(x) >= 0 && arr.indexOf(x) === i;
      });
    }
    if (raw && raw.problemsSolved && typeof raw.problemsSolved === 'object') {
      Object.keys(P).forEach(function (lv) {
        var arr = raw.problemsSolved[lv];
        progress.problemsSolved[lv] = Array.isArray(arr)
          ? arr.filter(function (x, i) {
              return Number.isInteger(x) && x >= 0 && x < P[lv].length && arr.indexOf(x) === i;
            })
          : [];
      });
    }
  } catch (e) { /* 기본값 유지 */ }
  D.LEVELS.forEach(function (lv) {
    if (!progress.problemsSolved[lv.id]) progress.problemsSolved[lv.id] = [];
  });
  function saveProgress() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (e) { /* 무시 */ }
    renderStats();
  }
  function renderStats() {
    var solved = Object.keys(P).reduce(function (a, lv) { return a + progress.problemsSolved[lv].length; }, 0);
    var total = Object.keys(P).reduce(function (a, lv) { return a + P[lv].length; }, 0);
    $('statLessons').textContent = '학습 ' + progress.lessonsDone.length + '/' + D.LESSONS.length;
    $('statProblems').textContent = '문제 ' + solved + '/' + total;
    $('statTerms').textContent = '용어 ' + D.TERMS.length;
  }

  // ---------- 보드 컴포넌트 ----------
  // opts: {onSquare(sq)} 클릭 콜백. update(state, {orientation, selected, legalTargets, lastMove})
  function createBoard(el, opts) {
    var squares = [];
    for (var i = 0; i < 64; i++) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sq';
      btn.dataset.sq = i;
      btn.setAttribute('aria-label', E.sqName(i));
      btn.addEventListener('click', function () {
        if (opts.onSquare) opts.onSquare(parseInt(this.dataset.sq, 10));
      });
      el.appendChild(btn);
      squares.push(btn);
    }
    function update(state, view) {
      view = view || {};
      var flip = view.orientation === 'b';
      var targets = {};
      (view.legalTargets || []).forEach(function (m) { targets[m.to] = m; });
      var checkSq = -1;
      if (E.inCheck(state, state.turn)) {
        checkSq = state.board.indexOf(state.turn === 'w' ? 'K' : 'k');
      }
      for (var pos = 0; pos < 64; pos++) {
        var sq = flip ? 63 - pos : pos;
        var btn = squares[pos];
        var f = sq & 7, r = sq >> 3;
        btn.dataset.sq = sq;
        btn.setAttribute('aria-label', E.sqName(sq));
        btn.className = 'sq ' + (((f + r) % 2 === 0) ? 'light' : 'dark');
        if (view.lastMove && (view.lastMove.from === sq || view.lastMove.to === sq)) btn.classList.add('last');
        if (view.selected === sq) btn.classList.add('sel');
        if (sq === checkSq) btn.classList.add('check');
        var html = '';
        var piece = state.board[sq];
        if (piece) {
          html += '<span class="piece ' + E.colorOf(piece) + '">' + glyphFor(piece.toLowerCase(), E.colorOf(piece)) + '</span>';
        }
        if (targets[sq]) html += targets[sq].captured ? '<span class="ring"></span>' : '<span class="dot"></span>';
        // 좌표: 화면 기준 아래 행에 파일, 왼쪽 열에 랭크
        var dispF = pos & 7, dispR = pos >> 3;
        if (dispR === 7) html += '<span class="coord file">' + 'abcdefgh'[f] + '</span>';
        if (dispF === 0) html += '<span class="coord rank">' + (8 - r) + '</span>';
        btn.innerHTML = html;
      }
    }
    return { update: update };
  }

  // 승격 선택 모달: 콜백으로 'q'|'r'|'b'|'n' 전달
  var promoCallback = null;
  function askPromotion(color, cb) {
    promoCallback = cb;
    var row = $('promoRow');
    row.innerHTML = '';
    ['q', 'r', 'b', 'n'].forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = '<span class="piece ' + color + '">' + glyphFor(t, color) + '</span>';
      b.title = PIECE_KO[t];
      b.addEventListener('click', function () {
        $('promoModal').hidden = true;
        var cb = promoCallback;
        promoCallback = null;
        if (cb) cb(t);
      });
      row.appendChild(b);
    });
    $('promoModal').hidden = false;
  }
  function cancelPromotion() {
    $('promoModal').hidden = true;
    promoCallback = null;
  }
  $('promoCancel').addEventListener('click', cancelPromotion);
  $('promoModal').addEventListener('click', function (e) {
    if (e.target === $('promoModal')) cancelPromotion();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('promoModal').hidden) cancelPromotion();
  });

  // 선택/이동 공통 처리기: state와 onMove(move)를 받아 보드 클릭을 처리
  function makeMover(getState, canMove, onMove) {
    var selected = -1;
    function legalFrom(state, sq) {
      return E.legalMoves(state).filter(function (m) { return m.from === sq; });
    }
    return {
      get selected() { return selected; },
      targets: function () {
        return selected >= 0 ? legalFrom(getState(), selected) : [];
      },
      reset: function () { selected = -1; },
      click: function (sq) {
        var state = getState();
        if (!canMove()) return false;
        var piece = state.board[sq];
        if (selected >= 0) {
          var candidates = legalFrom(state, selected).filter(function (m) { return m.to === sq; });
          if (candidates.length) {
            selected = -1;
            if (candidates[0].promotion) {
              askPromotion(state.turn, function (t) {
                var m = candidates.filter(function (c) { return c.promotion === t; })[0];
                onMove(m);
              });
            } else onMove(candidates[0]);
            return true;
          }
        }
        if (piece && E.colorOf(piece) === state.turn) {
          selected = selected === sq ? -1 : sq;
          return true;
        }
        selected = -1;
        return true;
      }
    };
  }

  // ---------- 탭 ----------
  var tabs = document.querySelectorAll('.tab');
  function showTab(name) {
    tabs.forEach(function (t) { t.classList.toggle('active', t.dataset.tab === name); });
    ['learn', 'problems', 'play', 'terms'].forEach(function (n) {
      $('panel-' + n).classList.toggle('active', n === name);
    });
    window.scrollTo({ top: 0 });
  }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () { showTab(t.dataset.tab); });
  });
  $('homeBtn').addEventListener('click', function () {
    $('lessonView').hidden = true;
    $('lessonList').hidden = false;
    renderLessonList();
    showTab('learn');
  });

  // ---------- 학습 ----------
  var lessonBoard = createBoard($('lessonBoard'), {});
  var currentLesson = null;
  function renderLessonList() {
    var html = '';
    D.LEVELS.forEach(function (lv) {
      html += '<div class="level-block"><div class="level-head"><h2>' + esc(lv.name) +
        '</h2><span class="desc">' + esc(lv.desc) + '</span></div><div class="lesson-grid">';
      D.LESSONS.filter(function (l) { return l.level === lv.id; }).forEach(function (l) {
        var done = progress.lessonsDone.indexOf(l.id) >= 0;
        html += '<button type="button" class="lesson-card" data-lesson="' + l.id + '">' +
          '<span class="t">' + esc(l.title) + '</span><span class="s">' + esc(l.summary) + '</span>' +
          (done ? '<span class="done">✓ 완료</span>' : '') + '</button>';
      });
      html += '</div></div>';
    });
    $('lessonList').innerHTML = html;
    $('lessonList').querySelectorAll('[data-lesson]').forEach(function (b) {
      b.addEventListener('click', function () { openLesson(b.dataset.lesson); });
    });
  }
  function openLesson(id) {
    currentLesson = D.LESSONS.filter(function (l) { return l.id === id; })[0];
    if (!currentLesson) return;
    var lv = D.LEVELS.filter(function (x) { return x.id === currentLesson.level; })[0];
    $('lessonTitle').textContent = lv.name + ' · ' + currentLesson.title;
    $('lessonSummary').textContent = currentLesson.summary;
    $('lessonCaption').textContent = currentLesson.caption;
    $('lessonBody').innerHTML = currentLesson.body.map(function (p) {
      return '<p>' + esc(p) + '</p>';
    }).join('');
    $('lessonPoints').innerHTML = currentLesson.points.map(function (p) {
      return '<li>' + esc(p) + '</li>';
    }).join('');
    lessonBoard.update(E.parseFEN(currentLesson.fen), {});
    updateLessonDoneBtn();
    var idx = D.LESSONS.indexOf(currentLesson);
    $('lessonPrev').disabled = idx === 0;
    $('lessonNext').disabled = idx === D.LESSONS.length - 1;
    $('lessonList').hidden = true;
    $('lessonView').hidden = false;
    window.scrollTo({ top: 0 });
  }
  function updateLessonDoneBtn() {
    var done = progress.lessonsDone.indexOf(currentLesson.id) >= 0;
    $('lessonDone').textContent = done ? '✓ 완료됨 (다시 누르면 취소)' : '학습 완료로 표시';
  }
  $('lessonBack').addEventListener('click', function () {
    $('lessonView').hidden = true;
    $('lessonList').hidden = false;
    renderLessonList();
  });
  $('lessonDone').addEventListener('click', function () {
    var i = progress.lessonsDone.indexOf(currentLesson.id);
    if (i >= 0) progress.lessonsDone.splice(i, 1);
    else progress.lessonsDone.push(currentLesson.id);
    saveProgress();
    updateLessonDoneBtn();
  });
  $('lessonPrev').addEventListener('click', function () {
    var idx = D.LESSONS.indexOf(currentLesson);
    if (idx > 0) openLesson(D.LESSONS[idx - 1].id);
  });
  $('lessonNext').addEventListener('click', function () {
    var idx = D.LESSONS.indexOf(currentLesson);
    if (idx < D.LESSONS.length - 1) openLesson(D.LESSONS[idx + 1].id);
  });

  // ---------- 문제풀이 ----------
  var problem = null; // {level, index, state, stage, lastMove, solved}
  var problemBoard = createBoard($('problemBoard'), {
    onSquare: function (sq) { if (problemMover.click(sq)) renderProblem(); }
  });
  var problemMover = makeMover(
    function () { return problem.state; },
    function () { return problem && !problem.solved && !problem.waiting; },
    function (move) { problemMove(move); }
  );

  function matingMoves(state) {
    return E.legalMoves(state).filter(function (m) {
      var next = E.makeMove(state, m);
      return E.inCheck(next, 'b') && E.legalMoves(next).length === 0;
    });
  }
  // 첫 수가 강제 메이트/퀸 캡처로 이어지는지 효과로 판정
  function isForcingKey(state, move, goal) {
    var next = E.makeMove(state, move);
    var replies = E.legalMoves(next);
    if (!replies.length) return false;
    return replies.every(function (r) {
      var after = E.makeMove(next, r);
      if (goal === 'mate2') return matingMoves(after).length > 0;
      return E.legalMoves(after).some(function (w) { return w.captured === 'q'; });
    });
  }

  function loadProblem(level, index) {
    var data = P[level][index];
    problem = {
      level: level, index: index, data: data,
      state: E.parseFEN(data.fen), stage: 1, lastMove: null,
      solved: false, waiting: false
    };
    problemMover.reset();
    var lvName = D.LEVELS.filter(function (x) { return x.id === level; })[0].name;
    $('problemTitle').textContent = lvName + ' 문제 ' + (index + 1) + ' — ' + data.title;
    $('problemGoal').textContent = data.goal === 'mate1' ? '백이 한 수로 체크메이트하세요.'
      : data.goal === 'mate2' ? '백이 두 수 안에 체크메이트하세요.'
      : '백이 두 수 안에 흑 퀸을 강제로 잡으세요.';
    setFeedback('', '');
    renderProblemLevels();
    renderProblem();
  }
  function setFeedback(text, cls) {
    var el = $('problemFeedback');
    el.textContent = text;
    el.className = 'feedback' + (cls ? ' ' + cls : '');
  }
  function renderProblem() {
    problemBoard.update(problem.state, {
      selected: problemMover.selected,
      legalTargets: problemMover.targets(),
      lastMove: problem.lastMove
    });
    $('problemProgress').textContent = '푼 문제 ' + progress.problemsSolved[problem.level].length +
      ' / ' + P[problem.level].length;
  }
  function renderProblemLevels() {
    var wrap = $('problemLevels');
    wrap.innerHTML = '';
    D.LEVELS.forEach(function (lv) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (problem && problem.level === lv.id ? ' active' : '');
      b.textContent = lv.name;
      b.addEventListener('click', function () { loadProblem(lv.id, firstUnsolved(lv.id)); });
      wrap.appendChild(b);
    });
  }
  function firstUnsolved(level) {
    for (var i = 0; i < P[level].length; i++) {
      if (progress.problemsSolved[level].indexOf(i) < 0) return i;
    }
    return Math.floor(Math.random() * P[level].length);
  }
  function solveProblem(message) {
    problem.solved = true;
    if (progress.problemsSolved[problem.level].indexOf(problem.index) < 0) {
      progress.problemsSolved[problem.level].push(problem.index);
      saveProgress();
    }
    setFeedback(message, 'good');
    renderProblem();
  }
  function problemMove(move) {
    var state = problem.state;
    var san = E.moveToSAN(state, move);
    var next = E.makeMove(state, move);
    var isMate = E.inCheck(next, 'b') && E.legalMoves(next).length === 0;

    if (problem.data.goal === 'mate1' || problem.stage === 2) {
      var ok = problem.data.goal === 'winQueen'
        ? (move.captured === 'q' || isMate)
        : isMate;
      if (ok) {
        problem.state = next; problem.lastMove = move;
        solveProblem('정답입니다! ' + san + (isMate ? ' 체크메이트!' : ' 퀸을 잡았습니다.'));
      } else {
        setFeedback(san + ' — 아직 아닙니다. 다른 수를 찾아보세요.', 'bad');
        renderProblem();
      }
      return;
    }
    // 1단계 (mate2 / winQueen)
    if (isMate) {
      problem.state = next; problem.lastMove = move;
      solveProblem('정답입니다! ' + san + ' 바로 체크메이트!');
      return;
    }
    if (!isForcingKey(state, move, problem.data.goal)) {
      setFeedback(san + ' — 강제 진행이 되지 않습니다. 다른 수를 찾아보세요.', 'bad');
      renderProblem();
      return;
    }
    problem.state = next;
    problem.lastMove = move;
    problem.stage = 2;
    problem.waiting = true;
    var token = problem;
    setFeedback(san + ' 좋은 수입니다. 상대 응수를 기다리세요…', 'good');
    renderProblem();
    setTimeout(function () {
      if (problem !== token) return; // 그 사이 다른 문제로 이동함
      // 응수 선택: 합법 수가 가장 많은 응수 (가장 끈질긴 방어)
      var replies = E.legalMoves(problem.state);
      var best = null, bestCount = -1;
      replies.forEach(function (r) {
        var after = E.makeMove(problem.state, r);
        var count = E.legalMoves(after).length;
        if (count > bestCount) { bestCount = count; best = r; }
      });
      if (best) {
        problem.state = E.makeMove(problem.state, best);
        problem.lastMove = best;
      }
      problem.waiting = false;
      setFeedback(problem.data.goal === 'mate2'
        ? '이제 한 수로 체크메이트하세요.'
        : '이제 퀸을 잡으세요.', '');
      renderProblem();
    }, 550);
  }
  $('problemRetry').addEventListener('click', function () {
    loadProblem(problem.level, problem.index);
  });
  $('problemNext').addEventListener('click', function () {
    var next = firstUnsolved(problem.level);
    if (next === problem.index) next = (problem.index + 1) % P[problem.level].length;
    loadProblem(problem.level, next);
  });
  $('problemHint').addEventListener('click', function () {
    if (problem.solved) {
      setFeedback('이미 푼 문제입니다. 다음 문제로 가세요.', 'good');
      return;
    }
    if (problem.waiting) return;
    if (problem.stage === 2) {
      var finish = E.legalMoves(problem.state).filter(function (m) {
        var next = E.makeMove(problem.state, m);
        var mate = E.inCheck(next, 'b') && E.legalMoves(next).length === 0;
        return problem.data.goal === 'winQueen' ? (m.captured === 'q' || mate) : mate;
      })[0];
      if (finish) {
        setFeedback('지금 둘 수는 ' + E.moveToSAN(problem.state, finish) + ' 입니다. 직접 둬 보세요.', '');
      }
      return;
    }
    var state = E.parseFEN(problem.data.fen);
    var move = E.findMove(state, problem.data.solution);
    var san = move ? E.moveToSAN(state, move) : problem.data.solution;
    setFeedback('정답 첫 수는 ' + san + ' 입니다. 직접 둬 보세요.', '');
  });

  // ---------- AI 대국 ----------
  var game = null; // {state, history:[{state, san, move}], playerColor, level, over, orientation}
  var playBoard = createBoard($('playBoard'), {
    onSquare: function (sq) { if (playMover.click(sq)) renderPlay(); }
  });
  var playMover = makeMover(
    function () { return game.state; },
    function () {
      return game && !game.over && game.state.turn === game.playerColor && !game.thinking;
    },
    function (move) { applyPlayMove(move); maybeAiMove(); }
  );
  function newGame() {
    game = {
      state: E.initialState(),
      history: [],
      playerColor: $('playColor').value,
      level: parseInt($('playLevel').value, 10) || 2,
      over: false, thinking: false,
      orientation: $('playColor').value
    };
    playMover.reset();
    renderPlay();
    maybeAiMove();
  }
  function applyPlayMove(move) {
    var san = E.moveToSAN(game.state, move);
    game.history.push({ state: game.state, san: san, move: move });
    game.state = E.makeMove(game.state, move);
    playMover.reset();
    renderPlay();
  }
  function maybeAiMove() {
    if (!game || game.over || game.state.turn === game.playerColor) return;
    if (E.gameStatus(game.state).over) { renderPlay(); return; }
    game.thinking = true;
    renderPlay();
    var token = game;
    setTimeout(function () {
      if (game !== token) return; // 그 사이 새 대국 시작
      if (game.over || game.resigned) { // 생각하는 사이 기권함
        game.thinking = false;
        renderPlay();
        return;
      }
      var move = E.bestMove(game.state, game.level);
      game.thinking = false;
      if (move) applyPlayMove(move);
      renderPlay();
    }, 350);
  }
  function capturedHtml(state, byColor) {
    // 시작 기물 대비 사라진 상대 기물
    var start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
    var enemy = E.opp(byColor);
    var counts = { p: 0, n: 0, b: 0, r: 0, q: 0 };
    state.board.forEach(function (p) {
      if (p && E.colorOf(p) === enemy && counts[p.toLowerCase()] !== undefined) {
        counts[p.toLowerCase()]++;
      }
    });
    // 승격으로 늘어난 기물 수만큼 폰이 사라진 것은 잡힌 게 아님
    var promoted = ['q', 'r', 'b', 'n'].reduce(function (a, t) {
      return a + Math.max(0, counts[t] - start[t]);
    }, 0);
    var html = '', diff = 0;
    ['q', 'r', 'b', 'n', 'p'].forEach(function (t) {
      var missing = Math.max(0, start[t] - counts[t]);
      if (t === 'p') missing = Math.max(0, missing - promoted);
      diff += missing * E.VALUES[t];
      for (var i = 0; i < missing; i++) {
        html += '<span class="piece ' + enemy + '">' + glyphFor(t, enemy) + '</span>';
      }
    });
    return { html: html, diff: diff };
  }
  function renderPlay() {
    if (!game) return;
    var last = game.history.length ? game.history[game.history.length - 1].move : null;
    playBoard.update(game.state, {
      orientation: game.orientation,
      selected: playMover.selected,
      legalTargets: playMover.targets(),
      lastMove: last
    });
    var topColor = game.orientation === 'w' ? 'b' : 'w';
    var top = capturedHtml(game.state, topColor);
    var bottom = capturedHtml(game.state, E.opp(topColor));
    var net = Math.round((bottom.diff - top.diff) / 100);
    $('capturedTop').innerHTML = top.html + (net < 0 ? ' +' + (-net) : '');
    $('capturedBottom').innerHTML = bottom.html + (net > 0 ? ' +' + net : '');

    var status = E.gameStatus(game.state);
    var msg;
    if (game.resigned) {
      msg = '기권했습니다. AI 승리입니다.';
      game.over = true;
    } else if (status.over) {
      game.over = true;
      if (status.result === 'draw') {
        msg = '무승부입니다. (' + (status.reason === 'stalemate' ? '스테일메이트'
          : status.reason === 'fifty' ? '50수 규칙' : '기물 부족') + ')';
      } else {
        msg = (status.result === game.playerColor ? '체크메이트! 당신이 이겼습니다.'
          : '체크메이트. AI가 이겼습니다.');
      }
    } else if (game.thinking) {
      msg = 'AI가 생각 중입니다…';
    } else if (game.state.turn === game.playerColor) {
      msg = (status.check ? '체크! ' : '') + '당신 차례입니다. 기물을 눌러 이동하세요.';
    } else {
      msg = 'AI 차례입니다.';
    }
    var el = $('playStatus');
    el.textContent = msg;
    el.className = 'feedback' + (game.over && !game.resigned && status.result === game.playerColor ? ' good' : '');

    var items = [];
    for (var i = 0; i < game.history.length; i += 2) {
      var pair = game.history[i].san + (game.history[i + 1] ? '　' + game.history[i + 1].san : '');
      items.push('<li>' + esc(pair) + '</li>');
    }
    $('moveList').innerHTML = items.join('');
    $('moveList').scrollTop = $('moveList').scrollHeight;
    $('playUndo').disabled = game.history.length === 0 || game.thinking;
    $('playResign').disabled = !!game.over;
  }
  $('playNew').addEventListener('click', newGame);
  $('playLevel').addEventListener('change', function () {
    if (game) game.level = parseInt($('playLevel').value, 10) || 2;
  });
  $('playUndo').addEventListener('click', function () {
    if (!game || game.thinking || !game.history.length) return;
    // 내 차례가 될 때까지 되돌리기 (보통 2수)
    do {
      var prev = game.history.pop();
      game.state = prev.state;
    } while (game.history.length && game.state.turn !== game.playerColor);
    game.over = false;
    game.resigned = false;
    playMover.reset();
    renderPlay();
    maybeAiMove(); // 흑으로 첫 AI 수만 무른 경우 AI가 다시 두게
  });
  $('playResign').addEventListener('click', function () {
    if (!game || game.over) return;
    game.resigned = true;
    renderPlay();
  });
  $('playFlip').addEventListener('click', function () {
    if (!game) return;
    game.orientation = E.opp(game.orientation);
    renderPlay();
  });

  // ---------- 용어 ----------
  var termCategory = '전체';
  function renderTermFilters() {
    var cats = ['전체'];
    D.TERMS.forEach(function (t) { if (cats.indexOf(t.category) < 0) cats.push(t.category); });
    var wrap = $('termFilters');
    wrap.innerHTML = '';
    cats.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (termCategory === c ? ' active' : '');
      b.textContent = c;
      b.addEventListener('click', function () { termCategory = c; renderTermFilters(); renderTerms(); });
      wrap.appendChild(b);
    });
  }
  function renderTerms() {
    var q = $('termSearch').value.trim().toLowerCase();
    var list = D.TERMS.filter(function (t) {
      if (termCategory !== '전체' && t.category !== termCategory) return false;
      if (!q) return true;
      return (t.term + ' ' + t.en + ' ' + t.desc).toLowerCase().indexOf(q) >= 0;
    });
    $('termCount').textContent = list.length + '개 용어';
    $('termList').innerHTML = list.map(function (t) {
      return '<div class="term-card"><span class="cat">' + esc(t.category) + '</span>' +
        '<span class="t">' + esc(t.term) + '</span><span class="en">' + esc(t.en) + '</span>' +
        '<p>' + esc(t.desc) + '</p></div>';
    }).join('') || '<p class="hint">검색 결과가 없습니다.</p>';
  }
  $('termSearch').addEventListener('input', renderTerms);

  // ---------- 초기화 ----------
  renderStats();
  renderLessonList();
  loadProblem('basic', firstUnsolved('basic'));
  newGame();
  renderTermFilters();
  renderTerms();
})();
