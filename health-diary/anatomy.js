'use strict';
/* 해부 모형 뷰어 — 분담 구조.
   자세 애니메이션은 2D 실루엣(anim.js)이 맡고, 이 파일은 Z-Anatomy 적응본
   (physiqueroom 공개본, CC BY-SA 4.0) 정적 해부 모형을 회전·줌으로 보여주며
   주동근/보조근 근육 메시를 이름으로 찾아 하이라이트한다. 모델은 뼈가 없어
   운동 자세로 움직이지 않는다. 모델 파일은 저장소에 넣지 않고 원본 저장소를
   jsDelivr CDN으로 불러온다(실패 시 raw.githubusercontent 재시도, 그래도 실패하면
   실루엣만 보여준다). */

/* 근육군: 주동근/보조근과 한글 이름. 자극 표시는 이 표를 따른다. */
const MUSCLE_LABEL={quads:'대퇴사두근',hamstrings:'대퇴이두근(햄스트링)',glutes:'대둔근',calves:'비복근',
  pecs:'대흉근',lats:'광배근',traps:'승모근',delts:'삼각근',biceps:'상완이두근',triceps:'상완삼두근',
  abs:'복직근',forearms:'전완근',erectors:'척추기립근',hipflexors:'장요근',adductors:'내전근군',
  rotator:'회전근개'};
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
  fly:{primary:['pecs'],secondary:['delts','biceps']},
  pushup:{primary:['pecs'],secondary:['triceps','delts','abs']},
  declinepushup:{primary:['pecs'],secondary:['triceps','delts','abs']},
  pullup:{primary:['lats'],secondary:['biceps','forearms','abs']},
  latpull:{primary:['lats'],secondary:['biceps','traps']},
  row:{primary:['lats','traps'],secondary:['biceps','erectors']},
  seatedrow:{primary:['lats','traps'],secondary:['biceps']},
  invertedrow:{primary:['lats','traps'],secondary:['biceps','abs']},
  superman:{primary:['erectors','glutes'],secondary:['hamstrings','traps']},
  birddog:{primary:['erectors','abs'],secondary:['glutes','delts']},
  ohp:{primary:['delts'],secondary:['triceps','traps','abs']},
  lateralraise:{primary:['delts'],secondary:['traps']},
  facepull:{primary:['delts','traps'],secondary:['rotator','biceps']},
  pikepushup:{primary:['delts'],secondary:['triceps','pecs']},
  handstand:{primary:['delts'],secondary:['triceps','traps','abs']},
  ytw:{primary:['traps','rotator'],secondary:['delts','erectors']},
  wallslide:{primary:['traps','rotator'],secondary:['delts']},
  curl:{primary:['biceps'],secondary:['forearms']},
  pushdown:{primary:['triceps'],secondary:['forearms']},
  lyingextension:{primary:['triceps'],secondary:['forearms']},
  kickback:{primary:['triceps'],secondary:['delts']},
  dips:{primary:['triceps','pecs'],secondary:['delts']},
  benchdips:{primary:['triceps'],secondary:['delts','pecs']},
  wallextension:{primary:['triceps'],secondary:['forearms']},
  cablecrunch:{primary:['abs'],secondary:['hipflexors']},
  hanginglegraise:{primary:['abs','hipflexors'],secondary:['forearms','lats']},
  twist:{primary:['abs'],secondary:['hipflexors']},
  plank:{primary:['abs'],secondary:['delts','glutes','quads']},
  crunch:{primary:['abs'],secondary:['hipflexors']},
  legraise:{primary:['abs','hipflexors'],secondary:['quads']},
  deadbug:{primary:['abs'],secondary:['hipflexors']},
  legpress:{primary:['quads','glutes'],secondary:['hamstrings','calves']},
  legextension:{primary:['quads'],secondary:[]},
  lunge:{primary:['quads','glutes'],secondary:['hamstrings','calves']},
  wallsit:{primary:['quads'],secondary:['glutes','calves']},
  splitsquat:{primary:['quads','glutes'],secondary:['hamstrings']},
  legcurl:{primary:['hamstrings'],secondary:['calves']},
  nordic:{primary:['hamstrings'],secondary:['glutes','calves']},
  bridge:{primary:['glutes'],secondary:['hamstrings']},
  slidingcurl:{primary:['hamstrings','glutes'],secondary:['calves']},
  calfraise:{primary:['calves'],secondary:[]},
  seatedcalf:{primary:['calves'],secondary:[]},
  jumpingjack:{primary:['calves','delts'],secondary:['quads','adductors']},
  jumprope:{primary:['calves'],secondary:['quads','forearms']},
  hipthrust:{primary:['glutes'],secondary:['hamstrings','quads']},
  cablekickback:{primary:['glutes'],secondary:['hamstrings']},
  stepup:{primary:['quads','glutes'],secondary:['hamstrings','calves']},
  abduction:{primary:['glutes'],secondary:['quads']},
  frogpump:{primary:['glutes'],secondary:['adductors','hamstrings']},
  donkeykick:{primary:['glutes'],secondary:['hamstrings','abs']},
  clamshell:{primary:['glutes'],secondary:['adductors']},
  firehydrant:{primary:['glutes'],secondary:['abs','delts']},
  swing:{primary:['glutes','hamstrings'],secondary:['lats','abs','forearms']},
  snatch:{primary:['glutes','quads','delts'],secondary:['hamstrings','traps','erectors']},
  rowing:{primary:['lats','quads'],secondary:['biceps','hamstrings','erectors']},
  battlerope:{primary:['delts','abs'],secondary:['lats','forearms','quads']},
  burpee:{primary:['quads','pecs','abs'],secondary:['glutes','calves','delts']},
  climber:{primary:['abs','hipflexors'],secondary:['delts','quads']},
  bearcrawl:{primary:['abs','delts'],secondary:['quads','glutes']},
  getup:{primary:['glutes','abs','delts'],secondary:['quads','hamstrings']},
  run:{primary:['quads','hamstrings','calves'],secondary:['glutes','abs']},
  jump:{primary:['quads','glutes','calves'],secondary:['hamstrings']},
  throw:{primary:['delts','abs'],secondary:['pecs','lats','glutes']},
  swingbat:{primary:['abs','glutes'],secondary:['lats','forearms','quads']},
  sidestep:{primary:['glutes','quads'],secondary:['calves','adductors']},
  stretch:{primary:['hamstrings'],secondary:['glutes','erectors']},
  balance:{primary:['glutes','calves'],secondary:['abs','quads']},
  grip:{primary:['forearms'],secondary:['biceps']}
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

