const $=id=>document.getElementById(id);
let settings;try{settings=sanitizeSettings(JSON.parse(localStorage.getItem('seoul-parking')||'{}'));}catch{settings=sanitizeSettings({});}
// dataState: 'live'(실시간) | 'stale'(오래된 수집본) | 'static'(정적 목록만, 잔여석 미연결).
// 주차장 존재·위치는 정적 목록(STATIC_LOTS)으로 항상 표시하고, 잔여석만 실시간으로 얹는다.
const STATIC_ALL=dedupeStatic(STATIC_LOTS.map(staticLot)); // 원본 중복 등록 6곳은 합쳐서 743곳
let favs=new Set(settings.favs),rows=mergeRealtime(STATIC_ALL,LIBRARY_LOTS.map(libraryLot),[]),
  pos={...FALLBACK_POS},posLabel=FALLBACK_POS.label+' (기본 기준)',
  favOnly=false,dataState='static',timer=null,selectedCd=null,mapHandle=null,mapSig='',mapPts=[],
  dataFetchedAt='',loading=false,loadedOnce=false,sortTouched=false,guSig='',suppressCardScroll=false,
  showCount=60;
function save(){settings.favs=[...favs];try{localStorage.setItem('seoul-parking',JSON.stringify(settings));}catch{}}
function banner(msg,state){const b=$('banner');b.textContent=msg;b.className=state==='live'?'live':state==='stale'?'warn':'';}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function opts(){return{q:$('q').value.trim(),gu:$('gu').value||'전체',sort:$('sort').value,
  favOnly,favs,pos,radiusKm:Number($('radius').value),kind:$('kind').value};}
