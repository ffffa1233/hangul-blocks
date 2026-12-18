import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { buildDeck, SPREADS } = require('../data.js');
const { shuffleDeck, dailyCard, summarize, rngFromSeed, hashSeed } = require('../logic.js');
const { cardArt, cardBack } = require('../art.js');

let n=0; const ok=(name,fn)=>{fn();n++;console.log('ok -',name);};

const deck = buildDeck();
ok('78장 완성 (메이저 22 + 마이너 56)', ()=>{
  assert.equal(deck.length,78);
  assert.equal(deck.filter(c=>c.arcana==='major').length,22);
  assert.equal(deck.filter(c=>c.arcana==='minor').length,56);
  for(const s of ['wands','cups','swords','pentacles'])
    assert.equal(deck.filter(c=>c.suit===s).length,14,s);
  assert.equal(new Set(deck.map(c=>c.id)).size,78);
  assert.equal(new Set(deck.map(c=>c.name)).size,78);
});
ok('모든 카드에 이름·키워드·정/역방향 해석', ()=>{
  for(const c of deck){
    assert.ok(c.name && c.en && c.keywords, c.id);
    assert.ok(c.uprightText.length>30, c.id+' upright');
    assert.ok(c.reversedText.length>30, c.id+' reversed');
    assert.notEqual(c.uprightText, c.reversedText, c.id);
  }
});
ok('스프레드 자리 수와 설명', ()=>{
  assert.equal(SPREADS.one.count,1);
  assert.equal(SPREADS.three.count,3);
  assert.equal(SPREADS.celtic.count,10);
  for(const sp of Object.values(SPREADS)){
    assert.equal(sp.positions.length, sp.count, sp.id);
    for(const p of sp.positions) assert.ok(p.name && p.meaning);
  }
});
ok('셔플 중복 없음·전부 포함', ()=>{
  for(let t=0;t<20;t++){
    const sh = shuffleDeck(deck, rngFromSeed(hashSeed('s'+t)));
    assert.equal(sh.length,78);
    assert.equal(new Set(sh.map(x=>x.card.id)).size,78);
    for(const x of sh) assert.equal(typeof x.reversed,'boolean');
  }
});
ok('오늘의 카드 날짜 결정성', ()=>{
  const a=dailyCard(deck,'2026-12-18'), b=dailyCard(deck,'2026-12-18'), c=dailyCard(deck,'2026-12-19');
  assert.equal(a.card.id,b.card.id); assert.equal(a.reversed,b.reversed);
  assert.ok(deck.includes(a.card));
});
ok('종합 리딩 문단 생성', ()=>{
  const picks = shuffleDeck(deck, rngFromSeed(42)).slice(0,3);
  const s = summarize('새 일을 시작해도 될까요?', SPREADS.three, picks);
  assert.ok(s.length>80 && s.includes('새 일을 시작해도 될까요?'));
  const s1 = summarize('', SPREADS.one, picks.slice(0,1));
  assert.ok(s1.length>40);
});
ok('78장 전부 SVG 그림 생성, 서로 다름', ()=>{
  const arts = deck.map(c=>cardArt(c));
  for(const a of arts) assert.ok(a.startsWith('<svg') && a.includes('</svg>'));
  assert.equal(new Set(arts).size,78);
  assert.ok(cardBack().includes('<svg'));
});
console.log(`\n${n} passed`);
