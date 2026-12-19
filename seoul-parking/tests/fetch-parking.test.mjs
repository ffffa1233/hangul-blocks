import assert from 'node:assert';
import { createRequire } from 'node:module';
import { fetchAllParking, trimRow } from '../scripts/fetch-parking.mjs';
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
console.log(n + ' fetch tests passed');
