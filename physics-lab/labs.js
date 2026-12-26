// 물리 실습 데이터와 시뮬레이션 생성.
// 이 파일은 Three.js/cannon-es를 직접 import하지 않는다.
// 물리 엔진(CANNON)은 createSimulation(CANNON, ...)으로 주입받아서,
// 브라우저 앱과 Node 테스트가 똑같은 시뮬레이션 코드를 쓴다.

export const G = 9.82; // 중력가속도 m/s^2

export const LABS = [
  {
    id: 'fall', no: 1, title: '중력과 낙하', sub: '공 떨어뜨리기',
    goal: '높이와 질량을 바꿔 공이 떨어지는 시간을 재요.',
    vars: [
      { key: 'height', label: '떨어뜨리는 높이', unit: 'm', min: 1, max: 10, step: 0.5, def: 5, hint: '농구 골대(약 3m)보다 높게도 가능' },
      { key: 'mass', label: '공의 질량', unit: 'kg', min: 0.2, max: 5, step: 0.1, def: 1, hint: '축구공 약 0.4kg, 볼링공 약 6kg' },
    ],
    explain: {
      core: '공은 무겁든 가볍든 같은 속도로 빨라지며 떨어져요.',
      now: '높이를 바꾸면 떨어지는 시간이 달라지고, 질량만 바꾸면 시간은 거의 그대로예요.',
      try: '먼저 높이 5m에서 실행해 시간을 적어 두고, 질량만 5kg으로 바꿔 다시 재 보세요.',
      caution: '실제 공기 속에서는 가벼운 공이 공기 저항을 받아 조금 느려져요. 이 실습은 공기 저항이 없어요.',
    },
    quiz: [
      { q: '높이는 같고 질량만 2배로 하면 떨어지는 시간은?', options: ['절반으로 줄어요', '거의 같아요', '2배로 늘어요'], answer: 1, why: '중력은 질량과 상관없이 같은 가속도로 끌어당겨요.' },
      { q: '높이를 4배로 하면 떨어지는 시간은 약 몇 배?', options: ['4배', '2배', '16배'], answer: 1, why: '시간은 높이의 제곱근에 비례해서 4배 높이면 2배 걸려요.' },
    ],
    graphLabel: '공의 높이 (m)',
    camera: { pos: [7, 5, 9], target: [0, 2.5, 0] },
  },
  {
    id: 'incline', no: 2, title: '경사면', sub: '미끄럼틀 가속',
    goal: '각도와 마찰을 바꿔 상자가 미끄러지는 빠르기를 봐요.',
    vars: [
      { key: 'angle', label: '경사 각도', unit: '°', min: 10, max: 50, step: 1, def: 30, hint: '놀이터 미끄럼틀은 약 30°' },
      { key: 'friction', label: '마찰의 세기 (마찰계수)', unit: '', min: 0, max: 0.8, step: 0.05, def: 0.1, hint: '얼음 0.05, 나무 0.3, 고무 0.7쯤' },
    ],
    explain: {
      core: '경사가 가파를수록, 마찰이 작을수록 더 빨리 미끄러져요.',
      now: '중력의 일부만 경사 방향으로 작용해서, 수직 낙하보다 천천히 빨라져요.',
      try: '각도를 15°와 45°로 바꿔 아래에 닿는 시간을 비교해 보세요.',
      caution: '마찰이 너무 크면 상자가 아예 미끄러지지 않아요. 각도를 키워야 움직여요.',
    },
    quiz: [
      { q: '경사 각도를 키우면 상자는?', options: ['더 천천히 미끄러져요', '더 빨리 미끄러져요', '똑같아요'], answer: 1, why: '가파를수록 중력이 경사 방향으로 더 세게 당겨요.' },
      { q: '마찰이 아주 크면 어떻게 될까요?', options: ['더 빨리 내려가요', '미끄러지지 않을 수 있어요', '위로 올라가요'], answer: 1, why: '마찰이 중력의 경사 방향 힘을 이기면 멈춰 있어요.' },
    ],
    graphLabel: '상자의 속도 (m/s)',
    camera: { pos: [8, 5, 10], target: [0, 1.5, 0] },
  },
  {
    id: 'pendulum', no: 3, title: '진자', sub: '그네의 주기',
    goal: '줄 길이와 추 질량을 바꿔 한 번 왕복하는 시간을 재요.',
    vars: [
      { key: 'length', label: '줄의 길이', unit: 'm', min: 0.5, max: 3, step: 0.1, def: 1.5, hint: '그네 줄은 약 2m' },
      { key: 'mass', label: '추의 질량', unit: 'kg', min: 0.2, max: 5, step: 0.1, def: 1, hint: '사과 1개 약 0.3kg' },
    ],
    explain: {
      core: '진자의 주기는 줄 길이가 정해요. 추 무게는 상관없어요.',
      now: '줄이 길수록 천천히, 짧을수록 빠르게 흔들려요.',
      try: '줄을 0.5m와 3m로 바꿔 주기를 재고, 질량만 바꿔서도 재 보세요.',
      caution: '처음 각도가 너무 크면 주기가 조금 길어져요. 이 실습은 20°에서 놓아요.',
    },
    quiz: [
      { q: '추를 무겁게 하면 주기는?', options: ['길어져요', '짧아져요', '거의 같아요'], answer: 2, why: '주기는 줄 길이와 중력만으로 정해져요.' },
      { q: '줄 길이를 4배로 하면 주기는 약?', options: ['4배', '2배', '같아요'], answer: 1, why: '주기는 줄 길이의 제곱근에 비례해요.' },
    ],
    graphLabel: '추의 각도 (°)',
    camera: { pos: [5, 3.5, 8], target: [0, 2, 0] },
  },
  {
    id: 'spring', no: 4, title: '용수철', sub: '탄성과 진동',
    goal: '추를 매달아 용수철이 늘어난 길이와 진동을 봐요.',
    vars: [
      { key: 'mass', label: '추의 질량', unit: 'kg', min: 0.2, max: 3, step: 0.1, def: 1, hint: '물 1L가 1kg' },
      { key: 'k', label: '용수철의 단단함', unit: 'N/m', min: 10, max: 100, step: 5, def: 40, hint: '숫자가 클수록 단단해요' },
    ],
    explain: {
      core: '용수철은 당기는 힘이 클수록, 무를수록 더 많이 늘어나요.',
      now: '추를 놓으면 늘어난 자리를 중심으로 위아래로 진동해요.',
      try: '질량을 2배로 하고 늘어난 길이가 몇 배가 되는지 재 보세요.',
      caution: '실제 용수철은 너무 세게 당기면 원래대로 돌아오지 않아요.',
    },
    quiz: [
      { q: '추 질량을 2배로 하면 늘어난 길이는?', options: ['같아요', '약 2배', '약 4배'], answer: 1, why: '늘어난 길이는 당기는 힘에 비례해요(훅의 법칙).' },
      { q: '단단한 용수철(숫자 큰 것)은 같은 추에서?', options: ['더 많이 늘어나요', '덜 늘어나요', '같아요'], answer: 1, why: '단단할수록 같은 힘에 덜 늘어나요.' },
    ],
    graphLabel: '추의 높이 (m)',
    camera: { pos: [5, 3.5, 8], target: [0, 2.2, 0] },
  },
  {
    id: 'collision', no: 5, title: '충돌과 운동량', sub: '공 두 개 부딪히기',
    goal: '질량과 속도를 바꿔 충돌 뒤 공들의 속도를 봐요.',
    vars: [
      { key: 'massA', label: '왼쪽 공 질량', unit: 'kg', min: 0.5, max: 5, step: 0.5, def: 1, hint: '' },
      { key: 'massB', label: '오른쪽 공 질량', unit: 'kg', min: 0.5, max: 5, step: 0.5, def: 1, hint: '' },
      { key: 'speed', label: '왼쪽 공 속도', unit: 'm/s', min: 1, max: 8, step: 0.5, def: 4, hint: '사람 달리기 약 5m/s' },
      { key: 'bounce', label: '튕기는 정도', unit: '', min: 0, max: 1, step: 0.1, def: 1, hint: '1이면 잘 튕기고 0이면 붙어요' },
    ],
    explain: {
      core: '부딪혀도 질량×속도(운동량)의 합은 그대로예요.',
      now: '같은 질량끼리 잘 튕기게 부딪히면 속도가 서로 바뀌어요.',
      try: '왼쪽 공만 무겁게 해서 멈춘 공을 쳐 보세요. 어느 쪽이 더 빨라지나요?',
      caution: '튕기는 정도가 0이면 두 공이 붙어서 함께 움직여요.',
    },
    quiz: [
      { q: '같은 질량, 잘 튕기는 공이 멈춘 공을 치면?', options: ['둘 다 멈춰요', '속도가 서로 바뀌어요', '둘 다 같은 속도로 가요'], answer: 1, why: '운동량과 에너지가 모두 보존되면 속도가 교환돼요.' },
      { q: '무거운 공이 가벼운 멈춘 공을 치면 가벼운 공은?', options: ['천천히 밀려요', '무거운 공보다 빠르게 튕겨 나가요', '제자리에 있어요'], answer: 1, why: '가벼운 공이 운동량을 받아 빠르게 튕겨요.' },
    ],
    graphLabel: '왼쪽 공 속도 (m/s)',
    camera: { pos: [0, 5, 11], target: [0, 0.8, 0] },
  },
  {
    id: 'projectile', no: 6, title: '포물선', sub: '공 발사하기',
    goal: '각도와 속도를 바꿔 공이 날아가는 거리를 재요.',
    vars: [
      { key: 'angle', label: '발사 각도', unit: '°', min: 10, max: 80, step: 1, def: 45, hint: '45°에서 가장 멀리 가요' },
      { key: 'speed', label: '발사 속도', unit: 'm/s', min: 5, max: 25, step: 1, def: 15, hint: '야구공 투구 약 35m/s' },
    ],
    explain: {
      core: '공은 앞으로 가는 힘과 중력이 합쳐져 곡선으로 날아가요.',
      now: '같은 속도에서는 45°로 쏠 때 가장 멀리 가요.',
      try: '30°와 60°로 쏴 보세요. 거리가 비슷한지 확인해 보세요.',
      caution: '실제 공은 공기 저항 때문에 조금 덜 날아가요.',
    },
    quiz: [
      { q: '같은 속도에서 가장 멀리 가는 각도는?', options: ['30°', '45°', '80°'], answer: 1, why: '앞으로 가는 힘과 떠 있는 시간이 균형을 이뤄요.' },
      { q: '발사 속도를 2배로 하면 사거리는 약?', options: ['2배', '4배', '같아요'], answer: 1, why: '사거리는 속도의 제곱에 비례해요.' },
    ],
    graphLabel: '공의 높이 (m)',
    camera: { pos: [10, 6, 14], target: [6, 2, 0] },
  },
  {
    id: 'lever', no: 7, title: '지레와 도르래', sub: '힘의 균형',
    goal: '양쪽 무게와 거리를 바꿔 균형이 맞는 조건을 찾아요.',
    vars: [
      { key: 'mode', label: '장치 고르기', type: 'select', options: [{ v: 0, label: '지레 (시소)' }, { v: 1, label: '도르래 (양쪽 추)' }], def: 0 },
      { key: 'massL', label: '왼쪽 무게', unit: 'kg', min: 1, max: 10, step: 0.5, def: 4, hint: '' },
      { key: 'massR', label: '오른쪽 무게', unit: 'kg', min: 1, max: 10, step: 0.5, def: 4, hint: '' },
      { key: 'distL', label: '왼쪽 거리 (지레)', unit: 'm', min: 0.5, max: 2.5, step: 0.1, def: 1.5, hint: '받침점에서 떨어진 거리' },
      { key: 'distR', label: '오른쪽 거리 (지레)', unit: 'm', min: 0.5, max: 2.5, step: 0.1, def: 1.5, hint: '' },
    ],
    explain: {
      core: '무게×거리가 양쪽에서 같으면 균형이 맞아요.',
      now: '가벼운 쪽을 받침점에서 멀리 두면 무거운 쪽과 맞설 수 있어요.',
      try: '왼쪽 8kg, 오른쪽 4kg으로 두고 오른쪽 거리를 늘려 균형을 맞춰 보세요.',
      caution: '도르래에서는 무거운 쪽이 내려가고 가벼운 쪽이 올라가요.',
    },
    quiz: [
      { q: '왼쪽 6kg×1m, 오른쪽 3kg이면 균형 거리는?', options: ['1m', '2m', '3m'], answer: 1, why: '6×1 = 3×2 라서 양쪽이 같아져요.' },
      { q: '시소에서 무거운 사람이 받침점 가까이 앉으면?', options: ['더 불리해요', '균형 맞추기 쉬워요', '상관없어요'], answer: 1, why: '거리가 짧으면 돌리는 힘이 작아져요.' },
    ],
    graphLabel: '기울기 (°) / 왼쪽 추 높이 (m)',
    camera: { pos: [6, 4, 10], target: [0, 1.6, 0] },
  },
  {
    id: 'buoyancy', no: 8, title: '부력', sub: '뜨고 가라앉기',
    goal: '물체의 밀도를 바꿔 얼마나 잠기는지 봐요.',
    vars: [
      { key: 'density', label: '물체의 밀도', unit: 'kg/m³', min: 100, max: 2000, step: 50, def: 500, hint: '물 1000, 나무 약 500, 철 약 7800' },
    ],
    explain: {
      core: '물보다 가벼운(밀도가 작은) 물체는 뜨고, 무거우면 가라앉아요.',
      now: '밀도가 물의 절반이면 물체의 절반이 잠긴 채 떠요.',
      try: '밀도를 250, 500, 750으로 바꿔 잠기는 비율을 비교해 보세요.',
      caution: '밀도가 물과 똑같으면 물속 어디에서든 멈춰 있어요.',
    },
    quiz: [
      { q: '밀도가 물의 1/4인 물체는 얼마나 잠길까요?', options: ['전부', '절반', '1/4'], answer: 2, why: '잠긴 비율은 밀도 비율과 같아요.' },
      { q: '철로 만든 배가 뜨는 까닭은?', options: ['철이 가벼워서', '속이 비어 전체 밀도가 작아서', '물이 밀어내지 않아서'], answer: 1, why: '빈 공간까지 합친 평균 밀도가 물보다 작아요.' },
    ],
    graphLabel: '잠긴 비율 (%)',
    camera: { pos: [6, 4, 9], target: [0, 1.2, 0] },
  },
  {
    id: 'friction', no: 9, title: '마찰', sub: '미끄러지는 거리',
    goal: '표면을 바꿔 상자가 멈출 때까지 가는 거리를 재요.',
    vars: [
      { key: 'speed', label: '처음 속도', unit: 'm/s', min: 2, max: 10, step: 0.5, def: 6, hint: '자전거 약 5m/s' },
      { key: 'friction', label: '표면 마찰 (마찰계수)', unit: '', min: 0.02, max: 0.8, step: 0.01, def: 0.2, hint: '얼음 0.05, 나무 0.3, 고무 0.7쯤' },
    ],
    explain: {
      core: '마찰이 클수록, 처음 속도가 느릴수록 빨리 멈춰요.',
      now: '얼음처럼 미끄러운 표면에서는 훨씬 멀리 미끄러져요.',
      try: '마찰 0.05와 0.5에서 멈추는 거리를 비교해 보세요.',
      caution: '속도를 2배로 하면 멈추는 거리는 약 4배가 돼요. 운전할 때 조심해야 하는 이유예요.',
    },
    quiz: [
      { q: '처음 속도를 2배로 하면 멈추는 거리는 약?', options: ['2배', '4배', '같아요'], answer: 1, why: '거리는 속도의 제곱에 비례해요.' },
      { q: '비 오는 날 차가 더 멀리 미끄러지는 까닭은?', options: ['마찰이 작아져서', '차가 무거워져서', '중력이 약해져서'], answer: 0, why: '물막이 타이어와 길 사이 마찰을 줄여요.' },
    ],
    graphLabel: '상자의 속도 (m/s)',
    camera: { pos: [8, 5, 11], target: [4, 0.5, 0] },
  },
  {
    id: 'circular', no: 10, title: '원운동', sub: '실에 매단 공 돌리기',
    goal: '반지름과 속도를 바꿔 도는 시간과 당기는 힘을 봐요.',
    vars: [
      { key: 'radius', label: '원의 반지름', unit: 'm', min: 0.8, max: 2.5, step: 0.1, def: 1.5, hint: '' },
      { key: 'speed', label: '공의 속도', unit: 'm/s', min: 1, max: 6, step: 0.5, def: 3, hint: '' },
      { key: 'mass', label: '공의 질량', unit: 'kg', min: 0.2, max: 3, step: 0.1, def: 0.5, hint: '' },
    ],
    explain: {
      core: '실이 가운데로 당겨 줘야 공이 원을 그리며 돌아요.',
      now: '빠르게 돌릴수록, 무거울수록 실이 더 세게 당겨야 해요.',
      try: '속도를 2배로 하고 당기는 힘이 몇 배가 되는지 보세요.',
      caution: '실이 끊어지면 공은 원의 접선 방향으로 곧장 날아가요.',
    },
    quiz: [
      { q: '속도를 2배로 하면 당기는 힘은 약?', options: ['2배', '4배', '같아요'], answer: 1, why: '구심력은 속도의 제곱에 비례해요.' },
      { q: '돌던 공의 실이 끊어지면 공은?', options: ['가운데로 떨어져요', '접선 방향으로 날아가요', '그 자리에 멈춰요'], answer: 1, why: '당기는 힘이 사라지면 가던 방향으로 곧장 가요.' },
    ],
    graphLabel: '공의 속도 (m/s)',
    camera: { pos: [0, 8, 7], target: [0, 0.5, 0] },
  },
];

export function labById(id) { return LABS.find(l => l.id === id); }
export function defaultParams(lab) {
  const p = {};
  for (const v of lab.vars) p[v.key] = v.def;
  return p;
}

// 이론값 (측정값과 비교용)
export const theory = {
  fallTime: (h, r = 0.35) => Math.sqrt(2 * Math.max(h - r, 0) / G),
  fallSpeed: (h, r = 0.35) => Math.sqrt(2 * G * Math.max(h - r, 0)),
  inclineAccel: (deg, mu) => Math.max(G * (Math.sin(deg * Math.PI / 180) - mu * Math.cos(deg * Math.PI / 180)), 0),
  pendulumPeriod: L => 2 * Math.PI * Math.sqrt(L / G),
  springStretch: (m, k) => m * G / k,
  springPeriod: (m, k) => 2 * Math.PI * Math.sqrt(m / k),
  projectileRange: (deg, v) => v * v * Math.sin(2 * deg * Math.PI / 180) / G,
  projectileHeight: (deg, v) => Math.pow(v * Math.sin(deg * Math.PI / 180), 2) / (2 * G),
  projectileTime: (deg, v) => 2 * v * Math.sin(deg * Math.PI / 180) / G,
  frictionDistance: (v, mu) => v * v / (2 * mu * G),
  circularPeriod: (r, v) => 2 * Math.PI * r / v,
  circularForce: (m, r, v) => m * v * v / r,
  atwoodAccel: (m1, m2) => Math.abs(m2 - m1) * G / (m1 + m2),
};

const COLORS = { red: 0xd94f3d, blue: 0x3d7bd9, yellow: 0xe8b93c, green: 0x4da35e, wood: 0xb08954, gray: 0x8a8f98, dark: 0x3c4148, water: 0x4d9fd9, white: 0xf2f0ea };

function makeWorld(CANNON, gravity = -G) {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, gravity, 0) });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.solver.iterations = 20;
  world.defaultContactMaterial.contactEquationStiffness = 1e8;
  world.defaultContactMaterial.friction = 0.4;
  world.defaultContactMaterial.restitution = 0.1;
  return world;
}
function groundBody(CANNON, world, material) {
  const body = new CANNON.Body({ mass: 0, shape: new CANNON.Plane(), material });
  body.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(body);
  return body;
}
function sphere(CANNON, world, { r, mass, pos, color, material, vel }) {
  const body = new CANNON.Body({ mass, shape: new CANNON.Sphere(r), position: new CANNON.Vec3(...pos), material });
  if (vel) body.velocity.set(...vel);
  body.angularDamping = 0.01;
  world.addBody(body);
  return { kind: 'sphere', size: [r], color, body };
}
function box(CANNON, world, { size, mass, pos, color, material, quat, vel }) {
  const body = new CANNON.Body({
    mass, shape: new CANNON.Box(new CANNON.Vec3(size[0] / 2, size[1] / 2, size[2] / 2)),
    position: new CANNON.Vec3(...pos), material,
  });
  if (quat) body.quaternion.copy(quat);
  if (vel) body.velocity.set(...vel);
  world.addBody(body);
  return { kind: 'box', size, color, body };
}
function decor(kind, size, color, pos, quat) {
  return { kind, size, color, body: null, pos, quat: quat || null, decor: true };
}
function fmt(n, d = 2) { return Number.isFinite(n) ? n.toFixed(d) : '-'; }

