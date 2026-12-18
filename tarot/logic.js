// 타로 로직: 셔플, 오늘의 카드, 종합 리딩
function hashSeed(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rngFromSeed(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function shuffleDeck(deck, rand){
  const r=rand||Math.random, arr=deck.slice();
  for(let i=arr.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
  return arr.map(card=>({card, reversed:r()<0.3}));
}
function dailyCard(deck, dateStr){
  const rand=rngFromSeed(hashSeed('daily-'+dateStr));
  const idx=Math.floor(rand()*deck.length);
  return {card:deck[idx], reversed:rand()<0.3, date:dateStr};
}
function todayStr(d){const t=d||new Date();return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;}
function summarize(question, spread, picks){
  const rev=picks.filter(p=>p.reversed).length;
  const majors=picks.filter(p=>p.card.arcana==='major').length;
  const first=picks[0], last=picks[picks.length-1];
  const tone = rev===0 ? '카드가 모두 정방향으로 놓여, 흐름이 비교적 순조롭게 열려 있습니다.'
    : rev===picks.length ? '카드가 모두 역방향으로 놓여, 지금은 밀어붙이기보다 멈추고 돌아보는 편이 유리한 흐름입니다.'
    : `역방향 카드가 ${rev}장 섞여 있어, 순조로운 흐름 속에서도 점검할 지점이 분명히 있습니다.`;
  const weight = majors>=Math.ceil(picks.length/2) && picks.length>1
    ? '메이저 아르카나가 많이 나와, 가벼운 일상사보다 삶의 큰 흐름과 맞닿은 질문으로 읽힙니다.'
    : '마이너 아르카나 중심이라, 거창한 운명보다 지금의 선택과 태도가 결과를 좌우하는 흐름입니다.';
  const q = question ? `“${question}”라는 질문에 대해, ` : '';
  const arc = picks.length>1
    ? `처음 자리인 ${spread.positions[0].name}의 ${first.card.name}에서 마지막 자리인 ${spread.positions[picks.length-1].name}의 ${last.card.name}으로 이어지는 흐름이 이 리딩의 뼈대입니다.`
    : `${first.card.name} 한 장이 오늘의 핵심을 또렷하게 보여줍니다.`;
  return `${q}${tone} ${weight} ${arc} 카드가 가리키는 방향을 참고하되, 최종 선택은 언제나 당신의 몫입니다.`;
}
if (typeof module!=='undefined') module.exports={hashSeed,rngFromSeed,shuffleDeck,dailyCard,todayStr,summarize};
