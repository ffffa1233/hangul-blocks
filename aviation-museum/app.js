"use strict";
// Fit the app shell to the *visual* viewport (iPad Edge/Safari toolbars make
// 100dvh unreliable); CSS uses var(--app-h) with vh/dvh fallbacks.
(function fitAppHeight() {
  const set = () => {
    const h = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
    if (h) document.documentElement.style.setProperty("--app-h", h + "px");
  };
  set();
  window.addEventListener("resize", set);
  window.addEventListener("orientationchange", () => setTimeout(set, 60));
  if (window.visualViewport) window.visualViewport.addEventListener("resize", set);
})();
const D = window.MuseumData, L = window.MuseumLogic, I = window.MuseumIllustrations;
const DOC = window.DocentScripts || null;
const $ = (s, root) => (root || document).querySelector(s);
const $$ = (s, root) => [...(root || document).querySelectorAll(s)];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// 저장값이 깨져 있으면(잘못된 JSON·타입) 앱 전체가 죽지 않게 기본값으로 되돌린다.
const store = (() => {
  let parsed = null;
  try { parsed = JSON.parse(localStorage.getItem("aviation-museum:v1") || "{}"); } catch { parsed = null; }
  const s = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  if (!["child", "youth", "adult"].includes(s.mode)) s.mode = "child";
  for (const key of ["stamps", "quiz", "narration"]) {
    if (!s[key] || typeof s[key] !== "object" || Array.isArray(s[key])) s[key] = {};
  }
  // 퀴즈 기록은 숫자 쌍일 때만 인정 (아니면 "undefined/undefined문제" 표시)
  for (const key of Object.keys(s.quiz)) {
    const q = s.quiz[key];
    if (!q || typeof q !== "object" ||
        !Number.isFinite(q.correct) || !Number.isFinite(q.total)) delete s.quiz[key];
  }
  return s;
})();
const save = () => {
  try { localStorage.setItem("aviation-museum:v1", JSON.stringify(store)); } catch { /* 저장 실패해도 화면 이동은 계속 */ }
};
let mode = store.mode;

// ---------- Narration voice (Web Speech API, ko-KR) ----------
store.narration = store.narration || {};
let narrationEnabled = !!store.narration.enabled;
let narrationUnlocked = false; // becomes true after a user gesture in this session
let narrationState = "idle"; // idle | speaking | paused
let narrationUtterances = [];
let narrationSession = 0;
let uiAudioCtx = null;
let lastChimeAt = 0;
const speechSupported = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

function narrationVoice() {
  if (!speechSupported) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  return voices.find(v => /^ko(-|_)/i.test(v.lang || ""))
    || voices.find(v => /korean|한국/i.test(v.name || ""))
    || voices.find(v => (v.lang || "").toLowerCase().startsWith("ko"))
    || null;
}
function updateNarrationControls(statusText) {
  const play = $("#narrationPlay"), toggle = $("#narrationToggle"), status = $("#narrationStatus");
  if (!play || !toggle) return;
  toggle.setAttribute("aria-pressed", String(narrationEnabled));
  toggle.textContent = narrationEnabled ? "자동 해설 켜짐" : "자동 해설 꺼짐";
  play.classList.toggle("speaking", narrationState === "speaking");
  const label = $("#narrationPlayLabel");
  if (label) label.textContent = narrationState === "speaking" ? "일시정지"
    : narrationState === "paused" ? "계속 듣기" : "설명 듣기";
  play.setAttribute("aria-label", narrationState === "speaking" ? "설명 일시정지"
    : narrationState === "paused" ? "설명 계속 듣기" : "이 화면 설명 듣기");
  if (!speechSupported) {
    play.disabled = true; toggle.disabled = true;
    if (label) label.textContent = "음성 미지원";
    if (status) status.textContent = "이 브라우저는 음성 읽기를 지원하지 않아요.";
    return;
  }
  if (status && statusText !== undefined) status.textContent = statusText;
}
function setNarrationEnabled(enabled, speakNow) {
  narrationEnabled = !!enabled;
  store.narration.enabled = narrationEnabled; save();
  if (!narrationEnabled) stopNarration("자동 해설을 껐어요.");
  else {
    narrationUnlocked = true;
    updateNarrationControls("자동 해설이 켜졌어요. 다음 화면부터 도슨트가 해설해 드려요.");
    if (speakNow) speakCurrentStep();
  }
  updateNarrationControls();
}
function stopNarration(statusText) {
  narrationSession++;
  narrationUtterances = [];
  narrationState = "idle";
  if (speechSupported) window.speechSynthesis.cancel();
  updateNarrationControls(statusText || "");
}
function speakText(text, statusText) {
  if (!speechSupported) { updateNarrationControls(); return false; }
  const chunks = L.narrationChunks(text, mode === "child" ? 145 : 175);
  if (!chunks.length) return false;
  stopNarration();
  const session = narrationSession;
  narrationState = "speaking";
  updateNarrationControls(statusText || "설명을 읽고 있어요.");
  const voice = narrationVoice();
  narrationUtterances = chunks.map((chunk, i) => {
    const u = new SpeechSynthesisUtterance(chunk);
    u.lang = "ko-KR";
    if (voice) u.voice = voice;
    u.rate = mode === "child" ? 0.95 : 1.0;
    u.pitch = mode === "child" ? 1.12 : 1.0;
    u.onend = () => {
      if (session !== narrationSession) return;
      if (i === chunks.length - 1) {
        narrationState = "idle"; narrationUtterances = [];
        updateNarrationControls("설명을 다 들었어요.");
      }
    };
    u.onerror = (e) => {
      if (session !== narrationSession) return;
      if (e.error === "canceled" || e.error === "interrupted") return;
      narrationState = "idle"; narrationUtterances = [];
      updateNarrationControls("음성을 재생하지 못했어요. 설명 듣기를 다시 눌러보세요.");
    };
    return u;
  });
  // Some mobile browsers drop a queue spoken in the same tick as cancel().
  setTimeout(() => {
    if (session !== narrationSession || narrationState !== "speaking") return;
    narrationUtterances.forEach(u => window.speechSynthesis.speak(u));
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
  }, 60);
  return true;
}
function narrationTextForStep(step) {
  if (!step) return "";
  // Written docent script for this step + mode (spoken style, not screen text).
  const script = DOC && DOC.scriptFor(step.dataset.step, mode);
  if (script) return script;
  const parts = [step.dataset.title || ""];
  if (step.dataset.step === "menu") {
    parts.push("어느 전시관부터 볼까요?");
    parts.push(D.halls.map(h => h.name).join(", ") + ", 그리고 마무리 퀴즈가 있어요.");
    parts.push("전시관을 누르거나 아래 다음 버튼을 눌러주세요.");
    return L.buildNarrationText(parts, mode === "child" ? 650 : 900);
  }
  const clone = step.cloneNode(true);
  clone.querySelectorAll([
    "button", "input", "select", "textarea", "canvas", "svg", "img", "footer",
    ".mode-bar", ".hall-menu", ".stamp-board", ".controls", ".end-actions", ".chips",
    ".legend", ".slider-grid", ".force-bars", ".palette", ".kiosk-grid", ".type-filters",
    ".puzzle-stage", ".hidden-stage", ".maint-stage", ".atc-sky", ".system-diagram",
    ".quiz-q .opts", ".step-hall", ".eyebrow", ".kiosk-eyebrow", "[aria-hidden='true']"
  ].join(",")).forEach(el => el.remove());
  const blocks = clone.querySelectorAll(
    "h1, h2, h3, p, li, figcaption, .history-info, .quiz-q > b, #engineStageDetail, #systemDetail, .exhibit"
  );
  blocks.forEach(el => {
    if (el.closest(".exhibit") && !el.classList.contains("exhibit")) return;
    let text = el.innerText || el.textContent || "";
    if (el.classList && el.classList.contains("exhibit")) {
      text = text.replace(/\s+/g, " ").trim();
    }
    parts.push(text);
  });
  const specs = step.querySelectorAll("#exhibitDetail .spec");
  if (specs.length) {
    parts.push("제원입니다. " + [...specs].map(sp => (sp.innerText || sp.textContent).replace(/\s+/g, " ").trim()).join(", ") + ".");
  }
  return L.buildNarrationText(parts, mode === "child" ? 780 : 1100);
}
function speakCurrentStep() {
  const step = document.querySelector(".step.active") || document.querySelector(`[data-step="${currentStepId}"]`);
  const text = narrationTextForStep(step);
  return speakText(text, "도슨트가 설명하고 있어요.");
}
function playUiSound(kind) {
  if (!narrationEnabled) return;
  if (kind === "chime") {
    const nowMs = Date.now();
    if (nowMs - lastChimeAt < 800) return;
    lastChimeAt = nowMs;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    uiAudioCtx = uiAudioCtx || new Ctx();
    if (uiAudioCtx.state === "suspended") uiAudioCtx.resume();
    const now = uiAudioCtx.currentTime;
    const notes = kind === "chime" ? [659.25, 783.99, 1046.5] : [440];
    notes.forEach((freq, i) => {
      const o = uiAudioCtx.createOscillator(), g = uiAudioCtx.createGain();
      o.type = "sine"; o.frequency.value = freq;
      const t = now + i * (kind === "chime" ? 0.11 : 0);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(kind === "chime" ? 0.10 : 0.045, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "chime" ? 0.34 : 0.09));
      o.connect(g); g.connect(uiAudioCtx.destination);
      o.start(t); o.stop(t + (kind === "chime" ? 0.38 : 0.11));
    });
  } catch (e) { /* sound is optional */ }
}
function initNarrationControls() {
  const play = $("#narrationPlay"), toggle = $("#narrationToggle");
  if (!play || !toggle) return;
  if (speechSupported && window.speechSynthesis.addEventListener) {
    window.speechSynthesis.addEventListener("voiceschanged", () => updateNarrationControls());
  }
  play.addEventListener("click", () => {
    narrationUnlocked = true;
    if (!speechSupported) return;
    if (narrationState === "speaking") {
      window.speechSynthesis.pause();
      narrationState = "paused";
      updateNarrationControls("설명을 잠시 멈췄어요.");
      return;
    }
    if (narrationState === "paused") {
      window.speechSynthesis.resume();
      narrationState = "speaking";
      updateNarrationControls("해설을 계속 듣고 있어요.");
      return;
    }
    if (!narrationEnabled) setNarrationEnabled(true, false);
    playUiSound("click");
    speakCurrentStep();
  });
  toggle.addEventListener("click", () => {
    narrationUnlocked = true;
    setNarrationEnabled(!narrationEnabled, !narrationEnabled);
  });
  document.addEventListener("visibilitychange", () => {
    if (!speechSupported) return;
    if (document.hidden && narrationState === "speaking") window.speechSynthesis.pause();
    else if (!document.hidden && narrationState === "speaking") window.speechSynthesis.resume();
  });
  addEventListener("beforeunload", () => { if (speechSupported) window.speechSynthesis.cancel(); });
  // Tapping explanation cards/chips reads just that explanation when enabled.
  document.addEventListener("click", (e) => {
    if (!narrationEnabled || !narrationUnlocked) return;
    if (e.target.closest("#quizBox .opts button, #engineQuizBox .opts button")) {
      setTimeout(() => {
        const why = $("#quizWhy") || $("#engineQuizBox .hint");
        const result = $("#quizResult") || $("#engineQuizResult");
        const whyText = why ? (why.innerText || why.textContent) : "";
        const lead = /정답/.test(whyText) ? "딩동댕! 잘 맞혔어요. " : "아쉽지만 괜찮아요. 같이 알아볼까요? ";
        speakText(L.buildNarrationText([lead + whyText.replace(/^(정답!|아쉬워요\.)\s*/, "")], 650));
      }, 30);
      return;
    }
    if (e.target.closest("#quizPrev, #quizNextQ, #engineQuizPrev, #engineQuizNext")) {
      setTimeout(() => speakCurrentStep(), 30);
      return;
    }
    const docentLine = (group, key) => {
      const line = DOC && DOC.cardLines && DOC.cardLines[group] && DOC.cardLines[group][key];
      return line ? (line[mode] || line.adult || "") : "";
    };
    const stageChip = e.target.closest("#engineStageChips .chip");
    if (stageChip) {
      const line = docentLine("engineStages", stageChip.dataset.stage);
      if (line) { speakText(line); return; }
      const detail = $("#engineStageDetail");
      if (detail) speakText(detail.innerText || detail.textContent);
      return;
    }
    const sysChip = e.target.closest("#systemNodes .chip");
    if (sysChip) {
      const line = docentLine("systems", sysChip.dataset.sys);
      if (line) { speakText(line); return; }
      const detail = $("#systemDetail");
      if (detail) speakText(detail.innerText || detail.textContent);
      return;
    }
    const card = e.target.closest("#jobGrid1 .exhibit, #jobGrid2 .exhibit, #futureGrid1 .exhibit, #futureGrid2 .exhibit, #engineTypeGrid .exhibit");
    if (card) {
      const nameEl = card.querySelector("b");
      const name = nameEl ? nameEl.textContent.trim() : "";
      const group = card.closest("#engineTypeGrid") ? "engineTypes"
        : card.closest("#futureGrid1, #futureGrid2") ? "future" : "jobs";
      // future/engine cards show plain child names in child mode; map back via data
      let key = name;
      if (group === "jobs") { const j = D.jobs.find(x => x.name === name || x.childName === name); if (j) key = j.name; }
      if (group === "future") { const f = D.future.find(x => x.name === name || x.childName === name); if (f) key = f.name; }
      if (group === "engineTypes") { const t = D.engineTypes.find(x => x.name === name || x.childName === name); if (t) key = t.name; }
      const line = docentLine(group, key);
      if (line) { speakText(line); return; }
      speakText(L.buildNarrationText([card.innerText || card.textContent], 700));
    }
  });
  updateNarrationControls(narrationEnabled ? "자동 해설이 켜져 있어요. 설명 듣기를 누르면 바로 시작해요." : "설명 듣기를 누르면 도슨트가 해설해 드려요.");
}
let currentHall = null;
let userInteracted = false;
addEventListener("pointerdown", () => { userInteracted = true; }, { once:true });
addEventListener("keydown", () => { userInteracted = true; }, { once:true });

