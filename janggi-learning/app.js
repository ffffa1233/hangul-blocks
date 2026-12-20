(function () {
  'use strict';
  var J = window.Janggi, D = window.JanggiData, P = window.JanggiProblems;
  function $(id) { return document.getElementById(id); }
  function load(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  // 깨진 저장값(범위 밖 번호·중복·없는 문제 키)이 진도 숫자를 망치지 않게 거른다.
  var doneLessons = load('janggi-lessons', []);
  if (!Array.isArray(doneLessons)) doneLessons = [];
  doneLessons = doneLessons.filter(function (v, i) {
    return Number.isInteger(v) && v >= 0 && v < D.LESSONS.length && doneLessons.indexOf(v) === i;
  });
  var solved = load('janggi-solved', {});
  if (!solved || typeof solved !== 'object' || Array.isArray(solved)) solved = {};
  Object.keys(solved).forEach(function (key) {
    var m = /^([a-z]+)-(\d+)$/.exec(key);
    var level = m && P.LEVELS.filter(function (l) { return l.id === m[1]; })[0];
    if (!level || +m[2] >= level.count || solved[key] !== true) delete solved[key];
  });

  // ---------- 보드 렌더링 ----------
  function boardSvg() {
    var s = '<svg viewBox="0 0 900 1000" aria-hidden="true">';
    var x, y;
    for (x = 0; x < 9; x++) s += '<line x1="' + (50 + x * 100) + '" y1="50" x2="' + (50 + x * 100) + '" y2="950" stroke="#7c5a2e" stroke-width="3"/>';
    for (y = 0; y < 10; y++) s += '<line x1="50" y1="' + (50 + y * 100) + '" x2="850" y2="' + (50 + y * 100) + '" stroke="#7c5a2e" stroke-width="3"/>';
    // 궁성 대각선
    s += '<line x1="350" y1="50" x2="550" y2="250" stroke="#7c5a2e" stroke-width="3"/>';
    s += '<line x1="550" y1="50" x2="350" y2="250" stroke="#7c5a2e" stroke-width="3"/>';
    s += '<line x1="350" y1="750" x2="550" y2="950" stroke="#7c5a2e" stroke-width="3"/>';
    s += '<line x1="550" y1="750" x2="350" y2="950" stroke="#7c5a2e" stroke-width="3"/>';
    s += '<rect x="34" y="34" width="832" height="932" fill="none" stroke="#7c5a2e" stroke-width="6"/></svg>';
    return s;
  }
  function renderBoard(el, board, opts) {
    opts = opts || {};
    var targets = {};
    (opts.targets || []).forEach(function (m) { targets[m.tx + ',' + m.ty] = m; });
    var html = boardSvg();
    for (var y = 0; y < 10; y++) for (var x = 0; x < 9; x++) {
      var p = board[J.idx(x, y)];
      var cls = 'point';
      if (opts.selected && opts.selected.x === x && opts.selected.y === y) cls += ' selected';
      if (opts.lastMove && ((opts.lastMove.fx === x && opts.lastMove.fy === y) || (opts.lastMove.tx === x && opts.lastMove.ty === y))) cls += ' last';
      if (p && p.type === 'K' && opts.checkSide === p.side) cls += ' check';
      var pos = 'left:' + ((x + 0.5) / 9 * 100) + '%;top:' + ((y + 0.5) / 10 * 100) + '%';
      if (opts.onTap) {
        html += '<button type="button" class="' + cls + '" data-x="' + x + '" data-y="' + y + '" style="' + pos + '" aria-label="' + (x + 1) + '열 ' + (10 - y) + '행' + (p ? ' ' + (p.side === 'cho' ? '초' : '한') + ' ' + J.NAMES[p.type] : '') + '">';
      } else {
        // 레슨 도면은 눌러도 반응 없는 버튼 90개를 만들지 않는다.
        html += '<span class="' + cls + '" style="' + pos + '" aria-hidden="true">';
      }
      if (targets[x + ',' + y]) html += '<span class="dot' + (p ? ' capture' : '') + '"></span>';
      if (p) {
        var size = (p.type === 'K' || p.type === 'R' || p.type === 'C') ? ' big' : (p.type === 'P' || p.type === 'A') ? ' small' : '';
        html += '<span class="piece ' + p.side + size + '">' + J.HANJA[p.side][p.type] + '</span>';
      }
      html += opts.onTap ? '</button>' : '</span>';
    }
    el.innerHTML = html;
    if (opts.onTap) {
      el.querySelectorAll('.point').forEach(function (btn) {
        btn.addEventListener('click', function () { opts.onTap(+btn.dataset.x, +btn.dataset.y); });
      });
    }
  }

  // ---------- 탭 ----------
  document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('active', t === tab); });
      document.querySelectorAll('.panel').forEach(function (p) { p.classList.toggle('active', p.id === 'panel-' + tab.dataset.tab); });
    });
  });
  function updateStats() {
    $('statLessons').textContent = '학습 ' + doneLessons.length + '/' + D.LESSONS.length;
    var total = P.LEVELS.reduce(function (a, l) { return a + l.count; }, 0);
    var solvedCount = Object.keys(solved).length;
    $('statProblems').textContent = '문제 ' + solvedCount + '/' + total;
    $('statTerms').textContent = '전문용어 ' + D.TERMS.length;
    var pct = Math.min(100, Math.round(doneLessons.length / D.LESSONS.length * 100));
    $('learnProgressText').textContent = pct + '%';
    $('learnProgressBar').style.width = pct + '%';
  }

  // ---------- 학습 ----------
  function renderLessons() {
    var wrap = $('levels');
    wrap.innerHTML = '';
    D.LEVELS.forEach(function (level) {
      var sec = document.createElement('div');
      sec.className = 'level';
      sec.innerHTML = '<h2>' + level.name + '</h2><p class="desc">' + level.desc + '</p>';
      var grid = document.createElement('div');
      grid.className = 'lesson-grid';
      D.LESSONS.forEach(function (lesson, i) {
        if (lesson.level !== level.id) return;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lesson-card';
        btn.innerHTML = '<strong>' + lesson.title + '</strong>' + (doneLessons.indexOf(i) >= 0 ? ' <span class="done">완료</span>' : '');
        btn.addEventListener('click', function () { showLesson(i); });
        grid.appendChild(btn);
      });
      sec.appendChild(grid);
      wrap.appendChild(sec);
    });
    updateStats();
  }
  function showLesson(i) {
    var lesson = D.LESSONS[i];
    var el = $('lessonDetail');
    el.hidden = false;
    var html = '<h2>' + lesson.title + '</h2>';
    lesson.body.forEach(function (para) { html += '<p>' + para + '</p>'; });
    if (lesson.diagram) html += '<div class="board mini-board" id="lessonBoard"></div>';
    html += '<div class="points"><strong>핵심</strong><ul>' + lesson.points.map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ul></div>';
    html += '<p><button type="button" class="primary" id="lessonDone">' + (doneLessons.indexOf(i) >= 0 ? '완료 취소' : '읽음 표시') + '</button></p>';
    el.innerHTML = html;
    if (lesson.diagram) {
      var b = J.emptyBoard();
      lesson.diagram.forEach(function (t) { b[J.idx(t[2], t[3])] = J.piece(t[0], t[1]); });
      renderBoard($('lessonBoard'), b, {});
    }
    $('lessonDone').addEventListener('click', function () {
      var at = doneLessons.indexOf(i);
      if (at >= 0) doneLessons.splice(at, 1); else doneLessons.push(i);
      save('janggi-lessons', doneLessons);
      renderLessons(); showLesson(i);
    });
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------- 문제풀이 ----------
  var prob = { level: 'basic', index: 0, data: null, board: null, selected: null, stage: 0, finished: false };
  function renderProblemLevels() {
    var wrap = $('problemLevels');
    wrap.innerHTML = '';
    P.LEVELS.forEach(function (l) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = l.name + ' · ' + l.desc;
      if (l.id === prob.level) btn.className = 'primary';
      btn.addEventListener('click', function () { prob.level = l.id; prob.index = nextUnsolved(l.id); renderProblemLevels(); loadProblem(); });
      wrap.appendChild(btn);
    });
  }
  function nextUnsolved(level) {
    var count = P.LEVELS.filter(function (l) { return l.id === level; })[0].count;
    for (var i = 0; i < count; i++) if (!solved[level + '-' + i]) return i;
    return 0;
  }
  function loadProblem() {
    prob.data = P.generate(prob.level, prob.index);
    prob.board = P.deserialize(prob.data.pieces);
    prob.selected = null; prob.stage = 0; prob.finished = false;
    var levelName = P.LEVELS.filter(function (l) { return l.id === prob.level; })[0].name;
    $('problemTitle').textContent = levelName + ' 문제 ' + (prob.index + 1);
    $('problemGoal').textContent = prob.data.goal.text;
    setFeedback('', '');
    var count = P.LEVELS.filter(function (l) { return l.id === prob.level; })[0].count;
    var done = 0;
    for (var i = 0; i < count; i++) if (solved[prob.level + '-' + i]) done++;
    $('problemProgress').textContent = levelName + ' ' + done + '/' + count + '문제 해결';
    drawProblem();
  }
  function setFeedback(text, cls) {
    var el = $('problemFeedback');
    el.textContent = text;
    el.className = 'feedback ' + cls;
  }
  function drawProblem() {
    var targets = prob.selected ? J.legalMovesFrom(prob.board, prob.selected.x, prob.selected.y) : [];
    renderBoard($('problemBoard'), prob.board, {
      selected: prob.selected, targets: targets,
      checkSide: J.inCheck(prob.board, 'han') ? 'han' : J.inCheck(prob.board, 'cho') ? 'cho' : null,
      onTap: problemTap
    });
  }
  function problemTap(x, y) {
    if (prob.finished) return;
    var p = prob.board[J.idx(x, y)];
    if (prob.selected) {
      var move = J.legalMovesFrom(prob.board, prob.selected.x, prob.selected.y)
        .filter(function (m) { return m.tx === x && m.ty === y; })[0];
      if (move) { problemMove(move); return; }
    }
    if (p && p.side === 'cho') { prob.selected = { x: x, y: y }; drawProblem(); }
    else { prob.selected = null; drawProblem(); }
  }
  function problemMove(move) {
    var result = P.judge(prob.data, prob.board, move, prob.stage);
    prob.selected = null;
    if (!result.ok) {
      setFeedback('아쉽습니다. 다른 수를 찾아보세요.', 'bad');
      drawProblem();
      return;
    }
    if (result.done) {
      prob.board = J.applyMove(prob.board, move);
      prob.finished = true;
      solved[prob.level + '-' + prob.index] = true;
      save('janggi-solved', solved);
      setFeedback('정답입니다. ' + J.moveNotation(move), 'ok');
      updateStats();
      drawProblem();
      return;
    }
    // 외통 2수: 상대 응수 후 마무리
    prob.board = result.boardAfterReply;
    prob.stage = 1;
    setFeedback('좋습니다. 상대가 ' + J.moveNotation(result.reply) + '로 받았습니다. 이제 외통수를 두세요.', 'ok');
    drawProblem();
  }
  $('problemRetry').addEventListener('click', loadProblem);
  $('problemNext').addEventListener('click', function () {
    var count = P.LEVELS.filter(function (l) { return l.id === prob.level; })[0].count;
    prob.index = (prob.index + 1) % count;
    loadProblem();
  });
  $('problemAnswer').addEventListener('click', function () {
    if (!prob.data || prob.finished) return;
    var s = prob.data.solution;
    if (prob.stage === 1) {
      var mates = P.mateMoves(prob.board, 'cho');
      if (mates.length) s = mates[0];
    }
    setFeedback('정답 수: ' + J.moveNotation(s), '');
    prob.selected = { x: s.fx, y: s.fy };
    drawProblem();
  });

  // ---------- AI 대국 ----------
  var game = null;
  var gameSeq = 0; // AI가 생각하는 사이 새 대국·기권을 하면 예약된 AI 수를 버린다
  function newGame() {
    gameSeq++;
    game = {
      board: J.initialBoard($('arrangement').value, $('hanArrangement').value),
      choArr: $('arrangement').value, hanArr: $('hanArrangement').value,
      turn: 'cho', selected: null, history: [], over: false, lastMove: null, thinking: false
    };
    drawGame();
  }
  function drawGame() {
    var targets = game.selected ? J.legalMovesFrom(game.board, game.selected.x, game.selected.y) : [];
    renderBoard($('playBoard'), game.board, {
      selected: game.selected, targets: targets, lastMove: game.lastMove,
      checkSide: J.inCheck(game.board, game.turn) ? game.turn : null,
      onTap: gameTap
    });
    var score = J.scoreDisplay(game.board);
    $('playScore').textContent = '점수 초 ' + score.cho + ' · 한 ' + score.han + ' (한 덤 1.5 포함)';
    var list = $('moveList');
    list.innerHTML = game.history.map(function (h) { return '<li>' + (h.side === 'cho' ? '초 ' : '한 ') + J.moveNotation(h) + '</li>'; }).join('');
    list.scrollTop = list.scrollHeight;
    if (!game.over) {
      var status = game.thinking ? '한(AI)이 생각 중입니다…'
        : game.turn === 'cho' ? '초(나) 차례' + (J.inCheck(game.board, 'cho') ? ' — 장군입니다. 피하세요.' : '')
        : '한(AI) 차례';
      if (J.isBikjang(game.board)) status += ' · 빅장입니다(판정 미적용 — 궁을 비키거나 사이를 막으세요)';
      $('playStatus').textContent = status;
    }
    $('undo').disabled = game.thinking || game.history.length === 0;
    $('pass').disabled = game.over || game.thinking || game.turn !== 'cho' || J.inCheck(game.board, 'cho');
    $('resign').disabled = game.over;
  }
  function endCheck() {
    var h = game.history;
    if (h.length >= 2 && h[h.length - 1].pass && h[h.length - 2].pass) {
      var score = J.scoreDisplay(game.board);
      game.over = true;
      $('playStatus').textContent = '양쪽이 연달아 한수쉼 — 점수 판정: ' +
        (score.cho > score.han ? '초(나) 승리' : '한(AI) 승리') + ' (초 ' + score.cho + ' · 한 ' + score.han + ')';
      return true;
    }
    var st = J.gameStatus(game.board, game.turn);
    if (st.over) {
      game.over = true;
      $('playStatus').textContent = (st.winner === 'cho' ? '초(나) 승리' : '한(AI) 승리') + ' — ' + st.reason;
      return true;
    }
    return false;
  }
  function doMove(move) {
    if (game.over) return;
    game.board = J.applyMove(game.board, move);
    game.history.push(move);
    game.lastMove = move;
    game.selected = null;
    game.turn = J.other(game.turn);
    drawGame();
    if (endCheck()) { drawGame(); return; }
    if (game.turn === 'han' && !game.over) {
      game.thinking = true;
      drawGame();
      var seq = gameSeq, difficulty = +$('difficulty').value;
      setTimeout(function () {
        if (seq !== gameSeq || game.over) return; // 그 사이 새 대국·기권했으면 버린다
        var ai = J.aiMove(game.board, 'han', difficulty);
        game.thinking = false;
        if (ai) doMove(ai); else drawGame();
      }, 60);
    }
  }
  function gameTap(x, y) {
    if (game.over || game.thinking || game.turn !== 'cho') return;
    var p = game.board[J.idx(x, y)];
    if (game.selected) {
      var move = J.legalMovesFrom(game.board, game.selected.x, game.selected.y)
        .filter(function (m) { return m.tx === x && m.ty === y; })[0];
      if (move) { doMove(move); return; }
    }
    if (p && p.side === 'cho') { game.selected = { x: x, y: y }; drawGame(); }
    else { game.selected = null; drawGame(); }
  }
  $('newGame').addEventListener('click', newGame);
  // 차림을 바꾸는 것만으로 진행 중인 대국이 사라지지 않는다. 새 대국부터 적용된다.
  $('pass').addEventListener('click', function () {
    if (!game || game.over || game.thinking || game.turn !== 'cho' || J.inCheck(game.board, 'cho')) return;
    doMove(J.passMove('cho'));
  });
  $('undo').addEventListener('click', function () {
    if (!game || game.thinking || !game.history.length) return;
    var steps = game.history.length >= 2 && game.turn === 'cho' ? 2 : 1;
    var keep = game.history.slice(0, game.history.length - steps);
    var board = J.initialBoard(game.choArr, game.hanArr);
    keep.forEach(function (m) { board = J.applyMove(board, m); });
    game.board = board; game.history = keep; game.turn = 'cho';
    game.over = false; game.selected = null;
    game.lastMove = keep.length ? keep[keep.length - 1] : null;
    drawGame();
  });
  $('resign').addEventListener('click', function () {
    if (!game || game.over) return;
    gameSeq++; // AI가 생각 중이었으면 그 수를 버린다
    game.thinking = false;
    game.over = true;
    $('playStatus').textContent = '기권했습니다. 한(AI) 승리';
    drawGame();
  });

  // ---------- 용어 ----------
  function renderTerms(filter) {
    var list = D.TERMS.filter(function (t) { return !filter || t[0].indexOf(filter) >= 0 || t[1].indexOf(filter) >= 0; });
    $('termList').innerHTML = list.map(function (t) {
      return '<div class="term"><b>' + t[0] + '</b><br>' + t[1] + '</div>';
    }).join('') || '<p class="hint">찾는 용어가 없습니다.</p>';
  }
  $('termSearch').addEventListener('input', function () { renderTerms(this.value.trim()); });

  renderLessons();
  renderProblemLevels();
  loadProblem();
  newGame();
  renderTerms('');
  updateStats();
})();
