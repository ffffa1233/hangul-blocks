'use strict';
/* 멜로디는 [미디음, 박자] 배열. 가사는 넣지 않는다. */
const N={C4:60,D4:62,E4:64,F4:65,G4:67,A4:69,B4:71,C5:72,D5:74,E5:76,F5:77,G5:79,A5:81};
function seq(s){return s.trim().split(/\s+/).map(t=>{const[a,b]=t.split(':');return[N[a],Number(b||1)];});}
const SONGS=[
 {icon:'bus',label:'버스',title:'반달',color:'#ffe082',notes:seq('G4 E4 G4 A4 G4:2 E4:2 G4 E4 G4 A4 G4:2 E4:2 D4 E4 G4 E4 D4:2 C4:2 D4 E4 D4 C4 D4:2 E4:2')},
 {icon:'car',label:'자동차',title:'고향의 봄',color:'#a5d6a7',notes:seq('E4 G4 A4 G4 E4 D4 E4:2 G4 A4 C5 A4 G4 E4 D4:2 E4 G4 A4 G4 E4 D4 C4:2 D4 E4 D4 C4 D4:2 E4:2')},
 {icon:'heli',label:'헬기',title:'옹달샘',color:'#90caf9',notes:seq('G4 E4 G4 A4 G4 E4 D4:2 G4 E4 G4 A4 G4:2 E4:2 A4 G4 E4 D4 E4 G4 A4:2 G4 E4 D4 C4 D4:2 E4:2')},
 {icon:'fire',label:'소방차',title:'섬집 아기',color:'#ef9a9a',notes:seq('E4 G4 A4 C5 B4 A4 G4:2 E4 G4 A4 G4 E4 D4 E4:2 D4 E4 G4 A4 G4 E4 D4:2 C4 D4 E4 D4 C4:2 C4:2')},
 {icon:'ambulance',label:'구급차',title:'학교종이 땡땡땡',color:'#fff59d',notes:seq('G4 G4 A4 A4 G4 G4 E4:2 G4 G4 E4 E4 D4:4 G4 G4 A4 A4 G4 G4 E4:2 G4 E4 D4 E4 C4:4')},
 {icon:'mega',label:'확성기',title:'나비야',color:'#ce93d8',notes:seq('G4 E4 E4:2 F4 D4 D4:2 C4 D4 E4 F4 G4 G4 G4:2 G4 E4 E4:2 F4 D4 D4:2 C4 E4 G4 G4 E4:4')},
 {icon:'whistle',label:'호루라기',title:'작은별',color:'#ffcc80',notes:seq('C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2')},
 {icon:'baseball',label:'야구',title:'곰 세 마리',color:'#bcaaa4',notes:seq('C4 E4 G4 G4 A4 G4 E4:2 C4 E4 G4 G4 E4 D4 C4:2 E4 G4 A4 A4 G4 E4 D4:2 C4 D4 E4 D4 C4:2 C4:2')},
 {icon:'bowling',label:'볼링',title:'생일 축하',color:'#f48fb1',notes:seq('G4:0.75 G4:0.25 A4 G4 C5 B4:2 G4:0.75 G4:0.25 A4 G4 D5 C5:2 G4:0.75 G4:0.25 G5 E5 C5 B4 A4:2 F5:0.75 F5:0.25 E5 C5 D5 C5:2')},
 {icon:'soccer',label:'축구',title:'자전거',color:'#80cbc4',notes:seq('C4 D4 E4 E4 D4 E4 F4:2 E4 D4 C4 D4 E4:2 E4:2 C4 D4 E4 E4 D4 E4 F4:2 E4 D4 C4 D4 C4:2 C4:2')},
 {icon:'phone',label:'전화',title:'비행기',color:'#9fa8da',notes:seq('E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4:2 D4 D4 E4 D4 C4:4')},
 {icon:'speech',label:'말풍선',title:'산토끼',color:'#c5e1a5',notes:seq('E4 E4 G4 E4 D4 C4 D4:2 E4 E4 G4 E4 D4:2 E4:2 G4 A4 G4 E4 D4 C4 D4:2 E4 D4 C4 D4 C4:2 C4:2')},
 {icon:'camera',label:'카메라',title:'과수원 길',color:'#ffab91',notes:seq('G4 A4 C5 A4 G4 E4 G4:2 A4 G4 E4 D4 E4:2 E4:2 G4 A4 C5 A4 G4 E4 D4:2 C4 D4 E4 D4 C4:2 C4:2')},
 {icon:'clock',label:'시계',title:'등대지기',color:'#b39ddb',notes:seq('C4 E4 G4 A4 G4 E4 D4:2 E4 G4 A4 G4 E4 D4 C4:2 D4 E4 G4 E4 D4 C4 D4:2 E4 D4 C4 D4 C4:2 C4:2')},
 {icon:'train',label:'기차',title:'칙칙폭폭',color:'#81d4fa',notes:seq('C4 C4 D4 E4 E4 D4 C4:2 D4 D4 E4 F4 E4 D4 E4:2 C4 C4 D4 E4 G4 E4 D4:2 C4 D4 E4 D4 C4:2 C4:2')},
 {icon:'plane',label:'비행기',title:'오빠 생각',color:'#aed581',notes:seq('E4 G4 A4 G4 E4 D4 E4:2 G4 A4 C5 B4 A4 G4 A4:2 G4 E4 D4 E4 G4 A4 G4:2 E4 D4 C4 D4 E4:2 E4:2')},
 {icon:'ship',label:'배',title:'바다',color:'#4fc3f7',notes:seq('G4 G4 A4 G4 E4 G4 A4:2 G4 E4 D4 E4 D4:2 C4:2 E4 G4 A4 C5 B4 A4 G4:2 A4 G4 E4 D4 E4:2 E4:2')},
 {icon:'bike',label:'자전거',title:'봄나들이',color:'#dce775',notes:seq('E4 G4 G4 A4 G4 E4 D4:2 E4 G4 A4 G4 E4:2 D4:2 C4 D4 E4 G4 A4 G4 E4:2 D4 E4 D4 C4 D4:2 E4:2')},
 {icon:'music',label:'음악',title:'도레미송',color:'#f8bbd0',notes:seq('C4 D4 E4 C4 E4 C4 E4:2 D4 E4 F4 F4 E4 D4 F4:2 E4 F4 G4 E4 G4 E4 G4:2 F4 G4 A4 A4 G4 F4 A4:2')},
 {icon:'star',label:'별',title:'새싹들이다',color:'#fff176',notes:seq('C4 E4 G4 E4 A4 G4 E4:2 D4 E4 G4 A4 G4:2 E4:2 C4 E4 G4 E4 A4 G4 D4:2 E4 D4 C4 D4 C4:2 C4:2')}
];
/* 스와이프 판정: 세로로 충분히 쓸었을 때만 열기/닫기. 그 외엔 null(클릭으로 취급) */
function swipeAction(dx,dy){
  if(Math.abs(dy)<64||Math.abs(dy)<Math.abs(dx)*1.4)return null;
  return dy>0?'close':'open';
}
/* 재생 상태 전이: 같은 곡이면 정지, 다른 곡이면 교체 */
function nextPlayback(current,index){return current===index?-1:index;}
function songDuration(song,beatSec){return song.notes.reduce((s,n)=>s+n[1],0)*(beatSec||0.42);}

