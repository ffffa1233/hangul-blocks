'use strict';
/* 계산 함수 (테스트 대상) */
function photoRate(light,co2,temp){ // 0..100 상대 속도
  const l=light/(light+25), c=co2/(co2+20);
  const t=Math.exp(-Math.pow(temp-25,2)/(2*12*12));
  return Math.round(100*Math.min(l,c)*t*1.55)>100?100:Math.round(100*Math.min(l,c)*t*1.55);
}
function ecoSim(prey0,pred0,steps){
  let x=prey0,y=pred0;const out=[[x,y]];
  for(let i=0;i<steps;i++){
    const dx=0.08*x-0.004*x*y, dy=0.002*x*y-0.09*y;
    x=Math.max(0,x+dx);y=Math.max(0,y+dy);out.push([x,y]);
  }return out;
}
function punnett(p1,p2){ // 'AA','Aa','aa'
  const g1=p1.split(''),g2=p2.split(''),res={AA:0,Aa:0,aa:0};
  for(const a of g1)for(const b of g2){
    const k=[a,b].sort((m,n)=>(m==='A'?0:1)-(n==='A'?0:1)).join('');
    res[k==='aA'?'Aa':k]++;
  }
  for(const k in res)res[k]=res[k]/4;
  return res;
}
function sampleOffspring(p1,p2,n,rng){
  rng=rng||Math.random;const counts={AA:0,Aa:0,aa:0};
  const pick=p=>p[Math.floor(rng()*2)];
  for(let i=0;i<n;i++){
    const k=[pick(p1),pick(p2)].sort((m,n2)=>(m==='A'?0:1)-(n2==='A'?0:1)).join('');
    counts[k]++;
  }return counts;
}
function microbeRate(temp,humidity){ // 상대 증식 속도 0..100
  const t=Math.exp(-Math.pow(temp-30,2)/(2*14*14));
  const h=Math.max(0,Math.min(1,(humidity-20)/70));
  return Math.round(100*t*h);
}
function transpiration(light,humidity){
  return Math.round(light*(100-humidity)/100);
}
function curveValue(mode,x,xmin,xmax,y,ymin,ymax,xopt){
  const xn=(x-xmin)/(xmax-xmin), yn=(y-ymin)/(ymax-ymin);
  let v;
  if(mode==='optimum')v=100*Math.exp(-Math.pow((x-(xopt==null?(xmin+xmax)/2:xopt))/(0.28*(xmax-xmin)),2))*(0.35+0.65*yn);
  else if(mode==='saturate')v=100*(1-Math.exp(-3*xn))*(0.35+0.65*yn);
  else if(mode==='linear')v=xn*75+(1-yn)*45;
  else if(mode==='inverse')v=100*(1-xn)*(0.4+0.6*yn);
  else if(mode==='threshold')v=100*Math.abs(xn-0.55)*1.7*(0.5+0.5*yn);
  else v=50;
  return Math.max(0,Math.min(100,Math.round(v)));
}
const BIO3D_IDS=['cell','division','plant','flower','blood','bone','eye','dna'];
if(typeof module!=='undefined'){module.exports={photoRate,ecoSim,punnett,sampleOffspring,microbeRate,transpiration,curveValue,BIO3D_IDS};}

