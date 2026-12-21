'use strict';
const ICONS = {
  blocks:'<rect x="7" y="24" width="15" height="15" rx="2"/><rect x="26" y="24" width="15" height="15" rx="2"/><rect x="16" y="7" width="15" height="15" rx="2"/><path d="M12 31h5M31 31h5M21 14h5"/>',
  masks:'<path d="M8 12c6-3 12-3 16 0v10c0 8-4 13-8 13S8 30 8 22z"/><path d="M26 10c5-2 10-2 14 1v9c0 7-3 11-7 11"/><circle cx="14" cy="19" r="1.6"/><circle cx="20" cy="19" r="1.6"/><path d="M13 27c2 2 5 2 7 0"/>',
  gate:'<path d="M5 14c8-4 30-4 38 0l-3 5H8z"/><path d="M10 19v20M38 19v20M18 39V26h12v13"/><path d="M6 39h36"/>',
  calendar:'<rect x="7" y="10" width="34" height="31" rx="3"/><path d="M7 19h34M15 6v8M33 6v8"/><path d="M15 27l4 4 7-8"/>',
  go:'<circle cx="24" cy="24" r="17"/><path d="M13 13h22M13 24h22M13 35h22M13 13v22M24 13v22M35 13v22"/><circle cx="24" cy="24" r="4" fill="#ffe9a8"/>',
  chart:'<path d="M7 40h34M10 34l9-11 7 6 12-15"/><path d="M31 14h7v7"/>',
  plane:'<path d="M42 24L8 38l6-14-6-14z"/><path d="M14 24h28M20 31l4 8"/>',
  sudoku:'<rect x="8" y="8" width="32" height="32" rx="2"/><path d="M19 8v32M29 8v32M8 19h32M8 29h32"/><path d="M13 13h1M24 24h1M34 34h1" stroke-width="3"/>',
  maze:'<path d="M8 8h32v32H8zM8 18h20M18 28h22M28 18v10M18 28v12"/><circle cx="13" cy="13" r="2.4" fill="#ffe9a8"/><path d="M35 35l5-5M40 35l-5-5"/>',
  tarot:'<rect x="13" y="6" width="22" height="36" rx="3"/><path d="M24 14l2.2 5.8L32 22l-5.8 2.2L24 30l-2.2-5.8L16 22l5.8-2.2z"/><circle cx="24" cy="22" r="2"/>',
  mic:'<rect x="19" y="5" width="10" height="22" rx="5"/><path d="M13 21a11 11 0 0 0 22 0M24 32v9M16 41h16"/>',
  janggi:'<path d="M17 7h14l7 7v20l-7 7H17l-7-7V14z"/><circle cx="24" cy="24" r="10"/><path d="M19 19h10M24 19v10M19 29h10M20 24h8"/>',
  chess:'<path d="M31 41H15l1-7c-4-3-5-8-3-12l8-11c1 3 3 4 6 4l5-2-1 7c4 2 6 6 5 11l-2 10z"/><circle cx="24" cy="17" r="1.6" fill="#ffe9a8"/><path d="M13 41h24"/>',
  recipe:'<path d="M17 6c-2 3 2 4 0 7M24 5c-2 3 2 4 0 7M31 6c-2 3 2 4 0 7"/><path d="M10 20h28l-2 18a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z"/><path d="M7 20h34M10 26H6a3 3 0 0 0 3 5h2M38 26h4a3 3 0 0 1-3 5h-2"/><circle cx="19" cy="32" r="2"/><circle cx="28" cy="32" r="2"/>',
  arbattle:'<path d="M8 22L24 8l16 14"/><path d="M12 20v20h24V20"/><circle cx="24" cy="29" r="7"/><path d="M24 18v6M24 34v6M13 29h6M29 29h6"/><circle cx="24" cy="29" r="1.6" fill="#ffe9a8"/>',
  parking:'<rect x="8" y="6" width="32" height="36" rx="4"/><path d="M19 35V13h7a7 7 0 0 1 0 14h-7"/><path d="M13 40h22"/>',
  backend:'<path d="M24 6v10M24 16L12 26M24 16l12 10"/><rect x="6" y="26" width="12" height="14" rx="2"/><rect x="30" y="26" width="12" height="14" rx="2"/><circle cx="24" cy="8" r="3" fill="#ffe9a8"/>',
  spot:'<rect x="5" y="10" width="16" height="24" rx="2"/><rect x="27" y="10" width="16" height="24" rx="2"/><circle cx="13" cy="18" r="3"/><path d="M7 31l5-6 4 4 3-3"/><circle cx="35" cy="18" r="3" fill="#ffe9a8"/><path d="M29 31l5-6 4 4 3-3"/><circle cx="35" cy="27" r="1.8" fill="#ffe9a8"/>'
};
const APPS = [
  {name:'가나다 블록', desc:'한글 블록 놀이', href:'../', icon:'blocks', c1:'#2563eb', c2:'#1e3a8a'},
  {name:'롤플레이', desc:'역할극 놀이', href:'../roleplay.html', icon:'masks', c1:'#9333ea', c2:'#581c87'},
  {name:'광화문 조립대', desc:'광화문 조립하기', href:'../gwanghwamun/web/app.html', icon:'gate', c1:'#b45309', c2:'#78350f'},
  {name:'구독 갱신일 관리', desc:'갱신일 놓치지 않기', href:'../subscription-renewal-manager/', icon:'calendar', c1:'#0891b2', c2:'#164e63'},
  {name:'바둑 학습', desc:'단계별 바둑 공부', href:'../baduk-learning/', icon:'go', c1:'#475569', c2:'#1e293b'},
  {name:'무한매수법·동파법 비교', desc:'투자 전략 비교', href:'../infinite-buying-dongpa-lab/', icon:'chart', c1:'#059669', c2:'#064e3b'},
  {name:'하늘박물관', desc:'항공 박물관 체험', href:'../aviation-museum/', icon:'plane', c1:'#0284c7', c2:'#0c2d57'},
  {name:'스도쿠 대결', desc:'혼자·둘이 대결', href:'../sudoku-duel/', icon:'sudoku', c1:'#4f46e5', c2:'#312e81'},
  {name:'미로탈출', desc:'유아용 미로 놀이', href:'../maze-escape/', icon:'maze', c1:'#16a34a', c2:'#14532d'},
  {name:'타로', desc:'카드 뽑고 해석 보기', href:'../tarot/', icon:'tarot', c1:'#7c3aed', c2:'#2e1065'},
  {name:'발음 섀도잉', desc:'US·UK 발음 연습', href:'../pronunciation-shadowing/', icon:'mic', c1:'#db2777', c2:'#831843'},
  {name:'장기 학습', desc:'단계별 장기 공부', href:'../janggi-learning/', icon:'janggi', c1:'#b91c1c', c2:'#7f1d1d'},
  {name:'체스 학습', desc:'단계별 체스 공부', href:'../chess-learning/', icon:'chess', c1:'#0f766e', c2:'#042f2e'},
  {name:'재료 요리 추천', desc:'있는 재료로 요리 찾기', href:'../recipe-by-ingredients/', icon:'recipe', c1:'#ea580c', c2:'#7c2d12'},
  {name:'홈배틀 AR', desc:'집에서 카메라로 대결', href:'../ar-home-battle/', icon:'arbattle', c1:'#dc2626', c2:'#450a0a'},
  {name:'서울 공영주차장', desc:'잔여석 확인하기', href:'../seoul-parking/', icon:'parking', c1:'#2563eb', c2:'#172554'},
  {name:'틀린그림찾기', desc:'유아·어른 스테이지 20', href:'../spot-difference/', icon:'spot', c1:'#881337', c2:'#4c0519'},
  {name:'backend 산출물 차이', desc:'native·autosar 빌드 문서', href:'../backend-artifacts/', icon:'backend', c1:'#334155', c2:'#0f172a'}
];
/* 5열은 너비 900부터 타일 164px로 들어가고, 4열은 680부터 150px로 들어간다.
   예전 기준(1100/760)은 740·1024 같은 너비에서 열이 적어 세로로 길게 늘어졌다. */
