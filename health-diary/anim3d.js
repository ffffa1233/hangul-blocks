'use strict';
/* 3D 운동 뷰어. 카드 썸네일은 2D 실루엣, 누르면 실제 리깅 인체 모델(Michelle/X Bot)이
   움직인다. 관절 키프레임(73패턴)의 3D 목표 좌표로 모델 뼈 방향을 조준해 리타게팅하고,
   자극 부위는 근육 위치 오버레이+명칭 라벨로 표시한다.
   단위: 1 unit ≈ 0.63m (키 1.75m ≈ 2.8 unit). 소품 치수는 실제 비율 기준. */
const UNIT_M=0.63;
const BODY3D={
  male:{label:'남성',headR:0.235,neckR:0.105,shoulderW:0.38,chestW:0.36,chestD:0.24,
    waistW:0.27,waistD:0.19,hipW:0.30,hipD:0.22,hipJointW:0.18,bust:0,
    upperArm:0.13,forearm:0.095,thigh:0.185,calf:0.12,muscle:1.12,
    hair:'short',leggings:false,skin:0xc98a5e},
  female:{label:'여성',headR:0.22,neckR:0.09,shoulderW:0.30,chestW:0.30,chestD:0.22,
    waistW:0.22,waistD:0.165,hipW:0.34,hipD:0.24,hipJointW:0.21,bust:0.095,
    upperArm:0.10,forearm:0.078,thigh:0.175,calf:0.105,muscle:0.94,
    hair:'ponytail',leggings:true,skin:0xdba075}
};
function body3dParams(sex){ return BODY3D[sex==='female'?'female':'male']; }
function jointTo3D(p,z){ return [(p[0]-50)/28,(92-p[1])/28,z||0]; }

/* 근육군: 주동근/보조근과 한글 이름. 자극 표시는 이 표를 따른다. */
const MUSCLE_LABEL={quads:'대퇴사두근',hamstrings:'대퇴이두근(햄스트링)',glutes:'대둔근',calves:'비복근',
  pecs:'대흉근',lats:'광배근',traps:'승모근',delts:'삼각근',biceps:'상완이두근',triceps:'상완삼두근',
  abs:'복직근',forearms:'전완근',erectors:'척추기립근',hipflexors:'장요근'};
const PART_MUSCLES={
  '가슴':{primary:['pecs'],secondary:['triceps','delts']},
  '등':{primary:['lats'],secondary:['biceps','traps','erectors']},
  '어깨':{primary:['delts'],secondary:['traps','triceps']},
  '이두':{primary:['biceps'],secondary:['forearms']},
  '삼두':{primary:['triceps'],secondary:['delts','pecs']},
  '복근':{primary:['abs'],secondary:['hipflexors']},
  '대퇴':{primary:['quads'],secondary:['glutes','hamstrings']},
  '햄스트링':{primary:['hamstrings'],secondary:['glutes','erectors']},
  '종아리':{primary:['calves'],secondary:['quads']},
  '둔근':{primary:['glutes'],secondary:['hamstrings','quads']},
  '전신':{primary:['quads','glutes','lats'],secondary:['hamstrings','abs','delts','erectors']}
};
/* 패턴별 주동근 덮어쓰기: 같은 부위라도 동작마다 자극이 다르다 */
const PATTERN_MUSCLES={
  squat:{primary:['quads','glutes'],secondary:['hamstrings','abs','erectors']},
  jumpsquat:{primary:['quads','glutes','calves'],secondary:['hamstrings']},
  hinge:{primary:['glutes','hamstrings'],secondary:['erectors','lats','forearms']},
  benchpress:{primary:['pecs'],secondary:['triceps','delts']},
  inclinepress:{primary:['pecs','delts'],secondary:['triceps']},
  pushup:{primary:['pecs'],secondary:['triceps','delts','abs']},
  pullup:{primary:['lats'],secondary:['biceps','forearms','abs']},
  latpull:{primary:['lats'],secondary:['biceps','traps']},
  row:{primary:['lats','traps'],secondary:['biceps','erectors']},
  ohp:{primary:['delts'],secondary:['triceps','traps','abs']},
  curl:{primary:['biceps'],secondary:['forearms']},
  pushdown:{primary:['triceps'],secondary:['forearms']},
  hipthrust:{primary:['glutes'],secondary:['hamstrings','quads']},
  bridge:{primary:['glutes'],secondary:['hamstrings']},
  lunge:{primary:['quads','glutes'],secondary:['hamstrings','calves']},
  calfraise:{primary:['calves'],secondary:[]},
  crunch:{primary:['abs'],secondary:['hipflexors']},
  plank:{primary:['abs'],secondary:['delts','glutes','quads']},
  legpress:{primary:['quads','glutes'],secondary:['hamstrings','calves']},
  legextension:{primary:['quads'],secondary:[]},
  legcurl:{primary:['hamstrings'],secondary:['calves']},
  swing:{primary:['glutes','hamstrings'],secondary:['lats','abs','forearms']},
  run:{primary:['quads','hamstrings','calves'],secondary:['glutes','abs']}
};
function musclesFor(pattern,part){
  return PATTERN_MUSCLES[pattern]||PART_MUSCLES[part]||PART_MUSCLES['전신'];
}
/* 수축 정도 k(0 이완~1 수축 끝)에 따른 근육별 활성도 0~1 */
function activationFor(pattern,part,k){
  const m=musclesFor(pattern,part), out={};
  const curve=0.18+0.82*Math.pow(Math.max(0,Math.min(1,k)),1.15);
  for(const n of m.primary) out[n]=curve;
  for(const n of m.secondary) out[n]=Math.max(out[n]||0,curve*0.45);
  return out;
}
function muscleLabel(pattern,part){
  const m=musclesFor(pattern,part);
  return '주동근: '+m.primary.map(n=>MUSCLE_LABEL[n]).join(' · ')
    +(m.secondary.length?'  |  보조근: '+m.secondary.map(n=>MUSCLE_LABEL[n]).join(' · '):'');
}
/* 바벨 실제 비율: 전체 2.2m, 봉 지름 28mm, 20kg 원판 지름 45cm·두께 6cm */
const BARBELL={len:2.2/UNIT_M,barR:0.014/UNIT_M,sleeveLen:0.42/UNIT_M,
  plateR:0.225/UNIT_M,plateT:0.06/UNIT_M,plate2R:0.19/UNIT_M,plate2T:0.045/UNIT_M,
  collarT:0.035/UNIT_M};
