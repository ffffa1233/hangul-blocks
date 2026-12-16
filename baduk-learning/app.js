(function () {
  "use strict";
  const E = window.BadukEngine;
  const D = window.BadukData;
  const P = window.BadukProblems;
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const LEVEL_NAMES = D.levels.map((l) => l.name);

  // ---------- persisted progress ----------
  const STORE_KEY = "baduk-learning:v1";
  let store = { lessons: {}, problems: {} };
  try {
    const parsed = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    const isRecord = (v) => v && typeof v === "object" && !Array.isArray(v);
    if (isRecord(parsed)) {
      store = {
        lessons: isRecord(parsed.lessons) ? parsed.lessons : {},
        problems: isRecord(parsed.problems) ? parsed.problems : {},
      };
    }
  } catch { /* ignore */ }
  const saveStore = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* ignore */ } };
  // Only ids that exist in the current bank (generated g<level>-<cat>-<0..49>
  // plus handcrafted p01..p18), so stale/corrupt records cannot inflate counts.
  const solvedProblemCount = () => Object.keys(store.problems).filter((id) =>
    store.problems[id] &&
    (/^g[0-4]-[0-9]-(?:[0-9]|[1-4][0-9])$/.test(id) || /^p(?:0[1-9]|1[0-8])$/.test(id))).length;

  function updateHeroStats() {
    const totalLessons = D.levels.reduce((n, l) => n + l.lessons.length, 0);
    const doneLessons = D.levels.reduce((n, level) =>
      n + level.lessons.filter((_, i) => store.lessons[`${level.id}-${i}`]).length, 0);
    const totalProblems = P.counts().reduce((a, b) => a + b, 0);
    const solved = solvedProblemCount();
    $("#statLessons").textContent = `학습 ${doneLessons}/${totalLessons}`;
    $("#statProblems").textContent = `문제 ${solved}/${totalProblems}`;
    const pct = totalLessons ? Math.round(doneLessons / totalLessons * 100) : 0;
    $("#learnProgressText").textContent = `${pct}% (${doneLessons}/${totalLessons})`;
    $("#learnProgressBar").style.width = `${pct}%`;
  }

  // ---------- tabs ----------
  function switchTab(name) {
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === `panel-${name}`));
    if (name === "play") drawGame();
    if (name === "problems") {
      if (problemGame) drawProblem();
      else {
        // First visit generates the level's 500 problems on-device; keep it
        // off the initial page load so the learn tab paints immediately.
        $("#problemProgress").textContent = "문제를 불러오는 중…";
        setTimeout(loadProblem, 30);
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  document.querySelectorAll(".tab").forEach((t) =>
    t.addEventListener("click", () => switchTab(t.dataset.tab)));

  // ---------- curriculum ----------
  function renderLevels() {
    $("#levels").innerHTML = D.levels.map((level, li) => `
      <section class="level">
        <div class="level-head">
          <div>
            <div class="rank">${esc(level.rank)} · AI 난이도 ${esc(level.name)} · ${level.boardSize}줄 추천</div>
            <h2>${li + 1}단계 · ${esc(level.name)}</h2>
          </div>
          <button type="button" class="primary" data-start-game="${li}">${esc(level.name)} 단계로 대국하기</button>
        </div>
        <p class="level-goal">목표: ${esc(level.goal)}</p>
        ${level.lessons.map((lesson, i) => {
          const key = `${level.id}-${i}`;
          return `
          <details class="lesson" ${li === 0 && i === 0 ? "open" : ""}>
            <summary>${i + 1}. ${esc(lesson.title)}</summary>
            <p class="body">${esc(lesson.body)}</p>
            <ul>${lesson.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
            <div class="term-tags">${lesson.terms.map((t) => `<span>${esc(t)}</span>`).join("")}</div>
            <label class="done-label">
              <input type="checkbox" data-lesson="${key}" ${store.lessons[key] ? "checked" : ""} />
              이 레슨을 이해했어요
            </label>
          </details>`;
        }).join("")}
      </section>`).join("");

    document.querySelectorAll("[data-lesson]").forEach((box) =>
      box.addEventListener("change", () => {
        store.lessons[box.dataset.lesson] = box.checked;
        saveStore(); updateHeroStats();
      }));
    document.querySelectorAll("[data-start-game]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const level = D.levels[Number(btn.dataset.startGame)];
        $("#difficulty").value = String(level.difficulty);
        $("#boardSize").value = String(level.boardSize);
        newGame();
        switchTab("play");
      }));
  }

  // ---------- glossary ----------
  let glossaryLevel = -1;
  function renderGlossaryFilters() {
    const filters = [["전체", -1], ...LEVEL_NAMES.map((n, i) => [n, i])];
    $("#glossaryFilters").innerHTML = filters.map(([label, value]) =>
      `<button type="button" class="chip ${glossaryLevel === value ? "active" : ""}" data-glevel="${value}">${label}</button>`).join("");
    document.querySelectorAll("[data-glevel]").forEach((chip) =>
      chip.addEventListener("click", () => {
        glossaryLevel = Number(chip.dataset.glevel);
        renderGlossaryFilters(); renderGlossary();
      }));
  }
  function renderGlossary() {
    const q = $("#glossarySearch").value.trim().toLowerCase();
    const items = D.glossary.filter((g) =>
      (glossaryLevel < 0 || g.level === glossaryLevel) &&
      (!q || `${g.term} ${g.category} ${g.definition}`.toLowerCase().includes(q)));
    $("#glossaryCount").textContent = `${items.length}개 용어`;
    $("#glossaryList").innerHTML = items.length ? items.map((g) => `
      <article class="term-card">
        <h3>${esc(g.term)}</h3>
        <div class="meta">${LEVEL_NAMES[g.level]} · ${esc(g.category)}</div>
        <p>${esc(g.definition)}</p>
      </article>`).join("")
      : `<p class="hint">검색 결과가 없습니다.</p>`;
  }
  $("#glossarySearch").addEventListener("input", renderGlossary);

  // ---------- idioms ----------
  function renderIdioms() {
    const q = $("#idiomSearch").value.trim().toLowerCase();
    const items = D.idioms.filter((i) =>
      !q || `${i.term} ${i.goMeaning} ${i.everyday}`.toLowerCase().includes(q));
    $("#idiomList").innerHTML = items.length ? items.map((i) => `
      <article class="term-card">
        <h3>${esc(i.term)}</h3>
        <p><strong>바둑에서는</strong> ${esc(i.goMeaning)}</p>
        <p><strong>일상에서는</strong> ${esc(i.everyday)}</p>
      </article>`).join("")
      : `<p class="hint">검색 결과가 없습니다.</p>`;
  }
  $("#idiomSearch").addEventListener("input", renderIdioms);

  // ---------- board drawing ----------
  const HOSHI = {
    9: [[2,2],[6,2],[2,6],[6,6],[4,4]],
    13: [[3,3],[9,3],[3,9],[9,9],[6,6]],
    19: [[3,3],[9,3],[15,3],[3,9],[9,9],[15,9],[3,15],[9,15],[15,15]],
  };
  function boardGeometry(canvas, size) {
    const cssSize = canvas.clientWidth || 320;
    const pad = Math.max(24, cssSize * 0.065);
    const cell = (cssSize - pad * 2) / (size - 1);
    return { cssSize, pad, cell };
  }
  function drawBoard(canvas, game, opts) {
    opts = opts || {};
    if (!canvas.clientWidth) return;
    const dpr = window.devicePixelRatio || 1;
    const { cssSize, pad, cell } = boardGeometry(canvas, game.size);
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const size = game.size;
    const px = (x) => pad + x * cell;
    const py = (y) => pad + y * cell;

    const wood = ctx.createLinearGradient(0, 0, cssSize, cssSize);
    wood.addColorStop(0, "#e8c07a");
    wood.addColorStop(0.5, "#deb06a");
    wood.addColorStop(1, "#d29f52");
    ctx.fillStyle = wood;
    ctx.fillRect(0, 0, cssSize, cssSize);

    ctx.strokeStyle = "rgba(70,45,15,.85)";
    ctx.lineWidth = 1;
    for (let i = 0; i < size; i++) {
      ctx.beginPath(); ctx.moveTo(px(0), py(i)); ctx.lineTo(px(size - 1), py(i)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px(i), py(0)); ctx.lineTo(px(i), py(size - 1)); ctx.stroke();
    }
    ctx.fillStyle = "rgba(70,45,15,.9)";
    for (const [hx, hy] of HOSHI[size] || []) {
      ctx.beginPath(); ctx.arc(px(hx), py(hy), Math.max(2.5, cell * 0.09), 0, Math.PI * 2); ctx.fill();
    }
    // coordinates
    ctx.fillStyle = "rgba(70,45,15,.95)";
    ctx.font = `600 ${Math.max(10, cell * 0.34)}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let i = 0; i < size; i++) {
      const letter = E.coordName(size, i, 0).replace(/[0-9]/g, "");
      ctx.fillText(letter, px(i), pad * 0.42);
      ctx.fillText(letter, px(i), cssSize - pad * 0.42);
      ctx.fillText(String(size - i), pad * 0.42, py(i));
      ctx.fillText(String(size - i), cssSize - pad * 0.42, py(i));
    }
    // hint area
    if (opts.hintPoint) {
      ctx.beginPath();
      ctx.arc(px(opts.hintPoint[0]), py(opts.hintPoint[1]), cell * 1.45, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(185,28,28,.16)";
      ctx.fill();
      ctx.strokeStyle = "rgba(185,28,28,.55)";
      ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
    }
    // stones
    const r = cell * 0.47;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const v = game.board[E.idx(size, x, y)];
        if (!v) continue;
        const cx = px(x), cy = py(y);
        ctx.beginPath();
        ctx.arc(cx + r * 0.07, cy + r * 0.1, r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fill();
        const grad = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.15, cx, cy, r);
        if (v === E.BLACK) { grad.addColorStop(0, "#6b6b72"); grad.addColorStop(0.45, "#26262b"); grad.addColorStop(1, "#0c0c0f"); }
        else { grad.addColorStop(0, "#ffffff"); grad.addColorStop(0.6, "#f1ead9"); grad.addColorStop(1, "#cbbfa3"); }
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = grad; ctx.fill();
        ctx.strokeStyle = v === E.BLACK ? "rgba(0,0,0,.6)" : "rgba(120,100,70,.55)";
        ctx.stroke();
      }
    }
    // last move marker
    const last = opts.lastMove || game.lastMove;
    if (last && !last.pass && last.x != null) {
      ctx.beginPath();
      ctx.arc(px(last.x), py(last.y), r * 0.42, 0, Math.PI * 2);
      ctx.strokeStyle = last.color === E.BLACK ? "#fbbf24" : "#b91c1c";
      ctx.lineWidth = Math.max(2, cell * 0.07);
      ctx.stroke();
    }
    // wrong-answer marker
    if (opts.wrongPoint) {
      const [wx, wy] = opts.wrongPoint, s = cell * 0.3;
      ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = Math.max(2.5, cell * 0.09);
      ctx.beginPath();
      ctx.moveTo(px(wx) - s, py(wy) - s); ctx.lineTo(px(wx) + s, py(wy) + s);
      ctx.moveTo(px(wx) + s, py(wy) - s); ctx.lineTo(px(wx) - s, py(wy) + s);
      ctx.stroke();
    }
    // hover ghost
    if (opts.hover && game.board[E.idx(size, opts.hover[0], opts.hover[1])] === E.EMPTY) {
      ctx.beginPath();
      ctx.arc(px(opts.hover[0]), py(opts.hover[1]), r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(20,20,25,.45)"; ctx.fill();
    }
  }
  function eventPoint(canvas, size, event) {
    const rect = canvas.getBoundingClientRect();
    const cssSize = rect.width;
    const pad = Math.max(24, cssSize * 0.065);
    const cell = (cssSize - pad * 2) / (size - 1);
    const x = Math.round(((event.clientX - rect.left) - pad) / cell);
    const y = Math.round(((event.clientY - rect.top) - pad) / cell);
    if (!E.inBoard(size, x, y)) return null;
    // Always take the nearest intersection: on a 19-line board on a phone
    // the cell is ~16px, and rejecting taps near a cell corner (midway
    // between four intersections) made accurate taps do nothing.
    return [x, y];
  }

  // ---------- game ----------
  let game = null;
  let gameHistory = []; // previous states for undo
  let aiThinking = false;
  let hoverPoint = null;

  function difficultyOptions() {
    $("#difficulty").innerHTML = D.levels.map((l) =>
      `<option value="${l.difficulty}">${l.name} (${l.rank})</option>`).join("");
  }
  function setStatus(text, kind) {
    const el = $("#gameStatus");
    el.textContent = text;
    el.className = `status ${kind || ""}`;
  }
  function drawGame() {
    if (!game) return;
    drawBoard($("#gameBoard"), game, { hover: aiThinking || game.over ? null : hoverPoint });
    $("#capturedBlack").textContent = game.capturedBy[E.BLACK];
    $("#capturedWhite").textContent = game.capturedBy[E.WHITE];
    $("#moveCount").textContent = `${game.moveNumber}수`;
    const items = [];
    for (let i = 0; i < game.history.length; i += 2) {
      const fmt = (h) => !h ? "" : h.pass ? "패스" : E.coordName(game.size, h.x, h.y) + (h.captured ? ` (${h.captured}점 잡음)` : "");
      items.push(`<li>흑 ${esc(fmt(game.history[i]))}${game.history[i + 1] ? ` · 백 ${esc(fmt(game.history[i + 1]))}` : ""}</li>`);
    }
    $("#moveList").innerHTML = items.join("");
    const list = $("#moveList");
    list.scrollTop = list.scrollHeight;
    $("#passBtn").disabled = aiThinking || game.over;
    $("#resignBtn").disabled = aiThinking || game.over;
    $("#undoBtn").disabled = aiThinking || gameHistory.length === 0;
  }
  function endMessage() {
    if (game.resignedBy) {
      return game.resignedBy === E.BLACK ? "기권했습니다. 백(AI) 승리입니다." : "백(AI)이 기권했습니다. 흑 승리입니다!";
    }
    const s = E.score(game);
    const winner = s.winner === E.BLACK ? "흑 승리" : s.winner === E.WHITE ? "백(AI) 승리" : "무승부";
    return `대국 종료 — 흑 ${s.black}집, 백 ${s.white}집 + 덤 ${s.komi}집. ${winner} (${Math.abs(s.diff).toFixed(1)}집 차, 간이 계가)`;
  }
  function newGame() {
    const size = Number($("#boardSize").value || 9);
    game = E.createGame(size, 6.5);
    gameHistory = [];
    aiThinking = false;
    hoverPoint = null;
    setStatus(`${LEVEL_NAMES[Number($("#difficulty").value)]} 단계 AI와 ${size}줄 대국을 시작합니다. 흑 차례입니다.`);
    drawGame();
  }
  function aiTurn() {
    if (!game || game.over) { drawGame(); return; }
    aiThinking = true;
    setStatus("백(AI)이 생각 중입니다…");
    drawGame();
    const scheduledGame = game;
    setTimeout(() => {
      // A new game may have started while the AI was "thinking" (the new
      // game button is not disabled); never apply the reply to that game.
      if (game !== scheduledGame) return;
      const level = Number($("#difficulty").value);
      const move = E.chooseMove(game, E.WHITE, level);
      gameHistory.push(game);
      const r = E.applyMove(game, E.WHITE, move.pass ? { pass: true } : move);
      aiThinking = false;
      if (r.ok) {
        game = r.game;
        if (game.over) setStatus(endMessage(), game.resignedBy === E.WHITE || E.score(game).winner === E.BLACK ? "good" : "");
        else if (move.pass) setStatus("백(AI)이 패스했습니다. 흑 차례입니다.");
        else setStatus(`백이 ${E.coordName(game.size, move.x, move.y)}에 뒀습니다${r.captured ? ` (흑 ${r.captured}점 잡음)` : ""}. 흑 차례입니다.`);
      } else {
        setStatus("백(AI)이 둘 곳을 찾지 못했습니다. 흑 차례입니다.");
      }
      drawGame();
    }, 320);
  }
  function userMove(move) {
    if (!game || game.over || aiThinking) return;
    const r = E.applyMove(game, E.BLACK, move);
    if (!r.ok) {
      const reasons = {
        occupied: "이미 돌이 있는 자리입니다.",
        suicide: "자충수라 둘 수 없습니다. 상대 돌을 잡는 수인지 확인하세요.",
        ko: "패입니다. 곧바로 되따낼 수 없으니 다른 곳에 먼저 두세요.",
        out: "바둑판 밖입니다.",
        over: "이미 끝난 대국입니다.",
        turn: "지금은 흑 차례가 아닙니다.",
      };
      setStatus(reasons[r.reason] || "둘 수 없는 자리입니다.", "bad");
      return;
    }
    gameHistory.push(game);
    game = r.game;
    hoverPoint = null;
    if (game.over) { setStatus(endMessage()); drawGame(); return; }
    if (move.pass) setStatus("패스했습니다.");
    else if (r.captured) setStatus(`백 ${r.captured}점을 잡았습니다!`);
    drawGame();
    aiTurn();
  }

  $("#gameBoard").addEventListener("click", (event) => {
    if (!game) return;
    const point = eventPoint($("#gameBoard"), game.size, event);
    if (point) userMove({ x: point[0], y: point[1] });
  });
  $("#gameBoard").addEventListener("mousemove", (event) => {
    if (!game || aiThinking || game.over) return;
    const point = eventPoint($("#gameBoard"), game.size, event);
    const changed = JSON.stringify(point) !== JSON.stringify(hoverPoint);
    hoverPoint = point;
    if (changed) drawGame();
  });
  $("#gameBoard").addEventListener("mouseleave", () => { hoverPoint = null; drawGame(); });
  $("#newGameBtn").addEventListener("click", newGame);
  $("#boardSize").addEventListener("change", newGame);
  $("#difficulty").addEventListener("change", () => {
    setStatus(`AI 난이도를 ${LEVEL_NAMES[Number($("#difficulty").value)]} 단계로 바꿨습니다. 다음 수부터 적용됩니다.`);
  });
  $("#passBtn").addEventListener("click", () => userMove({ pass: true }));
  $("#resignBtn").addEventListener("click", () => {
    if (!game || game.over || aiThinking) return;
    gameHistory.push(game);
    game = E.resign(game, E.BLACK);
    setStatus(endMessage(), "bad");
    drawGame();
  });
  $("#undoBtn").addEventListener("click", () => {
    if (aiThinking || !gameHistory.length) return;
    // Undo the AI reply and the user's move (two plies) when possible.
    game = gameHistory.pop();
    if (game.turn === E.WHITE && gameHistory.length) game = gameHistory.pop();
    setStatus("무르기 완료. 흑 차례입니다.");
    drawGame();
  });
  $("#scoreBtn").addEventListener("click", () => {
    if (!game) return;
    const s = E.score(game);
    const lead = s.diff > 0 ? `흑이 ${s.diff.toFixed(1)}집 앞섬` : s.diff < 0 ? `백이 ${Math.abs(s.diff).toFixed(1)}집 앞섬` : "동점";
    setStatus(`간이 형세: 흑 ${s.black}집, 백 ${s.white}집 + 덤 ${s.komi}집 → ${lead}. (죽은 돌은 자동 제거되지 않습니다)`);
  });

  // ---------- problems ----------
  // Bank is generated lazily per level (500 generated + handcrafted each).
  let problemLevel = 0;
  let problemCategory = "";
  let problemIndex = 0;
  let problemGame = null;
  let problemSolvedNow = false;
  let problemHintShown = false;
  let wrongPoint = null;

  const levelBank = () => P.generateLevel(problemLevel);
  function filteredProblems() {
    const bank = levelBank();
    return problemCategory ? bank.filter((p) => p.category === problemCategory) : bank;
  }
  function currentProblem() {
    const list = filteredProblems();
    return list[((problemIndex % list.length) + list.length) % list.length];
  }
  function renderProblemFilters() {
    const counts = P.counts();
    $("#problemFilters").innerHTML = LEVEL_NAMES.map((label, value) =>
      `<button type="button" class="chip ${problemLevel === value ? "active" : ""}" data-plevel="${value}">${label} ${counts[value]}</button>`).join("");
    document.querySelectorAll("[data-plevel]").forEach((chip) =>
      chip.addEventListener("click", () => {
        problemLevel = Number(chip.dataset.plevel);
        problemCategory = "";
        problemIndex = 0;
        if (P.isLevelCached(problemLevel)) {
          renderProblemFilters();
          loadProblem();
        } else {
          // First visit to a level generates its 500 problems on-device.
          $("#problemProgress").textContent = "문제를 불러오는 중…";
          setTimeout(() => { renderProblemFilters(); loadProblem(); }, 30);
        }
      }));
    const bank = levelBank();
    const byCategory = new Map();
    for (const p of bank) byCategory.set(p.category, (byCategory.get(p.category) || 0) + 1);
    $("#problemCategory").innerHTML =
      `<option value="">전체 분류 (${bank.length})</option>` +
      [...byCategory.entries()].map(([name, n]) =>
        `<option value="${esc(name)}" ${problemCategory === name ? "selected" : ""}>${esc(name)} (${n})</option>`).join("");
    const solvedInLevel = bank.filter((p) => store.problems[p.id]).length;
    const totalProblems = counts.reduce((a, b) => a + b, 0);
    const solvedTotal = solvedProblemCount();
    $("#problemProgress").textContent =
      `${LEVEL_NAMES[problemLevel]} 푼 문제 ${solvedInLevel}/${bank.length} · 전체 ${solvedTotal}/${totalProblems}`;
  }
  function problemHeader(p) {
    const list = filteredProblems();
    const pos = list.indexOf(p) + 1;
    const where = problemCategory ? ` · ${problemCategory} ${pos}/${list.length}` : "";
    return `${LEVEL_NAMES[p.level]} · ${p.category} · ${p.numberInLevel}/${levelBank().length}번${where}` +
      (store.problems[p.id] ? " · 풀었던 문제" : "");
  }
  function loadProblem() {
    const p = currentProblem();
    problemGame = E.createGame(p.size);
    for (const [x, y] of p.black) problemGame.board[E.idx(p.size, x, y)] = E.BLACK;
    for (const [x, y] of p.white) problemGame.board[E.idx(p.size, x, y)] = E.WHITE;
    problemGame.turn = p.toMove || E.BLACK;
    problemSolvedNow = false;
    problemHintShown = false;
    wrongPoint = null;
    $("#problemLevel").textContent = problemHeader(p);
    $("#problemTitle").textContent = p.title;
    $("#problemPrompt").textContent = p.prompt;
    const fb = $("#problemFeedback");
    fb.textContent = `${p.toMove === E.WHITE ? "백" : "흑"} 차례입니다. 둘 자리를 눌러 보세요.`;
    fb.className = "status";
    $("#problemHint").hidden = true;
    $("#problemHint").textContent = `힌트: ${p.hint}`;
    $("#problemExplanation").hidden = true;
    $("#problemExplanation").textContent = p.explanation;
    const jump = $("#problemJump");
    jump.max = String(filteredProblems().length);
    jump.placeholder = `1~${filteredProblems().length}`;
    drawProblem();
    renderProblemFilters();
    updateHeroStats();
  }
  function drawProblem() {
    if (!problemGame) return;
    const p = currentProblem();
    drawBoard($("#problemBoard"), problemGame, {
      hintPoint: problemHintShown && !problemSolvedNow ? p.answers[0] : null,
      wrongPoint,
      lastMove: problemSolvedNow ? problemGame.lastMove : null,
    });
  }
  $("#problemBoard").addEventListener("click", (event) => {
    if (!problemGame || problemSolvedNow) return;
    const p = currentProblem();
    const mover = p.toMove || E.BLACK;
    const point = eventPoint($("#problemBoard"), p.size, event);
    if (!point) return;
    const [x, y] = point;
    // Listed answers plus any move achieving the same verified effect
    // (e.g. chasing a ladder in the other direction) count as correct.
    const isAnswer = P.isCorrectMove(p, x, y);
    const fb = $("#problemFeedback");
    if (isAnswer) {
      const r = E.applyMove(problemGame, mover, { x, y });
      if (r.ok) problemGame = r.game;
      problemSolvedNow = true;
      wrongPoint = null;
      store.problems[p.id] = true;
      saveStore();
      fb.textContent = `정답입니다! ${E.coordName(p.size, x, y)}${r.ok && r.captured ? ` — ${mover === E.BLACK ? "백" : "흑"} ${r.captured}점을 잡았습니다.` : ""}`;
      fb.className = "status good";
      $("#problemExplanation").hidden = false;
      $("#problemLevel").textContent = problemHeader(p) + " · 해결 완료";
    } else {
      wrongPoint = point;
      const probe = E.applyMove(problemGame, mover, { x, y });
      fb.textContent = !probe.ok
        ? (probe.reason === "occupied" ? "이미 돌이 있는 자리입니다." :
           probe.reason === "suicide" ? "그 자리는 자충수라 둘 수 없습니다." :
           probe.reason === "ko" ? "패라서 지금은 둘 수 없습니다." : "둘 수 없는 자리입니다.")
        : "아쉽습니다. 그 수는 정답이 아닙니다. 다시 생각해 보세요.";
      fb.className = "status bad";
    }
    drawProblem();
    updateHeroStats();
  });
  $("#hintBtn").addEventListener("click", () => {
    problemHintShown = true;
    $("#problemHint").hidden = false;
    drawProblem();
  });
  $("#retryBtn").addEventListener("click", loadProblem);
  $("#prevProblemBtn").addEventListener("click", () => {
    const list = filteredProblems();
    problemIndex = (problemIndex - 1 + list.length) % list.length;
    loadProblem();
  });
  $("#nextProblemBtn").addEventListener("click", () => {
    // Prefer the next unsolved problem in the current filter.
    const list = filteredProblems();
    let next = (problemIndex + 1) % list.length;
    for (let step = 1; step <= list.length; step++) {
      const candidate = (problemIndex + step) % list.length;
      if (!store.problems[list[candidate].id]) { next = candidate; break; }
    }
    problemIndex = next;
    loadProblem();
  });
  $("#randomProblemBtn").addEventListener("click", () => {
    const list = filteredProblems();
    const unsolved = list.map((p, i) => i).filter((i) => !store.problems[list[i].id]);
    const pool = unsolved.length ? unsolved : list.map((p, i) => i);
    let next = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && next === problemIndex) {
      next = pool[(pool.indexOf(next) + 1) % pool.length];
    }
    problemIndex = next;
    loadProblem();
  });
  $("#problemCategory").addEventListener("change", (event) => {
    problemCategory = event.target.value;
    problemIndex = 0;
    loadProblem();
  });
  function jumpToProblem() {
    const list = filteredProblems();
    const n = Number($("#problemJump").value);
    if (!Number.isInteger(n) || n < 1 || n > list.length) {
      const fb = $("#problemFeedback");
      fb.textContent = `1부터 ${list.length} 사이의 번호를 입력하세요.`;
      fb.className = "status bad";
      return;
    }
    problemIndex = n - 1;
    loadProblem();
  }
  $("#jumpProblemBtn").addEventListener("click", jumpToProblem);
  $("#problemJump").addEventListener("keydown", (event) => {
    if (event.key === "Enter") jumpToProblem();
  });

  window.addEventListener("resize", () => { drawGame(); drawProblem(); });

  // ---------- init ----------
  difficultyOptions();
  $("#difficulty").value = "0";
  $("#boardSize").value = "9";
  renderLevels();
  renderGlossaryFilters();
  renderGlossary();
  renderIdioms();
  // Problems are generated lazily on the first visit to the problems tab
  // (see switchTab), not during initial page load.
  newGame();
  updateHeroStats();
})();
