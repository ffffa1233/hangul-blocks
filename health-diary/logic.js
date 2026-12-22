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
function dateKey(d){ const x=new Date(d); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'); }
function shiftDate(dateStr,k){ const d=new Date(Date.parse(dateStr+'T00:00:00Z')+k*86400000); return d.toISOString().slice(0,10); }
function dayIndex(dateStr){ return Math.floor(Date.parse(dateStr+'T00:00:00Z')/86400000); }
function exercisesFor(part, equip){
  return HD.EXERCISES.filter(e=>e[1]===part && (equip==='모두' || e[2]===equip))
    .map(e=>({name:e[0],part:e[1],equip:e[2],tool:e[3],level:e[4],how:e[5],caution:e[6],alt:e[7]}));
}
function prescription(profile){
  if(profile.goal==='체지방') return {sets:3,reps:'12~15회',rest:'60초'};
  if(profile.goal==='체력') return {sets:3,reps:'10~12회',rest:'90초'};
  return {sets:profile.level==='초급'?3:4,reps:'8~12회',rest:'90초'};
}
/* 오늘 추천: 최근 기록에서 어제 한 부위를 피하고, 3일 연속 운동했으면 휴식.
   같은 날짜·프로필·기록이면 항상 같은 추천이 나온다(결정적). */
function recommendToday(profile, records, todayStr){
  const p = {...DEFAULT_PROFILE, ...profile};
  const recs = (records||[]).filter(r=>r.date < todayStr).sort((a,b)=>a.date<b.date?-1:1);
  const recentDates = [...new Set(recs.map(r=>r.date))].slice(-3);
  const di = dayIndex(todayStr);
  const consecutive = [1,2,3].every(k=>recentDates.includes(shiftDate(todayStr,-k)));
  if(consecutive) return {rest:true, title:'오늘은 휴식일', reason:'3일 연속 운동했어요. 가벼운 산책과 스트레칭으로 회복하세요.', items:[]};
  const yesterday = shiftDate(todayStr,-1);
  const yParts = new Set(recs.filter(r=>r.date===yesterday).map(r=>r.part).filter(Boolean));
  let split = SPLITS[Math.abs(di) % SPLITS.length];
  if(split.parts.some(part=>yParts.has(part))){
    const alt = SPLITS.find(s=>!s.parts.some(part=>yParts.has(part)));
    if(alt) split = alt;
  }
  const rx = prescription(p);
  const items = split.parts.map((part,i)=>{
    const pool = exercisesFor(part, p.equip==='기구'?'기구':'맨몸');
    const fallback = pool.length?pool:exercisesFor(part,'모두');
    const ex = fallback[Math.abs(di + i*3) % fallback.length];
    return {...ex, sets:rx.sets, reps:rx.reps, rest:rx.rest};
  });
  return {rest:false, title:split.name+' 운동', reason:'어제 한 부위를 피해서 골랐어요. 목표: '+p.goal,
    warmup:'가볍게 5분 걷기 + 관절 돌리기, 첫 운동은 가벼운 무게로 1세트',
    cooldown:'운동한 부위 스트레칭 각 30초, 호흡 정리 2분', items};
}
function addRecord(records, rec){
  const id = rec.id || (rec.date+'-'+rec.name+'-'+Math.abs([...rec.date+rec.name].reduce((s,c)=>s*31+c.charCodeAt(0)|0,7)));
  return [...records.filter(r=>r.id!==id), {...rec, id}].sort((a,b)=>a.date<b.date?-1:1);
}
function removeRecord(records, id){ return records.filter(r=>r.id!==id); }
function updateRecord(records, id, patch){ return records.map(r=>r.id===id?{...r,...patch,id}:r); }
function weeklyStats(records, todayStr){
  const di = dayIndex(todayStr);
  const week = records.filter(r=>{ const d=di-dayIndex(r.date); return d>=0 && d<7; });
  const days = new Set(week.map(r=>r.date)).size;
  const sets = week.reduce((s,r)=>s+(+r.sets||0),0);
  const parts = {};
  week.forEach(r=>{ if(r.part) parts[r.part]=(parts[r.part]||0)+1; });
  return {days, count:week.length, sets, parts};
}
function weightSeries(records){
  return records.filter(r=>+r.weight>0).map(r=>({date:r.date, weight:+r.weight}))
    .sort((a,b)=>a.date<b.date?-1:1);
}
function bmi(weight, heightCm){ const m=heightCm/100; return m>0? +(weight/(m*m)).toFixed(1):0; }
function proteinRange(weight){ return [Math.round(weight*1.6), Math.round(weight*2.2)]; }
function big3Level(sex, weight, total){
  if(!weight||!total) return '';
  const ratio = total/weight;
  const cuts = sex==='여성'?[2.2,3.0,3.8,4.6]:[3.0,4.0,5.0,6.0];
  const names=['입문','초급','중급','상급','선수급'];
  let i=0; while(i<cuts.length && ratio>=cuts[i]) i++;
  return names[i]+' (체중의 '+ratio.toFixed(1)+'배)';
}
function searchExercises(query, part, equip, level){
  const q=(query||'').trim();
  return HD.EXERCISES.map(e=>({name:e[0],part:e[1],equip:e[2],tool:e[3],level:e[4],how:e[5],caution:e[6],alt:e[7]}))
    .filter(e=>(!q||e.name.includes(q)||e.part.includes(q)) &&
      (!part||part==='전체'||e.part===part) &&
      (!equip||equip==='모두'||e.equip===equip) &&
      (!level||level==='전체'||e.level===level));
}
const api={DEFAULT_PROFILE,SPLITS,dateKey,shiftDate,dayIndex,exercisesFor,prescription,recommendToday,
  addRecord,removeRecord,updateRecord,weeklyStats,weightSeries,bmi,proteinRange,big3Level,searchExercises};
if (typeof module !== 'undefined') module.exports = api;
