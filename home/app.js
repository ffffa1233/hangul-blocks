'use strict';
const ICONS = {
  blocks:'<rect x="7" y="24" width="15" height="15" rx="2"/><rect x="26" y="24" width="15" height="15" rx="2"/><rect x="16" y="7" width="15" height="15" rx="2"/><path d="M12 31h5M31 31h5M21 14h5"/>',
  masks:'<path d="M8 12c6-3 12-3 16 0v10c0 8-4 13-8 13S8 30 8 22z"/><path d="M26 10c5-2 10-2 14 1v9c0 7-3 11-7 11"/><circle cx="14" cy="19" r="1.6"/><circle cx="20" cy="19" r="1.6"/><path d="M13 27c2 2 5 2 7 0"/>',
  gate:'<path d="M5 14c8-4 30-4 38 0l-3 5H8z"/><path d="M10 19v20M38 19v20M18 39V26h12v13"/><path d="M6 39h36"/>',
  calendar:'<rect x="7" y="10" width="34" height="31" rx="3"/><path d="M7 19h34M15 6v8M33 6v8"/><path d="M15 27l4 4 7-8"/>',
  go:'<circle cx="24" cy="24" r="17"/><path d="M13 13h22M13 24h22M13 35h22M13 13v22M24 13v22M35 13v22"/><circle cx="24" cy="24" r="4" fill="currentColor" stroke="none"/>',
  chart:'<path d="M7 40h34M10 34l9-11 7 6 12-15"/><path d="M31 14h7v7"/>',
  plane:'<path d="M42 24L8 38l6-14-6-14z"/><path d="M14 24h28M20 31l4 8"/>',
  sudoku:'<rect x="8" y="8" width="32" height="32" rx="2"/><path d="M19 8v32M29 8v32M8 19h32M8 29h32"/><path d="M13 13h1M24 24h1M34 34h1" stroke-width="3"/>',
  maze:'<path d="M8 8h32v32H8zM8 18h20M18 28h22M28 18v10M18 28v12"/><circle cx="13" cy="13" r="2.4" fill="currentColor" stroke="none"/><path d="M35 35l5-5M40 35l-5-5"/>',
  tarot:'<rect x="13" y="6" width="22" height="36" rx="3"/><path d="M24 14l2.2 5.8L32 22l-5.8 2.2L24 30l-2.2-5.8L16 22l5.8-2.2z"/><circle cx="24" cy="22" r="2"/>',
  mic:'<rect x="19" y="5" width="10" height="22" rx="5"/><path d="M13 21a11 11 0 0 0 22 0M24 32v9M16 41h16"/>',
  janggi:'<path d="M17 7h14l7 7v20l-7 7H17l-7-7V14z"/><circle cx="24" cy="24" r="10"/><path d="M19 19h10M24 19v10M19 29h10M20 24h8"/>',
  chess:'<path d="M31 41H15l1-7c-4-3-5-8-3-12l8-11c1 3 3 4 6 4l5-2-1 7c4 2 6 6 5 11l-2 10z"/><circle cx="24" cy="17" r="1.6" fill="currentColor" stroke="none"/><path d="M13 41h24"/>',
  recipe:'<path d="M17 6c-2 3 2 4 0 7M24 5c-2 3 2 4 0 7M31 6c-2 3 2 4 0 7"/><path d="M10 20h28l-2 18a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z"/><path d="M7 20h34M10 26H6a3 3 0 0 0 3 5h2M38 26h4a3 3 0 0 1-3 5h-2"/><circle cx="19" cy="32" r="2"/><circle cx="28" cy="32" r="2"/>',
  arbattle:'<path d="M8 22L24 8l16 14"/><path d="M12 20v20h24V20"/><circle cx="24" cy="29" r="7"/><path d="M24 18v6M24 34v6M13 29h6M29 29h6"/><circle cx="24" cy="29" r="1.6" fill="currentColor" stroke="none"/>',
  parking:'<rect x="8" y="6" width="32" height="36" rx="4"/><path d="M19 35V13h7a7 7 0 0 1 0 14h-7"/><path d="M13 40h22"/>',
  backend:'<path d="M24 6v10M24 16L12 26M24 16l12 10"/><rect x="6" y="26" width="12" height="14" rx="2"/><rect x="30" y="26" width="12" height="14" rx="2"/><circle cx="24" cy="8" r="3" fill="currentColor" stroke="none"/>',
  spot:'<rect x="5" y="10" width="16" height="24" rx="2"/><rect x="27" y="10" width="16" height="24" rx="2"/><circle cx="13" cy="18" r="3"/><path d="M7 31l5-6 4 4 3-3"/><circle cx="35" cy="18" r="3" fill="currentColor" stroke="none"/><path d="M29 31l5-6 4 4 3-3"/><circle cx="35" cy="27" r="1.8" fill="currentColor" stroke="none"/>'
};
const CATEGORIES = [
  {id:'game', name:'게임', accent:'#7fb0cc'},
  {id:'play', name:'놀이·체험', accent:'#c9a86a'},
  {id:'life', name:'생활', accent:'#8fbc94'},
  {id:'study', name:'공부·도구', accent:'#b49ac9'}
];
const APPS = [
  {name:'가나다 블록', desc:'한글 블록 놀이', href:'../', icon:'blocks', cat:'play'},
  {name:'롤플레이', desc:'역할극 놀이', href:'../roleplay.html', icon:'masks', cat:'play'},
  {name:'광화문 조립대', desc:'광화문 조립하기', href:'../gwanghwamun/web/app.html', icon:'gate', cat:'play'},
  {name:'구독 갱신일 관리', desc:'갱신일 놓치지 않기', href:'../subscription-renewal-manager/', icon:'calendar', cat:'life'},
  {name:'바둑 학습', desc:'단계별 바둑 공부', href:'../baduk-learning/', icon:'go', cat:'game'},
  {name:'무한매수법·동파법 비교', desc:'투자 전략 비교', href:'../infinite-buying-dongpa-lab/', icon:'chart', cat:'study'},
  {name:'하늘박물관', desc:'항공 박물관 체험', href:'../aviation-museum/', icon:'plane', cat:'play'},
  {name:'스도쿠 대결', desc:'혼자·둘이 대결', href:'../sudoku-duel/', icon:'sudoku', cat:'game'},
  {name:'미로탈출', desc:'유아용 미로 놀이', href:'../maze-escape/', icon:'maze', cat:'game'},
  {name:'타로', desc:'카드 뽑고 해석 보기', href:'../tarot/', icon:'tarot', cat:'play'},
  {name:'발음 섀도잉', desc:'US·UK 발음 연습', href:'../pronunciation-shadowing/', icon:'mic', cat:'study'},
  {name:'장기 학습', desc:'단계별 장기 공부', href:'../janggi-learning/', icon:'janggi', cat:'game'},
  {name:'체스 학습', desc:'단계별 체스 공부', href:'../chess-learning/', icon:'chess', cat:'game'},
  {name:'재료 요리 추천', desc:'있는 재료로 요리 찾기', href:'../recipe-by-ingredients/', icon:'recipe', cat:'life'},
  {name:'홈배틀 AR', desc:'집에서 카메라로 대결', href:'../ar-home-battle/', icon:'arbattle', cat:'game'},
  {name:'서울 공영주차장', desc:'잔여석 확인하기', href:'../seoul-parking/', icon:'parking', cat:'life'},
  {name:'틀린그림찾기', desc:'유아·어른 스테이지 20', href:'../spot-difference/', icon:'spot', cat:'game'},
  {name:'backend 산출물 차이', desc:'native·autosar 빌드 문서', href:'../backend-artifacts/', icon:'backend', cat:'study'}
];
function appsInCategory(id){ return APPS.filter(a=>a.cat===id); }
/* 카테고리 = 작은 육각형 7칸의 벌집 무리(중심 1칸 + 둘레 6칸).
   칸끼리 변을 맞대어 모인 무리 자체가 큰 육각형 꽃 모양이 된다.
   앱이 7개보다 적으면 남는 칸은 옅은 빈 칸으로 남겨 무리 모양을 지킨다.
   빈 칸은 대칭 위치에 둔다: 5개면 좌우 끝 칸, 3개면 네 모서리 칸이 빈다.
   좌표는 정수 픽셀: 칸 너비 W(짝수), 높이 H=2W/√3, 행 간격 3H/4. */
