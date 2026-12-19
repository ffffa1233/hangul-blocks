const $=id=>document.getElementById(id);
let settings;try{settings=sanitizeSettings(JSON.parse(localStorage.getItem('seoul-parking')||'{}'));}catch{settings=sanitizeSettings({});}
let favs=new Set(settings.favs),rows=[],pos=null,favOnly=false,live=false,timer=null;
function save(){settings.favs=[...favs];try{localStorage.setItem('seoul-parking',JSON.stringify(settings));}catch{}}
function banner(msg,isLive){const b=$('banner');b.textContent=msg;b.className=isLive?'live':'';}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function render(){
  const gus=['전체',...new Set(rows.map(p=>p.gu))].sort((a,b)=>a==='전체'?-1:b==='전체'?1:a.localeCompare(b,'ko'));
  const cur=$('gu').value||'전체';
  $('gu').innerHTML=gus.map(g=>`<option${g===cur?' selected':''}>${esc(g)}</option>`).join('');
  const list=filterSort(rows,{q:$('q').value.trim(),gu:cur,sort:$('sort').value,favOnly,favs,pos});
  $('meta').textContent=`${list.length}곳 표시 중 · ${live?'실시간 데이터':'샘플 데이터'}${rows[0]?.updated?` · 기준 ${rows[0].updated}`:''}`;
  $('list').innerHTML=list.map(p=>{const st=statusOf(p);const pct=p.total?Math.round(p.remaining/p.total*100):0;
    const q=encodeURIComponent(p.name+' '+p.addr);
    return `<article class="card"><button class="fav${favs.has(p.cd)?' on':''}" data-fav="${esc(p.cd)}" aria-label="즐겨찾기">${favs.has(p.cd)?'★':'☆'}</button>
    <h2>${esc(p.name)}</h2><p class="addr">${esc(p.addr)} · ${esc(p.type)}${p.dist!=null?` · ${p.dist.toFixed(1)}km`:''}</p>
    <div class="remain"><b>${p.remaining}</b><span>대 남음 / 전체 ${p.total}대</span><span class="badge ${st.key}">${st.label}</span></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <div class="info">현재 ${p.now}대 주차 중 · ${esc(p.pay)}<br>${esc(feeText(p))}<br>
    평일 ${fmtTime(p.wdOpen)}~${fmtTime(p.wdClose)} · 주말 ${fmtTime(p.weOpen)}~${fmtTime(p.weClose)}${p.tel?`<br>${esc(p.tel)}`:''}</div>
    <div class="actions"><a target="_blank" rel="noopener" href="https://map.naver.com/p/search/${q}">네이버 지도</a>
    <a target="_blank" rel="noopener" href="https://map.kakao.com/?q=${q}">카카오맵</a></div></article>`;}).join('')
    ||'<p>조건에 맞는 주차장이 없어요.</p>';
  document.querySelectorAll('[data-fav]').forEach(b=>b.onclick=()=>{const cd=b.dataset.fav;favs.has(cd)?favs.delete(cd):favs.add(cd);save();render();});
}
async function fetchAllDirect(key){
  const rows=[];let start=1;
  while(true){const r=await fetch(`http://openapi.seoul.go.kr:8088/${encodeURIComponent(key)}/json/GetParkingInfo/${start}/${start+999}/`);
    if(!r.ok)throw new Error('HTTP '+r.status);const d=await r.json();const g=d.GetParkingInfo;
    if(!g||g.RESULT?.CODE!=='INFO-000')throw new Error(g?.RESULT?.MESSAGE||'응답 오류');
    rows.push(...(g.row||[]));if(rows.length>=(g.list_total_count||0)||!(g.row||[]).length)break;start+=1000;}
  return rows;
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
    if(raw&&raw.length){rows=raw.map(normalizeRow);live=true;
      banner(`실시간 데이터 ${rows.length}곳을 불러왔어요. 잔여석은 최대 약 20분 전 기준일 수 있어요.`,true);render();return;}
    throw new Error('연결 설정 없음');
  }catch(e){
    rows=DEMO_ROWS.map(normalizeRow);live=false;
    banner(`지금은 샘플 데이터예요 (${DEMO_TS} 기준, 5곳). 실시간으로 보려면 아래 “실시간 데이터 연결 설정”을 따라 인증키와 서버를 연결하세요. (${e.message})`);
    render();
  }
}
$('server').value=settings.server;$('key').value=settings.key;$('auto').checked=settings.auto;
$('save').onclick=()=>{settings.server=$('server').value.trim();settings.key=$('key').value.trim();settings.auto=$('auto').checked;save();load();arm();};
$('refresh').onclick=load;
['q','gu','sort'].forEach(id=>$(id).addEventListener('input',render));
$('favOnly').onclick=()=>{favOnly=!favOnly;$('favOnly').setAttribute('aria-pressed',favOnly);render();};
$('locate').onclick=()=>{
  if(!navigator.geolocation){banner('이 기기에서는 위치를 쓸 수 없어요.');return;}
  navigator.geolocation.getCurrentPosition(p=>{pos={lat:p.coords.latitude,lot:p.coords.longitude};
    $('sort').value='near';banner(rows.some(r=>r.lat)?'내 위치에서 가까운 순으로 정렬했어요.':'위치를 받았지만 주차장 좌표가 데이터에 없어 거리 정렬이 제한돼요. 지도 링크로 확인하세요.',live);render();},
    ()=>banner('위치 권한이 거부됐어요. 브라우저 설정에서 허용하면 가까운 순 정렬을 쓸 수 있어요.'));
};
function arm(){clearInterval(timer);if(settings.auto)timer=setInterval(load,60000);}
load();arm();
