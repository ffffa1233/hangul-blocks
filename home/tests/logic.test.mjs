import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { APPS, ICONS, CATEGORIES, appsInCategory, appByName, LAYOUTS, LAYOUT_UNITS,
  layoutNameForInner, cellSizeForInner, neighborCoords, layoutHive,
  textWidthPx, fontSizes, cellGeometry, innerHexWidth, cellTextFit } = require('../app.js');
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};

const expected=['../','../roleplay.html','../gwanghwamun/web/app.html','../subscription-renewal-manager/','../baduk-learning/','../infinite-buying-dongpa-lab/','../aviation-museum/','../sudoku-duel/','../maze-escape/','../tarot/','../pronunciation-shadowing/','../janggi-learning/','../chess-learning/','../recipe-by-ingredients/','../ar-home-battle/','../seoul-parking/','../spot-difference/','../crazy-campers/','../backend-artifacts/','../kids-phone/','../health-diary/','../toy-flip-phone/','../kids-wordbook/','../cheonjamun/','../banyasimgyeong/','../sajaseongeo/','../sokdam/','../famous-english/','../physics-lab/','../chemistry-lab/','../biology-lab/','../earth-lab/','../capitals/','../admin-dashboard/'];
ok(APPS.length===34,'34 apps');
ok(JSON.stringify(APPS.map(a=>a.href))===JSON.stringify(expected),'links exact, each once');
ok(APPS.every(a=>a.name&&a.desc&&ICONS[a.icon]),'name desc icon');
ok(new Set(APPS.map(a=>a.icon)).size===34,'icons distinct');
ok(CATEGORIES.length===4,'4 categories');
ok(CATEGORIES.map(c=>appsInCategory(c.id).length).join(',')==='8,8,4,14','category counts game8 play8 life4 study14');
ok(APPS.every(a=>CATEGORIES.some(c=>c.id===a.cat)),'every app in a known category');
const game=appsInCategory('game').map(a=>a.name);
ok(['바둑 학습','장기 학습','체스 학습'].every(x=>game.includes(x)),'baduk janggi chess in game');

