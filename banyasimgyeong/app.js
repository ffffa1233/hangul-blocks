'use strict';
/* 반야심경 공부: 구절 읽기, 외우기, 퀴즈, 따라쓰기 */
const KEY = 'banyasimgyeong-v1';
const P = BANYA.phrases;
const BODY = P.slice(1).map(p => p.h).join('');

function defaultState(){ return {done:{}, fav:{}, last:0, theme:'', quiz:{right:0,wrong:0}}; }
function loadState(){
  try{
    const raw = localStorage.getItem(KEY);
    if(!raw) return defaultState();
    const s = JSON.parse(raw);
    const d = defaultState();
    if(s && typeof s === 'object'){
      if(s.done && typeof s.done === 'object') d.done = s.done;
      if(s.fav && typeof s.fav === 'object') d.fav = s.fav;
      if(Number.isInteger(s.last)) d.last = Math.min(Math.max(s.last,0), P.length-1);
      if(s.theme === 'dark' || s.theme === 'light') d.theme = s.theme;
      if(s.quiz && Number.isInteger(s.quiz.right) && Number.isInteger(s.quiz.wrong)) d.quiz = s.quiz;
    }
    return d;
  }catch(e){ return defaultState(); }
}
let state = loadState();
function save(){
  try{ localStorage.setItem(KEY, JSON.stringify(state)); return true; }
  catch(e){ return false; }
}

/* 순수 로직 (테스트 대상) */
function doneCount(st){ return P.filter((_,i)=>st.done[i]).length; }
function todayIndex(date){
  const d = date || new Date();
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return 1 + (day % (P.length - 1));
}
function searchPhrases(q){
  q = (q||'').trim().replace(/\s+/g,'');
  if(!q) return P.map((_,i)=>i);
  return P.map((p,i)=>i).filter(i=>{
    const p = P[i];
    const hunText = [...p.h].map(c=>BANYA.hun[c].join('')).join('');
    return p.h.includes(q) || p.r.replace(/\s+/g,'').includes(q) ||
      p.m.replace(/\s+/g,'').includes(q) || hunText.includes(q);
  });
}
function blankMask(text, level, seed){
  /* level 0: 다 보임, 1: 4글자마다 1개, 2: 2글자마다 1개, 3: 전부 가림 */
  const chars = [...text];
  return chars.map((c,i)=>{
    if(level===0) return false;
    if(level===3) return true;
    const step = level===1 ? 4 : 2;
    return (i + (seed||0)) % step === step - 1;
  });
}
function nextCharChoices(pos, rand){
  /* 본문 pos 다음 글자 맞히기 보기 4개 */
  const answer = BODY[pos+1];
  const pool = [...new Set(BODY)].filter(c=>c!==answer);
  const r = rand || Math.random;
  const picks = [];
  while(picks.length < 3){
    const c = pool[Math.floor(r()*pool.length)];
    if(!picks.includes(c)) picks.push(c);
  }
  const choices = [...picks, answer];
  for(let i=choices.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [choices[i],choices[j]]=[choices[j],choices[i]]; }
  return {answer, choices};
}
function hunChoices(ch, rand){
  const answer = BANYA.hun[ch].join(' ');
  const pool = Object.keys(BANYA.hun).filter(c=>c!==ch).map(c=>BANYA.hun[c].join(' '));
  const r = rand || Math.random;
  const picks = [];
  while(picks.length < 3){
    const v = pool[Math.floor(r()*pool.length)];
    if(v!==answer && !picks.includes(v)) picks.push(v);
  }
  const choices = [...picks, answer];
  for(let i=choices.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [choices[i],choices[j]]=[choices[j],choices[i]]; }
  return {answer, choices};
}
function validateBackup(obj){
  if(!obj || typeof obj !== 'object') return null;
  if(obj.app !== 'banyasimgyeong' || !obj.state || typeof obj.state !== 'object') return null;
  const d = defaultState(); const s = obj.state;
  if(s.done && typeof s.done === 'object') d.done = s.done;
  if(s.fav && typeof s.fav === 'object') d.fav = s.fav;
  if(Number.isInteger(s.last)) d.last = Math.min(Math.max(s.last,0), P.length-1);
  if(s.theme === 'dark' || s.theme === 'light') d.theme = s.theme;
  if(s.quiz && Number.isInteger(s.quiz.right) && Number.isInteger(s.quiz.wrong)) d.quiz = s.quiz;
  return d;
}
if(typeof module !== 'undefined'){
  module.exports = {doneCount, todayIndex, searchPhrases, blankMask, nextCharChoices, hunChoices, validateBackup, BODY};
}

