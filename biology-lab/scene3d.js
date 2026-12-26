import * as THREE from 'three';

export const THREE_LAB_IDS = ['cell','division','plant','flower','blood','bone','eye','dna'];

const V3 = (x,y,z)=>new THREE.Vector3(x,y,z);
function mat(color, opts={}) {
  return new THREE.MeshStandardMaterial({color, roughness:.55, metalness:.02, ...opts});
}
function mesh(geo, material, pos=[0,0,0], scale=[1,1,1], rot=[0,0,0]) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos); m.scale.set(...scale); m.rotation.set(...rot);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function ellipsoid(r, material, pos, scale, rot=[0,0,0]) {
  return mesh(new THREE.SphereGeometry(r, 40, 28), material, pos, scale, rot);
}
function cylinderBetween(a, b, radius, material, segments=16) {
  const start=V3(...a), end=V3(...b), dir=end.clone().sub(start);
  const len=dir.length();
  const m=mesh(new THREE.CylinderGeometry(radius,radius,len,segments), material);
  m.position.copy(start).add(end).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(V3(0,1,0), dir.normalize());
  return m;
}
function tube(points, radius, material, closed=false) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>V3(...p)), closed, 'catmullrom', .35);
  const m=mesh(new THREE.TubeGeometry(curve, 80, radius, 12, closed), material);
  m.userData.curve=curve;
  return m;
}
function slider(id,label,min,max,val,unit='') {
  return `<div class="ctrl"><label>${label}<output id="${id}Out">${val}${unit}</output></label><input type="range" id="${id}" min="${min}" max="${max}" value="${val}"></div>`;
}
function bindSlider(ctrl,id,unit,fn) {
  const el=ctrl.querySelector('#'+id), out=ctrl.querySelector('#'+id+'Out');
  const update=()=>{ out.textContent=el.value+unit; fn(+el.value); };
  el.addEventListener('input',update);
  return {el,update,get value(){return +el.value;},set(v){el.value=v;update();}};
}
function partButtons(items) {
  return `<div class="row bio3d-parts">${items.map((x,i)=>`<button data-part="${x[0]}" class="${i===0?'sel':''}">${x[0]}</button>`).join('')}</div>`;
}
function makeLabel(text,pos,scale=1) {
  const canvas=document.createElement('canvas'); canvas.width=256; canvas.height=96;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='rgba(255,253,246,.92)'; ctx.strokeStyle='rgba(61,122,58,.55)'; ctx.lineWidth=4;
  ctx.beginPath(); ctx.roundRect(8,12,240,72,24); ctx.fill(); ctx.stroke();
  ctx.fillStyle='#24301f'; ctx.font='800 40px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(text,128,50);
  const tex=new THREE.CanvasTexture(canvas); tex.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
  sprite.position.set(...pos); sprite.scale.set(1.65*scale,.62*scale,1); sprite.renderOrder=20;
  return sprite;
}
function bindPartButtons(ctrl, api) {
  ctrl.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{
    ctrl.querySelectorAll('[data-part]').forEach(x=>x.classList.toggle('sel',x===b));
    api.select(b.dataset.part);
  });
}

function buildCell(api) {
  const root=new THREE.Group();
  const plant=new THREE.Group(), animal=new THREE.Group();
  const wall=mesh(new THREE.BoxGeometry(4.7,3.15,2.5), mat(0x9fc47d,{transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}), [0,0,-.15]);
  const membraneP=mesh(new THREE.BoxGeometry(4.35,2.85,2.25), mat(0xeaf3d4,{transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false}), [0,0,.05]);
  const vacuole=ellipsoid(.82,mat(0x9fcbe8,{transparent:true,opacity:.78}),[1.05,-.62,.42],[1.25,.72,.72]);
  const nucleusP=ellipsoid(.62,mat(0xe5b978),[-1.05,.38,.48],[1,1,.82]);
  const nucleolusP=ellipsoid(.24,mat(0xa85a2e),[-1.05,.38,.98],[1,1,.55]);
  plant.add(wall,membraneP,vacuole,nucleusP,nucleolusP);
  api.register(wall,'세포벽','식물 세포를 단단하게 지켜 주는 바깥 벽이에요.');
  api.register(membraneP,'세포막','물질이 드나드는 것을 조절하는 얇은 막이에요.');
  api.register(vacuole,'액포','물과 양분을 저장하는 큰 주머니예요.');
  api.register(nucleusP,'핵','유전 정보를 담고 세포 일을 지휘해요.');
  [[.75,.78,.55],[-.25,-.85,.55],[1.55,.25,.35],[-1.65,-.72,.4]].forEach((p,i)=>{
    const c=ellipsoid(.42,mat(0x4f9a45),p,[1.25,.55,.55],[0,0,-.35+i*.18]);
    const stripe=ellipsoid(.3,mat(0x2f6b2a),[p[0],p[1],p[2]+.2],[1.15,.18,.2],[0,0,-.35+i*.18]);
    plant.add(c,stripe); api.register(c,'엽록체','빛으로 양분을 만드는 곳(광합성)이에요.');
  });

  const membraneA=ellipsoid(1.55,mat(0xf3cfb2,{transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false}),[0,0,0],[1.45,1.02,.82]);
  const nucleusA=ellipsoid(.68,mat(0xe5b978),[-.35,.08,.42],[1,1,.82]);
  const nucleolusA=ellipsoid(.27,mat(0xa85a2e),[-.35,.08,.96],[1,1,.55]);
  animal.add(membraneA,nucleusA,nucleolusA);
  api.register(membraneA,'세포막','물질이 드나드는 것을 조절하는 얇은 막이에요.');
  api.register(nucleusA,'핵','유전 정보를 담고 세포 일을 지휘해요.');
  [[-1.35,.75,.45],[1.25,.72,.4],[1.15,-.78,.45],[-1.25,-.78,.4]].forEach((p,i)=>{
    const m=ellipsoid(.42,mat(0xd9825f),p,[1.35,.48,.52],[0,0,.45-i*.25]);
    const inner=ellipsoid(.3,mat(0xa85a2e),[p[0],p[1],p[2]+.17],[1.15,.16,.18],[0,0,.45-i*.25]);
    animal.add(m,inner); api.register(m,'미토콘드리아','세포가 쓸 에너지를 만드는 곳이에요.');
  });
  animal.visible=false;
  root.add(plant,animal);
  let kind='plant';
  return {
    group:root, camera:[4.8,3.2,7.2], initial:'식물 세포 3D 모형이에요. 드래그해 돌리고 소기관을 눌러 보세요.',
    setup(ctrl,read){
      ctrl.innerHTML=`<div class="row"><button id="cPlant" class="sel">식물 세포</button><button id="cAnimal">동물 세포</button></div>`
        +slider('mag','현미경 배율',60,160,100,'%')
        +partButtons([['세포벽'],['세포막'],['핵'],['엽록체'],['액포'],['미토콘드리아']])
        +'<p>드래그하면 돌려 볼 수 있고, 소기관을 직접 눌러도 돼요.</p>';
      const setKind=k=>{
        kind=k; plant.visible=k==='plant'; animal.visible=k==='animal';
        ctrl.querySelector('#cPlant').classList.toggle('sel',k==='plant');
        ctrl.querySelector('#cAnimal').classList.toggle('sel',k==='animal');
        read.textContent=k==='plant'?'식물 세포예요. 세포벽과 엽록체가 있어요.':'동물 세포예요. 세포벽과 엽록체가 없어요.';
      };
      ctrl.querySelector('#cPlant').onclick=()=>setKind('plant');
      ctrl.querySelector('#cAnimal').onclick=()=>setKind('animal');
      bindSlider(ctrl,'mag','%',v=>root.scale.setScalar(v/100));
      bindPartButtons(ctrl,api);
    },
    update(t){ root.rotation.y += .0015; plant.position.y=Math.sin(t*1.2)*.04; animal.position.y=Math.sin(t*1.2)*.04; }
  };
}

