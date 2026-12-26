'use strict';
/* 화학 실습실: 50개 실습, 각 실습은 조작 변수와 실제 계산/시뮬레이션 결과를 가진다. */
const DATA = (typeof CHEM_DATA !== 'undefined') ? CHEM_DATA
  : (typeof require !== 'undefined' ? require('./data.js') : null);

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const r1=v=>Math.round(v*10)/10, r2=v=>Math.round(v*100)/100;
const fmt=(v,d=1)=>Number(v).toLocaleString('ko-KR',{maximumFractionDigits:d,minimumFractionDigits:0});

/* ---------- 계산 엔진 ---------- */
const SOLUBILITY_CURVE={ // g/물100g, 온도별 근사
  '소금':[[0,35.7],[20,36],[40,36.6],[60,37.3],[80,38.4]],
  '설탕':[[0,179],[20,204],[40,238],[60,289],[80,360]],
  '질산칼륨':[[0,13],[20,32],[40,64],[60,110],[80,169]]};
function solubilityAt(kind,temp){
  const pts=SOLUBILITY_CURVE[kind]; if(!pts) return 0;
  if(temp<=pts[0][0]) return pts[0][1];
  for(let i=1;i<pts.length;i++){ if(temp<=pts[i][0]){
    const [t0,v0]=pts[i-1],[t1,v1]=pts[i]; return v0+(v1-v0)*(temp-t0)/(t1-t0);} }
  return pts[pts.length-1][1];
}
function indicatorColor(ph){ // 만능지시약 근사
  const stops=[[0,'#d32f2f'],[2,'#e64a19'],[4,'#f9a825'],[6,'#c0ca33'],[7,'#43a047'],[9,'#00897b'],[11,'#1e88e5'],[13,'#5e35b1'],[14,'#6a1b9a']];
  for(let i=1;i<stops.length;i++) if(ph<=stops[i][0]) return stops[i-1][1];
  return stops[stops.length-1][1];
}
function cabbageColor(ph){
  if(ph<3) return '#c2185b'; if(ph<5) return '#7b1fa2'; if(ph<7) return '#3949ab';
  if(ph<8) return '#00897b'; if(ph<10) return '#43a047'; if(ph<12) return '#c0ca33'; return '#f9a825';
}
const COMPOSITION={H2:{H:2},O2:{O:2},H2O:{H:2,O:1},CH4:{C:1,H:4},CO2:{C:1,O:2},N2:{N:2},NH3:{N:1,H:3},
  Fe:{Fe:1},Fe2O3:{Fe:2,O:3},CaCO3:{Ca:1,C:1,O:3},HCl:{H:1,Cl:1},CaCl2:{Ca:1,Cl:2}};
function countAtoms(speciesKeys,coeffs,split){
  const left={},right={};
  speciesKeys.forEach((k,i)=>{ const tgt=i<split?left:right;
    for(const [el,n] of Object.entries(COMPOSITION[k])) tgt[el]=(tgt[el]||0)+n*coeffs[i]; });
  return {left,right};
}
function isBalanced(speciesKeys,coeffs,split){
  const {left,right}=countAtoms(speciesKeys,coeffs,split);
  const els=new Set([...Object.keys(left),...Object.keys(right)]);
  return [...els].every(el=>(left[el]||0)===(right[el]||0));
}
const BALANCE_KEYS=[['H2','O2','H2O'],['CH4','O2','CO2','H2O'],['N2','H2','NH3'],['Fe','O2','Fe2O3'],['CaCO3','HCl','CaCl2','H2O','CO2']];
const ATOMIC_MASS={H:1,C:12,N:14,O:16,Na:23,Cl:35.5,Ca:40,Fe:56};
const MOLAR={ '물 H₂O':{f:{H:2,O:1}},'이산화탄소 CO₂':{f:{C:1,O:2}},'메테인 CH₄':{f:{C:1,H:4}},
  '암모니아 NH₃':{f:{N:1,H:3}},'포도당 C₆H₁₂O₆':{f:{C:6,H:12,O:6}},'염화나트륨 NaCl':{f:{Na:1,Cl:1}}};
function molarMass(formula){ return Object.entries(formula).reduce((s,[el,n])=>s+ATOMIC_MASS[el]*n,0); }
const FLAME={'나트륨':'#f9a825','칼륨':'#8e24aa','칼슘':'#e64a19','구리':'#00897b','리튬':'#d32f2f','스트론튬':'#c62828'};
const FLAME_NAME={'나트륨':'노란색','칼륨':'보라색','칼슘':'주황빛 붉은색','구리':'청록색','리튬':'붉은색','스트론튬':'진한 붉은색'};
const REACTIVITY=['칼륨','나트륨','칼슘','마그네슘','아연','철','납','구리','은','금'];
const ELECTRODE_POTENTIAL={'아연':-0.76,'철':-0.44,'구리':0.34,'은':0.80};

