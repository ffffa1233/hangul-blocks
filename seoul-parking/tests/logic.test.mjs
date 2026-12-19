import assert from 'node:assert';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const L=require('../logic.js');const {DEMO_ROWS}=require('../demo.js');
let n=0;const t=(name,fn)=>{fn();n++;console.log('ok',name);};
t('demo 5 rows normalize remaining',()=>{assert.equal(DEMO_ROWS.length,5);
  const p=L.normalizeRow(DEMO_ROWS[0]);assert.equal(p.remaining,p.total-p.now);assert.equal(p.gu,'종로구');});
t('status thresholds',()=>{
  const mk=(total,now)=>L.normalizeRow({TPKCT:total,NOW_PRK_VHCL_CNT:now,ADDR:'중구 x'});
  assert.equal(L.statusOf(mk(100,100)).key,'full');assert.equal(L.statusOf(mk(100,97)).key,'busy');
  assert.equal(L.statusOf(mk(100,90)).key,'mid');assert.equal(L.statusOf(mk(100,50)).key,'free');
  assert.equal(L.statusOf(mk(0,0)).key,'unknown');});
t('filter sort search gu fav',()=>{
  const rows=DEMO_ROWS.map(L.normalizeRow);
  const sorted=L.filterSort(rows,{sort:'remaining'});
  assert.ok(sorted[0].remaining>=sorted[1].remaining);
  assert.ok(L.filterSort(rows,{q:'세종로'}).every(p=>p.name.includes('세종로')));
  assert.ok(L.filterSort(rows,{gu:'종로구'}).every(p=>p.gu==='종로구'));
  assert.equal(L.filterSort(rows,{favOnly:true,favs:new Set([rows[0].cd])}).length,1);});
t('fee and time text',()=>{const p=L.normalizeRow(DEMO_ROWS[0]);
  assert.match(L.feeText(p),/기본 5분/);assert.equal(L.fmtTime('0000'),'00:00');assert.equal(L.fmtTime('2400'),'24:00');});
t('sanitize settings',()=>{assert.deepEqual(L.sanitizeSettings(null),{server:'',key:'',favs:[],auto:true});
  assert.equal(L.sanitizeSettings({favs:[1,'a']}).favs.length,1);});
console.log(n+' tests passed');
