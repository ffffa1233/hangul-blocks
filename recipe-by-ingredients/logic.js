// 재료 매칭 순수 로직
const BASIC_SEASONINGS = ['소금','설탕','간장','식용유','후추','참기름','물'];

const INGREDIENT_CATEGORIES = {
  '채소': ['양파','대파','마늘','감자','당근','애호박','오이','토마토','양배추','배추','무','콩나물','숙주','시금치','버섯','표고버섯','팽이버섯','고추','청양고추','파프리카','브로콜리','가지','옥수수','김치','깻잎','상추','부추','미나리','미역'],
  '고기': ['돼지고기','소고기','닭고기','닭가슴살','삼겹살','목살','다짐육','돼지갈비','햄','베이컨','소시지','스팸'],
  '해산물': ['새우','오징어','조개','홍합','고등어','삼치','연어','참치캔','멸치','어묵','게맛살','주꾸미','황태'],
  '유제품·계란·두부': ['계란','우유','치즈','버터','두부','순두부'],
  '곡물·면': ['쌀','밥','라면','국수','파스타','떡','빵','밀가루','부침가루','튀김가루','당면','핫케이크가루'],
  '기타': ['김','고추장','된장','고춧가루','카레가루','케첩','마요네즈','춘장','짜장가루','식초','맛술','굴소스','만두','유부'],
};
const ALL_INGREDIENTS = Object.values(INGREDIENT_CATEGORIES).flat();

function matchDish(dish, selected, useBasic) {
  const have = new Set(selected);
  if (useBasic) BASIC_SEASONINGS.forEach(b => have.add(b));
  const need = dish.ing.map(i => i[0]);
  const missing = need.filter(n => !have.has(n));
  const owned = need.filter(n => have.has(n));
  return { dish, missing, owned, missingCount: missing.length };
}

function matchDishes(dishes, selected, useBasic) {
  const results = dishes.map(d => matchDish(d, selected, useBasic));
  const byMissingThenTime = (a, b) =>
    a.missingCount - b.missingCount || a.dish.time - b.dish.time || a.dish.name.localeCompare(b.dish.name, 'ko');
  return {
    exact: results.filter(r => r.missingCount === 0).sort(byMissingThenTime),
    missing1: results.filter(r => r.missingCount === 1).sort(byMissingThenTime),
    missing2: results.filter(r => r.missingCount === 2).sort(byMissingThenTime),
    all: results.sort(byMissingThenTime),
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
  module.exports = { BASIC_SEASONINGS, INGREDIENT_CATEGORIES, ALL_INGREDIENTS, matchDish, matchDishes, scaleQty, formatQty, recipeSearchUrl, sanitizeList };
}
