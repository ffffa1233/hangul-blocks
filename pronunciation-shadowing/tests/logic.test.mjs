import { createRequire } from 'node:module';
import fs from 'node:fs';
import assert from 'node:assert';
const require = createRequire(import.meta.url);
const L = require('../logic.js');
const D = require('../data.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('wpm', () => {
  assert.equal(L.wpm(150, 60), 150);
  assert.equal(L.wpm(15, 6), 150);
  assert.equal(L.wpm(10, 0), 0);
  assert.equal(L.wpmDiff(165, 150), 15);
});
t('diff', () => {
  const d = L.wordDiff('a bottle of water', 'a bottle water');
  assert.deepEqual(d.map(x => x.type), ['same', 'same', 'miss', 'same']);
  assert.equal(L.accuracy('a bottle of water', 'a bottle of water'), 100);
  assert.equal(L.accuracy('a bottle of water', 'a bottle water'), 75);
  assert.equal(L.wordDiff('hello', 'hello world')[1].type, 'extra');
});
t('trap tagging', () => {
  const tags = L.trapTags('Could I have water and a schedule?', D.TRAPS).map(x => x.word);
  assert.deepEqual(tags.sort(), ['schedule', 'water']);
  D.TRAPS.forEach(x => { assert.ok(x.us && x.uk && x.note, x.word); });
});
t('bank counts', () => {
  for (const c of ['review', 'standup', 'trap', 'daily'])
    assert.ok(D.SENTENCES.filter(s => s.category === c).length >= 20, c);
  assert.ok(D.SENTENCES.length >= 80);
  assert.equal(new Set(D.SENTENCES.map(s => s.id)).size, D.SENTENCES.length);
});
t('sanitize', () => {
  assert.deepEqual(L.sanitizeAttempts('broken'), []);
  assert.deepEqual(L.sanitizeAttempts([null, { sentence: 'hi', wpm: 'x', mode: 'xx' }]),
    [{ date: '', mode: 'en-US', sentence: 'hi', wpm: 0, accuracy: null, memo: '' }]);
  const c = L.sanitizeCustom([{ id: 'a', text: '  hi ' }, { text: '' }, 3]);
  assert.deepEqual(c, [{ id: 'a', text: 'hi', ko: '', keywords: [], category: 'custom' }]);
  assert.equal(L.clampRate(2), 1.3); assert.equal(L.clampRate(0.1), 0.6); assert.equal(L.clampRate('x'), 1);
});

