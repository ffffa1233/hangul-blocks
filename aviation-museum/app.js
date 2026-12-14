"use strict";
const D = window.MuseumData, L = window.MuseumLogic, I = window.MuseumIllustrations;
const $ = (s, root) => (root || document).querySelector(s);
const $$ = (s, root) => [...(root || document).querySelectorAll(s)];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const store = JSON.parse(localStorage.getItem("aviation-museum:v1") || "{}");
store.mode = store.mode || "child";
store.stamps = store.stamps || {};
store.quiz = store.quiz || {};
const save = () => localStorage.setItem("aviation-museum:v1", JSON.stringify(store));
let mode = store.mode;
let currentHall = null;
let userInteracted = false;
addEventListener("pointerdown", () => { userInteracted = true; }, { once:true });
addEventListener("keydown", () => { userInteracted = true; }, { once:true });

const HALL_ICONS = { principle:"wing", engine:"plane", exhibits:"plane", history:"history", airport:"people", systems:"radar", future:"future", kids:"puzzle" };
const JOB_ICONS = ["plane","headset","wrench","people","briefcase","map"];
const SYSTEM_ICONS = { atc:"tower", radar:"radar", nav:"compass", weather:"weather", safety:"shield", "airport-sys":"building" };
const FUTURE_ART = ["electric","evtol","airliner","drone"];
const FUTURE_PHOTO = [null, null, "images/b787.jpg", "images/drone.jpg"];
const docentLines = {
  child:"도슨트 부엉이: 안녕! 조각을 끌어다 놓고, 색칠하고, 소리도 맞혀봐요!",
  youth:"도슨트 부엉이: 풍동 실험실에서 날개 각도를 바꿔보며 공기 흐름과 양력을 직접 확인해 보세요.",
  adult:"도슨트 부엉이: 제원과 시스템, 물리를 깊이 있게 살펴보실 수 있습니다."
};

const photoSrc = (path) => { const key = String(path).split("/").pop().replace(/\.jpg.*$/, ""); return (window.AircraftPhotos && window.AircraftPhotos[key]) || path; };
$$("img[src^='images/']").forEach(img => { img.src = photoSrc(img.getAttribute("src")); });
// Static illustrated chrome
const heroSceneEl = $("#heroScene"); if (heroSceneEl) heroSceneEl.innerHTML = I.heroScene();
$$("[data-icon]").forEach(el => {
  const name = el.dataset.icon === "bag-icon" ? "briefcase" : el.dataset.icon;
  el.innerHTML = I.icon(name, el.closest("h2,h3") ? 26 : 22);
});
$$("[data-art]").forEach(el => {
  const art = el.dataset.art;
  el.innerHTML = art === "tower" ? I.objectSvg("tower") : I.aircraft(art);
});
$("#maintPlane").innerHTML = I.aircraft("airliner");
$("#colorWrap").innerHTML = I.coloringSvg();
$("#soundArt").innerHTML = I.aircraft("airliner");
$("#atcSky").innerHTML =
  `<div class="atc-plane p1">${I.aircraft("b787")}</div><div class="atc-plane p2">${I.aircraft("fighter")}</div>`;
$("#systemDiagram").innerHTML = `<svg viewBox="0 0 1200 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="관제탑 레이더와 비행기가 연결된 항공 시스템 그림">
  <rect width="1200" height="300" fill="#bfe3ff"/>
  <g class="cloud-drift" fill="#fff"><ellipse cx="220" cy="58" rx="86" ry="26"/><ellipse cx="268" cy="42" rx="58" ry="30"/></g>
  <g transform="translate(120 18) scale(.62)">${I.aircraft("airliner").replace(/<svg[^>]*>|<\/svg>/g,"")}</g>
  <g transform="translate(700 6) scale(.5)">${I.aircraft("fighter").replace(/<svg[^>]*>|<\/svg>/g,"")}</g>
  <path d="M0 252 L1200 252 L1200 300 L0 300Z" fill="#5b6b84"/>
  <g transform="translate(880 54) scale(.82)">${I.objectSvg("tower").replace(/<svg[^>]*>|<\/svg>/g,"")}</g>
  <g transform="translate(430 150)"><path d="M0 102 L18 34 L34 34 L52 102Z" fill="#dbe7f2" stroke="#7d93ab" stroke-width="4"/>
    <g class="radar-sweep"><path d="M26 34 L96 -34 A96 96 0 0 1 122 34Z" fill="#38b6d3" opacity=".28"/></g>
    <ellipse cx="26" cy="30" rx="46" ry="14" fill="#e8eef5" stroke="#7d93ab" stroke-width="4" transform="rotate(-18 26 30)"/></g>
  <g fill="none" stroke="#0b6bcb" stroke-width="4" stroke-dasharray="10 10" opacity=".75">
    <path d="M470 92 Q650 30 900 92"/><path d="M500 150 Q700 96 920 128"/></g>
</svg>`;

function stamp(hallId) {
  if (!hallId || !userInteracted) return;
  if (!store.stamps[hallId]) { store.stamps[hallId] = true; save(); renderStamps(); renderHallMenu(); }
}
function renderStamps() {
  const board = D.halls.map(h =>
    `<div class="stamp ${store.stamps[h.id] ? "done" : ""}"><span><span class="e">${I.icon(HALL_ICONS[h.id], 30)}</span>${h.name}</span></div>`).join("");
  $("#stampBoard").innerHTML = board;
  const fin = $("#stampBoardFinal"); if (fin) fin.innerHTML = board;
  const p = L.stampProgress(store.stamps, D.halls.length);
  const text = p.complete
    ? "축하해요! 모든 전시관 스탬프를 모았어요. 당신은 하늘박물관 명예 관람객!"
    : `스탬프 ${p.done}/${p.total}개 (${p.percent}%) — 전시관을 끝까지 관람하면 스탬프를 받아요.`;
  $("#stampText").textContent = text;
  const ft = $("#stampTextFinal"); if (ft) ft.textContent = text;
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
    ? "<p>공기가 좁은 곳을 지날 때는 빨라져요. 날개 위로 공기가 빠르게 지나가고, 아래 공기가 날개를 위로 밀어 올려요. 그래서 비행기가 떠요!</p>"
    : mode === "youth"
    ? "<p>날개 위쪽은 공기가 빨라 압력이 낮아지고, 아래쪽은 압력이 상대적으로 높아 날개를 위로 밉니다(베르누이 원리). 동시에 날개는 공기를 아래로 밀어내며(다운워시) 그 반작용으로도 양력을 얻습니다. 위 압력계와 아래 압력계를 비교해 보세요.</p>"
    : "<p>양력은 날개 표면의 압력 분포 적분으로 설명됩니다. 베르누이 관계는 속도장과 압력장의 관계를 보여주지만, '위아래 공기가 같은 시간에 만난다'는 등시간 통과 설명은 틀렸습니다. 순환(circulation)과 다운워시, 뉴턴 제3법칙 관점이 함께 필요합니다. 받음각이 임계값을 넘으면 흐름이 박리되어 실속합니다.</p>";
  renderExhibits(); renderJobs(); renderFuture(); renderQuiz(); updateHistory(); updateSize(); updateLabReadout();
  if (typeof renderEngineStage === "function") { renderEngineStage(); renderEngineTypes(); updateBypass(); updateThrust(); renderEngineQuiz(); }
  if (typeof renderHallMenu === "function" && document.querySelector("#hallMenu")) renderHallMenu();
}
$$(".mode-btn").forEach(b => b.addEventListener("click", () => {
  mode = b.dataset.mode; store.mode = mode; save();
  quizIndex = 0; quizAnswers = {}; quizDone = false;
  applyMode();
}));

/* Step router is defined near the end of this file (gotoStep). */

// ---------- Animated wind tunnel + venturi ----------
const lab = { speed: $("#inSpeed"), angle: $("#inAngle"), area: $("#inArea"), alt: $("#inAlt"), weight: $("#inWeight"), thrust: $("#inThrust") };
const labState = { lift: 0, weightN: 0, drag: 0, thrustN: 0, state: "level", t: 0, raf: 0, particles: [] };
for (let i = 0; i < 150; i++) {
  labState.particles.push({ x: Math.random(), lane: Math.random(), speed: .75 + Math.random() * .5, size: 1.6 + Math.random() * 2.6 });
}
const venturiParticles = Array.from({ length: 90 }, () => ({ x: Math.random(), lane: Math.random() * 2 - 1, speed: .8 + Math.random() * .4 }));

