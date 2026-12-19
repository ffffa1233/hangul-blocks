import assert from 'node:assert';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const L=require('../logic.js');const {STATIC_LOTS,STATIC_SOURCE}=require('../lots.js');
const {LIBRARY_LOTS,FALLBACK_POS}=require('../libraries.js');const {DEMO_ROWS}=require('../demo.js');
let n=0;const t=(name,fn)=>{fn();n++;console.log('ok',name);};
t('static lots count and coords',()=>{
  assert.ok(STATIC_LOTS.length>=700,STATIC_LOTS.length);
  assert.match(STATIC_SOURCE,/2026-12-14/);
  const st=STATIC_LOTS.map(L.staticLot);
  assert.ok(st.every(p=>p.lat&&p.lot&&p.remaining===null&&p.realtime===false));
  assert.ok(st.some(p=>p.gu==='영등포구'));
  const keys=new Set(st.map(p=>p.cd));assert.equal(keys.size,st.length);
});
t('static default near yangpyeong',()=>{
  const base=L.mergeRealtime(STATIC_LOTS.map(L.staticLot),LIBRARY_LOTS.map(L.libraryLot),[]);
  assert.equal(base.length,STATIC_LOTS.length+LIBRARY_LOTS.length);
  const near=L.filterSort([...base],{sort:'near',pos:FALLBACK_POS});
  assert.ok(near[0].dist<1.5,near[0].name+' '+near[0].dist);
  assert.ok(near[0].dist<=near[1].dist);
});
t('realtime merges onto static by name',()=>{
  const m=L.mergeRealtime(STATIC_LOTS.map(L.staticLot),LIBRARY_LOTS.map(L.libraryLot),DEMO_ROWS.map(L.normalizeRow));
  const rt=m.filter(p=>p.realtime);
  assert.equal(rt.length,5);
  assert.ok(rt.every(p=>p.remaining!=null&&p.cd.startsWith('static:')));
  assert.equal(m.length,STATIC_LOTS.length+LIBRARY_LOTS.length); // 중복 추가 없음
});
t('unmatched realtime added, library dedupe',()=>{
  const fake=L.normalizeRow({PKLT_CD:'x1',PKLT_NM:'없는주차장 공영주차장(시)',ADDR:'강남구 어딘가 1',TPKCT:10,NOW_PRK_VHCL_CNT:3});
  const m=L.mergeRealtime(STATIC_LOTS.map(L.staticLot),LIBRARY_LOTS.map(L.libraryLot),[fake]);
  assert.equal(m.length,STATIC_LOTS.length+LIBRARY_LOTS.length+1);
  assert.ok(m.some(p=>p.name.includes('없는주차장')&&p.remaining===7));
});
console.log(n+' static tests passed');
