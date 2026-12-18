'use strict';
const L = window.PSLogic, D = window.PSData;
const $ = id => document.getElementById(id);
const store = {
  get(k, fb) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch { return fb; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
let custom = L.sanitizeCustom(store.get('ps-custom', []));
let attempts = L.sanitizeAttempts(store.get('ps-attempts', []));
let category = 'review', index = 0, ab = [], lastMode = 'en-US';
let recBlobUrl = null, recSeconds = 0, recWpm = 0, lastAccuracy = null, looping = false;

function banner(msg) { const b = $('banner'); if (msg) { b.textContent = msg; b.hidden = false; } else b.hidden = true; }
function sentences() {
  return category === 'custom' ? custom : D.SENTENCES.filter(s => s.category === category);
}
function current() { const list = sentences(); return list[Math.min(index, list.length - 1)] || null; }

function renderCats() {
  $('catRow').innerHTML = '';
  D.CATEGORIES.forEach(c => {
    const b = document.createElement('button');
    b.className = 'btn cat' + (c.id === category ? ' on' : '');
    b.textContent = c.name;
    b.onclick = () => { category = c.id; index = 0; ab = []; render(); };
    $('catRow').appendChild(b);
  });
}
function render() {
  renderCats();
  const list = sentences(), cur = current();
  $('sentIdx').textContent = list.length ? (index + 1) + ' / ' + list.length : '문장 없음';
  $('delCustomBtn').hidden = !(category === 'custom' && cur);
  const el = $('sentence'); el.innerHTML = '';
  if (!cur) { el.textContent = '아래에서 내 문장을 추가해 보세요.'; $('trapBox').innerHTML = ''; return; }
  const trapWords = new Set(L.trapTags(cur.text, D.TRAPS).map(t => t.word));
  L.wordsOf(cur.text).forEach((w, i) => {
    const s = document.createElement('span');
    s.className = 'w' + (trapWords.has(L.normWord(w)) ? ' trap' : '') +
      (ab.length && i >= Math.min(...ab) && i <= Math.max(...ab) ? ' ab' : '');
    s.textContent = w;
    s.onclick = () => { ab = ab.length >= 2 ? [i] : (ab[0] === i ? [] : [...ab, i]); render(); };
    el.appendChild(s); el.appendChild(document.createTextNode(' '));
  });
  $('trapBox').innerHTML = '';
  L.trapTags(cur.text, D.TRAPS).forEach(t => {
    const d = document.createElement('span'); d.className = 'trapchip';
    d.textContent = `${t.word} · US ${t.us} / UK ${t.uk} — ${t.note}`;
    $('trapBox').appendChild(d);
  });
  updateWpm();
}
$('prevBtn').onclick = () => { const n = sentences().length; if (n) { index = (index - 1 + n) % n; ab = []; render(); } };
$('nextBtn').onclick = () => { const n = sentences().length; if (n) { index = (index + 1) % n; ab = []; render(); } };
$('addCustomBtn').onclick = () => {
  const text = $('customInput').value.trim(); if (!text) return;
  custom.push({ id: 'c' + Date.now(), text, category: 'custom' });
  store.set('ps-custom', custom); $('customInput').value = '';
  category = 'custom'; index = custom.length - 1; render();
};
$('delCustomBtn').onclick = () => {
  const cur = current(); if (!cur) return;
  custom = custom.filter(s => s.id !== cur.id); store.set('ps-custom', custom);
  index = Math.max(0, index - 1); render();
};

// ---- TTS ----
function fillVoices() {
  if (!('speechSynthesis' in window)) {
    banner('이 브라우저는 음성 합성(TTS)을 지원하지 않아요. Chrome/Edge/Safari 최신 버전을 써 주세요.');
    return;
  }
  const voices = speechSynthesis.getVoices();
  [['voiceUS', 'en-US'], ['voiceUK', 'en-GB']].forEach(([id, lang]) => {
    const sel = $(id); const prev = sel.value; sel.innerHTML = '';
    const matched = voices.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(lang.toLowerCase()));
    const others = voices.filter(v => !matched.includes(v) && v.lang.toLowerCase().startsWith('en'));
    [...matched, ...others].forEach(v => {
      const o = document.createElement('option');
      o.value = v.name; o.textContent = `${v.name} (${v.lang})${matched.includes(v) ? '' : ' · 대체'}`;
      sel.appendChild(o);
    });
    if (!sel.options.length) {
      const o = document.createElement('option'); o.textContent = '사용 가능한 영어 보이스 없음'; sel.appendChild(o);
    }
    if (prev) sel.value = prev;
    if (!matched.length) banner(`${lang} 보이스가 이 기기에 없어 다른 영어 보이스로 대체 재생합니다. 기기 설정에서 ${lang} 음성을 추가하면 더 정확해요.`);
  });
}
if ('speechSynthesis' in window) { fillVoices(); speechSynthesis.onvoiceschanged = fillVoices; }
else fillVoices();

function speakText() {
  const cur = current(); if (!cur) return '';
  const words = L.wordsOf(cur.text);
  if (ab.length === 2) return words.slice(Math.min(...ab), Math.max(...ab) + 1).join(' ');
  return cur.text;
}
function speak(lang) {
  if (!('speechSynthesis' in window)) { banner('TTS를 지원하지 않는 브라우저예요.'); return; }
  const text = speakText(); if (!text) return;
  lastMode = lang; looping = $('loopChk').checked;
  const once = () => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang; u.rate = L.clampRate($('rate').value);
    const name = $(lang === 'en-GB' ? 'voiceUK' : 'voiceUS').value;
    const v = speechSynthesis.getVoices().find(x => x.name === name);
    if (v) u.voice = v;
    u.onend = () => { if (looping && $('loopChk').checked) setTimeout(once, 400); };
    speechSynthesis.speak(u);
  };
  speechSynthesis.cancel(); once();
}
$('playUS').onclick = () => speak('en-US');
$('playUK').onclick = () => speak('en-GB');
$('repeatBtn').onclick = () => speak(lastMode);
$('stopBtn').onclick = () => { looping = false; if ('speechSynthesis' in window) speechSynthesis.cancel(); };
$('rate').oninput = e => $('rateVal').textContent = (+e.target.value).toFixed(2).replace(/0$/, '') + 'x';

