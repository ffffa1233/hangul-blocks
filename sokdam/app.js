'use strict';
/* 속담·격언 공부: 데이터는 data.js의 SOKDAM_DATA */
const TOPICS = ['노력','말','돈','인간관계','지혜','시간','건강','자연','생활','배움'];

function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function dayNumber(d){
  const t = d || new Date();
  return Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 86400000);
}
function todayIndex(count, d){
  if (!count) return -1;
  return ((dayNumber(d) % count) + count) % count;
}
function searchItems(items, query){
  const q = String(query || '').trim().replace(/\s+/g, '');
  if (!q) return items.slice();
  return items.filter(it =>
    [it.text, it.meaning, it.example, it.topic, it.source || '']
      .join(' ').replace(/\s+/g, '').includes(q));
}
function filterItems(items, f){
  let out = items.slice();
  if (f.type && f.type !== 'all') out = out.filter(it => it.type === f.type);
  if (f.topic && f.topic !== 'all') out = out.filter(it => it.topic === f.topic);
  if (f.state === 'done') out = out.filter(it => f.done[it.id]);
  if (f.state === 'todo') out = out.filter(it => !f.done[it.id]);
  if (f.state === 'fav') out = out.filter(it => f.fav[it.id]);
  return searchItems(out, f.query);
}
function shuffle(arr, rand){
  const a = arr.slice(); const r = rand || Math.random;
  for (let i = a.length - 1; i > 0; i--){
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function pickChoices(items, answer, key, rand){
  const pool = shuffle(items.filter(it => it.id !== answer.id && it[key] !== answer[key]), rand);
  const picked = [];
  const seen = new Set([answer[key]]);
  for (const it of pool){
    if (seen.has(it[key])) continue;
    seen.add(it[key]); picked.push(it[key]);
    if (picked.length === 3) break;
  }
  return shuffle([answer[key], ...picked], rand);
}
/* 빈칸 퀴즈: 속담에서 핵심 낱말 하나를 가린다 */
function blankWord(text){
  const words = String(text).split(/\s+/).filter(Boolean);
  const cand = words
    .map((w, i) => ({w: w.replace(/[^가-힣]/g, ''), i}))
    .filter(x => x.w.length >= 2);
  if (!cand.length) return null;
  cand.sort((a, b) => b.w.length - a.w.length);
  const target = cand[0];
  const shown = words.slice();
  shown[target.i] = shown[target.i].replace(target.w, '＿＿');
  return {shown: shown.join(' '), answer: target.w};
}
function makeQuiz(items, kind, rand){
  const r = rand || Math.random;
  let pool = items;
  if (kind === 'blank') pool = items.filter(it => it.type === 'proverb' && blankWord(it.text));
  if (!pool.length) return null;
  const answer = pool[Math.floor(r() * pool.length)];
  if (kind === 'meaning'){
    return {kind, item: answer, prompt: '이 말의 뜻으로 알맞은 것은?',
      question: answer.text, choices: pickChoices(items, answer, 'meaning', r),
      correct: answer.meaning};
  }
  if (kind === 'situation'){
    return {kind, item: answer, prompt: '이 상황에 어울리는 말은?',
      question: answer.example, choices: pickChoices(items, answer, 'text', r),
      correct: answer.text};
  }
  const b = blankWord(answer.text);
  const words = [];
  const seen = new Set([b.answer]);
  for (const it of shuffle(items.filter(x => x.type === 'proverb'), r)){
    const bw = blankWord(it.text);
    if (bw && !seen.has(bw.answer)){ seen.add(bw.answer); words.push(bw.answer); }
    if (words.length === 3) break;
  }
  return {kind, item: answer, prompt: '빈칸에 들어갈 말은?',
    question: b.shown, choices: shuffle([b.answer, ...words], r), correct: b.answer};
}
function cleanState(raw){
  const s = {done:{}, fav:{}, wrong:{}, lastId:null, theme:null, quiz:{right:0, total:0}};
  if (!raw || typeof raw !== 'object') return s;
  for (const k of ['done','fav','wrong']){
    if (raw[k] && typeof raw[k] === 'object' && !Array.isArray(raw[k])){
      for (const [id, v] of Object.entries(raw[k])){
        if (k === 'wrong'){ const n = Number(v); if (Number.isFinite(n) && n > 0) s.wrong[id] = n; }
        else if (v) s[k][id] = true;
      }
    }
  }
  if (typeof raw.lastId === 'string') s.lastId = raw.lastId;
  if (raw.theme === 'dark' || raw.theme === 'light') s.theme = raw.theme;
  if (raw.quiz && typeof raw.quiz === 'object'){
    s.quiz.right = Math.max(0, Number(raw.quiz.right) || 0);
    s.quiz.total = Math.max(0, Number(raw.quiz.total) || 0);
  }
  return s;
}
function parseBackup(text){
  let obj;
  try { obj = JSON.parse(text); } catch (e) { return null; }
  if (!obj || obj.app !== 'sokdam' || !obj.state) return null;
  return cleanState(obj.state);
}

const Logic = {TOPICS, esc, dayNumber, todayIndex, searchItems, filterItems,
  shuffle, pickChoices, blankWord, makeQuiz, cleanState, parseBackup};
if (typeof module !== 'undefined' && module.exports) module.exports = Logic;

if (typeof document !== 'undefined'){
  const DATA = (typeof SOKDAM_DATA !== 'undefined') ? SOKDAM_DATA : [];
  const byId = new Map(DATA.map(it => [it.id, it]));
  const KEY = 'sokdam-v1';
  let state = cleanState(null);
  try { state = cleanState(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) {}
  function save(){
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  const app = document.getElementById('app');
  const themeBtn = document.getElementById('themeBtn');
  function applyTheme(){
    const dark = state.theme ? state.theme === 'dark'
      : window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    themeBtn.textContent = dark ? '밝게' : '어둡게';
  }
  themeBtn.addEventListener('click', () => {
    state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    save(); applyTheme();
  });
  applyTheme();

  let view = 'home';
  let filter = {type:'all', topic:'all', state:'all', query:''};
  let quizKind = 'meaning';
  let quiz = null;
  let quizPicked = null;

  function typeName(it){ return it.type === 'maxim' ? '격언' : '속담'; }
  function tags(it){
    return `<span class="tag">${typeName(it)}</span><span class="tag">${esc(it.topic)}</span>` +
      (it.source ? `<span class="tag">${esc(it.source)}</span>` : '');
  }
  function setView(v){
    view = v;
    document.querySelectorAll('.tabs button').forEach(b =>
      b.setAttribute('aria-current', b.dataset.view === v ? 'page' : 'false'));
    render();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('.tabs button').forEach(b =>
    b.addEventListener('click', () => setView(b.dataset.view)));
  document.getElementById('brandBtn').addEventListener('click', () => setView('home'));

  function counts(){
    const pro = DATA.filter(it => it.type === 'proverb');
    const max = DATA.filter(it => it.type === 'maxim');
    const done = DATA.filter(it => state.done[it.id]).length;
    return {pro: pro.length, max: max.length, done, total: DATA.length,
      fav: DATA.filter(it => state.fav[it.id]).length,
      wrong: DATA.filter(it => state.wrong[it.id] > 0).length};
  }

  function homeHtml(){
    const c = counts();
    const today = DATA[todayIndex(DATA.length)];
    const last = state.lastId && byId.get(state.lastId);
    const pct = c.total ? Math.round(c.done / c.total * 100) : 0;
    return `
    <h1>오늘의 ${today ? typeName(today) : '속담'}</h1>
    ${today ? `<section class="card">
      <div>${tags(today)}</div>
      <p class="today-text">${esc(today.text)}</p>
      ${today.source ? `<p class="meta">— ${esc(today.source)}</p>` : ''}
      <p class="meaning">${esc(today.meaning)}</p>
      <div class="example"><span class="label">이럴 때 써요</span>${esc(today.example)}</div>
      <div class="row">
        <button class="btn primary" data-open="${today.id}">크게 보기</button>
        <button class="btn" id="randomBtn">아무거나 하나</button>
      </div>
    </section>` : '<p class="empty">자료가 없습니다.</p>'}
    <h2>내 진도</h2>
    <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
    <p class="meta">전체 ${c.total}개 중 ${c.done}개 공부함 (${pct}%)</p>
    <div class="stats">
      <div class="stat"><b>${c.pro}</b><span>속담</span></div>
      <div class="stat"><b>${c.max}</b><span>격언</span></div>
      <div class="stat"><b>${c.fav}</b><span>즐겨찾기</span></div>
      <div class="stat"><b>${c.wrong}</b><span>틀린 것</span></div>
    </div>
    ${last ? `<div class="row"><button class="btn" data-open="${last.id}">이어서 보기: ${esc(last.text)}</button></div>` : ''}
    <h2>주제로 골라 보기</h2>
    <div class="chips">${TOPICS.map(t =>
      `<button class="chip" data-topic="${t}">${t}</button>`).join('')}</div>`;
  }

  function listHtml(){
    const items = filterItems(DATA, {...filter, done: state.done, fav: state.fav});
    const chip = (group, val, label) =>
      `<button class="chip" data-f="${group}:${val}" aria-pressed="${filter[group] === val}">${label}</button>`;
    return `
    <h1>목록</h1>
    <input class="search" id="searchInput" type="search" placeholder="속담·뜻·예문으로 찾기"
      value="${esc(filter.query)}" aria-label="검색">
    <div class="chips">${chip('type','all','전체')}${chip('type','proverb','속담')}${chip('type','maxim','격언')}
      ${chip('state','all','모두')}${chip('state','todo','아직 안 한 것')}${chip('state','done','공부한 것')}${chip('state','fav','즐겨찾기')}</div>
    <div class="chips">${chip('topic','all','모든 주제')}${TOPICS.map(t => chip('topic', t, t)).join('')}</div>
    <p class="meta">${items.length}개</p>
    <div class="list">${items.length ? items.map(it => `
      <button class="item" data-open="${it.id}">
        <span class="grow"><span class="t">${esc(it.text)}</span>
        <span class="m">${esc(it.meaning)}</span></span>
        ${state.fav[it.id] ? '<span class="mark fav">★</span>' : ''}
        ${state.done[it.id] ? '<span class="mark done">공부함</span>' : ''}
      </button>`).join('') : '<p class="empty">찾는 말이 없습니다. 검색어를 바꿔 보세요.</p>'}
    </div>`;
  }

  function detailHtml(it){
    const idx = DATA.findIndex(x => x.id === it.id);
    const prev = DATA[(idx - 1 + DATA.length) % DATA.length];
    const next = DATA[(idx + 1) % DATA.length];
    return `
    <p class="meta">${idx + 1} / ${DATA.length}</p>
    <section class="card">
      <div style="text-align:center">${tags(it)}</div>
      <p class="detail-text">${esc(it.text)}</p>
      ${it.source ? `<p class="source">— ${esc(it.source)}</p>` : ''}
      <h2>쉬운 뜻</h2>
      <p class="meaning">${esc(it.meaning)}</p>
      <h2>이럴 때 써요</h2>
      <div class="example">${esc(it.example)}</div>
      <div class="row">
        <button class="btn ${state.done[it.id] ? 'on' : ''}" id="doneBtn">${state.done[it.id] ? '공부함 ✓' : '공부했어요'}</button>
        <button class="btn ${state.fav[it.id] ? 'on' : ''}" id="favBtn">${state.fav[it.id] ? '★ 즐겨찾기' : '☆ 즐겨찾기'}</button>
      </div>
    </section>
    <div class="row">
      <button class="btn" data-open="${prev.id}">← 이전</button>
      <button class="btn" id="toListBtn">목록으로</button>
      <button class="btn" data-open="${next.id}">다음 →</button>
    </div>`;
  }

  function quizHtml(){
    if (!quiz){ quiz = makeQuiz(DATA, quizKind); quizPicked = null; }
    const kindBtn = (k, label) =>
      `<button class="chip" data-kind="${k}" aria-pressed="${quizKind === k}">${label}</button>`;
    let body = '';
    if (quiz){
      const answered = quizPicked !== null;
      body = `<section class="card">
        <p class="meta">${esc(quiz.prompt)} · ${typeName(quiz.item)} · ${esc(quiz.item.topic)}</p>
        <p class="quiz-q">${esc(quiz.question)}</p>
        <div class="choices">${quiz.choices.map((ch, i) => {
          let cls = 'choice';
          if (answered && ch === quiz.correct) cls += ' correct';
          else if (answered && i === quizPicked) cls += ' wrong';
          return `<button class="${cls}" data-choice="${i}" ${answered ? 'disabled' : ''}>${esc(ch)}</button>`;
        }).join('')}</div>
        ${answered ? `<div class="feedback ${quiz.choices[quizPicked] === quiz.correct ? 'good' : 'bad'}">
          ${quiz.choices[quizPicked] === quiz.correct ? '맞았어요.' : '아쉬워요. 정답을 확인해 보세요.'}
          <div style="color:var(--ink);font-weight:400;margin-top:6px">
            <b>${esc(quiz.item.text)}</b>${quiz.item.source ? ` — ${esc(quiz.item.source)}` : ''}<br>
            ${esc(quiz.item.meaning)}<br><span class="meta">${esc(quiz.item.example)}</span>
          </div></div>
          <div class="row"><button class="btn primary" id="nextQuizBtn">다음 문제</button>
          <button class="btn" data-open="${quiz.item.id}">이 말 크게 보기</button></div>` : ''}
      </section>`;
    } else body = '<p class="empty">문제를 만들 자료가 없습니다.</p>';
    const rate = state.quiz.total ? Math.round(state.quiz.right / state.quiz.total * 100) : 0;
    return `<h1>퀴즈</h1>
    <div class="chips">${kindBtn('meaning','뜻 맞히기')}${kindBtn('blank','빈칸 채우기')}${kindBtn('situation','상황에 맞는 말')}</div>
    <p class="meta">지금까지 ${state.quiz.total}문제 중 ${state.quiz.right}문제 맞힘${state.quiz.total ? ` (${rate}%)` : ''}</p>
    ${body}`;
  }

  function reviewHtml(){
    const wrong = DATA.filter(it => state.wrong[it.id] > 0)
      .sort((a, b) => state.wrong[b.id] - state.wrong[a.id]);
    const fav = DATA.filter(it => state.fav[it.id]);
    const row = it => `<button class="item" data-open="${it.id}">
      <span class="grow"><span class="t">${esc(it.text)}</span>
      <span class="m">${esc(it.meaning)}</span></span>
      ${state.wrong[it.id] ? `<span class="mark">${state.wrong[it.id]}번 틀림</span>` : ''}
    </button>`;
    return `<h1>복습</h1>
    <h2>틀린 것 (${wrong.length}개)</h2>
    <div class="list">${wrong.length ? wrong.map(row).join('') :
      '<p class="empty">아직 틀린 것이 없습니다. 퀴즈를 풀어 보세요.</p>'}</div>
    ${wrong.length ? '<div class="row"><button class="btn primary" id="reviewQuizBtn">틀린 것만 퀴즈로</button></div>' : ''}
    <h2>즐겨찾기 (${fav.length}개)</h2>
    <div class="list">${fav.length ? fav.map(row).join('') :
      '<p class="empty">즐겨찾기한 말이 없습니다.</p>'}</div>
    <h2>백업</h2>
    <section class="card">
      <p class="meta">진도를 파일로 내려받거나, 다른 기기에서 가져올 수 있습니다.</p>
      <div class="row">
        <button class="btn" id="exportBtn">백업 내려받기</button>
        <button class="btn" id="importBtn">백업 가져오기</button>
      </div>
      <textarea class="backup" id="backupText" placeholder="가져올 백업 내용을 여기에 붙여 넣으세요" aria-label="백업 내용"></textarea>
      <p class="meta" id="backupMsg"></p>
    </section>`;
  }

  let currentId = null;
  function render(){
    if (view === 'home') app.innerHTML = homeHtml();
    else if (view === 'list') app.innerHTML = listHtml();
    else if (view === 'detail'){
      const it = byId.get(currentId) || DATA[0];
      app.innerHTML = it ? detailHtml(it) : '<p class="empty">자료가 없습니다.</p>';
    }
    else if (view === 'quiz') app.innerHTML = quizHtml();
    else if (view === 'review') app.innerHTML = reviewHtml();
    bind();
  }
  function openItem(id){
    if (!byId.has(id)) return;
    currentId = id; state.lastId = id; save();
    view = 'detail';
    document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-current', 'false'));
    render(); window.scrollTo(0, 0);
  }
  function bind(){
    app.querySelectorAll('[data-open]').forEach(b =>
      b.addEventListener('click', () => openItem(b.dataset.open)));
    app.querySelectorAll('[data-topic]').forEach(b =>
      b.addEventListener('click', () => { filter.topic = b.dataset.topic; setView('list'); }));
    app.querySelectorAll('[data-f]').forEach(b =>
      b.addEventListener('click', () => {
        const [g, v] = b.dataset.f.split(':'); filter[g] = v; render();
      }));
    const si = document.getElementById('searchInput');
    if (si) si.addEventListener('input', () => {
      filter.query = si.value;
      const pos = si.selectionStart;
      render();
      const n = document.getElementById('searchInput');
      if (n){ n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} }
    });
    const rb = document.getElementById('randomBtn');
    if (rb) rb.addEventListener('click', () =>
      openItem(DATA[Math.floor(Math.random() * DATA.length)].id));
    const db = document.getElementById('doneBtn');
    if (db) db.addEventListener('click', () => {
      if (state.done[currentId]) delete state.done[currentId];
      else state.done[currentId] = true;
      save(); render();
    });
    const fb = document.getElementById('favBtn');
    if (fb) fb.addEventListener('click', () => {
      if (state.fav[currentId]) delete state.fav[currentId];
      else state.fav[currentId] = true;
      save(); render();
    });
    const tl = document.getElementById('toListBtn');
    if (tl) tl.addEventListener('click', () => setView('list'));
    app.querySelectorAll('[data-kind]').forEach(b =>
      b.addEventListener('click', () => { quizKind = b.dataset.kind; quiz = null; render(); }));
    app.querySelectorAll('[data-choice]').forEach(b =>
      b.addEventListener('click', () => {
        if (quizPicked !== null) return;
        quizPicked = Number(b.dataset.choice);
        state.quiz.total += 1;
        if (quiz.choices[quizPicked] === quiz.correct){
          state.quiz.right += 1;
          if (state.wrong[quiz.item.id]){
            state.wrong[quiz.item.id] -= 1;
            if (state.wrong[quiz.item.id] <= 0) delete state.wrong[quiz.item.id];
          }
        } else {
          state.wrong[quiz.item.id] = (state.wrong[quiz.item.id] || 0) + 1;
        }
        save(); render();
      }));
    const nq = document.getElementById('nextQuizBtn');
    if (nq) nq.addEventListener('click', () => { quiz = null; render(); });
    const rq = document.getElementById('reviewQuizBtn');
    if (rq) rq.addEventListener('click', () => {
      const wrong = DATA.filter(it => state.wrong[it.id] > 0);
      if (wrong.length >= 4){ quiz = makeQuiz(wrong, 'meaning'); }
      else if (wrong.length){
        quiz = makeQuiz(DATA, 'meaning');
        quiz.item = wrong[0];
        quiz.question = wrong[0].text;
        quiz.correct = wrong[0].meaning;
        quiz.choices = pickChoices(DATA, wrong[0], 'meaning');
      }
      quizKind = 'meaning'; quizPicked = null; setView('quiz');
    });
    const ex = document.getElementById('exportBtn');
    if (ex) ex.addEventListener('click', () => {
      const text = JSON.stringify({app:'sokdam', version:1, state}, null, 2);
      const ta = document.getElementById('backupText');
      if (ta) ta.value = text;
      try {
        const blob = new Blob([text], {type:'application/json'});
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'sokdam-backup.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      } catch (e) {}
    });
    const im = document.getElementById('importBtn');
    if (im) im.addEventListener('click', () => {
      const ta = document.getElementById('backupText');
      const msg = document.getElementById('backupMsg');
      const parsed = parseBackup(ta ? ta.value : '');
      if (!parsed){
        if (msg) msg.textContent = '이 앱의 백업이 아니거나 내용이 깨져 있어 가져오지 않았습니다. 지금 진도는 그대로입니다.';
        return;
      }
      state = parsed; save(); applyTheme(); render();
    });
  }
  const params = new URLSearchParams(location.search);
  const v = params.get('view');
  if (v === 'detail' && byId.has(params.get('id'))){ currentId = params.get('id'); view = 'detail'; }
  else if (['home','list','quiz','review'].includes(v)) view = v;
  if (params.get('kind') && ['meaning','blank','situation'].includes(params.get('kind')))
    quizKind = params.get('kind');
  document.querySelectorAll('.tabs button').forEach(b =>
    b.setAttribute('aria-current', b.dataset.view === view ? 'page' : 'false'));
  render();
}
