'use strict';
const L = window.PSLogic, D = window.PSData;
const $ = id => document.getElementById(id);
const store = {
  get(k, fb) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch { return fb; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

let custom = L.sanitizeCustom(store.get('ps-custom', []));
let attempts = L.sanitizeAttempts(store.get('ps-attempts', []));
let category = 'review', index = 0, ab = [];
let showKo = store.get('ps-show-ko', true) !== false;
let searchQuery = '';
let accent = 'en-US';            // 듣기·인식 공통 억양 (중복 선택 제거)
let loopOn = false;
let speakingLang = null, speakToken = 0, speakPhase = null; // 'loading'|'playing'
let recBlobUrl = null, recSeconds = 0, recWpm = 0, lastAccuracy = null;
// Recording/accuracy are bound to the sentence (and accent) they were made
// for; changing sentence clears them so they can't be saved onto a new one.
let recFor = null, accFor = null, recAccent = 'en-US', shownKey = null;
let lastTranscript = '', evalFor = null; // 3단계 평가 입력 (문장에 묶임)
let accentResult = null, accentFor = null, accentGen = 0; // 억양 평가 결과
let recBuf = null; // 억양 평가용 녹음 원본 (문장에 묶임)
let recording = false, recStarting = false, bannerKind = '';
let sttMode = store.get('ps-stt-mode', 'browser') === 'tiny' ? 'tiny' : 'browser';
let tinyBusy = false, tinyGen = 0; // 오프라인 인식 진행 중 + 옛 결과 폐기용 세대
let lastRecBuf = null, lastRecKey = null, lastRecAccent = 'en-US'; // 인식 재시도용 녹음 보관
let recStartToken = 0, recStartingAt = 0, recStartTimer = 0;
const REC_START_TIMEOUT_MS = 15000;

function banner(msg, kind) {
  const b = $('banner'); bannerKind = msg ? (kind || 'info') : '';
  if (msg) { b.textContent = msg; b.hidden = false; } else b.hidden = true;
}
// 음성 안내(불러오는 중/대체 재생)는 다음 재생이 성공하면 지운다.
// 다른 종류의 배너(녹음 오류 등)는 건드리지 않는다.
function clearVoiceBanner() { if (bannerKind === 'voice') banner(''); }
function pool() { return category === 'custom' ? custom : D.SENTENCES.filter(s => s.category === category); }
function sentences() {
  if (!searchQuery) return pool();
  return L.filterSentences([...D.SENTENCES, ...custom], searchQuery);
}
function current() { const list = sentences(); return list[Math.min(index, list.length - 1)] || null; }
const accentName = lang => lang === 'en-GB' ? '영국식' : '미국식';
function sentenceKey() { const cur = current(); return cur ? category + ':' + cur.id + ':' + cur.text : ''; }
// Clear everything tied to the previous sentence.
function resetAttemptState() {
  stopMine(); stopSpeak();
  if (recBlobUrl) URL.revokeObjectURL(recBlobUrl);
  recBlobUrl = null; recSeconds = 0; recWpm = 0; recFor = null;
  lastAccuracy = null; accFor = null; sttAcc.reset();
  lastTranscript = ''; evalFor = null;
  accentResult = null; accentFor = null; accentGen++; recBuf = null;
  $('accentBox').hidden = true;
  tinyGen++; tinyBusy = false; lastRecBuf = null; lastRecKey = null;
  $('tinyRetryBtn').hidden = true; $('recBtn').disabled = false;
  $('playMine').disabled = true;
  $('wpmOut').textContent = '';
  $('sttOut').textContent = '녹음하면 인식 결과와 단어 비교가 여기에 나와요.';
  $('sttLive').textContent = '';
  $('diffOut').innerHTML = '';
  $('evalBox').hidden = true;
  $('recTimer').textContent = '0:00.0';
  $('recStatus').textContent = '준비됐어요. 버튼을 누르고 문장을 따라 말하세요.';
  const cv = $('wave'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
}

// ---------- 문장 ----------
function renderCats() {
  $('catRow').innerHTML = '';
  D.CATEGORIES.forEach(c => {
    const b = document.createElement('button');
    b.className = 'btn cat' + (c.id === category ? ' on' : '');
    b.textContent = c.name;
    b.disabled = recording;
    b.onclick = () => { category = c.id; index = 0; ab = []; searchQuery = ''; $('searchInput').value = ''; render(); };
    $('catRow').appendChild(b);
  });
}

function renderSentencePanels(cur) {
  const text = cur ? cur.text : '문장이 없어요.';
  const ko = cur && cur.ko ? cur.ko : '';
  [['stickySentence', 'stickyKo'], ['recSentence', 'recKo'], ['cmpSentence', 'cmpKo']]
    .forEach(([sid, kid]) => {
      const el = $(sid); el.innerHTML = '';
      L.wordsOf(text).forEach(w => {
        const sp = document.createElement('span'); sp.className = 'w'; sp.textContent = w;
        el.appendChild(sp); el.appendChild(document.createTextNode(' '));
      });
      $(kid).textContent = ko;
    });
  applyKoVisibility();
}
function applyKoVisibility() {
  document.querySelectorAll('.ko-text').forEach(el => { el.hidden = !showKo; });
  $('koToggle').textContent = showKo ? '해석 숨기기' : '해석 보이기';
  $('koToggle').setAttribute('aria-pressed', String(showKo));
}
$('koToggle').onclick = () => { showKo = !showKo; store.set('ps-show-ko', showKo); applyKoVisibility(); };
$('searchInput').addEventListener('input', e => { searchQuery = e.target.value.trim(); index = 0; ab = []; render(); });
$('randomBtn').onclick = () => {
  const list = sentences(); if (!list.length || recording) return;
  let next = Math.floor(Math.random() * list.length);
  if (list.length > 1 && next === index) next = (next + 1) % list.length;
  stopSpeak(); index = next; ab = []; render();
};
// STT가 인식한 단어를 녹음 패널·고정 바 문장에서 밝게 표시
function highlightRecognized(transcript) {
  const heard = new Set(L.wordsOf(transcript).map(L.normWord));
  ['recSentence', 'stickySentence'].forEach(id => {
    $(id).querySelectorAll('.w').forEach(sp => {
      sp.classList.toggle('hl', heard.has(L.normWord(sp.textContent)));
    });
  });
}
function render() {
  renderCats();
  const key = sentenceKey();
  if (shownKey !== null && key !== shownKey && !recording) resetAttemptState();
  shownKey = key;
  updateLoopLabel();
  const list = sentences(), cur = current();
  $('sentIdx').textContent = list.length ? (index + 1) + ' / ' + list.length : '문장 없음';
  $('searchInfo').textContent = searchQuery
    ? `“${searchQuery}” 검색 결과 ${list.length}개 (전체 문장에서 찾음)` : '';
  renderSentencePanels(cur);
  $('delCustomBtn').hidden = !(category === 'custom' && cur);
  $('abClear').hidden = !ab.length;
  const el = $('sentence'); el.innerHTML = '';
  if (!cur) { el.textContent = searchQuery ? '검색 결과가 없어요.' : '아래 “내 문장 추가”에서 문장을 추가해 보세요.'; $('trapBox').innerHTML = ''; $('keyBox').innerHTML = ''; $('sentenceKo').textContent = ''; return; }
  const trapWords = new Set(L.trapTags(cur.text, D.TRAPS).map(t => t.word));
  const cpIdx = new Set(L.accentCheckpoints(cur.text, D.TRAPS).map(cp => cp.index));
  L.wordsOf(cur.text).forEach((w, i) => {
    const s = document.createElement('span');
    s.className = 'w' + (trapWords.has(L.normWord(w)) ? ' trap' : cpIdx.has(i) ? ' cp' : '') +
      (ab.length && i >= Math.min(...ab) && i <= Math.max(...ab) ? ' ab' : '');
    s.textContent = w;
    s.onclick = () => { if (recording) return; stopSpeak(); ab = ab.length >= 2 ? [i] : (ab[0] === i ? [] : [...ab, i]); render(); };
    el.appendChild(s); el.appendChild(document.createTextNode(' '));
  });
  $('sentenceKo').textContent = cur.ko || '';
  $('keyBox').innerHTML = '';
  (cur.keywords || []).forEach(k => {
    const d = document.createElement('span'); d.className = 'keychip';
    const b = document.createElement('b'); b.textContent = k.word;
    d.appendChild(b); d.appendChild(document.createTextNode(' — ' + k.meaning));
    $('keyBox').appendChild(d);
  });
  $('trapBox').innerHTML = '';
  L.trapTags(cur.text, D.TRAPS).forEach(t => {
    const d = document.createElement('span'); d.className = 'trapchip';
    d.textContent = `${t.word} · US ${t.us} / UK ${t.uk} — ${t.note}`;
    $('trapBox').appendChild(d);
  });
  // 억양 체크포인트: 함정 단어 외에 r·t·모음이 갈리는 단어도 미리 보여준다.
  L.accentCheckpoints(cur.text, D.TRAPS)
    .filter(cp => cp.kind !== 'trap')
    .forEach(cp => {
      const d = document.createElement('span'); d.className = 'trapchip cpchip';
      d.textContent = `🎯 ${cp.word} · ${cp.label} — US ${cp.us} / UK ${cp.uk}`;
      $('trapBox').appendChild(d);
    });
  updateWpm();
}
$('prevBtn').onclick = () => { const n = sentences().length; if (n) { stopSpeak(); index = (index - 1 + n) % n; ab = []; render(); } };
$('nextBtn').onclick = () => { const n = sentences().length; if (n) { stopSpeak(); index = (index + 1) % n; ab = []; render(); } };
$('abClear').onclick = () => { stopSpeak(); ab = []; render(); };
function addCustom() {
  const text = $('customInput').value.trim().slice(0, 500); if (!text) return;
  const id = L.uniqueId(custom.map(x => x.id),
    'c' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8));
  custom.push({ id, text, ko: $('customKoInput').value.trim().slice(0, 500), keywords: [], category: 'custom' });
  store.set('ps-custom', custom); $('customInput').value = ''; $('customKoInput').value = ''; searchQuery = ''; $('searchInput').value = '';
  category = 'custom'; index = custom.length - 1; ab = []; render();
}
$('addCustomBtn').onclick = addCustom;
$('customInput').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addCustom(); }
});
$('delCustomBtn').onclick = () => {
  const cur = current(); if (!cur) return;
  custom = custom.filter(s => s.id !== cur.id); store.set('ps-custom', custom);
  index = Math.max(0, index - 1); ab = []; render();
};

