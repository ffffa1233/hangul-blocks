"use strict";
const D = window.MuseumData, L = window.MuseumLogic;
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const store = JSON.parse(localStorage.getItem("aviation-museum:v1") || "{}");
store.mode = store.mode || "child";
store.stamps = store.stamps || {};
store.quiz = store.quiz || {};
const save = () => localStorage.setItem("aviation-museum:v1", JSON.stringify(store));
let mode = store.mode;
let currentHall = "principle";

const MODE_LABEL = { child:"어린이박물관", youth:"청소년", adult:"일반" };
const docentLines = {
  child:"🦉 도슨트 부엉이: 안녕! 조각을 끌어다 놓고, 색칠하고, 소리도 맞혀봐요!",
  youth:"🦉 도슨트 부엉이: 실험실에서 날개 각도를 바꿔보며 양력을 직접 확인해 보세요.",
  adult:"🦉 도슨트 부엉이: 제원과 시스템, 물리를 깊이 있게 살펴보실 수 있습니다."
};

function stamp(hallId) {
  if (!store.stamps[hallId]) { store.stamps[hallId] = true; save(); renderStamps(); }
}
function renderStamps() {
  const board = $("#stampBoard");
  board.innerHTML = D.halls.map(h =>
    `<div class="stamp ${store.stamps[h.id] ? "done" : ""}"><span><span class="e">${store.stamps[h.id] ? h.emoji : "○"}</span>${h.name}</span></div>`).join("");
  const p = L.stampProgress(store.stamps, D.halls.length);
  $("#stampText").textContent = p.complete
    ? "🎉 축하해요! 모든 전시관 스탬프를 모았어요. 당신은 하늘박물관 명예 관람객!"
    : `스탬프 ${p.done}/${p.total}개 (${p.percent}%) — 전시관에서 체험하면 스탬프를 받아요.`;
}

