import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { RoomStore } = require('../server/rooms.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function makeStore() {
  let t = 1000000;
  const store = new RoomStore({ now: () => t, countdownMs: 3000 });
  return { store, advance: ms => { t += ms; } };
}
function startedRoom() {
  const { store, advance } = makeStore();
  const a = store.create('철수');
  const b = store.join(a.code, '영희');
  store.ready(a.code, a.token, true);
  store.ready(a.code, b.token, true);
  const s = store.start(a.code, a.token);
  return { store, advance, a, b, s };
}

test('방 만들기/들어가기/가득 찬 방', () => {
  const { store } = makeStore();
  const a = store.create('철수');
  assert.equal(a.ok, true);
  assert.equal(a.code.length, 6);
  const b = store.join(a.code.toLowerCase(), '영희');
  assert.equal(b.ok, true);
  assert.equal(store.join(a.code, '셋째').ok, false);
  assert.equal(store.join('ZZZZZZ', 'x').status, 404);
});

test('준비/방장만 시작/카운트다운 중 명중 불가', () => {
  const { store, advance } = makeStore();
  const a = store.create('철수');
  const b = store.join(a.code, '영희');
  assert.equal(store.start(a.code, a.token).ok, false); // 준비 안 됨
  store.ready(a.code, a.token, true);
  store.ready(a.code, b.token, true);
  assert.equal(store.start(a.code, b.token).ok, false); // 방장 아님
  const s = store.start(a.code, a.token);
  assert.equal(s.room.phase, 'countdown');
  assert.equal(store.hit(a.code, a.token, 50).ok, false); // 아직 시작 전
  advance(3000);
  assert.equal(store.get(a.code, a.token).room.phase, 'playing');
});

test('명중 HP 동기화와 라운드/매치 승리', () => {
  const { store, advance, a, b } = startedRoom();
  advance(3000);
  let r = store.hit(a.code, a.token, 90);
  assert.equal(r.room.players[1].hp, 410);
  assert.equal(r.room.lastHit.damage, 90);
  r = store.hit(a.code, b.token, 9999); // 데미지 상한 120
  assert.equal(r.room.players[0].hp, 380);
  for (let i = 0; i < 4; i++) r = store.hit(a.code, a.token, 120);
  assert.equal(r.room.phase, 'roundEnd');
  assert.equal(r.room.roundWinnerId, 'p1');
  assert.equal(store.hit(a.code, a.token, 50).ok, false); // 라운드 끝남

  // 다음 라운드
  assert.equal(store.rematch(a.code, a.token).room.phase, 'lobby');
  store.ready(a.code, a.token, true);
  store.ready(a.code, b.token, true);
  store.start(a.code, a.token);
  advance(3000);
  for (let i = 0; i < 5; i++) r = store.hit(a.code, a.token, 120);
  assert.equal(r.room.phase, 'matchEnd');
  assert.equal(r.room.matchWinnerId, 'p1');
  assert.equal(r.room.players[0].wins, 2);

  // 새 대결은 승수 초기화
  const re = store.rematch(a.code, b.token);
  assert.equal(re.room.players[0].wins, 0);
  assert.equal(re.room.round, 0);
});

test('나가면 상대 라운드 승리, 토큰 검사', () => {
  const { store, advance, a, b } = startedRoom();
  advance(3000);
  assert.equal(store.hit(a.code, 'wrong-token', 50).status, 403);
  const r = store.leave(a.code, b.token);
  assert.equal(r.room.phase, 'roundEnd');
  assert.equal(r.room.roundWinnerId, 'p1');
  assert.equal(r.room.lastHit.forfeit, true);
});

console.log(`\n${passed} tests passed`);
