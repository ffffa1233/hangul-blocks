import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { APPS, ICONS, CATEGORIES, appsInCategory, rowsForCount, hexSizeForInner, layoutCluster } = require('../app.js');
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};

const expected=['../','../roleplay.html','../gwanghwamun/web/app.html','../subscription-renewal-manager/','../baduk-learning/','../infinite-buying-dongpa-lab/','../aviation-museum/','../sudoku-duel/','../maze-escape/','../tarot/','../pronunciation-shadowing/','../janggi-learning/','../chess-learning/','../recipe-by-ingredients/','../ar-home-battle/','../seoul-parking/','../spot-difference/','../backend-artifacts/'];
ok(APPS.length===18,'18 apps');
ok(JSON.stringify(APPS.map(a=>a.href))===JSON.stringify(expected),'links exact, each once');
ok(APPS.every(a=>a.name&&a.desc&&ICONS[a.icon]),'name desc icon');
ok(new Set(APPS.map(a=>a.icon)).size===18,'icons distinct');
// 카테고리: 4개, 합계 18, 모든 앱 정확히 한 카테고리
ok(CATEGORIES.length===4,'4 categories');
ok(CATEGORIES.map(c=>appsInCategory(c.id).length).join(',')==='7,5,3,3','category counts game7 play5 life3 study3');
ok(CATEGORIES.reduce((s,c)=>s+appsInCategory(c.id).length,0)===18,'category total 18');
ok(APPS.every(a=>CATEGORIES.some(c=>c.id===a.cat)),'every app in a known category');
const game=appsInCategory('game').map(a=>a.name);
ok(['바둑 학습','장기 학습','체스 학습'].every(x=>game.includes(x)),'baduk janggi chess in game');
// 무리 행 구성
ok(rowsForCount(7).join(',')==='2,3,2','7 cluster rows');
ok(rowsForCount(5).join(',')==='2,3','5 cluster rows');
ok(rowsForCount(3).join(',')==='2,1','3 cluster rows');
// 배치: 정수 픽셀, 행 중앙 정렬, 겹침 없음
for(const inner of [240,280,320,400,480]){
  for(const count of [7,5,3]){
    const rows=rowsForCount(count);
    const size=hexSizeForInner(inner, Math.max(...rows));
    const lay=layoutCluster(count, size.hex, size.gap);
    ok(size.hex%2===0 && size.hex>=64,'even hex >=64 touch target inner '+inner);
    ok(lay.width<=inner,'cluster fits inner '+inner+' count '+count);
    ok(lay.positions.length===count,'positions count');
    ok(lay.positions.every(q=>Number.isInteger(q.x)&&Number.isInteger(q.y)&&q.x>=0&&q.x+size.hex<=lay.width),'integer in-bounds');
    const byRow={};
    for(const q of lay.positions)(byRow[q.row]||=[]).push(q.x);
    ok(Object.values(byRow).every(xs=>xs.every((x,i)=>i===0||x-xs[i-1]>=size.hex)),'no same-row overlap');
  }
}
const css=fs.readFileSync(new URL('../styles.css',import.meta.url),'utf8');
const js=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
ok(css.includes('clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)'),'regular hexagon clip');
ok(css.includes('-webkit-clip-path'),'safari clip-path prefix');
ok(!/gradient/.test(css+js),'no gradients anywhere');
ok(!/c1:|c2:/.test(js),'no per-tile gradient colors');
ok(css.includes('#191a1c')&&css.includes('#7fb0cc'),'monitor dark bg and steel accent');
ok(css.includes('backdrop-filter:blur(14px)'),'glass header');
ok(css.includes('html[data-theme="light"]'),'light theme');
ok(css.includes('.hex:focus-visible'),'visible keyboard focus');
ok(!/[\u{1F300}-\u{1FAFF}]/u.test(css+js+fs.readFileSync(new URL('../index.html',import.meta.url),'utf8')),'no emoji');
console.log(n+' tests passed');
