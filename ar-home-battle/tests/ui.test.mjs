import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('app.js가 참조하는 id가 전부 있다', () => {
  const ids = [...app.matchAll(/\$\('([A-Za-z]+)'\)/g)].map(m => m[1]);
  const listMatch = app.match(/\[([\s\S]*?)\]\.forEach\(function \(id\)/);
  const listed = [...listMatch[1].matchAll(/'([A-Za-z]+)'/g)].map(m => m[1]);
  for (const id of [...ids, ...listed]) {
    assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
  }
});

test('hidden 규칙과 color-scheme 선언', () => {
  assert.match(css, /\[hidden\]\{display:none!important\}/);
  assert.match(css, /color-scheme:dark/);
  assert.match(html, /name="color-scheme" content="dark"/);
});

test('카메라/데모/안전 안내/수동 판정이 있다', () => {
  assert.match(app, /getUserMedia/);
  assert.match(app, /facingMode/);
  assert.match(html, /카메라 없이 연습 화면/);
  assert.match(html, /얼굴을 겨누지 말고/);
  assert.match(html, /수동/);
  assert.match(html, /대문 페이지로/);
});

test('자산 버전이 붙어 있다', () => {
  assert.match(html, /styles\.css\?v=arworld20261219/);
  assert.match(html, /app\.js\?v=arworld20261219/);
  assert.match(html, /logic\.js\?v=arworld20261219/);
});


test('방향 고정 AR: 센서 권한/보정/드래그/화살표가 있다', () => {
  assert.match(app, /deviceorientation/);
  assert.match(app, /requestPermission/);
  assert.match(app, /orientationToView/);
  assert.match(app, /projectDrone/);
  assert.match(app, /drawIndicator/);
  assert.match(app, /pointermove/);
  assert.match(html, /현재 방향을 정면으로/);
  assert.match(html, /방향 센서 켜기/);
  assert.match(html, /몸을 돌려 둘레의 드론 찾기/);
});

console.log(`\n${passed} tests passed`);
