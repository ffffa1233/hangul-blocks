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
ok(html.includes('healthdiary3d3-20261222')&&!html.includes('healthdiaryanim20261222'),'asset version');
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
ok(html.includes('anim.js?v=healthdiary3d3-20261222'),'anim.js loaded');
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

// --- 3D 뷰어 ---
const A3=require('../anim3d.js');
ok(A3.BODY3D.male.shoulderW>A3.BODY3D.female.shoulderW,'3d male shoulders wider');
ok(A3.BODY3D.female.hipW>A3.BODY3D.male.hipW,'3d female hips wider');
ok(A3.BODY3D.female.waistW<A3.BODY3D.male.waistW,'3d female waist narrower');
ok(A3.BODY3D.male.upperArm>A3.BODY3D.female.upperArm,'3d male arm volume');
ok(A3.BODY3D.female.hair==='ponytail'&&A3.BODY3D.male.hair==='short','3d hair differs');
for(const [name] of Object.entries(A.PATTERNS)){
  const p=A3.pose3D(A.poseAt(name,0.3),name,'none','male');
  for(const [j,v] of Object.entries(p))
    if(Array.isArray(v))ok(v.every(Number.isFinite),'3d joint finite '+name+' '+j);
  ok(p.anL[1]>=-0.2&&p.anL[1]<3.4,'3d ankle height sane '+name);
  ok(p.shL[2]>0.2&&p.shR[2]<-0.2,'3d shoulders separated '+name);
}
ok(A3.jointTo3D([50,92],0)[1]===0,'ground maps to y=0');
// 해부 모형: 근육군 자극·명칭·바벨 비율·그립
ok(A3.musclesFor('squat','대퇴').primary.includes('quads'),'squat quads primary');
ok(A3.musclesFor('benchpress','가슴').primary.includes('pecs'),'bench pecs primary');
ok(A3.activationFor('squat','대퇴',1).quads>A3.activationFor('squat','대퇴',0).quads,'activation rises with contraction');
ok(A3.activationFor('squat','대퇴',1).quads>A3.activationFor('squat','대퇴',1).hamstrings,'primary stronger than secondary');
ok(A3.muscleLabel('squat','대퇴').includes('대퇴사두근'),'muscle label anatomical name');
ok(A3.muscleLabel('curl','이두').includes('상완이두근'),'biceps anatomical name');
ok(Math.abs(A3.BARBELL.plateR*2*A3.UNIT_M-0.45)<0.01,'20kg plate diameter 45cm');
ok(Math.abs(A3.BARBELL.len*A3.UNIT_M-2.2)<0.01,'barbell length 2.2m');
{
  const sq=A3.pose3D(A.poseAt('squat',0.52),'squat','barbell-back','female');
  ok(sq.grip&&sq.bar,'squat barbell grip');
  ok(Math.abs(sq.wrL[2]-A3.GRIP_W.squat)<0.01,'squat grip width');
  ok(sq.bar[0]<sq.neck[0],'squat bar behind neck on traps');
  ok(sq.knL[2]>sq.anL[2],'squat knees track out over toes');
  const dl=A3.pose3D(A.poseAt('hinge',0.52),'hinge','barbell','male');
  ok(Math.abs(dl.bar[0]-((dl.anL[0]+dl.anR[0])/2+0.16))<0.01,'deadlift bar close to shins');
  const bp=A3.pose3D(A.poseAt('benchpress',0.52),'benchpress','bench-barbell','male');
  ok(bp.anL[1]<=0.11,'bench feet planted');
  const pu=A3.pose3D(A.poseAt('pullup',0.52),'pullup','bar','male');
  ok(pu.wrL[1]===3.02&&pu.knL[1]<pu.hipL[1],'pullup hands fixed, legs hang');
}
ok(KNOWLEDGE.some(k=>k.id==='muscle-map'),'muscle map knowledge');
ok(KNOWLEDGE.find(k=>k.id==='muscle-map').body.includes('대둔근'),'muscle map names');
for(const part of PARTS) ok(!!A3.PART_SEGMENT3D[part],'3d highlight segment '+part);
const anim3d=fs.readFileSync(new URL('../anim3d.js',import.meta.url),'utf8');
ok(html.includes('anim3d.js?v=healthdiary3d3-20261222'),'anim3d loaded');
ok(html.includes('id="view3d"')&&html.includes('id="view3d-canvas"'),'3d modal');
ok(html.includes('id="view3d-front"')&&html.includes('id="view3d-side"')&&html.includes('id="view3d-auto"'),'camera controls');
ok(app.includes('open3D(')&&app.includes('bindViewer()'),'card click opens 3d');
ok(anim3d.includes("typeof THREE==='undefined'"),'CDN failure guard');
ok(anim3d.includes('view3d-fallback')&&anim3d.includes('2D 동작으로'),'2d fallback on CDN failure');
ok(anim3d.includes('Michelle.glb')&&anim3d.includes('Xbot.glb'),'real rigged models loaded from CDN');
ok(anim3d.includes('GLTFLoader')&&anim3d.includes('aimBone'),'bone retargeting');
ok(A3.MODEL3D.female.name==='Michelle'&&A3.MODEL3D.male.name==='X Bot','male female models');
ok(A3.MODEL_CREDIT.includes('Mixamo')&&A3.MODEL_CREDIT.includes('three.js'),'model credit');
ok(Object.keys(A3.BONE_MAP).length>=18,'bone map covers body');
ok(html.includes('importmap')&&html.includes('view3d-credit'),'importmap and credit in modal');
ok(!anim3d.includes('LatheGeometry')&&!anim3d.includes('muscleFiberTexture'),'procedural body removed');
ok(css.includes('#view3d'),'modal style');
console.log(n+' tests passed, exercises='+EXERCISES.length+', patterns='+Object.keys(A.PATTERNS).length);