function applyMode() {
  document.body.className = mode === "child" ? "child" : "";
  $$(".mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
  $("#docent").textContent = docentLines[mode];
  $$("[data-mode-text]").forEach(el => {
    const hall = D.halls.find(h => h.id === el.dataset.modeText);
    if (hall) el.textContent = hall[mode];
  });
  $("#bernoulliText").innerHTML = mode === "child"
    ? "<p>날개 위로 공기가 빠르게 지나가고, 아래 공기가 날개를 위로 밀어 올려요. 그래서 비행기가 떠요!</p>"
    : mode === "youth"
    ? "<p>날개 위쪽은 공기가 빨라 압력이 낮아지고, 아래쪽은 압력이 상대적으로 높아 날개를 위로 밉니다(베르누이 원리). 동시에 날개는 공기를 아래로 밀어내며(다운워시) 그 반작용으로도 양력을 얻습니다.</p>"
    : "<p>양력은 날개 표면의 압력 분포 적분으로 설명됩니다. 베르누이 관계는 속도장과 압력장의 관계를 보여주지만, '위아래 공기가 같은 시간에 만난다'는 등시간 통과 설명은 틀렸습니다. 순환(circulation)과 다운워시, 뉴턴 제3법칙 관점이 함께 필요합니다. 받음각이 임계값을 넘으면 흐름이 박리되어 실속합니다.</p>";
  renderExhibits(); renderJobs(); renderQuiz(); updateHistory(); updateSize();
}
$$(".mode-btn").forEach(b => b.addEventListener("click", () => {
  mode = b.dataset.mode; store.mode = mode; save(); applyMode();
}));

// Halls nav
$("#hallNav").innerHTML = D.halls.map(h =>
  `<button type="button" data-hall="${h.id}">${h.emoji} ${h.name}</button>`).join("");
function showHall(id) {
  currentHall = id;
  $$(".panel").forEach(p => p.hidden = p.id !== "panel-" + id);
  $$("#hallNav button").forEach(b => b.classList.toggle("active", b.dataset.hall === id));
  if (id === "principle") drawLab();
}
$$("#hallNav button").forEach(b => b.addEventListener("click", () => showHall(b.dataset.hall)));

// ---------- Physics lab ----------
const lab = { speed: $("#inSpeed"), angle: $("#inAngle"), area: $("#inArea"), alt: $("#inAlt"), weight: $("#inWeight") };
function drawLab() {
  const speed = +lab.speed.value, angle = +lab.angle.value, area = +lab.area.value,
        alt = +lab.alt.value, weight = +lab.weight.value;
  $("#vSpeed").textContent = speed + " km/h";
  $("#vAngle").textContent = angle + "°";
  $("#vArea").textContent = area + " m²";
  $("#vAlt").textContent = alt.toLocaleString() + " m";
  $("#vWeight").textContent = weight.toLocaleString() + " kg";
  const lift = L.liftForce({ speedKmh: speed, angleDeg: angle, wingArea: area, altitudeM: alt });
  const state = L.flightState({ liftN: lift, weightKg: weight, angleDeg: angle });
  const stateText = { climb:"⬆️ 양력이 무게보다 커서 떠올라요!", level:"➡️ 양력과 무게가 비슷해 수평 비행!", sink:"⬇️ 양력이 부족해서 가라앉아요. 속도를 높이거나 날개를 키워보세요.", stall:"⚠️ 실속! 받음각이 너무 커서 양력이 떨어졌어요." }[state];
  $("#labResult").textContent = `양력 약 ${Math.round(lift).toLocaleString()} N (무게 약 ${Math.round(weight*9.81).toLocaleString()} N) · ${stateText}`;
  if (state === "climb" || state === "level") stamp("principle");

  const cv = $("#labCanvas"), ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  // airflow streamlines
  ctx.strokeStyle = "rgba(11,107,203,.55)"; ctx.lineWidth = 2;
  const bend = Math.max(0, Math.min(46, lift / 9000));
  for (let i = 0; i < 7; i++) {
    const y = 45 + i * 42;
    ctx.beginPath(); ctx.moveTo(10, y);
    ctx.bezierCurveTo(220, y - (i < 3 ? bend : -bend * .5), 430, y - (i < 3 ? bend * .4 : -bend), 630, y + bend * .8);
    ctx.stroke();
  }
  // airfoil
  ctx.save(); ctx.translate(320, 190); ctx.rotate(-angle * Math.PI / 180);
  ctx.fillStyle = "#ff8a3d"; ctx.beginPath();
  ctx.moveTo(-150, 0); ctx.quadraticCurveTo(-40, -52, 90, -16); ctx.quadraticCurveTo(150, -4, 155, 4);
  ctx.quadraticCurveTo(40, 20, -150, 0); ctx.fill(); ctx.restore();
  // force arrows
  const arrow = (x, y, dx, dy, color, label) => {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + dx, y + dy, 7, 0, 7); ctx.fill();
    ctx.font = "bold 20px sans-serif"; ctx.fillText(label, x + dx + 10, y + dy + 6);
  };
  const liftLen = Math.min(130, lift / 4500);
  arrow(320, 185, 0, -liftLen, "#12805c", "양력");
  arrow(320, 200, 0, Math.min(130, weight / 450), "#d64545", "무게");
  arrow(455, 192, Math.min(120, speed / 2.6), 0, "#0b6bcb", "추력");
  arrow(185, 192, -Math.min(110, speed / 3), 0, "#7a4fd0", "항력");
}
Object.values(lab).forEach(el => el.addEventListener("input", drawLab));

// ---------- Exhibits ----------
let typeFilter = "전체";
function renderExhibits() {
  const types = ["전체", ...new Set(D.aircraft.map(a => a.type))];
  $("#typeFilters").innerHTML = types.map(t =>
    `<button type="button" class="chip ${t === typeFilter ? "active" : ""}" data-type="${t}">${t}</button>`).join("");
  $$("#typeFilters .chip").forEach(c => c.addEventListener("click", () => { typeFilter = c.dataset.type; renderExhibits(); }));
  const list = D.aircraft.filter(a => typeFilter === "전체" || a.type === typeFilter);
  $("#exhibitGrid").innerHTML = list.map(a =>
    `<button type="button" class="exhibit" data-id="${a.id}"><span class="emoji">${a.emoji}</span><b>${a.name}</b><span>${a.type} · ${a.year}년 · 길이 ${a.length}m</span></button>`).join("");
  $$("#exhibitGrid .exhibit").forEach(card => card.addEventListener("click", () => {
    const a = D.aircraft.find(x => x.id === card.dataset.id);
    const detail = $("#exhibitDetail"); detail.hidden = false;
    detail.innerHTML = `<h3>${a.emoji} ${a.name}</h3><p>${a[mode]}</p>
      <p><b>길이</b> ${a.length}m · <b>날개폭</b> ${a.wingspan}m · <b>좌석</b> ${a.seats || "없음"} · <b>속도</b> 약 ${a.speed.toLocaleString()}km/h · <b>항속거리</b> 약 ${a.range.toLocaleString()}km</p>
      <p>💡 ${a.fact}</p>`;
    stamp("exhibits");
    detail.scrollIntoView({ behavior:"smooth", block:"nearest" });
  }));
}

