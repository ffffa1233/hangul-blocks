'use strict';
// 오프라인 저장용 서비스워커.
// - 처음 열면 앱 파일과 미국식·영국식 내장 음성(약 4.2MB)을 기기에 저장한다.
//   저장이 끝나면 인터넷 없이 새로고침해도 문장 84개가 그대로 재생된다.
// - 앱 파일(html/js/css)은 네트워크 우선이라 새 버전이 올라가면 바로 받고,
//   인터넷이 없을 때만 저장본을 쓴다. 업데이트가 캐시에 막히지 않는다.
// - 음성 파일(voices-us.js/voices-uk.js)은 버전이 주소에 붙어 있어
//   캐시 우선으로 읽는다. 버전을 올리면 새 파일을 다시 저장한다.
// - 다른 사이트 요청(내 문장 온라인 음성, tinyasr 모델)은 건드리지 않는다.
const VERSION = 'ps-ukvoice20270102';
const CACHE = 'ps-shadowing-' + VERSION;
const ASSETS = [
  'index.html',
  'styles.css?v=' + VERSION,
  'logic.js?v=' + VERSION,
  'data.js?v=' + VERSION,
  'tinyasr.js?v=' + VERSION,
  'app.js?v=' + VERSION,
  'voices-us.js?v=' + VERSION,
  'voices-uk.js?v=' + VERSION
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 하나가 실패해도(용량 부족 등) 나머지는 저장하고 설치는 마친다.
    // 못 저장한 파일은 재생할 때 네트워크로 다시 시도한다.
    await Promise.all(ASSETS.map(url => cache.add(url).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    // 옛 버전 앱 캐시만 지운다. tinyasr 모델 캐시는 건드리지 않는다.
    await Promise.all(names
      .filter(name => name.startsWith('ps-shadowing-') && name !== CACHE)
      .map(name => caches.delete(name).catch(() => {})));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch { return; }
  if (url.origin !== self.location.origin) return; // 온라인 음성·모델은 그대로

  const isVoice = /\/(voices-us|voices-uk)\.js$/.test(url.pathname);
  if (isVoice) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: true }) ||
        (req.mode === 'navigate' ? await cache.match('index.html') : null);
      if (hit) return hit;
      throw err;
    }
  })());
});
