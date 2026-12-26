/* 화학 실습실 Three.js 3D 장면.
   슬라이더 값을 받아 장면이 실제로 변한다. WebGL 실패 시 show()가 false를
   반환하고 앱은 기존 2D 캔버스로 폴백한다. */
import * as THREE from 'three';

const LABS3D = ['state','diffusion','boyle','charles','ratetemp','dissolve',
  'atom','shell','ion','molecule'];
let renderer=null, scene=null, camera=null, root=null, raf=null;
let failed=false, currentId=null, params={}, tick=null, labelEl=null;
let rotX=0.35, rotY=-0.5, dragging=false, lastX=0, lastY=0;

function ensureRenderer(){
  if(renderer) return true;
  if(failed) return false;
  const box=document.getElementById('scene3d');
  if(!box) return false;
  try{
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  }catch(e){ failed=true; return false; }
  if(!renderer.getContext()){ failed=true; return false; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  box.appendChild(renderer.domElement);
  labelEl=document.createElement('div');
  labelEl.className='scene3d-label';
  box.appendChild(labelEl);
  const hint=document.createElement('div');
  hint.className='scene3d-hint';
  hint.textContent='끌어서 돌려보기';
  box.appendChild(hint);
  scene=new THREE.Scene();
  camera=new THREE.PerspectiveCamera(42,1.5,0.1,100);
  camera.position.set(0,2.2,11);
  camera.lookAt(0,0,0);
  scene.add(new THREE.AmbientLight(0xffffff,0.85));
  const key=new THREE.DirectionalLight(0xffffff,1.6);
  key.position.set(4,7,6); scene.add(key);
  const fill=new THREE.DirectionalLight(0xdfeaff,0.5);
  fill.position.set(-6,2,-4); scene.add(fill);
  root=new THREE.Group(); scene.add(root);
  const resize=()=>{
    const w=box.clientWidth||640, h=box.clientHeight||420;
    renderer.setSize(w,h);
    camera.aspect=w/h; camera.updateProjectionMatrix();
  };
  resize();
  if(window.ResizeObserver) new ResizeObserver(resize).observe(box);
  box.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;
    box.setPointerCapture&&box.setPointerCapture(e.pointerId);});
  box.addEventListener('pointermove',e=>{
    if(!dragging) return;
    rotY+=(e.clientX-lastX)*0.008;
    rotX=Math.max(-1.1,Math.min(1.1,rotX+(e.clientY-lastY)*0.008));
    lastX=e.clientX;lastY=e.clientY;
  });
  const end=()=>{dragging=false;};
  box.addEventListener('pointerup',end);
  box.addEventListener('pointercancel',end);
  return true;
}
function clearRoot(){
  while(root.children.length){
    const c=root.children.pop();
    c.traverse(o=>{ if(o.geometry)o.geometry.dispose();
      if(o.material){(Array.isArray(o.material)?o.material:[o.material])
        .forEach(m=>{if(m.map)m.map.dispose();m.dispose();});} });
  }
  tick=null;
}
const MAT=(color,opts={})=>new THREE.MeshStandardMaterial(
  {color,roughness:0.35,metalness:0.05,...opts});
function ball(r,color,opts){ return new THREE.Mesh(
  new THREE.SphereGeometry(r,24,18),MAT(color,opts)); }
