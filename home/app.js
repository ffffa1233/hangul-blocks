'use strict';
const ICONS = {
  blocks:'<rect x="7" y="24" width="15" height="15" rx="2"/><rect x="26" y="24" width="15" height="15" rx="2"/><rect x="16" y="7" width="15" height="15" rx="2"/><path d="M12 31h5M31 31h5M21 14h5"/>',
  masks:'<path d="M8 12c6-3 12-3 16 0v10c0 8-4 13-8 13S8 30 8 22z"/><path d="M26 10c5-2 10-2 14 1v9c0 7-3 11-7 11"/><circle cx="14" cy="19" r="1.6"/><circle cx="20" cy="19" r="1.6"/><path d="M13 27c2 2 5 2 7 0"/>',
  gate:'<path d="M5 14c8-4 30-4 38 0l-3 5H8z"/><path d="M10 19v20M38 19v20M18 39V26h12v13"/><path d="M6 39h36"/>',
  calendar:'<rect x="7" y="10" width="34" height="31" rx="3"/><path d="M7 19h34M15 6v8M33 6v8"/><path d="M15 27l4 4 7-8"/>',
  go:'<circle cx="24" cy="24" r="17"/><path d="M13 13h22M13 24h22M13 35h22M13 13v22M24 13v22M35 13v22"/><circle cx="24" cy="24" r="4" fill="currentColor" stroke="none"/>',
  chart:'<path d="M7 40h34M10 34l9-11 7 6 12-15"/><path d="M31 14h7v7"/>',
  plane:'<path d="M42 24L8 38l6-14-6-14z"/><path d="M14 24h28M20 31l4 8"/>',
  sudoku:'<rect x="8" y="8" width="32" height="32" rx="2"/><path d="M19 8v32M29 8v32M8 19h32M8 29h32"/><path d="M13 13h1M24 24h1M34 34h1" stroke-width="3"/>',
  maze:'<path d="M8 8h32v32H8zM8 18h20M18 28h22M28 18v10M18 28v12"/><circle cx="13" cy="13" r="2.4" fill="currentColor" stroke="none"/><path d="M35 35l5-5M40 35l-5-5"/>',
  tarot:'<rect x="13" y="6" width="22" height="36" rx="3"/><path d="M24 14l2.2 5.8L32 22l-5.8 2.2L24 30l-2.2-5.8L16 22l5.8-2.2z"/><circle cx="24" cy="22" r="2"/>',
  mic:'<rect x="19" y="5" width="10" height="22" rx="5"/><path d="M13 21a11 11 0 0 0 22 0M24 32v9M16 41h16"/>',
  janggi:'<path d="M17 7h14l7 7v20l-7 7H17l-7-7V14z"/><circle cx="24" cy="24" r="10"/><path d="M19 19h10M24 19v10M19 29h10M20 24h8"/>',
  chess:'<path d="M31 41H15l1-7c-4-3-5-8-3-12l8-11c1 3 3 4 6 4l5-2-1 7c4 2 6 6 5 11l-2 10z"/><circle cx="24" cy="17" r="1.6" fill="currentColor" stroke="none"/><path d="M13 41h24"/>',
  recipe:'<path d="M17 6c-2 3 2 4 0 7M24 5c-2 3 2 4 0 7M31 6c-2 3 2 4 0 7"/><path d="M10 20h28l-2 18a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z"/><path d="M7 20h34M10 26H6a3 3 0 0 0 3 5h2M38 26h4a3 3 0 0 1-3 5h-2"/><circle cx="19" cy="32" r="2"/><circle cx="28" cy="32" r="2"/>',
  arbattle:'<path d="M8 22L24 8l16 14"/><path d="M12 20v20h24V20"/><circle cx="24" cy="29" r="7"/><path d="M24 18v6M24 34v6M13 29h6M29 29h6"/><circle cx="24" cy="29" r="1.6" fill="currentColor" stroke="none"/>',
  parking:'<rect x="8" y="6" width="32" height="36" rx="4"/><path d="M19 35V13h7a7 7 0 0 1 0 14h-7"/><path d="M13 40h22"/>',
  backend:'<path d="M24 6v10M24 16L12 26M24 16l12 10"/><rect x="6" y="26" width="12" height="14" rx="2"/><rect x="30" y="26" width="12" height="14" rx="2"/><circle cx="24" cy="8" r="3" fill="currentColor" stroke="none"/>',
  spot:'<rect x="5" y="10" width="16" height="24" rx="2"/><rect x="27" y="10" width="16" height="24" rx="2"/><circle cx="13" cy="18" r="3"/><path d="M7 31l5-6 4 4 3-3"/><circle cx="35" cy="18" r="3" fill="currentColor" stroke="none"/><path d="M29 31l5-6 4 4 3-3"/><circle cx="35" cy="27" r="1.8" fill="currentColor" stroke="none"/>',
  dumbbell:'<path d="M14 14v20M20 10v28M28 10v28M34 14v20M20 24h8"/><path d="M8 19v10M40 19v10"/>',
  phone:'<rect x="15" y="5" width="18" height="38" rx="4"/><path d="M15 13h18M15 36h18"/><circle cx="24" cy="40" r="1.4" fill="currentColor" stroke="none"/><path d="M20 20h.1M24 20h.1M28 20h.1M20 25h.1M24 25h.1M28 25h.1M20 30h.1M24 30h.1M28 30h.1" stroke-width="3"/>',
  flipphone:'<rect x="16" y="4" width="16" height="17" rx="3"/><rect x="16" y="27" width="16" height="17" rx="3"/><path d="M13 24h22"/><circle cx="22" cy="15" r="1.8" fill="currentColor" stroke="none"/><path d="M24 15V9l4 1.5"/><path d="M20 32h.1M24 32h.1M28 32h.1M20 37h.1M24 37h.1M28 37h.1M20 42h.1M24 42h.1M28 42h.1" stroke-width="3"/>',
  hanja:'<rect x="8" y="8" width="32" height="32" rx="2"/><path d="M14 16h20M24 16v6M15 28h18M24 22v12M17 38l7-8 7 8"/>',
  lotus:'<path d="M24 8c4 5 4 11 0 16-4-5-4-11 0-16z"/><path d="M10 15c6 1 10 5 12 11-6-1-10-5-12-11zM38 15c-6 1-10 5-12 11 6-1 10-5 12-11z"/><path d="M7 30c5 6 11 9 17 9s12-3 17-9c-6 2-11 3-17 3s-11-1-17-3z"/>',
  idiom:'<rect x="7" y="7" width="15" height="15" rx="2"/><rect x="26" y="7" width="15" height="15" rx="2"/><rect x="7" y="26" width="15" height="15" rx="2"/><rect x="26" y="26" width="15" height="15" rx="2"/><path d="M11 14h7M30 14h7M11 33h7M30 33h7"/>',
  proverb:'<path d="M10 8h24a4 4 0 0 1 4 4v28H14a4 4 0 0 1-4-4z"/><path d="M10 36a4 4 0 0 1 4-4h24"/><path d="M17 17h14M17 24h10"/>',
  quote:'<path d="M12 34c-3-2-5-6-5-10 0-6 4-11 10-13l2 4c-4 2-6 4-6 7h7v12zM32 34c-3-2-5-6-5-10 0-6 4-11 10-13l2 4c-4 2-6 4-6 7h7v12z"/>',
  atom:'<circle cx="24" cy="24" r="3" fill="currentColor" stroke="none"/><ellipse cx="24" cy="24" rx="18" ry="7"/><ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(60 24 24)"/><ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(120 24 24)"/>',
  flask:'<path d="M20 6h8M22 6v12L11 38a3 3 0 0 0 3 4h20a3 3 0 0 0 3-4L26 18V6"/><path d="M16 30h16"/><circle cx="21" cy="36" r="1.6"/><circle cx="28" cy="33" r="1.2"/>',
  leaf:'<path d="M38 8C22 10 11 20 10 36c16-1 26-12 28-28z"/><path d="M10 38C16 28 25 19 36 11"/>',
  globe:'<circle cx="24" cy="24" r="17"/><path d="M7 24h34M24 7c5 5 7 10 7 17s-2 12-7 17c-5-5-7-10-7-17s2-12 7-17z"/>',
  capital:'<path d="M24 42S11 31 11 19a13 13 0 0 1 26 0c0 12-13 23-13 23z"/><circle cx="24" cy="19" r="5"/><path d="M24 15v8M20 19h8"/>',
  dashboard:'<rect x="6" y="8" width="36" height="32" rx="3"/><path d="M6 16h36M18 16v24"/><circle cx="30" cy="28" r="6"/><path d="M24 28h12M30 22c2.5 2 2.5 10 0 12M30 22c-2.5 2-2.5 10 0 12"/>',
  wordbook:'<path d="M24 12c-4-3-9-4-15-3v28c6-1 11 0 15 3 4-3 9-4 15-3V9c-6-1-11 0-15 3z"/><path d="M24 12v28"/><circle cx="16" cy="20" r="3.4"/><path d="M16 16.6c.6-1.8 2-3 3.8-3.4M31 17l1.6 3.4 3.7.5-2.7 2.6.7 3.7-3.3-1.8-3.3 1.8.7-3.7-2.7-2.6 3.7-.5z"/>',
  tent:'<path d="M24 7L43 40H5z"/><path d="M24 22l8 18H16z"/><path d="M24 7v15M3 43h42"/><circle cx="24" cy="5" r="1.8" fill="currentColor" stroke="none"/>'
};
const CATEGORIES = [
  {id:'game', name:'게임', accent:'#7fb0cc'},
  {id:'play', name:'놀이·체험', accent:'#c9a86a'},
  {id:'life', name:'생활', accent:'#8fbc94'},
  {id:'study', name:'공부·도구', accent:'#b49ac9'}
];
/* aliases: 이름·설명에 없지만 흔히 쓰는 말로도 찾게 한다(영어, 주식, 레시피 등).
   엉뚱한 앱이 걸리지 않게 앱마다 좁게 잡았다. */
