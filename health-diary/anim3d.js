'use strict';
/* 3D 운동 뷰어: 카드 썸네일은 2D 실루엣, 누르면 이 뷰어에서 3D 사람이 움직인다.
   카드마다 WebGL 컨텍스트를 만들면 브라우저가 죽으므로 렌더러는 모달 하나만 재사용한다.
   관절 키프레임(73패턴)은 2D와 같은 poseAt를 쓰고, 좌표를 3D로 옮겨 캡슐형 몸에 입힌다. */
const BODY3D={
  male:{label:'남성',headR:0.24,shoulder:0.34,chestR:0.36,waistR:0.30,hipR:0.32,hipW:0.30,
    upperArm:0.135,forearm:0.105,thigh:0.185,calf:0.125,hair:'short',leggings:false,chestBump:0},
  female:{label:'여성',headR:0.22,shoulder:0.27,chestR:0.31,waistR:0.24,hipR:0.34,hipW:0.36,
    upperArm:0.105,forearm:0.085,thigh:0.175,calf:0.11,hair:'ponytail',leggings:true,chestBump:0.10}
};
function body3dParams(sex){ return BODY3D[sex==='female'?'female':'male']; }
/* 2D 관절 좌표(0~100, 바닥 92)를 3D로: x 오른쪽, y 위, z는 가까운 쪽 + */
function jointTo3D(p,z){ return [(p[0]-50)/28,(92-p[1])/28,z||0]; }
const SEG_Z={sh:0.17,el:0.19,wr:0.19,el2:-0.17,wr2:-0.19,kn:0.15,an:0.15,kn2:-0.15,an2:-0.15,
  head:0,neck:0,hip:0};
function pose3D(pose){
  const out={};
  for(const j of Object.keys(SEG_Z)) out[j]=jointTo3D(pose[j],SEG_Z[j]);
  return out;
}
const PART_SEGMENT3D={'가슴':['chest'],'등':['torso'],'어깨':['nearUpperArm','farUpperArm'],
  '이두':['nearUpperArm','farUpperArm'],'삼두':['nearUpperArm','farUpperArm'],'복근':['torso'],
  '대퇴':['nearThigh','farThigh'],'햄스트링':['nearThigh','farThigh'],
  '종아리':['nearCalf','farCalf'],'둔근':['pelvis'],'전신':['torso','nearThigh','farThigh']};

