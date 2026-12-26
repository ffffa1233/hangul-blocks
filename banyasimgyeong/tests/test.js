'use strict';
const assert = require('assert');
const BANYA = require('../data.js');
global.BANYA = BANYA;
global.localStorage = {getItem:()=>null, setItem:()=>{}};
const app = require('../app.js');
let n = 0;
function ok(cond, msg){ assert(cond, msg); n++; }

/* 원문 정확성: 한국 절 독송본, 본문 260자 */
const EXPECTED_BODY = '觀自在菩薩行深般若波羅蜜多時照見五蘊皆空度一切苦厄舍利子色不異空空不異色色卽是空空卽是色受想行識亦復如是舍利子是諸法空相不生不滅不垢不淨不增不減是故空中無色無受想行識無眼耳鼻舌身意無色聲香味觸法無眼界乃至無意識界無無明亦無無明盡乃至無老死亦無老死盡無苦集滅道無智亦無得以無所得故菩提薩陀依般若波羅密多故心無罣碍無罣碍故無有恐怖遠離顚倒夢想究竟涅槃三世諸佛依般若波羅密多故得阿耨多羅三藐三菩提故知般若波羅密多是大神呪是大明呪是無上呪是無等等呪能除一切苦眞實不虛故說般若波羅密多呪卽說呪曰揭諦揭諦波羅揭諦波羅僧揭諦菩提娑婆訶';
ok(app.BODY === EXPECTED_BODY, '본문이 기대 원문과 다름');
ok([...app.BODY].length === 260, '본문 260자');
ok(BANYA.title === '摩訶般若波羅蜜多心經', '제목');
ok(BANYA.phrases[0].h === BANYA.title, '첫 구절은 제목');
ok(BANYA.phrases.length === 42, '제목+41구절');

/* 훈음 전부 존재 */
const chars = new Set([...(BANYA.title + app.BODY)]);
for(const c of chars){
  ok(Array.isArray(BANYA.hun[c]) && BANYA.hun[c].length === 2, '훈음 없음: ' + c);
  ok(BANYA.hun[c][0].length >= 1 && BANYA.hun[c][1].length >= 1, '훈음 빈 값: ' + c);
}
for(const c of Object.keys(BANYA.hun)) ok(chars.has(c), '원문에 없는 글자 훈음: ' + c);

/* 구절마다 독음·뜻풀이 */
for(const p of BANYA.phrases){
  ok(p.r.length >= 2, '독음 없음: ' + p.h);
  ok(p.m.length >= 10, '뜻풀이 없음: ' + p.h);
}
ok(BANYA.terms.length >= 10, '용어 10개 이상');
for(const t of BANYA.terms) ok(t.name && t.hanja && t.desc.length >= 10, '용어 항목');

/* 진도·오늘의 구절 */
ok(app.doneCount({done:{0:true,1:true,5:true}}) === 3, 'doneCount');
ok(app.doneCount({done:{}}) === 0, 'doneCount 0');
const t1 = app.todayIndex(new Date(2026,11,26));
ok(t1 >= 1 && t1 < BANYA.phrases.length, 'todayIndex 범위');
ok(app.todayIndex(new Date(2026,11,26)) === t1, 'todayIndex 같은 날 같은 값');

/* 검색 */
ok(app.searchPhrases('').length === BANYA.phrases.length, '빈 검색 전체');
ok(app.searchPhrases('色卽是空').includes(8), '한자 검색');
ok(app.searchPhrases('색즉시공').includes(8), '독음 검색');
ok(app.searchPhrases('지혜').length >= 3, '뜻 검색');
ok(app.searchPhrases('없는말xyz').length === 0, '없는 검색');

/* 가리기 */
ok(app.blankMask('色卽是空',0).every(v=>!v), 'level0 다 보임');
ok(app.blankMask('色卽是空',3).every(v=>v), 'level3 전부 가림');
const m1 = app.blankMask('不生不滅不垢不淨',1);
ok(m1.filter(Boolean).length === 2, 'level1 4글자마다 1개');
const m2 = app.blankMask('不生不滅不垢不淨',2);
ok(m2.filter(Boolean).length === 4, 'level2 2글자마다 1개');

/* 퀴즈 보기 */
let seed = 42;
const rand = ()=>{ seed = (seed*1103515245+12345)%2147483648; return seed/2147483648; };
for(let i=0;i<200;i++){
  const pos = Math.floor(rand()*(app.BODY.length-1));
  const q = app.nextCharChoices(pos, rand);
  ok(q.answer === app.BODY[pos+1], '다음 글자 정답');
  ok(q.choices.length === 4 && new Set(q.choices).size === 4, '보기 4개 중복 없음');
  ok(q.choices.includes(q.answer), '보기에 정답 포함');
}
for(const ch of Object.keys(BANYA.hun)){
  const q = app.hunChoices(ch, rand);
  ok(q.answer === BANYA.hun[ch].join(' '), '훈음 정답: ' + ch);
  ok(q.choices.length === 4 && new Set(q.choices).size === 4, '훈음 보기 4개: ' + ch);
}

/* 백업 검증 */
ok(app.validateBackup(null) === null, '백업 null');
ok(app.validateBackup({app:'other',state:{}}) === null, '다른 앱 백업 거부');
const restored = app.validateBackup({app:'banyasimgyeong',state:{done:{1:true},fav:{2:true},last:999,theme:'dark',quiz:{right:3,wrong:1}}});
ok(restored && restored.done[1] && restored.fav[2], '백업 복원');
ok(restored.last === BANYA.phrases.length-1, 'last 범위 제한');
ok(restored.theme === 'dark' && restored.quiz.right === 3, '백업 테마·퀴즈');

console.log('통과:', n, '개');
