const DECK = buildDeck();
const $ = id => document.getElementById(id);
const SCREENS = ['home','shuffle','pick','reading','history'];
let selSpread = 'three';
let selCategory = 'general';
let session = null; // {question, spread, shuffled, picks:[]}

function show(name){
  SCREENS.forEach(s => $('screen-'+s).hidden = s!==name);
  window.scrollTo(0,0);
}
function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

/* 홈 */
function initHome(){
  const hero = [DECK[17], DECK[19], DECK[21]];
  $('heroCards').innerHTML = hero.map(c=>`<div class="mini">${cardArt(c)}</div>`).join('');
  $('spreadRow').innerHTML = Object.values(SPREADS).map(sp=>
    `<button type="button" class="spread-opt${sp.id===selSpread?' sel':''}" data-spread="${sp.id}">
       <b>${sp.name}</b><span>${sp.desc}</span></button>`).join('');
  $('catRow').innerHTML = Object.values(CATEGORIES).map(c=>
    `<button type="button" class="cat-opt${c.id===selCategory?' sel':''}" data-cat="${c.id}" title="${c.desc}">${c.name}</button>`).join('');
  document.querySelectorAll('.cat-opt').forEach(b=>b.onclick=()=>{
    selCategory=b.dataset.cat;
    document.querySelectorAll('.cat-opt').forEach(x=>x.classList.toggle('sel',x===b));
  });
  document.querySelectorAll('.spread-opt').forEach(b=>b.onclick=()=>{
    selSpread=b.dataset.spread;
    document.querySelectorAll('.spread-opt').forEach(x=>x.classList.toggle('sel',x===b));
  });
}
$('startBtn').onclick = ()=>{
  const spread = SPREADS[selSpread];
  session = {question:$('question').value.trim(), spread, category:selCategory, shuffled:shuffleDeck(DECK), picks:[]};
  $('shuffleTitle').textContent = '카드를 섞는 중…';
  $('shuffleSub').textContent = session.question ? `“${session.question}”` : '질문을 마음에 새기며 잠시 기다려 주세요';
  $('shuffleStage').innerHTML = [0,1,2,3,4].map(i=>
    `<div class="shuffle-card" style="animation-delay:${i*0.16}s">${cardBack()}</div>`).join('');
  show('shuffle');
  setTimeout(startPick, 2100);
};
$('dailyBtn').onclick = ()=>{
  const d = dailyCard(DECK, todayStr());
  session = {question:'오늘의 카드', spread:SPREADS.one, category:selCategory, picks:[d], daily:true};
  renderReading();
  saveHistory();
  show('reading');
};
$('homeBtn').onclick = ()=>show('home');
$('readingHomeBtn').onclick = ()=>show('home');
$('historyHomeBtn').onclick = ()=>show('home');
$('againBtn').onclick = ()=>show('home');
$('historyBtn').onclick = ()=>{ renderHistory(); show('history'); };

/* 고르기 */
function startPick(){
  const {spread} = session;
  $('pickTitle').textContent = `${spread.name} — 카드를 골라 주세요`;
  renderSlots(); renderFan(); updatePickSub();
  show('pick');
}
function updatePickSub(){
  const {spread, picks} = session;
  $('pickSub').textContent = picks.length < spread.count
    ? `${spread.positions[picks.length].name} 자리에 놓을 카드를 골라 주세요 (${picks.length+1}/${spread.count})`
    : '모든 카드를 골랐습니다';
}
function renderSlots(){
  const {spread, picks} = session;
  $('slots').innerHTML = spread.positions.map((pos,i)=>{
    const p = picks[i];
    return `<div class="slot${p?' filled':''}">
      <div class="pos">${pos.name}</div>
      ${p ? `<div class="flip go"><div class="flip-inner">
              <div class="face ${p.reversed?'rev':''}">${cardArt(p.card)}</div>
              <div class="face back">${cardBack()}</div>
            </div></div>
            <div class="cname">${p.card.name}${p.reversed?' (역)':''}</div>`
          : `<div class="slot-box">✦</div><div class="cname">&nbsp;</div>`}
    </div>`;
  }).join('');
}
function renderFan(){
  // 뒷면 78장 전부 펼쳐서 직접 고르게 한다
  $('fan').innerHTML = session.shuffled.map((s,i)=>
    `<button type="button" class="fan-card" data-i="${i}" aria-label="카드 ${i+1}번 고르기">${cardBack()}</button>`).join('');
  document.querySelectorAll('.fan-card').forEach(b=>b.onclick=()=>pickCard(+b.dataset.i, b));
}
function pickCard(i, btn){
  const {spread, shuffled, picks} = session;
  if(picks.length >= spread.count || btn.disabled) return;
  btn.disabled = true;
  picks.push(shuffled[i]);
  renderSlots(); updatePickSub();
  if(picks.length === spread.count){
    setTimeout(()=>{ renderReading(); saveHistory(); show('reading'); }, 1100);
  }
}

