// 타로 카드 데이터: 메이저 22 + 마이너 56 = 78장
const MAJOR = [
['바보','The Fool','새로운 시작, 순수함, 모험','계획 없이 뛰어드는 무모함, 준비 부족','절벽 끝에서도 가볍게 한 걸음을 내딛는 바보는 아직 아무것도 정해지지 않은 가능성을 뜻합니다. 두려움보다 호기심이 앞서는 시기이며, 익숙한 길을 벗어날 때 새로운 세계가 열립니다.','새로 시작하기 좋은 때','준비 없이 뛰어들거나 겁나서 못 움직임'],
['마법사','The Magician','의지, 창조, 재능 발휘','재능 낭비, 속임수, 자신감 부족','책상 위 네 가지 도구를 모두 갖춘 마법사는 원하는 것을 현실로 만들 재료가 이미 손안에 있음을 보여줍니다. 집중과 실행력이 결과를 만드는 때입니다.','할 수 있는 재료가 다 갖춰짐','재능을 안 쓰거나 말만 앞섬'],
['여사제','The High Priestess','직관, 내면의 지혜, 비밀','직관 무시, 감춰진 진실, 혼란','두 기둥 사이 베일 뒤에 앉은 여사제는 말로 설명되지 않는 앎을 상징합니다. 서두르지 말고 조용히 내면의 목소리에 귀 기울일 때 답이 떠오릅니다.','조용히 생각하면 답이 보임','느낌을 무시하고 서두름'],
['여황제','The Empress','풍요, 돌봄, 창조성','과잉 보호, 정체, 의존','곡식밭과 숲에 둘러싸인 여황제는 생명을 키우는 풍요의 에너지를 뜻합니다. 돌봄과 감각적인 즐거움, 창조적인 결실이 무르익는 시기입니다.','편안하고 풍족해짐','너무 감싸거나 게을러짐'],
['황제','The Emperor','권위, 질서, 안정','독선, 경직, 통제 과잉','돌 왕좌에 앉은 황제는 규칙과 구조로 세상을 다스립니다. 책임감 있게 경계를 세우고 체계적으로 움직일 때 안정이 찾아옵니다.','규칙을 세우면 안정됨','너무 딱딱하게 굴어 부딪힘'],
['교황','The Hierophant','전통, 가르침, 신념','관습에 얽매임, 반항, 형식주의','교황은 공동체가 공유하는 지혜와 전통의 수호자입니다. 검증된 방식과 스승의 조언이 길잡이가 되지만, 맹목적인 따름은 경계해야 합니다.','검증된 방법과 조언이 도움됨','남들 방식에만 매달림'],
['연인','The Lovers','사랑, 선택, 조화','갈등, 잘못된 선택, 불균형','연인 카드는 마음이 이끄는 선택과 깊은 연결을 뜻합니다. 가치관이 맞는 사람·일과의 결합이 삶을 풍요롭게 하지만, 선택에는 책임이 따릅니다.','마음 맞는 사람과 가까워짐','마음이 갈라지거나 선택을 못 함'],
['전차','The Chariot','승리, 추진력, 의지','방향 상실, 과속, 통제 실패','두 마리 스핑크스를 이끄는 전차는 상반된 힘을 의지로 묶어 앞으로 나아갑니다. 목표를 분명히 하고 흔들림 없이 밀고 나갈 때 승리가 옵니다.','밀고 나가면 이길 수 있음','방향 없이 서두르다 꼬임'],
['힘','Strength','용기, 인내, 부드러운 힘','자신감 부족, 감정 폭발, 나약함','사자의 입을 부드럽게 어루만지는 여인은 억누르는 힘이 아닌 다스리는 힘을 보여줍니다. 인내와 자비로 두려움을 길들일 수 있는 시기입니다.','부드럽게 참으면 이김','감정이 폭발하거나 자신감이 떨어짐'],
['은둔자','The Hermit','성찰, 고독, 탐구','고립, 외로움, 회피','등불을 들고 홀로 선 은둔자는 밖이 아닌 안에서 답을 찾는 시간을 뜻합니다. 잠시 물러나 자신을 돌아볼 때 다음 길이 밝아집니다.','혼자 생각할 시간이 필요함','너무 오래 혼자 숨어 있음'],
['운명의 수레바퀴','Wheel of Fortune','전환점, 행운, 흐름','불운, 저항, 정체된 흐름','돌아가는 수레바퀴는 오르막과 내리막이 모두 순환의 일부임을 일깨웁니다. 흐름이 바뀌는 전환점이니 기회를 잡을 준비를 하세요.','일이 바뀌는 전환점','바뀌는 것을 거부해 막힘'],
['정의','Justice','공정, 진실, 균형','불공정, 책임 회피, 편견','저울과 검을 든 정의는 원인과 결과의 균형을 상징합니다. 정직하게 사실을 마주하고 책임질 때 공정한 결론에 닿습니다.','공정하게 따지면 답이 나옴','불공평하거나 책임을 피함'],
['매달린 사람','The Hanged Man','멈춤, 관점 전환, 희생','정체, 헛된 희생, 저항','거꾸로 매달린 사람은 세상을 뒤집어 보는 지혜를 뜻합니다. 억지로 밀어붙이기보다 멈추고 관점을 바꿀 때 새로운 해법이 보입니다.','멈추고 다르게 보면 답이 보임','억지로 버티며 시간만 보냄'],
['죽음','Death','끝과 시작, 변형, 놓아주기','변화 거부, 집착, 두려움','죽음 카드는 실제 죽음이 아니라 한 장의 마무리를 뜻합니다. 낡은 것을 놓아야 새것이 들어올 자리가 생기는 변형의 시기입니다.','하나가 끝나고 새것이 시작됨','끝난 것을 붙잡고 놓지 못함'],
['절제','Temperance','조화, 균형, 인내','불균형, 과잉, 조급함','두 잔 사이 물을 옮기는 천사는 섞고 조율하는 절제의 미덕을 보여줍니다. 극단을 피하고 천천히 섞어 갈 때 삶이 부드럽게 흘러갑니다.','천천히 섞고 맞추면 좋아짐','한쪽으로 치우쳐 균형이 깨짐'],
['악마','The Devil','집착, 유혹, 속박','속박에서 해방, 자각, 회복','악마는 스스로 만든 사슬에 묶인 모습을 비춥니다. 중독·집착·두려움이 나를 붙잡고 있지는 않은지 돌아보면, 사슬은 생각보다 느슨합니다.','나쁜 습관이나 집착에 묶임','묶인 것에서 벗어나기 시작함'],
['탑','The Tower','붕괴, 깨달음, 급변','변화 회피, 불안, 지연된 붕괴','번개 맞은 탑은 거짓 위에 쌓은 구조가 무너지는 순간을 뜻합니다. 충격적이지만, 무너진 자리에서야 진실한 기초를 다시 세울 수 있습니다.','갑자기 일이 뒤집히고 숨은 문제가 드러남','문제가 터질까 봐 피하고만 있음'],
['별','The Star','희망, 치유, 영감','희망 상실, 실망, 자신감 저하','별빛 아래 물을 붓는 여인은 폭풍 뒤의 고요와 치유를 상징합니다. 희망이 다시 차오르고, 있는 그대로의 나로 빛날 수 있는 시기입니다.','희망이 생기고 마음이 회복됨','희망을 잃고 자신감이 떨어짐'],
['달','The Moon','불안, 꿈, 속마음','혼란 해소, 진실 드러남, 불안 완화','달빛 아래 길은 그림자와 착각으로 가득합니다. 확실하지 않은 정보에 흔들리지 말고, 꿈과 직관이 보내는 신호를 천천히 읽어 보세요.','확실하지 않아 불안함','혼란이 걷히고 사실이 드러남'],
['태양','The Sun','기쁨, 성공, 활력','일시적 침체, 과신, 지침','태양은 명료함과 기쁨, 생명의 활력을 뜻하는 가장 밝은 카드입니다. 숨길 것 없이 드러날 때 성공과 따뜻함이 함께 옵니다.','밝고 잘 풀리는 때','잠깐 힘이 떨어지거나 너무 자만함'],
['심판','Judgement','각성, 부활, 소명','자기 의심, 후회, 결정 미룸','나팔 소리에 깨어나는 사람들은 과거를 정리하고 새롭게 부름받는 순간을 뜻합니다. 용서와 결단을 통해 한 단계 높은 삶으로 나아갑니다.','과거를 정리하고 새로 결정함','결정을 미루고 후회만 함'],
['세계','The World','완성, 성취, 통합','미완성, 지연, 마무리 부족','월계관 안에서 춤추는 인물은 하나의 여정이 완성되었음을 축하합니다. 성취를 인정하고, 더 큰 세계로 나아갈 준비가 된 시기입니다.','일이 완성되고 마무리됨','마무리가 늦어져 답답함'],
];

