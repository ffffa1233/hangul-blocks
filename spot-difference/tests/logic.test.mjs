import assert from 'node:assert';import {createRequire} from 'node:module';import fs from 'node:fs';
const req=createRequire(import.meta.url);const L=req('../logic.js');const P=req('../paint.js');
assert.equal(L.STAGES.length,20);
assert.equal(new Set(L.STAGES.map(s=>s.id)).size,20);
for(const s of L.STAGES){
  assert.equal(s.diffs.length,7,s.id);
  const seen=new Set();
  for(const d of s.diffs){
    assert(L.OPS.includes(d.op),s.id+' '+d.op);
    assert(P.ops.includes(d.op),'renderer op '+d.op);
    assert(d.x>=5&&d.x<=95&&d.y>=5&&d.y<=95,s.id+' coords');
    assert(d.w>=5&&d.w<=14&&d.h>=5&&d.h<=15,s.id+' patch size');
    assert(d.r>=3.5&&d.r<=8,s.id+' radius');
    assert(d.label&&d.label.length>=3,s.id+' label');
    if(d.op==='hue')assert(Math.abs(d.hue)>=16&&Math.abs(d.hue)<=28,s.id+' perceptible hue degrees');
    else{
      assert(Number.isFinite(d.sx)&&Number.isFinite(d.sy),s.id+' clone source');
      assert(d.sx-d.w/2>=-2&&d.sx+d.w/2<=102&&d.sy-d.h/2>=-2&&d.sy+d.h/2<=102,s.id+' source in bounds');
      assert(Math.hypot(d.sx-d.x,d.sy-d.y)>6,s.id+' source differs from dest: '+d.label);
    }
    const key=d.x+','+d.y;assert(!seen.has(key),s.id+' duplicate spot');seen.add(key);
  }
  // every stage mixes cloned elements with removals/colour changes
  assert(s.diffs.filter(d=>d.op==='clone').length>=2,s.id+' cloned elements');
  assert(s.diffs.some(d=>d.op!=='clone'),s.id+' removal or hue');
}
// no sticker icon types anywhere in shipped code
for(const f of ['app.js','logic.js','paint.js','index.html']){
  const src=fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
  assert(!/heart|butterfly|<svg|class=.diff.|painters|softDisc|dabs/.test(src),f+' drawn-shape leftover');
}
assert.equal(L.diffCount('kids',20),3);assert.equal(L.diffCount('adult',1),5);
assert.equal(L.diffCount('adult',8),6);assert.equal(L.diffCount('adult',20),7);
assert(L.hit({x:50,y:50},55,50,7));assert(!L.hit({x:50,y:50},60,50,7));
const d0=L.STAGES[0].diffs[0];
assert.equal(L.nearest(L.STAGES[0].diffs,d0.x,d0.y,7,new Set()),0);
assert.equal(L.nearest(L.STAGES[0].diffs,d0.x,d0.y,7,new Set([0])),-1);
console.log('ok');
// audit 2026-12-20: guards for defects found after the painterly-difference release
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../styles.css',import.meta.url),'utf8');
assert(app.includes('이미 찾은 곳이에요'),'tapping a found spot must not cost a life');
assert(app.includes('loaded.delete(file)'),'failed painting load must be retryable');
assert(app.includes('my!==gen'),'stale async start must not hijack the screen');
assert(app.includes("classList.toggle('selected'"),'chosen mode is visibly selected');
assert(!app.includes("renderHome();start(1)"),'mode button selects, stage grid starts');
assert(css.includes('var(--ar'),'board width follows painting aspect ratio');
assert(!/\.board\{height:|max-height:38vh/.test(css),'no fixed board height distorting paintings');
console.log('audit ok');

// perceptible edition guards: irregular mask, colour match, texture
// overlay, plus the strength constants the perceptibility audit measured
const paint=fs.readFileSync(new URL('../paint.js',import.meta.url),'utf8');
for(const needle of ['noiseGrid','dStat','dstBlur','cap=','scale*1.35',
  "cap=d.op==='hue'?0.82:(d.op==='remove'?0.98:0.97)",
  'saturate(1.12) brightness(1.05)','smoothstep(0.08,0.35,sat)',
  '0.05+0.95*key','domHue','smoothstep(6,30,dist)'])
  assert(paint.includes(needle),'paint '+needle);
assert(app.includes("mode==='kids'?1.25:1"),'kids diffs larger');
assert(!/벽에 바구니 하나 더|왼쪽 의자 사라짐|무대 바닥에 꽃/.test(fs.readFileSync(new URL('../logic.js',import.meta.url),'utf8')),'worst flat-area diffs replaced');
console.log('perceptible ok');

// polish edition guards (2026-12-21): flat-background colour blobs read as
// stains (gold ground, sky, wall, vase, field...), so those spots clone or
// remove a real element instead; hue diffs remain only on defined elements.
assert(!/왼쪽 배경 색|노을 색|카페 벽 색|벽 그림 색|앞 들판 색|꽃병 색|황금 옷 무늬 색|무용수 치마 색|오른쪽 남자 옷 색|배경 나뭇잎 색|흰 옷깃 색|침대 이불 색/.test(fs.readFileSync(new URL('../logic.js',import.meta.url),'utf8')),'flat-area hue stain diffs replaced');
assert(L.STAGES.reduce((n,s)=>n+s.diffs.filter(d=>d.op==='hue').length,0)<=20,'hue diffs only on elements');
console.log('polish ok');

// overlap edition guards: differences that appear together must not share
// a spot. Checked for every pair in a stage (not only the sliced adult/kids
// sets) so a later count change cannot reintroduce a stacked pair.
for(const s of L.STAGES){
  for(let i=0;i<s.diffs.length;i++)for(let j=i+1;j<s.diffs.length;j++){
    const a=s.diffs[i],b=s.diffs[j];
    const dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y);
    assert(Math.hypot(dx,dy)>=12,
      s.id+' diffs too close: '+a.label+' / '+b.label+' dist '+Math.hypot(dx,dy).toFixed(1));
    // rendered patches are 1.35x the data size (adult) and a further
    // 1.25x in kids mode; rects must not overlap at rendered size
    const f=j<3?1.35*1.25:1.35;
    assert(!(dx<(a.w+b.w)/2*f&&dy<(a.h+b.h)/2*f),
      s.id+' rendered patches overlap: '+a.label+' / '+b.label);
  }
}
// clone/remove sources are read from the original painting, never from the
// already-modified canvas, so a source sitting on another difference's spot
// cannot copy already-changed pixels.
assert(paint.includes('p.drawImage(img,sx,sy,sw,sh,0,0,dw,dh)'),
  'clone source must come from the original image');
