/*
 * APM live simulation engine — 샘플 데이터 실시간 시뮬레이션
 * ---------------------------------------------------------------
 * 실제 디바이스 데이터가 아니다. 화면 예시를 살아 있게 보이도록
 * 랜덤워크 + 사인 + 가끔 스파이크로 값을 흔드는 시뮬레이션이다.
 *
 * 두 가지 방식으로 쓴다:
 *  1) 컴포넌트(renderVals)에서 window.APM.wv(t, i, base, amp) 같은
 *     결정적 함수로 값을 계산한다. 같은 t면 같은 값이라 시나리오
 *     재생과 싸우지 않는다.
 *  2) 엔진이 모든 페이지 main 맨 위에 실시간 스트립(지표 4개 +
 *     스파크라인 + 최근 이벤트 + 시계/업타임)을 얹고 1초마다 갱신한다.
 *     스트립 노드는 엔진 소유라 컴포넌트 재렌더와 충돌하지 않는다.
 *     템플릿에 data-live="지표키" 를 붙인 노드도 같은 값으로 갱신한다.
 *
 * 컨트롤: 우하단 #skin-controls 에 일시정지/배속 버튼을 붙인다.
 * prefers-reduced-motion이면 멈춘 상태로 시작하고 트윈을 끈다.
 * 탭이 숨겨지면 틱을 멈추고, pagehide에서 정리한다.
 */