// ---------- 1. 듣기 ----------
// 문장 은행 84개는 미국식/영국식 음성을 미리 생성해 앱에 넣어 뒀다
// (voices-us.js / voices-uk.js, Kokoro-82M Apache-2.0, tools/make-voices.py).
// 기기 TTS에 영국식 음성이 없어도 영국식이 그대로 재생된다. 음성 파일은
// 억양별로 처음 재생할 때 한 번만 불러온다(첫 화면 로딩에 안 들어감).
// 내 문장은 미리 만들 수 없어 온라인 TTS(억양 지정)로 읽고, 실패하면
// 기기 음성으로 대신한다. 기기 음성 선택은 그 대체용이다. 대체할 때도
// 다른 억양 음성을 강제로 지정하지 않는다(영국식 요청이 미국식으로 덮인다).
const AUTO_VOICE = 'auto'; // 사용자가 직접 고른 "기기 기본" (미선택과 구분)
let voicePollTimer = 0, voicePollLeft = 0, voiceListFailed = false;
function voicePref(lang) { return store.get(lang === 'en-GB' ? 'ps-voice-uk' : 'ps-voice-us', ''); }
function setVoicePref(lang, key) { store.set(lang === 'en-GB' ? 'ps-voice-uk' : 'ps-voice-us', key); }
function selectedVoiceKey(lang) {
  const sel = $(lang === 'en-GB' ? 'voiceUK' : 'voiceUS');
  return sel ? sel.value : ''; // AUTO_VOICE('auto')도 그대로: 기기 기본 선택
}
function voiceLabel(v) { return `${v.name} (${v.lang})`; }
function fillVoices() {
  // 기기 음성은 내 문장 온라인 TTS가 실패했을 때의 대체용이라,
  // 목록을 못 읽어도 내장 음성 재생에는 영향이 없다.
  if (!('speechSynthesis' in window)) { updateVoiceStatus(); return; }
  const voices = speechSynthesis.getVoices() || [];
  if (!voices.length) {
    // Android Chrome/Samsung Internet often return [] first and do not
    // always fire voiceschanged; poll briefly instead of staying voiceless.
    if (!voicePollTimer && voicePollLeft < 20) {
      voicePollTimer = setInterval(() => {
        voicePollLeft++;
        if ((speechSynthesis.getVoices() || []).length || voicePollLeft >= 20) {
          clearInterval(voicePollTimer); voicePollTimer = 0;
          if ((speechSynthesis.getVoices() || []).length) fillVoices();
          else { voiceListFailed = true; updateVoiceStatus(); }
        }
      }, 500);
    }
    updateVoiceStatus();
    return;
  }
  const groups = L.classifyVoices(voices);
  [['voiceUS', 'en-US'], ['voiceUK', 'en-GB']].forEach(([id, lang]) => {
    const sel = $(id); sel.innerHTML = '';
    const exact = groups[lang];
    const others = [...groups[lang === 'en-GB' ? 'en-US' : 'en-GB'], ...groups.other];
    const add = (value, text) => {
      const o = document.createElement('option');
      o.value = value; o.textContent = text; sel.appendChild(o); return o;
    };
    if (!exact.length)
      add(AUTO_VOICE, `자동 — ${accentName(lang)} 음성 없음 (기기에 ${lang} 요청만)`);
    exact.forEach(v => add(L.voiceKey(v.name, v.lang), voiceLabel(v)));
    others.forEach(v => add(L.voiceKey(v.name, v.lang),
      `${voiceLabel(v)} · 대체 (억양 다름)`));
    if (exact.length) add(AUTO_VOICE, '자동 (기기 기본 음성)');
    if (!sel.options.length) add(AUTO_VOICE, '사용 가능한 영어 보이스 없음');
    // 저장된 선택이 아직 있으면 유지, 없으면 해당 억양 음성 중 가장 좋은 것.
    // 목록이 늦게 도착해도(voiceschanged/폴링) 이 기본값으로 다시 잡힌다.
    const pref = voicePref(lang);
    if (pref && [...sel.options].some(o => o.value === pref)) sel.value = pref;
    else sel.value = exact.length ? L.voiceKey(exact[0].name, exact[0].lang) : AUTO_VOICE;
    sel.onchange = () => { setVoicePref(lang, sel.value); updateVoiceStatus(); };
  });
  updateVoiceStatus();
}
function updateVoiceStatus() {
  const el = $('voiceStatus'); if (!el) return;
  el.innerHTML = '';
  el.classList.remove('warn');
  const line = text => {
    const d = document.createElement('div'); d.textContent = text; el.appendChild(d);
  };
  line('🇺🇸 미국식: 앱 내장 음성 — 기기에 미국식 음성이 없어도 재생돼요');
  line('🇬🇧 영국식: 앱 내장 음성 — 기기에 영국식 음성이 없어도 재생돼요');
  const guide = document.createElement('div'); guide.className = 'vs-guide';
  guide.textContent = '문장 84개는 미리 만든 음성이라 억양이 기기와 무관하게 같아요. ' +
    '처음 열면 미국식·영국식 음성(약 4.2MB)을 기기에 저장하고, 저장이 끝나면 ' +
    '인터넷 없이도 그대로 재생돼요. 저장 전 첫 재생은 음성 파일을 받는 동안 ' +
    '잠깐 기다릴 수 있어요. 내 문장은 온라인 음성으로 읽고(문장이 구글 음성 ' +
    '서버로 전송돼요), 인터넷이 안 되면 아래에서 고른 기기 음성으로 대신 읽어요.';
  el.appendChild(guide);
  // 대체용 기기 음성 상태만 접힌 설정 쪽 안내에 반영한다.
  const fb = $('voiceFallbackNote');
  if (fb) {
    if (!('speechSynthesis' in window)) {
      fb.textContent = '이 브라우저는 기기 음성 합성(TTS)을 지원하지 않아요. ' +
        '내 문장은 온라인 음성으로만 읽을 수 있어요.';
    } else {
      const voices = speechSynthesis.getVoices() || [];
      if (!voices.length) {
        fb.textContent = voiceListFailed
          ? '기기 음성 목록을 읽지 못했어요. 내 문장은 온라인 음성으로 읽고, ' +
            '실패하면 기기 기본 음성으로 대신 읽어요.'
          : '기기 음성 목록을 불러오는 중이에요…';
      } else {
        const st = L.voiceStatus(voices, selectedVoiceKey('en-US'), selectedVoiceKey('en-GB'));
        const name = (lang, pick) => pick.voice && pick.exact ? voiceLabel(pick.voice)
          : pick.voice ? `대체 음성 ${voiceLabel(pick.voice)} (억양 다름)`
          : `${accentName(lang)} 음성 없음 (기기에 ${lang} 요청만)`;
        fb.textContent = `대체용 기기 음성 — 미국식: ${name('en-US', st.us)} · ` +
          `영국식: ${name('en-GB', st.uk)}. 영국식 기기 음성이 없어도 문장 은행은 ` +
          '내장 음성으로 영국식이 나와요. 내 문장까지 기기 음성으로 영국식을 들으려면 ' +
          '안드로이드 설정 → 일반 → 글자 읽어주기 → 음성 데이터 설치에서 ' +
          'English (United Kingdom)을 받으면 돼요.';
      }
    }
  }
  $('accentUS').textContent = '🇺🇸 미국식';
  $('accentUK').textContent = '🇬🇧 영국식';
}
// 재생 음성 지정: 해당 억양 음성이 있을 때만 voice를 지정하고 lang도 그
// 음성의 lang으로 맞춘다. 없으면 voice 없이 lang만 요청한다(다른 억양
// 음성을 강제하면 영국식 요청이 미국식으로 덮인다).
function applyVoice(u, lang) {
  if (!('speechSynthesis' in window)) return null;
  let voices = speechSynthesis.getVoices() || [];
  if (!voices.length) { fillVoices(); voices = speechSynthesis.getVoices() || []; }
  const pick = L.pickVoice(voices, lang, selectedVoiceKey(lang));
  if (pick.voice) {
    u.voice = pick.voice;
    u.lang = L.normalizeVoiceLang(pick.voice.lang) || lang;
  } else {
    u.lang = lang;
  }
  return pick;
}
if ('speechSynthesis' in window) {
  fillVoices();
  if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', fillVoices);
  else speechSynthesis.onvoiceschanged = fillVoices;
} else fillVoices();

function setAccent(lang) {
  if (examRecState === 'listening') return; // 시험 인식 중 억양 변경 방지
  // 재생/로딩 중 억양을 바꾸면 옛 억양 소리가 새 억양인 척 계속 나오지 않게 멈춘다.
  if (speakingLang && speakingLang !== lang) stopSpeak();
  accent = lang;
  $('accentUS').classList.toggle('on', lang === 'en-US');
  $('accentUK').classList.toggle('on', lang === 'en-GB');
  updatePlayLabels();
}
$('accentUS').onclick = () => 
setAccent('en-US');
$('accentUK').onclick = () => setAccent('en-GB');