const SUITS = [
 {id:'wands', name:'완드', en:'Wands', theme:'일, 의욕, 행동', color:'#e07a3f',
  up:'하고 싶은 마음이 생기고 몸이 움직이는 쪽이에요.',
  rev:'의욕이 떨어지거나 방향을 잃기 쉬워요.'},
 {id:'cups', name:'컵', en:'Cups', theme:'마음, 사람 사이', color:'#4f9fd8',
  up:'마음과 사람 사이 일이 중요한 쪽이에요.',
  rev:'마음이 답답하거나 감정이 엇갈리기 쉬워요.'},
 {id:'swords', name:'소드', en:'Swords', theme:'생각, 말, 다툼', color:'#b8c4d4',
  up:'생각하고 말하는 일이 중요한 쪽이에요.',
  rev:'생각이 꼬이거나 말 때문에 부딪히기 쉬워요.'},
 {id:'pentacles', name:'펜타클', en:'Pentacles', theme:'돈, 일, 몸', color:'#7ab648',
  up:'돈과 일처럼 눈에 보이는 현실 쪽이에요.',
  rev:'돈이나 일의 바탕이 흔들리기 쉬워요.'},
];

const RANKS = [
 ['에이스','Ace','새로 시작할 기회','기회를 놓치거나 시작이 늦어짐','모든 가능성의 씨앗이 손에 쥐어진 순간입니다. 작지만 순수한 시작이 큰 흐름을 엽니다.'],
 ['2','Two','둘 중 하나를 고르기','결정을 못 하고 미룸','두 갈래 길 앞에서 균형을 잡는 단계입니다. 저울질하되 너무 오래 머물지 마세요.'],
 ['3','Three','일이 커지고 첫 결과가 나옴','일이 늦어지거나 함께하기 어려움','싹이 자라 첫 결실을 맺고, 함께할 때 더 멀리 뻗어 나가는 단계입니다.'],
 ['4','Four','잠시 쉬며 바탕 다지기','지루하거나 불안정함','잠시 멈춰 기반을 다지는 단계입니다. 안정은 좋지만 갇히지 않도록 주의하세요.'],
 ['5','Five','부딪히고 흔들리는 때','다툼이 풀리기 시작함','부딪힘과 흔들림을 통과하는 단계입니다. 시험을 지나며 더 단단해집니다.'],
 ['6','Six','서로 돕고 사이가 좋아짐','주고받는 것이 한쪽으로 치우침','주고받는 흐름이 조화를 이루고, 상처가 아물어 가는 단계입니다.'],
 ['7','Seven','버티고 지키는 때','지쳐서 포기하고 싶어짐','지켜 온 것을 평가하고 버텨 내는 단계입니다. 무엇을 지킬지 분명히 하세요.'],
 ['8','Eight','속도가 붙고 실력이 늚','일이 멈추거나 너무 서두름','속도가 붙고 실력이 무르익는 단계입니다. 흐름을 타되 방향을 놓치지 마세요.'],
 ['9','Nine','거의 다 왔음','마지막 고비에서 불안함','거의 다 왔습니다. 마지막 고비를 인내로 넘기면 결실이 눈앞에 있습니다.'],
 ['10','Ten','일이 완성되고 마무리됨','짐이 너무 많아 힘듦','한 순환이 완성되는 단계입니다. 거둔 것을 정리하고 다음 장을 준비하세요.'],
 ['페이지','Page','새 소식과 배움의 시작','아직 서툴고 소식이 늦음','새 소식을 들고 온 젊은 전령처럼, 배우고 탐색하는 신선한 에너지입니다.'],
 ['나이트','Knight','목표를 향해 달려감','너무 서둘러 실수함','말을 타고 달려 나가는 기사처럼, 목표를 향해 거침없이 움직이는 에너지입니다.'],
 ['퀸','Queen','차분히 돌보고 챙김','감정이 너무 커지거나 기대게 됨','안에서 우러나는 성숙함으로 주변을 돌보고 다스리는 에너지입니다.'],
 ['킹','King','경험으로 이끌어 감','고집이 세지거나 힘을 잘못 씀','한 영역을 완성한 통치자처럼, 경험과 책임으로 이끄는 에너지입니다.'],
];