function boxEdges(w,h,d,color=0x8a927f){
  const g=new THREE.EdgesGeometry(new THREE.BoxGeometry(w,h,d));
  return new THREE.LineSegments(g,new THREE.LineBasicMaterial(
    {color,transparent:true,opacity:0.75}));
}
function glassBox(w,h,d){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
    new THREE.MeshPhysicalMaterial({color:0xcfe4ee,transparent:true,
      opacity:0.13,roughness:0.1,side:THREE.DoubleSide,depthWrite:false}));
  const grp=new THREE.Group(); grp.add(m); grp.add(boxEdges(w,h,d));
  return grp;
}
function textSprite(text,scale=1,color='#22271f'){
  const cv=document.createElement('canvas'); cv.width=256; cv.height=128;
  const c=cv.getContext('2d');
  c.font='700 72px sans-serif'; c.textAlign='center'; c.textBaseline='middle';
  c.fillStyle=color; c.fillText(text,128,68);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial(
    {map:new THREE.CanvasTexture(cv),transparent:true,depthTest:false}));
  sp.scale.set(1.1*scale,0.55*scale,1);
  return sp;
}
const rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- 입자 상자 (상태·확산·반응속도) ---------- */
function buildParticles(id){
  const N=id==='ratetemp'?56:90;
  const W=6.4,H=4.2,D=3.4;
  root.add(glassBox(W,H,D));
  const geo=new THREE.SphereGeometry(0.17,18,14);
  const cols=id==='diffusion'?[0x7a5aa0]:id==='ratetemp'?[0xef6c00,0x1d6f5f]:[0x3d7ea6];
  const inst=new THREE.InstancedMesh(geo,MAT(0xffffff),N);
  const dummy=new THREE.Object3D(), col=new THREE.Color();
  const ps=[];
  for(let i=0;i<N;i++){
    const home=new THREE.Vector3(
      -W/2+0.55+(i%6)*(W-1.1)/5,
      -H/2+0.45+Math.floor(i/6)%5*(H-0.9)/4,
      -D/2+0.5+Math.floor(i/30)*(D-1)/2);
    ps.push({p:home.clone(),home,
      v:new THREE.Vector3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize(),
      phase:Math.random()*Math.PI*2});
    inst.setColorAt(i,col.setHex(cols[i%cols.length]));
  }
  if(inst.instanceColor) inst.instanceColor.needsUpdate=true;
  root.add(inst);
  let flash=0;
  tick=(t,dt)=>{
    const v=params;
    let speed=1, mode='gas';
    if(id==='state'){
      mode=v.temp<0?'solid':v.temp<100?'liquid':'gas';
      speed=0.25+Math.max(0,v.temp+20)/45;
      labelEl.textContent=v.temp<0?'고체 — 제자리에서 떨기만 해요'
        :v.temp<100?'액체 — 스치며 흘러요':'기체 — 빈 공간을 날아다녀요';
    }else if(id==='diffusion'){
      speed=0.35+v.temp/28;
      labelEl.textContent='향기 입자가 골고루 퍼지는 중';
    }else{
      speed=0.35+Math.pow(2,(v.temp-25)/10)/2.2;
      labelEl.textContent='온도가 높을수록 충돌이 잦아져요';
    }
    const topY=mode==='liquid'?-H/2+H*0.58:H/2-0.2;
    ps.forEach((pt,i)=>{
      if(mode==='solid'){
        const amp=0.03+speed*0.05;
        pt.p.set(pt.home.x+Math.sin(t*9+pt.phase)*amp,
                 pt.home.y+Math.cos(t*11+pt.phase*2)*amp,
                 pt.home.z+Math.sin(t*8+pt.phase*3)*amp);
      }else{
        if(id==='diffusion'&&pt.p.x<-W/2+0.3&&t<0.1) pt.p.x=-W/2+rnd(0.2,1.2);
        pt.p.addScaledVector(pt.v,speed*dt*1.7);
        const lo=new THREE.Vector3(-W/2+0.2,-H/2+0.2,-D/2+0.2);
        const hi=new THREE.Vector3(W/2-0.2,topY,D/2-0.2);
        ['x','y','z'].forEach(ax=>{
          if(pt.p[ax]<lo[ax]){pt.p[ax]=lo[ax];pt.v[ax]=Math.abs(pt.v[ax]);flash=1;}
          if(pt.p[ax]>hi[ax]){pt.p[ax]=hi[ax];pt.v[ax]=-Math.abs(pt.v[ax]);flash=1;}
        });
        if(mode==='liquid') pt.p.y+=Math.sin(t*2+pt.phase)*0.0015;
      }
      dummy.position.copy(pt.p);
      const s=(id==='ratetemp'&&flash>0.6)?1.25:1;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      inst.setMatrixAt(i,dummy.matrix);
    });
    flash*=0.85;
    inst.instanceMatrix.needsUpdate=true;
  };
}