// ---- Recording ----
let recorder = null, chunks = [], recStart = 0, stream = null;
async function toggleRecord() {
  if (recorder && recorder.state === 'recording') { recorder.stop(); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) {
    banner('이 브라우저는 녹음을 지원하지 않아요. 마이크 녹음은 HTTPS 또는 localhost에서만 동작합니다.'); return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    banner('마이크 권한이 거부됐거나 사용할 수 없어요. 브라우저 주소창의 마이크 권한을 허용해 주세요. (HTTPS/localhost 필요)');
    return;
  }
  chunks = []; recorder = new MediaRecorder(stream);
  recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
  recorder.onstop = async () => {
    stream.getTracks().forEach(t => t.stop());
    $('recBtn').textContent = '● 녹음 시작 (Space)'; $('recBtn').classList.remove('on');
    recSeconds = (Date.now() - recStart) / 1000;
    const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
    if (recBlobUrl) URL.revokeObjectURL(recBlobUrl);
    recBlobUrl = URL.createObjectURL(blob);
    $('playMine').disabled = false;
    $('recInfo').textContent = `녹음 길이 ${recSeconds.toFixed(1)}초`;
    updateWpm();
    try { await drawWave(await blob.arrayBuffer()); } catch { banner('파형 분석에 실패했어요. 녹음 재생은 가능합니다.'); }
  };
  recStart = Date.now(); recorder.start();
  $('recBtn').textContent = '■ 녹음 중지 (Space)'; $('recBtn').classList.add('on');
}
$('recBtn').onclick = toggleRecord;
$('playMine').onclick = () => { if (recBlobUrl) new Audio(recBlobUrl).play(); };
function updateWpm() {
  const cur = current(); const target = +$('targetWpm').value || 150;
  if (!cur || !recSeconds) { $('wpmOut').textContent = ''; recWpm = 0; return; }
  recWpm = L.wpm(L.wordsOf(cur.text).length, recSeconds);
  const d = L.wpmDiff(recWpm, target);
  $('wpmOut').textContent = `내 속도 ${recWpm} WPM · 목표 ${target} 대비 ${d >= 0 ? '+' : ''}${d}`;
}
$('targetWpm').oninput = updateWpm;

