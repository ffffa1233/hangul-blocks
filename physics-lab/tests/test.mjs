// 물리 실험실 테스트: node tests/test.mjs
// cannon-es는 CDN에서 받아와 앱과 같은 시뮬레이션 코드(labs.js)를 검증한다.
import { LABS, CATEGORIES, theory, calc, labById, defaultParams, createSimulation } from '../labs.js';

let passed = 0, failed = 0;
function check(name, cond, extra = '') {
  if (cond) { passed++; }
  else { failed++; console.log('FAIL:', name, extra); }
}
function near(name, actual, expected, tol) {
  check(name, actual !== null && actual !== undefined && Math.abs(actual - expected) <= tol,
    `actual=${actual} expected=${expected} tol=${tol}`);
}

// ── 목록/데이터 검증 ──
check('실습 50개', LABS.length === 50, String(LABS.length));
check('번호 1~50 중복 없음', new Set(LABS.map(l => l.no)).size === 50 &&
  Math.min(...LABS.map(l => l.no)) === 1 && Math.max(...LABS.map(l => l.no)) === 50);
check('id 중복 없음', new Set(LABS.map(l => l.id)).size === 50);
for (const cat of CATEGORIES) {
  check(`영역 ${cat} 실습 존재`, LABS.some(l => l.cat === cat));
}
for (const lab of LABS) {
  check(`${lab.id} 영역`, CATEGORIES.includes(lab.cat), lab.cat);
  check(`${lab.id} 변수 1개 이상`, lab.vars.length >= 1);
  for (const v of lab.vars) {
    if (v.type === 'select') {
      check(`${lab.id}.${v.key} 선택지`, v.options.length >= 2 && v.options.some(o => o.v === v.def));
    } else {
      check(`${lab.id}.${v.key} 범위`, v.min < v.max && v.def >= v.min && v.def <= v.max && v.step > 0,
        JSON.stringify(v));
    }
  }
  const e = lab.explain;
  check(`${lab.id} 설명 4부분`, !!(e.core && e.now && e.try && e.caution));
  check(`${lab.id} 퀴즈 1~2개`, lab.quiz.length >= 1 && lab.quiz.length <= 2);
  for (const q of lab.quiz) {
    check(`${lab.id} 퀴즈 정답 범위`, q.answer >= 0 && q.answer < q.options.length && q.options.length >= 3 && !!q.why);
  }
  check(`${lab.id} 그래프 라벨`, !!lab.graphLabel);
  check(`${lab.id} 카메라`, Array.isArray(lab.camera.pos) && Array.isArray(lab.camera.target));
}

// ── 이론식 검증 ──
near('낙하 시간 이론', theory.fallTime(5), Math.sqrt(2 * 4.65 / 9.82), 1e-9);
near('진자 주기 이론', theory.pendulumPeriod(1), 2.006, 0.01);
near('포물선 사거리 이론', theory.projectileRange(45, 15), 22.91, 0.05);
near('용수철 늘어남', theory.springStretch(1, 40), 0.2455, 0.001);
near('마찰 거리 이론', theory.frictionDistance(6, 0.2), 9.16, 0.05);
near('옴의 법칙', calc.ohm(6, 20), 0.3, 1e-9);
near('직렬 저항', calc.seriesR(10, 20), 30, 1e-9);
near('병렬 저항', calc.parallelR(10, 20), 6.667, 0.01);
near('굴절각 물 45도', calc.snell(45, 1.33), 32.1, 0.3);
near('렌즈 상 거리', calc.lensImage(10, 30), 15, 1e-9);
near('메아리 시간', calc.echoTime(171.5), 1, 0.01);
near('보일 법칙', calc.boyle(2.5), 2, 1e-9);
near('물속 압력 20m', calc.waterPressure(20), 1.94, 0.05);
check('공명 진폭이 비공명보다 큼', calc.resonanceAmp(0.5) > calc.resonanceAmp(1.2) * 3);

// ── 시뮬레이션 검증 (cannon-es 실제 실행) ──
let CANNON = null;
try {
  const res = await fetch('https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js');
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const code = await res.text();
  CANNON = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
} catch (err) {
  console.log('SKIP: cannon-es를 받지 못해 시뮬레이션 검증을 건너뜁니다.', err.message);
}

