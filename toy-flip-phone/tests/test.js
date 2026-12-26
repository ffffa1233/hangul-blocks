const assert=require('assert');
const {SONGS,swipeAction,nextPlayback,songDuration,ICONS}=require('../app.js');
let n=0;function ok(c,m){assert.ok(c,m);n++;}

ok(SONGS.length===20,'버튼/곡 20개');
ok(new Set(SONGS.map(s=>s.title)).size===20,'곡명 중복 없음');
ok(new Set(SONGS.map(s=>s.icon)).size===20,'아이콘 중복 없음');
SONGS.forEach(s=>{
  ok(ICONS[s.icon],'아이콘 존재: '+s.icon);
  ok(s.notes.length>=12,'멜로디 길이: '+s.title);
  s.notes.forEach(([m,b])=>{ok(m>=55&&m<=86,'음역 '+s.title);ok(b>0&&b<=4,'박자 '+s.title);});
  ok(songDuration(s)>4&&songDuration(s)<40,'재생시간 '+s.title);
});
['반달','고향의 봄','옹달샘','섬집 아기','학교종이 땡땡땡','나비야','작은별','곰 세 마리','생일 축하','자전거']
 .forEach(t=>ok(SONGS.some(s=>s.title===t),'필수 동요 '+t));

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
ok(html.includes('scene.js?v=toyflip3-20261226')&&html.includes('app.js?v=toyflip3-20261226')
   &&html.includes('styles.css?v=toyflip3-20261226'),'자산 버전 갱신');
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
ok(scene.includes('castShadow')&&scene.includes('ShadowMaterial'),'조명·바닥 그림자');
ok(scene.includes('topPivot.rotation.x')&&scene.includes('OPEN_ROT')
   &&scene.includes('CLOSED_ROT'),'힌지 회전 전환 애니메이션');
ok(scene.includes('window.ToyScene')&&scene.includes('animateFold'),'씬 전환 API 노출');
ok(scene.includes('catch'),'WebGL 실패 시 폴백 유지');
ok(js.includes('window.ToyPhone')&&js.includes('getState'),'씬이 쓰는 상태 API');
ok(css.includes('100svh')&&css.includes('orientation:landscape'),'한 화면·가로 대응');
ok(css.includes('.view2d{position:absolute;inset:0'),'2D 화면 꽉 차게');
ok(css.includes('.scene3d{position:absolute;inset:0'),'3D 오버레이 전체 화면');
ok(css.includes('.closed-view')&&css.includes('.cover-sticker'),'닫힌 2D 덮개');
ok(js.includes('AudioContext')&&js.includes('catch'),'오디오 실패 격리');
ok(!/가사|lyrics/i.test(js.replace('가사는 넣지 않는다','')),'가사 미포함');
console.log('toy-flip-phone tests passed:',n);