function buildDivision(api) {
  const root=new THREE.Group();
  const cellMat=mat(0xf3cfb2,{transparent:true,opacity:.48,side:THREE.DoubleSide});
  const left=ellipsoid(1.45,cellMat,[-.2,0,0],[1.15,1,.78]);
  const right=ellipsoid(1.45,cellMat.clone(),[.2,0,0],[1.15,1,.78]);
  root.add(left,right);
  api.register(left,'세포','분열이 끝나면 딸세포 두 개가 돼요.');
  api.register(right,'세포','분열이 끝나면 딸세포 두 개가 돼요.');
  const chromosomes=[];
  for(let i=0;i<6;i++){
    const g=new THREE.Group(), color=i%2?0x7b6fb0:0xb5651d;
    const a=cylinderBetween([-.16,-.34,0],[.16,.34,0],.075,mat(color));
    const b=cylinderBetween([.16,-.34,0],[-.16,.34,0],.075,mat(color));
    const center=ellipsoid(.11,mat(0xf2c94c),[0,0,.04],[1,1,.7]);
    g.add(a,b,center); root.add(g); chromosomes.push(g);
    api.register(g,'염색체','복제된 유전 물질이 뭉쳐 보이는 구조예요.');
  }
  const spindleMat=new THREE.LineBasicMaterial({color:0x8a9a7a,transparent:true,opacity:.65});
  const spindleGeo=new THREE.BufferGeometry();
  const spindle=new THREE.LineSegments(spindleGeo,spindleMat); root.add(spindle);
  let progress=0;
  function layout(){
    const p=progress/100;
    const split=THREE.MathUtils.smoothstep(p,.62,1);
    left.position.x=-.15-1.25*split; right.position.x=.15+1.25*split;
    left.scale.set(1.18-.18*split,1-.05*split,.78); right.scale.copy(left.scale);
    const align=THREE.MathUtils.smoothstep(p,.12,.42);
    const separate=THREE.MathUtils.smoothstep(p,.45,.78);
    const pts=[];
    chromosomes.forEach((g,i)=>{
      const row=(i%3-1)*.72, col=i<3?-1:1;
      const start=[col*.65,row*.75,((i%2)-.5)*.5];
      const middle=[0,row,.25];
      const end=[col*1.45,row*.72,.25];
      const a=start.map((v,j)=>THREE.MathUtils.lerp(v,middle[j],align));
      const pos=a.map((v,j)=>THREE.MathUtils.lerp(v,end[j],separate));
      g.position.set(...pos); g.rotation.z=col*.18*(1-separate);
      if(p>.18&&p<.9){ pts.push(-2.1,0,-.25,...pos, 2.1,0,-.25,...pos); }
    });
    spindleGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  }
  layout();
  return {
    group:root,camera:[4.6,3,7.4],initial:'진행 슬라이더를 움직여 세포가 둘로 나뉘는 과정을 보세요.',
    setup(ctrl,read){
      ctrl.innerHTML=slider('division','분열 진행',0,100,0,'%')
        +'<div class="row"><button data-stage="0">준비</button><button data-stage="35">염색체 배열</button><button data-stage="65">염색체 분리</button><button data-stage="100">세포질 분리</button></div>'
        +'<p>염색체를 눌러 설명을 보고, 드래그해 돌려 보세요.</p>';
      const names=['준비: DNA가 복제돼요.','염색체 배열: 염색체가 가운데에 줄지어 서요.','염색체 분리: 염색체가 양쪽으로 끌려가요.','세포질 분리: 딸세포 두 개가 돼요.'];
      const s=bindSlider(ctrl,'division','%',v=>{
        progress=v; layout();
        read.innerHTML=`<b>${names[v<25?0:v<52?1:v<82?2:3]}</b>`;
      });
      ctrl.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>s.set(+b.dataset.stage));
      s.update();
    },
    update(t){ root.rotation.y=Math.sin(t*.35)*.18; }
  };
}

