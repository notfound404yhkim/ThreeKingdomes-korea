/* ============================================================================
   지니는 물건 더하기: 옛 무기·갑옷·말·옷, 그리고 벼린 물건의 이름표
   - 벼리거나 이름 지은 물건의 열쇠: 「바탕~벼린 단계~만든 이 id~이름」. 열쇠 안에 다 적혀 있어 저장·함께 하기에 따로 옮길 것이 없다
   - ITEMS[열쇠] 는 그때그때 바탕 물건에서 만들어 준다
   ============================================================================ */
const WARES={
  woodsword:{name:'나무검',icon:'🗡',kind:'무기',price:60,stats:{war:1},likes:'장군',desc:'박달나무를 깎은 검. 익히는 이의 첫 칼.'},
  stonesword:{name:'돌검',icon:'🗡',kind:'무기',price:120,stats:{war:2},likes:'장군',desc:'검은 돌을 갈아 만든 옛 검. 지금도 제사에 쓴다.'},
  goodsword:{name:'좋은 칼',icon:'🗡',kind:'무기',price:120,stats:{war:2},likes:'장군',desc:'장터에서 고른 잘 드는 칼.'},
  bronzesword:{name:'청동검',icon:'🗡',kind:'무기',price:220,stats:{war:3},likes:'장군',desc:'구리와 주석을 녹여 부은 검. 푸른빛이 돈다.'},
  axe:{name:'쇠도끼',icon:'⚒',kind:'무기',price:300,stats:{war:4},likes:'장군',desc:'방패째 쪼개는 무거운 도끼.'},
  steelsword:{name:'강철검',icon:'⚔',kind:'무기',price:750,stats:{war:7},likes:'장군',desc:'쇠를 접고 또 두드려 벼린 검. 쇠를 벤다.'},
  leatherarmor:{name:'가죽 갑옷',icon:'🦺',kind:'갑옷',price:180,stats:{lead:1},likes:'장군',desc:'기름 먹인 소가죽을 겹친 가벼운 갑옷.'},
  platearmor:{name:'판갑',icon:'🛡',kind:'갑옷',price:380,stats:{lead:2,war:1},likes:'장군',desc:'넓은 철판을 못으로 이은 갑옷.'},
  donkey:{name:'나귀',icon:'🐴',kind:'말',price:90,stats:{pol:1},desc:'걸음은 느려도 짐을 잘 진다.'},
  nag:{name:'조랑말',icon:'🐴',kind:'말',price:160,stats:{lead:1},likes:'장군',desc:'작지만 산길에 강한 말.'},
  steed:{name:'밤색말',icon:'🐎',kind:'말',price:250,stats:{lead:1,war:1},likes:'장군',desc:'다리가 곧고 숨이 긴 말.'},
  blackhorse:{name:'흑마',icon:'🐎',kind:'말',price:520,stats:{lead:2,war:2},likes:'장군',desc:'밤빛 털의 사나운 말. 적이 먼저 물러선다.'},
  whitehorse:{name:'백마',icon:'🐎',kind:'말',price:580,stats:{lead:2,cha:3},likes:'장군',desc:'눈처럼 흰 말. 하늘의 뜻이 깃든다고 여긴다.'},
  goodbook:{name:'귀한 책',icon:'📗',kind:'책',price:90,stats:{int:1},likes:'책사',desc:'손으로 베낀 옛글.'},
  rags:{name:'누더기',icon:'🧥',kind:'옷',wr:0,price:5,stats:{cha:-3},desc:'기운 데를 또 기운 옷. 사람들이 말을 낮춘다.'},
  hemp:{name:'베옷',icon:'👕',kind:'옷',wr:1,price:40,stats:{},desc:'삼베로 지은 수수한 옷.'},
  travel:{name:'나그네 옷',icon:'🧳',kind:'옷',wr:1,price:90,stats:{},hide:1,desc:'먼지 빛 겉옷. 남의 성에 스며들 때 덜 의심받는다.'},
  ramie:{name:'모시옷',icon:'👔',kind:'옷',wr:2,price:130,stats:{cha:1},desc:'잠자리 날개처럼 얇은 모시로 지은 옷.'},
  furcoat:{name:'털가죽옷',icon:'🧥',kind:'옷',wr:2,price:160,stats:{lead:1},likes:'장군',desc:'북녘의 바람을 막는 털옷.'},
  scholar:{name:'선비 옷',icon:'👔',kind:'옷',wr:2,price:240,stats:{int:1,pol:1},likes:'책사',desc:'소매가 넓은 깨끗한 옷.'},
  official:{name:'조정 관복',icon:'👘',kind:'옷',wr:3,price:340,stats:{pol:2,cha:1},likes:'책사',desc:'빛깔로 벼슬을 나타내는 옷.'},
  silkrobe:{name:'비단옷',icon:'👘',kind:'옷',wr:3,price:420,stats:{cha:3},desc:'걸을 때마다 물결치는 비단으로 지은 옷.'},
  brocade:{name:'금실 비단옷',icon:'🥻',kind:'옷',wr:4,price:900,stats:{cha:5},desc:'금실로 구름과 용을 수놓은 옷. 길 가던 이가 허리를 굽힌다.'}};
