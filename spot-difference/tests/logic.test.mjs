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
    assert(d.w>=5&&d.w<=14&&d.h>=5&&d.h<=15,s.id+' small patch size');
    assert(d.r>=3.5&&d.r<=8,s.id+' radius');
    assert(d.label&&d.label.length>=3,s.id+' label');
    if(d.op==='hue')assert(Math.abs(d.hue)>=8&&Math.abs(d.hue)<=14,s.id+' very subtle hue');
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

// subtle edition guards: irregular mask, colour match, texture overlay, kids scale
const paint=fs.readFileSync(new URL('../paint.js',import.meta.url),'utf8');
for(const needle of ['noiseGrid','dStat','dstBlur','cap='])assert(paint.includes(needle),'paint '+needle);
assert(app.includes("mode==='kids'?1.5:1"),'kids diffs larger');
assert(!/벽에 바구니 하나 더|왼쪽 의자 사라짐|무대 바닥에 꽃/.test(fs.readFileSync(new URL('../logic.js',import.meta.url),'utf8')),'worst flat-area diffs replaced');
console.log('subtle ok');

// overlap edition guards: differences that appear together must not share
// a spot. Checked for every pair in a stage (not only the sliced adult/kids
// sets) so a later count change cannot reintroduce a stacked pair.
for(const s of L.STAGES){
  for(let i=0;i<s.diffs.length;i++)for(let j=i+1;j<s.diffs.length;j++){
    const a=s.diffs[i],b=s.diffs[j];
    const dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y);
    assert(Math.hypot(dx,dy)>=12,
      s.id+' diffs too close: '+a.label+' / '+b.label+' dist '+Math.hypot(dx,dy).toFixed(1));
    assert(!(dx<(a.w+b.w)/2&&dy<(a.h+b.h)/2),
      s.id+' patches overlap: '+a.label+' / '+b.label);
    if(j<3)assert(!(dx<(a.w+b.w)/2*1.5&&dy<(a.h+b.h)/2*1.5),
      s.id+' kids 1.5x patches overlap: '+a.label+' / '+b.label);
  }
}
// clone/remove sources are read from the original painting, never from the
// already-modified canvas, so a source sitting on another difference's spot
// cannot copy already-changed pixels.
assert(paint.includes('p.drawImage(img,sx,sy,sw,sh,0,0,dw,dh)'),
  'clone source must come from the original image');
console.log('overlap ok');