function leafMesh(color=0x5da24e) {
  const shape=new THREE.Shape();
  shape.moveTo(0,0); shape.bezierCurveTo(.55,.38,1.25,.38,1.75,0); shape.bezierCurveTo(1.25,-.38,.55,-.38,0,0);
  const geo=new THREE.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelThickness:.02,bevelSize:.025,bevelSegments:2,curveSegments:24});
  const m=mesh(geo,mat(color,{side:THREE.DoubleSide}));
  const vein=cylinderBetween([.05,0,.07],[1.65,0,.07],.018,mat(0x2f6b2a));
  const g=new THREE.Group(); g.add(m,vein); g.userData.surface=m; return g;
}

function buildPlant(api) {
  const root=new THREE.Group();
  const soil=mesh(new THREE.BoxGeometry(4.4,.75,2.6),mat(0x8a6d4b,{transparent:true,opacity:.58,depthWrite:false}),[0,-2.15,0]);
  const stem=tube([[0,-1.9,0],[.08,-.8,0],[-.05,.45,0],[0,1.55,0]],.11,mat(0x3d7a3a));
  root.add(soil,stem);
  api.register(stem,'줄기','물과 양분이 지나는 길이고 식물을 받쳐 줘요.');
  const leaves=[];
  [[-.05,.15,0,2.75,.25],[.02,.72,0,.25,-.2],[-.02,1.15,.05,2.9,.1]].forEach((p,i)=>{
    const leaf=leafMesh(i===1?0x6cb45e:0x5da24e);
    leaf.position.set(p[0],p[1],p[2]); leaf.rotation.set(p[4],0,p[3]); leaf.scale.setScalar(1.05);
    root.add(leaf); leaves.push(leaf);
    api.register(leaf.userData.surface,'잎','빛으로 양분을 만들고 기공으로 수증기를 내보내요.');
  });
  const flower=new THREE.Group(); flower.position.set(0,1.9,0);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    const petal=ellipsoid(.42,mat(0xe88bb0),[Math.cos(a)*.48,Math.sin(a)*.48,.05],[1.25,.62,.28],[0,0,a]);
    flower.add(petal); api.register(petal,'꽃','씨를 만들어 번식해요. 벌·나비가 꽃가루를 옮겨요.');
  }
  const center=ellipsoid(.3,mat(0xf2c94c),[0,0,.22],[1,1,.55]); flower.add(center);
  api.register(center,'꽃','씨를 만들어 번식해요. 벌·나비가 꽃가루를 옮겨요.');
  root.add(flower);
  [[0,-1.85,.75,-1.45,-2.65,.95],[0,-1.85,.75,-.55,-2.8,.65],[0,-1.85,.75,.15,-2.9,.9],[0,-1.85,.75,.9,-2.75,.65],[0,-1.85,.75,1.55,-2.6,.95]].forEach(p=>{
    const r=tube([[p[0],p[1],p[2]],[(p[0]+p[3])/2,-2.25,p[5]/2],[p[3],p[4],p[5]]],.055,mat(0xb08a5b));
    root.add(r); api.register(r,'뿌리','흙 속 물과 무기 양분을 빨아들이고 식물을 고정해요.');
  });
  const sun=ellipsoid(.38,mat(0xf2c94c,{emissive:0x8a5a00,emissiveIntensity:.35}),[-2.7,2.45,-.7],[1,1,1]);
  root.add(sun);
  const droplets=[];
  for(let i=0;i<42;i++){
    const d=ellipsoid(.045,mat(0x7fb3c8,{transparent:true,opacity:.8}),[0,0,0],[.75,1.25,.75]);
    d.userData.seed=Math.random(); root.add(d); droplets.push(d);
  }
  let light=70,humidity=40;
  function updateRead(read){
    const rate=Math.round(light*(100-humidity)/100);
    read.innerHTML=`증산 속도 <b>${rate}</b> (상대값) · 잎에서 빠져나가는 물방울 수와 속도가 슬라이더에 따라 달라져요.`;
  }
  return {
    group:root,camera:[5,3.1,7.6],initial:'식물 3D 모형이에요. 꽃·잎·줄기·뿌리를 눌러 보세요.',
    setup(ctrl,read){
      ctrl.innerHTML=slider('plight','빛의 세기',0,100,70,'')+slider('phum','공기 습도',0,100,40,'%')
        +partButtons([['꽃'],['잎'],['줄기'],['뿌리']])+'<p>드래그해 돌려 보고 각 부분을 눌러 보세요.</p>';
      bindSlider(ctrl,'plight','',v=>{light=v;updateRead(read);});
      bindSlider(ctrl,'phum','%',v=>{humidity=v;updateRead(read);});
      bindPartButtons(ctrl,api); updateRead(read);
    },
    update(t,dt){
      flower.rotation.z=Math.sin(t*.8)*.05;
      leaves.forEach((l,i)=>l.rotation.x=Math.sin(t*1.1+i)*.05);
      sun.material.emissiveIntensity=.12+light/100*.55;
      sun.scale.setScalar(.75+light/180);
      const rate=light*(100-humidity)/100;
      droplets.forEach((d,i)=>{
        const cycle=(t*(.12+rate/260)+d.userData.seed)%1;
        const leaf=leaves[i%leaves.length].position;
        d.visible=cycle<rate/105;
        d.position.set(leaf.x+(i%2?1.15:-1.15)+Math.sin(i*2.7)*.35,leaf.y+.25+cycle*1.55,.45);
        d.material.opacity=.85*(1-cycle);
      });
    }
  };
}

