'use strict';
// ============================================================
//  방랑군: 나라 없이 떠도는 무리
//  하야하고 떠나거나 처음부터 방랑군으로 시작한다. 의병을 모으고 인재를 얻어
//  빈 땅(중립)에서 거병하거나, 남의 고을에서 반란을 일으켜 나라를 세운다.
//  방랑군도 하나의 '나라'(G.nations[이름].wander=true)로 다루되 고을이 없다.
//  병사는 N.band, 금전·식량은 N._gold·N._food(고을이 없으면 나라 몫으로 쌓인다)에 둔다.
// ============================================================
const isWander=()=>!!(G&&G.nations[G.player]&&G.nations[G.player].wander);
const bandOf=()=>{const N=G.nations[G.player];return N.band||(N.band={});};
const wanderMates=()=>officersOf(G.player).filter(o=>o.id!==G.me);
// 방랑군 병사는 가야 계열 병과(검·창·방패·장궁)로 모인다
const WANDER_MIX=[['sword',.4],['spear',.3],['longbow',.2],['shield',.1]];
function addBand(t){const b=bandOf();for(const k in t||{})if(t[k]>0)b[k]=(b[k]||0)+t[k];}
function bandMix(n){const t={};let left=Math.floor(n/10)*10;WANDER_MIX.forEach(([k,f],i)=>{const v=i===WANDER_MIX.length-1?left:Math.floor(n*f/10)*10;t[k]=v;left-=v;});return t;}

// 방랑군 나라 만들기: 이름은 우두머리 이름에서 (나라를 세울 때 새 이름을 정한다)
function makeWanderNation(me){
  let name=`${me.name}의 무리`;let i=2;while(G.nations[name]&&G.nations[name].alive)name=`${me.name}의 무리 ${i++}`;
  const N=ensureNation(name,{color:'#d8c08a',dark:'#4a3f28',hue:'hue-rotate(25deg) saturate(.55) brightness(1.05)',desc:'나라 없이 떠도는 무리. 의병을 모으고 인재를 얻어 나라를 세울 때를 노린다.',aggro:0});
  N.wander=true;N.band={};N._gold=0;N._food=0;N.capital=null;N.ruler=me.id;N.tax=1;
  for(const b of NATION_IDS)if(b!==name&&G.nations[b]){N.relations[b]=0;G.nations[b].relations[name]=0;}
  me.nation=name;me.king=false;me.rank=null;me.loyalty=100;me.traitorTo=null;
  return name;}

// ---------- 나라가 무너지면: 살아남은 나는 따르는 이들과 방랑군으로 다시 일어선다 ----------
function fallToWander(old){const me=meOf();if(!me)return;const ON=G.nations[old];ON.alive=false;
  const loc=me.status==='captive'?null:(me.location&&R(me.location)?me.location:null);
  // 머물 곳: 지금 있던 고을이 남의 땅이면 그 둘레에서 빈 땅을 찾는다
  let at0=loc||me.location;if(!at0||!R(at0))at0=pick(G.regions).id;const nb=[at0,...neighborsOf(at0)].map(R);const spot=(nb.find(r=>r.owner==='중립')||nb[0]).id;
  const was=me.king;const name=makeWanderNation(me);const N=G.nations[name];
  N._gold=300+ST(me,'cha')*4;N._food=1500;N.band=bandMix(Math.floor((150+ST(me,'cha')*3+ST(me,'lead')*2)/10)*10);
  if(me.status==='active')me.location=spot;
  // 따르는 이: 나와 가깝거나 피붙이면 함께 (사로잡히지 않은 이들)
  const fol=G.officers.filter(o=>o.nation===old&&o!==me&&(o.status==='active'||o.status==='ronin')&&(bondOf(me,o)>=35||kinOf(me).includes(o)||Math.random()<.25)).sort((a,b)=>isSworn(me,b)-isSworn(me,a)).slice(0,4);
  for(const o of fol){o.status='active';o.nation=name;o.rank=null;o.king=false;o.loyalty=Math.max(70,o.loyalty||70);o.location=spot;o.busy=false;G.ronin=G.ronin.filter(p=>p.name!==o.name);}
  G.player=name;G.role='wander';refillAP(name);if(typeof MV!=='undefined')MV.overlayKey='';
  G.pendingFall={old,name,fol:fol.map(o=>o.name),men:troopsSum(N.band),was,captive:me.status==='captive'};
  logMsg(`${old}이(가) 무너졌다. 그러나 ${me.name}은(는) 살아남아 ${fol.length?fol.map(o=>o.name).join('·')+'와(과) ':''}방랑군으로 다시 일어선다.`,'big');}
// ---------- 하야: 지금 나라를 떠나 방랑군이 된다 ----------
function abdicatePlan(){const me=meOf(),old=G.player;if(!me||me.status!=='active')return null;
  const loc=me.location&&R(me.location);
  const mates=officersOf(old).filter(o=>o!==me&&!o.king&&o.location===me.location&&!o.marching&&bondOf(me,o)>=40);
  const own=loc&&loc.owner===old;const ret=own?Math.min(Math.floor(troopsSum(loc.troops)*(me.king||loc.governor===me.id?.3:.12)/10)*10,200+me.stats.cha*(me.king?20:8)):0;
  return {me,old,loc,mates,troops:ret,gold:me.king?900:300,food:me.king?2500:900};}
function walkAway(){// (persona.js 의 abdicate = 왕위 계승 과 다르다)
  const p=abdicatePlan();if(!p)return {ok:false,msg:'지금은 떠날 수 없습니다'};if(p.me.travel||p.me.marching)return {ok:false,msg:'길 위에서는 떠날 수 없습니다'};
  if(isWander())return {ok:false,msg:'이미 방랑군입니다'};
  const {me,old,loc}=p;const ON=G.nations[old];
  // 왕이었다면 뒤를 이을 사람을 세운다
  if(me.king){const cand=officersOf(old).filter(o=>o!==me&&!p.mates.includes(o)).sort((a,b)=>(b.stats.lead+b.stats.pol+b.stats.cha+mrS(b))-(a.stats.lead+a.stats.pol+a.stats.cha+mrS(a)));
    const hk=typeof heirKeyOf==='function'&&heirKeyOf(old),hx=hk&&ftNode(hk);let k=hx&&hx.o&&cand.includes(hx.o)?hx.o:cand[0];if(!k){const used=new Set(G.officers.map(o=>o.name));k=newOfficer(old,{name:makeName(old,used),role:'왕',stats:rollStats('장군'),age:rint(25,45),loyalty:100,location:ON.capital||loc.id});}
    k.king=true;k.role='왕';k.rank=null;k.loyalty=100;ON.ruler=k.id;const cap=ON.capital&&R(ON.capital);if(cap&&cap.owner===old)cap.governor=k.id;
    logMsg(`${me.name}이(가) 왕위에서 물러나고 ${k.name}이(가) ${old}의 새 왕이 되었다.`,'big');}
  // 다스리던 자리와 관등을 내려놓는다
  for(const r of G.regions)if(r.governor===me.id)r.governor=null;
  // 따르는 병사와 재물
  if(p.troops>0&&loc.owner===old){shave(loc.troops,p.troops);}
  if(loc&&loc.owner===old){at(loc.id,()=>{ON.gold-=Math.min(p.gold,Math.max(0,ON.gold));ON.food-=Math.min(p.food,Math.max(0,ON.food));});}
  const name=makeWanderNation(me);const N=G.nations[name];
  N._gold=p.gold;N._food=p.food;N.band=bandMix(p.troops);
  for(const o of p.mates)if(Math.random()<.5+bondOf(me,o)/200){o.nation=name;o.rank=null;o.loyalty=Math.max(70,o.loyalty);o.busy=false;}
  ON.relations[name]=me.king?-10:-25;N.relations[old]=ON.relations[name];
  G.player=name;G.role='wander';refillAP(name);
  const fol=wanderMates();
  logMsg(`${me.name}이(가) ${old}을(를) 떠나 방랑의 길에 올랐다. 따르는 이 ${fol.length}명, 병사 ${fmt(troopsSum(bandOf()))}명.`,'big');
  if(typeof MV!=='undefined')MV.overlayKey='';
  return {ok:true,msg:`${old}을(를) 떠났습니다. 따르는 인물 ${fol.length}명 · 병사 ${fmt(troopsSum(bandOf()))}명`};}

// ---------- 방랑군의 일 (행동력 1씩) ----------
function wCheck(calm){const N=G.nations[G.player],me=meOf();if(!isWander())return '방랑군이 아닙니다';if(!me||!selfAct(me)&&!(calm&&me.status==='active'&&me.injured>0&&!me.travel&&!me.marching))return stuckWhy(me)||'지금은 움직일 수 없습니다';if(N.ap<=0)return '이번 달 행동력이 없습니다';return null;}
// 이웃 고을로 옮겨 간다 (함께하는 인물과 병사도 따라온다)
function wMove(to){const e=wCheck();if(e)return {ok:false,msg:e};const me=meOf(),N=G.nations[G.player];
  if(!neighborsOf(me.location).includes(to))return {ok:false,msg:'이웃 고을로만 옮겨 갈 수 있습니다'};
  const need=Math.round(foodUse(bandOf())*.25);if(N.food<need)return {ok:false,msg:`옮겨 가는 동안 먹을 식량이 ${need} 필요합니다`};
  N.food-=need;N.ap--;for(const o of officersOf(G.player))if(!o.marching)o.location=to;me.busy=false;
  return {ok:true,msg:`${R(to).displayName}(으)로 옮겨 왔다${need?` (식량 −${fmt(need)})`:''}`};}
// 의병 모집: 그 고을 백성 가운데 뜻있는 이들을 모은다 (고을마다 한 달에 한 번)
// 의병 모집: 한 달에 그 고을에서 모일 만큼(max)까지, 원하는 만큼 한 번에 모은다 (1명당 금전 0.25 · 훈련도 낮음)
function wRecruitPlan(r){const me=meOf();const base=r.pop*.02*(.5+ST(me,'cha')/100)*(r.owner==='중립'?1.6:1)*(1.25-r.loyalty/120)*(1+fameVolunteer()/100);
  const max=Math.max(50,Math.min(1500,Math.floor(base*1.5/10)*10)),used=r.wRecT===G.turn?(r.wRecN||0):0,left=Math.max(0,max-used);
  return {n:left,max,left,cost:Math.round(left*.25),per:.25,done:left<10};}
// 병사 훈련도: 무리 전체의 평균 (의병 30, 정규군 60)
function bandTrainMix(n,t){const N=G.nations[G.player],cur=troopsSum(bandOf())-n;N.bandTrain=Math.round(((N.bandTrain||35)*Math.max(0,cur)+t*n)/Math.max(1,cur+n));}
function wRecruit(n){const e=wCheck();if(e)return {ok:false,msg:e};const me=meOf(),N=G.nations[G.player],r=R(me.location),p=wRecruitPlan(r);
  if(p.done)return {ok:false,msg:'이 고을에서는 이번 달 더 모일 사람이 없습니다. 다른 고을로 옮겨 가세요'};
  n=Math.min(p.left,Math.floor((n==null?p.left:n)/10)*10);if(n<10)return {ok:false,msg:'10명 이상 모으세요'};
  const cost=Math.round(n*p.per);if(N.gold<cost)return {ok:false,msg:`의병 ${fmt(n)}명을 먹이고 무장할 금전이 ${fmt(cost)} 필요합니다 (가진 금전 ${fmt(N.gold)})`};
  N.gold-=cost;N.ap--;r.wRecT=G.turn;r.wRecN=(r.wRecT===G.turn?(r.wRecN||0):0)+n;r.pop-=n;if(r.owner!=='중립')r.loyalty=Math.max(0,r.loyalty-n/250);addBand(bandMix(n));bandTrainMix(n,30);gainExp(me,1,'cha');
  return {ok:true,msg:`${r.displayName}에서 의병 ${fmt(n)}명이 모여들었다 (금전 ${fmt(cost)}) · 지금 병사 ${fmt(troopsSum(bandOf()))}명`};}
// 정규군 모집: 병과를 골라 무예를 익힌 이들을 값을 치르고 들인다 (비싸지만 훈련도 60 · 고을마다 한 달에 모일 만큼까지)
const WANDER_REG=['sword','spear','shield','archer','longbow','cav'];
function wRegularPlan(r){const me=meOf();const max=Math.max(0,Math.min(800,Math.floor(r.pop*.007*(.6+ST(me,'cha')/150)*(1+fameVolunteer()/150)/10)*10)),used=r.wRegT===G.turn?(r.wRegN||0):0;
  return {max,left:Math.max(0,max-used),price:k=>Math.round((UT[k].cost||100)*.6)/100};}
function wRegular(k,n){const e=wCheck();if(e)return {ok:false,msg:e};const me=meOf(),N=G.nations[G.player],r=R(me.location),p=wRegularPlan(r);
  if(!WANDER_REG.includes(k)||!UT[k])return {ok:false,msg:'모을 수 없는 병과'};if(p.left<10)return {ok:false,msg:'이 고을에서는 이번 달 더 들일 정규군이 없습니다'};
  n=Math.min(p.left,Math.floor(n/10)*10);if(n<10)return {ok:false,msg:'10명 이상 들이세요'};const cost=Math.round(n*p.price(k));
  if(N.gold<cost)return {ok:false,msg:`${UT[k].name} ${fmt(n)}명을 들일 금전이 ${fmt(cost)} 필요합니다 (가진 금전 ${fmt(N.gold)})`};
  N.gold-=cost;N.ap--;r.wRegT=G.turn;r.wRegN=(r.wRegN&&r.wRegT===G.turn?r.wRegN:0)+n;r.pop-=n;addBand({[k]:n});bandTrainMix(n,60);gainExp(me,1,'lead');
  return {ok:true,msg:`${r.displayName}에서 ${UT[k].name} ${fmt(n)}명을 정규군으로 들였다 (금전 ${fmt(cost)}) · 지금 병사 ${fmt(troopsSum(bandOf()))}명`};}
