// 서울시 공영주차장 잔여석 순수 로직
function num(v){const n=Number(v);return Number.isFinite(n)?n:0;}
function normalizeRow(r){
  const total=Math.max(0,Math.round(num(r.TPKCT)));
  const now=Math.max(0,Math.round(num(r.NOW_PRK_VHCL_CNT)));
  const addr=String(r.ADDR||'');
  const gu=(addr.match(/^(\S+구)/)||[])[1]||'기타';
  const lat=num(r.LAT||r.LATITUDE||r.Y); const lot=num(r.LOT||r.LNG||r.LONGITUDE||r.X);
  return {cd:String(r.PKLT_CD||r.PKLT_NM||''),name:String(r.PKLT_NM||''),addr,gu,
    type:String(r.PRK_TYPE_NM||''),tel:String(r.TELNO||''),total,now,
    remaining:Math.max(0,total-now),updated:String(r.NOW_PRK_VHCL_UPDT_TM||''),
    pay:String(r.PAY_YN_NM||''),wdOpen:String(r.WD_OPER_BGNG_TM||''),wdClose:String(r.WD_OPER_END_TM||''),
    weOpen:String(r.WE_OPER_BGNG_TM||''),weClose:String(r.WE_OPER_END_TM||''),
    baseFee:num(r.BSC_PRK_CRG),baseMin:num(r.BSC_PRK_HR),addFee:num(r.ADD_PRK_CRG),addMin:num(r.ADD_PRK_HR),
    dayMax:num(r.DAY_MAX_CRG),lat:lat||null,lot:lot||null};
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
function filterSort(list,{q='',gu='전체',sort='remaining',favOnly=false,favs=new Set(),pos=null,radiusKm=0,kind='전체'}={}){
  let out=list.filter(p=>(gu==='전체'||p.gu===gu)&&(!favOnly||favs.has(p.cd))&&(kind==='전체'||p.kind===kind)&&
    (!q||p.name.includes(q)||p.addr.includes(q)));
  if(pos)out.forEach(p=>p.dist=(p.lat&&p.lot)?distKm(pos.lat,pos.lot,p.lat,p.lot):null);
  if(radiusKm>0)out=out.filter(p=>p.dist!=null&&p.dist<=radiusKm);
  const by={remaining:(a,b)=>(b.remaining??-1)-(a.remaining??-1)||a.name.localeCompare(b.name,'ko'),
    ratio:(a,b)=>(b.total?b.remaining/b.total:0)-(a.total?a.remaining/a.total:0),
    name:(a,b)=>a.name.localeCompare(b.name,'ko'),
    near:(a,b)=>(a.dist??1e9)-(b.dist??1e9)||(b.remaining??-1)-(a.remaining??-1)};
  return out.sort(by[sort]||by.remaining);
}
function fmtTime(t){t=String(t||'').padStart(4,'0');return t.slice(0,2)+':'+t.slice(2,4);}
function feeText(p){
  if(p.pay==='무료')return'무료';
  if(!p.baseFee)return p.pay||'요금 정보 없음';
  let s=`기본 ${p.baseMin}분 ${p.baseFee.toLocaleString()}원`;
  if(p.addFee)s+=` · 추가 ${p.addMin}분당 ${p.addFee.toLocaleString()}원`;
  if(p.dayMax)s+=` · 1일 최대 ${p.dayMax.toLocaleString()}원`;
  return s;
}
function sanitizeSettings(v){
  const o=(v&&typeof v==='object')?v:{};
  return{server:String(o.server||'').slice(0,200),key:String(o.key||'').slice(0,100),
    favs:Array.isArray(o.favs)?o.favs.filter(x=>typeof x==='string').slice(0,200):[],
    auto:o.auto!==false};
}
if(typeof module!=='undefined')module.exports={normalizeRow,statusOf,filterSort,fmtTime,feeText,sanitizeSettings,distKm};
// --- 지도/도서관 확장 ---
function normName(s){return String(s||'').replace(/\s|공영주차장|\(시\)|주차장/g,'');}
function libraryLot(x){
  const gu=(String(x.addr||'').match(/^(\S+구)/)||[])[1]||'기타';
  return {cd:'lib:'+x.name,name:x.name,addr:x.addr,gu,type:'도서관 주차장',tel:'',total:x.total||0,now:0,
    remaining:null,updated:'',pay:x.pay||'',wdOpen:'',wdClose:'',weOpen:'',weClose:'',
    baseFee:0,baseMin:0,addFee:0,addMin:0,dayMax:0,lat:x.lat,lot:x.lot,
    kind:'library',realtime:false,note:x.note||'실시간 잔여석 없음 · 현장 확인'};
}
function mergeLots(apiLots,libLots,knownCoords={}){
  const out=apiLots.map(p=>{
    const c=(!p.lat&&knownCoords[p.name])?knownCoords[p.name]:null;
    return {...p,kind:p.kind||'public',realtime:p.realtime!==false,
      lat:p.lat||(c?c[0]:null),lot:p.lot||(c?c[1]:null)};
  });
  const names=new Set(out.map(p=>normName(p.name)));
  for(const l of libLots){if(!names.has(normName(l.name)))out.push(l);}
  return out;
}
function isStale(updated,nowMs){
  if(!updated)return true;
  const t=Date.parse(String(updated).replace(' ','T'));
  return !Number.isFinite(t)||(nowMs-t)>25*60*1000;
}
if(typeof module!=='undefined')Object.assign(module.exports,{normName,libraryLot,mergeLots,isStale});
