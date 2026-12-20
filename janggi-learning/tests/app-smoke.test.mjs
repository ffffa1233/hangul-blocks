// app.js 실행 스모크: 깨진 localStorage, 한수쉼, AI 생각 중 기권 경합
import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

class El {
  constructor(id) {
    this.id = id; this.handlers = {}; this.style = {}; this.dataset = {};
    this.classList = { toggle() {}, add() {}, remove() {} };
    this.children = []; this.textContent = ''; this.innerHTML = '';
    this.value = ''; this.disabled = false; this.hidden = false; this.scrollTop = 0; this.scrollHeight = 0;
  }
  addEventListener(ev, fn) { this.handlers[ev] = fn; }
  click() { if (this.handlers.click) this.handlers.click(); }
  querySelectorAll() { return []; }
  appendChild(c) { this.children.push(c); }
  scrollIntoView() {}
  setAttribute() {}
}
const els = new Map();
function el(id) { if (!els.has(id)) els.set(id, new El(id)); return els.get(id); }
el('arrangement').value = '마상마상';
el('hanArrangement').value = '상마상마';
el('difficulty').value = '1';

globalThis.window = globalThis;
globalThis.document = {
  getElementById: el,
  querySelectorAll: () => [],
  createElement: () => new El('')
};
// 깨진 저장값: 범위 밖·중복·문자열·없는 문제 키·false 값
const store = {
  'janggi-lessons': JSON.stringify([0, 0, 999, 'x', 1, -1, 1.5]),
  'janggi-solved': JSON.stringify({ 'basic-0': true, 'basic-999': true, junk: true, 'basic-1': false })
};
globalThis.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = v; }
};

require('../engine.js');
require('../data.js');
require('../problems.js');
require('../app.js');

const sleep = ms => new Promise(r => setTimeout(r, ms));
let passed = 0;
function check(name, cond) { assert.ok(cond, name); passed++; console.log('ok -', name); }

check('깨진 저장값이 진도 숫자를 망치지 않음', el('statLessons').textContent === '학습 2/20');
check('없는 문제 키는 세지 않음', el('statProblems').textContent === '문제 1/480');
check('용어 수 동적 표시', el('statTerms').textContent === '전문용어 31');
check('초기 상태는 초 차례', el('playStatus').textContent.includes('초(나) 차례'));
check('장군이 아니면 한수쉼 가능', el('pass').disabled === false);

// 한수쉼 -> AI 응수
el('pass').click();
check('한수쉼이 기보에 기록됨', el('moveList').innerHTML.includes('초 한수쉼'));
await sleep(400);
check('한수쉼 뒤 AI가 응수함', (el('moveList').innerHTML.match(/<li>/g) || []).length === 2);
check('AI 응수 뒤 다시 초 차례', el('playStatus').textContent.includes('초(나) 차례'));

// AI가 생각하는 사이 기권하면 예약된 AI 수가 두어지지 않는다
el('newGame').click();
el('pass').click();
el('resign').click();
await sleep(400);
check('기권 상태 유지', el('playStatus').textContent.includes('기권'));
check('기권 뒤 AI 수가 추가되지 않음', (el('moveList').innerHTML.match(/<li>/g) || []).length === 1);

// 기권 뒤 무르기로 되돌릴 수 있다
el('undo').click();
check('무르기 뒤 초 차례로 복귀', el('playStatus').textContent.includes('초(나) 차례'));
check('무르기 뒤 기보 비움', el('moveList').innerHTML === '');

console.log(passed + ' app smoke tests passed');
