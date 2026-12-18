(function(){
'use strict';
const $ = id => document.getElementById(id);
const store = {
  get(k, fallback){ try{ const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; }catch(e){ return fallback; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
};
let selected = new Set(sanitizeList(store.get('recipe-selected', [])).map(canonicalIngredient));
let custom = sanitizeList(store.get('recipe-custom', [])).map(canonicalIngredient)
  .filter((n, i, a) => !ALL_INGREDIENTS.includes(n) && a.indexOf(n) === i);
let favorites = new Set(sanitizeList(store.get('recipe-favorites', [])));
let recent = sanitizeList(store.get('recipe-recent', []), 20);
let filter = 'all';
let currentDish = null;
let currentServings = 2;

function saveAll(){
  store.set('recipe-selected', [...selected]);
  store.set('recipe-custom', custom);
  store.set('recipe-favorites', [...favorites]);
  store.set('recipe-recent', recent);
}
function esc(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function renderTray(){
  $('trayCount').textContent = selected.size + '개';
  $('clearBtn').hidden = selected.size === 0;
  $('trayChips').innerHTML = selected.size
    ? [...selected].map(n => `<button type="button" class="tray-chip" data-remove="${esc(n)}" title="빼기">${esc(n)} ×</button>`).join('')
    : '<span class="tray-empty">아래에서 재료를 눌러 골라보세요</span>';
}
function renderPicker(){
  const q = $('search').value.trim();
  const cats = { ...INGREDIENT_CATEGORIES };
  if (custom.length) cats['내가 추가한 재료'] = custom;
  let html = '';
  for (const [cat, items] of Object.entries(cats)) {
    const shown = items.filter(n => !q || n.includes(q) || n === canonicalIngredient(q) || INGREDIENT_PARENTS[n] === canonicalIngredient(q));
    if (!shown.length) continue;
    html += `<div class="cat"><h3>${esc(cat)}</h3><div class="chips">` +
      shown.map(n => `<button type="button" class="chip${selected.has(n)?' selected':''}" data-ing="${esc(n)}" aria-pressed="${selected.has(n)}">${esc(n)}</button>`).join('') +
      '</div></div>';
  }
  $('categories').innerHTML = html || '<p class="empty">찾는 재료가 없어요. 위에 직접 추가해 보세요.</p>';
}
function cardHtml(r){
  const d = r.dish;
  const chips = d.ing.map(([n, , , opt]) => {
    const have = r.owned.includes(n);
    const sub = (r.substitutions || []).find(s => s.required === n);
    if (have && sub) return `<span class="ing-chip have sub">${esc(n)} (${esc(sub.used)}로 ${sub.kind === 'hierarchy' ? '대체됨' : '대체 가능'})</span>`;
    if (!have && opt === '선택') return `<span class="ing-chip">있으면 좋아요: ${esc(n)}</span>`;
    return `<span class="ing-chip ${have?'have':'miss'}">${have?'':'부족: '}${esc(n)}</span>`;
  }).join('');
  return `<article class="card" data-dish="${esc(d.name)}" tabindex="0" role="button" aria-label="${esc(d.name)} 레시피 보기">
    <button type="button" class="fav-btn${favorites.has(d.name)?' on':''}" data-fav="${esc(d.name)}" aria-label="즐겨찾기">${favorites.has(d.name)?'★':'☆'}</button>
    <h4>${esc(d.name)}</h4><p class="desc">${esc(d.desc)}</p>
    <div class="meta"><span>${esc(d.cat)}</span><span>${d.time}분</span><span>${esc(d.diff)}</span><span>${d.servings}인분</span></div>
    <div class="ing-chips">${chips}</div></article>`;
}
function sectionHtml(title, desc, list){
  if (!list.length) return '';
  return `<h3 class="section-title">${title} (${list.length}개)</h3><p class="section-desc">${desc}</p><div class="cards">${list.map(cardHtml).join('')}</div>`;
}
function renderResults(){
  const useBasic = $('basicToggle').checked;
  const m = matchDishes(DISHES, [...selected], useBasic);
  let body = '';
  if (filter === 'fav' || filter === 'recent') {
    const names = filter === 'fav' ? [...favorites] : recent;
    const list = names.map(n => m.all.find(r => r.dish.name === n)).filter(Boolean);
    $('resultTitle').textContent = filter === 'fav' ? '즐겨찾기' : '최근 본 요리';
    body = list.length ? `<div class="cards">${list.map(cardHtml).join('')}</div>`
      : `<p class="empty">${filter==='fav'?'아직 즐겨찾기한 요리가 없어요. 요리 카드의 별을 눌러보세요.':'아직 본 요리가 없어요.'}</p>`;
  } else if (selected.size === 0) {
    $('resultTitle').textContent = '재료를 고르면 바로 추천해요';
    body = '<p class="empty">왼쪽에서 집에 있는 재료를 골라보세요. 그 재료만으로 만들 수 있는 요리와, 한두 가지만 더 있으면 되는 요리를 나눠서 보여드려요.</p>' +
      sectionHtml('전체 요리', '재료를 고르기 전에는 전체 목록을 보여드려요.', m.all.slice(0, 12));
  } else {
    $('resultTitle').textContent = `재료 ${selected.size}개로 찾는 중`;
    body = sectionHtml('지금 재료만으로 만들 수 있어요', '부족한 재료가 하나도 없어요.', m.exact) +
      sectionHtml('이것만 있으면 돼요', '재료 하나만 더 있으면 만들 수 있어요.', m.missing1) +
      sectionHtml('두 가지만 더 있으면 돼요', '재료 두 가지가 부족해요.', m.missing2);
    if (!body) body = '<p class="empty">이 재료로는 가까운 요리가 없어요. 재료를 더 골라보세요.</p>';
  }
  $('resultBody').innerHTML = body;
}
function render(){ renderTray(); renderPicker(); renderResults(); saveAll(); }

function openDish(name){
  const d = DISHES.find(x => x.name === name);
  if (!d) return;
  currentDish = d; currentServings = d.servings;
  recent = [name, ...recent.filter(n => n !== name)].slice(0, 20);
  saveAll(); renderDetail();
  $('detail').hidden = false;
  $('detailClose').focus();
}
function renderDetail(){
  const d = currentDish; if (!d) return;
  const useBasic = $('basicToggle').checked;
  const r = matchDish(d, [...selected], useBasic);
  const rows = d.ing.map(([n, q, u, opt]) => {
    const sub = (r.substitutions || []).find(s => s.required === n);
    const tag = sub ? ` <span class="sub-tag">${esc(sub.used)}로 ${sub.kind === 'hierarchy' ? '대체됨' : '대체 가능'}</span>`
      : (opt === '선택' && !r.owned.includes(n) ? ' <span class="miss-tag">선택 재료, 없어도 돼요</span>'
      : (r.missing.includes(n) ? ' <span class="miss-tag">집에 없음</span>' : ''));
    return `<tr><td>${esc(n)}${tag}</td><td>${formatQty(scaleQty(q, d.servings, currentServings))}${esc(u||'')}</td></tr>`;
  }).join('');
  $('detailBody').innerHTML = `
    <h2 id="detailName">${esc(d.name)}</h2>
    <p class="desc">${esc(d.desc)}</p>
    <div class="meta"><span>${esc(d.cat)}</span><span>조리 ${d.time}분</span><span>${esc(d.diff)}</span></div>
    <div class="servings"><strong>인분</strong>
      <button type="button" id="servMinus" aria-label="인분 줄이기">−</button>
      <strong id="servNum">${currentServings}인분</strong>
      <button type="button" id="servPlus" aria-label="인분 늘리기">+</button>
      <span>인분을 바꾸면 재료 양도 같이 바뀌어요.</span></div>
    <h3>재료</h3><table class="ing-table">${rows}</table>
    <h3>만드는 법</h3>
    <ol class="steps">${d.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    <div class="detail-actions">
      <a href="${recipeSearchUrl(d.name)}" target="_blank" rel="noopener">만개의레시피에서 더 보기</a>
      <button type="button" id="detailFav">${favorites.has(d.name)?'★ 즐겨찾기 됨':'☆ 즐겨찾기'}</button>
    </div>`;
  $('servMinus').onclick = () => { currentServings = Math.max(1, currentServings - 1); renderDetail(); };
  $('servPlus').onclick = () => { currentServings = Math.min(8, currentServings + 1); renderDetail(); };
  $('detailFav').onclick = () => { toggleFav(d.name); renderDetail(); };
}
function toggleFav(name){
  favorites.has(name) ? favorites.delete(name) : favorites.add(name);
  saveAll(); renderResults();
}
function closeDetail(){ $('detail').hidden = true; currentDish = null; }

document.addEventListener('click', e => {
  const ing = e.target.closest('[data-ing]');
  if (ing) { const n = ing.dataset.ing; selected.has(n) ? selected.delete(n) : selected.add(n); render(); return; }
  const rem = e.target.closest('[data-remove]');
  if (rem) { selected.delete(rem.dataset.remove); render(); return; }
  const fav = e.target.closest('[data-fav]');
  if (fav) { e.stopPropagation(); toggleFav(fav.dataset.fav); return; }
  const card = e.target.closest('[data-dish]');
  if (card) openDish(card.dataset.dish);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('detail').hidden) closeDetail();
  if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-dish]')) openDish(e.target.dataset.dish);
});
$('search').addEventListener('input', renderPicker);
$('basicToggle').addEventListener('change', renderResults);
$('clearBtn').addEventListener('click', () => { selected.clear(); render(); });
function addCustom(){
  const n = canonicalIngredient($('customIng').value);
  if (!n) return;
  if (!ALL_INGREDIENTS.includes(n) && !custom.includes(n)) custom.push(n);
  selected.add(n); $('customIng').value = ''; render();
}
$('addCustomBtn').addEventListener('click', addCustom);
$('customIng').addEventListener('keydown', e => { if (e.key === 'Enter') addCustom(); });
document.querySelectorAll('.filter').forEach(b => b.addEventListener('click', () => {
  filter = b.dataset.filter;
  document.querySelectorAll('.filter').forEach(x => x.classList.toggle('active', x === b));
  renderResults();
}));
$('randomBtn').addEventListener('click', () => {
  const m = matchDishes(DISHES, [...selected], $('basicToggle').checked);
  const relevantAll = m.all.filter(r => r.selectedUsed > 0);
  const pool = m.exact.length ? m.exact
    : (m.missing1.length ? m.missing1
    : (m.missing2.length ? m.missing2
    : (relevantAll.length ? relevantAll : m.all)));
  const pick = pool[Math.floor(Math.random() * pool.length)];
  if (pick) openDish(pick.dish.name);
});
$('detailClose').addEventListener('click', closeDetail);
$('detail').addEventListener('click', e => { if (e.target === $('detail')) closeDetail(); });

render();
})();