/* 근육군 -> GLB 노드 ID(좌우·모바일 접미사 제거). 좌우 두 개씩 들어 있다.
   ID는 physiqueroom 남/여 GLB 노드를 직접 파싱해 확인했다(tests/mesh-names.json). */
const MUSCLE_MESH={
  quads:['rectus_femoris','vastus_lateralis','vastus_medialis','vastus_intermedius'],
  hamstrings:['biceps_femoris_long','biceps_femoris_short','semitendinosus','semimembranosus'],
  glutes:['gluteus_maximus','gluteus_medius','gluteus_minimus'],
  calves:['gastrocnemius_lateral','gastrocnemius_medial','soleus','plantaris'],
  pecs:['pectoralis_major_clavicular','pectoralis_major_sternocostal','pectoralis_major_abdominal'],
  lats:['latissimus_dorsi'],
  traps:['trapezius_upper','trapezius_middle','trapezius_lower'],
  delts:['deltoid_anterior','deltoid_lateral','deltoid_posterior'],
  biceps:['biceps_brachii_long','biceps_brachii_short','brachialis'],
  triceps:['triceps_long','triceps_lateral','triceps_medial'],
  abs:['rectus_abdominis','external_oblique','internal_oblique','transversus_abdominis'],
  forearms:['brachioradialis_muscle','flexor_carpi_radialis','extensor_carpi_radialis_longus','extensor_carpi_radialis_brevis','palmaris_longus_muscle'],
  erectors:['iliocostalis_lumborum','iliocostalis_thoracis','longissimus_thoracis','spinalis_thoracis','multifidus_lumborum'],
  hipflexors:['psoas_major','iliacus'],
  adductors:['adductor_magnus','adductor_longus','adductor_brevis','gracilis','pectineus'],
  rotator:['supraspinatus','infraspinatus','subscapularis','teres_minor']
};
/* 뒤쪽에서 봐야 잘 보이는 근육군 — 모달을 열 때 초기 카메라 방향 결정 */
const BACK_MUSCLES=['lats','traps','hamstrings','glutes','erectors','triceps','calves','rotator'];
function initialAzimuth(pattern,part){
  const m=musclesFor(pattern,part);
  const back=m.primary.filter(n=>BACK_MUSCLES.includes(n)).length;
  return back>m.primary.length/2?Math.PI:0.55; /* 뒤에서 / 앞 비스듬히 (스쿼트는 앞) */
}
function meshBaseName(name){
  /* three.js가 이름의 점을 지워 __mobile002처럼 된다 */
  return String(name||'').replace(/__.*$/,'').replace(/_(left|right)$/,'');
}
/* 메시 기본 이름 -> 근육군 역표 */
const MESH_GROUP={};
for(const [g,names] of Object.entries(MUSCLE_MESH)) for(const n of names) MESH_GROUP[n]=g;

