/* Crazy Campers 3D 씬 (Three.js)
   데이터·게임 로직은 app.js의 CC.createGame()을 그대로 쓰고,
   표현과 조작만 3D로 교체한다. CDN/WebGL 실패 시 2.5D(init2D)로 폴백. */
const params = new URLSearchParams(location.search);
const statusEl = document.getElementById('status');

function fallback(reason) {
  document.getElementById('gl').style.display = 'none';
  document.getElementById('scene').style.display = 'block';
  document.querySelector('.note').textContent =
    '3D를 불러오지 못해 2.5D 화면으로 보여줘요.';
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
      const [cx, cz] = at(1, 1);
      const tent = mesh(cone(1.98, 1.55, 4), MAT.tent, cx, 0.09 + 0.775, cz, g);
      tent.rotation.y = Math.PI / 4;
      mesh(sph(0.09), MAT.tentDoor, cx, 1.68, cz, g);
      const doorShape = new THREE.Shape();
      doorShape.moveTo(-0.34, 0); doorShape.lineTo(0.34, 0); doorShape.lineTo(0, 0.85); doorShape.closePath();
      const door = new THREE.Mesh(new THREE.ShapeGeometry(doorShape), MAT.tentDoor);
      door.position.set(cx, 0.1, cz + 1.24); door.rotation.x = -0.42;
      g.add(door);
      const [bx, bz] = at(1, 3); bear(g, bx, bz, 0, 0.95);
    } else if (id === 'C') {
      const [cx, cz] = at(1, 1);
      const canoe = mesh(cap(0.34, 2.7), MAT.canoe, cx, 0.62, cz + 0.5, g);
      canoe.rotation.x = Math.PI / 2; canoe.scale.set(0.62, 1, 1);
      const inner = mesh(cap(0.26, 2.5), MAT.canoeIn, cx, 0.72, cz + 0.5, g);
      inner.rotation.x = Math.PI / 2; inner.scale.set(0.5, 1, 1);
      const [px, pz] = at(0, 2);
      person(g, px + 0.25, pz - 0.55, 0xf5c21a, 0x2b6fd9, null, Math.PI / 2);
      person(g, px + 0.25, pz + 0.55, 0x3fae4a, 0x2b4a8f, null, Math.PI / 2);
    } else if (id === 'L') {
      const log = mesh(cyl(0.36, 0.36, 4.6, 18), MAT.log, 0, 0.45, 0, g);
      log.rotation.x = Math.PI / 2;
      for (const dz of [-2.31, 2.31]) {
        const end = mesh(cyl(0.34, 0.34, 0.05, 18), MAT.logEnd, 0, 0.45, dz, g);
        end.rotation.x = Math.PI / 2;
      }
      dog(g, 0, 0.72, -0.4, 0);
      for (const dx of [-0.14, 0.14]) {
        const leg = mesh(cyl(0.09, 0.09, 0.85), M(0x2b6fd9), dx, 0.3, -2.5, g);
        leg.rotation.x = Math.PI / 2 - 0.25;
        mesh(box(0.14, 0.1, 0.26), MAT.bear, dx, 0.42, -2.9, g);
      }
      const head = mesh(sph(0.26), MAT.bear, 0, 0.42, 2.5, g); head.scale.set(0.95, 0.9, 1.1);
      for (const dx of [-0.16, 0.16]) mesh(sph(0.09), MAT.bear, dx, 0.64, 2.4, g);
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
      const [gx, gz] = at(0, 1);
      person(g, gx, gz, 0xf5c21a, 0x2b6fd9, null, Math.PI / 2);
      const guitar = mesh(sph(0.24), M(0xb06a28), gx + 0.24, 0.5, gz, g);
      guitar.scale.set(0.45, 1.05, 0.9);
      const neck = mesh(box(0.07, 0.55, 0.05), MAT.trunk, gx + 0.3, 0.82, gz - 0.16, g);
      neck.rotation.x = 0.5;
      const [kx, kz] = at(2, 1);
      person(g, kx, kz, 0x9b59d0, 0x7ed957, 0xff7a1a, -Math.PI / 2);
    } else if (id === 'F') {
      const [px, pz] = at(0, 0);
      const pond = mesh(cyl(0.58, 0.62, 0.09, 22), MAT.pond, px + 0.15, 0.14, pz + 0.2, g);
      pond.scale.set(1.25, 1, 1.45); pond.castShadow = false;
      const lobe = mesh(cyl(0.34, 0.37, 0.09, 18), MAT.pond, px + 0.62, 0.14, pz + 0.72, g);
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
    } else if (id === 'R') {
      const [rx, rz] = at(3, 0);
      const rock = mesh(new THREE.DodecahedronGeometry(0.52), MAT.rock, rx, 0.42, rz, g);
      rock.scale.set(1, 0.85, 1.3); rock.rotation.y = 0.5;
      const rock2 = mesh(new THREE.DodecahedronGeometry(0.3), MAT.rock, rx + 0.42, 0.28, rz + 0.3, g);
      rock2.scale.y = 0.8;
      const [kx, kz] = at(2, 0);
      person(g, kx, kz, 0xf5c21a, 0x7ed957, 0xff7a1a, -Math.PI / 3);
      const [tx, tz] = at(0, 0); tree(g, tx, tz, 0.95);
    } else if (id === 'W') {
      const [ax, az] = at(0, 0);
      person(g, ax, az, 0xd92b20, 0x2b4a8f, 0xd92b20, Math.PI / 4);
      const handle = mesh(cyl(0.035, 0.035, 0.85), MAT.trunk, ax + 0.3, 0.62, az + 0.12, g);
      handle.rotation.z = -0.7;
      mesh(box(0.3, 0.2, 0.06), MAT.rock, ax + 0.58, 0.92, az + 0.12, g);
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
      const bag = mesh(cap(0.36, 1.85), MAT.bag, bx, 0.34, bz + 0.1, g);
      bag.rotation.x = Math.PI / 2; bag.scale.set(1, 1, 0.72);
      for (let i = 0; i < 3; i++)
        mesh(box(0.62, 0.05, 0.07), M(0x174a96), bx, 0.56, bz - 0.55 + i * 0.62, g);
      mesh(sph(0.21), MAT.skin, bx, 0.48, bz - 1.18, g);
      const hair = mesh(sph(0.22), M(0xf5c21a), bx, 0.56, bz - 1.24, g);
      hair.scale.set(1, 0.72, 1);
      const swirl = mesh(new THREE.TorusGeometry(0.17, 0.055, 10, 22), M(0x7ed957), bx, 0.62, bz + 0.25, g);
      swirl.rotation.x = Math.PI / 2;
      const [tx, tz] = at(0, 0); tree(g, tx, tz, 0.9);
    } else if (id === 'S') {
      const [sx, sz] = at(1, 2);
      const body = mesh(cap(0.2, 0.42), MAT.black, sx, 0.3, sz, g);
      body.rotation.x = Math.PI / 2;
      mesh(sph(0.17), MAT.black, sx, 0.36, sz + 0.42, g);
      const stripe = mesh(box(0.13, 0.06, 0.78), MAT.white, sx, 0.5, sz - 0.02, g);
      stripe.rotation.x = 0.08;
      const tail = mesh(cone(0.17, 0.55), MAT.black, sx, 0.5, sz - 0.46, g);
      tail.rotation.x = -0.55;
      const tailStripe = mesh(cone(0.085, 0.46), MAT.white, sx, 0.54, sz - 0.52, g);
      tailStripe.rotation.x = -0.55;
      const [kx, kz] = at(1, 0);
      person(g, kx, kz, 0x2f9be8, 0xf5c21a, null, Math.PI);
      const [tx, tz] = at(0, 0); tree(g, tx, tz, 0.9);
    } else if (id === 'A') {
      for (const [cx, cy] of [[0, 0], [1, 1], [3, 2]]) { const [x, z] = at(cx, cy); tree(g, x, z, 1); }
      const [x, z] = at(2, 2); tree(g, x, z, 0.62);
    } else if (id === 'B') {
      for (const [cx, cy] of [[1, 0], [0, 1], [2, 1]]) { const [x, z] = at(cx, cy); tree(g, x, z, 0.95); }
      const [x, z] = at(1, 1); tree(g, x, z, 0.62);
    }
  }

  const pieceObjs = {};
  for (const piece of PIECES) {
    const mw = Math.max(...piece.cells.map(c => c[0])) + 1;
    const mh = Math.max(...piece.cells.map(c => c[1])) + 1;
    const g = new THREE.Group();
    g.userData.id = piece.id;
    const baseMat = MAT.piece.clone();
    const cellGeo = box(0.97, 0.18, 0.97);
    for (const [cx, cy] of piece.cells) {
      const cell = mesh(cellGeo, baseMat, cx - (mw - 1) / 2, 0, cy - (mh - 1) / 2, g);
      cell.userData.id = piece.id;
    }
    const at = (cx, cy) => [cx - (mw - 1) / 2, cy - (mh - 1) / 2];
    decoFor(piece, g, at);
    g.traverse(o => { o.userData.id = piece.id; });
    scene.add(g);
    pieceObjs[piece.id] = {
      piece, group: g, baseMat, mw, mh,
      target: new THREE.Vector3(), targetScale: 1, visualRot: 0, targetRot: 0,
    };
  }

  /* ---------- 레이아웃 ---------- */
  const TRAY_ORDER = ['T', 'C', 'L', 'K', 'F', 'R', 'W', 'D', 'S', 'A', 'B'];
  let layout = null;
  function computeLayout(aspect) {
    if (aspect >= 1.0) {
      const slots = {};
      TRAY_ORDER.forEach((id, i) => {
        slots[id] = [3.45 + (i % 2) * 3.3, -5.1 + Math.floor(i / 2) * 2.05];
      });
      return { board: [-3.6, 0], slots, trayScale: 0.48,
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
  let azimuth = 0, elevation = 0.98, zoom = 1;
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
    placeCamera(center, hi / zoom);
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
      if (drag && drag.id === id) continue;
      if (st.placed) {
        o.target.copy(placedCenter(id));
        o.targetScale = 1;
      } else {
        const [sx, sz] = layout.slots[id];
        o.target.set(sx, 0.16, sz);
        o.targetScale = layout.trayScale;
      }
      o.baseMat.color.set(st.locked ? 0xbd9257 : (game.selected === id ? 0xe8b878 : 0xcfa66e));
      if (snap) {
        o.group.position.copy(o.target);
        o.group.scale.setScalar(o.targetScale);
        o.visualRot = o.targetRot = st.rot * Math.PI / 2;
        o.group.rotation.y = o.visualRot;
      }
    }
    updateStatus();
  }
  function updateStatus() {
    const n = game.placedCount();
    statusEl.textContent = n === PIECES.length
      ? '🎉 완성! 캠핑장이 다 찼어요.' : `${n} / ${PIECES.length} 조각 배치`;
    statusEl.className = n === PIECES.length ? 'done' : '';
  }

  /* 고스트 (스냅 미리보기) */
  const ghostGroup = new THREE.Group(); scene.add(ghostGroup);
  function fillGhost(group, id, gx, gy, rot, color, opacity) {
    group.clear();
    for (const [cx, cy] of game.cellsOf(id, rot)) {
      const m = new THREE.Mesh(box(0.94, 0.06, 0.94),
        new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.5 }));
      m.position.set(
        layout.board[0] + gx + cx - (W - 1) / 2, BOARD_TOP + 0.04,
        layout.board[1] + gy + cy - (H - 1) / 2);
      group.add(m);
    }
  }

  /* ---------- 조작 ---------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.1);
  let drag = null, orbit = null, lastTap = { id: null, t: 0 };
  const activePointers = new Set();

  function pointerRay(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray;
  }
  function planePoint(e) {
    const p = new THREE.Vector3();
    return pointerRay(e).ray.intersectPlane(dragPlane, p) ? p : null;
  }
  function snapFor(id, center) {
    const [rw, rh] = dims(id, state[id].rot);
    return [
      Math.round(center.x - layout.board[0] + (W - 1) / 2 - (rw - 1) / 2),
      Math.round(center.z - layout.board[1] + (H - 1) / 2 - (rh - 1) / 2),
    ];
  }
  function rotatePiece(id) {
    const before = state[id].rot;
    if (game.rotate(id)) {
      pieceObjs[id].targetRot += Math.PI / 2;
      if (drag && drag.id === id) updateDragGhost();
      syncTargets();
      return true;
    }
    return before !== state[id].rot;
  }
  function updateDragGhost() {
    if (!drag) return;
    const [gx, gy] = snapFor(drag.id, drag.center);
    drag.gx = gx; drag.gy = gy;
    const near = gx > -3 && gy > -3 && gx < W + 2 && gy < H + 2;
    if (near) fillGhost(ghostGroup, drag.id, gx, gy, state[drag.id].rot,
      game.canPlace(drag.id, gx, gy, state[drag.id].rot) ? 0x2ecc71 : 0xe74c3c, 0.55);
    else ghostGroup.clear();
  }

  const el = renderer.domElement;
  el.addEventListener('pointerdown', e => {
    el.setPointerCapture(e.pointerId);
    if (drag && activePointers.size >= 1) { // 드래그 중 두 번째 손가락 = 회전
      activePointers.add(e.pointerId);
      rotatePiece(drag.id);
      return;
    }
    activePointers.add(e.pointerId);
    pointerRay(e);
    const hits = ray.intersectObjects(PIECES.map(p => pieceObjs[p.id].group), true);
    const hit = hits.find(h => h.object.userData.id);
    if (hit && !state[hit.object.userData.id].locked) {
      const id = hit.object.userData.id;
      game.selected = id;
      const p = planePoint(e);
      const o = pieceObjs[id];
      drag = {
        id, pointerId: e.pointerId, moved: 0,
        orig: { ...state[id] },
        center: o.group.position.clone(),
        offset: p ? o.group.position.clone().sub(p) : new THREE.Vector3(),
        gx: 0, gy: 0,
      };
      o.targetScale = 1;
      updateDragGhost();
      syncTargets();
    } else {
      orbit = { pointerId: e.pointerId, x: e.clientX, y: e.clientY };
    }
  });
  el.addEventListener('pointermove', e => {
    if (drag && e.pointerId === drag.pointerId) {
      const p = planePoint(e);
      if (!p) return;
      const next = p.add(drag.offset);
      drag.moved += next.distanceTo(drag.center);
      drag.center.set(next.x, 1.15, next.z);
      updateDragGhost();
    } else if (orbit && e.pointerId === orbit.pointerId) {
      azimuth = THREE.MathUtils.clamp(azimuth - (e.clientX - orbit.x) * 0.005, -0.65, 0.65);
      elevation = THREE.MathUtils.clamp(elevation + (e.clientY - orbit.y) * 0.004, 0.55, 1.25);
      orbit.x = e.clientX; orbit.y = e.clientY;
      fitCamera();
    }
  });
  function endPointer(e) {
    activePointers.delete(e.pointerId);
    if (orbit && e.pointerId === orbit.pointerId) orbit = null;
    if (!drag || e.pointerId !== drag.pointerId) return;
    const { id, orig, gx, gy, moved } = drag;
    drag = null;
    ghostGroup.clear();
    const now = performance.now();
    if (moved < 0.25 && now - lastTap.t < 380 && lastTap.id === id) {
      lastTap = { id: null, t: 0 };
      rotatePiece(id);
      syncTargets();
      return;
    }
    lastTap = { id, t: now };
    if (game.canPlace(id, gx, gy, state[id].rot)) {
      state[id] = { placed: true, x: gx, y: gy, rot: state[id].rot, locked: false };
    } else if (orig.placed && moved < 1.2) {
      state[id] = orig; // 살짝 움직였다 놓으면 원래 자리로
    } else if (!orig.placed && moved < 0.25) {
      state[id] = orig; // 보관함에서 탭만 한 경우
    } else {
      state[id] = { placed: false, x: 0, y: 0, rot: state[id].rot, locked: false };
    }
    syncTargets();
  }
  el.addEventListener('pointerup', endPointer);
  el.addEventListener('pointercancel', endPointer);
  el.addEventListener('wheel', e => {
    e.preventDefault();
    zoom = THREE.MathUtils.clamp(zoom * (e.deltaY < 0 ? 1.08 : 0.93), 0.75, 1.5);
    fitCamera();
  }, { passive: false });

  document.getElementById('rotate').addEventListener('click', () => {
    if (game.selected) rotatePiece(game.selected);
  });
  document.getElementById('reset').addEventListener('click', () => reset());
  window.addEventListener('keydown', e => {
    if ((e.key === 'r' || e.key === 'R') && game.selected) rotatePiece(game.selected);
  });

  function reset() {
    game.reset();
    for (const id in pieceObjs) pieceObjs[id].targetRot = state[id].rot * Math.PI / 2;
    syncTargets(true);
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
    boardGroup.position.set(layout.board[0], 0, layout.board[1]);
    trayMat.position.set(layout.mat.x, 0.04, layout.mat.z);
    trayMat.scale.set(layout.mat.w, 1, layout.mat.d);
    fitCamera();
    syncTargets(changed);
  }
  new ResizeObserver(resize).observe(container);

  const clock = new THREE.Clock();
  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    const k = 1 - Math.exp(-dt * 10);
    for (const id in pieceObjs) {
      const o = pieceObjs[id];
      if (drag && drag.id === id) {
        o.group.position.lerp(drag.center, 1 - Math.exp(-dt * 18));
      } else {
        o.group.position.lerp(o.target, k);
      }
      const s = o.group.scale.x + (o.targetScale - o.group.scale.x) * k;
      o.group.scale.setScalar(s);
      o.visualRot += (o.targetRot - o.visualRot) * k;
      o.group.rotation.y = o.visualRot;
    }
    renderer.render(scene, camera);
  }

  layout = computeLayout(1.4);
  reset();
  const demo = params.get('demo');
  if (demo === 'placed' || demo === 'full') {
    const ids = demo === 'full' ? PIECES.map(p => p.id) : ['F', 'R', 'C', 'L', 'K', 'D'];
    for (const id of ids) {
      const p = byId[id];
      state[id] = { placed: true, x: p.sol.x, y: p.sol.y, rot: 0, locked: state[id].locked };
    }
    syncTargets(true);
  }
  resize();
  tick();
  window.__CC3D_READY__ = true;
}

boot();
