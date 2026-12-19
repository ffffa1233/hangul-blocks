import assert from 'node:assert';
import { createRequire } from 'node:module';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fetchAllParking, trimRow, mergeCoordinates, collectParking, main } from '../scripts/fetch-parking.mjs';
const require = createRequire(import.meta.url);
const L = require('../logic.js');
let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('ok', name); };

await t('trimRow keeps only needed fields', () => {
  const r = trimRow({ PKLT_NM: '가', TPKCT: 10, SECRET_JUNK: 'x', NOW_PRK_VHCL_CNT: 3 });
  assert.deepEqual(r, { PKLT_NM: '가', TPKCT: 10, NOW_PRK_VHCL_CNT: 3 });
});

await t('fetchAllParking paginates and trims', async () => {
  const urls = [];
  const mk = (start, count, total) => ({
    ok: true,
    json: async () => ({ GetParkingInfo: { list_total_count: total, RESULT: { CODE: 'INFO-000' },
      row: Array.from({ length: count }, (_, i) => ({ PKLT_CD: String(start + i), PKLT_NM: 'p' + (start + i), EXTRA: 1 })) } }),
  });
  const fetchImpl = async (url) => { urls.push(url); return url.includes('/1/2/') ? mk(1, 2, 3) : mk(3, 1, 3); };
  const rows = await fetchAllParking({ key: 'TESTKEY', fetchImpl, pageSize: 2 });
  assert.equal(rows.length, 3);
  assert.equal(urls.length, 2);
  assert.ok(!('EXTRA' in rows[0]));
  assert.ok(!JSON.stringify(rows).includes('TESTKEY'));
});

await t('fetchAllParking requires key and surfaces API error', async () => {
  await assert.rejects(() => fetchAllParking({}), /SEOUL_API_KEY/);
  const bad = async () => ({ ok: true, json: async () => ({ GetParkingInfo: { RESULT: { CODE: 'ERROR-500', MESSAGE: '인증키 오류' } } }) });
  await assert.rejects(() => fetchAllParking({ key: 'k', fetchImpl: bad }), /인증키 오류/);
});

await t('parseDataJson freshness', () => {
  const now = Date.parse('2026-12-19T12:00:00Z');
  const fresh = L.parseDataJson({ fetchedAt: '2026-12-19T11:55:00Z', rows: [{ PKLT_NM: '가' }] }, now);
  assert.equal(fresh.fresh, true); assert.equal(fresh.rows.length, 1);
  const stale = L.parseDataJson({ fetchedAt: '2026-12-19T10:00:00Z', rows: [{}] }, now);
  assert.equal(stale.fresh, false);
  assert.equal(L.parseDataJson({ fetchedAt: 'x', rows: [] }, now), null);
  assert.equal(L.parseDataJson(null, now), null);
  assert.match(L.fmtFetchedAt('2026-12-19T11:55:00'), /2026-12-19 11:55/);
});
// --- GetParkInfo 좌표 병합 ---
const RT = [
  { PKLT_CD: '171721', PKLT_NM: '세종로 공영주차장(시)', ADDR: '종로구 세종로 80-1', TPKCT: 100, NOW_PRK_VHCL_CNT: 10 },
  { PKLT_CD: '999999', PKLT_NM: '훈련원공원 공영주차장(시)', ADDR: '중구 을지로 227', TPKCT: 50, NOW_PRK_VHCL_CNT: 5 },
  { PKLT_CD: '888888', PKLT_NM: '좌표없는곳 공영주차장(시)', ADDR: '강남구 어딘가 1', TPKCT: 10, NOW_PRK_VHCL_CNT: 1 },
];
const INFO = [
  // 코드 매칭 (안내 쪽 필드명 후보 PARKING_CODE/PARKING_NAME, 좌표 LAT/LNG)
  { PARKING_CODE: '171721', PARKING_NAME: '세종로', ADDR: '종로구 세종로 80-1', LAT: 37.5725, LNG: 126.9753 },
  // 코드는 다르지만 이름+주소 정규화로 매칭 (서울특별시 접두사·공영주차장 표기 차이)
  { PARKING_CODE: '111111', PARKING_NAME: '훈련원공원', ADDR: '서울특별시 중구 을지로 227', LAT: '37.5658', LOT: '127.0003' },
  { PARKING_CODE: '222222', PARKING_NAME: '다른곳', ADDR: '서초구 반포대로 1', LAT: 37.5, LOT: 127.0 },
];

await t('mergeCoordinates matches by code first', () => {
  const m = mergeCoordinates(RT, INFO);
  assert.equal(m.rows[0].LAT, 37.5725);
  assert.equal(m.rows[0].LOT, 126.9753); // LNG가 LOT으로 정규화됨
  assert.ok(!('LNG' in m.rows[0]));
  assert.equal(m.matchedByCode, 1);
});

await t('mergeCoordinates falls back to normalized name+address', () => {
  const m = mergeCoordinates(RT, INFO);
  assert.equal(m.rows[1].LAT, 37.5658);
  assert.equal(m.rows[1].LOT, 127.0003);
  assert.equal(m.matchedByNameAddr, 1);
});