// ---------- Size comparison ----------
$("#sizeAircraft").innerHTML = D.aircraft.map(a => `<option value="${a.id}">${a.name}</option>`).join("");
$("#sizeAircraft").value = "a380";
function updateSize() {
  const a = D.aircraft.find(x => x.id === $("#sizeAircraft").value) || D.aircraft[0];
  const dim = $("#sizeDim").value;
  const value = a[dim];
  const max = Math.max(value, ...D.compareObjects.map(o => o.size));
  const rows = [{ name:a.name, size:value, emoji:a.emoji, cls:"" },
    ...D.compareObjects.map(o => ({ name:o.name, size:o.size, emoji:o.emoji, cls:"obj" }))];
  $("#sizeCompare").innerHTML = rows.map(r =>
    `<div class="size-row"><span>${r.emoji} ${r.name}</span><div class="size-bar ${r.cls}" style="width:${Math.max(1.5, r.size / max * 100)}%"></div><b>${r.size}m</b></div>`).join("");
  const bus = D.compareObjects.find(o => o.id === "bus");
  const field = D.compareObjects.find(o => o.id === "field");
  $("#sizeText").textContent = mode === "child"
    ? `${a.name}의 ${dim === "length" ? "길이" : "날개폭"}는 버스 약 ${(value/bus.size).toFixed(1)}대를 이어 붙인 만큼 커요!`
    : `${a.name} ${dim === "length" ? "길이" : "날개폭"} ${value}m = ${L.comparePhrase(value, bus.size, "버스", "대")}, 축구장 길이의 약 ${Math.round(value/field.size*100)}%입니다.`;
  stamp("exhibits");
}
$("#sizeAircraft").addEventListener("change", updateSize);
$("#sizeDim").addEventListener("change", updateSize);

// ---------- History ----------
function updateHistory() {
  const year = +$("#yearSlider").value;
  $("#yearLabel").textContent = year + "년";
  const a = L.aircraftAtYear(D.history, year);
  const scale = Math.max(28, a.length * 1.9);
  $("#historyStage").innerHTML =
    `<div class="plane-silhouette" style="font-size:${scale}px">${a.emoji}</div>
     <div><b style="font-size:1.3em">${a.name}</b><br>${a.year}년 · 길이 ${a.length}m · 날개폭 ${a.wingspan}m<br>좌석 ${a.seats} · 속도 약 ${a.speed.toLocaleString()}km/h · 항속거리 약 ${a.range.toLocaleString()}km</div>`;
  $("#historyText").textContent = mode === "child"
    ? `${a.year}년의 ${a.name}는 버스 약 ${(a.length/11).toFixed(1)}대 길이예요. ${a.child}`
    : a[mode];
  $("#timeline").innerHTML = D.history.map(h =>
    `<button type="button" class="chip ${h.id === a.id ? "active" : ""}" data-year="${h.year}">${h.year} ${h.name}</button>`).join("");
  $$("#timeline button").forEach(b => b.addEventListener("click", () => {
    $("#yearSlider").value = b.dataset.year; updateHistory(); stamp("history");
  }));
}
$("#yearSlider").addEventListener("input", () => { updateHistory(); stamp("history"); });

// ---------- Jobs / systems / future ----------
function renderJobs() {
  $("#jobGrid").innerHTML = D.jobs.map(j =>
    `<div class="exhibit"><span class="emoji">${j.emoji}</span><b>${j.name}</b><span>${mode === "child" ? j.child : j.text}</span></div>`).join("");
}
$("#systemNodes").innerHTML = D.systems.map(s =>
  `<button type="button" class="chip" data-sys="${s.id}">${s.emoji} ${s.name}</button>`).join("");
