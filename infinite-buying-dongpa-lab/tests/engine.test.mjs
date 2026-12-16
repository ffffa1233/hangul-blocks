import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const E = require("../engine.js");

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
}
const approx = (actual, expected, eps = 0.01) =>
  assert.ok(Math.abs(actual - expected) <= eps, `${actual} !≈ ${expected}`);

test("별%와 별지점, 1회 매수금 계산", () => {
  approx(E.muhanStarPct(15, 40, 0), 15);
  approx(E.muhanStarPct(15, 40, 20), 0);
  approx(E.muhanStarPct(15, 40, 40), -15);
  approx(E.muhanDailyAmount(8000, 40, 8), 250);
  const sheet = E.muhanOrders({
    cash: 8000, shares: 40, avgCost: 50, T: 8, splits: 40,
    targetPct: 15, prevClose: 48,
  });
  approx(sheet.starPct, 9);
  approx(sheet.starPrice, 54.5);
  approx(sheet.dailyAmount, 250);
});

test("전반전은 평단가와 별지점에 반반, 후반전은 별지점 전액", () => {
  const first = E.muhanOrders({
    cash: 8000, shares: 40, avgCost: 50, T: 8, splits: 40,
    targetPct: 15, prevClose: 48,
  });
  assert.equal(first.phase, "전반전");
  assert.equal(first.buyOrders.length, 2);
  approx(first.buyOrders[0].budget, 125);
  approx(first.buyOrders[0].price, 50);
  approx(first.buyOrders[1].budget, 125);
  approx(first.buyOrders[1].price, 54.49);

  const second = E.muhanOrders({
    cash: 4000, shares: 100, avgCost: 50, T: 30, splits: 40,
    targetPct: 15, prevClose: 45,
  });
  assert.equal(second.phase, "후반전");
  assert.equal(second.buyOrders.length, 1);
  approx(second.dailyAmount, 400);
  approx(second.buyOrders[0].budget, 400);
  assert.ok(second.starPrice < 50, "후반전 별지점은 평단 아래");
});

test("쿼터매도와 목표가 매도 수량", () => {
  const sheet = E.muhanOrders({
    cash: 8000, shares: 41, avgCost: 50, T: 8, splits: 40,
    targetPct: 15, prevClose: 48,
  });
  assert.equal(sheet.sellOrders[0].qty, 10); // floor(41/4)
  approx(sheet.sellOrders[0].price, sheet.starPrice);
  assert.equal(sheet.sellOrders[1].qty, 31);
  approx(sheet.sellOrders[1].price, 57.5);
});

test("첫 매수는 전일 종가 + 큰수 LOC", () => {
  const sheet = E.muhanOrders({
    cash: 10000, shares: 0, avgCost: 0, T: 0, splits: 40,
    targetPct: 15, prevClose: 50, firstBuyMarkupPct: 12,
  });
  assert.equal(sheet.phase, "첫 매수");
  approx(sheet.buyOrders[0].price, 56);
  assert.equal(sheet.buyOrders[0].qty, 4); // floor(250/56)
  assert.equal(sheet.sellOrders.length, 0);
});

test("리버스모드 첫날 MOC, 이후 쿼터매수", () => {
  const firstDay = E.muhanOrders({
    cash: 100, shares: 200, avgCost: 50, T: 39, splits: 40,
    targetPct: 15, prevClose: 40, reverse: true, firstReverseDay: true,
  });
  assert.equal(firstDay.sellOrders[0].type, "MOC");
  assert.equal(firstDay.sellOrders[0].qty, 10); // 200/(40/2)
  assert.equal(firstDay.buyOrders.length, 0);

  const later = E.muhanOrders({
    cash: 1000, shares: 190, avgCost: 50, T: 38, splits: 40,
    targetPct: 15, prevClose: 40, reverse: true,
    recentCloses: [38, 39, 40, 41, 42],
  });
  approx(later.reverseStarPrice, 40);
  approx(later.buyOrders[0].budget, 250); // 남은 현금 1/4
  approx(later.buyOrders[0].price, 39.99);
});