function buildFlower(api) {
  const root=new THREE.Group();
  const stem=tube([[0,-2.4,0],[.08,-1.2,0],[0,-.25,0]],.09,mat(0x3d7a3a));
  const leaf=leafMesh(); leaf.position.set(0,-1.35,0); leaf.rotation.z=.25; leaf.scale.setScalar(.9);
  root.add(stem,leaf);
  const ovary=ellipsoid(.42,mat(0x7aa95c),[0,-.05,0],[.85,1.15,.85]);
  root.add(ovary); api.register(ovary,'씨방','수정 뒤 열매가 되는 부분이에요.');
  const petals=[], sepals=[];
  for(let i=0;i<7;i++){
    const pivot=new THREE.Group(); pivot.position.set(0,.28,0); pivot.rotation.y=i*Math.PI*2/7;
    const tilt=new THREE.Group(); pivot.add(tilt);
    const petal=ellipsoid(.58,mat(0xe88bb0,{side:THREE.DoubleSide}),[0,.72,.18],[.62,1.25,.18]);
    tilt.add(petal); root.add(pivot); petals.push(tilt);
    api.register(petal,'꽃잎','곤충을 불러 모으는 화려한 부분이에요.');
  }
  for(let i=0;i<5;i++){
    const pivot=new THREE.Group(); pivot.position.set(0,.12,0); pivot.rotation.y=i*Math.PI*2/5+.3;
    const tilt=new THREE.Group(); pivot.add(tilt);
    const sepal=mesh(new THREE.ConeGeometry(.22,.85,20),mat(0x4e8a45),[0,.25,.28],[1,1,.45],[.65,0,0]);
    tilt.add(sepal); root.add(pivot); sepals.push(tilt);
    api.register(sepal,'꽃받침','꽃봉오리를 보호하는 부분이에요.');
  }
  const stamens=new THREE.Group();
  for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9, x=Math.cos(a)*.34,z=Math.sin(a)*.34;
    const filament=cylinderBetween([x*.35,.28,z*.35],[x,1.08,z],.025,mat(0xf2d38a));
    const anther=ellipsoid(.11,mat(0xb5651d),[x,1.15,z],[1.25,.65,.65],[0,-a,0]);
    stamens.add(filament,anther);
    api.register(anther,'수술','꽃가루를 만드는 부분이에요.');
    api.register(filament,'수술','꽃가루를 만드는 부분이에요.');
  }
  root.add(stamens);
  const pistil=cylinderBetween([0,.2,0],[0,1.42,0],.075,mat(0x8fbf6f));
  const stigma=ellipsoid(.19,mat(0x5da24e),[0,1.5,0],[1.2,.65,1.2]);
  root.add(pistil,stigma);
  api.register(pistil,'암술','꽃가루를 받아 씨가 되는 부분이에요.');
  api.register(stigma,'암술','꽃가루를 받아 씨가 되는 부분이에요.');
  let bloom=72;
  function layout(){
    const open=bloom/100;
    petals.forEach(p=>p.rotation.x=THREE.MathUtils.lerp(-.18,1.38,open));
    sepals.forEach(p=>p.rotation.x=THREE.MathUtils.lerp(-.05,.95,open));
    stamens.scale.setScalar(.72+.28*open);
    stigma.position.y=1.28+.22*open;
  }
  layout();
  return {
    group:root,camera:[4.7,2.8,7.2],initial:'꽃 3D 모형이에요. 활짝 핀 정도를 바꾸고 각 부분을 눌러 보세요.',
    setup(ctrl,read){
      ctrl.innerHTML=slider('bloom','꽃이 핀 정도',0,100,72,'%')
        +partButtons([['꽃잎'],['수술'],['암술'],['꽃받침'],['씨방']])
        +'<p>드래그해 돌려 보고 꽃잎·수술·암술을 눌러 보세요.</p>';
      bindSlider(ctrl,'bloom','%',v=>{bloom=v;layout();read.innerHTML=`꽃이 <b>${v}%</b> 피었어요. 꽃잎이 벌어질수록 수술과 암술이 잘 보여요.`;});
      bindPartButtons(ctrl,api);
      read.textContent='꽃이 72% 피었어요. 꽃잎이 벌어질수록 수술과 암술이 잘 보여요.';
    },
    update(t){ root.rotation.y+=.002; }
  };
}

