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
  for (const c of ['review', 'standup', 'trap'])
    assert.ok(D.SENTENCES.filter(s => s.category === c).length >= 6, c);
  assert.equal(new Set(D.SENTENCES.map(s => s.id)).size, D.SENTENCES.length);
});
t('sanitize', () => {
  assert.deepEqual(L.sanitizeAttempts('broken'), []);
  assert.deepEqual(L.sanitizeAttempts([null, { sentence: 'hi', wpm: 'x', mode: 'xx' }]),
    [{ date: '', mode: 'en-US', sentence: 'hi', wpm: 0, accuracy: null, memo: '' }]);
  const c = L.sanitizeCustom([{ id: 'a', text: '  hi ' }, { text: '' }, 3]);
  assert.deepEqual(c, [{ id: 'a', text: 'hi', category: 'custom' }]);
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
  assert.ok(html.includes('ps-ui20261218b'));
});

console.log(n + ' tests passed');
