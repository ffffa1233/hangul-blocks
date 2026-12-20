import assert from 'node:assert';import {createRequire} from 'node:module';import fs from 'node:fs';
const req=createRequire(import.meta.url);const L=req('../logic.js');const P=req('../paint.js');
assert.equal(L.STAGES.length,20);
assert.equal(new Set(L.STAGES.map(s=>s.id)).size,20);
for(const s of L.STAGES){
  assert.equal(s.diffs.length,7,s.id);
  const seen=new Set();
  for(const d of s.diffs){
    assert(L.TYPES.includes(d.type),s.id+' '+d.type);
    assert(P.painters.includes(d.type),'painter for '+d.type);
    assert(d.x>=5&&d.x<=95&&d.y>=5&&d.y<=95,s.id+' coords');
    assert(d.r>=3&&d.r<=8,s.id+' radius');
    assert(d.label&&d.label.length>=3,s.id+' label');
    if(d.type==='clone'){assert(Number.isFinite(d.dx)&&Number.isFinite(d.dy),s.id+' clone source');
      assert(d.x+d.dx>=0&&d.x+d.dx<=100&&d.y+d.dy>=0&&d.y+d.dy<=100,s.id+' clone in bounds');}
    else assert(Array.isArray(d.colors)&&d.colors.length>=1&&d.colors.every(c=>/^#[0-9a-f]{6}$/i.test(c)),s.id+' palette');
    const key=d.x+','+d.y;assert(!seen.has(key),s.id+' duplicate spot');seen.add(key);
  }
  // toddler subset is the first three and they are the larger, clearer ones
  const kids=s.diffs.slice(0,3),rest=s.diffs.slice(3);
  assert(Math.min(...kids.map(d=>d.r))>=3.5,s.id+' kids size');
  assert(kids.every(d=>d.type!=='clone'),s.id+' kids no clone removal');
}
// no sticker icon types anywhere in shipped code
for(const f of ['app.js','logic.js','paint.js','index.html']){
  const src=fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
  assert(!/heart|butterfly|<svg|class=.diff./.test(src),f+' sticker leftover');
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
