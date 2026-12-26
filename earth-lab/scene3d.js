/* 지구과학 실습 3D 장면 (Three.js 0.160.0)
   app.js가 window.Earth3D.mount/update/dispose를 호출한다.
   모듈이나 WebGL을 불러오지 못하면 app.js의 2D 캔버스가 그대로 남는다. */
import * as THREE from 'three';

const IDS = ['rotation','moon','season','eclipse','solar','moon-orbit','tide',
  'earth-inside','strata','fold-fault','lava','plate-move','jupiter-moons','comet'];

let renderer=null, scene=null, camera=null, container=null, currentId=null;
let stateRef={}, extras={}, builder=null, rafId=null, clock=null;
let orbit={az:0,pol:1.15,dist:8,target:new THREE.Vector3(0,0,0)};
let inset=null; // {camera, label} 지구에서 본 모습 등

/* ---------- 공통 도우미 ---------- */
const D2R=Math.PI/180;
function latLonVec(lat,lon,r){
  const la=lat*D2R, lo=lon*D2R;
  return new THREE.Vector3(r*Math.cos(la)*Math.cos(lo), r*Math.sin(la), -r*Math.cos(la)*Math.sin(lo));
}
function canvasTex(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  return t;
}
/* 대륙 윤곽을 그린 지구 텍스처 (경위도 다각형, 단순화) */
const CONTINENTS=[
 [[-168,66],[-140,70],[-125,71],[-110,68],[-95,69],[-85,66],[-80,62],[-78,58],[-65,50],[-55,47],[-65,44],[-70,42],[-74,39],[-76,35],[-80,32],[-81,26],[-84,30],[-89,30],[-94,29],[-97,26],[-97,22],[-94,18],[-90,21],[-87,21],[-88,16],[-83,9],[-79,9],[-83,15],[-90,14],[-95,16],[-97,16],[-102,18],[-105,20],[-110,23],[-114,29],[-117,33],[-122,37],[-124,42],[-124,48],[-130,54],[-140,60],[-152,60],[-162,58]],
 [[-45,60],[-30,68],[-22,70],[-25,76],[-40,80],[-55,76],[-58,68],[-52,60]],
 [[-79,9],[-72,12],[-64,10],[-52,5],[-44,-3],[-35,-8],[-39,-13],[-40,-21],[-48,-26],[-52,-33],[-58,-39],[-62,-41],[-65,-45],[-67,-50],[-68,-55],[-71,-54],[-74,-50],[-73,-44],[-72,-37],[-70,-30],[-70,-20],[-75,-15],[-79,-8],[-80,-4],[-80,1],[-77,4]],
 [[-6,35],[10,37],[20,32],[30,31],[34,28],[38,22],[43,12],[48,11],[51,12],[48,5],[42,-2],[40,-10],[38,-18],[35,-24],[32,-29],[26,-34],[19,-35],[17,-32],[14,-22],[13,-12],[9,-1],[9,4],[4,6],[-2,5],[-8,5],[-13,8],[-17,15],[-16,21],[-15,27],[-10,31]],
 [[-9,37],[-9,43],[-2,49],[0,51],[5,53],[8,55],[10,57],[18,56],[21,60],[25,66],[30,70],[45,68],[60,69],[75,72],[90,75],[105,77],[120,73],[140,72],[160,70],[178,66],[178,64],[162,60],[156,51],[142,50],[141,45],[135,44],[130,42],[129,38],[127,35],[126,38],[124,40],[122,38],[120,34],[122,31],[118,25],[110,20],[108,15],[109,12],[104,8],[103,2],[100,6],[98,10],[94,17],[91,22],[88,22],[80,15],[77,8],[72,20],[66,25],[61,25],[57,27],[52,26],[50,29],[48,30],[50,24],[55,24],[59,22],[55,17],[48,14],[43,12],[42,15],[38,20],[35,24],[34,28],[36,33],[36,36],[30,36],[27,37],[23,36],[19,40],[16,38],[18,40],[14,42],[12,44],[10,44],[7,44],[3,42],[0,39],[-2,37]],
 [[-5,50],[-3,53],[-5,55],[-3,58],[-1,54],[1,51]],
 [[130,31],[133,34],[137,35],[140,36],[141,40],[142,44],[140,42],[139,38],[135,34],[131,32]],
 [[113,-22],[114,-28],[115,-34],[118,-35],[124,-33],[130,-32],[135,-35],[138,-36],[140,-38],[145,-38],[150,-37],[153,-30],[153,-25],[151,-20],[149,-15],[146,-11],[142,-11],[142,-14],[141,-18],[136,-15],[136,-12],[132,-11],[130,-13],[126,-14],[122,-17],[118,-20]],
 [[167,-45],[172,-41],[174,-37],[176,-38],[174,-41],[169,-46]]
];
function earthTexture(){
  return canvasTex(1024,512,(g,w,h)=>{
    g.fillStyle='#2e5f8a';g.fillRect(0,0,w,h);
    const X=lon=>(lon+180)/360*w, Y=lat=>(90-lat)/180*h;
    CONTINENTS.forEach((poly,i)=>{
      g.beginPath();
      poly.forEach((p,j)=>j?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));
      g.closePath();
      g.fillStyle=i===1?'#dfe8e4':'#5d8a5a';g.fill();
      g.strokeStyle='rgba(30,50,35,.55)';g.lineWidth=2;g.stroke();
    });
    // 인도네시아·필리핀 섬들
    g.fillStyle='#5d8a5a';
    [[102,0,26,10],[113,1,34,22],[120,-2,22,16],[131,-3,40,16],[122,13,12,20],[141,-4,44,18]].forEach(s=>{
      g.beginPath();g.ellipse(X(s[0]),Y(s[1]),s[2],s[3],0.4,0,7);g.fill();
    });
    // 극지방 얼음
    g.fillStyle='#eef3f2';g.fillRect(0,0,w,Y(78));g.fillRect(0,Y(-66),w,h-Y(-66));
  });
}
function moonTexture(){
  return canvasTex(512,256,(g,w,h)=>{
    g.fillStyle='#c9c4b8';g.fillRect(0,0,w,h);
    for(let i=0;i<90;i++){
      const x=(i*73)%w,y=(i*41)%h,r=4+(i*13)%22;
      g.fillStyle=i%3?'rgba(120,115,105,.5)':'rgba(90,86,80,.55)';
      g.beginPath();g.arc(x,y,r,0,7);g.fill();
    }
  });
}
function jupiterTexture(){
  return canvasTex(512,256,(g,w,h)=>{
    const bands=['#c8a87e','#e3d3b3','#b98d63','#e8ddc4','#c39a6b','#e3d3b3','#a97f57','#dcc7a2'];
    bands.forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,h*i/bands.length,w,h/bands.length+1);});
    g.fillStyle='rgba(193,102,62,.85)';
    g.beginPath();g.ellipse(w*0.68,h*0.62,42,20,0,0,7);g.fill(); // 대적점
  });
}
function makeEarth(r){
  const mesh=new THREE.Mesh(
    new THREE.SphereGeometry(r,56,38),
    new THREE.MeshStandardMaterial({map:earthTexture(),roughness:0.85,metalness:0}));
  mesh.castShadow=true;mesh.receiveShadow=true;
  const group=new THREE.Group();group.add(mesh);
  return {group,mesh};
}
function makeMoon(r){
  const mesh=new THREE.Mesh(
    new THREE.SphereGeometry(r,40,28),
    new THREE.MeshStandardMaterial({map:moonTexture(),roughness:1}));
  mesh.castShadow=true;mesh.receiveShadow=true;
  return mesh;
}
function makeSun(r){
  const group=new THREE.Group();
  const core=new THREE.Mesh(new THREE.SphereGeometry(r,36,24),
    new THREE.MeshBasicMaterial({color:0xf7d774}));
  group.add(core);
  const glowTex=canvasTex(256,256,(g,w,h)=>{
    const grad=g.createRadialGradient(128,128,10,128,128,128);
    grad.addColorStop(0,'rgba(247,215,116,.85)');
    grad.addColorStop(0.35,'rgba(242,193,78,.35)');
    grad.addColorStop(1,'rgba(242,193,78,0)');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
  });
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false}));
  glow.scale.setScalar(r*5.2);group.add(glow);
  return group;
}
function textSprite(text,scale=1,color='#f2ead8'){
  const tex=canvasTex(256,80,(g)=>{
    g.font='700 40px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.shadowColor='rgba(0,0,0,.8)';g.shadowBlur=6;
    g.fillStyle=color;g.fillText(text,128,42);
  });
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
  sp.scale.set(1.15*scale,0.36*scale,1);
  return sp;
}
function orbitRing(radius,color=0x8fa3b5,opacity=0.55){
  const pts=[];
  for(let i=0;i<=96;i++){const a=i/96*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(a)*radius,0,Math.sin(a)*radius));}
  const line=new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({color,transparent:true,opacity}));
  return line;
}
function stars(n=420,spread=26){
  const pos=new Float32Array(n*3);
  for(let i=0;i<n;i++){
    const v=new THREE.Vector3((Math.random()-0.5)*spread,(Math.random()-0.5)*spread*0.7,-6-Math.random()*10);
    pos.set([v.x,v.y,v.z],i*3);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  return new THREE.Points(geo,new THREE.PointsMaterial({color:0xcfd8dc,size:0.045,transparent:true,opacity:0.8}));
}
function sunLight(pos,intensity=2.6){
  const light=new THREE.DirectionalLight(0xfff2d8,intensity);
  light.position.copy(pos);
  light.castShadow=true;
  light.shadow.mapSize.set(1024,1024);
  light.shadow.camera.left=-7;light.shadow.camera.right=7;
  light.shadow.camera.top=7;light.shadow.camera.bottom=-7;
  light.shadow.camera.near=0.5;light.shadow.camera.far=30;
  light.shadow.bias=-0.0005;
  return light;
}
function baseScene(bg=0x101820,ambient=0.42){
  const sc=new THREE.Scene();sc.background=new THREE.Color(bg);
  sc.add(new THREE.AmbientLight(0xffffff,ambient));
  sc.add(stars());
  return sc;
}
function marker(lat,lon,r,color=0xe4572e){
  const m=new THREE.Mesh(new THREE.SphereGeometry(r*0.045,16,12),
    new THREE.MeshBasicMaterial({color}));
  m.position.copy(latLonVec(lat,lon,r*1.01));
  return m;
}

/* ---------- 실습별 장면 ---------- */
const BUILDERS={};

/* 지구 자전: 태양 방향 고정, 시각 슬라이더로 지구가 실제로 돈다 */
BUILDERS['rotation']=()=>{
  const sc=baseScene();
  const sunPos=new THREE.Vector3(-3.75,0.7,0);
  const sun=makeSun(0.52);sun.position.copy(sunPos);sc.add(sun);
  const sunLabel=textSprite('태양');sunLabel.position.set(-3.75,1.55,0);sc.add(sunLabel);
  sc.add(sunLight(sunPos,2.8));
  // 햇빛 방향 화살표
  for(let i=-1;i<=1;i++){
    const dir=new THREE.Vector3(1,-0.12,0).normalize();
    const arrow=new THREE.ArrowHelper(dir,new THREE.Vector3(-3.1,i*1.15,0),1.15,0xf2c14e,0.28,0.16);
    sc.add(arrow);
  }
  const R=1.55, earth=makeEarth(R);earth.group.position.set(0.55,0,0);sc.add(earth.group);
  const axis=new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,-R*1.28,0),new THREE.Vector3(0,R*1.28,0)]),
    new THREE.LineBasicMaterial({color:0xf2ead8,transparent:true,opacity:0.6}));
  earth.group.add(axis);
  const eq=orbitRing(R*1.005,0xffffff,0.28);earth.group.add(eq);
  let mark=null,markLabel=null,latRing=null;
  function placeMarker(lat){
    if(mark){earth.mesh.remove(mark);earth.mesh.remove(markLabel);}
    if(latRing)earth.mesh.remove(latRing);
    mark=marker(lat,127,R);earth.mesh.add(mark);
    markLabel=textSprite('한국',0.85,'#ffd9c9');
    markLabel.position.copy(latLonVec(lat,127,R*1.22));earth.mesh.add(markLabel);
    const rr=R*Math.cos(lat*D2R),yy=R*Math.sin(lat*D2R);
    latRing=orbitRing(rr,0xe4572e,0.65);latRing.position.y=yy;earth.mesh.add(latRing);
  }
  placeMarker(37);
  const dayLabel=textSprite('낮',0.9);dayLabel.position.set(-1.5,2.15,0);sc.add(dayLabel);
  const nightLabel=textSprite('밤',0.9,'#9fb4c8');nightLabel.position.set(2.6,2.15,0);sc.add(nightLabel);
  return {scene:sc,cam:{az:0,pol:1.22,dist:7.6,target:new THREE.Vector3(-0.3,0,0)},
    update(s){
      earth.mesh.rotation.y=extras.calc.earthRotationDeg(s.hour)*D2R;
      placeMarker(s.lat);
    }};
};