function labValues() {
  return {
    speed: +lab.speed.value, angle: +lab.angle.value, area: +lab.area.value,
    alt: +lab.alt.value, weight: +lab.weight.value, thrust: +lab.thrust.value
  };
}
function updateLabReadout() {
  const v = labValues();
  $("#vSpeed").textContent = v.speed + " km/h";
  $("#vAngle").textContent = v.angle + "°";
  $("#vArea").textContent = v.area + " m²";
  $("#vAlt").textContent = v.alt.toLocaleString() + " m";
  $("#vWeight").textContent = v.weight.toLocaleString() + " kg";
  $("#vThrust").textContent = v.thrust + "%";
  const lift = L.liftForce({ speedKmh: v.speed, angleDeg: v.angle, wingArea: v.area, altitudeM: v.alt });
  const state = L.flightState({ liftN: lift, weightKg: v.weight, angleDeg: v.angle });
  const drag = lift * (0.045 + Math.max(0, v.angle) * 0.006 + (v.angle > 15 ? .16 : 0));
  const thrustN = v.thrust / 100 * Math.max(lift, v.weight * 9.81) * .42;
  Object.assign(labState, { lift, weightN: v.weight * 9.81, drag, thrustN, state, values: v });
  const stateText = {
    climb: "양력이 무게보다 커서 떠올라요!",
    level: "양력과 무게가 비슷해 수평 비행!",
    sink: "양력이 부족해서 가라앉아요. 속도를 높이거나 날개를 키워보세요.",
    stall: "실속! 받음각이 너무 커서 흐름이 떨어져 나가고 양력이 줄었어요."
  }[state];
  $("#labResult").textContent = `양력 약 ${Math.round(lift).toLocaleString()} N (무게 약 ${Math.round(labState.weightN).toLocaleString()} N) · ${stateText}`;
  const maxF = Math.max(lift, labState.weightN, thrustN, drag, 1);
  const bars = [
    ["양력", lift, "#12805c"], ["무게", labState.weightN, "#d64545"],
    ["추력", thrustN, "#0b6bcb"], ["항력", drag, "#7a4fd0"]
  ];
  $("#forceBars").innerHTML = bars.map(([name, val, color]) =>
    `<div class="force-bar"><span>${name}</span><div class="force-track"><div class="force-fill" style="width:${Math.max(2, val / maxF * 100)}%;background:${color}"></div></div><span>${Math.round(val).toLocaleString()} N</span></div>`).join("");
  if (state === "climb" || state === "level") stamp("principle");
  if (reducedMotion) drawLabFrame(0);
}

function drawCanvasPlane(ctx, x, y, scale, pitch, bob) {
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(pitch); ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(20,55,95,.18)";
  ctx.beginPath(); ctx.ellipse(0, 58, 118, 10, 0, 0, Math.PI * 2); ctx.fill();
  // tail + fuselage + wing + engine + windows: detailed silhouette
  ctx.fillStyle = "#0b6bcb";
  ctx.beginPath(); ctx.moveTo(-96, -8); ctx.lineTo(-72, -52); ctx.lineTo(-52, -50); ctx.lineTo(-44, -6); ctx.closePath(); ctx.fill();
  const grad = ctx.createLinearGradient(0, -34, 0, 30);
  grad.addColorStop(0, "#ffffff"); grad.addColorStop(.6, "#eef4fa"); grad.addColorStop(1, "#b9cddd");
  ctx.fillStyle = grad; ctx.strokeStyle = "#7d93ab"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-118, 4); ctx.quadraticCurveTo(-112, -24, -62, -28); ctx.lineTo(58, -28);
  ctx.quadraticCurveTo(104, -24, 126, 2); ctx.quadraticCurveTo(104, 24, 52, 26);
  ctx.lineTo(-72, 24); ctx.quadraticCurveTo(-112, 20, -118, 4); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "#0b8a7a"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-104, 14); ctx.quadraticCurveTo(0, 26, 116, 8); ctx.stroke();
  ctx.fillStyle = "#173a5e";
  ctx.beginPath(); ctx.moveTo(76, -22); ctx.quadraticCurveTo(104, -16, 118, 0); ctx.lineTo(88, 2); ctx.quadraticCurveTo(78, -8, 76, -22); ctx.fill();
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.roundRect(-66 + i * 15, -14, 8, 11, 4); ctx.fill();
  }
  ctx.fillStyle = "#cfdeee"; ctx.strokeStyle = "#7d93ab"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-28, 16); ctx.lineTo(42, 10); ctx.lineTo(88, 52); ctx.lineTo(22, 42); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#e8eef5";
  ctx.beginPath(); ctx.ellipse(42, 38, 30, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#13283f"; ctx.beginPath(); ctx.ellipse(66, 38, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawLabFrame(now) {
  const cv = $("#labCanvas"); if (!cv) return;
  const ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  const v = labState.values || labValues();
  const t = now / 1000;
  const stall = v.angle > 15;
  ctx.clearRect(0, 0, W, H);
  // tunnel walls + grid
  ctx.strokeStyle = "rgba(70,110,150,.20)"; ctx.lineWidth = 1;
  for (let x = 40; x < W; x += 56) { ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, H - 54); ctx.stroke(); }
  for (let y = 36; y < H - 40; y += 46) { ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(W - 14, y); ctx.stroke(); }
  ctx.fillStyle = "rgba(70,110,150,.75)"; ctx.font = "700 17px sans-serif";
  ctx.fillText("바람 →", 22, 34);
  ctx.fillText(stall ? "흐름 박리 · 난류 후류" : "다운워시: 공기가 아래로 꺾여요", W - 292, 34);

  const cx = W * .47, cy = H * .52;
  const buffet = stall && !reducedMotion ? Math.sin(t * 34) * 3.2 : 0;
  // pressure fields
  const liftRatio = Math.min(1.4, labState.lift / Math.max(1, labState.weightN));
  let pg = ctx.createRadialGradient(cx, cy - 74, 10, cx, cy - 74, 240);
  pg.addColorStop(0, `rgba(37,99,235,${.34 + liftRatio * .22})`); pg.addColorStop(1, "rgba(37,99,235,0)");
  ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(cx, cy - 72, 250, 92, 0, 0, Math.PI * 2); ctx.fill();
  pg = ctx.createRadialGradient(cx, cy + 72, 10, cx, cy + 72, 230);
  pg.addColorStop(0, `rgba(239,68,68,${.26 + liftRatio * .18})`); pg.addColorStop(1, "rgba(239,68,68,0)");
  ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(cx, cy + 72, 240, 86, 0, 0, Math.PI * 2); ctx.fill();
  ctx.font = "800 16px sans-serif";
  ctx.fillStyle = "#1d4ed8"; ctx.fillText("낮은 압력", cx - 42, cy - 128);
  ctx.fillStyle = "#dc2626"; ctx.fillText("높은 압력", cx - 42, cy + 142);

  // streamlines
  const flowSpeed = .018 + v.speed / 320 * .11;
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const baseY = 54 + i * 40;
    const above = baseY < cy;
    ctx.strokeStyle = above ? "rgba(14,116,233,.42)" : "rgba(14,165,183,.38)";
    ctx.beginPath(); ctx.moveTo(8, baseY);
    const liftBend = Math.min(52, liftRatio * 38) * (above ? 1 : .45);
    ctx.bezierCurveTo(W * .30, baseY - liftBend, W * .58, baseY - liftBend * .35, W - 10, baseY + (stall ? Math.sin(i * 2.1) * 18 : liftBend * .9));
    ctx.stroke();
  }
  // particles advected along lanes; deflect down behind wing, turbulent in stall
  for (const p of labState.particles) {
    if (!reducedMotion) {
      p.x += flowSpeed * p.speed * .016 * 3.2;
      if (p.x > 1.04) { p.x = -.04; p.lane = Math.random(); }
    }
    const px = p.x * W;
    let py = 34 + p.lane * (H - 92);
    const nearWing = Math.exp(-Math.pow((px - cx) / 190, 2));
    py -= nearWing * (py < cy ? 34 : 10) * Math.min(1.2, liftRatio);
    if (px > cx) py += (px - cx) / W * 58 * Math.min(1.2, liftRatio); // downwash
    if (stall && px > cx - 30) py += Math.sin(t * 9 + p.lane * 40 + px * .045) * 17 * Math.min(1, (px - cx + 80) / 220);
    const speedStretch = 5 + v.speed / 22;
    ctx.strokeStyle = py < cy ? "rgba(29,78,216,.78)" : "rgba(8,145,178,.72)";
    ctx.lineWidth = p.size;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + speedStretch, py + (px > cx ? 2.4 : -1)); ctx.stroke();
  }

  // airfoil pitched by angle of attack
  ctx.save(); ctx.translate(cx, cy + buffet); ctx.rotate(-v.angle * Math.PI / 180);
  const ag = ctx.createLinearGradient(0, -58, 0, 30);
  ag.addColorStop(0, "#ffb03a"); ag.addColorStop(.55, "#ff8a3d"); ag.addColorStop(1, "#d95f1e");
  ctx.fillStyle = ag; ctx.strokeStyle = "#9a4a12"; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-188, 4);
  ctx.bezierCurveTo(-120, -54, 30, -62, 150, -22);
  ctx.quadraticCurveTo(196, -8, 198, 4);
  ctx.quadraticCurveTo(90, 26, -70, 22);
  ctx.quadraticCurveTo(-160, 18, -188, 4);
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-150, -18); ctx.quadraticCurveTo(-20, -48, 130, -20); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "#7a3c08"; ctx.font = "800 16px sans-serif";
  ctx.fillText(`날개 단면 · 받음각 ${v.angle}°`, cx - 82, cy + 66 + buffet);

  // detailed plane pitching/bobbing by state, top-right
  const pitch = labState.state === "climb" ? -.16 : labState.state === "stall" ? .20 : labState.state === "sink" ? .10 : -.03;
  const bob = reducedMotion ? 0 : Math.sin(t * (stall ? 9 : 2.1)) * (stall ? 5 : 4);
  drawCanvasPlane(ctx, W - 150, 92, .62, pitch, bob);
  ctx.fillStyle = "#33506e"; ctx.font = "800 15px sans-serif";
  ctx.fillText({ climb:"상승 중", level:"수평 비행", sink:"가라앉는 중", stall:"실속 · 흔들림" }[labState.state], W - 196, 162);

  // force arrows scaled
  const arrow = (x, y, dx, dy, color, label) => {
    const len = Math.hypot(dx, dy); if (len < 8) return;
    const ux = dx / len, uy = dy / len;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + dx + ux * 13, y + dy + uy * 13);
    ctx.lineTo(x + dx - uy * 8, y + dy + ux * 8);
    ctx.lineTo(x + dx + uy * 8, y + dy - ux * 8);
    ctx.closePath(); ctx.fill();
    ctx.font = "850 19px sans-serif"; ctx.fillText(label, x + dx + 12, y + dy + 6);
  };
  const maxF = Math.max(labState.lift, labState.weightN, 1);
  arrow(cx - 44, cy - 8, 0, -Math.max(24, labState.lift / maxF * 132), "#12805c", "양력");
  arrow(cx + 52, cy + 12, 0, Math.max(24, labState.weightN / maxF * 132), "#d64545", "무게");
  arrow(cx + 150, cy + 28, 34 + v.thrust * .95, 0, "#0b6bcb", "추력");
  arrow(cx - 150, cy + 28, -(30 + Math.min(105, labState.drag / maxF * 260)), 0, "#7a4fd0", "항력");
}

