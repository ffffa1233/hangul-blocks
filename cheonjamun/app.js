'use strict';
/* 천자문 공부 웹앱
   데이터: data.js (250구, 1,000자, 글자마다 훈음)
   저장: localStorage 'cheonjamun-v1' {done:[], fav:[], wrong:{글자:횟수}, last:구번호, theme} */

const DATA = (typeof window !== 'undefined' && window.CHEONJAMUN) ? window.CHEONJAMUN : null;

function chapterOf(n){ return Math.floor((n - 1) / 25); } // 0~9
function lineByNo(lines, n){ return lines.find(l => l.n === n) || null; }
function charInfo(lines){
  // 글자 -> {ch, hun, lineNo, reading}
  const map = new Map();
  for (const l of lines){
    [...l.hanja].forEach((ch, i) => {
      map.set(ch, { ch, hun: l.hun[i], lineNo: l.n, reading: l.reading });
    });
  }
  return map;
}
function searchLines(lines, q){
  const s = String(q || '').trim();
  if (!s) return lines.slice();
  return lines.filter(l =>
    l.hanja.includes(s) || l.reading.includes(s) ||
    l.meaning.includes(s) || l.hun.some(h => h.includes(s)) ||
    String(l.n) === s);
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
  const others = shuffle(pool.filter(x => x !== answer), rand).slice(0, count - 1);
  return shuffle([answer, ...others], rand);
}
/* 퀴즈 문제 생성. kind: 'hun'(한자→훈음), 'hanja'(훈음→한자), 'order'(구 순서), 'meaning'(구→뜻) */
function makeQuestion(lines, kind, rand){
  const r = rand || Math.random;
  const line = lines[Math.floor(r() * lines.length)];
  if (kind === 'order'){
    return { kind, lineNo: line.n, answer: [...line.hanja],
             tiles: shuffle([...line.hanja], r), reading: line.reading };
  }
  if (kind === 'meaning'){
    const pool = lines.map(l => l.meaning);
    return { kind, lineNo: line.n, prompt: line.hanja, sub: line.reading,
             answer: line.meaning, choices: pickChoices(pool, line.meaning, 4, r) };
  }
  const idx = Math.floor(r() * 4);
  const ch = [...line.hanja][idx];
  const hun = line.hun[idx];
  if (kind === 'hanja'){
    const pool = lines.flatMap(l => [...l.hanja]);
    return { kind, lineNo: line.n, ch, prompt: hun, sub: '이 훈음의 한자는?',
             answer: ch, choices: pickChoices(pool, ch, 4, r) };
  }
  const pool = lines.flatMap(l => l.hun);
  return { kind: 'hun', lineNo: line.n, ch, prompt: ch, sub: '이 글자의 훈음은?',
           answer: hun, choices: pickChoices(pool, hun, 4, r) };
}
function defaultState(){ return { done: [], fav: [], wrong: {}, last: 1, theme: '' }; }
function sanitizeState(raw){
  const s = defaultState();
  if (!raw || typeof raw !== 'object') return s;
  const nums = a => Array.isArray(a)
    ? [...new Set(a.filter(x => Number.isInteger(x) && x >= 1 && x <= 250))] : [];
  s.done = nums(raw.done); s.fav = nums(raw.fav);
  if (raw.wrong && typeof raw.wrong === 'object'){
    for (const [k, v] of Object.entries(raw.wrong)){
      if ([...k].length === 1 && Number.isFinite(v) && v > 0) s.wrong[k] = Math.min(999, Math.floor(v));
    }
  }
  if (Number.isInteger(raw.last) && raw.last >= 1 && raw.last <= 250) s.last = raw.last;
  if (raw.theme === 'dark' || raw.theme === 'light') s.theme = raw.theme;
  return s;
}
function exportBackup(state){
  return JSON.stringify({ app: 'cheonjamun', version: 1, state: sanitizeState(state) }, null, 1);
}
function importBackup(text){
  let obj;
  try { obj = JSON.parse(text); } catch (e){ return null; }
  if (!obj || obj.app !== 'cheonjamun' || !obj.state) return null;
  return sanitizeState(obj.state);
}
function todayLineNo(date, total){
  // 날짜 기준 하루 한 구씩 돌아간다
  const d = date || new Date();
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return (day % total) + 1;
}