function loopScope() {
  return ab.length === 2 ? 'A–B 구간' : ab.length === 1 ? 'A부터 끝까지' : '전체 문장';
}
function updateLoopLabel() {
  $('loopBtn').textContent = (loopOn ? '🔁 반복 켜짐' : '🔁 반복 꺼짐') + ' (' + loopScope() + ')';
}
function updatePlayLabels() {
  const loading = speakPhase === 'loading';
  $('playBtn').textContent = speakingLang === accent
    ? (loading ? `⏳ ${accentName(accent)} 음성 불러오는 중… (눌러서 취소)`
               : `■ 정지 (${accentName(accent)} 재생 중)`)
    : `▶ 원문 듣기 (${accentName(accent)})`;
  const cmp = (lang, flag, name, key) =>
    (speakingLang === lang
      ? (loading ? `⏳ ${name} 불러오는 중… ` : `■ ${name} 정지 `)
      : `${flag} ${name} `) + `<span class="kbd">${key}</span>`;
  $('cmpUS').innerHTML = cmp('en-US', '🇺🇸', 'US', '1');
  $('cmpUK').innerHTML = cmp('en-GB', '🇬🇧', 'UK', '2');
  const ep = $('examPlayBtn');
  if (ep && !ep.hidden)
    ep.textContent = loading && speakingLang ? '⏳ 음성 불러오는 중…'
      : speakingLang ? '▶ 다시 듣기 (재생 중)' : '▶ 다시 듣기';
}
function setSpeakPhase(phase, token) {
  if (token !== speakToken) return;
  speakPhase = phase; updatePlayLabels();
}
// 내장 음성 파일은 억양별로 처음 재생할 때 한 번만 불러온다.
// (서비스워커가 미리 저장해 둔 뒤에는 기기 안에서 바로 읽힌다.)
const VOICE_FILES = {
  'en-US': ['voices-us.js?v=ps-accent20270102', 'PSVoiceUS'],
  'en-GB': ['voices-uk.js?v=ps-accent20270102', 'PSVoiceUK']
};
const VOICE_LOAD_TIMEOUT_MS = 30000;
const voiceFilePromises = {};
function builtInVoicesLoaded(lang) { return !!window[VOICE_FILES[lang][1]]; }
function loadBuiltInVoices(lang) {
  const [file, globalName] = VOICE_FILES[lang];
  if (window[globalName]) return Promise.resolve(window[globalName]);
  if (!voiceFilePromises[lang]) {
    voiceFilePromises[lang] = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      let settled = false;
      const finish = (fn, arg) => {
        if (settled) return; settled = true;
        clearTimeout(timer);
        // 실패한 약속을 캐시에 남기면 새로고침 전까지 재시도가 막힌다.
        if (fn === reject) delete voiceFilePromises[lang];
        fn(arg);
      };
      // 응답이 영원히 안 오면(끊긴 연결·캡티브 포털) 버튼이 "재생 중"으로
      // 고착되므로 시간 제한을 둔다. 늦게 도착한 파일은 전역에 남아
      // 다음 재생에서 바로 쓰인다.
      const timer = setTimeout(() => finish(reject, new Error('voice file timeout')),
        VOICE_LOAD_TIMEOUT_MS);
      s.src = file;
      s.onload = () => window[globalName]
        ? finish(resolve, window[globalName])
        : finish(reject, new Error('voice file empty'));
      s.onerror = () => finish(reject, new Error('voice file load'));
      document.head.appendChild(s);
    });
  }
  return voiceFilePromises[lang];
}
const voiceAudio = new Audio();
voiceAudio.preload = 'auto';
voiceAudio.preservesPitch = true;
if ('webkitPreservesPitch' in voiceAudio) voiceAudio.webkitPreservesPitch = true;
let voiceAudioTimer = 0, voiceAudioPrimed = false, voiceAudioSrc = '';
let voiceAudioCleanup = null, voiceArmEndTimer = null;
// iOS는 사용자 탭 안에서 한 번 재생된 오디오 요소만 이후 비동기 재생을
// 허용한다. 음성 파일 로딩이 비동기라 첫 탭에서 무음으로 풀어 둔다.
function primeVoiceAudio() {
  if (voiceAudioPrimed) return;
  voiceAudioPrimed = true;
  try {
    voiceAudioSrc = '';
    voiceAudio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
    const p = voiceAudio.play();
    if (p && p.catch) p.catch(() => {});
    voiceAudio.pause();
  } catch {}
}
function stopVoiceAudio() {
  clearTimeout(voiceAudioTimer); voiceAudioTimer = 0;
  if (voiceAudioCleanup) { voiceAudioCleanup(); voiceAudioCleanup = null; }
  voiceArmEndTimer = null;
  voiceAudio.onended = voiceAudio.onerror = voiceAudio.ontimeupdate = null;
  try { voiceAudio.pause(); } catch {}
}
// src의 start~end 구간만 재생한다. end가 null이면 끝까지. cb(ok)로 알린다.
// onBegin은 실제 소리가 나기 시작할 때 한 번 불린다.
function playSrc(src, start, end, token, cb, onBegin) {
  let settled = false, begun = false;
  const metaTimer = { id: 0 };
  const cleanup = () => {
    clearTimeout(metaTimer.id);
    voiceAudio.removeEventListener('loadedmetadata', begin);
  };
  const done = ok => {
    if (settled) return; settled = true;
    cleanup();
    if (voiceAudioCleanup === cleanup) voiceAudioCleanup = null;
    voiceArmEndTimer = null;
    clearTimeout(voiceAudioTimer); voiceAudioTimer = 0;
    try { voiceAudio.pause(); } catch {}
    if (token === speakToken) cb(ok);
  };
  stopVoiceAudio();
  voiceAudioCleanup = cleanup;
  if (voiceAudioSrc !== src) {
    voiceAudio.src = src;
    voiceAudioSrc = src;
  } else if (voiceAudio.error || voiceAudio.readyState === 0) {
    // 같은 주소를 오류 뒤 다시 재생하면 src 재지정이 없어 메타데이터가
    // 다시 오지 않는다. load()로 다시 불러온다.
    try { voiceAudio.load(); } catch {}
  }
  voiceAudio.onended = () => done(true);
  voiceAudio.onerror = () => done(false);
  if (end != null) {
    voiceAudio.ontimeupdate = () => {
      if (voiceAudio.currentTime >= end) done(true);
    };
  }
  // 구간 끝 타이머는 메타데이터를 기다린 시간이 아니라 실제 재생 시작
  // 기준으로 건다. 로딩이 길었다고 구간이 잘리거나, 끝난 뒤 뒤늦게
  // 재생되는 유령 소리가 나오면 안 된다.
  const armEndTimer = () => {
    clearTimeout(voiceAudioTimer); voiceAudioTimer = 0;
    if (settled || !begun) return;
    const rate = L.clampRate($('rate').value);
    let remain = null;
    if (end != null) remain = (end - voiceAudio.currentTime) / rate;
    else if (Number.isFinite(voiceAudio.duration) && voiceAudio.duration > 0)
      remain = (voiceAudio.duration - voiceAudio.currentTime) / rate + 15;
    if (remain == null) return;
    // timeupdate가 뜸한 기기에서도 구간 끝에서 멈추도록 시간으로도 끊는다.
    // 온라인 음성(end 없음)은 재생이 멈춰 영원히 안 끝나는 경우의 탈출구다.
    voiceAudioTimer = setTimeout(() => done(true),
      Math.max(200, remain * 1000 + 800));
  };
  voiceArmEndTimer = armEndTimer;
  function begin() {
    if (settled || begun || token !== speakToken) return;
    begun = true;
    clearTimeout(metaTimer.id);
    try { voiceAudio.currentTime = start; } catch {}
    voiceAudio.playbackRate = L.clampRate($('rate').value);
    const p = voiceAudio.play();
    if (p && p.catch) p.catch(() => done(false));
    armEndTimer();
    if (onBegin) onBegin();
  }
  if (voiceAudio.readyState >= 1) begin();
  else {
    voiceAudio.addEventListener('loadedmetadata', begin);
    // 온라인 음성이 응답 없이 멈추면 영원히 기다리지 않고 실패로 넘긴다.
    metaTimer.id = setTimeout(() => done(false), 15000);
  }
}
function stopSpeak() {
  speakToken++; speakingLang = null; speakPhase = null;
  stopVoiceAudio();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  updatePlayLabels();
}
// 기기 음성 대체: 해당 억양 음성만 지정하고, 없으면 lang만 요청한다.
// 긴 문장은 나눠 읽고(Chrome 긴 발화 중단 방지), onend가 안 오는
// 경우에도 시간 제한으로 대기를 끝낸다.
function speakWithDeviceVoice(text, lang, token, done, onBegin) {
  if (!('speechSynthesis' in window)) { done(false); return; }
  speechSynthesis.cancel();
  if (speechSynthesis.resume) speechSynthesis.resume();
  const chunks = L.chunkText(text, 180);
  if (!chunks.length) { done(false); return; }
  let settled = false;
  const finish = ok => {
    if (settled) return; settled = true;
    if (token === speakToken) done(ok);
  };
  const speakChunk = i => {
    if (settled || token !== speakToken) return;
    if (i >= chunks.length) { finish(true); return; }
    const u = new SpeechSynthesisUtterance(chunks[i]);
    u.rate = L.clampRate($('rate').value);
    applyVoice(u, lang);
    const watchdog = setTimeout(() => {
      try { speechSynthesis.cancel(); } catch {}
      finish(false);
    }, Math.min(60000, Math.max(10000, chunks[i].length / (10 * u.rate) * 1000 + 10000)));
    u.onend = () => { clearTimeout(watchdog); speakChunk(i + 1); };
    u.onerror = () => { clearTimeout(watchdog); finish(false); };
    speechSynthesis.speak(u);
    if (i === 0 && onBegin) onBegin();
  };
  speakChunk(0);
}
// 문장 하나를 억양으로 재생한다. 은행 문장은 내장 음성, 내 문장은 온라인
// 음성(억양 지정), 둘 다 실패하면 기기 음성. range는 A-B 단어 구간.
// state는 반복 재생 한 묶음이 공유한다: 실패한 경로를 매 반복마다 다시
// 시도해 배너를 반복하거나 파일을 다시 받지 않게 한다.
function playSentence(lang, sentence, range, token, done, state) {
  const st = state || {};
  const text = L.rangeText(sentence.text, range);
  const accentWarn = '기기에 ' + accentName(lang) +
    ' 음성이 없으면 억양이 다르게 들릴 수 있어요.';
  const noteOnce = msg => {
    if (st.noted === msg) return;
    st.noted = msg; banner(msg, 'voice');
  };
  const beginPlaying = () => {
    if (token !== speakToken) return;
    setSpeakPhase('playing', token);
    if (!st.noted) clearVoiceBanner(); // 불러오는 중 안내만 지운다
  };
  const deviceFallback = (note, fallbackText) => {
    if (token !== speakToken) return;
    if (note) noteOnce(note);
    setSpeakPhase('playing', token);
    speakWithDeviceVoice(fallbackText == null ? text : fallbackText, lang, token,
      ok => {
        if (!ok && token === speakToken)
          banner('기기 음성으로도 읽지 못했어요. 다시 눌러 주세요.', 'voice');
        done(ok);
      }, beginPlaying);
  };
  if (sentence.category !== 'custom') {
    if (st.skipBuiltIn) { deviceFallback(null); return; }
    if (!builtInVoicesLoaded(lang)) {
      setSpeakPhase('loading', token);
      banner(accentName(lang) + ' 내장 음성을 불러오는 중이에요 ' +
        '(처음 한 번만, 약 2.1MB). 불러오면 바로 재생돼요.', 'voice');
    }
    loadBuiltInVoices(lang).then(data => {
      if (token !== speakToken) return;
      const clip = data.clips[sentence.id];
      if (!clip) throw new Error('no clip');
      const slice = L.clipSlice(clip, range);
      setSpeakPhase('loading', token);
      playSrc(clip.a, slice.start, slice.end, token,
        ok => {
          if (ok) { done(true); return; }
          st.skipBuiltIn = true;
          deviceFallback('내장 음성 재생에 실패해 기기 음성으로 읽어요. ' + accentWarn);
        }, beginPlaying);
    }).catch(() => {
      if (token !== speakToken) return;
      st.skipBuiltIn = true;
      deviceFallback('내장 음성을 불러오지 못해 기기 음성으로 읽어요. ' +
        '인터넷 연결을 확인해 주세요. ' + accentWarn);
    });
    return;
  }
  // 내 문장: 온라인 음성이 억양을 보장한다. 실패하면 기기 음성으로.
  // 중간 조각에서 실패하면 남은 부분만 기기 음성으로 이어 읽는다.
  const chunks = L.chunkText(text);
  if (!chunks.length) { done(false); return; }
  if (st.skipOnline) { deviceFallback(null); return; }
  const playChunk = i => {
    if (token !== speakToken) return;
    if (i >= chunks.length) { done(true); return; }
    setSpeakPhase('loading', token);
    playSrc(L.onlineTtsUrl(chunks[i], lang), 0, null, token,
      ok => {
        if (ok) { playChunk(i + 1); return; }
        st.skipOnline = true;
        deviceFallback('온라인 음성을 불러오지 못해 기기 음성으로 읽어요. ' + accentWarn,
          chunks.slice(i).join(' '));
      }, beginPlaying);
  };
  playChunk(0);
}
function speak(lang) {
  if (recording) return;
  if (exam) { banner('시험 중에는 원문 듣기를 쓸 수 없어요. 시험을 먼저 끝내 주세요.'); return; }
  if (examRecState === 'listening') return; // 원문 소리가 시험 인식에 섞이지 않게
  if (speakingLang === lang) { stopSpeak(); return; }   // 재생 버튼이 곧 정지 버튼
  const cur = current(); if (!cur) return;
  primeVoiceAudio();
  stopMine();
  clearVoiceBanner();
  const token = ++speakToken;
  speakingLang = lang; speakPhase = null; updatePlayLabels();
  const range = ab.slice();
  const state = {};
  const run = () => {
    if (token !== speakToken) return;
    playSentence(lang, cur, range, token, ok => {
      if (token !== speakToken) return;
      if (!ok) {
        // 실패한 재생을 반복하면 배너와 재시도가 무한히 돈다.
        if (loopOn) setLoop(false);
        speakingLang = null; speakPhase = null; updatePlayLabels();
        return;
      }
      if (loopOn) { setTimeout(run, 500); return; }
      speakingLang = null; speakPhase = null; updatePlayLabels();
    }, state);
  };
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  run();
}
$('playBtn').onclick = () => speak(accent);
$('cmpUS').onclick = () => speak('en-US');
$('cmpUK').onclick = () => speak('en-GB');
function setLoop(on) {
  loopOn = on;
  $('loopBtn').setAttribute('aria-pressed', String(on));
  updateLoopLabel();
}
$('loopBtn').onclick = () => setLoop(!loopOn);
$('rate').oninput = e => {
  $('rateVal').textContent = (+e.target.value).toFixed(2).replace(/0$/, '') + 'x';
  // 재생 중 속도 변경은 바로 반영하고 구간 끝 타이머도 다시 건다.
  if (speakingLang && !voiceAudio.paused) {
    voiceAudio.playbackRate = L.clampRate(e.target.value);
    if (voiceArmEndTimer) voiceArmEndTimer();
  }
};

// ---------- 2. 따라 말하기 (녹음 + STT 동시) ----------
let recorder = null, chunks = [], recStart = 0, stream = null;
let audioCtx = null, analyser = null, rafId = 0, timerId = 0, levelSmooth = 0, livePeaks = [];
let stt = null, sttDead = false, sttActive = false, sttGen = 0;
const sttAcc = L.createTranscriptAccumulator(); // 중복 누적 방지 (logic.js)
let sttRestartTimer = 0, sttStartedAt = 0, sttRapidEnds = 0;

