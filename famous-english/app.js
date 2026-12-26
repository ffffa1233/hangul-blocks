"use strict";
/* 유명 영어 문장 공부 앱. 순수 함수(검색·퀴즈·저장 정리)는 Node 테스트에서도 그대로 쓴다. */
const DATA = (typeof window!=="undefined" && window.FAMOUS_DATA) ? window.FAMOUS_DATA
  : (typeof require!=="undefined" ? require("./data.js") : {works:[],sentences:[]});
const STORAGE_KEY = "famous-english-v1";
const APP_ID = "famous-english";

function defaultState(){
  return {app:APP_ID,version:1,done:[],fav:[],wrong:{},theme:"light",rate:0.9,lastId:null,showKorean:true};
}
function sanitizeState(raw, sentences){
  const ids = new Set((sentences||DATA.sentences).map(s=>s.id));
  const st = defaultState();
  if(!raw || typeof raw!=="object" || Array.isArray(raw)) return st;
  const cleanList = v => Array.isArray(v) ? [...new Set(v.filter(x=>typeof x==="string"&&ids.has(x)))] : [];
  st.done = cleanList(raw.done);
  st.fav = cleanList(raw.fav);
  if(raw.wrong && typeof raw.wrong==="object" && !Array.isArray(raw.wrong)){
    for(const [k,v] of Object.entries(raw.wrong)){
      const n = Math.floor(Number(v));
      if(ids.has(k) && Number.isFinite(n) && n>0) st.wrong[k]=Math.min(n,99);
    }
  }
  st.theme = raw.theme==="dark" ? "dark" : "light";
  const rate = Number(raw.rate);
  st.rate = Number.isFinite(rate) ? Math.min(1.5,Math.max(0.5,rate)) : 0.9;
  st.lastId = (typeof raw.lastId==="string" && ids.has(raw.lastId)) ? raw.lastId : null;
  st.showKorean = raw.showKorean!==false;
  return st;
}
function makeBackup(state, sentences){
  const st = sanitizeState(state, sentences);
  return JSON.stringify({app:APP_ID,version:1,exportedAt:new Date().toISOString(),state:st},null,2);
}
function parseBackup(text, sentences){
  let obj;
  try{ obj = JSON.parse(text); }catch(e){ return {ok:false,error:"JSON 형식이 아닙니다. 백업 파일 내용을 그대로 붙여 넣어 주세요."}; }
  if(!obj || typeof obj!=="object") return {ok:false,error:"백업 내용이 올바르지 않습니다."};
  if(obj.app!==APP_ID) return {ok:false,error:"이 앱의 백업이 아닙니다. 다른 앱 백업은 가져올 수 없습니다."};
  if(!obj.state || typeof obj.state!=="object") return {ok:false,error:"백업 안에 기록이 없습니다."};
  return {ok:true,state:sanitizeState(obj.state,sentences)};
}
function searchSentences(sentences, works, query){
  const q = String(query||"").trim().toLowerCase();
  if(!q) return sentences.slice();
  const workTitle = {};
  (works||[]).forEach(w=>{ workTitle[w.id]=(w.title+" "+w.titleEn+" "+w.author).toLowerCase(); });
  return sentences.filter(s=>{
    const hay = [s.english,s.korean,s.source,s.background,workTitle[s.workId]||"",
      s.vocab.map(v=>v.term+" "+v.meaning).join(" ")].join(" ").toLowerCase();
    return q.split(/\s+/).every(word=>hay.includes(word));
  });
}
function filterSentences(sentences, state, filter){
  const done=new Set(state.done), fav=new Set(state.fav);
  switch(filter){
    case "speech": return sentences.filter(s=>s.type==="speech");
    case "quote": return sentences.filter(s=>s.type==="quote");
    case "fav": return sentences.filter(s=>fav.has(s.id));
    case "done": return sentences.filter(s=>done.has(s.id));
    case "todo": return sentences.filter(s=>!done.has(s.id));
    case "wrong": return sentences.filter(s=>(state.wrong[s.id]||0)>0);
    default: return sentences.slice();
  }
}
function shuffle(arr, rng){
  const a=arr.slice(), r=rng||Math.random;
  for(let i=a.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
  return a;
}
function pickDistractors(pool, answer, key, count, rng){
  const seen=new Set([answer[key]]), out=[];
  for(const s of shuffle(pool,rng)){
    if(s.id===answer.id || seen.has(s[key])) continue;
    seen.add(s[key]); out.push(s);
    if(out.length>=count) break;
  }
  return out;
}
function makeMeaningQuiz(sentence, pool, rng){
  const wrongs = pickDistractors(pool,sentence,"korean",3,rng);
  const choices = shuffle([sentence,...wrongs],rng).map(s=>({id:s.id,text:s.korean}));
  return {kind:"meaning",sentenceId:sentence.id,prompt:sentence.english,choices,answerId:sentence.id};
}
const STOPWORDS = new Set("the a an and or but of to in on for with as by is are was were be been it its this that these those i you he she we they my your his her our their not no so if when what who whom shall will would can could do does did have has had from at into upon than then there here all any".split(" "));
function blankWord(sentence){
  const words = sentence.english.match(/[A-Za-z][A-Za-z'-]*/g)||[];
  const cands = words.filter(w=>w.length>=4 && !STOPWORDS.has(w.toLowerCase()));
  if(!cands.length) return null;
  return cands.sort((a,b)=>b.length-a.length)[0];
}
function makeBlankQuiz(sentence, pool, rng){
  const word = blankWord(sentence);
  if(!word) return null;
  const seen=new Set([word.toLowerCase()]), distractors=[];
  for(const s of shuffle(pool,rng)){
    if(s.id===sentence.id) continue;
    const w=blankWord(s);
    if(w && !seen.has(w.toLowerCase())){ seen.add(w.toLowerCase()); distractors.push(w); }
    if(distractors.length>=3) break;
  }
  if(distractors.length<3) return null;
  const blanked = sentence.english.replace(new RegExp("\\b"+word.replace(/'/g,"\\'")+"\\b"),"_____");
  return {kind:"blank",sentenceId:sentence.id,prompt:blanked,korean:sentence.korean,
    choices:shuffle([word,...distractors],rng).map(w=>({id:w,text:w})),answerId:word};
}
function orderChunks(sentence){
  const clean = sentence.english.replace(/[.!?]+$/,"");
  let parts = clean.split(/[,;:—–-]\s+/).map(p=>p.trim()).filter(Boolean);
  if(parts.length<3){
    const words = clean.split(/\s+/);
    if(words.length<5) return null;
    const size = Math.ceil(words.length/4); parts=[];
    for(let i=0;i<words.length;i+=size) parts.push(words.slice(i,i+size).join(" "));
  }
  if(parts.length>6){
    const merged=[]; const size=Math.ceil(parts.length/5);
    for(let i=0;i<parts.length;i+=size) merged.push(parts.slice(i,i+size).join(", "));
    parts=merged;
  }
  return parts.length>=3 ? parts : null;
}
function makeOrderQuiz(sentence, rng){
  const chunks = orderChunks(sentence);
  if(!chunks) return null;
  let shuffled = shuffle(chunks,rng);
  if(shuffled.join("|")===chunks.join("|")) shuffled = shuffled.slice(1).concat(shuffled[0]);
  return {kind:"order",sentenceId:sentence.id,korean:sentence.korean,answer:chunks,chunks:shuffled};
}
function applyQuizResult(state, sentenceId, correct){
  const st = sanitizeState(state);
  if(correct){
    if(st.wrong[sentenceId]){ st.wrong[sentenceId]-=1; if(st.wrong[sentenceId]<=0) delete st.wrong[sentenceId]; }
  }else{
    st.wrong[sentenceId]=Math.min(99,(st.wrong[sentenceId]||0)+1);
  }
  return st;
}
function todaySentence(sentences, date){
  const d = date||new Date();
  const key = d.getFullYear()*372 + (d.getMonth()+1)*31 + d.getDate();
  return sentences[key % sentences.length];
}
const PURE = {defaultState,sanitizeState,makeBackup,parseBackup,searchSentences,filterSentences,
  shuffle,makeMeaningQuiz,makeBlankQuiz,makeOrderQuiz,blankWord,orderChunks,applyQuizResult,todaySentence,APP_ID,STORAGE_KEY};
if(typeof module!=="undefined" && module.exports){ module.exports=PURE; }

/* ---------- 화면 ---------- */
if(typeof document!=="undefined"){
const $ = sel => document.querySelector(sel);
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const byId = id => DATA.sentences.find(s=>s.id===id);
const workOf = s => DATA.works.find(w=>w.id===s.workId);
let state = loadState();
let view = {name:"home"};
let listFilter="all", listQuery="", listWork="all";
let quiz = null, quizKind="meaning", quizPicked=null, quizOrderPicked=[];
let speaking=false, recorder=null, recChunks=[], recUrl=null;

function loadState(){
  try{ return sanitizeState(JSON.parse(localStorage.getItem(STORAGE_KEY)||"null")); }
  catch(e){ return defaultState(); }
}
function saveState(){
  try{ localStorage.setItem(STORAGE_KEY,JSON.stringify(state)); }catch(e){/* 저장 실패 시 화면은 계속 동작 */}
}
function applyTheme(){
  document.documentElement.dataset.theme = state.theme;
  $("#themeBtn").textContent = state.theme==="dark" ? "밝게" : "어둡게";
}
function tagsHtml(s){
  const t=[];
  if(state.done.includes(s.id)) t.push('<span class="tag done">완료</span>');
  if(state.fav.includes(s.id)) t.push('<span class="tag fav">즐겨찾기</span>');
  if(state.wrong[s.id]) t.push('<span class="tag wrong">틀린 것 '+state.wrong[s.id]+'회</span>');
  return t.join("");
}
function sourceLine(s){
  const w=workOf(s);
  return w ? w.title+" · "+w.author+" ("+w.year+") · "+s.order+"번째 문장" : "명문장 "+s.order+"번";
}
function vocabHtml(s){
  return '<ul class="vocab">'+s.vocab.map(v=>"<li><b>"+esc(v.term)+"</b> <span>"+esc(v.meaning)+"</span></li>").join("")+"</ul>";
}
function sentenceCard(s, big){
  return '<p class="meta">'+esc(sourceLine(s))+" "+tagsHtml(s)+"</p>"
    +'<p class="english'+(big?" big":"")+'" lang="en">'+esc(s.english)+"</p>"
    +(state.showKorean
      ? '<p class="korean">'+esc(s.korean)+"</p>"
      : '<p class="korean hidden-text">한국어 번역을 가렸습니다. 아래 버튼으로 다시 볼 수 있습니다.</p>')
    + vocabHtml(s)
    + (s.background.startsWith(s.source)
      ? '<div class="source"><p><b>출처·배경</b> '+esc(s.background)+"</p></div>"
      : '<div class="source"><p><b>출처</b> '+esc(s.source)+'</p><p><b>배경</b> '+esc(s.background)+"</p></div>");
}
function render(){
  applyTheme();
  document.querySelectorAll("[data-nav]").forEach(b=>{
    const cur = b.dataset.nav===view.name || (view.name==="detail"&&b.dataset.nav==="list");
    if(cur) b.setAttribute("aria-current","page"); else b.removeAttribute("aria-current");
  });
  stopSpeaking();
  if(view.name==="home") renderHome();
  else if(view.name==="list") renderList();
  else if(view.name==="detail") renderDetail(view.id);
  else if(view.name==="quiz") renderQuiz();
  else if(view.name==="review") renderReview();
  window.scrollTo(0,0);
}
function go(name, id){ view={name:name,id:id}; render(); }

function renderHome(){
  const today = todaySentence(DATA.sentences);
  const doneN=state.done.length, total=DATA.sentences.length;
  const wrongN=Object.keys(state.wrong).length;
  const last = state.lastId ? byId(state.lastId) : null;
  const pct = Math.round(doneN/total*100);
  $("#app").innerHTML =
    "<h1>오늘도 한 문장씩</h1>"
    +'<p class="lead">게티즈버그 연설부터 셰익스피어까지, 긴 글 '+DATA.works.length+"편과 명문장 "
    +DATA.sentences.filter(s=>s.type==="quote").length+"개를 문장 단위로 공부합니다. 영어와 한국어를 같은 화면에서 봅니다.</p>"
    +'<section class="card" aria-label="오늘의 문장"><h2>오늘의 문장</h2>'
    + sentenceCard(today,false)
    +'<div class="row" style="margin-top:14px"><button class="btn primary" data-open="'+today.id+'">이 문장 공부하기</button>'
    +'<button class="btn" data-speak="'+today.id+'">듣기</button></div></section>'
    +'<div class="grid stats">'
    +'<div class="card stat"><b>'+doneN+" / "+total+"</b><span>완료한 문장</span></div>"
    +'<div class="card stat"><b>'+state.fav.length+"</b><span>즐겨찾기</span></div>"
    +'<div class="card stat"><b>'+wrongN+"</b><span>틀린 것</span></div>"
    +'<div class="card stat"><b>'+pct+"%</b><span>전체 진도</span></div></div>"
    +'<section class="card"><div class="bar" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="전체 진도"><i style="width:'+pct+'%"></i></div>'
    +'<p class="notice">'+(last? "마지막으로 본 문장: "+esc(last.english) : "아직 공부한 문장이 없습니다. 오늘의 문장부터 시작해 보세요.")+"</p>"
    +'<div class="row"><button class="btn primary" id="continueBtn">'+(last?"이어서 공부하기":"처음부터 공부하기")+"</button>"
    +'<button class="btn" data-nav-go="quiz">퀴즈 풀기</button>'
    +(wrongN?'<button class="btn" data-nav-go="review">틀린 것 복습하기</button>':"")
    +"</div></section>"
    +"<h2>긴 글 목록</h2>"
    +'<div class="grid works">'+DATA.works.map(w=>{
        const items=DATA.sentences.filter(s=>s.workId===w.id);
        const d=items.filter(s=>state.done.includes(s.id)).length;
        return '<button class="work-card" data-work="'+w.id+'" aria-label="'+esc(w.title)+' 열기"><b>'+esc(w.title)+'</b>'
          +'<span class="en-title" lang="en">'+esc(w.titleEn)+"</span>"
          +"<p>"+esc(w.intro)+"</p>"
          +'<span class="meta">'+esc(w.author)+" · "+esc(w.year)+" · "+esc(w.kind)+" · "+items.length+"문장 중 "+d+"개 완료</span></button>";
      }).join("")
    +'<button class="work-card" data-work="quotes" aria-label="명문장 열기"><b>명문장 모음</b>'
    +'<span class="en-title" lang="en">Famous Quotes</span><p>베이컨부터 디킨스까지, 짧지만 오래 남은 문장들입니다.</p>'
    +'<span class="meta">명문장 '+DATA.sentences.filter(s=>s.type==="quote").length+"개</span></button></div>"
    +'<section class="card" style="margin-top:14px"><h2>기록 관리</h2>'
    +'<p class="notice">진도와 즐겨찾기, 틀린 것은 이 브라우저에 저장됩니다. 다른 기기로 옮기려면 백업을 내보내 붙여 넣으세요.</p>'
    +'<div class="row"><button class="btn" id="exportBtn">백업 내보내기</button>'
    +'<button class="btn" id="importBtn">백업 가져오기</button></div>'
    +'<label class="meta" for="backupBox">백업 내용</label>'
    +'<textarea id="backupBox" placeholder="내보내기를 누르면 여기에 백업이 나타납니다. 가져올 때는 백업 내용을 여기에 붙여 넣으세요."></textarea>'
    +'<p class="notice" id="backupMsg" role="status"></p></section>';
  $("#continueBtn").onclick=()=>go("detail",(last||DATA.sentences[0]).id);
  $("#exportBtn").onclick=()=>{
    $("#backupBox").value=makeBackup(state);
    $("#backupMsg").textContent="백업을 만들었습니다. 위 내용을 복사해 보관하세요.";
  };
  $("#importBtn").onclick=()=>{
    const r=parseBackup($("#backupBox").value);
    if(!r.ok){ $("#backupMsg").textContent=r.error; return; }
    state=r.state; saveState(); render();
  };
  bindCommon();
}
function renderList(){
  let items = searchSentences(DATA.sentences,DATA.works,listQuery);
  if(listWork!=="all") items=items.filter(s=>s.workId===listWork);
  items = filterSentences(items,state,listFilter);
  const filters=[["all","전체"],["speech","연설문·긴 글"],["quote","명문장"],["fav","즐겨찾기"],["done","완료"],["todo","미완료"],["wrong","틀린 것"]];
  $("#app").innerHTML =
    "<h1>문장 목록</h1>"
    +'<p class="lead">영어, 한국어, 출처, 단어로 찾을 수 있습니다. 지금 '+items.length+"개가 보입니다.</p>"
    +'<div class="toolbar"><input type="search" id="q" placeholder="예: liberty, 자유, 링컨, shepherd" value="'+esc(listQuery)+'" aria-label="문장 검색">'
    +'<select id="workSel" aria-label="글 고르기"><option value="all">모든 글</option>'
    +DATA.works.map(w=>'<option value="'+w.id+'"'+(listWork===w.id?" selected":"")+">"+esc(w.title)+"</option>").join("")
    +'<option value="quotes"'+(listWork==="quotes"?" selected":"")+">명문장 모음</option></select></div>"
    +'<div class="chips" role="group" aria-label="문장 거르기">'
    +filters.map(f=>'<button data-filter="'+f[0]+'" aria-pressed="'+(listFilter===f[0])+'">'+f[1]+"</button>").join("")+"</div>"
    +(items.length? items.map(s=>
      '<button class="item" data-open="'+s.id+'" aria-label="문장 열기: '+esc(s.english)+'">'
      +'<span class="en" lang="en">'+esc(s.english)+'</span><span class="ko">'+esc(s.korean)+"</span>"
      +'<span class="tags">'+esc(sourceLine(s))+" "+tagsHtml(s)+"</span></button>").join("")
      : '<div class="card empty">조건에 맞는 문장이 없습니다. 검색어를 줄이거나 거르기를 바꿔 보세요.</div>');
  $("#q").addEventListener("input",e=>{ listQuery=e.target.value; renderListKeepFocus(); });
  $("#workSel").onchange=e=>{ listWork=e.target.value; renderList(); };
  document.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>{ listFilter=b.dataset.filter; renderList(); });
  bindCommon();
}
function renderListKeepFocus(){
  const pos=$("#q").selectionStart;
  renderList();
  const q=$("#q"); q.focus(); q.setSelectionRange(pos,pos);
}
function siblings(s){
  return DATA.sentences.filter(x=>x.workId===s.workId);
}
function renderDetail(id){
  const s=byId(id)||DATA.sentences[0];
  state.lastId=s.id; saveState();
  const sib=siblings(s), idx=sib.findIndex(x=>x.id===s.id);
  const prev=sib[idx-1], next=sib[idx+1];
  const isDone=state.done.includes(s.id), isFav=state.fav.includes(s.id);
  $("#app").innerHTML =
    '<div class="row spread"><button class="btn" data-nav-go="list">목록으로</button>'
    +'<span class="meta">'+(idx+1)+" / "+sib.length+" 문장</span></div>"
    +'<section class="card" style="margin-top:12px" aria-label="문장 상세">'
    + sentenceCard(s,true)
    +'<div class="row" style="margin-top:14px">'
    +'<button class="btn primary" id="speakBtn" aria-label="영어 문장 듣기">듣기</button>'
    +'<label>속도 <select id="rateSel" aria-label="듣기 속도">'
    +[0.6,0.75,0.9,1,1.15].map(r=>'<option value="'+r+'"'+(Math.abs(state.rate-r)<0.01?" selected":"")+">"+r+"배</option>").join("")
    +"</select></label>"
    +'<span class="status" id="speakStatus" role="status"></span></div>'
    +'<div class="row" style="margin-top:10px">'
    +'<button class="btn'+(state.showKorean?" on":"")+'" id="koBtn" aria-pressed="'+state.showKorean+'">한국어 번역 '+(state.showKorean?"보이는 중":"가린 중")+"</button>"
    +'<button class="btn'+(isDone?" on":"")+'" id="doneBtn" aria-pressed="'+isDone+'">'+(isDone?"완료함":"완료로 표시")+"</button>"
    +'<button class="btn'+(isFav?" on":"")+'" id="favBtn" aria-pressed="'+isFav+'">'+(isFav?"즐겨찾기함":"즐겨찾기")+"</button></div>"
    +'<div style="margin-top:16px"><h2>따라 읽기 녹음</h2>'
    +'<p class="notice">듣고 따라 읽은 뒤 내 목소리를 다시 들어 보세요. 녹음은 이 기기 안에서만 재생되고 저장되지 않습니다.</p>'
    +'<div class="row"><button class="btn" id="recBtn" aria-label="녹음 시작 또는 멈추기">녹음 시작</button>'
    +'<span class="status" id="recStatus" role="status"></span></div>'
    +'<div id="recPlayer"></div></div>'
    +"</section>"
    +'<div class="row spread"><button class="btn" id="prevBtn" '+(prev?"":"disabled")+">이전 문장</button>"
    +'<button class="btn primary" id="nextBtn" '+(next?"":"disabled")+">다음 문장</button></div>"
    +'<p class="notice">키보드 왼쪽·오른쪽 화살표로도 이전·다음 문장으로 갈 수 있습니다.</p>';
  $("#speakBtn").onclick=()=>speak(s);
  $("#rateSel").onchange=e=>{ state.rate=Number(e.target.value); saveState(); };
  $("#koBtn").onclick=()=>{ state.showKorean=!state.showKorean; saveState(); renderDetail(s.id); };
  $("#doneBtn").onclick=()=>{
    state.done = isDone ? state.done.filter(x=>x!==s.id) : state.done.concat(s.id);
    saveState(); renderDetail(s.id);
  };
  $("#favBtn").onclick=()=>{
    state.fav = isFav ? state.fav.filter(x=>x!==s.id) : state.fav.concat(s.id);
    saveState(); renderDetail(s.id);
  };
  $("#prevBtn").onclick=()=>{ if(prev) go("detail",prev.id); };
  $("#nextBtn").onclick=()=>{ if(next) go("detail",next.id); };
  $("#recBtn").onclick=toggleRecord;
  bindCommon();
}
function speak(s){
  const status=$("#speakStatus");
  if(!("speechSynthesis" in window)){
    if(status) status.textContent="이 브라우저는 음성 읽기를 지원하지 않습니다.";
    return;
  }
  if(speaking){ stopSpeaking(); if(status) status.textContent="멈췄습니다."; return; }
  const u=new SpeechSynthesisUtterance(s.english);
  u.lang="en-US"; u.rate=state.rate;
  const voice=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.toLowerCase().startsWith("en-us"))
    || speechSynthesis.getVoices().find(v=>v.lang&&v.lang.toLowerCase().startsWith("en"));
  if(voice) u.voice=voice;
  u.onstart=()=>{ speaking=true; const b=$("#speakBtn"); if(b)b.textContent="멈추기";
    const st=$("#speakStatus"); if(st)st.textContent="읽는 중입니다."; };
  u.onend=u.onerror=()=>{ speaking=false; const b=$("#speakBtn"); if(b)b.textContent="듣기";
    const st=$("#speakStatus"); if(st)st.textContent="다 읽었습니다."; };
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
function stopSpeaking(){
  if("speechSynthesis" in window) speechSynthesis.cancel();
  speaking=false;
}
async function toggleRecord(){
  const btn=$("#recBtn"), status=$("#recStatus");
  if(recorder && recorder.state==="recording"){ recorder.stop(); return; }
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder==="undefined"){
    status.textContent="이 브라우저에서는 녹음을 쓸 수 없습니다. 듣기만 이용해 주세요.";
    return;
  }
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    recChunks=[]; recorder=new MediaRecorder(stream);
    recorder.ondataavailable=e=>{ if(e.data.size) recChunks.push(e.data); };
    recorder.onstop=()=>{
      stream.getTracks().forEach(t=>t.stop());
      if(recUrl) URL.revokeObjectURL(recUrl);
      recUrl=URL.createObjectURL(new Blob(recChunks,{type:recorder.mimeType||"audio/webm"}));
      $("#recPlayer").innerHTML='<audio controls src="'+recUrl+'" aria-label="내 녹음 재생"></audio>';
      btn.textContent="다시 녹음하기";
      status.textContent="녹음이 끝났습니다. 아래에서 들어 보세요.";
      status.classList.remove("rec");
    };
    recorder.start();
    btn.textContent="녹음 멈추기";
    status.textContent="녹음 중입니다. 문장을 소리 내어 읽어 보세요.";
    status.classList.add("rec");
  }catch(e){
    status.textContent="마이크 권한을 받지 못했습니다. 브라우저 설정에서 마이크를 허용한 뒤 다시 눌러 주세요.";
  }
}
function newQuiz(){
  const pool=DATA.sentences;
  for(let tries=0;tries<40;tries++){
    const s=pool[Math.floor(Math.random()*pool.length)];
    const q = quizKind==="meaning" ? makeMeaningQuiz(s,pool)
      : quizKind==="blank" ? makeBlankQuiz(s,pool) : makeOrderQuiz(s);
    if(q){ quiz=q; quizPicked=null; quizOrderPicked=[]; return; }
  }
  quiz=null;
}
function renderQuiz(){
  if(!quiz || quiz.kind!==quizKind) newQuiz();
  const kinds=[["meaning","뜻 맞히기"],["blank","빈칸 채우기"],["order","단어 순서 맞추기"]];
  let body="";
  if(!quiz) body='<div class="card empty">문제를 만들지 못했습니다. 다시 눌러 주세요.</div>';
  else if(quiz.kind==="meaning"){
    body='<section class="card"><p class="meta">이 영어 문장의 뜻을 고르세요.</p>'
      +'<p class="english" lang="en">'+esc(quiz.prompt)+"</p>"
      +'<div class="choices">'+quiz.choices.map((c,i)=>
        '<button class="choice'+choiceClass(c.id)+'" data-choice="'+esc(c.id)+'" '+(quizPicked?"disabled":"")+">"+(i+1)+". "+esc(c.text)+"</button>").join("")
      +"</div>"+feedbackHtml()+"</section>";
  }else if(quiz.kind==="blank"){
    body='<section class="card"><p class="meta">빈칸에 들어갈 단어를 고르세요.</p>'
      +'<p class="english" lang="en">'+esc(quiz.prompt)+"</p>"
      +'<p class="korean">'+esc(quiz.korean)+"</p>"
      +'<div class="choices">'+quiz.choices.map((c,i)=>
        '<button class="choice'+choiceClass(c.id)+'" data-choice="'+esc(c.id)+'" '+(quizPicked?"disabled":"")+">"+(i+1)+'. <span lang="en">'+esc(c.text)+"</span></button>").join("")
      +"</div>"+feedbackHtml()+"</section>";
  }else{
    const donePicking = quizPicked!==null;
    body='<section class="card"><p class="meta">조각을 눌러 영어 문장 순서대로 놓으세요.</p>'
      +'<p class="korean">'+esc(quiz.korean)+"</p>"
      +'<div class="answerline" lang="en" aria-label="내가 놓은 순서">'
      +(quizOrderPicked.length? esc(quizOrderPicked.map(i=>quiz.chunks[i]).join(" ")) : "여기에 순서대로 놓입니다.")+"</div>"
      +'<div class="wordbank">'+quiz.chunks.map((c,i)=>
        '<button class="word" data-chunk="'+i+'" '+((quizOrderPicked.includes(i)||donePicking)?"disabled":"")+">"+esc(c)+"</button>").join("")
      +"</div>"
      +'<div class="row" style="margin-top:12px"><button class="btn" id="orderUndo" '+(donePicking?"disabled":"")+">한 조각 되돌리기</button>"
      +'<button class="btn primary" id="orderCheck" '+((quizOrderPicked.length!==quiz.chunks.length||donePicking)?"disabled":"")+">채점하기</button></div>"
      +feedbackHtml()+"</section>";
  }
  $("#app").innerHTML="<h1>퀴즈</h1>"
    +'<p class="lead">틀린 문장은 복습 목록에 쌓입니다. 같은 문장을 맞히면 틀린 횟수가 하나씩 줄어듭니다.</p>'
    +'<div class="chips" role="group" aria-label="퀴즈 종류">'
    +kinds.map(k=>'<button data-qkind="'+k[0]+'" aria-pressed="'+(quizKind===k[0])+'">'+k[1]+"</button>").join("")+"</div>"
    +body
    +'<div class="row"><button class="btn primary" id="nextQuiz">다음 문제</button>'
    +(quiz?'<button class="btn" data-open="'+quiz.sentenceId+'">이 문장 공부하기</button>':"")+"</div>";
  document.querySelectorAll("[data-qkind]").forEach(b=>b.onclick=()=>{ quizKind=b.dataset.qkind; quiz=null; renderQuiz(); });
  document.querySelectorAll("[data-choice]").forEach(b=>b.onclick=()=>pickChoice(b.dataset.choice));
  document.querySelectorAll("[data-chunk]").forEach(b=>b.onclick=()=>{ quizOrderPicked.push(Number(b.dataset.chunk)); renderQuiz(); });
  const undo=$("#orderUndo"); if(undo) undo.onclick=()=>{ quizOrderPicked.pop(); renderQuiz(); };
  const check=$("#orderCheck"); if(check) check.onclick=checkOrder;
  $("#nextQuiz").onclick=()=>{ quiz=null; renderQuiz(); };
  bindCommon();
}
function choiceClass(id){
  if(!quizPicked) return "";
  if(id===quiz.answerId) return " correct";
  if(id===quizPicked) return " wrongpick";
  return "";
}
function feedbackHtml(){
  if(!quiz || quizPicked===null) return "";
  const s=byId(quiz.sentenceId);
  const correct = quiz.kind==="order" ? quizPicked==="correct" : quizPicked===quiz.answerId;
  return '<div class="feedback '+(correct?"good":"bad")+'" role="status"><b>'
    +(correct?"맞혔습니다.":"아쉽습니다. 정답을 확인해 보세요.")+"</b>"
    +'<p class="english" lang="en" style="font-size:21px">'+esc(s.english)+"</p>"
    +'<p class="korean">'+esc(s.korean)+"</p>"+vocabHtml(s)+"</div>";
}
function pickChoice(id){
  if(quizPicked) return;
  quizPicked=id;
  state=applyQuizResult(state,quiz.sentenceId,id===quiz.answerId);
  saveState(); renderQuiz();
}
function checkOrder(){
  const mine=quizOrderPicked.map(i=>quiz.chunks[i]).join("|");
  const correct=mine===quiz.answer.join("|");
  quizPicked=correct?"correct":"wrong";
  state=applyQuizResult(state,quiz.sentenceId,correct);
  saveState(); renderQuiz();
}
function renderReview(){
  const items=DATA.sentences.filter(s=>state.wrong[s.id])
    .sort((a,b)=>state.wrong[b.id]-state.wrong[a.id]);
  $("#app").innerHTML="<h1>틀린 것 복습</h1>"
    +'<p class="lead">퀴즈에서 틀린 문장이 여기에 쌓입니다. 문장을 열어 다시 공부하고, 퀴즈에서 맞히면 횟수가 줄어듭니다.</p>'
    +(items.length? items.map(s=>
      '<button class="item" data-open="'+s.id+'"><span class="en" lang="en">'+esc(s.english)+'</span>'
      +'<span class="ko">'+esc(s.korean)+'</span><span class="tags">'+esc(sourceLine(s))+" "+tagsHtml(s)+"</span></button>").join("")
      : '<div class="card empty">틀린 문장이 없습니다. 퀴즈를 풀어 보세요.<div class="row" style="justify-content:center;margin-top:12px"><button class="btn primary" data-nav-go="quiz">퀴즈 풀기</button></div></div>');
  bindCommon();
}
function bindCommon(){
  document.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>go("detail",b.dataset.open));
  document.querySelectorAll("[data-nav-go]").forEach(b=>b.onclick=()=>go(b.dataset.navGo));
  document.querySelectorAll("[data-speak]").forEach(b=>b.onclick=()=>speak(byId(b.dataset.speak)));
  document.querySelectorAll("[data-work]").forEach(b=>b.onclick=()=>{
    listWork=b.dataset.work; listFilter="all"; listQuery=""; go("list");
  });
}
document.querySelectorAll("[data-nav]").forEach(b=>b.onclick=()=>go(b.dataset.nav));
$("#themeBtn").onclick=()=>{ state.theme=state.theme==="dark"?"light":"dark"; saveState(); applyTheme(); };
document.addEventListener("keydown",e=>{
  if(view.name==="detail" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){
    const s=byId(view.id), sib=siblings(s), idx=sib.findIndex(x=>x.id===s.id);
    if(e.key==="ArrowLeft"&&sib[idx-1]) go("detail",sib[idx-1].id);
    if(e.key==="ArrowRight"&&sib[idx+1]) go("detail",sib[idx+1].id);
  }
  if(view.name==="quiz" && quiz && quiz.choices && !quizPicked && /^[1-4]$/.test(e.key)){
    const c=quiz.choices[Number(e.key)-1];
    if(c) pickChoice(c.id);
  }
});
/* 시안 캡처와 딥링크용: #detail=gettysburg-1, #quiz, #list, #review */
function fromHash(){
  const h=location.hash.replace(/^#/,"");
  if(h.startsWith("detail=")) view={name:"detail",id:h.slice(7)};
  else if(["home","list","quiz","review"].includes(h)) view={name:h};
  if(h==="quiz-blank"){ view={name:"quiz"}; quizKind="blank"; }
  if(h==="quiz-order"){ view={name:"quiz"}; quizKind="order"; }
}
fromHash();
render();
}
