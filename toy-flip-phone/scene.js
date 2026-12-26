/* 장난감 폴더폰 Three.js 실제 3D 씬.
   동요·각도 상태는 app.js(window.ToyPhone)가 소유하고, 이 파일은
   3D 메시 렌더링과 레이캐스팅 입력만 맡는다.
   CDN 로드 실패 시 이 모듈 자체가 실행되지 않아 CSS 폴백이 남고,
   WebGL 실패 시 catch에서 폴백을 그대로 둔다. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const container = document.getElementById('scene3d');
const fallback = document.getElementById('scene');
const hint = document.getElementById('hint');
const TP = window.ToyPhone;

function plastic(color, rough = 0.32) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: rough, metalness: 0,
    clearcoat: 0.65, clearcoatRoughness: 0.35
  });
}
function rounded(w, h, d, r, mat) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function canvasTexture(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { canvas: c, ctx: c.getContext('2d'), tex };
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

try {
  if (!TP) throw new Error('ToyPhone API 없음');
  init();
} catch (e) {
  console.warn('3D를 켤 수 없어 CSS 버전으로 보여요:', e);
  /* 폴백(#scene)이 기본으로 보이는 상태라 따로 할 일이 없다. */
}

function init() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 0.72, 0.1, 60);
  camera.position.set(0, 0.15, 13.1);
  camera.lookAt(0, -0.1, 0);

  scene.add(new THREE.HemisphereLight(0xfff6e0, 0xd9a08a, 0.95));
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(4.5, 6.5, 8); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -5; key.shadow.camera.right = 5;
  key.shadow.camera.top = 6; key.shadow.camera.bottom = -6;
  key.shadow.radius = 4;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfe3ff, 0.55);
  fill.position.set(-6, 2, 5); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffe0b2, 0.7);
  rim.position.set(-3, 5, -6); scene.add(rim);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 9),
    new THREE.ShadowMaterial({ opacity: 0.22 })
  );
  floor.rotation.x = -Math.PI / 2; floor.position.y = -3.62;
  floor.receiveShadow = true; scene.add(floor);

  const phone = new THREE.Group(); scene.add(phone);
  const RED = 0xe8322a, RED_DARK = 0xc2241c;
  const W = 3.2, HALF_H = 3.05, DEPTH = 0.36;

  /* ---- 아래판 ---- */
  const bottom = rounded(W, HALF_H, DEPTH, 0.17, plastic(RED));
  bottom.position.y = -1.58; phone.add(bottom);
  const bottomPanel = rounded(2.92, 2.8, 0.05, 0.12, plastic(RED_DARK, 0.42));
  bottomPanel.position.set(0, -1.62, DEPTH / 2 + 0.01); phone.add(bottomPanel);
  /* 스피커 구멍 */
  const slitMat = new THREE.MeshStandardMaterial({ color: 0x7c130d, roughness: 0.7 });
  for (let i = 0; i < 5; i++) {
    const slit = rounded(0.3, 0.07, 0.04, 0.03, slitMat);
    slit.position.set(-0.72 + i * 0.36, -0.34, DEPTH / 2 + 0.045);
    phone.add(slit);
  }
  /* 옆 볼륨 버튼·충전 구멍 */
  const sideBtn = rounded(0.07, 0.55, 0.2, 0.03, plastic(0xffd94d, 0.4));
  sideBtn.position.set(W / 2 + 0.02, -1.1, 0); phone.add(sideBtn);
  const port = rounded(0.5, 0.07, 0.16, 0.03, slitMat);
  port.position.set(0, -3.12, 0); phone.add(port);

  /* ---- 20버튼 (실제 메시 + 아이콘 텍스처) ---- */
  const buttonGroups = [], buttonMats = [], iconMats = [], hitMeshes = [];
  const pressT = new Array(20).fill(0);
  TP.SONGS.forEach((song, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const g = new THREE.Group();
    g.position.set(-1.08 + col * 0.72, -0.78 - row * 0.52, DEPTH / 2 + 0.07);
    const mat = plastic(new THREE.Color(song.color).getHex(), 0.38);
    mat.emissive = new THREE.Color(song.color); mat.emissiveIntensity = 0;
    const btn = rounded(0.64, 0.46, 0.14, 0.09, mat);
    btn.userData.index = i; g.add(btn); hitMeshes.push(btn);

    const { ctx, tex } = canvasTexture(256, 184);
    const drawFace = (img) => {
      ctx.clearRect(0, 0, 256, 184);
      roundRect(ctx, 5, 5, 246, 174, 34);
      ctx.fillStyle = song.color; ctx.fill();
      ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
      if (img) ctx.drawImage(img, 73, 6, 110, 110);
      ctx.fillStyle = '#263238'; ctx.textAlign = 'center';
      ctx.font = '800 40px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
      ctx.fillText(song.label, 128, 162);
      tex.needsUpdate = true;
    };
    drawFace(null);
    const img = new Image();
    img.onload = () => drawFace(img);
    img.src = 'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(TP.iconSvg(song.icon).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex, transparent: true, roughness: 0.45,
      emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.42), faceMat);
    face.position.z = 0.075; face.userData.index = i;
    g.add(face); hitMeshes.push(face);
    phone.add(g);
    buttonGroups.push(g); buttonMats.push(mat); iconMats.push(faceMat);
  });

  /* ---- 힌지 ---- */
  [-1.05, 0, 1.05].forEach((x, i) => {
    const hinge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.82, 28),
      plastic(i === 1 ? RED_DARK : RED, 0.36)
    );
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(x, 0, 0.1);
    hinge.castShadow = true; phone.add(hinge);
  });

  /* ---- 위판 (힌지 피벗) ---- */
  const topPivot = new THREE.Group(); topPivot.position.z = 0.14; phone.add(topPivot);
  const top = rounded(W, HALF_H, DEPTH, 0.17, plastic(RED));
  top.position.y = 1.58; topPivot.add(top);

  const bezel = rounded(2.88, 2.66, 0.06, 0.14, plastic(0xfff3b0, 0.4));
  bezel.position.set(0, 1.58, DEPTH / 2 + 0.015); topPivot.add(bezel);

  const screenC = canvasTexture(640, 584);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.68, 2.45),
    new THREE.MeshBasicMaterial({ map: screenC.tex })
  );
  screen.position.set(0, 1.58, DEPTH / 2 + 0.055); topPivot.add(screen);

  /* 닫았을 때 보이는 위판 뒷면 스티커 */
  const backC = canvasTexture(512, 512);
  (() => {
    const { ctx, tex } = backC;
    ctx.fillStyle = '#fff8e1'; ctx.beginPath();
    ctx.arc(256, 256, 240, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 16; ctx.strokeStyle = '#ffd94d'; ctx.stroke();
    const img = new Image();
    img.onload = () => { ctx.drawImage(img, 106, 70, 300, 300); tex.needsUpdate = true; };
    img.src = 'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(TP.iconSvg('bus').replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));
    ctx.fillStyle = '#c62828'; ctx.textAlign = 'center';
    ctx.font = '900 64px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    ctx.fillText('동요 폰', 256, 448);
    tex.needsUpdate = true;
  })();
  const backSticker = new THREE.Mesh(
    new THREE.CircleGeometry(1.05, 40),
    new THREE.MeshStandardMaterial({ map: backC.tex, transparent: true, roughness: 0.5 })
  );
  backSticker.position.set(0, 1.58, -DEPTH / 2 - 0.012);
  backSticker.rotation.set(0, Math.PI, Math.PI); topPivot.add(backSticker);

  /* ---- 버스 피규어 ---- */
  const busFig = new THREE.Group();
  busFig.position.set(0, HALF_H + 0.12, 0); topPivot.add(busFig);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.09, 0.22, 16), plastic(RED_DARK, 0.4));
  stem.position.y = -0.05; stem.castShadow = true; busFig.add(stem);
  const busBody = rounded(1.18, 0.68, 0.54, 0.16, plastic(0xef3b32, 0.3));
  busBody.position.y = 0.42; busFig.add(busBody);
  const winMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfeaff, roughness: 0.12, clearcoat: 1 });
  [-0.36, 0, 0.36].forEach(x => {
    const win = rounded(0.28, 0.3, 0.04, 0.05, winMat);
    win.position.set(x, 0.52, 0.28); busFig.add(win);
    const winBack = win.clone(); winBack.position.z = -0.28; busFig.add(winBack);
  });
  [-1, 1].forEach(s => {
    const sideWin = rounded(0.04, 0.3, 0.34, 0.05, winMat);
    sideWin.position.set(s * 0.6, 0.52, 0); busFig.add(sideWin);
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.65 }));
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(s * 0.4, 0.1, 0.2); wheel.castShadow = true; busFig.add(wheel);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.16, 20),
      new THREE.MeshStandardMaterial({ color: 0xeceff1, roughness: 0.4 }));
    hub.rotation.x = Math.PI / 2; hub.position.copy(wheel.position); busFig.add(hub);
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0x40251f, roughness: 0.35 }));
    eye.position.set(s * 0.17, 0.3, 0.29); busFig.add(eye);
  });
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.022, 10, 24, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x40251f, roughness: 0.4 }));
  smile.position.set(0, 0.27, 0.29); smile.rotation.z = Math.PI; busFig.add(smile);

  /* ---- 노란 목걸이 끈 ---- */
  const strapPts = [
    [-1.62, 0.05, -0.22], [-2.2, -1.3, -0.5], [-1.7, -3.2, -0.42],
    [0, -3.72, -0.45], [1.7, -3.2, -0.42], [2.2, -1.3, -0.5], [1.62, 0.05, -0.22]
  ].map(p => new THREE.Vector3(...p));
  const strap = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strapPts), 72, 0.07, 12),
    plastic(0xf7c948, 0.5));
  strap.castShadow = true; phone.add(strap);
  [-1.62, 1.62].forEach(x => {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14),
      plastic(0xffd94d, 0.4));
    knob.position.set(x, 0.05, -0.1); knob.castShadow = true; phone.add(knob);
  });

  /* ---- 화면 장면 그리기 ---- */
  function drawBus(ctx, x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    roundRect(ctx, -70, -52, 140, 86, 20); ctx.fillStyle = color; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.stroke();
    [-48, -14, 20].forEach(wx => {
      roundRect(ctx, wx, -40, 28, 30, 6); ctx.fillStyle = '#bfeaff'; ctx.fill();
    });
    [-42, 42].forEach(wx => {
      ctx.beginPath(); ctx.arc(wx, 38, 17, 0, Math.PI * 2);
      ctx.fillStyle = '#263238'; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke();
    });
    ctx.restore();
  }
  function drawScreen(t) {
    const { ctx, tex } = screenC, W2 = 640, H2 = 584;
    const st = TP.getState(), playing = st.current >= 0;
    const speed = playing ? 2.1 : 1;
    const grad = ctx.createLinearGradient(0, 0, 0, 360);
    grad.addColorStop(0, '#fff176'); grad.addColorStop(1, '#ffe45c');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W2, H2);
    /* 해·구름 */
    ctx.beginPath(); ctx.arc(548, 84, 46, 0, Math.PI * 2);
    ctx.fillStyle = '#ffb300'; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    [[90, 70, 1], [330, 120, 0.72]].forEach(([cx, cy, s], i) => {
      const x = ((cx + t * (14 + i * 7) * speed) % 760) - 60;
      ctx.beginPath();
      ctx.ellipse(x, cy, 62 * s, 26 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 34 * s, cy + 8 * s, 40 * s, 20 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 36 * s, cy + 8 * s, 42 * s, 21 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    /* 언덕·도로 */
    ctx.beginPath(); ctx.ellipse(120, 372, 300, 74, 0, Math.PI, Math.PI * 2);
    ctx.fillStyle = '#aed581'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(540, 378, 280, 66, 0, Math.PI, Math.PI * 2);
    ctx.fillStyle = '#9ccc65'; ctx.fill();
    ctx.fillStyle = '#546e7a'; ctx.fillRect(0, 330, W2, 128);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 330, W2, 7);
    const off = (t * 190 * speed) % 92;
    ctx.fillStyle = '#fff';
    for (let x = -92 + off; x < W2; x += 92) ctx.fillRect(x, 390, 52, 9);
    /* 버스 3대 */
    const bx = (base, sp) => ((base + t * sp * speed) % 900) - 130;
    drawBus(ctx, bx(60, 95), 398, 0.92, '#ef5350');
    drawBus(ctx, bx(430, 70), 362, 0.62, '#42a5f5');
    drawBus(ctx, 640 - bx(210, 82), 416, 0.78, '#ffca28');
    /* 신호등 */
    roundRect(ctx, 26, 120, 58, 142, 16); ctx.fillStyle = '#263238'; ctx.fill();
    const phase = t % 6;
    [['#ff1744', phase < 2.3], ['#ffea00', phase >= 2.3 && phase < 3.3],
     ['#00e676', phase >= 3.3]].forEach(([c, on], i) => {
      ctx.beginPath(); ctx.arc(55, 152 + i * 46, 17, 0, Math.PI * 2);
      ctx.fillStyle = on ? c : '#455a64'; ctx.fill();
      if (on) { ctx.shadowColor = c; ctx.shadowBlur = 22; ctx.fill(); ctx.shadowBlur = 0; }
    });
    /* 곡명 카드·재생바 */
    roundRect(ctx, 26, 470, 588, 82, 22);
    ctx.fillStyle = 'rgba(255,253,244,.96)'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = '#f2b705'; ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = '#40251f';
    const title = playing ? '♪ ' + st.title : '버튼을 눌러 동요를 들어요';
    ctx.font = '900 40px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    ctx.fillText(title, 320, 512, 560);
    ctx.font = '800 25px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    ctx.fillStyle = '#c62828';
    ctx.fillText(playing ? '재생 중 · 다시 누르면 멈춰요' : '대기 중', 320, 544);
    roundRect(ctx, 40, 558, 560, 13, 7); ctx.fillStyle = '#fff'; ctx.fill();
    if (st.progress > 0) {
      roundRect(ctx, 40, 558, 560 * st.progress, 13, 7);
      ctx.fillStyle = '#e8322a'; ctx.fill();
    }
    tex.needsUpdate = true;
  }

  /* ---- 입력: 버튼 레이캐스팅 / 위판 드래그 접기 / 빈 곳 드래그 회전 ---- */
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let mode = null, startX = 0, startY = 0, startAngle = 0;
  let yaw = -0.1, pitch = 0.05, targetYaw = -0.1, targetPitch = 0.05;
  let startYaw = 0, startPitch = 0;
  const el = renderer.domElement;

  function pick(e, objects) {
    const r = el.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(objects, true);
    return hits.length ? hits[0] : null;
  }
  el.addEventListener('pointerdown', e => {
    el.setPointerCapture(e.pointerId);
    startX = e.clientX; startY = e.clientY;
    const hitBtn = pick(e, hitMeshes);
    if (hitBtn) {
      mode = 'button';
      const i = hitBtn.object.userData.index;
      pressT[i] = 1; TP.press(i);
      return;
    }
    if (pick(e, [topPivot])) {
      mode = 'fold'; startAngle = TP.getState().angle;
    } else {
      mode = 'orbit'; startYaw = targetYaw; startPitch = targetPitch;
    }
  });
  el.addEventListener('pointermove', e => {
    if (!mode) {
      el.style.cursor = pick(e, hitMeshes) ? 'pointer' : 'grab';
      return;
    }
    if (mode === 'fold') {
      TP.setAngle(startAngle + (startY - e.clientY) * 0.45);
    } else if (mode === 'orbit') {
      targetYaw = THREE.MathUtils.clamp(
        startYaw + (e.clientX - startX) * 0.006, -0.65, 0.65);
      targetPitch = THREE.MathUtils.clamp(
        startPitch + (e.clientY - startY) * 0.004, -0.3, 0.42);
    }
  });
  const endPointer = () => { mode = null; };
  el.addEventListener('pointerup', endPointer);
  el.addEventListener('pointercancel', endPointer);
  el.addEventListener('wheel', e => {
    e.preventDefault();
    camera.position.z = THREE.MathUtils.clamp(
      camera.position.z + Math.sign(e.deltaY) * 0.7, 10.2, 15.5);
  }, { passive: false });

  /* ---- 크기 ---- */
  function resize() {
    const w = container.clientWidth || fallback.clientWidth;
    const h = container.clientHeight || fallback.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  window.addEventListener('orientationchange', () => setTimeout(resize, 60));

  /* ---- 애니메이션 ---- */
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const foldRot = a => THREE.MathUtils.degToRad(178 - a);
  let rotX = foldRot(TP.getState().angle);
  let frame = 0, shown = false;
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    const st = TP.getState();
    const targetRot = foldRot(st.angle);
    rotX += (targetRot - rotX) * 0.45;
    topPivot.rotation.x = rotX;
    yaw += (targetYaw - yaw) * 0.12;
    pitch += (targetPitch - pitch) * 0.12;
    phone.rotation.set(pitch, yaw, 0);
    phone.position.y = reduced ? 0 : Math.sin(t * 1.4) * 0.045;
    const playing = st.current >= 0;
    if (!reduced) {
      busFig.rotation.z = Math.sin(t * (playing ? 5.2 : 2.4)) * 0.07;
      busFig.position.y = HALF_H + 0.12 + Math.abs(Math.sin(t * (playing ? 5.2 : 2.4))) * 0.05;
    }
    buttonGroups.forEach((g, i) => {
      pressT[i] = Math.max(0, pressT[i] - 0.09);
      const press = Math.sin(Math.min(1, pressT[i]) * Math.PI);
      g.position.z = DEPTH / 2 + 0.07 - press * 0.05;
      const glow = i === st.current ? 0.5 + Math.sin(t * 7) * 0.28 : 0;
      buttonMats[i].emissiveIntensity = glow * 0.55;
      iconMats[i].emissiveIntensity = glow;
    });
    if (frame++ % 2 === 0) drawScreen(t);
    renderer.render(scene, camera);
    if (!shown) {
      shown = true;
      container.hidden = false;
      fallback.hidden = true;
      hint.textContent = '버튼을 누르면 동요 · 위쪽 드래그 접기 · 빈 곳 드래그 돌려보기';
      resize();
    }
  }
  resize();
  animate();
}
