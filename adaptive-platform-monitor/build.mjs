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
// 형태·밀도: SaaS 템플릿 느낌(큰 둥근 모서리·넉넉한 여백)을 엔지니어링
// 모니터 밀도로 낮춘다. 페이지 원본은 건드리지 않고 빌드 결과만 바꾼다.
// 반경: 카드 16→8, 패널 12→6, 버튼/입력 10→6, 배지 8→4, 태그 6→4.
// (차량 도형 같은 큰 반경 26px/18px, 원형 50%는 그대로 둔다)
const RADIUS = { '16px': '8px', '12px': '6px', '10px': '6px', '8px': '4px', '6px': '4px' };
const restyle = (html) => html
  .replace(/border-radius:(\s*)(16|12|10|8|6)px/g, (m, sp, n) => `border-radius:${sp}${RADIUS[n + 'px']}`)
  .replace(/padding:(\s*)20px 24px/g, 'padding:$114px 16px')
  .replace(/padding:(\s*)16px(?=[;"'])/g, 'padding:$112px')
  .replace(/gap:(\s*)20px/g, 'gap:$114px');
// 테마/강조색: 첫 페인트 전에 저장값을 적용하고, 우하단 컨트롤로 바꿀 수 있게 한다.
const SKIN_HEAD = `<link rel="stylesheet" href="./skin.css">
<script src="./live.js"></script>
<script>try{var t=localStorage.getItem('apm-theme');if(t)document.documentElement.dataset.theme=t;
var a=localStorage.getItem('apm-accent-v2');if(a){var r=document.documentElement.style;r.setProperty('--hero',a);
r.setProperty('--link','color-mix(in srgb, '+a+' 78%, var(--text))');}}catch(e){}</script>`;
const SKIN_BODY = `<script>
(function(){var d=document.createElement('div');d.id='skin-controls';
d.innerHTML='<button type="button" id="skin-theme">라이트</button><label>강조색 <input type="color" id="skin-accent" value="#7fb0cc"></label>';
document.body.appendChild(d);
var btn=d.querySelector('#skin-theme'),pick=d.querySelector('#skin-accent'),root=document.documentElement;
var sync=function(){btn.textContent=root.dataset.theme==='light'?'다크':'라이트';};
try{var saved=localStorage.getItem('apm-accent-v2');if(saved)pick.value=saved;}catch(e){}
sync();
btn.onclick=function(){var next=root.dataset.theme==='light'?'dark':'light';root.dataset.theme=next;
try{localStorage.setItem('apm-theme',next);}catch(e){}sync();};
pick.oninput=function(){root.style.setProperty('--hero',pick.value);
root.style.setProperty('--link','color-mix(in srgb, '+pick.value+' 78%, var(--text))');
try{localStorage.setItem('apm-accent-v2',pick.value);}catch(e){}};
})();
</script>`;

// 기능성 움직임만 남긴다: 진행 바 너비가 실시간 값 따라 미끄러지게 태그만 붙인다.
// 등장 스태거·카운트업·채움 애니메이션은 제거했다(모니터링 화면에 장식 모션 금지).
const BAR_BODY = `<script>
(function(){
var tries=0;
function ready(){
  var root=document.getElementById('dc-root');
  if(root&&root.children.length){bars(root);return;}
  if(++tries<180)requestAnimationFrame(ready);
}
function bars(root){
  root.querySelectorAll('[style*="width:"]').forEach(function(el){
    var st=el.getAttribute('style')||'';
    if(!/(?:^|;)\\s*width:\\s*[0-9.]+%/.test(st)||el.children.length)return;
    var h=el.getBoundingClientRect().height;
    if(h>=3&&h<=14)el.classList.add('anim-bar');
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
${BAR_BODY}
</body>
</html>
`;
  const out = f.replace(/\.dc\.html$/, '.html');
  writeFileSync(join(OUT, out), restyle(tokenize(html)));
  console.log(`  ${f} → ${OUT}/${out}`);
}

writeFileSync(join(OUT, 'index.html'), `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=Main.html"><title>Adaptive Platform Monitor</title></head>
<body style="background:#191A1C;color:#E8E9EA;font-family:sans-serif"><a href="Main.html" style="color:#9CC3DA">대시보드로 이동</a></body></html>
`);
writeFileSync(join(OUT, '.nojekyll'), '');
console.log(`${files.length}개 페이지 빌드 완료`);
