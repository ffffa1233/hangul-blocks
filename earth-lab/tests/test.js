'use strict';
const assert=require('assert');
const {EarthCalc,PLANETS,ROCKS,CLOUDS,LABS,CATEGORIES}=require('../data.js');
let n=0;const ok=(c,m)=>{assert.ok(c,m);n++;};
const near=(a,b,t,m)=>{assert.ok(Math.abs(a-b)<=t,`${m}: ${a} vs ${b}`);n++;};

// 달 위상
near(EarthCalc.moonPhase(0).illumination,0,0.001,'삭 밝기');
near(EarthCalc.moonPhase(14.765).illumination,1,0.01,'보름 밝기');
near(EarthCalc.moonPhase(7.38).illumination,0.5,0.01,'상현 밝기');
ok(EarthCalc.moonPhase(7.38).name.includes('상현'),'상현 이름');
ok(EarthCalc.moonPhase(EarthCalc.MOON_CYCLE).age<0.01,'주기 wrap');
const age=EarthCalc.moonAgeFromDate(new Date(Date.UTC(2000,0,21,4,40))); // 2000-01-21 보름 무렵
ok(age>13&&age<16,'날짜로 구한 월령 '+age);

// 남중고도·낮 길이 (서울 37.5°)
near(EarthCalc.noonAltitude(37.5,172),76,1.5,'하지 남중고도');
near(EarthCalc.noonAltitude(37.5,355),29,1.5,'동지 남중고도');
ok(EarthCalc.dayLengthHours(37.5,172)>14,'하지 낮 길이');
ok(EarthCalc.dayLengthHours(37.5,355)<10,'동지 낮 길이');
near(EarthCalc.dayLengthHours(0,80),12,0.3,'적도 낮 길이');
ok(EarthCalc.noonAltitude(-37.5,355)>EarthCalc.noonAltitude(-37.5,172),'남반구 반대 계절');

// 지진파 거리
near(EarthCalc.seismicDistance(EarthCalc.seismicDt(240)),240,0.001,'거리 왕복');
near(EarthCalc.seismicDt(240),28.57,0.1,'240km 도착 차이');
near(EarthCalc.seismicDistance(10),84,1,'10초 차이 거리');

// 행성 주기 (케플러)
near(EarthCalc.planetPeriodYears(1),1,0.001,'지구 주기');
near(EarthCalc.planetPeriodYears(5.203),11.86,0.05,'목성 주기');
ok(PLANETS.length===8,'행성 8개');
ok(PLANETS.every((p,i)=>i===0||p.au>PLANETS[i-1].au),'거리 순서');

// 일식·월식 판정
ok(EarthCalc.eclipseType(180,180,1).includes('개기일식'),'개기일식');
ok(EarthCalc.eclipseType(180,180,1.08).includes('금환일식'),'금환일식');
ok(EarthCalc.eclipseType(180,0,1).includes('월식'),'월식');
ok(EarthCalc.eclipseType(180,270,1)==='식 없음','식 없음');

// 지층 순서
assert.deepStrictEqual(EarthCalc.layerAgeOrder(['1층','2층','3층']),['3층','2층','1층']);n++;

// 데이터 무결성
ok(LABS.length>=50,'실습 50개 이상: '+LABS.length);
ok(new Set(LABS.map(l=>l.id)).size===LABS.length,'id 중복 없음');
LABS.forEach(l=>{
  ok(l.controls.length>=1,l.id+' 변수');
  l.controls.forEach(c=>ok(c.def>=c.min&&c.def<=c.max,l.id+' 기본값 범위'));
  ok(l.explain.core&&l.explain.now&&l.explain.try&&l.explain.watch,l.id+' 설명 4단');
  ok(l.quiz.choices.length===3&&l.quiz.answer>=0&&l.quiz.answer<3,l.id+' 퀴즈');
});
ok(ROCKS.length===8&&ROCKS.every(r=>['화성암','퇴적암','변성암'].includes(r.type)),'암석 분류');
ok(CLOUDS.length===6,'구름 6종');

console.log(`earth-lab tests: ${n} passed`);

