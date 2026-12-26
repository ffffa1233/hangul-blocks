'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(cond, msg){ if(cond) pass++; else { fail++; console.error('FAIL:', msg); } }

const dataSrc = fs.readFileSync(path.join(root,'data.js'),'utf8');
const COUNTRIES = new Function(dataSrc + '; return COUNTRIES;')();
const CONTINENTS = ['아시아','유럽','아프리카','북아메리카','남아메리카','오세아니아'];

ok(COUNTRIES.length >= 193, '국가 수 193 이상: ' + COUNTRIES.length);
const codes = new Set(), kos = new Set();
for(const c of COUNTRIES){
  ok(/^[A-Z]{2}$/.test(c.code), '코드 형식 ' + c.code);
  ok(!codes.has(c.code), '코드 중복 ' + c.code); codes.add(c.code);
  ok(!kos.has(c.ko), '나라 이름 중복 ' + c.ko); kos.add(c.ko);
  ok(c.ko && c.en, '나라 이름 ' + c.code);
  ok(c.capitalKo && c.capitalEn, '수도 누락 ' + c.code);
  ok(CONTINENTS.includes(c.continent), '대륙 ' + c.code);
  ok(c.pop > 0 && c.area > 0, '인구/면적 ' + c.code);
  ok(typeof c.note === 'string' && c.note.length > 3, '한 줄 특징 ' + c.code);
}
for(const cont of CONTINENTS){
  const n = COUNTRIES.filter(c=>c.continent===cont).length;
  ok(n >= 10, cont + ' 개수 ' + n);
}
/* 수도가 같은 이름인 나라 쌍은 허용하되, 같은 대륙 안 중복 수도는 점검 */
const capSeen = {};
for(const c of COUNTRIES){
  const k = c.continent + '|' + c.capitalEn;
  if(capSeen[k]) console.warn('같은 대륙 수도 이름 겹침:', k, capSeen[k], c.code);
  capSeen[k] = c.code;
}
/* 핵심 수도 정확성 */
const expect = {KR:'서울',JP:'도쿄',CN:'베이징',US:'워싱턴 D.C.',AU:'캔버라',CA:'오타와',CH:'베른',NZ:'웰링턴',BR:'브라질리아',ZA:'프리토리아',BO:'수크레',TR:'앙카라',MM:'네피도',KZ:'아스타나',LK:'스리자야와르데네푸라코테',ID:'자카르타',NL:'암스테르담',NG:'아부자',PK:'이슬라마바드',VN:'하노이',MN:'울란바토르'};
for(const [code, cap] of Object.entries(expect)){
  const c = COUNTRIES.find(x=>x.code===code);
  ok(c && c.capitalKo === cap, code + ' 수도 ' + (c && c.capitalKo) + ' !== ' + cap);
}
/* app.js 로직: DOM 없이 순수 함수만 추출해 검증 */
const appSrc = fs.readFileSync(path.join(root,'app.js'),'utf8');
ok(!/AudioContext|Oscillator/.test(appSrc), '신스 없음');
const logic = new Function('COUNTRIES', `
  const CONTINENTS = ${JSON.stringify(CONTINENTS)};
  ${appSrc.match(/function searchCountries[\s\S]*?\n}\n/)[0]}
  ${appSrc.match(/function shuffle[\s\S]*?\n}\n/)[0]}
  ${appSrc.match(/function makeQuiz[\s\S]*?\n}\n/)[0]}
  ${appSrc.match(/function fmtPop[\s\S]*?\n}\n/)[0]}
  return {searchCountries, makeQuiz, fmtPop};
`)(COUNTRIES);
ok(logic.searchCountries('서울','전체').some(c=>c.code==='KR'), '검색 서울');
ok(logic.searchCountries('canberra','전체').some(c=>c.code==='AU'), '검색 canberra');
ok(logic.searchCountries('','유럽').every(c=>c.continent==='유럽'), '대륙 필터');
ok(logic.searchCountries('없는나라xyz','전체').length===0, '검색 없음');
let seed = 42;
const rnd = ()=>{ seed = (seed*1103515245+12345)%2147483648; return seed/2147483648; };
for(const type of ['capital','country','continent','flag','map']){
  for(let i=0;i<200;i++){
    const q = logic.makeQuiz(type, type==='continent'?'아시아':'전체', rnd);
    ok(q.options.length===4, type+' 보기 4개');
    ok(new Set(q.options.map(o=>o.code)).size===4, type+' 보기 중복 없음');
    ok(q.options.some(o=>o.code===q.answer.code), type+' 정답 포함');
    if(type==='continent') ok(q.answer.continent==='아시아', '대륙 퀴즈 범위');
  }
}
ok(logic.fmtPop(5170).includes('5170') || logic.fmtPop(5170).includes('5,170'), '인구 표기');
ok(logic.fmtPop(140000).includes('억'), '인구 억 표기');
const html = fs.readFileSync(path.join(root,'index.html'),'utf8');
ok(html.includes('capitals2-20261226'), '자산 버전');
ok(html.includes('geo.js'), 'geo.js 로드');
/* 국기·지도·수도 좌표 */
const geoSrc = fs.readFileSync(path.join(root,'geo.js'),'utf8');
const geo = new Function(geoSrc + '; return {MAP_PATHS, CAPITAL_LL, MAP_W, MAP_H};')();
ok(Object.keys(geo.MAP_PATHS).length >= 190, '지도 매핑 국가 수 ' + Object.keys(geo.MAP_PATHS).length);
for(const c of COUNTRIES){
  const ll = geo.CAPITAL_LL[c.code];
  ok(Array.isArray(ll) && ll[0] >= -90 && ll[0] <= 90 && ll[1] >= -180 && ll[1] <= 180, '수도 좌표 범위 ' + c.code);
  if(geo.MAP_PATHS[c.code]) ok(/^M[\d.,MLZ-]+$/.test(geo.MAP_PATHS[c.code]), '지도 경로 형식 ' + c.code);
}
ok(geo.CAPITAL_LL.KR[0] > 37 && geo.CAPITAL_LL.KR[0] < 38 && geo.CAPITAL_LL.KR[1] > 126 && geo.CAPITAL_LL.KR[1] < 128, '서울 좌표');
ok(geo.CAPITAL_LL.AU[0] < -35 && geo.CAPITAL_LL.AU[1] > 148, '캔버라 좌표');
ok(appSrc.includes('https://flagcdn.com/w'), '국기 CDN URL');
ok(appSrc.includes("c.code.toLowerCase() + '.png'"), '국기 URL 국가 코드');
ok(appSrc.includes('onerror'), '국기 폴백');
ok(appSrc.includes("quiz.type==='flag'") && appSrc.includes("quiz.type==='map'"), '국기/지도 퀴즈');
console.log(`통과 ${pass}, 실패 ${fail}, 국가 ${COUNTRIES.length}개`);
process.exit(fail ? 1 : 0);
