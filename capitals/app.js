'use strict';
/* 세계 수도 모음 — COUNTRIES는 data.js */
const CONTINENTS = ['아시아','유럽','아프리카','북아메리카','남아메리카','오세아니아'];
const STORE_KEY = 'capitals-progress-v1';
const $app = document.getElementById('app');

function defaultState(){ return {done:{}, fav:{}, wrong:{}, last:null, theme:null}; }
function sanitize(raw){
  const s = defaultState();
  if(!raw || typeof raw !== 'object') return s;
  for(const k of ['done','fav','wrong']){
    if(raw[k] && typeof raw[k] === 'object'){
      for(const code of Object.keys(raw[k])){
        if(COUNTRIES.some(c=>c.code===code)) s[k][code] = k==='wrong' ? Math.max(0, raw[k][code]|0) : true;
      }
    }
  }
  if(typeof raw.last === 'string' && COUNTRIES.some(c=>c.code===raw.last)) s.last = raw.last;
  if(raw.theme === 'dark' || raw.theme === 'light') s.theme = raw.theme;
  return s;
}
let state = (()=>{ try{ return sanitize(JSON.parse(localStorage.getItem(STORE_KEY))); }catch(e){ return defaultState(); } })();
function save(){ try{ localStorage.setItem(STORE_KEY, JSON.stringify(state)); }catch(e){} }
function byCode(code){ return COUNTRIES.find(c=>c.code===code); }
function esc(s){ return String(s).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
function fmtPop(man){ // 만 명 단위
  if(man >= 10000) return '약 ' + (man/10000).toFixed(man>=100000?0:1).replace(/\.0$/,'') + '억 명';
  return '약 ' + man.toLocaleString() + '만 명';
}
function fmtArea(km2){ return '약 ' + Math.round(km2).toLocaleString() + ' km²'; }
function todayCountry(){
  const d = new Date();
  const seed = d.getFullYear()*372 + (d.getMonth()+1)*31 + d.getDate();
  return COUNTRIES[seed % COUNTRIES.length];
}
function searchCountries(q, continent){
  q = (q||'').trim().toLowerCase();
  return COUNTRIES.filter(c=>{
    if(continent && continent !== '전체' && c.continent !== continent) return false;
    if(!q) return true;
    return [c.ko,c.en,c.capitalKo,c.capitalEn,c.code,c.continent].join(' ').toLowerCase().includes(q);
  }).sort((a,b)=> CONTINENTS.indexOf(a.continent)-CONTINENTS.indexOf(b.continent) || a.ko.localeCompare(b.ko,'ko'));
}
function shuffle(a, rnd){
  const r = rnd || Math.random; const arr = a.slice();
  for(let i=arr.length-1;i>0;i--){ const j = Math.floor(r()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]]; }
  return arr;
}
/* 퀴즈 생성: type = capital(나라→수도) | country(수도→나라) | continent(대륙 안에서 수도) */
function makeQuiz(type, continent, rnd){
  const r = rnd || Math.random;
  let pool = COUNTRIES.slice();
  if(type === 'continent'){
    const cont = continent && continent !== '전체' ? continent : CONTINENTS[Math.floor(r()*CONTINENTS.length)];
    pool = COUNTRIES.filter(c=>c.continent===cont);
  }
  const answer = pool[Math.floor(r()*pool.length)];
  const sameCont = COUNTRIES.filter(c=>c.code!==answer.code && c.continent===answer.continent);
  const others = COUNTRIES.filter(c=>c.code!==answer.code && c.continent!==answer.continent);
  const distract = shuffle(sameCont, r).slice(0,3);
  while(distract.length < 3) distract.push(shuffle(others, r)[distract.length]);
  const options = shuffle([answer].concat(distract), r);
  return {type, answer, options};
}
function applyTheme(){
  const dark = state.theme ? state.theme==='dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.getElementById('themeBtn').textContent = dark ? '밝게' : '어둡게';
}
document.getElementById('themeBtn').addEventListener('click', ()=>{
  state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  save(); applyTheme();
});
let view = 'home', listCont = '전체', listQ = '', quiz = null, quizPicked = null, quizCont = '전체', mapSel = null;
function setView(v){
  view = v;
  document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on', b.dataset.view===v));
  render(); $app.focus({preventScroll:true}); scrollTo(0,0);
}
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click', ()=>setView(b.dataset.view)));
document.getElementById('brandBtn').addEventListener('click', ()=>setView('home'));