// 각 실습 시뮬레이션: { world, items(렌더링용), lines(선 연결 정의), step(dt), metrics(), graphValue(), status() }
export function createSimulation(CANNON, labId, p) {
  const sim = { labId, params: p, time: 0, items: [], lines: [], extras: {} };
  const stepWorld = (dt, before) => {
    const n = Math.max(1, Math.round(dt / (1 / 240)));
    for (let i = 0; i < n; i++) { if (before) before(); sim.world.step(1 / 240); }
    sim.time += dt;
  };

  if (labId === 'fall') {
    sim.world = makeWorld(CANNON);
    const mat = new CANNON.Material('g');
    groundBody(CANNON, sim.world, mat);
    const r = 0.35;
    const ball = sphere(CANNON, sim.world, { r, mass: p.mass, pos: [0, p.height, 0], color: COLORS.red, material: mat });
    ball.body.allowSleep = false;
    sim.items = [ball, decor('box', [0.3, p.height, 0.3], COLORS.gray, [-1.2, p.height / 2, 0])];
    let landed = null, impactSpeed = 0, prevVy = 0;
    sim.step = (dt) => {
      prevVy = ball.body.velocity.y;
      stepWorld(dt);
      if (landed === null && ball.body.position.y <= r + 0.02 && sim.time > 0.05) {
        landed = sim.time; impactSpeed = Math.abs(prevVy);
      }
    };
    sim.metrics = () => [
      ['지금 높이', fmt(Math.max(ball.body.position.y - r, 0)) + ' m'],
      ['지금 속도', fmt(Math.abs(ball.body.velocity.y)) + ' m/s'],
      ['떨어진 시간', landed ? fmt(landed) + ' 초' : '떨어지는 중'],
      ['이론 시간', fmt(theory.fallTime(p.height, r)) + ' 초'],
      ['닿을 때 속도', landed ? fmt(impactSpeed) + ' m/s' : '이론 ' + fmt(theory.fallSpeed(p.height, r)) + ' m/s'],
    ];
    sim.graphValue = () => Math.max(ball.body.position.y - r, 0);
    sim.status = () => landed ? '바닥에 닿았어요. 질량을 바꿔 다시 재 보세요.' : '공이 떨어지고 있어요.';
    sim.result = () => landed;
  }

  else if (labId === 'incline') {
    sim.world = makeWorld(CANNON);
    const rampMat = new CANNON.Material('ramp'), boxMat = new CANNON.Material('box');
    sim.world.addContactMaterial(new CANNON.ContactMaterial(rampMat, boxMat, { friction: 0, restitution: 0 }));
    groundBody(CANNON, sim.world, rampMat);
    const ang = p.angle * Math.PI / 180, L = 7, thick = 0.3;
    const quat = new CANNON.Quaternion(); quat.setFromEuler(0, 0, -ang); // 오른쪽으로 내려가는 경사
    const cy = Math.sin(ang) * L / 2; // 경사면 표면 중심 높이
    const n = [Math.sin(ang), Math.cos(ang)]; // 표면 법선(위쪽)
    const ramp = box(CANNON, sim.world, { size: [L, thick, 2.2], mass: 0, pos: [-n[0] * thick / 2, cy - n[1] * thick / 2, 0], color: COLORS.wood, material: rampMat, quat });
    const along = L / 2 - 0.8;
    const sx = -Math.cos(ang) * along, sy = cy + Math.sin(ang) * along;
    const half = 0.35;
    const crate = box(CANNON, sim.world, {
      size: [0.7, 0.7, 0.7], mass: 2,
      pos: [sx + n[0] * (half + 0.01), sy + n[1] * (half + 0.01), 0],
      color: COLORS.blue, material: boxMat, quat,
    });
    crate.body.angularFactor.set(0, 0, 0);
    sim.items = [ramp, crate];
    const startX = crate.body.position.x, startY = crate.body.position.y;
    let bottomTime = null;
    const downDir = [Math.cos(ang), -Math.sin(ang)];
    sim.step = (dt) => {
      stepWorld(dt, () => {
        // 운동마찰: 경사 방향 속도와 반대로 μ·m·g·cosθ
        const vAlong = crate.body.velocity.x * downDir[0] + crate.body.velocity.y * downDir[1];
        const onRamp = crate.body.position.y > 0.55;
        if (!onRamp && Math.abs(crate.body.velocity.x) > 0.01) {
          crate.body.applyForce(new CANNON.Vec3(-p.friction * 2 * G * Math.sign(crate.body.velocity.x), 0, 0));
        }
        if (onRamp && Math.abs(vAlong) > 0.001) {
          const f = p.friction * 2 * G * Math.cos(ang) * Math.sign(vAlong);
          crate.body.applyForce(new CANNON.Vec3(-f * downDir[0], -f * downDir[1], 0));
        } else if (onRamp && p.friction >= Math.tan(ang)) {
          // 정지마찰이 이기면 경사 방향 중력 성분을 상쇄
          const f = 2 * G * Math.sin(ang);
          crate.body.applyForce(new CANNON.Vec3(-f * downDir[0], -f * downDir[1], 0));
          crate.body.velocity.x *= 0.8; crate.body.velocity.y *= 0.8;
        }
      });
      const d = Math.hypot(crate.body.position.x - startX, crate.body.position.y - startY);
      if (bottomTime === null && (d >= 4.6 || crate.body.position.y < 0.55)) bottomTime = sim.time;
    };
    const accel = theory.inclineAccel(p.angle, p.friction);
    sim.metrics = () => {
      const v = crate.body.velocity.length();
      const d = Math.hypot(crate.body.position.x - startX, crate.body.position.y - startY);
      return [
        ['지금 속도', fmt(v) + ' m/s'],
        ['미끄러진 거리', fmt(d) + ' m'],
        ['이론 가속도', fmt(accel) + ' m/s²'],
        ['아래까지 시간', bottomTime ? fmt(bottomTime) + ' 초' : (accel === 0 ? '안 미끄러져요' : '내려가는 중')],
      ];
    };
    sim.graphValue = () => crate.body.velocity.length();
    sim.status = () => accel === 0 ? '마찰이 커서 미끄러지지 않아요. 각도를 키워 보세요.' : '상자가 미끄러지고 있어요.';
    sim.result = () => bottomTime;
  }

  else if (labId === 'pendulum') {
    sim.world = makeWorld(CANNON);
    const anchor = new CANNON.Body({ mass: 0, position: new CANNON.Vec3(0, 3.6, 0) });
    sim.world.addBody(anchor);
    const a0 = 20 * Math.PI / 180;
    const bob = sphere(CANNON, sim.world, {
      r: 0.28, mass: p.mass,
      pos: [Math.sin(a0) * p.length, 3.6 - Math.cos(a0) * p.length, 0], color: COLORS.red,
    });
    sim.world.addConstraint(new CANNON.DistanceConstraint(anchor, bob.body, p.length, 1e6));
    sim.items = [bob, decor('box', [3.4, 0.18, 0.4], COLORS.dark, [0, 3.75, 0]),
      decor('box', [0.18, 3.8, 0.4], COLORS.dark, [-1.7, 1.9, 0]), decor('box', [0.18, 3.8, 0.4], COLORS.dark, [1.7, 1.9, 0])];
    sim.lines = [{ from: [0, 3.6, 0], toBody: bob.body }];
    let prevSign = 1, lastCross = null, period = null, swings = 0;
    sim.step = (dt) => {
      stepWorld(dt);
      const x = bob.body.position.x;
      const sign = x >= 0 ? 1 : -1;
      if (sign !== prevSign && bob.body.velocity.x * sign > 0) {
        if (lastCross !== null) { period = (sim.time - lastCross) * 2; swings++; }
        lastCross = sim.time;
      }
      prevSign = sign;
    };
    sim.metrics = () => {
      const ang = Math.atan2(bob.body.position.x, 3.6 - bob.body.position.y) * 180 / Math.PI;
      return [
        ['지금 각도', fmt(ang, 1) + '°'],
        ['측정한 주기', period ? fmt(period) + ' 초' : '재는 중…'],
        ['이론 주기', fmt(theory.pendulumPeriod(p.length)) + ' 초'],
        ['왕복 횟수', String(swings)],
      ];
    };
    sim.graphValue = () => Math.atan2(bob.body.position.x, 3.6 - bob.body.position.y) * 180 / Math.PI;
    sim.status = () => '추가 흔들리고 있어요. 주기가 이론값과 비슷한지 보세요.';
    sim.result = () => period;
  }

  else if (labId === 'spring') {
    sim.world = makeWorld(CANNON);
    const anchorY = 3.8, L0 = 1.2;
    const bob = box(CANNON, sim.world, { size: [0.6, 0.6, 0.6], mass: p.mass, pos: [0, anchorY - L0, 0], color: COLORS.green });
    bob.body.linearFactor.set(0, 1, 0);
    bob.body.angularFactor.set(0, 0, 0);
    let maxStretch = 0, prevVy = 0, lastPeak = null, period = null;
    sim.items = [bob, decor('box', [2.6, 0.18, 0.4], COLORS.dark, [0, anchorY + 0.15, 0])];
    sim.lines = [{ from: [0, anchorY, 0], toBody: bob.body, spring: true }];
    sim.step = (dt) => {
      stepWorld(dt, () => {
        const stretch = (anchorY - L0) - bob.body.position.y;
        const F = p.k * stretch - 0.25 * bob.body.velocity.y;
        bob.body.applyForce(new CANNON.Vec3(0, F, 0));
      });
      const stretch = (anchorY - L0) - bob.body.position.y;
      maxStretch = Math.max(maxStretch, stretch);
      const vy = bob.body.velocity.y;
      if (prevVy > 0 && vy <= 0 && sim.time > 0.2) {
        if (lastPeak !== null) period = sim.time - lastPeak;
        lastPeak = sim.time;
      }
      prevVy = vy;
    };
    sim.metrics = () => [
      ['지금 늘어난 길이', fmt(Math.max((anchorY - L0) - bob.body.position.y, 0)) + ' m'],
      ['가장 많이 늘어난 길이', fmt(maxStretch) + ' m'],
      ['균형 늘어난 길이 (이론)', fmt(theory.springStretch(p.mass, p.k)) + ' m'],
      ['진동 주기', period ? fmt(period) + ' 초' : '재는 중…'],
      ['이론 주기', fmt(theory.springPeriod(p.mass, p.k)) + ' 초'],
    ];
    sim.graphValue = () => bob.body.position.y;
    sim.status = () => '추가 위아래로 진동해요. 점점 잦아들어요.';
    sim.result = () => period;
  }

  else if (labId === 'collision') {
    sim.world = makeWorld(CANNON);
    const mat = new CANNON.Material('ball'), gmat = new CANNON.Material('g');
    sim.world.addContactMaterial(new CANNON.ContactMaterial(mat, mat, { friction: 0, restitution: p.bounce }));
    sim.world.addContactMaterial(new CANNON.ContactMaterial(mat, gmat, { friction: 0, restitution: 0 }));
    groundBody(CANNON, sim.world, gmat);
    const rA = 0.32 + p.massA * 0.05, rB = 0.32 + p.massB * 0.05;
    const a = sphere(CANNON, sim.world, { r: rA, mass: p.massA, pos: [-4, rA, 0], color: COLORS.red, material: mat, vel: [p.speed, 0, 0] });
    const b = sphere(CANNON, sim.world, { r: rB, mass: p.massB, pos: [0.5, rB, 0], color: COLORS.blue, material: mat });
    a.body.angularFactor.set(0, 0, 0); b.body.angularFactor.set(0, 0, 0);
    sim.items = [a, b];
    let collided = false, afterA = null, afterB = null;
    sim.step = (dt) => {
      stepWorld(dt);
      const dist = Math.abs(b.body.position.x - a.body.position.x);
      if (!collided && dist <= rA + rB + 0.05) collided = true;
      if (collided && afterA === null && dist > rA + rB + 0.15) {
        afterA = a.body.velocity.x; afterB = b.body.velocity.x;
      }
    };
    sim.metrics = () => [
      ['왼쪽 공 속도', fmt(a.body.velocity.x) + ' m/s'],
      ['오른쪽 공 속도', fmt(b.body.velocity.x) + ' m/s'],
      ['운동량 합 (질량×속도)', fmt(p.massA * a.body.velocity.x + p.massB * b.body.velocity.x) + ' kg·m/s'],
      ['충돌 전 운동량 합', fmt(p.massA * p.speed) + ' kg·m/s'],
      ['충돌 뒤 속도', afterA !== null ? `왼쪽 ${fmt(afterA)} / 오른쪽 ${fmt(afterB)} m/s` : '아직 충돌 전'],
    ];
    sim.graphValue = () => a.body.velocity.x;
    sim.status = () => collided ? '부딪혔어요. 운동량 합이 그대로인지 보세요.' : '왼쪽 공이 다가가고 있어요.';
    sim.result = () => afterA;
    sim.extras = { a, b };
  }

  else if (labId === 'projectile') {
    sim.world = makeWorld(CANNON);
    const mat = new CANNON.Material('g');
    groundBody(CANNON, sim.world, mat);
    const r = 0.3, ang = p.angle * Math.PI / 180;
    const ball = sphere(CANNON, sim.world, {
      r, mass: 1, pos: [0, r + 0.6, 0], color: COLORS.yellow, material: mat,
      vel: [p.speed * Math.cos(ang), p.speed * Math.sin(ang), 0],
    });
    const cannonQ = new CANNON.Quaternion(); cannonQ.setFromEuler(0, 0, ang);
    sim.items = [ball, decor('cylinder', [0.22, 1.4], COLORS.dark, [-0.3, 0.75, 0], cannonQ),
      decor('box', [0.9, 0.5, 0.9], COLORS.gray, [-0.55, 0.25, 0])];
    let landed = null, range = null, maxH = 0;
    sim.step = (dt) => {
      stepWorld(dt);
      maxH = Math.max(maxH, ball.body.position.y - r - 0.6);
      if (landed === null && sim.time > 0.1 && ball.body.position.y <= r + 0.02) {
        landed = sim.time; range = ball.body.position.x;
      }
    };
    sim.metrics = () => [
      ['지금 높이', fmt(Math.max(ball.body.position.y - r - 0.6, 0)) + ' m'],
      ['날아간 거리', fmt(Math.max(ball.body.position.x, 0)) + ' m'],
      ['가장 높이 오른 높이', fmt(maxH) + ' m (이론 ' + fmt(theory.projectileHeight(p.angle, p.speed)) + ' m)'],
      ['사거리', range !== null ? fmt(range) + ' m' : '날아가는 중'],
      ['이론 사거리', fmt(theory.projectileRange(p.angle, p.speed)) + ' m'],
    ];
    sim.graphValue = () => Math.max(ball.body.position.y - r - 0.6, 0);
    sim.status = () => landed ? '착지했어요. 각도를 바꿔 더 멀리 보내 보세요.' : '공이 날아가고 있어요.';
    sim.result = () => range;
  }

  else if (labId === 'lever' && p.mode === 0) {
    // 회전 운동방정식 I·α = Στ - c·ω 를 직접 적분 (돌림힘 τ = m·g·d·cosθ)
    sim.world = makeWorld(CANNON);
    const pivotY = 1.4, plankLen = 5.6;
    const sizeL = 0.45 + p.massL * 0.045, sizeR = 0.45 + p.massR * 0.045;
    const plank = { kind: 'box', size: [plankLen, 0.18, 0.7], color: COLORS.wood, body: null, pos: [0, pivotY, 0], rotZ: 0 };
    const wL = { kind: 'box', size: [sizeL, sizeL, sizeL], color: COLORS.red, body: null, pos: [-p.distL, pivotY + 0.1 + sizeL / 2, 0], rotZ: 0 };
    const wR = { kind: 'box', size: [sizeR, sizeR, sizeR], color: COLORS.blue, body: null, pos: [p.distR, pivotY + 0.1 + sizeR / 2, 0], rotZ: 0 };
    const triQ = new CANNON.Quaternion(); triQ.setFromEuler(0, 0, Math.PI / 4);
    sim.items = [plank, wL, wR, decor('box', [0.9, 0.9, 0.7], COLORS.gray, [0, pivotY - 0.75, 0], triQ)];
    let theta = 0, omega = 0;
    const inertia = (2 * plankLen * plankLen) / 12 + p.massL * p.distL ** 2 + p.massR * p.distR ** 2;
    const thetaMax = Math.asin((pivotY - 0.12) / (plankLen / 2));
    const sync = () => {
      plank.rotZ = theta;
      for (const [w, d] of [[wL, -p.distL], [wR, p.distR]]) {
        const h = 0.1 + w.size[1] / 2;
        w.pos = [d * Math.cos(theta) - h * Math.sin(theta), pivotY + d * Math.sin(theta) + h * Math.cos(theta), 0];
        w.rotZ = theta;
      }
    };
    sync();
    sim.step = (dt) => {
      const n = Math.max(1, Math.round(dt / (1 / 240)));
      for (let i = 0; i < n; i++) {
        const h = dt / n;
        const torque = (p.massR * p.distR - p.massL * p.distL) * G * Math.cos(theta);
        omega += ((torque - 6 * omega) / inertia) * h;
        theta += omega * h;
        if (theta > thetaMax) { theta = thetaMax; omega = Math.min(omega, 0); }
        if (theta < -thetaMax) { theta = -thetaMax; omega = Math.max(omega, 0); }
      }
      sim.time += dt;
      sync();
    };
    const angleOf = () => theta * 180 / Math.PI;
    sim.metrics = () => [
      ['왼쪽 무게×거리', fmt(p.massL * p.distL, 1) + ' kg·m'],
      ['오른쪽 무게×거리', fmt(p.massR * p.distR, 1) + ' kg·m'],
      ['기울기', fmt(angleOf(), 1) + '°'],
      ['균형 상태', Math.abs(p.massL * p.distL - p.massR * p.distR) < 0.05 ? '균형이 맞아요!' : (p.massL * p.distL > p.massR * p.distR ? '왼쪽이 무거워요' : '오른쪽이 무거워요')],
    ];
    sim.graphValue = angleOf;
    sim.status = () => '양쪽 무게×거리가 같으면 수평으로 멈춰요.';
    sim.result = angleOf;
  }

  else if (labId === 'lever' && p.mode === 1) {
    // 도르래(앳우드): 줄 길이 일정 조건을 매 스텝 강제
    sim.world = makeWorld(CANNON);
    const topY = 4.2;
    const sizeL = 0.45 + p.massL * 0.045, sizeR = 0.45 + p.massR * 0.045;
    const wL = box(CANNON, sim.world, { size: [sizeL, sizeL, sizeL], mass: p.massL, pos: [-1.4, 2.6, 0], color: COLORS.red });
    const wR = box(CANNON, sim.world, { size: [sizeR, sizeR, sizeR], mass: p.massR, pos: [1.4, 2.6, 0], color: COLORS.blue });
    for (const w of [wL, wR]) { w.body.linearFactor.set(0, 1, 0); w.body.angularFactor.set(0, 0, 0); }
    const sumY = wL.body.position.y + wR.body.position.y;
    sim.items = [wL, wR, decor('cylinder', [0.55, 0.18], COLORS.dark, [0, topY, 0]),
      decor('box', [3.6, 0.18, 0.4], COLORS.dark, [0, topY + 0.65, 0])];
    sim.lines = [{ from: [0, topY, 0], toBody: wL.body }, { from: [0, topY, 0], toBody: wR.body }];
    let measuredAccel = null, v0 = null, t0 = null;
    sim.step = (dt) => {
      stepWorld(dt);
      // 줄 조건: yL + yR 일정, vL = -vR (운동량 가중 평균으로 보정)
      const err = (wL.body.position.y + wR.body.position.y) - sumY;
      wL.body.position.y -= err / 2; wR.body.position.y -= err / 2;
      // 줄 장력 임펄스: vL = -vR 조건을 만족시키는 J
      const J = -(wL.body.velocity.y + wR.body.velocity.y) / (1 / p.massL + 1 / p.massR);
      wL.body.velocity.y += J / p.massL;
      wR.body.velocity.y += J / p.massR; // 장력은 양쪽 다 위로 당김
      if (t0 === null && sim.time > 0.1) { t0 = sim.time; v0 = Math.abs(wL.body.velocity.y); }
      if (t0 !== null && measuredAccel === null && sim.time - t0 > 0.35) {
        measuredAccel = (Math.abs(wL.body.velocity.y) - v0) / (sim.time - t0);
      }
      // 바닥/천장 닿으면 멈춤
      for (const w of [wL, wR]) {
        if (w.body.position.y < 0.45 || w.body.position.y > topY - 0.7) {
          wL.body.velocity.y = 0; wR.body.velocity.y = 0;
        }
      }
    };
    sim.metrics = () => [
      ['왼쪽 추 높이', fmt(wL.body.position.y) + ' m'],
      ['오른쪽 추 높이', fmt(wR.body.position.y) + ' m'],
      ['움직이는 속도', fmt(Math.abs(wL.body.velocity.y)) + ' m/s'],
      ['측정한 가속도', measuredAccel !== null ? fmt(measuredAccel) + ' m/s²' : '재는 중…'],
      ['이론 가속도', fmt(theory.atwoodAccel(p.massL, p.massR)) + ' m/s²'],
    ];
    sim.graphValue = () => wL.body.position.y;
    sim.status = () => p.massL === p.massR ? '양쪽이 같아서 움직이지 않아요.' : '무거운 쪽이 내려가고 가벼운 쪽이 올라가요.';
    sim.result = () => measuredAccel;
  }

  else if (labId === 'buoyancy') {
    sim.world = makeWorld(CANNON);
    const waterY = 1.6, size = 1, volume = 1;
    const mass = p.density * volume;
    const cube = box(CANNON, sim.world, { size: [size, size, size], mass, pos: [0, waterY + 0.9, 0], color: COLORS.yellow });
    cube.body.linearFactor.set(0, 1, 0);
    cube.body.angularFactor.set(0, 0, 0);
    sim.items = [cube];
    sim.extras = { waterY };
    let settled = null, settleTimer = 0;
    sim.step = (dt) => {
      stepWorld(dt, () => {
        const bottom = cube.body.position.y - size / 2;
        const submerged = Math.min(Math.max(waterY - bottom, 0), size);
        const buoy = 1000 * submerged * size * size * G;
        const drag = -1600 * cube.body.velocity.y * Math.min(submerged, 1);
        cube.body.applyForce(new CANNON.Vec3(0, buoy + drag, 0));
      });
      if (cube.body.position.y < size / 2 + 0.02) { cube.body.position.y = size / 2 + 0.02; cube.body.velocity.y = Math.max(cube.body.velocity.y, 0); }
      if (settled === null && sim.time > 1 && Math.abs(cube.body.velocity.y) < 0.05 && cube.body.position.y < waterY + 0.4) {
        settleTimer += dt;
        if (settleTimer > 0.5) settled = Math.min(Math.max(waterY - (cube.body.position.y - size / 2), 0), size) / size * 100;
      } else settleTimer = 0;
    };
    const fracNow = () => Math.min(Math.max(waterY - (cube.body.position.y - size / 2), 0), size) / size * 100;
    sim.metrics = () => [
      ['물체 밀도', p.density + ' kg/m³ (물 1000)'],
      ['지금 잠긴 비율', fmt(fracNow(), 0) + ' %'],
      ['이론 잠긴 비율', p.density >= 1000 ? '가라앉아요' : fmt(p.density / 10, 0) + ' %'],
      ['상태', p.density < 1000 ? '떠요' : (p.density === 1000 ? '물속에서 멈춰요' : '가라앉아요')],
    ];
    sim.graphValue = fracNow;
    sim.status = () => '밀도를 바꿔 잠기는 비율이 어떻게 달라지는지 보세요.';
    sim.result = () => settled;
  }

  else if (labId === 'friction') {
    sim.world = makeWorld(CANNON);
    const mat = new CANNON.Material('box'), gmat = new CANNON.Material('g');
    sim.world.addContactMaterial(new CANNON.ContactMaterial(mat, gmat, { friction: 0, restitution: 0 }));
    groundBody(CANNON, sim.world, gmat);
    const crate = box(CANNON, sim.world, { size: [0.8, 0.8, 0.8], mass: 2, pos: [0, 0.41, 0], color: COLORS.green, material: mat, vel: [p.speed, 0, 0] });
    crate.body.angularFactor.set(0, 0, 0);
    sim.items = [crate];
    let stopped = null;
    sim.step = (dt) => {
      stepWorld(dt, () => {
        const vx = crate.body.velocity.x;
        if (Math.abs(vx) > 0.001) {
          // 운동마찰력 μ·m·g, 멈추는 순간을 넘기지 않게 속도 상한
          let f = p.friction * 2 * G * Math.sign(vx);
          const maxF = Math.abs(vx) * 2 / (1 / 240);
          if (Math.abs(f) > maxF) f = maxF * Math.sign(vx);
          crate.body.applyForce(new CANNON.Vec3(-f, 0, 0));
        }
      });
      if (stopped === null && sim.time > 0.2 && Math.abs(crate.body.velocity.x) < 0.03) stopped = crate.body.position.x;
    };
    sim.metrics = () => [
      ['지금 속도', fmt(Math.abs(crate.body.velocity.x)) + ' m/s'],
      ['미끄러진 거리', fmt(crate.body.position.x) + ' m'],
      ['멈춘 거리', stopped !== null ? fmt(stopped) + ' m' : '미끄러지는 중'],
      ['이론 거리', fmt(theory.frictionDistance(p.speed, p.friction)) + ' m'],
    ];
    sim.graphValue = () => Math.abs(crate.body.velocity.x);
    sim.status = () => stopped !== null ? '멈췄어요. 표면을 바꿔 다시 재 보세요.' : '상자가 미끄러지고 있어요.';
    sim.result = () => stopped;
  }

  else if (labId === 'circular') {
    sim.world = makeWorld(CANNON, 0); // 탁자 위, 중력은 탁자가 받쳐 줌
    const center = new CANNON.Body({ mass: 0, position: new CANNON.Vec3(0, 0.6, 0) });
    sim.world.addBody(center);
    const ball = sphere(CANNON, sim.world, { r: 0.3, mass: p.mass, pos: [p.radius, 0.6, 0], color: COLORS.red, vel: [0, 0, -p.speed] });
    ball.body.linearFactor.set(1, 0, 1);
    sim.world.addConstraint(new CANNON.DistanceConstraint(center, ball.body, p.radius, 1e6));
    sim.items = [ball, decor('cylinder', [0.16, 1.2], COLORS.dark, [0, 0.6, 0])];
    sim.lines = [{ from: [0, 0.6, 0], toBody: ball.body }];
    let prevAng = Math.atan2(ball.body.position.z, ball.body.position.x), totalAng = 0, period = null;
    sim.step = (dt) => {
      stepWorld(dt);
      const ang = Math.atan2(ball.body.position.z, ball.body.position.x);
      let d = ang - prevAng;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      totalAng += Math.abs(d);
      prevAng = ang;
      if (period === null && totalAng >= 2 * Math.PI) period = sim.time;
    };
    sim.metrics = () => {
      const v = ball.body.velocity.length();
      const rNow = Math.hypot(ball.body.position.x, ball.body.position.z);
      return [
        ['지금 속도', fmt(v) + ' m/s'],
        ['반지름', fmt(rNow) + ' m'],
        ['한 바퀴 시간', period ? fmt(period) + ' 초' : '재는 중…'],
        ['이론 주기', fmt(theory.circularPeriod(p.radius, p.speed)) + ' 초'],
        ['실이 당기는 힘', fmt(theory.circularForce(p.mass, p.radius, v), 1) + ' N'],
      ];
    };
    sim.graphValue = () => ball.body.velocity.length();
    sim.status = () => '실이 가운데로 당겨서 공이 원을 그려요.';
    sim.result = () => period;
  }

  else {
    return createExtraSimulation(CANNON, labId, p);
  }

  return sim;
}

