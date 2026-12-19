// 서울시 공영주차장 주차현황(GetParkingInfo, 실시간 주차대수)과
// 공영주차장 안내 정보(GetParkInfo, OA-13122, 위치 포함)를 받아 data.json으로 저장한다.
// GetParkingInfo 응답에는 좌표가 없어, GetParkInfo에서 좌표를 병합해 행에 LAT/LOT로 넣는다.
// GitHub Actions에서 SEOUL_API_KEY 시크릿으로 실행하는 용도. 키는 코드/출력에 넣지 않는다.
//
// GetParkInfo는 건수가 많아(페이지 단위 호출 여러 번) 5분 cron마다 전부 받으면
// 인증키 일일 호출 한도를 소진할 수 있다. 그래서 좌표는 하루 1회만 새로 받고,
// 평소에는 이전 data.json에 저장된 좌표를 재사용한다(COORDS_FORCE=1이면 강제 갱신).
// GetParkInfo 호출이 실패해도 실시간 데이터 저장은 계속하고 경고만 남긴다.
import { writeFile, readFile, rename, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIELDS = [
  'PKLT_CD', 'PKLT_NM', 'ADDR', 'PRK_TYPE_NM', 'TELNO',
  'TPKCT', 'NOW_PRK_VHCL_CNT', 'NOW_PRK_VHCL_UPDT_TM',
  'PAY_YN_NM', 'WD_OPER_BGNG_TM', 'WD_OPER_END_TM',
  'WE_OPER_BGNG_TM', 'WE_OPER_END_TM',
  'BSC_PRK_CRG', 'BSC_PRK_HR', 'ADD_PRK_CRG', 'ADD_PRK_HR', 'DAY_MAX_CRG',
  // 좌표: GetParkInfo에서 병합해 LAT/LOT로 넣는다. 실시간 응답에 이미 있으면 버리지 않는다.
  'LAT', 'LOT', 'LATITUDE', 'LONGITUDE', 'LNG',
];

// GetParkInfo 응답 필드명은 공식 페이지에서 확정하지 못해 후보를 방어적으로 읽는다.
// (실시간 쪽은 PKLT_CD/PKLT_NM/ADDR, 안내 쪽은 PARKING_CODE/PARKING_NAME/ADDR,
//  좌표는 LAT + LOT 또는 LNG로 알려져 있어 모두 후보에 넣었다.)
const CODE_FIELDS = ['PKLT_CD', 'PARKING_CODE', 'PKLT_MNG_NO', 'PARKING_CD', 'PRK_CD'];
const NAME_FIELDS = ['PKLT_NM', 'PARKING_NAME', 'PARKING_NM', 'PKLT_NAME'];
const ADDR_FIELDS = ['ADDR', 'LCTN_DADDR', 'LCTN_LOTNO_ADDR', 'PARKING_ADDR', 'ADDRESS'];
const LAT_FIELDS = ['LAT', 'LATITUDE', 'Y'];
const LOT_FIELDS = ['LOT', 'LNG', 'LONGITUDE', 'LON', 'X'];

export function trimRow(row) {
  const out = {};
  for (const f of FIELDS) if (row[f] !== undefined) out[f] = row[f];
  return out;
}

function pick(row, fields) {
  for (const f of fields) {
    const v = row?.[f];
    if (v !== undefined && v !== null && String(v).trim() !== '') return v;
  }
  return '';
}

// 오류 메시지에 인증키가 섞여 나가지 않게 지운다(네트워크 오류가 URL을 담는 경우 대비).
function scrub(msg, key) {
  let s = String(msg ?? '');
  if (key) s = s.split(key).join('***').split(encodeURIComponent(key)).join('***');
  return s;
}

async function fetchService(service, { key, fetchImpl = fetch, base = 'http://openapi.seoul.go.kr:8088', pageSize = 1000 } = {}) {
  if (!key) throw new Error('SEOUL_API_KEY가 설정되지 않았습니다.');
  const rows = [];
  let start = 1;
  for (;;) {
    const url = `${base}/${encodeURIComponent(key)}/json/${service}/${start}/${start + pageSize - 1}/`;
    let data;
    try {
      const res = await fetchImpl(url, { signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`서울 API HTTP ${res.status}`);
      data = await res.json();
    } catch (e) {
      throw new Error(scrub(e?.message || e, key));
    }
    const g = data?.[service];
    if (!g || g.RESULT?.CODE !== 'INFO-000') {
      throw new Error(scrub(`서울 API 오류: ${g?.RESULT?.CODE || ''} ${g?.RESULT?.MESSAGE || '응답 형식 오류'}`, key));
    }
    const page = Array.isArray(g.row) ? g.row : [];
    rows.push(...page);
    const total = Number(g.list_total_count) || rows.length;
    if (!page.length || rows.length >= total) break;
    start += pageSize;
  }
  return rows;
}

export async function fetchAllParking(opts = {}) {
  const rows = await fetchService('GetParkingInfo', opts);
  return rows.map(trimRow);
}

export async function fetchParkInfo(opts = {}) {
  return fetchService('GetParkInfo', opts);
}

// 한국 범위 밖 좌표(0, 빈 값 등)는 없는 것으로 취급한다. 위/경도가 뒤바뀐 경우만 바로잡는다.
export function extractCoord(row) {
  let lat = Number(pick(row, LAT_FIELDS));
  let lot = Number(pick(row, LOT_FIELDS));
  if (lat >= 124 && lat <= 132 && lot >= 33 && lot <= 39.5) [lat, lot] = [lot, lat];
  if (!Number.isFinite(lat) || !Number.isFinite(lot)) return null;
  if (lat < 33 || lat > 39.5 || lot < 124 || lot > 132) return null;
  return { lat, lot };
}

export function normName(s) {
  return String(s ?? '')
    .replace(/\(시\)|\(구\)/g, '')
    .replace(/공영주차장|주차장/g, '')
    .replace(/[\s()[\]·.,\-_/]/g, '')
    .toLowerCase();
}

export function normAddr(s) {
  return String(s ?? '')
    .replace(/서울특별시|서울시/g, '')
    .replace(/[\s()[\]·.,\-_/]/g, '')
    .toLowerCase();
}

function codeKey(row) {
  const c = String(pick(row, CODE_FIELDS)).trim();
  if (!c) return '';
  // 숫자 코드는 앞자리 0 차이를 무시한다("00123" = "123").
  return /^\d+$/.test(c) ? String(Number(c)) : c;
}

// 실시간 행에 안내 정보(또는 이전 수집본) 행의 좌표를 병합한다.
// 매칭 순서: ① 주차장 코드 ② 정규화한 이름+주소 ③ 양쪽 모두에서 유일한 이름.
// 이미 유효한 좌표가 있는 행은 그대로 두고, 좌표를 못 찾은 행은 좌표 필드를 비운다.
export function mergeCoordinates(rows, infoRows) {
  const byCode = new Map();
  const byNameAddr = new Map();
  const byName = new Map();
  for (const info of infoRows || []) {
    const coord = extractCoord(info);
    if (!coord) continue;
    const code = codeKey(info);
    if (code && !byCode.has(code)) byCode.set(code, coord);
    const name = normName(pick(info, NAME_FIELDS));
    const addr = normAddr(pick(info, ADDR_FIELDS));
    if (name && addr && !byNameAddr.has(name + '|' + addr)) byNameAddr.set(name + '|' + addr, coord);
    if (name) byName.set(name, byName.has(name) ? null : coord); // 중복 이름은 이름만으로 매칭하지 않는다
  }
  const nameCount = new Map();
  for (const r of rows) {
    const n = normName(pick(r, NAME_FIELDS));
    if (n) nameCount.set(n, (nameCount.get(n) || 0) + 1);
  }
  let matchedByCode = 0, matchedByNameAddr = 0, matchedByName = 0, alreadyHad = 0;
  const out = rows.map((r) => {
    const row = { ...r };
    delete row.LATITUDE; delete row.LONGITUDE; delete row.LNG;
    const own = extractCoord(r);
    if (own) { row.LAT = own.lat; row.LOT = own.lot; alreadyHad++; return row; }
    const name = normName(pick(r, NAME_FIELDS));
    const addr = normAddr(pick(r, ADDR_FIELDS));
    let coord = null;
    const code = codeKey(r);
    if (code && byCode.has(code)) { coord = byCode.get(code); matchedByCode++; }
    else if (name && addr && byNameAddr.has(name + '|' + addr)) { coord = byNameAddr.get(name + '|' + addr); matchedByNameAddr++; }
    else if (name && nameCount.get(name) === 1 && byName.get(name)) { coord = byName.get(name); matchedByName++; }
    if (coord) { row.LAT = coord.lat; row.LOT = coord.lot; }
    else { delete row.LAT; delete row.LOT; }
    return row;
  });
  const withCoords = out.filter((r) => extractCoord(r)).length;
  return { rows: out, withCoords, matchedByCode, matchedByNameAddr, matchedByName, alreadyHad };
}

const DAY_MS = 24 * 60 * 60 * 1000;
const RETRY_MS = 60 * 60 * 1000; // 좌표 수집 실패 후 재시도는 1시간에 한 번만(호출 한도 보호)

// 실시간 + 좌표 병합까지 한 번에. GetParkInfo 실패 시 경고만 남기고 좌표 없이(또는
// 이전 수집본 좌표로) 계속 진행한다.
export async function collectParking({
  key, fetchImpl = fetch, base, pageSize = 1000, warn = console.warn,
  cachedRows = [], coordsFetchedAt = '', coordsAttemptedAt = '',
  forceCoords = false, now = Date.now(),
} = {}) {
  const realtime = await fetchAllParking({ key, fetchImpl, base, pageSize });
  const cachedHasCoords = (cachedRows || []).some((r) => extractCoord(r));
  const fetchedMs = Date.parse(coordsFetchedAt || '');
  const attemptedMs = Date.parse(coordsAttemptedAt || '');
  const coordsFresh = cachedHasCoords && Number.isFinite(fetchedMs) && now - fetchedMs < DAY_MS;
  const recentlyAttempted = Number.isFinite(attemptedMs) && now - attemptedMs < RETRY_MS;

  let merged, nextCoordsFetchedAt = coordsFetchedAt || '', nextCoordsAttemptedAt = coordsAttemptedAt || '';
  let coordsSource = 'none';
  if (!forceCoords && coordsFresh) {
    merged = mergeCoordinates(realtime, cachedRows);
    coordsSource = 'cache';
  } else if (!forceCoords && recentlyAttempted && cachedHasCoords) {
    // 최근에 좌표 수집에 실패했으면 한 시간 동안은 다시 부르지 않고 이전 좌표를 쓴다.
    merged = mergeCoordinates(realtime, cachedRows);
    coordsSource = 'cache';
  } else {
    nextCoordsAttemptedAt = new Date(now).toISOString();
    try {
      const info = await fetchParkInfo({ key, fetchImpl, base, pageSize });
      merged = mergeCoordinates(realtime, info);
      nextCoordsFetchedAt = new Date(now).toISOString();
      coordsSource = 'GetParkInfo';
      if (!merged.withCoords) {
        warn('경고: GetParkInfo를 받았지만 좌표가 매칭된 주차장이 0곳입니다. 응답 필드명을 확인하세요.');
      }
    } catch (e) {
      warn(`경고: GetParkInfo 좌표 수집 실패(${scrub(e?.message || e, key)}). 실시간 데이터는 좌표 ${cachedHasCoords ? '이전 수집본으로' : '없이'} 저장합니다.`);
      merged = mergeCoordinates(realtime, cachedHasCoords ? cachedRows : []);
      coordsSource = cachedHasCoords ? 'cache' : 'none';
    }
  }
  return {
    rows: merged.rows,
    withCoords: merged.withCoords,
    matchedByCode: merged.matchedByCode,
    matchedByNameAddr: merged.matchedByNameAddr,
    matchedByName: merged.matchedByName,
    coordsSource,
    coordsFetchedAt: nextCoordsFetchedAt,
    coordsAttemptedAt: nextCoordsAttemptedAt,
  };
}

export async function main(env = process.env, deps = {}) {
  const key = env.SEOUL_API_KEY;
  if (!key) throw new Error('SEOUL_API_KEY 환경변수가 없습니다. GitHub 시크릿 SEOUL_API_KEY를 등록하세요.');
  const here = dirname(fileURLToPath(import.meta.url));
  const outPath = env.OUTPUT ? resolve(env.OUTPUT) : resolve(here, '..', 'data.json');
  // 이전 수집본 좌표 재사용을 위해 기존 data.json을 읽는다(없거나 깨졌으면 무시).
  let prev = null;
  try { prev = JSON.parse(await readFile(outPath, 'utf8')); } catch { prev = null; }
  const got = await collectParking({
    key,
    fetchImpl: deps.fetchImpl || fetch,
    warn: deps.warn || console.warn,
    base: env.SEOUL_API_BASE || undefined,
    pageSize: Number(env.PAGE_SIZE) || 1000,
    cachedRows: Array.isArray(prev?.rows) ? prev.rows : [],
    coordsFetchedAt: prev?.coordsFetchedAt || '',
    coordsAttemptedAt: prev?.coordsAttemptedAt || '',
    forceCoords: env.COORDS_FORCE === '1',
  });
  const rows = got.rows;
  if (!rows.length) throw new Error('서울 API에서 받은 주차장이 0곳이라 기존 data.json을 건드리지 않습니다.');
  const payload = {
    source: '서울 열린데이터광장 GetParkingInfo + GetParkInfo(좌표)',
    fetchedAt: new Date().toISOString(),
    coordsFetchedAt: got.coordsFetchedAt,
    coordsAttemptedAt: got.coordsAttemptedAt,
    total: rows.length,
    withCoords: got.withCoords,
    rows,
  };
  await mkdir(dirname(outPath), { recursive: true });
  const tmp = outPath + '.tmp';
  await writeFile(tmp, JSON.stringify(payload) + '\n', 'utf8');
  await rename(tmp, outPath);
  console.log(`주차장 ${rows.length}곳(좌표 ${got.withCoords}곳, 좌표 출처 ${got.coordsSource})을 ${outPath}에 저장했습니다.`);
  return payload;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(scrub(e.message, process.env.SEOUL_API_KEY)); process.exit(1); });
}
