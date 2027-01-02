import assert from 'node:assert';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('recording indicator elements', () => {
  for (const id of ['recPanel', 'recDot', 'recStatus', 'recTimer', 'levelBar', 'wave', 'sttLive'])
    assert.ok(html.includes(`id="${id}"`), id);
  assert.ok(css.includes('@keyframes pulse'));
  assert.ok(css.includes('.rec-panel.live'));
  assert.ok(app.includes('getFloatTimeDomainData'));      // 실시간 레벨/파형
  assert.ok(app.includes('createAnalyser'));
  assert.ok(app.includes('🔴 녹음 중'));
});

t('dedupe: old redundant controls gone', () => {
  for (const id of ['repeatBtn', 'stopBtn', 'loopChk', 'sttBtn', 'sttLang', 'playUS', 'playUK', 'recInfo'])
    assert.ok(!html.includes(`id="${id}"`), id + ' removed');
  // 단일 흐름: 듣기 재생 1개 + 반복 토글 1개 + 녹음 1개(STT 동시)
  for (const id of ['playBtn', 'loopBtn', 'recBtn', 'accentUS', 'accentUK'])
    assert.ok(html.includes(`id="${id}"`), id);
  assert.ok(app.includes('startSTT(forKey, forAccent)')); // 녹음과 동시 인식
  assert.ok(app.includes('stt.lang = forAccent'));        // 녹음 시작 시점 억양으로 인식
});

t('recording disables conflicting buttons', () => {
  assert.ok(app.includes("['prevBtn', 'nextBtn', 'playBtn'"));
  assert.ok(app.includes('b.disabled = live'));
  assert.ok(app.includes('if (recording) return'));       // speak/단어클릭 가드
});

t('step flow and collapsed secondary', () => {
  for (const s of ['1</span> 듣기', '2</span> 따라 말하기', '3</span> 비교하기'])
    assert.ok(html.includes(s), s);
  assert.ok((html.match(/<details/g) || []).length >= 4); // 보이스/내문장/목표·저장/기록 접힘
  assert.ok(html.includes('ps-tinyasr20270102'));
  assert.ok(!html.includes('ps20261218"'));
});


t('sentence always visible + translation + search/random', () => {
  for (const id of ['stickyBar','stickySentence','stickyKo','sentenceKo','keyBox',
    'recSentence','recKo','cmpSentence','cmpKo','searchInput','randomBtn','koToggle','customKoInput'])
    assert.ok(html.includes(`id="${id}"`), id);
  assert.ok(css.includes('position:sticky'));
  assert.ok(app.includes('renderSentencePanels(cur)'));
  assert.ok(app.includes('highlightRecognized'));
  assert.ok(app.includes('ps-show-ko'));
});
t('exam mode UI', () => {
  for (const id of ['examType','examCount','examStartBtn','examBox','examPrompt',
    'examChoices','examInput','examRecBtn','examNextBtn','examResult','examWrong','examHistory'])
    assert.ok(html.includes(`id="${id}"`), id);
  for (const v of ['dictation','vocab','pron']) assert.ok(html.includes(`value="${v}"`), v);
  assert.ok(app.includes('ps-exams'));
  assert.ok(app.includes('exam-hide')); // 받아쓰기 중 문장 가림
});

t('STT duplication fix wired in main + exam', () => {
  // append-per-event pattern is gone everywhere
  assert.ok(!/\+= e\.results/.test(app), 'no final append');
  assert.ok(!app.includes('sttFinal +='), 'main append gone');
  assert.ok(!app.includes('examTranscript'), 'exam append gone');
  // both flows rebuild via accumulator + archive before restart
  assert.ok(app.includes('const sttAcc = L.createTranscriptAccumulator()'));
  assert.ok(app.includes('const examAcc = L.createTranscriptAccumulator()'));
  assert.ok(app.includes('sttAcc.update(e.results)'));
  assert.ok(app.includes('examAcc.update(e.results)'));
  assert.ok(app.includes('sttAcc.beginSession()'));
  assert.ok(app.includes('examAcc.beginSession()'));
  // generation guards on stale callbacks
  assert.ok(app.includes('gen !== sttGen'));
  assert.ok(app.includes('gen !== examGen'));
});
t('pron exam state machine guards', () => {
  assert.ok(app.includes("examRecState === 'stopping'"));   // 중복 클릭 무시
  assert.ok(app.includes('examStopRequested'));              // 침묵 종료 시 채점 안 함
  assert.ok(app.includes('examFatalError'));                 // 권한 오류 시 재시도
  assert.ok(app.includes('examAcc.displayText()'));          // interim fallback 채점
  assert.ok(app.includes('if (exam) return;'));              // 시험 중 단축키 차단
  assert.ok(app.includes('L.applyExamScore(exam, item, score)')); // 재녹음 점수 교체
  assert.ok(html.includes('ps-tinyasr20270102'));
});
t('exam re-record after scoring wired', () => {
  assert.ok(app.includes('↻ 다시 녹음'));
  assert.ok(app.includes('L.examRecordBlockReason(exam, examRecState)'));
  assert.ok(app.includes('exam.retrying = !!exam.answered'));
  assert.ok(!app.includes('if (!exam || exam.answered || exam.type')); // 옛 차단 가드 제거
});
t('step 3 evaluation wired', () => {
  for (const id of ['evalBox', 'evalScore', 'evalFormula', 'evalLines', 'evalPractice'])
    assert.ok(html.includes(`id="${id}"`), id);
  assert.ok(app.includes('L.evaluateRecording({'));
  assert.ok(app.includes('function renderEval()'));
  assert.ok(app.includes('구간 반복 듣기'));        // 놓친 구간 연습 버튼
  assert.ok(app.includes('ab = p.range.slice(); setLoop(true); render();'));
  assert.ok(app.includes("speak(recAccent)"));       // A-B 반복 재생 연결
  assert.ok(app.includes("$('evalBox').hidden = true;")); // 문장 변경/재녹음 시 초기화
  assert.ok(css.includes('.eval-score'));
});
t('record start never silently no-ops', () => {
  assert.ok(app.includes('L.recordBlockReason({'));
  assert.ok(app.includes('L.examRecordBlockReason(exam, examRecState)'));
  assert.ok(!app.includes('if (recStarting) return;'));      // 옛 조용한 무시 제거
  assert.ok(app.includes('REC_START_TIMEOUT_MS'));           // 멈춘 시작 플래그 해제
  assert.ok(app.includes('late stream after timeout'));      // 늦게 온 스트림 폐기
  assert.ok(app.includes('stopExamSTT(); stopMainSTT();'));  // 남은 인식이 마이크 점유 방지
  assert.ok(app.includes('audioCtx.resume()'));              // suspended 컨텍스트 복구
  assert.ok(app.includes('L.pickRecorderMimeType('));        // mimeType 탐지
  assert.ok(app.includes('L.micErrorMessage(e && e.name)')); // 오류 이유 표시
  assert.ok(app.includes("채점을 마치지 못했어요"));          // 채점 중 버튼 고착 방지
  assert.ok(app.includes('tryStart(attempt + 1)'));          // 시험 인식 시작 재시도
  assert.ok(html.includes('ps-tinyasr20270102'));
});

