'use strict';
/* 실루엣 애니메이션: 관절 좌표 키프레임(A↔B)을 보간해 SVG로 그린다.
   좌표계 0~100, 바닥 y=92. 옆모습 기준, 먼쪽 팔다리는 살짝 어둡게 겹친다. */
const JOINTS=['head','neck','hip','sh','el','wr','el2','wr2','kn','an','kn2','an2'];
function P(o){
  /* 현실 비율 기준 자세: 키 약 82.5단위, 머리 지름 11단위(1/7.5),
     몸통 24.5, 대퇴 21, 하퇴 20.5, 상완 15, 전완 14. 바닥 y=92. */
  const base={head:[51,15],neck:[50,22.5],hip:[50,47],sh:[50,24.5],el:[48,39.5],wr:[48,53.5],
    el2:[53,39.5],wr2:[53,53.5],kn:[50,68],an:[50,88.5],kn2:[55,68],an2:[55,88.5]};
  return Object.assign(base,o||{});
}
const STAND=P();
const PATTERNS={
  squat:{a:P({kn:[52,72],an:[52,90],kn2:[58,72],an2:[58,90]}),b:P({hip:[42,64],neck:[52,42],head:[54,34],sh:[52,44],el:[62,50],wr:[72,48],el2:[64,54],wr2:[74,53],kn:[58,74],an:[52,90],kn2:[62,74],an2:[58,90]})},
  hinge:{a:P({el:[50,46],wr:[52,60],el2:[55,46],wr2:[57,60]}),b:P({hip:[40,54],neck:[60,40],head:[66,36],sh:[60,42],el:[62,56],wr:[62,72],el2:[66,56],wr2:[66,72],kn:[48,72],an:[50,90],kn2:[53,72],an2:[56,90]})},
  benchpress:{a:P({head:[24,58],neck:[32,60],hip:[58,62],sh:[34,58],el:[36,44],wr:[36,30],el2:[40,44],wr2:[40,30],kn:[72,74],an:[72,90],kn2:[76,74],an2:[76,90]}),
              b:P({head:[24,58],neck:[32,60],hip:[58,62],sh:[34,58],el:[26,52],wr:[36,44],el2:[30,54],wr2:[40,44],kn:[72,74],an:[72,90],kn2:[76,74],an2:[76,90]})},
  inclinepress:{a:P({head:[30,44],neck:[38,50],hip:[58,64],sh:[40,50],el:[42,36],wr:[42,22],el2:[46,36],wr2:[46,22],kn:[72,76],an:[72,90],kn2:[76,76],an2:[76,90]}),
              b:P({head:[30,44],neck:[38,50],hip:[58,64],sh:[40,50],el:[32,46],wr:[42,36],el2:[36,48],wr2:[46,36],kn:[72,76],an:[72,90],kn2:[76,76],an2:[76,90]})},
  fly:{a:P({el:[38,40],wr:[34,32],el2:[62,40],wr2:[66,32]}),b:P({el:[58,40],wr:[66,36],el2:[60,46],wr2:[68,42]})},
  pushup:{a:P({head:[22,52],neck:[30,55],hip:[58,60],sh:[32,56],el:[34,72],wr:[34,88],el2:[38,72],wr2:[38,88],kn:[74,72],an:[88,86],kn2:[76,76],an2:[89,89]}),
          b:P({head:[22,64],neck:[30,66],hip:[58,68],sh:[32,67],el:[24,76],wr:[34,88],el2:[28,78],wr2:[38,88],kn:[74,78],an:[88,86],kn2:[76,80],an2:[89,89]})},
  declinepushup:{a:P({head:[20,62],neck:[28,63],hip:[56,58],sh:[30,63],el:[32,76],wr:[32,89],el2:[36,76],wr2:[36,89],kn:[72,52],an:[86,48],kn2:[74,56],an2:[87,52]}),
          b:P({head:[20,72],neck:[28,72],hip:[56,64],sh:[30,72],el:[22,80],wr:[32,89],el2:[26,82],wr2:[36,89],kn:[72,56],an:[86,48],kn2:[74,59],an2:[87,52]})},
  row:{a:P({hip:[42,54],neck:[60,42],head:[66,38],sh:[60,44],el:[60,58],wr:[60,72],el2:[64,58],wr2:[64,72],kn:[48,72],an:[50,90],kn2:[53,72],an2:[56,90]}),
       b:P({hip:[42,54],neck:[60,42],head:[66,38],sh:[60,44],el:[46,48],wr:[52,58],el2:[50,52],wr2:[56,60],kn:[48,72],an:[50,90],kn2:[53,72],an2:[56,90]})},
  latpull:{a:P({el:[42,22],wr:[38,8],el2:[58,22],wr2:[62,8],hip:[50,58],kn:[58,72],an:[58,90],kn2:[64,72],an2:[64,90]}),
           b:P({el:[38,40],wr:[42,26],el2:[62,40],wr2:[58,26],hip:[50,58],kn:[58,72],an:[58,90],kn2:[64,72],an2:[64,90]})},
  seatedrow:{a:P({hip:[44,62],neck:[46,38],head:[46,30],sh:[46,40],el:[58,48],wr:[72,50],el2:[60,52],wr2:[74,54],kn:[62,66],an:[78,84],kn2:[64,70],an2:[80,87]}),
             b:P({hip:[44,62],neck:[46,38],head:[46,30],sh:[46,40],el:[38,52],wr:[50,56],el2:[42,55],wr2:[54,58],kn:[62,66],an:[78,84],kn2:[64,70],an2:[80,87]})},
  pullup:{a:P({head:[50,26],neck:[50,34],hip:[50,58],sh:[50,36],el:[44,22],wr:[42,10],el2:[56,22],wr2:[58,10],kn:[50,76],an:[52,90],kn2:[55,76],an2:[57,90]}),
          b:P({head:[50,14],neck:[50,22],hip:[50,46],sh:[50,24],el:[36,28],wr:[42,10],el2:[64,28],wr2:[58,10],kn:[50,64],an:[52,80],kn2:[55,64],an2:[57,80]})},
  invertedrow:{a:P({head:[24,66],neck:[32,68],hip:[58,72],sh:[34,68],el:[36,54],wr:[38,40],el2:[40,54],wr2:[42,40],kn:[74,78],an:[88,88],kn2:[76,80],an2:[89,90]}),
               b:P({head:[24,52],neck:[32,54],hip:[58,64],sh:[34,55],el:[26,48],wr:[38,40],el2:[30,50],wr2:[42,40],kn:[74,72],an:[88,86],kn2:[76,75],an2:[89,88]})},
  superman:{a:P({head:[20,78],neck:[28,80],hip:[56,82],sh:[30,80],el:[22,84],wr:[14,86],el2:[24,86],wr2:[16,89],kn:[72,84],an:[86,86],kn2:[74,87],an2:[87,89]}),
            b:P({head:[20,66],neck:[28,72],hip:[56,80],sh:[30,73],el:[20,68],wr:[10,62],el2:[22,72],wr2:[13,68],kn:[72,76],an:[86,68],kn2:[74,79],an2:[87,73]})},
  birddog:{a:P({head:[24,58],neck:[32,60],hip:[58,58],sh:[34,61],el:[34,75],wr:[34,89],el2:[38,75],wr2:[38,89],kn:[58,76],an:[58,89],kn2:[62,76],an2:[62,89]}),
           b:P({head:[24,58],neck:[32,60],hip:[58,58],sh:[34,61],el:[24,58],wr:[12,56],el2:[38,75],wr2:[38,89],kn:[58,76],an:[58,89],kn2:[74,58],an2:[88,56]})},
  ohp:{a:P({el:[40,42],wr:[40,30],el2:[60,42],wr2:[60,30]}),b:P({el:[44,20],wr:[44,6],el2:[56,20],wr2:[56,6]})},
  lateralraise:{a:P({el:[42,46],wr:[40,58],el2:[58,46],wr2:[60,58]}),b:P({el:[34,32],wr:[22,32],el2:[66,32],wr2:[78,32]})},
  facepull:{a:P({el:[58,40],wr:[74,36],el2:[60,45],wr2:[76,41]}),b:P({el:[38,30],wr:[50,26],el2:[62,30],wr2:[54,30]})},
  pikepushup:{a:P({head:[30,66],neck:[38,58],hip:[62,36],sh:[40,58],el:[40,74],wr:[40,89],el2:[44,74],wr2:[44,89],kn:[70,62],an:[76,89],kn2:[74,62],an2:[80,89]}),
              b:P({head:[34,80],neck:[42,68],hip:[62,38],sh:[44,67],el:[34,78],wr:[40,89],el2:[38,80],wr2:[44,89],kn:[70,62],an:[76,89],kn2:[74,62],an2:[80,89]})},
  handstand:{a:P({head:[50,72],neck:[50,64],hip:[50,40],sh:[50,62],el:[48,76],wr:[48,89],el2:[53,76],wr2:[53,89],kn:[50,22],an:[50,6],kn2:[54,22],an2:[55,6]}),
             b:P({head:[50,80],neck:[50,72],hip:[50,46],sh:[50,70],el:[40,80],wr:[48,89],el2:[60,80],wr2:[53,89],kn:[50,28],an:[50,12],kn2:[54,28],an2:[55,12]})},
  ytw:{a:P({head:[22,74],neck:[30,76],hip:[58,80],sh:[32,76],el:[24,70],wr:[14,62],el2:[26,80],wr2:[16,84],kn:[74,83],an:[88,87],kn2:[75,86],an2:[88,90]}),
       b:P({head:[22,68],neck:[30,72],hip:[58,80],sh:[32,72],el:[22,60],wr:[12,50],el2:[30,66],wr2:[20,58],kn:[74,83],an:[88,87],kn2:[75,86],an2:[88,90]})},
  wallslide:{a:P({el:[38,44],wr:[36,30],el2:[62,44],wr2:[64,30]}),b:P({el:[40,24],wr:[38,8],el2:[60,24],wr2:[62,8]})},
  curl:{a:P({el:[46,46],wr:[46,60],el2:[54,46],wr2:[54,60]}),b:P({el:[46,46],wr:[50,32],el2:[54,46],wr2:[57,33]})},
  pushdown:{a:P({el:[46,46],wr:[54,42],el2:[54,46],wr2:[60,44]}),b:P({el:[46,46],wr:[48,60],el2:[54,46],wr2:[56,60]})},
  lyingextension:{a:P({head:[24,58],neck:[32,60],hip:[58,62],sh:[34,58],el:[34,42],wr:[34,28],el2:[38,42],wr2:[38,28],kn:[72,74],an:[72,90],kn2:[76,74],an2:[76,90]}),
                  b:P({head:[24,58],neck:[32,60],hip:[58,62],sh:[34,58],el:[34,42],wr:[24,36],el2:[38,42],wr2:[28,36],kn:[72,74],an:[72,90],kn2:[76,74],an2:[76,90]})},
  kickback:{a:P({hip:[42,54],neck:[58,44],head:[64,40],sh:[58,46],el:[50,54],wr:[52,66],el2:[54,56],wr2:[56,67],kn:[48,72],an:[50,90],kn2:[53,72],an2:[56,90]}),
            b:P({hip:[42,54],neck:[58,44],head:[64,40],sh:[58,46],el:[50,54],wr:[36,58],el2:[54,56],wr2:[40,60],kn:[48,72],an:[50,90],kn2:[53,72],an2:[56,90]})},
  dips:{a:P({head:[50,18],neck:[50,27],hip:[50,50],sh:[50,29],el:[44,42],wr:[44,56],el2:[56,42],wr2:[56,56],kn:[54,68],an:[50,84],kn2:[58,68],an2:[55,84]}),
        b:P({head:[50,30],neck:[50,39],hip:[50,62],sh:[50,41],el:[40,48],wr:[44,56],el2:[60,48],wr2:[56,56],kn:[56,76],an:[50,88],kn2:[60,76],an2:[55,88]})},
  benchdips:{a:P({head:[42,34],neck:[44,42],hip:[48,62],sh:[44,44],el:[38,56],wr:[36,68],el2:[48,56],wr2:[42,68],kn:[66,70],an:[82,86],kn2:[68,73],an2:[84,88]}),
             b:P({head:[42,44],neck:[44,52],hip:[48,72],sh:[44,54],el:[34,60],wr:[36,68],el2:[42,62],wr2:[42,68],kn:[66,76],an:[82,86],kn2:[68,78],an2:[84,88]})},
  wallextension:{a:P({head:[34,30],neck:[38,38],hip:[52,56],sh:[40,40],el:[34,40],wr:[24,34],el2:[38,44],wr2:[28,38],kn:[54,74],an:[56,90],kn2:[59,74],an2:[61,90]}),
                 b:P({head:[30,34],neck:[35,42],hip:[52,56],sh:[37,44],el:[26,52],wr:[24,34],el2:[30,55],wr2:[28,38],kn:[54,74],an:[56,90],kn2:[59,74],an2:[61,90]})},
  cablecrunch:{a:P({head:[46,34],neck:[48,42],hip:[50,62],sh:[48,44],el:[54,52],wr:[56,40],el2:[58,52],wr2:[60,42],kn:[48,78],an:[42,90],kn2:[54,78],an2:[58,90]}),
               b:P({head:[58,52],neck:[56,58],hip:[50,62],sh:[55,59],el:[60,64],wr:[58,52],el2:[63,66],wr2:[62,55],kn:[48,78],an:[42,90],kn2:[54,78],an2:[58,90]})},
  hanginglegraise:{a:P({head:[50,26],neck:[50,34],hip:[50,58],sh:[50,36],el:[45,22],wr:[44,10],el2:[55,22],wr2:[56,10],kn:[50,76],an:[50,90],kn2:[55,76],an2:[55,90]}),
                   b:P({head:[50,26],neck:[50,34],hip:[50,58],sh:[50,36],el:[45,22],wr:[44,10],el2:[55,22],wr2:[56,10],kn:[66,60],an:[80,62],kn2:[67,65],an2:[81,67]})},
  twist:{a:P({hip:[50,64],neck:[48,40],head:[48,32],sh:[48,42],el:[58,50],wr:[68,54],el2:[60,54],wr2:[70,58],kn:[62,72],an:[72,88],kn2:[40,72],an2:[30,88]}),
         b:P({hip:[50,64],neck:[52,40],head:[52,32],sh:[52,42],el:[42,50],wr:[32,54],el2:[40,54],wr2:[30,58],kn:[62,72],an:[72,88],kn2:[40,72],an2:[30,88]})},
  plank:{a:P({head:[22,58],neck:[30,60],hip:[58,64],sh:[32,61],el:[32,76],wr:[40,88],el2:[36,76],wr2:[44,88],kn:[74,74],an:[88,86],kn2:[76,77],an2:[89,89]}),
         b:P({head:[22,56],neck:[30,58],hip:[58,60],sh:[32,59],el:[32,75],wr:[40,88],el2:[36,75],wr2:[44,88],kn:[74,71],an:[88,86],kn2:[76,74],an2:[89,89]})},
  crunch:{a:P({head:[26,76],neck:[34,78],hip:[56,80],sh:[36,78],el:[30,72],wr:[26,68],el2:[34,74],wr2:[30,70],kn:[66,66],an:[72,88],kn2:[70,68],an2:[76,88]}),
          b:P({head:[38,62],neck:[44,68],hip:[56,80],sh:[46,69],el:[40,62],wr:[38,56],el2:[44,64],wr2:[42,58],kn:[66,66],an:[72,88],kn2:[70,68],an2:[76,88]})},
  legraise:{a:P({head:[24,78],neck:[32,80],hip:[54,82],sh:[34,80],el:[30,85],wr:[26,88],el2:[36,85],wr2:[32,88],kn:[70,82],an:[86,84],kn2:[71,86],an2:[86,88]}),
            b:P({head:[24,78],neck:[32,80],hip:[54,82],sh:[34,80],el:[30,85],wr:[26,88],el2:[36,85],wr2:[32,88],kn:[58,64],an:[60,46],kn2:[62,65],an2:[64,47]})},
  deadbug:{a:P({head:[24,78],neck:[32,80],hip:[54,82],sh:[34,80],el:[36,66],wr:[36,54],el2:[40,66],wr2:[40,54],kn:[62,66],an:[72,78],kn2:[66,68],an2:[76,80]}),
           b:P({head:[24,78],neck:[32,80],hip:[54,82],sh:[34,80],el:[26,70],wr:[16,64],el2:[40,66],wr2:[40,54],kn:[62,66],an:[72,78],kn2:[76,80],an2:[90,82]})},
  legpress:{a:P({head:[30,44],neck:[36,52],hip:[48,66],sh:[38,54],el:[44,64],wr:[50,70],el2:[46,66],wr2:[52,72],kn:[62,52],an:[78,44],kn2:[64,58],an2:[80,50]}),
            b:P({head:[30,44],neck:[36,52],hip:[48,66],sh:[38,54],el:[44,64],wr:[50,70],el2:[46,66],wr2:[52,72],kn:[70,58],an:[86,50],kn2:[72,63],an2:[87,56]})},
  legextension:{a:P({hip:[44,62],neck:[44,38],head:[44,30],sh:[44,40],el:[50,52],wr:[56,60],el2:[52,54],wr2:[58,62],kn:[60,66],an:[60,86],kn2:[64,68],an2:[64,88]}),
                b:P({hip:[44,62],neck:[44,38],head:[44,30],sh:[44,40],el:[50,52],wr:[56,60],el2:[52,54],wr2:[58,62],kn:[60,66],an:[80,64],kn2:[64,68],an2:[82,68]})},
  lunge:{a:P({el:[46,46],wr:[46,60],el2:[54,46],wr2:[54,60],kn:[52,72],an:[52,90],kn2:[58,72],an2:[60,90]}),
         b:P({hip:[48,62],neck:[48,40],head:[48,32],sh:[48,42],el:[44,54],wr:[44,66],el2:[53,54],wr2:[53,66],kn:[64,70],an:[66,90],kn2:[40,76],an2:[30,88]})},
  jumpsquat:{a:P({hip:[42,64],neck:[52,42],head:[54,34],sh:[52,44],el:[62,52],wr:[72,54],el2:[64,56],wr2:[74,58],kn:[58,74],an:[52,90],kn2:[62,74],an2:[58,90]}),
             b:P({head:[50,10],neck:[50,19],hip:[50,42],sh:[50,21],el:[40,12],wr:[32,4],el2:[60,12],wr2:[68,4],kn:[48,62],an:[46,80],kn2:[54,62],an2:[56,80]})},
  wallsit:{a:P({hip:[40,60],neck:[38,38],head:[38,30],sh:[38,40],el:[46,50],wr:[56,54],el2:[48,54],wr2:[58,58],kn:[58,64],an:[58,90],kn2:[62,66],an2:[62,90]}),
           b:P({hip:[40,64],neck:[38,42],head:[38,34],sh:[38,44],el:[46,54],wr:[56,58],el2:[48,58],wr2:[58,62],kn:[58,68],an:[58,90],kn2:[62,70],an2:[62,90]})},
  splitsquat:{a:P({el:[44,46],wr:[44,60],el2:[52,46],wr2:[52,60],kn:[52,72],an:[52,90],kn2:[64,64],an2:[78,58]}),
              b:P({hip:[46,64],neck:[46,42],head:[46,34],sh:[46,44],el:[42,56],wr:[42,68],el2:[51,56],wr2:[51,68],kn:[60,72],an:[60,90],kn2:[64,68],an2:[78,58]})},
  legcurl:{a:P({head:[22,72],neck:[30,74],hip:[56,76],sh:[32,74],el:[32,84],wr:[34,89],el2:[36,84],wr2:[38,89],kn:[72,78],an:[88,80],kn2:[73,82],an2:[88,85]}),
           b:P({head:[22,72],neck:[30,74],hip:[56,76],sh:[32,74],el:[32,84],wr:[34,89],el2:[36,84],wr2:[38,89],kn:[72,78],an:[66,58],kn2:[73,82],an2:[69,63]})},
  nordic:{a:P({head:[44,26],neck:[46,34],hip:[50,56],sh:[46,36],el:[54,46],wr:[60,56],el2:[57,48],wr2:[63,58],kn:[52,76],an:[40,88],kn2:[56,76],an2:[45,89]}),
          b:P({head:[62,44],neck:[58,50],hip:[50,62],sh:[57,52],el:[64,62],wr:[70,72],el2:[66,65],wr2:[72,75],kn:[52,78],an:[40,88],kn2:[56,78],an2:[45,89]})},
  bridge:{a:P({head:[24,78],neck:[32,80],hip:[54,82],sh:[34,80],el:[30,85],wr:[26,88],el2:[36,85],wr2:[32,88],kn:[66,68],an:[72,88],kn2:[70,70],an2:[76,88]}),
          b:P({head:[24,78],neck:[32,80],hip:[56,66],sh:[34,80],el:[30,85],wr:[26,88],el2:[36,85],wr2:[32,88],kn:[68,66],an:[72,88],kn2:[71,68],an2:[76,88]})},
  slidingcurl:{a:P({head:[22,76],neck:[30,78],hip:[54,72],sh:[32,78],el:[30,85],wr:[28,89],el2:[34,85],wr2:[32,89],kn:[70,74],an:[86,88],kn2:[72,77],an2:[87,90]}),
               b:P({head:[22,76],neck:[30,78],hip:[54,64],sh:[32,78],el:[30,85],wr:[28,89],el2:[34,85],wr2:[32,89],kn:[64,66],an:[68,88],kn2:[67,69],an2:[72,88]})},
  calfraise:{a:STAND,b:P({head:[50,16],neck:[50,25],hip:[50,48],sh:[50,27],el:[47,41],wr:[47,53],el2:[53,41],wr2:[53,53],kn:[50,68],an:[50,86],kn2:[55,68],an2:[56,86]})},
  seatedcalf:{a:P({hip:[44,62],neck:[44,38],head:[44,30],sh:[44,40],el:[52,52],wr:[60,60],el2:[54,54],wr2:[62,62],kn:[62,66],an:[66,88],kn2:[66,68],an2:[70,88]}),
              b:P({hip:[44,60],neck:[44,36],head:[44,28],sh:[44,38],el:[52,50],wr:[60,58],el2:[54,52],wr2:[62,60],kn:[62,64],an:[66,84],kn2:[66,66],an2:[70,84]})},
  jumpingjack:{a:P({el:[42,46],wr:[40,58],el2:[58,46],wr2:[60,58],kn:[48,72],an:[46,90],kn2:[53,72],an2:[55,90]}),
               b:P({head:[50,14],neck:[50,23],hip:[50,46],sh:[50,25],el:[36,16],wr:[26,8],el2:[64,16],wr2:[74,8],kn:[40,64],an:[30,84],kn2:[60,64],an2:[70,84]})},
  jumprope:{a:P({el:[40,48],wr:[34,56],el2:[60,48],wr2:[66,56],kn:[50,74],an:[50,90],kn2:[55,74],an2:[56,90]}),
            b:P({head:[50,15],neck:[50,24],hip:[50,47],sh:[50,26],el:[40,42],wr:[34,50],el2:[60,42],wr2:[66,50],kn:[50,66],an:[50,82],kn2:[55,66],an2:[56,82]})},
  hipthrust:{a:P({head:[30,52],neck:[38,56],hip:[56,72],sh:[40,56],el:[48,64],wr:[56,66],el2:[50,67],wr2:[58,69],kn:[68,68],an:[72,88],kn2:[71,71],an2:[76,88]}),
             b:P({head:[30,52],neck:[38,56],hip:[58,58],sh:[40,56],el:[48,62],wr:[58,58],el2:[50,65],wr2:[60,61],kn:[68,66],an:[72,88],kn2:[71,69],an2:[76,88]})},
  cablekickback:{a:P({el:[44,44],wr:[40,34],el2:[54,46],wr2:[54,58],kn:[50,72],an:[50,90],kn2:[55,72],an2:[56,90]}),
                 b:P({hip:[48,52],neck:[46,30],head:[45,22],sh:[46,32],el:[42,44],wr:[38,34],el2:[52,46],wr2:[52,58],kn:[50,72],an:[50,90],kn2:[62,66],an2:[76,58]})},
  stepup:{a:P({el:[46,46],wr:[46,60],el2:[54,46],wr2:[54,60],kn:[58,66],an:[66,74],kn2:[52,72],an2:[52,90]}),
          b:P({head:[54,12],neck:[54,21],hip:[54,44],sh:[54,23],el:[50,36],wr:[50,50],el2:[58,36],wr2:[58,50],kn:[62,58],an:[66,74],kn2:[56,64],an2:[58,80]})},
  abduction:{a:P({hip:[48,62],neck:[48,38],head:[48,30],sh:[48,40],el:[42,52],wr:[40,62],el2:[55,52],wr2:[57,62],kn:[56,70],an:[54,88],kn2:[60,70],an2:[60,88]}),
             b:P({hip:[48,62],neck:[48,38],head:[48,30],sh:[48,40],el:[42,52],wr:[40,62],el2:[55,52],wr2:[57,62],kn:[44,70],an:[36,88],kn2:[66,70],an2:[74,88]})},
  frogpump:{a:P({head:[24,78],neck:[32,80],hip:[54,82],sh:[34,80],el:[30,85],wr:[26,88],el2:[36,85],wr2:[32,88],kn:[62,70],an:[68,86],kn2:[66,76],an2:[68,89]}),
            b:P({head:[24,78],neck:[32,80],hip:[56,68],sh:[34,80],el:[30,85],wr:[26,88],el2:[36,85],wr2:[32,88],kn:[64,68],an:[68,86],kn2:[67,74],an2:[68,89]})},
  donkeykick:{a:P({head:[24,58],neck:[32,60],hip:[58,58],sh:[34,61],el:[34,75],wr:[34,89],el2:[38,75],wr2:[38,89],kn:[58,76],an:[58,89],kn2:[62,76],an2:[62,89]}),
              b:P({head:[24,58],neck:[32,60],hip:[58,58],sh:[34,61],el:[34,75],wr:[34,89],el2:[38,75],wr2:[38,89],kn:[58,76],an:[58,89],kn2:[76,50],an2:[88,40]})},
  clamshell:{a:P({head:[24,70],neck:[32,72],hip:[54,74],sh:[34,72],el:[28,80],wr:[24,88],el2:[38,78],wr2:[36,86],kn:[66,70],an:[76,84],kn2:[67,76],an2:[77,87]}),
             b:P({head:[24,70],neck:[32,72],hip:[54,74],sh:[34,72],el:[28,80],wr:[24,88],el2:[38,78],wr2:[36,86],kn:[64,56],an:[76,84],kn2:[67,76],an2:[77,87]})},
  firehydrant:{a:P({head:[24,58],neck:[32,60],hip:[58,58],sh:[34,61],el:[34,75],wr:[34,89],el2:[38,75],wr2:[38,89],kn:[58,76],an:[58,89],kn2:[62,76],an2:[62,89]}),
               b:P({head:[24,58],neck:[32,60],hip:[58,58],sh:[34,61],el:[34,75],wr:[34,89],el2:[38,75],wr2:[38,89],kn:[58,76],an:[58,89],kn2:[74,62],an2:[80,76]})},
  swing:{a:P({hip:[40,56],neck:[58,44],head:[64,40],sh:[58,46],el:[58,58],wr:[54,70],el2:[61,58],wr2:[57,70],kn:[48,74],an:[50,90],kn2:[53,74],an2:[56,90]}),
         b:P({el:[56,40],wr:[70,36],el2:[58,44],wr2:[72,40],kn:[50,72],an:[50,90],kn2:[55,72],an2:[56,90]})},
  snatch:{a:P({hip:[42,62],neck:[56,50],head:[62,46],sh:[56,52],el:[56,66],wr:[56,78],el2:[60,66],wr2:[60,78],kn:[52,76],an:[52,90],kn2:[57,76],an2:[58,90]}),
          b:P({head:[50,16],neck:[50,25],hip:[50,48],sh:[50,27],el:[58,16],wr:[64,6],el2:[54,44],wr2:[52,56],kn:[48,68],an:[44,88],kn2:[54,68],an2:[58,88]})},
  rowing:{a:P({hip:[44,64],neck:[50,42],head:[52,34],sh:[50,44],el:[62,48],wr:[76,50],el2:[64,52],wr2:[78,54],kn:[62,62],an:[80,80],kn2:[64,66],an2:[82,83]}),
          b:P({hip:[44,64],neck:[42,42],head:[40,34],sh:[42,44],el:[36,54],wr:[48,58],el2:[40,57],wr2:[52,60],kn:[58,70],an:[80,80],kn2:[60,73],an2:[82,83]})},
  battlerope:{a:P({hip:[44,58],neck:[52,38],head:[54,30],sh:[52,40],el:[62,44],wr:[74,38],el2:[62,52],wr2:[74,54],kn:[50,74],an:[48,90],kn2:[56,74],an2:[58,90]}),
              b:P({hip:[44,58],neck:[52,38],head:[54,30],sh:[52,40],el:[62,52],wr:[74,58],el2:[62,44],wr2:[74,38],kn:[50,74],an:[48,90],kn2:[56,74],an2:[58,90]})},
  burpee:{a:P({el:[42,14],wr:[34,4],el2:[58,14],wr2:[66,4],kn:[50,72],an:[50,90],kn2:[55,72],an2:[56,90]}),
          b:P({head:[22,60],neck:[30,62],hip:[58,64],sh:[32,63],el:[32,76],wr:[32,89],el2:[36,76],wr2:[36,89],kn:[74,74],an:[88,86],kn2:[76,77],an2:[89,89]})},
  climber:{a:P({head:[22,54],neck:[30,56],hip:[58,58],sh:[32,57],el:[32,72],wr:[32,88],el2:[36,72],wr2:[36,88],kn:[52,66],an:[66,84],kn2:[76,70],an2:[88,85]}),
           b:P({head:[22,54],neck:[30,56],hip:[58,58],sh:[32,57],el:[32,72],wr:[32,88],el2:[36,72],wr2:[36,88],kn:[76,70],an:[88,85],kn2:[52,66],an2:[66,84]})},
  bearcrawl:{a:P({head:[22,56],neck:[30,58],hip:[60,56],sh:[32,59],el:[30,74],wr:[26,88],el2:[38,74],wr2:[40,88],kn:[58,72],an:[66,86],kn2:[64,70],an2:[76,84]}),
             b:P({head:[22,56],neck:[30,58],hip:[60,56],sh:[32,59],el:[38,74],wr:[42,88],el2:[30,74],wr2:[26,88],kn:[64,70],an:[76,84],kn2:[58,72],an2:[66,86]})},
  getup:{a:P({head:[26,76],neck:[34,78],hip:[56,80],sh:[36,78],el:[38,62],wr:[38,48],el2:[30,84],wr2:[24,88],kn:[66,68],an:[72,88],kn2:[74,80],an2:[88,84]}),
         b:P({head:[46,22],neck:[46,30],hip:[48,54],sh:[46,32],el:[48,18],wr:[48,6],el2:[42,44],wr2:[40,56],kn:[50,72],an:[50,90],kn2:[57,72],an2:[60,90]})},
  run:{a:P({hip:[50,50],neck:[54,30],head:[56,22],sh:[54,32],el:[44,42],wr:[52,34],el2:[62,44],wr2:[54,52],kn:[64,62],an:[58,80],kn2:[40,64],an2:[28,76]}),
       b:P({hip:[50,50],neck:[54,30],head:[56,22],sh:[54,32],el:[62,44],wr:[54,52],el2:[44,42],wr2:[52,34],kn:[40,64],an:[28,76],kn2:[64,62],an2:[58,80]})},
  jump:{a:P({hip:[42,64],neck:[52,42],head:[54,34],sh:[52,44],el:[42,54],wr:[36,64],el2:[60,54],wr2:[66,64],kn:[58,74],an:[52,90],kn2:[62,74],an2:[58,90]}),
        b:P({head:[54,10],neck:[54,19],hip:[52,42],sh:[54,21],el:[64,12],wr:[74,6],el2:[46,14],wr2:[40,6],kn:[56,60],an:[62,76],kn2:[48,62],an2:[42,78]})},
  throw:{a:P({el:[40,30],wr:[32,18],el2:[58,44],wr2:[50,54],kn:[48,72],an:[46,90],kn2:[56,72],an2:[60,90]}),
         b:P({hip:[50,52],neck:[54,32],head:[56,24],sh:[54,34],el:[66,30],wr:[78,34],el2:[48,46],wr2:[42,56],kn:[58,70],an:[64,90],kn2:[46,72],an2:[42,90]})},
  swingbat:{a:P({el:[62,34],wr:[74,24],el2:[60,42],wr2:[72,32],kn:[46,72],an:[42,90],kn2:[56,72],an2:[62,90]}),
            b:P({hip:[50,52],neck:[46,32],head:[44,24],sh:[46,34],el:[34,40],wr:[22,48],el2:[38,46],wr2:[26,54],kn:[58,70],an:[64,90],kn2:[44,72],an2:[40,90]})},
  sidestep:{a:P({el:[40,46],wr:[36,56],el2:[60,46],wr2:[64,56],kn:[44,72],an:[40,90],kn2:[56,72],an2:[60,90]}),
            b:P({hip:[56,52],neck:[56,30],head:[56,22],sh:[56,32],el:[46,46],wr:[42,56],el2:[66,46],wr2:[70,56],kn:[50,72],an:[46,90],kn2:[64,72],an2:[70,90]})},
  stretch:{a:P({el:[40,24],wr:[34,10],el2:[60,24],wr2:[66,10]}),b:P({hip:[48,52],neck:[58,38],head:[64,34],sh:[58,40],el:[66,30],wr:[76,24],el2:[54,50],wr2:[48,60],kn:[50,72],an:[50,90],kn2:[55,72],an2:[56,90]})},
  balance:{a:P({el:[36,34],wr:[24,34],el2:[64,34],wr2:[76,34],kn:[50,72],an:[50,90],kn2:[62,64],an2:[74,72]}),
           b:P({el:[36,30],wr:[24,26],el2:[64,30],wr2:[76,26],kn:[50,72],an:[50,90],kn2:[58,58],an2:[66,46]})},
  grip:{a:P({el:[44,46],wr:[58,44],el2:[56,46],wr2:[68,46]}),b:P({el:[44,46],wr:[56,36],el2:[56,46],wr2:[66,38]})}
};

