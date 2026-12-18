// 홈배틀 AR 서버 (라즈베리파이 등 집 서버용). 의존성 없음(Node 내장만).
// - 앱 정적 파일을 그대로 서빙한다.
// - 온라인 대결 방: SSE(서버→클라이언트) + POST(클라이언트→서버)로 HP 동기화.
// 실행: node server.js   (PORT 환경변수, 기본 3000)
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { RoomStore } = require('./rooms');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const STATIC_ROOT = path.resolve(__dirname, '..');
const store = new RoomStore({
  countdownMs: process.env.HOME_BATTLE_COUNTDOWN_MS == null
    ? undefined : Number(process.env.HOME_BATTLE_COUNTDOWN_MS)
});
const subscribers = new Map(); // code -> Set<SSE res>

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 16384) { reject(new Error('body too large')); req.destroy(); }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch (e) { reject(new Error('bad json')); }
    });
    req.on('error', reject);
  });
}

function broadcast(code, snapshot) {
  const set = subscribers.get(code);
  if (!set || !snapshot) return;
  const payload = 'event: state\ndata: ' + JSON.stringify(snapshot) + '\n\n';
  for (const res of set) { try { res.write(payload); } catch (e) { /* 닫힌 연결 */ } }
}

function handleResult(res, result) {
  if (!result.ok) return sendJson(res, result.status || 400, { ok: false, error: result.error });
  if (result.room) broadcast(result.room.code, result.room);
  return sendJson(res, 200, result);
}

function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath);
  if (rel === '/' || rel === '') rel = '/index.html';
  const filePath = path.normalize(path.join(STATIC_ROOT, rel));
  if (!filePath.startsWith(STATIC_ROOT + path.sep) ||
      filePath.startsWith(path.join(STATIC_ROOT, 'server') + path.sep) ||
      filePath.startsWith(path.join(STATIC_ROOT, 'tests') + path.sep)) {
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.readFile(filePath, (err, content) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(req.method === 'HEAD' ? undefined : content);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const parts = url.pathname.split('/').filter(Boolean);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  if (parts[0] !== 'api') {
    if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res, url.pathname);
    res.writeHead(405); return res.end();
  }

  try {
    if (req.method === 'GET' && parts[1] === 'health') {
      return sendJson(res, 200, { ok: true, app: 'ar-home-battle', rooms: store.rooms.size, now: Date.now() });
    }
    if (req.method === 'POST' && parts.length === 2 && parts[1] === 'rooms') {
      const body = await readBody(req);
      return handleResult(res, store.create(body.name));
    }
    if (parts[1] === 'rooms' && parts[2]) {
      const code = parts[2].toUpperCase();
      const action = parts[3];

      if (req.method === 'GET' && action === 'events') {
        const token = url.searchParams.get('token');
        const auth = store.get(code, token);
        if (!auth.ok) return sendJson(res, auth.status, { ok: false, error: auth.error });
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-store',
          'Connection': 'keep-alive',
          'Access-Control-Allow-Origin': '*',
          'X-Accel-Buffering': 'no'
        });
        if (!subscribers.has(code)) subscribers.set(code, new Set());
        subscribers.get(code).add(res);
        res.write('event: state\ndata: ' + JSON.stringify(auth.room) + '\n\n');
        const heartbeat = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) {} }, 25000);
        req.on('close', () => {
          clearInterval(heartbeat);
          const set = subscribers.get(code);
          if (set) { set.delete(res); if (set.size === 0) subscribers.delete(code); }
        });
        return;
      }

      if (req.method === 'POST') {
        const body = await readBody(req);
        switch (action) {
          case 'join': return handleResult(res, store.join(code, body.name));
          case 'ready': return handleResult(res, store.ready(code, body.token, body.ready));
          case 'start': return handleResult(res, store.start(code, body.token));
          case 'hit': return handleResult(res, store.hit(code, body.token, body.damage));
          case 'rematch': return handleResult(res, store.rematch(code, body.token));
          case 'leave': return handleResult(res, store.leave(code, body.token));
        }
      }
    }
    return sendJson(res, 404, { ok: false, error: '없는 경로예요' });
  } catch (e) {
    return sendJson(res, 400, { ok: false, error: '요청을 처리하지 못했어요' });
  }
});

setInterval(() => store.cleanup(), 10 * 60 * 1000).unref();

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log('홈배틀 AR 서버 실행 중: http://' + HOST + ':' + PORT);
    console.log('같은 와이파이에서는 http://라즈베리파이IP:' + PORT + ' 로 접속하세요.');
    console.log('주의: 카메라는 HTTPS 또는 localhost에서만 열립니다. README를 보세요.');
  });
}

module.exports = { server, store };