const GRIP_W={squat:0.64,benchpress:0.64,inclinepress:0.62,hinge:0.56,ohp:0.56,row:0.60,
  curl:0.44,pullup:0.66,latpull:0.72,lyingextension:0.34,hipthrust:0.72};
const v3={
  add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
  sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
  lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],
  len:a=>Math.hypot(a[0],a[1],a[2])||1e-6,
  norm:a=>{const l=v3.len(a);return [a[0]/l,a[1]/l,a[2]/l];},
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
};
/* 두 뼈 IK: 어깨 sh에서 손목 wr까지, 팔꿈치가 pole 방향으로 꺾인다 */
function elbowIK(sh,wr,l1,l2,pole){
  const d=v3.sub(wr,sh), dist=Math.min(v3.len(d),l1+l2-0.01);
  const dir=v3.norm(d);
  const a=(l1*l1-l2*l2+dist*dist)/(2*dist);
  const h=Math.sqrt(Math.max(l1*l1-a*a,0));
  let perp=v3.sub(pole,v3.mul(dir,pole[0]*dir[0]+pole[1]*dir[1]+pole[2]*dir[2]));
  if(v3.len(perp)<0.01)perp=[0,-1,0];
  perp=v3.norm(perp);
  return v3.add(v3.add(sh,v3.mul(dir,a)),v3.mul(perp,h));
}
const UPPER_LEN=0.56, FORE_LEN=0.52;
/* 2D 옆모습 관절 -> 좌우 분리된 3D 관절. pattern/prop/sex로 자세를 교정한다. */
function pose3D(pose,pattern,prop,sex){
  const P=body3dParams(sex||'male');
  const c={}; for(const j of ['head','neck','hip','sh','el','wr','el2','wr2','kn','an','kn2','an2'])
    c[j]=jointTo3D(pose[j],0);
  const torsoDir=v3.norm(v3.sub(c.neck,c.hip));       /* 골반->목 */
  const front=v3.norm(v3.cross(torsoDir,[0,0,1]));    /* 몸 앞 방향(+x 쪽) */
  const k=pattern==='squat'||pattern==='jumpsquat'
    ? Math.max(0,Math.min(1,(c.hip[1]<1.55?1:0)+ (1.9-c.hip[1])*0.9)) : 0;
  const wide=(pattern==='squat'||pattern==='jumpsquat'||pattern==='hinge')?0.30:0.21;
  const shC=v3.lerp(c.neck,c.hip,0.10);
  const out={head:c.head,neck:c.neck,hipC:c.hip,chestC:v3.lerp(c.neck,c.hip,0.30),
    torsoDir,front,bar:null,grip:false};
  for(const s of [1,-1]){
    const side=s>0?'L':'R';
    out['sh'+side]=v3.add(shC,[0,0.02,s*P.shoulderW]);
    out['hip'+side]=v3.add(c.hip,[0,-0.03,s*P.hipJointW]);
    const kn2=s>0?c.kn:c.kn2, an2=s>0?c.an:c.an2, el2=s>0?c.el:c.el2, wr2=s>0?c.wr:c.wr2;
    /* 무릎은 발끝 방향으로: 스쿼트 깊을수록 바깥으로 벌어진다 */
    out['kn'+side]=[kn2[0],kn2[1],s*(wide+0.05*k)];
    out['an'+side]=[an2[0],Math.max(an2[1],0.10),s*wide];
    out['toe'+side]=[an2[0]+0.30,0.05,s*(wide+0.07*k+0.02)];
    out['el'+side]=[el2[0],el2[1],s*(P.shoulderW+0.05)];
    out['wr'+side]=[wr2[0],wr2[1],s*(P.shoulderW+0.02)];
  }
  const isBar=(prop||'').includes('barbell');
  /* --- 핵심 패턴 자세 교정 + 바벨 그립 --- */
  if(pattern==='squat'&&prop==='barbell-back'){
    /* 바는 승모근 위(목 뒤), 손은 바를 잡고 팔꿈치는 아래·뒤 */
    const barC=v3.add(v3.lerp(c.neck,c.hip,0.16),v3.mul(front,-0.17));
    out.bar=barC; out.grip=true;
    for(const s of [1,-1]){const side=s>0?'L':'R';
      out['wr'+side]=[barC[0],barC[1],s*GRIP_W.squat];
      out['el'+side]=elbowIK(out['sh'+side],out['wr'+side],UPPER_LEN,FORE_LEN,
        v3.add(v3.mul(front,-1),[0,-0.7,s*0.25]));}
  }else if(isBar&&(pattern==='benchpress'||pattern==='inclinepress'||pattern==='lyingextension')){
    /* 바는 손목 위, 가슴 위에서 얼굴 쪽으로 살짝 아크 */
    const wrY=(c.wr[1]+c.wr2[1])/2, wrX=(c.wr[0]+c.wr2[0])/2;
    out.bar=[wrX,wrY,0]; out.grip=true;
    const gw=GRIP_W[pattern]||0.6;
    for(const s of [1,-1]){const side=s>0?'L':'R';
      out['wr'+side]=[wrX,wrY,s*gw];
      out['el'+side]=elbowIK(out['sh'+side],out['wr'+side],UPPER_LEN,FORE_LEN,
        [0.2,-1,s*0.55]);}
    /* 발바닥 접지 */
    for(const side of ['L','R']){out['an'+side][1]=0.10;out['toe'+side][1]=0.05;}
  }else if(isBar&&pattern==='hinge'){
    /* 데드리프트: 바는 정강이 가깝게, 발 중앙 위. 팔은 곧게 매달린다 */
    const footX=(out.anL[0]+out.anR[0])/2;
    const barY=Math.max(0.42,(c.wr[1]+c.wr2[1])/2);
    out.bar=[footX+0.16,barY,0]; out.grip=true;
    for(const s of [1,-1]){const side=s>0?'L':'R';
      out['wr'+side]=[out.bar[0],barY,s*GRIP_W.hinge];
      out['el'+side]=v3.lerp(out['sh'+side],out['wr'+side],0.52);}
  }else if(isBar&&(GRIP_W[pattern]!==undefined)){
    const wrY=(c.wr[1]+c.wr2[1])/2, wrX=(c.wr[0]+c.wr2[0])/2;
    out.bar=[wrX,wrY,0]; out.grip=true;
    for(const s of [1,-1]){const side=s>0?'L':'R';
      out['wr'+side]=[wrX,wrY,s*GRIP_W[pattern]];
      out['el'+side]=elbowIK(out['sh'+side],out['wr'+side],UPPER_LEN,FORE_LEN,
        pattern==='ohp'?[0.3,-1,s*0.4]:[-0.4,-1,s*0.3]);}
  }
  if(pattern==='pullup'){
    for(const side of ['L','R']){
      out['kn'+side]=[out['hip'+side][0]+0.04,out['hip'+side][1]-0.62,out['kn'+side][2]];
      out['an'+side]=[out['hip'+side][0]+0.02,out['hip'+side][1]-1.22,out['an'+side][2]];
      out['toe'+side]=[out['an'+side][0]+0.28,out['an'+side][1]-0.06,out['an'+side][2]];
    }
  }
  if(pattern==='pullup'||pattern==='hanginglegraise'){
    /* 손은 바에 고정, 그립 너비만큼 벌어진다 */
    const barY=3.02;
    out.bar=[c.wr[0],barY,0]; out.grip=true;
    for(const s of [1,-1]){const side=s>0?'L':'R';
      out['wr'+side]=[c.wr[0],barY,s*GRIP_W.pullup];
      out['el'+side]=elbowIK(out['sh'+side],out['wr'+side],UPPER_LEN,FORE_LEN,
        [-0.2,-0.4,s*1]);}
  }
  if(pattern==='hipthrust'&&isBar){
    const barC=v3.add(c.hip,v3.mul(front,0.20));
    out.bar=[barC[0],barC[1]+0.05,0]; out.grip=true;
    for(const s of [1,-1]){const side=s>0?'L':'R';
      out['wr'+side]=[out.bar[0],out.bar[1],s*GRIP_W.hipthrust];
      out['el'+side]=elbowIK(out['sh'+side],out['wr'+side],UPPER_LEN,FORE_LEN,[0,-1,s*0.3]);}
  }
  return out;
}
const PART_SEGMENT3D={'가슴':['pecs'],'등':['lats'],'어깨':['delts'],'이두':['biceps'],
  '삼두':['triceps'],'복근':['abs'],'대퇴':['quads'],'햄스트링':['hamstrings'],
  '종아리':['calves'],'둔근':['glutes'],'전신':['quads','glutes','lats']};