/* 달 위상: 태양-지구-달 배치 + 지구에서 본 달 inset */
function moonSceneCommon(withShadowCone){
  const sc=baseScene(0x101820,0.07);
  const sunPos=new THREE.Vector3(-4.85,0.9,-0.6);
  const sun=makeSun(0.55);sun.position.copy(sunPos);sc.add(sun);
  const sunLabel=textSprite('태양');sunLabel.position.set(-4.85,1.8,-0.6);sc.add(sunLabel);
  const light=sunLight(sunPos,2.8);sc.add(light);sc.add(light.target);
  const earth=makeEarth(0.88);sc.add(earth.group);
  const earthLabel=textSprite('지구',0.9);earthLabel.position.set(0,1.35,0);sc.add(earthLabel);
  const moon=makeMoon(0.34);sc.add(moon);
  const moonLabel=textSprite('달',0.85);sc.add(moonLabel);
  const ring=orbitRing(2.7);sc.add(ring);
  let cone=null;
  if(withShadowCone){
    cone=new THREE.Mesh(
      new THREE.CylinderGeometry(0.9,1.08,3.1,36,1,true),
      new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.17,side:THREE.DoubleSide,depthWrite:false}));
    cone.rotation.z=Math.PI/2;cone.position.x=2.45;
    sc.add(cone);
    const cl=textSprite('지구 그림자',0.85,'#9fb4c8');cl.position.set(3.4,-1.5,0);sc.add(cl);
  }
  const insetCam=new THREE.PerspectiveCamera(32,1,0.1,50);
  return {sc,earth,moon,moonLabel,ring,insetCam,
    placeMoon(x,z){
      moon.position.set(x,0,z);
      moonLabel.position.set(x,0.72,z);
      insetCam.position.set(0,0.12,0);
      insetCam.up.set(0,1,0);
      insetCam.lookAt(x,0,z);
    }};
}
BUILDERS['moon']=()=>{
  const m=moonSceneCommon(false);
  return {scene:m.sc,cam:{az:0,pol:1.02,dist:8.6,target:new THREE.Vector3(-0.4,0,0)},
    inset:{camera:m.insetCam,label:'지구에서 본 달'},
    update(s,dt){
      const a=extras.calc.moonOrbitRad(s.age);
      m.placeMoon(-Math.cos(a)*2.7,Math.sin(a)*2.7);
      m.earth.mesh.rotation.y+=dt*0.25;
    }};
};
BUILDERS['eclipse']=()=>{
  const m=moonSceneCommon(true);
  return {scene:m.sc,cam:{az:0,pol:1.05,dist:8.8,target:new THREE.Vector3(-0.2,0,0)},
    inset:{camera:m.insetCam,label:'지구에서 본 달'},
    update(s,dt){
      const a=s.angle*D2R,r=2.7*s.dist;
      m.placeMoon(-Math.cos(a)*r,Math.sin(a)*r);
      m.ring.scale.setScalar(s.dist);
      // 월식이면 달이 붉게 보인다
      const inShadow=Math.abs(((s.angle-180)%360+540)%360-180)<12;
      m.moon.material.emissive=new THREE.Color(inShadow?0x5a1408:0x000000);
      m.earth.mesh.rotation.y+=dt*0.25;
    }};
};
BUILDERS['moon-orbit']=()=>{
  const sc=baseScene();
  const sun=makeSun(0.72);sc.add(sun);
  const sunLabel=textSprite('태양');sunLabel.position.set(0,1.35,0);sc.add(sunLabel);
  const light=sunLight(new THREE.Vector3(0,1.2,0),2.6);sc.add(light);sc.add(light.target);
  sc.add(orbitRing(3.6,0x8fa3b5,0.4));
  const earth=makeEarth(0.46);sc.add(earth.group);
  const moon=makeMoon(0.17);sc.add(moon);
  const moonRing=orbitRing(1.05,0x8fa3b5,0.5);sc.add(moonRing);
  const earthLabel=textSprite('지구',0.85);sc.add(earthLabel);
  const moonLabel=textSprite('달',0.8);sc.add(moonLabel);
  const insetCam=new THREE.PerspectiveCamera(30,1,0.05,50);
  return {scene:sc,cam:{az:0,pol:0.72,dist:10.5,target:new THREE.Vector3(0,0,0)},
    inset:{camera:insetCam,label:'지구에서 본 달'},
    update(s){
      const ea=-s.days/365.25*Math.PI*2; // 지구 공전 (북쪽에서 본 반시계)
      const ex=Math.cos(ea)*3.6,ez=Math.sin(ea)*3.6;
      earth.group.position.set(ex,0,ez);
      earthLabel.position.set(ex,0.85,ez);
      moonRing.position.set(ex,0,ez);
      // 삭일 때 달이 태양 쪽에 오도록 지구 공전각에 맞춘다
      const ma=Math.PI+ea-extras.calc.moonOrbitRad(s.days);
      const mx=ex+Math.cos(ma)*1.05,mz=ez+Math.sin(ma)*1.05;
      moon.position.set(mx,0,mz);
      moonLabel.position.set(mx,0.45,mz);
      light.target.position.set(ex,0,ez);
      insetCam.position.set(ex,0.06,ez);insetCam.up.set(0,1,0);insetCam.lookAt(mx,0,mz);
    }};
};

