import { createRequire } from 'node:module';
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
console.log(n + ' tests passed');