const APPS = [
  {name:'가나다 블록', desc:'한글 블록 놀이', href:'../', icon:'blocks', cat:'play', aliases:['한글놀이']},
  {name:'롤플레이', desc:'역할극 놀이', href:'../roleplay.html', icon:'masks', cat:'play', aliases:['역할놀이']},
  {name:'광화문 조립대', desc:'광화문 조립', href:'../gwanghwamun/web/app.html', icon:'gate', cat:'play', aliases:['궁궐']},
  {name:'구독 갱신일 관리', desc:'갱신일 챙기기', href:'../subscription-renewal-manager/', icon:'calendar', cat:'life', aliases:['구독관리','정기구독']},
  {name:'바둑 학습', desc:'단계별 공부', href:'../baduk-learning/', icon:'go', cat:'game', aliases:['보드게임']},
  {name:'무한매수법·동파법 비교', desc:'투자 전략 비교', href:'../infinite-buying-dongpa-lab/', icon:'chart', cat:'study', aliases:['주식','주식투자']},
  {name:'하늘박물관', desc:'항공 박물관', href:'../aviation-museum/', icon:'plane', cat:'play', aliases:['비행기','항공기']},
  {name:'스도쿠 대결', desc:'혼자·둘이 대결', href:'../sudoku-duel/', icon:'sudoku', cat:'game', aliases:['숫자퍼즐','퍼즐']},
  {name:'미로탈출', desc:'유아용 미로', href:'../maze-escape/', icon:'maze', cat:'game', aliases:['미로찾기']},
  {name:'타로', desc:'카드 해석 보기', href:'../tarot/', icon:'tarot', cat:'play', aliases:['운세']},
  {name:'발음 섀도잉', desc:'US·UK 발음 연습', href:'../pronunciation-shadowing/', icon:'mic', cat:'study', aliases:['영어','영어발음','english']},
  {name:'장기 학습', desc:'단계별 공부', href:'../janggi-learning/', icon:'janggi', cat:'game', aliases:['보드게임']},
  {name:'체스 학습', desc:'단계별 공부', href:'../chess-learning/', icon:'chess', cat:'game', aliases:['보드게임']},
  {name:'재료 요리 추천', desc:'재료로 요리 찾기', href:'../recipe-by-ingredients/', icon:'recipe', cat:'life', aliases:['레시피','recipe']},
  {name:'홈배틀 AR', desc:'카메라로 대결', href:'../ar-home-battle/', icon:'arbattle', cat:'game', aliases:['드론','증강현실']},
  {name:'서울 공영주차장', desc:'잔여석 확인', href:'../seoul-parking/', icon:'parking', cat:'life', aliases:['파킹']},
  {name:'틀린그림찾기', desc:'유아·어른 20단계', href:'../spot-difference/', icon:'spot', cat:'game', aliases:['퍼즐']},
  {name:'캠핑 퍼즐', desc:'3D 조각 맞추기', href:'../crazy-campers/', icon:'tent', cat:'game', aliases:['캠핑','퍼즐','campers','crazy']},
  {name:'backend 산출물 차이', desc:'native·autosar', href:'../backend-artifacts/', icon:'backend', cat:'study', aliases:['백엔드','오토사']},
  {name:'놀이 전화', desc:'번호 누르기 놀이', href:'../kids-phone/', icon:'phone', cat:'play', aliases:['전화','폰','전화놀이','휴대폰']},
  {name:'헬스 다이어리', desc:'운동 추천·기록', href:'../health-diary/', icon:'dumbbell', cat:'life', aliases:['헬스','운동','다이어리','근력']},
  {name:'장난감 폴더폰', desc:'버튼 동요·접기 놀이', href:'../toy-flip-phone/', icon:'flipphone', cat:'play', aliases:['동요','장난감폰','폴더폰']},
  {name:'영유아 단어장', desc:'이모지·한영 단어', href:'../kids-wordbook/', icon:'wordbook', cat:'play', aliases:['단어장','영유아','단어','wordbook','kids']},
  {name:'천자문', desc:'250구 훈음 공부', href:'../cheonjamun/', icon:'hanja', cat:'study', aliases:['한자','천자문공부']},
  {name:'반야심경', desc:'원문·훈음·외우기', href:'../banyasimgyeong/', icon:'lotus', cat:'study', aliases:['심경','불경','반야']},
  {name:'사자성어', desc:'412개 훈음 공부', href:'../sajaseongeo/', icon:'idiom', cat:'study', aliases:['한자성어']},
  {name:'속담·격언', desc:'속담 230·격언 60', href:'../sokdam/', icon:'proverb', cat:'study', aliases:['속담','격언','명언']},
  {name:'유명 영어 문장', desc:'연설문·명문장', href:'../famous-english/', icon:'quote', cat:'study', aliases:['영어명언','연설문','링컨']},
  {name:'물리 실습', desc:'3D 물리엔진 50개', href:'../physics-lab/', icon:'atom', cat:'study', aliases:['물리','과학실험']},
  {name:'화학 실습', desc:'실습 50개', href:'../chemistry-lab/', icon:'flask', cat:'study', aliases:['화학','과학실험']},
  {name:'생물 실습', desc:'실습 50개', href:'../biology-lab/', icon:'leaf', cat:'study', aliases:['생물','과학실험']},
  {name:'지구과학 실습', desc:'실습 64개', href:'../earth-lab/', icon:'globe', cat:'study', aliases:['지구과학','과학실험']},
  {name:'세계 수도', desc:'197개국 수도', href:'../capitals/', icon:'capital', cat:'study', aliases:['수도','나라수도']},
  {name:'관리자 대시보드', desc:'지구본·차트 화면', href:'../admin-dashboard/', icon:'dashboard', cat:'study', aliases:['대시보드','dashboard','관리자']}
];
function appsInCategory(id){ return APPS.filter(a=>a.cat===id); }
function appByName(name){ return APPS.find(a=>a.name===name); }
function categoryById(id){ return CATEGORIES.find(c=>c.id===id); }