// ───────────────────────── 50개 확장 ─────────────────────────
export const CATEGORIES = ['운동과 힘', '에너지', '파동과 소리', '빛', '전기·자기', '열·압력·유체'];
const CAT_OF = {
  fall: '운동과 힘', incline: '운동과 힘', pendulum: '운동과 힘', spring: '운동과 힘',
  collision: '운동과 힘', projectile: '운동과 힘', lever: '운동과 힘', friction: '운동과 힘',
  circular: '운동과 힘', buoyancy: '열·압력·유체',
};
const V = (key, label, unit, min, max, step, def, hint = '') => ({ key, label, unit, min, max, step, def, hint });
const SEL = (key, label, options, def = 0) => ({ key, label, type: 'select', options, def });
const Q = (q, options, answer, why) => ({ q, options, answer, why });
const E = (core, now, try_, caution) => ({ core, now, try: try_, caution });
const CAM = { pos: [7, 5, 10], target: [0, 1.5, 0] };

LABS.push(
  { id: 'uniform', no: 11, cat: '운동과 힘', title: '등속운동', sub: '일정한 속도로 가기', goal: '속도를 바꿔 거리와 시간의 관계를 봐요.',
    vars: [V('speed', '속도', 'm/s', 1, 10, 0.5, 4, '자전거 약 5m/s')],
    explain: E('속도가 일정하면 거리는 시간에 비례해 늘어나요.', '그래프가 곧은 직선이 되는 것이 등속운동의 표시예요.', '속도를 2배로 하고 같은 시간에 간 거리를 비교해 보세요.', '실제로는 마찰 때문에 계속 힘을 줘야 속도가 유지돼요.'),
    quiz: [Q('4m/s로 5초 가면 거리는?', ['9m', '20m', '1.25m'], 1, '거리 = 속도 × 시간 = 4×5 = 20m예요.')],
    graphLabel: '간 거리 (m)', camera: CAM },
  { id: 'accel', no: 12, cat: '운동과 힘', title: '가속운동', sub: '점점 빨라지기', goal: '가속도를 바꿔 속도가 어떻게 늘어나는지 봐요.',
    vars: [V('accel', '가속도', 'm/s²', 0.5, 5, 0.5, 2, '자동차 출발 약 3m/s²'), V('v0', '처음 속도', 'm/s', 0, 6, 0.5, 0)],
    explain: E('가속도는 1초마다 속도가 얼마나 늘어나는지예요.', '가속도가 일정하면 속도는 곧게, 거리는 곡선으로 늘어나요.', '가속도를 2배로 하고 3초 뒤 속도를 비교해 보세요.', '속도가 빨라질수록 공기 저항이 커져 가속이 줄어요.'),
    quiz: [Q('가속도 2m/s²로 정지에서 3초 뒤 속도는?', ['2m/s', '5m/s', '6m/s'], 2, '속도 = 가속도 × 시간 = 6m/s예요.')],
    graphLabel: '속도 (m/s)', camera: CAM },
  { id: 'planet', no: 13, cat: '운동과 힘', title: '행성의 중력', sub: '달에서 떨어뜨리기', goal: '행성을 바꿔 같은 높이에서 떨어지는 시간을 재요.',
    vars: [SEL('planet', '행성 고르기', [{ v: 0, label: '달 (1.6m/s²)' }, { v: 1, label: '화성 (3.7m/s²)' }, { v: 2, label: '지구 (9.8m/s²)' }, { v: 3, label: '목성 (24.8m/s²)' }], 0),
           V('height', '떨어뜨리는 높이', 'm', 2, 10, 0.5, 5)],
    explain: E('중력이 약한 행성에서는 천천히 떨어져요.', '달에서는 지구보다 약 2.5배 오래 걸려요.', '달과 목성에서 떨어지는 시간을 비교해 보세요.', '목성은 땅이 없는 가스 행성이라 실제로는 구름 속으로 떨어져요.'),
    quiz: [Q('달에서 공을 떨어뜨리면 지구보다?', ['빨리 떨어져요', '천천히 떨어져요', '똑같아요'], 1, '달의 중력은 지구의 약 1/6이에요.')],
    graphLabel: '공의 높이 (m)', camera: CAM },
  { id: 'terminal', no: 14, cat: '운동과 힘', title: '종단속도', sub: '낙하산과 공기 저항', goal: '낙하산 크기와 질량을 바꿔 떨어지는 속도를 봐요.',
    vars: [V('mass', '질량', 'kg', 1, 20, 1, 5), V('area', '낙하산 넓이', 'm²', 0.2, 5, 0.2, 2, '우산 약 1m²')],
    explain: E('공기 저항이 중력과 같아지면 속도가 더 늘지 않아요.', '낙하산이 넓을수록, 가벼울수록 천천히 내려와요.', '넓이를 5배로 하고 마지막 속도를 비교해 보세요.', '처음에는 빨라지다가 저항이 커지며 일정해져요.'),
    quiz: [Q('낙하산을 더 크게 만들면 내려오는 속도는?', ['빨라져요', '느려져요', '같아요'], 1, '넓을수록 공기 저항이 커져요.')],
    graphLabel: '떨어지는 속도 (m/s)', camera: CAM },
  { id: 'inertia', no: 15, cat: '운동과 힘', title: '관성', sub: '갑자기 멈추는 수레', goal: '수레가 갑자기 멈출 때 상자가 어떻게 되는지 봐요.',
    vars: [V('speed', '수레 속도', 'm/s', 2, 8, 0.5, 5), V('friction', '바닥 마찰', '', 0.05, 0.8, 0.05, 0.2, '미끄러우면 작아요')],
    explain: E('움직이던 물체는 계속 움직이려고 해요. 이것이 관성이에요.', '수레가 갑자기 멈춰도 상자는 앞으로 미끄러져요.', '마찰을 크게 하면 상자가 덜 미끄러지는지 보세요.', '버스에서 급브레이크를 밟으면 몸이 앞으로 쏠리는 것도 관성이에요. 안전벨트가 필요해요.'),
    quiz: [Q('달리던 버스가 급히 멈추면 승객은?', ['뒤로 넘어져요', '앞으로 쏠려요', '그대로예요'], 1, '몸이 계속 앞으로 가려고 해요.')],
    graphLabel: '상자와 수레의 차이 (m)', camera: CAM },
  { id: 'action', no: 16, cat: '운동과 힘', title: '작용·반작용', sub: '서로 밀어내기', goal: '두 사람이 서로 밀 때 질량에 따라 속도가 어떻게 달라지는지 봐요.',
    vars: [V('massA', '왼쪽 사람 질량', 'kg', 30, 90, 5, 40), V('massB', '오른쪽 사람 질량', 'kg', 30, 90, 5, 60)],
    explain: E('밀면 상대도 똑같은 힘으로 나를 밀어요.', '가벼운 쪽이 더 빠르게 밀려나요. 운동량의 합은 0으로 유지돼요.', '질량을 같게 했다가 한쪽만 무겁게 해 보세요.', '로켓이 가스를 뒤로 뿜어 앞으로 가는 것도 작용·반작용이에요.'),
    quiz: [Q('가벼운 사람과 무거운 사람이 서로 밀면 더 빠른 쪽은?', ['무거운 쪽', '가벼운 쪽', '같아요'], 1, '같은 힘을 받아도 가벼울수록 더 빨라져요.')],
    graphLabel: '왼쪽 사람 속도 (m/s)', camera: CAM },
  { id: 'torque', no: 17, cat: '운동과 힘', title: '돌림힘', sub: '문 밀어 열기', goal: '미는 위치와 힘을 바꿔 문이 열리는 빠르기를 봐요.',
    vars: [V('force', '미는 힘', 'N', 5, 60, 5, 25), V('dist', '경첩에서 거리', 'm', 0.2, 1, 0.1, 0.8, '문 손잡이는 경첩에서 멀어요')],
    explain: E('돌림힘 = 힘 × 경첩에서 거리예요.', '경첩에서 멀리 밀수록 같은 힘으로 쉽게 열려요.', '거리만 절반으로 줄이고 열리는 시간을 비교해 보세요.', '손잡이가 경첩 반대쪽에 있는 이유예요.'),
    quiz: [Q('문을 쉽게 열려면 어디를 밀어야 할까요?', ['경첩 가까이', '경첩에서 멀리', '가운데'], 1, '거리가 길수록 돌림힘이 커져요.')],
    graphLabel: '문 열린 각도 (°)', camera: CAM },
  { id: 'com', no: 18, cat: '운동과 힘', title: '무게중심', sub: '균형 잡기', goal: '양쪽 물체의 위치를 바꿔 무게중심이 어디인지 찾아요.',
    vars: [V('massL', '왼쪽 물체 질량', 'kg', 1, 10, 0.5, 3), V('massR', '오른쪽 물체 질량', 'kg', 1, 10, 0.5, 6),
           V('posR', '오른쪽 물체 위치', 'm', 0.5, 2.5, 0.1, 1.5, '가운데에서 떨어진 거리')],
    explain: E('무게중심은 양쪽 무게가 균형을 이루는 점이에요.', '무거운 쪽에 무게중심이 더 가까워요.', '오른쪽을 무겁게 하고 무게중심 표시가 어디로 가는지 보세요.', '오뚝이는 무게중심이 낮아서 잘 넘어지지 않아요.'),
    quiz: [Q('무거운 물체 쪽으로 무게중심은?', ['멀어져요', '가까워져요', '그대로예요'], 1, '무게가 큰 쪽으로 중심이 끌려가요.')],
    graphLabel: '기울기 (°)', camera: CAM },
  { id: 'roller', no: 19, cat: '에너지', title: '롤러코스터', sub: '위치에너지와 운동에너지', goal: '출발 높이를 바꿔 아래에서의 속도를 봐요.',
    vars: [V('height', '출발 높이', 'm', 3, 20, 1, 10, '건물 3층 약 10m'), V('mass', '수레 질량', 'kg', 100, 800, 50, 400)],
    explain: E('높은 곳의 위치에너지가 내려오며 운동에너지로 바뀌어요.', '아래에서는 속도가 가장 빠르고, 질량은 속도와 상관없어요.', '높이를 4배로 하고 아래 속도가 몇 배인지 보세요.', '실제로는 마찰로 에너지가 조금씩 열로 빠져요.'),
    quiz: [Q('출발 높이를 4배로 하면 아래 속도는 약?', ['4배', '2배', '같아요'], 1, '속도는 높이의 제곱근에 비례해요.')],
    graphLabel: '속도 (m/s)', camera: { pos: [0, 7, 16], target: [0, 3, 0] } },
  { id: 'work', no: 20, cat: '에너지', title: '일과 일률', sub: '짐 들어 올리기', goal: '무게·높이·시간을 바꿔 한 일과 일률을 계산해요.',
    vars: [V('mass', '짐 질량', 'kg', 1, 50, 1, 20), V('height', '들어 올리는 높이', 'm', 1, 10, 0.5, 3, '건물 1층 약 3m'),
           V('time', '걸리는 시간', '초', 1, 20, 1, 5)],
    explain: E('일 = 힘 × 거리, 일률 = 일을 시간으로 나눈 값이에요.', '같은 일을 빨리 하면 일률(힘을 쓰는 빠르기)이 커요.', '시간을 절반으로 줄이고 일률을 비교해 보세요.', '전구의 W(와트)도 일률의 단위예요.'),
    quiz: [Q('같은 짐을 같은 높이까지 2배 빨리 들면 일률은?', ['같아요', '2배', '절반'], 1, '일은 같지만 시간이 절반이라 일률이 2배예요.')],
    graphLabel: '짐의 높이 (m)', camera: CAM },
  { id: 'elastic', no: 21, cat: '에너지', title: '탄성에너지', sub: '용수철 발사대', goal: '용수철을 누른 정도와 단단함을 바꿔 공이 날아가는 거리를 봐요.',
    vars: [V('k', '용수철 단단함', 'N/m', 50, 500, 25, 200), V('compress', '누른 길이', 'm', 0.1, 0.8, 0.05, 0.4)],
    explain: E('눌린 용수철에 저장된 에너지가 공의 운동에너지로 바뀌어요.', '더 많이 누를수록, 단단할수록 공이 빠르게 나가요.', '누른 길이를 2배로 하고 속도가 몇 배인지 보세요.', '활시위를 당기는 것도 탄성에너지를 모으는 거예요.'),
    quiz: [Q('누른 길이를 2배로 하면 저장 에너지는?', ['2배', '4배', '같아요'], 1, '탄성에너지는 누른 길이의 제곱에 비례해요.')],
    graphLabel: '공의 높이 (m)', camera: CAM },
  { id: 'wave', no: 22, cat: '파동과 소리', title: '파동 기초', sub: '줄 흔들기', goal: '진동수와 장력을 바꿔 파장과 속도를 봐요.',
    vars: [V('freq', '진동수', 'Hz', 0.5, 4, 0.25, 1.5), V('tension', '줄의 장력', 'N', 5, 80, 5, 20), V('amp', '진폭', 'm', 0.1, 0.8, 0.05, 0.4)],
    explain: E('파동의 속도 = 진동수 × 파장이에요.', '줄을 팽팽하게 당기면 파동이 더 빨리 전해져요.', '장력을 4배로 하고 파장이 어떻게 되는지 보세요.', '파동은 에너지를 옮기지만 줄 자체는 제자리에서 흔들려요.'),
    quiz: [Q('진동수를 2배로 하면 파장은? (속도 일정)', ['2배', '절반', '같아요'], 1, '속도 = 진동수 × 파장이라 파장이 절반이 돼요.')],
    graphLabel: '가운데 점 높이 (m)', camera: CAM },
  { id: 'pitch', no: 23, cat: '파동과 소리', title: '소리의 높이', sub: '진동수와 음높이', goal: '진동수를 바꿔 파형과 음이름을 봐요.',
    vars: [V('freq', '진동수', 'Hz', 110, 880, 10, 440, '440Hz는 라(A) 음')],
    explain: E('진동수가 클수록 높은 소리가 나요.', '한 옥타브 올라가면 진동수가 2배가 돼요.', '220, 440, 880Hz로 바꿔 파형이 촘촘해지는지 보세요.', '사람 귀는 약 20~20000Hz를 들어요.'),
    quiz: [Q('라(440Hz)보다 한 옥타브 높은 음의 진동수는?', ['450Hz', '660Hz', '880Hz'], 2, '옥타브가 올라가면 진동수가 2배예요.')],
    graphLabel: '파형 높이', camera: CAM },
  { id: 'loudness', no: 24, cat: '파동과 소리', title: '소리의 크기', sub: '진폭과 데시벨', goal: '진폭을 바꿔 소리 크기가 어떻게 달라지는지 봐요.',
    vars: [V('amp', '진폭', '', 0.05, 1, 0.05, 0.4)],
    explain: E('진폭이 클수록 큰 소리가 나요.', '데시벨은 로그 눈금이라 10dB 커지면 약 10배 에너지예요.', '진폭을 2배로 하면 데시벨이 얼마나 오르는지 보세요.', '85dB 이상 큰 소리를 오래 들으면 귀가 상해요.'),
    quiz: [Q('큰 소리와 작은 소리를 가르는 것은?', ['진동수', '진폭', '파장'], 1, '진폭이 클수록 큰 소리예요.')],
    graphLabel: '파형 높이', camera: CAM },
  { id: 'standing', no: 25, cat: '파동과 소리', title: '정상파', sub: '기타줄의 진동', goal: '배음 차수를 바꿔 줄이 진동하는 모양을 봐요.',
    vars: [SEL('harmonic', '배음 고르기', [{ v: 1, label: '기본음 (1배)' }, { v: 2, label: '2배음' }, { v: 3, label: '3배음' }, { v: 4, label: '4배음' }], 1),
           V('length', '줄 길이', 'm', 0.5, 2, 0.1, 1, '기타줄 약 0.65m')],
    explain: E('양끝이 고정된 줄은 정해진 모양으로만 진동해요.', '배음이 높아질수록 마디(안 움직이는 점)가 늘어나요.', '배음을 바꿔 마디 개수를 세어 보세요.', '기타 프렛을 누르면 줄이 짧아져 높은 음이 나요.'),
    quiz: [Q('2배음에서 마디는 몇 개일까요? (양끝 포함)', ['2개', '3개', '4개'], 1, '양끝과 가운데, 모두 3개예요.')],
    graphLabel: '줄 가운데 높이 (m)', camera: CAM },
  { id: 'echo', no: 26, cat: '파동과 소리', title: '메아리', sub: '소리의 반사와 거리', goal: '벽까지 거리를 바꿔 메아리가 돌아오는 시간을 재요.',
    vars: [V('distance', '벽까지 거리', 'm', 20, 340, 10, 170, '운동장 길이 약 100m')],
    explain: E('소리는 초속 약 343m로 가서 벽에 부딪혀 돌아와요.', '거리가 멀수록 메아리가 늦게 들려요.', '거리 171.5m에서 몇 초 뒤에 들리는지 보세요.', '초음파로 거리를 재는 것도 같은 원리예요.'),
    quiz: [Q('메아리가 2초 뒤에 들리면 벽까지 거리는 약?', ['343m', '686m', '171m'], 0, '왕복 686m를 갔으니 한쪽은 343m예요.')],
    graphLabel: '소리가 간 거리 (m)', camera: CAM },
  { id: 'doppler', no: 27, cat: '파동과 소리', title: '도플러 효과', sub: '다가오는 사이렌', goal: '소리 내는 물체의 속도를 바꿔 들리는 음높이를 봐요.',
    vars: [V('speed', '다가오는 속도', 'm/s', 0, 60, 2, 20, '구급차 약 15m/s'), V('freq', '원래 진동수', 'Hz', 200, 1000, 50, 600)],
    explain: E('소리 내는 물체가 다가오면 파장이 짧아져 높은 소리로 들려요.', '멀어지면 반대로 낮은 소리가 돼요.', '속도를 크게 하고 들리는 진동수를 비교해 보세요.', '별빛의 도플러 효과로 우주의 팽창을 알아냈어요.'),
    quiz: [Q('사이렌 차가 다가올 때 소리는?', ['낮아져요', '높아져요', '같아요'], 1, '파장이 압축돼 진동수가 커져요.')],
    graphLabel: '들리는 진동수 (Hz)', camera: CAM },
  { id: 'resonance', no: 28, cat: '파동과 소리', title: '공명', sub: '그네 밀어 주기', goal: '미는 진동수를 바꿔 진폭이 가장 커지는 때를 찾아요.',
    vars: [V('drive', '미는 진동수', 'Hz', 0.2, 2, 0.05, 0.5, '고유 진동수는 0.5Hz')],
    explain: E('고유 진동수와 같은 박자로 밀면 진폭이 크게 커져요.', '그네를 박자에 맞춰 미는 것과 같아요.', '0.5Hz 근처에서 진폭이 얼마나 커지는지 보세요.', '다리도 공명 때문에 흔들릴 수 있어 설계할 때 조심해요.'),
    quiz: [Q('그네를 가장 높이 올리려면?', ['아무 때나 세게 밀어요', '그네 박자에 맞춰 밀어요', '계속 잡고 있어요'], 1, '고유 진동수와 맞을 때 공명이 일어나요.')],
    graphLabel: '진폭 (m)', camera: CAM },
);
LABS.push(
  { id: 'reflection', no: 29, cat: '빛', title: '빛의 반사', sub: '거울에 비추기', goal: '들어오는 각도를 바꿔 나가는 각도를 재요.',
    vars: [V('angle', '입사각', '°', 5, 80, 1, 40)],
    explain: E('들어온 각도와 나가는 각도는 같아요.', '법선(수직선)을 기준으로 각도를 재요.', '각도를 바꿔 두 각도가 항상 같은지 보세요.', '거울, 잠망경, 반사판이 이 원리를 써요.'),
    quiz: [Q('입사각이 30°이면 반사각은?', ['15°', '30°', '60°'], 1, '입사각과 반사각은 같아요.')],
    graphLabel: '반사각 (°)', camera: CAM },
  { id: 'refraction', no: 30, cat: '빛', title: '빛의 굴절', sub: '물속에서 꺾이는 빛', goal: '각도와 물질에 따라 빛이 꺾이는 정도를 봐요.',
    vars: [V('angle', '입사각', '°', 0, 80, 1, 45),
           SEL('medium', '아래 물질', [{ v: 0, label: '물 (굴절률 1.33)' }, { v: 1, label: '유리 (1.50)' }, { v: 2, label: '다이아몬드 (2.42)' }])],
    explain: E('빛이 다른 물질로 들어갈 때 속도가 달라져 방향이 꺾여요.', '굴절률이 클수록 더 많이 꺾여요.', '물과 다이아몬드에서 꺾이는 각도를 비교해 보세요.', '물속 물고기가 실제보다 얕아 보이는 것도 굴절 때문이에요.'),
    quiz: [Q('물속의 빨대가 꺾여 보이는 까닭은?', ['반사', '굴절', '그림자'], 1, '빛이 물과 공기 경계에서 꺾여요.')],
    graphLabel: '굴절각 (°)', camera: CAM },
  { id: 'lens', no: 31, cat: '빛', title: '볼록렌즈', sub: '상 맺히기', goal: '물체 거리와 초점 거리를 바꿔 상의 위치와 크기를 봐요.',
    vars: [V('focal', '초점 거리', 'cm', 5, 20, 1, 10), V('dist', '물체 거리', 'cm', 6, 50, 1, 30)],
    explain: E('볼록렌즈는 빛을 모아 상을 만들어요.', '물체가 초점보다 멀면 거꾸로 된 상이 맺혀요.', '물체를 초점 안쪽으로 옮기면 상이 어떻게 되는지 보세요.', '돋보기, 카메라, 눈의 수정체가 볼록렌즈예요.'),
    quiz: [Q('돋보기로 글자를 크게 보려면 글자를 어디에 둬야 할까요?', ['초점보다 멀리', '초점 안쪽 가까이', '아무 데나'], 1, '초점 안쪽에서는 확대된 바로 선 상이 보여요.')],
    graphLabel: '상의 크기 배율', camera: CAM },
  { id: 'mirror', no: 32, cat: '빛', title: '오목거울', sub: '빛 모으기', goal: '물체 거리를 바꿔 오목거울에 맺히는 상을 봐요.',
    vars: [V('focal', '초점 거리', 'cm', 5, 20, 1, 10), V('dist', '물체 거리', 'cm', 6, 50, 1, 30)],
    explain: E('오목거울은 평행한 빛을 초점에 모아요.', '물체가 멀면 거꾸로, 가까우면 확대돼 보여요.', '물체를 초점 안쪽으로 옮겨 보세요.', '손전등 반사판과 화장 거울이 오목거울이에요.'),
    quiz: [Q('오목거울로 얼굴을 크게 보려면?', ['멀리서 봐요', '가까이서 봐요', '옆에서 봐요'], 1, '초점 안쪽에서는 확대돼 보여요.')],
    graphLabel: '상의 크기 배율', camera: CAM },
  { id: 'prism', no: 33, cat: '빛', title: '프리즘', sub: '빛 나누기', goal: '파장을 바꿔 색마다 꺾이는 정도를 봐요.',
    vars: [V('wavelength', '빛의 파장', 'nm', 400, 700, 10, 550, '보라 400, 빨강 700')],
    explain: E('흰 빛은 여러 색이 섞인 것이고, 색마다 꺾이는 정도가 달라요.', '보라색이 가장 많이, 빨간색이 가장 적게 꺾여요.', '파장을 400과 700으로 바꿔 보세요.', '무지개는 물방울이 프리즘 역할을 해서 생겨요.'),
    quiz: [Q('프리즘에서 가장 많이 꺾이는 색은?', ['빨강', '초록', '보라'], 2, '파장이 짧은 보라색이 가장 많이 꺾여요.')],
    graphLabel: '꺾이는 각도 (°)', camera: CAM },
  { id: 'shadow', no: 34, cat: '빛', title: '그림자', sub: '빛과 그림자 크기', goal: '광원 거리와 물체 크기를 바꿔 그림자 크기를 재요.',
    vars: [V('dist', '광원에서 물체까지', 'm', 0.5, 4, 0.1, 1.5), V('size', '물체 크기', 'm', 0.2, 1.2, 0.05, 0.6)],
    explain: E('빛은 곧게 가서 물체 뒤에 그림자를 만들어요.', '물체가 광원에 가까울수록 그림자가 커져요.', '물체를 광원 쪽으로 옮겨 보세요.', '일식과 월식도 그림자 때문에 생겨요.'),
    quiz: [Q('그림자를 크게 만들려면 물체를?', ['벽에 붙여요', '광원에 가까이 둬요', '작게 만들어요'], 1, '광원에 가까울수록 그림자가 커져요.')],
    graphLabel: '그림자 크기 (m)', camera: CAM },
  { id: 'pinhole', no: 35, cat: '빛', title: '바늘구멍 사진기', sub: '거꾸로 맺히는 상', goal: '거리들을 바꿔 상의 크기를 봐요.',
    vars: [V('objDist', '물체에서 구멍까지', 'm', 0.5, 4, 0.1, 2), V('imgDist', '구멍에서 화면까지', 'm', 0.2, 2, 0.05, 0.8)],
    explain: E('작은 구멍을 지난 빛은 화면에 거꾸로 된 상을 만들어요.', '화면이 멀수록 상이 커지고 어두워져요.', '화면 거리를 2배로 하고 상 크기를 보세요.', '우리 눈의 망막에도 거꾸로 된 상이 맺혀요.'),
    quiz: [Q('바늘구멍 사진기의 상은?', ['바로 서 있어요', '거꾸로 서 있어요', '옆으로 누워요'], 1, '빛이 곧게 가서 위아래가 바뀌어요.')],
    graphLabel: '상의 크기 (m)', camera: CAM },
  { id: 'ohm', no: 36, cat: '전기·자기', title: '옴의 법칙', sub: '전압·저항·전류', goal: '전압과 저항을 바꿔 전류를 재요.',
    vars: [V('volt', '전압', 'V', 1, 24, 0.5, 6, '건전지 1.5V'), V('resist', '저항', 'Ω', 2, 100, 1, 20)],
    explain: E('전류 = 전압 ÷ 저항이에요.', '전압이 크면 전류가 커지고, 저항이 크면 작아져요.', '전압을 2배로 하고 전류를 비교해 보세요.', '젖은 손으로 전기를 만지면 저항이 작아져 위험해요.'),
    quiz: [Q('6V에 20Ω을 연결하면 전류는?', ['0.3A', '3A', '120A'], 0, '6÷20 = 0.3A예요.')],
    graphLabel: '전류 (A)', camera: CAM },
  { id: 'series', no: 37, cat: '전기·자기', title: '직렬회로', sub: '한 줄로 연결', goal: '저항 두 개를 직렬로 연결해 전체 저항과 전류를 봐요.',
    vars: [V('r1', '저항 1', 'Ω', 2, 50, 1, 10), V('r2', '저항 2', 'Ω', 2, 50, 1, 20), V('volt', '전압', 'V', 3, 24, 0.5, 12)],
    explain: E('직렬에서는 저항이 더해지고 전류는 어디서나 같아요.', '전압은 저항 크기에 비례해 나뉘어요.', '저항 하나를 키우면 전류가 어떻게 되는지 보세요.', '옛날 크리스마스 전구는 직렬이라 하나 끊어지면 다 꺼졌어요.'),
    quiz: [Q('10Ω과 20Ω을 직렬로 이으면 전체 저항은?', ['6.7Ω', '30Ω', '200Ω'], 1, '직렬에서는 저항이 더해져요.')],
    graphLabel: '전류 (A)', camera: CAM },
  { id: 'parallel', no: 38, cat: '전기·자기', title: '병렬회로', sub: '나란히 연결', goal: '저항 두 개를 병렬로 연결해 전류가 나뉘는 것을 봐요.',
    vars: [V('r1', '저항 1', 'Ω', 2, 50, 1, 10), V('r2', '저항 2', 'Ω', 2, 50, 1, 20), V('volt', '전압', 'V', 3, 24, 0.5, 12)],
    explain: E('병렬에서는 전압이 같고 전류가 갈라져요.', '전체 저항은 가장 작은 저항보다도 작아져요.', '저항을 하나 더 달면 전체 전류가 어떻게 되는지 보세요.', '집의 콘센트들은 병렬이라 하나를 꺼도 나머지는 켜져요.'),
    quiz: [Q('병렬로 전구를 하나 더 달면 전체 전류는?', ['줄어요', '늘어요', '같아요'], 1, '길이 하나 더 생겨 전류가 늘어요.')],
    graphLabel: '전체 전류 (A)', camera: CAM },
  { id: 'power', no: 39, cat: '전기·자기', title: '전력과 전구', sub: '밝기와 소비전력', goal: '전압과 저항을 바꿔 전구의 밝기(전력)를 봐요.',
    vars: [V('volt', '전압', 'V', 3, 24, 0.5, 12), V('resist', '전구 저항', 'Ω', 4, 100, 1, 24)],
    explain: E('전력 = 전압 × 전류, 단위는 와트(W)예요.', '전력이 클수록 전구가 밝고 전기요금도 늘어요.', '전압을 2배로 하면 전력이 몇 배인지 보세요.', 'LED 전구는 같은 밝기에 전력을 훨씬 적게 써요.'),
    quiz: [Q('전압을 2배로 하면 전력은 약?', ['2배', '4배', '같아요'], 1, '전류도 2배가 돼서 전력은 4배예요.')],
    graphLabel: '전력 (W)', camera: CAM },
  { id: 'electromagnet', no: 40, cat: '전기·자기', title: '전자석', sub: '전류로 자석 만들기', goal: '전류와 코일 감은 수를 바꿔 들어 올리는 클립 수를 봐요.',
    vars: [V('current', '전류', 'A', 0.2, 3, 0.1, 1.5), V('turns', '코일 감은 수', '번', 10, 200, 10, 100)],
    explain: E('코일에 전류를 흘리면 자석이 돼요. 많이 감을수록 세져요.', '전류를 끊으면 자석 성질이 사라져요.', '감은 수를 2배로 하고 클립 수를 비교해 보세요.', '전자석은 고철 크레인, 모터, 스피커에 쓰여요.'),
    quiz: [Q('전자석을 세게 만드는 방법이 아닌 것은?', ['전류를 크게', '코일을 많이 감기', '코일을 느슨하게'], 2, '전류와 감은 수가 클수록 세져요.')],
    graphLabel: '들어 올린 클립 수', camera: { pos: [5.5, 4.5, 8], target: [0, 2.2, 0] } },
  { id: 'magnet', no: 41, cat: '전기·자기', title: '자석의 극', sub: '밀고 당기기', goal: '거리와 극 방향을 바꿔 자석 사이의 힘을 봐요.',
    vars: [V('dist', '자석 사이 거리', 'cm', 2, 20, 0.5, 8),
           SEL('pole', '마주 보는 극', [{ v: 0, label: '다른 극 (N-S)' }, { v: 1, label: '같은 극 (N-N)' }])],
    explain: E('다른 극은 당기고 같은 극은 밀어요.', '가까울수록 힘이 훨씬 세져요.', '거리를 절반으로 줄이고 힘을 비교해 보세요.', '지구도 거대한 자석이라 나침반이 북쪽을 가리켜요.'),
    quiz: [Q('N극과 N극을 가까이 대면?', ['당겨요', '밀어요', '아무 일 없어요'], 1, '같은 극끼리는 밀어내요.')],
    graphLabel: '힘의 크기 (상대값)', camera: { pos: [5.5, 4.5, 8.5], target: [0, 2, 0] } },
  { id: 'coulomb', no: 42, cat: '전기·자기', title: '정전기', sub: '전하 사이의 힘', goal: '전하량과 거리를 바꿔 전기력을 계산해요.',
    vars: [V('q1', '전하 1', 'μC', 1, 20, 1, 10), V('q2', '전하 2', 'μC', -20, 20, 1, -10), V('dist', '거리', 'cm', 2, 30, 1, 10)],
    explain: E('다른 전하는 당기고 같은 전하는 밀어요.', '거리가 2배면 힘은 1/4로 줄어요.', '거리를 2배로 하고 힘을 비교해 보세요.', '풍선을 머리에 문지르면 정전기로 붙어요.'),
    quiz: [Q('거리를 2배로 하면 전기력은?', ['절반', '1/4', '같아요'], 1, '힘은 거리의 제곱에 반비례해요.')],
    graphLabel: '전기력 (N)', camera: { pos: [5.5, 4.5, 8.5], target: [0, 2, 0] } },
  { id: 'generator', no: 43, cat: '전기·자기', title: '발전기', sub: '자석으로 전기 만들기', goal: '자석을 움직이는 속도와 코일 감은 수를 바꿔 전압을 봐요.',
    vars: [V('speed', '자석 속도', '', 0.5, 4, 0.25, 2), V('turns', '코일 감은 수', '번', 20, 400, 20, 200)],
    explain: E('코일 속 자기장이 변하면 전기가 생겨요(전자기 유도).', '빠르게 움직일수록, 많이 감을수록 전압이 커져요.', '속도를 2배로 하고 전압을 비교해 보세요.', '발전소 터빈이 코일을 돌려 전기를 만들어요.'),
    quiz: [Q('코일 속 자석을 가만히 두면 전기는?', ['계속 생겨요', '생기지 않아요', '조금 생겨요'], 1, '자기장이 변해야 전기가 생겨요.')],
    graphLabel: '전압 (V)', camera: CAM },
  { id: 'motor', no: 44, cat: '전기·자기', title: '전동기', sub: '전기로 돌리기', goal: '전류와 자석 세기를 바꿔 모터 회전 속도를 봐요.',
    vars: [V('current', '전류', 'A', 0.2, 3, 0.1, 1.5), V('magnet', '자석 세기', '', 0.5, 3, 0.25, 1.5)],
    explain: E('자기장 속 코일에 전류를 흘리면 돌리는 힘이 생겨요.', '전류가 크고 자석이 셀수록 빠르게 돌아요.', '전류를 2배로 하고 회전수를 비교해 보세요.', '선풍기, 세탁기, 전기차에 전동기가 들어 있어요.'),
    quiz: [Q('전동기와 발전기의 관계는?', ['전혀 달라요', '서로 반대 과정이에요', '같은 거예요'], 1, '전동기는 전기→운동, 발전기는 운동→전기예요.')],
    graphLabel: '회전 속도 (rpm)', camera: CAM },
  { id: 'heating', no: 45, cat: '열·압력·유체', title: '물 가열하기', sub: '열량과 온도', goal: '물 양과 히터 세기를 바꿔 끓는 데 걸리는 시간을 봐요.',
    vars: [V('mass', '물 양', 'kg', 0.5, 3, 0.25, 1, '물 1kg = 1L'), V('power', '히터 세기', 'W', 200, 2000, 100, 1000, '전기포트 약 1500W')],
    explain: E('물 1kg을 1℃ 올리는 데 약 4200J이 필요해요.', '물이 많을수록, 히터가 약할수록 오래 걸려요.', '물 양을 2배로 하고 끓는 시간을 비교해 보세요.', '물은 비열이 커서 천천히 데워지고 천천히 식어요.'),
    quiz: [Q('물 2kg을 끓이는 시간은 1kg의 약?', ['같아요', '2배', '4배'], 1, '필요한 열량이 2배예요.')],
    graphLabel: '물 온도 (℃)', camera: { pos: [5, 4, 7.5], target: [0, 1.8, 0] } },
  { id: 'expansion', no: 46, cat: '열·압력·유체', title: '열팽창', sub: '뜨거우면 늘어나요', goal: '재료와 온도 변화를 바꿔 늘어난 길이를 재요.',
    vars: [SEL('material', '재료', [{ v: 0, label: '철' }, { v: 1, label: '구리' }, { v: 2, label: '알루미늄' }, { v: 3, label: '유리' }]),
           V('dt', '온도 변화', '℃', 10, 200, 5, 100), V('length', '처음 길이', 'm', 1, 50, 1, 10, '다리 상판은 수십 m')],
    explain: E('대부분의 물체는 뜨거워지면 늘어나고 차가워지면 줄어요.', '알루미늄이 철보다 약 2배 더 늘어나요.', '재료를 바꿔 늘어난 길이를 비교해 보세요.', '다리와 철로에 틈을 두는 것은 열팽창 때문이에요.'),
    quiz: [Q('철로 사이에 틈을 두는 까닭은?', ['소리 때문에', '여름에 늘어나 휘지 않게', '물 빠지게'], 1, '뜨거워지면 철이 늘어나요.')],
    graphLabel: '늘어난 길이 (mm)', camera: CAM },
  { id: 'conduction', no: 47, cat: '열·압력·유체', title: '열전도', sub: '재료마다 다른 전달', goal: '재료와 두께를 바꿔 열이 전달되는 빠르기를 봐요.',
    vars: [SEL('material', '재료', [{ v: 0, label: '구리' }, { v: 1, label: '철' }, { v: 2, label: '유리' }, { v: 3, label: '나무' }, { v: 4, label: '스티로폼' }]),
           V('thick', '두께', 'cm', 1, 20, 1, 5)],
    explain: E('금속은 열을 잘 전하고 나무·스티로폼은 잘 전하지 않아요.', '두꺼울수록 열이 천천히 지나가요.', '구리와 스티로폼의 열 전달을 비교해 보세요.', '냄비 손잡이를 나무로 만드는 이유예요.'),
    quiz: [Q('겨울에 금속 난간이 나무보다 차갑게 느껴지는 까닭은?', ['금속이 더 차가워서', '열을 빨리 빼앗아 가서', '무거워서'], 1, '온도는 같아도 열전도가 빨라요.')],
    graphLabel: '열 전달 빠르기 (W)', camera: CAM },
  { id: 'phase', no: 48, cat: '열·압력·유체', title: '상태 변화', sub: '얼음이 녹고 끓기까지', goal: '가열 세기를 바꿔 온도 그래프의 평평한 구간을 봐요.',
    vars: [V('power', '가열 세기', 'W', 200, 2000, 100, 800), V('mass', '얼음 양', 'kg', 0.2, 2, 0.1, 0.5)],
    explain: E('녹거나 끓을 때는 열을 받아도 온도가 오르지 않아요.', '그 열은 상태가 바뀌는 데 쓰여요.', '가열을 세게 하면 평평한 구간이 짧아지는지 보세요.', '땀이 마르며 시원해지는 것도 상태 변화예요.'),
    quiz: [Q('얼음이 녹는 동안 온도는?', ['계속 올라요', '0℃로 일정해요', '내려가요'], 1, '열이 녹는 데 쓰여 온도가 일정해요.')],
    graphLabel: '온도 (℃)', camera: { pos: [5, 4, 7.5], target: [0, 1.8, 0] } },
  { id: 'boyle', no: 49, cat: '열·압력·유체', title: '기체의 압력', sub: '보일 법칙', goal: '부피를 줄여 기체 압력이 어떻게 되는지 봐요.',
    vars: [V('volume', '기체 부피', 'L', 1, 10, 0.5, 5)],
    explain: E('온도가 같으면 부피를 줄일수록 압력이 커져요.', '부피가 절반이면 압력은 2배가 돼요.', '부피를 5L에서 2.5L로 줄여 보세요.', '주사기 끝을 막고 누르면 잘 안 눌리는 이유예요.'),
    quiz: [Q('부피를 1/3로 줄이면 압력은 약?', ['3배', '1/3', '같아요'], 0, '압력과 부피는 반비례해요.')],
    graphLabel: '압력 (기압)', camera: { pos: [6, 5, 9], target: [0.6, 2.2, 0] } },
  { id: 'waterpressure', no: 50, cat: '열·압력·유체', title: '물속 압력', sub: '깊을수록 세져요', goal: '깊이를 바꿔 물속 압력을 재요.',
    vars: [V('depth', '깊이', 'm', 0, 50, 1, 10, '수영장 깊이 약 2m')],
    explain: E('물속에서는 깊이 10m마다 압력이 약 1기압씩 늘어요.', '압력은 모든 방향으로 똑같이 작용해요.', '깊이 10m와 40m의 압력을 비교해 보세요.', '잠수함은 깊은 바다의 압력을 견디게 튼튼하게 만들어요.'),
    graphLabel: '압력 (기압)', camera: { pos: [6.5, 5, 9.5], target: [0.4, 2.4, 0] },
    quiz: [Q('깊이 20m에서 물의 압력은 약 몇 기압일까요? (물만)', ['1기압', '2기압', '20기압'], 1, '10m마다 약 1기압씩 늘어요.')] },
);
for (const lab of LABS) if (!lab.cat) lab.cat = CAT_OF[lab.id];

