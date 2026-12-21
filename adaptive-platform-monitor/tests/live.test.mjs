// node tests/live.test.mjs — live.js 코어 + 전 페이지 renderVals 동적 검증
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const APM = require('../src/live.js');
let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };

// wv 경계
for (let t = 0; t < 20000; t += 7) for (let i = 0; i < 8; i++) {
  const v = APM.wv(t, i, 38, 9);
  ok(v >= 0 && v >= 38 - 10.8 - 1e-9 && v <= 38 + 10.8 + 1e-9, 'wv bounds');
}
// walk 경계 + 스파이크 발생 + 임계값 도달 가능
const w = APM.makeWalk({ base: 38, amp: 9, min: 4, max: 99 });
let mx = -1, spikes = 0;
for (let t = 0; t < 30000; t++) { const v = w.step(1); ok(v >= 4 && v <= 99, 'walk bounds'); mx = Math.max(mx, v); if (w.spiking) spikes++; }
ok(spikes > 100, 'spikes occur ' + spikes);
ok(mx > 70, 'walk can cross warn zone, max=' + mx.toFixed(1));
ok(APM.statusOf({ warn: 75, bad: 90 }, 80) === 'warn', 'status high');
ok(APM.statusOf({ warn: 27, bad: 24, dir: 'low' }, 23) === 'bad', 'status low');
ok(APM.ago(3) === '방금 전' && APM.ago(95) === '1분 전', 'ago');
ok(APM.clockStr(17 * 3600 + 1800, 65) === '17:31:05', 'clock');
ok(APM.fmt(1240, 0) === '1,240', 'fmt');

// 전 페이지 컴포넌트: t를 흘려 renderVals 실행, NaN/undefined 없음
globalThis.window = { APM };
globalThis.APM = APM;
class DCLogic { constructor(p) { this.props = p || {}; this.state = {}; }
  setState(p) { this.state = { ...this.state, ...(typeof p === 'function' ? p(this.state) : p) }; } }
globalThis.DCLogic = DCLogic;
const files = readdirSync(new URL('../src/pages', import.meta.url)).filter(f => f.endsWith('.dc.html')).sort();
ok(files.length === 22, '22 pages');
for (const f of files) {
  const src = readFileSync(new URL('../src/pages/' + f, import.meta.url), 'utf8');
  const m = src.match(/<script type="text\/x-dc" data-dc-script data-props='([^']*)'>([\s\S]*?)<\/script>/);
  ok(!!m, f + ' script found');
  const props = {};
  const defs = JSON.parse(m[1].replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  for (const k in defs) if (k[0] !== '$' && defs[k] && 'default' in defs[k]) props[k] = defs[k].default;
  const Component = new Function(m[2] + '; return Component;')();
  const c = new Component(props);
  const snaps = [];
  for (const t of [0, 1, 5, 30, 90]) {
    if ('t' in c.state) c.state.t = t;
    const vals = c.renderVals();
    const json = JSON.stringify(vals, (k, v) => typeof v === 'function' ? undefined : v);
    ok(!/NaN|undefined/.test(json), f + ' no NaN/undefined t=' + t);
    snaps.push(json);
  }
  const dynamic = new Set(snaps).size > 1;
  console.log(f.padEnd(18), dynamic ? 'dynamic' : 'static (live strip only)');
  if (['Main.dc.html', 'RES.dc.html', 'SNS.dc.html', 'COM.dc.html', 'LOG.dc.html', 'ALM.dc.html'].includes(f))
    ok(dynamic, f + ' must be dynamic');
}
console.log(fail ? fail + ' FAILURES' : 'ALL OK');
process.exit(fail ? 1 : 0);
