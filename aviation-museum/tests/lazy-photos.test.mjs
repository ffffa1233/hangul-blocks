import assert from "node:assert";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(root, "index.html"), "utf8");
const app = readFileSync(join(root, "app.js"), "utf8");
const css = readFileSync(join(root, "styles.css"), "utf8");

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log("ok -", name); };

test("first paint does not wait for photo data files", () => {
  // No synchronous photos1~3.js script tags in index.html.
  assert.ok(!/<script[^>]+src="photos[123]\.js/.test(html), "sync photo script tag remains");
  assert.ok(!html.includes("photos.js"), "unused photos.js referenced");
  // app.js still loads (synchronously, after data/docent) and is versioned.
  assert.match(html, /<script src="app\.js\?v=crossaudit20261217"><\/script>/);
  assert.match(html, /styles\.css\?v=crossaudit20261217/);
  assert.ok(!html.includes("sidecontrols20261214"), "old asset version remains");
});

test("static HTML never requests images/*.jpg before photos arrive", () => {
  assert.ok(!/src="images\//.test(html), "static img would 404 on the live site");
  const keys = [...html.matchAll(/data-photo-key="([a-z0-9-]+)"/g)].map(m => m[1]);
  assert.equal(keys.length, 20, "every static photo carries its key");
  assert.ok(keys.includes("boeing747"), "hero key present");
  assert.match(html, /class="photo-pending"/);
  // every static key exists in the photo data files kept in the repo
  const photos = [1, 2, 3].map(i => readFileSync(join(root, `photos${i}.js`), "utf8")).join("");
  for (const k of keys) assert.ok(photos.includes(`"${k}"`), `${k} embedded`);
});

test("photo data loads dynamically in parallel, hero file first", () => {
  assert.match(app, /PHOTO_FILES = \["photos2\.js", "photos1\.js", "photos3\.js"\]/);
  assert.match(app, /document\.createElement\("script"\)/);
  assert.match(app, /script\.async = true/);
  assert.match(app, /startLazyPhotoLoading\(\);/);
  // each file applies on its own arrival, not after all three
  assert.match(app, /script\.onload = \(\) => \{[\s\S]*?refreshArrivedPhotos\(\)/);
  // failure retries, then leaves a visible retry instead of silence
  assert.match(app, /attempt < 3/);
  assert.match(app, /사진을 못 불러왔어요\. 눌러서 다시 시도/);
});

test("placeholder instead of images/*.jpg until a photo arrives", () => {
  assert.match(app, /PHOTO_PLACEHOLDER = "data:image\/gif;base64,/);
  assert.match(app, /return photoReady\(key\) \? window\.AircraftPhotos\[key\] : PHOTO_PLACEHOLDER;/);
  // photoSrc must never fall back to the raw images/ path (live 404)
  assert.ok(!app.includes("|| path"), "photoSrc raw-path fallback remains");
  // every generated img carries its key for the arrival refresh
  assert.match(app, /data-photo-key="\$\{key\}"/);
  assert.match(app, /function setPhotoImg\(img, path\)/);
  // the only <img ... src="${photoSrc...}"> left is photoImg itself (keyed)
  assert.equal((app.match(/<img[^`]*src="\$\{photoSrc/g) || []).length, 1);
});

test("arrival refresh covers imgs, puzzle SVG, canvases, coloring, hidden", () => {
  assert.match(app, /img\[data-photo-key\]/);
  assert.match(app, /image\[data-photo-key\]/); // jigsaw piece SVG <image>
  assert.match(app, /<image data-photo-key="\$\{photoKey\}"/);
  assert.match(app, /Object\.keys\(photoImages\)/); // cached canvas backgrounds
  assert.match(app, /redrawPhotoCanvases\(\)/);
  for (const step of ["principle-lab", "principle-bernoulli", "engine-cutaway", "engine-bypass", "engine-thrust"]) {
    assert.ok(app.includes(`"${step}"`), step);
  }
  assert.match(app, /setPhotoImg\(\$\("#coloringLineArt"\)/);
  assert.match(app, /onPhotosArrived\(updateHiddenPhotoWaiting\)/);
  assert.match(app, /onPhotosArrived\(updatePhotoWaiting\)/); // per-puzzle
  // puzzle/hidden are unplayable with a notice until their photo arrives,
  // and are enabled in place (no rebuild that would lose progress)
  assert.match(app, /사진이 오고 있어요\. 잠깐만 기다려 주세요\./);
  assert.match(app, /piece\.disabled = waiting/);
  assert.ok(!/onPhotosArrived\([^)]*build/.test(app), "arrival must not rebuild puzzles");
});

test("loading pill stays small and off the bottom nav / pictures", () => {
  assert.match(css, /\.photo-status\{position:fixed;top:calc\(8px \+ env\(safe-area-inset-top\)\)/);
  assert.match(css, /\.photo-status\{[^}]*pointer-events:none/);
  assert.match(css, /\.photo-status-retry\{pointer-events:auto/);
  assert.match(css, /img\.photo-pending\{background:linear-gradient/);
  assert.match(css, /#coloringLineArt\.photo-pending,\.puzzle-silhouette\.photo-pending\{background:transparent\}/);
});

console.log(`\n${passed} tests passed`);
