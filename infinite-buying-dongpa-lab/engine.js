/*
 * 무한매수법 vs 동파법형 비교 실험실 — 계산 엔진
 *
 * - 무한매수법: 공개된 V4 계열 요약 규칙을 연속 체결 비율 방식으로 구현한
 *   교육용 근사 모델입니다. 원작자의 공식 규칙이 개정되면 그쪽이 우선합니다.
 * - 동파법형: 동파법(동적파도타기)의 세부 공식 규칙이 완전히 공개되어 있지
 *   않아, 공개적으로 언급된 RSI 안전모드 개념을 바탕으로 만든
 *   "기준값 조절 가능 모델"입니다. 공식 동파법이 아닙니다.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.StrategyLabEngine = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const num = (v, fallback = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  };
  const floorShares = (budget, price) =>
    price > 0 && budget > 0 ? Math.max(0, Math.floor(budget / price)) : 0;
  const round2 = (v) => Math.round(v * 100) / 100;
  // 극단 입력에서도 음수·0원 주문가나 NaN이 나오지 않게 범위를 강제한다.
  const clampNum = (v, lo, hi, fallback) => clamp(num(v, fallback), lo, hi);
  // 주문가는 센트 단위로 확정하고, 수량·금액도 이 가격 기준으로 계산해
  // 표의 가격×수량과 금액이 어긋나지 않게 한다.
  const price2 = (v) => (v > 0 ? Math.max(0.01, round2(v)) : 0);

  /* ---------------- RSI (Wilder) ---------------- */
  function computeRSI(closes, period = 14) {
    const p = clamp(Math.floor(num(period, 14)) || 14, 2, 500);
    if (!Array.isArray(closes) || closes.length < p + 1) return null;
    if (closes.some((c) => !Number.isFinite(Number(c)))) return null;
    let gain = 0;
    let loss = 0;
    for (let i = 1; i <= p; i++) {
      const diff = closes[i] - closes[i - 1];
      if (diff >= 0) gain += diff;
      else loss -= diff;
    }
    gain /= p;
    loss /= p;
    for (let i = p + 1; i < closes.length; i++) {
      const diff = closes[i] - closes[i - 1];
      gain = (gain * (p - 1) + Math.max(diff, 0)) / p;
      loss = (loss * (p - 1) + Math.max(-diff, 0)) / p;
    }
    if (loss === 0) return gain === 0 ? 50 : 100;
    if (gain === 0) return 0;
    return 100 - 100 / (1 + gain / loss);
  }

  /* ---------------- 무한매수법 ---------------- */
  const MUHAN_DEFAULTS = {
    splits: 40,
    targetPct: 15,
    firstBuyMarkupPct: 12,
  };

  function muhanStarPct(targetPct, splits, T) {
    return targetPct * (1 - (2 * T) / splits);
  }

  function muhanDailyAmount(cash, splits, T) {
    const remaining = splits - T;
    if (remaining <= 0 || cash <= 0) return 0;
    return cash / remaining;
  }

  /*
   * 오늘의 무한매수법 주문표.
   * input: { cash, shares, avgCost, T, splits, targetPct, prevClose,
   *          firstBuyMarkupPct, reverse, firstReverseDay, reverseStarPrice,
   *          recentCloses }
   */
  function muhanOrders(input) {
    const cash = Math.max(0, num(input.cash));
    const shares = Math.max(0, Math.floor(num(input.shares)));
    const avgCost = Math.max(0, num(input.avgCost));
    const splits = clamp(Math.floor(num(input.splits, 40)) || 40, 2, 200);
    // 목표%가 ±100을 넘으면 별지점/목표가가 음수가 되므로 가격 양수 범위(-99~99)로 제한
    const targetPct = clampNum(input.targetPct, -99, 99, 15);
    const T = clamp(num(input.T), 0, splits);
    const prevClose = Math.max(0, num(input.prevClose));
    const markup = clampNum(input.firstBuyMarkupPct, -99, 1000, 12);
    const D = muhanDailyAmount(cash, splits, T);
    const starPct = muhanStarPct(targetPct, splits, T);
    const starPrice = avgCost > 0 ? avgCost * (1 + starPct / 100) : 0;
    const buyOrders = [];
    const sellOrders = [];
    let phase;
    let note = "";

    const addBuy = (label, rawPrice, rawBudget) => {
      const price = price2(rawPrice);
      // T가 분할에 가까우면 1회 매수금 공식값이 남은 현금을 넘을 수 있다.
      // 실제 주문 예산은 남은 현금으로 제한해 표시한다.
      const budget = clamp(num(rawBudget), 0, cash);
      const qty = floorShares(budget, price);
      buyOrders.push({
        label, side: "buy", type: "LOC", price,
        qty, budget: round2(budget), amount: round2(qty * price),
      });
    };
    const addSell = (label, type, rawPrice, qty) => {
      const price = price2(rawPrice);
      qty = price > 0 ? clamp(Math.floor(qty), 0, shares) : 0;
      sellOrders.push({
        label, side: "sell", type, price,
        qty, amount: round2(qty * price),
      });
    };

    if (input.reverse && shares > 0) {
      phase = "리버스모드";
      let reverseStar = num(input.reverseStarPrice);
      if (!(reverseStar > 0) && Array.isArray(input.recentCloses) && input.recentCloses.length) {
        const last5 = input.recentCloses.slice(-5);
        reverseStar = last5.reduce((a, b) => a + num(b), 0) / last5.length;
      }
      if (!(reverseStar > 0)) reverseStar = prevClose;
      const sellQty = Math.max(1, Math.floor(shares / (splits / 2)));
      if (input.firstReverseDay) {
        addSell("리버스 첫날 매도", "MOC", prevClose, sellQty);
        note = "소진 후 리버스모드 첫날: 보유 수량의 1/(분할÷2)를 종가(MOC)로 팔고, 매수는 쉬는 간이 모델입니다.";
      } else {
        addSell("리버스 매도", "LOC", reverseStar, sellQty);
        addBuy("쿼터매수 (남은 현금의 1/4)", Math.max(0.01, reverseStar - 0.01), cash / 4);
        note = "리버스 별지점(최근 5일 종가 평균) 기준 매도 + 남은 현금 1/4 쿼터매수 간이 모델입니다.";
      }
      return finishMuhan({ phase, D, T, splits, starPct, starPrice, reverseStar, buyOrders, sellOrders, cash, note });
    }

    if (shares === 0 || avgCost <= 0) {
      phase = "첫 매수";
      const price = prevClose * (1 + markup / 100);
      addBuy(`첫 매수 (전일 종가 +${markup}% LOC)`, price, D);
      note = shares > 0
        ? "보유 수량은 있지만 평단가가 없어 매도 주문을 만들 수 없습니다. 평단가를 입력해 주세요. 아래는 첫 매수 기준 계산입니다."
        : "보유 주식이 없어 1회 매수금 전액을 큰수 가격 LOC로 겁니다. 종가가 그 아래면 종가로 체결됩니다.";
      if (prevClose <= 0) note += " 전일 종가가 없어 주문 가격을 정할 수 없습니다.";
      // 보유가 없으면 별지점은 의미가 없으므로 표시하지 않는다.
      return finishMuhan({ phase, D, T, splits, starPct, starPrice: 0, buyOrders, sellOrders, cash, note });
    }

    const firstHalf = T < splits / 2;
    phase = firstHalf ? "전반전" : "후반전";
    if (firstHalf) {
      addBuy("평단가 LOC (1회분의 절반)", avgCost, D / 2);
      addBuy("별지점−0.01 LOC (1회분의 절반)", Math.max(0.01, starPrice - 0.01), D / 2);
    } else {
      addBuy("별지점−0.01 LOC (1회분 전액)", Math.max(0.01, starPrice - 0.01), D);
    }

    const quarterQty = Math.floor(shares / 4);
    addSell("쿼터매도 (보유의 1/4)", "LOC", starPrice, quarterQty);
    addSell(`목표가 매도 (평단 +${targetPct}%)`, "지정가", avgCost * (1 + targetPct / 100), shares - quarterQty);
    note = firstHalf
      ? "전반전: 1회 매수금을 평단가와 별지점에 반씩 나눠 겁니다."
      : "후반전: 별%가 음수 구간이라 별지점이 평단 아래입니다. 1회분 전액을 별지점에 겁니다.";
    return finishMuhan({ phase, D, T, splits, starPct, starPrice, buyOrders, sellOrders, cash, note });
  }

  function finishMuhan(r) {
    const buyTotal = r.buyOrders.reduce((a, o) => a + o.amount, 0);
    return {
      strategy: "muhan",
      phase: r.phase,
      dailyAmount: round2(r.D),
      T: r.T,
      splits: r.splits,
      starPct: round2(r.starPct),
      starPrice: round2(r.starPrice || 0),
      reverseStarPrice: r.reverseStar ? round2(r.reverseStar) : null,
      buyOrders: r.buyOrders,
      sellOrders: r.sellOrders,
      estimatedBuyTotal: round2(buyTotal),
      leftoverCashIfAllBuyFill: round2(Math.max(0, r.cash - buyTotal)),
      note: r.note,
    };
  }

  /* ---------------- 동파법형 (조절 가능 모델) ---------------- */
  const DONGPA_DEFAULTS = {
    splits: 20,               // 기본 1회 매수금 = 남은 현금 ÷ splits
    rsiPeriod: 14,
    rsiSafetyThreshold: 65,   // RSI가 이 값 이상이면 안전모드
    safetyBuyMultiplier: 0.5, // 안전모드 매수 축소 배율
    safetySellMultiplier: 1.5,// 안전모드 매도 확대 배율
    safetySellAddPct: 10,     // 안전모드 + 수익 구간일 때 매도 비율 가산(%p)
    targetSellPct: 10,        // 매도 지정가 = 평단 × (1 + 이 값%)
    firstBuyMarkupPct: 1,     // 첫 매수 LOC = 전일 종가 × (1 + 이 값%)
    // 평단 대비 현재가 수익률 구간별 매수 배율 / 매도 비율
    bands: [
      { minReturnPct: -100, buyRatio: 2.0, sellRatio: 0 },
      { minReturnPct: -20, buyRatio: 1.5, sellRatio: 0 },
      { minReturnPct: -10, buyRatio: 1.25, sellRatio: 0 },
      { minReturnPct: -5, buyRatio: 1.0, sellRatio: 0 },
      { minReturnPct: 0, buyRatio: 0.5, sellRatio: 0.1 },
      { minReturnPct: 5, buyRatio: 0.25, sellRatio: 0.25 },
      { minReturnPct: 10, buyRatio: 0, sellRatio: 0.5 },
      { minReturnPct: 20, buyRatio: 0, sellRatio: 1.0 },
    ],
  };

  // 저장 파일·가져오기 JSON·극단 입력이 깨져 있어도 앱이 죽거나
  // 음수 주문이 나오지 않게 기준값을 검증·제한한다.
  function sanitizeDongpaParams(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const bands = Array.isArray(src.bands) && src.bands.length
      ? src.bands.filter((b) => b && typeof b === "object").map((b) => ({
          minReturnPct: clampNum(b.minReturnPct, -100, 1000, -100),
          buyRatio: clampNum(b.buyRatio, 0, 10, 0),
          sellRatio: clampNum(b.sellRatio, 0, 1, 0),
        }))
      : [];
    return {
      // 분할 수 0/음수를 1로 올리면 전액 매수가 되므로 기본값으로 되돌린다.
      splits: num(src.splits, 0) >= 1 ? clamp(Math.floor(num(src.splits)), 1, 200) : DONGPA_DEFAULTS.splits,
      rsiPeriod: num(src.rsiPeriod, 0) >= 2 ? clamp(Math.floor(num(src.rsiPeriod)), 2, 100) : DONGPA_DEFAULTS.rsiPeriod,
      rsiSafetyThreshold: clampNum(src.rsiSafetyThreshold, 0, 100, DONGPA_DEFAULTS.rsiSafetyThreshold),
      safetyBuyMultiplier: clampNum(src.safetyBuyMultiplier, 0, 10, DONGPA_DEFAULTS.safetyBuyMultiplier),
      safetySellMultiplier: clampNum(src.safetySellMultiplier, 0, 10, DONGPA_DEFAULTS.safetySellMultiplier),
      safetySellAddPct: clampNum(src.safetySellAddPct, -100, 100, DONGPA_DEFAULTS.safetySellAddPct),
      targetSellPct: clampNum(src.targetSellPct, -99, 1000, DONGPA_DEFAULTS.targetSellPct),
      firstBuyMarkupPct: clampNum(src.firstBuyMarkupPct, -99, 1000, DONGPA_DEFAULTS.firstBuyMarkupPct),
      bands: bands.length ? bands : structuredCloneSafe(DONGPA_DEFAULTS.bands),
    };
  }
  function structuredCloneSafe(v) { return JSON.parse(JSON.stringify(v)); }

  function dongpaBand(bands, returnPct) {
    const safe = sanitizeDongpaParams({ bands }).bands;
    const sorted = [...safe].sort((a, b) => a.minReturnPct - b.minReturnPct);
    let chosen = sorted[0];
    for (const band of sorted) {
      if (returnPct >= band.minReturnPct) chosen = band;
    }
    return chosen;
  }

  /*
   * 오늘의 동파법형 주문표.
   * input: { capital, cash, shares, avgCost, prevClose, currentPrice, rsi, params }
   */
  function dongpaOrders(input) {
    const params = sanitizeDongpaParams(input.params);
    const cash = Math.max(0, num(input.cash));
    const shares = Math.max(0, Math.floor(num(input.shares)));
    const avgCost = Math.max(0, num(input.avgCost));
    const prevClose = Math.max(0, num(input.prevClose));
    const currentPrice = Math.max(0, num(input.currentPrice, prevClose)) || prevClose;
    const rsi = input.rsi == null || !Number.isFinite(Number(input.rsi))
      ? null : clamp(Number(input.rsi), 0, 100);
    const safetyMode = rsi != null && rsi >= params.rsiSafetyThreshold;
    const returnPct = shares > 0 && avgCost > 0 ? (currentPrice / avgCost - 1) * 100 : 0;
    const band = dongpaBand(params.bands, returnPct);
    const baseBuyAmount = cash / params.splits;

    let buyRatio = band.buyRatio;
    if (safetyMode) buyRatio *= params.safetyBuyMultiplier;
    const buyBudget = clamp(baseBuyAmount * buyRatio, 0, cash);
    const buyPrice = price2(shares > 0 && avgCost > 0
      ? avgCost
      : prevClose * (1 + params.firstBuyMarkupPct / 100));
    const buyQty = floorShares(buyBudget, buyPrice);

    let sellRatio = band.sellRatio;
    if (safetyMode) {
      sellRatio = sellRatio * params.safetySellMultiplier +
        (returnPct > 0 ? params.safetySellAddPct / 100 : 0);
    }
    sellRatio = clamp(sellRatio, 0, 1);
    // 보유가 없거나 평단가가 없으면 매도 비율·주문을 표시하지 않는다.
    if (shares === 0 || avgCost <= 0) sellRatio = 0;
    const sellQty = Math.floor(shares * sellRatio);
    const sellPrice = price2(avgCost > 0 ? avgCost * (1 + params.targetSellPct / 100) : 0);

    const buyOrders = [{
      label: shares > 0 && avgCost > 0 ? "평단가 LOC 매수" : "첫 매수 LOC",
      side: "buy", type: "LOC", price: buyPrice,
      qty: buyQty, budget: round2(buyBudget), amount: round2(buyQty * buyPrice),
    }];
    const sellOrders = shares > 0 && avgCost > 0 ? [{
      label: `목표가 매도 (평단 +${params.targetSellPct}%)`,
      side: "sell", type: "지정가", price: sellPrice,
      qty: sellQty, amount: round2(sellQty * sellPrice),
    }] : [];

    return {
      strategy: "dongpa",
      phase: safetyMode ? "안전모드" : "일반모드",
      safetyMode,
      rsi: rsi == null ? null : round2(rsi),
      returnPct: round2(returnPct),
      band: { ...band },
      baseBuyAmount: round2(baseBuyAmount),
      buyRatio: round2(buyRatio),
      sellRatio: round2(sellRatio),
      buyOrders,
      sellOrders,
      estimatedBuyTotal: round2(buyQty * buyPrice),
      leftoverCashIfAllBuyFill: round2(Math.max(0, cash - buyQty * buyPrice)),
      note: (shares > 0 && avgCost <= 0
        ? "보유 수량은 있지만 평단가가 없어 매도 주문을 만들 수 없습니다. 평단가를 입력해 주세요. "
        : "") + (safetyMode
        ? `RSI ${round2(rsi)} ≥ 기준 ${params.rsiSafetyThreshold}이라 안전모드입니다. 매수는 ×${params.safetyBuyMultiplier}로 줄이고 매도 비율은 키웁니다.`
        : `평단 대비 ${round2(returnPct)}% 구간(매수 배율 ${band.buyRatio}, 매도 비율 ${band.sellRatio})을 적용했습니다.`),
    };
  }

  /* ---------------- 합성 가격 시나리오 ---------------- */
  function mulberry32(seed) {
    let a = Math.floor(num(seed, 42)) >>> 0; // 시드 0도 42와 다른 수열이어야 한다
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const SCENARIOS = {
    up: { label: "꾸준한 상승", driftPct: 0.18, volPct: 2.2 },
    down: { label: "꾸준한 하락", driftPct: -0.22, volPct: 2.6 },
    sideways: { label: "횡보 파도", driftPct: 0, volPct: 2.0 },
    // 급락/회복 패턴 자체가 추세를 만들므로 기본 추가 추세는 0.
    // 사용자가 일 추세를 바꾸면 패턴에 더해진다.
    crashRecovery: { label: "급락 후 회복", driftPct: 0, volPct: 3.2 },
    volatile: { label: "고변동성", driftPct: 0, volPct: 6.0 },
  };

  function syntheticSeries(options = {}) {
    const days = clamp(Math.floor(num(options.days, 250)), 10, 5000);
    const startPrice = clampNum(options.startPrice, 0.01, 1e9, 50);
    const scenario = SCENARIOS[options.scenario] || SCENARIOS.sideways;
    const drift = clampNum(options.driftPct, -20, 20, scenario.driftPct) / 100;
    const vol = clampNum(options.volPct, 0, 50, scenario.volPct) / 100;
    const rng = mulberry32(options.seed == null ? 42 : options.seed);
    const closes = [startPrice];
    // Box-Muller 정규분포
    const gauss = () => {
      let u = 0, v = 0;
      while (u === 0) u = rng();
      while (v === 0) v = rng();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    for (let i = 1; i < days; i++) {
      let dayDrift = drift;
      if (options.scenario === "sideways") {
        dayDrift += Math.sin(i / 18) * 0.004;
      } else if (options.scenario === "crashRecovery") {
        dayDrift += i < days * 0.3 ? -0.012 : 0.0045;
      }
      const ret = dayDrift + gauss() * vol;
      const next = closes[i - 1] * (1 + ret);
      closes.push(Number.isFinite(next) ? clamp(next, 0.01, 1e12) : 1e12);
    }
    return closes.map((c) => round2(c));
  }

  function splitCSVLine(line) {
    // 따옴표 안의 쉼표(예: "1,234.56")를 구분자로 보지 않는다.
    const parts = [];
    let cur = "";
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') { cur += '"'; i++; }
        else quoted = !quoted;
      } else if (!quoted && (ch === "," || ch === "\t" || ch === ";")) {
        parts.push(cur.trim());
        cur = "";
      } else cur += ch;
    }
    parts.push(cur.trim());
    return parts;
  }

  function parseCSVCloses(text) {
    const closes = [];
    const dates = [];
    let closeIdx = null; // 헤더에 Close/종가 열이 있으면 그 열을 쓴다(OHLCV 파일 대응)
    const toNumber = (p) => Number(String(p).replace(/[$₩,\s]/g, ""));
    for (const rawLine of String(text || "").split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      const parts = splitCSVLine(line);
      const headerIdx = parts.findIndex((p) =>
        /^(close|종가)$/i.test(p.trim()));
      const adjIdx = parts.findIndex((p) => /^adj(usted)?\s*close$/i.test(p.trim()));
      if (headerIdx >= 0 || adjIdx >= 0) {
        closeIdx = headerIdx >= 0 ? headerIdx : adjIdx;
        continue;
      }
      let close;
      if (closeIdx != null && parts[closeIdx] != null) {
        close = toNumber(parts[closeIdx]);
        if (!Number.isFinite(close)) continue;
      } else {
        const numeric = parts.map(toNumber).filter((n) => Number.isFinite(n));
        if (!numeric.length) continue; // 헤더 행 건너뜀
        close = numeric[numeric.length - 1];
      }
      if (close > 0) {
        closes.push(close);
        const first = parts[0] || "";
        const looksDate = /\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(first) ||
          /^\d{8}$/.test(first) || Number.isNaN(toNumber(first));
        dates.push(parts.length > 1 && looksDate ? first : "");
      }
    }
    return { closes, dates };
  }

  /* ---------------- 시뮬레이션 ---------------- */
  function createState(capital) {
    return {
      cash: capital, shares: 0, avgCost: 0, T: 0,
      reverse: false, firstReverseDay: false,
      trades: [], equityCurve: [], deployedCurve: [],
      cycles: 0, closedCycleProfits: [], cycleRealized: 0, inCycle: false,
      totalFees: 0,
    };
  }

  function executeSell(state, qty, price, feePct, meta) {
    qty = clamp(Math.floor(qty), 0, state.shares);
    if (qty <= 0 || price <= 0) return 0;
    const beforeShares = state.shares;
    const amount = qty * price;
    const fee = amount * feePct / 100;
    const realized = (price - state.avgCost) * qty - fee;
    state.cash += amount - fee;
    state.shares -= qty;
    state.totalFees += fee;
    state.cycleRealized += realized;
    if (meta.strategy === "muhan" && beforeShares > 0) {
      state.T = Math.max(0, state.T * (1 - qty / beforeShares));
    }
    state.trades.push({
      day: meta.day, date: meta.date || "", side: "sell", label: meta.label,
      price: round2(price), qty, amount: round2(amount), fee: round2(fee),
      sharesAfter: state.shares, cashAfter: round2(state.cash),
    });
    if (state.shares === 0) {
      state.avgCost = 0;
      if (state.inCycle) {
        state.cycles += 1;
        state.closedCycleProfits.push(round2(state.cycleRealized));
      }
      state.cycleRealized = 0;
      state.inCycle = false;
      if (meta.strategy === "muhan") {
        state.T = 0;
        state.reverse = false;
        state.firstReverseDay = false;
      }
    }
    return qty;
  }

  function executeBuy(state, qty, price, feePct, meta) {
    if (price <= 0) return 0;
    const maxQty = Math.floor(state.cash / (price * (1 + feePct / 100)));
    qty = clamp(Math.floor(qty), 0, Math.max(0, maxQty));
    if (qty <= 0) return 0;
    const amount = qty * price;
    const fee = amount * feePct / 100;
    const newShares = state.shares + qty;
    state.avgCost = (state.shares * state.avgCost + amount + fee) / newShares;
    state.cash -= amount + fee;
    state.shares = newShares;
    state.totalFees += fee;
    state.inCycle = true;
    if (meta.strategy === "muhan" && meta.dailyAmount > 0) {
      state.T = Math.min(meta.splits, state.T + amount / meta.dailyAmount);
    }
    state.trades.push({
      day: meta.day, date: meta.date || "", side: "buy", label: meta.label,
      price: round2(price), qty, amount: round2(amount), fee: round2(fee),
      sharesAfter: state.shares, cashAfter: round2(state.cash),
    });
    return qty;
  }

  function fills(order, close) {
    if (order.qty <= 0) return false;
    if (order.type === "MOC") return true;
    if (order.side === "buy") return close <= order.price;
    return close >= order.price; // LOC 매도 / 지정가 매도 (종가 기준 간이 판정)
  }

  function fillPrice(order, close) {
    // 지정가 매도는 지정가, LOC/MOC는 종가 체결로 간이 모델링
    return order.type === "지정가" ? order.price : close;
  }

  function runStrategy(strategy, closes, dates, options) {
    const capital = clampNum(options.capital, 0, 1e12, 10000);
    const feePct = clampNum(options.feePct, 0, 10, 0.07); // 수수료 100% 초과 같은 극단 입력 방지
    const state = createState(capital);
    const muhanParams = { ...MUHAN_DEFAULTS, ...(options.muhan || {}) };
    const dongpaParams = { ...DONGPA_DEFAULTS, ...(options.dongpa || {}) };

    for (let day = 0; day < closes.length; day++) {
      const close = closes[day];
      const prevClose = day > 0 ? closes[day - 1] : close;
      const date = dates && dates[day] ? dates[day] : "";
      let sheet;
      if (strategy === "muhan") {
        sheet = muhanOrders({
          cash: state.cash, shares: state.shares, avgCost: state.avgCost,
          T: state.T, splits: muhanParams.splits, targetPct: muhanParams.targetPct,
          prevClose, firstBuyMarkupPct: muhanParams.firstBuyMarkupPct,
          reverse: state.reverse, firstReverseDay: state.firstReverseDay,
          recentCloses: closes.slice(Math.max(0, day - 5), day),
        });
        if (state.firstReverseDay) state.firstReverseDay = false;
      } else {
        const rsi = computeRSI(closes.slice(0, day), dongpaParams.rsiPeriod);
        sheet = dongpaOrders({
          capital, cash: state.cash, shares: state.shares, avgCost: state.avgCost,
          prevClose, currentPrice: prevClose, rsi, params: dongpaParams,
        });
      }

      // 같은 날 매도·매수가 모두 체결 조건이면 매도를 먼저 처리 (간이 가정)
      for (const order of sheet.sellOrders) {
        if (fills(order, close)) {
          executeSell(state, order.qty, fillPrice(order, close), feePct,
            { strategy, day: day + 1, date, label: order.label });
        }
      }
      for (const order of sheet.buyOrders) {
        if (fills(order, close)) {
          executeBuy(state, order.qty, fillPrice(order, close), feePct,
            { strategy, day: day + 1, date, label: order.label,
              dailyAmount: sheet.dailyAmount || 0, splits: muhanParams.splits });
        }
      }

      if (strategy === "muhan" && !state.reverse && state.shares > 0 &&
          state.T >= muhanParams.splits - 1) {
        state.reverse = true;
        state.firstReverseDay = true;
      }
      if (strategy === "muhan" && state.reverse && state.shares > 0 &&
          state.T < muhanParams.splits / 2) {
        state.reverse = false;
        state.firstReverseDay = false;
      }

      state.equityCurve.push(round2(state.cash + state.shares * close));
      // 투입 금액은 평가액이 아니라 보유 원가(수량×평단)다.
      // 평가액으로 재면 주가가 오른 것만으로 투입 비중이 200%가 될 수 있다.
      state.deployedCurve.push(round2(state.shares * state.avgCost));
    }
    return state;
  }

  function metrics(state, capital, closes) {
    const finalEquity = state.equityCurve.length
      ? state.equityCurve[state.equityCurve.length - 1] : capital;
    let peak = capital;
    let mdd = 0;
    for (const equity of state.equityCurve) {
      peak = Math.max(peak, equity);
      if (peak > 0) mdd = Math.min(mdd, (equity / peak - 1) * 100);
    }
    const maxDeployed = state.deployedCurve.reduce((a, v) => Math.max(a, v), 0);
    const wins = state.closedCycleProfits.filter((p) => p > 0).length;
    const losses = state.closedCycleProfits.filter((p) => p <= 0).length;
    return {
      finalEquity: round2(finalEquity),
      totalReturnPct: capital > 0 ? round2((finalEquity / capital - 1) * 100) : 0,
      mddPct: round2(mdd),
      maxDeployed: round2(maxDeployed),
      maxDeployedPct: capital > 0 ? round2(maxDeployed / capital * 100) : 0,
      trades: state.trades.length,
      cycles: state.cycles,
      cycleWins: wins,
      cycleLosses: losses,
      totalFees: round2(state.totalFees),
      endShares: state.shares,
      endCash: round2(state.cash),
      endAvgCost: round2(state.avgCost),
    };
  }

  function buyAndHold(closes, capital, feePct) {
    const state = createState(capital);
    if (closes.length) {
      executeBuy(state, Math.floor(capital / closes[0]), closes[0], feePct,
        { strategy: "hold", day: 1, date: "", label: "첫날 전액 매수" });
      for (const close of closes) {
        state.equityCurve.push(round2(state.cash + state.shares * close));
        state.deployedCurve.push(round2(state.shares * state.avgCost));
      }
    }
    return state;
  }

  function simulate(rawCloses, options = {}) {
    const capital = clampNum(options.capital, 0, 1e12, 10000);
    const feePct = clampNum(options.feePct, 0, 10, 0.07); // 수수료 100% 초과 같은 극단 입력 방지
    const rawDates = options.dates || [];
    const closes = [];
    const dates = [];
    (Array.isArray(rawCloses) ? rawCloses : []).forEach((c, i) => {
      const n = Number(c);
      if (Number.isFinite(n) && n > 0) { closes.push(n); dates.push(rawDates[i] || ""); }
    });
    options = { ...options, capital, feePct };
    const muhanState = runStrategy("muhan", closes, dates, options);
    const dongpaState = runStrategy("dongpa", closes, dates, options);
    const holdState = buyAndHold(closes, capital, feePct);
    return {
      closes,
      muhan: { state: muhanState, metrics: metrics(muhanState, capital, closes) },
      dongpa: { state: dongpaState, metrics: metrics(dongpaState, capital, closes) },
      hold: { state: holdState, metrics: metrics(holdState, capital, closes) },
    };
  }

  return {
    clamp, round2, computeRSI,
    MUHAN_DEFAULTS, muhanStarPct, muhanDailyAmount, muhanOrders,
    DONGPA_DEFAULTS, sanitizeDongpaParams, dongpaBand, dongpaOrders,
    SCENARIOS, syntheticSeries, parseCSVCloses,
    simulate, metrics,
  };
});