function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return m + ':' + s.toFixed(1).padStart(4, '0');
}
function setRecUI(live, status) {
  $('recPanel').classList.toggle('live', live);
  $('recBtn').classList.toggle('on', live);
  $('recBtn').innerHTML = live
    ? '■ 녹음 정지 <span class="kbd">Space</span>'
    : '● 녹음 시작 <span class="kbd">Space</span>';
  if (status) $('recStatus').textContent = status;
  // 녹음 중에는 충돌하는 버튼 전부 비활성화
  ['prevBtn', 'nextBtn', 'playBtn', 'cmpUS', 'cmpUK', 'accentUS', 'accentUK',
   'loopBtn', 'addCustomBtn', 'delCustomBtn', 'saveAttemptBtn'].forEach(id => { $(id).disabled = live; });
  $('playMine').disabled = live || !recBlobUrl;
  $('sttBrowser').disabled = live; $('sttTiny').disabled = live;
  document.querySelectorAll('#catRow .cat').forEach(b => { b.disabled = live; });
}
function liveDraw() {
  if (!analyser) return;
  const buf = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(buf);
  let sum = 0, peak = 0;
  for (let i = 0; i < buf.length; i++) { sum += buf[i] * buf[i]; peak = Math.max(peak, Math.abs(buf[i])); }
  const rms = Math.sqrt(sum / buf.length);
  levelSmooth = Math.max(rms * 3.2, levelSmooth * 0.88);
  $('levelBar').style.width = Math.min(100, levelSmooth * 100).toFixed(1) + '%';
  livePeaks.push(peak); if (livePeaks.length > 220) livePeaks.shift();
  const cv = $('wave'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  g.strokeStyle = '#2b3d63'; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
  g.fillStyle = '#f87171';
  const bw = W / 220;
  livePeaks.forEach((p, i) => {
    const h = Math.max(3, p * H * 0.92);
    g.fillRect(W - (livePeaks.length - i) * bw, H / 2 - h / 2, Math.max(1, bw - 1), h);
  });
  rafId = requestAnimationFrame(liveDraw);
}
// Leftover recognition (main or exam) still holding the mic makes the
// next start fail or silently do nothing on Android Chrome, where only
// one recognition session can run. Always abort the other side first.
function stopMainSTT() {
  sttGen++; clearTimeout(sttRestartTimer);
  if (stt) { try { stt.abort(); } catch {} stt = null; }
  sttActive = false;
}
function stopExamSTT() {
  examGen++; clearTimeout(examRestartTimer); clearTimeout(examForceTimer);
  if (examSTT) { try { examSTT.abort(); } catch {} examSTT = null; }
  if (examRecState === 'listening') examRecState = 'idle';
  examStopRequested = false;
}
let sttModeGen = 0; // 토글을 오가면 옛 준비 콜백이 상태 문구를 덮지 않게
function paintSttMode() {
  $('sttBrowser').classList.toggle('on', sttMode === 'browser');
  $('sttTiny').classList.toggle('on', sttMode === 'tiny');
  $('sttBrowser').setAttribute('aria-pressed', String(sttMode === 'browser'));
  $('sttTiny').setAttribute('aria-pressed', String(sttMode === 'tiny'));
}
function setSttMode(mode, statusOverride) {
  sttMode = mode; store.set('ps-stt-mode', mode);
  const gen = ++sttModeGen;
  paintSttMode();
  if (mode === 'tiny') {
    $('tinyStatus').textContent = '오프라인 인식 준비 중…';
    window.TinyASR.ensure(msg => {
      if (gen === sttModeGen && sttMode === 'tiny') $('tinyStatus').textContent = msg;
    }).catch(err => {
      if (gen !== sttModeGen || sttMode !== 'tiny') return; // 이미 사용자가 바꿈
      const info = L.tinyErrorInfo(err);
      // 지원 안 되는 브라우저면 브라우저 인식으로 되돌리고, 그 이유를
      // 상태 문구에 남긴다 (되돌리는 호출이 문구를 덮어쓰면 안 됨).
      if (info.fallback) setSttMode('browser', info.message);
      else $('tinyStatus').textContent = info.message + ' 오프라인 인식을 다시 누르면 재시도해요.';
    });
  } else {
    $('tinyStatus').textContent = statusOverride ||
      '브라우저 인식을 써요. 오프라인 인식을 켜면 영어 모델 약 36MB를 한 번만 받아 기기 안에 저장해요.';
  }
}
function sttToggleBlocked() {
  return recording || recStarting || tinyBusy ||
    (typeof examRecState !== 'undefined' && examRecState !== 'idle');
}
$('sttBrowser').onclick = () => { if (!sttToggleBlocked()) setSttMode('browser'); };
$('sttTiny').onclick = () => { if (!sttToggleBlocked()) setSttMode('tiny'); };
// 저장된 선택만 표시하고, 모델 다운로드는 토글을 누르거나 녹음할 때 시작한다
paintSttMode();
if (sttMode === 'tiny')
  $('tinyStatus').textContent = '오프라인 인식이 켜져 있어요. 모델은 녹음할 때 불러와요 (처음 한 번만 약 36MB 다운로드).';

function startSTT(forKey, forAccent) {
  if (sttMode === 'tiny') {
    sttAcc.reset(); sttDead = false;
    $('sttLive').textContent = '녹음 중… 끝나면 기기 안에서 오프라인으로 인식해요.';
    // 준비 실패해도 녹음은 계속하고, 끝난 뒤 인식 단계에서 다시 시도하며 알린다.
    window.TinyASR.ensure(msg => { $('tinyStatus').textContent = msg; })
      .catch(err => { $('tinyStatus').textContent = L.tinyErrorInfo(err).message; });
    return;
  }
  if (sttActive && stt) { try { stt.abort(); } catch {} sttActive = false; } // stale one from last recording
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  sttAcc.reset(); sttDead = false; sttRapidEnds = 0;
  clearTimeout(sttRestartTimer);
  const gen = ++sttGen;
  if (!SR) {
    $('sttLive').textContent = '이 브라우저는 발음 인식을 지원하지 않아 녹음만 합니다. (Chrome/Edge 권장)';
    return;
  }
  stt = new SR();
  stt.lang = forAccent; stt.interimResults = true; stt.continuous = true; stt.maxAlternatives = 1;
  stt.onresult = e => {
    if (gen !== sttGen) return; // stale recognition from a previous recording
    // resultIndex를 믿고 append하면 일부 브라우저에서 같은 final이
    // 반복 누적돼 문장이 무한히 늘어남. 전체 결과에서 매번 재구성한다.
    const snap = sttAcc.update(e.results);
    $('sttLive').textContent = '인식 중: ' + snap.display;
    highlightRecognized(snap.display);
  };
  stt.onerror = e => {
    if (gen !== sttGen) return;
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') {
      sttDead = true;
      $('sttLive').textContent = '발음 인식 권한이 없어 녹음만 계속합니다.';
    }
    // no-speech 등은 무시하고 녹음 계속
  };
  stt.onend = () => {
    if (gen !== sttGen) return; // superseded by a newer recording
    if (recording && !sttDead) {
      // 침묵 등으로 인식이 끊기면 재시작하되, 즉시 반복 종료되면
      // 무한 재시작 루프를 막고 녹음만 계속한다.
      sttRapidEnds = Date.now() - sttStartedAt < 400 ? sttRapidEnds + 1 : 0;
      if (sttRapidEnds >= 5) {
        sttDead = true; sttActive = false;
        $('sttLive').textContent = '발음 인식이 계속 끊겨 녹음만 계속합니다.';
        return;
      }
      sttAcc.beginSession(); // 재시작 후 같은 문장 재전송 시 중복 방지
      clearTimeout(sttRestartTimer);
      sttRestartTimer = setTimeout(() => {
        if (gen !== sttGen || !recording || sttDead) return;
        sttStartedAt = Date.now();
        try { stt.start(); } catch { sttActive = false; }
      }, 250);
    } else { sttActive = false; renderDiff(forKey, forAccent); }
  };
  sttActive = true; sttStartedAt = Date.now();
  try { stt.start(); } catch {
    sttDead = true; sttActive = false;
    $('sttLive').textContent = '발음 인식을 시작하지 못해 녹음만 계속합니다.';
  }
}
function renderDiff(forKey, forAccent, failedMsg) {
  if (forKey !== sentenceKey()) return; // sentence changed: result no longer applies
  const cur = current(); const text = sttAcc.displayText(); // final 없으면 interim 사용
  if (!cur || !text) {
    if (!recording && recSeconds > 0) {
      // 인식 실패와 "말이 안 들림"은 다른 안내여야 한다.
      if (failedMsg) $('sttOut').textContent = failedMsg;
      else if (!sttDead)
        $('sttOut').textContent = '인식된 말이 없어요. 마이크 가까이에서 또렷하게 말해 보세요.';
      lastTranscript = ''; evalFor = forKey; renderEval(); // 속도만이라도 평가
    }
    return;
  }
  lastTranscript = text; evalFor = forKey;
  lastAccuracy = L.accuracy(cur.text, text); accFor = forKey;
  $('sttOut').textContent = `인식: “${text}” · 단어 일치율 ${lastAccuracy}% (${accentName(forAccent)} 인식)`;
  const trapWords = new Set(D.TRAPS.map(t => t.word));
  $('diffOut').innerHTML = '';
  L.wordDiff(cur.text, text).forEach(d => {
    const s = document.createElement('span');
    s.className = d.type + (trapWords.has(L.normWord(d.word)) ? ' traptag' : '');
    s.textContent = (d.type === 'extra' ? '+' : '') + d.word;
    $('diffOut').appendChild(s); $('diffOut').appendChild(document.createTextNode(' '));
  });
  if (!recording) renderEval();
}
// 억양 평가: 녹음을 내장 미국식·영국식 기준 음성과 음향 비교한다.
// 단어 인식과 별개라 STT 방식(브라우저/오프라인)과 무관하게 돈다.
// 내 문장은 기준 음성이 없어 평가할 수 없다고 솔직히 표시한다.
const refFeatCache = new Map(); // 문장 id -> {uk, us} 특징
function clipBytes(clip) {
  const b64 = String(clip.a || '').split(',')[1] || '';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}
