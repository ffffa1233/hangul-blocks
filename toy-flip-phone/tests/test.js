const assert=require('assert');
const {SONGS,swipeAction,nextPlayback,ICONS}=require('../app.js');
let n=0;function ok(c,m){assert.ok(c,m);n++;}

ok(SONGS.length===20,'버튼/곡 20개');
ok(new Set(SONGS.map(s=>s.title)).size===20,'곡명 중복 없음');
ok(new Set(SONGS.map(s=>s.icon)).size===20,'아이콘 중복 없음');
SONGS.forEach(s=>{
  ok(ICONS[s.icon],'아이콘 존재: '+s.icon);
  ok(s.title.startsWith(s.label+' · '),'라벨=곡명 앞부분: '+s.title);
  ok(/^https:\/\/upload\.wikimedia\.org\//.test(s.audio),'외부 음원 URL: '+s.title);
  ok(s.audio.endsWith('.mp3'),'아이폰 호환 MP3: '+s.title);
  ok(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(s.source),'출처 페이지: '+s.title);
  ok(['CC0','CC BY 3.0','CC BY-SA 3.0','Public domain'].includes(s.license),'자유 라이선스: '+s.title+' '+s.license);
  ok(s.performer.length>2,'연주자 표기: '+s.title);
});
ok(new Set(SONGS.map(s=>s.audio)).size===20,'음원 중복 없음');

/* 스와이프 제스처: 아래로 쓸면 닫기, 위로 쓸면 열기, 짧거나 가로면 클릭 */
ok(swipeAction(0,80)==='close','아래로 쓸어내리면 닫기');
ok(swipeAction(10,-80)==='open','위로 쓸어올리면 열기');
ok(swipeAction(0,30)===null,'짧은 움직임은 클릭');
ok(swipeAction(90,70)===null,'가로 움직임은 무시');
ok(swipeAction(0,64)==='close'&&swipeAction(0,-64)==='open','임계값 경계');
ok(nextPlayback(-1,3)===3,'정지 상태에서 재생');
ok(nextPlayback(3,3)===-1,'같은 버튼 다시 누르면 정지');
ok(nextPlayback(3,7)===7,'다른 버튼 누르면 곡 교체');

const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
const js=fs.readFileSync(path.join(root,'app.js'),'utf8');
const scene=fs.readFileSync(path.join(root,'scene.js'),'utf8');
ok(html.includes('buttonGrid')&&html.includes('toggleFold'),'화면 요소');
ok(!html.includes('type="range"')&&!html.includes('각도')&&!html.includes('angle'),
   '각도 슬라이더·수치 제거');
ok(!js.includes('setAngle')&&!scene.includes('setAngle'),'각도 API 제거');
ok(html.includes('three@0.160.0')&&html.includes('importmap'),'Three.js 버전 고정 CDN');
ok(html.includes('scene.js?v=toyflip6-20261227')&&html.includes('app.js?v=toyflip6-20261227')
   &&html.includes('styles.css?v=toyflip6-20261227'),'자산 버전 갱신');
ok(html.includes('id="view2d"')&&html.includes('id="openView"')
   &&html.includes('id="closedView"')&&html.includes('id="scene3d"'),'2D 열림/닫힘 + 3D 전환 오버레이');
ok(html.includes('closedView" hidden'),'시작은 열린 2D');
ok(js.includes("fold='open'")&&js.includes("phase='idle'"),'열림/닫힘 두 상태만');
ok(js.includes('requestFold')&&js.includes('ToyScene')&&js.includes('animateFold'),
   '전환 중 3D 애니메이션 호출');
ok(js.includes("scene3d.classList.add('show')")&&js.includes("classList.add('hide')"),
   '3D↔2D 크로스페이드');
ok(js.includes('view2d.animate')&&js.includes('rotateX'),'WebGL 실패 시 CSS 전환 폴백');
ok(js.includes('swipeAction')&&js.includes('suppressClick'),'스와이프 제스처 + 버튼 클릭 억제');
ok(js.includes("fold!=='open'||phase!=='idle'"),'닫힘/전환 중 버튼 입력 차단');
ok(scene.includes('WebGLRenderer')&&scene.includes('RoundedBoxGeometry'),'실제 3D 메시');
ok(scene.includes('CanvasTexture')&&scene.includes('drawScreen'),'화면 CanvasTexture 애니메이션');
ok(scene.includes('TubeGeometry')&&scene.includes('CylinderGeometry'),'목걸이 끈·힌지·바퀴');
ok(scene.includes('castShadow')&&scene.includes('receiveShadow')&&scene.includes('PCFSoftShadowMap'),'조명·바닥 그림자');
ok(scene.includes('topPivot.rotation.x')&&scene.includes('OPEN_ROT')
   &&scene.includes('CLOSED_ROT'),'힌지 회전 전환 애니메이션');
ok(scene.includes('window.ToyScene')&&scene.includes('animateFold'),'씬 전환 API 노출');
ok(scene.includes('catch'),'WebGL 실패 시 폴백 유지');
ok(js.includes('window.ToyPhone')&&js.includes('getState'),'씬이 쓰는 상태 API');
ok(css.includes('100svh')&&css.includes('orientation:landscape'),'한 화면·가로 대응');
ok(css.includes('.view2d{position:absolute;inset:0'),'2D 화면 꽉 차게');
ok(css.includes('.scene3d{position:absolute;inset:0'),'3D 오버레이 전체 화면');
ok(css.includes('.closed-view')&&css.includes('.cover-sticker'),'닫힌 2D 덮개');
ok(js.includes('new Audio()')&&js.includes('audio.play()'),'실제 녹음 <audio> 재생');
ok(!js.includes('AudioContext')&&!js.includes('Oscillator'),'신스 완전 제거');
ok(js.includes('불러오는 중')&&js.includes('불러오지 못했어요'),'로딩/실패 표시');
ok(html.includes('creditsList')&&html.includes('음원 출처'),'출처·라이선스 표기');

/* 버튼 라벨·아이콘·곡 매칭 */
const EXPECTED_ICON={'작은별':'star','메리 양':'sheep','징글벨':'bell','고요한 밤':'moon',
 '어메이징 그레이스':'bird','덱 더 홀':'flower','홈 온 더 레인지':'house','오 크리스마스 트리':'tree',
 '대니 보이':'music','와세일링':'mega','천사들의 노래':'chick','아이리시 자장가':'bear',
 '한밤중의 노래':'clock','베들레헴 작은 마을':'island','세 척의 배':'ship','아메리카 더 뷰티풀':'flag',
 '칠드런 고':'rabbit','스윙 로우':'wave','할아버지 시계':'whistle','밤의 자장가':'sprout'};
SONGS.forEach(s=>ok(s.icon===EXPECTED_ICON[s.label],'아이콘-곡 매칭: '+s.label+'→'+s.icon));
ok(!SONGS.some(s=>['반달','곰 세 마리','학교종','나비야'].includes(s.label)),'저작권 곡 제거');


ok(scene.includes('noiseHeight')&&scene.includes('normalCanvas')&&scene.includes('roughnessCanvas'),'procedural noise normal/roughness 맵');
ok(scene.includes('normalMap')&&scene.includes('roughnessMap')&&scene.includes('bumpMap'),'플라스틱 재질 맵 적용');
ok(scene.includes('aoDecal')&&scene.includes('contactAO')&&scene.includes('hingeAO'),'baked ambient occlusion 데칼');
ok(scene.includes('PMREMGenerator')&&scene.includes('EquirectangularReflectionMapping')&&scene.includes('scene.environment'),'HDRI sky 환경맵');
ok(scene.includes('PCFSoftShadowMap')&&scene.includes('blurSamples'),'soft shadows');
ok(scene.includes('Reflector')&&scene.includes('mirror'),'planar reflection 바닥');
ok(scene.includes('uSssColor')&&scene.includes('sheen')&&scene.includes('attenuationColor'),'subsurface scattering 근사');
ok(scene.includes('THREE.Points')&&scene.includes('updateParticles'),'particles');
ok(scene.includes('beamMat')&&scene.includes('uIntensity'),'volumetric light 빛줄기');
ok(scene.includes('AfterimagePass')&&scene.includes("uniforms['damp']"),'motion blur 잔상 후처리');
ok(scene.includes('ShaderPass')&&scene.includes('비네트')&&scene.includes('OutputPass'),'color grade 후처리');
ok(scene.includes('pointer: coarse'),'모바일 성능 스케일링');
ok(scene.includes('preview'),'시안 정지 포즈 API');

console.log('toy-flip-phone tests passed:',n);