/* 계절: 궤도 + 자전축 기울기 고정, 날짜 슬라이더로 공전 */
BUILDERS['season']=()=>{
  const sc=baseScene();
  const sun=makeSun(0.72);sc.add(sun);
  const sunLabel=textSprite('태양');sunLabel.position.set(0,1.35,0);sc.add(sunLabel);
  const light=sunLight(new THREE.Vector3(0,1.4,0),2.8);sc.add(light);sc.add(light.target);
  sc.add(orbitRing(3.35,0x8fa3b5,0.5));
  const tiltGroup=new THREE.Group();tiltGroup.rotation.z=23.5*D2R;sc.add(tiltGroup);
  const earth=makeEarth(0.82);tiltGroup.add(earth.group);
  const axis=new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,-1.3,0),new THREE.Vector3(0,1.3,0)]),
    new THREE.LineBasicMaterial({color:0xf2ead8}));
  tiltGroup.add(axis);
  const north=textSprite('북극',1.0);north.position.set(0,1.62,0);tiltGroup.add(north);
  const mark=marker(37,127,0.82);earth.mesh.add(mark);
  const spots=[['하지',3.35,0],['추분',0,-3.35],['동지',-3.35,0],['춘분',0,3.35]];
  spots.forEach(([name,x,z])=>{
    const l=textSprite(name,1.15);l.position.set(x*1.16,0.55,z*1.16);sc.add(l);
  });
  return {scene:sc,cam:{az:0,pol:0.78,dist:10.2,target:new THREE.Vector3(0,0,0)},
    update(s,dt){
      const a=extras.calc.seasonEarthRad(s.day);
      const ex=Math.cos(a)*3.35,ez=Math.sin(a)*3.35;
      tiltGroup.position.set(ex,0,ez);
      light.target.position.set(ex,0,ez);
      earth.mesh.rotation.y+=dt*0.7;
      mark.position.copy(latLonVec(s.lat,127,0.83));
    }};
};

