import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../logic.js');
let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

/* 번호판 */
ok(L.KEYS.length === 12, '12 keys');
ok(L.KEYS.join('') === '123456789*0#', 'key order');
for (const k of L.KEYS) {
  ok(Array.isArray(L.DTMF[k]) && L.DTMF[k].length === 2, 'dtmf pair ' + k);
}
ok(L.DTMF['1'][0] === 697 && L.DTMF['1'][1] === 1209, 'dtmf 1');
ok(L.DTMF['0'][0] === 941 && L.DTMF['0'][1] === 1336, 'dtmf 0');

/* 누르기/지우기 */
ok(L.appendDigit('', '1') === '1', 'append');
ok(L.appendDigit('12', '*') === '12*', 'append star');
ok(L.appendDigit('12', 'a') === '12', 'reject non-key');
ok(L.appendDigit('1'.repeat(L.MAX_DIGITS), '2').length === L.MAX_DIGITS, 'max digits');
ok(L.deleteDigit('123') === '12', 'delete one');
ok(L.deleteDigit('') === '', 'delete empty');
ok(L.clearNumber() === '', 'clear all');

/* 표시 */
ok(L.formatNumber('') === '', 'format empty');
ok(L.formatNumber('1234') === '1234', 'format 4');
ok(L.formatNumber('01012345678') === '0101-2345-678', 'format groups');
ok(L.formatNumber('123456789') === '1234-5678-9', 'format 9');
ok(JSON.stringify(L.digitCards('120')) === JSON.stringify(['1','2','0']), 'digit cards');
ok(L.canCall('') === false, 'cannot call empty');
ok(L.canCall('1') === true, 'can call one digit');

/* 상태 기계 */
ok(L.canTransition('idle', 'ringing'), 'idle->ringing');
ok(L.canTransition('ringing', 'ended'), 'ringing->ended');
ok(L.canTransition('ringing', 'idle'), 'ringing->idle hangup');
ok(L.canTransition('ended', 'idle'), 'ended->idle');
ok(!L.canTransition('idle', 'ended'), 'no idle->ended');
ok(L.RING_COUNT === 3, 'three rings');

/* 캐릭터/TTS/수신 잔재 없음 */
const banned = ['CONTACTS','EMERGENCY','speechSynthesis','avatar','incoming',
  '토끼','부엉이','거북이','고양이','강아지','판다','펭귄','소방관','경찰관','여보세요'];
for (const f of ['logic.js','app.js','index.html','styles.css','README.md']) {
  const src = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  for (const b of banned) ok(!src.includes(b), f + ' has no ' + b);
  ok(!src.includes('tel:'), f + ' no tel link');
  ok(!/https?:\/\//.test(src), f + ' no external resource');
}
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(html.includes('놀이 전화예요'), 'play badge');
ok(html.includes('kidsphone2-20261222'), 'asset version');
const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
ok(app.includes('뚜르르'), 'ringing label');
ok(app.includes('전화가 끝났어요'), 'ended label');
ok(app.includes('600'), 'long press delete');

console.log('kids-phone logic tests OK:', n);
