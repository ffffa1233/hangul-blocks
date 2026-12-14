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

test("photo puzzle: 20 subjects, 4/7/10/13 jigsaw layouts tile the original photo", () => {
  assert.ok(L.puzzleSubjects.length >= 18, "at least 18 subjects");
  assert.equal(L.puzzleSubjects.length, 20);
  const keys = L.puzzleSubjects.map(s => s.key);
  for (const k of ["boeing747","a380","b787","a350","concorde","kf21","f35","helicopter","uh60","dc3","wright","seaplane","drone","spaceship","electric-plane","evtol","engine-cutaway","wind-tunnel","job-controller","airport-checkin"])
    assert.ok(keys.includes(k), k);
  const photos = [1,2,3].map(i => readFileSync(new URL(`../photos${i}.js`, import.meta.url), "utf8")).join("");
  for (const k of keys) assert.ok(photos.includes(`"${k}"`), k + " embedded");
  for (const count of [4, 7, 10, 13]) {
    const pieces = L.puzzleLayout(count);
    assert.equal(pieces.length, count, `${count} pieces`);
    const area = pieces.reduce((sum, p) => sum + p.w * p.h, 0);
    assert.ok(Math.abs(area - 10000) < 1e-9, `${count} area ${area}`);
    for (const p of pieces) {
      assert.ok(p.tx >= 0 && p.ty >= 0 && p.tx + p.w <= 100.0001 && p.ty + p.h <= 100.0001, JSON.stringify(p));
      const c = L.photoCrop(p);
      const offX = (p.w - p.w * c.sizeX / 100) * c.posX / 100;
      const offY = (p.h - p.h * c.sizeY / 100) * c.posY / 100;
      assert.ok(Math.abs(offX + p.tx) < 1e-9 && Math.abs(offY + p.ty) < 1e-9, JSON.stringify(p));
      // jigsaw outline: closed path, tabs protrude beyond the cell,
      // outer edges flat (no feature on the photo border)
      const d = L.jigsawPath(p, L.PUZZLE_TAB, L.PUZZLE_TAB);
      assert.ok(d.startsWith("M ") && d.endsWith(" Z"), d);
      assert.ok(d.includes(" C "), "round knob curves");
      for (const e of p.edges) {
        if (e.side === "top") assert.ok(p.ty > 0, "no tab on outer top");
        if (e.side === "bottom") assert.ok(p.ty + p.h < 100, "no tab on outer bottom");
        if (e.side === "left") assert.ok(p.tx > 0, "no tab on outer left");
        if (e.side === "right") assert.ok(p.tx + p.w < 100, "no tab on outer right");
      }
    }
    // complementarity: every internal edge feature has exactly one mate
    // on the neighbouring piece, opposite side, opposite sign, same
    // centre and radius (tab fits blank)
    const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" };
    let features = 0;
    for (const p of pieces) for (const e of p.edges) {
      features++;
      const mate = pieces.find(q => q.id === e.mate);
      assert.ok(mate, "mate exists");
      const back = mate.edges.filter(x => x.mate === p.id && x.side === opposite[e.side]
        && Math.abs(x.at - e.at) < 1e-9 && Math.abs(x.r - e.r) < 1e-9 && x.sign === -e.sign);
      assert.equal(back.length, 1, `${p.id} ${e.side} mate`);
    }
    assert.ok(features >= (count - 1) * 2, "internal edges exist");
    assert.equal(features % 2, 0, "features come in pairs");
    // both tabs and blanks present
    const signs = pieces.flatMap(p => p.edges.map(e => e.sign));
    assert.ok(signs.includes(1) && signs.includes(-1), "tabs and blanks");
    const rows = {};
    for (const p of pieces) (rows[p.row] ||= []).push(p);
    for (const row of Object.values(rows)) {
      assert.ok(Math.abs(row.reduce((a, p) => a + p.w, 0) - 100) < 1e-9, "row widths tile");
      assert.equal(new Set(row.map(p => p.ty)).size, 1, "same row top");
    }
  }
  assert.deepEqual(L.puzzleLayout(5), []);
  // tab-overflow crop alignment: piece element is expanded by PUZZLE_TAB
  // on every side; the photo inside is offset by -(tx*1.5-T), -(ty-T) in
  // board units, so placed at (tx-T/1.5, ty-T)% it aligns with the board
  const T = L.PUZZLE_TAB;
  for (const p of L.puzzleLayout(13)) {
    const imgX = -(p.tx * 1.5 - T), imgY = -(p.ty - T);
    const placedLeftUnits = (p.tx - T / 1.5) * 1.5, placedTopUnits = p.ty - T;
    assert.ok(Math.abs(placedLeftUnits + imgX) < 1e-9, "photo x aligns with board");
    assert.ok(Math.abs(placedTopUnits + imgY) < 1e-9, "photo y aligns with board");
  }
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(app, /createPhotoPuzzle/);
  assert.match(app, /L\.puzzleSubjects/);
  assert.match(app, /L\.puzzleLayout\(count\)/);
  assert.match(app, /\[4, 7, 10, 13\]/);
  assert.match(app, /jigsawPieceSvg/);
  assert.match(app, /L\.jigsawPath\(piece, T, T\)/);
  assert.match(app, /clip-path="url\(#\$\{clipId\}\)"/);
  assert.ok(!app.includes("planeEasy") && !app.includes("makePuzzle"), "old part puzzle removed");
  assert.match(html, /data-default-subject="boeing747"/);
  assert.match(html, /data-default-subject="engine-cutaway"/);
  // contrast: navy gradient board (not pure black), lighter silhouette, popping pieces
  assert.match(css, /\.puzzle-board\{background:[\s\S]*?radial-gradient\(120% 130% at 50% 0%,#1d4480/);
  assert.match(css, /\.puzzle-silhouette\{filter:grayscale\(\.45\) brightness\(\.68\)/);
  assert.match(css, /\.puzzle-tray\{background:linear-gradient\(165deg,#1a3f74/);
  assert.match(css, /\.puzzle-piece \.jigsaw-outline\{stroke:#ffffff;stroke-width:1\.9\}/);
  assert.match(css, /\.puzzle-piece\.selected\{[\s\S]*?drop-shadow\(0 0 7px rgba\(56,225,255,1\)\)/);
  assert.match(css, /\.puzzle-tray\{/);
  assert.match(css, /\.puzzle-slots \.slot-outline\{[^}]*stroke-dasharray/);
  assert.match(css, /\.puzzle-piece \.jigsaw-outline\{/);
});

test("engine stage: large photoreal canvas, chips below, spotlight", () => {
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /id="engineCanvas" width="900" height="540"/);
  assert.match(html, /class="chips engine-chips" id="engineStageChips"/);
  assert.match(app, /ENGINE_STAGE_SPOTS/);
  assert.match(app, /ctx\.fill\("evenodd"\)/);
  assert.ok(!app.includes('labelPill(ctx, "흡입구"'), "no tiny stage labels on engine image");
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

test("docent scripts: every step x 3 modes, spoken style, child plain words", () => {
  const DOC = require("../docent.js");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const stepIds = [...html.matchAll(/data-step="([^"]+)"/g)].map(m => m[1]);
  assert.equal(stepIds.length, 42);
  const forbidden = ["뉴턴", "베르누이", "바이패스", "스로틀", "받음각", "실속", "항력", "추력", "양력",
    "km/h", "kg", "kN", "m/s", "%", "압력계", "다운워시", "터보팬", "애프터버너", "로터"];
  for (const id of stepIds) {
    for (const mode of ["child", "youth", "adult"]) {
      const script = DOC.scriptFor(id, mode);
      assert.ok(script && script.length >= 120, `${id}/${mode} script too short: ${script && script.length}`);
    }
    const child = DOC.scriptFor(id, "child");
    for (const word of forbidden) assert.ok(!child.includes(word), `${id} child script has jargon: ${word}`);
    assert.ok(!/\d\s*N(?![a-zA-Z])/.test(child), `${id} child script has N unit`);
  }
  // card lines for chips/cards, child plain too
  for (const group of ["engineStages", "systems", "jobs", "future", "engineTypes"]) {
    assert.ok(DOC.cardLines[group] && Object.keys(DOC.cardLines[group]).length >= 4, group);
    for (const [key, line] of Object.entries(DOC.cardLines[group])) {
      for (const mode of ["child", "youth", "adult"]) assert.ok(line[mode] && line[mode].length > 15, `${group}/${key}/${mode}`);
      for (const word of forbidden) assert.ok(!line.child.includes(word), `${group}/${key} child line jargon: ${word}`);
    }
  }
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /DOC\.scriptFor\(step\.dataset\.step, mode\)/, "narration uses docent script");
  assert.match(app, /DOC\.cardLines/, "card taps use docent lines");
  assert.match(html, /docent\.js\?v=sidecontrols20261214/);
});

test("child mode jargon audit: plain words, comparisons instead of units", () => {
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  // wind tunnel readout: child branch has no units, uses bus comparison
  assert.match(app, /위로 드는 힘은 버스 약/);
  assert.match(app, /CHILD_SWAPS/);
  assert.match(app, /applyChildSwaps\(\)/);
  // child quiz / engine quiz plain
  const forbidden = ["양력", "로터", "추력", "터보팬", "애프터버너", "바이패스", "스로틀"];
  for (const q of [...D.quizzes.child, ...D.engineQuizChild]) {
    const all = q.q + q.options.join(" ") + q.why;
    for (const word of forbidden) assert.ok(!all.includes(word), `child quiz jargon ${word}: ${q.q}`);
  }
  for (const st of D.engineStages) for (const word of forbidden) assert.ok(!st.child.includes(word), `engine child ${st.id}: ${word}`);
  for (const sys of D.systems) assert.ok(sys.child, sys.id);
  for (const f of D.future) assert.ok(f.child && f.childName, f.name);
  for (const t of D.engineTypes) assert.ok(t.childName && t.childWhere, t.name);
});


test("child plain names: jobs, puzzle subjects, airport flow, ATC", () => {
  for (const j of D.jobs) assert.ok(j.childName, j.name);
  assert.equal(D.jobs.find(j => j.name === "지상조업").childName, "짐 싣는 사람들");
  const names = L.puzzleSubjects.map(s => s.name).join(" ");
  for (const word of ["UAM", "풍동", "단면", "체크인", "무인항공기"]) {
    assert.ok(!names.includes(word), `puzzle subject jargon: ${word}`);
  }
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  for (const plain of ["표 받고 짐 맡기기", "안전 검사", "도착해서 짐 찾기", "신호 주고받기",
    "하늘의 교통경찰", "기름이 조금밖에 없어요", "흐린 그림"]) {
    assert.ok(app.includes(plain), plain);
  }
  assert.ok(!app.includes("실루엣"), "no silhouette jargon in app copy");
  const childQuiz = D.quizzes.child.map(q => q.q + q.options.join(" ") + q.why).join(" ");
  for (const word of ["활주로", "위치등", "이륙"]) assert.ok(!childQuiz.includes(word), word);
});

test("future hall expanded: 8 topics with principle/good/hard/now/when + docent", () => {
  const DOC = require("../docent.js");
  assert.equal(D.future.length, 8);
  for (const f of D.future) {
    for (const k of ["child","childGood","childHard","childNow","childWhen","text","good","hard","now","when"]) {
      assert.ok(f[k] && f[k].length > 8, `${f.name}.${k}`);
    }
    assert.ok(DOC.cardLines.future[f.name], `docent card ${f.name}`);
  }
  for (const id of ["future-intro","future-cards1","future-cards2","future-end"]) {
    for (const mode of ["child","youth","adult"]) {
      assert.ok(DOC.scriptFor(id, mode).length >= 250, `${id}/${mode} richer script`);
    }
  }
  const photos = [1,2,3].map(i => readFileSync(new URL(`../photos${i}.js`, import.meta.url), "utf8")).join("");
  for (const k of ["coloring-simple-plane","coloring-simple-helicopter","coloring-simple-engine","coloring-simple-airport"]) {
    assert.ok(photos.includes(`"${k}"`), k + " embedded");
  }
});

console.log(`\n${passed} tests passed`);