// ---- regression: audit fixes ----
t('normWord apostrophes and numbers', () => {
  assert.equal(L.normWord("don't"), L.normWord('dont'));
  assert.equal(L.normWord('don’t'), 'dont');
  assert.equal(L.accuracy("I don't know", 'I dont know'), 100);
  assert.equal(L.normWord('thirty'), L.normWord('30'));
  assert.equal(L.accuracy('thirty minutes', '30 minutes'), 100);
});
t('sanitizeCustom unique ids', () => {
  const c = L.sanitizeCustom([
    { id: 'same', text: 'one' }, { id: 'same', text: 'two' },
    { text: 'three' }, { id: 'same', text: 'four' }]);
  assert.equal(new Set(c.map(x => x.id)).size, 4);
  const afterDelete = c.filter(x => x.id !== c[1].id);
  assert.equal(afterDelete.length, 3); // deleting one never deletes another
  assert.equal(L.sanitizeCustom([{ id: 'keep', text: 'x' }])[0].id, 'keep');
});
t('uniqueId avoids collisions', () => {
  const ids = ['c1', 'c1-1', 'c2'];
  const id = L.uniqueId(ids, 'c1');
  assert.ok(!ids.includes(id));
  assert.equal(L.uniqueId(ids, 'fresh'), 'fresh');
});
t('clampTargetWpm 60-300', () => {
  assert.equal(L.clampTargetWpm(-50), 60);
  assert.equal(L.clampTargetWpm(9999), 300);
  assert.equal(L.clampTargetWpm(150), 150);
  assert.equal(L.clampTargetWpm('x'), 150);
  assert.equal(L.clampTargetWpm(0), 60);
  assert.equal(L.clampTargetWpm(''), 150);
});
t('rangeText A-only and A-B', () => {
  assert.equal(L.rangeText('a b c d', []), 'a b c d');
  assert.equal(L.rangeText('a b c d', [2]), 'c d');
  assert.equal(L.rangeText('a b c d', [3, 1]), 'b c d');
});
t('voiceKey separates same-name voices', () => {
  assert.notEqual(L.voiceKey('Alex', 'en-US'), L.voiceKey('Alex', 'en-GB'));
  assert.equal(L.voiceKey('Alex', 'en-US'), L.voiceKey('Alex', 'en-US'));
});
t('pitchFrameStep caps frames', () => {
  assert.equal(L.pitchFrameStep(100, 400), 1);
  assert.equal(L.pitchFrameStep(400, 400), 1);
  const step = L.pitchFrameStep(100000, 400);
  assert.ok(Math.ceil(100000 / step) <= 400, 'frames ' + Math.ceil(100000 / step));
});
t('canSaveAttempt needs recording or accuracy', () => {
  assert.equal(L.canSaveAttempt(false, null), false);
  assert.equal(L.canSaveAttempt(true, null), true);
  assert.equal(L.canSaveAttempt(false, 80), true);
  assert.equal(L.canSaveAttempt(false, 0), true);
});
t('source guards (DOM behaviour)', () => {
  const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  // attempts rendered with textContent, not innerHTML interpolation
  assert.ok(!/li\.innerHTML\s*=.*a\.(sentence|memo)/.test(app));
  assert.ok(app.includes('document.createTextNode(a.sentence)'));
  // recording/accuracy bound to sentence
  assert.ok(app.includes('recFor !== sentenceKey()'));
  assert.ok(app.includes('accFor === key'));
  assert.ok(app.includes('resetAttemptState()'));
  // recording start guard + stream cleanup on recorder failure
  assert.ok(!app.includes('if (recStarting) return;'));
  assert.ok((app.match(/getTracks\(\)\.forEach\(t => t\.stop\(\)\)/g) || []).length >= 3);
  // keyboard repeat/modifiers ignored
  assert.ok(app.includes('e.repeat || e.ctrlKey || e.metaKey || e.altKey'));
  // TTS generation token + A-only range + loop scope wording
  assert.ok(app.includes('token !== speakToken'));
  assert.ok(app.includes('L.rangeText(sentence.text, range)'));
  assert.ok(html.includes('전체 문장'));
  // fallback device voices keyed by name+lang
  assert.ok(app.includes('L.voiceKey(v.name, v.lang)'));
  // reusable Audio elements: my recording + built-in voice, no per-play leaks
  assert.ok(app.includes('const mineAudio = new Audio()'));
  assert.ok(app.includes('const voiceAudio = new Audio()'));
  assert.equal((app.match(/new Audio\(/g) || []).length, 2);
  // STT single-instance guard
  assert.ok(app.includes('stt.abort()')); // stale recognition never overlaps a new one
  // WPM clamp + save guard + pitch cap
  assert.ok(app.includes('L.clampTargetWpm'));
  assert.ok(app.includes('L.canSaveAttempt'));
  assert.ok(app.includes('L.pitchFrameStep(totalFrames, 400)'));
  // custom Enter + unique id
  assert.ok(app.includes("e.key === 'Enter'"));
  assert.ok(app.includes('L.uniqueId(custom.map'));
  // accurate STT privacy wording + bumped asset version
  assert.ok(html.includes('인식 서버로 전송될 수 있습니다'));
  assert.ok(!html.includes('모든 처리는 브라우저 안에서만'));
  assert.ok(html.includes('ps-accent20270102'));
});


t('translations and key words on every bank sentence', () => {
  for (const s of D.SENTENCES) {
    assert.ok(s.ko && /[가-힣]/.test(s.ko), s.id + ' ko');
    assert.ok(Array.isArray(s.keywords) && s.keywords.length >= 2, s.id + ' keywords');
    for (const k of s.keywords) assert.ok(k.word && k.meaning, s.id + ' ' + k.word);
  }
});
t('search filter across en/ko/keywords', () => {
  assert.ok(L.filterSentences(D.SENTENCES, 'watchdog').length >= 1);
  assert.ok(L.filterSentences(D.SENTENCES, '워치독').length >= 1);
  assert.ok(L.filterSentences(D.SENTENCES, 'latency').length >= 1);
  assert.equal(L.filterSentences(D.SENTENCES, '').length, D.SENTENCES.length);
  assert.equal(L.filterSentences(D.SENTENCES, 'zzzznope').length, 0);
});
t('exam helpers', () => {
  const items = L.pickExam(D.SENTENCES, 10, () => 0.5);
  assert.equal(items.length, 10);
  assert.equal(new Set(items.map(x => x.id)).size, 10);
  const q = L.vocabChoices(D.SENTENCES[0], D.SENTENCES, () => 0.1);
  assert.equal(q.choices.length, 4);
  assert.ok(q.choices.includes(q.answer));
  assert.equal(new Set(q.choices).size, 4);
  assert.equal(L.pronScore(100, 150, 150), 100);
  assert.ok(L.pronScore(50, 300, 150) < 50);
  assert.deepEqual(L.sanitizeExams('x'), []);
  assert.equal(L.sanitizeExams([{ type: 'vocab', count: 5, score: 80, wrong: ['a'] }])[0].score, 80);
  const c = L.sanitizeCustom([{ text: 'hi there', ko: '안녕', keywords: [{ word: 'hi', meaning: '안녕' }] }]);
  assert.equal(c[0].ko, '안녕'); assert.equal(c[0].keywords[0].word, 'hi');
});

// ---- regression: STT transcript infinite duplication ----
const R = (transcript, isFinal) => ({ isFinal, 0: { transcript } });
t('accumulator: same final re-emitted (resultIndex=0) never duplicates', () => {
  const a = L.createTranscriptAccumulator();
  let snap;
  for (let i = 0; i < 20; i++)
    snap = a.update([R('hello world', true), R('this is a test', false)]);
  assert.equal(snap.final, 'hello world');
  assert.equal(snap.display, 'hello world this is a test');
});
t('accumulator: cumulative final segments merge, not append', () => {
  const a = L.createTranscriptAccumulator();
  assert.equal(a.update([R('the server', true)]).final, 'the server');
  assert.equal(a.update([R('the server', true), R('the server is down', true)]).final,
    'the server is down');
  // distinct segments still join
  const b = L.createTranscriptAccumulator();
  assert.equal(b.update([R('first part', true), R('second part', true)]).final,
    'first part second part');
});
t('accumulator: interim separated, interim containing final not doubled', () => {
  const a = L.createTranscriptAccumulator();
  let snap = a.update([R('the quick brown', true), R('the quick brown fox', false)]);
  assert.equal(snap.final, 'the quick brown');
  assert.equal(snap.display, 'the quick brown fox');
  // interim grows over many events: display replaces, never appends
  for (const w of ['the quick brown fox jumps', 'the quick brown fox jumps over'])
    snap = a.update([R('the quick brown', true), R(w, false)]);
  assert.equal(snap.display, 'the quick brown fox jumps over');
  // final catches up: interim cleared by browser
  snap = a.update([R('the quick brown fox jumps over', true)]);
  assert.equal(snap.final, 'the quick brown fox jumps over');
  assert.equal(snap.display, snap.final);
});
t('accumulator: auto-restart re-emitted phrase not duplicated', () => {
  const a = L.createTranscriptAccumulator();
  a.update([R('we need to rollback the deploy', true)]);
  a.beginSession(); // recognition auto-restarted after silence
  let snap = a.update([R('we need to rollback the deploy', true), R('right now', false)]);
  assert.equal(snap.display, 'we need to rollback the deploy right now');
  snap = a.update([R('we need to rollback the deploy right now please', true)]);
  assert.equal(snap.final, 'we need to rollback the deploy right now please');
  // genuinely new speech after restart still appends
  a.beginSession();
  snap = a.update([R('then check the logs', true)]);
  assert.equal(snap.final, 'we need to rollback the deploy right now please then check the logs');
});
t('mergeTranscript overlap and cap', () => {
  assert.equal(L.mergeTranscript('hello world', 'hello world'), 'hello world');
  assert.equal(L.mergeTranscript('hello brave world', 'brave world again today'), 'hello brave world again today');
  // addition containing all of base = cumulative result, replaces it
  assert.equal(L.mergeTranscript('very', 'very good'), 'very good');
  assert.equal(L.mergeTranscript('', 'hi there'), 'hi there');
  assert.equal(L.mergeTranscript('hi there', ''), 'hi there');
  const long = Array.from({ length: 1000 }, (_, i) => 'w' + i).join(' ');
  assert.ok(L.mergeTranscript('', long).split(' ').length <= 400);
});
t('exam retry: scored -> re-record replaces score, no double count', () => {
  const item = { id: 'x1', text: 'Water is better.' };
  const exam = { type: 'pron', i: 0, scores: [], wrong: [], answered: false };
  assert.equal(L.canExamRecord(exam, 'idle'), true);
  assert.equal(L.applyExamScore(exam, item, 50), 'recorded');
  assert.deepEqual(exam.scores, [50]); assert.equal(exam.wrong.length, 1);
  // scored state must still allow recording again (the reported bug)
  assert.equal(L.canExamRecord(exam, 'idle'), true);
  assert.equal(L.canExamRecord(exam, 'stopping'), false);
  assert.equal(L.applyExamScore(exam, item, 95), 'replaced');
  assert.deepEqual(exam.scores, [95]); assert.equal(exam.wrong.length, 0);
  // retry that gets worse replaces too and re-adds to wrong list once
  assert.equal(L.applyExamScore(exam, item, 40), 'replaced');
  assert.deepEqual(exam.scores, [40]); assert.equal(exam.wrong.length, 1);
  // next question records normally
  exam.i = 1; exam.answered = false;
  assert.equal(L.applyExamScore(exam, { id: 'x2' }, 100), 'recorded');
  assert.deepEqual(exam.scores, [40, 100]);
});
t('evaluateRecording: score, grade, missed/extra, traps, advice', () => {
  const traps = [
    { word: 'water', us: '/w/', uk: '/w2/', note: 'flap' },
    { word: 'schedule', us: '/s/', uk: '/sh/', note: '셰줄' }
  ];
  const ev = L.evaluateRecording({
    original: 'Please check the water schedule today',
    transcript: 'please check the water today please',
    actualWpm: 150, targetWpm: 150, traps
  });
  assert.equal(ev.accuracy, 83);              // 5/6
  assert.equal(ev.matched, 5); assert.equal(ev.total, 6);
  assert.deepEqual(ev.missed, [{ word: 'schedule', index: 4 }]);
  assert.deepEqual(ev.extra, ['please']);
  assert.equal(ev.speedScore, 100);
  assert.equal(ev.score, Math.round(83 * 0.7 + 100 * 0.3)); // 88
  assert.equal(ev.grade.grade, 'B');
  assert.ok(ev.formula.includes('70%') && ev.formula.includes('30%'));
  const water = ev.traps.find(x => x.word === 'water');
  const sched = ev.traps.find(x => x.word === 'schedule');
  assert.equal(water.heard, true); assert.equal(sched.heard, false);
  assert.equal(sched.index, 4);
  // practice range: missed word +- 1 context word, for A-B loop
  assert.deepEqual(ev.practice, [{ words: ['schedule'], range: [3, 5] }]);
  assert.ok(ev.advice.some(a => a.includes("'schedule'")));
  assert.ok(ev.advice.some(a => a.includes('함정 단어')));
  assert.ok(ev.advice.some(a => a.includes('비슷해요')));
});
t('evaluateRecording: speed verdicts and advice', () => {
  const base = { original: 'one two three', transcript: 'one two three', targetWpm: 150 };
  const fast = L.evaluateRecording({ ...base, actualWpm: 210 });
  assert.equal(fast.speedVerdict, 'fast'); assert.equal(fast.wpmDelta, 60);
  assert.ok(fast.advice.some(a => a.includes('60 WPM 빨라요')));
  const slow = L.evaluateRecording({ ...base, actualWpm: 90 });
  assert.equal(slow.speedVerdict, 'slow');
  assert.ok(slow.advice.some(a => a.includes('60 WPM 느려요')));
  const ok = L.evaluateRecording({ ...base, actualWpm: 160 });
  assert.equal(ok.speedVerdict, 'ok');
  assert.equal(ok.score, L.pronScore(100, 160, 150)); // 시험과 같은 공식
  assert.equal(ok.grade.grade, 'A');
  assert.deepEqual(ok.practice, []);
});
t('evaluateRecording: no transcript / no wpm fallbacks', () => {
  const noStt = L.evaluateRecording({
    original: 'hello water', transcript: '', actualWpm: 140, targetWpm: 150,
    traps: [{ word: 'water', us: '/w/', uk: '/w2/', note: 'flap' }]
  });
  assert.equal(noStt.score, null); assert.equal(noStt.grade, null);
  assert.equal(noStt.accuracy, null);
  assert.equal(noStt.traps[0].heard, false);
  assert.ok(noStt.advice[0].includes('인식된 말이 없어요'));
  const noWpm = L.evaluateRecording({
    original: 'hello world', transcript: 'hello world', actualWpm: 0, targetWpm: 150
  });
  assert.equal(noWpm.score, 100);             // 일치율만으로 계산, 공식에 명시
  assert.ok(noWpm.formula.includes('속도 점수를 뺐어요'));
  assert.equal(noWpm.speedVerdict, 'no-data');
});
t('evaluateRecording: nearby missed words group into one practice range', () => {
  const ev = L.evaluateRecording({
    original: 'a b c d e f g', transcript: 'a d g', actualWpm: 150, targetWpm: 150
  });
  assert.deepEqual(ev.missed.map(m => m.index), [1, 2, 4, 5]);
  assert.equal(ev.practice.length, 1);        // 간격 2 이내면 한 구간
  assert.deepEqual(ev.practice[0].range, [0, 6]);
  assert.equal(L.gradeOf(90).grade, 'A'); assert.equal(L.gradeOf(49).grade, 'E');
  assert.equal(L.speedScore(150, 150), 100); assert.equal(L.speedScore(0, 150), null);
});
t('recordBlockReason: every blocked tap explains itself', () => {
  assert.equal(L.recordBlockReason({ recording: true, exam: true, starting: true, supported: false }), null); // tap=stop
  assert.ok(L.recordBlockReason({ exam: true, supported: true }).includes('시험 중'));
  assert.ok(L.recordBlockReason({ starting: true, supported: true }).includes('마이크를 여는 중'));
  assert.ok(L.recordBlockReason({ supported: false }).includes('HTTPS'));
  assert.equal(L.recordBlockReason({ supported: true }), null);
  assert.ok(L.examRecordBlockReason(null, 'idle').includes('시험'));
  assert.ok(L.examRecordBlockReason({ type: 'vocab' }, 'idle').includes('녹음 시험이 아니'));
  assert.ok(L.examRecordBlockReason({ type: 'pron' }, 'stopping').includes('채점 중'));
  assert.equal(L.examRecordBlockReason({ type: 'pron' }, 'idle'), null);
  assert.equal(L.examRecordBlockReason({ type: 'pron' }, 'listening'), null);
});
t('stuck starting flag times out; mic errors are explained', () => {
  assert.equal(L.isStuckStarting(1000, 1000 + 14999, 15000), false);
  assert.equal(L.isStuckStarting(1000, 1000 + 15000, 15000), true);
  assert.equal(L.isStuckStarting(0, 999999, 15000), false);
  assert.ok(L.micErrorMessage('NotAllowedError').includes('권한'));
  assert.ok(L.micErrorMessage('NotReadableError').includes('다른 앱'));
  assert.ok(L.micErrorMessage('NotFoundError').includes('마이크'));
  assert.ok(L.micErrorMessage('WeirdError').includes('WeirdError')); // unknown still named
  assert.ok(L.micErrorMessage('').length > 0);
});
t('pickRecorderMimeType probes support instead of assuming', () => {
  assert.equal(L.pickRecorderMimeType(t => t === 'audio/mp4'), 'audio/mp4'); // Safari
  assert.equal(L.pickRecorderMimeType(t => t.startsWith('audio/webm')), 'audio/webm;codecs=opus'); // Android
  assert.equal(L.pickRecorderMimeType(() => false), ''); // browser chooses
  assert.equal(L.pickRecorderMimeType(null), '');
  assert.equal(L.pickRecorderMimeType(() => { throw new Error('x'); }), '');
});
t('tinyErrorInfo: failure kinds get plain guidance + fallback policy', () => {
  const mk = kind => Object.assign(new Error('x'), { kind });
  assert.equal(L.tinyErrorInfo(mk('unsupported')).fallback, true);
  assert.equal(L.tinyErrorInfo(mk('download')).fallback, false);
  assert.ok(L.tinyErrorInfo(mk('download')).message.includes('다시 시도'));
  assert.ok(L.tinyErrorInfo(mk('stall')).message.includes('멈춰'));
  assert.ok(L.tinyErrorInfo(mk('timeout')).message.includes('녹음은 남아'));
  assert.ok(L.tinyErrorInfo(mk('corrupt')).message.includes('지웠어요'));
  assert.ok(L.tinyErrorInfo(mk('worker')).message.includes('다시 인식'));
  assert.ok(L.tinyErrorInfo(new Error('Failed to fetch')).kind === 'download');
  assert.ok(L.tinyErrorInfo(null).message.length > 0);
});
t('transcribeTimeoutMs scales with audio, never zero', () => {
  assert.equal(L.transcribeTimeoutMs(0, 16000), 60000);
  assert.equal(L.transcribeTimeoutMs(16000 * 10, 16000), 110000);
  assert.ok(L.transcribeTimeoutMs(16000 * 60, 16000) > L.transcribeTimeoutMs(16000, 16000));
});
t('isStaleTinyCache only matches old tinyasr caches', () => {
  assert.equal(L.isStaleTinyCache('tinyasr-en-v0', 'tinyasr-en-v1'), true);
  assert.equal(L.isStaleTinyCache('tinyasr-en-v1', 'tinyasr-en-v1'), false);
  assert.equal(L.isStaleTinyCache('other-app', 'tinyasr-en-v1'), false);
  assert.equal(L.isStaleTinyCache(null, 'tinyasr-en-v1'), false);
});
t('speechSeconds trims silence, silent recording is 0', () => {
  const sr = 16000, pcm = new Float32Array(sr * 4); // 4s, speech 1s..3s
  for (let i = sr; i < sr * 3; i++) pcm[i] = 0.2 * Math.sin(i / 10);
  const s = L.speechSeconds(pcm, sr);
  assert.ok(s > 1.8 && s < 2.2, String(s));
  assert.equal(L.speechSeconds(new Float32Array(sr), sr), 0);
  assert.equal(L.speechSeconds(null, sr), 0);
  assert.equal(L.speechSeconds(new Float32Array(0), sr), 0);
});
t('empty transcript diff/eval does not break', () => {
  assert.deepEqual(L.wordDiff('hello world', '').map(d => d.type), ['miss', 'miss']);
  assert.equal(L.accuracy('hello world', ''), 0);
  const ev = L.evaluateRecording({ original: 'hello world', transcript: '', actualWpm: 0, targetWpm: 150, traps: [] });
  assert.equal(ev.hasTranscript, false);
  assert.equal(ev.score, null);
});

t('voiceAccent: lang 표기 흔들림과 이름 힌트 구분', () => {
  assert.equal(L.voiceAccent({ name: 'Google UK English Female', lang: 'en-GB' }), 'en-GB');
  assert.equal(L.voiceAccent({ name: 'English (United Kingdom)', lang: 'en_GB' }), 'en-GB');
  assert.equal(L.voiceAccent({ name: 'British Voice', lang: 'en-uk' }), 'en-GB');
  assert.equal(L.voiceAccent({ name: 'Google US English', lang: 'en-US' }), 'en-US');
  assert.equal(L.voiceAccent({ name: 'Google UK English Male', lang: 'en' }), 'en-GB');
  assert.equal(L.voiceAccent({ name: 'Daniel', lang: 'en' }), 'en-GB');
  assert.equal(L.voiceAccent({ name: 'Samantha', lang: 'en' }), 'en-US');
  assert.equal(L.voiceAccent({ name: 'Karen', lang: 'en-AU' }), 'en-other');
  assert.equal(L.voiceAccent({ name: 'Yuna', lang: 'ko-KR' }), null);
  assert.equal(L.normalizeVoiceLang('en_GB'), 'en-gb');
});
t('pickVoice: 영국식 없으면 미국식을 몰래 대체하지 않음 (같게 들리던 버그)', () => {
  const usOnly = [
    { name: 'Google US English', lang: 'en-US' },
    { name: 'Microsoft Aria Online (Natural) - English (United States)', lang: 'en-US' },
    { name: 'Yuna', lang: 'ko-KR' }
  ];
  const uk = L.pickVoice(usOnly, 'en-GB', '');
  assert.equal(uk.voice, null);          // 강제 지정 없음 -> lang 요청만
  assert.equal(uk.missing, true);
  const us = L.pickVoice(usOnly, 'en-US', '');
  assert.equal(us.exact, true);
  assert.notEqual(us.voice, uk.voice);
  const st = L.voiceStatus(usOnly, '', '');
  assert.deepEqual(st.missing, ['en-GB']);
  assert.equal(st.sameVoice, false);
});
t('pickVoice: 둘 다 있으면 서로 다른 음성, 대체 선택은 exact=false로 표시', () => {
  const both = [
    { name: 'Google US English', lang: 'en-US' },
    { name: 'Google UK English Female', lang: 'en-GB' },
    { name: 'Karen', lang: 'en-AU' }
  ];
  const st = L.voiceStatus(both, '', '');
  assert.equal(st.us.voice.name, 'Google US English');
  assert.equal(st.uk.voice.name, 'Google UK English Female');
  assert.equal(st.sameVoice, false);
  assert.deepEqual(st.missing, []);
  // 사용자가 UK에 미국식 음성을 직접 고르면 존중하되 대체임을 표시
  const sub = L.pickVoice(both, 'en-GB', L.voiceKey('Google US English', 'en-US'));
  assert.equal(sub.voice.name, 'Google US English');
  assert.equal(sub.exact, false);
  const same = L.voiceStatus(both, '', L.voiceKey('Google US English', 'en-US'));
  assert.equal(same.sameVoice, true);
  // 자동(기기 기본)은 음성을 강제하지 않음
  const auto = L.pickVoice(both, 'en-GB', 'auto');
  assert.equal(auto.voice, null); assert.equal(auto.missing, false);
});
t('pickVoice: novelty 음성이 기본값이 되지 않음', () => {
  const mac = [
    { name: 'Albert', lang: 'en-US' },
    { name: 'Bad News', lang: 'en-US' },
    { name: 'Samantha', lang: 'en-US' },
    { name: 'Daniel', lang: 'en-GB' }
  ];
  assert.equal(L.pickVoice(mac, 'en-US', '').voice.name, 'Samantha');
  assert.equal(L.pickVoice(mac, 'en-GB', '').voice.name, 'Daniel');
});

t('clipSlice: 전체/A부터/A-B 구간과 여유', () => {
  const clip = { d: 10, w: [0, 0.25, 0.5, 0.75] };
  assert.deepEqual(L.clipSlice(clip, []), { start: 0, end: 10 });
  const fromA = L.clipSlice(clip, [2]);
  assert.ok(Math.abs(fromA.start - 4.92) < 1e-9 && fromA.end === 10);
  const abSlice = L.clipSlice(clip, [1, 2]);
  assert.ok(Math.abs(abSlice.start - 2.42) < 1e-9);
  assert.ok(Math.abs(abSlice.end - 7.68) < 1e-9);
  // 순서가 뒤집혀도, 범위를 벗어나도 안전
  assert.deepEqual(L.clipSlice(clip, [2, 1]), abSlice);
  const clamped = L.clipSlice(clip, [0, 99]);
  assert.equal(clamped.start, 0); assert.equal(clamped.end, 10);
  assert.deepEqual(L.clipSlice(null, [1]), { start: 0, end: 0 });
  assert.deepEqual(L.clipSlice({ d: 5, w: [] }, [1]), { start: 0, end: 5 });
});
t('chunkText/onlineTtsUrl: 내 문장 온라인 음성', () => {
  assert.deepEqual(L.chunkText('Hello world.'), ['Hello world.']);
  const long = Array.from({ length: 60 }, (_, i) => 'word' + i).join(' ');
  const chunks = L.chunkText(long, 180);
  assert.ok(chunks.length > 1 && chunks.every(c => c.length <= 180));
  assert.equal(chunks.join(' '), long);
  assert.deepEqual(L.chunkText(''), []);
  assert.ok(L.onlineTtsUrl('a b&c', 'en-GB').includes('tl=en-GB'));
  assert.ok(L.onlineTtsUrl('a b&c', 'en-GB').includes('q=a%20b%26c'));
  assert.ok(L.onlineTtsUrl('hi', 'en-US').includes('tl=en-US'));
});

t('accentCheckpoints: 함정·r·t·모음 체크포인트 선별', () => {
  const cps = L.accentCheckpoints(
    'Could I have a bottle of water and a better schedule for tomorrow?', D.TRAPS);
  const words = cps.map(c => c.word);
  assert.ok(words.includes('water') && words.includes('schedule'));
  assert.ok(cps.length <= 5);
  assert.ok(cps.every(c => c.us && c.uk && c.note && c.label));
  // 문장 순서 유지
  assert.deepEqual(cps.map(c => c.index), [...cps.map(c => c.index)].sort((a, b) => a - b));
  const rhotic = L.accentCheckpoints('Please turn off the computer and put the router back.', D.TRAPS);
  assert.ok(rhotic.some(c => c.kind === 'rhotic' || c.kind === 'flap'));
  // 체크포인트 없는 문장도 빈 배열로 안전
  assert.deepEqual(L.accentCheckpoints('Let us go now.', D.TRAPS), []);
  // 은행 전체: 대부분 문장에 체크포인트가 있다
  const withCp = D.SENTENCES.filter(s => L.accentCheckpoints(s.text, D.TRAPS).length);
  assert.ok(withCp.length >= 70, 'withCp=' + withCp.length);
});
t('accentEvaluate: 같은 소리는 그쪽, 반대 소리는 반대쪽', () => {
  // 합성 신호: 주파수가 다른 두 "기준"과 각각 같은 사용자 신호
  const tone = (f0, f1, sec) => {
    const sr = 16000, x = new Float32Array(sr * sec);
    for (let i = 0; i < x.length; i++) {
      const f = f0 + (f1 - f0) * i / x.length;
      x[i] = 0.3 * Math.sin(2 * Math.PI * f * i / sr) +
             0.15 * Math.sin(4 * Math.PI * f * i / sr);
    }
    return x;
  };
  const uk = L.melFeatures(tone(300, 500, 2), 16000);
  const us = L.melFeatures(tone(700, 900, 2), 16000);
  assert.ok(uk && us && uk.n > 100);
  const fracs = [0, 0.5];
  const asUk = L.accentEvaluate({ user: L.melFeatures(tone(300, 500, 2), 16000),
    uk, us, ukFracs: fracs, usFracs: fracs, text: 'water schedule', traps: D.TRAPS, target: 'en-GB' });
  assert.equal(asUk.verdict, 'uk');
  assert.ok(asUk.score > 80, 'score=' + asUk.score);
  const asUs = L.accentEvaluate({ user: L.melFeatures(tone(700, 900, 2), 16000),
    uk, us, ukFracs: fracs, usFracs: fracs, text: 'water schedule', traps: D.TRAPS, target: 'en-GB' });
  assert.equal(asUs.verdict, 'us');
  assert.ok(asUs.score < 30, 'score=' + asUs.score);
  // 미국식 목표면 점수가 대칭으로 뒤집힌다
  const asUsTarget = L.accentEvaluate({ user: L.melFeatures(tone(700, 900, 2), 16000),
    uk, us, ukFracs: fracs, usFracs: fracs, text: 'water schedule', traps: D.TRAPS, target: 'en-US' });
  assert.ok(asUsTarget.score > 80);
  // 너무 짧으면 특징 없음 -> 판정 불가
  assert.equal(L.melFeatures(new Float32Array(1000), 16000), null);
  assert.equal(L.accentEvaluate({ user: null, uk, us }), null);
  assert.equal(L.dtwDistance(uk, uk), 0);
});

console.log(n + ' tests passed');
