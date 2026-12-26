import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { LABS, CATEGORIES, labById, defaultParams, createSimulation } from './labs.js?v=physics2-20261226';

window.__physicsBooted = true;
const $ = (id) => document.getElementById(id);
const listView = $('listView'), labView = $('labView');
let renderer, scene, camera;

// ── 테마 ──
const themeBtn = $('themeBtn');
function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  themeBtn.textContent = dark ? '밝게' : '어둡게';
  try { localStorage.setItem('physics-lab-theme', dark ? 'dark' : 'light'); } catch (e) { /* 무시 */ }
  if (scene) scene.background = new THREE.Color(dark ? 0x232a33 : 0xdfe8ee);
}
themeBtn.addEventListener('click', () => setTheme(document.documentElement.dataset.theme !== 'dark'));
let savedTheme = null;
try { savedTheme = localStorage.getItem('physics-lab-theme'); } catch (e) { /* 무시 */ }
setTheme(savedTheme ? savedTheme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches);

// ── 목록 ──
let activeCat = '전체';
const catTabs = $('catTabs');
for (const cat of ['전체', ...CATEGORIES]) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = cat;
  b.setAttribute('aria-pressed', cat === activeCat ? 'true' : 'false');
  b.addEventListener('click', () => { activeCat = cat; renderList(); });
  catTabs.appendChild(b);
}
$('searchInput').addEventListener('input', renderList);

function renderList() {
  for (const b of catTabs.children) b.setAttribute('aria-pressed', b.textContent === activeCat ? 'true' : 'false');
  const q = $('searchInput').value.trim().replace(/\s+/g, '');
  const match = (lab) => {
    if (activeCat !== '전체' && lab.cat !== activeCat) return false;
    if (!q) return true;
    const hay = (lab.title + lab.sub + lab.goal + lab.cat).replace(/\s+/g, '');
    return hay.includes(q);
  };
  const wrap = $('labList');
  wrap.innerHTML = '';
  let shown = 0;
  for (const cat of CATEGORIES) {
    const labs = LABS.filter(l => l.cat === cat && match(l));
    if (!labs.length) continue;
    shown += labs.length;
    const sec = document.createElement('section');
    sec.className = 'cat-section';
    sec.innerHTML = `<h2>${cat} <span class="cat-count">${labs.length}개</span></h2>`;
    const grid = document.createElement('div');
    grid.className = 'lab-grid';
    for (const lab of labs) {
      const card = document.createElement('button');
      card.type = 'button'; card.className = 'lab-card';
      card.innerHTML = `<span class="no">실험 ${lab.no}</span><span class="title">${lab.title}</span><span class="sub">${lab.sub}</span>`;
      card.addEventListener('click', () => openLab(lab.id));
      grid.appendChild(card);
    }
    sec.appendChild(grid);
    wrap.appendChild(sec);
  }
  $('emptyNote').hidden = shown > 0;
}

