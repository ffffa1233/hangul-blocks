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
  '삼겹':'삼겹살','앞다리':'앞다리살','뒷다리':'뒷다리살',
  '차돌':'차돌박이','불고기용':'불고기용 소고기','닭다리살':'닭다리','닭봉':'닭날개',
};
function canonicalIngredient(name) {
  const n = String(name ?? '').trim();
  return INGREDIENT_SYNONYMS[n] || n;
}

const INGREDIENT_CATEGORIES = {
  '채소': ['양파','대파','마늘','감자','고구마','당근','애호박','오이','토마토','양배추','배추','무','콩나물','숙주','시금치','버섯','표고버섯','팽이버섯','느타리버섯','고추','청양고추','파프리카','브로콜리','가지','옥수수','김치','깻잎','상추','부추','미나리','미역'],
  '과일': ['바나나','사과'],
  '고기': ['돼지고기','삼겹살','목살','앞다리살','뒷다리살','돼지갈비','소고기','등심','안심','차돌박이','불고기용 소고기','닭고기','닭가슴살','닭다리','닭날개','다짐육','햄','베이컨','소시지','스팸'],
  '해산물': ['새우','오징어','조개','홍합','고등어','삼치','연어','참치캔','멸치','어묵','게맛살','주꾸미','황태'],
  '유제품·계란·두부': ['계란','우유','치즈','버터','두부','순두부'],
  '곡물·면': ['쌀','밥','라면','국수','파스타','떡','빵','밀가루','부침가루','튀김가루','당면','핫케이크가루'],
  '기타': ['김','고추장','된장','고춧가루','카레가루','케첩','마요네즈','춘장','짜장가루','식초','맛술','굴소스','만두','유부'],
};
const ALL_INGREDIENTS = Object.values(INGREDIENT_CATEGORIES).flat();

// 부위(구체 재료) -> 일반 재료. 삼겹살이 있으면 돼지고기가 있는 것과 같다.
// 반대로 돼지고기만 있고 삼겹살이 필요한 요리면 '대체 가능'으로 표시한다.
const INGREDIENT_PARENTS = {
  '삼겹살':'돼지고기','목살':'돼지고기','앞다리살':'돼지고기','뒷다리살':'돼지고기','돼지갈비':'돼지고기',
  '등심':'소고기','안심':'소고기','차돌박이':'소고기','불고기용 소고기':'소고기','양지':'소고기','사태':'소고기',
  '닭가슴살':'닭고기','닭다리':'닭고기','닭날개':'닭고기','닭안심':'닭고기',
  '표고버섯':'버섯','팽이버섯':'버섯','느타리버섯':'버섯','새송이버섯':'버섯',
};
// 서로 바꿔 써도 되는 재료 묶음 (대체 가능으로 표시). 우유/두유처럼 맛이
// 크게 달라지는 것은 넣지 않는다.
const SUBSTITUTE_GROUPS = [
  ['햄','스팸','소시지','베이컨'],
  ['콩나물','숙주'],
  ['양배추','배추'],
];

// 필요한 재료 required를 가진 재료 candidate로 채울 수 있는지 판정.
// kind: 'direct' 같은 재료 / 'hierarchy' 부위가 일반 재료를 채움(부족 아님) /
//       'substitute' 일반 재료나 형제 부위, 대체 묶음으로 채움(대체 가능 표시)
function substitutionKind(required, candidate) {
  const r = canonicalIngredient(required), c = canonicalIngredient(candidate);
  if (r === c) return 'direct';
  if (INGREDIENT_PARENTS[c] === r) return 'hierarchy';
  if (INGREDIENT_PARENTS[r] === c) return 'substitute';
  if (INGREDIENT_PARENTS[r] && INGREDIENT_PARENTS[r] === INGREDIENT_PARENTS[c]) return 'substitute';
  if (SUBSTITUTE_GROUPS.some(g => g.includes(r) && g.includes(c))) return 'substitute';
  return null;
}

function matchDish(dish, selected, useBasic) {
  const selectedSet = new Set((selected || []).map(canonicalIngredient));
  const have = new Set(selectedSet);
  if (useBasic) BASIC_SEASONINGS.forEach(b => have.add(canonicalIngredient(b)));
  // 재료 항목 4번째 값 '선택' = 있으면 좋지만 없어도 만들 수 있는 재료 (부족 수에 안 셈)
  const items = dish.ing.map((item, idx) => ({
    idx, name: item[0], optional: item[3] === '선택', used: null, kind: null,
  }));
  const requiredCount = items.filter(i => !i.optional).length;
  // 가진 재료 하나가 두 재료 몫을 동시에 하지 않게 배정한다.
  // 필수 재료부터, 같은 재료/부위 대체를 먼저 배정하고 그다음 대체 가능을 배정한다.
  const pool = new Set(have);
  const kindRank = { direct: 0, hierarchy: 1, substitute: 2 };
  for (const pass of [['direct','hierarchy'], ['substitute']]) {
    for (const item of [...items].sort((a, b) => a.optional - b.optional || a.idx - b.idx)) {
      if (item.used) continue;
      const candidates = [...pool]
        .map(c => ({ c, kind: substitutionKind(item.name, c) }))
        .filter(x => x.kind && pass.includes(x.kind))
        .sort((a, b) => kindRank[a.kind] - kindRank[b.kind] ||
          (selectedSet.has(b.c) - selectedSet.has(a.c)) || a.c.localeCompare(b.c, 'ko'));
      if (candidates.length) {
        item.used = candidates[0].c;
        item.kind = candidates[0].kind;
        pool.delete(item.used);
      }
    }
  }
  const owned = [], missing = [], optionalMissing = [], substitutions = [];
  const selectedUsedSet = new Set();
  for (const item of items) {
    if (item.used) {
      owned.push(item.name);
      if (item.kind !== 'direct') {
        substitutions.push({ required: item.name, used: item.used, kind: item.kind });
      }
      // 관련성: 기본 양념이 아니라 사용자가 직접 고른 재료를 실제로 쓰는가
      if (!item.optional && selectedSet.has(item.used)) selectedUsedSet.add(item.used);
    }
    else if (item.optional) optionalMissing.push(item.name);
    else missing.push(item.name);
  }
  const selectedUsedNames = [...selectedUsedSet];
  return {
    dish, missing, owned, optionalMissing, missingCount: missing.length,
    substitutions,
    substituteCount: substitutions.filter(s => s.kind === 'substitute').length,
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
    a.substituteCount - b.substituteCount ||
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
  module.exports = { BASIC_SEASONINGS, INGREDIENT_SYNONYMS, canonicalIngredient, INGREDIENT_CATEGORIES, ALL_INGREDIENTS, INGREDIENT_PARENTS, SUBSTITUTE_GROUPS, substitutionKind, matchDish, matchDishes, scaleQty, formatQty, recipeSearchUrl, sanitizeList };
}
