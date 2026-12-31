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

// data quality: spelling charset, ids, emoji duplicates (only ⭐ is shared on purpose)
const ids=new Set();
for(const c of CATEGORIES){
  assert(!ids.has(c.id),"duplicate category id "+c.id); ids.add(c.id);
  assert(/^[a-z]+$/.test(c.id),"category id charset "+c.id);
  for(const [emoji,k,e] of c.words){
    assert(/^[가-힣 ]+$/.test(k),"ko charset "+k);
    assert(/^[A-Za-z][A-Za-z -]*$/.test(e),"en charset "+e);
    assert(!/  /.test(k)&&!/  /.test(e),"double space "+k+"/"+e);
  }
}
const emojiUse=new Map();
for(const c of CATEGORIES)for(const w of c.words){
  if(!emojiUse.has(w[0]))emojiUse.set(w[0],[]);
  emojiUse.get(w[0]).push(w[1]);
}
for(const [emoji,words] of emojiUse)
  assert(words.length===1||emoji==="⭐","emoji reused: "+emoji+" "+words.join(","));
console.log("data quality tests passed");

// voice choice: exact language beats prefix, default voice preferred
const {chooseVoice,sanitizePos}=require("../app.js");
const voices=[
  {lang:"en-GB",name:"gb",default:true},
  {lang:"en-US",name:"us-a",default:false},
  {lang:"en-US",name:"us-b",default:true},
  {lang:"ko-KR",name:"ko",default:false}
];
assert.strictEqual(chooseVoice(voices,"en-US").name,"us-b");
assert.strictEqual(chooseVoice(voices,"ko-KR").name,"ko");
assert.strictEqual(chooseVoice(voices,"fr-FR"),null);
assert.strictEqual(chooseVoice([],"ko-KR"),null);
assert.strictEqual(chooseVoice(null,"ko-KR"),null);
assert.strictEqual(chooseVoice([{lang:"en",name:"bare"}], "en-US").name,"bare");
console.log("voice tests passed");

// saved position: corrupted / out-of-range state must not break startup
assert.strictEqual(sanitizePos(null),null);
assert.strictEqual(sanitizePos("junk"),null);
assert.strictEqual(sanitizePos({cat:"nope",page:3}),null);
assert.deepStrictEqual(sanitizePos({cat:"animal",page:5}),{cat:0,page:5});
assert.deepStrictEqual(sanitizePos({cat:"animal",page:999}),{cat:0,page:15});
assert.deepStrictEqual(sanitizePos({cat:"animal",page:-2}),{cat:0,page:0});
assert.deepStrictEqual(sanitizePos({cat:"animal",page:"abc"}),{cat:0,page:0});
assert.deepStrictEqual(sanitizePos({cat:"vehicle",page:"6"}),{cat:3,page:6});
console.log("saved-position tests passed");