// ── 3D 장면 ──
const stage = $('stage');
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
} catch (e) {
  renderer = null;
}
if (!renderer) {
  stage.innerHTML = '<p style="padding:20px">이 기기에서는 3D를 표시할 수 없어요. 아래 설명과 측정값은 그대로 볼 수 있어요.</p>';
} else {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  scene.background = new THREE.Color(document.documentElement.dataset.theme === 'dark' ? 0x232a33 : 0xdfe8ee);
  camera = new THREE.PerspectiveCamera(45, 1.4, 0.1, 200);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a5f, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.9);
  sun.position.set(9, 15, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -14; sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14;
  scene.add(sun);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 40),
    new THREE.MeshStandardMaterial({ color: 0xcbbfa5, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const grid = new THREE.GridHelper(40, 40, 0x9a8f76, 0xb5a98d);
  grid.position.y = 0.01;
  grid.material.transparent = true; grid.material.opacity = 0.4;
  scene.add(grid);
}

// 카메라 궤도 (드래그 회전, 휠 줌)
const orbit = { az: 0.6, pol: 1.08, dist: 15, target: new THREE.Vector3(0, 1.6, 0) };
function applyCamera() {
  if (!camera) return;
  const sp = Math.sin(orbit.pol), cp = Math.cos(orbit.pol);
  camera.position.set(
    orbit.target.x + orbit.dist * sp * Math.sin(orbit.az),
    orbit.target.y + orbit.dist * cp,
    orbit.target.z + orbit.dist * sp * Math.cos(orbit.az));
  camera.lookAt(orbit.target);
}
if (renderer) {
  let dragging = null;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => { dragging = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    orbit.az -= (e.clientX - dragging.x) * 0.006;
    orbit.pol = Math.max(0.15, Math.min(1.5, orbit.pol - (e.clientY - dragging.y) * 0.006));
    dragging = { x: e.clientX, y: e.clientY };
    applyCamera();
  });
  el.addEventListener('pointerup', () => { dragging = null; });
  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    orbit.dist = Math.max(6, Math.min(34, orbit.dist + e.deltaY * 0.02));
    applyCamera();
  }, { passive: false });
}
function resizeStage() {
  if (!renderer) return;
  const w = stage.clientWidth, h = stage.clientHeight;
  if (w > 0 && h > 0) {
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
}
window.addEventListener('resize', resizeStage);

// ── 시뮬레이션 객체 → 메시 ──
let worldGroup = null;
let meshPairs = [];   // {item, mesh, baseSize}
let linePairs = [];   // {line, obj}

let glowTexture = null;
function makeGlowTexture() {
  if (glowTexture) return glowTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTexture = new THREE.CanvasTexture(c);
  return glowTexture;
}
function tubeGeometry(points, radius) {
  const pts = points.map(q => new THREE.Vector3(q[0], q[1], q[2] || 0));
  const curve = pts.length > 2
    ? new THREE.CatmullRomCurve3(pts)
    : new THREE.LineCurve3(pts[0], pts[1]);
  const segments = Math.max(8, Math.min(120, pts.length * 3));
  return new THREE.TubeGeometry(curve, segments, radius, 8, false);
}
function makeMesh(item) {
  let geo;
  if (item.kind === 'sphere') geo = new THREE.SphereGeometry(1, 28, 20);
  else if (item.kind === 'cylinder') geo = new THREE.CylinderGeometry(1, 1, 1, 24);
  else if (item.kind === 'cone') geo = new THREE.ConeGeometry(1, 1, 24);
  else if (item.kind === 'ring') geo = new THREE.TorusGeometry(1, 0.07, 10, 48);
  else if (item.kind === 'prism') geo = new THREE.CylinderGeometry(1, 1, 1, 3);
  else if (item.kind === 'tube') geo = tubeGeometry(item.points, item.size[0]);
  else geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({
    color: item.color, roughness: item.roughness !== undefined ? item.roughness : 0.55,
    metalness: item.metalness !== undefined ? item.metalness : 0.05,
    transparent: item.opacity !== undefined && item.opacity < 1,
    opacity: item.opacity !== undefined ? item.opacity : 1,
    emissive: item.emissive !== undefined ? item.emissive : 0x000000,
    emissiveIntensity: item.emissiveIntensity !== undefined ? item.emissiveIntensity : 1,
    depthWrite: !(item.opacity !== undefined && item.opacity < 0.5),
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = !item.noShadow && (item.opacity === undefined || item.opacity > 0.6);
  mesh.receiveShadow = true;
  if (item.glow) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeGlowTexture(), color: item.glowColor !== undefined ? item.glowColor : item.color,
      transparent: true, opacity: item.glowOpacity !== undefined ? item.glowOpacity : 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    sprite.scale.set(item.glow, item.glow, 1);
    mesh.add(sprite);
    mesh.userData.glowSprite = sprite;
  }
  return mesh;
}
function scaleFor(item) {
  const s = item.size;
  let sx, sy, sz;
  if (item.kind === 'sphere') { sx = sy = sz = s[0]; }
  else if (item.kind === 'cylinder' || item.kind === 'cone') { sx = sz = s[0]; sy = s[1]; }
  else if (item.kind === 'ring') { sx = sy = sz = s[0]; }
  else if (item.kind === 'prism') { sx = sz = s[0]; sy = s[1]; }
  else if (item.kind === 'tube') { sx = sy = sz = 1; }
  else { sx = s[0]; sy = s[1]; sz = s[2]; }
  if (item.scaleX) sx *= item.scaleX;
  if (item.scaleY) sy *= item.scaleY;
  if (item.scale) { sx *= item.scale; sy *= item.scale; sz *= item.scale; }
  if (item.flip) sy = -sy;
  return [sx, sy, sz];
}
function syncMeshes() {
  for (const { item, mesh } of meshPairs) {
    if (item.body) {
      mesh.position.copy(item.body.position);
      mesh.quaternion.copy(item.body.quaternion);
    } else if (item.pos) {
      mesh.position.set(item.pos[0], item.pos[1], item.pos[2]);
      mesh.rotation.set(item.rotX || 0, item.rotY || 0, item.rotZ || 0);
      if (item.kind === 'prism' && item.rotX === undefined) mesh.rotation.x = Math.PI / 2;
      if (item.kind === 'cylinder' && item.rotZ === undefined && item.axisZ) mesh.rotation.x = Math.PI / 2;
    } else if (item.decor && item.pos) {
      mesh.position.set(item.pos[0], item.pos[1], item.pos[2]);
    }
    if (item.kind === 'tube' && item.dynamicPoints) {
      mesh.geometry.dispose();
      mesh.geometry = tubeGeometry(item.points, item.size[0]);
    }
    if (item.emissiveIntensity !== undefined) mesh.material.emissiveIntensity = item.emissiveIntensity;
    if (mesh.userData.glowSprite) {
      const gs = item.glow || 1;
      mesh.userData.glowSprite.scale.set(gs, gs, 1);
      mesh.userData.glowSprite.material.opacity =
        item.glowOpacity !== undefined ? item.glowOpacity : 0.55;
    }
    const [sx, sy, sz] = scaleFor(item);
    mesh.scale.set(sx, sy, sz);
    if (mesh.material.color.getHex() !== item.color) mesh.material.color.setHex(item.color);
    if (item.opacity !== undefined) {
      mesh.material.transparent = item.opacity < 1;
      mesh.material.opacity = item.opacity;
    }
  }
  for (const { line, obj } of linePairs) {
    let pts;
    if (line.points) pts = line.points;
    else if (line.spring) {
      pts = [];
      const from = line.from, to = line.toBody.position;
      const coils = 9;
      for (let i = 0; i <= coils * 6; i++) {
        const t = i / (coils * 6);
        const a = t * coils * Math.PI * 2;
        pts.push([from[0] + (to.x - from[0]) * t + Math.cos(a) * 0.22,
                  from[1] + (to.y - from[1]) * t,
                  from[2] + (to.z - from[2]) * t + Math.sin(a) * 0.22]);
      }
    } else {
      const to = line.toBody.position;
      pts = [line.from, [to.x, to.y, to.z]];
    }
    if (line.width) {
      if (line.dynamic) {
        obj.geometry.dispose();
        obj.geometry = tubeGeometry(pts, line.width);
      }
      if (line.opacity !== undefined) obj.material.opacity = line.opacity;
      continue;
    }
    const arr = new Float32Array(pts.length * 3);
    pts.forEach((p, i) => { arr[i * 3] = p[0]; arr[i * 3 + 1] = p[1]; arr[i * 3 + 2] = p[2]; });
    obj.geometry.dispose();
    obj.geometry = new THREE.BufferGeometry();
    obj.geometry.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  }
}

function buildScene(sim, lab) {
  if (!renderer) return;
  if (worldGroup) {
    scene.remove(worldGroup);
    worldGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }
  worldGroup = new THREE.Group();
  meshPairs = []; linePairs = [];
  for (const item of sim.items) {
    const mesh = makeMesh(item);
    if (item.decor && item.quat) mesh.quaternion.set(item.quat.x, item.quat.y, item.quat.z, item.quat.w);
    worldGroup.add(mesh);
    meshPairs.push({ item, mesh });
  }
  for (const line of sim.lines) {
    let obj;
    if (line.width) {
      obj = new THREE.Mesh(
        tubeGeometry(line.points || [[0, 0, 0], [0, 1, 0]], line.width),
        new THREE.MeshStandardMaterial({
          color: line.color || 0x3c4148, roughness: 0.4,
          emissive: line.emissive !== undefined ? line.emissive : 0x000000,
          emissiveIntensity: 0.9,
          transparent: line.opacity !== undefined && line.opacity < 1,
          opacity: line.opacity !== undefined ? line.opacity : 1,
        }));
      obj.castShadow = false;
    } else {
      obj = new THREE.Line(
        new THREE.BufferGeometry(),
        new THREE.LineBasicMaterial({ color: line.color || 0x3c4148 }));
    }
    worldGroup.add(obj);
    linePairs.push({ line, obj });
  }
  if (lab.id === 'buoyancy') {
    const waterY = sim.extras.waterY;
    const water = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, waterY, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x4d9fd9, transparent: true, opacity: 0.38, roughness: 0.2 }));
    water.position.set(0, waterY / 2, 0);
    worldGroup.add(water);
    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(4.7, 2.6, 3.5),
      new THREE.MeshStandardMaterial({ color: 0xbfd4de, transparent: true, opacity: 0.16, roughness: 0.1 }));
    tank.position.set(0, 1.3, 0);
    worldGroup.add(tank);
  }
  scene.add(worldGroup);
  const cam = lab.camera || { pos: [7, 5, 10], target: [0, 1.5, 0] };
  orbit.target.set(cam.target[0], cam.target[1], cam.target[2]);
  const dx = cam.pos[0] - cam.target[0], dy = cam.pos[1] - cam.target[1], dz = cam.pos[2] - cam.target[2];
  orbit.dist = Math.hypot(dx, dy, dz);
  orbit.pol = Math.acos(Math.max(-1, Math.min(1, dy / orbit.dist)));
  orbit.az = Math.atan2(dx, dz);
  applyCamera();
  syncMeshes();
}

