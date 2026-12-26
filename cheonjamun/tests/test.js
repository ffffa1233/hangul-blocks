'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const dir = path.join(__dirname, '..');

let pass = 0;
function ok(cond, msg){ assert(cond, msg); pass += 1; }

// data.js 로드
const window = {};
eval(fs.readFileSync(path.join(dir, 'data.js'), 'utf8').replace('window.CHEONJAMUN', 'window.CHEONJAMUN'));
const DATA = window.CHEONJAMUN;
const lines = DATA.lines;

ok(lines.length === 250, '250구');
ok(DATA.chapters.length === 10, '10장');
const allChars = lines.map(l => l.hanja).join('');
ok([...allChars].length === 1000, '1,000자');
ok(new Set([...allChars]).size === 1000, '중복 없음');
lines.forEach((l, i) => {
  ok(l.n === i + 1, '구 번호 순서 ' + l.n);
  ok([...l.hanja].length === 4, '4글자 ' + l.n);
  ok(l.reading && [...l.reading].length === 4, '독음 ' + l.n);
  ok(l.meaning && l.meaning.length >= 4, '뜻풀이 ' + l.n);
  ok(Array.isArray(l.hun) && l.hun.length === 4, '훈음 4개 ' + l.n);
  l.hun.forEach(h => ok(/^\S+( \S+)* \S$/.test(h) && h.includes(' '), '훈음 형식 ' + l.n + ' ' + h));
});
ok(lines[0].hanja === '天地玄黃' && lines[0].hun[0] === '하늘 천', '첫 구');
ok(lines[249].hanja === '焉哉乎也', '마지막 구');

const app = require(path.join(dir, 'app.js'));

// 장 구분
ok(app.chapterOf(1) === 0 && app.chapterOf(25) === 0, '1장 경계');
ok(app.chapterOf(26) === 1 && app.chapterOf(250) === 9, '장 경계');

// 검색
ok(app.searchLines(lines, '天地').length === 1, '한자 검색');
ok(app.searchLines(lines, '하늘 천').length >= 1, '훈음 검색');
ok(app.searchLines(lines, '천지현황')[0].n === 1, '독음 검색');
ok(app.searchLines(lines, '250')[0].n === 250, '번호 검색');
ok(app.searchLines(lines, '').length === 250, '빈 검색 전체');
ok(app.searchLines(lines, '없는검색어xyz').length === 0, '없는 검색');

// 글자 정보
const chars = app.charInfo(lines);
ok(chars.size === 1000, '글자 맵 1000');
ok(chars.get('天').hun === '하늘 천' && chars.get('天').lineNo === 1, '天 정보');

// 퀴즈 로직 (결정적 난수)
let seed = 42;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
for (const kind of ['hun', 'hanja', 'meaning', 'order']){
  for (let i = 0; i < 200; i++){
    const q = app.makeQuestion(lines, kind, rand);
    const line = app.lineByNo(lines, q.lineNo);
    ok(!!line, kind + ' 구 존재');
    if (kind === 'order'){
      ok(q.answer.join('') === line.hanja, '순서 정답=구');
      ok(q.tiles.slice().sort().join('') === [...line.hanja].sort().join(''), '타일=글자 집합');
    } else {
      ok(q.choices.length === 4, kind + ' 보기 4개');
      ok(new Set(q.choices).size === 4, kind + ' 보기 중복 없음');
      ok(q.choices.includes(q.answer), kind + ' 정답 포함');
      if (kind === 'hun') ok(line.hun.includes(q.answer) && [...line.hanja].includes(q.ch), '훈음 정답');
      if (kind === 'hanja') ok([...line.hanja].includes(q.answer), '한자 정답');
      if (kind === 'meaning') ok(q.answer === line.meaning, '뜻 정답');
    }
  }
}

// 저장/복원
const dirty = { done: [1, 2, 2, 999, 'x'], fav: [3, -1], wrong: { '天': 2, '天地': 5, '地': -1 }, last: 999, theme: 'blue' };
const clean = app.sanitizeState(dirty);
ok(JSON.stringify(clean.done) === '[1,2]', 'done 정리');
ok(JSON.stringify(clean.fav) === '[3]', 'fav 정리');
ok(clean.wrong['天'] === 2 && !clean.wrong['天地'] && !clean.wrong['地'], 'wrong 정리');
ok(clean.last === 1 && clean.theme === '', 'last/theme 기본값');
ok(JSON.stringify(app.sanitizeState(null)) === JSON.stringify(app.defaultState()), 'null 기본값');

const st = { done: [1, 5], fav: [9], wrong: { '玄': 3 }, last: 12, theme: 'dark' };
const round = app.importBackup(app.exportBackup(st));
ok(JSON.stringify(round) === JSON.stringify(st), '백업 왕복');
ok(app.importBackup('not json') === null, '깨진 백업 거부');
ok(app.importBackup('{"app":"other","state":{}}') === null, '다른 앱 백업 거부');

// 오늘의 구
const t1 = app.todayLineNo(new Date(2026, 11, 26), 250);
ok(t1 >= 1 && t1 <= 250, '오늘의 구 범위');
ok(app.todayLineNo(new Date(2026, 11, 27), 250) === (t1 % 250) + 1, '하루 지나면 다음 구');

// 파일 존재·자산 버전·금지 장식
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'styles.css'), 'utf8');
const js = fs.readFileSync(path.join(dir, 'app.js'), 'utf8');
ok(html.includes('cheonjamun1-20261226'), '자산 버전');
ok(!/linear-gradient|radial-gradient/.test(css), '그라데이션 없음');
ok(!/[\u{1F300}-\u{1FAFF}]/u.test(html + js), '이모지 없음');
ok(js.includes('localStorage'), 'localStorage 저장');
ok(js.includes('pointerdown') && js.includes('touch-action') === false, '캔버스 포인터');
ok(css.includes('touch-action:none'), '캔버스 스크롤 분리');

console.log('통과 ' + pass + '개');