function doneCount(){ return Object.keys(state.done).length; }
function render(){
  if(view==='home') return renderHome();
  if(view==='list') return renderList();
  if(view==='detail') return renderDetail();
  if(view==='quiz') return renderQuiz();
  if(view==='review') return renderReview();
}
function countryCard(c){
  return `<button class="item" data-open="${c.code}" type="button">
    <span class="top"><span class="code">${c.code}</span><span>${state.fav[c.code]?'<span class="fav">★</span> ':''}${state.done[c.code]?'<span class="done">공부함</span>':''}</span></span>
    <span class="country">${esc(c.ko)}</span><br>
    <span class="capital">수도 ${esc(c.capitalKo)} · ${esc(c.continent)}</span>
  </button>`;
}
function bindCards(){
  $app.querySelectorAll('[data-open]').forEach(el=>el.addEventListener('click', ()=>{ state.last = el.dataset.open; save(); view='detail'; render(); scrollTo(0,0); }));
}
function continentChips(cur, attr){
  return ['전체'].concat(CONTINENTS).map(c=>`<button type="button" class="chip ${cur===c?'on':''}" data-${attr}="${c}">${c}</button>`).join('');
}
function renderHome(){
  const t = todayCountry();
  const pct = Math.round(doneCount()/COUNTRIES.length*100);
  $app.innerHTML = `
    <h1>오늘의 수도</h1>
    <p class="sub">전 세계 ${COUNTRIES.length}개 나라와 지역의 수도를 대륙별로 모아 공부해요.</p>
    <div class="card today">
      <div class="codebadge">${t.code}</div>
      <div>
        <div class="name">${esc(t.ko)} <span class="en">${esc(t.en)}</span></div>
        <div class="cap">${esc(t.capitalKo)}</div>
        <div class="en">${esc(t.capitalEn)} · ${esc(t.continent)}</div>
      </div>
    </div>
    <div class="row">
      <button class="btn" id="todayBtn" type="button">이 나라 보기</button>
      ${state.last?`<button class="btn sub2" id="lastBtn" type="button">이어서 보기 (${esc(byCode(state.last).ko)})</button>`:''}
      <button class="btn sub2" id="randBtn" type="button">아무 나라나 하나</button>
    </div>
    <h2>내 진도</h2>
    <div class="card">
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="stats">
        <span>공부한 나라 <b>${doneCount()}</b> / ${COUNTRIES.length}</span>
        <span>즐겨찾기 <b>${Object.keys(state.fav).length}</b></span>
        <span>틀린 나라 <b>${Object.keys(state.wrong).filter(k=>state.wrong[k]>0).length}</b></span>
      </div>
    </div>
    <h2>대륙으로 골라 보기</h2>
    <div class="chips">${CONTINENTS.map(c=>`<button type="button" class="chip" data-cont="${c}">${c} ${COUNTRIES.filter(x=>x.continent===c).length}</button>`).join('')}</div>
    <h2>지도에서 대륙 찾기</h2>
    <p class="sub">대륙을 누르면 그 대륙 나라 목록으로 가요. 나라 하나하나의 위치까지 찍은 지도는 아니에요.</p>
    <div class="mapwrap">${worldMapSvg()}</div>`;
  document.getElementById('todayBtn').addEventListener('click', ()=>{ state.last=t.code; save(); view='detail'; render(); });
  const lb = document.getElementById('lastBtn');
  if(lb) lb.addEventListener('click', ()=>{ view='detail'; render(); });
  document.getElementById('randBtn').addEventListener('click', ()=>{
    state.last = COUNTRIES[Math.floor(Math.random()*COUNTRIES.length)].code; save(); view='detail'; render();
  });
  $app.querySelectorAll('[data-cont]').forEach(el=>el.addEventListener('click', ()=>{ listCont = el.dataset.cont; setView('list'); }));
  $app.querySelectorAll('.region').forEach(el=>el.addEventListener('click', ()=>{ listCont = el.dataset.region; setView('list'); }));
}
/* 대륙 위치를 대략 잡은 도식 지도 (실제 국경 지도 아님) */
function worldMapSvg(){
  const R = [
    ['북아메리카','M40,60 L210,45 L250,95 L215,150 L160,165 L120,205 L95,170 L55,140 Z',140,115],
    ['남아메리카','M165,225 L225,215 L245,275 L215,355 L185,375 L170,300 Z',205,290],
    ['유럽','M420,55 L520,40 L545,90 L500,125 L445,120 L415,95 Z',480,85],
    ['아프리카','M425,150 L535,140 L560,215 L520,300 L465,295 L435,220 Z',492,220],
    ['아시아','M555,45 L760,35 L800,105 L735,175 L660,190 L600,150 L560,105 Z',675,105],
    ['오세아니아','M720,255 L805,245 L825,300 L760,325 L720,300 Z',772,288]
  ];
  return `<svg viewBox="0 0 860 400" role="img" aria-label="대륙 도식 지도">
    ${R.map(([name,d,x,y])=>`<g class="region ${mapSel===name?'sel':''}" data-region="${name}"><path d="${d}"/><text x="${x}" y="${y}" text-anchor="middle">${name}</text></g>`).join('')}
  </svg>`;
}
function renderList(){
  const items = searchCountries(listQ, listCont);
  $app.innerHTML = `
    <h1>나라 목록</h1>
    <p class="sub">${listCont==='전체'?'전체':listCont} ${items.length}개</p>
    <input class="search" id="q" type="search" placeholder="나라·수도·국가 코드로 찾기" value="${esc(listQ)}" aria-label="검색">
    <div class="chips">${continentChips(listCont,'lcont')}</div>
    ${items.length?`<div class="grid">${items.map(countryCard).join('')}</div>`:'<p class="empty">찾는 나라가 없어요.</p>'}`;
  const q = document.getElementById('q');
  q.addEventListener('input', ()=>{ listQ = q.value; const pos = q.selectionStart; renderList(); const nq=document.getElementById('q'); nq.focus(); nq.setSelectionRange(pos,pos); });
  $app.querySelectorAll('[data-lcont]').forEach(el=>el.addEventListener('click', ()=>{ listCont = el.dataset.lcont; renderList(); }));
  bindCards();
}
function renderDetail(){
  const c = byCode(state.last) || todayCountry();
  state.last = c.code;
  const idx = COUNTRIES.indexOf(c);
  const prev = COUNTRIES[(idx-1+COUNTRIES.length)%COUNTRIES.length];
  const next = COUNTRIES[(idx+1)%COUNTRIES.length];
  const tricky = /아니|최대|헷갈|사실상|정부|헌법|행정수도|이전|공식 수도가 없/.test(c.note||'');
  $app.innerHTML = `
    <span class="tag">${esc(c.continent)}</span> <span class="tag">국가 코드 ${c.code}</span>
    ${tricky?'<span class="tag warntag">수도 헷갈림 주의</span>':''}
    <h1 style="margin-top:12px">${esc(c.ko)} <span class="en">${esc(c.en)}</span></h1>
    <div class="detail-cap">${esc(c.capitalKo)}</div>
    <div class="en" style="font-size:19px">${esc(c.capitalEn)}</div>
    <div class="kv">
      <div><span>인구</span><b>${fmtPop(c.pop)}</b></div>
      <div><span>면적</span><b>${fmtArea(c.area)}</b></div>
      <div><span>대륙</span><b>${esc(c.continent)}</b></div>
    </div>
    ${c.note?`<div class="note ${tricky?'warn':''}">${esc(c.note)}</div>`:''}
    <div class="row">
      <button class="btn" id="doneBtn" type="button">${state.done[c.code]?'공부함 취소':'공부했어요'}</button>
      <button class="btn sub2" id="favBtn" type="button">${state.fav[c.code]?'★ 즐겨찾기 해제':'☆ 즐겨찾기'}</button>
      <button class="btn sub2" id="quizBtn" type="button">이 대륙 퀴즈</button>
    </div>
    <div class="row">
      <button class="btn sub2" id="prevBtn" type="button">← ${esc(prev.ko)}</button>
      <button class="btn sub2" id="nextBtn" type="button">${esc(next.ko)} →</button>
      <button class="btn sub2" id="listBtn" type="button">목록으로</button>
    </div>`;
  document.getElementById('doneBtn').addEventListener('click', ()=>{
    if(state.done[c.code]) delete state.done[c.code]; else state.done[c.code]=true;
    save(); renderDetail();
  });
  document.getElementById('favBtn').addEventListener('click', ()=>{
    if(state.fav[c.code]) delete state.fav[c.code]; else state.fav[c.code]=true;
    save(); renderDetail();
  });
  document.getElementById('quizBtn').addEventListener('click', ()=>{ quizCont = c.continent; newQuiz('continent'); setView('quiz'); });
  document.getElementById('prevBtn').addEventListener('click', ()=>{ state.last=prev.code; save(); renderDetail(); scrollTo(0,0); });
  document.getElementById('nextBtn').addEventListener('click', ()=>{ state.last=next.code; save(); renderDetail(); scrollTo(0,0); });
  document.getElementById('listBtn').addEventListener('click', ()=>setView('list'));
}
let quizType = 'capital';
function newQuiz(type){
  if(type) quizType = type;
  quiz = makeQuiz(quizType, quizCont);
  quizPicked = null;
}
function renderQuiz(){
  if(!quiz) newQuiz();
  const a = quiz.answer;
  const qText = quiz.type==='country'
    ? `수도 ${a.capitalKo}(${a.capitalEn})는 어느 나라 수도일까요?`
    : `${a.ko}(${a.en})의 수도는 어디일까요?`;
  const label = c => quiz.type==='country' ? `${c.ko} (${c.en})` : `${c.capitalKo} (${c.capitalEn})`;
  $app.innerHTML = `
    <h1>퀴즈</h1>
    <div class="chips">
      <button type="button" class="chip ${quizType==='capital'?'on':''}" data-qt="capital">수도 맞히기</button>
      <button type="button" class="chip ${quizType==='country'?'on':''}" data-qt="country">나라 맞히기</button>
      <button type="button" class="chip ${quizType==='continent'?'on':''}" data-qt="continent">대륙별 퀴즈</button>
    </div>
    ${quizType==='continent'?`<div class="chips">${continentChips(quizCont,'qcont')}</div>`:''}
    <div class="card">
      <span class="tag">${esc(a.continent)}</span>
      <div class="q">${esc(qText)}</div>
      <div class="opts">
        ${quiz.options.map(c=>{
          let cls='opt';
          if(quizPicked){ if(c.code===a.code) cls+=' good'; else if(c.code===quizPicked) cls+=' bad'; }
          return `<button type="button" class="${cls}" data-opt="${c.code}">${esc(label(c))}</button>`;
        }).join('')}
      </div>
      ${quizPicked?`<div class="feedback ${quizPicked===a.code?'good':'bad'}">${quizPicked===a.code?'맞혔어요.':'아쉬워요.'} ${esc(a.ko)}의 수도는 ${esc(a.capitalKo)}예요.${a.note?' '+esc(a.note):''}</div>
      <div class="row"><button class="btn" id="nextQ" type="button">다음 문제</button>
      <button class="btn sub2" id="seeBtn" type="button">이 나라 보기</button></div>`:''}
    </div>`;
  $app.querySelectorAll('[data-qt]').forEach(el=>el.addEventListener('click', ()=>{ newQuiz(el.dataset.qt); renderQuiz(); }));
  $app.querySelectorAll('[data-qcont]').forEach(el=>el.addEventListener('click', ()=>{ quizCont = el.dataset.qcont; newQuiz('continent'); renderQuiz(); }));
  $app.querySelectorAll('[data-opt]').forEach(el=>el.addEventListener('click', ()=>{
    if(quizPicked) return;
    quizPicked = el.dataset.opt;
    if(quizPicked === a.code){
      if(state.wrong[a.code]){ state.wrong[a.code]--; if(state.wrong[a.code]<=0) delete state.wrong[a.code]; }
      state.done[a.code] = true;
    } else {
      state.wrong[a.code] = (state.wrong[a.code]||0) + 1;
    }
    save(); renderQuiz();
  }));
  const nq = document.getElementById('nextQ');
  if(nq) nq.addEventListener('click', ()=>{ newQuiz(); renderQuiz(); });
  const sb = document.getElementById('seeBtn');
  if(sb) sb.addEventListener('click', ()=>{ state.last=a.code; save(); view='detail'; render(); });
}
function renderReview(){
  const wrong = COUNTRIES.filter(c=>state.wrong[c.code]>0).sort((x,y)=>state.wrong[y.code]-state.wrong[x.code]);
  const fav = COUNTRIES.filter(c=>state.fav[c.code]);
  $app.innerHTML = `
    <h1>복습</h1>
    <h2>틀린 나라 ${wrong.length}개</h2>
    ${wrong.length?`<div class="grid">${wrong.map(countryCard).join('')}</div>`:'<p class="empty">아직 틀린 나라가 없어요. 퀴즈를 풀어 보세요.</p>'}
    <h2>즐겨찾기 ${fav.length}개</h2>
    ${fav.length?`<div class="grid">${fav.map(countryCard).join('')}</div>`:'<p class="empty">즐겨찾기한 나라가 없어요.</p>'}
    <h2>진도 백업</h2>
    <div class="card">
      <p class="sub">진도를 파일로 내려받거나, 내려받은 파일을 다시 불러올 수 있어요.</p>
      <div class="row">
        <button class="btn sub2" id="exportBtn" type="button">백업 내려받기</button>
        <label class="btn sub2" for="importFile">백업 불러오기</label>
        <input id="importFile" type="file" accept="application/json" hidden>
      </div>
      <p class="feedback" id="backupMsg"></p>
    </div>`;
  bindCards();
  document.getElementById('exportBtn').addEventListener('click', ()=>{
    const blob = new Blob([JSON.stringify({app:'capitals', version:1, state}, null, 2)], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'capitals-backup.json'; a.click();
    URL.revokeObjectURL(a.href);
  });
  document.getElementById('importFile').addEventListener('change', ev=>{
    const f = ev.target.files[0]; if(!f) return;
    f.text().then(text=>{
      const msg = document.getElementById('backupMsg');
      try{
        const data = JSON.parse(text);
        if(!data || data.app !== 'capitals' || !data.state) throw new Error('bad');
        state = sanitize(data.state); save(); applyTheme(); renderReview();
      }catch(e){
        if(msg){ msg.textContent = '이 파일은 수도 앱 백업이 아니에요. 기존 진도는 그대로예요.'; msg.className='feedback bad'; }
      }
    });
  });
}
applyTheme();
setView('home');
