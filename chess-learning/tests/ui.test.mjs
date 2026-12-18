import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const app = readFileSync(join(root, 'app.js'), 'utf8');
const css = readFileSync(join(root, 'styles.css'), 'utf8');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('app.js가 참조하는 모든 요소 id가 index.html에 있음', () => {
  const ids = new Set();
  for (const m of app.matchAll(/\$\('([A-Za-z0-9]+)'\)/g)) ids.add(m[1]);
  for (const id of ids) {
    assert.ok(html.includes(`id="${id}"`), `누락된 id: ${id}`);
  }
});

test('참조 파일 존재와 자산 버전', () => {
  for (const f of ['styles.css', 'engine.js', 'data.js', 'problems.js', 'app.js']) {
    assert.ok(existsSync(join(root, f)), f);
    assert.ok(html.includes(f + '?v='), f + ' 버전 쿼리');
  }
});

test('hidden 규칙과 색상 스킴 선언', () => {
  assert.ok(css.includes('[hidden] { display: none !important; }'));
  assert.ok(css.includes('color-scheme: light'));
  assert.ok(html.includes('name="color-scheme"'));
});

test('홈 버튼과 탭 4종', () => {
  assert.ok(html.includes('id="homeBtn"'));
  for (const tab of ['learn', 'problems', 'play', 'terms']) {
    assert.ok(html.includes(`data-tab="${tab}"`), tab);
    assert.ok(html.includes(`id="panel-${tab}"`), tab);
  }
});

test('이모지를 기물·아이콘으로 쓰지 않음 (유니코드 체스 기호만)', () => {
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}]/u;
  // ♚-♟(U+265A-265F)는 체스 기호라 허용, 그 외 이모지 금지
  const stripped = (html + app).replace(/[\u2654-\u265F]/g, '');
  assert.ok(!emoji.test(stripped));
});

console.log(`\n${passed}개 테스트 통과`);
