// 2026-12-20 전수 점검 회귀 테스트
import assert from 'node:assert';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
globalThis.Janggi = require('../engine.js');
const J = globalThis.Janggi;
const P = require('../problems.js');
const D = require('../data.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function boardWith(list) {
  const b = J.emptyBoard();
  list.forEach(([s, t, x, y]) => { b[J.idx(x, y)] = J.piece(s, t); });
  return b;
}
const movesFrom = (b, x, y) => J.pseudoMoves(b, x, y).map(m => m.tx + ',' + m.ty).sort();

test('졸·병 궁성 대각선은 상대 궁성 안에서만', () => {
  // 자기 궁성 중심의 졸/병은 대각선으로 못 간다
  const cho = boardWith([['cho', 'P', 4, 8], ['cho', 'K', 3, 9], ['han', 'K', 4, 1]]);
  assert.deepEqual(movesFrom(cho, 4, 8), ['3,8', '4,7', '5,8']);
  const han = boardWith([['han', 'P', 4, 1], ['han', 'K', 3, 0], ['cho', 'K', 4, 8]]);
  assert.deepEqual(movesFrom(han, 4, 1), ['3,1', '4,2', '5,1']);
  // 상대 궁성 중심에서는 전진 대각선 가능
  const choIn = boardWith([['cho', 'P', 4, 1], ['cho', 'K', 4, 8], ['han', 'K', 3, 0]]);
  assert.ok(movesFrom(choIn, 4, 1).includes('3,0'));
  assert.ok(movesFrom(choIn, 4, 1).includes('5,0'));
  const hanIn = boardWith([['han', 'P', 4, 8], ['cho', 'K', 3, 9], ['han', 'K', 4, 1]]);
  assert.ok(movesFrom(hanIn, 4, 8).includes('3,9'));
  assert.ok(movesFrom(hanIn, 4, 8).includes('5,9'));
});

test('공격 판정 역방향 탐색이 전체 수 생성 방식과 일치', () => {
  const rng = J.seededRng(42);
  const types = ['K', 'A', 'E', 'H', 'R', 'C', 'P'];
  function brute(board, x, y, bySide) {
    for (let yy = 0; yy < 10; yy++) for (let xx = 0; xx < 9; xx++) {
      const p = board[J.idx(xx, yy)];
      if (!p || p.side !== bySide) continue;
      if (J.pseudoMoves(board, xx, yy).some(m => m.tx === x && m.ty === y)) return true;
    }
    return false;
  }
  let checked = 0;
  for (let n = 0; n < 400; n++) {
    const b = J.emptyBoard();
    const cnt = 5 + Math.floor(rng() * 20);
    for (let i = 0; i < cnt; i++) {
      const x = Math.floor(rng() * 9), y = Math.floor(rng() * 10);
      if (b[J.idx(x, y)]) continue;
      b[J.idx(x, y)] = J.piece(rng() < 0.5 ? 'cho' : 'han', types[Math.floor(rng() * 7)]);
    }
    for (const side of ['cho', 'han']) for (let y = 0; y < 10; y++) for (let x = 0; x < 9; x++) {
      checked++;
      assert.equal(J.isAttacked(b, x, y, side), brute(b, x, y, side), `${x},${y} by ${side}`);
    }
  }
  assert.equal(checked, 400 * 2 * 90);
});

test('한수쉼: 둘 수 없어도 장군이 아니면 패배가 아니다', () => {
  // 판을 자기 졸로 가득 채운 인공 배치: 초 합법수 0, 장군 아님
  const b = J.emptyBoard();
  for (let i = 0; i < 90; i++) b[i] = J.piece('cho', 'P');
  b[J.idx(4, 8)] = J.piece('cho', 'K');
  b[J.idx(4, 1)] = J.piece('han', 'K');
  assert.equal(J.legalMoves(b, 'cho').length, 0);
  assert.equal(J.inCheck(b, 'cho'), false);
  const st = J.gameStatus(b, 'cho');
  assert.equal(st.over, false);
  assert.equal(st.canPass, true);
  // AI도 둘 수 없으면 한수쉼을 둔다
  const ai = J.aiMove(b, 'cho', 2, J.seededRng(1));
  assert.equal(ai.pass, true);
  assert.equal(J.moveNotation(ai), '한수쉼');
  assert.deepEqual(J.applyMove(b, ai), b);
  // 장군 상태에서는 한수쉼 불가(AI는 외통이면 null)
  const mate = boardWith([['han', 'K', 4, 0], ['cho', 'R', 4, 1], ['cho', 'R', 3, 1], ['cho', 'K', 4, 8]]);
  assert.equal(J.gameStatus(mate, 'han').over, true);
  assert.equal(J.aiMove(mate, 'han', 2, J.seededRng(1)), null);
});