function buildDeck(){
  const deck=[];
  MAJOR.forEach((m,i)=>deck.push({
    id:'major-'+i, arcana:'major', num:i, name:m[0], en:m[1],
    keywords:m[2], upright:m[2], reversed:m[3],
    detail:m[4], upShort:m[5], revShort:m[6],
    uprightText:`쉽게 말하면 ${m[5]} 쪽이에요. ${m[4]}`,
    reversedText:`쉽게 말하면 ${m[6]} 쪽이에요. ${m[4]} 무리하게 밀어붙이지 말고, 무엇이 어긋났는지 먼저 확인해 보세요.`,
  }));
  SUITS.forEach(s=>RANKS.forEach((r,i)=>deck.push({
    id:`${s.id}-${i+1}`, arcana:'minor', suit:s.id, suitName:s.name, suitEn:s.en, color:s.color,
    rank:i+1, rankName:r[0], name:`${s.name} ${r[0]}`, en:`${r[1]} of ${s.en}`,
    keywords:`${r[2]} · ${s.theme}`, upright:r[2], reversed:r[3], detail:r[4],
    upShort:r[2].split(',')[0], revShort:r[3].split(',')[0],
    uprightText:`${s.up} ${r[4]}`,
    reversedText:`${s.rev} ${r[4]} ${r[3]} 쪽을 가볍게 넘기지 마세요.`,
  })));
  const readings = allReadings();
  deck.forEach(c=>{
    const r = readings[c.id];
    if(r){ c.interp=r; c.uprightText=r.up; c.reversedText=r.rev;
      c.areas={love:r.love, work:r.work, money:r.money}; c.advice=r.advice; }
  });
  return deck;
}

