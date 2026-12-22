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
  {name:'광화문 조립대', desc:'광화문 조립', href:'../gwanghwamun/web/app.html', icon:'gate', cat:'play'},
  {name:'구독 갱신일 관리', desc:'갱신일 챙기기', href:'../subscription-renewal-manager/', icon:'calendar', cat:'life'},
  {name:'바둑 학습', desc:'단계별 공부', href:'../baduk-learning/', icon:'go', cat:'game'},
  {name:'무한매수법·동파법 비교', desc:'투자 전략 비교', href:'../infinite-buying-dongpa-lab/', icon:'chart', cat:'study'},
  {name:'하늘박물관', desc:'항공 박물관', href:'../aviation-museum/', icon:'plane', cat:'play'},
  {name:'스도쿠 대결', desc:'혼자·둘이 대결', href:'../sudoku-duel/', icon:'sudoku', cat:'game'},
  {name:'미로탈출', desc:'유아용 미로', href:'../maze-escape/', icon:'maze', cat:'game'},
  {name:'타로', desc:'카드 해석 보기', href:'../tarot/', icon:'tarot', cat:'play'},
  {name:'발음 섀도잉', desc:'US·UK 발음 연습', href:'../pronunciation-shadowing/', icon:'mic', cat:'study'},
  {name:'장기 학습', desc:'단계별 공부', href:'../janggi-learning/', icon:'janggi', cat:'game'},
  {name:'체스 학습', desc:'단계별 공부', href:'../chess-learning/', icon:'chess', cat:'game'},
  {name:'재료 요리 추천', desc:'재료로 요리 찾기', href:'../recipe-by-ingredients/', icon:'recipe', cat:'life'},
  {name:'홈배틀 AR', desc:'카메라로 대결', href:'../ar-home-battle/', icon:'arbattle', cat:'game'},
  {name:'서울 공영주차장', desc:'잔여석 확인', href:'../seoul-parking/', icon:'parking', cat:'life'},
  {name:'틀린그림찾기', desc:'유아·어른 20단계', href:'../spot-difference/', icon:'spot', cat:'game'},
  {name:'backend 산출물 차이', desc:'native·autosar', href:'../backend-artifacts/', icon:'backend', cat:'study'}
];
function appsInCategory(id){ return APPS.filter(a=>a.cat===id); }
function appByName(name){ return APPS.find(a=>a.name===name); }
function categoryById(id){ return CATEGORIES.find(c=>c.id===id); }

/* 하나의 벌집: 앱 18칸 + 카테고리 제목 4칸 = 22칸이 변을 맞대어 이어진다.
   카테고리 제목 칸은 자기 카테고리 앱들 사이에 끼어 있고, 같은 카테고리
   칸끼리는 서로 붙어 한 덩어리를 이룬다. 빈 칸은 없다.
   좌표는 odd-r 오프셋(col,row): x = 칸너비*(col + 홀수 행이면 0.5),
   y = 행간격*row, 행간격 = 칸높이*3/4, 칸높이 = 칸너비*2/√3.
   넓은 화면은 5.5칸 너비, 폰은 3.5칸 너비 세로형으로 같은 22칸을 재배열한다. */