async function refFeatures(sentenceId) {
  if (refFeatCache.has(sentenceId)) return refFeatCache.get(sentenceId);
  const [ukVoices, usVoices] = await Promise.all([
    loadBuiltInVoices('en-GB'), loadBuiltInVoices('en-US')]);
  const ukClip = ukVoices.clips[sentenceId], usClip = usVoices.clips[sentenceId];
  if (!ukClip || !usClip) return null;
  const [ukPcm, usPcm] = await Promise.all([
    decodeTo16k(clipBytes(ukClip)), decodeTo16k(clipBytes(usClip))]);
  const ref = {
    uk: L.melFeatures(ukPcm, 16000), us: L.melFeatures(usPcm, 16000),
    ukFracs: ukClip.w, usFracs: usClip.w
  };
  if (!ref.uk || !ref.us) return null;
  refFeatCache.set(sentenceId, ref);
  return ref;
}
async function runAccentEval(forKey, forAccent) {
  const cur = current();
  if (!cur || forKey !== sentenceKey() || !recBuf) return;
  const gen = ++accentGen;
  accentFor = forKey;
  accentResult = { status: 'running', target: forAccent };
  renderAccent();
  try {
    if (cur.category === 'custom') {
      accentResult = { status: 'custom', target: forAccent };
      renderAccent();
      return;
    }
    const [ref, userPcm] = await Promise.all([
      refFeatures(cur.id), decodeTo16k(recBuf.slice(0))]);
    if (gen !== accentGen || forKey !== sentenceKey()) return; // 옛 결과 폐기
    const user = L.melFeatures(userPcm, 16000);
    if (!ref || !user) {
      accentResult = { status: 'too-short', target: forAccent };
      renderAccent();
      return;
    }
    const r = L.accentEvaluate({
      user, uk: ref.uk, us: ref.us,
      ukFracs: ref.ukFracs, usFracs: ref.usFracs,
      text: cur.text, traps: D.TRAPS, target: forAccent
    });
    accentResult = r ? { status: 'done', ...r } : { status: 'too-short', target: forAccent };
  } catch {
    if (gen !== accentGen) return;
    accentResult = { status: 'failed', target: forAccent };
  }
  renderAccent();
}
function renderAccent() {
  const box = $('accentBox');
  if (!box) return;
  if (!accentResult || accentFor !== sentenceKey() || recording) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  const targetName = accentName(accentResult.target);
  const flag = accentResult.target === 'en-GB' ? '🇬🇧' : '🇺🇸';
  $('accentTitle').textContent = `${flag} ${targetName} 억양 평가`;
  const ul = $('accentLines'); ul.innerHTML = '';
  const line = (text, cls) => {
    const li = document.createElement('li');
    if (cls) li.className = cls;
    li.textContent = text; ul.appendChild(li);
  };
  if (accentResult.status === 'running') {
    $('accentScore').textContent = '기준 음성과 비교하는 중…';
    return;
  }
  if (accentResult.status === 'custom') {
    $('accentScore').textContent = '내 문장은 기준 음성이 없어 억양 평가를 할 수 없어요';
    line('문장 은행 문장에서는 미국식·영국식 기준 음성과 비교해 평가해요.');
    return;
  }
  if (accentResult.status === 'too-short') {
    $('accentScore').textContent = '녹음이 너무 짧아 억양을 판정할 수 없어요';
    line('문장 전체를 또렷하게 읽고 다시 녹음해 보세요.');
    return;
  }
  if (accentResult.status === 'failed') {
    $('accentScore').textContent = '억양 평가에 실패했어요';
    line('기준 음성을 불러오지 못했거나 녹음을 읽지 못했어요. 다시 녹음해 보세요.');
    return;
  }
  const r = accentResult;
  const closer = r.verdict === 'uk' ? '영국식 기준 음성에 더 가까워요'
    : r.verdict === 'us' ? '미국식 기준 음성에 더 가까워요'
    : '두 기준 음성과 비슷해 어느 쪽인지 판정하기 어려워요';
  $('accentScore').textContent =
    `${targetName} 가까움 ${r.score}점 — ${closer}`;
  const targetVerdict = r.target === 'en-GB' ? 'uk' : 'us';
  if (!r.checkpoints.length) {
    line('이 문장에는 억양이 갈리는 체크포인트 단어가 없어 전체 비교만 했어요.');
  }
  r.checkpoints.forEach(cp => {
    const judged = cp.verdict === 'uk' ? '🇬🇧 영국식 쪽'
      : cp.verdict === 'us' ? '🇺🇸 미국식 쪽' : '판정 어려움';
    const targetIpa = r.target === 'en-GB' ? cp.uk : cp.us;
    line(`🎯 ${cp.word} (${cp.label}): ${judged} — 목표 ${targetName} ${targetIpa}. ${cp.note}`,
      cp.verdict === 'unclear' ? '' : cp.verdict === targetVerdict ? 'good' : 'bad');
  });
  const bad = r.checkpoints.filter(cp => cp.verdict !== 'unclear' && cp.verdict !== targetVerdict);
  if (bad.length) {
    line(`조언: ${bad.map(cp => `'${cp.word}'`).join(', ')}부터 ${targetName} 원문을 듣고 ` +
      '그 단어만 천천히 따라 말해 보세요. 문장 단어를 눌러 A–B 구간 반복도 돼요.');
  } else if (r.verdict === targetVerdict) {
    line(`조언: 체크포인트가 ${targetName} 쪽으로 나왔어요. 속도를 올려도 유지되는지 해 보세요.`);
  }
}
// 3단계 평가: 점수·등급, 일치율, 속도, 놓친/다르게 인식된 단어,
// 함정 단어 체크, 구체적 조언, 놓친 구간 A-B 반복 연습 버튼.
// 모든 문구는 textContent로만 넣는다 (인식 결과는 사용자 음성 텍스트).
function renderEval() {
  const cur = current();
  if (!cur || evalFor !== sentenceKey() || recording) { $('evalBox').hidden = true; return; }
  const ev = L.evaluateRecording({
    original: cur.text, transcript: lastTranscript,
    actualWpm: recWpm, targetWpm: $('targetWpm').value, traps: D.TRAPS
  });
  $('evalBox').hidden = false;
  $('evalScore').textContent = ev.score == null
    ? '점수를 계산할 수 없어요'
    : `종합 ${ev.score}점 · ${ev.grade.grade}등급 — ${ev.grade.label}`;
  $('evalFormula').textContent = ev.formula +
    ' 속도 점수는 목표 속도에서 멀어질수록 낮아져요.';
  const ul = $('evalLines'); ul.innerHTML = '';
  const line = (text, cls) => {
    const li = document.createElement('li');
    if (cls) li.className = cls;
    li.textContent = text; ul.appendChild(li);
  };
  if (ev.hasTranscript) {
    line(`단어 일치율 ${ev.accuracy}% (${ev.matched}/${ev.total}단어, ${accentName(recAccent)} 인식 기준)`,
      ev.accuracy >= 80 ? 'good' : 'bad');
    line(ev.missed.length
      ? `놓친 단어: ${ev.missed.map(m => m.word).join(', ')}`
      : '놓친 단어: 없어요', ev.missed.length ? 'bad' : 'good');
    line(ev.extra.length
      ? `다르게 인식된 말: ${ev.extra.join(', ')}`
      : '다르게 인식된 말: 없어요', ev.extra.length ? 'bad' : 'good');
  } else {
    line('단어 일치율: 인식 결과가 없어 계산할 수 없어요', 'bad');
  }
  if (ev.actualWpm) {
    const verdict = { fast: '목표보다 빨라요', slow: '목표보다 느려요', ok: '목표와 비슷해요' }[ev.speedVerdict];
    line(`속도 ${ev.actualWpm} WPM · 목표 ${ev.targetWpm} WPM 대비 ` +
      `${ev.wpmDelta >= 0 ? '+' : ''}${ev.wpmDelta} — ${verdict}`,
      ev.speedVerdict === 'ok' ? 'good' : 'bad');
  } else {
    line('속도: 녹음 길이가 없어 계산할 수 없어요', 'bad');
  }
  if (!ev.traps.length) {
    line('함정 단어: 이 문장에는 없어요');
  } else {
    ev.traps.forEach(t => {
      line(`함정 단어 ${t.word}: ${!ev.hasTranscript ? '인식 결과가 없어 확인할 수 없어요'
        : t.heard ? '인식됐어요' : '인식되지 않았어요'} ` +
        `(미국식 ${t.us} / 영국식 ${t.uk} — ${t.note})`,
        ev.hasTranscript ? (t.heard ? 'good' : 'bad') : '');
    });
  }
  ev.advice.forEach(a => line('조언: ' + a));
  const box = $('evalPractice'); box.innerHTML = '';
  ev.practice.forEach(p => {
    const b = document.createElement('button');
    b.className = 'btn practice';
    b.textContent = `▶ '${p.words.join(' ')}' 구간 반복 듣기`;
    b.onclick = () => {
      if (recording) return;
      ab = p.range.slice(); setLoop(true); render(); // A-B 구간 표시 갱신
      stopSpeak(); speak(recAccent);                 // 그 구간만 반복 재생
    };
    box.appendChild(b);
  });
  renderAccent();
}
function resetRecStartUI(status) {
  recStarting = false; recStartingAt = 0; clearTimeout(recStartTimer);
  $('recBtn').disabled = false;
  if (status) $('recStatus').textContent = status;
}
async function toggleRecord() {
  // Every tap explains itself: no silent no-op paths.
  if (recording) {
    $('recStatus').textContent = '녹음을 멈추는 중…';
    try {
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      else onRecStop(recFor, recAccent); // state mismatch: force cleanup
    } catch (e) {
      banner(L.micErrorMessage(e && e.name));
      onRecStop(recFor, recAccent);
    }
    return;
  }
  const supported = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  const blocked = L.recordBlockReason({ exam: !!exam, starting: recStarting, recording, supported });
  if (blocked) {
    banner(blocked);
    $('recStatus').textContent = blocked;
    return;
  }
  stopSpeak(); stopMine(); stopExamSTT(); stopMainSTT();
  recStarting = true; recStartingAt = Date.now();
  const token = ++recStartToken;
  // Button stays enabled so extra taps get feedback instead of silence;
  // the starting flag (not disabled) prevents re-entry.
  $('recBtn').textContent = '마이크 여는 중…';
  $('recStatus').textContent = '마이크 권한을 확인하는 중… 권한 창이 떴다면 “허용”을 눌러 주세요.';
  banner('');
  // getUserMedia can hang forever if the permission prompt is dismissed
  // or ignored (common on Android): reset the stuck flag after a timeout
  // and discard the stream if it arrives late.
  recStartTimer = setTimeout(() => {
    if (token !== recStartToken || !recStarting) return;
    recStartToken++;
    resetRecStartUI('마이크 응답이 없어 시작을 취소했어요. 다시 눌러 주세요.');
    $('recBtn').innerHTML = '● 녹음 시작 <span class="kbd">Space</span>';
    banner('마이크 응답이 없어 시작을 취소했어요. 권한을 허용했는지 확인하고 다시 눌러 주세요.');
  }, REC_START_TIMEOUT_MS);
  const forKey = sentenceKey(), forAccent = accent;
  let micStream;
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    if (token !== recStartToken) return; // timed out meanwhile
    resetRecStartUI('마이크를 열지 못했어요. 다시 눌러 주세요.');
    $('recBtn').innerHTML = '● 녹음 시작 <span class="kbd">Space</span>';
    banner(L.micErrorMessage(e && e.name));
    return;
  }
  if (token !== recStartToken || !recStarting) {
    micStream.getTracks().forEach(t => t.stop()); // late stream after timeout
    return;
  }
  stream = micStream;
  chunks = []; livePeaks = []; levelSmooth = 0; lastAccuracy = null; accFor = null;
  lastTranscript = ''; evalFor = null; $('evalBox').hidden = true;
  accentResult = null; accentFor = null; accentGen++; recBuf = null;
  $('accentBox').hidden = true;
  recFor = forKey; recAccent = forAccent;
  $('diffOut').innerHTML = ''; $('sttLive').textContent = '';
  $('sttOut').textContent = '녹음 중… 끝나면 인식 결과가 여기에 나와요.';
  try {
    // Probe a supported mimeType: assuming webm breaks Safari, assuming
    // mp4 breaks some Android builds; '' lets the browser choose.
    const mime = L.pickRecorderMimeType(
      window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported.bind(MediaRecorder));
    recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
  } catch (e) {
    stream.getTracks().forEach(t => t.stop()); stream = null; recorder = null;
    resetRecStartUI('녹음을 시작하지 못했어요. 다시 눌러 주세요.');
    $('recBtn').innerHTML = '● 녹음 시작 <span class="kbd">Space</span>';
    banner(L.micErrorMessage(e && e.name));
    return;
  }
  recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
  recorder.onstop = () => onRecStop(forKey, forAccent);
  recorder.onerror = e => {
    banner('녹음 중 오류가 났어요' + (e && e.error && e.error.name ? ` (${e.error.name})` : '') +
      '. 다시 녹음해 주세요.');
    if (recording) { try { recorder.stop(); } catch { onRecStop(forKey, forAccent); } }
  };
  // 실시간 레벨·파형. AudioContext created after the getUserMedia await
  // often starts 'suspended' (gesture context lost): resume it or the
  // level meter stays flat and recording looks dead.
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    analyser = audioCtx.createAnalyser(); analyser.fftSize = 2048;
    audioCtx.createMediaStreamSource(stream).connect(analyser);
    liveDraw();
  } catch { analyser = null; }
  // Mic unplugged / taken by a call mid-recording: end cleanly.
  stream.getAudioTracks().forEach(t => {
    t.onended = () => { if (recording) toggleRecord(); };
  });
  recording = true; recStart = Date.now();
  $('recTimer').textContent = '0:00.0';
  timerId = setInterval(() => { $('recTimer').textContent = fmtTime((Date.now() - recStart) / 1000); }, 100);
  setRecUI(true, `🔴 녹음 중 — ${accentName(forAccent)}로 따라 말하세요`);
  try {
    recorder.start();
  } catch (e) {
    recording = false; clearInterval(timerId); cancelAnimationFrame(rafId);
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; analyser = null; }
    resetRecStartUI('녹음을 시작하지 못했어요. 다시 눌러 주세요.');
    setRecUI(false, '녹음을 시작하지 못했어요. 다시 눌러 주세요.');
    banner(L.micErrorMessage(e && e.name));
    return;
  }
  resetRecStartUI();
  // STT is decoupled: its failure never blocks or kills the recording.
  try { startSTT(forKey, forAccent); }
  catch { $('sttLive').textContent = '발음 인식을 시작하지 못해 녹음만 계속합니다.'; }
}
// 녹음 blob을 tinyasr 입력 형식(16kHz mono float)으로 변환
async function decodeTo16k(buf) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  try {
    const audio = await ctx.decodeAudioData(buf);
    const frames = Math.max(1, Math.round(audio.duration * 16000));
    const off = new OfflineAudioContext(1, frames, 16000);
    const src = off.createBufferSource(); src.buffer = audio;
    src.connect(off.destination); src.start();
    const rendered = await off.startRendering();
    return rendered.getChannelData(0).slice();
  } finally { ctx.close().catch(() => {}); }
}
async function onRecStop(forKey, forAccent) {
  if (!recording && !stream && !recorder) return; // duplicate stop event
  recording = false; recStarting = false;
  clearInterval(timerId); cancelAnimationFrame(rafId);
  clearTimeout(sttRestartTimer);
  if (stt) { try { stt.stop(); } catch {} }
  if (stream) stream.getTracks().forEach(t => t.stop());
  if (audioCtx) { try { await audioCtx.close(); } catch {} audioCtx = null; analyser = null; }
  $('levelBar').style.width = '0%';
  recSeconds = (Date.now() - recStart) / 1000;
  $('recTimer').textContent = fmtTime(recSeconds);
  const blob = new Blob(chunks, { type: (recorder && recorder.mimeType) || 'audio/webm' });
  if (recBlobUrl) URL.revokeObjectURL(recBlobUrl);
  recBlobUrl = URL.createObjectURL(blob);
  setRecUI(false, `녹음 완료 (${recSeconds.toFixed(1)}초). 3단계에서 비교해 보세요.`);
  $('recBtn').disabled = false;
  try { updateWpm(); if (sttMode !== 'tiny') renderDiff(forKey, forAccent); } catch {}
  let buf = null;
  try { buf = await blob.arrayBuffer(); await drawWave(buf.slice(0), forKey); }
  catch { banner('파형 분석에 실패했어요. 녹음 재생은 가능합니다.'); }
  // 억양 평가는 인식 방식과 무관하게 녹음 원본으로 돈다.
  recBuf = buf;
  if (buf) runAccentEval(forKey, forAccent);
  if (sttMode === 'tiny') {
    if (!buf) {
      // 녹음 데이터를 읽지 못하면 인식도 못 한다. 조용히 넘기지 않는다.
      $('sttLive').textContent = '녹음 데이터를 읽지 못해 오프라인 인식을 하지 못했어요. 다시 녹음해 주세요.';
      renderDiff(forKey, forAccent, '녹음 데이터를 읽지 못해 인식하지 못했어요.');
      return;
    }
    lastRecBuf = buf; lastRecKey = forKey; lastRecAccent = forAccent;
    await runTinyTranscribe(forKey, forAccent);
  }
}
// 오프라인 인식 실행 (녹음 직후 + 실패 시 재시도 공용).
// 인식 중에는 녹음 버튼을 잠그고 상태를 확실히 보여준다. 문장이 바뀌거나
// 새 녹음이 시작되면(tinyGen 증가) 옛 결과는 버린다.
async function runTinyTranscribe(forKey, forAccent) {
  const gen = ++tinyGen;
  tinyBusy = true;
  $('tinyRetryBtn').hidden = true;
  $('recBtn').disabled = true;
  $('recBtn').textContent = '오프라인 인식 중…';
  $('recStatus').textContent = '오프라인 인식 중… 끝나면 결과가 아래에 나와요.';
  $('sttLive').textContent = window.TinyASR.isReady()
    ? '오프라인 인식 중…'
    : '오프라인 인식 준비 중… (모델을 받는 중이면 시간이 걸려요)';
  try {
    const pcm = await decodeTo16k(lastRecBuf.slice(0));
    const text = await window.TinyASR.transcribe(pcm, (done, msg) => {
      if (gen !== tinyGen) return;
      // 다운로드 진행 문구(msg)와 인식 진행률(done)을 둘 다 보여준다.
      $('sttLive').textContent = msg || ('오프라인 인식 중… ' + Math.round(done * 100) + '%');
      if (msg) $('tinyStatus').textContent = msg;
    });
    if (gen !== tinyGen) return; // 문장 변경/새 녹음으로 폐기됨
    sttAcc.reset();
    sttAcc.update([{ isFinal: true, 0: { transcript: text } }]);
    $('sttLive').textContent = text ? '인식: ' + text : '인식된 말이 없어요.';
    highlightRecognized(text);
    $('recStatus').textContent = '오프라인 인식 완료. 3단계에서 비교해 보세요.';
    renderDiff(forKey, forAccent);
  } catch (err) {
    if (gen !== tinyGen) return;
    const info = L.tinyErrorInfo(err);
    $('sttLive').textContent = info.message;
    $('recStatus').textContent = '오프라인 인식에 실패했어요. 녹음은 남아 있어요.';
    // 녹음이 남아 있으니 다시 녹음하지 않고 인식만 재시도할 수 있다.
    // 지원 안 되는 브라우저면 재시도해도 소용없으니 브라우저 인식으로 돌린다.
    if (info.fallback) setSttMode('browser', info.message);
    else $('tinyRetryBtn').hidden = false;
    sttAcc.reset();
    renderDiff(forKey, forAccent, info.message);
  } finally {
    if (gen === tinyGen) {
      tinyBusy = false;
      $('recBtn').disabled = false;
      $('recBtn').innerHTML = '● 녹음 시작 <span class="kbd">Space</span>';
    }
  }
}
$('tinyRetryBtn').onclick = () => {
  if (tinyBusy || recording || !lastRecBuf || lastRecKey !== sentenceKey()) return;
  runTinyTranscribe(lastRecKey, lastRecAccent);
};
$('recBtn').onclick = toggleRecord;