// ── 그래프 ──
const graphCanvas = $('graph');
const gctx = graphCanvas.getContext('2d');
let history = [];
function drawGraph(label) {
  const w = graphCanvas.width, h = graphCanvas.height;
  const dark = document.documentElement.dataset.theme === 'dark';
  gctx.clearRect(0, 0, w, h);
  gctx.strokeStyle = dark ? '#3a3f49' : '#d8d2c2';
  gctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    gctx.beginPath(); gctx.moveTo(44, h * i / 4); gctx.lineTo(w - 8, h * i / 4); gctx.stroke();
  }
  if (history.length < 2) return;
  let min = Math.min(...history), max = Math.max(...history);
  if (max - min < 1e-6) { max += 0.5; min -= 0.5; }
  const pad = (max - min) * 0.12; max += pad; min -= pad;
  gctx.strokeStyle = dark ? '#d97a52' : '#b5502f';
  gctx.lineWidth = 2.4;
  gctx.beginPath();
  history.forEach((v, i) => {
    const x = 44 + (w - 52) * i / (history.length - 1);
    const y = h - 12 - (h - 28) * (v - min) / (max - min);
    if (i === 0) gctx.moveTo(x, y); else gctx.lineTo(x, y);
  });
  gctx.stroke();
  gctx.fillStyle = dark ? '#a8adb8' : '#5d636d';
  gctx.font = '13px sans-serif';
  gctx.fillText(max.toFixed(1), 4, 16);
  gctx.fillText(min.toFixed(1), 4, h - 6);
}

