(function () {
  'use strict';
  var L = window.HomeBattleLogic;
  var $ = function (id) { return document.getElementById(id); };

  var els = {};
  ['home','game','banner','soloBtn','duelBtn','markerRow','showMarkerBtn','markerScreen',
   'markerFill','closeMarkerBtn','nameInput','serverInput','createRoomBtn','joinRoomBtn',
   'roomCodeInput','lobby','lobbyText','inviteText','readyBtn','startOnlineBtn','leaveRoomBtn',
   'demoToggle','soundToggle','vibrateToggle','cam','demoBg','fx','vignette','flash',
   'quitBtn','hpName','hpNum','hpFill','oppWrap','oppName','oppNum','oppFill','scoreBox',
   'roundBox','orientBar','headingBox','gyroBtn','calibrateBtn','centerMsg','markerHint','hitmarker','damageLayer','muzzle','ammoNum',
   'reloadMsg','manualHitBtn','manualTakenBtn','reloadBtn','fireBtn','result','resultTitle','resultText',
   'againBtn','resultHomeBtn'].forEach(function (id) { els[id] = $(id); });
  var gunEl = document.querySelector('.gun');

  // ---------- 설정 ----------
  var settings = L.sanitizeSettings(loadJson('home-battle-settings'));
  function loadJson(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function saveSettings() {
    settings.name = els.nameInput.value.trim().slice(0, 12);
    try { localStorage.setItem('home-battle-settings', JSON.stringify(settings)); } catch (e) {}
  }
  els.nameInput.value = settings.name;
  els.demoToggle.checked = settings.demo;
  els.soundToggle.checked = settings.sound;
  els.vibrateToggle.checked = settings.vibrate;
  try { els.serverInput.value = localStorage.getItem('home-battle-server') || ''; } catch (e) {}

  function showBanner(msg) {
    els.banner.textContent = msg;
    els.banner.hidden = !msg;
  }

  // 마커 색 칩
  L.MARKERS.forEach(function (m) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'marker-chip';
    b.setAttribute('aria-pressed', settings.markerId === m.id ? 'true' : 'false');
    b.innerHTML = '<span class="swatch" style="background:' + m.css + '"></span>' + m.name;
    b.addEventListener('click', function () {
      settings.markerId = m.id; saveSettings();
      Array.prototype.forEach.call(els.markerRow.children, function (c) {
        c.setAttribute('aria-pressed', c === b ? 'true' : 'false');
      });
    });
    els.markerRow.appendChild(b);
  });
  els.showMarkerBtn.addEventListener('click', function () {
    els.markerFill.style.background = L.markerById(settings.markerId).css;
    els.markerScreen.hidden = false;
  });
  els.closeMarkerBtn.addEventListener('click', function () { els.markerScreen.hidden = true; });
  [els.demoToggle, els.soundToggle, els.vibrateToggle].forEach(function (t) {
    t.addEventListener('change', function () {
      settings.demo = els.demoToggle.checked;
      settings.sound = els.soundToggle.checked;
      settings.vibrate = els.vibrateToggle.checked;
      saveSettings();
    });
  });
  els.nameInput.addEventListener('change', saveSettings);

  // 화면 높이 고정 (주소창 접힘에 흔들리지 않게 너비가 바뀔 때만 다시 잰다)
  var lastWidth = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth !== lastWidth) {
      lastWidth = window.innerWidth;
      document.documentElement.style.setProperty('--app-h', window.innerHeight + 'px');
      sizeCanvas();
    }
  });

  // ---------- 소리/진동 ----------
  var audioCtx = null;
  function beep(freq, dur, type, gain, slideTo) {
    if (!settings.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'square'; o.frequency.value = freq;
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + dur);
      g.gain.setValueAtTime(gain || 0.12, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) {}
  }
  function noiseBurst(dur, gain) {
    if (!settings.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var len = Math.floor(audioCtx.sampleRate * dur);
      var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = audioCtx.createBufferSource(); src.buffer = buf;
      var f = audioCtx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
      var g = audioCtx.createGain(); g.gain.value = gain || 0.25;
      src.connect(f); f.connect(g); g.connect(audioCtx.destination);
      src.start();
    } catch (e) {}
  }
  function buzz(ms) { if (settings.vibrate && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} } }
  var sfx = {
    fire: function () { noiseBurst(0.14, 0.3); beep(160, 0.1, 'sawtooth', 0.1, 60); },
    empty: function () { beep(900, 0.05, 'square', 0.06); },
    reload: function () { beep(500, 0.07, 'square', 0.08); setTimeout(function () { beep(760, 0.07, 'square', 0.08); }, 500); },
    hit: function () { beep(1320, 0.09, 'sine', 0.14); },
    down: function () { beep(880, 0.35, 'triangle', 0.16, 220); },
    taken: function () { beep(220, 0.18, 'sawtooth', 0.14, 110); },
    win: function () { [660, 880, 1100].forEach(function (f, i) { setTimeout(function () { beep(f, 0.22, 'triangle', 0.15); }, i * 160); }); }
  };

  // ---------- 게임 상태 ----------
  var mode = null; // solo | duel | online
  var me = L.createFighter();
  var opp = L.createFighter();
  var playing = false;
  var stream = null;
  var usingDemo = false;
  var rafId = 0, lastFrame = 0;
  var drones = [], dronesDown = 0, soloEndsAt = 0, lastSpawn = 0;
  var demoTarget = null; // 연습 대결용 움직이는 마커
  var lastDetect = null, lastDetectAt = 0;
  var sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = 160; sampleCanvas.height = 120;
  var roundNo = 1;
  var fireLockedUntil = 0;

  // 방향 고정 AR: 현재 보는 방향(월드 방위각/높이각, 도)
  var view = { heading: 0, pitch: 0 };
  var rawView = null;              // 센서가 준 원본 방향
  var headingOffset = 0, pitchOffset = 0; // 보정값 (현재 방향 = 정면)
  var gyroOn = false, gyroSeenAt = 0, gyroWanted = false;
  var dragState = null;

  function currentView() { return view; }
  function applyRawView() {
    if (!rawView) return;
    var targetHeading = L.normalizeAngle(rawView.heading - headingOffset);
    var targetPitch = L.clamp(rawView.pitch - pitchOffset, -65, 65);
    // 각도 순환을 고려한 부드러운 따라가기 (떨림 방지)
    view.heading = L.normalizeAngle(
      view.heading + L.angleDelta(targetHeading, view.heading) * 0.45);
    view.pitch += (targetPitch - view.pitch) * 0.45;
  }
  function onOrientation(e) {
    var v = L.orientationToView(e.alpha, e.beta, e.gamma, e.webkitCompassHeading);
    if (!v) return;
    var first = !rawView;
    rawView = v; gyroSeenAt = Date.now();
    if (first) {
      // 처음 잡힌 방향을 정면으로 삼아 드론이 앞에 있게 한다
      headingOffset = v.heading; pitchOffset = v.pitch;
      view.heading = 0; view.pitch = 0;
    }
    gyroOn = true;
    els.gyroBtn.textContent = '방향 센서 켜짐';
    applyRawView();
  }
  function startGyro() {
    gyroWanted = true;
    if (typeof DeviceOrientationEvent === 'undefined') {
      els.gyroBtn.textContent = '센서 없음 · 끌어서 둘러보기';
      return;
    }
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      // iOS: 사용자 탭에서만 권한을 물을 수 있다
      els.gyroBtn.textContent = '방향 센서 켜기';
      return;
    }
    window.addEventListener('deviceorientation', onOrientation);
    els.gyroBtn.textContent = '센서 기다리는 중…';
    setTimeout(function () {
      if (gyroWanted && !gyroOn) els.gyroBtn.textContent = '센서 없음 · 끌어서 둘러보기';
    }, 2500);
  }
  els.gyroBtn.addEventListener('click', function () {
    if (typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then(function (res) {
        if (res === 'granted') {
          window.addEventListener('deviceorientation', onOrientation);
          els.gyroBtn.textContent = '센서 기다리는 중…';
        } else {
          els.gyroBtn.textContent = '센서 거부됨 · 끌어서 둘러보기';
        }
      }).catch(function () {
        els.gyroBtn.textContent = '센서 거부됨 · 끌어서 둘러보기';
      });
    } else startGyro();
  });
  els.calibrateBtn.addEventListener('click', function () {
    if (rawView) {
      headingOffset = rawView.heading; pitchOffset = rawView.pitch;
    } else {
      view.heading = 0; view.pitch = 0;
    }
    centerMsg('지금 방향이 정면이에요', 900);
  });
  function updateHeadingBox() {
    if (mode !== 'solo') return;
    var h = Math.round(L.normalizeAngle(view.heading));
    var p = Math.round(view.pitch);
    els.headingBox.textContent = '방향 ' + (h > 0 ? '+' : '') + h + '° · 위아래 ' +
      (p > 0 ? '+' : '') + p + '°' + (gyroOn ? ' · 센서' : ' · 끌어서 둘러보기');
  }

  function marker() { return L.markerById(settings.markerId); }

  function updateHud() {
    els.hpNum.textContent = me.hp;
    els.hpFill.style.width = (me.hp / L.MAX_HP * 100) + '%';
    els.hpFill.classList.toggle('low', me.hp <= 150);
    els.oppNum.textContent = opp.hp;
    els.oppFill.style.width = (opp.hp / L.MAX_HP * 100) + '%';
    els.ammoNum.textContent = me.ammo;
    if (mode === 'solo') {
      var left = Math.max(0, Math.ceil((soloEndsAt - Date.now()) / 1000));
      els.scoreBox.textContent = dronesDown + '대 · ' + left + '초';
    } else {
      els.scoreBox.textContent = me.wins + ' : ' + opp.wins;
    }
    if (mode !== 'solo') {
      els.roundBox.hidden = false;
      els.roundBox.textContent = roundNo + '라운드 · 먼저 ' + L.WINS_NEEDED + '승';
    } else els.roundBox.hidden = true;
  }

  function centerMsg(text, ms) {
    els.centerMsg.textContent = text;
    els.centerMsg.hidden = !text;
    if (text && ms) setTimeout(function () {
      if (els.centerMsg.textContent === text) els.centerMsg.hidden = true;
    }, ms);
  }

  function damageNumber(text, taken) {
    var d = document.createElement('div');
    d.className = 'dmg' + (taken ? ' taken' : '');
    d.textContent = text;
    d.style.marginLeft = (Math.random() * 90 - 45) + 'px';
    els.damageLayer.appendChild(d);
    setTimeout(function () { d.remove(); }, 900);
  }

  function hitFx() {
    els.hitmarker.classList.add('on');
    setTimeout(function () { els.hitmarker.classList.remove('on'); }, 160);
  }
  function takenFx(dmg) {
    els.vignette.classList.add('on');
    setTimeout(function () { els.vignette.classList.remove('on'); }, 320);
    damageNumber('-' + dmg, true);
    sfx.taken(); buzz(220);
  }

  // ---------- 카메라 ----------
  function startCamera() {
    if (settings.demo) { usingDemo = true; return Promise.resolve(false); }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showBanner('이 브라우저에서는 카메라를 열 수 없어 연습 화면으로 시작해요. ' +
        '카메라는 HTTPS 주소나 localhost에서만 열립니다.');
      usingDemo = true; return Promise.resolve(false);
    }
    return navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } }, audio: false
    }).then(function (s) {
      stream = s; usingDemo = false;
      els.cam.srcObject = s;
      return true;
    }).catch(function () {
      showBanner('카메라 권한이 없어 연습 화면으로 시작해요. ' +
        '실제로 하려면 브라우저 설정에서 카메라를 허용해 주세요.');
      usingDemo = true;
      return false;
    });
  }
  function stopCamera() {
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    els.cam.srcObject = null;
  }

  // ---------- 화면 전환 ----------
  function enterGame(m) {
    mode = m;
    me = L.createFighter(); opp = L.createFighter();
    roundNo = 1; drones = []; dronesDown = 0; lastDetect = null;
    els.home.hidden = true;
    els.game.hidden = false;
    els.result.hidden = true;
    els.oppWrap.hidden = mode === 'solo';
    els.hpName.textContent = mode === 'solo' ? '내 체력' : '내 체력';
    els.manualHitBtn.hidden = mode === 'solo';
    els.orientBar.hidden = mode !== 'solo';
    if (mode === 'solo') startGyro();
    els.manualTakenBtn.hidden = mode !== 'duel';
    showBanner('');
    return startCamera().then(function () {
      els.cam.hidden = usingDemo;
      els.demoBg.hidden = !usingDemo;
      sizeCanvas();
      beginRound();
      playing = true;
      lastFrame = performance.now();
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(loop);
    });
  }

  function beginRound() {
    L.resetRound(me); L.resetRound(opp);
    els.result.hidden = true;
    if (mode === 'solo') {
      soloEndsAt = Date.now() + L.SOLO_TIME_SEC * 1000;
      drones = []; dronesDown = 0; me.shots = 0; me.hits = 0; lastSpawn = 0;
      if (!gyroOn) { view.heading = 0; view.pitch = 0; }
      // 처음부터 둘레에 흩어 놓는다. 일부는 뒤쪽이라 몸을 돌려야 보인다
      [-25, 40, 115, 205].forEach(function (b) {
        drones.push(L.spawnDrone(Math.random, performance.now(),
          { bearing: view.heading + b, elevation: 4 + Math.random() * 18 }));
      });
      centerMsg('몸을 돌려 드론을 찾으세요!', 1400);
    } else {
      demoTarget = { x: 0.5, y: 0.45, r: 0.09, vx: 0.16, vy: 0.1, t: Math.random() * 9 };
      centerMsg(roundNo + '라운드', 1100);
    }
    updateHud();
  }

  function exitGame() {
    playing = false; gyroWanted = false; dragState = null;
    cancelAnimationFrame(rafId);
    stopCamera();
    els.game.hidden = true;
    els.home.hidden = false;
    centerMsg('');
    if (mode === 'online') leaveOnline(true);
    mode = null;
  }

  function showResult(title, text, againLabel) {
    playing = false;
    els.resultTitle.textContent = title;
    els.resultText.textContent = text;
    els.againBtn.textContent = againLabel || '다시 하기';
    els.result.hidden = false;
  }

  // ---------- 발사 ----------
  function fire() {
    if (!playing || !els.result.hidden) return;
    if (Date.now() < fireLockedUntil) return;
    var now = Date.now();
    L.finishReloadIfDue(me, now);
    var r = L.tryFire(me, now);
    if (!r.ok) {
      if (r.reason === 'empty') { sfx.empty(); doReload(); }
      return;
    }
    sfx.fire(); buzz(35);
    els.muzzle.classList.add('on');
    els.flash.classList.add('on');
    gunEl.classList.remove('kick'); void gunEl.offsetWidth; gunEl.classList.add('kick');
    setTimeout(function () { els.muzzle.classList.remove('on'); els.flash.classList.remove('on'); }, 90);
    if (me.ammo === 0) setTimeout(doReload, 350);

    if (mode === 'solo') fireSolo();
    else fireDuel(false);
    updateHud();
  }

  function fireSolo() {
    var best = null, bestDist = 1e9;
    drones.forEach(function (d) {
      if (!L.droneHit(d, currentView())) return;
      var dist = L.projectWorld(d.bearing, d.elevation, currentView(), 1).angularDist;
      if (dist < bestDist) { bestDist = dist; best = d; }
    });
    if (!best) return;
    me.hits++; hitFx(); sfx.hit();
    best.hp--;
    damageNumber(best.hp <= 0 ? '격추!' : '명중');
    if (best.hp <= 0) {
      drones = drones.filter(function (d) { return d !== best; });
      dronesDown++; buzz(70);
      if (dronesDown % 5 === 0) centerMsg(dronesDown + '대 격추!', 800);
    }
  }

  // 대결 명중 판정: 카메라면 마커 검출, 연습 화면이면 움직이는 표적 위치
  function duelHitInfo() {
    if (usingDemo) {
      if (!demoTarget) return null;
      var aspect = els.game.clientWidth / Math.max(1, els.game.clientHeight);
      var dx = (demoTarget.x - 0.5) * aspect, dy = demoTarget.y - 0.5;
      if (Math.sqrt(dx * dx + dy * dy) <= demoTarget.r) {
        return { damage: L.damageByMarkerRatio(0.03 + demoTarget.r * 0.5) };
      }
      return null;
    }
    if (lastDetect && Date.now() - lastDetectAt < 600 && lastDetect.centerHit) {
      return { damage: L.damageByMarkerRatio(lastDetect.ratio) };
    }
    return null;
  }

  function fireDuel(manual) {
    var info = manual ? { damage: 45 } : duelHitInfo();
    if (!info) {
      if (!usingDemo && lastDetect && !lastDetect.found) {
        els.markerHint.hidden = false;
        els.markerHint.className = 'marker-hint no';
        els.markerHint.textContent = marker().name + ' 마커가 안 보여요. 상대를 비춰 주세요';
      }
      return;
    }
    me.hits++; hitFx(); sfx.hit(); buzz(70);
    damageNumber('-' + info.damage);
    if (mode === 'online') { sendOnlineHit(info.damage); return; }
    var res = L.applyDamage(opp, info.damage);
    updateHud();
    if (res.down) endRound(true);
  }

  function endRound(iWon) {
    var winner = iWon ? me : opp;
    var r = L.recordRoundWin(winner);
    updateHud();
    if (iWon) sfx.win(); else sfx.down();
    if (r.matchOver) {
      showResult(iWon ? '승리!' : '패배',
        '최종 점수 ' + me.wins + ' : ' + opp.wins + '\n' +
        (iWon ? '집안 챔피언이네요.' : '다음 판에서 되갚아 주세요.'), '새 대결');
    } else {
      showResult(iWon ? '라운드 승리!' : '라운드 패배',
        '지금 점수 ' + me.wins + ' : ' + opp.wins + '\n먼저 ' + L.WINS_NEEDED + '라운드를 이기면 승리해요.',
        '다음 라운드');
    }
  }

  function doReload() {
    var now = Date.now();
    if (!L.startReload(me, now)) return;
    sfx.reload();
    els.reloadMsg.hidden = false;
    setTimeout(function () {
      L.finishReloadIfDue(me, Date.now());
      els.reloadMsg.hidden = true;
      updateHud();
    }, L.RELOAD_MS + 30);
    updateHud();
  }

  els.fireBtn.addEventListener('click', fire);
  els.reloadBtn.addEventListener('click', doReload);
  els.manualHitBtn.addEventListener('click', function () {
    if (!playing || !els.result.hidden) return;
    // 수동 판정은 탄약을 쓰지 않는 심판 판정으로 둔다
    fireDuel(true); updateHud();
  });
  els.manualTakenBtn.addEventListener('click', function () {
    if (!playing || !els.result.hidden || mode !== 'duel') return;
    var res = L.applyDamage(me, 45);
    takenFx(45); updateHud();
    if (res.down) endRound(false);
  });
  els.game.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button') || !els.result.hidden) return;
    dragState = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
  });
  els.game.addEventListener('pointermove', function (e) {
    if (!dragState || e.pointerId !== dragState.id) return;
    var dx = e.clientX - dragState.x, dy = e.clientY - dragState.y;
    if (!dragState.moved && Math.hypot(dx, dy) < 9) return;
    dragState.moved = true;
    if (mode === 'solo' && !gyroOn) {
      // 끌면 그쪽으로 둘러본다 (센서가 없을 때의 대체 조작)
      view.heading = L.normalizeAngle(view.heading - dx * 0.22);
      view.pitch = L.clamp(view.pitch + dy * 0.18, -65, 65);
    }
    dragState.x = e.clientX; dragState.y = e.clientY;
  });
  function endPointer(e) {
    if (!dragState || e.pointerId !== dragState.id) return;
    var wasDrag = dragState.moved;
    dragState = null;
    if (!wasDrag && e.type === 'pointerup' &&
        !e.target.closest('button') && els.result.hidden) fire();
  }
  els.game.addEventListener('pointerup', endPointer);
  els.game.addEventListener('pointercancel', endPointer);
  document.addEventListener('keydown', function (e) {
    if (els.game.hidden) return;
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) fire(); }
    if (e.code === 'KeyR') doReload();
    if (mode === 'solo' && !gyroOn) {
      if (e.code === 'ArrowLeft') view.heading = L.normalizeAngle(view.heading - 7);
      if (e.code === 'ArrowRight') view.heading = L.normalizeAngle(view.heading + 7);
      if (e.code === 'ArrowUp') view.pitch = L.clamp(view.pitch + 5, -65, 65);
      if (e.code === 'ArrowDown') view.pitch = L.clamp(view.pitch - 5, -65, 65);
    }
  });
  els.quitBtn.addEventListener('click', exitGame);
  els.resultHomeBtn.addEventListener('click', exitGame);
  els.againBtn.addEventListener('click', function () {
    if (mode === 'online') { requestRematch(); return; }
    if (mode !== 'solo' && (me.wins >= L.WINS_NEEDED || opp.wins >= L.WINS_NEEDED)) {
      me.wins = 0; opp.wins = 0; roundNo = 1;
    } else if (mode !== 'solo') roundNo++;
    els.result.hidden = true;
    playing = true;
    beginRound();
    lastFrame = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  });
  els.soloBtn.addEventListener('click', function () { enterGame('solo'); });
  els.duelBtn.addEventListener('click', function () { enterGame('duel'); });

  // ---------- 그리기/루프 ----------
  var fx = els.fx.getContext('2d');
  function sizeCanvas() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    els.fx.width = Math.round(els.game.clientWidth * dpr);
    els.fx.height = Math.round(els.game.clientHeight * dpr);
  }

  function drawDrone(d, proj, w, h) {
    var x = proj.x * w, y = proj.y * h;
    var r = Math.max(16, proj.r * h);
    fx.save();
    fx.translate(x, y);
    fx.strokeStyle = 'rgba(255,255,255,.85)'; fx.lineWidth = Math.max(2, r * 0.08);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
      fx.beginPath();
      fx.ellipse(s[0] * r * 0.95, s[1] * r * 0.62, r * 0.42, r * 0.16, 0, 0, Math.PI * 2);
      fx.stroke();
      fx.beginPath(); fx.moveTo(0, 0); fx.lineTo(s[0] * r * 0.8, s[1] * r * 0.52); fx.stroke();
    });
    var grad = fx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    grad.addColorStop(0, '#fda4af'); grad.addColorStop(1, '#be123c');
    fx.fillStyle = grad;
    fx.beginPath(); fx.arc(0, 0, r * 0.62, 0, Math.PI * 2); fx.fill();
    fx.fillStyle = '#fff';
    fx.beginPath(); fx.arc(0, 0, r * 0.2, 0, Math.PI * 2); fx.fill();
    if (d.hp > 1) {
      fx.fillStyle = '#fde047';
      fx.font = 'bold ' + Math.round(r * 0.55) + 'px sans-serif';
      fx.textAlign = 'center'; fx.textBaseline = 'middle';
      fx.fillText('2', 0, 1);
    }
    fx.restore();
  }

  // 연습 화면: 방향이 바뀌면 배경 격자도 같이 흐르게 해 월드감을 준다
  function drawPanorama(w, h) {
    if (!usingDemo) return;
    var aspect = w / Math.max(1, h);
    fx.save();
    fx.strokeStyle = 'rgba(148,197,255,.28)';
    fx.fillStyle = 'rgba(191,219,254,.85)';
    fx.lineWidth = Math.max(1, h * 0.002);
    fx.font = 'bold ' + Math.max(13, Math.round(h * 0.028)) + 'px sans-serif';
    fx.textAlign = 'center';
    for (var b = -180; b < 180; b += 30) {
      var top = L.projectWorld(b, 55, currentView(), aspect);
      var bot = L.projectWorld(b, -35, currentView(), aspect);
      if (!top.visible && !bot.visible) continue;
      fx.beginPath(); fx.moveTo(top.x * w, 0); fx.lineTo(bot.x * w, h); fx.stroke();
      var label = b === 0 ? '정면' : b === 90 ? '오른쪽' : b === -90 ? '왼쪽' :
        (b === 180 || b === -180) ? '뒤쪽' : (b > 0 ? '+' + b + '°' : b + '°');
      var mid = L.projectWorld(b, 24, currentView(), aspect);
      if (mid.visible) fx.fillText(label, mid.x * w, mid.y * h);
    }
    var horizon = L.projectWorld(view.heading, 0, currentView(), aspect);
    fx.strokeStyle = 'rgba(250,204,21,.4)';
    fx.beginPath(); fx.moveTo(0, horizon.y * h); fx.lineTo(w, horizon.y * h); fx.stroke();
    fx.restore();
  }

  // 화면 밖 드론 방향 화살표 (가장자리)
  function drawIndicator(d, proj, w, h) {
    var ind = L.directionIndicator(proj);
    var x = ind.x * w, y = ind.y * h;
    var size = Math.max(20, Math.min(w, h) * 0.045);
    fx.save();
    fx.translate(x, y); fx.rotate(ind.angle);
    fx.fillStyle = '#f43f5e'; fx.strokeStyle = '#fff'; fx.lineWidth = 2.5;
    fx.beginPath();
    fx.moveTo(size, 0); fx.lineTo(-size * 0.7, -size * 0.62);
    fx.lineTo(-size * 0.35, 0); fx.lineTo(-size * 0.7, size * 0.62);
    fx.closePath(); fx.fill(); fx.stroke();
    fx.restore();
    fx.save();
    fx.fillStyle = '#fff';
    fx.font = 'bold ' + Math.max(12, Math.round(size * 0.62)) + 'px sans-serif';
    fx.textAlign = 'center'; fx.textBaseline = 'middle';
    fx.shadowColor = '#000'; fx.shadowBlur = 5;
    fx.fillText(ind.dist + '°', x, y + size * 1.05);
    fx.restore();
  }

  function drawDemoTarget(w, h) {
    if (!demoTarget) return;
    var x = demoTarget.x * w, y = demoTarget.y * h;
    var r = demoTarget.r * Math.min(w, h);
    fx.save();
    fx.fillStyle = marker().css;
    fx.strokeStyle = '#fff'; fx.lineWidth = 4;
    fx.beginPath(); fx.arc(x, y, r, 0, Math.PI * 2); fx.fill(); fx.stroke();
    fx.fillStyle = 'rgba(0,0,0,.75)';
    fx.font = 'bold ' + Math.max(13, Math.round(r * 0.42)) + 'px sans-serif';
    fx.textAlign = 'center'; fx.textBaseline = 'middle';
    fx.fillText('상대', x, y);
    fx.restore();
  }

  function sampleMarker(now) {
    if (usingDemo || els.cam.readyState < 2) return;
    if (now - lastDetectAt < 110) return;
    lastDetectAt = now;
    var ctx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(els.cam, 0, 0, sampleCanvas.width, sampleCanvas.height);
    var img;
    try { img = ctx.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height); }
    catch (e) { return; }
    lastDetect = L.detectMarker(img.data, img.width, img.height, marker(), { step: 3 });
    els.markerHint.hidden = false;
    if (lastDetect.centerHit) {
      els.markerHint.className = 'marker-hint ok';
      els.markerHint.textContent = '마커 조준 중 — 지금 쏘세요!';
    } else if (lastDetect.found) {
      els.markerHint.className = 'marker-hint no';
      els.markerHint.textContent = '마커가 보여요. 가운데 조준점에 맞춰 주세요';
    } else {
      els.markerHint.className = 'marker-hint no';
      els.markerHint.textContent = marker().name + ' 마커를 비춰 주세요';
    }
  }

  function loop(ts) {
    if (els.game.hidden) return;
    var dt = Math.min(0.05, (ts - lastFrame) / 1000 || 0.016);
    lastFrame = ts;
    var w = els.fx.width, h = els.fx.height;
    fx.clearRect(0, 0, w, h);

    if (playing && els.result.hidden) {
      L.finishReloadIfDue(me, Date.now());
      if (mode === 'solo') {
        if (Date.now() >= soloEndsAt) { finishSolo(); }
        else {
          if (ts - lastSpawn > 1100 && drones.length < 5) {
            drones.push(L.spawnDrone(Math.random, ts)); lastSpawn = ts;
          }
          drones = drones.filter(function (d) { return L.moveDrone(d, dt, ts); });
          drawPanorama(w, h);
          var aspect = w / Math.max(1, h);
          var offscreen = 0;
          drones.forEach(function (d) {
            var proj = L.projectDrone(d, currentView(), aspect);
            if (proj.visible) drawDrone(d, proj, w, h);
            else { drawIndicator(d, proj, w, h); offscreen++; }
          });
          els.markerHint.hidden = false;
          els.markerHint.className = 'marker-hint ' + (offscreen ? 'no' : 'ok');
          els.markerHint.textContent = offscreen
            ? '화면 밖에 드론 ' + offscreen + '대 — 빨간 화살표 쪽으로 몸을 돌리세요'
            : '드론이 화면 안에 있어요. 조준점을 맞춰 쏘세요';
          updateHeadingBox();
          updateHud();
        }
      } else {
        if (usingDemo && demoTarget) {
          demoTarget.t += dt;
          demoTarget.x += demoTarget.vx * dt;
          demoTarget.y += Math.sin(demoTarget.t * 2.2) * 0.14 * dt + demoTarget.vy * dt * 0.3;
          if (demoTarget.x < 0.12 || demoTarget.x > 0.88) demoTarget.vx *= -1;
          demoTarget.x = L.clamp(demoTarget.x, 0.08, 0.92);
          demoTarget.y = L.clamp(demoTarget.y, 0.16, 0.78);
          drawDemoTarget(w, h);
          els.markerHint.hidden = false;
          els.markerHint.className = 'marker-hint no';
          els.markerHint.textContent = '연습 표적을 조준점에 맞추고 쏘세요';
        } else {
          sampleMarker(Date.now());
        }
      }
    }
    rafId = requestAnimationFrame(loop);
  }

  function finishSolo() {
    var s = L.soloScore(me.hits, me.shots, dronesDown);
    var best = 0;
    try {
      best = Number(localStorage.getItem('home-battle-best')) || 0;
      if (s.score > best) { best = s.score; localStorage.setItem('home-battle-best', String(best)); }
    } catch (e) {}
    sfx.win();
    showResult(s.score + '점',
      '드론 ' + dronesDown + '대 격추 · 명중률 ' + s.accuracy + '%\n최고 기록 ' + best + '점',
      '다시 하기');
  }

  // ---------- 온라인 ----------
  var online = null; // {base, code, token, playerId, es, room, lastHitAt}
  function serverBase() {
    var v = els.serverInput.value.trim().replace(/\/+$/, '');
    try { localStorage.setItem('home-battle-server', v); } catch (e) {}
    return v || window.location.origin;
  }
  function api(path, body) {
    return fetch(serverBase() + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok || !j.ok) throw new Error(j.error || '서버 응답이 이상해요');
        return j;
      });
    }).catch(function (e) {
      if (e instanceof TypeError) {
        throw new Error('서버에 연결할 수 없어요. 서버 주소와 같은 와이파이인지 확인해 주세요. ' +
          'GitHub Pages(HTTPS)에서 집 서버(HTTP)를 부르면 브라우저가 막을 수 있어요. ' +
          '그때는 집 서버 주소로 이 페이지를 열어 주세요.');
      }
      throw e;
    });
  }

  function setOnline(j) {
    online = {
      base: serverBase(), code: j.code, token: j.token, playerId: j.playerId,
      es: null, room: j.room, lastHitAt: 0, startedRound: 0
    };
    els.lobby.hidden = false;
    var invite = window.location.origin + window.location.pathname +
      '?room=' + j.code + (els.serverInput.value.trim() ? '&server=' + encodeURIComponent(serverBase()) : '');
    els.inviteText.textContent = '초대 링크: ' + invite;
    connectEvents();
    renderLobby(j.room);
  }

  function connectEvents() {
    if (!online || typeof EventSource === 'undefined') return;
    if (online.es) online.es.close();
    var es = new EventSource(online.base + '/api/rooms/' + online.code +
      '/events?token=' + encodeURIComponent(online.token));
    online.es = es;
    es.addEventListener('state', function (ev) {
      try { onRoomState(JSON.parse(ev.data)); } catch (e) {}
    });
    es.onerror = function () { /* 브라우저가 자동 재연결 */ };
  }

  function myPlayer(room) { return room.players.find(function (p) { return p.id === online.playerId; }); }
  function otherPlayer(room) { return room.players.find(function (p) { return p.id !== online.playerId; }); }

  function renderLobby(room) {
    if (!online) return;
    var mine = myPlayer(room), other = otherPlayer(room);
    var lines = ['방 코드: ' + room.code];
    lines.push(mine.name + ' (나)' + (mine.ready ? ' · 준비 완료' : ' · 준비 전'));
    lines.push(other ? other.name + (other.ready ? ' · 준비 완료' : ' · 준비 전')
                      : '상대가 들어오기를 기다리는 중…');
    if (room.phase === 'lobby' && other && mine.ready && other.ready && !mine.host) {
      lines.push('방장이 시작하기를 기다리는 중…');
    }
    els.lobbyText.textContent = lines.join('\n');
    els.readyBtn.textContent = mine.ready ? '준비 취소' : '준비 완료';
    els.startOnlineBtn.hidden = !(mine.host && other && mine.ready && other.ready && room.phase === 'lobby');
  }

  function onRoomState(room) {
    if (!online) return;
    online.room = room;
    renderLobby(room);
    var mine = myPlayer(room), other = otherPlayer(room);
    if (!mine || !other) return;

    if ((room.phase === 'countdown' || room.phase === 'playing') &&
        online.startedRound !== room.round) {
      online.startedRound = room.round;
      roundNo = room.round;
      me.wins = mine.wins; opp.wins = other.wins;
      els.oppName.textContent = other.name + ' 체력';
      var wasHidden = els.game.hidden;
      if (wasHidden) {
        mode = 'online';
        els.home.hidden = true; els.game.hidden = false;
        els.oppWrap.hidden = false; els.manualHitBtn.hidden = false; els.manualTakenBtn.hidden = true;
        startCamera().then(function () {
          els.cam.hidden = usingDemo; els.demoBg.hidden = !usingDemo;
          sizeCanvas();
          playing = true; lastFrame = performance.now();
          cancelAnimationFrame(rafId); rafId = requestAnimationFrame(loop);
        });
      } else {
        playing = true; els.result.hidden = true;
      }
      L.resetRound(me); L.resetRound(opp);
      me.wins = mine.wins; opp.wins = other.wins;
      countdownTo(room.startAt);
    }

    if (mode === 'online' && !els.game.hidden) {
      var prevMyHp = me.hp;
      me.hp = mine.hp; opp.hp = other.hp;
      me.wins = mine.wins; opp.wins = other.wins;
      roundNo = Math.max(1, room.round);
      if (room.lastHit && room.lastHit.at > online.lastHitAt) {
        online.lastHitAt = room.lastHit.at;
        if (room.lastHit.targetId === online.playerId && room.lastHit.damage > 0) {
          takenFx(room.lastHit.damage);
        }
      } else if (mine.hp < prevMyHp) {
        takenFx(prevMyHp - mine.hp);
      }
      updateHud();
      if (room.phase === 'roundEnd' || room.phase === 'matchEnd') {
        var iWon = room.roundWinnerId === online.playerId;
        playing = false;
        if (room.phase === 'matchEnd') {
          if (iWon) sfx.win(); else sfx.down();
          showResult(iWon ? '승리!' : '패배',
            '최종 점수 ' + me.wins + ' : ' + opp.wins, '새 대결');
        } else {
          showResult(iWon ? '라운드 승리!' : '라운드 패배',
            '지금 점수 ' + me.wins + ' : ' + opp.wins + '\n두 명 모두 준비하면 다음 라운드가 시작돼요.',
            '다음 라운드 준비');
        }
      }
    }
  }

  function countdownTo(startAt) {
    fireLockedUntil = startAt;
    function tick() {
      var left = Math.ceil((startAt - Date.now()) / 1000);
      if (left > 0) { centerMsg(String(left), 0); setTimeout(tick, 200); }
      else centerMsg('시작!', 700);
    }
    tick();
  }

  function sendOnlineHit(damage) {
    if (!online) return;
    api('/api/rooms/' + online.code + '/hit', { token: online.token, damage: damage })
      .then(function (j) { onRoomState(j.room); })
      .catch(function (e) { showBanner(e.message); });
  }

  function requestRematch() {
    if (!online) return;
    api('/api/rooms/' + online.code + '/rematch', { token: online.token })
      .then(function (j) {
        online.startedRound = 0;
        els.result.hidden = true;
        els.game.hidden = true; els.home.hidden = false;
        stopCamera(); playing = false;
        onRoomState(j.room);
        showBanner('두 명 모두 준비 완료를 누르면 다음 라운드가 시작돼요.');
      })
      .catch(function (e) { showBanner(e.message); });
  }

  function leaveOnline(notify) {
    if (!online) return;
    var o = online; online = null;
    if (o.es) o.es.close();
    els.lobby.hidden = true;
    if (notify !== false) {
      fetch(o.base + '/api/rooms/' + o.code + '/leave', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: o.token }), keepalive: true
      }).catch(function () {});
    }
  }

  els.createRoomBtn.addEventListener('click', function () {
    saveSettings(); showBanner('');
    api('/api/rooms', { name: els.nameInput.value.trim() })
      .then(setOnline).catch(function (e) { showBanner(e.message); });
  });
  els.joinRoomBtn.addEventListener('click', function () {
    var code = els.roomCodeInput.value.trim().toUpperCase();
    if (!code) { showBanner('방 코드를 입력해 주세요.'); return; }
    saveSettings(); showBanner('');
    api('/api/rooms/' + encodeURIComponent(code) + '/join', { name: els.nameInput.value.trim() })
      .then(setOnline).catch(function (e) { showBanner(e.message); });
  });
  els.readyBtn.addEventListener('click', function () {
    if (!online) return;
    var mine = myPlayer(online.room);
    api('/api/rooms/' + online.code + '/ready', { token: online.token, ready: !(mine && mine.ready) })
      .then(function (j) { onRoomState(j.room); })
      .catch(function (e) { showBanner(e.message); });
  });
  els.startOnlineBtn.addEventListener('click', function () {
    if (!online) return;
    api('/api/rooms/' + online.code + '/start', { token: online.token })
      .then(function (j) { onRoomState(j.room); })
      .catch(function (e) { showBanner(e.message); });
  });
  els.leaveRoomBtn.addEventListener('click', function () { leaveOnline(true); showBanner(''); });

  // 초대 링크로 들어온 경우 방 코드/서버 주소 채우기
  try {
    var q = new URLSearchParams(window.location.search);
    if (q.get('room')) els.roomCodeInput.value = q.get('room').toUpperCase().slice(0, 6);
    if (q.get('server')) els.serverInput.value = q.get('server');
    if (q.get('room')) showBanner('초대 링크로 들어왔어요. 이름을 적고 “방 들어가기”를 눌러 주세요.');
  } catch (e) {}
})();
