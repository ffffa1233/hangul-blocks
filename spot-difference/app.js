const $=id=>document.getElementById(id);
let mode='kids',stage=1,found=new Set(),lives=3,score=0,timeLeft=0,timer=null,loaded=new Set(),over=false;
let save={};try{save=JSON.parse(localStorage.getItem('spot-difference')||'{}')}catch(e){save={}}
function persist(){try{localStorage.setItem('spot-difference',JSON.stringify(save))}catch(e){}}
function shape(d,size){const s=size;const paths={star:'M12 1l3 7 7 .6-5.3 4.6 1.7 7L12 16.5 5.6 20.2l1.7-7L2 8.6 9 8z',heart:'M12 21C5 15 2 11 2 7.5A5 5 0 0 1 12 5a5 5 0 0 1 10 2.5C22 11 19 15 12 21z',flower:'M12 2a4 4 0 0 1 4 4 4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1-4 4 4 4 0 0 1-4-4 4 4 0 0 1-4-4 4 4 0 0 1 4-4 4 4 0 0 1 4-4z',moon:'M20 15A9 9 0 1 1 9 3a7 7 0 1 0 11 12z',bird:'M3 14c5-7 12-9 18-8-3 2-4 4-4 6 2 0 3 1 4 2-6 3-13 3-18 0z',butterfly:'M12 11C8 4 2 4 3 9c.7 3.5 5 4 8 3-3 1-7 3-5 6 1.6 2.4 5 0 6-3 1 3 4.4 5.4 6 3 2-3-2-5-5-6 3 1 7.3.5 8-3 1-5-5-5-9 2z',dot:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'};
return `<svg class="diff" viewBox="0 0 24 24" width="${s}" height="${s}" style="left:${d.x}%;top:${d.y}%"><path d="${paths[d.type]||paths.dot}" fill="${d.color}" stroke="rgba(0,0,0,.35)"/></svg>`}
function loadPaintings(n){const file=n<=7?1:n<=14?2:3;if(loaded.has(file))return Promise.resolve();loaded.add(file);return new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=`paintings${file}.js?v=spot20261220`;sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})}
function renderHome(){$('home').hidden=false;$('game').hidden=true;clearInterval(timer);
$('record').textContent=`유아 ${Object.keys(save.kids||{}).length}/20 · 어른 ${Object.keys(save.adult||{}).length}/20 완료`;
$('stageGrid').innerHTML=SpotLogic.STAGES.map((s,i)=>`<button class="stageBtn ${(save[mode]||{})[i+1]?'done':''}" data-stage="${i+1}"><b>스테이지 ${i+1}</b><br>${s.title}<br><small>${s.artist}</small></button>`).join('');
document.querySelectorAll('.stageBtn').forEach(b=>b.onclick=()=>start(+b.dataset.stage));}
async function start(n){stage=n;found=new Set();lives=3;score=0;over=false;timeLeft=mode==='kids'?0:120+SpotLogic.diffCount(mode,n)*20;
$('home').hidden=true;$('game').hidden=false;$('msg').textContent='그림을 불러오는 중…';await loadPaintings(n);render();startTimer();}
function diffs(){return SpotLogic.STAGES[stage-1].diffs.slice(0,SpotLogic.diffCount(mode,stage))}
function render(){const s=SpotLogic.STAGES[stage-1],src=(window.PAINTINGS||{})[s.id]||'';
$('stageTitle').textContent=`${mode==='kids'?'유아용':'어른용'} 스테이지 ${stage} · ${s.title} (${s.artist})`;
$('found').textContent=`찾음 ${found.size}/${diffs().length}`;$('lives').textContent=mode==='kids'?'':'목숨 '+'❤️'.repeat(Math.max(0,lives));
$('score').textContent=mode==='kids'?'':`점수 ${score}`;$('timer').textContent=mode==='kids'?'천천히 찾아요':`시간 ${Math.floor(timeLeft/60)}:${String(timeLeft%60).padStart(2,'0')}`;
$('nextBtn').hidden=!(found.size===diffs().length&&stage<20);
const marks=[...found].map(i=>`<span class="mark" style="left:${diffs()[i].x}%;top:${diffs()[i].y}%"></span>`).join('');
$('boardL').innerHTML=`<img alt="${s.title} 원본" src="${src}">${marks}`;
$('boardR').innerHTML=`<img alt="${s.title} 다른 그림" src="${src}">${diffs().map(d=>shape(d,mode==='kids'?44:30)).join('')}${marks}`;
[$('boardL'),$('boardR')].forEach(b=>b.onclick=e=>tap(e,b));}
function tap(e,board){if(over)return;const r=board.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100;
const idx=SpotLogic.nearest(diffs(),x,y,mode==='kids'?11:7,found);
if(idx>=0){found.add(idx);score+=100;$('msg').textContent=mode==='kids'?'잘했어요! 찾았어요 🎉':'찾았습니다!';
if(found.size===diffs().length)clearStage();render();}
else if(mode==='kids'){$('msg').textContent='괜찮아요, 다른 곳을 천천히 봐요.'}
else{lives--;timeLeft=Math.max(0,timeLeft-10);$('msg').textContent='틀렸어요. 목숨 -1, 시간 -10초';if(lives<=0)gameOver('목숨이 다 떨어졌어요. 다시 해보세요.');render();}}
function clearStage(){over=true;clearInterval(timer);save[mode]=save[mode]||{};save[mode][stage]=true;persist();
$('msg').textContent=stage===20?'20스테이지 모두 완료! 대단해요 🏆':`스테이지 ${stage} 완료!`;}
function gameOver(t){over=true;clearInterval(timer);$('msg').textContent=t;}
function startTimer(){clearInterval(timer);if(mode==='kids')return;timer=setInterval(()=>{if(over)return;timeLeft--;if(timeLeft<=0){timeLeft=0;gameOver('시간이 끝났어요. 다시 해보세요.')}render()},1000)}
$('kidsBtn').onclick=()=>{mode='kids';renderHome();start(1)};
$('adultBtn').onclick=()=>{mode='adult';renderHome();start(1)};
$('homeBtn').onclick=renderHome;
$('restartBtn').onclick=()=>start(stage);
$('nextBtn').onclick=()=>start(stage+1);
$('hintBtn').onclick=()=>{const rest=diffs().map((d,i)=>i).filter(i=>!found.has(i));if(!rest.length)return;const d=diffs()[rest[0]];
[$('boardL'),$('boardR')].forEach(b=>{const m=document.createElement('span');m.className='hintMark';m.style.left=d.x+'%';m.style.top=d.y+'%';b.appendChild(m);setTimeout(()=>m.remove(),1900)});
if(mode==='adult')score=Math.max(0,score-30);$('msg').textContent=`힌트: ${d.label} 쪽을 보세요.`;};
renderHome();