function columnsForWidth(w){ return w >= 900 ? 5 : w >= 680 ? 4 : 3; }
/* 브라우저마다 다른 소수점 반올림을 피하려고 모든 배치를 정수 픽셀로 계산한다.
   너비와 간격을 짝수로 맞추면 어긋난 행의 반 칸 이동도 정수가 된다. */
function hexSizeForWidth(w){
  const cols=columnsForWidth(w);
  const gap=w<760?8:10;
  const cap=cols===5?168:cols===4?150:176;
  const avail=Math.max(0,Math.min(w,980)-32);
  let hex=Math.min(cap,Math.floor((avail-(cols-1)*gap)/cols));
  hex-=hex%2;
  return {cols,gap,hex:Math.max(64,hex)};
}
function layoutHoneycomb(count,cols,hex,gap){
  const height=Math.round(hex*2/Math.sqrt(3));
  const pitchX=hex+gap;
  const pitchY=Math.round(height*0.75+gap*0.8660254);
  const rows=chunkRows(Array.from({length:count},(_,i)=>i),cols);
  const positions=[]; let width=0;
  rows.forEach((row,r)=>{
    const offset=r%2?(pitchX/2):0;
    row.forEach((index,c)=>{
      const x=offset+c*pitchX, y=r*pitchY;
      positions.push({index,row:r,col:c,x,y});
      width=Math.max(width,x+hex);
    });
  });
  return {positions,width,height:count?height+(rows.length-1)*pitchY:0,hexHeight:height,pitchX,pitchY};
}
function chunkRows(apps, cols){
  const rows=[]; let i=0, flip=false;
  while(i<apps.length){
    const n = flip ? Math.max(1,cols-1) : cols;
    rows.push(apps.slice(i,i+n)); i+=n; flip=!flip;
  }
  return rows;
}
/* 검색은 대소문자·띄어쓰기·중점 차이를 무시한다. 설명의 'US·UK'를 'us'로 쳐도,
   '바둑학습'처럼 붙여 쳐도 찾을 수 있어야 한다. */