const HALL_ICONS = { principle:"wing", engine:"plane", exhibits:"plane", history:"history", airport:"people", systems:"radar", future:"future", kids:"puzzle" };
const JOB_ICONS = ["plane","headset","wrench","people","briefcase","map"];
const SYSTEM_ICONS = { atc:"tower", radar:"radar", nav:"compass", weather:"weather", safety:"shield", "airport-sys":"building" };
const FUTURE_ART = ["electric","evtol","airliner","drone"];
const FUTURE_PHOTO = ["images/electric-plane.jpg", "images/evtol.jpg", "images/b787.jpg", "images/drone.jpg", "images/a350.jpg", "images/concorde.jpg", "images/a380.jpg", "images/light-aircraft.jpg"];
const HALL_PHOTO = { principle:"wind-tunnel", engine:"engine-cutaway", exhibits:"boeing747", history:"wright", airport:"airport-checkin", systems:"job-controller", future:"evtol", kids:"light-aircraft" };
const docentLines = {
  child:"도슨트 부엉이: 안녕! 조각을 끌어다 놓고, 색칠하고, 소리도 맞혀봐요!",
  youth:"도슨트 부엉이: 풍동 실험실에서 날개 각도를 바꿔보며 공기 흐름과 양력을 직접 확인해 보세요.",
  adult:"도슨트 부엉이: 제원과 시스템, 물리를 깊이 있게 살펴보실 수 있습니다."
};

// ---------- Lazy photo loading (fast first paint) ----------
// photos1~3.js (base64 photo data, ~2MB each) are NOT synchronous scripts
// any more: the first screen renders from HTML/CSS/JS alone, then the three
// data files load in parallel in the background (photos2 first, it holds
// the boeing747 hero) and each file's photos fill in as soon as it arrives.
// Until a photo arrives, photoSrc() returns a transparent placeholder --
// never an images/*.jpg path -- so no 404 request is made for a photo that
// is not here yet. Every <img>/SVG <image> carries data-photo-key so the
// arrival refresh can swap the real photo in place (puzzle progress, hidden
// items found, coloring strokes etc. are never rebuilt or lost).
const PHOTO_ASSET_VERSION = "lazyphotos20261215";
const PHOTO_PLACEHOLDER = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const PHOTO_FILES = ["photos2.js", "photos1.js", "photos3.js"]; // hero first
const photoKeyOf = (path) => String(path).split("/").pop().replace(/\.jpg.*$/, "");
const photoReady = (key) => !!(window.AircraftPhotos && window.AircraftPhotos[key]);
const photoSrc = (path) => {
  const key = photoKeyOf(path);
  return photoReady(key) ? window.AircraftPhotos[key] : PHOTO_PLACEHOLDER;
};
const photoPendingClass = (key, cls) => [cls, photoReady(key) ? "" : "photo-pending"].filter(Boolean).join(" ");
const photoImg = (key, alt, cls) =>
  `<img class="${photoPendingClass(key, cls)}" data-photo-key="${key}" src="${photoSrc("images/" + key + ".jpg")}" alt="${alt}" loading="lazy">`;
const photoImgFromPath = (path, alt, cls, extra) => photoImg(photoKeyOf(path), alt, cls).replace(" loading=", (extra ? " " + extra : "") + " loading=");
// Point an existing <img> at a (possibly not-yet-arrived) photo, remembering
// its key so the arrival refresh can fill it in later.
function setPhotoImg(img, path) {
  if (!img) return;
  img.dataset.photoKey = photoKeyOf(path);
  img.src = photoSrc(path);
  img.classList.toggle("photo-pending", !photoReady(img.dataset.photoKey));
}
// Static HTML photos already carry data-photo-key + placeholder src (so the
// browser never requests images/*.jpg); fill any that are somehow ready.
$$("img[data-photo-key]").forEach(img => setPhotoImg(img, "images/" + img.dataset.photoKey + ".jpg"));

const photoArrivalHandlers = [];
const onPhotosArrived = (fn) => photoArrivalHandlers.push(fn);
// Swap every waiting photo in place: plain imgs, SVG puzzle-piece images,
// cached canvas background images, then feature-specific refreshers.
function refreshArrivedPhotos() {
  $$("img[data-photo-key]").forEach(img => {
    const key = img.dataset.photoKey;
    if (photoReady(key) && img.getAttribute("src") !== window.AircraftPhotos[key]) {
      img.src = window.AircraftPhotos[key];
      img.classList.remove("photo-pending");
    }
  });
  $$("image[data-photo-key]").forEach(el => {
    const key = el.dataset.photoKey;
    if (photoReady(key) && el.getAttribute("href") !== window.AircraftPhotos[key]) {
      el.setAttribute("href", window.AircraftPhotos[key]);
    }
  });
  Object.keys(photoImages).forEach(key => {
    const img = photoImages[key];
    if (photoReady(key) && img.getAttribute("src") !== window.AircraftPhotos[key]) {
      img.onload = () => redrawPhotoCanvases();
      img.src = window.AircraftPhotos[key];
    }
  });
  photoArrivalHandlers.forEach(fn => { try { fn(); } catch (e) { /* one refresher must not block the rest */ } });
  redrawPhotoCanvases();
}
// Canvas screens composite over a photo background. Their rAF loops pick the
// photo up on the next frame; this redraw covers the static/reduced-motion
// draw of whichever canvas screen is currently showing.
function redrawPhotoCanvases() {
  try {
    if (typeof currentStepId !== "string") return;
    if (currentStepId === "principle-lab") drawLabFrame(performance.now());
    else if (currentStepId === "principle-bernoulli") drawVenturi(performance.now());
    else if (currentStepId === "engine-cutaway") drawEngineCutaway(performance.now());
    else if (currentStepId === "engine-bypass") drawBypass(performance.now());
    else if (currentStepId === "engine-thrust") drawThrust(performance.now());
  } catch (e) { /* canvases not initialised yet; navigation will draw them */ }
}

// Small loading pill: fixed in the top corner, never covers the bottom nav,
// the puzzle board or any picture. Hidden once every photo file arrived;
// on failure it stays as a retry button instead of failing silently.
let photoStatusEl = null;
function setPhotoStatus(text, retryFiles) {
  if (!photoStatusEl) {
    photoStatusEl = document.createElement("button");
    photoStatusEl.type = "button";
    photoStatusEl.id = "photoStatus";
    photoStatusEl.className = "photo-status";
    photoStatusEl.setAttribute("role", "status");
    photoStatusEl.setAttribute("aria-live", "polite");
    document.body.appendChild(photoStatusEl);
  }
  if (!text) { photoStatusEl.hidden = true; photoStatusEl.onclick = null; return; }
  photoStatusEl.hidden = false;
  photoStatusEl.textContent = text;
  photoStatusEl.classList.toggle("photo-status-retry", !!(retryFiles && retryFiles.length));
  photoStatusEl.tabIndex = (retryFiles && retryFiles.length) ? 0 : -1;
  photoStatusEl.onclick = (retryFiles && retryFiles.length)
    ? () => { setPhotoStatus("사진 불러오는 중…"); retryFiles.forEach(f => loadPhotoFile(f, 1)); }
    : null;
}
const photoFileState = {}; // file -> "loading" | "done" | "failed"
function updatePhotoStatus() {
  const states = PHOTO_FILES.map(f => photoFileState[f]);
  const failed = PHOTO_FILES.filter(f => photoFileState[f] === "failed");
  if (states.every(s => s === "done")) setPhotoStatus("");
  else if (failed.length && !states.includes("loading")) setPhotoStatus("사진을 못 불러왔어요. 눌러서 다시 시도", failed);
  else setPhotoStatus("사진 불러오는 중…");
}
function loadPhotoFile(file, attempt) {
  photoFileState[file] = "loading";
  const script = document.createElement("script");
  script.async = true; // parallel download; each file applies on arrival
  script.src = file + "?v=" + PHOTO_ASSET_VERSION + (attempt > 1 ? "&retry=" + attempt : "");
  script.onload = () => {
    photoFileState[file] = "done";
    script.remove();
    refreshArrivedPhotos();
    updatePhotoStatus();
  };
  script.onerror = () => {
    script.remove();
    if (attempt < 3) {
      setTimeout(() => loadPhotoFile(file, attempt + 1), 600 * attempt);
    } else {
      photoFileState[file] = "failed";
      updatePhotoStatus();
    }
  };
  document.head.appendChild(script);
}
function startLazyPhotoLoading() {
  setPhotoStatus("사진 불러오는 중…");
  PHOTO_FILES.forEach(file => loadPhotoFile(file, 1));
}
const ICON_PHOTO = { child:"light-aircraft", youth:"kf21", adult:"boeing747", owl:"job-crew", wing:"part-wing", plane:"boeing747", ruler:"a380", history:"wright", people:"airport-checkin", headset:"job-controller", wrench:"job-mechanic", radar:"job-controller", future:"evtol", puzzle:"part-prop", paint:"boeing747", sound:"dc3", search:"airport-baggage", question:"concorde", ticket:"airport-checkin", shield:"job-controller", briefcase:"airport-baggage", "bag-icon":"airport-baggage", engine:"engine-cutaway" };
const photoThumb = (key, alt) => `<span class="photo-thumb">${photoImg(key, alt || "")}</span>`;
const photoImages = {};
function getPhotoImage(key) {
  if (!photoImages[key]) {
    const img = new Image();
    img.src = photoSrc("images/" + key + ".jpg"); // placeholder until the data file arrives
    photoImages[key] = img;
  }
  return photoImages[key];
}
["engine-cutaway", "wind-tunnel", "boeing747"].forEach(getPhotoImage);
function drawPhotoCover(ctx, key, W, H, darken) {
  const img = getPhotoImage(key);
  if (img.complete && img.naturalWidth) {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  } else { ctx.fillStyle = "#0a1c38"; ctx.fillRect(0, 0, W, H); }
  if (darken) { ctx.fillStyle = `rgba(4,12,28,${darken})`; ctx.fillRect(0, 0, W, H); }
}
function labelPill(ctx, text, x, y, color) {
  ctx.font = "bold 16px system-ui"; ctx.textAlign = "center";
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = "rgba(4,16,36,.78)";
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 20, w, 28, 14); ctx.fill();
  ctx.strokeStyle = color || "rgba(140,220,255,.8)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = "#eaf6ff"; ctx.fillText(text, x, y);
}
// Static illustrated chrome
const heroSceneEl = $("#heroScene"); if (heroSceneEl) heroSceneEl.innerHTML = photoImg("boeing747", "보잉 747 실사풍 이미지");
$$("[data-icon]").forEach(el => {
  el.innerHTML = photoThumb(ICON_PHOTO[el.dataset.icon] || "boeing747", "");
});
$$("[data-art]").forEach(el => {
  const art = el.dataset.art;
  el.innerHTML = photoImg(art === "tower" ? "job-controller" : art, "실사풍 이미지");
});
$("#maintPlane").innerHTML = photoImg("boeing747", "정비 점검 중인 보잉 747 실사풍 이미지", "maint-photo");
$("#soundArt").innerHTML = "";
$("#atcSky").innerHTML =
  `<div class="atc-plane p1">${photoImg("b787", "보잉 787 실사풍 이미지")}</div><div class="atc-plane p2">${photoImg("kf21", "KF-21 실사풍 이미지")}</div>`;
