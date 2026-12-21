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
<script>try{var t=localStorage.getItem('apm-theme');if(t)document.documentElement.dataset.theme=t;
var a=localStorage.getItem('apm-accent');if(a){var r=document.documentElement.style;r.setProperty('--hero',a);
r.setProperty('--link','color-mix(in srgb, '+a+' 78%, var(--text))');}}catch(e){}</script>`;
const SKIN_BODY = `<script>
(function(){var d=document.createElement('div');d.id='skin-controls';
d.innerHTML='<button type="button" id="skin-theme">라이트</button><label>강조색 <input type="color" id="skin-accent" value="#ff7a59"></label>';
document.body.appendChild(d);
var btn=d.querySelector('#skin-theme'),pick=d.querySelector('#skin-accent'),root=document.documentElement;
var sync=function(){btn.textContent=root.dataset.theme==='light'?'다크':'라이트';};
try{var saved=localStorage.getItem('apm-accent');if(saved)pick.value=saved;}catch(e){}
sync();
btn.onclick=function(){var next=root.dataset.theme==='light'?'dark':'light';root.dataset.theme=next;
try{localStorage.setItem('apm-theme',next);}catch(e){}sync();};
pick.oninput=function(){root.style.setProperty('--hero',pick.value);
root.style.setProperty('--link','color-mix(in srgb, '+pick.value+' 78%, var(--text))');
try{localStorage.setItem('apm-accent',pick.value);}catch(e){}};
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
