import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../logic.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 연락처: 8명, 놀이 번호 중복 없음, 진짜 번호 형태 아님
ok(L.CONTACTS.length === 8, '8 contacts');
ok(new Set(L.CONTACTS.map(c => c.id)).size === 8, 'contact ids distinct');
ok(new Set(L.CONTACTS.map(c => c.number)).size === 8, 'play numbers distinct');
ok(L.CONTACTS.every(c => /^[0-9]{4}$/.test(c.number)), 'play numbers are 4 digits');
ok(L.CONTACTS.every(c => c.name && c.animal && c.color && c.ear), 'contact fields');
ok(L.CONTACTS.every(c => c.lines.length === 4 && c.replies.length === 4 &&
  c.replies.every(r => r.length === 3)), 'each contact 4 turns x 3 replies');

// 다이얼
let d = '';
for (const k of '01012345678') d = L.appendDigit(d, k);
ok(d === '01012345678', 'append digits');
ok(L.appendDigit(d, 'a') === d, 'non-key ignored');
let long = '';
for (let i = 0; i < 30; i++) long = L.appendDigit(long, '1');
ok(long.length === L.MAX_DIGITS, 'max digits capped');
ok(L.deleteDigit('123') === '12' && L.deleteDigit('') === '', 'delete digit');
ok(L.formatNumber('1111') === '1111', 'format short');
ok(L.formatNumber('01012345678') === '0101-2345-678', 'format long');
ok(Object.keys(L.DTMF).length === 12, 'dtmf 12 keys');
ok(Object.values(L.DTMF).every(p => p.length === 2 && p.every(f => f > 600 && f < 1600)),
  'dtmf frequency pairs');

// 번호 판정
ok(L.classifyNumber('').kind === 'empty', 'empty number');
ok(L.classifyNumber('12').kind === 'short', 'short number');
ok(L.classifyNumber('1111').contact.id === 'mom', '1111 is mom rabbit');
ok(L.classifyNumber('8888').contact.id === 'penguin', '8888 is penguin');
const fire = L.classifyNumber('119');
ok(fire.kind === 'emergency' && fire.contact.id === 'fire', '119 play firefighter');
ok(fire.contact.lines.join(' ').includes('진짜 전화가 아니에요'), '119 says not real');
ok(fire.contact.lines.join(' ').includes('어른'), '119 safety line mentions adult');
const police = L.classifyNumber('112');
ok(police.kind === 'emergency' && police.contact.id === 'police', '112 play police');
ok(police.contact.lines.join(' ').includes('진짜 전화가 아니에요'), '112 says not real');
// 그 밖의 번호: 같은 번호는 같은 결과, 없는 번호와 랜덤 캐릭터가 둘 다 나온다
const kinds = new Set();
for (let i = 100; i < 200; i++) {
  const a = L.classifyNumber(String(i)), b = L.classifyNumber(String(i));
  ok(a.kind === b.kind && (a.contact?.id === b.contact?.id), 'deterministic ' + i);
  kinds.add(a.kind);
}
ok(kinds.has('unknown') && kinds.has('random'), 'unknown and random both occur');
ok(L.classifyNumber('9999').kind !== 'contact', '9999 not a contact');

// 통화 상태 기계
ok(L.canTransition('idle', 'calling'), 'idle->calling');
ok(L.canTransition('idle', 'dialing'), 'idle->dialing');
ok(L.canTransition('dialing', 'calling'), 'dialing->calling');
ok(L.canTransition('calling', 'talking'), 'calling->talking');
ok(L.canTransition('idle', 'incoming'), 'idle->incoming');
ok(L.canTransition('incoming', 'talking'), 'incoming accept');
ok(L.canTransition('incoming', 'idle'), 'incoming decline');
ok(L.canTransition('talking', 'ended'), 'talking->ended');
ok(L.canTransition('ended', 'idle'), 'ended->idle');
ok(!L.canTransition('idle', 'talking'), 'idle cannot jump to talking');
ok(!L.canTransition('talking', 'calling'), 'talking cannot restart calling');

// 대화 진행
for (const c of [...L.CONTACTS, L.EMERGENCY['119'], L.EMERGENCY['112']]) {
  let call = L.createCall(c);
  for (let turn = 0; turn < 4; turn++) {
    const line = L.currentLine(call);
    ok(line && line.say === c.lines[turn] && line.replies.length === 3,
      c.id + ' turn ' + turn);
    const before = call;
    ok(L.answerCall(call, 9) === before, c.id + ' bad reply index ignored');
    call = L.answerCall(call, turn % 3);
    ok(call.lastReply === c.replies[turn][turn % 3], c.id + ' reply recorded');
  }
  ok(call.done && L.currentLine(call) === null, c.id + ' conversation ends');
  ok(L.answerCall(call, 0) === call, c.id + ' done call ignores answers');
}
ok(L.formatTime(0) === '00:00' && L.formatTime(65) === '01:05' && L.formatTime(600) === '10:00',
  'call timer format');

// 화면 파일: 놀이 표시 상시, 진짜 통화 수단 없음
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
ok(html.includes('놀이 전화예요 · 진짜 전화 아니에요'), 'play badge always visible');
ok(html.includes('실제 통화는 되지 않는'), 'parent note');
ok(!/tel:|getUserMedia|RTCPeerConnection/.test(html + app), 'no real call or mic');
ok(app.includes('speechSynthesis') && app.includes("lang = 'ko-KR'"), 'korean tts');
ok(app.includes('createOscillator'), 'webaudio sounds, no files');
ok(app.includes('navigator.vibrate'), 'vibration on incoming');
ok(!/https?:\/\//.test(html + app + css), 'no external resources');
const versions = [...html.matchAll(/\?v=([\w-]+)/g)].map(m => m[1]);
ok(versions.length === 3 && versions.every(v => v === 'kidsphone20261222'),
  'asset versions: ' + versions.join(','));

console.log(n + ' tests passed');
