import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { APPS, columnsForWidth, hexSizeForWidth, layoutHoneycomb, filterApps } = require('../app.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const names = q => filterApps(q).map(a => a.name);

// 검색: 빈 검색/공백만이면 전부, 부분 일치, 대소문자, 띄어쓰기·중점 차이, 결과 0개
ok(filterApps('').length === 18, 'empty search shows all');
ok(filterApps('   ').length === 18, 'spaces-only search shows all');
ok(JSON.stringify(names('바둑')) === JSON.stringify(['바둑 학습']), 'partial match');
ok(JSON.stringify(names('us')) === JSON.stringify(['발음 섀도잉']), 'lowercase us finds US desc');
ok(JSON.stringify(names('UK')) === JSON.stringify(['발음 섀도잉']), 'uppercase UK finds desc');
ok(JSON.stringify(names('ar')) === JSON.stringify(['홈배틀 AR','backend 산출물 차이']), 'lowercase ar finds AR name and autosar desc');
ok(JSON.stringify(names('바둑학습')) === JSON.stringify(['바둑 학습']), 'no-space query matches spaced name');
ok(JSON.stringify(names('무한매수법 동파법')) === JSON.stringify(['무한매수법·동파법 비교']), 'space query matches middle-dot name');
ok(JSON.stringify(names('홈배틀ar')) === JSON.stringify(['홈배틀 AR']), 'joined query matches');
ok(JSON.stringify(names('틀린그림')) === JSON.stringify(['틀린그림찾기']), 'spot difference search');
ok(filterApps('없는앱이름').length === 0, 'no result is empty list (empty message shows)');
// 검색해도 원래 순서 유지
ok(JSON.stringify(names('학습')) === JSON.stringify(['바둑 학습', '장기 학습', '체스 학습']), 'search keeps original order');

// 타일: 업로드된 앱만 가리키고 미업로드 앱(space3d-viewer, 탁구 점수판)과 옛 런처(apps)는 없음
const hrefs = APPS.map(a => a.href);
ok(!hrefs.some(h => h.includes('space3d')), 'no tile for unuploaded space3d-viewer');
ok(!hrefs.some(h => h.includes('table-tennis')), 'no tile for unuploaded table tennis scoreboard');
ok(!hrefs.some(h => h.includes('apps')), 'no tile for old apps launcher');
ok(new Set(hrefs).size === 18, 'tile hrefs distinct, no duplicate buttons');

// 너비별 정렬: 겹침 없이 들어가고 가로 스크롤 없음, 정수 픽셀 유지
for (const w of [320, 360, 390, 740, 820, 1024, 1180, 1440]) {
  const sz = hexSizeForWidth(w), lay = layoutHoneycomb(17, sz.cols, sz.hex, sz.gap);
  ok(lay.width <= w - 32, 'fits body width at ' + w + ' (' + lay.width + ' <= ' + (w - 32) + ')');
  ok(lay.positions.every(q => Number.isInteger(q.x) && Number.isInteger(q.y) && q.x >= 0 && q.x + sz.hex <= lay.width), 'integer in-bounds positions at ' + w);
  // 같은 행 타일은 서로 겹치지 않음 (행 사이는 육각형 맞물림이라 상자 겹침이 정상)
  const byRow = {};
  for (const q of lay.positions) (byRow[q.row] ||= []).push(q.x);
  ok(Object.values(byRow).every(xs => xs.every((x, i) => i === 0 || x - xs[i - 1] >= sz.hex)), 'no same-row overlap at ' + w);
}
// 열 수 기준: 740/1024에서 불필요하게 길게 늘어지지 않음
ok(columnsForWidth(740) === 4 && columnsForWidth(1024) === 5, '740 four cols, 1024 five cols');
const h740 = layoutHoneycomb(17, ...(() => { const s = hexSizeForWidth(740); return [s.cols, s.hex, s.gap]; })()).height;
const h1024 = layoutHoneycomb(17, ...(() => { const s = hexSizeForWidth(1024); return [s.cols, s.hex, s.gap]; })()).height;
ok(h740 <= 760, '740 height not stretched: ' + h740);
ok(h1024 <= 700, '1024 height not stretched: ' + h1024);
// 검색 결과 1개/0개 배치
ok(layoutHoneycomb(1, 3, 90, 8).width === 90, 'single result width');
ok(layoutHoneycomb(0, 3, 90, 8).height === 0 && layoutHoneycomb(0, 3, 90, 8).width === 0, 'zero results empty box');

// 깨진 localStorage로 빈 화면이 되지 않음: 저장소를 아예 쓰지 않음
const js = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
ok(!/localStorage|sessionStorage/.test(js), 'no web storage use');
// 결과 없음 문구는 hidden 속성이 실제로 먹어야 함 (.empty에 display 지정 없음)
const css = fs.readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
ok(!/\.empty\{[^}]*display/.test(css), 'empty message hidden attribute not overridden');
// 좁은 폰에서 타일 안쪽 여백·아이콘 축소 (글자가 육각형 위아래에 닿지 않게)
ok(css.includes('@media (max-width:420px)') && css.includes('.hex{padding:10% 8%;gap:3px}') && css.includes('.hex svg{width:30%}'), 'small phone tile padding/icon shrink');
// 다크모드 고정 + 본문 대비용 밝은 글자색 유지
ok(css.includes('color-scheme:dark') && css.includes('color:#eef4ff'), 'dark scheme with light text');
// 자산 버전 문자열: css/js 같은 버전으로 올림
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const versions = [...html.matchAll(/\?v=([\w-]+)/g)].map(m => m[1]);
ok(versions.length === 2 && versions[0] === versions[1] && versions[0] === 'home-backend20261221', 'asset versions bumped together: ' + versions.join(','));

console.log(n + ' audit tests passed');
