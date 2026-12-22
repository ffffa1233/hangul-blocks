'use strict';
const L = window.KidsPhoneLogic;
const $ = id => document.getElementById(id);

/* 동물 아바타: 같은 얼굴 틀에 귀 모양만 바꿔 한 그림체로 통일한다. */
function avatarSVG(c){
  const ears = {
    rabbit:'<ellipse cx="34" cy="22" rx="9" ry="20" fill="'+c.color+'"/><ellipse cx="66" cy="22" rx="9" ry="20" fill="'+c.color+'"/><ellipse cx="34" cy="24" rx="4" ry="13" fill="'+c.ear+'"/><ellipse cx="66" cy="24" rx="4" ry="13" fill="'+c.ear+'"/>',
    bear:'<circle cx="26" cy="30" r="13" fill="'+c.ear+'"/><circle cx="74" cy="30" r="13" fill="'+c.ear+'"/><circle cx="26" cy="30" r="6" fill="'+c.color+'"/><circle cx="74" cy="30" r="6" fill="'+c.color+'"/>',
    owl:'<path d="M24 34 L18 14 L40 24 Z" fill="'+c.ear+'"/><path d="M76 34 L82 14 L60 24 Z" fill="'+c.ear+'"/>',
    turtle:'<circle cx="50" cy="16" r="8" fill="'+c.ear+'"/>',
    cat:'<path d="M26 38 L22 14 L44 26 Z" fill="'+c.color+'"/><path d="M74 38 L78 14 L56 26 Z" fill="'+c.color+'"/><path d="M28 32 L26 20 L38 26 Z" fill="'+c.ear+'"/><path d="M72 32 L74 20 L62 26 Z" fill="'+c.ear+'"/>',
    dog:'<ellipse cx="20" cy="48" rx="10" ry="20" fill="'+c.ear+'"/><ellipse cx="80" cy="48" rx="10" ry="20" fill="'+c.ear+'"/>',
    panda:'<circle cx="26" cy="30" r="13" fill="'+c.ear+'"/><circle cx="74" cy="30" r="13" fill="'+c.ear+'"/>',
    penguin:'<path d="M38 18 Q50 6 62 18 Q50 14 38 18Z" fill="'+c.ear+'"/>',
    fox:'<path d="M26 38 L20 10 L46 24 Z" fill="'+c.ear+'"/><path d="M74 38 L80 10 L54 24 Z" fill="'+c.ear+'"/>',
    elephant:'<ellipse cx="16" cy="52" rx="13" ry="18" fill="'+c.ear+'"/><ellipse cx="84" cy="52" rx="13" ry="18" fill="'+c.ear+'"/>'
  }[c.animal] || '';
  const extra = {
    owl:'<circle cx="38" cy="52" r="11" fill="#fff"/><circle cx="62" cy="52" r="11" fill="#fff"/><path d="M45 64 L55 64 L50 71 Z" fill="#e8a13a"/>',
    panda:'<ellipse cx="37" cy="52" rx="8" ry="10" fill="#333"/><ellipse cx="63" cy="52" rx="8" ry="10" fill="#333"/>',
    penguin:'<ellipse cx="50" cy="60" rx="24" ry="26" fill="#fff"/><path d="M44 58 L56 58 L50 65 Z" fill="#e8a13a"/>',
    elephant:'<path d="M46 62 Q50 82 44 88" stroke="'+c.ear+'" stroke-width="9" fill="none" stroke-linecap="round"/>',
    fox:'<path d="M28 66 Q50 96 72 66 Q50 78 28 66Z" fill="#fff"/>',
    turtle:'<path d="M22 34 Q50 18 78 34" stroke="'+c.ear+'" stroke-width="6" fill="none" stroke-linecap="round"/>'
  }[c.animal] || '';
  const eyeColor = c.animal === 'panda' ? '#fff' : '#3d2c1e';
  const mouth = (c.animal === 'owl' || c.animal === 'penguin' || c.animal === 'elephant')
    ? '' : '<path d="M42 68 Q50 75 58 68" stroke="#3d2c1e" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
  return '<svg viewBox="0 0 100 100" role="img" aria-label="'+c.name+'">' + ears +
    '<circle cx="50" cy="56" r="34" fill="'+c.color+'"/>' + extra +
    '<circle cx="38" cy="52" r="4" fill="'+eyeColor+'"/><circle cx="62" cy="52" r="4" fill="'+eyeColor+'"/>' +
    '<circle cx="30" cy="64" r="6" fill="#f6a5b8" opacity=".75"/><circle cx="70" cy="64" r="6" fill="#f6a5b8" opacity=".75"/>' +
    mouth + '</svg>';
}