/* 해석 */
function renderReading(){
  const {question, spread, picks} = session;
  const category = session.category || 'general';
  $('readingTitle').textContent = session.daily ? '오늘의 카드' : `${spread.name} 리딩`;
  const catName = (CATEGORIES[category]||{}).name;
  $('readingQuestion').textContent =
    [question && !session.daily ? `질문: ${question}` : '', category!=='general' ? `분야: ${catName}` : '']
    .filter(Boolean).join(' · ');
  $('readingCards').innerHTML = picks.map((p,i)=>{
    const pos = spread.positions[i];
    const areas = [['love','연애'],['work','직업·학업'],['money','금전']].map(([k,label])=>
      `<div class="area${category===k?' focus':''}"><b>${label}</b>${p.card.areas ? p.card.areas[k] : ''}</div>`).join('');
    return `<article class="reading-card">
      <div class="art ${p.reversed?'rev':''}">${cardArt(p.card)}</div>
      <div>
        <div class="pos">${pos.name} — ${pos.meaning}</div>
        <h3>${p.card.name}<span class="badge ${p.reversed?'rev':'up'}">${p.reversed?'역방향':'정방향'}</span></h3>
        <div class="kw">${p.card.en} · ${p.card.keywords}</div>
        <p class="pos-reading">${positionReading(p, pos, category)}</p>
        <p>${p.reversed ? p.card.reversedText : p.card.uprightText}</p>
        <div class="areas">${areas}</div>
        <p class="advice">조언 — ${p.card.advice || ''}</p>
      </div>
    </article>`;
  }).join('');
  $('summaryText').innerHTML = summarize(question, spread, picks, category)
    .split('\n\n').map(t=>`<p>${esc(t)}</p>`).join('');
}

/* 기록 */
const HKEY='tarot-history-v1';
function loadHistory(){
  try{ const v=JSON.parse(localStorage.getItem(HKEY)); return Array.isArray(v)?v:[]; }
  catch(e){ return []; }
}
function saveHistory(){
  if(!session || session.saved) return;
  session.saved = true;
  const list = loadHistory();
  list.unshift({
    id: Date.now(), date: new Date().toISOString(),
    question: session.question, spreadId: session.spread.id, category: session.category || 'general',
    picks: session.picks.map(p=>({id:p.card.id, reversed:p.reversed})),
  });
  try{ localStorage.setItem(HKEY, JSON.stringify(list.slice(0,50))); }catch(e){}
}
function renderHistory(){
  const list = loadHistory();
  if(!list.length){ $('historyList').innerHTML='<div class="empty">아직 기록이 없습니다.<br>첫 리딩을 해 보세요.</div>'; return; }
  $('historyList').innerHTML = list.map(h=>{
    const cards = h.picks.map(p=>DECK.find(c=>c.id===p.id)).filter(Boolean);
    const d = new Date(h.date);
    const when = `${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
    return `<div class="history-card">
      <div class="thumbs">${cards.slice(0,5).map(c=>`<div>${cardArt(c)}</div>`).join('')}</div>
      <div class="meta"><b>${esc(h.question||'(질문 없음)')}</b>
      <span>${(SPREADS[h.spreadId]||{}).name||''} · ${cards.map(c=>c.name).join(', ')} · ${when}</span></div>
      <button type="button" data-view="${h.id}">보기</button>
      <button type="button" data-del="${h.id}" aria-label="기록 삭제">삭제</button>
    </div>`;
  }).join('');
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
    const h = loadHistory().find(x=>x.id===+b.dataset.view); if(!h) return;
    session = {question:h.question, spread:SPREADS[h.spreadId]||SPREADS.one, category:h.category||'general', saved:true,
      picks:h.picks.map(p=>({card:DECK.find(c=>c.id===p.id), reversed:p.reversed})).filter(p=>p.card)};
    renderReading(); show('reading');
  });
  document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{
    const list2 = loadHistory().filter(x=>x.id!==+b.dataset.del);
    try{ localStorage.setItem(HKEY, JSON.stringify(list2)); }catch(e){}
    renderHistory();
  });
}

initHome();
show('home');
