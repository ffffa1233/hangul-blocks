'use strict';
const canvas = document.getElementById('cloth');
const ctx = canvas.getContext('2d');
let W=0, H=0, state=null, fabric='satin', pinMode='all', mode='pull';
let drag=null, cutting=null, paused=false, last=performance.now(), acc=0, fps=60;

function buildCloth(){
  const cw = Math.min(W*0.72, 620), ch = Math.min(H*0.66, cw*0.72);
  state = createCloth({cols:28, rows:20, width:cw, height:ch,
    originX:(W-cw)/2, originY:Math.max(26,H*0.07),
    fabric, pinMode, floorY:H-14});
  document.getElementById('torn').textContent='0';
}
function resize(){
  const r = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio||1);
  const nw = Math.round(r.width), nh = Math.round(r.height);
  if(nw===W && nh===H) return;
  W=nw; H=nh;
  canvas.width = Math.round(W*dpr); canvas.height = Math.round(H*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  buildCloth();
}
function shade(color, k, alpha){
  const c = color.map(v=>Math.max(0,Math.min(255,Math.round(v*k))));
  return 'rgba('+c[0]+','+c[1]+','+c[2]+','+alpha+')';
}
function draw(){
  ctx.clearRect(0,0,W,H);
  if(!state) return;
  const f = FABRICS[state.fabric];
  const {cols, rows, points} = state;
  const idx=(x,y)=>y*cols+x;
  const aliveH=new Set(), aliveV=new Set();
  for(const c of state.constraints) if(c.alive) (c.dir==='h'?aliveH:aliveV).add(c.a);
  // 핀 레일
  if(state.pinMode!=='none'){
    ctx.strokeStyle='rgba(150,150,150,.55)'; ctx.lineWidth=3;
    ctx.beginPath();
    const y=points[0].y;
    ctx.moveTo(points[0].x-14,y); ctx.lineTo(points[cols-1].x+14,y); ctx.stroke();
  }
  for(let y=0;y<rows-1;y++) for(let x=0;x<cols-1;x++){
    const p00=points[idx(x,y)], p10=points[idx(x+1,y)],
          p01=points[idx(x,y+1)], p11=points[idx(x+1,y+1)];
    const top=aliveH.has(idx(x,y)), bottom=aliveH.has(idx(x,y+1)),
          left=aliveV.has(idx(x,y)), right=aliveV.has(idx(x+1,y));
    if(!top && !bottom && !left && !right) continue;
    // 법선 근사: 대각선 외적의 z 성분과 늘어남으로 음영
    const d1x=p11.x-p00.x, d1y=p11.y-p00.y, d2x=p01.x-p10.x, d2y=p01.y-p10.y;
    const nz=(d1x*d2y-d1y*d2x)/(state.spacingX*state.spacingY*4);
    let k=0.72+0.38*Math.max(-1,Math.min(1,nz));
    if(state.fabric==='satin'){
      // 광택 띠: 접힌 면에서 밝게
      k += 0.55*Math.pow(Math.max(0,1-Math.abs(nz-0.55)*1.6),2);
    }
    if(state.fabric==='denim') k*=0.92;
    ctx.fillStyle=shade(f.color,k,f.alpha);
    const tri=(a,b,c)=>{ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath();ctx.fill();};
    if(top&&left) tri(p00,p10,p01);
    if(bottom&&right) tri(p10,p11,p01);
    if(top&&right&&!(top&&left)) tri(p00,p10,p11);
    if(bottom&&left&&!(bottom&&right)) tri(p00,p11,p01);
    if(state.fabric==='lace' && (x+y)%2===0 && top&&left){
      // 레이스 구멍 무늬
      const cx=(p00.x+p11.x)/2, cy=(p00.y+p11.y)/2;
      ctx.fillStyle='rgba(255,255,255,.5)';
      ctx.beginPath();ctx.arc(cx,cy,Math.max(1.4,state.spacingX*0.13),0,7);ctx.fill();
      ctx.strokeStyle='rgba(190,150,140,.5)';ctx.lineWidth=1;
      ctx.beginPath();ctx.arc(cx,cy,Math.max(2.4,state.spacingX*0.24),0,7);ctx.stroke();
    }
    if(state.fabric==='denim' && y===rows-2 && bottom){
      ctx.strokeStyle='rgba(232,170,90,.75)';ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(p01.x,p01.y-3);ctx.lineTo(p11.x,p11.y-3);ctx.stroke();
    }
  }
  // 핀
  ctx.fillStyle='#c8c4bb';
  for(const p of points) if(p.pinned){ctx.beginPath();ctx.arc(p.x,p.y,3.4,0,7);ctx.fill();}
  if(drag){
    const p=points[drag.index];
    ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(p.x,p.y,11,0,7);ctx.stroke();
  }
}
function frame(now){
  requestAnimationFrame(frame);
  const dtMs=now-last; last=now;
  if(dtMs>0) fps=fps*0.92+(1000/Math.max(1,dtMs))*0.08;
  document.getElementById('fps').textContent=String(Math.round(fps));
  if(!paused && state){
    acc+=Math.min(100,dtMs);
    const wind=+document.getElementById('wind').value;
    const gravity=+document.getElementById('gravity').value;
    const iterations = fps<40?2:3;
    let guard=0;
    while(acc>=1000/60 && guard<4){
      step(state,{dt:1/60,gravity,wind,iterations,
        drag:drag?{index:drag.index,x:drag.x,y:drag.y}:null});
      acc-=1000/60; guard++;
    }
    if(guard===4) acc=0;
    document.getElementById('torn').textContent=String(state.torn);
  }
  draw();
}
function pos(e){
  const r=canvas.getBoundingClientRect();
  return {x:e.clientX-r.left, y:e.clientY-r.top};
}
canvas.addEventListener('pointerdown',e=>{
  const p=pos(e);
  canvas.setPointerCapture(e.pointerId);
  if(mode==='cut' || e.button===2){
    cutting=p;
    cutSegment(state,p.x,p.y,p.x,p.y,9);
  } else {
    const i=grabNearest(state,p.x,p.y,64);
    if(i>=0) drag={index:i,x:p.x,y:p.y};
  }
  e.preventDefault();
});
canvas.addEventListener('pointermove',e=>{
  const p=pos(e);
  if(cutting){ cutSegment(state,cutting.x,cutting.y,p.x,p.y,9); cutting=p; }
  else if(drag){ drag.x=p.x; drag.y=p.y; }
});
const endPointer=()=>{drag=null;cutting=null;};
canvas.addEventListener('pointerup',endPointer);
canvas.addEventListener('pointercancel',endPointer);
canvas.addEventListener('contextmenu',e=>e.preventDefault());