/* 태양계: 행성 공전, 선택 행성 강조 */
BUILDERS['solar']=()=>{
  const sc=baseScene();
  const sun=makeSun(0.85);sc.add(sun);
  const sunLabel=textSprite('태양');sunLabel.position.set(0,1.55,0);sc.add(sunLabel);
  const light=new THREE.PointLight(0xfff2d8,60,0,1.6);light.position.set(0,0.6,0);sc.add(light);
  sc.add(new THREE.AmbientLight(0xffffff,0.25));
  const planets=extras.planets.map((p,i)=>{
    const orbitR=1.45+i*0.68;
    sc.add(orbitRing(orbitR,0x8fa3b5,0.32));
    const r=Math.min(0.46,0.1+Math.sqrt(p.radiusKm/6371)*0.15);
    let mat;
    if(p.name==='지구')mat=new THREE.MeshStandardMaterial({map:earthTexture(),roughness:0.85});
    else if(p.name==='목성')mat=new THREE.MeshStandardMaterial({map:jupiterTexture(),roughness:0.9});
    else mat=new THREE.MeshStandardMaterial({color:new THREE.Color(p.color),roughness:0.9});
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(r,36,24),mat);
    mesh.castShadow=true;
    const group=new THREE.Group();group.add(mesh);sc.add(group);
    if(p.name==='토성'){
      const ring=new THREE.Mesh(new THREE.RingGeometry(r*1.35,r*2.05,48),
        new THREE.MeshBasicMaterial({color:0xd6c08a,side:THREE.DoubleSide,transparent:true,opacity:0.75}));
      ring.rotation.x=Math.PI/2.4;group.add(ring);
    }
    const label=textSprite(p.name,0.98);sc.add(label);
    const halo=new THREE.Mesh(new THREE.RingGeometry(r+0.09,r+0.15,40),
      new THREE.MeshBasicMaterial({color:0xf2c14e,side:THREE.DoubleSide,transparent:true,opacity:0.95}));
    halo.rotation.x=-Math.PI/2;halo.visible=false;group.add(halo);
    return {p,orbitR,r,mesh,group,label,halo,angle:i*1.15+0.6,
      period:extras.calc.planetPeriodYears(p.au)};
  });
  return {scene:sc,cam:{az:0,pol:0.82,dist:13,target:new THREE.Vector3(0,0,0)},
    update(s,dt){
      planets.forEach((pl,i)=>{
        pl.angle-=dt*(s.speed||0)*0.55/pl.period; // 안쪽 행성이 빠르다
        const x=Math.cos(pl.angle)*pl.orbitR,z=Math.sin(pl.angle)*pl.orbitR;
        pl.group.position.set(x,0,z);
        pl.label.position.set(x,pl.r+0.42,z);
        pl.mesh.rotation.y+=dt*0.6;
        pl.halo.visible=(i===s.planet-1);
      });
    }};
};

/* 조석: 달 쪽과 반대쪽 바닷물이 부푼다 */
BUILDERS['tide']=()=>{
  const sc=baseScene();
  const light=sunLight(new THREE.Vector3(-6,4,5),2.2);sc.add(light);
  const R=1.35,earth=makeEarth(R);sc.add(earth.group);
  const water=new THREE.Mesh(new THREE.SphereGeometry(R*1.045,48,32),
    new THREE.MeshStandardMaterial({color:0x4d9fd9,transparent:true,opacity:0.5,roughness:0.25}));
  sc.add(water);
  const moon=makeMoon(0.36);sc.add(moon);
  const moonLabel=textSprite('달',0.85);sc.add(moonLabel);
  sc.add(orbitRing(3.5,0x8fa3b5,0.4));
  const mark=marker(37,127,R*1.06);sc.add(mark);
  const markLabel=textSprite('우리 해안',0.8,'#ffd9c9');sc.add(markLabel);
  return {scene:sc,cam:{az:0,pol:1.05,dist:7.8,target:new THREE.Vector3(0,0,0)},
    update(s){
      const a=s.hour/24*Math.PI*2; // 달이 하루에 한 바퀴 도는 것처럼 보인다
      const mx=Math.cos(a)*3.5,mz=-Math.sin(a)*3.5;
      moon.position.set(mx,0.35,mz);
      moonLabel.position.set(mx,1.05,mz);
      const bulge=1+s.range*0.032;
      water.scale.set(bulge,1,1);
      water.rotation.y=-Math.atan2(mz,mx);
      // 해안 표시는 고정, 지구가 돌아 만조·간조를 지난다
      const mp=latLonVec(37,127,R*1.06);
      mark.position.copy(mp);markLabel.position.copy(mp).multiplyScalar(1.22);
      earth.mesh.rotation.y=extras.calc.earthRotationDeg(s.hour)*D2R;
    }};
};

