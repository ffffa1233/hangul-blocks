// UI regression tests: no-hint leak guards in app.js + layout arithmetic
// mirroring styles.css for the target devices. No browser is available in
// this environment, so layout is verified numerically from the CSS rules
// (board = min(remaining width, remaining height)) plus static rule checks.
// Run: node tests/ui.test.mjs
import assert from 'assert';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = readFileSync(join(root, 'app.js'), 'utf8');
const css = readFileSync(join(root, 'styles.css'), 'utf8');
const html = readFileSync(join(root, 'index.html'), 'utf8');
let passed = 0;
function check(name, fn) { fn(); passed++; console.log('ok -', name); }

// ---------- 노힌트 정보 누수 방지 ----------
check('노힌트: 틀린 칸 빨간 표시는 힌트 모드에서만', () => {
  assert.match(app, /classList\.toggle\('wrong', isHintMode\(\) &&/);
});
check('노힌트: 힌트 버튼은 힌트 모드에서만 생성', () => {
  assert.match(app, /var hintBtn = isHintMode\(\)\s*\n?\s*\? toolButton/);
});
check('노힌트: 진행률은 정답 수가 아니라 채운 칸 수', () => {
  assert.match(app, /function progressCount\(p\) \{ return isHintMode\(\) \? correctCount\(p\) : filledCount\(p\); \}/);
});
check('노힌트: 패드 남은 개수는 배치된 개수 기준', () => {
  assert.match(app, /if \(p\.values\[k\] === digit && \(!isHintMode\(\) \|\| p\.values\[k\] === state\.solution\[k\]\)\) placed\+\+/);
});
check('노힌트: 메모 자동 지우기는 정답 여부와 무관', () => {
  assert.match(app, /\} else \{\s*\n\s*clearPeerNotes\(p, idx, digit\); \/\/ 정답 여부와 무관/);
});
check('노힌트: 온라인 진행 신고에 실수 횟수 미포함', () => {
  assert.match(app, /onlineSendProgress\(prog, isHintMode\(\) \? p\.mistakes : 0\)/);
  assert.match(app, /mistakes: isHintMode\(\) \? p\.mistakes : 0/);
});
check('노힌트: 미완성 안내는 칸을 짚지 않음', () => {
  assert.match(app, /아직 완성되지 않았어요\. 어딘가 숫자가 겹치거나 맞지 않는 곳이 있어요\./);
  assert.match(app, /if \(filledCount\(p\) === 81\)/);
});
check('힌트 칸을 손으로 바꾸면 힌트 표시 제거 (빨간 표시 가림 방지)', () => {
  const deletes = app.match(/p\.hintedCells\.delete\(idx\)/g) || [];
  assert.ok(deletes.length >= 3, 'toggle-off + overwrite + erase: ' + deletes.length);
});
check('타이머는 타임스탬프 기준 (백그라운드 스로틀링 무관)', () => {
  assert.match(app, /L\.elapsedSeconds\(state\.startStamp/);
  assert.doesNotMatch(app, /p\.seconds\+\+/);
});
check('온라인 종료가 카운트다운 중 도착해도 결과 선언', () => {
  assert.match(app, /online\.snapshot\.status === 'finished'\) \{\s*\n\s*declareOnlineResult/);
});
check('재대결 버튼 라벨이 온라인->2인 전환 시 초기화', () => {
  assert.match(app, /\$\('rematchBtn'\)\.textContent = '같은 난이도 재대결';/);
});
check('일시정지 화면에서 홈으로 갈 수 있음', () => {
  assert.match(html, /id="pauseHomeBtn"/);
  assert.match(app, /pauseHomeBtn'\)\.addEventListener\('click', showHome\)/);
});
check('온라인 새로고침 시 자기 자리 복원', () => {
  assert.match(app, /sessionStorage\.setItem\('sudoku-online-session'/);
  assert.match(app, /restoreOnlineSession\(room\.toUpperCase\(\), params\.get\('server'\)\)/);
  assert.match(app, /sessionStorage\.removeItem\('sudoku-online-session'\)/);
});
check('자산 버전 쿼리 일치', () => {
  const versions = [...html.matchAll(/\?v=([a-z0-9]+)/gi)].map(m => m[1]);
  assert.equal(versions.length, 3);
  assert.ok(versions.every(v => v === versions[0]), versions.join(','));
});

// ---------- 대비/터치 타깃 정적 규칙 ----------
const sideW = Number(css.match(/--side-w:(\d+)px/)[1]);
check('숫자 패드 버튼 너비 44px 이상 (옆 패드)', () => {
  assert.equal((sideW - 12) / 3, 44);
});
check('선택 칸 숫자는 어두운 색 (흰색 2.1:1 대비 문제 수정)', () => {
  assert.match(css, /\.cell\.selected\{background:var\(--sel\); color:var\(--given-text\);/);
  assert.match(css, /--wrong-text:#b91c1c/);
});
check('원래 숫자/내 숫자/힌트 숫자 구분 (배경·색·굵기) + 범례', () => {
  assert.match(css, /\.cell\.given\{background:var\(--given-bg\); font-weight:900; color:var\(--given-text\)\}/);
  assert.match(css, /\.cell\.user\{color:var\(--user-text\); font-weight:800\}/);
  assert.match(css, /\.cell\.selected\.user\{color:#0040a0; text-decoration:underline;/);
  assert.match(app, /classList\.toggle\('user', v !== 0 && state\.puzzle\[i\] === 0 && !p\.hintedCells\.has\(i\)\)/);
  assert.match(app, /digit-legend/);
  assert.match(app, /원래 숫자/);
  assert.match(app, /내가 쓴 숫자/);
});
check('리셋 버튼: 내 숫자/메모만 지우고 확인 후 실행', () => {
  assert.match(app, /toolButton\('↺ 리셋', function \(\) \{ resetPlayer\(p\); \}\)/);
  assert.match(app, /function resetPlayer\(p\)/);
  assert.match(app, /window\.confirm\(msg\)/);
  assert.match(app, /p\.values = state\.puzzle\.slice\(\)/);
  assert.match(app, /p\.notes = Array\.from\(\{ length: 81 \}/);
  assert.match(app, /if \(!hasProgress\) return;/);
});
check('리셋 타이머: 혼자는 처음부터, 대결은 계속 흐름', () => {
  assert.match(app, /if \(state\.mode === 'solo'\) \{\s*\n\s*p\.mistakes = 0;/);
  assert.match(app, /state\.startStamp = Date\.now\(\);/);
  assert.match(app, /타이머는 계속 흘러요/);
  // 대결 리셋은 startStamp를 건드리지 않는다 (solo 블록 안에서만)
  const resetFn = app.slice(app.indexOf('function resetPlayer'), app.indexOf('function useHint'));
  assert.equal((resetFn.match(/startStamp/g) || []).length, 1);
});
check('다크모드: color-scheme 고정으로 자동 반전 방지', () => {
  assert.match(html, /<meta name="color-scheme" content="dark">/);
  assert.match(css, /:root\{\s*\n(?:.*\n)*?\s*color-scheme:dark;/);
  assert.match(css, /@media \(prefers-color-scheme:dark\)/);
  assert.match(css, /@media \(prefers-color-scheme:light\)/);
});

// WCAG 대비 계산: CSS 변수/색상을 실제로 읽어 비율을 검증한다
function hexOf(name) {
  const m = css.match(new RegExp(name + ':(#[0-9a-f]{6})', 'i'));
  assert.ok(m, name);
  return m[1];
}
function luminance(hex) {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
check('숫자 대비 4.5:1 이상 (원래/내/힌트/틀림 × 칸/강조/같은숫자)', () => {
  const bgs = [hexOf('--cell'), hexOf('--given-bg'), hexOf('--hl'), hexOf('--same')];
  for (const fg of ['--given-text', '--user-text', '--hinted-text', '--wrong-text']) {
    for (const bg of bgs) {
      assert.ok(contrast(hexOf(fg), bg) >= 4.5, `${fg} on ${bg}: ${contrast(hexOf(fg), bg).toFixed(2)}`);
    }
  }
  // 선택 칸(하늘색) 위 내 숫자/틀린 숫자
  assert.ok(contrast('#0040a0', hexOf('--sel')) >= 4.5);
  assert.ok(contrast('#991b1b', hexOf('--sel')) >= 4.5);
  assert.ok(contrast(hexOf('--given-text'), hexOf('--sel')) >= 4.5);
});
check('본문/보조 글자 대비 4.5:1 이상 (다크 패널 위)', () => {
  for (const fg of ['--text', '--muted', '--bad', '--accent2', '--good']) {
    for (const bg of ['--bg', '--panel', '--panel2']) {
      assert.ok(contrast(hexOf(fg), hexOf(bg)) >= 4.5,
        `${fg} on ${bg}: ${contrast(hexOf(fg), hexOf(bg)).toFixed(2)}`);
    }
  }
  assert.ok(contrast('#06283d', hexOf('--accent')) >= 4.5); // primary 버튼
  assert.ok(contrast('#422006', hexOf('--accent2')) >= 4.5); // 선택/링크 칩
  assert.ok(contrast('#fde68a', '#0a1626') >= 4.5); // 리셋 버튼
});
check('게임 화면 한 화면 맞춤 규칙 존재', () => {
  assert.match(css, /html\.app-fit body:has\(#gameScreen:not\(\[hidden\]\)\)\{height:100vh; height:min\(var\(--app-h,100svh\),100svh\); overflow:hidden\}/);
  assert.match(css, /width:min\(calc\(100cqw - var\(--side-w\) - 12px\), 100cqh\)/);
  assert.match(css, /body:has\(#gameScreen:not\(\[hidden\]\)\) footer\{display:none\}/);
  assert.match(css, /body:has\(#winnerBanner:not\(\[hidden\]\)\) \.side-controls\{display:none\}/);
});
check('휴대폰 패드: 기본 5열, 짧은 화면 9열, 2인 대결은 옆 패드', () => {
  assert.match(css, /\.pad\{flex:1 1 100%; grid-template-columns:repeat\(5,1fr\)\}/);
  assert.match(css, /html\.app-short \.boards:not\(\.duel\) \.pad\{grid-template-columns:repeat\(9,1fr\)\}/);
  assert.match(css, /\.boards\.duel \.play-area\{flex-direction:row/);
});

// ---------- 기기별 레이아웃 수치 (styles.css 산식 미러) ----------
// topbar 70, main 위 여백 14(휴대폰 10)/아래 10, 정보줄 30(휴대폰 50),
// 액션줄 62. 플레이어 상단 여백(머리+진행바+패딩+테두리) 88(휴대폰 80, 휴대폰 대결 50).
function layout(vw, vh, mode, extra = 0, info = null) {
  const boardsH = vh - 70 - (vw <= 560 ? 10 : 14) - 10 -
    (info ?? (vw <= 560 ? 50 : 30)) - extra - 62;
  const mainW = Math.min(vw, 1280) - (vw <= 560 ? 20 : 28);
  if (mode === 'solo') {
    const pw = Math.min(mainW, 680);
    const inner = pw - (vw <= 560 ? 26 : 34);
    const playH = Math.min(boardsH, 680) - (vw <= 560 ? 80 : 88);
    let board, padBtnW;
    if (vw <= 560 && vh <= 780) { board = Math.min(inner, playH - 112); padBtnW = (inner - 48) / 9; }
    else if (vw <= 560) { board = Math.min(inner, playH - 170); padBtnW = (inner - 24) / 5; }
    else { board = Math.min(inner - sideW - 12, playH); padBtnW = 44; }
    return { boardsH, board, cell: board / 9, padBtnW };
  }
  let pw, inner, playH;
  if (vw >= 900) { pw = Math.min((mainW - 16) / 2, 600); inner = pw - 34; playH = boardsH - 88; }
  else if (vw > 560) { pw = Math.min(mainW, 600); inner = pw - 34; playH = (boardsH - 16) / 2 - 88; }
  else { pw = mainW; inner = pw - 26; playH = (boardsH - 10) / 2 - 50; }
  const board = Math.min(inner - sideW - 12, playH);
  return { boardsH, board, cell: board / 9, padBtnW: 44, playH };
}

for (const [vw, vh] of [[1180, 820], [820, 1180]]) {
  check(`아이패드 ${vw}x${vh} 혼자/온라인/코드/배너 한 화면`, () => {
    for (const extra of [0, 64, 74]) assert.ok(layout(vw, vh, 'solo', extra).cell >= 44);
    assert.ok(layout(vw, vh, 'solo', 0, 90).cell >= 44); // 코드 모드 정보줄
  });
  check(`아이패드 ${vw}x${vh} 2인 대결 두 판+패드 한 화면`, () => {
    assert.ok(layout(vw, vh, 'duel').cell >= 40, layout(vw, vh, 'duel').cell);
    assert.ok(layout(vw, vh, 'duel', 74).cell >= 40); // 승리 배너 포함
    assert.equal(layout(vw, vh, 'duel').padBtnW, 44);
  });
}
check('휴대폰 390x844 혼자/온라인 한 화면, 패드 44px 이상', () => {
  const solo = layout(390, 844, 'solo');
  assert.ok(solo.cell >= 36 && solo.padBtnW >= 44, JSON.stringify(solo));
  assert.ok(layout(390, 844, 'solo', 64).cell >= 34); // 온라인 상대 바
});
check('휴대폰 360x740 혼자/온라인/코드 한 화면 (9열 패드)', () => {
  assert.ok(layout(360, 740, 'solo').cell >= 34);
  assert.ok(layout(360, 740, 'solo', 64).cell >= 30); // 온라인
  assert.ok(layout(360, 740, 'solo', 0, 102).cell >= 30); // 코드 정보줄
});
for (const [vw, vh] of [[390, 844], [360, 740]]) {
  check(`휴대폰 ${vw}x${vh} 2인 대결 두 판+각자 패드 한 화면`, () => {
    const d = layout(vw, vh, 'duel');
    const sideH = 3 * 38 + 12 + 8 + 2 * 34 + 8; // 패드 3줄 + 간격 + 도구 2줄(리셋 포함)
    assert.ok(d.playH >= sideH, `playH ${d.playH} >= sideH ${sideH}`);
    assert.ok(d.board > 140 && d.padBtnW === 44, JSON.stringify(d));
    // 배너가 뜨면 패드가 숨겨져 판이 가려지지 않는다 (위 정적 규칙)
    assert.ok(layout(vw, vh, 'duel', 74).board > 140);
  });
}

console.log('\nui: ' + passed + ' passed');

check('스크롤/주소창 변화로 판 크기 고정 (dvh·높이 미디어쿼리 없음)', () => {
  assert.ok(!css.includes('100dvh'), 'dvh는 주소창 따라 변하므로 금지');
  assert.ok(!/@media[^}]*\b(?:max|min)-height/.test(css), '높이 미디어쿼리는 주소창 따라 뒤집히므로 금지');
  assert.match(css, /overscroll-behavior:none/);
  assert.match(app, /shouldUpdateAppHeight\(appW, w\)/);
  assert.match(html, /--app-h/);
});