function normalizeSearch(s){ return String(s||'').toLowerCase().replace(/[\s·]+/g,''); }
function filterApps(query){
  const q=normalizeSearch(query);
  if(!q) return APPS.slice();
  return APPS.filter(a=>normalizeSearch(a.name).includes(q)||normalizeSearch(a.desc).includes(q));
}
function render(){
  const list=filterApps(document.getElementById('search').value);
  const box=document.getElementById('honeycomb');
  box.textContent='';
  document.getElementById('empty').hidden=list.length>0;
  const size=hexSizeForWidth(document.documentElement.clientWidth||window.innerWidth);
  const layout=layoutHoneycomb(list.length,size.cols,size.hex,size.gap);
  box.style.width=layout.width+'px';
  box.style.height=layout.height+'px';
  box.style.setProperty('--hex',size.hex+'px');
  for(const pos of layout.positions){
    const a=list[pos.index];
    const el=document.createElement('a');
    el.className='hex'; el.href=a.href;
    el.style.left=pos.x+'px'; el.style.top=pos.y+'px';
    el.style.width=size.hex+'px'; el.style.height=layout.hexHeight+'px';
    el.style.setProperty('--c1',a.c1); el.style.setProperty('--c2',a.c2);
    el.setAttribute('aria-label', a.name+' 열기');
    el.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true">'+ICONS[a.icon]+'</svg>'
      +'<span class="name"></span><span class="desc"></span>';
    el.querySelector('.name').textContent=a.name;
    el.querySelector('.desc').textContent=a.desc;
    box.appendChild(el);
  }
}
if (typeof document!=='undefined'){
  document.getElementById('search').addEventListener('input',render);
  let t; window.addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(render,120);});
  render();
}
if (typeof module!=='undefined') module.exports={APPS,ICONS,columnsForWidth,chunkRows,hexSizeForWidth,layoutHoneycomb,normalizeSearch,filterApps};