/* 지구 내부: 쐐기를 잘라 낸 단면 */
BUILDERS['earth-inside']=()=>{
  const sc=baseScene(0x171a20);
  const light=sunLight(new THREE.Vector3(-5,5,6),2.4);sc.add(light);
  const R=1.85;
  const outer=new THREE.Mesh(
    new THREE.SphereGeometry(R,64,42,Math.PI,Math.PI*1.5),
    new THREE.MeshStandardMaterial({map:earthTexture(),roughness:0.9,side:THREE.DoubleSide}));
  outer.castShadow=true;sc.add(outer);
  // 단면 원판 (동심원 텍스처)
  const faceTex=canvasTex(512,512,(g)=>{
    const rings=[[256,'#5d8a5a'],[250,'#c1663e'],[140,'#f2a541'],[49,'#f7d774']];
    rings.forEach(([r,c])=>{g.fillStyle=c;g.beginPath();g.arc(256,256,r,0,7);g.fill();});
    g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=3;
    rings.forEach(([r])=>{g.beginPath();g.arc(256,256,r,0,7);g.stroke();});
  });
  const faceMat=new THREE.MeshStandardMaterial({map:faceTex,roughness:0.95,side:THREE.DoubleSide});
  const face1=new THREE.Mesh(new THREE.CircleGeometry(R,56,-Math.PI/2,Math.PI),faceMat);
  sc.add(face1); // z=0 평면, x>0 반쪽
  const face2=new THREE.Mesh(new THREE.CircleGeometry(R,56,-Math.PI/2,Math.PI),faceMat);
  face2.rotation.y=Math.PI/2;sc.add(face2); // x=0 평면, z>0 반쪽
  const labels=[['지각',0.99],['맨틀',0.78],['외핵',0.4],['내핵',0.1]];
  labels.forEach(([name,frac],i)=>{
    const l=textSprite(name,0.98);
    const a=(-18-i*4)*D2R;
    l.position.set(Math.cos(a)*R*frac,Math.sin(a)*R*frac,0.06);
    sc.add(l);
  });
  const depthMark=new THREE.Mesh(new THREE.SphereGeometry(0.075,18,12),
    new THREE.MeshBasicMaterial({color:0xffffff}));
  sc.add(depthMark);
  const depthLineGeo=new THREE.BufferGeometry();
  const depthLine=new THREE.Line(depthLineGeo,new THREE.LineBasicMaterial({color:0xffffff}));
  sc.add(depthLine);
  return {scene:sc,cam:{az:0.65,pol:1.08,dist:6.4,target:new THREE.Vector3(0,0,0)},
    update(s){
      const rr=R*(1-s.depth/6371);
      const a=-38*D2R;
      const p=new THREE.Vector3(Math.cos(a)*rr,Math.sin(a)*rr,0.03);
      depthMark.position.copy(p);
      depthLineGeo.setFromPoints([
        new THREE.Vector3(Math.cos(a)*R,Math.sin(a)*R,0.03),p]);
    }};
};

