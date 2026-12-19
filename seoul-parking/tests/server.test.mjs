import assert from 'node:assert';
import {createRequire} from 'node:module';const require=createRequire(import.meta.url);
const {createServer,fetchAll}=require('../server/server.js');
// mock fetch: 2 pages
let calls=0;
const mock=async url=>{calls++;
  const page=url.includes('/1/1000/')?1:2;
  const row=page===1?[{PKLT_NM:'A'}]:[{PKLT_NM:'B'}];
  return{ok:true,json:async()=>({GetParkingInfo:{list_total_count:2,RESULT:{CODE:'INFO-000'},row:page===1?[{PKLT_NM:'A'}]:[]}})};};
// simpler: total 1
const mock1=async()=>({ok:true,json:async()=>({GetParkingInfo:{list_total_count:1,RESULT:{CODE:'INFO-000'},row:[{PKLT_NM:'A',TPKCT:10,NOW_PRK_VHCL_CNT:3}]}})});
const rows=await fetchAll('key',mock1);assert.equal(rows.length,1);console.log('ok fetchAll');
const srv=createServer(mock1);await new Promise(r=>srv.listen(0,r));
const port=srv.address().port;
const health=await(await fetch(`http://127.0.0.1:${port}/api/health`)).json();assert.equal(health.ok,true);
const noKey=await fetch(`http://127.0.0.1:${port}/api/parking`);assert.equal(noKey.status,400);
const data=await(await fetch(`http://127.0.0.1:${port}/api/parking?key=test`)).json();
assert.equal(data.rows[0].PKLT_NM,'A');
const idx=await fetch(`http://127.0.0.1:${port}/`);assert.equal(idx.status,200);
const blocked=await fetch(`http://127.0.0.1:${port}/server/server.js`);assert.equal(blocked.status,403);
srv.close();console.log('ok server proxy mock');
