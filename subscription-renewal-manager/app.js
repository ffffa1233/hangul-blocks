const STORAGE_KEY = "subscription-renewal-manager:v1";

const els = {
  form: document.querySelector("#subForm"),
  formTitle: document.querySelector("#formTitle"),
  editId: document.querySelector("#editId"),
  name: document.querySelector("#name"),
  renewalDate: document.querySelector("#renewalDate"),
  cycle: document.querySelector("#cycle"),
  customDaysWrap: document.querySelector("#customDaysWrap"),
  customDays: document.querySelector("#customDays"),
  price: document.querySelector("#price"),
  currency: document.querySelector("#currency"),
  category: document.querySelector("#category"),
  remindDays: document.querySelector("#remindDays"),
  autoRenew: document.querySelector("#autoRenew"),
  memo: document.querySelector("#memo"),
  submitBtn: document.querySelector("#submitBtn"),
  cancelEditBtn: document.querySelector("#cancelEditBtn"),
  search: document.querySelector("#search"),
  list: document.querySelector("#list"),
  empty: document.querySelector("#empty"),
  statTotal: document.querySelector("#statTotal"),
  statUpcoming: document.querySelector("#statUpcoming"),
  statNext: document.querySelector("#statNext"),
  statMonthly: document.querySelector("#statMonthly"),
  exportBtn: document.querySelector("#exportBtn"),
  importInput: document.querySelector("#importInput"),
};

let subscriptions = load();

function makeId() {
  // crypto.randomUUID는 보안 컨텍스트(https/localhost)에서만 있어, LAN http 접속 시 없을 수 있다.
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return sanitizeSubscriptions(parsed);
  } catch {
    return [];
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
  } catch {
    alert("브라우저에 저장하지 못했어요. 저장 공간이 가득 찼거나 시크릿 모드일 수 있어요. 백업 내보내기로 보관해 주세요.");
  }
}

// localStorage/백업 파일의 손상된 항목이 화면 전체를 깨뜨리지 않도록 정규화한다.
// 이름이 없거나 날짜가 실제로 존재하지 않는 항목은 버리고, 나머지는 안전한 값으로 바꾼다.
function sanitizeSubscriptions(list) {
  if (!Array.isArray(list)) return [];
  const cycles = ["monthly", "yearly", "weekly", "custom"];
  const currencies = ["KRW", "USD", "JPY", "EUR"];
  const remindOptions = [0, 1, 3, 7, 14, 30];
  const seenIds = new Set();
  const clean = [];
  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const name = typeof raw.name === "string" || typeof raw.name === "number" ? String(raw.name).trim() : "";
    if (!name || !isValidDateString(raw.renewalDate)) continue;
    let id = typeof raw.id === "string" && raw.id ? raw.id : makeId();
    if (seenIds.has(id)) id = makeId();
    seenIds.add(id);
    const cycle = cycles.includes(raw.cycle) ? raw.cycle : "monthly";
    const customDaysValue = Math.floor(Number(raw.customDays));
    const priceValue = typeof raw.price === "number" || typeof raw.price === "string" ? Number(raw.price) : NaN;
    const anchorValue = Math.floor(Number(raw.anchorDay));
    clean.push({
      id,
      name,
      renewalDate: raw.renewalDate,
      cycle,
      // 상한이 없으면 거대한 일수가 Date 범위를 넘어 목록 렌더링이 죽는다
      customDays: cycle === "custom" ? (customDaysValue >= 1 && customDaysValue <= 3650 ? customDaysValue : 30) : null,
      price: raw.price === null || raw.price === "" || raw.price === undefined || !Number.isFinite(priceValue) || priceValue < 0 ? null : priceValue,
      currency: currencies.includes(raw.currency) ? raw.currency : "KRW",
      category: typeof raw.category === "string" ? raw.category : "",
      remindDays: remindOptions.includes(Number(raw.remindDays)) ? Number(raw.remindDays) : 3,
      autoRenew: Boolean(raw.autoRenew),
      memo: typeof raw.memo === "string" ? raw.memo : "",
      anchorDay: anchorValue >= 1 && anchorValue <= 31 ? anchorValue : parseDate(raw.renewalDate).getDate(),
    });
  }
  return clean;
}

