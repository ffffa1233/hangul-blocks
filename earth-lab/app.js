'use strict';
const app=document.getElementById('app'),titleEl=document.getElementById('pageTitle'),homeBtn=document.getElementById('homeBtn'),themeBtn=document.getElementById('themeBtn');
let current=null,state={},playing=false,animId=null,tick=0;
/* Three.js 3D 장면이 있는 실습 (scene3d.js의 목록과 같아야 한다) */
const LABS_3D=new Set(['rotation','moon','season','eclipse','solar','moon-orbit','tide','earth-inside','strata','fold-fault','lava','plate-move','jupiter-moons','comet']);
let scene3dActive=false;
function tryMount3D(){
  scene3dActive=false;
  if(!current||!LABS_3D.has(current.id)||!window.Earth3D)return false;
  const el=document.getElementById('stage3d'),cv=document.getElementById('cv');
  if(!el||!cv)return false;
  try{
    if(window.Earth3D.mount(el,current.id,state,{planets:PLANETS,calc:EarthCalc})){
      cv.hidden=true;el.hidden=false;scene3dActive=true;
      const hint=document.getElementById('dragHint');if(hint)hint.hidden=false;
      return true;
    }
  }catch(e){/* WebGL 실패 시 2D 캔버스 유지 */}
  return false;
}
function dispose3D(){if(window.Earth3D)window.Earth3D.dispose();scene3dActive=false;}
window.addEventListener('earth3d-ready',()=>{if(current&&LABS_3D.has(current.id)&&!scene3dActive&&tryMount3D())draw();});