function buildBlood(api) {
  const root=new THREE.Group();
  const lungL=ellipsoid(.9,mat(0xe8a0a0,{transparent:true,opacity:.82}),[-2.15,1.05,-.25],[.82,1.25,.62],[0,0,.18]);
  const lungR=ellipsoid(.9,mat(0xe8a0a0,{transparent:true,opacity:.82}),[-1.05,1.05,-.25],[.82,1.25,.62],[0,0,-.18]);
  const body=ellipsoid(1.05,mat(0xf0d7ae),[2.25,.75,-.3],[.82,1.12,.55]);
  body.geometry.translate(0,0,0);
  const heart=new THREE.Group(); heart.position.set(0,-.65,.25);
  const h1=ellipsoid(.62,mat(0xc0392b),[-.34,.28,0],[1,1.12,.82]);
  const h2=ellipsoid(.62,mat(0xc0392b),[.34,.28,0],[1,1.12,.82]);
  const h3=mesh(new THREE.ConeGeometry(.72,1.35,36),mat(0xb83227),[0,-.42,0],[1,1,.78],[Math.PI,0,-.12]);
  const aorta=tube([[-.15,.72,0],[-.15,1.18,0],[.35,1.35,0],[.55,.95,0]],.14,mat(0xd94f3d));
  heart.add(h1,h2,h3,aorta); root.add(lungL,lungR,body,heart,makeLabel('폐',[-1.6,2.25,.65]),makeLabel('온몸',[2.25,2.15,.65]),makeLabel('심장',[0,-1.85,.8]));
  api.register(lungL,'폐','산소를 받아들이고 이산화탄소를 내보내요.');
  api.register(lungR,'폐','산소를 받아들이고 이산화탄소를 내보내요.');
  api.register(body,'온몸','산소와 양분을 받아 쓰고 이산화탄소를 내보내요.');
  [h1,h2,h3,aorta].forEach(x=>api.register(x,'심장','펌프처럼 혈액을 폐와 온몸으로 보내요.'));
  const routes=[
    tube([[-.25,.05,.45],[-1.05,1.15,.45],[-1.65,1.45,.25]],.11,mat(0x7b6fb0)),
    tube([[-1.45,.35,.45],[-.95,-.15,.55],[-.3,-.55,.55]],.11,mat(0xd94f3d)),
    tube([[.45,-.05,.5],[1.25,1.05,.45],[1.85,1.35,.2]],.12,mat(0xd94f3d)),
    tube([[1.9,.05,.45],[1.15,-.75,.55],[.42,-.95,.55]],.11,mat(0x7b6fb0))
  ];
  routes.forEach((r,i)=>{root.add(r);api.register(r,'혈관',i%2?'산소가 많은 혈액이 지나는 길이에요.':'산소가 적어진 혈액이 지나는 길이에요.');});
  const particles=[];
  for(let i=0;i<18;i++){
    const p=ellipsoid(.105,mat(0xf2c94c,{emissive:0x6b4a00,emissiveIntensity:.25}),[0,0,0],[1,1,1]);
    p.userData.offset=i/18; root.add(p); particles.push(p);
  }
  let bpm=72,taps=[];
  return {
    group:root,camera:[5.2,3.1,7.8],initial:'심장·폐·온몸을 잇는 혈액 순환 3D 도식이에요. 노란 점이 혈액이에요.',
    setup(ctrl,read){
      ctrl.innerHTML=slider('bpm','심박수',40,160,72,'회/분')
        +partButtons([['심장'],['폐'],['온몸'],['혈관']])
        +'<div class="row"><button id="tapBtn" class="primary">박자에 맞춰 누르기(맥박 재기)</button></div><p id="tapOut">심장이 뛸 때마다 눌러 보세요.</p>';
      bindSlider(ctrl,'bpm','회/분',v=>{bpm=v;read.innerHTML=`심박수 <b>${bpm}회/분</b> · 심장이 뛰는 속도와 혈액 점의 속도가 함께 달라져요.`;});
      bindPartButtons(ctrl,api);
      ctrl.querySelector('#tapBtn').onclick=()=>{
        const now=performance.now(); taps.push(now); if(taps.length>6)taps.shift();
        const out=ctrl.querySelector('#tapOut');
        if(taps.length>=3){
          const avg=(taps[taps.length-1]-taps[0])/(taps.length-1);
          out.innerHTML=`누른 박자 기준 약 <b>${Math.round(60000/avg)}회/분</b>이에요.`;
        } else out.textContent=`${taps.length}번 눌렀어요. 계속 눌러 보세요.`;
      };
      read.innerHTML='심박수 <b>72회/분</b> · 운동할 때처럼 빠르게 해 보세요.';
    },
    update(t){
      const beat=1+.075*Math.max(0,Math.sin(t*bpm/60*Math.PI*2));
      heart.scale.setScalar(beat);
      particles.forEach(p=>{
        const u=(t*bpm/240+p.userData.offset)%1;
        const seg=Math.min(3,Math.floor(u*4)), local=u*4-seg;
        p.position.copy(routes[seg].userData.curve.getPointAt(local));
        p.material.color.set(seg%2?0xffd166:0xcabffd);
      });
    }
  };
}