function showSystem(id) {
  const s = D.systems.find(x => x.id === id) || D.systems[0];
  $$("#systemNodes .chip").forEach(c => c.classList.toggle("active", c.dataset.sys === s.id));
  $("#systemDetail").innerHTML = `<h3>${s.emoji} ${s.name}</h3><p>${mode === "child" ? s.text.split(".")[0] + "." : s.text}</p>`;
  stamp("systems");
}
$$("#systemNodes .chip").forEach(c => c.addEventListener("click", () => showSystem(c.dataset.sys)));
$("#futureGrid").innerHTML = D.future.map(f =>
  `<div class="exhibit"><span class="emoji">${f.emoji}</span><b>${f.name}</b><span>${f.text}</span><br><span>✅ ${f.good}<br>⚠️ ${f.hard}</span></div>`).join("");

// ---------- ATC experience ----------
const atcPlanes = [
  { id:"a", label:"✈️ 하늘항공 101 — 연료 넉넉, 10분 전 도착", rank:3 },
  { id:"b", label:"🚑 응급 환자 탑승 — 긴급 착륙 요청", rank:1 },
  { id:"c", label:"✈️ 바다항공 202 — 연료가 적어요", rank:2 },
  { id:"d", label:"✈️ 산항공 303 — 방금 도착, 연료 넉넉", rank:4 },
];
let atcStep = 1;
function renderAtc() {
  atcStep = 1;
  $("#atcList").innerHTML = [...atcPlanes].sort(() => 0.5 - Math.random()).map(p =>
    `<button type="button" class="btn" data-atc="${p.id}" data-rank="${p.rank}">${p.label}</button>`).join("");
  $("#atcResult").textContent = "";
  $$("#atcList button").forEach(b => b.addEventListener("click", () => {
    if (+b.dataset.rank === atcStep) {
      b.disabled = true; b.textContent = atcStep + "번째 착륙 ✅ " + b.textContent;
      atcStep++;
      if (atcStep > atcPlanes.length) {
        $("#atcResult").textContent = "🎉 모두 안전하게 착륙했어요! 관제사 임무 완료!";
        stamp("airport");
      } else $("#atcResult").textContent = "좋아요! 다음 비행기를 골라보세요.";
    } else {
      $("#atcResult").textContent = "🤔 규칙을 다시 봐요. 긴급한 비행기가 먼저예요.";
    }
  }));
}
$("#atcReset").addEventListener("click", renderAtc);

// ---------- Maintenance ----------
const faults = new Set(["engine","wheel","tail"]);
let foundFaults = new Set();
$$("#maintStage .hotspot").forEach(h => h.addEventListener("click", () => {
  if (faults.has(h.dataset.fault)) {
    foundFaults.add(h.dataset.fault); h.classList.add("found");
    $("#maintResult").textContent = foundFaults.size === 3
      ? "🎉 이상한 곳 3군데를 모두 찾았어요! 정비 완료, 출발 준비 끝!"
      : `찾았어요! (${foundFaults.size}/3)`;
    if (foundFaults.size === 3) stamp("airport");
  } else {
    $("#maintResult").textContent = "여기는 괜찮아요. 단서를 다시 읽어보세요.";
  }
}));

