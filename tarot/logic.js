// 타로 로직: 셔플, 오늘의 카드, 자리별 해석, 종합 리딩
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

function hasBatchim(word){
  const s=String(word);
  // 숫자 카드 이름(완드 3, 펜타클 10 등)은 한국어 읽기의 받침으로 판단한다: 일·삼·육·칠·팔·십은 받침 있음
  if(/\d$/.test(s)) return /(?:^|\D)10$/.test(s) || '13678'.includes(s[s.length-1]);
  const ch=s.charCodeAt(s.length-1);
  return ch>=0xAC00 && ch<=0xD7A3 && (ch-0xAC00)%28!==0;
}
function iga(w){ return w + (hasBatchim(w)?'이':'가'); }
function eunneun(w){ return w + (hasBatchim(w)?'은':'는'); }

/* ---------- 카테고리 ---------- */
const CATEGORY_LENS = {
  general:{label:'종합', focus:'지금 상황 전체', areaLabel:null},
  love:{label:'연애', focus:'연애와 사람 사이 일', areaLabel:'연애'},
  work:{label:'직업·학업', focus:'일과 공부', areaLabel:'직업·학업'},
  money:{label:'금전', focus:'돈 문제', areaLabel:'금전'},
  health:{label:'건강', focus:'몸과 마음 상태', areaLabel:'조언'},
};
function catOf(category){ return CATEGORY_LENS[category] || CATEGORY_LENS.general; }
function areaLine(card, category){
  if(!card.interp) return '';
  if(category==='love') return card.interp.love;
  if(category==='work') return card.interp.work;
  if(category==='money') return card.interp.money;
  // 건강은 조언 문장이 카드 아래에 따로 나오므로 여기서 반복하지 않는다
  return '';
}

/* ---------- 자리별 해석 ----------
   같은 카드라도 자리에 따라 읽는 법이 달라진다.
   frame: 자리 고유의 도입, close: 그 자리에서의 맺음. */