const SPREADS = {
  one:{id:'one', name:'한 장 뽑기', count:1, desc:'한 장으로 지금 상황을 봅니다',
    positions:[{key:'today', name:'오늘의 흐름', meaning:'오늘 하루에서 가장 중요한 점'}]},
  three:{id:'three', name:'과거 · 현재 · 미래', count:3, desc:'세 장으로 일이 어떻게 흘러가는지 봅니다',
    positions:[
      {key:'past', name:'과거', meaning:'지금 상황이 이렇게 된 이유'},
      {key:'present', name:'현재', meaning:'지금 바로 앞에 있는 상황'},
      {key:'future', name:'미래', meaning:'지금처럼 계속하면 앞으로 일어날 일'}]},
  relationship:{id:'relationship', name:'연애 관계', count:5, desc:'두 사람 사이가 어떤지 봅니다',
    positions:[
      {key:'relMe', name:'나', meaning:'이 관계에서 나의 마음과 태도'},
      {key:'relPartner', name:'상대', meaning:'상대의 마음과 태도'},
      {key:'relBond', name:'관계의 현재', meaning:'지금 두 사람 사이 상태'},
      {key:'relObstacle', name:'장애물', meaning:'두 사람 사이를 어렵게 만드는 문제'},
      {key:'relOutlook', name:'앞으로의 흐름', meaning:'지금처럼 가면 두 사람 사이가 어떻게 될지'}]},
  choice:{id:'choice', name:'양자택일', count:5, desc:'두 선택지의 좋은 점과 힘든 점을 비교합니다',
    positions:[
      {key:'choiceAPro', name:'선택 A의 장점', meaning:'첫 번째 선택을 하면 좋은 점'},
      {key:'choiceACon', name:'선택 A의 단점', meaning:'첫 번째 선택을 하면 힘든 점'},
      {key:'choiceBPro', name:'선택 B의 장점', meaning:'두 번째 선택을 하면 좋은 점'},
      {key:'choiceBCon', name:'선택 B의 단점', meaning:'두 번째 선택을 하면 힘든 점'},
      {key:'choiceAdvice', name:'조언', meaning:'결정할 때 참고할 조언'}]},
  career:{id:'career', name:'직업 · 진로', count:5, desc:'일과 앞으로 갈 길을 점검합니다',
    positions:[
      {key:'careerStrength', name:'나의 강점', meaning:'일에서 내가 잘하는 것'},
      {key:'careerWeakness', name:'보완할 점', meaning:'일에서 내가 부족한 것'},
      {key:'careerOpportunity', name:'다가오는 기회', meaning:'조만간 올 수 있는 기회'},
      {key:'careerObstacle', name:'넘어야 할 벽', meaning:'일을 막고 있는 문제'},
      {key:'careerDirection', name:'진로 방향', meaning:'앞으로 일이 어느 쪽으로 갈지'}]},
  horseshoe:{id:'horseshoe', name:'말굽', count:7, desc:'일곱 장으로 일 전체를 봅니다',
    positions:[
      {key:'horsePast', name:'과거', meaning:'지금 상황이 이렇게 된 이유'},
      {key:'horsePresent', name:'현재', meaning:'지금 바로 앞에 있는 상황'},
      {key:'horseHidden', name:'숨은 영향', meaning:'겉으로는 안 보이지만 영향을 주는 것'},
      {key:'horseObstacle', name:'장애물', meaning:'일을 어렵게 만드는 문제'},
      {key:'horseEnvironment', name:'주변 환경', meaning:'주변 사람들과 상황이 주는 영향'},
      {key:'horseAdvice', name:'조언', meaning:'지금 하면 좋은 행동'},
      {key:'horseOutcome', name:'결과', meaning:'이 일이 결국 어떻게 될지'}]},
  celtic:{id:'celtic', name:'켈틱 크로스', count:10, desc:'열 장으로 자세히 봅니다',
    positions:[
      {key:'situation', name:'현재 상황', meaning:'질문한 일의 중심 상황'},
      {key:'challenge', name:'가로막는 것', meaning:'일을 어렵게 만드는 문제'},
      {key:'goal', name:'의식하는 목표', meaning:'본인이 바라고 있는 것'},
      {key:'foundation', name:'속마음', meaning:'본인도 잘 모르는 속마음이나 오래된 습관'},
      {key:'recent', name:'지나간 흐름', meaning:'최근에 지나간 일의 영향'},
      {key:'near', name:'다가올 흐름', meaning:'조만간 일어날 가능성이 큰 일'},
      {key:'attitude', name:'나의 태도', meaning:'이 일을 대하는 내 태도'},
      {key:'environment', name:'주변 환경', meaning:'주변 사람들과 상황이 주는 영향'},
      {key:'hopes', name:'희망과 두려움', meaning:'마음속으로 바라는 것과 걱정하는 것'},
      {key:'outcome', name:'최종 결과', meaning:'이 일이 결국 어떻게 될지'}]},
};