// ── 실험 열기/실행 ──
let currentLab = null, sim = null, params = {}, running = false, rafId = null, lastT = 0, frame = 0;

function openLab(id) {
  currentLab = labById(id);
  params = defaultParams(currentLab);
  listView.hidden = true;
  labView.hidden = false;
  $('labTitle').textContent = `실험 ${currentLab.no}. ${currentLab.title} — ${currentLab.sub}`;
  $('labGoal').textContent = currentLab.goal;
  $('graphTitle').textContent = '그래프: ' + currentLab.graphLabel;
  buildControls();
  buildExplain();
  buildQuiz();
  resizeStage();
  restart(true);
  window.scrollTo(0, 0);
}
function closeLab() {
  running = false;
  if (rafId) cancelAnimationFrame(rafId);
  labView.hidden = true;
  listView.hidden = false;
  currentLab = null;
}
$('backBtn').addEventListener('click', closeLab);
$('brandBtn').addEventListener('click', () => { if (currentLab) closeLab(); });

function buildControls() {
  const wrap = $('controls');
  wrap.innerHTML = '';
  for (const v of currentLab.vars) {
    const div = document.createElement('div');
    div.className = 'control';
    if (v.type === 'select') {
      div.innerHTML = `<label>${v.label}</label>`;
      const sel = document.createElement('select');
      for (const o of v.options) {
        const opt = document.createElement('option');
        opt.value = o.v; opt.textContent = o.label;
        if (o.v === params[v.key]) opt.selected = true;
        sel.appendChild(opt);
      }
      sel.addEventListener('change', () => { params[v.key] = Number(sel.value); restart(running); });
      div.appendChild(sel);
    } else {
      const valText = () => `${params[v.key]}${v.unit ? ' ' + v.unit : ''}`;
      div.innerHTML = `<label>${v.label}<span class="val">${valText()}</span></label>`;
      const input = document.createElement('input');
      input.type = 'range'; input.min = v.min; input.max = v.max; input.step = v.step; input.value = params[v.key];
      input.setAttribute('aria-label', v.label);
      let timer = null;
      input.addEventListener('input', () => {
        params[v.key] = Number(input.value);
        div.querySelector('.val').textContent = valText();
        clearTimeout(timer);
        timer = setTimeout(() => restart(running), 180);
      });
      div.appendChild(input);
      if (v.hint) {
        const hint = document.createElement('div');
        hint.className = 'hint'; hint.textContent = v.hint;
        div.appendChild(hint);
      }
    }
    wrap.appendChild(div);
  }
}
function buildExplain() {
  const e = currentLab.explain;
  $('explainCard').innerHTML = `<h3>설명</h3>
    <p><span class="tag">핵심</span>${e.core}</p>
    <p><span class="tag">지금 상황</span>${e.now}</p>
    <p><span class="tag">이렇게 해보세요</span>${e.try}</p>
    <p><span class="tag">조심할 점</span>${e.caution}</p>`;
}
function buildQuiz() {
  const wrap = $('quizBox');
  wrap.innerHTML = '';
  currentLab.quiz.forEach((q, qi) => {
    const div = document.createElement('div');
    div.className = 'quiz-item';
    div.innerHTML = `<p class="q">${qi + 1}. ${q.q}</p>`;
    const opts = document.createElement('div');
    opts.className = 'quiz-opts';
    const why = document.createElement('p');
    why.className = 'quiz-why'; why.hidden = true;
    q.options.forEach((opt, oi) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = opt;
      b.addEventListener('click', () => {
        for (const other of opts.children) other.classList.remove('correct', 'wrong');
        opts.children[q.answer].classList.add('correct');
        if (oi !== q.answer) b.classList.add('wrong');
        why.textContent = (oi === q.answer ? '맞혔어요! ' : '아쉬워요. ') + q.why + ' 실험으로 확인해 보세요.';
        why.hidden = false;
      });
      opts.appendChild(b);
    });
    div.appendChild(opts);
    div.appendChild(why);
    wrap.appendChild(div);
  });
}