const POSITION_FRAMES = {
  today:{meaning:'오늘 하루에서 가장 중요한 점', close:'오늘은 이 점을 기억하고 하루를 보내 보세요.'},
  past:{meaning:'지금 상황이 이렇게 된 이유, 즉 예전에 있었던 일', close:'예전 일을 탓하기보다, 그때 배운 것을 지금 써먹어 보세요.'},
  present:{meaning:'지금 바로 앞에 있는 상황과 해야 할 일', close:'지금 이 점을 어떻게 다루느냐에 따라 다음 일이 달라져요.'},
  future:{meaning:'지금처럼 계속하면 앞으로 일어날 가능성이 큰 일', close:'정해진 미래는 아니에요. 지금 선택을 바꾸면 결과도 바뀔 수 있어요.'},
  situation:{meaning:'질문한 일의 중심 상황', close:'먼저 이 상황을 제대로 아는 것이 중요해요.'},
  challenge:{meaning:'일을 어렵게 만드는 문제', close:'이 문제를 피하지 말고, 무엇이 문제인지부터 분명히 해 보세요.'},
  goal:{meaning:'본인이 바라고 있는 것', close:'정말 원하는 것이 맞는지 한 번 확인해 보세요.'},
  foundation:{meaning:'본인도 잘 모르는 속마음이나 오래된 습관', close:'왜 자꾸 같은 일이 반복되는지 생각해 보면 답이 보여요.'},
  recent:{meaning:'최근에 지나간 일의 영향', close:'이미 지나간 일이지만, 아직 지금 일에 영향을 주고 있어요.'},
  near:{meaning:'조만간 일어날 가능성이 큰 일', close:'미리 준비해 두면 당황하지 않아요.'},
  attitude:{meaning:'이 일을 대하는 내 태도', close:'태도는 내가 바꿀 수 있어요. 조금만 바꿔도 일이 달라져요.'},
  environment:{meaning:'주변 사람들과 상황이 나에게 주는 영향', close:'주변 도움을 받을 수 있으면 받고, 방해가 되면 거리를 두세요.'},
  hopes:{meaning:'마음속으로 바라는 것과 걱정하는 것', close:'바라는 것과 걱정이 사실은 같은 일일 수 있어요.'},
  outcome:{meaning:'이 일이 결국 어떻게 될 가능성이 큰지', close:'앞 카드들의 조언을 실천하면 결과를 바꿀 수도 있어요.'},
  relMe:{meaning:'이 관계에서 내 마음과 태도', close:'내 마음부터 솔직히 아는 것이 먼저예요.'},
  relPartner:{meaning:'상대방의 마음과 태도', close:'상대 속마음을 단정하지 말고, 대화로 확인해 보세요.'},
  relBond:{meaning:'지금 두 사람 사이가 어떤 상태인지', close:'지금 사이가 어떤지 솔직히 보는 것이 중요해요.'},
  relObstacle:{meaning:'두 사람 사이를 어렵게 만드는 문제', close:'이 문제를 함께 이야기할 수 있으면 사이가 더 좋아져요.'},
  relOutlook:{meaning:'지금처럼 가면 두 사람 사이가 어떻게 될지', close:'두 사람이 같은 속도로 가는 것이 중요해요.'},
  choiceAPro:{meaning:'첫 번째 선택을 하면 좋은 점', close:'이 좋은 점이 나에게 얼마나 중요한지 따져 보세요.'},
  choiceACon:{meaning:'첫 번째 선택을 하면 힘든 점', close:'이 힘든 점을 견딜 수 있는지 솔직히 생각해 보세요.'},
  choiceBPro:{meaning:'두 번째 선택을 하면 좋은 점', close:'첫 번째 선택의 좋은 점과 나란히 놓고 비교해 보세요.'},
  choiceBCon:{meaning:'두 번째 선택을 하면 힘든 점', close:'이 힘든 점을 알고도 고를 만큼 좋은 점이 큰지 보세요.'},
  choiceAdvice:{meaning:'두 선택지 앞에서 카드가 주는 조언', close:'좋은 점과 힘든 점을 다 본 뒤, 이 조언을 참고해 정해 보세요.'},
  careerStrength:{meaning:'일에서 내가 잘하는 것', close:'잘하는 것을 앞세우는 선택이 유리해요.'},
  careerWeakness:{meaning:'일에서 내가 부족한 것', close:'부족한 점을 인정하고 조금씩 채우면 속도가 달라져요.'},
  careerOpportunity:{meaning:'조만간 올 수 있는 기회', close:'기회가 왔을 때 바로 잡을 수 있게 준비해 두세요.'},
  careerObstacle:{meaning:'일을 막고 있는 문제', close:'무엇이 막고 있는지 알면, 넘을지 돌아갈지 정할 수 있어요.'},
  careerDirection:{meaning:'앞으로 일이 어느 쪽으로 갈지', close:'이 방향으로 작은 일부터 시작해 보세요.'},
  horsePast:{meaning:'지금 상황이 이렇게 된 이유, 즉 예전에 있었던 일', close:'예전 일에서 배운 것을 지금 써먹어 보세요.'},
  horsePresent:{meaning:'지금 바로 앞에 있는 상황과 해야 할 일', close:'지금 이 점을 어떻게 다루느냐가 중요해요.'},
  horseHidden:{meaning:'겉으로는 안 보이지만 영향을 주는 것', close:'이것을 알면 왜 일이 이렇게 되는지 이해가 돼요.'},
  horseObstacle:{meaning:'일을 어렵게 만드는 문제', close:'무엇이 문제인지부터 분명히 해 보세요.'},
  horseEnvironment:{meaning:'주변 사람들과 상황이 주는 영향', close:'도움을 받을 수 있으면 받고, 방해가 되면 거리를 두세요.'},
  horseAdvice:{meaning:'지금 하면 좋은 행동', close:'거창한 결심보다 오늘 바로 할 수 있는 작은 행동이 좋아요.'},
  horseOutcome:{meaning:'이 일이 결국 어떻게 될 가능성이 큰지', close:'조언 카드를 실천하면 결과를 바꿀 수도 있어요.'},
};

