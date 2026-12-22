'use strict';
/* 놀이 전화 순수 로직: 연락처, 다이얼, 번호 판정, 통화 상태, 대화.
   진짜 전화번호는 저장하지 않는다. 연락처 번호는 1111 같은 놀이 번호다. */
const CONTACTS = [
  {id:'mom', name:'엄마 토끼', number:'1111', animal:'rabbit', color:'#f6c6d8', ear:'#f28bb4', pitch:1.25,
   lines:['여보세요? 우리 아기, 엄마야!','오늘 뭐 하고 놀았어?','밥은 맛있게 먹었어?','엄마가 꼭 안아 줄게. 사랑해!'],
   replies:[['엄마!','안녕!','보고 싶어요'],['그림 그렸어요','뛰어놀았어요','책 읽었어요'],['네, 맛있어요!','조금 먹었어요','간식 먹고 싶어요'],['저도 사랑해요!','안아 주세요','안녕히 계세요']]},
  {id:'dad', name:'아빠 곰', number:'2222', animal:'bear', color:'#d9b48f', ear:'#a97c50', pitch:0.75,
   lines:['여보세요, 아빠 곰이다!','오늘 신나게 놀았니?','아빠랑 공놀이 할까?','튼튼하게 잘 자라렴. 안녕!'],
   replies:[['아빠!','안녕!','어디예요?'],['네, 신났어요!','조금 놀았어요','또 놀고 싶어요'],['좋아요!','공 가져올게요','뛰어갈게요'],['네!','안녕히 계세요','사랑해요']]},
  {id:'grandma', name:'할머니 부엉이', number:'3333', animal:'owl', color:'#cdb8e8', ear:'#8f74bd', pitch:1.05,
   lines:['여보세요? 할머니란다.','우리 강아지, 잘 지냈니?','할머니가 옛날이야기 해 줄까?','다음에 또 전화하렴. 안녕!'],
   replies:[['할머니!','안녕!','보고 싶어요'],['네, 잘 지냈어요','조금 졸려요','신나요'],['좋아요!','이야기 들려주세요','앉았어요'],['네, 또 전화할게요','안녕히 계세요','사랑해요']]},
  {id:'grandpa', name:'할아버지 거북이', number:'4444', animal:'turtle', color:'#a8d5a2', ear:'#5f9e57', pitch:0.8,
   lines:['여보세요, 할아버지다.','천천히, 또박또박 말해 보렴.','오늘 하늘은 무슨 색이었니?','건강하게 잘 지내렴. 안녕!'],
   replies:[['할아버지!','안녕!','들려요?'],['네, 천천히요','알겠어요','다시 말할게요'],['파란색이요','하얀 구름이요','예뻤어요'],['네!','안녕히 계세요','또 전화할게요']]},
  {id:'cat', name:'친구 고양이', number:'5555', animal:'cat', color:'#f9d976', ear:'#e8a13a', pitch:1.35,
   lines:['야옹! 여보세요, 고양이야!','같이 실뭉치 놀이 할래?','나는 낮잠 자는 게 제일 좋아.','또 놀자, 야옹! 안녕!'],
   replies:[['야옹!','안녕!','고양이야!'],['좋아요!','실 가져올게','뛰어갈게'],['나도 졸려','이불 덮을래','쉬자'],['또 놀자!','안녕!','야옹!']]},
  {id:'dog', name:'강아지 친구', number:'6666', animal:'dog', color:'#f2c094', ear:'#b5713d', pitch:1.15,
   lines:['멍멍! 여보세요, 강아지야!','산책 갈 시간이다, 신나지?','공을 던지면 내가 물어올게!','꼬리 흔들며 인사해. 안녕!'],
   replies:[['멍멍!','안녕!','강아지야!'],['신나!','신발 신을게','나가자!'],['던질게!','잡아 봐!','잘한다!'],['안녕!','또 놀자!','멍멍!']]},
  {id:'panda', name:'판다 이모', number:'7777', animal:'panda', color:'#f4f4f4', ear:'#333333', pitch:1.1,
   lines:['여보세요? 판다 이모야.','대나무 간식 먹어 봤니?','데굴데굴 굴러가는 놀이 할까?','포근하게 잘 자렴. 안녕!'],
   replies:[['이모!','안녕!','판다야!'],['맛있겠다','조금만 먹을래','배불러요'],['좋아요!','데굴데굴!','어지러워요'],['잘 자요','안녕!','또 전화할게요']]},
  {id:'penguin', name:'펭귄 삼촌', number:'8888', animal:'penguin', color:'#b8d8ea', ear:'#33566e', pitch:0.95,
   lines:['여보세요, 펭귄 삼촌이다!','얼음 미끄럼틀 타러 갈까?','뒤뚱뒤뚱 걷는 거 보여 줄게.','시원하게 잘 지내렴. 안녕!'],
   replies:[['삼촌!','안녕!','펭귄이야!'],['좋아요!','미끄러질래요','추워요'],['귀여워요','따라 할게요','뒤뚱뒤뚱'],['네!','안녕!','또 전화할게요']]}
];
const EMERGENCY = {
  '119': {id:'fire', name:'소방관 여우', animal:'fox', color:'#f6b17a', ear:'#d96c2c', pitch:1.0,
    lines:['여보세요, 놀이 소방서예요. 진짜 전화가 아니에요.','불이 나면 어른에게 먼저 알려요.','119는 진짜 급할 때 어른이 누르는 번호예요.','안전하게 놀아요. 안녕!'],
    replies:[['알겠어요','놀이 전화예요','안녕!'],['어른에게 말해요','밖으로 나가요','네!'],['네, 알겠어요','어른이 눌러요','약속해요'],['안녕!','안전해요','고마워요']]},
  '112': {id:'police', name:'경찰관 코끼리', animal:'elephant', color:'#b9c4d6', ear:'#7286a3', pitch:0.85,
    lines:['여보세요, 놀이 경찰서예요. 진짜 전화가 아니에요.','무서운 일이 있으면 어른에게 먼저 말해요.','112는 진짜 급할 때 어른이 누르는 번호예요.','씩씩하게 잘 지내요. 안녕!'],
    replies:[['알겠어요','놀이 전화예요','안녕!'],['어른에게 말해요','도와주세요','네!'],['네, 알겠어요','어른이 눌러요','약속해요'],['안녕!','씩씩해요','고마워요']]}
};
const MAX_DIGITS = 15;
const DTMF = {
  '1':[697,1209],'2':[697,1336],'3':[697,1477],
  '4':[770,1209],'5':[770,1336],'6':[770,1477],
  '7':[852,1209],'8':[852,1336],'9':[852,1477],
  '*':[941,1209],'0':[941,1336],'#':[941,1477]
};
function contactById(id){ return CONTACTS.find(c=>c.id===id) || null; }
function contactByNumber(number){ return CONTACTS.find(c=>c.number===number) || null; }
function appendDigit(current, key){
  if(!Object.prototype.hasOwnProperty.call(DTMF, key)) return current;
  if(current.length >= MAX_DIGITS) return current;
  return current + key;
}
function deleteDigit(current){ return current.slice(0, -1); }
function formatNumber(number){
  if(number.length <= 4) return number;
  if(number.length <= 8) return number.slice(0,4) + '-' + number.slice(4);
  return number.slice(0,4) + '-' + number.slice(4,8) + '-' + number.slice(8);
}
/* 번호 판정: 긴급 놀이 번호 / 연락처 놀이 번호 / 너무 짧음 /
   그 밖에는 번호 해시로 랜덤 캐릭터 또는 없는 번호가 결정된다(같은 번호는 같은 결과). */