function boneSegment(length,radius) {
  const g=new THREE.Group(), material=mat(0xf3ead2);
  const shaft=mesh(new THREE.CylinderGeometry(radius*.72,radius*.72,length,24),material,[0,-length/2,0]);
  const topA=ellipsoid(radius,material,[-radius*.55,0,0],[1,.82,.82]);
  const topB=ellipsoid(radius,material,[radius*.55,0,0],[1,.82,.82]);
  const botA=ellipsoid(radius*.92,material,[-radius*.5,-length,0],[1,.82,.82]);
  const botB=ellipsoid(radius*.92,material,[radius*.5,-length,0],[1,.82,.82]);
  g.add(shaft,topA,topB,botA,botB); g.userData.parts=[shaft,topA,topB,botA,botB];
  return g;
}
function buildBone(api) {
  const root=new THREE.Group();
  const upper=boneSegment(2.25,.34); upper.position.set(-.65,2.15,0); upper.rotation.z=.18;
  const forearmPivot=new THREE.Group(); forearmPivot.position.set(-1.05,-.05,0);
  const forearm=boneSegment(2.05,.29); forearmPivot.add(forearm);
  const hand=mesh(new THREE.BoxGeometry(.62,.85,.24),mat(0xf3ead2),[0,-2.42,0]);
  forearmPivot.add(hand);
  for(let i=0;i<4;i++){
    const finger=cylinderBetween([-.24+i*.16,-2.78,0],[-.27+i*.18,-3.28,0],.055,mat(0xf3ead2));
    forearmPivot.add(finger);
  }
  const cartilage=mesh(new THREE.CylinderGeometry(.38,.38,.24,32),mat(0x9fcbe8),[-1.05,-.05,.28],[1,1,1],[Math.PI/2,0,0]);
  const biceps=ellipsoid(.48,mat(0xc96a5a),[-.28,1.25,.42],[.72,1.65,.58],[0,0,.18]);
  const triceps=ellipsoid(.44,mat(0xa84f45),[-1.02,1.18,-.38],[.62,1.55,.52],[0,0,.18]);
  const tendon=tube([[-.38,.25,.48],[-.82,-.05,.48],[-1.02,-.42,.35]],.055,mat(0xe8dcc0));
  root.add(upper,forearmPivot,cartilage,biceps,triceps,tendon);
  upper.userData.parts.forEach(x=>api.register(x,'뼈','몸을 받치고 장기를 보호해요.'));
  forearm.userData.parts.forEach(x=>api.register(x,'뼈','몸을 받치고 장기를 보호해요.'));
  api.register(hand,'뼈','손뼈도 여러 작은 뼈로 이루어져 있어요.');
  api.register(cartilage,'연골','관절에서 충격을 줄여 주는 부분이에요.');
  api.register(biceps,'근육','줄어들며 아래팔뼈를 당겨 팔을 굽혀요.');
  api.register(triceps,'근육','팔을 펼 때 주로 일하는 근육이에요.');
  api.register(tendon,'힘줄','근육과 뼈를 이어 주는 끈이에요.');
  let bend=35;
  function layout(){
    const rad=THREE.MathUtils.degToRad(bend);
    forearmPivot.rotation.z=-rad;
    const flex=bend/130;
    biceps.scale.set(.72+.22*flex,1.65-.42*flex,.58+.16*flex);
    biceps.position.y=1.25+.18*flex;
    triceps.scale.set(.62-.1*flex,1.55+.18*flex,.52-.06*flex);
  }
  layout();
  return {
    group:root,camera:[4.2,2.4,6.6],initial:'팔뼈와 근육 3D 도식이에요. 팔 굽힘 각도를 바꿔 보세요.',
    setup(ctrl,read){
      ctrl.innerHTML=slider('bend','팔 굽힘 각도',0,130,35,'°')
        +partButtons([['뼈'],['근육'],['힘줄'],['연골']])
        +'<p>각도를 키우면 앞쪽 근육이 짧고 굵어지며 아래팔이 올라와요.</p>';
      bindSlider(ctrl,'bend','°',v=>{bend=v;layout();read.innerHTML=`팔을 <b>${v}°</b> 굽혔어요. 근육은 당길 수만 있어 앞뒤 근육이 짝으로 일해요.`;});
      bindPartButtons(ctrl,api);
      read.innerHTML='팔을 <b>35°</b> 굽혔어요. 근육은 당길 수만 있어 앞뒤 근육이 짝으로 일해요.';
    },
    update(t){ root.rotation.y=Math.sin(t*.35)*.16; }
  };
}

function buildEye(api) {
  const root=new THREE.Group();
  const eyeball=mesh(new THREE.SphereGeometry(1.65,48,32,Math.PI*.18,Math.PI*1.55),mat(0xffffff,{side:THREE.DoubleSide}),[0,0,0],[1,1,.92],[0,Math.PI/2,0]);
  const retina=mesh(new THREE.SphereGeometry(1.48,48,32,Math.PI*.25,Math.PI*1.35),mat(0xe8a06a,{side:THREE.DoubleSide}),[.08,0,0],[1,1,.9],[0,Math.PI/2,0]);
  const cornea=ellipsoid(.72,mat(0xbfe3f2,{transparent:true,opacity:.42}),[-1.48,0,.25],[.42,1,1]);
  const iris=mesh(new THREE.CylinderGeometry(.62,.62,.09,40),mat(0x6b4a2f),[-1.48,0,.28],[1,1,1],[0,0,Math.PI/2]);
  const pupil=mesh(new THREE.CylinderGeometry(.25,.25,.11,32),mat(0x111111),[-1.54,0,.29],[1,1,1],[0,0,Math.PI/2]);
  const lens=ellipsoid(.52,mat(0xcfe8f5,{transparent:true,opacity:.72}),[-1.05,0,.28],[.42,1.05,1.05]);
  const nerve=cylinderBetween([1.35,0,-.1],[2.65,0,-.25],.28,mat(0xe8c9a0));
  root.add(eyeball,retina,cornea,iris,pupil,lens,nerve);
  api.register(cornea,'각막','빛이 처음 들어오는 투명한 부분이에요.');
  api.register(iris,'홍채','동공 크기를 조절해 들어오는 빛의 양을 맞춰요.');
  api.register(lens,'수정체','빛을 모아 망막에 상을 맺히게 해요.');
  api.register(retina,'망막','상이 맺히고 빛을 신경 신호로 바꿔요.');
  api.register(nerve,'시신경','신호를 뇌로 보내요.');
  const rayMat=new THREE.LineBasicMaterial({color:0xf2c94c,transparent:true,opacity:.95});
  const rayGeo=new THREE.BufferGeometry();
  const rays=new THREE.LineSegments(rayGeo,rayMat); root.add(rays);
  let light=65,focus=50;
  function layout(){
    const pupilR=THREE.MathUtils.lerp(.42,.16,light/100);
    pupil.scale.set(1,pupilR/.25,pupilR/.25);
    const lensFat=THREE.MathUtils.lerp(.3,.62,focus/100);
    lens.scale.set(lensFat,1.05,1.05);
    const focusX=THREE.MathUtils.lerp(.55,1.32,focus/100);
    const pts=[];
    [-.72,-.36,0,.36,.72].forEach(y=>{
      pts.push(-3.4,y*1.35,.28,-1.05,y,.28,-1.05,y,.28,focusX,0,.28);
      if(focusX<1.3)pts.push(focusX,0,.28,1.32,-y*.32,.28);
    });
    rayGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  }
  layout();
  return {
    group:root,camera:[5,3,7.4],initial:'눈 3D 도식이에요. 빛의 세기와 초점을 바꿔 보세요.',
    setup(ctrl,read){
      ctrl.innerHTML=slider('eyeLight','빛의 세기',0,100,65,'')+slider('eyeFocus','가까운 것 보기(수정체 두께)',0,100,50,'')
        +partButtons([['각막'],['홍채'],['수정체'],['망막'],['시신경']])
        +'<p>빛이 셀수록 동공이 작아지고, 가까운 것을 볼수록 수정체가 두꺼워져요.</p>';
      const update=()=>{layout();read.innerHTML=`빛 <b>${light}</b>, 수정체 두께 조절 <b>${focus}</b> · 빛이 망막 한 점에 모이는지 보세요.`;};
      bindSlider(ctrl,'eyeLight','',v=>{light=v;update();});
      bindSlider(ctrl,'eyeFocus','',v=>{focus=v;update();});
      bindPartButtons(ctrl,api); update();
    },
    update(t){ root.rotation.y=Math.sin(t*.3)*.14; }
  };
}

