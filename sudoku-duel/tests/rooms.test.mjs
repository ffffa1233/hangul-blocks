// Room logic tests: node tests/rooms.test.mjs
import { createRequire } from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const { RoomStore } = require('../server/rooms.js');

let now = 1000000;
const store = new RoomStore({ now: () => now, countdownMs: 3500 });
let passed = 0;
function check(name, fn) { fn(); passed++; console.log('ok -', name); }

// 방 만들기 + 참가
const created = store.createRoom('medium', '성철', 'hint');
check('방 생성', () => {
  assert.equal(created.ok, true);
  assert.match(created.room.code, /^[A-Z0-9]{6}$/);
  assert.equal(created.room.status, 'lobby');
  assert.equal(created.room.seed, null); // 시작 전 시드 숨김
  assert.equal(created.room.players[0].isHost, true);
  assert.equal(created.room.players[0].token, undefined); // 토큰 노출 금지
  assert.equal(created.room.helpMode, 'hint'); // 방장 설정이 게스트에게도 보임
});
check('마스터 난이도 방 생성', () => {
  const m = store.createRoom('master', '마스터방장');
  assert.equal(m.ok, true);
  assert.equal(m.room.difficulty, 'master');
});
const code = created.room.code;
const joined = store.joinRoom(code.toLowerCase(), '친구');
check('상대 참가 (소문자 코드 허용)', () => {
  assert.equal(joined.ok, true);
  assert.equal(joined.room.players.length, 2);
});
check('세 번째 사람은 입장 불가', () => {
  assert.equal(store.joinRoom(code, '셋째').ok, false);
});
check('없는 방 참가 실패', () => {
  assert.equal(store.joinRoom('ZZZZZZ', 'x').status, 404);
});

// 시작 조건
check('준비 안 하면 시작 불가', () => {
  assert.equal(store.start(code, created.playerId, created.token).ok, false);
});
check('상대는 시작 불가 (방장만)', () => {
  store.setReady(code, created.playerId, created.token, true);
  store.setReady(code, joined.playerId, joined.token, true);
  assert.equal(store.start(code, joined.playerId, joined.token).status, 403);
});
const started = store.start(code, created.playerId, created.token);
check('동시 시작: 같은 시드 + 시작 시각', () => {
  assert.equal(started.ok, true);
  assert.equal(started.room.status, 'playing');
  assert.match(started.room.seed, /^[A-Z0-9]{6}$/);
  assert.equal(started.room.startAt, now + 3500);
  assert.equal(started.room.round, 1);
});
check('진행 중 새 참가 불가', () => {
  // 방이 가득 찬 경우와 별개로, 1명 나간 뒤에도 진행 중이면 막힘
  assert.equal(store.joinRoom(code, '늦은이').ok, false);
});

// 카운트다운 중에는 진행/완성 신고 불가 (판이 열리기 전 승리 선언 방지)
check('시작 시각 전 진행/완성 거부', () => {
  assert.equal(store.progress(code, joined.playerId, joined.token, 40, 0).status, 409);
  assert.equal(store.finish(code, joined.playerId, joined.token, 1, 0).status, 409);
  assert.equal(store.getRoom(code).status, 'playing');
});
now += 4000; // 카운트다운 종료

// 진행률 + 인증
check('진행률 갱신과 상한', () => {
  const r = store.progress(code, joined.playerId, joined.token, 200, 3);
  assert.equal(r.room.players[1].filled, 81);
  assert.equal(r.room.players[1].mistakes, 3);
});
check('틀린 토큰은 거부', () => {
  assert.equal(store.progress(code, joined.playerId, 'wrong', 1, 0).status, 403);
});

