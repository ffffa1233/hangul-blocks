// Integration test: real HTTP server + SSE two-client duel flow.
// Run: node tests/server.test.mjs
import assert from 'assert';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
process.env.SUDOKU_COUNTDOWN_MS = '0'; // 테스트에서는 카운트다운 없이 바로 시작
const { server } = require('../server/server.js');

await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port;
let passed = 0;
function check(name, cond) { assert.ok(cond, name); passed++; console.log('ok -', name); }

async function post(path, body) {
  const r = await fetch(base + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  return { status: r.status, data: await r.json() };
}

// SSE client: collects state snapshots
function sseClient(code, playerId, token) {
  const states = [];
  const ctrl = new AbortController();
  const done = (async () => {
    const r = await fetch(base + '/api/rooms/' + code + '/events?playerId=' +
      playerId + '&token=' + token, { signal: ctrl.signal });
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    try {
      for (;;) {
        const { value, done: eof } = await reader.read();
        if (eof) break;
        buf += dec.decode(value, { stream: true });
        let idx;
        while ((idx = buf.indexOf('\n\n')) >= 0) {
          const chunk = buf.slice(0, idx); buf = buf.slice(idx + 2);
          const m = chunk.match(/^data: (.*)$/m);
          if (m) states.push(JSON.parse(m[1]));
        }
      }
    } catch (e) { /* aborted */ }
  })();
  return { states, close: () => ctrl.abort(), done };
}
const waitFor = async (fn, ms = 3000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (fn()) return true; await new Promise(r => setTimeout(r, 30)); }
  return false;
};

try {
  const health = await (await fetch(base + '/api/health')).json();
  check('health', health.ok === true);

  const idx = await fetch(base + '/');
  check('정적 앱 서빙', idx.status === 200 && (await idx.text()).includes('스도쿠 대결'));
  const head = await fetch(base + '/', { method: 'HEAD' });
  check('HEAD 정적 서빙', head.status === 200 && (await head.text()) === '');
  const blocked = await fetch(base + '/server/server.js');
  check('서버 코드 서빙 차단', blocked.status === 403);
  const traversal = await fetch(base + '/..%2f..%2fetc%2fpasswd');
  check('경로 탈출 차단', traversal.status === 403 || traversal.status === 404);

  const host = (await post('/api/rooms', { difficulty: 'easy', name: '방장' })).data;
  const code = host.room.code;
  const guest = (await post('/api/rooms/' + code + '/join', { name: '상대' })).data;
  check('방 생성+참가', host.ok && guest.ok && guest.room.players.length === 2);

  const hostSse = sseClient(code, host.playerId, host.token);
  const guestSse = sseClient(code, guest.playerId, guest.token);
  check('SSE 초기 상태 수신', await waitFor(() =>
    hostSse.states.length > 0 && guestSse.states.length > 0));

  await post('/api/rooms/' + code + '/ready', { playerId: host.playerId, token: host.token, ready: true });
  await post('/api/rooms/' + code + '/ready', { playerId: guest.playerId, token: guest.token, ready: true });
  const started = (await post('/api/rooms/' + code + '/start',
    { playerId: host.playerId, token: host.token })).data;
  check('시작: 시드+동시 시작 시각', started.room.status === 'playing' &&
    !!started.room.seed && typeof started.room.startAt === 'number');
  check('양쪽 SSE로 시작 전파', await waitFor(() =>
    hostSse.states.some(s => s.status === 'playing') &&
    guestSse.states.some(s => s.status === 'playing' && s.seed === started.room.seed)));

  await post('/api/rooms/' + code + '/progress',
    { playerId: guest.playerId, token: guest.token, filled: 60, mistakes: 1 });
  check('상대 진행률 실시간 전파', await waitFor(() =>
    hostSse.states.some(s => s.players.some(p => p.id === guest.playerId && p.filled === 60))));
  check('노힌트 방 실수는 전파되지 않음', hostSse.states.every(s =>
    s.players.every(p => p.mistakes === 0)));

  const fin = (await post('/api/rooms/' + code + '/finish',
    { playerId: guest.playerId, token: guest.token, seconds: 180, mistakes: 1 })).data;
  check('먼저 완성한 상대 승리 선언', fin.winner === true && fin.room.winnerId === guest.playerId);
  check('패배 쪽에도 결과 전파', await waitFor(() =>
    hostSse.states.some(s => s.status === 'finished' && s.winnerId === guest.playerId)));

  const re = (await post('/api/rooms/' + code + '/rematch',
    { playerId: host.playerId, token: host.token })).data;
  check('재대결 대기실 복귀', re.room.status === 'lobby' && re.room.seed === null);

  hostSse.close(); guestSse.close();
} finally {
  server.close();
}
console.log('\nserver: ' + passed + ' passed');