function setTheme(t){document.documentElement.dataset.theme=t;localStorage.setItem('earth-lab-theme',t);themeBtn.textContent=t==='dark'?'밝게':'어둡게';}
setTheme(localStorage.getItem('earth-lab-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
themeBtn.onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
homeBtn.onclick=()=>showList();

let listCat='전체',listQuery='';
function showList(){
  stopAnim();dispose3D();current=null;homeBtn.hidden=true;titleEl.textContent='지구과학 실습';
  const cats=['전체',...CATEGORIES];
  app.innerHTML=`<p class="lead">실습 ${LABS.length}개. 영역을 고르거나 검색해서 변수를 바꿔 가며 관찰해 보세요.</p>
  <div class="row" style="margin-bottom:12px">${cats.map(c=>`<button class="ghost catBtn" data-cat="${c}" aria-pressed="${c===listCat}">${c}</button>`).join('')}</div>
  <input id="search" type="search" placeholder="실습 검색 (예: 달, 지진, 구름)" value="${listQuery}" aria-label="실습 검색"
    style="width:100%;padding:12px;border:1px solid var(--line);border-radius:6px;background:var(--panel);color:var(--ink);margin-bottom:14px;font:inherit">
  <div class="grid" id="cards"></div><p class="lead" id="none" hidden>찾는 실습이 없습니다.</p>`;
  const render=()=>{
    const q=listQuery.trim();
    const list=LABS.filter(l=>(listCat==='전체'||l.category===listCat)&&(!q||(l.title+l.desc+l.category).includes(q)));
    document.getElementById('cards').innerHTML=list.map(l=>`<button class="card" data-id="${l.id}"><span class="no">${l.category}</span><h2>${l.title}</h2><p>${l.desc}</p><span class="badge">${l.level}</span>${LABS_3D.has(l.id)?' <span class="badge badge3d">3D</span>':''}</button>`).join('');
    document.getElementById('none').hidden=list.length>0;
    app.querySelectorAll('.card').forEach(c=>c.onclick=()=>showLab(c.dataset.id));
    app.querySelectorAll('.catBtn').forEach(b=>{b.style.borderColor=b.dataset.cat===listCat?'var(--accent)':'';b.style.fontWeight=b.dataset.cat===listCat?'700':'';});
  };
  app.querySelectorAll('.catBtn').forEach(b=>b.onclick=()=>{listCat=b.dataset.cat;render();});
  document.getElementById('search').oninput=e=>{listQuery=e.target.value;render();};
  render();
}
function showLab(id,preset){
  dispose3D();
  current=LABS.find(l=>l.id===id);state={};playing=false;
  current.controls.forEach(c=>state[c.key]=c.def);
  if(preset)current.controls.forEach(c=>{if(preset[c.key]!==undefined)state[c.key]=Math.min(c.max,Math.max(c.min,preset[c.key]));});
  homeBtn.hidden=false;titleEl.textContent=current.title;
  app.innerHTML=`<div class="lab">
    <section class="stage"><canvas id="cv" width="720" height="460" aria-label="${current.title} 시뮬레이션"></canvas>
    <div id="stage3d" hidden aria-label="${current.title} 3D 시뮬레이션"></div>
    <p class="drag-hint" id="dragHint" hidden>3D 장면을 끌면 돌려볼 수 있어요 · 휠로 확대/축소</p>
    <div class="readout" id="readout"></div></section>
    <aside>
      <section class="panel"><h3>변수 바꾸기</h3><div id="controls"></div>
      <div class="row"><button class="primary" id="playBtn" type="button">자동으로 움직이기</button>
      <button class="ghost" id="resetBtn" type="button">처음 값으로</button></div></section>
      <section class="panel explain"><h3>쉬운 설명</h3>
        <div><b>핵심 한 줄</b><p>${current.explain.core}</p></div>
        <div><b>지금 상황</b><p>${current.explain.now}</p></div>
        <div><b>이렇게 해보세요</b><p>${current.explain.try}</p></div>
        <div><b>조심할 점</b><p>${current.explain.watch}</p></div></section>
      <section class="panel"><h3>퀴즈</h3><p>${current.quiz.q}</p><div id="choices"></div><p class="feedback" id="feedback"></p></section>
    </aside></div>`;
  const controls=document.getElementById('controls');
  current.controls.forEach(c=>{
    const wrap=document.createElement('div');wrap.className='ctrl';
    wrap.innerHTML=`<label><span>${c.label}</span><output>${state[c.key]}${c.unit}</output></label>
      <input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${state[c.key]}" aria-label="${c.label}">`;
    const input=wrap.querySelector('input'),out=wrap.querySelector('output');
    input.oninput=()=>{state[c.key]=parseFloat(input.value);out.textContent=input.value+c.unit;draw();};
    controls.appendChild(wrap);
  });
  document.getElementById('playBtn').onclick=e=>{playing=!playing;e.target.textContent=playing?'멈추기':'자동으로 움직이기';if(playing)loop();else stopAnim();};
  document.getElementById('resetBtn').onclick=()=>showLab(id);
  const ch=document.getElementById('choices'),fb=document.getElementById('feedback');
  current.quiz.choices.forEach((text,i)=>{
    const b=document.createElement('button');b.className='choice';b.type='button';b.textContent=text;
    b.onclick=()=>{const ok=i===current.quiz.answer;b.className='choice '+(ok?'right':'wrong');
      fb.textContent=(ok?'맞았어요. ':'아쉬워요. ')+current.quiz.why;};
    ch.appendChild(b);
  });
  tryMount3D();
  draw();
}
function stopAnim(){if(animId)cancelAnimationFrame(animId);animId=null;}
function loop(){
  if(!playing||!current)return;
  tick+=1;
  const c=current.controls[0];
  if(c){let v=state[c.key]+c.step;if(v>c.max)v=c.min;state[c.key]=Math.round(v*100)/100;
    const input=document.querySelector('#controls input');if(input){input.value=state[c.key];
      input.parentElement.querySelector('output').textContent=state[c.key]+c.unit;}}
  draw();
  animId=requestAnimationFrame(()=>setTimeout(loop,120));
}

/* ---------- canvas helpers ---------- */
function ctx(){const cv=document.getElementById('cv');return cv?cv.getContext('2d'):null;}
function bg(g){g.fillStyle='#101820';g.fillRect(0,0,720,460);
  g.fillStyle='rgba(255,255,255,.55)';
  for(let i=0;i<70;i++){g.fillRect((i*97)%720,(i*57)%300,2,2);}}
function circle(g,x,y,r,fill){g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=fill;g.fill();}
function label(g,text,x,y,color='#f2ead8',size=17,align='center'){g.fillStyle=color;g.font=`600 ${size}px system-ui,sans-serif`;g.textAlign=align;g.fillText(text,x,y);}
function line(g,x1,y1,x2,y2,color,width=2){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();}
function arrow(g,x1,y1,x2,y2,color){line(g,x1,y1,x2,y2,color,3);const a=Math.atan2(y2-y1,x2-x1);
  line(g,x2,y2,x2-12*Math.cos(a-.45),y2-12*Math.sin(a-.45),color,3);
  line(g,x2,y2,x2-12*Math.cos(a+.45),y2-12*Math.sin(a+.45),color,3);}
function earth(g,x,y,r,rot){
  circle(g,x,y,r,'#3d6ea5');
  g.save();g.beginPath();g.arc(x,y,r,0,7);g.clip();
  g.fillStyle='#5d8a5a';
  for(let i=0;i<5;i++){const a=rot+i*1.35;g.beginPath();
    g.ellipse(x+Math.cos(a)*r*.55,y+Math.sin(a*1.7)*r*.45,r*.34,r*.2,a,0,7);g.fill();}
  g.fillStyle='rgba(0,0,0,.55)';g.fillRect(x,y-r,r,r*2); // 밤쪽(태양은 왼쪽)
  g.restore();
  g.strokeStyle='rgba(255,255,255,.5)';g.beginPath();g.arc(x,y,r,0,7);g.stroke();
}
function sun(g,x,y,r=34){circle(g,x,y,r,'#f2c14e');circle(g,x,y,r*.72,'#f7d774');
  for(let i=0;i<8;i++){const a=i*Math.PI/4;line(g,x+Math.cos(a)*(r+6),y+Math.sin(a)*(r+6),x+Math.cos(a)*(r+20),y+Math.sin(a)*(r+20),'#f2c14e',4);}}
function moonDisc(g,x,y,r,age){
  const illum=EarthCalc.moonPhase(age).illumination;
  circle(g,x,y,r,'#3a3f46');
  g.save();g.beginPath();g.arc(x,y,r,0,7);g.clip();
  const waxing=age<EarthCalc.MOON_CYCLE/2;
  g.fillStyle='#e8e2d0';
  const w=r*2*illum;
  if(waxing)g.fillRect(x+r-w,y-r,w,r*2);else g.fillRect(x-r,y-r,w,r*2);
  g.restore();g.strokeStyle='rgba(255,255,255,.5)';g.beginPath();g.arc(x,y,r,0,7);g.stroke();
}


function drawGeneric(g,scene,bars){
  // 장면 그림
  if(scene==='orbit'){
    sun(g,360,215,34);
    g.strokeStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(360,215,240,110,0,0,7);g.stroke();
    const a=tick*0.15+1;circle(g,360+Math.cos(a)*240,215+Math.sin(a)*110,20,'#4a7fb5');
  }else if(scene==='layers'){
    const cols=['#c9a86a','#a97c50','#8a6d4f','#6f4e37','#4a3a2c'];
    cols.forEach((c,i)=>{g.fillStyle=c;g.fillRect(130,90+i*52,460,48);});
    label(g,'깊어질수록 오래되고 뜨겁다',360,60,'#cfd8dc',16);
  }else if(scene==='wave'){
    g.strokeStyle='#7fb6d9';g.lineWidth=5;g.beginPath();
    for(let x=60;x<=660;x+=6){const y=210+Math.sin(x/55+tick*0.3)*46;x===60?g.moveTo(x,y):g.lineTo(x,y);}
    g.stroke();label(g,'파동·흐름',360,90,'#cfd8dc',16);
  }else{
    circle(g,360,180,74,'#3d6ea5');circle(g,335,155,26,'#5d8a5a');circle(g,392,205,20,'#5d8a5a');
    label(g,current.title,360,70,'#f2ead8',20);
  }
  // 결과 막대
  bars.slice(0,3).forEach((b,i)=>{
    const y=345+i*38,w=Math.max(0,Math.min(1,b.value/b.max))*430;
    g.fillStyle='rgba(255,255,255,.18)';g.fillRect(190,y,430,20);
    g.fillStyle='#7fb69e';g.fillRect(190,y,w,20);
    label(g,b.label,180,y+16,'#cfd8dc',14,'right');
  });
}

/* 3D 장면일 때의 측정값 문장 (2D 그림과 같은 계산을 쓴다) */
function readoutText(){
  const id=current.id;
  if(id==='rotation'){
    const h=state.hour;
    const when=(h>6&&h<18)?'낮':(h===6||h===18)?'해가 뜨거나 지는 무렵':'밤';
    return `시각 ${h}시 · 위도 ${state.lat}° (한국 경도 기준)\n우리 동네는 지금 ${when}입니다. 시각을 바꾸면 지구가 실제로 돕니다. 태양 방향은 왼쪽으로 고정되어 있어요.`;
  }
  if(id==='moon'){
    const p=EarthCalc.moonPhase(state.age);
    return `삭 이후 ${state.age}일 · ${p.name}\n밝게 보이는 비율 약 ${Math.round(p.illumination*100)}% (실제 위상 계산값)\n오른쪽 아래 작은 화면이 지구에서 본 달 모양입니다.`;
  }
  if(id==='season'){
    const alt=EarthCalc.noonAltitude(state.lat,state.day),dl=EarthCalc.dayLengthHours(state.lat,state.day);
    return `${state.day}일째 · 위도 ${state.lat}°\n태양 남중고도 약 ${alt.toFixed(1)}° · 낮 길이 약 ${dl.toFixed(1)}시간\n자전축 방향은 1년 내내 같은 쪽을 향합니다.`;
  }
  if(id==='solar'){
    const p=PLANETS[state.planet-1];
    return `${p.name}: 태양에서 ${p.au} AU (지구의 ${p.au}배 거리)\n지름 약 ${(p.radiusKm*2).toLocaleString()}km (지구의 ${(p.radiusKm/6371).toFixed(2)}배) · 공전 주기 약 ${EarthCalc.planetPeriodYears(p.au).toFixed(2)}년\n행성 크기와 궤도 거리는 줄여 그렸습니다.`;
  }
  if(id==='eclipse'){
    return `달 위치 각도 ${state.angle}° (0°=태양 쪽) · 거리 ${state.dist}배\n판정: ${EarthCalc.eclipseType(180,180+state.angle,state.dist)}`;
  }
  if(id==='strata'){
    const fossils=['조개','삼엽충','암모나이트','공룡 발자국','나뭇잎','물고기','조개'];
    return `지층 ${state.layers}개 · 기울기 ${state.tilt}°\n가장 오래된 층: 맨 아래 ${state.layers}층 (${fossils[state.layers-1]} 화석) · 가장 젊은 층: 1층`;
  }
  if(current.compute)return current.compute(state).text;
  return '';
}

function draw(){
  if(!current)return;
  if(scene3dActive&&window.Earth3D){
    window.Earth3D.update(state);
    const out=document.getElementById('readout');
    if(out)out.textContent=readoutText();
    return;
  }
  const g=ctx();if(!g)return;
  const out=document.getElementById('readout');let text='';
  bg(g);
  const id=current.id;
  if(id==='rotation'){
    sun(g,90,230);for(let i=0;i<5;i++)arrow(g,150,130+i*50,240,130+i*50,'rgba(242,193,78,.75)');
    const rot=state.hour/24*Math.PI*2;
    earth(g,470,230,130,rot);
    const a=rot-Math.PI/2,px=470+Math.cos(a)*130,py=230+Math.sin(a)*130*.55;
    circle(g,px,py,8,'#e4572e');label(g,'우리 동네',px,py-18,'#fff',16);
    line(g,470,70,470,390,'rgba(255,255,255,.45)');
    label(g,'낮',380,80);label(g,'밤',565,80);
    const isDay=px<470;
    text=`시각 ${state.hour}시 · 위도 ${state.lat}°\n우리 동네는 지금 ${isDay?'낮':'밤'}입니다. 지구는 서쪽에서 동쪽으로 돕니다.`;
  }
  else if(id==='moon'){
    sun(g,70,230,28);earth(g,360,230,62,1);
    const a=state.age/EarthCalc.MOON_CYCLE*Math.PI*2+Math.PI;
    const mx=360+Math.cos(a)*210,my=230+Math.sin(a)*150;
    g.strokeStyle='rgba(255,255,255,.3)';g.beginPath();g.ellipse(360,230,210,150,0,0,7);g.stroke();
    moonDisc(g,mx,my,30,state.age);
    label(g,'지구에서 본 달',600,70);moonDisc(g,600,140,52,state.age);
    const p=EarthCalc.moonPhase(state.age);
    text=`삭 이후 ${state.age}일 · ${p.name}\n밝게 보이는 비율 약 ${Math.round(p.illumination*100)}% (실제 위상 계산값)`;
  }
  else if(id==='season'){
    sun(g,360,230,40);
    const a=(state.day-80)/365*Math.PI*2;
    const ex=360+Math.cos(a)*250,ey=230+Math.sin(a)*130;
    g.strokeStyle='rgba(255,255,255,.3)';g.beginPath();g.ellipse(360,230,250,130,0,0,7);g.stroke();
    earth(g,ex,ey,46,1.2);
    const tilt=23.5*Math.PI/180;
    line(g,ex-Math.sin(tilt)*78,ey-Math.cos(tilt)*78,ex+Math.sin(tilt)*78,ey+Math.cos(tilt)*78,'#f2ead8',3);
    label(g,'자전축 23.5°',ex,ey-92,'#fff',15);
    label(g,'춘분',620,238,'#cfd8dc',15);label(g,'하지',360,72,'#cfd8dc',15);
    label(g,'추분',100,238,'#cfd8dc',15);label(g,'동지',360,402,'#cfd8dc',15);
    const alt=EarthCalc.noonAltitude(state.lat,state.day),dl=EarthCalc.dayLengthHours(state.lat,state.day);
    text=`${state.day}일째 · 위도 ${state.lat}°\n태양 남중고도 약 ${alt.toFixed(1)}° · 낮 길이 약 ${dl.toFixed(1)}시간`;
  }
  else if(id==='solar'){
    sun(g,110,230,44);
    PLANETS.forEach((p,i)=>{
      const x=190+i*62,r=Math.max(5,Math.min(30,p.radiusKm/2400));
      circle(g,x,230,r,p.color);label(g,p.name,x,300,'#cfd8dc',14);
      if(i===state.planet-1){g.strokeStyle='#f2c14e';g.lineWidth=3;g.beginPath();g.arc(x,230,r+9,0,7);g.stroke();}
    });
    label(g,'크기와 거리는 줄여 그렸습니다',360,60,'#cfd8dc',16);
    const p=PLANETS[state.planet-1];
    text=`${p.name}: 태양에서 ${p.au} AU (지구의 ${p.au}배 거리)\n지름 약 ${(p.radiusKm*2).toLocaleString()}km (지구의 ${(p.radiusKm/6371).toFixed(2)}배) · 공전 주기 약 ${EarthCalc.planetPeriodYears(p.au).toFixed(2)}년`;
  }
  else if(id==='eclipse'){
    sun(g,90,230,38);earth(g,430,230,70,1);
    g.fillStyle='rgba(0,0,0,.65)';g.beginPath();g.moveTo(500,185);g.lineTo(700,150);g.lineTo(700,310);g.lineTo(500,275);g.closePath();g.fill();
    label(g,'지구 그림자',620,330,'#cfd8dc',15);
    const a=state.angle*Math.PI/180;
    const mx=430+Math.cos(a)*190*state.dist,my=230+Math.sin(a)*190*state.dist;
    g.strokeStyle='rgba(255,255,255,.3)';g.beginPath();g.arc(430,230,190*state.dist,0,7);g.stroke();
    moonDisc(g,mx,my,24,state.angle/360*29.53);
    label(g,'달',mx,my-36,'#fff',16);
    text=`달 위치 각도 ${state.angle}° (0°=태양 쪽) · 거리 ${state.dist}배\n판정: ${EarthCalc.eclipseType(180,180+state.angle,state.dist)}`;
  }
  else if(id==='strata'){
    g.fillStyle='#bfe3f0';g.fillRect(0,0,720,120);
    const colors=['#c9a86a','#a97c50','#8a6d4f','#b08968','#7f5539','#9c6644','#6f4e37'];
    const fossils=['조개','삼엽충','암모나이트','공룡 발자국','나뭇잎','물고기','조개'];
    const n=state.layers,h=300/n;
    g.save();g.translate(360,290);g.rotate(state.tilt*Math.PI/180);g.translate(-360,-290);
    for(let i=0;i<n;i++){g.fillStyle=colors[i];g.fillRect(110,140+i*h,500,h-3);
      label(g,`${i+1}층 · ${fossils[i]} 화석`,360,140+i*h+h/2+6,'#fff8ec',16);}
    g.restore();
    label(g,'위층일수록 나중에 쌓임',360,70,'#274156',18);
    text=`지층 ${n}개 · 기울기 ${state.tilt}°\n가장 오래된 층: 맨 아래 ${n}층 (${fossils[n-1]} 화석) · 가장 젊은 층: 1층`;
  }
  else if(id==='quake'){
    g.fillStyle='#274156';g.fillRect(0,0,720,150);
    g.fillStyle='#6f4e37';g.fillRect(0,150,720,310);
    g.fillStyle='#8a6d4f';g.fillRect(0,260,720,200);
    const fx=150,fy=360,sx=150+state.dist*0.8;
    circle(g,fx,fy,12,'#e4572e');label(g,'진원',fx,fy+36,'#fff',16);
    g.fillStyle='#f2ead8';g.fillRect(sx-16,116,32,34);label(g,'관측소',sx,104,'#fff',16);
    const dt=EarthCalc.seismicDt(state.dist);
    g.strokeStyle='#f2c14e';g.lineWidth=3;g.beginPath();g.arc(fx,fy,state.dist*0.8,0,7);g.stroke();
    g.strokeStyle='#7fb69e';g.beginPath();g.arc(fx,fy,state.dist*0.8*3.5/6,0,7);g.stroke();
    label(g,'P파 먼저 도착',fx+120,fy-120,'#f2c14e',16);
    label(g,'S파 나중 도착',fx+80,fy-60,'#9fd3b8',16);
    text=`진원 거리 ${state.dist}km\nP파 도착 약 ${(state.dist/6).toFixed(1)}초 · S파 도착 약 ${(state.dist/3.5).toFixed(1)}초 · 차이 약 ${dt.toFixed(1)}초\n거꾸로 계산하면 거리 = 차이 ÷ (1/3.5 − 1/6) ≈ ${EarthCalc.seismicDistance(dt).toFixed(0)}km`;
  }
  else if(id==='weather'){
    g.fillStyle='#bfe3f0';g.fillRect(0,0,720,460);
    const low=state.pressure<1013;
    for(let r=40;r<=170;r+=32){g.strokeStyle='rgba(39,65,86,.55)';g.lineWidth=2;
      g.beginPath();g.ellipse(300,230,r*1.25,r,0,0,7);g.stroke();}
    label(g,low?'저':'고',300,242,low?'#a33b2e':'#2e5f8a',44);
    label(g,`${state.pressure} hPa`,300,292,'#274156',18);
    for(let i=0;i<6;i++){const a=i*Math.PI/3;
      const x1=300+Math.cos(a)*215,y1=230+Math.sin(a)*172;
      const x2=300+Math.cos(a)*(low?150:280),y2=230+Math.sin(a)*(low?120:224);
      arrow(g,low?x1:x2,low?y1:y2,low?x2:x1,low?y2:y1,'#274156');}
    const cloud=CLOUDS[state.cloud-1];
    g.fillStyle='rgba(255,255,255,.92)';
    [[560,110,44],[610,95,56],[655,115,40]].forEach(c=>{g.beginPath();g.ellipse(c[0],c[1],c[2],c[2]*.55,0,0,7);g.fill();});
    label(g,cloud.name,605,185,'#274156',20);
    text=`${low?'저기압: 공기가 모여 올라가 구름·비가 생기기 쉽습니다.':'고기압: 공기가 내려와 맑은 날이 많습니다.'}\n구름: ${cloud.name} (${cloud.height}) — ${cloud.desc}`;
  }
  else if(id==='water'){
    g.fillStyle='#bfe3f0';g.fillRect(0,0,720,460);
    sun(g,640,70,32);
    g.fillStyle='#5d8a5a';g.beginPath();g.moveTo(0,360);g.lineTo(240,240);g.lineTo(430,360);g.closePath();g.fill();
    g.fillStyle='#3d6ea5';g.fillRect(430,350,290,110);
    label(g,'바다',580,415,'#fff',18);label(g,'산',235,300,'#fff',18);
    const evap=Math.max(0,(state.temp+5)/40)*state.humidity/100;
    g.strokeStyle='rgba(61,110,165,.8)';g.lineWidth=3;
    const arrows=Math.round(1+evap*6);
    for(let i=0;i<arrows;i++)arrow(g,480+i*34,345,480+i*34,250,'rgba(61,110,165,.75)');
    const cloudSize=30+evap*70;
    g.fillStyle='rgba(255,255,255,.95)';
    [[300,120],[370,100],[440,125]].forEach(c=>{g.beginPath();g.ellipse(c[0],c[1],cloudSize,cloudSize*.5,0,0,7);g.fill();});
    label(g,'구름(응결)',370,70,'#274156',17);
    if(evap>0.35){g.strokeStyle='#3d6ea5';g.lineWidth=3;
      for(let i=0;i<10;i++)line(g,300+i*16,165,292+i*16,215,'#3d6ea5',3);
      label(g,state.temp<=0?'눈':'비',370,245,'#274156',17);}
    arrow(g,430,400,300,400,'#274156');label(g,'강·지하수',365,432,'#274156',15);
    text=`기온 ${state.temp}°C · 습도 ${state.humidity}%\n증발이 ${evap>0.5?'활발해 구름과 강수가 잘 생깁니다':evap>0.25?'보통입니다':'약해 구름이 잘 생기지 않습니다'}.`;
  }
  else if(id==='rock'){
    g.fillStyle='#efe7d8';g.fillRect(0,0,720,460);
    const rock=ROCKS[state.rock-1];
    const colors={'화성암':'#5a5a5a','퇴적암':'#c9a86a','변성암':'#7a6a8a'};
    g.fillStyle=colors[rock.type];
    g.beginPath();g.moveTo(210,330);g.lineTo(280,150);g.lineTo(450,130);g.lineTo(530,300);g.lineTo(460,370);g.lineTo(270,375);g.closePath();g.fill();
    if(rock.type==='퇴적암')for(let i=0;i<5;i++)line(g,245,190+i*36,505,180+i*36,'rgba(90,60,30,.6)',5);
    if(rock.type==='변성암')for(let i=0;i<6;i++)line(g,260+i*8,360,430+i*8,150,'rgba(255,255,255,.45)',4);
    if(rock.type==='화성암')for(let i=0;i<40;i++)circle(g,270+(i*53)%240,170+(i*37)%180,4,'rgba(255,255,255,.5)');
    label(g,rock.name,370,425,'#33302a',30);
    label(g,'마그마 → 화성암 → 퇴적암 → 변성암 → 다시 녹으면 마그마',360,60,'#5a5548',17);
    text=`${rock.name} = ${rock.type}\n특징: ${rock.clue}`;
  }
  else if(current.compute){
    const r=current.compute(state);text=r.text;
    drawGeneric(g,current.scene||'bars',r.bars||[]);
  }
  if(out)out.textContent=text;
}
/* 주소로 바로 열기: ?lab=rotation&hour=18 */
(function(){
  const q=new URLSearchParams(location.search);
  const id=q.get('lab');
  if(id&&LABS.some(l=>l.id===id)){
    const preset={};
    q.forEach((v,k)=>{if(k!=='lab'&&k!=='theme')preset[k]=parseFloat(v);});
    showLab(id,preset);
  }else showList();
})();
