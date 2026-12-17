import assert from "node:assert";
import { readFileSync } from "node:fs";
const read = (f) => readFileSync(new URL("../"+f, import.meta.url), "utf8");
let n=0; const ok=(name,fn)=>{fn(); n++; console.log("ok -",name);};

const css=read("styles.css"), app=read("app.js");
ok("깨진 저장값이 앱을 죽이지 않음",()=>{
  assert.ok(app.includes('["child", "youth", "adult"].includes(s.mode)'));
  assert.ok(!app.includes('const store = JSON.parse'));});
ok("저장 실패가 화면 이동을 끊지 않음",()=>{
  assert.match(app,/const save = \(\) => \{\s*try \{ localStorage\.setItem/);});
ok("가로 폰에서 퍼즐판·정비 무대 너비 0 방지",()=>{
  assert.ok(css.includes("max(300px,calc((var(--app-h) - 460px) * 1.5))"));
  assert.ok(css.includes("max(320px,calc((var(--app-h) - 390px) * 1.5))"));});
ok("색칠 도구 열 스크롤 가능",()=>{
  assert.match(css,/\.coloring-side\{justify-content:flex-start;overflow-y:auto\}/);});
ok("미래 카드 라벨 다크 대비",()=>assert.ok(css.includes(".future-card .future-row b{color:#7cc0ff}")));
console.log(`\ncross-audit: ${n} passed`);