/* 실제 리깅 인체 모델: three.js 예제 저장소의 Mixamo 캐릭터를 CDN에서 불러온다.
   파일을 재배포하지 않고 원본 CDN에서 로드하며, 출처는 README와 뷰어에 표기한다.
   여성 Michelle(3.3MB), 남성 X Bot(2.9MB). 둘 다 Mixamo 뼈 이름(mixamorig*). */
const MODEL3D={
  female:{name:'Michelle',label:'여성 모델 Michelle',
    url:'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/models/gltf/Michelle.glb',
    faceRotY:Math.PI/2},
  male:{name:'X Bot',label:'남성 모델 X Bot',
    url:'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/models/gltf/Xbot.glb',
    faceRotY:-Math.PI/2}
};
const MODEL_CREDIT='3D 모델: Michelle · X Bot (Mixamo 캐릭터, three.js 예제 저장소 경유 CDN 로드)';
/* 패턴 관절 목표 -> 모델 뼈. 방향 조준(aim) 리타게팅이라 패턴 73종을 그대로 쓴다. */
const BONE_MAP={hips:'mixamorigHips',spine:'mixamorigSpine',spine1:'mixamorigSpine1',
  spine2:'mixamorigSpine2',neck:'mixamorigNeck',head:'mixamorigHead',
  armL:'mixamorigRightArm',foreL:'mixamorigRightForeArm',handL:'mixamorigRightHand',
  armR:'mixamorigLeftArm',foreR:'mixamorigLeftForeArm',handR:'mixamorigLeftHand',
  upLegL:'mixamorigRightUpLeg',legL:'mixamorigRightLeg',footL:'mixamorigRightFoot',
  upLegR:'mixamorigLeftUpLeg',legR:'mixamorigLeftLeg',footR:'mixamorigLeftFoot'};

