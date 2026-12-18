// 카드 그림: 프로그램으로 생성하는 상징 SVG (남색·금색 통일 화풍)
const MAJOR_SYMBOLS = [
 // 바보: 절벽과 태양, 개
 '<circle cx="78" cy="22" r="10" fill="#f2c94c"/><path d="M10 108 L52 58 L64 108 Z" fill="#3a4a7a"/><circle cx="56" cy="48" r="6" fill="#f4e3c1"/><path d="M50 54 L62 54 L58 76 L52 76 Z" fill="#c94f6d"/><path d="M66 92 q6-8 14-4 l4 8 l-14 2 Z" fill="#e8dcc3"/>',
 // 마법사: 무한대, 지팡이, 탁자
 '<path d="M32 30 q9-12 18 0 q9 12 18 0 q-9-12-18 0 q-9 12-18 0" fill="none" stroke="#f2c94c" stroke-width="3"/><circle cx="50" cy="52" r="7" fill="#f4e3c1"/><path d="M42 60 L58 60 L62 92 L38 92 Z" fill="#7a3a5a"/><line x1="62" y1="66" x2="78" y2="40" stroke="#f2c94c" stroke-width="4" stroke-linecap="round"/><rect x="22" y="96" width="56" height="6" rx="2" fill="#8a6a3a"/>',
 // 여사제: 달, 기둥, 베일
 '<rect x="16" y="20" width="11" height="84" fill="#2c3a66"/><rect x="73" y="20" width="11" height="84" fill="#e8dcc3"/><rect x="14" y="14" width="15" height="7" fill="#c9a24a"/><rect x="71" y="14" width="15" height="7" fill="#c9a24a"/><path d="M58 24 a13 13 0 1 0 5 22 a10 10 0 1 1-5-22" fill="#f2c94c"/><path d="M33 106 L50 54 L67 106 Z" fill="#4a5aa8"/><path d="M40 84 l3 5 5 1 -4 4 1 5 -5-3 -5 3 1-5 -4-4 5-1 Z M58 92 l2 4 4 1 -3 3 1 4 -4-2 -4 2 1-4 -3-3 4-1 Z" fill="#f2e3b8" opacity="0.8"/><circle cx="50" cy="46" r="7" fill="#f4e3c1"/><path d="M41 42 q9-8 18 0 l-2 6 q-7-4-14 0 Z" fill="#2c3a66"/>',
 // 여황제: 왕관, 밀밭, 하트 방패
 '<path d="M34 34 L42 20 L50 32 L58 20 L66 34 L64 44 L36 44 Z" fill="#f2c94c"/><circle cx="50" cy="56" r="8" fill="#f4e3c1"/><path d="M34 104 L42 66 L58 66 L66 104 Z" fill="#3f7a4a"/><path d="M18 108 q4-22 0-34 M82 108 q-4-22 0-34" stroke="#e0b84f" stroke-width="4" fill="none"/><path d="M50 84 c-8-8-16 2 0 12 c16-10 8-20 0-12" fill="#c94f6d"/>',
 // 황제: 왕좌, 숫양 머리, 보주
 '<rect x="28" y="26" width="44" height="70" rx="6" fill="#5a4a3a"/><path d="M34 36 L42 22 L50 34 L58 22 L66 36 L64 44 L36 44 Z" fill="#f2c94c"/><circle cx="50" cy="56" r="8" fill="#f4e3c1"/><path d="M43 62 q7 6 14 0 l-2 10 q-5 3-10 0 Z" fill="#e8dcc3"/><path d="M36 96 L42 70 L58 70 L64 96 Z" fill="#8a2f3a"/><circle cx="76" cy="70" r="8" fill="#f2c94c"/><path d="M72 62 l4-6 4 6 M76 56 l0-4" stroke="#f2c94c" stroke-width="3" fill="none"/><g fill="none" stroke="#e8dcc3" stroke-width="3.5"><path d="M22 34 q-9 2-7 11 q2 7 9 5 q-6-2-5-8 q1-5 6-4"/><path d="M78 34 q9 2 7 11 q-2 7-9 5 q6-2 5-8 q-1-5-6-4"/></g>',
 // 교황: 삼중 왕관, 열쇠, 기둥
 '<path d="M38 40 L50 16 L62 40 Z" fill="#e8dcc3"/><rect x="36" y="40" width="28" height="7" fill="#f2c94c"/><rect x="38" y="50" width="24" height="6" fill="#f2c94c"/><circle cx="50" cy="66" r="7" fill="#f4e3c1"/><path d="M36 106 L42 76 L58 76 L64 106 Z" fill="#8a2f3a"/><circle cx="24" cy="92" r="5" fill="none" stroke="#f2c94c" stroke-width="3"/><line x1="28" y1="96" x2="38" y2="106" stroke="#f2c94c" stroke-width="3"/><circle cx="76" cy="92" r="5" fill="none" stroke="#f2c94c" stroke-width="3"/><line x1="72" y1="96" x2="62" y2="106" stroke="#f2c94c" stroke-width="3"/>',
 // 연인: 두 사람, 천사, 태양
 '<circle cx="50" cy="18" r="9" fill="#f2c94c"/><ellipse cx="50" cy="34" rx="9" ry="3.5" fill="none" stroke="#f2e3b8" stroke-width="2.5"/><path d="M40 44 q-18-16-28-12 q6 14 20 18 Z" fill="#e8dcc3"/><path d="M60 44 q18-16 28-12 q-6 14-20 18 Z" fill="#e8dcc3"/><circle cx="50" cy="44" r="6" fill="#f4e3c1"/><circle cx="36" cy="68" r="7" fill="#f4e3c1"/><circle cx="64" cy="68" r="7" fill="#e8c39a"/><path d="M28 106 L32 78 L42 78 L44 106 Z" fill="#3f7a4a"/><path d="M56 106 L58 78 L68 78 L72 106 Z" fill="#c94f6d"/><path d="M50 86 c-7-7-14 2 0 11 c14-9 7-18 0-11" fill="#e05a7a"/>',
 // 전차: 전차, 별 지붕, 두 스핑크스
 '<path d="M24 50 q26-24 52 0 l-5 9 l-42 0 Z" fill="#2c3a66"/><path d="M38 36 l2 5 5 1 -4 3 1 5 -4-3 -4 3 1-5 -4-3 5-1 Z M62 32 l2 5 5 1 -4 3 1 5 -4-3 -4 3 1-5 -4-3 5-1 Z" fill="#f2c94c"/><line x1="30" y1="58" x2="30" y2="72" stroke="#c9a24a" stroke-width="3.5"/><line x1="70" y1="58" x2="70" y2="72" stroke="#c9a24a" stroke-width="3.5"/><circle cx="50" cy="62" r="7" fill="#f4e3c1"/><path d="M42 72 L58 72 L60 84 L40 84 Z" fill="#7a3a5a"/><rect x="30" y="84" width="40" height="10" rx="3" fill="#7a5a2a"/><circle cx="38" cy="100" r="8" fill="none" stroke="#f2c94c" stroke-width="4"/><circle cx="62" cy="100" r="8" fill="none" stroke="#f2c94c" stroke-width="4"/><path d="M44 74 L24 92 M56 74 L76 92" stroke="#e8dcc3" stroke-width="2.5"/><g><circle cx="18" cy="94" r="8" fill="#e8dcc3"/><path d="M12 88 l-2-7 7 4 M24 88 l2-7 -7 4" fill="#e8dcc3"/><circle cx="15" cy="93" r="1.6" fill="#333"/><circle cx="21" cy="93" r="1.6" fill="#333"/></g><g><circle cx="82" cy="94" r="8" fill="#4a4a5a"/><path d="M76 88 l-2-7 7 4 M88 88 l2-7 -7 4" fill="#4a4a5a"/><circle cx="79" cy="93" r="1.6" fill="#f2e3b8"/><circle cx="85" cy="93" r="1.6" fill="#f2e3b8"/></g>',
 // 힘: 사자와 여인, 무한대
 '<path d="M34 24 q8-10 16 0 q8 10 16 0 q-8-10-16 0 q-8 10-16 0" fill="none" stroke="#f2c94c" stroke-width="3"/><circle cx="38" cy="48" r="7" fill="#f4e3c1"/><path d="M28 100 L34 58 L46 58 L50 100 Z" fill="#e8dcc3"/><circle cx="68" cy="74" r="16" fill="#d98a3f"/><circle cx="68" cy="74" r="10" fill="#f0b26a"/><circle cx="64" cy="71" r="2" fill="#333"/><circle cx="72" cy="71" r="2" fill="#333"/><path d="M52 96 q16 8 32 0 l-2 10 l-28 0 Z" fill="#d98a3f"/>',
 // 은둔자: 등불, 지팡이, 산
 '<path d="M8 108 L38 66 L58 92 L72 72 L92 108 Z" fill="#2c3a66"/><circle cx="50" cy="42" r="7" fill="#f4e3c1"/><path d="M40 100 L44 52 L58 52 L62 100 Z" fill="#5a5a6e"/><rect x="64" y="44" width="14" height="18" rx="3" fill="#f2c94c"/><circle cx="71" cy="53" r="5" fill="#fff3c4"/><line x1="36" y1="56" x2="32" y2="100" stroke="#8a6a3a" stroke-width="4" stroke-linecap="round"/>',
 // 운명의 수레바퀴
 '<circle cx="50" cy="60" r="34" fill="none" stroke="#f2c94c" stroke-width="5"/><circle cx="50" cy="60" r="18" fill="none" stroke="#c94f6d" stroke-width="4"/><path d="M50 26 L50 94 M16 60 L84 60 M26 36 L74 84 M74 36 L26 84" stroke="#e8dcc3" stroke-width="3"/><circle cx="50" cy="60" r="6" fill="#f2c94c"/><path d="M20 20 l3 7 7 1 -5 5 1 7 -6-3 -6 3 1-7 -5-5 7-1 Z" fill="#f2c94c"/><path d="M80 14 l2 6 6 1 -4 4 1 6 -5-3 -5 3 1-6 -4-4 6-1 Z" fill="#e8dcc3"/>',
 // 정의: 저울과 검
 '<line x1="50" y1="18" x2="50" y2="86" stroke="#f2c94c" stroke-width="4"/><line x1="22" y1="30" x2="78" y2="30" stroke="#f2c94c" stroke-width="4"/><path d="M22 30 L12 52 L32 52 Z" fill="none" stroke="#e8dcc3" stroke-width="3"/><path d="M78 30 L68 52 L88 52 Z" fill="none" stroke="#e8dcc3" stroke-width="3"/><path d="M10 52 a12 6 0 0 0 24 0 Z" fill="#c94f6d"/><path d="M66 52 a12 6 0 0 0 24 0 Z" fill="#4a5aa8"/><path d="M50 86 L44 106 L56 106 Z" fill="#b8c4d4"/><circle cx="50" cy="14" r="5" fill="#f2c94c"/>',
 // 매달린 사람
 '<rect x="16" y="16" width="68" height="7" fill="#8a6a3a"/><line x1="50" y1="23" x2="50" y2="44" stroke="#e8dcc3" stroke-width="4"/><path d="M50 44 L38 66 M50 44 L64 60" stroke="#4a5aa8" stroke-width="7" stroke-linecap="round"/><path d="M42 66 L58 66 L56 88 L44 88 Z" fill="#3f7a4a"/><circle cx="50" cy="98" r="8" fill="#f4e3c1"/><circle cx="50" cy="98" r="13" fill="none" stroke="#f2c94c" stroke-width="3" opacity="0.8"/>',
 // 죽음: 해골 기사, 깃발, 해돋이
 '<circle cx="80" cy="92" r="12" fill="#f2c94c"/><path d="M8 108 L92 108 L92 96 L8 96 Z" fill="#2c3a66"/><circle cx="42" cy="40" r="11" fill="#e8dcc3"/><circle cx="38" cy="38" r="3" fill="#222"/><circle cx="46" cy="38" r="3" fill="#222"/><path d="M34 52 L52 52 L58 92 L30 92 Z" fill="#3a3a4a"/><line x1="62" y1="18" x2="62" y2="92" stroke="#8a6a3a" stroke-width="4"/><path d="M62 18 L88 26 L62 38 Z" fill="#22222e"/><path d="M70 24 c-4-4-9 1 0 7 c9-6 4-11 0-7" fill="#e8dcc3"/>',
 // 절제: 천사, 두 잔
 '<path d="M22 40 q-12-18 4-26 q2 14 8 20 Z" fill="#e8dcc3"/><path d="M78 40 q12-18-4-26 q-2 14-8 20 Z" fill="#e8dcc3"/><circle cx="50" cy="34" r="8" fill="#f4e3c1"/><path d="M38 104 L44 46 L56 46 L62 104 Z" fill="#4a5aa8"/><path d="M26 62 h14 l-3 12 h-8 Z" fill="#f2c94c"/><path d="M60 78 h14 l-3 12 h-8 Z" fill="#f2c94c"/><path d="M40 68 q14 4 24 12" stroke="#7ec8e3" stroke-width="3" fill="none"/><circle cx="50" cy="16" r="5" fill="#f2c94c"/>',
 // 악마: 뿔, 날개, 사슬
 '<path d="M34 34 q-10-16-18-14 q4 14 12 20 Z" fill="#5a2a3a"/><path d="M66 34 q10-16 18-14 q-4 14-12 20 Z" fill="#5a2a3a"/><path d="M38 30 q-4-12-12-14 M62 30 q4-12 12-14" stroke="#e8dcc3" stroke-width="4" fill="none"/><circle cx="50" cy="42" r="11" fill="#8a3a4a"/><circle cx="46" cy="40" r="2" fill="#f2c94c"/><circle cx="54" cy="40" r="2" fill="#f2c94c"/><path d="M38 92 L44 56 L56 56 L62 92 Z" fill="#4a2a3a"/><path d="M28 100 q22 12 44 0" stroke="#b8c4d4" stroke-width="4" fill="none" stroke-dasharray="6 4"/>',
 // 탑: 번개, 무너지는 탑
 '<path d="M62 8 L44 38 L56 38 L40 66 L68 32 L54 32 Z" fill="#f2c94c"/><path d="M36 108 L40 44 L64 44 L68 108 Z" fill="#5a5a6e"/><path d="M36 44 l8-10 6 8 6-10 8 12 Z" fill="#8a2f3a"/><rect x="46" y="60" width="10" height="14" fill="#f2c94c"/><circle cx="26" cy="66" r="6" fill="#f4e3c1"/><circle cx="78" cy="78" r="6" fill="#e8c39a"/><path d="M18 108 l10-14 8 14 Z M66 108 l10-12 8 12 Z" fill="#3a3a4a"/>',
 // 별: 큰 별, 물 붓는 여인
 '<path d="M50 8 l5 14 15 1 -12 9 4 15 -12-9 -12 9 4-15 -12-9 15-1 Z" fill="#f2c94c"/><circle cx="20" cy="36" r="3" fill="#e8dcc3"/><circle cx="82" cy="32" r="3" fill="#e8dcc3"/><circle cx="16" cy="56" r="2.4" fill="#e8dcc3"/><circle cx="86" cy="54" r="2.4" fill="#e8dcc3"/><circle cx="44" cy="64" r="7" fill="#f4e3c1"/><path d="M44 58 q-8 4-7 14 l6-4 Z" fill="#3a2a1a"/><path d="M36 102 q2-24 12-30 l7 12 q10 4 13 18 Z" fill="#4a7ab8"/><path d="M54 78 q12 0 16 10" stroke="#f4e3c1" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M68 84 h11 l-3 11 h-6 Z" fill="#c9a24a"/><path d="M74 95 q1 8-3 13" stroke="#7ec8e3" stroke-width="3.5" fill="none"/><path d="M22 88 h10 l-3 10 h-5 Z" fill="#c9a24a"/><path d="M26 98 q0 6-3 9" stroke="#7ec8e3" stroke-width="3" fill="none"/><path d="M8 110 q21-8 42 0 q21 8 42 0 l0 5 l-84 0 Z" fill="#2c5a8a"/>',
 // 달: 달, 두 탑, 개와 늑대, 가재
 '<path d="M62 12 a23 23 0 1 0 9 38 a18 18 0 1 1-9-38" fill="#f2c94c"/><rect x="11" y="42" width="13" height="54" fill="#3a4a7a"/><rect x="76" y="42" width="13" height="54" fill="#3a4a7a"/><path d="M11 42 l6-8 7 8 M76 42 l6-8 7 8" fill="#2c3a66"/><rect x="15" y="56" width="5" height="8" fill="#f2c94c"/><rect x="80" y="56" width="5" height="8" fill="#f2c94c"/><path d="M42 112 L48 84 L54 84 L60 112 Z" fill="#232c52"/><g fill="#e8dcc3"><path d="M18 100 q0-12 9-15 l3-7 4 6 q8 1 9 9 l-3 7 Z"/><circle cx="38" cy="82" r="1.8" fill="#333"/></g><g fill="#8a8aa0"><path d="M82 100 q0-12-9-15 l-3-7-4 6 q-8 1-9 9 l3 7 Z"/><circle cx="62" cy="82" r="1.8" fill="#222"/></g><path d="M34 112 q16-7 32 0" stroke="#7ec8e3" stroke-width="4" fill="none"/><g stroke="#c94f6d" stroke-width="3" fill="none"><path d="M44 104 q-7-6-12-3 M56 104 q7-6 12-3"/></g><ellipse cx="50" cy="106" rx="7" ry="5" fill="#c94f6d"/>',
 // 태양: 태양, 해바라기, 아이
 '<circle cx="50" cy="40" r="20" fill="#f2c94c"/><g stroke="#e07a3f" stroke-width="4" stroke-linecap="round"><line x1="50" y1="8" x2="50" y2="16"/><line x1="50" y1="64" x2="50" y2="72"/><line x1="18" y1="40" x2="26" y2="40"/><line x1="74" y1="40" x2="82" y2="40"/><line x1="27" y1="17" x2="33" y2="23"/><line x1="67" y1="57" x2="73" y2="63"/><line x1="73" y1="17" x2="67" y2="23"/><line x1="33" y1="57" x2="27" y2="63"/></g><circle cx="43" cy="37" r="2.5" fill="#8a5a1a"/><circle cx="57" cy="37" r="2.5" fill="#8a5a1a"/><path d="M42 46 q8 6 16 0" stroke="#8a5a1a" stroke-width="3" fill="none"/><circle cx="20" cy="88" r="8" fill="#e0b84f"/><circle cx="80" cy="88" r="8" fill="#e0b84f"/><path d="M20 96 L20 110 M80 96 L80 110" stroke="#3f7a4a" stroke-width="4"/><circle cx="50" cy="88" r="7" fill="#f4e3c1"/><path d="M42 108 L46 96 L54 96 L58 108 Z" fill="#e05a7a"/>',
 // 심판: 천사 나팔, 깨어나는 사람들
 '<path d="M38 40 q-20-8-24-26 q14 2 24 14 Z" fill="#e8dcc3"/><path d="M62 40 q20-8 24-26 q-14 2-24 14 Z" fill="#e8dcc3"/><circle cx="50" cy="32" r="8" fill="#f4e3c1"/><ellipse cx="50" cy="21" rx="8" ry="3" fill="none" stroke="#f2c94c" stroke-width="2.5"/><path d="M42 62 L46 42 L56 42 L60 62 Z" fill="#4a5aa8"/><path d="M56 46 L78 56 L78 66 L56 54 Z" fill="#f2c94c"/><path d="M78 56 l8-3 0 16 -8-3 Z" fill="#e0b84f"/><path d="M66 60 l0 16 l12-5 -12-6" fill="#e8dcc3"/><path d="M12 110 L28 84 L42 110 Z M58 110 L72 84 L88 110 Z" fill="#5a5a6e"/><circle cx="28" cy="78" r="6" fill="#f4e3c1"/><circle cx="72" cy="78" r="6" fill="#e8c39a"/><path d="M28 86 L18 72 M28 86 L38 72 M72 86 L62 72 M72 86 L82 72" stroke="#f4e3c1" stroke-width="4" stroke-linecap="round"/><path d="M40 110 L50 88 L60 110 Z" fill="#7a3a5a"/><circle cx="50" cy="82" r="6" fill="#f4e3c1"/><path d="M50 90 L41 76 M50 90 L59 76" stroke="#f4e3c1" stroke-width="4" stroke-linecap="round"/>',
 // 세계: 월계관, 춤추는 인물, 네 모서리
 '<ellipse cx="50" cy="58" rx="30" ry="44" fill="none" stroke="#7ab648" stroke-width="7" stroke-dasharray="10 6"/><circle cx="50" cy="40" r="7" fill="#f4e3c1"/><path d="M50 48 q-12 14-6 30 M50 48 q14 10 10 26" stroke="#c94f6d" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M38 56 q-14-6-18-18 M62 54 q14-8 16-20" stroke="#f4e3c1" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="14" cy="16" r="5" fill="#f2c94c"/><circle cx="86" cy="16" r="5" fill="#7ec8e3"/><circle cx="14" cy="104" r="5" fill="#e07a3f"/><circle cx="86" cy="104" r="5" fill="#7ab648"/>',
];

