// 서울시 공영주차장 잔여석 순수 로직
function num(v){const n=Number(v);return Number.isFinite(n)?n:0;}
// 주소에서 구 이름 추출. "영등포구 ..."뿐 아니라 "서울특별시 영등포구 ..."도 잡는다.
function guOf(addr){
  const m=String(addr||'').match(/(?:^|\s)([가-힣]+구)(?:\s|$)/);
  return m?m[1]:'기타';
}
// 한국 범위 밖 좌표(0, 뒤바뀐 위경도 등)는 없는 것으로 취급한다.
function validCoord(lat,lot){
  return Number.isFinite(lat)&&Number.isFinite(lot)&&lat>=33&&lat<=39.5&&lot>=124&&lot<=132;
}
function normalizeRow(r){
  const total=Math.max(0,Math.round(num(r.TPKCT)));
  const now=Math.max(0,Math.round(num(r.NOW_PRK_VHCL_CNT)));
  const addr=String(r.ADDR||'');
  const lat=num(r.LAT||r.LATITUDE||r.Y); const lot=num(r.LOT||r.LNG||r.LONGITUDE||r.X);
  const ok=validCoord(lat,lot);
  return {cd:String(r.PKLT_CD||r.PKLT_NM||''),name:String(r.PKLT_NM||''),addr,gu:guOf(addr),
    type:String(r.PRK_TYPE_NM||''),tel:String(r.TELNO||''),total,now,
    remaining:Math.max(0,total-now),updated:String(r.NOW_PRK_VHCL_UPDT_TM||''),
    pay:String(r.PAY_YN_NM||''),wdOpen:String(r.WD_OPER_BGNG_TM||''),wdClose:String(r.WD_OPER_END_TM||''),
    weOpen:String(r.WE_OPER_BGNG_TM||''),weClose:String(r.WE_OPER_END_TM||''),
    baseFee:num(r.BSC_PRK_CRG),baseMin:num(r.BSC_PRK_HR),addFee:num(r.ADD_PRK_CRG),addMin:num(r.ADD_PRK_HR),
    dayMax:num(r.DAY_MAX_CRG),lat:ok?lat:null,lot:ok?lot:null};
}
function statusOf(p){
  if(p.remaining==null||p.realtime===false)return{key:'unknown',label:'실시간 없음'};
  if(p.total<=0)return{key:'unknown',label:'정보 없음'};
  const ratio=p.remaining/p.total;
  if(p.remaining<=0)return{key:'full',label:'만차'};
  if(ratio<0.05)return{key:'busy',label:'혼잡'};
  if(ratio<0.2)return{key:'mid',label:'보통'};
  return{key:'free',label:'여유'};
}
function distKm(a,b,c,d){const R=6371,t=x=>x*Math.PI/180;const h=Math.sin(t(c-a)/2)**2+Math.cos(t(a))*Math.cos(t(c))*Math.sin(t(d-b)/2)**2;return 2*R*Math.asin(Math.sqrt(h));}
function ratioOf(p){return(p.total>0&&p.remaining!=null)?p.remaining/p.total:-1;}
function filterSort(list,{q='',gu='전체',sort='remaining',favOnly=false,favs=new Set(),pos=null,radiusKm=0,kind='전체'}={}){
  q=String(q||'').trim();
  let out=list.filter(p=>(gu==='전체'||p.gu===gu)&&(!favOnly||favs.has(p.cd))&&(kind==='전체'||p.kind===kind)&&
    (!q||p.name.includes(q)||p.addr.includes(q)));
  if(pos)out.forEach(p=>p.dist=validCoord(p.lat,p.lot)?distKm(pos.lat,pos.lot,p.lat,p.lot):null);
  if(radiusKm>0)out=out.filter(p=>p.dist!=null&&p.dist<=radiusKm);
  const byName=(a,b)=>a.name.localeCompare(b.name,'ko');
  const by={remaining:(a,b)=>(b.remaining??-1)-(a.remaining??-1)||byName(a,b),
    ratio:(a,b)=>ratioOf(b)-ratioOf(a)||(b.remaining??-1)-(a.remaining??-1)||byName(a,b),
    name:byName,
    // 가까운순: 좌표 없는 곳은 맨 뒤. 도서관(실시간 없음)도 거리순에 섞이되 카드에 표시된다.
    near:(a,b)=>(a.dist??1e9)-(b.dist??1e9)||(b.remaining??-1)-(a.remaining??-1)||byName(a,b)};
  return out.sort(by[sort]||by.remaining);
}
// 반경 필터가 조용히 숨기는 곳 수: 좌표 없어 제외 / 반경 밖이라 제외.
function radiusHidden(list,opts={}){
  if(!opts.radiusKm)return{noCoord:0,far:0};
  const base=filterSort(list,{...opts,radiusKm:0});
  let noCoord=0,far=0;
  for(const p of base){if(p.dist==null)noCoord++;else if(p.dist>opts.radiusKm)far++;}
  return{noCoord,far};
}
function fmtTime(t){
  t=String(t||'').trim();
  if(!/^\d{3,4}$/.test(t))return'정보 없음';
  t=t.padStart(4,'0');return t.slice(0,2)+':'+t.slice(2,4);
}
function feeText(p){
  if(p.pay==='무료')return'무료';
  if(!p.baseFee)return p.pay||'요금 정보 없음';
  let s=`기본 ${p.baseMin}분 ${p.baseFee.toLocaleString()}원`;
  if(p.addFee)s+=` · 추가 ${p.addMin}분당 ${p.addFee.toLocaleString()}원`;
  if(p.dayMax)s+=` · 1일 최대 ${p.dayMax.toLocaleString()}원`;
  return s;
}
function sanitizeSettings(v){
  const o=(v&&typeof v==='object'&&!Array.isArray(v))?v:{};
  const favs=Array.isArray(o.favs)?[...new Set(o.favs.filter(x=>typeof x==='string'&&x))].slice(0,500):[];
  return{server:String(o.server||'').trim().slice(0,200),key:String(o.key||'').trim().slice(0,100),
    favs,auto:o.auto!==false};
}
if(typeof module!=='undefined')module.exports={normalizeRow,statusOf,filterSort,radiusHidden,fmtTime,feeText,sanitizeSettings,distKm,guOf,validCoord,ratioOf};
// --- 지도/도서관 확장 ---
function normName(s){return String(s||'').replace(/\s|공영주차장|\(시\)|주차장/g,'');}
function libraryLot(x){
  return {cd:'lib:'+x.name,name:x.name,addr:x.addr,gu:guOf(x.addr),type:'도서관 주차장',tel:'',total:x.total||0,now:0,
    remaining:null,updated:'',pay:x.pay||'',wdOpen:'',wdClose:'',weOpen:'',weClose:'',
    baseFee:0,baseMin:0,addFee:0,addMin:0,dayMax:0,lat:x.lat,lot:x.lot,
    kind:'library',realtime:false,note:x.note||'실시간 잔여석 없음 · 현장 확인'};
}
function coordPair(c){
  if(!c)return null;
  const lat=Array.isArray(c)?num(c[0]):num(c.lat),lot=Array.isArray(c)?num(c[1]):num(c.lot??c.lng);
  return validCoord(lat,lot)?[lat,lot]:null;
}
// knownCoords: 이름(또는 정규화 이름) → [lat,lot]. API 행에 좌표가 없을 때만 채운다.
function mergeLots(apiLots,libLots,knownCoords={}){
  const byNorm={};
  for(const [k,v] of Object.entries(knownCoords))byNorm[normName(k)]=v;
  const out=apiLots.map(p=>{
    const c=validCoord(p.lat,p.lot)?null:coordPair(knownCoords[p.name]||byNorm[normName(p.name)]);
    return {...p,kind:p.kind||'public',realtime:p.realtime!==false,
      lat:validCoord(p.lat,p.lot)?p.lat:(c?c[0]:null),
      lot:validCoord(p.lat,p.lot)?p.lot:(c?c[1]:null)};
  });
  const names=new Set(out.map(p=>normName(p.name)));
  for(const l of libLots){if(!names.has(normName(l.name)))out.push(l);}
  return out;
}
// "2026-12-19 11:00:21" / "20261219110021" 모두 해석. 실패하면 NaN.
function parseUpdated(s){
  s=String(s||'').trim();
  if(!s)return NaN;
  const m=s.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?$/);
  if(m)return new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0)).getTime();
  return Date.parse(s.replace(' ','T'));
}
// 오래된 데이터 판정은 첫 행이 아니라 전체 중 가장 최근 갱신 시각 기준.
function latestUpdated(rows){
  let best='',bestT=-Infinity;
  for(const p of rows||[]){
    const t=parseUpdated(p.updated);
    if(Number.isFinite(t)&&t>bestT){bestT=t;best=String(p.updated);}
  }
  return best;
}
function isStale(updated,nowMs){
  const t=parseUpdated(updated);
  return !Number.isFinite(t)||(nowMs-t)>25*60*1000;
}
if(typeof module!=='undefined')Object.assign(module.exports,{normName,libraryLot,mergeLots,isStale,parseUpdated,latestUpdated});
// --- GitHub Actions data.json ---
// data.json({fetchedAt,rows})을 검증하고 신선한지 판단한다. 5분 cron + Pages 반영 지연을 감안해 30분.
function parseDataJson(d,nowMs){
  if(!d||typeof d!=='object'||!Array.isArray(d.rows)||!d.rows.length)return null;
  const t=Date.parse(d.fetchedAt||'');
  const ageMs=Number.isFinite(t)?nowMs-t:Infinity;
  return{rows:d.rows,fetchedAt:String(d.fetchedAt||''),
    fresh:ageMs>=-5*60*1000&&ageMs<=30*60*1000};
}
function fmtFetchedAt(iso){
  const t=Date.parse(iso||'');if(!Number.isFinite(t))return'';
  const d=new Date(t),p=n=>String(n).padStart(2,'0');
  return`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
if(typeof module!=='undefined')Object.assign(module.exports,{parseDataJson,fmtFetchedAt});