if(typeof document!=='undefined'){
const viewer={renderer:null,scene:null,camera:null,body:null,props:null,open:false,
  pattern:'squat',prop:'none',part:'전신',az:0.7,pol:1.15,dist:5.2,auto:false,raf:null,last:null};
const MATS={};
function mat(name,color,rough){
  if(!MATS[name]) MATS[name]=new THREE.MeshStandardMaterial({color,roughness:rough===undefined?0.75:rough});
  return MATS[name];
}
function segMesh(material){
  const g=new THREE.Group();
  const cyl=new THREE.Mesh(new THREE.CylinderGeometry(1,0.82,1,14),material);
  const bulge=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),material);
  const capA=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),material);
  const capB=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),material);
  g.add(cyl,bulge,capA,capB);
  g.userData={cyl,bulge,capA,capB,material};
  return g;
}
const UP=typeof THREE!=='undefined'?new THREE.Vector3(0,1,0):null;
function placeSeg(g,a,b,r,bulgeScale){
  const va=new THREE.Vector3(...a), vb=new THREE.Vector3(...b);
  const dir=vb.clone().sub(va), len=Math.max(dir.length(),0.001);
  const mid=va.clone().add(vb).multiplyScalar(0.5);
  const q=new THREE.Quaternion().setFromUnitVectors(UP,dir.clone().normalize());
  const u=g.userData;
  u.cyl.position.copy(mid); u.cyl.quaternion.copy(q); u.cyl.scale.set(r,len,r);
  const bp=va.clone().lerp(vb,0.36);
  u.bulge.position.copy(bp); u.bulge.quaternion.copy(q);
  u.bulge.scale.set(r*(bulgeScale||1.18),len*0.34,r*(bulgeScale||1.18));
  u.capA.position.copy(va); u.capA.scale.setScalar(r);
  u.capB.position.copy(vb); u.capB.scale.setScalar(r*0.82);
}
function buildBody(){
  const skin=mat('skin',0xd9a077,0.65), shirt=mat('shirt',0x5b84a8,0.85),
    shorts=mat('shorts',0x3c4a56,0.9), leggings=mat('leggings',0x6a5a7a,0.9),
    hairM=mat('hair',0x3a2e28,0.95), shoe=mat('shoe',0x2a2c30,0.9);
  const B={mats:{skin,shirt,shorts,leggings,hair:hairM,shoe}};
  const add=(name,mesh)=>{B[name]=mesh;viewer.scene.add(mesh);return mesh;};
  add('farThigh',segMesh(leggings)); add('farCalf',segMesh(leggings));
  add('nearThigh',segMesh(leggings)); add('nearCalf',segMesh(leggings));
  add('farUpperArm',segMesh(skin)); add('farForearm',segMesh(skin));
  add('nearUpperArm',segMesh(skin)); add('nearForearm',segMesh(skin));
  add('farSleeve',segMesh(shirt)); add('nearSleeve',segMesh(shirt));
  add('torso',segMesh(shirt));
  B.pelvis=add('pelvis',new THREE.Mesh(new THREE.SphereGeometry(1,20,14),shorts));
  B.chest=add('chest',new THREE.Mesh(new THREE.SphereGeometry(1,20,14),shirt));
  B.chestBump=add('chestBump',new THREE.Mesh(new THREE.SphereGeometry(1,16,12),shirt));
  B.head=add('head',new THREE.Mesh(new THREE.SphereGeometry(1,22,16),skin));
  B.hair=add('hair',new THREE.Mesh(new THREE.SphereGeometry(1,22,16),hairM));
  B.ponytail=add('ponytail',segMesh(hairM));
  B.neck=add('neck',segMesh(skin));
  for(const n of ['nearHand','farHand'])
    B[n]=add(n,new THREE.Mesh(new THREE.SphereGeometry(0.09,14,10),skin));
  for(const n of ['nearFoot','farFoot'])
    B[n]=add(n,new THREE.Mesh(new THREE.BoxGeometry(0.34,0.09,0.13),shoe));
  return B;
}
function lerp3(a,b,t){ return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]; }
function updateBody(pose,sex,phase){
  const B=viewer.body, P=body3dParams(sex), p=pose3D(pose);
  const legMat=P.leggings?B.mats.leggings:B.mats.skin;
  for(const n of ['nearThigh','farThigh','nearCalf','farCalf'])
    n && B[n].traverse(o=>{if(o.isMesh)o.material=legMat;});
  placeSeg(B.nearThigh,p.hip,p.kn,P.thigh,1.22);
  placeSeg(B.farThigh,p.hip,p.kn2,P.thigh*0.94,1.22);
  placeSeg(B.nearCalf,p.kn,p.an,P.calf,1.3);
  placeSeg(B.farCalf,p.kn2,p.an2,P.calf*0.94,1.3);
  placeSeg(B.nearUpperArm,p.sh,p.el,P.upperArm,1.28);
  placeSeg(B.farUpperArm,p.sh,p.el2,P.upperArm*0.94,1.28);
  placeSeg(B.nearForearm,p.el,p.wr,P.forearm,1.2);
  placeSeg(B.farForearm,p.el2,p.wr2,P.forearm*0.94,1.2);
  placeSeg(B.nearSleeve,p.sh,lerp3(p.sh,p.el,0.45),P.upperArm+0.025,1.15);
  placeSeg(B.farSleeve,p.sh,lerp3(p.sh,p.el2,0.45),P.upperArm*0.94+0.025,1.15);
  placeSeg(B.torso,p.neck,p.hip,P.waistR+0.05,1.12);
  const chestPos=lerp3(p.neck,p.hip,0.3);
  B.chest.position.set(...chestPos);
  const breath=1+0.03*Math.sin(phase*Math.PI*4);
  B.chest.scale.set(P.chestR*breath,P.chestR*1.25,P.shoulder+0.10);
  B.chestBump.visible=P.chestBump>0;
  if(P.chestBump>0){
    B.chestBump.position.set(chestPos[0]+P.chestR*0.75,chestPos[1]-0.04,0);
    B.chestBump.scale.set(P.chestBump*1.4,P.chestBump*1.7,P.shoulder*0.72);
  }
  B.pelvis.position.set(...p.hip);
  B.pelvis.scale.set(P.hipR,P.hipR*0.92,P.hipW+0.08);
  placeSeg(B.neck,lerp3(p.neck,p.hip,0.1),lerp3(p.head,p.neck,0.3),0.10,1.02);
  B.head.position.set(...p.head); B.head.scale.set(P.headR,P.headR*1.12,P.headR*0.92);
  /* 머리: 뒤쪽(-x)으로 살짝 덮는 캡. 여성은 포니테일이 주기에 맞춰 흔들린다 */
  B.hair.position.set(p.head[0]-P.headR*0.28,p.head[1]+P.headR*0.34,0);
  B.hair.scale.set(P.headR*1.02,P.headR*0.92,P.headR*0.98);
  B.ponytail.visible=P.hair==='ponytail';
  if(B.ponytail.visible){
    const sway=Math.sin(phase*Math.PI*2-0.9)*0.14;
    const root=[p.head[0]-P.headR*0.85,p.head[1]+P.headR*0.55,0];
    const tip=[root[0]-0.16+sway,root[1]-0.52,sway*0.4];
    placeSeg(B.ponytail,root,tip,0.075,1.25);
  }
  B.nearHand.position.set(...p.wr); B.farHand.position.set(...p.wr2);
  B.nearFoot.position.set(p.an[0]+0.09,Math.max(p.an[1]-0.05,0.045),p.an[2]);
  B.farFoot.position.set(p.an2[0]+0.09,Math.max(p.an2[1]-0.05,0.045),p.an2[2]);
  /* 목표 부위 강조 */
  const hl=new Set(PART_SEGMENT3D[viewer.part]||[]);
  for(const [name,obj] of Object.entries(B)){
    if(name==='mats'||!obj||!obj.traverse)continue;
    obj.traverse(o=>{
      if(!o.isMesh)return;
      if(!o.userData.baseMat)o.userData.baseMat=o.material;
      o.material=hl.has(name)?mat('highlight',0x8fbc94,0.6):o.userData.baseMat;
    });
  }
  /* 다리 색은 성별(레깅스/맨다리)이 매 프레임 다시 정하므로 강조 뒤에도 유지 */
  return p;
}
function clearGroup(g){
  while(g.children.length){
    const c=g.children.pop();
    c.traverse(o=>{if(o.geometry)o.geometry.dispose();});
  }
}
function box(w,h,d,color,x,y,z){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat('prop'+color,color,0.85));
  m.position.set(x,y,z); return m;
}
function cylZ(r,len,color){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,18),mat('prop'+color,color,0.6));
  m.rotation.x=Math.PI/2; return m;
}
function buildProps(prop){
  clearGroup(viewer.props);
  const g=viewer.props, steel=0x9aa0a8, dark=0x2a2c30;
  const moving=new THREE.Group(); moving.name='moving'; g.add(moving);
  if(prop.includes('barbell')||prop.includes('dumbbell')){
    const big=prop.includes('barbell');
    moving.add(cylZ(0.03,big?1.9:0.62,steel));
    for(const s of [-1,1]){
      const plate=cylZ(big?0.34:0.17,0.09,dark);
      plate.position.z=s*(big?0.82:0.26); moving.add(plate);
      if(big){const p2=cylZ(0.27,0.07,dark);p2.position.z=s*0.70;moving.add(p2);}
    }
  }
  if(prop==='kettlebell'){
    const ball=new THREE.Mesh(new THREE.SphereGeometry(0.17,18,14),mat('kb',dark,0.6));
    ball.position.y=-0.22; moving.add(ball);
    const handle=new THREE.Mesh(new THREE.TorusGeometry(0.13,0.03,10,20),mat('kb',dark,0.6));
    handle.position.y=-0.05; moving.add(handle);
  }
  if(prop.includes('bench')) g.add(box(2.0,0.14,0.55,0x3c4a56,-0.25,0.92,0),box(0.12,0.85,0.5,dark,-1.05,0.45,0),box(0.12,0.85,0.5,dark,0.55,0.45,0));
  if(prop==='bar'){
    const bar=cylZ(0.035,1.7,steel); bar.position.set(0,2.93,0); g.add(bar);
    g.add(box(0.08,2.93,0.08,dark,0,1.46,0.82),box(0.08,2.93,0.08,dark,0,1.46,-0.82));
  }
  if(prop==='machine') g.add(box(0.55,2.7,0.9,0x3c4a56,1.45,1.35,0),box(0.9,0.14,0.7,dark,1.1,0.95,0));
  if(prop==='chair') g.add(box(0.62,0.1,0.55,0x3c4a56,1.05,1.5,0),box(0.08,1.5,0.08,dark,1.3,0.75,0.22),box(0.08,1.5,0.08,dark,1.3,0.75,-0.22));
  if(prop.includes('box')) g.add(box(0.85,0.62,0.7,0x3c4a56,0.85,0.31,0));
  if(prop==='wall') g.add(box(0.1,3.3,2.2,0x555a61,-1.25,1.65,0));
  if(prop==='cable'){
    g.add(box(0.4,3.1,0.7,0x3c4a56,1.5,1.55,0));
    const geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(1.4,2.93,0),new THREE.Vector3(0,1.5,0.19)]);
    const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0x9aa0a8}));
    line.name='cableLine'; g.add(line);
  }
  if(prop==='rope'||prop==='towel'){
    const geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,0),new THREE.Vector3(0.5,-0.25,0),new THREE.Vector3(1.0,-0.05,0)]);
    const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0x9aa0a8}));
    moving.add(line);
  }
}
function updateProps(p){
  const moving=viewer.props.children.find(c=>c.name==='moving');
  if(moving){
    const anchor=viewer.prop==='barbell-back'?p.neck:p.wr;
    moving.position.set(anchor[0],anchor[1],0);
  }
  const cable=viewer.props.children.find(c=>c.name==='cableLine');
  if(cable){
    const pos=cable.geometry.attributes.position;
    pos.setXYZ(1,p.wr[0],p.wr[1],p.wr[2]); pos.needsUpdate=true;
  }
}
function initViewer(){
  if(viewer.renderer)return true;
  if(typeof THREE==='undefined')return false;
  const canvas=document.querySelector('#view3d-canvas');
  viewer.renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  viewer.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  viewer.scene=new THREE.Scene();
  viewer.scene.background=new THREE.Color(0x222428);
  viewer.camera=new THREE.PerspectiveCamera(42,1,0.1,50);
  viewer.scene.add(new THREE.HemisphereLight(0xffffff,0x333840,1.05));
  const key=new THREE.DirectionalLight(0xffffff,1.6); key.position.set(3,5,4); viewer.scene.add(key);
  const rim=new THREE.DirectionalLight(0xbcd3e8,0.7); rim.position.set(-4,3,-3); viewer.scene.add(rim);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(2.6,40),mat('floor',0x2a2c30,0.95));
  floor.rotation.x=-Math.PI/2; floor.position.y=0; viewer.scene.add(floor);
  const grid=new THREE.GridHelper(5.2,13,0x3a3d42,0x33363c); grid.position.y=0.01; viewer.scene.add(grid);
  viewer.props=new THREE.Group(); viewer.scene.add(viewer.props);
  viewer.body=buildBody();
  /* 드래그 회전 */
  let drag=null;
  canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return;
    viewer.az-=(e.clientX-drag.x)*0.008;
    viewer.pol=Math.min(1.45,Math.max(0.35,viewer.pol-(e.clientY-drag.y)*0.006));
    drag={x:e.clientX,y:e.clientY};
  });
  canvas.addEventListener('pointerup',()=>drag=null);
  canvas.addEventListener('wheel',e=>{e.preventDefault();
    viewer.dist=Math.min(8,Math.max(3,viewer.dist+e.deltaY*0.005));},{passive:false});
  return true;
}
function viewerLoop(ts){
  viewer.raf=null;
  if(!viewer.open)return;
  if(viewer.last===null)viewer.last=ts;
  const dt=Math.min(100,ts-viewer.last); viewer.last=ts;
  if(animState.playing){
    animPhase+=dt/2200*animState.speed;
    if(animPhase>=1){ if(animState.repeat)animPhase%=1; else {animPhase=1;animState.playing=false;syncAnimControls();} }
  }
  if(viewer.auto)viewer.az+=dt*0.00035;
  const pose=poseAt(viewer.pattern,animState.playing?animPhase:0.35);
  const p=updateBody(pose,animState.sex,animPhase);
  updateProps(p);
  const canvas=viewer.renderer.domElement;
  const w=canvas.clientWidth||320, h=canvas.clientHeight||320;
  if(canvas.width!==Math.round(w*viewer.renderer.getPixelRatio())){
    viewer.renderer.setSize(w,h,false);
    viewer.camera.aspect=w/h; viewer.camera.updateProjectionMatrix();
  }
  const target=new THREE.Vector3(0,1.45,0);
  viewer.camera.position.set(
    target.x+viewer.dist*Math.sin(viewer.pol)*Math.sin(viewer.az),
    target.y+viewer.dist*Math.cos(viewer.pol),
    target.z+viewer.dist*Math.sin(viewer.pol)*Math.cos(viewer.az));
  viewer.camera.lookAt(target);
  viewer.renderer.render(viewer.scene,viewer.camera);
  viewer.raf=requestAnimationFrame(viewerLoop);
}
function open3D(pattern,prop,part,label){
  viewer.pattern=pattern; viewer.prop=prop; viewer.part=part||'전신';
  const modal=document.querySelector('#view3d');
  document.querySelector('#view3d-title').textContent=label||'운동 동작';
  modal.hidden=false; viewer.open=true; viewer.last=null;
  const ok=initViewer();
  document.querySelector('#view3d-canvas').hidden=!ok;
  const fb=document.querySelector('#view3d-fallback');
  fb.hidden=ok;
  if(ok){
    buildProps(prop);
    if(!viewer.raf)viewer.raf=requestAnimationFrame(viewerLoop);
  }else{
    /* Three.js CDN 실패 시 2D 실루엣을 크게 보여준다 */
    fb.innerHTML='<p class="muted">3D를 불러오지 못해 2D 동작으로 보여드립니다.</p>'
      +animHtml(pattern,prop,part,label,'large');
    initAnims(fb);
  }
}
function close3D(){
  viewer.open=false;
  if(viewer.raf)cancelAnimationFrame(viewer.raf);
  viewer.raf=null;
  document.querySelector('#view3d').hidden=true;
}
function bindViewer(){
  const modal=document.querySelector('#view3d'); if(!modal)return;
  document.querySelector('#view3d-close').onclick=close3D;
  modal.addEventListener('click',e=>{if(e.target===modal)close3D();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&viewer.open)close3D();});
  document.querySelector('#view3d-front').onclick=()=>{viewer.az=0;viewer.pol=1.15;};
  document.querySelector('#view3d-side').onclick=()=>{viewer.az=Math.PI/2;viewer.pol=1.15;};
  document.querySelector('#view3d-auto').onclick=e=>{
    viewer.auto=!viewer.auto;
    e.currentTarget.textContent=viewer.auto?'자동 회전 켜짐':'자동 회전 꺼짐';
    e.currentTarget.setAttribute('aria-pressed',viewer.auto?'true':'false');
  };
}
}
if(typeof module!=='undefined')module.exports={BODY3D,body3dParams,jointTo3D,pose3D,PART_SEGMENT3D,SEG_Z};
