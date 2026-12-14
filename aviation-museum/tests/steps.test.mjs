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
  for (const id of ["bottomNav","navPrev","navHome","navMenu","navNext","progressText","progressFill"]) {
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
  assert.ok(html.includes("sidecontrols20261214"), "asset version bumped");
});


test("full-screen audit: photo caps, touch targets, contrast, aligned hotspots", () => {
  // photo headers capped by viewport height, not width alone
  assert.match(css, /\.step-photo img\{height:min\(calc\(var\(--app-h\) \* \.25\),320px\)/);
  assert.match(css, /\.step-photo\.slim img\{height:min\(calc\(var\(--app-h\) \* \.15\),180px\)/);
  assert.match(css, /\.flow-photos img\{height:min\(calc\(var\(--app-h\) \* \.24\),270px\)/);
  // coloring reference beside canvas, not overlaying the line art
  assert.ok(html.includes('class="coloring-main"'), "coloring-main wrapper");
  assert.match(css, /\.coloring-ref\{position:static/);
  assert.match(css, /\.coloring-subject\{color:#14243c\}/, "subject label readable in dark mode");
  assert.match(css, /body\.child \.swatch\{width:58px;height:58px\}/);
  // maintenance hotspots sit on the parts in the 747 photo, finger-sized
  for (const pos of ["left:86%;top:62%", "left:42%;top:71%", "left:31%;top:30%"]) {
    assert.ok(html.includes(pos), pos);
  }
  assert.match(css, /\.maint-stage\{aspect-ratio:3\/2/);
  assert.match(css, /\.hotspot\{width:60px;height:60px/);
  // hidden objects use % widths (never clipped) and show a found badge
  assert.ok(app.includes("width:${i.w}%"), "hidden item % width");
  assert.ok(!app.includes("width:${i.w}px"), "no fixed-px hidden items");
  assert.match(css, /\.hidden-item\.found::after\{content:"찾음!"/);
  // sound art hidden until answered; choices are big two-column buttons
  assert.ok(app.includes('$("#soundArt").innerHTML = "";'), "no hint photo before guessing");
  assert.match(css, /#soundChoices\{display:grid;grid-template-columns:1fr 1fr/);
  assert.match(css, /#soundArt:empty\{display:none\}/);
  // contrast + touch targets
  assert.match(css, /\.chip\.active\{background:#c2410c/);
  assert.match(css, /\.chip\{min-height:48px/);
  assert.match(css, /body\.child \.chip\{min-height:58px\}/);
  assert.match(css, /#atcList \.btn:disabled\{opacity:1/);
  // scroll-jump picks the container with the most overflow, hides the
  // disabled direction, and reserves tail space
  assert.ok(app.includes("candidates.sort"), "largest-overflow scroll container");
  assert.match(css, /\.scroll-jump-btn:disabled\{display:none\}/);
  assert.match(css, /body\.has-scroll-jump \.step-body::after/);
  // child bottom-bar titles without jargon
  assert.ok(app.includes("CHILD_TITLES"), "child progress titles");
  assert.ok(app.includes('"engine-bypass":"큰 선풍기 엔진"'));
});

test("home button, future detail, puzzle banner, simple coloring", () => {
  assert.ok(html.includes('id="navHome"') && html.includes("⌂ 홈"), "home button in bottom nav");
  assert.match(app, /#navHome"\).addEventListener\("click"[\s\S]*gotoStep\("start"\)/, "home goes to start step");
  assert.match(css, /\.nav-btn\.home\{min-width:76px\}/);
  // future hall: 8 topics listed, detailed card rows
  for (const topic of ["수소 비행기","조용한 초음속 비행기","날개와 몸통이 하나인 비행기","태양빛으로 오래 나는 비행기"]) {
    assert.ok(html.includes(topic), topic);
  }
  for (const label of ["원리","한계·과제","현재 진행 상황","예상 시기","어떻게 날까요?","언제쯤 탈 수 있을까요?"]) {
    assert.ok(app.includes(label), label);
  }
  assert.ok(app.includes("D.future.slice(0, 4)") && app.includes("D.future.slice(4)"), "future cards 4+4");
  // puzzle completion banner outside/below board, no overlay caption on photo
  assert.ok(app.includes("puzzle-complete-banner"), "completion banner");
  assert.ok(!app.includes("puzzle-caption"), "no caption overlaying completed picture");
  assert.match(css, /\.puzzle-complete-banner\{/);
  assert.match(css, /\.puzzle-caption\{display:none!important\}/);
  // simple coloring subjects + thicker default brush + bigger targets
  for (const id of ["coloring-simple-plane","coloring-simple-helicopter","coloring-simple-engine","coloring-simple-airport"]) {
    assert.ok(app.includes(id), id);
  }
  assert.ok(!app.includes('id:"coloring-747"'), "detailed coloring replaced");
  assert.ok(app.includes("let brushSize = 48"), "thicker default brush");
  assert.ok(app.includes("const brushSizes = [26, 48, 72]"), "brush sizes");
  assert.match(css, /body\.child \.swatch\{width:68px;height:68px\}/);
});

test("coloring palette beside canvas in right-hand tool column", () => {
  // Structure: subjects+reference top strip, then canvas left / tools right.
  const main = html.slice(html.indexOf('class="coloring-main"'), html.indexOf('data-step="kids-sound"'));
  assert.ok(html.includes('class="coloring-top"'), "compact subject top row");
  assert.ok(main.includes('class="coloring-canvas-wrap"'), "canvas wrapper");
  assert.ok(main.includes('class="coloring-side"'), "side tool column");
  assert.ok(main.indexOf('id="paintCanvas"') < main.indexOf('class="coloring-side"'), "canvas before side column");
  assert.ok(main.indexOf('class="coloring-side"') < main.indexOf('id="palette"'), "palette inside side column");
  assert.ok(main.indexOf('id="palette"') < main.indexOf('id="brushSizes"'), "palette above brush/tools");
  for (const id of ["colorEraser","colorUndo","colorReset","colorDownload"]) {
    assert.ok(main.indexOf('class="coloring-side"') < main.indexOf(`id="${id}"`), `${id} in side column`);
  }
  // Layout: grid canvas 1fr + fixed side column; palette 3 cols landscape,
  // 2 cols portrait tablet and phone; canvas scales by container size.
  assert.match(css, /\.coloring-main\{flex:1 1 auto;min-height:0;display:grid;[\s\S]*?grid-template-columns:minmax\(0,1fr\) 240px/);
  assert.match(css, /\.coloring-side \.palette\{display:grid;grid-template-columns:repeat\(3,1fr\)/);
  assert.match(css, /@media \(min-width:721px\) and \(orientation:portrait\)\{[\s\S]*?\.coloring-side \.palette\{grid-template-columns:repeat\(2,1fr\)\}/);
  assert.match(css, /@media \(max-width:720px\)\{[\s\S]*?\.coloring-main\{grid-template-columns:minmax\(0,1fr\) 152px[\s\S]*?\.coloring-side \.palette\{grid-template-columns:repeat\(2,1fr\)/);
  assert.match(css, /width:min\(100cqw,150cqh\)/, "canvas fits available width and height");
  assert.match(css, /\.coloring-box\{flex:1 1 auto;min-height:0;display:flex;flex-direction:column/);
  // Touch targets never below 44px, even on short phones.
  assert.match(css, /@media \(max-width:720px\) and \(max-height:800px\)\{[\s\S]*?\.coloring-side \.swatch,body\.child \.coloring-side \.swatch\{width:44px;height:44px\}/);
  assert.ok(html.includes("sidecontrols20261214"), "asset version bumped");
});

test("side-by-side controls audit: lab/engine/puzzle controls beside canvas", () => {
  // Short wide screens (iPad landscape): canvas left, controls right column,
  // same pattern as the coloring palette. Stacked portrait stays untouched.
  assert.match(css, /@media \(min-width:721px\) and \(max-height:900px\)\{[\s\S]*?\[data-step="principle-lab"\] \.box\{display:grid;[\s\S]*?grid-template-areas:"canvas sliders" "legend sliders" "result result" "force force"/);
  assert.match(css, /\[data-step="engine-bypass"\] \.engine-box\{grid-template-areas:"stage legend" "stage slider" "stage bars" "stage result" "stage hint"\}/);
  assert.match(css, /\[data-step="engine-thrust"\] \.engine-box\{grid-template-areas:"stage legend" "stage slider" "stage result" "stage hint"\}/);
  assert.match(css, /\[data-step="engine-cutaway"\] \.engine-box\{grid-template-areas:"stage chips" "stage detail"\}/);
  assert.match(css, /\.engine-box \.result:not\(\.engine-detail\)\{grid-area:result/);
  // Puzzle tray in a right-hand column; banner still below the board, and
  // the empty tray/result hide on completion so the banner needs no scroll.
  assert.match(css, /\.photo-puzzle\{display:grid;[\s\S]*?grid-template-columns:minmax\(0,1fr\) 300px;[\s\S]*?"board tray" "banner banner" "result result"/);
  assert.match(css, /\.puzzle-board\{grid-area:board;justify-self:center;width:min\(100%,calc\(\(var\(--app-h\) - 460px\) \* 1\.5\)\)\}/);
  assert.match(css, /\.photo-puzzle:has\(\.puzzle-complete-banner:not\(\[hidden\]\)\) \.puzzle-tray,/);
  assert.match(css, /\.photo-puzzle:has\(\.puzzle-complete-banner:not\(\[hidden\]\)\) \.puzzle-board\{\s*width:min\(100%,calc\(\(var\(--app-h\) - 530px\) \* 1\.5\)\)\}/);
  assert.ok(!app.includes("puzzle-caption"), "banner still not overlaying the picture");
  // Portrait puzzle shrinks instead of overflowing with 13 pieces.
  assert.match(css, /@media \(min-width:721px\) and \(orientation:portrait\)\{[\s\S]*?\.puzzle-board\{width:min\(100%,680px\)\}/);
  // Phone puzzle tray is one swipeable row, not 4 wrapped rows.
  assert.match(css, /@media \(max-width:720px\)\{[\s\S]*?\.puzzle-tray\{flex-wrap:nowrap;overflow-x:auto/);
  // Menu: 9 cards in 3 columns on iPad landscape; compact rows on phone.
  assert.match(css, /\.hall-menu\{grid-template-columns:repeat\(3,1fr\);gap:10px\}/);
  assert.match(css, /@media \(max-width:720px\)\{[\s\S]*?\.hall-card\{flex-direction:row;align-items:center;gap:8px;min-height:62px/);
  assert.match(css, /\.hall-card-meta\{display:none\}/);
  // Future cards 4 across on tablet; quiz options two columns everywhere.
  assert.match(css, /@media \(min-width:721px\)\{\s*\.future-grid\{grid-template-columns:repeat\(4,1fr\)\}/);
  assert.match(css, /#quizBox \.opts,#engineQuizBox \.opts\{display:grid;grid-template-columns:1fr 1fr/);
  // Size/history duplicate header photo capped (landscape) / dropped (phone);
  // timeline is a single swipeable row so the slider stays with the stage.
  assert.match(css, /\[data-step="exhibits-size"\] \.step-photo img,\s*\[data-step="history-main"\] \.step-photo img\{height:min\(calc\(var\(--app-h\) \* \.16\),150px\)\}/);
  assert.match(css, /\[data-step="exhibits-size"\] \.step-photo,\s*\[data-step="history-main"\] \.step-photo\{display:none\}/);
  assert.match(css, /\.timeline\{flex-wrap:nowrap;overflow-x:auto/);
  // Touch targets: sliders 44px tall; sound choices stay two-column on phone.
  assert.match(css, /input\[type=range\]\{min-height:44px\}/);
  assert.match(css, /#soundChoices\{grid-template-columns:1fr 1fr;gap:8px\}/);
  assert.ok(html.includes("sidecontrols20261214"), "asset version bumped");
  assert.ok(!html.includes("coloringpalette20261214"), "old asset version gone");
});

test("child mode: remaining difficult words swapped to easy words", () => {
  for (const text of ["바람 실험실에서 공기 흐름 보기", "보고 싶은 비행기를 눌러보세요!",
    "비행기 16종 — 눌러서 자세히 보기", "얼마나 클까요? 크기 비교",
    "옛날 비행기부터 지금 비행기까지", "하늘의 교통경찰 체험",
    "빨리 내려야 하는 비행기 → 기름이 적은 비행기 → 먼저 온 비행기",
    "비행기 고치는 사람 체험", "비행기를 돕는 장치들", "장치를 눌러보세요",
    "사람 타는 비행기", "싸우는 비행기", "아주 큰 고래", "기차 한 칸"]) {
    assert.ok(app.includes(text), text);
  }
});

console.log(`\n${passed} tests passed`);
