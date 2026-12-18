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
  general:{label:'종합', focus:'삶 전반의 흐름', areaLabel:null},
  love:{label:'연애', focus:'마음과 관계의 결', areaLabel:'연애'},
  work:{label:'직업·학업', focus:'일과 공부의 방향', areaLabel:'직업·학업'},
  money:{label:'금전', focus:'돈의 흐름과 선택', areaLabel:'금전'},
  health:{label:'건강', focus:'몸과 마음의 리듬', areaLabel:'조언'},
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
  today:{open:(c,r)=>`오늘 하루를 관통하는 핵심으로 ${iga(c.name+(r?' 역방향':''))} 놓였습니다.`,
         close:()=>`오늘은 이 카드의 기운을 의식하며 하루의 선택을 가늠해 보세요.`},
  past:{open:(c,r)=>`과거 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 지금 상황의 뿌리는 이 카드가 보여주는 지나온 흐름에 닿아 있습니다.`,
         close:(c,r)=>r?`그때 풀리지 않은 매듭이 아직 영향을 주고 있으니, 과거를 탓하기보다 그 경험이 남긴 교훈을 챙기세요.`
                        :`그때 쌓인 경험과 자원이 지금의 당신을 받치고 있는 토대입니다.`},
  present:{open:(c,r)=>`현재 자리에는 ${iga(c.name+(r?' 역방향':''))} 놓였습니다. 지금 이 순간의 상태와 당면한 과제가 이 카드에 응축되어 있습니다.`,
         close:(c,r)=>r?`지금은 흐름이 막혀 있는 지점을 정확히 짚는 것이 먼저이며, 무리한 추진은 오히려 일을 꼬이게 할 수 있습니다.`
                        :`지금의 기운을 어떻게 쓰느냐가 다음 흐름의 방향을 결정합니다.`},
  future:{open:(c,r)=>`미래 자리에는 ${iga(c.name+(r?' 역방향':''))} 기다리고 있습니다. 이는 정해진 운명이 아니라, 지금의 흐름이 이어질 때 다가올 방향입니다.`,
         close:(c,r)=>r?`다가올 어려움은 미리 알면 피하거나 줄일 수 있으니, 지금부터 대비책을 세워 두세요.`
                        :`이 방향으로 나아가려면 현재 자리에서 무엇을 선택해야 하는지 함께 살펴보세요.`},
  situation:{open:(c,r)=>`현재 상황의 중심에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 질문 전체를 관통하는 핵심 에너지가 이 카드입니다.`,
         close:()=>`이 카드의 성격을 이해하는 것이 나머지 카드를 읽는 기준이 됩니다.`},
  challenge:{open:(c,r)=>`가로막는 것 자리에는 ${iga(c.name+(r?' 역방향':''))} 가로놓여 있습니다. 상황을 가로지르는 도전의 정체가 이 카드에 드러납니다.`,
         close:(c,r)=>r?`장애물이 약해지고 있거나, 오히려 그 안에 돌파구가 숨어 있을 수 있습니다.`
                        :`이 도전을 피하지 않고 정면으로 다룰 때 상황 전체가 움직이기 시작합니다.`},
  goal:{open:(c,r)=>`의식하는 목표 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 스스로 바라고 지향하는 방향이 이 카드에 비칩니다.`,
         close:()=>`목표가 분명할수록 선택의 기준도 선명해지니, 정말 원하는 것이 이것인지 확인해 보세요.`},
  foundation:{open:(c,r)=>`무의식의 기반 자리에는 ${iga(c.name+(r?' 역방향':''))} 깔려 있습니다. 겉으로 드러나지 않은 동기와 뿌리가 이 카드에 숨어 있습니다.`,
         close:()=>`이 뿌리를 자각하면, 반복되던 패턴의 이유가 보이기 시작합니다.`},
  recent:{open:(c,r)=>`지나간 흐름 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 최근에 지나온 영향이 아직 현재에 그림자를 드리우고 있습니다.`,
         close:()=>`지나간 일은 바꿀 수 없지만, 그 영향을 어떻게 해석하느냐는 지금의 몫입니다.`},
  near:{open:(c,r)=>`다가올 흐름 자리에는 ${iga(c.name+(r?' 역방향':''))} 다가오고 있습니다. 가까운 시일 안에 마주할 영향이 이 카드입니다.`,
         close:(c,r)=>r?`미리 알고 대비하면 충격을 줄일 수 있는 흐름입니다.`
                        :`이 흐름을 맞이할 준비를 해 두면 기회가 왔을 때 놓치지 않습니다.`},
  attitude:{open:(c,r)=>`나의 태도 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 이 상황에 임하는 당신의 자세와 마음가짐이 이 카드에 비칩니다.`,
         close:()=>`태도는 바꿀 수 있는 변수입니다. 이 카드가 권하는 방향으로 자세를 조정해 보세요.`},
  environment:{open:(c,r)=>`주변 환경 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 타인과 환경이 당신에게 미치는 영향이 이 카드에 드러납니다.`,
         close:(c,r)=>r?`주변의 기대나 압력이 흐름을 막고 있을 수 있으니, 거리를 조절해 보세요.`
                        :`주변의 도움이나 분위기를 잘 활용하면 일이 수월해집니다.`},
  hopes:{open:(c,r)=>`희망과 두려움 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 마음속 깊은 기대와 불안이 이 한 장에 함께 담겨 있습니다.`,
         close:()=>`바라는 것과 두려워하는 것이 사실은 같은 동전의 양면일 수 있습니다.`},
  outcome:{open:(c,r)=>`최종 결과 자리에는 ${iga(c.name+(r?' 역방향':''))} 놓였습니다. 모든 흐름이 모이는 방향이 이 카드로 수렴합니다.`,
         close:(c,r)=>r?`결과가 아쉽게 느껴진다면, 앞자리 카드들이 보여준 선택지를 바꾸는 것으로 흐름을 돌릴 여지가 있습니다.`
                        :`이 결말에 이르기까지 앞자리 카드들의 조언을 하나씩 실천해 보세요.`},
};