function currentList(){return filterSort(rows,opts());}
async function fetchT(url,ms=15000){
  const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);
  try{return await fetch(url,{signal:c.signal,cache:'no-store'});}finally{clearTimeout(t);}
}
function destroyMap(){if(mapHandle&&mapHandle.destroy){try{mapHandle.destroy();}catch{}}mapHandle=null;}
function renderMap(list){
  const {pts,withCoordCount}=selectMapPts(list,selectedCd,80);
  // 재마운트 기준은 "어떤 곳이 보이는지 + 기준 위치"만. 잔여석 숫자만 바뀌면
  // 지도를 다시 만들지 않아 팬/줌/선택이 풀리지 않는다(숫자는 핀 글자만 교체).
  const sig=pts.map(p=>p.cd).join('|')+'@'+pos.lat.toFixed(4)+','+pos.lot.toFixed(4);
  const noCoord=list.length-withCoordCount;
  $('mapNote').textContent=pts.length
    ?`지도에 ${pts.length}곳 표시${withCoordCount>80?' (목록 순서대로 최대 80곳)':''} · 숫자 = 잔여석, 회색 ? = 실시간 없음${noCoord?` · 좌표가 없어 지도에 없는 곳 ${noCoord}곳은 아래 목록에서 확인하세요`:''}`
    :'좌표 있는 주차장이 없어 지도를 표시할 수 없어요. 목록에서 지도 링크를 이용하세요.';
  if(sig===mapSig&&mapHandle){
    const pins=$('map').querySelectorAll('.pin');
    if(pins.length===pts.length){
      pts.forEach((p,i)=>{pins[i].textContent=p.remaining==null?'?':p.remaining;
        pins[i].className='pin '+statusOf(p).key+(p.cd===selectedCd?' pin--on':'');});
      mapPts=pts;return;
    }
    // 핀 수를 못 맞추면 아래에서 다시 마운트한다.
  }
  mapSig=sig;mapPts=pts;
  const el=$('map');destroyMap();el.innerHTML='';
  if(!pts.length||typeof MapHelpers==='undefined'){el.innerHTML='<p style="padding:16px">지도를 불러올 수 없어요. 아래 목록을 이용하세요.</p>';return;}
  const places=pts.map(p=>({label:p.name,address:p.addr,lat:p.lat,lng:p.lot,cd:p.cd,remaining:p.remaining,status:statusOf(p).key}));
  try{
    // 기준 위치 근처에 마커가 하나도 없으면(먼 구를 골랐을 때) 첫 마커 쪽으로 지도를 옮긴다.
    const center=pts.some(p=>distKm(pos.lat,pos.lot,p.lat,p.lot)<=3)?pos:pts[0];
    mapHandle=MapHelpers.mountMap(el,{places,baseStyle:'dark',
      center:{lat:center.lat,lng:center.lot},zoom:13,
      marker:(place,index,selected)=>`<div class="pin ${place.status}${selected?' pin--on':''}">${place.remaining==null?'?':place.remaining}</div>`,
      onSelectPlace:(index)=>{
        if(index==null){selectedCd=null;}
        else{selectedCd=places[index].cd;
          const card=document.querySelector(`[data-card="${CSS.escape(selectedCd)}"]`);
          // 카드 클릭으로 선택한 경우엔 스크롤을 건드리지 않는다(점프 방지).
          if(card&&!suppressCardScroll){
            const r=card.getBoundingClientRect();
            if(r.top<0||r.bottom>innerHeight)card.scrollIntoView({block:'nearest',behavior:'smooth'});
          }}
        document.querySelectorAll('.card').forEach(c=>c.classList.toggle('selected',c.dataset.card===selectedCd));}
    },()=>{destroyMap();el.innerHTML='<p style="padding:16px">지도를 불러올 수 없어요. 아래 목록을 이용하세요.</p>';mapSig='';});
    // 재마운트 뒤에도 선택 표시를 되살린다.
    const si=selectedCd?places.findIndex(p=>p.cd===selectedCd):-1;
    if(si>=0&&mapHandle&&mapHandle.selectPlace){suppressCardScroll=true;mapHandle.selectPlace(si);suppressCardScroll=false;}
  }catch(e){destroyMap();el.innerHTML='<p style="padding:16px">지도를 불러올 수 없어요. 아래 목록을 이용하세요.</p>';mapSig='';}
}
function render(){
  // 구 목록은 바뀔 때만 다시 만든다(검색 입력 중 포커스/선택 유지).
  const gus=['전체',...new Set(rows.map(p=>p.gu))].sort((a,b)=>a==='전체'?-1:b==='전체'?1:a.localeCompare(b,'ko'));
  const sig=gus.join('|');
  if(sig!==guSig){guSig=sig;const cur=$('gu').value||'전체';
    $('gu').innerHTML=gus.map(g=>`<option value="${esc(g)}"${g===cur?' selected':''}>${g==='전체'?'구 전체':esc(g)}</option>`).join('');
    if(!gus.includes(cur))$('gu').value='전체';}
  const list=currentList();
  if(selectedCd&&!list.some(p=>p.cd===selectedCd))selectedCd=null;
  const upd=latestUpdated(rows);
  const stale=dataState==='stale'||(dataState==='live'&&isStale(upd,Date.now()));
  const hidden=radiusHidden(rows,opts());
  const stateLabel=dataState==='live'?'실시간 잔여석 연결됨':dataState==='stale'?'오래된 수집 데이터':'주차장 목록 표시 중 · 잔여석은 실시간 연결 전';
  $('meta').textContent=`${list.length}곳 표시 중 · ${stateLabel}${dataFetchedAt?` · 데이터 수집 ${fmtFetchedAt(dataFetchedAt)}`:''}${upd?` · 주차 현황 기준 ${upd}`:''}${stale?' · ⚠ 오래된 데이터일 수 있어요':''}`
    +(hidden.noCoord?` · 반경 적용으로 좌표 없는 ${hidden.noCoord}곳 제외됨`:'')
    +(hidden.far?` · 반경 밖 ${hidden.far}곳 제외됨`:'')
    +($('gu').value==='마포구'?' · ⚠ 원본 데이터에 마포구 공영주차장이 없어 도서관만 표시돼요'
      :$('gu').value==='성동구'?' · ⚠ 원본 데이터에 성동구 공영주차장이 1곳뿐이에요':'');
  $('basePos').textContent=`기준 위치: ${posLabel} · 거리 표시 기준`;
  const emptyMsg=favOnly?'즐겨찾기한 주차장이 조건에 없어요. ★를 눌러 추가하거나 즐겨찾기만 보기를 꺼보세요.'
    :Number($('radius').value)>0?'조건에 맞는 주차장이 없어요. 반경을 넓히거나 반경 전체로 바꿔보세요.'
    :'조건에 맞는 주차장이 없어요. 검색어나 구·종류를 바꿔보세요.';
  const page=list.slice(0,showCount);
  $('list').innerHTML=page.map(p=>{const st=statusOf(p);const pct=p.total&&p.remaining!=null?Math.round(p.remaining/p.total*100):0;
    const q=encodeURIComponent(p.name+' '+p.addr);
    const rl=remainingLabel(p,dataState);
    const remainHtml=p.remaining==null
      ?`<div class="remain"><b>?</b><span>${rl.text}${p.total?` · 전체 ${p.total}면`:''}</span><span class="badge unknown">${rl.badge}</span></div>`
      :`<div class="remain"><b>${p.remaining}</b><span>대 남음${p.total?` / 전체 ${p.total}대`:' · 전체 면수 정보 없음'}</span><span class="badge ${st.key}">${st.label}</span></div>
        <div class="bar"><i style="width:${pct}%"></i></div>`;
    return `<article class="card${p.cd===selectedCd?' selected':''}" data-card="${esc(p.cd)}" tabindex="0"><button class="fav${favs.has(p.cd)?' on':''}" data-fav="${esc(p.cd)}" aria-label="즐겨찾기" aria-pressed="${favs.has(p.cd)}">${favs.has(p.cd)?'★':'☆'}</button>
    <h2>${esc(p.name)}</h2><p class="addr">${esc(p.addr)} · ${esc(p.type)}${p.dist!=null?` · ${p.dist.toFixed(1)}km`:' · 거리 정보 없음'}</p>
    ${remainHtml}
    <div class="info">${p.remaining==null?esc([payLabel(p.pay),p.hours,p.note].filter(Boolean).join(' · ')||'실시간 잔여석 없음 · 현장 확인'):`현재 ${p.now}대 주차 중 · ${esc(payLabel(p.pay))}<br>${esc(feeText(p))}<br>${p.wdOpen||p.weOpen?`평일 ${fmtTime(p.wdOpen)}~${fmtTime(p.wdClose)} · 주말 ${fmtTime(p.weOpen)}~${fmtTime(p.weClose)}`:esc(p.hours||'운영시간 정보 없음')}`}${p.tel?`<br>${esc(p.tel)}`:''}</div>
    <div class="actions"><a target="_blank" rel="noopener" href="https://map.naver.com/p/search/${q}">네이버 지도</a>
    <a target="_blank" rel="noopener" href="https://map.kakao.com/?q=${q}">카카오맵</a></div></article>`;}).join('')
    ||`<p>${emptyMsg}</p>`;
  if(list.length>showCount){
    const more=document.createElement('button');more.id='moreBtn';
    more.textContent=`더 보기 (${showCount} / ${list.length}곳 표시 중)`;
    more.onclick=()=>{showCount+=60;render();};
    $('list').appendChild(more);
  }
  document.querySelectorAll('[data-fav]').forEach(b=>b.onclick=e=>{
    e.stopPropagation();const cd=b.dataset.fav;
    favs.has(cd)?favs.delete(cd):favs.add(cd);save();
    if(favOnly){render();return;} // 목록에서 빠지는 경우만 다시 그림
    // 그 외에는 버튼만 바꿔 스크롤·포커스가 튀지 않게 한다.
    b.textContent=favs.has(cd)?'★':'☆';b.classList.toggle('on',favs.has(cd));
    b.setAttribute('aria-pressed',favs.has(cd));});
  document.querySelectorAll('[data-card]').forEach(card=>{
    const pick=()=>{
      selectedCd=card.dataset.card;
      document.querySelectorAll('.card').forEach(c=>c.classList.toggle('selected',c.dataset.card===selectedCd));
      const idx=mapPts.findIndex(p=>p.cd===selectedCd);
      if(idx>=0&&mapHandle&&mapHandle.selectPlace){
        suppressCardScroll=true;mapHandle.selectPlace(idx);suppressCardScroll=false;}
    };
    card.onclick=e=>{if(e.target.closest('a,button'))return;pick();};
    card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick();}};
  });
  renderMap(list);
}
async function fetchAllDirect(key){
  const out=[];let start=1;
  while(true){const r=await fetchT(`http://openapi.seoul.go.kr:8088/${encodeURIComponent(key)}/json/GetParkingInfo/${start}/${start+999}/`);
    if(!r.ok)throw new Error('HTTP '+r.status);const d=await r.json();const g=d.GetParkingInfo;
    if(!g||g.RESULT?.CODE!=='INFO-000')throw new Error(g?.RESULT?.MESSAGE||'응답 오류');
    out.push(...(g.row||[]));if(out.length>=(g.list_total_count||0)||!(g.row||[]).length)break;start+=1000;}
  return out;
}
function setRows(raw,state){
  rows=mergeRealtime(STATIC_ALL,LIBRARY_LOTS.map(libraryLot),raw.map(normalizeRow));
  dataState=state;
}
function setStaticRows(){
  rows=mergeRealtime(STATIC_ALL,LIBRARY_LOTS.map(libraryLot),[]);
  dataState='static';dataFetchedAt='';
}
function staticBanner(extra=''){
  banner(`서울 공영주차장 ${STATIC_ALL.length}곳 + 도서관 ${LIBRARY_LOTS.length}곳의 위치를 표시 중이에요 (${STATIC_SOURCE}). 원본에 마포구 공영주차장이 없고 성동구는 1곳뿐이라 그쪽은 비어 보여요. 잔여석만 실시간 연결이 필요해요. 아래 “실시간 데이터 연결 설정”을 따라 인증키를 연결하면 잔여석이 얹힙니다.${extra}`,'static');
}
async function fetchDataJson(){
  try{
    const r=await fetchT('data.json?t='+Date.now());
    if(!r.ok)return null;
    return parseDataJson(await r.json(),Date.now());
  }catch{return null;}
}
function serverBase(s){
  s=String(s||'').trim().replace(/\/+$/,'');
  if(s&&!/^https?:\/\//i.test(s))s='http://'+s; // "192.168.0.10:3000"만 넣어도 동작
  return s;
}
async function fetchViaProxyOrKey(){
  if(settings.server){
    const r=await fetchT(serverBase(settings.server)+'/api/parking'+(settings.key?('?key='+encodeURIComponent(settings.key)):''));
    if(!r.ok)throw new Error('서버 응답 '+r.status);const d=await r.json();return d.rows||d;
  }
  if(settings.key)return fetchAllDirect(settings.key);
  if(location.protocol==='http:'&&location.hostname!=='localhost'&&location.hostname!=='127.0.0.1'){
    const r=await fetchT('/api/parking');if(r.ok){const d=await r.json();return d.rows||d;}
  }
  return null;
}
async function load(manual=false){
  if(loading)return; // 자동 새로고침과 수동 새로고침이 겹치지 않게
  loading=true;
  const rb=$('refresh');rb.disabled=true;rb.textContent='불러오는 중…';
  if(!loadedOnce)staticBanner(); // 정적 목록은 이미 화면에 있다
  try{
    // 1) GitHub Actions가 5분마다 갱신하는 data.json (같은 주소라 바로 읽힘)
    const snap=await fetchDataJson();
    if(snap&&snap.fresh){
      dataFetchedAt=snap.fetchedAt;setRows(snap.rows,'live');
      banner(`실시간 잔여석 ${snap.rows.length}곳 연결됨 · 전체 공영 ${STATIC_ALL.length}곳 + 도서관 ${LIBRARY_LOTS.length}곳 표시 · ${fmtFetchedAt(snap.fetchedAt)} 수집, 5분마다 자동 갱신돼요. 잔여석은 최대 약 20분 전 기준일 수 있어요.`,'live');
      render();return;
    }
    // 2) 집 서버 프록시 / 인증키 직접 연결
    try{
      const raw=await fetchViaProxyOrKey();
      if(raw&&raw.length){dataFetchedAt='';setRows(raw,'live');
        banner(`실시간 잔여석 ${raw.length}곳을 불러왔어요. 전체 공영 ${STATIC_ALL.length}곳 + 도서관 ${LIBRARY_LOTS.length}곳 표시 중. 잔여석은 최대 약 20분 전 기준일 수 있어요.`,'live');render();return;}
      throw new Error('연결 설정 없음');
    }catch(e){
      // 3) 오래됐더라도 실제 수집 데이터가 낫다. 단, 실시간인 척하지 않는다.
      if(snap){
        dataFetchedAt=snap.fetchedAt;setRows(snap.rows,'stale');
        banner(`⚠ 자동 갱신이 멈춰 ${fmtFetchedAt(snap.fetchedAt)} 수집 데이터예요. 잔여석이 지금과 다를 수 있어요.`,'stale');
        render();return;
      }
      // 4) 실시간 연결 전: 정적 목록 유지 (잔여석만 없음)
      setStaticRows();
      // 직접 눌러서 불러왔는데 실패했으면 이유를 숨기지 않는다(자동 갱신 때는 조용히).
      const why=manual?(settings.server||settings.key
        ?` 방금 불러오기를 시도했지만 연결되지 않았어요. 인증키와 서버 주소를 확인하세요.`
        :' 아직 실시간 연결 설정이 없어요. 아래 설정에서 인증키를 연결하세요.'):'';
      staticBanner(why);
      render();
    }
  }finally{loading=false;loadedOnce=true;const rb=$('refresh');rb.disabled=false;rb.textContent='↻ 새로고침';}
}
let locateGen=0;
function locate(explicit){
  const gen=++locateGen;
  const btn=$('locate');
  if(explicit){btn.disabled=true;btn.textContent='📍 위치 찾는 중…';}
  const done=()=>{btn.disabled=false;btn.textContent='📍 내 위치';};
  const apply=(p,label)=>{
    if(gen!==locateGen)return; // 그 사이 양평역 기준을 골랐으면 늦게 온 위치로 덮지 않는다
    done();
    pos=p;posLabel=label;showCount=60;
    // 접속 직후 자동 위치 확인은 사용자가 이미 고른 정렬을 덮지 않는다.
    if(explicit||!sortTouched)$('sort').value='near';
    render();
  };
  if(!navigator.geolocation){apply({...FALLBACK_POS},FALLBACK_POS.label+' (위치 사용 불가)');return;}
  navigator.geolocation.getCurrentPosition(
    p=>apply({lat:p.coords.latitude,lot:p.coords.longitude},'현재 위치'),
    ()=>apply({...FALLBACK_POS},FALLBACK_POS.label+' (위치 안 잡힘)'),
    {timeout:8000,maximumAge:60000});
}
$('server').value=settings.server;$('key').value=settings.key;$('auto').checked=settings.auto;
$('save').onclick=()=>{settings.server=$('server').value.trim();settings.key=$('key').value.trim();settings.auto=$('auto').checked;save();load(true);arm();};
$('refresh').onclick=()=>load(true);
['q','gu','radius','kind'].forEach(id=>$(id).addEventListener('input',()=>{showCount=60;render();}));
$('sort').addEventListener('input',()=>{sortTouched=true;showCount=60;render();});
$('favOnly').onclick=()=>{favOnly=!favOnly;$('favOnly').setAttribute('aria-pressed',favOnly);showCount=60;render();};
$('locate').onclick=()=>locate(true);
$('yangpyeong').onclick=()=>{locateGen++;const b=$('locate');b.disabled=false;b.textContent='📍 내 위치';pos={...FALLBACK_POS};posLabel=FALLBACK_POS.label;$('sort').value='near';showCount=60;render();};
function arm(){clearInterval(timer);if(settings.auto)timer=setInterval(()=>{if(!document.hidden)load();},60000);}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&settings.auto&&loadedOnce)load();});
render();load();arm();locate(false);
