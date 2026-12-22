import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { PARTS, EXERCISES, KNOWLEDGE, SPORTS } = require('../data.js');
const L = require('../logic.js');
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};

// 데이터 무결성
ok(EXERCISES.length>=80,'at least 80 exercises: '+EXERCISES.length);
ok(new Set(EXERCISES.map(e=>e[0])).size===EXERCISES.length,'exercise names unique');
for(const part of PARTS){
  const inPart=EXERCISES.filter(e=>e[1]===part);
  ok(inPart.some(e=>e[2]==='기구'),part+' has equipment exercises');
  ok(inPart.some(e=>e[2]==='맨몸'),part+' has bodyweight exercises');
  ok(inPart.length>=8,part+' at least 8 exercises');
}
ok(EXERCISES.every(e=>e.length===8&&e.every(x=>String(x).length>0)),'every exercise fully described');
ok(EXERCISES.every(e=>['쉬움','보통','어려움'].includes(e[4])),'levels valid');
ok(EXERCISES.filter(e=>e[2]==='기구').every(e=>['바벨','덤벨','머신','케이블'].includes(e[3])),'equipment kinds covered');
for(const tool of ['바벨','덤벨','머신','케이블'])
  ok(EXERCISES.some(e=>e[3]===tool),'tool present '+tool);

// 지식·종목 커버리지
ok(KNOWLEDGE.some(k=>k.id==='big3'&&k.body.includes('500')),'3대500 knowledge');
ok(KNOWLEDGE.some(k=>k.id==='protein'),'protein knowledge');
ok(KNOWLEDGE.some(k=>k.id==='sex'),'sex difference knowledge');
for(const s of ['단거리','중거리','마라톤','점프','투척'])
  ok(SPORTS.some(x=>x.group==='육상'&&x.name.includes(s)),'track sport '+s);
for(const s of ['축구','농구','야구','배구','테니스','탁구','배드민턴','골프'])
  ok(SPORTS.some(x=>x.group==='구기'&&x.name===s),'ball sport '+s);
ok(SPORTS.every(s=>s.drills.length>=4&&s.note),'every sport has drills and note');

// 추천 로직
const r1=L.recommendToday({},[],'2026-12-22');
ok(!r1.rest&&r1.items.length===5,'today recommendation has 5 exercises');
ok(r1.warmup&&r1.cooldown,'warmup and cooldown');
ok(JSON.stringify(r1)===JSON.stringify(L.recommendToday({},[],'2026-12-22')),'deterministic');
const body=L.recommendToday({equip:'맨몸'},[],'2026-12-22');
ok(body.items.every(e=>e.equip==='맨몸'),'bodyweight profile gets bodyweight only');
const gym=L.recommendToday({equip:'기구'},[],'2026-12-22');
ok(gym.items.every(e=>e.equip==='기구'),'gym profile gets equipment only');
ok(L.recommendToday({goal:'체지방'},[],'2026-12-22').items[0].reps.includes('12'),'fat-loss reps');
// 어제 한 부위 회피
const yRecs=[{id:'a',date:'2026-12-21',name:'벤치프레스',part:'가슴',sets:3},
             {id:'b',date:'2026-12-21',name:'바벨 로우',part:'등',sets:3}];
for(let d=22;d<=28;d++){
  const r=L.recommendToday({},yRecs,'2026-12-'+d);
  if(d===22) ok(!r.items.some(e=>e.part==='가슴'||e.part==='등'),'avoids yesterday parts');
}
// 3일 연속이면 휴식
const three=[19,20,21].map(d=>({id:'x'+d,date:'2026-12-'+d,name:'스쿼트',part:'대퇴',sets:3}));
ok(L.recommendToday({},three,'2026-12-22').rest,'rest after 3 consecutive days');
ok(!L.recommendToday({},three.slice(1),'2026-12-22').rest,'no rest after 2 days');

// 기록 CRUD·통계
let recs=[];
recs=L.addRecord(recs,{date:'2026-12-20',name:'스쿼트',part:'대퇴',sets:4,weight:70});
recs=L.addRecord(recs,{date:'2026-12-21',name:'벤치프레스',part:'가슴',sets:3,weight:69.5});
ok(recs.length===2&&recs[0].id,'add records with ids');
recs=L.addRecord(recs,{date:'2026-12-20',name:'스쿼트',part:'대퇴',sets:5,weight:70});
ok(recs.length===2,'same day+name replaces, no duplicate');
const st=L.weeklyStats(recs,'2026-12-22');
ok(st.days===2&&st.count===2&&st.sets===8,'weekly stats');
ok(L.weightSeries(recs).length===2,'weight series');
recs=L.updateRecord(recs,recs[0].id,{sets:6});
ok(recs[0].sets===6,'update record');
recs=L.removeRecord(recs,recs[0].id);
ok(recs.length===1,'remove record');

// 계산
ok(L.bmi(70,175)===22.9,'bmi');
ok(JSON.stringify(L.proteinRange(70))===JSON.stringify([112,154]),'protein range 70kg');
ok(L.big3Level('남성',70,500).includes('선수급'),'male 70kg total 500 level');
ok(L.big3Level('여성',60,300).includes('선수급'),'female 60kg total 300 level');
ok(L.big3Level('남성',80,240).includes('초급'),'male beginner level');

// 검색/필터
ok(L.searchExercises('스쿼트','전체','모두','전체').length>=3,'search squat');
ok(L.searchExercises('','가슴','맨몸','전체').every(e=>e.part==='가슴'&&e.equip==='맨몸'),'filter chest bodyweight');
ok(L.searchExercises('','전체','모두','어려움').every(e=>e.level==='어려움'),'filter level');
ok(L.searchExercises('없는운동xyz','전체','모두','전체').length===0,'no results');

// 파일·버전·금지 요소
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../styles.css',import.meta.url),'utf8');
ok(html.includes('healthdiary20261222'),'asset version');
ok(!/gradient/.test(css),'no gradients');
ok(!/https?:\/\//.test(html+app),'no external resources');
ok(html.includes('의학 조언이 아닙니다'),'medical disclaimer');
console.log(n+' tests passed, exercises='+EXERCISES.length);
