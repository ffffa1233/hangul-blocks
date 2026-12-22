'use strict';
/* 놀이 전화: 번호 누르기만. 통화 대화·음성 합성·수신 전화는 없다. */
const L = window.KidsPhoneLogic;
const $ = id => document.getElementById(id);
let number = '';
let state = 'idle'; /* idle | ringing | ended */
let muted = false;
let audioCtx = null;
let ringTimer = null;
let endTimer = null;
let pressTimer = null;
let longPressed = false;

function ensureAudio(){
  if(audioCtx) { if(audioCtx.state === 'suspended') audioCtx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if(AC) audioCtx = new AC();
}
function tone(freq, start, dur, gain){
  if(muted || !audioCtx) return;
  const t = audioCtx.currentTime + start;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(audioCtx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function keyTone(key){
  const pair = L.DTMF[key];
  if(pair){ tone(pair[0], 0, 0.18, 0.08); tone(pair[1], 0, 0.18, 0.08); }
}
function ringback(){ tone(440, 0, 0.9, 0.05); }

function render(){
  $('dial-number').textContent = number ? L.formatNumber(number) : '번호를 눌러요';
  const cards = $('cards');
  cards.innerHTML = '';
  L.digitCards(number).forEach(d => {
    const card = document.createElement('span');
    card.className = 'card';
    card.textContent = d;
    cards.appendChild(card);
  });
  $('call-btn').textContent = state === 'ringing' ? '끊기' : '전화';
  $('call-btn').classList.toggle('hangup', state === 'ringing');
  $('call-btn').disabled = state === 'ended' || (state === 'idle' && !L.canCall(number));
  $('delete-btn').disabled = state !== 'idle' || !number;
}
function setStatus(text){ $('status').textContent = text; }

function pressKey(key){
  if(state !== 'idle') return;
  ensureAudio();
  const next = L.appendDigit(number, key);
  if(next === number) return;
  number = next;
  keyTone(key);
  setStatus('');
  render();
}
function stopRinging(){
  if(ringTimer) clearInterval(ringTimer);
  if(endTimer) clearTimeout(endTimer);
  ringTimer = endTimer = null;
}
function finishCall(){
  stopRinging();
  state = 'ended';
  setStatus('전화가 끝났어요');
  tone(660, 0, 0.15, 0.06); tone(520, 0.18, 0.2, 0.06);
  render();
  endTimer = setTimeout(() => {
    state = 'idle';
    number = L.clearNumber();
    setStatus('');
    render();
  }, 1600);
}
function startCall(){
  if(state === 'ringing'){ finishCall(); return; }
  if(state !== 'idle' || !L.canCall(number)) return;
  ensureAudio();
  state = 'ringing';
  let rings = 0;
  const ring = () => {
    rings++;
    setStatus('뚜르르... '.repeat(rings).trim());
    ringback();
    if(rings >= L.RING_COUNT) finishCall();
  };
  render();
  ring();
  ringTimer = setInterval(ring, 1600);
}
function buildPad(){
  const pad = $('pad');
  L.KEYS.forEach(key => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'key';
    btn.textContent = key;
    btn.setAttribute('aria-label', key + ' 누르기');
    btn.addEventListener('click', () => pressKey(key));
    pad.appendChild(btn);
  });
}
function bindDelete(){
  const btn = $('delete-btn');
  btn.addEventListener('pointerdown', () => {
    longPressed = false;
    pressTimer = setTimeout(() => {
      longPressed = true;
      number = L.clearNumber();
      setStatus('전부 지웠어요');
      render();
    }, 600);
  });
  ['pointerup','pointerleave','pointercancel'].forEach(ev =>
    btn.addEventListener(ev, () => { if(pressTimer) clearTimeout(pressTimer); }));
  btn.addEventListener('click', () => {
    if(longPressed || state !== 'idle') return;
    number = L.deleteDigit(number);
    render();
  });
}
$('call-btn').addEventListener('click', startCall);
$('mute').addEventListener('click', () => {
  muted = !muted;
  $('mute').textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  $('mute').setAttribute('aria-pressed', String(muted));
});
document.addEventListener('keydown', e => {
  if(L.KEYS.includes(e.key)) pressKey(e.key);
  else if(e.key === 'Backspace'){ number = L.deleteDigit(number); render(); }
  else if(e.key === 'Enter') startCall();
});
buildPad();
bindDelete();
render();
