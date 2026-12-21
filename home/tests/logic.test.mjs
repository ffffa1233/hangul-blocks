import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { APPS, ICONS, columnsForWidth, chunkRows, hexSizeForWidth, layoutHoneycomb } = require('../app.js');
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};

const expected=['../','../roleplay.html','../gwanghwamun/web/app.html','../subscription-renewal-manager/','../baduk-learning/','../infinite-buying-dongpa-lab/','../aviation-museum/','../sudoku-duel/','../maze-escape/','../tarot/','../pronunciation-shadowing/','../janggi-learning/','../chess-learning/','../recipe-by-ingredients/','../ar-home-battle/','../seoul-parking/','../spot-difference/','../backend-artifacts/'];
ok(APPS.length===18,'18 apps');
ok(JSON.stringify(APPS.map(a=>a.href))===JSON.stringify(expected),'links exact');
ok(APPS.every(a=>a.name&&a.desc&&ICONS[a.icon]),'name desc icon');
ok(new Set(APPS.map(a=>a.icon)).size===18,'icons distinct');
ok(columnsForWidth(1400)===5&&columnsForWidth(1024)===5&&columnsForWidth(820)===4&&columnsForWidth(740)===4&&columnsForWidth(390)===3,'columns');
const rows=chunkRows(APPS,5);
ok(rows.map(r=>r.length).join(',')==='5,4,5,4','honeycomb rows desktop');
ok(chunkRows(APPS,3).map(r=>r.length).join(',')==='3,2,3,2,3,2,3','honeycomb rows phone');
const css=fs.readFileSync(new URL('../styles.css',import.meta.url),'utf8');
ok(css.includes('clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)'),'regular hexagon clip');
ok(!css.includes('31vw')&&!css.includes('.hex-row')&&css.includes('position:absolute'),'no fractional vw or flex-row centering');
ok(css.includes('-webkit-clip-path'),'safari clip-path prefix');
for(const w of [320,360,390,420,600,759,760,900,1099,1100,1400]){
  const sz=hexSizeForWidth(w), lay=layoutHoneycomb(17,sz.cols,sz.hex,sz.gap);
  ok(sz.hex%2===0&&sz.gap%2===0,'even hex and gap at '+w);
  ok(lay.width<=Math.min(w,980)-32,'honeycomb fits width '+w);
  ok(lay.positions.every(q=>Number.isInteger(q.x)&&Number.isInteger(q.y)),'integer positions at '+w);
  ok(Number.isInteger(lay.width)&&Number.isInteger(lay.height)&&Number.isInteger(lay.hexHeight),'integer box at '+w);
}
const desk=layoutHoneycomb(17,5,168,10);
ok(desk.positions[5].x===89&&desk.positions[5].y===desk.pitchY,'offset row shifts exactly half pitch');
ok(desk.positions[14].x===89&&desk.positions[15].x===267&&desk.positions[16].x===445,'last row tiles sit on lattice, not centered');
ok(desk.hexHeight===194&&desk.pitchY===154,'desktop hex height and vertical pitch');
const phone=layoutHoneycomb(17,3,116,8);
ok(phone.positions[3].x===62,'phone offset row half pitch');
ok(layoutHoneycomb(1,5,168,10).width===168,'single search result shrinks container');
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
ok(!/[\u{1F300}-\u{1FAFF}]/u.test(html+css+fs.readFileSync(new URL('../app.js',import.meta.url),'utf8')),'no emoji');
console.log(n+' tests passed');