/* 각 calc는 {big, rows:[[항목,값]], note, viz:{type,...}} 반환 */
const CALC={
state:v=>{const t=v.temp,phase=t<0?'고체(얼음)':t<100?'액체(물)':'기체(수증기)';
  const speed=r2(0.2+Math.max(0,t+20)/40);
  return{big:`${t}℃ · ${phase}`,rows:[['입자 운동 속도(상대값)',speed],['입자 사이 거리',t<0?'가깝고 규칙적':t<100?'가깝지만 흐름':'멀고 자유로움']],
  note:t<0?'입자가 제자리에서 떨기만 합니다.':t<100?'입자가 서로 스치며 흐릅니다.':'입자가 빈 공간을 날아다닙니다.',
  viz:{type:'particles',speed,spread:t<0?0.15:t<100?0.45:1,color:'#3d7ea6',label:phase}};},
diffusion:v=>{const time=r1(30*v.dist*v.dist/(1+v.temp/10));
  return{big:`퍼지는 데 약 ${fmt(time)}초`,rows:[['온도',v.temp+'℃'],['거리',v.dist+'m'],['입자 속도(상대값)',r2(1+v.temp/25)]],
  note:'거리가 두 배면 시간은 약 네 배로 늘어납니다(확산 모형).',viz:{type:'particles',speed:0.5+v.temp/30,spread:1,color:'#7a5aa0',label:'향기 입자 확산'}};},
evaporation:v=>{const rate=r2(v.area*(0.02+v.temp*0.004)*(1+v.wind*0.35));
  return{big:`1시간에 약 ${fmt(rate)}g 증발`,rows:[['표면 넓이',v.area+'cm²'],['온도',v.temp+'℃'],['바람',v.wind+'단계']],
  note:'넓게 펴고 따뜻하게 하고 바람을 쐬면 빨리 마릅니다.',viz:{type:'beaker',fill:0.55,color:'#7fb3d5',bubbles:Math.round(rate),label:'표면에서 입자가 날아갑니다'}};},
condensation:v=>{const dew=r1(v.air-(100-v.hum)/5);const form=v.cup<=dew;
  return{big:form?'이슬이 맺힙니다':'아직 맺히지 않습니다',rows:[['이슬점',dew+'℃'],['컵 표면 온도',v.cup+'℃'],['습도',v.hum+'%']],
  note:form?'컵 표면이 이슬점보다 차가워 수증기가 물방울이 됩니다.':'컵을 이슬점보다 차갑게 해 보세요.',
  viz:{type:'beaker',fill:0.7,color:'#a8c8e0',bubbles:0,drops:form?26:0,label:form?'컵 겉에 물방울':'물방울 없음'}};},
expansion:v=>{const alpha={'철':12e-6,'알루미늄':23e-6,'구리':17e-6}[v.mat];
  const dl=v.len*alpha*v.dt;
  return{big:`${fmt(dl*10,2)}mm 늘어납니다`,rows:[['재료',v.mat],['처음 길이',v.len+'cm'],['온도 변화',v.dt+'℃'],['늘어난 길이',fmt(dl,4)+'cm']],
  note:'알루미늄이 철보다 약 두 배 더 늘어납니다.',viz:{type:'bars',items:[['처음',v.len],['늘어난 뒤',r2(v.len+dl)]],unit:'cm',label:'막대 길이'}};},
boyle:v=>{const vol=r2(v.vol0/v.press);
  return{big:`부피 ${fmt(vol,2)}L`,rows:[['압력',v.press+'기압'],['처음 부피',v.vol0+'L'],['압력×부피',fmt(v.press*vol,2)]],
  note:'압력이 두 배면 부피는 절반이 됩니다.',viz:{type:'beaker',fill:clamp(vol/12,0.08,0.95),color:'#90caf9',bubbles:8,label:'기체 부피'}};},
charles:v=>{const vol=r2(v.vol0*(273+v.temp)/273);
  return{big:`부피 ${fmt(vol,2)}L`,rows:[['온도',v.temp+'℃'],['절대온도',(273+v.temp)+'K'],['처음 부피(0℃)',v.vol0+'L']],
  note:'섭씨 온도가 아니라 절대온도에 비례합니다.',viz:{type:'beaker',fill:clamp(vol/12,0.08,0.95),color:'#ffcc80',bubbles:8,label:'데운 기체 부피'}};},
dissolve:v=>{const per100=solubilityAt(v.kind,v.temp);const max=per100*v.water/100;
  const dissolved=Math.min(v.solute,max),left=r1(v.solute-dissolved);
  const conc=r1(dissolved/(v.water+dissolved)*100);
  return{big:left>0?`${fmt(left)}g이 녹지 않고 남습니다`:'모두 녹았습니다',
  rows:[['녹을 수 있는 최대량',fmt(max)+'g'],['실제로 녹은 양',fmt(dissolved)+'g'],['농도',conc+'%'],['상태',left>0?'포화 용액':'불포화 용액']],
  note:left>0?'포화 상태라 더 넣어도 녹지 않습니다. 물을 늘리거나 온도를 올려 보세요.':'아직 더 녹을 수 있습니다.',
  viz:{type:'beaker',fill:0.65,color:'#bfe3dd',bubbles:4,precipitate:clamp(left/60,0,1),label:v.kind+' 용액'}};},
concentration:v=>{const c=r1(v.solute/(v.solute+v.water)*100);
  return{big:`농도 ${c}%`,rows:[['녹인 물질',v.solute+'g'],['물',v.water+'g'],['용액 전체',(v.solute+v.water)+'g']],
  note:'농도 = 녹인 물질 ÷ 용액 전체 × 100',viz:{type:'beaker',fill:0.65,color:shade('#2e7d6b',clamp(c/40,0.1,1)),bubbles:3,label:'진하기 '+c+'%'}};},
dilution:v=>{const solute=v.conc/100*v.vol;const after=r2(solute/(v.vol+v.add)*100);
  return{big:`희석 뒤 농도 ${after}%`,rows:[['녹은 물질 양',fmt(solute)+'g (변하지 않음)'],['전체 부피',(v.vol+v.add)+'mL']],
  note:'물을 넣어도 녹은 물질의 양은 그대로입니다.',viz:{type:'beaker',fill:clamp((v.vol+v.add)/1000,0.15,0.95),color:shade('#2e7d6b',clamp(after/40,0.08,1)),bubbles:3,label:'희석한 용액'}};},
solubility:v=>{const s=r1(solubilityAt(v.kind,v.temp));
  const pts=[0,20,40,60,80].map(t=>[t+'℃',r1(solubilityAt(v.kind,t))]);
  return{big:`물 100g에 ${s}g까지 녹습니다`,rows:pts.map(p=>[p[0]+' 용해도',p[1]+'g']),
  note:v.kind==='소금'?'소금은 온도가 올라도 용해도가 거의 변하지 않습니다.':'온도가 오르면 녹는 양이 크게 늘어납니다.',
  viz:{type:'graph',points:pts,label:v.kind+' 용해도(g/물100g)',mark:[v.temp+'℃',s]}};},
density:v=>{const d=r2(v.mass/v.vol);const floats=d<1;
  return{big:`밀도 ${d}g/cm³ · ${floats?'뜹니다':d===1?'물속에서 멈춥니다':'가라앉습니다'}`,
  rows:[['질량',v.mass+'g'],['부피',v.vol+'cm³'],['물의 밀도','1.0g/cm³']],
  note:'밀도 = 질량 ÷ 부피. 물(1.0)보다 작으면 뜹니다.',
  viz:{type:'float',density:d,label:floats?'물 위에 뜸':'바닥에 가라앉음'}};},
separation:v=>{const plan={'모래+소금+물':'여과로 모래 분리 → 증발로 소금 얻기','기름+물':'분별 깔때기로 층 분리',
  '철가루+모래':'자석으로 철가루 분리','소금물':'증발(또는 증류)로 소금 얻기'}[v.mix];
  const recovered=r1(v.amount*0.92);
  return{big:plan,rows:[['혼합물 양',v.amount+'g'],['회수 예상량(약 92%)',recovered+'g']],
  note:'실제로는 그릇에 조금씩 남아 100% 회수는 어렵습니다.',viz:{type:'bars',items:[['처음',v.amount],['회수',recovered]],unit:'g',label:'분리 회수량'}};},
chromatography:v=>{const rf=r2(Math.min(v.pigment,v.solvent)/v.solvent);
  return{big:`이동 비율(Rf) ${rf}`,rows:[['용매 이동',v.solvent+'cm'],['색소 이동',fmt(Math.min(v.pigment,v.solvent))+'cm']],
  note:v.pigment>v.solvent?'색소는 용매보다 멀리 갈 수 없어 용매 끝에 모입니다.':'색소마다 Rf가 달라 분리됩니다.',
  viz:{type:'chromato',rf,label:'종이 위 색소 위치'}};},
distillation:v=>{const eth=v.temp>=78?r1(Math.min(50,v.time*(v.temp-70)/4)):0;
  const water=v.temp>=100?r1(v.time*(v.temp-95)/2):0;
  return{big:v.temp<78?'아직 아무것도 끓지 않습니다':water>0?'물까지 함께 나옵니다':'에탄올이 먼저 나옵니다',
  rows:[['모인 에탄올',fmt(eth)+'mL'],['모인 물',fmt(water)+'mL'],['에탄올 끓는점','78℃'],['물 끓는점','100℃']],
  note:'78~95℃ 사이를 유지하면 에탄올만 골라 모을 수 있습니다.',
  viz:{type:'beaker',fill:clamp(eth/60,0.05,0.9),color:'#c5e1a5',bubbles:v.temp>=78?18:0,label:'모인 액체'}};},
acid:v=>{const kind=v.ph<7?'산성':v.ph>7?'염기성':'중성';
  return{big:`pH ${v.ph} · ${kind}`,rows:[['리트머스',v.ph<7?'붉게 변함':v.ph>7?'파랗게 변함':'변화 없음'],
  ['페놀프탈레인',v.ph>=9?'붉게 변함':'무색'],['만능지시약 색','아래 비커 색']],
  note:'pH가 1 작아질 때마다 산성은 10배 강해집니다.',
  viz:{type:'beaker',fill:0.65,color:indicatorColor(v.ph),bubbles:3,label:'만능지시약을 넣은 용액'}};},
neutralization:v=>{const net=v.acid-v.base;const ph=net===0?7:net>0?r1(clamp(7-Math.log10(net+1)*2,1,6.9)):r1(clamp(7+Math.log10(-net+1)*2,7.1,13));
  return{big:`섞은 뒤 pH 약 ${ph}`,rows:[['산',v.acid+'mL'],['염기',v.base+'mL'],['남은 쪽',net>0?'산이 남음':net<0?'염기가 남음':'딱 맞음(중화)']],
  note:'같은 농도끼리 같은 양을 섞으면 중성이 됩니다.',viz:{type:'beaker',fill:0.65,color:indicatorColor(ph),bubbles:6,label:'중화 뒤 용액'}};},
titration:v=>{const conc=r2(v.baseConc*v.baseVol/v.acidVol);
  return{big:`산의 농도 약 ${conc}mol/L`,rows:[['염기 농도',v.baseConc+'mol/L'],['넣은 염기',v.baseVol+'mL'],['산 부피',v.acidVol+'mL']],
  note:'중화 지점에서 산과 염기의 물질량이 같습니다.',viz:{type:'beaker',fill:0.6,color:'#f8bbd0',bubbles:2,label:'지시약 색이 바뀌는 지점'}};},
cabbage:v=>{const name=v.ph<3?'붉은색':v.ph<5?'보라색':v.ph<7?'파란색':v.ph<8?'청록색':v.ph<10?'초록색':v.ph<12?'노란 초록':'노란색';
  return{big:`pH ${v.ph} · ${name}`,rows:[['레몬즙','pH 약 2 · 붉은색'],['물','pH 7 · 청록색'],['비누물','pH 약 10 · 초록~노란색']],
  note:'집에서 양배추를 끓인 물로 직접 확인할 수 있습니다.',viz:{type:'beaker',fill:0.65,color:cabbageColor(v.ph),bubbles:3,label:'양배추 지시약'}};},
acidrain:v=>{const ph=r1(clamp(5.6-v.so2/25+v.rain/200,3.2,5.6));
  return{big:`빗물 pH 약 ${ph}`,rows:[['정상 빗물','pH 약 5.6'],['산성비 기준','pH 5.6 미만'],['이산화황 배출',v.so2+'단위']],
  note:'배출을 줄이는 것이 산성비를 막는 가장 확실한 방법입니다.',
  viz:{type:'beaker',fill:clamp(v.rain/220,0.15,0.95),color:indicatorColor(ph),bubbles:0,drops:20,label:'빗물'}};},
antacid:v=>{const neutral=Math.min(v.acid,v.tablet*18);const left=v.acid-neutral;
  return{big:left<=0?'위산이 모두 중화됐습니다':`위산 ${left}단위가 남았습니다`,
  rows:[['위산',v.acid+'단위'],['제산제',v.tablet+'알'],['중화된 양',neutral+'단위']],
  note:'실제 약은 정해진 양만 먹어야 합니다. 이 화면은 원리 모형입니다.',
  viz:{type:'beaker',fill:0.6,color:indicatorColor(left<=0?7:3),bubbles:v.tablet*4,label:'위 속 모형'}};},
gas:v=>{const molSoda=v.soda/84, molAcid=v.vinegar*0.05/60; // 식초 5% 가정
  const mol=Math.min(molSoda,molAcid); const vol=r2(mol*24);
  return{big:`이산화탄소 약 ${fmt(vol,2)}L 발생`,rows:[['베이킹소다',v.soda+'g ('+r2(molSoda)+'mol)'],
  ['식초 속 아세트산',r2(molAcid)+'mol'],['먼저 떨어지는 쪽',molSoda<molAcid?'베이킹소다':'식초']],
  note:'CH₃COOH + NaHCO₃ → CO₂ + H₂O + CH₃COONa. 기체 1mol은 약 24L입니다.',
  viz:{type:'beaker',fill:0.55,color:'#fff3c4',bubbles:clamp(Math.round(vol*30),4,60),label:'거품 = 이산화탄소'}};},
oxygen:v=>{const mass=v.h2o2*v.conc/100;const mol=mass/34/2;const vol=r2(mol*24*1000);
  return{big:`산소 약 ${fmt(vol)}mL 발생`,rows:[['과산화수소 질량',fmt(mass,2)+'g'],['반응식','2H₂O₂ → 2H₂O + O₂']],
  note:'이산화망가니즈를 넣으면 같은 양이 더 빨리 나옵니다.',
  viz:{type:'beaker',fill:0.55,color:'#dcedc8',bubbles:clamp(Math.round(vol/40),4,50),label:'산소 거품'}};},
hydrogen:v=>{const molZn=v.zn/65, molAcid=v.hcl*0.1; // 염산 1mol/L 가정(mL→mmol/10)
  const mol=Math.min(molZn,molAcid/2000*1000/1000*10/10); const m=Math.min(molZn,v.hcl/1000);
  const vol=r2(m*24);
  return{big:`수소 약 ${fmt(vol,2)}L 발생`,rows:[['아연',v.zn+'g ('+r2(molZn)+'mol)'],['반응식','Zn + 2HCl → ZnCl₂ + H₂']],
  note:'수소는 불이 잘 붙으니 실제 실험에서는 화기를 멀리합니다.',
  viz:{type:'beaker',fill:0.55,color:'#e1f5fe',bubbles:clamp(Math.round(vol*25),4,55),label:'수소 거품'}};},
combustion:v=>{const needO2=v.fuel*4, needMol=v.fuel/16;
  const enough=v.o2>=needO2; const co2=r1(Math.min(v.fuel/16,v.o2/64)*44);
  return{big:enough?'완전 연소합니다':'산소가 모자랍니다(불완전 연소)',
  rows:[['메테인',v.fuel+'g'],['필요한 산소',needO2+'g'],['공급 산소',v.o2+'g'],['생기는 이산화탄소',co2+'g']],
  note:enough?'CH₄ + 2O₂ → CO₂ + 2H₂O':'산소가 모자라면 일산화탄소(CO)가 생겨 위험합니다.',
  viz:{type:'flame',size:clamp(v.o2/needO2,0.15,1.3),color:enough?'#fb8c00':'#78909c',label:enough?'파란 불꽃':'그을음 나는 불꽃'}};},
massconservation:v=>{const total=v.a+v.b;const escaped=v.open.startsWith('뚜껑 열림')?r1(total*0.18):0;
  return{big:`저울 표시 ${fmt(total-escaped)}g`,rows:[['반응 전',total+'g'],['빠져나간 기체',escaped+'g'],['실제 전체 질량',total+'g']],
  note:escaped?'기체까지 모으면 질량은 그대로입니다.':'뚜껑을 닫으면 질량이 변하지 않습니다.',
  viz:{type:'bars',items:[['반응 전',total],['저울 표시',total-escaped]],unit:'g',label:'질량 비교'}};},
ratetemp:v=>{const rate=r2(Math.pow(2,(v.temp-25)/10));const time=r1(60/rate);
  return{big:`반응 속도 약 ${fmt(rate,2)}배`,rows:[['25℃ 기준 속도','1배'],['반응 끝나는 시간',fmt(time)+'초 (25℃에서 60초 가정)']],
  note:'온도 10℃ 오르면 속도가 약 두 배가 되는 반응이 많습니다.',
  viz:{type:'particles',speed:0.4+rate/3,spread:0.8,color:'#ef6c00',label:'입자 충돌'}};},
rateconc:v=>{const formFactor={'큰 덩어리':1,'잘게 부숨':2.5,'가루':6}[v.form];
  const rate=r2(v.conc*formFactor);
  return{big:`상대 반응 속도 ${fmt(rate,2)}배`,rows:[['농도',v.conc+'mol/L'],['고체 모양',v.form],['표면 효과',formFactor+'배']],
  note:'가루는 닿는 면이 넓어 훨씬 빨리 반응합니다.',
  viz:{type:'beaker',fill:0.55,color:'#ffe0b2',bubbles:clamp(Math.round(rate*8),3,60),label:'거품 나는 속도'}};},
catalyst:v=>{const factor={'없음':1,'이산화망가니즈':20,'효소(카탈레이스)':50}[v.cat];
  const vol=r1(v.amount*0.03/34/2*24000);
  return{big:`속도 약 ${factor}배 · 산소 총 ${fmt(vol)}mL`,rows:[['촉매',v.cat],['최종 산소 양',fmt(vol)+'mL (촉매와 무관)']],
  note:'촉매는 속도만 바꾸고 생성물 양은 바꾸지 않습니다.',
  viz:{type:'beaker',fill:0.55,color:'#dcedc8',bubbles:clamp(factor,3,55),label:'산소 거품'}};},
balance:v=>({big:'아래에서 계수를 맞춰 보세요',rows:[['문제',v.q]],note:'양쪽 원자 수가 같아지면 정답입니다.',viz:{type:'balance'},special:'balance'}),
atom:v=>{const el=DATA.elements.find(e=>e[2]===v.p);
  const charge=v.p-v.e;const mass=v.p+v.n;
  return{big:el?`${el[1]}(${el[0]}) · 질량수 ${mass}`:`양성자 ${v.p}개인 원소 · 질량수 ${mass}`,
  rows:[['양성자',v.p+'개'],['중성자',v.n+'개'],['전자',v.e+'개'],['전하',charge>0?'+'+charge:charge<0?''+charge:'0 (중성)'],
  ['상태',charge!==0?'이온':(el&&v.n!==Math.round(el[3])-v.p?'동위원소일 수 있음':'보통 원자')]],
  note:'양성자 수가 원소를 정하고, 전자 수가 전하를 정합니다.',
  viz:{type:'atom',p:v.p,n:v.n,e:v.e,label:el?el[1]:'원자'}};},
isotope:v=>{const avg=r2(12*(100-v.ratio)/100+13*v.ratio/100);
  return{big:`평균 원자량 ${avg}`,rows:[['탄소-12',(100-v.ratio)+'%'],['탄소-13',v.ratio+'%'],['실제 탄소 원자량','약 12.01']],
  note:'실제로는 탄소-13이 약 1%라서 12.01이 됩니다.',viz:{type:'bars',items:[['탄소-12',100-v.ratio],['탄소-13',v.ratio]],unit:'%',label:'동위원소 비율'}};},
shell:v=>{let left=v.z;const shells=[];for(const cap of[2,8,8,18]){const take=Math.min(cap,left);if(take>0)shells.push(take);left-=take;if(!left)break;}
  const el=DATA.elements.find(e=>e[2]===v.z);
  return{big:`${el?el[1]+'('+el[0]+')':'원자번호 '+v.z} · 전자 배치 ${shells.join(', ')}`,
  rows:[['껍질별 전자',shells.join(' / ')],['가장 바깥 전자',shells[shells.length-1]+'개']],
  note:'가장 바깥 전자 수가 성질을 크게 좌우합니다.',viz:{type:'atom',p:v.z,n:Math.max(0,Math.round((el?el[3]:v.z*2))-v.z),e:v.z,label:el?el[1]:'원자'}};},
ion:v=>{const base={'나트륨 Na':11,'마그네슘 Mg':12,'염소 Cl':17,'산소 O':8,'칼슘 Ca':20}[v.el];
  const electrons=base+v.change;const charge=-v.change;
  return{big:`전하 ${charge>0?'+'+charge:charge<0?''+charge:'0'}`,rows:[['원소',v.el],['양성자',base+'개'],['전자',electrons+'개'],
  ['종류',charge>0?'양이온':charge<0?'음이온':'중성 원자']],
  note:'전자를 잃으면 양이온, 얻으면 음이온입니다.',viz:{type:'atom',p:base,n:base,e:electrons,label:v.el}};},
molecule:v=>{const counts={H:v.h,O:v.o,C:v.c,N:v.n};
  const found=DATA.molecules.find(m=>['H','O','C','N'].every(el=>(m.atoms[el]||0)===(counts[el]||0)));
  const total=v.h+v.o+v.c+v.n;
  return{big:found?`${found.name} ${found.formula} 완성`:'아직 알려진 분자가 아닙니다',
  rows:[['원자 구성',`H ${v.h} · O ${v.o} · C ${v.c} · N ${v.n}`],['원자 총수',total+'개']],
  note:found?found.note:'물(H2+O1), 이산화탄소(C1+O2), 메테인(C1+H4), 암모니아(N1+H3)를 만들어 보세요.',
  viz:{type:'molecule',counts,label:found?found.name:'조립 중'}};},
molarmass:v=>{const mm=molarMass(MOLAR[v.mol].f);const mass=r1(mm*v.amount);
  return{big:`분자량 ${mm} · ${v.amount}mol = ${mass}g`,rows:[['물질',v.mol],['1mol 질량',mm+'g']],
  note:'원자량을 모두 더하면 분자량이 됩니다.',viz:{type:'bars',items:[['1mol',mm],[v.amount+'mol',mass]],unit:'g',label:'질량'}};},
mole:v=>{const particles=v.mol*6.02e23;
  const massPerMol={'물':18,'탄소':12,'산소 기체':32,'철':56}[v.sub];
  return{big:`입자 약 ${particles.toExponential(2).replace('e+','×10^')}개`,
  rows:[['물질',v.sub],['양',v.mol+'mol'],['질량',fmt(massPerMol*v.mol)+'g']],
  note:'1몰은 6.02×10²³개로, 아주 큰 수를 묶어 세는 단위입니다.',
  viz:{type:'particles',speed:0.7,spread:0.9,color:'#5e35b1',label:'입자 무리(모형)'}};},
composition:v=>{const f=MOLAR[v.mol].f;const mm=molarMass(f);
  const rows=Object.entries(f).map(([el,n])=>[el+' 비율',r1(ATOMIC_MASS[el]*n/mm*100)+'% · '+fmt(ATOMIC_MASS[el]*n/mm*v.mass)+'g']);
  return{big:`${v.mol} ${v.mass}g의 성분`,rows,note:'시료가 커져도 비율은 같습니다.',
  viz:{type:'bars',items:Object.entries(f).map(([el,n])=>[el,r1(ATOMIC_MASS[el]*n/mm*100)]),unit:'%',label:'질량 비율'}};},
periodic:v=>({big:'원소를 눌러 보세요',rows:[['보기',v.cat]],note:'색은 분류를 나타냅니다.',viz:{type:'periodic'},special:'periodic'}),
flame:v=>{const color=FLAME[v.metal];
  return{big:`${v.metal} · ${FLAME_NAME[v.metal]} 불꽃`,rows:[['시료 양',v.amount+'단위'],['불꽃색',FLAME_NAME[v.metal]]],
  note:'불꽃놀이의 색도 금속 원소가 내는 빛입니다.',viz:{type:'flame',size:0.4+v.amount/10,color,label:v.metal+' 불꽃'}};},
reactivity:v=>{const metalRank=REACTIVITY.indexOf(v.metal);
  const inSolution={'황산구리':'구리','질산은':'은','황산아연':'아연'}[v.solution];
  let result,note;
  if(v.solution==='염산'){ result=metalRank<REACTIVITY.indexOf('구리')?'수소 기체가 발생합니다':'반응이 거의 없습니다';
    note='구리보다 반응성이 큰 금속은 산과 반응해 수소를 냅니다.'; }
  else{ const solRank=REACTIVITY.indexOf(inSolution);
    result=metalRank<solRank?`${inSolution}이(가) 석출됩니다`:'반응이 일어나지 않습니다';
    note=`반응성 순서에서 ${v.metal}은(는) ${inSolution}보다 ${metalRank<solRank?'위라 밀어냅니다':'아래라 밀어내지 못합니다'}.`; }
  return{big:result,rows:[['금속',v.metal],['용액',v.solution],['반응성 순서','마그네슘 > 아연 > 철 > 구리 > 은']],
  note,viz:{type:'beaker',fill:0.6,color:'#90caf9',bubbles:v.solution==='염산'&&metalRank<7?24:3,precipitate:result.includes('석출')?0.5:0,label:'금속 조각과 용액'}};},
trend:v=>{const radius=Math.round(60+v.period*45-v.group*6);
  const examples={2:'리튬 → 네온으로 갈수록 작아짐',3:'나트륨 → 염소로 갈수록 작아짐',4:'칼륨 → 브로민으로 갈수록 작아짐'};
  return{big:`원자 반지름 경향값 약 ${radius}pm`,rows:[['주기',v.period],['족',v.group],['보기',examples[v.period]]],
  note:'아래 주기로 갈수록 껍질이 늘어 원자가 커집니다.',viz:{type:'atom',p:6,n:6,e:6,scale:clamp(radius/160,0.5,1.5),label:'원자 크기(모형)'}};},
electrolysis:v=>{const charge=v.current*v.time*60;const h2=r1(charge/193000*24000);const o2=r1(h2/2);
  return{big:`수소 ${fmt(h2)}mL · 산소 ${fmt(o2)}mL`,rows:[['부피비','수소 : 산소 = 2 : 1'],['전하량',fmt(charge)+'C']],
  note:'음극에서 수소, 양극에서 산소가 생깁니다.',viz:{type:'beaker',fill:0.7,color:'#b3e5fc',bubbles:clamp(Math.round(h2/30),5,55),label:'두 전극에서 거품'}};},
galvanic:v=>{const diff=Math.abs(ELECTRODE_POTENTIAL[v.a]-ELECTRODE_POTENTIAL[v.b]);
  const volt=r2(diff*v.cells);
  return{big:`전압 약 ${volt}V`,rows:[['전극',v.a+' / '+v.b],['전지 하나',r2(diff)+'V'],['직렬 개수',v.cells+'개']],
  note:v.a===v.b?'같은 금속끼리는 전압이 생기지 않습니다.':'반응성 차이가 클수록 전압이 큽니다.',
  viz:{type:'battery',voltage:volt,cells:v.cells,label:'화학 전지'}};},
plating:v=>{const charge=v.current*v.time*60;const mass=r2(charge/193000*63.5);
  return{big:`구리 약 ${mass}g 도금`,rows:[['전하량',fmt(charge)+'C'],['전류',v.current+'A'],['시간',v.time+'분']],
  note:'전류와 시간이 두 배면 도금량도 두 배가 됩니다.',viz:{type:'beaker',fill:0.6,color:'#64b5f6',bubbles:6,label:'황산구리 용액'}};},
battery:v=>{const volt=v.how==='직렬'?r1(v.each*v.cells):v.each;
  const hours=v.how==='직렬'?5:r1(5*v.cells);
  return{big:`전압 ${volt}V`,rows:[['연결',v.how],['전지 개수',v.cells+'개'],['사용 시간(모형)',hours+'시간']],
  note:v.how==='직렬'?'직렬은 전압이 더해집니다.':'병렬은 전압은 같고 오래 갑니다.',
  viz:{type:'battery',voltage:volt,cells:v.cells,label:v.how+' 연결'}};},
heat:v=>{const q=r1(v.mass*4.2*v.dt/1000);
  return{big:`열량 약 ${q}kJ ${v.kind.startsWith('발열')?'나옵니다':'흡수합니다'}`,
  rows:[['물 질량',v.mass+'g'],['온도 변화',v.dt+'℃'],['물의 비열','4.2J/(g·℃)']],
  note:'열량 = 질량 × 비열 × 온도 변화',viz:{type:'graph',points:[['0분',20],['2분',20+v.dt*(v.kind.startsWith('발열')?0.5:-0.5)],['4분',20+v.dt*(v.kind.startsWith('발열')?1:-1)]],label:'온도 변화(℃)'}};},
rust:v=>{const rate={'물+산소':1,'물만(기름막)':0.005,'산소만(건조)':0.012,'소금물+산소':2.5}[v.cond];
  const rust=r1(clamp(rate*v.days*4,0,100));
  return{big:`녹슨 정도 약 ${rust}%`,rows:[['조건',v.cond],['지난 시간',v.days+'일']],
  note:rust<5?'물과 산소 중 하나가 없어 거의 녹슬지 않습니다.':'소금물은 녹을 훨씬 빠르게 합니다.',
  viz:{type:'beaker',fill:0.5,color:shade('#a0522d',clamp(rust/100,0.05,1)),bubbles:0,precipitate:clamp(rust/120,0,0.8),label:'철못 상태'}};},
yeast:v=>{const tempFactor=v.temp<10?0.1:v.temp<=40?0.4+v.temp/50:v.temp>=55?0.02:0.6;
  const co2=r1(v.sugar*0.25*tempFactor*v.time/30);
  return{big:`이산화탄소 약 ${fmt(co2)}mL`,rows:[['온도',v.temp+'℃'],['설탕',v.sugar+'g'],['시간',v.time+'분']],
  note:v.temp>=55?'너무 뜨거워 효모가 죽었습니다.':'따뜻할수록 발효가 빠릅니다(너무 뜨거우면 죽습니다).',
  viz:{type:'beaker',fill:clamp(0.4+co2/300,0.4,0.95),color:'#ffe082',bubbles:clamp(Math.round(co2/8),2,55),label:'부푸는 반죽'}};},
soap:v=>{const effective=v.kind==='비누'?Math.max(0,v.soap-v.hard*0.5):v.soap*0.95;
  const foam=r1(clamp(effective*2,0,100));
  return{big:`거품 정도 약 ${foam}%`,rows:[['세제',v.kind],['물의 세기',v.hard+'단위'],['실제로 일하는 양',fmt(effective)+'g']],
  note:v.kind==='비누'&&v.hard>40?'센물에서는 비누가 칼슘·마그네슘과 반응해 찌꺼기가 됩니다.':'합성세제는 센물에서도 비교적 잘 풀립니다.',
  viz:{type:'beaker',fill:0.55,color:'#e1bee7',bubbles:clamp(Math.round(foam/2),2,55),label:'거품'}};}
};
function shade(hex,alpha){ // 진하기 표현: 흰색과 섞기
  const n=parseInt(hex.slice(1),16);let r=(n>>16)&255,g=(n>>8)&255,b=n&255;
  r=Math.round(255-(255-r)*alpha);g=Math.round(255-(255-g)*alpha);b=Math.round(255-(255-b)*alpha);
  return `rgb(${r},${g},${b})`;
}
function defaultValues(lab){ const v={}; for(const spec of lab.vars){
  if(spec[2]==='seg') v[spec[0]]=spec[3][spec[4]||0]; else v[spec[0]]=spec[6]; } return v; }