// 확장 실습: 영역·계산 검증
ok(CATEGORIES.length===6,'영역 6개');
CATEGORIES.forEach(c=>ok(LABS.filter(l=>l.category===c).length>=8,c+' 실습 8개 이상'));
LABS.forEach(l=>{
  ok(CATEGORIES.includes(l.category),l.id+' 영역');
  if(l.compute){
    const def={},min={},max={};
    l.controls.forEach(c=>{def[c.key]=c.def;min[c.key]=c.min;max[c.key]=c.max;});
    [def,min,max].forEach(st=>{
      const r=l.compute(st);
      ok(r.text&&r.text.length>5,l.id+' 계산 결과 문장');
      ok(!/NaN|undefined|Infinity/.test(r.text),l.id+' 계산 NaN 없음: '+r.text);
      (r.bars||[]).forEach(b=>ok(isFinite(b.value)&&b.max>0,l.id+' 막대 값'));
    });
  }
});
// 대표 계산값
const byId=id=>LABS.find(l=>l.id===id);
ok(byId('spin-speed').compute({lat:0}).text.includes('1,670'),'적도 자전속도');
ok(byId('timezone').compute({lon:45}).text.includes('3'),'경도 시간차');
ok(byId('kepler').compute({au:4}).text.includes('8'),'케플러 4AU');
ok(byId('half-life').compute({remain:25,half:12.5}).text.includes('25'),'반감기 나이');
ok(byId('tsunami').compute({depth:4000}).text.includes('713'),'쓰나미 속도');
ok(byId('rainfall').compute({mm:50,area:10}).text.includes('500'),'강수량 리터');
console.log('labs:',LABS.length);

// 3D 장면 (scene3d.js) 연결 검증
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const scene3d=fs.readFileSync(path.join(root,'scene3d.js'),'utf8');
const appJs=fs.readFileSync(path.join(root,'app.js'),'utf8');
const indexHtml=fs.readFileSync(path.join(root,'index.html'),'utf8');
const EXPECTED_3D=['rotation','moon','season','eclipse','solar','moon-orbit','tide',
  'earth-inside','strata','fold-fault','lava','plate-move','jupiter-moons','comet'];
EXPECTED_3D.forEach(id=>{
  ok(LABS.some(l=>l.id===id),'3D 실습 존재 '+id);
  ok(scene3d.includes("BUILDERS['"+id+"']"),'3D 장면 빌더 '+id);
  ok(appJs.includes("'"+id+"'"),'app.js 3D 목록 '+id);
});
ok(indexHtml.includes('three@0.160.0'),'Three.js 버전 고정');
ok(indexHtml.includes('scene3d.js?v=earthlab3-20261226'),'scene3d 자산 버전');
ok(indexHtml.includes('app.js?v=earthlab3-20261226'),'app 자산 버전');
ok(appJs.includes('earth3d-ready'),'3D 준비 이벤트 폴백 연결');
ok(scene3d.includes('earth3d-ready'),'3D 준비 이벤트 발행');
ok(scene3d.includes('WebGLRenderer'),'Three.js 렌더러 사용');
// 자전 각도: 12시에 한국이 태양 쪽, 0시에 반대쪽
near(EarthCalc.koreaAzimuthDeg(12),180,0.001,'정오 한국 방위각');
near(((EarthCalc.koreaAzimuthDeg(0)%360)+360)%360,0,0.001,'자정 한국 방위각');
near(EarthCalc.earthRotationDeg(18)-EarthCalc.earthRotationDeg(12),90,0.001,'6시간에 90도 자전');
// 달 공전각: 삭 0, 상현 90도, 보름 180도
near(EarthCalc.moonOrbitRad(0),0,0.001,'삭 공전각');
near(EarthCalc.moonOrbitRad(EarthCalc.MOON_CYCLE/4),Math.PI/2,0.001,'상현 공전각');
near(EarthCalc.moonOrbitRad(EarthCalc.MOON_CYCLE/2),Math.PI,0.001,'보름 공전각');
// 계절: 하지 0, 동지 반대쪽
near(EarthCalc.seasonEarthRad(172),0,0.001,'하지 지구 위치');
near(Math.abs(EarthCalc.seasonEarthRad(355)),Math.PI,0.05,'동지 지구 위치');
console.log(`earth-lab 3d tests: total ${n} passed`);