/* --- 핵심 패턴 현실화: A-중간-B 3키프레임 ---
   발 접지 고정, 바 경로는 발 중앙 위, 척추 중립, 관절 길이를 실제 비율에 맞췄다.
   a=시작, m=중간(궤적이 직선이 되지 않게), b=끝 자세. */
const CORE_PATTERNS={
  squat:{
    a:P({el:[41,36],wr:[45,25],el2:[46,38],wr2:[50,27],kn:[52,68],an:[52,88.5],kn2:[58,68],an2:[58,88.5]}),
    m:P({hip:[46,54],neck:[54,32],head:[56,24.5],sh:[54,34.5],el:[45,44],wr:[49,33.5],el2:[50,46],wr2:[54,35.5],kn:[59,69],an:[52,88.5],kn2:[64,69],an2:[58,88.5]}),
    b:P({hip:[43,60],neck:[53,39],head:[55,31.5],sh:[53,41.5],el:[44,51],wr:[48,40.5],el2:[49,53],wr2:[53,42.5],kn:[61,70],an:[52,88.5],kn2:[66,70],an2:[58,88.5]})},
  hinge:{ /* 데드리프트: 바가 정강이 가깝게, 팔 곧게, 엉덩이 뒤로 */
    a:P({hip:[38,59],neck:[59,47],head:[66,43],sh:[60,49],el:[59,64],wr:[58,78],el2:[65,64],wr2:[64,78],kn:[53,69],an:[54,88.5],kn2:[59,69],an2:[60,88.5]}),
    m:P({hip:[42,52],neck:[60,33],head:[66,27],sh:[61,35],el:[60,50],wr:[59,64],el2:[66,50],wr2:[65,64],kn:[53,68],an:[54,88.5],kn2:[59,68],an2:[60,88.5]}),
    b:P({hip:[50,47],neck:[50,22.5],head:[51,15],sh:[50,27],el:[49,42],wr:[49,56],el2:[54,42],wr2:[54,56],kn:[52,68],an:[54,88.5],kn2:[58,68],an2:[60,88.5]})},
  benchpress:{
    a:P({head:[25,65],neck:[33,67],hip:[58,69],sh:[35,65],el:[37,51],wr:[38,37],el2:[42,51],wr2:[43,37],kn:[74,73],an:[76,88.5],kn2:[78,73],an2:[80,88.5]}),
    m:P({head:[25,65],neck:[33,67],hip:[58,69],sh:[35,65],el:[24,57],wr:[36,52],el2:[29,57],wr2:[41,52],kn:[74,73],an:[76,88.5],kn2:[78,73],an2:[80,88.5]}),
    m2:P({head:[25,65],neck:[33,67],hip:[58,69],sh:[35,65],el:[28,77],wr:[38,65],el2:[33,77],wr2:[43,65],kn:[74,73],an:[76,88.5],kn2:[78,73],an2:[80,88.5]}),
    b:P({head:[25,65],neck:[33,67],hip:[58,69],sh:[35,65],el:[45,75],wr:[45,61],el2:[50,75],wr2:[50,61],kn:[74,73],an:[76,88.5],kn2:[78,73],an2:[80,88.5]})},
  pullup:{
    a:P({head:[50,27],neck:[50,35],hip:[50,59.5],sh:[50,37],el:[44,24],wr:[42,11],el2:[56,24],wr2:[58,11],kn:[50,80],an:[46,91],kn2:[55,80],an2:[51,91]}),
    m:P({head:[50,21],neck:[50,29],hip:[50,53.5],sh:[50,31],el:[40,24],wr:[42,11],el2:[60,24],wr2:[58,11],kn:[51,74],an:[47,86],kn2:[56,74],an2:[52,86]}),
    b:P({head:[50,15],neck:[50,23],hip:[50,47.5],sh:[50,25],el:[36,22],wr:[42,11],el2:[64,22],wr2:[58,11],kn:[52,66],an:[48,79],kn2:[57,66],an2:[53,79]})},
  ohp:{
    a:P({head:[49,15],neck:[49,22.5],el:[55,39],wr:[56,25],el2:[60,39],wr2:[61,25]}),
    m:P({head:[50,15],neck:[50,22.5],hip:[50,47],sh:[51,24],el:[65,25],wr:[66,11],el2:[70,25],wr2:[71,11]}),
    b:P({head:[50,16],neck:[50,23.5],hip:[50,47],sh:[51,24],el:[52,20],wr:[52,7],el2:[57,20],wr2:[57,7]})},
  row:{
    a:P({hip:[42,54],neck:[62,43],head:[68,39],sh:[63,45],el:[62,60],wr:[62,74],el2:[67,60],wr2:[67,74],kn:[53,68],an:[54,88.5],kn2:[58,68],an2:[60,88.5]}),
    m:P({hip:[42,54],neck:[62,43],head:[68,39],sh:[63,45],el:[56,57],wr:[60,68],el2:[61,57],wr2:[65,68],kn:[53,68],an:[54,88.5],kn2:[58,68],an2:[60,88.5]}),
    b:P({hip:[42,54],neck:[62,43],head:[68,39],sh:[63,45],el:[52,57],wr:[59,68],el2:[57,57],wr2:[64,68],kn:[53,68],an:[54,88.5],kn2:[58,68],an2:[60,88.5]})},
  lunge:{
    a:P({hip:[49,50],neck:[49,25.5],head:[50,18],sh:[49,27.5],el:[47,42.5],wr:[47,56.5],el2:[52,42.5],wr2:[52,56.5],kn:[62,69],an:[66,88.5],kn2:[40,71],an2:[27,88.5]}),
    m:P({hip:[48,54],neck:[48,29.5],head:[49,22],sh:[48,31.5],el:[46,46.5],wr:[46,60.5],el2:[51,46.5],wr2:[51,60.5],kn:[63,70],an:[66,88.5],kn2:[39,74],an2:[27,88.5]}),
    b:P({hip:[47,57],neck:[47,32.5],head:[48,25],sh:[47,34.5],el:[45,49.5],wr:[45,63.5],el2:[50,49.5],wr2:[50,63.5],kn:[64,70],an:[66,88.5],kn2:[38,76],an2:[27,88.5]})},
  curl:{
    a:P({}),
    m:P({wr:[60,45],wr2:[65,45]}),
    b:P({wr:[56,28],wr2:[61,28]})},
  pushup:{
    a:P({head:[23,60],neck:[31,62],hip:[57,68],sh:[33,63],el:[33,75],wr:[33,89],el2:[38,75],wr2:[38,89],kn:[75,77],an:[91,86],kn2:[77,80],an2:[92,89]}),
    m:P({head:[23,64],neck:[31,66],hip:[57,71],sh:[33,67],el:[28,80],wr:[33,89],el2:[33,80],wr2:[38,89],kn:[75,79],an:[91,86],kn2:[77,82],an2:[92,89]}),
    b:P({head:[23,68],neck:[31,70],hip:[57,74],sh:[33,71],el:[23,81],wr:[33,89],el2:[28,81],wr2:[38,89],kn:[75,81],an:[91,86],kn2:[77,84],an2:[92,89]})},
  hipthrust:{
    a:P({head:[27,60],neck:[35,64],hip:[57,73],sh:[37,62],el:[47,70],wr:[57,68],el2:[52,70],wr2:[62,68],kn:[78,68],an:[80,88.5],kn2:[82,68],an2:[84,88.5]}),
    m:P({head:[27,60],neck:[35,64],hip:[58,65],sh:[37,62],el:[48,66],wr:[58,60],el2:[53,66],wr2:[63,60],kn:[78,67],an:[80,88.5],kn2:[82,67],an2:[84,88.5]}),
    b:P({head:[27,60],neck:[35,64],hip:[59,58],sh:[37,62],el:[49,61],wr:[59,53],el2:[54,61],wr2:[64,53],kn:[78,66],an:[80,88.5],kn2:[82,66],an2:[84,88.5]})},
  latpull:{
    a:P({hip:[50,62],neck:[50,37.5],head:[51,30],sh:[50,39.5],el:[43,25],wr:[40,11],el2:[57,25],wr2:[60,11],kn:[60,72],an:[62,88.5],kn2:[65,72],an2:[67,88.5]}),
    m:P({hip:[50,62],neck:[50,37.5],head:[51,30],sh:[50,39.5],el:[40,32],wr:[42,18],el2:[60,32],wr2:[58,18],kn:[60,72],an:[62,88.5],kn2:[65,72],an2:[67,88.5]}),
    b:P({hip:[50,62],neck:[50,37.5],head:[51,30],sh:[50,39.5],el:[38,44],wr:[44,30],el2:[62,44],wr2:[56,30],kn:[60,72],an:[62,88.5],kn2:[65,72],an2:[67,88.5]})},
  dips:{
    a:P({head:[50,14],neck:[50,21.5],hip:[50,46],sh:[50,23.5],el:[46,38],wr:[45,52],el2:[55,38],wr2:[56,52],kn:[54,64],an:[48,80],kn2:[59,64],an2:[54,80]}),
    m:P({head:[52,19],neck:[52,26.5],hip:[51,51],sh:[52,28.5],el:[41,40],wr:[45,52],el2:[61,40],wr2:[56,52],kn:[55,69],an:[49,84],kn2:[60,69],an2:[55,84]}),
    b:P({head:[54,24],neck:[54,31.5],hip:[52,56],sh:[54,33.5],el:[40,38],wr:[45,52],el2:[66,38],wr2:[56,52],kn:[56,74],an:[50,88],kn2:[61,74],an2:[56,88]})},
  bridge:{
    a:P({head:[24,80],neck:[32,82],hip:[54,84],sh:[34,82],el:[30,87],wr:[26,90],el2:[36,87],wr2:[32,90],kn:[66,68],an:[72,88.5],kn2:[70,70],an2:[76,88.5]}),
    m:P({head:[25,78],neck:[33,80],hip:[55,75],sh:[35,80],el:[30,87],wr:[26,90],el2:[36,87],wr2:[32,90],kn:[67,67],an:[72,88.5],kn2:[71,69],an2:[76,88.5]}),
    b:P({head:[26,76],neck:[34,78],hip:[56,67],sh:[36,78],el:[30,87],wr:[26,90],el2:[36,87],wr2:[32,90],kn:[68,66],an:[72,88.5],kn2:[72,68],an2:[76,88.5]})}
};
for(const k in CORE_PATTERNS) PATTERNS[k]=CORE_PATTERNS[k];
/* 구간별 속도: 내려갈 때 천천히, 끝에서 잠깐 정지, 올릴 때 힘있게.
   eccentric-first는 a(위)->b(아래)가 신장성, concentric-first는 a->b가 단축성. */
