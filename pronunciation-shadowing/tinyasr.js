'use strict';
/* tinyasr (dkaraush/tinyasr, Apache-2.0) 오프라인 음성 인식.
   영어 모델 en-ru-uk.tzf.gz 약 33MB + VAD 약 2MB + wasm 약 0.9MB를
   처음 켤 때만 내려받아 Cache API에 보관한다. 이후에는 오프라인 동작.
   인식은 녹음이 끝난 뒤 파일 모드(전체 문맥 2차 패스)로 돌린다.

   실패 처리 원칙 (2027-01-02 점검):
   - 다운로드가 멈추면(30초 무수신) 중단하고 이유를 알린다. 무한 대기 없음.
   - 캐시 저장이 실패하면(용량 부족·시크릿 모드) 그 사실을 알린다.
     조용히 삼키면 매번 36MB를 다시 받는 이유를 사용자가 알 수 없다.
   - 깨진 캐시(압축 해제/모델 로드 실패)는 지운다. 안 지우면 재시도할
     때마다 같은 깨진 파일을 읽어 영원히 실패한다.
   - 옛 버전 캐시는 지운다. 안 지우면 용량만 차지한다.
   - 워커가 죽으면 대기 중인 인식을 전부 실패로 돌리고 상태를 초기화해
     다음 시도가 엔진을 새로 띄운다. 안 그러면 "인식 중…"에서 영원히 멈춘다.
   - 인식에도 시간 제한이 있다. */
