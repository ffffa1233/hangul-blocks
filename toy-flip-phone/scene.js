/* 장난감 폴더폰 Three.js 실제 3D 씬.
   평소 화면은 app.js의 2D 풀스크린이 맡고, 이 파일은 열기/닫기
   전환 애니메이션 동안만 3D 본체를 보여준다(window.ToyScene).
   CDN 로드 실패 시 이 모듈 자체가 실행되지 않고, WebGL 실패 시
   catch에서 ToyScene을 만들지 않아 CSS 폴백 전환이 동작한다. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { AfterimagePass } from 'three/addons/postprocessing/AfterimagePass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const container = document.getElementById('scene3d');
const TP = window.ToyPhone;

/* ---- procedural noise 텍스처: 높이맵 → normal/roughness 맵 ---- */
function mulberry(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
/* 타일링되는 value-noise fbm 높이맵(0..1) */
function noiseHeight(size, seed, octaves = 5) {
  const rand = mulberry(seed), grids = [];
  for (let o = 0; o < octaves; o++) {
    const n = 4 << o, g = new Float32Array(n * n);
    for (let i = 0; i < g.length; i++) g[i] = rand();
    grids.push({ n, g });
  }
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0, amp = 0.55, tot = 0;
    for (const { n, g } of grids) {
      const fx = x / size * n, fy = y / size * n;
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = fx - x0, ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const at = (i, j) => g[((j % n + n) % n) * n + ((i % n + n) % n)];
      v += amp * (at(x0, y0) * (1 - sx) * (1 - sy) + at(x0 + 1, y0) * sx * (1 - sy) +
                  at(x0, y0 + 1) * (1 - sx) * sy + at(x0 + 1, y0 + 1) * sx * sy);
      tot += amp; amp *= 0.55;
    }
    h[y * size + x] = v / tot;
  }
  return h;
}
function heightCanvas(size, seed, octaves) {
  const h = noiseHeight(size, seed, octaves);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d'), img = ctx.createImageData(size, size);
  for (let i = 0; i < h.length; i++) {
    const v = Math.round(h[i] * 255);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return { canvas: c, height: h };
}
/* Sobel로 높이맵에서 normal map 생성 */
function normalCanvas(height, size, strength = 2.2) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d'), img = ctx.createImageData(size, size);
  const at = (x, y) => height[((y % size + size) % size) * size + ((x % size + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
    const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const inv = 1 / Math.hypot(dx, dy, 1);
    const i = (y * size + x) * 4;
    img.data[i] = (-dx * inv * 0.5 + 0.5) * 255;
    img.data[i + 1] = (dy * inv * 0.5 + 0.5) * 255;
    img.data[i + 2] = (inv * 0.5 + 0.5) * 255;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
/* roughness 맵: 기본 거칠기 + 얼룩 + 미세 스크래치 */
function roughnessCanvas(size, seed, base = 105, spread = 70) {
  const h = noiseHeight(size, seed, 4);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d'), img = ctx.createImageData(size, size);
  for (let i = 0; i < h.length; i++) {
    const v = Math.max(30, Math.min(235, base + (h[i] - 0.5) * spread));
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const rand = mulberry(seed + 7);
  ctx.strokeStyle = 'rgba(230,230,230,.5)'; ctx.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const x = rand() * size, y = rand() * size, a = rand() * Math.PI, l = 6 + rand() * 42;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
  }
  return c;
}
function dataTexture(canvas, repeat = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 4;
  return tex;
}
let plasticMaps = null;
function getPlasticMaps() {
  if (plasticMaps) return plasticMaps;
  const size = 256;
  const fine = heightCanvas(size, 1234, 6);       /* 사출 플라스틱 미세 결 */
  const rough = roughnessCanvas(size, 5678, 100, 80);
  plasticMaps = {
    normalMap: dataTexture(normalCanvas(fine.height, size, 1.6), 3),
    roughnessMap: dataTexture(rough, 3),
    bumpMap: dataTexture(fine.canvas, 3)
  };
  return plasticMaps;
}
/* 플라스틱 재질: noise normal/roughness + clearcoat + sheen +
   가장자리에서 빛이 스미는 subsurface scattering 근사(프레넬 림) */
function plastic(color, rough = 0.32) {
  const maps = getPlasticMaps();
  const base = new THREE.Color(color);
  const mat = new THREE.MeshPhysicalMaterial({
    color, roughness: rough, metalness: 0,
    normalMap: maps.normalMap, normalScale: new THREE.Vector2(0.22, 0.22),
    roughnessMap: maps.roughnessMap,
    bumpMap: maps.bumpMap, bumpScale: 0.15,
    clearcoat: 0.7, clearcoatRoughness: 0.32,
    clearcoatNormalMap: maps.normalMap,
    clearcoatNormalScale: new THREE.Vector2(0.06, 0.06),
    sheen: 0.55, sheenRoughness: 0.6,
    sheenColor: base.clone().lerp(new THREE.Color(0xffffff), 0.45),
    thickness: 0.55,
    attenuationColor: base.clone().lerp(new THREE.Color(0xffffff), 0.25),
    attenuationDistance: 1.4,
    envMapIntensity: 0.38
  });
  const sss = base.clone().lerp(new THREE.Color(0xffd9a0), 0.35);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSssColor = { value: sss };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>',
        '#include <common>\nuniform vec3 uSssColor;')
      .replace('#include <tonemapping_fragment>', `
        {
          vec3 viewDir = normalize(vViewPosition);
          float rim = pow(1.0 - abs(dot(normalize(normal), viewDir)), 3.0);
          gl_FragColor.rgb += uSssColor * rim * 0.16;
        }
        #include <tonemapping_fragment>`);
  };
  return mat;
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
  console.warn('3D를 켤 수 없어 CSS 전환으로 보여요:', e);
}

function init() {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; /* soft shadows */
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 0.72, 0.1, 80);
  camera.position.set(0, 0.15, 13.1);
  camera.lookAt(0, -0.1, 0);

  /* ---- HDRI sky: 절차 생성 equirect 하늘 → PMREM 환경맵 + 배경 ---- */
  (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#4aa8e8'); sky.addColorStop(0.42, '#a8dcf7');
    sky.addColorStop(0.55, '#ffe9bd'); sky.addColorStop(0.72, '#f2bd8d');
    sky.addColorStop(1, '#c98d64');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 1024, 512);
    /* 태양 글로우 */
    const sun = ctx.createRadialGradient(740, 120, 4, 740, 120, 190);
    sun.addColorStop(0, 'rgba(255,252,230,1)');
    sun.addColorStop(0.12, 'rgba(255,240,190,.95)');
    sun.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, 1024, 512);
    /* 구름 얼룩(procedural noise 블롭) */
    const rand = mulberry(99);
    for (let i = 0; i < 130; i++) {
      const x = rand() * 1024, y = 30 + rand() * 210, r = 18 + rand() * 70;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,' + (0.10 + rand() * 0.22) + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.8, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
    const equirect = new THREE.CanvasTexture(c);
    equirect.mapping = THREE.EquirectangularReflectionMapping;
    equirect.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromEquirectangular(equirect).texture;
    scene.background = equirect;
    scene.backgroundBlurriness = 0.32;
    scene.backgroundIntensity = 0.8;
    pmrem.dispose();
  })();

  scene.add(new THREE.HemisphereLight(0xfff6e0, 0xd9a08a, 0.4));
  const key = new THREE.DirectionalLight(0xfff2dd, 2.4);
  key.position.set(4.5, 6.5, 8); key.castShadow = true;
  const shadowRes = coarse ? 1024 : 2048;
  key.shadow.mapSize.set(shadowRes, shadowRes);
  key.shadow.camera.left = -5.5; key.shadow.camera.right = 5.5;
  key.shadow.camera.top = 6.5; key.shadow.camera.bottom = -6.5;
  key.shadow.camera.near = 2; key.shadow.camera.far = 26;
  key.shadow.radius = 9; key.shadow.blurSamples = 18;
  key.shadow.bias = -0.00012;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfe3ff, 0.5);
  fill.position.set(-6, 2, 5); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffe0b2, 0.85);
  rim.position.set(-3, 5, -6); scene.add(rim);

  /* ---- 바닥: planar reflection(Reflector) + noise 질감 오버레이 ---- */
  const FLOOR_Y = -4.05;
  const mirror = new Reflector(new THREE.CircleGeometry(8.5, 48), {
    clipBias: 0.003,
    textureWidth: coarse ? 512 : 1024,
    textureHeight: coarse ? 512 : 1024,
    color: 0xc9d6d9
  });
  mirror.rotation.x = -Math.PI / 2; mirror.position.y = FLOOR_Y;
  scene.add(mirror);
  const floorMaps = (() => {
    const size = 512;
    const h = noiseHeight(size, 2468, 5);
    const c = document.createElement('canvas'); c.width = c.height = size;
    const ctx = c.getContext('2d'), img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const plank = Math.floor(y / 64) % 2 ? 0.94 : 1.0;      /* 마루 널 */
      const seam = (y % 64 < 2) ? 0.72 : 1.0;
      const v = (0.82 + h[i] * 0.36) * plank * seam;
      img.data[i * 4] = 238 * v; img.data[i * 4 + 1] = 205 * v;
      img.data[i * 4 + 2] = 168 * v; img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const color = dataTexture(c, 3); color.colorSpace = THREE.SRGBColorSpace;
    return {
      map: color,
      normalMap: dataTexture(normalCanvas(h, size, 1.1), 3),
      roughnessMap: dataTexture(roughnessCanvas(size, 1357, 150, 70), 3)
    };
  })();
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(8.5, 48),
    new THREE.MeshStandardMaterial({
      ...floorMaps, normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.62, metalness: 0, transparent: true, opacity: 0.62,
      envMapIntensity: 0.35
    })
  );
  floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR_Y + 0.012;
  floor.receiveShadow = true; scene.add(floor);

  /* ---- baked ambient occlusion: 접촉 그림자 데칼 ---- */
  function aoDecal(w, h, opacity) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, 'rgba(40,16,8,' + opacity + ')');
    g.addColorStop(0.62, 'rgba(40,16,8,' + opacity * 0.45 + ')');
    g.addColorStop(1, 'rgba(40,16,8,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.renderOrder = 2;
    return m;
  }
  const contactAO = aoDecal(5.6, 2.5, 0.5);
  contactAO.rotation.x = -Math.PI / 2;
  contactAO.position.set(0, FLOOR_Y + 0.025, 0.25);
  scene.add(contactAO);

  /* ---- particles: 떠다니는 먼지·반짝이 ---- */
  const particleCount = coarse ? 240 : 460;
  const pGeo = new THREE.BufferGeometry();
  const pBase = new Float32Array(particleCount * 3);
  const pPos = new Float32Array(particleCount * 3);
  const pCol = new Float32Array(particleCount * 3);
  const pSeed = new Float32Array(particleCount);
  {
    const rand = mulberry(4242);
    const palette = [[1, 0.95, 0.8], [1, 0.85, 0.6], [0.8, 0.92, 1], [1, 0.8, 0.85]];
    for (let i = 0; i < particleCount; i++) {
      pBase[i * 3] = (rand() - 0.5) * 9;
      pBase[i * 3 + 1] = -3.8 + rand() * 8.4;
      pBase[i * 3 + 2] = -2.4 + rand() * 4.6;
      const col = palette[Math.floor(rand() * palette.length)];
      pCol.set(col, i * 3);
      pSeed[i] = rand() * Math.PI * 2;
    }
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const sparkTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    size: 0.085, map: sparkTex, vertexColors: true, transparent: true,
    opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending,
    sizeAttenuation: true
  }));
  particles.frustumCulled = false;
  scene.add(particles);
  function updateParticles(t) {
    for (let i = 0; i < particleCount; i++) {
      const sd = pSeed[i];
      pPos[i * 3] = pBase[i * 3] + Math.sin(t * 0.32 + sd) * 0.24;
      pPos[i * 3 + 1] = pBase[i * 3 + 1] + Math.sin(t * 0.21 + sd * 1.7) * 0.3;
      pPos[i * 3 + 2] = pBase[i * 3 + 2] + Math.cos(t * 0.26 + sd) * 0.18;
    }
    pGeo.attributes.position.needsUpdate = true;
    particles.material.opacity = 0.55 + Math.sin(t * 1.7) * 0.18;
  }

  /* ---- volumetric light: 빛줄기 콘(프레넬 페이드 셰이더) ---- */
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xffe9bb) },
      uIntensity: { value: 0.5 }
    },
    vertexShader: `
      varying vec2 vUv; varying vec3 vNormal; varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uIntensity;
      varying vec2 vUv; varying vec3 vNormal; varying vec3 vView;
      void main() {
        float fres = abs(dot(normalize(vNormal), normalize(vView)));
        float axial = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
        float a = pow(fres, 1.6) * axial * uIntensity;
        gl_FragColor = vec4(uColor, a);
      }`
  });
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 2.7, 10.5, 32, 1, true), beamMat);
  beam.position.set(2.1, 1.6, -2.3);
  beam.rotation.z = 0.42; beam.rotation.x = -0.1;
  beam.renderOrder = 5;
  scene.add(beam);
  const beam2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 1.5, 10.5, 24, 1, true), beamMat);
  beam2.position.set(-2.7, 1.8, -2.6);
  beam2.rotation.z = 0.3;
  beam2.renderOrder = 5;
  scene.add(beam2);

  /* ---- 후처리: motion blur(잔상) + color grade ---- */
  let composer = null, afterimage = null;
  try {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    afterimage = new AfterimagePass(0);
    composer.addPass(afterimage);
    const grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        varying vec2 vUv;
        void main() {
          vec4 col = texture2D(tDiffuse, vUv);
          /* 따뜻한 색온도 + 채도·대비 */
          col.rgb *= vec3(1.045, 1.0, 0.94);
          float luma = dot(col.rgb, vec3(0.2126, 0.7152, 0.0722));
          col.rgb = mix(vec3(luma), col.rgb, 1.2);
          col.rgb = (col.rgb - 0.5) * 1.06 + 0.5;
          col.rgb += vec3(0.012, 0.006, 0.0); /* 검은 부분 살짝 들어올리기 */
          float d = distance(vUv, vec2(0.5, 0.46));
          col.rgb *= 1.0 - smoothstep(0.52, 0.98, d) * 0.3; /* 비네트 */
          gl_FragColor = col;
        }`
    });
    composer.addPass(grade);
    composer.addPass(new OutputPass());
  } catch (e) {
    console.warn('후처리를 켤 수 없어 직접 렌더링해요:', e);
    composer = null;
  }
  function renderFrame() {
    if (composer) composer.render();
    else renderer.render(scene, camera);
  }

  const phone = new THREE.Group(); scene.add(phone);
  const RED = 0xe8322a, RED_DARK = 0xc2241c;
  const W = 3.2, HALF_H = 3.05, DEPTH = 0.36;

  /* ---- 아래판 ---- */
  const bottom = rounded(W, HALF_H, DEPTH, 0.17, plastic(RED));
  bottom.position.y = -1.58; phone.add(bottom);
  const bottomPanel = rounded(2.92, 2.8, 0.05, 0.12, plastic(RED_DARK, 0.42));
  bottomPanel.position.set(0, -1.62, DEPTH / 2 + 0.01); phone.add(bottomPanel);
  /* baked AO: 패널 가장자리·힌지 틈의 구석 음영 */
  const panelAO = aoDecal(3.05, 2.95, 0.34);
  panelAO.position.set(0, -1.62, DEPTH / 2 + 0.042); phone.add(panelAO);
  const hingeAO = aoDecal(3.3, 0.62, 0.42);
  hingeAO.position.set(0, -0.12, DEPTH / 2 + 0.02); phone.add(hingeAO);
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
  const buttonGroups = [], buttonMats = [], iconMats = [];
  TP.SONGS.forEach((song, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const g = new THREE.Group();
    g.position.set(-1.08 + col * 0.72, -0.78 - row * 0.52, DEPTH / 2 + 0.07);
    const mat = plastic(new THREE.Color(song.color).getHex(), 0.38);
    mat.emissive = new THREE.Color(song.color); mat.emissiveIntensity = 0;
    const btn = rounded(0.64, 0.46, 0.14, 0.09, mat);
    g.add(btn);

    const { ctx, tex } = canvasTexture(256, 184);
    const drawFace = (img) => {
      ctx.clearRect(0, 0, 256, 184);
      roundRect(ctx, 5, 5, 246, 174, 34);
      ctx.fillStyle = song.color; ctx.fill();
      ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
      if (img) ctx.drawImage(img, 73, 6, 110, 110);
      ctx.fillStyle = '#263238'; ctx.textAlign = 'center';
      const fs = song.label.length > 5 ? 30 : song.label.length > 4 ? 34 : 40;
      ctx.font = '800 ' + fs + 'px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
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
    face.position.z = 0.075;
    g.add(face);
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
  /* 화면 유리: 사선 반사 streak + clearcoat */
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.68, 2.45),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.06,
      metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08,
      envMapIntensity: 1.6, depthWrite: false
    })
  );
  glass.position.set(0, 1.58, DEPTH / 2 + 0.062); topPivot.add(glass);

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

  /* ---- 크기: 전환 오버레이가 화면 전체를 덮는다 ---- */
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    if (composer) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, h);
    }
    camera.aspect = w / h; camera.updateProjectionMatrix();
    /* 세로 화면에서는 너비에, 가로 화면에서는 높이에 본체가 꽉 차게 */
    camera.position.z = Math.max(7.69 / camera.aspect, 13.5);
  }
  new ResizeObserver(resize).observe(container);
  window.addEventListener('orientationchange', () => setTimeout(resize, 60));

  /* ---- 전환 애니메이션: 열기/닫기 중에만 3D를 보여준다 ---- */
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OPEN_ROT = THREE.MathUtils.degToRad(16);   /* 활짝 열린 위판 */
  const CLOSED_ROT = THREE.MathUtils.degToRad(178); /* 아래판을 덮은 위판 */
  topPivot.rotation.x = OPEN_ROT;
  let animating = false;

  function animateFold(target) {
    if (animating) return Promise.resolve();
    animating = true;
    resize();
    const from = target === 'closed' ? OPEN_ROT : CLOSED_ROT;
    const to = target === 'closed' ? CLOSED_ROT : OPEN_ROT;
    const duration = reduced ? 260 : 950;
    const baseZ = camera.position.z;
    const clock = new THREE.Clock();
    return new Promise(resolve => {
      function frame() {
        const t = clock.getElapsedTime();
        const k = Math.min(1, (t * 1000) / duration);
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        topPivot.rotation.x = from + (to - from) * e;
        /* 살짝 돌려보며 다가가는 느낌으로 2D 풀스크린과 잇는다 */
        phone.rotation.y = -0.14 + Math.sin(e * Math.PI) * 0.22;
        phone.rotation.x = 0.05 + Math.sin(e * Math.PI) * 0.06;
        const closedness = target === 'closed' ? e : 1 - e;
        phone.position.y = closedness * 1.15 + Math.sin(e * Math.PI) * 0.12;
        camera.position.z = baseZ - Math.sin(e * Math.PI) * 0.9;
        camera.lookAt(0, -0.1, 0);
        const st = TP.getState();
        if (!reduced) {
          busFig.rotation.z = Math.sin(t * 5.2) * 0.07;
          busFig.position.y = HALF_H + 0.12 + Math.abs(Math.sin(t * 5.2)) * 0.05;
        }
        buttonGroups.forEach((g, i) => {
          const glow = i === st.current ? 0.5 + Math.sin(t * 7) * 0.28 : 0;
          buttonMats[i].emissiveIntensity = glow * 0.55;
          iconMats[i].emissiveIntensity = glow;
        });
        drawScreen(t);
        updateParticles(t);
        beamMat.uniforms.uIntensity.value =
          0.16 + Math.sin(e * Math.PI) * 0.22 + Math.sin(t * 2.3) * 0.03;
        /* motion blur 근사: 접히는 속도가 빠를수록 잔상을 길게 */
        if (afterimage) {
          afterimage.uniforms['damp'].value =
            reduced ? 0 : 0.72 * Math.sin(Math.PI * k);
        }
        renderFrame();
        if (k < 1) requestAnimationFrame(frame);
        else {
          phone.rotation.set(0.05, -0.14, 0);
          phone.position.y = 0;
          camera.position.z = baseZ;
          animating = false;
          resolve();
        }
      }
      requestAnimationFrame(frame);
    });
  }

  phone.traverse((o) => {
    if (o.isMesh && o.material && !o.material.transparent) {
      o.castShadow = true; o.receiveShadow = true;
    }
  });

  /* 시안 캡처용 정지 포즈(closedness 0=열림, 1=닫힘) */
  function preview(closedness = 0.5, t = 1.2) {
    resize();
    const e = Math.max(0, Math.min(1, closedness));
    topPivot.rotation.x = OPEN_ROT + (CLOSED_ROT - OPEN_ROT) * e;
    phone.rotation.y = -0.14 + Math.sin(e * Math.PI) * 0.22;
    phone.rotation.x = 0.05 + Math.sin(e * Math.PI) * 0.06;
    phone.position.y = e * 1.15;
    camera.lookAt(0, -0.1, 0);
    drawScreen(t);
    updateParticles(t);
    beamMat.uniforms.uIntensity.value = 0.26;
    if (afterimage) afterimage.uniforms['damp'].value = 0;
    renderFrame();
    renderFrame(); /* 잔상 버퍼를 현재 프레임으로 채운다 */
  }

  window.ToyScene = { ready: true, animateFold, preview };
}