const TEMPO={
  squat:'eccentric',benchpress:'eccentric',pushup:'eccentric',lunge:'eccentric',
  dips:'eccentric',inclinepress:'eccentric',declinepushup:'eccentric',pikepushup:'eccentric',
  splitsquat:'eccentric',wallsit:'eccentric',legpress:'eccentric',legextension:'concentric',
  hinge:'concentric',pullup:'concentric',ohp:'concentric',row:'concentric',curl:'concentric',
  hipthrust:'concentric',latpull:'concentric',bridge:'concentric',calfraise:'concentric',
  jump:'ballistic',jumpsquat:'ballistic',burpee:'ballistic',run:'cyclic',climber:'cyclic',
  jumpingjack:'cyclic',jumprope:'cyclic',battlerope:'cyclic',bearcrawl:'cyclic',sidestep:'cyclic'
};
const SEGMENT_LENGTHS={torso:24.5,thigh:21,calf:20.5,upperArm:15,forearm:14,headHeight:11,height:82.5};

/* 운동 이름 -> [패턴, 소품] 소품: barbell dumbbell kettlebell cable machine bench chair bar rope towel none */
const EXERCISE_ANIM={
'벤치프레스':['benchpress','bench-barbell'],'인클라인 덤벨프레스':['inclinepress','bench-dumbbell'],
'케이블 플라이':['fly','cable'],'펙덱 플라이':['fly','machine'],'푸시업':['pushup','none'],
'디클라인 푸시업':['declinepushup','chair'],'와이드 푸시업':['pushup','none'],'아처 푸시업':['pushup','none'],
'데드리프트':['hinge','barbell'],'바벨 로우':['row','barbell'],'랫풀다운':['latpull','cable'],
'시티드 케이블 로우':['seatedrow','cable'],'풀업':['pullup','bar'],'인버티드 로우':['invertedrow','bar'],
'슈퍼맨':['superman','none'],'버드독':['birddog','none'],
'오버헤드프레스':['ohp','barbell'],'덤벨 숄더프레스':['ohp','dumbbell'],
'사이드 레터럴 레이즈':['lateralraise','dumbbell'],'케이블 페이스풀':['facepull','cable'],
'파이크 푸시업':['pikepushup','none'],'월 핸드스탠드 푸시업':['handstand','wall'],
'Y-T-W 레이즈':['ytw','none'],'월 슬라이드':['wallslide','wall'],
'바벨 컬':['curl','barbell'],'덤벨 컬':['curl','dumbbell'],'해머 컬':['curl','dumbbell'],
'케이블 컬':['curl','cable'],'친업':['pullup','bar'],'타월 컬':['curl','towel'],
'셀프 저항 컬':['curl','none'],'문틀 컬 홀드':['curl','chair'],
'케이블 푸시다운':['pushdown','cable'],'라잉 트라이셉스 익스텐션':['lyingextension','bench-barbell'],
'덤벨 킥백':['kickback','dumbbell'],'머신 딥스':['dips','machine'],'벤치 딥스':['benchdips','chair'],
'다이아몬드 푸시업':['pushup','none'],'클로즈그립 푸시업':['pushup','none'],
'월 트라이셉스 익스텐션':['wallextension','wall'],
'케이블 크런치':['cablecrunch','cable'],'행잉 레그레이즈':['hanginglegraise','bar'],
'머신 크런치':['cablecrunch','machine'],'덤벨 러시안 트위스트':['twist','dumbbell'],
'플랭크':['plank','none'],'크런치':['crunch','none'],'레그레이즈':['legraise','none'],'데드버그':['deadbug','none'],
'바벨 스쿼트':['squat','barbell-back'],'레그프레스':['legpress','machine'],
'레그 익스텐션':['legextension','machine'],'덤벨 런지':['lunge','dumbbell'],
'바디웨이트 스쿼트':['squat','none'],'점프 스쿼트':['jumpsquat','none'],'월싯':['wallsit','wall'],
'불가리안 스플릿 스쿼트':['splitsquat','chair'],
'루마니안 데드리프트':['hinge','barbell'],'레그 컬':['legcurl','machine'],
'덤벨 루마니안 데드리프트':['hinge','dumbbell'],'케이블 풀스루':['hinge','cable'],
'노르딕 컬':['nordic','chair'],'글루트 브리지':['bridge','none'],'싱글레그 브리지':['bridge','none'],
'슬라이딩 레그 컬':['slidingcurl','none'],
'스탠딩 카프레이즈':['calfraise','machine'],'시티드 카프레이즈':['seatedcalf','machine'],
'레그프레스 카프레이즈':['legpress','machine'],'덤벨 카프레이즈':['calfraise','dumbbell'],
'바디웨이트 카프레이즈':['calfraise','none'],'싱글레그 카프레이즈':['calfraise','wall'],
'점핑 잭':['jumpingjack','none'],'줄넘기':['jumprope','rope'],
'힙 쓰러스트':['hipthrust','bench-barbell'],'케이블 킥백':['cablekickback','cable'],
'덤벨 스텝업':['stepup','box-dumbbell'],'힙 어브덕션 머신':['abduction','machine'],
'프로그 펌프':['frogpump','none'],'덩키 킥':['donkeykick','none'],'클램셸':['clamshell','none'],
'파이어 하이드런트':['firehydrant','none'],
'케틀벨 스윙':['swing','kettlebell'],'덤벨 스내치':['snatch','dumbbell'],'로잉머신':['rowing','machine'],
'배틀 로프':['battlerope','rope'],'버피':['burpee','none'],'마운틴 클라이머':['climber','none'],
'베어 크롤':['bearcrawl','none'],'터키시 겟업(맨몸)':['getup','none']
};
const PART_SEGMENT={'가슴':['neck','hip'],'등':['neck','hip'],'어깨':['sh','el'],'이두':['sh','el'],
  '삼두':['sh','el'],'복근':['neck','hip'],'대퇴':['hip','kn'],'햄스트링':['hip','kn'],
  '종아리':['kn','an'],'둔근':['hip','kn'],'전신':['neck','hip']};