// ───────────────────────── 추가 실습 시뮬레이션 ─────────────────────────
function dyn(kind, size, color, pos, extra = {}) {
  return { kind, size, color, body: null, pos: [...pos], rotZ: 0, rotY: 0, ...extra };
}
export const calc = {
  ohm: (v, r) => v / r,
  seriesR: (a, b) => a + b,
  parallelR: (a, b) => a * b / (a + b),
  power: (v, r) => v * v / r,
  snell: (deg, n) => Math.asin(Math.min(Math.sin(deg * Math.PI / 180) / n, 1)) * 180 / Math.PI,
  lensImage: (f, d) => (d === f ? Infinity : f * d / (d - f)),
  waveSpeed: (tension) => Math.sqrt(tension / 0.05),
  echoTime: d => 2 * d / 343,
  doppler: (f, v) => f * 343 / (343 - v),
  heatTime: (m, power) => m * 4200 * 80 / power,
  expansion: (alpha, L, dt) => alpha * L * dt * 1000, // mm
  boyle: (v) => 5 / v, // 5L에서 1기압 기준
  waterPressure: (depth) => depth / 10.3,
  coulomb: (q1, q2, distCm) => 8.99e9 * (q1 * 1e-6) * (q2 * 1e-6) / Math.pow(distCm / 100, 2),
  terminalSpeed: (m, area) => Math.sqrt(2 * m * G / (1.2 * 1.3 * area)),
  resonanceAmp: (drive, f0 = 0.5) => {
    const r = drive / f0, zeta = 0.08;
    return 0.12 / Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(2 * zeta * r, 2));
  },
};
const PLANETS = [{ name: '달', g: 1.62 }, { name: '화성', g: 3.71 }, { name: '지구', g: 9.82 }, { name: '목성', g: 24.79 }];
const MEDIA_N = [1.33, 1.50, 2.42];
const ALPHA = [12e-6, 17e-6, 23e-6, 9e-6];
const CONDUCT_K = [400, 80, 1, 0.15, 0.03];