function positionReading(pick, position, category){
  const {card, reversed} = pick;
  const frame = POSITION_FRAMES[position.key] || POSITION_FRAMES.today;
  const core = reversed ? card.revShort : card.upShort;
  const lens = catOf(category);
  const parts = [];
  parts.push(`${position.name} 자리는 ${frame.meaning}을 보여 주는 자리예요. 여기에 ${iga(card.name+(reversed?' 역방향':''))} 나왔어요.`);
  parts.push(`쉽게 말하면, ${core} 쪽으로 읽으면 돼요.`);
  const area = areaLine(card, category);
  if(area && category && category!=='general')
    parts.push(`${lens.label} 쪽으로 보면 이래요. ${area}`);
  else if(category==='health')
    parts.push(`건강 쪽으로 보면, 몸이 보내는 신호를 무시하지 말라는 뜻으로 읽어 보세요.`);
  parts.push(frame.close);
  return parts.join(' ');
}

/* ---------- 종합 리딩 (쉬운 말) ---------- */
const SUIT_PLAIN = {
  wands:'일하고 움직이는 카드(완드)',
  cups:'마음과 사람 사이 카드(컵)',
  swords:'생각과 말 카드(소드)',
  pentacles:'돈과 현실 카드(펜타클)',
};
function countBy(arr, fn){ const m={}; arr.forEach(x=>{const k=fn(x); if(k) m[k]=(m[k]||0)+1;}); return m; }