function drawVenturi(now) {
  const cv = $("#venturiCanvas"); if (!cv) return;
  const ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height, t = now / 1000;
  ctx.clearRect(0, 0, W, H);
  const midY = 138, tube = (x) => {
    const narrow = Math.exp(-Math.pow((x - W / 2) / 118, 2));
    return 86 - narrow * 52;
  };
  // tube body with pressure tint
  for (let x = 24; x < W - 24; x += 8) {
    const half = tube(x);
    const narrow = Math.exp(-Math.pow((x - W / 2) / 118, 2));
    ctx.fillStyle = `rgba(${Math.round(56 + narrow * 10)},${Math.round(150 - narrow * 40)},${Math.round(220 - narrow * 30)},${.20 + narrow * .25})`;
    ctx.fillRect(x, midY - half, 9, half * 2);
  }
  ctx.strokeStyle = "#33506e"; ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = 24; x <= W - 24; x += 8) { const y = midY - tube(x); x === 24 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke();
  ctx.beginPath();
  for (let x = 24; x <= W - 24; x += 8) { const y = midY + tube(x); x === 24 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke();
  // particles: faster in narrow section (continuity)
  for (const p of venturiParticles) {
    const halfHere = tube(p.x * W);
    const localSpeed = (86 / Math.max(30, halfHere));
    if (!reducedMotion) {
      p.x += .0016 * p.speed * localSpeed * (0.55 + labValues().speed / 260);
      if (p.x > 1.03) { p.x = -.03; p.lane = Math.random() * 2 - 1; }
    }
    const px = p.x * W;
    const py = midY + p.lane * Math.max(8, tube(px) - 13);
    const stretch = 7 * localSpeed;
    ctx.strokeStyle = localSpeed > 1.65 ? "#1d4ed8" : "#0891b2";
    ctx.lineWidth = 3.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + stretch, py); ctx.stroke();
  }
  ctx.fillStyle = "#33506e"; ctx.font = "800 16px sans-serif";
  ctx.fillText("넓은 곳: 느리고 압력 높음", 34, 34);
  ctx.fillStyle = "#1d4ed8"; ctx.fillText("좁은 곳: 빠르고 압력 낮음", W / 2 - 104, 34);
  // pressure gauges
  const gauge = (x, label, frac, color) => {
    ctx.save(); ctx.translate(x, 248);
    ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#7d93ab"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const a = Math.PI * .78 + frac * Math.PI * 1.44;
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 25, Math.sin(a) * 25); ctx.stroke();
    ctx.fillStyle = "#33506e"; ctx.font = "800 14px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(label, 0, 54); ctx.restore(); ctx.textAlign = "left";
  };
  const wobble = reducedMotion ? 0 : Math.sin(t * 3) * .025;
  gauge(150, "넓은 곳 압력", .78 + wobble, "#dc2626");
  gauge(W / 2, "좁은 곳 압력", .30 - wobble, "#1d4ed8");
  gauge(W - 150, "넓은 곳 압력", .74 + wobble, "#dc2626");
}

let labVisible = true;
if ("IntersectionObserver" in window) {
  new IntersectionObserver(entries => { labVisible = entries[0].isIntersecting; }, { threshold: .05 })
    .observe($("#labCanvas"));
}
function labLoop(now) {
  labState.raf = requestAnimationFrame(labLoop);
  if (document.hidden || !labVisible) return;
  if (currentStepId === "principle-lab") drawLabFrame(now);
  else if (currentStepId === "principle-bernoulli") drawVenturi(now);
  else return;
}
function startLabAnimation() {
  updateLabReadout();
  if (reducedMotion) { drawLabFrame(0); drawVenturi(0); return; }
  if (!labState.raf) labState.raf = requestAnimationFrame(labLoop);
}
Object.values(lab).forEach(el => el.addEventListener("input", updateLabReadout));

// ---------- Exhibits ----------
const TYPE_NEON = { "여객기":"#ff4fd8", "전투기":"#ff7847", "헬리콥터":"#3dff7a", "경량항공기":"#22d3ee",
  "수상비행기":"#38b6d3", "드론":"#b78bff", "우주":"#ffd23d", "역사":"#ffb03a" };
function exhibitArt(a) {
  if (a.photo) return `<img src="${photoSrc(a.photo)}" alt="${a.name} 실사풍 이미지" loading="lazy">`;
  return I.aircraftForExhibit(a);
}
function openExhibit(id) {
  const a = D.aircraft.find(x => x.id === id);
  if (!a) return;
  const detail = $("#exhibitDetail");
  detail.innerHTML = `<div class="detail-art">${exhibitArt(a)}</div>
    <h3>${a.name}</h3><p>${a[mode]}</p>
    <div class="spec-grid">
      <div class="spec"><small>길이</small><b>${a.length}m</b></div>
      <div class="spec"><small>날개폭</small><b>${a.wingspan}m</b></div>
      <div class="spec"><small>좌석</small><b>${a.seats || "없음"}</b></div>
      <div class="spec"><small>속도</small><b>약 ${a.speed.toLocaleString()}km/h</b></div>
      <div class="spec"><small>항속거리</small><b>약 ${a.range.toLocaleString()}km</b></div>
      <div class="spec"><small>첫 비행·등장</small><b>${a.year}년</b></div>
    </div>
    <p>${I.icon("bulb", 20)}${a.fact}</p>`;
  stamp("exhibits");
  gotoStep("exhibits-detail");
}
$$("[data-kiosk]").forEach(card => card.addEventListener("click", () => openExhibit(card.dataset.kiosk)));
let typeFilter = "전체";
function renderExhibits() {
  const types = ["전체", ...new Set(D.aircraft.map(a => a.type))];
  $("#typeFilters").innerHTML = types.map(t =>
    `<button type="button" class="chip ${t === typeFilter ? "active" : ""}" data-type="${t}">${t}</button>`).join("");
  $$("#typeFilters .chip").forEach(c => c.addEventListener("click", () => { typeFilter = c.dataset.type; renderExhibits(); }));
  const list = D.aircraft.filter(a => typeFilter === "전체" || a.type === typeFilter);
  $("#exhibitGrid").innerHTML = list.map(a =>
    `<button type="button" class="exhibit" data-id="${a.id}" style="--neon:${TYPE_NEON[a.type] || "#22d3ee"}"><span class="art">${exhibitArt(a)}</span><b>${a.name}</b><span>${a.type} · ${a.year}년 · 길이 ${a.length}m · 날개폭 ${a.wingspan}m</span></button>`).join("");
  $$("#exhibitGrid .exhibit").forEach(card => card.addEventListener("click", () => openExhibit(card.dataset.id)));
}

