"use strict";
/* 유명 영어 문장 공부 데이터
   원문: 저작권 만료 고전 + 미국 정부 저작물 중심. 한국어 번역과 단어 설명은 이 앱용으로 직접 썼다.
   긴 글은 공부하기 좋게 문장 단위로 나눴다. 아주 긴 문장은 뜻 단위로 나눈 곳에 그 사실을 배경에 적었다. */
const WORKS = [
  {id:"gettysburg", title:"게티즈버그 연설", titleEn:"Gettysburg Address", author:"에이브러햄 링컨", year:"1863", kind:"연설문 전문", intro:"남북전쟁 격전지 게티즈버그 국립묘지 헌정식에서 한 2분 남짓한 연설입니다. 전문을 문장 단위로 공부합니다."},
  {id:"declaration", title:"독립선언서 서문", titleEn:"Declaration of Independence", author:"토머스 제퍼슨 등", year:"1776", kind:"선언문 서문", intro:"미국이 영국에서 독립하는 이유를 밝힌 문서의 앞부분입니다. 긴 문장은 뜻 단위로 나눠 공부합니다."},
  {id:"lincoln2", title:"링컨 두 번째 취임 연설", titleEn:"Second Inaugural Address", author:"에이브러햄 링컨", year:"1865", kind:"연설 발췌", intro:"남북전쟁이 끝나가던 때, 이긴 쪽이 진 쪽을 어떻게 대해야 하는지 말한 연설의 핵심 부분입니다."},
  {id:"churchill", title:"처칠 전시 연설", titleEn:"Blood, Toil, Tears and Sweat / We Shall Fight", author:"윈스턴 처칠", year:"1940", kind:"연설 발췌", intro:"제2차 세계대전 초, 영국 총리가 의회에서 한 두 연설의 핵심 문장만 짧게 발췌했습니다."},
  {id:"kennedy", title:"케네디 취임 연설", titleEn:"Inaugural Address", author:"존 F. 케네디", year:"1961", kind:"연설 발췌", intro:"미국 대통령 취임 연설입니다. 미국 정부 저작물이라 원문을 그대로 쓸 수 있습니다."},
  {id:"fdr", title:"루스벨트 첫 취임 연설", titleEn:"First Inaugural Address", author:"프랭클린 D. 루스벨트", year:"1933", kind:"연설 발췌", intro:"대공황 한가운데서 한 취임 연설입니다. 두려움 자체를 두려워하라는 말이 유명합니다."},
  {id:"shakespeare", title:"셰익스피어 명장면", titleEn:"Shakespeare: Hamlet, Macbeth, Julius Caesar", author:"윌리엄 셰익스피어", year:"1600년 전후", kind:"희곡 발췌", intro:"햄릿, 맥베스, 줄리어스 시저에서 오늘날에도 자주 인용되는 대사를 모았습니다."},
  {id:"kjv", title:"성경 명구절 (KJV)", titleEn:"King James Bible: Psalms and Ecclesiastes", author:"킹 제임스 성경", year:"1611", kind:"성경 발췌", intro:"영어 성경 번역본 중 가장 영향력이 큰 킹 제임스판에서 시편 23편과 전도서 구절을 뽑았습니다."},
  {id:"emerson", title:"에머슨 자기신뢰", titleEn:"Self-Reliance", author:"랄프 왈도 에머슨", year:"1841", kind:"수필 발췌", intro:"남의 눈치를 보지 말고 자기 생각을 믿으라고 말한 미국 수필의 핵심 문장입니다."}
];
/* [english, korean, [[단어,뜻],...], 배경] */
const SPEECH_RAW = {
gettysburg:[
["Four score and seven years ago our fathers brought forth on this continent, a new nation, conceived in Liberty, and dedicated to the proposition that all men are created equal.","87년 전, 우리 선조들은 이 대륙에 새 나라를 세웠습니다. 그 나라는 자유 속에서 태어났고, 모든 사람은 평등하게 태어났다는 생각을 지키기로 한 나라였습니다.",[["score","20. four score and seven = 87"],["conceived in Liberty","자유 속에서 태어난"],["proposition","주장, 생각"]],"1863년에서 87년 전은 1776년, 독립선언의 해입니다."],
["Now we are engaged in a great civil war, testing whether that nation, or any nation so conceived and so dedicated, can long endure.","지금 우리는 큰 내전을 치르고 있습니다. 그렇게 태어나고 그렇게 다짐한 나라가 오래 버틸 수 있는지를 시험하는 전쟁입니다.",[["engaged in","~에 뛰어들어 있는, 치르고 있는"],["endure","오래 버티다"]],"남북전쟁이 한창이던 때의 말입니다."],
["We are met on a great battle-field of that war.","우리는 그 전쟁의 큰 싸움터에 모였습니다.",[["battle-field","싸움터, 전장"],["are met","모였다 (옛 표현)"]],"게티즈버그 전투가 벌어진 땅입니다."],
["We have come to dedicate a portion of that field, as a final resting place for those who here gave their lives that that nation might live.","우리는 이 땅의 한 부분을 바치러 왔습니다. 나라가 살 수 있도록 이곳에서 목숨을 바친 사람들이 마지막으로 쉴 자리로 말입니다.",[["dedicate","바치다, 헌정하다"],["final resting place","마지막으로 쉬는 자리, 묘지"]],"국립묘지를 여는 자리였습니다."],
["It is altogether fitting and proper that we should do this.","우리가 이렇게 하는 것은 지극히 마땅하고 옳은 일입니다.",[["fitting and proper","마땅하고 옳은"],["altogether","전적으로, 지극히"]],"죽은 이들을 기리는 일을 당연하다고 말합니다."],
["But, in a larger sense, we can not dedicate—we can not consecrate—we can not hallow—this ground.","그러나 더 크게 보면, 우리는 이 땅을 바칠 수도, 거룩하게 할 수도, 신성하게 만들 수도 없습니다.",[["in a larger sense","더 크게 보면"],["consecrate / hallow","거룩하게 하다"]],"땅을 거룩하게 만드는 것은 연설이 아니라는 뜻입니다."],
["The brave men, living and dead, who struggled here, have consecrated it, far above our poor power to add or detract.","여기서 싸운 용감한 사람들, 살아 있는 사람도 죽은 사람도, 이미 이 땅을 거룩하게 만들었습니다. 우리가 무엇을 더하거나 뺄 수 있는 힘을 훨씬 넘어선 일입니다.",[["struggled","싸웠다, 애썼다"],["add or detract","더하거나 빼다"]],"병사들의 행동이 이미 땅의 의미를 정했다는 말입니다."],
["The world will little note, nor long remember what we say here, but it can never forget what they did here.","세상은 우리가 여기서 한 말을 별로 주목하지도, 오래 기억하지도 않겠지만, 그들이 여기서 한 일은 결코 잊지 못할 것입니다.",[["little note","별로 주목하지 않다"],["nor long remember","오래 기억하지도 않다"]],"말보다 행동이 남는다는 뜻입니다."],
["It is for us the living, rather, to be dedicated here to the unfinished work which they who fought here have thus far so nobly advanced.","오히려 살아 있는 우리가 할 일은, 여기서 싸운 사람들이 지금까지 훌륭하게 밀고 온, 아직 끝나지 않은 일에 우리 자신을 바치는 것입니다.",[["unfinished work","아직 끝나지 않은 일"],["nobly advanced","훌륭하게 앞으로 밀고 왔다"]],"남은 일을 산 사람들이 이어받아야 한다는 말입니다."],
["It is rather for us to be here dedicated to the great task remaining before us—that from these honored dead we take increased devotion to that cause for which they gave the last full measure of devotion—that we here highly resolve that these dead shall not have died in vain—that this nation, under God, shall have a new birth of freedom—and that government of the people, by the people, for the people, shall not perish from the earth.","우리가 할 일은 우리 앞에 남은 큰 과제에 우리 자신을 바치는 것입니다. 명예롭게 죽은 이들에게서, 그들이 마지막까지 온전히 바친 그 뜻을 향한 더 큰 헌신을 배우는 것, 이 죽음이 헛되지 않게 하겠다고 굳게 다짐하는 것, 이 나라가 하느님 아래서 자유롭게 새로 태어나는 것, 그리고 국민의, 국민에 의한, 국민을 위한 정부가 이 땅에서 사라지지 않게 하는 것입니다.",[["resolve","굳게 다짐하다"],["in vain","헛되이"],["perish","사라지다, 멸망하다"],["of / by / for the people","국민의 / 국민에 의한 / 국민을 위한"]],"마지막 한 문장에 연설 전체의 다짐이 담겨 있습니다. 민주주의를 설명하는 가장 유명한 표현이 여기서 나왔습니다."]
],
declaration:[
["When in the Course of human events, it becomes necessary for one people to dissolve the political bands which have connected them with another, and to assume, among the Powers of the earth, the separate and equal station to which the Laws of Nature and of Nature's God entitle them, a decent respect to the opinions of mankind requires that they should declare the causes which impel them to the separation.","인간의 역사 속에서, 한 민족이 다른 민족과 맺어 온 정치적 끈을 끊고, 자연의 법칙과 자연의 하느님이 준 대로 땅 위의 나라들 사이에서 따로 서서 동등한 자리를 차지해야 할 때가 오면, 인류의 의견에 대한 예의로 그 분리의 이유를 밝히는 것이 마땅합니다.",[["dissolve the political bands","정치적 끈을 끊다"],["entitle","자격을 주다"],["impel","~하게 만들다, 내몰다"]],"독립선언서 첫 문장입니다. 왜 이유를 밝히는지부터 설명합니다."],
["We hold these truths to be self-evident, that all men are created equal, that they are endowed by their Creator with certain unalienable Rights, that among these are Life, Liberty, and the pursuit of Happiness.","우리는 이 진리들이 따로 증명할 필요가 없을 만큼 분명하다고 봅니다. 모든 사람은 평등하게 태어났고, 창조주에게서 빼앗을 수 없는 권리를 받았으며, 그 권리에는 생명과 자유와 행복을 추구할 권리가 들어 있다는 것입니다.",[["self-evident","증명 없이도 분명한"],["endowed with","~을 타고난, 부여받은"],["unalienable Rights","빼앗을 수 없는 권리"]],"미국 독립의 근거가 된 가장 유명한 문장입니다. 원문은 다음 문장까지 한 문장으로 이어지며, 공부하기 좋게 나눴습니다."],
["That to secure these rights, Governments are instituted among Men, deriving their just powers from the consent of the governed.","이 권리들을 지키기 위해 사람들 사이에 정부가 세워지며, 정부의 정당한 힘은 다스림을 받는 사람들의 동의에서 나옵니다.",[["secure","지키다, 보장하다"],["consent of the governed","다스림을 받는 사람들의 동의"]],"정부의 힘은 국민 동의에서 나온다는 생각입니다."],
["That whenever any Form of Government becomes destructive of these ends, it is the Right of the People to alter or to abolish it, and to institute new Government.","어떤 정부든 이 목적을 해치게 되면, 국민에게는 그 정부를 바꾸거나 없애고 새 정부를 세울 권리가 있습니다.",[["destructive of","~을 해치는"],["alter or abolish","바꾸거나 없애다"]],"정부를 바꿀 권리가 국민에게 있다는 말입니다."],
["Prudence, indeed, will dictate that Governments long established should not be changed for light and transient causes.","물론 신중함으로 보면, 오래된 정부를 가볍고 잠깐 스치는 이유로 바꾸어서는 안 됩니다.",[["prudence","신중함"],["transient","잠깐 스치는, 일시적인"]],"독립을 가볍게 결정한 것이 아니라고 말합니다."],
["But when a long train of abuses and usurpations, pursuing invariably the same Object, evinces a design to reduce them under absolute Despotism, it is their right, it is their duty, to throw off such Government.","그러나 오랫동안 이어진 학대와 권력 빼앗기가 늘 같은 목적을 향해, 사람들을 절대적인 폭정 아래로 끌어내리려는 뜻을 드러낼 때, 그런 정부를 떨쳐 버리는 것은 국민의 권리이자 의무입니다.",[["abuses and usurpations","학대와 권력 빼앗기"],["Despotism","폭정, 독재"],["throw off","떨쳐 버리다"]],"영국 왕의 잘못을 길게 나열하기 직전의 문장입니다."]
],
lincoln2:[
["At this second appearing to take the oath of the presidential office, there is less occasion for an extended address than there was at the first.","대통령 취임 선서를 하려고 두 번째로 이 자리에 서니, 첫 번째 때보다 긴 연설을 할 이유는 적습니다.",[["oath","선서"],["extended address","긴 연설"]],"1865년 3월 4일, 두 번째 취임식입니다."],
["Both parties deprecated war, but one of them would make war rather than let the nation survive, and the other would accept war rather than let it perish, and the war came.","양쪽 모두 전쟁을 싫어했습니다. 그러나 한쪽은 나라가 살아남는 것보다 전쟁을 택했고, 다른 쪽은 나라가 사라지는 것보다 전쟁을 받아들였습니다. 그렇게 전쟁이 왔습니다.",[["deprecated","못마땅하게 여겼다"],["survive / perish","살아남다 / 사라지다"]],"남부와 북부 양쪽을 함께 말합니다."],
["Neither party expected for the war the magnitude or the duration which it has already attained.","어느 쪽도 전쟁이 지금처럼 커지고 길어질 줄은 예상하지 못했습니다.",[["magnitude","규모, 크기"],["duration","길이, 기간"]],"전쟁이 예상보다 훨씬 길어졌다는 말입니다."],
["Fondly do we hope, fervently do we pray, that this mighty scourge of war may speedily pass away.","우리는 간절히 바라고 뜨겁게 기도합니다. 이 무서운 전쟁의 재앙이 빨리 지나가기를 말입니다.",[["fervently","뜨겁게, 간절히"],["scourge","재앙, 채찍"]],"전쟁이 끝나기를 바라는 대목입니다."],
["With malice toward none, with charity for all, with firmness in the right as God gives us to see the right, let us strive on to finish the work we are in.","누구에게도 악의를 품지 않고, 모두에게 너그러움을 베풀며, 하느님이 보여 주시는 옳음을 굳게 지키면서, 우리가 시작한 일을 끝내기 위해 계속 힘씁시다.",[["malice toward none","누구에게도 악의 없이"],["charity for all","모두에게 너그러움"],["strive on","계속 힘쓰다"]],"연설의 마지막 문장 앞부분입니다. 이긴 뒤의 태도를 말합니다."],
["To bind up the nation's wounds, to care for him who shall have borne the battle and for his widow and his orphan, to do all which may achieve and cherish a just and lasting peace among ourselves and with all nations.","나라의 상처를 싸매고, 싸움을 견뎌 낸 사람과 그 아내와 아이를 돌보며, 우리 사이에서도 모든 나라와도 정의롭고 오래가는 평화를 이루고 지켜 낼 모든 일을 합시다.",[["bind up the wounds","상처를 싸매다"],["widow and orphan","과부와 고아"],["cherish","소중히 지키다"]],"연설의 마지막 문장 뒷부분입니다."]
],
churchill:[
["I have nothing to offer but blood, toil, tears, and sweat.","제가 드릴 수 있는 것은 피와 고생과 눈물과 땀뿐입니다.",[["toil","고생, 힘든 노동"],["sweat","땀"]],"1940년 5월 13일, 총리가 된 뒤 첫 의회 연설입니다. 짧은 발췌입니다."],
["We have before us an ordeal of the most grievous kind.","우리 앞에는 가장 힘든 시련이 놓여 있습니다.",[["ordeal","시련"],["grievous","몹시 힘든, 가혹한"]],"쉬운 약속을 하지 않겠다는 말입니다."],
["You ask, what is our policy? I say it is to wage war by land, sea, and air.","우리의 정책이 무엇이냐고 묻는다면, 땅과 바다와 하늘에서 전쟁을 치르는 것이라고 답하겠습니다.",[["wage war","전쟁을 치르다"],["policy","정책"]],"묻고 답하는 방식으로 말합니다."],
["You ask, what is our aim? I can answer in one word. It is victory.","우리의 목표가 무엇이냐고 묻는다면, 한 단어로 답할 수 있습니다. 승리입니다.",[["aim","목표"],["victory","승리"]],"목표를 한 단어로 못 박습니다."],
["We shall not flag or fail. We shall go on to the end.","우리는 지치지도, 실패하지도 않을 것입니다. 끝까지 갈 것입니다.",[["flag","지치다, 기운이 빠지다"],["go on to the end","끝까지 가다"]],"1940년 6월 4일 연설의 마지막 부분입니다. 짧은 발췌입니다."],
["We shall fight in France, we shall fight on the seas and oceans, we shall fight with growing confidence and growing strength in the air.","우리는 프랑스에서 싸우고, 바다에서 싸우고, 하늘에서는 점점 커지는 자신감과 힘으로 싸울 것입니다.",[["growing confidence","점점 커지는 자신감"],["strength","힘"]],"같은 말을 반복해 결심을 보여 줍니다."],
["We shall defend our island, whatever the cost may be.","어떤 대가를 치르더라도 우리 섬을 지킬 것입니다.",[["defend","지키다"],["whatever the cost","어떤 대가를 치르더라도"]],"영국 섬을 지키겠다는 말입니다."],
["We shall fight on the beaches, we shall fight on the landing grounds, we shall fight in the fields and in the streets, we shall fight in the hills; we shall never surrender.","우리는 해변에서 싸우고, 상륙 지점에서 싸우고, 들판과 거리에서 싸우고, 언덕에서 싸울 것입니다. 우리는 결코 항복하지 않을 것입니다.",[["landing grounds","상륙 지점"],["surrender","항복하다"]],"가장 유명한 대목입니다."]
],
kennedy:[
["We observe today not a victory of party, but a celebration of freedom—symbolizing an end, as well as a beginning—signifying renewal, as well as change.","오늘 우리는 한 정당의 승리를 보는 것이 아니라 자유를 축하하고 있습니다. 이것은 끝이면서 시작이고, 새로워짐이면서 변화입니다.",[["observe","(행사를) 치르다, 지켜보다"],["renewal","새로워짐"]],"1961년 1월 20일 취임 연설 첫 문장입니다."],
["Let the word go forth from this time and place, to friend and foe alike, that the torch has been passed to a new generation of Americans.","이 시간, 이 자리에서 친구에게도 적에게도 이 말이 전해지게 합시다. 횃불이 새로운 세대의 미국인들에게 넘어갔다는 말입니다.",[["foe","적"],["the torch has been passed","횃불이 넘어갔다, 바통을 넘겼다"]],"젊은 세대가 나라를 맡는다는 선언입니다."],
["Let every nation know, whether it wishes us well or ill, that we shall pay any price, bear any burden, meet any hardship, support any friend, oppose any foe to assure the survival and the success of liberty.","모든 나라가 알기를 바랍니다. 우리를 좋게 보든 나쁘게 보든, 우리는 자유가 살아남고 성공하도록 어떤 대가도 치르고, 어떤 짐도 지고, 어떤 어려움도 맞서고, 어떤 친구도 돕고, 어떤 적과도 맞설 것입니다.",[["bear any burden","어떤 짐도 지다"],["assure the survival","살아남음을 보장하다"]],"냉전 시대의 다짐입니다."],
["In the long history of the world, only a few generations have been granted the role of defending freedom in its hour of maximum danger.","세상의 긴 역사에서, 자유가 가장 큰 위험에 빠진 때에 자유를 지키는 역할을 맡은 세대는 몇 되지 않습니다.",[["be granted the role","역할을 맡게 되다"],["maximum danger","가장 큰 위험"]],"자기 세대의 책임을 말합니다."],
["I do not shrink from this responsibility—I welcome it.","저는 이 책임에서 물러서지 않습니다. 기꺼이 받아들입니다.",[["shrink from","물러서다, 피하다"],["welcome it","기꺼이 받아들이다"]],"짧고 강한 문장입니다."],
["And so, my fellow Americans: ask not what your country can do for you—ask what you can do for your country.","그러니 동료 미국인 여러분, 나라가 여러분을 위해 무엇을 해 줄 수 있는지 묻지 말고, 여러분이 나라를 위해 무엇을 할 수 있는지 물으십시오.",[["fellow Americans","동료 미국인 여러분"],["ask not","묻지 마라 (옛 어순)"]],"케네디 연설에서 가장 유명한 문장입니다."],
["My fellow citizens of the world: ask not what America will do for you, but what together we can do for the freedom of man.","세상의 동료 시민 여러분, 미국이 여러분을 위해 무엇을 할지 묻지 말고, 우리가 함께 인간의 자유를 위해 무엇을 할 수 있는지 물으십시오.",[["citizens of the world","세상의 시민"],["together","함께"]],"미국인에게 한 말을 세계로 넓힙니다."],
["With a good conscience our only sure reward, with history the final judge of our deeds, let us go forth to lead the land we love.","깨끗한 양심을 유일한 확실한 보상으로 삼고, 역사를 우리 행동의 마지막 심판자로 삼아, 우리가 사랑하는 이 땅을 이끌어 나갑시다.",[["conscience","양심"],["deeds","행동, 한 일"]],"연설 마지막 문장의 앞부분입니다."]
],
fdr:[
["This is a day of national consecration.","오늘은 나라 전체가 마음을 바치는 날입니다.",[["consecration","바침, 헌신"],["national","나라 전체의"]],"1933년 3월 4일 첫 취임 연설입니다."],
["This is preeminently the time to speak the truth, the whole truth, frankly and boldly.","지금이야말로 진실을, 진실 전체를, 솔직하고 대담하게 말할 때입니다.",[["preeminently","무엇보다, 바로"],["frankly and boldly","솔직하고 대담하게"]],"대공황의 어려움을 숨기지 않겠다는 말입니다."],
["Nor need we shrink from honestly facing conditions in our country today.","오늘 우리 나라의 형편을 솔직히 마주하는 일에서 물러설 필요도 없습니다.",[["shrink from","물러서다"],["facing conditions","형편을 마주하다"]],"현실을 똑바로 보자는 말입니다."],
["This great Nation will endure as it has endured, will revive and will prosper.","이 위대한 나라는 지금까지 버텨 온 것처럼 버틸 것이고, 되살아나 번영할 것입니다.",[["endure","버티다"],["revive and prosper","되살아나 번영하다"]],"희망을 주는 문장입니다."],
["So, first of all, let me assert my firm belief that the only thing we have to fear is fear itself—nameless, unreasoning, unjustified terror which paralyzes needed efforts to convert retreat into advance.","그러니 무엇보다, 제가 굳게 믿는 바를 말하겠습니다. 우리가 두려워해야 할 유일한 것은 두려움 그 자체입니다. 이름도 없고, 이치에도 맞지 않고, 근거도 없는 공포 말입니다. 그 공포는 물러섬을 나아감으로 바꾸는 데 필요한 노력을 마비시킵니다.",[["assert my firm belief","굳은 믿음을 말하다"],["fear itself","두려움 그 자체"],["paralyze","마비시키다"]],"루스벨트 연설에서 가장 유명한 문장입니다."],
["In every dark hour of our national life a leadership of frankness and vigor has met with that understanding and support of the people themselves which is essential to victory.","우리 나라 역사의 어두운 시기마다, 솔직하고 힘 있는 지도력은 승리에 꼭 필요한 국민의 이해와 지지를 받아 왔습니다.",[["vigor","힘, 활력"],["essential to victory","승리에 꼭 필요한"]],"국민의 지지를 부탁하는 대목입니다."]
],
shakespeare:[
["To be, or not to be, that is the question.","사느냐 죽느냐, 그것이 문제입니다.",[["to be, or not to be","존재하느냐 마느냐"]],"햄릿이 혼자 말하는 유명한 독백의 첫 줄입니다."],
["Whether 'tis nobler in the mind to suffer the slings and arrows of outrageous fortune, or to take arms against a sea of troubles.","잔인한 운명이 던지는 돌과 화살을 마음으로 견디는 것이 고귀한가, 아니면 끝없는 고통의 바다에 맞서 무기를 드는 것이 고귀한가.",[["'tis","it is의 옛 줄임말"],["slings and arrows","돌팔매와 화살, 곧 시련"],["take arms against","~에 맞서 무기를 들다"]],"햄릿 독백의 이어지는 부분입니다."],
["All the world's a stage, and all the men and women merely players.","세상은 모두 무대이고, 모든 남자와 여자는 그저 배우일 뿐입니다.",[["merely","그저, 단지"],["players","배우들"]],"뜻대로 살라는 희극 속 대사입니다."],
["Cowards die many times before their deaths; the valiant never taste of death but once.","겁쟁이는 죽기 전에 여러 번 죽지만, 용감한 사람은 죽음을 한 번만 맛봅니다.",[["cowards","겁쟁이들"],["the valiant","용감한 사람들"]],"줄리어스 시저 속 시저의 대사입니다."],
["Friends, Romans, countrymen, lend me your ears.","친구들이여, 로마인들이여, 동포들이여, 제 말에 귀를 기울여 주십시오.",[["lend me your ears","제 말에 귀를 기울여 주세요"],["countrymen","동포들"]],"안토니우스가 군중 앞에서 연설을 시작하는 말입니다."],
["Uneasy lies the head that wears a crown.","왕관을 쓴 머리는 편히 누울 수 없습니다.",[["uneasy","편하지 않은"],["wears a crown","왕관을 쓰다"]],"헨리 4세에서 왕이 한 말입니다. 권력의 무게를 말합니다."],
["Tomorrow, and tomorrow, and tomorrow, creeps in this petty pace from day to day.","내일, 또 내일, 또 내일이, 하루하루 이 하찮은 속도로 기어옵니다.",[["creeps","기어온다, 느리게 다가온다"],["petty pace","하찮은 속도"]],"맥베스의 독백입니다."],
["Life's but a walking shadow, a poor player that struts and frets his hour upon the stage and then is heard no more.","인생은 그저 걸어 다니는 그림자, 무대 위에서 자기 시간 동안 뽐내고 안달하다가 더는 들리지 않게 되는 가엾은 배우일 뿐입니다.",[["walking shadow","걸어 다니는 그림자"],["struts and frets","뽐내고 안달하다"]],"맥베스 독백의 이어지는 부분입니다."]
],
kjv:[
["The LORD is my shepherd; I shall not want.","주님은 나의 목자이시니, 내게 부족함이 없을 것입니다.",[["shepherd","목자"],["I shall not want","부족함이 없을 것이다"]],"시편 23편 첫 절입니다. want는 여기서 '부족하다'라는 뜻입니다."],
["He maketh me to lie down in green pastures: he leadeth me beside the still waters.","그분은 나를 푸른 풀밭에 눕게 하시고, 잔잔한 물 곁으로 이끄십니다.",[["maketh / leadeth","makes / leads의 옛 형태"],["still waters","잔잔한 물"]],"옛 영어의 -eth 어미를 볼 수 있습니다."],
["He restoreth my soul: he leadeth me in the paths of righteousness for his name's sake.","그분은 내 영혼을 되살리시고, 그 이름 때문에 나를 옳은 길로 이끄십니다.",[["restoreth my soul","내 영혼을 되살리다"],["righteousness","옳음, 의로움"]],"시편 23편 셋째 절입니다."],
["Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me.","비록 내가 죽음의 그림자가 드리운 골짜기를 걸을지라도, 악을 두려워하지 않겠습니다. 주님이 나와 함께 계시기 때문입니다.",[["Yea, though","비록 ~일지라도"],["thou art","you are의 옛 형태"]],"시편 23편에서 가장 많이 인용되는 절입니다."],
["Thy rod and thy staff they comfort me.","주님의 막대기와 지팡이가 나를 위로합니다.",[["thy","your의 옛 형태"],["rod and staff","막대기와 지팡이"]],"목자가 양을 지키는 도구입니다."],
["Surely goodness and mercy shall follow me all the days of my life.","분명히 선하심과 자비가 내 평생의 모든 날에 나를 따를 것입니다.",[["goodness and mercy","선하심과 자비"],["all the days of my life","내 평생의 모든 날"]],"시편 23편 마지막 절 앞부분입니다."],
["To every thing there is a season, and a time to every purpose under the heaven.","모든 것에는 때가 있고, 하늘 아래 모든 일에는 정한 시간이 있습니다.",[["season","때, 계절"],["purpose","목적, 일"]],"전도서 3장 첫 절입니다."],
["A time to be born, and a time to die; a time to plant, and a time to pluck up that which is planted.","태어날 때가 있고 죽을 때가 있으며, 심을 때가 있고 심은 것을 뽑을 때가 있습니다.",[["pluck up","뽑아내다"],["that which is planted","심어진 것"]],"전도서 3장의 이어지는 부분입니다."]
],
emerson:[
["Trust thyself: every heart vibrates to that iron string.","자기 자신을 믿으십시오. 모든 마음은 그 쇠줄에 맞춰 울립니다.",[["thyself","yourself의 옛 형태"],["vibrates","울린다, 진동한다"]],"자기신뢰 수필의 핵심 문장입니다."],
["Whoso would be a man must be a nonconformist.","사람답게 살려는 사람은 남을 따라 하기만 해서는 안 됩니다.",[["Whoso","~하는 사람은 누구나"],["nonconformist","남을 따라 하지 않는 사람"]],"남의 기준에 맞추지 말라는 말입니다."],
["Nothing is at last sacred but the integrity of your own mind.","결국 거룩한 것은 자기 마음의 온전함뿐입니다.",[["sacred","거룩한"],["integrity","온전함, 정직함"]],"자기 생각을 지키라는 뜻입니다."],
["A foolish consistency is the hobgoblin of little minds.","어리석은 한결같음은 작은 마음들을 겁주는 도깨비입니다.",[["foolish consistency","어리석은 한결같음"],["hobgoblin","도깨비, 겁주는 것"]],"앞말과 다르다고 겁먹지 말라는 말입니다."],
["To be great is to be misunderstood.","위대하다는 것은 오해받는 것입니다.",[["to be great","위대하다는 것"],["misunderstood","오해받는"]],"짧지만 자주 인용되는 문장입니다."],
["Insist on yourself; never imitate.","자기 자신을 고집하십시오. 결코 흉내 내지 마십시오.",[["insist on yourself","자기 자신을 고집하다"],["imitate","흉내 내다"]],"수필 후반부의 문장입니다."]
]
};
/* 명문장 64개: [english, korean, [[단어,뜻],...], 출처·배경] 저작권 만료 고전 중심 */
const QUOTE_RAW = [
["Knowledge is power.","아는 것이 힘입니다.",[["knowledge","지식"],["power","힘"]],"프랜시스 베이컨, 『명상록』(1597) 계열 표현."],
["I think, therefore I am.","나는 생각한다, 그러므로 나는 존재한다.",[["therefore","그러므로"]],"르네 데카르트, 『방법서설』(1637)의 영어 표현."],
["Man is born free, and everywhere he is in chains.","인간은 자유롭게 태어났으나, 어디에서나 쇠사슬에 묶여 있다.",[["in chains","쇠사슬에 묶여"]],"장자크 루소, 『사회계약론』(1762) 첫 문장의 영어 번역."],
["Give me liberty, or give me death!","자유를 주십시오, 아니면 죽음을 주십시오!",[["liberty","자유"]],"패트릭 헨리가 1775년 연설에서 한 말로 전해집니다."],
["These are the times that try men's souls.","지금은 사람들의 영혼을 시험하는 시대입니다.",[["try","시험하다"],["souls","영혼"]],"토머스 페인, 『미국의 위기』(1776)."],
["Common sense is not so common.","상식은 그렇게 흔한 것이 아닙니다.",[["common sense","상식"],["common","흔한"]],"볼테르에게서 온 말로 자주 인용됩니다."],
["Well done is better than well said.","잘 말하는 것보다 잘하는 것이 낫습니다.",[["well done","잘 해낸"],["well said","잘 말한"]],"벤저민 프랭클린, 『가난한 리처드의 달력』."],
["Early to bed and early to rise makes a man healthy, wealthy, and wise.","일찍 자고 일찍 일어나면 건강하고 부유하고 지혜로워진다.",[["rise","일어나다"],["wealthy","부유한"]],"벤저민 프랭클린의 격언."],
["An investment in knowledge pays the best interest.","지식에 투자하는 것이 가장 큰 이자를 줍니다.",[["investment","투자"],["interest","이자"]],"벤저민 프랭클린에게서 온 말로 인용됩니다."],
["Lost time is never found again.","잃어버린 시간은 다시 찾을 수 없습니다.",[["lost time","잃어버린 시간"]],"벤저민 프랭클린의 격언."],
["We must all hang together, or assuredly we shall all hang separately.","우리는 모두 함께 뭉쳐야 합니다. 그렇지 않으면 틀림없이 따로따로 목매달릴 것입니다.",[["hang together","함께 뭉치다"],["separately","따로따로"]],"벤저민 프랭클린이 독립선언 서명 때 한 말로 전해집니다."],
["Honesty is the best policy.","정직이 최선의 방책입니다.",[["honesty","정직"],["policy","방책"]],"오래된 영어 격언으로 프랭클린도 인용했습니다."],
["It is never too late to be what you might have been.","될 수 있었던 모습이 되기에 너무 늦은 때는 없습니다.",[["might have been","될 수 있었던"]],"조지 엘리엇에게서 온 말로 인용됩니다."],
["The only way to get rid of a temptation is to yield to it.","유혹을 없애는 유일한 길은 그 유혹에 넘어가는 것입니다.",[["temptation","유혹"],["yield to","~에 넘어가다"]],"오스카 와일드, 『도리언 그레이의 초상』(1890)."],
["We are all in the gutter, but some of us are looking at the stars.","우리는 모두 시궁창에 있지만, 그중 몇몇은 별을 바라보고 있습니다.",[["gutter","시궁창, 도랑"],["stars","별"]],"오스카 와일드, 희곡 『윈더미어 부인의 부채』(1892)."],
["To live is the rarest thing in the world. Most people exist, that is all.","사는 것은 세상에서 가장 드문 일입니다. 대부분의 사람은 그저 존재할 뿐입니다.",[["rarest","가장 드문"],["exist","존재하다"]],"오스카 와일드의 말로 인용됩니다."],
["Always forgive your enemies; nothing annoys them so much.","언제나 적을 용서하십시오. 그만큼 적을 짜증 나게 하는 일은 없습니다.",[["forgive","용서하다"],["annoy","짜증 나게 하다"]],"오스카 와일드에게서 온 말로 인용됩니다."],
["It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.","재산이 넉넉한 독신 남자에게는 아내가 필요할 것이라는 점은 누구나 인정하는 진리입니다.",[["universally acknowledged","누구나 인정하는"],["in want of","~이 필요한"]],"제인 오스틴, 『오만과 편견』(1813) 첫 문장."],
["There is no charm equal to tenderness of heart.","마음의 다정함만큼 매력적인 것은 없습니다.",[["charm","매력"],["tenderness","다정함"]],"제인 오스틴, 『엠마』(1815)."],
["It was the best of times, it was the worst of times.","최고의 시절이었고, 최악의 시절이었습니다.",[["the best of times","최고의 시절"],["the worst of times","최악의 시절"]],"찰스 디킨스, 『두 도시 이야기』(1859) 첫 문장."],
["No one is useless in this world who lightens the burdens of another.","다른 사람의 짐을 가볍게 해 주는 사람은 이 세상에서 쓸모없는 사람이 아닙니다.",[["useless","쓸모없는"],["lightens the burdens","짐을 가볍게 하다"]],"찰스 디킨스에게서 온 말로 인용됩니다."],
["Have a heart that never hardens, and a temper that never tires, and a touch that never hurts.","굳어지지 않는 마음과, 지치지 않는 성품과, 아프게 하지 않는 손길을 가지십시오.",[["hardens","굳어지다"],["temper","성품, 기질"]],"찰스 디킨스, 『우리 서로의 친구』(1865)."],
["Call me Ishmael.","나를 이스마엘이라 불러 주십시오.",[["call me","나를 ~라 불러라"]],"허먼 멜빌, 『모비딕』(1851) 첫 문장."],
["The child is father of the man.","아이는 어른의 아버지입니다. 어릴 때의 모습이 어른의 모습을 만듭니다.",[["child","아이"],["father of the man","어른의 아버지"]],"윌리엄 워즈워스, 시 「무지개」(1807)."],
["The reports of my death are greatly exaggerated.","제가 죽었다는 보도는 크게 과장된 것입니다.",[["reports","보도"],["exaggerated","과장된"]],"마크 트웨인이 한 말로 전해집니다."],
["It is wiser to find out than to suppose.","짐작하는 것보다 알아내는 것이 더 지혜롭습니다.",[["find out","알아내다"],["suppose","짐작하다"]],"마크 트웨인에게서 온 말로 인용됩니다."],
["Courage is resistance to fear, mastery of fear, not absence of fear.","용기는 두려움이 없는 것이 아니라, 두려움에 맞서고 두려움을 다스리는 것입니다.",[["courage","용기"],["mastery","다스림, 숙달"]],"마크 트웨인, 『얼간이 윌슨』(1894) 계열."],
["Kindness is the language which the deaf can hear and the blind can see.","친절은 귀먹은 사람도 들을 수 있고 눈먼 사람도 볼 수 있는 언어입니다.",[["kindness","친절"],["the deaf / the blind","귀먹은 사람 / 눈먼 사람"]],"마크 트웨인에게서 온 말로 인용됩니다."],
["The secret of getting ahead is getting started.","앞으로 나아가는 비결은 시작하는 것입니다.",[["getting ahead","앞으로 나아가다"],["getting started","시작하다"]],"마크 트웨인에게서 온 말로 자주 인용됩니다."],
["Go confidently in the direction of your dreams. Live the life you have imagined.","꿈이 가리키는 방향으로 자신 있게 가십시오. 상상해 온 삶을 사십시오.",[["confidently","자신 있게"],["imagined","상상해 온"]],"헨리 데이비드 소로, 『월든』(1854)."],
["Whatever you are, be a good one.","무엇이 되든, 좋은 사람이 되십시오.",[["whatever you are","무엇이든"]],"에이브러햄 링컨에게서 온 말로 인용됩니다."],
["Nearly all men can stand adversity, but if you want to test a man's character, give him power.","거의 모든 사람은 역경을 견딜 수 있지만, 사람의 인격을 시험하려면 그에게 권력을 주십시오.",[["adversity","역경"],["character","인격"]],"에이브러햄 링컨에게서 온 말로 인용됩니다."],
["A house divided against itself cannot stand.","스스로 갈라진 집은 설 수 없습니다.",[["divided against itself","스스로 갈라진"],["stand","서다, 버티다"]],"링컨이 1858년 연설에서 성경 구절을 인용한 말입니다."],
["I am a slow walker, but I never walk back.","저는 느리게 걷는 사람이지만, 결코 뒤로 걷지는 않습니다.",[["slow walker","느리게 걷는 사람"],["walk back","뒤로 걷다"]],"에이브러햄 링컨에게서 온 말로 인용됩니다."],
["No man is an island, entire of itself.","어느 누구도 그 자체로 완전한 섬이 아닙니다.",[["island","섬"],["entire of itself","그 자체로 완전한"]],"존 던, 『위급한 때의 기도』(1624)."],
["Beauty is truth, truth beauty.","아름다움은 진리이고, 진리는 아름다움입니다.",[["beauty","아름다움"],["truth","진리"]],"존 키츠, 시 「그리스 항아리에 부치는 송시」(1819)."],
["The arc of the moral universe is long, but it bends toward justice.","도덕적 우주의 호는 길지만, 정의 쪽으로 굽어 있습니다.",[["arc","호, 곡선"],["bends toward","~쪽으로 굽다"]],"시어도어 파커의 말을 킹 목사가 인용해 유명해졌습니다."],
["Ask, and it shall be given you; seek, and ye shall find; knock, and it shall be opened unto you.","구하십시오, 그러면 받을 것입니다. 찾으십시오, 그러면 찾을 것입니다. 두드리십시오, 그러면 열릴 것입니다.",[["ye","you의 옛 형태"],["unto you","당신에게"]],"성경 마태복음 7장 7절, 킹 제임스판."],
["For where your treasure is, there will your heart be also.","당신의 보물이 있는 곳에 당신의 마음도 있을 것입니다.",[["treasure","보물"],["heart","마음"]],"성경 마태복음 6장 21절, 킹 제임스판."],
["In the beginning God created the heaven and the earth.","태초에 하느님이 하늘과 땅을 만드셨습니다.",[["in the beginning","태초에"],["created","만드셨다"]],"성경 창세기 1장 1절, 킹 제임스판."],
["Let there be light: and there was light.","빛이 있으라 하시니, 빛이 있었습니다.",[["let there be light","빛이 있으라"]],"성경 창세기 1장 3절, 킹 제임스판."],
["Love is patient, love is kind.","사랑은 오래 참고, 사랑은 친절합니다.",[["patient","오래 참는"],["kind","친절한"]],"성경 고린도전서 13장의 뜻을 현대 영어로 옮긴 표현입니다. 킹 제임스판은 charity를 씁니다."],
["This too shall pass.","이 또한 지나갈 것입니다.",[["shall pass","지나갈 것이다"]],"오래된 페르시아 이야기에서 온 말로 영어권에서 널리 쓰입니다."],
["Carpe diem. Seize the day.","오늘을 잡으십시오. 지금 이 날을 붙잡으십시오.",[["seize","붙잡다"],["the day","오늘, 이 날"]],"로마 시인 호라티우스의 라틴어와 그 영어 번역."],
["Brevity is the soul of wit.","짧게 말하는 것이 재치의 핵심입니다.",[["brevity","짧음, 간결함"],["wit","재치"]],"셰익스피어, 『햄릿』 속 폴로니어스의 대사."],
["The lady doth protest too much, methinks.","저 부인은 너무 지나치게 부인하는 것 같습니다.",[["doth","does의 옛 형태"],["methinks","내 생각에는 (옛 표현)"]],"셰익스피어, 『햄릿』."],
["What's in a name? That which we call a rose by any other name would smell as sweet.","이름이 무엇이 중요합니까? 장미라고 부르는 것은 다른 이름으로 불러도 똑같이 향기로울 것입니다.",[["by any other name","다른 이름으로 불러도"],["smell as sweet","똑같이 향기롭다"]],"셰익스피어, 『로미오와 줄리엣』."],
["Some are born great, some achieve greatness, and some have greatness thrust upon them.","어떤 사람은 위대하게 태어나고, 어떤 사람은 위대함을 이루며, 어떤 사람은 위대함이 떠맡겨집니다.",[["achieve greatness","위대함을 이루다"],["thrust upon","떠맡겨진"]],"셰익스피어, 『십이야』."],
["The better part of valour is discretion.","용기의 더 나은 부분은 신중함입니다.",[["valour","용기"],["discretion","신중함"]],"셰익스피어, 『헨리 4세』."],
["Now is the winter of our discontent.","지금은 우리 불만의 겨울입니다.",[["discontent","불만"],["winter","겨울"]],"셰익스피어, 『리처드 3세』 첫 줄."],
["A little learning is a dangerous thing.","어설프게 아는 것은 위험한 일입니다.",[["a little learning","조금 아는 것"],["dangerous","위험한"]],"알렉산더 포프, 『비평론』(1711)."],
["To err is human; to forgive, divine.","실수하는 것은 인간의 일이고, 용서하는 것은 신의 일입니다.",[["to err","실수하다"],["divine","신의, 거룩한"]],"알렉산더 포프, 『비평론』(1711)."],
["Hope springs eternal in the human breast.","희망은 인간의 가슴속에서 영원히 솟아납니다.",[["springs eternal","영원히 솟아나다"],["breast","가슴"]],"알렉산더 포프, 『인간론』(1733)."],
["If Winter comes, can Spring be far behind?","겨울이 오면, 봄이 멀리 있을 수 있겠습니까?",[["winter","겨울"],["far behind","멀리 뒤에"]],"퍼시 비시 셸리, 시 「서풍에 부치는 송시」(1819) 마지막 줄."],
["I wandered lonely as a cloud.","나는 구름처럼 외롭게 헤맸습니다.",[["wandered","헤맸다"],["lonely as a cloud","구름처럼 외롭게"]],"윌리엄 워즈워스, 시 「수선화」(1807) 첫 줄."],
["Less is more.","적을수록 더 많습니다. 덜어낼수록 더 좋아집니다.",[["less","더 적은"],["more","더 많은"]],"로버트 브라우닝의 시에서 온 표현으로 건축가 미스 반데어로에가 널리 썼습니다."],
["Time is money.","시간은 돈입니다.",[["time","시간"],["money","돈"]],"벤저민 프랭클린, 『젊은 상인에게 주는 조언』(1748)."],
["Practice makes perfect.","연습이 완벽을 만듭니다.",[["practice","연습"],["perfect","완벽한"]],"오래된 영어 격언."],
["Actions speak louder than words.","행동은 말보다 크게 말합니다.",[["actions","행동"],["louder than words","말보다 크게"]],"오래된 영어 격언."],
["Better late than never.","늦더라도 안 하는 것보다 낫습니다.",[["better late","늦은 편이 낫다"],["never","전혀 하지 않음"]],"오래된 영어 격언."],
["Where there is a will, there is a way.","뜻이 있는 곳에 길이 있습니다.",[["will","뜻, 의지"],["way","길, 방법"]],"오래된 영어 격언."],
["The mind is its own place, and in itself can make a Heaven of Hell, a Hell of Heaven.","마음은 그 자체의 자리이며, 그 안에서 지옥을 천국으로, 천국을 지옥으로 만들 수 있습니다.",[["mind","마음"],["Heaven of Hell","지옥을 천국으로"]],"존 밀턴, 『실낙원』(1667)."],
["The pen is mightier than the sword.","펜은 칼보다 강합니다.",[["pen","펜"],["mightier","더 강한"],["sword","칼"]],"에드워드 불워리턴, 희곡 『리슐리외』(1839)."],
["United we stand, divided we fall.","뭉치면 서고, 갈라지면 쓰러집니다.",[["united","뭉친"],["divided","갈라진"]],"오래된 격언으로 미국 건국 시기에도 쓰였습니다."]
];
function buildSentences(){
  const out=[];
  for(const w of WORKS){
    (SPEECH_RAW[w.id]||[]).forEach((r,i)=>{
      out.push({id:w.id+"-"+(i+1),type:"speech",workId:w.id,order:i+1,english:r[0],korean:r[1],
        vocab:r[2].map(v=>({term:v[0],meaning:v[1]})),source:w.author+" · "+w.title+" ("+w.year+")",background:r[3]});
    });
  }
  QUOTE_RAW.forEach((r,i)=>{
    out.push({id:"quote-"+(i+1),type:"quote",workId:"quotes",order:i+1,english:r[0],korean:r[1],
      vocab:r[2].map(v=>({term:v[0],meaning:v[1]})),source:r[3].split(".")[0],background:r[3]});
  });
  return out;
}
const SENTENCES = buildSentences();
const FAMOUS_DATA = {works:WORKS, sentences:SENTENCES};
if(typeof module!=="undefined" && module.exports){ module.exports=FAMOUS_DATA; }
if(typeof window!=="undefined"){ window.FAMOUS_DATA=FAMOUS_DATA; }
