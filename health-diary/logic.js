'use strict';
const HD = (typeof module !== 'undefined' && typeof require !== 'undefined')
  ? require('./data.js')
  : {PARTS, EXERCISES, KNOWLEDGE, SPORTS};

const DEFAULT_PROFILE = {sex:'남성', weight:70, height:175, age:30, goal:'근육', level:'초급', equip:'기구'};
const SPLITS = [
  {name:'상체', parts:['가슴','등','어깨','이두','삼두']},
  {name:'하체', parts:['대퇴','햄스트링','둔근','종아리']},
  {name:'전신', parts:['전신','가슴','등','대퇴','복근']},
  {name:'상체', parts:['등','가슴','어깨','삼두','이두']},
  {name:'하체', parts:['둔근','대퇴','햄스트링','복근','종아리']}
];
const LARGE_PARTS = ['가슴','등','대퇴','햄스트링','둔근','전신'];
const RANGES = {weight:[10,400], height:[80,250], age:[5,120]};
function inRange(v, range){ const n=+v; return Number.isFinite(n) && n>=range[0] && n<=range[1] ? n : null; }
/* 저장소·가져오기 데이터가 깨져 있어도 앱이 죽지 않게 값마다 검사한다.
   모르는 값은 기본값으로 바꾸고, 기록은 날짜·이름이 성한 것만 남긴다. */