test('빅장 판정: 같은 줄·사이 기물 없음', () => {
  assert.equal(J.isBikjang(boardWith([['cho', 'K', 4, 8], ['han', 'K', 4, 1]])), true);
  assert.equal(J.isBikjang(boardWith([['cho', 'K', 4, 8], ['han', 'K', 4, 1], ['cho', 'P', 4, 5]])), false);
  assert.equal(J.isBikjang(boardWith([['cho', 'K', 3, 8], ['han', 'K', 4, 1]])), false);
  assert.equal(J.isBikjang(J.initialBoard()), false);
});

test('문제 480개 전수: 배치 규칙·정답 유일성·목표 달성', () => {
  const LIMIT = { K: 1, A: 2, E: 2, H: 2, R: 2, C: 2, P: 5 };
  let total = 0;
  for (const level of P.LEVELS) {
    for (let i = 0; i < level.count; i++) {
      total++;
      const prob = P.generate(level.id, i);
      const board = P.deserialize(prob.pieces);
      const id = level.id + '-' + i;
      // 배치 규칙
      const counts = {};
      for (const [s, t, x, y] of prob.pieces) {
        counts[s + t] = (counts[s + t] || 0) + 1;
        assert.ok(counts[s + t] <= LIMIT[t], id + ' 기물 개수 ' + s + t);
        if (t === 'A' || t === 'K') assert.ok(J.inPalace(s, x, y), id + ' 궁·사 궁성 밖 ' + s + t + '@' + x + ',' + y);
        if (s === 'han' && t === 'P') assert.ok(y >= 3, id + ' 한 병이 시작 줄 뒤');
      }
      assert.equal(J.inCheck(board, 'han'), false, id);
      assert.equal(J.inCheck(board, 'cho'), false, id);
      assert.equal(J.isBikjang(board), false, id + ' 시작부터 빅장');
      // 정답이 목표를 달성하고, 달성하는 첫 수는 정확히 하나
      const r = P.judge(prob, board, prob.solution, 0);
      assert.ok(r.ok, id + ' 정답 판정');
      let achievers;
      if (prob.goal.type === 'check') {
        achievers = J.legalMoves(board, 'cho').filter(m => J.inCheck(J.applyMove(board, m), 'han'));
        assert.equal(P.mateMoves(board, 'cho').length, 0, id + ' 장군 문제에 외통수 존재');
      } else if (prob.goal.type === 'capture') {
        achievers = J.legalMoves(board, 'cho').filter(m => m.capture && J.VALUES[m.capture] >= prob.goal.value);
      } else if (prob.goal.type === 'mate1') {
        achievers = P.mateMoves(board, 'cho');
      } else {
        achievers = P.mate2FirstMoves(board, 'cho');
      }
      assert.equal(achievers.length, 1, id + ' 달성 수 개수 ' + achievers.length);
      assert.deepEqual(
        [achievers[0].fx, achievers[0].fy, achievers[0].tx, achievers[0].ty],
        [prob.solution.fx, prob.solution.fy, prob.solution.tx, prob.solution.ty], id + ' 정답 일치');
      if (prob.goal.type === 'mate2') {
        const nb = J.applyMove(board, prob.solution);
        assert.ok(J.inCheck(nb, 'han'), id + ' 첫 수는 장군');
        const replies = J.legalMoves(nb, 'han');
        assert.ok(replies.length > 0, id + ' 1수 외통이면 안 됨');
        for (const rep of replies) {
          assert.ok(P.mateMoves(J.applyMove(nb, rep), 'cho').length > 0, id + ' 모든 응수에 외통 가능');
        }
        const finish = P.mateMoves(r.boardAfterReply, 'cho')[0];
        assert.ok(finish && P.judge(prob, r.boardAfterReply, finish, 1).done, id + ' 마무리 판정');
      }
    }
  }
  assert.equal(total, 480);
});