$("#systemDiagram").innerHTML = `<div class="system-photo">${photoImg("job-controller", "관제탑에서 근무하는 관제사 실사풍 이미지")}
  <svg class="system-overlay" viewBox="0 0 1200 300" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g fill="none" stroke="#38e1ff" stroke-width="4" stroke-dasharray="10 10" opacity=".9">
    <path d="M120 210 Q420 60 760 130"/><path d="M180 250 Q560 120 980 170"/><path d="M760 130 Q900 90 1040 210"/></g>
  <g class="radar-sweep" style="transform-origin:980px 210px"><path d="M980 210 L1080 120 A120 120 0 0 1 1100 210Z" fill="#38e1ff" opacity=".30"/></g>
  <g fill="#38e1ff"><circle cx="120" cy="210" r="10"/><circle cx="760" cy="130" r="10"/><circle cx="980" cy="210" r="10"/></g>
  </svg>
  <span class="system-tag" style="left:6%;top:62%">항공기</span>
  <span class="system-tag" style="left:58%;top:34%">데이터 링크</span>
  <span class="system-tag" style="left:79%;top:62%">관제탑·레이더</span></div>`;

function stamp(hallId) {
  if (!hallId || !userInteracted) return;
  if (!store.stamps[hallId]) { store.stamps[hallId] = true; save(); renderStamps(); renderHallMenu(); playUiSound("chime"); }
}
function renderStamps() {
  const board = D.halls.map(h =>
    `<div class="stamp ${store.stamps[h.id] ? "done" : ""}"><span><span class="e stamp-photo">${photoImg(HALL_PHOTO[h.id], h.name + " 실사풍 이미지")}</span>${h.name}</span></div>`).join("");
  $("#stampBoard").innerHTML = board;
  const fin = $("#stampBoardFinal"); if (fin) fin.innerHTML = board;
  const p = L.stampProgress(store.stamps, D.halls.length);
  const text = p.complete
    ? "축하해요! 모든 전시관 스탬프를 모았어요. 당신은 하늘박물관 명예 관람객!"
    : mode === "child"
    ? `스탬프 ${p.done}개를 모았어요. 전시관을 끝까지 보면 스탬프를 받아요.`
    : `스탬프 ${p.done}/${p.total}개 (${p.percent}%) — 전시관을 끝까지 관람하면 스탬프를 받아요.`;
  $("#stampText").textContent = text;
  const ft = $("#stampTextFinal"); if (ft) ft.textContent = text;
}


// 어린이 모드: 어려운 말·단위를 쉬운 말로 바꿔 보여줍니다 (청소년/일반은 원문).
const CHILD_SWAPS = [
  ['[data-step="principle-intro"] .step-list li:nth-child(2)', "네 가지 힘 알아보기"],
  ['[data-step="principle-lab"] h2', "바람 실험실 — 날개 주변 공기 흐름"],
  ['[data-step="principle-lab"] .legend span:nth-child(1)', '<i class="sw low"></i>위쪽 공기가 빨라요'],
  ['[data-step="principle-lab"] .legend span:nth-child(2)', '<i class="sw high"></i>아래쪽 공기가 밀어 올려요'],
  ['[data-step="principle-bernoulli"] h2', "좁은 곳에서는 공기가 빨라져요"],
  ['[data-step="principle-bernoulli"] .forces li:nth-child(1)', '<b class="f-lift">위로 들어 올리는 힘</b> 비행기를 하늘로 띄워요'],
  ['[data-step="principle-bernoulli"] .forces li:nth-child(3)', '<b class="f-thrust">앞으로 미는 힘</b> 엔진이 밀어줘요'],
  ['[data-step="principle-bernoulli"] .forces li:nth-child(4)', '<b class="f-drag">뒤로 붙잡는 힘</b> 공기가 붙잡아요'],
  ['[data-step="principle-bernoulli"] p.hint', "빠르게 달릴수록 위로 드는 힘이 세져요. 날개를 너무 기울이면 공기가 떨어져 나가서 힘이 약해져요."],
  ['[data-step="principle-end"] p.lead', "날개가 공기를 아래로 밀어서 비행기가 떠오른다는 걸 실험했어요."],
  ['[data-step="engine-intro"] .step-list li:nth-child(2)', "큰 선풍기 엔진 실험"],
  ['[data-step="engine-intro"] .step-list li:nth-child(3)', "엔진 종류 비교와 불꽃 더 세게 뿜기"],
  ['[data-step="engine-intro"] .step-list li:nth-child(4)', "힘 조절 막대를 올려보기"],
  ['[data-step="engine-bypass"] h2', "큰 선풍기 엔진 — 왜 팬이 이렇게 클까요?"],
  ['[data-step="engine-bypass"] .engine-legend span:nth-child(1)', "큰 선풍기"],
  ['[data-step="engine-bypass"] .engine-legend span:nth-child(2)', "바깥으로 가는 공기 — 힘의 대부분"],
  ['[data-step="engine-bypass"] .engine-legend span:nth-child(3)', "속 부분: 공기를 눌러서 태우기"],
  ['[data-step="engine-bypass"] p.hint', "막대가 길수록 그만큼 많다는 뜻이에요. 바깥으로 가는 공기가 많을수록 조용하고 기름을 아껴요."],
  ['[data-step="engine-types"] p.hint', "<b>불꽃 더 세게 뿜기</b>: 전투기가 뒤쪽에 기름을 더 뿌려 태우면 엄청 빨라져요. 대신 기름을 금방 먹어요."],
  ['[data-step="engine-thrust"] h2', "힘 체험 — 막대를 올려보세요"],
  ['[data-step="engine-thrust"] .engine-legend span:nth-child(1)', "앞으로 미는 힘 →"],
  ['[data-step="engine-thrust"] p.hint', "공기를 뒤로 세게 밀면, 비행기는 앞으로 밀려요. 풍선에서 바람이 빠지면 풍선이 앞으로 날아가는 것과 같아요."],
  ['[data-step="engine-end"] p.lead', "공기를 모아 눌러서 태우고 뒤로 뿜으면 비행기가 앞으로 간다는 걸 봤어요."],
  ['[data-step="systems-intro"] p.big-guide', "하늘의 교통경찰과 하늘을 보는 눈, 길 안내 장치가 서로 신호를 주고받으며 비행을 지켜요. 다음 화면에서 하나씩 눌러보세요."],
  ['[data-step="future-intro"] .step-list li:nth-child(1)', "전기로 나는 비행기"],
  ['[data-step="future-intro"] .step-list li:nth-child(2)', "하늘 택시"],
  ['[data-step="future-intro"] .step-list li:nth-child(3)', "깨끗한 비행기 기름"],
  ['[data-step="future-intro"] .step-list li:nth-child(4)', "스스로 나는 비행기"],
  ['[data-step="future-intro"] .step-list li:nth-child(5)', "물로 만든 힘으로 나는 비행기"],
  ['[data-step="future-intro"] .step-list li:nth-child(6)', "소리보다 빠르게, 조용하게"],
  ['[data-step="future-intro"] .step-list li:nth-child(7)', "날개와 몸이 하나인 비행기"],
  ['[data-step="future-intro"] .step-list li:nth-child(8)', "햇빛으로 오래 나는 비행기"],
  ['#sizeDim option[value="wingspan"]', "날개 너비"],
  ['[data-step="airport-intro"] h3', "공항에서는 이렇게 해요"],
  ['[data-step="airport-intro"] .flow li:nth-child(1)', photoThumb("airport-checkin", "") + "표 받고 짐 맡기기"],
  ['[data-step="airport-intro"] .flow li:nth-child(2)', photoThumb("job-controller", "") + "안전 검사"],
  ['[data-step="airport-intro"] .flow li:nth-child(3)', photoThumb("airport-baggage", "") + "비행기 앞에서 기다리기"],
  ['[data-step="airport-intro"] .flow li:nth-child(5)', photoThumb("airport-baggage", "") + "도착해서 짐 찾기"],
  ['[data-step="airport-intro"] .flow-photos figure:nth-child(1) figcaption', "표 받고 짐 맡기기"],
  ['[data-step="airport-intro"] .flow-photos figure:nth-child(2) figcaption', "도착해서 짐 찾기"],
  ['.kiosk-card[data-kiosk="b747"] .kiosk-sub', "아주 큰 비행기"],
  ['.kiosk-card[data-kiosk="kla100"] .kiosk-sub', "작은 비행기"],
  ['.system-tag:nth-of-type(1)', "비행기"],
  ['.system-tag:nth-of-type(2)', "신호 주고받기"],
  ['.system-tag:nth-of-type(3)', "하늘의 교통경찰"],
  ['[data-step="final"] footer p', "하늘박물관 웹앱이에요. 비행기와 공항 그림은 컴퓨터로 만든 실사풍 그림이고, 소리는 흉내 낸 소리예요."],
  // Follow-up audit: difficult words that were still visible in child mode
  ['[data-step="principle-intro"] .step-list li:nth-child(1)', "바람 실험실에서 공기 흐름 보기"],
  ['[data-step="engine-intro"] .step-list li:nth-child(1)', "엔진 속 들여다보기 (움직이는 그림)"],
  ['[data-step="engine-cutaway"] h2', "엔진 속 들여다보기"],
  ['[data-step="engine-quiz"] h2', "엔진 퀴즈"],
  ['[data-step="exhibits-intro"] .kiosk-head h2', "보고 싶은 비행기를 눌러보세요!"],
  ['[data-step="exhibits-list"] h2', "비행기 16종 — 눌러서 자세히 보기"],
  ['[data-step="exhibits-detail"] h2', "비행기 자세히 보기"],
  ['[data-step="exhibits-size"] h2', photoThumb("a380", "") + "얼마나 클까요? 크기 비교"],
  ['[data-step="history-main"] h2', photoThumb("wright", "") + "옛날 비행기부터 지금 비행기까지"],
  ['[data-step="airport-atc"] h2', photoThumb("job-controller", "") + "하늘의 교통경찰 체험"],
  ['[data-step="airport-atc"] .box > p:first-child', "규칙: <b>빨리 내려야 하는 비행기 → 기름이 적은 비행기 → 먼저 온 비행기</b> 순서로 착륙시켜요. 순서대로 눌러보세요."],
  ['[data-step="airport-maint"] h2', photoThumb("job-mechanic", "") + "비행기 고치는 사람 체험"],
  ['[data-step="systems-intro"] h2', photoThumb("job-controller", "") + "비행기를 돕는 장치들"],
  ['[data-step="systems-detail"] h2', "장치를 눌러보세요"],
];
const CHILD_LABEL_SWAPS = [
  ['[data-step="principle-lab"] .slider-grid label:nth-child(2)', "날개 기울기 "],
  ['[data-step="principle-lab"] .slider-grid label:nth-child(3)', "날개 크기 "],
  ['[data-step="principle-lab"] .slider-grid label:nth-child(4)', "높이 "],
  ['[data-step="principle-lab"] .slider-grid label:nth-child(6)', "앞으로 미는 힘 "],
  ['[data-step="engine-bypass"] .year-label', "바깥 공기 양 "],
  ['[data-step="engine-thrust"] .year-label', "힘 조절 "],
  ['[data-step="exhibits-size"] .controls label:nth-child(1)', "비행기 "],
  ['[data-step="exhibits-size"] .controls label:nth-child(2)', "무엇을 잴까요? "],
  ['[data-step="history-main"] .year-label', "몇 년일까요? "],
];
function applyChildSwaps() {
  const child = mode === "child";
  CHILD_SWAPS.forEach(([sel, childHtml]) => {
    const el = $(sel); if (!el) return;
    if (el.dataset.origHtml === undefined) el.dataset.origHtml = el.innerHTML;
    el.innerHTML = child ? childHtml : el.dataset.origHtml;
  });
  CHILD_LABEL_SWAPS.forEach(([sel, childText]) => {
    const el = $(sel); if (!el || !el.firstChild) return;
    if (el.dataset.origLabel === undefined) el.dataset.origLabel = el.firstChild.textContent;
    el.firstChild.textContent = child ? childText : el.dataset.origLabel;
  });
}

