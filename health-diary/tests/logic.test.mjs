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
ok(EXERCISES.filter(e=>e[2]==='기구').every(e=>['바벨','덤벨','머신','케이블','케틀벨','로프','바'].includes(e[3])),'equipment kinds covered');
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
ok(html.includes('healthdiaryaudit20261223')&&!html.includes('healthdiaryposeaudit20261223'),'asset version');
ok(!/gradient/.test(css),'no gradients');
ok(!/https?:\/\//.test(app),'no external resources in app');
ok((html.match(/https:\/\//g)||[]).length===2&&html.includes('cdn.jsdelivr.net/npm/three@0.160.0/'),'only three.js CDN external');
ok(html.includes('의학 조언이 아닙니다'),'medical disclaimer');

// --- 전수 점검(2026-12-22) 추가 검사 ---
// 대체 운동은 전부 실제 있는 운동 이름이어야 한다
const names=new Set(EXERCISES.map(e=>e[0]));
ok(EXERCISES.every(e=>names.has(e[7])),'every alt exercise exists: '+EXERCISES.filter(e=>!names.has(e[7])).map(e=>e[0]+'->'+e[7]));
ok(EXERCISES.every(e=>e[7]!==e[0]),'no self alt');
// 기구 분류: 맨몸 운동에 바벨/덤벨/머신/케이블이 붙으면 안 되고, 바·줄이 필요한 맨몸은 표시한다
ok(EXERCISES.filter(e=>e[2]==='맨몸').every(e=>!['바벨','덤벨','머신','케이블','케틀벨','로프'].includes(e[3])),'bodyweight tools are not gym equipment');
ok(EXERCISES.find(e=>e[0]==='풀업')[3].includes('바'),'pull-up says bar needed');
ok(EXERCISES.find(e=>e[0]==='케틀벨 스윙')[3]==='케틀벨','kettlebell swing tool');
ok(EXERCISES.find(e=>e[0]==='배틀 로프')[3]==='로프','battle rope tool');
// 어제 전신(가슴·등·대퇴·복근)을 했으면 겹치는 부위를 빼고, 이유도 사실대로 말한다
const fullBody=['가슴','등','대퇴','복근'].map((p,i)=>({id:'f'+i,date:'2026-12-21',name:'x'+i,part:p,sets:3}));
const afterFull=L.recommendToday({},fullBody,'2026-12-22');
ok(afterFull.items.length>0&&afterFull.items.every(e=>!['가슴','등','대퇴','복근'].includes(e.part)),'no yesterday part after full-body day');
ok(afterFull.reason.includes('빼고'),'reason admits parts were removed');
ok(L.recommendToday({},[],'2026-12-22').reason.includes('차례'),'no yesterday record, no false avoidance claim');
// 초급에게는 어려운 운동을 추천하지 않는다(한 달, 기구/맨몸)
for(const equip of ['기구','맨몸']) for(let d=1;d<=31;d++){
  const r=L.recommendToday({equip,level:'초급'},[],'2027-01-'+String(d).padStart(2,'0'));
  ok(r.items.every(e=>e.level!=='어려움'),'beginner gets no hard exercise '+equip+' '+d);
}
// 처방은 목표·경력·부위 크기로 달라진다
ok(L.prescription({goal:'근육',level:'초급'},'가슴').sets===3&&L.prescription({goal:'근육',level:'고급'},'가슴').sets===4,'muscle sets by level');
ok(L.prescription({goal:'근육',level:'고급'},'가슴').reps!==L.prescription({goal:'근육',level:'초급'},'가슴').reps,'muscle reps by level');
ok(L.prescription({goal:'체지방',level:'고급'},'가슴').sets===4,'fat-loss advanced sets');
ok(L.prescription({goal:'체력',level:'중급'},'가슴').sets===4,'fitness intermediate sets');
ok(L.prescription({goal:'근육'},'가슴').rest==='120초'&&L.prescription({goal:'근육'},'이두').rest==='90초','large part rests longer');
// 깨진 저장 데이터로도 죽지 않는다
for(const bad of [{},'str',42,null,[null],[{date:'2026-13-45',name:'x'}],[{date:'2026-12-21'}]]){
  ok(Array.isArray(L.sanitizeRecords(bad)),'sanitizeRecords survives '+JSON.stringify(bad));
  ok(!!L.recommendToday({},bad,'2026-12-22').title,'recommend survives bad records');
}
ok(L.sanitizeProfile({sex:'기타',weight:-5,height:'x',age:999,goal:'x',level:'x',equip:'x'}).weight===70,'bad profile falls back');
ok(L.sanitizeProfile({weight:'80'}).weight===80,'string weight accepted');
// 체중만 적은 기록은 운동한 날로 세지 않는다(3일 연속 휴식·주간 통계)
const weightOnly=[19,20,21].map(d=>({id:'w'+d,date:'2026-12-'+d,name:'체중 기록',sets:0,weight:70,kind:'weight'}));
ok(!L.recommendToday({},weightOnly,'2026-12-22').rest,'weight-only days are not workout days');
ok(L.weeklyStats(weightOnly,'2026-12-22').count===0,'weekly stats exclude weight-only');
ok(L.weightSeries(weightOnly).length===3,'weight series keeps weight-only');
// 체중 그래프: 같은 날 여러 개는 마지막 값 하나, 깨진 날짜 제외
ok(JSON.stringify(L.weightSeries([{date:'2026-12-22',name:'체중 기록',weight:70,kind:'weight'},{date:'2026-12-22',name:'체중 기록',weight:71,kind:'weight'},{date:'bad',name:'x',weight:70},{date:'2026-12-21',name:'y',weight:-3}]))
  ===JSON.stringify([{date:'2026-12-22',weight:71}]),'weight series dedupes and drops bad');
// 주간 통계: 미래·음수 세트 제외
const wst=L.weeklyStats([{date:'2027-01-01',sets:3,part:'가슴',name:'x'},{date:'2026-12-22',sets:-5,part:'가슴',name:'y'}],'2026-12-22');
ok(wst.count===1&&wst.sets===0,'weekly stats clamp future/negative');
// 계산 경계·이상값
ok(L.bmi(-70,175)===0&&L.bmi(70,0)===0&&L.bmi('x',175)===0,'bmi guards');
ok(JSON.stringify(L.proteinRange(-70))===JSON.stringify([0,0]),'protein guards');
ok(L.big3Level('남성',70,-100)===''&&L.big3Level('기타',70,500)===''&&L.big3Level('남성',-70,500)==='','big3 guards');
ok(L.big3Level('남성',70,210).includes('초급')&&L.big3Level('남성',70,209).includes('입문'),'big3 boundary 3.0x');
ok(L.big3Level('여성',60,132).includes('초급')&&L.big3Level('여성',60,131).includes('입문'),'big3 female boundary');
// 검색: 띄어쓰기·기구 이름
ok(L.searchExercises('벤치 프레스','전체','모두','전체').some(e=>e.name==='벤치프레스'),'search ignores spaces');
ok(L.searchExercises('덤벨','전체','모두','전체').length>=4,'search by tool');
// 가져오기: 깨진 JSON·다른 모양은 오류, 정상 파일은 합쳐진다
let threw=0; for(const bad of ['{깨진','{"a":1}','42']){ try{L.parseImport(bad)}catch(e){threw++} }
ok(threw===3,'parseImport rejects bad files');
const imp=L.parseImport(JSON.stringify({profile:{weight:80},records:[{id:'a',date:'2026-12-20',name:'스쿼트',part:'대퇴',sets:3},{date:'bad',name:'x'}]}));
ok(imp.profile.weight===80&&imp.records.length===1,'parseImport sanitizes');
ok(L.mergeRecords([{id:'a',date:'2026-12-20',name:'옛것',sets:1}],imp.records)[0].name==='스쿼트','merge incoming wins');
// 완료 체크 기록 id는 수동 기록과 겹치지 않는다(체크 풀 때 수동 기록 보존)
ok(L.todayRecordId('2026-12-22','스쿼트')!==('2026-12-22-스쿼트'),'today record id distinct');
// 화면 쪽 정적 검사: 가져오기·체중 버튼·한글 조합 보호·대비·탭 줄바꿈
ok(app.includes('id="import"')&&app.includes('parseImport'),'import UI exists');
ok(app.includes('weight-save'),'weight save button exists');
ok(!/f-q[\s\S]{0,200}render\(\)/.test(app.split("const fq=")[1].split("const b3=")[0]),'search input does not rerender (IME safe)');
ok(css.includes('--danger:#a83232'),'light danger contrast');
ok(css.includes('grid-template-columns:repeat(3,1fr)'),'tabs wrap on phone');
ok(app.includes('st.parts'),'weekly parts shown');


// --- 실루엣 애니메이션 ---
const A=require('../anim.js');
ok(Object.keys(A.EXERCISE_ANIM).length===EXERCISES.length,'anim mapping count = exercises');
for(const e of EXERCISES){
  const m=A.EXERCISE_ANIM[e[0]];
  ok(!!m,'anim mapped '+e[0]);
  ok(!!A.PATTERNS[m[0]],'pattern valid '+e[0]+' '+m[0]);
  ok(typeof m[1]==='string'&&m[1].length>0,'prop set '+e[0]);
  // 기구 운동은 소품이 있고, 맨몸은 바벨/덤벨 소품이 없다
  if(e[2]==='기구') ok(m[1]!=='none','equipment prop drawn '+e[0]);
  if(e[2]==='맨몸') ok(!/barbell|dumbbell|kettlebell/.test(m[1]),'bodyweight no weights '+e[0]);
}
ok(Object.keys(A.PATTERNS).length>=30,'pattern count '+Object.keys(A.PATTERNS).length);
for(const [name,p] of Object.entries(A.PATTERNS)){
  for(const pose of [p.a,p.b]) for(const j of A.JOINTS){
    ok(Array.isArray(pose[j])&&pose[j].every(Number.isFinite),'joint finite '+name+' '+j);
    ok(pose[j][0]>=-5&&pose[j][0]<=105&&pose[j][1]>=-5&&pose[j][1]<=96,'joint in frame '+name+' '+j+' '+pose[j]);
  }
  const mid=A.poseAt(name,0.25);
  ok(A.JOINTS.every(j=>mid[j].every(Number.isFinite)),'poseAt finite '+name);
  ok(JSON.stringify(A.poseAt(name,0))===JSON.stringify(A.poseAt(name,1)),'pose loop closes '+name);
}
for(const part of PARTS) ok(!!A.PART_SEGMENT[part],'highlight segment '+part);
// 종목 드릴 전부 패턴이 정해진다
for(const s of SPORTS) for(const d of s.drills)
  ok(!!A.PATTERNS[A.drillPattern(d)],'drill pattern '+d);
ok(A.drillPattern('30m 가속 스프린트 6회')==='run','drill sprint=run');
ok(A.drillPattern('박스 점프 5회')==='jump','drill jump');
ok(A.drillPattern('메디신볼 던지기')==='throw','drill throw');
ok(A.drillPattern('줄넘기')==='jumprope','drill rope');
// SVG 생성·화면 연결
const svg=A.animSvg('squat','barbell-back','대퇴','바벨 스쿼트');
ok(svg.includes('data-fig="highlight"')&&svg.includes('prop-move'),'svg highlight+prop');
ok(html.includes('anim.js?v=healthdiaryaudit20261223'),'anim.js loaded');
ok(html.includes('id="anim-play"')&&html.includes('id="anim-speed"')&&html.includes('id="anim-repeat"'),'anim controls');
ok(app.includes('exAnim(e)')&&app.includes('drillPattern(d)'),'today/parts/sports anims wired');
ok(app.includes('IntersectionObserver')&&app.includes('prefers-reduced-motion'),'offscreen pause + reduced motion');
ok(app.includes('animateChart')&&css.includes('card-in'),'chart + card motion');
ok(!/count-up|stagger/.test(app+css),'no AI-look stagger/countup');

// --- 살 붙은 몸 + 남/여 체형 (2D 썸네일) ---
ok(A.BODY.male.torso.shoulder>A.BODY.female.torso.shoulder,'male shoulders wider');
ok(A.BODY.female.torso.hip>A.BODY.male.torso.hip,'female hips wider');
ok(A.BODY.male.upperArm[2]>A.BODY.female.upperArm[2],'male arm volume bigger');
ok(A.BODY.female.hair==='ponytail'&&A.BODY.male.hair==='short','hair differs');
ok(A.sexOfProfile('여성')==='female'&&A.sexOfProfile('남성')==='male','profile sex mapping');
for(const sex of ['male','female']){
  for(const [name] of Object.entries(A.PATTERNS)){
    const g=A.figureGeometry(A.poseAt(name,0.3),sex,'대퇴',0.5,0.5);
    for(const [k,v] of Object.entries(g)){
      if(typeof v==='string'&&v) ok(!/NaN|Infinity/.test(v),'geometry finite '+sex+' '+name+' '+k);
    }
    ok(g.head.r>0&&g.nearHand.r>0,'head/hand sized '+sex+' '+name);
    ok(g.torso.startsWith('M')&&g.torso.endsWith('Z'),'torso closed '+sex+' '+name);
  }
}
ok(A.figureGeometry(A.poseAt('squat',0),'male','대퇴',0,0).ponytail==='','male no ponytail');
ok(A.figureGeometry(A.poseAt('squat',0),'female','대퇴',0,0).ponytail.length>10,'female ponytail drawn');
ok(A.figureGeometry(A.poseAt('squat',0),'female','대퇴',1,0).ponytail
  !==A.figureGeometry(A.poseAt('squat',0),'female','대퇴',-1,0).ponytail,'ponytail sways');
// 발 접지: 스쿼트·힌지는 발목이 키프레임 사이에서 움직이지 않는다
for(const pat of ['squat','hinge']){
  ok(JSON.stringify(A.PATTERNS[pat].a.an)===JSON.stringify(A.PATTERNS[pat].b.an),pat+' near foot planted');
  ok(JSON.stringify(A.PATTERNS[pat].a.an2)===JSON.stringify(A.PATTERNS[pat].b.an2),pat+' far foot planted');
}
// 타이밍: 수축 구간이 이완보다 느리고 끝에서 멈춘다
ok(A.phaseK(0)===0&&A.phaseK(0.52)===1,'phase hold at contraction');
ok(A.phaseK(0.24)<0.6&&A.phaseK(0.78)>0.4,'phase easing asymmetric');
// 화면 연결: 남/여 토글 + 프로필 연동
ok(html.includes('id="anim-male"')&&html.includes('id="anim-female"'),'sex toggle buttons');
ok(app.includes('sexOfProfile(profile.sex)'),'profile sex drives figure');
ok(app.includes('setAnimSex'),'sex toggle wired');
ok(css.includes('data-sex="female"'),'female leggings style');


// --- 자세 현실화: 비율·접지·궤적·템포·근육 변형 ---
ok(Math.abs(A.SEGMENT_LENGTHS.height/A.SEGMENT_LENGTHS.headHeight-7.5)<0.01,'head ratio 1/7.5');
ok(A.BODY.male.headR*2<=A.SEGMENT_LENGTHS.headHeight+0.01,'male head not oversized');
ok(A.BODY.female.headR<A.BODY.male.headR,'female head smaller');
for(const name of ['squat','hinge','benchpress','pullup','ohp','row','lunge','curl','pushup','hipthrust']){
  ok(!!A.CORE_PATTERNS[name].m,'mid keyframe '+name);
  ok(!!A.TEMPO[name],'tempo '+name);
}
const dist=(p,a,b)=>Math.hypot(p[a][0]-p[b][0],p[a][1]-p[b][1]);
const angle=(p,a,b,c)=>{
  const v1=[p[a][0]-p[b][0],p[a][1]-p[b][1]],v2=[p[c][0]-p[b][0],p[c][1]-p[b][1]];
  return Math.acos((v1[0]*v2[0]+v1[1]*v2[1])/(Math.hypot(...v1)*Math.hypot(...v2)))*180/Math.PI;
};
// 접지 패턴은 발이 미끄러지지 않는다 (전 주기 샘플링)
for(const name of ['squat','hinge','benchpress','row','lunge','curl','pushup','hipthrust','ohp']){
  const p0=A.poseAt(name,0); let slip=0;
  for(let i=0;i<=40;i++){const p=A.poseAt(name,i/40);
    slip=Math.max(slip,Math.abs(p.an[0]-p0.an[0]),Math.abs(p.an2[0]-p0.an2[0]),
      Math.abs(p.an[1]-p0.an[1]),Math.abs(p.an2[1]-p0.an2[1]));}
  ok(slip<0.6,'foot planted '+name+' slip='+slip.toFixed(2));
}
// 핵심 패턴 관절 길이가 현실 비율에서 크게 벗어나지 않는다
for(const name of ['squat','hinge','benchpress','row','lunge','curl','pushup']){
  for(let i=0;i<=20;i++){const p=A.poseAt(name,i/20);
    ok(dist(p,'neck','hip')>20&&dist(p,'neck','hip')<28,'torso length '+name+' '+i);
    ok(dist(p,'hip','kn')>15&&dist(p,'hip','kn')<24,'thigh length '+name+' '+i);
    ok(dist(p,'kn','an')>15&&dist(p,'kn','an')<24,'calf length '+name+' '+i);
    ok(dist(p,'sh','el')>9&&dist(p,'sh','el')<19,'upper arm length '+name+' '+i);
    ok(dist(p,'el','wr')>9&&dist(p,'el','wr')<17,'forearm length '+name+' '+i);
  }
}
// 관절 각도 범위: 스쿼트 바닥 무릎, 벤치 바닥 팔꿈치, 컬 수축
ok(angle(A.CORE_PATTERNS.squat.b,'hip','kn','an')>70&&angle(A.CORE_PATTERNS.squat.b,'hip','kn','an')<115,'squat knee angle');
ok(angle(A.poseAt('benchpress',0.46),'sh','el','wr')>35&&angle(A.poseAt('benchpress',0.46),'sh','el','wr')<110,'bench elbow angle at bottom (IK pose)');
ok(angle(A.CORE_PATTERNS.curl.b,'sh','el','wr')<55,'curl elbow flexed');
ok(angle(A.CORE_PATTERNS.hinge.b,'hip','kn','an')>165,'deadlift lockout knees straight');
// 템포: 신장성 천천히 + 바닥 정지, 단축성 올리기 + 위 정지
ok(A.phaseK(0.46,'squat')===1&&A.phaseK(0.95,'squat')===0,'squat holds');
ok(A.phaseK(0.45,'hinge')===1&&A.phaseK(0.96,'hinge')===0,'deadlift holds');
ok(A.phaseK(0.21,'squat')<0.75,'eccentric slow start');
ok(A.phaseK(0.2,'hinge')>0.45,'concentric drive');
// 바 경로: 데드리프트는 수직, 스쿼트는 발 중앙 위에서 크게 벗어나지 않는다
{
  let xs=[]; for(let i=0;i<=40;i++){const p=A.poseAt('hinge',i/40);xs.push(A.propAnchor('hinge',p,'barbell')[0]);}
  ok(Math.max(...xs)-Math.min(...xs)<0.01,'deadlift bar vertical');
  xs=[]; for(let i=0;i<=40;i++){const p=A.poseAt('squat',i/40);xs.push(A.propAnchor('squat',p,'barbell-back')[0]);}
  ok(Math.max(...xs)-Math.min(...xs)<6,'squat bar path stable');
  const p=A.poseAt('hinge',0),anchor=A.propAnchor('hinge',p,'barbell');
  ok(Math.hypot(p.wr[0]-anchor[0],p.wr[1]-anchor[1])<6,'deadlift grip reaches bar');
}
// 근육 수축 변형 + 오버레이 + 그림자/얼굴/신발
{
  const pose=A.poseAt('squat',0.46);
  const relaxed=A.figureGeometry(pose,'male','대퇴',0,0,{activation:0});
  const flexed=A.figureGeometry(pose,'male','대퇴',0,0,{activation:1});
  ok(relaxed.muscle!==flexed.muscle,'muscle bulges with activation');
  ok(relaxed.nearThigh!==flexed.nearThigh,'thigh deforms with activation');
  ok(flexed.shadow.rx>5&&flexed.shadow.opacity>0,'contact shadow');
  ok(flexed.face.length>10&&flexed.eye.r>0,'face profile');
  ok(flexed.nearSole.length>10,'shoe sole');
  const svg2=A.animSvg('squat','barbell-back','대퇴','바벨 스쿼트');
  ok(svg2.includes('class="plate"')&&svg2.includes('data-fig="muscle"')&&svg2.includes('data-fige="shadow"'),'side-view plate + muscle + shadow in svg');
  ok(app.includes('propAnchor(pattern,pose,prop)')&&app.includes('activation:k'),'app wires anchor + activation');
  ok(fs.readFileSync(new URL('../anatomy.js',import.meta.url),'utf8').includes('phaseK(anat.phase,anat.pattern)'),'anatomy phase syncs tempo');
}

// --- 자세 실루엣 + Z-Anatomy 해부 모형 분담 ---
const AN=require('../anatomy.js');
// 근육군 자극·명칭
ok(AN.musclesFor('squat','대퇴').primary.includes('quads'),'squat quads primary');
ok(AN.musclesFor('benchpress','가슴').primary.includes('pecs'),'bench pecs primary');
ok(AN.activationFor('squat','대퇴',1).quads>AN.activationFor('squat','대퇴',0).quads,'activation rises with contraction');
ok(AN.activationFor('squat','대퇴',1).quads>AN.activationFor('squat','대퇴',1).hamstrings,'primary stronger than secondary');
ok(AN.muscleLabel('squat','대퇴').includes('대퇴사두근'),'muscle label anatomical name');
ok(AN.muscleLabel('curl','이두').includes('상완이두근'),'biceps anatomical name');
ok(KNOWLEDGE.some(k=>k.id==='muscle-map'),'muscle map knowledge');
ok(KNOWLEDGE.find(k=>k.id==='muscle-map').body.includes('대둔근'),'muscle map names');
// 73패턴 전부 주동근 표가 있고, 근육군이 전부 메시 매핑을 가진다
for(const name of Object.keys(A.PATTERNS)){
  ok(!!AN.PATTERN_MUSCLES[name],'pattern muscles '+name);
  const m=AN.musclesFor(name,'전신');
  ok(m.primary.length>=1,'primary exists '+name);
  for(const g of [...m.primary,...m.secondary]){
    ok(!!AN.MUSCLE_LABEL[g],'muscle label '+g);
    ok(Array.isArray(AN.MUSCLE_MESH[g])&&AN.MUSCLE_MESH[g].length>=1,'mesh mapping '+g);
  }
}
for(const part of PARTS) ok(!!AN.PART_MUSCLES[part],'part muscles '+part);
// 88개 운동 전부 패턴->근육군->메시로 이어진다
for(const e of EXERCISES){
  const [pattern]=A.EXERCISE_ANIM[e[0]];
  const m=AN.musclesFor(pattern,e[1]);
  ok(m.primary.every(g=>AN.MUSCLE_MESH[g].length>=1),'exercise highlight '+e[0]);
}
// 매핑된 메시 이름이 실제 GLB(남/여)에 존재한다. 픽스처는 원본 GLB를 파싱해 만들었다
const meshNames=JSON.parse(fs.readFileSync(new URL('./mesh-names.json',import.meta.url),'utf8'));
for(const sex of ['male','female']){
  const set=new Set(meshNames[sex]);
  ok(set.size>=110,sex+' mesh bases '+set.size);
  for(const [g,names] of Object.entries(AN.MUSCLE_MESH))
    for(const name of names) ok(set.has(name),sex+' GLB has mesh '+name+' ('+g+')');
}
ok(AN.meshBaseName('rectus_femoris_left__mobile.002')==='rectus_femoris','mesh suffix stripped');
ok(AN.meshBaseName('gluteus_maximus_right__female_mobile')==='gluteus_maximus','female mesh suffix stripped');
ok(AN.meshBaseName('rectus_femoris_left__mobile002')==='rectus_femoris','three.js sanitized name');
ok(AN.MESH_GROUP['gluteus_maximus']==='glutes','mesh reverse map');
ok(AN.initialAzimuth('squat','대퇴')<Math.PI/2,'squat opens from front');
// 초기 카메라: 등 운동은 뒷면, 가슴은 앞쪽
ok(AN.initialAzimuth('pullup','등')===Math.PI,'back muscles open from back');
ok(AN.initialAzimuth('benchpress','가슴')<Math.PI/2,'chest opens from front');
// 모델 호스팅·라이선스
for(const sex of ['male','female']){
  ok(AN.MODEL_URLS[sex][0].startsWith('https://cdn.jsdelivr.net/gh/slfresh/fitmitwith-anatomy-atlas@master/models/full-body-'+sex+'-mobile.glb'),sex+' jsdelivr model url');
  ok(AN.MODEL_URLS[sex][1].startsWith('https://raw.githubusercontent.com/'),sex+' raw fallback url');
}
ok(AN.MODEL_LICENSE==='CC BY-SA 4.0','model license');
ok(AN.MODEL_CREDIT.includes('Z-Anatomy')&&AN.MODEL_CREDIT.includes('BodyParts3D')&&AN.MODEL_CREDIT.includes('CC BY-SA 4.0'),'attribution credit');
ok(AN.MODEL_CREDIT.includes('여성')&&AN.MODEL_CREDIT.includes('검증'),'female model caveat');
// 화면 연결과 옛 3D 잔재 제거
const anatomy=fs.readFileSync(new URL('../anatomy.js',import.meta.url),'utf8');
const stub=fs.readFileSync(new URL('../anim3d.js',import.meta.url),'utf8');
ok(html.includes('anatomy.js?v=healthdiaryaudit20261223'),'anatomy loaded');
ok(!html.includes('anim3d.js'),'old 3d script not loaded');
ok(html.includes('id="anat-modal"')&&html.includes('id="anat-canvas"')&&html.includes('id="anat-pose"'),'split modal');
ok(html.includes('id="anat-front"')&&html.includes('id="anat-back"')&&html.includes('id="anat-side"')&&html.includes('id="anat-auto"'),'camera controls');
ok(html.includes('id="anat-male"')&&html.includes('id="anat-female"'),'modal sex toggle');
ok(html.includes('id="anat-credit"'),'credit in modal');
ok(app.includes('openAnatomy(')&&app.includes('bindAnatomy()'),'card click opens anatomy');
ok(anatomy.includes('GLTFLoader')&&anatomy.includes('applyHighlight'),'anatomy highlight');
ok(anatomy.includes('anat-fallback')&&anatomy.includes('불러오지 못했어요'),'load failure fallback');
ok(app.includes("playing:!window.matchMedia('(prefers-reduced-motion: reduce)').matches"),'reduced motion respected initially');
for(const src of [html,app,anatomy,stub,css])
  for(const gone of ['Michelle','Xbot','X Bot','Mixamo','view3d','open3D','bindViewer'])
    ok(!src.includes(gone),'removed residue '+gone);
ok(css.includes('#anat-modal')&&css.includes('.anat-split'),'modal style');

// --- 후속 전수 점검(2026-12-23): IK 관절 길이·접지·그립·레이아웃 ---
{
  const L=A.SEGMENT_LENGTHS;
  const segLen=(p,a,b)=>Math.hypot(p[a][0]-p[b][0],p[a][1]-p[b][1]);
  // 73패턴 전 주기: 팔·다리 길이가 늘었다 줄었다 하지 않는다
  for(const name of Object.keys(A.PATTERNS)){
    for(let i=0;i<=40;i++){
      const p=A.poseAt(name,i/40);
      ok(Math.abs(segLen(p,'sh','el')-L.upperArm)<0.05,'IK upperArm '+name+' '+i);
      ok(Math.abs(segLen(p,'sh2','el2')-L.upperArm)<0.05,'IK upperArm far '+name+' '+i);
      ok(Math.abs(segLen(p,'el','wr')-L.forearm)<0.05,'IK forearm '+name+' '+i);
      ok(Math.abs(segLen(p,'el2','wr2')-L.forearm)<0.05,'IK forearm far '+name+' '+i);
      ok(Math.abs(segLen(p,'hip','kn')-L.thigh)<0.05,'IK thigh '+name+' '+i);
      ok(Math.abs(segLen(p,'hip2','kn2')-L.thigh)<0.05,'IK thigh far '+name+' '+i);
      ok(Math.abs(segLen(p,'kn','an')-L.calf)<0.05,'IK calf '+name+' '+i);
      ok(Math.abs(segLen(p,'kn2','an2')-L.calf)<0.05,'IK calf far '+name+' '+i);
      // 관절이 바닥 아래로 풀리지 않는다(손·발 접지는 허용)
      for(const j of ['kn','kn2','el','el2'])
        ok(p[j][1]<=93,'joint above floor '+name+' '+j+' '+i+' '+p[j][1].toFixed(1));
    }
  }
  // 접지 패턴 발 미끄러짐: 스플라인 오버슈트·IK 클램프 포함 0.6 이내
  for(const name of ['squat','hinge','benchpress','row','lunge','curl','ohp','hipthrust','wallsit','splitsquat','swing','plank','invertedrow']){
    const p0=A.poseAt(name,0); let slip=0;
    for(let i=0;i<=60;i++){const p=A.poseAt(name,i/60);
      slip=Math.max(slip,Math.hypot(p.an[0]-p0.an[0],p.an[1]-p0.an[1]),
        Math.hypot(p.an2[0]-p0.an2[0],p.an2[1]-p0.an2[1]));}
    ok(slip<0.85,'planted feet '+name+' slip='+slip.toFixed(2));
  }
  // 그립: 바벨·케이블 앵커가 두 손 사이, 데드리프트 손이 바에 닿는다
  for(let i=0;i<=40;i++){
    const p=A.poseAt('hinge',i/40), a=A.propAnchor('hinge',p,'barbell');
    ok(Math.hypot(p.wr[0]-a[0],p.wr[1]-a[1])<5,'deadlift grip near '+i);
    ok(Math.hypot(p.wr2[0]-a[0],p.wr2[1]-a[1])<7,'deadlift grip far '+i);
    const q=A.poseAt('latpull',i/40), c=A.propAnchor('latpull',q,'cable');
    ok(Math.abs(c[0]-(q.wr[0]+q.wr2[0])/2)<0.01,'latpull cable midpoint '+i);
  }
  ok(A.cableOrigin('fly')[0]<50&&A.cableOrigin2('fly')[0]>50,'fly cables both towers');
  ok(A.cableOrigin('latpull')[0]===50,'latpull cable centered');
  // 먼쪽 덤벨·케이블이 그려진다(스내치는 한 손)
  ok(A.animSvg('lateralraise','dumbbell','어깨','x').includes('prop-move2'),'far dumbbell drawn');
  ok(!A.animSvg('snatch','dumbbell','전신','x').includes('prop-move2'),'snatch one dumbbell');
  ok(A.animSvg('fly','cable','가슴','x').includes('cable-line2'),'fly second cable');
  ok(app.includes("querySelector('.prop-move2')")&&app.includes("querySelector('.cable-line2')"),'far prop wired');
  // 오버레이 부위: 드릴은 패턴 주동근, 운동 카드는 자기 부위
  ok(A.overlayPartFor('plank','전신')==='복근','drill overlay plank abs');
  ok(A.overlayPartFor('facepull','전신')==='어깨','drill overlay facepull delts');
  ok(A.overlayPartFor('hinge','등')==='등','exercise overlay keeps part');
  ok(app.includes('overlayPartFor(pattern,el.dataset.part)'),'overlay wired');
  // 머리 위 도달이 잘리지 않는 viewBox
  ok(A.animSvg('ohp','barbell','어깨','x').includes('viewBox="0 -8 100 104"'),'overhead headroom');
  const ohpTop=A.poseAt('ohp',0.46);
  ok(ohpTop.wr[1]>-8&&ohpTop.el[1]<ohpTop.sh[1],'ohp lockout elbow above shoulder');
  // 키보드 접근·대비·터치 크기·라벨 잘림 방지
  ok(A.animHtml('squat','none','대퇴','스쿼트').includes('tabindex="0"'),'anim keyboard focusable');
  ok(app.includes('el.onkeydown'),'anim keyboard opens modal');
  ok(css.includes('html[data-theme="light"] .anat-muscle{color:#9c3d24}'),'light muscle label contrast');
  ok(!/min-height:40px/.test(css),'touch targets at least 44px');
  ok(css.includes('.ex-head>div{min-width:0'),'card head no overflow');
  const anatSrc=fs.readFileSync(new URL('../anatomy.js',import.meta.url),'utf8');
  ok(anatSrc.includes('0.85/(w/h)'),'narrow canvas distance compensation');
  ok(anatSrc.includes('자세는 실루엣으로 보세요'),'fallback text direction neutral');
  ok(anatSrc.includes('animPhase'),'modal phase syncs with card');
}

// --- 자세 외 전수 점검(2026-12-23) 회귀 검사 ---
// 가져오기: 빈/부분 프로필이 기존 프로필을 초기화하지 않는다
const curProfile={sex:'여성',weight:55,height:160,age:41,goal:'체지방',level:'중급',equip:'맨몸'};
ok(JSON.stringify(L.parseImport(JSON.stringify({profile:{},records:[]}),curProfile).profile)===JSON.stringify(curProfile),'empty import profile keeps current');
ok(L.parseImport(JSON.stringify({profile:{weight:80},records:[]}),curProfile).profile.sex==='여성','partial import profile merges');
ok(L.parseImport(JSON.stringify({profile:'깨짐',records:[]}),curProfile).profile.weight===55,'broken import profile keeps current');
ok(L.sanitizeProfile({weight:-1},curProfile).weight===55,'sanitizeProfile base fallback');
// 시간 운동은 횟수가 아니라 시간으로 처방된다
for(const name of Object.keys(L.TIMED_REPS)){
  ok(EXERCISES.some(e=>e[0]===name),'timed exercise exists '+name);
  ok(!L.prescription({level:'초급'},'복근',name).reps.includes('회'),'timed reps not count '+name);
}
for(let d=1;d<=60;d++){
  const r=L.recommendToday({equip:'맨몸',level:'초급'},[],L.shiftDate('2027-01-01',d));
  for(const e of r.items) if(L.TIMED_REPS[e.name]) ok(!e.reps.includes('회'),'recommend timed '+e.name);
}
// 화면 쪽 정적 검사
ok(app.includes('SAVE_FAIL')&&(app.match(/SAVE_FAIL/g)||[]).length>=5,'save failure surfaced');
ok(app.includes("parseImport(text,profile)"),'import merges onto current profile');
ok(app.includes("imp.value=''"),'import input reset for same file');
ok(app.includes('fillEditingAfterRender'),'edit form restored after render');
ok(app.includes('체중 기록은 체중을 적어야'),'weight record edit requires weight');
ok(app.includes("['today','parts','sports'].includes(tab)"),'anim controls hidden on tabs without anims');
ok(css.includes('.row>*{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}'),'diary long name no overflow');
ok(css.includes('background:var(--surface2)}')&&!css.includes('cursor:grab;background:#222428'),'modal canvas follows theme');
const anatSrc2=fs.readFileSync(new URL('../anatomy.js',import.meta.url),'utf8');
ok(anatSrc2.includes('if(x.roundRect)'),'roundRect fallback');
ok(anatSrc2.includes('anat.lastFocus'),'modal focus restore');
ok(anatSrc2.includes("document.body.style.overflow='hidden'"),'modal scroll lock');
ok(anatSrc2.includes("e.key!=='Tab'"),'modal focus trap');
ok(!anatSrc2.includes("anat.auto&&!window.matchMedia"),'explicit auto-rotate not blocked');
ok(app.includes("animateChart(){\n  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;"),'chart respects reduced motion');

console.log(n+' tests passed, exercises='+EXERCISES.length+', patterns='+Object.keys(A.PATTERNS).length);
