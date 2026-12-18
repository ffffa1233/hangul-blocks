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
  assert.ok(css.includes('color-scheme: light dark'));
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


test('다크모드 기물 색 고정 (백 흰색·흑 검은색, 강제 변환 방지)', () => {
  assert.ok(html.includes('content="light dark"'), 'meta color-scheme light dark');
  // 기물 색 명시 고정
  assert.match(css, /\.piece\.w \{[^}]*color: #ffffff;/s);
  assert.match(css, /\.piece\.b \{[^}]*color: #111111;/s);
  assert.ok(css.includes('-webkit-text-stroke'), '기물 윤곽');
  assert.ok(css.includes('forced-color-adjust: none'), '강제 색 변환 방지');
  // 다크 테마가 보드 칸·기물 색을 덮지 않음
  const dark = css.slice(css.indexOf('@media (prefers-color-scheme: dark)'));
  assert.ok(dark.length > 0, '다크 테마 존재');
  assert.ok(!dark.includes('--light-sq:'), '다크에서 밝은 칸 색 유지');
  assert.ok(!dark.includes('--dark-sq:'), '다크에서 어두운 칸 색 유지');
  assert.ok(!dark.includes('.piece'), '다크에서 기물 색 유지');
});

test('백 윤곽 글리프·흑 채운 글리프, 모든 보드 같은 클래스', () => {
  for (const g of ['♔','♕','♖','♗','♘','♙']) assert.ok(app.includes(g), '백 글리프 ' + g);
  for (const g of ['♚','♛','♜','♝','♞','♟']) assert.ok(app.includes(g), '흑 글리프 ' + g);
  // 보드/승격/잡은 기물 3곳 모두 piece 클래스 사용
  const uses = app.split('class="piece ').slice(1);
  assert.ok(uses.length >= 3, 'piece 클래스 사용처 ' + uses.length);
  assert.ok(!app.includes("b.style.color"), '승격 인라인 색 제거');
});

console.log(`\n${passed}개 테스트 통과`);