function applyMode() {
  applyChildSwaps();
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
  renderExhibits(); renderJobs(); renderFuture(); renderQuiz(); updateHistory(); updateSize(); updateLabReadout(); renderSystemNodes(); showSystem(currentSystemId);
  if (typeof renderAtc === "function" && document.querySelector("#atcList")) renderAtc();
  if (typeof renderEngineStage === "function") { renderEngineStage(); renderEngineTypes(); updateBypass(); updateThrust(); renderEngineQuiz(); }
  if (typeof renderHallMenu === "function" && document.querySelector("#hallMenu")) renderHallMenu();
}
$$(".mode-btn").forEach(b => b.addEventListener("click", () => {
  mode = b.dataset.mode; store.mode = mode; save();
  quizIndex = 0; quizAnswers = {}; quizDone = false;
  applyMode();
  narrationUnlocked = true;
  if (narrationEnabled) speakCurrentStep();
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
  if (mode === "child") {
    $("#vSpeed").textContent = v.speed < 90 ? "느려요" : v.speed < 190 ? "보통이에요" : v.speed < 270 ? "빨라요" : "아주 빨라요";
    $("#vAngle").textContent = v.angle <= 2 ? "거의 평평해요" : v.angle <= 12 ? "조금 기울었어요" : v.angle <= 17 ? "많이 기울었어요" : "너무 기울었어요";
    $("#vArea").textContent = v.area < 60 ? "작아요" : v.area < 140 ? "보통이에요" : "커요";
    $("#vAlt").textContent = v.alt < 1500 ? "땅 가까이" : v.alt < 6000 ? "구름 근처" : "구름 위";
    $("#vWeight").textContent = "버스 약 " + Math.max(1, Math.round(v.weight / 12000)) + "대 무게";
    $("#vThrust").textContent = v.thrust < 35 ? "약하게" : v.thrust < 75 ? "보통으로" : "세게";
  } else {
    $("#vSpeed").textContent = v.speed + " km/h";
    $("#vAngle").textContent = v.angle + "°";
    $("#vArea").textContent = v.area + " m²";
    $("#vAlt").textContent = v.alt.toLocaleString() + " m";
    $("#vWeight").textContent = v.weight.toLocaleString() + " kg";
    $("#vThrust").textContent = v.thrust + "%";
  }
  const lift = L.liftForce({ speedKmh: v.speed, angleDeg: v.angle, wingArea: v.area, altitudeM: v.alt });
  const state = L.flightState({ liftN: lift, weightKg: v.weight, angleDeg: v.angle });
  const drag = lift * (0.045 + Math.max(0, v.angle) * 0.006 + (v.angle > 15 ? .16 : 0));
  const thrustN = v.thrust / 100 * Math.max(lift, v.weight * 9.81) * .42;
  Object.assign(labState, { lift, weightN: v.weight * 9.81, drag, thrustN, state, values: v });
  const childMode = mode === "child";
  const stateText = (childMode ? {
    climb: "위로 드는 힘이 무게보다 세서 떠올라요!",
    level: "위로 드는 힘과 무게가 비슷해서 평평하게 날아요!",
    sink: "위로 드는 힘이 약해서 가라앉아요. 더 빠르게 하거나 날개를 키워보세요.",
    stall: "날개를 너무 기울여서 공기가 떨어져 나갔어요. 조금만 기울여 봐요."
  } : {
    climb: "양력이 무게보다 커서 떠올라요!",
    level: "양력과 무게가 비슷해 수평 비행!",
    sink: "양력이 부족해서 가라앉아요. 속도를 높이거나 날개를 키워보세요.",
    stall: "실속! 받음각이 너무 커서 흐름이 떨어져 나가고 양력이 줄었어요."
  })[state];
  const busForce = 12000 * 9.81; // 버스 한 대 무게만큼의 힘 (어린이 비교용)
  $("#labResult").textContent = childMode
    ? `위로 드는 힘은 버스 약 ${(lift / busForce).toFixed(1)}대 무게만큼이에요. ${stateText}`
    : `양력 약 ${Math.round(lift).toLocaleString()} N (무게 약 ${Math.round(labState.weightN).toLocaleString()} N) · ${stateText}`;
  const maxF = Math.max(lift, labState.weightN, thrustN, drag, 1);
  const bars = childMode ? [
    ["위로 드는 힘", lift, "#12805c"], ["무게", labState.weightN, "#d64545"],
    ["앞으로 미는 힘", thrustN, "#0b6bcb"], ["뒤로 붙잡는 힘", drag, "#7a4fd0"]
  ] : [
    ["양력", lift, "#12805c"], ["무게", labState.weightN, "#d64545"],
    ["추력", thrustN, "#0b6bcb"], ["항력", drag, "#7a4fd0"]
  ];
  $("#forceBars").innerHTML = bars.map(([name, val, color]) =>
    `<div class="force-bar"><span>${name}</span><div class="force-track"><div class="force-fill" style="width:${Math.max(2, val / maxF * 100)}%;background:${color}"></div></div><span>${childMode ? "버스 약 " + (val / busForce).toFixed(1) + "대만큼" : Math.round(val).toLocaleString() + " N"}</span></div>`).join("");
  if (state === "climb" || state === "level") stamp("principle");
  if (reducedMotion) drawLabFrame(0);
}

function drawLabFrame(now) {
  const cv = $("#labCanvas"); if (!cv) return;
  const ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  const v = labState.values || labValues();
  const t = now / 1000;
  const stall = v.angle > 15;
  ctx.clearRect(0, 0, W, H);
  drawPhotoCover(ctx, "wind-tunnel", W, H, .34);
  labelPill(ctx, "바람 →", 62, 34, "#38e1ff");
  labelPill(ctx, mode === "child" ? (stall ? "공기가 떨어져 나가요" : "공기가 아래로 꺾여요") : (stall ? "흐름 박리 · 난류 후류" : "다운워시: 공기가 아래로 꺾여요"), W - 172, 34, stall ? "#ff7847" : "#38e1ff");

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
  labelPill(ctx, mode === "child" ? "위쪽은 빠르게" : "낮은 압력", cx, cy - 122, "#38b6ff");
  labelPill(ctx, mode === "child" ? "아래쪽이 밀어 올려요" : "높은 압력", cx, cy + 150, "#ff6b6b");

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
  ag.addColorStop(0, "rgba(210,228,245,.92)"); ag.addColorStop(.5, "rgba(120,160,200,.88)"); ag.addColorStop(1, "rgba(70,100,140,.92)");
  ctx.fillStyle = ag; ctx.strokeStyle = "rgba(220,240,255,.95)"; ctx.lineWidth = 3;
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
  labelPill(ctx, mode === "child" ? "날개" : `날개 단면 · 받음각 ${v.angle}°`, cx, cy + 72 + buffet, "#ffd23d");
  labelPill(ctx, (mode === "child" ? { climb:"떠오르는 중", level:"평평하게 나는 중", sink:"가라앉는 중", stall:"흔들흔들!" } : { climb:"상승 중", level:"수평 비행", sink:"가라앉는 중", stall:"실속 · 흔들림" })[labState.state], W - 92, 78, stall ? "#ff7847" : "#3dff7a");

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
  arrow(cx - 44, cy - 8, 0, -Math.max(24, labState.lift / maxF * 132), "#12805c", mode === "child" ? "위로 드는 힘" : "양력");
  arrow(cx + 52, cy + 12, 0, Math.max(24, labState.weightN / maxF * 132), "#d64545", "무게");
  arrow(cx + 150, cy + 28, 34 + v.thrust * .95, 0, "#0b6bcb", mode === "child" ? "앞으로 미는 힘" : "추력");
  arrow(cx - 150, cy + 28, -(30 + Math.min(105, labState.drag / maxF * 260)), 0, "#7a4fd0", mode === "child" ? "뒤로 붙잡는 힘" : "항력");
}

function drawVenturi(now) {
  const cv = $("#venturiCanvas"); if (!cv) return;
  const ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height, t = now / 1000;
  ctx.clearRect(0, 0, W, H);
  drawPhotoCover(ctx, "wind-tunnel", W, H, .52);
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
  ctx.strokeStyle = "rgba(190,230,255,.95)"; ctx.lineWidth = 5;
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
  labelPill(ctx, mode === "child" ? "넓은 곳: 천천히" : "넓은 곳: 느리고 압력 높음", 138, 34, "#ff6b6b");
  labelPill(ctx, mode === "child" ? "좁은 곳: 빠르게 쑥!" : "좁은 곳: 빠르고 압력 낮음", W / 2, 34, "#38b6ff");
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
  gauge(150, mode === "child" ? "넓은 곳 미는 힘" : "넓은 곳 압력", .78 + wobble, "#dc2626");
  gauge(W / 2, mode === "child" ? "좁은 곳 미는 힘" : "좁은 곳 압력", .30 - wobble, "#1d4ed8");
  gauge(W - 150, mode === "child" ? "넓은 곳 미는 힘" : "넓은 곳 압력", .74 + wobble, "#dc2626");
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
  if (a.photo) return photoImgFromPath(a.photo, a.name + " 실사풍 이미지");
  return photoImg("boeing747", a.name + " 실사풍 이미지");
}
function openExhibit(id) {
  const a = D.aircraft.find(x => x.id === id);
  if (!a) return;
  const detail = $("#exhibitDetail");
  const specGrid = mode === "child" ? `
    <div class="spec-grid">
      <div class="spec"><small>길이</small><b>버스 약 ${(a.length / 11).toFixed(1)}대</b></div>
      <div class="spec"><small>날개 너비</small><b>버스 약 ${(a.wingspan / 11).toFixed(1)}대</b></div>
      <div class="spec"><small>탈 수 있는 사람</small><b>${a.seats ? a.seats + "명" : "사람이 타지 않아요"}</b></div>
      <div class="spec"><small>빠르기</small><b>${a.speed < 120 ? "자동차처럼" : a.speed < 600 ? "기차보다 빠르게" : a.speed < 1200 ? "엄청 빠르게" : "소리보다 빠르게"}</b></div>
      <div class="spec"><small>멀리 가기</small><b>${a.range < 100 ? "가까운 곳까지" : a.range < 3000 ? "다른 나라까지" : "바다 건너 먼 나라까지"}</b></div>
      <div class="spec"><small>처음 난 해</small><b>${a.year}년</b></div>
    </div>` : `
    <div class="spec-grid">
      <div class="spec"><small>길이</small><b>${a.length}m</b></div>
      <div class="spec"><small>날개폭</small><b>${a.wingspan}m</b></div>
      <div class="spec"><small>좌석</small><b>${a.seats || "없음"}</b></div>
      <div class="spec"><small>속도</small><b>약 ${a.speed.toLocaleString()}km/h</b></div>
      <div class="spec"><small>항속거리</small><b>약 ${a.range.toLocaleString()}km</b></div>
      <div class="spec"><small>첫 비행·등장</small><b>${a.year}년</b></div>
    </div>`;
  detail.innerHTML = `<div class="detail-art">${exhibitArt(a)}</div>
    <h3>${a.name}</h3><p>${a[mode]}</p>${specGrid}
    ${mode === "child" ? "" : `<p class="fact-line">${photoThumb("wind-tunnel", "")}<span>${a.fact}</span></p>`}`;
  stamp("exhibits");
  gotoStep("exhibits-detail");
}
$$("[data-kiosk]").forEach(card => card.addEventListener("click", () => openExhibit(card.dataset.kiosk)));
let typeFilter = "전체";
const CHILD_TYPE_NAMES = { "경량항공기":"작은 비행기", "수상비행기":"물 비행기",
  "여객기":"사람 타는 비행기", "전투기":"싸우는 비행기", "역사":"옛날 비행기", "우주":"우주 비행기" };
const typeLabel = (t) => mode === "child" ? (CHILD_TYPE_NAMES[t] || t) : t;
function renderExhibits() {
  const types = ["전체", ...new Set(D.aircraft.map(a => a.type))];
  $("#typeFilters").innerHTML = types.map(t =>
    `<button type="button" class="chip ${t === typeFilter ? "active" : ""}" data-type="${t}">${typeLabel(t)}</button>`).join("");
  $$("#typeFilters .chip").forEach(c => c.addEventListener("click", () => { typeFilter = c.dataset.type; renderExhibits(); }));
  const list = D.aircraft.filter(a => typeFilter === "전체" || a.type === typeFilter);
  $("#exhibitGrid").innerHTML = list.map(a =>
    `<button type="button" class="exhibit" data-id="${a.id}" style="--neon:${TYPE_NEON[a.type] || "#22d3ee"}"><span class="art">${exhibitArt(a)}</span><b>${a.name}</b><span>${mode === "child" ? `${typeLabel(a.type)} · 버스 약 ${(a.length / 11).toFixed(1)}대 길이` : `${a.type} · ${a.year}년 · 길이 ${a.length}m · 날개폭 ${a.wingspan}m`}</span></button>`).join("");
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
    { name: a.name, size: value, art: photoImgFromPath(a.photo || "images/boeing747.jpg", a.name + " 실사풍 이미지", "size-photo") },
    ...D.compareObjects.map(o => ({ name: mode === "child"
        ? ({ train:"기차 한 칸", whale:"아주 큰 고래", apt:"아파트 높이", field:"축구장" }[o.id] || o.name)
        : o.name,
      size: o.size, art: `<span class="size-bar" role="img" aria-label="${o.name}${mode === "child" ? "" : " " + o.size + "m"} 막대"></span>` }))
  ];
  const max = Math.max(...rows.map(r => r.size));
  $("#sizeCompare").innerHTML = rows.map(r => {
    const pct = Math.max(3.2, r.size / max * 100);
    return `<div class="size-row"><span class="who">${r.name}</span>
      <div><div class="size-stage"><div class="size-art" style="width:${pct}%">${r.art}</div></div>
      <div class="size-dim" style="width:${pct}%"><span>${mode === "child" ? "" : r.size + "m"}</span></div></div>
      <b class="val">${mode === "child" ? "버스 약 " + (r.size / 11).toFixed(1) + "대" : r.size + "m"}</b></div>`;
  }).join("");
  const bus = D.compareObjects.find(o => o.id === "bus");
  const field = D.compareObjects.find(o => o.id === "field");
  const sp = $("#sizePhoto");
  if (sp && a.photo) { setPhotoImg(sp, a.photo); sp.alt = a.name + " 실사풍 이미지"; sp.parentElement.style.display = ""; }
  else if (sp) sp.parentElement.style.display = "none";
  $("#sizeText").textContent = mode === "child"
    ? `${a.name}의 ${dim === "length" ? "길이" : "날개 너비"}는 버스 약 ${(value / bus.size).toFixed(1)}대를 이어 붙인 만큼 커요!`
    : `${a.name} ${dim === "length" ? "길이" : "날개폭"} ${value}m = ${L.comparePhrase(value, bus.size, "버스", "대")}, 축구장 길이의 약 ${Math.round(value / field.size * 100)}%입니다. 사진과 막대는 같은 축척입니다.`;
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
    `<div class="history-plane" style="width:${pct}%">${photoImgFromPath(a.photo || "images/boeing747.jpg", a.name + " 실사풍 이미지")}</div>
     <div class="history-human" style="width:${humanPct}%"><span class="human-bar" role="img" aria-label="키 1.7m 사람 막대"></span><small>${mode === "child" ? "사람" : "사람 1.7m"}</small></div>
     <div class="history-info"><b>${a.name}</b><br>${mode === "child"
       ? `${a.year}년에 처음 날았어요.<br>길이는 버스 약 ${(a.length / 11).toFixed(1)}대만큼이에요.<br><span class="hint">옆의 작은 막대는 사람 크기예요.</span>`
       : `${a.year}년 · 길이 ${a.length}m · 날개폭 ${a.wingspan}m<br>
     좌석 ${a.seats} · 속도 약 ${a.speed.toLocaleString()}km/h<br>항속거리 약 ${a.range.toLocaleString()}km<br>
     <span class="hint">옆의 사람은 키 1.7m, 같은 축척이에요.</span>`}</div>`;
  const hp = $("#historyPhoto");
  if (hp) { const eraPhoto = a.photo || (a.year < 1950 ? "images/wright.jpg" : a.year < 1970 ? "images/concorde.jpg" : a.year < 2000 ? "images/boeing747.jpg" : a.year < 2010 ? "images/a380.jpg" : "images/b787.jpg"); setPhotoImg(hp, eraPhoto); hp.alt = a.name + " 실사풍 이미지"; }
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
    `<div class="exhibit"><span class="art">${j.photo ? photoImgFromPath(j.photo, j.name + " 실사풍 이미지") : ""}</span>
     <b>${mode === "child" ? (j.childName || j.name) : j.name}</b><span>${mode === "child" ? j.child : j.text}</span></div>`;
  $("#jobGrid1").innerHTML = D.jobs.slice(0, 3).map((j, i) => card(j, i)).join("");
  $("#jobGrid2").innerHTML = D.jobs.slice(3).map((j, i) => card(j, i + 3)).join("");
}
const SYSTEM_CHILD_NAMES = { atc:"하늘의 교통경찰", radar:"하늘을 보는 눈", nav:"길 안내 장치", weather:"날씨 소식", safety:"안전 경보와 약속", "airport-sys":"공항 흐름" };
function renderSystemNodes() {
  $("#systemNodes").innerHTML = D.systems.map(s =>
    `<button type="button" class="chip" data-sys="${s.id}">${photoThumb({atc:"job-controller",radar:"job-controller",nav:"b787",weather:"wind-tunnel",safety:"job-mechanic","airport-sys":"airport-checkin"}[s.id] || "boeing747", "")}${mode === "child" ? SYSTEM_CHILD_NAMES[s.id] : s.name}</button>`).join("");
  $$("#systemNodes .chip").forEach(c => c.addEventListener("click", () => showSystem(c.dataset.sys)));
}
let currentSystemId = "atc";
function showSystem(id) {
  currentSystemId = id;
  const s = D.systems.find(x => x.id === id) || D.systems[0];
  $$("#systemNodes .chip").forEach(c => c.classList.toggle("active", c.dataset.sys === s.id));
  $("#systemDetail").innerHTML = `<h3>${mode === "child" ? SYSTEM_CHILD_NAMES[s.id] : s.name}</h3><p>${mode === "child" ? s.child : s.text}</p>`;
  stamp("systems");
}
renderSystemNodes();
function renderFuture() {
  const child = mode === "child";
  const row = (label, value) => `<span class="future-row"><b>${label}</b>${value}</span>`;
  const card = (f, i) =>
    `<div class="exhibit future-card"><span class="art">${FUTURE_PHOTO[i] ? photoImgFromPath(FUTURE_PHOTO[i], f.name + " 실사풍 이미지") : photoImg("evtol", f.name + " 실사풍 이미지")}</span><b>${child ? f.childName : f.name}</b>` +
    row(child ? "어떻게 날까요?" : "원리", child ? f.child : f.text) +
    row("좋은 점", child ? f.childGood : f.good) +
    row(child ? "아직 어려운 점" : "한계·과제", child ? f.childHard : f.hard) +
    row(child ? "지금은요?" : "현재 진행 상황", child ? f.childNow : f.now) +
    row(child ? "언제쯤 탈 수 있을까요?" : "예상 시기", child ? f.childWhen : f.when) +
    `</div>`;
  $("#futureGrid1").innerHTML = D.future.slice(0, 4).map((f, i) => card(f, i)).join("");
  $("#futureGrid2").innerHTML = D.future.slice(4).map((f, i) => card(f, i + 4)).join("");
}

// ---------- ATC experience ----------
const atcPlanes = [
  { id:"a", label:"하늘항공 101 — 연료 넉넉, 10분 전 도착", childLabel:"하늘항공 101 — 기름 넉넉, 먼저 왔어요", rank:3 },
  { id:"b", label:"응급 환자 탑승 — 긴급 착륙 요청", childLabel:"아픈 사람이 탔어요 — 빨리 내려야 해요", rank:1 },
  { id:"c", label:"바다항공 202 — 연료가 적어요", childLabel:"바다항공 202 — 기름이 조금밖에 없어요", rank:2 },
  { id:"d", label:"산항공 303 — 방금 도착, 연료 넉넉", childLabel:"산항공 303 — 방금 왔어요, 기름 넉넉", rank:4 }
];
const atcLabel = (p) => mode === "child" ? p.childLabel : p.label;
let atcStep = 1;
function renderAtc() {
  atcStep = 1;
  $("#atcList").innerHTML = [...atcPlanes].sort(() => 0.5 - Math.random()).map(p =>
    `<button type="button" class="btn" data-atc="${p.id}" data-rank="${p.rank}">${p.rank === 1 ? (mode === "child" ? "[빨리!] " : "[긴급] ") : ""}${atcLabel(p)}</button>`).join("");
  $("#atcResult").textContent = "";
  $$("#atcList button").forEach(b => b.addEventListener("click", () => {
    if (+b.dataset.rank === atcStep) {
      b.disabled = true;
      b.innerHTML = `${atcStep}번째 착륙 완료 — ${atcLabel(atcPlanes.find(p => p.id === b.dataset.atc))}`;
      atcStep++;
      if (atcStep > atcPlanes.length) {
        $("#atcResult").textContent = "모두 안전하게 착륙했어요! 관제사 임무 완료!";
        stamp("airport");
      } else $("#atcResult").textContent = "좋아요! 다음 비행기를 골라보세요.";
    } else {
      $("#atcResult").textContent = mode === "child" ? "순서를 다시 봐요. 빨리 내려야 하는 비행기가 먼저예요." : "규칙을 다시 봐요. 긴급한 비행기가 먼저예요.";
    }
  }));
}
$("#atcReset").addEventListener("click", renderAtc);

// ---------- Maintenance ----------
const faults = new Set(["engine", "wheel", "tail"]);
let foundFaults = new Set();
$("#maintReset").addEventListener("click", () => {
  foundFaults = new Set();
  $$("#maintStage .hotspot").forEach(h => h.classList.remove("found"));
  $("#maintResult").textContent = "";
});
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

// ---------- Photo puzzle: true jigsaw pieces cut from the ORIGINAL photo --
// 20 subjects, 4/7/10/13 pieces with round tab/blank interlock (암수 걸림).
// Navy board, lighter silhouette target with bright dashed jigsaw outlines;
// each piece is an SVG-clipped crop of the same photo (tab overflow
// included) and aligns exactly when placed. See L.jigsawPath in logic.js.
let puzzleUid = 0;
function jigsawPieceSvg(piece, photo, uid, photoKey) {
  const T = L.PUZZLE_TAB;
  const viewW = piece.w * 1.5 + 2 * T, viewH = piece.h + 2 * T;
  const d = L.jigsawPath(piece, T, T);
  const clipId = `jg-${uid}-${piece.id}`;
  return `<svg class="jigsaw-svg" viewBox="0 0 ${viewW} ${viewH}" preserveAspectRatio="none" aria-hidden="true">` +
    `<defs><clipPath id="${clipId}"><path d="${d}"/></clipPath></defs>` +
    `<image data-photo-key="${photoKey}" href="${photo}" x="${-(piece.tx * 1.5 - T)}" y="${-(piece.ty - T)}" width="150" height="100" preserveAspectRatio="none" clip-path="url(#${clipId})"/>` +
    `<path class="jigsaw-outline" d="${d}"/></svg>`;
}
function puzzleBackdrop(key) {
  return photoImg(key || "boeing747", "", "backdrop-photo").replace(" loading=", ' aria-hidden="true" loading=') + `<div class="backdrop-shade"></div>`;
}
function shufflePieces(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (a.length > 1 && a.every((p, i) => p.id === list[i].id)) [a[0], a[1]] = [a[1], a[0]];
  return a;
}
function createPhotoPuzzle(root, defaultKey) {
  if (!root) return;
  const subjects = L.puzzleSubjects;
  let subject = subjects.find(s => s.key === defaultKey) || subjects[0];
  let count = 4, placed = 0, selected = null;

  root.innerHTML = `
    <div class="puzzle-subjects" role="listbox" aria-label="퍼즐 사진 고르기">
      ${subjects.map(s => `<button type="button" class="puzzle-subject" data-key="${s.key}" role="option" aria-label="${s.name} 퍼즐">
        ${photoImg(s.key, "")}<span>${s.name}</span></button>`).join("")}
    </div>
    <div class="puzzle-controls">
      <div class="puzzle-difficulty" role="group" aria-label="조각 수 고르기">
        ${[4, 7, 10, 13].map(n => `<button type="button" class="btn puzzle-count" data-count="${n}">${n}조각</button>`).join("")}
      </div>
      <button type="button" class="btn" data-act="reset">다시 하기</button>
      <span class="puzzle-progress" role="status"></span>
    </div>
    <div class="puzzle-board" aria-label="퍼즐판"></div>
    <div class="puzzle-complete-banner" hidden>
      <span class="puzzle-confetti" aria-hidden="true">●</span>
      <span class="puzzle-complete-text" role="status"></span>
      <button type="button" class="btn primary" data-act="next">다음 퍼즐 →</button>
      <span class="puzzle-confetti" aria-hidden="true">●</span>
    </div>
    <div class="puzzle-tray" aria-label="조각 모음"></div>
    <p class="result puzzle-result" role="status"></p>`;

  const board = $(".puzzle-board", root), tray = $(".puzzle-tray", root);
  const progressEl = $(".puzzle-progress", root), resultEl = $(".puzzle-result", root);
  const nextBtn = $('[data-act="next"]', root);
  const completeBanner = $(".puzzle-complete-banner", root);
  const completeText = $(".puzzle-complete-text", root);

  function renderControls() {
    $$(".puzzle-subject", root).forEach(b => {
      const on = b.dataset.key === subject.key;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    $$(".puzzle-count", root).forEach(b => b.classList.toggle("active", +b.dataset.count === count));
    progressEl.textContent = `${placed}/${count} 완성`;
  }

  function build() {
    placed = 0; selected = null;
    completeBanner.hidden = true;
    resultEl.textContent = "";
    board.classList.remove("puzzle-complete");
    const photo = photoSrc("images/" + subject.key + ".jpg");
    const pieces = L.puzzleLayout(count);
    const uid = ++puzzleUid;
    board.innerHTML = photoImg(subject.key, "", "puzzle-silhouette").replace(" loading=", ' aria-hidden="true" loading=') +
      `<svg class="puzzle-slots" viewBox="0 0 150 100" preserveAspectRatio="none" aria-hidden="true">` +
      pieces.map(p => `<path class="slot-outline" data-id="${p.id}" d="${L.jigsawPath(p, p.tx * 1.5, p.ty)}"/>`).join("") + `</svg>` +
      pieces.map((p, i) => `<button type="button" class="puzzle-slot" data-id="${p.id}" aria-label="${i + 1}번 자리"
        style="left:${p.tx}%;top:${p.ty}%;width:${p.w}%;height:${p.h}%"><span class="slot-num">${i + 1}</span></button>`).join("");
    tray.innerHTML = "";
    shufflePieces(pieces).forEach(p => {
      const piece = document.createElement("button");
      piece.type = "button";
      piece.className = "puzzle-piece";
      piece.dataset.id = p.id;
      piece.setAttribute("aria-label", `${subject.name} 사진 조각 ${pieces.indexOf(p) + 1}번`);
      piece.innerHTML = jigsawPieceSvg(p, photo, uid, subject.key);
      piece.style.aspectRatio = `${(p.w * 1.5 + 2 * L.PUZZLE_TAB)} / ${(p.h + 2 * L.PUZZLE_TAB)}`;
      tray.appendChild(piece);
      wirePiece(piece, p);
    });
    $$(".puzzle-slot", board).forEach(slot => slot.addEventListener("click", () => {
      if (!selected) return;
      if (selected.dataset.id === slot.dataset.id) placePiece(selected, pieces.find(p => p.id === slot.dataset.id));
      else hintWrong(selected);
    }));
    updatePhotoWaiting();
    renderControls();
  }

  // Before this subject's photo arrives the pieces are transparent outlines:
  // keep them unplayable with a short notice, then enable them in place when
  // the photo lands (already-placed pieces keep their progress).
  function updatePhotoWaiting() {
    const waiting = !photoReady(subject.key);
    root.classList.toggle("puzzle-photo-waiting", waiting);
    $$(".puzzle-piece", root).forEach(piece => {
      if (!piece.classList.contains("placed")) piece.disabled = waiting;
    });
    $$(".puzzle-slot", board).forEach(slot => { slot.disabled = waiting; });
    if (waiting) resultEl.textContent = "사진이 오고 있어요. 잠깐만 기다려 주세요.";
    else if (resultEl.textContent === "사진이 오고 있어요. 잠깐만 기다려 주세요.") resultEl.textContent = "";
  }
  onPhotosArrived(updatePhotoWaiting);

  function hintWrong(piece) {
    resultEl.textContent = "그 자리가 아니에요. 흐린 그림 모양을 보고 다시 찾아봐요!";
    piece.classList.remove("shake"); void piece.offsetWidth; piece.classList.add("shake");
  }

  function placePiece(piece, p) {
    if (piece.classList.contains("placed")) return;
    selected = null;
    piece.classList.remove("selected");
    piece.classList.add("placed");
    piece.disabled = true;
    piece.style.aspectRatio = "";
    const T = L.PUZZLE_TAB;
    piece.style.left = (p.tx - T / 1.5) + "%"; piece.style.top = (p.ty - T) + "%";
    piece.style.width = (p.w + 2 * T / 1.5) + "%"; piece.style.height = (p.h + 2 * T) + "%";
    board.appendChild(piece);
    const slot = $(`.puzzle-slot[data-id="${p.id}"]`, board);
    if (slot) slot.classList.add("filled");
    placed++;
    playUiSound("click");
    if (placed === count) {
      board.classList.add("puzzle-complete");
      // Completion message lives in the banner BELOW the board so the
      // finished picture stays fully visible (no overlay on the photo).
      completeText.textContent = `완성! ${subject.name} 원 사진이 다 맞춰졌어요!`;
      completeBanner.hidden = false;
      resultEl.textContent = "";
      playUiSound("chime");
      stamp("kids");
    } else {
      resultEl.textContent = `좋아요! ${placed}조각 맞췄어요.`;
    }
    renderControls();
  }

  function wirePiece(piece, p) {
    piece.addEventListener("pointerdown", (e) => {
      if (piece.classList.contains("placed")) return;
      e.preventDefault();
      const rect = piece.getBoundingClientRect();
      const startX = e.clientX, startY = e.clientY;
      let dragging = false, clone = null;
      const move = (ev) => {
        if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 7) return;
        if (!dragging) {
          dragging = true;
          clone = piece.cloneNode();
          clone.className = "puzzle-piece drag-clone";
          clone.style.width = rect.width + "px"; clone.style.height = rect.height + "px";
          document.body.appendChild(clone);
          piece.classList.add("dragging-src");
        }
        clone.style.left = (ev.clientX - rect.width / 2) + "px";
        clone.style.top = (ev.clientY - rect.height / 2) + "px";
      };
      const up = (ev) => {
        document.removeEventListener("pointermove", move);
        document.removeEventListener("pointerup", up);
        document.removeEventListener("pointercancel", up);
        if (!dragging) { // tap: select / deselect
          const was = selected === piece;
          $$(".puzzle-piece", tray).forEach(x => x.classList.remove("selected"));
          selected = was ? null : piece;
          if (selected) { piece.classList.add("selected"); resultEl.textContent = "조각을 골랐어요. 이제 맞는 자리를 눌러봐요."; }
          return;
        }
        clone.remove();
        piece.classList.remove("dragging-src");
        const br = board.getBoundingClientRect();
        const cx = (ev.clientX - br.left) / br.width * 100;
        const cy = (ev.clientY - br.top) / br.height * 100;
        const tolX = Math.max(6, p.w * 0.45), tolY = Math.max(8, p.h * 0.45);
        const inBoard = cx >= -4 && cx <= 104 && cy >= -4 && cy <= 104;
        if (inBoard && Math.abs(cx - (p.tx + p.w / 2)) <= tolX && Math.abs(cy - (p.ty + p.h / 2)) <= tolY) {
          placePiece(piece, p);
        } else if (inBoard) {
          hintWrong(piece); // wrong slot: piece stays in tray
        } else {
          resultEl.textContent = "조각을 파란 퍼즐판 위 흐린 그림 자리에 놓아봐요.";
        }
      };
      document.addEventListener("pointermove", move);
      document.addEventListener("pointerup", up);
      document.addEventListener("pointercancel", up);
    });
  }

  $$(".puzzle-subject", root).forEach(b => b.addEventListener("click", () => {
    subject = subjects.find(s => s.key === b.dataset.key) || subject;
    build();
  }));
  $$(".puzzle-count", root).forEach(b => b.addEventListener("click", () => { count = +b.dataset.count; build(); }));
  $('[data-act="reset"]', root).addEventListener("click", build);
  nextBtn.addEventListener("click", () => {
    subject = subjects[(subjects.indexOf(subject) + 1) % subjects.length];
    build();
    const active = $(".puzzle-subject.active", root);
    if (active) active.scrollIntoView({ block: "nearest", inline: "center", behavior: reducedMotion ? "auto" : "smooth" });
  });
  build();
}
function initPhotoPuzzles() {
  $$(".photo-puzzle").forEach(root => createPhotoPuzzle(root, root.dataset.defaultSubject));
}

// ---------- Coloring (simple thick-outline line art, canvas painting) ----------
const COLORING_SUBJECTS = [
  { id:"coloring-simple-plane", label:"비행기", ref:"boeing747", refAlt:"보잉 747 실사풍 이미지" },
  { id:"coloring-simple-helicopter", label:"헬리콥터", ref:"helicopter", refAlt:"헬리콥터 실사풍 이미지" },
  { id:"coloring-simple-engine", label:"제트엔진", ref:"engine-cutaway", refAlt:"제트엔진 단면 실사풍 이미지" },
  { id:"coloring-simple-airport", label:"공항", ref:"airport-checkin", refAlt:"공항 체크인 실사풍 이미지" }
];
const colors = ["#ff595e","#ff924c","#ffca3a","#8ac926","#2a9d8f","#1982c4","#4361ee","#6a4c93","#ff8fab","#ffffff","#8d6e63","#222222"];
let currentColor = colors[5];
let brushSize = 48;
let erasing = false;
let coloringSubject = COLORING_SUBJECTS[0];
const paintCanvas = $("#paintCanvas");
const paintCtx = paintCanvas.getContext("2d");
paintCtx.lineCap = "round"; paintCtx.lineJoin = "round";
const undoStack = [];
function pushUndo() {
  undoStack.push(paintCanvas.toDataURL());
  if (undoStack.length > 20) undoStack.shift();
}
function clearPaint() {
  paintCtx.save();
  paintCtx.globalCompositeOperation = "source-over";
  paintCtx.fillStyle = "#ffffff";
  paintCtx.fillRect(0, 0, paintCanvas.width, paintCanvas.height);
  paintCtx.restore();
}
function setColoringSubject(subject) {
  coloringSubject = subject;
  setPhotoImg($("#coloringLineArt"), "images/" + subject.id + ".jpg");
  $("#coloringLineArt").alt = subject.label + " 색칠 선화";
  $("#coloringRef").innerHTML = photoImg(subject.ref, subject.refAlt) + "<figcaption>실제 모습</figcaption>";
  $$("#coloringSubjects .coloring-subject").forEach(b =>
    b.classList.toggle("active", b.dataset.subject === subject.id));
  undoStack.length = 0;
  clearPaint();
}
$("#coloringSubjects").innerHTML = COLORING_SUBJECTS.map(s =>
  `<button type="button" class="coloring-subject" data-subject="${s.id}">${photoImg(s.id, s.label + " 선화")}<span>${s.label}</span></button>`).join("");
$$("#coloringSubjects .coloring-subject").forEach(b => b.addEventListener("click", () => {
  const subject = COLORING_SUBJECTS.find(s => s.id === b.dataset.subject);
  if (subject) setColoringSubject(subject);
}));
$("#palette").innerHTML = colors.map(c =>
  `<button type="button" class="swatch ${c === currentColor ? "active" : ""}" data-color="${c}" style="background:${c}" aria-label="색상 ${c}"></button>`).join("");
$$("#palette .swatch").forEach(s => s.addEventListener("click", () => {
  currentColor = s.dataset.color; erasing = false;
  $("#colorEraser").classList.remove("active");
  $$("#palette .swatch").forEach(x => x.classList.toggle("active", x === s));
}));
const brushSizes = [26, 48, 72];
$("#brushSizes").innerHTML = brushSizes.map(size =>
  `<button type="button" class="brush-size ${size === brushSize ? "active" : ""}" data-size="${size}" aria-label="붓 크기 ${size}"><span style="width:${Math.max(6, size / 2)}px;height:${Math.max(6, size / 2)}px"></span></button>`).join("");
$$("#brushSizes .brush-size").forEach(b => b.addEventListener("click", () => {
  brushSize = Number(b.dataset.size);
  $$("#brushSizes .brush-size").forEach(x => x.classList.toggle("active", x === b));
}));
$("#colorEraser").addEventListener("click", () => {
  erasing = !erasing;
  $("#colorEraser").classList.toggle("active", erasing);
});
let painting = false, lastPoint = null;
function paintPoint(event) {
  const rect = paintCanvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * paintCanvas.width,
    y: (event.clientY - rect.top) / rect.height * paintCanvas.height
  };
}
function paintStroke(from, to) {
  paintCtx.strokeStyle = erasing ? "#ffffff" : currentColor;
  paintCtx.lineWidth = brushSize;
  paintCtx.beginPath();
  paintCtx.moveTo(from.x, from.y);
  paintCtx.lineTo(to.x, to.y);
  paintCtx.stroke();
}
paintCanvas.addEventListener("pointerdown", event => {
  event.preventDefault();
  pushUndo();
  painting = true;
  lastPoint = paintPoint(event);
  paintStroke(lastPoint, { x: lastPoint.x + 0.01, y: lastPoint.y + 0.01 });
  paintCanvas.setPointerCapture(event.pointerId);
  stamp("kids");
});
paintCanvas.addEventListener("pointermove", event => {
  if (!painting) return;
  event.preventDefault();
  const point = paintPoint(event);
  paintStroke(lastPoint, point);
  lastPoint = point;
});
const stopPainting = () => { painting = false; lastPoint = null; };
paintCanvas.addEventListener("pointerup", stopPainting);
paintCanvas.addEventListener("pointercancel", stopPainting);
$("#colorUndo").addEventListener("click", () => {
  const previous = undoStack.pop();
  if (!previous) return;
  const img = new Image();
  img.onload = () => { clearPaint(); paintCtx.drawImage(img, 0, 0); };
  img.src = previous;
});
$("#colorReset").addEventListener("click", () => { pushUndo(); clearPaint(); });
$("#colorDownload").addEventListener("click", () => {
  if (!photoReady(coloringSubject.id)) { setPhotoStatus("사진이 아직 오고 있어요. 잠깐 뒤에 저장해 주세요."); setTimeout(updatePhotoStatus, 2600); return; }
  const out = document.createElement("canvas");
  out.width = paintCanvas.width; out.height = paintCanvas.height;
  const ctx = out.getContext("2d");
  ctx.drawImage(paintCanvas, 0, 0);
  const line = new Image();
  line.onload = () => {
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(line, 0, 0, out.width, out.height);
    const a = document.createElement("a");
    a.href = out.toDataURL("image/png");
    a.download = "my-coloring-" + coloringSubject.id + ".png";
    a.click();
  };
  line.src = photoSrc("images/" + coloringSubject.id + ".jpg");
});
setColoringSubject(coloringSubject);

// ---------- Sound guessing (synthesized) ----------
const sounds = [
  { id:"prop", label:"프로펠러 비행기", art:() => photoImg("dc3", "프로펠러 비행기 실사풍 이미지") },
  { id:"jet", label:"제트 여객기", art:() => photoImg("boeing747", "제트 여객기 실사풍 이미지") },
  { id:"heli", label:"헬리콥터", art:() => photoImg("helicopter", "헬리콥터 실사풍 이미지") },
  { id:"bell", label:"공항 안내 종소리", art:() => photoImg("airport-checkin", "공항 체크인 카운터 실사풍 이미지") }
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
  `<button type="button" class="btn big sound-choice" data-sound="${s.id}">${s.label} 소리</button>`).join("");
$("#soundPlay").addEventListener("click", () => {
  stopNarration();
  soundAnswer = sounds[Math.floor(Math.random() * sounds.length)];
  $("#soundArt").innerHTML = "";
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
  { id:"plane", label:"비행기", art:() => photoImg("boeing747", "비행기 실사풍 이미지"), x:6, y:10, w:21 },
  { id:"tower", label:"관제탑", art:() => photoImg("job-controller", "관제탑 실사풍 이미지"), x:81, y:20, w:15 },
  { id:"wheel", label:"바퀴", art:() => photoImg("part-wheel", "비행기 바퀴 실사풍 이미지"), x:42, y:68, w:15 },
  { id:"pilot", label:"조종사", art:() => photoImg("job-pilot", "조종사 실사풍 이미지"), x:62, y:50, w:15 },
  { id:"bag", label:"여행 가방", art:() => photoImg("airport-baggage", "수하물 실사풍 이미지"), x:22, y:58, w:15 }
];
let hiddenFound = new Set();
function setupHidden() {
  hiddenFound = new Set();
  $("#hiddenList").textContent = hiddenItems.map(i => i.label).join(", ");
  const decoys = [
    ["drone", 33, 5, 15], ["light-aircraft", 83, 2, 15], ["helicopter", 3, 56, 15],
    ["electric-plane", 50, 28, 16], ["evtol", 72, 66, 16], ["kf21", 56, 6, 15]
  ].map(([name, x, y, w]) =>
    `<span class="hidden-item decoy" style="left:${x}%;top:${y}%;width:${w}%" aria-hidden="true">${photoImg(name, "")}</span>`).join("");
  $("#hiddenStage").innerHTML =
    `<div class="hidden-backdrop">${puzzleBackdrop("airport-checkin")}</div>` + decoys + hiddenItems.map(i =>
    `<button type="button" class="hidden-item" data-hidden="${i.id}" style="left:${i.x}%;top:${i.y}%;width:${i.w}%" aria-label="${i.label}">${i.art()}</button>`).join("");
  $("#hiddenResult").textContent = "";
  updateHiddenPhotoWaiting();
  $$("#hiddenStage [data-hidden]").forEach(b => b.addEventListener("click", () => {
    hiddenFound.add(b.dataset.hidden); b.classList.add("found");
    $("#hiddenResult").textContent = hiddenFound.size === hiddenItems.length
      ? "다 찾았어요! 눈이 정말 밝네요!" : `찾았어요! (${hiddenFound.size}/${hiddenItems.length})`;
    if (hiddenFound.size === hiddenItems.length) stamp("kids");
  }));
}
$("#hiddenReset").addEventListener("click", setupHidden);
// Hidden items/decoys are photos: before they arrive the stage would be
// invisible targets, so keep unfound items disabled with a short notice and
// enable each one in place as its photo lands (found items stay found).
function updateHiddenPhotoWaiting() {
  const stage = $("#hiddenStage"); if (!stage || !stage.innerHTML) return;
  let waiting = 0;
  $$("#hiddenStage [data-hidden]").forEach(b => {
    const img = b.querySelector("img[data-photo-key]");
    const ready = !img || photoReady(img.dataset.photoKey);
    if (!ready) waiting++;
    if (!b.classList.contains("found")) b.disabled = !ready;
  });
  const result = $("#hiddenResult");
  if (waiting) result.textContent = "사진이 오고 있어요. 잠깐만 기다려 주세요.";
  else if (result.textContent === "사진이 오고 있어요. 잠깐만 기다려 주세요.") result.textContent = "";
}
onPhotosArrived(updateHiddenPhotoWaiting);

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
      <p class="hint" id="quizWhy">${answered ? `${quizAnswers[quizIndex] === q.answer ? "정답! " : "아쉬워요. "}${q.why}` : ""}</p>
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
      $("#quizResult").textContent = mode === "child"
        ? `${s.total}문제 중 ${s.correct}문제를 맞혔어요! 아래 다음 버튼을 눌러보세요.`
        : `퀴즈 결과: ${s.correct}/${s.total}문제 정답 (${s.percent}%) — 아래 다음 버튼으로 마무리 화면으로 가요.`;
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
    `<button type="button" class="chip ${st.id === engineStageId ? "active" : ""}" data-stage="${st.id}">${D.engineStages.indexOf(st) + 1}. ${mode === "child" ? ({intake:"공기 입구",fan:"큰 선풍기",compressor:"공기 눌러 담기",combustor:"불 붙이는 곳",turbine:"바람개비",nozzle:"뒤로 뿜는 곳"}[st.id]) : st.name.split(" (")[0]}</button>`).join("");
  $$("#engineStageChips .chip").forEach(c => c.addEventListener("click", () => {
    engineStageId = c.dataset.stage; renderEngineStage(); stamp("engine");
  }));
  const st = D.engineStages.find(x => x.id === engineStageId) || D.engineStages[0];
  $("#engineStageDetail").innerHTML = `<b>${mode === "child" ? ({intake:"공기 입구",fan:"큰 선풍기",compressor:"공기 눌러 담기",combustor:"불 붙이는 곳",turbine:"바람개비",nozzle:"뒤로 뿜는 곳"}[st.id]) : st.name}</b> — ${st[mode]}`;
}
function renderEngineTypes() {
  const grid = $("#engineTypeGrid"); if (!grid) return;
  const art = ["light-aircraft","b787","concorde","a380","helicopter","kf21","boeing747"];
  grid.innerHTML = D.engineTypes.map((t, i) =>
    `<div class="exhibit"><span class="art">${photoImg(art[i], t.name + " 대표 기체 실사풍 이미지")}</span>
     <b>${mode === "child" ? t.childName : t.name}</b><span>${mode === "child"
       ? `쓰이는 곳: ${t.childWhere}<br>빠르기: ${t.childSpeed}<br>좋은 점: ${t.childGood}<br>아쉬운 점: ${t.childHard}`
       : `쓰이는 곳: ${t.where}<br>속도 영역: ${t.speed}<br>좋은 점: ${t.good}<br>아쉬운 점: ${t.hard}`}</span></div>`).join("");
}
function updateBypass() {
  const slider = $("#bypassSlider"); if (!slider) return;
  const bpr = +slider.value;
  $("#bypassLabel").textContent = mode === "child" ? (bpr < 3 ? "조금" : bpr < 8 ? "많이" : "아주 많이") : bpr.toFixed(1) + " : 1";
  const fanShare = Math.round(bpr / (bpr + 1) * 100);
  const eff = Math.min(98, Math.round(45 + bpr * 4.5));
  const noise = Math.max(8, Math.round(95 - bpr * 7));
  $("#bypassBars").innerHTML = (mode === "child" ? [
    ["큰 선풍기가 미는 공기", fanShare, "#22d3ee"],
    ["기름 아끼기", eff, "#3dff7a"],
    ["시끄러운 정도 (짧을수록 조용해요)", noise, "#ff7847"],
  ] : [
    ["팬으로 밀어내는 공기", fanShare, "#22d3ee"],
    ["추진 효율 (근사)", eff, "#3dff7a"],
    ["소음 (근사, 낮을수록 조용)", noise, "#ff7847"],
  ]).map(([label, v, color]) =>
    `<div class="force-row"><span>${label}</span><div class="force-track"><div class="force-fill" style="width:${v}%;background:${color}"></div></div><b>${mode === "child" ? "" : v + "%"}</b></div>`).join("");
  $("#bypassText").textContent = mode === "child"
    ? `공기 대부분은 큰 선풍기가 뒤로 밀고, 조금만 엔진 속에서 불타요. 선풍기가 클수록 조용하고 기름을 아껴요!`
    : `바이패스비 ${bpr.toFixed(1)}:1 — 팬 공기 ${fanShare}%가 코어를 우회합니다. ${bpr >= 8 ? "현대 대형 여객기급으로 효율과 소음이 좋습니다." : bpr >= 3 ? "중형 터보팬 수준입니다." : "전투기·초기 제트에 가까운 낮은 바이패스입니다. 고속에는 유리하지만 효율과 소음은 불리합니다."}`;
}
function updateThrust() {
  const slider = $("#throttleSlider"); if (!slider) return;
  const t = +slider.value;
  $("#throttleLabel").textContent = mode === "child" ? (t < 35 ? "약하게" : t < 75 ? "보통으로" : "세게") : t + "%";
  const thrustKn = Math.round(15 + 330 * Math.pow(t / 100, 1.35));
  const exhaust = Math.round(60 + 340 * (t / 100));
  $("#thrustText").textContent = mode === "child"
    ? `공기를 뒤로 세게 뿜을수록 비행기가 앞으로 세게 밀려요. 지금 힘은 코끼리 약 ${Math.max(1, Math.round(thrustKn / 50))}마리 무게를 들어 올리는 정도예요!`
    : `스로틀 ${t}% · 추력 약 ${thrustKn}kN (약 ${(thrustKn / 9.81).toFixed(1)}톤 무게에 해당하는 힘) · 배기 속도 약 ${exhaust}m/s (교육용 근사)`;
}
function renderEngineQuiz() {
  const box = $("#engineQuizBox"); if (!box) return;
  const qs = mode === "child" ? D.engineQuizChild : D.engineQuiz;
  if (engineQuizIndex >= qs.length) engineQuizIndex = 0;
  const q = qs[engineQuizIndex];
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

const ENGINE_STAGE_SPOTS = { intake:.06, fan:.15, compressor:.37, combustor:.55, turbine:.73, nozzle:.92 };
function drawEngineCutaway(now) {
  const cv = $("#engineCanvas"); if (!cv) return;
  const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, cy = H * .52;
  ctx.fillStyle = "#0a1f45"; ctx.fillRect(0, 0, W, H);
  drawPhotoCover(ctx, "engine-cutaway", W, H, .05);
  // fan rotation hint: translucent rotating sweep over the fan face (left)
  if (ctx.createConicGradient) {
    const fx = W * .145, fy = cy, fr = H * .34;
    const sweep = ctx.createConicGradient(reducedMotion ? 0 : now / 240, fx, fy);
    sweep.addColorStop(0, "rgba(160,230,255,.20)"); sweep.addColorStop(.12, "rgba(160,230,255,0)");
    sweep.addColorStop(.5, "rgba(160,230,255,.14)"); sweep.addColorStop(.62, "rgba(160,230,255,0)");
    sweep.addColorStop(1, "rgba(160,230,255,.20)");
    ctx.fillStyle = sweep;
    ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 7); ctx.fill();
  }
  // combustion glow pulse over the photo's hot core
  const flick = reducedMotion ? 0 : Math.sin(now / 70) * 12;
  const flame = ctx.createRadialGradient(W * .55, cy, 4, W * .55, cy, 120 + flick);
  flame.addColorStop(0, "rgba(255,224,150,.60)"); flame.addColorStop(.5, "rgba(255,130,30,.32)"); flame.addColorStop(1, "rgba(255,60,20,0)");
  ctx.fillStyle = flame;
  ctx.beginPath(); ctx.ellipse(W * .55, cy, 125 + flick, 82, 0, 0, 7); ctx.fill();
  // airflow particles: blue in, orange out, left -> right through the engine
  engineParticles.forEach(pt => {
    if (!reducedMotion) {
      pt.x += (pt.core ? 3.4 + Math.max(0, pt.x - W * .5) / 60 : 4.8) * (W / 760);
      if (pt.x > W + 12) { pt.x = -12; pt.y = 60 + Math.random() * 220; }
    }
    const heat = Math.min(1, Math.max(0, (pt.x - W * .42) / (W * .34)));
    const y = cy + (pt.y - 170) * (H / 340) * .78;
    ctx.strokeStyle = heat > .05 ? `rgba(255,${Math.round(205 - heat * 115)},60,.96)` : "rgba(140,225,255,.96)";
    ctx.lineWidth = pt.core ? 4 : 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(pt.x, y); ctx.lineTo(pt.x + 16 + heat * 18, y); ctx.stroke();
  });
  // spotlight: dim everything except the selected stage region + glowing ring
  const spotX = W * (ENGINE_STAGE_SPOTS[engineStageId] ?? .15);
  const spotR = engineStageId === "fan" ? H * .38 : H * .30;
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.ellipse(spotX, cy, spotR * .78, spotR, 0, 0, 7);
  ctx.fillStyle = "rgba(0,2,10,.46)";
  ctx.fill("evenodd");
  const pulse = reducedMotion ? 0 : Math.sin(now / 260) * 4;
  ctx.strokeStyle = engineStageId === "combustor" ? "#ffb03a" : "#38e1ff";
  ctx.lineWidth = 5;
  ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 22;
  ctx.beginPath(); ctx.ellipse(spotX, cy, spotR * .78 + pulse, spotR + pulse, 0, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
}
function drawBypass(now) {
  const cv = $("#bypassCanvas"); if (!cv) return;
  const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, cy = H / 2;
  const bpr = +($("#bypassSlider") ? $("#bypassSlider").value : 9);
  ctx.fillStyle = "#0a1f45"; ctx.fillRect(0, 0, W, H);
  drawPhotoCover(ctx, "engine-cutaway", W, H, .18);
  const fanR = 46 + bpr * 6.4;
  // translucent fan-size ring over photo intake showing relative fan diameter
  ctx.strokeStyle = "rgba(56,225,255,.95)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(W * .15, cy, fanR * .42, fanR, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = "rgba(56,225,255,.14)";
  ctx.beginPath(); ctx.ellipse(W * .15, cy, fanR * .42, fanR, 0, 0, 7); ctx.fill();
  const coreShare = 1 / (bpr + 1);
  for (let i = 0; i < 120; i++) {
    const seed = i * 61.7;
    const speed = 2.6 + (i % 5) * 0.35;
    const x = reducedMotion ? (seed % W) : (seed + now / 16 * speed) % (W + 30) - 15;
    const lane = ((i * 37) % 100) / 100;
    const isCore = lane < coreShare;
    let y;
    if (x < W * .15) y = cy + (lane - 0.5) * fanR * 1.9;
    else if (isCore) y = cy + (lane / Math.max(coreShare, 0.01) - 0.5) * 54;
    else y = cy + Math.sign(lane - 0.5 || 1) * (fanR * 0.78 + (lane - coreShare) * 56);
    ctx.strokeStyle = isCore && x > W * .5 ? "rgba(255,160,60,.95)" : "rgba(140,225,255,.92)";
    ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 14, y); ctx.stroke();
  }
}
function drawThrust(now) {
  const cv = $("#thrustCanvas"); if (!cv) return;
  const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, cy = H / 2;
  const t = +($("#throttleSlider") ? $("#throttleSlider").value : 35) / 100;
  ctx.fillStyle = "#0a1f45"; ctx.fillRect(0, 0, W, H);
  drawPhotoCover(ctx, "boeing747", W, H, .14);
  // exhaust particles streaming left from engine area, faster/longer with throttle
  for (let i = 0; i < 90; i++) {
    const life = reducedMotion ? (i % 20) / 20 : ((now / (950 - t * 650) + i / 90) % 1);
    const x = W * .62 - life * (170 + t * 360);
    const y = cy + 52 + Math.sin(i * 39.7) * (6 + life * 52);
    ctx.fillStyle = `rgba(255,${Math.round(215 - life * 135)},70,${(0.95 - life * 0.82) * (0.35 + t * 0.65)})`;
    ctx.beginPath(); ctx.arc(x, y, 2 + life * 8 * (0.4 + t), 0, 7); ctx.fill();
  }
  // thrust arrow to the right, length with throttle
  const arrowLen = 50 + t * 210, ax = W * .70, ay = 56;
  ctx.strokeStyle = "#3dff7a"; ctx.lineWidth = 8; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + arrowLen * .72, ay); ctx.stroke();
  ctx.fillStyle = "#3dff7a";
  ctx.beginPath(); ctx.moveTo(ax + arrowLen * .72 + 18, ay); ctx.lineTo(ax + arrowLen * .72 - 8, ay - 14); ctx.lineTo(ax + arrowLen * .72 - 8, ay + 14); ctx.closePath(); ctx.fill();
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
      <span class="hall-card-thumb">${photoImg(HALL_PHOTO[h.id], h.name + " 대표 실사풍 이미지")}</span>
      <span class="hall-card-text"><b>${i + 1}. ${h.name}</b><small>${h[mode]}</small></span>
      <span class="hall-card-meta">${done ? "스탬프 완료" : count + "화면"}</span>
    </button>`;
  }).join("") + `<button type="button" class="hall-card" data-hall-go="quiz">
      <span class="hall-card-thumb">${photoImg("concorde", "마무리 퀴즈 대표 실사풍 이미지")}</span>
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