function positionReading(pick, position, category){
  const {card, reversed} = pick;
  const frame = POSITION_FRAMES[position.key] || POSITION_FRAMES.today;
  const core = reversed ? card.revShort : card.upShort;
  const lens = catOf(category);
  const parts = [frame.open(card, reversed)];
  parts.push(`이 자리에서 ${eunneun(card.name)} ‘${core}’의 기운으로 읽힙니다.`);
  const area = areaLine(card, category);
  if(area && category && category!=='general')
    parts.push(`${lens.label}의 관점에서 보면, ${area}`);
  else if(category==='health')
    parts.push(`건강의 관점에서는, 이 카드가 가리키는 몸과 마음의 리듬을 살피는 신호로 읽어 보세요.`);
  parts.push(frame.close(card, reversed));
  return parts.join(' ');
}

/* ---------- 종합 리딩 ---------- */
const SUIT_READING = {
  wands:'완드(불)가 두드러져 열정·행동·추진력이 이 질문의 중심 동력입니다. 생각보다 실행이 결과를 만드는 흐름입니다.',
  cups:'컵(물)이 두드러져 감정과 관계, 마음의 결이 이 질문의 핵심입니다. 논리보다 마음이 무엇을 원하는지가 중요합니다.',
  swords:'소드(바람)가 두드러져 생각·판단·말의 힘이 강하게 작용합니다. 진실을 직시하는 태도가 필요하지만, 날카로운 말이 상처가 되지 않도록 조심하세요.',
  pentacles:'펜타클(흙)이 두드러져 현실적인 성과와 돈, 몸의 안정이 이 질문의 무게중심입니다. 느리더라도 단단히 쌓는 방식이 맞습니다.',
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
  const paras = [];

  // 1문단: 질문과 전체 톤
  const q = question ? `“${question}”라는 질문을 ${lens.focus}의 관점에서 읽어 보겠습니다. ` : `${lens.focus}의 관점에서 카드들을 읽어 보겠습니다. `;
  let tone;
  if(rev.length===0) tone = `${n}장의 카드가 모두 정방향으로 놓여, 흐름이 비교적 순조롭게 열려 있는 리딩입니다.`;
  else if(rev.length===n) tone = `${n}장의 카드가 모두 역방향으로 놓였습니다. 지금은 밀어붙이기보다 멈추고 돌아보며 막힌 지점을 푸는 편이 유리한 흐름입니다.`;
  else if(rev.length > n/2) tone = `역방향 카드가 ${rev.length}장으로 절반을 넘어, 겉보기보다 내면에서 정리할 것이 많은 시기로 읽힙니다.`;
  else tone = `역방향 카드가 ${rev.length}장 섞여 있어, 순조로운 흐름 속에서도 점검할 지점이 분명히 있습니다.`;
  paras.push(q + tone);

  // 2문단: 구성 분석 (메이저/슈트/코트/반복 숫자)
  if(n>1){
    const bits = [];
    if(majors.length===0) bits.push('메이저 아르카나가 한 장도 없어, 거창한 운명의 전환보다 일상의 선택과 태도가 결과를 좌우하는 리딩입니다.');
    else if(majors.length>=Math.ceil(n/2)) bits.push(`메이저 아르카나가 ${majors.length}장(${majors.map(p=>p.card.name).join(', ')})이나 나와, 가벼운 일상사를 넘어 삶의 큰 흐름과 맞닿은 질문으로 읽힙니다.`);
    else bits.push(`메이저 아르카나 ${iga(majors.map(p=>p.card.name).join(', '))} 흐름의 큰 방향을 잡아 주고, 나머지는 일상의 구체적인 장면들로 채워져 있습니다.`);
    if(suitEntries.length && suitEntries[0][1]>=2 && suitEntries[0][1]>=minors.length/2)
      bits.push(SUIT_READING[suitEntries[0][0]]);
    else if(minors.length>=3)
      bits.push('슈트가 고르게 섞여 있어, 열정·감정·생각·현실 중 어느 하나에 치우치지 않고 균형을 요구하는 흐름입니다.');
    if(courts.length>=2)
      bits.push(`인물 카드가 ${courts.length}장(${courts.map(p=>p.card.name).join(', ')}) 나와, 이 질문에는 특정 사람들과의 관계나 역할이 중요한 변수로 작용합니다.`);
    else if(courts.length===1)
      bits.push(`인물 카드 ${eunneun(courts[0].card.name)} 이 흐름에서 주목할 인물이나, 당신이 취해야 할 태도를 가리킵니다.`);
    if(repeated.length){
      const labels = repeated.map(([r])=>{
        const rank = Number(r);
        const name = (picks.find(p=>p.card.rank===rank)||{}).card?.rankName;
        return rank>=11 ? `${name} 카드` : `숫자 ${rank}`;
      });
      bits.push(`${iga(labels.join(', '))} 반복되어, 그 단계의 주제가 거듭 강조되고 있습니다.`);
    }
    paras.push(bits.join(' '));
  }

  // 3문단: 처음→마지막 흐름 서사
  if(n>1){
    const arc = `${spread.positions[0].name} 자리의 ${first.card.name}${first.reversed?' 역방향':''}에서 시작해 ${spread.positions[n-1].name} 자리의 ${last.card.name}${last.reversed?' 역방향':''}으로 이어지는 것이 이 리딩의 뼈대입니다. ` +
      `처음 카드가 ‘${first.reversed?first.card.revShort:first.card.upShort}’의 기운으로 문을 열고, 마지막 카드는 ‘${last.reversed?last.card.revShort:last.card.upShort}’의 방향으로 흐름을 맺습니다. ` +
      (last.reversed
        ? '마지막 카드가 역방향인 만큼, 결말은 고정된 것이 아니라 앞자리 카드들의 조언을 어떻게 실천하느냐에 따라 달라질 수 있습니다.'
        : '마지막 카드가 정방향으로 놓여, 흐름이 향하는 방향 자체는 비교적 긍정적으로 읽힙니다.');
    paras.push(arc);
  } else {
    const area = areaLine(first.card, category);
    paras.push(`${first.card.name}${first.reversed?' 역방향':''} 한 장이 오늘의 핵심을 또렷하게 보여줍니다.` +
      (area && category && category!=='general' ? ` ${lens.label}의 관점에서는, ${area}` : ''));
  }

  // 4문단: 조언과 주의점
  const adviceCard = last;
  let caution = '';
  const challengeIdx = spread.positions.findIndex(p=>p.key==='challenge');
  if(challengeIdx>=0 && picks[challengeIdx])
    caution = `특히 가로막는 것 자리의 ${iga(picks[challengeIdx].card.name+(picks[challengeIdx].reversed?' 역방향':''))} 가리키는 지점을 가볍게 넘기지 마세요. `;
  else if(rev.length)
    caution = `역방향으로 놓인 ${rev.map(p=>p.card.name).join(', ')} 카드가 가리키는 막힌 지점을 먼저 점검하세요. `;
  const healthNote = category==='health'
    ? '다만 건강에 관한 판단은 카드가 아니라 몸의 신호와 전문가의 진료를 기준으로 삼으세요. '
    : '';
  paras.push(`${caution}카드들이 건네는 조언은 이렇습니다. ${adviceCard.card.advice || ''} ${healthNote}타로는 방향을 비추는 거울일 뿐, 최종 선택은 언제나 당신의 몫입니다.`);
  return paras.join('\n\n');
}
if (typeof module!=='undefined') module.exports={hashSeed,rngFromSeed,shuffleDeck,dailyCard,todayStr,summarize,positionReading,areaLine,CATEGORY_LENS,POSITION_FRAMES};
