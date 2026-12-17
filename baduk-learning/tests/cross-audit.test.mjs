import assert from "node:assert";
import { readFileSync } from "node:fs";
const read = (f) => readFileSync(new URL("../"+f, import.meta.url), "utf8");
let n=0; const ok=(name,fn)=>{fn(); n++; console.log("ok -",name);};

const css=read("styles.css");
ok("주소창 변동에 판 크기 고정 (dvh 없음)",()=>{assert.ok(!css.includes("dvh")); assert.ok(css.includes("100svh"));});
ok("가로 폰에서 sticky 판이 조작 패널을 덮지 않음",()=>{
  assert.match(css,/@media \(max-height: 500px\)[\s\S]*\.board-wrap \{ position: static; \}/);});
console.log(`\ncross-audit: ${n} passed`);
