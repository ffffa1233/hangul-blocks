'use strict';
const assert=require('assert');
const fs=require('fs'),path=require('path');
const app=require('../app.js');
const {DATA,computeLab,defaultValues,solubilityAt,indicatorColor,isBalanced,BALANCE_KEYS,molarMass}=app;
let n=0;const ok=(c,m)=>{assert(c,m);n++;};
const near=(a,b,eps=0.15)=>Math.abs(a-b)<=eps;

/* 50개 실습 검증 */
ok(DATA.labs.length===50,'실습 50개');
ok(DATA.categories.length===8,'영역 8개');
const ids=new Set(DATA.labs.map(l=>l.id));
ok(ids.size===50,'id 중복 없음');
DATA.labs.forEach((lab,i)=>{
  ok(lab.no===i+1,lab.id+' 번호 순서');
  ok(DATA.categories.includes(lab.cat),lab.id+' 영역');
  ok(lab.title&&lab.sub&&lab.core&&lab.try,lab.id+' 설명 필드');
  ok(Array.isArray(lab.vars)&&lab.vars.length>=1,lab.id+' 조작 변수 있음');
  const keys=lab.vars.map(v=>v[0]);ok(new Set(keys).size===keys.length,lab.id+' 변수 이름 중복 없음');
  for(const v of lab.vars){
    if(v[2]==='seg'){ok(v[3].length>=2,lab.id+' 선택지 2개 이상');}
    else{ok(v[2]<v[3]&&v[6]>=v[2]&&v[6]<=v[3],lab.id+' 변수 범위/기본값');}
  }
  ok(lab.quiz&&lab.quiz.opts.length===3&&lab.quiz.answer>=0&&lab.quiz.answer<3,lab.id+' 퀴즈');
  const r=computeLab(lab.id,defaultValues(lab));
  ok(r.big&&r.note&&r.viz&&r.viz.type,lab.id+' 계산 결과와 그림');
  ok(!/NaN|undefined/.test(r.big+JSON.stringify(r.rows)),lab.id+' 결과에 NaN 없음');
  // 변수를 끝값으로 바꿔도 계산이 깨지지 않는지
  for(const v of lab.vars){
    const vals=defaultValues(lab);
    if(v[2]==='seg'){for(const opt of v[3]){vals[v[0]]=opt;
      const rr=computeLab(lab.id,vals);ok(rr.big&&!/NaN/.test(rr.big),lab.id+' 선택지 '+opt);}}
    else{for(const end of[v[2],v[3]]){vals[v[0]]=end;
      const rr=computeLab(lab.id,vals);ok(rr.big&&!/NaN/.test(rr.big),lab.id+' 끝값 '+end);}}
  }
});
for(const cat of DATA.categories)
  ok(DATA.labs.filter(l=>l.cat===cat).length>=3,cat+' 영역에 실습 3개 이상');

