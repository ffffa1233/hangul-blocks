'use strict';
/* tinyasr (dkaraush/tinyasr, Apache-2.0) 오프라인 음성 인식.
   영어 모델 en-ru-uk.tzf.gz 약 33MB + VAD 약 2MB + wasm 약 0.9MB를
   처음 켤 때만 내려받아 Cache API에 보관한다. 이후에는 오프라인 동작.
   인식은 녹음이 끝난 뒤 파일 모드(전체 문맥 2차 패스)로 돌린다. */
(function () {
  const BASE = 'https://dkaraush.github.io/tinyasr/';
  const FILES = [
    { key: 'wasm', url: BASE + 'web/tinyasr.wasm', gz: false, label: '인식 엔진' },
    { key: 'vad', url: BASE + 'models/silero_vad.onnx.gz', gz: true, label: '음성 구간 검출' },
    { key: 'model', url: BASE + 'models/en-ru-uk.tzf.gz', gz: true, label: '영어 모델' }
  ];
  const CACHE = 'tinyasr-en-v1';
  let worker = null, ready = null, seq = 0;
  const pending = new Map();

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

  async function fetchCached(file, onProgress) {
    let cache = null;
    try { cache = await caches.open(CACHE); } catch {}
    if (cache) {
      const hit = await cache.match(file.url);
      if (hit) { onProgress(file.label + ' 불러오는 중… (저장된 파일)'); return hit.arrayBuffer(); }
    }
    const res = await fetch(file.url);
    if (!res.ok) throw new Error(file.label + ' 다운로드 실패 (' + res.status + ')');
    const total = +res.headers.get('content-length') || 0;
    const reader = res.body.getReader();
    const chunks = []; let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value); got += value.length;
      onProgress(file.label + ' 받는 중… ' + (got / 1048576).toFixed(1) +
        (total ? ' / ' + (total / 1048576).toFixed(1) : '') + ' MB');
    }
    const buf = await new Blob(chunks).arrayBuffer();
    if (cache) {
      try { await cache.put(file.url, new Response(buf.slice(0))); } catch {}
    }
    return buf;
  }

  async function gunzip(buf) {
    if (typeof DecompressionStream === 'undefined')
      throw new Error('이 브라우저는 모델 압축 해제를 지원하지 않아요');
    const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).arrayBuffer();
  }

  // 모델 다운로드 + 워커 초기화. 여러 번 불러도 한 번만 돈다.
  function ensure(onProgress) {
    if (ready) return ready;
    const say = onProgress || (() => {});
    ready = (async () => {
      const parts = {};
      for (const f of FILES) {
        const raw = await fetchCached(f, say);
        parts[f.key] = f.gz ? await gunzip(raw) : raw;
      }
      say('인식 엔진 준비 중…');
      worker = new Worker(URL.createObjectURL(
        new Blob([WORKER_SRC], { type: 'text/javascript' })));
      await new Promise((resolve, reject) => {
        worker.onmessage = ev => {
          const m = ev.data;
          if (m.type === 'ready') resolve();
          else if (m.type === 'error' && m.id == null) reject(new Error(m.text));
          else {
            const p = pending.get(m.id);
            if (!p) return;
            if (m.type === 'progress') { if (p.onProgress) p.onProgress(m.done); }
            else { pending.delete(m.id); m.type === 'error' ? p.reject(new Error(m.text)) : p.resolve(m.text); }
          }
        };
        worker.onerror = e => reject(new Error('인식 엔진 오류: ' + (e.message || '')));
        worker.postMessage({ type: 'init', wasm: parts.wasm, vad: parts.vad, model: parts.model },
          [parts.wasm, parts.vad, parts.model]);
      });
      say('오프라인 인식 준비됐어요. 녹음하면 기기 안에서 인식해요.');
    })().catch(err => { ready = null; if (worker) { worker.terminate(); worker = null; } throw err; });
    return ready;
  }

  // pcm: 16kHz mono Float32Array
  async function transcribe(pcm, onProgress) {
    await ensure();
    const id = ++seq;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject, onProgress });
      worker.postMessage({ type: 'file', id, pcm }, [pcm.buffer]);
    });
  }

  window.TinyASR = { ensure, transcribe, isReady: () => !!worker };
})();
