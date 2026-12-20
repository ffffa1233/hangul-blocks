import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const E = require('../engine.js');
const D = require('../data.js');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const app = readFileSync(join(root, 'app.js'), 'utf8');
const css = readFileSync(join(root, 'styles.css'), 'utf8');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
const ucis = (fen) => E.legalMoves(E.parseFEN(fen)).map(E.moveToUCI);

test('캐슬링 금지 조건 전부 (체크 중·통과/도착 칸 공격·사이 기물)', () => {
  assert.ok(!ucis('4r3/8/8/8/8/8/8/4K2R w K - 0 1').includes('e1g1'), '체크 중');
  assert.ok(!ucis('5r2/8/8/8/8/8/8/4K2R w K - 0 1').includes('e1g1'), '통과 칸 f1 공격');
  assert.ok(!ucis('6r1/8/8/8/8/8/8/4K2R w K - 0 1').includes('e1g1'), '도착 칸 g1 공격');
  assert.ok(!ucis('8/8/8/8/8/8/8/4KB1R w K - 0 1').includes('e1g1'), '사이 기물');
  // 퀸사이드 b1 칸은 공격받아도 됨 (킹이 지나가지 않음)
  assert.ok(ucis('1r6/8/8/8/8/8/8/R3K3 w Q - 0 1').includes('e1c1'), 'b1 공격은 허용');
  assert.ok(!ucis('3r4/8/8/8/8/8/8/R3K3 w Q - 0 1').includes('e1c1'), '통과 칸 d1 공격');
});

