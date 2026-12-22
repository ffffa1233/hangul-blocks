'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let profile={...DEFAULT_PROFILE}, records=[];
try{ profile={...profile,...JSON.parse(localStorage.getItem('health-profile')||'{}')}; }catch(e){}
try{ records=JSON.parse(localStorage.getItem('health-records')||'[]'); }catch(e){}
const save=()=>{ try{localStorage.setItem('health-profile',JSON.stringify(profile));localStorage.setItem('health-records',JSON.stringify(records));}catch(e){} };
const today=()=>dateKey(new Date());
let tab='today', editingId=null;
const filters={q:'',part:'전체',equip:'모두',level:'전체'};

function exCard(e,extra){
  return `<article class="card"><h3>${esc(e.name)}</h3>
  <div class="tags"><span class="tag"><b>${esc(e.part)}</b></span><span class="tag">${esc(e.equip)} · ${esc(e.tool)}</span><span class="tag">난이도 ${esc(e.level)}</span>${extra||''}</div>
  <p>${esc(e.how)}</p><p class="muted">주의: ${esc(e.caution)}</p><p class="muted">대체 운동: ${esc(e.alt)}</p></article>`;
}
function viewToday(){
  const r=recommendToday(profile,records,today());
  const done=new Set(records.filter(x=>x.date===today()).map(x=>x.name));
  let h=`<section class="card"><h2>오늘 추천운동 · ${esc(r.title)}</h2><p class="muted">${esc(r.reason)}</p>
  <p class="muted">${esc(profile.sex)} · ${profile.weight}kg · 목표 ${esc(profile.goal)} · ${esc(profile.equip)} 사용</p></section>`;
  if(r.rest) return h+`<section class="card"><p>오늘은 쉬는 날입니다. 단백질 ${proteinRange(profile.weight).join('~')}g을 챙기고 잠을 충분히 자세요.</p></section>`;
  h+=`<section class="card"><h3>워밍업</h3><p>${esc(r.warmup)}</p></section>`;
  h+=r.items.map(e=>`<article class="card"><label class="check" style="margin:0;color:var(--text);font-size:16px">
    <input type="checkbox" data-done="${esc(e.name)}" data-part="${esc(e.part)}" data-sets="${e.sets}" ${done.has(e.name)?'checked':''}>
    <span><b>${esc(e.name)}</b> <span class="muted">(${esc(e.part)} · ${esc(e.tool)})</span><br>
    <span class="rx">${e.sets}세트 × ${esc(e.reps)} · 휴식 ${esc(e.rest)}</span></span></label>
    <p>${esc(e.how)}</p><p class="muted">주의: ${esc(e.caution)} · 대체: ${esc(e.alt)}</p></article>`).join('');
  h+=`<section class="card"><h3>마무리</h3><p>${esc(r.cooldown)}</p>
  <label>오늘 체중(kg, 선택)<input id="today-weight" type="number" step="0.1" inputmode="decimal" placeholder="${profile.weight}"></label>
  <p class="muted">완료 체크하면 다이어리에 바로 기록됩니다.</p></section>`;
  return h;
}
function viewParts(){
  const list=searchExercises(filters.q,filters.part,filters.equip,filters.level);
  const opts=(arr,v)=>arr.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('');
  return `<div class="filters">
    <input class="wide" id="f-q" type="search" placeholder="운동 이름 검색" value="${esc(filters.q)}">
    <select id="f-part">${opts(['전체',...PARTS],filters.part)}</select>
    <select id="f-equip">${opts(['모두','기구','맨몸'],filters.equip)}</select>
    <select id="f-level">${opts(['전체','쉬움','보통','어려움'],filters.level)}</select>
    <p class="muted" style="align-self:center">운동 ${list.length}개</p></div>`
    + (list.length?list.map(e=>exCard(e)).join(''):'<section class="card">조건에 맞는 운동이 없어요.</section>');
}
function viewKnowledge(){
  const [lo,hi]=proteinRange(profile.weight);
  let h=`<section class="card"><h2>내 기준</h2>
  <p>${esc(profile.sex)} · ${profile.weight}kg · ${profile.height}cm · BMI <b>${bmi(profile.weight,profile.height)}</b></p>
  <p>하루 단백질 권장: <b>${lo}~${hi}g</b> (체중 1kg당 1.6~2.2g)</p>
  <label>3대 합계(kg) 넣어 수준 보기<input id="big3" type="number" inputmode="numeric" placeholder="예: 350"></label>
  <p id="big3-out" class="rx"></p></section>`;
  h+=KNOWLEDGE.map(k=>`<section class="card"><h3>${esc(k.title)}</h3><p>${esc(k.body)}</p>${
    k.table?`<table>${k.table.map((row,i)=>`<tr>${row.map(c=>i?`<td>${esc(c)}</td>`:`<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table>`:''}</section>`).join('');
  return h;
}
function viewSports(){
  return ['육상','구기'].map(g=>`<h2 style="margin:18px 0 10px">${g} 종목별 추천운동</h2>`+
    SPORTS.filter(s=>s.group===g).map(s=>`<section class="card"><h3>${esc(s.name)}</h3>
    <div class="tags"><span class="tag">핵심 <b>${esc(s.focus)}</b></span></div>
    <ul>${s.drills.map(d=>`<li>${esc(d)}</li>`).join('')}</ul>
    <p class="muted">${esc(s.note)}</p></section>`).join('')).join('');
}
function chart(){
  const pts=weightSeries(records);
  if(pts.length<2) return '<p class="muted">체중 기록이 2개 이상이면 그래프가 그려집니다. 오늘 화면이나 아래에서 체중을 기록하세요.</p>';
  const ws=pts.map(p=>p.weight), min=Math.min(...ws)-1, max=Math.max(...ws)+1;
  const xy=pts.map((p,i)=>[20+i*(560/(pts.length-1)),120-(p.weight-min)/(max-min)*100]);
  return `<svg class="chart" viewBox="0 0 600 140" role="img" aria-label="체중 그래프">
    <polyline fill="none" stroke="var(--accent)" stroke-width="3" points="${xy.map(p=>p.join(',')).join(' ')}"/>
    ${xy.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--accent)"/><text x="${p[0]}" y="${p[1]-9}" fill="var(--muted)" font-size="12" text-anchor="middle">${pts[i].weight}</text>`).join('')}
  </svg><p class="muted">${esc(pts[0].date)} ${pts[0].weight}kg → ${esc(pts[pts.length-1].date)} ${pts[pts.length-1].weight}kg</p>`;
}
function viewDiary(){
  const st=weeklyStats(records,today());
  const sorted=[...records].sort((a,b)=>a.date<b.date?1:-1);
  return `<div class="stat-grid">
    <div class="stat"><b>${st.days}일</b><span>최근 7일 운동일</span></div>
    <div class="stat"><b>${st.count}개</b><span>최근 7일 운동</span></div>
    <div class="stat"><b>${st.sets}세트</b><span>최근 7일 세트</span></div></div>
  <section class="card"><h3>체중 그래프</h3>${chart()}</section>
  <section class="card"><h3>기록 추가</h3>
    <label>날짜<input id="r-date" type="date" value="${today()}"></label>
    <label>운동 이름<input id="r-name" placeholder="예: 벤치프레스"></label>
    <div class="row"><label>부위<select id="r-part">${PARTS.map(p=>`<option>${p}</option>`).join('')}</select></label>
    <label>세트<input id="r-sets" type="number" value="3" min="1"></label>
    <label>체중(kg)<input id="r-weight" type="number" step="0.1" placeholder="선택"></label></div>
    <button id="r-add" class="on" style="width:100%;margin-top:12px">기록 추가</button></section>
  <section class="card"><h3>기록 목록 (${records.length}개)</h3>
    ${sorted.length?sorted.map(r=>`<div class="row" style="border-bottom:1px solid var(--border);padding:8px 0">
      <span style="flex:2 1 160px"><b>${esc(r.date)}</b> ${esc(r.name)} <span class="muted">${esc(r.part||'')} ${r.sets?r.sets+'세트':''} ${r.weight?r.weight+'kg':''}</span></span>
      <button data-edit="${esc(r.id)}" style="flex:0 0 auto">수정</button>
      <button data-del="${esc(r.id)}" class="danger" style="flex:0 0 auto">삭제</button></div>`).join(''):'<p class="muted">아직 기록이 없어요.</p>'}
    <button id="export" style="width:100%;margin-top:12px">기록 JSON 내보내기</button></section>`;
}
function viewProfile(){
  const sel=(id,arr,v)=>`<select id="${id}">${arr.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('')}</select>`;
  return `<section class="card"><h2>프로필</h2><p class="muted">추천운동과 단백질·BMI 계산에 쓰입니다. 이 기기에만 저장됩니다.</p>
  <label>성별${sel('p-sex',['남성','여성'],profile.sex)}</label>
  <div class="row"><label>체중(kg)<input id="p-weight" type="number" step="0.1" value="${profile.weight}"></label>
  <label>키(cm)<input id="p-height" type="number" value="${profile.height}"></label>
  <label>나이<input id="p-age" type="number" value="${profile.age}"></label></div>
  <label>목표${sel('p-goal',['근육','체지방','체력'],profile.goal)}</label>
  <label>운동 경력${sel('p-level',['초급','중급','고급'],profile.level)}</label>
  <label>기구 유무${sel('p-equip',['기구','맨몸'],profile.equip)}</label>
  <button id="p-save" class="on" style="width:100%;margin-top:14px">저장</button>
  <p class="muted" id="p-msg"></p></section>`;
}
function render(){
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  $('#view').innerHTML={today:viewToday,parts:viewParts,knowledge:viewKnowledge,sports:viewSports,diary:viewDiary,profile:viewProfile}[tab]();
  bind();
}
function bind(){
  document.querySelectorAll('[data-done]').forEach(cb=>cb.addEventListener('change',()=>{
    const w=parseFloat(($('#today-weight')||{}).value)||undefined;
    if(cb.checked) records=addRecord(records,{date:today(),name:cb.dataset.done,part:cb.dataset.part,sets:+cb.dataset.sets,weight:w});
    else records=records.filter(r=>!(r.date===today()&&r.name===cb.dataset.done));
    save();
  }));
  const fq=$('#f-q');
  if(fq){ fq.addEventListener('input',()=>{filters.q=fq.value;const pos=fq.selectionStart;render();const n=$('#f-q');n.focus();n.setSelectionRange(pos,pos);});
    $('#f-part').onchange=e=>{filters.part=e.target.value;render();};
    $('#f-equip').onchange=e=>{filters.equip=e.target.value;render();};
    $('#f-level').onchange=e=>{filters.level=e.target.value;render();}; }
  const b3=$('#big3');
  if(b3) b3.addEventListener('input',()=>{ $('#big3-out').textContent=b3.value?('내 수준: '+big3Level(profile.sex,profile.weight,+b3.value)+( +b3.value>=500?' · 3대 500 달성!':'')):''; });
  const add=$('#r-add');
  if(add) add.onclick=()=>{
    const name=$('#r-name').value.trim(); if(!name){$('#r-name').focus();return;}
    const rec={date:$('#r-date').value||today(),name,part:$('#r-part').value,
      sets:+$('#r-sets').value||0,weight:parseFloat($('#r-weight').value)||undefined};
    records = editingId ? updateRecord(records,editingId,rec)
      : addRecord(records,{...rec,id:Date.now()+'-'+name});
    editingId=null;
    save(); render();
  };
  document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{
    const r=records.find(x=>x.id===b.dataset.edit); if(!r) return;
    editingId=r.id;
    $('#r-date').value=r.date; $('#r-name').value=r.name; $('#r-part').value=r.part||'가슴';
    $('#r-sets').value=r.sets||3; $('#r-weight').value=r.weight||'';
    $('#r-add').textContent='수정 저장'; $('#r-name').focus();
  });
  document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{records=removeRecord(records,b.dataset.del);save();render();});
  const ex=$('#export');
  if(ex) ex.onclick=()=>{
    const blob=new Blob([JSON.stringify({profile,records},null,2)],{type:'application/json'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
    a.download='health-diary.json'; a.click(); URL.revokeObjectURL(a.href);
  };
  const ps=$('#p-save');
  if(ps) ps.onclick=()=>{
    profile={sex:$('#p-sex').value,weight:+$('#p-weight').value||70,height:+$('#p-height').value||175,
      age:+$('#p-age').value||30,goal:$('#p-goal').value,level:$('#p-level').value,equip:$('#p-equip').value};
    save(); $('#p-msg').textContent='저장했어요. 오늘 추천운동에 반영됩니다.';
  };
}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();window.scrollTo(0,0);});
function setTheme(light,saveIt){
  document.documentElement.dataset.theme=light?'light':'dark';
  $('#theme').textContent=light?'어둡게':'밝게';
  if(saveIt) try{localStorage.setItem('health-theme',light?'light':'dark')}catch(e){}
}
$('#theme').onclick=()=>setTheme(document.documentElement.dataset.theme!=='light',true);
setTheme(document.documentElement.dataset.theme==='light',false);
render();
