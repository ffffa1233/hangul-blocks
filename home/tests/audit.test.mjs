import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { APPS, CATEGORIES, appsInCategory, layoutNameForInner, cellSizeForInner,
  layoutHive, cellTextFit, filterApps, matchesQuery } = require('../app.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const names = q => filterApps(q).map(a => a.name);

// 검색: 빈 검색, 부분 일치, 대소문자, 띄어쓰기·중점 차이, 결과 0개 (기존 동작 유지)
ok(filterApps('').length === 18, 'empty search shows all');
ok(filterApps('   ').length === 18, 'spaces-only search shows all');
ok(JSON.stringify(names('바둑')) === JSON.stringify(['바둑 학습']), 'partial match');
ok(JSON.stringify(names('us')) === JSON.stringify(['발음 섀도잉']), 'lowercase us finds US desc');
ok(JSON.stringify(names('UK')) === JSON.stringify(['발음 섀도잉']), 'uppercase UK finds desc');
ok(JSON.stringify(names('ar')) === JSON.stringify(['홈배틀 AR','backend 산출물 차이']), 'lowercase ar');
ok(JSON.stringify(names('바둑학습')) === JSON.stringify(['바둑 학습']), 'no-space query');
ok(JSON.stringify(names('무한매수법 동파법')) === JSON.stringify(['무한매수법·동파법 비교']), 'space query matches middle-dot name');
ok(JSON.stringify(names('홈배틀ar')) === JSON.stringify(['홈배틀 AR']), 'joined query');
ok(JSON.stringify(names('틀린그림')) === JSON.stringify(['틀린그림찾기']), 'spot difference');
ok(filterApps('없는앱이름').length === 0, 'no result empty');
ok(JSON.stringify(names('학습')) === JSON.stringify(['바둑 학습', '장기 학습', '체스 학습']), 'search keeps order');
ok(JSON.stringify(names('게임')) === JSON.stringify(['바둑 학습','스도쿠 대결','미로탈출','장기 학습','체스 학습','홈배틀 AR','틀린그림찾기']), 'category name search');
ok(JSON.stringify(names('생활')) === JSON.stringify(['구독 갱신일 관리','재료 요리 추천','서울 공영주차장']), 'life category search');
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
ok(new Set(hrefs).size === 18, 'hrefs distinct');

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
  ok(lay.positions.length === 22, '22 cells viewport ' + w);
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
ok(js.includes("catHits[cat.id] === 0 ? ' dim'"), 'category title dims when no hits in category');
ok(!/\.empty\{[^}]*display/.test(css), 'empty hidden attribute works');
ok(css.includes('.hive[hidden]{display:none}'), 'hidden hive really hidden');
ok(!/gradient/.test(css + js + html), 'no gradients');
ok(!/scale\(1\.0|translateY\(-/.test(css), 'no hover lift');
ok(css.includes('clamp(11px'), 'name min 11px');
ok(css.includes('clamp(10px'), 'desc min 10px');
ok(css.includes('color-mix(in srgb,var(--accent) 30%'), 'search hit tint not clipped shadow');
ok(css.includes('html[data-theme="light"] .hex[data-cat="life"]{--accent:#3d7048}'), 'light theme darker category accents');
ok(!css.includes('big-hex') && !css.includes('empty-cell'), 'no outline container, no empty filler cells');
ok(!/categories|cat-head/.test(html + css), 'no separate category sections');
ok(html.includes('id="hive"') && html.includes('id="theme"'), 'hive container and theme toggle');
const versions = [...html.matchAll(/\?v=([\w-]+)/g)].map(m => m[1]);
ok(versions.length === 2 && versions[0] === versions[1] && versions[0] === 'home-onehive20261222', 'asset versions: ' + versions.join(','));

console.log(n + ' audit tests passed');