/* 하나의 벌집: 앱 34칸 + 카테고리 제목 4칸 = 38칸이 변을 맞대어 이어진다.
   카테고리 제목 칸은 자기 카테고리 앱들 사이에 끼어 있고, 같은 카테고리
   칸끼리는 서로 붙어 한 덩어리를 이룬다. 빈 칸은 없다.
   좌표는 odd-r 오프셋(col,row): x = 칸너비*(col + 홀수 행이면 0.5),
   y = 행간격*row, 행간격 = 칸높이*3/4, 칸높이 = 칸너비*2/√3.
   넓은 화면은 6.5칸 너비 6열×6행에 아래 가운데 2칸, 폰은 3.5칸 너비
   세로형 3열×12행에 아래 2칸으로 같은 38칸을 재배열한다. 너비를
   늘리지 않아 칸 크기는 그대로고, 벌집 아래 끝만 뾰족해진다.
   공부·도구가 앱 14개+제목 1칸으로 가장 큰 덩어리다. */
function catCell(id, col, row){ return {kind:'cat', cat:id, col, row}; }
function appCell(name, col, row){ return {kind:'app', name, cat:appByName(name).cat, col, row}; }
const LAYOUTS = {
  wide: [
    appCell('바둑 학습',0,0), appCell('장기 학습',1,0), appCell('체스 학습',2,0), appCell('스도쿠 대결',3,0), appCell('미로탈출',4,0), appCell('가나다 블록',5,0),
    appCell('틀린그림찾기',0,1), catCell('game',1,1), appCell('홈배틀 AR',2,1), appCell('캠핑 퍼즐',3,1), appCell('롤플레이',4,1), appCell('광화문 조립대',5,1),
    appCell('하늘박물관',0,2), appCell('타로',1,2), appCell('놀이 전화',2,2), catCell('play',3,2), appCell('장난감 폴더폰',4,2), appCell('영유아 단어장',5,2),
    appCell('구독 갱신일 관리',0,3), catCell('life',1,3), appCell('재료 요리 추천',2,3), appCell('헬스 다이어리',3,3), appCell('무한매수법·동파법 비교',4,3), appCell('발음 섀도잉',5,3),
    appCell('서울 공영주차장',0,4), appCell('backend 산출물 차이',1,4), appCell('천자문',2,4), appCell('반야심경',3,4), catCell('study',4,4), appCell('속담·격언',5,4),
    appCell('사자성어',0,5), appCell('유명 영어 문장',1,5), appCell('물리 실습',2,5), appCell('화학 실습',3,5), appCell('생물 실습',4,5), appCell('지구과학 실습',5,5),
    appCell('세계 수도',2,6), appCell('관리자 대시보드',3,6)
  ],
  tall: [
    appCell('바둑 학습',0,0), catCell('game',1,0), appCell('장기 학습',2,0),
    appCell('체스 학습',0,1), appCell('스도쿠 대결',1,1), appCell('미로탈출',2,1),
    appCell('틀린그림찾기',0,2), appCell('홈배틀 AR',1,2), appCell('캠핑 퍼즐',2,2),
    appCell('가나다 블록',0,3), catCell('play',1,3), appCell('롤플레이',2,3),
    appCell('광화문 조립대',0,4), appCell('하늘박물관',1,4), appCell('타로',2,4),
    appCell('놀이 전화',0,5), appCell('장난감 폴더폰',1,5), appCell('영유아 단어장',2,5),
    appCell('구독 갱신일 관리',0,6), catCell('life',1,6), appCell('재료 요리 추천',2,6),
    appCell('헬스 다이어리',0,7), appCell('서울 공영주차장',1,7), appCell('무한매수법·동파법 비교',2,7),
    appCell('발음 섀도잉',0,8), appCell('backend 산출물 차이',1,8), appCell('천자문',2,8),
    appCell('반야심경',0,9), catCell('study',1,9), appCell('사자성어',2,9),
    appCell('속담·격언',0,10), appCell('유명 영어 문장',1,10), appCell('물리 실습',2,10),
    appCell('화학 실습',0,11), appCell('생물 실습',1,11), appCell('지구과학 실습',2,11),
    appCell('세계 수도',1,12), appCell('관리자 대시보드',2,12)
  ]
};
const LAYOUT_UNITS = {wide:6.5, tall:3.5}; // 벌집 전체 너비(칸 단위)
function layoutNameForInner(innerWidth){ return innerWidth >= 620 ? 'wide' : 'tall'; }
function cellSizeForInner(innerWidth, layoutName){
  const units = LAYOUT_UNITS[layoutName];
  let cell = Math.floor(innerWidth / units);
  cell = Math.min(layoutName === 'wide' ? 168 : 132, cell);
  cell -= cell % 2;
  return {cell: Math.max(72, cell), gap: 3};
}
/* odd-r 오프셋 이웃 칸: 짝수 행과 홀수 행에서 대각 이웃이 다르다. */
function neighborCoords(col, row){
  return row % 2 === 0
    ? [[col+1,row],[col-1,row],[col-1,row-1],[col,row-1],[col-1,row+1],[col,row+1]]
    : [[col+1,row],[col-1,row],[col,row-1],[col+1,row-1],[col,row+1],[col+1,row+1]];
}
function layoutHive(layoutName, cell, gap){
  const cells = LAYOUTS[layoutName];
  const hexH = Math.round(cell*2/Math.sqrt(3));
  const pitchY = Math.round(hexH*0.75);
  const renderW = cell - gap;
  const renderH = Math.round(renderW*2/Math.sqrt(3));
  const positions = cells.map(c=>{
    const x = Math.round(cell*(c.col + (c.row % 2 ? 0.5 : 0)));
    const y = pitchY*c.row;
    return {...c, x:x + gap/2, y:y + Math.round((hexH-renderH)/2),
      cx:x + cell/2, cy:y + hexH/2};
  });
  const rows = Math.max(...cells.map(c=>c.row)) + 1;
  return {positions, width:Math.round(cell*LAYOUT_UNITS[layoutName]),
    height:hexH + pitchY*(rows-1), hexH, renderW, renderH, pitchY, rows};
}
/* 칸 안에 아이콘+이름+설명이 잘리지 않고 들어가는지 추정한다.
   글자 너비: 한글 1em(Apple SD Gothic Neo 기준, Noto·Pretendard는 0.92em라 보수적),
   영문 0.60em(굵은 backend·US·UK 실측), 숫자 0.62em, 공백 0.32em, 가운뎃점 0.55em(Noto 실측).
   줄바꿈은 띄어쓰기 뒤와, render가 가운뎃점 뒤에 넣는 <wbr> 자리에서만 일어난다.
   가운뎃점(U+00B7)은 유니코드 줄바꿈 클래스 AI라 word-break:keep-all에서는
   그 뒤에서 저절로 접히지 않는다. <wbr>가 없으면 '무한매수법·동파법'이 한 덩어리로
   남아 작은 칸에서 테두리를 넘고 잘린다.
   각 줄은 그 줄 중심 높이에서 테두리 안쪽 육각형(::before)이 허용하는 너비 안에
   있어야 한다. 바깥 육각형이 아니라 안쪽 기준이라야 글자가 테두리에 닿지 않는다. */