t('tinyasr offline STT option', () => {
  for (const id of ['sttBrowser', 'sttTiny', 'tinyStatus'])
    assert.ok(html.includes(`id="${id}"`), id);
  assert.ok(html.includes('tinyasr.js?v=ps-tinyasr20270102'));
  assert.ok(app.includes("store.get('ps-stt-mode'"));
  assert.ok(app.includes('window.TinyASR.transcribe'));
  assert.ok(app.includes('decodeTo16k'));
  const tiny = fs.readFileSync(new URL('../tinyasr.js', import.meta.url), 'utf8');
  assert.ok(tiny.includes('en-ru-uk.tzf.gz'));
  assert.ok(tiny.includes('caches.open'));
  assert.ok(tiny.includes('tinyasr_file_new'));
});

t('tinyasr audit 20270102: exam pron uses offline mode too', () => {
  assert.ok(app.includes("if (sttMode === 'tiny')"));       // 시험 버튼 분기
  assert.ok(app.includes('startExamTiny'));
  assert.ok(app.includes('scoreExamTiny(gen, qIndex, buf)'));
  assert.ok(app.includes('L.speechSeconds(pcm, 16000)'));   // 침묵 제외 속도
  assert.ok(app.includes('examTinyRetryBuf'));              // 실패 시 재인식
  assert.ok(app.includes('stopExamCapture()'));             // 종료/다음 문제 정리
  assert.ok(html.includes('발음 시험은 2단계에서 고른 인식 방식'));
});
t('tinyasr audit 20270102: failure never hangs or silently loses recording', () => {
  const tiny = fs.readFileSync(new URL('../tinyasr.js', import.meta.url), 'utf8');
  assert.ok(tiny.includes('STALL_MS'));                      // 다운로드 멈춤 중단
  assert.ok(tiny.includes('evictCache'));                    // 깨진 캐시 삭제
  assert.ok(tiny.includes('dropStaleCaches'));               // 옛 캐시 정리
  assert.ok(tiny.includes('저장하지 못했어요'));              // 캐시 저장 실패 안내
  assert.ok(tiny.includes('killWorker'));                    // 워커 사망 시 대기 해제
  assert.ok(tiny.includes('transcribeTimeoutMs'));           // 인식 시간 제한
  assert.ok(html.includes('id="tinyRetryBtn"'));             // 재인식 버튼
  assert.ok(app.includes('runTinyTranscribe(forKey, forAccent)'));
  assert.ok(app.includes('tinyGen'));                        // 옛 결과 폐기
  assert.ok(app.includes('L.tinyErrorInfo(err)'));
  // 실패 문구가 브라우저 모드 전환에 덮이지 않음
  assert.ok(app.includes("setSttMode('browser', info.message)"));
  assert.ok(!app.includes("브라우저 인식으로 바꿨어요.';\n        setSttMode('browser');"));
});
t('tinyasr audit 20270102: toggle state visible + locked while busy', () => {
  assert.ok(html.includes('id="sttTiny" class="seg" aria-pressed="false"'));
  assert.ok(app.includes("setAttribute('aria-pressed'"));
  assert.ok(app.includes("$('sttBrowser').disabled = live"));
  assert.ok(app.includes('sttToggleBlocked()'));
  assert.ok(css.includes('@media(max-height:500px)'));       // 폰 가로
  assert.ok(css.includes('#examRecBtn{min-height:60px'));
});
console.log(n + ' ui tests passed');
