'use strict';
/* 저작권 없는 곡 + 실제 녹음. 곡은 퍼블릭도메인, 녹음은 CC0/CC-BY/CC-BY-SA/PD.
   신스는 쓰지 않는다. 외부 음원(Wikimedia Commons)을 <audio>로 직접 재생한다.
   OGG 원본은 아이폰 사파리 호환을 위해 Commons 변환 MP3를 쓴다. */
const SONGS=[
 {icon:'star',label:'작은별',title:'작은별 · Twinkle Twinkle Little Star',color:'#ffcc80',performer:'Dcoetzee (무반주 노래)',license:'CC0',source:'https://commons.wikimedia.org/wiki/File:Twinkle_Twinkle_Little_Star_-_sung_with_full_lyrics.ogg',audio:'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4f/Twinkle_Twinkle_Little_Star_-_sung_with_full_lyrics.ogg/Twinkle_Twinkle_Little_Star_-_sung_with_full_lyrics.ogg.mp3'},
 {icon:'sheep',label:'메리 양',title:'메리 양 · Mary Had a Little Lamb',color:'#e1bee7',performer:'Celestianpower (노래)',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:Mary_Had_a_Little_Lamb.ogg',audio:'https://upload.wikimedia.org/wikipedia/commons/transcoded/5/50/Mary_Had_a_Little_Lamb.ogg/Mary_Had_a_Little_Lamb.ogg.mp3'},
 {icon:'bell',label:'징글벨',title:'징글벨 · Jingle Bells',color:'#ffcdd2',performer:'미 공군 밴드 Starlifter and Roots in Blue',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:Jingle_Bells_(2020)_-_Starlifter_and_Roots_in_Blue_-_United_States_Air_Force_Band_of_Mid-America.mp3',audio:'https://upload.wikimedia.org/wikipedia/commons/7/72/Jingle_Bells_%282020%29_-_Starlifter_and_Roots_in_Blue_-_United_States_Air_Force_Band_of_Mid-America.mp3'},
 {icon:'moon',label:'고요한 밤',title:'고요한 밤 · Silent Night',color:'#bbdefb',performer:'미 공군 합창단 Singing Sergeants',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:Silent_Night_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3',audio:'https://upload.wikimedia.org/wikipedia/commons/8/8e/Silent_Night_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3'},
 {icon:'bird',label:'어메이징 그레이스',title:'어메이징 그레이스 · Amazing Grace',color:'#c8e6c9',performer:'Southern Aire (노래·기타)',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:Amazing_Grace_(vocalist_with_guitar)_-_Southern_Aire_-_United_States_Air_Force_Reserve_Band.mp3',audio:'https://upload.wikimedia.org/wikipedia/commons/8/8f/Amazing_Grace_%28vocalist_with_guitar%29_-_Southern_Aire_-_United_States_Air_Force_Reserve_Band.mp3'},
 {icon:'flower',label:'덱 더 홀',title:'덱 더 홀 · Deck the Halls',color:'#f8bbd0',performer:'미 공군 합창단 Singing Sergeants',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:Deck_the_Halls_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3',audio:'https://upload.wikimedia.org/wikipedia/commons/8/8a/Deck_the_Halls_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3'},
 {icon:'house',label:'홈 온 더 레인지',title:'홈 온 더 레인지 · Home on the Range',color:'#dcedc8',performer:'James Richardson (노래)',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:Home_on_the_range.ogg',audio:'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/fc/Home_on_the_range.ogg/Home_on_the_range.ogg.mp3'},
 {icon:'tree',label:'오 크리스마스 트리',title:'오 크리스마스 트리 · O Tannenbaum',color:'#a5d6a7',performer:'미 공군 합창단 Singing Sergeants',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:O_Tannenbaum_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3',audio:'https://upload.wikimedia.org/wikipedia/commons/3/30/O_Tannenbaum_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3'},
 {icon:'music',label:'대니 보이',title:'대니 보이 · Danny Boy',color:'#b2dfdb',performer:'Ernestine Schumann-Heink (1917년 녹음)',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:Schumann-Heink_-_Danny_Boy_(Londonderry_air)_(1917).ogg',audio:'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4c/Schumann-Heink_-_Danny_Boy_%28Londonderry_air%29_%281917%29.ogg/Schumann-Heink_-_Danny_Boy_%28Londonderry_air%29_%281917%29.ogg.mp3'},
 {icon:'mega',label:'와세일링',title:'와세일링 · Here We Come A-Wassailing',color:'#ffe0b2',performer:'미 공군 합창단 Singing Sergeants',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:Here_We_Come_A%27Wassailing_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3',audio:'https://upload.wikimedia.org/wikipedia/commons/1/1e/Here_We_Come_A%27Wassailing_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3'},
 {icon:'chick',label:'천사들의 노래',title:'천사들의 노래 · Angels We Have Heard on High',color:'#fff9c4',performer:'미 육군 합창단 (무반주 합창)',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:U.S._Army_Band_-_Angels_We_Have_Heard_on_High.ogg',audio:'https://upload.wikimedia.org/wikipedia/commons/transcoded/8/87/U.S._Army_Band_-_Angels_We_Have_Heard_on_High.ogg/U.S._Army_Band_-_Angels_We_Have_Heard_on_High.ogg.mp3'},
 {icon:'bear',label:'아이리시 자장가',title:'아이리시 자장가 · Irish Lullaby',color:'#d7ccc8',performer:'Richard Kearns',license:'CC BY 3.0',source:'https://commons.wikimedia.org/wiki/File:Irish_lullaby.ogg',audio:'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f7/Irish_lullaby.ogg/Irish_lullaby.ogg.mp3'},
 {icon:'clock',label:'한밤중의 노래',title:'한밤중의 노래 · It Came Upon a Midnight Clear',color:'#c5cae9',performer:'미 공군 합창단 Singing Sergeants',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:It_Came_Upon_a_Midnight_Clear_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3',audio:'https://upload.wikimedia.org/wikipedia/commons/b/b9/It_Came_Upon_a_Midnight_Clear_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3'},
 {icon:'island',label:'베들레헴 작은 마을',title:'베들레헴 작은 마을 · O Little Town of Bethlehem',color:'#ffecb3',performer:'미 공군 합창단 Singing Sergeants',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:O_Little_Town_of_Bethlehem_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3',audio:'https://upload.wikimedia.org/wikipedia/commons/e/e5/O_Little_Town_of_Bethlehem_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3'},
 {icon:'ship',label:'세 척의 배',title:'세 척의 배 · I Saw Three Ships',color:'#b3e5fc',performer:'미 공군 합창단 Singing Sergeants',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:I_Saw_Three_Ships_-_O_Come_All_Ye_Faithful_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3',audio:'https://upload.wikimedia.org/wikipedia/commons/d/d4/I_Saw_Three_Ships_-_O_Come_All_Ye_Faithful_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3'},
 {icon:'flag',label:'아메리카 더 뷰티풀',title:'아메리카 더 뷰티풀 · America the Beautiful',color:'#ffcdd2',performer:'미 공군 합창단 Singing Sergeants',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:America_the_Beautiful_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3',audio:'https://upload.wikimedia.org/wikipedia/commons/9/95/America_the_Beautiful_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3'},
 {icon:'rabbit',label:'칠드런 고',title:'칠드런 고 · Children Go Where I Send Thee',color:'#f0f4c3',performer:'Makemi (노래)',license:'CC BY-SA 3.0',source:'https://commons.wikimedia.org/wiki/File:Children_Go_Where_I_Send_Thee.ogg',audio:'https://upload.wikimedia.org/wikipedia/commons/transcoded/5/54/Children_Go_Where_I_Send_Thee.ogg/Children_Go_Where_I_Send_Thee.ogg.mp3'},
 {icon:'wave',label:'스윙 로우',title:'스윙 로우 · Swing Low, Sweet Chariot',color:'#b2ebf2',performer:'Fisk Jubilee Singers (1909년 녹음)',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:Swing_Low,_Sweet_Chariot_-_Fisk_Jubilee_Singers_(1909).mp3',audio:'https://upload.wikimedia.org/wikipedia/commons/f/f9/Swing_Low%2C_Sweet_Chariot_-_Fisk_Jubilee_Singers_%281909%29.mp3'},
 {icon:'whistle',label:'할아버지 시계',title:'할아버지 시계 · Grandfather\'s Clock',color:'#ffe082',performer:'Edison Quartet (1905년 녹음)',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:%22Grandfather%27s_Clock%22_by_Henry_C._Work_%E2%80%93_sung_by_the_Edison_Quartet_(1905).ogg',audio:'https://upload.wikimedia.org/wikipedia/commons/transcoded/2/29/%22Grandfather%27s_Clock%22_by_Henry_C._Work_%E2%80%93_sung_by_the_Edison_Quartet_%281905%29.ogg/%22Grandfather%27s_Clock%22_by_Henry_C._Work_%E2%80%93_sung_by_the_Edison_Quartet_%281905%29.ogg.mp3'},
 {icon:'sprout',label:'밤의 자장가',title:'밤의 자장가 · Ar Hyd y Nos',color:'#c5e1a5',performer:'Madge Breese (1899년 녹음)',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:Ar_Hyd_Y_Nos_Madge_Breese.ogg',audio:'https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b4/Ar_Hyd_Y_Nos_Madge_Breese.ogg/Ar_Hyd_Y_Nos_Madge_Breese.ogg.mp3'}
];
/* 스와이프 판정: 세로로 충분히 쓸었을 때만 열기/닫기. 그 외엔 null(클릭으로 취급) */
function swipeAction(dx,dy){
  if(Math.abs(dy)<64||Math.abs(dy)<Math.abs(dx)*1.4)return null;
  return dy>0?'close':'open';
}
/* 재생 상태 전이: 같은 곡이면 정지, 다른 곡이면 교체 */
function nextPlayback(current,index){return current===index?-1:index;}

const ICONS={
 bus:'<rect x="8" y="18" width="84" height="48" rx="12" fill="#ef5350"/><rect x="16" y="27" width="16" height="16" rx="3" fill="#b3e5fc"/><rect x="38" y="27" width="16" height="16" rx="3" fill="#b3e5fc"/><rect x="60" y="27" width="16" height="16" rx="3" fill="#b3e5fc"/><circle cx="28" cy="70" r="9" fill="#263238"/><circle cx="72" cy="70" r="9" fill="#263238"/>',
 car:'<path d="M14 62 L24 38 Q27 30 38 30 L62 30 Q73 30 78 40 L88 62 Z" fill="#42a5f5"/><rect x="10" y="58" width="80" height="16" rx="7" fill="#1e88e5"/><circle cx="28" cy="76" r="9" fill="#263238"/><circle cx="72" cy="76" r="9" fill="#263238"/>',
 heli:'<ellipse cx="46" cy="58" rx="30" ry="20" fill="#26a69a"/><path d="M70 52 L94 40 L94 58 L72 64Z" fill="#00897b"/><rect x="8" y="24" width="84" height="7" rx="3" fill="#37474f"/><rect x="46" y="30" width="7" height="12" fill="#37474f"/><circle cx="38" cy="55" r="10" fill="#b2dfdb"/>',
 fire:'<rect x="8" y="38" width="58" height="30" rx="6" fill="#e53935"/><path d="M66 46 L84 46 L92 58 L92 68 L66 68Z" fill="#c62828"/><rect x="14" y="28" width="48" height="8" rx="4" fill="#90a4ae" transform="rotate(-12 38 32)"/><circle cx="28" cy="72" r="9" fill="#263238"/><circle cx="74" cy="72" r="9" fill="#263238"/>',
 ambulance:'<rect x="8" y="34" width="56" height="34" rx="6" fill="#fff" stroke="#90a4ae" stroke-width="4"/><path d="M64 44 L82 44 L92 58 L92 68 L64 68Z" fill="#eceff1" stroke="#90a4ae" stroke-width="4"/><path d="M31 42 h10 v8 h8 v10 h-8 v8 h-10 v-8 h-8 v-10 h8Z" fill="#e53935"/><circle cx="28" cy="72" r="9" fill="#263238"/><circle cx="74" cy="72" r="9" fill="#263238"/>',
 mega:'<path d="M18 42 L72 22 L72 78 L18 60Z" fill="#ff7043"/><rect x="10" y="40" width="14" height="24" rx="5" fill="#d84315"/><path d="M30 60 L38 86 L52 86 L44 62Z" fill="#8d6e63"/><path d="M80 34 Q94 50 80 66" fill="none" stroke="#fb8c00" stroke-width="7" stroke-linecap="round"/>',
 whistle:'<path d="M14 38 h44 l18 14 q14 10 6 24 q-7 13-24 12 q-20-1-26-18 l-4-12 H14Z" fill="#ffb300"/><circle cx="58" cy="68" r="11" fill="#fff8e1"/><rect x="14" y="30" width="34" height="12" rx="5" fill="#fb8c00"/>',
 baseball:'<circle cx="50" cy="50" r="38" fill="#fff" stroke="#b0bec5" stroke-width="4"/><path d="M26 24 Q44 50 26 76 M74 24 Q56 50 74 76" fill="none" stroke="#e53935" stroke-width="5" stroke-dasharray="7 6"/>',
 bowling:'<path d="M38 14 q12 0 10 16 q-1 10 6 20 q9 13 4 28 q-4 12-18 12 q-14 0-18-12 q-5-15 4-28 q7-10 6-20 q-2-16 6-16Z" fill="#fff" stroke="#b0bec5" stroke-width="4"/><path d="M30 38 q10 6 20 0" stroke="#e53935" stroke-width="7" fill="none"/><circle cx="74" cy="72" r="17" fill="#5e35b1"/><circle cx="68" cy="66" r="3" fill="#fff"/><circle cx="78" cy="64" r="3" fill="#fff"/><circle cx="74" cy="75" r="3" fill="#fff"/>',
 soccer:'<circle cx="50" cy="50" r="38" fill="#fff" stroke="#90a4ae" stroke-width="4"/><polygon points="50,34 65,45 59,62 41,62 35,45" fill="#263238"/><path d="M50 34 V16 M65 45 L82 38 M59 62 L68 78 M41 62 L32 78 M35 45 L18 38" stroke="#263238" stroke-width="4"/>',
 phone:'<path d="M28 14 q8 0 12 10 l6 16 q2 7-4 11 l-8 6 q10 16 24 24 l6-8 q4-6 11-4 l16 6 q10 4 9 12 q-1 10-14 11 Q48 96 24 72 Q4 50 10 26 q2-12 18-12Z" fill="#43a047"/>',
 speech:'<rect x="12" y="18" width="76" height="52" rx="18" fill="#29b6f6"/><path d="M34 68 L28 90 L58 68Z" fill="#29b6f6"/><circle cx="34" cy="44" r="6" fill="#fff"/><circle cx="52" cy="44" r="6" fill="#fff"/><circle cx="70" cy="44" r="6" fill="#fff"/>',
 camera:'<rect x="10" y="30" width="80" height="52" rx="12" fill="#5e35b1"/><rect x="34" y="18" width="32" height="16" rx="6" fill="#4527a0"/><circle cx="50" cy="56" r="17" fill="#b3e5fc" stroke="#fff" stroke-width="5"/><circle cx="78" cy="40" r="5" fill="#ffeb3b"/>',
 clock:'<circle cx="50" cy="52" r="38" fill="#fff" stroke="#fb8c00" stroke-width="7"/><path d="M50 52 V32 M50 52 L66 60" stroke="#37474f" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="52" r="5" fill="#e53935"/>',
 train:'<rect x="18" y="14" width="64" height="58" rx="14" fill="#039be5"/><rect x="28" y="24" width="44" height="24" rx="6" fill="#b3e5fc"/><circle cx="34" cy="60" r="6" fill="#ffeb3b"/><circle cx="66" cy="60" r="6" fill="#ffeb3b"/><path d="M30 76 L20 92 M70 76 L80 92" stroke="#546e7a" stroke-width="7" stroke-linecap="round"/>',
 plane:'<path d="M8 58 L92 20 L64 86 L50 66 L28 78 L34 58Z" fill="#26c6da"/><path d="M34 58 L92 20" stroke="#00838f" stroke-width="5"/>',
 ship:'<path d="M14 62 h72 l-10 22 H28Z" fill="#8d6e63"/><rect x="34" y="40" width="34" height="22" rx="4" fill="#fff" stroke="#90a4ae" stroke-width="4"/><rect x="58" y="24" width="12" height="18" fill="#e53935"/><path d="M8 92 q10-8 20 0 t20 0 t20 0 t20 0" fill="none" stroke="#29b6f6" stroke-width="6" stroke-linecap="round"/>',
 bike:'<circle cx="28" cy="70" r="17" fill="none" stroke="#37474f" stroke-width="6"/><circle cx="74" cy="70" r="17" fill="none" stroke="#37474f" stroke-width="6"/><path d="M28 70 L46 42 h20 l8 28 M46 42 L40 70 M62 34 h12" fill="none" stroke="#e53935" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
 music:'<path d="M38 78 V28 l44-10 v46" fill="none" stroke="#8e24aa" stroke-width="8" stroke-linejoin="round"/><ellipse cx="30" cy="80" rx="13" ry="10" fill="#8e24aa" transform="rotate(-18 30 80)"/><ellipse cx="74" cy="66" rx="13" ry="10" fill="#8e24aa" transform="rotate(-18 74 66)"/>',
 star:'<polygon points="50,8 62,38 94,40 69,60 78,92 50,74 22,92 31,60 6,40 38,38" fill="#fdd835" stroke="#f9a825" stroke-width="5" stroke-linejoin="round"/><circle cx="42" cy="50" r="4" fill="#5d4037"/><circle cx="58" cy="50" r="4" fill="#5d4037"/><path d="M42 62 Q50 69 58 62" fill="none" stroke="#5d4037" stroke-width="4" stroke-linecap="round"/>',
 moon:'<path d="M68 12 A40 40 0 1 0 88 66 A32 32 0 0 1 68 12Z" fill="#fdd835" stroke="#f9a825" stroke-width="5" stroke-linejoin="round"/><polygon points="76,18 79,27 88,27 81,33 84,42 76,36 68,42 71,33 64,27 73,27" fill="#ffb300"/>',
 flower:'<g fill="#f48fb1" stroke="#ec407a" stroke-width="4"><circle cx="50" cy="24" r="15"/><circle cx="74" cy="42" r="15"/><circle cx="65" cy="68" r="15"/><circle cx="35" cy="68" r="15"/><circle cx="26" cy="42" r="15"/></g><circle cx="50" cy="47" r="14" fill="#fdd835" stroke="#f9a825" stroke-width="4"/><path d="M50 82 v12" stroke="#43a047" stroke-width="7" stroke-linecap="round"/>',
 droplet:'<path d="M50 8 Q78 44 78 64 A28 28 0 0 1 22 64 Q22 44 50 8Z" fill="#29b6f6" stroke="#0288d1" stroke-width="5" stroke-linejoin="round"/><path d="M38 58 a13 13 0 0 0 8 18" fill="none" stroke="#e1f5fe" stroke-width="7" stroke-linecap="round"/>',
 island:'<path d="M14 78 Q50 58 86 78 L92 90 H8Z" fill="#66bb6a"/><rect x="34" y="44" width="32" height="26" rx="3" fill="#fff8e1" stroke="#8d6e63" stroke-width="4"/><path d="M28 46 L50 28 L72 46Z" fill="#e53935"/><rect x="45" y="56" width="11" height="14" fill="#8d6e63"/><path d="M6 94 q11-7 22 0 t22 0 t22 0 t22 0" fill="none" stroke="#29b6f6" stroke-width="6" stroke-linecap="round"/>',
 bell:'<path d="M50 14 a30 30 0 0 1 30 30 c0 16 5 24 10 30 H10 c5-6 10-14 10-30 a30 30 0 0 1 30-30Z" fill="#fdd835" stroke="#f9a825" stroke-width="5" stroke-linejoin="round"/><circle cx="50" cy="84" r="9" fill="#fb8c00"/><rect x="42" y="6" width="16" height="12" rx="5" fill="#8d6e63"/>',
 butterfly:'<ellipse cx="30" cy="34" rx="24" ry="17" fill="#ba68c8" transform="rotate(-28 30 34)"/><ellipse cx="70" cy="34" rx="24" ry="17" fill="#ba68c8" transform="rotate(28 70 34)"/><ellipse cx="33" cy="66" rx="19" ry="14" fill="#f48fb1" transform="rotate(24 33 66)"/><ellipse cx="67" cy="66" rx="19" ry="14" fill="#f48fb1" transform="rotate(-24 67 66)"/><ellipse cx="50" cy="52" rx="7" ry="26" fill="#4a148c"/><path d="M46 28 Q36 12 26 12 M54 28 Q64 12 74 12" fill="none" stroke="#4a148c" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="36" r="6" fill="#fff59d"/><circle cx="68" cy="36" r="6" fill="#fff59d"/>',
 bear:'<circle cx="28" cy="28" r="15" fill="#8d6e63"/><circle cx="72" cy="28" r="15" fill="#8d6e63"/><circle cx="28" cy="28" r="7" fill="#d7ccc8"/><circle cx="72" cy="28" r="7" fill="#d7ccc8"/><circle cx="50" cy="54" r="34" fill="#a1887f"/><ellipse cx="50" cy="66" rx="17" ry="13" fill="#efebe9"/><circle cx="38" cy="48" r="4.5" fill="#263238"/><circle cx="62" cy="48" r="4.5" fill="#263238"/><ellipse cx="50" cy="61" rx="6" ry="4.5" fill="#263238"/><path d="M50 66 v5 M50 71 q-6 6-12 2 M50 71 q6 6 12 2" fill="none" stroke="#263238" stroke-width="4" stroke-linecap="round"/>',
 cake:'<rect x="16" y="56" width="68" height="32" rx="7" fill="#f48fb1"/><rect x="24" y="38" width="52" height="24" rx="7" fill="#fff8e1" stroke="#f2b705" stroke-width="4"/><path d="M16 64 q8 10 17 0 t17 0 t17 0 t17 0" fill="none" stroke="#ec407a" stroke-width="6"/><rect x="35" y="18" width="7" height="20" fill="#29b6f6"/><rect x="58" y="18" width="7" height="20" fill="#ab47bc"/><ellipse cx="38.5" cy="13" rx="5" ry="8" fill="#ffb300"/><ellipse cx="61.5" cy="13" rx="5" ry="8" fill="#ffb300"/>',
 rabbit:'<ellipse cx="36" cy="26" rx="10" ry="24" fill="#eceff1" stroke="#b0bec5" stroke-width="4" transform="rotate(-10 36 26)"/><ellipse cx="64" cy="26" rx="10" ry="24" fill="#eceff1" stroke="#b0bec5" stroke-width="4" transform="rotate(10 64 26)"/><ellipse cx="36" cy="28" rx="4.5" ry="15" fill="#f8bbd0" transform="rotate(-10 36 28)"/><ellipse cx="64" cy="28" rx="4.5" ry="15" fill="#f8bbd0" transform="rotate(10 64 28)"/><circle cx="50" cy="66" r="27" fill="#fff" stroke="#b0bec5" stroke-width="4"/><circle cx="41" cy="62" r="4" fill="#263238"/><circle cx="59" cy="62" r="4" fill="#263238"/><ellipse cx="50" cy="70" rx="5" ry="3.6" fill="#f48fb1"/><path d="M50 74 v5 M44 84 q6-4 12 0" fill="none" stroke="#90a4ae" stroke-width="4" stroke-linecap="round"/>',
 apple:'<path d="M50 34 q-6-14 8-22 q4 14-8 22Z" fill="#43a047"/><path d="M50 36 q-4-12-16-14 q-24-3-26 24 q-2 30 20 44 q10 6 22 0 q12 6 22 0 q22-14 20-44 q-2-27-26-24 q-12 2-16 14Z" fill="#e53935"/><path d="M30 48 q-6 14 4 28" fill="none" stroke="#ffcdd2" stroke-width="7" stroke-linecap="round"/>',
 lighthouse:'<path d="M38 92 L44 34 h12 L62 92Z" fill="#fff" stroke="#90a4ae" stroke-width="4"/><path d="M41 66 h18 l2 14 H39Z M43 42 h14 l1 12 H42Z" fill="#e53935"/><rect x="40" y="20" width="20" height="15" rx="3" fill="#fdd835" stroke="#8d6e63" stroke-width="4"/><path d="M36 20 h28 l-6-10 H42Z" fill="#37474f"/><path d="M62 26 L92 14 M62 30 L94 38 M38 26 L8 14 M38 30 L6 38" stroke="#ffee58" stroke-width="6" stroke-linecap="round"/>',
 bird:'<path d="M22 70 Q14 44 38 32 Q58 22 72 36 L90 42 L74 50 Q78 72 58 82 Q34 92 22 70Z" fill="#4fc3f7"/><ellipse cx="46" cy="62" rx="17" ry="12" fill="#e1f5fe" transform="rotate(-18 46 62)"/><circle cx="64" cy="40" r="4.5" fill="#263238"/><path d="M30 78 L16 92 M40 84 L34 96" stroke="#fb8c00" stroke-width="5" stroke-linecap="round"/>',
 wave:'<path d="M8 62 Q26 30 50 38 Q76 46 70 68 Q66 82 52 78 Q40 74 46 60" fill="none" stroke="#0288d1" stroke-width="11" stroke-linecap="round"/><path d="M6 88 q11-9 22 0 t22 0 t22 0 t22 0" fill="none" stroke="#29b6f6" stroke-width="8" stroke-linecap="round"/><circle cx="78" cy="26" r="7" fill="#b3e5fc"/><circle cx="90" cy="42" r="5" fill="#b3e5fc"/>',
 chick:'<circle cx="50" cy="58" r="32" fill="#fdd835"/><path d="M42 28 q2-14 12-16 q0 12-6 16 q10-8 18-4 q-6 10-16 10" fill="#fbc02d"/><circle cx="40" cy="54" r="4.5" fill="#263238"/><circle cx="60" cy="54" r="4.5" fill="#263238"/><path d="M43 64 h14 l-7 9Z" fill="#fb8c00"/><ellipse cx="30" cy="68" rx="9" ry="6" fill="#f48fb1" opacity=".75"/><ellipse cx="70" cy="68" rx="9" ry="6" fill="#f48fb1" opacity=".75"/>',
 sprout:'<path d="M50 92 V52" stroke="#43a047" stroke-width="8" stroke-linecap="round"/><path d="M50 56 Q24 56 18 28 Q48 30 50 56Z" fill="#66bb6a"/><path d="M50 48 Q50 20 78 14 Q80 44 50 48Z" fill="#43a047"/><path d="M22 94 h56" stroke="#8d6e63" stroke-width="8" stroke-linecap="round"/>'
,
 sheep:'<ellipse cx="50" cy="56" rx="34" ry="26" fill="#fff" stroke="#b0bec5" stroke-width="4"/><circle cx="30" cy="42" r="13" fill="#fff" stroke="#b0bec5" stroke-width="4"/><circle cx="52" cy="34" r="14" fill="#fff" stroke="#b0bec5" stroke-width="4"/><circle cx="72" cy="44" r="12" fill="#fff" stroke="#b0bec5" stroke-width="4"/><ellipse cx="78" cy="60" rx="13" ry="11" fill="#5d4037"/><circle cx="81" cy="57" r="2.6" fill="#fff"/><path d="M36 80 v10 M62 80 v10" stroke="#5d4037" stroke-width="6" stroke-linecap="round"/>',
 tree:'<polygon points="50,6 74,42 62,42 84,72 16,72 38,42 26,42" fill="#2e7d32"/><rect x="44" y="72" width="12" height="16" fill="#6d4c41"/><circle cx="42" cy="48" r="5" fill="#e53935"/><circle cx="60" cy="60" r="5" fill="#fdd835"/><circle cx="50" cy="34" r="5" fill="#29b6f6"/>',
 house:'<path d="M14 52 L50 20 L86 52" fill="none" stroke="#e53935" stroke-width="9" stroke-linecap="round"/><rect x="26" y="50" width="48" height="38" rx="4" fill="#fff8e1" stroke="#8d6e63" stroke-width="4"/><rect x="43" y="64" width="15" height="24" fill="#8d6e63"/><rect x="31" y="58" width="10" height="10" fill="#b3e5fc"/><rect x="61" y="58" width="10" height="10" fill="#b3e5fc"/>',
 flag:'<rect x="22" y="12" width="6" height="80" rx="3" fill="#6d4c41"/><path d="M28 14 h56 v34 H28Z" fill="#fff" stroke="#b0bec5" stroke-width="3"/><path d="M28 20 h56 M28 27 h56 M28 34 h56 M28 41 h56" stroke="#e53935" stroke-width="4"/><rect x="28" y="14" width="24" height="18" fill="#1e3a8a"/><circle cx="36" cy="20" r="2.4" fill="#fff"/><circle cx="45" cy="20" r="2.4" fill="#fff"/><circle cx="40" cy="27" r="2.4" fill="#fff"/>'
};
function iconSvg(name){return '<svg viewBox="0 0 100 100" aria-hidden="true">'+(ICONS[name]||ICONS.star)+'</svg>';}

if(typeof document!=='undefined'){
 const stage=document.getElementById('stage'),view2d=document.getElementById('view2d'),
 openView=document.getElementById('openView'),closedView=document.getElementById('closedView'),
 scene3d=document.getElementById('scene3d'),grid=document.getElementById('buttonGrid'),
 title=document.getElementById('songTitle'),state=document.getElementById('playState'),
 bar=document.getElementById('progressBar'),creditEl=document.getElementById('lyricLine'),toggle=document.getElementById('toggleFold'),
 hint=document.getElementById('hint');
 document.getElementById('coverBus').innerHTML=iconSvg('bus');
 let current=-1;const audio=new Audio();audio.preload='none';
 /* 열림/닫힘 두 상태만 있다. 중간 상태에 멈추지 않는다. */
 let fold='open',phase='idle';
 const buttons=SONGS.map((song,i)=>{
   const b=document.createElement('button');b.type='button';b.className='toy-btn';
   b.style.setProperty('--c',song.color);b.setAttribute('aria-label',song.title+' 버튼');
   b.innerHTML=iconSvg(song.icon)+'<small>'+song.label+'</small>';
   b.addEventListener('click',()=>press(i));grid.appendChild(b);return b;
 });
 function emitState(){window.dispatchEvent(new CustomEvent('toy:state',{detail:{current,fold,phase}}));}
 function applyFoldView(){
   openView.hidden=fold!=='open';
   closedView.hidden=fold!=='closed';
   stage.dataset.fold=fold;
   toggle.textContent=fold==='open'?'닫기':'열기';
   hint.textContent=fold==='open'?'아래로 쓸어내리면 닫혀요':'위로 쓸어올리면 열려요';
 }
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

 async function requestFold(target){
   if(phase!=='idle'||fold===target)return;
   phase='animating';toggle.disabled=true;emitState();
   if(target==='closed'&&current>=0){stopSound();finish();title.textContent='버튼을 눌러 노래를 들어요';creditEl.textContent='';}
   try{
     if(window.ToyScene&&window.ToyScene.ready){
       /* 전환 중에는 3D, 다 끝나면 2D 풀스크린으로 크로스페이드 */
       scene3d.hidden=false;
       requestAnimationFrame(()=>scene3d.classList.add('show'));
       await window.ToyScene.animateFold(target);
       fold=target;applyFoldView();
       scene3d.classList.remove('show');scene3d.classList.add('hide');
       await wait(reduced?60:300);
       scene3d.hidden=true;scene3d.classList.remove('hide');
     }else{
       /* WebGL/CDN 실패 폴백: 2D 자체를 CSS 애니메이션으로 접었다 편다 */
       const dir=target==='closed'?-1:1,half=reduced?90:340;
       await view2d.animate([
         {transform:'perspective(1100px) rotateX(0deg) scale(1)',opacity:1},
         {transform:'perspective(1100px) rotateX('+(dir*74)+'deg) scale(.9)',opacity:.35}
       ],{duration:half,easing:'ease-in',fill:'forwards'}).finished.catch(()=>{});
       fold=target;applyFoldView();
       await view2d.animate([
         {transform:'perspective(1100px) rotateX('+(-dir*74)+'deg) scale(.9)',opacity:.35},
         {transform:'perspective(1100px) rotateX(0deg) scale(1)',opacity:1}
       ],{duration:half,easing:'ease-out',fill:'forwards'}).finished.catch(()=>{});
       view2d.getAnimations().forEach(a=>a.cancel());
     }
   }finally{
     fold=target;applyFoldView();
     phase='idle';toggle.disabled=false;emitState();
   }
 }
 toggle.addEventListener('click',()=>requestFold(fold==='open'?'closed':'open'));

 /* 손 제스처: 아래로 쓸어내리면 닫히고, 위로 쓸어올리면 열린다.
    버튼 위에서 시작해 쓸어도 버튼이 눌리지 않게 클릭을 막는다. */
 let swipe=null,suppressClick=false;
 stage.addEventListener('pointerdown',e=>{
   swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
 });
 stage.addEventListener('pointermove',e=>{
   if(!swipe||e.pointerId!==swipe.id)return;
   const action=swipeAction(e.clientX-swipe.x,e.clientY-swipe.y);
   if(!action)return;
   swipe=null;suppressClick=true;
   setTimeout(()=>suppressClick=false,350);
   if(action==='close'&&fold==='open')requestFold('closed');
   if(action==='open'&&fold==='closed')requestFold('open');
 });
 const endSwipe=()=>{swipe=null;};
 stage.addEventListener('pointerup',endSwipe);
 stage.addEventListener('pointercancel',endSwipe);
 stage.addEventListener('click',e=>{
   if(suppressClick){e.preventDefault();e.stopPropagation();}
 },true);

 /* ---- 실제 녹음 재생: 외부 음원을 <audio>로 직접 재생한다(신스 없음) ---- */
 function stopSound(){audio.pause();audio.removeAttribute('src');audio.load();bar.style.width='0%';}
 function finish(){current=-1;buttons.forEach(b=>b.classList.remove('playing'));state.textContent='대기 중';bar.style.width='0%';emitState();}
 audio.addEventListener('waiting',()=>{if(current>=0)state.textContent='불러오는 중…';});
 audio.addEventListener('playing',()=>{if(current>=0)state.textContent='재생 중 · 다시 누르면 멈춰요';});
 audio.addEventListener('timeupdate',()=>{
   if(current>=0&&audio.duration>0)bar.style.width=(audio.currentTime/audio.duration*100)+'%';
 });
 audio.addEventListener('ended',()=>{if(current>=0){stopSound();finish();title.textContent='버튼을 눌러 노래를 들어요';creditEl.textContent='';}});
 audio.addEventListener('error',()=>{
   if(current>=0&&audio.getAttribute('src'))state.textContent='음원을 불러오지 못했어요 · 인터넷을 확인해요';
 });
 function play(i){
   stopSound();current=i;const song=SONGS[i];
   buttons.forEach((b,j)=>b.classList.toggle('playing',j===i));
   title.textContent='♪ '+song.title;
   creditEl.textContent=song.performer+' · '+song.license;
   state.textContent='불러오는 중…';emitState();
   audio.src=song.audio;
   const pr=audio.play();
   if(pr&&pr.catch)pr.catch(()=>{if(current===i)state.textContent='재생을 시작하지 못했어요 · 다시 눌러요';});
 }
 function press(i){
   if(fold!=='open'||phase!=='idle')return;
   buttons[i].classList.add('pressed');setTimeout(()=>buttons[i].classList.remove('pressed'),140);
   if(navigator.vibrate)try{navigator.vibrate(25);}catch(e){}
   const next=nextPlayback(current,i);
   if(next===-1){stopSound();finish();title.textContent='버튼을 눌러 노래를 들어요';creditEl.textContent='';}
   else play(next);
 }
 /* Three.js 씬(scene.js)이 쓰는 API. 씬이 없으면 위 CSS 폴백이 동작한다. */
 window.ToyPhone={
   SONGS,ICONS,iconSvg,press,requestFold,
   getState(){return{current,fold,phase,
     title:current>=0?SONGS[current].title:null,
     progress:current>=0&&audio.duration>0?Math.min(1,audio.currentTime/audio.duration):0};}
 };
 const creditsEl=document.getElementById('creditsList');
 if(creditsEl)creditsEl.innerHTML=SONGS.map(sg=>'<li><a href="'+sg.source+'" target="_blank" rel="noopener">'+sg.title+'</a> — '+sg.performer+' · '+sg.license+'</li>').join('');
 applyFoldView();emitState();
 const previewPlay=new URLSearchParams(location.search).get('play');
 if(previewPlay!==null){const idx=Number(previewPlay);if(SONGS[idx])setTimeout(()=>press(idx),400);}
}
if(typeof module!=='undefined'&&module.exports){module.exports={SONGS,swipeAction,nextPlayback,ICONS};}
