import assert from "node:assert";
import { readFileSync } from "node:fs";
const read = (f) => readFileSync(new URL("../"+f, import.meta.url), "utf8");
let n=0; const ok=(name,fn)=>{fn(); n++; console.log("ok -",name);};

const css=read("styles.css"), app=read("app.js");
ok("hidden이 label/button display에 덮이지 않음",()=>{
  assert.ok(css.includes("[hidden] { display: none !important; }"));});
ok("customDays 상한으로 렌더링 사망 방지",()=>{
  assert.ok(app.includes("customDaysValue <= 3650"));
  assert.ok(app.includes("data.customDays > 3650"));});
console.log(`\ncross-audit: ${n} passed`);