const CELL_ORDER = ['tl','tr','l','c','r','bl','br']; // 읽기 순서
const FILLED_CELLS = {
  7:['tl','tr','l','c','r','bl','br'],
  5:['tl','tr','c','bl','br'],
  3:['l','c','r']
};
function filledCellsForCount(n){
  if(FILLED_CELLS[n]) return FILLED_CELLS[n].slice();
  return CELL_ORDER.slice(0, Math.min(7, n));
}
function hexSizeForInner(innerWidth){
  let hex = Math.floor(innerWidth/3); // 무리 너비 = 칸 3개
  hex = Math.min(144, hex); hex -= hex % 2;
  return {hex: Math.max(64, hex), gap: 3};
}
function layoutCluster(count, hex, gap){
  const height = Math.round(hex*2/Math.sqrt(3));
  const pitchY = Math.round(height*0.75);
  const cellPos = {
    tl:{x:hex/2, y:0}, tr:{x:hex*1.5, y:0},
    l:{x:0, y:pitchY}, c:{x:hex, y:pitchY}, r:{x:hex*2, y:pitchY},
    bl:{x:hex/2, y:pitchY*2}, br:{x:hex*1.5, y:pitchY*2}
  };
  const filled = filledCellsForCount(count);
  const renderW = hex - gap;
  const renderH = Math.round(renderW*2/Math.sqrt(3));
  let appIndex = 0;
  const positions = CELL_ORDER.map(id=>{
    const isFilled = filled.includes(id);
    return {id, filled:isFilled, index:isFilled ? appIndex++ : -1,
      x:cellPos[id].x + gap/2, y:cellPos[id].y + Math.round((height-renderH)/2),
      cx:cellPos[id].x + hex/2, cy:cellPos[id].y + height/2};
  });
  return {positions, width:hex*3, height:height + pitchY*2,
          hexHeight:height, renderW, renderH, pitchY};
}
/* 검색은 대소문자·띄어쓰기·중점 차이를 무시한다. */
function normalizeSearch(s){ return String(s||'').toLowerCase().replace(/[\s·]+/g,''); }
function matchesQuery(app, query){
  const q = normalizeSearch(query);
  if(!q) return true;
  const cat = CATEGORIES.find(c=>c.id===app.cat);
  return normalizeSearch(app.name).includes(q) || normalizeSearch(app.desc).includes(q) ||
    (cat ? normalizeSearch(cat.name).includes(q) : false);
}
function filterApps(query){ return APPS.filter(a=>matchesQuery(a, query)); }

