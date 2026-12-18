import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const logic = require('../logic.js');
const { DISHES } = require('../data.js');

let passed = 0;
function test(name, fn){ fn(); passed++; console.log('ok -', name); }

test('요리 80개 이상, 이름 중복 없음', () => {
  assert.ok(DISHES.length >= 80, DISHES.length);
  assert.equal(new Set(DISHES.map(d => d.name)).size, DISHES.length);
});
test('모든 요리 재료·단계·시간 완성', () => {
  for (const d of DISHES) {
    assert.ok(d.ing.length >= 3, d.name);
    assert.ok(d.steps.length >= 4 && d.steps.length <= 8, d.name);
    assert.ok(d.time > 0 && d.servings > 0 && d.desc && d.diff, d.name);
    for (const [n, q] of d.ing) { assert.ok(n); assert.equal(typeof q, 'number', d.name + n); }
  }
});
test('재료 이름이 선택 목록 또는 기본 양념에 있음', () => {
  const known = new Set([...logic.ALL_INGREDIENTS, ...logic.BASIC_SEASONINGS]);
  for (const d of DISHES) for (const [n] of d.ing) assert.ok(known.has(n), `${d.name}: ${n}`);
});
test('지금 재료만으로 만들 수 있는 요리 판정', () => {
  const m = logic.matchDishes(DISHES, ['계란','밥','대파','당근','양파'], true);
  assert.ok(m.exact.some(r => r.dish.name === '계란볶음밥'));
  assert.ok(m.exact.every(r => r.missingCount === 0));
});
test('기본 양념 토글 끄면 부족 재료로 잡힘', () => {
  const on = logic.matchDishes(DISHES, ['계란','밥','대파','당근','양파'], true);
  const off = logic.matchDishes(DISHES, ['계란','밥','대파','당근','양파'], false);
  assert.ok(on.exact.length > off.exact.length);
});
test('부족 1개·2개 구간과 정렬', () => {
  const m = logic.matchDishes(DISHES, ['김치','돼지고기','두부','양파','대파','마늘','고춧가루'], true);
  assert.ok(m.exact.some(r => r.dish.name === '김치찌개') || m.missing1.some(r => r.dish.name === '김치찌개'));
  assert.ok(m.missing1.every(r => r.missingCount === 1));
  assert.ok(m.missing2.every(r => r.missingCount === 2));
  const times = m.missing1.map(r => r.dish.time);
  assert.deepEqual(times, [...times].sort((a,b)=>a-b));
});
test('인분 스케일과 양 표시', () => {
  assert.equal(logic.scaleQty(200, 2, 4), 400);
  assert.equal(logic.formatQty(0.5), '1/2');
  assert.equal(logic.formatQty(3), '3');
});
test('만개의레시피 검색 링크 인코딩', () => {
  assert.equal(logic.recipeSearchUrl('김치찌개'),
    'https://www.10000recipe.com/recipe/list.html?q=' + encodeURIComponent('김치찌개'));
});
test('깨진 저장값 정제', () => {
  assert.deepEqual(logic.sanitizeList('nope'), []);
  assert.deepEqual(logic.sanitizeList([' 계란 ', '계란', 3, '']), ['계란']);
});
console.log(`\n${passed} tests passed`);
