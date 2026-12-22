import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../logic.js');
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};

ok(Object.keys(L.FABRICS).join(',')==='lace,satin,nylon,denim','four fabrics');
ok(L.FABRICS.lace.tear < L.FABRICS.satin.tear &&
   L.FABRICS.satin.tear < L.FABRICS.denim.tear &&
   L.FABRICS.denim.tear < L.FABRICS.nylon.tear,'tear order lace<satin<denim<nylon');
ok(L.FABRICS.lace.alpha < 1,'lace translucent');
ok(L.FABRICS.denim.weight > L.FABRICS.lace.weight,'denim heavier than lace');

// 안정성: 600 스텝, 바람 포함, NaN 없음, 찢어지지 않음
for(const fab of Object.keys(L.FABRICS)){
  const s=L.createCloth({fabric:fab,floorY:600});
  for(let i=0;i<600;i++) L.step(s,{wind:25});
  ok(s.points.every(p=>isFinite(p.x)&&isFinite(p.y)),fab+' no NaN after 600 steps');
  ok(s.torn===0,fab+' wind alone does not tear');
  ok(Math.max(...s.points.map(p=>p.y))<=600,fab+' floor respected');
}
// 중력으로 처지되 핀은 고정
{
  const s=L.createCloth({floorY:2000});
  const topY=s.points[0].y;
  for(let i=0;i<300;i++) L.step(s,{});
  ok(s.points[0].y===topY,'pinned point fixed');
  ok(s.points[19*28+14].y>400,'cloth sags under gravity');
}
// 세게 당기면 찢어지고, 레이스가 나일론보다 훨씬 잘 찢어진다
function pullTorn(fab){
  const s=L.createCloth({fabric:fab,floorY:3000});
  const idx=19*28+14;
  for(let i=0;i<240;i++){const t=i/240;
    L.step(s,{drag:{index:idx,x:280+400*t,y:400+500*t}});}
  return s.torn;
}
const laceTorn=pullTorn('lace'), nylonTorn=pullTorn('nylon');
ok(laceTorn>10,'strong pull tears lace ('+laceTorn+')');
ok(laceTorn>nylonTorn*3,'lace tears far easier than nylon ('+laceTorn+' vs '+nylonTorn+')');
// 자르기
{
  const s=L.createCloth({});
  const cut=L.cutSegment(s,280,-10,280,410,6);
  ok(cut>=15,'cut breaks constraints along line ('+cut+')');
  ok(s.torn===cut,'torn count matches cut');
  ok(L.aliveCount(s)===s.constraints.length-cut,'alive count consistent');
}
// 핀 방식
{
  const s=L.createCloth({});
  ok(s.points.filter(p=>p.pinned).length===28,'pin all = top row');
  ok(L.setPinMode(s,'ends')&&s.points.filter(p=>p.pinned).length===2,'pin ends = 2 corners');
  ok(L.setPinMode(s,'none')&&s.points.filter(p=>p.pinned).length===0,'pin none');
  ok(!L.setPinMode(s,'bogus'),'bad pin mode rejected');
  for(let i=0;i<600;i++) L.step(s,{floorY:undefined});
  ok(s.points.every(p=>isFinite(p.x+p.y)),'unpinned cloth stable');
}
ok(!L.setFabric(L.createCloth({}),'silk'),'bad fabric rejected');
// 잡기
{
  const s=L.createCloth({});
  const i=L.grabNearest(s,s.points[100].x,s.points[100].y,30);
  ok(i===100,'grab nearest point');
  ok(L.grabNearest(s,-500,-500,30)===-1,'grab far away = none');
  ok(L.grabNearest(s,s.points[0].x,s.points[0].y,5)===-1,'pinned point not grabbable');
}
// 돌풍이 천을 움직인다
{
  const a=L.createCloth({floorY:2000}), b=L.createCloth({floorY:2000});
  b.gust=1;
  for(let i=0;i<120;i++){L.step(a,{});L.step(b,{});}
  const dx=Math.abs(a.points[19*28+14].x-b.points[19*28+14].x);
  ok(dx>3,'gust displaces cloth ('+dx.toFixed(1)+'px)');
}
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
ok(html.includes('clothsim20261222'),'asset version');
ok((html.match(/\?v=clothsim20261222/g)||[]).length===3,'version on css+logic+app');
for(const w of ['레이스','새틴','나일론','데님','당기기','자르기','바람','중력','돌풍','새 천'])
  ok(html.includes(w),'control label '+w);
ok(app.includes('touch-action')||fs.readFileSync(new URL('../styles.css',import.meta.url),'utf8').includes('touch-action:none'),'no scroll while dragging');
ok(app.includes('Math.min(2'),'dpr cap');
ok(!/https?:\/\//.test(html+app),'no external resources');
console.log(n+' tests passed (lace torn '+laceTorn+', nylon torn '+nylonTorn+')');
