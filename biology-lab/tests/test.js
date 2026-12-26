'use strict';
const assert=require('assert');
const {LABS}=require('../data.js');
const {photoRate,ecoSim,punnett,sampleOffspring,microbeRate,transpiration,curveValue,BIO3D_IDS}=require('../app.js');
const fs=require('fs');const path=require('path');const readFile=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
let n=0;const ok=(c,m)=>{assert(c,m);n++;};

/* 50개 실습 검증 */
ok(LABS.length===50,'실습 50개');
ok(new Set(LABS.map(l=>l.id)).size===50,'id 중복 없음');
const cats={};LABS.forEach(l=>cats[l.cat]=(cats[l.cat]||0)+1);
ok(Object.keys(cats).length>=6,'영역 6개 이상: '+JSON.stringify(cats));
for(const l of LABS){
  ok(l.title&&l.sub&&l.cat,l.id+' 제목/영역');
  ok(l.core&&l.now&&l.try&&l.care,l.id+' 설명 4종');
  ok(l.quiz&&l.quiz.opts.length===4&&l.quiz.a>=0&&l.quiz.a<4&&l.quiz.why,l.id+' 퀴즈');
  if(l.type==='curve'){ok(l.params.x&&l.params.y&&l.params.mode&&l.params.result,l.id+' curve params');}
  if(l.type==='steps')ok(l.params.items.length>=3,l.id+' steps');
  if(l.type==='parts')ok(l.params.items.length>=3,l.id+' parts');
  if(l.type==='match')ok(l.params.pairs.length>=4,l.id+' match');
  if(l.type==='sort'){ok(l.params.groups.length===2&&l.params.items.length>=5,l.id+' sort');
    l.params.items.forEach(it=>ok(it[1]===0||it[1]===1,l.id+' sort 답'));}
  if(l.type==='sample')ok(l.params.p>0&&l.params.p<1&&l.params.n>=50,l.id+' sample');
}
/* 광합성 */
ok(photoRate(0,60,25)===0,'빛 없으면 0');
ok(photoRate(80,80,25)>photoRate(20,80,25),'빛 세면 증가');
ok(photoRate(80,80,25)>photoRate(80,80,45),'너무 뜨거우면 감소');
ok(photoRate(80,5,25)<photoRate(80,80,25),'이산화탄소 부족하면 제한');
/* 개체 수 */
const eco=ecoSim(100,20,100);
ok(eco.length===101,'eco 길이');
ok(eco.every(d=>d[0]>=0&&d[1]>=0),'eco 음수 없음');
ok(Math.max(...eco.map(d=>d[1]))>20,'포식자 증가 구간 존재');
/* 유전 */
assert.deepStrictEqual(punnett('Aa','Aa'),{AA:0.25,Aa:0.5,aa:0.25});n++;
assert.deepStrictEqual(punnett('AA','aa'),{AA:0,Aa:1,aa:0});n++;
let seed=42;const rng=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
const counts=sampleOffspring('Aa','Aa',4000,rng);
ok(counts.AA+counts.Aa+counts.aa===4000,'표본 합');
ok(Math.abs(counts.aa/4000-0.25)<0.04,'열성 비율 이론값 근접: '+counts.aa/4000);
/* 미생물·증산·곡선 */
ok(microbeRate(30,90)>microbeRate(4,90),'따뜻하면 미생물 증가');
ok(microbeRate(30,90)>microbeRate(30,10),'축축하면 증가');
ok(transpiration(100,0)===100&&transpiration(0,0)===0,'증산 경계');
ok(curveValue('optimum',37,0,60,50,0,100,37)>curveValue('optimum',60,0,60,50,0,100,37),'효소 최적 온도');
ok(curveValue('inverse',90,0,100,50,0,100)>0&&curveValue('inverse',90,0,100,50,0,100)<curveValue('inverse',10,0,100,50,0,100),'역관계');
ok(curveValue('saturate',100,0,100,50,0,100)>curveValue('saturate',10,0,100,50,0,100),'포화 증가');

/* Three.js 3D 적용 검증 */
assert.deepStrictEqual(BIO3D_IDS,['cell','division','plant','flower','blood','bone','eye','dna']);n++;
for(const id of BIO3D_IDS)ok(LABS.some(l=>l.id===id),'3D 실습 존재: '+id);
const indexHtml=readFile('index.html'),appJs=readFile('app.js'),sceneJs=readFile('scene3d.js'),stylesCss=readFile('styles.css');
ok(indexHtml.includes('three@0.160.0/build/three.module.js'),'Three.js 버전 고정');
ok(indexHtml.includes('biology2-20261226'),'자산 버전 갱신');
ok(appJs.includes("import('./scene3d.js?v=biology2-20261226')"),'3D 장면 지연 로딩');
ok(appJs.includes('catch(()=>{if(token===labToken)fallback();})'),'CDN 실패 시 2D 폴백');
ok(appJs.includes('catch(e){fallback();}'),'WebGL 실패 시 2D 폴백');
ok(sceneJs.includes("throw new Error('WebGL unavailable')"),'WebGL 지원 검사');
for(const builder of ['buildCell','buildDivision','buildPlant','buildFlower','buildBlood','buildBone','buildEye','buildDna'])
  ok(sceneJs.includes('function '+builder),'3D 빌더: '+builder);
ok(sceneJs.includes('Raycaster'),'3D 부분 클릭 판정');
ok(sceneJs.includes('pointermove'),'3D 드래그 회전');
ok(stylesCss.includes('.bio3d-wrap'),'3D 화면 스타일');

console.log(`통과 ${n}개 · 실습 50개 · 영역 ${JSON.stringify(cats)}`);
