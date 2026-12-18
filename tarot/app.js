const DECK = buildDeck();
const $ = id => document.getElementById(id);
const SCREENS = ['home','shuffle','pick','reading','history'];
let selSpread = 'three';
let selCategory = 'general';
let session = null; // {question, spread, shuffled, picks:[]}
let flowToken = 0; // 섞기/뒤집기 타이머가 화면 이동 뒤에 발동하지 않게 막는 세대 번호
function cancelFlow(){ flowToken++; }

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
       <b>${sp.name}<em class="spread-count">${sp.count}장</em></b><span>${sp.desc}</span></button>`).join('');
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
  const mine = session = {question:$('question').value.trim(), spread, category:selCategory, shuffled:shuffleDeck(DECK), picks:[]};
  $('shuffleTitle').textContent = '카드를 섞는 중…';
  $('shuffleSub').textContent = session.question ? `“${session.question}”` : '질문을 마음에 새기며 잠시 기다려 주세요';
  $('shuffleStage').innerHTML = [0,1,2,3,4].map(i=>
    `<div class="shuffle-card" style="animation-delay:${i*0.16}s">${cardBack()}</div>`).join('');
  show('shuffle');
  const token = ++flowToken;
  const wait = matchMedia('(prefers-reduced-motion: reduce)').matches ? 350 : 2100;
  setTimeout(()=>{ if(token===flowToken && session===mine) startPick(); }, wait);
};
$('question').addEventListener('keydown', e=>{ if(e.key==='Enter') $('startBtn').click(); });
$('dailyBtn').onclick = ()=>{
  cancelFlow();
  const today = todayStr();
  const d = dailyCard(DECK, today);
  session = {question:'오늘의 카드', spread:SPREADS.one, category:selCategory, picks:[d], daily:true, dailyDate:today};
  renderReading();
  saveHistory();
  show('reading');
};
$('homeBtn').onclick = ()=>{ cancelFlow(); show('home'); };
$('readingHomeBtn').onclick = ()=>show('home');
$('historyHomeBtn').onclick = ()=>show('home');
$('againBtn').onclick = ()=>{ $('question').value=''; show('home'); $('question').focus(); };
$('historyBtn').onclick = ()=>{ cancelFlow(); renderHistory(); show('history'); };

/* 고르기 */
function startPick(){
  if(!session || !session.shuffled) return;
  const {spread} = session;
  $('pickTitle').textContent = `${spread.name} — 카드를 골라 주세요`;
  $('slots').dataset.count = spread.count;
  renderSlots(); renderFan(); updatePickSub();
  $('slots').scrollLeft = 0;
  show('pick');
}
function updatePickSub(){
  const {spread, picks} = session;
  $('pickSub').textContent = picks.length < spread.count
    ? `${spread.positions[picks.length].name} 자리에 놓을 카드를 골라 주세요 (${picks.length+1}/${spread.count})`
    : '모든 카드를 골랐습니다';
}
function renderSlots(animateIdx){
  const {spread, picks} = session;
  $('slots').innerHTML = spread.positions.map((pos,i)=>{
    const p = picks[i];
    return `<div class="slot${p?' filled':''}${i===picks.length && picks.length<spread.count?' next':''}">
      <div class="pos">${pos.name}</div>
      ${p ? `<div class="flip"><div class="flip-inner${i===animateIdx?' anim':''}">
              <div class="face front">${cardBack()}</div>
              <div class="face back ${p.reversed?'rev':''}">${cardArt(p.card)}</div>
            </div></div>
            <div class="cname${i===animateIdx?' anim':''}">${p.card.name}${p.reversed?' (역)':''}</div>`
          : `<div class="slot-box">✦</div><div class="cname">&nbsp;</div>`}
    </div>`;
  }).join('');
  $('undoBtn').disabled = picks.length===0;
}
function renderFan(){
  // 뒷면 78장 전부 펼쳐서 직접 고르게 한다 (이미 고른 카드는 비활성 유지)
  const picked = new Set(session.picks.map(p=>session.shuffled.indexOf(p)));
  $('fan').innerHTML = session.shuffled.map((s,i)=>
    `<button type="button" class="fan-card" data-i="${i}" ${picked.has(i)?'disabled':''} aria-label="카드 ${i+1}번 고르기">${cardBack()}</button>`).join('');
  document.querySelectorAll('.fan-card').forEach(b=>b.onclick=()=>pickCard(+b.dataset.i, b));
}
function pickCard(i, btn){
  const mine = session;
  const {spread, shuffled, picks} = mine;
  if(picks.length >= spread.count || btn.disabled) return;
  btn.disabled = true;
  picks.push(shuffled[i]);
  renderSlots(picks.length-1); updatePickSub();
  const slotEl = $('slots').children[picks.length-1];
  if(slotEl) $('slots').scrollTo({left: slotEl.offsetLeft - ($('slots').clientWidth - slotEl.clientWidth)/2, behavior:'smooth'});
  if(picks.length === spread.count){
    document.querySelectorAll('.fan-card').forEach(b=>b.disabled = true);
    const token = ++flowToken;
    const wait = matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 1100;
    setTimeout(()=>{ if(token===flowToken && session===mine){ renderReading(); saveHistory(); show('reading'); } }, wait);
  }
}
$('undoBtn').onclick = ()=>{
  if(!session || !session.picks.length) return;
  cancelFlow(); // 마지막 장 뒤집기 대기 중이었다면 해석으로 넘어가지 않게
  session.picks.pop();
  renderSlots(); renderFan(); updatePickSub();
};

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
    const core = p.reversed ? p.card.revShort : p.card.upShort;
    const caution = p.reversed
      ? `카드가 거꾸로 나왔어요. “${p.card.revShort}” 쪽을 특히 조심하세요.`
      : `좋은 쪽으로 나왔지만, “${p.card.revShort}” 쪽으로 기울지 않게 조심하세요.`;
    const areas = [['love','연애'],['work','직업·학업'],['money','금전']]
      .map(([k,label])=>
        `<div class="area${k===category?' focus':''}"><b>${label}</b>${p.card.areas ? p.card.areas[k] : ''}</div>`).join('');
    return `<article class="reading-card">
      <div class="art ${p.reversed?'rev':''}">${cardArt(p.card)}</div>
      <div>
        <div class="pos">${pos.name} 자리 — ${pos.meaning}</div>
        <h3>${p.card.name}<span class="badge ${p.reversed?'rev':'up'}">${p.reversed?'거꾸로 나옴 (역방향)':'똑바로 나옴 (정방향)'}</span></h3>
        <p class="core-line">핵심 한 줄: ${core}</p>
        <h4>이 자리는 무슨 뜻인가요</h4>
        <p class="pos-reading">${positionReading(p, pos, category)}</p>
        <h4>지금은 어떤 상황인가요</h4>
        <p>${p.reversed ? p.card.reversedText : p.card.uprightText}</p>
        <h4>분야별로 보면</h4>
        <div class="areas">${areas}</div>
        <h4>이렇게 해보세요</h4>
        <p class="advice${category==='health'?' focus':''}">${p.card.advice || ''}</p>
        <h4>조심할 점</h4>
        <p class="caution">${caution}</p>
      </div>
    </article>`;
  }).join('');
  $('summaryText').innerHTML = summarize(question, spread, picks, category)
    .split('\n\n').map(t=>{
      const nl = t.indexOf('\n');
      return nl>0 ? `<h4>${esc(t.slice(0,nl))}</h4><p>${esc(t.slice(nl+1))}</p>` : `<p>${esc(t)}</p>`;
    }).join('');
}

/* 기록 */
const HKEY='tarot-history-v1';
function loadHistory(){
  let v;
  try{ v=JSON.parse(localStorage.getItem(HKEY)); }catch(e){ return []; }
  if(!Array.isArray(v)) return [];
  const cardIds = new Set(DECK.map(c=>c.id));
  // 깨진 기록(형식 오류·없는 카드·자리 수 불일치)은 버려서 기록 화면이 죽지 않게 한다
  return v.filter(h=>h && typeof h==='object'
      && Number.isFinite(h.id)
      && SPREADS[h.spreadId]
      && Array.isArray(h.picks) && h.picks.length===SPREADS[h.spreadId].count
      && h.picks.every(p=>p && cardIds.has(p.id))
      && !Number.isNaN(Date.parse(h.date)))
    .map(h=>({id:h.id, date:h.date,
      question: typeof h.question==='string' ? h.question : '',
      spreadId:h.spreadId,
      category: CATEGORIES[h.category] ? h.category : 'general',
      picks:h.picks.map(p=>({id:p.id, reversed:!!p.reversed}))}))
    .slice(0,50);
}
function saveHistory(){
  if(!session || session.saved) return;
  session.saved = true;
  const list = loadHistory();
  // 오늘의 카드는 같은 날 다시 봐도 기록을 중복으로 쌓지 않는다
  if(session.daily && list.some(h=>h.spreadId==='one' && h.question==='오늘의 카드'
      && todayStr(new Date(h.date))===session.dailyDate)) return;
  let id = Date.now();
  while(list.some(h=>h.id===id)) id++;
  list.unshift({
    id, date: new Date().toISOString(),
    question: session.question, spreadId: session.spread.id, category: session.category || 'general',
    picks: session.picks.map(p=>({id:p.card.id, reversed:p.reversed})),
  });
  try{ localStorage.setItem(HKEY, JSON.stringify(list.slice(0,50))); }catch(e){}
}
function renderHistory(){
  const list = loadHistory();
  if(!list.length){ $('historyList').innerHTML='<div class="empty">아직 기록이 없습니다.<br>첫 리딩을 해 보세요.</div>'; return; }
  $('historyList').innerHTML = list.map(h=>{
    const cards = h.picks.map(p=>DECK.find(c=>c.id===p.id));
    const d = new Date(h.date);
    const when = `${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
    const isDaily = h.spreadId==='one' && h.question==='오늘의 카드';
    const spreadName = isDaily ? '오늘의 카드' : SPREADS[h.spreadId].name;
    const catName = h.category!=='general' ? ` · ${CATEGORIES[h.category].name}` : '';
    return `<div class="history-card">
      <div class="thumbs">${h.picks.slice(0,5).map((p,i)=>`<div class="${p.reversed?'rev':''}">${cardArt(cards[i])}</div>`).join('')}</div>
      <div class="meta"><b>${esc(h.question||'(질문 없음)')}</b>
      <span>${spreadName}${catName} · ${cards.map((c,i)=>c.name+(h.picks[i].reversed?' (역)':'')).join(', ')} · ${when}</span></div>
      <button type="button" data-view="${h.id}">보기</button>
      <button type="button" data-del="${h.id}" aria-label="기록 삭제">삭제</button>
    </div>`;
  }).join('');
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
    const h = loadHistory().find(x=>x.id===+b.dataset.view); if(!h) return;
    session = {question:h.question, spread:SPREADS[h.spreadId], category:h.category, saved:true,
      daily: h.spreadId==='one' && h.question==='오늘의 카드',
      picks:h.picks.map(p=>({card:DECK.find(c=>c.id===p.id), reversed:p.reversed}))};
    renderReading(); show('reading');
  });
  document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{
    if(!confirm('이 리딩 기록을 삭제할까요?')) return;
    const list2 = loadHistory().filter(x=>x.id!==+b.dataset.del);
    try{ localStorage.setItem(HKEY, JSON.stringify(list2)); }catch(e){}
    renderHistory();
  });
}

initHome();
show('home');