const ICONS={
 bus:'<rect x="8" y="18" width="84" height="48" rx="12" fill="#ef5350"/><rect x="16" y="27" width="16" height="16" rx="3" fill="#b3e5fc"/><rect x="38" y="27" width="16" height="16" rx="3" fill="#b3e5fc"/><rect x="60" y="27" width="16" height="16" rx="3" fill="#b3e5fc"/><circle cx="28" cy="70" r="9" fill="#263238"/><circle cx="72" cy="70" r="9" fill="#263238"/>',
 car:'<path d="M14 62 L24 38 Q27 30 38 30 L62 30 Q73 30 78 40 L88 62 Z" fill="#42a5f5"/><rect x="10" y="58" width="80" height="16" rx="7" fill="#1e88e5"/><circle cx="28" cy="76" r="9" fill="#263238"/><circle cx="72" cy="76" r="9" fill="#263238"/>',
 heli:'<ellipse cx="46" cy="58" rx="30" ry="20" fill="#26a69a"/><path d="M70 52 L94 40 L94 58 L72 64Z" fill="#00897b"/><rect x="8" y="24" width="84" height="7" rx="3" fill="#37474f"/><rect x="46" y="30" width="7" height="12" fill="#37474f"/><circle cx="38" cy="55" r="10" fill="#b2dfdb"/>',
 fire:'<rect x="8" y="38" width="58" height="30" rx="6" fill="#e53935"/><path d="M66 46 L84 46 L92 58 L92 68 L66 68Z" fill="#c62828"/><rect x="14" y="28" width="48" height="8" rx="4" fill="#90a4ae" transform="rotate(-12 38 32)"/><circle cx="28" cy="72" r="9" fill="#263238"/><circle cx="74" cy="72" r="9" fill="#263238"/>',
 ambulance:'<rect x="8" y="34" width="56" height="34" rx="6" fill="#fff" stroke="#90a4ae" stroke-width="4"/><path d="M64 44 L82 44 L92 58 L92 68 L64 68Z" fill="#eceff1" stroke="#90a4ae" stroke-width="4"/><path d="M31 42 h10 v8 h8 v10 h-8 v8 h-10 v-8 h-8 v-10 h8Z" fill="#e53935"/><circle cx="28" cy="72" r="9" fill="#263238"/><circle cx="74" cy="72" r="9" fill="#263238"/>',
 mega:'<path d="M18 42 L72 22 L72 78 L18 60Z" fill="#ff7043"/><rect x="10" y="40" width="14" height="24" rx="5" fill="#d84315"/><path d="M30 60 L38 86 L52 86 L44 62Z" fill="#8d6e63"/><path d="M80 34 Q94 50 80 66" fill="none" stroke="#fb8c00" stroke-width="7" stroke-linecap="round"/>',
 whistle:'<path d="M14 38 h44 l18 14 q14 10 6 24 q-7 13-24 12 q-20-1-26-18 l-4-12 H14Z" fill="#ffb300"/><circle cx="58" cy="68" r="11" fill="#fff8e1"/><rect x="14" y="30" width="34" height="12" rx="5" fill="#fb8c00"/>',
 baseball:'<circle cx="50" cy="50" r="38" fill="#fff" stroke="#b0bec5" stroke-width="4"/><path d="M26 24 Q44 50 26 76 M74 24 Q56 50 74 76" fill="none" stroke="#e53935" stroke-width="5" stroke-dasharray="7 6"/>',
 bowling:'<path d="M38 14 q12 0 10 16 q-1 10 6 20 q9 13 4 28 q-4 12-18 12 q-14 0-18-12 q-5-15 4-28 q7-10 6-20 q-2-16 6-16Z" fill="#fff" stroke="#b0bec5" stroke-width="4"/><path d="M30 38 q10 6 20 0" stroke="#e53935" stroke-width="7" fill="none"/><circle cx="74" cy="72" r="17" fill="#5e35b1"/><circle cx="68" cy="66" r="3" fill="#fff"/><circle cx="78" cy="64" r="3" fill="#fff"/><circle cx="74" cy="75" r="3" fill="#fff"/>',
 soccer:'<circle cx="50" cy="50" r="38" fill="#fff" stroke="#90a4ae" stroke-width="4"/><polygon points="50,34 65,45 59,62 41,62 35,45" fill="#263238"/><path d="M50 34 V16 M65 45 L82 38 M59 62 L68 78 M41 62 L32 78 M35 45 L18 38" stroke="#263238" stroke-width="4"/>',
 phone:'<path d="M28 14 q8 0 12 10 l6 16 q2 7-4 11 l-8 6 q10 16 24 24 l6-8 q4-6 11-4 l16 6 q10 4 9 12 q-1 10-14 11 Q48 96 24 72 Q4 50 10 26 q2-12 18-12Z" fill="#43a047"/>',
 speech:'<rect x="12" y="18" width="76" height="52" rx="18" fill="#29b6f6"/><path d="M34 68 L28 90 L58 68Z" fill="#29b6f6"/><circle cx="34" cy="44" r="6" fill="#fff"/><circle cx="52" cy="44" r="6" fill="#fff"/><circle cx="70" cy="44" r="6" fill="#fff"/>',
 camera:'<rect x="10" y="30" width="80" height="52" rx="12" fill="#5e35b1"/><rect x="34" y="18" width="32" height="16" rx="6" fill="#4527a0"/><circle cx="50" cy="56" r="17" fill="#b3e5fc" stroke="#fff" stroke-width="5"/><circle cx="78" cy="40" r="5" fill="#ffeb3b"/>',
 clock:'<circle cx="50" cy="52" r="38" fill="#fff" stroke="#fb8c00" stroke-width="7"/><path d="M50 52 V32 M50 52 L66 60" stroke="#37474f" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="52" r="5" fill="#e53935"/>',
 train:'<rect x="18" y="14" width="64" height="58" rx="14" fill="#039be5"/><rect x="28" y="24" width="44" height="24" rx="6" fill="#b3e5fc"/><circle cx="34" cy="60" r="6" fill="#ffeb3b"/><circle cx="66" cy="60" r="6" fill="#ffeb3b"/><path d="M30 76 L20 92 M70 76 L80 92" stroke="#546e7a" stroke-width="7" stroke-linecap="round"/>',
 plane:'<path d="M8 58 L92 20 L64 86 L50 66 L28 78 L34 58Z" fill="#26c6da"/><path d="M34 58 L92 20" stroke="#00838f" stroke-width="5"/>',
 ship:'<path d="M14 62 h72 l-10 22 H28Z" fill="#8d6e63"/><rect x="34" y="40" width="34" height="22" rx="4" fill="#fff" stroke="#90a4ae" stroke-width="4"/><rect x="58" y="24" width="12" height="18" fill="#e53935"/><path d="M8 92 q10-8 20 0 t20 0 t20 0 t20 0" fill="none" stroke="#29b6f6" stroke-width="6" stroke-linecap="round"/>',
 bike:'<circle cx="28" cy="70" r="17" fill="none" stroke="#37474f" stroke-width="6"/><circle cx="74" cy="70" r="17" fill="none" stroke="#37474f" stroke-width="6"/><path d="M28 70 L46 42 h20 l8 28 M46 42 L40 70 M62 34 h12" fill="none" stroke="#e53935" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
 music:'<path d="M38 78 V28 l44-10 v46" fill="none" stroke="#8e24aa" stroke-width="8" stroke-linejoin="round"/><ellipse cx="30" cy="80" rx="13" ry="10" fill="#8e24aa" transform="rotate(-18 30 80)"/><ellipse cx="74" cy="66" rx="13" ry="10" fill="#8e24aa" transform="rotate(-18 74 66)"/>',
 star:'<polygon points="50,8 62,38 94,40 69,60 78,92 50,74 22,92 31,60 6,40 38,38" fill="#fdd835" stroke="#f9a825" stroke-width="5" stroke-linejoin="round"/><circle cx="42" cy="50" r="4" fill="#5d4037"/><circle cx="58" cy="50" r="4" fill="#5d4037"/><path d="M42 62 Q50 69 58 62" fill="none" stroke="#5d4037" stroke-width="4" stroke-linecap="round"/>'
};
function iconSvg(name){return '<svg viewBox="0 0 100 100" aria-hidden="true">'+(ICONS[name]||ICONS.star)+'</svg>';}