// ---------- Size comparison: same-scale silhouettes ----------
$("#sizeAircraft").innerHTML = D.aircraft.map(a => `<option value="${a.id}">${a.name}</option>`).join("");
$("#sizeAircraft").value = "a380";
const OBJECT_ART = { person:"person", bus:"bus", train:"train", whale:"whale", apt:"apt", field:"field" };
function updateSize() {
  const a = D.aircraft.find(x => x.id === $("#sizeAircraft").value) || D.aircraft[0];
  const dim = $("#sizeDim").value;
  const value = a[dim];
  const rows = [
    { name: a.name, size: value, art: I.aircraftForExhibit(a) },
    ...D.compareObjects.map(o => ({ name: o.name, size: o.size, art: I.objectSvg(OBJECT_ART[o.id] || "bus") }))
  ];
  const max = Math.max(...rows.map(r => r.size));
  $("#sizeCompare").innerHTML = rows.map(r => {
    const pct = Math.max(3.2, r.size / max * 100);
    return `<div class="size-row"><span class="who">${r.name}</span>
      <div><div class="size-stage"><div class="size-art" style="width:${pct}%">${r.art}</div></div>
      <div class="size-dim" style="width:${pct}%"><span>${r.size}m</span></div></div>
      <b class="val">${r.size}m</b></div>`;
  }).join("");
  const bus = D.compareObjects.find(o => o.id === "bus");
  const field = D.compareObjects.find(o => o.id === "field");
  const sp = $("#sizePhoto");
  if (sp && a.photo) { sp.src = photoSrc(a.photo); sp.alt = a.name + " 실사풍 이미지"; sp.parentElement.style.display = ""; }
  else if (sp) sp.parentElement.style.display = "none";
  $("#sizeText").textContent = mode === "child"
    ? `${a.name}의 ${dim === "length" ? "길이" : "날개폭"}는 버스 약 ${(value / bus.size).toFixed(1)}대를 이어 붙인 만큼 커요! 그림은 모두 같은 축척이에요.`
    : `${a.name} ${dim === "length" ? "길이" : "날개폭"} ${value}m = ${L.comparePhrase(value, bus.size, "버스", "대")}, 축구장 길이의 약 ${Math.round(value / field.size * 100)}%입니다. 모든 실루엣은 같은 축척입니다.`;
  stamp("exhibits");
}
$("#sizeAircraft").addEventListener("change", updateSize);
$("#sizeDim").addEventListener("change", updateSize);

// ---------- History: era silhouettes, same scale, animated width ----------
function updateHistory() {
  const year = +$("#yearSlider").value;
  $("#yearLabel").textContent = year + "년";
  const a = L.aircraftAtYear(D.history, year);
  const pct = Math.max(8, a.length / 82 * 100);
  const humanPct = Math.max(3.4, 1.7 / 82 * 100);
  $("#historyStage").innerHTML =
    `<div class="history-plane" style="width:${pct}%">${I.aircraftForExhibit(a)}</div>
     <div class="history-human" style="width:${humanPct}%">${I.objectSvg("person")}</div>
     <div class="history-info"><b>${a.name}</b><br>${a.year}년 · 길이 ${a.length}m · 날개폭 ${a.wingspan}m<br>
     좌석 ${a.seats} · 속도 약 ${a.speed.toLocaleString()}km/h<br>항속거리 약 ${a.range.toLocaleString()}km<br>
     <span class="hint">옆의 사람은 키 1.7m, 같은 축척이에요.</span></div>`;
  const hp = $("#historyPhoto");
  if (hp) { const eraPhoto = a.photo || (a.year < 1950 ? "images/wright.jpg" : a.year < 1970 ? "images/concorde.jpg" : a.year < 2000 ? "images/boeing747.jpg" : a.year < 2010 ? "images/a380.jpg" : "images/b787.jpg"); hp.src = photoSrc(eraPhoto); hp.alt = a.name + " 실사풍 이미지"; }
  $("#historyText").textContent = mode === "child"
    ? `${a.year}년의 ${a.name}는 버스 약 ${(a.length / 11).toFixed(1)}대 길이예요. ${a.child}`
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
  const card = (j, i) =>
    `<div class="exhibit"><span class="art">${i === 0 ? I.objectSvg("pilot") : i === 1 ? I.objectSvg("tower") : i === 4 ? I.objectSvg("cart") : I.aircraft(["airliner","airliner","fighter","airliner","airliner","drone"][i])}</span>
     <b>${I.icon(JOB_ICONS[i], 20)}${j.name}</b><span>${mode === "child" ? j.child : j.text}</span></div>`;
  $("#jobGrid1").innerHTML = D.jobs.slice(0, 3).map((j, i) => card(j, i)).join("");
  $("#jobGrid2").innerHTML = D.jobs.slice(3).map((j, i) => card(j, i + 3)).join("");
}
$("#systemNodes").innerHTML = D.systems.map(s =>
  `<button type="button" class="chip" data-sys="${s.id}">${I.icon(SYSTEM_ICONS[s.id], 19)}${s.name}</button>`).join("");
function showSystem(id) {
  const s = D.systems.find(x => x.id === id) || D.systems[0];
  $$("#systemNodes .chip").forEach(c => c.classList.toggle("active", c.dataset.sys === s.id));
  $("#systemDetail").innerHTML = `<h3>${I.icon(SYSTEM_ICONS[s.id], 24)}${s.name}</h3><p>${mode === "child" ? s.text.split(".")[0] + "." : s.text}</p>`;
  stamp("systems");
}
$$("#systemNodes .chip").forEach(c => c.addEventListener("click", () => showSystem(c.dataset.sys)));
function renderFuture() {
  const card = (f, i) =>
    `<div class="exhibit"><span class="art">${FUTURE_PHOTO[i] ? `<img src="${photoSrc(FUTURE_PHOTO[i])}" alt="${f.name} 실사풍 이미지" loading="lazy">` : I.aircraft(FUTURE_ART[i])}</span><b>${f.name}</b><span>${f.text}</span><br>
     <span>${I.icon("check", 18)}${f.good}<br>${I.icon("warn", 18)}${f.hard}</span></div>`;
  $("#futureGrid1").innerHTML = D.future.slice(0, 2).map((f, i) => card(f, i)).join("");
  $("#futureGrid2").innerHTML = D.future.slice(2).map((f, i) => card(f, i + 2)).join("");
}

// ---------- ATC experience ----------
const atcPlanes = [
  { id:"a", label:"하늘항공 101 — 연료 넉넉, 10분 전 도착", rank:3 },
  { id:"b", label:"응급 환자 탑승 — 긴급 착륙 요청", rank:1 },
  { id:"c", label:"바다항공 202 — 연료가 적어요", rank:2 },
  { id:"d", label:"산항공 303 — 방금 도착, 연료 넉넉", rank:4 }
];
let atcStep = 1;
function renderAtc() {
  atcStep = 1;
  $("#atcList").innerHTML = [...atcPlanes].sort(() => 0.5 - Math.random()).map(p =>
    `<button type="button" class="btn" data-atc="${p.id}" data-rank="${p.rank}">${I.icon(p.rank === 1 ? "warn" : "plane", 19)}${p.label}</button>`).join("");
  $("#atcResult").textContent = "";
  $$("#atcList button").forEach(b => b.addEventListener("click", () => {
    if (+b.dataset.rank === atcStep) {
      b.disabled = true;
      b.innerHTML = `${I.icon("check", 19)}${atcStep}번째 착륙 — ${atcPlanes.find(p => p.id === b.dataset.atc).label}`;
      atcStep++;
      if (atcStep > atcPlanes.length) {
        $("#atcResult").textContent = "모두 안전하게 착륙했어요! 관제사 임무 완료!";
        stamp("airport");
      } else $("#atcResult").textContent = "좋아요! 다음 비행기를 골라보세요.";
    } else {
      $("#atcResult").textContent = "규칙을 다시 봐요. 긴급한 비행기가 먼저예요.";
    }
  }));
}
$("#atcReset").addEventListener("click", renderAtc);

// ---------- Maintenance ----------
const faults = new Set(["engine", "wheel", "tail"]);
let foundFaults = new Set();
$$("#maintStage .hotspot").forEach(h => h.addEventListener("click", () => {
  if (faults.has(h.dataset.fault)) {
    foundFaults.add(h.dataset.fault); h.classList.add("found");
    $("#maintResult").textContent = foundFaults.size === 3
      ? "이상한 곳 3군데를 모두 찾았어요! 정비 완료, 출발 준비 끝!"
      : `찾았어요! (${foundFaults.size}/3)`;
    if (foundFaults.size === 3) stamp("airport");
  } else {
    $("#maintResult").textContent = "여기는 괜찮아요. 단서를 다시 읽어보세요.";
  }
}));

