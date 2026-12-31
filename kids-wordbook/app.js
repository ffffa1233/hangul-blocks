"use strict";
const CATEGORIES=[
{id:"animal",name:"동물",emoji:"🐶",words:[["🐶","강아지","dog"],["🐱","고양이","cat"],["🐰","토끼","rabbit"],["🐻","곰","bear"],["🦁","사자","lion"],["🐯","호랑이","tiger"],["🐘","코끼리","elephant"],["🦒","기린","giraffe"],["🐵","원숭이","monkey"],["🐷","돼지","pig"],["🐮","소","cow"],["🐔","닭","chicken"],["🦆","오리","duck"],["🐸","개구리","frog"],["🐢","거북이","turtle"],["🦋","나비","butterfly"]]},
{id:"plant",name:"식물",emoji:"🌻",words:[["🌸","꽃","flower"],["🌳","나무","tree"],["🌻","해바라기","sunflower"],["🌹","장미","rose"],["🌷","튤립","tulip"],["🌵","선인장","cactus"],["🍃","잎","leaf"],["🌿","풀","grass"],["🍅","토마토","tomato"],["🥔","감자","potato"],["🌽","옥수수","corn"],["🥒","오이","cucumber"],["🍆","가지","eggplant"],["🥦","브로콜리","broccoli"],["🍄","버섯","mushroom"],["🍠","고구마","sweet potato"]]},
{id:"food",name:"과일·음식",emoji:"🍎",words:[["🍎","사과","apple"],["🍌","바나나","banana"],["🍇","포도","grapes"],["🍓","딸기","strawberry"],["🍊","귤","tangerine"],["🍉","수박","watermelon"],["🍑","복숭아","peach"],["🍞","빵","bread"],["🥛","우유","milk"],["🧀","치즈","cheese"],["🍚","밥","rice"],["🍜","국수","noodles"],["🍕","피자","pizza"],["🍦","아이스크림","ice cream"],["🥚","달걀","egg"],["🥕","당근","carrot"]]},
{id:"vehicle",name:"탈것·일하는 차",emoji:"🚗",words:[["🚗","자동차","car"],["🚕","택시","taxi"],["🚌","버스","bus"],["🚂","기차","train"],["🚄","고속열차","fast train"],["🚇","지하철","subway"],["✈️","비행기","airplane"],["🚁","헬리콥터","helicopter"],["🚢","배","ship"],["⛵","돛단배","sailboat"],["🚲","자전거","bicycle"],["🏍️","오토바이","motorcycle"],["🛵","스쿠터","motor scooter"],["🛴","킥보드","kick scooter"],["🚑","구급차","ambulance"],["🚒","소방차","fire truck"],["🚓","경찰차","police car"],["🚚","트럭","truck"],["🚛","화물차","lorry"],["🚜","트랙터","tractor"],["🏗️","크레인","crane"],["🚀","로켓","rocket"]]},
{id:"body",name:"몸",emoji:"👀",words:[["👀","눈","eyes"],["👃","코","nose"],["👄","입","mouth"],["👂","귀","ear"],["✋","손","hand"],["🦶","발","foot"],["🦵","다리","leg"],["💪","팔","arm"],["🦷","이","tooth"],["👅","혀","tongue"],["🧠","뇌","brain"],["❤️","심장","heart"],["💇","머리카락","hair"],["👶","아기","baby"]]},
{id:"color",name:"색깔",emoji:"🎨",words:[["🔴","빨강","red"],["🟠","주황","orange"],["🟡","노랑","yellow"],["🟢","초록","green"],["🔵","파랑","blue"],["🟣","보라","purple"],["🩷","분홍","pink"],["🤎","갈색","brown"],["⚫","검정","black"],["⚪","하양","white"],["🩶","회색","gray"],["🟦","하늘색","sky blue"]]},
{id:"number",name:"숫자",emoji:"🔢",words:[["1️⃣","하나","one"],["2️⃣","둘","two"],["3️⃣","셋","three"],["4️⃣","넷","four"],["5️⃣","다섯","five"],["6️⃣","여섯","six"],["7️⃣","일곱","seven"],["8️⃣","여덟","eight"],["9️⃣","아홉","nine"],["🔟","열","ten"],["0️⃣","영","zero"],["⭐","별 하나","one star"]]},
{id:"family",name:"가족·사람",emoji:"👨‍👩‍👧",words:[["👩","엄마","mom"],["👨","아빠","dad"],["👵","할머니","grandma"],["👴","할아버지","grandpa"],["👧","언니","big sister"],["👦","형","big brother"],["👩‍🏫","선생님","teacher"],["👮","경찰관","police officer"],["👨‍🚒","소방관","firefighter"],["👩‍⚕️","의사","doctor"],["🧑‍🍳","요리사","cook"],["👫","친구","friend"]]},
{id:"nature",name:"자연·날씨",emoji:"☀️",words:[["☀️","해","sun"],["🌙","달","moon"],["⭐","별","star"],["☁️","구름","cloud"],["🌧️","비","rain"],["❄️","눈송이","snowflake"],["🌈","무지개","rainbow"],["🌊","바다","sea"],["⛰️","산","mountain"],["🔥","불","fire"],["💧","물","water"],["🌍","지구","earth"],["⚡","번개","lightning"],["🏝️","섬","island"]]},
{id:"clothes",name:"옷",emoji:"👕",words:[["👕","티셔츠","T-shirt"],["👖","바지","pants"],["👗","원피스","dress"],["🧦","양말","socks"],["👟","신발","shoes"],["🧢","모자","cap"],["🧥","외투","coat"],["🧤","장갑","gloves"],["🧣","목도리","scarf"],["👓","안경","glasses"],["🎒","가방","backpack"],["☂️","우산","umbrella"]]},
{id:"furniture",name:"가구·가전",emoji:"🛋️",words:[["🛏️","침대","bed"],["🪑","의자","chair"],["🛋️","소파","sofa"],["📺","텔레비전","television"],["💻","컴퓨터","computer"],["📞","전화기","telephone"],["💡","전등","lamp"],["🕐","시계","clock"],["🪞","거울","mirror"],["🚪","문","door"],["🪟","창문","window"],["🛁","욕조","bathtub"],["🚽","변기","toilet"],["🚿","샤워기","shower"],["🔑","열쇠","key"],["🧹","빗자루","broom"]]},
{id:"place",name:"장소",emoji:"🏠",words:[["🏠","집","house"],["🏫","학교","school"],["🏥","병원","hospital"],["🏪","가게","store"],["🏣","우체국","post office"],["🏦","은행","bank"],["🏨","호텔","hotel"],["🏰","성","castle"],["⛺","텐트","tent"],["🛣️","길","road"],["🏞️","공원","park"],["⛲","분수","fountain"],["🏟️","경기장","stadium"],["🚉","기차역","station"],["🚏","정류장","bus stop"],["⛪","교회","church"]]},
{id:"play",name:"놀이·운동",emoji:"⚽",words:[["⚽","축구공","soccer ball"],["🏀","농구공","basketball"],["⚾","야구공","baseball"],["🎾","테니스공","tennis ball"],["🎈","풍선","balloon"],["🪁","연","kite"],["🫧","비눗방울","bubbles"],["🧱","블록","blocks"],["🧩","퍼즐","puzzle"],["🎲","주사위","dice"],["🛝","미끄럼틀","slide"],["🏊","수영","swimming"],["🏃","달리기","running"],["🪀","요요","yo-yo"]]},
{id:"music",name:"악기",emoji:"🎹",words:[["🎹","피아노","piano"],["🎸","기타","guitar"],["🎻","바이올린","violin"],["🥁","드럼","drums"],["🎺","트럼펫","trumpet"],["🎷","색소폰","saxophone"],["🪈","플루트","flute"],["🪗","아코디언","accordion"],["🪘","큰북","big drum"],["🔔","종","bell"],["🎤","마이크","microphone"],["🎧","헤드폰","headphones"]]},
{id:"school",name:"학용품·물건",emoji:"✏️",words:[["✏️","연필","pencil"],["🖍️","크레용","crayon"],["✂️","가위","scissors"],["📏","자","ruler"],["📚","책","book"],["📓","공책","notebook"],["🖌️","붓","brush"],["🎨","물감","paint"],["📄","종이","paper"],["✉️","편지","letter"],["📦","상자","box"],["🧺","바구니","basket"],["🧸","인형","teddy bear"],["🔍","돋보기","magnifying glass"]]},
{id:"emotion",name:"감정·표정",emoji:"😀",words:[["😀","기쁨","happy"],["😢","슬픔","sad"],["😠","화남","angry"],["😮","놀람","surprised"],["😴","졸림","sleepy"],["🥰","사랑","love"],["😂","웃음","laughing"],["😱","무서움","scared"],["🤒","아픔","sick"],["🤩","신남","excited"],["☺️","부끄러움","shy"],["🤔","생각","thinking"]]},
{id:"action",name:"동작",emoji:"🚶",words:[["🧎","앉기","sitting"],["🧍","서기","standing"],["🛌","눕기","lying down"],["🚶","걷기","walking"],["🤸","체조","gymnastics"],["💃","춤추기","dancing"],["📖","읽기","reading"],["✍️","쓰기","writing"],["🧼","씻기","washing"],["🪥","양치하기","brushing teeth"],["👏","박수","clapping"],["👋","손 흔들기","waving"]]}
];