function render(){
  const query = document.getElementById('search').value;
  const searching = normalizeSearch(query).length > 0;
  const box = document.getElementById('categories');
  box.textContent = '';
  const noHits = filterApps(query).length === 0;
  document.getElementById('empty').hidden = !noHits;
  box.hidden = noHits;
  for(const cat of CATEGORIES){
    const apps = appsInCategory(cat.id);
    const hits = apps.filter(a=>matchesQuery(a, query)).length;
    const sec = document.createElement('section');
    sec.className = 'category' + (searching && hits===0 ? ' dim' : '');
    sec.dataset.cat = cat.id;
    sec.setAttribute('aria-label', cat.name + ' 카테고리, 앱 ' + apps.length + '개');
    sec.innerHTML =
      '<div class="cat-head"><h2></h2><span class="count"></span></div>' +
      '<div class="cluster"></div>';
    sec.querySelector('h2').textContent = cat.name;
    sec.querySelector('.count').textContent = searching ? hits + ' / ' + apps.length : apps.length + '개';
    box.appendChild(sec);
    const cluster = sec.querySelector('.cluster');
    const cs = getComputedStyle(sec);
    const inner = Math.max(200, sec.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    const size = hexSizeForInner(inner);
    const layout = layoutCluster(apps.length, size.hex, size.gap);
    cluster.style.width = layout.width + 'px';
    cluster.style.height = layout.height + 'px';
    cluster.style.setProperty('--hex', size.hex + 'px');
    for(const pos of layout.positions){
      if(!pos.filled){
        const empty = document.createElement('div');
        empty.className = 'hex empty-cell';
        empty.setAttribute('aria-hidden', 'true');
        empty.style.left = pos.x + 'px'; empty.style.top = pos.y + 'px';
        empty.style.width = layout.renderW + 'px'; empty.style.height = layout.renderH + 'px';
        cluster.appendChild(empty);
        continue;
      }
      const a = apps[pos.index];
      const hit = matchesQuery(a, query);
      const el = document.createElement('a');
      el.className = 'hex' + (searching ? (hit ? ' hit' : ' dim') : '');
      el.href = a.href;
      el.style.left = pos.x + 'px'; el.style.top = pos.y + 'px';
      el.style.width = layout.renderW + 'px'; el.style.height = layout.renderH + 'px';
      el.setAttribute('aria-label', a.name + ' 열기');
      if(searching && !hit) el.tabIndex = -1;
      el.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">' + ICONS[a.icon] + '</svg>' +
        '<span class="name"></span>';
      el.querySelector('.name').textContent = a.name;
      el.title = a.name + ' — ' + a.desc;
      cluster.appendChild(el);
    }
  }
}
function setTheme(light, save){
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  if(save){ try{ localStorage.setItem('home-theme', light ? 'light' : 'dark'); }catch(e){} }
  const btn = document.getElementById('theme');
  btn.textContent = light ? '어둡게' : '밝게';
  btn.setAttribute('aria-label', light ? '어두운 화면으로 바꾸기' : '밝은 화면으로 바꾸기');
}
if (typeof document !== 'undefined'){
  document.getElementById('search').addEventListener('input', render);
  let t, lastWidth = window.innerWidth;
  window.addEventListener('resize', ()=>{
    if(window.innerWidth === lastWidth) return; // 주소창 접힘 등 높이만 바뀐 경우
    lastWidth = window.innerWidth;
    clearTimeout(t); t=setTimeout(render, 120);
  });
  document.getElementById('theme').addEventListener('click', ()=>{
    setTheme(document.documentElement.dataset.theme !== 'light', true);
  });
  let savedTheme = null;
  try{ savedTheme = localStorage.getItem('home-theme'); }catch(e){}
  setTheme(savedTheme ? savedTheme === 'light'
    : !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches));
  render();
}
if (typeof module !== 'undefined') module.exports = {APPS, ICONS, CATEGORIES, appsInCategory, CELL_ORDER, filledCellsForCount, hexSizeForInner, layoutCluster, normalizeSearch, matchesQuery, filterApps};