// ---------- Drag puzzle (shaped illustrated pieces) ----------
function puzzleBackdrop() {
  return `<svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="1200" height="420" fill="#a8dcff"/>
    <g class="cloud-drift" fill="#ffffff"><ellipse cx="180" cy="70" rx="90" ry="30"/><ellipse cx="240" cy="52" rx="64" ry="34"/></g>
    <g class="cloud-drift" fill="#ffffff" opacity=".9"><ellipse cx="940" cy="96" rx="104" ry="34"/><ellipse cx="1010" cy="76" rx="70" ry="38"/></g>
    <circle cx="1080" cy="62" r="40" fill="#ffd23f"/>
    <path d="M0 300 L1200 300 L1200 420 L0 420Z" fill="#5b6b84"/>
    <g fill="#ffffff">${Array.from({length:8},(_,i)=>`<rect x="${50+i*148}" y="356" width="82" height="11" rx="5"/>`).join("")}</g>
  </svg>`;
}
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
    piece.innerHTML = `<span class="piece-art">${I.piece(p.id)}</span><span>${p.label}</span>`;
    piece.style.width = p.w + "%"; piece.style.height = p.h + "%";
    piece.style.left = (3 + (i % 4) * 24.5) + "%";
    piece.style.top = (i < 4 ? 3 : 79) + "%";
    piece.dataset.id = p.id;
    piece.setAttribute("aria-label", p.label + " 조각");
    stageEl.appendChild(piece);

    const tryPlace = () => {
      const pr = piece.getBoundingClientRect(), tr = target.getBoundingClientRect(), sr = stageEl.getBoundingClientRect();
      const pc = { x: pr.left - sr.left + pr.width / 2, y: pr.top - sr.top + pr.height / 2 };
      const tc = { x: tr.left - sr.left + tr.width / 2, y: tr.top - sr.top + tr.height / 2 };
      if (L.isSnapped(pc, tc, Math.max(52, W() * 0.10))) {
        piece.style.left = p.tx + "%"; piece.style.top = p.ty + "%";
        piece.classList.add("placed"); piece.disabled = true;
        target.classList.add("filled"); target.textContent = "";
        placed++;
        if (progressEl) progressEl.textContent = `${placed}/${pieces.length} 완성`;
        if (resultEl) resultEl.textContent = placed === pieces.length ? "" : `좋아요! ${p.label}을(를) 제자리에 놓았어요.`;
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
      piece.style.zIndex = 9;
      const startX = e.clientX, startY = e.clientY;
      const origLeft = piece.offsetLeft, origTop = piece.offsetTop;
      const move = (ev) => {
        piece.style.left = ((origLeft + ev.clientX - startX) / W() * 100) + "%";
        piece.style.top = ((origTop + ev.clientY - startY) / H() * 100) + "%";
      };
      const up = () => {
        piece.removeEventListener("pointermove", move);
        piece.removeEventListener("pointerup", up);
        piece.style.zIndex = "";
        if (!tryPlace() && resultEl) resultEl.textContent = "조금 더 가까이 놓아보세요! 점선 자리를 찾아봐요.";
      };
      piece.addEventListener("pointermove", move);
      piece.addEventListener("pointerup", up);
    });
  });
  if (progressEl) progressEl.textContent = `0/${pieces.length} 완성`;
}
const planeEasy = [
  { id:"wing", label:"날개", tx:42, ty:42, w:25, h:23 },
  { id:"wheel", label:"바퀴", tx:47, ty:68, w:15, h:19 },
  { id:"tail", label:"꼬리날개", tx:9, ty:24, w:16, h:24 },
  { id:"prop", label:"프로펠러", tx:84, ty:34, w:13, h:27 }
];
const planeHardExtra = [
  { id:"window", label:"창문", tx:58, ty:31, w:14, h:17 },
  { id:"engine", label:"엔진", tx:63, ty:57, w:17, h:18 },
  { id:"door", label:"문", tx:29, ty:40, w:11, h:23 }
];
function setupPlanePuzzle() {
  const hard = $("#puzzleLevel").value === "hard";
  const stage = $("#puzzleStage");
  stage.innerHTML = `<div class="puzzle-backdrop">${puzzleBackdrop()}</div>
    <div class="puzzle-ghost">${I.aircraft("dc3")}</div>`;
  const holder = document.createElement("div");
  holder.style.cssText = "position:absolute;inset:0";
  stage.appendChild(holder);
  $("#puzzleResult").textContent = "";
  makePuzzle(holder, hard ? [...planeEasy, ...planeHardExtra] : planeEasy,
    $("#puzzleResult"), $("#puzzleProgress"), (el) => {
      $("#puzzleResult").textContent = "비행기 완성! 프로펠러가 돌며 활주로를 달려 날아올라요!";
      el.classList.add("fly-away");
      stamp("kids");
      setTimeout(() => el.classList.remove("fly-away"), 2400);
    });
}
$("#puzzleReset").addEventListener("click", setupPlanePuzzle);
$("#puzzleLevel").addEventListener("change", setupPlanePuzzle);

function setupAirportPuzzle() {
  const stage = $("#airportStage");
  stage.innerHTML = `<div class="puzzle-backdrop">${puzzleBackdrop()}</div>
    <div style="position:absolute;left:24%;bottom:24%;width:34%;line-height:0;opacity:.9">${I.objectSvg("terminal")}</div>`;
  const holder = document.createElement("div");
  holder.style.cssText = "position:absolute;inset:0";
  stage.appendChild(holder);
  $("#airportResult").textContent = "";
  makePuzzle(holder, [
    { id:"tower", label:"관제탑", tx:5, ty:28, w:16, h:34 },
    { id:"plane", label:"비행기", tx:40, ty:50, w:27, h:22 },
    { id:"cart", label:"수하물차", tx:73, ty:60, w:18, h:19 },
    { id:"sun", label:"태양", tx:85, ty:4, w:13, h:19 },
    { id:"cloud", label:"구름", tx:29, ty:6, w:18, h:16 }
  ], $("#airportResult"), null, () => {
    $("#airportResult").textContent = "공항 완성! 비행기가 출발 준비를 마쳤어요!";
    stamp("kids");
  });
}
$("#airportReset").addEventListener("click", setupAirportPuzzle);

// ---------- Coloring (detailed line art) ----------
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
  { id:"prop", label:"프로펠러 비행기", art:() => I.aircraft("dc3") },
  { id:"jet", label:"제트 여객기", art:() => I.aircraft("airliner") },
  { id:"heli", label:"헬리콥터", art:() => I.aircraft("helicopter") },
  { id:"bell", label:"공항 안내 종소리", art:() => I.objectSvg("tower") }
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
  `<button type="button" class="btn" data-sound="${s.id}">${I.icon("sound", 19)}${s.label}</button>`).join("");
$("#soundPlay").addEventListener("click", () => {
  soundAnswer = sounds[Math.floor(Math.random() * sounds.length)];
  playSynth(soundAnswer.id);
  $("#soundResult").textContent = "무슨 소리일까요? 골라보세요!";
});
$$("#soundChoices button").forEach(b => b.addEventListener("click", () => {
  if (!soundAnswer) { $("#soundResult").textContent = "먼저 소리 듣기를 눌러보세요."; return; }
  soundRounds++;
  $("#soundArt").innerHTML = soundAnswer.art();
  if (b.dataset.sound === soundAnswer.id) {
    soundScore++;
    $("#soundResult").textContent = `정답! ${soundAnswer.label} 소리였어요. (${soundScore}/${soundRounds})`;
    stamp("kids");
  } else {
    $("#soundResult").textContent = `아쉬워요. 정답은 ${soundAnswer.label}였어요. (${soundScore}/${soundRounds})`;
  }
  soundAnswer = null;
}));

// ---------- Hidden objects in a drawn airport scene ----------
const hiddenItems = [
  { id:"plane", label:"비행기", art:() => I.aircraft("airliner"), x:8, y:12, w:150 },
  { id:"tower", label:"관제탑", art:() => I.objectSvg("tower"), x:80, y:22, w:76 },
  { id:"wheel", label:"바퀴", art:() => I.piece("wheel"), x:43, y:72, w:72 },
  { id:"pilot", label:"조종사", art:() => I.objectSvg("pilot"), x:63, y:52, w:74 },
  { id:"bag", label:"여행 가방", art:() => I.objectSvg("bag"), x:24, y:60, w:76 }
];
let hiddenFound = new Set();
function setupHidden() {
  hiddenFound = new Set();
  $("#hiddenList").textContent = hiddenItems.map(i => i.label).join(", ");
  const decoys = [
    ["cloud", 34, 6, 110], ["sun", 88, 2, 70], ["tree", 4, 58, 84],
    ["house", 52, 30, 104], ["car", 70, 76, 120], ["bird", 58, 8, 84], ["cart", 12, 78, 110]
  ].map(([name, x, y, w]) =>
    `<span class="hidden-item decoy" style="left:${x}%;top:${y}%;width:${w}px" aria-hidden="true">${I.objectSvg(name)}</span>`).join("");
  $("#hiddenStage").innerHTML =
    `<div class="hidden-backdrop"><svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
       <rect width="1200" height="420" fill="#a8dcff"/>
       <path d="M0 268 L1200 268 L1200 420 L0 420Z" fill="#8fce7a"/>
       <path d="M0 330 L1200 318 L1200 420 L0 420Z" fill="#5b6b84"/>
       <g fill="#ffffff">${Array.from({length:8},(_,i)=>`<rect x="${50+i*148}" y="368" width="82" height="11" rx="5"/>`).join("")}</g>
       <g transform="translate(760 150) scale(.72)">${I.objectSvg("terminal").replace(/<svg[^>]*>|<\/svg>/g,"")}</g>
     </svg></div>` + decoys + hiddenItems.map(i =>
    `<button type="button" class="hidden-item" data-hidden="${i.id}" style="left:${i.x}%;top:${i.y}%;width:${i.w}px" aria-label="${i.label}">${i.art()}</button>`).join("");
  $("#hiddenResult").textContent = "";
  $$("#hiddenStage [data-hidden]").forEach(b => b.addEventListener("click", () => {
    hiddenFound.add(b.dataset.hidden); b.classList.add("found");
    $("#hiddenResult").textContent = hiddenFound.size === hiddenItems.length
      ? "다 찾았어요! 눈이 정말 밝네요!" : `찾았어요! (${hiddenFound.size}/${hiddenItems.length})`;
    if (hiddenFound.size === hiddenItems.length) stamp("kids");
  }));
}
$("#hiddenReset").addEventListener("click", setupHidden);