test('킹·룩 이동 후와 룩이 잡힌 뒤 캐슬링 권리 소멸', () => {
  let s = E.parseFEN('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  for (const u of ['e1e2', 'e8e7', 'e2e1', 'e7e8']) s = E.makeMove(s, E.findMove(s, u));
  assert.equal(s.castling, '', '킹이 움직였다 돌아와도 권리 없음');
  s = E.makeMove(E.parseFEN('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'),
    E.findMove(E.parseFEN('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 'h1h2'));
  assert.equal(s.castling, 'Qkq', '룩 이동 시 그쪽 권리만 소멸');
  const cap = E.parseFEN('r3k2r/8/8/8/8/8/7q/R3K2R b KQkq - 0 1');
  s = E.makeMove(cap, E.findMove(cap, 'h2h1'));
  assert.equal(s.castling, 'Qkq', '룩이 잡히면 권리 소멸');
});

test('앙파상 핀(가로줄 노출)이면 불법, 정상 앙파상은 합법', () => {
  assert.ok(!ucis('8/8/8/KPp4r/8/8/8/7k w - c6 0 1').includes('b5c6'),
    '두 폰이 사라져 킹이 룩에 노출되면 앙파상 불가');
  assert.ok(ucis('8/8/8/3Pp3/8/8/8/4K2k w - e6 0 1').includes('d5e6'));
});

test('자살수 금지: 핀 걸린 기물·체크로 들어가는 킹 이동 불가', () => {
  assert.deepEqual(ucis('4r3/8/8/8/8/8/4N3/4K2k w - - 0 1').filter((u) => u.startsWith('e2')), []);
  assert.ok(!ucis('4r3/8/8/8/8/8/8/4K2k w - - 0 1').includes('e1e2'), '룩 공격 칸으로 킹 이동 불가');
});

test('기물 부족 무승부: 같은 색 비숍끼리만 무승부', () => {
  assert.equal(E.gameStatus(E.parseFEN('5b2/8/8/8/8/8/8/K1B4k w - - 0 1')).reason, 'material',
    'K+B vs K+B 같은 색 칸 비숍');
  assert.equal(E.gameStatus(E.parseFEN('4b3/8/8/8/8/8/8/K1B4k w - - 0 1')).over, false,
    '반대 색 비숍은 메이트 가능');
  assert.equal(E.gameStatus(E.parseFEN('8/8/8/8/8/8/8/KNN4k w - - 0 1')).over, false,
    'K+NN vs K는 자동 무승부 아님');
  assert.equal(E.gameStatus(E.parseFEN('8/8/8/8/8/8/8/K6k w - - 100 60')).reason, 'fifty', '50수 규칙');
});

test('SAN 랭크 구분과 프로모션 표기', () => {
  const d = E.parseFEN('8/8/8/8/8/R7/8/R5K1 w - - 0 1');
  assert.equal(E.moveToSAN(d, E.findMove(d, 'a1a2')), 'R1a2');
  assert.equal(E.moveToSAN(d, E.findMove(d, 'a3a2')), 'R3a2');
  const p = E.parseFEN('8/1P6/8/8/8/8/7k/4K3 w - - 0 1');
  assert.equal(E.moveToSAN(p, E.findMove(p, 'b7b8n')), 'b8=N');
});

test('흑으로 무르기 후 멈추지 않음, 기권 후 AI 수 없음, 종료 후 기권 비활성', () => {
  assert.match(app, /playMover\.reset\(\);\s*renderPlay\(\);\s*maybeAiMove\(\); \/\/ 흑으로/);
  assert.ok(app.includes('if (game.over || game.resigned)'), 'AI 생각 중 기권 시 수 두지 않음');
  assert.ok(app.includes("$('playResign').disabled = !!game.over;"));
  assert.ok(app.includes("$('playLevel').addEventListener('change'"), '난이도 즉시 적용');
});

test('승격 취소 가능 (버튼·배경·Esc)', () => {
  assert.ok(html.includes('id="promoCancel"'));
  assert.ok(app.includes("$('promoCancel').addEventListener('click', cancelPromotion);"));
  assert.ok(app.includes("e.target === $('promoModal')"));
  assert.ok(app.includes("e.key === 'Escape'"));
});

test('깨진 localStorage 중복·없는 id 정화, 홈에서 완료 표시 갱신', () => {
  assert.ok(app.includes('lessonIds.indexOf(x) >= 0 && arr.indexOf(x) === i'));
  assert.ok(app.includes('arr.indexOf(x) === i'));
  assert.match(app, /homeBtn'\)\.addEventListener\('click', function \(\) \{[^}]*renderLessonList\(\);/s);
});

test('문제 힌트는 현재 단계 기준, 라벨은 힌트', () => {
  assert.ok(html.includes('id="problemHint" class="btn">힌트</button>'));
  assert.ok(app.includes('if (problem.stage === 2)'));
  assert.ok(app.includes('이미 푼 문제입니다'));
});

test('레이아웃 수치: 좁은 폰·가로 폰·승격 모달·탭 한 줄, dvh 없음', () => {
  assert.ok(css.includes('--bs: min(calc(100vw - 32px), 560px);'), '350px 미만 폭에서도 안 넘침');
  assert.ok(css.includes('calc(100svh - 16px)'), '가로 화면에서 보드가 화면 높이 안에 들어감');
  assert.ok(!css.includes('dvh'), '주소창 접힘에 판 크기 흔들리는 dvh 미사용');
  assert.ok(css.includes('width: min(72px, 17vw)'), '승격 버튼이 360px 화면에 들어감');
  assert.ok(css.includes('@media (orientation: landscape) and (max-height: 520px)'),
    '가로 휴대폰에서 조작 패널이 보드 옆');
  assert.ok(css.includes('.tab { flex: 1 1 0;'), '모바일 탭 한 줄');
  // 수치 확인: 360/740/820/1180 폭에서 보드 <= 본문 폭, 가로 360 높이에서 보드 <= 화면 높이
  for (const [w, h] of [[360, 740], [740, 360], [820, 1180], [1180, 820], [320, 640]]) {
    const bs = Math.min(w - 32, 560, h - 16);
    const content = w - (w <= 560 ? 28 : 30);
    assert.ok(bs <= content, `${w}x${h} 보드 ${bs} <= 본문 ${content}`);
    assert.ok(bs <= h, `${w}x${h} 보드 높이 ${bs} <= 화면 ${h}`);
  }
  assert.ok(4 * Math.min(72, 0.17 * 360) + 3 * 8 + 32 <= 360 - 32, '승격 모달 360px 안에 들어감');
  assert.ok(4 * Math.min(72, 0.17 * 320) + 3 * 8 + 32 <= 320 - 32, '승격 모달 320px 안에 들어감');
});

test('레슨·용어 정확성 수정과 중복 용어 제거', () => {
  assert.equal(D.LESSONS.length, 20);
  assert.equal(D.TERMS.length, 36);
  const a2 = D.LESSONS.find((l) => l.id === 'a2');
  assert.ok(!a2.body.join(' ').includes('폰 교환을'), '룩 엔드게임에서 유리할 때 폰 교환 조언 제거');
  assert.ok(!D.TERMS.some((t) => t.term === '피앙케토 비숍'), '중복 용어 제거');
  assert.ok(D.TERMS.some((t) => t.term === '언더프로모션'));
  assert.equal(new Set(D.TERMS.map((t) => t.term)).size, 36, '용어 중복 없음');
});

test('자산 버전 일괄 상향', () => {
  const versions = [...html.matchAll(/\?v=([^"]+)/g)].map((m) => m[1]);
  assert.equal(versions.length, 5);
  assert.ok(versions.every((v) => v === 'chess-audit20261220'), versions.join(','));
});

test('AI는 캡처 많은 국면에서도 합법 수를 내고 오래 멈추지 않음', () => {
  const s = E.parseFEN('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
  const t = Date.now();
  const m = E.bestMove(s, 3, () => 0.5);
  assert.ok(E.legalMoves(s).some((x) => E.moveToUCI(x) === E.moveToUCI(m)));
  assert.ok(Date.now() - t < 10000, '탐색 노드 상한 동작');
});

console.log(`\n${passed}개 테스트 통과`);
