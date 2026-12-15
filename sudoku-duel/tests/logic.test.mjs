import { createRequire } from 'node:module';
import assert from 'node:assert';
const require = createRequire(import.meta.url);
const L = require('../logic.js');

let passed = 0;
function ok(name, fn) { fn(); passed++; console.log('ok -', name); }

ok('solution validity', () => {
  const rng = L.makeRng(L.hashSeed('test'));
  const sol = L.generateSolution(rng);
  assert.equal(L.isValidSolution(sol), true);
  const bad = sol.slice(); bad[0] = bad[1];
  assert.equal(L.isValidSolution(bad), false);
});

for (const diff of ['easy', 'medium', 'hard', 'master']) {
  ok(`unique solution + clue range: ${diff}`, () => {
    const d = L.DIFFICULTIES[diff];
    for (const seed of ['ABC123', 'K7QX2A', 'ZZ99YY']) {
      const t0 = Date.now();
      const g = L.generatePuzzle(seed, diff);
      const ms = Date.now() - t0;
      assert.equal(L.isValidSolution(g.solution), true, 'solution valid');
      // puzzle cells match solution where given
      for (let i = 0; i < 81; i++) if (g.puzzle[i]) assert.equal(g.puzzle[i], g.solution[i]);
      assert.equal(g.clues, g.puzzle.filter(v => v !== 0).length);
      assert.ok(g.clues >= d.minClues - 2 && g.clues <= d.maxClues + 2,
        `${diff} clues ${g.clues} near ${d.minClues}-${d.maxClues}`);
      assert.equal(L.countSolutions(g.puzzle, 2), 1, 'unique solution');
      assert.ok(ms < 5000, `generation ${ms}ms`);
      console.log(`  ${diff} ${seed}: clues=${g.clues} ${ms}ms`);
    }
  });
}

ok('master: 21-23 clues, unique, fast, deterministic', () => {
  for (const seed of ['ABC123', 'K7QX2A', 'ZZ99YY', 'MASTER', 'SEED42']) {
    const t0 = Date.now();
    const g = L.generatePuzzle(seed, 'master');
    const ms = Date.now() - t0;
    assert.ok(g.clues >= 21 && g.clues <= 23, `master clues ${g.clues}`);
    assert.equal(L.countSolutions(g.puzzle, 2), 1, 'unique solution');
    assert.ok(ms < 3000, `master generation ${ms}ms`);
    assert.deepEqual(L.generatePuzzle(seed, 'master').puzzle, g.puzzle, 'deterministic');
    console.log(`  master ${seed}: clues=${g.clues} ${ms}ms`);
  }
});

ok('seed determinism', () => {
  const a = L.generatePuzzle('SAME42', 'medium');
  const b = L.generatePuzzle('SAME42', 'medium');
  assert.deepEqual(a.puzzle, b.puzzle);
  assert.deepEqual(a.solution, b.solution);
  const c = L.generatePuzzle('DIFF42', 'medium');
  assert.notDeepEqual(a.puzzle, c.puzzle);
});

ok('puzzle code round-trip', () => {
  assert.equal(L.makeCode('K7QX2A', 'hard'), 'SD-H-K7QX2A');
  assert.deepEqual(L.parseCode('SD-H-K7QX2A'), { difficulty: 'hard', seed: 'K7QX2A' });
  assert.deepEqual(L.parseCode(' sd-e-abc123 '), { difficulty: 'easy', seed: 'ABC123' });
  assert.equal(L.makeCode('K7QX2A', 'master'), 'SD-X-K7QX2A');
  assert.deepEqual(L.parseCode('SD-X-K7QX2A'), { difficulty: 'master', seed: 'K7QX2A' });
  assert.deepEqual(L.parseCode('SD-M-K7QX2A'), { difficulty: 'medium', seed: 'K7QX2A' }); // 옛 코드 호환
  assert.equal(L.parseCode('nonsense'), null);
  assert.equal(L.parseCode(''), null);
});

ok('formatTime / result code', () => {
  assert.equal(L.formatTime(0), '00:00');
  assert.equal(L.formatTime(65), '01:05');
  assert.equal(L.formatTime(600), '10:00');
  assert.ok(L.makeResultCode('SD-M-ABC123', 65, 2, 1).includes('01:05'));
});

ok('help mode normalize + result code', () => {
  assert.equal(L.normalizeHelpMode('hint'), 'hint');
  assert.equal(L.normalizeHelpMode('nohint'), 'nohint');
  assert.equal(L.normalizeHelpMode(undefined), 'nohint'); // 기본 노힌트
  assert.equal(L.normalizeHelpMode('junk'), 'nohint');
  const no = L.makeResultCode('SD-M-ABC123', 65, 2, 1, 'nohint');
  assert.ok(no.includes('노힌트 모드') && !no.includes('실수') && !no.includes('힌트 1'), no);
  const yes = L.makeResultCode('SD-M-ABC123', 65, 2, 1, 'hint');
  assert.ok(yes.includes('힌트 모드') && yes.includes('실수 2') && yes.includes('힌트 1'), yes);
});

ok('elapsedSeconds: timestamp timer excludes paused time', () => {
  assert.equal(L.elapsedSeconds(1000, 61000, 0, 0), 60);
  assert.equal(L.elapsedSeconds(1000, 61000, 10000, 0), 50); // 10s paused earlier
  assert.equal(L.elapsedSeconds(1000, 61000, 0, 51000), 50); // currently paused since 51s
  assert.equal(L.elapsedSeconds(0, 61000, 0, 0), 0);
  assert.equal(L.elapsedSeconds(61000, 1000, 0, 0), 0); // clock skew never negative
});

ok('stable app height: height-only change ignored, width change re-measures', () => {
  assert.equal(L.shouldUpdateAppHeight(390, 390), false); // 주소창만 변한 경우
  assert.equal(L.shouldUpdateAppHeight(390, 844), true);  // 회전
  assert.equal(L.shouldUpdateAppHeight(0, 390), true);    // 최초 측정
});

console.log(`\n${passed} tests passed`);