// 인재 탐색: 이 고을의 재야 인물을 찾아 함께하자고 청한다
function wSearch(){const e=wCheck();if(e)return {ok:false,msg:e};const me=meOf(),N=G.nations[G.player],r=R(me.location);N.ap--;gainExp(me,1,'cha');
  const here=G.ronin.filter(p=>p.location===r.id);const chance=.3+ST(me,'cha')/200+(here.length?.25:0)+fameVolunteer()/300;
  if(Math.random()>chance)return {ok:true,msg:'쓸 만한 인재를 만나지 못했다.'};
  const unk=here.filter(p=>!p.found),p=unk.length?pick(unk):makeRoninNear(r.id);if(!G.ronin.includes(p))G.ronin.push(p);markFound(p,r.id);
  return {ok:true,msg:foundMsg(p)};}
// 포섭: 같은 고을에 있는 남의 나라 인물을 끌어들인다 (충성이 낮을수록, 나와 친할수록 쉽다)
function wPersuadeChance(o){const me=meOf();if(!me||o.king)return 0;return clampN(.08+(ST(me,'cha')-o.loyalty)/160+bondOf(me,o)/200+fameVolunteer()/400,.02,.8);}
function wPersuade(oid){const e=wCheck();if(e)return {ok:false,msg:e};const me=meOf(),N=G.nations[G.player],o=OFF(oid);
  if(!o||o.status!=='active'||o.location!==me.location||o.nation===G.player)return {ok:false,msg:'같은 고을에 있는 인물만 포섭할 수 있습니다'};
  N.ap--;const c=wPersuadeChance(o);
  if(Math.random()<c){const old=o.nation;for(const r of G.regions)if(r.governor===o.id)r.governor=null;o.nation=G.player;o.rank=null;o.loyalty=rint(70,85);o.busy=true;addBond(me,o,10);
    if(G.nations[old])G.nations[old].relations[G.player]=clampN((G.nations[old].relations[G.player]||0)-10,-100,100);
    return {ok:true,msg:`${old}의 ${o.name}이(가) 우리와 함께하기로 했다!`};}
  addBond(me,o,4);return {ok:true,msg:`${o.name}이(가) 아직은 떠날 마음이 없다. (친밀이 조금 올랐다)`};}
// 의뢰 수행: 호족·상단의 일을 맡아 도적을 치고 금전·식량을 받는다 (이름도 알려진다)
function wWork(){const e=wCheck();if(e)return {ok:false,msg:e};const me=meOf(),N=G.nations[G.player],r=R(me.location),men=troopsSum(bandOf());N.ap--;gainExp(me,2);
  const pow=Math.min(1.8,.5+men/1500)*(.7+ST(me,'war')/200+ST(me,'lead')/250);const g=Math.round(rint(90,180)*pow),f=Math.round(rint(200,420)*pow);
  const loss=Math.round(men*rnd(0,.04)/10)*10;if(loss>0){const b=bandOf();shave(b,loss);}
  N.gold+=g;N.food+=f;addFame(me,2,'품을 팔아 고을 일을 도움');r.order=Math.min(100,r.order+3);
  return {ok:true,msg:`${r.displayName}의 도적을 쳐 주고 금전 ${fmt(g)} · 식량 ${fmt(f)}을(를) 받았다${loss?` (병사 −${fmt(loss)})`:''}. 이름이 조금 알려졌다.`};}
// 군량 사기: 시장에서 금전으로 식량을 산다 (금전 1에 식량 4)
function wBuyFood(gold){const N=G.nations[G.player];gold=Math.floor(Math.min(gold,N.gold));if(!isWander())return {ok:false,msg:'방랑군이 아닙니다'};if(gold<=0)return {ok:false,msg:'금전이 없습니다'};
  const t=wTrader(),f=Math.floor(gold*4*traderMul(t));N.gold-=gold;N.food+=f;return {ok:true,msg:`금전 ${fmt(gold)}으로 식량 ${fmt(f)}을(를) 샀다${t&&traderMul(t)>1.01?` (${t.name}의 흥정 덕에 ${Math.round((traderMul(t)-1)*100)}% 더)`:''}`};}
// 거래를 맡은 동료: 상재·시전 특성이 있으면 더 싸게 사고 더 비싸게 판다 (고르지 않았으면 가장 잘하는 동료)
function wTrader(){const id=UI&&UI.offPick&&UI.offPick['w-trader'],o=id?OFF(id):null;if(o&&o.status==='active'&&o.nation===G.player)return o;return officersOf(G.player).filter(x=>x.status==='active').sort((a,b)=>traderMul(b)-traderMul(a))[0]||null;}

// 식량 팔기: 시장에 식량을 내다 판다 (식량 6에 금전 1 — 살 때보다 손해)
const WSELL=6;
function wSellFood(food){const N=G.nations[G.player];if(!isWander())return {ok:false,msg:'방랑군이 아닙니다'};food=Math.floor(Math.min(food,N.food)/WSELL)*WSELL;if(food<WSELL)return {ok:false,msg:'팔 식량이 없습니다'};
  const t=wTrader(),g=Math.floor(food/WSELL*traderMul(t));N.food-=food;N.gold+=g;return {ok:true,msg:`식량 ${fmt(food)}을(를) 팔아 금전 ${fmt(g)}을(를) 받았다${t&&traderMul(t)>1.01?` (${t.name}의 흥정 덕에 더 받음)`:''}`};}
// ---------- 거병·반란: 이 고을을 차지해 나라를 세운다 ----------
// 빈 땅(중립)에서는 거병, 남의 고을에서는 반란 (민심이 낮을수록 백성이 들고일어나 합세한다)
function wRaisePlan(){const me=meOf();if(!me)return null;const r=R(me.location);const rebel=r.owner!=='중립';
  const join=rebel?Math.max(0,Math.floor(r.pop*.015*Math.max(0,1-r.loyalty/70)*(.6+ST(me,'cha')/100)/10)*10):Math.floor(r.pop*.004/10)*10;
  const ours=troopsSum(bandOf())+join,foe=troopsSum(r.troops);
  return {r,rebel,join,ours,foe,odds:ours/Math.max(1,foe*(isSiege(r)?1.6:1.1))};}
function wRaise(){const e=wCheck();if(e)return {ok:false,msg:e};const p=wRaisePlan(),me=meOf(),N=G.nations[G.player];
  if(troopsSum(bandOf())<100)return {ok:false,msg:'병사가 100명은 있어야 들고일어날 수 있습니다'};
  if(G.marches.some(m=>m.nation===G.player))return {ok:false,msg:'이미 들고일어났습니다'};
  const troops={...bandOf()};if(p.join>0){const j=bandMix(p.join);for(const k in j)troops[k]=(troops[k]||0)+j[k];p.r.pop-=p.join;}
  const offs=officersOf(G.player).filter(o=>o.status==='active'&&o.location===p.r.id&&!(o.injured>0));
  const food=Math.max(0,Math.round(N.food));N._food=0;N.band={};
  for(const o of offs){o.busy=true;o.marching=true;}
  N.ap=0;// 거병은 그달의 모든 힘을 쏟는다
  G.marches.push({id:++G.seq,nation:G.player,from:p.r.id,to:p.r.id,troops,officers:offs.map(o=>o.id),train:(N.bandTrain||35)+Math.round(ST(me,'lead')/10),gear:{},delay:0,food,via:[p.r.id],turn:G.turn,wander:true});
  if(p.rebel){const ON=G.nations[p.r.owner];if(ON){ON.relations[G.player]=-70;N.relations[p.r.owner]=-70;}}
  logMsg(p.rebel?`${me.name}이(가) ${p.r.displayName}에서 반란을 일으켰다! 백성 ${fmt(p.join)}명이 합세했다. 달이 끝나면 ${p.r.owner}의 수비군과 싸운다.`:`${me.name}이(가) 빈 땅 ${p.r.displayName}에서 깃발을 올렸다! 달이 끝나면 그곳 호족의 군사와 싸운다.`,'big');
  return {ok:true,msg:p.rebel?`반란! ${fmt(troopsSum(troops))}명이 들고일어났습니다. 다음 달로 넘기면 싸움이 벌어집니다`:`거병! ${fmt(troopsSum(troops))}명으로 깃발을 올렸습니다. 다음 달로 넘기면 싸움이 벌어집니다`};}
// 이겼다: 나라를 세운다 (applyBattle에서 부른다)
function settleWander(name,t){const N=G.nations[name];if(!N||!N.wander)return;const me=OFF(N.ruler);
  N.wander=false;N.capital=t.id;
  for(const k in N.band||{})t.troops[k]=(t.troops[k]||0)+N.band[k];N.band={};
  t.gold=(t.gold||0)+(N._gold||0);t.food=(t.food||0)+(N._food||0);N._gold=0;N._food=0;
  if(me&&me.status==='active'){me.king=true;me.role='왕';me.rank=null;me.location=t.id;N.ruler=me.id;t.governor=me.id;}
  for(const o of officersOf(name))if(!o.marching)o.location=t.id;
  t.loyalty=Math.max(45,t.loyalty);ranksOf(name);
  if(name===G.player){G.role='king';G.pendingFound={nation:name,region:t.id};}
  logMsg(`${me?me.name:name}이(가) ${t.displayName}에 자리 잡고 나라를 세웠다!`,'big');if(typeof MV!=='undefined')MV.overlayKey='';}
// 졌다: 살아남은 병사와 인물은 다시 방랑군으로 (applyBattle·returnHome에서 부른다)
function wanderDefeat(m,troops,food){const N=G.nations[m.nation];if(!N||!N.wander)return false;
  for(const k in troops||{})N.band[k]=(N.band[k]||0)+Math.floor((troops[k]||0)*.85/10)*10;N._food=(N._food||0)+(food||0);
  const t=R(m.to),nbs=neighborsOf(t.id).map(R),nb=nbs.filter(x=>x.owner!==t.owner);const to=(nb[0]||pick(nbs)||t).id;// 되도록 다른 주인의 땅으로 달아난다
  for(const id of m.officers){const o=OFF(id);if(o&&o.status==='active'){o.marching=false;o.location=to;}}
  const me=meOf();if(me&&me.status==='active'&&m.nation===G.player){me.location=to;me.marching=false;}
  if(m.nation===G.player)logMsg(`싸움에 졌다. 살아남은 이들을 이끌고 ${R(to).displayName}(으)로 물러났다. 다시 힘을 모으자.`,'war');return true;}
// 나라 이름 바꾸기 (나라를 세울 때 이름을 정한다)
function renameNation(old,nw){nw=(nw||'').trim();if(!nw||nw===old)return false;if(NATIONS[nw]&&G.nations[nw]&&G.nations[nw].alive)return false;
  NATIONS[nw]=NATIONS[old];delete NATIONS[old];{const d=NATION_IDS.indexOf(nw);if(d>=0)NATION_IDS.splice(d,1);}/* 망한 나라와 같은 이름이면 옛 이름을 비운다 (목록에 두 번 들어가지 않게) */const i=NATION_IDS.indexOf(old);if(i>=0)NATION_IDS[i]=nw;
  if(G.customNations){G.customNations[nw]=G.customNations[old];delete G.customNations[old];}
  const N=G.nations[old];G.nations[nw]=N;delete G.nations[old];N.id=nw;
  for(const n in G.nations){const X=G.nations[n];if(X.relations&&old in X.relations){X.relations[nw]=X.relations[old];delete X.relations[old];}if(X.treaties&&old in X.treaties){X.treaties[nw]=X.treaties[old];delete X.treaties[old];}}
  for(const r of G.regions)if(r.owner===old)r.owner=nw;
  for(const o of G.officers){if(o.nation===old)o.nation=nw;if(o.captor===old)o.captor=nw;}
  for(const m of G.marches)if(m.nation===old)m.nation=nw;for(const c of G.convoys||[])if(c.nation===old)c.nation=nw;
  if(G.player===old)G.player=nw;bindNation(nw);if(typeof MV!=='undefined')MV.overlayKey='';return true;}
