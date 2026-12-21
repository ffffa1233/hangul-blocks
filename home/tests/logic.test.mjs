import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { APPS, ICONS, CATEGORIES, appsInCategory, CELL_ORDER, filledCellsForCount, hexSizeForInner, layoutCluster } = require('../app.js');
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
// 벌집 무리: 중심+둘레 6칸, 앱 수만큼 채우고 나머지는 대칭 빈 칸
ok(CELL_ORDER.length===7,'7 cells per category');
ok(filledCellsForCount(7).length===7,'game fills all 7');
ok(JSON.stringify(filledCellsForCount(5))===JSON.stringify(['tl','tr','c','bl','br']),'5 fills corners+center, empty l/r symmetric');
ok(JSON.stringify(filledCellsForCount(3))===JSON.stringify(['l','c','r']),'3 fills middle row, empty corners symmetric');
// 기하: 칸 중심이 육각 링을 이루고 이웃 칸끼리 변을 맞댄다
for(const inner of [280,320,360,420,480,540]){
  const size=hexSizeForInner(inner);
  ok(size.hex%2===0 && size.hex>=64,'even cell >=64 touch inner '+inner);
  ok(size.hex*3<=inner || size.hex===64,'cluster width 3 cells fits inner '+inner);
  for(const count of [7,5,3]){
    const lay=layoutCluster(count, size.hex, size.gap);
    ok(lay.positions.length===7,'always 7 cells count '+count);
    ok(lay.positions.filter(q=>q.filled).length===count,'filled = apps '+count);
    ok(lay.positions.filter(q=>q.filled).map(q=>q.index).join(',')===Array.from({length:count},(_,i)=>i).join(','),'app indices in reading order');
    ok(lay.width===size.hex*3,'cluster width = 3 cells');
    ok(Math.abs(lay.height-(lay.hexHeight+2*lay.pitchY))===0,'cluster height = H + 2*(3H/4)');
    ok(lay.positions.every(q=>q.x>=-0.5&&q.x+lay.renderW<=lay.width+0.5&&q.y>=-0.5&&q.y+lay.renderH<=lay.height+0.5),'cells in bounds');
    const c=lay.positions.find(q=>q.id==='c');
    for(const q of lay.positions){
      if(q.id==='c') continue;
      const d=Math.hypot(q.cx-c.cx, q.cy-c.cy);
      ok(Math.abs(d-size.hex)<=1.5,'ring cell center distance = cell width ('+q.id+', inner '+inner+')');
    }
    // 이웃 쌍 중심 거리도 칸 너비 = 변 공유 (틈은 gap만큼만)
    const byId=Object.fromEntries(lay.positions.map(q=>[q.id,q]));
    for(const [a,b] of [['tl','tr'],['tl','l'],['tl','c'],['l','c'],['c','r'],['c','bl'],['bl','br'],['tr','r']]){
      const d=Math.hypot(byId[a].cx-byId[b].cx, byId[a].cy-byId[b].cy);
      ok(Math.abs(d-size.hex)<=1.5,'adjacent '+a+'-'+b+' share an edge');
    }
    ok(lay.renderW===size.hex-size.gap,'uniform hairline gap between cells');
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
