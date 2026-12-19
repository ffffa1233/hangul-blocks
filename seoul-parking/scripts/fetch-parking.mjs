// 서울시 공영주차장 주차현황(GetParkingInfo) 전체를 받아 data.json으로 저장한다.
// GitHub Actions에서 SEOUL_API_KEY 시크릿으로 실행하는 용도. 키는 코드/출력에 넣지 않는다.
import { writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIELDS = [
  'PKLT_CD', 'PKLT_NM', 'ADDR', 'PRK_TYPE_NM', 'TELNO',
  'TPKCT', 'NOW_PRK_VHCL_CNT', 'NOW_PRK_VHCL_UPDT_TM',
  'PAY_YN_NM', 'WD_OPER_BGNG_TM', 'WD_OPER_END_TM',
  'WE_OPER_BGNG_TM', 'WE_OPER_END_TM',
  'BSC_PRK_CRG', 'BSC_PRK_HR', 'ADD_PRK_CRG', 'ADD_PRK_HR', 'DAY_MAX_CRG',
  // 좌표 필드가 응답에 포함되는 경우를 대비해 버리지 않는다(현재 API에는 없음).
  'LAT', 'LOT', 'LATITUDE', 'LONGITUDE', 'LNG',
];

export function trimRow(row) {
  const out = {};
  for (const f of FIELDS) if (row[f] !== undefined) out[f] = row[f];
  return out;
}

export async function fetchAllParking({ key, fetchImpl = fetch, base = 'http://openapi.seoul.go.kr:8088', pageSize = 1000 } = {}) {
  if (!key) throw new Error('SEOUL_API_KEY가 설정되지 않았습니다.');
  const rows = [];
  let start = 1;
  for (;;) {
    const url = `${base}/${encodeURIComponent(key)}/json/GetParkingInfo/${start}/${start + pageSize - 1}/`;
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`서울 API HTTP ${res.status}`);
    const data = await res.json();
    const g = data.GetParkingInfo;
    if (!g || g.RESULT?.CODE !== 'INFO-000') {
      throw new Error(`서울 API 오류: ${g?.RESULT?.CODE || ''} ${g?.RESULT?.MESSAGE || '응답 형식 오류'}`);
    }
    const page = Array.isArray(g.row) ? g.row : [];
    rows.push(...page.map(trimRow));
    const total = Number(g.list_total_count) || rows.length;
    if (!page.length || rows.length >= total) break;
    start += pageSize;
  }
  return rows;
}

export async function main(env = process.env) {
  const key = env.SEOUL_API_KEY;
  if (!key) throw new Error('SEOUL_API_KEY 환경변수가 없습니다. GitHub 시크릿 SEOUL_API_KEY를 등록하세요.');
  const here = dirname(fileURLToPath(import.meta.url));
  const outPath = env.OUTPUT ? resolve(env.OUTPUT) : resolve(here, '..', 'data.json');
  const rows = await fetchAllParking({
    key,
    base: env.SEOUL_API_BASE || undefined,
    pageSize: Number(env.PAGE_SIZE) || 1000,
  });
  if (!rows.length) throw new Error('서울 API에서 받은 주차장이 0곳이라 기존 data.json을 건드리지 않습니다.');
  const payload = {
    source: '서울 열린데이터광장 GetParkingInfo',
    fetchedAt: new Date().toISOString(),
    total: rows.length,
    rows,
  };
  await mkdir(dirname(outPath), { recursive: true });
  const tmp = outPath + '.tmp';
  await writeFile(tmp, JSON.stringify(payload) + '\n', 'utf8');
  await rename(tmp, outPath);
  console.log(`주차장 ${rows.length}곳을 ${outPath}에 저장했습니다.`);
  return payload;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
