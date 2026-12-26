"use strict";
const assert=require("assert");
const fs=require("fs");
const path=require("path");
const root=path.join(__dirname,"..");
const data=require(path.join(root,"data.js"));
const app=require(path.join(root,"app.js"));
let passed=0;
function test(name,fn){ fn(); passed++; console.log("ok - "+name); }
// 고정 난수
function rng(seed){ let s=seed; return ()=>{ s=(s*1103515245+12345)%2147483648; return s/2147483648; }; }

test("긴 글 8편 이상, 명문장 60개 이상",()=>{
  assert.ok(data.works.length>=8, "works="+data.works.length);
  assert.ok(data.sentences.filter(s=>s.type==="quote").length>=60);
  for(const w of data.works){
    assert.ok(data.sentences.filter(s=>s.workId===w.id).length>=5, w.id+" 문장 수 부족");
  }
});
test("모든 문장에 영어·한국어·단어설명·출처·배경 존재, id 중복 없음",()=>{
  const ids=new Set();
  for(const s of data.sentences){
    assert.ok(s.id && !ids.has(s.id), "id 중복 "+s.id); ids.add(s.id);
    assert.ok(s.english.trim().length>3, s.id+" english");
    assert.ok(/[가-힣]/.test(s.korean), s.id+" korean");
    assert.ok(Array.isArray(s.vocab)&&s.vocab.length>=1&&s.vocab.every(v=>v.term&&v.meaning), s.id+" vocab");
    assert.ok(s.source.trim()&&s.background.trim(), s.id+" source/background");
    assert.ok(s.type==="speech"||s.type==="quote");
    assert.ok(Number.isInteger(s.order)&&s.order>=1);
  }
});
test("게티즈버그 핵심 문장 포함 (전문 10문장)",()=>{
  const g=data.sentences.filter(s=>s.workId==="gettysburg");
  assert.strictEqual(g.length,10);
  const joined=g.map(s=>s.english).join(" ");
  assert.ok(joined.includes("Four score and seven years ago"));
  assert.ok(joined.includes("government of the people, by the people, for the people, shall not perish from the earth"));
  assert.ok(joined.includes("all men are created equal"));
});
test("독립선언서·케네디 핵심 문장 포함",()=>{
  const joined=data.sentences.map(s=>s.english).join(" ");
  assert.ok(joined.includes("We hold these truths to be self-evident"));
  assert.ok(joined.includes("ask not what your country can do for you"));
  assert.ok(joined.includes("the only thing we have to fear is fear itself"));
  assert.ok(joined.includes("we shall never surrender"));
});
test("검색: 영어·한국어·출처·단어",()=>{
  assert.ok(app.searchSentences(data.sentences,data.works,"liberty").length>=2);
  assert.ok(app.searchSentences(data.sentences,data.works,"자유").length>=3);
  assert.ok(app.searchSentences(data.sentences,data.works,"링컨").length>=10);
  assert.ok(app.searchSentences(data.sentences,data.works,"shepherd").length>=1);
  assert.strictEqual(app.searchSentences(data.sentences,data.works,"없는검색어xyz").length,0);
  assert.strictEqual(app.searchSentences(data.sentences,data.works,"").length,data.sentences.length);
});
test("필터: 종류·즐겨찾기·완료·미완료·틀린 것",()=>{
  const st=app.defaultState();
  st.done=[data.sentences[0].id]; st.fav=[data.sentences[1].id]; st.wrong={[data.sentences[2].id]:2};
  assert.ok(app.filterSentences(data.sentences,st,"speech").every(s=>s.type==="speech"));
  assert.ok(app.filterSentences(data.sentences,st,"quote").every(s=>s.type==="quote"));
  assert.strictEqual(app.filterSentences(data.sentences,st,"fav").length,1);
  assert.strictEqual(app.filterSentences(data.sentences,st,"done").length,1);
  assert.strictEqual(app.filterSentences(data.sentences,st,"todo").length,data.sentences.length-1);
  assert.strictEqual(app.filterSentences(data.sentences,st,"wrong").length,1);
});
test("뜻 맞히기 퀴즈: 보기 4개, 중복 없음, 정답 포함",()=>{
  for(let i=0;i<data.sentences.length;i+=7){
    const q=app.makeMeaningQuiz(data.sentences[i],data.sentences,rng(i+1));
    assert.strictEqual(q.choices.length,4);
    assert.strictEqual(new Set(q.choices.map(c=>c.text)).size,4);
    assert.ok(q.choices.some(c=>c.id===q.answerId));
  }
});
test("빈칸 퀴즈: 빈칸 존재, 보기 중복 없음, 정답 포함",()=>{
  let made=0;
  for(let i=0;i<data.sentences.length;i++){
    const q=app.makeBlankQuiz(data.sentences[i],data.sentences,rng(i+3));
    if(!q) continue; made++;
    assert.ok(q.prompt.includes("_____"));
    assert.strictEqual(new Set(q.choices.map(c=>c.text.toLowerCase())).size,q.choices.length);
    assert.ok(q.choices.some(c=>c.id===q.answerId));
    assert.ok(data.sentences[i].english.toLowerCase().includes(q.answerId.toLowerCase()));
  }
  assert.ok(made>=100,"빈칸 문제 가능 문장 "+made);
});
test("순서 퀴즈: 조각 3개 이상, 섞인 순서가 정답과 다름, 조각 집합 동일",()=>{
  let made=0;
  for(const s of data.sentences){
    const q=app.makeOrderQuiz(s,rng(s.order*13+s.english.length));
    if(!q) continue; made++;
    assert.ok(q.answer.length>=3);
    assert.deepStrictEqual(q.chunks.slice().sort(),q.answer.slice().sort());
    assert.notStrictEqual(q.chunks.join("|"),q.answer.join("|"));
  }
  assert.ok(made>=100,"순서 문제 가능 문장 "+made);
});
test("틀린 것 정책: 틀리면 쌓이고 맞히면 줄어 사라짐",()=>{
  let st=app.defaultState(); const id=data.sentences[0].id;
  st=app.applyQuizResult(st,id,false); assert.strictEqual(st.wrong[id],1);
  st=app.applyQuizResult(st,id,false); assert.strictEqual(st.wrong[id],2);
  st=app.applyQuizResult(st,id,true); assert.strictEqual(st.wrong[id],1);
  st=app.applyQuizResult(st,id,true); assert.strictEqual(st.wrong[id],undefined);
  st=app.applyQuizResult(st,id,true); assert.strictEqual(st.wrong[id],undefined);
});
test("저장 정리: 깨진 값·없는 id·범위 밖 속도 제거",()=>{
  const st=app.sanitizeState({done:["gettysburg-1","없는id",42,"gettysburg-1"],fav:"x",
    wrong:{"gettysburg-2":3,"없는id":5,"quote-1":-2,"quote-2":"abc"},theme:"neon",rate:99,lastId:"없는id",showKorean:"yes"});
  assert.deepStrictEqual(st.done,["gettysburg-1"]);
  assert.deepStrictEqual(st.fav,[]);
  assert.deepStrictEqual(st.wrong,{"gettysburg-2":3});
  assert.strictEqual(st.theme,"light");
  assert.strictEqual(st.rate,1.5);
  assert.strictEqual(st.lastId,null);
  assert.deepStrictEqual(app.sanitizeState(null),app.defaultState());
  assert.deepStrictEqual(app.sanitizeState("깨진값"),app.defaultState());
});
test("백업 왕복과 다른 앱 백업 거부",()=>{
  const st=app.defaultState();
  st.done=["gettysburg-1"]; st.fav=["quote-1"]; st.wrong={"quote-2":2}; st.theme="dark"; st.rate=0.75;
  const text=app.makeBackup(st);
  const back=app.parseBackup(text);
  assert.ok(back.ok);
  assert.deepStrictEqual(back.state.done,st.done);
  assert.deepStrictEqual(back.state.wrong,st.wrong);
  assert.strictEqual(back.state.theme,"dark");
  assert.strictEqual(app.parseBackup(JSON.stringify({app:"other-app",state:{}})).ok,false);
  assert.strictEqual(app.parseBackup("JSON 아님").ok,false);
  assert.strictEqual(app.parseBackup(JSON.stringify({app:"famous-english"})).ok,false);
});
test("오늘의 문장은 날짜가 같으면 같다",()=>{
  const d=new Date(2026,11,26);
  assert.strictEqual(app.todaySentence(data.sentences,d).id,app.todaySentence(data.sentences,d).id);
});
test("자산 버전과 금지 장식 검사",()=>{
  const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
  const css=fs.readFileSync(path.join(root,"styles.css"),"utf8");
  assert.ok(html.includes("styles.css?v=")&&html.includes("data.js?v=")&&html.includes("app.js?v="));
  for(const banned of ["linear-gradient","radial-gradient","backdrop-filter","box-shadow","text-shadow","@keyframes","animation:"]){
    assert.ok(!css.includes(banned),"금지 장식 발견: "+banned);
  }
  assert.ok(!/[\u{1F300}-\u{1FAFF}]/u.test(html),"이모지 아이콘 금지");
});
console.log("\n"+passed+"개 테스트 통과 (긴 글 "+data.works.length+"편, 전체 "+data.sentences.length+
  "문장, 명문장 "+data.sentences.filter(s=>s.type==="quote").length+"개)");