function drillPattern(text){
  const t=String(text||'');
  if(/스프린트|인터벌|템포런|롱런|이지런|셔틀|스트라이드|언덕|스텝|민첩|반응/.test(t))return'run';
  if(/점프|홉|바운드|플라이오/.test(t))return'jump';
  if(/던지기|메디신볼/.test(t))return'throw';
  if(/우드찹|로테이션|트위스트|회전/.test(t))return'swingbat';
  if(/스윙|파워클린/.test(t))return'swing';
  if(/줄넘기/.test(t))return'jumprope';
  if(/카프레이즈/.test(t))return'calfraise';
  if(/플랭크|코어/.test(t))return'plank';
  if(/스쿼트/.test(t))return'squat';
  if(/런지/.test(t))return'lunge';
  if(/데드리프트|노르딕/.test(t))return'hinge';
  if(/프레스/.test(t))return'ohp';
  if(/페이스풀|Y-T-W/.test(t))return'facepull';
  if(/브리지/.test(t))return'bridge';
  if(/밸런스/.test(t))return'balance';
  if(/스트레칭/.test(t))return'stretch';
  if(/악력|전완/.test(t))return'grip';
  return'run';
}
/* 동작 타이밍: 신장성(내려가기)은 천천히, 끝에서 잠깐 멈추고, 단축성(올리기)은 힘있게.
   한 주기 t 0~1. 패턴 종류별 구간 배분이 다르다. */