if (CANNON) {
  const run = (id, params, seconds) => {
    const sim = createSimulation(CANNON, id, params);
    for (let t = 0; t < seconds; t += 1 / 60) sim.step(1 / 60);
    return sim;
  };
  // 50개 전부 기본값으로 돌려 측정값·그래프가 유효한지
  for (const lab of LABS) {
    const sim = run(lab.id, defaultParams(lab), 3);
    const metrics = sim.metrics();
    check(`${lab.id} 측정값`, metrics.length >= 2 && metrics.every(([k, v]) => k && String(v).length > 0),
      JSON.stringify(metrics));
    check(`${lab.id} 그래프 값 유한`, Number.isFinite(sim.graphValue()), String(sim.graphValue()));
    check(`${lab.id} 상태 문구`, typeof sim.status() === 'string' && sim.status().length > 0);
    check(`${lab.id} 3D 객체 존재`, sim.items.length >= 1);
  }
  // 변수 극단값에서도 깨지지 않는지
  for (const lab of LABS) {
    for (const which of ['min', 'max']) {
      const params = defaultParams(lab);
      for (const v of lab.vars) {
        if (v.type === 'select') params[v.key] = which === 'min' ? v.options[0].v : v.options[v.options.length - 1].v;
        else params[v.key] = which === 'min' ? v.min : v.max;
      }
      const sim = run(lab.id, params, 2);
      check(`${lab.id} 극단값 ${which}`, Number.isFinite(sim.graphValue()) && sim.metrics().length >= 2);
    }
  }

  // 수치 검증: 시뮬레이션 vs 이론
  near('낙하 시간 시뮬', run('fall', { height: 5, mass: 1 }, 3).result(), theory.fallTime(5), 0.05);
  near('무거운 공 낙하 시간 같음', run('fall', { height: 5, mass: 5 }, 3).result(), theory.fallTime(5), 0.05);
  near('달 낙하 시간', run('planet', { planet: 0, height: 5 }, 6).result(), Math.sqrt(2 * 4.65 / 1.62), 0.08);
  const incline = run('incline', { angle: 30, friction: 0.1 }, 4);
  check('경사면 아래 도달', incline.result() !== null && incline.result() > 1.2 && incline.result() < 1.9, String(incline.result()));
  const stuck = run('incline', { angle: 10, friction: 0.8 }, 2);
  check('경사면 마찰로 안 미끄러짐', stuck.metrics()[1][1].startsWith('0.0'), JSON.stringify(stuck.metrics()));
  near('진자 주기 시뮬', run('pendulum', { length: 1.5, mass: 1 }, 9).result(), theory.pendulumPeriod(1.5), 0.08);
  near('진자 질량 무관', run('pendulum', { length: 1.5, mass: 5 }, 9).result(), theory.pendulumPeriod(1.5), 0.08);
  near('용수철 주기 시뮬', run('spring', { mass: 1, k: 40 }, 6).result(), theory.springPeriod(1, 40), 0.05);
  const coll = run('collision', { massA: 1, massB: 1, speed: 4, bounce: 1 }, 4);
  const momentum = Number(coll.metrics()[2][1].split(' ')[0]);
  near('충돌 운동량 보존', momentum, 4, 0.3);
  near('포물선 사거리 시뮬', run('projectile', { angle: 45, speed: 15 }, 5).result(), theory.projectileRange(45, 15), 0.6);
  near('지레 균형 기울기', run('lever', { mode: 0, massL: 4, massR: 4, distL: 1.5, distR: 1.5 }, 4).result(), 0, 1);
  check('지레 무거운 쪽으로 기울음', run('lever', { mode: 0, massL: 8, massR: 4, distL: 1.5, distR: 1.5 }, 4).result() < -10);
  near('도르래 가속도 시뮬', run('lever', { mode: 1, massL: 2, massR: 6, distL: 1.5, distR: 1.5 }, 2).result(), theory.atwoodAccel(2, 6), 0.25);
  near('부력 잠긴 비율', run('buoyancy', { density: 500 }, 7).result(), 50, 6);
  near('마찰 멈춘 거리 시뮬', run('friction', { speed: 6, friction: 0.2 }, 7).result(), theory.frictionDistance(6, 0.2), 0.8);
  near('원운동 주기 시뮬', run('circular', { radius: 1.5, speed: 3, mass: 0.5 }, 6).result(), theory.circularPeriod(1.5, 3), 0.15);
  near('종단속도 도달', run('terminal', { mass: 5, area: 2 }, 6).result(), calc.terminalSpeed(5, 2), 0.4);
  check('관성 상자가 앞으로', run('inertia', { speed: 5, friction: 0.1 }, 4).result() > 0.5);
  near('작용반작용 운동량 0', (() => { const s = run('action', { massA: 40, massB: 60 }, 2); return Number(s.metrics()[2][1].split(' ')[0]); })(), 0, 0.1);
  check('공명 진폭 큼', run('resonance', { drive: 0.5 }, 8).result() > run('resonance', { drive: 1.4 }, 8).result() * 3);
  near('직렬 전류', run('series', { r1: 10, r2: 20, volt: 12 }, 1).result(), 0.4, 0.01);
  near('병렬 전류', run('parallel', { r1: 10, r2: 20, volt: 12 }, 1).result(), 1.8, 0.01);
  near('굴절 시뮬 결과', run('refraction', { angle: 45, medium: 0 }, 0.5).result(), calc.snell(45, 1.33), 0.1);
  near('렌즈 상 거리 시뮬', run('lens', { focal: 10, dist: 30 }, 0.5).result(), 15, 0.1);
  near('물 가열 시간', run('heating', { mass: 1, power: 1000 }, 1).result(), 336, 2);


  // ── 3D 보강 검증: 튜브(광선·자기장선·코일)와 슬라이더 반응 ──
  const tubeLabs = ['wave', 'pitch', 'loudness', 'standing', 'resonance', 'reflection', 'refraction',
    'lens', 'mirror', 'prism', 'shadow', 'pinhole', 'ohm', 'series', 'parallel', 'power',
    'electromagnet', 'magnet', 'coulomb', 'generator', 'motor'];
  for (const id of tubeLabs) {
    const sim = run(id, defaultParams(labById(id)), 1);
    check(`${id} 3D 튜브 장면`, sim.items.some(it => it.kind === 'tube' && it.points.length >= 2),
      sim.items.map(it => it.kind).join(','));
    check(`${id} 장면 객체 풍부함`, sim.items.length >= 8, String(sim.items.length));
  }
  const glowLabs = ['reflection', 'prism', 'shadow', 'power', 'generator'];
  for (const id of glowLabs) {
    const sim = run(id, defaultParams(labById(id)), 1);
    check(`${id} 빛 글로우`, sim.items.some(it => it.glow > 0));
  }
  // 슬라이더를 바꾸면 장면 좌표가 실제로 달라지는지
  const sceneSig = (sim) => JSON.stringify(sim.items.map(it =>
    [it.kind, it.pos && it.pos.map(v => Math.round(v * 100) / 100),
     it.points && it.points.map(q => q.map(v => Math.round(v * 100) / 100))]));
  const differs = (id, a, b) => sceneSig(run(id, a, 1.2)) !== sceneSig(run(id, b, 1.2));
  check('반사 각도 바꾸면 광선 이동', differs('reflection', { angle: 20 }, { angle: 65 }));
  check('굴절 물질 바꾸면 광선 이동', differs('refraction', { angle: 45, medium: 0 }, { angle: 45, medium: 2 }));
  check('렌즈 거리 바꾸면 상 이동', differs('lens', { focal: 10, dist: 15 }, { focal: 10, dist: 45 }));
  check('프리즘 파장 바꾸면 부채 이동', differs('prism', { wavelength: 420 }, { wavelength: 680 }));
  check('전자석 감은 수 바꾸면 코일 변화', differs('electromagnet', { current: 1.5, turns: 20 }, { current: 1.5, turns: 200 }));
  check('자석 거리 바꾸면 장면 변화', differs('magnet', { dist: 4, pole: 0 }, { dist: 18, pole: 0 }));
  check('파동 진동수 바꾸면 줄 모양 변화', differs('wave', { freq: 0.75, tension: 20, amp: 0.4 }, { freq: 3, tension: 20, amp: 0.4 }));
  check('메아리 거리 바꾸면 벽 이동', differs('echo', { distance: 40 }, { distance: 320 }));
  check('그림자 거리 바꾸면 그림자 변화', differs('shadow', { dist: 0.6, size: 0.6 }, { dist: 3.5, size: 0.6 }));
  check('보일 부피 바꾸면 피스톤 이동', differs('boyle', { volume: 2 }, { volume: 9 }));
  check('물속 깊이 바꾸면 잠수부 이동', differs('waterpressure', { depth: 2 }, { depth: 45 }));
  check('열팽창 재료 바꾸면 입자 간격 변화', differs('expansion', { material: 0, dt: 150, length: 20 }, { material: 2, dt: 150, length: 20 }));
  // 발전기 코일이 실제로 돌고 전압 부호가 바뀌는지
  const gen = createSimulation(CANNON, 'generator', { speed: 2, turns: 200 });
  let genMax = 0, genMin = 0;
  for (let t = 0; t < 4; t += 1 / 60) {
    gen.step(1 / 60);
    const v = Number(gen.metrics()[0][1].split(' ')[0]);
    genMax = Math.max(genMax, v); genMin = Math.min(genMin, v);
  }
  check('발전기 교류 전압 부호 변화', genMax > 4 && genMin < -4, `${genMin}..${genMax}`);

}

console.log(`\n통과 ${passed}개, 실패 ${failed}개`);
process.exit(failed ? 1 : 0);