// ---------- Quiz: one question at a time ----------
let quizIndex = 0, quizAnswers = {}, quizDone = false;
function renderQuiz() {
  const qs = D.quizzes[mode];
  const saved = store.quiz[mode];
  if (quizIndex >= qs.length) quizIndex = 0;
  const q = qs[quizIndex];
  const answered = quizAnswers[quizIndex] !== undefined;
  $("#quizBox").innerHTML = `
    <p class="quiz-progress">문제 ${quizIndex + 1} / ${qs.length}</p>
    <div class="quiz-q"><b>${q.q}</b>
      <div class="opts stack">${q.options.map((o, oi) =>
        `<button type="button" class="btn big ${answered && oi === q.answer ? "correct" : ""} ${answered && quizAnswers[quizIndex] === oi && oi !== q.answer ? "wrong" : ""}" data-o="${oi}" ${answered ? "disabled" : ""}>${o}</button>`).join("")}</div>
      <p class="hint" id="quizWhy">${answered ? `${I.icon(quizAnswers[quizIndex] === q.answer ? "check" : "warn", 18)}${quizAnswers[quizIndex] === q.answer ? "정답! " : "아쉬워요. "}${q.why}` : ""}</p>
    </div>
    <div class="controls">
      ${quizIndex > 0 ? '<button type="button" class="btn" id="quizPrev">이전 문제</button>' : ""}
      ${answered && quizIndex < qs.length - 1 ? '<button type="button" class="btn primary big" id="quizNextQ">다음 문제 →</button>' : ""}
      ${quizDone ? '<button type="button" class="btn" id="quizRetry">퀴즈 다시 하기</button>' : ""}
    </div>`;
  $$("#quizBox .opts button").forEach(b => b.addEventListener("click", () => {
    quizAnswers[quizIndex] = +b.dataset.o;
    if (Object.keys(quizAnswers).length === qs.length && !quizDone) {
      quizDone = true;
      const s = L.quizScore(qs.map((_, i) => quizAnswers[i]), qs);
      store.quiz[mode] = s; save();
      $("#quizResult").textContent = `퀴즈 결과: ${s.correct}/${s.total}문제 정답 (${s.percent}%) — 아래 다음 버튼으로 마무리 화면으로 가요.`;
    }
    renderQuiz();
  }));
  const prev = $("#quizPrev"); if (prev) prev.addEventListener("click", () => { quizIndex--; renderQuiz(); });
  const next = $("#quizNextQ"); if (next) next.addEventListener("click", () => { quizIndex++; renderQuiz(); });
  const retry = $("#quizRetry"); if (retry) retry.addEventListener("click", () => {
    quizIndex = 0; quizAnswers = {}; quizDone = false; $("#quizResult").textContent = ""; renderQuiz();
  });
  if (!quizDone) $("#quizResult").textContent = saved ? `지난 퀴즈 기록: ${saved.correct}/${saved.total}문제 정답` : "";
}



// ---------- Engine hall: cutaway, bypass, types, thrust, quiz ----------
let engineStageId = "fan";
let engineQuizIndex = 0, engineQuizAnswers = {};
const engineParticles = Array.from({ length: 90 }, (_, i) => ({ x: (i * 37) % 760, y: 60 + (i * 53) % 220, core: i % 3 !== 0 }));

function renderEngineStage() {
  const wrap = $("#engineStageChips"); if (!wrap) return;
  wrap.innerHTML = D.engineStages.map(st =>
    `<button type="button" class="chip ${st.id === engineStageId ? "active" : ""}" data-stage="${st.id}">${st.name}</button>`).join("");
  $$("#engineStageChips .chip").forEach(c => c.addEventListener("click", () => {
    engineStageId = c.dataset.stage; renderEngineStage(); stamp("engine");
  }));
  const st = D.engineStages.find(x => x.id === engineStageId) || D.engineStages[0];
  $("#engineStageDetail").innerHTML = `<b>${st.name}</b> — ${st[mode]}`;
}
function renderEngineTypes() {
  const grid = $("#engineTypeGrid"); if (!grid) return;
  const art = ["light-aircraft","b787","concorde","a380","helicopter","kf21","boeing747"];
  grid.innerHTML = D.engineTypes.map((t, i) =>
    `<div class="exhibit"><span class="art"><img src="${photoSrc("images/" + art[i] + ".jpg")}" alt="${t.name} 대표 기체 실사풍 이미지" loading="lazy"></span>
     <b>${t.name}</b><span>쓰이는 곳: ${t.where}<br>속도 영역: ${t.speed}<br>좋은 점: ${t.good}<br>아쉬운 점: ${t.hard}</span></div>`).join("");
}
function updateBypass() {
  const slider = $("#bypassSlider"); if (!slider) return;
  const bpr = +slider.value;
  $("#bypassLabel").textContent = bpr.toFixed(1) + " : 1";
  const fanShare = Math.round(bpr / (bpr + 1) * 100);
  const eff = Math.min(98, Math.round(45 + bpr * 4.5));
  const noise = Math.max(8, Math.round(95 - bpr * 7));
  $("#bypassBars").innerHTML = [
    ["팬으로 밀어내는 공기", fanShare, "#22d3ee"],
    ["추진 효율 (근사)", eff, "#3dff7a"],
    ["소음 (근사, 낮을수록 조용)", noise, "#ff7847"],
  ].map(([label, v, color]) =>
    `<div class="force-row"><span>${label}</span><div class="force-track"><div class="force-fill" style="width:${v}%;background:${color}"></div></div><b>${v}%</b></div>`).join("");
  $("#bypassText").textContent = mode === "child"
    ? `공기 100개 중 ${fanShare}개는 큰 팬이 뒤로 밀고, 나머지만 엔진 속에서 불타요. 팬이 클수록 조용하고 기름을 아껴요!`
    : `바이패스비 ${bpr.toFixed(1)}:1 — 팬 공기 ${fanShare}%가 코어를 우회합니다. ${bpr >= 8 ? "현대 대형 여객기급으로 효율과 소음이 좋습니다." : bpr >= 3 ? "중형 터보팬 수준입니다." : "전투기·초기 제트에 가까운 낮은 바이패스입니다. 고속에는 유리하지만 효율과 소음은 불리합니다."}`;
}
function updateThrust() {
  const slider = $("#throttleSlider"); if (!slider) return;
  const t = +slider.value;
  $("#throttleLabel").textContent = t + "%";
  const thrustKn = Math.round(15 + 330 * Math.pow(t / 100, 1.35));
  const exhaust = Math.round(60 + 340 * (t / 100));
  $("#thrustText").textContent = mode === "child"
    ? `스로틀 ${t}%! 공기를 뒤로 세게 뿜을수록 비행기가 앞으로 세게 밀려요. 지금 힘은 코끼리 약 ${Math.max(1, Math.round(thrustKn / 50))}마리 무게를 들어 올리는 정도예요.`
    : `스로틀 ${t}% · 추력 약 ${thrustKn}kN (약 ${(thrustKn / 9.81).toFixed(1)}톤 무게에 해당하는 힘) · 배기 속도 약 ${exhaust}m/s (교육용 근사)`;
}
function renderEngineQuiz() {
  const box = $("#engineQuizBox"); if (!box) return;
  const qs = D.engineQuiz, q = qs[engineQuizIndex];
  const picked = engineQuizAnswers[engineQuizIndex];
  box.innerHTML = `<p class="quiz-progress">엔진 퀴즈 ${engineQuizIndex + 1} / ${qs.length}</p>
    <h3>${q.q}</h3>
    <div class="stack opts">${q.options.map((o, i) =>
      `<button type="button" class="btn ${picked === i ? (i === q.answer ? "correct" : "wrong") : ""}" data-o="${i}">${o}</button>`).join("")}</div>
    ${picked !== undefined ? `<p class="result">${picked === q.answer ? "정답이에요!" : "아쉬워요."} ${q.why}</p>` : ""}
    <div class="controls">
      ${engineQuizIndex > 0 ? '<button type="button" class="btn" id="engineQuizPrev">이전 문제</button>' : ""}
      ${picked !== undefined && engineQuizIndex < qs.length - 1 ? '<button type="button" class="btn primary big" id="engineQuizNext">다음 문제 →</button>' : ""}
    </div>`;
  $$("#engineQuizBox .opts button").forEach(b => b.addEventListener("click", () => {
    engineQuizAnswers[engineQuizIndex] = +b.dataset.o; stamp("engine"); renderEngineQuiz();
    if (Object.keys(engineQuizAnswers).length === qs.length) {
      const correct = qs.filter((qq, i) => engineQuizAnswers[i] === qq.answer).length;
      $("#engineQuizResult").textContent = `엔진 퀴즈 결과: ${correct}/${qs.length}문제 정답 — 아래 다음 버튼으로 전시관을 마무리해요.`;
    }
  }));
  const prev = $("#engineQuizPrev"); if (prev) prev.addEventListener("click", () => { engineQuizIndex--; renderEngineQuiz(); });
  const next = $("#engineQuizNext"); if (next) next.addEventListener("click", () => { engineQuizIndex++; renderEngineQuiz(); });
}