(function (global) {
  'use strict';

  // ---------- 순수 코어 (Node 테스트 가능) ----------
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  // 결정적 1D value-noise: 정수 격자 해시를 smoothstep으로 보간
  function noise1(seed, x) {
    const xi = Math.floor(x), xf = x - xi;
    const u = xf * xf * (3 - 2 * xf);
    const g = (n) => {
      let h = (seed ^ Math.imul(n + 1, 2654435761)) >>> 0;
      h ^= h >> 15; h = Math.imul(h, 2246822519); h ^= h >> 13;
      return (h >>> 0) / 4294967295;
    };
    return g(xi) + (g(xi + 1) - g(xi)) * u; // 0..1
  }
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // 기존 페이지 wv(i, base, amp) 대체: 사인 + 노이즈, base ± 1.2*amp 안으로 제한
  function wv(t, i, base, amp) {
    const n = noise1(0x9e3779b9 ^ (i * 7919), t * 0.35 + i * 13.7) * 2 - 1;
    const v = base + amp * (0.65 * Math.sin(t * 0.9 + i * 1.7) + 0.55 * n);
    return Math.max(0, clamp(v, base - 1.2 * amp, base + 1.2 * amp));
  }

  // 상태형 랜덤워크: 평균 회귀 + 사인 + 가끔 스파이크(지수 감쇠)
  function makeWalk(cfg, rng) {
    rng = rng || Math.random;
    let v = cfg.base, spike = 0, phase = rng() * Math.PI * 2;
    return {
      get value() { return clamp(v + spike, cfg.min, cfg.max); },
      step(dt) {
        phase += dt * 0.25;
        const target = cfg.base + cfg.amp * 0.55 * Math.sin(phase);
        v += (target - v) * 0.18 * dt + (rng() - 0.5) * cfg.amp * 0.55 * Math.sqrt(dt);
        v = clamp(v, cfg.min, cfg.max);
        if (rng() < 0.015 * dt) spike = cfg.amp * (2.2 + rng() * 3.4) * (rng() < 0.85 ? 1 : -0.7);
        spike *= Math.pow(0.68, dt);
        if (Math.abs(spike) < cfg.amp * 0.02) spike = 0;
        return this.value;
      },
      get spiking() { return spike !== 0; }
    };
  }

  // 임계값 상태: dir 'high'면 클수록 나쁨, 'low'면 작을수록 나쁨
  function statusOf(cfg, v) {
    if (cfg.bad == null) return 'ok';
    if (cfg.dir === 'low') return v <= cfg.bad ? 'bad' : (v <= cfg.warn ? 'warn' : 'ok');
    return v >= cfg.bad ? 'bad' : (v >= cfg.warn ? 'warn' : 'ok');
  }

  function fmt(v, dec) {
    const s = v.toFixed(dec || 0);
    return dec ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function ago(sec) {
    sec = Math.max(0, Math.round(sec));
    if (sec < 5) return '방금 전';
    if (sec < 60) return sec + '초 전';
    if (sec < 3600) return Math.floor(sec / 60) + '분 전';
    return Math.floor(sec / 3600) + '시간 ' + Math.floor(sec % 3600 / 60) + '분 전';
  }
  function clockStr(baseSec, t) {
    const b = baseSec + t;
    return [Math.floor(b / 3600) % 24, Math.floor(b / 60) % 60, b % 60]
      .map((x) => String(x).padStart(2, '0')).join(':');
  }
  function uptimeStr(sec) {
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return h + '시간 ' + String(m).padStart(2, '0') + '분 ' + String(s).padStart(2, '0') + '초';
  }

  const APM = { wv, makeWalk, statusOf, fmt, ago, clockStr, uptimeStr, noise1, hashStr, clamp,
    paused: false, speed: 1, t: 0 };
  global.APM = APM;
  if (typeof module !== 'undefined' && module.exports) module.exports = APM;
  if (typeof document === 'undefined') return;

  // ---------- 페이지별 지표 (Adaptive AUTOSAR 모니터 샘플 범위) ----------
  const M = {
    cpu:   { label: 'CPU 사용률', unit: '%', base: 38, amp: 9, min: 4, max: 99, dec: 0, warn: 75, bad: 90, bar: 100 },
    mem:   { label: '메모리', unit: 'GB', base: 5.4, amp: 0.35, min: 3.8, max: 15.5, dec: 1, warn: 12.8, bad: 14.5, bar: 16 },
    temp:  { label: 'SoC 온도', unit: '°C', base: 71, amp: 3.5, min: 45, max: 97, dec: 0, warn: 82, bad: 90, bar: 100 },
    lat:   { label: 'SOME/IP 지연 p99', unit: 'ms', base: 4.2, amp: 1.6, min: 0.4, max: 48, dec: 1, warn: 15, bad: 30, bar: 40 },
    thr:   { label: 'eth0 트래픽', unit: 'Mbps', base: 38, amp: 9, min: 2, max: 96, dec: 0, warn: 85, bad: 95, bar: 100 },
    cam:   { label: '전방 카메라', unit: 'Hz', base: 30, amp: 0.8, min: 18, max: 31, dec: 1, warn: 27, bad: 24, bar: 30, dir: 'low' },
    lidar: { label: 'LiDAR', unit: 'Hz', base: 10, amp: 0.35, min: 5, max: 10.4, dec: 1, warn: 9.2, bad: 8, bar: 10, dir: 'low' },
    gptp:  { label: 'gPTP 오프셋', unit: 'µs', base: 12, amp: 7, min: 0, max: 240, dec: 0, warn: 80, bad: 150, bar: 200 },
    drop:  { label: '센서 드롭률', unit: '%', base: 0.4, amp: 0.35, min: 0, max: 9, dec: 1, warn: 2, bad: 5, bar: 8 },
    lograte:{ label: '로그 유입', unit: '건/s', base: 46, amp: 14, min: 4, max: 380, dec: 0, warn: 200, bad: 300, bar: 360 },
    errrate:{ label: 'ERROR 비율', unit: '%', base: 1.8, amp: 1.1, min: 0, max: 42, dec: 1, warn: 8, bad: 20, bar: 40 },
    alarms:{ label: '활성 알람', unit: '건', base: 4, amp: 1.4, min: 0, max: 18, dec: 0, warn: 7, bad: 12, bar: 16 },
    procs: { label: '실행 중 프로세스', unit: '개', base: 42, amp: 1.2, min: 36, max: 48, dec: 0, bar: 48 },
    restarts:{ label: '누적 재시작', unit: '회', base: 3, amp: 0.5, min: 3, max: 9, dec: 0, warn: 6, bad: 8, bar: 9 },
    io:    { label: '디스크 쓰기', unit: 'MB/s', base: 1.8, amp: 0.8, min: 0, max: 14, dec: 1, warn: 9, bad: 12, bar: 14 },
    persist:{ label: '/var/persist', unit: '%', base: 85, amp: 0.7, min: 70, max: 99, dec: 1, warn: 88, bad: 95, bar: 100 },
    npu:   { label: 'NPU 사용률', unit: '%', base: 57, amp: 13, min: 5, max: 99, dec: 0, warn: 85, bad: 95, bar: 100 },
    infer: { label: '추론 지연', unit: 'ms', base: 11.2, amp: 2.6, min: 4, max: 80, dec: 1, warn: 30, bad: 50, bar: 60 },
    deadline:{ label: 'Deadline 초과(분)', unit: '회', base: 2, amp: 1.3, min: 0, max: 16, dec: 0, warn: 6, bad: 10, bar: 14 },
    denied:{ label: 'IAM 접근 거부', unit: '건/분', base: 0.6, amp: 0.7, min: 0, max: 14, dec: 1, warn: 4, bad: 8, bar: 12 },
    macfail:{ label: 'SecOC MAC 실패', unit: '건/분', base: 0.1, amp: 0.35, min: 0, max: 10, dec: 1, warn: 2, bad: 5, bar: 8 },
    certd: { label: '인증서 만료까지', unit: '일', base: 38, amp: 0.02, min: 0, max: 90, dec: 2, warn: 45, bad: 14, bar: 90, dir: 'low' },
    verify:{ label: '감사 로그 검증', unit: '건/s', base: 1240, amp: 260, min: 200, max: 3200, dec: 0, bar: 3200 },
    rec:   { label: '녹화 비트레이트', unit: 'Mbps', base: 64, amp: 11, min: 8, max: 140, dec: 0, warn: 120, bad: 135, bar: 140 },
    offers:{ label: 'Offered 서비스', unit: '개', base: 61, amp: 1.1, min: 52, max: 64, dec: 0, warn: 59, bad: 56, bar: 64, dir: 'low' }
  };
  const PAGES = {
    Main: ['cpu', 'mem', 'lat', 'alarms'], RES: ['cpu', 'mem', 'temp', 'io'],
    SNS: ['cam', 'lidar', 'gptp', 'drop'], COM: ['thr', 'lat', 'offers', 'gptp'],
    EM: ['procs', 'restarts', 'cpu', 'mem'], SM: ['procs', 'cpu', 'lat', 'alarms'],
    ALM: ['alarms', 'cpu', 'deadline', 'temp'], LOG: ['lograte', 'errrate', 'cpu', 'io'],
    PER: ['persist', 'io', 'mem', 'cpu'], PHM: ['deadline', 'cpu', 'temp', 'alarms'],
    AI: ['npu', 'infer', 'temp', 'mem'], MF: ['offers', 'procs', 'cpu', 'lat'],
    REC: ['rec', 'io', 'cpu', 'mem'], TL: ['procs', 'offers', 'cpu', 'lat'],
    SEC: ['denied', 'macfail', 'certd', 'alarms'],
    'SEC-IAM': ['denied', 'cpu', 'lat', 'alarms'], 'SEC-PERM': ['denied', 'offers', 'cpu', 'lat'],
    'SEC-SECOC': ['macfail', 'thr', 'lat', 'gptp'], 'SEC-BOOT': ['temp', 'cpu', 'procs', 'certd'],
    'SEC-CERT': ['certd', 'denied', 'cpu', 'lat'], 'SEC-IDS': ['denied', 'macfail', 'alarms', 'thr'],
    'SEC-AUDIT': ['verify', 'io', 'cpu', 'denied']
  };
  const FEED = [
    ['INFO', 'EM', 'health report ok (42 processes)'], ['INFO', 'COM', 'OfferService ObjectList 0x1001:1 갱신'],
    ['INFO', 'CTRL', 'cycle 10ms, jitter 0.3ms'], ['WARN', 'PLAN', 'cycle overrun 21.4ms > budget 20ms'],
    ['INFO', 'PER', 'flush 3 keys (planning.cfg)'], ['INFO', 'AIIN', 'batch 4 done, 11.2ms'],
    ['INFO', 'SNS', 'camera frame sync ok (gPTP locked)'], ['WARN', 'PHM', 'planning_app Deadline 근접 (18/20ms)'],
    ['INFO', 'SM', 'FG 상태 유지: Running'], ['INFO', 'LOG', 'DLT 버퍼 정상 범위'],
    ['WARN', 'COM', 'FindService 재시도 1회'], ['INFO', 'RES', '메모리 기준선 이내']
  ];

  // ---------- DOM 엔진 ----------
  const reduced = global.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    const saved = JSON.parse(localStorage.getItem('apm-live') || '{}');
    if (saved.paused) APM.paused = true;
    if (saved.speed === 4) APM.speed = 4;
  } catch (e) {}
  if (reduced) APM.paused = true;

  const page = (location.pathname.split('/').pop() || 'Main.html').replace(/\.html$/, '');
  const keys = PAGES[page] || ['cpu', 'mem', 'lat', 'temp'];
  const walks = {};
  keys.forEach((k) => { walks[k] = makeWalk(M[k]); });
  const history = [];
  let timer = null, strip = null, cells = {}, spark = null, feedEl = null,
      clockEl = null, upEl = null, updEl = null, dotEl = null, lastTickAt = Date.now(),
      feedIdx = Math.floor(Math.random() * FEED.length), bootBase = 3 * 3600 + 12 * 60;

  function save() {
    try { localStorage.setItem('apm-live', JSON.stringify({ paused: APM.paused, speed: APM.speed })); } catch (e) {}
  }

  function buildStrip(main) {
    strip = document.createElement('section');
    strip.className = 'live-strip';
    strip.setAttribute('aria-label', '실시간 시뮬레이션 지표 (샘플 데이터)');
    strip.innerHTML =
      '<div class="live-head">' +
        '<span class="live-dot" aria-hidden="true"></span>' +
        '<strong>실시간 시뮬레이션</strong><span class="live-sub">샘플 데이터 · 실제 디바이스 아님</span>' +
        '<span class="live-clock" data-live-clock></span>' +
        '<span class="live-sub">업타임 <span data-live-uptime></span></span>' +
        '<span class="live-sub" data-live-updated></span>' +
      '</div>' +
      '<div class="live-grid">' +
        keys.map((k) =>
          '<div class="live-cell"><div class="live-label">' + M[k].label + '</div>' +
          '<div class="live-val"><span data-live="' + k + '">—</span><span class="live-unit">' + M[k].unit + '</span>' +
          '<span class="live-badge" data-live-badge="' + k + '">정상</span></div>' +
          '<div class="live-bar"><div data-live-bar="' + k + '"></div></div></div>').join('') +
        '<div class="live-cell live-spark-cell"><div class="live-label">' + M[keys[0]].label + ' 추이 (최근 60초)</div>' +
        '<canvas class="live-spark" width="220" height="36" aria-hidden="true"></canvas></div>' +
      '</div>' +
      '<div class="live-feed" aria-live="off"></div>';
    main.insertBefore(strip, main.firstChild);
    keys.forEach((k) => {
      cells[k] = {
        val: strip.querySelector('[data-live="' + k + '"]'),
        bar: strip.querySelector('[data-live-bar="' + k + '"]'),
        badge: strip.querySelector('[data-live-badge="' + k + '"]'),
        shown: walks[k].value, raf: 0
      };
    });
    spark = strip.querySelector('.live-spark');
    feedEl = strip.querySelector('.live-feed');
    clockEl = strip.querySelector('[data-live-clock]');
    upEl = strip.querySelector('[data-live-uptime]');
    updEl = strip.querySelector('[data-live-updated]');
    dotEl = strip.querySelector('.live-dot');
  }

  function drawSpark() {
    if (!spark || !spark.getContext) return;
    const ctx = spark.getContext('2d'), W = spark.width, H = spark.height, cfg = M[keys[0]];
    ctx.clearRect(0, 0, W, H);
    if (history.length < 2) return;
    const lo = Math.min(cfg.min, Math.min.apply(null, history));
    const hi = Math.max(cfg.bar || cfg.max, Math.max.apply(null, history));
    const X = (i) => i / 59 * (W - 4) + 2;
    const Y = (v) => H - 3 - (v - lo) / Math.max(1e-9, hi - lo) * (H - 8);
    const cs = getComputedStyle(document.documentElement);
    ctx.beginPath();
    history.forEach((v, i) => { const x = X(i + 60 - history.length), y = Y(v); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.strokeStyle = cs.getPropertyValue('--hero').trim() || '#FF7A59';
    ctx.lineWidth = 1.6; ctx.stroke();
    ctx.lineTo(X(59), H); ctx.lineTo(X(60 - history.length), H); ctx.closePath();
    ctx.fillStyle = 'rgba(255,122,89,0.14)'; ctx.fill();
    const lv = history[history.length - 1];
    ctx.beginPath(); ctx.arc(X(59), Y(lv), 2.4, 0, 7);
    ctx.fillStyle = cs.getPropertyValue('--hero').trim() || '#FF7A59'; ctx.fill();
  }

  function tween(cell, cfg, target) {
    if (reduced) { cell.shown = target; cell.val.textContent = fmt(target, cfg.dec); return; }
    cancelAnimationFrame(cell.raf);
    const from = cell.shown, start = performance.now(), dur = 550;
    const frame = (now) => {
      const p = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - p, 3);
      cell.shown = from + (target - from) * e;
      cell.val.textContent = fmt(cell.shown, cfg.dec);
      if (p < 1) cell.raf = requestAnimationFrame(frame);
    };
    cell.raf = requestAnimationFrame(frame);
  }

  const STATUS_TXT = { ok: '정상', warn: '주의', bad: '이상' };
  function render() {
    keys.forEach((k) => {
      const cfg = M[k], v = walks[k].value, cell = cells[k];
      tween(cell, cfg, v);
      cell.bar.style.width = clamp(v / (cfg.bar || cfg.max) * 100, 0, 100) + '%';
      const st = statusOf(cfg, v);
      cell.bar.dataset.st = st;
      if (cell.badge.dataset.st !== st) {
        cell.badge.dataset.st = st;
        cell.badge.textContent = STATUS_TXT[st];
        cell.badge.classList.remove('live-flip'); void cell.badge.offsetWidth;
        if (!reduced) cell.badge.classList.add('live-flip');
      }
    });
    // 템플릿에 data-live로 표시된 엔진 소유 노드(스트립 밖)도 같은 값으로
    document.querySelectorAll('[data-live]').forEach((el) => {
      const k = el.getAttribute('data-live');
      if (walks[k] && !strip.contains(el)) el.textContent = fmt(walks[k].value, M[k].dec) + M[k].unit;
    });
    history.push(walks[keys[0]].value);
    if (history.length > 60) history.shift();
    drawSpark();
    const now = new Date();
    clockEl.textContent = [now.getHours(), now.getMinutes(), now.getSeconds()]
      .map((x) => String(x).padStart(2, '0')).join(':');
    upEl.textContent = uptimeStr(bootBase + APM.t);
    updEl.textContent = APM.paused ? '일시정지됨' : '방금 갱신';
    if (dotEl) dotEl.classList.toggle('live-dot-paused', APM.paused);
  }

  function pushFeed() {
    if (!feedEl) return;
    const f = FEED[feedIdx++ % FEED.length];
    const now = new Date();
    const ts = [now.getHours(), now.getMinutes(), now.getSeconds()]
      .map((x) => String(x).padStart(2, '0')).join(':');
    feedEl.innerHTML = '<span class="live-feed-lvl" data-lvl="' + f[0] + '">' + f[0] + '</span>' +
      '<span class="live-feed-ts">' + ts + '</span><span>' + f[1] + ' · ' + f[2] + '</span>';
    feedEl.classList.remove('live-feed-in'); void feedEl.offsetWidth;
    if (!reduced) feedEl.classList.add('live-feed-in');
  }

  function tick() {
    APM.t += APM.speed;
    keys.forEach((k) => walks[k].step(APM.speed));
    lastTickAt = Date.now();
    render();
    if (APM.t % 4 < APM.speed) pushFeed();
  }
  function startTimer() {
    stopTimer();
    if (APM.paused || document.hidden) return;
    timer = setInterval(tick, 1000);
  }
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

  function addControls() {
    const box = document.getElementById('skin-controls');
    if (!box || box.querySelector('#live-pause')) return;
    const pause = document.createElement('button');
    pause.type = 'button'; pause.id = 'live-pause';
    const speed = document.createElement('button');
    speed.type = 'button'; speed.id = 'live-speed';
    const sync = () => {
      pause.textContent = APM.paused ? '▶ 실시간' : '⏸ 실시간';
      pause.setAttribute('aria-pressed', APM.paused ? 'true' : 'false');
      speed.textContent = APM.speed + 'x';
    };
    pause.onclick = () => {
      APM.paused = !APM.paused; save(); sync(); startTimer(); render();
      if (!APM.paused) tick();
    };
    speed.onclick = () => { APM.speed = APM.speed === 1 ? 4 : 1; save(); sync(); };
    box.insertBefore(speed, box.firstChild);
    box.insertBefore(pause, box.firstChild);
    sync();
  }

  function init() {
    let tries = 0;
    const find = () => {
      // 대부분 <main>이 있지만 TL·SEC 일부는 헤더 아래 패딩 div가 본문이다
      let main = document.querySelector('#dc-root main');
      if (!main) {
        const header = document.querySelector('#dc-root header');
        if (header && header.parentElement) {
          main = Array.prototype.find.call(header.parentElement.children, (el) =>
            el !== header && /flex-direction:\s*column/.test(el.getAttribute('style') || ''));
        }
      }
      if (main) {
        buildStrip(main);
        // 초기 히스토리 60초치를 미리 채워 스파크라인이 바로 보이게 한다
        const seedWalk = makeWalk(M[keys[0]]);
        for (let i = 0; i < 59; i++) history.push(seedWalk.step(1));
        render(); pushFeed(); addControls(); startTimer();
        return;
      }
      if (++tries < 180) requestAnimationFrame(find);
    };
    find();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopTimer();
      else { startTimer(); if (!APM.paused) tick(); }
    });
    global.addEventListener('pagehide', stopTimer);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