// ---------- 3. 비교 ----------
const mineAudio = new Audio(); // single instance: re-presses never overlap
function stopMine() {
  try { mineAudio.pause(); mineAudio.currentTime = 0; } catch {}
  $('playMine').innerHTML = '▶ 내 녹음 <span class="kbd">3</span>';
}
mineAudio.onended = stopMine;
$('playMine').onclick = () => {
  if (exam) { banner('시험 중에는 내 녹음을 들을 수 없어요. 시험을 먼저 끝내 주세요.'); return; }
  if (!recBlobUrl || recFor !== sentenceKey() || recording) return;
  if (!mineAudio.paused) { stopMine(); return; } // press again: stop + rewind
  stopSpeak();
  if (mineAudio.src !== recBlobUrl) mineAudio.src = recBlobUrl;
  mineAudio.currentTime = 0;
  $('playMine').innerHTML = '■ 내 녹음 정지 <span class="kbd">3</span>';
  mineAudio.play().catch(stopMine);
};
function updateWpm() {
  const cur = current(); const target = L.clampTargetWpm($('targetWpm').value);
  if (!cur || !recSeconds || recFor !== sentenceKey()) { $('wpmOut').textContent = ''; recWpm = 0; return; }
  recWpm = L.wpm(L.wordsOf(cur.text).length, recSeconds);
  const d = L.wpmDiff(recWpm, target);
  $('wpmOut').textContent = `내 속도 ${recWpm} WPM · 목표 ${target} 대비 ${d >= 0 ? '+' : ''}${d}`;
  // 목표 WPM 변경·녹음 길이 확정 시 평가 점수도 다시 계산
  if (evalFor === sentenceKey() && !recording) renderEval();
}
$('targetWpm').oninput = updateWpm;
$('targetWpm').onchange = e => { e.target.value = L.clampTargetWpm(e.target.value); updateWpm(); };

// 최종 파형 + 피치 윤곽 (자기상관)
async function drawWave(buf, forKey) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  let audio;
  try { audio = await ctx.decodeAudioData(buf); } catch (e) { ctx.close(); throw e; }
  if (forKey !== sentenceKey()) { ctx.close(); return; }
  const data = audio.getChannelData(0), sr = audio.sampleRate;
  recSeconds = audio.duration; $('recTimer').textContent = fmtTime(recSeconds); updateWpm();
  const cv = $('wave'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  const cols = 220, per = Math.max(1, Math.floor(data.length / cols));
  g.fillStyle = '#38bdf8';
  for (let i = 0; i < cols; i++) {
    let mx = 0; for (let j = 0; j < per; j += 16) mx = Math.max(mx, Math.abs(data[i * per + j] || 0));
    const h = Math.max(2, mx * H * 0.42);
    g.fillRect(i * W / cols, H * 0.26 - h / 2, W / cols - 1, h);
  }
  g.strokeStyle = '#f59e0b'; g.lineWidth = 3; g.beginPath();
  let started = false;
  const frame = Math.max(1, Math.floor(sr * 0.04));
  const totalFrames = Math.ceil(data.length / frame);
  // Cap analysed frames (~400) and decimate the autocorrelation inner loop,
  // so a long recording can't freeze the page.
  const step = L.pitchFrameStep(totalFrames, 400);
  for (let f = 0; f < totalFrames; f += step) {
    const seg = data.subarray(f * frame, Math.min(data.length, (f + 1) * frame));
    let energy = 0, samples = 0;
    for (let j = 0; j < seg.length; j += 4) { energy += seg[j] * seg[j]; samples++; }
    if (!samples || energy / samples < 0.0004) { started = false; continue; }
    let best = -Infinity, bestLag = 0;
    const maxLag = Math.min(seg.length - 1, Math.floor(sr / 70));
    for (let lag = Math.floor(sr / 400); lag < maxLag; lag++) {
      let s = 0; for (let j = 0; j + lag < seg.length; j += 4) s += seg[j] * seg[j + lag];
      if (s > best) { best = s; bestLag = lag; }
    }
    if (!bestLag) { started = false; continue; }
    const hz = sr / bestLag;
    const x = f * frame / data.length * W;
    const y = H * 0.95 - (Math.log2(hz / 70) / Math.log2(400 / 70)) * H * 0.38;
    if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y);
  }
  g.stroke();
  ctx.close();
}

// ---------- 기록 ----------
function renderAttempts() {
  // Sentence/memo are user text: textContent only, never innerHTML.
  const ul = $('attempts'); ul.innerHTML = '';
  if (!attempts.length) {
    const li = document.createElement('li');
    li.textContent = '아직 기록이 없어요.';
    ul.appendChild(li);
    return;
  }
  attempts.slice(0, 30).forEach(a => {
    const li = document.createElement('li');
    const head = document.createElement('b');
    head.textContent = a.date;
    li.appendChild(head);
    li.appendChild(document.createTextNode(
      ' · ' + a.mode + ' · ' + a.wpm + ' WPM' +
      (a.accuracy != null ? ' · 일치율 ' + a.accuracy + '%' : '')));
    li.appendChild(document.createElement('br'));
    li.appendChild(document.createTextNode(a.sentence));
    if (a.memo) {
      li.appendChild(document.createElement('br'));
      li.appendChild(document.createTextNode('메모: ' + a.memo));
    }
    ul.appendChild(li);
  });
}
$('saveAttemptBtn').onclick = () => {
  const cur = current(); if (!cur) return;
  const key = sentenceKey();
  const hasRec = !!(recBlobUrl && recFor === key && recSeconds > 0);
  const accuracy = accFor === key ? lastAccuracy : null;
  if (!L.canSaveAttempt(hasRec, accuracy)) {
    banner('저장할 시도가 없어요. 먼저 이 문장을 녹음해 주세요.');
    return;
  }
  updateWpm();
  attempts.unshift({
    date: new Date().toLocaleString('ko-KR'), mode: recAccent, sentence: cur.text,
    wpm: hasRec ? recWpm : 0, accuracy, memo: $('memoInput').value.trim()
  });
  attempts = L.sanitizeAttempts(attempts);
  store.set('ps-attempts', attempts); $('memoInput').value = ''; renderAttempts();
};

// 단축키
document.addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  if (exam) return; // 시험 중 Space/1/2/3/R은 메인 기능과 충돌 (버튼 기본 동작만)
  if (e.code === 'Space') { e.preventDefault(); toggleRecord(); }
  else if (e.key === '1') speak('en-US');
  else if (e.key === '2') speak('en-GB');
  else if (e.key === '3') $('playMine').click();
  else if (e.key.toLowerCase() === 'r') setLoop(!loopOn);
});
document.addEventListener('keyup', e => {
  if (exam) return; // 시험 버튼의 Space 기본 동작(클릭) 허용
  if (e.code === 'Space' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') e.preventDefault();
  }
});

