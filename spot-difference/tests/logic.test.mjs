import assert from 'node:assert';import {createRequire} from 'node:module';const L=createRequire(import.meta.url)('../logic.js');
assert.equal(L.STAGES.length,20);
assert.equal(new Set(L.STAGES.map(s=>s.id)).size,20);
for(const s of L.STAGES){assert.equal(s.diffs.length,7,s.id);for(const d of s.diffs){assert(d.x>0&&d.x<100&&d.y>0&&d.y<100)}}
assert.equal(L.diffCount('kids',20),3);assert.equal(L.diffCount('adult',1),5);assert.equal(L.diffCount('adult',8),6);assert.equal(L.diffCount('adult',20),7);
assert(L.hit({x:50,y:50},55,50,7));assert(!L.hit({x:50,y:50},60,50,7));
assert.equal(L.nearest(L.STAGES[0].diffs,82,18,7,new Set()),0);
assert.equal(L.nearest(L.STAGES[0].diffs,82,18,7,new Set([0])),-1);
console.log('ok');