const MODEL_REPO='slfresh/fitmitwith-anatomy-atlas';
const MODEL_URLS={
  male:['https://cdn.jsdelivr.net/gh/'+MODEL_REPO+'@master/models/full-body-male-mobile.glb',
        'https://raw.githubusercontent.com/'+MODEL_REPO+'/master/models/full-body-male-mobile.glb'],
  female:['https://cdn.jsdelivr.net/gh/'+MODEL_REPO+'@master/models/full-body-female-mobile.glb',
          'https://raw.githubusercontent.com/'+MODEL_REPO+'/master/models/full-body-female-mobile.glb']
};
const MODEL_CREDIT='해부 모형: Z-Anatomy — The libre 3D atlas of anatomy (CC BY-SA 4.0), '
  +'원본 BodyParts3D (CC BY-SA 2.1 Japan). physiqueroom 적응본을 원본 저장소에서 불러옵니다. '
  +'여성 모형은 남성 지오메트리를 변형한 것으로 해부 전문가 검증을 받지 않았습니다.';
const MODEL_LICENSE='CC BY-SA 4.0';

/* ---------------- 뷰어 (브라우저 전용) ---------------- */
const anat={pattern:'squat',prop:'none',part:'전신',label:'',sex:'male',
  az:0.55,pol:1.32,dist:3.7,auto:false,raf:null,last:null,phase:0.35,
  three:null,renderer:null,scene:null,camera:null,root:null,labels:[],
  cache:{},loading:null,failed:false,open:false,lastFocus:null};
function anatEl(id){ return document.querySelector(id); }
function setAnatStatus(t){ const s=anatEl('#anat-status'); if(s)s.textContent=t||''; }