// ---------- 시험 모드 ----------
let exams = L.sanitizeExams(store.get('ps-exams', []));
let exam = null, examSTT = null, examRecStart = 0;
const examAcc = L.createTranscriptAccumulator(); // 중복 누적 방지 (logic.js)
// 발음 시험 녹음 상태기계: idle -> listening -> stopping -> idle
let examRecState = 'idle', examStopRequested = false, examFatalError = '';
let examGen = 0, examStopAt = 0, examFirstResultAt = 0, examLastResultAt = 0;
let examRestartTimer = 0, examForceTimer = 0, examStartedAt = 0, examRapidEnds = 0;
// 오프라인(tinyasr) 발음 시험: 마이크 녹음 -> 끝나면 기기 안에서 인식
let examRecorder = null, examChunks = [], examStream = null, examTimerId = 0;
let examTinyRetryBuf = null; // 인식 실패 시 다시 녹음하지 않고 재인식할 녹음
function stopExamCapture() {
  clearInterval(examTimerId);
  if (examRecorder && examRecorder.state !== 'inactive') {
    examRecorder.onstop = null;
    try { examRecorder.stop(); } catch {}
  }
  examRecorder = null; examChunks = [];
  if (examStream) { examStream.getTracks().forEach(t => t.stop()); examStream = null; }
}
const examTypeName = t => ({ dictation: '받아쓰기', vocab: '단어 퀴즈', pron: '발음 시험' })[t] || t;
function examSpeak(item) {
  // 시험 받아쓰기도 내장 음성(은행 문장) / 온라인 음성(내 문장)을 쓴다.
  // 내장 음성을 못 불러오면 기기 음성으로 대체되고, 그 경우 억양이
  // 다를 수 있다는 배너가 뜬다(playSentence).
  primeVoiceAudio();
  clearVoiceBanner();
  const token = ++speakToken;
  speakingLang = accent; speakPhase = null; updatePlayLabels();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  playSentence(accent, item, [], token, () => {
    if (token !== speakToken) return;
    speakingLang = null; speakPhase = null; updatePlayLabels();
  }, {});
}
function renderExamHistory() {
  const ul = $('examHistory'); ul.innerHTML = '';
  if (!exams.length) { const li = document.createElement('li'); li.textContent = '아직 시험 기록이 없어요.'; ul.appendChild(li); return; }
  exams.slice(0, 20).forEach(x => {
    const li = document.createElement('li');
    li.textContent = `${x.date} · ${examTypeName(x.type)} ${x.count}문제 · ${x.score}점` +
      (x.wrong.length ? ` · 틀린 문장 ${x.wrong.length}개` : '');
    ul.appendChild(li);
  });
}
$('examStartBtn').onclick = () => {
  if (recording || recStarting) { banner('녹음 중에는 시험을 시작할 수 없어요. 녹음을 먼저 멈춰 주세요.'); return; }
  stopMainSTT();
  stopSpeak(); stopMine();
  const type = $('examType').value, count = +$('examCount').value;
  let source = pool().filter(x => type !== 'vocab' || (x.keywords || []).length);
  if (!source.length) source = D.SENTENCES.filter(x => (x.keywords || []).length);
  const items = L.pickExam(source, count);
  if (!items.length) { banner('출제할 문장이 없어요.'); return; }
  exam = { type, items, i: 0, scores: [], wrong: [], answered: false };
  $('examResult').hidden = true; $('examBox').hidden = false;
  $('examStartBtn').hidden = true; $('examQuitBtn').hidden = false;
  document.body.classList.toggle('exam-hide', type === 'dictation');
  showExamQuestion();
  $('examBox').scrollIntoView({ behavior: 'smooth', block: 'start' });
};
$('examQuitBtn').onclick = () => endExam(false);
function endExam(finished) {
  examGen++; // 늦게 도착한 옛 인식 콜백이 새 시험을 채점하지 못하게
  stopSpeak(); // 받아쓰기 음성(로딩 중 포함)이 시험 뒤에 계속 나오지 않게
  stopExamCapture(); examTinyRetryBuf = null;
  clearTimeout(examRestartTimer); clearTimeout(examForceTimer);
  examRecState = 'idle'; examStopRequested = false; examFatalError = '';
  if (examSTT) { try { examSTT.abort(); } catch {} examSTT = null; }
  $('examRecBtn').disabled = false; $('examRecBtn').textContent = '● 녹음 시작';
  $('examRecBtn').classList.remove('on');
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  document.body.classList.remove('exam-hide');
  $('examBox').hidden = true; $('examStartBtn').hidden = false; $('examQuitBtn').hidden = true;
  if (finished && exam) {
    const score = exam.scores.length ? Math.round(exam.scores.reduce((a, b) => a + b, 0) / exam.items.length) : 0;
    $('examScore').textContent = `${examTypeName(exam.type)} 결과: ${score}점 (${exam.items.length}문제)`;
    const ul = $('examWrong'); ul.innerHTML = '';
    if (!exam.wrong.length) { const li = document.createElement('li'); li.textContent = '틀린 문장이 없어요. 완벽합니다!'; ul.appendChild(li); }
    exam.wrong.forEach(w => {
      const li = document.createElement('li');
      const b = document.createElement('button'); b.textContent = w.text;
      b.onclick = () => {
        searchQuery = ''; $('searchInput').value = '';
        category = w.category; ab = [];
        const list = pool(); const idx = list.findIndex(x => x.id === w.id);
        index = idx >= 0 ? idx : 0; render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
      li.appendChild(b);
      if (w.ko) li.appendChild(document.createTextNode(' — ' + w.ko));
      ul.appendChild(li);
    });
    $('examResult').hidden = false;
    exams.unshift({ date: new Date().toLocaleString('ko-KR'), type: exam.type,
      count: exam.items.length, score, wrong: exam.wrong.map(w => w.text) });
    exams = L.sanitizeExams(exams); store.set('ps-exams', exams); renderExamHistory();
  }
  exam = null;
}
function showExamQuestion() {
  stopSpeak(); // 이전 문제 음성이 다음 문제(특히 발음 녹음)에 섞이지 않게
  const item = exam.items[exam.i];
  exam.answered = false; exam.retrying = false;
  examGen++; stopExamCapture(); examTinyRetryBuf = null;
  clearTimeout(examRestartTimer); clearTimeout(examForceTimer);
  examRecState = 'idle'; examStopRequested = false; examFatalError = '';
  examAcc.reset();
  if (examSTT) { try { examSTT.abort(); } catch {} examSTT = null; }
  $('examRecBtn').disabled = false; $('examRecBtn').classList.remove('on');
  $('examProgress').textContent = `${examTypeName(exam.type)} · ${exam.i + 1} / ${exam.items.length}문제`;
  $('examFeedback').textContent = ''; $('examDiff').innerHTML = '';
  $('examNextBtn').hidden = true; $('examNextBtn').disabled = false; $('examChoices').innerHTML = '';
  $('examInput').hidden = exam.type !== 'dictation';
  $('examInput').value = ''; $('examInput').disabled = false;
  $('examPlayBtn').hidden = exam.type !== 'dictation';
  $('examRecBtn').hidden = exam.type !== 'pron';
  $('examRecBtn').textContent = '● 녹음 시작';
  $('examKo').textContent = '';
  if (exam.type === 'dictation') {
    $('examPrompt').textContent = '소리를 듣고 영어로 받아쓰세요. 입력 후 Enter를 누르면 채점해요.';
    examSpeak(item);
    setTimeout(() => $('examInput').focus(), 50);
  } else if (exam.type === 'vocab') {
    const q = L.vocabChoices(item, [...D.SENTENCES, ...custom]);
    exam.currentQ = q;
    $('examPrompt').textContent = q ? `“${q.word}”의 뜻은?` : '문제를 만들 수 없어요.';
    $('examKo').textContent = item.text;
    (q ? q.choices : []).forEach(choice => {
      const b = document.createElement('button'); b.className = 'btn'; b.textContent = choice;
      b.onclick = () => answerVocab(b, choice);
      $('examChoices').appendChild(b);
    });
  } else {
    $('examPrompt').textContent = item.text;
    $('examKo').textContent = showKo ? (item.ko || '') : '';
    $('examFeedback').textContent = sttMode === 'tiny'
      ? '녹음 버튼을 누르고 문장을 읽으세요. 다시 누르면 기기 안에서 오프라인으로 인식해 채점해요.'
      : '녹음 버튼을 누르고 문장을 읽으세요. 다시 누르면 채점해요.';
    if (sttMode === 'tiny') {
      // 모델을 미리 준비해 첫 문제에서 기다리지 않게 한다.
      const gen = examGen;
      window.TinyASR.ensure(msg => { $('tinyStatus').textContent = msg; })
        .catch(err => {
          if (gen === examGen && exam && examRecState === 'idle')
            $('examFeedback').textContent = L.tinyErrorInfo(err).message;
        });
    }
  }
}
function finishQuestion(score, feedback) {
  if (!exam) return;
  const item = exam.items[exam.i];
  // 첫 채점은 기록, 채점 후 다시 녹음하면 같은 문제 점수를 교체 (이중 계산 없음)
  const applied = L.applyExamScore(exam, item, score);
  if (!applied) return;
  exam.retrying = false; examTinyRetryBuf = null;
  $('examFeedback').textContent = feedback +
    (exam.type === 'pron' ? ' 다시 녹음하면 이 점수가 새 점수로 바뀌어요.' : '');
  if (exam.type === 'pron') {
    $('examRecBtn').disabled = false;
    $('examRecBtn').textContent = '↻ 다시 녹음';
    $('examRecBtn').classList.remove('on');
  }
  $('examNextBtn').textContent = exam.i + 1 >= exam.items.length ? '결과 보기' : '다음 문제';
  $('examNextBtn').hidden = false; $('examNextBtn').disabled = false;
}
function answerVocab(btn, choice) {
  if (!exam || exam.answered) return;
  const q = exam.currentQ, right = choice === q.answer;
  [...$('examChoices').children].forEach(b => {
    b.disabled = true;
    if (b.textContent === q.answer) b.classList.add('right');
    else if (b === btn) b.classList.add('wrong');
  });
  finishQuestion(right ? 100 : 0, right ? '정답이에요!' : `아쉬워요. 정답은 “${q.answer}”입니다.`);
}
$('examPlayBtn').onclick = () => { if (exam) examSpeak(exam.items[exam.i]); };
$('examInput').addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing || !exam || exam.answered) return;
  e.preventDefault();
  const item = exam.items[exam.i], typed = $('examInput').value.trim();
  if (!typed) return;
  $('examInput').disabled = true;
  const score = L.accuracy(item.text, typed);
  $('examDiff').innerHTML = '';
  L.wordDiff(item.text, typed).forEach(d => {
    const sp = document.createElement('span'); sp.className = d.type;
    sp.textContent = (d.type === 'extra' ? '+' : '') + d.word;
    $('examDiff').appendChild(sp); $('examDiff').appendChild(document.createTextNode(' '));
  });
  finishQuestion(score, `${score}점 · 정답: ${item.text}` + (item.ko ? ` (${item.ko})` : ''));
});
function examRecResetUI(msg) {
  examRecState = 'idle'; examStopRequested = false;
  clearInterval(examTimerId);
  if (exam) exam.retrying = false;
  $('examRecBtn').disabled = false;
  $('examRecBtn').textContent = examTinyRetryBuf ? '↻ 다시 인식'
    : exam && exam.answered ? '↻ 다시 녹음' : '● 녹음 시작';
  $('examRecBtn').classList.remove('on');
  if (exam && exam.answered) $('examNextBtn').disabled = false;
  if (msg) $('examFeedback').textContent = msg;
}
function scoreExamPron(gen, qIndex, secondsOverride) {
  if (gen !== examGen || !exam || (exam.answered && !exam.retrying) || exam.i !== qIndex) {
    // Stale callback for the current question must not leave the button
    // stuck disabled on '채점 중…' forever.
    if (exam && exam.i === qIndex && examRecState === 'stopping')
      examRecResetUI('채점을 마치지 못했어요. 다시 녹음해 주세요.');
    return;
  }
  clearTimeout(examForceTimer);
  // final이 확정되지 않았으면 interim이라도 채점 (인식됐는데 0점 방지)
  const transcript = examAcc.displayText();
  if (!transcript) {
    examRecResetUI('인식된 말이 없어요. 마이크 가까이에서 또렷하게 읽고 다시 눌러 주세요.');
    return; // 문제 소모 없이 재시도 가능
  }
  const item = exam.items[qIndex];
  // 속도: 버튼 대기·정지 후 처리 시간을 빼고 실제 말한 구간으로 계산
  const totalSec = Math.max(0.5, ((examStopAt || Date.now()) - examRecStart) / 1000);
  const speechSec = examFirstResultAt && examLastResultAt > examFirstResultAt
    ? (examLastResultAt - examFirstResultAt) / 1000 + 0.5 : 0;
  // 오프라인 모드는 녹음에서 잰 실제 발화 구간(secondsOverride)을 쓴다.
  const seconds = secondsOverride > 0 ? secondsOverride
    : speechSec >= 1 ? Math.min(speechSec, totalSec) : totalSec;
  const acc = L.accuracy(item.text, transcript);
  const myWpm = L.wpm(L.wordsOf(item.text).length, seconds);
  const score = L.pronScore(acc, myWpm, $('targetWpm').value);
  $('examDiff').innerHTML = '';
  L.wordDiff(item.text, transcript).forEach(d => {
    const sp = document.createElement('span'); sp.className = d.type;
    sp.textContent = (d.type === 'extra' ? '+' : '') + d.word;
    $('examDiff').appendChild(sp); $('examDiff').appendChild(document.createTextNode(' '));
  });
  examRecResetUI();
  finishQuestion(score, `${score}점 · 단어 일치율 ${acc}% · 속도 ${myWpm} WPM (목표 ${L.clampTargetWpm($('targetWpm').value)})`);
}
// 오프라인 발음 시험 채점: 보관한 녹음을 인식해 채점한다.
// 실패하면 녹음을 버리지 않고 "다시 인식"으로 재시도할 수 있다.
async function scoreExamTiny(gen, qIndex, buf) {
  try {
    const pcm = await decodeTo16k(buf.slice(0));
    const seconds = L.speechSeconds(pcm, 16000) ||
      Math.max(0.5, (examStopAt - examRecStart) / 1000);
    const text = await window.TinyASR.transcribe(pcm, (done, msg) => {
      if (gen !== examGen) return;
      $('examFeedback').textContent = msg || ('오프라인 인식 중… ' + Math.round(done * 100) + '%');
      if (msg) $('tinyStatus').textContent = msg;
    });
    if (gen !== examGen || !exam || exam.i !== qIndex) return; // 종료/다음 문제로 폐기
    examTinyRetryBuf = null;
    examAcc.reset();
    examAcc.update([{ isFinal: true, 0: { transcript: text } }]);
    scoreExamPron(gen, qIndex, seconds);
  } catch (err) {
    if (gen !== examGen || !exam || exam.i !== qIndex) return;
    const info = L.tinyErrorInfo(err);
    if (info.fallback) {
      examTinyRetryBuf = null;
      setSttMode('browser', info.message);
      examRecResetUI(info.message + ' 브라우저 인식으로 다시 녹음해 주세요.');
    } else {
      examTinyRetryBuf = buf;
      examRecResetUI(info.message + ' 녹음은 남아 있으니 “다시 인식”을 눌러 주세요.');
    }
  }
}
async function startExamTiny() {
  stopMainSTT();
  exam.retrying = !!exam.answered;
  $('examNextBtn').disabled = true;
  examAcc.reset(); examFatalError = ''; examStopRequested = false;
  examTinyRetryBuf = null;
  const gen = ++examGen, qIndex = exam.i;
  examRecState = 'listening'; // 마이크 여는 동안의 중복 탭도 정지로 처리되지 않게 아래서 구분
  $('examRecBtn').disabled = true;
  $('examRecBtn').textContent = '마이크 여는 중…';
  $('examFeedback').textContent = '마이크 권한을 확인하는 중… 권한 창이 떴다면 “허용”을 눌러 주세요.';
  let micStream;
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    if (gen !== examGen) return;
    examRecResetUI(L.micErrorMessage(e && e.name));
    return;
  }
  if (gen !== examGen || !exam || exam.i !== qIndex) {
    micStream.getTracks().forEach(t => t.stop());
    return;
  }
  examStream = micStream; examChunks = [];
  try {
    const mime = L.pickRecorderMimeType(
      window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported.bind(MediaRecorder));
    examRecorder = mime ? new MediaRecorder(examStream, { mimeType: mime })
      : new MediaRecorder(examStream);
  } catch (e) {
    stopExamCapture();
    examRecResetUI(L.micErrorMessage(e && e.name));
    return;
  }
  examRecorder.ondataavailable = e => e.data.size && examChunks.push(e.data);
  examRecorder.onstop = async () => {
    const blob = new Blob(examChunks, { type: (examRecorder && examRecorder.mimeType) || 'audio/webm' });
    stopExamCapture();
    if (gen !== examGen || !exam || exam.i !== qIndex) return;
    let buf = null;
    try { buf = await blob.arrayBuffer(); } catch {}
    if (!buf) { examRecResetUI('녹음 데이터를 읽지 못했어요. 다시 녹음해 주세요.'); return; }
    $('examFeedback').textContent = '오프라인 인식 중…';
    scoreExamTiny(gen, qIndex, buf);
  };
  examRecorder.onerror = () => {
    if (gen !== examGen) return;
    stopExamCapture();
    examRecResetUI('녹음 중 오류가 났어요. 다시 눌러 주세요.');
  };
  examStream.getAudioTracks().forEach(t => {
    t.onended = () => { if (examRecState === 'listening' && gen === examGen) $('examRecBtn').click(); };
  });
  examRecStart = Date.now(); examStopAt = 0;
  try { examRecorder.start(); } catch (e) {
    stopExamCapture();
    examRecResetUI(L.micErrorMessage(e && e.name));
    return;
  }
  $('examRecBtn').disabled = false;
  $('examRecBtn').textContent = '■ 녹음 정지하고 채점';
  $('examRecBtn').classList.add('on');
  const tick = () => {
    if (gen !== examGen || examRecState !== 'listening') return;
    $('examFeedback').textContent = '🔴 녹음 중… ' +
      ((Date.now() - examRecStart) / 1000).toFixed(1) +
      '초 · 문장을 읽으세요. 다 읽으면 버튼을 다시 누르세요. (오프라인 인식)';
  };
  tick(); examTimerId = setInterval(tick, 100);
  // 모델 준비는 녹음과 병행 (실패 안내는 채점 단계에서)
  window.TinyASR.ensure(msg => { $('tinyStatus').textContent = msg; }).catch(() => {});
}
$('examRecBtn').onclick = () => {
  // Blocked taps explain themselves instead of silently doing nothing.
  const blocked = L.examRecordBlockReason(exam, examRecState);
  if (blocked) { $('examFeedback').textContent = blocked; banner(blocked); return; }
  if (sttMode === 'tiny') {
    if (examRecState === 'listening') {
      if (!examRecorder) return; // 마이크 여는 중 (버튼 비활성 상태)
      examRecState = 'stopping'; examStopAt = Date.now();
      clearInterval(examTimerId);
      $('examRecBtn').disabled = true;
      $('examRecBtn').textContent = '채점 중…';
      $('examRecBtn').classList.remove('on');
      $('examFeedback').textContent = '오프라인 인식 중…';
      try { examRecorder.stop(); } catch { stopExamCapture(); examRecResetUI('녹음을 멈추지 못했어요. 다시 눌러 주세요.'); }
      return;
    }
    if (examTinyRetryBuf) { // 인식만 재시도 (다시 녹음하지 않음)
      exam.retrying = !!exam.answered;
      $('examNextBtn').disabled = true;
      examRecState = 'stopping'; examStopAt = examStopAt || Date.now();
      $('examRecBtn').disabled = true;
      $('examRecBtn').textContent = '채점 중…';
      $('examFeedback').textContent = '오프라인 인식 중…';
      scoreExamTiny(examGen, exam.i, examTinyRetryBuf);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      $('examFeedback').textContent = '이 브라우저는 녹음을 지원하지 않아요. 마이크 녹음은 HTTPS 또는 localhost에서만 동작합니다.';
      return;
    }
    startExamTiny();
    return;
  }
  if (examRecState === 'listening') {
    // 다시 누르면 종료·채점. 인식이 자동 재시작 대기 중이면 바로 채점.
    examRecState = 'stopping'; examStopRequested = true; examStopAt = Date.now();
    clearTimeout(examRestartTimer);
    $('examRecBtn').disabled = true;
    $('examRecBtn').textContent = '채점 중…';
    $('examFeedback').textContent = '인식을 마무리하는 중…';
    const gen = examGen, qIndex = exam.i;
    if (examSTT) {
      try { examSTT.stop(); } catch { scoreExamPron(gen, qIndex); return; }
      // onend가 오지 않는 브라우저 대비 강제 채점
      examForceTimer = setTimeout(() => scoreExamPron(gen, qIndex), 1500);
    } else scoreExamPron(gen, qIndex);
    return;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { exam.retrying = false; $('examNextBtn').disabled = false; $('examFeedback').textContent = '이 브라우저는 브라우저 발음 인식을 지원하지 않아요. 2단계에서 오프라인 인식(tinyasr)을 켜면 이 브라우저에서도 발음 시험을 볼 수 있어요.'; return; }
  stopMainSTT(); // 메인 인식이 마이크를 잡고 있으면 시험 인식이 안 열림
  exam.retrying = !!exam.answered; // 채점 후 재녹음이면 점수 교체 모드
  $('examNextBtn').disabled = true; // 재녹음 중 다음 문제로 넘어가면 상태가 꼬임
  examAcc.reset(); examFatalError = ''; examStopRequested = false;
  examRecStart = Date.now(); examStopAt = 0;
  examFirstResultAt = 0; examLastResultAt = 0; examRapidEnds = 0;
  const gen = ++examGen, qIndex = exam.i;
  examSTT = new SR();
  examSTT.lang = accent; examSTT.interimResults = true; examSTT.continuous = true;
  examSTT.maxAlternatives = 1;
  examSTT.onresult = e => {
    if (gen !== examGen || !exam || exam.i !== qIndex) return; // 옛 문제/시험 결과 무시
    // resultIndex append 금지: 전체 결과에서 재구성해야 중복 누적 안 됨
    const snap = examAcc.update(e.results);
    const now = Date.now();
    if (!examFirstResultAt) examFirstResultAt = now;
    examLastResultAt = now;
    $('examFeedback').textContent = '🔴 녹음 중… 인식: ' + snap.display;
  };
  examSTT.onerror = e => {
    if (gen !== examGen) return;
    // 권한/마이크/네트워크 오류는 채점하지 않고 재시도 가능하게
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed')
      examFatalError = '마이크·인식 권한이 필요해요. 허용한 뒤 다시 눌러 주세요.';
    else if (e.error === 'audio-capture')
      examFatalError = '마이크를 찾을 수 없어요. 연결을 확인하고 다시 눌러 주세요.';
    else if (e.error === 'network')
      examFatalError = '인식 서버 연결에 실패했어요. 인터넷을 확인하고 다시 눌러 주세요.';
    // no-speech/aborted 등은 자동 재시작으로 처리
  };
  examSTT.onend = () => {
    if (gen !== examGen) return; // 종료/다음 문제 후 늦게 온 콜백 무시
    if (!exam || (exam.answered && !exam.retrying) || exam.i !== qIndex) return;
    if (examFatalError) {
      const msg = examFatalError; examFatalError = ''; examSTT = null;
      examRecResetUI(msg);
      return;
    }
    if (examStopRequested) { examSTT = null; scoreExamPron(gen, qIndex); return; }
    // 사용자가 멈추기 전 침묵으로 끊긴 경우: 채점하지 말고 자동 재시작.
    // (기존 버그: 끊기자마자 부분 결과로 채점돼 버림)
    examRapidEnds = Date.now() - examStartedAt < 400 ? examRapidEnds + 1 : 0;
    if (examRapidEnds >= 5) {
      examSTT = null;
      examRecResetUI(examAcc.displayText()
        ? '인식이 계속 끊겨요. 다시 눌러 이어서 읽어 주세요.'
        : '인식이 계속 끊겨요. 마이크 권한과 인터넷을 확인하고 다시 눌러 주세요.');
      return;
    }
    examAcc.beginSession(); // 재시작 후 같은 문장 재전송 시 중복 방지
    clearTimeout(examRestartTimer);
    examRestartTimer = setTimeout(() => {
      if (gen !== examGen || examRecState !== 'listening' || examStopRequested) return;
      examStartedAt = Date.now();
      try { examSTT.start(); } catch { examSTT = null; examRecResetUI('인식을 시작하지 못했어요. 다시 눌러 주세요.'); }
    }, 250);
  };
  examRecState = 'listening'; examStartedAt = Date.now();
  $('examFeedback').textContent = '인식을 여는 중…';
  const tryStart = attempt => {
    if (gen !== examGen || examRecState !== 'listening') return;
    try {
      examSTT.start();
      examStartedAt = Date.now();
      $('examRecBtn').textContent = '■ 녹음 정지하고 채점';
      $('examRecBtn').classList.add('on');
      $('examFeedback').textContent = '🔴 녹음 중… 문장을 읽으세요. 다 읽으면 버튼을 다시 누르세요.';
    } catch (e) {
      // Previous recognition may not have fully ended yet (Android):
      // wait and retry once before giving up with a visible reason.
      if (attempt < 1) { setTimeout(() => tryStart(attempt + 1), 350); return; }
      examSTT = null;
      examRecResetUI('인식을 시작하지 못했어요' + (e && e.name ? ` (${e.name})` : '') +
        '. 잠시 뒤 다시 눌러 주세요.');
    }
  };
  tryStart(0);
};
$('examNextBtn').onclick = () => {
  if (!exam || !exam.answered) return;
  $('examNextBtn').disabled = true; // 더블클릭으로 문제 건너뛰기 방지
  exam.i++;
  if (exam.i >= exam.items.length) endExam(true); else showExamQuestion();
};

setAccent('en-US');
render(); renderAttempts(); renderExamHistory();
// 오프라인 저장: 처음 열면 앱 파일과 미국식·영국식 내장 음성(약 4.2MB)을
// 기기에 저장해, 그 뒤에는 인터넷 없이도 문장 84개가 재생된다(sw.js).
// 등록이 실패해도(구형 브라우저·file://) 앱 자체는 그대로 동작한다.
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
