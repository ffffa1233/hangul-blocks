import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { APPS, CATEGORIES, appsInCategory, hexSizeForInner, layoutCluster, filterApps, matchesQuery } = require('../app.js');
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
// 검색 시 카테고리별 히트 수 (dim 판정 근거)
for (const q of ['바둑', '학습', 'us', '없는앱이름']) {
  const perCat = CATEGORIES.map(c => appsInCategory(c.id).filter(a => matchesQuery(a, q)).length);
  ok(perCat.reduce((s, x) => s + x, 0) === filterApps(q).length, 'per-category hits sum for ' + q);
}
ok(appsInCategory('game').filter(a => matchesQuery(a, '학습')).length === 3, 'game hits for 학습');
ok(appsInCategory('life').filter(a => matchesQuery(a, '바둑')).length === 0, 'life dimmed for 바둑');

// 미업로드 앱 타일 없음, href 중복 없음
const hrefs = APPS.map(a => a.href);
ok(!hrefs.some(h => h.includes('space3d')), 'no space3d tile');
ok(!hrefs.some(h => h.includes('table-tennis')), 'no table tennis tile');
ok(new Set(hrefs).size === 18, 'hrefs distinct');

// 폰/태블릿 폭에서 벌집 무리가 카테고리 너비에 들어가고 터치 크기 유지
// 카테고리 안쪽 너비: 폰 1열(본문 패딩 20 + 카테고리 패딩 8), 데스크톱 2열
function innerFor(viewport) {
  if (viewport <= 759) return viewport - 28;
  const col = (Math.min(viewport, 1120) - 18) / 2;
  return Math.floor(col - 8);
}
for (const w of [320, 360, 390, 420, 740, 820, 1024, 1180, 1440]) {
  const inner = innerFor(w);
  const size = hexSizeForInner(inner);
  for (const count of [7, 5, 3]) {
    const lay = layoutCluster(count, size.hex, size.gap);
    ok(lay.width <= inner, 'cluster fits at viewport ' + w + ' count ' + count);
    ok(lay.renderW >= 64, 'touch target >=64 at ' + w + ' (' + lay.renderW + ')');
    ok(lay.positions.filter(q => !q.filled).length === 7 - count, 'empty cells keep silhouette at ' + w);
  }
}
const js = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(js.includes("localStorage.setItem('home-theme'"), 'theme choice persists');
ok(js.includes('box.hidden = noHits'), 'no-result hides clusters so message shows at once');
ok(js.includes('window.innerWidth === lastWidth'), 'height-only resize does not rebuild');
ok(!/\.empty\{[^}]*display/.test(css), 'empty hidden attribute works');
ok(!/gradient/.test(css + js + html), 'no gradients');
ok(!/scale\(1\.0|translateY\(-/.test(css), 'no hover lift');
ok(css.includes('clamp(11px'), 'title min 11px');
ok(css.includes('.hex.empty-cell'), 'faint empty cells styled');
ok(css.includes('.categories[hidden]{display:none}'), 'hidden categories really hidden despite grid');
ok(css.includes('color-mix(in srgb,var(--accent) 30%'), 'search hit tint not clipped shadow');
ok(css.includes('html[data-theme="light"] .category[data-cat="life"]{--accent:#3d7048}'), 'light theme darker category accents');
ok(JSON.stringify(names('게임')) === JSON.stringify(['바둑 학습','스도쿠 대결','미로탈출','장기 학습','체스 학습','홈배틀 AR','틀린그림찾기']), 'category name search');
ok(!css.includes('big-hex'), 'no big hex outline container');
ok(css.includes('-webkit-line-clamp:2'), 'title max 2 lines');
ok(html.includes('id="categories"') && html.includes('id="theme"'), 'categories container and theme toggle');
const versions = [...html.matchAll(/\?v=([\w-]+)/g)].map(m => m[1]);
ok(versions.length === 2 && versions[0] === versions[1] && versions[0] === 'home-hexaudit20261221', 'asset versions: ' + versions.join(','));

console.log(n + ' audit tests passed');