// ---------- Drag puzzle (generic) ----------
function makePuzzle(stageEl, pieces, resultEl, progressEl, onComplete) {
  stageEl.innerHTML = "";
  let placed = 0, selected = null;
  const W = () => stageEl.clientWidth, H = () => stageEl.clientHeight;
  pieces.forEach((p, i) => {
    const target = document.createElement("button");
    target.type = "button"; target.className = "target"; target.textContent = p.label;
    target.style.left = p.tx + "%"; target.style.top = p.ty + "%";
    target.style.width = p.w + "%"; target.style.height = p.h + "%";
    target.dataset.id = p.id;
    target.setAttribute("aria-label", p.label + " 자리");
    stageEl.appendChild(target);

    const piece = document.createElement("button");
    piece.type = "button"; piece.className = "piece";
    piece.innerHTML = `<span style="font-size:1.6em">${p.emoji}</span><br>${p.label}`;
    piece.style.width = p.w + "%"; piece.style.height = p.h + "%";
    piece.style.left = (4 + (i % 4) * 24) + "%";
    piece.style.top = (i < 4 ? 4 : 82) + "%";
    piece.dataset.id = p.id;
    piece.setAttribute("aria-label", p.label + " 조각");
    stageEl.appendChild(piece);

    const tryPlace = () => {
      const pr = piece.getBoundingClientRect(), tr = target.getBoundingClientRect(), sr = stageEl.getBoundingClientRect();
      const pc = { x: pr.left - sr.left + pr.width / 2, y: pr.top - sr.top + pr.height / 2 };
      const tc = { x: tr.left - sr.left + tr.width / 2, y: tr.top - sr.top + tr.height / 2 };
      if (L.isSnapped(pc, tc, Math.max(46, W() * 0.09))) {
        piece.style.left = p.tx + "%"; piece.style.top = p.ty + "%";
        piece.classList.add("placed"); piece.disabled = true;
        target.classList.add("filled"); target.textContent = "";
        placed++;
        if (progressEl) progressEl.textContent = `${placed}/${pieces.length} 완성`;
        if (placed === pieces.length) onComplete(stageEl);
        return true;
      }
      return false;
    };
    piece.addEventListener("click", () => {
      if (piece.classList.contains("placed")) return;
      $$(".piece", stageEl).forEach(x => x.classList.remove("selected"));
      selected = piece; piece.classList.add("selected");
    });
    target.addEventListener("click", () => {
      if (!selected || selected.dataset.id !== p.id) return;
      const sr = stageEl.getBoundingClientRect(), tr = target.getBoundingClientRect();
      selected.style.left = ((tr.left - sr.left) / W() * 100) + "%";
      selected.style.top = ((tr.top - sr.top) / H() * 100) + "%";
      tryPlace(); selected = null;
    });
    piece.addEventListener("pointerdown", (e) => {
      if (piece.classList.contains("placed")) return;
      piece.setPointerCapture(e.pointerId);
      const sr = stageEl.getBoundingClientRect();
      const startX = e.clientX, startY = e.clientY;
      const origLeft = piece.offsetLeft, origTop = piece.offsetTop;
      const move = (ev) => {
        piece.style.left = ((origLeft + ev.clientX - startX) / W() * 100) + "%";
        piece.style.top = ((origTop + ev.clientY - startY) / H() * 100) + "%";
      };
      const up = () => {
        piece.removeEventListener("pointermove", move);
        piece.removeEventListener("pointerup", up);
        if (!tryPlace() && resultEl) resultEl.textContent = "조금 더 가까이 놓아보세요! 점선 자리를 찾아봐요.";
      };
      piece.addEventListener("pointermove", move);
      piece.addEventListener("pointerup", up);
    });
  });
  if (progressEl) progressEl.textContent = `0/${pieces.length} 완성`;
}
const planeEasy = [
  { id:"wing", label:"날개", emoji:"🪽", tx:42, ty:44, w:24, h:20 },
  { id:"wheel", label:"바퀴", emoji:"🛞", tx:46, ty:70, w:14, h:16 },
  { id:"tail", label:"꼬리날개", emoji:"🔺", tx:8, ty:26, w:16, h:20 },
  { id:"prop", label:"프로펠러", emoji:"🌀", tx:84, ty:38, w:13, h:24 },
];
const planeHardExtra = [
  { id:"window", label:"창문", emoji:"🪟", tx:58, ty:34, w:13, h:15 },
  { id:"engine", label:"엔진", emoji:"🔥", tx:64, ty:58, w:15, h:16 },
  { id:"door", label:"문", emoji:"🚪", tx:30, ty:42, w:11, h:20 },
];
function setupPlanePuzzle() {
  const hard = $("#puzzleLevel").value === "hard";
  const stage = $("#puzzleStage");
  stage.innerHTML = `<div style="position:absolute;left:18%;top:34%;width:64%;height:26%;background:rgba(255,255,255,.85);border-radius:999px;display:grid;place-items:center;font-size:44px">✈️</div>`;
  const holder = document.createElement("div");
  holder.style.cssText = "position:absolute;inset:0";
  stage.appendChild(holder);
  $("#puzzleResult").textContent = "";
  makePuzzle(holder, hard ? [...planeEasy, ...planeHardExtra] : planeEasy,
    $("#puzzleResult"), $("#puzzleProgress"), (el) => {
      $("#puzzleResult").textContent = "🎉 비행기 완성! 이제 날아올라요!";
      el.classList.add("fly-away");
      stamp("kids");
      setTimeout(() => el.classList.remove("fly-away"), 2200);
    });
}
$("#puzzleReset").addEventListener("click", setupPlanePuzzle);
$("#puzzleLevel").addEventListener("change", setupPlanePuzzle);