function buildDna(api) {
  const root=new THREE.Group();
  const helix=new THREE.Group(); root.add(helix);
  const nucleus=ellipsoid(2.35,mat(0xe8c9a0,{transparent:true,opacity:.13,side:THREE.DoubleSide}),[0,0,-.35],[1,1.18,.72]);
  root.add(nucleus); api.register(nucleus,'세포핵','염색체가 들어 있는 곳이에요.');
  let speed=45,unwind=0;
  function rebuild(){
    while(helix.children.length){
      const child=helix.children.pop();
      child.traverse?.(o=>{o.geometry?.dispose?.(); if(o.material&&o.material!==undefined)o.material.dispose?.();});
    }
    api.clearPickables?.(['DNA','염기쌍','유전자']);
    const turns=THREE.MathUtils.lerp(2.6,.75,unwind/100);
    const radius=THREE.MathUtils.lerp(.92,1.18,unwind/100);
    const height=4.6, steps=72;
    [0,Math.PI].forEach((phase,side)=>{
      const pts=[];
      for(let i=0;i<=steps;i++){
        const u=i/steps,a=phase+u*turns*Math.PI*2;
        pts.push([Math.cos(a)*radius,-height/2+u*height,Math.sin(a)*radius]);
      }
      const backbone=tube(pts,.105,mat(side?0x7b6fb0:0x3d7a8a));
      helix.add(backbone);
      api.register(backbone,'DNA','유전 정보를 담은 긴 분자예요. 두 가닥이 꼬여 있어요.');
    });
    const colors=[[0xd94f3d,0xf2c94c],[0x4e9a45,0x5b8db0]];
    for(let i=0;i<30;i++){
      const u=(i+.5)/30,a=u*turns*Math.PI*2,y=-height/2+u*height;
      const p1=[Math.cos(a)*radius,y,Math.sin(a)*radius];
      const p2=[Math.cos(a+Math.PI)*radius,y,Math.sin(a+Math.PI)*radius];
      const mid=[0,y,0], pair=colors[i%2], gene=i>=11&&i<=18;
      const left=cylinderBetween(p1,mid,.075,mat(gene?0xff8c42:pair[0]));
      const right=cylinderBetween(mid,p2,.075,mat(gene?0xffc46b:pair[1]));
      helix.add(left,right);
      const name=gene?'유전자':'염기쌍';
      const desc=gene?'주황색 구간처럼, 특정 형질을 정하는 DNA의 한 부분이에요.':'A-T, G-C처럼 짝을 이뤄 두 가닥을 이어요.';
      api.register(left,name,desc); api.register(right,name,desc);
    }
  }
  rebuild();
  const chromosome=new THREE.Group(); chromosome.position.set(2.55,-1.55,.2); chromosome.rotation.z=.25;
  [[-.18,-.48,.18,.48],[.18,-.48,-.18,.48]].forEach(p=>chromosome.add(cylinderBetween([p[0],p[1],0],[p[2],p[3],0],.11,mat(0xb5651d))));
  chromosome.add(ellipsoid(.15,mat(0xf2c94c),[0,0,.06],[1,1,.7]));
  root.add(chromosome);
  chromosome.children.forEach(x=>api.register(x,'염색체','DNA가 실처럼 감겨 모인 구조예요.'));
  return {
    group:root,camera:[5,3.1,7.8],initial:'DNA 이중나선 3D 모형이에요. 회전 속도와 풀림 정도를 바꿔 보세요.',
    setup(ctrl,read){
      ctrl.innerHTML=slider('dnaSpeed','회전 속도',0,100,45,'')+slider('dnaUnwind','나선 풀림',0,100,0,'%')
        +partButtons([['DNA'],['염기쌍'],['유전자'],['염색체'],['세포핵']])
        +'<p>주황색 구간이 유전자예요. 드래그해 돌려 보세요.</p>';
      bindSlider(ctrl,'dnaSpeed','',v=>{speed=v;read.innerHTML=`회전 속도 <b>${v}</b> · DNA 두 가닥 사이의 염기쌍을 보세요.`;});
      bindSlider(ctrl,'dnaUnwind','%',v=>{unwind=v;rebuild();read.innerHTML=`나선이 <b>${v}%</b> 풀렸어요. 세포가 DNA를 읽거나 복제할 때 일부가 풀려요.`;});
      bindPartButtons(ctrl,api);
      read.textContent='주황색 구간이 유전자예요. 드래그해 돌려 보세요.';
    },
    update(t,dt){ helix.rotation.y += dt*speed/28; chromosome.rotation.y=Math.sin(t)*.35; }
  };
}

const BUILDERS={cell:buildCell,division:buildDivision,plant:buildPlant,flower:buildFlower,blood:buildBlood,bone:buildBone,eye:buildEye,dna:buildDna};