test("RSI 계산: 단조 상승 100, 단조 하락 0, 자료 부족 null", () => {
  const up = Array.from({ length: 30 }, (_, i) => 100 + i);
  const down = Array.from({ length: 30 }, (_, i) => 130 - i);
  approx(E.computeRSI(up, 14), 100);
  approx(E.computeRSI(down, 14), 0);
  assert.equal(E.computeRSI([1, 2, 3], 14), null);
  const mixed = E.computeRSI(
    [44, 44.34, 44.09, 43.61, 44.33, 44.83, 45.10, 45.42, 45.84, 46.08,
     45.89, 46.03, 45.61, 46.28, 46.28, 46.00, 46.03, 46.41, 46.22, 45.64], 14);
  assert.ok(mixed > 50 && mixed < 80, `mixed RSI ${mixed}`);
});

test("동파법형 구간표와 안전모드", () => {
  const base = {
    capital: 10000, cash: 8000, shares: 40, avgCost: 50,
    prevClose: 45, currentPrice: 45, // 평단 대비 -10%
  };
  const normal = E.dongpaOrders({ ...base, rsi: 50 });
  assert.equal(normal.safetyMode, false);
  approx(normal.returnPct, -10);
  approx(normal.buyRatio, 1.25);
  approx(normal.buyOrders[0].budget, 500); // 남은 현금 8000/20*1.25
  assert.equal(normal.sellOrders[0].qty, 0);

  const safety = E.dongpaOrders({ ...base, rsi: 70 });
  assert.equal(safety.safetyMode, true);
  approx(safety.buyRatio, 0.625); // 1.25 * 0.5

  const profit = E.dongpaOrders({
    ...base, prevClose: 56, currentPrice: 56, rsi: 70, // +12%, 안전모드
  });
  // 구간 매도 비율 0.5 * 1.5 + 0.10 = 0.85
  approx(profit.sellRatio, 0.85);
  assert.equal(profit.sellOrders[0].qty, 34);
});

test("합성 시나리오는 시드가 같으면 결정적", () => {
  const a = E.syntheticSeries({ scenario: "sideways", days: 100, seed: 7 });
  const b = E.syntheticSeries({ scenario: "sideways", days: 100, seed: 7 });
  const c = E.syntheticSeries({ scenario: "sideways", days: 100, seed: 8 });
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(a.length, 100);
  assert.ok(a.every((p) => p > 0));
});

test("CSV 파싱: 헤더 건너뛰고 마지막 숫자 열 사용", () => {
  const { closes, dates } = E.parseCSVCloses(
    "date,close\n2026-01-02,50.12\n2026-01-05,49.8\n51.03\n");
  assert.deepEqual(closes, [50.12, 49.8, 51.03]);
  assert.equal(dates[0], "2026-01-02");
});

test("LOC 체결/미체결과 T값 갱신 (시뮬레이션)", () => {
  // 첫날 종가 50: 첫 매수 LOC 56 이하라 체결. 이후 급등해 목표가 매도 체결 확인
  const closes = [50, 50, 50, 50, 50, 80, 80, 80];
  const result = E.simulate(closes, { capital: 10000, feePct: 0 });
  const buys = result.muhan.state.trades.filter((t) => t.side === "buy");
  const sells = result.muhan.state.trades.filter((t) => t.side === "sell");
  assert.ok(buys.length >= 1, "첫 매수 체결");
  assert.ok(sells.length >= 1, "급등 시 매도 체결");

  // 종가가 별지점·평단보다 높으면 그날 매수 LOC는 체결되지 않아야 한다
  const r2 = E.simulate([50, 58, 58], { capital: 10000, feePct: 0 });
  const day2 = r2.muhan.state.trades.filter((t) => t.day === 2);
  assert.ok(day2.length >= 1 && day2.every((t) => t.side === "sell"),
    `day2 trades: ${JSON.stringify(day2)}`);
});