function catCell(id, col, row){ return {kind:'cat', cat:id, col, row}; }
function appCell(name, col, row){ return {kind:'app', name, cat:appByName(name).cat, col, row}; }
const LAYOUTS = {
  wide: [
    catCell('game',1,0), appCell('바둑 학습',2,0), appCell('장기 학습',3,0), appCell('가나다 블록',4,0),
    appCell('체스 학습',0,1), appCell('스도쿠 대결',1,1), appCell('미로탈출',2,1), catCell('play',3,1), appCell('롤플레이',4,1),
    appCell('틀린그림찾기',0,2), appCell('홈배틀 AR',1,2), appCell('타로',2,2), appCell('광화문 조립대',3,2), appCell('하늘박물관',4,2),
    appCell('구독 갱신일 관리',0,3), catCell('life',1,3), appCell('무한매수법·동파법 비교',2,3), appCell('발음 섀도잉',3,3),
    appCell('재료 요리 추천',0,4), appCell('서울 공영주차장',1,4), catCell('study',2,4), appCell('backend 산출물 차이',3,4)
  ],
  tall: [
    appCell('바둑 학습',0,0), catCell('game',1,0), appCell('장기 학습',2,0),
    appCell('체스 학습',0,1), appCell('스도쿠 대결',1,1), appCell('미로탈출',2,1),
    appCell('틀린그림찾기',0,2), appCell('홈배틀 AR',1,2), appCell('가나다 블록',2,2),
    appCell('롤플레이',0,3), catCell('play',1,3), appCell('광화문 조립대',2,3),
    appCell('구독 갱신일 관리',0,4), appCell('하늘박물관',1,4), appCell('타로',2,4),
    appCell('재료 요리 추천',0,5), catCell('life',1,5), appCell('서울 공영주차장',2,5),
    appCell('발음 섀도잉',0,6), catCell('study',1,6), appCell('무한매수법·동파법 비교',2,6),
    appCell('backend 산출물 차이',1,7)
  ]
};
const LAYOUT_UNITS = {wide:5.5, tall:3.5}; // 벌집 전체 너비(칸 단위)
function layoutNameForInner(innerWidth){ return innerWidth >= 620 ? 'wide' : 'tall'; }
function cellSizeForInner(innerWidth, layoutName){
  const units = LAYOUT_UNITS[layoutName];
  let cell = Math.floor(innerWidth / units);
  cell = Math.min(layoutName === 'wide' ? 168 : 132, cell);
  cell -= cell % 2;
  return {cell: Math.max(72, cell), gap: 3};
}
/* odd-r 오프셋 이웃 칸: 짝수 행과 홀수 행에서 대각 이웃이 다르다. */
function neighborCoords(col, row){
  return row % 2 === 0
    ? [[col+1,row],[col-1,row],[col-1,row-1],[col,row-1],[col-1,row+1],[col,row+1]]
    : [[col+1,row],[col-1,row],[col,row-1],[col+1,row-1],[col,row+1],[col+1,row+1]];
}
function layoutHive(layoutName, cell, gap){
  const cells = LAYOUTS[layoutName];
  const hexH = Math.round(cell*2/Math.sqrt(3));
  const pitchY = Math.round(hexH*0.75);
  const renderW = cell - gap;
  const renderH = Math.round(renderW*2/Math.sqrt(3));
  const positions = cells.map(c=>{
    const x = Math.round(cell*(c.col + (c.row % 2 ? 0.5 : 0)));
    const y = pitchY*c.row;
    return {...c, x:x + gap/2, y:y + Math.round((hexH-renderH)/2),
      cx:x + cell/2, cy:y + hexH/2};
  });
  const rows = Math.max(...cells.map(c=>c.row)) + 1;
  return {positions, width:Math.round(cell*LAYOUT_UNITS[layoutName]),
    height:hexH + pitchY*(rows-1), hexH, renderW, renderH, pitchY, rows};
}
/* 칸 안에 아이콘+이름+설명이 잘리지 않고 들어가는지 추정한다.
   글자 너비: 한글 1em, 영문·숫자 0.55em, 공백 0.32em, 가운뎃점 0.35em.
   줄바꿈은 띄어쓰기와 가운뎃점 뒤에서만 일어난다고 본다(word-break:keep-all).
   각 줄은 그 줄 중심 높이에서 육각형이 허용하는 너비 안에 있어야 한다. */
function charWidthEm(ch){
  if(ch === ' ') return 0.32;
  if(ch === '·') return 0.35;
  if(/[A-Za-z0-9]/.test(ch)) return 0.55;
  return 1;
}
function textWidthPx(text, fontSize){
  return [...text].reduce((s,ch)=>s + charWidthEm(ch), 0) * fontSize;
}
function wrapLines(text, fontSize, maxWidth){
  const tokens = text.split(/(?<=[ ·])/).filter(Boolean);
  const lines = [];
  let cur = '';
  for(const t of tokens){
    const next = cur + t;
    if(cur && textWidthPx(next.trimEnd(), fontSize) > maxWidth){
      lines.push(cur.trimEnd()); cur = t.trimStart();
    } else cur = next;
  }
  if(cur.trim()) lines.push(cur.trim());
  return lines;
}
function fontSizes(cell){
  return {
    name: Math.min(16, Math.max(11, cell*0.115)),
    desc: Math.min(13, Math.max(10, cell*0.095)),
    icon: Math.min(40, Math.max(20, cell*0.26)),
    catTitle: Math.min(24, Math.max(15, cell*0.16))
  };
}
/* 중심에서 dy만큼 떨어진 높이에서 육각형 안쪽 너비 */
function hexWidthAt(cell, dy){
  const H = cell*2/Math.sqrt(3);
  const a = Math.abs(dy);
  if(a <= H/4) return cell;
  if(a >= H/2) return 0;
  return cell * (H/2 - a) / (H/4);
}
function cellTextFit(app, cell){
  const fs = fontSizes(cell);
  const innerW = cell*0.80;
  const nameLines = wrapLines(app.name, fs.name, innerW);
  const descLines = wrapLines(app.desc, fs.desc, innerW);
  const nameH = nameLines.length * fs.name * 1.18;
  const descH = descLines.length * fs.desc * 1.2;
  const totalH = fs.icon + 4 + nameH + 3 + descH;
  const H = cell*2/Math.sqrt(3);
  const top = -totalH/2;
  const lines = [];
  nameLines.forEach((t,i)=>lines.push({text:t, size:fs.name,
    dy:top + fs.icon + 4 + fs.name*1.18*(i+0.5)}));
  descLines.forEach((t,i)=>lines.push({text:t, size:fs.desc,
    dy:top + fs.icon + 4 + nameH + 3 + fs.desc*1.2*(i+0.5)}));
  const iconDy = top + fs.icon/2;
  const fits = nameLines.length <= 2 && descLines.length <= 2 &&
    totalH <= H - 6 &&
    fs.icon <= hexWidthAt(cell, iconDy) - 4 &&
    lines.every(l=>textWidthPx(l.text, l.size) <= Math.min(innerW, hexWidthAt(cell, l.dy) - 4));
  return {fits, nameLines, descLines, totalH, hexH:H, fs};
}
/* 검색은 대소문자·띄어쓰기·중점 차이를 무시한다. */
function normalizeSearch(s){ return String(s||'').toLowerCase().replace(/[\s·]+/g,''); }
function matchesQuery(app, query){
  const q = normalizeSearch(query);
  if(!q) return true;
  const cat = categoryById(app.cat);
  return normalizeSearch(app.name).includes(q) || normalizeSearch(app.desc).includes(q) ||
    (cat ? normalizeSearch(cat.name).includes(q) : false);
}
function filterApps(query){ return APPS.filter(a=>matchesQuery(a, query)); }

