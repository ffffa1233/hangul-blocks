'use strict';
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..');
global.window = {};
require(path.join(dir, 'data.js'));
const DATA = global.window.SAJASEONGEO;
const app = require(path.join(dir, 'app.js'));
let count = 0, fail = 0;
function ok(cond, msg){ count++; if (!cond){ fail++; console.error('FAIL', msg); } }

const items = DATA.items;
ok(items.length >= 200, '200개 이상: ' + items.length);
ok(new Set(items.map(x => x.hanja)).size === items.length, '중복 없음');
ok(new Set(items.map(x => x.n)).size === items.length, '번호 중복 없음');
items.forEach((x, i) => {
  ok(x.n === i + 1, '번호 순서 ' + x.n);
  ok([...x.hanja].length === 4, '4자 ' + x.hanja);
  ok(x.hun.length === 4 && x.hun.every(h => /.+ .+/.test(h)), '훈음 4개 ' + x.hanja);
  ok(x.reading.length >= 4, '독음 ' + x.hanja);
  ok(x.meaning.length >= 8, '뜻 ' + x.hanja);
  ok(x.example.includes(x.reading), '예문에 독음 포함 ' + x.hanja);
  ok(DATA.topics.includes(x.topic), '주제 ' + x.hanja);
});
// 대표 항목 확인
const byHanja = Object.fromEntries(items.map(x => [x.hanja, x]));
ok(byHanja['一石二鳥'] && byHanja['一石二鳥'].reading === '일석이조', '일석이조');
ok(byHanja['塞翁之馬'] && byHanja['塞翁之馬'].reading === '새옹지마', '새옹지마');
ok(byHanja['臥薪嘗膽'] && byHanja['臥薪嘗膽'].reading === '와신상담', '와신상담');
ok(byHanja['畫龍點睛'] && byHanja['畫龍點睛'].reading === '화룡점정', '화룡점정');

// 검색
ok(app.searchItems(items, '일석이조').some(x => x.hanja === '一石二鳥'), '독음 검색');
ok(app.searchItems(items, '一石').some(x => x.hanja === '一石二鳥'), '한자 검색');
ok(app.searchItems(items, '', '노력·공부').every(x => x.topic === '노력·공부'), '주제 필터');
ok(app.searchItems(items, '없는검색어xyz').length === 0, '없는 검색');

// 퀴즈 4종 x 200
let seed = 42;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
for (const kind of ['meaning', 'hanja', 'blank', 'hun']){
  for (let i = 0; i < 200; i++){
    const q = app.makeQuestion(items, kind, rand);
    ok(q.choices.length === 4, kind + ' 보기 4개');
    ok(new Set(q.choices).size === 4, kind + ' 보기 중복 없음');
    ok(q.choices.includes(q.answer), kind + ' 정답 포함');
    const it = app.itemByNo(items, q.no);
    if (kind === 'meaning') ok(q.answer === it.meaning && q.prompt === it.hanja, 'meaning 정답');
    if (kind === 'hanja') ok(q.answer === it.hanja, 'hanja 정답');
    if (kind === 'blank'){
      ok(q.prompt.includes('□') && [...it.hanja].includes(q.answer), 'blank 정답');
      const filled = q.prompt.replace('□', q.answer);
      ok(filled === it.hanja, 'blank 채우면 원문');
    }
    if (kind === 'hun') ok(it.hun.includes(q.answer), 'hun 정답');
  }
}

// 저장 정리·백업
const s = app.sanitizeState({ done: [1, 1, 99999, 'x'], fav: [2], wrong: { 3: 2, 99999: 1 }, last: 5, theme: 'dark' });
ok(JSON.stringify(s.done) === '[1]', 'done 정리');
ok(s.wrong[3] === 2 && !s.wrong[99999], 'wrong 정리');
ok(s.last === 5 && s.theme === 'dark', 'last/theme');
const backup = app.exportBackup(s);
ok(app.importBackup(backup).last === 5, '백업 왕복');
ok(app.importBackup('{"app":"cheonjamun","state":{}}') === null, '다른 앱 백업 거부');
ok(app.importBackup('깨진내용') === null, '깨진 백업 거부');
ok(app.todayNo(new Date(2026, 11, 26), items.length) >= 1, '오늘의 사자성어');

// 파일·자산 버전·금지 장식
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
ok(html.includes('sajaseongeo1-20261226'), '자산 버전');
const css = fs.readFileSync(path.join(dir, 'styles.css'), 'utf8');
ok(!/linear-gradient|radial-gradient/.test(css), '그라데이션 없음');
const js = fs.readFileSync(path.join(dir, 'app.js'), 'utf8');
ok(!/[\u{1F300}-\u{1FAFF}]/u.test(js + html), '이모지 없음');

console.log(`${count - fail}/${count} 통과`);
if (fail) process.exit(1);
