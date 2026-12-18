import assert from 'node:assert';
import { readFileSync } from 'node:fs';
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
ok('스프레드 7종 자리 수·설명·자리 키', ()=>{
  assert.deepEqual(Object.keys(SPREADS),
    ['one','three','relationship','choice','career','horseshoe','celtic']);
  const counts={one:1,three:3,relationship:5,choice:5,career:5,horseshoe:7,celtic:10};
  for(const [id,count] of Object.entries(counts)){
    assert.equal(SPREADS[id].id,id);
    assert.equal(SPREADS[id].count,count,id);
    assert.ok(SPREADS[id].name && SPREADS[id].desc, id);
  }
  // 기존 기록 호환: 옛 스프레드 id와 장수가 그대로여야 한다
  assert.equal(SPREADS.one.count,1); assert.equal(SPREADS.three.count,3); assert.equal(SPREADS.celtic.count,10);
  const allKeys=[];
  for(const sp of Object.values(SPREADS)){
    assert.equal(sp.positions.length, sp.count, sp.id);
    assert.equal(new Set(sp.positions.map(p=>p.key)).size, sp.count, sp.id+' 자리 키 중복');
    assert.equal(new Set(sp.positions.map(p=>p.name)).size, sp.count, sp.id+' 자리 이름 중복');
    for(const p of sp.positions){ assert.ok(p.key && p.name && p.meaning); allKeys.push(p.key); }
  }
  assert.equal(new Set(allKeys).size, allKeys.length, '스프레드 간 자리 키 중복');
  assert.deepEqual(SPREADS.relationship.positions.map(p=>p.name),
    ['나','상대','관계의 현재','장애물','앞으로 어떻게 될지']);
  assert.deepEqual(SPREADS.choice.positions.map(p=>p.name),
    ['선택 A의 장점','선택 A의 단점','선택 B의 장점','선택 B의 단점','조언']);
  assert.deepEqual(SPREADS.career.positions.map(p=>p.name),
    ['나의 강점','보완할 점','다가오는 기회','넘어야 할 벽','진로 방향']);
  assert.deepEqual(SPREADS.horseshoe.positions.map(p=>p.name),
    ['과거','현재','숨은 영향','장애물','주변 환경','조언','결과']);
});
ok('기본 스프레드는 과거·현재·미래 3장', ()=>{
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.ok(app.includes("let selSpread = 'three';"), '기본값 three 아님');
  assert.ok(app.includes('spread-count') && app.includes('${sp.count}장'), '장수 표시 없음');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.ok(css.includes('.spread-row{display:grid;grid-template-columns:repeat(4,1fr)'));
  assert.ok(css.includes('@media (max-width:560px)') && css.includes('.spread-row{grid-template-columns:repeat(2,1fr)'));
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('tarot-plain2-20261218') && !html.includes('tarot-plain20261218?'));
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
ok('전 스프레드 자리 해석이 자리마다 다름 (정/역방향)', ()=>{
  for(const sp of Object.values(SPREADS)){
    for(const reversed of [false,true]){
      const pick = {card: deck.find(c=>c.id==='major-16'), reversed};
      const texts = sp.positions.map(pos=>positionReading(pick, pos, 'general'));
      assert.equal(new Set(texts).size, sp.count, `${sp.id} reversed=${reversed}`);
      for(const t of texts) assert.ok(t.includes('탑') && t.length>60, sp.id);
    }
  }
});
ok('전 스프레드 종합 리딩 생성 (자리·카드 인용, 조언)', ()=>{
  for(const sp of Object.values(SPREADS)){
    const picks = shuffleDeck(deck, rngFromSeed(hashSeed(sp.id))).slice(0, sp.count);
    const s = summarize('어떻게 될까요?', sp, picks, 'general');
    assert.ok(s.split('\n\n').length>=3, sp.id+' 문단 수');
    assert.ok(s.includes('어떻게 될까요?'), sp.id);
    assert.ok(s.includes(picks[0].card.name) && s.includes(picks[sp.count-1].card.name), sp.id);
    assert.ok(s.includes('지금 할 일'), sp.id);
    assert.ok(!s.includes('undefined') && !s.includes('NaN'), sp.id);
  }
  // 스프레드별 핵심 비교 문단
  const byId = id => deck.find(c=>c.id===id);
  const rel = ['cups-2','cups-3','major-6','swords-5','cups-10'].map(id=>({card:byId(id),reversed:false}));
  assert.ok(summarize('', SPREADS.relationship, rel, 'love').includes('두 사람을 나란히'));
  const choice = ['major-19','swords-10','cups-3','pentacles-5','major-17'].map(id=>({card:byId(id),reversed:false}));
  const cs = summarize('', SPREADS.choice, choice, 'general');
  assert.ok(cs.includes('선택 A는') && cs.includes('선택 B는') && cs.includes('선택 A 쪽'), cs);
  const career = ['wands-8','swords-7','pentacles-3','major-16','major-21'].map(id=>({card:byId(id),reversed:false}));
  assert.ok(summarize('', SPREADS.career, career, 'work').includes('일 쪽으로 정리하면'));
  const horse = shuffleDeck(deck, rngFromSeed(11)).slice(0,7);
  const hs = summarize('', SPREADS.horseshoe, horse, 'general');
  assert.ok(hs.includes('겉으로 안 보이는 영향') && hs.includes('장애물 자리'), hs);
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
  assert.ok(s.includes('지금 할 일'));
  const s1 = summarize('', SPREADS.one, picks.slice(0,1), 'general');
  assert.ok(s1.split('\n\n').length>=2 && s1.length>100);
});
ok('종합 리딩: 슈트 우세·메이저 비중·역방향 분석', ()=>{
  const byId = id => deck.find(c=>c.id===id);
  const cupsHeavy = ['cups-2','cups-3','cups-10'].map(id=>({card:byId(id), reversed:false}));
  const s = summarize('연애가 잘될까요?', SPREADS.three, cupsHeavy, 'love');
  assert.ok(s.includes('컵)'), s);
  assert.ok(s.includes('마이너') || s.includes('메이저'));
  const majorHeavy = ['major-0','major-17','major-21'].map(id=>({card:byId(id), reversed:true}));
  const s2 = summarize('', SPREADS.three, majorHeavy, 'general');
  assert.ok(s2.includes('큰 카드(메이저)가 3장'));
  assert.ok(s2.includes('모두 거꾸로'));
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
  assert.ok(t.includes('건강 쪽으로 보면'));
  assert.ok(!t.includes(pick.card.interp.advice));
});
ok('같은 카드 그림을 여러 번 그려도 그라데이션 ID가 겹치지 않음', ()=>{
  const c = deck.find(x=>x.id==='major-17');
  const ids = [cardArt(c), cardArt(c), cardArt(c)].map(a=>a.match(/id="(bg-[^"]+)"/)[1]);
  assert.equal(new Set(ids).size, 3);
});

ok('쉬운 말: 금지 전문용어 없음 + 구조 제목', ()=>{
  const banned = ['기운','응축','슈트 우세','흐름의 결','수렴','관통','드리웁','아르카나','무의식','내면의 목소리','상징합니다','에너지','사슬','자각','해방의 시작','방향을 비추는','거울일 뿐','당신의 몫','건네는 조언','자기 성찰','마음에 새기','비춰 드립니다','생각을 정리하는 도구'];
  // 카드 이름 '운명의 수레바퀴'는 이름이라 제외하고 검사
  const check = (label, text)=>{
    const t = String(text).replace(/운명의 수레바퀴/g,'');
    for(const w of banned) assert.ok(!t.includes(w), `${label}: 금지어 "${w}" 포함`);
  };
  for(const c of deck){
    for(const f of ['up','rev','love','work','money','advice']) check(`${c.id}.${f}`, c.interp[f]);
    check(c.id+'.keywords', c.keywords); check(c.id+'.core', c.upShort+' '+c.revShort);
  }
  for(const sp of Object.values(SPREADS)){
    check(sp.id+'.desc', sp.desc);
    for(const pos of sp.positions){
      check(sp.id+'.'+pos.key, pos.meaning);
      for(const reversed of [false,true]){
        const t = positionReading({card:deck[16], reversed}, pos, 'general');
        check(sp.id+'.'+pos.key+'.reading', t);
        assert.ok(t.includes('쉽게 말하면'), sp.id+' '+pos.key);
      }
    }
    const picks = shuffleDeck(deck, rngFromSeed(hashSeed('plain-'+sp.id))).slice(0, sp.count);
    const sum = summarize('이직해도 될까요?', sp, picks, 'work');
    check(sp.id+'.summary', sum);
    for(const h of ['한마디로','카드가 말하는 것','지금 할 일','조심할 점'])
      assert.ok(sum.includes(h), sp.id+' 제목 없음: '+h);
  }
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  for(const h of ['핵심 한 줄','이 자리는 무슨 뜻인가요','지금은 어떤 상황인가요','분야별로 보면','이렇게 해보세요','조심할 점'])
    assert.ok(app.includes(h), '화면 제목 없음: '+h);
});


ok('옛 해석 문장이 어디에도 남지 않음 (전 파일·전 조합 검사)', ()=>{
  const banned = ['사슬','자각','해방의 시작','방향을 비추는','거울일 뿐','당신의 몫','건네는 조언','기운','상징합니다','에너지','내면의 목소리','자기 성찰','생각을 정리하는 도구'];
  const check = (label, text)=>{
    const t = String(text).replace(/운명의 수레바퀴/g,'');
    for(const w of banned) assert.ok(!t.includes(w), `${label}: 금지어 "${w}" 포함`);
  };
  // 소스 파일 전체 (주석 포함) 검사: 옛 필드가 남아 있으면 여기서 걸린다
  for(const f of ['data.js','logic.js','app.js','index.html','README.md',
      'readings-major.js','readings-wands.js','readings-cups.js','readings-swords.js','readings-pentacles.js']){
    check(f, readFileSync(new URL('../'+f, import.meta.url), 'utf8'));
  }
  // 옛 필드 자체가 없어야 한다
  for(const c of deck){
    assert.ok(!('detail' in c) && !('upright' in c) && !('reversed' in c), c.id+' 옛 필드 남음');
    check(c.id+'.keywords', c.keywords);
    // 조언은 완전한 문장: 마침표로 끝나고, 조각으로 시작하지 않는다
    assert.ok(c.advice.trim().endsWith('.'), c.id+' 조언 마침표 없음: '+c.advice);
    assert.ok(c.advice.trim().length>=20, c.id+' 조언 너무 짧음');
    assert.ok(!/^(마세요|하세요|입니다|합니다|됩니다)[.]/.test(c.advice.trim()), c.id+' 조언이 조각으로 시작');
    for(const f of ['up','rev','love','work','money','advice']) check(`${c.id}.${f}`, c.interp[f]);
  }
  // 모든 카드 x 모든 자리 x 모든 분야 자리 해석 + 스프레드별 종합(카드 회전) 검사
  for(const sp of Object.values(SPREADS)){
    for(const pos of sp.positions)
      for(const c of deck)
        for(const reversed of [false,true])
          check(`${sp.id}.${pos.key}.${c.id}`, positionReading({card:c, reversed}, pos, 'general'));
    for(let start=0; start<deck.length; start+=7){
      const picks = Array.from({length:sp.count}, (_,i)=>({card:deck[(start+i)%deck.length], reversed:i%2===0}));
      const sum = summarize('어떻게 하면 좋을까요?', sp, picks, 'general');
      check(sp.id+'.summary'+start, sum);
      assert.ok(sum.includes('카드는 참고만 하세요. 결정은 직접 하시는 게 좋습니다.'), sp.id+' 마무리 문장 없음');
      assert.ok(!/(^|\n)마세요[.]/.test(sum), sp.id+' 조각 문장');
    }
  }
});

console.log(`\n${n} passed`);