if(typeof document!=='undefined'){
const viewer={renderer:null,scene:null,camera:null,props:null,open:false,
  pattern:'squat',prop:'none',part:'전신',az:0.7,pol:1.15,dist:5.6,auto:false,raf:null,last:null,
  sex:null,models:{},loading:{},labels:{},overlays:null,failed:false};
let GLTFLoaderCtor=null;
const MATS={};
function mat(name,color,rough,extra){
  if(!MATS[name])MATS[name]=new THREE.MeshPhysicalMaterial(Object.assign(
    {color,roughness:rough===undefined?0.7:rough,metalness:0},extra||{}));
  return MATS[name];
}
const GEO={};
function geo(name,make){ if(!GEO[name])GEO[name]=make(); return GEO[name]; }
const UP3=()=>new THREE.Vector3(0,1,0);
function orient(mesh,a,b){
  const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b);
  const dir=vb.clone().sub(va),len=Math.max(dir.length(),0.001);
  mesh.position.copy(va.clone().add(vb).multiplyScalar(0.5));
  mesh.quaternion.setFromUnitVectors(UP3(),dir.normalize());
  return len;
}
function ball(material,sx,sy,sz){
  const m=new THREE.Mesh(geo('sphere',()=>new THREE.SphereGeometry(1,24,18)),material);
  m.scale.set(sx,sy,sz); m.castShadow=true;
  return m;
}
/* three.js와 GLTFLoader를 모듈로 불러온다. 실패하면 2D 폴백. */
async function ensureThree(){
  if(window.THREE&&GLTFLoaderCtor)return true;
  const [three,gltf]=await Promise.all([
    import('three'),
    import('three/addons/loaders/GLTFLoader.js')]);
  window.THREE=three;
  GLTFLoaderCtor=gltf.GLTFLoader;
  return true;
}
function captureRest(root){
  root.updateMatrixWorld(true);
  const bones={};
  root.traverse(o=>{ if(o.isBone)bones[o.name]=o; });
  for(const bone of Object.values(bones)){
    const wp=new THREE.Vector3(),wq=new THREE.Quaternion();
    bone.getWorldPosition(wp); bone.getWorldQuaternion(wq);
    bone.userData.restWorldQuat=wq.clone();
    bone.userData.restWorldPos=wp.clone();
    const child=bone.children.find(c=>c.isBone);
    if(child){
      const cp=new THREE.Vector3(); child.getWorldPosition(cp);
      bone.userData.len=cp.distanceTo(wp);
      bone.userData.restDir=cp.sub(wp).normalize();
    }else{bone.userData.restDir=new THREE.Vector3(0,1,0);bone.userData.len=0.3;}
  }
  return bones;
}
async function loadModel(sex){
  if(viewer.models[sex])return viewer.models[sex];
  if(viewer.loading[sex])return viewer.loading[sex];
  const spec=MODEL3D[sex];
  viewer.loading[sex]=(async()=>{
    const loader=new GLTFLoaderCtor();
    const gltf=await loader.loadAsync(spec.url);
    const root=gltf.scene;
    root.traverse(o=>{ if(o.isMesh){o.castShadow=true;o.receiveShadow=false;
      if(o.material){o.material.side=THREE.FrontSide;}} });
    const wrap=new THREE.Group();
    wrap.add(root);
    const holder=new THREE.Group();
    holder.add(wrap);
    holder.visible=false;
    viewer.scene.add(holder);
    /* 스킨드 메시는 바인드 지오메트리 박스가 실제 키와 달라, 뼈 위치로 잰다 */
    holder.updateMatrixWorld(true);
    let topY=-Infinity,botY=Infinity;
    root.traverse(o=>{ if(o.isBone){
      const wp=new THREE.Vector3(); o.getWorldPosition(wp);
      if(/Head/.test(o.name))topY=Math.max(topY,wp.y);
      if(/Foot|Toe/.test(o.name))botY=Math.min(botY,wp.y);
    }});
    const h=Math.max((topY-botY)*1.12,0.001);
    const s=2.78/h;
    wrap.scale.setScalar(s);
    wrap.rotation.y=spec.faceRotY;
    wrap.position.y=-botY*s;
    const bones=captureRest(holder);
    const model={sex,holder,wrap,root,bones,height:h};
    viewer.models[sex]=model;
    return model;
  })();
  try{ return await viewer.loading[sex]; }
  finally{ delete viewer.loading[sex]; }
}
/* 뼈 방향 조준: rest 방향을 목표 방향으로 돌리는 최소 회전을 rest 자세에 얹는다 */
let _q1=null,_q2=null,_v1=null;
function aimBone(bone,targetDir){
  if(!bone||!targetDir)return;
  if(!_q1){_q1=new THREE.Quaternion();_q2=new THREE.Quaternion();_v1=new THREE.Vector3();}
  bone.parent.updateWorldMatrix(true,false);
  _v1.set(targetDir[0],targetDir[1],targetDir[2]);
  if(_v1.lengthSq()<1e-6)return;
  _v1.normalize();
  _q1.setFromUnitVectors(bone.userData.restDir,_v1);
  _q2.copy(_q1).multiply(bone.userData.restWorldQuat); /* 목표 월드 회전 */
  const parentQ=new THREE.Quaternion();
  bone.parent.getWorldQuaternion(parentQ);
  bone.quaternion.copy(parentQ.invert().multiply(_q2));
  bone.updateMatrixWorld(true);
}
function dirOf(a,b){ return [b[0]-a[0],b[1]-a[1],b[2]-a[2]]; }
function poseModel(model,p){
  const B=model.bones, m=n=>B[BONE_MAP[n]];
  /* 골반 위치: 목표 월드 좌표로 이동 */
  const hips=m('hips');
  if(hips){
    hips.parent.updateWorldMatrix(true,false);
    const local=hips.parent.worldToLocal(new THREE.Vector3(p.hipC[0],p.hipC[1],p.hipC[2]));
    hips.position.copy(local);
    hips.updateMatrixWorld(true);
  }
  aimBone(hips,p.torsoDir);
  aimBone(m('spine'),p.torsoDir);
  aimBone(m('spine1'),p.torsoDir);
  aimBone(m('spine2'),dirOf(p.chestC,p.neck));
  aimBone(m('neck'),dirOf(p.neck,p.head));
  aimBone(m('head'),p.torsoDir);
  const bonePos=b=>{const wp=new THREE.Vector3();b.getWorldPosition(wp);return [wp.x,wp.y,wp.z];};
  const solveLimb=(upper,fore,endTarget,polePoint)=>{
    if(!upper||!fore)return;
    const S=bonePos(upper);
    const E=elbowIK(S,endTarget,upper.userData.len||0.4,fore.userData.len||0.4,
      dirOf(S,polePoint));
    aimBone(upper,dirOf(S,E));
    aimBone(fore,dirOf(E,endTarget));
    return E;
  };
  for(const side of ['L','R']){
    const E=solveLimb(m('arm'+side),m('fore'+side),p['wr'+side],p['el'+side]);
    if(E)aimBone(m('hand'+side),dirOf(E,p['wr'+side]));
    solveLimb(m('upLeg'+side),m('leg'+side),p['an'+side],p['kn'+side]);
    aimBone(m('foot'+side),dirOf(p['an'+side],p['toe'+side]));
  }
}
/* 자극 부위 오버레이: 모델 메시가 근육별로 나뉘어 있지 않아, 근육 위치에
   반투명 붉은 영역을 얹어 활성도를 보여준다. */