const CATEGORIES = {
  general:{id:'general', name:'종합', desc:'지금 상황 전체를 봅니다', area:null},
  love:{id:'love', name:'연애', desc:'연애와 사람 사이 일', area:'love'},
  work:{id:'work', name:'직업·학업', desc:'일과 공부', area:'work'},
  money:{id:'money', name:'금전', desc:'돈 문제', area:'money'},
  health:{id:'health', name:'건강', desc:'몸과 마음 상태', area:'advice'},
};

function allReadings(){
  if (typeof module!=='undefined' && typeof require==='function'){
    return Object.assign({}, require('./readings-major.js').MAJOR_READINGS,
      require('./readings-wands.js').MINOR_READINGS_WANDS,
      require('./readings-cups.js').MINOR_READINGS_CUPS,
      require('./readings-swords.js').MINOR_READINGS_SWORDS,
      require('./readings-pentacles.js').MINOR_READINGS_PENTACLES);
  }
  return Object.assign({}, MAJOR_READINGS, MINOR_READINGS_WANDS, MINOR_READINGS_CUPS,
    MINOR_READINGS_SWORDS, MINOR_READINGS_PENTACLES);
}

if (typeof module!=='undefined') module.exports={MAJOR,SUITS,RANKS,buildDeck,SPREADS,CATEGORIES};