(function () {
  const BASE = 'https://dkaraush.github.io/tinyasr/';
  const FILES = [
    { key: 'wasm', url: BASE + 'web/tinyasr.wasm', gz: false, label: '인식 엔진' },
    { key: 'vad', url: BASE + 'models/silero_vad.onnx.gz', gz: true, label: '음성 구간 검출' },
    { key: 'model', url: BASE + 'models/en-ru-uk.tzf.gz', gz: true, label: '영어 모델' }
  ];
  const CACHE = 'tinyasr-en-v1';
  const STALL_MS = 30000; // 다운로드 중 이만큼 아무것도 안 오면 중단
  let worker = null, ready = null, seq = 0, cacheWarned = false;
  const pending = new Map();
  const listeners = new Set(); // 진행 표시 구독자 (늦게 붙어도 받는다)

  function say(msg) { listeners.forEach(fn => { try { fn(msg); } catch {} }); }
  function fail(kind, message) {
    const e = new Error(message); e.kind = kind; return e;
  }

  const WORKER_SRC = `
let x=null,MEM=null,model=0;
const mem=()=>new Uint8Array(MEM.buffer);
const str=p=>{const m=mem();let e=p;while(m[e])e++;return new TextDecoder().decode(m.subarray(p,e));};
function put(b){const p=x.tinyasr_alloc(b.length);mem().set(b,p);return[p,b.length];}
onmessage=ev=>{
  const m=ev.data;
  try{
    if(m.type==='init'){
      const inst=new WebAssembly.Instance(new WebAssembly.Module(m.wasm),
        {env:{now:()=>performance.now()/1000}});
      x=inst.exports; MEM=x.memory;
      const a=put(new Uint8Array(m.model)),v=put(new Uint8Array(m.vad)),err=x.tinyasr_alloc(256);
      model=x.tinyasr_load(a[0],a[1],v[0],v[1],err,256);
      const e=str(err); x.tinyasr_dealloc(err,256);
      if(!model) throw new Error(e||'모델을 불러오지 못했어요');
      postMessage({type:'ready'});
    }else if(m.type==='file'){
      const lang=put(new TextEncoder().encode('en\\0')),err=x.tinyasr_alloc(512);
      const f=x.tinyasr_file_new(model,lang[0],1,err,512);
      const e=str(err); x.tinyasr_dealloc(err,512);
      if(!f) throw new Error(e||'인식을 시작하지 못했어요');
      const pcm=m.pcm, words=[];
      const drain=()=>{for(let r;(r=x.tinyasr_file_next(f));)words.push(...JSON.parse(str(r)));};
      for(let off=0;off<pcm.length;off+=80000){
        const ch=pcm.subarray(off,Math.min(off+80000,pcm.length));
        const p=x.tinyasr_alloc(ch.length*4);
        new Float32Array(MEM.buffer,p,ch.length).set(ch);
        x.tinyasr_file_push(f,p,ch.length); x.tinyasr_dealloc(p,ch.length*4); drain();
        postMessage({type:'progress',id:m.id,done:Math.min(1,(off+ch.length)/pcm.length)});
      }
      x.tinyasr_file_finish(f); drain(); x.tinyasr_file_free(f);
      postMessage({type:'result',id:m.id,
        text:words.map(w=>(w.join?'':' ')+w.text).join('').trim()});
    }
  }catch(err){ postMessage({type:'error',id:m.id,text:String(err&&err.message||err)}); }
};`;

  async function openCache() {
    if (typeof caches === 'undefined') return null;
    try { return await caches.open(CACHE); } catch { return null; }
  }
  // 옛 버전 캐시 정리 (실패해도 본 작업은 계속)
  async function dropStaleCaches() {
    if (typeof caches === 'undefined') return;
    try {
      const names = await caches.keys();
      await Promise.all(names
        .filter(n => n.startsWith('tinyasr-') && n !== CACHE)
        .map(n => caches.delete(n).catch(() => {})));
    } catch {}
  }
  // 깨진 파일이 의심되면 전부 지운다: 다음 시도가 새로 받는다.
  async function evictCache() {
    if (typeof caches === 'undefined') return;
    try { await caches.delete(CACHE); } catch {}
  }

  async function fetchCached(file, idx) {
    const step = `(${idx + 1}/${FILES.length}) `;
    const cache = await openCache();
    if (cache) {
      let hit = null;
      try { hit = await cache.match(file.url); } catch { hit = null; }
      if (hit) {
        say(step + file.label + ' 불러오는 중… (저장된 파일)');
        try { return await hit.arrayBuffer(); }
        catch { try { await cache.delete(file.url); } catch {} } // 깨진 항목은 버리고 다시 받는다
      }
    }
    let res;
    try { res = await fetch(file.url); }
    catch (e) { throw fail('download', file.label + ' 다운로드에 실패했어요'); }
    if (!res.ok) throw fail('download', file.label + ' 다운로드 실패 (' + res.status + ')');
    const total = +res.headers.get('content-length') || 0;
    let buf;
    if (!res.body || !res.body.getReader) {
      say(step + file.label + ' 받는 중…');
      buf = await res.arrayBuffer(); // 구형 브라우저: 진행률 없이 통째로
    } else {
      const reader = res.body.getReader();
      const chunks = []; let got = 0;
      for (;;) {
        let timer = 0;
        const stall = new Promise((_, reject) => {
          timer = setTimeout(() => reject(fail('stall',
            file.label + ' 다운로드가 멈췄어요')), STALL_MS);
        });
        let part;
        try { part = await Promise.race([reader.read(), stall]); }
        catch (e) {
          try { await reader.cancel(); } catch {}
          throw e && e.kind ? e : fail('download', file.label + ' 다운로드가 끊겼어요');
        } finally { clearTimeout(timer); }
        if (part.done) break;
        chunks.push(part.value); got += part.value.length;
        say(step + file.label + ' 받는 중… ' + (got / 1048576).toFixed(1) +
          (total ? ' / ' + (total / 1048576).toFixed(1) : '') + ' MB');
      }
      buf = await new Blob(chunks).arrayBuffer();
    }
    if (cache) {
      try { await cache.put(file.url, new Response(buf.slice(0))); }
      catch {
        // 용량 부족·시크릿 모드 등: 이번 인식은 되지만 다음에 또 받는다.
        if (!cacheWarned) {
          cacheWarned = true;
          say('모델을 기기에 저장하지 못했어요(저장 공간 부족일 수 있어요). ' +
            '이번 인식은 되지만, 다음에 열면 모델을 다시 받아요.');
        }
      }
    } else if (!cacheWarned) {
      cacheWarned = true;
      say('이 브라우저에서는 모델을 저장할 수 없어, 열 때마다 다시 받아요.');
    }
    return buf;
  }

  async function gunzip(buf, label) {
    if (typeof DecompressionStream === 'undefined')
      throw fail('unsupported', '이 브라우저는 모델 압축 해제를 지원하지 않아요');
    try {
      const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
      return await new Response(stream).arrayBuffer();
    } catch (e) {
      if (e && e.kind) throw e;
      throw fail('corrupt', label + ' 파일이 깨져 있어요');
    }
  }

  function killWorker(err) {
    if (worker) { try { worker.terminate(); } catch {} worker = null; }
    ready = null;
    // 대기 중인 인식을 영원히 매달아 두지 않는다.
    pending.forEach(p => { clearTimeout(p.timer); p.reject(err); });
    pending.clear();
  }

  // 모델 다운로드 + 워커 초기화. 여러 번 불러도 한 번만 돈다.
  // onProgress는 구독 방식이라 다운로드 도중 붙어도 진행 표시를 받는다.
  function ensure(onProgress) {
    if (onProgress) listeners.add(onProgress);
    const done = () => { if (onProgress) listeners.delete(onProgress); };
    if (ready) {
      // 이미 준비됐으면 그 사실을 바로 알린다 (상태 문구가 "준비 중"에 남지 않게).
      if (worker && onProgress) onProgress('오프라인 인식 준비됐어요. 녹음하면 기기 안에서 인식해요.');
      return ready.then(v => { done(); return v; }, e => { done(); throw e; });
    }
    if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') {
      done();
      return Promise.reject(fail('unsupported', '이 브라우저는 오프라인 인식을 지원하지 않아요'));
    }
    ready = (async () => {
      await dropStaleCaches();
      const parts = {};
      for (let i = 0; i < FILES.length; i++) {
        const f = FILES[i];
        const raw = await fetchCached(f, i);
        parts[f.key] = f.gz ? await gunzip(raw, f.label) : raw;
      }
      say('인식 엔진 준비 중…');
      worker = new Worker(URL.createObjectURL(
        new Blob([WORKER_SRC], { type: 'text/javascript' })));
      await new Promise((resolve, reject) => {
        worker.onmessage = ev => {
          const m = ev.data;
          if (m.type === 'ready') resolve();
          else if (m.type === 'error' && m.id == null)
            reject(fail('corrupt', m.text || '모델을 불러오지 못했어요'));
          else {
            const p = pending.get(m.id);
            if (!p) return;
            if (m.type === 'progress') { if (p.onProgress) p.onProgress(m.done); }
            else {
              pending.delete(m.id); clearTimeout(p.timer);
              m.type === 'error' ? p.reject(fail('worker', m.text)) : p.resolve(m.text);
            }
          }
        };
        worker.onerror = e => {
          const err = fail('worker', '인식 엔진 오류' + (e.message ? ': ' + e.message : ''));
          killWorker(err); // 대기 중 인식까지 전부 실패 처리 + 상태 초기화
          reject(err);
        };
        worker.postMessage({ type: 'init', wasm: parts.wasm, vad: parts.vad, model: parts.model },
          [parts.wasm, parts.vad, parts.model]);
      });
      say('오프라인 인식 준비됐어요. 녹음하면 기기 안에서 인식해요.');
    })().catch(async err => {
      // 깨진 캐시가 원인이면 지워서 다음 시도가 새로 받게 한다.
      if (err && err.kind === 'corrupt') await evictCache();
      if (worker) { try { worker.terminate(); } catch {} worker = null; }
      ready = null;
      throw err;
    });
    return ready.then(v => { done(); return v; }, e => { done(); throw e; });
  }

  // pcm: 16kHz mono Float32Array
  async function transcribe(pcm, onProgress) {
    await ensure(onProgress ? msg => onProgress(0, msg) : null);
    if (!worker) throw fail('worker', '인식 엔진이 준비되지 않았어요');
    // 뷰(subarray)면 버퍼 전체가 넘어가지 않게 복사본을 보낸다.
    const copy = pcm.byteOffset === 0 && pcm.buffer.byteLength === pcm.byteLength
      ? pcm : pcm.slice();
    const id = ++seq;
    const timeoutMs = window.PSLogic
      ? window.PSLogic.transcribeTimeoutMs(copy.length, 16000)
      : 120000;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        // 워커가 멈춘 것으로 보고 엔진을 버린다. 다음 시도가 새로 띄운다.
        killWorker(fail('timeout', '오프라인 인식이 너무 오래 걸려 중단했어요'));
        reject(fail('timeout', '오프라인 인식이 너무 오래 걸려 중단했어요'));
      }, timeoutMs);
      pending.set(id, {
        resolve, reject, timer,
        onProgress: onProgress ? d => onProgress(d) : null
      });
      try {
        worker.postMessage({ type: 'file', id, pcm: copy }, [copy.buffer]);
      } catch (e) {
        pending.delete(id); clearTimeout(timer);
        reject(fail('worker', '인식을 시작하지 못했어요'));
      }
    });
  }

  window.TinyASR = { ensure, transcribe, isReady: () => !!worker };
})();
