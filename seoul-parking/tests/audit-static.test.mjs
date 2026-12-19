// 2026-12-19 정적 목록 전수 점검에서 고친 동작의 회귀 테스트
import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../logic.js');
const { STATIC_LOTS } = require('../lots.js');
const { LIBRARY_LOTS, FALLBACK_POS } = require('../libraries.js');
const { DEMO_ROWS } = require('../demo.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const ST = L.dedupeStatic(STATIC_LOTS.map(L.staticLot));
const rt = (nm, addr, cd) => L.normalizeRow({ PKLT_CD: cd || nm, PKLT_NM: nm, ADDR: addr, TPKCT: 10, NOW_PRK_VHCL_CNT: 1 });

t('guOf: 띄어쓰기 없는 주소와 중구', () => {
  assert.equal(L.guOf('강남구영동대로106길 33 주변'), '강남구');
  assert.equal(L.guOf('중구 을지로5가 40-3'), '중구');
  assert.equal(L.guOf('서울특별시 영등포구 양평동 1'), '영등포구');
  assert.ok(ST.every(p => p.gu !== '기타'), '기타로 분류되는 곳이 없어야 한다');
});

t('구 분포: 마포구 0곳, 성동구 1곳, 영등포구 41곳 (원본 누락 명시 대상)', () => {
  const count = gu => ST.filter(p => p.gu === gu).length;
  assert.equal(count('마포구'), 0);
  assert.equal(count('성동구'), 1);
  assert.equal(count('영등포구'), 41);
});

t('양평역 기준 상위 목록이 그럴듯하다', () => {
  const base = L.mergeRealtime(ST, LIBRARY_LOTS.map(L.libraryLot), []);
  const near = L.filterSort([...base], { sort: 'near', pos: FALLBACK_POS });
  assert.equal(near[0].name, '양평유수지 공영주차장');
  assert.ok(near[0].dist < 0.6);
  assert.ok(near.slice(0, 20).every(p => p.dist < 1.3));
  assert.ok(near.slice(0, 20).some(p => p.kind === 'library'), '도서관 포함');
  // 모든 좌표가 서울 범위 안
  assert.ok(ST.every(p => p.lat >= 37.4 && p.lat <= 37.73 && p.lot >= 126.75 && p.lot <= 127.2));
});

t('중복 등록 6곳을 합쳐 743곳, 운영시간 충돌은 현장 확인', () => {
  assert.equal(STATIC_LOTS.length, 749);
  assert.equal(ST.length, 743);
  const gasan = ST.filter(p => L.normName(p.name) === '가산동');
  assert.equal(gasan.length, 1);
  assert.match(gasan[0].hours, /현장 확인/);
  // 면수까지 다른 중복 의심은 합치지 않는다
  assert.equal(ST.filter(p => L.normName(p.name) === '도봉산').length, 2);
});

t('운영시간 00:00~00:00은 미운영, 요금 혼합은 풀어서 표시', () => {
  assert.ok(ST.every(p => !p.hours.includes('00:00~00:00')));
  assert.ok(ST.some(p => p.hours.includes('공휴일 미운영')));
  assert.equal(L.payLabel('혼합'), '유료·무료 혼합');
  assert.equal(L.payLabel('유료'), '유료');
});

t('주소가 구 이름뿐인 곳은 상세 주소 없음을 표시', () => {
  const noDetail = ST.filter(p => p.addr.includes('상세 주소 정보 없음'));
  assert.equal(noDetail.length, 7);
  assert.ok(noDetail.every(p => p.gu === '은평구'));
});

t('병합: 같은 주소 다른 주차장에 붙지 않고 정확한 이름에 붙는다', () => {
  const m = L.mergeRealtime(ST, [], [rt('청계5(북) 공영주차장(시)', '종로구 종로5가 458-2')]);
  assert.deepEqual(m.filter(p => p.realtime).map(p => p.name), ['청계5(북)']);
  const m2 = L.mergeRealtime(ST, [], [rt('전혀다른이름 공영주차장(시)', '영등포구 국회대로22길 20')]);
  assert.deepEqual(m2.filter(p => p.realtime).map(p => p.name), ['전혀다른이름 공영주차장(시)']);
});

t('병합: 이름만 같고 구가 다르면 붙지 않는다', () => {
  const m = L.mergeRealtime(ST, [], [rt('목동 공영주차장(시)', '강남구 테헤란로 1')]);
  const added = m.filter(p => p.realtime);
  assert.equal(added.length, 1);
  assert.equal(added[0].addr, '강남구 테헤란로 1'); // 양천구 목동에 얹히지 않음
});

t('병합: 후보가 여럿이라 애매하면 붙이지 않는다', () => {
  const m = L.mergeRealtime(ST, [], [rt('영등포구청 공영주차장(시)', '영등포구 어딘가 1')]);
  assert.deepEqual(m.filter(p => p.realtime).map(p => p.name), ['영등포구청 공영주차장(시)']);
});

t('병합: 데모 5곳은 그대로 붙고, 같은 실시간 행 중복은 카드가 늘지 않는다', () => {
  const m = L.mergeRealtime(ST, LIBRARY_LOTS.map(L.libraryLot), DEMO_ROWS.map(L.normalizeRow));
  assert.equal(m.filter(p => p.realtime).length, 5);
  assert.equal(m.length, ST.length + LIBRARY_LOTS.length);
  const dup = L.mergeRealtime(ST, [], [rt('세종로 공영주차장(시)', '종로구 세종로 80-1', '171721'),
    rt('세종로 공영주차장(시)', '종로구 세종로 80-1', '171721')]);
  assert.equal(dup.length, ST.length + 0);
  assert.equal(dup.filter(p => p.realtime).length, 1);
});

t('잔여석 문구: 연결 뒤 피드에 없는 곳은 정보 없음으로 말한다', () => {
  const pub = { kind: 'public' };
  assert.match(L.remainingLabel(pub, 'static').text, /연결 후 표시/);
  assert.match(L.remainingLabel(pub, 'live').text, /정보가 없어요/);
  assert.equal(L.remainingLabel(pub, 'live').badge, '정보 없음');
  assert.equal(L.remainingLabel({ kind: 'library' }, 'live').badge, '도서관');
});

t('지도 마커 80곳: 선택한 곳이 밖에 있어도 포함된다', () => {
  const list = L.filterSort([...ST], { sort: 'name', pos: FALLBACK_POS });
  const target = list[200];
  const { pts, withCoordCount } = L.selectMapPts(list, target.cd, 80);
  assert.equal(pts.length, 80);
  assert.ok(pts.some(p => p.cd === target.cd));
  assert.equal(withCoordCount, ST.length);
});

t('검색은 띄어쓰기를 무시한다', () => {
  assert.equal(L.filterSort([...ST], { q: '양평 유수지' }).length, 1);
  assert.ok(L.filterSort([...ST], { q: '영등포구청 역' }).length >= 1);
});

console.log(n + ' audit-static tests passed');