function drawEngineCutaway(now) {
  const cv = $("#engineCanvas"); if (!cv) return;
  const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, cy = H / 2;
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0, "#0a1c38"); bg.addColorStop(1, "#12294d");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(90,160,255,.18)"; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 38) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 38) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // nacelle
  ctx.strokeStyle = "#9fd0ff"; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(70, cy - 105); ctx.quadraticCurveTo(40, cy, 70, cy + 105);
  ctx.lineTo(560, cy + 78); ctx.quadraticCurveTo(640, cy + 60, 690, cy + 34);
  ctx.lineTo(690, cy - 34); ctx.quadraticCurveTo(640, cy - 60, 560, cy - 78);
  ctx.closePath(); ctx.stroke();
  // core body
  ctx.fillStyle = "rgba(30,60,110,.85)";
  ctx.beginPath();
  ctx.moveTo(215, cy - 46); ctx.lineTo(600, cy - 30); ctx.lineTo(660, cy); ctx.lineTo(600, cy + 30); ctx.lineTo(215, cy + 46);
  ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#5aa0ff"; ctx.lineWidth = 2; ctx.stroke();
  // shaft
  ctx.strokeStyle = "#ffd23d"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(150, cy); ctx.lineTo(590, cy); ctx.stroke();
  const spin = reducedMotion ? 0.6 : now / 90;
  const blades = (x, r, n, color, speed) => {
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const a = spin * speed + i * Math.PI * 2 / n;
      ctx.beginPath(); ctx.moveTo(x, cy);
      ctx.lineTo(x + Math.cos(a) * r * 0.32, cy + Math.sin(a) * r); ctx.stroke();
    }
    ctx.fillStyle = "#e8f4ff"; ctx.beginPath(); ctx.arc(x, cy, 9, 0, 7); ctx.fill();
  };
  blades(150, 96, 9, "#bfe3ff", 1);            // fan
  blades(300, 44, 8, "#8fd0ff", 1.6);          // compressor
  blades(345, 40, 8, "#8fd0ff", 1.6);
  blades(520, 42, 8, "#ffb03a", 1.6);          // turbine
  blades(560, 38, 8, "#ff7847", 1.6);
  // combustor flame
  const flick = reducedMotion ? 0 : Math.sin(now / 60) * 8;
  const flame = ctx.createRadialGradient(430, cy, 4, 430, cy, 70 + flick);
  flame.addColorStop(0, "rgba(255,240,180,.95)"); flame.addColorStop(0.45, "rgba(255,140,40,.75)"); flame.addColorStop(1, "rgba(255,60,20,0)");
  ctx.fillStyle = flame;
  ctx.beginPath(); ctx.ellipse(445, cy, 78 + flick, 34, 0, 0, 7); ctx.fill();
  // particles: bypass (top/bottom) + core (heating color)
  engineParticles.forEach(pt => {
    if (!reducedMotion) {
      pt.x += pt.core ? 3.4 + Math.max(0, pt.x - 380) / 90 : 4.6;
      if (pt.x > W + 10) { pt.x = -10; pt.y = 60 + Math.random() * 220; }
    }
    const inCore = Math.abs(pt.y - cy) < 42 && pt.x > 200;
    const heat = inCore ? Math.min(1, Math.max(0, (pt.x - 360) / 220)) : 0;
    ctx.fillStyle = heat > 0.05 ? `rgba(255,${Math.round(190 - heat * 110)},60,.95)` : "rgba(140,220,255,.9)";
    ctx.beginPath(); ctx.arc(pt.x, pt.y, inCore ? 3 : 2.4, 0, 7); ctx.fill();
  });
  // labels
  ctx.fillStyle = "#e8f4ff"; ctx.font = "bold 17px system-ui"; ctx.textAlign = "center";
  [["흡입구", 82], ["팬", 150], ["압축기", 322], ["연소실", 445], ["터빈", 540], ["배기 노즐", 665]]
    .forEach(([label, x]) => ctx.fillText(label, x, 34));
  ctx.fillStyle = "#ffd23d"; ctx.font = "bold 14px system-ui";
  ctx.fillText("축: 터빈이 팬·압축기를 돌려요", 380, H - 16);
}
function drawBypass(now) {
  const cv = $("#bypassCanvas"); if (!cv) return;
  const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, cy = H / 2;
  const bpr = +($("#bypassSlider") ? $("#bypassSlider").value : 9);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#0a1c38"; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(90,160,255,.18)";
  for (let x = 0; x < W; x += 38) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  const fanR = 52 + bpr * 5.2;
  ctx.strokeStyle = "#9fd0ff"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(210, cy, 34, fanR + 16, 0, 0, 7); ctx.stroke();
  const spin = reducedMotion ? 0.6 : now / 80;
  ctx.strokeStyle = "#bfe3ff"; ctx.lineWidth = 6; ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const a = spin + i * Math.PI * 2 / 9;
    ctx.beginPath(); ctx.moveTo(210, cy); ctx.lineTo(210 + Math.cos(a) * 16, cy + Math.sin(a) * fanR); ctx.stroke();
  }
  ctx.fillStyle = "#e8f4ff"; ctx.beginPath(); ctx.arc(210, cy, 10, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(30,60,110,.9)";
  ctx.beginPath(); ctx.moveTo(300, cy - 34); ctx.lineTo(620, cy - 20); ctx.lineTo(680, cy); ctx.lineTo(620, cy + 20); ctx.lineTo(300, cy + 34); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#5aa0ff"; ctx.lineWidth = 2; ctx.stroke();
  const flame = ctx.createRadialGradient(480, cy, 3, 480, cy, 52);
  flame.addColorStop(0, "rgba(255,240,180,.95)"); flame.addColorStop(1, "rgba(255,80,20,0)");
  ctx.fillStyle = flame; ctx.beginPath(); ctx.ellipse(490, cy, 58, 24, 0, 0, 7); ctx.fill();
  const coreShare = 1 / (bpr + 1);
  for (let i = 0; i < 110; i++) {
    const seed = i * 61.7;
    const speed = 2.6 + (i % 5) * 0.35;
    const x = reducedMotion ? (seed % W) : (seed + now / 16 * speed) % (W + 30) - 15;
    const lane = ((i * 37) % 100) / 100;
    const isCore = lane < coreShare;
    let y;
    if (x < 210) y = cy + (lane - 0.5) * fanR * 1.9;
    else if (isCore) y = cy + (lane / Math.max(coreShare, 0.01) - 0.5) * 52;
    else y = cy + Math.sign(lane - 0.5 || 1) * (fanR * 0.72 + (lane - coreShare) * 60);
    ctx.fillStyle = isCore && x > 430 ? "rgba(255,150,60,.95)" : "rgba(140,220,255,.9)";
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill();
  }
  ctx.fillStyle = "#e8f4ff"; ctx.font = "bold 16px system-ui"; ctx.textAlign = "center";
  ctx.fillText("큰 팬", 210, 30);
  ctx.fillText("바이패스 공기 (추력의 대부분)", 500, 30);
  ctx.fillStyle = "#ffb03a"; ctx.fillText("코어: 압축·연소·터빈", 500, H - 14);
}
function drawThrust(now) {
  const cv = $("#thrustCanvas"); if (!cv) return;
  const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, cy = H / 2;
  const t = +($("#throttleSlider") ? $("#throttleSlider").value : 35) / 100;
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#0a1c38"); bg.addColorStop(1, "#173763");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(90,160,255,.16)";
  for (let x = 0; x < W; x += 38) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  const bob = reducedMotion ? 0 : Math.sin(now / 420) * 5;
  const px = 430 + t * 60, py = cy + bob;
  // exhaust particles
  for (let i = 0; i < 80; i++) {
    const life = reducedMotion ? (i % 20) / 20 : ((now / (900 - t * 620) + i / 80) % 1);
    const x = px - 150 - life * (140 + t * 300);
    const spread = (Math.sin(i * 39.7) * (8 + life * 46));
    ctx.fillStyle = `rgba(255,${Math.round(210 - life * 130)},70,${0.95 - life * 0.8})`;
    ctx.beginPath(); ctx.arc(x, py + 34 + spread * 0.5, 2 + life * 7 * (0.4 + t), 0, 7); ctx.fill();
  }
  // simple detailed airliner silhouette
  ctx.fillStyle = "#e8f4ff"; ctx.strokeStyle = "#7db8e8"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px - 190, py + 6); ctx.quadraticCurveTo(px - 150, py - 26, px - 60, py - 30);
  ctx.lineTo(px + 130, py - 26); ctx.quadraticCurveTo(px + 205, py - 18, px + 215, py + 2);
  ctx.quadraticCurveTo(px + 205, py + 22, px + 120, py + 26);
  ctx.lineTo(px - 120, py + 26); ctx.quadraticCurveTo(px - 180, py + 22, px - 190, py + 6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#cfe6ff";
  ctx.beginPath(); ctx.moveTo(px - 30, py + 18); ctx.lineTo(px - 105, py + 78); ctx.lineTo(px - 58, py + 80); ctx.lineTo(px + 28, py + 24); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px - 175, py - 8); ctx.lineTo(px - 215, py - 62); ctx.lineTo(px - 178, py - 64); ctx.lineTo(px - 140, py - 22); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#274b73";
  for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc(px - 90 + i * 19, py - 8, 4.4, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#3d6ea5";
  ctx.beginPath(); ctx.ellipse(px - 118, py + 38, 34, 17, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#0a1c38"; ctx.beginPath(); ctx.ellipse(px - 146, py + 38, 9, 13, 0, 0, 7); ctx.fill();
  // thrust arrow
  const arrowLen = 40 + t * 190;
  ctx.strokeStyle = "#3dff7a"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(px + 235, py); ctx.lineTo(px + 235 + arrowLen * 0.55, py); ctx.stroke();
  ctx.fillStyle = "#3dff7a";
  ctx.beginPath(); ctx.moveTo(px + 245 + arrowLen * 0.55, py); ctx.lineTo(px + 222 + arrowLen * 0.55, py - 13); ctx.lineTo(px + 222 + arrowLen * 0.55, py + 13); ctx.closePath(); ctx.fill();
  ctx.font = "bold 17px system-ui"; ctx.textAlign = "center";
  ctx.fillText("추력", px + 235 + arrowLen * 0.28, py - 24);
  ctx.fillStyle = "#ffb03a"; ctx.fillText("배기 → 뒤로", px - 240, py + 96);
}
let engineRaf = null;
function engineLoop(now) {
  engineRaf = requestAnimationFrame(engineLoop);
  if (document.hidden) return;
  if (currentStepId === "engine-cutaway") drawEngineCutaway(now);
  else if (currentStepId === "engine-bypass") drawBypass(now);
  else if (currentStepId === "engine-thrust") drawThrust(now);
}
function startEngineAnimation() {
  renderEngineStage(); renderEngineTypes(); updateBypass(); updateThrust(); renderEngineQuiz();
  if (reducedMotion) { drawEngineCutaway(0); drawBypass(0); drawThrust(0); return; }
  if (!engineRaf) engineRaf = requestAnimationFrame(engineLoop);
}
const bypassSliderEl = $("#bypassSlider");
if (bypassSliderEl) bypassSliderEl.addEventListener("input", () => { updateBypass(); stamp("engine"); });
const throttleSliderEl = $("#throttleSlider");
if (throttleSliderEl) throttleSliderEl.addEventListener("input", () => { updateThrust(); stamp("engine"); });


// ---------- Step router: one screen at a time, Next / Prev ----------
const STEPS = $$(".step");
const stepIndexById = new Map(STEPS.map((s, i) => [s.dataset.step, i]));
const HALL_FIRST_STEP = {};
STEPS.forEach(s => { if (s.dataset.hall && !(s.dataset.hall in HALL_FIRST_STEP)) HALL_FIRST_STEP[s.dataset.hall] = s.dataset.step; });
let currentStepIndex = 0;
let currentStepId = STEPS[0].dataset.step;

function renderHallMenu() {
  const menu = $("#hallMenu"); if (!menu) return;
  menu.innerHTML = D.halls.map((h, i) => {
    const count = STEPS.filter(s => s.dataset.hall === h.id).length;
    const done = !!store.stamps[h.id];
    return `<button type="button" class="hall-card ${done ? "done" : ""}" data-hall-go="${h.id}">
      <span class="hall-card-icon">${I.icon(HALL_ICONS[h.id], 30)}</span>
      <span class="hall-card-text"><b>${i + 1}. ${h.name}</b><small>${h[mode]}</small></span>
      <span class="hall-card-meta">${done ? "스탬프 완료" : count + "화면"}</span>
    </button>`;
  }).join("") + `<button type="button" class="hall-card" data-hall-go="quiz">
      <span class="hall-card-icon">${I.icon("question", 30)}</span>
      <span class="hall-card-text"><b>마무리 퀴즈</b><small>오늘 본 내용을 문제로 확인해요.</small></span>
      <span class="hall-card-meta">퀴즈</span>
    </button>`;
  $$("#hallMenu [data-hall-go]").forEach(b => b.addEventListener("click", () => {
    const id = b.dataset.hallGo;
    gotoStep(id === "quiz" ? "quiz" : HALL_FIRST_STEP[id]);
  }));
}

function nextLabel(step) {
  if (step.dataset.step === "start") return "전시관 고르기 →";
  if (step.dataset.step === "menu") return "첫 전시관으로 →";
  if (step.dataset.end) return step.dataset.end === "kids" ? "마무리 퀴즈로 →" : "다음 전시관으로 →";
  if (step.dataset.step === "quiz") return "마무리 화면으로 →";
  if (step.dataset.step === "final") return "처음으로 ↺";
  return "다음 →";
}

function gotoStep(idOrIndex) {
  const idx = typeof idOrIndex === "number" ? idOrIndex : stepIndexById.get(idOrIndex);
  if (idx === undefined || idx < 0 || idx >= STEPS.length) return;
  currentStepIndex = idx;
  const step = STEPS[idx];
  currentStepId = step.dataset.step;
  currentHall = step.dataset.hall || null;
  STEPS.forEach((s, i) => {
    s.classList.toggle("active", i === idx);
    s.hidden = i !== idx;
  });
  const body = step.querySelector(".step-body");
  if (body) body.scrollTop = 0;
  $("#progressText").textContent = `${idx + 1} / ${STEPS.length}`;
  $("#progressTitle").textContent = step.dataset.title || "";
  $("#progressFill").style.width = ((idx + 1) / STEPS.length * 100) + "%";
  const prevBtn = $("#navPrev"), nextBtn = $("#navNext");
  prevBtn.disabled = idx === 0;
  nextBtn.textContent = nextLabel(step);
  store.step = currentStepId; save();
  try { history.replaceState(null, "", "#" + currentStepId); } catch (e) { /* file:// */ }
  if (step.dataset.end) {
    stamp(step.dataset.end);
    const hall = D.halls.find(h => h.id === step.dataset.end);
    const el = step.querySelector("[data-end-stamp]");
    if (el && hall) el.innerHTML =
      `<div class="stamp done big-stamp"><span><span class="e">${I.icon(HALL_ICONS[hall.id], 40)}</span>${hall.name}<br>스탬프 획득!</span></div>`;
  }
  if (currentStepId === "menu" || currentStepId === "final") { renderHallMenu(); renderStamps(); }
  if (currentStepId === "principle-lab" || currentStepId === "principle-bernoulli") {
    startLabAnimation();
    requestAnimationFrame(() => { drawLabFrame(performance.now()); drawVenturi(performance.now()); });
  }
  if (currentStepId.startsWith("engine-")) startEngineAnimation();
  if (currentStepId === "exhibits-detail" && !$("#exhibitDetail").innerHTML) {
    // Landed here via Next without picking a card: show the first kiosk aircraft.
    const a = D.aircraft.find(x => x.id === "b747");
    if (a) { const keep = currentStepId; openExhibit(a.id); currentStepId = keep; }
  }
}
function nextStep() {
  if (currentStepId === "final") { gotoStep("start"); return; }
  gotoStep(Math.min(STEPS.length - 1, currentStepIndex + 1));
}
function prevStep() { gotoStep(Math.max(0, currentStepIndex - 1)); }

$("#navNext").addEventListener("click", nextStep);
$("#navPrev").addEventListener("click", prevStep);
$("#navMenu").addEventListener("click", () => gotoStep("menu"));
$$("[data-goto]").forEach(b => b.addEventListener("click", () => gotoStep(b.dataset.goto)));
$$("[data-next]").forEach(b => b.addEventListener("click", nextStep));

document.addEventListener("keydown", (e) => {
  const t = e.target;
  if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA")) return;
  if (e.key === "ArrowRight") { e.preventDefault(); nextStep(); }
  else if (e.key === "ArrowLeft") { e.preventDefault(); prevStep(); }
});

// Swipe left/right to move between screens; never hijack interactive controls.
let swipeStart = null, suppressClick = false;
const stage = $("#stage");
stage.addEventListener("touchstart", (e) => {
  if (e.touches.length !== 1) { swipeStart = null; return; }
  if (e.target.closest("input,select,textarea,canvas,.puzzle-stage,.hidden-stage,.maint-stage,.scroll-region,[data-no-swipe]")) {
    swipeStart = null; return;
  }
  swipeStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}, { passive: true });
stage.addEventListener("touchend", (e) => {
  if (!swipeStart) return;
  const dx = e.changedTouches[0].clientX - swipeStart.x;
  const dy = e.changedTouches[0].clientY - swipeStart.y;
  swipeStart = null;
  if (Math.abs(dx) > 64 && Math.abs(dy) < 48) {
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 350);
    if (dx < 0) nextStep(); else prevStep();
  }
}, { passive: true });
stage.addEventListener("click", (e) => {
  if (suppressClick) { e.preventDefault(); e.stopPropagation(); }
}, true);

// ---------- Init ----------
renderStamps();
applyMode();
showSystem("atc");
renderAtc();
setupPlanePuzzle();
setupAirportPuzzle();
setupHidden();
renderHallMenu();
const hashStep = (location.hash || "").replace("#", "");
gotoStep(stepIndexById.has(hashStep) ? hashStep : (stepIndexById.has(store.step) ? store.step : "start"));