/* 소리: WebAudio로만 만든다. 외부 파일 없음. */
let audioCtx = null, muted = false, ringTimer = null, vibrateTimer = null;
function ensureAudio(){
  if(!audioCtx){
    const AC = window.AudioContext || window.webkitAudioContext;
    if(AC) audioCtx = new AC();
  }
  if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function tone(freq, start, dur, gain){
  if(muted || !ensureAudio()) return;
  const t = audioCtx.currentTime + start;
  const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
  osc.type = 'sine'; osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.setValueAtTime(gain, t + dur - 0.03);
  g.gain.linearRampToValueAtTime(0, t + dur);
  osc.connect(g).connect(audioCtx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function keyTone(key){
  const pair = L.DTMF[key];
  if(pair){ tone(pair[0], 0, 0.18, 0.08); tone(pair[1], 0, 0.18, 0.08); }
}
function ringback(){ tone(440, 0, 0.9, 0.05); }
function ringtoneMelody(){
  [659, 784, 880, 784, 659, 587, 659].forEach((f, i) => tone(f, i*0.22, 0.2, 0.09));
}
function startRinging(kind){
  stopRinging();
  const play = kind === 'incoming' ? ringtoneMelody : ringback;
  play();
  ringTimer = setInterval(play, kind === 'incoming' ? 2200 : 2400);
  if(kind === 'incoming' && navigator.vibrate){
    navigator.vibrate([300, 200, 300]);
    vibrateTimer = setInterval(() => navigator.vibrate([300, 200, 300]), 2200);
  }
}
function stopRinging(){
  if(ringTimer) clearInterval(ringTimer);
  if(vibrateTimer) clearInterval(vibrateTimer);
  ringTimer = vibrateTimer = null;
  if(navigator.vibrate) navigator.vibrate(0);
}
function speak(text, pitch){
  if(muted || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ko-KR'; u.rate = 0.95; u.pitch = pitch || 1;
  const voice = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('ko'));
  if(voice) u.voice = voice;
  speechSynthesis.speak(u);
}
function stopSpeak(){ if(window.speechSynthesis) speechSynthesis.cancel(); }

/* 화면 상태 */
let state = 'idle';           // idle dialing calling incoming talking ended
let dialed = '';
let call = null;              // L.createCall 결과
let callSeconds = 0, callTimer = null, pendingTimer = null;

function setState(next){
  if(state !== next && !L.canTransition(state, next)) return false;
  state = next;
  return true;
}
function show(screenId){
  for(const id of ['screen-home','screen-dial','screen-call','screen-incoming'])
    $(id).hidden = id !== screenId;
}
function clearTimers(){
  stopRinging(); stopSpeak();
  if(callTimer) clearInterval(callTimer);
  if(pendingTimer) clearTimeout(pendingTimer);
  callTimer = pendingTimer = null;
}
function goHome(){
  clearTimers();
  call = null; dialed = '';
  state = 'idle';
  renderDial();
  show('screen-home');
}

/* 연락처 */
function renderContacts(){
  const box = $('contacts');
  box.textContent = '';
  for(const c of L.CONTACTS){
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'contact';
    btn.setAttribute('aria-label', c.name + '에게 전화하기');
    btn.innerHTML = '<span class="avatar">' + avatarSVG(c) + '</span>' +
      '<span class="cname"></span><span class="cnumber"></span>';
    btn.querySelector('.cname').textContent = c.name;
    btn.querySelector('.cnumber').textContent = c.number;
    btn.addEventListener('click', () => startCall(c));
    box.appendChild(btn);
  }
}

/* 번호판 */
function renderPad(){
  const pad = $('pad');
  pad.textContent = '';
  for(const key of ['1','2','3','4','5','6','7','8','9','*','0','#']){
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'key'; btn.textContent = key;
    btn.setAttribute('aria-label', key + ' 누르기');
    btn.addEventListener('click', () => {
      ensureAudio(); keyTone(key);
      dialed = L.appendDigit(dialed, key);
      renderDial();
    });
    pad.appendChild(btn);
  }
}
function renderDial(){
  const el = $('dial-number');
  el.textContent = dialed ? L.formatNumber(dialed) : '번호를 눌러요';
  el.classList.toggle('empty', !dialed);
}

/* 통화 */
function startCall(contact){
  ensureAudio();
  if(!setState('calling')) return;
  call = L.createCall(contact);
  show('screen-call');
  $('call-avatar').innerHTML = avatarSVG(contact);
  $('call-avatar').classList.remove('talking');
  $('call-name').textContent = contact.name;
  $('call-status').textContent = '전화 거는 중…';
  $('bubble').hidden = true;
  $('my-reply').hidden = true;
  $('replies').textContent = '';
  startRinging('calling');
  pendingTimer = setTimeout(beginTalking, 2600);
}
function beginTalking(){
  if(state !== 'calling' && state !== 'incoming') return;
  stopRinging();
  setState('talking');
  callSeconds = 0;
  updateCallStatus();
  callTimer = setInterval(() => { callSeconds++; updateCallStatus(); }, 1000);
  $('call-avatar').classList.add('talking');
  showLine();
}
function updateCallStatus(){
  $('call-status').textContent = '통화 중 ' + L.formatTime(callSeconds);
}
function showLine(){
  const line = L.currentLine(call);
  const bubble = $('bubble'), replies = $('replies');
  replies.textContent = '';
  if(!line){ endCall(true); return; }
  bubble.hidden = false;
  bubble.textContent = line.say;
  speak(line.say, call.contact.pitch);
  line.replies.forEach((text, i) => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'reply-btn'; btn.textContent = text;
    btn.addEventListener('click', () => {
      ensureAudio(); tone(880, 0, 0.12, 0.06);
      call = L.answerCall(call, i);
      const mine = $('my-reply');
      mine.hidden = false;
      mine.textContent = '내 말: ' + call.lastReply;
      if(call.done) endCall(true);
      else showLine();
    });
    replies.appendChild(btn);
  });
}
function endCall(finished){
  clearTimers();
  if(state === 'talking' || state === 'calling') setState('ended');
  $('call-avatar').classList.remove('talking');
  $('replies').textContent = '';
  $('call-status').textContent = finished ? '통화 끝! 잘했어요' : '전화를 끊었어요';
  const bubble = $('bubble');
  bubble.hidden = false;
  bubble.textContent = finished ? '안녕! 또 전화해요!' : '다음에 또 전화해요!';
  if(finished) speak(bubble.textContent, call ? call.contact.pitch : 1);
  pendingTimer = setTimeout(goHome, 2400);
}

/* 번호로 걸기 */
function dialCall(){
  ensureAudio();
  const result = L.classifyNumber(dialed);
  const hint = $('dial-hint');
  if(result.kind === 'empty'){ hint.textContent = '번호를 먼저 눌러요'; return; }
  if(result.kind === 'short'){ hint.textContent = '번호를 더 눌러 봐요'; tone(330, 0, 0.2, 0.06); return; }
  if(result.kind === 'unknown'){
    hint.textContent = '없는 번호예요. 다른 번호를 눌러 봐요';
    speak('없는 번호예요. 다른 번호를 눌러 봐요', 1);
    tone(330, 0, 0.25, 0.06); tone(262, 0.3, 0.35, 0.06);
    return;
  }
  hint.textContent = '친구 번호는 1111, 2222 처럼 눌러요';
  startCall(result.contact);
}

/* 전화 오기 */
function incomingCall(){
  ensureAudio();
  if(!setState('incoming')) return;
  const contact = L.CONTACTS[Math.floor(Math.random()*L.CONTACTS.length)];
  call = L.createCall(contact);
  show('screen-incoming');
  $('incoming-avatar').innerHTML = avatarSVG(contact);
  $('incoming-name').textContent = contact.name;
  startRinging('incoming');
}
function acceptCall(){
  ensureAudio();
  show('screen-call');
  $('call-avatar').innerHTML = avatarSVG(call.contact);
  $('call-name').textContent = call.contact.name;
  $('my-reply').hidden = true;
  beginTalking();
}
function declineCall(){
  clearTimers();
  call = null;
  state = 'idle';
  show('screen-home');
}

/* 버튼 연결 */
$('open-dial').addEventListener('click', () => {
  ensureAudio();
  if(setState('dialing')){ renderDial(); show('screen-dial'); }
});
$('incoming-btn').addEventListener('click', incomingCall);
$('back-home').addEventListener('click', goHome);
$('call-btn').addEventListener('click', dialCall);
$('delete-btn').addEventListener('click', () => {
  ensureAudio(); tone(520, 0, 0.1, 0.05);
  dialed = L.deleteDigit(dialed);
  renderDial();
});
$('hangup-btn').addEventListener('click', () => endCall(false));
$('accept-btn').addEventListener('click', acceptCall);
$('decline-btn').addEventListener('click', declineCall);
$('mute').addEventListener('click', () => {
  muted = !muted;
  if(muted){ stopRinging(); stopSpeak(); }
  $('mute').textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  $('mute').setAttribute('aria-pressed', String(muted));
});
if(window.speechSynthesis) speechSynthesis.getVoices();

renderContacts();
renderPad();
renderDial();
