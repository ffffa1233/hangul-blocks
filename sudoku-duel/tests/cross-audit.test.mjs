import assert from "node:assert";
import { readFileSync } from "node:fs";
const read = (f) => readFileSync(new URL("../"+f, import.meta.url), "utf8");
let n=0; const ok=(name,fn)=>{fn(); n++; console.log("ok -",name);};

import { createRequire } from "node:module";
const L=createRequire(import.meta.url)("../logic.js");
const css=read("styles.css"), app=read("app.js");
ok("formatTime이 NaN을 표시하지 않음",()=>{
  assert.equal(L.formatTime(NaN),"00:00"); assert.equal(L.formatTime("abc"),"00:00");
  assert.equal(L.formatTime(125),"02:05");});
ok("깨진 최고 기록은 없는 것으로 봄",()=>assert.ok(app.includes("rec.seconds > 86400")));
ok("난이도 화이트리스트 (프로토타입 키 차단)",()=>{
  assert.ok(app.includes("['easy', 'medium', 'hard', 'master'].indexOf(savedDiff)"));});
ok("짧은 화면에서 패드 단계 축소+스크롤",()=>{
  assert.ok(css.includes("@container (max-height:280px)"));
  assert.ok(css.includes("overflow-y:auto;justify-content:safe center"));});
console.log(`\ncross-audit: ${n} passed`);