/* 지층: 3D 블록 층 */
BUILDERS['strata']=()=>{
  const sc=baseScene(0x1a2027);
  const light=sunLight(new THREE.Vector3(-5,7,6),2.4);sc.add(light);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(16,10),
    new THREE.MeshStandardMaterial({color:0x8a7a5f,roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-1.55;ground.receiveShadow=true;sc.add(ground);
  const block=new THREE.Group();sc.add(block);
  const colors=[0xc9a86a,0xa97c50,0x8a6d4f,0xb08968,0x7f5539,0x9c6644,0x6f4e37];
  let builtN=0;
  function build(n){
    while(block.children.length)block.remove(block.children[0]);
    const totalH=2.7,h=totalH/n;
    for(let i=0;i<n;i++){
      const layer=new THREE.Mesh(new THREE.BoxGeometry(4.8,h-0.035,2.7),
        new THREE.MeshStandardMaterial({color:colors[i],roughness:0.95}));
      layer.position.y=totalH/2-h*(i+0.5)-0.15;
      layer.castShadow=true;layer.receiveShadow=true;block.add(layer);
      // 화석 점
      for(let j=0;j<4;j++){
        const f=new THREE.Mesh(new THREE.SphereGeometry(0.075,12,8),
          new THREE.MeshStandardMaterial({color:0xf2ead8,roughness:0.8}));
        f.scale.z=0.45;
        f.position.set(-1.8+j*1.15+((i*37)%10)/22,layer.position.y,1.36);
        block.add(f);
      }
      const l=textSprite((i+1)+'층',0.72);
      l.position.set(2.95,layer.position.y,0);block.add(l);
    }
    builtN=n;
  }
  build(5);
  return {scene:sc,cam:{az:0.5,pol:1.12,dist:8.4,target:new THREE.Vector3(0,0,0)},
    update(s){
      if(s.layers!==builtN)build(s.layers);
      block.rotation.z=s.tilt*D2R;
    }};
};

/* 습곡·단층: 층 블록 변형 */
BUILDERS['fold-fault']=()=>{
  const sc=baseScene(0x1a2027);
  const light=sunLight(new THREE.Vector3(-5,7,6),2.4);sc.add(light);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(18,11),
    new THREE.MeshStandardMaterial({color:0x8a7a5f,roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-1.7;ground.receiveShadow=true;sc.add(ground);
  const colors=[0xc9a86a,0xa97c50,0x8a6d4f,0xb08968,0x7f5539];
  const SEG=26,LAYERS=5,W=6.4,segW=W/SEG,layerH=0.42;
  const segs=[];
  for(let i=0;i<LAYERS;i++){
    for(let j=0;j<SEG;j++){
      const m=new THREE.Mesh(new THREE.BoxGeometry(segW*1.02,layerH-0.03,2.6),
        new THREE.MeshStandardMaterial({color:colors[i],roughness:0.95}));
      m.castShadow=true;m.receiveShadow=true;sc.add(m);
      segs.push({m,layer:i,seg:j});
    }
  }
  const arrowL=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(-4.6,0.4,0),1.3,0xe4572e,0.4,0.24);
  const arrowR=new THREE.ArrowHelper(new THREE.Vector3(-1,0,0),new THREE.Vector3(4.6,0.4,0),1.3,0xe4572e,0.4,0.24);
  sc.add(arrowL);sc.add(arrowR);
  return {scene:sc,cam:{az:0.42,pol:1.1,dist:9.6,target:new THREE.Vector3(0,-0.2,0)},
    update(s){
      const f=s.force/100;
      segs.forEach(({m,layer,seg})=>{
        const x0=-W/2+segW*(seg+0.5);
        const y0=0.85-layer*layerH;
        if(s.type<1.5){ // 미는 힘: 습곡
          const amp=f*0.85;
          const y=y0+amp*Math.sin((x0/W+0.5)*Math.PI*2.2)*(1-layer*0.06);
          const slope=amp*Math.cos((x0/W+0.5)*Math.PI*2.2)*Math.PI*2.2/W;
          m.position.set(x0*(1-f*0.16),y,0);
          m.rotation.z=Math.atan(slope)*0.85;
        }else{ // 당기는 힘: 정단층, 오른쪽 블록이 내려간다
          const right=x0>0.25;
          const drop=right?f*1.15:0;
          const gap=right?f*0.55:-f*0.1;
          m.position.set(x0+gap,y0-drop,0);
          m.rotation.z=right?-f*0.1:0;
        }
      });
      const push=s.type<1.5;
      arrowL.setDirection(new THREE.Vector3(push?1:-1,0,0));
      arrowR.setDirection(new THREE.Vector3(push?-1:1,0,0));
      arrowL.setLength(0.5+f*1.1,0.4,0.24);
      arrowR.setLength(0.5+f*1.1,0.4,0.24);
    }};
};

/* 화산·용암: 온도 높을수록 묽어 멀리 흐르고 완만한 화산 */
BUILDERS['lava']=()=>{
  const sc=baseScene(0x1c1a20);
  const light=sunLight(new THREE.Vector3(-6,7,5),2.1);sc.add(light);
  const ground=new THREE.Mesh(new THREE.CircleGeometry(7.5,48),
    new THREE.MeshStandardMaterial({color:0x6f6250,roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-1.6;ground.receiveShadow=true;sc.add(ground);
  const volcano=new THREE.Group();sc.add(volcano);
  const cone=new THREE.Mesh(new THREE.CylinderGeometry(0.55,2.5,3.1,42,1,true),
    new THREE.MeshStandardMaterial({color:0x5a4a42,roughness:1,side:THREE.DoubleSide}));
  cone.position.y=-0.05;cone.castShadow=true;volcano.add(cone);
  const crater=new THREE.Mesh(new THREE.CircleGeometry(0.55,32),
    new THREE.MeshBasicMaterial({color:0xff7a2e}));
  crater.rotation.x=-Math.PI/2;volcano.add(crater);
  const glow=new THREE.PointLight(0xff7a2e,14,9,1.8);volcano.add(glow);
  // 용암 흐름: 비탈을 따라 내려오는 띠
  const flow=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.07,1),
    new THREE.MeshBasicMaterial({color:0xff8c3a}));
  sc.add(flow);
  const pool=new THREE.Mesh(new THREE.CircleGeometry(0.8,28),
    new THREE.MeshBasicMaterial({color:0xff7a2e,transparent:true,opacity:0.9}));
  pool.rotation.x=-Math.PI/2;pool.position.y=-1.57;sc.add(pool);
  // 연기 입자
  const smokeN=90,smokePos=new Float32Array(smokeN*3),smokeSeed=[];
  for(let i=0;i<smokeN;i++)smokeSeed.push(Math.random());
  const smokeGeo=new THREE.BufferGeometry();
  smokeGeo.setAttribute('position',new THREE.BufferAttribute(smokePos,3));
  const smoke=new THREE.Points(smokeGeo,
    new THREE.PointsMaterial({color:0xb8b2a8,size:0.16,transparent:true,opacity:0.55}));
  sc.add(smoke);
  return {scene:sc,cam:{az:0.55,pol:1.12,dist:9.2,target:new THREE.Vector3(0,-0.1,0)},
    update(s,dt,t){
      const k=(s.temp-700)/600; // 0 끈적 ~ 1 묽음
      const height=2.5+k*1.1,baseR=3.1-k*0.9; // 묽으면 낮고 넓게, 끈적하면 가파르게
      cone.scale.set(baseR/2.5,height/3.1,baseR/2.5);
      cone.position.y=-1.6+height/2;
      const topY=-1.6+height;
      crater.position.y=topY+0.01;
      crater.scale.setScalar(1.15-k*0.35);
      glow.position.y=topY+0.5;
      glow.intensity=8+k*14;
      // 흐름 길이: 뜨거울수록 멀리
      const flowLen=1.2+k*3.6;
      const slopeLen=Math.hypot(baseR-0.55,height);
      const frac=Math.min(1,flowLen/slopeLen);
      const ang=0.7; // 흐름 방향 방위
      const dirx=Math.cos(ang),dirz=Math.sin(ang);
      const startR=0.55,endR=0.55+(baseR-0.55)*frac;
      const startY=topY,endY=topY-height*frac;
      flow.scale.z=Math.hypot(endR-startR,startY-endY);
      flow.position.set(dirx*(startR+endR)/2,(startY+endY)/2+0.05,dirz*(startR+endR)/2);
      flow.rotation.set(0,-ang+Math.PI/2,0);
      flow.rotateX(Math.atan2(startY-endY,endR-startR));
      pool.position.set(dirx*(endR+0.5),-1.57,dirz*(endR+0.5));
      pool.scale.setScalar(0.4+k*1.15);
      pool.visible=frac>0.92;
      for(let i=0;i<smokeN;i++){
        const life=((t*0.14)+smokeSeed[i])%1;
        smokePos[i*3]=Math.sin(smokeSeed[i]*40+life*5)*0.22*life+life*0.9;
        smokePos[i*3+1]=topY+0.25+life*2.6;
        smokePos[i*3+2]=Math.cos(smokeSeed[i]*31)*0.22*life;
      }
      smokeGeo.attributes.position.needsUpdate=true;
    }};
};

/* 판 이동: 두 판이 모이며 한쪽이 가라앉고 산맥이 솟는다 */
BUILDERS['plate-move']=()=>{
  const sc=baseScene(0x1a2027);
  const light=sunLight(new THREE.Vector3(-5,7,6),2.4);sc.add(light);
  const mantle=new THREE.Mesh(new THREE.BoxGeometry(11,1.5,4.6),
    new THREE.MeshStandardMaterial({color:0xc1663e,roughness:0.9}));
  mantle.position.y=-1.85;sc.add(mantle);
  const mantleLabel=textSprite('맨틀',0.85,'#ffd9c9');mantleLabel.position.set(0,-1.85,2.5);sc.add(mantleLabel);
  const plateMatL=new THREE.MeshStandardMaterial({color:0x8a9a6a,roughness:0.95});
  const plateMatR=new THREE.MeshStandardMaterial({color:0x6a8a9a,roughness:0.95});
  const left=new THREE.Mesh(new THREE.BoxGeometry(4.6,0.62,4.2),plateMatL);
  const right=new THREE.Mesh(new THREE.BoxGeometry(4.6,0.62,4.2),plateMatR);
  left.castShadow=right.castShadow=true;left.receiveShadow=right.receiveShadow=true;
  sc.add(left);sc.add(right);
  const slab=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.5,4.2),plateMatR);
  sc.add(slab);
  const mountains=[];
  for(let i=0;i<7;i++){
    const m=new THREE.Mesh(new THREE.ConeGeometry(0.42,1,5),
      new THREE.MeshStandardMaterial({color:0x7a6a55,roughness:1,flatShading:true}));
    m.castShadow=true;sc.add(m);mountains.push(m);
  }
  const arrowL=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(-3.6,0.75,0),1.4,0xe4572e,0.42,0.26);
  const arrowR=new THREE.ArrowHelper(new THREE.Vector3(-1,0,0),new THREE.Vector3(3.6,0.75,0),1.4,0xe4572e,0.42,0.26);
  sc.add(arrowL);sc.add(arrowR);
  return {scene:sc,cam:{az:0.45,pol:1.08,dist:10.4,target:new THREE.Vector3(0,-0.5,0)},
    update(s){
      const km=s.speed*s.years*10; // cm/년 × 백만 년 → km
      const k=Math.min(1,km/3000);
      left.position.set(-2.5+k*0.85,-0.8,0);
      right.position.set(2.5-k*0.85,-0.8,0);
      slab.position.set(0.75-k*0.4,-1.55-k*0.35,0);
      slab.rotation.z=-0.62;
      mountains.forEach((m,i)=>{
        const h=0.22+k*(0.62+((i*29)%10)/18);
        m.scale.set(1,h,1);
        m.position.set(-0.18+((i*37)%10)/36,-0.49+h/2,-1.7+i*0.57);
      });
      arrowL.position.x=-3.9+k*0.85;arrowR.position.x=3.9-k*0.85;
    }};
};

/* 목성 위성 */
BUILDERS['jupiter-moons']=()=>{
  const sc=baseScene();
  const light=sunLight(new THREE.Vector3(-7,3,5),2.5);sc.add(light);
  const jupiter=new THREE.Mesh(new THREE.SphereGeometry(1.5,52,36),
    new THREE.MeshStandardMaterial({map:jupiterTexture(),roughness:0.9}));
  jupiter.castShadow=true;sc.add(jupiter);
  const jLabel=textSprite('목성',0.95);jLabel.position.set(0,2.15,0);sc.add(jLabel);
  const MOONS=[
    {name:'이오',period:1.77,color:0xe8d27a},
    {name:'유로파',period:3.55,color:0xd9cfc0},
    {name:'가니메데',period:7.15,color:0xa89880},
    {name:'칼리스토',period:16.69,color:0x8a7a68}];
  const moons=MOONS.map((m,i)=>{
    const orbitR=2.15+i*0.78;
    sc.add(orbitRing(orbitR,0x8fa3b5,0.35));
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(0.17+i*0.025,26,18),
      new THREE.MeshStandardMaterial({color:m.color,roughness:0.95}));
    mesh.castShadow=true;sc.add(mesh);
    const label=textSprite(m.name,0.8);sc.add(label);
    const halo=new THREE.Mesh(new THREE.RingGeometry(0.3,0.37,36),
      new THREE.MeshBasicMaterial({color:0xf2c14e,side:THREE.DoubleSide}));
    halo.rotation.x=-Math.PI/2;halo.visible=false;sc.add(halo);
    return {...m,orbitR,mesh,label,halo,angle:i*1.7+0.5};
  });
  return {scene:sc,cam:{az:0,pol:0.95,dist:10.6,target:new THREE.Vector3(0,0,0)},
    update(s,dt){
      jupiter.rotation.y+=dt*0.35;
      moons.forEach((m,i)=>{
        m.angle-=dt*0.85/m.period; // 하루를 약 0.85초로
        const x=Math.cos(m.angle)*m.orbitR,z=Math.sin(m.angle)*m.orbitR;
        m.mesh.position.set(x,0,z);
        m.label.position.set(x,0.5,z);
        m.halo.position.set(x,0,z);
        m.halo.visible=(i===s.moon-1);
      });
    }};
};