// 매달: 방랑군도 먹고 급료를 준다 (고을이 없으니 지닌 것에서). 굶으면 흩어진다
function wanderMonthly(){for(const n of turnNations()){const N=G.nations[n];if(!N||!N.alive||!N.wander)continue;const b=N.band||{};
  const bu=bandUpkeep(n),u=bu.gold,f=bu.food;N._gold=(N._gold||0)-u;N._food=(N._food||0)-f;
  if(N._food<0){N._food=0;const lost=Math.round(troopsSum(b)*.12);shave(b,lost);if(n===G.player&&lost)logMsg(`식량이 떨어져 병사 ${fmt(lost)}명이 흩어졌다. 의뢰를 맡거나 군량을 사세요.`,'war');}
  if(N._gold<0){N._gold=0;const lost=Math.round(troopsSum(b)*.05);shave(b,lost);for(const o of officersOf(n))if(o.id!==G.me)o.loyalty=Math.max(0,o.loyalty-2);if(n===G.player&&lost)logMsg(`급료를 주지 못해 병사 ${fmt(lost)}명이 떠났고 따르는 이들이 실망했다.`,'war');}

  if(N.wounded&&troopsSum(N.wounded)>0){let back=0,gone=0;for(const k in N.wounded){const v=N.wounded[k],b=Math.floor(v*.15/10)*10,g=Math.floor(v*.15/10)*10;N.wounded[k]=v-b-g;if(b>0)N.band[k]=(N.band[k]||0)+b;back+=b;gone+=g;if(N.wounded[k]<10)delete N.wounded[k];}
    if(n===G.player&&(back||gone))logMsg(`🩹 부상병 ${fmt(back)}명이 나아 돌아오고, ${fmt(gone)}명은 끝내 떠났다. (의원에서 돌보면 더 많이 돌아옵니다)`);}
  // 충성이 바닥난 인물은 떠난다
  for(const o of officersOf(n))if(o.id!==G.me&&o.loyalty<25&&Math.random()<.3){o.status='ronin';G.ronin.push({name:o.name,role:o.role,base:'백제',location:o.location,stats:o.stats,age:o.age,sprite:o.sprite});if(n===G.player)logMsg(`${o.name}이(가) 우리를 떠났다.`,'war');}}}

// ============================================================
//  잠입: 내가 직접 남의 고을 성안으로 들어가 선동·이간·방화·정탐을 한다
//  들어가는 길은 둘 — 몰래 숨어들기(치안이 높을수록 어렵다) 또는 경비를 쳐부수고 들어가기(지키는 장수·병사와 싸움)
//  성안에서 일을 할수록 들킬 위험이 커지고, 들키면 다치거나 붙잡힌다. 스스로 빠져나올 때까지 성안에 머문다 (intrude.js).
// ============================================================
const infilOf=()=>{const me=meOf();const r=me&&me.infil&&R(me.infil.r);return r&&me.status==='active'&&!me.travel&&!me.marching&&r.owner!==G.player?me.infil:null;};
function infilTargets(){const me=meOf();if(!me||me.status!=='active'||me.travel||me.marching||!me.location)return [];
  const f=infilOf();return [...new Set([me.location,...neighborsOf(me.location),...(f?[f.r,...neighborsOf(f.r)]:[])])].filter(id=>R(id).owner!==G.player);}
function guardOf(r){return G.officers.filter(o=>o.status==='active'&&o.nation===r.owner&&o.location===r.id&&!o.marching&&!(o.injured>0)).sort((a,b)=>b.stats.war-a.stats.war)[0]||null;}
function infilPlan(r){const me=meOf();const sk=hasSkill(me,'spy')?.15:0,disc=gS(r,'discipline')?.12:0;
  const sneak=clampN(.92-r.order/105+(ST(me,'int')+ST(me,'war'))/520+sk-disc-(r.governor?.05:0),.05,.92);
  const g=guardOf(r),band=isWander()?troopsSum(bandOf()):0;
  const fight=g?clampN(.5+(ST(me,'war')-ST(g,'war'))/55+(hasSkill(me,'hero')?.12:0)+band/6000,.06,.92)
    :clampN(.5+ST(me,'war')/170+band/3000-r.order/260-troopsSum(r.troops)/30000,.08,.95);
  const sentries=Math.max(20,Math.round(troopsSum(r.troops)*(.02+r.order/2500)/10)*10);
  return {sneak,fight,guard:g,sentries,order:Math.round(r.order),word:r.order>=75?'삼엄함':r.order>=55?'보통':r.order>=35?'느슨함':'허술함'};}
function infCheck(rid){const me=meOf(),N=G.nations[G.player];if(!me||me.status!=='active'||me.travel||me.marching)return '지금은 움직일 수 없습니다';if(N.ap<=0)return '이번 달 행동력이 없습니다';if(me.injured>0)return '다친 몸으로는 잠입할 수 없습니다';return null;}
function infCaught(r,sev){const me=meOf();me.infil=null;const x=Math.random();
  if(x<.07*sev){capture(me,r.owner);return `${r.owner}에 붙잡혔다! 갇혀 있는 동안은 움직일 수 없다 — 몸값을 내거나 상대가 풀어 줄 때까지 기다려야 한다.`;}
  if(x<.55){wound(me,x<.25);return '들켜서 다친 채 간신히 빠져나왔다.';}
  return '들킬 뻔해 서둘러 빠져나왔다.';}
function infiltrate(rid,mode,won,gid){const e=infCheck(rid);if(e)return {ok:false,msg:e};if(!infilTargets().includes(rid))return {ok:false,msg:'내가 있는 고을이나 그 이웃 고을에만 잠입할 수 있습니다'};
  const r=R(rid),me=meOf(),N=G.nations[G.player],p=infilPlan(r);if(gid&&OFF(gid))p.guard=OFF(gid);/* 겨루는 동안 다친 이가 있어도 상대는 그대로 */if(infilOf()&&infilOf().r===rid)return {ok:false,msg:'이미 성안에 있습니다'};
  N.ap--;gainExp(me,1);
  if(mode==='sneak'){if(Math.random()<p.sneak){me.infil={r:rid,turn:G.turn,alert:0};return {ok:true,msg:`어둠을 틈타 ${r.displayName} 성안으로 숨어들었다.`};}
    return {ok:false,msg:`${r.displayName}의 경비에 걸렸다. `+infCaught(r,1),caught:true};}
  if(won==null?Math.random()<p.fight:won){me.infil={r:rid,turn:G.turn,alert:1.5};r.order=Math.max(0,r.order-3);gainExp(me,1,'war');
    if(p.guard){wound(p.guard,Math.random()<.3);addMerit(me,1);return {ok:true,msg:`성문을 지키던 ${p.guard.name}을(를) 쓰러뜨리고 ${r.displayName}에 들어갔다! (소란이 나서 들킬 위험이 크다)`};}
    shave(r.troops,p.sentries*.5);return {ok:true,msg:`파수꾼 ${fmt(p.sentries)}명을 물리치고 ${r.displayName}에 들어갔다! (소란이 나서 들킬 위험이 크다)`};}
  wound(me,Math.random()<.35);me.infil=null;return {ok:false,msg:`${p.guard?p.guard.name+'에게':'파수꾼에게'} 막혀 다친 채 물러났다.`};}
// 성안에서 하는 일 (행동력 1). 일을 할수록 경계(alert)가 높아진다
const INFIL_ACTS={
  agitate:{name:'선동',icon:'📢',alert:1,desc:'치안과 민심을 떨어뜨린다'},
  discord:{name:'이간',icon:'🗡',alert:1,desc:'헛소문으로 충성을 떨어뜨린다'},
  arson:{name:'방화',icon:'🔥',alert:2,ap:2,desc:'곡물창고를 태운다'},
  scout:{name:'정탐',icon:'👁',alert:.5,desc:'병력·성벽·인물을 살핀다'}};
function infilRisk(r,inf){const me=meOf();return clampN(.05+inf.alert*.1+r.order/500-(hasSkill(me,'spy')?.07:0)+(gS(r,'discipline')?.08:0),.03,.75);}
function infilAct(kind){const inf=infilOf(),me=meOf(),N=G.nations[G.player];if(!inf)return {ok:false,msg:'성안에 있지 않습니다'};if(N.ap<=0)return {ok:false,msg:'이번 달 행동력이 없습니다'};
  const r=R(inf.r),A=INFIL_ACTS[kind];if(!A)return {ok:false,msg:'알 수 없는 일'};const apI=A.ap||1;if(N.ap<apI)return {ok:false,msg:`행동력이 ${apI} 필요합니다`};N.ap-=apI;gainExp(me,1,'int');let msg='';
  if(kind==='agitate'){const dO=Math.round(5+ST(me,'cha')/10),dL=Math.round(3+ST(me,'cha')/20);r.order=Math.max(0,r.order-dO);r.loyalty=Math.max(0,r.loyalty-dL);msg=`저잣거리에서 백성을 부추겼다. 치안 −${dO}, 민심 −${dL}.`;}
  if(kind==='discord'){const tg=G.officers.filter(o=>o.status==='active'&&o.nation===r.owner&&o.location===r.id&&!o.king).sort((a,b)=>(b.id===r.governor)-(a.id===r.governor))[0];
    if(!tg)msg='헛소문을 퍼뜨릴 만한 인물이 없다.';else{const d=rint(6,12)+Math.round(ST(me,'int')/20);tg.loyalty=Math.max(0,tg.loyalty-d);msg=`${tg.name}에 대한 헛소문을 퍼뜨렸다. 충성 −${d} (지금 ${Math.round(tg.loyalty)}).`;
      if(tg.loyalty<30&&Math.random()<.35&&!isWander()){tg.traitorTo=G.player;msg+=` ${tg.name}이(가) 우리와 내통하기로 했다!`;}}}
  if(kind==='arson'){const f=rnd(.15,.3),lost=Math.round((r.food||0)*f);r.food=Math.max(0,(r.food||0)-lost);r.damage=Math.min(.9,r.damage+.05);scarAdd(r,'raid',.45,{fire:true});r.order=Math.max(0,r.order-4);msg=`곡물창고에 불을 질렀다! 식량 ${fmt(lost)}이(가) 타 버렸다.`;}
  if(kind==='scout'){G.intel[r.id]=snapshot(r);(G.intelN=G.intelN||{})[r.owner]=nationIntel(r.owner);msg=`${r.displayName}의 병력·성벽·인물을 살폈다.`;}
  inf.alert+=A.alert;
  if(G.nations[r.owner])G.nations[r.owner].relations[G.player]=clampN((G.nations[r.owner].relations[G.player]||0)-(kind==='scout'||kind==='explore'?1:4),-100,100);
  if(Math.random()<infilRisk(r,inf)){msg+=' 그러나 '+infCaught(r,kind==='arson'?1.5:1);return {ok:true,msg,caught:true};}
  return {ok:true,msg};}
function infilLeave(){const me=meOf();if(me)me.infil=null;return {ok:true,msg:'성안에서 조용히 빠져나왔다.'};}

// ============================================================
//  방랑군 먼 길 · 떠돌이 무리 · 나라와 방랑군의 상호작용
// ============================================================
// 움직일 수 없는 까닭 (사로잡힘·이동 중·다침·출정)
function stuckWhy(o){o=o||meOf();if(!o)return '';
  if(o.status==='captive')return `⛓ ${o.captor==='중립'?'그 고을 호족들':o.captor}에게 사로잡혀 있습니다 (${(o.capMonths||0)+1}달째)`;
  if(o.status==='dead')return '죽었습니다';if(o.status!=='active')return '지금은 움직일 수 없습니다';
  if(o.marching)return '⚔ 군사를 이끌고 나가 있습니다 — 다음 달로 넘기면 싸움이 벌어집니다';
  const N=G.nations[G.player];if(o.travel){const t=N&&N.wTrip;return t?`🚶 ${R(t.to).displayName}(으)로 가는 중입니다 (${Math.max(1,Math.ceil((t.path.length-1-t.step)/2))}달 뒤 도착)`:'🚶 길을 가는 중입니다';}
  if(o.injured>0)return `🩹 다쳐서 쉬는 중입니다 (${o.injured}달)`;return '';}
// 방랑군이 이번 달에 할 수 있는 일이 하나도 없나 (자동으로 다음 달로)
function wStuck(){if(!G||!isWander())return '';const me=meOf();if(!me)return '';
  if(me.status==='ronin'){me.status='active';}// 예전 저장에서 상태가 어긋난 경우 바로잡는다
  return selfAct(me)?'':stuckWhy(me);}
// 몸값: 이름값·능력이 클수록 비싸다
function ransomCost(o){const val=(ST(o,'lead')+ST(o,'war')+ST(o,'int')+ST(o,'pol')+ST(o,'cha'))/5;return Math.round((150+val*5+(typeof myFame==='function'?myFame():0)*2)/10)*10;}
function payRansom(){const o=meOf();if(!o||o.status!=='captive')return {ok:false,msg:'사로잡혀 있지 않습니다'};const by=o.captor,N=G.nations[G.player],cost=ransomCost(o);
  if(o.ransomT===G.turn)return {ok:false,msg:'이번 달에는 이미 몸값을 제안했습니다. 다음 달에 다시 해 보세요'};
  if(N.gold<cost)return {ok:false,msg:`몸값 ${fmt(cost)}금이 모자랍니다 (지금 ${fmt(N.gold)})`};
  o.ransomT=G.turn;const Bn=G.nations[by],neutral=by==='중립'||!kingOf(by);
  const p=neutral?1:clampN(.5+((Bn&&Bn.relations[G.player])||0)/200-(o.king?.25:0)-grudgeOf(o,by)/100,.1,.9);
  if(Math.random()>=p)return {ok:false,msg:`${by}이(가) 몸값을 받지 않았다. 다음 달에 다시 제안할 수 있습니다.`};
  const cap=capOf(G.player);if(N.wander||!cap)N.gold-=cost;else at(cap.id,()=>{N.gold-=cost;});const bc=Bn&&!neutral?capOf(by):null;if(bc)bc.gold=(bc.gold||0)+cost;
  G.pendingCapture={kind:'free',by,why:`몸값 ${fmt(cost)}금을 치르고`,paid:true};return {ok:true,msg:meCaptiveResolve('ok')};}
