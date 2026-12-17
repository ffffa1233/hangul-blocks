(function () {
  "use strict";
  const E = window.StrategyLabEngine;
  const $ = (s) => document.querySelector(s);
  const STORAGE_KEY = "infinite-buying-dongpa-lab:v1";

  const INPUT_IDS = [
    "inCash", "inShares", "inAvgCost", "inPrevClose", "inCurrentPrice",
    "inRsi", "inPreset", "inSplits", "inTargetPct", "inT", "inFirstMarkup",
    "inReverse", "inFirstReverse", "inReverseStar",
    "simSource", "simScenario", "simDays", "simStartPrice", "simVol", "simDrift",
    "simSeed", "simCapital", "simFee",
  ];

  let dongpaParams = structuredClone(E.DONGPA_DEFAULTS);
  let journal = [];
  let lastSheets = null;
  let lastSim = null;
  let logStrategy = "muhan";

  const money = (v) => Number.isFinite(Number(v))
    ? "$" + Number(v).toLocaleString("en-US", {
        minimumFractionDigits: 2, maximumFractionDigits: 2,
      })
    : "$—";
  const pct = (v) => Number.isFinite(Number(v))
    ? `${Number(v).toLocaleString("ko-KR", { maximumFractionDigits: 2 })}%`
    : "—%";
  const esc = (v) => String(v ?? "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#039;");
  const val = (id) => Number(document.getElementById(id).value) || 0;

  /* ---------- 저장 ---------- */
  function collectInputs() {
    const inputs = {};
    for (const id of INPUT_IDS) {
      const el = document.getElementById(id);
      inputs[id] = el.type === "checkbox" ? el.checked : el.value;
    }
    return inputs;
  }
  function sanitizeJournal(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((e) => e && typeof e === "object")
      .map((e, i) => ({
        id: Number(e.id) || Date.now() + i,
        date: String(e.date ?? ""),
        memo: String(e.memo ?? ""),
        text: String(e.text ?? ""),
      }));
  }
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        inputs: collectInputs(), dongpaParams, journal,
      }));
      return true;
    } catch { return false; }
  }
  function load() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!parsed) return;
      // 깨진 저장/가져오기 데이터가 앱을 죽이지 않게 검증해서 복원한다.
      dongpaParams = E.sanitizeDongpaParams(parsed.dongpaParams);
      journal = sanitizeJournal(parsed.journal);
      if (parsed.inputs && typeof parsed.inputs === "object") {
        for (const id of INPUT_IDS) {
          if (!(id in parsed.inputs)) continue;
          const v = parsed.inputs[id];
          if (!["string", "number", "boolean"].includes(typeof v)) continue;
          const el = document.getElementById(id);
          if (el.type === "checkbox") el.checked = Boolean(v);
          // 없는 선택지 값을 넣으면 드롭다운이 빈칸으로 보인다. 옵션에 있는 값만 복원.
          else if (el.tagName === "SELECT" &&
                   ![...el.options].some((o) => o.value === String(v))) continue;
          else el.value = v;
        }
      }
    } catch { /* 손상된 저장은 무시 */ }
  }

  /* ---------- 탭 ---------- */
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t === tab));
      document.querySelectorAll(".panel").forEach((p) =>
        p.classList.toggle("active", p.id === `panel-${tab.dataset.tab}`));
      if (tab.dataset.tab === "simulation" && lastSim) drawChart();
    });
  });

  /* ---------- 주문표 ---------- */
  function orderRows(orders, side) {
    if (!orders.length) return `<tr><td colspan="5">주문 없음</td></tr>`;
    return orders.map((o) => `
      <tr>
        <td>${esc(o.label)}</td>
        <td>${esc(o.type)}</td>
        <td>${money(o.price)}</td>
        <td class="${side}">${o.qty.toLocaleString("ko-KR")}주</td>
        <td>${money(o.amount)}</td>
      </tr>`).join("");
  }

  function sheetHtml(sheet, statsHtml) {
    return `
      <div class="phase-line">${statsHtml}</div>
      <div class="table-wrap"><table>
        <thead><tr><th>주문</th><th>방식</th><th>가격</th><th>수량</th><th>금액</th></tr></thead>
        <tbody>
          ${orderRows(sheet.buyOrders, "buy")}
          ${orderRows(sheet.sellOrders, "sell")}
        </tbody>
      </table></div>
      <p class="hint">
        매수 전부 체결 시 예상 사용액 ${money(sheet.estimatedBuyTotal)} ·
        남는 현금 ${money(sheet.leftoverCashIfAllBuyFill)}<br />${esc(sheet.note)}
      </p>`;
  }

  function calculate() {
    const shared = {
      cash: val("inCash"), shares: val("inShares"),
      avgCost: val("inAvgCost"), prevClose: val("inPrevClose"),
      currentPrice: val("inCurrentPrice"),
    };
    const muhan = E.muhanOrders({
      ...shared,
      T: val("inT"), splits: val("inSplits"), targetPct: val("inTargetPct"),
      firstBuyMarkupPct: val("inFirstMarkup"),
      reverse: $("#inReverse").checked,
      firstReverseDay: $("#inFirstReverse").checked,
      reverseStarPrice: $("#inReverseStar").value === "" ? null : val("inReverseStar"),
    });
    const dongpa = E.dongpaOrders({
      ...shared, rsi: $("#inRsi").value === "" ? null : val("inRsi"),
      params: dongpaParams,
    });
    lastSheets = { muhan, dongpa, shared };

    $("#muhanSheet").innerHTML = sheetHtml(muhan, `
      <span class="stat">단계<strong>${esc(muhan.phase)}</strong></span>
      <span class="stat">1회 매수금<strong>${money(muhan.dailyAmount)}</strong></span>
      <span class="stat">별%<strong>${pct(muhan.starPct)}</strong></span>
      <span class="stat">${muhan.reverseStarPrice != null ? "리버스 별지점" : "별지점"}<strong>${muhan.reverseStarPrice != null ? money(muhan.reverseStarPrice) : muhan.starPrice ? money(muhan.starPrice) : "-"}</strong></span>
      <span class="stat">T값<strong>${muhan.T} / ${muhan.splits}</strong></span>`);

    $("#dongpaSheet").innerHTML = sheetHtml(dongpa, `
      <span class="stat">모드<strong>${esc(dongpa.phase)}</strong></span>
      <span class="stat">평단 대비<strong>${pct(dongpa.returnPct)}</strong></span>
      <span class="stat">기본 1회분<strong>${money(dongpa.baseBuyAmount)}</strong></span>
      <span class="stat">매수 배율<strong>×${dongpa.buyRatio}</strong></span>
      <span class="stat">매도 비율<strong>${pct(dongpa.sellRatio * 100)}</strong></span>`);
    save();
  }

  $("#calcBtn").addEventListener("click", calculate);
  $("#inPreset").addEventListener("change", (e) => {
    if (e.target.value !== "custom") $("#inTargetPct").value = e.target.value;
    calculate();
  });
  INPUT_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    // 시뮬레이션 입력도 실행 버튼을 누르기 전에 저장되게 한다.
    el.addEventListener("input", save);
    el.addEventListener("change", save);
    if (id.startsWith("in")) el.addEventListener("change", calculate);
  });

  /* ---------- 동파법형 설정 ---------- */
  const DP_FIELDS = [
    ["dpSplits", "splits"], ["dpRsiPeriod", "rsiPeriod"],
    ["dpRsiThreshold", "rsiSafetyThreshold"], ["dpSafetyBuyMult", "safetyBuyMultiplier"],
    ["dpSafetySellMult", "safetySellMultiplier"], ["dpSafetySellAdd", "safetySellAddPct"],
    ["dpTargetSellPct", "targetSellPct"], ["dpFirstMarkup", "firstBuyMarkupPct"],
  ];

  function renderDongpaSettings() {
    for (const [id, key] of DP_FIELDS) document.getElementById(id).value = dongpaParams[key];
    const tbody = $("#bandTable tbody");
    tbody.innerHTML = dongpaParams.bands.map((band, i) => `
      <tr>
        <td><input type="number" step="any" data-band="${i}" data-field="minReturnPct" value="${band.minReturnPct}" aria-label="구간 시작 수익률" /></td>
        <td><input type="number" step="any" min="0" data-band="${i}" data-field="buyRatio" value="${band.buyRatio}" aria-label="매수 배율" /></td>
        <td><input type="number" step="any" min="0" max="1" data-band="${i}" data-field="sellRatio" value="${band.sellRatio}" aria-label="매도 비율" /></td>
      </tr>`).join("");
  }

  function readDongpaSettings() {
    // 빈칸을 0으로 읽으면 분할 수 0→전액 매수 같은 사고가 나므로 기존 값을 유지한다.
    for (const [id, key] of DP_FIELDS) {
      const raw = document.getElementById(id).value;
      if (raw !== "" && Number.isFinite(Number(raw))) dongpaParams[key] = Number(raw);
    }
    document.querySelectorAll("#bandTable input").forEach((input) => {
      if (input.value === "" || !Number.isFinite(Number(input.value))) return;
      dongpaParams.bands[Number(input.dataset.band)][input.dataset.field] =
        Number(input.value);
    });
    dongpaParams = E.sanitizeDongpaParams(dongpaParams);
    renderDongpaSettings(); // 제한된 값을 화면에도 그대로 보여준다
  }

  $("#applyDongpaBtn").addEventListener("click", () => {
    readDongpaSettings();
    calculate();
    document.querySelector('[data-tab="calculator"]').click();
  });
  $("#resetDongpaBtn").addEventListener("click", () => {
    dongpaParams = structuredClone(E.DONGPA_DEFAULTS);
    renderDongpaSettings();
    calculate();
  });

  /* ---------- 시뮬레이션 ---------- */
  $("#simSource").addEventListener("change", (e) => {
    $("#csvWrap").hidden = e.target.value !== "csv";
    save();
  });
  $("#simScenario").addEventListener("change", (e) => {
    const scenario = E.SCENARIOS[e.target.value];
    if (scenario) {
      $("#simVol").value = scenario.volPct;
      $("#simDrift").value = scenario.driftPct;
    }
    save();
  });
  $("#csvFile").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (file) $("#simCsv").value = await file.text();
  });

  function runSimulation() {
    let closes, dates = [];
    if ($("#simSource").value === "csv") {
      const parsed = E.parseCSVCloses($("#simCsv").value);
      closes = parsed.closes;
      dates = parsed.dates;
      if (closes.length < 10) {
        alert("CSV 종가가 10개 이상 필요합니다. 한 줄에 날짜,종가 또는 종가만 넣어 주세요.");
        return;
      }
    } else {
      closes = E.syntheticSeries({
        scenario: $("#simScenario").value,
        days: val("simDays"), startPrice: val("simStartPrice"),
        volPct: val("simVol"), driftPct: val("simDrift"), seed: val("simSeed"),
      });
    }

    lastSim = E.simulate(closes, {
      capital: val("simCapital"), feePct: val("simFee"), dates,
      muhan: {
        splits: val("inSplits"), targetPct: val("inTargetPct"),
        firstBuyMarkupPct: val("inFirstMarkup"),
      },
      dongpa: dongpaParams,
    });
    $("#simResultCard").hidden = false;
    renderMetrics();
    renderLog();
    drawChart();
    save();
  }
  $("#runSimBtn").addEventListener("click", runSimulation);

  function renderMetrics() {
    const rows = [
      ["최종 자산", (m) => money(m.finalEquity)],
      ["총수익률", (m) => pct(m.totalReturnPct)],
      ["최대 낙폭 (MDD)", (m) => pct(m.mddPct)],
      ["최대 투입 금액", (m) => `${money(m.maxDeployed)} (${pct(m.maxDeployedPct)})`],
      ["거래 횟수", (m) => `${m.trades}회`],
      ["완료한 회차", (m) => `${m.cycles}회 (이익 ${m.cycleWins} · 손실 ${m.cycleLosses})`],
      ["총 수수료", (m) => money(m.totalFees)],
      ["종료 시 보유", (m) => `${m.endShares}주 · 현금 ${money(m.endCash)}`],
    ];
    $("#metricsTable").innerHTML = `
      <thead><tr><th>지표</th><th>무한매수법</th><th>동파법형</th><th>그냥 보유</th></tr></thead>
      <tbody>${rows.map(([label, fmt]) => `
        <tr><td>${label}</td>
          <td>${fmt(lastSim.muhan.metrics)}</td>
          <td>${fmt(lastSim.dongpa.metrics)}</td>
          <td>${fmt(lastSim.hold.metrics)}</td></tr>`).join("")}
      </tbody>`;

    const m = lastSim.muhan.metrics;
    const d = lastSim.dongpa.metrics;
    const h = lastSim.hold.metrics;
    $("#simVerdict").textContent =
      `이 가격 흐름에서는 무한매수법 ${pct(m.totalReturnPct)} (MDD ${pct(m.mddPct)}, 최대 투입 ${pct(m.maxDeployedPct)}), ` +
      `동파법형 ${pct(d.totalReturnPct)} (MDD ${pct(d.mddPct)}, 최대 투입 ${pct(d.maxDeployedPct)}), ` +
      `그냥 보유 ${pct(h.totalReturnPct)} (MDD ${pct(h.mddPct)})였습니다. ` +
      `수익률만 보지 말고 낙폭과 투입 비중, 거래 횟수를 함께 보세요. ` +
      `시나리오·시드·기준값을 바꾸면 순위는 쉽게 뒤집힐 수 있으며, 어느 쪽이 더 낫다는 결론은 이 한 번의 계산으로 낼 수 없습니다.`;
  }

  const LOG_LIMIT = 1000;
  function renderLog() {
    const allTrades = lastSim[logStrategy].state.trades;
    // 수천 건을 한 번에 그리면 모바일에서 화면이 멈추므로 최근 것만 표시한다.
    const trades = allTrades.slice(-LOG_LIMIT);
    $("#logNote").textContent = allTrades.length > LOG_LIMIT
      ? `전체 ${allTrades.length.toLocaleString("ko-KR")}건 중 최근 ${LOG_LIMIT.toLocaleString("ko-KR")}건만 표시합니다.`
      : "";
    $("#tradeLog").innerHTML = `
      <thead><tr><th>일차</th><th>구분</th><th>주문</th><th>체결가</th><th>수량</th><th>금액</th><th>보유</th><th>현금</th></tr></thead>
      <tbody>${trades.length ? trades.map((t) => `
        <tr>
          <td>${t.date ? esc(t.date) : t.day}</td>
          <td class="${t.side}">${t.side === "buy" ? "매수" : "매도"}</td>
          <td>${esc(t.label)}</td>
          <td>${money(t.price)}</td>
          <td>${t.qty}주</td>
          <td>${money(t.amount)}</td>
          <td>${t.sharesAfter}주</td>
          <td>${money(t.cashAfter)}</td>
        </tr>`).join("") : `<tr><td colspan="8">거래가 없습니다.</td></tr>`}
      </tbody>`;
  }

  $("#logToggle").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-log]");
    if (!chip || !lastSim) return;
    logStrategy = chip.dataset.log;
    document.querySelectorAll("#logToggle .chip").forEach((c) =>
      c.classList.toggle("active", c === chip));
    renderLog();
  });

  function drawChart() {
    const canvas = $("#equityChart");
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height || !lastSim) return;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const darkMode = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const series = [
      { data: lastSim.muhan.state.equityCurve, color: darkMode ? "#a5b4fc" : "#4f46e5" },
      { data: lastSim.dongpa.state.equityCurve, color: darkMode ? "#22d3ee" : "#0891b2" },
      { data: lastSim.hold.state.equityCurve, color: "#9ca3af" },
    ];
    const all = series.flatMap((s) => s.data).filter(Number.isFinite);
    if (!all.length) return;
    let min = Math.min(...all);
    let max = Math.max(...all);
    if (min === max) { min -= 1; max += 1; }
    const pad = (max - min) * 0.08;
    min -= pad; max += pad;
    const fmtAxis = (v) => Math.abs(v) >= 1e6
      ? "$" + (v / 1e6).toLocaleString("en-US", { maximumFractionDigits: 2 }) + "M"
      : "$" + Math.round(v).toLocaleString("en-US");
    ctx.font = "12px system-ui, sans-serif";
    const left = Math.max(48, ...[min, max].map((v) => ctx.measureText(fmtAxis(v)).width + 12));
    const right = 12, top = 12, bottom = 26;
    const x = (i, n) => left + (width - left - right) * (n <= 1 ? 0 : i / (n - 1));
    const y = (v) => top + (height - top - bottom) * (1 - (v - min) / (max - min));

    ctx.strokeStyle = darkMode ? "#2c3040" : "#e3e6ef";
    ctx.fillStyle = darkMode ? "#a4aabe" : "#687084";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const value = min + (max - min) * i / 4;
      const yy = y(value);
      ctx.beginPath(); ctx.moveTo(left, yy); ctx.lineTo(width - right, yy); ctx.stroke();
      ctx.fillText(fmtAxis(value), 4, yy + 4);
    }
    for (const s of series) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      s.data.forEach((v, i) => {
        if (i === 0) ctx.moveTo(x(i, s.data.length), y(v));
        else ctx.lineTo(x(i, s.data.length), y(v));
      });
      ctx.stroke();
    }
  }
  window.addEventListener("resize", () => { if (lastSim) drawChart(); });
  // 시스템 다크모드가 바뀌면(일몰 자동 전환 등) 차트 색도 따라가게 다시 그린다
  window.matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", () => { if (lastSim) drawChart(); });

  /* ---------- 기록 ---------- */
  function sheetSummary(name, sheet) {
    const lines = [...sheet.buyOrders, ...sheet.sellOrders]
      .filter((o) => o.qty > 0)
      .map((o) => `${o.side === "buy" ? "매수" : "매도"} ${o.label}: ${money(o.price)} × ${o.qty}주 (${o.type})`);
    return `${name} [${sheet.phase}]\n${lines.length ? lines.join("\n") : "주문 없음"}`;
  }

  $("#saveJournalBtn").addEventListener("click", () => {
    if (!lastSheets) calculate();
    const memo = prompt("기록 메모 (선택)", "");
    if (memo === null) return; // 취소하면 저장하지 않는다
    journal.unshift({
      id: Date.now(),
      date: new Date().toLocaleString("ko-KR"),
      memo,
      text: `${sheetSummary("무한매수법", lastSheets.muhan)}\n\n${sheetSummary("동파법형", lastSheets.dongpa)}`,
    });
    renderJournal();
    alert(save()
      ? "기록 탭에 저장했어요."
      : "기록을 화면에는 남겼지만 브라우저 저장에 실패했어요. 저장 공간을 확인해 주세요.");
  });

  function renderJournal() {
    $("#journalEmpty").hidden = journal.length > 0;
    $("#journalList").innerHTML = journal.map((entry) => `
      <article class="journal-item">
        <h3>${esc(entry.date)}${entry.memo ? ` · ${esc(entry.memo)}` : ""}</h3>
        <pre>${esc(entry.text)}</pre>
        <button type="button" class="ghost danger" data-delete-journal="${entry.id}">삭제</button>
      </article>`).join("");
  }
  $("#journalList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-delete-journal]");
    if (!btn) return;
    journal = journal.filter((entry) => entry.id !== Number(btn.dataset.deleteJournal));
    renderJournal();
    save();
  });

  /* ---------- 백업 ---------- */
  $("#exportBtn").addEventListener("click", () => {
    readDongpaSettings(); // 적용 전 편집도 화면 값 기준으로 백업한다
    const blob = new Blob([JSON.stringify({
      inputs: collectInputs(), dongpaParams, journal,
    }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "infinite-buying-dongpa-lab-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  });
  $("#importInput").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      // 백업 파일 모양이 아니면 거부한다. {}·[] 같은 엉뚱한 JSON을 고르면
      // 경고 없이 기존 입력·기록이 빈 값으로 덮어써지던 문제 방지.
      const hasShape = parsed && typeof parsed === "object" && !Array.isArray(parsed) && (
        (parsed.inputs && typeof parsed.inputs === "object" && !Array.isArray(parsed.inputs)) ||
        (parsed.dongpaParams && typeof parsed.dongpaParams === "object" && !Array.isArray(parsed.dongpaParams)) ||
        Array.isArray(parsed.journal));
      if (!hasShape) throw new Error("invalid backup");
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        inputs: parsed.inputs && typeof parsed.inputs === "object" ? parsed.inputs : {},
        dongpaParams: E.sanitizeDongpaParams(parsed.dongpaParams),
        journal: sanitizeJournal(parsed.journal),
      }));
      location.reload();
    } catch {
      alert("백업 파일을 읽지 못했어요.");
    }
  });
  $("#resetAllBtn").addEventListener("click", () => {
    if (!confirm("입력값, 동파법형 기준값, 기록을 모두 초기화할까요?")) return;
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  });

  document.querySelectorAll(".file-label").forEach((label) => {
    label.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        label.querySelector("input[type=file]")?.click();
      }
    });
  });

  /* ---------- 초기화 ---------- */
  load();
  renderDongpaSettings();
  renderJournal();
  $("#csvWrap").hidden = $("#simSource").value !== "csv";
  calculate();
})();