function createExtraSimulation(CANNON, labId, p) {
  const sim = { labId, params: p, time: 0, items: [], lines: [], extras: {} };
  sim.world = makeWorld(CANNON);
  const done = (metrics, graphValue, status, result) => {
    sim.metrics = metrics; sim.graphValue = graphValue; sim.status = status; sim.result = result || (() => null);
    return sim;
  };
  const line = (points, color = 0xe8b93c) => { const l = { points, color }; sim.lines.push(l); return l; };
  // ── 3D 보강 헬퍼: 굵은 튜브(광선·자기장선·코일), 곡선, 광자 흐름 ──
  const tube = (points, radius, color, extra = {}) => {
    const it = { kind: 'tube', size: [radius], color, body: null, pos: [0, 0, 0], points, rotZ: 0, rotY: 0, ...extra };
    sim.items.push(it); return it;
  };
  const bez = (p0, p1, p2, p3, n = 28) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([0, 1, 2].map(a =>
        u * u * u * p0[a] + 3 * u * u * t * p1[a] + 3 * u * t * t * p2[a] + t * t * t * p3[a]));
    }
    return pts;
  };
  const ellipsePts = (cx, cy, cz, rx, ry, az = 0, n = 44) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n * Math.PI * 2, ex = Math.cos(t) * rx;
      pts.push([cx + ex * Math.cos(az), cy + Math.sin(t) * ry, cz + ex * Math.sin(az)]);
    }
    return pts;
  };
  const helixY = (cx, cy, cz, r, h, turns) => {
    const pts = [], n = Math.max(24, Math.round(turns * 14));
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = t * turns * Math.PI * 2;
      pts.push([cx + Math.cos(a) * r, cy - h / 2 + t * h, cz + Math.sin(a) * r]);
    }
    return pts;
  };
  const arcPts = (cx, cy, cz, r, a0, a1, n = 24) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n;
      pts.push([cx + Math.sin(a) * r, cy + Math.cos(a) * r, cz]);
    }
    return pts;
  };
  // 경로를 따라 흐르는 작은 공들(광자·전자·입자 흐름 표시)
  const flowDots = (path, count, color, speed, size = 0.09) => {
    const dots = [];
    for (let i = 0; i < count; i++) {
      const d = dyn('sphere', [size], color, path[0], { emissive: color, emissiveIntensity: 0.85, noShadow: true });
      dots.push(d); sim.items.push(d);
    }
    const segLen = [];
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], (path[i][2] || 0) - (path[i - 1][2] || 0));
      segLen.push(l); total += l;
    }
    return (t, speedScale = 1) => {
      dots.forEach((d, i) => {
        let sPos = ((t * speed * speedScale + i * total / count) % total + total) % total;
        let seg = 0;
        while (seg < segLen.length - 1 && sPos > segLen[seg]) { sPos -= segLen[seg]; seg++; }
        const f = segLen[seg] > 0 ? sPos / segLen[seg] : 0;
        d.pos = [0, 1, 2].map(a => path[seg][a] + ((path[seg + 1][a] || 0) - path[seg][a]) * f);
      });
    };
  };
  const person = (x, y, color) => {
    const parts = [
      dyn('cylinder', [0.22, 0.95], color, [x, y + 0.48, 0]),
      dyn('sphere', [0.27], 0xf0c8a0, [x, y + 1.2, 0]),
      dyn('cylinder', [0.09, 0.55], COLORS.dark, [x - 0.13, y - 0.28, 0]),
      dyn('cylinder', [0.09, 0.55], COLORS.dark, [x + 0.13, y - 0.28, 0]),
    ];
    sim.items.push(...parts);
    return parts;
  };

  if (labId === 'uniform' || labId === 'accel') {
    const car = dyn('box', [1.4, 0.55, 0.8], COLORS.red, [-6, 0.55, 0]);
    const cab = dyn('box', [0.7, 0.45, 0.75], COLORS.blue, [-6, 1.05, 0]);
    sim.items = [car, cab];
    let x = -6, v = labId === 'uniform' ? p.speed : p.v0;
    sim.step = (dt) => {
      if (labId === 'accel') v += p.accel * dt;
      x += v * dt; sim.time += dt;
      if (x > 8) { x = -6; if (labId === 'accel') v = p.v0; }
      car.pos[0] = x; cab.pos[0] = x - 0.1;
    };
    const dist = () => x + 6;
    return done(() => [
      ['속도', fmt(v) + ' m/s'], ['간 거리', fmt(dist()) + ' m'], ['걸린 시간', fmt(sim.time, 1) + ' 초'],
      ...(labId === 'accel' ? [['가속도', fmt(p.accel) + ' m/s²']] : [['거리 ÷ 시간', sim.time > 0.1 ? fmt(dist() / sim.time) + ' m/s' : '-']]),
    ], () => labId === 'uniform' ? dist() : v,
      () => labId === 'uniform' ? '일정한 속도로 가고 있어요.' : '점점 빨라지고 있어요.',
      () => v);
  }

  if (labId === 'planet') {
    const planet = PLANETS[p.planet];
    sim.world = makeWorld(CANNON, -planet.g);
    const mat = new CANNON.Material('g'); groundBody(CANNON, sim.world, mat);
    const ball = sphere(CANNON, sim.world, { r: 0.35, mass: 1, pos: [0, p.height, 0], color: COLORS.yellow, material: mat });
    sim.items = [ball];
    let landed = null;
    sim.step = (dt) => {
      const n = Math.max(1, Math.round(dt / (1 / 240)));
      for (let i = 0; i < n; i++) sim.world.step(1 / 240);
      sim.time += dt;
      if (landed === null && ball.body.position.y <= 0.37 && sim.time > 0.05) landed = sim.time;
    };
    const theoryT = Math.sqrt(2 * (p.height - 0.35) / planet.g);
    return done(() => [
      ['행성', planet.name + ' (중력 ' + planet.g + ' m/s²)'],
      ['지금 높이', fmt(Math.max(ball.body.position.y - 0.35, 0)) + ' m'],
      ['떨어진 시간', landed ? fmt(landed) + ' 초' : '떨어지는 중'],
      ['이론 시간', fmt(theoryT) + ' 초'],
    ], () => Math.max(ball.body.position.y - 0.35, 0),
      () => planet.name + '에서 떨어뜨렸어요.', () => landed);
  }

  if (labId === 'terminal') {
    const person = dyn('sphere', [0.35], COLORS.red, [0, 11, 0]);
    const chute = dyn('cone', [Math.sqrt(p.area / Math.PI), 0.7], COLORS.yellow, [0, 11.9, 0]);
    sim.items = [person, chute];
    let y = 11, v = 0, maxV = 0;
    const vt = calc.terminalSpeed(p.mass, p.area);
    sim.step = (dt) => {
      const drag = 0.5 * 1.2 * 1.3 * p.area * v * v;
      v += (G - drag / p.mass) * dt;
      y -= v * dt; sim.time += dt;
      maxV = Math.max(maxV, v);
      if (y < 0.4) { y = 0.4; v = 0; }
      person.pos[1] = y; chute.pos[1] = y + 0.9;
    };
    return done(() => [
      ['지금 속도', fmt(v) + ' m/s'], ['종단속도 (이론)', fmt(vt) + ' m/s'],
      ['남은 높이', fmt(Math.max(y - 0.4, 0)) + ' m'],
    ], () => v, () => '속도가 일정해지는지 보세요.', () => maxV);
  }

  if (labId === 'inertia') {
    const cart = dyn('box', [2.2, 0.25, 1.1], COLORS.gray, [-5, 0.45, 0]);
    const crate = dyn('box', [0.8, 0.8, 0.8], COLORS.green, [-5, 1.0, 0]);
    const wall = dyn('box', [0.4, 2.2, 1.4], COLORS.dark, [4.5, 1.1, 0]);
    sim.items = [cart, crate, wall];
    let cx = -5, bx = -5, cv = p.speed, bv = p.speed, stopped = false;
    sim.step = (dt) => {
      sim.time += dt;
      if (!stopped && cx + 1.1 >= 4.3) { stopped = true; cv = 0; }
      cx += cv * dt;
      // 상자: 마찰이 수레 속도에 맞추려 하지만 μ·g까지만 가능
      const dv = cv - bv;
      const maxDv = p.friction * G * dt;
      bv += Math.max(-maxDv, Math.min(maxDv, dv));
      bx += bv * dt;
      if (bx > 4.0) { bx = 4.0; bv = 0; }
      cart.pos[0] = cx; crate.pos[0] = bx;
    };
    return done(() => [
      ['수레 속도', fmt(cv) + ' m/s'], ['상자 속도', fmt(bv) + ' m/s'],
      ['상자가 앞으로 간 거리', fmt(Math.max(bx - cx, 0)) + ' m'],
    ], () => Math.max(bx - cx, 0),
      () => stopped ? '수레는 멈췄는데 상자는 계속 가요!' : '수레가 벽 쪽으로 가고 있어요.',
      () => bx - cx);
  }

  if (labId === 'action') {
    const a = dyn('box', [0.7, 1.5, 0.7], COLORS.red, [-0.8, 0.75, 0]);
    const b = dyn('box', [0.7, 1.5, 0.7], COLORS.blue, [0.8, 0.75, 0]);
    sim.items = [a, b];
    const impulse = 240; // N·s
    const va = -impulse / p.massA, vb = impulse / p.massB;
    let xa = -0.8, xb = 0.8;
    sim.step = (dt) => {
      sim.time += dt;
      const t = Math.min(sim.time, 4);
      xa = -0.8 + va * Math.max(t - 0.3, 0);
      xb = 0.8 + vb * Math.max(t - 0.3, 0);
      a.pos[0] = xa; b.pos[0] = xb;
    };
    return done(() => [
      ['왼쪽 속도', fmt(Math.abs(va)) + ' m/s'], ['오른쪽 속도', fmt(vb) + ' m/s'],
      ['운동량 합', fmt(p.massA * va + p.massB * vb, 1) + ' kg·m/s'],
    ], () => va, () => '가벼운 쪽이 더 빠르게 밀려나요.', () => va);
  }

  if (labId === 'torque') {
    const door = dyn('box', [2.2, 3, 0.12], COLORS.wood, [1.1, 1.5, 0]);
    const post = dyn('cylinder', [0.09, 3.2], COLORS.dark, [0, 1.6, 0]);
    const hand = dyn('sphere', [0.18], COLORS.red, [p.dist * 2.2, 1.5, 0.3]);
    sim.items = [door, post, hand];
    const inertia = 12 * 2.2 * 2.2 / 3; // 문 질량 12kg
    let theta = 0, omega = 0;
    sim.step = (dt) => {
      sim.time += dt;
      const torque = p.force * (p.dist * 2.2) * Math.cos(Math.min(theta, 1.2));
      omega += (torque / inertia - 0.25 * omega) * dt;
      theta = Math.min(theta + omega * dt, Math.PI / 2);
      door.rotY = -theta;
      door.pos = [Math.cos(theta) * 1.1, 1.5, Math.sin(theta) * 1.1];
      hand.pos = [Math.cos(theta) * p.dist * 2.2, 1.5, Math.sin(theta) * p.dist * 2.2 + 0.3];
    };
    return done(() => [
      ['돌림힘', fmt(p.force * p.dist * 2.2, 0) + ' N·m'],
      ['문 열린 각도', fmt(theta * 180 / Math.PI, 0) + '°'],
    ], () => theta * 180 / Math.PI, () => '경첩에서 멀리 밀수록 쉽게 열려요.', () => theta);
  }

  if (labId === 'com') {
    const beam = dyn('box', [5.6, 0.18, 0.7], COLORS.wood, [0, 1.6, 0]);
    const sL = 0.45 + p.massL * 0.045, sR = 0.45 + p.massR * 0.045;
    const wL = dyn('box', [sL, sL, sL], COLORS.red, [-1.5, 1.6 + 0.1 + sL / 2, 0]);
    const wR = dyn('box', [sR, sR, sR], COLORS.blue, [p.posR, 1.6 + 0.1 + sR / 2, 0]);
    const marker = dyn('cone', [0.22, 0.5], COLORS.yellow, [0, 2.6, 0], { flip: true });
    sim.items = [beam, wL, wR, marker];
    const comX = (-1.5 * p.massL + p.posR * p.massR) / (p.massL + p.massR);
    marker.pos[0] = comX;
    let theta = 0;
    const target = Math.max(-0.3, Math.min(0.3, -comX * 0.18));
    sim.step = (dt) => {
      sim.time += dt;
      theta += (target - theta) * Math.min(dt * 2.5, 1);
      beam.rotZ = theta;
      for (const [w, d] of [[wL, -1.5], [wR, p.posR]]) {
        const h = 0.1 + w.size[1] / 2;
        w.pos = [d * Math.cos(theta) - h * Math.sin(theta), 1.6 + d * Math.sin(theta) + h * Math.cos(theta), 0];
        w.rotZ = theta;
      }
    };
    return done(() => [
      ['무게중심 위치', fmt(comX) + ' m (가운데 기준)'],
      ['기울기', fmt(theta * 180 / Math.PI, 1) + '°'],
      ['균형', Math.abs(comX) < 0.05 ? '균형이 맞아요!' : (comX < 0 ? '왼쪽으로 기울어요' : '오른쪽으로 기울어요')],
    ], () => theta * 180 / Math.PI, () => '노란 표시가 무게중심이에요.', () => comX);
  }

  if (labId === 'roller') {
    const trackPts = [];
    const H = p.height;
    const heightAt = (x) => H * (0.5 + 0.5 * Math.cos(x / 14 * Math.PI * 2)) * Math.exp(-Math.abs(x) / 22) + 0.6;
    for (let x = -14; x <= 14; x += 0.5) trackPts.push([x, heightAt(x), 0]);
    line(trackPts, 0x8a8f98);
    const cart = dyn('box', [0.9, 0.5, 0.7], COLORS.red, [-14, heightAt(-14) + 0.3, 0]);
    sim.items = [cart];
    let x = -13.5;
    const speedAt = (xx) => Math.sqrt(Math.max(2 * G * (heightAt(-14) - heightAt(xx)), 0.05));
    sim.step = (dt) => {
      sim.time += dt;
      const v = speedAt(x);
      const slope = (heightAt(x + 0.1) - heightAt(x - 0.1)) / 0.2;
      x += v / Math.sqrt(1 + slope * slope) * dt;
      if (x > 13.5) x = -13.5;
      cart.pos = [x, heightAt(x) + 0.3, 0];
      cart.rotZ = Math.atan(slope);
    };
    return done(() => {
      const v = speedAt(x), h = heightAt(x) - 0.6;
      return [
        ['지금 높이', fmt(h, 1) + ' m'], ['지금 속도', fmt(v, 1) + ' m/s'],
        ['위치에너지', fmt(p.mass * G * h / 1000, 1) + ' kJ'],
        ['운동에너지', fmt(0.5 * p.mass * v * v / 1000, 1) + ' kJ'],
        ['아래에서 속도 (이론)', fmt(Math.sqrt(2 * G * H), 1) + ' m/s'],
      ];
    }, () => speedAt(x), () => '내려갈 때 빨라지고 올라갈 때 느려져요.', () => speedAt(0));
  }

  if (labId === 'work') {
    const crate = dyn('box', [0.9, 0.9, 0.9], COLORS.green, [0, 0.45, 0]);
    sim.items = [crate, dyn('box', [0.2, p.height + 1, 0.2], COLORS.gray, [1.4, (p.height + 1) / 2, 0])];
    sim.step = (dt) => {
      sim.time += dt;
      const t = Math.min(sim.time / p.time, 1);
      crate.pos[1] = 0.45 + p.height * t;
    };
    const work = p.mass * G * p.height;
    return done(() => [
      ['한 일', fmt(work, 0) + ' J'], ['일률', fmt(work / p.time, 0) + ' W'],
      ['지금 높이', fmt(crate.pos[1] - 0.45) + ' m'],
    ], () => crate.pos[1] - 0.45, () => '같은 일을 빨리 하면 일률이 커요.', () => work / p.time);
  }

  if (labId === 'elastic') {
    const ball = dyn('sphere', [0.3], COLORS.yellow, [-4, 1.2, 0]);
    const springBar = dyn('box', [1.2, 0.5, 0.5], COLORS.gray, [-5.2, 1.2, 0]);
    sim.items = [ball, springBar];
    const v0 = p.compress * Math.sqrt(p.k / 0.5);
    let t = 0, landed = null;
    sim.step = (dt) => {
      sim.time += dt; t += dt;
      const x = -4 + v0 * t, y = 1.2 - 0.5 * G * t * t;
      if (y <= 0.3 && landed === null) landed = x + 4;
      ball.pos = [x, Math.max(y, 0.3), 0];
      springBar.size[0] = 1.2 - p.compress * Math.exp(-t * 6);
    };
    const rangeTheory = v0 * Math.sqrt(2 * 0.9 / G);
    return done(() => [
      ['저장된 에너지', fmt(0.5 * p.k * p.compress ** 2, 1) + ' J'],
      ['나가는 속도', fmt(v0, 1) + ' m/s'],
      ['날아간 거리', landed !== null ? fmt(landed) + ' m' : '날아가는 중'],
      ['이론 거리', fmt(rangeTheory) + ' m'],
    ], () => Math.max(ball.pos[1] - 0.3, 0), () => '누른 길이를 바꿔 보세요.', () => landed);
  }

  if (labId === 'wave' || labId === 'pitch' || labId === 'loudness' || labId === 'standing') {
    let freq, amp, lambda, speed;
    if (labId === 'wave') { freq = p.freq; amp = p.amp; speed = calc.waveSpeed(p.tension); lambda = speed / freq; }
    if (labId === 'pitch') { freq = p.freq / 220; amp = 0.5; lambda = 3; speed = freq * lambda; }
    if (labId === 'loudness') { freq = 1.5; amp = p.amp; lambda = 3.3; speed = freq * lambda; }
    if (labId === 'standing') { freq = p.harmonic * 0.8; amp = 0.6; lambda = 2 * p.length * 5 / p.harmonic; speed = freq * lambda; }
    const N = 49, ropePts = [], beads = [];
    for (let i = 0; i < N; i++) ropePts.push([-5 + i * (10 / (N - 1)), 2, 0]);
    // 받침대와 바닥 레일
    sim.items.push(dyn('box', [11.6, 0.18, 1.4], COLORS.wood, [0, 0.35, 0]));
    for (const px of [-5.3, 5.3]) sim.items.push(dyn('box', [0.22, 1.8, 0.5], COLORS.dark, [px, 1.2, 0]));
    const rope = tube(ropePts, 0.05, COLORS.blue, { dynamicPoints: true, emissive: 0x1d4e89, emissiveIntensity: 0.35 });
    for (let i = 0; i < N; i += 4) {
      const b = dyn('sphere', [i === 24 ? 0.14 : 0.09], i === 24 ? COLORS.red : COLORS.yellow, ropePts[i]);
      beads.push({ b, i }); sim.items.push(b);
    }
    let speakerCone = null, rings = [], oscillator = null;
    if (labId === 'pitch' || labId === 'loudness') {
      // 스피커: 상자 + 진동판(원뿔) + 퍼져 나가는 소리 고리
      sim.items.push(dyn('box', [0.9, 1.9, 1.5], COLORS.dark, [-6.4, 2, 0]));
      speakerCone = dyn('cone', [0.72, 0.85], COLORS.gray, [-5.75, 2, 0], { rotZ: -Math.PI / 2 });
      sim.items.push(speakerCone, dyn('sphere', [0.24], COLORS.dark, [-5.45, 2, 0]));
      for (let i = 0; i < 5; i++) {
        const r = dyn('ring', [1], COLORS.yellow, [-5.2, 2, 0],
          { rotY: Math.PI / 2, opacity: 0.5, emissive: 0xe8b93c, emissiveIntensity: 0.5, noShadow: true });
        r.scale = 0.4; rings.push(r); sim.items.push(r);
      }
    } else if (labId === 'standing') {
      // 기타 몸통과 마디 표시
      const body1 = dyn('sphere', [1.15], COLORS.wood, [4.1, 1.15, -0.55]); body1.scaleZ = 0.32;
      const body2 = dyn('sphere', [0.85], COLORS.wood, [3.1, 1.35, -0.55]); body2.scaleZ = 0.32;
      sim.items.push(body1, body2, dyn('cylinder', [0.42, 0.1], COLORS.dark, [3.7, 1.25, -0.15], { rotX: Math.PI / 2 }));
      for (let i = 0; i <= p.harmonic; i++) {
        sim.items.push(dyn('sphere', [0.13], COLORS.dark, [-5 + 10 * i / p.harmonic, 2, 0.22]));
      }
    } else {
      // 파동: 왼쪽 흔드는 손잡이 + 오른쪽 도르래와 추(장력)
      oscillator = dyn('box', [0.5, 0.5, 0.5], COLORS.red, [-5.55, 2, 0]);
      sim.items.push(oscillator,
        dyn('ring', [0.34], COLORS.gray, [5.55, 2, 0]),
        dyn('cylinder', [0.3, 0.7], COLORS.dark, [5.55, 0.95, 0]));
      tube([[5, 2, 0], [5.55, 2.3, 0], [5.55, 1.35, 0]], 0.03, COLORS.dark);
    }
    let centerY = 2;
    sim.step = (dt) => {
      sim.time += dt;
      for (let i = 0; i < N; i++) {
        const x = -5 + i * (10 / (N - 1));
        let y;
        if (labId === 'standing') y = 2 + amp * Math.sin(p.harmonic * Math.PI * (x + 5) / 10) * Math.cos(2 * Math.PI * freq * sim.time);
        else y = 2 + amp * Math.sin(2 * Math.PI * ((x + 5) / lambda - freq * sim.time));
        ropePts[i][1] = y;
        if (i === 24) centerY = y;
      }
      rope.points = ropePts;
      for (const { b, i } of beads) b.pos = [...ropePts[i]];
      if (oscillator) oscillator.pos[1] = ropePts[0][1];
      if (speakerCone) {
        const vib = Math.sin(2 * Math.PI * freq * 2 * sim.time) * 0.07 * (labId === 'loudness' ? amp : 0.6);
        speakerCone.pos[0] = -5.75 + vib;
        rings.forEach((r, i) => {
          const age = (sim.time * 0.55 + i / 5) % 1;
          r.pos[0] = -5.2 + age * 3.2;
          r.scale = 0.45 + age * 1.7;
          r.opacity = (1 - age) * 0.75 * (labId === 'loudness' ? Math.min(amp * 1.6, 1) : 0.8);
        });
      }
    };
    const noteName = (f) => {
      const names = ['도', '도#', '레', '레#', '미', '파', '파#', '솔', '솔#', '라', '라#', '시'];
      const n = Math.round(12 * Math.log2(f / 440)) + 9;
      return names[((n % 12) + 12) % 12];
    };
    return done(() => {
      if (labId === 'wave') return [['진동수', fmt(p.freq) + ' Hz'], ['파장', fmt(lambda) + ' m'], ['파동 속도', fmt(speed) + ' m/s'], ['주기', fmt(1 / freq) + ' 초']];
      if (labId === 'pitch') return [['진동수', p.freq + ' Hz'], ['음이름', noteName(p.freq) + ' 근처'], ['주기', fmt(1000 / p.freq, 1) + ' ms']];
      if (labId === 'loudness') return [['진폭', fmt(p.amp)], ['소리 크기', fmt(30 + 60 * Math.log10(p.amp / 0.05) / Math.log10(20), 0) + ' dB 쯤'], ['비교', p.amp < 0.2 ? '속삭임 수준' : p.amp < 0.6 ? '대화 수준' : '청소기 수준']];
      return [['배음', p.harmonic + '배음'], ['마디 수', (p.harmonic + 1) + '개'], ['진동수 비', p.harmonic + '배']];
    }, () => centerY - 2, () => '줄과 소리 고리가 움직이는 모습을 보세요.', () => lambda);
  }
  if (labId === 'echo') {
    const wallX = 2 + (p.distance - 20) / 320 * 4.5;
    // 절벽 벽돌벽
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
      sim.items.push(dyn('box', [0.7, 0.85, 1.25], r % 2 ? 0x9a8f7a : 0x8a7a63,
        [wallX + (r % 2) * 0.18, 0.45 + r * 0.88, -1.3 + c * 1.3]));
    }
    person(-6, 0.55, COLORS.red);
    sim.items.push(dyn('cone', [0.55, 1.1], COLORS.green, [-7.3, 0.9, -1.6]),
      dyn('cone', [0.45, 0.9], COLORS.green, [-7.1, 0.75, 1.7]));
    const rings = [];
    for (let i = 0; i < 4; i++) {
      const r = dyn('ring', [1], COLORS.yellow, [-6, 1.75, 0],
        { rotY: Math.PI / 2, opacity: 0.6, emissive: 0xe8b93c, emissiveIntensity: 0.6, noShadow: true });
      r.scale = 0.3; rings.push(r); sim.items.push(r);
    }
    const pulse = dyn('sphere', [0.17], COLORS.yellow, [-6, 1.75, 0],
      { emissive: 0xe8b93c, emissiveIntensity: 1.2, glow: 1.4, glowOpacity: 0.6, noShadow: true });
    sim.items.push(pulse);
    const total = calc.echoTime(p.distance);
    sim.step = (dt) => {
      sim.time += dt;
      const cycle = total + 0.6;
      rings.forEach((r, i) => {
        const age = (sim.time + i * cycle / 4) % cycle;
        const frac = age / total;
        if (frac > 1) { r.opacity = 0; return; }
        const go = frac <= 0.5 ? frac * 2 : 2 - frac * 2;
        r.pos[0] = -6 + go * (wallX - 0.4 + 6);
        r.scale = 0.35 + go * 1.9;
        r.opacity = 0.75 * (1 - Math.abs(frac - 0.5));
      });
      const t = sim.time % cycle;
      const frac = t / total;
      pulse.pos[0] = frac <= 0.5 ? -6 + frac * 2 * (wallX - 0.4 + 6)
        : frac <= 1 ? (wallX - 0.4) - (frac - 0.5) * 2 * (wallX - 0.4 + 6) : -6;
    };
    return done(() => [
      ['벽까지 거리', p.distance + ' m'], ['메아리 시간', fmt(total) + ' 초'],
      ['소리 속도', '343 m/s'],
    ], () => Math.min(sim.time % (total + 0.6), total) * 343, () => '소리 고리가 벽에 부딪혀 돌아와요.', () => total);
  }
  if (labId === 'doppler') {
    sim.items.push(dyn('box', [17, 0.14, 2.6], 0x555b63, [0, 0.32, 0]));
    for (let i = 0; i < 9; i++) sim.items.push(dyn('box', [0.9, 0.04, 0.18], COLORS.white, [-7.2 + i * 1.8, 0.42, 0]));
    const carBody = dyn('box', [1.7, 0.55, 0.95], COLORS.red, [-7, 0.85, 0]);
    const carCab = dyn('box', [0.9, 0.5, 0.88], COLORS.white, [-7.1, 1.35, 0]);
    const siren = dyn('sphere', [0.17], 0x3d7bd9, [-7.1, 1.75, 0],
      { emissive: 0x3d7bd9, emissiveIntensity: 1.4, glow: 1.6, glowOpacity: 0.65, noShadow: true });
    const wheels = [[-0.55, 0.5], [0.55, 0.5], [-0.55, -0.5], [0.55, -0.5]].map(([dx, dz]) =>
      dyn('cylinder', [0.27, 0.16], COLORS.dark, [-7 + dx, 0.55, dz], { rotX: Math.PI / 2 }));
    sim.items.push(carBody, carCab, siren, ...wheels);
    person(6.2, 0.55, COLORS.blue);
    const rings = [];
    for (let i = 0; i < 9; i++) {
      const r = dyn('ring', [1], COLORS.yellow, [-7, 1.6, 0],
        { rotY: Math.PI / 2, opacity: 0.6, emissive: 0xe8b93c, emissiveIntensity: 0.55, noShadow: true });
      r.scale = 0.3; r.age = i * 0.42; r.cx = -7 - i * 0.42 * (p.speed / 8);
      rings.push(r); sim.items.push(r);
    }
    const heard = calc.doppler(p.freq, p.speed);
    let carX = -7;
    sim.step = (dt) => {
      sim.time += dt;
      carX = -7 + (sim.time * (p.speed / 8)) % 12;
      carBody.pos[0] = carX; carCab.pos[0] = carX - 0.1; siren.pos[0] = carX - 0.1;
      wheels.forEach((w, i) => { w.pos[0] = carX + (i % 2 ? 0.55 : -0.55); w.rotY = sim.time * p.speed * 0.4; });
      siren.glowOpacity = 0.4 + 0.35 * Math.abs(Math.sin(sim.time * 6));
      for (const r of rings) {
        r.age += dt;
        if (r.age > 3.8) { r.age = 0; r.cx = carX; }
        r.pos[0] = r.cx;
        r.scale = 0.3 + r.age * 1.15;
        r.opacity = Math.max(0, 0.8 - r.age * 0.21);
      }
    };
    return done(() => [
      ['원래 진동수', p.freq + ' Hz'], ['들리는 진동수', fmt(heard, 0) + ' Hz'],
      ['다가오는 속도', p.speed + ' m/s'],
    ], () => heard, () => '소리 고리 간격이 차 앞뒤로 다른 것을 보세요.', () => heard);
  }
  if (labId === 'resonance') {
    for (const px of [-2.2, 2.2]) sim.items.push(dyn('box', [0.22, 4.1, 0.5], COLORS.dark, [px, 2.05, 0]));
    sim.items.push(dyn('box', [4.8, 0.22, 0.5], COLORS.dark, [0, 4.1, 0]));
    const seat = dyn('box', [1.1, 0.16, 0.6], COLORS.wood, [0, 1.05, 0]);
    const bob = dyn('sphere', [0.34], COLORS.red, [0, 1.55, 0]);
    const hand = dyn('sphere', [0.2], 0xf0c8a0, [-1.6, 1.4, 0]);
    sim.items.push(seat, bob, hand);
    const ropeL = tube([[0, 4.05, 0.25], [0, 1.1, 0.25]], 0.03, COLORS.dark, { dynamicPoints: true });
    const ropeR = tube([[0, 4.05, -0.25], [0, 1.1, -0.25]], 0.03, COLORS.dark, { dynamicPoints: true });
    const amp = calc.resonanceAmp(p.drive);
    let curAmp = 0;
    sim.step = (dt) => {
      sim.time += dt;
      curAmp += (amp - curAmp) * Math.min(dt * 0.8, 1);
      const x = curAmp * Math.sin(2 * Math.PI * p.drive * sim.time);
      const y = 1.05 + x * x * 0.09;
      seat.pos = [x, y, 0]; seat.rotZ = -x * 0.12;
      bob.pos = [x, y + 0.5, 0];
      ropeL.points = [[0, 4.05, 0.25], [x, y + 0.05, 0.25]];
      ropeR.points = [[0, 4.05, -0.25], [x, y + 0.05, -0.25]];
      hand.pos[0] = x - 1.15 + Math.sin(2 * Math.PI * p.drive * sim.time - 0.7) * 0.35;
      hand.pos[1] = y + 0.35;
    };
    return done(() => [
      ['미는 진동수', fmt(p.drive) + ' Hz'], ['고유 진동수', '0.5 Hz'],
      ['진폭', fmt(curAmp) + ' m'], ['공명', Math.abs(p.drive - 0.5) < 0.06 ? '공명이 일어나요!' : '아직 아니에요'],
    ], () => curAmp, () => '0.5Hz 박자로 밀 때 그네가 크게 흔들려요.', () => amp);
  }
  if (labId === 'reflection' || labId === 'refraction') {
    const ang = p.angle * Math.PI / 180;
    const isRefl = labId === 'reflection';
    const outAng = isRefl ? p.angle : calc.snell(p.angle, MEDIA_N[p.medium]);
    const outRad = outAng * Math.PI / 180;
    const hitY = 2.1;
    if (isRefl) {
      // 둥근 거울 + 테두리 + 받침
      sim.items.push(dyn('cylinder', [2.5, 0.14], 0xd7dde3, [0, hitY, 0],
        { metalness: 0.9, roughness: 0.12 }));
      const rim = dyn('ring', [2.5], COLORS.dark, [0, hitY + 0.05, 0], { rotX: Math.PI / 2 });
      sim.items.push(rim, dyn('box', [0.3, 2, 0.3], COLORS.dark, [0, 1, 0]),
        dyn('box', [1.8, 0.18, 1.8], COLORS.dark, [0, 0.12, 0]));
    } else {
      // 유리 수조 + 물 + 물고기
      sim.items.push(dyn('box', [7.4, 2.2, 3.2], 0xbfd4de, [0, 1.15, 0], { opacity: 0.16, roughness: 0.1 }));
      sim.items.push(dyn('box', [7.1, 2.0, 2.9], COLORS.water, [0, 1.1, 0], { opacity: 0.42, roughness: 0.15 }));
      const fish = dyn('sphere', [0.3], 0xe8863c, [2.1, 0.85, 0.6]); fish.scaleX = 1.7;
      const tail = dyn('cone', [0.26, 0.5], 0xe8863c, [1.45, 0.85, 0.6], { rotZ: Math.PI / 2 });
      sim.items.push(fish, tail, dyn('cylinder', [0.32, 0.08], COLORS.yellow, [-1.8, 0.35, -0.5],
        { metalness: 0.7, roughness: 0.3 }));
    }
    const src = [-Math.sin(ang) * 3.6, hitY + Math.cos(ang) * 3.6, 0];
    const out = isRefl
      ? [Math.sin(outRad) * 3.6, hitY + Math.cos(outRad) * 3.6, 0]
      : [Math.sin(outRad) * 2.3, hitY - Math.cos(outRad) * 2.3, 0];
    // 레이저 장치
    const laser = dyn('cylinder', [0.17, 1.15], COLORS.dark,
      [src[0] - Math.sin(ang) * 0.55, src[1] + Math.cos(ang) * 0.55, 0], { rotZ: ang + Math.PI });
    sim.items.push(laser, dyn('sphere', [0.13], COLORS.red, src,
      { emissive: 0xd94f3d, emissiveIntensity: 1.6, glow: 1.3, glowOpacity: 0.6, noShadow: true }));
    tube([src, [0, hitY, 0]], 0.05, COLORS.red, { emissive: 0xd94f3d, emissiveIntensity: 0.9, noShadow: true });
    tube([[0, hitY, 0], out], 0.05, COLORS.blue, { emissive: 0x3d7bd9, emissiveIntensity: 0.9, noShadow: true });
    const flow = flowDots([src, [0, hitY, 0], out], 9, 0xffd94d, 3.2, 0.085);
    // 법선(점선)과 각도 호
    for (let i = 0; i < 6; i++) {
      tube([[0, hitY + 0.25 + i * 0.42, 0], [0, hitY + 0.48 + i * 0.42, 0]], 0.022, 0x8a8f98, { noShadow: true });
    }
    tube(arcPts(0, hitY, 0.12, 1.15, -ang, 0), 0.025, COLORS.red, { noShadow: true });
    if (isRefl) tube(arcPts(0, hitY, 0.12, 1.15, 0, outRad), 0.025, COLORS.blue, { noShadow: true });
    else {
      const pts = [];
      for (let i = 0; i <= 20; i++) {
        const a = outRad * i / 20;
        pts.push([Math.sin(a) * 1.0, hitY - Math.cos(a) * 1.0, 0.12]);
      }
      tube(pts, 0.025, COLORS.blue, { noShadow: true });
    }
    sim.items.push(dyn('sphere', [0.11], COLORS.yellow, [0, hitY, 0],
      { emissive: 0xe8b93c, emissiveIntensity: 1.2, glow: 1.1, glowOpacity: 0.55, noShadow: true }));
    sim.step = (dt) => { sim.time += dt; flow(sim.time); };
    return done(() => isRefl
      ? [['입사각', p.angle + '°'], ['반사각', fmt(outAng, 1) + '°']]
      : [['입사각', p.angle + '°'], ['굴절각', fmt(outAng, 1) + '°'], ['굴절률', String(MEDIA_N[p.medium])]],
      () => outAng, () => isRefl ? '레이저 빛이 거울에서 꺾이는 각도를 보세요.' : '빛이 물속에서 꺾이는 정도를 보세요.', () => outAng);
  }
  if (labId === 'lens' || labId === 'mirror') {
    const f = p.focal / 10, d = p.dist / 10;
    const imgD = calc.lensImage(f, d);
    const mag = imgD === Infinity ? 0 : -imgD / d;
    const axisY = 2.1, objH = 1.35;
    const objX = -Math.min(d * 1.6, 6.4);
    const fVis = f * 1.6;
    const imgH = Math.max(-2.2, Math.min(2.2, objH * mag));
    const imgX = imgD === Infinity ? 5.6
      : (labId === 'lens' ? 1 : -1) * Math.max(-5.6, Math.min(5.6, imgD * 1.6));
    // 광학대 레일과 받침
    sim.items.push(dyn('box', [13.5, 0.16, 0.7], COLORS.dark, [0, 0.55, 0]));
    for (let i = 0; i < 13; i++) sim.items.push(dyn('box', [0.06, 0.2, 0.74], COLORS.white, [-6 + i, 0.58, 0]));
    tube([[-6.6, axisY, -0.55], [6.6, axisY, -0.55]], 0.02, 0x8a8f98, { noShadow: true });
    const arrow = (x, h, color, opacity = 1) => {
      const parts = [
        dyn('cylinder', [0.07, Math.abs(h)], color, [x, axisY + h / 2, 0], { opacity, emissive: color, emissiveIntensity: 0.25 }),
        dyn('cone', [0.19, 0.42], color, [x, axisY + h + (h >= 0 ? 0.21 : -0.21), 0],
          { opacity, rotZ: h >= 0 ? 0 : Math.PI, emissive: color, emissiveIntensity: 0.25 }),
        dyn('box', [0.16, axisY - 0.6, 0.16], COLORS.dark, [x, (axisY + 0.6) / 2, 0]),
      ];
      sim.items.push(...parts);
      return parts;
    };
    arrow(objX, objH, COLORS.red);
    if (imgD !== Infinity) arrow(imgX, imgH === 0 ? 0.1 : imgH, COLORS.blue, 0.9);
    // 렌즈 / 오목거울 본체
    if (labId === 'lens') {
      sim.items.push(dyn('cylinder', [1.65, 0.2], COLORS.water, [0, axisY, 0],
        { rotZ: Math.PI / 2, opacity: 0.38, roughness: 0.1, emissive: 0x2a6ea8, emissiveIntensity: 0.25 }));
      const rim = dyn('ring', [1.65], COLORS.dark, [0, axisY, 0], { rotY: Math.PI / 2 });
      sim.items.push(rim);
    } else {
      sim.items.push(dyn('cylinder', [1.65, 0.22], 0xd7dde3, [0.28, axisY, 0],
        { rotZ: Math.PI / 2, metalness: 0.9, roughness: 0.12 }));
      const rim = dyn('ring', [1.65], COLORS.dark, [0.18, axisY, 0], { rotY: Math.PI / 2 });
      sim.items.push(rim, dyn('box', [0.35, 1.5, 0.35], COLORS.dark, [0.55, 1.3, 0]));
    }
    sim.items.push(dyn('box', [0.18, axisY - 0.6, 0.18], COLORS.dark, [0, (axisY + 0.6) / 2, 0]));
    // 초점 표시
    for (const fx of labId === 'lens' ? [-fVis, fVis] : [-fVis]) {
      sim.items.push(dyn('sphere', [0.11], COLORS.yellow, [fx, axisY, 0.3],
        { emissive: 0xe8b93c, emissiveIntensity: 1.1, glow: 0.9, glowOpacity: 0.5, noShadow: true }));
    }
    // 스크린(실상이 맺히는 곳)
    if (imgD !== Infinity && imgD > 0) {
      sim.items.push(dyn('box', [0.1, 3.4, 2.2], COLORS.white, [imgX + (labId === 'lens' ? 0.35 : -0.35), axisY, -0.4],
        { opacity: 0.5, roughness: 0.9 }));
    }
    const objTip = [objX, axisY + objH, 0];
    const imgTip = [imgX, axisY + imgH, 0];
    const ray1 = [objTip, [0, axisY + objH, 0], imgTip];
    const ray2 = [objTip, [0, axisY, 0], imgTip];
    const ray3 = [objTip, [0, axisY + imgH, 0], imgTip];
    tube(ray1, 0.035, COLORS.red, { emissive: 0xd94f3d, emissiveIntensity: 0.8, noShadow: true });
    tube(ray2, 0.035, COLORS.yellow, { emissive: 0xe8b93c, emissiveIntensity: 0.8, noShadow: true });
    tube(ray3, 0.035, COLORS.blue, { emissive: 0x3d7bd9, emissiveIntensity: 0.8, noShadow: true });
    const flow1 = flowDots(ray1, 7, 0xffd94d, 3.4, 0.075);
    const flow2 = flowDots(ray3, 7, 0x9fd0ff, 3.4, 0.075);
    sim.step = (dt) => { sim.time += dt; flow1(sim.time); flow2(sim.time + 0.4); };
    return done(() => [
      ['초점 거리', p.focal + ' cm'], ['물체 거리', p.dist + ' cm'],
      ['상 거리', imgD === Infinity ? '맺히지 않아요' : fmt(imgD * 10, 1) + ' cm'],
      ['배율', imgD === Infinity ? '-' : fmt(Math.abs(mag)) + '배 ' + (mag < 0 ? '(거꾸로)' : '(바로)')],
    ], () => Math.abs(mag), () => '빨강 화살표가 물체, 파랑이 상이에요. 노란 점이 초점이에요.', () => imgD * 10);
  }
  if (labId === 'prism') {
    const dev = 38 + (700 - p.wavelength) / 300 * 8;
    const prism = dyn('prism', [1.7, 3.0], 0xbfd9e8, [0, 2.3, 0],
      { opacity: 0.35, roughness: 0.08, emissive: 0x4d7a9e, emissiveIntensity: 0.2 });
    sim.items = [prism, dyn('box', [1.6, 0.5, 1.6], COLORS.dark, [0, 0.55, 0])];
    // 레이저와 흰 빛줄기
    sim.items.push(dyn('box', [1.3, 0.55, 0.7], COLORS.dark, [-6.1, 3.15, 0]),
      dyn('sphere', [0.12], COLORS.white, [-5.4, 3.15, 0],
        { emissive: 0xffffff, emissiveIntensity: 1.6, glow: 1.5, glowOpacity: 0.65, noShadow: true }));
    tube([[-5.4, 3.15, 0], [-0.75, 2.75, 0]], 0.07, 0xffffff,
      { emissive: 0xffffff, emissiveIntensity: 1.0, noShadow: true });
    tube([[-0.75, 2.75, 0], [0.75, 2.45, 0]], 0.07, 0xf2ead0,
      { emissive: 0xf2ead0, emissiveIntensity: 0.7, opacity: 0.85, noShadow: true });
    // 무지개 부채 + 스크린 스펙트럼 띠
    const colors = [0xd94f3d, 0xe8863c, 0xe8b93c, 0x4da35e, 0x3d7bd9, 0x6a4dd9];
    const screenX = 5.9;
    sim.items.push(dyn('box', [0.14, 4.6, 2.6], COLORS.white, [screenX + 0.25, 2.1, 0], { roughness: 0.9 }));
    let selPath = null;
    colors.forEach((c, i) => {
      const a = (dev + i * 1.7) * Math.PI / 180;
      const end = [screenX, 2.45 - Math.tan(a - 0.5) * (screenX - 0.75), 0];
      tube([[0.75, 2.45, 0], end], 0.055, c, { emissive: c, emissiveIntensity: 0.95, noShadow: true });
      const band = dyn('box', [0.08, 0.34, 1.7], c, [screenX + 0.12, end[1], 0],
        { emissive: c, emissiveIntensity: 0.55, noShadow: true });
      sim.items.push(band);
      const bandWl = 680 - i * 52;
      if (Math.abs(bandWl - p.wavelength) < 30) selPath = [[-5.4, 3.15, 0], [-0.75, 2.75, 0], [0.75, 2.45, 0], end];
    });
    if (!selPath) selPath = [[-5.4, 3.15, 0], [-0.75, 2.75, 0], [0.75, 2.45, 0], [screenX, 1.4, 0]];
    const flow = flowDots(selPath, 10, 0xffd94d, 4.2, 0.08);
    sim.step = (dt) => { sim.time += dt; flow(sim.time); };
    return done(() => [
      ['파장', p.wavelength + ' nm'], ['꺾이는 각도', fmt(dev, 1) + '°'],
      ['색', p.wavelength < 450 ? '보라' : p.wavelength < 500 ? '파랑' : p.wavelength < 570 ? '초록' : p.wavelength < 620 ? '노랑·주황' : '빨강'],
    ], () => dev, () => '흰 빛이 프리즘에서 무지개로 갈라져요.', () => dev);
  }
  if (labId === 'shadow' || labId === 'pinhole') {
    const isShadow = labId === 'shadow';
    const lampPos = [-5.6, 2.6, 0];
    const lamp = dyn('sphere', [0.34], COLORS.yellow, lampPos,
      { emissive: 0xe8b93c, emissiveIntensity: 1.7, glow: 2.6, glowOpacity: 0.7, noShadow: true });
    sim.items = [lamp, dyn('box', [0.18, 2.3, 0.18], COLORS.dark, [-5.6, 1.15, 0]),
      dyn('box', [1.1, 0.16, 1.1], COLORS.dark, [-5.6, 0.1, 0])];
    const objSize = isShadow ? p.size : 1.2;
    const objX = isShadow ? -5.6 + p.dist : -5.6 + p.objDist;
    const screenX = isShadow ? 4.8 : objX + p.imgDist * 2.4;
    let imgSize;
    if (isShadow) {
      imgSize = objSize * 2 * (screenX + 5.6) / p.dist;
      // 나무 물체 + 스크린 + 그림자 + 빛 원뿔
      sim.items.push(dyn('cylinder', [0.14, objSize * 1.1], COLORS.wood, [objX, objSize * 0.55, 0]));
      const crown = dyn('sphere', [objSize * 0.75], COLORS.green, [objX, objSize * 1.1 + objSize * 0.6, 0]);
      sim.items.push(crown);
      sim.items.push(dyn('box', [0.14, 4.8, 3.4], COLORS.white, [screenX, 2.4, 0], { roughness: 0.9 }));
      const shadow = dyn('sphere', [Math.min(imgSize / 2, 2.1)], 0x2e3238, [screenX - 0.14, 2.6, 0],
        { opacity: 0.78, noShadow: true });
      shadow.scaleX = 0.08;
      sim.items.push(shadow);
      const coneLen = screenX + 5.6;
      const cone = dyn('cone', [Math.min(imgSize / 2, 2.3), coneLen], COLORS.yellow,
        [(-5.6 + screenX) / 2, 2.6, 0],
        { rotZ: Math.PI / 2, opacity: 0.13, emissive: 0xe8b93c, emissiveIntensity: 0.7, noShadow: true });
      sim.items.push(cone);
      tube([lampPos, [objX, 2.6 + objSize, 0], [screenX, 2.6 + imgSize / 2, 0]], 0.03, COLORS.yellow,
        { emissive: 0xe8b93c, emissiveIntensity: 0.8, noShadow: true });
      tube([lampPos, [objX, 2.6 - objSize, 0], [screenX, 2.6 - imgSize / 2, 0]], 0.03, COLORS.yellow,
        { emissive: 0xe8b93c, emissiveIntensity: 0.8, noShadow: true });
    } else {
      imgSize = 2.4 * p.imgDist / p.objDist;
      // 화살표 물체 + 바늘구멍 상자 + 거꾸로 맺힌 상
      const holeX = objX + 0.9;
      sim.items.push(dyn('cylinder', [0.08, 2.4], COLORS.red, [objX, 2.6, 0],
        { emissive: 0xd94f3d, emissiveIntensity: 0.3 }));
      sim.items.push(dyn('cone', [0.24, 0.5], COLORS.red, [objX, 4.05, 0],
        { emissive: 0xd94f3d, emissiveIntensity: 0.3 }));
      const camW = Math.max(screenX - holeX, 0.8);
      sim.items.push(dyn('box', [camW, 3.6, 2.6], COLORS.wood, [holeX + camW / 2, 2.4, 0], { opacity: 0.92 }));
      sim.items.push(dyn('box', [0.12, 3.6, 2.6], COLORS.dark, [holeX, 2.4, 0]));
      sim.items.push(dyn('sphere', [0.09], COLORS.yellow, [holeX, 2.6, 0],
        { emissive: 0xe8b93c, emissiveIntensity: 1.4, glow: 1.0, glowOpacity: 0.6, noShadow: true }));
      sim.items.push(dyn('box', [0.1, 3.4, 2.2], COLORS.white, [screenX, 2.4, 0], { roughness: 0.9 }));
      const imgH = Math.min(imgSize, 3.2);
      sim.items.push(dyn('cylinder', [0.07, imgH], COLORS.blue, [screenX - 0.14, 2.6, 0],
        { emissive: 0x3d7bd9, emissiveIntensity: 0.5, noShadow: true }));
      sim.items.push(dyn('cone', [0.2, 0.42], COLORS.blue, [screenX - 0.14, 2.6 - imgH / 2 - 0.2, 0],
        { rotZ: Math.PI, emissive: 0x3d7bd9, emissiveIntensity: 0.5, noShadow: true }));
      tube([[objX, 3.8, 0], [holeX, 2.6, 0], [screenX, 2.6 - imgSize / 2, 0]], 0.032, COLORS.red,
        { emissive: 0xd94f3d, emissiveIntensity: 0.85, noShadow: true });
      tube([[objX, 1.4, 0], [holeX, 2.6, 0], [screenX, 2.6 + imgSize / 2, 0]], 0.032, COLORS.blue,
        { emissive: 0x3d7bd9, emissiveIntensity: 0.85, noShadow: true });
      const flow = flowDots([[objX, 3.8, 0], [holeX, 2.6, 0], [screenX, 2.6 - imgSize / 2, 0]], 8, 0xffd94d, 3.6, 0.075);
      sim.extras.flow = flow;
    }
    sim.step = (dt) => {
      sim.time += dt;
      lamp.glowOpacity = 0.62 + 0.1 * Math.sin(sim.time * 5);
      if (sim.extras.flow) sim.extras.flow(sim.time);
    };
    return done(() => isShadow
      ? [['물체 크기', fmt(p.size * 2) + ' m'], ['그림자 크기', fmt(imgSize) + ' m'], ['배율', fmt(imgSize / (p.size * 2), 1) + '배']]
      : [['물체 크기', '2.4 m'], ['상 크기', fmt(imgSize) + ' m'], ['방향', '거꾸로 맺혀요']],
      () => imgSize, () => isShadow ? '빛 원뿔이 스크린에 닿는 크기를 보세요.' : '빛이 구멍에서 교차해 상이 거꾸로 맺혀요.', () => imgSize);
  }
  if (['ohm', 'series', 'parallel', 'power'].includes(labId)) {
    let current, totalR, powerW;
    if (labId === 'ohm') { totalR = p.resist; current = calc.ohm(p.volt, p.resist); powerW = p.volt * current; }
    if (labId === 'series') { totalR = calc.seriesR(p.r1, p.r2); current = calc.ohm(p.volt, totalR); powerW = p.volt * current; }
    if (labId === 'parallel') { totalR = calc.parallelR(p.r1, p.r2); current = calc.ohm(p.volt, totalR); powerW = p.volt * current; }
    if (labId === 'power') { totalR = p.resist; current = calc.ohm(p.volt, p.resist); powerW = calc.power(p.volt, p.resist); }
    const W = 4.3, D = 1.9, wy = 1.45;
    // 실험판
    sim.items.push(dyn('box', [10.6, 0.28, 5.4], COLORS.wood, [0, 0.72, 0]));
    for (const [lx, lz] of [[-4.8, -2.2], [4.8, -2.2], [-4.8, 2.2], [4.8, 2.2]]) {
      sim.items.push(dyn('box', [0.35, 0.7, 0.35], COLORS.dark, [lx, 0.3, lz]));
    }
    const wire = (pts) => tube(pts, 0.045, 0xb87333, { metalness: 0.65, roughness: 0.35, noShadow: true });
    // 바깥 고리 전선
    wire([[-W, wy, -D], [W, wy, -D], [W, wy, D], [-W, wy, D], [-W, wy, -D]]);
    // 건전지 (왼쪽)
    sim.items.push(dyn('box', [0.85, 0.75, 1.5], COLORS.dark, [-W, 1.25, 0]));
    for (const dz of [-0.38, 0.38]) {
      sim.items.push(dyn('cylinder', [0.21, 0.95], dz < 0 ? COLORS.red : COLORS.blue, [-W, 1.75, dz],
        { metalness: 0.3 }));
      sim.items.push(dyn('cylinder', [0.09, 0.16], COLORS.gray, [-W, 2.3, dz], { metalness: 0.8 }));
    }
    // 전구 (오른쪽): 전력에 따라 밝기·글로우
    const bright = Math.min(powerW / 14, 1);
    const bulb = dyn('sphere', [0.55], bright > 0.5 ? 0xffd94d : bright > 0.18 ? 0xe8b93c : 0x9a8f7a,
      [W, 1.95, 0], { emissive: 0xffc93c, emissiveIntensity: 0.25 + bright * 1.9,
        glow: 1.2 + bright * 3.2, glowOpacity: 0.25 + bright * 0.55, noShadow: true });
    sim.items.push(bulb, dyn('cylinder', [0.26, 0.5], COLORS.gray, [W, 1.25, 0], { metalness: 0.7 }));
    // 저항: 원통 + 색띠
    const resistor = (x, z, ohms, color) => {
      const len = 0.9 + Math.min(ohms, 50) / 50 * 0.7;
      sim.items.push(dyn('cylinder', [0.27, len], 0xe3d3ae, [x, wy + 0.12, z], { rotZ: Math.PI / 2 }));
      for (let i = -1; i <= 1; i++) {
        const band = dyn('ring', [0.28], i === 0 ? color : COLORS.dark, [x + i * len / 3.2, wy + 0.12, z],
          { rotY: Math.PI / 2 });
        sim.items.push(band);
      }
      sim.items.push(dyn('box', [0.16, 0.55, 0.16], COLORS.dark, [x, 1.1, z]));
    };
    const flows = [];
    const loopPath = [[-W, wy, -D], [W, wy, -D], [W, wy, D], [-W, wy, D], [-W, wy, -D]];
    if (labId === 'series') {
      resistor(-1.7, -D, p.r1, COLORS.blue);
      resistor(1.7, -D, p.r2, COLORS.green);
      flows.push(flowDots(loopPath, 16, COLORS.yellow, 1.6, 0.1));
    } else if (labId === 'parallel') {
      resistor(0, -D, p.r1, COLORS.blue);
      resistor(0, 0, p.r2, COLORS.green);
      wire([[-W, wy, 0], [W, wy, 0]]);
      const branchA = [[-W, wy, -D], [W, wy, -D], [W, wy, D], [-W, wy, D], [-W, wy, -D]];
      const branchB = [[-W, wy, 0], [W, wy, 0], [W, wy, D], [-W, wy, D], [-W, wy, 0]];
      flows.push(flowDots(branchA, 10, COLORS.yellow, 1.6, 0.1));
      flows.push(flowDots(branchB, 10, 0x9fd0ff, 1.6, 0.1));
      sim.extras.branchSpeeds = [p.volt / p.r1, p.volt / p.r2];
    } else {
      resistor(0, -D, p.resist, COLORS.blue);
      flows.push(flowDots(loopPath, 16, COLORS.yellow, 1.6, 0.1));
    }
    sim.step = (dt) => {
      sim.time += dt;
      if (labId === 'parallel') {
        flows[0](sim.time, Math.max(sim.extras.branchSpeeds[0] * 1.4, 0.15));
        flows[1](sim.time, Math.max(sim.extras.branchSpeeds[1] * 1.4, 0.15));
      } else {
        flows[0](sim.time, Math.max(current * 1.6, 0.12));
      }
      bulb.glowOpacity = (0.25 + bright * 0.55) * (0.92 + 0.08 * Math.sin(sim.time * 7));
    };
    return done(() => {
      const base = [['전체 저항', fmt(totalR, 1) + ' Ω'], ['전류', fmt(current) + ' A'], ['전력', fmt(powerW, 1) + ' W']];
      if (labId === 'series') base.push(['저항1 전압', fmt(current * p.r1, 1) + ' V'], ['저항2 전압', fmt(current * p.r2, 1) + ' V']);
      if (labId === 'parallel') base.push(['저항1 전류', fmt(p.volt / p.r1) + ' A'], ['저항2 전류', fmt(p.volt / p.r2) + ' A']);
      return base;
    }, () => current, () => '노란 점의 빠르기가 전류 크기예요. 전구 밝기도 보세요.', () => current);
  }
  if (labId === 'electromagnet') {
    const core = dyn('cylinder', [0.45, 2.7], COLORS.gray, [0, 3.15, 0], { metalness: 0.75, roughness: 0.3 });
    sim.items = [core, dyn('cylinder', [0.5, 0.22], COLORS.red, [0, 4.55, 0]),
      dyn('box', [3.6, 0.2, 1.6], COLORS.wood, [0, 0.35, 0])];
    // 코일: 감은 수에 따라 촘촘해지는 나선 튜브
    const visualTurns = Math.max(4, Math.min(22, Math.round(p.turns / 9)));
    tube(helixY(0, 3.35, 0, 0.66, 1.9, visualTurns), 0.075, 0xb87333,
      { metalness: 0.7, roughness: 0.3, emissive: 0x5a2d08, emissiveIntensity: 0.35 });
    // 자기장선: 세기와 함께 진해지는 고리들
    const strength = Math.min(p.current * p.turns / 300, 1);
    for (const az of [0, Math.PI / 3, 2 * Math.PI / 3]) {
      for (const [rx, ry] of [[1.15, 1.85], [1.75, 2.35]]) {
        tube(ellipsePts(0, 3.15, 0, rx, ry, az), 0.026, COLORS.blue,
          { opacity: 0.18 + strength * 0.62, emissive: 0x3d7bd9, emissiveIntensity: 0.7, noShadow: true });
      }
    }
    // 건전지와 전선
    sim.items.push(dyn('box', [1.1, 0.8, 0.8], COLORS.dark, [-3.1, 0.85, 0]));
    sim.items.push(dyn('cylinder', [0.2, 0.9], COLORS.red, [-3.35, 1.55, 0]));
    sim.items.push(dyn('cylinder', [0.2, 0.9], COLORS.blue, [-2.85, 1.55, 0]));
    tube([[-3.35, 2.0, 0], [-1.8, 2.6, 0.4], [-0.66, 4.3, 0]], 0.04, COLORS.red, { noShadow: true });
    tube([[-2.85, 2.0, 0], [-1.6, 1.6, -0.4], [-0.66, 2.45, 0]], 0.04, COLORS.blue, { noShadow: true });
    const clips = Math.round(Math.min(p.current * p.turns / 6, 60));
    const clipItems = [];
    for (let i = 0; i < 24; i++) {
      const c = dyn('ring', [0.17], COLORS.dark, [(i % 6 - 2.5) * 0.55, 0.55 + Math.floor(i / 6) * 0.14, (i % 3 - 1) * 0.3],
        { rotX: Math.PI / 2.4, metalness: 0.8, roughness: 0.3 });
      clipItems.push(c); sim.items.push(c);
    }
    sim.step = (dt) => {
      sim.time += dt;
      const lifted = Math.min(Math.round(clips / 2.5), 24);
      clipItems.forEach((c, i) => {
        const targetY = i < lifted ? 1.72 - Math.floor(i / 6) * 0.2 : 0.55 + Math.floor(i / 6) * 0.14;
        c.pos[1] += (targetY - c.pos[1]) * Math.min(dt * 3, 1);
        if (i < lifted) {
          c.pos[0] += ((i % 6 - 2.5) * 0.28 - c.pos[0]) * Math.min(dt * 3, 1);
          c.pos[2] += ((i % 3 - 1) * 0.22 - c.pos[2]) * Math.min(dt * 3, 1);
        }
      });
    };
    return done(() => [
      ['전류 × 감은 수', fmt(p.current * p.turns, 0) + ' A·번'],
      ['들어 올리는 클립', clips + '개 쯤'],
    ], () => clips, () => '파란 자기장선이 진할수록 자석이 세요.', () => clips);
  }
  if (labId === 'magnet' || labId === 'coulomb') {
    const isMag = labId === 'magnet';
    const distM = p.dist / 10;
    const force = isMag ? 900 / (p.dist * p.dist) : Math.abs(calc.coulomb(p.q1, p.q2, p.dist));
    const attract = isMag ? p.pole === 0 : p.q1 * p.q2 < 0;
    const aX = -distM / 2 - 0.8, bX = distM / 2 + 0.8;
    const movers = [];
    if (isMag) {
      // 막대자석 두 개 (N 빨강 / S 파랑 반반)
      const half = (cx, color) => {
        const h = dyn('box', [0.8, 0.62, 0.75], color, [cx, 2.1, 0], { metalness: 0.35, roughness: 0.4 });
        sim.items.push(h); movers.push(h); return h;
      };
      half(aX - 0.4, COLORS.blue); half(aX + 0.4, COLORS.red);
      if (attract) { half(bX - 0.4, COLORS.blue); half(bX + 0.4, COLORS.red); }
      else { half(bX - 0.4, COLORS.red); half(bX + 0.4, COLORS.blue); }
      for (const sx of [aX, bX]) sim.items.push(dyn('box', [0.18, 1.75, 0.5], COLORS.dark, [sx, 1.05, 0]));
      // 자기장선
      const gapL = aX + 0.8, gapR = bX - 0.8;
      for (const z of [-0.55, 0, 0.55]) {
        for (const h of [1.1, 1.9]) {
          if (attract) {
            tube(bez([gapL, 2.1, z], [gapL + 0.4, 2.1 + h, z], [gapR - 0.4, 2.1 + h, z], [gapR, 2.1, z]),
              0.028, COLORS.blue, { opacity: 0.75, emissive: 0x3d7bd9, emissiveIntensity: 0.6, noShadow: true });
            tube(bez([gapL, 2.1, z], [gapL + 0.4, 2.1 - h, z], [gapR - 0.4, 2.1 - h, z], [gapR, 2.1, z]),
              0.028, COLORS.blue, { opacity: 0.75, emissive: 0x3d7bd9, emissiveIntensity: 0.6, noShadow: true });
          } else {
            tube(bez([gapL, 2.1, z], [gapL + 0.9, 2.1 + h * 0.8, z], [gapL + 1.5, 2.1 + h * 1.25, z], [gapL + 2.6, 2.1 + h * 1.35, z]),
              0.028, COLORS.blue, { opacity: 0.75, emissive: 0x3d7bd9, emissiveIntensity: 0.6, noShadow: true });
            tube(bez([gapR, 2.1, z], [gapR - 0.9, 2.1 + h * 0.8, z], [gapR - 1.5, 2.1 + h * 1.25, z], [gapR - 2.6, 2.1 + h * 1.35, z]),
              0.028, COLORS.blue, { opacity: 0.75, emissive: 0x3d7bd9, emissiveIntensity: 0.6, noShadow: true });
          }
        }
      }
      // 나침반 바늘
      const needle = dyn('cone', [0.13, 0.85], COLORS.red, [0, 3.9, 0], { rotZ: attract ? -Math.PI / 2 : Math.PI / 2 });
      sim.items.push(needle, dyn('cylinder', [0.42, 0.1], COLORS.white, [0, 3.82, 0]));
    } else {
      const mkCharge = (x, q) => {
        const col = q >= 0 ? COLORS.red : COLORS.blue;
        const ball = dyn('sphere', [0.52], col, [x, 2.1, 0],
          { emissive: col, emissiveIntensity: 0.45, glow: 1.7, glowOpacity: 0.4, noShadow: true });
        sim.items.push(ball); movers.push(ball);
        // + / − 표시
        const bar1 = dyn('box', [0.55, 0.13, 0.06], COLORS.white, [x, 2.1, 0.52], { noShadow: true });
        sim.items.push(bar1); movers.push(bar1);
        if (q >= 0) {
          const bar2 = dyn('box', [0.13, 0.55, 0.06], COLORS.white, [x, 2.1, 0.52], { noShadow: true });
          sim.items.push(bar2); movers.push(bar2);
        }
        sim.items.push(dyn('box', [0.16, 1.55, 0.4], COLORS.dark, [x, 0.95, 0]));
      };
      mkCharge(aX, p.q1); mkCharge(bX, p.q2);
      for (const z of [-0.7, 0, 0.7]) {
        for (const h of [1.0, 1.8]) {
          if (attract) {
            tube(bez([aX + 0.5, 2.1, z * 0.4], [aX + 1.2, 2.1 + h, z], [bX - 1.2, 2.1 + h, z], [bX - 0.5, 2.1, z * 0.4]),
              0.026, COLORS.yellow, { opacity: 0.8, emissive: 0xe8b93c, emissiveIntensity: 0.6, noShadow: true });
            tube(bez([aX + 0.5, 2.1, z * 0.4], [aX + 1.2, 2.1 - h, z], [bX - 1.2, 2.1 - h, z], [bX - 0.5, 2.1, z * 0.4]),
              0.026, COLORS.yellow, { opacity: 0.8, emissive: 0xe8b93c, emissiveIntensity: 0.6, noShadow: true });
          } else {
            tube(bez([aX + 0.5, 2.1, z * 0.4], [aX + 1.4, 2.1 + h * 0.9, z], [aX + 2.0, 2.1 + h * 1.3, z], [aX + 3.0, 2.1 + h * 1.4, z]),
              0.026, COLORS.yellow, { opacity: 0.8, emissive: 0xe8b93c, emissiveIntensity: 0.6, noShadow: true });
            tube(bez([bX - 0.5, 2.1, z * 0.4], [bX - 1.4, 2.1 + h * 0.9, z], [bX - 2.0, 2.1 + h * 1.3, z], [bX - 3.0, 2.1 + h * 1.4, z]),
              0.026, COLORS.yellow, { opacity: 0.8, emissive: 0xe8b93c, emissiveIntensity: 0.6, noShadow: true });
          }
        }
      }
    }
    const baseX = movers.map(m => m.pos[0]);
    sim.step = (dt) => {
      sim.time += dt;
      const wob = Math.sin(sim.time * 2.2) * 0.07 * Math.min(force, 3);
      movers.forEach((m, i) => {
        const side = baseX[i] < 0 ? 1 : -1;
        m.pos[0] = baseX[i] + side * (attract ? wob : -wob);
      });
    };
    return done(() => [
      ['힘의 크기', isMag ? fmt(force) + ' (상대값)' : fmt(force) + ' N'],
      ['방향', attract ? '서로 당겨요' : '서로 밀어요'],
    ], () => force, () => isMag ? '파란 자기장선이 극 사이를 이어요.' : '노란 전기력선이 전하 사이를 이어요.', () => force);
  }
  if (labId === 'generator') {
    const cy = 2.3;
    // 자석 극과 자기장선
    sim.items.push(dyn('box', [0.75, 2.9, 1.5], COLORS.red, [-2.75, cy, 0], { metalness: 0.35 }));
    sim.items.push(dyn('box', [0.75, 2.9, 1.5], COLORS.blue, [2.75, cy, 0], { metalness: 0.35 }));
    for (const fy of [-1.0, -0.5, 0, 0.5, 1.0]) {
      tube([[-2.35, cy + fy, 0], [2.35, cy + fy, 0]], 0.024, COLORS.blue,
        { opacity: 0.55, emissive: 0x3d7bd9, emissiveIntensity: 0.6, noShadow: true });
      const ah = dyn('cone', [0.11, 0.34], COLORS.blue, [0.9, cy + fy, 0], { rotZ: -Math.PI / 2, noShadow: true });
      sim.items.push(ah);
    }
    // 회전 코일 틀 (감은 수만큼 겹쳐 표시)
    const frames = [];
    const frameCount = Math.max(2, Math.min(6, Math.round(p.turns / 70)));
    for (let i = 0; i < frameCount; i++) {
      const fr = tube([[0, cy, 0], [1, cy, 0]], 0.05, 0xb87333,
        { dynamicPoints: true, metalness: 0.7, roughness: 0.3, emissive: 0x5a2d08, emissiveIntensity: 0.4 });
      fr.zOff = (i - (frameCount - 1) / 2) * 0.14;
      frames.push(fr);
    }
    const axle = dyn('cylinder', [0.11, 3.4], COLORS.gray, [0, cy, 0], { rotX: Math.PI / 2, metalness: 0.8 });
    const crankArm = dyn('box', [0.14, 1.15, 0.14], COLORS.dark, [0, cy, 1.85]);
    const crankGrip = dyn('cylinder', [0.13, 0.65], COLORS.wood, [0, cy, 2.15], { rotX: Math.PI / 2 });
    sim.items.push(axle, crankArm, crankGrip,
      dyn('box', [0.3, cy - 0.4, 0.4], COLORS.dark, [0, (cy - 0.4) / 2 + 0.2, -1.5]),
      dyn('box', [7.6, 0.2, 3.4], COLORS.wood, [0, 0.32, 0]));
    // 전구와 전선
    const bulb = dyn('sphere', [0.42], 0xffd94d, [4.3, 3.6, 0],
      { emissive: 0xffc93c, emissiveIntensity: 0.6, glow: 2.2, glowOpacity: 0.5, noShadow: true });
    sim.items.push(bulb, dyn('cylinder', [0.2, 0.4], COLORS.gray, [4.3, 3.05, 0], { metalness: 0.7 }),
      dyn('box', [0.18, 2.6, 0.18], COLORS.dark, [4.3, 1.7, 0]));
    tube([[0.4, cy - 1.2, 0.8], [2.6, 0.8, 0.9], [4.3, 2.85, 0.2]], 0.04, COLORS.red, { noShadow: true });
    tube([[-0.4, cy - 1.2, 0.8], [1.8, 0.7, 1.2], [4.05, 2.85, -0.2]], 0.04, COLORS.blue, { noShadow: true });
    const emfMax = p.turns * p.speed * 0.02;
    let emf = 0, ang = 0;
    sim.step = (dt) => {
      sim.time += dt;
      ang += p.speed * 2.4 * dt;
      emf = emfMax * Math.sin(ang);
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const vx = -Math.sin(ang), vy = Math.cos(ang);
      for (const fr of frames) {
        const c = [[1.15, 0.9], [1.15, -0.9], [-1.15, -0.9], [-1.15, 0.9], [1.15, 0.9]]
          .map(([a, b]) => [ux * a + vx * b, cy + uy * a + vy * b, fr.zOff]);
        fr.points = c;
      }
      crankArm.pos = [Math.cos(ang) * 0.55, cy + Math.sin(ang) * 0.55, 1.85];
      crankArm.rotZ = ang - Math.PI / 2;
      crankGrip.pos = [Math.cos(ang) * 1.1, cy + Math.sin(ang) * 1.1, 2.15];
      const glowK = Math.min(Math.abs(emf) / Math.max(emfMax, 0.01), 1);
      bulb.emissiveIntensity = 0.2 + glowK * 2.0;
      bulb.glow = 1.2 + glowK * 2.6;
      bulb.glowOpacity = 0.2 + glowK * 0.55;
    };
    return done(() => [
      ['지금 전압', fmt(emf, 1) + ' V'], ['최대 전압', fmt(emfMax, 1) + ' V'],
    ], () => emf, () => '손잡이를 돌리듯 코일이 자석 사이에서 돌아요.', () => emfMax);
  }
  if (labId === 'motor') {
    const cy = 2.3;
    const stator = dyn('ring', [2.05], COLORS.gray, [0, cy, -0.35], { metalness: 0.6, roughness: 0.35 });
    sim.items.push(stator,
      dyn('box', [0.7, 2.2, 0.9], COLORS.red, [-1.85, cy, 0], { metalness: 0.35 }),
      dyn('box', [0.7, 2.2, 0.9], COLORS.blue, [1.85, cy, 0], { metalness: 0.35 }),
      dyn('box', [6.4, 0.2, 3.2], COLORS.wood, [0, 0.32, 0]),
      dyn('box', [0.3, 1.9, 0.4], COLORS.dark, [0, 1.25, -0.9]));
    for (const fy of [-0.75, 0, 0.75]) {
      tube([[-1.45, cy + fy, -0.2], [1.45, cy + fy, -0.2]], 0.024, COLORS.blue,
        { opacity: 0.5, emissive: 0x3d7bd9, emissiveIntensity: 0.6, noShadow: true });
    }
    const frames = [];
    for (let i = 0; i < 3; i++) {
      const fr = tube([[0, cy, 0], [1, cy, 0]], 0.055, 0xb87333,
        { dynamicPoints: true, metalness: 0.7, roughness: 0.3, emissive: 0x5a2d08, emissiveIntensity: 0.4 });
      fr.zOff = (i - 1) * 0.16;
      frames.push(fr);
    }
    const axle = dyn('cylinder', [0.11, 3.2], COLORS.gray, [0, cy, 0.3], { rotX: Math.PI / 2, metalness: 0.8 });
    sim.items.push(axle, dyn('cylinder', [0.3, 0.5], COLORS.yellow, [0, cy, -0.75], { rotX: Math.PI / 2, metalness: 0.6 }));
    // 선풍기 날개
    const blades = [];
    for (let i = 0; i < 3; i++) {
      const bl = dyn('box', [0.62, 1.5, 0.08], COLORS.blue, [0, cy, 1.55], { opacity: 0.88 });
      blades.push(bl); sim.items.push(bl);
    }
    sim.items.push(dyn('sphere', [0.3], COLORS.dark, [0, cy, 1.6]));
    // 건전지와 전선
    sim.items.push(dyn('box', [1.1, 0.8, 0.8], COLORS.dark, [-3.6, 0.85, 0.8]));
    sim.items.push(dyn('cylinder', [0.2, 0.9], COLORS.red, [-3.85, 1.55, 0.8]));
    sim.items.push(dyn('cylinder', [0.2, 0.9], COLORS.blue, [-3.35, 1.55, 0.8]));
    tube([[-3.85, 2.0, 0.8], [-2.2, 1.4, 0.4], [-0.35, cy - 0.5, -0.7]], 0.04, COLORS.red, { noShadow: true });
    tube([[-3.35, 2.0, 0.8], [-1.8, 1.1, 0.9], [0.35, cy - 0.5, -0.7]], 0.04, COLORS.blue, { noShadow: true });
    const rpm = p.current * p.magnet * 900;
    let ang = 0;
    sim.step = (dt) => {
      sim.time += dt;
      ang += rpm / 60 * 2 * Math.PI * dt * 0.1;
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const vx = -Math.sin(ang), vy = Math.cos(ang);
      for (const fr of frames) {
        fr.points = [[1.05, 0.8], [1.05, -0.8], [-1.05, -0.8], [-1.05, 0.8], [1.05, 0.8]]
          .map(([a, b]) => [ux * a + vx * b, cy + uy * a + vy * b, fr.zOff]);
      }
      blades.forEach((bl, i) => {
        const a = ang + i * Math.PI * 2 / 3;
        bl.pos = [Math.cos(a) * 0.85, cy + Math.sin(a) * 0.85, 1.55];
        bl.rotZ = a - Math.PI / 2;
        bl.rotY = 0.5;
      });
    };
    return done(() => [
      ['회전 속도', fmt(rpm, 0) + ' rpm'],
      ['돌리는 힘 (상대값)', fmt(p.current * p.magnet) + ''],
    ], () => rpm, () => '코일이 돌며 선풍기 날개까지 돌려요.', () => rpm);
  }
  if (labId === 'heating' || labId === 'phase') {
    // 버너와 불꽃
    sim.items.push(dyn('cylinder', [1.7, 0.35], COLORS.dark, [0, 0.35, 0]),
      dyn('box', [3.8, 0.18, 2.6], COLORS.wood, [0, 0.12, 0]));
    const flames = [];
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      const fl = dyn('cone', [0.24, 0.85], i % 2 ? 0xe8863c : 0x3d7bd9,
        [Math.cos(a) * 0.85, 0.85, Math.sin(a) * 0.85],
        { opacity: 0.85, emissive: i % 2 ? 0xe8863c : 0x3d7bd9, emissiveIntensity: 1.1, noShadow: true });
      flames.push(fl); sim.items.push(fl);
    }
    // 유리 냄비와 물
    const pot = dyn('cylinder', [1.55, 1.9], 0xbfd4de, [0, 1.95, 0], { opacity: 0.28, roughness: 0.1 });
    const water = dyn('cylinder', [1.4, 1.35], COLORS.water, [0, 1.7, 0], { opacity: 0.55, roughness: 0.15 });
    const thermoTube = dyn('cylinder', [0.11, 3.1], 0xd7dde3, [2.7, 2.1, 0], { opacity: 0.5, roughness: 0.1 });
    const thermo = dyn('cylinder', [0.07, 0.6], COLORS.red, [2.7, 0.9, 0],
      { emissive: 0xd94f3d, emissiveIntensity: 0.5, noShadow: true });
    sim.items.push(pot, water, thermoTube, thermo,
      dyn('sphere', [0.2], COLORS.red, [2.7, 0.62, 0], { emissive: 0xd94f3d, emissiveIntensity: 0.5 }));
    // 거품과 김
    const bubbles = [], steams = [];
    for (let i = 0; i < 20; i++) {
      const b = dyn('sphere', [0.06 + (i % 4) * 0.025], 0xeaf6ff,
        [(Math.sin(i * 37.3) * 0.95), 1.15 + (i % 7) * 0.16, Math.cos(i * 23.7) * 0.95],
        { opacity: 0.75, noShadow: true });
      b.seed = i * 0.37; bubbles.push(b); sim.items.push(b);
    }
    for (let i = 0; i < 10; i++) {
      const st = dyn('sphere', [0.24], 0xffffff, [Math.sin(i * 51.7) * 0.8, 3.1 + (i % 5) * 0.35, Math.cos(i * 31.3) * 0.8],
        { opacity: 0, noShadow: true });
      st.seed = i * 0.61; steams.push(st); sim.items.push(st);
    }
    const animateHeat = (tempNow, powerNow) => {
      const heatK = powerNow / 2000;
      flames.forEach((fl, i) => {
        const flick = 0.75 + 0.35 * Math.sin(sim.time * 11 + i * 1.7);
        fl.scaleY = (0.45 + heatK * 1.15) * flick;
        fl.pos[1] = 0.55 + 0.42 * fl.scaleY;
      });
      const boilK = Math.max(0, Math.min((tempNow - 55) / 45, 1));
      bubbles.forEach((b) => {
        const rise = (sim.time * (0.25 + boilK * 1.1) + b.seed) % 1.25;
        b.pos[1] = 1.1 + rise;
        b.opacity = 0.15 + boilK * 0.65;
        const sc = 0.6 + boilK * 0.9;
        b.scale = sc;
      });
      steams.forEach((st) => {
        const rise = (sim.time * 0.45 + st.seed) % 1.9;
        st.pos[1] = 3.0 + rise;
        st.pos[0] += Math.sin(sim.time * 1.6 + st.seed * 9) * 0.0016;
        st.opacity = boilK * 0.4 * (1 - rise / 1.9);
        st.scale = 0.8 + rise * 0.8;
      });
      const colH = 0.35 + Math.max(tempNow, 0) / 100 * 2.7;
      thermo.size[1] = colH;
      thermo.pos[1] = 0.62 + colH / 2;
    };
    let temp, state = '';
    if (labId === 'heating') {
      temp = 20;
      const boilTime = calc.heatTime(p.mass, p.power);
      sim.step = (dt) => {
        sim.time += dt;
        temp = Math.min(100, 20 + 80 * sim.time / boilTime);
        animateHeat(temp, p.power);
      };
      return done(() => [
        ['물 온도', fmt(temp ?? 20, 0) + ' ℃'], ['끓는 데 걸리는 시간', fmt(boilTime, 0) + ' 초'],
        ['필요한 열량', fmt(p.mass * 4200 * 80 / 1000, 0) + ' kJ'],
      ], () => temp ?? 20, () => '거품과 김이 늘어나는 것을 보세요. (빠르게 보여줘요)', () => boilTime);
    }
    const m = p.mass, P = p.power;
    const tWarmIce = m * 2100 * 10 / P, tMelt = m * 334000 / P, tWarmWater = m * 4200 * 100 / P;
    const total = tWarmIce + tMelt + tWarmWater;
    temp = -10;
    const ice = dyn('box', [1.05, 1.05, 1.05], 0xeaf6ff, [0, 1.85, 0],
      { opacity: 0.92, roughness: 0.25, emissive: 0x9fd0ff, emissiveIntensity: 0.18 });
    ice.rotY = 0.5;
    sim.items.push(ice);
    sim.step = (dt) => {
      sim.time += dt;
      const t = (sim.time * 14) % (total * 1.15);
      if (t < tWarmIce) { temp = -10 + 10 * t / tWarmIce; state = '얼음이 데워져요'; }
      else if (t < tWarmIce + tMelt) { temp = 0; state = '녹는 중 (온도 일정)'; }
      else if (t < total) { temp = 100 * (t - tWarmIce - tMelt) / tWarmWater; state = '물이 데워져요'; }
      else { temp = 100; state = '끓는 중 (온도 일정)'; }
      const meltFrac = Math.min(Math.max((t - tWarmIce) / tMelt, 0), 1);
      const is = Math.max(1.05 - meltFrac * 0.95, 0.08);
      ice.size = [is, is, is];
      ice.pos[1] = 1.35 + is / 2;
      ice.rotY = 0.5 + sim.time * 0.15;
      animateHeat(Math.max(temp, 0), P);
    };
    return done(() => [
      ['온도', fmt(temp ?? -10, 0) + ' ℃'], ['상태', state || '얼음'],
      ['녹는 데 걸리는 시간', fmt(tMelt, 0) + ' 초'],
    ], () => temp ?? -10, () => '얼음이 녹는 동안 온도계가 멈춰 있는지 보세요.', () => tMelt);
  }
  if (labId === 'expansion') {
    const barColor = [COLORS.gray, 0xb87333, 0xc0c6cc, COLORS.water][p.material];
    const bar = dyn('box', [6, 0.5, 0.6], barColor, [0, 2.15, 0], { metalness: 0.55, roughness: 0.35 });
    const ghost = dyn('box', [6, 0.56, 0.66], COLORS.dark, [0, 2.15, 0], { opacity: 0.14, noShadow: true });
    const fixed = dyn('box', [0.45, 1.9, 1.0], COLORS.dark, [-3.25, 2.0, 0]);
    const pointer = dyn('cone', [0.2, 0.65], COLORS.red, [3, 1.35, 0], { rotZ: Math.PI });
    sim.items = [ghost, bar, fixed, pointer, dyn('box', [8.6, 0.18, 2.0], COLORS.wood, [0, 0.75, 0])];
    for (const sx of [-1.8, 1.8]) sim.items.push(dyn('box', [0.25, 1.05, 0.7], COLORS.dark, [sx, 1.35, 0]));
    // 자 눈금
    for (let i = 0; i <= 12; i++) {
      sim.items.push(dyn('box', [0.05, i % 3 === 0 ? 0.42 : 0.24, 0.05], COLORS.dark, [-3 + i * 0.55, 1.05, 0.72]));
    }
    // 입자 모형: 뜨거워지면 간격이 벌어짐
    const atoms = [];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 13; i++) {
      const at = dyn('sphere', [0.13], r ? COLORS.yellow : COLORS.red, [-2.7 + i * 0.45, 3.15 + r * 0.42, 0],
        { emissive: r ? 0xe8b93c : 0xd94f3d, emissiveIntensity: 0.35, noShadow: true });
      atoms.push({ at, i, r }); sim.items.push(at);
    }
    const flames = [];
    for (let i = 0; i < 6; i++) {
      const fl = dyn('cone', [0.22, 0.8], i % 2 ? 0xe8863c : 0x3d7bd9, [-2.4 + i * 0.95, 1.35, 0],
        { opacity: 0.85, emissive: i % 2 ? 0xe8863c : 0x3d7bd9, emissiveIntensity: 1.1, noShadow: true });
      flames.push(fl); sim.items.push(fl);
    }
    const dL = calc.expansion(ALPHA[p.material], p.length, p.dt);
    sim.step = (dt) => {
      sim.time += dt;
      const frac = Math.min(sim.time / 2.5, 1);
      const grow = dL * 0.014 * frac;
      bar.size[0] = 6 + grow;
      bar.pos[0] = -3 + bar.size[0] / 2;
      pointer.pos[0] = -3 + bar.size[0];
      const spacing = 0.45 * (1 + frac * Math.min(dL / 60, 0.55));
      for (const { at, i, r } of atoms) {
        const jiggle = Math.sin(sim.time * 14 + i * 2.1 + r * 3) * 0.02 * (0.4 + frac * (p.dt / 100));
        at.pos[0] = -2.7 + i * spacing + jiggle;
        at.pos[1] = 3.15 + r * 0.42 * (1 + frac * 0.25) + Math.cos(sim.time * 12 + i) * 0.015 * frac;
      }
      flames.forEach((fl, i) => {
        fl.scaleY = (0.5 + p.dt / 200) * (0.8 + 0.3 * Math.sin(sim.time * 11 + i * 1.9));
      });
    };
    return done(() => [
      ['늘어난 길이', fmt(dL, 1) + ' mm'],
      ['재료', ['철', '구리', '알루미늄', '유리'][p.material]],
    ], () => dL * Math.min(sim.time / 2.5, 1), () => '위쪽 입자 간격이 벌어지는 것을 보세요. (크게 보여줘요)', () => dL);
  }
  if (labId === 'conduction') {
    const segs = [];
    for (let i = 0; i < 11; i++) {
      const s = dyn('box', [0.72, 0.72, 0.72], COLORS.blue, [-3.6 + i * 0.74, 2.1, 0],
        { metalness: 0.45, roughness: 0.4 });
      segs.push(s); sim.items.push(s);
    }
    for (const sx of [-2.6, 2.6]) sim.items.push(dyn('box', [0.24, 1.6, 0.6], COLORS.dark, [sx, 1.15, 0]));
    sim.items.push(dyn('box', [9.4, 0.18, 2.0], COLORS.wood, [0, 0.32, 0]));
    const flames = [];
    for (let i = 0; i < 4; i++) {
      const fl = dyn('cone', [0.26, 1.0], i % 2 ? 0xe8863c : COLORS.red, [-4.55, 1.9 + (i - 1.5) * 0.3, (i % 2 - 0.5) * 0.6],
        { rotZ: -Math.PI / 2.4, opacity: 0.88, emissive: i % 2 ? 0xe8863c : 0xd94f3d, emissiveIntensity: 1.15, noShadow: true });
      flames.push(fl); sim.items.push(fl);
    }
    // 오른쪽 끝 촛농 방울: 열이 닿으면 녹아 떨어짐
    const wax = dyn('sphere', [0.24], COLORS.yellow, [3.85, 1.55, 0], { emissive: 0xe8b93c, emissiveIntensity: 0.25 });
    sim.items.push(wax, dyn('cylinder', [0.05, 0.5], COLORS.dark, [3.85, 1.9, 0]));
    const k = CONDUCT_K[p.material];
    const rate = k * 0.01 * 80 / (p.thick / 100);
    const mix = (c1, c2, f) => {
      const a = [(c1 >> 16) & 255, (c1 >> 8) & 255, c1 & 255];
      const b = [(c2 >> 16) & 255, (c2 >> 8) & 255, c2 & 255];
      const m = a.map((v, i) => Math.round(v + (b[i] - v) * f));
      return (m[0] << 16) | (m[1] << 8) | m[2];
    };
    sim.step = (dt) => {
      sim.time += dt;
      const speed = 0.22 + Math.log10(k + 1) * 1.15;
      const reach = Math.min(sim.time * speed * (5 / p.thick), 12);
      segs.forEach((s, i) => {
        const heat = Math.max(0, Math.min(reach - i, 1)) * (1 - i / 16);
        s.color = heat < 0.5 ? mix(0x3d7bd9, 0xe8b93c, heat * 2) : mix(0xe8b93c, 0xd94f3d, (heat - 0.5) * 2);
        s.emissive = s.color;
        s.emissiveIntensity = heat * 0.55;
        s.pos[1] = 2.1 + Math.sin(sim.time * (6 + heat * 16) + i * 2.4) * 0.012 * (0.3 + heat);
      });
      flames.forEach((fl, i) => { fl.scaleY = 0.85 + 0.3 * Math.sin(sim.time * 12 + i * 2.2); });
      const melt = Math.max(0, Math.min((reach - 10.2) / 1.8, 1));
      wax.pos[1] = 1.55 - melt * 1.05;
      wax.scale = 1 - melt * 0.35;
    };
    return done(() => [
      ['열전도율', k + ' W/(m·℃)'],
      ['열 전달 빠르기', fmt(rate, 1) + ' W'],
      ['재료', ['구리', '철', '유리', '나무', '스티로폼'][p.material]],
    ], () => rate, () => '빨갛게 달아오르는 부분이 오른쪽으로 퍼져요.', () => rate);
  }
  if (labId === 'boyle') {
    const chamberH = p.volume / 10 * 3.2;
    const pressure = calc.boyle(p.volume);
    // 유리 실린더와 피스톤·추
    sim.items.push(dyn('cylinder', [1.55, 3.9], 0xbfd4de, [0, 2.35, 0], { opacity: 0.2, roughness: 0.1 }));
    sim.items.push(dyn('cylinder', [1.7, 0.3], COLORS.dark, [0, 0.42, 0], { metalness: 0.6 }));
    const piston = dyn('cylinder', [1.42, 0.38], COLORS.gray, [0, 0.75 + chamberH, 0], { metalness: 0.75, roughness: 0.3 });
    sim.items.push(piston, dyn('cylinder', [0.16, 1.5], COLORS.gray, [0, 1.5 + chamberH, 0], { metalness: 0.8 }));
    const weightCount = Math.max(1, Math.round(pressure * 2));
    for (let i = 0; i < weightCount; i++) {
      sim.items.push(dyn('cylinder', [0.72 - i * 0.05, 0.3], COLORS.dark, [0, 2.05 + chamberH + i * 0.32, 0],
        { metalness: 0.6, roughness: 0.4 }));
    }
    // 압력계
    sim.items.push(dyn('cylinder', [0.78, 0.18], COLORS.white, [3.3, 2.6, 0], { rotX: Math.PI / 2 }));
    const gaugeRim = dyn('ring', [0.78], COLORS.dark, [3.3, 2.6, 0.1]);
    const needle = dyn('box', [0.09, 0.68, 0.05], COLORS.red, [3.3, 2.85, 0.14], { noShadow: true });
    sim.items.push(gaugeRim, needle, dyn('box', [0.2, 1.9, 0.2], COLORS.dark, [3.3, 1.35, 0]));
    tube([[1.4, 0.8, 0.5], [2.5, 0.9, 0.5], [3.2, 1.9, 0.2]], 0.045, COLORS.dark, { noShadow: true });
    const particles = [];
    const speedK = Math.sqrt(pressure);
    for (let i = 0; i < 40; i++) {
      const pt = dyn('sphere', [0.095], i % 3 ? COLORS.red : COLORS.yellow,
        [(Math.sin(i * 41.3) * 1.05), 0.95 + ((i * 0.37) % 1) * Math.max(chamberH - 0.35, 0.25), Math.cos(i * 29.7) * 1.05],
        { emissive: i % 3 ? 0xd94f3d : 0xe8b93c, emissiveIntensity: 0.45, noShadow: true });
      const a = i * 2.39996;
      pt.vel = [Math.cos(a) * 1.7 * speedK, Math.sin(i * 1.71) * 1.5 * speedK, Math.sin(a) * 1.7 * speedK];
      particles.push(pt); sim.items.push(pt);
    }
    sim.step = (dt) => {
      sim.time += dt;
      const top = 0.6 + chamberH;
      for (const pt of particles) {
        for (let a = 0; a < 3; a++) pt.pos[a] += pt.vel[a] * dt;
        const rr = Math.hypot(pt.pos[0], pt.pos[2]);
        if (rr > 1.28) {
          const nx = pt.pos[0] / rr, nz = pt.pos[2] / rr;
          const dot = pt.vel[0] * nx + pt.vel[2] * nz;
          pt.vel[0] -= 2 * dot * nx; pt.vel[2] -= 2 * dot * nz;
          pt.pos[0] = nx * 1.28; pt.pos[2] = nz * 1.28;
        }
        if (pt.pos[1] > top) { pt.pos[1] = top; pt.vel[1] = -Math.abs(pt.vel[1]); }
        if (pt.pos[1] < 0.8) { pt.pos[1] = 0.8; pt.vel[1] = Math.abs(pt.vel[1]); }
      }
      const na = -2.1 + Math.min(pressure, 5) / 5 * 4.2;
      needle.pos = [3.3 + Math.sin(na) * 0.3, 2.6 + Math.cos(na) * 0.3, 0.14];
      needle.rotZ = -na;
    };
    return done(() => [
      ['부피', fmt(p.volume, 1) + ' L'], ['압력', fmt(pressure) + ' 기압'],
      ['압력 × 부피', fmt(pressure * p.volume, 1) + ' (일정)'],
    ], () => pressure, () => '부피를 줄이면 입자가 벽에 더 자주 부딪혀요.', () => pressure);
  }
  if (labId === 'waterpressure') {
    const pressure = calc.waterPressure(p.depth);
    sim.items.push(dyn('box', [5.2, 4.8, 3.4], 0xbfd4de, [0, 2.5, 0], { opacity: 0.16, roughness: 0.1 }));
    sim.items.push(dyn('box', [4.9, 4.45, 3.1], COLORS.water, [0, 2.38, 0], { opacity: 0.38, roughness: 0.15 }));
    // 깊이 눈금
    for (let i = 0; i <= 5; i++) {
      sim.items.push(dyn('box', [i % 5 === 0 ? 0.7 : 0.45, 0.06, 0.06], COLORS.white, [-2.75, 4.55 - i * 0.78, 1.2]));
    }
    // 잠수부
    const diverParts = person(0, 3.4, 0xe8863c);
    const tank = dyn('cylinder', [0.2, 0.85], COLORS.gray, [0, 4.05, -0.38], { metalness: 0.7 });
    const mask = dyn('box', [0.42, 0.2, 0.16], COLORS.blue, [0, 4.62, 0.24], { opacity: 0.85 });
    sim.items.push(tank, mask);
    const diverBaseY = diverParts.map(part => part.pos[1]);
    // 압력 화살표: 깊을수록 길고 굵게, 모든 방향에서
    const arrows = [];
    const arrowDefs = [
      { dx: -1.5, dy: 0.55, rotZ: -Math.PI / 2 }, { dx: 1.5, dy: 0.55, rotZ: Math.PI / 2 },
      { dx: 0, dy: 1.75, rotZ: Math.PI }, { dx: 0, dy: -0.75, rotZ: 0 },
      { dx: -1.25, dy: 1.45, rotZ: -Math.PI / 4 }, { dx: 1.25, dy: 1.45, rotZ: Math.PI / 4 },
    ];
    for (const def of arrowDefs) {
      const ar = dyn('cone', [0.17 + Math.min(pressure, 5) * 0.035, 0.55 + Math.min(pressure, 5) * 0.22],
        COLORS.red, [def.dx, 3.4 + def.dy, 0.9],
        { rotZ: def.rotZ, emissive: 0xd94f3d, emissiveIntensity: 0.55, noShadow: true });
      ar.def = def; arrows.push(ar); sim.items.push(ar);
    }
    const bubbles = [];
    for (let i = 0; i < 14; i++) {
      const b = dyn('sphere', [0.05 + (i % 3) * 0.03], 0xeaf6ff,
        [Math.sin(i * 43.1) * 1.9, 0.8 + (i % 6) * 0.6, Math.cos(i * 27.9) * 1.1],
        { opacity: 0.7, noShadow: true });
      b.seed = i * 0.43; bubbles.push(b); sim.items.push(b);
    }
    // 압력계
    sim.items.push(dyn('cylinder', [0.72, 0.18], COLORS.white, [3.7, 3.4, 0], { rotX: Math.PI / 2 }));
    const needle = dyn('box', [0.09, 0.62, 0.05], COLORS.red, [3.7, 3.65, 0.14], { noShadow: true });
    sim.items.push(dyn('ring', [0.72], COLORS.dark, [3.7, 3.4, 0.1]), needle,
      dyn('box', [0.2, 2.7, 0.2], COLORS.dark, [3.7, 1.75, 0]));
    let diverY = 3.4;
    sim.step = (dt) => {
      sim.time += dt;
      const targetY = 3.4 - (p.depth / 50) * 2.55;
      diverY += (targetY - diverY) * Math.min(dt * 2, 1);
      const dy = diverY - 3.4 + Math.sin(sim.time * 1.8) * 0.05;
      diverParts.forEach((part, i) => { part.pos[1] = diverBaseY[i] + dy; });
      tank.pos[1] = 4.05 + dy; mask.pos[1] = 4.62 + dy;
      for (const ar of arrows) {
        const pulse = 1 + Math.sin(sim.time * 3.2) * 0.08 * Math.min(pressure + 0.4, 2);
        ar.pos[0] = ar.def.dx * pulse;
        ar.pos[1] = diverY + ar.def.dy * pulse;
      }
      bubbles.forEach((b) => {
        const rise = (sim.time * 0.55 + b.seed) % 3.9;
        b.pos[1] = 0.7 + rise;
        b.opacity = 0.7 * (1 - rise / 4.2);
      });
      const na = -2.1 + Math.min(pressure, 5) / 5 * 4.2;
      needle.pos = [3.7 + Math.sin(na) * 0.27, 3.4 + Math.cos(na) * 0.27, 0.14];
      needle.rotZ = -na;
    };
    return done(() => [
      ['깊이', p.depth + ' m'],
      ['물의 압력', fmt(pressure) + ' 기압'],
      ['대기압까지 합치면', fmt(pressure + 1) + ' 기압'],
    ], () => pressure, () => '빨간 화살표가 모든 방향에서 누르는 압력이에요.', () => pressure);
  }

  throw new Error('unknown lab: ' + labId);
}
