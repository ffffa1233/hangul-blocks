'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const Logic = require('../app.js');

let n = 0;
function ok(cond, msg){ assert.ok(cond, msg); n++; }
function eq(a, b, msg){ assert.strictEqual(a, b, msg); n++; }

/* 데이터 로드 */
const dataSrc = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8');
const sandbox = {};
new Function('exports', dataSrc + '\n;exports.DATA = SOKDAM_DATA;')(sandbox);
const DATA = sandbox.DATA;
ok(Array.isArray(DATA), '데이터 배열');
const pro = DATA.filter(it => it.type === 'proverb');
const max = DATA.filter(it => it.type === 'maxim');
ok(pro.length >= 200, `속담 200개 이상 (실제 ${pro.length})`);
ok(max.length >= 50, `격언 50개 이상 (실제 ${max.length})`);
eq(pro.length + max.length, DATA.length, '타입은 속담/격언뿐');

const ids = new Set(), texts = new Set();
for (const it of DATA){
  ok(it.id && !ids.has(it.id), `id 중복 없음: ${it.id}`); ids.add(it.id);
  const norm = it.text.replace(/\s+/g, '');
  ok(!texts.has(norm), `원문 중복 없음: ${it.text}`); texts.add(norm);
  ok(it.text.length >= 4, `원문 길이: ${it.text}`);
  ok(it.meaning && it.meaning.length >= 8, `뜻풀이 있음: ${it.text}`);
  ok(it.example && it.example.length >= 10, `예문 있음: ${it.text}`);
  ok(Logic.TOPICS.includes(it.topic), `주제 유효: ${it.text} / ${it.topic}`);
  if (it.type === 'maxim') ok(it.source && it.source.length >= 2, `격언 출처: ${it.text}`);
}
for (const t of Logic.TOPICS)
  ok(DATA.some(it => it.topic === t), `주제 ${t} 항목 있음`);

/* 오늘의 속담 */
for (let d = 0; d < 400; d++){
  const idx = Logic.todayIndex(DATA.length, new Date(2026, 0, 1 + d));
  ok(idx >= 0 && idx < DATA.length, '오늘 인덱스 범위');
}
eq(Logic.todayIndex(10, new Date(2026, 11, 26)),
   Logic.todayIndex(10, new Date(2026, 11, 26)), '같은 날 같은 항목');

/* 검색·필터 */
ok(Logic.searchItems(DATA, DATA[0].text.slice(0, 3)).length >= 1, '원문 검색');
eq(Logic.searchItems(DATA, '').length, DATA.length, '빈 검색 전체');
eq(Logic.searchItems(DATA, '존재하지않는검색어xyz').length, 0, '없는 검색 0개');
const f1 = Logic.filterItems(DATA, {type:'maxim', topic:'all', state:'all', query:'', done:{}, fav:{}});
eq(f1.length, max.length, '격언 필터');
const f2 = Logic.filterItems(DATA, {type:'all', topic:'노력', state:'all', query:'', done:{}, fav:{}});
ok(f2.length > 0 && f2.every(it => it.topic === '노력'), '주제 필터');
const doneMap = {}; doneMap[DATA[0].id] = true;
eq(Logic.filterItems(DATA, {type:'all', topic:'all', state:'done', query:'', done:doneMap, fav:{}}).length, 1, '공부한 것 필터');
eq(Logic.filterItems(DATA, {type:'all', topic:'all', state:'todo', query:'', done:doneMap, fav:{}}).length, DATA.length - 1, '아직 안 한 것 필터');

/* 빈칸 */
for (const it of pro){
  const b = Logic.blankWord(it.text);
  ok(b && b.shown.includes('＿＿') && it.text.includes(b.answer), `빈칸 생성: ${it.text}`);
}

/* 퀴즈 3종 */
let seed = 42;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
for (const kind of ['meaning', 'blank', 'situation']){
  for (let i = 0; i < 300; i++){
    const q = Logic.makeQuiz(DATA, kind, rand);
    ok(q, `${kind} 퀴즈 생성`);
    eq(q.choices.length, 4, `${kind} 보기 4개`);
    eq(new Set(q.choices).size, 4, `${kind} 보기 중복 없음`);
    ok(q.choices.includes(q.correct), `${kind} 정답 포함`);
    if (kind === 'meaning') eq(q.correct, q.item.meaning, '뜻 퀴즈 정답');
    if (kind === 'situation') eq(q.correct, q.item.text, '상황 퀴즈 정답');
    if (kind === 'blank'){
      eq(q.item.type, 'proverb', '빈칸은 속담만');
      ok(q.question.includes('＿＿'), '빈칸 표시');
    }
  }
}

/* 상태 정리·백업 */
const s = Logic.cleanState({done:{a:true, b:false}, fav:{c:1}, wrong:{d:2, e:-1, f:'x'},
  lastId:'p1', theme:'dark', quiz:{right:3, total:5}});
eq(Object.keys(s.done).length, 1, 'done 정리');
eq(s.wrong.d, 2, 'wrong 유지'); ok(!('e' in s.wrong) && !('f' in s.wrong), 'wrong 잘못된 값 제거');
eq(Logic.cleanState(null).quiz.total, 0, 'null 상태 기본값');
eq(Logic.cleanState('깨짐').lastId, null, '깨진 상태 기본값');
const backup = JSON.stringify({app:'sokdam', version:1, state:s});
eq(Logic.parseBackup(backup).quiz.right, 3, '백업 왕복');
eq(Logic.parseBackup(JSON.stringify({app:'cheonjamun', state:s})), null, '다른 앱 백업 거부');
eq(Logic.parseBackup('{깨진 json'), null, '깨진 백업 거부');
eq(Logic.parseBackup(''), null, '빈 백업 거부');

/* 파일·장식 검사 */
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
ok(html.includes('sokdam1-20261226'), '자산 버전');
ok(!/linear-gradient|radial-gradient/.test(css), '그라데이션 없음');
ok(!/[\u{1F300}-\u{1FAFF}]/u.test(html + app), '이모지 없음');
ok(app.includes('localStorage'), 'localStorage 저장');

console.log(`통과: ${n}개 검사 (속담 ${pro.length}개, 격언 ${max.length}개, 전체 ${DATA.length}개)`);