for(const k in WARES)ITEMS[k]={special:1,...WARES[k]};
ITEM_KIND_COL.옷='#6b3b62';
SHOP_SPECIAL.군수.push('steelsword','platearmor');SHOP_SPECIAL.철생산.push('steelsword','axe','platearmor');SHOP_SPECIAL.수렵.push('leatherarmor');
Object.assign(BAGS,{gruel:{n:'잣죽',i:'🥣',p:20,max:5,d:'앓는 이에게 좋다. 먹으면 체력이 8 오르고, 앓는 이에게 주면 병이 한 달 짧아진다'},silk:{n:'비단',i:'🧵',p:12,max:60,hide:1,d:'선물과 옷감으로 쓴다'}});
/* ---------- 벼린 물건 ---------- */
const MK_UP=[0,1,2,3,3,4,5,5,6,7,8],MK_MAX=10;
const mkParse=id=>{const a=String(id).split('~');return {b:a[0],lv:Math.min(MK_MAX,+a[1]||0),by:+a[2]||0,nm:a[3]||''};};
const mkId=x=>x.lv||x.by||x.nm?[x.b,x.lv||0,x.by||0,x.nm||''].join('~'):x.b;
const mkClean=s=>String(s||'').replace(/[^가-힣a-zA-Z0-9 ]/g,'').replace(/\s+/g,' ').trim().slice(0,8);
const mkMemo=new Map();
function mkItem(id){if(typeof id!=='string'||id.indexOf('~')<0)return undefined;const c=mkMemo.get(id);if(c)return c;const x=mkParse(id),b=Object.prototype.hasOwnProperty.call(ITEMS,x.b)?ITEMS[x.b]:null;if(!b)return undefined;
  const st={...b.stats},top=Object.keys(st).sort((p,q)=>st[q]-st[p])[0]||(b.kind==='갑옷'?'lead':'war');if(x.lv)st[top]=(st[top]||0)+MK_UP[x.lv];const nm=mkClean(x.nm);
  const it={...b,stats:st,name:(nm||b.name)+(x.lv?' +'+x.lv:''),price:Math.round(b.price*(1+x.lv*.25)/10)*10,special:1,base:x.b,lv:x.lv,mk:x.by,nm};
  Object.defineProperty(it,'desc',{enumerable:true,get(){const o=x.by&&typeof G!=='undefined'&&G&&G.officers?OFF(x.by):null;return (nm?b.name+'. ':'')+b.desc+(o?' '+cJo(o.name,'이','가')+' 만들었다.':'');}});mkMemo.set(id,it);return it;}
Object.setPrototypeOf(ITEMS,new Proxy(Object.create(null),{get:(t,k)=>mkItem(k),has:(t,k)=>!!mkItem(k)}));
// 무기와 말은 가장 좋은 하나만 힘이 된다 (말갑옷은 말과 함께 쓴다)
const itSlot=it=>it.kind==='무기'?'w':it.kind==='말'&&!/^horsearmor/.test(it.base||'')&&!(!it.base&&/말갑옷/.test(it.name))?'h':'';
const itSum=it=>Object.values(it.stats||{}).reduce((a,b)=>a+b,0);
function itBest(o){const B={};for(const id of o&&o.items||[]){const it=ITEMS[id],s=it&&itSlot(it);if(s&&(!B[s]||itSum(it)>itSum(ITEMS[B[s]])))B[s]=id;}return B;}
itemBonus=function(o,k){if(!o)return 0;let s=0,B=null;const seen={};for(const id of o.items||[]){const it=ITEMS[id];if(!it||it.kind==='옷')continue;const sl=itSlot(it);if(sl){B=B||itBest(o);if(B[sl]!==id||seen[sl])continue;seen[sl]=1;}if(it.stats&&it.stats[k])s+=it.stats[k];}
  const w=o.wear&&ITEMS[o.wear];if(w&&w.stats&&w.stats[k])s+=w.stats[k];return s;};
// 그림 글자를 그림으로 바꿀 때 물건 이름을 보고 고른다 (uiicons.js)
{const pre=(e,r)=>{const o=UIC_RULES[e];UIC_RULES[e]=[...r,...(Array.isArray(o)?o:[o===undefined?null:o])];},sw=/^\s*([가-힣]+ )?([가-힣A-Za-z0-9 ]*(검|칼|대도|도))(?![가-힣])/;
  pre('🗡',[[sw,'gSword']]);pre('⚔',[[/^\s*([가-힣]+ )?강철검/,'gSword']]);pre('⚒',[[/^\s*([가-힣]+ )?쇠도끼/,'tk_t_blade']]);pre('🐴',[[/^\s*([가-힣]+ )?(나귀|조랑말)/,'gHorse']]);}