function gotoStep(idOrIndex, opts) {
  opts = opts || {};
  const idx = typeof idOrIndex === "number" ? idOrIndex : stepIndexById.get(idOrIndex);
  if (idx === undefined || idx < 0 || idx >= STEPS.length) return;
  const stepChanged = idx !== currentStepIndex || opts.forceNarrationStop;
  if (stepChanged && opts.narration !== false) stopNarration();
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
  requestAnimationFrame(updateScrollJump);
  $("#progressText").textContent = `${idx + 1} / ${STEPS.length}`;
  const CHILD_TITLES = { "principle-lab":"바람 실험실", "principle-bernoulli":"좁은 곳에서는 공기가 빨라져요",
    "engine-cutaway":"엔진 속 보기", "engine-bypass":"큰 선풍기 엔진", "engine-thrust":"힘 체험",
    "exhibits-list":"비행기 목록", "exhibits-detail":"비행기 자세히 보기", "exhibits-size":"얼마나 클까요?",
    "systems-intro":"비행기를 돕는 장치들", "systems-detail":"장치를 눌러보세요" };
  $("#progressTitle").textContent = (mode === "child" && CHILD_TITLES[currentStepId]) || step.dataset.title || "";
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
      `<div class="stamp done big-stamp"><span><span class="e stamp-photo">${photoImg(HALL_PHOTO[hall.id], hall.name + " 실사풍 이미지")}</span>${hall.name}<br>스탬프 획득!</span></div>`;
  }
  if (currentStepId === "menu" || currentStepId === "final") { renderHallMenu(); renderStamps(); }
  if (currentStepId === "principle-lab" || currentStepId === "principle-bernoulli") {
    startLabAnimation();
    requestAnimationFrame(() => { drawLabFrame(performance.now()); drawVenturi(performance.now()); });
  }
  if (currentStepId.startsWith("engine-")) startEngineAnimation();
  let detailOpened = false;
  if (currentStepId === "exhibits-detail" && !$("#exhibitDetail").innerHTML) {
    // Landed here via Next without picking a card: show the first kiosk aircraft.
    const a = D.aircraft.find(x => x.id === "b747");
    if (a) { const keep = currentStepId; openExhibit(a.id); currentStepId = keep; detailOpened = true; }
  }
  if (!detailOpened && narrationEnabled && narrationUnlocked && opts.autoNarration !== false) {
    setTimeout(() => {
      if (STEPS[currentStepIndex] === step) speakCurrentStep();
    }, 90);
  }
}
function nextStep() {
  playUiSound("click");
  if (currentStepId === "final") { gotoStep("start"); return; }
  gotoStep(Math.min(STEPS.length - 1, currentStepIndex + 1));
}
function prevStep() { playUiSound("click"); gotoStep(Math.max(0, currentStepIndex - 1)); }

