(function () {
  'use strict';
  var L = window.SudokuLogic;
  var $ = function (id) { return document.getElementById(id); };

  // ---------- 고정 앱 높이 (스크롤 시 판 크기 흔들림 방지) ----------
  // 주소창이 나타났다 사라지면 뷰포트 높이만 바뀐다. 그때마다 셸 높이를
  // 다시 재면 판이 줄었다 늘었다 하므로, 너비가 바뀔 때(회전/창 크기)만
  // 다시 잰다. 짧은 화면/한 화면 맞춤 판정도 이 고정 높이를 쓴다.
  var appW = 0;
  function measureAppHeight() {
    var w = window.innerWidth;
    if (!L.shouldUpdateAppHeight(appW, w)) return;
    appW = w;
    var h = window.innerHeight;
    var root = document.documentElement;
    root.style.setProperty('--app-h', h + 'px');
    root.classList.toggle('app-short', h <= 780);
    root.classList.toggle('app-fit', h >= 600);
  }
  measureAppHeight();
  window.addEventListener('resize', measureAppHeight);
  window.addEventListener('orientationchange', function () {
    appW = 0; // 회전 직후 너비가 아직 옛 값일 수 있어 다음 resize에서 재측정
    setTimeout(measureAppHeight, 60);
  });

  var state = {
    mode: 'solo',            // solo | duel | code | online
    difficulty: 'medium',
    seed: null,
    code: null,
    puzzle: null,
    solution: null,
    players: [],
    helpMode: 'nohint',      // current game: nohint | hint
    paused: false,
    over: false,
    timerId: null,
    startStamp: 0,     // wall-clock game start (timer is timestamp-based)
    pausedMs: 0,       // accumulated paused time
    pauseStamp: 0      // when the current pause began (0 = running)
  };

  var DIFF_LABEL = { easy: '하', medium: '중', hard: '상', master: '마스터' };
  try {
    var savedDiff = localStorage.getItem('sudoku-difficulty');
    // toString 같은 프로토타입 키가 난이도로 통과하지 않게 화이트리스트로 검사
    if (['easy', 'medium', 'hard', 'master'].indexOf(savedDiff) >= 0) state.difficulty = savedDiff;
  } catch (e) {}
  function renderDiffRow() {
    Array.prototype.forEach.call($('diffRow').children, function (b) {
      b.classList.toggle('selected', b.dataset.diff === state.difficulty);
    });
  }
  var HINTS = 3;

  // ---------- 힌트 모드 설정 (기본 노힌트, localStorage 저장) ----------
  function loadHelpPref() {
    try { return L.normalizeHelpMode(localStorage.getItem('sudoku-help-mode')); }
    catch (e) { return 'nohint'; }
  }
  var helpPref = loadHelpPref();
  function isHintMode() { return state.helpMode === 'hint'; }
  function helpLabel() { return L.helpModeLabel(state.helpMode); }
  function renderHelpRow() {
    Array.prototype.forEach.call($('helpRow').children, function (b) {
      b.classList.toggle('selected', b.dataset.help === helpPref);
    });
  }

  // ---------- 기록 ----------
  function bestKey(diff, helpMode) { return 'sudoku-best-' + diff + '-' + helpMode; }
  function getBest(diff, helpMode) {
    try {
      var v = localStorage.getItem(bestKey(diff, helpMode));
      if (!v && helpMode === 'hint') v = localStorage.getItem('sudoku-best-' + diff); // 옛 기록은 힌트 방식
      if (!v) return null;
      var rec = JSON.parse(v);
      // 모양이 깨진 기록은 없는 것으로 본다. 안 그러면 NaN:NaN으로 표시되고
      // 새 기록과 비교가 항상 false라 영원히 갱신되지 않는다.
      if (!rec || typeof rec !== 'object' || !isFinite(rec.seconds) ||
          rec.seconds <= 0 || rec.seconds > 86400) return null;
      return rec;
    } catch (e) { return null; }
  }
  function setBest(diff, helpMode, rec) {
    try { localStorage.setItem(bestKey(diff, helpMode), JSON.stringify(rec)); } catch (e) {}
  }
  function renderBestLine() {
    var parts = [];
    ['easy', 'medium', 'hard', 'master'].forEach(function (d) {
      var b = getBest(d, helpPref);
      parts.push(DIFF_LABEL[d] + ' ' + (b ? L.formatTime(b.seconds) : '기록 없음'));
    });
    $('bestLine').textContent = '최고 기록 (' + L.helpModeLabel(helpPref) + ') · ' + parts.join(' · ');
  }

  // ---------- 플레이어 ----------
  function makePlayer(name, cls) {
    return {
      name: name, cls: cls,
      values: state.puzzle.slice(),
      notes: Array.from({ length: 81 }, function () { return new Set(); }),
      hintedCells: new Set(),
      selected: -1,
      noteMode: false,
      mistakes: 0,
      hintsLeft: HINTS,
      hintsUsed: 0,
      seconds: 0,
      finished: false,
      finishSeconds: null,
      els: null
    };
  }

  function correctCount(p) {
    var n = 0;
    for (var i = 0; i < 81; i++) if (p.values[i] === state.solution[i]) n++;
    return n;
  }
  function isComplete(p) { return correctCount(p) === 81; }
  function filledCount(p) {
    var n = 0;
    for (var i = 0; i < 81; i++) if (p.values[i] !== 0) n++;
    return n;
  }
  // 노힌트에서는 정답 개수가 새지 않도록 채운 칸 수로 진행률을 센다.
  function progressCount(p) { return isHintMode() ? correctCount(p) : filledCount(p); }
  function statsText(p) {
    var t = L.formatTime(p.finishSeconds != null ? p.finishSeconds : p.seconds);
    if (isHintMode()) t += ' · 실수 ' + p.mistakes + '번 · 힌트 ' + p.hintsUsed + '번';
    return t + ' · ' + helpLabel();
  }

  // ---------- 화면 전환 ----------
  function showHome() {
    stopTimer();
    if (online.room) leaveOnline(false);
    state.over = false; state.paused = false;
    $('pauseOverlay').hidden = true;
    $('gameScreen').hidden = true;
    $('readyScreen').hidden = true;
    $('lobbyScreen').hidden = true;
    $('opponentBar').hidden = true;
    $('homeScreen').hidden = false;
    $('pauseBtn').hidden = true;
    $('pauseBtn').textContent = '⏸ 일시정지';
    renderBestLine();
  }

  function startGame(mode, difficulty, seed, helpMode) {
    $('loading').hidden = false;
    // 로딩 표시가 먼저 그려지도록 한 프레임 양보
    setTimeout(function () {
      var gen = L.generatePuzzle(seed, difficulty);
      state.mode = mode;
      state.helpMode = (helpMode === 'hint' || helpMode === 'nohint')
        ? helpMode : helpPref;
      state.difficulty = difficulty;
      state.seed = seed;
      state.code = L.makeCode(seed, difficulty);
      state.puzzle = gen.puzzle;
      state.solution = gen.solution;
      state.over = false;
      state.paused = false;

      if (mode === 'duel') {
        state.players = [makePlayer('플레이어 1', 'p1'), makePlayer('플레이어 2', 'p2')];
      } else {
        var myName = mode === 'online' && online.myName ? online.myName
          : mode === 'code' ? '내 기록' : '혼자 풀기';
        state.players = [makePlayer(myName, 'p1')];
      }

      $('homeScreen').hidden = true;
      $('readyScreen').hidden = true;
      $('lobbyScreen').hidden = true;
      $('gameScreen').hidden = false;
      $('pauseBtn').hidden = mode === 'online'; // 실시간 대결은 일시정지 없음
      $('pauseBtn').textContent = '⏸ 일시정지';
      $('winnerBanner').hidden = true;
      $('winnerBanner').classList.remove('lose');
      $('rematchBtn').hidden = mode !== 'duel';
      $('rematchBtn').textContent = '같은 난이도 재대결';
      $('newGameBtn').hidden = mode === 'online';
      $('opponentBar').hidden = mode !== 'online';
      if (mode === 'online') renderOpponent();
      renderInfo(gen.clues);
      renderBoards();
      $('loading').hidden = true;
      startTimer();
      window.scrollTo(0, 0);
      // The room may have finished (opponent finished/left) while the
      // countdown or board setup was still running; declare it now that
      // the game screen exists instead of leaving a result-less board.
      if (mode === 'online' && online.snapshot &&
          online.snapshot.status === 'finished') {
        declareOnlineResult(online.snapshot);
      }
    }, 30);
  }

  function renderInfo(clues) {
    var info = $('gameInfo');
    info.innerHTML = '';
    var label = document.createElement('span');
    var modeLabel = state.mode === 'duel' ? '같은 화면 2인 대결'
      : state.mode === 'code' ? '문제 코드 대결'
      : state.mode === 'online' ? '🌐 온라인 실시간 대결 · 방 ' + (online.room || '') : '혼자 풀기';
    label.textContent = modeLabel + ' · 난이도 ' + DIFF_LABEL[state.difficulty] + ' · ' + helpLabel() + ' · 처음 숫자 ' + clues + '개';
    info.appendChild(label);
    var legend = document.createElement('span');
    legend.className = 'digit-legend';
    legend.innerHTML = '<span class="lg lg-given">5</span> 원래 숫자 ' +
      '<span class="lg lg-user">5</span> 내가 쓴 숫자' +
      (isHintMode() ? ' <span class="lg lg-hinted">5</span> 힌트 숫자' : '');
    info.appendChild(legend);
    if (state.mode === 'code') {
      var linkBtn = document.createElement('button');
      linkBtn.type = 'button';
      linkBtn.className = 'link-chip';
      linkBtn.textContent = '🔗 대결 링크 복사';
      linkBtn.addEventListener('click', function () {
        copyText(duelLink(), linkBtn, '🔗 대결 링크 복사');
      });
      info.appendChild(linkBtn);
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'code-chip';
      chip.textContent = state.code + ' 복사';
      chip.addEventListener('click', function () { copyText(state.code, chip, state.code + ' 복사'); });
      info.appendChild(chip);
      var tip = document.createElement('span');
      tip.className = 'info-tip';
      tip.textContent = '대결 링크를 상대에게 보내면 같은 문제가 열려요. 상대의 실시간 진행은 볼 수 없고, 다 푼 뒤 결과 문구로 비교해요.';
      info.appendChild(tip);
    }
  }

  function duelLink() {
    var base = location.origin + location.pathname;
    return base + '?duel=' + encodeURIComponent(state.code) +
      '&level=' + encodeURIComponent(DIFF_LABEL[state.difficulty]) +
      '&help=' + encodeURIComponent(state.helpMode);
  }

  // 링크로 들어온 대결: 시작 화면 -> 카운트다운 -> 게임
  var pendingDuel = null;
  function showReady(difficulty, seed, helpMode) {
    pendingDuel = { difficulty: difficulty, seed: seed,
      helpMode: (helpMode === 'hint' || helpMode === 'nohint') ? helpMode : helpPref };
    $('homeScreen').hidden = true;
    $('gameScreen').hidden = true;
    $('readyScreen').hidden = false;
    $('pauseBtn').hidden = true;
    $('readyInfo').textContent = '난이도 ' + DIFF_LABEL[difficulty] + ' · ' + L.helpModeLabel(pendingDuel.helpMode) + ' · 문제 코드 ' + L.makeCode(seed, difficulty);
  }
  function countdownThenStart() {
    if (!pendingDuel) return;
    var diff = pendingDuel.difficulty, seed = pendingDuel.seed, help = pendingDuel.helpMode;
    pendingDuel = null;
    var overlay = $('countdown'), num = $('countdownNum');
    overlay.hidden = false;
    var n = 3;
    function tick() {
      if (n === 0) {
        overlay.hidden = true;
        startGame('code', diff, seed, help);
        return;
      }
      num.textContent = n;
      num.style.animation = 'none';
      void num.offsetWidth; // 애니메이션 재시작
      num.style.animation = '';
      n--;
      setTimeout(tick, 850);
    }
    tick();
  }

  function copyText(text, el, restoreText) {
    function done(ok) {
      if (el) {
        el.textContent = ok ? '복사했어요!' : '복사 실패… 직접 복사해 주세요';
        setTimeout(function () { el.textContent = restoreText; }, 1600);
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { done(true); },
        function () { done(fallbackCopy(text)); });
    } else { done(fallbackCopy(text)); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }

  // ---------- 보드 렌더링 ----------
  function renderBoards() {
    var wrap = $('boards');
    wrap.innerHTML = '';
    wrap.className = 'boards' + (state.mode === 'duel' ? ' duel' : '');
    state.players.forEach(function (p) { wrap.appendChild(buildPlayer(p)); });
    state.players.forEach(refreshPlayer);
  }

  function buildPlayer(p) {
    var root = document.createElement('section');
    root.className = 'player ' + p.cls;

    var head = document.createElement('div');
    head.className = 'player-head';
    var name = document.createElement('span');
    name.className = 'player-name';
    name.textContent = p.name;
    var stats = document.createElement('span');
    stats.className = 'player-stats';
    stats.innerHTML = '<span>⏱ <b class="st-time">00:00</b></span>' +
      (isHintMode() ? '<span>실수 <b class="st-mist">0</b></span>' : '') +
      '<span>진행 <b class="st-prog">0%</b></span>';
    head.appendChild(name); head.appendChild(stats);
    root.appendChild(head);

    var progress = document.createElement('div');
    progress.className = 'progress';
    var fill = document.createElement('div');
    fill.className = 'progress-fill';
    progress.appendChild(fill);
    root.appendChild(progress);

    var play = document.createElement('div');
    play.className = 'play-area';

    var board = document.createElement('div');
    board.className = 'board';
    board.setAttribute('role', 'grid');
    board.setAttribute('aria-label', p.name + ' 스도쿠 판');
    var cells = [];
    for (var i = 0; i < 81; i++) {
      (function (idx) {
        var cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell';
        var r = Math.floor(idx / 9), c = idx % 9;
        if (c % 3 === 2 && c !== 8) cell.classList.add('br');
        if (r % 3 === 2 && r !== 8) cell.classList.add('bb');
        if (state.puzzle[idx] !== 0) cell.classList.add('given');
        cell.addEventListener('click', function () { selectCell(p, idx); });
        cells.push(cell);
        board.appendChild(cell);
      })(i);
    }
    play.appendChild(board);

    var side = document.createElement('div');
    side.className = 'side-controls';
    var pad = document.createElement('div');
    pad.className = 'pad';
    var padBtns = [];
    for (var d = 1; d <= 9; d++) {
      (function (digit) {
        var b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = digit + '<small></small>';
        b.setAttribute('aria-label', '숫자 ' + digit + ' 입력');
        b.addEventListener('click', function () { inputDigit(p, digit); });
        padBtns.push(b);
        pad.appendChild(b);
      })(d);
    }
    side.appendChild(pad);

    var noteBtn = toolButton('✏️ 메모', function () {
      p.noteMode = !p.noteMode;
      noteBtn.classList.toggle('on', p.noteMode);
      noteBtn.setAttribute('aria-pressed', p.noteMode ? 'true' : 'false');
    });
    noteBtn.setAttribute('aria-pressed', 'false');
    var eraseBtn = toolButton('⌫ 지우기', function () { eraseCell(p); });
    var hintBtn = isHintMode()
      ? toolButton('💡 힌트 (' + p.hintsLeft + ')', function () { useHint(p); }) : null;
    var resetBtn = toolButton('↺ 리셋', function () { resetPlayer(p); });
    resetBtn.classList.add('reset-btn');
    resetBtn.title = state.mode === 'solo'
      ? '내가 쓴 숫자와 메모를 지우고 타이머도 처음부터 다시 시작해요'
      : '내 판만 처음 상태로 되돌려요. 타이머는 계속 흘러요';
    side.appendChild(noteBtn);
    side.appendChild(eraseBtn);
    if (hintBtn) side.appendChild(hintBtn);
    side.appendChild(resetBtn);
    play.appendChild(side);
    root.appendChild(play);

    var result = document.createElement('div');
    result.className = 'result-line';
    result.hidden = true;
    root.appendChild(result);

    p.els = {
      root: root, cells: cells, padBtns: padBtns,
      time: stats.querySelector('.st-time'),
      mist: stats.querySelector('.st-mist'),
      prog: stats.querySelector('.st-prog'),
      fill: fill, noteBtn: noteBtn, hintBtn: hintBtn, resetBtn: resetBtn, result: result
    };
    return root;
  }

  function toolButton(label, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tool-btn';
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }

  function refreshPlayer(p) {
    var sel = p.selected;
    var selVal = sel >= 0 ? p.values[sel] : 0;
    var selR = sel >= 0 ? Math.floor(sel / 9) : -1;
    var selC = sel >= 0 ? sel % 9 : -1;
    for (var i = 0; i < 81; i++) {
      var cell = p.els.cells[i];
      var v = p.values[i];
      var r = Math.floor(i / 9), c = i % 9;
      cell.classList.toggle('hl', sel >= 0 && i !== sel &&
        (r === selR || c === selC ||
         (Math.floor(r / 3) === Math.floor(selR / 3) && Math.floor(c / 3) === Math.floor(selC / 3))));
      cell.classList.toggle('same', selVal !== 0 && v === selVal && i !== sel);
      cell.classList.toggle('selected', i === sel);
      cell.classList.toggle('wrong', isHintMode() && v !== 0 && state.puzzle[i] === 0 && v !== state.solution[i]);
      cell.classList.toggle('hinted', p.hintedCells.has(i));
      // 원래 숫자(given, 검고 굵게)와 내가 쓴 숫자(user, 파란색)를 색+굵기로 구분.
      // 힌트 숫자는 초록이 따로 있으므로 user에서 제외한다.
      cell.classList.toggle('user', v !== 0 && state.puzzle[i] === 0 && !p.hintedCells.has(i));
      if (v !== 0) {
        cell.textContent = v;
      } else if (p.notes[i].size > 0) {
        var html = '<span class="notes">';
        for (var d = 1; d <= 9; d++) html += '<span>' + (p.notes[i].has(d) ? d : '') + '</span>';
        cell.innerHTML = html + '</span>';
      } else {
        cell.textContent = '';
      }
    }
    // 숫자 패드 남은 개수
    for (var digit = 1; digit <= 9; digit++) {
      var placed = 0;
      for (var k = 0; k < 81; k++) {
        if (p.values[k] === digit && (!isHintMode() || p.values[k] === state.solution[k])) placed++;
      }
      var btn = p.els.padBtns[digit - 1];
      btn.querySelector('small').textContent = placed >= 9 ? '완료' : (9 - placed) + '개';
      btn.classList.toggle('done', placed >= 9);
    }
    var prog = progressCount(p);
    var pct = Math.round(prog / 81 * 100);
    p.els.prog.textContent = pct + '%';
    p.els.fill.style.width = pct + '%';
    if (p.els.mist) p.els.mist.textContent = p.mistakes;
    p.els.time.textContent = L.formatTime(p.finished ? p.finishSeconds : p.seconds);
    if (p.els.hintBtn) {
      p.els.hintBtn.textContent = '💡 힌트 (' + p.hintsLeft + ')';
      p.els.hintBtn.disabled = p.hintsLeft <= 0 || p.finished || state.over;
    }
    if (p.els.resetBtn) p.els.resetBtn.disabled = p.finished || state.over;
    if (state.mode === 'online' && p === state.players[0]) {
      onlineSendProgress(prog, isHintMode() ? p.mistakes : 0);
    }
  }

  // ---------- 입력 ----------
  function selectCell(p, idx) {
    if (state.paused) return;
    p.selected = idx;
    refreshPlayer(p);
  }

  function inputDigit(p, digit) {
    if (state.paused || state.over || p.finished || p.selected < 0) return;
    var idx = p.selected;
    if (state.puzzle[idx] !== 0) return; // 주어진 숫자
    if (p.noteMode) {
      if (p.values[idx] !== 0) return;
      if (p.notes[idx].has(digit)) p.notes[idx].delete(digit); else p.notes[idx].add(digit);
      refreshPlayer(p);
      return;
    }
    if (p.values[idx] === digit) { // 같은 숫자 다시 누르면 지우기
      p.values[idx] = 0;
      p.hintedCells.delete(idx);
      refreshPlayer(p);
      checkFinish(p);
      return;
    }
    p.values[idx] = digit;
    // A manually entered digit is not a hinted digit. Without this, a wrong
    // digit typed over (or back into) a hinted cell stayed green and masked
    // the red wrong-mark in hint mode.
    p.hintedCells.delete(idx);
    p.notes[idx].clear();
    if (isHintMode()) {
      if (digit !== state.solution[idx]) p.mistakes++;
      else clearPeerNotes(p, idx, digit);
    } else {
      clearPeerNotes(p, idx, digit); // 정답 여부와 무관하게 지워야 정보가 새지 않음
    }
    refreshPlayer(p);
    checkFinish(p);
  }

  function clearPeerNotes(p, idx, digit) {
    var r = Math.floor(idx / 9), c = idx % 9;
    for (var i = 0; i < 81; i++) {
      var ir = Math.floor(i / 9), ic = i % 9;
      if (ir === r || ic === c ||
          (Math.floor(ir / 3) === Math.floor(r / 3) && Math.floor(ic / 3) === Math.floor(c / 3))) {
        p.notes[i].delete(digit);
      }
    }
  }

  function eraseCell(p) {
    if (state.paused || state.over || p.finished || p.selected < 0) return;
    var idx = p.selected;
    if (state.puzzle[idx] !== 0) return;
    p.values[idx] = 0;
    p.notes[idx].clear();
    p.hintedCells.delete(idx);
    refreshPlayer(p);
    checkFinish(p);
  }

  // 리셋: 내가 쓴 숫자와 메모만 지워 원래 문제 상태로 되돌린다.
  // 혼자 풀기는 타이머·실수·힌트도 처음부터, 대결(같은 화면/링크/온라인)은
  // 내 판만 되돌리고 타이머는 계속 흐르며 실수·힌트 사용 기록도 남는다.
  function resetPlayer(p) {
    if (state.paused || state.over || p.finished) return;
    var hasProgress = false;
    for (var i = 0; i < 81; i++) {
      if ((state.puzzle[i] === 0 && p.values[i] !== 0) || p.notes[i].size > 0) {
        hasProgress = true; break;
      }
    }
    if (!hasProgress) return;
    var msg = state.mode === 'solo'
      ? '내가 쓴 숫자와 메모를 모두 지우고 타이머도 처음부터 다시 시작할까요?'
      : p.name + ' 판에서 내가 쓴 숫자와 메모를 모두 지울까요?\n타이머는 계속 흘러요.';
    if (!window.confirm(msg)) return;
    p.values = state.puzzle.slice();
    p.notes = Array.from({ length: 81 }, function () { return new Set(); });
    p.hintedCells.clear();
    p.noteMode = false;
    if (p.els.noteBtn) {
      p.els.noteBtn.classList.remove('on');
      p.els.noteBtn.setAttribute('aria-pressed', 'false');
    }
    p.els.result.hidden = true;
    if (state.mode === 'solo') {
      p.mistakes = 0;
      p.hintsLeft = HINTS;
      p.hintsUsed = 0;
      p.seconds = 0;
      state.startStamp = Date.now();
      state.pausedMs = 0;
      state.pauseStamp = 0;
    }
    refreshPlayer(p); // 온라인이면 진행률 0에 가깝게 상대에게도 전파됨
  }

  function useHint(p) {
    if (!isHintMode() || state.paused || state.over || p.finished || p.hintsLeft <= 0) return;
    var idx = p.selected;
    if (idx < 0 || state.puzzle[idx] !== 0 || p.values[idx] === state.solution[idx]) {
      // 선택 칸이 부적합하면 틀렸거나 빈 칸 중 첫 번째
      idx = -1;
      for (var i = 0; i < 81; i++) {
        if (state.puzzle[i] === 0 && p.values[i] !== state.solution[i]) { idx = i; break; }
      }
      if (idx < 0) return;
    }
    p.values[idx] = state.solution[idx];
    p.notes[idx].clear();
    p.hintedCells.add(idx);
    p.selected = idx;
    p.hintsLeft--;
    p.hintsUsed++;
    clearPeerNotes(p, idx, state.solution[idx]);
    refreshPlayer(p);
    checkFinish(p);
  }

  // ---------- 종료/승리 ----------
  function checkFinish(p) {
    if (p.finished) return;
    if (!isComplete(p)) {
      // 다 채웠지만 완성이 아니면, 어느 칸인지 짚지 않고 중립적으로만 알린다.
      if (filledCount(p) === 81) {
        p.els.result.hidden = false;
        p.els.result.textContent = '아직 완성되지 않았어요. 어딘가 숫자가 겹치거나 맞지 않는 곳이 있어요.';
      } else if (!state.over) {
        p.els.result.hidden = true;
      }
      return;
    }
    p.els.result.hidden = true;
    p.finished = true;
    p.finishSeconds = currentSeconds(p);
    refreshPlayer(p);

    if (state.mode === 'online') {
      // 승자는 서버가 먼저 도착한 완성으로 선언한다.
      var ob = $('winnerBanner');
      ob.hidden = false;
      ob.textContent = '🎉 완성! 서버 확인 중…';
      onlinePost('finish', { seconds: p.finishSeconds, mistakes: isHintMode() ? p.mistakes : 0 })
        .catch(function () {
          state.over = true;
          stopTimer();
          ob.textContent = '🏆 승리! ' + statsText(p) +
            ' (서버 연결이 끊겨 상대에게 알리지 못했어요)';
        });
      return;
    }

    if (state.mode === 'duel') {
      state.over = true;
      stopTimer();
      p.els.root.classList.add('winner');
      var other = state.players[0] === p ? state.players[1] : state.players[0];
      var banner = $('winnerBanner');
      banner.hidden = false;
      banner.textContent = '🏆 ' + p.name + ' 승리! ' + statsText(p) +
        ' (상대 진행 ' + Math.round(progressCount(other) / 81 * 100) + '%)';
      state.players.forEach(refreshPlayer);
      banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
      state.over = true;
      stopTimer();
      var isBest = false;
      if (state.mode === 'solo') {
        var best = getBest(state.difficulty, state.helpMode);
        if (!best || p.finishSeconds < best.seconds) {
          setBest(state.difficulty, state.helpMode, { seconds: p.finishSeconds, mistakes: p.mistakes, date: new Date().toISOString() });
          isBest = true;
        }
      }
      var banner2 = $('winnerBanner');
      banner2.hidden = false;
      banner2.textContent = (state.mode === 'code' ? '🏆 승리! ' : '🎉 완성! ') +
        statsText(p) + (isBest ? ' · 새 최고 기록!' : '');
      if (state.mode === 'code') {
        var resultCode = '🏆 스도쿠 대결 승리! ' +
          L.makeResultCode(state.code, p.finishSeconds, p.mistakes, p.hintsUsed, state.helpMode) +
          '\n같은 문제에 도전해 보세요: ' + duelLink();
        var line = p.els.result;
        line.hidden = false;
        line.innerHTML = '친구에게 이 결과를 보내서 비교해 보세요.<br>';
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'result-code';
        var chipLabel = '📋 결과 공유 문구 복사 (' + statsText(p) + ')';
        chip.textContent = chipLabel;
        chip.addEventListener('click', function () { copyText(resultCode, chip, chipLabel); });
        line.appendChild(chip);
      }
    }
  }

  // ---------- 타이머/일시정지 ----------
  function currentSeconds(p) {
    if (state.mode === 'online' && online.startAt) {
      // 서버가 정한 동시 시작 시각 기준 (기기 시계 차이 보정 포함)
      return Math.max(0, Math.floor((Date.now() + online.clockOffset - online.startAt) / 1000));
    }
    return L.elapsedSeconds(state.startStamp, Date.now(), state.pausedMs, state.pauseStamp);
  }
  function startTimer() {
    stopTimer();
    state.startStamp = Date.now();
    state.pausedMs = 0;
    state.pauseStamp = 0;
    state.timerId = setInterval(function () {
      if (state.paused || state.over) return;
      state.players.forEach(function (p) {
        if (!p.finished) {
          p.seconds = currentSeconds(p);
          p.els.time.textContent = L.formatTime(p.seconds);
        }
      });
    }, 250);
  }
  function stopTimer() {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
  }
  function setPaused(on) {
    if ($('gameScreen').hidden || state.mode === 'online') return;
    if (on === state.paused) return;
    state.paused = on;
    if (on) state.pauseStamp = Date.now();
    else if (state.pauseStamp) {
      state.pausedMs += Date.now() - state.pauseStamp;
      state.pauseStamp = 0;
    }
    $('pauseOverlay').hidden = !on;
    $('pauseBtn').textContent = on ? '▶ 계속하기' : '⏸ 일시정지';
  }

  // ---------- 온라인 실시간 대결 (라즈베리파이 서버, SSE+POST) ----------
  var online = {
    server: '', room: null, playerId: null, token: null, myName: '',
    es: null, snapshot: null, startAt: null, clockOffset: 0,
    startedRound: 0, lastProgressKey: '', progressTimer: null, myReady: false,
    restoring: false
  };

  function defaultServer() {
    try {
      var saved = localStorage.getItem('sudoku-server');
      if (saved) return saved;
    } catch (e) {}
    // 라즈베리파이 서버가 이 페이지를 직접 서빙 중이면 같은 주소가 서버다.
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      if (!/github\.io$/.test(location.hostname)) return location.origin;
    }
    return 'http://raspberrypi.local:3000';
  }
  function normalizeServer(v) {
    v = String(v || '').trim().replace(/\/+$/, '');
    if (v && !/^https?:\/\//i.test(v)) v = 'http://' + v;
    return v;
  }
  function onlineError(msg) { $('onlineError').textContent = msg || ''; }

  function onlineFetch(path, body) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 10000) : null;
    return fetch(online.server + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      return r.json().catch(function () { return { ok: false, error: '서버 응답을 읽지 못했어요' }; })
        .then(function (data) {
          if (!r.ok || data.ok === false) throw new Error(data.error || ('서버 오류 ' + r.status));
          return data;
        });
    }, function (e) {
      if (timer) clearTimeout(timer);
      throw e && e.name === 'AbortError' ? new Error('서버 응답이 없어요 (시간 초과)') : e;
    });
  }
  function onlinePost(action, extra) {
    var body = { playerId: online.playerId, token: online.token };
    Object.keys(extra || {}).forEach(function (k) { body[k] = extra[k]; });
    return onlineFetch('/api/rooms/' + online.room + '/' + action, body);
  }

  function prepareOnline() {
    online.server = normalizeServer($('serverInput').value);
    online.myName = $('nameInput').value.trim().slice(0, 16);
    try {
      localStorage.setItem('sudoku-server', online.server);
      localStorage.setItem('sudoku-name', online.myName);
    } catch (e) {}
    onlineError('');
    if (!online.server) { onlineError('서버 주소를 입력해 주세요.'); return false; }
    return true;
  }
  function serverFail(e) {
    onlineError('서버에 연결할 수 없어요 (' + (e && e.message ? e.message : '네트워크 오류') +
      '). 라즈베리파이 서버가 켜져 있는지, 주소가 맞는지 확인해 주세요. 연결이 안 되면 문제 코드 대결을 이용해 주세요.');
  }

  function enterRoom(data) {
    online.room = data.room.code;
    online.playerId = data.playerId;
    online.token = data.token;
    online.startedRound = 0;
    online.myReady = false;
    online.restoring = false;
    // 같은 탭에서 새로고침해도 자기 자리로 돌아올 수 있게 세션에 보관
    try {
      sessionStorage.setItem('sudoku-online-session', JSON.stringify({
        room: online.room, playerId: online.playerId,
        token: online.token, server: online.server
      }));
    } catch (e) {}
    connectEvents();
    applySnapshot(data.room);
  }
  function restoreOnlineSession(roomCode, serverParam) {
    try {
      var saved = JSON.parse(sessionStorage.getItem('sudoku-online-session') || 'null');
      if (!saved || saved.room !== roomCode || !saved.playerId || !saved.token) return false;
      // 링크의 서버 주소가 저장된 것과 다르면 다른 서버의 같은 방 코드일 수 있다
      if (serverParam && normalizeServer(serverParam) !== normalizeServer(saved.server)) return false;
      online.room = saved.room;
      online.playerId = saved.playerId;
      online.token = saved.token;
      online.server = normalizeServer(saved.server) || online.server;
      online.startedRound = 0;
      online.restoring = true;
      connectEvents(); // SSE 첫 상태로 대기실/대결/결과 화면 복원
      return true;
    } catch (e) { return false; }
  }
  function connectEvents() {
    if (online.es) online.es.close();
    var url = online.server + '/api/rooms/' + online.room + '/events' +
      '?playerId=' + encodeURIComponent(online.playerId) +
      '&token=' + encodeURIComponent(online.token);
    online.es = new EventSource(url);
    online.es.addEventListener('state', function (e) {
      try { applySnapshot(JSON.parse(e.data)); } catch (err) {}
    });
    online.es.onerror = function () {
      if (online.restoring && online.es && online.es.readyState === 2) {
        // 복원할 방이 이미 사라진 경우: 세션을 지우고 참가 화면으로 안내
        online.restoring = false;
        try { sessionStorage.removeItem('sudoku-online-session'); } catch (e) {}
        online.room = null; online.playerId = null; online.token = null;
        $('onlinePanel').hidden = false;
        onlineError('이전 방을 찾을 수 없어요. 방 코드를 확인하고 다시 참가해 주세요.');
        return;
      }
      // EventSource가 자동 재연결한다. 대기실이면 상태 문구로 알린다.
      if (!$('lobbyScreen').hidden) {
        $('lobbyStatus').textContent = '서버와 연결이 끊겼어요. 재연결 중…';
      }
    };
  }
  function leaveOnline(goHome) {
    if (online.progressTimer) { clearTimeout(online.progressTimer); online.progressTimer = null; }
    if (online.es) { online.es.close(); online.es = null; }
    try { sessionStorage.removeItem('sudoku-online-session'); } catch (e) {}
    if (online.room) {
      var room = online.room;
      onlinePost('leave', {}).catch(function () {});
      online.room = null; online.playerId = null; online.token = null;
      online.snapshot = null; online.startAt = null;
      void room;
    }
    if (goHome) showHome();
  }

  function me(snap) {
    return snap.players.filter(function (p) { return p.id === online.playerId; })[0] || null;
  }
  function opponent(snap) {
    return snap.players.filter(function (p) { return p.id !== online.playerId; })[0] || null;
  }

  function applySnapshot(snap) {
    if (!snap || snap.code !== online.room) return;
    online.snapshot = snap;
    online.clockOffset = (snap.serverNow || Date.now()) - Date.now();
    var mine = me(snap);
    if (mine) { online.myReady = mine.ready; online.myName = mine.name; }

    if (snap.status === 'lobby') {
      online.restoring = false;
      stopTimer();
      state.over = false;
      $('homeScreen').hidden = true;
      $('readyScreen').hidden = true;
      $('gameScreen').hidden = true;
      $('opponentBar').hidden = true;
      $('pauseBtn').hidden = true;
      $('lobbyScreen').hidden = false;
      renderLobby(snap);
    } else if (snap.status === 'playing') {
      online.restoring = false;
      if (online.startedRound !== snap.round) {
        online.startedRound = snap.round;
        online.startAt = snap.startAt;
        online.lastProgressKey = '';
        syncedCountdown(snap);
      } else {
        renderOpponent();
      }
    } else if (snap.status === 'finished') {
      renderOpponent();
      if (online.restoring && $('gameScreen').hidden) {
        online.restoring = false;
        online.startAt = snap.startAt;
        startGame('online', snap.difficulty, snap.seed, snap.helpMode);
        // startGame 완료 후 finished 스냅샷을 보고 결과를 선언한다
      } else {
        declareOnlineResult(snap);
      }
    }
  }

  function renderLobby(snap) {
    $('lobbyInfo').textContent = '방 코드 ' + snap.code + ' · 난이도 ' + DIFF_LABEL[snap.difficulty] +
      ' · ' + L.helpModeLabel(snap.helpMode) + ' (방장 설정)' +
      (snap.round > 0 ? ' · ' + (snap.round + 1) + '라운드' : '');
    var wrap = $('lobbyPlayers');
    wrap.innerHTML = '';
    snap.players.forEach(function (p) {
      var row = document.createElement('div');
      row.className = 'lobby-player';
      row.innerHTML = '<span class="dot' + (p.connected ? ' on' : '') + '"></span>';
      var label = document.createElement('span');
      label.textContent = p.name + (p.isHost ? ' (방장)' : '') + (p.id === online.playerId ? ' · 나' : '');
      row.appendChild(label);
      var tag = document.createElement('span');
      tag.className = 'ready-tag';
      tag.textContent = p.ready ? '✅ 준비 완료' : '준비 중…';
      row.appendChild(tag);
      wrap.appendChild(row);
    });
    if (snap.players.length < 2) {
      var empty = document.createElement('div');
      empty.className = 'lobby-player empty';
      empty.textContent = '상대가 초대 링크로 들어오기를 기다리는 중…';
      wrap.appendChild(empty);
    }
    var mine = me(snap);
    var isHost = mine && mine.isHost;
    $('readyToggleBtn').textContent = online.myReady ? '준비 취소' : '준비 완료';
    $('lobbyStartBtn').hidden = !isHost;
    var canStart = snap.players.length === 2 && snap.players.every(function (p) { return p.ready; });
    $('lobbyStartBtn').disabled = !canStart;
    $('lobbyStatus').textContent = snap.players.length < 2
      ? '초대 링크를 상대에게 보내세요. 상대가 들어오면 여기에 표시돼요.'
      : canStart
        ? (isHost ? '둘 다 준비됐어요. 대결 시작을 누르세요!' : '둘 다 준비됐어요. 방장이 시작하기를 기다리는 중…')
        : '두 명 모두 준비 완료를 눌러야 시작할 수 있어요.';
  }

  function inviteLink() {
    // 이 페이지 주소 + 방 코드. 서버 주소가 페이지와 다르면 함께 실어 보낸다.
    var base = location.origin + location.pathname;
    var link = base + '?room=' + encodeURIComponent(online.room);
    if (online.server && online.server !== location.origin) {
      link += '&server=' + encodeURIComponent(online.server);
    }
    return link;
  }

  function syncedCountdown(snap) {
    $('lobbyScreen').hidden = true;
    $('homeScreen').hidden = true;
    var overlay = $('countdown'), num = $('countdownNum');
    overlay.hidden = false;
    function tick() {
      var remain = snap.startAt - (Date.now() + online.clockOffset);
      if (remain <= 0) {
        overlay.hidden = true;
        startGame('online', snap.difficulty, snap.seed, snap.helpMode);
        return;
      }
      num.textContent = Math.min(3, Math.ceil(remain / 1000));
      setTimeout(tick, 120);
    }
    tick();
  }

  function renderOpponent() {
    var snap = online.snapshot;
    if (!snap) return;
    var opp = opponent(snap);
    if (!opp) {
      $('opponentName').textContent = '상대 없음';
      $('opponentFill').style.width = '0%';
      $('opponentStats').textContent = '';
      return;
    }
    var pct = Math.round(opp.filled / 81 * 100);
    $('opponentName').textContent = '⚔️ ' + opp.name + (opp.connected ? '' : ' (연결 끊김)');
    $('opponentFill').style.width = pct + '%';
    $('opponentStats').textContent = pct + '%' +
      (L.normalizeHelpMode(snap.helpMode) === 'hint' ? ' · 실수 ' + opp.mistakes : '') +
      (opp.finished ? ' · 완성 ' + L.formatTime(opp.finishSeconds || 0) : '');
  }

  function declareOnlineResult(snap) {
    if (state.mode !== 'online' || $('gameScreen').hidden) return;
    state.over = true;
    stopTimer();
    var mine = me(snap), opp = opponent(snap);
    var iWon = snap.winnerId === online.playerId;
    var banner = $('winnerBanner');
    banner.hidden = false;
    banner.classList.toggle('lose', !iWon);
    var winner = snap.players.filter(function (p) { return p.id === snap.winnerId; })[0];
    var roomHint = L.normalizeHelpMode(snap.helpMode) === 'hint';
    banner.textContent = (iWon && snap.endReason === 'leave'
      ? '🏆 승리! 상대가 방을 나갔어요'
      : iWon
      ? '🏆 승리! 먼저 완성했어요' + (mine && mine.finishSeconds != null
          ? ' · ' + L.formatTime(mine.finishSeconds) + (roomHint ? ' · 실수 ' + mine.mistakes + '번' : '') : '')
      : '😢 패배… ' + (winner ? winner.name : '상대') + '님이 먼저 완성했어요' +
        (winner && winner.finishSeconds != null ? ' · ' + L.formatTime(winner.finishSeconds) : '') +
        (opp ? ' (내 진행 ' + Math.round((mine ? mine.filled : 0) / 81 * 100) + '%)' : '')) +
      ' · ' + L.helpModeLabel(snap.helpMode);
    $('rematchBtn').hidden = false;
    $('rematchBtn').textContent = '재대결 (대기실로)';
    state.players.forEach(refreshPlayer);
    banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function onlineSendProgress(filled, mistakes) {
    if (!online.room || !online.snapshot || online.snapshot.status !== 'playing') return;
    var key = filled + '/' + mistakes;
    if (key === online.lastProgressKey) return;
    online.lastProgressKey = key;
    if (online.progressTimer) clearTimeout(online.progressTimer);
    online.progressTimer = setTimeout(function () {
      onlinePost('progress', { filled: filled, mistakes: mistakes }).catch(function () {
        if (online.lastProgressKey === key) online.lastProgressKey = '';
      });
    }, 250);
  }

  // ---------- 이벤트 ----------
  $('diffRow').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-diff]');
    if (!btn) return;
    state.difficulty = btn.dataset.diff;
    try { localStorage.setItem('sudoku-difficulty', state.difficulty); } catch (err) {}
    renderDiffRow();
  });

  $('helpRow').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-help]');
    if (!btn) return;
    helpPref = L.normalizeHelpMode(btn.dataset.help);
    try { localStorage.setItem('sudoku-help-mode', helpPref); } catch (err) {}
    renderHelpRow();
    renderBestLine();
  });

  $('soloBtn').addEventListener('click', function () {
    startGame('solo', state.difficulty, L.randomSeed());
  });
  $('duelBtn').addEventListener('click', function () {
    startGame('duel', state.difficulty, L.randomSeed());
  });
  $('codeBtn').addEventListener('click', function () {
    $('codePanel').hidden = !$('codePanel').hidden;
    if (!$('codePanel').hidden) {
      $('codePanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      $('codeInput').focus({ preventScroll: true });
    }
  });
  $('codeMakeBtn').addEventListener('click', function () {
    startGame('code', state.difficulty, L.randomSeed());
  });
  $('codeStartBtn').addEventListener('click', function () {
    var parsed = L.parseCode($('codeInput').value);
    if (!parsed) {
      $('codeError').textContent = '코드가 올바르지 않아요. 예: SD-M-K7QX2A';
      return;
    }
    $('codeError').textContent = '';
    startGame('code', parsed.difficulty, parsed.seed);
  });
  $('codeInput').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') $('codeStartBtn').click();
  });

  // 온라인 대결
  $('onlineBtn').addEventListener('click', function () {
    $('onlinePanel').hidden = !$('onlinePanel').hidden;
    if (!$('onlinePanel').hidden) {
      if (!$('serverInput').value) $('serverInput').value = defaultServer();
      try {
        if (!$('nameInput').value) $('nameInput').value = localStorage.getItem('sudoku-name') || '';
      } catch (e) {}
      // The panel opens below the mode cards and can be off-screen on
      // phones/landscape tablets; bring it into view.
      $('onlinePanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });
  var roomBusy = false;
  function roomRequest(promise) {
    roomBusy = true;
    $('roomMakeBtn').disabled = true;
    $('roomJoinBtn').disabled = true;
    promise.then(enterRoom).catch(serverFail).then(function () {
      roomBusy = false;
      $('roomMakeBtn').disabled = false;
      $('roomJoinBtn').disabled = false;
    });
  }
  $('roomMakeBtn').addEventListener('click', function () {
    if (roomBusy || !prepareOnline()) return;
    roomRequest(onlineFetch('/api/rooms',
      { difficulty: state.difficulty, name: online.myName, helpMode: helpPref }));
  });
  $('roomJoinBtn').addEventListener('click', function () {
    if (roomBusy || !prepareOnline()) return;
    var code = $('roomInput').value.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) { onlineError('방 코드 6자리를 입력해 주세요.'); return; }
    roomRequest(onlineFetch('/api/rooms/' + code + '/join', { name: online.myName }));
  });
  $('roomInput').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') $('roomJoinBtn').click();
  });
  $('lobbyLinkBtn').addEventListener('click', function () {
    copyText(inviteLink(), $('lobbyLinkBtn'), '🔗 초대 링크 복사');
  });
  $('readyToggleBtn').addEventListener('click', function () {
    onlinePost('ready', { ready: !online.myReady })
      .then(function (d) { applySnapshot(d.room); })
      .catch(function () { $('lobbyStatus').textContent = '서버 연결을 확인해 주세요.'; });
  });
  $('lobbyStartBtn').addEventListener('click', function () {
    onlinePost('start', {})
      .then(function (d) { applySnapshot(d.room); })
      .catch(function (e) { $('lobbyStatus').textContent = e.message; });
  });
  $('lobbyLeaveBtn').addEventListener('click', function () { leaveOnline(true); });

  $('homeBtn').addEventListener('click', showHome);
  $('pauseBtn').addEventListener('click', function () { setPaused(!state.paused); });
  $('resumeBtn').addEventListener('click', function () { setPaused(false); });
  $('pauseHomeBtn').addEventListener('click', showHome);
  $('newGameBtn').addEventListener('click', function () {
    startGame(state.mode, state.difficulty, L.randomSeed(), state.helpMode);
  });
  $('rematchBtn').addEventListener('click', function () {
    if (state.mode === 'online') {
      onlinePost('rematch', {}).catch(function () { onlineError('재대결 요청에 실패했어요. 서버 연결을 확인해 주세요.'); });
      return;
    }
    startGame('duel', state.difficulty, L.randomSeed(), state.helpMode);
  });

  // 키보드 입력 (혼자/코드 모드, 대결은 1번 플레이어)
  document.addEventListener('keydown', function (e) {
    if ($('gameScreen').hidden || state.paused) return;
    var p = state.players[0];
    if (!p) return;
    if (e.key >= '1' && e.key <= '9') inputDigit(p, Number(e.key));
    else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      e.preventDefault();
      eraseCell(p);
    }
    else if (e.key === 'n' || e.key === 'N') {
      p.noteMode = !p.noteMode;
      p.els.noteBtn.classList.toggle('on', p.noteMode);
      p.els.noteBtn.setAttribute('aria-pressed', p.noteMode ? 'true' : 'false');
    }
    else if (e.key.indexOf('Arrow') === 0 && p.selected < 0) {
      e.preventDefault();
      selectCell(p, 40); // 가운데 칸부터 시작
    }
    else if (e.key.indexOf('Arrow') === 0 && p.selected >= 0) {
      e.preventDefault();
      var r = Math.floor(p.selected / 9), c = p.selected % 9;
      if (e.key === 'ArrowUp') r = Math.max(0, r - 1);
      if (e.key === 'ArrowDown') r = Math.min(8, r + 1);
      if (e.key === 'ArrowLeft') c = Math.max(0, c - 1);
      if (e.key === 'ArrowRight') c = Math.min(8, c + 1);
      selectCell(p, r * 9 + c);
    }
  });

  $('readyStartBtn').addEventListener('click', countdownThenStart);
  $('readyHomeBtn').addEventListener('click', showHome);

  renderDiffRow();
  renderHelpRow();
  renderBestLine();

  // 대결 링크로 들어온 경우: ?duel=SD-M-K7QX2A&level=중 / 온라인 초대: ?room=CODE&server=URL
  (function initFromLink() {
    try {
      var params = new URLSearchParams(location.search);
      var room = params.get('room');
      if (room && /^[A-Za-z0-9]{6}$/.test(room)) {
        online.server = normalizeServer(params.get('server')) || defaultServer();
        if (restoreOnlineSession(room.toUpperCase(), params.get('server'))) return;
        $('onlinePanel').hidden = false;
        $('serverInput').value = normalizeServer(params.get('server')) || defaultServer();
        try { $('nameInput').value = localStorage.getItem('sudoku-name') || ''; } catch (e) {}
        $('roomInput').value = room.toUpperCase();
        onlineError('초대받은 방 ' + room.toUpperCase() + ' — 이름을 확인하고 "방 참가"를 눌러 주세요.');
        $('roomJoinBtn').focus();
        return;
      }
      var duel = params.get('duel');
      if (!duel) return;
      var parsed = L.parseCode(duel);
      if (!parsed) {
        // duel에 시드만 있고 level로 난이도를 준 경우도 허용
        var level = params.get('level') || '';
        var diffMap = { '하': 'easy', '중': 'medium', '상': 'hard', '마스터': 'master', easy: 'easy', medium: 'medium', hard: 'hard', master: 'master' };
        if (/^[A-Za-z0-9]{4,10}$/.test(duel) && diffMap[level]) {
          parsed = { difficulty: diffMap[level], seed: duel.toUpperCase() };
        }
      }
      if (parsed) showReady(parsed.difficulty, parsed.seed, params.get('help'));
    } catch (e) { /* 링크 파싱 실패 시 홈 화면 유지 */ }
  })();
})();