function suitIcon(suit, x, y, s, color){
  const t=`translate(${x} ${y}) scale(${s})`;
  if(suit==='wands') return `<g transform="${t}"><path d="M0 15 L3 -14" stroke="${color}" stroke-width="6.5" stroke-linecap="round"/><path d="M2 -9 q12-8 15 1 q-9 6-15-1 M1 1 q-12-5-15 4 q9 4 15-4" fill="#7ab648"/><circle cx="3" cy="-17" r="4.5" fill="#f2c94c"/></g>`;
  if(suit==='cups') return `<g transform="${t}"><path d="M-11 -12 h22 q0 14-11 16 q-11-2-11-16" fill="${color}"/><rect x="-2" y="4" width="4" height="8" fill="${color}"/><rect x="-9" y="12" width="18" height="4" rx="2" fill="${color}"/><ellipse cx="0" cy="-12" rx="11" ry="3" fill="#bfe3f5"/></g>`;
  if(suit==='swords') return `<g transform="${t}"><path d="M0 -18 L4 -6 L2 8 L-2 8 L-4 -6 Z" fill="${color}"/><rect x="-9" y="8" width="18" height="4" rx="2" fill="#f2c94c"/><rect x="-2" y="12" width="4" height="6" fill="#8a6a3a"/><circle cx="0" cy="20" r="3" fill="#f2c94c"/></g>`;
  return `<g transform="${t}"><circle r="14" fill="none" stroke="${color}" stroke-width="4"/><path d="M0 -10 L9 6 L-9 6 Z M0 10 L-9 -6 L9 -6 Z" fill="none" stroke="#f2c94c" stroke-width="2.5"/></g>`;
}