test("시뮬레이션 불변식: 현금·수량 음수 없음, 자산 = 현금 + 평가액", () => {
  for (const scenario of Object.keys(E.SCENARIOS)) {
    const closes = E.syntheticSeries({ scenario, days: 500, seed: 123, volPct: 4 });
    const result = E.simulate(closes, { capital: 10000, feePct: 0.07 });
    for (const key of ["muhan", "dongpa", "hold"]) {
      const { state, metrics } = result[key];
      assert.ok(state.cash >= -0.01, `${scenario}/${key} cash ${state.cash}`);
      assert.ok(state.shares >= 0, `${scenario}/${key} shares`);
      assert.equal(state.equityCurve.length, closes.length);
      const last = closes[closes.length - 1];
      approx(metrics.finalEquity, state.cash + state.shares * last, 0.05);
      assert.ok(metrics.mddPct <= 0);
      for (const trade of state.trades) {
        assert.ok(trade.cashAfter >= -0.01, `${scenario}/${key} trade cash`);
        assert.ok(trade.sharesAfter >= 0);
      }
    }
  }
});

test("하락장에서 무한매수법은 분할을 소진하며 투입 비중이 커진다", () => {
  const closes = E.syntheticSeries({
    scenario: "down", days: 250, seed: 5, driftPct: -0.4, volPct: 1.5,
  });
  const result = E.simulate(closes, { capital: 10000, feePct: 0.07 });
  assert.ok(result.muhan.metrics.maxDeployedPct > 50,
    `maxDeployedPct ${result.muhan.metrics.maxDeployedPct}`);
  assert.ok(result.muhan.metrics.totalReturnPct < 0);
});


test("극단 입력에서도 음수 주문가·NaN이 나오지 않는다", () => {
  const m = E.muhanOrders({
    cash: 8000, shares: 40, avgCost: 50, T: 40, splits: 40,
    targetPct: 150, prevClose: 48, firstBuyMarkupPct: -150,
  });
  for (const o of [...m.buyOrders, ...m.sellOrders]) {
    assert.ok(o.price >= 0 && o.amount >= 0 && Number.isFinite(o.amount), JSON.stringify(o));
  }
  const first = E.muhanOrders({
    cash: 10000, shares: 0, avgCost: 50, T: 0, splits: 40,
    targetPct: 15, prevClose: 50, firstBuyMarkupPct: -150,
  });
  assert.ok(first.buyOrders[0].price > 0);
  assert.equal(first.starPrice, 0); // 보유 없으면 별지점 없음

  const d = E.dongpaOrders({
    cash: 8000, shares: 40, avgCost: 50, prevClose: 56, currentPrice: 56, rsi: 999,
    params: { splits: -5, targetSellPct: -150, safetyBuyMultiplier: -1 },
  });
  assert.equal(d.rsi, 100);
  assert.ok(d.sellOrders[0].price > 0 && d.sellOrders[0].amount >= 0);
  assert.ok(d.buyOrders[0].budget >= 0);
});

test("깨진 동파법형 기준값(빈 구간표 등)도 죽지 않고 기본값으로 복원된다", () => {
  for (const bands of [[], "x", [null], [{ buyRatio: "abc" }]]) {
    const d = E.dongpaOrders({
      cash: 8000, shares: 40, avgCost: 50, prevClose: 45, currentPrice: 45,
      rsi: 50, params: { bands },
    });
    assert.ok(Number.isFinite(d.buyOrders[0].amount), JSON.stringify(bands));
    assert.ok(Number.isFinite(d.sellOrders[0].qty));
  }
  const clean = E.sanitizeDongpaParams({ splits: 0, bands: [] });
  assert.equal(clean.splits, 20);
  assert.equal(clean.bands.length, E.DONGPA_DEFAULTS.bands.length);
});