/* 혜성: 찌그러진 타원 궤도, 태양 가까이서 꼬리가 길어진다 */
BUILDERS['comet']=()=>{
  const sc=baseScene();
  const sun=makeSun(0.62);sc.add(sun);
  const sunLabel=textSprite('태양');sunLabel.position.set(0,1.2,0);sc.add(sunLabel);
  const light=new THREE.PointLight(0xfff2d8,50,0,1.6);light.position.set(0,0.5,0);sc.add(light);
  sc.add(new THREE.AmbientLight(0xffffff,0.3));
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.17,24,16),
    new THREE.MeshStandardMaterial({color:0xdfe8ee,roughness:0.6,emissive:0x334455}));
  sc.add(head);
  const tail=new THREE.Mesh(new THREE.ConeGeometry(0.34,1,24,1,true),
    new THREE.MeshBasicMaterial({color:0x9fd3e8,transparent:true,opacity:0.4,side:THREE.DoubleSide,depthWrite:false}));
  sc.add(tail);
  const cometLabel=textSprite('혜성',0.85);sc.add(cometLabel);
  let orbitLine=null,builtAu=0,meanAnomaly=0.6;
  function buildOrbit(a,e){
    if(orbitLine){sc.remove(orbitLine);orbitLine.geometry.dispose();}
    const b=a*Math.sqrt(1-e*e),pts=[];
    for(let i=0;i<=140;i++){
      const t=i/140*Math.PI*2;
      pts.push(new THREE.Vector3(a*Math.cos(t)-a*e,0,b*Math.sin(t)));
    }
    orbitLine=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({color:0x8fa3b5,transparent:true,opacity:0.55}));
    sc.add(orbitLine);
  }
  return {scene:sc,cam:{az:0,pol:0.85,dist:12.5,target:new THREE.Vector3(-1.1,0,0)},
    update(s,dt){
      const a=1.1+Math.log10(s.au)*2.2; // 긴반지름을 로그로 줄여 그린다
      const e=0.82,b=a*Math.sqrt(1-e*e);
      if(s.au!==builtAu){buildOrbit(a,e);builtAu=s.au;}
      const period=Math.pow(s.au,1.5);
      meanAnomaly+=dt*2.2/Math.max(1,Math.sqrt(period));
      let E=meanAnomaly;
      for(let i=0;i<5;i++)E=E-(E-e*Math.sin(E)-meanAnomaly)/(1-e*Math.cos(E));
      const x=a*Math.cos(E)-a*e,z=b*Math.sin(E);
      head.position.set(x,0,z);
      cometLabel.position.set(x,0.55,z);
      const distSun=Math.hypot(x,z);
      const tailLen=THREE.MathUtils.clamp(3.4/(distSun+0.35),0.25,3.2);
      tail.scale.set(1,tailLen,1);
      const away=new THREE.Vector3(x,0,z).normalize();
      tail.position.copy(head.position).addScaledVector(away,tailLen/2);
      tail.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),away);
    }};
};