function setupAirportPuzzle() {
  const stage = $("#airportStage");
  stage.innerHTML = `<div style="position:absolute;left:0;right:0;bottom:12%;height:14%;background:#5b6b84;color:#fff;display:grid;place-items:center;font-weight:800">활주로</div>`;
  const holder = document.createElement("div");
  holder.style.cssText = "position:absolute;inset:0";
  stage.appendChild(holder);
  $("#airportResult").textContent = "";
  makePuzzle(holder, [
    { id:"tower", label:"관제탑", emoji:"🗼", tx:6, ty:30, w:15, h:30 },
    { id:"plane", label:"비행기", emoji:"✈️", tx:42, ty:52, w:24, h:20 },
    { id:"cart", label:"수하물차", emoji:"🧳", tx:74, ty:62, w:16, h:16 },
    { id:"sun", label:"태양", emoji:"☀️", tx:84, ty:6, w:12, h:16 },
    { id:"cloud", label:"구름", emoji:"☁️", tx:30, ty:8, w:16, h:14 },
  ], $("#airportResult"), null, () => {
    $("#airportResult").textContent = "🎉 공항 완성! 비행기가 출발 준비를 마쳤어요!";
    stamp("kids");
  });
}
$("#airportReset").addEventListener("click", setupAirportPuzzle);

// ---------- Coloring ----------
const colors = ["#ff595e","#ff924c","#ffca3a","#8ac926","#1982c4","#6a4c93","#ff8fab","#ffffff","#8d6e63","#222222"];
let currentColor = colors[4];
$("#palette").innerHTML = colors.map(c =>
  `<button type="button" class="swatch ${c === currentColor ? "active" : ""}" data-color="${c}" style="background:${c}" aria-label="색상 ${c}"></button>`).join("");
$$("#palette .swatch").forEach(s => s.addEventListener("click", () => {
  currentColor = s.dataset.color;
  $$("#palette .swatch").forEach(x => x.classList.toggle("active", x === s));
}));
const defaultFills = {};
$$("#colorSvg .paint").forEach(el => {
  defaultFills[el.dataset.name] = el.getAttribute("fill");
  el.addEventListener("click", () => { el.setAttribute("fill", currentColor); stamp("kids"); });
});
$("#colorReset").addEventListener("click", () =>
  $$("#colorSvg .paint").forEach(el => el.setAttribute("fill", defaultFills[el.dataset.name])));
$("#colorDownload").addEventListener("click", () => {
  const svg = new XMLSerializer().serializeToString($("#colorSvg"));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([svg], { type:"image/svg+xml" }));
  a.download = "my-airplane.svg"; a.click();
  URL.revokeObjectURL(a.href);
});

// ---------- Sound guessing (synthesized) ----------
const sounds = [
  { id:"prop", label:"프로펠러 비행기", emoji:"🌀" },
  { id:"jet", label:"제트 여객기", emoji:"✈️" },
  { id:"heli", label:"헬리콥터", emoji:"🚁" },
  { id:"bell", label:"공항 안내 종소리", emoji:"🔔" },
];
let soundAnswer = null, soundScore = 0, soundRounds = 0;
function playSynth(id) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const now = ctx.currentTime;
  const gain = ctx.createGain(); gain.gain.value = 0.16; gain.connect(ctx.destination);
  if (id === "bell") {
    [880, 660].forEach((f, i) => {
      const o = ctx.createOscillator(); o.frequency.value = f; o.type = "sine";
      o.connect(gain); o.start(now + i * 0.45); o.stop(now + i * 0.45 + 0.4);
    }); return;
  }
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 1.6, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource(); noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = id === "jet" ? "highpass" : "lowpass";
  filter.frequency.value = id === "jet" ? 900 : 420;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = id === "heli" ? 13 : id === "prop" ? 28 : 0.1;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = id === "jet" ? 0.01 : 0.12;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  noise.connect(filter); filter.connect(gain);
  noise.start(now); noise.stop(now + 1.6); lfo.start(now); lfo.stop(now + 1.6);
}
$("#soundChoices").innerHTML = sounds.map(s =>
  `<button type="button" class="btn" data-sound="${s.id}">${s.emoji} ${s.label}</button>`).join("");
