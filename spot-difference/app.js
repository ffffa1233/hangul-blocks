const $=id=>document.getElementById(id);
let mode='kids',stage=1,found=new Set(),lives=3,score=0,timeLeft=0,timer=null,loaded=new Set(),over=false,boardKey='';
let save={};try{save=JSON.parse(localStorage.getItem('spot-difference')||'{}')}catch(e){save={}}
function persist(){try{localStorage.setItem('spot-difference',JSON.stringify(save))}catch(e){}}
function loadPaintings(n){const file=n<=7?1:n<=14?2:3;if(loaded.has(file))return Promise.resolve();loaded.add(file);return new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=`paintings${file}.js?v=spotpaint20261220`;sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})}
function renderHome(){$('home').hidden=false;$('game').hidden=true;clearInterval(timer);boardKey='';
$('record').textContent=`유아 ${Object.keys(save.kids||{}).length}/20 · 어른 ${Object.keys(save.adult||{}).length}/20 완료`;
$('stageGrid').innerHTML=SpotLogic.STAGES.map((s,i)=>`<button class="stageBtn ${(save[mode]||{})[i+1]?'done':''}" data-stage="${i+1}"><b>스테이지 ${i+1}</b><br>${s.title}<br><small>${s.artist}</small></button>`).join('');
document.querySelectorAll('.stageBtn').forEach(b=>b.onclick=()=>start(+b.dataset.stage));}
async function start(n){stage=n;found=new Set();lives=3;score=0;over=false;boardKey='';timeLeft=mode==='kids'?0:120+SpotLogic.diffCount(mode,n)*20;
$('home').hidden=true;$('game').hidden=false;$('msg').textContent='그림을 불러오는 중…';await loadPaintings(n);$('msg').textContent='두 그림에서 다른 곳을 찾아 눌러보세요.';render();startTimer();}
function diffs(){return SpotLogic.STAGES[stage-1].diffs.slice(0,SpotLogic.diffCount(mode,stage))}
function render(){renderHud();renderBoards();}
function renderHud(){const s=SpotLogic.STAGES[stage-1];
$('stageTitle').textContent=`${mode==='kids'?'유아용':'어른용'} 스테이지 ${stage} · ${s.title} (${s.artist})`;
$('found').textContent=`찾음 ${found.size}/${diffs().length}`;$('lives').textContent=mode==='kids'?'':'목숨 '+'❤️'.repeat(Math.max(0,lives));
$('score').textContent=mode==='kids'?'':`점수 ${score}`;$('timer').textContent=mode==='kids'?'천천히 찾아요':`시간 ${Math.floor(timeLeft/60)}:${String(timeLeft%60).padStart(2,'0')}`;
$('nextBtn').hidden=!(found.size===diffs().length&&stage<20);}
function renderBoards(){const s=SpotLogic.STAGES[stage-1],src=(window.PAINTINGS||{})[s.id]||'';
const key=stage+'-'+mode;
const marks=[...found].map(i=>`<span class="mark" style="left:${diffs()[i].x}%;top:${diffs()[i].y}%"></span>`).join('');
if(key!==boardKey){boardKey=key;
$('boardL').innerHTML='<canvas role="img" aria-label="원본 그림"></canvas>';
$('boardR').innerHTML='<canvas role="img" aria-label="다른 그림"></canvas>';
const img=new Image();
img.onload=()=>{if(key!==boardKey)return;
[$('boardL'),$('boardR')].forEach(b=>b.style.aspectRatio=img.naturalWidth+'/'+img.naturalHeight);
SpotPaint.drawPlain($('boardL').querySelector('canvas'),img);
SpotPaint.drawModified($('boardR').querySelector('canvas'),img,diffs(),mode==='kids'?1.45:1);
renderBoards();};
img.src=src;}
[$('boardL'),$('boardR')].forEach(b=>{b.querySelectorAll('.mark').forEach(m=>m.remove());
b.insertAdjacentHTML('beforeend',marks);b.onclick=e=>tap(e,b);});}
function tap(e,board){if(over)return;const r=board.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100;
const idx=SpotLogic.nearest(diffs(),x,y,mode==='kids'?11:7,found);
if(idx>=0){found.add(idx);score+=100;$('msg').textContent=(mode==='kids'?'잘했어요! ':'찾았습니다! ')+diffs()[idx].label;
if(found.size===diffs().length)clearStage();render();}
else if(mode==='kids'){$('msg').textContent='괜찮아요, 다른 곳을 천천히 봐요.'}
else{lives--;timeLeft=Math.max(0,timeLeft-10);$('msg').textContent='틀렸어요. 목숨 -1, 시간 -10초';if(lives<=0)gameOver('목숨이 다 떨어졌어요. 다시 해보세요.');render();}}
function clearStage(){over=true;clearInterval(timer);save[mode]=save[mode]||{};save[mode][stage]=true;persist();
$('msg').textContent=stage===20?'20스테이지 모두 완료! 대단해요 🏆':`스테이지 ${stage} 완료!`;}
function gameOver(t){over=true;clearInterval(timer);$('msg').textContent=t;}
function startTimer(){clearInterval(timer);if(mode==='kids')return;timer=setInterval(()=>{if(over)return;timeLeft--;if(timeLeft<=0){timeLeft=0;gameOver('시간이 끝났어요. 다시 해보세요.')}renderHud()},1000)}
$('kidsBtn').onclick=()=>{mode='kids';renderHome();start(1)};
$('adultBtn').onclick=()=>{mode='adult';renderHome();start(1)};
$('homeBtn').onclick=renderHome;
$('restartBtn').onclick=()=>start(stage);
$('nextBtn').onclick=()=>start(stage+1);
$('hintBtn').onclick=()=>{const rest=diffs().map((d,i)=>i).filter(i=>!found.has(i));if(!rest.length)return;const d=diffs()[rest[0]];
[$('boardL'),$('boardR')].forEach(b=>{const m=document.createElement('span');m.className='hintMark';m.style.left=d.x+'%';m.style.top=d.y+'%';b.appendChild(m);setTimeout(()=>m.remove(),1900)});
if(mode==='adult')score=Math.max(0,score-30);$('msg').textContent=`힌트: ${d.label} 쪽을 보세요.`;};
renderHome();
