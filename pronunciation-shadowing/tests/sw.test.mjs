import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';

// sw.js를 가짜 Cache API/fetch로 실행해 오프라인 저장 동작을 검증한다.
const src = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('ok', name); };

function makeSW(fetchImpl) {
  const handlers = {};
  const stores = new Map(); // cacheName -> Map(url -> response)
  const resp = body => ({ ok: true, body, clone() { return resp(body); } });
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        async add(url) { const r = await fetchImpl(new RequestShim(url)); if (!r.ok) throw new Error('add'); store.set(abs(url), r); },
        async put(req, r) { store.set(abs(req.url || req), r); },
        async match(req, opts) {
          const key = abs(req.url || req);
          if (store.has(key)) return store.get(key);
          if (opts && opts.ignoreSearch) {
            const bare = key.split('?')[0];
            for (const [k, v] of store) if (k.split('?')[0] === bare) return v;
          }
          return undefined;
        }
      };
    },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); }
  };
  const abs = u => new URL(u, 'https://example.test/pronunciation-shadowing/').href;
  class RequestShim { constructor(url) { this.url = abs(url); this.method = 'GET'; this.mode = 'cors'; } }
  const self = {
    addEventListener: (type, fn) => { handlers[type] = fn; },
    skipWaiting: async () => {}, clients: { claim: async () => {} },
    location: { origin: 'https://example.test' }
  };
  const sandbox = { self, caches, URL, console,
    fetch: req => fetchImpl(typeof req === 'string' ? new RequestShim(req) : req) };
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox, { filename: 'sw.js' });
  const fire = async (type, event) => {
    let waited = null, responded = null;
    handlers[type]({ waitUntil: p => { waited = p; },
      respondWith: p => { responded = p; }, ...event });
    return { waited: waited ? await waited : null,
             responded: responded ? await responded : null };
  };
  return { handlers, stores, fire, resp, RequestShim };
}

await t('install precaches app + both voice files', async () => {
  const fetched = [];
  const sw = makeSW(async req => { fetched.push(req.url); return sw.resp('x'); });
  await sw.fire('install', {});
  const names = [...sw.stores.keys()];
  assert.equal(names.length, 1);
  const urls = [...sw.stores.get(names[0]).keys()];
  for (const f of ['index.html', 'app.js', 'voices-us.js', 'voices-uk.js'])
    assert.ok(urls.some(u => u.includes(f)), f);
  assert.ok(urls.every(u => u.includes('ps-ukvoice20270102') || u.endsWith('index.html')));
});

await t('install survives one asset failing', async () => {
  const sw = makeSW(async req => {
    if (req.url.includes('voices-uk')) throw new Error('offline');
    return sw.resp('x');
  });
  await sw.fire('install', {}); // must not reject
  const urls = [...[...sw.stores.values()][0].keys()];
  assert.ok(urls.some(u => u.includes('voices-us')));
});

await t('voice file served from cache offline', async () => {
  let online = true;
  const sw = makeSW(async () => { if (!online) throw new Error('offline'); return sw.resp('voice'); });
  await sw.fire('install', {});
  online = false;
  const req = new sw.RequestShim('voices-uk.js?v=ps-ukvoice20270102');
  const { responded } = await sw.fire('fetch', { request: req });
  assert.equal(responded.body, 'voice');
});

await t('navigation network-first, offline falls back to cached index', async () => {
  let online = true;
  const sw = makeSW(async req => {
    if (!online) throw new Error('offline');
    return sw.resp(req.url.includes('index') ? 'fresh-index' : 'x');
  });
  await sw.fire('install', {});
  const nav = () => Object.assign(new sw.RequestShim('index.html'), { mode: 'navigate' });
  let { responded } = await sw.fire('fetch', { request: nav() });
  assert.equal(responded.body, 'fresh-index');
  online = false;
  ({ responded } = await sw.fire('fetch', { request: nav() }));
  assert.equal(responded.body, 'fresh-index'); // cached copy
});

await t('cross-origin (online TTS/model) not intercepted', async () => {
  const sw = makeSW(async () => sw.resp('x'));
  const req = { method: 'GET', url: 'https://translate.google.com/translate_tts?tl=en-GB&q=hi', mode: 'cors' };
  let intercepted = false;
  sw.handlers.fetch({ request: req, respondWith: () => { intercepted = true; }, waitUntil: () => {} });
  assert.equal(intercepted, false);
});

await t('activate deletes old app caches, keeps tinyasr cache', async () => {
  const sw = makeSW(async () => sw.resp('x'));
  sw.stores.set('ps-shadowing-oldversion', new Map());
  sw.stores.set('tinyasr-en-v1', new Map());
  await sw.fire('install', {});
  await sw.fire('activate', {});
  assert.ok(!sw.stores.has('ps-shadowing-oldversion'));
  assert.ok(sw.stores.has('tinyasr-en-v1'));
});

console.log(n + ' sw tests passed');