async function loadThree(){
  if(anat.three)return anat.three;
  const THREE=await import('three');
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  anat.three={THREE,GLTFLoader};
  return anat.three;
}
function buildScene(THREE){
  const canvas=anatEl('#anat-canvas');
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();
  const dark=document.documentElement.dataset.theme!=='light';
  scene.background=new THREE.Color(dark?0x222428:0xe8e6e1);
  const camera=new THREE.PerspectiveCamera(32,1,0.1,100);
  scene.add(new THREE.HemisphereLight(0xffffff,0x8a7f70,1.15));
  const sun=new THREE.DirectionalLight(0xffffff,2.4);
  sun.position.set(2.5,4,3); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024); scene.add(sun);
  const fill=new THREE.DirectionalLight(0xdfe8ff,0.7); fill.position.set(-3,2,2); scene.add(fill);
  const rim=new THREE.DirectionalLight(0xffffff,0.9); rim.position.set(0,2.5,-3.5); scene.add(rim);
  const disc=new THREE.Mesh(new THREE.CircleGeometry(1.05,64),
    new THREE.MeshStandardMaterial({color:dark?0x33363c:0xd8d3c8,roughness:1}));
  disc.rotation.x=-Math.PI/2; disc.position.y=-0.001; disc.receiveShadow=true; scene.add(disc);
  anat.renderer=renderer; anat.scene=scene; anat.camera=camera;
  anat.mats={
    muscle:new THREE.MeshStandardMaterial({color:0x7e4038,roughness:0.62}),
    bone:new THREE.MeshStandardMaterial({color:0xe6ddc8,roughness:0.8}),
    conn:new THREE.MeshStandardMaterial({color:0xd9c9a8,roughness:0.7}),
    context:new THREE.MeshStandardMaterial({color:0xc9a189,roughness:0.75}),
    primary:new THREE.MeshStandardMaterial({color:0xff2015,roughness:0.32,emissive:0xa01200,emissiveIntensity:1.15}),
    secondary:new THREE.MeshStandardMaterial({color:0xe07a2a,roughness:0.4,emissive:0x6b3000,emissiveIntensity:0.9})
  };
}
function baseMaterialFor(name){
  if(name==='skeleton')return anat.mats.bone;
  if(name==='connective_tissue')return anat.mats.conn;
  if(name==='head_hands_feet'||name==='breast_tissue')return anat.mats.context;
  return anat.mats.muscle;
}
function prepareModel(THREE,root){
  root.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=true;
    o.userData.base=meshBaseName(o.name);
    o.userData.group=MESH_GROUP[o.userData.base]||null;
    o.material=baseMaterialFor(o.userData.base);
  });
  let box=new THREE.Box3().setFromObject(root);
  const size=box.getSize(new THREE.Vector3());
  root.scale.setScalar(1.75/size.y);
  box=new THREE.Box3().setFromObject(root);
  root.position.y=-box.min.y;
  root.position.x=-(box.min.x+box.max.x)/2;
  root.position.z=-(box.min.z+box.max.z)/2;
  return root;
}
async function fetchModel(sex){
  if(anat.cache[sex])return anat.cache[sex];
  const {THREE,GLTFLoader}=await loadThree();
  if(!anat.renderer)buildScene(THREE);
  const loader=new GLTFLoader();
  let lastErr=null;
  for(const url of MODEL_URLS[sex]){
    try{
      const gltf=await loader.loadAsync(url,e=>{
        if(e&&e.total)setAnatStatus('해부 모형 불러오는 중… '+Math.round(e.loaded/e.total*100)+'%');
        else if(e&&e.loaded)setAnatStatus('해부 모형 불러오는 중… '+(e.loaded/1048576).toFixed(1)+'MB');
      });
      const root=prepareModel(THREE,gltf.scene);
      anat.cache[sex]=root;
      return root;
    }catch(err){ lastErr=err; }
  }
  throw lastErr||new Error('model load failed');
}
function textSprite(THREE,text,color){
  const c=document.createElement('canvas'); c.width=256; c.height=64;
  const x=c.getContext('2d');
  x.font='bold 30px sans-serif'; x.textAlign='center'; x.textBaseline='middle';
  x.fillStyle='rgba(20,20,22,0.72)';
  const w=Math.min(248,x.measureText(text).width+28);
  if(x.roundRect){ x.beginPath(); x.roundRect((256-w)/2,8,w,48,10); x.fill(); }
  else x.fillRect((256-w)/2,8,w,48);
  x.fillStyle=color; x.fillText(text,128,34);
  const tex=new THREE.CanvasTexture(c);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,transparent:true}));
  sp.scale.set(0.46,0.115,1); sp.renderOrder=5;
  return sp;
}
function applyHighlight(){
  if(!anat.root)return;
  const {THREE}=anat.three;
  const m=musclesFor(anat.pattern,anat.part);
  const centers={};
  anat.root.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.userData.group;
    if(g&&m.primary.includes(g))o.material=anat.mats.primary;
    else if(g&&m.secondary.includes(g))o.material=anat.mats.secondary;
    else o.material=baseMaterialFor(o.userData.base);
    if(g&&(m.primary.includes(g)||m.secondary.includes(g))){
      const c=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
      (centers[g]=centers[g]||[]).push(c);
    }
  });
  for(const sp of anat.labels){ anat.scene.remove(sp); sp.material.map.dispose(); sp.material.dispose(); }
  anat.labels=[];
  const specs=[];
  const addLabel=(g,color)=>{
    const pts=centers[g]; if(!pts||!pts.length)return;
    /* 좌우 중 카메라 쪽 하나에 라벨을 붙인다 */
    const cam=anat.camera.position;
    const p=pts.reduce((a,b)=>(a.distanceTo(cam)<b.distanceTo(cam)?a:b)).clone();
    specs.push({g,color,p});
  };
  for(const g of m.primary)addLabel(g,'#ff8a7a');
  for(const g of m.secondary)addLabel(g,'#f2b27a');
  /* 라벨을 좌우로 번갈아 놓고 세로 간격을 벌려 겹치지 않게 한다 */
  specs.sort((a,b)=>b.p.y-a.p.y);
  let lastY={left:9,right:9};
  specs.forEach((s,i)=>{
    const side=i%2===0?'right':'left';
    s.p.x=side==='right'?0.42:-0.42;
    if(lastY[side]-s.p.y<0.15)s.p.y=lastY[side]-0.15;
    lastY[side]=s.p.y;
    const sp=textSprite(THREE,MUSCLE_LABEL[s.g].replace('(햄스트링)',''),s.color);
    sp.position.copy(s.p);
    anat.scene.add(sp); anat.labels.push(sp);
  });
}
function syncAnatSexButtons(){
  const male=anatEl('#anat-male'), female=anatEl('#anat-female');
  if(!male||!female)return;
  male.classList.toggle('on',anat.sex==='male');
  female.classList.toggle('on',anat.sex==='female');
  male.setAttribute('aria-pressed',anat.sex==='male'?'true':'false');
  female.setAttribute('aria-pressed',anat.sex==='female'?'true':'false');
}
async function showModel(){
  const token=anat.loading=(anat.loading||0)+1;
  setAnatStatus('해부 모형 불러오는 중… (약 2.5MB)');
  try{
    const root=await fetchModel(anat.sex);
    if(token!==anat.loading||!anat.open)return;
    if(anat.root&&anat.root!==root)anat.scene.remove(anat.root);
    anat.root=root;
    if(!root.parent)anat.scene.add(root);
    anat.failed=false;
    const cv=anatEl('#anat-canvas'); if(cv)cv.hidden=false;
    const fb=anatEl('#anat-fallback'); if(fb)fb.hidden=true;
    applyHighlight();
    setAnatStatus('빨강이 주동근, 주황이 보조근입니다. 모형은 정적이라 자세와 함께 움직이지 않습니다.');
    kickAnat();
  }catch(e){
    if(token!==anat.loading||!anat.open)return;
    anat.failed=true;
    const cv=anatEl('#anat-canvas'); if(cv)cv.hidden=true;
    const fb=anatEl('#anat-fallback');
    if(fb){ fb.hidden=false;
      fb.textContent='해부 모형을 불러오지 못했어요. 인터넷 연결을 확인하세요. 자세는 실루엣으로 보세요.'; }
    setAnatStatus('');
  }
}
function drawPose(){
  const el=anatEl('#anat-pose .anim');
  if(!el||typeof drawAnim!=='function')return;
  drawAnim(el,anat.phase);
}
function anatLoop(ts){
  anat.raf=null;
  if(!anat.open)return;
  if(anat.last===null)anat.last=ts;
  const dt=Math.min(100,ts-anat.last); anat.last=ts;
  const playing=typeof animState!=='undefined'&&animState.playing;
  if(playing){
    anat.phase=(anat.phase+dt/2200*(animState.speed||1))%1;
    drawPose();
  }
  /* 수축 구간에 주동근이 더 강하게 빛난다. 멈춘 상태로 열어도 위상과 맞춘다 */
  if(anat.mats&&typeof phaseK==='function'){
    const k=phaseK(anat.phase,anat.pattern);
    anat.mats.primary.emissiveIntensity=0.55+0.85*k;
    anat.mats.secondary.emissiveIntensity=0.4+0.45*k;
  }
  if(anat.auto) anat.az+=dt*0.00045;
  if(anat.renderer&&anat.camera&&!anat.failed){
    const canvas=anatEl('#anat-canvas');
    const w=canvas.clientWidth||300, h=canvas.clientHeight||300;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr))
      anat.renderer.setSize(w,h,false);
    anat.camera.aspect=w/h; anat.camera.updateProjectionMatrix();
    /* 좁은 폰 캔버스에서는 모형·라벨이 잘리지 않게 거리를 늘린다 */
    const dist=anat.dist*Math.max(1,0.85/(w/h));
    const sp=Math.sin(anat.pol), cp=Math.cos(anat.pol);
    anat.camera.position.set(
      dist*sp*Math.sin(anat.az),0.88+dist*cp,dist*sp*Math.cos(anat.az));
    anat.camera.lookAt(0,0.88,0);
    anat.renderer.render(anat.scene,anat.camera);
  }
  if(playing||anat.auto)anat.raf=requestAnimationFrame(anatLoop);
}
function kickAnat(){ if(!anat.raf&&anat.open){anat.last=null;anat.raf=requestAnimationFrame(anatLoop);} }
function openAnatomy(pattern,prop,part,label){
  anat.pattern=pattern; anat.prop=prop; anat.part=part||'전신'; anat.label=label||'운동 동작';
  anat.sex=(typeof animState!=='undefined'&&animState.sex)||'male';
  anat.az=initialAzimuth(pattern,anat.part); anat.pol=1.32; anat.dist=3.7; anat.auto=false;
  anat.phase=(typeof animState!=='undefined'&&animState.playing&&typeof animPhase!=='undefined')?animPhase:0.35;
  const box=anatEl('#anat-modal'); if(!box)return;
  anatEl('#anat-title').textContent=anat.label;
  anatEl('#anat-muscle').textContent=muscleLabel(pattern,anat.part);
  const pose=anatEl('#anat-pose');
  if(pose&&typeof animHtml==='function')
    pose.innerHTML=animHtml(pattern,prop,anat.part,anat.label,'large');
  const auto=anatEl('#anat-auto');
  if(auto){auto.textContent='자동 회전 꺼짐';auto.setAttribute('aria-pressed','false');}
  syncAnatSexButtons();
  if(anat.scene)anat.scene.background.set(
    document.documentElement.dataset.theme!=='light'?0x222428:0xe8e6e1);
  anat.lastFocus=document.activeElement;
  box.hidden=false; anat.open=true;
  document.body.style.overflow='hidden';
  const closeBtn=anatEl('#anat-close'); if(closeBtn)closeBtn.focus();
  drawPose();
  showModel();
  kickAnat();
}
function closeAnatomy(){
  const box=anatEl('#anat-modal'); if(box)box.hidden=true;
  anat.open=false;
  document.body.style.overflow='';
  if(anat.lastFocus&&anat.lastFocus.focus)anat.lastFocus.focus();
  anat.lastFocus=null;
  if(anat.raf)cancelAnimationFrame(anat.raf);
  anat.raf=null;
}
function setAnatSex(sex){
  anat.sex=sex==='female'?'female':'male';
  if(typeof setAnimSex==='function')setAnimSex(anat.sex);
  syncAnatSexButtons();
  const pose=anatEl('#anat-pose .anim');
  if(pose)pose.dataset.sex=anat.sex;
  drawPose();
  if(anat.open)showModel();
}
function bindAnatomy(){
  const box=anatEl('#anat-modal'); if(!box)return;
  anatEl('#anat-close').onclick=closeAnatomy;
  box.addEventListener('click',e=>{ if(e.target===box)closeAnatomy(); });
  document.addEventListener('keydown',e=>{
    if(!anat.open)return;
    if(e.key==='Escape'){closeAnatomy();return;}
    if(e.key!=='Tab')return;
    const focusables=[...box.querySelectorAll('button,[tabindex]')]
      .filter(el=>!el.disabled&&el.offsetParent!==null);
    if(!focusables.length)return;
    const first=focusables[0], last=focusables[focusables.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    else if(!box.contains(document.activeElement)){e.preventDefault();first.focus();}
  });
  anatEl('#anat-front').onclick=()=>{anat.az=0;anat.pol=1.32;kickAnat();};
  anatEl('#anat-back').onclick=()=>{anat.az=Math.PI;anat.pol=1.32;kickAnat();};
  anatEl('#anat-side').onclick=()=>{anat.az=Math.PI/2;anat.pol=1.32;kickAnat();};
  anatEl('#anat-auto').onclick=e=>{
    anat.auto=!anat.auto;
    e.currentTarget.textContent=anat.auto?'자동 회전 켜짐':'자동 회전 꺼짐';
    e.currentTarget.setAttribute('aria-pressed',anat.auto?'true':'false');
    kickAnat();
  };
  anatEl('#anat-male').onclick=()=>setAnatSex('male');
  anatEl('#anat-female').onclick=()=>setAnatSex('female');
  const canvas=anatEl('#anat-canvas');
  const pointers=new Map(); let pinch=0;
  canvas.addEventListener('pointerdown',e=>{
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    const prev=pointers.get(e.pointerId);
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pointers.size===1){
      anat.az-=(e.clientX-prev[0])*0.008;
      anat.pol=Math.max(0.35,Math.min(1.65,anat.pol-(e.clientY-prev[1])*0.006));
    }else if(pointers.size===2){
      const pts=[...pointers.values()];
      const d=Math.hypot(pts[0][0]-pts[1][0],pts[0][1]-pts[1][1]);
      if(pinch)anat.dist=Math.max(2.2,Math.min(7,anat.dist*pinch/d));
      pinch=d;
    }
    kickAnat();
  });
  const release=e=>{ pointers.delete(e.pointerId); if(pointers.size<2)pinch=0; };
  canvas.addEventListener('pointerup',release);
  canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    anat.dist=Math.max(2.2,Math.min(7,anat.dist*(e.deltaY>0?1.1:0.9)));
    kickAnat();
  },{passive:false});
}
if(typeof module!=='undefined')module.exports={MUSCLE_LABEL,PART_MUSCLES,PATTERN_MUSCLES,
  MUSCLE_MESH,MESH_GROUP,BACK_MUSCLES,MODEL_URLS,MODEL_CREDIT,MODEL_LICENSE,
  musclesFor,activationFor,muscleLabel,meshBaseName,initialAzimuth};