// waveform + pitch contour (autocorrelation)
async function drawWave(buf) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const audio = await ctx.decodeAudioData(buf);
  const data = audio.getChannelData(0), sr = audio.sampleRate;
  recSeconds = audio.duration; updateWpm();
  const cv = $('wave'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  const cols = 220, per = Math.floor(data.length / cols);
  g.fillStyle = '#38bdf8';
  for (let i = 0; i < cols; i++) {
    let mx = 0; for (let j = 0; j < per; j += 16) mx = Math.max(mx, Math.abs(data[i * per + j] || 0));
    const h = Math.max(2, mx * H * 0.42);
    g.fillRect(i * W / cols, H * 0.26 - h / 2, W / cols - 1, h);
  }
  g.strokeStyle = '#f59e0b'; g.lineWidth = 3; g.beginPath();
  let started = false;
  const frame = Math.floor(sr * 0.04);
  for (let f = 0; f * frame < data.length; f++) {
    const seg = data.subarray(f * frame, (f + 1) * frame);
    let energy = 0; for (let j = 0; j < seg.length; j += 4) energy += seg[j] * seg[j];
    if (energy / (seg.length / 4) < 0.0004) { started = false; continue; }
    let best = -1, bestLag = 0;
    for (let lag = Math.floor(sr / 400); lag < sr / 70; lag++) {
      let s = 0; for (let j = 0; j + lag < seg.length; j += 2) s += seg[j] * seg[j + lag];
      if (s > best) { best = s; bestLag = lag; }
    }
    const hz = sr / bestLag;
    const x = f * frame / data.length * W;
    const y = H * 0.95 - (Math.log2(hz / 70) / Math.log2(400 / 70)) * H * 0.38;
    if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y);
  }
  g.stroke();
  ctx.close();
}

// ---- STT ----
$('sttBtn').onclick = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { banner('이 브라우저는 음성 인식(STT)을 지원하지 않아요. Chrome/Edge에서 가장 잘 동작합니다.'); return; }
  const cur = current(); if (!cur) return;
  const rec = new SR();
  rec.lang = $('sttLang').value; rec.interimResults = false; rec.maxAlternatives = 1;
  $('sttOut').textContent = '듣고 있어요… 문장을 말해 주세요.';
  rec.onresult = e => {
    const text = e.results[0][0].transcript;
    lastAccuracy = L.accuracy(cur.text, text); lastMode = rec.lang;
    $('sttOut').textContent = `인식: “${text}” · 단어 일치율 ${lastAccuracy}%`;
    const trapWords = new Set(D.TRAPS.map(t => t.word));
    $('diffOut').innerHTML = '';
    L.wordDiff(cur.text, text).forEach(d => {
      const s = document.createElement('span');
      s.className = d.type + (trapWords.has(L.normWord(d.word)) ? ' traptag' : '');
      s.textContent = (d.type === 'extra' ? '+' : '') + d.word;
      $('diffOut').appendChild(s); $('diffOut').appendChild(document.createTextNode(' '));
    });
  };
  rec.onerror = e => { $('sttOut').textContent = '인식 오류: ' + e.error + ' (마이크 권한과 네트워크를 확인해 주세요)'; };
  try { rec.start(); } catch { $('sttOut').textContent = '인식을 시작하지 못했어요.'; }
};

// ---- Attempts ----
function renderAttempts() {
  const ul = $('attempts'); ul.innerHTML = '';
  attempts.slice(0, 30).forEach(a => {
    const li = document.createElement('li');
    li.innerHTML = `<b>${a.date}</b> · ${a.mode} · ${a.wpm} WPM` +
      (a.accuracy != null ? ` · 일치율 ${a.accuracy}%` : '') +
      `<br>${a.sentence}${a.memo ? '<br>메모: ' + a.memo : ''}`;
    ul.appendChild(li);
  });
  if (!attempts.length) ul.innerHTML = '<li>아직 기록이 없어요.</li>';
}
$('saveAttemptBtn').onclick = () => {
  const cur = current(); if (!cur) return;
  attempts.unshift({
    date: new Date().toLocaleString('ko-KR'), mode: lastMode, sentence: cur.text,
    wpm: recWpm, accuracy: lastAccuracy, memo: $('memoInput').value.trim()
  });
  attempts = L.sanitizeAttempts(attempts);
  store.set('ps-attempts', attempts); $('memoInput').value = ''; renderAttempts();
};

// shortcuts
document.addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  if (e.code === 'Space') { e.preventDefault(); toggleRecord(); }
  else if (e.key === '1') speak('en-US');
  else if (e.key === '2') speak('en-GB');
  else if (e.key === '3') $('playMine').click();
  else if (e.key.toLowerCase() === 'r') speak(lastMode);
});
render(); renderAttempts();
