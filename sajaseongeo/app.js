'use strict';
/* 사자성어 공부 웹앱
   데이터: data.js (사자성어 412개, 글자마다 훈음)
   저장: localStorage 'sajaseongeo-v1' {done:[], fav:[], wrong:{번호:횟수}, last, theme} */

const DATA = (typeof window !== 'undefined' && window.SAJASEONGEO) ? window.SAJASEONGEO : null;
const TOTAL = DATA ? DATA.items.length : 412;

function itemByNo(items, n){ return items.find(x => x.n === n) || null; }
function searchItems(items, q, topic){
  const s = String(q || '').trim();
  let out = items.slice();
  if (topic) out = out.filter(x => x.topic === topic);
  if (!s) return out;
  return out.filter(x =>
    x.hanja.includes(s) || x.reading.includes(s) || x.meaning.includes(s) ||
    x.topic.includes(s) || x.hun.some(h => h.includes(s)) || String(x.n) === s);
}
function shuffle(arr, rand){
  const a = arr.slice(); const r = rand || Math.random;
  for (let i = a.length - 1; i > 0; i--){
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function pickChoices(pool, answer, count, rand){
  const others = shuffle([...new Set(pool.filter(x => x !== answer))], rand).slice(0, count - 1);
  return shuffle([answer, ...others], rand);
}
/* 퀴즈: meaning(한자→뜻), hanja(뜻·독음→한자), blank(빈 글자 채우기), hun(글자→훈음) */
function makeQuestion(items, kind, rand){
  const r = rand || Math.random;
  const it = items[Math.floor(r() * items.length)];
  if (kind === 'meaning'){
    return { kind, no: it.n, prompt: it.hanja, sub: it.reading + ' · 뜻은?',
      answer: it.meaning, choices: pickChoices(items.map(x => x.meaning), it.meaning, 4, r) };
  }
  if (kind === 'hanja'){
    return { kind, no: it.n, prompt: it.reading, sub: it.meaning,
      answer: it.hanja, choices: pickChoices(items.map(x => x.hanja), it.hanja, 4, r) };
  }
  if (kind === 'blank'){
    const idx = Math.floor(r() * 4);
    const chars = [...it.hanja];
    const answer = chars[idx];
    const shown = chars.map((c, i) => i === idx ? '□' : c).join('');
    const pool = items.flatMap(x => [...x.hanja]);
    return { kind, no: it.n, prompt: shown, sub: it.reading + ' · 빈 글자는?',
      answer, choices: pickChoices(pool, answer, 4, r) };
  }
  const idx = Math.floor(r() * 4);
  const ch = [...it.hanja][idx];
  return { kind: 'hun', no: it.n, prompt: ch, sub: it.hanja + ' (' + it.reading + ')의 이 글자 훈음은?',
    answer: it.hun[idx], choices: pickChoices(items.flatMap(x => x.hun), it.hun[idx], 4, r) };
}
function defaultState(){ return { done: [], fav: [], wrong: {}, last: 1, theme: '' }; }
function sanitizeState(raw, total){
  const s = defaultState(); const max = total || TOTAL;
  if (!raw || typeof raw !== 'object') return s;
  const nums = a => Array.isArray(a)
    ? [...new Set(a.filter(x => Number.isInteger(x) && x >= 1 && x <= max))] : [];
  s.done = nums(raw.done); s.fav = nums(raw.fav);
  if (raw.wrong && typeof raw.wrong === 'object'){
    for (const [k, v] of Object.entries(raw.wrong)){
      const n = Number(k);
      if (Number.isInteger(n) && n >= 1 && n <= max && Number.isFinite(v) && v > 0)
        s.wrong[n] = Math.min(999, Math.floor(v));
    }
  }
  if (Number.isInteger(raw.last) && raw.last >= 1 && raw.last <= max) s.last = raw.last;
  if (raw.theme === 'dark' || raw.theme === 'light') s.theme = raw.theme;
  return s;
}
function exportBackup(state){
  return JSON.stringify({ app: 'sajaseongeo', version: 1, state: sanitizeState(state) }, null, 1);
}
function importBackup(text){
  let obj;
  try { obj = JSON.parse(text); } catch (e){ return null; }
  if (!obj || obj.app !== 'sajaseongeo' || !obj.state) return null;
  return sanitizeState(obj.state);
}
function todayNo(date, total){
  const d = date || new Date();
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return (day % total) + 1;
}
if (typeof module !== 'undefined' && module.exports){
  module.exports = { itemByNo, searchItems, shuffle, pickChoices, makeQuestion,
    defaultState, sanitizeState, exportBackup, importBackup, todayNo };
}

/* ---------- 브라우저 UI ---------- */
if (typeof document !== 'undefined' && DATA){
  const ITEMS = DATA.items, TOPICS = DATA.topics;
  const KEY = 'sajaseongeo-v1';
  let state = defaultState();
  try { state = sanitizeState(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e){}
  let view = 'home';
  let currentNo = state.last || 1;
  let listTopic = '', listQuery = '', listFilter = 'all';
  let quiz = null, quizKind = 'meaning', quizScore = { ok: 0, total: 0 }, quizPicked = null;
  let writeNo = currentNo, writeIdx = 0, guideOn = true;

  const app = document.getElementById('app');
  const esc = s => String(s).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e){} }
  function applyTheme(){
    const dark = state.theme === 'dark' ||
      (!state.theme && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.getElementById('themeBtn').textContent = dark ? '밝게' : '어둡게';
  }
  document.getElementById('themeBtn').addEventListener('click', () => {
    state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    save(); applyTheme();
  });
  document.getElementById('brandBtn').addEventListener('click', () => go('home'));
  document.querySelectorAll('.tabs button').forEach(b =>
    b.addEventListener('click', () => go(b.dataset.view)));

  function go(v, no){
    view = v;
    if (no){ currentNo = no; state.last = no; save(); }
    if (v === 'quiz' && !quiz) newQuestion();
    render(); app.focus({ preventScroll: true }); window.scrollTo(0, 0);
  }
  function markTabs(){
    document.querySelectorAll('.tabs button').forEach(b =>
      b.classList.toggle('on', b.dataset.view === view ||
        (view === 'detail' && b.dataset.view === 'list')));
  }
  function hunRow(it){
    return '<div class="hunrow">' + [...it.hanja].map((ch, i) =>
      `<div class="huncell"><div class="ch hanja">${esc(ch)}</div><div class="hun">${esc(it.hun[i])}</div></div>`
    ).join('') + '</div>';
  }

  function viewHome(){
    const today = itemByNo(ITEMS, todayNo(new Date(), ITEMS.length));
    const last = itemByNo(ITEMS, state.last);
    const pct = Math.round(state.done.length / ITEMS.length * 100);
    const wrongCount = Object.keys(state.wrong).length;
    return `
    <h1>오늘도 한마디씩</h1>
    <p class="sub">사자성어 ${ITEMS.length}개, 하루 조금씩 소리 내어 읽고 뜻을 익혀 보세요.</p>
    <div class="grid home-grid">
      <section class="card">
        <div class="sub" style="margin:0">오늘의 사자성어 · ${esc(today.topic)}</div>
        <div class="today-hanja hanja">${esc(today.hanja)}</div>
        <div class="today-reading">${esc(today.reading)}</div>
        <p class="meaning">${esc(today.meaning)}</p>
        ${hunRow(today)}
        <div class="row mt">
          <button class="btn primary" data-act="open" data-no="${today.n}">자세히 보기</button>
          <button class="btn" data-act="write" data-no="${today.n}">따라 쓰기</button>
        </div>
      </section>
      <section class="card">
        <div class="stat3">
          <div><div class="big-num">${state.done.length}</div><div class="lab">공부한 것 / ${ITEMS.length}</div></div>
          <div><div class="big-num">${state.fav.length}</div><div class="lab">즐겨찾기</div></div>
          <div><div class="big-num">${wrongCount}</div><div class="lab">틀린 것</div></div>
        </div>
        <div class="progress mt" aria-label="진도 ${pct}%"><i style="width:${pct}%"></i></div>
        <p class="sub mt" style="margin-bottom:8px">진도 ${pct}% · 마지막으로 본 것은 ${esc(last.hanja)} (${esc(last.reading)})</p>
        <div class="row">
          <button class="btn primary" data-act="open" data-no="${last.n}">이어서 공부하기</button>
          <button class="btn" data-act="go" data-view="quiz">퀴즈 풀기</button>
        </div>
        <h2>주제별로 보기</h2>
        <div class="chips">${TOPICS.map(t =>
          `<button class="chip" data-act="topic" data-topic="${esc(t)}">${esc(t)}</button>`).join('')}
        </div>
      </section>
    </div>`;
  }

  function viewList(){
    let items = searchItems(ITEMS, listQuery, listTopic);
    if (listFilter === 'done') items = items.filter(x => state.done.includes(x.n));
    if (listFilter === 'todo') items = items.filter(x => !state.done.includes(x.n));
    if (listFilter === 'fav') items = items.filter(x => state.fav.includes(x.n));
    return `
    <h1>사자성어 목록</h1>
    <p class="sub">${items.length}개가 보입니다. 한자·독음·뜻·주제로 찾을 수 있어요.</p>
    <div class="searchbar">
      <input type="search" id="q" placeholder="예: 일석이조, 一石, 이익" value="${esc(listQuery)}" aria-label="검색">
    </div>
    <div class="chips">
      <button class="chip ${!listTopic ? 'on' : ''}" data-act="topic" data-topic="">전체 주제</button>
      ${TOPICS.map(t => `<button class="chip ${listTopic === t ? 'on' : ''}" data-act="topic" data-topic="${esc(t)}">${esc(t)}</button>`).join('')}
    </div>
    <div class="chips">
      ${[['all','모두'],['done','공부함'],['todo','아직 안 함'],['fav','즐겨찾기']].map(([v,lab]) =>
        `<button class="chip ${listFilter === v ? 'on' : ''}" data-act="filter" data-f="${v}">${lab}</button>`).join('')}
    </div>
    ${items.length ? `<div class="linelist">${items.map(x => `
      <button class="lineitem" data-act="open" data-no="${x.n}">
        <span class="no">${x.n}</span>
        <span><span class="hj hanja">${esc(x.hanja)}</span><br><span class="rd">${esc(x.reading)} · ${esc(x.topic)}</span></span>
        <span class="mark ${state.done.includes(x.n) ? 'done' : ''}">${state.done.includes(x.n) ? '공부함' : ''}${state.fav.includes(x.n) ? ' ★' : ''}</span>
      </button>`).join('')}</div>`
    : '<div class="empty">찾는 사자성어가 없습니다.</div>'}`;
  }

  function viewDetail(){
    const it = itemByNo(ITEMS, currentNo);
    const done = state.done.includes(it.n), fav = state.fav.includes(it.n);
    return `
    <p class="sub" style="margin:0">${it.n} / ${ITEMS.length} · ${esc(it.topic)}</p>
    <div class="detail-hanja hanja">${esc(it.hanja)}</div>
    <div class="detail-reading">${esc(it.reading)}</div>
    <p class="detail-meaning">${esc(it.meaning)}</p>
    <div class="chargrid">${[...it.hanja].map((ch, i) =>
      `<div class="charcell"><div class="ch hanja">${esc(ch)}</div><div class="hun">${esc(it.hun[i])}</div></div>`).join('')}
    </div>
    <section class="card mt"><h2 style="margin-top:0">이렇게 써요</h2><p class="meaning" style="margin:0">${esc(it.example)}</p></section>
    <div class="row mt">
      <button class="btn ${done ? 'on' : 'primary'}" data-act="toggleDone">${done ? '공부함 ✓' : '공부했어요'}</button>
      <button class="btn ${fav ? 'on' : ''}" data-act="toggleFav">${fav ? '★ 즐겨찾기' : '☆ 즐겨찾기'}</button>
      <button class="btn" data-act="write" data-no="${it.n}">따라 쓰기</button>
      <button class="btn" data-act="go" data-view="quiz">퀴즈 풀기</button>
    </div>
    <div class="row mt">
      <button class="btn" data-act="prev" ${it.n <= 1 ? 'disabled' : ''}>← 이전</button>
      <button class="btn" data-act="next" ${it.n >= ITEMS.length ? 'disabled' : ''}>다음 →</button>
      <button class="btn" data-act="go" data-view="list">목록으로</button>
    </div>`;
  }

  function newQuestion(){
    quiz = makeQuestion(ITEMS, quizKind); quizPicked = null;
  }
  function viewQuiz(){
    const kinds = [['meaning','뜻 맞히기'],['hanja','한자 맞히기'],['blank','빈 글자 채우기'],['hun','훈음 맞히기']];
    const q = quiz;
    return `
    <h1>퀴즈</h1>
    <p class="sub">맞힌 것 ${quizScore.ok} / ${quizScore.total}</p>
    <div class="chips">${kinds.map(([v,lab]) =>
      `<button class="chip ${quizKind === v ? 'on' : ''}" data-act="quizKind" data-k="${v}">${lab}</button>`).join('')}
    </div>
    <section class="card">
      <div class="quiz-q hanja">${esc(q.prompt)}</div>
      <div class="quiz-sub">${esc(q.sub)}</div>
      <div class="options">${q.choices.map(c => {
        let cls = 'opt' + (quizKind === 'hanja' || quizKind === 'blank' ? ' hanja-opt hanja' : '');
        if (quizPicked !== null){
          if (c === q.answer) cls += ' right';
          else if (c === quizPicked) cls += ' wrong';
        }
        return `<button class="${cls}" data-act="pick" data-v="${esc(c)}" ${quizPicked !== null ? 'disabled' : ''}>${esc(c)}</button>`;
      }).join('')}</div>
      <div class="feedback">${quizPicked === null ? '' :
        (quizPicked === q.answer ? '맞았어요.' : '아쉬워요. 정답은 ' + esc(q.answer) + ' 입니다.')}</div>
      <div class="row" style="justify-content:center">
        ${quizPicked !== null ? `<button class="btn" data-act="open" data-no="${q.no}">이 사자성어 보기</button>
        <button class="btn primary" data-act="nextQ">다음 문제</button>` : ''}
      </div>
    </section>`;
  }

  function viewWrite(){
    const it = itemByNo(ITEMS, writeNo);
    const ch = [...it.hanja][writeIdx];
    return `
    <h1>따라 쓰기</h1>
    <p class="sub">${esc(it.hanja)} (${esc(it.reading)}) · ${esc(it.hun[writeIdx])}</p>
    <div class="charpick" style="margin-bottom:14px">${[...it.hanja].map((c, i) =>
      `<button data-act="writeIdx" data-i="${i}" class="${i === writeIdx ? 'on' : ''}" aria-label="${i + 1}번째 글자">${esc(c)}</button>`).join('')}
    </div>
    <div class="write-wrap">
      <div class="write-target hanja">${esc(ch)}</div>
      <div>
        <canvas class="pad" id="pad" width="640" height="640" aria-label="따라 쓰는 칸"></canvas>
        <div class="row mt">
          <button class="btn" data-act="clearPad">지우기</button>
          <button class="btn ${guideOn ? 'on' : ''}" data-act="toggleGuide">흐린 글자 ${guideOn ? '켜짐' : '꺼짐'}</button>
          <button class="btn" data-act="open" data-no="${it.n}">뜻 보기</button>
        </div>
      </div>
    </div>
    <div class="row mt">
      <button class="btn" data-act="writePrev" ${writeNo <= 1 ? 'disabled' : ''}>← 이전 사자성어</button>
      <button class="btn" data-act="writeNext" ${writeNo >= ITEMS.length ? 'disabled' : ''}>다음 사자성어 →</button>
    </div>`;
  }
  function setupPad(){
    const cv = document.getElementById('pad');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const it = itemByNo(ITEMS, writeNo);
    const ch = [...it.hanja][writeIdx];
    function base(){
      ctx.clearRect(0, 0, 640, 640);
      ctx.strokeStyle = 'rgba(128,110,80,.35)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(320, 0); ctx.lineTo(320, 640);
      ctx.moveTo(0, 320); ctx.lineTo(640, 320); ctx.stroke(); ctx.setLineDash([]);
      if (guideOn){
        ctx.fillStyle = 'rgba(128,110,80,.22)';
        ctx.font = '520px "Noto Serif KR", serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(ch, 320, 340);
      }
    }
    base();
    let drawing = false, last = null;
    const pos = e => {
      const r = cv.getBoundingClientRect();
      return [(e.clientX - r.left) * 640 / r.width, (e.clientY - r.top) * 640 / r.height];
    };
    cv.addEventListener('pointerdown', e => {
      drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); e.preventDefault();
    });
    cv.addEventListener('pointermove', e => {
      if (!drawing) return;
      const p = pos(e);
      ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--ink') || '#2b2721';
      ctx.lineWidth = e.pointerType === 'pen' ? 10 : 14;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
      last = p; e.preventDefault();
    });
    const end = () => { drawing = false; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv._clear = base;
  }

  function viewReview(){
    const wrongNos = Object.entries(state.wrong)
      .sort((a, b) => b[1] - a[1]).map(([n, c]) => [Number(n), c]);
    const favs = state.fav.map(n => itemByNo(ITEMS, n)).filter(Boolean);
    return `
    <h1>복습</h1>
    <h2>틀린 사자성어 ${wrongNos.length}개</h2>
    ${wrongNos.length ? `<div class="wronggrid">${wrongNos.map(([n, c]) => {
      const it = itemByNo(ITEMS, n);
      return `<button class="lineitem" data-act="open" data-no="${n}">
        <span><span class="hj hanja">${esc(it.hanja)}</span><br><span class="rd">${esc(it.reading)} · ${c}번 틀림</span></span></button>`;
    }).join('')}</div>` : '<div class="empty">아직 틀린 사자성어가 없습니다. 퀴즈를 풀어 보세요.</div>'}
    <h2>즐겨찾기 ${favs.length}개</h2>
    ${favs.length ? `<div class="wronggrid">${favs.map(it =>
      `<button class="lineitem" data-act="open" data-no="${it.n}">
        <span><span class="hj hanja">${esc(it.hanja)}</span><br><span class="rd">${esc(it.reading)}</span></span></button>`).join('')}</div>`
      : '<div class="empty">즐겨찾기가 없습니다.</div>'}
    <h2>백업</h2>
    <section class="card">
      <p class="sub">진도를 다른 기기로 옮길 때 쓰세요. 아래 내용을 복사해 두거나 파일로 내려받으세요.</p>
      <textarea class="backup" id="backupText" aria-label="백업 내용">${esc(exportBackup(state))}</textarea>
      <div class="row mt">
        <button class="btn" data-act="download">파일로 내려받기</button>
        <button class="btn" data-act="import">위 내용으로 가져오기</button>
      </div>
      <p class="sub mt" id="backupMsg" style="margin-bottom:0"></p>
    </section>`;
  }

  function render(){
    markTabs();
    app.innerHTML =
      view === 'home' ? viewHome() :
      view === 'list' ? viewList() :
      view === 'detail' ? viewDetail() :
      view === 'quiz' ? viewQuiz() :
      view === 'write' ? viewWrite() : viewReview();
    if (view === 'write') setupPad();
    const q = document.getElementById('q');
    if (q){
      q.addEventListener('input', () => {
        listQuery = q.value;
        const pos = q.selectionStart;
        render();
        const q2 = document.getElementById('q');
        q2.focus(); q2.setSelectionRange(pos, pos);
      });
    }
  }

  app.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'open') go('detail', Number(b.dataset.no));
    else if (act === 'go') go(b.dataset.view);
    else if (act === 'topic'){ listTopic = b.dataset.topic; go('list'); }
    else if (act === 'filter'){ listFilter = b.dataset.f; render(); }
    else if (act === 'toggleDone'){
      const i = state.done.indexOf(currentNo);
      if (i >= 0) state.done.splice(i, 1); else state.done.push(currentNo);
      save(); render();
    }
    else if (act === 'toggleFav'){
      const i = state.fav.indexOf(currentNo);
      if (i >= 0) state.fav.splice(i, 1); else state.fav.push(currentNo);
      save(); render();
    }
    else if (act === 'prev') go('detail', currentNo - 1);
    else if (act === 'next') go('detail', currentNo + 1);
    else if (act === 'write'){ writeNo = Number(b.dataset.no); writeIdx = 0; go('write'); }
    else if (act === 'writeIdx'){ writeIdx = Number(b.dataset.i); render(); }
    else if (act === 'writePrev'){ writeNo--; writeIdx = 0; render(); }
    else if (act === 'writeNext'){ writeNo++; writeIdx = 0; render(); }
    else if (act === 'clearPad'){ const cv = document.getElementById('pad'); if (cv && cv._clear) cv._clear(); }
    else if (act === 'toggleGuide'){ guideOn = !guideOn; render(); }
    else if (act === 'quizKind'){ quizKind = b.dataset.k; newQuestion(); render(); }
    else if (act === 'pick'){
      if (quizPicked !== null) return;
      quizPicked = b.dataset.v; quizScore.total++;
      if (quizPicked === quiz.answer){
        quizScore.ok++;
        if (state.wrong[quiz.no]){
          state.wrong[quiz.no]--;
          if (state.wrong[quiz.no] <= 0) delete state.wrong[quiz.no];
        }
      } else {
        state.wrong[quiz.no] = (state.wrong[quiz.no] || 0) + 1;
      }
      save(); render();
    }
    else if (act === 'nextQ'){ newQuestion(); render(); }
    else if (act === 'download'){
      const blob = new Blob([exportBackup(state)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'sajaseongeo-backup.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    else if (act === 'import'){
      const text = document.getElementById('backupText').value;
      const imported = importBackup(text);
      const msg = document.getElementById('backupMsg');
      if (!imported){ msg.textContent = '사자성어 앱 백업이 아니거나 내용이 깨져서 가져오지 않았습니다. 기존 진도는 그대로입니다.'; return; }
      state = imported; currentNo = state.last; save(); applyTheme(); render();
    }
  });

  applyTheme();
  const params = new URLSearchParams(location.search);
  const v = params.get('view'), no = Number(params.get('no'));
  if (no >= 1 && no <= ITEMS.length){ currentNo = no; writeNo = no; }
  if (['home','list','detail','quiz','write','review'].includes(v)) view = v;
  if (view === 'quiz') newQuestion();
  render();
}