let currentCat=0, pageIndex=0, speakToken=0, flipping=false, suppressClick=false;
let flipTimers=[], queuedDir=0, anchorIdx=0, lastPer=null;
function $(s){return document.querySelector(s)}
function perSpread(){return (typeof window!=="undefined"&&window.matchMedia&&window.matchMedia("(orientation: landscape)").matches)?2:1}
function pageCount(n,per){return Math.max(1,Math.ceil(n/per))}
function clampStart(start,n,per){const last=(pageCount(n,per)-1)*per;return Math.min(Math.max(0,start),last)}
function alignStart(start,n,per){return clampStart(Math.floor(start/per)*per,n,per)}
function chooseVoice(voices,lang){
  const vs=(voices||[]).filter(v=>v&&v.lang);
  const exact=vs.filter(v=>v.lang.toLowerCase()===lang.toLowerCase());
  const prefix=vs.filter(v=>v.lang.toLowerCase().startsWith(lang.slice(0,2).toLowerCase()));
  const pool=exact.length?exact:prefix;
  return pool.find(v=>v.default)||pool[0]||null;
}
function pickVoice(lang){try{return chooseVoice(speechSynthesis.getVoices(),lang)}catch(e){return null}}
function clearSpeaking(){document.querySelectorAll(".speaking").forEach(e=>e.classList.remove("speaking"))}
function speakSeq(items,els){
  const token=++speakToken; clearSpeaking();
  (els||[]).forEach(e=>e&&e.classList.add("speaking"));
  const startedAt=Date.now();
  const doneAll=()=>{ // keep the highlight briefly even if TTS errors instantly (no voice etc.)
    const wait=Math.max(0,900-(Date.now()-startedAt));
    setTimeout(()=>{if(token===speakToken)clearSpeaking()},wait);
  };
  if(!("speechSynthesis" in window)){doneAll();return}
  let i=0;
  const next=()=>{
    if(token!==speakToken)return;
    if(i>=items.length){doneAll();return}
    const [text,lang]=items[i++];
    const u=new SpeechSynthesisUtterance(text);
    u.lang=lang; u.rate=lang.startsWith("ko")?0.75:0.8; u.pitch=1.05;
    const v=pickVoice(lang); if(v)u.voice=v;
    let done=false;
    const timer=setTimeout(()=>finish(),5000);
    const finish=()=>{if(!done){done=true;clearTimeout(timer);next()}};
    u.onend=finish; u.onerror=finish;
    try{speechSynthesis.speak(u)}catch(e){finish()}
  };
  try{
    if(speechSynthesis.speaking||speechSynthesis.pending){
      speechSynthesis.cancel();
      setTimeout(()=>{if(token===speakToken)next()},60); // cancel+immediate speak can drop the utterance on some browsers
    }else next();
  }catch(e){doneAll()}
}
function sanitizePos(obj){
  if(!obj||typeof obj!=="object")return null;
  const ci=CATEGORIES.findIndex(c=>c.id===obj.cat);
  if(ci<0)return null;
  const page=Number(obj.page);
  if(!Number.isFinite(page)||page<0)return{cat:ci,page:0};
  return{cat:ci,page:Math.min(Math.floor(page),CATEGORIES[ci].words.length-1)};
}
function savePos(){
  try{localStorage.setItem("kids-wordbook-pos",JSON.stringify({cat:CATEGORIES[currentCat].id,page:pageIndex}))}catch(e){}
  try{
    const url=new URL(location.href);
    url.searchParams.set("cat",CATEGORIES[currentCat].id);
    url.searchParams.set("page",String(pageIndex));
    url.searchParams.delete("list");
    history.replaceState(null,"",url);
  }catch(e){}
}
function wordObj(cat,idx){const w=CATEGORIES[cat].words[idx];return{emoji:w[0],ko:w[1],en:w[2]}}
function renderTabs(){
  const nav=$("#tabs"); nav.innerHTML="";
  CATEGORIES.forEach((c,i)=>{
    const b=document.createElement("button"); b.className="tab"+(i===currentCat?" active":"");
    b.innerHTML=`<span class="tab-emoji">${c.emoji}</span><span>${c.name}</span>`;
    b.setAttribute("aria-pressed",i===currentCat?"true":"false");
    b.onclick=()=>selectCat(i);
    nav.appendChild(b);
  });
  const active=nav.querySelector(".tab.active");
  if(active)nav.scrollLeft=Math.max(0,active.offsetLeft-(nav.clientWidth-active.clientWidth)/2);
}
function cancelFlip(){
  flipTimers.forEach(t=>clearTimeout(t)); flipTimers=[];
  flipping=false; queuedDir=0;
  const spread=$("#spread"); if(spread)spread.classList.remove("flip-next","flip-prev");
}
function selectCat(i){
  cancelFlip(); currentCat=i; pageIndex=0; anchorIdx=0; stopSpeak(); renderTabs(); renderBook();
}
function stopSpeak(){speakToken++;clearSpeaking();try{speechSynthesis.cancel()}catch(e){}}
function makePage(idx){
  const page=document.createElement("article"); page.className="page";
  const n=CATEGORIES[currentCat].words.length;
  if(idx>=n){
    page.classList.add("blank");
    page.innerHTML=`<div class="blank-emoji">⭐</div><div class="blank-text">다 봤어요!</div>`;
    return page;
  }
  const w=wordObj(currentCat,idx);
  const em=document.createElement("button"); em.className="emoji"; em.textContent=w.emoji; em.setAttribute("aria-label",w.ko+" "+w.en+" 듣기");
  const ko=document.createElement("button"); ko.className="ko"; ko.textContent=w.ko; ko.setAttribute("aria-label",w.ko+" 듣기");
  const en=document.createElement("button"); en.className="en"; en.textContent=w.en; en.setAttribute("aria-label",w.en+" 듣기");
  em.onclick=()=>speakSeq([[w.ko,"ko-KR"],[w.en,"en-US"]],[page,em,ko,en]);
  ko.onclick=()=>speakSeq([[w.ko,"ko-KR"]],[page,ko]);
  en.onclick=()=>speakSeq([[w.en,"en-US"]],[page,en]);
  page.append(em,ko,en);
  return page;
}
function renderBook(){
  const per=perSpread(), n=CATEGORIES[currentCat].words.length;
  if(lastPer!==null&&per!==lastPer)pageIndex=anchorIdx; // rotation: keep the word you were looking at
  pageIndex=alignStart(pageIndex,n,per);
  if(per===1)anchorIdx=pageIndex;
  else if(anchorIdx<pageIndex||anchorIdx>pageIndex+per-1)anchorIdx=pageIndex;
  lastPer=per;
  const spread=$("#spread"); spread.innerHTML="";
  spread.classList.toggle("two",per===2);
  for(let k=0;k<per;k++)spread.appendChild(makePage(pageIndex+k));
  const total=pageCount(n,per), cur=Math.floor(pageIndex/per)+1;
  $("#pageCount").textContent=cur+" / "+total;
  $("#catTitle").textContent=CATEGORIES[currentCat].emoji+" "+CATEGORIES[currentCat].name;
  $("#prevBtn").disabled=cur<=1;
  $("#nextBtn").disabled=cur>=total;
  savePos();
}
function turn(dir){
  if(flipping){queuedDir=dir;return} // remember one extra tap instead of dropping it
  const per=perSpread(), n=CATEGORIES[currentCat].words.length;
  const target=pageIndex+dir*per;
  if(target<0||target>(pageCount(n,per)-1)*per)return;
  stopSpeak();
  const reduced=typeof window!=="undefined"&&window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduced){pageIndex=target;anchorIdx=target;renderBook();return}
  flipping=true;
  const spread=$("#spread");
  spread.classList.add(dir>0?"flip-next":"flip-prev");
  flipTimers=[
    setTimeout(()=>{pageIndex=target;anchorIdx=target;renderBook()},190),
    setTimeout(()=>{
      spread.classList.remove("flip-next","flip-prev"); flipping=false; flipTimers=[];
      if(queuedDir){const d=queuedDir;queuedDir=0;turn(d)}
    },400)
  ];
}
if(typeof document!=="undefined"&&document.querySelector("#spread")){
  if("speechSynthesis" in window){try{speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=()=>{}}catch(e){}}
  const q=new URLSearchParams(location.search);
  if(q.get("cat")||q.has("page")){
    const pos=sanitizePos({cat:q.get("cat")||CATEGORIES[0].id,page:q.get("page")});
    if(pos&&(!q.get("cat")||CATEGORIES[pos.cat].id===q.get("cat"))){currentCat=pos.cat;pageIndex=pos.page}
  }else{
    try{
      const pos=sanitizePos(JSON.parse(localStorage.getItem("kids-wordbook-pos")||"null"));
      if(pos){currentCat=pos.cat;pageIndex=pos.page}
    }catch(e){}
  }
  anchorIdx=pageIndex;
  renderTabs(); renderBook();
  const overlay=$("#catOverlay"), grid=$("#catGrid");
  function renderCatGrid(){grid.innerHTML="";CATEGORIES.forEach((c,i)=>{const b=document.createElement("button");b.className="cat-item"+(i===currentCat?" active":"");b.innerHTML=`<span class="ci-emoji">${c.emoji}</span><span>${c.name}</span><span class="ci-count">${c.words.length}개</span>`;b.onclick=()=>{closeOverlay();selectCat(i)};grid.appendChild(b)})}
  function openOverlay(){renderCatGrid();overlay.hidden=false;$("#catCloseBtn").focus()}
  function closeOverlay(){if(overlay.hidden)return;overlay.hidden=true;$("#catListBtn").focus()}
  $("#catListBtn").onclick=openOverlay;
  $("#catCloseBtn").onclick=closeOverlay;
  overlay.addEventListener("click",e=>{if(e.target===overlay)closeOverlay()});
  overlay.addEventListener("keydown",e=>{
    if(e.key==="Escape"){e.preventDefault();closeOverlay()}
    if(e.key==="Tab"){
      const btns=[...overlay.querySelectorAll("button")];
      if(!btns.length)return;
      const first=btns[0],last=btns[btns.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    }
  });
  if(q.get("list")==="1")openOverlay();
  $("#prevBtn").onclick=()=>turn(-1);
  $("#nextBtn").onclick=()=>turn(1);
  document.addEventListener("keydown",e=>{
    if(!overlay.hidden){if(e.key==="Escape")closeOverlay();return}
    if(e.key==="ArrowLeft")turn(-1);
    if(e.key==="ArrowRight")turn(1);
  });
  let startX=null,startY=null,activePointerId=null;
  const book=$("#book");
  book.addEventListener("pointerdown",e=>{
    if(activePointerId!==null)return; // ignore second finger / palm
    activePointerId=e.pointerId; startX=e.clientX; startY=e.clientY; suppressClick=false;
  });
  book.addEventListener("pointerup",e=>{
    if(e.pointerId!==activePointerId||startX===null)return;
    const dx=e.clientX-startX, dy=e.clientY-startY;
    activePointerId=null; startX=null;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4){suppressClick=true;turn(dx<0?1:-1);setTimeout(()=>{suppressClick=false},350)}
  });
  const clearPointer=e=>{if(e.pointerId===activePointerId){activePointerId=null;startX=null}};
  book.addEventListener("pointercancel",clearPointer);
  window.addEventListener("pointerup",clearPointer); // released outside the book: don't keep a stale start
  window.addEventListener("pointercancel",clearPointer);
  book.addEventListener("click",e=>{if(suppressClick){e.stopPropagation();e.preventDefault()}},true);
  let resizeTimer=null;
  window.addEventListener("resize",()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(renderBook,120)});
  if(window.matchMedia)window.matchMedia("(orientation: landscape)").addEventListener?.("change",()=>setTimeout(renderBook,60));
}
if(typeof module!=="undefined"&&module.exports){module.exports={CATEGORIES,pageCount,clampStart,alignStart,chooseVoice,sanitizePos}}
