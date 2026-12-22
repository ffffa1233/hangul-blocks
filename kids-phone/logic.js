'use strict';
/* 놀이 전화 순수 로직: 번호 누르기만. 통화 대화·음성 합성은 없다.
   진짜 전화번호는 저장하지 않는다. */
const MAX_DIGITS = 15;
const RING_COUNT = 3;
const DTMF = {
  '1':[697,1209],'2':[697,1336],'3':[697,1477],
  '4':[770,1209],'5':[770,1336],'6':[770,1477],
  '7':[852,1209],'8':[852,1336],'9':[852,1477],
  '*':[941,1209],'0':[941,1336],'#':[941,1477]
};
const KEYS = ['1','2','3','4','5','6','7','8','9','*','0','#'];
function appendDigit(current, key){
  if(!Object.prototype.hasOwnProperty.call(DTMF, key)) return current;
  if(current.length >= MAX_DIGITS) return current;
  return current + key;
}
function deleteDigit(current){ return current.slice(0, -1); }
function clearNumber(){ return ''; }
/* 4자리씩 끊어 보여준다: 01012345678 -> 0101-2345-678 */
function formatNumber(number){
  const parts = [];
  for(let i = 0; i < number.length; i += 4) parts.push(number.slice(i, i + 4));
  return parts.join('-');
}
function digitCards(number){ return number.split(''); }
function canCall(number){ return number.length >= 1; }
/* 상태 기계: idle(누르기) -> ringing(뚜르르) -> ended -> idle */
const TRANSITIONS = {
  idle:['ringing'],
  ringing:['ended','idle'],
  ended:['idle']
};
function canTransition(from, to){
  return (TRANSITIONS[from] || []).includes(to);
}
const KidsPhoneLogic = {MAX_DIGITS, RING_COUNT, DTMF, KEYS, appendDigit,
  deleteDigit, clearNumber, formatNumber, digitCards, canCall, canTransition};
if (typeof module !== 'undefined') module.exports = KidsPhoneLogic;
if (typeof window !== 'undefined') window.KidsPhoneLogic = KidsPhoneLogic;