/* 화면 */
let view = 'home';
let cur = state.last || 0;
let blankLevel = 1, blankSeed = 0, revealed = {};
let quiz = null;
let writeIdx = 0, writeChar = 0;
const main = typeof document !== 'undefined' ? document.getElementById('main') : null;

function esc(s){ return s.replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function setTheme(t){
  state.theme = t;
  document.documentElement.dataset.theme = t;
  document.getElementById('themeBtn').textContent = t === 'dark' ? '밝게' : '어둡게';
  save();
}
function go(v, idx){
  view = v;
  if(Number.isInteger(idx)){ cur = idx; state.last = idx; save(); }
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on', b.dataset.view===v));
  render();
  window.scrollTo(0,0);
}
function phraseRow(i){
  const p = P[i];
  return `<button class="phrase" data-open="${i}">
    <span class="no">${i===0?'제목':i}</span>
    <span><span class="h hanja">${esc(p.h)}</span><br><span class="r">${esc(p.r)}</span></span>
    <span class="mark">${state.fav[i]?'<span class="fav">즐겨찾기</span> ':''}${state.done[i]?'완료':''}</span>
  </button>`;
}
function renderHome(){
  const done = doneCount(state), total = P.length;
  const t = todayIndex();
  main.innerHTML = `
    <div class="card">
      <div class="title-hanja hanja">${esc(P[0].h)}</div>
      <div class="title-read">${esc(P[0].r)} · 본문 260자</div>
      <p class="sub">600권짜리 반야경을 260자로 줄인 경이에요. 구절 ${total}개(제목 포함)를 하나씩 읽고, 뜻을 보고, 외워 보세요.</p>
      <div class="progress" aria-label="진도"><i style="width:${Math.round(done/total*100)}%"></i></div>
      <p class="sub">${total}구절 중 ${done}구절 완료 · 퀴즈 ${state.quiz.right}개 맞힘 / ${state.quiz.wrong}개 틀림</p>
      <div class="row">
        <button class="btn" data-open="${cur}">이어서 읽기: ${esc(P[cur].r)}</button>
        <button class="btn sub2" data-go="full">원문 전체 보기</button>
        <button class="btn sub2" data-go="memorize">외우기</button>
      </div>
    </div>
    <h2>오늘의 구절</h2>
    <div class="phrase-list">${phraseRow(t)}</div>
    <p class="meaning">${esc(P[t].m)}</p>
    <h2>즐겨찾기</h2>
    <div class="phrase-list">${P.map((_,i)=>i).filter(i=>state.fav[i]).map(phraseRow).join('') || '<p class="sub">아직 없어요. 구절 상세에서 즐겨찾기를 눌러 보세요.</p>'}</div>`;
}
function renderFull(){
  main.innerHTML = `
    <h1>원문 전체</h1>
    <p class="sub">한문과 독음을 나란히 적었어요. 구절을 누르면 글자마다 훈음과 쉬운 뜻풀이가 나옵니다.</p>
    <input class="search" id="q" type="search" placeholder="검색: 한자, 독음, 뜻 (예: 색즉시공, 공, 지혜)" aria-label="구절 검색">
    <div class="phrase-list" id="plist">${P.map((_,i)=>phraseRow(i)).join('')}</div>`;
  const q = document.getElementById('q');
  q.addEventListener('input', ()=>{
    const idxs = searchPhrases(q.value);
    document.getElementById('plist').innerHTML =
      idxs.map(phraseRow).join('') || '<p class="sub">찾는 구절이 없어요.</p>';
    bindOpen();
  });
}
function renderDetail(){
  const p = P[cur];
  const chars = [...p.h].map(c=>{
    const [hun, eum] = BANYA.hun[c];
    return `<div class="char"><div class="c hanja">${esc(c)}</div><div class="hun">${esc(hun)} ${esc(eum)}</div></div>`;
  }).join('');
  main.innerHTML = `
    <p class="kicker">${cur===0?'제목':cur+'번째 구절'} / 전체 ${P.length}구절</p>
    <div class="card">
      <div class="big-hanja hanja">${esc(p.h)}</div>
      <div class="read-line">${esc(p.r)}</div>
      <div class="chars">${chars}</div>
      <p class="meaning">${esc(p.m)}</p>
      <div class="row">
        <button class="toggle ${state.done[cur]?'on':''}" id="doneBtn">${state.done[cur]?'완료함':'완료로 표시'}</button>
        <button class="toggle ${state.fav[cur]?'on':''}" id="favBtn">${state.fav[cur]?'즐겨찾기 됨':'즐겨찾기'}</button>
        <button class="toggle" id="writeBtn">이 구절 따라쓰기</button>
      </div>
    </div>
    <div class="navrow">
      <button class="btn sub2" id="prevBtn" ${cur===0?'disabled':''}>이전 구절</button>
      <button class="btn" id="nextBtn" ${cur===P.length-1?'disabled':''}>다음 구절</button>
    </div>`;
  document.getElementById('doneBtn').onclick = ()=>{
    state.done[cur] = !state.done[cur]; if(!state.done[cur]) delete state.done[cur];
    save(); render();
  };
  document.getElementById('favBtn').onclick = ()=>{
    state.fav[cur] = !state.fav[cur]; if(!state.fav[cur]) delete state.fav[cur];
    save(); render();
  };
  document.getElementById('writeBtn').onclick = ()=>{ writeIdx = cur; writeChar = 0; go('write'); };
  const prev = document.getElementById('prevBtn'), next = document.getElementById('nextBtn');
  if(prev) prev.onclick = ()=>go('detail', cur-1);
  if(next) next.onclick = ()=>go('detail', cur+1);
}
function renderMemorize(){
  const p = P[cur];
  const mask = blankMask(p.h, blankLevel, blankSeed);
  const text = [...p.h].map((c,i)=>{
    if(mask[i] && !revealed[i]) return `<span class="blank" data-reveal="${i}" title="눌러서 확인">${esc(c)}</span>`;
    return `<span class="${mask[i]?'shown':''}">${esc(c)}</span>`;
  }).join('');
  main.innerHTML = `
    <h1>외우기</h1>
    <p class="sub">글자를 가리고 떠올려 보세요. 가린 글자를 누르면 확인할 수 있어요.</p>
    <div class="seg" role="group" aria-label="가리기 단계">
      ${['다 보이기','조금 가리기','반 가리기','전부 가리기'].map((label,i)=>
        `<button data-level="${i}" class="${blankLevel===i?'on':''}">${label}</button>`).join('')}
    </div>
    <div class="card">
      <p class="kicker">${cur===0?'제목':cur+'번째 구절'} · 독음: ${esc(p.r)}</p>
      <div class="blank-text hanja">${text}</div>
      <div class="row">
        <button class="btn sub2" id="reshuffle">가리는 자리 바꾸기</button>
        <button class="btn sub2" id="showAll">전부 보기</button>
      </div>
    </div>
    <div class="navrow">
      <button class="btn sub2" id="mPrev" ${cur===0?'disabled':''}>이전 구절</button>
      <button class="btn" id="mNext" ${cur===P.length-1?'disabled':''}>다음 구절</button>
    </div>
    <h2>퀴즈</h2>
    <div class="card" id="quizBox"></div>`;
  document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{
    blankLevel = Number(b.dataset.level); revealed = {}; render();
  });
  document.querySelectorAll('[data-reveal]').forEach(el=>el.onclick=()=>{
    revealed[el.dataset.reveal] = true; render();
  });
  document.getElementById('reshuffle').onclick = ()=>{ blankSeed++; revealed={}; render(); };
  document.getElementById('showAll').onclick = ()=>{
    [...p.h].forEach((_,i)=>revealed[i]=true); render();
  };
  const mp = document.getElementById('mPrev'), mn = document.getElementById('mNext');
  if(mp) mp.onclick = ()=>{ revealed={}; go('memorize', cur-1); };
  if(mn) mn.onclick = ()=>{ revealed={}; go('memorize', cur+1); };
  renderQuiz();
}
function newQuiz(){
  const kind = Math.random() < 0.5 ? 'next' : 'hun';
  if(kind === 'next'){
    const pos = Math.floor(Math.random() * (BODY.length - 1));
    const {answer, choices} = nextCharChoices(pos);
    quiz = {kind, prompt:`"${BODY.slice(Math.max(0,pos-3), pos+1)}" 다음 글자는?`, answer, choices, picked:null};
  }else{
    const chars = Object.keys(BANYA.hun);
    const ch = chars[Math.floor(Math.random()*chars.length)];
    const {answer, choices} = hunChoices(ch);
    quiz = {kind, prompt:`"${ch}"의 훈음은?`, answer, choices, picked:null};
  }
}
function renderQuiz(){
  const box = document.getElementById('quizBox');
  if(!box) return;
  if(!quiz) newQuiz();
  box.innerHTML = `
    <p class="meaning">${esc(quiz.prompt)}</p>
    <div class="choices">${quiz.choices.map(c=>{
      let cls = '';
      if(quiz.picked !== null){
        if(c === quiz.answer) cls = 'right';
        else if(c === quiz.picked) cls = 'wrong';
      }
      return `<button class="${cls}" data-choice="${esc(c)}" ${quiz.picked!==null?'disabled':''}>${esc(c)}</button>`;
    }).join('')}</div>
    <p class="feedback ${quiz.picked===null?'':(quiz.picked===quiz.answer?'ok':'bad')}">
      ${quiz.picked===null?'':(quiz.picked===quiz.answer?'맞았어요.':'아쉬워요. 정답은 '+esc(quiz.answer)+'입니다.')}
    </p>
    <button class="btn sub2" id="quizNext">다음 문제</button>
    <span class="sub"> 맞힘 ${state.quiz.right} · 틀림 ${state.quiz.wrong}</span>`;
  box.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{
    quiz.picked = b.dataset.choice;
    if(quiz.picked === quiz.answer) state.quiz.right++; else state.quiz.wrong++;
    save(); renderQuiz();
  });
  document.getElementById('quizNext').onclick = ()=>{ quiz = null; renderQuiz(); };
}
function renderWrite(){
  const p = P[writeIdx];
  const chars = [...p.h];
  writeChar = Math.min(writeChar, chars.length-1);
  const ch = chars[writeChar];
  const [hun, eum] = BANYA.hun[ch];
  main.innerHTML = `
    <h1>따라쓰기</h1>
    <p class="sub">${esc(p.r)} · ${writeChar+1}/${chars.length}번째 글자 <b>${esc(hun)} ${esc(eum)}</b>. 옅은 글자 위에 손가락이나 펜으로 따라 써 보세요.</p>
    <canvas class="write" id="pad" width="520" height="520" aria-label="${esc(ch)} 따라쓰기"></canvas>
    <div class="row" style="justify-content:center;margin-top:14px">
      <button class="btn sub2" id="wPrev" ${writeChar===0?'disabled':''}>이전 글자</button>
      <button class="btn sub2" id="wClear">지우기</button>
      <button class="btn" id="wNext" ${writeChar===chars.length-1?'disabled':''}>다음 글자</button>
    </div>
    <div class="seg" style="justify-content:center">
      ${P.map((pp,i)=>`<button data-wphrase="${i}" class="${i===writeIdx?'on':''}">${i===0?'제목':i}</button>`).join('')}
    </div>`;
  const pad = document.getElementById('pad');
  const ctx = pad.getContext('2d');
  const dark = document.documentElement.dataset.theme === 'dark';
  function guide(){
    ctx.clearRect(0,0,520,520);
    ctx.strokeStyle = dark ? '#4a4234' : '#d9cdb2';
    ctx.lineWidth = 1;
    ctx.strokeRect(20,20,480,480);
    ctx.beginPath(); ctx.moveTo(260,20); ctx.lineTo(260,500);
    ctx.moveTo(20,260); ctx.lineTo(500,260); ctx.stroke();
    ctx.fillStyle = dark ? 'rgba(240,232,214,.16)' : 'rgba(44,38,32,.14)';
    ctx.font = '400px "Noto Serif KR","Noto Serif CJK KR",serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ch, 260, 272);
  }
  guide();
  let drawing = false, last = null;
  function pos(e){
    const r = pad.getBoundingClientRect();
    return {x:(e.clientX-r.left)*520/r.width, y:(e.clientY-r.top)*520/r.height};
  }
  pad.addEventListener('pointerdown', e=>{ drawing=true; last=pos(e); pad.setPointerCapture(e.pointerId); });
  pad.addEventListener('pointermove', e=>{
    if(!drawing) return;
    const p2 = pos(e);
    ctx.strokeStyle = dark ? '#f0e8d6' : '#2c2620';
    ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(last.x,last.y); ctx.lineTo(p2.x,p2.y); ctx.stroke();
    last = p2;
  });
  const stop = ()=>{ drawing=false; };
  pad.addEventListener('pointerup', stop);
  pad.addEventListener('pointercancel', stop);
  document.getElementById('wClear').onclick = guide;
  const wp = document.getElementById('wPrev'), wn = document.getElementById('wNext');
  if(wp) wp.onclick = ()=>{ writeChar--; render(); };
  if(wn) wn.onclick = ()=>{ writeChar++; render(); };
  document.querySelectorAll('[data-wphrase]').forEach(b=>b.onclick=()=>{
    writeIdx = Number(b.dataset.wphrase); writeChar = 0; render();
  });
}
function renderTerms(){
  main.innerHTML = `
    <h1>핵심 용어</h1>
    <p class="sub">경에 나오는 말을 쉬운 말로 풀었어요.</p>
    ${BANYA.terms.map(t=>`<div class="term"><b>${esc(t.name)}</b><span class="th hanja">${esc(t.hanja)}</span><p class="meaning">${esc(t.desc)}</p></div>`).join('')}`;
}
function bindOpen(){
  document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>go('detail', Number(b.dataset.open)));
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
}
function render(){
  if(view==='home') renderHome();
  else if(view==='full') renderFull();
  else if(view==='detail') renderDetail();
  else if(view==='memorize') renderMemorize();
  else if(view==='write') renderWrite();
  else if(view==='terms') renderTerms();
  bindOpen();
}
if(typeof document !== 'undefined' && main){
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  setTheme(state.theme || (prefersDark ? 'dark' : 'light'));
  document.getElementById('themeBtn').onclick = ()=>
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  document.getElementById('brandBtn').onclick = ()=>go('home');
  document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>go(b.dataset.view));
  document.getElementById('exportBtn').onclick = ()=>{
    const blob = new Blob([JSON.stringify({app:'banyasimgyeong', state}, null, 2)], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'banyasimgyeong-backup.json';
    a.click();
    URL.revokeObjectURL(a.href);
    document.getElementById('backupMsg').textContent = '백업 파일을 내려받았어요.';
  };
  document.getElementById('importFile').addEventListener('change', e=>{
    const f = e.target.files[0];
    if(!f) return;
    f.text().then(text=>{
      let obj = null;
      try{ obj = JSON.parse(text); }catch(err){}
      const restored = validateBackup(obj);
      const msg = document.getElementById('backupMsg');
      if(!restored){ msg.textContent = '이 앱의 백업 파일이 아니에요. 진도는 그대로 뒀어요.'; return; }
      state = restored; cur = state.last;
      if(state.theme) setTheme(state.theme);
      save(); go('home');
      document.getElementById('backupMsg').textContent = '백업을 가져왔어요.';
    });
    e.target.value = '';
  });
  /* 시안 촬영용: ?view=detail&i=8 처럼 열 수 있게 */
  const params = new URLSearchParams(location.search);
  const v = params.get('view');
  if(v && ['home','full','detail','memorize','write','terms'].includes(v)){
    const i = Number(params.get('i'));
    go(v, Number.isInteger(i) ? Math.min(Math.max(i,0), P.length-1) : undefined);
  }else{
    go('home');
  }
}