// 하나의 벌집: 앱 34칸 + 카테고리 제목 4칸 = 38칸, 빈 칸 없음
for(const layoutName of ['wide','tall']){
  const cells=LAYOUTS[layoutName];
  ok(cells.length===38,layoutName+' 38 cells');
  ok(cells.filter(c=>c.kind==='app').length===34,layoutName+' 34 app cells');
  ok(cells.filter(c=>c.kind==='cat').length===4,layoutName+' 4 category title cells');
  ok(JSON.stringify(cells.filter(c=>c.kind==='app').map(c=>c.name).sort())===
     JSON.stringify(APPS.map(a=>a.name).sort()),layoutName+' every app exactly once');
  ok(JSON.stringify(cells.filter(c=>c.kind==='cat').map(c=>c.cat).sort())===
     JSON.stringify(CATEGORIES.map(c=>c.id).sort()),layoutName+' every category title once');
  ok(cells.every(c=>c.kind!=='app'||appByName(c.name).cat===c.cat),layoutName+' cell cat matches app cat');
  ok(new Set(cells.map(c=>c.col+','+c.row)).size===38,layoutName+' no overlapping cells');
  // 전체가 한 덩어리: 이웃 칸만 따라가며 38칸 전부 닿는다
  const key=c=>c.col+','+c.row;
  const byKey=new Map(cells.map(c=>[key(c),c]));
  const reach=(subset)=>{
    const seen=new Set([key(subset[0])]); const stack=[subset[0]];
    while(stack.length){
      const cur=stack.pop();
      for(const [nc,nr] of neighborCoords(cur.col,cur.row)){
        const nb=byKey.get(nc+','+nr);
        if(nb&&subset.includes(nb)&&!seen.has(key(nb))){seen.add(key(nb));stack.push(nb);}
      }
    }
    return seen.size;
  };
  ok(reach(cells)===38,layoutName+' one connected honeycomb');
  // 카테고리끼리 모임: 제목 칸 포함 카테고리 칸들이 서로 붙어 한 덩어리
  for(const cat of CATEGORIES){
    const sub=cells.filter(c=>c.cat===cat.id);
    ok(sub.length===appsInCategory(cat.id).length+1,layoutName+' '+cat.id+' cells = apps + title');
    ok(reach(sub)===sub.length,layoutName+' '+cat.id+' grouped together');
    const title=sub.find(c=>c.kind==='cat');
    const titleNeighbors=neighborCoords(title.col,title.row)
      .filter(([nc,nr])=>{const nb=byKey.get(nc+','+nr);return nb&&nb.cat===cat.id;}).length;
    ok(titleNeighbors>=2,layoutName+' '+cat.id+' title among its apps ('+titleNeighbors+' neighbors)');
  }
  // 기하: 이웃 칸 중심 거리 = 칸 너비(변 공유), 전체 너비 = 단위*칸
  for(const inner of [300,370,620,788,1120]){
    const ln=layoutNameForInner(inner);
    const size=cellSizeForInner(inner,ln);
    const lay=layoutHive(ln,size.cell,size.gap);
    ok(lay.width<=inner||size.cell===72,'hive fits inner '+inner+' '+ln);
    ok(lay.renderW>=64,'touch target >=64 inner '+inner+' ('+lay.renderW+')');
    ok(Math.abs(lay.width-size.cell*LAYOUT_UNITS[ln])<=1,'hive width units '+ln);
    ok(lay.positions.every(q=>q.x>=-0.5&&q.x+lay.renderW<=lay.width+0.5&&q.y>=-0.5&&q.y+lay.renderH<=lay.height+0.5),
      'cells in bounds inner '+inner);
    const posByKey=new Map(lay.positions.map(q=>[q.col+','+q.row,q]));
    for(const q of lay.positions){
      for(const [nc,nr] of neighborCoords(q.col,q.row)){
        const nb=posByKey.get(nc+','+nr);
        if(!nb) continue;
        const d=Math.hypot(nb.cx-q.cx,nb.cy-q.cy);
        ok(Math.abs(d-size.cell)<=1.5,'adjacent cells share edge inner '+inner);
      }
    }
  }
}
ok(layoutNameForInner(619)==='tall'&&layoutNameForInner(620)==='wide','breakpoint tall/wide');
ok(cellSizeForInner(300,'tall').cell===84,'320px phone cell 84');
ok(cellSizeForInner(370,'tall').cell===104,'390px phone cell 104');
ok(cellSizeForInner(1120,'wide').cell===168,'desktop cell capped 168');

// 칸 꽉 차게, 안 잘리게: 폰 최소 칸(84, 320px 화면)부터 데스크톱까지 모든 짝수 칸에서
// 이름·설명 최대 2줄, 각 줄이 그 높이에서 테두리 안쪽 육각형이 허용하는 너비 안에 들어간다.
// 추정기는 실제 기하(요소 너비=칸-3, 글 상자 80%, 테두리 inset, 작은 화면 아이콘·간격 축소)를 쓴다.
for(let cell=84;cell<=168;cell+=2){
  const fs=fontSizes(cell);
  ok(fs.name>=11&&fs.desc>=10,'font floors cell '+cell);
  for(const app of APPS){
    const fit=cellTextFit(app,cell);
    ok(fit.fits,'text fits '+app.name+' cell '+cell+' name:'+fit.nameLines.join('/')+' desc:'+fit.descLines.join('/'));
    ok(fit.nameLines.length<=2&&fit.descLines.length<=2,'max 2 lines '+app.name+' cell '+cell);
  }
  for(const cat of CATEGORIES){
    // 제목 칸은 가운뎃점 뒤에서 접지 않고 한 줄로, 안쪽 육각형 너비 안에 들어간다
    ok(textWidthPx(cat.name,fs.catTitle)<=innerHexWidth(cell,0),
      'category title one line inside border '+cat.name+' cell '+cell);
  }
}
// 추정기 기하가 CSS와 같은지: 글 상자는 요소(칸-3)의 80%, 테두리 최소 3px,
// 작은 칸(96 이하)은 간격 2px·아이콘 20px 상한
ok(Math.abs(cellGeometry(84).boxW-64.8)<0.01,'text box is 80% of element width, not pitch');
ok(cellGeometry(84).border===3&&cellGeometry(168).border>3.6,'border inset min 3px, grows with cell');
ok(cellGeometry(84).gap===2&&cellGeometry(84).iconCap===20,'small cell tight gap/icon');
ok(cellGeometry(104).gap===4,'normal cell gap 4');
ok(innerHexWidth(84,0)===75,'inner hex width at cell 84 is 75, not 84');
// 긴 이름이 실제로 두 줄로 접히는지
ok(cellTextFit(appByName('무한매수법·동파법 비교'),84).nameLines.length===2,'long name wraps 2 lines at phone');
ok(cellTextFit(appByName('backend 산출물 차이'),84).descLines.length===2,'backend desc wraps 2 lines at phone');

