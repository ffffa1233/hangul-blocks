const $=id=>document.getElementById(id);
let mode='kids',stage=1,found=new Set(),lives=3,score=0,timeLeft=0,timer=null,loaded=new Set(),over=false,boardKey='',gen=0;
let save={};try{save=JSON.parse(localStorage.getItem('spot-difference')||'{}')}catch(e){save={}}
if(!save||typeof save!=='object'||Array.isArray(save))save={};
for(const m of['kids','adult'])if(!save[m]||typeof save[m]!=='object'||Array.isArray(save[m]))save[m]={};
function persist(){try{localStorage.setItem('spot-difference',JSON.stringify(save))}catch(e){}}
function loadPaintings(n){const file=n<=7?1:n<=14?2:3;if(loaded.has(file))return Promise.resolve();loaded.add(file);return new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=`paintings${file}.js?v=spotkidsdiffaudit20261222`;sc.onload=res;sc.onerror=()=>{loaded.delete(file);sc.remove();rej(new Error('load'))};document.head.appendChild(sc)})}
function renderHome(){gen++;$('home').hidden=false;$('game').hidden=true;clearInterval(timer);boardKey='';
$('record').textContent=`유아 ${Object.keys(save.kids).length}/20 · 어른 ${Object.keys(save.adult).length}/20 완료`;
$('kidsBtn').classList.toggle('selected',mode==='kids');$('adultBtn').classList.toggle('selected',mode==='adult');
$('kidsBtn').setAttribute('aria-pressed',mode==='kids');$('adultBtn').setAttribute('aria-pressed',mode==='adult');
const list=mode==='kids'?SpotKids.STAGES:SpotLogic.STAGES;
$('stageGrid').innerHTML=list.map((s,i)=>mode==='kids'
?`<button class="stageBtn kidsStage ${save[mode][i+1]?'done':''}" data-stage="${i+1}"><span class="thumb">${SpotKids.render(s,false)}</span><b>스테이지 ${i+1}</b> ${s.title}<small class="levelLabel">${'★'.repeat(SpotKids.difficulty(i).stars)}${'☆'.repeat(5-SpotKids.difficulty(i).stars)} ${SpotKids.difficulty(i).label}</small></button>`
:`<button class="stageBtn ${save[mode][i+1]?'done':''}" data-stage="${i+1}"><b>스테이지 ${i+1}</b><br>${s.title}<br><small>${s.artist}</small></button>`).join('');
document.querySelectorAll('.stageBtn').forEach(b=>b.onclick=()=>start(+b.dataset.stage));}
async function start(n){const my=++gen;stage=n;found=new Set();lives=3;score=0;over=false;boardKey='';clearInterval(timer);timeLeft=mode==='kids'?0:120+SpotLogic.diffCount(mode,n)*20;
$('home').hidden=true;$('game').hidden=false;document.querySelectorAll('.hintMark').forEach(m=>m.remove());$('msg').textContent='그림을 불러오는 중…';renderHud();
if(mode!=='kids'){try{await loadPaintings(n)}catch(e){if(my===gen)$('msg').textContent='그림을 불러오지 못했어요. 다시 버튼을 눌러보세요.';return}}
if(my!==gen)return;
$('msg').textContent='두 그림에서 다른 곳을 찾아 눌러보세요.';render();startTimer();}
function diffs(){return mode==='kids'?SpotKids.STAGES[stage-1].diffs.map(d=>SpotKids.diffCenter(SpotKids.STAGES[stage-1],d)):SpotLogic.STAGES[stage-1].diffs.slice(0,SpotLogic.diffCount(mode,stage))}
function render(){renderHud();renderBoards();}
function renderHud(){const s=mode==='kids'?SpotKids.STAGES[stage-1]:SpotLogic.STAGES[stage-1];
$('stageTitle').textContent=mode==='kids'?`유아용 스테이지 ${stage} · ${s.title} · ${'★'.repeat(SpotKids.difficulty(stage-1).stars)} ${SpotKids.difficulty(stage-1).label}`:`어른용 스테이지 ${stage} · ${s.title} (${s.artist})`;
$('found').textContent=`찾음 ${found.size}/${diffs().length}`;$('lives').textContent=mode==='kids'?'':'목숨 '+'❤️'.repeat(Math.max(0,lives));
$('score').textContent=mode==='kids'?'':`점수 ${score}`;$('timer').textContent=mode==='kids'?'천천히 찾아요':`시간 ${Math.floor(timeLeft/60)}:${String(timeLeft%60).padStart(2,'0')}`;
$('nextBtn').hidden=!(found.size===diffs().length&&stage<20);}
function renderBoards(){const key=stage+'-'+mode;
if(mode==='kids'){const s=SpotKids.STAGES[stage-1];
const marks=[...found].map(i=>{const d=diffs()[i];return `<span class="mark" style="left:${d.x}%;top:${d.y}%;width:${Math.min(30,d.rx*2)}%;aspect-ratio:${(d.rx/d.ry*4/3).toFixed(2)}"></span>`}).join('');
if(key!==boardKey){boardKey=key;
$('boardL').innerHTML=SpotKids.render(s,false);$('boardR').innerHTML=SpotKids.render(s,true);
[$('boardL'),$('boardR')].forEach(b=>{b.style.aspectRatio='4/3';b.style.setProperty('--ar',4/3)});}
[$('boardL'),$('boardR')].forEach(b=>{b.querySelectorAll('.mark').forEach(m=>m.remove());
b.insertAdjacentHTML('beforeend',marks);b.onclick=e=>tap(e,b);});return;}
const s=SpotLogic.STAGES[stage-1],src=(window.PAINTINGS||{})[s.id]||'';
const marks=[...found].map(i=>`<span class="mark" style="left:${diffs()[i].x}%;top:${diffs()[i].y}%"></span>`).join('');
if(key!==boardKey){boardKey=key;
$('boardL').innerHTML='<canvas role="img" aria-label="원본 그림"></canvas>';
$('boardR').innerHTML='<canvas role="img" aria-label="다른 그림"></canvas>';
const img=new Image();
img.onload=()=>{if(key!==boardKey)return;
[$('boardL'),$('boardR')].forEach(b=>{b.style.aspectRatio=img.naturalWidth+'/'+img.naturalHeight;b.style.setProperty('--ar',img.naturalWidth/img.naturalHeight)});
SpotPaint.drawPlain($('boardL').querySelector('canvas'),img);
SpotPaint.drawModified($('boardR').querySelector('canvas'),img,diffs(),mode==='kids'?1.25:1);
renderBoards();};
img.onerror=()=>{if(key===boardKey)$('msg').textContent='그림을 표시하지 못했어요. 다시 버튼을 눌러보세요.'};
img.src=src;}
[$('boardL'),$('boardR')].forEach(b=>{b.querySelectorAll('.mark').forEach(m=>m.remove());
b.insertAdjacentHTML('beforeend',marks);b.onclick=e=>tap(e,b);});}
function tap(e,board){if(over)return;const r=board.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100;
const hitIdx=f=>mode==='kids'?SpotKids.nearest(diffs(),x,y,f):SpotLogic.nearest(diffs(),x,y,7,f);
const idx=hitIdx(found);
if(idx>=0){found.add(idx);score+=100;$('msg').textContent=(mode==='kids'?'잘했어요! ':'찾았습니다! ')+diffs()[idx].label;
if(found.size===diffs().length)clearStage();render();return;}
if(hitIdx(new Set())>=0){$('msg').textContent='이미 찾은 곳이에요. 다른 곳을 봐요.';return;}
if(mode==='kids'){$('msg').textContent='괜찮아요, 다른 곳을 천천히 봐요.'}
else{lives--;timeLeft=Math.max(0,timeLeft-10);$('msg').textContent='틀렸어요. 목숨 -1, 시간 -10초';
if(lives<=0)gameOver('목숨이 다 떨어졌어요. 다시 해보세요.');
else if(timeLeft<=0)gameOver('시간이 끝났어요. 다시 해보세요.');
render();}}
function clearStage(){over=true;clearInterval(timer);save[mode][stage]=true;persist();
$('msg').textContent=stage===20?'20스테이지 모두 완료! 대단해요 🏆':`스테이지 ${stage} 완료!`;}
function gameOver(t){over=true;clearInterval(timer);document.querySelectorAll('.hintMark').forEach(m=>m.remove());$('msg').textContent=t;}
function startTimer(){clearInterval(timer);if(mode==='kids')return;timer=setInterval(()=>{if(over)return;timeLeft--;if(timeLeft<=0){timeLeft=0;gameOver('시간이 끝났어요. 다시 해보세요.')}renderHud()},1000)}
$('kidsBtn').onclick=()=>{mode='kids';renderHome();};
$('adultBtn').onclick=()=>{mode='adult';renderHome();};
$('homeBtn').onclick=renderHome;
$('restartBtn').onclick=()=>start(stage);
$('nextBtn').onclick=()=>start(stage+1);
$('hintBtn').onclick=()=>{if(over)return;const rest=diffs().map((d,i)=>i).filter(i=>!found.has(i));if(!rest.length)return;const d=diffs()[rest[0]];
document.querySelectorAll('.hintMark').forEach(m=>m.remove());
[$('boardL'),$('boardR')].forEach(b=>{const m=document.createElement('span');m.className='hintMark';m.style.left=d.x+'%';m.style.top=d.y+'%';if(d.rx){m.style.width=Math.min(32,Math.max(14,d.rx*2.2))+'%';m.style.aspectRatio=(d.rx/d.ry*4/3).toFixed(2)}b.appendChild(m);setTimeout(()=>m.remove(),1900)});
if(mode==='adult')score=Math.max(0,score-30);$('msg').textContent=`힌트: ${d.label} 쪽을 보세요.`;renderHud();};
renderHome();
