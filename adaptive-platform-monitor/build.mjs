// src/pages/*.dc.html → docs/*.html
// 캔버스 템플릿을 브라우저에서 바로 열리는 독립 HTML로 바꾼다 (외부 의존성 없음).
//   node build.mjs
import { readFileSync, writeFileSync, readdirSync, mkdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

const SRC = 'src/pages';
const OUT = 'docs';
mkdirSync(OUT, { recursive: true });
copyFileSync('src/runtime.js', join(OUT, 'runtime.js'));
copyFileSync('src/skin.css', join(OUT, 'skin.css'));
copyFileSync('src/live.js', join(OUT, 'live.js'));

// 스킨 토큰화: 페이지 안 팔레트 리터럴을 CSS 변수로 바꿔, src/skin.css 토큰 하나로
// 전체 화면(다크/라이트, 강조색)이 따라 바뀌게 한다. 로직·문구는 건드리지 않는다.
const TOKENS = {
  '#0F0F10': '--bg', '#0A0A0B': '--inset', '#131315': '--panel2', '#17171A': '--panel',
  '#1C1C1F': '--card', '#2C2C30': '--border', '#3A3A40': '--border-strong',
  '#F5F5F4': '--text', '#D4D4D8': '--text2', '#A1A1AA': '--sub', '#8E8E96': '--sub2', '#6B6B72': '--faint',
  '#FF7A59': '--hero', '#FF9E85': '--link', '#FFC4B2': '--link-hover', '#5C3226': '--hero-deep', '#1A1400': '--on-hero',
  '#4ADE80': '--ok', '#86EFAC': '--ok-soft', '#1E4630': '--ok-deep',
  '#FFCF31': '--warn', '#FFE08A': '--warn-soft', '#D9A80F': '--warn-strong', '#4A3A10': '--warn-deep',
  '#FB4D6D': '--bad', '#FDA4AF': '--bad-soft', '#4C1D24': '--bad-deep',
  '#2DD4BF': '--teal', '#C4A1FF': '--purple',
};
const RGBA_TOKENS = {
  '251,77,109': '--bad', '255,122,89': '--hero', '74,222,128': '--ok', '255,207,49': '--warn',
  '161,161,170': '--sub', '45,212,191': '--teal', '196,161,255': '--purple',
};
const tokenize = (html) => {
  let out = html.replace(/rgba\((\d+,\d+,\d+),([0-9.]+)\)/g, (m, rgb, a) =>
    RGBA_TOKENS[rgb] ? `color-mix(in srgb, var(${RGBA_TOKENS[rgb]}) ${Math.round(parseFloat(a) * 100)}%, transparent)` : m);
  for (const [hex, v] of Object.entries(TOKENS)) out = out.split(hex).join(`var(${v})`);
  return out;
};
// 테마/강조색: 첫 페인트 전에 저장값을 적용하고, 우하단 컨트롤로 바꿀 수 있게 한다.
const SKIN_HEAD = `<link rel="stylesheet" href="./skin.css">
<script src="./live.js"></script>
<script>try{var t=localStorage.getItem('apm-theme');if(t)document.documentElement.dataset.theme=t;
var a=localStorage.getItem('apm-accent');if(a){var r=document.documentElement.style;r.setProperty('--hero',a);
r.setProperty('--link','color-mix(in srgb, '+a+' 78%, var(--text))');}}catch(e){}</script>`;
const SKIN_BODY = `<script>
(function(){var d=document.createElement('div');d.id='skin-controls';
d.innerHTML='<button type="button" id="skin-theme">라이트</button><label>강조색 <input type="color" id="skin-accent" value="#ff7a59"></label>';
document.body.appendChild(d);
var btn=d.querySelector('#skin-theme'),pick=d.querySelector('#skin-accent'),root=document.documentElement;
var sync=function(){btn.textContent=root.dataset.theme==='light'?'다크':'라이트';};
// 배경/글자색 크로스페이드는 테마·강조색을 바꿀 때만 켠다. 평소에 켜 두면
// 실시간 상태 변화(알람 배경·테두리)까지 0.35초 늦게 번져 보인다.
var xfadeT=null,xfade=function(){root.classList.add('theme-xfade');clearTimeout(xfadeT);
xfadeT=setTimeout(function(){root.classList.remove('theme-xfade');},450);};
try{var saved=localStorage.getItem('apm-accent');if(saved)pick.value=saved;}catch(e){}
sync();
btn.onclick=function(){xfade();var next=root.dataset.theme==='light'?'dark':'light';root.dataset.theme=next;
try{localStorage.setItem('apm-theme',next);}catch(e){}sync();};
pick.oninput=function(){xfade();root.style.setProperty('--hero',pick.value);
root.style.setProperty('--link','color-mix(in srgb, '+pick.value+' 78%, var(--text))');
try{localStorage.setItem('apm-accent',pick.value);}catch(e){}};
})();
</script>`;

// 애니메이션 레이어: 컴포넌트 로직은 건드리지 않고, 마운트 뒤 DOM에만 클래스를 붙인다.
// 등장 스태거(IntersectionObserver), 큰 숫자 카운트업, 진행 바 채움.
const ANIM_BODY = `<script>
(function(){
if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var tries=0;
function ready(){
  var root=document.getElementById('dc-root');
  if(root&&root.children.length){init(root);return;}
  if(++tries<180)requestAnimationFrame(ready);
}
function init(root){
  var seen=new Set(),cands=[];
  function add(el,step){if(el&&!seen.has(el)){seen.add(el);cands.push({el:el,step:step});}}
  add(root.querySelector('header'),0);
  root.querySelectorAll('nav a').forEach(function(el){add(el,30);});
  root.querySelectorAll('main > *').forEach(function(el){add(el,70);});
  root.querySelectorAll('main section[style*="grid"] > div').forEach(function(el){add(el,60);});
  root.querySelectorAll('.card').forEach(function(el){add(el,70);});
  // 자손 후보가 있는 컨테이너(main > * 래퍼, KPI 그리드 섹션 등)는 rise를 겹치지
  // 않고 fade만 한다. 안쪽 카드의 이동·투명도와 이중으로 곱해지는 것을 막는다.
  cands.forEach(function(c){
    c.fade=cands.some(function(o){return o.el!==c.el&&c.el.contains(o.el);});
  });
  // delay는 전역 카운터가 아니라 한 번에 화면에 들어온 묶음(batch) 안 순서 기준.
  // 전역 카운터면 첫 화면에서 상한 480ms에 닿아, 스크롤해 나타나는 아래쪽 카드도
  // 매번 480ms 동안 투명한 채 기다린다.
  function revealBatch(list){
    list.forEach(function(c,i){
      c.el.style.setProperty('--d',Math.min(i*c.step,480)+'ms');
      c.el.classList.add(c.fade?'anim-fade':'anim-in');
      c.el.addEventListener('animationend',function h(e){
        if(e.target!==c.el)return; // 자손 펄스 등의 animationend가 버블링된 경우 무시
        c.el.removeEventListener('animationend',h);
        c.el.classList.remove('anim-in','anim-fade');
        c.el.style.removeProperty('--d');
      });
    });
  }
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){
      var batch=[];
      es.forEach(function(e){if(e.isIntersecting){io.unobserve(e.target);batch.push(e.target.__cand);}});
      revealBatch(batch);
    },{threshold:.06,rootMargin:'0px 0px -4% 0px'});
    cands.forEach(function(c){c.el.__cand=c;io.observe(c.el);});
  }else revealBatch(cands);
  countUp(root);bars(root);
}
function countUp(root){
  // 'font-size: 2' 접두사 선택자는 30px 이상 큰 숫자를 놓친다. font-size가 있는
  // 요소만 좁혀서 크기를 파싱한다(getComputedStyle 없이 인라인 스타일만 읽음).
  root.querySelectorAll('[style*="font-size:"]').forEach(function(el){
    if(el.children.length)return; // 자식 있는 혼합 콘텐츠는 건드리지 않는다
    var fs=parseFloat((el.getAttribute('style').match(/font-size:\\s*([0-9.]+)px/)||[])[1]||0);
    if(fs<20)return;
    var orig=el.textContent.trim();
    var m=orig.match(/^([0-9][0-9,]*(?:\\.[0-9]+)?)(\\s*[%a-zA-Z\\u00b0]*)$/);
    if(!m)return;
    var target=parseFloat(m[1].replace(/,/g,'')),suffix=m[2]||'';
    if(!isFinite(target)||target<=0||target>100000)return;
    var dec=(m[1].split('.')[1]||'').length,comma=m[1].indexOf(',')>=0;
    var fmt=function(v){var t=v.toFixed(dec);
      if(comma)t=t.replace(/\\B(?=(\\d{3})+(?!\\d))/g,',');return t+suffix;};
    var start=null,last=null,dur=900;
    function frame(ts){
      if(last!==null&&el.textContent!==last)return; // live update wins
      if(start===null)start=ts;
      var p=Math.min((ts-start)/dur,1),e=1-Math.pow(1-p,3);
      last=fmt(target*e);el.textContent=last;
      if(p<1)requestAnimationFrame(frame);
      else{last=fmt(target);el.textContent=last;}
    }
    // 화면 밖에 있는 동안 실시간 값이 바뀌었으면 옛 목표값으로 세지 않는다.
    // 그대로 세면 현재 값을 덮어쓰고, 다음 갱신 전까지 틀린 숫자가 남는다.
    function startCount(){
      if(el.textContent.trim()!==orig)return;
      requestAnimationFrame(frame);
    }
    if('IntersectionObserver' in window){
      var io=new IntersectionObserver(function(es){es.forEach(function(e){
        if(e.isIntersecting){io.disconnect();startCount();}});},{threshold:.4});
      io.observe(el);
    }else startCount();
  });
}
function bars(root){
  root.querySelectorAll('[style*="width:"]').forEach(function(el){
    var st=el.getAttribute('style')||'';
    var wm=st.match(/(?:^|;)\\s*width:\\s*([0-9.]+)%/);
    if(!wm||el.children.length)return;
    var h=el.getBoundingClientRect().height;
    if(h<3||h>14)return;
    el.classList.add('anim-bar');
    if(el.animate){
      var fill=function(){
        el.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],
          {duration:750,easing:'cubic-bezier(.22,1,.36,1)'});
      };
      if('IntersectionObserver' in window){
        var io=new IntersectionObserver(function(es){es.forEach(function(e){
          if(e.isIntersecting){io.disconnect();fill();}});},{threshold:.3});
        io.observe(el);
      }else fill(); // IO가 없는 브라우저에서는 바로 채운다
    }
  });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);
else ready();
})();
</script>`;

const pick = (s, re, what, file) => {
  const m = s.match(re);
  if (!m) throw new Error(`${file}: ${what} 를 찾지 못함`);
  return m;
};
const decodeAttr = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const relink = (s) => s.replace(/\.dc\.html/g, '.html');

const files = readdirSync(SRC).filter((f) => f.endsWith('.dc.html')).sort();
for (const f of files) {
  const src = readFileSync(join(SRC, f), 'utf8');
  const lang = (src.match(/<html lang="([^"]+)"/) || [, 'ko'])[1];
  const title = pick(src, /<title>([\s\S]*?)<\/title>/, 'title', f)[1];
  const xdc = pick(src, /<x-dc>([\s\S]*?)<\/x-dc>/, '<x-dc>', f)[1];
  const helmet = (xdc.match(/<helmet>([\s\S]*?)<\/helmet>/) || [, ''])[1];
  const template = xdc.replace(/<helmet>[\s\S]*?<\/helmet>/, '');
  const sm = pick(src, /<script type="text\/x-dc" data-dc-script data-props='([^']*)'>([\s\S]*?)<\/script>/, 'component script', f);
  const props = JSON.parse(decodeAttr(sm[1]));
  if (template.includes('</script')) throw new Error(`${f}: 템플릿 안에 </script 가 있음`);

  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${helmet.trim()}
${SKIN_HEAD}
<script src="./runtime.js"></script>
</head>
<body>
<script type="text/x-dc-template" id="dc-template">
${relink(template.trim())}
</script>
<script>
window.__DC_PROPS = ${JSON.stringify(props)};
${relink(sm[2].trim())}
window.__DC_Component = Component;
</script>
${SKIN_BODY}
${ANIM_BODY}
</body>
</html>
`;
  const out = f.replace(/\.dc\.html$/, '.html');
  writeFileSync(join(OUT, out), tokenize(html));
  console.log(`  ${f} → ${OUT}/${out}`);
}

writeFileSync(join(OUT, 'index.html'), `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=Main.html"><title>Adaptive Platform Monitor</title></head>
<body style="background:#0F0F10;color:#F5F5F4;font-family:sans-serif"><a href="Main.html" style="color:#FF9E85">대시보드로 이동</a></body></html>
`);
writeFileSync(join(OUT, '.nojekyll'), '');
console.log(`${files.length}개 페이지 빌드 완료`);