/* ---------- 기체 실린더 (보일·샤를) ---------- */
function buildGas(id){
  const R=1.55, baseY=-2.1, maxH=4.4;
  const cyl=new THREE.Mesh(new THREE.CylinderGeometry(R,R,maxH,40,1,true),
    new THREE.MeshPhysicalMaterial({color:0xcfe4ee,transparent:true,opacity:0.16,
      roughness:0.1,side:THREE.DoubleSide,depthWrite:false}));
  cyl.position.y=baseY+maxH/2; root.add(cyl);
  const bottom=new THREE.Mesh(new THREE.CylinderGeometry(R,R,0.12,40),MAT(0x9db8ad));
  bottom.position.y=baseY; root.add(bottom);
  const piston=new THREE.Mesh(new THREE.CylinderGeometry(R-0.04,R-0.04,0.34,40),
    MAT(0xb3541e));
  root.add(piston);
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.13,1.6,16),MAT(0x8a927f));
  root.add(rod);
  const N=64, geo=new THREE.SphereGeometry(0.15,16,12);
  const inst=new THREE.InstancedMesh(geo,MAT(id==='boyle'?0x3d7ea6:0xe08a2e),N);
  root.add(inst);
  const ps=Array.from({length:N},()=>({
    p:new THREE.Vector3(rnd(-1,1),rnd(0,2),rnd(-1,1)),
    v:new THREE.Vector3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize()}));
  const dummy=new THREE.Object3D();
  let curH=2;
  tick=(t,dt)=>{
    const v=params;
    const vol=id==='boyle'?v.vol0/Math.max(v.press,0.01)
      :v.vol0*(273+v.temp)/273;
    const targetH=Math.max(0.55,Math.min(maxH-0.3,vol*0.42));
    curH+=(targetH-curH)*Math.min(1,dt*4);
    piston.position.y=baseY+curH+0.17;
    rod.position.y=baseY+curH+0.34+0.8;
    const speed=id==='boyle'?1.15:0.35+Math.sqrt(Math.max(273+v.temp,1))/13;
    labelEl.textContent=id==='boyle'
      ?`압력 ${v.press}기압 · 부피 ${vol.toFixed(2)}L — 피스톤이 눌려요`
      :`${v.temp}℃ · 부피 ${vol.toFixed(2)}L — 입자가 빨라져 피스톤을 밀어요`;
    ps.forEach((pt,i)=>{
      pt.p.addScaledVector(pt.v,speed*dt*1.9);
      const rr=Math.hypot(pt.p.x,pt.p.z), lim=R-0.18;
      if(rr>lim){
        const nx=pt.p.x/rr,nz=pt.p.z/rr;
        const dot=pt.v.x*nx+pt.v.z*nz;
        pt.v.x-=2*dot*nx; pt.v.z-=2*dot*nz;
        pt.p.x=nx*lim; pt.p.z=nz*lim;
      }
      if(pt.p.y<0.18){pt.p.y=0.18;pt.v.y=Math.abs(pt.v.y);}
      if(pt.p.y>curH-0.15){pt.p.y=curH-0.15;pt.v.y=-Math.abs(pt.v.y);}
      dummy.position.set(pt.p.x,baseY+pt.p.y,pt.p.z);
      dummy.updateMatrix(); inst.setMatrixAt(i,dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate=true;
  };
}

/* ---------- 용해: 결정이 풀리는 모습 ---------- */
function buildDissolve(){
  const W=6.2,H=4.0,D=3.2;
  root.add(glassBox(W,H,D));
  const water=new THREE.Mesh(new THREE.BoxGeometry(W-0.1,H*0.66,D-0.1),
    new THREE.MeshPhysicalMaterial({color:0x7fb3d5,transparent:true,opacity:0.28,
      roughness:0.15,depthWrite:false}));
  water.position.y=-H/2+H*0.33; root.add(water);
  const N=80;
  const inst=new THREE.InstancedMesh(new THREE.SphereGeometry(0.16,16,12),
    MAT(0xffffff),N);
  root.add(inst);
  const col=new THREE.Color();
  const ps=[];
  for(let i=0;i<N;i++){
    const home=new THREE.Vector3(-1.9+(i%8)*0.54,-H/2+0.3+Math.floor(i/8)%5*0.5,
      -0.8+Math.floor(i/40)*1.6);
    ps.push({home,p:home.clone(),
      v:new THREE.Vector3(rnd(-1,1),rnd(-0.4,1),rnd(-1,1)).normalize(),
      phase:Math.random()*Math.PI*2});
    inst.setColorAt(i,col.setHex(i%2?0x2e7d6b:0xf2e6c9));
  }
  if(inst.instanceColor) inst.instanceColor.needsUpdate=true;
  const dummy=new THREE.Object3D();
  tick=(t,dt)=>{
    const frac=Math.max(0,Math.min(1,params.dissolvedFrac??1));
    const dissolved=Math.round(N*frac);
    labelEl.textContent=frac>=1?'모두 녹아 입자가 골고루 퍼졌어요'
      :'녹지 않은 결정이 바닥에 남아 있어요';
    ps.forEach((pt,i)=>{
      if(i<dissolved){
        pt.p.addScaledVector(pt.v,dt*0.85);
        const lo=new THREE.Vector3(-W/2+0.25,-H/2+0.25,-D/2+0.25);
        const hi=new THREE.Vector3(W/2-0.25,-H/2+H*0.66-0.2,D/2-0.25);
        ['x','y','z'].forEach(ax=>{
          if(pt.p[ax]<lo[ax]){pt.p[ax]=lo[ax];pt.v[ax]=Math.abs(pt.v[ax]);}
          if(pt.p[ax]>hi[ax]){pt.p[ax]=hi[ax];pt.v[ax]=-Math.abs(pt.v[ax]);}
        });
      }else{
        pt.p.lerp(pt.home,Math.min(1,dt*3));
        pt.p.x+=Math.sin(t*6+pt.phase)*0.004;
      }
      dummy.position.copy(pt.p); dummy.updateMatrix();
      inst.setMatrixAt(i,dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate=true;
  };
}

/* ---------- 원자 모형 ---------- */
function buildAtom(){
  const grp=new THREE.Group(); root.add(grp);
  let builtKey='';
  tick=(t)=>{
    const v=params;
    const key=`${v.p},${v.n},${v.e},${v.scale||1}`;
    if(key!==builtKey){
      builtKey=key;
      while(grp.children.length) grp.remove(grp.children[0]);
      const scale=v.scale||1;
      const total=Math.min(v.p+v.n,42);
      for(let i=0;i<total;i++){
        const a=i*2.39996, rr=0.16+0.34*Math.sqrt(i/total);
        const b=ball(0.21*scale,i<v.p?0xc62828:0x9e9e9e);
        b.position.set(Math.cos(a)*rr,Math.sin(a*1.7)*rr*0.8,Math.sin(a)*rr);
        grp.add(b);
      }
      let left=v.e; const shells=[];
      for(const cap of[2,8,8,18]){const take=Math.min(cap,left);
        if(take>0)shells.push(take); left-=take; if(!left)break;}
      shells.forEach((count,si)=>{
        const r=(1.25+si*0.78)*scale;
        const ring=new THREE.Mesh(new THREE.TorusGeometry(r,0.016,8,90),
          new THREE.MeshBasicMaterial({color:0x8a927f,transparent:true,opacity:0.55}));
        ring.rotation.x=Math.PI/2.4+si*0.35;
        ring.userData={shell:si,count,r};
        grp.add(ring);
        for(let j=0;j<count;j++){
          const e=ball(0.13,0x3949ab);
          e.userData={electron:true,shell:si,idx:j,count,r};
          grp.add(e);
        }
      });
      labelEl.textContent=`양성자 ${v.p} · 중성자 ${v.n} · 전자 ${v.e}`;
    }
    grp.children.forEach(o=>{
      if(o.userData.electron){
        const {shell,idx,count,r}=o.userData;
        const a=idx/count*Math.PI*2+t*(1.5-shell*0.22);
        const tilt=Math.PI/2.4+shell*0.35;
        const x=Math.cos(a)*r, y0=Math.sin(a)*r;
        o.position.set(x,y0*Math.cos(tilt),y0*Math.sin(tilt));
      }
    });
  };
}

/* ---------- 분자 조립 ---------- */
const EL_STYLE={H:{r:0.34,c:0xf4f4f4},O:{r:0.52,c:0xc62828},
  C:{r:0.5,c:0x37474f},N:{r:0.5,c:0x3949ab}};
function moleculeLayout(counts){
  const key=['H','O','C','N'].map(el=>counts[el]||0).join(',');
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const known={
    '2,1,0,0':[['O',V(0,0.35,0)],['H',V(-1.15,-0.55,0)],['H',V(1.15,-0.55,0)]],
    '0,2,1,0':[['C',V(0,0,0)],['O',V(-1.5,0,0)],['O',V(1.5,0,0)]],
    '4,0,1,0':[['C',V(0,0,0)],['H',V(1.05,0.75,0.6)],['H',V(-1.05,0.75,-0.6)],
               ['H',V(-0.65,-0.85,0.85)],['H',V(0.65,-0.85,-0.85)]],
    '3,0,0,1':[['N',V(0,0.55,0)],['H',V(-1.1,-0.6,0.45)],['H',V(1.1,-0.6,0.45)],
               ['H',V(0,-0.6,-1.05)]],
    '2,0,0,0':[['H',V(-0.65,0,0)],['H',V(0.65,0,0)]],
    '0,2,0,0':[['O',V(-0.85,0,0)],['O',V(0.85,0,0)]],
    '0,0,0,2':[['N',V(-0.85,0,0)],['N',V(0.85,0,0)]],
    '1,1,0,0':[['O',V(-0.7,0,0)],['H',V(0.7,0,0)]],
  };
  if(known[key]) return known[key];
  const atoms=[];
  for(const el of['C','N','O','H'])
    for(let i=0;i<(counts[el]||0);i++) atoms.push(el);
  if(!atoms.length) return [];
  if(atoms.length===1) return [[atoms[0],V(0,0,0)]];
  const center=atoms[0], rest=atoms.slice(1);
  const out=[[center,V(0,0,0)]];
  rest.forEach((el,i)=>{
    const a=i/rest.length*Math.PI*2;
    out.push([el,V(Math.cos(a)*1.55,Math.sin(a)*1.1,(i%2?0.7:-0.7))]);
  });
  return out;
}
function bond(a,b){
  const dir=new THREE.Vector3().subVectors(b,a);
  const len=dir.length();
  const m=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,len,12),
    MAT(0xb9c0ae));
  m.position.copy(a).addScaledVector(dir,0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  return m;
}
function buildMolecule(){
  const grp=new THREE.Group(); root.add(grp);
  let builtKey='';
  tick=(t)=>{
    const counts=params.counts||{H:0,O:0,C:0,N:0};
    const key=['H','O','C','N'].map(el=>counts[el]||0).join(',');
    if(key!==builtKey){
      builtKey=key;
      while(grp.children.length) grp.remove(grp.children[0]);
      const layout=moleculeLayout(counts);
      layout.forEach(([el,pos],i)=>{
        if(i>0) grp.add(bond(layout[0][1],pos));
        const st=EL_STYLE[el];
        const b=ball(st.r,st.c); b.position.copy(pos); grp.add(b);
        const sp=textSprite(el,0.85,el==='H'?'#22271f':'#ffffff');
        sp.position.copy(pos); grp.add(sp);
      });
      labelEl.textContent=params.name||'원자를 넣어 보세요';
    }
    if(!dragging) grp.rotation.y=t*0.45;
    grp.rotation.x=Math.sin(t*0.4)*0.18;
  };
}

const BUILDERS={
  state:()=>buildParticles('state'),
  diffusion:()=>buildParticles('diffusion'),
  ratetemp:()=>buildParticles('ratetemp'),
  boyle:()=>buildGas('boyle'),
  charles:()=>buildGas('charles'),
  dissolve:buildDissolve,
  atom:buildAtom, shell:buildAtom, ion:buildAtom,
  molecule:buildMolecule,
};

function loop(ms){
  raf=requestAnimationFrame(loop);
  const t=ms/1000;
  const dt=Math.min(0.05,loop.last?t-loop.last:0.016);
  loop.last=t;
  root.rotation.x=rotX; root.rotation.y=rotY;
  if(tick) tick(t,dt);
  renderer.render(scene,camera);
}

window.Chem3D={
  labs:LABS3D,
  show(id,p){
    if(!LABS3D.includes(id)) return false;
    if(!ensureRenderer()) return false;
    params=p||{};
    const box=document.getElementById('scene3d');
    box.hidden=false;
    if(currentId!==id){
      currentId=id;
      clearRoot();
      try{ BUILDERS[id](); }
      catch(e){ failed=true; box.hidden=true; return false; }
    }
    if(!raf){ loop.last=0; raf=requestAnimationFrame(loop); }
    return true;
  },
  hide(){
    const box=document.getElementById('scene3d');
    if(box) box.hidden=true;
    if(raf) cancelAnimationFrame(raf);
    raf=null; currentId=null;
  },
};
window.dispatchEvent(new Event('chem3d-ready'));