function classifyNumber(number){
  const digits = String(number || '').replace(/[^0-9]/g, '');
  if(!digits) return {kind:'empty'};
  if(EMERGENCY[digits]) return {kind:'emergency', contact:EMERGENCY[digits]};
  const contact = contactByNumber(digits);
  if(contact) return {kind:'contact', contact};
  if(digits.length < 3) return {kind:'short'};
  let hash = 0;
  for(const ch of digits) hash = (hash*31 + ch.charCodeAt(0)) % 997;
  if(hash % 4 === 0) return {kind:'unknown'};
  return {kind:'random', contact:CONTACTS[hash % CONTACTS.length]};
}
/* 통화 상태 기계: idle → dialing → calling → talking → ended → idle
   incoming → talking / idle(거절) */
const TRANSITIONS = {
  idle:['dialing','calling','incoming'],
  dialing:['calling','idle'],
  calling:['talking','ended','idle'],
  incoming:['talking','idle'],
  talking:['ended'],
  ended:['idle','dialing','calling']
};
function canTransition(from, to){
  return (TRANSITIONS[from] || []).includes(to);
}
function createCall(contact){
  return {contact, turn:0, done:false};
}
function currentLine(call){
  if(!call || call.done) return null;
  return {say:call.contact.lines[call.turn], replies:call.contact.replies[call.turn].slice()};
}
function answerCall(call, replyIndex){
  if(!call || call.done) return call;
  const replies = call.contact.replies[call.turn];
  if(replyIndex < 0 || replyIndex >= replies.length) return call;
  const turn = call.turn + 1;
  return {...call, turn, lastReply:replies[replyIndex],
    done:turn >= call.contact.lines.length};
}
function formatTime(seconds){
  const m = Math.floor(seconds/60), s = seconds % 60;
  return String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0');
}
const KidsPhoneLogic = {CONTACTS, EMERGENCY, MAX_DIGITS, DTMF, contactById,
  contactByNumber, appendDigit, deleteDigit, formatNumber, classifyNumber,
  canTransition, createCall, currentLine, answerCall, formatTime};
if (typeof module !== 'undefined') module.exports = KidsPhoneLogic;
if (typeof window !== 'undefined') window.KidsPhoneLogic = KidsPhoneLogic;