function wireGroup(id, attr, fn){
  const box=document.getElementById(id);
  box.addEventListener('click',e=>{
    const b=e.target.closest('button'); if(!b) return;
    box.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
    fn(b.dataset[attr]);
  });
}
wireGroup('fabrics','fabric',v=>{
  fabric=v; setFabric(state,v);
  document.getElementById('fabricDesc').textContent=FABRICS[v].desc;
});
wireGroup('modes','mode',v=>{
  mode=v; canvas.classList.toggle('cutting',v==='cut');
  document.getElementById('hint').textContent = v==='cut'
    ? '천 위를 그으면 잘려요' : '천을 잡아당겨 보세요 · 세게 당기면 찢어져요';
});
wireGroup('pins','pin',v=>{ pinMode=v; setPinMode(state,v); });
document.getElementById('wind').addEventListener('input',e=>{
  document.getElementById('windVal').textContent=e.target.value;
});
document.getElementById('gravity').addEventListener('input',e=>{
  document.getElementById('gravityVal').textContent=e.target.value;
});
document.getElementById('gust').addEventListener('click',()=>{ if(state) state.gust=1; });
document.getElementById('pause').addEventListener('click',e=>{
  paused=!paused;
  e.currentTarget.textContent=paused?'재생':'일시정지';
  e.currentTarget.setAttribute('aria-pressed',String(paused));
});
document.getElementById('theme').addEventListener('click',e=>{
  const light=document.body.classList.toggle('light');
  e.currentTarget.textContent=light?'어둡게':'밝게';
});
document.getElementById('reset').addEventListener('click',buildCloth);
let lastW=window.innerWidth;
window.addEventListener('resize',()=>{
  if(window.innerWidth===lastW && state) { resize(); return; }
  lastW=window.innerWidth; resize();
});
resize();
requestAnimationFrame(frame);