function charWidthEm(ch){
  if(ch === ' ') return 0.32;
  if(ch === '·') return 0.55;
  if(/[0-9]/.test(ch)) return 0.62;
  if(/[A-Za-z]/.test(ch)) return 0.60;
  return 1;
}
function textWidthPx(text, fontSize){
  return [...text].reduce((s,ch)=>s + charWidthEm(ch), 0) * fontSize;
}
function wrapLines(text, fontSize, maxWidth){
  const tokens = text.split(/(?<=[ ·])/).filter(Boolean);
  const lines = [];
  let cur = '';
  for(const t of tokens){
    const next = cur + t;
    if(cur && textWidthPx(next.trimEnd(), fontSize) > maxWidth){
      lines.push(cur.trimEnd()); cur = t.trimStart();
    } else cur = next;
  }
  if(cur.trim()) lines.push(cur.trim());
  return lines;
}
function fontSizes(cell){
  return {
    name: Math.min(16, Math.max(11, cell*0.115)),
    desc: Math.min(13, Math.max(10, cell*0.095)),
    icon: Math.min(40, Math.max(20, cell*0.26)),
    catTitle: Math.min(24, Math.max(15, cell*0.16))
  };
}
/* 실제 칸 기하: 요소 너비는 칸 간격에서 틈 3px를 뺀 renderW, 글 상자는 그 80%.
   테두리는 ::before inset(최소 3px, 칸 너비의 2.2%)만큼 안쪽으로 들어간 육각형이다.
   작은 화면(너비 360px 이하, 칸 96 이하)에서는 styles.css가 아이콘을 20px로,
   flex gap을 2px로 줄인다. 그러지 않으면 320px 화면(칸 84)에서 설명 줄이
   안쪽 테두리를 넘는다(구독 '갱신일 챙기기' 63.2px > 허용 54.9px). */