function render(){
  const query = document.getElementById('search').value;
  const searching = normalizeSearch(query).length > 0;
  const box = document.getElementById('hive');
  box.textContent = '';
  const noHits = filterApps(query).length === 0;
  document.getElementById('empty').hidden = !noHits;
  box.hidden = noHits;
  if(noHits) return;
  const main = document.querySelector('main');
  const inner = Math.max(260, main.clientWidth);
  const layoutName = layoutNameForInner(inner);
  const size = cellSizeForInner(inner, layoutName);
  const layout = layoutHive(layoutName, size.cell, size.gap);
  box.style.width = layout.width + 'px';
  box.style.height = layout.height + 'px';
  box.style.setProperty('--cell', size.cell + 'px');
  box.dataset.layout = layoutName;
  const catHits = {};
  for(const cat of CATEGORIES)
    catHits[cat.id] = appsInCategory(cat.id).filter(a=>matchesQuery(a, query)).length;
  for(const pos of layout.positions){
    const el = document.createElement(pos.kind === 'app' ? 'a' : 'div');
    el.style.left = pos.x + 'px'; el.style.top = pos.y + 'px';
    el.style.width = layout.renderW + 'px'; el.style.height = layout.renderH + 'px';
    el.dataset.cat = pos.cat;
    if(pos.kind === 'cat'){
      const cat = categoryById(pos.cat);
      const count = appsInCategory(cat.id).length;
      el.className = 'hex cat-cell' + (searching && catHits[cat.id] === 0 ? ' dim' : '');
      el.setAttribute('role', 'heading');
      el.setAttribute('aria-level', '2');
      el.setAttribute('aria-label', cat.name + ' 카테고리, 앱 ' + count + '개');
      el.innerHTML = '<span class="cat-title"></span><span class="cat-count"></span>';
      el.querySelector('.cat-title').textContent = cat.name;
      el.querySelector('.cat-count').textContent =
        searching ? catHits[cat.id] + ' / ' + count + '개' : '앱 ' + count + '개';
    } else {
      const a = appByName(pos.name);
      const hit = matchesQuery(a, query);
      el.className = 'hex' + (searching ? (hit ? ' hit' : ' dim') : '');
      el.href = a.href;
      el.setAttribute('aria-label', a.name + ' 열기 — ' + a.desc);
      if(searching && !hit) el.tabIndex = -1;
      el.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">' + ICONS[a.icon] + '</svg>' +
        '<span class="name"></span><span class="desc"></span>';
      el.querySelector('.name').textContent = a.name;
      el.querySelector('.desc').textContent = a.desc;
      el.title = a.name + ' — ' + a.desc;
    }
    box.appendChild(el);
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
if (typeof module !== 'undefined') module.exports = {APPS, ICONS, CATEGORIES, appsInCategory, appByName, categoryById, LAYOUTS, LAYOUT_UNITS, layoutNameForInner, cellSizeForInner, neighborCoords, layoutHive, charWidthEm, textWidthPx, wrapLines, fontSizes, hexWidthAt, cellTextFit, normalizeSearch, matchesQuery, filterApps};