function easeInOut(u){ return u<0.5 ? 2*u*u : 1-Math.pow(-2*u+2,2)/2; }
function easeOut(u){ return 1-Math.pow(1-u,3); }
function easeIn(u){ return u*u*u; }
/* 올리기: 처음 가속, 중간 스티킹 포인트에서 살짝 느려졌다가 끝에서 잠긴다 */
function liftEase(u){
  if(u<0.55) return 0.62*easeOut(u/0.55);
  return 0.62+0.38*easeInOut((u-0.55)/0.45);
}
function phaseK(t,pattern){
  const u=((t%1)+1)%1;
  const kind=pattern?TEMPO[pattern]:null;
  if(kind==='eccentric'){
    /* 0~.42 내려가기(천천히), .42~.50 바닥 정지, .50~.90 올라오기, .90~1 위 정지 */
    if(u<0.42) return easeInOut(u/0.42);
    if(u<0.50) return 1;
    if(u<0.90) return 1-liftEase((u-0.50)/0.40);
    return 0;
  }
  if(kind==='concentric'){
    /* 0~.40 올리기, .40~.50 위 정지(수축 유지), .50~.92 내리기(천천히), .92~1 정지 */
    if(u<0.40) return liftEase(u/0.40);
    if(u<0.50) return 1;
    if(u<0.92) return 1-easeInOut((u-0.50)/0.42);
    return 0;
  }
  if(kind==='ballistic'){
    /* 웅크리기 천천히, 폭발적으로 튀어오르고, 착지 흡수 */
    if(u<0.45) return easeInOut(u/0.45);
    if(u<0.62) return 1-easeOut((u-0.45)/0.17);
    return Math.max(0,0.18*Math.sin((u-0.62)/0.38*Math.PI))*(1-(u-0.62)/0.38);
  }
  if(kind==='cyclic') return 0.5-0.5*Math.cos(u*Math.PI*2);
  if(u<0.48) return easeInOut(u/0.48);
  if(u<0.56) return 1;
  return 1-easeInOut((u-0.56)/0.44);
}
/* 중간 키프레임이 없는 패턴은 궤적에 호를 넣어 직선 보간 티를 없앤다.
   손목·무릎·머리는 이동 방향의 수직으로 살짝 부풀고, 골반은 무게 이동으로 처진다. */