if (typeof module !== 'undefined' && module.exports){
  module.exports = { chapterOf, lineByNo, charInfo, searchLines, shuffle,
    pickChoices, makeQuestion, defaultState, sanitizeState,
    exportBackup, importBackup, todayLineNo };
}

/* ---------- 브라우저 UI ---------- */
if (typeof document !== 'undefined' && DATA){
  const LINES = DATA.lines, CHAPTERS = DATA.chapters;
  const CHARS = charInfo(LINES);
  const KEY = 'cheonjamun-v1';
  let state = defaultState();
  try { state = sanitizeState(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e){}
  let view = 'home';
  let currentNo = state.last || 1;
  let listChapter = -1, listQuery = '', listFilter = 'all';
  let quiz = null, quizKind = 'hun', quizScore = { ok: 0, total: 0 }, quizPicked = null;
  let orderPicked = [];
  let writeNo = currentNo, writeIdx = 0, guideOn = true;

  const app = document.getElementById('app');
  const esc = s => String(s).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  function save(){
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e){}
  }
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
    render();
    app.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function markTabs(){
    document.querySelectorAll('.tabs button').forEach(b =>
      b.classList.toggle('on', b.dataset.view === view ||
        (view === 'detail' && b.dataset.view === 'list')));
  }
  function hunRow(line){
    return '<div class="hunrow">' + [...line.hanja].map((ch, i) =>
      `<div class="huncell"><div class="ch hanja">${esc(ch)}</div><div class="hun">${esc(line.hun[i])}</div></div>`
    ).join('') + '</div>';
  }

  function viewHome(){
    const today = lineByNo(LINES, todayLineNo(new Date(), LINES.length));
    const last = lineByNo(LINES, state.last);
    const pct = Math.round(state.done.length / LINES.length * 100);
    const wrongCount = Object.keys(state.wrong).length;
    return `
    <h1>오늘도 한 구씩</h1>
    <p class="sub">천자문 250구, 하루 조금씩 소리 내어 읽고 손으로 써 보세요.</p>
    <div class="grid home-grid">
      <section class="card">
        <div class="sub" style="margin:0">오늘의 구 · ${today.n}구 · 제${chapterOf(today.n) + 1}장 ${esc(CHAPTERS[chapterOf(today.n)].title)}</div>
        <div class="today-hanja hanja">${esc(today.hanja)}</div>
        <div class="today-reading">${esc(today.reading)}</div>
        <p class="meaning">${esc(today.meaning)}</p>
        ${hunRow(today)}
        <div class="row mt">
          <button class="btn primary" data-act="open" data-no="${today.n}">이 구 공부하기</button>
          <button class="btn" data-act="write" data-no="${today.n}">따라 쓰기</button>
        </div>
      </section>
      <section class="card">
        <div class="stat3">
          <div><div class="big-num">${state.done.length}</div><div class="lab">공부한 구 / 250</div></div>
          <div><div class="big-num">${state.fav.length}</div><div class="lab">즐겨찾기</div></div>
          <div><div class="big-num">${wrongCount}</div><div class="lab">틀린 글자</div></div>
        </div>
        <div class="progress mt" aria-label="진도 ${pct}%"><i style="width:${pct}%"></i></div>
        <p class="sub mt" style="margin-bottom:8px">진도 ${pct}% · 마지막으로 본 구는 ${last.n}구 ${esc(last.hanja)} (${esc(last.reading)})</p>
        <div class="row">
          <button class="btn primary" data-act="open" data-no="${last.n}">이어서 공부하기</button>
          <button class="btn" data-act="go" data-view="quiz">퀴즈 풀기</button>
        </div>
        <h2>장별로 보기</h2>
        <div class="chips">${CHAPTERS.map((c, i) =>
          `<button class="chip" data-act="chapter" data-ch="${i}">제${i + 1}장 ${esc(c.title)}</button>`).join('')}
        </div>
      </section>
    </div>`;
  }

  function viewList(){
    let items = searchLines(LINES, listQuery);
    if (listChapter >= 0) items = items.filter(l => chapterOf(l.n) === listChapter);
    if (listFilter === 'done') items = items.filter(l => state.done.includes(l.n));
    if (listFilter === 'todo') items = items.filter(l => !state.done.includes(l.n));
    if (listFilter === 'fav') items = items.filter(l => state.fav.includes(l.n));
    const chips = [`<button class="chip ${listChapter < 0 ? 'on' : ''}" data-act="chapter" data-ch="-1">전체 250구</button>`]
      .concat(CHAPTERS.map((c, i) =>
        `<button class="chip ${listChapter === i ? 'on' : ''}" data-act="chapter" data-ch="${i}">제${i + 1}장</button>`)).join('');
    const filters = [['all','모두'],['todo','아직 안 한 구'],['done','공부한 구'],['fav','즐겨찾기']]
      .map(([k, t]) => `<button class="chip ${listFilter === k ? 'on' : ''}" data-act="filter" data-f="${k}">${t}</button>`).join('');
    return `
    <h1>구 목록</h1>
    <p class="sub">${listChapter >= 0 ? `제${listChapter + 1}장 ${esc(CHAPTERS[listChapter].title)} (${CHAPTERS[listChapter].range})` : '전체 250구'} · ${items.length}구</p>
    <div class="searchbar">
      <input type="search" id="q" placeholder="한자, 훈음, 뜻, 구 번호로 검색" value="${esc(listQuery)}" aria-label="검색">
    </div>
    <div class="chips">${chips}</div>
    <div class="chips">${filters}</div>
    ${items.length ? `<div class="linelist">${items.map(l => `
      <button class="lineitem" data-act="open" data-no="${l.n}">
        <span class="no">${l.n}구</span>
        <span><span class="hj hanja">${esc(l.hanja)}</span><br><span class="rd">${esc(l.reading)} · ${esc(l.meaning)}</span></span>
        <span class="mark ${state.done.includes(l.n) ? 'done' : ''}">${state.done.includes(l.n) ? '공부함' : ''}${state.fav.includes(l.n) ? ' <span class="mark fav">★</span>' : ''}</span>
      </button>`).join('')}</div>`
    : '<div class="empty">찾는 구가 없어요. 검색어를 바꿔 보세요.</div>'}`;
  }

  function viewDetail(){
    const l = lineByNo(LINES, currentNo);
    const ch = chapterOf(l.n);
    const done = state.done.includes(l.n), fav = state.fav.includes(l.n);
    return `
    <p class="sub" style="text-align:center;margin:0">${l.n}구 / 250 · 제${ch + 1}장 ${esc(CHAPTERS[ch].title)}</p>
    <div class="detail-hanja hanja">${esc(l.hanja)}</div>
    <div class="detail-reading">${esc(l.reading)}</div>
    <p class="detail-meaning">${esc(l.meaning)}</p>
    <div class="chargrid">${[...l.hanja].map((c, i) => `
      <div class="charcell"><div class="ch hanja">${esc(c)}</div><div class="hun">${esc(l.hun[i])}</div></div>`).join('')}
    </div>
    <div class="row mt" style="justify-content:center">
      <button class="btn ${done ? 'on' : ''}" data-act="toggle-done">${done ? '공부함 ✓' : '공부 완료로 표시'}</button>
      <button class="btn ${fav ? 'on' : ''}" data-act="toggle-fav">${fav ? '즐겨찾기 ★' : '즐겨찾기 ☆'}</button>
      <button class="btn" data-act="write" data-no="${l.n}">따라 쓰기</button>
      <button class="btn" data-act="quiz-line">이 구 퀴즈</button>
    </div>
    <div class="row mt" style="justify-content:space-between">
      <button class="btn" data-act="prev" ${l.n <= 1 ? 'disabled' : ''}>← 이전 구</button>
      <button class="btn" data-act="go" data-view="list">목록으로</button>
      <button class="btn" data-act="next" ${l.n >= 250 ? 'disabled' : ''}>다음 구 →</button>
    </div>`;
  }

  function newQuestion(){
    quiz = makeQuestion(LINES, quizKind);
    quizPicked = null; orderPicked = [];
  }
  function viewQuiz(){
    const kinds = [['hun','훈음 맞히기'],['hanja','한자 맞히기'],['order','구 순서 맞히기'],['meaning','뜻 맞히기']];
    let body = '';
    if (quizKind === 'order'){
      const slots = quiz.answer.map((_, i) =>
        `<div class="slot hanja ${orderPicked[i] ? 'filled' : ''}">${orderPicked[i] ? esc(orderPicked[i]) : ''}</div>`).join('');
      const used = {};
      orderPicked.forEach(c => used[c] = (used[c] || 0) + 1);
      const seen = {};
      const tiles = quiz.tiles.map(c => {
        seen[c] = (seen[c] || 0) + 1;
        const isUsed = seen[c] <= (used[c] || 0);
        return `<button class="tile ${isUsed ? 'used' : ''}" data-act="tile" data-ch="${esc(c)}" ${isUsed || quizPicked ? 'disabled' : ''}>${esc(c)}</button>`;
      }).join('');
      body = `
        <div class="quiz-sub">${quiz.lineNo}구 · ${esc(quiz.reading)} — 글자를 순서대로 눌러 보세요</div>
        <div class="order-slots">${slots}</div>
        <div class="tiles">${tiles}</div>
        <div class="row mt" style="justify-content:center">
          <button class="btn" data-act="order-clear" ${quizPicked ? 'disabled' : ''}>다시 놓기</button>
        </div>`;
    } else {
      body = `
        <div class="quiz-q ${quizKind === 'hanja' ? '' : 'hanja'}">${esc(quiz.prompt)}</div>
        <div class="quiz-sub">${esc(quiz.sub)}</div>
        <div class="options">${quiz.choices.map(c => {
          let cls = 'opt' + (quizKind === 'hanja' ? ' hanja-opt hanja' : '');
          if (quizPicked !== null){
            if (c === quiz.answer) cls += ' right';
            else if (c === quizPicked) cls += ' wrong';
          }
          return `<button class="${cls}" data-act="choice" data-v="${esc(c)}" ${quizPicked !== null ? 'disabled' : ''}>${esc(c)}</button>`;
        }).join('')}</div>`;
    }
    let fb = '';
    if (quizPicked !== null){
      const line = lineByNo(LINES, quiz.lineNo);
      fb = `<div class="feedback">${quizPicked === true || quizPicked === quiz.answer
        ? '맞았어요.' : '아쉬워요. 정답을 확인해 보세요.'}
        <div class="sub" style="margin-top:6px">${line.n}구 <span class="hanja">${esc(line.hanja)}</span> ${esc(line.reading)} · ${esc(line.meaning)}</div></div>
        <div class="row" style="justify-content:center">
          <button class="btn primary" data-act="quiz-next">다음 문제</button>
          <button class="btn" data-act="open" data-no="${line.n}">이 구 보기</button>
        </div>`;
    }
    return `
    <h1>퀴즈</h1>
    <p class="sub">맞힌 문제 ${quizScore.ok} / ${quizScore.total} · 틀린 글자는 복습 목록에 쌓여요.</p>
    <div class="chips">${kinds.map(([k, t]) =>
      `<button class="chip ${quizKind === k ? 'on' : ''}" data-act="quiz-kind" data-k="${k}">${t}</button>`).join('')}</div>
    <section class="card">${body}${fb}</section>`;
  }

  function viewWrite(){
    const l = lineByNo(LINES, writeNo);
    const ch = [...l.hanja][writeIdx];
    return `
    <h1>따라 쓰기</h1>
    <p class="sub">${l.n}구 <span class="hanja">${esc(l.hanja)}</span> ${esc(l.reading)} · ${esc(l.hun[writeIdx])}</p>
    <div class="row" style="margin-bottom:12px">
      <div class="charpick">${[...l.hanja].map((c, i) =>
        `<button data-act="write-char" data-i="${i}" class="${i === writeIdx ? 'on' : ''}" aria-label="${esc(l.hun[i])}">${esc(c)}</button>`).join('')}
      </div>
      <button class="btn" data-act="write-prev-line" ${writeNo <= 1 ? 'disabled' : ''}>← 이전 구</button>
      <button class="btn" data-act="write-next-line" ${writeNo >= 250 ? 'disabled' : ''}>다음 구 →</button>
    </div>
    <div class="write-wrap">
      <div class="write-target hanja" aria-hidden="true">${esc(ch)}</div>
      <div>
        <canvas class="pad" id="pad" width="720" height="720" aria-label="따라 쓰기 칸"></canvas>
        <div class="row mt">
          <button class="btn" data-act="pad-clear">지우기</button>
          <button class="btn ${guideOn ? 'on' : ''}" data-act="guide">${guideOn ? '흐린 글자 켜짐' : '흐린 글자 꺼짐'}</button>
          <button class="btn primary" data-act="write-next-char">다음 글자</button>
        </div>
        <p class="sub mt">손가락이나 펜으로 칸 안에 따라 써 보세요. 흐린 글자를 끄면 혼자 써 볼 수 있어요.</p>
      </div>
    </div>`;
  }
  function setupPad(){
    const cv = document.getElementById('pad');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const l = lineByNo(LINES, writeNo);
    const ch = [...l.hanja][writeIdx];
    function base(){
      ctx.clearRect(0, 0, 720, 720);
      ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--line');
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(360, 0); ctx.lineTo(360, 720);
      ctx.moveTo(0, 360); ctx.lineTo(720, 360);
      ctx.stroke(); ctx.setLineDash([]);
      if (guideOn){
        ctx.fillStyle = document.documentElement.dataset.theme === 'dark'
          ? 'rgba(240,233,216,0.16)' : 'rgba(43,39,33,0.14)';
        ctx.font = '560px "Noto Serif KR","Noto Serif CJK KR",serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(ch, 360, 380);
      }
    }
    base();
    let drawing = false, last = null;
    const pos = e => {
      const r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * 720, y: (e.clientY - r.top) / r.height * 720 };
    };
    cv.addEventListener('pointerdown', e => {
      drawing = true; last = pos(e);
      cv.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    cv.addEventListener('pointermove', e => {
      if (!drawing) return;
      const p = pos(e);
      ctx.strokeStyle = document.documentElement.dataset.theme === 'dark' ? '#f0e9d8' : '#2b2721';
      ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p; e.preventDefault();
    });
    const stop = () => { drawing = false; };
    cv.addEventListener('pointerup', stop);
    cv.addEventListener('pointercancel', stop);
    cv._clear = base;
  }

  function viewReview(){
    const wrong = Object.entries(state.wrong).sort((a, b) => b[1] - a[1]);
    const favLines = state.fav.slice().sort((a, b) => a - b).map(n => lineByNo(LINES, n));
    return `
    <h1>복습</h1>
    <p class="sub">퀴즈에서 틀린 글자와 즐겨찾기한 구를 모아 봤어요.</p>
    <h2>틀린 글자 ${wrong.length}자</h2>
    ${wrong.length ? `<div class="wronggrid">${wrong.map(([ch, cnt]) => {
      const info = CHARS.get(ch);
      return `<button class="lineitem" data-act="open" data-no="${info ? info.lineNo : 1}">
        <span><span class="hj hanja">${esc(ch)}</span><br><span class="rd">${info ? esc(info.hun) + ' · ' + info.lineNo + '구' : ''}</span></span>
        <span class="mark fav">${cnt}번 틀림</span></button>`;
    }).join('')}</div>
    <div class="row mt"><button class="btn" data-act="wrong-clear">틀린 글자 목록 비우기</button></div>`
    : '<div class="empty">아직 틀린 글자가 없어요. 퀴즈를 풀어 보세요.</div>'}
    <h2>즐겨찾기 ${favLines.length}구</h2>
    ${favLines.length ? `<div class="linelist">${favLines.map(l => `
      <button class="lineitem" data-act="open" data-no="${l.n}">
        <span class="no">${l.n}구</span>
        <span><span class="hj hanja">${esc(l.hanja)}</span><br><span class="rd">${esc(l.reading)} · ${esc(l.meaning)}</span></span>
        <span class="mark fav">★</span></button>`).join('')}</div>`
    : '<div class="empty">즐겨찾기한 구가 없어요. 구 상세에서 별을 눌러 보세요.</div>'}
    <h2>백업</h2>
    <section class="card">
      <p class="sub">진도·즐겨찾기·틀린 글자를 파일로 저장하거나, 저장한 내용을 붙여넣어 되돌릴 수 있어요.</p>
      <textarea class="backup" id="backupText" aria-label="백업 내용" placeholder="여기에 백업 내용이 나타나요. 가져올 때는 저장해 둔 내용을 붙여넣으세요."></textarea>
      <div class="row mt">
        <button class="btn" data-act="backup-export">백업 내용 만들기</button>
        <button class="btn" data-act="backup-download">파일로 내려받기</button>
        <button class="btn" data-act="backup-import">붙여넣은 내용 가져오기</button>
      </div>
      <p class="sub mt" id="backupMsg" role="status"></p>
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

  function recordWrong(ch){
    if (!ch) return;
    state.wrong[ch] = (state.wrong[ch] || 0) + 1;
    save();
  }
  function recordRight(ch){
    if (ch && state.wrong[ch]){
      state.wrong[ch] -= 1;
      if (state.wrong[ch] <= 0) delete state.wrong[ch];
      save();
    }
  }

  app.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const act = b.dataset.act;
    if (act === 'go') go(b.dataset.view);
    else if (act === 'open') go('detail', Number(b.dataset.no));
    else if (act === 'write'){ writeNo = Number(b.dataset.no); writeIdx = 0; go('write'); }
    else if (act === 'chapter'){ listChapter = Number(b.dataset.ch); go('list'); }
    else if (act === 'filter'){ listFilter = b.dataset.f; render(); }
    else if (act === 'prev') go('detail', Math.max(1, currentNo - 1));
    else if (act === 'next') go('detail', Math.min(250, currentNo + 1));
    else if (act === 'toggle-done'){
      state.done = state.done.includes(currentNo)
        ? state.done.filter(n => n !== currentNo) : [...state.done, currentNo];
      save(); render();
    }
    else if (act === 'toggle-fav'){
      state.fav = state.fav.includes(currentNo)
        ? state.fav.filter(n => n !== currentNo) : [...state.fav, currentNo];
      save(); render();
    }
    else if (act === 'quiz-line'){
      quizKind = 'hun';
      const line = lineByNo(LINES, currentNo);
      const idx = Math.floor(Math.random() * 4);
      quiz = { kind: 'hun', lineNo: line.n, ch: [...line.hanja][idx],
               prompt: [...line.hanja][idx], sub: '이 글자의 훈음은?',
               answer: line.hun[idx],
               choices: pickChoices(LINES.flatMap(l => l.hun), line.hun[idx], 4) };
      quizPicked = null; go('quiz');
    }
    else if (act === 'quiz-kind'){ quizKind = b.dataset.k; newQuestion(); render(); }
    else if (act === 'quiz-next'){ newQuestion(); render(); }
    else if (act === 'choice'){
      if (quizPicked !== null) return;
      quizPicked = b.dataset.v;
      quizScore.total += 1;
      if (quizPicked === quiz.answer){ quizScore.ok += 1; recordRight(quiz.ch); }
      else recordWrong(quiz.ch);
      render();
    }
    else if (act === 'tile'){
      if (quizPicked !== null) return;
      orderPicked.push(b.dataset.ch);
      if (orderPicked.length === 4){
        quizScore.total += 1;
        const ok = orderPicked.join('') === quiz.answer.join('');
        quizPicked = ok ? true : false;
        if (ok) quizScore.ok += 1;
        else quiz.answer.forEach((c, i) => { if (orderPicked[i] !== c) recordWrong(c); });
      }
      render();
    }
    else if (act === 'order-clear'){ orderPicked = []; render(); }
    else if (act === 'write-char'){ writeIdx = Number(b.dataset.i); render(); }
    else if (act === 'write-next-char'){
      if (writeIdx < 3) writeIdx += 1;
      else if (writeNo < 250){ writeNo += 1; writeIdx = 0; }
      render();
    }
    else if (act === 'write-prev-line'){ writeNo = Math.max(1, writeNo - 1); writeIdx = 0; render(); }
    else if (act === 'write-next-line'){ writeNo = Math.min(250, writeNo + 1); writeIdx = 0; render(); }
    else if (act === 'pad-clear'){ const cv = document.getElementById('pad'); if (cv && cv._clear) cv._clear(); }
    else if (act === 'guide'){ guideOn = !guideOn; render(); }
    else if (act === 'wrong-clear'){ state.wrong = {}; save(); render(); }
    else if (act === 'backup-export'){
      document.getElementById('backupText').value = exportBackup(state);
      document.getElementById('backupMsg').textContent = '백업 내용을 만들었어요. 복사해서 보관하세요.';
    }
    else if (act === 'backup-download'){
      const blob = new Blob([exportBackup(state)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'cheonjamun-backup.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }
    else if (act === 'backup-import'){
      const imported = importBackup(document.getElementById('backupText').value);
      const msg = document.getElementById('backupMsg');
      if (!imported){ msg.textContent = '가져오지 못했어요. 천자문 백업 내용이 맞는지 확인해 주세요.'; return; }
      state = imported; currentNo = state.last; save(); applyTheme(); render();
    }
  });

  applyTheme();
  // 주소로 바로 열기: ?view=detail&no=1 / ?view=quiz / ?view=write&no=1
  const params = new URLSearchParams(location.search);
  const pv = params.get('view');
  const pn = Number(params.get('no'));
  if (pn >= 1 && pn <= 250){ currentNo = pn; writeNo = pn; }
  if (['home', 'list', 'detail', 'quiz', 'write', 'review'].includes(pv)) go(pv);
  else render();
}
