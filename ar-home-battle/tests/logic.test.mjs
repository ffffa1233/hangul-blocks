import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../logic.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function frame(w, h, fill, rect) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const inRect = rect && x >= rect.x0 && x < rect.x1 && y >= rect.y0 && y < rect.y1;
    const c = inRect ? rect.color : fill;
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  }
  return data;
}

test('마커 색상 판정 (자홍/초록, 회색 제외)', () => {
  const magenta = L.markerById('magenta');
  assert.equal(L.isMarkerPixel(255, 0, 200, magenta), true);
  assert.equal(L.isMarkerPixel(120, 120, 120, magenta), false);
  assert.equal(L.isMarkerPixel(30, 30, 30, magenta), false);
  assert.equal(L.isMarkerPixel(0, 230, 118, L.markerById('green')), true);
  assert.equal(L.isMarkerPixel(0, 230, 118, magenta), false);
});

test('마커 검출: 가운데 있으면 명중, 구석이면 아님', () => {
  const magenta = L.markerById('magenta');
  const center = frame(160, 120, [90, 90, 90],
    { x0: 60, x1: 100, y0: 40, y1: 80, color: [255, 0, 200] });
  const d1 = L.detectMarker(center, 160, 120, magenta, { step: 2 });
  assert.equal(d1.found, true);
  assert.equal(d1.centerHit, true);
  assert.ok(Math.abs(d1.cx - 0.5) < 0.03 && Math.abs(d1.cy - 0.5) < 0.03);

  const corner = frame(160, 120, [90, 90, 90],
    { x0: 0, x1: 40, y0: 0, y1: 40, color: [255, 0, 200] });
  const d2 = L.detectMarker(corner, 160, 120, magenta, { step: 2 });
  assert.equal(d2.found, true);
  assert.equal(d2.centerHit, false);

  const none = L.detectMarker(frame(160, 120, [90, 90, 90]), 160, 120, magenta, { step: 2 });
  assert.equal(none.found, false);
  assert.equal(none.centerHit, false);
});

test('마커가 클수록 데미지가 크고 범위 안에 있다', () => {
  assert.equal(L.damageByMarkerRatio(0), 0);
  const far = L.damageByMarkerRatio(0.004);
  const mid = L.damageByMarkerRatio(0.03);
  const near = L.damageByMarkerRatio(0.25);
  assert.ok(far >= 20 && far < mid && mid < near && near <= 95, `${far}/${mid}/${near}`);
  assert.equal(L.damageByMarkerRatio(1), near); // 상한 고정
});

test('발사/탄약/재장전/쿨다운', () => {
  const f = L.createFighter();
  assert.equal(f.hp, 500); assert.equal(f.ammo, 17);
  assert.equal(L.tryFire(f, 1000).ok, true);
  assert.equal(f.ammo, 16);
  assert.equal(L.tryFire(f, 1100).ok, false); // 쿨다운
  assert.equal(L.tryFire(f, 1300).ok, true);
  f.ammo = 0;
  assert.equal(L.tryFire(f, 2000).reason, 'empty');
  assert.equal(L.startReload(f, 2000), true);
  assert.equal(L.tryFire(f, 2100).reason, 'reloading');
  assert.equal(L.finishReloadIfDue(f, 2000 + L.RELOAD_MS), true);
  assert.equal(f.ammo, 17);
  assert.equal(L.startReload(f, 5000), false); // 가득 차면 재장전 안 함
});

test('데미지와 라운드/매치 승리 (먼저 2승)', () => {
  const a = L.createFighter(), b = L.createFighter();
  assert.deepEqual(L.applyDamage(b, 120), { dealt: 120, hp: 380, down: false });
  const r = L.applyDamage(b, 9999);
  assert.equal(r.hp, 0); assert.equal(r.down, true);
  assert.equal(L.recordRoundWin(a).matchOver, false);
  L.resetRound(b); assert.equal(b.hp, 500);
  assert.equal(L.recordRoundWin(a).matchOver, true);
  assert.equal(a.wins, 2);
});

test('드론은 월드 방위각/높이각에 생성되고 움직인다', () => {
  let seed = 42;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const d = L.spawnDrone(rand, 0);
  assert.ok(d.bearing >= -180 && d.bearing <= 180);
  assert.ok(d.elevation >= -14 && d.elevation <= 42);
  assert.ok(d.angularRadius > 0 && d.hp >= 1);
  const fixed = L.spawnDrone(rand, 0, { bearing: 190, elevation: 10 });
  assert.equal(fixed.bearing, -170); // 360도 순환
  const moving = { bearing: 179, elevation: 10, angularRadius: 5, bearingVel: 10,
    elevVel: 0, hp: 1, bornAt: 0, lifeMs: 60000, wobble: 0 };
  assert.equal(L.moveDrone(moving, 1, 1000), true);
  assert.equal(moving.bearing, -171); // 경계를 넘어 순환
  assert.equal(L.moveDrone({ ...moving, bornAt: 0, lifeMs: 500 }, 0.1, 1000), false); // 수명 종료
});

