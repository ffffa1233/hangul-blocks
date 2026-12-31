import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { APPS, CATEGORIES, appsInCategory, layoutNameForInner, cellSizeForInner,
  layoutHive, cellTextFit, filterApps, matchesQuery } = require('../app.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const names = q => filterApps(q).map(a => a.name);

// 검색: 빈 검색, 부분 일치, 대소문자, 띄어쓰기·중점 차이, 결과 0개 (기존 동작 유지)
ok(filterApps('').length === 34, 'empty search shows all');
ok(filterApps('   ').length === 34, 'spaces-only search shows all');
ok(JSON.stringify(names('바둑')) === JSON.stringify(['바둑 학습']), 'partial match');
ok(JSON.stringify(names('us')) === JSON.stringify(['발음 섀도잉']), 'lowercase us finds US desc');
ok(JSON.stringify(names('UK')) === JSON.stringify(['발음 섀도잉']), 'uppercase UK finds desc');
ok(JSON.stringify(names('ar')) === JSON.stringify(['홈배틀 AR','backend 산출물 차이','관리자 대시보드']), 'lowercase ar');
ok(JSON.stringify(names('바둑학습')) === JSON.stringify(['바둑 학습']), 'no-space query');
ok(JSON.stringify(names('무한매수법 동파법')) === JSON.stringify(['무한매수법·동파법 비교']), 'space query matches middle-dot name');
ok(JSON.stringify(names('홈배틀ar')) === JSON.stringify(['홈배틀 AR']), 'joined query');
ok(JSON.stringify(names('틀린그림')) === JSON.stringify(['틀린그림찾기']), 'spot difference');
ok(filterApps('없는앱이름').length === 0, 'no result empty');
ok(JSON.stringify(names('학습')) === JSON.stringify(['바둑 학습', '장기 학습', '체스 학습']), 'search keeps order');
ok(JSON.stringify(names('게임')) === JSON.stringify(['바둑 학습','스도쿠 대결','미로탈출','장기 학습','체스 학습','홈배틀 AR','틀린그림찾기','캠핑 퍼즐']), 'category name search');
ok(JSON.stringify(names('생활')) === JSON.stringify(['구독 갱신일 관리','재료 요리 추천','서울 공영주차장','헬스 다이어리']), 'life category search');
// 흔한 말 별칭: 이름·설명에 없어도 찾히고, 엉뚱한 앱은 걸리지 않는다
ok(JSON.stringify(names('영어')) === JSON.stringify(['발음 섀도잉','유명 영어 문장']), '영어 finds shadowing alias and famous english name');
ok(JSON.stringify(names('english')) === JSON.stringify(['발음 섀도잉']), 'alias english');
ok(JSON.stringify(names('주식')) === JSON.stringify(['무한매수법·동파법 비교']), 'alias 주식');
ok(JSON.stringify(names('레시피')) === JSON.stringify(['재료 요리 추천']), 'alias 레시피');
ok(JSON.stringify(names('recipe')) === JSON.stringify(['재료 요리 추천']), 'alias recipe');
ok(JSON.stringify(names('보드게임')) === JSON.stringify(['바둑 학습','장기 학습','체스 학습']), 'alias 보드게임');
ok(JSON.stringify(names('퍼즐')) === JSON.stringify(['스도쿠 대결','틀린그림찾기','캠핑 퍼즐']), 'alias 퍼즐');
ok(JSON.stringify(names('캠핑')) === JSON.stringify(['캠핑 퍼즐']), 'alias 캠핑');
ok(JSON.stringify(names('campers')) === JSON.stringify(['캠핑 퍼즐']), 'alias campers');
ok(JSON.stringify(names('crazy')) === JSON.stringify(['캠핑 퍼즐']), 'alias crazy');
ok(JSON.stringify(names('비행기')) === JSON.stringify(['하늘박물관']), 'alias 비행기');
ok(JSON.stringify(names('운세')) === JSON.stringify(['타로']), 'alias 운세');
ok(JSON.stringify(names('백엔드')) === JSON.stringify(['backend 산출물 차이']), 'alias 백엔드');
ok(JSON.stringify(names('드론')) === JSON.stringify(['홈배틀 AR']), 'alias 드론');
ok(JSON.stringify(names('파킹')) === JSON.stringify(['서울 공영주차장']), 'alias 파킹');
ok(JSON.stringify(names('전화')) === JSON.stringify(['놀이 전화']), 'alias 전화');
ok(JSON.stringify(names('동요')) === JSON.stringify(['장난감 폴더폰']), 'alias 동요 finds toy flip phone');
ok(JSON.stringify(names('폴더폰')) === JSON.stringify(['장난감 폴더폰']), 'alias 폴더폰');
ok(JSON.stringify(names('장난감폰')) === JSON.stringify(['장난감 폴더폰']), 'alias 장난감폰');
ok(JSON.stringify(names('장난감 폴더폰')) === JSON.stringify(['장난감 폴더폰']), 'toy flip phone by full name');
ok(JSON.stringify(names('폰')) === JSON.stringify(['놀이 전화','장난감 폴더폰']), '폰 finds kids phone alias and flip phone name');
ok(JSON.stringify(names('천')) === JSON.stringify(['재료 요리 추천','헬스 다이어리','천자문']), '천 matches 추천 descs and 천자문 name');
ok(JSON.stringify(names('천자문')) === JSON.stringify(['천자문']), '천자문 by name');
ok(JSON.stringify(names('한자')) === JSON.stringify(['천자문','사자성어']), '한자 finds 천자문 alias and 사자성어 한자성어 alias');
ok(JSON.stringify(names('반야')) === JSON.stringify(['반야심경']), '반야 finds 반야심경');
ok(JSON.stringify(names('심경')) === JSON.stringify(['반야심경']), 'alias 심경');
ok(JSON.stringify(names('불경')) === JSON.stringify(['반야심경']), 'alias 불경');
ok(JSON.stringify(names('사자성어')) === JSON.stringify(['사자성어']), '사자성어 by name');
ok(JSON.stringify(names('한자성어')) === JSON.stringify(['사자성어']), 'alias 한자성어');
ok(JSON.stringify(names('속담')) === JSON.stringify(['속담·격언']), '속담 finds 속담·격언');
ok(JSON.stringify(names('격언')) === JSON.stringify(['속담·격언']), '격언 finds 속담·격언');
ok(JSON.stringify(names('명언')) === JSON.stringify(['속담·격언','유명 영어 문장']), '명언 finds 속담·격언 alias and 영어명언 alias');
ok(JSON.stringify(names('링컨')) === JSON.stringify(['유명 영어 문장']), 'alias 링컨');
ok(JSON.stringify(names('연설문')) === JSON.stringify(['유명 영어 문장']), '연설문 finds 유명 영어 문장');
ok(JSON.stringify(names('물리')) === JSON.stringify(['물리 실습']), '물리 finds 물리 실습');
ok(JSON.stringify(names('화학')) === JSON.stringify(['화학 실습']), '화학 finds 화학 실습');
ok(JSON.stringify(names('생물')) === JSON.stringify(['생물 실습']), '생물 finds 생물 실습');
ok(JSON.stringify(names('지구과학')) === JSON.stringify(['지구과학 실습']), '지구과학 finds 지구과학 실습');
ok(JSON.stringify(names('과학실험')) === JSON.stringify(['물리 실습','화학 실습','생물 실습','지구과학 실습']), 'alias 과학실험 finds four labs');
ok(JSON.stringify(names('실습')) === JSON.stringify(['물리 실습','화학 실습','생물 실습','지구과학 실습']), '실습 finds four labs');
ok(JSON.stringify(names('수도')) === JSON.stringify(['세계 수도']), '수도 finds 세계 수도');
ok(JSON.stringify(names('나라수도')) === JSON.stringify(['세계 수도']), 'alias 나라수도');
ok(JSON.stringify(names('대시보드')) === JSON.stringify(['관리자 대시보드']), '대시보드 finds admin dashboard');
ok(JSON.stringify(names('dashboard')) === JSON.stringify(['관리자 대시보드']), 'alias dashboard');
ok(JSON.stringify(names('관리자')) === JSON.stringify(['관리자 대시보드']), '관리자 finds admin dashboard');
ok(JSON.stringify(names('공부·도구')) === JSON.stringify(['무한매수법·동파법 비교','발음 섀도잉','backend 산출물 차이','천자문','반야심경','사자성어','속담·격언','유명 영어 문장','물리 실습','화학 실습','생물 실습','지구과학 실습','세계 수도','관리자 대시보드']), '공부·도구 category search finds 14 study apps');
ok(JSON.stringify(names('헬스')) === JSON.stringify(['헬스 다이어리']), 'alias 헬스');
ok(JSON.stringify(names('운동')) === JSON.stringify(['헬스 다이어리']), 'alias 운동');
ok(JSON.stringify(names('놀이')) === JSON.stringify(['가나다 블록','롤플레이','광화문 조립대','하늘박물관','타로','놀이 전화','장난감 폴더폰','영유아 단어장']), '놀이 category search includes kids phone, toy flip phone and wordbook');
ok(JSON.stringify(names('단어장')) === JSON.stringify(['영유아 단어장']), '단어장 finds wordbook');
ok(JSON.stringify(names('영유아')) === JSON.stringify(['영유아 단어장']), 'alias 영유아');
ok(JSON.stringify(names('단어')) === JSON.stringify(['영유아 단어장']), 'alias 단어');
ok(JSON.stringify(names('wordbook')) === JSON.stringify(['영유아 단어장']), 'alias wordbook');
ok(JSON.stringify(names('kids')) === JSON.stringify(['영유아 단어장']), 'alias kids');
// 검색 시 카테고리별 히트 수 (제목 칸 dim 판정 근거)
for (const q of ['바둑', '학습', 'us', '게임', '없는앱이름']) {
  const perCat = CATEGORIES.map(c => appsInCategory(c.id).filter(a => matchesQuery(a, q)).length);
  ok(perCat.reduce((s, x) => s + x, 0) === filterApps(q).length, 'per-category hits sum for ' + q);
}
ok(appsInCategory('game').filter(a => matchesQuery(a, '학습')).length === 3, 'game hits for 학습');
ok(appsInCategory('life').filter(a => matchesQuery(a, '바둑')).length === 0, 'life title dimmed for 바둑');

// 미업로드 앱 타일 없음, href 중복 없음
const hrefs = APPS.map(a => a.href);
ok(!hrefs.some(h => h.includes('space3d')), 'no space3d tile');
ok(!hrefs.some(h => h.includes('table-tennis')), 'no table tennis tile');
ok(new Set(hrefs).size === 34, 'hrefs distinct');

// 뷰포트별: 하나의 벌집이 너비에 들어가고, 폰은 세로형, 터치·글자 크기 유지
// main 너비: 본문 패딩(420px 아래 20, 그 위 32), 최대 1120
function innerFor(viewport) {
  return Math.min(viewport, 1120) - (viewport <= 420 ? 20 : 32);
}
for (const w of [320, 360, 390, 420, 620, 740, 820, 1024, 1180, 1440]) {
  const inner = innerFor(w);
  const ln = layoutNameForInner(inner);
  const size = cellSizeForInner(inner, ln);
  const lay = layoutHive(ln, size.cell, size.gap);
  ok(lay.width <= inner, 'hive fits viewport ' + w + ' ' + ln + ' ' + lay.width + '<=' + inner);
  ok(lay.renderW >= 64, 'touch target >=64 viewport ' + w + ' (' + lay.renderW + ')');
  ok(lay.positions.length === 38, '38 cells viewport ' + w);
  ok(APPS.every(a => cellTextFit(a, size.cell).fits),
    'icon+name+desc fit unclipped viewport ' + w + ' cell ' + size.cell);
}
ok(layoutNameForInner(innerFor(390)) === 'tall', 'phone uses tall layout');
ok(layoutNameForInner(innerFor(820)) === 'wide', 'tablet uses wide layout');

const js = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(js.includes("localStorage.setItem('home-theme'"), 'theme choice persists');
ok(js.includes('box.hidden = noHits'), 'no-result hides hive so message shows at once');
ok(js.includes('window.innerWidth === lastWidth'), 'height-only resize does not rebuild');
ok(js.includes('const dimmed = searching && catHits[cat.id] === 0'), 'category title dims when no hits in category');
ok(!/\.empty\{[^}]*display/.test(css), 'empty hidden attribute works');
ok(css.includes('.hive[hidden]{display:none}'), 'hidden hive really hidden');
ok(!/gradient/.test(css + js + html), 'no gradients');
ok(!/scale\(1\.0|translateY\(-/.test(css), 'no hover lift');
ok(css.includes('clamp(11px'), 'name min 11px');
ok(css.includes('clamp(10px'), 'desc min 10px');
ok(css.includes('color-mix(in srgb,var(--accent) 30%'), 'search hit tint not clipped shadow');
ok(css.includes('html[data-theme="light"] .hex[data-cat="life"]{--accent:#3d7048;--accent-strong:#2a5234}'), 'light theme darker category accents');
// 카테고리 테두리색 대비: 배경과 칸 안쪽 색 양쪽에서 4:1 이상이어야 시인성이 산다
function lum(hex){const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
  .map(v=>v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4));
  return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];}
function contrast(a,b){const x=lum(a),y=lum(b);
  return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);}
