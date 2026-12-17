import assert from "node:assert";
import { readFileSync } from "node:fs";
const read = (f) => readFileSync(new URL("../"+f, import.meta.url), "utf8");
let n=0; const ok=(name,fn)=>{fn(); n++; console.log("ok -",name);};

const css=read("styles.css"), app=read("app.js");
ok("승리 배너 자리 계산에 gap 포함",()=>assert.ok(app.includes("? 124 : 76) + 8")));
ok("탈출 시 경보 배너 숨김",()=>{
  assert.match(app,/function complete\(\) \{[\s\S]*?\$\('alarmBanner'\)\.hidden = true;/);});
ok("소수 난이도·거대한 성공 횟수 정규화",()=>{
  assert.ok(app.includes("state.level = Math.round(state.level)"));
  assert.ok(app.includes("Math.min(savedWins, 999999)"));});
ok("낮은 가로 홈 시작 버튼 압축",()=>{
  assert.ok(css.includes("@media (orientation:landscape) and (max-height:430px)"));});
console.log(`\ncross-audit: ${n} passed`);
