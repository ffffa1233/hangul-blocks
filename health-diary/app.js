'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let profile={...DEFAULT_PROFILE}, records=[];
try{ profile=sanitizeProfile(JSON.parse(localStorage.getItem('health-profile')||'{}')); }catch(e){}
try{ records=sanitizeRecords(JSON.parse(localStorage.getItem('health-records')||'[]')); }catch(e){}
const save=()=>{ try{localStorage.setItem('health-profile',JSON.stringify(profile));localStorage.setItem('health-records',JSON.stringify(records));return true;}catch(e){return false;} };
const SAVE_FAIL='이 기기에 저장하지 못했어요. 새로고침하면 사라질 수 있어요.';
const today=()=>dateKey(new Date());
let tab='today', editingId=null;
const filters={q:'',part:'전체',equip:'모두',level:'전체'};

function toolTag(e){ return e.tool==='맨몸' ? '맨몸' : e.equip+' · '+e.tool; }
function exAnim(e,cls){
  const m=EXERCISE_ANIM[e.name]||['squat','none'];
  return animHtml(m[0],m[1],e.part,e.name,cls);
}
function exCard(e,extra){
  return `<article class="card"><div class="ex-head">${exAnim(e)}<div><h3>${esc(e.name)}</h3>
  <div class="tags"><span class="tag"><b>${esc(e.part)}</b></span><span class="tag">${esc(toolTag(e))}</span><span class="tag">난이도 ${esc(e.level)}</span>${extra||''}</div>
  </div></div>
  <p>${esc(e.how)}</p><p class="muted">주의: ${esc(e.caution)}</p><p class="muted">대체 운동: ${esc(e.alt)}</p></article>`;
}
function todayWeight(){
  const pts=weightSeries(records.filter(r=>r.date===today()));
  return pts.length?pts[0].weight:'';
}
function weightCard(){
  return `<section class="card"><h3>오늘 체중</h3>
  <label>체중(kg)<input id="today-weight" type="number" step="0.1" min="10" max="400" inputmode="decimal" value="${esc(todayWeight())}" placeholder="${esc(profile.weight)}"></label>
  <button id="weight-save" class="on" style="width:100%;margin-top:10px">체중 기록</button>
  <p class="muted" id="weight-msg">기록하면 프로필 체중과 다이어리 그래프에 반영됩니다.</p></section>`;
}
function viewToday(){
  const r=recommendToday(profile,records,today());
  const doneIds=new Set(records.map(x=>x.id));
  let h=`<section class="card"><h2>오늘 추천운동 · ${esc(r.title)}</h2><p class="muted">${esc(r.reason)}</p>
  ${r.note?`<p class="muted">${esc(r.note)}</p>`:''}
  <p class="muted">${esc(profile.sex)} · ${esc(profile.age)}세 · ${esc(profile.weight)}kg · 목표 ${esc(profile.goal)} · ${esc(profile.level)} · ${esc(profile.equip)} 사용</p></section>`;
  if(r.rest) return h+`<section class="card"><p>오늘은 쉬는 날입니다. 단백질 ${proteinRange(profile.weight).join('~')}g을 챙기고 잠을 충분히 자세요.</p></section>`+weightCard();
  h+=`<section class="card"><h3>워밍업</h3><p>${esc(r.warmup)}</p></section>`;
  h+=r.items.map(e=>`<article class="card ${doneIds.has(todayRecordId(today(),e.name))?'done':''}"><div class="ex-head">${exAnim(e)}<div style="flex:1"><label class="check" style="margin:0;color:var(--text);font-size:16px">
    <input type="checkbox" data-done="${esc(e.name)}" data-part="${esc(e.part)}" data-sets="${e.sets}" ${doneIds.has(todayRecordId(today(),e.name))?'checked':''}>
    <span><b>${esc(e.name)}</b> <span class="muted">(${esc(e.part)} · ${esc(toolTag(e))})</span><br>
    <span class="rx">${e.sets}세트 × ${esc(e.reps)} · 휴식 ${esc(e.rest)}</span></span></label>
    </div></div><p>${esc(e.how)}</p><p class="muted">주의: ${esc(e.caution)} · 대체: ${esc(e.alt)}</p></article>`).join('');
  h+=`<section class="card"><h3>마무리</h3><p>${esc(r.cooldown)}</p>
  <p class="muted">완료 체크하면 다이어리에 바로 기록됩니다. 체크를 풀면 그 기록만 지워집니다.</p></section>`;
  return h+weightCard();
}
function partsListHtml(){
  const list=searchExercises(filters.q,filters.part,filters.equip,filters.level);
  return `<p class="muted">운동 ${list.length}개</p>`
    + (list.length?list.map(e=>exCard(e)).join('')
      :'<section class="card">조건에 맞는 운동이 없어요. 검색어를 줄이거나 필터를 바꿔 보세요.</section>');
}
function viewParts(){
  const opts=(arr,v)=>arr.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('');
  return `<div class="filters">
    <input class="wide" id="f-q" type="search" aria-label="운동 이름 검색" placeholder="운동 이름·기구 검색 (예: 벤치 프레스, 덤벨)" value="${esc(filters.q)}">
    <select id="f-part" aria-label="부위 필터">${opts(['전체',...PARTS],filters.part)}</select>
    <select id="f-equip" aria-label="기구 필터">${opts(['모두','기구','맨몸'],filters.equip)}</select>
    <select id="f-level" aria-label="난이도 필터">${opts(['전체','쉬움','보통','어려움'],filters.level)}</select></div>
    <div id="parts-list">${partsListHtml()}</div>`;
}
function viewKnowledge(){
  const [lo,hi]=proteinRange(profile.weight);
  let h=`<section class="card"><h2>내 기준</h2>
  <p>${esc(profile.sex)} · ${esc(profile.weight)}kg · ${esc(profile.height)}cm · BMI <b>${bmi(profile.weight,profile.height)}</b></p>
  <p>하루 단백질 권장: <b>${lo}~${hi}g</b> (체중 1kg당 1.6~2.2g)</p>
  <label>3대 합계(kg) 넣어 수준 보기<input id="big3" type="number" min="1" max="2000" inputmode="numeric" placeholder="예: 350"></label>
  <p id="big3-out" class="rx" aria-live="polite"></p></section>`;
  h+=KNOWLEDGE.map(k=>`<section class="card"><h3>${esc(k.title)}</h3><p>${esc(k.body)}</p>${
    k.table?`<div class="table-wrap"><table>${k.table.map((row,i)=>`<tr>${row.map(c=>i?`<td>${esc(c)}</td>`:`<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></div>`:''}</section>`).join('');
  return h;
}
function viewSports(){
  return ['육상','구기'].map(g=>`<h2 style="margin:18px 0 10px">${g} 종목별 추천운동</h2>`+
    SPORTS.filter(s=>s.group===g).map(s=>`<section class="card"><h3>${esc(s.name)}</h3>
    <div class="tags"><span class="tag">핵심 <b>${esc(s.focus)}</b></span></div>
    <ul class="drills">${s.drills.map(d=>`<li>${animHtml(drillPattern(d),'none','전신',d,'small')}<span>${esc(d)}</span></li>`).join('')}</ul>
    <p class="muted">${esc(s.note)}</p></section>`).join('')).join('');
}
function chart(){
  const pts=weightSeries(records);
  if(pts.length<2) return `<p class="muted">${pts.length?`지금 체중 기록은 ${esc(pts[0].date)} ${esc(pts[0].weight)}kg 하나예요. `:'체중 기록이 아직 없어요. '}2개 이상이면 그래프가 그려집니다. 오늘 화면이나 아래에서 체중을 기록하세요.</p>`;
  const ws=pts.map(p=>p.weight), min=Math.min(...ws)-1, max=Math.max(...ws)+1;
  const d0=dayIndex(pts[0].date), span=Math.max(1,dayIndex(pts[pts.length-1].date)-d0);
  const xy=pts.map(p=>[24+(dayIndex(p.date)-d0)/span*272,124-(p.weight-min)/(max-min)*100]);
  const first=xy[0], last=xy[xy.length-1];
  return `<svg class="chart" viewBox="0 0 320 150" role="img" aria-label="체중 그래프">
    <polyline class="chart-line" fill="none" stroke="var(--accent)" stroke-width="3" points="${xy.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')}"/>
    ${xy.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="var(--accent)"/>`).join('')}
    <text x="${first[0]}" y="${Math.max(13,first[1]-9)}" fill="var(--muted)" font-size="12" text-anchor="middle">${esc(pts[0].weight)}</text>
    <text x="${last[0]}" y="${Math.max(13,last[1]-9)}" fill="var(--muted)" font-size="12" text-anchor="middle">${esc(pts[pts.length-1].weight)}</text>
  </svg><p class="muted">${esc(pts[0].date)} ${esc(pts[0].weight)}kg → ${esc(pts[pts.length-1].date)} ${esc(pts[pts.length-1].weight)}kg</p>`;
}
function viewDiary(){
  const st=weeklyStats(records,today());
  const sorted=[...records].sort((a,b)=>a.date<b.date?1:-1);
  const partChips=Object.entries(st.parts).sort((a,b)=>b[1]-a[1])
    .map(([p,c])=>`<span class="tag"><b>${esc(p)}</b> ${c}회</span>`).join('');
  const editing=editingId && records.some(r=>r.id===editingId);
  if(editingId && !editing) editingId=null;
  return `<div class="stat-grid">
    <div class="stat"><b>${st.days}일</b><span>최근 7일 운동일</span></div>
    <div class="stat"><b>${st.count}개</b><span>최근 7일 운동</span></div>
    <div class="stat"><b>${st.sets}세트</b><span>최근 7일 세트</span></div></div>
  ${partChips?`<div class="tags" aria-label="최근 7일 부위별 횟수">${partChips}</div>`:''}
  <section class="card"><h3>체중 그래프</h3>${chart()}</section>
  <section class="card"><h3>${editing?'기록 수정':'기록 추가'}</h3>
    <label>날짜<input id="r-date" type="date" max="${today()}" value="${today()}"></label>
    <label>운동 이름<input id="r-name" placeholder="예: 벤치프레스"></label>
    <div class="row"><label>부위<select id="r-part">${PARTS.map(p=>`<option>${p}</option>`).join('')}</select></label>
    <label>세트<input id="r-sets" type="number" value="3" min="1" max="50"></label>
    <label>체중(kg)<input id="r-weight" type="number" step="0.1" min="10" max="400" placeholder="선택"></label></div>
    <button id="r-add" class="on" style="width:100%;margin-top:12px">${editing?'수정 저장':'기록 추가'}</button>
    ${editing?'<button id="r-cancel" style="width:100%;margin-top:8px">수정 취소</button>':''}
    <p class="muted" id="r-msg" aria-live="polite"></p></section>
  <section class="card"><h3>기록 목록 (${records.length}개)</h3>
    ${sorted.length?sorted.map(r=>`<div class="row" style="border-bottom:1px solid var(--border);padding:8px 0">
      <span style="flex:2 1 160px"><b>${esc(r.date)}</b> ${esc(r.name)} <span class="muted">${esc(r.part||'')} ${r.sets?esc(r.sets)+'세트':''} ${r.weight?esc(r.weight)+'kg':''}</span></span>
      <button data-edit="${esc(r.id)}" style="flex:0 0 auto">수정</button>
      <button data-del="${esc(r.id)}" class="danger" style="flex:0 0 auto">삭제</button></div>`).join(''):'<p class="muted">아직 기록이 없어요.</p>'}
    <button id="export" style="width:100%;margin-top:12px">기록 JSON 내보내기</button>
    <label>내보낸 JSON 가져오기<input id="import" type="file" accept="application/json,.json"></label>
    <p class="muted" id="import-msg" aria-live="polite">가져오면 지금 기록과 합쳐지고, 같은 기록은 가져온 값으로 바뀝니다.</p></section>`;
}
function viewProfile(){
  const sel=(id,arr,v)=>`<select id="${id}">${arr.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('')}</select>`;
  return `<section class="card"><h2>프로필</h2><p class="muted">추천운동과 단백질·BMI 계산에 쓰입니다. 이 기기에만 저장됩니다.</p>
  <label>성별${sel('p-sex',['남성','여성'],profile.sex)}</label>
  <div class="row"><label>체중(kg)<input id="p-weight" type="number" step="0.1" min="10" max="400" value="${esc(profile.weight)}"></label>
  <label>키(cm)<input id="p-height" type="number" min="80" max="250" value="${esc(profile.height)}"></label>
  <label>나이<input id="p-age" type="number" min="5" max="120" value="${esc(profile.age)}"></label></div>
  <label>목표${sel('p-goal',['근육','체지방','체력'],profile.goal)}</label>
  <label>운동 경력${sel('p-level',['초급','중급','고급'],profile.level)}</label>
  <label>기구 유무${sel('p-equip',['기구','맨몸'],profile.equip)}</label>
  <button id="p-save" class="on" style="width:100%;margin-top:14px">저장</button>
  <p class="muted" id="p-msg" aria-live="polite"></p></section>`;
}
function render(){
  document.querySelectorAll('#tabs button').forEach(b=>{
    b.classList.toggle('on',b.dataset.tab===tab);
    b.setAttribute('aria-pressed',b.dataset.tab===tab?'true':'false');
  });
  const ac=document.querySelector('.anim-controls');
  if(ac) ac.style.display=['today','parts','sports'].includes(tab)?'':'none';
  $('#view').innerHTML={today:viewToday,parts:viewParts,knowledge:viewKnowledge,sports:viewSports,diary:viewDiary,profile:viewProfile}[tab]();
  bind(); initAnims($('#view')); animateChart();
}
function validWeightInput(el){
  const w=parseFloat(el.value);
  return Number.isFinite(w) && w>=RANGES.weight[0] && w<=RANGES.weight[1] ? w : null;
}
function fillEditingAfterRender(){
  const r=records.find(x=>x.id===editingId); if(!r||!$('#r-date')) return;
  $('#r-date').value=r.date; $('#r-name').value=r.name; $('#r-part').value=r.part||'가슴';
  $('#r-sets').value=r.sets||3; $('#r-weight').value=r.weight||'';
}
function bind(){
  document.querySelectorAll('[data-done]').forEach(cb=>cb.addEventListener('change',()=>{
    const id=todayRecordId(today(),cb.dataset.done);
    if(cb.checked){
      const wEl=$('#today-weight');
      const w=wEl?validWeightInput(wEl):null;
      records=addRecord(records,{id,date:today(),name:cb.dataset.done,part:cb.dataset.part,sets:+cb.dataset.sets,weight:w??undefined});
    } else records=removeRecord(records,id);
    if(!save()){ const m=$('#weight-msg'); if(m) m.textContent=SAVE_FAIL; }
    const card=cb.closest('.card'); if(card) card.classList.toggle('done',cb.checked);
  }));
  const ws=$('#weight-save');
  if(ws) ws.onclick=()=>{
    const w=validWeightInput($('#today-weight'));
    if(w===null){ $('#weight-msg').textContent='체중은 10~400kg 사이 숫자로 적어 주세요.'; $('#today-weight').focus(); return; }
    records=addRecord(records,{id:'weight-'+today(),date:today(),name:'체중 기록',part:'',sets:0,weight:w,kind:'weight'});
    profile={...profile,weight:w};
    const okSave=save();
    render(); /* 상단 프로필 요약의 체중까지 새 값으로 맞춘다 */
    const m=$('#weight-msg');
    if(m) m.textContent=okSave?'체중 '+w+'kg을 기록했어요.':'기록은 됐지만 '+SAVE_FAIL;
  };
  const fq=$('#f-q');
  if(fq){
    /* 검색 칸 자체는 다시 그리지 않는다. 다시 그리면 한글 조합 중인 글자가 끊긴다. */
    const refresh=()=>{ $('#parts-list').innerHTML=partsListHtml(); initAnims($('#parts-list')); };
    fq.addEventListener('input',()=>{ filters.q=fq.value; refresh(); });
    $('#f-part').onchange=e=>{filters.part=e.target.value;refresh();};
    $('#f-equip').onchange=e=>{filters.equip=e.target.value;refresh();};
    $('#f-level').onchange=e=>{filters.level=e.target.value;refresh();};
  }
  const b3=$('#big3');
  if(b3) b3.addEventListener('input',()=>{
    if(!b3.value){ $('#big3-out').textContent=''; return; }
    const level=big3Level(profile.sex,profile.weight,+b3.value);
    $('#big3-out').textContent=level?('내 수준: '+level+(+b3.value>=500?' · 3대 500 달성!':''))
      :'3대 합계는 1~2000kg 사이 숫자로 적어 주세요.';
  });
  const add=$('#r-add');
  if(add) add.onclick=()=>{
    const msg=$('#r-msg');
    const name=$('#r-name').value.trim();
    const date=$('#r-date').value;
    const sets=+$('#r-sets').value;
    const wRaw=$('#r-weight').value;
    const weight=wRaw===''?undefined:validWeightInput($('#r-weight'));
    if(!name){ msg.textContent='운동 이름을 적어 주세요.'; $('#r-name').focus(); return; }
    if(!isValidDateStr(date)){ msg.textContent='날짜를 골라 주세요.'; $('#r-date').focus(); return; }
    if(date>today()){ msg.textContent='미래 날짜로는 기록할 수 없어요.'; $('#r-date').focus(); return; }
    const editingWeight=editingId&&records.some(r=>r.id===editingId&&r.kind==='weight');
    if(!editingWeight&&(!Number.isInteger(sets)||sets<1||sets>50)){ msg.textContent='세트는 1~50 사이 숫자로 적어 주세요.'; $('#r-sets').focus(); return; }
    if(weight===null){ msg.textContent='체중은 비워 두거나 10~400kg 사이로 적어 주세요.'; $('#r-weight').focus(); return; }
    if(editingWeight&&weight===undefined){ msg.textContent='체중 기록은 체중을 적어야 해요. 지우려면 목록에서 삭제하세요.'; $('#r-weight').focus(); return; }
    const before=editingId?records.find(r=>r.id===editingId):null;
    const rec=before&&before.kind==='weight'
      ? {date,name,part:'',sets:0,weight,kind:'weight'}
      : {date,name,part:$('#r-part').value,sets,weight};
    records = editingId ? updateRecord(records,editingId,rec)
      : addRecord(records,{...rec,id:Date.now()+'-'+name});
    editingId=null;
    const okSave=save(); render();
    if(!okSave){ const m=$('#r-msg'); if(m) m.textContent=SAVE_FAIL; }
  };
  const cancel=$('#r-cancel');
  if(cancel) cancel.onclick=()=>{ editingId=null; render(); };
  document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{
    const r=records.find(x=>x.id===b.dataset.edit); if(!r) return;
    editingId=r.id; render(); fillEditingAfterRender();
    $('#r-name').focus();
  });
  document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{
    const r=records.find(x=>x.id===b.dataset.del);
    if(r && !confirm(r.date+' '+r.name+' 기록을 지울까요?')) return;
    if(editingId===b.dataset.del) editingId=null;
    records=removeRecord(records,b.dataset.del);
    const okSave=save(); render(); fillEditingAfterRender();
    if(!okSave){ const m=$('#r-msg'); if(m) m.textContent=SAVE_FAIL; }
  });
  const ex=$('#export');
  if(ex) ex.onclick=()=>{
    const blob=new Blob([JSON.stringify({profile,records},null,2)],{type:'application/json'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
    a.download='health-diary-'+today()+'.json'; a.click(); URL.revokeObjectURL(a.href);
  };
  const imp=$('#import');
  if(imp) imp.onchange=()=>{
    const file=imp.files&&imp.files[0]; if(!file) return;
    file.text().then(text=>{
      try{
        const data=parseImport(text,profile);
        records=mergeRecords(records,data.records);
        if(data.profile){ profile=data.profile; animState.sex=sexOfProfile(profile.sex); syncAnimControls(); }
        const okSave=save(); render(); fillEditingAfterRender();
        const m=$('#import-msg');
        if(m) m.textContent='기록 '+data.records.length+'개를 가져왔어요. 지금 기록은 모두 '+records.length+'개입니다.'
          +(okSave?'':' '+SAVE_FAIL);
      }catch(e){
        $('#import-msg').textContent=e.message+' 지금 기록은 그대로예요.';
      }
    }).catch(()=>{ $('#import-msg').textContent='파일을 읽지 못했어요. 지금 기록은 그대로예요.'; })
      .finally(()=>{ imp.value=''; }); /* 같은 파일을 다시 골라도 동작하게 */
  };
  const ps=$('#p-save');
  if(ps) ps.onclick=()=>{
    const weight=validWeightInput($('#p-weight'));
    const height=parseFloat($('#p-height').value);
    const age=parseFloat($('#p-age').value);
    const bad=(el,text)=>{ $('#p-msg').textContent=text; el.focus(); };
    if(weight===null) return bad($('#p-weight'),'체중은 10~400kg 사이 숫자로 적어 주세요.');
    if(!Number.isFinite(height)||height<RANGES.height[0]||height>RANGES.height[1])
      return bad($('#p-height'),'키는 80~250cm 사이 숫자로 적어 주세요.');
    if(!Number.isInteger(age)||age<RANGES.age[0]||age>RANGES.age[1])
      return bad($('#p-age'),'나이는 5~120 사이 숫자로 적어 주세요.');
    profile={sex:$('#p-sex').value,weight,height,age,
      goal:$('#p-goal').value,level:$('#p-level').value,equip:$('#p-equip').value};
    setAnimSex(sexOfProfile(profile.sex));
    $('#p-msg').textContent=save()?'저장했어요. 오늘 추천운동에 반영됩니다.':'이 기기에 저장하지 못했어요.';
  };
}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;editingId=null;render();window.scrollTo(0,0);});
function setTheme(light,saveIt){
  document.documentElement.dataset.theme=light?'light':'dark';
  $('#theme').textContent=light?'어둡게':'밝게';
  $('#theme').setAttribute('aria-label',light?'어두운 화면으로 바꾸기':'밝은 화면으로 바꾸기');
  if(saveIt) try{localStorage.setItem('health-theme',light?'light':'dark')}catch(e){}
  if(typeof anat!=='undefined'&&anat.scene&&anat.three){
    anat.scene.background=new anat.three.THREE.Color(light?0xe8e6e1:0x222428);
    if(typeof kickAnat==='function') kickAnat();
  }
}
$('#theme').onclick=()=>setTheme(document.documentElement.dataset.theme!=='light',true);
setTheme(document.documentElement.dataset.theme==='light',false);
/* --- 실루엣 애니메이션 엔진: 보이는 것만, 한 개의 rAF로 --- */
const animState={playing:!window.matchMedia('(prefers-reduced-motion: reduce)').matches,speed:1,repeat:true,
  sex:sexOfProfile(profile.sex)};
let animEls=[],animObserver=null,animRaf=null,animStart=null,animPhase=0,animLast=null;
function drawAnim(el,phase){
  const pattern=el.dataset.pattern, prop=el.dataset.prop;
  const pose=poseAt(pattern,phase);
  /* 2차 움직임: 포니테일은 동작 속도에 늦게 따라 흔들리고, 호흡은 한 번의 반복에 한 번 */
  const k=phaseK(phase,pattern);
  const kPrev=phaseK(phase-0.03,pattern);
  const sway=Math.max(-1,Math.min(1,(kPrev-k)*7+Math.sin(phase*Math.PI*2-0.9)*0.35));
  const breath=pose._breath!==undefined?pose._breath:Math.sin(phase*Math.PI*2);
  const geo=figureGeometry(pose,animState.sex,overlayPartFor(pattern,el.dataset.part),sway,breath,{activation:k});
  el.dataset.sex=animState.sex;
  el.querySelectorAll('[data-fig]').forEach(p=>{
    const d=geo[p.dataset.fig];
    if(typeof d==='string') p.setAttribute('d',d);
  });
  el.querySelectorAll('[data-figc]').forEach(c=>{
    const g=geo[c.dataset.figc];
    if(g){c.setAttribute('cx',g.cx);c.setAttribute('cy',g.cy);c.setAttribute('r',g.r);}
  });
  el.querySelectorAll('[data-fige]').forEach(c=>{
    const g=geo[c.dataset.fige];
    if(g){c.setAttribute('cx',g.cx);c.setAttribute('cy',g.cy);
      c.setAttribute('rx',g.rx);c.setAttribute('ry',g.ry);
      if(g.opacity!==undefined)c.setAttribute('opacity',g.opacity);}
  });
  const mv=el.querySelector('.prop-move');
  if(mv){const anchor=propAnchor(pattern,pose,prop);
    mv.setAttribute('transform',`translate(${anchor[0]} ${anchor[1]})`);}
  const mv2=el.querySelector('.prop-move2');
  if(mv2)mv2.setAttribute('transform',`translate(${pose.wr2[0]} ${pose.wr2[1]})`);
  const cable=el.querySelector('.cable-line');
  if(cable){const o=cableOrigin(pattern,prop);
    const end=pattern==='fly'?pose.wr:propAnchor(pattern,pose,prop);
    cable.setAttribute('d',`M${o[0]} ${o[1]} L${end[0]} ${end[1]}`);}
  const cable2=el.querySelector('.cable-line2');
  if(cable2){const o=cableOrigin2(pattern,prop);
    cable2.setAttribute('d',`M${o[0]} ${o[1]} L${pose.wr2[0]} ${pose.wr2[1]}`);}
}
function redrawAllAnims(){ for(const el of animEls) drawAnim(el,animState.playing?animPhase:0.35); }
function animLoop(ts){
  animRaf=null;
  if(animLast===null)animLast=ts;
  const dt=Math.min(100,ts-animLast); animLast=ts;
  if(animState.playing){
    animPhase+=dt/2200*animState.speed;
    if(animPhase>=1){ if(animState.repeat)animPhase%=1; else {animPhase=1;animState.playing=false;syncAnimControls();} }
  }
  let any=false;
  for(const el of animEls){ if(el._visible&&!el._paused){drawAnim(el,animPhase);any=true;} }
  if(animState.playing&&any) animRaf=requestAnimationFrame(animLoop);
}
function kickAnims(){ if(!animRaf&&animState.playing){animLast=null;animRaf=requestAnimationFrame(animLoop);} }
function initAnims(root){
  if(!root)return;
  if(animObserver)animObserver.disconnect();
  animEls=[...document.querySelectorAll('.anim')];
  animObserver=new IntersectionObserver(es=>{
    for(const e of es)e.target._visible=e.isIntersecting;
    kickAnims();
  },{rootMargin:'80px'});
  for(const el of animEls){
    el._visible=false; el._paused=false;
    drawAnim(el,animState.playing?animPhase:0.35);
    el.title='눌러서 자세와 해부 모형 보기';
    el.onclick=()=>{
      if(el.closest('#anat-modal'))return; /* 모달 안 실루엣은 다시 열지 않는다 */
      const label=(el.querySelector('svg')||{}).getAttribute
        ? el.querySelector('svg').getAttribute('aria-label').replace(/ 애니메이션$/,'') : '운동 동작';
      openAnatomy(el.dataset.pattern,el.dataset.prop,el.dataset.part,label);
    };
    el.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();el.onclick();}
    };
    animObserver.observe(el);
  }
  kickAnims();
}
function animateChart(){
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const line=document.querySelector('.chart-line'); if(!line)return;
  try{const len=line.getTotalLength();
    line.style.strokeDasharray=len; line.style.strokeDashoffset=len;
    requestAnimationFrame(()=>{line.style.transition='stroke-dashoffset .9s ease';line.style.strokeDashoffset='0';});
  }catch(e){}
}
function syncAnimControls(){
  const b=$('#anim-play'); if(!b)return;
  b.textContent=animState.playing?'애니메이션 멈추기':'애니메이션 재생';
  b.setAttribute('aria-pressed',animState.playing?'true':'false');
  $('#anim-repeat').textContent=animState.repeat?'반복 켜짐':'반복 꺼짐';
  const male=$('#anim-male'), female=$('#anim-female');
  if(male&&female){
    male.classList.toggle('on',animState.sex==='male');
    female.classList.toggle('on',animState.sex==='female');
    male.setAttribute('aria-pressed',animState.sex==='male'?'true':'false');
    female.setAttribute('aria-pressed',animState.sex==='female'?'true':'false');
  }
}
function setAnimSex(sex){
  animState.sex=sex==='female'?'female':'male';
  syncAnimControls(); redrawAllAnims();
}
function bindAnimControls(){
  const b=$('#anim-play'); if(!b)return;
  b.onclick=()=>{animState.playing=!animState.playing;
    if(animState.playing&&animPhase>=1)animPhase=0;
    syncAnimControls(); kickAnims();
    if(!animState.playing)for(const el of animEls)drawAnim(el,animPhase);};
  $('#anim-speed').onchange=e=>{animState.speed=parseFloat(e.target.value)||1;kickAnims();};
  $('#anim-repeat').onclick=()=>{animState.repeat=!animState.repeat;syncAnimControls();};
  const male=$('#anim-male'), female=$('#anim-female');
  if(male) male.onclick=()=>setAnimSex('male');
  if(female) female.onclick=()=>setAnimSex('female');
  syncAnimControls();
}

bindAnimControls();
bindAnatomy();
const anatCredit=$('#anat-credit'); if(anatCredit)anatCredit.textContent=MODEL_CREDIT;
render();