if(typeof document!=='undefined'){
 const stage=document.getElementById('stage'),view2d=document.getElementById('view2d'),
 openView=document.getElementById('openView'),closedView=document.getElementById('closedView'),
 scene3d=document.getElementById('scene3d'),grid=document.getElementById('buttonGrid'),
 title=document.getElementById('songTitle'),state=document.getElementById('playState'),
 bar=document.getElementById('progressBar'),toggle=document.getElementById('toggleFold'),
 hint=document.getElementById('hint');
 document.getElementById('coverBus').innerHTML=iconSvg('bus');
 let current=-1,audioCtx=null,nodes=[],timers=[],startedAt=0,durationMs=0,raf=0;
 /* 열림/닫힘 두 상태만 있다. 중간 상태에 멈추지 않는다. */
 let fold='open',phase='idle';
 const buttons=SONGS.map((song,i)=>{
   const b=document.createElement('button');b.type='button';b.className='toy-btn';
   b.style.setProperty('--c',song.color);b.setAttribute('aria-label',song.label+' 버튼, '+song.title);
   b.innerHTML=iconSvg(song.icon)+'<small>'+song.label+'</small>';
   b.addEventListener('click',()=>press(i));grid.appendChild(b);return b;
 });
 function emitState(){window.dispatchEvent(new CustomEvent('toy:state',{detail:{current,fold,phase}}));}
 function applyFoldView(){
   openView.hidden=fold!=='open';
   closedView.hidden=fold!=='closed';
   stage.dataset.fold=fold;
   toggle.textContent=fold==='open'?'닫기':'열기';
   hint.textContent=fold==='open'?'아래로 쓸어내리면 닫혀요':'위로 쓸어올리면 열려요';
 }
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

 async function requestFold(target){
   if(phase!=='idle'||fold===target)return;
   phase='animating';toggle.disabled=true;emitState();
   if(target==='closed'&&current>=0){stopSound();finish();title.textContent='버튼을 눌러 동요를 들어요';}
   try{
     if(window.ToyScene&&window.ToyScene.ready){
       /* 전환 중에는 3D, 다 끝나면 2D 풀스크린으로 크로스페이드 */
       scene3d.hidden=false;
       requestAnimationFrame(()=>scene3d.classList.add('show'));
       await window.ToyScene.animateFold(target);
       fold=target;applyFoldView();
       scene3d.classList.remove('show');scene3d.classList.add('hide');
       await wait(reduced?60:300);
       scene3d.hidden=true;scene3d.classList.remove('hide');
     }else{
       /* WebGL/CDN 실패 폴백: 2D 자체를 CSS 애니메이션으로 접었다 편다 */
       const dir=target==='closed'?-1:1,half=reduced?90:340;
       await view2d.animate([
         {transform:'perspective(1100px) rotateX(0deg) scale(1)',opacity:1},
         {transform:'perspective(1100px) rotateX('+(dir*74)+'deg) scale(.9)',opacity:.35}
       ],{duration:half,easing:'ease-in',fill:'forwards'}).finished.catch(()=>{});
       fold=target;applyFoldView();
       await view2d.animate([
         {transform:'perspective(1100px) rotateX('+(-dir*74)+'deg) scale(.9)',opacity:.35},
         {transform:'perspective(1100px) rotateX(0deg) scale(1)',opacity:1}
       ],{duration:half,easing:'ease-out',fill:'forwards'}).finished.catch(()=>{});
       view2d.getAnimations().forEach(a=>a.cancel());
     }
   }finally{
     fold=target;applyFoldView();
     phase='idle';toggle.disabled=false;emitState();
   }
 }
 toggle.addEventListener('click',()=>requestFold(fold==='open'?'closed':'open'));

 /* 손 제스처: 아래로 쓸어내리면 닫히고, 위로 쓸어올리면 열린다.
    버튼 위에서 시작해 쓸어도 버튼이 눌리지 않게 클릭을 막는다. */
 let swipe=null,suppressClick=false;
 stage.addEventListener('pointerdown',e=>{
   swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
 });
 stage.addEventListener('pointermove',e=>{
   if(!swipe||e.pointerId!==swipe.id)return;
   const action=swipeAction(e.clientX-swipe.x,e.clientY-swipe.y);
   if(!action)return;
   swipe=null;suppressClick=true;
   setTimeout(()=>suppressClick=false,350);
   if(action==='close'&&fold==='open')requestFold('closed');
   if(action==='open'&&fold==='closed')requestFold('open');
 });
 const endSwipe=()=>{swipe=null;};
 stage.addEventListener('pointerup',endSwipe);
 stage.addEventListener('pointercancel',endSwipe);
 stage.addEventListener('click',e=>{
   if(suppressClick){e.preventDefault();e.stopPropagation();}
 },true);

 function stopSound(){
   nodes.forEach(n=>{try{n.stop();}catch(e){} try{n.disconnect();}catch(e){}});
   nodes=[];timers.forEach(clearTimeout);timers=[];cancelAnimationFrame(raf);bar.style.width='0%';
 }
 function finish(){current=-1;buttons.forEach(b=>b.classList.remove('playing'));state.textContent='대기 중';bar.style.width='0%';emitState();}
 function play(i){
   stopSound();current=i;const song=SONGS[i];
   buttons.forEach((b,j)=>b.classList.toggle('playing',j===i));
   title.textContent='♪ '+song.title;state.textContent='재생 중 · 다시 누르면 멈춰요';emitState();
   const beat=0.42;durationMs=songDuration(song,beat)*1000;startedAt=performance.now();
   (function tick(){const k=Math.min(1,(performance.now()-startedAt)/durationMs);bar.style.width=(k*100)+'%';if(k<1&&current===i)raf=requestAnimationFrame(tick);})();
   timers.push(setTimeout(()=>{if(current===i)finish();},durationMs+80));
   try{
     const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw new Error('no audio');
     audioCtx=audioCtx||new AC();if(audioCtx.state==='suspended')audioCtx.resume();
     let t=audioCtx.currentTime+0.05;
     const master=audioCtx.createGain();master.gain.value=0.5;master.connect(audioCtx.destination);nodes.push(master);
     song.notes.forEach(([midi,beats])=>{
       const dur=beats*beat,osc=audioCtx.createOscillator(),g=audioCtx.createGain();
       osc.type='triangle';osc.frequency.value=440*Math.pow(2,(midi-69)/12);
       g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.55,t+0.03);
       g.gain.exponentialRampToValueAtTime(0.0001,t+Math.max(0.08,dur-0.04));
       osc.connect(g);g.connect(master);osc.start(t);osc.stop(t+dur);nodes.push(osc);t+=dur;
     });
   }catch(e){state.textContent='소리를 켤 수 없어요 · 곡 이름만 보여요';}
 }
 function press(i){
   if(fold!=='open'||phase!=='idle')return;
   buttons[i].classList.add('pressed');setTimeout(()=>buttons[i].classList.remove('pressed'),140);
   if(navigator.vibrate)try{navigator.vibrate(25);}catch(e){}
   const next=nextPlayback(current,i);
   if(next===-1){stopSound();finish();title.textContent='버튼을 눌러 동요를 들어요';}
   else play(next);
 }
 /* Three.js 씬(scene.js)이 쓰는 API. 씬이 없으면 위 CSS 폴백이 동작한다. */
 window.ToyPhone={
   SONGS,ICONS,iconSvg,press,requestFold,
   getState(){return{current,fold,phase,
     title:current>=0?SONGS[current].title:null,
     progress:current>=0&&durationMs?Math.min(1,(performance.now()-startedAt)/durationMs):0};}
 };
 applyFoldView();emitState();
}
if(typeof module!=='undefined'&&module.exports){module.exports={SONGS,swipeAction,nextPlayback,songDuration,ICONS};}