const PIP_POS = {
 1:[[50,58]],2:[[50,34],[50,82]],3:[[50,28],[28,72],[72,72]],
 4:[[30,34],[70,34],[30,82],[70,82]],5:[[28,30],[72,30],[50,58],[28,86],[72,86]],
 6:[[30,28],[70,28],[30,58],[70,58],[30,88],[70,88]],
 7:[[30,24],[70,24],[50,44],[30,64],[70,64],[30,92],[70,92]],
 8:[[30,22],[70,22],[30,46],[70,46],[30,70],[70,70],[30,94],[70,94]],
 9:[[28,22],[72,22],[28,46],[72,46],[50,60],[28,78],[72,78],[28,98],[72,98]],
 10:[[28,20],[72,20],[50,34],[28,50],[72,50],[28,70],[72,70],[50,84],[28,98],[72,98]],
};

let artSeq = 0;
function cardArt(card){
  let inner='';
  if(card.arcana==='major'){
    inner = MAJOR_SYMBOLS[card.num]||'';
  } else if(card.rank<=10){
    const s = card.rank===1 ? (card.suit==='wands'||card.suit==='swords' ? 1.7 : 1.5)
            : card.rank>=8 ? 0.62 : 0.72;
    inner = PIP_POS[card.rank].map(p=>suitIcon(card.suit,p[0],p[1],s,card.color)).join('');
    if(card.rank===1) inner += '<circle cx="50" cy="58" r="34" fill="none" stroke="#f2c94c" stroke-width="2" opacity="0.55"/>';
  } else {
    const court = card.rank-11; // 0 page 1 knight 2 queen 3 king
    const robe=['#4a7ab8','#8a2f3a','#7a3a5a','#3a4a8a'][court];
    // 등급마다 실루엣을 다르게: 페이지 깃털 모자+두루마리, 나이트 투구 깃+말머리,
    // 퀸 베일+꽃, 킹 수염+십자 왕관
    const head = [
      '<path d="M35 36 q15-17 30 0 l-5 7 l-20 0 Z" fill="#f2c94c"/><path d="M62 24 q10-10 16-8 q-3 10-12 13 Z" fill="#e05a7a"/>',
      '<path d="M36 40 a14 14 0 0 1 28 0 l0 5 l-28 0 Z" fill="#b8c4d4"/><path d="M50 26 q2-13 13-16 q-1 12-9 17 Z" fill="#c94f6d"/><rect x="36" y="40" width="28" height="5" fill="#8a97a8"/>',
      '<path d="M33 34 L41 17 L50 30 L59 17 L67 34 L65 42 L35 42 Z" fill="#f2c94c"/><circle cx="41" cy="30" r="2.6" fill="#e05a7a"/><circle cx="59" cy="30" r="2.6" fill="#7ec8e3"/><path d="M38 44 q-5 22 1 38 l6 0 q-4-20-1-36 Z M62 44 q5 22-1 38 l-6 0 q4-20 1-36 Z" fill="#e8dcc3" opacity="0.85"/>',
      '<path d="M32 34 L40 14 L50 28 L60 14 L68 34 L66 42 L34 42 Z" fill="#f2c94c"/><path d="M50 26 l0 11 M44.5 31.5 l11 0" stroke="#8a2f3a" stroke-width="3.5" stroke-linecap="round"/>',
    ][court];
    const extra = [
      '<rect x="16" y="78" width="15" height="20" rx="3" fill="#e8dcc3" transform="rotate(-12 23 88)"/><path d="M19 84 l10-2 M20 90 l10-2" stroke="#8a6a3a" stroke-width="2"/>',
      '<g><path d="M8 108 L14 84 L26 78 L34 88 L30 108 Z" fill="#8a8aa0"/><path d="M14 84 l-3-10 9 5 M26 78 l2-9 6 8" fill="#6a6a7e"/><circle cx="24" cy="88" r="2.2" fill="#222"/><path d="M30 96 q6 2 4 8" stroke="#5a5a6e" stroke-width="3" fill="none"/></g>',
      '<g><circle cx="23" cy="86" r="5" fill="#e05a7a"/><circle cx="17" cy="92" r="4" fill="#f2c94c"/><circle cx="29" cy="93" r="4" fill="#e8dcc3"/><path d="M23 91 q0 10-3 17" stroke="#3f7a4a" stroke-width="3.5" fill="none"/></g>',
      '<path d="M41 56 q9 8 18 0 l-3 15 q-6 4-12 0 Z" fill="#e8dcc3"/>',
    ][court];
    inner = `
      ${head}
      <circle cx="50" cy="52" r="9" fill="#f4e3c1"/>
      <path d="M32 108 L40 64 L60 64 L68 108 Z" fill="${robe}"/>
      <path d="M40 64 L60 64 L57 78 L43 78 Z" fill="#f2c94c" opacity="0.75"/>
      ${extra}
      ${suitIcon(card.suit,77,74,1.0,card.color)}`;
  }
  const label = card.arcana==='major' ? roman(card.num) : card.rankName;
  // 같은 카드가 한 화면에 여러 번 나와도 그라데이션 참조가 섞이지 않게 인스턴스마다 고유 ID
  const gid = `bg-${card.id}-${++artSeq}`;
  const lw = label.length*7+12;
  return `<svg viewBox="0 0 100 140" role="img" aria-label="${card.name}">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#232c52"/><stop offset="1" stop-color="#141a36"/>
    </linearGradient></defs>
    <rect x="2" y="2" width="96" height="136" rx="9" fill="url(#${gid})" stroke="#c9a24a" stroke-width="2.5"/>
    <rect x="7" y="7" width="86" height="126" rx="6" fill="none" stroke="#c9a24a" stroke-width="1" opacity="0.6"/>
    <g fill="#f2e3b8" opacity="0.85"><circle cx="16" cy="18" r="1.6"/><circle cx="84" cy="24" r="1.6"/><circle cx="78" cy="14" r="1.2"/><circle cx="22" cy="30" r="1.2"/></g>
    <g transform="translate(0 4)">${inner}</g>
    <text x="50" y="128" text-anchor="middle" font-size="10.5" font-weight="700" fill="#f2e3b8" font-family="serif">${card.name}</text>
    <rect x="${50-lw/2}" y="6" width="${lw}" height="14" rx="7" fill="#141a36" opacity="0.62"/>
    <text x="50" y="16.5" text-anchor="middle" font-size="9" font-weight="700" fill="#e8c56a" font-family="serif">${label}</text>
  </svg>`;
}
function roman(n){if(n===0)return '0';const t=[[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];let s='';for(const[v,r]of t){while(n>=v){s+=r;n-=v;}}return s;}
function cardBack(){
  return `<svg viewBox="0 0 100 140" role="img" aria-label="카드 뒷면">
    <rect x="2" y="2" width="96" height="136" rx="9" fill="#1b2347" stroke="#c9a24a" stroke-width="2.5"/>
    <rect x="8" y="8" width="84" height="124" rx="6" fill="none" stroke="#c9a24a" stroke-width="1.2"/>
    <circle cx="50" cy="62" r="24" fill="none" stroke="#c9a24a" stroke-width="2"/>
    <circle cx="50" cy="62" r="17" fill="none" stroke="#8a6fd8" stroke-width="1.5"/>
    <path d="M50 42 l4.5 13 13.5.5 -10.5 8.5 3.5 13 -11-7.5 -11 7.5 3.5-13 -10.5-8.5 13.5-.5 Z" fill="#f2c94c"/>
    <path d="M50 96 a9 9 0 1 0 4 16 a7 7 0 1 1-4-16" fill="#e8dcc3"/>
    <g fill="#f2e3b8"><circle cx="20" cy="24" r="1.8"/><circle cx="80" cy="24" r="1.8"/><circle cx="20" cy="116" r="1.8"/><circle cx="80" cy="116" r="1.8"/></g>
  </svg>`;
}
if (typeof module!=='undefined') module.exports={cardArt,cardBack,MAJOR_SYMBOLS};