function generatedMid(p){
  const mid={};
  const arc={wr:2.2,wr2:2.2,el:1.2,el2:1.2,kn:1.6,kn2:1.6,head:0.8,neck:0.6,hip:0,sh:0.6,an:0,an2:0};
  for(const j of JOINTS){
    const a=p.a[j],b=p.b[j];
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
    const amp=(arc[j]||0)*Math.min(1,len/18);
    mid[j]=[(a[0]+b[0])/2+(-dy/len)*amp,(a[1]+b[1])/2+(dx/len)*amp+(j==='hip'?0.7:0)];
  }
  return mid;
}
/* Hermite 스플라인: A-중간-B를 지나며 속도가 끊기지 않고, 접선을 줄여 오버슈트를 막는다 */
function splinePoint(p0,p1,p2,p3,u){
  const u2=u*u,u3=u2*u;
  const h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2;
  return [0,1].map(i=>h00*p1[i]+h10*(p2[i]-p0[i])*0.35+h01*p2[i]+h11*(p3[i]-p1[i])*0.35);
}
function poseAt(pattern,t){
  const p=PATTERNS[pattern]||PATTERNS.squat;
  const k=phaseK(t,pattern);
  const keys=p.m2?[p.a,p.m,p.m2,p.b]:[p.a,p.m||generatedMid(p),p.b];
  const seg=Math.min(keys.length-2,Math.floor(k*(keys.length-1)));
  const su=k*(keys.length-1)-seg;
  const out={};
  for(const j of JOINTS){
    const p1=keys[seg][j],p2=keys[seg+1][j];
    const p0=seg>0?keys[seg-1][j]:[p1[0]-(p2[0]-p1[0])*0.6,p1[1]-(p2[1]-p1[1])*0.6];
    const p3=seg+2<keys.length?keys[seg+2][j]:[p2[0]+(p2[0]-p1[0])*0.6,p2[1]+(p2[1]-p1[1])*0.6];
    out[j]=splinePoint(p0,p1,p2,p3,su);
  }
  /* 2차 움직임: 호흡으로 가슴이 오르내리고, 머리는 시선을 유지하려 몸통보다 늦게 따라간다 */
  const u=((t%1)+1)%1;
  const breath=Math.sin(u*Math.PI*2);
  out.sh=[out.sh[0],out.sh[1]-0.35*breath];
  out.neck=[out.neck[0],out.neck[1]-0.25*breath];
  const torsoLean=(out.neck[0]-out.hip[0])/24.5;
  out.head=[out.head[0]-torsoLean*1.1,out.head[1]+Math.abs(torsoLean)*0.5];
  out._k=k; out._breath=breath;
  return out;
}
/* 소품이 붙는 위치: 바벨은 손 그립/승모근, 케이블은 손. 그립이 떨어지지 않게 한다. */
function propAnchor(pattern,pose,prop){
  if(prop==='barbell-back') return [pose.neck[0]-4,pose.neck[1]+2.5];
  if(pattern==='hinge'&&prop==='barbell'){
    const k=pose._k===undefined?0:pose._k;
    /* 바는 바닥(원판 반지름 9.5)에서 허벅지까지 수직으로만 움직인다 */
    return [56,81.5-(81.5-58)*k];
  }
  if(prop&&prop.includes('barbell')) return [(pose.wr[0]+pose.wr2[0])/2,(pose.wr[1]+pose.wr2[1])/2];
  return pose.wr;
}
function cableOrigin(pattern,prop){
  const map={seatedrow:[90,58],cablecrunch:[62,8],facepull:[88,32],latpull:[44,8],
    fly:[88,36],pushdown:[88,12],curl:[88,84],cablekickback:[88,84],hinge:[12,78]};
  return map[pattern]||[90,10];
}

/* --- 체형: 같은 관절 각도를 공유하고 몸 비율·볼륨만 남/여로 바꾼다 ---
   너비는 관절 중심에서 한쪽으로의 반너비(좌표계 0~100 기준). */
const BODY={
  male:{label:'남성',headR:5.5,neckW:2.4,
    torso:{shoulder:6.8,chest:6.2,waist:4.7,hip:5.0,chestBump:0},
    upperArm:[3.1,2.2,3.7],forearm:[2.4,1.5,2.8],thigh:[4.3,2.7,4.8],calf:[2.8,1.4,3.3],
    hair:'short',leggings:false},
  female:{label:'여성',headR:5.2,neckW:2.0,
    torso:{shoulder:5.2,chest:5.3,waist:3.7,hip:6.1,chestBump:1.4},
    upperArm:[2.5,1.8,2.9],forearm:[1.9,1.3,2.2],thigh:[4.2,2.6,4.7],calf:[2.6,1.3,3.0],
    hair:'ponytail',leggings:true}
};
function bodyParams(sex){ return BODY[sex==='female'?'female':'male']; }
function sexOfProfile(profileSex){ return profileSex==='여성'?'female':'male'; }

const vsub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const vadd=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const vmul=(a,s)=>[a[0]*s,a[1]*s];
const vlen=a=>Math.hypot(a[0],a[1])||1;
const vnorm=a=>vmul(a,1/vlen(a));
const vperp=a=>[-a[1],a[0]]; /* 진행 방향의 왼쪽 법선 */
const vlerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const f1=n=>Math.round(n*10)/10;
const pt=p=>f1(p[0])+' '+f1(p[1]);

/* 관절 a→b를 잇는 살 붙은 팔다리: 근육 배는 한쪽으로만 부푼다.
   bulgeSide +1이면 왼쪽 법선 쪽(뒤쪽 근육: 종아리·햄스트링·삼두),
   -1이면 반대쪽(앞쪽 근육: 대퇴사두·이두). flex는 수축 시 볼륨 증가율. */
function limbPath(a,b,w0,w1,wMid,bulgeT,bulgeSide,flex){
  const d=vnorm(vsub(b,a)), n=vperp(d);
  const m=vlerp(a,b,bulgeT===undefined?0.4:bulgeT);
  const side=bulgeSide||0, fx=1+(flex||0);
  const wPos=wMid*fx*(side>0?1.22:side<0?0.78:1);
  const wNeg=wMid*fx*(side<0?1.22:side>0?0.78:1);
  const a1=vadd(a,vmul(n,w0)), m1=vadd(m,vmul(n,wPos)), b1=vadd(b,vmul(n,w1));
  const b2=vadd(b,vmul(n,-w1)), m2=vadd(m,vmul(n,-wNeg)), a2=vadd(a,vmul(n,-w0));
  const capB=vadd(b,vmul(d,w1*0.9)), capA=vadd(a,vmul(d,-w0*0.9));
  /* 근육 배 정점 근처에서 살짝 각지게 해 힘줄로 좁아지는 느낌을 낸다 */
  const m1b=vlerp(m1,b1,0.45), m2b=vlerp(m2,b2,0.45);
  return `M${pt(a1)} Q${pt(m1)} ${pt(m1b)} Q${pt(vlerp(m1b,b1,0.6))} ${pt(b1)} Q${pt(capB)} ${pt(b2)} Q${pt(vlerp(b2,m2b,0.4))} ${pt(m2b)} Q${pt(m2)} ${pt(a2)} Q${pt(capA)} ${pt(a1)} Z`;
}
/* 몸통 앞쪽 방향: 목→골반 축을 -90도 돌린 쪽이 기본(서면 앞, 누우면 위).
   푸시업처럼 가슴이 바닥을 향하면 팔이 뻗은 쪽으로 뒤집는다. */
function torsoFront(pose){
  const axis=vnorm(vsub(pose.hip,pose.neck));
  let front=[axis[1],-axis[0]];
  const arm=vsub(pose.el,pose.sh);
  const dot=arm[0]*front[0]+arm[1]*front[1];
  if(dot<-6) front=vmul(front,-1);
  return front;
}
/* 몸통: 어깨→가슴→허리→골반으로 너비가 변하는 테이퍼 도형.
   breath(-1~1)로 가슴 너비가 미세하게 오르내린다. */
