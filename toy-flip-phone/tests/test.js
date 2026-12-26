const assert=require('assert');
const {SONGS,clampAngle,foldState,nextPlayback,songDuration,ICONS}=require('../app.js');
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

ok(clampAngle(-5)===0&&clampAngle(999)===170&&clampAngle(90)===90,'각도 클램프');
ok(foldState(0)==='closed'&&foldState(90)==='half'&&foldState(155)==='open','접기 상태');
ok(nextPlayback(-1,3)===3,'정지 상태에서 재생');
ok(nextPlayback(3,3)===-1,'같은 버튼 다시 누르면 정지');
ok(nextPlayback(3,7)===7,'다른 버튼 누르면 곡 교체');

const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
const js=fs.readFileSync(path.join(root,'app.js'),'utf8');
ok(html.includes('buttonGrid')&&html.includes('angle'),'화면 요소');
ok(css.includes('perspective')&&css.includes('preserve-3d')&&css.includes('rotateX'),'3D 접기 CSS');
ok(css.includes('100svh')&&css.includes('orientation:landscape'),'한 화면·가로 대응');
ok(js.includes('AudioContext')&&js.includes('catch'),'오디오 실패 격리');
ok(!/가사|lyrics/i.test(js.replace('가사는 넣지 않는다','')),'가사 미포함');
console.log('toy-flip-phone tests passed:',n);
