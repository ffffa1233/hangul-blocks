import assert from "node:assert";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const I = require("../illustrations.js");
const D = require("../data.js");

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log("ok -", name); };
const EMOJI = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/u;

test("every aircraft type returns a detailed, distinct SVG", () => {
  const seen = new Set();
  for (const type of I.AIRCRAFT_TYPES) {
    const svg = I.aircraft(type);
    assert.match(svg, /^<svg[\s>]/, type);
    assert.ok((svg.match(/<path/g) || []).length >= 4, `${type}: paths`);
    assert.ok(svg.length > 900, `${type}: detailed (${svg.length})`);
    assert.ok(!EMOJI.test(svg), `${type}: no emoji`);
    assert.ok(!seen.has(svg), `${type}: distinct`);
    seen.add(svg);
  }
  assert.ok(I.AIRCRAFT_TYPES.length >= 14);
});

test("signature features per type", () => {
  assert.match(I.aircraft("a380"), /jet-engine/);
  assert.ok((I.aircraft("a380").match(/jet-engine/g) || []).length >= 2);
  assert.match(I.aircraft("dc3"), /propeller/);
  assert.match(I.aircraft("wright"), /propeller/);
  assert.match(I.aircraft("helicopter"), /main-rotor/);
  assert.match(I.aircraft("helicopter"), /tail-rotor/);
  assert.match(I.aircraft("fighter"), /afterburner/);
  assert.match(I.aircraft("drone"), /drone-rotor/);
  assert.match(I.aircraft("airliner"), /beacon/);
  assert.match(I.aircraft("airliner"), /exhaust/);
});

test("every exhibit maps to an illustration", () => {
  for (const a of D.aircraft) {
    const svg = I.aircraftForExhibit(a);
    assert.match(svg, /^<svg[\s>]/, a.id);
    assert.ok(svg.includes(a.name), `${a.id}: labelled`);
    assert.ok(!EMOJI.test(svg), a.id);
  }
});

test("comparison objects, pieces, icons, hero, coloring", () => {
  for (const name of ["bus","train","whale","apt","field","person","tower","terminal","cart","sun","cloud","tree","house","car","bird","bag","pilot"]) {
    const svg = I.objectSvg(name);
    assert.match(svg, /^<svg[\s>]/, name);
    assert.ok(!EMOJI.test(svg), name);
  }
  for (const id of ["wing","wheel","tail","prop","window","engine","door","tower","plane","cart","sun","cloud"]) {
    assert.match(I.piece(id), /^<svg[\s>]/, id);
  }
  for (const name of I.ICON_NAMES) {
    assert.match(I.icon(name), /^<svg[\s>]/, name);
  }
  const hero = I.heroScene();
  assert.match(hero, /hero-plane/);
  assert.match(hero, /hero-cloud/);
  assert.ok(!EMOJI.test(hero));
  const coloring = I.coloringSvg();
  assert.ok((coloring.match(/class="paint"/g) || []).length >= 8);
});

test("no emoji anywhere in UI source files", () => {
  for (const file of ["../index.html", "../app.js", "../data.js", "../illustrations.js", "../styles.css"]) {
    const text = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.ok(!EMOJI.test(text), `${file} still contains emoji`);
    assert.ok(!/\.emoji|emoji:/.test(text), `${file} still references emoji fields`);
  }
});

console.log(`\n${passed} tests passed`);
