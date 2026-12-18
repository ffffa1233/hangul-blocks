import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { buildDeck, SPREADS, CATEGORIES } = require('../data.js');
const { shuffleDeck, dailyCard, summarize, positionReading, rngFromSeed, hashSeed } = require('../logic.js');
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
ok('78장 전부 고유 상세 해석 (정/역 3문장 이상, 영역별 한줄, 조언)', ()=>{
  const fields=['up','rev','love','work','money','advice'];
  for(const c of deck){
    assert.ok(c.interp, c.id+' interp 없음');
    for(const f of fields) assert.ok(c.interp[f] && c.interp[f].length>=20, `${c.id}.${f}`);
    assert.ok(c.interp.up.length>=140, c.id+' up 길이 '+c.interp.up.length);
    assert.ok(c.interp.rev.length>=140, c.id+' rev 길이 '+c.interp.rev.length);
    const sentences = t => (t.match(/[.!?。]/g)||[]).length;
    assert.ok(sentences(c.interp.up)>=3, c.id+' up 문장 수');
    assert.ok(sentences(c.interp.rev)>=3, c.id+' rev 문장 수');
    assert.notEqual(c.interp.up, c.interp.rev, c.id);
    assert.equal(c.uprightText, c.interp.up);
    assert.equal(c.reversedText, c.interp.rev);
  }
  for(const f of fields){
    const vals = deck.map(c=>c.interp[f]);
    assert.equal(new Set(vals).size, 78, f+' 중복 해석 존재');
  }
});
ok('스프레드 자리 수·설명·자리 키', ()=>{
  assert.equal(SPREADS.one.count,1);
  assert.equal(SPREADS.three.count,3);
  assert.equal(SPREADS.celtic.count,10);
  for(const sp of Object.values(SPREADS)){
    assert.equal(sp.positions.length, sp.count, sp.id);
    for(const p of sp.positions) assert.ok(p.key && p.name && p.meaning);
  }
});
ok('질문 분야 5종', ()=>{
  assert.deepEqual(Object.keys(CATEGORIES), ['general','love','work','money','health']);
  for(const c of Object.values(CATEGORIES)) assert.ok(c.name && c.desc);
});
ok('같은 카드도 자리마다 다르게 읽힘 (과거/현재/미래/켈틱)', ()=>{
  const pick = {card: deck.find(c=>c.id==='major-16'), reversed:false};
  const texts = ['past','present','future'].map(k=>{
    const pos = SPREADS.three.positions.find(p=>p.key===k);
    return positionReading(pick, pos, 'general');
  });
  assert.equal(new Set(texts).size, 3);
  for(const t of texts) assert.ok(t.includes('탑') && t.length>60);
  const celticTexts = SPREADS.celtic.positions.map(pos=>positionReading(pick, pos, 'general'));
  assert.equal(new Set(celticTexts).size, 10);
  // 역방향도 다르게 읽힘
  const revText = positionReading({card:pick.card, reversed:true}, SPREADS.three.positions[1], 'general');
  assert.notEqual(revText, texts[1]);
  assert.ok(revText.includes('역방향'));
});
ok('카테고리가 자리 해석의 강조를 바꿈', ()=>{
  const pick = {card: deck.find(c=>c.id==='cups-2'), reversed:false};
  const pos = SPREADS.three.positions[1];
  const love = positionReading(pick, pos, 'love');
  const money = positionReading(pick, pos, 'money');
  const general = positionReading(pick, pos, 'general');
  assert.ok(love.includes(pick.card.interp.love));
  assert.ok(money.includes(pick.card.interp.money));
  assert.notEqual(love, money);
  assert.ok(!general.includes(pick.card.interp.love));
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
ok('종합 리딩: 다문단, 실제 카드·자리·질문 인용', ()=>{
  const picks = shuffleDeck(deck, rngFromSeed(42)).slice(0,3);
  const s = summarize('새 일을 시작해도 될까요?', SPREADS.three, picks, 'work');
  const paras = s.split('\n\n');
  assert.ok(paras.length>=3, '문단 수 '+paras.length);
  assert.ok(s.includes('새 일을 시작해도 될까요?'));
  assert.ok(s.includes(picks[0].card.name) && s.includes(picks[2].card.name));
  assert.ok(s.includes('과거') && s.includes('미래'));
  assert.ok(s.includes('조언'));
  const s1 = summarize('', SPREADS.one, picks.slice(0,1), 'general');
  assert.ok(s1.split('\n\n').length>=2 && s1.length>100);
});
ok('종합 리딩: 슈트 우세·메이저 비중·역방향 분석', ()=>{
  const byId = id => deck.find(c=>c.id===id);
  const cupsHeavy = ['cups-2','cups-3','cups-10'].map(id=>({card:byId(id), reversed:false}));
  const s = summarize('연애가 잘될까요?', SPREADS.three, cupsHeavy, 'love');
  assert.ok(s.includes('컵(물)'), s);
  assert.ok(s.includes('마이너') || s.includes('메이저'));
  const majorHeavy = ['major-0','major-17','major-21'].map(id=>({card:byId(id), reversed:true}));
  const s2 = summarize('', SPREADS.three, majorHeavy, 'general');
  assert.ok(s2.includes('메이저 아르카나가 3장'));
  assert.ok(s2.includes('모두 역방향'));
  const celtic = shuffleDeck(deck, rngFromSeed(7)).slice(0,10);
  const s3 = summarize('올해 흐름은?', SPREADS.celtic, celtic, 'money');
  assert.ok(s3.split('\n\n').length>=4);
  assert.ok(s3.includes('가로막는 것'));
});
ok('78장 전부 SVG 그림 생성, 서로 다름', ()=>{
  const arts = deck.map(c=>cardArt(c));
  for(const a of arts) assert.ok(a.startsWith('<svg') && a.includes('</svg>'));
  assert.equal(new Set(arts).size,78);
  assert.ok(cardBack().includes('<svg'));
});
ok('숫자 카드 조사 문법 (완드 3이/6이/10이, 완드 2가)', ()=>{
  const byId = id => deck.find(c=>c.id===id);
  const past = SPREADS.three.positions[0];
  for(const [id,expect] of [['wands-1','완드 에이스가'],['wands-2','완드 2가'],['wands-3','완드 3이'],
      ['wands-6','완드 6이'],['wands-7','완드 7이'],['wands-8','완드 8이'],['wands-10','완드 10이']]){
    const t = positionReading({card:byId(id), reversed:false}, past, 'general');
    assert.ok(t.includes(expect), id+' => '+t.split('.')[0]);
  }
  // 반복 등급: 숫자 조사 + 코트 등급은 숫자가 아닌 이름으로
  const threes = ['wands-3','cups-3','swords-3'].map(id=>({card:byId(id), reversed:false}));
  assert.ok(summarize('', SPREADS.three, threes, 'general').includes('숫자 3이 반복'));
  const queens = ['wands-13','cups-13','swords-13'].map(id=>({card:byId(id), reversed:false}));
  const qs = summarize('', SPREADS.three, queens, 'general');
  assert.ok(qs.includes('퀸 카드가 반복'), qs);
  assert.ok(!qs.includes('숫자 13'));
});
ok('건강 분야 자리 해석에 조언 문장이 중복되지 않음', ()=>{
  const pick = {card: deck.find(c=>c.id==='major-17'), reversed:false};
  const t = positionReading(pick, SPREADS.three.positions[1], 'health');
  assert.ok(t.includes('건강의 관점'));
  assert.ok(!t.includes(pick.card.interp.advice));
});
ok('같은 카드 그림을 여러 번 그려도 그라데이션 ID가 겹치지 않음', ()=>{
  const c = deck.find(x=>x.id==='major-17');
  const ids = [cardArt(c), cardArt(c), cardArt(c)].map(a=>a.match(/id="(bg-[^"]+)"/)[1]);
  assert.equal(new Set(ids).size, 3);
});
console.log(`\n${n} passed`);