const OVERLAY_DEF=[
  ['quads','thigh',0.45,'front',[0.17,0.34,0.19]],
  ['hamstrings','thigh',0.45,'back',[0.15,0.32,0.17]],
  ['calves','calf',0.30,'back',[0.12,0.20,0.13]],
  ['glutes','pelvis',0,'back',[0.16,0.22,0.20]],
  ['pecs','chest',0,'front',[0.13,0.20,0.20]],
  ['lats','chest',0,'back',[0.12,0.34,0.18]],
  ['delts','shoulder',0,'out',[0.15,0.16,0.15]],
  ['biceps','upperArm',0.45,'front',[0.11,0.20,0.11]],
  ['triceps','upperArm',0.45,'back',[0.11,0.22,0.11]],
  ['forearms','forearm',0.35,'front',[0.09,0.17,0.09]],
  ['abs','abs',0,'front',[0.10,0.26,0.17]],
  ['traps','neck',0,'back',[0.10,0.16,0.24]],
  ['erectors','torsoLow',0,'back',[0.10,0.30,0.13]],
  ['hipflexors','pelvis',0,'front',[0.11,0.18,0.16]]
];
function buildOverlays(){
  if(viewer.overlays)return;
  const g=new THREE.Group(); viewer.overlays=g; viewer.scene.add(g);
  viewer.overlayMeshes=[];
  for(const [name,seg,t,side,size] of OVERLAY_DEF){
    for(const s of [1,-1]){
      if(name==='abs'&&s<0)continue;
      const mesh=new THREE.Mesh(geo('sphere',()=>new THREE.SphereGeometry(1,20,14)),
        new THREE.MeshBasicMaterial({color:0xff2a18,transparent:true,opacity:0,
          depthWrite:false}));
      mesh.renderOrder=5;
      mesh.userData={name,seg,t,side,size,s};
      g.add(mesh); viewer.overlayMeshes.push(mesh);
    }
  }
}
function overlayPoint(p,seg,t,side,s){
  const P=body3dParams(viewer.sex||'male');
  const segEnds={thigh:[p['hip'+(s>0?'L':'R')],p['kn'+(s>0?'L':'R')]],
    calf:[p['kn'+(s>0?'L':'R')],p['an'+(s>0?'L':'R')]],
    upperArm:[p['sh'+(s>0?'L':'R')],p['el'+(s>0?'L':'R')]],
    forearm:[p['el'+(s>0?'L':'R')],p['wr'+(s>0?'L':'R')]]};
  let pos;
  if(segEnds[seg])pos=v3.lerp(segEnds[seg][0],segEnds[seg][1],t);
  else if(seg==='pelvis')pos=[p.hipC[0],p.hipC[1],s*P.hipW*0.42];
  else if(seg==='chest')pos=[p.chestC[0],p.chestC[1],s*P.chestW*0.44];
  else if(seg==='shoulder')pos=p['sh'+(s>0?'L':'R')].slice();
  else if(seg==='abs')pos=v3.lerp(p.hipC,p.neck,0.30);
  else if(seg==='neck')pos=v3.lerp(p.neck,p.hipC,0.10);
  else pos=v3.lerp(p.hipC,p.neck,0.22);
  const off=side==='front'?0.13:side==='back'?-0.13:0;
  pos=v3.add(pos,v3.mul(p.front,off));
  if(side==='out')pos[2]+=s*0.05;
  return pos;
}
function updateOverlays(p,act){
  buildOverlays();
  const labelPts={};
  for(const mesh of viewer.overlayMeshes){
    const u=mesh.userData, a=act[u.name]||0;
    const pos=overlayPoint(p,u.seg,u.t,u.side,u.s);
    mesh.position.set(pos[0],pos[1],pos[2]);
    const bulge=1+0.18*a;
    mesh.scale.set(u.size[0]*0.62*bulge,u.size[1]*0.62*bulge,u.size[2]*0.62*bulge);
    mesh.material.opacity=a<0.04?0:0.10+0.30*a;
    mesh.visible=a>=0.04;
    if(!labelPts[u.name])labelPts[u.name]=pos;
  }
  return labelPts;
}
function textSprite(text){
  const cv=document.createElement('canvas'); cv.width=320; cv.height=80;
  const g=cv.getContext('2d');
  g.fillStyle='rgba(18,16,16,0.82)';
  g.beginPath(); g.roundRect(6,14,308,52,12); g.fill();
  g.strokeStyle='rgba(255,120,90,0.9)'; g.lineWidth=2; g.stroke();
  g.fillStyle='#ffd9cc'; g.font='bold 34px sans-serif';
  g.textAlign='center'; g.textBaseline='middle';
  g.fillText(text,160,42);
  const tex=new THREE.CanvasTexture(cv); tex.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,transparent:true}));
  sp.scale.set(0.88,0.22,1); sp.renderOrder=10;
  return sp;
}
function updateLabels(labelPts,act,pattern,part){
  const primary=musclesFor(pattern,part).primary;
  for(const [name,sp] of Object.entries(viewer.labels))
    sp.visible=primary.includes(name);
  primary.forEach((name,idx)=>{
    if(!viewer.labels[name]){
      viewer.labels[name]=textSprite(MUSCLE_LABEL[name]);
      viewer.scene.add(viewer.labels[name]);
    }
    const pos=labelPts[name]; if(!pos)return;
    const sp=viewer.labels[name];
    sp.visible=true;
    sp.position.set(pos[0],pos[1]+0.42+idx*0.30,pos[2]+(pos[2]>=0?0.72:-0.72));
    sp.material.opacity=0.55+0.45*(act[name]||0);
  });
}
function updateModel(pose,sex,phase,pattern,prop,part){
  const p=pose3D(pose,pattern,prop,sex);
  const model=viewer.models[sex];
  for(const [s,mdl] of Object.entries(viewer.models))
    mdl.holder.visible=(s===sex);
  if(model){
    viewer.sex=sex;
    poseModel(model,p);
    const handPos=side=>{
      const b=model.bones[BONE_MAP['hand'+side]];
      if(!b)return null;
      const wp=new THREE.Vector3(); b.getWorldPosition(wp);
      return [wp.x,wp.y,wp.z];
    };
    const hl=handPos('L'),hr=handPos('R');
    if(hl&&hr){
      if(p.grip)p.bar=[(hl[0]+hr[0])/2,(hl[1]+hr[1])/2,0];
      p.wrL=hl; p.wrR=hr;
    }
  }
  const act=activationFor(pattern,part,phaseK(phase));
  const labelPts=updateOverlays(p,act);
  updateLabels(labelPts,act,pattern,part);
  return p;
}
function clearGroup(g){
  while(g.children.length){
    const c=g.children.pop();
    c.traverse(o=>{if(o.geometry&&!Object.values(GEO).includes(o.geometry))o.geometry.dispose();});
  }
}
function box(w,h,d,color,x,y,z,rough){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat('prop'+color,color,rough===undefined?0.8:rough));
  m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; return m;
}
function cylZ(r,len,color,rough){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,24),mat('prop'+color,color,rough===undefined?0.45:rough));
  m.rotation.x=Math.PI/2; m.castShadow=true; return m;
}
let knurlTex=null,plateTex=null;
function knurlTexture(){
  if(knurlTex)return knurlTex;
  const cv=document.createElement('canvas'); cv.width=128; cv.height=32;
  const g=cv.getContext('2d');
  g.fillStyle='#8b9096'; g.fillRect(0,0,128,32);
  g.strokeStyle='rgba(40,42,46,0.85)'; g.lineWidth=1.4;
  for(let x=-32;x<160;x+=6){
    g.beginPath();g.moveTo(x,34);g.lineTo(x+16,-2);g.stroke();
    g.beginPath();g.moveTo(x,-2);g.lineTo(x+16,34);g.stroke();
  }
  knurlTex=new THREE.CanvasTexture(cv);
  knurlTex.wrapS=knurlTex.wrapT=THREE.RepeatWrapping; knurlTex.repeat.set(10,1);
  return knurlTex;
}
function plateTexture(){
  if(plateTex)return plateTex;
  const cv=document.createElement('canvas'); cv.width=256; cv.height=256;
  const g=cv.getContext('2d');
  g.fillStyle='#26282c'; g.fillRect(0,0,256,256);
  g.strokeStyle='#3d4046'; g.lineWidth=10;
  g.beginPath(); g.arc(128,128,104,0,Math.PI*2); g.stroke();
  g.strokeStyle='#17181b'; g.lineWidth=4;
  g.beginPath(); g.arc(128,128,66,0,Math.PI*2); g.stroke();
  g.fillStyle='#c8ccd2'; g.font='bold 58px sans-serif';
  g.textAlign='center'; g.textBaseline='middle';
  g.fillText('20',128,84); g.font='bold 30px sans-serif'; g.fillText('kg',128,178);
  plateTex=new THREE.CanvasTexture(cv); plateTex.colorSpace=THREE.SRGBColorSpace;
  return plateTex;
}
function buildBarbell(){
  const g=new THREE.Group(), B=BARBELL;
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(B.barR,B.barR,B.len,20),
    new THREE.MeshStandardMaterial({map:knurlTexture(),roughness:0.42,metalness:0.85}));
  shaft.rotation.x=Math.PI/2; shaft.castShadow=true; g.add(shaft);
  for(const s of [-1,1]){
    const sleeve=cylZ(B.barR*1.55,B.sleeveLen,0xb9bec6,0.3);
    sleeve.position.z=s*(B.len/2-B.sleeveLen/2); g.add(sleeve);
    let z=B.len/2-B.sleeveLen;
    for(const [r,t] of [[B.plateR,B.plateT],[B.plate2R,B.plate2T]]){
      const plate=new THREE.Mesh(new THREE.CylinderGeometry(r,r,t,40),
        new THREE.MeshStandardMaterial({color:0x2a2c30,roughness:0.62,metalness:0.35}));
      plate.rotation.x=Math.PI/2; plate.castShadow=true;
      plate.position.z=s*(z+t/2); g.add(plate);
      const face=new THREE.Mesh(new THREE.CircleGeometry(r*0.99,40),
        new THREE.MeshStandardMaterial({map:plateTexture(),roughness:0.62}));
      face.position.z=s*(z+t+0.002); if(s<0)face.rotation.y=Math.PI;
      g.add(face);
      const rim=new THREE.Mesh(new THREE.TorusGeometry(r-0.012,0.016,10,44),
        mat('plateRim',0x3d4046,0.5));
      rim.position.z=s*(z+t/2); g.add(rim);
      z+=t;
    }
    const collar=cylZ(B.barR*2.6,B.collarT,0x6a7078,0.35);
    collar.position.z=s*(z+B.collarT/2); g.add(collar);
  }
  return g;
}
function buildDumbbell(){
  const g=new THREE.Group();
  const handle=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.028,0.52,16),
    new THREE.MeshStandardMaterial({map:knurlTexture(),roughness:0.42,metalness:0.85}));
  handle.rotation.x=Math.PI/2; handle.castShadow=true; g.add(handle);
  for(const s of [-1,1])for(let i=0;i<2;i++){
    const head=new THREE.Mesh(new THREE.CylinderGeometry(0.17-i*0.025,0.17-i*0.025,0.085,6),
      mat('dbHead',0x2a2c30,0.6));
    head.rotation.x=Math.PI/2; head.castShadow=true;
    head.position.z=s*(0.20+i*0.09); g.add(head);
  }
  return g;
}
function buildProps(prop,pattern){
  clearGroup(viewer.props);
  const g=viewer.props, steel=0x9aa0a8, dark=0x2a2c30, frame=0x39424d;
  const moving=new THREE.Group(); moving.name='moving'; g.add(moving);
  viewer.propKind=prop;
  if(prop.includes('barbell'))moving.add(buildBarbell());
  if(prop.includes('dumbbell')){
    viewer.dumbbells=[buildDumbbell(),buildDumbbell()];
    viewer.dumbbells.forEach(d=>g.add(d));
  }else viewer.dumbbells=null;
  if(prop==='kettlebell'){
    const ballM=ball(mat('kb',dark,0.55),0.19,0.20,0.19); ballM.position.y=-0.26; moving.add(ballM);
    const flat=box(0.30,0.05,0.30,dark,0,-0.44,0); moving.add(flat);
    const handle=new THREE.Mesh(new THREE.TorusGeometry(0.15,0.032,12,28,Math.PI),
      mat('kb',dark,0.55));
    handle.position.y=-0.10; handle.castShadow=true; moving.add(handle);
    for(const s of [-1,1]){const post=cylZ(0.032,0.05,dark,0.55);
      post.rotation.x=0; post.position.set(s*0.15,-0.14,0); moving.add(post);}
  }
  if(prop.includes('bench')){
    const pad=box(1.95,0.13,0.50,0x2e343c,-0.30,0.92,0,0.9); g.add(pad);
    g.add(box(0.10,0.86,0.44,frame,-1.12,0.43,0),box(0.10,0.86,0.44,frame,0.42,0.43,0));
    g.add(box(0.55,0.07,0.62,dark,-1.12,0.035,0),box(0.55,0.07,0.62,dark,0.42,0.035,0));
    if(prop.includes('barbell')){ /* 벤치 랙 */
      for(const s of [-1,1]){
        g.add(box(0.09,1.85,0.09,frame,-0.72,0.93,s*0.78));
        g.add(box(0.34,0.07,0.09,steel,-0.60,1.78,s*0.78));
        g.add(box(0.85,0.07,0.09,steel,-0.42,0.95,s*0.78));
      }
    }
  }
  if(prop==='barbell-back'){ /* 스쿼트 랙 */
    for(const s of [-1,1]){
      g.add(box(0.09,3.1,0.09,frame,-0.85,1.55,s*1.0));
      g.add(box(0.09,3.1,0.09,frame,0.75,1.55,s*1.0));
      g.add(box(1.7,0.08,0.08,frame,-0.05,3.08,s*1.0));
      g.add(box(1.55,0.06,0.08,steel,-0.05,1.05,s*1.0));
      g.add(box(0.36,0.07,0.09,steel,-0.68,2.45,s*1.0));
    }
  }
  if(prop==='bar'){
    const bar=cylZ(0.032,2.0,steel,0.35); bar.position.set(0,3.02,0); g.add(bar);
    for(const s of [-1,1]){
      g.add(box(0.09,3.02,0.09,frame,0,1.51,s*0.92));
      g.add(box(0.8,0.07,0.5,dark,0,0.035,s*0.92));
    }
    g.add(box(0.09,0.09,1.9,frame,0,3.10,0));
  }
  if(prop==='machine'){
    g.add(box(0.55,2.9,0.95,frame,1.55,1.45,0));
    g.add(box(0.45,2.2,0.14,0x22262c,1.55,1.25,0.42));
    for(let i=0;i<8;i++)g.add(box(0.40,0.09,0.5,dark,1.55,0.35+i*0.13,0));
    g.add(box(0.95,0.13,0.65,0x2e343c,1.05,0.92,0,0.9));
  }
  if(prop==='chair'){
    g.add(box(0.68,0.10,0.58,0x2e343c,1.02,1.42,0,0.9));
    g.add(box(0.09,1.42,0.09,frame,1.28,0.71,0.24),box(0.09,1.42,0.09,frame,1.28,0.71,-0.24));
    g.add(box(0.09,1.42,0.09,frame,0.76,0.71,0.24),box(0.09,1.42,0.09,frame,0.76,0.71,-0.24));
  }
  if(prop.includes('box')){
    g.add(box(0.9,0.62,0.75,0x8a6a45,0.88,0.31,0,0.95));
    g.add(box(0.94,0.06,0.79,0x75582f,0.88,0.65,0,0.95));
  }
  if(prop==='wall')g.add(box(0.12,3.4,2.4,0x4a4e55,-1.3,1.7,0,0.95));
  if(prop==='cable'){
    g.add(box(0.45,3.2,0.8,frame,1.6,1.6,0));
    g.add(box(0.36,2.0,0.5,dark,1.6,1.1,0));
    const pulley=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.11,0.05,24),mat('pulley',dark,0.5));
    pulley.rotation.x=Math.PI/2; pulley.position.set(1.42,3.02,0); g.add(pulley);
    const cable=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,1,8),mat('cableM',0xc8ccd2,0.4));
    cable.name='cableLine'; g.add(cable);
    const handleBar=cylZ(0.025,0.85,steel,0.35); handleBar.name='cableBar'; g.add(handleBar);
  }
  if(prop==='rope'||prop==='towel'){
    const rope=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.028,10,36,Math.PI*1.25),
      mat('ropeM',0xb09a72,0.95));
    rope.rotation.z=Math.PI*0.85; rope.castShadow=true; moving.add(rope);
  }
}
function updateProps(p){
  const moving=viewer.props.children.find(c=>c.name==='moving');
  if(moving){
    if(p.bar)moving.position.set(p.bar[0],p.bar[1],0);
    else moving.position.set(p.wrL[0],p.wrL[1],0);
  }
  if(viewer.dumbbells){
    viewer.dumbbells[0].position.set(...p.wrL);
    viewer.dumbbells[1].position.set(...p.wrR);
  }
  const cable=viewer.props.children.find(c=>c.name==='cableLine');
  if(cable){
    const from=[1.42,3.02,0], to=p.wrL;
    const len=orient(cable,from,to); cable.scale.set(1,len,1);
    const bar=viewer.props.children.find(c=>c.name==='cableBar');
    if(bar)bar.position.set(to[0],to[1],0);
  }
}
function initViewer(){
  if(viewer.renderer)return true;
  if(typeof THREE==='undefined')return false;
  const canvas=document.querySelector('#view3d-canvas');
  viewer.renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  viewer.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  viewer.renderer.shadowMap.enabled=true;
  viewer.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  viewer.renderer.toneMapping=THREE.ACESFilmicToneMapping;
  viewer.renderer.toneMappingExposure=1.12;
  viewer.renderer.outputColorSpace=THREE.SRGBColorSpace;
  viewer.scene=new THREE.Scene();
  viewer.scene.background=new THREE.Color(0x1d1f23);
  viewer.scene.fog=new THREE.Fog(0x1d1f23,9,16);
  viewer.camera=new THREE.PerspectiveCamera(40,1,0.1,50);
  viewer.scene.add(new THREE.HemisphereLight(0xfff2e6,0x2c3038,0.9));
  const key=new THREE.DirectionalLight(0xffffff,2.4);
  key.position.set(3.2,5.5,3.6); key.castShadow=true;
  key.shadow.mapSize.set(2048,2048);
  key.shadow.camera.left=-3.4; key.shadow.camera.right=3.4;
  key.shadow.camera.top=4.2; key.shadow.camera.bottom=-1;
  key.shadow.bias=-0.0004;
  viewer.scene.add(key);
  const rim=new THREE.DirectionalLight(0xa9c8e8,1.1); rim.position.set(-4.5,3.2,-3.5);
  viewer.scene.add(rim);
  const fill=new THREE.DirectionalLight(0xffe0cc,0.5); fill.position.set(-2,1.6,4.5);
  viewer.scene.add(fill);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(3.1,48),
    new THREE.MeshStandardMaterial({color:0x26282e,roughness:0.94}));
  floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; viewer.scene.add(floor);
  const grid=new THREE.GridHelper(6.2,16,0x3a3e46,0x2f333b);
  grid.position.y=0.005; viewer.scene.add(grid);
  viewer.props=new THREE.Group(); viewer.scene.add(viewer.props);
  let drag=null;
  canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return;
    viewer.az-=(e.clientX-drag.x)*0.008;
    viewer.pol=Math.min(1.48,Math.max(0.3,viewer.pol-(e.clientY-drag.y)*0.006));
    drag={x:e.clientX,y:e.clientY};
  });
  canvas.addEventListener('pointerup',()=>drag=null);
  canvas.addEventListener('wheel',e=>{e.preventDefault();
    viewer.dist=Math.min(9,Math.max(3,viewer.dist+e.deltaY*0.005));},{passive:false});
  return true;
}
function viewerLoop(ts){
  viewer.raf=null;
  if(!viewer.open)return;
  if(viewer.last===null)viewer.last=ts;
  const dt=Math.min(100,ts-viewer.last); viewer.last=ts;
  if(animState.playing){
    animPhase+=dt/2200*animState.speed;
    if(animPhase>=1){ if(animState.repeat)animPhase%=1;
      else {animPhase=1;animState.playing=false;syncAnimControls();} }
  }
  if(viewer.auto)viewer.az+=dt*0.00035;
  const phase=animState.playing?animPhase:0.35;
  const sex=animState.sex==='female'?'female':'male';
  if(!viewer.models[sex]&&!viewer.loading[sex]&&!viewer.failed)
    loadModel(sex).catch(()=>showFallback());
  const pose=poseAt(viewer.pattern,phase);
  const p=updateModel(pose,sex,phase,viewer.pattern,viewer.prop,viewer.part);
  updateProps(p);
  const canvas=viewer.renderer.domElement;
  const w=canvas.clientWidth||320,h=canvas.clientHeight||320;
  if(canvas.width!==Math.round(w*viewer.renderer.getPixelRatio())){
    viewer.renderer.setSize(w,h,false);
    viewer.camera.aspect=w/h; viewer.camera.updateProjectionMatrix();
  }
  const target=new THREE.Vector3(0,1.42,0);
  viewer.camera.position.set(
    target.x+viewer.dist*Math.sin(viewer.pol)*Math.sin(viewer.az),
    target.y+viewer.dist*Math.cos(viewer.pol),
    target.z+viewer.dist*Math.sin(viewer.pol)*Math.cos(viewer.az));
  viewer.camera.lookAt(target);
  viewer.renderer.render(viewer.scene,viewer.camera);
  viewer.raf=requestAnimationFrame(viewerLoop);
}
function showFallback(){
  viewer.failed=true;
  const canvas=document.querySelector('#view3d-canvas');
  if(canvas)canvas.hidden=true;
  const fb=document.querySelector('#view3d-fallback');
  if(!fb)return;
  fb.hidden=false;
  fb.innerHTML='<p class="muted">3D 모델을 불러오지 못해 2D 동작으로 보여드립니다.</p>'
    +animHtml(viewer.pattern,viewer.prop,viewer.part,viewer.label,'large');
  initAnims(fb);
}
async function open3D(pattern,prop,part,label){
  viewer.pattern=pattern; viewer.prop=prop; viewer.part=part||'전신'; viewer.label=label;
  const modal=document.querySelector('#view3d');
  document.querySelector('#view3d-title').textContent=label||'운동 동작';
  const ml=document.querySelector('#view3d-muscle');
  if(ml)ml.textContent=muscleLabel(pattern,viewer.part);
  const credit=document.querySelector('#view3d-credit');
  if(credit)credit.textContent=MODEL_CREDIT;
  modal.hidden=false; viewer.open=true; viewer.last=null;
  const sex=animState.sex==='female'?'female':'male';
  const status=document.querySelector('#view3d-status');
  try{
    if(status&&!viewer.models[sex])status.textContent=MODEL3D[sex].label+' 불러오는 중…';
    await ensureThree();
    if(!viewer.open)return;
    if(!initViewer())throw new Error('no three');
    document.querySelector('#view3d-canvas').hidden=false;
    document.querySelector('#view3d-fallback').hidden=true;
    buildProps(prop,pattern);
    if(!viewer.raf)viewer.raf=requestAnimationFrame(viewerLoop);
    await loadModel(sex);
    if(status)status.textContent='';
  }catch(e){
    if(status)status.textContent='';
    showFallback();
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
window.open3D=open3D; window.close3D=close3D; window.bindViewer=bindViewer;
window.__viewer3d=viewer;
}
if(typeof module!=='undefined')module.exports={BODY3D,body3dParams,jointTo3D,pose3D,
  PART_SEGMENT3D,PART_MUSCLES,PATTERN_MUSCLES,MUSCLE_LABEL,musclesFor,activationFor,
  muscleLabel,BARBELL,GRIP_W,elbowIK,UNIT_M,MODEL3D,MODEL_CREDIT,BONE_MAP};