function parseDate(value) {
  const [y, m, d] = String(value).split("-").map(Number);
  const date = new Date(2000, m - 1, d);
  date.setFullYear(y); // new Date(99, ...)가 1999년이 되는 문제 방지
  return date;
}

function isValidDateString(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return formatDateInput(parseDate(value)) === value; // 2026-02-31 같은 없는 날짜 제외
}

function formatDateInput(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function todayStart() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

// 해당 연·월에서 anchorDay일에 가장 가까운 날. 말일이 짧은 달은 말일로 당긴다.
// (1/31 매월 → 2/28, 3/31 / 2/29 매년 → 평년 2/28, 윤년 2/29)
function anchoredDate(year, monthIndex, anchorDay) {
  const first = new Date(2000, monthIndex, 1);
  first.setFullYear(year + Math.floor(monthIndex / 12));
  const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  first.setDate(Math.min(anchorDay, lastDay));
  return first;
}

function anchorDayOf(sub, fallbackDate) {
  const value = Math.floor(Number(sub.anchorDay));
  return value >= 1 && value <= 31 ? value : fallbackDate.getDate();
}

function addCycle(date, sub) {
  const next = new Date(date);
  if (sub.cycle === "weekly") next.setDate(next.getDate() + 7);
  else if (sub.cycle === "custom") next.setDate(next.getDate() + Math.max(1, Number(sub.customDays) || 30));
  else if (sub.cycle === "yearly") return anchoredDate(date.getFullYear() + 1, date.getMonth(), anchorDayOf(sub, date));
  else return anchoredDate(date.getFullYear(), date.getMonth() + 1, anchorDayOf(sub, date));
  return next;
}

function nextRenewal(sub) {
  const date = parseDate(sub.renewalDate);
  const today = todayStart();
  if (!sub.autoRenew || date >= today) return date;
  // 오래된 시작일도 한 번에 계산한다 (반복 횟수 제한에 걸려 과거에 머무르지 않도록).
  if (sub.cycle === "weekly" || sub.cycle === "custom") {
    const step = sub.cycle === "weekly" ? 7 : Math.max(1, Number(sub.customDays) || 30);
    const diffDays = Math.round((today - date) / 86400000);
    const next = new Date(date);
    next.setDate(next.getDate() + Math.ceil(diffDays / step) * step);
    return next;
  }
  const anchorDay = anchorDayOf(sub, date);
  if (sub.cycle === "yearly") {
    let candidate = anchoredDate(today.getFullYear(), date.getMonth(), anchorDay);
    if (candidate < today) candidate = anchoredDate(today.getFullYear() + 1, date.getMonth(), anchorDay);
    return candidate;
  }
  const months = (today.getFullYear() - date.getFullYear()) * 12 + today.getMonth() - date.getMonth();
  let candidate = anchoredDate(date.getFullYear(), date.getMonth() + months, anchorDay);
  if (candidate < today) candidate = anchoredDate(date.getFullYear(), date.getMonth() + months + 1, anchorDay);
  return candidate;
}

function daysUntil(date) {
  return Math.round((date - todayStart()) / 86400000);
}

function cycleLabel(sub) {
  if (sub.cycle === "weekly") return "매주";
  if (sub.cycle === "yearly") return "매년";
  if (sub.cycle === "custom") return `${sub.customDays || 30}일마다`;
  return "매월";
}

function monthlyEquivalent(sub) {
  const price = Number(sub.price) || 0;
  if (!price) return 0;
  if (sub.cycle === "weekly") return price * 52 / 12;
  if (sub.cycle === "yearly") return price / 12;
  if (sub.cycle === "custom") return price * 30.44 / Math.max(1, Number(sub.customDays) || 30);
  return price;
}

// 월 환산 합계 반올림: 원·엔은 1단위, 달러·유로는 센트 단위까지만 (달러 단위로 뭉개지 않음)
function roundMonthly(amount, currency) {
  const factor = currency === "KRW" || currency === "JPY" ? 1 : 100;
  return Math.round(amount * factor) / factor;
}

function formatMoney(amount, currency) {
  try {
    return new Intl.NumberFormat("ko-KR", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "KRW" || currency === "JPY" ? 0 : 2,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString("ko-KR")} ${currency}`;
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function enriched() {
  return subscriptions
    .map((sub) => {
      const date = nextRenewal(sub);
      return { ...sub, _date: date, _days: daysUntil(date) };
    })
    .sort((a, b) => a._date - b._date || a.name.localeCompare(b.name, "ko"));
}

function render() {
  const all = enriched();
  const query = els.search.value.trim().toLowerCase();
  const visible = query
    ? all.filter((sub) => [sub.name, sub.category, sub.memo].join(" ").toLowerCase().includes(query))
    : all;

  els.statTotal.textContent = `${all.length}개`;
  els.statUpcoming.textContent = `${all.filter((sub) => sub._days >= 0 && sub._days <= 30).length}개`;

  const next = all.find((sub) => sub._days >= 0);
  els.statNext.textContent = next ? `${next.name} · ${next._days === 0 ? "오늘" : `D-${next._days}`}` : "-";

  const monthlyByCurrency = {};
  for (const sub of all) {
    const amount = monthlyEquivalent(sub);
    if (amount) monthlyByCurrency[sub.currency] = (monthlyByCurrency[sub.currency] || 0) + amount;
  }
  const monthlyText = Object.entries(monthlyByCurrency)
    .map(([currency, amount]) => formatMoney(roundMonthly(amount, currency), currency))
    .join(" + ");
  els.statMonthly.textContent = monthlyText || "-";

  els.empty.hidden = visible.length > 0;
  els.empty.textContent = all.length
    ? "검색 결과가 없어요."
    : "아직 등록된 구독이 없어요. 첫 구독을 추가해 보세요.";

  els.list.innerHTML = visible.map((sub) => {
    const badgeClass = sub._days < 0 ? "expired" : sub._days <= Number(sub.remindDays || 0) ? "urgent" : sub._days <= 30 ? "soon" : "";
    const badgeText = sub._days < 0 ? `${Math.abs(sub._days)}일 지남` : sub._days === 0 ? "오늘 갱신" : `D-${sub._days}`;
    const priceText = sub.price === null || sub.price === undefined || sub.price === "" ? "금액 미입력" : formatMoney(Number(sub.price), sub.currency);
    const dateText = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "short" }).format(sub._date);

    return `
      <article class="item">
        <div>
          <h3>${escapeHtml(sub.name)} <span class="badge ${badgeClass}">${badgeText}</span></h3>
          <div class="meta">
            ${dateText} · ${cycleLabel(sub)} · ${priceText}
            ${sub.category ? ` · ${escapeHtml(sub.category)}` : ""}
            · ${sub.autoRenew ? "자동 갱신" : "자동 갱신 아님"}
            · ${Number(sub.remindDays || 0)}일 전 알림 표시
          </div>
          ${sub.memo ? `<div class="memo">${escapeHtml(sub.memo)}</div>` : ""}
        </div>
        <div class="item-actions">
          <button type="button" data-action="renewed" data-id="${escapeHtml(sub.id)}">갱신 완료</button>
          <button type="button" data-action="edit" data-id="${escapeHtml(sub.id)}">수정</button>
          <button type="button" data-action="delete" data-id="${escapeHtml(sub.id)}">삭제</button>
        </div>
      </article>`;
  }).join("");
}

function resetForm() {
  els.form.reset();
  els.editId.value = "";
  els.autoRenew.checked = true;
  els.remindDays.value = "3";
  els.formTitle.textContent = "구독 추가";
  els.submitBtn.textContent = "추가하기";
  els.cancelEditBtn.hidden = true;
  els.customDaysWrap.hidden = true;
  els.customDays.required = false; // 숨긴 필수 입력이 다음 제출을 막지 않도록
}

els.cycle.addEventListener("change", () => {
  els.customDaysWrap.hidden = els.cycle.value !== "custom";
  els.customDays.required = els.cycle.value === "custom";
});

els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = {
    id: els.editId.value || makeId(),
    name: els.name.value.trim(),
    renewalDate: els.renewalDate.value,
    cycle: els.cycle.value,
    customDays: els.cycle.value === "custom" ? Number(els.customDays.value) : null,
    price: els.price.value === "" ? null : Number(els.price.value),
    currency: els.currency.value,
    category: els.category.value.trim(),
    remindDays: Number(els.remindDays.value),
    autoRenew: els.autoRenew.checked,
    memo: els.memo.value.trim(),
    anchorDay: isValidDateString(els.renewalDate.value) ? parseDate(els.renewalDate.value).getDate() : 1,
  };

  if (!data.name) {
    alert("서비스 이름을 입력해 주세요.");
    els.name.focus();
    return;
  }
  if (!isValidDateString(data.renewalDate)) {
    alert("다음 갱신일을 올바르게 입력해 주세요.");
    els.renewalDate.focus();
    return;
  }
  if (data.cycle === "custom" && (!Number.isInteger(data.customDays) || data.customDays < 1 || data.customDays > 3650)) {
    alert("주기 일수는 1~3650 사이의 정수로 입력해 주세요.");
    els.customDays.focus();
    return;
  }
  if (data.price !== null && (!Number.isFinite(data.price) || data.price < 0)) {
    alert("금액은 0 이상으로 입력해 주세요.");
    els.price.focus();
    return;
  }

  // 수정 화면의 날짜는 자동 이동된 다음 갱신일이라, 사용자가 바꾸지 않았다면
  // 원래 기준일(예: 매월 31일)을 유지한다. 2월에 이름만 고쳐도 31일이 28일로 굳지 않도록.
  if (els.editId.value) {
    const existing = subscriptions.find((sub) => sub.id === data.id);
    if (existing && data.renewalDate === formatDateInput(nextRenewal(existing))) {
      data.anchorDay = anchorDayOf(existing, parseDate(existing.renewalDate));
    }
  }

  if (els.editId.value) {
    subscriptions = subscriptions.map((sub) => sub.id === data.id ? data : sub);
  } else {
    subscriptions.push(data);
  }
  save();
  resetForm();
  render();
});

els.cancelEditBtn.addEventListener("click", resetForm);
els.search.addEventListener("input", render);

els.list.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const sub = subscriptions.find((item) => item.id === button.dataset.id);
  if (!sub) return;

  if (button.dataset.action === "delete") {
    if (!confirm(`"${sub.name}" 구독을 삭제할까요?`)) return;
    subscriptions = subscriptions.filter((item) => item.id !== sub.id);
  }

  if (button.dataset.action === "renewed") {
    const current = nextRenewal(sub);
    sub.anchorDay = anchorDayOf(sub, parseDate(sub.renewalDate));
    sub.renewalDate = formatDateInput(addCycle(current, sub));
  }

  if (button.dataset.action === "edit") {
    els.editId.value = sub.id;
    els.name.value = sub.name;
    els.renewalDate.value = formatDateInput(nextRenewal(sub));
    els.cycle.value = sub.cycle;
    els.customDays.value = sub.customDays || "";
    els.customDaysWrap.hidden = sub.cycle !== "custom";
    els.customDays.required = sub.cycle === "custom";
    els.price.value = sub.price ?? "";
    els.currency.value = sub.currency || "KRW";
    els.category.value = sub.category || "";
    els.remindDays.value = String(sub.remindDays ?? 3);
    els.autoRenew.checked = Boolean(sub.autoRenew);
    els.memo.value = sub.memo || "";
    els.formTitle.textContent = "구독 수정";
    els.submitBtn.textContent = "수정 저장";
    els.cancelEditBtn.hidden = false;
    els.name.focus();
    return;
  }

  save();
  render();
});

els.exportBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(subscriptions, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `subscriptions-backup-${formatDateInput(new Date())}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

els.importInput.addEventListener("change", async () => {
  const file = els.importInput.files[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!Array.isArray(parsed)) throw new Error("배열 형식이 아닙니다.");
    const clean = sanitizeSubscriptions(parsed);
    if (parsed.length && !clean.length) throw new Error("가져올 수 있는 구독 항목이 없습니다. 기존 목록은 그대로 둡니다.");
    if (!confirm("현재 목록을 백업 파일 내용으로 교체할까요?")) return;
    subscriptions = clean;
    save();
    render();
  } catch (error) {
    alert(`백업을 가져오지 못했어요: ${error.message}`);
  } finally {
    els.importInput.value = "";
  }
});

render();