$("#navNext").addEventListener("click", nextStep);
$("#navPrev").addEventListener("click", prevStep);
$("#navMenu").addEventListener("click", () => { playUiSound("click"); gotoStep("menu"); });
$("#navHome").addEventListener("click", () => { playUiSound("click"); gotoStep("start"); });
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
  if (e.target.closest("input,select,textarea,canvas,.photo-puzzle,.hidden-stage,.maint-stage,.scroll-region,[data-no-swipe]")) {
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


// ---------- Floating scroll-to-top/bottom buttons ----------
// Shown only when the active step's content overflows its scroll container
// (puzzle screens on iPad/phone especially, where drag pieces make ordinary
// swipe-scrolling hard to start).
function activeScrollContainer() {
  const step = document.querySelector(".step.active");
  if (!step) return null;
  const body = step.querySelector(".step-body");
  const candidates = [body, ...step.querySelectorAll(".scroll-region")]
    .filter(el => el && el.scrollHeight - el.clientHeight > 24);
  if (!candidates.length) return null;
  // The inner grid (exhibit/engine lists) usually holds far more overflow
  // than the step body; scroll whichever one actually needs it most.
  return candidates.sort((x, y) =>
    (y.scrollHeight - y.clientHeight) - (x.scrollHeight - x.clientHeight))[0];
}
function updateScrollJump() {
  const wrap = $("#scrollJump"), topBtn = $("#scrollTopBtn"), bottomBtn = $("#scrollBottomBtn");
  const nav = $("#bottomNav");
  if (nav) document.documentElement.style.setProperty("--nav-h", nav.offsetHeight + "px");
  if (!wrap || !topBtn || !bottomBtn) return;
  const box = activeScrollContainer();
  wrap.hidden = !box;
  document.body.classList.toggle("has-scroll-jump", !!box);
  if (!box) return;
  const max = box.scrollHeight - box.clientHeight;
  topBtn.disabled = box.scrollTop <= 4;
  bottomBtn.disabled = box.scrollTop >= max - 4;
}
function scrollActiveStep(toBottom) {
  const box = activeScrollContainer();
  if (!box) return;
  const top = toBottom ? box.scrollHeight : 0;
  if (box.scrollTo) box.scrollTo({ top, behavior: reducedMotion ? "auto" : "smooth" });
  else box.scrollTop = top;
  setTimeout(updateScrollJump, reducedMotion ? 30 : 420);
}
$("#scrollTopBtn").addEventListener("click", () => scrollActiveStep(false));
$("#scrollBottomBtn").addEventListener("click", () => scrollActiveStep(true));
$$(".step-body, .scroll-region").forEach(el =>
  el.addEventListener("scroll", () => {
    if (el.closest(".step.active")) requestAnimationFrame(updateScrollJump);
  }, { passive: true }));
window.addEventListener("resize", () => requestAnimationFrame(updateScrollJump));
window.addEventListener("orientationchange", () => setTimeout(updateScrollJump, 80));
if (window.visualViewport) window.visualViewport.addEventListener("resize", () =>
  requestAnimationFrame(updateScrollJump));
// Content rendered after navigation (exhibit detail, puzzle rebuild, stamps)
// can change overflow without a step change.
let scrollJumpTimer = 0;
new MutationObserver(() => {
  clearTimeout(scrollJumpTimer);
  scrollJumpTimer = setTimeout(updateScrollJump, 60);
}).observe($("#stage"), { childList: true, subtree: true });

// ---------- Init ----------
renderStamps();
applyMode();
showSystem("atc");
renderAtc();
initPhotoPuzzles();
setupHidden();
renderHallMenu();
initNarrationControls();
const hashStep = (location.hash || "").replace("#", "");
gotoStep(stepIndexById.has(hashStep) ? hashStep : (stepIndexById.has(store.step) ? store.step : "start"), { autoNarration: false, forceNarrationStop: true });
// First screen is up; now fetch the photo data files in the background.
startLazyPhotoLoading();
