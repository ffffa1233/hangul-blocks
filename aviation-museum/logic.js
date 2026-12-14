(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.MuseumLogic = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // Simplified lift coefficient: linear to ~15deg, then stall drop.
  function liftCoefficient(angleDeg) {
    const a = clamp(Number(angleDeg) || 0, -5, 30);
    if (a <= 15) return 0.25 + 0.09 * a; // cambered wing: some lift at 0deg
    const peak = 0.25 + 0.09 * 15;
    return Math.max(0.35, peak - 0.11 * (a - 15));
  }
  function airDensity(altitudeM) {
    const h = clamp(Number(altitudeM) || 0, 0, 12000);
    return 1.225 * Math.exp(-h / 8500);
  }
  function liftForce({ speedKmh, angleDeg, wingArea, altitudeM }) {
    const v = (Number(speedKmh) || 0) / 3.6;
    const rho = airDensity(altitudeM);
    const cl = liftCoefficient(angleDeg);
    return 0.5 * rho * v * v * (Number(wingArea) || 0) * cl; // newtons
  }
  function flightState({ liftN, weightKg, angleDeg }) {
    const weightN = (Number(weightKg) || 0) * 9.81;
    if (angleDeg > 15 && liftN < weightN * 1.15) return "stall";
    if (liftN >= weightN * 1.05) return "climb";
    if (liftN >= weightN * 0.92) return "level";
    return "sink";
  }
  function sizeRatio(a, b) {
    if (!b) return 0;
    return a / b;
  }
  function comparePhrase(valueM, objectM, objectName, unit) {
    const r = sizeRatio(valueM, objectM);
    if (r >= 1) return `${objectName} 약 ${r.toFixed(r >= 10 ? 0 : 1)}${unit} 길이`;
    return `${objectName}의 약 ${Math.round(r * 100)}% 길이`;
  }
  function isSnapped(piece, target, tolerance) {
    const dx = piece.x - target.x, dy = piece.y - target.y;
    return Math.hypot(dx, dy) <= tolerance;
  }
  function stampProgress(stamps, total) {
    const done = Object.values(stamps || {}).filter(Boolean).length;
    return { done, total, percent: total ? Math.round((done / total) * 100) : 0, complete: total > 0 && done >= total };
  }
  function quizScore(answers, questions) {
    let correct = 0;
    questions.forEach((q, i) => { if (answers[i] === q.answer) correct++; });
    return { correct, total: questions.length, percent: questions.length ? Math.round(correct / questions.length * 100) : 0 };
  }
  function aircraftAtYear(history, year) {
    const sorted = [...history].sort((a, b) => a.year - b.year);
    let current = sorted[0];
    for (const item of sorted) if (year >= item.year) current = item;
    return current;
  }
  function validateAircraft(list) {
    const problems = [];
    for (const a of list) {
      if (!(a.length > 0)) problems.push(`${a.name}: length`);
      if (!(a.wingspan > 0)) problems.push(`${a.name}: wingspan`);
      if (!a.name || !a.type) problems.push(`${a.name || "?"}: meta`);
    }
    return problems;
  }
  // Crop of the ORIGINAL photo for a puzzle piece: piece occupies w% x h% of
  // the stage at target (tx,ty)%. background-size % is relative to the piece,
  // so scaling the photo to (100/w*100)% makes it exactly stage-sized;
  // background-position % then shifts it so the target region shows.
  function photoCrop({ tx, ty, w, h }) {
    return {
      sizeX: 10000 / w, sizeY: 10000 / h,
      posX: w >= 100 ? 0 : tx / (100 - w) * 100,
      posY: h >= 100 ? 0 : ty / (100 - h) * 100
    };
  }
  return { clamp, photoCrop, liftCoefficient, airDensity, liftForce, flightState, sizeRatio, comparePhrase, isSnapped, stampProgress, quizScore, aircraftAtYear, validateAircraft };
});
