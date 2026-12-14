import assert from "node:assert";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const L = require("../logic.js");
const D = require("../data.js");

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log("ok -", name); };

test("lift increases with speed squared", () => {
  const a = L.liftForce({ speedKmh: 100, angleDeg: 6, wingArea: 80, altitudeM: 0 });
  const b = L.liftForce({ speedKmh: 200, angleDeg: 6, wingArea: 80, altitudeM: 0 });
  assert.ok(Math.abs(b / a - 4) < 0.01, `${a} ${b}`);
});
test("stall: lift coefficient drops after 15 degrees", () => {
  assert.ok(L.liftCoefficient(15) > L.liftCoefficient(22));
  assert.equal(L.flightState({ liftN: 1000, weightKg: 20000, angleDeg: 22 }), "stall");
});
test("altitude reduces air density and lift", () => {
  assert.ok(L.airDensity(10000) < L.airDensity(0));
  const sea = L.liftForce({ speedKmh: 250, angleDeg: 5, wingArea: 100, altitudeM: 0 });
  const high = L.liftForce({ speedKmh: 250, angleDeg: 5, wingArea: 100, altitudeM: 10000 });
  assert.ok(high < sea);
});
test("flight states", () => {
  assert.equal(L.flightState({ liftN: 300000, weightKg: 20000, angleDeg: 6 }), "climb");
  assert.equal(L.flightState({ liftN: 196200, weightKg: 20000, angleDeg: 6 }), "level");
  assert.equal(L.flightState({ liftN: 10000, weightKg: 20000, angleDeg: 6 }), "sink");
});
test("size comparison ratios", () => {
  assert.ok(Math.abs(L.sizeRatio(79.8, 11) - 7.25) < 0.1);
  assert.match(L.comparePhrase(72.7, 11, "버스", "대"), /버스 약 6\.6대/);
});
test("puzzle snap distance", () => {
  assert.equal(L.isSnapped({x:100,y:100},{x:120,y:110},46), true);
  assert.equal(L.isSnapped({x:0,y:0},{x:200,y:200},46), false);
});
test("stamp progress", () => {
  assert.deepEqual(L.stampProgress({a:true,b:false},2), {done:1,total:2,percent:50,complete:false});
  assert.equal(L.stampProgress({a:true,b:true},2).complete, true);
});
test("quiz score", () => {
  const qs = D.quizzes.child;
  const s = L.quizScore(qs.map(q => q.answer), qs);
  assert.equal(s.percent, 100);
});
test("aircraft data sanity", () => {
  assert.ok(D.aircraft.length >= 16);
  assert.deepEqual(L.validateAircraft(D.aircraft), []);
  for (const a of D.aircraft) assert.ok(a.child && a.youth && a.adult, a.name);
});
test("kiosk aircraft with photoreal images", () => {
  for (const id of ["b747","a380","kla100","kuh1","wright","concorde","b787","kf21","dc3","b707","a350","f35","uh60","seaplane","drone","spaceship"]) {
    const a = D.aircraft.find(x => x.id === id);
    assert.ok(a, id);
    assert.match(a.photo, /^images\/[a-z0-9-]+\.jpg$/, id);
  }
  const kla = D.aircraft.find(x => x.id === "kla100");
  assert.equal(kla.seats, 2);
  const kuh = D.aircraft.find(x => x.id === "kuh1");
  assert.equal(kuh.wingspan, 15.8);
});
test("history sorted and grows overall", () => {
  const years = D.history.map(h => h.year);
  assert.deepEqual(years, [...years].sort((a,b) => a-b));
  assert.ok(D.history.length >= 8);
  assert.ok(D.history.at(-1).length > D.history[0].length * 5);
  assert.equal(L.aircraftAtYear(D.history, 1950).id, "dc3");
  assert.equal(L.aircraftAtYear(D.history, 2026).id, "a350");
});
test("content completeness", () => {
  assert.equal(D.halls.length, 8);
  assert.ok(D.jobs.length >= 5 && D.systems.length >= 5 && D.future.length >= 4);
  assert.equal(D.jobs.filter(j => j.photo).length, 6, "job photoreal coverage 6/6");
  for (const j of D.jobs) assert.match(j.photo, /^images\/job-[a-z]+\.jpg$/, j.name);
  for (const mode of ["child","youth","adult"]) assert.ok(D.quizzes[mode].length >= 5, mode);
});