function cellGeometry(cell){
  const renderW = cell - 3;
  const renderH = Math.round(renderW*2/Math.sqrt(3));
  const border = Math.max(3, cell*0.022);
  const tight = cell <= 96;
  return {renderW, renderH, border,
    innerW: renderW - 2*border, innerH: renderH - 2*border,
    boxW: renderW*0.80, gap: tight ? 2 : 4, iconCap: tight ? 20 : Infinity};
}
/* 중심에서 dy만큼 떨어진 높이에서 테두리 안쪽 육각형의 너비 */
function innerHexWidth(cell, dy){
  const g = cellGeometry(cell);
  const a = Math.abs(dy);
  if(a <= g.innerH/4) return g.innerW;
  if(a >= g.innerH/2) return 0;
  return g.innerW * (g.innerH/2 - a) / (g.innerH/4);
}
function cellTextFit(app, cell){
  const fs = fontSizes(cell);
  const g = cellGeometry(cell);
  const icon = Math.min(fs.icon, g.iconCap);
  const nameLines = wrapLines(app.name, fs.name, g.boxW);
  const descLines = wrapLines(app.desc, fs.desc, g.boxW);
  const nameH = nameLines.length * fs.name * 1.18;
  const descH = descLines.length * fs.desc * 1.2;
  const totalH = icon + g.gap + nameH + g.gap + descH;
  const top = -totalH/2;
  const lines = [];
  nameLines.forEach((t,i)=>lines.push({text:t, size:fs.name,
    dy:top + icon + g.gap + fs.name*1.18*(i+0.5)}));
  descLines.forEach((t,i)=>lines.push({text:t, size:fs.desc,
    dy:top + icon + g.gap + nameH + g.gap + fs.desc*1.2*(i+0.5)}));
  /* 아이콘 그림은 viewBox 안쪽 약 82%만 차지하므로 그 폭으로 본다 */
  const iconStrokeW = icon*0.82;
  const iconFits = iconStrokeW <= Math.min(
    innerHexWidth(cell, top + icon*0.09), innerHexWidth(cell, top + icon*0.91));
  const fits = nameLines.length <= 2 && descLines.length <= 2 &&
    totalH <= g.innerH && iconFits &&
    lines.every(l=>textWidthPx(l.text, l.size) <= innerHexWidth(cell, l.dy));
  return {fits, nameLines, descLines, totalH, hexH:g.innerH, fs, geometry:g};
}
/* 검색은 대소문자·띄어쓰기·중점 차이를 무시한다. */
function normalizeSearch(s){ return String(s||'').toLowerCase().replace(/[\s·]+/g,''); }
function matchesQuery(app, query){
  const q = normalizeSearch(query);
  if(!q) return true;
  const cat = categoryById(app.cat);
  return normalizeSearch(app.name).includes(q) || normalizeSearch(app.desc).includes(q) ||
    (app.aliases || []).some(a=>normalizeSearch(a).includes(q)) ||
    (cat ? normalizeSearch(cat.name).includes(q) : false);
}
function filterApps(query){ return APPS.filter(a=>matchesQuery(a, query)); }

