import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const E = require('../engine.js');
const P = require('../problems.js');
const D = require('../data.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function matingMoves(state) {
  return E.legalMoves(state).filter((m) => {
    const next = E.makeMove(state, m);
    return E.inCheck(next, 'b') && E.legalMoves(next).length === 0;
  });
}

test('단계별 문제 100개 이상, 중복 없음', () => {
  const seen = new Set();
  for (const lv of ['basic', 'beginner', 'intermediate', 'advanced']) {
    assert.ok(P[lv].length >= 100, `${lv} ${P[lv].length}개`);
    for (const p of P[lv]) {
      assert.ok(!seen.has(p.fen), '중복 FEN: ' + p.fen);
      seen.add(p.fen);
    }
  }
});

test('모든 문제의 정답이 실제로 목표를 달성', () => {
  let checked = 0;
  for (const lv of Object.keys(P)) {
    for (const p of P[lv]) {
      const state = E.parseFEN(p.fen);
      assert.equal(state.turn, 'w');
      assert.ok(!E.inCheck(state, 'b'), '흑 킹이 체크인 불법 국면: ' + p.fen);
      const move = E.findMove(state, p.solution);
      assert.ok(move, '정답 수가 합법 수가 아님: ' + p.fen + ' ' + p.solution);
      const next = E.makeMove(state, move);
      if (p.goal === 'mate1') {
        assert.ok(E.inCheck(next, 'b') && E.legalMoves(next).length === 0,
          '1수 메이트 아님: ' + p.fen);
      } else {
        // mate2/winQueen: 1수 메이트가 아니고, 모든 응수 후 목표 달성 가능
        assert.equal(matingMoves(state).length, 0, '2수 문제인데 1수 메이트 존재: ' + p.fen);
        const replies = E.legalMoves(next);
        assert.ok(replies.length > 0, '스테일메이트: ' + p.fen);
        for (const r of replies) {
          const after = E.makeMove(next, r);
          if (p.goal === 'mate2') {
            assert.ok(matingMoves(after).length > 0,
              `응수 ${E.moveToUCI(r)} 후 메이트 불가: ${p.fen}`);
          } else {
            assert.ok(E.legalMoves(after).some((w) => w.captured === 'q'),
              `응수 ${E.moveToUCI(r)} 후 퀸 캡처 불가: ${p.fen}`);
          }
        }
      }
      checked++;
    }
  }
  console.log('   (검증한 문제', checked, '개)');
});

test('레슨 단계별 4개 이상, FEN 합법', () => {
  for (const lv of D.LEVELS) {
    const lessons = D.LESSONS.filter((l) => l.level === lv.id);
    assert.ok(lessons.length >= 4, `${lv.id} 레슨 ${lessons.length}개`);
    for (const l of lessons) {
      const s = E.parseFEN(l.fen);
      assert.equal(s.board.filter((p) => p === 'K').length, 1, l.id);
      assert.equal(s.board.filter((p) => p === 'k').length, 1, l.id);
      assert.ok(!E.inCheck(s, E.opp(s.turn)), '불법 국면: ' + l.id);
      assert.ok(l.body.length >= 3 && l.points.length >= 3, l.id);
    }
  }
  assert.ok(D.TERMS.length >= 30);
});

console.log(`\n${passed}개 테스트 통과`);
