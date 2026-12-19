const $=id=>document.getElementById(id);
let settings;try{settings=sanitizeSettings(JSON.parse(localStorage.getItem('seoul-parking')||'{}'));}catch{settings=sanitizeSettings({});}
let favs=new Set(settings.favs),rows=[],pos={...FALLBACK_POS},posLabel=FALLBACK_POS.label+' (기본 기준)',favOnly=false,live=false,timer=null,selectedCd=null,mapHandle=null,mapSig='';
function save(){settings.favs=[...favs];try{localStorage.setItem('seoul-parking',JSON.stringify(settings));}catch{}}
function banner(msg,isLive){const b=$('banner');b.textContent=msg;b.className=isLive?'live':'';}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function currentList(){
  return filterSort(rows,{q:$('q').value.trim(),gu:$('gu').value||'전체',sort:$('sort').value,
    favOnly,favs,pos,radiusKm:Number($('radius').value),kind:$('kind').value});
}
function renderMap(list){
  const pts=list.filter(p=>p.lat&&p.lot).slice(0,80);
  const sig=pts.map(p=>p.cd+':'+p.remaining).join('|')+'@'+pos.lat+','+pos.lot;
  $('mapNote').textContent=pts.length?`지도에 ${pts.length}곳 표시 (좌표 있는 곳만) · 숫자 = 잔여석, 회색 = 실시간 없음`:'좌표 있는 주차장이 없어 지도를 표시할 수 없어요. 목록에서 지도 링크를 이용하세요.';
  if(sig===mapSig&&mapHandle)return; mapSig=sig;
  const el=$('map'); el.innerHTML='';
  if(!pts.length||typeof MapHelpers==='undefined'){el.innerHTML='<p style="padding:16px">지도를 불러올 수 없어요. 아래 목록을 이용하세요.</p>';mapHandle=null;return;}
  const places=pts.map(p=>({label:p.name,address:p.addr,lat:p.lat,lng:p.lot,cd:p.cd,remaining:p.remaining,status:statusOf(p).key}));
  try{
    mapHandle=MapHelpers.mountMap(el,{places,baseStyle:'dark',
      center:{lat:pos.lat,lng:pos.lot},zoom:13,
      marker:(place,index,selected)=>`<div class="pin ${place.status}${selected?' pin--on':''}">${place.remaining==null?'?':place.remaining}</div>`,
      onSelectPlace:(index)=>{if(index==null){selectedCd=null;}else{selectedCd=places[index].cd;
        const card=document.querySelector(`[data-card="${CSS.escape(selectedCd)}"]`);
        if(card)card.scrollIntoView({block:'nearest',behavior:'smooth'});}
        document.querySelectorAll('.card').forEach(c=>c.classList.toggle('selected',c.dataset.card===selectedCd));}
    },()=>{el.innerHTML='<p style="padding:16px">지도를 불러올 수 없어요. 아래 목록을 이용하세요.</p>';mapHandle=null;});
  }catch(e){el.innerHTML='<p style="padding:16px">지도를 불러올 수 없어요. 아래 목록을 이용하세요.</p>';mapHandle=null;}
}
function render(){
  const gus=['전체',...new Set(rows.map(p=>p.gu))].sort((a,b)=>a==='전체'?-1:b==='전체'?1:a.localeCompare(b,'ko'));
  const cur=$('gu').value||'전체';
  $('gu').innerHTML=gus.map(g=>`<option${g===cur?' selected':''}>${esc(g)}</option>`).join('');
  const list=currentList();
  const upd=rows.find(p=>p.updated)?.updated||'';
  const stale=live&&isStale(upd,Date.now());
  $('meta').textContent=`${list.length}곳 표시 중 · ${live?'실시간 데이터':'샘플 데이터'}${upd?` · 기준 ${upd}`:''}${stale?' · ⚠ 오래된 데이터일 수 있어요':''}`;
  $('basePos').textContent=`기준 위치: ${posLabel} · 가까운 순 거리 표시`;
  $('list').innerHTML=list.map(p=>{const st=statusOf(p);const pct=p.total&&p.remaining!=null?Math.round(p.remaining/p.total*100):0;
    const q=encodeURIComponent(p.name+' '+p.addr);
    const remainHtml=p.remaining==null
      ?`<div class="remain"><b>?</b><span>실시간 잔여석 없음 · 현장 확인</span><span class="badge unknown">도서관</span></div>`
      :`<div class="remain"><b>${p.remaining}</b><span>대 남음 / 전체 ${p.total}대</span><span class="badge ${st.key}">${st.label}</span></div>
        <div class="bar"><i style="width:${pct}%"></i></div>`;
    return `<article class="card${p.cd===selectedCd?' selected':''}" data-card="${esc(p.cd)}"><button class="fav${favs.has(p.cd)?' on':''}" data-fav="${esc(p.cd)}" aria-label="즐겨찾기">${favs.has(p.cd)?'★':'☆'}</button>
    <h2>${esc(p.name)}</h2><p class="addr">${esc(p.addr)} · ${esc(p.type)}${p.dist!=null?` · ${p.dist.toFixed(1)}km`:''}</p>
    ${remainHtml}
    <div class="info">${p.remaining==null?esc(p.note||'실시간 잔여석 없음 · 현장 확인'):`현재 ${p.now}대 주차 중 · ${esc(p.pay)}<br>${esc(feeText(p))}<br>평일 ${fmtTime(p.wdOpen)}~${fmtTime(p.wdClose)} · 주말 ${fmtTime(p.weOpen)}~${fmtTime(p.weClose)}`}${p.tel?`<br>${esc(p.tel)}`:''}</div>
    <div class="actions"><a target="_blank" rel="noopener" href="https://map.naver.com/p/search/${q}">네이버 지도</a>
    <a target="_blank" rel="noopener" href="https://map.kakao.com/?q=${q}">카카오맵</a></div></article>`;}).join('')
    ||'<p>조건에 맞는 주차장이 없어요. 반경을 넓혀보세요.</p>';
  document.querySelectorAll('[data-fav]').forEach(b=>b.onclick=e=>{e.stopPropagation();const cd=b.dataset.fav;favs.has(cd)?favs.delete(cd):favs.add(cd);save();render();});
  document.querySelectorAll('[data-card]').forEach(card=>card.onclick=()=>{
    selectedCd=card.dataset.card;
    document.querySelectorAll('.card').forEach(c=>c.classList.toggle('selected',c.dataset.card===selectedCd));
    const pts=list.filter(p=>p.lat&&p.lot).slice(0,80);
    const idx=pts.findIndex(p=>p.cd===selectedCd);
    if(idx>=0&&mapHandle&&mapHandle.selectPlace)mapHandle.selectPlace(idx);
  });
  renderMap(list);
}
async function fetchAllDirect(key){
  const rows=[];let start=1;
  while(true){const r=await fetch(`http://openapi.seoul.go.kr:8088/${encodeURIComponent(key)}/json/GetParkingInfo/${start}/${start+999}/`);
    if(!r.ok)throw new Error('HTTP '+r.status);const d=await r.json();const g=d.GetParkingInfo;
    if(!g||g.RESULT?.CODE!=='INFO-000')throw new Error(g?.RESULT?.MESSAGE||'응답 오류');
    rows.push(...(g.row||[]));if(rows.length>=(g.list_total_count||0)||!(g.row||[]).length)break;start+=1000;}
  return rows;
}
function setRows(raw,isLive){
  const api=raw.map(normalizeRow);
  rows=mergeLots(api,LIBRARY_LOTS.map(libraryLot),KNOWN_COORDS);
  live=isLive;
}
async function load(){
  banner('불러오는 중…');
  try{
    let raw=null;
    if(settings.server){
      const base=settings.server.replace(/\/$/,'');
      const r=await fetch(base+'/api/parking'+(settings.key?('?key='+encodeURIComponent(settings.key)):''));
      if(!r.ok)throw new Error('서버 응답 '+r.status);const d=await r.json();raw=d.rows||d;
    }else if(settings.key){raw=await fetchAllDirect(settings.key);}
    else if(location.protocol==='http:'&&location.hostname!=='localhost'&&location.hostname!=='127.0.0.1'){
      const r=await fetch('/api/parking');if(r.ok){const d=await r.json();raw=d.rows||d;}
    }
    if(raw&&raw.length){setRows(raw,true);
      banner(`실시간 데이터 ${raw.length}곳 + 도서관 주차장 ${LIBRARY_LOTS.length}곳을 불러왔어요. 잔여석은 최대 약 20분 전 기준일 수 있어요.`,true);render();return;}
    throw new Error('연결 설정 없음');
  }catch(e){
    setRows(DEMO_ROWS,false);
    banner(`지금은 샘플 데이터예요 (${DEMO_TS} 기준, 공영 5곳 + 도서관 ${LIBRARY_LOTS.length}곳). 실시간으로 보려면 아래 “실시간 데이터 연결 설정”을 따라 인증키와 서버를 연결하세요. (${e.message})`);
    render();
  }
}
function locate(silent){
  if(!navigator.geolocation){pos={...FALLBACK_POS};posLabel=FALLBACK_POS.label+' (위치 사용 불가)';render();return;}
  navigator.geolocation.getCurrentPosition(p=>{
      pos={lat:p.coords.latitude,lot:p.coords.longitude};posLabel='현재 위치';
      $('sort').value='near';render();
      if(!silent)banner('현재 위치 기준으로 가까운 순으로 정렬했어요.',live);
    },()=>{
      pos={...FALLBACK_POS};posLabel=FALLBACK_POS.label+' (위치 안 잡힘)';
      $('sort').value='near';render();
      if(!silent)banner('위치가 안 잡혀 영등포구 양평역 기준으로 보여줘요.',live);
    },{timeout:8000,maximumAge:60000});
}
$('server').value=settings.server;$('key').value=settings.key;$('auto').checked=settings.auto;
$('save').onclick=()=>{settings.server=$('server').value.trim();settings.key=$('key').value.trim();settings.auto=$('auto').checked;save();load();arm();};
$('refresh').onclick=load;
['q','gu','sort','radius','kind'].forEach(id=>$(id).addEventListener('input',render));
$('favOnly').onclick=()=>{favOnly=!favOnly;$('favOnly').setAttribute('aria-pressed',favOnly);render();};
$('locate').onclick=()=>locate(false);
$('yangpyeong').onclick=()=>{pos={...FALLBACK_POS};posLabel=FALLBACK_POS.label; $('sort').value='near';render();};
function arm(){clearInterval(timer);if(settings.auto)timer=setInterval(load,60000);}
load();arm();locate(true);