// ---------- 먼 고을로 가기 ----------
function wPath(a,b){const prev={[a]:-1},q=[a];while(q.length){const x=q.shift();if(x===b)break;for(const y of neighborsOf(x))if(prev[y]==null){prev[y]=x;q.push(y);}}
  if(prev[b]==null)return null;const p=[b];while(p[0]!==a)p.unshift(prev[p[0]]);return p;}
function wTripPlan(to){const me=meOf();if(!me||!me.location)return null;const p=wPath(me.location,to);if(!p)return null;const steps=p.length-1;
  return {path:p,steps,months:steps<=1?0:Math.ceil(steps/2),food:Math.round(foodUse(bandOf())*.25*steps)};}
function wTravel(to){const e=wCheck();if(e)return {ok:false,msg:e};const me=meOf(),N=G.nations[G.player];if(to===me.location)return {ok:false,msg:'이미 이 고을에 있습니다'};
  const pl=wTripPlan(to);if(!pl)return {ok:false,msg:'갈 길이 없습니다'};if(pl.steps===1)return wMove(to);
  if(N.food<pl.food)return {ok:false,msg:`가는 동안 먹을 식량이 ${fmt(pl.food)} 필요합니다`};
  N.food-=pl.food;N.ap=0;N.wTrip={to,path:pl.path,step:0};me.infil=null;for(const o of officersOf(G.player))if(!o.marching)o.travel=true;
  return {ok:true,msg:`${R(to).displayName}(으)로 길을 떠났다 (${pl.months}달 걸림 · 식량 −${fmt(pl.food)})`};}
function wTripMonthly(){const N=G.nations[G.player];if(!N||!N.wander||!N.wTrip)return;const t=N.wTrip;t.step=Math.min(t.path.length-1,t.step+2);const loc=t.path[t.step];
  for(const o of officersOf(G.player))if(!o.marching)o.location=loc;
  if(t.step>=t.path.length-1){for(const o of officersOf(G.player))o.travel=false;N.wTrip=null;logMsg(`먼 길 끝에 ${R(loc).displayName}에 닿았다.`,'big');}}

// ---------- 떠돌이 무리: 나라 땅을 떠도는 무장 집단 ----------
const BAND_NAMES=['흑풍','청랑','적미','백호','야랑','회색매','철기','들개','붉은수건','검은깃'];
function bandMen(b){return troopsSum(b.troops);}
function bandFoe(b){const t=b.troops;return {b_axe:(t.sword||0)+(t.spear||0),b_bow:t.archer||0};}// 싸울 때는 도적떼 병과로
function bandsAt(rid,n){return (G.bands||[]).filter(b=>b.region===rid&&!b.hiredBy&&(!n||(b.known&&b.known[n])));}
function bandSpawn(r){const n=10*rint(15,90),name=pick(BAND_NAMES)+'의 무리';
  const b={id:++G.seq,name,region:r.id,troops:{sword:Math.round(n*.45/10)*10,spear:Math.round(n*.3/10)*10,archer:Math.round(n*.25/10)*10},train:rint(30,55),known:{},mood:rint(0,60)};G.bands.push(b);return b;}
function bandsMonthly(){if(MPX.pass==='seat')return myBandWatch();G.bands=G.bands||[];
  if(G.bands.filter(b=>!b.hiredBy).length<7&&Math.random()<.25){const c=G.regions.filter(r=>r.loyalty<55||r.order<45||r.owner==='중립');bandSpawn(pick(c.length?c:G.regions));}
  for(const b of G.bands){
    if(b.hiredBy){const r=R(b.region);if(G.turn>=b.until||r.owner!==b.hiredBy){mercEnd(b);}continue;}
    if(Math.random()<.3){b.region=pick(neighborsOf(b.region));b.known={};}
    const r=R(b.region),men=bandMen(b);if(Math.random()<.3)for(const k in b.troops)b.troops[k]+=10*rint(0,2);
    if(r.owner!=='중립'&&!(b.known[r.owner])){const p=clampN(.25+r.order/180+(r.governor?.08:0)+men/4000,.1,.85);
      if(Math.random()<p){b.known[r.owner]=true;if(isHuman(r.owner))logTo(r.owner,`${r.displayName}에 수상한 무리(${b.name}, 약 ${fmt(Math.round(men/100)*100||men)}명)가 머물고 있다. 지도에서 고을을 눌러 추방·토벌·용병 고용을 정하세요.`,'big');}}
    if(r.owner!=='중립'&&Math.random()<clampN(.05+(55-r.order)/300+b.mood/1000,0,.3)){const g=Math.min(r.gold||0,Math.round(men*.3));r.gold-=g;r.order=Math.max(0,r.order-3);r.loyalty=Math.max(0,r.loyalty-1);
      if(isHuman(r.owner))logTo(r.owner,`${b.known[r.owner]?b.name:'정체 모를 무리'}가 ${r.displayName}을(를) 노략질했다 (금전 −${fmt(g)}, 치안 −3).`,'war');}
    // 컴퓨터 나라: 들킨 무리는 내쫓거나 친다
    if(r.owner!=='중립'&&!isHuman(r.owner)&&b.known[r.owner]&&Math.random()<.35){if(troopsSum(r.troops)>men*2&&Math.random()<.5){shave(r.troops,Math.round(men*.3));b.troops={};}else{b.region=pick(neighborsOf(b.region));b.known={};}}}
  G.bands=G.bands.filter(b=>b.hiredBy||bandMen(b)>=50);
  if(!MPX.pass)myBandWatch();}
// 우리 고을의 무리: 추방 (행동력 1) — 지키는 병력과 치안이 클수록 잘 떠난다
function bandExpelOdds(b){const r=R(b.region);return clampN(.35+troopsSum(r.troops)/(bandMen(b)*5)+r.order/300,.15,.95);}
function bandExpel(bid){const b=(G.bands||[]).find(x=>x.id===bid),N=G.nations[G.player];if(!b)return {ok:false,msg:'무리가 이미 떠났습니다'};const r=R(b.region);
  if(r.owner!==G.player)return {ok:false,msg:'우리 고을이 아닙니다'};if(N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};N.ap--;
  if(Math.random()<bandExpelOdds(b)){const nb=neighborsOf(r.id).filter(i=>R(i).owner!==G.player);b.region=(nb.length?pick(nb):pick(neighborsOf(r.id)));b.known={};b.mood=Math.min(100,b.mood+10);
    return {ok:true,msg:`${b.name}를 ${r.displayName}에서 내쫓았다. (${R(b.region).displayName} 쪽으로 떠났다)`};}
  const g=Math.min(r.gold||0,Math.round(bandMen(b)*.4));r.gold-=g;r.order=Math.max(0,r.order-5);b.mood=Math.min(100,b.mood+25);
  return {ok:false,msg:`${b.name}가 버티며 행패를 부렸다 (금전 −${fmt(g)}, 치안 −5). 토벌하거나 고용해 보세요.`};}
// 용병 고용: 3달 동안 그 고을 수비군에 합류 (값은 한 번에)
const MERC_MONTHS=3;const mercCost=b=>Math.round(bandMen(b)*.7/10)*10+50;
function bandHire(bid){const b=(G.bands||[]).find(x=>x.id===bid);if(!b)return {ok:false,msg:'무리가 이미 떠났습니다'};const r=R(b.region),cost=mercCost(b);
  if(r.owner!==G.player)return {ok:false,msg:'우리 고을이 아닙니다'};if((r.gold||0)<cost)return {ok:false,msg:`${r.displayName} 창고 금전이 모자랍니다 (${fmt(cost)} 필요)`};
  r.gold-=cost;b.hiredBy=G.player;b.until=G.turn+MERC_MONTHS;b.lent={...b.troops};for(const k in b.troops)r.troops[k]=(r.troops[k]||0)+b.troops[k];b.troops={};
  return {ok:true,msg:`${b.name}(${fmt(troopsSum(b.lent))}명)을 금전 ${fmt(cost)}에 ${MERC_MONTHS}달 동안 용병으로 썼다. ${r.displayName} 수비군에 합류했다.`};}
function mercEnd(b){const r=R(b.region);const back={};
  if(r.owner===b.hiredBy)for(const k in b.lent){const n=Math.min(r.troops[k]||0,b.lent[k]);r.troops[k]-=n;back[k]=n;}
  b.troops=back;const who=b.hiredBy;b.hiredBy=null;b.lent=null;b.known={[who]:true};b.mood=0;
  if(who===G.player)logMsg(`용병 ${b.name}의 계약이 끝났다 (${fmt(troopsSum(back))}명 남음). ${r.owner===G.player?'다시 고용하려면 고을을 누르세요.':''}`);}

// ---------- 내 방랑군을 본 나라의 반응: 추방·해산 요구·용병 제안 ----------
function myBandWatch(){const N=G.nations[G.player];if(!N||!N.wander||!N.alive)return;const me=meOf();
  try{myBandWatch2(N,me);}finally{if(!G.pendingBandAsk)wOfferCheck();}}
function myBandWatch2(N,me){
  // 용병 계약: 매달 품삯
  if(N.merc){if(G.turn>=N.merc.until||!G.nations[N.merc.by]||!G.nations[N.merc.by].alive){logMsg(`${N.merc.by}와(과)의 용병 계약이 끝났다.`);N.merc=null;}else{N.gold+=N.merc.pay;logMsg(`${N.merc.by}에게서 용병 품삯 금전 ${fmt(N.merc.pay)}을(를) 받았다.`);}}
  if(!me||!selfAct(me)||!me.location)return;const r=R(me.location),own=r.owner;
  if(own==='중립'||own===G.player||!G.nations[own]||!G.nations[own].alive||G.nations[own].wander)return;
  const men=troopsSum(N.band||{});if(men<100)return;
  if(!N.watch||N.watch.r!==r.id)N.watch={r:r.id,n:0};N.watch.n++;
  if(N.watch.defy&&N.watch.defy<G.turn){N.watch.defy=0;G.pendingBandAsk={by:own,rid:r.id,kind:'attack'};return;}
  if(N.merc&&N.merc.by===own)return;if(N.watch.cool>G.turn)return;// 한 번 찾아오면 몇 달은 조용하다
  const p=clampN(.04+men/3000+r.order/500+N.watch.n*.05,.03,.5);if(Math.random()>=p)return;
  const Bn=G.nations[own],rel=Bn.relations[G.player]||0,fame=typeof myFame==='function'?myFame():0;
  const wars=NATION_IDS.filter(x=>x!==own&&G.nations[x]&&G.nations[x].alive&&!G.nations[x].wander&&regionsOf(x).length&&atWar(own,x)&&regionsOf(x).some(q=>regionsOf(own).some(m=>neighborsOf(m.id).includes(q.id)))).length;
  const w={hire:Math.max(.05,.12+wars*.12+fame/300+rel/250),expel:.45,disband:Math.max(.05,.1+men/3000-rel/250-fame/500),recruit:kingOf(own)&&!(N.joinNo&&N.joinNo[own]>G.turn)?Math.max(.02,(fame-20)/300+(avgStat(me)-60)/200+wars*.05+rel/300):0};
  const tot=w.hire+w.expel+w.disband+w.recruit;let x=Math.random()*tot;const kind=x<w.hire?'hire':x<w.hire+w.expel?'expel':x<w.hire+w.expel+w.disband?'disband':'recruit';
  N.watch.n=0;N.watch.cool=G.turn+4;  G.pendingBandAsk={by:own,rid:r.id,kind,pay:Math.round((men*.12+30)/10)*10,months:MERC_MONTHS,rank:kind==='recruit'?wJoinRank(own).id:null};}
// ---------- 방랑군의 합류: 나라에 몸을 맡긴다 (청하거나, 등용 제안을 받거나) ----------
const avgStat=o=>(ST(o,'lead')+ST(o,'war')+ST(o,'int')+ST(o,'pol')+ST(o,'cha'))/5;
function nationWars(by){return NATION_IDS.filter(x=>x!==by&&realNation(x)&&atWar(by,x)&&nationNeighbors(by).has(x)).length;}
// 합류하면 받을 관등 (명성·능력·무리가 클수록 높게)
function wJoinRank(by){const me=meOf(),rs=ranksOf(by),f=typeof myFame==='function'?myFame():0,men=troopsSum(bandOf());
  const i=clampN(Math.round(rs.length*(.72-f/900-(avgStat(me)-60)/220-men/16000)),1,rs.length-1);return rs[i];}
function wJoinOdds(by){const me=meOf(),N=G.nations[G.player],Bn=G.nations[by],k=kingOf(by);if(!me||!realNation(by)||!k)return 0;
  const f=typeof myFame==='function'?myFame():0,men=troopsSum(bandOf()),rel=Bn.relations[G.player]||0;
  return clampN(.15+f/450+(avgStat(me)-55)/130+men/5000+rel/220+nationWars(by)*.07+ST(k,'cha')/600-(N.joinNo&&N.joinNo[by]>G.turn?.3:0),.04,.9);}
// 내가 그 나라 고을에 있어야 그 나라 관아에 찾아가 청할 수 있다
function wJoinCheck(by){const e=wCheck();if(e)return e;const me=meOf();if(!realNation(by)||!kingOf(by))return '받아 줄 왕이 없습니다';
  if(R(me.location).owner!==by)return `${by}의 고을에 가야 청할 수 있습니다`;const N=G.nations[G.player];if(N.joinNo&&N.joinNo[by]>G.turn)return `${by}이(가) 얼마 전 거절했습니다 (${N.joinNo[by]-G.turn}달 뒤에 다시)`;return null;}