function torsoPath(pose,body,breath){
  const top=pose.neck, hip=pose.hip;
  const axis=vnorm(vsub(hip,top)), front=torsoFront(pose), back=vmul(front,-1);
  const T=body.torso, br=1+0.035*(breath||0);
  const rows=[
    [0,T.shoulder,T.shoulder*0.92],
    [0.28,(T.chest+T.chestBump)*br,T.chest*0.94],
    [0.58,T.waist,T.waist*1.02],
    [1,T.hip,T.hip]
  ].map(([t,wf,wb])=>{
    const c=vlerp(top,hip,t);
    return [vadd(c,vmul(front,wf)),vadd(c,vmul(back,wb))];
  });
  const topCap=vadd(top,vmul(axis,-2.2)), hipCap=vadd(hip,vmul(axis,3.4));
  let d=`M${pt(rows[0][0])}`;
  for(let i=1;i<rows.length;i++) d+=` Q${pt(vlerp(rows[i-1][0],rows[i][0],0.5))} ${pt(rows[i][0])}`;
  d+=` Q${pt(hipCap)} ${pt(rows[3][1])}`;
  for(let i=rows.length-2;i>=0;i--) d+=` Q${pt(vlerp(rows[i+1][1],rows[i][1],0.5))} ${pt(rows[i][1])}`;
  d+=` Q${pt(topCap)} ${pt(rows[0][0])} Z`;
  return d;
}
/* 반바지/레깅스 상단: 골반에서 허벅지 45% 지점까지 덮는다. */
function shortsPath(pose,body){
  const front=torsoFront(pose), back=vmul(front,-1);
  const hipW=body.torso.hip+0.25;
  /* 골반 띠 + 허벅지 윗부분 두 조각을 겹쳐 반바지로 읽히게 한다 */
  const band=limbPath(vadd(pose.hip,vmul(front,hipW)),vadd(pose.hip,vmul(back,hipW)),4.6,4.6,5.2,0.5);
  const w=body.thigh[2]+0.35;
  const leg1=limbPath(pose.hip,vlerp(pose.hip,pose.kn,0.44),w,w*0.92,w,0.4);
  const leg2=limbPath(pose.hip,vlerp(pose.hip,pose.kn2,0.44),w*0.94,w*0.86,w*0.94,0.4);
  return band+' '+leg2+' '+leg1;
}
/* 머리: 얼굴 원 + 머리 모양. 남성은 짧은 머리 캡, 여성은 캡+포니테일(흔들림 sway -1~1). */
function hairPaths(pose,body,sway){
  const c=pose.head, r=body.headR;
  const front=torsoFront(pose);
  const up=vnorm(vadd(vmul(vnorm(vsub(pose.neck,pose.hip)),1),[0,-0.35]));
  const back=vmul(front,-1);
  /* 이마 쪽에서 뒤통수 쪽으로 덮는 캡 */
  const p1=vadd(c,vadd(vmul(front,r*0.78),vmul(up,r*0.42)));
  const p2=vadd(c,vadd(vmul(back,r*0.98),vmul(up,-r*0.42)));
  const top=vadd(c,vadd(vmul(up,r*1.22),vmul(back,r*0.22)));
  const cap=`M${pt(p1)} Q${pt(top)} ${pt(p2)} Q${pt(vadd(c,vadd(vmul(back,r*0.35),vmul(up,r*0.12))))} ${pt(vadd(c,vmul(up,r*0.34)))} Q${pt(vadd(c,vadd(vmul(front,r*0.42),vmul(up,r*0.5))))} ${pt(p1)} Z`;
  let ponytail='';
  if(body.hair==='ponytail'){
    const root=vadd(c,vadd(vmul(back,r*0.85),vmul(up,r*0.45)));
    const swing=(sway||0)*5;
    const mid=vadd(root,vadd(vmul(back,4.5),[swing*0.4,7]));
    const tip=vadd(root,vadd(vmul(back,5.5),[swing,15]));
    const side=vperp(vnorm(vsub(tip,root)));
    ponytail=`M${pt(vadd(root,vmul(side,2.2)))} Q${pt(vadd(mid,vmul(side,2.6)))} ${pt(tip)} Q${pt(vadd(mid,vmul(side,-2.6)))} ${pt(vadd(root,vmul(side,-2.2)))} Z`;
  }
  return {cap,ponytail};
}
/* 신발: 발목 아래 힐컵+밑창+토박스. 앞 방향은 몸통 앞쪽의 수평 성분 기준. */
function footPath(ankle,pose){
  const front=torsoFront(pose);
  const dir=front[0]>=0?1:-1;
  const heel=[ankle[0]-dir*2.6,ankle[1]+3.4];
  const toe=[ankle[0]+dir*6.8,ankle[1]+3.4];
  const top=[ankle[0]-dir*0.6,ankle[1]-1.6];
  const vamp=[ankle[0]+dir*3.2,ankle[1]+0.6];
  return `M${pt(heel)} L${pt([heel[0],ankle[1]+0.4])} Q${pt(top)} ${pt(vamp)} Q${pt([toe[0]-dir*1.2,ankle[1]+1.8])} ${pt(toe)} L${pt([toe[0],ankle[1]+3.6])} Z`;
}
function solePath(ankle,pose){
  const front=torsoFront(pose);
  const dir=front[0]>=0?1:-1;
  const heel=[ankle[0]-dir*2.8,ankle[1]+3.6];
  const toe=[ankle[0]+dir*7.0,ankle[1]+3.6];
  return `M${pt(heel)} L${pt(toe)} L${pt([toe[0],ankle[1]+4.6])} L${pt([heel[0],ankle[1]+4.6])} Z`;
}
/* 얼굴 옆모습: 이마-코-입술-턱 선과 귀. 시선은 앞쪽을 본다. */
function faceGeometry(pose,body){
  const c=pose.head,r=body.headR;
  const front=torsoFront(pose);
  const up=vnorm(vadd(vnorm(vsub(pose.neck,pose.hip)),[0,-0.35]));
  const at=(f,u)=>vadd(c,vadd(vmul(front,f*r),vmul(up,u*r)));
  const brow=at(0.86,0.28), noseTip=at(1.12,-0.08), noseBase=at(0.9,-0.3);
  const lips=at(0.94,-0.52), chin=at(0.72,-0.88), jaw=at(0.1,-1.0);
  const face=`M${pt(brow)} L${pt(noseTip)} L${pt(noseBase)} Q${pt(lips)} ${pt(chin)} Q${pt(jaw)} ${pt(at(-0.35,-0.72))}`;
  const eye=at(0.62,0.12), ear=at(-0.08,-0.05);
  return {face,eye:{cx:f1(eye[0]),cy:f1(eye[1]),r:0.55},ear:{cx:f1(ear[0]),cy:f1(ear[1]),r:1.05}};
}
/* 자극 근육 오버레이: 부위별 근육 배 모양. 수축(activation)이 클수록 부풀고 진해진다. */
function musclePath(pose,part,activation,body){
  const act=Math.max(0,Math.min(1,activation===undefined?0.6:activation));
  const bulge=0.55+0.75*act;
  const front=torsoFront(pose), back=vmul(front,-1);
  const seg=(a,b,w,side,t)=>limbPath(a,b,w*0.5,w*0.42,w*bulge,t===undefined?0.4:t,side,0);
  switch(part){
    case '대퇴': return seg(vlerp(pose.hip,pose.kn,0.08),vlerp(pose.hip,pose.kn,0.82),body.thigh[2]*0.92,-1,0.42);
    case '햄스트링': return seg(vlerp(pose.hip,pose.kn,0.1),vlerp(pose.hip,pose.kn,0.85),body.thigh[2]*0.88,1,0.45);
    case '종아리': return seg(vlerp(pose.kn,pose.an,0.06),vlerp(pose.kn,pose.an,0.62),body.calf[2]*0.95,1,0.3);
    case '둔근': {
      const c=vadd(pose.hip,vadd(vmul(back,body.torso.hip*0.72),[0,1.2]));
      const r=(4.6+1.6*act);
      return `M${pt(vadd(c,[0,-r]))} Q${pt(vadd(c,vadd(vmul(back,r*1.15),[0,-r*0.2])))} ${pt(vadd(c,[0,r]))} Q${pt(vadd(c,vmul(front,r*0.55)))} ${pt(vadd(c,[0,-r]))} Z`;
    }
    case '이두': return seg(vlerp(pose.sh,pose.el,0.12),vlerp(pose.sh,pose.el,0.8),body.upperArm[2]*0.9,-1,0.45);
    case '삼두': return seg(vlerp(pose.sh,pose.el,0.1),vlerp(pose.sh,pose.el,0.85),body.upperArm[2]*0.9,1,0.4);
    case '어깨': {
      const c=vlerp(pose.sh,pose.el,0.18), r=3.4+1.3*act;
      return `M${pt(vadd(c,[0,-r]))} Q${pt(vadd(c,[r*1.1,0]))} ${pt(vadd(c,[0,r]))} Q${pt(vadd(c,[-r*1.1,0]))} ${pt(vadd(c,[0,-r]))} Z`;
    }
    case '가슴': {
      const a=vlerp(pose.neck,pose.hip,0.1), b=vlerp(pose.neck,pose.hip,0.42);
      return seg(vadd(a,vmul(front,body.torso.chest*0.55)),vadd(b,vmul(front,body.torso.chest*0.5)),3.6,-1,0.4);
    }
    case '등': {
      const a=vlerp(pose.neck,pose.hip,0.08), b=vlerp(pose.neck,pose.hip,0.62);
      return seg(vadd(a,vmul(back,body.torso.chest*0.5)),vadd(b,vmul(back,body.torso.waist*0.45)),3.8,1,0.35);
    }
    case '복근': {
      const a=vlerp(pose.neck,pose.hip,0.38), b=vlerp(pose.neck,pose.hip,0.82);
      return seg(vadd(a,vmul(front,body.torso.waist*0.72)),vadd(b,vmul(front,body.torso.waist*0.66)),2.6,-1,0.5);
    }
    default: {
      const a=vlerp(pose.neck,pose.hip,0.15), b=vlerp(pose.neck,pose.hip,0.7);
      return seg(a,b,body.torso.chest*0.62,0,0.45)+' '+
        seg(vlerp(pose.hip,pose.kn,0.1),vlerp(pose.hip,pose.kn,0.8),body.thigh[2]*0.8,-1,0.42);
    }
  }
}
/* 한 프레임의 몸 도형을 전부 만든다. 반환값은 data-fig 이름 -> path d.
   part는 목표 부위, sway는 포니테일 흔들림, breath는 호흡,
   opts.activation(0~1)은 수축 정도 — 목표 근육이 부풀고 오버레이가 진해진다. */
