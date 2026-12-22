'use strict';
/* 실루엣 애니메이션: 관절 좌표 키프레임(A↔B)을 보간해 SVG로 그린다.
   좌표계 0~100, 바닥 y=92. 옆모습 기준, 먼쪽 팔다리는 살짝 어둡게 겹친다. */
const JOINTS=['head','neck','hip','sh','el','wr','el2','wr2','kn','an','kn2','an2'];
function P(o){
  const base={head:[50,20],neck:[50,29],hip:[50,52],sh:[50,31],el:[47,45],wr:[47,57],
    el2:[53,45],wr2:[53,57],kn:[50,72],an:[50,90],kn2:[55,72],an2:[56,90]};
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
/* 동작 타이밍: 수축(b로 가는 구간)은 천천히, 끝에서 잠깐 멈추고, 이완은 조금 빠르게.
   한 주기 t 0~1 중 0~0.48 수축, 0.48~0.56 정지, 0.56~1 이완. */
function easeInOut(u){ return u<0.5 ? 2*u*u : 1-Math.pow(-2*u+2,2)/2; }
function phaseK(t){
  const u=((t%1)+1)%1;
  if(u<0.48) return easeInOut(u/0.48);
  if(u<0.56) return 1;
  return 1-easeInOut((u-0.56)/0.44);
}
function poseAt(pattern,t){
  const p=PATTERNS[pattern]||PATTERNS.squat;
  const k=phaseK(t);
  const out={};
  for(const j of JOINTS) out[j]=[p.a[j][0]+(p.b[j][0]-p.a[j][0])*k, p.a[j][1]+(p.b[j][1]-p.a[j][1])*k];
  return out;
}

/* --- 체형: 같은 관절 각도를 공유하고 몸 비율·볼륨만 남/여로 바꾼다 ---
   너비는 관절 중심에서 한쪽으로의 반너비(좌표계 0~100 기준). */
const BODY={
  male:{label:'남성',headR:6.6,neckW:2.7,
    torso:{shoulder:7.4,chest:6.8,waist:5.1,hip:5.5,chestBump:0},
    upperArm:[3.5,2.6,4.0],forearm:[2.7,1.7,3.0],thigh:[4.7,3.0,5.1],calf:[3.1,1.6,3.5],
    hair:'short',leggings:false},
  female:{label:'여성',headR:6.1,neckW:2.2,
    torso:{shoulder:5.7,chest:5.7,waist:4.0,hip:6.7,chestBump:1.6},
    upperArm:[2.7,2.0,3.0],forearm:[2.1,1.4,2.3],thigh:[4.5,2.8,4.9],calf:[2.8,1.4,3.1],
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

/* 관절 a→b를 잇는 살 붙은 팔다리: 양끝 너비가 다르고 중간에 근육 볼륨이 부푼다.
   bulgeT는 볼륨이 가장 큰 위치(이두·종아리는 위쪽, 대퇴는 가운데). */
function limbPath(a,b,w0,w1,wMid,bulgeT){
  const d=vnorm(vsub(b,a)), n=vperp(d);
  const m=vlerp(a,b,bulgeT===undefined?0.4:bulgeT);
  const a1=vadd(a,vmul(n,w0)), m1=vadd(m,vmul(n,wMid)), b1=vadd(b,vmul(n,w1));
  const b2=vadd(b,vmul(n,-w1)), m2=vadd(m,vmul(n,-wMid)), a2=vadd(a,vmul(n,-w0));
  const capB=vadd(b,vmul(d,w1*0.9)), capA=vadd(a,vmul(d,-w0*0.9));
  return `M${pt(a1)} Q${pt(m1)} ${pt(b1)} Q${pt(capB)} ${pt(b2)} Q${pt(m2)} ${pt(a2)} Q${pt(capA)} ${pt(a1)} Z`;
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
  const hipW=body.torso.hip+0.7;
  /* 골반 띠 + 허벅지 윗부분 두 조각을 겹쳐 반바지로 읽히게 한다 */
  const band=limbPath(vadd(pose.hip,vmul(front,hipW)),vadd(pose.hip,vmul(back,hipW)),4.6,4.6,5.2,0.5);
  const w=body.thigh[2]+0.9;
  const leg1=limbPath(pose.hip,vlerp(pose.hip,pose.kn,0.5),w,w*0.92,w,0.4);
  const leg2=limbPath(pose.hip,vlerp(pose.hip,pose.kn2,0.5),w*0.94,w*0.86,w*0.94,0.4);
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
  const p2=vadd(c,vadd(vmul(back,r*0.92),vmul(up,-r*0.18)));
  const top=vadd(c,vadd(vmul(up,r*1.14),vmul(back,r*0.18)));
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
/* 발: 발목에서 앞쪽으로 뻗은 발 모양. 앞 방향은 몸통 앞쪽의 수평 성분 기준. */
function footPath(ankle,pose){
  const front=torsoFront(pose);
  const toeDir=vnorm([front[0]>=0?1:-1,0.12]);
  const heel=vadd(ankle,vmul(toeDir,-2.2));
  const toe=vadd(ankle,vadd(vmul(toeDir,6.4),[0,1.6]));
  const top=vadd(ankle,[0,-1.8]);
  return `M${pt(vadd(heel,[0,2.4]))} L${pt(top)} Q${pt(vadd(ankle,vmul(toeDir,3.4)))} ${pt(toe)} L${pt(vadd(toe,[0,1.8]))} Z`;
}
/* 한 프레임의 몸 도형을 전부 만든다. 반환값은 data-fig 이름 -> path d.
   part는 목표 부위(강조 구간), sway는 포니테일 흔들림, breath는 호흡. */
function figureGeometry(pose,sex,part,sway,breath){
  const body=bodyParams(sex);
  const far=0.86; /* 먼쪽 팔다리는 조금 가늘게 */
  const limb=(a,b,spec,scale)=>limbPath(a,b,spec[0]*scale,spec[1]*scale,spec[2]*scale,
    spec===body.calf?0.28:0.38);
  const hair=hairPaths(pose,body,sway);
  const seg=PART_SEGMENT[part]||['neck','hip'];
  const segA=pose[seg[0]], segB=pose[seg[1]];
  const sleeveEnd=vlerp(pose.sh,pose.el,0.45);
  const sleeveEnd2=vlerp(pose.sh,pose.el2,0.45);
  return {
    farUpperArm:limb(pose.sh,pose.el2,body.upperArm,far),
    farForearm:limb(pose.el2,pose.wr2,body.forearm,far),
    farThigh:limb(pose.hip,pose.kn2,body.thigh,far),
    farCalf:limb(pose.kn2,pose.an2,body.calf,far),
    farSleeve:limbPath(pose.sh,sleeveEnd2,body.upperArm[0]*far+0.5,body.upperArm[2]*far+0.4,body.upperArm[2]*far+0.6,0.4),
    farFoot:footPath(pose.an2,pose),
    torso:torsoPath(pose,body,breath),
    shorts:shortsPath(pose,body),
    nearThigh:limb(pose.hip,pose.kn,body.thigh,1),
    nearCalf:limb(pose.kn,pose.an,body.calf,1),
    nearFoot:footPath(pose.an,pose),
    neck:limbPath(vlerp(pose.neck,pose.hip,0.12),vlerp(pose.head,pose.neck,0.35),body.neckW,body.neckW*0.92,body.neckW,0.5),
    nearUpperArm:limb(pose.sh,pose.el,body.upperArm,1),
    nearForearm:limb(pose.el,pose.wr,body.forearm,1),
    nearSleeve:limbPath(pose.sh,sleeveEnd,body.upperArm[0]+0.6,body.upperArm[2]+0.5,body.upperArm[2]+0.7,0.4),
    hair:hair.cap,
    ponytail:hair.ponytail,
    highlight:`M${pt(segA)} L${pt(segB)}`,
    head:{cx:f1(pose.head[0]),cy:f1(pose.head[1]),r:body.headR},
    nearHand:{cx:f1(pose.wr[0]),cy:f1(pose.wr[1]),r:2.3},
    farHand:{cx:f1(pose.wr2[0]),cy:f1(pose.wr2[1]),r:2.1}
  };
}
function staticProp(prop){
  const s='class="prop"';
  if(prop.includes('bench'))return `<path ${s} d="M14 66 H66 M20 66 V90 M58 66 V90"/>`;
  if(prop==='chair')return `<path ${s} d="M74 50 H90 M78 50 V90 M88 50 V90 M74 50 V34"/>`;
  if(prop==='bar')return `<path ${s} d="M28 10 H72 M30 10 V90 M70 10 V90"/>`;
  if(prop==='wall')return `<path ${s} d="M16 4 V92"/>`;
  if(prop==='machine')return `<path ${s} d="M84 14 V90 M84 14 H64 M84 90 H64 M70 62 H84"/>`;
  if(prop.includes('box'))return `<path ${s} d="M60 74 H84 V90 H60 Z"/>`;
  if(prop==='cable')return `<path ${s} d="M90 8 V90 M90 8 H72"/>`;
  return '';
}
function movingProp(prop){
  if(prop.includes('barbell'))return `<g class="prop-move"><path class="prop" d="M-16 0 H16"/><rect class="prop-fill" x="-19" y="-8" width="5" height="16" rx="1"/><rect class="prop-fill" x="14" y="-8" width="5" height="16" rx="1"/></g>`;
  if(prop.includes('dumbbell'))return `<g class="prop-move"><path class="prop" d="M-8 0 H8"/><rect class="prop-fill" x="-11" y="-6" width="4" height="12" rx="1"/><rect class="prop-fill" x="7" y="-6" width="4" height="12" rx="1"/></g>`;
  if(prop==='kettlebell')return `<g class="prop-move"><circle class="prop-fill" cx="0" cy="7" r="6"/><path class="prop" d="M-4 3 A5 5 0 0 1 4 3"/></g>`;
  if(prop==='rope')return `<g class="prop-move"><path class="prop" d="M0 0 Q14 8 26 2 T52 4"/></g>`;
  if(prop==='towel')return `<g class="prop-move"><path class="prop" d="M0 0 L-6 26 M0 0 L8 26"/></g>`;
  if(prop==='cable')return `<path class="prop cable-line" d="M90 10 L50 50"/>`;
  return '';
}
function animSvg(pattern,prop,part,label){
  return `<svg viewBox="0 0 100 96" role="img" aria-label="${label||'운동 동작'} 애니메이션">
  <line class="ground" x1="4" y1="92" x2="96" y2="92"/>${staticProp(prop)}
  <g class="fig far">
    <path data-fig="farThigh" class="leg"/><path data-fig="farCalf" class="leg"/>
    <path data-fig="farFoot" class="skin"/><path data-fig="farUpperArm" class="skin"/>
    <path data-fig="farSleeve" class="shirt"/><path data-fig="farForearm" class="skin"/>
    <circle data-figc="farHand" class="skin"/>
  </g>
  <g class="fig">
    <path data-fig="nearThigh" class="leg"/><path data-fig="nearCalf" class="leg"/>
    <path data-fig="nearFoot" class="skin"/><path data-fig="torso" class="shirt"/>
    <path data-fig="shorts" class="shorts"/><path data-fig="neck" class="skin"/>
    <circle data-figc="head" class="skin"/><path data-fig="ponytail" class="hair"/>
    <path data-fig="hair" class="hair"/>
    <path data-fig="nearUpperArm" class="skin"/><path data-fig="nearSleeve" class="shirt"/>
    <path data-fig="nearForearm" class="skin"/><circle data-figc="nearHand" class="skin"/>
  </g>
  <path class="highlight" data-fig="highlight"/>${movingProp(prop)}</svg>`;
}
function animHtml(pattern,prop,part,label,cls){
  return `<div class="anim ${cls||''}" data-pattern="${pattern}" data-prop="${prop}" data-part="${part||''}" title="눌러서 자세와 해부 모형 보기">${animSvg(pattern,prop,part,label)}</div>`;
}
if(typeof module!=='undefined')module.exports={PATTERNS,EXERCISE_ANIM,PART_SEGMENT,JOINTS,poseAt,phaseK,drillPattern,animSvg,animHtml,BODY,bodyParams,sexOfProfile,figureGeometry,limbPath,torsoPath,torsoFront};
