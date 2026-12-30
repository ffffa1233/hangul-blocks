const assert=require("assert");
const {CATEGORIES}=require("../app.js");
let total=0; const ko=new Set(), en=new Set();
assert(CATEGORIES.length>=17,"categories >=17");
for(const c of CATEGORIES){
  assert(c.name&&c.emoji,"category label "+c.id);
  assert(c.words.length>=12,c.id+" >=12 words, got "+c.words.length);
  assert.strictEqual(c.words.length%2,0,c.id+" even count, got "+c.words.length);
  for(const w of c.words){
    assert.strictEqual(w.length,3,JSON.stringify(w));
    const [emoji,k,e]=w;
    assert(emoji&&emoji.trim(),"emoji missing "+k);
    assert(k&&k.trim(),"ko missing");
    assert(e&&e.trim(),"en missing "+k);
    assert(!ko.has(k),"duplicate ko "+k); ko.add(k);
    assert(!en.has(e.toLowerCase()),"duplicate en "+e); en.add(e.toLowerCase());
    total++;
  }
}
assert(total>=100,"total >=100, got "+total);
console.log("categories:",CATEGORIES.map(c=>c.name+" "+c.words.length).join(", "));
console.log("total words:",total);
console.log("all tests passed");
// pagination (book spread)
const {pageCount,clampStart,alignStart}=require("../app.js");
assert.strictEqual(pageCount(16,1),16);
assert.strictEqual(pageCount(16,2),8);
assert.strictEqual(pageCount(15,2),8);
assert.strictEqual(alignStart(3,16,2),2);
assert.strictEqual(alignStart(15,16,2),14);
assert.strictEqual(alignStart(99,15,2),14);
assert.strictEqual(clampStart(-5,16,1),0);
console.log("pagination tests passed");
