import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const logic = require('../logic.js');
const { DISHES } = require('../data.js');

let passed = 0;
function test(name, fn){ fn(); passed++; console.log('ok -', name); }

test('요리 120개 이상, 이름 중복 없음', () => {
  assert.ok(DISHES.length >= 120, DISHES.length);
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
  // 관련성 정렬: 고른 재료를 많이 쓰는 요리가 먼저
  const used = m.missing1.map(r => r.selectedUsed);
  assert.deepEqual(used, [...used].sort((a,b)=>b-a));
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
test('토마토+계란+양파면 토달볶이 바로 추천됨 (사용자 샘플링)', () => {
  const m = logic.matchDishes(DISHES, ['토마토','계란','양파'], true);
  assert.ok(m.exact.some(r => r.dish.name === '토마토달걀볶음'),
    'exact: ' + m.exact.map(r => r.dish.name).join(','));
});
test('재료 동의어: 달걀=계란, 파=대파, 고추=청양고추, 참치=참치캔', () => {
  assert.equal(logic.canonicalIngredient('달걀'), '계란');
  assert.equal(logic.canonicalIngredient('파'), '대파');
  assert.equal(logic.canonicalIngredient('쪽파'), '대파');
  assert.equal(logic.canonicalIngredient('고추'), '청양고추');
  assert.equal(logic.canonicalIngredient('참치'), '참치캔');
  const m = logic.matchDishes(DISHES, ['토마토','달걀','양파'], true);
  assert.ok(m.exact.some(r => r.dish.name === '토마토달걀볶음'));
});
test('선택 재료는 없어도 부족으로 세지 않음', () => {
  const dish = DISHES.find(d => d.name === '토마토달걀볶음');
  const r = logic.matchDish(dish, ['토마토','계란','양파'], true);
  assert.equal(r.missingCount, 0);
  assert.deepEqual(r.optionalMissing, ['대파']);
});
test('흔한 재료 조합 샘플링: 기대 요리가 정확/근접 추천에 있음', () => {
  const samples = [
    [['토마토','계란','양파'], '토마토달걀볶음'],
    [['김치','돼지고기'], '김치돼지고기볶음'],
    [['계란','밥'], '간장계란밥'],
    [['감자','양파'], '감자양파볶음'],
    [['두부','김치'], '두부김치'],
    [['참치','김치'], '참치김치볶음'],
    [['닭고기','양파'], '간장닭볶음'],
    [['소고기','양파'], '소고기양파볶음'],
    [['버섯','계란'], '버섯계란볶음'],
    [['시금치','계란'], '시금치계란볶음'],
    [['애호박','계란'], '애호박계란볶음'],
    [['오이','양파'], '오이양파무침'],
    [['당근','계란'], '당근계란볶음'],
    [['양배추','계란'], '양배추계란볶음'],
    [['콩나물','돼지고기'], '콩나물돼지고기볶음'],
    [['어묵','양파'], '어묵양파볶음'],
    [['햄','계란'], '햄계란부침'],
    [['치즈','계란'], '치즈오믈렛'],
    [['우유','계란'], '계란푸딩'],
    [['바나나','우유'], '바나나우유'],
    [['사과','양배추'], '사과양배추샐러드'],
    [['감자','계란'], '감자계란전'],
    [['두부','계란'], '두부계란볶음'],
    [['라면','계란'], '계란라면'],
    [['라면','김치'], '김치라면'],
    [['빵','치즈'], '치즈토스트'],
    [['고구마'], '고구마맛탕'],
  ];
  for (const [ings, expected] of samples) {
    const m = logic.matchDishes(DISHES, ings, true);
    const near = [...m.exact, ...m.missing1, ...m.missing2];
    assert.ok(near.some(r => r.dish.name === expected),
      `${ings.join('+')} -> ${expected} 없음 (exact: ${m.exact.map(r=>r.dish.name).join(',')})`);
  }
});
test('미나리+돼지고기면 고구마맛탕이 안 나오고 미나리 요리가 상위 (사용자 샘플링)', () => {
  const m = logic.matchDishes(DISHES, ['미나리','돼지고기'], true);
  const near = [...m.exact, ...m.missing1, ...m.missing2];
  assert.ok(!near.some(r => r.dish.name === '고구마맛탕'),
    '고구마맛탕이 추천됨: ' + near.map(r => r.dish.name).join(','));
  assert.ok(m.exact.some(r => r.dish.name === '미나리돼지고기볶음'),
    'exact: ' + m.exact.map(r => r.dish.name).join(','));
  // 고른 재료를 둘 다 쓰는 요리가 맨 위
  assert.equal(m.exact[0].dish.name, '미나리돼지고기볶음');
  assert.ok(near.every(r => r.selectedUsed >= 1));
});
test('관련성 불변식: 추천 요리는 고른 재료를 최소 1개 씀 (무작위 샘플링)', () => {
  // 결정적 의사난수로 재료 조합을 뽑아 전 구간 검사
  let seed = 42;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const pool = logic.ALL_INGREDIENTS;
  for (let trial = 0; trial < 300; trial++) {
    const n = 1 + Math.floor(rnd() * 6);
    const sel = [...new Set(Array.from({length: n}, () => pool[Math.floor(rnd() * pool.length)]))];
    for (const useBasic of [true, false]) {
      const m = logic.matchDishes(DISHES, sel, useBasic);
      for (const r of [...m.exact, ...m.missing1, ...m.missing2]) {
        assert.ok(r.selectedUsed >= 1,
          `${sel.join('+')} (기본양념 ${useBasic}) -> ${r.dish.name}는 고른 재료를 안 씀`);
      }
      // 구간 안에서는 고른 재료 사용 수가 내림차순
      for (const list of [m.exact, m.missing1, m.missing2]) {
        const used = list.map(r => r.selectedUsed);
        assert.deepEqual(used, [...used].sort((a,b)=>b-a));
      }
    }
  }
});
test('고른 재료를 많이 쓰는 요리가 exact 맨 위', () => {
  const m = logic.matchDishes(DISHES, ['토마토','계란','양파'], true);
  assert.equal(m.exact[0].dish.name, '토마토달걀볶음');
  assert.equal(m.exact[0].selectedUsed, 3);
});
test('재료 안 고르면 추천 구간은 비고 전체 목록만 있음', () => {
  const m = logic.matchDishes(DISHES, [], true);
  assert.deepEqual([m.exact.length, m.missing1.length, m.missing2.length], [0, 0, 0]);
  assert.equal(m.all.length, DISHES.length);
});
test('양배추+삼겹살+숙주면 돼지고기 요리가 부족 아님 (사용자 샘플링)', () => {
  const m = logic.matchDishes(DISHES, ['양배추','삼겹살','숙주'], true);
  const cabbagePork = m.exact.find(r => r.dish.name === '양배추돼지고기볶음');
  assert.ok(cabbagePork, 'exact: ' + m.exact.map(r => r.dish.name).join(','));
  assert.ok(!cabbagePork.missing.includes('돼지고기'));
  assert.deepEqual(cabbagePork.substitutions,
    [{ required: '돼지고기', used: '삼겹살', kind: 'hierarchy' }]);
  // 세 재료를 다 쓰는 요리가 맨 위
  assert.equal(m.exact[0].dish.name, '양배추숙주삼겹살볶음');
  assert.equal(m.exact[0].selectedUsed, 3);
  assert.ok(m.exact.some(r => r.dish.name === '양배추삼겹살볶음'));
  assert.ok(m.exact.some(r => r.dish.name === '숙주삼겹살볶음'));
  assert.ok(m.exact.some(r => r.dish.name === '숙주돼지고기볶음'));
});
test('부위는 일반 재료를 채움: 돼지/소/닭 부위', () => {
  for (const cut of ['삼겹살','목살','앞다리살','뒷다리살','돼지갈비']) {
    assert.equal(logic.substitutionKind('돼지고기', cut), 'hierarchy', cut);
  }
  for (const cut of ['등심','안심','차돌박이','불고기용 소고기']) {
    assert.equal(logic.substitutionKind('소고기', cut), 'hierarchy', cut);
  }
  for (const cut of ['닭가슴살','닭다리','닭날개']) {
    assert.equal(logic.substitutionKind('닭고기', cut), 'hierarchy', cut);
  }
  const m = logic.matchDishes(DISHES, ['소고기','양파'], true);
  assert.ok(m.exact.some(r => r.dish.name === '소고기양파볶음'));
  const m2 = logic.matchDishes(DISHES, ['차돌박이','양파'], true);
  const r2 = m2.exact.find(r => r.dish.name === '소고기양파볶음');
  assert.ok(r2 && r2.substitutions[0].used === '차돌박이');
  const m3 = logic.matchDishes(DISHES, ['닭다리','양파'], true);
  assert.ok(m3.exact.some(r => r.dish.name === '간장닭볶음'));
});
test('일반 재료는 부위 요리에 대체 가능으로 표시, 부족 아님', () => {
  const dish = DISHES.find(d => d.name === '미나리삼겹살볶음');
  const r = logic.matchDish(dish, ['미나리','돼지고기'], true);
  assert.equal(r.missingCount, 0);
  assert.deepEqual(r.substitutions,
    [{ required: '삼겹살', used: '돼지고기', kind: 'substitute' }]);
  assert.equal(r.substituteCount, 1);
  // 형제 부위끼리도 대체 가능
  assert.equal(logic.substitutionKind('삼겹살', '목살'), 'substitute');
  // 다른 고기는 대체 불가
  assert.equal(logic.substitutionKind('돼지고기', '소고기'), null);
  assert.equal(logic.substitutionKind('닭고기', '삼겹살'), null);
});
test('대체 묶음: 햄/스팸/소시지, 콩나물/숙주, 양배추/배추. 우유/두유는 아님', () => {
  assert.equal(logic.substitutionKind('햄', '스팸'), 'substitute');
  assert.equal(logic.substitutionKind('햄', '소시지'), 'substitute');
  assert.equal(logic.substitutionKind('콩나물', '숙주'), 'substitute');
  assert.equal(logic.substitutionKind('양배추', '배추'), 'substitute');
  assert.equal(logic.substitutionKind('우유', '두유'), null);
  const m = logic.matchDishes(DISHES, ['스팸','계란'], true);
  assert.ok(m.exact.some(r => r.dish.name === '햄계란부침'));
});
test('가진 재료 하나가 두 재료 몫을 동시에 하지 않음', () => {
  const dish = { name: '테스트', time: 10, ing: [['돼지고기',100,'g'],['삼겹살',100,'g'],['간장',1,'큰술']] };
  const r = logic.matchDish(dish, ['삼겹살'], true);
  assert.equal(r.missingCount, 1);
  assert.equal(r.selectedUsed, 1);
});
console.log(`\n${passed} tests passed`);
