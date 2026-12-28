/* ============================================================================
   이름난 유물: 나라와 사람의 내력이 깃든 물건. 내력에 맞는 능력치와 특기를 준다
   - of: 그 물건이 난 나라들 · yr: 이 해부터 세상에 나온다 · rg: 그 물건이 나기 쉬운 고을 경제
   - 얻는 길: 그 나라 땅 시장에 아주 가끔 · 주막의 보물 의뢰 · 이름난 인물이 처음부터 지님
   ============================================================================ */
const RELICS={
  gaemahorse:{name:'개마무사의 말',icon:'🐎',kind:'말',price:1600,stats:{lead:4,war:3},skill:'charge',likes:'장군',of:['고구려'],yr:240,desc:'쇠비늘 갑옷을 입고도 지치지 않는 고구려 철기의 말. 지니면 돌격 특기.'},
  gogsword:{name:'고구려 장수의 검',icon:'🗡',kind:'무기',price:1700,stats:{war:7,lead:2},skill:'hero',likes:'장군',of:['고구려'],yr:0,desc:'북방의 싸움터를 누빈 장수의 큰 칼. 날에 이 빠진 자국이 많다. 지니면 일기당천 특기.'},
  crowflag:{name:'세발까마귀 군기',icon:'🚩',kind:'보물',price:1300,stats:{lead:4,cha:2},skill:'roar',of:['고구려','발해'],yr:0,desc:'해 속에 산다는 세발까마귀를 수놓은 깃발. 지니면 호령 특기.'},
  eulpaso:{name:'을파소의 죽간',icon:'📜',kind:'책',price:1500,stats:{pol:6,int:2},skill:'farm',likes:'책사',of:['고구려'],yr:194,desc:'봄에 곡식을 꾸어 주고 가을에 거두던 재상의 글. 지니면 농정 특기.'},
  fortline:{name:'산성 장인의 먹줄',icon:'📐',kind:'보물',price:750,stats:{pol:3,lead:2},skill:'siegeDef',of:['고구려','발해'],yr:0,desc:'가파른 산등성이에 성돌을 맞춰 쌓던 장인의 연장. 지니면 수성 특기.'},
  ogyeong:{name:'오경박사의 경전',icon:'📚',kind:'책',price:1200,stats:{int:4,pol:4},skill:'foresight',likes:'책사',of:['백제'],yr:372,desc:'백제 박사가 풀이를 적어 넣은 다섯 경전. 지니면 신산 특기.'},
  smiletile:{name:'산수무늬 벽돌',icon:'🧱',kind:'보물',price:650,stats:{pol:4,cha:1},skill:'build',of:['백제'],yr:538,desc:'산과 물과 구름을 새긴 사비의 벽돌. 지니면 축성 특기.'},
  seachart:{name:'백제 뱃사람의 물길 그림',icon:'🧭',kind:'책',price:950,stats:{int:3,lead:2},skill:'navy',of:['백제','탐라','가야','금관가야'],yr:0,desc:'물때와 바람, 섬의 생김새를 적은 그림. 지니면 수군 특기.'},
  hwarang:{name:'화랑의 놀이개',icon:'🎀',kind:'보물',price:1300,stats:{cha:6,war:1},skill:'inspire',of:['신라'],yr:540,desc:'산천을 함께 떠돌던 벗들이 나누어 가진 옥 장식. 지니면 고무 특기.'},
  wingcrown:{name:'새날개 관장식',icon:'🪽',kind:'보물',price:1400,stats:{cha:5,pol:3},skill:'virtue',of:['신라'],yr:400,desc:'날아오르는 새의 날개를 본뜬 금 장식. 관에 꽂는다. 지니면 인덕 특기.'},
  crossbow:{name:'쇠뇌 장인의 방아쇠',icon:'⚙',kind:'무기',price:900,stats:{int:2,war:3},skill:'volley',of:['신라'],yr:550,desc:'천 걸음을 날린다는 쇠뇌의 청동 방아쇠. 지니면 일제사격 특기.'},
  gayaarmor:{name:'가야 철갑옷',icon:'🛡',kind:'갑옷',price:1450,stats:{lead:5,war:2},skill:'iron',likes:'장군',of:['가야','금관가야','대가야'],yr:0,desc:'세모 철판을 빈틈없이 이은 가야의 갑옷. 지니면 철벽 특기.'},
  gayageum:{name:'가야의 열두 줄 금',icon:'🎼',kind:'보물',price:1150,stats:{cha:5,int:2},skill:'envoy',of:['가야','대가야','신라'],yr:520,desc:'열두 달을 본떠 줄을 맨 악기. 소리로 이웃 나라의 마음을 얻는다. 지니면 외교 특기.'},
  malgalbow:{name:'말갈 사냥꾼의 활',icon:'🏹',kind:'무기',price:1000,stats:{war:5,int:1},skill:'pursuit',likes:'장군',of:['말갈','여진','발해'],yr:0,desc:'달아나는 짐승을 끝까지 쫓던 사냥꾼의 나무활. 지니면 추격 특기.'}};
for(const k in RELICS){ITEMS[k]={special:1,hunt:1,relic:1,...RELICS[k]};if(!ITEM_IDS.includes(k))ITEM_IDS.push(k);}
// 그해 세상에 나온 물건인가 (다른 보물은 늘 참)
const relicOK=id=>{const x=RELICS[id];return !x||!G||G.year>=x.yr;};
// 이름난 인물은 처음부터 지닌다
for(const [nm,id] of Object.entries({'을파소':'eulpaso','온달':'gogsword','연개소문':'gogsword','양만춘':'fortline','을지문덕':'crowflag','광개토왕':'gaemahorse','사다함':'hwarang','관창':'hwarang','김유신':'hwarang','우륵':'gayageum','고흥':'ogyeong','왕인':'ogyeong','구진천':'crossbow'}))ITEM_BY_NAME[nm]=[...new Set([...(ITEM_BY_NAME[nm]||[]),id])];
{const _ii=initItems;initItems=function(){const r=_ii.apply(this,arguments);for(const o of G.officers)if(o.items&&o.items.some(i=>!relicOK(i)))o.items=o.items.filter(relicOK);return r;};}
// 그 유물이 난 나라 땅의 시장에 가끔 (석 달에 한 번 물건이 바뀔 때)
{const _rs=rollShop;rollShop=function(r){const a=_rs.apply(this,arguments);try{const L=Object.keys(RELICS).filter(k=>relicOK(k)&&RELICS[k].of.includes(r.owner)&&!a.includes(k));if(L.length&&Math.random()<(r.nodeType==='왕도'?.14:.05)){a.push(pick(L));r.shop=a;}}catch(e){console.error(e);}return a;};}