function wAskJoin(by){const e=wJoinCheck(by);if(e)return {ok:false,msg:e};const N=G.nations[G.player],p=wJoinOdds(by),rk=wJoinRank(by);N.ap--;
  if(Math.random()<p){const m=wJoinNation(by,rk.id);return {ok:true,joined:true,msg:m};}
  N.joinNo=N.joinNo||{};N.joinNo[by]=G.turn+6;const Bn=G.nations[by];Bn.relations[G.player]=clampN((Bn.relations[G.player]||0)-4,-100,100);
  return {ok:false,msg:`${kingOf(by).name}이(가) "아직은 때가 아니오" 하며 받아 주지 않았다. (6달 뒤 다시 청할 수 있음)`};}
// 실제로 합류: 나와 동료는 그 나라 신하, 무리는 그 고을 병사, 금전·식량은 그 고을 창고로
function wJoinNation(by,rankId){const me=meOf(),old=G.player,ON=G.nations[old];if(!me||!ON||!ON.wander)return '';
  const here=R(me.location);let t=here&&here.owner===by?here:null;
  if(!t){const regs=regionsOf(by);let best=null,bd=1e9;for(const r of regs){const p=wPath(me.location,r.id);const d=p?p.length:99;if(d<bd){bd=d;best=r;}}t=best||capOf(by);}
  const men=troopsSum(ON.band||{}),gold=Math.max(0,Math.round(ON._gold||0)),food=Math.max(0,Math.round(ON._food||0));
  for(const k in ON.band||{})t.troops[k]=(t.troops[k]||0)+ON.band[k];t.gold=(t.gold||0)+gold;t.food=(t.food||0)+food;
  ON.band={};ON._gold=0;ON._food=0;ON.merc=null;ON.wTrip=null;ON.alive=false;
  const rs=ranksOf(by),ri=Math.max(0,rs.findIndex(r=>r.id===rankId));
  for(const o of officersOf(old)){o.nation=by;if(o.status==='active'){o.location=t.id;o.travel=false;}
    if(o===me){o.king=false;o.role=o.role==='왕'?'장군':o.role;o.loyalty=75;o.rank=rankId;}else{o.loyalty=Math.max(60,o.loyalty||60);o.rank=rs[Math.min(rs.length-1,ri+1)].id;}}
  G.player=by;G.role=me.role==='책사'?'strategist':'general';G.favor=55;bindNation&&bindNation(by);if(typeof MV!=='undefined')MV.overlayKey='';
  const Bn=G.nations[by];Bn.relations[old]=0;
  const m=`${me.name}이(가) 무리를 이끌고 ${by}에 몸을 맡겼다. ${rs[ri].name}의 ${me.role}(으)로 ${t.displayName}에 머문다. (병사 ${fmt(men)}명·금전 ${fmt(gold)}·식량 ${fmt(food)}을 바침)`;
  logMsg(m,'big');return m;}
// 등용 제안: 이름이 알려지면 이웃 나라가 사람을 보낸다
function wOfferCheck(){const N=G.nations[G.player],me=meOf();if(!N||!N.wander||!me||!selfAct(me)||!me.location||G.pendingBandAsk)return;
  if((N.offerCool||0)>G.turn)return;const f=typeof myFame==='function'?myFame():0,men=troopsSum(N.band||{});
  const p=clampN(.015+f/3000+(avgStat(me)-60)/1500+men/40000,0,.18);if(Math.random()>=p)return;
  const near=new Set([R(me.location).owner,...neighborsOf(me.location).map(i=>R(i).owner)]);
  const cs=[...near].filter(x=>realNation(x)&&kingOf(x)&&!(N.joinNo&&N.joinNo[x]>G.turn)).sort((a,b)=>(nationWars(b)-nationWars(a))||((G.nations[b].relations[G.player]||0)-(G.nations[a].relations[G.player]||0)));if(!cs.length)return;
  const by=cs[0];N.offerCool=G.turn+8;G.pendingBandAsk={by,rid:me.location,kind:'recruit',rank:wJoinRank(by).id};}
// 내 방랑군을 근처 고을로 옮긴다 (그 나라 땅이 아닌 곳을 먼저)
function wLeave(by){const me=meOf();const nb=neighborsOf(me.location);const to=nb.find(i=>R(i).owner!==by)||pick(nb);for(const o of officersOf(G.player))if(!o.marching)o.location=to;return to;}
// 나라가 내 방랑군을 치러 온다 (버틴 뒤) — 그 고을 병력 일부와 싸운다
function bandCrackSpec(by,rid){const r=R(rid),N=G.nations[G.player],foe={};for(const k in r.troops){const n=Math.floor((r.troops[k]||0)*.35/10)*10;if(n>0)foe[k]=n;}
  const offs=officersOf(G.player).filter(o=>o.status==='active'&&!o.marching&&!(o.injured>0));const sp=npcSpec(r,by,foe,{...(N.band||{})},offs);sp.def.morale=60;sp.def.moraleWhy=[['고을을 지키는 관군',0]];return {sp,foe};}
function bandCrackAfter(by,rid,sp,res,foe){const N=G.nations[G.player],r=R(rid),band=N.band||{};
  for(const k in band)band[k]=Math.min(band[k],(res.att&&res.att[k])||0);
  let foeLost=0;for(const k in foe){const l=foe[k]-Math.min(foe[k],(res.def&&res.def[k])||0);r.troops[k]=Math.max(0,(r.troops[k]||0)-l);foeLost+=l;}
  for(const c of res.offCas||[]){const o=OFF(c.id);if(o)wound(o,c.fate==='dead');}
  const Bn=G.nations[by];if(Bn)Bn.relations[G.player]=clampN((Bn.relations[G.player]||0)-15,-100,100);
  if(res.winner==='att'){if(typeof addFame==='function')addFame(meOf(),4,`${by}의 관군을 물리침`);return `${by}의 관군을 물리쳤다! (관군 ${fmt(foeLost)}명 쓰러뜨림)`;}
  wLeave(by);const me=meOf();if(Math.random()<.15&&me.status==='active'){capture(me,by);return `${by}의 관군에게 졌다… ${me.name}이(가) 사로잡혔다.`;}
  return `${by}의 관군에게 져서 쫓겨났다. (남은 병사 ${fmt(troopsSum(band))}명)`;}

// ---------- 잠입한 뒤 성안의 인물을 직접 만난다: 이간 · 꼬드기기 · 암살 ----------
// 사람을 보내는 계략보다 직접 만나는 쪽이 잘 먹히지만, 들킬 위험(경계)이 크게 오른다
function infilPeople(r){return G.officers.filter(o=>o.status==='active'&&o.nation===r.owner&&o.location===r.id&&!o.marching).sort((a,b)=>(b.king?2:0)+(b.id===r.governor?1:0)-((a.king?2:0)+(a.id===r.governor?1:0))||b.stats.war-a.stats.war);}
const INFIL_MEET={
  discord:{name:'이간',icon:'🗡',alert:1,desc:'헛소문으로 충성을 떨어뜨린다'},
  sway:{name:'꼬드기기',icon:'🤝',alert:1,ap:2,desc:'우리 편이 되라고 설득한다'},
  kill:{name:'암살',icon:'🔪',alert:3,ap:3,desc:'칼을 품고 노린다. 실패하면 다치거나 붙잡힌다'}};
function infilMeetChance(kind,o){const me=meOf(),r=R(o.location);if(!me)return 0;const spy=hasSkill(me,'spy')?.08:0;
  if(kind==='discord')return 1;
  if(kind==='sway'){if(o.king)return 0;const gov=r&&r.governor===o.id;
    return clampN(.1+(65-o.loyalty)/100+(ST(me,'cha')-60)/110+fameVolunteer()/500+(typeof bondOf==='function'?bondOf(me,o)/200:0)+spy-(o.famous?.06:0)-(gov&&!isWander()?.0:gov?.06:0),.02,.8);}
  if(kind==='kill')return clampN(.28+(ST(me,'war')-ST(o,'war'))/70+(ST(me,'int')-60)/220+spy-r.order/450-(o.king?.15:0)-(o.id===r.governor?.05:0)+(hasSkill(me,'hero')?.06:0),.04,.7);
  return 0;}
function infilMeet(kind,oid){const inf=infilOf(),me=meOf(),N=G.nations[G.player];if(!inf)return {ok:false,msg:'성안에 있지 않습니다'};if(N.ap<=0)return {ok:false,msg:'이번 달 행동력이 없습니다'};
  const r=R(inf.r),o=OFF(oid),A=INFIL_MEET[kind];if(!A||!o||o.status!=='active'||o.location!==r.id||o.nation!==r.owner)return {ok:false,msg:'그 인물을 만날 수 없습니다'};
  if(kind==='sway'&&o.king)return {ok:false,msg:'왕은 꼬드길 수 없습니다'};
  {const apI=A.ap||1;if(N.ap<apI)return {ok:false,msg:`행동력이 ${apI} 필요합니다`};N.ap-=apI;}gainExp(me,1,'int');let msg='',sev=1,assassination;const p=infilMeetChance(kind,o),old=o.nation,rel=d=>{if(G.nations[old])G.nations[old].relations[G.player]=clampN((G.nations[old].relations[G.player]||0)-d,-100,100);};
  if(kind==='discord'){const d=rint(8,14)+Math.round(ST(me,'int')/15);o.loyalty=Math.max(0,o.loyalty-d);msg=`${o.name}에 대한 헛소문을 퍼뜨렸다. 충성 −${d} (지금 ${Math.round(o.loyalty)}).`;rel(3);
    if(o.loyalty<30&&!o.king&&Math.random()<.35&&!isWander()){o.traitorTo=G.player;msg+=` ${o.name}이(가) 우리와 내통하기로 했다!`;}}
  if(kind==='sway'){
    if(Math.random()<p){
      if(!isWander()&&r.governor===o.id){o.traitorTo=G.player;addMerit(me,3);msg=`태수 ${o.name}을(를) 몰래 만나 설득했다 — 내통을 약속했다! 우리가 치면 성문을 열 것이다.`;}
      else{for(const g of G.regions)if(g.governor===o.id)g.governor=null;if(typeof kinDefect==='function'&&!isWander())kinDefect(o,old);o.nation=G.player;o.loyalty=rint(60,80);o.traitorTo=null;o.busy=true;
        if(isWander())o.rank=null;else{const rs=ranksOf(G.player);o.rank=rs[Math.floor(rs.length*.6)].id;}
        const myR=R(me.location);o.location=myR&&(myR.owner===G.player||isWander())?myR.id:capOf(G.player).id;if(typeof addBond==='function')addBond(me,o,10);addMerit(me,4);rel(10);
        msg=`${old}의 ${o.name}을(를) 몰래 만나 설득했다 — 우리 편이 되어 함께 성을 빠져나왔다!`;me.infil=null;}}
    else{o.loyalty=Math.min(100,o.loyalty+2);msg=`${o.name}을(를) 만나 설득했지만 고개를 저었다.`;sev=1.3;if(Math.random()<.25){inf.alert+=1;msg+=' 그가 경비에 알렸을지도 모른다…';}}}
  if(kind==='kill'){assassination={dead:false,hurt:false};rel(25);const K0=assassinKin(me,o);/* 잠입해서 직접 손을 쓰면 늘 누구 짓인지 드러난다 */
    if(Math.random()<p){addMerit(me,3);const dead=Math.random()<(o.king?.45:.55);
      if(dead){const kg=!!o.king;kill(o,`${me.name}에게 암살당했다`,G.player);if(o.status==='dead')slainMark(me,o,true,'칼',kg);assassination.dead=o.status==='dead';msg=`${o.name}을(를) 베었다! ${o.king?`${old}의 왕이 쓰러졌다 — 나라가 뒤흔들린다.`:'성안이 발칵 뒤집혔다.'}`;r.order=Math.max(0,r.order-10);r.loyalty=Math.max(0,r.loyalty-6);}
      else{wound(o,true);assassination.hurt=true;msg=`${o.name}에게 깊은 상처를 입혔지만 숨통은 끊지 못했다.`;r.order=Math.max(0,r.order-5);}
      sev=1.6;}
    else{msg=`${o.name}을(를) 노렸지만 실패했다!`;sev=2.2;if(Math.random()<.45){wound(me,Math.random()<.35);msg+=' 맞서 싸우다 다쳤다.';}}
    msg+=assassinGrief(me,o,o.status==='dead',K0);}
  inf.alert+=A.alert;
  if(!infilOf())return {ok:true,msg,assassination};
  const risk=Math.min(.9,infilRisk(r,inf)*(kind==='kill'?1.5:1));if(Math.random()<risk){msg+=' 그러나 '+infCaught(r,sev);return {ok:true,msg,caught:true,assassination};}
  return {ok:true,msg,assassination};}