/* ---------- 마운트/해제 ---------- */
function applyCamera(){
  if(!camera)return;
  const sp=Math.sin(orbit.pol),cp=Math.cos(orbit.pol);
  camera.position.set(
    orbit.target.x+orbit.dist*sp*Math.sin(orbit.az),
    orbit.target.y+orbit.dist*cp,
    orbit.target.z+orbit.dist*sp*Math.cos(orbit.az));
  camera.lookAt(orbit.target);
}
function resize(){
  if(!renderer||!container)return;
  const w=container.clientWidth||720,h=container.clientHeight||460;
  renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();
  if(inset)inset.camera.aspect=1;
}
function animate(){
  rafId=requestAnimationFrame(animate);
  const dt=Math.min(0.05,clock.getDelta()),t=clock.elapsedTime;
  if(builder&&builder.update)builder.update(stateRef,dt,t);
  applyCamera();
  const w=container.clientWidth,h=container.clientHeight;
  renderer.setScissorTest(false);
  renderer.setViewport(0,0,w,h);
  renderer.render(scene,camera);
  if(inset){
    const iw=Math.floor(w*0.3),ih=iw;
    renderer.setScissorTest(true);
    renderer.setScissor(w-iw-10,10,iw,ih);
    renderer.setViewport(w-iw-10,10,iw,ih);
    renderer.render(scene,inset.camera);
    renderer.setScissorTest(false);
  }
}
function dispose(){
  window.removeEventListener('resize',resize);
  if(rafId)cancelAnimationFrame(rafId);
  rafId=null;
  if(renderer){
    renderer.dispose();
    if(renderer.domElement.parentElement)renderer.domElement.remove();
  }
  if(container){
    const label=container.querySelector('.inset-label');
    if(label)label.remove();
  }
  renderer=null;scene=null;camera=null;builder=null;inset=null;currentId=null;
}
function mount(el,id,state,ex){
  if(!BUILDERS[id])return false;
  dispose();
  container=el;currentId=id;stateRef=state||{};extras=ex||{};
  try{
    renderer=new THREE.WebGLRenderer({antialias:true});
  }catch(e){
    renderer=null;return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  camera=new THREE.PerspectiveCamera(42,720/460,0.1,120);
  builder=BUILDERS[id]();
  scene=builder.scene;
  inset=builder.inset||null;
  if(inset){
    const label=document.createElement('div');
    label.className='inset-label';label.textContent=inset.label;
    el.appendChild(label);
  }
  orbit={az:builder.cam.az,pol:builder.cam.pol,dist:builder.cam.dist,
    target:builder.cam.target.clone()};
  // 끌어서 돌려보기 + 휠 확대
  let dragging=false,lastX=0,lastY=0;
  const cv=renderer.domElement;
  cv.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;cv.setPointerCapture(e.pointerId);});
  cv.addEventListener('pointermove',e=>{
    if(!dragging)return;
    orbit.az-=(e.clientX-lastX)*0.008;
    orbit.pol=THREE.MathUtils.clamp(orbit.pol-(e.clientY-lastY)*0.006,0.25,1.5);
    lastX=e.clientX;lastY=e.clientY;
  });
  cv.addEventListener('pointerup',()=>dragging=false);
  cv.addEventListener('pointercancel',()=>dragging=false);
  cv.addEventListener('wheel',e=>{
    e.preventDefault();
    orbit.dist=THREE.MathUtils.clamp(orbit.dist*(1+Math.sign(e.deltaY)*0.09),3.5,20);
  },{passive:false});
  clock=new THREE.Clock();
  resize();
  window.addEventListener('resize',resize);
  if(builder.update)builder.update(stateRef,0,0);
  animate();
  return true;
}
function update(state){
  stateRef=state||stateRef;
  if(builder&&builder.update)builder.update(stateRef,0,clock?clock.elapsedTime:0);
}

window.Earth3D={ids:IDS.slice(),mount,update,dispose,ready:true};
window.dispatchEvent(new Event('earth3d-ready'));
