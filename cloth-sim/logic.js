'use strict';
/* 천 시뮬레이션 물리 로직 (렌더링과 분리, 테스트 가능)
   Verlet 적분 + 거리 제약 반복 해결. 제약이 천 종류별 한계보다
   늘어나면 끊어져 찢어짐이 자연스럽게 번진다. */
const FABRICS = {
  lace:  {name:'레이스', stiffness:0.55, tear:1.32, damping:0.985, weight:0.65,
          color:[243,226,214], alpha:0.62, desc:'반투명하고 약해 잘 찢어져요'},
  satin: {name:'새틴', stiffness:0.82, tear:1.85, damping:0.992, weight:0.9,
          color:[196,74,96], alpha:1, desc:'광택이 흐르는 중간 강도'},
  nylon: {name:'나일론', stiffness:0.62, tear:2.7, damping:0.996, weight:0.8,
          color:[58,164,164], alpha:0.96, desc:'탄성이 강해 잘 안 찢어져요'},
  denim: {name:'데님', stiffness:0.96, tear:2.25, damping:0.968, weight:1.35,
          color:[62,84,138], alpha:1, desc:'무겁고 뻣뻣해요'}
};
const PIN_MODES = ['all','ends','none'];

function createCloth(opts){
  const o = Object.assign({cols:28, rows:20, width:560, height:400,
    originX:0, originY:0, fabric:'satin', pinMode:'all', floorY:1e9}, opts||{});
  const points = [];
  const spacingX = o.width/(o.cols-1), spacingY = o.height/(o.rows-1);
  for(let y=0;y<o.rows;y++) for(let x=0;x<o.cols;x++){
    const px = o.originX + x*spacingX, py = o.originY + y*spacingY;
    points.push({x:px, y:py, px, py, pinned:false});
  }
  const constraints = [];
  const idx = (x,y)=>y*o.cols+x;
  for(let y=0;y<o.rows;y++) for(let x=0;x<o.cols;x++){
    if(x<o.cols-1) constraints.push({a:idx(x,y), b:idx(x+1,y), rest:spacingX, alive:true, dir:'h'});
    if(y<o.rows-1) constraints.push({a:idx(x,y), b:idx(x,y+1), rest:spacingY, alive:true, dir:'v'});
  }
  const state = {cols:o.cols, rows:o.rows, points, constraints,
    fabric:o.fabric, pinMode:o.pinMode, floorY:o.floorY,
    spacingX, spacingY, torn:0, time:0, gust:0};
  applyPins(state);
  return state;
}
function applyPins(state){
  const {cols, points} = state;
  points.forEach(p=>p.pinned=false);
  if(state.pinMode==='all'){
    for(let x=0;x<cols;x++) points[x].pinned=true;
  } else if(state.pinMode==='ends'){
    points[0].pinned=true; points[cols-1].pinned=true;
  }
  for(const p of points) if(p.pinned){ p.px=p.x; p.py=p.y; }
}
function setPinMode(state, mode){
  if(!PIN_MODES.includes(mode)) return false;
  state.pinMode = mode; applyPins(state); return true;
}
function setFabric(state, fabric){
  if(!FABRICS[fabric]) return false;
  state.fabric = fabric; return true;
}
function fabricOf(state){ return FABRICS[state.fabric]; }

function step(state, opts){
  const o = Object.assign({dt:1/60, gravity:900, wind:0, iterations:3, drag:null}, opts||{});
  const f = fabricOf(state);
  state.time += o.dt;
  state.gust *= 0.96;
  const windAcc = o.wind*14 + state.gust*1600*Math.sin(state.time*2.1);
  const dt2 = o.dt*o.dt;
  for(const p of state.points){
    if(p.pinned) continue;
    const vx = (p.x-p.px)*f.damping, vy = (p.y-p.py)*f.damping;
    p.px = p.x; p.py = p.y;
    // 바람은 높이마다 위상이 달라 천이 물결친다
    const wave = Math.sin(state.time*3 + p.y*0.02 + p.x*0.006);
    p.x += vx + windAcc*(0.65+0.35*wave)*dt2;
    p.y += vy + o.gravity*f.weight*dt2 + Math.abs(windAcc)*0.06*wave*dt2;
    if(p.y > state.floorY){ p.y = state.floorY; p.py = p.y; p.px += (p.x-p.px)*0.4; }
  }
  if(o.drag){
    const p = state.points[o.drag.index];
    if(p && !p.pinned){
      p.x += (o.drag.x-p.x)*0.85; p.y += (o.drag.y-p.y)*0.85;
    }
  }
  for(let it=0; it<o.iterations; it++){
    for(const c of state.constraints){
      if(!c.alive) continue;
      const a = state.points[c.a], b = state.points[c.b];
      let dx = b.x-a.x, dy = b.y-a.y;
      let dist = Math.hypot(dx,dy);
      if(dist===0){ dx=0.01; dist=0.01; }
      const stretch = dist/c.rest;
      if(stretch > f.tear && !(a.pinned && b.pinned)){
        c.alive=false; state.torn++; continue;
      }
      const diff = (dist-c.rest)/dist * f.stiffness;
      const wa = a.pinned?0:1, wb = b.pinned?0:1, sum = wa+wb;
      if(!sum) continue;
      a.x += dx*diff*(wa/sum); a.y += dy*diff*(wa/sum);
      b.x -= dx*diff*(wb/sum); b.y -= dy*diff*(wb/sum);
    }
    if(o.drag){
      const p = state.points[o.drag.index];
      if(p && !p.pinned){ p.x += (o.drag.x-p.x)*0.5; p.y += (o.drag.y-p.y)*0.5; }
    }
    for(const p of state.points) if(p.y > state.floorY) p.y = state.floorY;
  }
  return state;
}
function grabNearest(state, x, y, radius){
  let best=-1, bestD=radius;
  state.points.forEach((p,i)=>{
    if(p.pinned) return;
    const d=Math.hypot(p.x-x,p.y-y);
    if(d<bestD){ bestD=d; best=i; }
  });
  return best;
}
function segDist(px,py,x1,y1,x2,y2){
  const dx=x2-x1, dy=y2-y1, len2=dx*dx+dy*dy;
  let t = len2 ? ((px-x1)*dx+(py-y1)*dy)/len2 : 0;
  t = Math.max(0, Math.min(1,t));
  return Math.hypot(px-(x1+t*dx), py-(y1+t*dy));
}
/* 자르기: 드래그 선분 근처를 지나는 제약을 끊는다 */
function cutSegment(state, x1,y1,x2,y2, radius){
  let cut=0;
  for(const c of state.constraints){
    if(!c.alive) continue;
    const a=state.points[c.a], b=state.points[c.b];
    const mx=(a.x+b.x)/2, my=(a.y+b.y)/2;
    if(segDist(mx,my,x1,y1,x2,y2) <= radius){ c.alive=false; state.torn++; cut++; }
  }
  return cut;
}
function aliveCount(state){ return state.constraints.filter(c=>c.alive).length; }

if (typeof module !== 'undefined') module.exports =
  {FABRICS, PIN_MODES, createCloth, applyPins, setPinMode, setFabric, fabricOf,
   step, grabNearest, segDist, cutSegment, aliveCount};
