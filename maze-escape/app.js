(function () {
  'use strict';
  var L = window.MazeLogic;
  var $ = function (id) { return document.getElementById(id); };

  var THEMES = [
    { hero: 'rabbit', goal: 'carrot', title: '토끼가 당근까지 가요!', wall: '#7c4dff', floor: '#fff7e6', trail: '#ff7043' },
    { hero: 'car', goal: 'house', title: '자동차가 집까지 가요!', wall: '#00838f', floor: '#e8f8f5', trail: '#fb8c00' },
    { hero: 'plane', goal: 'cloud', title: '비행기가 구름까지 가요!', wall: '#1565c0', floor: '#eef6ff', trail: '#e53935' },
    { hero: 'cat', goal: 'fish', title: '고양이가 생선까지 가요!', wall: '#ad1457', floor: '#fff0f5', trail: '#00897b' },
    { hero: 'rocket', goal: 'star', title: '로켓이 별까지 가요!', wall: '#283593', floor: '#eef0ff', trail: '#f9a825' }
  ];

  function storeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function storeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var savedWins = parseInt(storeGet('maze-wins'), 10);
  var state = {
    level: +(storeGet('maze-level') || 1),
    sound: storeGet('maze-sound') !== 'off',
    wins: isFinite(savedWins) && savedWins > 0 ? Math.min(savedWins, 999999) : 0,
    alarms: 0, maze: null, segments: [], theme: THEMES[0],
    trail: [], drawing: false, pointerId: null, done: false,
    alarmSeg: null, alarmUntil: 0, alarmCooldownUntil: 0, alarmSeq: 0,
    transitionSeq: 0, pulse: 0, themeIdx: -1
  };
  // 소수 저장값(2.5 등)이 통과하면 어떤 난이도 버튼도 선택 표시가 안 된다
  state.level = Math.round(state.level);
  if (!(state.level >= 1 && state.level <= 5)) state.level = 1;

  var canvas = $('board'), ctx = canvas.getContext('2d');
  var boardPx = 300, cellPx = 60;

  /* ---------- 소리 ---------- */
  var audio = null;
  function ensureAudio() {
    if (!state.sound) return null;
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      return audio;
    } catch (e) { return null; }
  }
  function tone(freq, t0, dur, type, vol) {
    var ac = ensureAudio(); if (!ac) return;
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.16, ac.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + t0 + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(ac.currentTime + t0); o.stop(ac.currentTime + t0 + dur + 0.02);
  }
  function alarmSound() { // 경보: 두 음 번갈아 3번
    for (var i = 0; i < 3; i++) { tone(880, i * 0.22, 0.16, 'square', 0.10); tone(622, i * 0.22 + 0.11, 0.16, 'square', 0.10); }
  }
  function winSound() { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.14, 0.28, 'triangle', 0.18); }); }
  function popSound() { tone(660, 0, 0.12, 'triangle', 0.14); }

  /* ---------- 난이도 버튼 ---------- */
  function buildLevelButtons(container) {
    container.innerHTML = '';
    L.LEVELS.forEach(function (cfg) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'level-btn';
      b.setAttribute('aria-pressed', cfg.level === state.level ? 'true' : 'false');
      b.innerHTML = '★'.repeat(cfg.level) + '<small>' + cfg.level + '단계 · ' + cfg.label + '</small>';
      b.addEventListener('click', function () {
        state.level = cfg.level;
        storeSet('maze-level', String(cfg.level));
        syncLevelButtons(); popSound();
        if (!$('game').hidden) newMaze();
      });
      container.appendChild(b);
    });
  }
  function syncLevelButtons() {
    document.querySelectorAll('.level-btn').forEach(function (b, i) {
      b.setAttribute('aria-pressed', (i % 5) + 1 === state.level ? 'true' : 'false');
    });
  }

  /* ---------- 미로 ---------- */
  function newMaze() {
    state.themeIdx = (state.themeIdx + 1) % THEMES.length;
    state.theme = THEMES[state.themeIdx];
    state.maze = L.generateMaze(state.level, Date.now() + '-' + Math.random());
    state.segments = L.wallSegments(state.maze);
    state.trail = []; state.drawing = false; state.done = false;
    state.alarmSeg = null; state.alarmCooldownUntil = 0; state.alarmSeq++;
    $('alarmBanner').hidden = true;
    $('winBanner').hidden = true;
    $('themeTitle').textContent = state.theme.title;
    setStatus('출발점에서 눌러서 따라 그어요');
    resizeBoard(); draw();
  }
  function setStatus(t) { $('statusLine').textContent = t; }
  function syncScore() {
    $('winCount').textContent = state.wins;
    $('alarmCount').textContent = state.alarms;
    $('homeCount').textContent = state.wins ? '지금까지 ' + state.wins + '번 탈출했어요 🏆' : '';
  }

  function resizeBoard() {
    var wrap = canvas.parentElement;
    var availW = wrap.clientWidth || 320;
    var availH = wrap.clientHeight || 320;
    // 배너 자리 확보 (좁은 화면에서는 배너 글자가 두 줄로 접힌다).
    // board-wrap의 gap 8px까지 포함해야 승리 배너가 잘리지 않는다.
    var reserve = (availW < 520 ? 124 : 76) + 8;
    // 220px 하한이 배너 자리를 침범하면 배너가 잘리므로, 자리가 모자라면 하한을 낮춘다
    var size = Math.max(120, Math.min(availW, availH - reserve));
    boardPx = Math.floor(size);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.width = boardPx + 'px';
    canvas.style.height = boardPx + 'px';
    canvas.width = Math.round(boardPx * dpr);
    canvas.height = Math.round(boardPx * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (state.maze) cellPx = boardPx / state.maze.cols;
  }

  /* ---------- 그리기 ---------- */
  function draw() {
    if (!state.maze) return;
    var m = state.maze, t = state.theme;
    cellPx = boardPx / m.cols;
    ctx.clearRect(0, 0, boardPx, boardPx);
    ctx.fillStyle = t.floor; ctx.fillRect(0, 0, boardPx, boardPx);
    // 출발/도착 칸 표시
    ctx.fillStyle = 'rgba(102,187,106,.30)';
    ctx.fillRect(2, 2, cellPx - 4, cellPx - 4);
    ctx.fillStyle = 'rgba(255,202,40,.45)';
    ctx.fillRect(boardPx - cellPx + 2, boardPx - cellPx + 2, cellPx - 4, cellPx - 4);
    // 길 자취
    if (state.trail.length > 1) {
      ctx.strokeStyle = t.trail; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(8, cellPx * 0.34);
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      state.trail.forEach(function (p, i) {
        var x = p.x * cellPx, y = p.y * cellPx;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    // 벽
    ctx.strokeStyle = t.wall; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(5, m.wall * cellPx);
    ctx.beginPath();
    state.segments.forEach(function (s) {
      ctx.moveTo(s.x1 * cellPx, s.y1 * cellPx);
      ctx.lineTo(s.x2 * cellPx, s.y2 * cellPx);
    });
    ctx.stroke();
    // 경보 벽 빨간 번쩍임
    if (state.alarmSeg && Date.now() < state.alarmUntil) {
      var s = state.alarmSeg;
      ctx.strokeStyle = '#ff1744';
      ctx.lineWidth = Math.max(9, m.wall * cellPx * 1.7);
      ctx.beginPath();
      ctx.moveTo(s.x1 * cellPx, s.y1 * cellPx);
      ctx.lineTo(s.x2 * cellPx, s.y2 * cellPx);
      ctx.stroke();
    }
    // 목표와 주인공
    drawGoal(m.goal.x * cellPx, m.goal.y * cellPx, cellPx * 0.42);
    var head = state.trail.length ? state.trail[state.trail.length - 1] : m.start;
    var pulse = state.trail.length ? 1 : 1 + Math.sin(state.pulse) * 0.10;
    drawHero(head.x * cellPx, head.y * cellPx, cellPx * 0.40 * pulse);
  }

  function circle(x, y, r, fill, stroke) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(2, r * 0.09); ctx.stroke(); }
  }
  function eyes(x, y, r, gap) {
    circle(x - gap, y, r, '#263238'); circle(x + gap, y, r, '#263238');
    circle(x - gap + r * 0.35, y - r * 0.35, r * 0.35, '#fff');
    circle(x + gap + r * 0.35, y - r * 0.35, r * 0.35, '#fff');
  }
  function drawHero(x, y, r) {
    var kind = state.theme.hero;
    ctx.save(); ctx.translate(x, y);
    if (kind === 'rabbit') {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = Math.max(2, r * 0.08);
      [-0.42, 0.42].forEach(function (o) {
        ctx.beginPath(); ctx.ellipse(o * r, -r * 1.05, r * 0.30, r * 0.72, o * 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(o * r, -r * 1.05, r * 0.15, r * 0.46, o * 0.35, 0, Math.PI * 2); ctx.fillStyle = '#f8bbd0'; ctx.fill(); ctx.fillStyle = '#fff';
      });
      circle(0, 0, r, '#fff', '#90a4ae');
      eyes(0, -r * 0.12, r * 0.11, r * 0.36);
      circle(0, r * 0.16, r * 0.13, '#f48fb1');
      ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = Math.max(2, r * 0.07);
      ctx.beginPath(); ctx.arc(0, r * 0.30, r * 0.30, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      circle(-r * 0.62, r * 0.28, r * 0.20, 'rgba(248,187,208,.8)');
      circle(r * 0.62, r * 0.28, r * 0.20, 'rgba(248,187,208,.8)');
    } else if (kind === 'car') {
      ctx.fillStyle = '#e53935';
      roundRect(-r * 1.05, -r * 0.25, r * 2.1, r * 0.85, r * 0.32); ctx.fill();
      ctx.fillStyle = '#ef5350';
      roundRect(-r * 0.62, -r * 0.88, r * 1.24, r * 0.72, r * 0.30); ctx.fill();
      ctx.fillStyle = '#bbdefb';
      roundRect(-r * 0.48, -r * 0.76, r * 0.96, r * 0.46, r * 0.16); ctx.fill();
      eyes(0, -r * 0.52, r * 0.10, r * 0.28);
      circle(-r * 0.62, r * 0.62, r * 0.30, '#263238'); circle(r * 0.62, r * 0.62, r * 0.30, '#263238');
      circle(-r * 0.62, r * 0.62, r * 0.13, '#eceff1'); circle(r * 0.62, r * 0.62, r * 0.13, '#eceff1');
      circle(r * 0.92, r * 0.12, r * 0.14, '#fff59d');
    } else if (kind === 'plane') {
      ctx.fillStyle = '#eceff1'; ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = Math.max(2, r * 0.07);
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.1, r * 0.52, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#42a5f5';
      ctx.beginPath(); ctx.moveTo(-r * 0.15, r * 0.1); ctx.lineTo(r * 0.25, r * 1.0); ctx.lineTo(r * 0.72, r * 0.95); ctx.lineTo(r * 0.45, r * 0.05); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-r * 0.95, -r * 0.25); ctx.lineTo(-r * 1.25, -r * 0.95); ctx.lineTo(-r * 0.72, -r * 0.85); ctx.lineTo(-r * 0.55, -r * 0.2); ctx.closePath(); ctx.fill();
      circle(r * 0.55, -r * 0.28, r * 0.20, '#bbdefb', '#90a4ae');
      eyes(r * 0.55, -r * 0.28, r * 0.07, r * 0.13);
      circle(r * 1.02, -r * 0.38, r * 0.12, '#e53935');
    } else if (kind === 'cat') {
      ctx.fillStyle = '#ffb74d'; ctx.strokeStyle = '#e65100'; ctx.lineWidth = Math.max(2, r * 0.07);
      [-0.62, 0.62].forEach(function (o) {
        ctx.beginPath();
        ctx.moveTo(o * r - r * 0.34, -r * 0.55); ctx.lineTo(o * r, -r * 1.25); ctx.lineTo(o * r + r * 0.42, -r * 0.62);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      circle(0, 0, r, '#ffb74d', '#e65100');
      eyes(0, -r * 0.14, r * 0.11, r * 0.36);
      circle(0, r * 0.14, r * 0.11, '#e91e63');
      ctx.strokeStyle = '#bf360c'; ctx.lineWidth = Math.max(2, r * 0.06);
      [-1, 1].forEach(function (sgn) {
        ctx.beginPath(); ctx.moveTo(sgn * r * 0.45, r * 0.18); ctx.lineTo(sgn * r * 1.05, r * 0.05); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sgn * r * 0.45, r * 0.34); ctx.lineTo(sgn * r * 1.0, r * 0.45); ctx.stroke();
      });
    } else { // rocket
      ctx.fillStyle = '#eceff1'; ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = Math.max(2, r * 0.07);
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.25);
      ctx.quadraticCurveTo(r * 0.72, -r * 0.45, r * 0.58, r * 0.55);
      ctx.lineTo(-r * 0.58, r * 0.55);
      ctx.quadraticCurveTo(-r * 0.72, -r * 0.45, 0, -r * 1.25);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e53935';
      ctx.beginPath(); ctx.moveTo(-r * 0.55, r * 0.25); ctx.lineTo(-r * 1.05, r * 0.95); ctx.lineTo(-r * 0.42, r * 0.72); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(r * 0.55, r * 0.25); ctx.lineTo(r * 1.05, r * 0.95); ctx.lineTo(r * 0.42, r * 0.72); ctx.closePath(); ctx.fill();
      circle(0, -r * 0.28, r * 0.34, '#bbdefb', '#78909c');
      eyes(0, -r * 0.28, r * 0.08, r * 0.16);
      ctx.fillStyle = '#fb8c00';
      ctx.beginPath(); ctx.moveTo(-r * 0.30, r * 0.62); ctx.lineTo(0, r * 1.30); ctx.lineTo(r * 0.30, r * 0.62); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fdd835';
      ctx.beginPath(); ctx.moveTo(-r * 0.16, r * 0.62); ctx.lineTo(0, r * 1.02); ctx.lineTo(r * 0.16, r * 0.62); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function drawGoal(x, y, r) {
    var kind = state.theme.goal;
    ctx.save(); ctx.translate(x, y);
    if (kind === 'carrot') {
      ctx.strokeStyle = '#2e9e4f'; ctx.lineWidth = Math.max(3, r * 0.16); ctx.lineCap = 'round';
      [-0.4, 0, 0.4].forEach(function (o) {
        ctx.beginPath(); ctx.moveTo(0, -r * 0.55);
        ctx.quadraticCurveTo(o * r, -r * 1.05, o * r * 1.5, -r * 1.3); ctx.stroke();
      });
      ctx.fillStyle = '#ff8a3d'; ctx.strokeStyle = '#e65100'; ctx.lineWidth = Math.max(2, r * 0.08);
      ctx.beginPath(); ctx.moveTo(-r * 0.62, -r * 0.55); ctx.lineTo(r * 0.62, -r * 0.55); ctx.lineTo(0, r * 1.25); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#e65100';
      [-0.05, 0.4].forEach(function (yy) {
        ctx.beginPath(); ctx.moveTo(-r * (0.42 - yy * 0.3), r * yy); ctx.lineTo(r * (0.2 - yy * 0.2), r * yy); ctx.stroke();
      });
    } else if (kind === 'house') {
      ctx.fillStyle = '#fff3e0'; ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = Math.max(2, r * 0.08);
      ctx.fillRect(-r * 0.75, -r * 0.1, r * 1.5, r * 1.05); ctx.strokeRect(-r * 0.75, -r * 0.1, r * 1.5, r * 1.05);
      ctx.fillStyle = '#e53935';
      ctx.beginPath(); ctx.moveTo(-r * 1.0, -r * 0.1); ctx.lineTo(0, -r * 1.05); ctx.lineTo(r * 1.0, -r * 0.1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8d6e63'; ctx.fillRect(-r * 0.24, r * 0.32, r * 0.48, r * 0.63);
      circle(r * 0.13, r * 0.65, r * 0.06, '#fdd835');
      ctx.fillStyle = '#bbdefb'; ctx.fillRect(r * 0.38, r * 0.12, r * 0.34, r * 0.34);
    } else if (kind === 'cloud') {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#90caf9'; ctx.lineWidth = Math.max(2, r * 0.09);
      [[-0.55, 0.18, 0.52], [0, -0.18, 0.72], [0.58, 0.18, 0.52]].forEach(function (c) {
        ctx.beginPath(); ctx.arc(c[0] * r, c[1] * r, c[2] * r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      ctx.fillRect(-r * 1.05, r * 0.1, r * 2.1, r * 0.55);
      eyes(0, r * 0.05, r * 0.09, r * 0.3);
      ctx.strokeStyle = '#5e35b1'; ctx.lineWidth = Math.max(2, r * 0.07);
      ctx.beginPath(); ctx.arc(0, r * 0.22, r * 0.26, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    } else if (kind === 'fish') {
      ctx.fillStyle = '#29b6f6'; ctx.strokeStyle = '#0277bd'; ctx.lineWidth = Math.max(2, r * 0.08);
      ctx.beginPath(); ctx.ellipse(-r * 0.15, 0, r * 0.85, r * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.6, 0); ctx.lineTo(r * 1.25, -r * 0.6); ctx.lineTo(r * 1.25, r * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
      circle(-r * 0.55, -r * 0.12, r * 0.13, '#fff'); circle(-r * 0.55, -r * 0.12, r * 0.07, '#263238');
      ctx.strokeStyle = '#0277bd';
      ctx.beginPath(); ctx.arc(-r * 0.78, r * 0.18, r * 0.18, -0.4, 1.4); ctx.stroke();
      circle(-r * 0.1, r * 0.3, r * 0.12, 'rgba(255,255,255,.55)');
    } else { // star
      ctx.fillStyle = '#fdd835'; ctx.strokeStyle = '#f9a825'; ctx.lineWidth = Math.max(2, r * 0.09); ctx.lineJoin = 'round';
      ctx.beginPath();
      for (var i = 0; i < 10; i++) {
        var ang = -Math.PI / 2 + i * Math.PI / 5;
        var rad = i % 2 ? r * 0.52 : r * 1.15;
        var px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      eyes(0, -r * 0.08, r * 0.09, r * 0.3);
      ctx.strokeStyle = '#8d6e00'; ctx.lineWidth = Math.max(2, r * 0.07);
      ctx.beginPath(); ctx.arc(0, r * 0.12, r * 0.26, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- 입력 ---------- */
  function toCell(e) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width * state.maze.cols,
      y: (e.clientY - rect.top) / rect.height * state.maze.rows
    };
  }
  function near(p, q, r) { return Math.hypot(p.x - q.x, p.y - q.y) <= r; }

  // 벽에 닿기 직전의 마지막 안전한 지점 (자취가 벽 앞에서 멈추게)
  function safePointBefore(last, hitPoint) {
    var lo = 0, hi = 1;
    for (var i = 0; i < 14; i++) {
      var mid = (lo + hi) / 2;
      var x = last.x + (hitPoint.x - last.x) * mid;
      var y = last.y + (hitPoint.y - last.y) * mid;
      if (L.hitWall(state.maze, state.segments, x, y).hit) hi = mid; else lo = mid;
    }
    return {
      x: last.x + (hitPoint.x - last.x) * lo,
      y: last.y + (hitPoint.y - last.y) * lo
    };
  }

  // 경보만 울리고 자취는 그대로 둔다. 손을 떼고 멈춘 곳에서 이어 그리거나 되돌아간다.
  function triggerAlarm(seg, safePoint) {
    var now = Date.now();
    if (safePoint && state.trail.length) {
      var last = state.trail[state.trail.length - 1];
      if (Math.hypot(safePoint.x - last.x, safePoint.y - last.y) > 0.01) {
        state.trail.push(safePoint);
      }
    }
    state.drawing = false; state.pointerId = null;
    if (now < state.alarmCooldownUntil) {
      // 연속 접촉으로 경보가 반복되지 않게: 멈추기만 하고 소리/횟수는 올리지 않는다
      setStatus('벽이에요! 손을 떼고 멈춘 곳에서 이어서 그어요');
      draw();
      return;
    }
    state.alarms++; syncScore();
    state.alarmCooldownUntil = now + 1600;
    state.alarmSeg = seg; state.alarmUntil = now + 1100;
    $('alarmBanner').hidden = false;
    setStatus('벽에 닿았어요! 손을 떼고 멈춘 곳에서 이어서 그어요');
    alarmSound();
    if (navigator.vibrate) { try { navigator.vibrate([120, 60, 120]); } catch (e) {} }
    draw();
    var seq = ++state.alarmSeq;
    setTimeout(function () {
      if (seq !== state.alarmSeq) return;
      state.alarmSeg = null;
      $('alarmBanner').hidden = true;
      if (!state.done) setStatus('멈춘 곳을 눌러서 이어서 그어요');
      draw();
    }, 1150);
  }

  function complete() {
    state.done = true; state.drawing = false;
    // 경보 배너가 떠 있는 채로 탈출하면 두 배너가 겹쳐 다음 버튼이 잘린다
    state.alarmSeq++; state.alarmSeg = null;
    $('alarmBanner').hidden = true;
    state.wins++; storeSet('maze-wins', String(state.wins));
    syncScore();
    $('winBanner').hidden = false;
    setStatus('탈출 성공! 잘했어요 🎉');
    winSound();
    if (navigator.vibrate) { try { navigator.vibrate([80, 50, 80, 50, 160]); } catch (e) {} }
    draw();
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (!state.maze || state.done || state.drawing) return; // 다른 손가락이 자취를 초기화하지 않게
    e.preventDefault(); ensureAudio();
    var p = toCell(e);
    var head = state.trail.length ? state.trail[state.trail.length - 1] : null;
    if (near(p, state.maze.start, 0.75) && (!head || near(head, state.maze.start, 0.75))) {
      state.trail = [{ x: state.maze.start.x, y: state.maze.start.y }];
    } else if (head && near(p, head, 0.75)) {
      // 이어서 그리기
    } else {
      setStatus(head ? '멈춘 곳(주인공)을 눌러서 이어서 그어요' : '출발점(초록 칸)에서 눌러서 시작해요');
      popSound(); return;
    }
    state.drawing = true; state.pointerId = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    setStatus('벽에 닿지 않게 따라가요…');
    draw();
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!state.drawing || e.pointerId !== state.pointerId || state.done) return;
    e.preventDefault();
    var events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (var i = 0; i < events.length; i++) {
      var p = toCell(events[i]);
      var last = state.trail[state.trail.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) < 0.03) continue;
      var hit = L.segmentHit(state.maze, state.segments, last.x, last.y, p.x, p.y);
      // 빠르게 그어 목표를 지나쳐 벽까지 닿아도, 목표를 먼저 지났으면 탈출로 인정한다
      var goalDist = L.pointSegmentDistance(state.maze.goal.x, state.maze.goal.y,
        { x1: last.x, y1: last.y, x2: p.x, y2: p.y });
      if (goalDist <= 0.48 && (!hit.hit ||
          Math.hypot(state.maze.goal.x - last.x, state.maze.goal.y - last.y) <
          Math.hypot(hit.x - last.x, hit.y - last.y))) {
        state.trail.push(p); complete(); return;
      }
      if (hit.hit) {
        triggerAlarm(hit.segment, safePointBefore(last, { x: hit.x, y: hit.y }));
        return;
      }
      // 왔던 길을 되돌아가면 자취를 그 지점까지 줄인다
      var backtracked = false;
      var from = state.trail.length - 8;
      var to = 0; // 긴 막다른 길도 끝까지 되돌아갈 수 있게 전체 자취를 본다
      for (var j = from; j >= to; j--) {
        if (near(p, state.trail[j], 0.09)) {
          state.trail.length = j + 1;
          backtracked = true;
          break;
        }
      }
      if (backtracked) continue;
      state.trail.push(p);
      if (state.trail.length > 6000) { // 시작 부분을 버리지 않고 촘촘한 점만 솎는다
        var kept = state.trail.filter(function (_, idx) { return idx % 2 === 0; });
        kept.push(state.trail[state.trail.length - 1]);
        state.trail = kept;
      }
    }
    draw();
  });

  function endPointer(e) {
    if (e.pointerId !== state.pointerId) return;
    state.drawing = false; state.pointerId = null;
    if (!state.done && state.trail.length > 1) setStatus('끝난 곳을 눌러서 이어서 그어요');
    draw();
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ---------- 화면 전환/버튼 ---------- */
  function showGame() {
    var seq = ++state.transitionSeq;
    $('home').hidden = true;
    $('home').classList.remove('enter');
    var game = $('game');
    game.hidden = false;
    game.classList.remove('enter');
    void game.offsetWidth; // 애니메이션 재시작
    game.classList.add('enter');
    window.scrollTo(0, 0);
    newMaze();
    var overlay = $('startOverlay');
    overlay.hidden = false;
    overlay.classList.remove('run');
    void overlay.offsetWidth;
    overlay.classList.add('run');
    setTimeout(function () {
      if (seq === state.transitionSeq) overlay.hidden = true;
    }, 980);
  }
  function showHome() {
    ++state.transitionSeq;
    $('startOverlay').hidden = true;
    $('game').hidden = true;
    $('game').classList.remove('enter');
    var home = $('home');
    home.hidden = false;
    home.classList.remove('enter');
    void home.offsetWidth;
    home.classList.add('enter');
    window.scrollTo(0, 0);
    syncScore(); syncLevelButtons();
  }
  $('startBtn').addEventListener('click', function () { ensureAudio(); popSound(); showGame(); });
  $('homeBtn').addEventListener('click', function () { popSound(); showHome(); });
  $('newBtn').addEventListener('click', function () { popSound(); newMaze(); });
  $('nextBtn').addEventListener('click', function () { popSound(); newMaze(); });

  var soundBtn = $('soundBtn');
  function syncSound() {
    soundBtn.textContent = state.sound ? '🔊 소리' : '🔇 소리';
    soundBtn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
  }
  soundBtn.addEventListener('click', function () {
    state.sound = !state.sound;
    storeSet('maze-sound', state.sound ? 'on' : 'off');
    syncSound(); if (state.sound) popSound();
  });

  /* ---------- 크기 고정 (주소창 접힘에 판이 줄지 않게) ---------- */
  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (Math.abs(window.innerWidth - lastW) < 2) return; // 높이만 변하면 무시
    lastW = window.innerWidth;
    document.documentElement.style.setProperty('--app-h', window.innerHeight + 'px');
    if (!$('game').hidden) { resizeBoard(); draw(); }
  });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () {
      lastW = window.innerWidth;
      document.documentElement.style.setProperty('--app-h', window.innerHeight + 'px');
      if (!$('game').hidden) { resizeBoard(); draw(); }
    }, 250);
  });

  // 출발점 반짝임
  (function loop() {
    state.pulse += 0.06;
    if (!$('game').hidden && state.maze && !state.trail.length && !state.done) draw();
    requestAnimationFrame(loop);
  })();

  buildLevelButtons($('homeLevels'));
  buildLevelButtons($('gameLevels'));
  syncLevelButtons(); syncSound(); syncScore();
})();