/* 계산 정확성 */
ok(computeLab('concentration',{solute:20,water:180}).big.includes('10%'),'농도 10%');
ok(computeLab('dilution',{conc:20,vol:100,add:100}).big.includes('10%'),'희석 절반');
ok(near(solubilityAt('소금',20),36,0.5),'소금 용해도 36');
ok(solubilityAt('설탕',60)>solubilityAt('설탕',20),'설탕 용해도 증가');
const dis=computeLab('dissolve',{kind:'소금',solute:40,water:100,temp:20});
ok(dis.big.includes('4g'),'소금 40g 중 4g 남음: '+dis.big);
ok(computeLab('boyle',{press:2,vol0:4}).big.includes('2L'),'보일 법칙');
ok(computeLab('charles',{temp:273-273,vol0:3}).big.includes('3L'),'샤를 0℃');
ok(computeLab('density',{mass:60,vol:100}).big.includes('뜹니다'),'밀도 0.6 뜸');
ok(computeLab('density',{mass:200,vol:100}).big.includes('가라앉습니다'),'밀도 2 가라앉음');
ok(computeLab('acid',{ph:3}).big.includes('산성'),'pH3 산성');
ok(computeLab('acid',{ph:11}).big.includes('염기성'),'pH11 염기성');
ok(indicatorColor(1)!==indicatorColor(14),'지시약 색 차이');
ok(computeLab('neutralization',{acid:50,base:50}).big.includes('7'),'중화 pH7');
ok(computeLab('titration',{baseConc:0.5,baseVol:20,acidVol:25}).big.includes('0.4'),'적정 농도 0.4');
const gas=computeLab('gas',{soda:84,vinegar:10000});
ok(gas.big.includes('24'),'베이킹소다 84g=1mol→CO2 24L: '+gas.big);
ok(computeLab('atom',{p:6,n:6,e:6}).big.includes('탄소'),'양성자 6=탄소');
ok(computeLab('atom',{p:11,n:12,e:10}).rows.some(r=>String(r[1]).includes('+1')),'나트륨 이온 +1');
ok(computeLab('molecule',{h:2,o:1,c:0,n:0}).big.includes('물'),'물 분자 조립');
ok(molarMass({H:2,O:1})===18,'물 분자량 18');
ok(molarMass({C:6,H:12,O:6})===180,'포도당 분자량 180');
ok(computeLab('molarmass',{mol:'물 H₂O',amount:2}).big.includes('36g'),'물 2mol=36g');
ok(computeLab('composition',{mol:'물 H₂O',mass:90}).rows.some(r=>String(r[1]).includes('80g')),'물 90g 속 산소 80g');
DATA.balanceQuiz.forEach((q,i)=>{
  ok(isBalanced(BALANCE_KEYS[i],q.answer,q.split),'반응식 정답 균형 '+q.eq);
  ok(!isBalanced(BALANCE_KEYS[i],q.species.map(()=>1),q.split)||q.answer.every(a=>a===1),'반응식 1,1,1은 오답 '+q.eq);
});
ok(computeLab('electrolysis',{current:2,time:10}).big.includes('수소'),'전기분해');
const el=computeLab('electrolysis',{current:1,time:16.08});
ok(el.rows.some(r=>String(r[1]).includes('2 : 1')),'수소:산소 2:1');
ok(computeLab('battery',{cells:3,how:'직렬',each:1.5}).big.includes('4.5V'),'직렬 4.5V');
ok(computeLab('battery',{cells:3,how:'병렬',each:1.5}).big.includes('1.5V'),'병렬 1.5V');
ok(computeLab('heat',{mass:200,dt:20,kind:'발열(핫팩)'}).big.includes('16.8kJ'),'열량 16.8kJ');
ok(computeLab('galvanic',{a:'아연',b:'구리',cells:1}).big.includes('1.1V'),'아연-구리 전지 1.1V');
ok(computeLab('galvanic',{a:'구리',b:'구리',cells:3}).big.includes('0V'),'같은 금속 전압 0');
ok(parseFloat(computeLab('rust',{cond:'산소만(건조)',days:30}).big.match(/[\d.]+/)[0])<5,'건조하면 거의 안 녹슴');
ok(computeLab('reactivity',{metal:'철',solution:'황산구리'}).big.includes('석출'),'철+황산구리 치환');
ok(computeLab('reactivity',{metal:'구리',solution:'황산아연'}).big.includes('일어나지 않습니다'),'구리는 아연 치환 못함');
ok(DATA.elements.length>=30,'주기율표 원소 30개 이상');
ok(DATA.elements.every(e=>e[2]>=1&&e[3]>0),'원소 번호·질량');

/* 파일·화면 검사 */
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
const js=fs.readFileSync(path.join(root,'app.js'),'utf8');
ok(html.includes('chem2-20261226'),'자산 버전');
const scene3d=fs.readFileSync(path.join(root,'scene3d.js'),'utf8');
ok(html.includes('three@0.160.0'),'Three.js 버전 고정');
ok(html.includes('scene3d.js?v=chem2-20261226'),'3D 모듈 로드');
ok(html.includes('id="scene3d"'),'3D 컨테이너');
const labs3d=['state','diffusion','boyle','charles','ratetemp','dissolve','atom','shell','ion','molecule'];
labs3d.forEach(id=>{
  ok(ids.has(id),'3D 실습 존재 '+id);
  ok(scene3d.includes("'"+id+"'"),'3D 빌더 매핑 '+id);
});
ok(scene3d.includes('WebGLRenderer'),'Three.js 렌더러');
ok(scene3d.includes('failed=true'),'WebGL 실패 폴백');
ok(js.includes('try3D')&&js.includes('startViz'),'3D 실패 시 2D 폴백 유지');
ok(scene3d.includes('dissolvedFrac')&&scene3d.includes('piston'),'슬라이더 값으로 장면 변화');
ok(html.includes('labSearch')&&html.includes('catChips'),'검색과 영역 분류');
ok(!/linear-gradient|radial-gradient/.test(css),'그라데이션 없음');
ok(!js.includes('Oscillator'),'신스 없음');
ok(css.includes('data-theme="dark"'),'다크모드');
ok(html.includes('조심할 점')||js.includes('SAFETY'),'안전 주의');

console.log(`chemistry-lab tests passed: ${n}`);
