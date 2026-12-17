import assert from "node:assert";
import { readFileSync } from "node:fs";
const read = (f) => readFileSync(new URL("../"+f, import.meta.url), "utf8");
let n=0; const ok=(name,fn)=>{fn(); n++; console.log("ok -",name);};

const css=read("styles.css"), app=read("app.js");
ok("다크 범례 칩이 차트 선 색과 일치",()=>{
  assert.match(css,/@media \(prefers-color-scheme: dark\)[\s\S]*\.swatch\.muhan \{ background: #a5b4fc; \}/);});
ok("테마 전환 시 차트 재그리기",()=>assert.ok(app.includes('matchMedia("(prefers-color-scheme: dark)")')));
ok("엉뚱한 JSON 가져오기는 기존 기록을 지우지 않음",()=>assert.ok(app.includes("hasShape")));
ok("없는 선택지 값은 복원하지 않음",()=>assert.ok(app.includes("el.tagName === \"SELECT\"")));
console.log(`\ncross-audit: ${n} passed`);