console.log('overlap ok');

// perceptibility audit data: every difference measured (Python replica of
// paint.js, mean abs RGB diff inside the patch rect) above the threshold
// where a side-by-side change is clearly visible. The constants asserted
// above are the ones this audit ran with; changing them requires re-audit.
const perc=JSON.parse(fs.readFileSync(new URL('./perceptibility.json',import.meta.url),'utf8'));
assert(perc.modes.adult.n===140&&perc.modes.kids.n===60,'audit covers all diffs');
assert(perc.modes.adult.madMin>=perc.thresholds.adultMad,'adult weakest diff visible: '+perc.modes.adult.madMin);
assert(perc.modes.kids.madMin>=perc.thresholds.kidsMad,'kids weakest diff visible: '+perc.modes.kids.madMin);
assert(perc.modes.adult.coreMin>=perc.thresholds.coreMad,'adult core visible');
assert(perc.modes.kids.coreMin>=perc.thresholds.coreMad,'kids core visible');
console.log('perceptibility ok',perc.modes.adult.madMin,perc.modes.adult.madMedian,
  perc.modes.kids.madMin,perc.modes.kids.madMedian);

// kids character scenes (2026-12-22): 20 cute activity illustrations,
// 3 differences each (add/remove/recolor of a real scene element)
const K=req('../kids.js');
assert.equal(K.STAGES.length,20,'kids stages');
assert.equal(new Set(K.STAGES.map(s=>s.id)).size,20,'kids ids unique');
for(const s of K.STAGES){
  assert.equal(s.diffs.length,3,s.id+' kids diffs');
  assert.deepEqual(s.diffs.map(d=>d.op).sort(),['add','recolor','remove'],s.id+' diff mix');
  assert(s.els.filter(e=>e.kind==='char').length>=3,s.id+' characters');
  const ids=new Set(s.els.map(e=>e.id));assert.equal(ids.size,s.els.length,s.id+' el ids');
  const centers=s.diffs.map(d=>K.diffCenter(s,d));
  for(const c of centers)assert(c.x>=4&&c.x<=96&&c.y>=4&&c.y<=97,s.id+' center in scene '+c.label);
  for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)
    assert(Math.hypot(centers[i].x-centers[j].x,centers[i].y-centers[j].y)>=14,s.id+' diffs apart');
  for(const d of s.diffs)if(d.op!=='add')assert(ids.has(d.target),s.id+' target exists '+d.label);
  const a=K.render(s,false),b=K.render(s,true);
  assert(a.startsWith('<svg')&&b.startsWith('<svg')&&a!==b,s.id+' renders differ');
  assert(!/NaN|undefined/.test(a+b),s.id+' no broken coords');
}
const kperc=JSON.parse(fs.readFileSync(new URL('./kids-perceptibility.json',import.meta.url),'utf8'));
assert(kperc.n===60&&kperc.visibilityMin>=kperc.thresholdVisibility,'kids hardest diff still findable: '+kperc.visibilityMin);
assert(kperc.visibilityMin>=perc.modes.adult.madMin,'kids hardest not below adult floor');
const idx=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
assert(idx.includes('kids.js?v=spotkidsdiff20261222'),'kids script + version');
assert(app.includes('SpotKids.render'),'kids boards use character scenes');
assert(app.includes("mode!=='kids'"),'kids mode skips painting load');
console.log('kids ok',kperc.visibilityMin,kperc.visibilityMedian);