function restart(autoRun) {
  sim = createSimulation(CANNON, currentLab.id, { ...params });
  history = [];
  buildScene(sim, currentLab);
  running = autoRun;
  $('runBtn').textContent = running ? '멈추기' : '실행하기';
  updatePanel();
  if (renderer) renderer.render(scene, camera);
  if (rafId) cancelAnimationFrame(rafId);
  lastT = performance.now();
  rafId = requestAnimationFrame(loop);
}
$('runBtn').addEventListener('click', () => {
  running = !running;
  $('runBtn').textContent = running ? '멈추기' : '실행하기';
  lastT = performance.now();
});
$('resetBtn').addEventListener('click', () => restart(true));

function updatePanel() {
  if (!sim) return;
  $('metrics').innerHTML = sim.metrics()
    .map(([k, v]) => `<div class="row"><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('statusText').textContent = sim.status();
}
function loop(now) {
  rafId = requestAnimationFrame(loop);
  if (!currentLab) return;
  const dt = Math.min((now - lastT) / 1000, 0.05);
  lastT = now;
  if (running && dt > 0) {
    sim.step(dt);
    history.push(sim.graphValue());
    if (history.length > 360) history.shift();
    frame++;
    if (frame % 4 === 0) { updatePanel(); drawGraph(); }
  }
  if (renderer) {
    syncMeshes();
    renderer.render(scene, camera);
  }
}

renderList();
const startLab = new URLSearchParams(location.search).get('lab');
if (startLab && labById(startLab)) openLab(startLab);
