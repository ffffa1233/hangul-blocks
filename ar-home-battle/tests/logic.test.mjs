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

test('드론 생성/이동/명중 판정', () => {
  let seed = 42;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const d = L.spawnDrone(rand, 0);
  assert.ok(d.r > 0 && d.hp >= 1);
  const center = { x: 0.5, y: 0.5, r: 0.06, vx: 0, vy: 0, hp: 1, wobble: 0 };
  assert.equal(L.droneHit(center, 1.5), true);
  assert.equal(L.droneHit({ ...center, x: 0.9 }, 1.5), false);
  const moving = { x: 0.5, y: 0.5, r: 0.05, vx: 0.2, vy: 0, hp: 1, wobble: 0 };
  assert.equal(L.moveDrone(moving, 1, 0), true);
  assert.ok(moving.x > 0.65);
  assert.equal(L.moveDrone({ ...moving, x: 1.2 }, 0.1, 0), false);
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
