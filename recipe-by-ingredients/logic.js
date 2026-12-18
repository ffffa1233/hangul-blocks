// 재료 매칭 순수 로직
const BASIC_SEASONINGS = ['소금','설탕','간장','식용유','후추','참기름','물'];

// 같은 재료의 다른 이름 -> 대표 이름 (직접 추가·검색·저장값에 적용)
const INGREDIENT_SYNONYMS = {
  '달걀':'계란','유정란':'계란',
  '파':'대파','쪽파':'대파','실파':'대파',
  '고추':'청양고추','풋고추':'청양고추','홍고추':'청양고추',
  '참치':'참치캔','쇠고기':'소고기','닭':'닭고기','돼지':'돼지고기',
  '쌀밥':'밥','흰쌀밥':'밥','식빵':'빵',
  '모짜렐라치즈':'치즈','체다치즈':'치즈','슬라이스치즈':'치즈',
  '진간장':'간장','국간장':'간장','양조간장':'간장',
  '굵은소금':'소금','꽃소금':'소금','백설탕':'설탕','황설탕':'설탕',
  '올리브유':'식용유','카놀라유':'식용유','포도씨유':'식용유',
  '다진마늘':'마늘','토마토케첩':'케첩',
};
function canonicalIngredient(name) {
  const n = String(name ?? '').trim();
  return INGREDIENT_SYNONYMS[n] || n;
}

const INGREDIENT_CATEGORIES = {
  '채소': ['양파','대파','마늘','감자','고구마','당근','애호박','오이','토마토','양배추','배추','무','콩나물','숙주','시금치','버섯','표고버섯','팽이버섯','고추','청양고추','파프리카','브로콜리','가지','옥수수','김치','깻잎','상추','부추','미나리','미역'],
  '과일': ['바나나','사과'],
  '고기': ['돼지고기','소고기','닭고기','닭가슴살','삼겹살','목살','다짐육','돼지갈비','햄','베이컨','소시지','스팸'],
  '해산물': ['새우','오징어','조개','홍합','고등어','삼치','연어','참치캔','멸치','어묵','게맛살','주꾸미','황태'],
  '유제품·계란·두부': ['계란','우유','치즈','버터','두부','순두부'],
  '곡물·면': ['쌀','밥','라면','국수','파스타','떡','빵','밀가루','부침가루','튀김가루','당면','핫케이크가루'],
  '기타': ['김','고추장','된장','고춧가루','카레가루','케첩','마요네즈','춘장','짜장가루','식초','맛술','굴소스','만두','유부'],
};
const ALL_INGREDIENTS = Object.values(INGREDIENT_CATEGORIES).flat();

function matchDish(dish, selected, useBasic) {
  const selectedSet = new Set((selected || []).map(canonicalIngredient));
  const have = new Set(selectedSet);
  if (useBasic) BASIC_SEASONINGS.forEach(b => have.add(canonicalIngredient(b)));
  // 재료 항목 4번째 값 '선택' = 있으면 좋지만 없어도 만들 수 있는 재료 (부족 수에 안 셈)
  const owned = [], missing = [], optionalMissing = [], selectedUsedNames = [];
  let requiredCount = 0;
  for (const item of dish.ing) {
    const name = item[0], optional = item[3] === '선택';
    if (!optional) requiredCount++;
    if (have.has(canonicalIngredient(name))) {
      owned.push(name);
      // 관련성: 기본 양념이 아니라 사용자가 직접 고른 재료를 실제로 쓰는가
      if (!optional && selectedSet.has(canonicalIngredient(name))) selectedUsedNames.push(name);
    }
    else if (optional) optionalMissing.push(name);
    else missing.push(name);
  }
  return {
    dish, missing, owned, optionalMissing, missingCount: missing.length,
    selectedUsedNames, selectedUsed: selectedUsedNames.length,
    selectedCount: selectedSet.size,
    usageRatio: selectedSet.size ? selectedUsedNames.length / selectedSet.size : 0,
    requiredCount,
  };
}

function matchDishes(dishes, selected, useBasic) {
  const results = dishes.map(d => matchDish(d, selected, useBasic));
  const hasSelection = results.length > 0 && results[0].selectedCount > 0;
  // 관련성 정렬: 고른 재료를 많이 쓰는 요리 먼저, 그다음 부족 수, 조리시간 순.
  // (예전에는 부족 수만 봐서 미나리+돼지고기를 골라도 고구마맛탕처럼
  //  고른 재료를 하나도 안 쓰는 요리가 '부족 1개'로 추천됐다)
  const byRelevance = (a, b) =>
    b.selectedUsed - a.selectedUsed ||
    b.usageRatio - a.usageRatio ||
    a.missingCount - b.missingCount ||
    a.dish.time - b.dish.time ||
    a.dish.name.localeCompare(b.dish.name, 'ko');
  // 추천 구간에는 고른 재료를 최소 1개는 쓰는 요리만 넣는다.
  const relevant = r => !hasSelection || r.selectedUsed >= 1;
  return {
    exact: hasSelection ? results.filter(r => r.missingCount === 0 && relevant(r)).sort(byRelevance) : [],
    missing1: hasSelection ? results.filter(r => r.missingCount === 1 && relevant(r)).sort(byRelevance) : [],
    missing2: hasSelection ? results.filter(r => r.missingCount === 2 && relevant(r)).sort(byRelevance) : [],
    // all은 즐겨찾기/최근/전체 목록 조회용이라 전부 담되 관련성 순으로 정렬한다.
    all: [...results].sort(hasSelection ? byRelevance
      : (a, b) => a.dish.time - b.dish.time || a.dish.name.localeCompare(b.dish.name, 'ko')),
  };
}

function scaleQty(qty, baseServings, targetServings) {
  if (typeof qty !== 'number' || !baseServings) return qty;
  const v = qty * targetServings / baseServings;
  return Math.round(v * 100) / 100;
}
function formatQty(qty) {
  if (typeof qty !== 'number') return String(qty ?? '');
  if (Number.isInteger(qty)) return String(qty);
  const frac = {0.25:'1/4',0.5:'1/2',0.75:'3/4',1.5:'1과 1/2',2.5:'2와 1/2'};
  return frac[qty] || String(Math.round(qty * 10) / 10);
}
function recipeSearchUrl(name) {
  return 'https://www.10000recipe.com/recipe/list.html?q=' + encodeURIComponent(name);
}
function sanitizeList(v, max = 100) {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim()))].slice(0, max);
}

if (typeof module !== 'undefined') {
  module.exports = { BASIC_SEASONINGS, INGREDIENT_SYNONYMS, canonicalIngredient, INGREDIENT_CATEGORIES, ALL_INGREDIENTS, matchDish, matchDishes, scaleQty, formatQty, recipeSearchUrl, sanitizeList };
}