// ============================================================
//  방랑군의 고을 안 일 (1): 병영·의원·사당·주막 연회
// ============================================================
const wMates=r=>officersOf(G.player).filter(o=>o.status==='active'&&o.location===r.id&&!o.marching&&!o.travel);
const wOnce=(key)=>{const N=G.nations[G.player];N.wOnce=N.wOnce||{};if(N.wOnce[key]===G.turn)return false;N.wOnce[key]=G.turn;return true;};
const wDoneThis=key=>{const N=G.nations[G.player];return (N.wOnce||{})[key]===G.turn;};
/* 병영: 무리 훈련 */
function wDrillPlan(o){const N=G.nations[G.player],men=troopsSum(bandOf()),t=N.bandTrain||35;const g=Math.max(2,(7+(ST(o,'lead')-50)/8)*(t>=70?.45:1)*(hasSkill(o,'drill')?1.3:1));return {gold:Math.round(20+men*.02),gain:Math.round(g*10)/10,men,t};}
function wDrill(oid){const e=wCheck();if(e)return {ok:false,msg:e};const N=G.nations[G.player],o=OFF(oid),r=R(meOf().location);if(!o||!wMates(r).includes(o))return {ok:false,msg:'훈련을 맡을 동료가 없습니다'};
  if(o.id!==G.me&&o.busy)return {ok:false,msg:o.name+'은(는) 이번 달 이미 일했습니다'};const p=wDrillPlan(o);if(!p.men)return {ok:false,msg:'훈련할 병사가 없습니다'};if(p.t>=90)return {ok:false,msg:'무리의 훈련도가 이미 아주 높습니다 (90)'};if(N.gold<p.gold)return {ok:false,msg:lackMsg('gold')};
  N.gold-=p.gold;N.ap--;markBusy(o);gainExp(o,2,'lead');N.bandTrain=Math.min(90,Math.round((p.t+p.gain)*10)/10);return {ok:true,msg:`🥁 ${o.name}이(가) 무리를 훈련했다 — 훈련도 ${Math.round(p.t)} → ${Math.round(N.bandTrain)} (금전 ${p.gold})`};}
/* 병영: 동료 대련 */
function wSpar(aid,bid){const e=wCheck();if(e)return {ok:false,msg:e};const N=G.nations[G.player],a=OFF(aid),b=OFF(bid),r=R(meOf().location),m=wMates(r);
  if(!a||!b||a===b||!m.includes(a)||!m.includes(b))return {ok:false,msg:'겨룰 두 사람을 고르세요'};if(a.injured>0||b.injured>0)return {ok:false,msg:'다친 사람은 겨룰 수 없습니다'};if(!wOnce('spar'))return {ok:false,msg:'대련은 한 달에 한 번입니다'};
  N.ap--;const pa=ST(a,'war')*rnd(.8,1.2),pb=ST(b,'war')*rnd(.8,1.2),W=pa>=pb?a:b,L=W===a?b:a;gainExp(a,3,'war');gainExp(b,3,'war');addBond(a,b,5);let msg=`⚔ ${a.name}과(와) ${b.name}이(가) 대련했다 — ${W.name}의 승리. 둘 다 경험을 쌓았다`;
  const up=o=>{if(o.stats.war<95){o.stats.war++;return true;}return false;};if(Math.random()<.25&&up(L))msg+=`, ${L.name}의 무력 +1 (지고 배운 것이 많다)`;if(Math.random()<.15&&up(W))msg+=`, ${W.name}의 무력 +1`;
  if(Math.random()<.1){const h=Math.random()<.5?a:b;h.injured=Math.max(h.injured||0,1);h.injSev=Math.max(h.injSev||0,1);msg+=` — ${h.name}이(가) 가볍게 다쳤다`;}return {ok:true,msg};}
/* 의원: 동료 치료 */
const wHealCost=o=>o.injSev>=2?60:30;
function wHeal(oid){const e=wCheck();if(e)return {ok:false,msg:e};const N=G.nations[G.player],o=OFF(oid);if(!o||!(o.injured>0)&&!(o.sick>0))return {ok:false,msg:'치료할 사람이 없습니다'};const c=wHealCost(o);if(N.gold<c)return {ok:false,msg:lackMsg('gold')};
  N.gold-=c;N.ap--;const b=o.injured||0;o.injured=Math.max(0,b-2);if(o.injured<=0)o.injSev=0;else if(o.injSev>=2)o.injSev=1;if(o.sick>0)o.sick=Math.max(0,o.sick-2);o.loyalty=Math.min(100,(o.loyalty||60)+2);
  return {ok:true,msg:`🩺 의원이 ${o.name}을(를) 돌보았다 — ${o.injured>0?'남은 회복 '+o.injured+'달':'다 나았다'} (금전 ${c}, 충성 +2)`};}
/* 의원: 부상병 돌보기 */
function wNursePlan(){const N=G.nations[G.player],w=troopsSum(N.wounded||{});return {w,back:Math.floor(w*.6/10)*10,gold:Math.round(w*.3)};}
function wNurse(){const e=wCheck();if(e)return {ok:false,msg:e};const N=G.nations[G.player],p=wNursePlan();if(p.back<10)return {ok:false,msg:'돌볼 부상병이 없습니다'};if(N.gold<p.gold)return {ok:false,msg:lackMsg('gold')};
  N.gold-=p.gold;N.ap--;let back=0;for(const k in N.wounded){const b=Math.floor(N.wounded[k]*.6/10)*10;N.wounded[k]-=b;N.band[k]=(N.band[k]||0)+b;back+=b;if(N.wounded[k]<10)delete N.wounded[k];}
  return {ok:true,msg:`🩹 의원과 함께 부상병을 돌보았다 — ${fmt(back)}명이 다시 무리로 돌아왔다 (금전 ${p.gold})`};}
/* 사당: 기원 (한 달에 한 번) */
function wPray(kind){const e=wCheck();if(e)return {ok:false,msg:e};const N=G.nations[G.player],me=meOf();if(N.gold<10)return {ok:false,msg:lackMsg('gold')};if(!wOnce('pray'))return {ok:false,msg:'기원은 한 달에 한 번입니다'};
  N.gold-=10;N.ap--;if(kind==='fame'){const f=Math.random()<.4?2:1;addFame(me,f,'사당에서 기원함');return {ok:true,msg:`⛩ 사당에 향을 올리고 큰 뜻을 빌었다 — 소문이 퍼져 명성 +${f}`};}
  const L=officersOf(G.player).filter(o=>o.id!==G.me&&o.status==='active');for(const o of L)o.loyalty=Math.min(100,o.loyalty+3);return {ok:true,msg:`⛩ 동료들과 함께 무사를 빌었다 — 동료 ${L.length}명의 충성 +3`};}
/* 사당: 제사 후원 (고을마다 한 달에 한 번) */
const wSponsorCost=r=>Math.round(40+r.pop/1000);
function wSponsor(){const e=wCheck();if(e)return {ok:false,msg:e};const N=G.nations[G.player],r=R(meOf().location),c=wSponsorCost(r);if(N.gold<c)return {ok:false,msg:lackMsg('gold')};if(!wOnce('sponsor'+r.id))return {ok:false,msg:'이 고을 제사는 이번 달 이미 후원했습니다'};
  N.gold-=c;N.ap--;if(r.owner!=='중립')r.loyalty=Math.min(100,r.loyalty+3);let rel='';const O=G.nations[r.owner];if(O&&realNation(r.owner)){O.relations[G.player]=Math.min(100,(O.relations[G.player]||0)+3);rel=` · ${r.owner}의 눈길이 조금 너그러워졌다 (관계 +3)`;}
  addFame(meOf(),1,r.displayName+' 제사를 후원함');return {ok:true,msg:`🎐 ${r.displayName}의 제사를 후원했다 — 고을 민심 +3, 명성 +1${rel} (금전 ${c})`};}
/* 주막: 연회 (한 달에 한 번) */
const wFeastCost=()=>Math.round(20+12*officersOf(G.player).filter(o=>o.status==='active').length);
function wFeast(){const e=wCheck();if(e)return {ok:false,msg:e};const N=G.nations[G.player],me=meOf(),c=wFeastCost();if(N.gold<c)return {ok:false,msg:lackMsg('gold')};
  const L=officersOf(G.player).filter(o=>o.status==='active'&&o.location===me.location);if(L.length<2)return {ok:false,msg:'함께할 동료가 없습니다'};if(!wOnce('feast'))return {ok:false,msg:'연회는 한 달에 한 번입니다'};
  N.gold-=c;N.ap--;const up=Math.round(3+ST(me,'cha')/30);for(const o of L)if(o.id!==G.me)o.loyalty=Math.min(100,o.loyalty+up);for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)addBond(L[i],L[j],3);
  return {ok:true,msg:`🍶 주막에서 연회를 열었다 — 동료 ${L.length-1}명의 충성 +${up}, 서로 친밀 +3 (금전 ${c})`};}
/* 화면 */
function wTownHTML(pid,r,dis){const h2=wTownHTML2(pid,r,dis);const N=G.nations[G.player],m=wMates(r),card=(t,sub,body)=>`<div class="cmd"><h4>${t}<span class="small">${sub}</span></h4>${body}</div>`;
  const sel=(id,list,stat)=>list.length?`<select id="${id}">${list.map(o=>`<option value="${o.id}">${o.id===G.me?'🙋 ':''}${esc(o.name)} · ${STAT_NAMES[stat]} ${ST(o,stat)}${o.injured>0?' (다침)':''}${o.id!==G.me&&o.busy?' — 이달 이미 행동함':''}</option>`).join('')}</select>`:'<span class="small muted">이 고을에 동료가 없습니다</span>';
  let h='';
  if(pid==='barracks'){const lead=m.slice().sort((a,b)=>ST(b,'lead')-ST(a,'lead')),p=lead[0]?wDrillPlan(lead[0]):null,t=Math.round(N.bandTrain||35);
    h+=card('🥁 무리 훈련','행동력 1',`<p>무리를 모아 진법과 창칼 쓰는 법을 익힙니다. 현재 훈련도는 <b>${t}</b>입니다. 의병은 훈련도 30, 정규군은 60으로 시작합니다. 훈련도는 최대 90까지 오르며 70을 넘으면 오르는 폭이 줄어듭니다. 통솔이 높은 동료가 맡으면 효과가 커집니다.</p>
      <div class="line">${sel('wd-off',lead,'lead')}<button class="primary" ${dis||!p||!p.men||t>=90?'disabled':''} onclick="wDo(()=>wDrill(+$('wd-off').value))">훈련 (금전 ${p?p.gold:0})</button></div>${p?`<p class="small muted">${esc(cJo(lead[0].name,'이','가'))} 맡으면 훈련도 약 +${p.gain}</p>`:''}`);
    const war=m.filter(o=>!(o.injured>0)).sort((a,b)=>ST(b,'war')-ST(a,'war'));
    h+=card('⚔ 동료 대련','행동력 1 · 한 달에 한 번',`<p>동료 둘이 목검으로 겨룹니다. 두 사람 모두 경험을 쌓습니다. 패한 쪽은 무력이 오를 가능성이 더 높습니다. 드물게 가벼운 부상을 입을 수 있습니다.</p>
      <div class="line">${sel('ws-a',war,'war')} <span>vs</span> ${war.length>1?sel('ws-b',war.slice(1).concat(war[0]),'war'):'<span class="small muted">두 사람이 있어야 합니다</span>'}<button class="primary" ${dis||war.length<2||wDoneThis('spar')?'disabled':''} onclick="wDo(()=>wSpar(+$('ws-a').value,+$('ws-b').value))">대련</button></div>${wDoneThis('spar')?'<p class="small muted">이번 달은 이미 겨루었습니다</p>':''}`);}
  if(pid==='clinic')h+=opiClinicHTML(r);/* 아편 해독 */
  if(pid==='clinic'){const hurt=officersOf(G.player).filter(o=>o.status==='active'&&(o.injured>0||o.sick>0));const np=wNursePlan();
    h+=card('🩺 동료 치료','행동력 1',hurt.length?`<div class="olist">${hurt.map(o=>`<div class="orow" style="justify-content:space-between"><span>${portraitHTML(o,28)} ${esc(o.name)} <span class="small muted">${o.injured>0?(o.injSev>=2?'크게 다침':'다침')+' · 회복까지 '+o.injured+'달':''}${o.sick>0?' 병':''}</span></span><button class="small primary" ${dis||N.gold<wHealCost(o)?'disabled':''} onclick="wDo(()=>wHeal(${o.id}))">치료 (금전 ${wHealCost(o)})</button></div>`).join('')}</div><p class="small muted">한 번 치료하면 회복이 두 달 빨라지고, 중상은 가벼운 부상으로 완화됩니다.</p>`:'<p class="small muted">치료가 필요한 동료가 없습니다.</p>');
    h+=card('🩹 부상병 돌보기','행동력 1',np.w?`<p>싸움에서 다친 병사 <b>${fmt(np.w)}</b>명이 있습니다. 치료하지 않아도 매달 15%가 회복해 복귀하고, 15%는 무리를 떠납니다. 의원의 도움을 받으면 지금 <b>${fmt(np.back)}</b>명이 바로 복귀합니다.</p><button class="primary" ${dis||np.back<10||N.gold<np.gold?'disabled':''} onclick="wDo(wNurse)">돌보기 (금전 ${np.gold})</button>`:'<p class="small muted">부상병이 없습니다. (의뢰·싸움에서 잃은 병사의 일부가 부상병이 됩니다)</p>');}
  if(pid==='temple'){const prayed=wDoneThis('pray'),sp=wDoneThis('sponsor'+r.id),c=wSponsorCost(r);
    h+=card('⛩ 기원','행동력 1 · 금전 10 · 한 달에 한 번',`<p>사당에 향을 올립니다. 무엇을 빌지 고르세요.</p><div class="line"><button class="primary" ${dis||prayed?'disabled':''} onclick="wDo(()=>wPray('fame'))">큰 뜻을 빈다 (명성 +1~2)</button><button class="primary" ${dis||prayed?'disabled':''} onclick="wDo(()=>wPray('loyal'))">동료들의 무사를 빈다 (동료 충성 +3)</button></div>${prayed?'<p class="small muted">이달에는 이미 기원을 올렸습니다.</p>':''}`);
    h+=card('🎐 제사 후원',`행동력 1 · 금전 ${c}`,`<p>고을의 제사에 재물을 보탭니다. 고을 민심 +3, 명성 +1${realNation(r.owner)?`, <b>${esc(r.owner)}</b>와의 관계 +3 (나중에 합류를 청할 때 도움)`:''}.</p><button class="primary" ${dis||sp||N.gold<c?'disabled':''} onclick="wDo(wSponsor)">후원하기</button>${sp?'<p class="small muted">이 고을의 제사는 이달에 이미 후원했습니다.</p>':''}`);}
  if(pid==='inn'){const c=wFeastCost(),L=officersOf(G.player).filter(o=>o.status==='active'&&o.location===r.id),done=wDoneThis('feast');
    h+=card('🍶 연회','행동력 1 · 금전 '+c+' · 한 달에 한 번',`<p>동료들에게 한턱냅니다. 이 고을에 있는 동료의 충성이 오르고(매력이 높을수록 많이), 동료끼리 친밀이 쌓입니다. 급료가 밀려 실망한 동료를 붙잡는 데 좋습니다.</p>
      <p class="small">${L.filter(o=>o.id!==G.me).map(o=>`${esc(o.name)} <span class="${o.loyalty<40?'red':'muted'}">충성 ${Math.round(o.loyalty)}</span>`).join(' · ')||'함께할 동료가 없습니다'}</p><button class="primary" ${dis||done||L.length<2||N.gold<c?'disabled':''} onclick="wDo(wFeast)">연회 열기</button>${done?'<p class="small muted">이번 달은 이미 열었습니다</p>':''}`);}
  return h+h2;}

