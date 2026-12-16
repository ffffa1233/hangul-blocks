import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const css = readFileSync(join(root, 'styles.css'), 'utf8');
const app = readFileSync(join(root, 'app.js'), 'utf8');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('hidden 속성이 display:flex에 덮이지 않는다 (화면 전환)', () => {
  assert.match(css, /\[hidden\]\{display:none!important\}/);
  assert.match(html, /id="game" class="game" hidden/);
});

test('시작하기: 홈 숨기고 게임 표시 + 출발 오버레이', () => {
  assert.match(app, /\$\('home'\)\.hidden = true/);
  assert.match(app, /game\.hidden = false/);
  assert.match(app, /startOverlay/);
  assert.match(html, /id="startOverlay"[^>]*hidden/);
  assert.match(html, /출발!/);
  assert.match(css, /\.game\.enter\{animation:screen-in/);
});

test('홈 버튼: 게임 숨기고 홈 표시', () => {
  assert.match(app, /\$\('game'\)\.hidden = true/);
  assert.match(app, /home\.hidden = false/);
});

test('벽 경보: 자취를 지우지 않고 벽 앞에서 멈춘다', () => {
  const alarmFn = app.slice(app.indexOf('function triggerAlarm'), app.indexOf('function complete'));
  assert.ok(alarmFn.length > 0);
  assert.doesNotMatch(alarmFn, /state\.trail = \[\]/);
  assert.doesNotMatch(alarmFn, /다시 출발|출발점에서 다시/);
  assert.match(alarmFn, /state\.trail\.push\(safePoint\)/);
  assert.match(app, /safePointBefore\(last, \{ x: hit\.x, y: hit\.y \}\)/);
  assert.match(html, /벽에 닿았어요! 손을 떼고 이어서 그어요/);
});

test('경보 쿨다운: 연속 접촉 시 소리/횟수 반복 없음', () => {
  assert.match(app, /alarmCooldownUntil/);
  const alarmFn = app.slice(app.indexOf('function triggerAlarm'), app.indexOf('function complete'));
  const cooldownCheck = alarmFn.indexOf('now < state.alarmCooldownUntil');
  const countUp = alarmFn.indexOf('state.alarms++');
  assert.ok(cooldownCheck >= 0 && countUp > cooldownCheck);
});

test('되돌아가기: 왔던 길로 돌아가면 자취가 줄어든다', () => {
  assert.match(app, /state\.trail\.length = j \+ 1/);
});

test('자산 버전이 일관되게 범프됐다', () => {
  const versions = [...html.matchAll(/\?v=([a-z0-9-]+)/g)].map(m => m[1]);
  assert.ok(versions.length >= 3);
  assert.ok(versions.every(v => v === versions[0]));
  assert.notStrictEqual(versions[0], 'maze20261216');
});

console.log(`\n${passed} passed`);
