import assert from "node:assert";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(root, "index.html"), "utf8");
const app = readFileSync(join(root, "app.js"), "utf8");
const css = readFileSync(join(root, "styles.css"), "utf8");

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log("ok -", name); };

const steps = [...html.matchAll(/data-step="([^"]+)"/g)].map(m => m[1]);

test("step flow starts with start/menu and ends with quiz/final", () => {
  assert.equal(steps[0], "start");
  assert.equal(steps[1], "menu");
  assert.equal(steps.at(-2), "quiz");
  assert.equal(steps.at(-1), "final");
  assert.equal(new Set(steps).size, steps.length, "step ids unique");
  assert.ok(steps.length >= 30, `expected 30+ steps, got ${steps.length}`);
});

test("every hall has steps and an end screen", () => {
  for (const hall of ["principle","engine","exhibits","history","airport","systems","future","kids"]) {
    assert.ok(steps.some(s => s.startsWith(hall + "-")), hall);
    assert.ok(html.includes(`data-end="${hall}"`), `${hall} end screen`);
  }
});

test("fixed bottom navigation with prev/menu/progress/next", () => {
  for (const id of ["bottomNav","navPrev","navMenu","navNext","progressText","progressFill"]) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.match(css, /#bottomNav\{[^}]*flex:none/);
  assert.match(css, /body\{height:100dvh;overflow:hidden/);
  assert.ok(!html.includes("hallNav"), "old horizontal hall tab bar removed");
});

test("router, keyboard, swipe and resume are wired", () => {
  for (const token of ["gotoStep","nextStep","prevStep","ArrowRight","ArrowLeft","touchstart","touchend","store.step"]) {
    assert.ok(app.includes(token), token);
  }
  assert.match(app, /closest\("input,select,textarea,canvas,\.photo-puzzle/);
});

test("all interactive feature anchors survived the redesign", () => {
  for (const id of ["labCanvas","venturiCanvas","exhibitGrid","exhibitDetail","sizeCompare",
    "yearSlider","historyStage","jobGrid1","jobGrid2","atcList","maintStage","systemNodes",
    "futureGrid1","futureGrid2","puzzleStage","airportStage","palette","coloringSubjects","paintCanvas","coloringLineArt",
    "soundPlay","soundChoices","hiddenStage","quizBox","stampBoard","hallMenu",
    "engineCanvas","engineStageChips","bypassCanvas","bypassSlider","engineTypeGrid","thrustCanvas","throttleSlider","engineQuizBox","historyPhoto","sizePhoto"]) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.equal((html.match(/data-kiosk=/g) || []).length, 3, "kiosk cards");
  assert.equal((html.match(/data-mode=/g) || []).length, 6, "mode buttons on start + menu");
});

test("iPad layout: bottom bars in flow, narration single row on wide screens", () => {
  assert.match(css, /grid-template-rows:minmax\(0,1fr\) auto/);
  assert.match(css, /--app-h:100vh;--app-h:100dvh/);
  assert.match(css, /@media \(min-width:721px\)[\s\S]*\.narration-controls\{order:0;flex:none/);
  assert.match(css, /\.puzzle-board\{width:min\(100%,calc\(\(var\(--app-h\) - 470px\) \* 1\.5\)\)/);
  assert.ok(app.includes("visualViewport"), "visual viewport height sync");
  assert.ok(!/#bottomNav\{[^}]*position:fixed/.test(css), "bottom nav must not overlay content");
});

test("floating scroll top/bottom buttons for overflowing steps", () => {
  for (const id of ["scrollJump","scrollTopBtn","scrollBottomBtn"]) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.ok(html.includes("맨 위로") && html.includes("맨 아래로"), "Korean labels");
  assert.match(css, /#scrollJump\{position:fixed/);
  assert.match(css, /bottom:calc\(var\(--nav-h/);
  assert.match(css, /\.scroll-jump-btn\{[^}]*min-height:56px/);
  for (const token of ["activeScrollContainer","updateScrollJump","scrollActiveStep","--nav-h","MutationObserver"]) {
    assert.ok(app.includes(token), token);
  }
  // Drag pieces capture touch; board/tray background lets vertical scroll through.
  assert.match(css, /\.photo-puzzle,\.puzzle-board,\.puzzle-tray,\.puzzle-slot,\.puzzle-silhouette\{touch-action:pan-y\}/);
  assert.match(css, /\.puzzle-piece\{touch-action:none\}/);
  assert.ok(html.includes("scrolljump20261214"), "asset version bumped");
});

console.log(`\n${passed} tests passed`);
