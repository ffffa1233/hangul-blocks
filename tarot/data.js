// 타로 카드 데이터: 메이저 22 + 마이너 56 = 78장
const MAJOR = [
['바보','The Fool','새로 시작하기 좋은 때','준비 없이 뛰어들거나 겁나서 못 움직임'],
['마법사','The Magician','할 수 있는 재료가 다 갖춰짐','재능을 안 쓰거나 말만 앞섬'],
['여사제','The High Priestess','조용히 생각하면 답이 보임','느낌을 무시하고 서두름'],
['여황제','The Empress','편안하고 풍족해짐','너무 감싸거나 게을러짐'],
['황제','The Emperor','규칙을 세우면 안정됨','너무 딱딱하게 굴어 부딪힘'],
['교황','The Hierophant','검증된 방법과 조언이 도움됨','남들 방식에만 매달림'],
['연인','The Lovers','마음 맞는 사람과 가까워짐','마음이 갈라지거나 선택을 못 함'],
['전차','The Chariot','밀고 나가면 이길 수 있음','방향 없이 서두르다 꼬임'],
['힘','Strength','부드럽게 참으면 이김','감정이 폭발하거나 자신감이 떨어짐'],
['은둔자','The Hermit','혼자 생각할 시간이 필요함','너무 오래 혼자 숨어 있음'],
['운명의 수레바퀴','Wheel of Fortune','일이 바뀌는 전환점','바뀌는 것을 거부해 막힘'],
['정의','Justice','공정하게 따지면 답이 나옴','불공평하거나 책임을 피함'],
['매달린 사람','The Hanged Man','멈추고 다르게 보면 답이 보임','억지로 버티며 시간만 보냄'],
['죽음','Death','하나가 끝나고 새것이 시작됨','끝난 것을 붙잡고 놓지 못함'],
['절제','Temperance','천천히 섞고 맞추면 좋아짐','한쪽으로 치우쳐 균형이 깨짐'],
['악마','The Devil','나쁜 습관에 묶임','묶인 것에서 벗어나기 시작함'],
['탑','The Tower','갑자기 일이 뒤집히고 숨은 문제가 드러남','문제가 터질까 봐 피하고만 있음'],
['별','The Star','희망이 생기고 마음이 회복됨','희망을 잃고 자신감이 떨어짐'],
['달','The Moon','확실하지 않아 불안함','혼란이 걷히고 사실이 드러남'],
['태양','The Sun','밝고 잘 풀리는 때','잠깐 힘이 떨어지거나 너무 자만함'],
['심판','Judgement','과거를 정리하고 새로 결정함','결정을 미루고 후회만 함'],
['세계','The World','일이 완성되고 마무리됨','마무리가 늦어져 답답함'],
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
 ['에이스','Ace','새로 시작할 기회','기회를 놓치거나 시작이 늦어짐'],
 ['2','Two','둘 중 하나를 고르기','결정을 못 하고 미룸'],
 ['3','Three','일이 커지고 첫 결과가 나옴','일이 늦어지거나 함께하기 어려움'],
 ['4','Four','잠시 쉬며 바탕 다지기','지루하거나 불안정함'],
 ['5','Five','부딪히고 흔들리는 때','다툼이 풀리기 시작함'],
 ['6','Six','서로 돕고 사이가 좋아짐','주고받는 것이 한쪽으로 치우침'],
 ['7','Seven','버티고 지키는 때','지쳐서 포기하고 싶어짐'],
 ['8','Eight','속도가 붙고 실력이 늚','일이 멈추거나 너무 서두름'],
 ['9','Nine','거의 다 왔음','마지막 고비에서 불안함'],
 ['10','Ten','일이 완성되고 마무리됨','짐이 너무 많아 힘듦'],
 ['페이지','Page','새 소식과 배움의 시작','아직 서툴고 소식이 늦음'],
 ['나이트','Knight','목표를 향해 달려감','너무 서둘러 실수함'],
 ['퀸','Queen','차분히 돌보고 챙김','감정이 너무 커지거나 기대게 됨'],
 ['킹','King','경험으로 이끌어 감','고집이 세지거나 힘을 잘못 씀'],
];

function buildDeck(){
  const deck=[];
  MAJOR.forEach((m,i)=>deck.push({
    id:'major-'+i, arcana:'major', num:i, name:m[0], en:m[1],
    keywords:m[2], upShort:m[2], revShort:m[3],
  }));
  SUITS.forEach(s=>RANKS.forEach((r,i)=>deck.push({
    id:`${s.id}-${i+1}`, arcana:'minor', suit:s.id, suitName:s.name, suitEn:s.en, color:s.color,
    rank:i+1, rankName:r[0], name:`${s.name} ${r[0]}`, en:`${r[1]} of ${s.en}`,
    keywords:`${r[2]} · ${s.theme}`,
    upShort:r[2], revShort:r[3],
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
    positions:[{key:'today', name:'오늘', meaning:'오늘 하루에서 가장 중요한 점'}]},
  three:{id:'three', name:'과거 · 현재 · 미래', count:3, desc:'세 장으로 일이 어떻게 되는지 봅니다',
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
      {key:'relOutlook', name:'앞으로 어떻게 될지', meaning:'지금처럼 가면 두 사람 사이가 어떻게 될지'}]},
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
      {key:'recent', name:'최근에 지나간 일', meaning:'최근에 지나간 일의 영향'},
      {key:'near', name:'조만간 일어날 일', meaning:'조만간 일어날 가능성이 큰 일'},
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