export function mountBio3D(id, stage, ctrl, read) {
  if(!BUILDERS[id]) return null;
  const probe=document.createElement('canvas');
  const gl=probe.getContext('webgl2')||probe.getContext('webgl')||probe.getContext('experimental-webgl');
  if(!gl) throw new Error('WebGL unavailable');

  stage.innerHTML=`<div class="bio3d-wrap"><div class="bio3d-canvas" role="img" aria-label="${id} 3D 모형"></div><div class="bio3d-label">3D · 드래그해 돌려 보기</div></div>`;
  const wrap=stage.querySelector('.bio3d-wrap');
  const holder=stage.querySelector('.bio3d-canvas');
  const label=stage.querySelector('.bio3d-label');
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  holder.appendChild(renderer.domElement);

  const scene=new THREE.Scene();
  const dark=document.documentElement.dataset.theme==='dark';
  scene.background=new THREE.Color(dark?0x20281d:0xeef3e2);
  const camera=new THREE.PerspectiveCamera(42,1,.1,100);
  scene.add(new THREE.HemisphereLight(0xffffff,dark?0x33402c:0xb9c8a8,2.15));
  const sun=new THREE.DirectionalLight(0xffffff,2.6);
  sun.position.set(4,6,5); sun.castShadow=true; scene.add(sun);
  const fill=new THREE.DirectionalLight(0xdceeff,1.05); fill.position.set(-4,2,-3); scene.add(fill);
  const ground=mesh(new THREE.CircleGeometry(4.6,48),new THREE.ShadowMaterial({opacity:.16}),[0,-2.72,-.4],[1,1,1],[-Math.PI/2,0,0]);
  ground.castShadow=false; scene.add(ground);

  const pickables=[];
  let selectedName='';
  function setEmissive(obj,on){
    obj.traverse?.(o=>{
      if(o.isMesh&&o.material&&'emissive' in o.material){
        if(o.userData.baseEmissive===undefined)o.userData.baseEmissive=o.material.emissive.getHex();
        if(o.userData.baseEmissiveIntensity===undefined)o.userData.baseEmissiveIntensity=o.material.emissiveIntensity;
        o.material.emissive.setHex(on?0x5a3a00:o.userData.baseEmissive);
        o.material.emissiveIntensity=on?.55:o.userData.baseEmissiveIntensity;
      }
    });
  }
  const api={
    register(obj,name,desc){
      obj.traverse?.(o=>{ if(o.isMesh){o.userData.partName=name;o.userData.partDesc=desc;pickables.push(o);} });
      if(obj.isMesh&&!pickables.includes(obj)){obj.userData.partName=name;obj.userData.partDesc=desc;pickables.push(obj);}
    },
    clearPickables(names){
      for(let i=pickables.length-1;i>=0;i--) if(names.includes(pickables[i].userData.partName)) pickables.splice(i,1);
    },
    select(name){
      selectedName=name;
      const found=pickables.find(o=>o.userData.partName===name);
      pickables.forEach(o=>setEmissive(o,o.userData.partName===name));
      label.textContent='3D · '+name;
      if(found) read.innerHTML=`<b>${name}</b> — ${found.userData.partDesc}`;
      ctrl.querySelectorAll('[data-part]').forEach(b=>b.classList.toggle('sel',b.dataset.part===name));
    }
  };

  const built=BUILDERS[id](api);
  const root=new THREE.Group();
  root.add(built.group); scene.add(root);
  camera.position.set(...(built.camera||[5,3,7.5]));
  camera.lookAt(0,0,0);
  built.setup(ctrl,read);
  if(built.initial) read.textContent=built.initial;

  function resize(){
    const w=Math.max(280,holder.clientWidth),h=Math.max(300,holder.clientHeight);
    renderer.setSize(w,h,false);
    camera.aspect=w/h; camera.updateProjectionMatrix();
  }
  const ro=new ResizeObserver(resize); ro.observe(holder); resize();

  let dragging=false,lastX=0,lastY=0,moved=0,downX=0,downY=0;
  const el=renderer.domElement;
  el.style.touchAction='none';
  el.addEventListener('pointerdown',e=>{
    dragging=true;moved=0;downX=lastX=e.clientX;downY=lastY=e.clientY;
    el.setPointerCapture?.(e.pointerId);
  });
  el.addEventListener('pointermove',e=>{
    if(!dragging)return;
    const dx=e.clientX-lastX,dy=e.clientY-lastY;
    moved+=Math.abs(dx)+Math.abs(dy); lastX=e.clientX;lastY=e.clientY;
    root.rotation.y+=dx*.008;
    root.rotation.x=THREE.MathUtils.clamp(root.rotation.x+dy*.005,-.65,.65);
  });
  el.addEventListener('pointerup',e=>{
    dragging=false;
    if(moved>7)return;
    const rect=el.getBoundingClientRect();
    const pointer=new THREE.Vector2(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
    const ray=new THREE.Raycaster(); ray.setFromCamera(pointer,camera);
    const visiblePickables=pickables.filter(o=>{
      let p=o,visible=true;
      while(p){ if(!p.visible)visible=false; p=p.parent; }
      return visible;
    });
    const hit=ray.intersectObjects(visiblePickables,false)[0];
    if(hit)api.select(hit.object.userData.partName);
  });
  el.addEventListener('wheel',e=>{
    e.preventDefault();
    const scale=THREE.MathUtils.clamp(camera.position.length()*(e.deltaY>0?1.08:.92),5.2,12);
    camera.position.setLength(scale); camera.lookAt(0,0,0);
  },{passive:false});

  let raf=0,last=performance.now(),stopped=false;
  function frame(now){
    if(stopped)return;
    const dt=Math.min(.05,(now-last)/1000); last=now;
    built.update?.(now/1000,dt);
    renderer.render(scene,camera);
    raf=requestAnimationFrame(frame);
  }
  raf=requestAnimationFrame(frame);

  return function cleanup(){
    stopped=true; cancelAnimationFrame(raf); ro.disconnect();
    scene.traverse(o=>{
      o.geometry?.dispose?.();
      if(Array.isArray(o.material))o.material.forEach(m=>m.dispose?.());
      else o.material?.dispose?.();
    });
    renderer.dispose();
    holder.innerHTML='';
  };
}