function figureGeometry(pose,sex,part,sway,breath,opts){
  const body=bodyParams(sex);
  const act=opts&&opts.activation!==undefined?Math.max(0,Math.min(1,opts.activation)):0.6;
  const far=0.86; /* 먼쪽 팔다리는 조금 가늘게 */
  /* 부위별 수축 변형: 목표 근육 구간만 부풀고, 길이는 살짝 짧아 보인다 */
  const flexOf=seg=>{
    const map={'대퇴':'thigh','햄스트링':'thigh','둔근':'thigh','종아리':'calf',
      '이두':'upperArm','삼두':'upperArm','어깨':'upperArm'};
    return map[part]===seg?0.16*act:0;
  };
  const limb=(a,b,spec,scale,side,segName)=>limbPath(a,b,spec[0]*scale,spec[1]*scale,spec[2]*scale,
    spec===body.calf?0.28:0.38,side,flexOf(segName));
  const hair=hairPaths(pose,body,sway);
  const face=faceGeometry(pose,body);
  const seg=PART_SEGMENT[part]||['neck','hip'];
  const segA=pose[seg[0]], segB=pose[seg[1]];
  const sleeveEnd=vlerp(pose.sh,pose.el,0.42);
  const sleeveEnd2=vlerp(pose.sh,pose.el2,0.42);
  /* 접지 그림자: 발·몸이 바닥에 닿은 폭만큼, 공중에 뜨면 옅고 좁아진다 */
  const xs=[pose.an[0],pose.an2[0],pose.hip[0],pose.wr[0]];
  const lowest=Math.max(pose.an[1],pose.an2[1],pose.wr[1],pose.wr2[1]);
  const air=Math.max(0,88.5-lowest);
  const shadow={cx:f1((Math.min(...xs)+Math.max(...xs))/2+2),cy:92.6,
    rx:f1(Math.max(9,(Math.max(...xs)-Math.min(...xs))/2+9-air*0.35)),ry:2.1,
    opacity:Math.max(0.12,0.34-air*0.012)};
  const joint=(p,r)=>({cx:f1(p[0]),cy:f1(p[1]),r});
  return {
    shadow,
    farUpperArm:limb(pose.sh,pose.el2,body.upperArm,far,1,'upperArm'),
    farForearm:limb(pose.el2,pose.wr2,body.forearm,far,0,'forearm'),
    farThigh:limb(pose.hip,pose.kn2,body.thigh,far,-1,'thigh'),
    farCalf:limb(pose.kn2,pose.an2,body.calf,far,1,'calf'),
    farSleeve:limbPath(pose.sh,sleeveEnd2,body.upperArm[0]*far+0.5,body.upperArm[2]*far+0.4,body.upperArm[2]*far+0.6,0.4,0,0),
    farFoot:footPath(pose.an2,pose),
    farSole:solePath(pose.an2,pose),
    torso:torsoPath(pose,body,breath),
    shorts:shortsPath(pose,body),
    nearThigh:limb(pose.hip,pose.kn,body.thigh,1,-1,'thigh'),
    nearCalf:limb(pose.kn,pose.an,body.calf,1,1,'calf'),
    nearFoot:footPath(pose.an,pose),
    nearSole:solePath(pose.an,pose),
    neck:limbPath(vlerp(pose.neck,pose.hip,0.12),vlerp(pose.head,pose.neck,0.35),body.neckW,body.neckW*0.92,body.neckW,0.5,0,0),
    trap:limbPath(vlerp(pose.head,pose.neck,0.55),pose.sh,body.neckW*1.15,body.upperArm[0]*0.9,body.neckW*1.5,0.45,1,0),
    nearUpperArm:limb(pose.sh,pose.el,body.upperArm,1,part==='삼두'?1:-1,'upperArm'),
    nearForearm:limb(pose.el,pose.wr,body.forearm,1,0,'forearm'),
    nearSleeve:limbPath(pose.sh,sleeveEnd,body.upperArm[0]+0.6,body.upperArm[2]+0.5,body.upperArm[2]+0.7,0.4,0,0),
    muscle:musclePath(pose,part,act,body),
    hair:hair.cap,
    ponytail:hair.ponytail,
    face:face.face,
    highlight:`M${pt(segA)} L${pt(segB)}`,
    head:{cx:f1(pose.head[0]),cy:f1(pose.head[1]),r:body.headR},
    eye:face.eye, ear:face.ear,
    knee:joint(pose.kn,body.thigh[1]*0.92),
    elbow:joint(pose.el,body.upperArm[1]*0.95),
    shoulder:joint(pose.sh,body.upperArm[0]*0.98),
    nearHand:{cx:f1(pose.wr[0]),cy:f1(pose.wr[1]),r:2.2},
    farHand:{cx:f1(pose.wr2[0]),cy:f1(pose.wr2[1]),r:2.0}
  };
}
/* 소품은 옆모습 실제 비율: 20kg 원판 지름 45cm ≈ 9.5단위 반지름,
   벤치 높이 45cm, 랙·케이블 타워가 몸 위치와 맞물린다. */
function staticProp(prop,pattern){
  const s='class="prop"';
  if(pattern==='hipthrust')return `<path ${s} d="M20 58 H34 M25 58 V92 M31 58 V92 M20 92 H36"/>`;
  if(pattern==='benchpress'||pattern==='inclinepress'||pattern==='lyingextension')
    return `<path ${s} d="M12 72 H66 M18 72 V92 M58 72 V92 M17 72 V36 M17 42 H23"/>`;
  if(pattern==='squat')return `<path ${s} d="M29 16 V92 M29 28 H36 M29 64 H50 M22 92 H38"/>`;
  if(prop.includes('bench'))return `<path ${s} d="M14 72 H66 M20 72 V92 M58 72 V92"/>`;
  if(prop==='chair')return `<path ${s} d="M74 56 H90 M78 56 V92 M88 56 V92 M74 56 V38"/>`;
  if(prop==='bar')return `<path ${s} d="M34 11 H66 M36 11 V92 M64 11 V92 M30 92 H42 M58 92 H70"/>`;
  if(prop==='wall')return `<path ${s} d="M16 4 V92 M16 20 H22 M16 44 H22 M16 68 H22"/>`;
  if(pattern==='dips')return `<path ${s} d="M36 52 H64 M40 52 V92 M60 52 V92 M34 92 H46 M54 92 H66"/>`;
  if(pattern==='legpress')return `<path ${s} d="M58 30 L92 58 M92 58 V92 M58 92 H92 M66 44 L84 58"/>`;
  if(pattern==='calfraise')return `<path ${s} d="M38 16 H62 M50 16 V34 M42 92 H62 M46 88 H58"/>`;
  if(prop==='machine')return `<path ${s} d="M84 18 V92 M84 18 H68 M84 92 H60 M70 64 H84 M76 34 V60"/>`;
  if(prop.includes('box'))return `<path ${s} d="M60 74 H86 V92 H60 Z M60 74 L66 68 H92 L86 74"/>`;
  if(prop==='cable'){
    const o=cableOrigin(pattern,prop);
    const tx=o[0]>50?90:10;
    return `<path ${s} d="M${tx} 6 V92 M${tx-8} 92 H${tx+4}"/><circle class="prop-fill" cx="${o[0]}" cy="${o[1]}" r="2.6"/>`;
  }
  return '';
}
function movingProp(prop,pattern){
  if(prop.includes('barbell')){
    /* 옆모습: 원판이 원으로 보이고, 먼쪽 원판이 살짝 어긋나 깊이를 만든다 */
    return `<g class="prop-move">
      <circle class="plate far-plate" cx="-3.2" cy="-1.2" r="8.6"/>
      <circle class="plate" cx="0" cy="0" r="8.6"/>
      <circle class="plate-inner" cx="0" cy="0" r="5.8"/>
      <circle class="plate-hub" cx="0" cy="0" r="2.1"/>
      <path class="plate-mark" d="M-4.6 -3.4 A5.7 5.7 0 0 1 4.6 -3.4"/></g>`;
  }
  if(prop.includes('dumbbell')){
    const hex=r=>Array.from({length:6},(_,i)=>{
      const a=Math.PI/3*i+Math.PI/6;
      return `${(r*Math.cos(a)).toFixed(1)} ${(r*Math.sin(a)).toFixed(1)}`;}).join(' L');
    return `<g class="prop-move"><path class="plate" d="M${hex(5.8)} Z"/>
      <circle class="plate-hub" cx="0" cy="0" r="1.8"/></g>`;
  }
  if(prop==='kettlebell')return `<g class="prop-move"><path class="prop" d="M-4.5 2 A5.5 5.5 0 0 1 4.5 2"/><circle class="prop-fill" cx="0" cy="8" r="6.2"/><path class="plate-mark" d="M-3 5.5 A4.4 4.4 0 0 1 3 5.5"/></g>`;
  if(prop==='rope')return `<g class="prop-move"><path class="prop" d="M0 0 Q14 10 27 3 T54 6"/></g>`;
  if(prop==='towel')return `<g class="prop-move"><path class="prop" d="M0 0 L-6 26 M0 0 L8 26"/></g>`;
  if(prop==='cable')return `<path class="prop cable-line" d="M90 10 L50 50"/><g class="prop-move"><path class="prop" d="M-3 -3 H3 M0 -3 V2"/></g>`;
  return '';
}
function animSvg(pattern,prop,part,label){
  return `<svg viewBox="0 0 100 96" role="img" aria-label="${label||'운동 동작'} 애니메이션">
  <ellipse data-fige="shadow" class="shadow" cx="50" cy="92.6" rx="18" ry="2.1"/>
  <line class="ground" x1="4" y1="92" x2="96" y2="92"/>${staticProp(prop,pattern)}
  <g class="fig far">
    <path data-fig="farThigh" class="leg"/><path data-fig="farCalf" class="leg"/>
    <path data-fig="farFoot" class="shoe"/><path data-fig="farSole" class="sole"/>
    <path data-fig="farUpperArm" class="skin"/>
    <path data-fig="farSleeve" class="shirt"/><path data-fig="farForearm" class="skin"/>
    <circle data-figc="farHand" class="skin"/>
  </g>${movingProp(prop,pattern)}
  <g class="fig">
    <path data-fig="nearThigh" class="leg"/><path data-fig="nearCalf" class="leg"/>
    <path data-fig="nearFoot" class="shoe"/><path data-fig="nearSole" class="sole"/>
    <path data-fig="torso" class="shirt"/>
    <path data-fig="shorts" class="shorts"/>
    <path data-fig="muscle" class="muscle"/>
    <path data-fig="trap" class="skin"/><path data-fig="neck" class="skin"/>
    <circle data-figc="head" class="skin"/><circle data-figc="ear" class="skin"/>
    <path data-fig="ponytail" class="hair"/>
    <path data-fig="hair" class="hair"/>
    <path data-fig="face" class="face"/><circle data-figc="eye" class="eye"/>
    <path data-fig="nearUpperArm" class="skin"/><path data-fig="nearSleeve" class="shirt"/>
    <circle data-figc="shoulder" class="shirt"/>
    <path data-fig="nearForearm" class="skin"/>
    <circle data-figc="elbow" class="skin"/><circle data-figc="knee" class="leg"/>
    <circle data-figc="nearHand" class="skin"/>
  </g>
  <path class="highlight" data-fig="highlight"/></svg>`;
}
function animHtml(pattern,prop,part,label,cls){
  return `<div class="anim ${cls||''}" data-pattern="${pattern}" data-prop="${prop}" data-part="${part||''}" title="눌러서 자세와 해부 모형 보기">${animSvg(pattern,prop,part,label)}</div>`;
}
if(typeof module!=='undefined')module.exports={PATTERNS,CORE_PATTERNS,TEMPO,SEGMENT_LENGTHS,EXERCISE_ANIM,PART_SEGMENT,JOINTS,poseAt,phaseK,drillPattern,animSvg,animHtml,BODY,bodyParams,sexOfProfile,figureGeometry,limbPath,torsoPath,torsoFront,musclePath,propAnchor,cableOrigin,generatedMid};
