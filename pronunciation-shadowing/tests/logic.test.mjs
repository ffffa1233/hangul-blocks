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
  assert.ok(app.includes('if (recStarting) return'));
  assert.ok((app.match(/getTracks\(\)\.forEach\(t => t\.stop\(\)\)/g) || []).length >= 3);
  // keyboard repeat/modifiers ignored
  assert.ok(app.includes('e.repeat || e.ctrlKey || e.metaKey || e.altKey'));
  // TTS generation token + A-only range + loop scope wording
  assert.ok(app.includes('token !== speakToken'));
  assert.ok(app.includes('L.rangeText(cur.text, ab)'));
  assert.ok(html.includes('전체 문장'));
  // voices keyed by name+lang, banner cleared when covered
  assert.ok(app.includes('L.voiceKey(v.name, v.lang)'));
  assert.ok(app.includes("bannerKind === 'voice'"));
  // single reusable Audio for my recording
  assert.ok(app.includes('const mineAudio = new Audio()'));
  assert.equal((app.match(/new Audio\(/g) || []).length, 1);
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
  assert.ok(html.includes('ps-examretry20261218'));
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
console.log(n + ' tests passed');
