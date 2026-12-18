// 홈배틀 AR — 순수 로직 (브라우저/Node 공용)
(function (global) {
  'use strict';

  var MAX_HP = 500;
  var MAX_AMMO = 17;
  var RELOAD_MS = 1400;
  var FIRE_COOLDOWN_MS = 220;
  var WINS_NEEDED = 2;
  var SOLO_TIME_SEC = 60;

  // 상대가 몸에 붙이거나 들고 보여줄 밝은 마커 색.
  // hue: HSV 색상각(도), tol: 허용 오차(도)
  var MARKERS = [
    { id: 'magenta', name: '자홍색', css: '#ff00c8', hue: 313, tol: 38 },
    { id: 'green', name: '형광 초록', css: '#00e676', hue: 145, tol: 42 },
    { id: 'cyan', name: '하늘색', css: '#00d5ff', hue: 190, tol: 34 },
    { id: 'yellow', name: '노란색', css: '#ffe600', hue: 54, tol: 30 },
    { id: 'red', name: '빨간색', css: '#ff1744', hue: 348, tol: 30 },
    { id: 'blue', name: '파란색', css: '#2962ff', hue: 222, tol: 36 }
  ];

  function markerById(id) {
    for (var i = 0; i < MARKERS.length; i++) if (MARKERS[i].id === id) return MARKERS[i];
    return MARKERS[0];
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    var h = 0;
    if (d > 0) {
      if (mx === r) h = 60 * (((g - b) / d) % 6);
      else if (mx === g) h = 60 * ((b - r) / d + 2);
      else h = 60 * ((r - g) / d + 4);
    }
    if (h < 0) h += 360;
    return { h: h, s: mx === 0 ? 0 : d / mx, v: mx };
  }

  function hueDistance(a, b) {
    var d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }

  // 픽셀 하나가 마커 색인지. 채도·밝기가 낮으면(회색/어두움) 제외해 오인식을 줄인다.
  function isMarkerPixel(r, g, b, marker) {
    var hsv = rgbToHsv(r, g, b);
    if (hsv.s < 0.45 || hsv.v < 0.28) return false;
    return hueDistance(hsv.h, marker.hue) <= marker.tol;
  }

  // 프레임(RGBA 배열)에서 마커를 찾는다.
  // 반환: { found, ratio(전체 대비 마커 비율), cx, cy(0~1 중심), centerHit(조준점 근처에 마커) }
  // step: 샘플링 간격(픽셀). centerRadius: 조준점 판정 반경(짧은 변 대비 비율)
  function detectMarker(data, width, height, marker, opts) {
    opts = opts || {};
    var step = Math.max(1, opts.step || 3);
    var centerRadius = opts.centerRadius == null ? 0.09 : opts.centerRadius;
    var count = 0, total = 0, sx = 0, sy = 0, centerCount = 0, centerTotal = 0;
    var cx0 = width / 2, cy0 = height / 2;
    var rad = Math.min(width, height) * centerRadius;
    for (var y = 0; y < height; y += step) {
      for (var x = 0; x < width; x += step) {
        var i = (y * width + x) * 4;
        total++;
        var inCenter = Math.abs(x - cx0) <= rad && Math.abs(y - cy0) <= rad;
        if (inCenter) centerTotal++;
        if (isMarkerPixel(data[i], data[i + 1], data[i + 2], marker)) {
          count++; sx += x; sy += y;
          if (inCenter) centerCount++;
        }
      }
    }
    var ratio = total ? count / total : 0;
    var centerRatio = centerTotal ? centerCount / centerTotal : 0;
    return {
      found: ratio >= 0.004,
      ratio: ratio,
      cx: count ? (sx / count) / width : 0.5,
      cy: count ? (sy / count) / height : 0.5,
      centerRatio: centerRatio,
      // 조준점 칸의 18% 이상이 마커면 명중으로 본다
      centerHit: centerRatio >= 0.18
    };
  }

  // 마커가 크게 보일수록(가까울수록) 데미지가 크다. ratio는 detectMarker의 ratio.
  function damageByMarkerRatio(ratio) {
    if (!(ratio > 0)) return 0;
    // ratio 0.004(멀리 작게) ~ 0.25(가까이 크게) → 25 ~ 90
    var t = clamp((Math.log(ratio) - Math.log(0.004)) / (Math.log(0.25) - Math.log(0.004)), 0, 1);
    return Math.round(25 + t * 65);
  }

  function createFighter() {
    return { hp: MAX_HP, ammo: MAX_AMMO, reloadingUntil: 0, lastFireAt: 0, wins: 0, shots: 0, hits: 0 };
  }

  // 발사 시도. 성공하면 {ok:true}, 아니면 {ok:false, reason}
  function tryFire(f, now) {
    if (f.hp <= 0) return { ok: false, reason: 'down' };
    if (now < f.reloadingUntil) return { ok: false, reason: 'reloading' };
    if (now - f.lastFireAt < FIRE_COOLDOWN_MS) return { ok: false, reason: 'cooldown' };
    if (f.ammo <= 0) return { ok: false, reason: 'empty' };
    f.ammo--; f.shots++; f.lastFireAt = now;
    return { ok: true, ammoLeft: f.ammo };
  }

  function startReload(f, now) {
    if (f.ammo >= MAX_AMMO || now < f.reloadingUntil) return false;
    f.reloadingUntil = now + RELOAD_MS;
    return true;
  }

  function finishReloadIfDue(f, now) {
    if (f.reloadingUntil && now >= f.reloadingUntil) {
      f.ammo = MAX_AMMO; f.reloadingUntil = 0; return true;
    }
    return false;
  }

  function applyDamage(f, dmg) {
    var before = f.hp;
    f.hp = clamp(f.hp - Math.max(0, Math.round(dmg)), 0, MAX_HP);
    return { dealt: before - f.hp, hp: f.hp, down: f.hp <= 0 };
  }

  // 라운드 승자 기록. 매치 종료면 matchWinner 반환.
  function recordRoundWin(winner, loser) {
    winner.wins++;
    return { wins: winner.wins, matchOver: winner.wins >= WINS_NEEDED };
  }

  function resetRound(f) {
    f.hp = MAX_HP; f.ammo = MAX_AMMO; f.reloadingUntil = 0; f.lastFireAt = 0;
  }

  // --- 솔로 드론 ---
  // 드론: {x,y(0~1), r(짧은 변 대비 반경), vx,vy(초당), hp, bornAt}
  function spawnDrone(rand, now) {
    rand = rand || Math.random;
    var fromLeft = rand() < 0.5;
    return {
      x: fromLeft ? -0.05 : 1.05,
      y: 0.18 + rand() * 0.55,
      r: 0.045 + rand() * 0.035,
      vx: (fromLeft ? 1 : -1) * (0.10 + rand() * 0.13),
      vy: (rand() - 0.5) * 0.08,
      hp: rand() < 0.3 ? 2 : 1,
      bornAt: now || 0,
      wobble: rand() * Math.PI * 2
    };
  }

  function moveDrone(d, dtSec, now) {
    d.x += d.vx * dtSec;
    d.y += d.vy * dtSec + Math.sin((now || 0) / 420 + d.wobble) * 0.0006;
    if (d.y < 0.08) { d.y = 0.08; d.vy = Math.abs(d.vy); }
    if (d.y > 0.82) { d.y = 0.82; d.vy = -Math.abs(d.vy); }
    return d.x > -0.12 && d.x < 1.12;
  }

  // 조준점(0.5,0.5)이 드론 안에 있는지. aspect = width/height 보정.
  function droneHit(d, aspect) {
    var dx = (d.x - 0.5) * (aspect || 1);
    var dy = d.y - 0.5;
    return Math.sqrt(dx * dx + dy * dy) <= d.r;
  }

  function soloScore(hits, shots, dronesDown) {
    var acc = shots > 0 ? hits / shots : 0;
    return { score: dronesDown * 100 + Math.round(acc * 200), accuracy: Math.round(acc * 100) };
  }

  function sanitizeSettings(raw) {
    var s = { markerId: 'magenta', sound: true, vibrate: true, demo: false, name: '' };
    if (!raw || typeof raw !== 'object') return s;
    if (typeof raw.markerId === 'string') s.markerId = markerById(raw.markerId).id;
    if (typeof raw.sound === 'boolean') s.sound = raw.sound;
    if (typeof raw.vibrate === 'boolean') s.vibrate = raw.vibrate;
    if (typeof raw.demo === 'boolean') s.demo = raw.demo;
    if (typeof raw.name === 'string') s.name = raw.name.slice(0, 12);
    return s;
  }

  var api = {
    MAX_HP: MAX_HP, MAX_AMMO: MAX_AMMO, RELOAD_MS: RELOAD_MS,
    FIRE_COOLDOWN_MS: FIRE_COOLDOWN_MS, WINS_NEEDED: WINS_NEEDED, SOLO_TIME_SEC: SOLO_TIME_SEC,
    MARKERS: MARKERS, markerById: markerById, clamp: clamp,
    rgbToHsv: rgbToHsv, hueDistance: hueDistance, isMarkerPixel: isMarkerPixel,
    detectMarker: detectMarker, damageByMarkerRatio: damageByMarkerRatio,
    createFighter: createFighter, tryFire: tryFire, startReload: startReload,
    finishReloadIfDue: finishReloadIfDue, applyDamage: applyDamage,
    recordRoundWin: recordRoundWin, resetRound: resetRound,
    spawnDrone: spawnDrone, moveDrone: moveDrone, droneHit: droneHit,
    soloScore: soloScore, sanitizeSettings: sanitizeSettings
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.HomeBattleLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