$("#soundPlay").addEventListener("click", () => {
  soundAnswer = sounds[Math.floor(Math.random() * sounds.length)];
  playSynth(soundAnswer.id);
  $("#soundResult").textContent = "무슨 소리일까요? 골라보세요!";
});
$$("#soundChoices button").forEach(b => b.addEventListener("click", () => {
  if (!soundAnswer) { $("#soundResult").textContent = "먼저 소리 듣기를 눌러보세요."; return; }
  soundRounds++;
  if (b.dataset.sound === soundAnswer.id) {
    soundScore++;
    $("#soundResult").textContent = `🎉 정답! ${soundAnswer.label} 소리였어요. (${soundScore}/${soundRounds})`;
    stamp("kids");
  } else {
    $("#soundResult").textContent = `아쉬워요. 정답은 ${soundAnswer.label}였어요. (${soundScore}/${soundRounds})`;
  }
  soundAnswer = null;
}));

// ---------- Hidden objects ----------
const hiddenItems = [
  { id:"plane", label:"비행기", emoji:"✈️", x:12, y:18 },
  { id:"tower", label:"관제탑", emoji:"🗼", x:82, y:30 },
  { id:"wheel", label:"바퀴", emoji:"🛞", x:45, y:76 },
  { id:"pilot", label:"조종사", emoji:"🧑‍✈️", x:64, y:55 },
  { id:"bag", label:"여행 가방", emoji:"🧳", x:26, y:62 },
];
let hiddenFound = new Set();
function setupHidden() {
  hiddenFound = new Set();
  $("#hiddenList").textContent = hiddenItems.map(i => i.label).join(", ");
  const decoys = ["☁️","🌳","🏠","🚗","🌼","🐦","☀️","🏢"].map((e, i) =>
    `<span class="hidden-item" style="left:${6 + i * 12}%;top:${i % 2 ? 8 : 84}%">${e}</span>`).join("");
  $("#hiddenStage").innerHTML = decoys + hiddenItems.map(i =>
    `<button type="button" class="hidden-item" data-hidden="${i.id}" style="left:${i.x}%;top:${i.y}%" aria-label="${i.label}">${i.emoji}</button>`).join("");
  $("#hiddenResult").textContent = "";
  $$("#hiddenStage [data-hidden]").forEach(b => b.addEventListener("click", () => {
    hiddenFound.add(b.dataset.hidden); b.classList.add("found");
    $("#hiddenResult").textContent = hiddenFound.size === hiddenItems.length
      ? "🎉 다 찾았어요! 눈이 정말 밝네요!" : `찾았어요! (${hiddenFound.size}/${hiddenItems.length})`;
    if (hiddenFound.size === hiddenItems.length) stamp("kids");
  }));
}
$("#hiddenReset").addEventListener("click", setupHidden);

// ---------- Quiz ----------
function renderQuiz() {
  const qs = D.quizzes[mode];
  const saved = store.quiz[mode];
  $("#quizBox").innerHTML = qs.map((q, qi) => `
    <div class="quiz-q"><b>${qi + 1}. ${q.q}</b>
      <div class="opts">${q.options.map((o, oi) =>
        `<button type="button" class="btn" data-q="${qi}" data-o="${oi}">${o}</button>`).join("")}</div>
      <p class="hint" id="quizWhy${qi}"></p>
    </div>`).join("");
  const answers = {};
  $$("#quizBox button").forEach(b => b.addEventListener("click", () => {
    const qi = +b.dataset.q, oi = +b.dataset.o;
    answers[qi] = oi;
    const q = qs[qi];
    $("#quizWhy" + qi).textContent = (oi === q.answer ? "✅ 정답! " : "❌ 아쉬워요. ") + q.why;
    if (Object.keys(answers).length === qs.length) {
      const s = L.quizScore(qs.map((_, i) => answers[i]), qs);
      store.quiz[mode] = s; save();
      $("#quizResult").textContent = `퀴즈 결과: ${s.correct}/${s.total}문제 정답 (${s.percent}%)`;
      stamp(currentHall);
    }
  }));
  $("#quizResult").textContent = saved ? `지난 퀴즈 기록: ${saved.correct}/${saved.total}문제 정답` : "";
}

// ---------- Init ----------
renderStamps();
applyMode();
showHall("principle");
showSystem("atc");
renderAtc();
setupPlanePuzzle();
setupAirportPuzzle();
setupHidden();
drawLab();