function sanitizeProfile(input, base){
  /* base를 주면 빠졌거나 깨진 칸은 기본값이 아니라 지금 프로필 값을 지킨다.
     빈 프로필이 든 파일을 가져와도 기존 프로필이 초기화되지 않게 하기 위함이다. */
  const d = (base && typeof base==='object' && !Array.isArray(base) && base!==input)
    ? sanitizeProfile(base) : DEFAULT_PROFILE;
  const p = (input && typeof input==='object' && !Array.isArray(input)) ? input : {};
  const pick=(v,arr,fallback)=>arr.includes(v)?v:fallback;
  return {
    sex: pick(p.sex,['남성','여성'],d.sex),
    weight: inRange(p.weight,RANGES.weight) ?? d.weight,
    height: inRange(p.height,RANGES.height) ?? d.height,
    age: inRange(p.age,RANGES.age) ?? d.age,
    goal: pick(p.goal,['근육','체지방','체력'],d.goal),
    level: pick(p.level,['초급','중급','고급'],d.level),
    equip: pick(p.equip,['기구','맨몸'],d.equip)
  };
}
function isValidDateStr(s){
  if(typeof s!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d=new Date(s+'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10)===s;
}
function todayRecordId(date,name){
  return date+'-'+name+'-'+Math.abs([...date+name].reduce((s,c)=>s*31+c.charCodeAt(0)|0,7));
}
function sanitizeRecord(r){
  if(!r || typeof r!=='object' || Array.isArray(r)) return null;
  if(!isValidDateStr(r.date)) return null;
  const name=typeof r.name==='string' ? r.name.trim().slice(0,60) : '';
  if(!name) return null;
  const sets=Math.min(50,Math.max(0,Math.round(+r.sets)||0));
  const weight=inRange(r.weight,RANGES.weight);
  const rec={id:(typeof r.id==='string'&&r.id)?r.id:todayRecordId(r.date,name),
    date:r.date, name, part:HD.PARTS.includes(r.part)?r.part:'', sets};
  if(weight!==null) rec.weight=weight;
  if(r.kind==='weight') rec.kind='weight';
  return rec;
}
function sanitizeRecords(input){
  if(!Array.isArray(input)) return [];
  const byId=new Map();
  for(const r of input){ const s=sanitizeRecord(r); if(s) byId.set(s.id,s); }
  return [...byId.values()].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
}
function dateKey(d){ const x=new Date(d); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'); }
function shiftDate(dateStr,k){ const d=new Date(Date.parse(dateStr+'T00:00:00Z')+k*86400000); return d.toISOString().slice(0,10); }
function dayIndex(dateStr){ return Math.floor(Date.parse(dateStr+'T00:00:00Z')/86400000); }
function exercisesFor(part, equip){
  return HD.EXERCISES.filter(e=>e[1]===part && (equip==='모두' || e[2]===equip))
    .map(e=>({name:e[0],part:e[1],equip:e[2],tool:e[3],level:e[4],how:e[5],caution:e[6],alt:e[7]}));
}
/* 목표·경력·부위 크기에 따라 세트/횟수/휴식이 실제로 달라진다.
   큰 부위는 지식 카드의 기준대로 작은 부위보다 길게 쉰다. */
/* 버티기·시간 운동은 횟수가 아니라 시간으로 처방한다 */
const TIMED_REPS={'플랭크':'30~45초 버티기','월싯':'30~45초 버티기',
  '문틀 컬 홀드':'20~30초 버티기','로잉머신':'2~3분','배틀 로프':'30~40초',
  '베어 크롤':'30~40초','줄넘기':'30~60초'};
function prescription(profile, part, name){
  const p=sanitizeProfile(profile);
  const large=LARGE_PARTS.includes(part);
  let rx;
  if(p.goal==='체지방')
    rx={sets:p.level==='고급'?4:3, reps:'12~15회', rest:large?'60초':'45초'};
  else if(p.goal==='체력')
    rx={sets:p.level==='초급'?3:4, reps:'10~12회', rest:large?'90초':'60초'};
  else
    rx={sets:p.level==='초급'?3:4, reps:p.level==='고급'?'6~10회':'8~12회', rest:large?'120초':'90초'};
  if(name && TIMED_REPS[name]) rx.reps=TIMED_REPS[name];
  return rx;
}
/* 오늘 추천: 어제 한 부위를 피하고, 3일 연속 운동했으면 휴식.
   어제 전신을 해서 피할 분할이 없으면 겹치는 부위를 빼고 남은 것만 낸다.
   같은 날짜·프로필·기록이면 항상 같은 추천이 나온다(결정적).
   체중만 적은 기록(kind:'weight')은 운동한 날로 세지 않는다. */
function recommendToday(profile, records, todayStr){
  const p=sanitizeProfile(profile);
  const recs=sanitizeRecords(records).filter(r=>r.kind!=='weight' && r.date<todayStr);
  const workoutDates=new Set(recs.map(r=>r.date));
  const consecutive=[1,2,3].every(k=>workoutDates.has(shiftDate(todayStr,-k)));
  const note=p.age>=50 ? '관절이 아프면 무게와 범위를 줄이고, 통증이 있으면 중단하세요.' : '';
  if(consecutive) return {rest:true, title:'오늘은 휴식일', reason:'3일 연속 운동했어요. 가벼운 산책과 스트레칭으로 회복하세요.', note, items:[]};
  const yesterday=shiftDate(todayStr,-1);
  const yParts=new Set(recs.filter(r=>r.date===yesterday).map(r=>r.part).filter(Boolean));
  const di=dayIndex(todayStr);
  const start=Math.abs(di)%SPLITS.length;
  let split=null, overlap=null;
  for(let k=0;k<SPLITS.length;k++){
    const s=SPLITS[(start+k)%SPLITS.length];
    const ov=s.parts.filter(part=>yParts.has(part));
    if(overlap===null || ov.length<overlap.length){ split=s; overlap=ov; if(!ov.length) break; }
  }
  const parts=split.parts.filter(part=>!yParts.has(part));
  if(!parts.length)
    return {rest:true, title:'오늘은 휴식일', reason:'어제 한 부위와 겹치지 않는 운동이 없어요. 가벼운 산책과 스트레칭으로 회복하세요.', note, items:[]};
  const items=parts.map((part,i)=>{
    let pool=exercisesFor(part, p.equip);
    if(p.level==='초급') pool=pool.filter(e=>e.level!=='어려움');
    if(!pool.length) pool=exercisesFor(part,p.equip);
    const ex=pool[Math.abs(di+i*3)%pool.length];
    return {...ex, ...prescription(p,part,ex.name)};
  });
  let reason;
  if(!yParts.size) reason='오늘은 '+split.name+' 운동 차례예요. 목표: '+p.goal;
  else if(!overlap.length) reason='어제 한 부위('+[...yParts].join('·')+')를 피해서 골랐어요. 목표: '+p.goal;
  else reason='어제 한 부위('+overlap.join('·')+')는 빼고 남은 부위만 골랐어요. 목표: '+p.goal;
  return {rest:false, title:split.name+' 운동', reason, note,
    warmup:'가볍게 5분 걷기 + 관절 돌리기, 첫 운동은 가벼운 무게로 1세트',
    cooldown:'운동한 부위 스트레칭 각 30초, 호흡 정리 2분', items};
}
function addRecord(records, rec){
  const clean=sanitizeRecord(rec);
  if(!clean) return sanitizeRecords(records);
  return sanitizeRecords([...sanitizeRecords(records).filter(r=>r.id!==clean.id), clean]);
}
function removeRecord(records, id){ return sanitizeRecords(records).filter(r=>r.id!==id); }
function updateRecord(records, id, patch){
  return sanitizeRecords(sanitizeRecords(records).map(r=>r.id===id?{...r,...patch,id}:r));
}
function weeklyStats(records, todayStr){
  const di=dayIndex(todayStr);
  const week=sanitizeRecords(records).filter(r=>{
    if(r.kind==='weight') return false;
    const d=di-dayIndex(r.date); return d>=0 && d<7;
  });
  const days=new Set(week.map(r=>r.date)).size;
  const sets=week.reduce((s,r)=>s+r.sets,0);
  const parts={};
  week.forEach(r=>{ if(r.part) parts[r.part]=(parts[r.part]||0)+1; });
  return {days, count:week.length, sets, parts};
}
/* 같은 날 체중이 여러 개면 마지막 값 하나로 합친다(그래프 점이 겹치지 않게). */
function weightSeries(records){
  const byDate=new Map();
  for(const r of sanitizeRecords(records)) if(r.weight) byDate.set(r.date,r.weight);
  return [...byDate.entries()].map(([date,weight])=>({date,weight}))
    .sort((a,b)=>a.date<b.date?-1:1);
}
function bmi(weight, heightCm){
  const w=inRange(weight,RANGES.weight), h=inRange(heightCm,RANGES.height);
  if(w===null||h===null) return 0;
  const m=h/100; return +(w/(m*m)).toFixed(1);
}
function proteinRange(weight){
  const w=inRange(weight,RANGES.weight);
  return w===null ? [0,0] : [Math.round(w*1.6), Math.round(w*2.2)];
}
function big3Level(sex, weight, total){
  const w=inRange(weight,RANGES.weight);
  const t=+total;
  if(w===null || !Number.isFinite(t) || t<=0 || t>2000) return '';
  if(sex!=='남성' && sex!=='여성') return '';
  const ratio=t/w;
  const cuts=sex==='여성'?[2.2,3.0,3.8,4.6]:[3.0,4.0,5.0,6.0];
  const names=['입문','초급','중급','상급','선수급'];
  let i=0; while(i<cuts.length && ratio>=cuts[i]) i++;
  return names[i]+' (체중의 '+ratio.toFixed(1)+'배)';
}
/* 띄어쓰기 차이는 무시하고, 이름·부위·기구·대체 운동까지 찾는다. */
function searchExercises(query, part, equip, level){
  const norm=s=>String(s||'').replace(/\s+/g,'').toLowerCase();
  const q=norm(query);
  return HD.EXERCISES.map(e=>({name:e[0],part:e[1],equip:e[2],tool:e[3],level:e[4],how:e[5],caution:e[6],alt:e[7]}))
    .filter(e=>(!q||[e.name,e.part,e.tool,e.alt].some(x=>norm(x).includes(q))) &&
      (!part||part==='전체'||e.part===part) &&
      (!equip||equip==='모두'||e.equip===equip) &&
      (!level||level==='전체'||e.level===level));
}
/* 내보낸 JSON을 다시 읽는다. 깨졌거나 모양이 다르면 오류를 던져 화면에 알린다. */
function parseImport(text, baseProfile){
  let data;
  try{ data=JSON.parse(text); }catch(e){ throw new Error('JSON 파일이 아니거나 깨져 있어요.'); }
  if(Array.isArray(data)) return {profile:null, records:sanitizeRecords(data)};
  if(data && typeof data==='object' && Array.isArray(data.records))
    return {profile:data.profile?sanitizeProfile(data.profile,baseProfile):null, records:sanitizeRecords(data.records)};
  throw new Error('헬스 다이어리에서 내보낸 파일이 아니에요.');
}
function mergeRecords(existing, incoming){
  const byId=new Map(sanitizeRecords(existing).map(r=>[r.id,r]));
  for(const r of sanitizeRecords(incoming)) byId.set(r.id,r);
  return sanitizeRecords([...byId.values()]);
}
const api={DEFAULT_PROFILE,SPLITS,RANGES,TIMED_REPS,sanitizeProfile,sanitizeRecords,isValidDateStr,todayRecordId,
  dateKey,shiftDate,dayIndex,exercisesFor,prescription,recommendToday,
  addRecord,removeRecord,updateRecord,weeklyStats,weightSeries,bmi,proteinRange,big3Level,
  searchExercises,parseImport,mergeRecords};
if (typeof module !== 'undefined') module.exports = api;