// ============================================================
//  방랑군의 고을 안 일 (2): 농경지 품팔이 · 대장간 무기 손질 · 의병 무장시키기
// ============================================================
/* 농경지: 무리가 들일을 거들고 곡식을 받는다 (고을마다 한 달에 한 번, 가을엔 두 배, 그달 훈련도 조금 떨어짐) */
function wFarmPlan(r){const men=troopsSum(bandOf()),aut=[9,10].includes(G.month),win=MONTH_SEASON(G.month)==='겨울';
  const food=Math.round(Math.min(men,r.pop*.05)*1.0*(aut?2:win?.4:1)*(.6+effDev(r.agri)/150)/10)*10;return {men,food,aut,win,drop:men?Math.min(3,Math.max(1,Math.round(men/600))):0};}
function wFarmWork(){const e=wCheck();if(e)return {ok:false,msg:e};const N=G.nations[G.player],r=R(meOf().location),p=wFarmPlan(r);if(p.men<10)return {ok:false,msg:'일손이 될 병사가 없습니다'};if(p.food<10)return {ok:false,msg:'지금은 들에 일거리가 없습니다'};
  if(!wOnce('farm'+r.id))return {ok:false,msg:'이 고을 들일은 이번 달 이미 거들었습니다'};
  N.ap--;N.food+=p.food;N.bandTrain=Math.max(20,(N.bandTrain||35)-p.drop);if(r.owner!=='중립')r.loyalty=Math.min(100,r.loyalty+1);
  return {ok:true,msg:`🌾 무리가 ${r.displayName}의 들일을 거들고 곡식 ${fmt(p.food)}을(를) 받았다${p.aut?' (가을걷이라 두 배)':''} — 창칼을 놓은 사이 훈련도 −${p.drop}, 고을 민심 +1`};}
/* 대장간: 무기 손질 (석 달 동안 무리 공격 +6%) */
const wSharpCost=()=>Math.max(10,Math.round(troopsSum(bandOf())/100*8));
const wSharpLeft=()=>{const N=G.nations[G.player];return Math.max(0,(N.sharpT||0)-G.turn);};
function wSharpen(){const e=wCheck();if(e)return {ok:false,msg:e};const N=G.nations[G.player],c=wSharpCost();if(troopsSum(bandOf())<10)return {ok:false,msg:'손질할 병사가 없습니다'};if(N.gold<c)return {ok:false,msg:lackMsg('gold')};
  N.gold-=c;N.ap--;N.sharpT=G.turn+3;return {ok:true,msg:`⚒ 대장장이들이 무리의 창칼을 벼리고 갑옷을 손보았다 — 석 달 동안 공격 +6% (금전 ${c})`};}
/* 대장간: 의병 무장시키기 — 무리 일부를 다른 병과로 무장시키고 훈련도를 조금 올린다 */
const wArmPrice=k=>Math.round((UT[k].cost||100)*.45)/100;
function wArm(from,to,n){const e=wCheck();if(e)return {ok:false,msg:e};const N=G.nations[G.player],b=bandOf();if(!WANDER_REG.includes(to)||!UT[to])return {ok:false,msg:'무장시킬 수 없는 병과'};
  if(from===to)return {ok:false,msg:'다른 병과를 고르세요'};n=Math.min(b[from]||0,Math.floor((+n||0)/10)*10);if(n<10)return {ok:false,msg:'10명 이상 고르세요'};
  const c=Math.round(n*wArmPrice(to));if(N.gold<c)return {ok:false,msg:`${UT[to].name} ${fmt(n)}명을 무장시킬 금전이 ${fmt(c)} 필요합니다 (가진 금전 ${fmt(N.gold)})`};
  N.gold-=c;N.ap--;b[from]-=n;if(b[from]<=0)delete b[from];b[to]=(b[to]||0)+n;
  const t0=N.bandTrain||35,men=troopsSum(b),tn=Math.max(t0,50);N.bandTrain=Math.round((t0*(men-n)+tn*n)/Math.max(1,men));
  return {ok:true,msg:`⚒ ${UT[from].name} ${fmt(n)}명에게 ${UT[to].name}의 무기와 갑옷을 갖추었다 (금전 ${fmt(c)}) · 훈련도 ${Math.round(t0)} → ${N.bandTrain}`};}
function wTownHTML2(pid,r,dis){const N=G.nations[G.player],b=bandOf(),card=(t,sub,body)=>`<div class="cmd"><h4>${t}<span class="small">${sub}</span></h4>${body}</div>`;let h=wTownHTML3(pid,r,dis);
  if(pid==='farm'){const p=wFarmPlan(r),done=wDoneThis('farm'+r.id);
    h+=card('🌾 품팔이','행동력 1 · 고을마다 한 달에 한 번',`<p>무리가 들에 나가 일손을 보태고 곡식을 품삯으로 받습니다. 병사가 많을수록, 이 고을 농업이 높을수록 많이 받고, <b>가을(9·10월)엔 두 배</b>, 겨울엔 일거리가 적습니다. 그달은 창칼을 놓아 훈련도가 조금 떨어집니다.</p>
      <p class="small">지금 받을 곡식 약 <b>${fmt(p.food)}</b>${p.aut?' (가을걷이)':p.win?' (겨울)':''} · 훈련도 −${p.drop} · 가진 식량 ${fmt(N.food)}</p><button class="primary" ${dis||done||p.food<10?'disabled':''} onclick="wDo(wFarmWork)">들일 거들기</button>${done?'<p class="small muted">이 고을 들일은 이번 달 이미 거들었습니다</p>':''}`);}
  if(pid==='smith'){const c=wSharpCost(),left=wSharpLeft();
    h+=card('⚒ 무기 손질','행동력 1 · 금전 '+c,`<p>대장장이에게 무리의 창칼을 벼리고 갑옷을 손보게 합니다. <b>석 달 동안 무리의 공격 +6%</b> (의뢰·습격·거병 싸움 모두).</p>
      <p class="small">${left?`<span style="color:#9fd68a">손질한 무기 — ${left}달 남음</span> (다시 하면 석 달로 늘어남)`:'아직 손질하지 않았습니다'}</p><button class="primary" ${dis||N.gold<c||troopsSum(b)<10?'disabled':''} onclick="wDo(wSharpen)">손질 맡기기</button>`);
    const have=Object.keys(b).filter(k=>b[k]>=10&&UT[k]);
    h+=card('🛡 의병 무장시키기','행동력 1',have.length?`<p>무리 일부에게 다른 병과의 무기와 갑옷을 갖춰 줍니다 (예: 검보병 → 장궁병·방패병·창기병). 무장시킨 이들은 훈련도가 50까지 올라 무리 전체 훈련도도 조금 오릅니다. 지금 훈련도 <b>${Math.round(N.bandTrain||35)}</b>.</p>
      <div class="line"><select id="wa-from">${have.map(k=>`<option value="${k}">${UT[k].name} ${fmt(b[k])}명</option>`).join('')}</select> → <select id="wa-to">${WANDER_REG.map(k=>`<option value="${k}">${UT[k].name} (1명 ${wArmPrice(k)}금)</option>`).join('')}</select>
      <input id="wa-n" type="number" min="10" step="10" value="${Math.min(100,b[have[0]]||0)}" style="width:70px">명 <button class="primary" ${dis} onclick="wDo(()=>wArm($('wa-from').value,$('wa-to').value,+$('wa-n').value))">무장시키기</button></div>`:'<p class="small muted">무장시킬 병사가 없습니다.</p>');}
  return h;}
/* 손질한 무기: 직접 싸움·자동 싸움 모두 공격 +6% */
const wSharpOn=n=>{const N=G.nations[n];return !!(N&&N.wander&&(N.sharpT||0)>G.turn);};

// ============================================================
//  방랑군의 고을 안 일 (3): 시장 행상 · 관청 호족 친분
// ============================================================
/* 행상: 특산물을 싸게 사서 나지 않는 고을에 가서 판다. 멀수록 비싸고, 짐이 많으면 길에서 도적을 만난다 */
const GOODS={silk:{n:'비단',ic:'🧵',base:12,ok:r=>['수공업','상업'].includes(r.economy)},salt:{n:'소금',ic:'🧂',base:4,ok:r=>r.economy==='수산'||r.nodeType==='항구나루'},
  iron:{n:'철',ic:'⛓',base:8,ok:r=>r.economy==='철생산'},fur:{n:'모피',ic:'🦊',base:10,ok:r=>r.economy==='수렵'||northRough(r)},herb:{n:'약초',ic:'🌿',base:6,ok:r=>/산악/.test(r.terrain)}};
const GOOD_KEYS=Object.keys(GOODS);
const cargoOf=()=>{const N=G.nations[G.player];return N.cargo||(N.cargo={});};
const cargoN=()=>Object.values(cargoOf()).reduce((a,v)=>a+v,0);
const cargoCap=()=>Math.round(troopsSum(bandOf())*.15+officersOf(G.player).filter(o=>o.status==='active').length*10+20);
const cargoValue=()=>{const c=cargoOf();let v=0;for(const k in c)v+=c[k]*GOODS[k].base;return v;};
function goodNear(r,k){const seen=new Set([r.id]);let f=[r.id];for(let d=0;d<2;d++){const nx=[];for(const x of f)for(const y of neighborsOf(x))if(!seen.has(y)){seen.add(y);nx.push(y);if(GOODS[k].ok(R(y)))return true;}f=nx;}return false;}
function goodPrice(r,k){const G0=GOODS[k],make=G0.ok(r),near=!make&&goodNear(r,k);const drift=1+(((r.id*31+GOOD_KEYS.indexOf(k)*17+G.turn*7)%21)-10)/100;
  return Math.max(1,Math.round(G0.base*(make?.7:near?1:1.25)*(1+(effDev(r.comm)-50)/500)*drift*10)/10);}
const goodSupply=(r,k)=>GOODS[k].ok(r)?80:20;
function goodBought(r,k){const N=G.nations[G.player],L=N.buyLog=N.buyLog||{},x=L[r.id+k];return x&&x.t===G.turn?x.n:0;}
function wBuyGood(k,n){const N=G.nations[G.player],me=meOf();if(!isWander()||!me||!selfAct(me))return {ok:false,msg:'지금은 장사를 할 수 없습니다'};const r=R(me.location);if(!GOODS[k])return {ok:false,msg:'없는 물건'};
  n=Math.floor(+n||0);const left=goodSupply(r,k)-goodBought(r,k),room=cargoCap()-cargoN();n=Math.min(n,left,room);if(n<=0)return {ok:false,msg:left<=0?'이 고을에서는 이번 달 더 살 물건이 없습니다':'짐을 더 실을 자리가 없습니다 (병사·동료가 많을수록 많이 실음)'};
  const c=Math.ceil(goodAvg(r,k,-n)*n),p=Math.round(c/n*10)/10;if(N.gold<c)return {ok:false,msg:lackMsg('gold')};N.gold-=c;const C=cargoOf();C[k]=(C[k]||0)+n;N.buyLog=N.buyLog||{};N.buyLog[r.id+k]={t:G.turn,n:goodBought(r,k)+n};
  return {ok:true,msg:`${GOODS[k].ic} ${GOODS[k].n} ${n}짐을 샀다 (1짐 ${p}금 · 금전 ${fmt(c)}) · 실은 짐 ${cargoN()}/${cargoCap()}`};}