function summarize(question, spread, picks, category){
  const lens = catOf(category);
  const n = picks.length;
  const rev = picks.filter(p=>p.reversed);
  const majors = picks.filter(p=>p.card.arcana==='major');
  const minors = picks.filter(p=>p.card.arcana==='minor');
  const courts = minors.filter(p=>p.card.rank>=11);
  const suitCounts = countBy(minors, p=>p.card.suit);
  const suitEntries = Object.entries(suitCounts).sort((a,b)=>b[1]-a[1]);
  const rankCounts = countBy(picks, p=>p.card.arcana==='minor' ? p.card.rank : null);
  const repeated = Object.entries(rankCounts).filter(([,v])=>v>=2);
  const first = picks[0], last = picks[n-1];
  const nameOf = p => p.card.name + (p.reversed ? ' 역방향' : '');
  const coreOf = p => p.reversed ? p.card.revShort : p.card.upShort;
  const paras = [];

  // 한마디로
  let headline;
  if(rev.length===0) headline = '카드가 모두 똑바로 나왔어요. 일이 비교적 순조롭게 풀릴 가능성이 큽니다.';
  else if(rev.length===n) headline = '카드가 모두 거꾸로 나왔어요. 지금은 무리해서 밀어붙이지 말고, 막힌 곳부터 푸는 게 좋습니다.';
  else if(rev.length > n/2) headline = `카드 ${n}장 중 ${rev.length}장이 거꾸로 나왔어요. 겉으로 보이는 것보다, 먼저 정리할 일이 많다는 뜻입니다.`;
  else headline = `카드 ${n}장 중 ${rev.length}장이 거꾸로 나왔어요. 전체로는 괜찮지만, 꼭 짚고 넘어갈 점이 있습니다.`;
  const q = question ? `“${question}” — ${lens.focus} 쪽으로 카드를 읽어 볼게요. ` : `${lens.focus} 쪽으로 카드를 읽어 볼게요. `;
  paras.push(`한마디로\n${q}${headline}`);

  // 카드들이 말하는 흐름
  const flow = [];
  if(n>1){
    flow.push(`처음 카드인 ${spread.positions[0].name} 자리의 ${eunneun(nameOf(first))} “${coreOf(first)}”${hasBatchim(coreOf(first))?'을':'를'} 말하고, 마지막 카드인 ${spread.positions[n-1].name} 자리의 ${eunneun(nameOf(last))} “${coreOf(last)}”${hasBatchim(coreOf(last))?'을':'를'} 말합니다. 즉, ${coreOf(first)}에서 시작해 ${coreOf(last)} 쪽으로 가는 이야기예요.`);
    if(majors.length===0)
      flow.push('큰 카드(메이저)는 한 장도 없어요. 인생이 크게 바뀌는 일이라기보다, 평소 선택과 태도로 충분히 바꿀 수 있는 일입니다.');
    else if(majors.length>=Math.ceil(n/2))
      flow.push(`큰 카드(메이저)가 ${majors.length}장(${majors.map(p=>p.card.name).join(', ')})이나 나왔어요. 가벼운 일이 아니라, 앞으로 한동안 영향을 줄 중요한 일로 보입니다.`);
    else
      flow.push(`큰 카드인 ${majors.map(p=>p.card.name).join(', ')}이 전체 방향을 정하고, 나머지 카드는 평소 생활에서 일어나는 구체적인 일을 보여 줍니다.`);
    if(suitEntries.length && suitEntries[0][1]>=2 && suitEntries[0][1]>=minors.length/2)
      flow.push(`${SUIT_PLAIN[suitEntries[0][0]]}가 ${suitEntries[0][1]}장으로 가장 많아요. 이 질문에서는 그쪽이 핵심입니다.`);
    else if(minors.length>=3)
      flow.push('카드 종류가 골고루 섞여 있어요. 한쪽만 보지 말고, 일·마음·생각·돈을 함께 챙기는 게 좋습니다.');
    if(courts.length>=2)
      flow.push(`사람을 나타내는 카드가 ${courts.length}장(${courts.map(p=>p.card.name).join(', ')}) 나왔어요. 이 일에는 주변 사람이 중요한 역할을 합니다.`);
    else if(courts.length===1)
      flow.push(`사람을 나타내는 카드인 ${iga(courts[0].card.name)} 나왔어요. 주변 사람 한 명, 또는 내가 취해야 할 태도를 가리킵니다.`);
    if(repeated.length){
      const labels = repeated.map(([r])=>{
        const rank = Number(r);
        const name = (picks.find(p=>p.card.rank===rank)||{}).card?.rankName;
        return rank>=11 ? `${name} 카드` : `숫자 ${rank}`;
      });
      flow.push(`${iga(labels.join(', '))} 반복해서 나왔어요. 그 주제를 특히 신경 쓰라는 뜻입니다.`);
    }
  } else {
    const area = areaLine(first.card, category);
    flow.push(`오늘 카드는 ${nameOf(first)}이에요. 핵심은 “${coreOf(first)}”입니다.`);
    if(area && category && category!=='general') flow.push(`${lens.label} 쪽으로 보면 이래요. ${area}`);
  }

  // 스프레드별 비교를 쉬운 말로
  const at = key => { const i = spread.positions.findIndex(p=>p.key===key); return i>=0 ? picks[i] : null; };
  if(spread.id==='relationship'){
    const me=at('relMe'), partner=at('relPartner'), bond=at('relBond');
    flow.push(`두 사람을 나란히 놓고 보면, 나는 ${nameOf(me)}, 상대는 ${nameOf(partner)}이고, 지금 두 사람 사이는 ${nameOf(bond)} 상태예요. ` +
      (me.reversed===partner.reversed
        ? '두 사람 마음의 방향이 비슷하니, 속도를 맞추는 것이 중요합니다.'
        : '두 사람 마음의 방향이 서로 달라요. 상대가 왜 그렇게 느끼는지 먼저 들어 보는 게 좋습니다.'));
  } else if(spread.id==='choice'){
    const a=[at('choiceAPro'),at('choiceACon')], b=[at('choiceBPro'),at('choiceBCon')];
    const score = pair => pair.reduce((s,p,i)=>s + (i===0 ? (p.reversed?-1:1) : (p.reversed?1:-1))
      + (p.card.arcana==='major' ? (i===0?0.5:-0.5) : 0), 0);
    const sa=score(a), sb=score(b);
    flow.push(`선택 A는 좋은 점이 ${nameOf(a[0])}, 힘든 점이 ${nameOf(a[1])}예요. 선택 B는 좋은 점이 ${nameOf(b[0])}, 힘든 점이 ${nameOf(b[1])}예요. ` +
      (sa===sb ? '카드만으로는 어느 쪽이 낫다고 말하기 어려워요. 조언 카드를 보고, 나에게 더 중요한 것이 무엇인지로 정하세요.'
       : `카드만 놓고 보면 선택 ${sa>sb?'A':'B'} 쪽이 조금 더 순조로워요. 그래도 그쪽의 힘든 점을 견딜 수 있는지가 마지막 판단 기준입니다.`));
  } else if(spread.id==='career'){
    const st=at('careerStrength'), op=at('careerOpportunity'), dir=at('careerDirection');
    flow.push(`일 쪽으로 정리하면 이래요. 내가 잘하는 것은 ${nameOf(st)}, 다가오는 기회는 ${nameOf(op)}, 앞으로 갈 방향은 ${nameOf(dir)}예요. 잘하는 것을 살려 기회를 잡는 그림입니다.`);
  } else if(spread.id==='horseshoe'){
    const hidden=at('horseHidden'), adv=at('horseAdvice');
    flow.push(`겉으로 안 보이는 영향은 ${nameOf(hidden)}이고, 이것을 다루는 방법은 조언 카드인 ${nameOf(adv)}에 나와 있어요.`);
  }
  paras.push(`카드들이 말하는 흐름\n${flow.join(' ')}`);

  // 지금 할 일
  const adviceIdx = spread.positions.findIndex(p=>/advice/i.test(p.key));
  const adviceCard = adviceIdx>=0 && picks[adviceIdx] ? picks[adviceIdx] : last;
  paras.push(`지금 할 일\n${adviceCard.card.advice || '오늘 할 수 있는 작은 일 하나부터 시작해 보세요.'}`);

  // 조심할 점
  let caution = '';
  const challengeIdx = spread.positions.findIndex(p=>p.key==='challenge' || /obstacle/i.test(p.key));
  if(challengeIdx>=0 && picks[challengeIdx])
    caution = `${spread.positions[challengeIdx].name} 자리에 나온 ${iga(nameOf(picks[challengeIdx]))} 가리키는 문제를 가볍게 넘기지 마세요. 핵심은 “${coreOf(picks[challengeIdx])}”입니다. `;
  else if(rev.length)
    caution = `거꾸로 나온 ${rev.map(p=>p.card.name).join(', ')} 카드가 가리키는 막힌 부분을 먼저 확인하세요. `;
  else
    caution = '카드가 좋게 나왔다고 방심하지는 마세요. 좋은 흐름도 가만히 있으면 지나갑니다. ';
  const healthNote = category==='health'
    ? '건강 문제는 카드로 판단하지 말고, 몸이 이상하면 병원에 가서 확인하세요. '
    : '';
  paras.push(`조심할 점\n${caution}${healthNote}카드는 생각을 정리하는 도구일 뿐이에요. 마지막 결정은 본인이 하는 것입니다.`);
  return paras.join('\n\n');
}
if (typeof module!=='undefined') module.exports={hashSeed,rngFromSeed,shuffleDeck,dailyCard,todayStr,summarize,positionReading,areaLine,CATEGORY_LENS,POSITION_FRAMES};
