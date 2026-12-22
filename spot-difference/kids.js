(function(root){
'use strict';
// Kids mode scenes: cute flat-illustration character activity pictures drawn
// as vector shapes (one consistent style across all 20 stages). A difference
// is a real scene element toggled between the two boards -- an element added,
// an element removed, or an element recoloured -- so there is no patch edge
// at all. Difficulty rises with the stage number in five bands of four:
// added/removed elements shrink and blend toward the background, and colour
// changes get closer to the original colour, so later stages take a longer
// look while staying findable side by side. Each difference also carries a
// strength factor k (default 1) tuned from rasterised pixel measurements
// (tests/measure-kids.py) so every stage's median visibility is lower than
// the stage before it, not just every band's.
const W=800,H=600;
function C(id,x,y,s,species,shirt,prop,flip){return{id,kind:'char',x,y,s,species,shirt,prop:prop||null,flip:flip?-1:1};}
function P(id,type,x,y,s,color){return{id,kind:'prop',type,x,y,s:s||1,color:color||'#ff8fab'};}
function B(type,sky,ground,extra){return{type,sky,ground,extra:extra||''};}

const FUR={rabbit:'#ffffff',bear:'#b07d4f',cat:'#f4a259',dog:'#e8c39e',pig:'#ffb3c6',
panda:'#ffffff',chick:'#ffd93d',frog:'#7bc96f',elephant:'#a8b8d8',penguin:'#3b4a6b',
fox:'#f4842c',monkey:'#a9744f',owl:'#9b7ec8',koala:'#b8c0cc',lion:'#f2b950',mouse:'#c9ced6'};

function ears(sp,fur){
  switch(sp){
    case 'rabbit':return `<ellipse cx="-20" cy="-118" rx="11" ry="38" fill="${fur}"/><ellipse cx="20" cy="-118" rx="11" ry="38" fill="${fur}"/><ellipse cx="-20" cy="-116" rx="5" ry="26" fill="#ffb3c6"/><ellipse cx="20" cy="-116" rx="5" ry="26" fill="#ffb3c6"/>`;
    case 'cat':case 'fox':case 'pig':return `<path d="M-34 -78 L-40 -112 L-10 -92 Z" fill="${fur}"/><path d="M34 -78 L40 -112 L10 -92 Z" fill="${fur}"/><path d="M-31 -86 L-34 -102 L-17 -91 Z" fill="#ffb3c6"/><path d="M31 -86 L34 -102 L17 -91 Z" fill="#ffb3c6"/>`;
    case 'dog':return `<ellipse cx="-42" cy="-70" rx="13" ry="30" fill="#b07d4f" transform="rotate(14 -42 -70)"/><ellipse cx="42" cy="-70" rx="13" ry="30" fill="#b07d4f" transform="rotate(-14 42 -70)"/>`;
    case 'panda':return `<circle cx="-34" cy="-92" r="17" fill="#333"/><circle cx="34" cy="-92" r="17" fill="#333"/>`;
    case 'elephant':return `<ellipse cx="-46" cy="-66" rx="20" ry="28" fill="${fur}"/><ellipse cx="46" cy="-66" rx="20" ry="28" fill="${fur}"/><ellipse cx="-46" cy="-66" rx="11" ry="18" fill="#d7e0f2"/><ellipse cx="46" cy="-66" rx="11" ry="18" fill="#d7e0f2"/>`;
    case 'lion':return `<circle cx="0" cy="-66" r="56" fill="#e07b2a"/>`;
    case 'chick':return `<path d="M-6 -104 Q0 -124 8 -106 M4 -105 Q14 -120 16 -102" stroke="#f0a500" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    case 'frog':return `<circle cx="-22" cy="-102" r="13" fill="${fur}"/><circle cx="22" cy="-102" r="13" fill="${fur}"/>`;
    case 'owl':return `<path d="M-36 -88 L-30 -112 L-12 -96 Z" fill="${fur}"/><path d="M36 -88 L30 -112 L12 -96 Z" fill="${fur}"/>`;
    case 'penguin':return '';
    default:return `<circle cx="-34" cy="-90" r="16" fill="${fur}"/><circle cx="34" cy="-90" r="16" fill="${fur}"/><circle cx="-34" cy="-90" r="8" fill="#ffd9c4"/><circle cx="34" cy="-90" r="8" fill="#ffd9c4"/>`;
  }
}
function face(sp,fur){
  let s='';
  if(sp==='panda')s+=`<ellipse cx="-17" cy="-70" rx="11" ry="14" fill="#333" transform="rotate(-18 -17 -70)"/><ellipse cx="17" cy="-70" rx="11" ry="14" fill="#333" transform="rotate(18 17 -70)"/>`;
  if(sp==='penguin')s+=`<ellipse cx="0" cy="-64" rx="34" ry="36" fill="#ffffff"/>`;
  if(sp==='monkey')s+=`<ellipse cx="0" cy="-62" rx="33" ry="34" fill="#f2d5b8"/>`;
  if(sp==='owl')s+=`<circle cx="-17" cy="-70" r="15" fill="#fff"/><circle cx="17" cy="-70" r="15" fill="#fff"/>`;
  const ey=sp==='frog'?-102:-70;
  s+=`<circle cx="-17" cy="${ey}" r="5.5" fill="#2b2118"/><circle cx="17" cy="${ey}" r="5.5" fill="#2b2118"/>`;
  s+=`<circle cx="-15" cy="${ey-2}" r="1.8" fill="#fff"/><circle cx="19" cy="${ey-2}" r="1.8" fill="#fff"/>`;
  s+=`<ellipse cx="-30" cy="-52" rx="8" ry="5" fill="#ffb3c6" opacity=".85"/><ellipse cx="30" cy="-52" rx="8" ry="5" fill="#ffb3c6" opacity=".85"/>`;
  if(sp==='pig')s+=`<ellipse cx="0" cy="-54" rx="13" ry="9" fill="#ff8fab"/><circle cx="-4.5" cy="-54" r="2.4" fill="#d14d72"/><circle cx="4.5" cy="-54" r="2.4" fill="#d14d72"/>`;
  else if(sp==='chick'||sp==='owl'||sp==='penguin')s+=`<path d="M-8 -56 L8 -56 L0 -44 Z" fill="#f4842c"/>`;
  else if(sp==='elephant')s+=`<path d="M0 -58 Q-4 -30 6 -22" stroke="${fur}" stroke-width="15" fill="none" stroke-linecap="round"/>`;
  else if(sp==='frog')s+=`<path d="M-16 -48 Q0 -36 16 -48" stroke="#2f6b2f" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  else s+=`<ellipse cx="0" cy="-56" rx="17" ry="12" fill="#fff4e6"/><ellipse cx="0" cy="-60" rx="6" ry="4.5" fill="#5b3a29"/><path d="M0 -56 Q0 -48 -8 -47 M0 -56 Q0 -48 8 -47" stroke="#5b3a29" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  return s;
}
function heldProp(prop){
  if(!prop)return '';
  const g={
    balloon:`<path d="M52 -58 Q66 -92 60 -118" stroke="#888" stroke-width="2.5" fill="none"/><ellipse cx="60" cy="-142" rx="24" ry="29" fill="#ff5d8f"/><ellipse cx="51" cy="-152" rx="7" ry="11" fill="#ffc2d4"/>`,
    icecream:`<path d="M44 -66 L62 -66 L53 -38 Z" fill="#e0a458"/><circle cx="53" cy="-74" r="14" fill="#ff8fab"/><circle cx="53" cy="-88" r="4" fill="#d90429"/>`,
    book:`<rect x="34" y="-72" width="36" height="28" rx="4" fill="#4cc9f0" transform="rotate(-8 52 -58)"/><rect x="49" y="-72" width="4" height="28" fill="#fff" transform="rotate(-8 52 -58)"/>`,
    flower:`<path d="M50 -44 L58 -78" stroke="#3d9b4f" stroke-width="4" stroke-linecap="round"/><g fill="#ff8fab"><circle cx="58" cy="-92" r="9"/><circle cx="46" cy="-84" r="9"/><circle cx="70" cy="-84" r="9"/><circle cx="50" cy="-74" r="9"/><circle cx="66" cy="-74" r="9"/></g><circle cx="58" cy="-83" r="7" fill="#ffd93d"/>`,
    apple:`<circle cx="54" cy="-62" r="15" fill="#ef476f"/><path d="M54 -76 Q56 -86 64 -88" stroke="#7a4a21" stroke-width="4" fill="none"/><ellipse cx="63" cy="-82" rx="8" ry="4.5" fill="#57cc5e" transform="rotate(-24 63 -82)"/>`,
    kite:`<path d="M52 -58 Q90 -110 118 -150" stroke="#888" stroke-width="2.5" fill="none"/><path d="M118 -186 L146 -150 L118 -114 L90 -150 Z" fill="#ffd93d"/><path d="M118 -186 L146 -150 L118 -150 Z" fill="#ff5d8f"/><path d="M118 -114 L90 -150 L118 -150 Z" fill="#4cc9f0"/>`,
    umbrella:`<path d="M52 -58 L64 -128" stroke="#7a4a21" stroke-width="5" stroke-linecap="round"/><path d="M4 -124 A62 62 0 0 1 124 -124 Q108 -136 94 -124 Q79 -136 64 -124 Q49 -136 34 -124 Q19 -136 4 -124Z" fill="#ff5d8f"/>`,
    bucket:`<path d="M38 -70 L70 -70 L65 -36 L43 -36 Z" fill="#ffd93d"/><path d="M40 -70 Q54 -92 68 -70" stroke="#f4842c" stroke-width="5" fill="none"/>`,
    gift:`<rect x="36" y="-70" width="34" height="30" rx="3" fill="#9b7ec8"/><rect x="49" y="-70" width="7" height="30" fill="#ffd93d"/><rect x="33" y="-78" width="40" height="10" rx="3" fill="#7b5ea7"/><circle cx="47" cy="-82" r="6" fill="none" stroke="#ffd93d" stroke-width="4"/><circle cx="59" cy="-82" r="6" fill="none" stroke="#ffd93d" stroke-width="4"/>`,
    carrot:`<path d="M46 -72 L66 -66 L50 -34 Z" fill="#f4842c"/><path d="M52 -72 Q48 -88 40 -92 M56 -71 Q58 -88 66 -92" stroke="#3d9b4f" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    flag:`<path d="M50 -40 L50 -104" stroke="#7a4a21" stroke-width="5" stroke-linecap="round"/><path d="M50 -104 L92 -92 L50 -78 Z" fill="#ff5d8f"/>`,
    wand:`<path d="M48 -52 L72 -92" stroke="#b07d4f" stroke-width="5" stroke-linecap="round"/><path d="M72 -116 L79 -98 L98 -98 L83 -86 L88 -67 L72 -78 L56 -67 L61 -86 L46 -98 L65 -98 Z" fill="#ffd93d"/>`
  };
  return g[prop]||'';
}
function character(e,colorOverride){
  const fur=FUR[e.species]||'#e8c39e', shirt=colorOverride||e.shirt;
  return `<g transform="translate(${e.x} ${e.y}) scale(${e.s*e.flip} ${e.s})">
  <ellipse cx="-20" cy="-4" rx="17" ry="8" fill="#5b3a29"/><ellipse cx="20" cy="-4" rx="17" ry="8" fill="#5b3a29"/>
  <path d="M-34 -34 Q-58 -52 -52 -78" stroke="${shirt}" stroke-width="17" fill="none" stroke-linecap="round"/>
  <path d="M34 -34 Q54 -46 52 -60" stroke="${shirt}" stroke-width="17" fill="none" stroke-linecap="round"/>
  <circle cx="-52" cy="-80" r="10" fill="${fur}"/><circle cx="52" cy="-60" r="10" fill="${fur}"/>
  <ellipse cx="0" cy="-30" rx="40" ry="36" fill="${shirt}"/>
  <ellipse cx="0" cy="-22" rx="24" ry="24" fill="#fff8ee"/>
  ${ears(e.species,fur)}
  <circle cx="0" cy="-66" r="42" fill="${fur}"/>
  ${face(e.species,fur)}
  ${heldProp(e.prop)}
  </g>`;
}

function prop(e,colorOverride){
  const c=colorOverride||e.color;
  const g={
    sun:`<g stroke="#ffb703" stroke-width="7" stroke-linecap="round">${[0,45,90,135,180,225,270,315].map(a=>`<line x1="0" y1="-52" x2="0" y2="-68" transform="rotate(${a})"/>`).join('')}</g><circle r="42" fill="#ffd93d"/><circle cx="-13" cy="-4" r="4.5" fill="#8a5a00"/><circle cx="13" cy="-4" r="4.5" fill="#8a5a00"/><path d="M-13 9 Q0 20 13 9" stroke="#8a5a00" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="-24" cy="7" rx="7" ry="4" fill="#ffb3c6"/><ellipse cx="24" cy="7" rx="7" ry="4" fill="#ffb3c6"/>`,
    cloud:`<g fill="#ffffff"><ellipse cx="-34" cy="8" rx="34" ry="20"/><ellipse cx="6" cy="-8" rx="40" ry="27"/><ellipse cx="42" cy="9" rx="30" ry="18"/></g>`,
    tree:`<rect x="-9" y="10" width="18" height="66" rx="7" fill="#8a5a33"/><circle cx="0" cy="-38" r="52" fill="${c}"/><circle cx="-42" cy="-8" r="34" fill="${c}"/><circle cx="42" cy="-8" r="34" fill="${c}"/><circle cx="-20" cy="-52" r="7" fill="#ef476f"/><circle cx="24" cy="-30" r="7" fill="#ef476f"/><circle cx="2" cy="-8" r="7" fill="#ef476f"/>`,
    pine:`<rect x="-8" y="34" width="16" height="42" rx="6" fill="#8a5a33"/><path d="M0 -96 L44 -28 L20 -28 L52 30 L-52 30 L-20 -28 L-44 -28 Z" fill="${c}"/>`,
    flower:`<path d="M0 34 L0 2" stroke="#3d9b4f" stroke-width="6" stroke-linecap="round"/><ellipse cx="-13" cy="18" rx="13" ry="6" fill="#57cc5e" transform="rotate(-28 -13 18)"/><g fill="${c}"><circle cx="0" cy="-26" r="14"/><circle cx="-18" cy="-12" r="14"/><circle cx="18" cy="-12" r="14"/><circle cx="-11" cy="6" r="14"/><circle cx="11" cy="6" r="14"/></g><circle cx="0" cy="-10" r="10" fill="#ffd93d"/>`,
    balloon:`<ellipse cx="0" cy="-34" rx="30" ry="37" fill="${c}"/><ellipse cx="-11" cy="-48" rx="8" ry="14" fill="#ffffff" opacity=".55"/><path d="M0 3 Q-8 26 2 52" stroke="#888" stroke-width="3" fill="none"/>`,
    butterfly:`<ellipse cx="-24" cy="-12" rx="24" ry="16" fill="${c}" transform="rotate(-28 -24 -12)"/><ellipse cx="24" cy="-12" rx="24" ry="16" fill="${c}" transform="rotate(28 24 -12)"/><ellipse cx="-19" cy="14" rx="18" ry="12" fill="${c}" opacity=".75" transform="rotate(24 -19 14)"/><ellipse cx="19" cy="14" rx="18" ry="12" fill="${c}" opacity=".75" transform="rotate(-24 19 14)"/><ellipse cx="0" cy="0" rx="7" ry="24" fill="#5b3a29"/><path d="M-3 -22 Q-16 -38 -24 -40 M3 -22 Q16 -38 24 -40" stroke="#5b3a29" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="-24" cy="-14" r="5" fill="#fff"/><circle cx="24" cy="-14" r="5" fill="#fff"/>`,
    ball:`<circle r="38" fill="${c}"/><path d="M-38 0 A38 38 0 0 1 38 0 L38 8 A38 38 0 0 1 -38 8 Z" fill="#ffffff" opacity=".8"/><path d="M0 -38 A38 38 0 0 1 0 38" stroke="#ffffff" stroke-width="8" fill="none" opacity=".8"/>`,
    cake:`<rect x="-52" y="-6" width="104" height="46" rx="9" fill="#ffb3c6"/><rect x="-40" y="-42" width="80" height="40" rx="9" fill="#fff3d6"/><path d="M-40 -42 Q-28 -26 -16 -42 Q-4 -26 8 -42 Q20 -26 32 -42 Q38 -30 40 -42 L40 -52 L-40 -52 Z" fill="${c}"/><g stroke="#4cc9f0" stroke-width="6" stroke-linecap="round"><line x1="-24" y1="-52" x2="-24" y2="-74"/><line x1="0" y1="-52" x2="0" y2="-78"/><line x1="24" y1="-52" x2="24" y2="-74"/></g><g fill="#ffd93d"><ellipse cx="-24" cy="-82" rx="6" ry="9"/><ellipse cx="0" cy="-86" rx="6" ry="9"/><ellipse cx="24" cy="-82" rx="6" ry="9"/></g><circle cx="-30" cy="16" r="6" fill="#ef476f"/><circle cx="0" cy="22" r="6" fill="#4cc9f0"/><circle cx="30" cy="16" r="6" fill="#ffd93d"/>`,
    gift:`<rect x="-38" y="-26" width="76" height="62" rx="6" fill="${c}"/><rect x="-7" y="-26" width="14" height="62" fill="#ffd93d"/><rect x="-44" y="-42" width="88" height="18" rx="6" fill="${c}"/><circle cx="-14" cy="-52" r="11" fill="none" stroke="#ffd93d" stroke-width="7"/><circle cx="14" cy="-52" r="11" fill="none" stroke="#ffd93d" stroke-width="7"/>`,
    tent:`<path d="M0 -92 L96 58 L-96 58 Z" fill="${c}"/><path d="M0 -92 L96 58 L34 58 Q0 -6 -34 58 L-96 58 Z" fill="#00000022"/><path d="M0 -30 L38 58 L-38 58 Z" fill="#5b3a29"/><path d="M0 -92 L0 -116" stroke="#7a4a21" stroke-width="5"/><path d="M0 -116 L36 -106 L0 -94 Z" fill="#ffd93d"/>`,
    campfire:`<g stroke="#8a5a33" stroke-width="13" stroke-linecap="round"><line x1="-42" y1="34" x2="38" y2="16"/><line x1="42" y1="34" x2="-38" y2="16"/></g><path d="M0 -66 Q34 -22 20 12 Q10 34 -12 28 Q-36 18 -26 -16 Q-18 -42 0 -66Z" fill="#f4842c"/><path d="M0 -34 Q18 -8 10 14 Q2 28 -10 18 Q-20 2 -8 -18 Q-4 -28 0 -34Z" fill="#ffd93d"/>`,
    snowman:`<circle cx="0" cy="30" r="42" fill="#fff"/><circle cx="0" cy="-30" r="30" fill="#fff"/><circle cx="-10" cy="-36" r="4" fill="#333"/><circle cx="10" cy="-36" r="4" fill="#333"/><path d="M0 -30 L30 -24 L0 -18 Z" fill="#f4842c"/><path d="M-28 -22 Q0 -6 28 -22 L28 -10 Q0 4 -28 -10Z" fill="${c}"/><circle cx="0" cy="20" r="5" fill="#333"/><circle cx="0" cy="38" r="5" fill="#333"/><path d="M-38 14 L-72 -12 M38 14 L72 -18" stroke="#8a5a33" stroke-width="7" stroke-linecap="round"/>`,
    sandcastle:`<path d="M-58 52 L-44 -18 L44 -18 L58 52 Z" fill="#f2d492"/><rect x="-72" y="-52" width="34" height="104" rx="6" fill="#f2d492"/><rect x="38" y="-52" width="34" height="104" rx="6" fill="#f2d492"/><path d="M-72 -52 h12 v-12 h10 v12 h10 v-12 h12 v12 M38 -52 h12 v-12 h10 v12 h10 v-12 h12 v12" fill="#e8c47c"/><path d="M-16 52 L-16 8 A16 16 0 0 1 16 8 L16 52Z" fill="#c99b55"/><path d="M-55 -64 L-55 -92 M55 -64 L55 -92" stroke="#7a4a21" stroke-width="4"/><path d="M-55 -92 L-28 -84 L-55 -74Z" fill="${c}"/><path d="M55 -92 L82 -84 L55 -74Z" fill="${c}"/>`,
    umbrella:`<path d="M0 64 L10 -30" stroke="#7a4a21" stroke-width="7" stroke-linecap="round"/><path d="M-86 -26 A88 88 0 0 1 86 -26 Q64 -42 43 -26 Q21 -42 0 -26 Q-21 -42 -43 -26 Q-64 -42 -86 -26Z" fill="${c}"/><path d="M-43 -26 A88 88 0 0 1 0 -114 A88 88 0 0 1 43 -26 Q21 -42 0 -26 Q-21 -42 -43 -26Z" fill="#ffffff" opacity=".55"/>`,
    boat:`<path d="M-72 22 L72 22 L48 58 L-48 58Z" fill="${c}"/><rect x="-4" y="-78" width="8" height="100" fill="#8a5a33"/><path d="M6 -78 L6 12 L62 12Z" fill="#ffffff"/><path d="M-6 -62 L-6 12 L-48 12Z" fill="#ffd93d"/><circle cx="-30" cy="38" r="8" fill="#fff"/><circle cx="0" cy="38" r="8" fill="#fff"/><circle cx="30" cy="38" r="8" fill="#fff"/>`,
    fish:`<path d="M-52 0 Q-16 -36 34 -22 Q62 -12 62 0 Q62 12 34 22 Q-16 36 -52 0Z" fill="${c}"/><path d="M-48 0 L-78 -26 L-72 0 L-78 26Z" fill="${c}" opacity=".8"/><circle cx="38" cy="-6" r="6" fill="#fff"/><circle cx="39" cy="-6" r="3" fill="#333"/><path d="M-6 -24 Q8 0 -6 24" stroke="#ffffff" stroke-width="7" fill="none" opacity=".7"/>`,
    bird:`<ellipse cx="0" cy="4" rx="36" ry="28" fill="${c}"/><circle cx="28" cy="-18" r="20" fill="${c}"/><path d="M46 -18 L68 -11 L46 -4Z" fill="#f4842c"/><circle cx="32" cy="-22" r="4.5" fill="#333"/><ellipse cx="-6" cy="4" rx="20" ry="12" fill="#ffffff" opacity=".65" transform="rotate(-18 -6 4)"/><path d="M-32 0 L-60 -14 L-54 8 L-62 22Z" fill="${c}"/><path d="M-4 30 L-4 44 M12 29 L12 44" stroke="#f4842c" stroke-width="4" stroke-linecap="round"/>`,
    kite:`<path d="M0 -74 L48 0 L0 74 L-48 0Z" fill="${c}"/><path d="M0 -74 L48 0 L0 0Z" fill="#ffd93d"/><path d="M0 74 L-48 0 L0 0Z" fill="#4cc9f0"/><path d="M0 74 Q-14 104 4 128" stroke="#888" stroke-width="3" fill="none"/><path d="M-8 100 l16 6 l-14 8Z" fill="#ff5d8f"/><path d="M-2 124 l16 6 l-14 8Z" fill="#ffd93d"/>`,
    rainbow:`<g fill="none" stroke-width="17"><path d="M-110 60 A110 110 0 0 1 110 60" stroke="#ff5d8f"/><path d="M-92 60 A92 92 0 0 1 92 60" stroke="#ffb703"/><path d="M-74 60 A74 74 0 0 1 74 60" stroke="#ffd93d"/><path d="M-56 60 A56 56 0 0 1 56 60" stroke="#57cc5e"/><path d="M-38 60 A38 38 0 0 1 38 60" stroke="#4cc9f0"/></g>`,
    mushroom:`<rect x="-17" y="-4" width="34" height="46" rx="12" fill="#fff3d6"/><path d="M-56 2 A56 48 0 0 1 56 2 Q28 14 0 6 Q-28 14 -56 2Z" fill="${c}"/><circle cx="-26" cy="-24" r="9" fill="#fff"/><circle cx="14" cy="-36" r="11" fill="#fff"/><circle cx="34" cy="-12" r="7" fill="#fff"/>`,
    carrot:`<path d="M-22 -18 L22 -18 L0 66Z" fill="#f4842c"/><path d="M-8 -18 Q-18 -52 -34 -58 M0 -18 Q0 -54 8 -64 M10 -18 Q22 -48 36 -52" stroke="#3d9b4f" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-13 4 h20 M-8 26 h15" stroke="#d96c1e" stroke-width="5" stroke-linecap="round"/>`,
    pumpkin:`<ellipse cx="0" cy="8" rx="52" ry="42" fill="${c}"/><ellipse cx="0" cy="8" rx="30" ry="42" fill="none" stroke="#00000022" stroke-width="6"/><ellipse cx="0" cy="8" rx="52" ry="42" fill="none" stroke="#00000022" stroke-width="6"/><path d="M-5 -32 Q0 -52 14 -54" stroke="#3d9b4f" stroke-width="10" fill="none" stroke-linecap="round"/>`,
    star:`<path d="M0 -52 L14 -16 L52 -14 L22 10 L32 48 L0 27 L-32 48 L-22 10 L-52 -14 L-14 -16Z" fill="${c}"/><circle cx="-9" cy="-2" r="4" fill="#8a5a00"/><circle cx="9" cy="-2" r="4" fill="#8a5a00"/><path d="M-9 10 Q0 18 9 10" stroke="#8a5a00" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    moon:`<path d="M34 -52 A58 58 0 1 0 34 52 A44 44 0 1 1 34 -52Z" fill="${c}"/>`,
    rocket:`<path d="M0 -96 Q42 -44 38 34 L-38 34 Q-42 -44 0 -96Z" fill="#f4f6fb"/><circle cx="0" cy="-26" r="19" fill="#4cc9f0"/><circle cx="0" cy="-26" r="19" fill="none" stroke="#c9d4e8" stroke-width="7"/><path d="M-38 6 Q-72 34 -64 70 L-36 48Z" fill="${c}"/><path d="M38 6 Q72 34 64 70 L36 48Z" fill="${c}"/><path d="M-20 40 Q0 92 20 40 Q0 54 -20 40Z" fill="#ffb703"/>`,
    planet:`<circle r="42" fill="${c}"/><circle cx="-14" cy="-12" r="10" fill="#ffffff55"/><circle cx="16" cy="14" r="8" fill="#ffffff55"/><ellipse cx="0" cy="8" rx="78" ry="19" fill="none" stroke="#ffd93d" stroke-width="11" transform="rotate(-14)"/>`,
    ring:`<circle r="46" fill="${c}"/><circle r="27" fill="#bdeffc"/><path d="M-46 0 A46 46 0 0 1 0 -46 L0 -27 A27 27 0 0 0 -27 0Z" fill="#ffffff"/><path d="M46 0 A46 46 0 0 1 0 46 L0 27 A27 27 0 0 0 27 0Z" fill="#ffffff"/>`,
    slide:`<path d="M-64 -62 H70 Q92 -62 88 -34 Q84 -2 40 22 Q-2 44 -30 58 L-64 58Z" fill="${c}"/><path d="M-58 58 L-58 -62 M-22 58 L-22 -62" stroke="#8a9bb5" stroke-width="10" stroke-linecap="round"/><path d="M-58 -34 H-22 M-58 -6 H-22 M-58 22 H-22" stroke="#8a9bb5" stroke-width="7"/>`,
    swing:`<path d="M-72 66 L0 -78 L72 66 M-46 -40 H46" stroke="#8a5a33" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M-26 -52 L-26 18 M26 -52 L26 18" stroke="#666" stroke-width="5"/><rect x="-42" y="18" width="84" height="14" rx="7" fill="${c}"/>`,
    house:`<rect x="-62" y="-16" width="124" height="88" rx="8" fill="#fff3d6"/><path d="M-76 -14 L0 -82 L76 -14Z" fill="${c}"/><rect x="-17" y="18" width="34" height="54" rx="14" fill="#8a5a33"/><circle cx="9" cy="46" r="4" fill="#ffd93d"/><rect x="-50" y="2" width="26" height="26" rx="5" fill="#bdeffc"/><rect x="24" y="2" width="26" height="26" rx="5" fill="#bdeffc"/>`,
    stall:`<rect x="-78" y="-6" width="156" height="14" rx="6" fill="#8a5a33"/><rect x="-68" y="8" width="136" height="58" rx="6" fill="#c98d54"/><path d="M-88 -8 L-70 -58 H70 L88 -8 Q66 -24 44 -8 Q22 -24 0 -8 Q-22 -24 -44 -8 Q-66 -24 -88 -8Z" fill="${c}"/><circle cx="-44" cy="-18" r="13" fill="#ef476f"/><circle cx="-14" cy="-18" r="13" fill="#ffd93d"/><circle cx="16" cy="-18" r="13" fill="#57cc5e"/><circle cx="46" cy="-18" r="13" fill="#f4842c"/>`,
    train:`<rect x="-96" y="-44" width="128" height="72" rx="16" fill="${c}"/><rect x="32" y="-70" width="58" height="98" rx="14" fill="${c}"/><rect x="44" y="-58" width="34" height="32" rx="7" fill="#bdeffc"/><rect x="-82" y="-30" width="30" height="28" rx="7" fill="#bdeffc"/><rect x="-40" y="-30" width="30" height="28" rx="7" fill="#bdeffc"/><rect x="-78" y="-78" width="24" height="36" rx="7" fill="#5b3a29"/><circle cx="-58" cy="42" r="19" fill="#333"/><circle cx="2" cy="42" r="19" fill="#333"/><circle cx="62" cy="42" r="23" fill="#333"/><circle cx="-58" cy="42" r="8" fill="#ffd93d"/><circle cx="2" cy="42" r="8" fill="#ffd93d"/><circle cx="62" cy="42" r="9" fill="#ffd93d"/>`,
    book:`<path d="M0 -44 Q-34 -60 -64 -48 L-64 42 Q-34 30 0 46 Q34 30 64 42 L64 -48 Q34 -60 0 -44Z" fill="#ffffff"/><path d="M0 -44 L0 46" stroke="#d8c7a8" stroke-width="5"/><path d="M-64 -48 Q-34 -60 0 -44 Q34 -60 64 -48 L64 -34 Q34 -46 0 -30 Q-34 -46 -64 -34Z" fill="${c}"/><path d="M-48 -12 H-14 M-48 6 H-14 M14 -12 H48 M14 6 H48" stroke="#b8c0cc" stroke-width="6" stroke-linecap="round"/>`,
    trophy:`<path d="M-38 -62 H38 L34 -8 Q30 24 0 24 Q-30 24 -34 -8Z" fill="${c}"/><path d="M-38 -52 Q-74 -48 -62 -18 Q-54 4 -30 0 M38 -52 Q74 -48 62 -18 Q54 4 30 0" stroke="${c}" stroke-width="12" fill="none"/><rect x="-10" y="24" width="20" height="24" fill="#c98d00"/><rect x="-34" y="48" width="68" height="14" rx="6" fill="#8a5a33"/><path d="M0 -46 L7 -28 L26 -27 L11 -15 L16 4 L0 -7 L-16 4 L-11 -15 L-26 -27 L-7 -28Z" fill="#fff3b0"/>`,
    cupcake:`<path d="M-40 -8 L40 -8 L30 52 L-30 52Z" fill="#4cc9f0"/><path d="M-24 -6 L-18 48 M0 -6 L0 50 M24 -6 L18 48" stroke="#2a9d8f" stroke-width="6"/><path d="M-46 -10 Q-52 -44 -22 -46 Q-18 -72 6 -66 Q34 -72 36 -44 Q56 -36 46 -10Z" fill="${c}"/><circle cx="4" cy="-72" r="11" fill="#d90429"/>`,
    snowflake:`<g stroke="${c}" stroke-width="8" stroke-linecap="round">${[0,60,120].map(a=>`<line x1="0" y1="-48" x2="0" y2="48" transform="rotate(${a})"/>`).join('')}</g><circle r="9" fill="${c}"/>`,
    leaf:`<path d="M0 -54 Q54 -30 40 26 Q28 66 -22 52 Q-56 40 -44 -8 Q-34 -44 0 -54Z" fill="${c}"/><path d="M-30 48 Q0 0 26 -38" stroke="#00000033" stroke-width="6" fill="none"/>`,
    puddle:`<ellipse cx="0" cy="0" rx="74" ry="20" fill="${c}"/><ellipse cx="-24" cy="-3" rx="26" ry="7" fill="#ffffff" opacity=".65"/>`,
    fence:`<g fill="#e8c39e">${[-64,-32,0,32,64].map(x=>`<path d="M${x-11} 44 L${x-11} -34 L${x} -48 L${x+11} -34 L${x+11} 44Z"/>`).join('')}</g><rect x="-82" y="-18" width="164" height="12" fill="#c98d54"/><rect x="-82" y="16" width="164" height="12" fill="#c98d54"/>`,
    watering:`<path d="M-34 -26 H34 L26 42 H-26Z" fill="${c}"/><path d="M34 -16 L76 -44 L88 -28 L40 4Z" fill="${c}"/><path d="M-34 -16 Q-66 -34 -58 8" stroke="${c}" stroke-width="11" fill="none"/><g stroke="#4cc9f0" stroke-width="6" stroke-linecap="round"><line x1="84" y1="-16" x2="96" y2="10"/><line x1="70" y1="-8" x2="74" y2="20"/><line x1="94" y1="-24" x2="112" y2="-2"/></g>`,
    guitar:`<ellipse cx="-16" cy="22" rx="42" ry="38" fill="${c}"/><ellipse cx="8" cy="-2" rx="30" ry="28" fill="${c}"/><circle cx="-4" cy="10" r="15" fill="#5b3a29"/><path d="M18 -22 L76 -80" stroke="#8a5a33" stroke-width="15" stroke-linecap="round"/><rect x="66" y="-96" width="26" height="34" rx="7" fill="#5b3a29" transform="rotate(45 79 -79)"/>`
  };
  return `<g transform="translate(${e.x} ${e.y}) scale(${e.s})">${g[e.type]||''}</g>`;
}
function background(bg){
  const t=bg.type;
  let s=`<rect width="${W}" height="${H}" fill="${bg.sky}"/>`;
  if(t==='indoor'||t==='classroom'||t==='bakery'){
    s+=`<rect y="430" width="${W}" height="170" fill="${bg.ground}"/>`;
    s+=`<rect x="56" y="56" width="190" height="150" rx="14" fill="#bdeffc"/><rect x="56" y="56" width="190" height="150" rx="14" fill="none" stroke="#ffffff" stroke-width="12"/><line x1="151" y1="56" x2="151" y2="206" stroke="#fff" stroke-width="10"/>`;
    s+=`<path d="M0 34 Q200 84 400 34 Q600 84 800 34" stroke="#c9a86a" stroke-width="4" fill="none"/>`;
    const cols=['#ff5d8f','#ffd93d','#4cc9f0','#57cc5e','#9b7ec8'];
    for(let i=0;i<10;i++){const x=40+i*80,y=44+Math.sin(i/9*Math.PI)*26;s+=`<path d="M${x} ${y} L${x+34} ${y+4} L${x+17} ${y+38}Z" fill="${cols[i%5]}"/>`;}
    if(t==='classroom')s+=`<rect x="430" y="70" width="300" height="170" rx="12" fill="#2f6b4f"/><rect x="430" y="70" width="300" height="170" rx="12" fill="none" stroke="#8a5a33" stroke-width="12"/><path d="M470 130 h90 M470 170 h140 M470 205 h70" stroke="#ffffff" stroke-width="8" stroke-linecap="round" opacity=".8"/><circle cx="660" cy="140" r="26" fill="none" stroke="#ffd93d" stroke-width="7"/>`;
    if(t==='bakery')s+=`<rect x="470" y="90" width="270" height="16" rx="8" fill="#c98d54"/><rect x="470" y="190" width="270" height="16" rx="8" fill="#c98d54"/>`;
  }else if(t==='beach'){
    s+=`<rect y="250" width="${W}" height="150" fill="#4cc9f0"/><path d="M0 268 Q100 248 200 268 T400 268 T600 268 T800 268 L800 400 L0 400Z" fill="#7fdcf5"/><rect y="400" width="${W}" height="200" fill="${bg.ground}"/><path d="M0 402 Q200 382 400 402 T800 402 L800 430 L0 430Z" fill="#ffffff" opacity=".8"/>`;
  }else if(t==='pool'){
    s+=`<rect y="300" width="${W}" height="300" fill="#57c8e8"/><g stroke="#ffffff" stroke-width="5" opacity=".55">${[350,410,470,530].map(y=>`<path d="M0 ${y} Q100 ${y-18} 200 ${y} T400 ${y} T600 ${y} T800 ${y}" fill="none"/>`).join('')}</g><rect y="272" width="${W}" height="34" fill="#f2d492"/>`;
  }else if(t==='night'||t==='space'){
    for(let i=0;i<46;i++){const x=(i*173)%800,y=(i*97)%330;s+=`<circle cx="${x}" cy="${y}" r="${2+(i%3)}" fill="#ffffff" opacity="${.45+(i%5)*.12}"/>`;}
    s+=`<ellipse cx="400" cy="660" rx="560" ry="190" fill="${bg.ground}"/>`;
  }else if(t==='snow'){
    s+=`<ellipse cx="150" cy="650" rx="520" ry="220" fill="#ffffff"/><ellipse cx="680" cy="660" rx="520" ry="230" fill="#eef6ff"/>`;
    for(let i=0;i<34;i++){const x=(i*211)%800,y=(i*83)%420;s+=`<circle cx="${x}" cy="${y}" r="${3+(i%3)}" fill="#ffffff" opacity=".9"/>`;}
  }else if(t==='rain'){
    s+=`<ellipse cx="120" cy="470" rx="430" ry="170" fill="${bg.ground}" opacity=".72"/><ellipse cx="700" cy="480" rx="460" ry="180" fill="${bg.ground}"/><rect y="500" width="${W}" height="100" fill="${bg.ground}"/>`;
    for(let i=0;i<40;i++){const x=(i*137)%800,y=(i*89)%430;s+=`<line x1="${x}" y1="${y}" x2="${x-12}" y2="${y+34}" stroke="#5b8fd6" stroke-width="5" stroke-linecap="round" opacity=".65"/>`;}
  }else{
    s+=`<ellipse cx="120" cy="470" rx="430" ry="170" fill="${bg.ground}" opacity=".72"/><ellipse cx="700" cy="480" rx="460" ry="180" fill="${bg.ground}"/><rect y="500" width="${W}" height="100" fill="${bg.ground}"/>`;
  }
  return s+(bg.extra||'');
}

const STAGES=[
{id:'picnic',title:'공원 소풍',bg:B('park','#bdeffc','#8fd97a'),els:[
 P('sun','sun',96,92,.9),P('cloud','cloud',640,84,.9),P('tree','tree',118,330,1.25,'#57cc5e'),P('tree2','tree',700,320,1.05,'#3d9b4f'),
 C('rabbit',300,500,1.05,'rabbit','#ff8fab','flower'),C('bear',470,515,1.1,'bear','#4cc9f0'),C('chick',600,500,.85,'chick','#ff9f1c'),
 P('cake','cake',392,520,.8,'#ff5d8f'),P('ball','ball',180,540,.75,'#ff5d8f'),P('flower1','flower',660,545,.8,'#ff8fab'),P('flower2','flower',90,560,.7,'#9b7ec8')],
 diffs:[{op:'add',k:0.84,label:'하늘에 나비가 생겼어요',el:P('bf','butterfly',520,180,1,'#9b7ec8')},
 {op:'remove',k:0.96,label:'공이 사라졌어요',target:'ball'},
 {op:'recolor',k:0.92,label:'곰돌이 옷 색이 바뀌었어요',target:'bear',color:'#ffd93d'}]},
{id:'playground',title:'놀이터',bg:B('park','#bdeffc','#a8e063'),els:[
 P('sun','sun',710,88,.85),P('cloud','cloud',150,80,.85),P('slide','slide',170,380,1.25,'#ff5d8f'),P('swing','swing',620,370,1.2,'#ffd93d'),
 C('cat',380,510,1,'cat','#57cc5e','balloon'),C('dog',500,525,1,'dog','#4cc9f0'),C('pig',270,530,.9,'pig','#9b7ec8'),
 P('ball','ball',680,540,.7,'#4cc9f0'),P('flower','flower',80,555,.75,'#ffd93d')],
 diffs:[{op:'add',k:0.52,label:'연이 생겼어요',el:P('kite','kite',430,150,.95,'#ff5d8f')},
 {op:'remove',k:0.98,label:'공이 사라졌어요',target:'ball'},
 {op:'recolor',k:0.31,label:'미끄럼틀 색이 바뀌었어요',target:'slide',color:'#4cc9f0'}]},
{id:'beach',title:'바닷가',bg:B('beach','#bdeffc','#f7e3a1'),els:[
 P('sun','sun',100,90,.9),P('cloud','cloud',620,78,.85),P('boat','boat',600,300,.95,'#ff5d8f'),P('umbrella','umbrella',180,420,1.1,'#ff8fab'),
 C('penguin',360,540,1,'penguin','#ffd93d','bucket'),C('frog',510,555,.95,'frog','#ff9f1c'),C('rabbit',660,545,.9,'rabbit','#4cc9f0'),
 P('castle','sandcastle',228,528,.9,'#ff5d8f'),P('ball','ball',90,560,.65,'#ffd93d')],
 diffs:[{op:'add',k:0.46,label:'물고기가 생겼어요',el:P('fish','fish',330,330,.9,'#ff9f1c')},
 {op:'remove',k:0.42,label:'배가 사라졌어요',target:'boat'},
 {op:'recolor',k:0.72,label:'파라솔 색이 바뀌었어요',target:'umbrella',color:'#57cc5e'}]},
{id:'zoo',title:'동물원',bg:B('park','#cdeffd','#8fd97a'),els:[
 P('sun','sun',96,88,.85),P('tree','tree',90,330,1.15,'#3d9b4f'),P('tree2','tree',716,325,1.1,'#57cc5e'),P('fence','fence',400,452,1.5),
 C('elephant',250,540,1.25,'elephant','#ffd93d'),C('lion',520,545,1.1,'lion','#ff8fab'),C('monkey',665,530,.95,'monkey','#57cc5e','apple'),
 P('balloon','balloon',130,190,.9,'#ff5d8f'),P('flower','flower',600,565,.7,'#ff8fab')],
 diffs:[{op:'add',k:0.81,label:'새가 생겼어요',el:P('bird','bird',470,150,1,'#4cc9f0')},
 {op:'remove',k:0.64,label:'풍선이 사라졌어요',target:'balloon'},
 {op:'recolor',k:0.64,label:'코끼리 옷 색이 바뀌었어요',target:'elephant',color:'#1971c2'}]},
{id:'birthday',title:'생일파티',bg:B('indoor','#ffe3ec','#f2d492'),els:[
 C('rabbit',210,520,1,'rabbit','#ff8fab'),C('bear',590,520,1.05,'bear','#4cc9f0','gift'),C('cat',700,535,.9,'cat','#ffd93d'),
 P('cake','cake',400,500,1.25,'#ff5d8f'),P('balloon1','balloon',96,240,1,'#4cc9f0'),P('balloon2','balloon',706,230,1,'#ffd93d'),
 P('gift','gift',300,555,.85,'#57cc5e')],
 diffs:[{op:'add',k:1.21,label:'별 풍선이 생겼어요',el:P('star','star',400,190,1,'#ffd93d')},
 {op:'remove',k:1.13,label:'선물이 사라졌어요',target:'gift'},
 {op:'recolor',k:1.12,label:'케이크 크림 색이 바뀌었어요',target:'cake',color:'#4cc9f0'}]},
{id:'snow',title:'눈놀이',bg:B('snow','#cdeffd','#ffffff'),els:[
 P('pine1','pine',110,360,1.2,'#2f8f5b'),P('pine2','pine',700,350,1.1,'#2f8f5b'),P('snowman','snowman',560,470,1.15,'#ff5d8f'),
 C('penguin',270,540,1.05,'penguin','#ff5d8f'),C('rabbit',410,555,.95,'rabbit','#4cc9f0'),C('fox',150,555,.9,'fox','#57cc5e'),
 P('flake','snowflake',400,130,.9,'#ffffff'),P('ball','ball',680,560,.6,'#ffffff')],
 diffs:[{op:'add',k:0.92,label:'눈꽃이 하나 더 생겼어요',el:P('flake2','snowflake',620,140,1.25,'#3aa7d6')},
 {op:'remove',k:0.84,label:'눈사람이 사라졌어요',target:'snowman'},
 {op:'recolor',k:1.01,label:'펭귄 옷 색이 바뀌었어요',target:'penguin',color:'#2f9e44'}]},
{id:'market',title:'시장 구경',bg:B('park','#ffe8c2','#f2d492'),els:[
 P('sun','sun',716,86,.8),P('stall1','stall',180,360,1.15,'#ff5d8f'),P('stall2','stall',620,360,1.15,'#4cc9f0'),
 C('pig',340,540,1,'pig','#57cc5e','apple'),C('cat',480,550,.95,'cat','#ff8fab'),C('dog',610,540,.9,'dog','#ffd93d'),
 P('carrot','carrot',120,545,.9),P('pumpkin','pumpkin',720,550,.85,'#f4842c')],
 diffs:[{op:'add',k:1.04,label:'풍선이 생겼어요',el:P('balloon','balloon',400,180,1,'#9b7ec8')},
 {op:'remove',k:0.87,label:'호박이 사라졌어요',target:'pumpkin'},
 {op:'recolor',k:0.57,label:'왼쪽 가게 지붕 색이 바뀌었어요',target:'stall1',color:'#57cc5e'}]},
{id:'camping',title:'캠핑',bg:B('night','#22315e','#2f6b4f'),els:[
 P('moon','moon',690,105,.95,'#ffe9a8'),P('pine1','pine',100,380,1.25,'#1f6b45'),P('pine2','pine',716,390,1.15,'#1f6b45'),
 P('tent','tent',250,450,1.15,'#ff9f1c'),P('fire','campfire',520,520,1),
 C('bear',390,555,.95,'bear','#57cc5e'),C('owl',640,545,.9,'owl','#ffd93d'),C('rabbit',140,560,.85,'rabbit','#ff8fab'),
 P('star','star',400,120,.8,'#ffd93d')],
 diffs:[{op:'add',k:0.54,label:'별이 하나 더 생겼어요',el:P('star2','star',540,180,.9,'#ffd93d')},
 {op:'remove',k:0.71,label:'모닥불이 사라졌어요',target:'fire'},
 {op:'recolor',k:1.47,label:'텐트 색이 바뀌었어요',target:'tent',color:'#ffd93d'}]},
{id:'pool',title:'수영장',bg:B('pool','#bdeffc','#57c8e8'),els:[
 P('sun','sun',100,88,.85),P('cloud','cloud',640,80,.85),P('umbrella','umbrella',690,300,1,'#ffd93d'),
 C('frog',270,500,1,'frog','#ff5d8f'),C('penguin',470,520,1,'penguin','#57cc5e'),C('pig',630,505,.9,'pig','#4cc9f0'),
 P('ring','ring',380,545,.95,'#ff5d8f'),P('ball','ball',150,545,.7,'#ffd93d'),P('fish','fish',700,520,.8,'#ff9f1c')],
 diffs:[{op:'add',k:1.43,label:'공이 하나 더 생겼어요',el:P('ball2','ball',540,390,.75,'#9b7ec8')},
 {op:'remove',k:0.77,label:'튜브가 사라졌어요',target:'ring'},
 {op:'recolor',k:1.34,label:'개구리 옷 색이 바뀌었어요',target:'frog',color:'#1971c2'}]},
{id:'classroom',title:'유치원 교실',bg:B('classroom','#fff3d6','#e8c39e','<rect x="656" y="359" width="128" height="12" rx="6" fill="#c98d54"/>'),els:[
 C('rabbit',220,535,1,'rabbit','#ff8fab','book'),C('bear',420,545,1.05,'bear','#57cc5e'),C('chick',590,535,.85,'chick','#4cc9f0'),
 P('ball','ball',110,555,.7,'#ff5d8f'),P('book','book',700,540,.9,'#ff9f1c'),P('flower','flower',320,560,.7,'#9b7ec8'),P('gift','gift',720,330,.8,'#57cc5e'),P('star','star',300,300,.7,'#ffd93d')],
 diffs:[{op:'add',k:1.08,label:'풍선이 생겼어요',el:P('balloon','balloon',360,222,1,'#ff5d8f')},
 {op:'remove',k:0.84,label:'책이 사라졌어요',target:'book'},
 {op:'recolor',k:1.16,label:'곰돌이 옷 색이 바뀌었어요',target:'bear',color:'#ff8fab'}]},

{id:'farm',title:'농장',bg:B('park','#bdeffc','#a8e063'),els:[
 P('sun','sun',96,90,.85),P('house','house',650,330,1.15,'#ff5d8f'),P('fence','fence',260,450,1.3),
 C('pig',250,550,1.05,'pig','#4cc9f0','carrot'),C('chick',430,545,.9,'chick','#ff9f1c'),C('dog',580,555,.95,'dog','#57cc5e'),
 P('carrot','carrot',120,555,.9),P('pumpkin','pumpkin',720,555,.85,'#f4842c'),P('tree','tree',110,330,1.05,'#57cc5e')],
 diffs:[{op:'add',k:0.76,label:'나비가 생겼어요',el:P('bf','butterfly',420,190,1,'#ff8fab')},
 {op:'remove',k:1.21,label:'당근이 사라졌어요',target:'carrot'},
 {op:'recolor',k:1.01,label:'집 지붕 색이 바뀌었어요',target:'house',color:'#9b7ec8'}]},
{id:'autumn',title:'가을 숲',bg:B('park','#ffe8c2','#e8b04b'),els:[
 P('sun','sun',706,88,.8),P('tree','tree',130,340,1.3,'#f4842c'),P('tree2','tree',680,335,1.15,'#e07b2a'),
 C('fox',320,530,1,'fox','#57cc5e'),C('bear',500,545,1.05,'bear','#ff8fab'),C('rabbit',630,535,.9,'rabbit','#4cc9f0','flower'),
 P('mushroom','mushroom',180,545,.95,'#ef476f'),P('pumpkin','pumpkin',720,560,.8,'#f4842c'),P('leaf','leaf',430,200,.8,'#f4842c')],
 diffs:[{op:'add',k:0.87,label:'새가 생겼어요',el:P('bird','bird',300,160,1,'#9b7ec8')},
 {op:'remove',k:0.90,label:'버섯이 사라졌어요',target:'mushroom'},
 {op:'recolor',k:0.90,label:'왼쪽 나무 잎 색이 바뀌었어요',target:'tree',color:'#ffd93d'}]},
{id:'rain',title:'비 오는 날',bg:B('rain','#a8c8e8','#7bc96f'),els:[
 P('cloud1','cloud',180,95,1.1),P('cloud2','cloud',600,85,1),
 C('frog',300,530,1,'frog','#ffd93d','umbrella'),C('cat',540,545,.95,'cat','#ff8fab'),C('dog',680,535,.9,'dog','#4cc9f0'),
 P('puddle1','puddle',170,560,1,'#7fdcf5'),P('puddle2','puddle',620,575,.85,'#7fdcf5'),P('flower','flower',90,500,.75,'#ff8fab')],
 diffs:[{op:'add',k:0.42,label:'무지개가 생겼어요',el:P('rainbow','rainbow',400,250,1.05)},
 {op:'remove',k:1.36,label:'물웅덩이가 사라졌어요',target:'puddle1'},
 {op:'recolor',k:1.47,label:'고양이 옷 색이 바뀌었어요',target:'cat',color:'#57cc5e'}]},
{id:'train',title:'기차 여행',bg:B('park','#bdeffc','#8fd97a'),els:[
 P('sun','sun',100,88,.85),P('cloud','cloud',620,80,.85),P('tree','tree',716,330,1.05,'#57cc5e'),P('train','train',360,430,1.35,'#ff5d8f'),
 C('rabbit',150,560,.9,'rabbit','#4cc9f0'),C('bear',620,560,.95,'bear','#ffd93d','flag'),C('chick',720,550,.8,'chick','#57cc5e'),
 P('flower','flower',270,565,.7,'#ff8fab')],
 diffs:[{op:'add',k:1.53,label:'풍선이 생겼어요',el:P('balloon','balloon',520,190,1,'#4cc9f0')},
 {op:'remove',k:1.80,label:'꽃이 사라졌어요',target:'flower'},
 {op:'recolor',k:0.70,label:'기차 색이 바뀌었어요',target:'train',color:'#ff9f1c'}]},
{id:'garden',title:'정원 가꾸기',bg:B('park','#bdeffc','#8fd97a'),els:[
 P('sun','sun',706,88,.85),P('tree','tree',110,330,1.15,'#57cc5e'),P('fence','fence',560,440,1.2),
 C('rabbit',300,540,1,'rabbit','#ffd93d'),C('cat',500,550,.95,'cat','#ff8fab'),C('frog',650,540,.9,'frog','#4cc9f0'),
 P('watering','watering',410,545,.95,'#4cc9f0'),P('flower1','flower',170,555,.85,'#ff5d8f'),P('flower2','flower',730,560,.8,'#9b7ec8'),P('carrot','carrot',600,565,.8)],
 diffs:[{op:'add',k:0.76,label:'나비가 생겼어요',el:P('bf','butterfly',430,180,1,'#ffd93d')},
 {op:'remove',k:0.92,label:'물뿌리개가 사라졌어요',target:'watering'},
 {op:'recolor',k:0.78,label:'토끼 옷 색이 바뀌었어요',target:'rabbit',color:'#1971c2'}]},
{id:'sports',title:'운동회',bg:B('park','#bdeffc','#a8e063'),els:[
 P('sun','sun',96,88,.85),P('cloud','cloud',640,82,.85),
 C('dog',250,530,1,'dog','#ff5d8f','flag'),C('cat',430,545,.95,'cat','#4cc9f0'),C('pig',590,535,.95,'pig','#ffd93d'),
 P('ball','ball',350,560,.8,'#ffffff'),P('trophy','trophy',710,500,1,'#ffd93d'),P('flag','flag',120,470,.9,'#57cc5e')],
 diffs:[{op:'add',k:0.53,label:'연이 생겼어요',el:P('kite','kite',500,170,.95,'#ff9f1c')},
 {op:'remove',k:0.91,label:'트로피가 사라졌어요',target:'trophy'},
 {op:'recolor',k:1.21,label:'강아지 옷 색이 바뀌었어요',target:'dog',color:'#57cc5e'}]},
{id:'library',title:'책 읽는 시간',bg:B('indoor','#e3f2fd','#c98d54','<rect x="238" y="362" width="140" height="12" rx="6" fill="#c98d54"/><rect x="540" y="339" width="160" height="12" rx="6" fill="#c98d54"/>'),els:[
 C('owl',240,530,1,'owl','#9b7ec8','book'),C('rabbit',460,545,.95,'rabbit','#ff8fab'),C('koala',640,535,.95,'koala','#57cc5e','book'),
 P('book','book',350,560,.9,'#ff5d8f'),P('balloon','balloon',110,260,.9,'#ffd93d'),P('flower','flower',730,560,.75,'#ff8fab'),P('book2','book',620,300,.85,'#57cc5e'),P('cupcake','cupcake',300,320,.8,'#4cc9f0')],
 diffs:[{op:'add',k:1.06,label:'별이 생겼어요',el:P('star','star',560,220,1,'#ffd93d')},
 {op:'remove',k:1.31,label:'풍선이 사라졌어요',target:'balloon'},
 {op:'recolor',k:1.45,label:'부엉이 옷 색이 바뀌었어요',target:'owl',color:'#ffd93d'}]},
{id:'bakery',title:'빵집 놀이',bg:B('bakery','#ffe3ec','#f2d492'),els:[
 C('cat',230,535,1,'cat','#ff8fab'),C('bear',470,545,1.05,'bear','#57cc5e'),C('pig',650,535,.95,'pig','#4cc9f0'),
 P('cake','cake',350,540,.95,'#9b7ec8'),P('cupcake','cupcake',580,545,1.25,'#ff8fab'),P('gift','gift',120,555,.8,'#ffd93d'),P('cupcake2','cupcake',560,156,.65,'#ffd93d'),P('cake2','cake',660,162,.7,'#57cc5e')],
 diffs:[{op:'add',k:1.18,label:'풍선이 생겼어요',el:P('balloon','balloon',400,240,1,'#ff5d8f')},
 {op:'remove',k:0.68,label:'컵케이크가 사라졌어요',target:'cupcake'},
 {op:'recolor',k:1.50,label:'고양이 옷 색이 바뀌었어요',target:'cat',color:'#1971c2'}]},
{id:'skating',title:'스케이트장',bg:B('snow','#cdeffd','#eaf6ff'),els:[
 P('pine1','pine',100,360,1.15,'#2f8f5b'),P('pine2','pine',706,355,1.1,'#2f8f5b'),P('snowman','snowman',650,480,1,'#4cc9f0'),
 C('penguin',280,545,1.05,'penguin','#ff5d8f'),C('rabbit',450,555,.95,'rabbit','#ffd93d'),C('fox',150,555,.9,'fox','#57cc5e'),
 P('flake','snowflake',400,130,.9,'#ffffff'),P('star','star',560,150,.75,'#ffd93d')],
 diffs:[{op:'add',k:0.98,label:'눈꽃이 하나 더 생겼어요',el:P('flake2','snowflake',230,170,1.25,'#3aa7d6')},
 {op:'remove',k:1.16,label:'별이 사라졌어요',target:'star'},
 {op:'recolor',k:1.92,label:'눈사람 목도리 색이 바뀌었어요',target:'snowman',color:'#ff5d8f'}]},
{id:'space',title:'우주 놀이',bg:B('space','#1d2440','#3b4a6b'),els:[
 P('planet','planet',140,150,1,'#9b7ec8'),P('moon','moon',680,120,.9,'#ffe9a8'),P('rocket','rocket',620,400,1.05,'#ff5d8f'),
 C('rabbit',280,545,1,'rabbit','#ffffff','wand'),C('cat',450,555,.95,'cat','#ffd93d'),C('frog',140,555,.9,'frog','#57cc5e'),
 P('star1','star',360,160,.85,'#ffd93d'),P('ball','ball',540,560,.65,'#4cc9f0')],
 diffs:[{op:'add',k:0.59,label:'별이 하나 더 생겼어요',el:P('star2','star',500,260,.95,'#ffd93d')},
 {op:'remove',k:0.42,label:'행성이 사라졌어요',target:'planet'},
 {op:'recolor',k:0.90,label:'로켓 날개 색이 바뀌었어요',target:'rocket',color:'#4cc9f0'}]}
];

// Difficulty bands by stage (1-4, 5-8, 9-12, 13-16, 17-20).
// scale: size of the added/removed element, mix: how far a recolour moves
// from the original colour, camo: how far an added/removed element fades
// into the background (group opacity 1-camo*0.75, so every colour of the
// element blends, not just its main colour -- a rainbow or campfire whose
// colours are hard-coded in its template camouflages too).
// A difference may carry k, a strength factor tuned per difference from
// rasterised measurements so the visibility curve falls stage by stage:
// add/remove scale *= k, recolour mix = min(1, mix*k).
const BANDS=[
 {label:'아주 쉬움',stars:1,scale:1.35,mix:1.00,camo:0.00},
 {label:'쉬움',stars:2,scale:0.95,mix:0.68,camo:0.16},
 {label:'보통',stars:3,scale:0.78,mix:0.50,camo:0.26},
 {label:'어려움',stars:4,scale:0.60,mix:0.35,camo:0.38},
 {label:'가장 어려움',stars:5,scale:0.48,mix:0.24,camo:0.48}
];
function difficulty(stageIndex){return BANDS[Math.min(4,Math.max(0,Math.floor(stageIndex/4)))];}
function hexRgb(h){h=String(h).replace('#','');if(h.length===3)h=[...h].map(c=>c+c).join('');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));}
function blend(a,b,t){const A=hexRgb(a),B=hexRgb(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');}

// Approximate element bounding boxes [w,h] at scale 1, for tap radius.
const SIZE={sun:[120,120],cloud:[150,70],tree:[150,190],pine:[110,180],flower:[70,90],balloon:[70,130],butterfly:[110,90],ball:[80,80],cake:[110,130],gift:[90,100],tent:[200,180],campfire:[100,120],snowman:[150,150],sandcastle:[160,160],umbrella:[180,140],boat:[160,150],fish:[150,80],bird:[130,90],kite:[110,190],rainbow:[240,140],mushroom:[120,110],carrot:[80,130],pumpkin:[110,100],star:[110,110],moon:[110,120],rocket:[150,200],planet:[170,110],ring:[100,100],slide:[170,150],swing:[160,160],house:[160,170],stall:[190,140],train:[220,170],book:[140,120],trophy:[130,140],cupcake:[100,140],snowflake:[100,100],leaf:[110,130],puddle:[150,45],fence:[180,110],watering:[170,110],guitar:[140,160]};
// Centre of the part that actually changes, as [dx,dy] at scale 1.
// Recolours often change only part of an element (rocket fins, snowman
// scarf, cake icing, house roof...), and a character recolour changes the
// shirt, not the head, so the tap centre follows the changed part.
const CENTER={
 add:{balloon:[0,-18],butterfly:[0,0],kite:[0,18],fish:[0,0],bird:[0,-4],star:[0,0],
   snowflake:[0,0],rainbow:[0,-42],ball:[0,0]},
 remove:{ball:[0,0],boat:[0,-4],balloon:[0,-18],gift:[0,-14],snowman:[0,-4],pumpkin:[0,0],
   campfire:[0,-8],ring:[0,0],book:[0,0],carrot:[0,-6],mushroom:[0,-8],puddle:[0,0],
   watering:[0,0],trophy:[0,-14],cupcake:[0,-12],star:[0,0],planet:[0,0],flower:[0,-8]},
 recolor:{slide:[12,0],umbrella:[0,-58],cake:[0,-40],stall:[0,-32],tent:[0,-18],
   train:[0,-12],tree:[0,-36],house:[0,-46],snowman:[0,-16],rocket:[0,36]}
};
// Changed-part size for recolours that touch only part of an element.
const RECOLOR_SIZE={rocket:[150,100],snowman:[90,30],cake:[90,50],house:[180,90],
  stall:[190,60],umbrella:[200,90],train:[240,150],tree:[190,190],slide:[190,170],tent:[220,200]};
function diffElement(stage,d){return d.op==='add'?d.el:stage.els.find(v=>v.id===d.target);}
function effScale(stageIndex,d){
  const el=diffElement(STAGES[stageIndex],d),band=difficulty(stageIndex);
  return d.op==='recolor'?el.s:el.s*band.scale*(d.k||1);
}
function diffCenter(stage,d){
  const i=STAGES.indexOf(stage),el=diffElement(stage,d),eff=effScale(i,d);
  let cx,cy,rx,ry;
  const clampR=v=>+Math.min(19,Math.max(8,v)).toFixed(1);
  if(el.kind==='char'){ // shirt and arms, below the head
    cx=el.x;cy=el.y-30*el.s;
    rx=clampR(1.05*(130*el.s/2/8)+2.5);ry=clampR(1.05*(90*el.s/2/6)+2.5);
  }else{
    const[dx,dy]=(CENTER[d.op]&&CENTER[d.op][el.type])||[0,0];
    cx=el.x+dx*eff;cy=el.y+dy*eff;
    const[w,h]=(d.op==='recolor'&&RECOLOR_SIZE[el.type])||SIZE[el.type]||[100,100];
    rx=clampR(0.85*(w*eff/2/8)+2.5);ry=clampR(0.85*(h*eff/2/6)+2.5);
  }
  return{x:+(cx/W*100).toFixed(1),y:+(cy/H*100).toFixed(1),rx,ry,label:d.label,op:d.op};
}
// Tap test in percent coordinates: a tap counts for the difference whose
// centre it is closest to relative to that difference's radius, so a big
// element (train, slide) accepts taps along its whole changed part without
// stealing taps meant for a smaller neighbour.
function nearest(diffs,x,y,found){
  let best=-1,bd=1e9;
  diffs.forEach((d,i)=>{if(found.has(i))return;
    const dist=Math.hypot((d.x-x)/(d.rx||11),(d.y-y)/(d.ry||11));
    if(dist<=1&&dist<bd){bd=dist;best=i;}});
  return best;
}
function render(stage,modified,onlyOp){
  const band=difficulty(STAGES.indexOf(stage));
  const removed=new Set(),recolor={},faded={};
  // onlyOp renders one difference in isolation (measurement); the faded
  // remove element stays as the baseline in both boards either way.
  const active=onlyOp?stage.diffs.filter(d=>d.op===onlyOp):stage.diffs;
  stage.diffs.forEach(d=>{if(d.op==='remove')faded[d.target]=d;});
  active.forEach(d=>{
    if(d.op==='remove'&&modified)removed.add(d.target);
    if(d.op==='recolor'&&modified){
      const el=stage.els.find(v=>v.id===d.target);
      const orig=el.kind==='char'?el.shirt:el.color;
      recolor[d.target]=blend(orig,d.color,Math.min(1,band.mix*(d.k||1)));
    }
  });
  let body=background(stage.bg);
  const draw=(e,diff)=>{
    let el=e;const color=recolor[e.id];
    let svg;
    if(diff){ // added/removed element: shrunk and faded into the background
      el=Object.assign({},e,{s:+(e.s*band.scale*(diff.k||1)).toFixed(3)});
      svg=el.kind==='char'?character(el,color):prop(el,color);
      const opacity=+(1-band.camo*0.75).toFixed(3);
      if(opacity<1)svg=`<g opacity="${opacity}">${svg}</g>`;
    }else svg=el.kind==='char'?character(el,color):prop(el,color);
    return svg;
  };
  stage.els.forEach(e=>{if(!removed.has(e.id))body+=draw(e,faded[e.id]);});
  if(modified)active.forEach(d=>{if(d.op==='add')body+=draw(d.el,d);});
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${stage.title} 그림" preserveAspectRatio="xMidYMid meet">${body}</svg>`;
}
// Measured visibility per difference, rasterised from the real SVG at
// 800x600 (tests/measure-kids.py; data in tests/kids-perceptibility.json):
// sqrt(changed area % of board) x mean absolute RGB distance over the
// changed pixels / 4. Regenerate after changing a scene, band or k.
// rows: [stageNo, op, areaPct, colorDist, visibility]
/*MEASURED-BEGIN*/
const MEASURED=[
 [1,'add',1.156,74.7,20.08],
 [1,'remove',1.095,76.4,20.0],
 [1,'recolor',0.567,106.0,19.96],
 [2,'add',0.721,87.1,18.49],
 [2,'remove',0.994,74.5,18.57],
 [2,'recolor',3.819,38.1,18.64],
 [3,'add',0.363,113.8,17.14],
 [3,'remove',0.62,85.5,16.82],
 [3,'recolor',2.023,48.4,17.2],
 [4,'add',1.017,63.2,15.94],
 [4,'remove',0.481,92.3,16.0],
 [4,'recolor',0.482,92.3,16.02],
 [5,'add',1.075,57.1,14.8],
 [5,'remove',1.228,53.6,14.83],
 [5,'recolor',0.396,93.6,14.73],
 [6,'add',0.628,69.0,13.66],
 [6,'remove',0.533,75.2,13.73],
 [6,'recolor',0.542,74.7,13.74],
 [7,'add',0.761,58.5,12.77],
 [7,'remove',0.841,55.7,12.76],
 [7,'recolor',1.527,41.2,12.73],
 [8,'add',0.185,110.6,11.89],
 [8,'remove',0.496,66.9,11.77],
 [8,'recolor',2.739,26.0,10.75],
 [9,'add',0.81,48.9,11.0],
 [9,'remove',0.452,65.1,10.94],
 [9,'recolor',0.492,62.4,10.94],
 [10,'add',0.557,54.2,10.12],
 [10,'remove',0.828,45.0,10.23],
 [10,'recolor',0.538,55.4,10.16],
 [11,'add',0.324,66.2,9.42],
 [11,'remove',0.503,53.4,9.47],
 [11,'recolor',1.438,31.6,9.48],
 [12,'add',0.466,51.4,8.78],
 [12,'remove',0.566,46.8,8.81],
 [12,'recolor',4.271,16.9,8.74],
 [13,'add',0.312,57.8,8.07],
 [13,'remove',0.659,39.9,8.11],
 [13,'recolor',0.442,48.9,8.13],
 [14,'add',0.601,38.8,7.52],
 [14,'remove',0.376,49.1,7.53],
 [14,'recolor',4.301,14.6,7.55],
 [15,'add',0.194,63.5,7.0],
 [15,'remove',0.384,45.2,7.0],
 [15,'recolor',0.486,39.8,6.94],
 [16,'add',0.155,65.4,6.43],
 [16,'remove',0.59,33.9,6.51],
 [16,'recolor',0.373,42.6,6.5],
 [17,'add',0.217,51.4,5.99],
 [17,'remove',0.254,47.9,6.04],
 [17,'recolor',0.447,36.2,6.04],
 [18,'add',0.253,44.2,5.56],
 [18,'remove',0.319,39.4,5.57],
 [18,'recolor',0.48,32.3,5.59],
 [19,'add',0.194,46.6,5.13],
 [19,'remove',0.15,53.2,5.16],
 [19,'recolor',0.141,55.2,5.18],
 [20,'add',0.066,73.6,4.73],
 [20,'remove',0.074,70.7,4.8],
 [20,'recolor',0.514,26.8,4.81]
];
/*MEASURED-END*/
function visibility(stageIndex){
  const stage=STAGES[stageIndex];
  return stage.diffs.map(d=>{
    const row=MEASURED.find(m=>m[0]===stageIndex+1&&m[1]===d.op);
    return{op:d.op,label:d.label,areaPct:row?row[2]:0,colorDist:row?row[3]:0,
      visibility:row?row[4]:0};
  });
}
const api={STAGES,render,diffCenter,nearest,W,H,BANDS,difficulty,visibility,MEASURED,blend};
if(typeof module!=='undefined')module.exports=api;
root.SpotKids=api;
})(typeof window!=='undefined'?window:globalThis);