test('월드 투영: 정면은 가운데, 돌리면 드론이 화면에서 움직인다', () => {
  const view = { heading: 0, pitch: 0 };
  const center = L.projectWorld(0, 0, view, 0.5);
  assert.ok(Math.abs(center.x - 0.5) < 1e-9 && Math.abs(center.y - 0.5) < 1e-9);
  assert.equal(center.visible, true);
  // 오른쪽 드론은 화면 오른쪽, 몸을 오른쪽으로 돌리면 가운데로 온다
  const right = L.projectWorld(20, 0, view, 0.5);
  assert.ok(right.x > 0.5 && right.visible);
  const turned = L.projectWorld(20, 0, { heading: 20, pitch: 0 }, 0.5);
  assert.ok(Math.abs(turned.x - 0.5) < 1e-9);
  // 위쪽 드론은 화면 위쪽, 고개를 들면 가운데로
  assert.ok(L.projectWorld(0, 20, view, 0.5).y < 0.5);
  assert.ok(Math.abs(L.projectWorld(0, 20, { heading: 0, pitch: 20 }, 0.5).y - 0.5) < 1e-9);
  // 방위각 순환: 179도와 -179도는 2도 차이
  assert.equal(L.angleDelta(-179, 179), 2);
  assert.equal(L.angleDelta(179, -179), -2);
  const wrap = L.projectWorld(-179, 0, { heading: 179, pitch: 0 }, 0.5);
  assert.equal(wrap.dBearing, 2);
  assert.equal(wrap.visible, true);
});

test('뒤쪽 드론은 안 보이고 방향 화살표가 가리킨다', () => {
  const view = { heading: 0, pitch: 0 };
  const behind = L.projectWorld(180, 5, view, 0.5);
  assert.equal(behind.behind, true);
  assert.equal(behind.visible, false);
  const side = L.projectWorld(-70, 0, view, 0.5); // 왼쪽 밖
  assert.equal(side.visible, false);
  const ind = L.directionIndicator(side);
  assert.ok(ind.x < 0.5, '왼쪽 화살표');
  assert.ok(Math.abs(Math.abs(ind.angle) - Math.PI) < 0.2);
  const up = L.directionIndicator(L.projectWorld(0, 70, view, 0.5));
  assert.ok(up.y < 0.5, '위쪽 화살표');
});

test('자이로 방향 변환: 세워 들면 정면, 돌리면 방위가 바뀐다', () => {
  // 세로로 세워 북쪽을 봄: alpha 0, beta 90
  const north = L.orientationToView(0, 90, 0);
  assert.ok(Math.abs(north.heading) < 1 && Math.abs(north.pitch) < 1, JSON.stringify(north));
  // 동쪽으로 몸을 돌림
  const east = L.orientationToView(270, 90, 0);
  assert.ok(Math.abs(L.angleDelta(east.heading, 90)) < 1, JSON.stringify(east));
  // 위로 기울이면 pitch 양수, 아래로 기울이면 음수
  assert.ok(L.orientationToView(0, 120, 0).pitch > 20);
  assert.ok(L.orientationToView(0, 60, 0).pitch < -20);
  // iOS 나침반 값 우선
  assert.equal(L.orientationToView(0, 90, 0, 123).heading, 123);
  assert.equal(L.orientationToView(null, 90, 0), null);
});

test('명중은 조준 방향과의 각도 거리로 판정', () => {
  const d = { bearing: 30, elevation: 10, angularRadius: 5 };
  assert.equal(L.droneHit(d, { heading: 30, pitch: 10 }), true);
  assert.equal(L.droneHit(d, { heading: 0, pitch: 0 }), false);
  assert.equal(L.droneHit(d, { heading: 34, pitch: 10 }), true); // 반경 안
  assert.equal(L.droneHit({ ...d, bearing: 180 }, { heading: 0, pitch: 10 }), false); // 뒤쪽
  const proj = L.projectDrone(d, { heading: 30, pitch: 10 }, 0.5);
  assert.ok(proj.visible && proj.r > 0.03 && proj.r < 0.2);
});

test('솔로 점수와 설정 정제', () => {
  assert.deepEqual(L.soloScore(8, 10, 7), { score: 860, accuracy: 80 });
  assert.deepEqual(L.soloScore(0, 0, 0), { score: 0, accuracy: 0 });
  const s = L.sanitizeSettings({ markerId: '없는색', sound: 'yes', name: '가'.repeat(30) });
  assert.equal(s.markerId, 'magenta');
  assert.equal(s.sound, true);
  assert.equal(s.name.length, 12);
  assert.equal(L.sanitizeSettings(null).markerId, 'magenta');
});

console.log(`\n${passed} tests passed`);
