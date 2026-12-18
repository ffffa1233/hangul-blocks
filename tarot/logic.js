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
  /* 연애 관계 5장 */
  relMe:{open:(c,r)=>`나의 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 이 관계에서 당신이 품은 마음과 취하는 태도가 이 카드에 비칩니다.`,
         close:(c,r)=>r?`내 마음이 먼저 막혀 있으면 상대의 신호도 왜곡되어 보일 수 있으니, 솔직한 자기 점검이 먼저입니다.`
                        :`내 마음의 방향이 분명할수록 상대와의 거리도 건강하게 조절됩니다.`},
  relPartner:{open:(c,r)=>`상대의 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 상대가 이 관계를 바라보는 마음과 태도가 이 카드에 드러납니다.`,
         close:(c,r)=>r?`상대의 속마음이 겉모습과 다를 수 있으니, 단정하기보다 확인하는 대화가 필요합니다.`
                        :`상대의 기운을 있는 그대로 받아들이면 관계의 다음 장면이 보입니다.`},
  relBond:{open:(c,r)=>`관계의 현재 자리에는 ${iga(c.name+(r?' 역방향':''))} 놓였습니다. 두 사람 사이에 지금 실제로 흐르는 기운이 이 카드입니다.`,
         close:(c,r)=>r?`두 사람의 리듬이 어긋나 있는 시기이니, 속도를 맞추는 작은 배려가 큰 차이를 만듭니다.`
                        :`지금의 결을 소중히 지키면서, 다음 단계로 나아갈 준비를 해 보세요.`},
  relObstacle:{open:(c,r)=>`장애물 자리에는 ${iga(c.name+(r?' 역방향':''))} 가로놓여 있습니다. 두 사람 사이를 시험하거나 가로막는 것이 이 카드에 드러납니다.`,
         close:(c,r)=>r?`장애물이 풀려 가는 중일 수 있으니, 과거의 상처를 현재로 끌고 오지 않는 것이 중요합니다.`
                        :`이 벽을 함께 마주하고 이야기할 수 있을 때 관계는 오히려 단단해집니다.`},
  relOutlook:{open:(c,r)=>`앞으로의 흐름 자리에는 ${iga(c.name+(r?' 역방향':''))} 기다리고 있습니다. 지금의 태도와 선택이 이어질 때 관계가 향할 방향입니다.`,
         close:(c,r)=>r?`흐름이 아쉽게 읽힌다면, 앞자리 카드들이 가리킨 태도부터 바꾸는 것으로 방향을 돌릴 수 있습니다.`
                        :`이 방향을 향해 두 사람이 같은 속도로 걸어가는 것이 관건입니다.`},
  /* 양자택일 5장 */
  choiceAPro:{open:(c,r)=>`선택 A의 장점 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 첫 번째 선택이 열어 주는 가능성이 이 카드에 담겨 있습니다.`,
         close:(c,r)=>r?`장점이 생각보다 약하게 작용할 수 있으니, 기대치를 현실적으로 조정해 보세요.`
                        :`이 장점이 당신의 우선순위와 얼마나 맞는지가 비교의 기준이 됩니다.`},
  choiceACon:{open:(c,r)=>`선택 A의 단점 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 첫 번째 선택이 치러야 할 대가와 위험이 이 카드입니다.`,
         close:(c,r)=>r?`단점이 완화되거나 피할 수 있는 형태로 나타날 수 있으니, 대비책을 함께 세워 보세요.`
                        :`이 대가를 감당할 수 있는지를 냉정하게 따져 보는 것이 결정의 핵심입니다.`},
  choiceBPro:{open:(c,r)=>`선택 B의 장점 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 두 번째 선택이 열어 주는 가능성이 이 카드에 담겨 있습니다.`,
         close:(c,r)=>r?`장점이 겉보기만큼 크지 않을 수 있으니, 실제 조건을 꼼꼼히 확인해 보세요.`
                        :`선택 A의 장점과 나란히 놓고, 어느 쪽이 더 오래 가는 이득인지 견주어 보세요.`},
  choiceBCon:{open:(c,r)=>`선택 B의 단점 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 두 번째 선택이 치러야 할 대가와 위험이 이 카드입니다.`,
         close:(c,r)=>r?`단점이 약해지고 있어, 감당 가능한 수준으로 줄어들 수 있습니다.`
                        :`이 위험을 알고도 선택할 만큼 장점이 큰지가 마지막 판단 기준입니다.`},
  choiceAdvice:{open:(c,r)=>`조언 자리에는 ${iga(c.name+(r?' 역방향':''))} 놓였습니다. 두 선택지를 저울질하는 당신에게 카드가 건네는 핵심 조언이 이 한 장입니다.`,
         close:()=>`장단점을 다 따진 뒤에는, 이 조언이 가리키는 태도로 결정을 내려 보세요.`},
  /* 직업·진로 5장 */
  careerStrength:{open:(c,r)=>`나의 강점 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 지금 일과 진로에서 발휘할 수 있는 재능과 자원이 이 카드입니다.`,
         close:(c,r)=>r?`강점이 잠들어 있거나 과소평가되고 있으니, 드러낼 기회를 스스로 만들어 보세요.`
                        :`이 강점을 전면에 세우는 선택일수록 흐름이 당신 편이 됩니다.`},
  careerWeakness:{open:(c,r)=>`보완할 점 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 성장을 위해 다듬어야 할 약점이 이 카드에 드러납니다.`,
         close:(c,r)=>r?`약점이 이미 극복되어 가는 중일 수 있으니, 지나친 자기 비하는 내려놓으세요.`
                        :`약점을 인정하고 보완 계획을 세우는 것만으로도 진로의 속도가 달라집니다.`},
  careerOpportunity:{open:(c,r)=>`다가오는 기회 자리에는 ${iga(c.name+(r?' 역방향':''))} 다가오고 있습니다. 가까운 시일 안에 열리는 가능성이 이 카드입니다.`,
         close:(c,r)=>r?`기회가 지연되거나 조건이 까다로울 수 있으니, 성급히 잡기보다 내용을 확인하세요.`
                        :`기회가 왔을 때 바로 잡을 수 있도록 준비를 미리 갖춰 두세요.`},
  careerObstacle:{open:(c,r)=>`넘어야 할 벽 자리에는 ${iga(c.name+(r?' 역방향':''))} 서 있습니다. 진로를 가로막는 현실적인 장애물이 이 카드입니다.`,
         close:(c,r)=>r?`벽이 낮아지고 있거나 우회로가 열리고 있으니, 포기하기엔 아직 이릅니다.`
                        :`벽의 정체를 정확히 알면, 넘을지 돌아갈지 전략을 세울 수 있습니다.`},
  careerDirection:{open:(c,r)=>`진로 방향 자리에는 ${iga(c.name+(r?' 역방향':''))} 놓였습니다. 강점과 기회, 벽을 모두 지나 흐름이 모이는 방향이 이 카드입니다.`,
         close:(c,r)=>r?`방향이 흔들린다면, 앞자리 카드들이 가리킨 보완부터 차근차근 해 나가 보세요.`
                        :`이 방향을 향해 작은 실행을 쌓아 가면 진로는 점점 선명해집니다.`},
  /* 말굽 7장 */
  horsePast:{open:(c,r)=>`과거 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 말굽의 첫 칸에서, 지금 상황의 뿌리가 된 지나온 흐름을 보여줍니다.`,
         close:(c,r)=>r?`과거의 매듭이 아직 현재를 붙잡고 있을 수 있으니, 정리할 것은 정리하고 넘어가세요.`
                        :`지나온 경험이 지금의 당신을 받치는 토대가 되고 있습니다.`},
  horsePresent:{open:(c,r)=>`현재 자리에는 ${iga(c.name+(r?' 역방향':''))} 놓였습니다. 지금 이 순간의 상태와 당면한 과제가 이 카드에 응축되어 있습니다.`,
         close:(c,r)=>r?`흐름이 막힌 지점을 짚는 것이 먼저이며, 무리한 추진은 일을 꼬이게 할 수 있습니다.`
                        :`지금의 기운을 어떻게 쓰느냐가 말굽의 나머지 흐름을 결정합니다.`},
  horseHidden:{open:(c,r)=>`숨은 영향 자리에는 ${iga(c.name+(r?' 역방향':''))} 숨어 있습니다. 겉으로 드러나지 않은 동기와 변수가 이 카드에 담겨 있습니다.`,
         close:()=>`이 숨은 영향을 자각하면, 설명되지 않던 흐름의 이유가 보이기 시작합니다.`},
  horseObstacle:{open:(c,r)=>`장애물 자리에는 ${iga(c.name+(r?' 역방향':''))} 가로놓여 있습니다. 흐름을 가로막는 도전의 정체가 이 카드입니다.`,
         close:(c,r)=>r?`장애물이 약해지고 있거나, 그 안에 돌파구가 숨어 있을 수 있습니다.`
                        :`이 도전을 정면으로 다룰 때 말굽 전체의 흐름이 움직입니다.`},
  horseEnvironment:{open:(c,r)=>`주변 환경 자리에는 ${iga(c.name+(r?' 역방향':''))} 있습니다. 타인과 환경이 당신에게 미치는 영향이 이 카드에 드러납니다.`,
         close:(c,r)=>r?`주변의 기대나 압력이 흐름을 막고 있을 수 있으니, 거리를 조절해 보세요.`
                        :`주변의 도움이나 분위기를 잘 활용하면 일이 수월해집니다.`},
  horseAdvice:{open:(c,r)=>`조언 자리에는 ${iga(c.name+(r?' 역방향':''))} 놓였습니다. 지금 취하면 좋은 태도와 행동을 카드가 직접 건네는 자리입니다.`,
         close:()=>`조언은 거창한 결심보다, 오늘 바로 할 수 있는 작은 행동으로 옮길 때 힘을 냅니다.`},
  horseOutcome:{open:(c,r)=>`결과 자리에는 ${iga(c.name+(r?' 역방향':''))} 놓였습니다. 말굽의 마지막 칸에서, 모든 흐름이 모이는 방향이 이 카드로 수렴합니다.`,
         close:(c,r)=>r?`결과가 아쉽게 느껴진다면, 조언 자리의 카드를 실천하는 것으로 흐름을 돌릴 여지가 있습니다.`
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

  // 스프레드별 핵심 비교 (관계·양자택일·진로·말굽)
  const at = key => { const i = spread.positions.findIndex(p=>p.key===key); return i>=0 ? picks[i] : null; };
  const label = p => p ? `${p.card.name}${p.reversed?' 역방향':''}` : '';
  if(spread.id==='relationship'){
    const me=at('relMe'), partner=at('relPartner'), bond=at('relBond');
    paras.push(`두 사람을 나란히 놓고 보면, 나의 ${label(me)}와 상대의 ${label(partner)}가 만나 관계의 현재인 ${label(bond)}의 기운을 만들고 있습니다. ` +
      (me.reversed===partner.reversed
        ? '두 사람의 방향이 같은 결로 놓여 있어, 서로의 속도를 맞추는 일이 관계의 관건입니다.'
        : '두 사람의 방향이 서로 다르게 놓여 있어, 상대의 속도와 표현 방식을 이해하려는 노력이 관계의 관건입니다.'));
  } else if(spread.id==='choice'){
    const a=[at('choiceAPro'),at('choiceACon')], b=[at('choiceBPro'),at('choiceBCon')];
    const score = pair => pair.reduce((s,p,i)=>s + (i===0 ? (p.reversed?-1:1) : (p.reversed?1:-1))
      + (p.card.arcana==='major' ? (i===0?0.5:-0.5) : 0), 0);
    const sa=score(a), sb=score(b);
    paras.push(`두 선택지를 견주면, 선택 A는 장점 ${label(a[0])}와 단점 ${label(a[1])}, 선택 B는 장점 ${label(b[0])}와 단점 ${label(b[1])}의 조합입니다. ` +
      (sa===sb ? '카드의 무게만으로는 우열이 갈리지 않으니, 조언 자리의 카드와 당신의 우선순위가 결정의 기준이 됩니다.'
       : `카드의 흐름만 놓고 보면 선택 ${sa>sb?'A':'B'} 쪽이 조금 더 순조롭게 읽히지만, 단점 자리의 대가를 감당할 수 있는지가 최종 판단 기준입니다.`));
  } else if(spread.id==='career'){
    const st=at('careerStrength'), op=at('careerOpportunity'), dir=at('careerDirection');
    paras.push(`진로의 뼈대는 강점인 ${label(st)}를 살려 다가오는 기회 ${label(op)}를 잡고, ${label(dir)}의 방향으로 나아가는 그림입니다. ` +
      '보완할 점과 넘어야 할 벽을 함께 읽으면, 지금 무엇을 준비해야 하는지가 분명해집니다.');
  } else if(spread.id==='horseshoe'){
    const hidden=at('horseHidden'), adv=at('horseAdvice');
    paras.push(`말굽의 한가운데서 흐름을 조용히 흔드는 것은 숨은 영향인 ${label(hidden)}이며, 이를 다루는 열쇠는 조언 자리의 ${label(adv)}가 쥐고 있습니다.`);
  }

  // 마지막 문단: 조언과 주의점 (조언 자리가 있으면 그 카드의 조언을 쓴다)
  const adviceIdx = spread.positions.findIndex(p=>/advice/i.test(p.key));
  const adviceCard = adviceIdx>=0 && picks[adviceIdx] ? picks[adviceIdx] : last;
  let caution = '';
  const challengeIdx = spread.positions.findIndex(p=>p.key==='challenge' || /obstacle/i.test(p.key));
  if(challengeIdx>=0 && picks[challengeIdx])
    caution = `특히 ${spread.positions[challengeIdx].name} 자리의 ${iga(picks[challengeIdx].card.name+(picks[challengeIdx].reversed?' 역방향':''))} 가리키는 지점을 가볍게 넘기지 마세요. `;
  else if(rev.length)
    caution = `역방향으로 놓인 ${rev.map(p=>p.card.name).join(', ')} 카드가 가리키는 막힌 지점을 먼저 점검하세요. `;
  const healthNote = category==='health'
    ? '다만 건강에 관한 판단은 카드가 아니라 몸의 신호와 전문가의 진료를 기준으로 삼으세요. '
    : '';
  paras.push(`${caution}카드들이 건네는 조언은 이렇습니다. ${adviceCard.card.advice || ''} ${healthNote}타로는 방향을 비추는 거울일 뿐, 최종 선택은 언제나 당신의 몫입니다.`);
  return paras.join('\n\n');
}
if (typeof module!=='undefined') module.exports={hashSeed,rngFromSeed,shuffleDeck,dailyCard,todayStr,summarize,positionReading,areaLine,CATEGORY_LENS,POSITION_FRAMES};
