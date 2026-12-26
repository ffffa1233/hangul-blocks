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

/* 국기: flagcdn.com 이미지, 실패하면 국가 코드 배지가 남는다 */
function flagUrl(c, w){ return 'https://flagcdn.com/w' + (w||320) + '/' + c.code.toLowerCase() + '.png'; }
function flagImg(c, cls){
  return `<span class="flag ${cls||''}"><span class="flagcode">${c.code}</span><img src="${flagUrl(c)}" srcset="${flagUrl(c,160)} 160w, ${flagUrl(c,320)} 320w" alt="${esc(c.ko)} 국기" loading="lazy" onerror="this.remove()"></span>`;
}
/* 지도: geo.js의 MAP_PATHS(1440x560 equirectangular)와 CAPITAL_LL[위도,경도] */
function projXY(lat, lon){ return [(lon+180)*4, (85-Math.max(-55,Math.min(85,lat)))*4]; }
const bboxCache = {};
function pathBBox(code){
  if(bboxCache[code]) return bboxCache[code];
  const nums = (MAP_PATHS[code]||'').match(/-?\d+\.\d+/g);
  if(!nums) return null;
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(let i=0;i<nums.length;i+=2){ const x=+nums[i], y=+nums[i+1]; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
  return bboxCache[code] = [x0,y0,x1,y1];
}
function mapSvg(c, opts){
  opts = opts || {};
  const ll = CAPITAL_LL[c.code];
  const [cx, cy] = ll ? projXY(ll[0], ll[1]) : [720,280];
  let vb = `0 0 ${MAP_W} ${MAP_H}`, dotR = 7, ringR = 13;
  if(opts.zoom){
    const bb = pathBBox(c.code);
    let x0,y0,x1,y1;
    if(bb && bb[2]-bb[0] < 520 && bb[3]-bb[1] < 320){ [x0,y0,x1,y1] = bb; }
    else { x0=cx-130; x1=cx+130; y0=cy-85; y1=cy+85; }
    const padX = Math.max(28,(x1-x0)*0.22), padY = Math.max(22,(y1-y0)*0.22);
    x0-=padX; x1+=padX; y0-=padY; y1+=padY;
    if(x1-x0 < 110){ const m=(110-(x1-x0))/2; x0-=m; x1+=m; }
    if(y1-y0 < 80){ const m=(80-(y1-y0))/2; y0-=m; y1+=m; }
    vb = `${x0.toFixed(0)} ${y0.toFixed(0)} ${(x1-x0).toFixed(0)} ${(y1-y0).toFixed(0)}`;
    dotR = Math.max(2.2,(x1-x0)/90); ringR = dotR*1.9;
  }
  const base = Object.keys(MAP_PATHS).map(k=>`<path class="land${k===c.code?' hl':''}" d="${MAP_PATHS[k]}"/>`).join('');
  const marker = MAP_PATHS[c.code] ? '' : `<circle class="hlmark" cx="${cx}" cy="${cy}" r="${ringR*1.5}"/>`;
  const dot = opts.noDot ? '' : `<circle class="capring" cx="${cx}" cy="${cy}" r="${ringR}"/><circle class="capdot" cx="${cx}" cy="${cy}" r="${dotR}"/>`;
  return `<svg viewBox="${vb}" role="img" aria-label="${esc(c.ko)} 위치 지도">${base}${marker}${dot}</svg>`;
}
function worldClickableSvg(){
  return `<svg viewBox="0 0 ${MAP_W} ${MAP_H}" role="img" aria-label="세계지도">` +
    Object.keys(MAP_PATHS).map(k=>`<path class="land click" data-open="${k}" d="${MAP_PATHS[k]}"><title>${esc(byCode(k).ko)}</title></path>`).join('') + '</svg>';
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
    <span class="top">${flagImg(c,'sm')}<span class="code">${c.code}</span><span>${state.fav[c.code]?'<span class="fav">★</span> ':''}${state.done[c.code]?'<span class="done">공부함</span>':''}</span></span>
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
      ${flagImg(t,'lg')}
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
    <h2>지도에서 나라 찾기</h2>
    <p class="sub">세계지도에서 나라를 누르면 그 나라로 가요. 아주 작은 나라는 지도에서 눌리지 않을 수 있어요.</p>
    <div class="mapwrap world">${worldClickableSvg()}</div>
    <p class="credit">지도 경계 Natural Earth(공개 도메인) · 수도 좌표 GeoNames(CC BY 4.0) · 국기 flagcdn.com</p>`;
  document.getElementById('todayBtn').addEventListener('click', ()=>{ state.last=t.code; save(); view='detail'; render(); });
  const lb = document.getElementById('lastBtn');
  if(lb) lb.addEventListener('click', ()=>{ view='detail'; render(); });
  document.getElementById('randBtn').addEventListener('click', ()=>{
    state.last = COUNTRIES[Math.floor(Math.random()*COUNTRIES.length)].code; save(); view='detail'; render();
  });
  $app.querySelectorAll('[data-cont]').forEach(el=>el.addEventListener('click', ()=>{ listCont = el.dataset.cont; setView('list'); }));
  bindCards();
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
  const tricky = /행정수도|사실상|헌법상|공식 수도가 없|이전|최대도시(는|·| )/.test(c.note||'');
  $app.innerHTML = `
    <span class="tag">${esc(c.continent)}</span> <span class="tag">국가 코드 ${c.code}</span>
    ${tricky?'<span class="tag warntag">수도 헷갈림 주의</span>':''}
    <div class="detail-head">${flagImg(c,'xl')}<h1>${esc(c.ko)} <span class="en">${esc(c.en)}</span></h1></div>
    <div class="detail-cap">${esc(c.capitalKo)}</div>
    <div class="en" style="font-size:19px">${esc(c.capitalEn)}</div>
    <div class="kv">
      <div><span>인구</span><b>${fmtPop(c.pop)}</b></div>
      <div><span>면적</span><b>${fmtArea(c.area)}</b></div>
      <div><span>대륙</span><b>${esc(c.continent)}</b></div>
    </div>
    ${c.note?`<div class="note ${tricky?'warn':''}">${esc(c.note)}</div>`:''}
    <h2>어디에 있나요</h2>
    <div class="maps">
      <figure class="mapwrap"><figcaption>세계지도에서 ${esc(c.ko)}${MAP_PATHS[c.code]?'':' (너무 작아 점으로 표시)'}</figcaption>${mapSvg(c)}</figure>
      <figure class="mapwrap"><figcaption>가까이 보기 · 점이 수도 ${esc(c.capitalKo)}</figcaption>${mapSvg(c,{zoom:true})}</figure>
    </div>
    <p class="credit">수도 ${esc(c.capitalKo)} 위치: 위도 ${Math.abs(CAPITAL_LL[c.code][0]).toFixed(2)}°${CAPITAL_LL[c.code][0]>=0?'N':'S'}, 경도 ${Math.abs(CAPITAL_LL[c.code][1]).toFixed(2)}°${CAPITAL_LL[c.code][1]>=0?'E':'W'} · 지도 경계 Natural Earth(공개 도메인), 수도 좌표 GeoNames(CC BY 4.0), 국기 flagcdn.com</p>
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
    : quiz.type==='flag' ? '이 국기는 어느 나라 국기일까요?'
    : quiz.type==='map' ? '지도에서 색칠된 나라는 어디일까요?'
    : `${a.ko}(${a.en})의 수도는 어디일까요?`;
  const label = c => (quiz.type==='country'||quiz.type==='flag'||quiz.type==='map') ? `${c.ko} (${c.en})` : `${c.capitalKo} (${c.capitalEn})`;
  const visual = quiz.type==='flag' ? `<div class="quizflag">${flagImg(a,'xl')}</div>`
    : quiz.type==='map' ? `<div class="mapwrap quizmap">${mapSvg(a,{noDot:true,zoom:true})}</div>` : '';
  $app.innerHTML = `
    <h1>퀴즈</h1>
    <div class="chips">
      <button type="button" class="chip ${quizType==='capital'?'on':''}" data-qt="capital">수도 맞히기</button>
      <button type="button" class="chip ${quizType==='country'?'on':''}" data-qt="country">나라 맞히기</button>
      <button type="button" class="chip ${quizType==='continent'?'on':''}" data-qt="continent">대륙별 퀴즈</button>
      <button type="button" class="chip ${quizType==='flag'?'on':''}" data-qt="flag">국기 퀴즈</button>
      <button type="button" class="chip ${quizType==='map'?'on':''}" data-qt="map">지도 퀴즈</button>
    </div>
    ${quizType==='continent'?`<div class="chips">${continentChips(quizCont,'qcont')}</div>`:''}
    <div class="card">
      ${(quiz.type==='flag'||quiz.type==='map')?'':`<span class="tag">${esc(a.continent)}</span>`}
      <div class="q">${esc(qText)}</div>
      ${visual}
      <div class="opts">
        ${quiz.options.map(c=>{
          let cls='opt';
          if(quizPicked){ if(c.code===a.code) cls+=' good'; else if(c.code===quizPicked) cls+=' bad'; }
          return `<button type="button" class="${cls}" data-opt="${c.code}">${esc(label(c))}</button>`;
        }).join('')}
      </div>
      ${quizPicked?`<div class="feedback ${quizPicked===a.code?'good':'bad'}">${quizPicked===a.code?'맞혔어요.':'아쉬워요.'} ${flagImg(a,'sm')} ${esc(a.ko)}의 수도는 ${esc(a.capitalKo)}예요.${a.note?' '+esc(a.note):''}</div>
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