function wSellGood(k,n){const N=G.nations[G.player],me=meOf();if(!isWander()||!me||!selfAct(me))return {ok:false,msg:'지금은 장사를 할 수 없습니다'};const r=R(me.location),C=cargoOf();n=Math.min(Math.floor(+n||0),C[k]||0);if(n<=0)return {ok:false,msg:'팔 짐이 없습니다'};
  const g=Math.floor(goodAvg(r,k,n)*.92*n),p=Math.round(g/n*10)/10;C[k]-=n;if(C[k]<=0)delete C[k];N.gold+=g;
  return {ok:true,msg:`${GOODS[k].ic} ${GOODS[k].n} ${n}짐을 팔았다 (1짐 ${p}금 · 금전 +${fmt(g)})`};}
/* 길 위의 위험: 짐이 값질수록 도적이 노린다. 병사가 많으면 덜 털린다 */
function wCargoRisk(steps){const v=cargoValue();if(v<150)return '';const men=troopsSum(bandOf());const ch=Math.min(.35,v/5000*Math.max(1,steps*.7))*(men>=400?.5:men>=150?.8:1);if(Math.random()>ch)return '';
  const C=cargoOf(),strong=men>=200&&Math.random()<.5,f=strong?rnd(.08,.15):rnd(.25,.4);let lost=0;for(const k in C){const l=Math.round(C[k]*f);C[k]-=l;lost+=l;if(C[k]<=0)delete C[k];}
  if(strong){const d=Math.round(men*.02/10)*10;if(d>0)shave(bandOf(),d);return `⚠ 길목에서 도적이 짐을 노렸으나 물리쳤다 (짐 −${lost} · 병사 −${d})`;}return `⚠ 길목에서 도적 떼에게 짐을 털렸다 (짐 −${lost})`;}
{const _m=wMove;wMove=function(to){const res=_m(to);if(res.ok){const x=wCargoRisk(1);if(x){res.msg+=' — '+x;logMsg(x,'war');}}return res;};}
{const _t=wTravel;wTravel=function(to){const N=G.nations[G.player],had=!!(N&&N.wTrip);const res=_t(to);if(res.ok&&!had&&N.wTrip){const x=wCargoRisk(N.wTrip.path.length-1);if(x){res.msg+=' — '+x;logMsg(x,'war');}}return res;};}
/* 호족 친분: 고을마다 따로. 높으면 거병 때 장정·군량을 보태고, 의병도 더 모인다 */
const gentryOf=rid=>{const N=G.nations[G.player];return Math.round(((N&&N.gentry)||{})[rid]||0);};
const GENTRY_ACTS={drink:{n:'술자리',ic:'🍶',gold:30,base:9},gift:{n:'예물',ic:'🎁',gold:80,base:17}};
function wGentry(kind){const e=wCheck();if(e)return {ok:false,msg:e};const N=G.nations[G.player],me=meOf(),r=R(me.location),A=GENTRY_ACTS[kind];if(!A)return {ok:false,msg:'?'};
  if(N.gold<A.gold)return {ok:false,msg:lackMsg('gold')};if(!wOnce('gentry'+r.id))return {ok:false,msg:'이달에는 이미 이 고을의 호족을 만났습니다.'};
  N.gold-=A.gold;N.ap--;N.gentry=N.gentry||{};const cur=N.gentry[r.id]||0;const g=Math.max(2,Math.round(A.base*(.7+ST(me,'cha')/150)*(1+fameVolunteer()/300)*Math.max(.3,1-cur/120)));N.gentry[r.id]=Math.min(100,cur+g);
  return {ok:true,msg:`${A.ic} ${r.displayName}의 호족과 ${kind==='drink'?'술자리를 가졌다':'예물을 주고받았다'} — 친분 +${g} (지금 ${Math.round(N.gentry[r.id])}) · 금전 ${A.gold}`};}
{const _rp=wRaisePlan;wRaisePlan=function(){const p=_rp();if(!p)return p;const g=gentryOf(p.r.id);if(g>0){p.join=Math.floor(p.join*(1+g/100)/10)*10;p.ours=troopsSum(bandOf())+p.join;p.odds=p.ours/Math.max(1,p.foe*(isSiege(p.r)?1.6:1.1));p.gentry=g;p.gFood=g*8;}return p;};}
{const _rs=wRaise;wRaise=function(){const p=wRaisePlan();const res=_rs.apply(this,arguments);if(res&&res.ok&&p&&p.gFood){const m=G.marches.filter(x=>x.nation===G.player).pop();if(m){m.food=(m.food||0)+p.gFood;res.msg+=` — 호족들이 장정과 군량 ${fmt(p.gFood)}을(를) 보탰다`;}}return res;};}
{const _rc=wRecruitPlan;wRecruitPlan=function(r){const p=_rc(r);const g=gentryOf(r.id);if(g>0){const add=Math.floor(p.max*g/200/10)*10;p.max+=add;p.left+=add;p.n=p.left;p.cost=Math.round(p.left*p.per);p.done=p.left<10;}return p;};}
function wTownHTML3(pid,r,dis){const N=G.nations[G.player],card=(t,sub,body)=>`<div class="cmd"><h4>${t}<span class="small">${sub}</span></h4>${body}</div>`;let h='';
  if(pid==='shop'){const C=cargoOf(),v=cargoValue(),men=troopsSum(bandOf()),risk=v<150?0:Math.round(Math.min(.35,v/5000)*(men>=400?.5:men>=150?.8:1)*100);
    const rows=GOOD_KEYS.map(k=>{const G0=GOODS[k],p=goodPrice(r,k),sp=Math.round(p*.92*10)/10,make=G0.ok(r),left=goodSupply(r,k)-goodBought(r,k),have=C[k]||0;
      return `<tr><td>${G0.ic} <b>${G0.n}</b>${make?' <span class="tag">이 고을 특산</span>':''}</td><td>${p}금 / ${sp}금</td><td>${have}</td><td><input type="number" id="gq-${k}" min="1" value="${Math.max(1,Math.min(10,left))}" style="width:52px"> <button class="small" ${left<=0?'disabled':''} onclick="wDo2(()=>wBuyGood('${k}',+$('gq-${k}').value))">사기</button> <button class="small" ${have?'':'disabled'} onclick="wDo2(()=>wSellGood('${k}',${have}))">모두 팔기</button></td></tr>`;}).join('');
    h+=card('🐫 행상','행동력 들지 않음',`<p>특산물은 산지에서 싸게 살 수 있습니다. 주변에서 나지 않는 물건일수록, <b>산지에서 먼 고을일수록</b> 비싸게 팔립니다. 값은 달마다 조금씩 오르내립니다.</p>
      <table class="goods"><tr><th>물건</th><th>살 때 / 팔 때</th><th>실은 짐</th><th></th></tr>${rows}</table>
      <p class="small">실은 짐 <b>${cargoN()}/${cargoCap()}</b> (병사·동료가 많을수록 많이 실음) · 짐 값어치 약 ${fmt(v)}금${risk?` · <span style="color:#ffb38a">길에서 도적을 만날 확률 약 ${risk}% (한 걸음마다)</span>`:''}</p>`);}
  if(pid==='office'){const g=gentryOf(r.id),done=wDoneThis('gentry'+r.id);
    h+=card('🏯 호족과 친분',`친분 ${g}/100 · 행동력 1`,`<p>이 고을의 호족(토착 세력)과 가까워집니다. 친분이 높을수록 <b>거병·반란 때 장정이 더 많이 따라나서고 군량을 보태며</b>(친분 100이면 장정 2배·군량 800), <b>의병도 더 많이 모입니다</b>(최대 +50%). 고을마다 따로 쌓입니다.</p>
      <div class="line">${Object.entries(GENTRY_ACTS).map(([k,A])=>`<button class="primary" ${dis||done||N.gold<A.gold?'disabled':''} onclick="wDo(()=>wGentry('${k}'))">${A.ic} ${A.n} (금전 ${A.gold})</button>`).join('')}</div>${done?'<p class="small muted">이달에는 이미 이 고을의 호족을 만났습니다.</p>':''}`);}
  return h;}
/* 행동력이 들지 않는 일(장사)용 */
function wDo2(fn){const res=fn();toast(res.msg,3000);if(res.ok){if(typeof actSfx==='function')actSfx('ok');}else if(typeof actSfx==='function')actSfx('fail');refreshAll();}

// ============================================================
//  컴퓨터가 이끄는 방랑군 (동방군웅에서 놓은 무리 등)
//  일을 하고 들판에서 먹을 것을 구하며 의병을 모으다가, 빈 땅이나 민심이 나쁜 고을에서 이길 만하면 들고일어난다.
//  이기면 settleWander로 나라가 서고, 지면 wanderDefeat로 다시 떠돈다.
// ============================================================
function aiWanderMonth(){if(!G)return;
  for(const n of NATION_IDS.slice()){const N=G.nations[n];if(!N||!N.alive||!N.wander||isHuman(n))continue;
    const L=OFF(N.ruler);
    if(!L||L.status!=='active'){// 우두머리를 잃으면 무리는 흩어진다
      N.alive=false;N.band={};for(const o of officersOf(n)){if(o.status!=='active')continue;o.status='ronin';G.ronin.push({name:o.name,role:o.role,base:'백제',location:o.location||pick(G.regions).id,stats:o.stats,age:o.age,sprite:o.sprite});}
      logMsg(`우두머리를 잃은 ${n}이(가) 흩어졌다.`);continue;}
    if(G.marches.some(m=>m.nation===n)||L.marching||!L.location)continue;
    const r=R(L.location);if(!r)continue;N.band=N.band||{};const men=troopsSum(N.band);
    // 먹고살기: 품을 팔고 들판에서 거둔다
    N._gold=(N._gold||0)+Math.round(30+men*.12);N._food=(N._food||0)+Math.round(men*.9);
    // 의병 모으기
    const join=Math.min(150,Math.floor(r.pop*.0025*(.5+ST(L,'cha')/100)*(r.owner==='중립'?1.6:1)*Math.max(.2,1.3-r.loyalty/100)/10)*10);
    if(join>0&&men<3000){const j=bandMix(join);for(const k in j)N.band[k]=(N.band[k]||0)+j[k];if(r.owner!=='중립')r.pop=Math.max(1000,r.pop-join);}
    // 들고일어날까
    const rebel=r.owner!=='중립',ON=G.nations[r.owner];
    const extra=rebel?Math.max(0,Math.floor(r.pop*.015*Math.max(0,1-r.loyalty/70)*(.6+ST(L,'cha')/100)/10)*10):Math.floor(r.pop*.004/10)*10;
    const now=troopsSum(N.band),ng=typeof neglect==='function'?neglect(r):0,foe=troopsSum(r.troops)*(rebel?1.3-.45*ng:1.05)*(typeof isSiege==='function'&&isSiege(r)?1.4:1);
    if(now>=200&&now+extra>foe*1.15&&(!rebel||r.loyalty<50)&&!(ON&&ON.raider)){
      const troops={...N.band};if(extra>0){const j=bandMix(extra);for(const k in j)troops[k]=(troops[k]||0)+j[k];r.pop-=extra;}
      const offs=officersOf(n).filter(o=>o.status==='active'&&o.location===r.id&&!(o.injured>0));for(const o of offs){o.busy=true;o.marching=true;}
      const food=Math.max(0,Math.round(N._food||0));N._food=0;N.band={};
      G.marches.push({id:++G.seq,nation:n,from:r.id,to:r.id,troops,officers:offs.map(o=>o.id),train:(N.bandTrain||35)+Math.round(ST(L,'lead')/10),gear:{},delay:0,food,via:[r.id],turn:G.turn,wander:true});
      if(rebel&&ON){ON.relations[n]=-70;N.relations[r.owner]=-70;}
      logMsg(rebel?`${L.name}의 무리가 ${r.displayName}에서 반란을 일으켰다! (${fmt(troopsSum(troops))}명)`:`${L.name}의 무리가 빈 땅 ${r.displayName}에서 깃발을 올렸다! (${fmt(troopsSum(troops))}명)`,rebel&&r.owner===G.player?'war':'big');continue;}
    // 옮겨 다니기: 빈 땅, 민심 나쁘고 지키는 병사가 적은 곳을 찾아간다
    if(Math.random()<.35){const sc=id=>{const q=R(id);return (q.owner==='중립'?40:0)+(60-q.loyalty)*.6+(typeof neglect==='function'?neglect(q)*30:0)-troopsSum(q.troops)/(now+50)*20+(q.owner===G.player?-5:0)+Math.random()*15;};
      const nb=neighborsOf(r.id).filter(id=>R(id));if(!nb.length)continue;const to=nb.sort((a,b)=>sc(b)-sc(a))[0];
      if(sc(to)>sc(r.id)-5)for(const o of officersOf(n))if(o.status==='active'&&!o.marching&&o.location===r.id)o.location=to;}}}
// 컴퓨터 방랑군이 나라를 세우면, 다음 달에 '○○의 무리' 대신 자리 잡은 땅 이름을 나라 이름으로 쓴다
{const _sw=settleWander;settleWander=function(name,t){const was=G.nations[name]&&G.nations[name].wander;_sw.apply(this,arguments);if(was&&name!==G.player&&G.nations[name])G.nations[name].aiFound=t.id;};}
function aiFoundRename(){for(const n of NATION_IDS.slice()){const N=G.nations[n];if(!N||!N.aiFound||isHuman(n))continue;const t=R(N.aiFound);delete N.aiFound;if(!N.alive||!t)continue;
  let nm=t.displayName.replace(/\s+/g,'');if(G.nations[nm]&&G.nations[nm].alive)nm+=' 나라';if(renameNation(n,nm))logMsg(`${n}이(가) 나라 이름을 「${nm}」(으)로 정했다.`);}}