test("보유만 있고 평단가가 없으면 매도 주문 없이 경고를 보여준다", () => {
  const m = E.muhanOrders({
    cash: 8000, shares: 40, avgCost: 0, T: 8, splits: 40, targetPct: 15, prevClose: 48,
  });
  assert.equal(m.sellOrders.length, 0);
  assert.match(m.note, /평단가/);
  const d = E.dongpaOrders({
    cash: 8000, shares: 40, avgCost: 0, prevClose: 50, currentPrice: 50, rsi: 50,
  });
  assert.equal(d.sellOrders.length, 0);
  assert.equal(d.sellRatio, 0);
  assert.match(d.note, /평단가/);
  const none = E.dongpaOrders({
    cash: 8000, shares: 0, avgCost: 0, prevClose: 50, currentPrice: 50, rsi: 50,
  });
  assert.equal(none.sellRatio, 0); // 보유 없으면 매도 비율 0 표시
});

test("주문표 가격×수량 = 금액, 예산은 남은 현금을 넘지 않는다", () => {
  const m = E.muhanOrders({
    cash: 1000, shares: 100, avgCost: 50.123, T: 39.9, splits: 40,
    targetPct: 15, prevClose: 48,
  });
  for (const o of [...m.buyOrders, ...m.sellOrders]) {
    approx(o.amount, o.price * o.qty, 0.011);
  }
  assert.ok(m.buyOrders[0].budget <= 1000);
});

test("최대 투입 금액은 평가액이 아니라 보유 원가 기준이다", () => {
  const r = E.simulate([50, 100, 100], { capital: 10000, feePct: 0 });
  approx(r.hold.metrics.maxDeployed, 10000); // 주가 2배여도 투입은 원금까지
  approx(r.hold.metrics.maxDeployedPct, 100);
});

test("수수료 극단 입력은 제한되고, 합성 시나리오는 유한한 가격만 만든다", () => {
  const r = E.simulate([50, 80, 80], { capital: 10000, feePct: 200 });
  assert.ok(r.muhan.metrics.totalFees <= 100, `fees ${r.muhan.metrics.totalFees}`);
  const boom = E.syntheticSeries({ scenario: "up", days: 500, seed: 1, driftPct: 1000, volPct: 500 });
  assert.ok(boom.every((c) => Number.isFinite(c) && c > 0));
  const a = E.syntheticSeries({ scenario: "crashRecovery", days: 50, seed: 42, driftPct: 0, volPct: 0 });
  const b = E.syntheticSeries({ scenario: "crashRecovery", days: 50, seed: 42, driftPct: 1, volPct: 0 });
  assert.notDeepEqual(a, b); // 급락 후 회복에서도 일 추세 입력이 반영된다
  const s0 = E.syntheticSeries({ scenario: "sideways", days: 20, seed: 0 });
  const s42 = E.syntheticSeries({ scenario: "sideways", days: 20, seed: 42 });
  assert.notDeepEqual(s0, s42); // 시드 0 ≠ 시드 42
});

test("CSV: OHLCV는 Close 열, 따옴표 천단위, YYYYMMDD 날짜를 읽는다", () => {
  const ohlcv = E.parseCSVCloses(
    "Date,Open,High,Low,Close,Volume\n2026-01-02,49,52,48,50.12,1234567\n2026-01-05,50,53,49,51.03,987654");
  assert.deepEqual(ohlcv.closes, [50.12, 51.03]); // 거래량을 종가로 읽지 않는다
  const quoted = E.parseCSVCloses('2026-01-02,"1,234.56"\n2026-01-05,"1,300.00"');
  assert.deepEqual(quoted.closes, [1234.56, 1300]);
  const ymd = E.parseCSVCloses("20260102,50.12\n20260105,51.03");
  assert.deepEqual(ymd.dates, ["20260102", "20260105"]);
});

console.log(`\n${passed} tests passed`);