if(typeof document!=='undefined'){
const $=s=>document.querySelector(s);
let done={};try{done=JSON.parse(localStorage.getItem('biology-done')||'{}')}catch(e){done={}}
let theme=localStorage.getItem('biology-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
document.documentElement.dataset.theme=theme;
$('#themeBtn').onclick=()=>{theme=theme==='dark'?'light':'dark';document.documentElement.dataset.theme=theme;localStorage.setItem('biology-theme',theme);};
let timers=[];let activeCleanup=null;let labToken=0;
function stopActive(){if(activeCleanup){try{activeCleanup()}catch(e){}activeCleanup=null;}}
function clearTimers(){timers.forEach(t=>{clearInterval(t);clearTimeout(t)});timers=[];}
function every(ms,fn){const t=setInterval(fn,ms);timers.push(t);return t;}
function later(ms,fn){const t=setTimeout(fn,ms);timers.push(t);return t;}

function renderList(){
  labToken++;stopActive();clearTimers();
  $('#listView').hidden=false;$('#labView').hidden=true;$('#homeBtn').hidden=true;
  $('#pageTitle').textContent='생물 실습실';$('#pageSub').textContent='초등 고학년~중등 · 직접 조작하는 실습 50개';
  const cats=['전체',...new Set(LABS.map(l=>l.cat))];
  $('#labGrid').innerHTML=`<div class="toolbar">
    <input id="search" type="search" placeholder="실습 검색 (예: 세포, 유전, 심장)" aria-label="실습 검색">
    <div class="row" id="catRow">${cats.map((c,i)=>`<button data-cat="${c}" class="${i===0?'sel':''}">${c}</button>`).join('')}</div>
    <p class="note" id="countNote"></p></div><div id="cards"></div>`;
  let cat='전체';
  function draw(){
    const q=$('#search').value.trim();
    const order=['세포와 생명','식물','동물','인체','생태와 환경','유전과 진화','미생물'];
    const list=[...LABS].sort((x,y)=>order.indexOf(x.cat)-order.indexOf(y.cat)).filter(l=>(cat==='전체'||l.cat===cat)&&(!q||(l.title+l.sub+l.cat).includes(q)));
    $('#countNote').textContent=`실습 ${list.length}개 · 퀴즈 완료 ${Object.keys(done).length}개`;
    let html='',lastCat='';
    list.forEach(l=>{
      if(cat==='전체'&&l.cat!==lastCat){html+=`<h2 class="catTitle">${l.cat}</h2>`;lastCat=l.cat;}
      html+=`<button class="lab" data-id="${l.id}"><div class="no">${l.cat}</div><h2>${l.title}</h2><p>${l.sub}</p>${done[l.id]?'<div class="done">퀴즈 완료</div>':''}</button>`;
    });
    $('#cards').innerHTML=html||'<p class="note">찾는 실습이 없어요. 다른 말로 검색해 보세요.</p>';
    document.querySelectorAll('#cards .lab').forEach(b=>b.onclick=()=>openLab(b.dataset.id));
  }
  $('#search').oninput=draw;
  document.querySelectorAll('#catRow button').forEach(b=>b.onclick=()=>{
    cat=b.dataset.cat;
    document.querySelectorAll('#catRow button').forEach(x=>x.classList.toggle('sel',x===b));
    draw();
  });
  draw();
}
$('#homeBtn').onclick=renderList;

function slider(id,label,min,max,val,unit){
  return `<div class="ctrl"><label>${label}<output id="${id}Out">${val}${unit}</output></label>
  <input type="range" id="${id}" min="${min}" max="${max}" value="${val}"></div>`;
}
function bindSlider(id,unit,fn){
  const el=document.getElementById(id);
  el.oninput=()=>{document.getElementById(id+'Out').textContent=el.value+unit;fn(+el.value);};
  return ()=>+el.value;
}
function graph(canvas,series,labels,colors,ymax){
  const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
  ctx.clearRect(0,0,W,H);
  const dark=document.documentElement.dataset.theme==='dark';
  ctx.strokeStyle=dark?'#5a6650':'#b9b294';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(44,10);ctx.lineTo(44,H-34);ctx.lineTo(W-10,H-34);ctx.stroke();
  ctx.fillStyle=dark?'#cdd6bf':'#44503c';ctx.font='13px sans-serif';
  ctx.fillText(String(ymax),8,20);ctx.fillText('0',26,H-30);
  series.forEach((s,si)=>{
    ctx.strokeStyle=colors[si];ctx.lineWidth=3;ctx.beginPath();
    s.forEach((v,i)=>{
      const x=44+(W-60)*i/(s.length-1),y=(H-34)-(H-52)*Math.min(v,ymax)/ymax;
      i?ctx.lineTo(x,y):ctx.moveTo(x,y);
    });ctx.stroke();
    ctx.fillStyle=colors[si];ctx.fillText(labels[si],52+si*150,H-12);
  });
}

const RENDER={};
RENDER.cell=function(stage,ctrl,read){
  let kind='plant',mag=100;
  const parts={
    plant:[['세포벽','식물 세포를 단단하게 지켜 주는 바깥 벽'],['세포막','물질이 드나드는 것을 조절하는 얇은 막'],['핵','유전 정보를 담고 세포 일을 지휘'],['엽록체','빛으로 양분을 만드는 곳(광합성)'],['액포','물과 양분을 저장하는 큰 주머니'],['세포질','세포 안을 채우고 있는 물질']],
    animal:[['세포막','물질이 드나드는 것을 조절하는 얇은 막'],['핵','유전 정보를 담고 세포 일을 지휘'],['미토콘드리아','에너지를 만드는 곳'],['세포질','세포 안을 채우고 있는 물질']]
  };
  function draw(){
    const s=mag/100;
    const inner=kind==='plant'
      ?`<rect x="60" y="40" width="480" height="320" rx="46" fill="#cfe3b8" stroke="#3d7a3a" stroke-width="10" class="part" data-p="0"/>
        <rect x="82" y="62" width="436" height="276" rx="36" fill="#f2f7e4" stroke="#7aa95c" stroke-width="4" class="part" data-p="1"/>
        <ellipse cx="430" cy="290" rx="86" ry="52" fill="#bcd9ea" stroke="#5b8db0" stroke-width="3" class="part" data-p="4"/>
        <circle cx="220" cy="180" r="58" fill="#e8c9a0" stroke="#b5651d" stroke-width="4" class="part" data-p="2"/>
        <circle cx="220" cy="180" r="22" fill="#b5651d"/>
        ${[[350,120],[150,300],[470,150],[320,300]].map(p=>`<ellipse cx="${p[0]}" cy="${p[1]}" rx="42" ry="22" fill="#5da24e" stroke="#2f6b2a" stroke-width="3" class="part" data-p="3" transform="rotate(-20 ${p[0]} ${p[1]})"/>`).join('')}`
      :`<path d="M300 45 C430 45 530 120 530 205 C530 300 420 360 295 360 C175 360 70 300 70 205 C70 115 180 45 300 45Z" fill="#f6e3d3" stroke="#c07a4a" stroke-width="6" class="part" data-p="0"/>
        <circle cx="270" cy="195" r="62" fill="#e8c9a0" stroke="#b5651d" stroke-width="4" class="part" data-p="1"/>
        <circle cx="270" cy="195" r="24" fill="#b5651d"/>
        ${[[150,120],[430,120],[420,290],[160,300]].map(p=>`<ellipse cx="${p[0]}" cy="${p[1]}" rx="40" ry="18" fill="#d98c5f" stroke="#a85a2e" stroke-width="3" class="part" data-p="2" transform="rotate(25 ${p[0]} ${p[1]})"/>`).join('')}`;
    stage.innerHTML=`<svg viewBox="0 0 600 400" role="img" aria-label="세포 모형"><g transform="translate(300 200) scale(${s}) translate(-300 -200)">${inner}</g></svg>`;
    stage.querySelectorAll('.part').forEach(el=>el.onclick=()=>{
      const p=parts[kind][+el.dataset.p];
      read.innerHTML=`<b>${p[0]}</b> — ${p[1]}`;
    });
  }
  ctrl.innerHTML=`<div class="row"><button id="cPlant" class="sel">식물 세포</button><button id="cAnimal">동물 세포</button></div>`
    +slider('mag','현미경 배율',60,160,100,'%')
    +'<p>그림의 각 부분을 눌러 보세요.</p>';
  $('#cPlant').onclick=()=>{kind='plant';$('#cPlant').classList.add('sel');$('#cAnimal').classList.remove('sel');draw();read.textContent='식물 세포예요. 세포벽과 엽록체가 있어요.';};
  $('#cAnimal').onclick=()=>{kind='animal';$('#cAnimal').classList.add('sel');$('#cPlant').classList.remove('sel');draw();read.textContent='동물 세포예요. 세포벽과 엽록체가 없어요.';};
  bindSlider('mag','%',v=>{mag=v;draw();});
  draw();read.textContent='식물 세포예요. 각 부분을 눌러 보세요.';
};

RENDER.photo=function(stage,ctrl,read){
  stage.innerHTML='<canvas id="phCanvas" width="640" height="360"></canvas><canvas id="phGraph" width="640" height="220" style="margin-top:10px"></canvas>';
  ctrl.innerHTML=slider('light','빛의 세기',0,100,60,'')+slider('co2','이산화탄소',0,100,60,'')+slider('temp','온도',0,45,25,'℃');
  let bubbles=[];
  function update(){
    const L=+$('#light').value,C=+$('#co2').value,T=+$('#temp').value;
    const rate=photoRate(L,C,T);
    read.innerHTML=`산소 발생 속도 <b>${rate}</b> (상대값) · 빛 ${L}, 이산화탄소 ${C}, 온도 ${T}℃`;
    const curve=[];for(let l=0;l<=100;l+=5)curve.push(photoRate(l,C,T));
    graph($('#phGraph'),[curve],['빛을 세게 할 때 속도'],['#3d7a3a'],100);
    return rate;
  }
  ['light','co2','temp'].forEach(id=>bindSlider(id,id==='temp'?'℃':'',update));
  const cv=$('#phCanvas'),ctx=cv.getContext('2d');
  function tick(){
    const rate=photoRate(+$('#light').value,+$('#co2').value,+$('#temp').value);
    if(Math.random()<rate/100)bubbles.push({x:250+Math.random()*140,y:300,r:3+Math.random()*6});
    ctx.clearRect(0,0,640,360);
    ctx.fillStyle='#dceef5';ctx.fillRect(0,0,640,360);
    ctx.fillStyle='#f2c94c';ctx.beginPath();ctx.arc(70,60,34,0,7);ctx.fill();
    ctx.strokeStyle='#8a6d3b';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(320,340);ctx.lineTo(320,210);ctx.stroke();
    ctx.fillStyle='#4e9a45';
    [[320,190,90,42,-0.5],[250,235,80,38,0.5],[395,235,80,38,-0.4]].forEach(l=>{
      ctx.save();ctx.translate(l[0],l[1]);ctx.rotate(l[4]);
      ctx.beginPath();ctx.ellipse(0,0,l[2],l[3],0,0,7);ctx.fill();ctx.restore();
    });
    ctx.fillStyle='rgba(255,255,255,.85)';ctx.strokeStyle='#7fb3c8';
    bubbles=bubbles.filter(b=>b.y>20);
    bubbles.forEach(b=>{b.y-=1.6;b.x+=Math.sin(b.y/18)*0.7;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.fill();ctx.stroke();});
    ctx.fillStyle='#33402c';ctx.font='16px sans-serif';ctx.fillText('잎에서 산소 방울이 나와요',215,345);
  }
  every(50,tick);update();
};

RENDER.digest=function(stage,ctrl,read){
  const steps=[
    ['입','씹고 침과 섞어요. 녹말이 조금 쪼개져요.',[30,0,0]],
    ['식도','음식을 위로 밀어 보내요. 아직 쪼개지 않아요.',[30,0,0]],
    ['위','위액으로 단백질을 쪼개기 시작해요.',[35,40,0]],
    ['작은창자','대부분의 영양소가 쪼개지고 융털로 흡수돼요.',[100,100,100]],
    ['큰창자','물을 흡수하고 남은 찌꺼기를 모아 대변이 돼요.',[100,100,100]],
    ['항문','대변을 몸 밖으로 내보내요.',[100,100,100]]
  ];
  let i=0;
  function draw(){
    const names=steps.map((s,j)=>`<g class="part" data-j="${j}"><rect x="${30+j*96}" y="120" width="86" height="64" rx="10" fill="${j===i?'#3d7a3a':'#e7efdc'}" stroke="#3d7a3a" stroke-width="2"/><text x="${73+j*96}" y="158" text-anchor="middle" font-size="17" font-weight="700" fill="${j===i?'#fff':'#24301f'}">${s[0]}</text>${j<5?`<text x="${118+j*96}" y="158" font-size="20" fill="#5d6a55">›</text>`:''}</g>`).join('');
    const bars=['녹말','단백질','지방'].map((n,j)=>`
      <text x="60" y="${248+j*42}" font-size="16">${n} 분해</text>
      <rect x="170" y="${232+j*42}" width="360" height="20" rx="6" fill="#ddd6bd"/>
      <rect x="170" y="${232+j*42}" width="${3.6*steps[i][2][j]}" height="20" rx="6" fill="#b5651d"/>
      <text x="542" y="${248+j*42}" font-size="16" font-weight="700">${steps[i][2][j]}%</text>`).join('');
    stage.innerHTML=`<svg viewBox="0 0 640 400">${names}${bars}
      <text x="320" y="80" text-anchor="middle" font-size="22" font-weight="800">${i+1}단계 · ${steps[i][0]}</text></svg>`;
    stage.querySelectorAll('.part').forEach(el=>el.onclick=()=>{i=+el.dataset.j;draw();});
    read.innerHTML=`<b>${steps[i][0]}</b> — ${steps[i][1]}`;
  }
  ctrl.innerHTML='<div class="row"><button id="dPrev">이전 단계</button><button id="dNext" class="primary">다음 단계</button></div><p>기관 상자를 직접 눌러도 돼요. 호흡은 폐에서 산소를 받아들이고 이산화탄소를 내보내는 일이에요.</p>';
  $('#dPrev').onclick=()=>{i=Math.max(0,i-1);draw();};
  $('#dNext').onclick=()=>{i=Math.min(steps.length-1,i+1);draw();};
  draw();
};

RENDER.blood=function(stage,ctrl,read){
  let bpm=72,phase=0,taps=[];
  stage.innerHTML=`<svg viewBox="0 0 640 400">
    <ellipse cx="180" cy="150" rx="90" ry="115" fill="#e8a0a0" stroke="#b04a4a" stroke-width="3"/>
    <ellipse cx="460" cy="150" rx="90" ry="115" fill="#e8a0a0" stroke="#b04a4a" stroke-width="3"/>
    <text x="180" y="155" text-anchor="middle" font-size="18" font-weight="700">폐</text>
    <text x="460" y="155" text-anchor="middle" font-size="18" font-weight="700">온몸</text>
    <g id="heartG"><path d="M320 300 C250 235 255 165 305 165 C320 165 320 180 320 180 C320 180 320 165 335 165 C385 165 390 235 320 300Z" fill="#c0392b" stroke="#7b241c" stroke-width="3"/>
    <text x="320" y="225" text-anchor="middle" font-size="18" font-weight="800" fill="#fff">심장</text></g>
    <path id="pathA" d="M300 180 C260 110 235 110 200 130" fill="none" stroke="#7b6fb0" stroke-width="5"/>
    <path id="pathB" d="M215 215 C250 260 280 265 305 250" fill="none" stroke="#c0392b" stroke-width="5"/>
    <path id="pathC" d="M345 195 C390 130 420 120 450 135" fill="none" stroke="#c0392b" stroke-width="5"/>
    <path id="pathD" d="M445 220 C405 270 375 270 340 252" fill="none" stroke="#7b6fb0" stroke-width="5"/>
    <circle id="dot" r="11" fill="#f2c94c" stroke="#8a6d3b" stroke-width="3"/>
    <text x="320" y="380" text-anchor="middle" font-size="16">노란 점이 혈액이에요: 심장 → 폐 → 심장 → 온몸 → 심장</text></svg>`;
  ctrl.innerHTML=slider('bpm','심박수',40,160,72,'회/분')
    +'<div class="row"><button id="tapBtn" class="primary">박자에 맞춰 누르기(맥박 재기)</button></div><p id="tapOut">심장이 뛸 때마다 눌러 보세요. 5번 누르면 분당 횟수를 계산해요.</p>';
  bindSlider('bpm','회/분',v=>{bpm=v;read.innerHTML=`심박수 <b>${bpm}회/분</b> · 한 번 뛸 때마다 혈액이 한 바퀴 길을 따라 움직여요.`;});
  read.innerHTML='심박수 <b>72회/분</b> · 슬라이더로 운동할 때처럼 빠르게 해 보세요.';
  $('#tapBtn').onclick=()=>{
    const now=performance.now();taps.push(now);if(taps.length>6)taps.shift();
    if(taps.length>=3){
      const avg=(taps[taps.length-1]-taps[0])/(taps.length-1);
      $('#tapOut').innerHTML=`누른 박자 기준 약 <b>${Math.round(60000/avg)}회/분</b>이에요.`;
    }else $('#tapOut').textContent=`${taps.length}번 눌렀어요. 계속 눌러 보세요.`;
  };
  const paths=['pathA','pathB','pathC','pathD'].map(id=>document.getElementById(id));
  const dot=document.getElementById('dot'),heart=document.getElementById('heartG');
  let last=performance.now();
  function tick(now){
    const dt=(now-last)/1000;last=now;
    phase=(phase+dt*bpm/60)%4;
    const seg=Math.floor(phase),p=paths[seg],len=p.getTotalLength(),pt=p.getPointAtLength(len*(phase-seg));
    dot.setAttribute('cx',pt.x);dot.setAttribute('cy',pt.y);
    const beat=1+0.07*Math.max(0,Math.sin((phase%1)*Math.PI*2));
    heart.setAttribute('transform',`translate(320 225) scale(${beat}) translate(-320 -225)`);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
};

RENDER.plant=function(stage,ctrl,read){
  const parts=[['꽃','씨를 만들어 번식해요. 벌·나비가 꽃가루를 옮겨요.'],
    ['잎','빛으로 양분을 만들고(광합성), 기공으로 수증기를 내보내요(증산).'],
    ['줄기','물과 양분이 지나는 길이고 식물을 받쳐 줘요.'],
    ['뿌리','흙 속 물과 무기 양분을 빨아들이고 식물을 고정해요.']];
  stage.innerHTML=`<svg viewBox="0 0 640 420">
    <path d="M320 400 L320 150" stroke="#3d7a3a" stroke-width="10"/>
    <g class="part" data-p="0">${[0,72,144,216,288].map(a=>`<ellipse cx="${320+52*Math.cos(a*Math.PI/180)}" cy="${105+52*Math.sin(a*Math.PI/180)}" rx="38" ry="24" fill="#e88bb0" stroke="#b04a72" stroke-width="3" transform="rotate(${a} ${320+52*Math.cos(a*Math.PI/180)} ${105+52*Math.sin(a*Math.PI/180)})"/>`).join('')}<circle cx="320" cy="105" r="26" fill="#f2c94c" stroke="#b5651d" stroke-width="3"/></g>
    <path class="part" data-p="1" d="M320 250 C230 200 160 215 120 270 C190 300 285 295 320 250Z" fill="#5da24e" stroke="#2f6b2a" stroke-width="3"/>
    <path class="part" data-p="1" d="M320 210 C400 160 475 175 515 230 C450 262 355 255 320 210Z" fill="#6cb45e" stroke="#2f6b2a" stroke-width="3"/>
    <rect class="part" data-p="2" x="306" y="150" width="28" height="210" fill="#4e8a45"/>
    <g class="part" data-p="3" stroke="#8a6d3b" stroke-width="6" fill="none">
      <path d="M320 360 C280 385 240 390 200 405"/><path d="M320 360 C320 390 315 400 310 415"/>
      <path d="M320 360 C365 385 405 390 445 405"/><path d="M320 360 C290 380 270 400 255 412"/>
      <path d="M320 360 C355 380 375 400 392 412"/></g>
    <rect x="60" y="352" width="520" height="8" fill="#a98a5b"/>
    ${parts.map((p,i)=>`<text x="${[430,120,370,120][i]}" y="${[80,205,320,395][i]}" font-size="19" font-weight="800">${p[0]}</text>`).join('')}
    </svg>`;
  ctrl.innerHTML=slider('plight','빛의 세기',0,100,70,'')+slider('phum','공기 습도',0,100,40,'%')
    +'<p>그림의 꽃·잎·줄기·뿌리를 눌러 보세요.</p>';
  function update(){
    const r=transpiration(+$('#plight').value,+$('#phum').value);
    read.innerHTML=`증산 속도 <b>${r}</b> (상대값) · 빛이 세고 습도가 낮을수록 잎에서 물이 빨리 빠져나가요.`;
  }
  bindSlider('plight','',update);bindSlider('phum','%',update);
  stage.querySelectorAll('.part').forEach(el=>el.onclick=()=>{
    const p=parts[+el.dataset.p];read.innerHTML=`<b>${p[0]}</b> — ${p[1]}`;
  });
  update();
};

RENDER.classify=function(stage,ctrl,read){
  const animals=[
    {name:'개',group:'포유류',backbone:true,birth:'새끼를 낳고 젖을 먹임',desc:'털이 있고 새끼에게 젖을 먹여요.'},
    {name:'고래',group:'포유류',backbone:true,birth:'새끼를 낳고 젖을 먹임',desc:'물에 살지만 포유류예요.'},
    {name:'참새',group:'조류',backbone:true,birth:'알을 낳음',desc:'깃털이 있고 부리가 있어요.'},
    {name:'개구리',group:'양서류',backbone:true,birth:'알을 낳음',desc:'어릴 때는 물, 크면 땅에서도 살아요.'},
    {name:'뱀',group:'파충류',backbone:true,birth:'알을 낳음',desc:'비늘이 있고 다리가 없어요.'},
    {name:'붕어',group:'어류',backbone:true,birth:'알을 낳음',desc:'아가미로 숨 쉬고 지느러미로 헤엄쳐요.'},
    {name:'나비',group:'곤충',backbone:false,birth:'알을 낳음',desc:'다리가 6개, 몸이 머리·가슴·배로 나뉘어요.'},
    {name:'거미',group:'거미류',backbone:false,birth:'알을 낳음',desc:'다리가 8개라 곤충이 아니에요.'}
  ];
  let cur=animals[0],step=0;
  function draw(){
    stage.innerHTML=`<svg viewBox="0 0 640 300">
      <rect x="170" y="50" width="300" height="170" rx="14" fill="#e7efdc" stroke="#3d7a3a" stroke-width="3"/>
      <text x="320" y="130" text-anchor="middle" font-size="44" font-weight="800">${cur.name}</text>
      <text x="320" y="178" text-anchor="middle" font-size="17">${step>=2?cur.group+' · '+cur.desc:'어느 무리일까요? 질문에 답해 보세요.'}</text></svg>`;
  }
  function ask(){
    if(step===0){
      ctrl.innerHTML=`<p class="quiz-q">1. ${cur.name}에게는 척추(등뼈)가 있나요?</p>
        <div class="row"><button id="y1">있다</button><button id="n1">없다</button></div>`;
      const ans=v=>{read.innerHTML=v===cur.backbone?'맞아요. 다음 질문으로 가요.':`아니에요. ${cur.name}은(는) 척추가 ${cur.backbone?'있어요':'없어요'}.`;step=1;ask();};
      $('#y1').onclick=()=>ans(true);$('#n1').onclick=()=>ans(false);
    }else if(step===1){
      ctrl.innerHTML=`<p class="quiz-q">2. ${cur.name}은(는) 어떻게 새끼를 낳나요?</p>
        <div class="row"><button id="b1">새끼를 낳고 젖을 먹인다</button><button id="b2">알을 낳는다</button></div>`;
      const ans=v=>{const right=(v==='젖')===(cur.birth.includes('젖'));
        read.innerHTML=(right?'맞아요. ':'아니에요. ')+`<b>${cur.name}</b>은(는) <b>${cur.group}</b>예요. ${cur.desc}`;
        step=2;draw();ask();};
      $('#b1').onclick=()=>ans('젖');$('#b2').onclick=()=>ans('알');
    }else{
      ctrl.innerHTML='<p>다른 동물을 골라 다시 분류해 보세요.</p><div class="row" style="flex-wrap:wrap">'
        +animals.map((a,i)=>`<button data-i="${i}">${a.name}</button>`).join('')+'</div>';
      ctrl.querySelectorAll('button').forEach(b=>b.onclick=()=>{cur=animals[+b.dataset.i];step=0;draw();ask();read.textContent=cur.name+'을(를) 분류해 보세요.';});
    }
  }
  draw();ask();read.textContent='개를 분류해 보세요. 질문 두 개에 답하면 무리가 정해져요.';
};

RENDER.eco=function(stage,ctrl,read){
  stage.innerHTML='<canvas id="ecoGraph" width="640" height="340"></canvas><div class="legend"><span><span class="sw" style="background:#3d7a3a"></span>토끼(피식자)</span><span><span class="sw" style="background:#b5651d"></span>여우(포식자)</span></div>';
  ctrl.innerHTML=slider('prey','처음 토끼 수',10,200,100,'마리')+slider('pred','처음 여우 수',0,80,20,'마리')
    +'<div class="row"><button id="ecoRun" class="primary">100세대 시뮬레이션</button></div>';
  function run(){
    const data=ecoSim(+$('#prey').value,+$('#pred').value,100);
    const prey=data.map(d=>d[0]),pred=data.map(d=>d[1]);
    const ymax=Math.max(50,...prey,...pred);
    graph($('#ecoGraph'),[prey,pred],['토끼','여우'],['#3d7a3a','#b5651d'],Math.ceil(ymax/50)*50);
    const last=data[data.length-1];
    read.innerHTML=`100세대 뒤 토끼 <b>${Math.round(last[0])}마리</b>, 여우 <b>${Math.round(last[1])}마리</b>. 그래프가 출렁이는 까닭은 토끼가 늘면 여우가 늘고, 여우가 늘면 토끼가 줄기 때문이에요.`;
  }
  bindSlider('prey','마리',()=>{});bindSlider('pred','마리',()=>{});
  $('#ecoRun').onclick=run;run();
};

RENDER.gene=function(stage,ctrl,read){
  stage.innerHTML='<div id="geneStage"></div>';
  ctrl.innerHTML=`<div class="ctrl"><label>부모 1 유전자형</label><select id="p1"><option>AA</option><option selected>Aa</option><option>aa</option></select></div>
  <div class="ctrl"><label>부모 2 유전자형</label><select id="p2"><option>AA</option><option selected>Aa</option><option>aa</option></select></div>
  <div class="row"><button id="geneRun" class="primary">자손 100개 뽑기</button></div>
  <p>A는 우성(둥근 완두), a는 열성(주름진 완두)이에요. Aa는 둥글게 보여요.</p>`;
  function run(){
    const p1=$('#p1').value,p2=$('#p2').value;
    const theory=punnett(p1,p2),counts=sampleOffspring(p1,p2,100);
    const round=counts.AA+counts.Aa,wrinkle=counts.aa;
    $('#geneStage').innerHTML=`<table><tr><th></th><th>${p2[0]}</th><th>${p2[1]}</th></tr>
      ${[0,1].map(i=>`<tr><th>${p1[i]}</th>${[0,1].map(j=>{
        const k=[p1[i],p2[j]].sort((m,n)=>(m==='A'?0:1)-(n==='A'?0:1)).join('');
        return `<td><b>${k}</b><br>${k==='aa'?'주름':'둥근'}</td>`;}).join('')}</tr>`).join('')}</table>
      <svg viewBox="0 0 640 190" style="margin-top:14px">
      <text x="40" y="45" font-size="17">둥근 완두 ${round}개</text>
      <rect x="40" y="58" width="${5.6*round}" height="34" rx="7" fill="#5da24e"/>
      <text x="40" y="135" font-size="17">주름진 완두 ${wrinkle}개</text>
      <rect x="40" y="148" width="${5.6*wrinkle}" height="34" rx="7" fill="#b5651d"/></svg>`;
    read.innerHTML=`이론 확률: 둥근 <b>${Math.round((theory.AA+theory.Aa)*100)}%</b>, 주름 <b>${Math.round(theory.aa*100)}%</b> · 실제로 뽑은 100개: 둥근 <b>${round}개</b>, 주름 <b>${wrinkle}개</b>. 다시 뽑으면 조금씩 달라져요.`;
  }
  $('#geneRun').onclick=run;run();
};

RENDER.microbe=function(stage,ctrl,read){
  stage.innerHTML='<canvas id="micGraph" width="640" height="330"></canvas>';
  ctrl.innerHTML=slider('mtemp','온도',0,60,25,'℃')+slider('mhum','습도',0,100,80,'%')
    +'<div class="row"><button data-t="4" data-h="60">냉장고</button><button data-t="25" data-h="80">실온·축축</button><button data-t="60" data-h="80">뜨거운 물</button></div>';
  function update(){
    const T=+$('#mtemp').value,H=+$('#mhum').value,rate=microbeRate(T,H);
    const curve=[];let n=1;for(let d=0;d<=10;d++){curve.push(n);n*=1+rate/38;}
    graph($('#micGraph'),[curve],['날짜가 지날 때 미생물 수(상대값)'],['#7b6fb0'],Math.max(10,Math.ceil(curve[10])));
    read.innerHTML=`증식 속도 <b>${rate}</b> (상대값) · 10일 뒤 처음의 약 <b>${Math.round(curve[10])}배</b>가 돼요.`;
  }
  bindSlider('mtemp','℃',update);bindSlider('mhum','%',update);
  ctrl.querySelectorAll('button[data-t]').forEach(b=>b.onclick=()=>{
    $('#mtemp').value=b.dataset.t;$('#mtempOut').textContent=b.dataset.t+'℃';
    $('#mhum').value=b.dataset.h;$('#mhumOut').textContent=b.dataset.h+'%';update();
  });
  update();
};

RENDER.sense=function(stage,ctrl,read){
  let state='idle',start=0,results=[];
  stage.innerHTML='<div id="reactBox">눌러서 시작하세요</div>';
  ctrl.innerHTML='<p>빨간 화면에서는 기다리고, 초록으로 바뀌는 순간 최대한 빨리 누르세요.</p><div class="row"><button id="reactReset">기록 지우기</button></div>';
  const box=$('#reactBox');
  function show(){
    read.innerHTML=results.length
      ?`기록: ${results.map(r=>r+'ms').join(' · ')}<br>평균 <b>${Math.round(results.reduce((a,b)=>a+b,0)/results.length)}ms</b> (${results.length}번)`
      :'아직 기록이 없어요. 5번 재서 평균을 구해 보세요.';
  }
  box.onclick=()=>{
    if(state==='idle'||state==='done'){
      state='wait';box.className='wait';box.id='reactBox';box.textContent='기다리세요… 초록이 되면 누르세요';
      later(1200+Math.random()*2800,()=>{
        if(state!=='wait')return;
        state='go';box.className='go';box.textContent='지금 누르세요!';start=performance.now();
      });
    }else if(state==='wait'){
      clearTimers();state='idle';box.className='';box.textContent='너무 일찍 눌렀어요. 눌러서 다시 시작하세요';
    }else if(state==='go'){
      const ms=Math.round(performance.now()-start);results.push(ms);if(results.length>10)results.shift();
      state='done';box.className='';box.innerHTML=`<span><span class="big">${ms}ms</span><br>눌러서 한 번 더</span>`;show();
    }
  };
  $('#reactReset').onclick=()=>{results=[];show();};
  show();
};


function genericRender(lab,stage,ctrl,read){
  const p=lab.params;
  if(lab.type==='curve'){
    stage.innerHTML='<canvas id="gGraph" width="640" height="340"></canvas>';
    ctrl.innerHTML=slider('gx',p.x[0],p.x[1],p.x[2],p.x[3],p.x[4])+slider('gy',p.y[0],p.y[1],p.y[2],p.y[3],p.y[4]);
    function update(){
      const x=+$('#gx').value,y=+$('#gy').value;
      const v=curveValue(p.mode,x,p.x[1],p.x[2],y,p.y[1],p.y[2],p.xopt);
      const curve=[];for(let i=0;i<=20;i++){const xv=p.x[1]+(p.x[2]-p.x[1])*i/20;curve.push(curveValue(p.mode,xv,p.x[1],p.x[2],y,p.y[1],p.y[2],p.xopt));}
      graph($('#gGraph'),[curve],[p.x[0]+'에 따른 '+p.result],['#3d7a3a'],100);
      const shown=p.result.includes('심박수')?Math.round(55+v*1.1):v;
      read.innerHTML=`${p.result} <b>${shown}${p.result.includes('심박수')?'회/분':' (상대값)'}</b> · ${p.x[0]} ${x}${p.x[4]}, ${p.y[0]} ${y}${p.y[4]}`;
    }
    bindSlider('gx',p.x[4],update);bindSlider('gy',p.y[4],update);update();
  }else if(lab.type==='steps'){
    let i=0;
    function draw(){
      stage.innerHTML=`<svg viewBox="0 0 640 360">${p.items.map((s,j)=>`
        <g class="part" data-j="${j}"><circle cx="${70+j*(500/Math.max(1,p.items.length-1))}" cy="110" r="34" fill="${j===i?'#3d7a3a':'#e7efdc'}" stroke="#3d7a3a" stroke-width="3"/>
        <text x="${70+j*(500/Math.max(1,p.items.length-1))}" y="118" text-anchor="middle" font-size="20" font-weight="800" fill="${j===i?'#fff':'#24301f'}">${j+1}</text>
        <text x="${70+j*(500/Math.max(1,p.items.length-1))}" y="175" text-anchor="middle" font-size="16" font-weight="700">${s[0]}</text></g>`).join('')}
        <rect x="70" y="230" width="500" height="24" rx="8" fill="#ddd6bd"/>
        <rect x="70" y="230" width="${5*p.items[i][2]}" height="24" rx="8" fill="#b5651d"/>
        <text x="320" y="300" text-anchor="middle" font-size="17">진행 ${p.items[i][2]}%</text></svg>`;
      stage.querySelectorAll('.part').forEach(el=>el.onclick=()=>{i=+el.dataset.j;draw();});
      read.innerHTML=`<b>${i+1}단계 · ${p.items[i][0]}</b> — ${p.items[i][1]}`;
    }
    ctrl.innerHTML='<div class="row"><button id="sPrev">이전 단계</button><button id="sNext" class="primary">다음 단계</button></div><p>동그라미를 직접 눌러도 돼요.</p>';
    $('#sPrev').onclick=()=>{i=Math.max(0,i-1);draw();};
    $('#sNext').onclick=()=>{i=Math.min(p.items.length-1,i+1);draw();};
    draw();
  }else if(lab.type==='parts'){
    stage.innerHTML=`<svg viewBox="0 0 640 ${120+p.items.length*62}">${p.items.map((s,j)=>`
      <g class="part" data-j="${j}"><rect x="90" y="${40+j*62}" width="460" height="48" rx="10" fill="#e7efdc" stroke="#3d7a3a" stroke-width="2"/>
      <circle cx="130" cy="${64+j*62}" r="15" fill="#3d7a3a"/><text x="130" y="${70+j*62}" text-anchor="middle" fill="#fff" font-weight="800">${j+1}</text>
      <text x="165" y="${71+j*62}" font-size="19" font-weight="800">${s[0]}</text></g>`).join('')}</svg>`;
    ctrl.innerHTML='<p>각 부분을 눌러 역할을 확인해 보세요.</p><div class="row" style="flex-wrap:wrap">'
      +p.items.map((s,j)=>`<button data-j="${j}">${s[0]}</button>`).join('')+'</div>';
    const show=j=>{read.innerHTML=`<b>${p.items[j][0]}</b> — ${p.items[j][1]}`;};
    stage.querySelectorAll('.part').forEach(el=>el.onclick=()=>show(+el.dataset.j));
    ctrl.querySelectorAll('button').forEach(b=>b.onclick=()=>show(+b.dataset.j));
    show(0);
  }else if(lab.type==='match'){
    let sel=null,matched=new Set();
    const rights=p.pairs.map((x,i)=>[x[1],i]).sort((a,b)=>(a[0].length*7+b[1])-(b[0].length*7+a[1]));
    function draw(){
      stage.innerHTML=`<div class="matchGrid"><div>${p.pairs.map((x,i)=>`<button class="matchBtn ${sel===i?'sel':''} ${matched.has(i)?'right':''}" data-l="${i}" ${matched.has(i)?'disabled':''}>${x[0]}</button>`).join('')}</div>
      <div>${rights.map(r=>`<button class="matchBtn ${matched.has(r[1])?'right':''}" data-r="${r[1]}" ${matched.has(r[1])?'disabled':''}>${r[0]}</button>`).join('')}</div></div>`;
      stage.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{sel=+b.dataset.l;draw();read.textContent=p.pairs[sel][0]+'와(과) 맞는 설명을 고르세요.';});
      stage.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{
        const r=+b.dataset.r;
        if(sel===null){read.textContent='왼쪽 항목을 먼저 고르세요.';return;}
        if(r===sel){matched.add(r);read.innerHTML=`맞아요. <b>${p.pairs[r][0]}</b> — ${p.pairs[r][1]} (${matched.size}/${p.pairs.length})`;sel=null;}
        else read.textContent='아쉬워요. 다른 설명을 골라 보세요.';
        draw();
        if(matched.size===p.pairs.length)read.innerHTML='<b>전부 맞혔어요.</b> 아래 퀴즈도 풀어 보세요.';
      });
    }
    ctrl.innerHTML='<p>왼쪽 항목을 누르고, 맞는 설명을 누르세요.</p><div class="row"><button id="mReset">다시 섞기</button></div>';
    $('#mReset').onclick=()=>genericRender(lab,stage,ctrl,read);
    draw();read.textContent='왼쪽 항목부터 골라 보세요.';
  }else if(lab.type==='sort'){
    let idx=0,score=0;
    function draw(){
      if(idx>=p.items.length){
        stage.innerHTML=`<div class="big" style="text-align:center;padding:50px 10px">${score} / ${p.items.length}개 맞힘</div>`;
        ctrl.innerHTML='<div class="row"><button id="sortAgain" class="primary">다시 하기</button></div>';
        $('#sortAgain').onclick=()=>genericRender(lab,stage,ctrl,read);
        read.textContent='분류가 끝났어요. 아래 퀴즈도 풀어 보세요.';
        return;
      }
      stage.innerHTML=`<svg viewBox="0 0 640 280"><rect x="170" y="55" width="300" height="150" rx="14" fill="#e7efdc" stroke="#3d7a3a" stroke-width="3"/>
        <text x="320" y="145" text-anchor="middle" font-size="36" font-weight="800">${p.items[idx][0]}</text>
        <text x="320" y="245" text-anchor="middle" font-size="16">${idx+1} / ${p.items.length} · 맞힌 개수 ${score}</text></svg>`;
      ctrl.innerHTML=`<p class="quiz-q">어느 무리일까요?</p><div class="row"><button id="g0">${p.groups[0]}</button><button id="g1">${p.groups[1]}</button></div>`;
      const ans=g=>{
        const it=p.items[idx],right=g===it[1];
        if(right)score++;
        read.innerHTML=(right?'맞아요. ':'아쉬워요. ')+`<b>${it[0]}</b> — ${it[2]}`;
        idx++;draw();
      };
      $('#g0').onclick=()=>ans(0);$('#g1').onclick=()=>ans(1);
    }
    draw();read.textContent='카드를 보고 무리를 골라 보세요.';
  }else if(lab.type==='sample'){
    stage.innerHTML='<div id="sampleStage"></div>';
    ctrl.innerHTML=`<p>${p.note||''}</p><div class="row"><button id="sampleRun" class="primary">${p.n}개 뽑기</button></div>`;
    function run(){
      let hit=0;for(let i=0;i<p.n;i++)if(Math.random()<p.p)hit++;
      const pct=Math.round(hit/p.n*100);
      $('#sampleStage').innerHTML=`<svg viewBox="0 0 640 220">
        <text x="40" y="50" font-size="18">${p.event}: ${hit}개 (${pct}%)</text>
        <rect x="40" y="68" width="${5.6*pct}" height="38" rx="8" fill="#3d7a3a"/>
        <text x="40" y="150" font-size="18">이론값 ${Math.round(p.p*100)}%</text>
        <rect x="40" y="168" width="${5.6*p.p*100}" height="38" rx="8" fill="#b5651d"/></svg>`;
      read.innerHTML=`이론값 <b>${Math.round(p.p*100)}%</b>, 실제로 뽑은 ${p.n}개에서는 <b>${pct}%</b>였어요. 다시 뽑으면 조금씩 달라져요.`;
    }
    $('#sampleRun').onclick=run;run();
  }
}

function openLab(id){
  const token=++labToken;stopActive();clearTimers();
  const lab=LABS.find(l=>l.id===id);
  $('#listView').hidden=true;$('#labView').hidden=false;$('#homeBtn').hidden=false;
  $('#pageTitle').textContent=lab.title;$('#pageSub').textContent=lab.sub;
  $('#explain').innerHTML=`<p><b>핵심</b> ${lab.core}</p><p><b>지금 상황</b> ${lab.now}</p><p><b>이렇게 해보세요</b> ${lab.try}</p><p><b>조심할 점</b> ${lab.care}</p>`;
  const q=lab.quiz;
  $('#quiz').innerHTML=`<p class="quiz-q">${q.q}</p><div class="opts">${q.opts.map((o,i)=>`<button data-i="${i}">${o}</button>`).join('')}</div><div class="why" id="why"></div>`;
  document.querySelectorAll('#quiz .opts button').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.i;
    document.querySelectorAll('#quiz .opts button').forEach((x,j)=>{
      x.classList.toggle('right',j===q.a);x.classList.toggle('wrong',j===i&&i!==q.a);
    });
    $('#why').textContent=(i===q.a?'정답이에요. ':'아쉬워요. ')+q.why;
    if(i===q.a){done[id]=true;localStorage.setItem('biology-done',JSON.stringify(done));}
  });
  const fallback=()=>{if(RENDER[id])RENDER[id]($('#stage'),$('#controls'),$('#readout'));else genericRender(lab,$('#stage'),$('#controls'),$('#readout'));};
  if(BIO3D_IDS.includes(id)){
    $('#stage').innerHTML='<div class="bio3d-wrap"><div class="bio3d-label">3D 모형 불러오는 중…</div></div>';
    $('#controls').innerHTML='<p>3D 모형을 불러오고 있어요.</p>';
    $('#readout').textContent='잠시만 기다려 주세요.';
    import('./scene3d.js?v=biology2-20261226').then(mod=>{
      if(token!==labToken)return;
      try{
        const cleanup=mod.mountBio3D(id,$('#stage'),$('#controls'),$('#readout'));
        if(!cleanup)throw new Error('3D scene unavailable');
        activeCleanup=cleanup;
      }catch(e){fallback();}
    }).catch(()=>{if(token===labToken)fallback();});
  }else fallback();
  window.scrollTo(0,0);
}
renderList();
const startLab=new URLSearchParams(location.search).get('lab');
if(startLab&&LABS.some(l=>l.id===startLab))openLab(startLab);
}