const css=fs.readFileSync(new URL('../styles.css',import.meta.url),'utf8');
const js=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
ok(css.includes('clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)'),'regular hexagon clip');
ok(css.includes('-webkit-clip-path'),'safari clip-path prefix');
ok(!/gradient/.test(css+js),'no gradients anywhere');
ok(!/c1:|c2:/.test(js),'no per-tile gradient colors');
ok(css.includes('#191a1c')&&css.includes('#7fb0cc'),'monitor dark bg and steel accent');
ok(css.includes('backdrop-filter:blur(14px)'),'glass header');
ok(css.includes('html[data-theme="light"]'),'light theme');
ok(css.includes('.hex.cat-cell{background:var(--accent-strong);')&&css.includes('.hex.cat-cell::before{background:var(--accent)}'),'category title cell solid accent with darker border');
ok(css.includes('background:var(--accent);')&&css.includes('.hex::before{'),'app cell border is category accent via layered hex');
ok(css.includes('inset:max(3px,calc(var(--cell)*.022))'),'border at least 3px at phone size');
for(const cat of ['game','play','life','study']){
  ok(new RegExp('\\.hex\\[data-cat="'+cat+'"\\]\\{--accent:#[0-9a-f]{6};--accent-strong:#[0-9a-f]{6}\\}').test(css),'dark border colors '+cat);
  ok(new RegExp('html\\[data-theme="light"\\] \\.hex\\[data-cat="'+cat+'"\\]\\{--accent:#[0-9a-f]{6};--accent-strong:#[0-9a-f]{6}\\}').test(css),'light border colors '+cat);
}
// 포커스: clip-path가 drop-shadow를 잘라 버리므로 그림자 방식이면 안 되고,
// 테두리 링을 본문 글자색으로 바꾸고 굵게 해야 보인다
ok(!/filter\s*:[^;}]*drop-shadow/.test(css),'no drop-shadow focus (clipped by clip-path)');
ok(css.includes('a.hex:focus-visible{')&&css.includes('background:var(--text)'),'focus ring turns text color');
ok(css.includes('inset:calc(max(3px,calc(var(--cell)*.022)) + 2px)'),'focus ring 2px thicker');
ok(css.includes('@media (forced-colors:active)'),'forced-colors focus outline');
// 작은 화면 축소와 가운뎃점 줄바꿈 지점
ok(css.includes('@media (max-width:360px)')&&css.includes('.hex{gap:2px}')&&css.includes('.hex svg{width:20px}'),
  'small screen tightens icon and gap so desc stays inside border');
ok(js.includes("document.createElement('wbr')"),'wbr after middle dot (keep-all does not break there)');
ok(!css.includes('opacity:.85'),'cat count no opacity (contrast)');
ok(css.includes('.hex.dim{opacity:.2'),'search dimming fades border too');
ok(css.includes('.hex .desc'),'description inside hex');
ok(!/line-clamp|empty-cell|cat-head/.test(css),'no clamped text, no empty cells, no outside category heads');
ok(css.includes('a.hex:focus-visible'),'visible keyboard focus');
ok(!/[\u{1F300}-\u{1FAFF}]/u.test(css+js+html),'no emoji');
console.log(n+' tests passed');