test('레슨 20·용어 31, 도면 규칙과 설명 일치', () => {
  assert.equal(D.LESSONS.length, 20);
  assert.equal(D.TERMS.length, 31);
  assert.ok(D.TERMS.some(t => t[0] === '한수쉼'));
  const LIMIT = { K: 1, A: 2, E: 2, H: 2, R: 2, C: 2, P: 5 };
  for (const lesson of D.LESSONS) {
    if (!lesson.diagram) continue;
    const seen = new Set(), counts = {};
    for (const [s, t, x, y] of lesson.diagram) {
      assert.ok(!seen.has(x + ',' + y), lesson.title + ' 도면 겹침');
      seen.add(x + ',' + y);
      counts[s + t] = (counts[s + t] || 0) + 1;
      assert.ok(counts[s + t] <= LIMIT[t], lesson.title + ' 도면 기물 개수');
      if (t === 'K' || t === 'A') assert.ok(J.inPalace(s, x, y), lesson.title + ' 도면 궁·사 궁성 밖');
    }
  }
  // 귀포 도면은 실제로 장군 모양이어야 한다
  const guipo = D.LESSONS.find(l => l.title.includes('귀포'));
  const gb = boardWith(guipo.diagram);
  assert.equal(J.inCheck(gb, 'han'), true, '귀포 도면 장군');
  // 희생 도면의 포는 실제로 사를 노려야 한다
  const sac = D.LESSONS.find(l => l.title.includes('희생'));
  const sb = boardWith(sac.diagram);
  const cannon = sac.diagram.find(([s, t]) => s === 'cho' && t === 'C');
  const guard = sac.diagram.find(([s, t]) => s === 'han' && t === 'A');
  assert.ok(J.pseudoMoves(sb, cannon[2], cannon[3]).some(m => m.tx === guard[2] && m.ty === guard[3]),
    '희생 도면 포가 사를 노림');
});

test('화면: 한수쉼·한 차림·저장값 거르기·AI 경합 방지·자산 버전', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.ok(html.includes('id="pass"'), '한수쉼 버튼');
  assert.ok(html.includes('id="hanArrangement"'), '한 차림 선택');
  assert.ok(html.includes('id="statTerms"'), '용어 수 동적 표시');
  const versions = [...html.matchAll(/\?v=([A-Za-z0-9]+)/g)].map(m => m[1]);
  assert.equal(versions.length, 5);
  assert.ok(versions.every(v => v === versions[0]), '자산 버전 문자열 통일');
  assert.notEqual(versions[0], 'janggi-movefix20261218', '자산 버전 올림');
  assert.ok(app.includes('Number.isInteger(v)'), '깨진 학습 기록 거르기');
  assert.ok(app.includes('delete solved[key]'), '깨진 문제 기록 거르기');
  assert.ok(app.includes('seq !== gameSeq'), 'AI 생각 중 기권·새 대국 경합 방지');
  assert.ok(!app.includes("$('arrangement').addEventListener('change', newGame)"), '차림 변경만으로 대국 초기화 안 함');
  assert.ok(app.includes('game.choArr') && app.includes('game.hanArr'), '무르기는 대국 시작 차림으로 복원');
  assert.ok(app.includes('aria-hidden="true"'), '레슨 도면 무반응 버튼 제거');
  assert.ok(css.includes('font-size:6cqw'), '기물 글자는 판 너비 기준');
  assert.ok(css.includes('@media (max-width:760px)'), '아이패드 세로 옆 패널 유지');
  assert.ok(css.includes('100svh'), '주소창 접힘에 판 크기 고정(svh)');
});

console.log(passed + ' audit tests passed');
