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

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
}

function parseDate(value) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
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

function addCycle(date, sub) {
  const next = new Date(date);
  if (sub.cycle === "weekly") next.setDate(next.getDate() + 7);
  else if (sub.cycle === "yearly") next.setFullYear(next.getFullYear() + 1);
  else if (sub.cycle === "custom") next.setDate(next.getDate() + Math.max(1, Number(sub.customDays) || 30));
  else next.setMonth(next.getMonth() + 1);
  return next;
}

function nextRenewal(sub) {
  let date = parseDate(sub.renewalDate);
  if (!sub.autoRenew) return date;
  const today = todayStart();
  let guard = 0;
  while (date < today && guard < 1000) {
    date = addCycle(date, sub);
    guard += 1;
  }
  return date;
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
    .map(([currency, amount]) => formatMoney(Math.round(amount), currency))
    .join(" + ");
  els.statMonthly.textContent = monthlyText || "-";

  els.empty.hidden = visible.length > 0;
  els.empty.textContent = all.length
    ? "검색 결과가 없어요."
    : "아직 등록된 구독이 없어요. 왼쪽에서 첫 구독을 추가해 보세요.";

  els.list.innerHTML = visible.map((sub) => {
    const badgeClass = sub._days < 0 ? "expired" : sub._days <= Number(sub.remindDays || 0) ? "urgent" : sub._days <= 30 ? "soon" : "";
    const badgeText = sub._days < 0 ? `${Math.abs(sub._days)}일 지남` : sub._days === 0 ? "오늘 갱신" : `D-${sub._days}`;
    const priceText = Number(sub.price) ? formatMoney(Number(sub.price), sub.currency) : "금액 미입력";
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
          <button type="button" data-action="renewed" data-id="${sub.id}">갱신 완료</button>
          <button type="button" data-action="edit" data-id="${sub.id}">수정</button>
          <button type="button" data-action="delete" data-id="${sub.id}">삭제</button>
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
}

els.cycle.addEventListener("change", () => {
  els.customDaysWrap.hidden = els.cycle.value !== "custom";
  els.customDays.required = els.cycle.value === "custom";
});

els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = {
    id: els.editId.value || crypto.randomUUID(),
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
  };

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
    sub.renewalDate = formatDateInput(addCycle(current, sub));
  }

  if (button.dataset.action === "edit") {
    els.editId.value = sub.id;
    els.name.value = sub.name;
    els.renewalDate.value = formatDateInput(nextRenewal(sub));
    els.cycle.value = sub.cycle;
    els.customDays.value = sub.customDays || "";
    els.customDaysWrap.hidden = sub.cycle !== "custom";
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
    if (!confirm("현재 목록을 백업 파일 내용으로 교체할까요?")) return;
    subscriptions = parsed.filter((sub) => sub && sub.name && sub.renewalDate);
    save();
    render();
  } catch (error) {
    alert(`백업을 가져오지 못했어요: ${error.message}`);
  } finally {
    els.importInput.value = "";
  }
});

render();
