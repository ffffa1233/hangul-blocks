// 2026-12-19 전수 점검에서 고친 동작의 회귀 테스트
import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../logic.js');
const { LIBRARY_LOTS, KNOWN_COORDS, FALLBACK_POS } = require('../libraries.js');
const { DEMO_ROWS } = require('../demo.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('guOf handles 서울특별시 prefix', () => {
  assert.equal(L.guOf('영등포구 선유로3길 10'), '영등포구');
  assert.equal(L.guOf('서울특별시 영등포구 양평동 1'), '영등포구');
  assert.equal(L.guOf('주소 없음'), '기타');
});

t('normalizeRow drops bogus coords', () => {
  const p = L.normalizeRow({ PKLT_NM: 'x', ADDR: '중구 a', LAT: 0, LOT: 0 });
  assert.equal(p.lat, null); assert.equal(p.lot, null);
  const swapped = L.normalizeRow({ PKLT_NM: 'x', ADDR: '중구 a', LAT: 126.97, LOT: 37.56 });
  assert.equal(swapped.lat, null);
  const ok = L.normalizeRow({ PKLT_NM: 'x', ADDR: '중구 a', LAT: 37.56, LOT: 126.97 });
  assert.equal(ok.lat, 37.56);
});

t('latestUpdated uses newest row, not first', () => {
  const rows = [{ updated: '2026-12-19 09:00:00' }, { updated: '2026-12-19 11:30:00' }, { updated: '' }];
  assert.equal(L.latestUpdated(rows), '2026-12-19 11:30:00');
  assert.equal(L.isStale(L.latestUpdated(rows), Date.parse('2026-12-19T11:40:00')), false);
  assert.equal(L.latestUpdated([]), '');
});

t('parseUpdated compact format', () => {
  assert.equal(L.parseUpdated('20261219110021'), new Date(2026, 11, 19, 11, 0, 21).getTime());
  assert.ok(Number.isNaN(L.parseUpdated('쓰레기')));
  assert.equal(L.isStale('쓰레기', Date.now()), true);
});

t('radiusHidden counts no-coord and far', () => {
  const merged = L.mergeLots(DEMO_ROWS.map(L.normalizeRow), LIBRARY_LOTS.map(L.libraryLot), KNOWN_COORDS);
  const h = L.radiusHidden(merged, { pos: FALLBACK_POS, radiusKm: 3 });
  assert.equal(h.noCoord, 0); // 샘플 5곳+도서관 18곳 모두 좌표 있음
  assert.ok(h.far > 0);
  const noCoordRows = [...merged, { ...merged[0], cd: 'x', name: '좌표없음', lat: null, lot: null }];
  assert.equal(L.radiusHidden(noCoordRows, { pos: FALLBACK_POS, radiusKm: 3 }).noCoord, 1);
  assert.deepEqual(L.radiusHidden(merged, { pos: FALLBACK_POS, radiusKm: 0 }), { noCoord: 0, far: 0 });
  // 반경 안 목록과 숨김 수의 합 = 전체
  const inside = L.filterSort(merged, { pos: FALLBACK_POS, radiusKm: 3 }).length;
  assert.equal(inside + h.noCoord + h.far, merged.length);
});

t('yangpyeong fallback: nearest first, libraries included', () => {
  const merged = L.mergeLots(DEMO_ROWS.map(L.normalizeRow), LIBRARY_LOTS.map(L.libraryLot), KNOWN_COORDS);
  const near = L.filterSort(merged, { sort: 'near', pos: FALLBACK_POS });
  assert.ok(near[0].dist < 1.5, '가장 가까운 곳이 1.5km 이내');
  assert.ok(near[0].name.includes('문래') || near[0].name.includes('선유'));
  for (let i = 1; i < near.length; i++) assert.ok(near[i].dist >= near[i - 1].dist);
  const r3 = L.filterSort(merged, { sort: 'near', pos: FALLBACK_POS, radiusKm: 3 });
  assert.ok(r3.length >= 3 && r3.every(p => p.dist <= 3));
});

t('near sort puts no-coord last', () => {
  const rows = [
    { cd: 'a', name: '가까움', gu: '영등포구', kind: 'public', remaining: 1, total: 10, lat: 37.53, lot: 126.89, addr: '' },
    { cd: 'b', name: '좌표없음', gu: '영등포구', kind: 'public', remaining: 99, total: 100, lat: null, lot: null, addr: '' },
  ];
  const out = L.filterSort(rows, { sort: 'near', pos: FALLBACK_POS });
  assert.equal(out[0].cd, 'a'); assert.equal(out[1].dist, null);
});

t('ratio sort: library (remaining null) goes last, no NaN', () => {
  const merged = L.mergeLots(DEMO_ROWS.map(L.normalizeRow), LIBRARY_LOTS.map(L.libraryLot), KNOWN_COORDS);
  const out = L.filterSort(merged, { sort: 'ratio', pos: FALLBACK_POS });
  assert.ok(out.slice(0, DEMO_ROWS.length).every(p => p.remaining != null));
  assert.ok(out.slice(DEMO_ROWS.length).every(p => p.remaining == null));
});

t('fmtTime missing/invalid', () => {
  assert.equal(L.fmtTime(''), '정보 없음');
  assert.equal(L.fmtTime(null), '정보 없음');
  assert.equal(L.fmtTime('900'), '09:00');
  assert.equal(L.fmtTime('2400'), '24:00');
});

t('sanitizeSettings dedupes favs, survives junk', () => {
  assert.deepEqual(L.sanitizeSettings({ favs: ['a', 'a', 'b', 1, ''] }).favs, ['a', 'b']);
  assert.deepEqual(L.sanitizeSettings('깨진값'), { server: '', key: '', favs: [], auto: true });
  assert.deepEqual(L.sanitizeSettings([1, 2]), { server: '', key: '', favs: [], auto: true });
  assert.equal(L.sanitizeSettings({ server: ' http://x:3000 ' }).server, 'http://x:3000');
});

t('mergeLots known coords by normalized name', () => {
  const api = [L.normalizeRow({ PKLT_CD: '1', PKLT_NM: '세종로주차장', ADDR: '종로구 세종로 80-1', TPKCT: 10, NOW_PRK_VHCL_CNT: 1 })];
  const merged = L.mergeLots(api, [], KNOWN_COORDS);
  assert.ok(merged[0].lat && merged[0].lot, '이름 표기가 달라도 좌표 매칭');
  // API 좌표가 있으면 knownCoords로 덮지 않는다
  const api2 = [L.normalizeRow({ PKLT_CD: '1', PKLT_NM: '세종로 공영주차장(시)', ADDR: '종로구 x', TPKCT: 10, NOW_PRK_VHCL_CNT: 1, LAT: 37.5, LOT: 126.9 })];
  assert.equal(L.mergeLots(api2, [], KNOWN_COORDS)[0].lat, 37.5);
});

t('coord coverage of bundled data', () => {
  const merged = L.mergeLots(DEMO_ROWS.map(L.normalizeRow), LIBRARY_LOTS.map(L.libraryLot), KNOWN_COORDS);
  const withCoord = merged.filter(p => L.validCoord(p.lat, p.lot)).length;
  assert.equal(withCoord, merged.length); // 샘플 모드에서는 전부 좌표 있음
  assert.equal(Object.keys(KNOWN_COORDS).length, 5); // 공영 좌표는 샘플 5곳만 (한계 명시)
  assert.equal(LIBRARY_LOTS.length, 18);
});

console.log(n + ' audit tests passed');
