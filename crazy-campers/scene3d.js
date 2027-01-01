/* Crazy Campers 3D 씬 (Three.js)
   데이터·게임 로직은 app.js의 CC.createGame()을 그대로 쓰고,
   표현과 조작만 3D로 교체한다. CDN/WebGL 실패 시 2.5D(init2D)로 폴백. */
const params = new URLSearchParams(location.search);
const statusEl = document.getElementById('status');

function fallback(reason) {
  document.getElementById('gl').style.display = 'none';
  document.getElementById('scene').style.display = 'block';
  const note = document.querySelector('.note');
  note.textContent = '3D를 불러오지 못해 2.5D 화면으로 보여줘요. ' + note.textContent;
  window.CC.init2D();
  console.warn('3D fallback:', reason);
}

async function boot() {
  if (params.get('2d')) return fallback('forced');
  let THREE;
  try {
    THREE = await Promise.race([
      import('three'),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000)),
    ]);
  } catch (e) { return fallback(e); }
  try { init3D(THREE); } catch (e) { console.error(e); fallback(e); }
}

function init3D(THREE) {
  const { W, H, PIECES } = window.CC;
  // 시점: 보드판은 확대+회전, 보관함(퍼즐판)은 확대만
  const boardView = window.CC.createView(true);
  const trayView = window.CC.createView(false);
  const game = window.CC.createGame();
  const state = game.state;
  const byId = Object.fromEntries(PIECES.map(p => [p.id, p]));
  const container = document.getElementById('gl');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.touchAction = 'none';

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xfff6e0, 0x8a6a3f, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.position.set(7, 14, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(innerWidth < 700 ? 1024 : 2048, innerWidth < 700 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 40 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
  const MAT = {
    board: M(0xb98d55), boardTop: M(0xd9b57e), line: M(0xa37c46), hole: M(0x7d5a2e),
    piece: M(0xcfa66e), pieceLocked: M(0xbd9257), edge: M(0x8a6a3f),
    tree: M(0x1e7a3c, { flatShading: true }), tree2: M(0x2e9e4f, { flatShading: true }),
    trunk: M(0x6d4423), tent: M(0xd8d5cc, { flatShading: true }), tentDoor: M(0x5b5648),
    bear: M(0x7a4a21), canoe: M(0xd92b20), canoeIn: M(0x8f150d),
    log: M(0x6d4423), logEnd: M(0xd9b57e), bag: M(0x2b6fd9), pond: M(0x2f9be8, { roughness: 0.25 }),
    rock: M(0x9a968c, { flatShading: true }), skin: M(0xf2c49b),
    black: M(0x222222), white: M(0xf5f5f5), cream: M(0xf0dfba),
    flame: M(0xff7a1a, { emissive: 0xff5a00, emissiveIntensity: 0.9, transparent: true, opacity: 0.92 }),
    flame2: M(0xffc21a, { emissive: 0xffa500, emissiveIntensity: 0.9, transparent: true, opacity: 0.92 }),
  };
  function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (r1, r2, h, s = 14) => new THREE.CylinderGeometry(r1, r2, h, s);
  const sph = (r, s = 16) => new THREE.SphereGeometry(r, s, Math.max(10, s - 4));
  const cone = (r, h, s = 14) => new THREE.ConeGeometry(r, h, s);
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);

  /* ---------- 조형 빌더 ---------- */
  function tree(parent, x, z, s = 1) {
    const g = new THREE.Group(); g.position.set(x, 0.09, z); g.scale.setScalar(s); parent.add(g);
    mesh(cyl(0.07, 0.09, 0.28), MAT.trunk, 0, 0.14, 0, g);
    mesh(cone(0.36, 0.72), MAT.tree, 0, 0.58, 0, g);
    mesh(cone(0.27, 0.58), MAT.tree2, 0, 0.92, 0, g);
    mesh(cone(0.18, 0.46), MAT.tree, 0, 1.22, 0, g);
    return g;
  }
  function person(parent, x, z, shirt, pants, hat, ry = 0) {
    const g = new THREE.Group(); g.position.set(x, 0.09, z); g.rotation.y = ry; parent.add(g);
    const pm = M(pants), sm = M(shirt);
    for (const dx of [-0.09, 0.09]) {
      mesh(cyl(0.065, 0.075, 0.36), pm, dx, 0.18, 0, g);
      mesh(box(0.13, 0.07, 0.22), MAT.bear, dx, 0.035, 0.04, g);
    }
    mesh(cap(0.155, 0.28), sm, 0, 0.58, 0, g);
    for (const dx of [-0.21, 0.21]) {
      const arm = mesh(cyl(0.05, 0.045, 0.38), sm, dx, 0.56, 0, g);
      arm.rotation.z = dx < 0 ? 0.35 : -0.35;
    }
    mesh(sph(0.155), MAT.skin, 0, 0.98, 0, g);
    if (hat) {
      mesh(cyl(0.24, 0.24, 0.04), M(hat), 0, 1.09, 0, g);
      mesh(cyl(0.14, 0.16, 0.14), M(hat), 0, 1.16, 0, g);
    }
    return g;
  }
  function bear(parent, x, z, ry = 0, s = 1) {
    const g = new THREE.Group(); g.position.set(x, 0.09, z); g.rotation.y = ry; g.scale.setScalar(s); parent.add(g);
    const body = mesh(sph(0.4), MAT.bear, 0, 0.36, 0, g); body.scale.set(0.95, 0.85, 1.25);
    mesh(sph(0.24), MAT.bear, 0, 0.52, 0.48, g);
    for (const dx of [-0.15, 0.15]) mesh(sph(0.09), MAT.bear, dx, 0.72, 0.42, g);
    const snout = mesh(sph(0.12), MAT.cream, 0, 0.44, 0.68, g); snout.scale.set(1, 0.8, 1);
    for (const [dx, dz] of [[-0.24, 0.32], [0.24, 0.32], [-0.24, -0.36], [0.24, -0.36]])
      mesh(cyl(0.1, 0.11, 0.3), MAT.bear, dx, 0.15, dz, g);
    return g;
  }
  function dog(parent, x, y, z, ry = 0) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    const body = mesh(cap(0.15, 0.34), MAT.cream, 0, 0.22, 0, g); body.rotation.x = Math.PI / 2;
    const patch = mesh(sph(0.15), MAT.bear, 0, 0.3, -0.05, g); patch.scale.set(0.9, 0.55, 1.1);
    mesh(sph(0.15), MAT.cream, 0, 0.34, 0.36, g);
    for (const dx of [-0.11, 0.11]) {
      const ear = mesh(cone(0.07, 0.2), MAT.bear, dx, 0.42, 0.3, g); ear.rotation.z = dx < 0 ? 0.5 : -0.5;
    }
    const tail = mesh(cyl(0.035, 0.05, 0.3), MAT.cream, 0, 0.36, -0.38, g); tail.rotation.x = -0.8;
    for (const [dx, dz] of [[-0.1, 0.18], [0.1, 0.18], [-0.1, -0.2], [0.1, -0.2]])
      mesh(cyl(0.04, 0.04, 0.2), MAT.cream, dx, 0.1, dz, g);
    return g;
  }

  /* ---------- 판 ---------- */
  const boardGroup = new THREE.Group(); scene.add(boardGroup);
  const BOARD_TOP = 0.43;
  {
    const shape = new THREE.Shape();
    const w = 8.4, h = 12.5, r = 1.3;
    shape.moveTo(-w / 2 + r, -h / 2);
    shape.lineTo(w / 2 - r, -h / 2); shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    shape.lineTo(w / 2, h / 2 - r); shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    shape.lineTo(-w / 2 + r, h / 2); shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    shape.lineTo(-w / 2, -h / 2 + r); shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const base = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 }),
      MAT.board);
    base.rotation.x = -Math.PI / 2; base.position.y = 0.02;
    base.castShadow = base.receiveShadow = true;
    boardGroup.add(base);
    mesh(box(W + 0.24, 0.1, H + 0.24), MAT.boardTop, 0, BOARD_TOP - 0.05, 0, boardGroup);
    for (let x = 0; x <= W; x++) mesh(box(0.035, 0.02, H), MAT.line, x - W / 2, BOARD_TOP + 0.005, 0, boardGroup);
    for (let y = 0; y <= H; y++) mesh(box(W, 0.02, 0.035), MAT.line, 0, BOARD_TOP + 0.005, y - H / 2, boardGroup);
    // 빈 칸이 또렷하게 보이도록 점선 격자를 한 겹 더 얹는다
    {
      const pts = [];
      for (let x = 0; x <= W; x++) pts.push(x - W / 2, BOARD_TOP + 0.02, -H / 2, x - W / 2, BOARD_TOP + 0.02, H / 2);
      for (let y = 0; y <= H; y++) pts.push(-W / 2, BOARD_TOP + 0.02, y - H / 2, W / 2, BOARD_TOP + 0.02, y - H / 2);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const dashed = new THREE.LineSegments(geo, new THREE.LineDashedMaterial({
        color: 0x5d3d17, dashSize: 0.14, gapSize: 0.1, transparent: true, opacity: 0.75 }));
      dashed.computeLineDistances();
      boardGroup.add(dashed);
    }
    const holeGeo = new THREE.CircleGeometry(0.075, 14);
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
      const hole = new THREE.Mesh(holeGeo, MAT.hole);
      hole.rotation.x = -Math.PI / 2;
      hole.position.set(x - (W - 1) / 2, BOARD_TOP + 0.012, y - (H - 1) / 2);
      hole.receiveShadow = true;
      boardGroup.add(hole);
    }
    // 테두리 나무 (네 모서리)
    tree(boardGroup, -3.65, -5.55, 1.05); tree(boardGroup, -3.3, -5.2, 0.75);
    tree(boardGroup, 3.65, -5.55, 1.0); tree(boardGroup, 3.3, -5.18, 0.7);
    tree(boardGroup, -3.65, 5.55, 1.05); tree(boardGroup, -3.3, 5.2, 0.75);
    // 오른쪽 세로 글자
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 1024;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 128, 1024);
    ctx.fillStyle = '#5d3d17'; ctx.font = 'bold 74px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); ctx.translate(64, 512); ctx.rotate(-Math.PI / 2);
    ctx.fillText('CRAZY CAMPERS', 0, 0); ctx.restore();
    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; tex.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 8.6),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8 }));
    label.rotation.x = -Math.PI / 2; label.rotation.z = Math.PI;
    label.position.set(3.55, 0.45, 0.4);
    boardGroup.add(label);
    // 발자국 장식
    for (const [x, z] of [[-3.65, -2], [-3.65, 1.5], [-3.65, 4], [3.65, -3.4]]) {
      const paw = mesh(sph(0.13), MAT.line, x, 0.4, z, boardGroup); paw.scale.set(1, 0.25, 1.25);
    }
  }
  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 40),
    new THREE.ShadowMaterial({ opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; ground.receiveShadow = true;
  scene.add(ground);
  const trayMat = mesh(box(1, 0.08, 1), M(0xcbb489), 0, 0.04, 0, scene);
  trayMat.castShadow = false;

  /* ---------- 조각 ---------- */
  function decoFor(piece, g, at) {
    const id = piece.id;
    if (id === 'T') {
      // 텐트 본체는 3x3 셀(0..2, 0..2) 한가운데, 곰은 탭 칸(1,3) 안에 들어간다.
      // 원뿔 반지름 1.82(밑면 한 변 약 2.57)로 3칸 폭(3.0) 안에 여유 있게 들어간다.
      const [cx, cz] = at(1, 1);
      const tent = mesh(cone(1.82, 1.45, 4), MAT.tent, cx, 0.09 + 0.725, cz, g);
      tent.rotation.y = Math.PI / 4;
      mesh(sph(0.09), MAT.tentDoor, cx, 1.58, cz, g);
      const doorShape = new THREE.Shape();
      doorShape.moveTo(-0.34, 0); doorShape.lineTo(0.34, 0); doorShape.lineTo(0, 0.85); doorShape.closePath();
      const door = new THREE.Mesh(new THREE.ShapeGeometry(doorShape), MAT.tentDoor);
      door.position.set(cx, 0.1, cz + 1.16); door.rotation.x = -0.42;
      g.add(door);
      const [bx, bz] = at(1, 3); bear(g, bx, bz, 0, 0.58);
    } else if (id === 'C') {
      const [cx, cz] = at(1, 0);
      const canoe = mesh(cap(0.34, 2.2), MAT.canoe, cx, 0.62, cz, g);
      canoe.rotation.z = Math.PI / 2; canoe.position.x += 0.5; canoe.scale.set(1, 1, 0.62);
      const inner = mesh(cap(0.26, 2.0), MAT.canoeIn, cx, 0.72, cz, g);
      inner.rotation.z = Math.PI / 2; inner.position.x += 0.5; inner.scale.set(1, 1, 0.5);
      const [p1x, p1z] = at(1, 0);
      person(g, p1x, p1z, 0xf5c21a, 0x2b6fd9, null, 0);
      const [p2x, p2z] = at(2, 0);
      person(g, p2x, p2z, 0x3fae4a, 0x2b4a8f, null, 0);
      const [ex, ez] = at(1, 1);
      for (const [dx, dz] of [[-0.14, -0.18], [0.14, 0.14]]) {
        const fp = mesh(sph(0.13), M(0x8a6a42), ex + dx, 0.12, ez + dz, g);
        fp.scale.set(0.75, 0.28, 1.25); fp.castShadow = false;
      }
    } else if (id === 'L') {
      const log = mesh(cyl(0.36, 0.36, 4.6, 18), MAT.log, 0, 0.45, 0, g);
      log.rotation.x = Math.PI / 2;
      for (const dz of [-2.31, 2.31]) {
        const end = mesh(cyl(0.34, 0.34, 0.05, 18), MAT.logEnd, 0, 0.45, dz, g);
        end.rotation.x = Math.PI / 2;
      }
      dog(g, 0, 0.72, -0.4, 0);
      for (const dx of [-0.14, 0.14]) {
        const leg = mesh(cyl(0.09, 0.09, 0.7), M(0x2b6fd9), dx, 0.3, -2.08, g);
        leg.rotation.x = Math.PI / 2 - 0.25;
        mesh(box(0.14, 0.1, 0.24), MAT.bear, dx, 0.42, -2.34, g);
      }
      const head = mesh(sph(0.24), MAT.bear, 0, 0.42, 2.2, g); head.scale.set(0.95, 0.9, 1.1);
      for (const dx of [-0.16, 0.16]) mesh(sph(0.09), MAT.bear, dx, 0.64, 2.12, g);
    } else if (id === 'K') {
      const [fx, fz] = at(1, 1);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        const stone = mesh(sph(0.11, 10), MAT.rock, fx + Math.cos(a) * 0.34, 0.16, fz + Math.sin(a) * 0.34, g);
        stone.scale.y = 0.7;
      }
      for (let i = 0; i < 3; i++) {
        const log = mesh(cyl(0.06, 0.06, 0.62), MAT.log, fx, 0.18, fz, g);
        log.rotation.z = Math.PI / 2; log.rotation.y = i * Math.PI / 3;
      }
      mesh(cone(0.24, 0.62), MAT.flame, fx, 0.52, fz, g);
      mesh(cone(0.14, 0.44), MAT.flame2, fx + 0.05, 0.48, fz + 0.04, g);
      const [gx, gz] = at(1, 0);
      person(g, gx, gz, 0xf5c21a, 0x2b6fd9, null, Math.PI / 2);
      const guitar = mesh(sph(0.24), M(0xb06a28), gx + 0.24, 0.5, gz, g);
      guitar.scale.set(0.45, 1.05, 0.9);
      const neck = mesh(box(0.07, 0.55, 0.05), MAT.trunk, gx + 0.3, 0.82, gz - 0.16, g);
      neck.rotation.x = 0.5;
      const [kx, kz] = at(1, 2);
      person(g, kx, kz, 0x9b59d0, 0x7ed957, 0xff7a1a, -Math.PI / 2);
    } else if (id === 'F') {
      const [px, pz] = at(0, 0);
      const pond = mesh(cyl(0.5, 0.54, 0.09, 22), MAT.pond, px + 0.5, 0.14, pz + 0.5, g);
      pond.scale.set(1.35, 1, 1.35); pond.castShadow = false;
      const lobe = mesh(cyl(0.28, 0.3, 0.09, 18), MAT.pond, px + 0.78, 0.14, pz + 0.78, g);
      lobe.castShadow = false;
      const [fx, fz] = at(1, 1);
      const fish = mesh(sph(0.17), M(0x3fae4a), fx, 0.42, fz, g);
      fish.scale.set(0.7, 0.85, 1.7); fish.rotation.x = -0.7;
      const tail = mesh(cone(0.15, 0.26), M(0x2e7a3c), fx, 0.2, fz + 0.3, g);
      tail.rotation.x = 2.4; tail.scale.z = 0.4;
      const [ax, az] = at(1, 2);
      person(g, ax, az, 0xf5c21a, 0x2b6fd9, 0xd92b20, Math.PI);
      const rod = mesh(cyl(0.018, 0.028, 1.9, 8), MAT.trunk, ax - 0.15, 0.95, az - 0.55, g);
      rod.rotation.x = 0.85;
      const [ex, ez] = at(0, 1);
      for (const [dx, dz] of [[-0.14, -0.18], [0.14, 0.14]]) {
        const fp = mesh(sph(0.13), M(0x8a6a42), ex + dx, 0.12, ez + dz, g);
        fp.scale.set(0.75, 0.28, 1.25); fp.castShadow = false;
      }
    } else if (id === 'R') {
      const [rx, rz] = at(3, 0);
      const rock = mesh(new THREE.DodecahedronGeometry(0.46), MAT.rock, rx, 0.42, rz, g);
      rock.scale.set(1, 0.85, 1.05); rock.rotation.y = 0.5;
      const rock2 = mesh(new THREE.DodecahedronGeometry(0.24), MAT.rock, rx + 0.2, 0.28, rz + 0.22, g);
      rock2.scale.y = 0.8;
      const [kx, kz] = at(2, 0);
      person(g, kx, kz, 0xf5c21a, 0x7ed957, 0xff7a1a, -Math.PI / 3);
      const [tx, tz] = at(0, 0); tree(g, tx, tz, 0.95);
    } else if (id === 'W') {
      const [ax, az] = at(0, 0);
      person(g, ax, az, 0xd92b20, 0x2b4a8f, 0xd92b20, Math.PI / 4);
      const handle = mesh(cyl(0.035, 0.035, 0.7), MAT.trunk, ax + 0.16, 0.62, az + 0.12, g);
      handle.rotation.z = -0.7;
      mesh(box(0.24, 0.2, 0.06), MAT.rock, ax + 0.32, 0.88, az + 0.12, g);
      const [lx, lz] = at(0, 2);
      const rows = [[-0.22, 0.16], [0.05, 0.16], [0.32, 0.16], [-0.08, 0.4], [0.18, 0.4]];
      for (const [dx, dy] of rows) {
        const log = mesh(cyl(0.13, 0.13, 0.78, 12), MAT.log, lx + dx, dy, lz, g);
        log.rotation.x = Math.PI / 2;
        const end = mesh(cyl(0.115, 0.115, 0.04, 12), MAT.logEnd, lx + dx, dy, lz + 0.4, g);
        end.rotation.x = Math.PI / 2;
      }
      const [tx, tz] = at(2, 2); tree(g, tx, tz, 0.9);
    } else if (id === 'D') {
      const [bx, bz] = at(1, 1);
      // 침낭은 가운데 열(1,0~2)을 따라 세로로 눕는다. rotation.z로 돌리면
      // 가로로 누워 조각에 없는 (0,1)·(2,1) 칸까지 넘어간다.
      const bag = mesh(cap(0.36, 1.85), MAT.bag, bx, 0.34, bz + 0.1, g);
      bag.rotation.x = Math.PI / 2; bag.scale.set(1, 1, 0.72);
      for (let i = 0; i < 3; i++)
        mesh(box(0.62, 0.05, 0.07), M(0x174a96), bx, 0.56, bz - 0.5 + i * 0.62, g);
      mesh(sph(0.2), MAT.skin, bx, 0.48, bz - 1.18, g);
      const hair = mesh(sph(0.21), M(0xf5c21a), bx, 0.56, bz - 1.24, g);
      hair.scale.set(1, 0.72, 1);
      const swirl = mesh(new THREE.TorusGeometry(0.17, 0.055, 10, 22), M(0x7ed957), bx, 0.62, bz + 0.15, g);
      swirl.rotation.x = Math.PI / 2;
      const [tx, tz] = at(0, 0); tree(g, tx, tz, 0.9);
      const [ex, ez] = at(2, 2);
      for (const [dx, dz] of [[-0.14, -0.18], [0.14, 0.14]]) {
        const fp = mesh(sph(0.13), M(0x8a6a42), ex + dx, 0.12, ez + dz, g);
        fp.scale.set(0.75, 0.28, 1.25); fp.castShadow = false;
      }
    } else if (id === 'S') {
      const [sx, sz] = at(3, 0);
      // 머리·꼬리가 칸(반폭 0.5) 밖으로 나가지 않게 몸을 줄여 칸 안에 넣는다
      const body = mesh(cap(0.18, 0.34), MAT.black, sx, 0.3, sz - 0.02, g);
      body.rotation.x = Math.PI / 2;
      mesh(sph(0.15), MAT.black, sx, 0.36, sz + 0.34, g);
      const stripe = mesh(box(0.13, 0.06, 0.62), MAT.white, sx, 0.47, sz - 0.02, g);
      stripe.rotation.x = 0.08;
      const tail = mesh(cone(0.15, 0.5), MAT.black, sx, 0.5, sz - 0.33, g);
      tail.rotation.x = -0.55;
      const tailStripe = mesh(cone(0.075, 0.42), MAT.white, sx, 0.54, sz - 0.38, g);
      tailStripe.rotation.x = -0.55;
      const [kx, kz] = at(2, 0);
      person(g, kx, kz, 0x2f9be8, 0xf5c21a, null, Math.PI);
      for (const [cx, cy] of [[0, 1], [1, 1]]) { const [x, z] = at(cx, cy); tree(g, x, z, 0.9); }
    } else if (id === 'A') {
      for (const [cx, cy] of [[1, 0], [1, 1]]) { const [x, z] = at(cx, cy); tree(g, x, z, 1); }
      const [x2, z2] = at(1, 0); tree(g, x2 + 0.2, z2 + 0.16, 0.55);
      for (const [cx, cy] of [[2, 2]]) {
        const [ex, ez] = at(cx, cy);
        for (const [dx, dz] of [[-0.14, -0.18], [0.14, 0.14]]) {
          const fp = mesh(sph(0.13), M(0x8a6a42), ex + dx, 0.12, ez + dz, g);
          fp.scale.set(0.75, 0.28, 1.25); fp.castShadow = false;
        }
      }
    } else if (id === 'G') {
      for (const [cx, cy] of [[0, 1], [1, 2]]) { const [x, z] = at(cx, cy); tree(g, x, z, 0.95); }
      const [x2, z2] = at(1, 2); tree(g, x2 + 0.2, z2 + 0.16, 0.55);
      const [ex, ez] = at(0, 0);
      for (const [dx, dz] of [[-0.14, -0.18], [0.14, 0.14]]) {
        const fp = mesh(sph(0.13), M(0x8a6a42), ex + dx, 0.12, ez + dz, g);
        fp.scale.set(0.75, 0.28, 1.25); fp.castShadow = false;
      }
    }
  }

  function nameSprite(piece) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = 'rgba(255,250,238,.92)';
    ctx.strokeStyle = piece.edge; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(8, 14, 240, 68, 30); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2c2114';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(piece.short, 128, 50);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sp.renderOrder = 10;
    sp.scale.set(1.15, 0.43, 1);
    sp.visible = false;
    scene.add(sp);
    return sp;
  }
  const pieceObjs = {};
  for (const piece of PIECES) {
    const mw = Math.max(...piece.cells.map(c => c[0])) + 1;
    const mh = Math.max(...piece.cells.map(c => c[1])) + 1;
    const g = new THREE.Group();
    g.userData.id = piece.id;
    // 조각마다 바탕색이 다르다: 보드에 모여도 한눈에 구분된다
    const baseMat = M(new THREE.Color(piece.color).getHex());
    const edgeMat = M(new THREE.Color(piece.edge).getHex());
    const cellGeo = box(0.94, 0.18, 0.94);
    const edgeGeo = box(1.0, 0.1, 1.0);
    for (const [cx, cy] of piece.cells) {
      // 아래에 진한 윤곽판을 깔아 조각 경계가 또렷하게 보인다
      mesh(edgeGeo, edgeMat, cx - (mw - 1) / 2, -0.05, cy - (mh - 1) / 2, g);
      const cell = mesh(cellGeo, baseMat, cx - (mw - 1) / 2, 0.02, cy - (mh - 1) / 2, g);
      cell.userData.id = piece.id;
    }
    const at = (cx, cy) => [cx - (mw - 1) / 2, cy - (mh - 1) / 2];
    decoFor(piece, g, at);
    // 선택 시 나머지를 어둡게 할 수 있게 재질을 조각별로 복제하고 원래 색을 기억
    const mats = [];
    g.traverse(o => {
      o.userData.id = piece.id;
      if (o.material && o.material.color) {
        o.material = o.material.clone();
        o.userData.baseColor = o.material.color.getHex();
        mats.push(o);
      }
    });
    scene.add(g);
    pieceObjs[piece.id] = {
      piece, group: g, baseMat, edgeMat, mats, mw, mh,
      label: nameSprite(piece),
      target: new THREE.Vector3(), targetScale: 1, visualRot: 0, targetRot: 0,
    };
  }

  /* ---------- 레이아웃 ---------- */
  const TRAY_ORDER = ['T', 'C', 'L', 'K', 'F', 'R', 'W', 'D', 'S', 'A', 'G'];
  let layout = null;
  function computeLayout(aspect) {
    if (aspect >= 1.0) {
      const slots = {};
      TRAY_ORDER.forEach((id, i) => {
        // 텐트(세로 4칸) 아래 통나무(세로 5칸)가 겹치지 않는 간격
        slots[id] = [3.45 + (i % 2) * 3.3, -5.3 + Math.floor(i / 2) * 2.12];
      });
      return { board: [-3.6, 0], slots, trayScale: 0.45,
        bounds: { x: [-8.6, 8.4], z: [-6.6, 6.6] },
        mat: { x: 4.75, z: 0, w: 7.3, d: 12.9 } };
    }
    const slots = {};
    TRAY_ORDER.forEach((id, i) => {
      slots[id] = [-3.7 + (i % 3) * 3.7, 4.7 + Math.floor(i / 3) * 2.4];
    });
    return { board: [0, -3.1], slots, trayScale: 0.5,
      bounds: { x: [-5.4, 5.4], z: [-9.6, 13.2] },
      mat: { x: 0, z: 8.1, w: 11.4, d: 9.6 } };
  }
  const azimuth = 0, elevation = 0.98; // 고정 시점: 판이 움직이지 않는다
  function fitCamera() {
    const b = layout.bounds;
    const center = new THREE.Vector3((b.x[0] + b.x[1]) / 2, 0, (b.z[0] + b.z[1]) / 2);
    const corners = [];
    for (const x of b.x) for (const z of b.z) corners.push(new THREE.Vector3(x, 0, z));
    corners.push(new THREE.Vector3(center.x, 2.2, center.z));
    let lo = 6, hi = 60;
    for (let i = 0; i < 28; i++) {
      const d = (lo + hi) / 2;
      placeCamera(center, d);
      camera.updateMatrixWorld();
      const fits = corners.every(c => {
        const v = c.clone().project(camera);
        return Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97;
      });
      if (fits) hi = d; else lo = d;
    }
    placeCamera(center, hi);
  }
  function placeCamera(center, d) {
    camera.position.set(
      center.x + Math.sin(azimuth) * Math.cos(elevation) * d,
      Math.sin(elevation) * d,
      center.z + Math.cos(azimuth) * Math.cos(elevation) * d);
    camera.lookAt(center.x, 0, center.z);
  }

  function dims(id, rot) {
    const o = pieceObjs[id];
    return rot % 2 ? [o.mh, o.mw] : [o.mw, o.mh];
  }
  function placedCenter(id) {
    const st = state[id];
    const [rw, rh] = dims(id, st.rot);
    return new THREE.Vector3(
      layout.board[0] + st.x + (rw - 1) / 2 - (W - 1) / 2,
      BOARD_TOP + 0.1,
      layout.board[1] + st.y + (rh - 1) / 2 - (H - 1) / 2);
  }
  function syncTargets(snap = false) {
    for (const id in pieceObjs) {
      const o = pieceObjs[id], st = state[id];
      const isSel = game.selected === id;
      if (st.placed) {
        const c = placedCenter(id);
        const [vx, vz] = boardView.apply(c.x, c.z);
        o.target.set(vx, (BOARD_TOP + 0.1 + (isSel ? 0.3 : 0)) * boardView.scale, vz);
        o.targetScale = boardView.scale;
      } else {
        const [sx, sz] = layout.slots[id];
        const [vx, vz] = trayView.apply(sx, sz);
        o.target.set(vx, isSel ? 0.6 : 0.16, vz);
        o.targetScale = layout.trayScale * trayView.scale * (isSel ? 1.14 : 1);
      }
      // 선택된 조각은 밝게+주황 발광, 나머지는 살짝 어둡게
      const dim = game.selected && !isSel ? (st.placed ? 0.62 : 0.8) : 1;
      for (const m of o.mats) {
        m.material.color.set(m.userData.baseColor).multiplyScalar(isSel ? 1.12 : dim);
        if (m.material.emissive) {
          m.material.emissive.set(isSel ? 0xcc5500 : 0x000000);
          m.material.emissiveIntensity = isSel ? 0.3 : 0;
        }
      }
      // 이름표: 보관함 조각도 작게 달아 색이 비슷한 조각을 구분한다.
      // 보드에 놓인 조각은 작게, 선택되면 크게.
      o.label.visible = true;
      if (o.label.visible) {
        const ls = (isSel ? 1.7 : st.placed ? 1.05 : 0.9) * o.targetScale;
        o.label.scale.set(1.15 * ls, 0.43 * ls, 1);
        o.label.position.set(o.target.x, o.target.y + 1.55 * o.targetScale, o.target.z);
      }
      const baseRot = st.rot * Math.PI / 2 + (st.placed ? boardView.angle : 0);
      o.targetRot = baseRot + Math.round((o.targetRot - baseRot) / (2 * Math.PI)) * 2 * Math.PI;
      if (snap) {
        o.group.position.copy(o.target);
        o.group.scale.setScalar(o.targetScale);
        o.visualRot = o.targetRot;
        o.group.rotation.y = o.visualRot;
      }
    }
    updateStatus();
  }
  let trayHighlightUntil = 0;
  function afterConfirm() {
    trayHighlightUntil = performance.now() + 1600;
    setTimeout(() => refresh(), 1650);
  }
  function updateStatus() {
    const n = game.placedCount();
    const pv = game.preview;
    if (n === PIECES.length) statusEl.textContent = '🎉 완성! 캠핑장이 다 찼어요.';
    else if (pv) statusEl.textContent = game.previewValid()
      ? '미리보기 중 — 다시 누르면 그 자리에 놓여요. 끌어서 옮길 수도 있어요.'
      : '그 자리엔 놓을 수 없어요. 끌어서 옮겨보세요.';
    else if (game.selected) statusEl.textContent =
      `${byId[game.selected].name} 선택 — 보드 칸을 누르거나 끌어서 자리를 고르세요. (${n}/${PIECES.length})`;
    else if (trayHighlightUntil > performance.now()) statusEl.textContent =
      `놓였어요! 다음 조각을 고르세요. (${n}/${PIECES.length})`;
    else statusEl.textContent = `조각을 눌러 고르세요. (${n}/${PIECES.length})`;
    statusEl.className = n === PIECES.length ? 'done' : '';
    document.getElementById('confirm').disabled = !game.previewValid();
    document.getElementById('cancel').disabled = !pv;
    document.getElementById('rotate').disabled = !game.selected;
    document.getElementById('remove').disabled =
      !(game.selected && state[game.selected].placed);
  }

  /* 보드판/보관함 시점 변환을 실제 오브젝트에 반영 */
  function applyView() {
    const [bx, bz] = boardView.apply(layout.board[0], layout.board[1]);
    boardGroup.position.set(bx, 0, bz);
    boardGroup.rotation.y = boardView.angle;
    boardGroup.scale.setScalar(boardView.scale);
    const [mx, mz] = trayView.apply(layout.mat.x, layout.mat.z);
    trayMat.position.set(mx, 0.04, mz);
    trayMat.scale.set(layout.mat.w * trayView.scale, 1, layout.mat.d * trayView.scale);
  }

  /* 고스트 (스냅 미리보기) */
  const ghostGroup = new THREE.Group(); scene.add(ghostGroup);
  function fillGhost(group, id, gx, gy, rot, color, opacity) {
    group.clear();
    for (const [cx, cy] of game.cellsOf(id, rot)) {
      const m = new THREE.Mesh(box(0.94, 0.06, 0.94),
        new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.5 }));
      const [vx, vz] = boardView.apply(
        layout.board[0] + gx + cx - (W - 1) / 2,
        layout.board[1] + gy + cy - (H - 1) / 2);
      m.position.set(vx, (BOARD_TOP + 0.04) * boardView.scale, vz);
      m.scale.setScalar(boardView.scale);
      m.rotation.y = boardView.angle;
      group.add(m);
    }
  }

  /* ---------- 조작: 탭 선택 -> 칸 탭 미리보기 -> 확정/취소 ----------
     보드판은 핀치 확대 + 비틀기/드래그 회전, 보관함은 핀치 확대만.
     탭(한 손가락, 짧고 안 움직임)만 선택·미리보기로 간다. */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BOARD_TOP);
  let previewClone = null, previewCloneKey = '';

  function refresh(snap = false) {
    syncTargets(snap);
    updatePreview();
  }
  /* 미리보기: 반투명 조각 복제 + 초록/빨강 칸. 확정 전에는 원래 조각이 그대로 있다. */
  function updatePreview() {
    const pv = game.preview;
    if (!pv) {
      ghostGroup.clear();
      if (previewClone) { scene.remove(previewClone); previewClone = null; previewCloneKey = ''; }
      return;
    }
    const valid = game.previewValid();
    fillGhost(ghostGroup, pv.id, pv.x, pv.y, pv.rot, valid ? 0x2ecc71 : 0xe74c3c, 0.55);
    const key = pv.id + ':' + pv.rot;
    if (!previewClone || previewCloneKey !== key) {
      if (previewClone) scene.remove(previewClone);
      previewClone = pieceObjs[pv.id].group.clone(true);
      previewClone.traverse(o => {
        o.castShadow = false; o.receiveShadow = false;
        if (o.material) {
          o.material = o.material.clone();
          o.material.transparent = true;
          o.material.opacity = 0.86;
          o.material.depthWrite = false;
          if (o.material.color) o.userData.baseColor = o.material.color.getHex();
        }
      });
      previewClone.scale.setScalar(boardView.scale);
      scene.add(previewClone);
      previewCloneKey = key;
    }
    const [rw, rh] = dims(pv.id, pv.rot);
    const [pvx, pvz] = boardView.apply(
      layout.board[0] + pv.x + (rw - 1) / 2 - (W - 1) / 2,
      layout.board[1] + pv.y + (rh - 1) / 2 - (H - 1) / 2);
    previewClone.position.set(pvx, (BOARD_TOP + 0.34) * boardView.scale, pvz);
    previewClone.scale.setScalar(boardView.scale);
    previewClone.rotation.y = pv.rot * Math.PI / 2 + boardView.angle;
    previewClone.traverse(o => {
      if (o.material && o.material.emissive) {
        o.material.emissive.set(valid ? 0x1d8a3a : 0xc0392b);
        o.material.emissiveIntensity = 0.22;
        if (o.material.color && o.userData.baseColor !== undefined)
          o.material.color.set(o.userData.baseColor)
            .lerp(new THREE.Color(valid ? 0x2ecc71 : 0xe74c3c), 0.22);
      }
    });
  }

  function pointerRay(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray;
  }
  function planePoint(e) {
    const p = new THREE.Vector3();
    boardPlane.constant = -BOARD_TOP * boardView.scale;
    return pointerRay(e).ray.intersectPlane(boardPlane, p) ? p : null;
  }
  function boardCellAt(e) {
    const p = planePoint(e);
    if (!p) return null;
    const [ux, uz] = boardView.invert(p.x, p.z); // 확대·회전 상태에서도 원래 칸으로
    const cx = Math.floor(ux - layout.board[0] + W / 2);
    const cy = Math.floor(uz - layout.board[1] + H / 2);
    return (cx >= 0 && cx < W && cy >= 0 && cy < H) ? [cx, cy] : null;
  }
  /* 제스처가 보드판에서 시작됐는지 보관함에서 시작됐는지 판정 */
  function regionAt(e) {
    pointerRay(e);
    const hits = ray.intersectObjects(PIECES.map(p => pieceObjs[p.id].group), true);
    const hit = hits.find(h => h.object.userData.id);
    if (hit) return state[hit.object.userData.id].placed ? 'board' : 'tray';
    const p = planePoint(e);
    if (!p) return 'tray';
    const [ux, uz] = boardView.invert(p.x, p.z);
    return (Math.abs(ux - layout.board[0]) <= 4.4 && Math.abs(uz - layout.board[1]) <= 6.5)
      ? 'board' : 'tray';
  }
  function boardCenterScreen() {
    const [bx, bz] = boardView.apply(layout.board[0], layout.board[1]);
    const v = new THREE.Vector3(bx, BOARD_TOP * boardView.scale, bz).project(camera);
    const r = el.getBoundingClientRect();
    return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height];
  }
  function handleTap(e) {
    const cell = boardCellAt(e);
    // 미리보기 위를 다시 누르면 그 자리에서 바로 확정
    if (cell && game.preview && game.previewCoversCell(cell[0], cell[1])) {
      if (game.tapCell(cell[0], cell[1]) === 'confirmed') afterConfirm();
      refresh();
      return;
    }
    pointerRay(e);
    const hits = ray.intersectObjects(PIECES.map(p => pieceObjs[p.id].group), true);
    const hit = hits.find(h => h.object.userData.id);
    const hitId = hit && hit.object.userData.id;
    // 보관함 조각, 또는 선택이 없거나 같은 조각이면 그 조각을 고른다.
    // 다른 조각이 선택된 상태에서 보드 조각을 누르면 그 칸으로 미리보기 이동.
    if (hitId && !state[hitId].locked &&
        (!game.selected || game.selected === hitId || !state[hitId].placed)) {
      game.select(hitId);
    } else if (game.selected) {
      if (cell) game.previewAtCell(cell[0], cell[1]);
    }
    refresh();
  }
  const el = renderer.domElement;
  const pointers = new Map();
  let downAt = null, gestureRegion = null, gestureMoved = false;
  let lastPinch = null, lastDragAngle = null, lastPinchFocal = null;
  let downHitId = null, previewDrag = false, longPressTimer = null;
  /* 드래그 미리보기: 손가락보다 살짝 위(64px) 지점을 자리로 본다 */
  function dragPreviewTo(e) {
    const p = planePoint({ clientX: e.clientX, clientY: e.clientY - 64 });
    if (!p) return;
    const [ux, uz] = boardView.invert(p.x, p.z);
    game.previewAtPoint(ux - layout.board[0] + (W - 1) / 2, uz - layout.board[1] + (H - 1) / 2);
    refresh();
  }
  function hitIdAt(e) {
    pointerRay(e);
    const hits = ray.intersectObjects(PIECES.map(p => pieceObjs[p.id].group), true);
    const hit = hits.find(h => h.object.userData.id);
    return hit ? hit.object.userData.id : null;
  }
  function viewChanged() { applyView(); refresh(true); }
  el.addEventListener('pointerdown', e => {
    el.setPointerCapture && el.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      downAt = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
      gestureRegion = regionAt(e);
      downHitId = hitIdAt(e);
      gestureMoved = false; previewDrag = false; lastPinch = null;
      const [cx, cy] = boardCenterScreen();
      lastDragAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
      // 미리보기를 길게 누르면 취소
      const cell = boardCellAt(e);
      if (cell && game.preview && game.previewCoversCell(cell[0], cell[1])) {
        clearTimeout(longPressTimer);
        longPressTimer = setTimeout(() => {
          if (!gestureMoved && game.cancel()) {
            downAt = null; // 뒤따르는 탭으로 다시 미리보기가 생기지 않게
            refresh();
          }
        }, 550);
      }
    } else if (pointers.size === 2) {
      gestureMoved = true; // 두 손가락이면 탭 아님
      previewDrag = false;
      clearTimeout(longPressTimer);
      downAt = null;
      lastPinch = [...pointers.values()];
      lastPinchFocal = null;
    }
  });
  el.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && lastPinch) {
      const curr = [...pointers.values()];
      const d = window.CC.pinchDelta(lastPinch, curr);
      lastPinch = curr;
      const focal = planePoint({ clientX: d.mid.x, clientY: d.mid.y });
      if (!focal) return;
      const view = gestureRegion === 'board' ? boardView : trayView;
      // 두 손가락 중심이 움직인 만큼 따라 옮긴다 (확대 후 반대쪽 보기)
      if (lastPinchFocal) view.panBy(focal.x - lastPinchFocal.x, focal.z - lastPinchFocal.z);
      lastPinchFocal = focal;
      view.zoomAt(focal.x, focal.z, d.factor);
      // 보드판만 비틀어 회전, 보관함은 확대만
      if (gestureRegion === 'board') boardView.rotateAt(focal.x, focal.z, -d.angleDelta);
      viewChanged();
    } else if (pointers.size === 1 && downAt &&
        Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 14 &&
        (game.selected && (gestureRegion === 'board' || downHitId === game.selected) ||
         downHitId && (!game.selected || !state[downHitId].placed))) {
      // 조각을 바로 끌면 그 조각이 선택되면서 미리보기가 손가락을 따라온다.
      // (먼저 눌러 고르고 다시 끌어야 하던 반복 제거. 다른 보드 조각을
      //  끄는 경우는 기존대로 선택된 조각의 미리보기 이동으로 본다)
      // 보드 회전은 빈 보드를 끌 때, 또는 두 손가락 비틀기.
      if (downHitId && game.selected !== downHitId &&
          (!game.selected || !state[downHitId].placed)) game.select(downHitId);
      gestureMoved = true; previewDrag = true;
      clearTimeout(longPressTimer);
      dragPreviewTo(e);
    } else if (pointers.size === 1 && downAt && gestureRegion === 'board') {
      // 보드판 한 손가락 드래그 = 판 중심 기준 회전 (탭과 구분: 움직여야 회전)
      const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
      const [cx, cy] = boardCenterScreen();
      const ang = Math.atan2(e.clientY - cy, e.clientX - cx);
      let da = ang - lastDragAngle;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      lastDragAngle = ang;
      if (moved > 14 || gestureMoved) {
        gestureMoved = true;
        const [fx, fz] = boardView.apply(layout.board[0], layout.board[1]);
        boardView.rotateAt(fx, fz, -da);
        viewChanged();
      }
    }
  });
  function endPointer(e) {
    const wasTap = pointers.size === 1 && downAt && e.pointerId === downAt.id &&
      !gestureMoved &&
      window.CC.isTap(Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y),
        performance.now() - downAt.t, 1);
    pointers.delete(e.pointerId);
    if (pointers.size < 2) { lastPinch = null; lastPinchFocal = null; }
    // 드래그를 놓으면 그 자리 미리보기 유지 (확정은 재탭/확정 버튼)
    if (pointers.size === 0) {
      downAt = null; gestureRegion = null; gestureMoved = false;
      previewDrag = false; downHitId = null;
      clearTimeout(longPressTimer);
    }
    if (wasTap && e.type === 'pointerup') handleTap(e);
  }
  el.addEventListener('pointerup', endPointer);
  el.addEventListener('pointercancel', endPointer);
  el.addEventListener('wheel', e => {
    e.preventDefault();
    const focal = planePoint(e);
    if (!focal) return;
    const view = regionAt(e) === 'board' ? boardView : trayView;
    view.zoomAt(focal.x, focal.z, Math.exp(-e.deltaY * 0.0015));
    viewChanged();
  }, { passive: false });
  const viewResetBtn = document.getElementById('viewreset');
  if (viewResetBtn) viewResetBtn.addEventListener('click', () => {
    boardView.reset(); trayView.reset(); viewChanged();
  });

  document.getElementById('confirm').addEventListener('click', () => { if (game.confirm()) afterConfirm(); refresh(); });
  document.getElementById('cancel').addEventListener('click', () => { game.cancel(); refresh(); });
  document.getElementById('remove').addEventListener('click', () => { game.removeSelected(); refresh(); });
  document.getElementById('rotate').addEventListener('click', () => { game.rotate(); refresh(); });
  document.getElementById('reset').addEventListener('click', () => reset());
  window.addEventListener('keydown', e => {
    if (e.key === 'r' || e.key === 'R') { game.rotate(); refresh(); }
    if (e.key === 'Enter') { if (game.confirm()) afterConfirm(); refresh(); }
    if (e.key === 'Escape') { game.cancel(); refresh(); }
  });

  function reset() {
    game.reset();
    for (const id in pieceObjs) pieceObjs[id].targetRot = state[id].rot * Math.PI / 2;
    refresh(true);
  }

  /* ---------- 크기/렌더 루프 ---------- */
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const next = computeLayout(camera.aspect);
    const changed = !layout || (next.board[0] === 0) !== (layout.board[0] === 0);
    layout = next;
    if (changed) { boardView.reset(); trayView.reset(); }
    applyView();
    fitCamera();
    refresh(changed);
  }
  new ResizeObserver(resize).observe(container);

  const clock = new THREE.Clock();
  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    const k = 1 - Math.exp(-dt * 10);
    for (const id in pieceObjs) {
      const o = pieceObjs[id];
      o.group.position.lerp(o.target, k);
      const s = o.group.scale.x + (o.targetScale - o.group.scale.x) * k;
      o.group.scale.setScalar(s);
      o.visualRot += (o.targetRot - o.visualRot) * k;
      o.group.rotation.y = o.visualRot;
    }
    // 확정 직후 보관함 매트를 주황으로 밝혀 다음 조각 고르기를 돕는다
    if (trayMat.material) {
      const hl = trayHighlightUntil > performance.now();
      trayMat.material.color.set(hl ? 0xf0a840 : 0xcbb489);
      if (trayMat.material.emissive) {
        trayMat.material.emissive.set(hl ? 0xcc6600 : 0x000000);
        trayMat.material.emissiveIntensity = hl ? 0.35 + 0.2 * Math.sin(performance.now() / 120) : 0;
      }
    }
    renderer.render(scene, camera);
  }

  layout = computeLayout(1.4);
  reset();
  resize(); // 데모 확대가 레이아웃 전환 초기화에 지워지지 않게 먼저 맞춘다
  const demo = params.get('demo');
  if (demo === 'placed' || demo === 'full' || demo === 'preview' || demo === 'zoom') {
    const ids = demo === 'full' ? PIECES.map(p => p.id) : demo === 'preview' ? ['F', 'C', 'D', 'S'] : ['F', 'R', 'C', 'L', 'K', 'D', 'S', 'W'];
    for (const id of ids) {
      const p = byId[id];
      state[id] = { placed: true, x: p.sol.x, y: p.sol.y, rot: p.sol.rot, locked: state[id].locked };
    }
    if (demo === 'preview') {
      game.select('T');
      game.preview = { id: 'T', x: byId.T.sol.x, y: byId.T.sol.y, rot: byId.T.sol.rot };
    }
    if (demo === 'zoom') {
      boardView.zoomAt(layout.board[0], layout.board[1], 1.55);
      boardView.rotateAt(layout.board[0], layout.board[1], -0.5);
      trayView.zoomAt(layout.mat.x, layout.mat.z, 1.35);
      applyView();
    }
    refresh(true);
  }
  tick();
  window.__CC3D_READY__ = true;
}

boot();