/* 가운뎃점 뒤에 <wbr>를 넣어 그 자리에서 접힐 수 있게 한다.
   keep-all에서는 가운뎃점(AI 클래스) 뒤에서 저절로 접히지 않기 때문이다. */
function fillWithBreaks(el, text){
  el.textContent = '';
  text.split(/(?<=·)/).forEach((part, i, parts)=>{
    el.appendChild(document.createTextNode(part));
    if(i < parts.length - 1) el.appendChild(document.createElement('wbr'));
  });
}
function render(){
  const query = document.getElementById('search').value;
  const searching = normalizeSearch(query).length > 0;
  const box = document.getElementById('hive');
  box.textContent = '';
  const hitCount = filterApps(query).length;
  const noHits = hitCount === 0;
  document.getElementById('empty').hidden = !noHits;
  box.hidden = noHits;
  const status = document.getElementById('status');
  if(status){
    const msg = !searching ? '' : noHits ? '검색 결과가 없어요' : '앱 ' + hitCount + '개가 보여요';
    if(status.textContent !== msg) status.textContent = msg;
  }
  if(noHits) return;
  const main = document.querySelector('main');
  const inner = Math.max(260, main.clientWidth);
  const layoutName = layoutNameForInner(inner);
  const size = cellSizeForInner(inner, layoutName);
  const layout = layoutHive(layoutName, size.cell, size.gap);
  box.style.width = layout.width + 'px';
  box.style.height = layout.height + 'px';
  box.style.setProperty('--cell', size.cell + 'px');
  box.dataset.layout = layoutName;
  const catHits = {};
  for(const cat of CATEGORIES)
    catHits[cat.id] = appsInCategory(cat.id).filter(a=>matchesQuery(a, query)).length;
  for(const pos of layout.positions){
    const el = document.createElement(pos.kind === 'app' ? 'a' : 'div');
    el.style.left = pos.x + 'px'; el.style.top = pos.y + 'px';
    el.style.width = layout.renderW + 'px'; el.style.height = layout.renderH + 'px';
    el.dataset.cat = pos.cat;
    if(pos.kind === 'cat'){
      const cat = categoryById(pos.cat);
      const count = appsInCategory(cat.id).length;
      const dimmed = searching && catHits[cat.id] === 0;
      el.className = 'hex cat-cell' + (dimmed ? ' dim' : '');
      el.setAttribute('role', 'heading');
      el.setAttribute('aria-level', '2');
      el.setAttribute('aria-label', cat.name + ' 카테고리, 앱 ' + count + '개');
      if(dimmed){ el.setAttribute('aria-hidden', 'true'); el.inert = true; }
      el.innerHTML = '<span class="cat-title"></span><span class="cat-count"></span>';
      el.querySelector('.cat-title').textContent = cat.name;
      el.querySelector('.cat-count').textContent =
        searching ? catHits[cat.id] + ' / ' + count + '개' : '앱 ' + count + '개';
    } else {
      const a = appByName(pos.name);
      const hit = matchesQuery(a, query);
      const dimmed = searching && !hit;
      el.className = 'hex' + (searching ? (hit ? ' hit' : ' dim') : '');
      el.href = a.href;
      el.setAttribute('aria-label', a.name + ' 열기 — ' + a.desc);
      if(dimmed){
        el.tabIndex = -1;
        el.setAttribute('aria-hidden', 'true');
        el.inert = true;
      }
      el.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">' + ICONS[a.icon] + '</svg>' +
        '<span class="name"></span><span class="desc"></span>';
      fillWithBreaks(el.querySelector('.name'), a.name);
      fillWithBreaks(el.querySelector('.desc'), a.desc);
      el.title = a.name + ' — ' + a.desc;
    }
    box.appendChild(el);
  }
}
function setTheme(light, save){
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  if(save){ try{ localStorage.setItem('home-theme', light ? 'light' : 'dark'); }catch(e){} }
  const btn = document.getElementById('theme');
  btn.textContent = light ? '어둡게' : '밝게';
  btn.setAttribute('aria-label', light ? '어두운 화면으로 바꾸기' : '밝은 화면으로 바꾸기');
}
if (typeof document !== 'undefined'){
  document.getElementById('search').addEventListener('input', render);
  let t, lastWidth = window.innerWidth;
  window.addEventListener('resize', ()=>{
    if(window.innerWidth === lastWidth) return; // 주소창 접힘 등 높이만 바뀐 경우
    lastWidth = window.innerWidth;
    clearTimeout(t); t=setTimeout(render, 120);
  });
  document.getElementById('theme').addEventListener('click', ()=>{
    setTheme(document.documentElement.dataset.theme !== 'light', true);
  });
  let savedTheme = null;
  try{ savedTheme = localStorage.getItem('home-theme'); }catch(e){}
  setTheme(savedTheme ? savedTheme === 'light'
    : !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches));
  render();
}
if (typeof module !== 'undefined') module.exports = {APPS, ICONS, CATEGORIES, appsInCategory, appByName, categoryById, LAYOUTS, LAYOUT_UNITS, layoutNameForInner, cellSizeForInner, neighborCoords, layoutHive, charWidthEm, textWidthPx, wrapLines, fontSizes, cellGeometry, innerHexWidth, cellTextFit, normalizeSearch, matchesQuery, filterApps};