function computeLab(id,values){ return CALC[id](values); }

if (typeof module!=='undefined' && module.exports){
  module.exports={CALC,computeLab,defaultValues,solubilityAt,indicatorColor,cabbageColor,
    countAtoms,isBalanced,BALANCE_KEYS,molarMass,DATA};
}

/* ---------- 화면 ---------- */
if (typeof document!=='undefined'){
const $=id=>document.getElementById(id);
const store={get(k,d){try{const v=localStorage.getItem('chem-lab:'+k);return v?JSON.parse(v):d;}catch(e){return d;}},
  set(k,v){try{localStorage.setItem('chem-lab:'+k,JSON.stringify(v));}catch(e){}}};
let done=new Set(store.get('done',[]));
let current=null, values={}, animId=null, particles=[];
let activeCat='전체', query='';

function applyTheme(t){document.documentElement.dataset.theme=t;
  $('themeBtn').textContent=t==='dark'?'밝게':'어둡게';store.set('theme',t);}
applyTheme(store.get('theme',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
$('themeBtn').onclick=()=>applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');

function renderChips(){
  const box=$('catChips');box.innerHTML='';
  for(const cat of ['전체',...DATA.categories]){
    const b=document.createElement('button');b.type='button';b.textContent=cat;
    b.setAttribute('aria-pressed',String(cat===activeCat));
    b.onclick=()=>{activeCat=cat;renderChips();renderList();};box.appendChild(b);
  }
}
function filteredLabs(){
  const q=query.trim().toLowerCase();
  return DATA.labs.filter(l=>(activeCat==='전체'||l.cat===activeCat)&&
    (!q||(l.title+' '+l.sub+' '+l.cat+' '+l.core).toLowerCase().includes(q)));
}
function renderList(){
  const list=$('labList');list.innerHTML='';
  const labs=filteredLabs();
  $('resultCount').textContent=`실습 ${labs.length}개`+(activeCat!=='전체'?` · ${activeCat}`:'');
  $('progressText').textContent=`완료한 실습 ${done.size} / ${DATA.labs.length}개`;
  if(!labs.length){list.innerHTML='<p>찾는 실습이 없습니다. 다른 말로 검색해 보세요.</p>';return;}
  for(const lab of labs){
    const b=document.createElement('button');b.type='button';b.className='lab-card';
    b.innerHTML=`<span class="no">${lab.no} · ${lab.cat}</span>`+
      (done.has(lab.id)?'<span class="done-mark">완료</span>':'')+
      `<h3>${lab.title}</h3><p class="sub">${lab.sub}</p><p class="desc">${lab.core}</p>`;
    b.onclick=()=>openLab(lab.id);list.appendChild(b);
  }
}
$('labSearch').addEventListener('input',e=>{query=e.target.value;renderList();});
$('homeBtn').onclick=()=>{stopAnim();$('labView').hidden=true;$('homeView').hidden=false;renderList();window.scrollTo(0,0);};

const SAFETY={'물질과 상태':'뜨거운 물과 유리를 다룰 때는 화상과 깨짐에 주의하세요.',
'용액과 혼합물':'뜨거운 용액은 화상에 주의하고, 실험 뒤 용액은 선생님 안내대로 버립니다.',
'산과 염기':'산과 염기는 피부와 눈에 닿으면 위험합니다. 보안경을 쓰고 맛보지 않습니다.',
'기체와 반응':'밀폐된 그릇에서 기체를 만들면 터질 수 있습니다. 불 실험은 선생님과 함께합니다.',
'원자와 분자':'이 화면의 모형은 실제 원자를 단순하게 그린 것입니다.',
'주기율표와 원소':'실제 원소 시료를 만질 때는 선생님 안내를 따릅니다.',
'전기와 에너지':'물과 전기를 함께 쓰는 실험은 낮은 전압만 쓰고 젖은 손으로 만지지 않습니다.',
'생활 속 화학':'실제 재료로 해 볼 때는 먹고 마시는 그릇과 실험 그릇을 구분합니다.'};

function openLab(id){
  current=DATA.labs.find(l=>l.id===id);values=defaultValues(current);
  $('homeView').hidden=true;$('labView').hidden=false;
  $('labNo').textContent=`실습 ${current.no} / ${DATA.labs.length} · ${current.cat}`;
  $('labTitle').textContent=current.title;$('labSub').textContent=current.sub;
  $('exCore').textContent=current.core;
  $('exNow').textContent=current.sub+' — 값을 바꾸면 결과가 바로 계산됩니다.';
  $('exTry').textContent=current.try;
  $('exWatch').textContent=SAFETY[current.cat];
  buildControls();buildQuiz();updateDoneBtn();refresh();
  const idx=DATA.labs.indexOf(current);
  $('prevLab').disabled=idx===0;$('nextLab').disabled=idx===DATA.labs.length-1;
  $('prevLab').onclick=()=>openLab(DATA.labs[idx-1].id);
  $('nextLab').onclick=()=>openLab(DATA.labs[idx+1].id);
  window.scrollTo(0,0);
}
function buildControls(){
  const box=$('controls');box.innerHTML='';
  for(const spec of current.vars){
    const [key,label]=spec;const wrap=document.createElement('div');wrap.className='ctl';
    if(spec[2]==='seg'){
      wrap.innerHTML=`<label>${label}</label>`;
      const seg=document.createElement('div');seg.className='seg';
      for(const opt of spec[3]){
        const b=document.createElement('button');b.type='button';b.textContent=opt;
        b.setAttribute('aria-pressed',String(values[key]===opt));
        b.onclick=()=>{values[key]=opt;buildControls();refresh();};seg.appendChild(b);
      }
      wrap.appendChild(seg);
    }else{
      const [, ,min,max,step,unit]=spec;
      wrap.innerHTML=`<label>${label}<output>${values[key]}${unit}</output></label>`;
      const input=document.createElement('input');input.type='range';
      input.min=min;input.max=max;input.step=step;input.value=values[key];
      input.setAttribute('aria-label',label);
      input.oninput=()=>{values[key]=Number(input.value);
        wrap.querySelector('output').textContent=input.value+unit;refresh();};
      wrap.appendChild(input);
    }
    box.appendChild(wrap);
  }
}
function buildQuiz(){
  const q=current.quiz;const box=$('quizBox');box.innerHTML='';
  const p=document.createElement('p');p.textContent=q.q;box.appendChild(p);
  const opts=document.createElement('div');opts.className='opts';
  q.opts.forEach((opt,i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=opt;
    b.onclick=()=>{
      [...opts.children].forEach((c,j)=>{c.classList.toggle('right',j===q.answer);
        c.classList.toggle('wrong',j===i&&i!==q.answer);});
      let fb=box.querySelector('.fb');if(!fb){fb=document.createElement('p');fb.className='fb';box.appendChild(fb);}
      fb.textContent=i===q.answer?'맞았습니다. 값을 바꿔 직접 확인해 보세요.':'아닙니다. 초록으로 표시된 답을 보고 실습으로 확인해 보세요.';
    };
    opts.appendChild(b);
  });
  box.appendChild(opts);
}
function updateDoneBtn(){
  const b=$('doneBtn');const isDone=done.has(current.id);
  b.textContent=isDone?'완료 표시 취소':'이 실습 완료로 표시';b.classList.toggle('done',isDone);
  b.onclick=()=>{isDone?done.delete(current.id):done.add(current.id);
    store.set('done',[...done]);updateDoneBtn();};
}
function refresh(){
  const result=computeLab(current.id,values);
  const ro=$('readout');
  ro.innerHTML=`<div class="big">${result.big}</div>`+
    (result.rows.length?'<table>'+result.rows.map(r=>`<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')+'</table>':'')+
    `<p>${result.note}</p>`;
  $('stageExtra').innerHTML='';
  stopAnim();
  if(try3D(result)){ $('stageCanvas').hidden=true; return; }
  $('stageCanvas').hidden=false;
  if(result.special==='periodic') renderPeriodic();
  else if(result.special==='balance') renderBalance();
  else startViz(result.viz);
}
/* Three.js 3D 장면: 되는 실습이면 true, 아니면 기존 2D로 폴백 */
function chem3dParams(result){
  const v=values, id=current.id;
  if(id==='dissolve'){
    const max=solubilityAt(v.kind,v.temp)*v.water/100;
    return {...v,dissolvedFrac:v.solute>0?Math.min(v.solute,max)/v.solute:1};
  }
  if(id==='atom') return {p:v.p,n:v.n,e:v.e};
  if(id==='shell'){
    const el=DATA.elements.find(e=>e[2]===v.z);
    return {p:v.z,e:v.z,n:Math.max(0,Math.round((el?el[3]:v.z*2))-v.z)};
  }
  if(id==='ion'){
    const base={'나트륨 Na':11,'마그네슘 Mg':12,'염소 Cl':17,'산소 O':8,'칼슘 Ca':20}[v.el];
    return {p:base,n:base,e:base+v.change};
  }
  if(id==='molecule')
    return {counts:{H:v.h,O:v.o,C:v.c,N:v.n},name:result.viz.label};
  return {...v};
}
function try3D(result){
  if(result.special) { if(window.Chem3D)Chem3D.hide(); return false; }
  if(!window.Chem3D||!Chem3D.labs.includes(current.id)){
    if(window.Chem3D)Chem3D.hide();
    return false;
  }
  try{ return Chem3D.show(current.id,chem3dParams(result)); }
  catch(e){ return false; }
}
window.addEventListener('chem3d-ready',()=>{ if(current) refresh(); });
/* 주기율표 */
const CAT_CLASS={'알칼리 금속':'cat-alkali','알칼리 토금속':'cat-alkaline','전이 금속':'cat-transition',
'금속':'cat-metal','준금속':'cat-metalloid','비금속':'cat-nonmetal','할로젠':'cat-halogen','비활성 기체':'cat-noble','악티늄족':'cat-transition'};
function renderPeriodic(){
  drawScene(ctx=>{label(ctx,'원소를 눌러 정보를 확인하세요',320,60,20);});
  const extra=$('stageExtra');
  const grid=document.createElement('div');grid.className='periodic';
  const info=document.createElement('div');info.className='readout';
  info.innerHTML='<p>원소를 누르면 번호·질량·분류가 나옵니다. 빈칸은 이 앱에 넣지 않은 원소 자리입니다.</p>';
  for(let row=1;row<=7;row++)for(let col=1;col<=18;col++){
    const el=DATA.elements.find(e=>e[5]===col&&e[6]===row);
    if(!el){const s=document.createElement('span');grid.appendChild(s);continue;}
    const b=document.createElement('button');b.type='button';b.className=CAT_CLASS[el[4]]||'';
    b.innerHTML=`<small>${el[2]}</small>${el[0]}`;
    b.title=el[1];
    if(values.cat!=='전체'&&el[4]!==values.cat)b.style.opacity='0.25';
    b.onclick=()=>{grid.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'));b.classList.add('sel');
      info.innerHTML=`<div class="big">${el[1]} (${el[0]})</div><table>
      <tr><th>원자번호(양성자 수)</th><td>${el[2]}</td></tr>
      <tr><th>원자량</th><td>${el[3]}</td></tr><tr><th>분류</th><td>${el[4]}</td></tr>
      <tr><th>위치</th><td>${el[6]}주기 ${el[5]}족</td></tr></table>`;};
    grid.appendChild(b);
  }
  extra.appendChild(grid);
  const legend=document.createElement('div');legend.className='legend';
  legend.innerHTML=Object.entries(CAT_CLASS).map(([k,v])=>`<span><i class="${v}" style="background:inherit"></i>${k}</span>`).join('');
  // 범례 색상 직접 지정
  const colors={'cat-alkali':'#f3d9c8','cat-alkaline':'#f6e7bd','cat-transition':'#d9e6f2','cat-metal':'#dde3da','cat-metalloid':'#cfe5d8','cat-nonmetal':'#f7efc9','cat-halogen':'#e5d9f2','cat-noble':'#f2d9e2'};
  legend.querySelectorAll('i').forEach(i=>i.style.background=colors[i.className]);
  extra.appendChild(legend);extra.appendChild(info);
}
/* 반응식 맞추기 */
function renderBalance(){
  drawScene(ctx=>{label(ctx,'계수를 넣어 양쪽 원자 수를 같게 만드세요',320,60,19);});
  const extra=$('stageExtra');
  const qIndex=['수소 연소','메테인 연소','암모니아 합성','철의 산화','탄산칼슘과 염산'].indexOf(values.q);
  const quiz=DATA.balanceQuiz[qIndex];const keys=BALANCE_KEYS[qIndex];
  const row=document.createElement('div');row.className='balance-row';
  const inputs=[];
  quiz.species.forEach((sp,i)=>{
    if(i===quiz.split)row.appendChild(document.createTextNode('→'));
    else if(i>0)row.appendChild(document.createTextNode('+'));
    const input=document.createElement('input');input.type='number';input.min=1;input.max=9;input.value=1;
    input.setAttribute('aria-label',sp+' 계수');inputs.push(input);
    row.appendChild(input);row.appendChild(document.createTextNode(sp));
  });
  extra.appendChild(row);
  const fb=document.createElement('div');fb.className='readout';extra.appendChild(fb);
  const check=()=>{
    const coeffs=inputs.map(i=>clamp(Math.round(Number(i.value)||1),1,9));
    const {left,right}=countAtoms(keys,coeffs,quiz.split);
    const els=[...new Set([...Object.keys(left),...Object.keys(right)])];
    const ok=isBalanced(keys,coeffs,quiz.split);
    fb.innerHTML=`<table><tr><th>원자</th><th>왼쪽</th><th>오른쪽</th></tr>`+
      els.map(el=>`<tr><th>${el}</th><td>${left[el]||0}</td><td>${right[el]||0}</td></tr>`).join('')+
      `</table><p><strong>${ok?'정답입니다. 양쪽 원자 수가 같습니다.':'아직 다릅니다. 수가 다른 원자부터 맞춰 보세요.'}</strong></p>`;
  };
  inputs.forEach(i=>i.addEventListener('input',check));check();
}
/* ---------- 캔버스 그림 ---------- */
const canvas=$('stageCanvas'),ctx=canvas.getContext('2d');
function stopAnim(){if(animId)cancelAnimationFrame(animId);animId=null;}
function ink(){return getComputedStyle(document.documentElement).getPropertyValue('--ink').trim()||'#222';}
function label(c,text,x,y,size=16){c.fillStyle=ink();c.font=`700 ${size}px sans-serif`;c.textAlign='center';c.fillText(text,x,y);}
function drawScene(fn){ctx.clearRect(0,0,640,420);fn(ctx);}
function startViz(viz){
  if(!viz)return;
  if(viz.type==='particles'){initParticles(viz);animateParticles(viz);return;}
  drawScene(c=>drawViz(c,viz,0));
  if(viz.type==='beaker'&&viz.bubbles>0){let t=0;const step=()=>{t+=0.03;drawScene(c=>drawViz(c,viz,t));animId=requestAnimationFrame(step);};step();}
}
function initParticles(viz){
  particles=Array.from({length:70},()=>({x:90+Math.random()*460,y:70+Math.random()*280,
    vx:(Math.random()-0.5),vy:(Math.random()-0.5),hx:0,hy:0}));
  particles.forEach((p,i)=>{p.hx=110+(i%10)*46;p.hy=90+Math.floor(i/10)*42;});
}
function animateParticles(viz){
  const step=()=>{
    drawScene(c=>{
      c.strokeStyle=ink();c.lineWidth=2;c.strokeRect(70,50,500,320);
      label(c,viz.label,320,36,18);
      for(const p of particles){
        if(viz.spread<0.3){p.x=p.hx+(Math.random()-0.5)*6*viz.speed;p.y=p.hy+(Math.random()-0.5)*6*viz.speed;}
        else{p.x+=p.vx*viz.speed*3;p.y+=p.vy*viz.speed*3;
          if(p.x<84||p.x>556)p.vx*=-1;if(p.y<64||p.y>356)p.vy*=-1;
          p.x=clamp(p.x,84,556);p.y=clamp(p.y,64,356);}
        c.beginPath();c.arc(p.x,p.y,9,0,Math.PI*2);c.fillStyle=viz.color;c.fill();
        c.strokeStyle='rgba(0,0,0,.25)';c.stroke();
      }
    });
    animId=requestAnimationFrame(step);
  };step();
}
function drawViz(c,viz,t){
  label(c,viz.label||'',320,36,18);
  if(viz.type==='beaker'){
    const x=220,y=80,w=200,h=280;
    c.strokeStyle=ink();c.lineWidth=3;
    c.beginPath();c.moveTo(x,y);c.lineTo(x,y+h);c.lineTo(x+w,y+h);c.lineTo(x+w,y);c.stroke();
    const fillH=h*viz.fill;
    c.fillStyle=viz.color;c.fillRect(x+3,y+h-fillH,w-6,fillH-3);
    if(viz.precipitate>0){c.fillStyle='rgba(90,70,50,.85)';
      c.fillRect(x+3,y+h-8-viz.precipitate*36,w-6,5+viz.precipitate*36);}
    const n=viz.bubbles||0;
    c.fillStyle='rgba(255,255,255,.75)';
    for(let i=0;i<n;i++){const bx=x+16+((i*53)%(w-32));
      const by=y+h-((t*60+i*37)%Math.max(30,fillH-14))-8;
      c.beginPath();c.arc(bx,by,3+(i%4),0,Math.PI*2);c.fill();}
    const drops=viz.drops||0;c.fillStyle='rgba(70,130,180,.8)';
    for(let i=0;i<drops;i++){const dx=x+12+((i*67)%(w-24)),dy=y+30+((i*41)%(h-70));
      c.beginPath();c.arc(dx,dy,4,0,Math.PI*2);c.fill();}
  }else if(viz.type==='bars'){
    const max=Math.max(...viz.items.map(i=>i[1]),1);
    viz.items.forEach((item,i)=>{
      const bw=420*Math.max(item[1],0)/max,y=110+i*80;
      c.fillStyle=ink();c.font='700 16px sans-serif';c.textAlign='right';c.fillText(item[0],150,y+24);
      c.fillStyle=i?'#1d6f5f':'#9db8ad';c.fillRect(160,y,Math.max(bw,2),34);
      c.fillStyle=ink();c.textAlign='left';c.fillText(fmt(item[1],2)+viz.unit,168+Math.max(bw,2),y+24);
    });
  }else if(viz.type==='graph'){
    const pts=viz.points,vals=pts.map(p=>p[1]);
    const min=Math.min(...vals,0),max=Math.max(...vals,1);
    c.strokeStyle=ink();c.lineWidth=2;
    c.beginPath();c.moveTo(90,360);c.lineTo(580,360);c.moveTo(90,360);c.lineTo(90,70);c.stroke();
    c.strokeStyle='#1d6f5f';c.lineWidth=3;c.beginPath();
    pts.forEach((p,i)=>{const x=110+i*(440/Math.max(pts.length-1,1));
      const y=350-(p[1]-min)/(max-min||1)*260;i?c.lineTo(x,y):c.moveTo(x,y);});
    c.stroke();
    pts.forEach((p,i)=>{const x=110+i*(440/Math.max(pts.length-1,1));
      const y=350-(p[1]-min)/(max-min||1)*260;
      c.fillStyle='#b3541e';c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill();
      label(c,fmt(p[1],1),x,y-12,13);label(c,p[0],x,386,13);});
  }else if(viz.type==='flame'){
    const s=viz.size;
    c.fillStyle='#ece5d3';c.fillRect(300,300,40,70);
    c.strokeStyle=ink();c.strokeRect(300,300,40,70);
    c.beginPath();c.moveTo(320,300);
    c.bezierCurveTo(320-46*s,240,320-20*s,190-90*s,320,150-110*s);
    c.bezierCurveTo(320+20*s,190-90*s,320+46*s,240,320,300);
    c.fillStyle=viz.color;c.fill();
    c.beginPath();c.ellipse(320,272,16*s,30*s,0,0,Math.PI*2);c.fillStyle='#fff3c4';c.fill();
  }else if(viz.type==='atom'){
    const scale=viz.scale||1,cx=320,cy=215;
    c.strokeStyle='rgba(120,130,120,.7)';c.lineWidth=1.5;
    let left=viz.e;const shells=[];for(const cap of[2,8,8,18]){const take=Math.min(cap,left);if(take>0)shells.push(take);left-=take;if(!left)break;}
    shells.forEach((count,i)=>{const r=(58+i*42)*scale;
      c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.stroke();
      for(let j=0;j<count;j++){const a=j/count*Math.PI*2+i;
        c.beginPath();c.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r,7,0,Math.PI*2);
        c.fillStyle='#3949ab';c.fill();}});
    const total=Math.min(viz.p+viz.n,36);
    for(let i=0;i<total;i++){const a=i*2.4,rr=8+ (i%3)*13;
      c.beginPath();c.arc(cx+Math.cos(a)*rr*scale,cy+Math.sin(a)*rr*scale,10*scale,0,Math.PI*2);
      c.fillStyle=i<viz.p?'#c62828':'#9e9e9e';c.fill();}
    label(c,'빨강 양성자 · 회색 중성자 · 파랑 전자',320,402,14);
  }else if(viz.type==='molecule'){
    const colors={H:'#eceff1',O:'#c62828',C:'#37474f',N:'#3949ab'};
    const names={H:'H',O:'O',C:'C',N:'N'};let idx=0;
    const atoms=[];for(const el of['C','N','O','H'])for(let i=0;i<(viz.counts[el]||0);i++)atoms.push(el);
    atoms.forEach((el,i)=>{const a=i/Math.max(atoms.length,1)*Math.PI*2;
      const r=atoms.length===1?0:95,x=320+Math.cos(a)*r,y=215+Math.sin(a)*r*0.78;
      c.strokeStyle='rgba(120,130,120,.8)';c.lineWidth=5;
      if(atoms.length>1){c.beginPath();c.moveTo(320,215);c.lineTo(x,y);c.stroke();}
      c.beginPath();c.arc(x,y,el==='H'?24:34,0,Math.PI*2);c.fillStyle=colors[el];c.fill();
      c.strokeStyle=ink();c.lineWidth=2;c.stroke();
      c.fillStyle=el==='H'?'#222':'#fff';c.font='700 20px sans-serif';c.textAlign='center';
      c.fillText(names[el],x,y+7);idx++;});
    if(!atoms.length)label(c,'원자를 넣어 보세요',320,215,18);
  }else if(viz.type==='float'){
    c.strokeStyle=ink();c.lineWidth=3;c.strokeRect(170,80,300,290);
    c.fillStyle='rgba(100,170,220,.45)';c.fillRect(173,150,294,217);
    label(c,'물',320,140,15);
    const y=viz.density<1?150+viz.density*36:322;
    c.fillStyle='#8d6e63';c.fillRect(255,y-34,130,68);
    c.strokeStyle=ink();c.strokeRect(255,y-34,130,68);
    label(c,'밀도 '+viz.density,320,y+6,16);
  }else if(viz.type==='chromato'){
    c.fillStyle='#fffdf6';c.fillRect(270,60,100,310);c.strokeStyle=ink();c.strokeRect(270,60,100,310);
    c.strokeStyle='#64b5f6';c.lineWidth=3;c.beginPath();c.moveTo(270,110);c.lineTo(370,110);c.stroke();
    label(c,'용매 끝',420,115,14);
    const y=340-viz.rf*230;
    c.fillStyle='#7b1fa2';c.beginPath();c.ellipse(320,y,34,13,0,0,Math.PI*2);c.fill();
    label(c,'색소',420,y+5,14);
    c.strokeStyle=ink();c.lineWidth=1;c.beginPath();c.moveTo(270,340);c.lineTo(370,340);c.stroke();
    label(c,'시작선',420,345,14);
  }else if(viz.type==='battery'){
    const n=Math.min(viz.cells,8);
    for(let i=0;i<n;i++){const x=120+i*54;
      c.fillStyle='#37474f';c.fillRect(x,170,42,110);
      c.fillStyle='#f9a825';c.fillRect(x,170,42,26);
      c.fillStyle='#fff';c.font='700 15px sans-serif';c.textAlign='center';c.fillText('+',x+21,188);
      label(c,'전지',x+21,306,13);}
    c.beginPath();c.arc(520,225,44,0,Math.PI*2);c.fillStyle=viz.voltage>0?'#fff59d':'#eeeeee';c.fill();
    c.strokeStyle=ink();c.stroke();label(c,viz.voltage+'V',520,232,19);
  }
}
renderChips();renderList();
const startLab=new URLSearchParams(location.search).get('lab');
if(startLab&&DATA.labs.some(l=>l.id===startLab)) openLab(startLab);
}