// kids difficulty progression (2026-12-22): five bands of four stages,
// parameters and measured visibility both strictly graded
assert.equal(K.BANDS.length,5,'difficulty bands');
for(let i=1;i<5;i++){
  assert(K.BANDS[i].scale<K.BANDS[i-1].scale,'band scale shrinks '+i);
  assert(K.BANDS[i].mix<K.BANDS[i-1].mix,'band colour mix shrinks '+i);
  assert(K.BANDS[i].camo>K.BANDS[i-1].camo,'band camouflage grows '+i);
  assert(K.BANDS[i].stars===K.BANDS[i-1].stars+1,'band stars '+i);
}
assert.equal(K.difficulty(0).label,'아주 쉬움');assert.equal(K.difficulty(19).label,'가장 어려움');
// estimator in kids.js reproduces the recorded audit file
const rows=[];K.STAGES.forEach((s,i)=>K.visibility(i).forEach(v=>rows.push({stage:s.id,stageNo:i+1,...v})));
assert.equal(rows.length,60);
for(const r of rows){
  const rec=kperc.rows.find(x=>x.stage===r.stage&&x.op===r.op);
  assert(rec&&Math.abs(rec.visibility-r.visibility)<0.011,'audit row '+r.stage+' '+r.op);
}
assert.equal(kperc.bands.length,5);
for(let i=1;i<5;i++)
  assert(kperc.bands[i].median<kperc.bands[i-1].median,
    'band median visibility decreases: '+kperc.bands[i-1].label+' '+kperc.bands[i-1].median+' -> '+kperc.bands[i].label+' '+kperc.bands[i].median);
assert(kperc.bands[4].min>=3,'hardest band floor '+kperc.bands[4].min);
assert(app.includes('levelLabel')&&app.includes('SpotKids.difficulty'),'stage select shows difficulty');
console.log('kids difficulty ok',kperc.bands.map(b=>b.median).join(' > '));