const borderColors={};
for(const m of css.matchAll(/(html\[data-theme="light"\] )?\.hex\[data-cat="(\w+)"\]\{--accent:(#[0-9a-f]{6});--accent-strong:(#[0-9a-f]{6})\}/g))
  borderColors[(m[1]?'light':'dark')+':'+m[2]]={accent:m[3],strong:m[4]};
ok(Object.keys(borderColors).length===8,'border colors for 4 categories x 2 themes');
const themeSurfaces={dark:{bg:'#191a1c',cell:'#2a2c30'},light:{bg:'#f4f4f2',cell:'#ececea'}};
for(const [key,{accent,strong}] of Object.entries(borderColors)){
  const s=themeSurfaces[key.split(':')[0]];
  ok(contrast(accent,s.bg)>=4,'border vs bg '+key+' '+accent+' '+contrast(accent,s.bg).toFixed(2));
  ok(contrast(accent,s.cell)>=4,'border vs cell '+key+' '+accent+' '+contrast(accent,s.cell).toFixed(2));
  ok(contrast(strong,accent)>=1.4,'title border darker than fill '+key+' '+contrast(strong,accent).toFixed(2));
}
// 카테고리끼리 색상(hue)이 갈라져야 구분된다
function hue(hex){const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx===mn)return 0;
  const d=mx-mn;let h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;
  return ((h*60)+360)%360;}
for(const theme of ['dark','light']){
  const hues=CATEGORIES.map(c=>hue(borderColors[theme+':'+c.id].accent));
  for(let i=0;i<hues.length;i++)for(let j=i+1;j<hues.length;j++){
    const d=Math.min(Math.abs(hues[i]-hues[j]),360-Math.abs(hues[i]-hues[j]));
    ok(d>=35,'category hues distinct '+theme+' '+i+'/'+j+' '+d.toFixed(0)+'deg');
  }
}
ok(!css.includes('big-hex') && !css.includes('empty-cell'), 'no outline container, no empty filler cells');
ok(!/categories|cat-head/.test(html + css), 'no separate category sections');
ok(html.includes('id="hive"') && html.includes('id="theme"'), 'hive container and theme toggle');
// 제목 칸 개수 글자 대비: 투명도 없이 제목과 같은 색이라 4.5:1 이상
for(const [theme,accents,text] of [['dark',{game:'#7fb0cc',play:'#c9a86a',life:'#8fbc94',study:'#b49ac9'},'#191a1c'],
                                   ['light',{game:'#2f6d94',play:'#8a6a2f',life:'#3d7048',study:'#6d4f8f'},'#ffffff']])
  for(const [cat,bg] of Object.entries(accents))
    ok(contrast(text,bg)>=4.5,'cat title/count contrast '+theme+' '+cat+' '+contrast(text,bg).toFixed(2));
// 첫 화면 테마 번쩍임 방지: head 스크립트가 스타일시트보다 먼저 테마를 정한다
ok(html.indexOf("localStorage.getItem('home-theme')") < html.indexOf('styles.css'),
  'theme decided in head before stylesheet');
ok(html.includes('html[data-theme="light"]{background:#f4f4f2}'), 'inline bg matches theme');
// 검색 접근성: 흐려진 칸은 낭독기에서도 빠지고, 결과 개수를 알려 준다
ok(js.includes("el.setAttribute('aria-hidden', 'true')") && js.includes('el.inert = true'),
  'dimmed cells hidden from screen reader and inert');
ok(html.includes('id="status"') && html.includes('aria-live="polite"'), 'search result live region');
ok(html.includes('role="group"'), 'hive container has group role for its label');
ok(css.includes('env(safe-area-inset-left)') && css.includes('env(safe-area-inset-top)'),
  'safe-area padding for notch landscape/portrait');
const versions = [...html.matchAll(/\?v=([\w-]+)/g)].map(m => m[1]);
ok(versions.length === 2 && versions[0] === versions[1] && versions[0] === 'home-camp-20261231', 'asset versions: ' + versions.join(','));

console.log(n + ' audit tests passed');