// 먼저 완성한 사람이 승리, 늦은 완성은 승자 유지
const fin1 = store.finish(code, joined.playerId, joined.token, 240, 2);
check('먼저 완성 -> 승리 선언', () => {
  assert.equal(fin1.winner, true);
  assert.equal(fin1.room.endReason, 'finish');
  assert.equal(fin1.room.status, 'finished');
  assert.equal(fin1.room.winnerId, joined.playerId);
});
const fin2 = store.finish(code, created.playerId, created.token, 300, 5);
check('늦은 완성 기록 + 승자 유지', () => {
  assert.equal(fin2.winner, false);
  assert.equal(fin2.room.winnerId, joined.playerId);
  assert.equal(fin2.room.players[0].finishSeconds, 300);
});

// 재대결
const re = store.rematch(code, created.playerId, created.token);
check('재대결 -> 대기 상태 초기화', () => {
  assert.equal(re.room.status, 'lobby');
  assert.equal(re.room.seed, null);
  assert.equal(re.room.players.every(p => !p.ready && p.filled === 0), true);
});
store.setReady(code, created.playerId, created.token, true);
store.setReady(code, joined.playerId, joined.token, true);
const started2 = store.start(code, created.playerId, created.token);
check('2라운드 시작', () => {
  assert.equal(started2.room.round, 2);
  assert.notEqual(started2.room.seed, started.room.seed);
});

// 나가기: 진행 중 상대가 나가면 남은 사람 승리
const left = store.leave(code, joined.playerId, joined.token);
check('진행 중 이탈 -> 남은 사람 승리', () => {
  assert.equal(left.room.status, 'finished');
  assert.equal(left.room.winnerId, created.playerId);
  assert.equal(left.room.endReason, 'leave'); // 완성 승리가 아님을 구분
});
check('종료된 방에는 새로 참가 불가 (한 명 나간 뒤에도)', () => {
  assert.equal(store.joinRoom(code, '늦은이').ok, false);
});
store.leave(code, created.playerId, created.token);
check('모두 나가면 방 삭제', () => {
  assert.equal(store.getRoom(code), null);
});

// 노힌트 방은 실수 횟수를 저장하지 않는다 (상대 바 정보 누수 방지)
{
  const nh = store.createRoom('easy', '노힌트방장', 'nohint');
  const nhCode = nh.room.code;
  const nhGuest = store.joinRoom(nhCode, '상대');
  store.setReady(nhCode, nh.playerId, nh.token, true);
  store.setReady(nhCode, nhGuest.playerId, nhGuest.token, true);
  store.start(nhCode, nh.playerId, nh.token);
  now += 4000;
  const prog = store.progress(nhCode, nhGuest.playerId, nhGuest.token, 50, 9);
  const fin = store.finish(nhCode, nhGuest.playerId, nhGuest.token, 120, 9);
  check('노힌트 방 실수 횟수는 서버에서도 0', () => {
    assert.equal(prog.room.players[1].filled, 50);
    assert.equal(prog.room.players[1].mistakes, 0);
    assert.equal(fin.room.players[1].mistakes, 0);
  });
}

check('힌트 모드 기본값은 노힌트, 잘못된 값도 노힌트', () => {
  assert.equal(store.createRoom('easy', 'a').room.helpMode, 'nohint');
  assert.equal(store.createRoom('easy', 'b', 'junk').room.helpMode, 'nohint');
});

// 만료 정리: 접속 중인 방은 만료시키지 않는다
const c2 = store.createRoom('easy', 'x');
store.setConnected(c2.room.code, c2.playerId, true);
now += 3 * 60 * 60 * 1000;
store.sweep();
check('접속 중인 방은 만료 안 됨', () => {
  assert.notEqual(store.getRoom(c2.room.code), null);
});
store.setConnected(c2.room.code, c2.playerId, false);
now += 3 * 60 * 60 * 1000; // 접속 종료 후 방치 시간 경과
store.sweep();
check('오래된 방 만료', () => {
  assert.equal(store.getRoom(c2.room.code), null);
});

console.log('\nrooms: ' + passed + ' passed');