await t('mergeCoordinates leaves rows without coords untouched', () => {
  const m = mergeCoordinates(RT, INFO);
  assert.ok(!('LAT' in m.rows[2]) && !('LOT' in m.rows[2]));
  assert.equal(m.withCoords, 2);
  // 안내 행에 좌표가 없거나 범위 밖이면 매칭하지 않는다
  const bad = mergeCoordinates(RT, [{ PARKING_CODE: '171721', LAT: 0, LOT: 0 }]);
  assert.ok(!('LAT' in bad.rows[0]));
  // 실시간 행에 이미 좌표가 있으면 안내 좌표로 덮지 않는다
  const own = mergeCoordinates([{ ...RT[0], LAT: 37.1, LOT: 127.1 }], INFO);
  assert.equal(own.rows[0].LAT, 37.1);
});

const svcFetch = (infoImpl) => async (url) => {
  if (url.includes('/GetParkingInfo/')) {
    return { ok: true, json: async () => ({ GetParkingInfo: { list_total_count: RT.length, RESULT: { CODE: 'INFO-000' }, row: RT } }) };
  }
  if (url.includes('/GetParkInfo/')) return infoImpl(url);
  throw new Error('unexpected url');
};
const okInfo = async () => ({ ok: true, json: async () => ({ GetParkInfo: { list_total_count: INFO.length, RESULT: { CODE: 'INFO-000' }, row: INFO } }) });

await t('collectParking merges coords from GetParkInfo', async () => {
  const got = await collectParking({ key: 'TESTKEY', fetchImpl: svcFetch(okInfo), warn: () => {} });
  assert.equal(got.rows.length, 3);
  assert.equal(got.withCoords, 2);
  assert.equal(got.coordsSource, 'GetParkInfo');
  assert.ok(got.coordsFetchedAt);
  assert.ok(!JSON.stringify(got.rows).includes('TESTKEY'));
});

await t('collectParking continues without coords when GetParkInfo fails', async () => {
  const warnings = [];
  const failInfo = async () => { throw new Error('network down for TESTKEY'); };
  const got = await collectParking({ key: 'TESTKEY', fetchImpl: svcFetch(failInfo), warn: (m) => warnings.push(m) });
  assert.equal(got.rows.length, 3); // 실시간 데이터는 그대로
  assert.equal(got.withCoords, 0);
  assert.equal(got.coordsSource, 'none');
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /GetParkInfo 좌표 수집 실패/);
  assert.ok(!warnings[0].includes('TESTKEY')); // 경고에 키가 새지 않음
  // API 오류 응답이어도 마찬가지
  const errInfo = async () => ({ ok: true, json: async () => ({ GetParkInfo: { RESULT: { CODE: 'ERROR-500', MESSAGE: '오류' } } }) });
  const got2 = await collectParking({ key: 'TESTKEY', fetchImpl: svcFetch(errInfo), warn: () => {} });
  assert.equal(got2.rows.length, 3);
  assert.equal(got2.withCoords, 0);
});

await t('collectParking reuses fresh cached coords without calling GetParkInfo', async () => {
  let infoCalls = 0;
  const counting = svcFetch(async (url) => { infoCalls++; return okInfo(url); });
  const now = Date.parse('2026-12-19T12:00:00Z');
  const cached = mergeCoordinates(RT, INFO).rows;
  const got = await collectParking({
    key: 'TESTKEY', fetchImpl: counting, warn: () => {},
    cachedRows: cached, coordsFetchedAt: '2026-12-19T00:00:00Z', now,
  });
  assert.equal(infoCalls, 0);
  assert.equal(got.coordsSource, 'cache');
  assert.equal(got.withCoords, 2);
  // 하루 지난 좌표는 새로 받는다
  const got2 = await collectParking({
    key: 'TESTKEY', fetchImpl: counting, warn: () => {},
    cachedRows: cached, coordsFetchedAt: '2026-12-17T00:00:00Z', now,
  });
  assert.equal(infoCalls, 1);
  assert.equal(got2.coordsSource, 'GetParkInfo');
});

await t('main saves data.json even when GetParkInfo fails', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'seoul-parking-'));
  const out = join(dir, 'data.json');
  const warnings = [];
  const failInfo = async () => ({ ok: false, status: 503, json: async () => ({}) });
  const payload = await main(
    { SEOUL_API_KEY: 'TESTKEY', OUTPUT: out },
    { fetchImpl: svcFetch(failInfo), warn: (m) => warnings.push(m) },
  );
  assert.equal(payload.total, 3);
  assert.equal(payload.withCoords, 0);
  assert.equal(warnings.length, 1);
  const saved = JSON.parse(await readFile(out, 'utf8'));
  assert.equal(saved.rows.length, 3);
  assert.ok(!JSON.stringify(saved).includes('TESTKEY'));
  // 다음 실행에서는 이전 수집본 좌표를 재사용한다
  const payload2 = await main(
    { SEOUL_API_KEY: 'TESTKEY', OUTPUT: out, COORDS_FORCE: '1' },
    { fetchImpl: svcFetch(okInfo), warn: () => {} },
  );
  assert.equal(payload2.withCoords, 2);
  assert.ok(payload2.coordsFetchedAt);
});

console.log(n + ' fetch tests passed');