test("engine hall content", () => {
  assert.deepEqual(D.engineStages.map(s => s.id), ["intake","fan","compressor","combustor","turbine","nozzle"]);
  for (const st of D.engineStages) assert.ok(st.child && st.youth && st.adult, st.id);
  assert.ok(D.engineTypes.length >= 7);
  assert.equal(D.engineQuiz.length, 3);
  assert.ok(D.halls.some(h => h.id === "engine"));
  const withPhoto = D.aircraft.filter(a => a.photo);
  assert.equal(withPhoto.length, 16, "photoreal coverage 16/16");
  assert.equal(withPhoto.length, D.aircraft.length, "every exhibit has a photoreal image");
  assert.deepEqual(D.aircraft.filter(a => !a.photo).map(a => a.id), [], "no SVG-only exhibits remain");
});

test("photoreal audit: engine/wind canvases composite over photos, future 4/4", () => {
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /drawPhotoCover\(ctx, "engine-cutaway"/);
  assert.match(app, /drawPhotoCover\(ctx, "wind-tunnel"/);
  assert.match(app, /FUTURE_PHOTO = \["images\/electric-plane\.jpg", "images\/evtol\.jpg"/);
  assert.ok(!app.includes("I.heroScene()") && !app.includes("I.objectSvg(\"tower\")"), "no illustrated hero/tower content visuals");
  const photos = [1,2,3].map(i => readFileSync(new URL(`../photos${i}.js`, import.meta.url), "utf8")).join("");
  for (const k of ["engine-cutaway","wind-tunnel","electric-plane","evtol","part-wing","part-wheel","part-tail","part-prop"]) assert.ok(photos.includes(`"${k}"`), k);
  assert.ok(!app.includes("I.piece(") && !app.includes("I.icon(") && !app.includes("I.objectSvg(") && !app.includes("I.aircraft"), "no cartoon piece/icon/silhouette content visuals");
  for (const k of ["part-wing","part-wheel","part-tail","part-prop"]) assert.ok(!app.includes(`photo:"${k}"`), k + " not a separate puzzle piece image");
});

test("puzzle pieces are crops cut from the original photo", () => {
  // wing piece: tx8 ty42 w34 h16 on dc3 original
  const c = L.photoCrop({ tx: 8, ty: 42, w: 34, h: 16 });
  assert.ok(Math.abs(c.sizeX - 10000 / 34) < 1e-9);
  assert.ok(Math.abs(c.sizeY - 10000 / 16) < 1e-9);
  assert.ok(Math.abs(c.posX - 8 / 66 * 100) < 1e-9);
  assert.ok(Math.abs(c.posY - 42 / 84 * 100) < 1e-9);
  // alignment identity: offset in stage-% equals -tx / -ty
  const offX = (34 - 34 * c.sizeX / 100) * c.posX / 100;
  const offY = (16 - 16 * c.sizeY / 100) * c.posY / 100;
  assert.ok(Math.abs(offX + 8) < 1e-9 && Math.abs(offY + 42) < 1e-9);
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /makePuzzle\(stage, hard \? \[\.\.\.planeEasy, \.\.\.planeHardExtra\] : planeEasy,[\s\S]*?"dc3"\)/);
  assert.match(app, /"airport-checkin"\)/);
  assert.match(app, /backgroundImage = `url\("\$\{photo\}"\)`/);
});

test("narration text cleanup, cap and sentence chunks", () => {
  assert.equal(L.cleanNarrationText("  안녕   하세요.  https://example.com  "), "안녕 하세요.");
  const built = L.buildNarrationText(["제목", "첫 설명입니다.", "첫 설명입니다.", "둘째 설명입니다."], 100);
  assert.equal(built, "제목 첫 설명입니다. 둘째 설명입니다.");
  const capped = L.buildNarrationText(["가".repeat(80) + ".", "나".repeat(80) + "."], 90);
  assert.ok(capped.length <= 90);
  const chunks = L.narrationChunks("첫 문장입니다! 둘째 문장입니다? " + "긴 설명, ".repeat(40) + "끝입니다.", 70);
  assert.ok(chunks.length > 2);
  assert.ok(chunks.every(c => c.length <= 72), chunks.join("|"));
  assert.deepEqual(L.narrationChunks("   "), []);
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /id="narrationPlay"/);
  assert.match(html, /id="narrationToggle"/);
  assert.match(app, /speechSynthesis/);
  assert.match(app, /u\.lang = "ko-KR"/);
  assert.match(app, /store\.narration\.enabled/);
});

console.log(`\n${passed} tests passed`);
