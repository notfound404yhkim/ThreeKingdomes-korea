/* ============================================================================
   기한이 있는 명령
   - 왕·태수가 행동력 1을 들여 인재에게 일·목표·기한을 정해 준다. 맡은 인재는 달마다 제 행동력으로 그 일을 한다.
   - 내가 신하면 왕·태수가 내 행동력에 맞는 명령을 내리고, 기한은 내가 약속한다.
   - 기한보다 일찍 마칠수록 공적이 많고, 넘기면 조금만 오른다 (OD_GRACE달 넘게 늦으면 실패).
   명령 하나: {to,by,kind,key,rid,goal,done,D 기한(달),s 첫 달,at 다 한 달,work 드는 행동력,std 알맞은 기한}
   징병 명령에는 병과를 정해 줄 수도 있다: unit 병과 · uwhy 까닭 (그 병과로 뽑은 수만 센다)
   내가 받은 명령은 G.order, 내가 내린 명령은 G.orders
   ============================================================================ */
Object.assign(AP_COST,{order:1});
ORDER_KINDS.relief={name:'민심',key:'loyalty',how:'곡물창고의 구휼 · 사찰의 법회'};
const OD_GRACE=2,OD_BASE={develop:['pol',7],commerce:['pol',7],repair:['lead',7],patrol:['war',8],train:['lead',8],relief:['cha',9]},OD_ICON={develop:'cmFarm',commerce:'cmTrade',repair:'cmWall',patrol:'cmPatrol',train:'training',relief:'cmRelief',recruit:'conscription'};

// ---------- 누구에게 일을 시킬 수 있나 ----------
// 왕은 모두, 태수는 관할 고을의 아랫사람, 그 밖의 인재는 자기만
function canBoss(o){const me=meOf();if(!o||!me)return false;if(o.id===me.id||isKing()||isWander())return true;return !o.king&&!needsAsk(o)&&ruleDomain().has(o.location);}
// 임무(상시·특별)를 줄 수 있는 곳: 왕은 나라 어디든, 태수는 제가 있는 고을의 사람에게만 (관할 고을 사람은 그곳 방침대로 스스로 일한다)
const moUser=o=>typeof moSeat==='function'&&moSeat(o)>=0;// 함께 하는 유저의 인물 (mporder.js)
const taskHere=o=>isWander()||!!o&&(o.location===myRegionId()||moUser(o));// 임무는 내가 있는 고을의 인물에게만 (다른 고을은 방침)
const isBoss=()=>!isWander()&&!!meOf()&&(isKing()||ruleDomain().size>0);
{const _al=apLeftAll;apLeftAll=function(){if(isKing()||isWander())return _al();return G.officers.filter(o=>o.nation===G.player&&o.status==='active'&&!o.marching&&!o.travel&&!(o.injured>0&&o.id!==G.me)&&canBoss(o)&&!moUser(o)).reduce((a,o)=>a+Math.max(0,o.ap||0),0);};}
// 누가 행동력을 얼마나 썼는지 알림 끝에 붙인다
const apUsed=(o,b)=>o&&b-(o.ap||0)>0?` · ${o.id===G.me?'내':o.name} 행동력 ${b-(o.ap||0)} 사용 (남음 ${o.ap||0}/${offAPMax(o)})`:'';

// ---------- 어림과 보상 ----------
const apOfKind=k=>k==='recruit'?1:cmdAP(k);
// 행동력 1로 오르는 양
function orderEst(o,kind,r){if(kind==='recruit')return 300;const [st,b]=OD_BASE[kind];let v=b*statFactor(ST(o,st))*cmdSkillMul(o,kind)*pubMul(o)*bentMul(o,kind);if(kind==='develop')v*=(isNorth(r)?.7:1)*devSlow(r.agri);if(kind==='commerce')v*=devSlow(r.comm);return Math.max(.5,v);}
function orderRoom(kind,r){return Math.max(0,Math.floor(kind==='develop'?agriCap(r)-r.agri:kind==='commerce'?commCap(r)-r.comm:kind==='repair'?r.maxWall-wallEff(r):kind==='patrol'?100-r.order:kind==='train'?100-r.train:kind==='relief'?100-r.loyalty:maxRecruit(r)));}
const orderWork=(o,kind,goal,r)=>goal/orderEst(o,kind,r);
const orderStd=(o,work,share)=>Math.max(1,Math.ceil(work/Math.max(1,offAPMax(o)*share)-.05));
const orderMult=(D,m)=>m<=D?1+.8*(D-m)/D:m-D===1?.35:.2;
// 공적: 일이 클수록 · 기한이 빠듯할수록 · 일찍 마칠수록
const orderPay=(od,m)=>Math.round(clampN(1+od.work*.6,2,10)*clampN(od.std/od.D,.6,1.4)*orderMult(od.D,m)*10)/10;
// 추가 달성: 기한 안에 목표를 넘겨 해내면 보너스 [넘긴 비율, 공적 배율, 신임, 하사금]
const OD_OVER=[[.2,.2,1,0],[.5,.45,3,100],[1,.8,5,250]];
function orderOver(od){if(od.cut)return {x:0,up:0,fav:0,gold:0,i:0,next:null};/* 고을이 꽉 차 목표를 줄여 마친 명령에는 덤이 없다 */let x=od.goal>0?od.done/od.goal-1:0;const r=R(od.rid),full=x>=0&&od.kind!=='recruit'&&r&&orderRoom(od.kind,r)<1;/* 더 올릴 곳이 없으면 첫 단계는 인정 */if(full)x=Math.max(x,.2);
  const i=OD_OVER.filter(t=>x>=t[0]-1e-6).length,t=OD_OVER[i-1]||[0,0,0,0];return {x:Math.max(0,x),up:t[1],fav:t[2],gold:t[3],i,next:full?null:OD_OVER[i]||null};}
const orderOverPay=(od,m)=>m<=od.D?Math.round(orderPay(od,m)*orderOver(od).up*10)/10:0;
const orderOverHTML=od=>{const v=orderOver(od),fin=od.done>=od.goal;return `<div class="od-over"><b>${uic('odBonus')} 추가 달성 보너스</b> <small class="muted">기한 안에 목표를 넘기면</small><div class="od-pay">${OD_OVER.map((t,i)=>`<span class="${fin&&v.i===i+1?'on':''}">${orderNum(od,od.goal*(1+t[0])).replace('+','')} 이상 <b>공적 +${Math.round(t[1]*100)}% · 신임 +${t[2]}${t[3]?` · 금전 ${t[3]}`:''}</b></span>`).join('')}</div></div>`;};
const orderNum=(od,v)=>od.key==='troops'?`${fmt(Math.round(v))}명`:`+${Math.round(v*10)/10}`;
const odWhat=od=>od.unit&&UT[od.unit]?UT[od.unit].name:ORDER_KINDS[od.kind].name;// 「치안」 「병사」 「창기병」
const orderWho=by=>by&&!by.king?'태수':'왕',orderAsk=od=>`${R(od.rid).displayName} ${odWhat(od)} ${orderNum(od,od.goal).replace('+','')} ${od.unit?'징병':'증가'}`;// 「왕의 명령」, 「평양성 치안 9 증가」
const orderText=od=>`${R(od.rid).displayName} ${odWhat(od)} ${orderNum(od,od.goal)}`;
const orderMonth=od=>G.turn-od.s+1;// 명령을 받고 몇 달째
// 옛 저장의 명령을 새 꼴로
function orderFix(od){if(od&&od.D==null){od.D=Math.max(1,(od.until||G.turn+1)-(od.issued||G.turn));od.s=(od.issued==null?G.turn:od.issued)+1;od.done=Math.max(0,orderVal(od)-(od.start||0));od.work=3;od.std=od.D;od.to=G.me;}return od;}
const orderOf=id=>id===G.me?orderFix(G.order):(G.orders||[]).find(x=>x.to===id)||(typeof moOrderOf==='function'?moOrderOf(id):null);

// ---------- 진행: 그 고을에서 ① 맡은 사람이 한 일 ② 맡은 사람이 아랫사람을 시켜 한 일 ③ 명을 내린 사람이 거든 일을 센다 ----------
// (방침·상시 임무로 저절로 하는 일은 세지 않는다. 그때는 G.aiPhase가 켜져 있다)
let OD_SUB=false;// 특별 임무를 맡은 인재가 달 끝에 일하는 중 (그 일은 명을 내린 사람이 거든 것이 아니다)
const odAdd=(od,g)=>{if(!(g>0))return;od.done=Math.round((od.done+g)*100)/100;if(od.at==null&&od.done>=od.goal)od.at=G.turn;};
function odTargets(rid,offId){const own=orderOf(offId),L=[];if(own&&own.rid===rid)L.push({od:own});if(G.aiPhase&&!OD_SUB)return L;
  const mine=G.order?orderFix(G.order):null;if(mine&&mine!==own&&mine.rid===rid)L.push({od:mine});if(OD_SUB)return L;
  const seen=new Set(own&&own.rid===rid?[own.key+(own.unit||'')]:[]);for(const od of G.orders||[])if(od!==own&&od.rid===rid&&od.by===G.me&&od.done<od.goal&&!seen.has(od.key+(od.unit||''))){seen.add(od.key+(od.unit||''));L.push({od});}
  if(typeof odMates==='function')for(const x of odMates(rid,offId))L.push(x);return L;}
// 고을이 이미 꽉 차 더 할 것이 없으면: 한 만큼을 목표로 쳐서 마치고, 한 것이 없으면 탈 없이 거둔다
function odFull(od){const r=R(od.rid);if(!r||od.kind==='recruit'||od.done>=od.goal||orderRoom(od.kind,r)>=1)return 0;if(od.done<1)return 2;od.cut=1;od.work=(od.work||1)*od.done/od.goal;od.goal=Math.floor(od.done*10)/10;if(od.at==null)od.at=G.turn;return 1;}
function orderSnap(od,r){if(od.key==='troops')return od.unit?r.troops[od.unit]||0:troopsSum(r.troops);if(od.key==='wall')return wallEff(r);if(od.key!=='train')return r[od.key]||0;
  let n=0,d=0;for(const k in r.troops)if(r.troops[k]>0)for(const x of squadsOf(r,k)){n+=x.n;d+=x.n*x.d;}return r.train+(n?d/n*.5:0);}// 부대 훈련도 절반쯤 쳐 준다
function orderTrack(nation,rid,offId,fn){const r=R(rid);if(nation!==G.player||!r||isWander())return fn();const L=odTargets(rid,offId);if(!L.length)return fn();for(const x of L)x.b=orderSnap(x.od,r);const res=fn();
  const tell=!OD_SUB&&!G.aiPhase,T=[];if(res&&res.ok&&!res.order)for(const x of L){const g=orderSnap(x.od,r)-x.b;if(!(g>0))continue;const q=x.f?{...x.od,done:x.od.done+g}:x.od;if(x.f)x.f(g);else odAdd(x.od,g);T.push(odTell(q));}
  else if(res&&res.ok&&res.order){const k=(G.deleg||[])[(G.deleg||[]).length-1];for(const x of odTargets(rid,offId))if(k&&(FUND_KINDS[x.od.kind]||[]).includes(k.key))T.push(odTell(x.od)+', 달 끝에 더해짐');}
  if(tell&&T.length&&res.msg)res.msg+=' · '+T.join(' · ');return res;}
// 결과 알림 끝에 붙는 말: 「임무 17.6/51 (34%)」, 남에게 준 임무면 그 사람 이름을 붙인다
const odPct=od=>{const p=od.goal>0?od.done/od.goal*100:0;return p>=100?Math.floor(p):Math.min(99,Math.floor(p));};
const odFrac=od=>`${orderNum(od,od.done).replace('+','').replace('명','')}/${orderNum(od,od.goal).replace('+','')}`;
const odTell=od=>{const o=od.to!==G.me&&OFF(od.to);return `${o?o.name+'의 ':''}임무 ${odFrac(od)} (${odPct(od)}%${od.done>=od.goal?' · 목표 달성':''})`;};
{const _dc=_doCommand;_doCommand=function(n,key,rid,offId){const a=arguments;return orderTrack(n,rid,offId,()=>_dc.apply(this,a));};}
{const _rc=_recruit;_recruit=function(n,rid,offId){const a=arguments;return orderTrack(n,rid,offId,()=>_rc.apply(this,a));};}

// ---------- 내가 내리는 명령 ----------
let OD_BATCH=false;// 여러 사람에게 한꺼번에 내리는 동안은 한 사람마다 행동력을 받지 않는다 (orderBatch가 모아서 받는다)
function orderGive(toId,kind,goal,D,unit){const me=meOf(),N=G.nations[G.player],o=OFF(toId),r=o&&R(o.location);if(!o||o.id===me.id||!canBoss(o)||!taskHere(o)||!r||r.owner!==G.player)return {ok:false,msg:'임무를 부여할 수 없는 인물입니다'};if(orderOf(o.id))return {ok:false,msg:`${o.name}은(는) 이미 특별 임무를 수행 중입니다`};
  if(!OD_BATCH&&usesAP(G.player)&&N.ap<apOf('order'))return {ok:false,msg:'임무를 부여할 행동력이 부족합니다'};goal=Math.min(goal,orderRoom(kind,r));if(goal<=0)return {ok:false,msg:'더 올릴 것이 없습니다'};D=clampN(Math.round(D),1,6);
  if(!OD_BATCH&&usesAP(G.player))N.ap-=apOf('order');const work=orderWork(o,kind,goal,r),od={to:o.id,by:me.id,kind,key:ORDER_KINDS[kind].key,rid:r.id,goal,done:0,D,s:G.turn,work,std:orderStd(o,work,.95)};if(kind==='recruit'&&unit&&recruitTypes(G.player,r).includes(unit))od.unit=unit;(G.orders=G.orders||[]).push(od);
  const hard=od.D<od.std*.7;if(hard)o.loyalty=Math.max(0,o.loyalty-2);return {ok:true,msg:`📯 ${o.name}에게 특별 임무를 부여했다 — ${orderText(od)}, 기한 ${D}개월.${hard?' 무리한 기한이라 내심 불만스러워한다 (충성 −2).':''}`};}
function orderCancel(toId){const od=(G.orders||[]).find(x=>x.to===toId);if(!od)return;G.orders=G.orders.filter(x=>x!==od);logMsg(`📯 ${OFF(toId)?OFF(toId).name:''}의 특별 임무(${orderText(od)})를 해제했다.${dutyBack(OFF(toId))}`);refreshAll();orderBoard();}
// 명령이 끝나면 상시 임무로 돌아간다 (명령이 있는 동안은 ordersWork가 busy로 막는다)
const dutyBack=o=>o&&o.duty&&o.duty!=='auto'&&DUTIES[o.duty]?` 다시 상시 임무(${DUTIES[o.duty].name})로 돌아간다.`:'';
// 달 끝: 명령받은 인재가 남은 행동력으로 일한다 (고을 창고의 금전·식량을 씀)
function ordersWork(){const ph=G.aiPhase;OD_SUB=true;G.aiPhase=false;/* 달 끝 계산 중에도 맡은 사람의 행동력을 쓴다 */try{for(const od of G.orders||[]){const o=OFF(od.to),r=R(od.rid);od.why='';if(!o||o.status!=='active'||o.nation!==G.player||r.owner!==G.player||od.done>=od.goal)continue;
  if(o.location!==od.rid||o.marching||o.travel){od.why='자리를 비움';continue;}if(o.injured>0){od.why='다쳐서 쉬는 중';continue;}if(o.loyalty<35&&Math.random()<.3){od.why='충성이 낮아 게으름을 피움';continue;}
  for(let i=0;i<8&&od.done<od.goal&&(o.ap||0)>=apOfKind(od.kind);i++){o.busy=false;let res;
    if(od.kind==='recruit'){const ts=recruitTypes(G.player,r).filter(k=>UT[k].cls!=='support'),t=od.unit?(ts.includes(od.unit)?od.unit:null):pick(ts),amt=t?Math.floor(Math.min(od.goal-od.done,500,maxRecruit(r),(r.gold||0)*.8/UT[t].cost*100)/10)*10:0;res=amt>=10?recruit(G.player,r.id,o.id,t,amt):{ok:false,msg:od.unit&&!t?`이제 ${UT[od.unit].name}을(를) 뽑을 수 없음`:'금전이나 장정이 모자람'};}
    else res=doCommand(G.player,od.kind,r.id,o.id);
    if(!res.ok){od.why=res.msg;break;}}
  o.busy=true;}}finally{G.aiPhase=ph;OD_SUB=false;}}
{const _pt=playerNationTurn;playerNationTurn=function(){try{ordersWork();}catch(e){console.error(e);}return _pt.apply(this,arguments);};}
function ordersMonthly(){const keep=[];for(const od of G.orders||[]){const o=OFF(od.to),r=R(od.rid),nm=o?o.name:'';if(!o||o.status!=='active'||o.nation!==G.player||r.owner!==G.player){logMsg(`📯 ${nm}의 특별 임무(${orderText(od)})가 중단되었다.`);continue;}
  if(o.location!==od.rid&&!o.marching&&!o.travel){logMsg(`📯 ${cJo(nm,'이','가')} 다른 고을로 옮겨 특별 임무(${orderText(od)})가 해제되었다.`);continue;}
  if(odFull(od)===2){logMsg(`📯 ${R(od.rid).displayName}에 더 올릴 것이 없어 ${nm}의 특별 임무(${orderText(od)})를 거두었다.${dutyBack(o)}`,'event');continue;}
  const m=orderMonth(od),me=meOf();if(od.done>=od.goal){const mm=(od.at==null?G.turn:od.at)-od.s+1,ov=orderOver(od),bp=orderOverPay(od,mm),p=Math.round((orderPay(od,mm)+bp)*10)/10,late=mm-od.D;addMerit(o,p);if(bp)o.loyalty=Math.min(100,o.loyalty+1);if(late<=0){o.loyalty=Math.min(100,o.loyalty+2);if(me&&o!==me)addBond(me,o,3);}
    logMsg(`📯 ${cJo(nm,'이','가')} 특별 임무를 완료했다 — ${orderText(od)}, ${late<0?`기한보다 ${-late}개월 일찍`:late===0?'기한 안에':`${late}개월 늦게`}. 공적 +${p}${bp?` (목표를 ${Math.round(ov.x*100)}% 넘긴 보너스 ${bp} 포함)`:''}.${dutyBack(o)}`,late<=0?'big':'event');continue;}
  if(m>=od.D+OD_GRACE){o.merit=Math.max(0,(o.merit||0)-1);o.loyalty=Math.max(0,o.loyalty-1);rkFail(o);logMsg(`📯 ${cJo(nm,'이','가')} 특별 임무를 끝내 완수하지 못했다 — ${orderText(od)} (${orderNum(od,od.done)}까지${od.why?`, ${od.why}`:''}). 공적 −1.${dutyBack(o)}`,'war');continue;}
  if(m===od.D)logMsg(`📯 ${cJo(nm,'이','가')} 특별 임무의 기한을 넘겼다 — ${orderText(od)} (${orderNum(od,od.done)}까지${od.why?`, ${od.why}`:''}). ${OD_GRACE}개월 안에 마치면 공적이 조금 오른다.`,'event');keep.push(od);}G.orders=keep;}

// ---------- 내가 받는 명령 ----------
orderMonthly=function(){G.orderNews=G.orderNews||[];if(G.order&&R(G.order.rid)&&R(G.order.rid).owner===G.player&&odFull(orderFix(G.order))===2){logMsg(`📜 ${R(G.order.rid).displayName}에 더 올릴 것이 없어 받은 명령(${orderText(G.order)})이 거두어졌다. 공적과 신임은 그대로다.`,'event');G.order=null;}const me=meOf(),od=orderFix(G.order);
  if(od){const r=R(od.rid),by=OFF(od.by),who=by?by.name:'윗사람';if(!r||r.owner!==G.player||isKing()||isWander()||!me||me.status!=='active'||od.to!==me.id)G.order=null;
    else{const m=orderMonth(od),fv=v=>G.favor=clampN((G.favor==null?50:G.favor)+v,0,100),b0=orderMeSnap(me),say=(kind,msg,log,x)=>{logMsg(msg,log);const b1=orderMeSnap(me);G.orderNews.push({kind,msg,by:od.by,d:{rid:od.rid,kind:od.kind,key:od.key,unit:od.unit||null,goal:od.goal,done:od.done,D:od.D,b0,b1,...x}});};
      if(od.done>=od.goal){const mm=(od.at==null?G.turn:od.at)-od.s+1,late=mm-od.D,ov=orderOver(od),bp=orderOverPay(od,mm),p=Math.round((orderPay(od,mm)+bp)*10)/10;G.order=null;G.orderNo=0;G.orderCool=G.turn;addMerit(me,p);fv(late<0?8:late===0?6:2);if(by&&late<=0)addBond(me,by,3);if(late<=0&&typeof addFame==='function')addFame(me,ov.i>=3?2:1,'명령을 해냄');if(bp){fv(ov.fav);if(ov.gold)r.gold=(r.gold||0)+ov.gold;}
        say('done',`📜 ${who}의 명령을 ${late<0?`기한보다 ${-late}개월 일찍`:late===0?'기한 안에':`${late}개월 늦게`} 마쳤다 — ${orderText(od)}. 공적 +${p}${late<=0?' · 신임이 올랐다':' · 늦어서 공이 적다'}.${bp?` 🏅 목표를 ${Math.round(ov.x*100)}% 넘겨 보너스를 받았다 (공적 +${bp} · 신임 +${ov.fav}${ov.gold?` · ${r.displayName} 창고에 금전 ${ov.gold}`:''}).`:''}`,'big',{late,over:bp?ov.x:0,bp,bf:bp?ov.fav:0,gold:bp?ov.gold:0});}
      else if(m>=od.D+OD_GRACE){G.order=null;G.orderCool=G.turn+1;fv(-6);me.merit=Math.max(0,(me.merit||0)-1);rkFail(me);say('fail',`📜 ${who}의 명령을 끝내 해내지 못했다 — ${orderText(od)} (${orderNum(od,od.done)}까지). 공적 −1 · 신임이 떨어졌다.`,'war');}
      else if(m===od.D){fv(-2);say('late',`📜 ${who}의 명령이 기한을 넘겼다 — ${orderText(od)} (${orderNum(od,od.done)}까지). ${OD_GRACE}개월 안에 마치면 공적이 조금 오른다.`,'event');}}}
  ordersMonthly();issueOrder();};
function orderNeed(r){const border=neighborsOf(r.id).some(id=>R(id).owner!==G.player&&atWar(G.player,R(id).owner));
  return {develop:r.agri<agriCap(r)-8?Math.min(100,agriCap(r)-r.agri)*(r.agri>100?.6:1):0,commerce:r.comm<commCap(r)-8?Math.min(100,commCap(r)-r.comm)*(r.comm>100?.6:1):0,train:r.train<88?(100-r.train)*(border?1.5:.7):0,repair:wallEff(r)<r.maxWall*.9?40*(border?1.5:.5)*(fortAvg(r)<.9?2:1):0,patrol:r.order<85?100-r.order:0,relief:r.loyalty<65&&(r.food||0)>2500?(80-r.loyalty)*1.2:0,recruit:maxRecruit(r)>=300?40*(border?1.6:.7):0};}
// 어떤 병과를 뽑으라 할까: 맞선 적의 병과에 강한 병과 · 이 고을에 모자란 병과 · 이 고을에서만 나는 병과. 뚜렷한 까닭이 없으면 그냥 「병사」
const OD_UNIT_P=.75,OD_ROLE=[['막아 설 보병',['inf','spear','shield'],.3],['활 쏘는 병사',['archer'],.18],['기병',['cav','hacav'],.12]];
const clsShare=ts=>{const s={};let n=0;for(const t of ts)for(const k in t||{})if(t[k]>0&&UT[k]){s[UT[k].cls]=(s[UT[k].cls]||0)+t[k];n+=t[k];}return {s,n};};
function orderUnitPick(r,goal){const ks=recruitTypes(G.player,r).filter(k=>UT[k].cls!=='support');if(ks.length<2)return null;
  const money=fundRoom(r),foes=neighborsOf(r.id).map(R).filter(t=>t.owner!==G.player&&atWar(G.player,t.owner)),E=clsShare(foes.map(t=>t.troops)),M=clsShare([r.troops]),L=[];
  const foeTop=Object.entries(E.s).sort((a,b)=>b[1]-a[1])[0],foeName=foeTop?(foes.slice().sort((a,b)=>(clsShare([b.troops]).s[foeTop[0]]||0)-(clsShare([a.troops]).s[foeTop[0]]||0))[0]||{}).owner:'';
  for(const k of ks){const u=UT[k],m=CLS_MATCH[u.cls]||{g:[],b:[]};if(u.cost*goal/100>money*1.5)continue;/* 창고로 감당 못 할 병과는 시키지 않는다 */const why=[];let v=0;
    if(E.n>=300){let x=0;for(const c in E.s)x+=E.s[c]/E.n*(m.g.includes(c)?1:m.b.includes(c)?-1:0);v+=x*60;if(foeTop&&m.g.includes(foeTop[0])&&foeTop[1]/E.n>=.3)why.push([x*60,`맞선 ${foeName} 군에 ${CLS_NAME[foeTop[0]]}이 많다. ${CLS_NAME[u.cls]}이 이를 잘 막는다`]);}
    const ro=OD_ROLE.find(x=>x[1].includes(u.cls));if(ro&&M.n>=300){const have=ro[1].reduce((a,c)=>a+(M.s[c]||0),0)/M.n,gap=ro[2]-have;if(gap>0){const x=gap/ro[2]*40;v+=x;why.push([x,`${r.displayName}에 ${ro[0]}${cJo(ro[0],'이','가').slice(ro[0].length)} ${have<.01?'없다':'모자라다'}`]);}else v-=Math.min(20,-gap*25);}
    if(REGION_UNITS[k]){v+=14;why.push([14,`${u.name}${cJo(u.name,'은','는').slice(u.name.length)} 이 고을에서만 뽑을 수 있다`]);}
    if(!why.length||v<12)continue;why.sort((a,b)=>b[0]-a[0]);L.push({k,v,why:why[0][1]});}
  if(!L.length)return null;L.sort((a,b)=>b.v-a.v);const T=L.slice(0,3);let x=Math.random()*T.reduce((a,q)=>a+q.v,0);for(const q of T){x-=q.v;if(x<=0)return q;}return T[0];}
// 그 일의 알맞은 목표와 기한으로 명령을 만든다
function orderMake(me,by,kind,r,s){const est=orderEst(me,kind,r),M=rint(1,3);let goal=Math.min(est*Math.max(1,offAPMax(me)*M*rnd(.5,.7)),orderRoom(kind,r)*.9);goal=kind==='recruit'?Math.max(100,Math.round(goal/50)*50):Math.max(3,Math.round(goal));if(goal>orderRoom(kind,r))return null;const pu=kind==='recruit'&&Math.random()<OD_UNIT_P?orderUnitPick(r,goal):null;
  /* 나라가 댈 수 있는 돈만큼만 시킨다. 모자라면 목표를 줄인다 */{const c=fundCost({kind,rid:r.id,goal,done:0,work:orderWork(me,kind,goal,r),unit:pu?pu.k:null}),m=fundRoom(r);if(c>m){goal=kind==='recruit'?Math.floor(goal*m/c/50)*50:Math.floor(goal*m/c);if(goal<(kind==='recruit'?100:3))return null;}}
  const work=orderWork(me,kind,goal,r),std=orderStd(me,work,.7);return {to:me.id,by:by.id,kind,key:ORDER_KINDS[kind].key,rid:r.id,goal,done:0,D:std,s,work,std,...(pu?{unit:pu.k,uwhy:pu.why}:{})};}
// 왕·태수가 내 한 달 행동력에 맞춰 1~3개월짜리 일을 내린다 (내리는 사람도 다음 달 행동력 1을 씀)
const OD_RATE=.75;
issueOrder=function(){const me=meOf();if(isKing()||isWander()||!me||me.status!=='active'||me.travel||me.marching||G.order)return;if((G.orderCool||0)>G.turn)return;/* 일이 없는 달이 이어지지 않게: 처음엔 OD_RATE, 한 달 비었으면 꼭 내린다 */if((G.orderGap||0)<1&&Math.random()>OD_RATE){G.orderGap=(G.orderGap||0)+1;return;}const r=R(me.location);if(!r||r.owner!==G.player)return;const k=kingOf(G.player);if(!k)return;
  const gov=r.governor?OFF(r.governor):null,by=gov&&gov!==me&&gov.status==='active'&&gov.location===r.id&&!gov.king&&!((gov.apOwe||0)>0)?gov:k;
  const w=orderNeed(r);/* 급한 일이 없어도 조금 올릴 곳이 있으면 맡긴다 */for(const x of ['develop','commerce','train','patrol'])if(orderRoom(x,r)>=5)w[x]=Math.max(w[x],4);
  // 내 성향과 재주에 맞는 일을 더 자주 맡긴다
  for(const x in w)if(OD_BASE[x])w[x]*=clampN(orderEst(me,x,r)/OD_BASE[x][1],.4,1.8);if(offAPMax(me)<2)w.repair=0;
  let od=null;for(let t=0;t<7&&!od;t++){const tot=Object.values(w).reduce((a,b)=>a+b,0);if(tot<=0)return;let x=Math.random()*tot,kind='develop';for(const q in w){if(!w[q])continue;x-=w[q];if(x<=0){kind=q;break;}}od=orderMake(me,by,kind,r,G.turn+1);w[kind]=0;/* 돈이 없어 못 시키는 일이면 다른 일을 고른다 */}
  if(!od)return;G.order=od;G.orderGap=0;by.apOwe=(by.apOwe||0)+1;
  const m=`📜 ${by===k?'왕':'태수'} ${by.name}의 명령: ${orderAsk(od)}${od.uwhy?` — ${od.uwhy}`:''}`;logMsg(m,'event');(G.orderNews=G.orderNews||[]).push({kind:'new',msg:m,by:by.id,od});};
{const _rf=refillAP;refillAP=function(n){_rf.apply(this,arguments);for(const o of G.officers)if(o.apOwe&&o.nation===n){o.ap=Math.max(0,(o.ap||0)-o.apOwe);o.apOwe=0;}};}

// ---------- 화면: 명령의 결과 (완료 · 기한 초과 · 실패) ----------
const orderMeSnap=o=>({merit:o.merit||0,favor:G.favor==null?50:G.favor,fame:o.fame||0});
function orderResHTML(n,by){const d=n.d,od=d,n1=v=>Math.round(v*10)/10,num=v=>orderNum(od,v).replace('+',''),p=d.goal>0?d.done/d.goal*100:0,ok=n.kind==='done',r=R(d.rid);
  const st=ok?(d.late<0?`${-d.late}개월 일찍 완료`:d.late===0?'기한 안에 완료':`${d.late}개월 늦게 완료`):n.kind==='late'?'기한 초과':'실패',cl=ok?(d.late>0?'wait':'yes'):n.kind==='late'?'wait':'no';
  const row=(ic,nm,k,show)=>{const a=n1(d.b0[k]),b=n1(d.b1[k]),v=n1(b-a);return v?`<div class="or-g${v<0?' bad':''}">${uic(ic)}<span>${nm}</span><b>${v>0?'+':'−'}${Math.abs(v)}</b>${show?`<small>${a} → ${b}</small>`:''}</div>`:'';};
  const gs=row('odBonus','공적','merit',1)+row('affectionRed','신임','favor',1)+row('fame1','명성','fame',1)+(d.gold?`<div class="or-g">${cic('gold')}<span>금전</span><b>+${fmt(d.gold)}</b><small>${esc(r.displayName)} 창고</small></div>`:'');
  return `<div class="or ${cl}"><div class="or-top">${by?portraitHTML(by,60):''}<div class="or-h"><small>${by?`${/왕$/.test(by.name)?'':orderWho(by)+' '}${esc(by.name)}의 명령`:'받은 명령'}</small><div class="or-t">${uic(OD_ICON[d.kind])}<span>${esc(r.displayName)}</span> <span>${odWhat(od)}</span></div></div><span class="or-st">${st}</span></div>
    <div class="or-pr"><div><span>목표 <b>${num(d.goal)}</b></span><span>해낸 양 <b>${num(d.done)}</b></span><em>${Math.floor(p)}%</em></div><div class="or-bar"><i style="width:${clampN(p,0,100)}%"></i></div></div>
    ${gs?`<h4>${ok?'받은 보상':'잃은 것'}</h4><div class="or-gs">${gs}</div>`:''}
    ${d.bp?`<p class="or-n"><b>추가 달성 보너스 포함</b><br>공적 ${d.bp} · 신임 ${d.bf}${d.gold?` · 금전 ${fmt(d.gold)}`:''}</p>`:n.kind==='late'?`<p class="or-n">${OD_GRACE}개월 안에 마치면 공적이 조금 오릅니다.<br>그래도 못 마치면 실패로 처리됩니다.</p>`:ok&&d.late>0?'<p class="or-n">기한을 넘겨 공적이 적습니다.</p>':''}</div>`;}

// ---------- 화면: 받은 명령 ----------
const orderPayRows=od=>{const a=[];if(od.D>1)a.push(['1개월 만에 완료',orderPay(od,1)]);if(od.D>2)a.push([`${od.D-1}개월 만에 완료`,orderPay(od,od.D-1)]);a.push(['기한 내 완료',orderPay(od,od.D)],['1개월 지연',orderPay(od,od.D+1)],['2개월 지연',orderPay(od,od.D+2)]);return a;};
const orderPayHTML=od=>`<div class="od-pay">${orderPayRows(od).map(([l,p])=>`<span>${l} <b>+${p}</b></span>`).join('')}</div>`;
orderBar=function(){let b=$('order-bar');const od=G&&!G.over&&G.order&&(UI.screen==='strategy'||UI.screen==='region')?orderFix(G.order):null;if(!od){if(b)b.remove();return;}
  if(!b){b=document.createElement('div');b.id='order-bar';document.body.appendChild(b);b.onclick=()=>orderDialog();}
  const by=OFF(od.by),m=orderMonth(od),left=od.D-m,done=od.done>=od.goal;b.className=done?'done':left<=0?'late':'';
  b.innerHTML=`<b>📜 ${by?esc(by.name):''}의 명령</b> ${esc(R(od.rid).displayName)} ${odWhat(od)} ${orderNum(od,od.done)}/${od.key==='troops'?fmt(od.goal)+'명':od.goal} <span class="ob-bar"><i style="width:${Math.min(100,od.done/od.goal*100)}%"></i></span>${done?(()=>{const mm=(od.at==null?G.turn:od.at)-od.s+1,v=orderOver(od),bp=orderOverPay(od,mm),nx=mm<=od.D&&v.next;return `<span class="ob-ok">✓ 해냄 — 달이 바뀌면 공적 +${Math.round((orderPay(od,mm)+bp)*10)/10}</span>${bp?` <span class="ob-ov">🏅 추가 달성 ${Math.round(v.x*100)}%</span>`:''}${nx?`<span class="small">${orderNum(od,Math.max(.1,od.goal*(1+nx[0])-od.done)).replace('+','')} 더 올리면 보너스 공적 +${Math.round(nx[1]*100)}%${nx[3]?` · 금전 ${nx[3]}`:''}</span>`:''}`;})():`<span class="small">${odWait(od)?`맡긴 ${odWait(od)}회는 달 끝에 더함 · `:''}${left>0?`기한 ${left+1}개월 남음`:left===0?'이달이 기한':`${-left}개월 지남`} · 지금 마치면 공적 +${orderPay(od,Math.max(1,m))}</span>`}`;};
orderDialog=async function(){const od=orderFix(G.order);if(!od)return;const by=OFF(od.by),left=od.D-orderMonth(od),fin=od.done>=od.goal,here=meOf()&&meOf().location===od.rid,fresh=!fin&&!od.asked&&od.done<=0;
  const v=await ask(`📜 ${orderWho(by)}의 명령`,`${orderHero(od,by)}${orderProgHTML(od)}${orderPayHTML(od)}${orderOverHTML(od)}<p class="small muted">${esc(R(od.rid).displayName)}에서 내가 직접 한 일, 내가 인재에게 맡긴 일, 명을 내린 사람이 거든 일이 진행도에 들어갑니다. 방침이나 상시 임무로 저절로 하는 일은 들어가지 않습니다. 기한을 ${OD_GRACE}개월 넘게 초과하면 실패로 처리되어 공적과 신임이 떨어집니다.</p>`,
    [...(fin?[]:[{label:'받들지 않는다',value:'no'}]),...(fresh&&orderAlts(od).length?[{label:'🙏 다른 일을 건의',value:'alt'}]:[]),...(here&&(!fin||orderOver(od).next)?[{label:'시설로 가기',value:'go'}]:[]),{label:'닫기',value:0,cls:'primary'}]);
  if(v==='go'){const [p,c]=ORDER_PLACE[od.kind][0];await pickBack(p);orderMark();void c;}else if(v==='no'){if(!await orderRefuse(od))orderDialog();}else if(v==='alt'){const q=await orderAlt(od);if(q)await orderAccept({od:q,by:q.by});else orderDialog();}};
// 이달 맡겨 둔 일 가운데 이 명령에 들어갈 횟수 (달이 끝날 때 더해진다)
const odWait=od=>od&&od===G.order&&od.done<od.goal?(G.deleg||[]).filter(d=>d.region===od.rid&&(FUND_KINDS[od.kind]||[]).includes(d.key)).reduce((a,d)=>a+(d.n||1),0):0;
// 얼마나 했는지: 수치 · 퍼센트 · 남은 양 · 기한
function orderProgHTML(od){const p=od.goal>0?od.done/od.goal*100:0,pt=p>=100?Math.floor(p):Math.min(99,Math.floor(p)),fin=od.done>=od.goal,left=od.D-orderMonth(od),n=v=>orderNum(od,v).replace('+',''),mm=Math.max(1,fin?(od.at==null?G.turn:od.at)-od.s+1:orderMonth(od)),nx=fin&&mm<=od.D&&orderOver(od).next;
  return `<div class="od-now${fin?' fin':''}"><div class="od-now-t"><span>진행</span><b>${n(od.done)}</b><span>/ ${n(od.goal)}</span><em>${pt}%</em><span class="od-now-r">${fin?'목표 달성':`남은 목표 <b>${n(Math.max(od.key==='troops'?1:.1,od.goal-od.done))}</b>`}</span></div><div class="od-now-b"><i style="width:${clampN(p,0,100)}%"></i></div>
    <small>완료 기한 ${od.D}개월 · ${left>0?`${left+1}개월 남음`:left===0?'이달 마감':`${-left}개월 초과`} · 지금 마치면 공적 <b>+${Math.round((orderPay(od,mm)+orderOverPay(od,mm))*10)/10}</b>${nx?` · ${n(Math.max(.1,od.goal*(1+nx[0])-od.done))} 더 올리면 추가 보너스`:''}</small>${odWait(od)?`<small class="od-wait">인재에게 맡긴 ${odWait(od)}회는 달이 끝날 때 더해집니다.</small>`:''}</div>`;}
// 명령 창 맨 위: 무엇을 하라는 명령인지 크게 보인다
function orderHero(od,by){const r=R(od.rid),K=ORDER_KINDS[od.kind],rec=od.kind==='recruit',v=rec?(od.unit?r.troops[od.unit]||0:troopsSum(r.troops)):Math.round(od.kind==='repair'?wallEff(r):r[K.key]||0);
  return `<div class="od-hero">${by?portraitHTML(by,64):''}<div class="od-hero-b"><small>${by?`${orderWho(by)} ${esc(by.name)}`:''}</small><div class="od-hero-t">${uic(OD_ICON[od.kind])}<span>${esc(r.displayName)}</span> <span>${odWhat(od)}</span> <em>${orderNum(od,od.goal).replace('+','')}</em> <span>${od.unit?'징병':'증가'}</span></div>${od.uwhy?`<div class="od-uwhy">“${esc(od.uwhy)}.”</div>`:''}<small>지금 ${odWhat(od)} ${rec?fmt(v)+'명':v} · 수행 방법 · ${K.how}${od.unit?` (${UT[od.unit].name}으로 뽑은 수만 셈)`:''}</small></div></div>`;}
// 명령을 받을 때: 기한을 내가 약속하거나, 다른 일을 건의하거나, 받들지 않는다
async function orderAccept(n){let od=n.od,note=n.note||'';for(;;){const by=OFF(od.by);if(G.order!==od||od.at!=null)return;const std=od.std,ds=[...new Set([Math.max(1,std-1),std,std+2])],nm=d=>d<std?'단축 기한':d===std?'표준 기한':'여유 기한',alt=!od.asked&&orderAlts(od).length;
  const v=await ask(`📜 ${orderWho(by)}의 명령`,`${note?`<div class="od-note">${note}</div>`:''}${orderHero(od,by)}<p style="margin:10px 0 2px"><b>완료 기한을 고르면 명령을 받듭니다.</b> 일찍 마칠수록 공적이 많습니다.</p><p class="small muted" style="margin:0 0 6px">필요 행동력 약 ${Math.max(1,Math.round(od.work))} · 월 행동력 ${offAPMax(meOf())}</p><div class="od-pick">${ds.map(d=>{const q={...od,D:d};return `<div class="cmd"><h4>${nm(d)} · ${d}개월</h4>${orderPayHTML(q)}</div>`;}).join('')}</div>${orderOverHTML(od)}`,
    [{label:'받들지 않는다',value:'no',cls:'od-no'},...(alt?[{label:'🙏 다른 일을 건의',value:'alt',cls:'od-alt'}]:[]),...ds.map(d=>({label:`${d}개월`,value:d,cls:d===std?'primary':''}))]);
  if(v==='no'){if(await orderRefuse(od))return;note='';continue;}
  if(v==='alt'){const old=od,q=await orderAlt(od);if(q){note=`<b class="ok">${orderWho(by)}이 건의를 받아들였다.</b> 이제 이 일을 맡습니다.`.replace('태수이','태수가');od=q;}else note=old.asked?`<b class="no">${orderWho(by)}이 건의를 물리쳤다.</b> 처음 명령대로 하거나, 받들지 않을 수 있습니다.`.replace('태수이','태수가'):'';continue;}
  od.D=v||std;return;}}

// ---------- 다른 일을 건의 ----------
// 건의할 수 있는 일과 받아들여질 가능성: 그 일이 더 급할수록, 신임·친밀이 높을수록, 내가 잘하는 일일수록 잘 통한다
function orderAlts(od){const me=meOf(),r=R(od.rid),by=OFF(od.by);if(!me||!r||!by)return [];const need=orderNeed(r),fav=G.favor==null?50:G.favor,base=need[od.kind]||0;
  return Object.keys(ORDER_KINDS).filter(k=>k!==od.kind&&orderRoom(k,r)>=(k==='recruit'?100:3)&&offAPMax(me)>=apOfKind(k)).map(k=>{const fit=OD_BASE[k]?orderEst(me,k,r)/OD_BASE[k][1]:1;
    return {k,need:need[k]||0,p:clampN(.38+((need[k]||0)-base)/90+(by.king?(fav-50)/160:0)+bondOf(me,by)/260+clampN(fit-1,-.4,.6)*.2-(need[k]?0:.2)-(G.orderNo||0)*.08,.04,.95)};}).sort((a,b)=>b.p-a.p);}
const needWord=v=>v>=55?['매우 급함','#ff9a8a']:v>=30?['필요함','#ffd36b']:v>0?['조금 필요','#cfd6c4']:['급하지 않음','#8d96a0'];
async function orderAlt(od){const L=orderAlts(od),by=OFF(od.by),r=R(od.rid),me=meOf();if(!L.length)return null;const now=needWord(orderNeed(r)[od.kind]||0);
  const v=await ask('🙏 다른 일을 건의',`<p>${by?esc(by.name):''}에게 「${esc(orderAsk(od))}」 대신 할 일을 청합니다. <b>고을에 더 급한 일</b>일수록 잘 받아들입니다.</p><p class="small muted">지금 명령: ${ORDER_KINDS[od.kind].name} — <span style="color:${now[1]}">${now[0]}</span> · 물리치면 신임 −2 · 한 명령에 한 번만 건의할 수 있습니다</p>
    <div class="od-alts">${L.map(x=>{const w=needWord(x.need),K=ORDER_KINDS[x.k],val=x.k==='recruit'?fmt(troopsSum(r.troops))+'명':Math.round(x.k==='repair'?wallEff(r):r[K.key]||0);return `<div class="cmd">${uic(OD_ICON[x.k])}<div><b>${K.name}</b> <small class="muted">지금 ${val}</small><br><small style="color:${w[1]}">${w[0]}</small></div><b class="od-p">${Math.round(x.p*100)}%</b></div>`;}).join('')}</div>`,[{label:'그만두기',value:0},...L.map(x=>({label:ORDER_KINDS[x.k].name,value:x.k}))]);
  if(!v||G.order!==od)return null;const x=L.find(q=>q.k===v);od.asked=true;const q=Math.random()<x.p?orderMake(me,by,v,r,od.s):null;
  if(!q){G.favor=clampN((G.favor==null?50:G.favor)-2,0,100);logMsg(`🙏 ${cJo(by.name,'이','가')} ${ORDER_KINDS[v].name} 건의를 물리쳤다 (신임 −2). 처음 명령대로 하라고 한다.`,'event');refreshAll();return null;}
  q.asked=true;G.order=q;logMsg(`🙏 ${cJo(by.name,'이','가')} 건의를 받아들여 명령을 바꾸었다 — ${orderAsk(q)}.`,'big');refreshAll();return q;}
// ---------- 받들지 않기: 거듭할수록 벌이 무거워진다 (명령을 하나 해내면 잊힌다) ----------
function orderPenalty(od){const n=(G.orderNo||0)+1,by=OFF(od.by),me=meOf(),k=by&&!by.king?.6:1,rk=ranksOf(G.player),i=rk.findIndex(x=>x.id===me.rank);
  return {n,fav:Math.round((n===1?10:n===2?16:22)*k),merit:n===1?2:n===2?5:8,bond:n===1?8:12,rank:n>=2&&i>=0&&i<rk.length-1?rk[i+1]:null,gov:n>=3?G.regions.filter(r=>r.governor===me.id&&r.owner===G.player):[]};}
async function orderRefuse(od){const P=orderPenalty(od),by=OFF(od.by),me=meOf(),L=[`왕의 신임 <b>−${P.fav}</b> (지금 ${Math.round(G.favor==null?50:G.favor)})`,`공적 <b>−${P.merit}</b>`,`${by?esc(by.name):''}와 친밀 <b>−${P.bond}</b>`,...(P.rank?[`관등이 <b>${esc(P.rank.name)}</b>${wRo(P.rank.name).slice(P.rank.name.length)} 떨어짐`]:[]),...(P.gov.length?[`<b>${esc(P.gov[0].displayName)} 태수</b>에서 물러남`]:[])];
  const v=await ask('명령을 받들지 않기',`<p>${by?esc(by.name):''}의 명령 「${esc(orderAsk(od))}」을 물리칩니다.</p><div class="od-pen">${L.map(x=>`<div>${x}</div>`).join('')}</div><p class="small muted">${P.n>1?`연달아 ${P.n}번째라 벌이 무겁습니다. `:'거듭 물리칠수록 벌이 무거워집니다. '}명령을 하나 해내면 다시 가벼워집니다.</p>`,[{label:'그만두기',value:0},{label:'받들지 않는다',value:1,cls:'primary'}]);
  if(!v||G.order!==od)return false;G.order=null;G.orderNo=P.n;G.orderCool=G.turn+2;G.favor=clampN((G.favor==null?50:G.favor)-P.fav,0,100);me.merit=Math.max(0,(me.merit||0)-P.merit);if(by)addBond(me,by,-P.bond);if(P.rank)me.rank=P.rank.id;for(const r of P.gov)r.governor=null;
  const m=`📜 ${by?by.name:'윗사람'}의 명령을 받들지 않았다 — 신임 −${P.fav} · 공적 −${P.merit}${P.rank?` · ${wRo(P.rank.name)} 강등`:''}${P.gov.length?` · ${P.gov[0].displayName} 태수에서 물러남`:''}.`;logMsg(m,'war');toast(m,4500);refreshAll();return true;}

// ---------- 임무를 할 시설 안내: 시설 단추·명령·도시 그림에 노란 선 ----------
const ORDER_PLACE={develop:[['farm','개간']],commerce:[['shop','상업 진흥']],repair:[['wall','성벽 보수']],patrol:[['wall','순찰']],train:[['barracks','훈련']],relief:[['granary','구휼'],['temple','법회']],recruit:[['barracks','징병']]};
function orderSpots(){const od=G&&!G.over&&G.order;return od&&od.done<od.goal&&ORDER_PLACE[od.kind]&&UI.screen==='region'&&UI.region===od.rid&&!UI.visit?ORDER_PLACE[od.kind]:[];}
function orderMark(){const S=orderSpots(),ids=S.map(x=>x[0]);document.querySelectorAll('.od-mark').forEach(b=>b.classList.remove('od-mark'));if(!ids.length)return;
  const box=$('places');if(box){box.querySelectorAll('button[data-p]').forEach(b=>{if(ids.includes(b.dataset.p))b.classList.add('od-mark');});box.querySelectorAll('button[data-g]').forEach(b=>{const g=PLACE_GROUPS.find(x=>x.id===b.dataset.g);if(g&&g.id!=='all'&&g.ids&&g.ids.some(i=>ids.includes(i)))b.classList.add('od-mark');});}
  const c=S.find(x=>x[0]===UI.place);if(c)document.querySelectorAll('.cmd-chip').forEach(b=>{if((b.dataset.k||'').includes(c[1]))b.classList.add('od-mark');});}
// ---------- 명령 창 안의 임무 진행 막대 ----------
// 이 고을의 이 일에 걸린 임무: 내가 받은 것 먼저, 그다음 내가 준 것
function odHere(rid,pid,k){const hit=od=>od&&od.D!=null&&od.rid===rid&&(ORDER_PLACE[od.kind]||[]).some(x=>x[0]===pid&&(k.includes(x[1])||od.kind==='train'&&/^\S*\s*부대/.test(k)));
  const L=[];if(G.order&&hit(orderFix(G.order)))L.push(G.order);for(const od of G.orders||[])if(hit(od))L.push(od);if(typeof odSeats==='function')for(const {o} of odSeats()){const od=moOrderOf(o.id);if(od&&od.mp&&od.by===G.me&&hit(od))L.push(od);}return L;}
function odStripHTML(od,k){const o=od.to!==G.me&&OFF(od.to),r=R(od.rid),fin=od.done>=od.goal,p=od.goal>0?od.done/od.goal*100:0,n=v=>orderNum(od,v).replace('+',''),K=(FUND_KINDS[od.kind]||[])[0];let est=0,dg=false;
  const sel=$('off-'+K),w=sel&&OFF(+sel.value);if(w&&K!=='recruit'&&!/부대/.test(k)){est=Math.min(orderRoom(od.kind,r),orderEst(w,od.kind,r)*(FOCUS_MUL[focusOf(K,w.id)]||1));dg=!!delegMode(w.id);}
  const wt=odWait(od),left=od.D-orderMonth(od);
  return `<div class="od-strip${fin?' fin':''}"><div class="od-st"><b>📜 ${o?esc(o.name)+'의 임무':'내 임무'}</b><span>${odWhat(od)} <b>${n(od.done)}</b> / ${n(od.goal)}</span><em>${odPct(od)}%</em></div><div class="od-sb"><i style="width:${clampN(p,0,100)}%"></i>${est>0&&!fin?`<u style="width:${clampN(est/od.goal*100,0,100-clampN(p,0,100))}%"></u>`:''}</div>
    <small>${fin?'목표를 달성했습니다. 달이 바뀌면 보고됩니다':est>0?`${dg?'맡기면 달 끝에':'이번에 하면'} 약 +${Math.round(est*10)/10} → ${Math.min(999,Math.floor((od.done+est)/od.goal*100))}%`:`남은 목표 ${n(Math.max(od.key==='troops'?1:.1,od.goal-od.done))}`}${wt?` · 맡긴 ${wt}회는 달 끝에 더해짐`:''}${fin?'':` · ${left>0?`기한 ${left+1}개월 남음`:left===0?'이달이 기한':`${-left}개월 지남`}`}</small></div>`;}
function odStrip(){const pop=$('cmd-pop'),pid=UI.place,k=pid&&UI.openCmd&&UI.openCmd[pid];if(!pop)return;pop.querySelectorAll('.od-strip').forEach(x=>x.remove());if(!k||UI.visit||isWander()||G.over)return;const h=pop.querySelector('.cmd h4');if(!h)return;const L=odHere(UI.region,pid,k);if(L.length)h.insertAdjacentHTML('afterend',L.slice(0,3).map(od=>odStripHTML(od,k)).join(''));}
{const _cs=cmdPopShow;cmdPopShow=function(){const x=_cs.apply(this,arguments);try{odStrip();}catch(e){console.error(e);}return x;};const _dr=delegRefresh;delegRefresh=function(){const x=_dr.apply(this,arguments);try{odStrip();}catch(e){console.error(e);}return x;};}
{const _rr=renderRegion;renderRegion=function(){const x=_rr.apply(this,arguments);orderMark();return x;};}
{const _rp=renderPlace;renderPlace=function(){const x=_rp.apply(this,arguments);orderMark();return x;};}
{const _or=UI.openRegion;UI.openRegion=async function(id){const od=G.order;if(od&&od.rid===id&&od.done<od.goal&&ORDER_PLACE[od.kind]){const g=PLACE_GROUPS.find(x=>x.id!=='all'&&x.ids.includes(ORDER_PLACE[od.kind][0][0]));if(g&&UI.placeGroup!=='all')UI.placeGroup=g.id;}return _or.apply(this,arguments);};}

// ---------- 이 사람에게 알맞은 일인가 ----------
// 능력치·내정 특기·성향을 견준다. 등급: 2 잘 맞음 · 1 무난 · 0 서투름
const OD_STAT=k=>OD_BASE[k]?OD_BASE[k][0]:'cha',odSkills=(o,k)=>effSkills(o).filter(x=>SKILLS[x]&&SKILLS[x].kind==='civil'&&(SKILLS[x].cmd||[]).includes(k));
const odApt=(o,k)=>OD_BASE[k]?statFactor(ST(o,OD_STAT(k)))*cmdSkillMul(o,k)*bentMul(o,k):1;
function odGrade(o,k){if(!OD_BASE[k])return 1;const v=ST(o,OD_STAT(k)),sk=odSkills(o,k).length,b=bentMul(o,k),top=Math.max(...Object.keys(OD_BASE).map(x=>odApt(o,x))),a=odApt(o,k);if(sk&&v>=50||v>=74&&b>.95||a>=top-1e-6&&v>=66)return 2;return !sk&&(v<50||a<top*.86&&v<60)?0:1;}
const odCan=(o,k)=>orderRoom(k,R(o.location))>=odMin(k)&&offAPMax(o)>=apOfKind(k);
const odBest=o=>Object.keys(OD_BASE).filter(k=>odCan(o,k)).sort((a,b)=>odGrade(o,b)-odGrade(o,a)||odApt(o,b)-odApt(o,a))[0]||null;
const odCmp=k=>(a,b)=>odCan(b,k)-odCan(a,k)||odGrade(b,k)-odGrade(a,k)||odFit(b,k,R(b.location))-odFit(a,k,R(a.location));
const OD_GR=[['bad','적성 낮음'],['mid','적성 보통'],['good','적성 높음']];
function odFitHTML(o,k){const g=OD_GR[odGrade(o,k)],sk=odSkills(o,k).map(x=>SKILLS[x].name);return OD_BASE[k]?`<em class="od-gr ${g[0]}">${g[1]}</em> ${STAT_NAMES[OD_STAT(k)]} <b>${ST(o,OD_STAT(k))}</b>${sk.length?` · 특기 <b class="sk">${sk.join('·')}</b>`:''}`:'<em class="od-gr mid">적성 무관</em>';}
function odWarnHTML(o,k,attr){if(!OD_BASE[k]||odGrade(o,k)>0)return '';const b=odBest(o),ok=b&&b!==k&&odGrade(o,b)>odGrade(o,k);return `<span class="od-warn">⚠ 이 일은 그의 전문이 아닙니다. 다른 일을 시키는 것이 좋겠습니다.${ok?` <button type="button" class="small" ${attr}="${o.id}:${b}">${ORDER_KINDS[b].name}(으)로 바꾸기</button>`:''}</span>`.replace('농업(으)로','농업으로').replace('상업(으)로','상업으로').replace('성벽(으)로','성벽으로').replace('훈련(으)로','훈련으로').replace('치안(으)로','치안으로').replace('민심(으)로','민심으로');}
// 명령 창에서 초상화를 누르면 그 인물을 보고, 다시 이 창으로 돌아온다
function odFace(id){officerDetail(id);const b=document.querySelector('#modal-box .modal-btns');if(b&&MN.stack.length)b.insertAdjacentHTML('afterbegin','<button onclick="modalPrev()">◀ 임무 부여로 돌아가기</button>');}
const dutyTag=o=>moUser(o)?` <span class="as-dt mo-u" title="함께 하는 유저가 맡은 인물입니다. 명령을 전하면 그 사람의 화면에 뜹니다">👤 ${esc(mpNickOf(moSeat(o)))}</span>`:o.duty&&o.duty!=='auto'&&DUTIES[o.duty]?` <span class="as-dt" title="상시 임무 — 특별 임무가 끝나면 다시 이 일을 합니다">상시 ${DUTIES[o.duty].name}</span>`:'';
const odFaceBtn=(o,n)=>`<button type="button" class="od-face" data-oface="${o.id}" title="${esc(o.name)} — 누르면 어떤 인물인지 봅니다">${portraitHTML(o,n)}</button>`;
const odFaceBind=box=>box.querySelectorAll('[data-oface]').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();odFace(+b.dataset.oface);});

// ---------- 화면: 임무 부여 — 특별 임무, 한 사람에게 (창 머리와 탭은 assign.js) ----------
// 「임무 없는 인재만」: 상시 임무도 특별 임무도 맡지 않은 사람만 보인다 (세 화면이 함께 쓴다)
const odIdle=o=>(!o.duty||o.duty==='auto')&&!orderOf(o.id),odNone='<p class="small muted od-none">임무가 없는 인재가 없습니다. 모두 일을 맡고 있습니다. 「임무 없는 인재만」을 끄면 모두 보입니다.</p>';
const odUnHTML=L=>`<label class="small od-un${UI.od&&UI.od.un?' on':''}" title="상시 임무도 특별 임무도 맡지 않은 인재만 보입니다"><input type="checkbox" id="od-un"${UI.od&&UI.od.un?' checked':''}> 임무 없는 인재만 (${L.filter(odIdle).length}명)</label>`;
const odTownHTML=n=>`<b class="ev-town">📍 ${esc((R(myRegionId())||{}).displayName||'길 위')}</b> <small class="muted">인재 ${n}명</small>`,odOnly=()=>`내가 있는 고을의 인재에게만 임무를 줄 수 있습니다. ${isKing()?'다른 고을은 「고을 방침」으로 태수에게 맡기세요.':'관할 고을의 인재는 그곳 방침대로 스스로 일합니다.'}`;
function orderBoard(opt){if(!isBoss())return toast('왕이나 태수여야 임무를 부여할 수 있습니다');const me=meOf(),N=G.nations[G.player],U=UI.od=UI.od||{};Object.assign(U,opt||{});if(opt&&opt.kind&&!opt.mode){U.mode='many';U.mk=opt.kind;U.foc=null;U.sel={};U.mrid=opt.rid||null;}if(U.mode!=='one')return orderMulti();
  const all=officersOf(G.player).filter(o=>o.status==='active'&&o.id!==me.id&&!o.king&&canBoss(o)&&taskHere(o)&&o.location&&R(o.location).owner===G.player&&!o.travel&&!o.marching),free=all.filter(o=>!orderOf(o.id));U.rid=null;
  const L00=free.filter(o=>!U.rid||o.location===U.rid),L0=U.un?L00.filter(odIdle):L00,kinds=Object.keys(ORDER_KINDS),nCan=k=>L0.filter(o=>odCan(o,k)).length;if(!U.kind||!nCan(U.kind))U.kind=kinds.find(nCan)||null;
  const L=U.kind?L0.filter(o=>odCan(o,U.kind)).sort(odCmp(U.kind)):[];if(!L.some(o=>o.id===U.to))U.to=L[0]&&L[0].id;const o=L.length?OFF(U.to):null,r=o&&R(o.location);
  let form=(U.un&&free.length?`<div class="line od-bar">${odUnHTML(L00)}</div>`:'')+(U.un&&free.length?odNone:`<p class="small muted">현재 임무를 부여할 수 있는 인재가 없습니다. ${odOnly()}</p>`),od=null;
  if(o){const room=k=>orderRoom(k,r),k=U.kind,key=`${o.id}|${k}`;
    if(k){const est=orderEst(o,k,r),pm=est*offAPMax(o)*.95,step=k==='recruit'?50:1,mx=Math.max(step,Math.floor(Math.min(room(k),pm*6)/step)*step);if(U.key!==key){U.key=key;U.goal=Math.min(mx,Math.max(step,Math.round(pm*2/step)*step));U.D=null;}U.goal=clampN(U.goal,step,mx);
      const work=orderWork(o,k,U.goal,r),std=orderStd(o,work,.95);if(!U.D)U.D=Math.min(6,std);od={kind:k,key:ORDER_KINDS[k].key,rid:r.id,goal:U.goal,done:0,D:U.D,work,std,unit:k==='recruit'&&U.unit&&recruitTypes(G.player,r).includes(U.unit)?U.unit:null};
      form=`<h4>① 임무 선택</h4><div class="od-kinds">${kinds.map(x=>{const n=nCan(x),g=OD_BASE[x]?L0.filter(p=>odCan(p,x)&&odGrade(p,x)===2).length:0;return `<button class="${x===k?'on':''}" data-ok="${x}" ${n?'':'disabled'}>${uic(OD_ICON[x])} <b>${ORDER_KINDS[x].name}</b><small>${n?`${g?`적합 ${g}명`:`${n}명 가능`}`:'할 것 없음'}</small></button>`;}).join('')}</div>
        <div class="line od-bar"><h4 style="margin:0 6px 0 0">② 담당 인물 선택</h4><small class="muted">${ORDER_KINDS[k].name} 적성순 · 초상화를 누르면 인물 정보</small>${odUnHTML(L00)}</div>
        <div class="od-mlist od-pick">${L.map(x=>`<div class="od-m${x===o?' on':''}" data-oto="${x.id}">${odFaceBtn(x,34)}<span class="od-mn"><b>${esc(x.name)}</b> ${personaTag(x)}${dutyTag(x)}<small>${odFitHTML(x,k)}</small></span><span class="od-mx"><small>${k==='recruit'?`장정 ${fmt(orderRoom(k,R(x.location)))}명`:`월 +${(orderEst(x,k,R(x.location))*offAPMax(x)*.95).toFixed(0)}`}</small></span></div>`).join('')}</div>
        <div class="orow od-who">${odFaceBtn(o,46)}<div><b>${esc(o.name)}</b> ${personaTag(o)} ${bentTag(o)} <small class="muted">${esc(r.displayName)} · 월 행동력 ${offAPMax(o)}</small><div class="small muted">통${ST(o,'lead')} 무${ST(o,'war')} 지${ST(o,'int')} 정${ST(o,'pol')} 매${ST(o,'cha')} · 충성 ${Math.round(o.loyalty)} · 공적 ${Math.round(o.merit||0)}${k==='recruit'?'':` · 지금 ${ORDER_KINDS[k].name} ${Math.round(k==='repair'?wallEff(r):r[ORDER_KINDS[k].key]||0)}`}</div>${odWarnHTML(o,k,'data-ofix1')}</div></div>
        ${k==='recruit'?`<div class="line" style="gap:6px;align-items:center;margin-top:4px"><b class="small">병과</b><select id="od-unit"><option value="">맡은 인재가 고름</option>${recruitTypes(G.player,r).map(u=>`<option value="${u}"${U.unit===u?' selected':''}>${UT[u].name} — ${CLS_NAME[UT[u].cls]} · 100명 ${UT[u].cost}금</option>`).join('')}</select></div>`:''}<div class="slider-row"><span>목표</span><input type="range" id="od-goal" min="${step}" max="${mx}" step="${step}" value="${U.goal}"><b id="od-gv">${orderNum(od,U.goal)}</b></div>
        <div class="line" style="gap:4px;align-items:center;flex-wrap:wrap"><b class="small" style="margin-right:8px">기한</b>${[1,2,3,4,5,6].map(d=>`<button class="small${d===U.D?' primary':''}" data-od="${d}">${d}개월</button>`).join('')}</div>
        <p class="small">예상 소요 <b>${std}개월</b> (행동력 약 ${Math.max(1,Math.round(work))}) · ${U.D<std*.7?'<span style="color:#ff9a8a">무리한 기한 — 불만을 품습니다 (충성 −2)</span>':U.D<std?'<span style="color:#ffd36b">빠듯한 기한 — 늦을 수 있지만 공적이 큽니다</span>':U.D===std?'<span style="color:#9fd68a">표준 기한</span>':'<span class="muted">여유로운 기한 — 공적이 적습니다</span>'}</p>${orderPayHTML(od)}`;}
    else form='<p class="small muted">이 고을에는 부여할 임무가 없습니다.</p>';}
  else if(free.length&&!U.un)form='<p class="small muted">현재 부여할 임무가 없습니다.</p>';
  const now=(G.orders||[]).map(q=>{const x=OFF(q.to);if(!x)return '';const left=q.D-orderMonth(q);return `<div class="wd-m"><div>${portraitHTML(x,28)} <b>${esc(x.name)}</b> <small class="muted">${esc(orderText(q))} · ${left>0?`${left+1}개월 남음`:left===0?'이달이 기한':`${-left}개월 지남`}${(f=>f&&f.all?` · 임무비 ${fmt(Math.floor(f.g))}/${fmt(f.all)}`:'')(fundOf(q))}${q.why?` · <span class="red">${esc(q.why)}</span>`:''}</small><div class="od-prog"><i style="width:${Math.min(100,q.done/q.goal*100)}%"></i></div></div><div class="line"><small>${orderNum(q,q.done)}</small><button class="small" data-oc="${q.to}">해제</button></div></div>`;}).join('');
  modal(`${asHead('order')}${odTabs('one')}
    ${now?`<details class="od-given"${U.given?' open':''}><summary>진행 중인 특별 임무 ${G.orders.length}건</summary><div class="wd-list">${now}</div></details>`:''}${form}<div class="modal-btns fund-btns">${od?`<div id="od-fund">${fundPlanHTML(od)}</div>`:''}<span class="small muted" style="margin-right:auto;align-self:center">내 행동력 ${N.ap}/${offAPMax(me)}</span><button class="primary" id="od-go" ${!od||usesAP(G.player)&&N.ap<apOf('order')?'disabled':''}>📯 임무 부여 (행동력 ${apOf('order')})</button></div>`,box=>{const q=s=>box.querySelector(s),re=()=>orderBoard();asHeadBind(box);odTabBind(box);{const d=q('.od-given');if(d)d.ontoggle=()=>U.given=d.open;}
    odFaceBind(box);box.querySelectorAll('[data-oto]').forEach(b=>b.onclick=()=>{const l=q('.od-mlist'),t=l?l.scrollTop:0;U.to=+b.dataset.oto;re();const l2=document.querySelector('.od-pick');if(l2)l2.scrollTop=t;});box.querySelectorAll('[data-ofix1]').forEach(b=>b.onclick=()=>{const [id,k]=b.dataset.ofix1.split(':');U.to=+id;U.kind=k;re();});if(q('#od-unit'))q('#od-unit').onchange=e=>{U.unit=e.target.value;re();};
    box.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>{U.kind=b.dataset.ok;U.to=null;re();});box.querySelectorAll('[data-od]').forEach(b=>b.onclick=()=>{U.D=+b.dataset.od;re();});box.querySelectorAll('[data-oc]').forEach(b=>b.onclick=()=>orderCancel(+b.dataset.oc));
    if(q('#od-un'))q('#od-un').onchange=e=>{U.un=e.target.checked;U.to=null;re();};const g=q('#od-goal');if(g){g.oninput=()=>{const v=+g.value;q('#od-gv').textContent=orderNum(od,v);q('#od-fund').innerHTML=fundPlanHTML({...od,goal:v,work:orderWork(o,od.kind,v,r)});};g.onchange=()=>{U.goal=+g.value;U.D=null;re();};}
    q('#od-go').onclick=()=>{const res=orderGive(U.to,U.kind,U.goal,U.D,q('#od-unit')?q('#od-unit').value:'');toast(res.msg,4000);if(res.ok){logMsg(res.msg,'event');U.key=null;if(typeof sfx==='function')sfx('click');}refreshAll();orderBoard();};});}
{const _sh=show;show=function(){const r=_sh.apply(this,arguments);try{orderBar();}catch(e){}return r;};}// 싸움터에서는 명령 띠를 치운다

// ---------- 화면: 임무 부여 — 특별 임무, 여러 사람에게 (자동 편성 · 일괄 명령) ----------
// 할 일을 누르면 고른 사람 모두에게 그 일을, 줄마다의 목록으로는 그 사람만 바꾼다. 행동력은 OD_PER명마다 1
const OD_PER=5,odBatchAP=n=>Math.ceil(n/OD_PER)*apOf('order');
const OD_FOCUS={even:{name:'고르게',ic:'plEven',ks:['develop','commerce','repair','patrol','train','relief'],d:'고을마다 급한 일부터'},agri:{name:'농지 위주',ic:'plFarm',ks:['develop'],d:'개간을 먼저'},comm:{name:'상업 위주',ic:'marketGrowth',ks:['commerce'],d:'상업 진흥을 먼저'},
  order:{name:'치안·민심 위주',ic:'plOrder',ks:['patrol','relief'],d:'순찰과 구휼을 먼저'},defend:{name:'성벽·훈련 위주',ic:'plDefend',ks:['repair','train'],d:'국경 방비를 먼저'},army:{name:'징병 위주',ic:'plArmy',ks:['recruit','train'],d:'병사를 모으고 훈련'}};
const OD_SORT={fit:'적성순',ap:'행동력순',name:'이름순'};
const odTabs=m=>`<div class="od-tabs od-sub"><button class="${m==='many'?'on':''}" data-odm="many">👥 일괄 배정</button><button class="${m==='one'?'on':''}" data-odm="one">👤 개별 배정</button></div>`;
const odTabBind=box=>box.querySelectorAll('[data-odm]').forEach(b=>b.onclick=()=>orderBoard({mode:b.dataset.odm}));
const odMin=k=>k==='recruit'?100:2,odFit=(o,k,r)=>orderEst(o,k,r)/(OD_BASE[k]?OD_BASE[k][1]:300)*offAPMax(o);
const odFree=()=>officersOf(G.player).filter(o=>o.status==='active'&&o.id!==G.me&&!o.king&&canBoss(o)&&taskHere(o)&&o.location&&R(o.location).owner===G.player&&!o.travel&&!o.marching&&!moUser(o)&&!orderOf(o.id));
// 고른 사람마다의 목표: 한 달 일 × 기한. 같은 고을 같은 일이 겹치면 남은 몫을 나눈다
function odPlan(sel,D,cap){const G1={},out={};for(const id in sel){const o=OFF(+id),k=sel[id];if(!o||!k)continue;const r=R(o.location),ap=offAPMax(o),bad=ap<apOfKind(k)?'행동력이 모자람':'';const x={o,k,r,want:bad?0:Math.min(orderEst(o,k,r)*ap*.95*D,cap&&cap[id]||1e9),bad};out[id]=x;(G1[r.id+k]=G1[r.id+k]||[]).push(x);}
  for(const key in G1){const L=G1[key].filter(x=>!x.bad).sort((a,b)=>b.want-a.want);let room=orderRoom(L[0]?L[0].k:'develop',L[0]?L[0].r:R(1)),sum=L.reduce((a,x)=>a+x.want,0);for(const x of L){const st=x.k==='recruit'?50:1,v=Math.floor(Math.min(x.want,sum>room?x.want*room/sum:x.want)/st)*st;x.goal=v;if(v<odMin(x.k)){x.bad=orderRoom(x.k,x.r)<odMin(x.k)?'더 올릴 것이 없음':'나눌 몫이 너무 적음';x.goal=0;}}}
  for(const id in out){const x=out[id];if(x.bad)continue;x.od={to:x.o.id,kind:x.k,key:ORDER_KINDS[x.k].key,rid:x.r.id,goal:x.goal,done:0,D,work:orderWork(x.o,x.k,x.goal,x.r)};x.od.std=orderStd(x.o,x.od.work,.95);x.cost=fundCost(x.od);}return out;}
// 자동 편성: 고을마다 급한 일과 사람의 재주를 견주어 가장 알맞은 짝부터 맡긴다. 위주로 고른 일이 먼저, 남은 사람은 다른 급한 일
// 댈 수 있는 임무비: 그 고을 창고의 7할, 모자라면 도읍 창고의 3할에서 (fundSweep과 같다). 도읍 몫은 모든 고을이 나눠 쓴다
function odMoney(){const cap=capOf(G.player),own={};let pool=cap?Math.max(0,(cap.gold||0)*.3):0;const left=r=>own[r.id]==null?(own[r.id]=Math.max(0,(r.gold||0)*(r===cap?.6:.7))):own[r.id];
  return {room:r=>left(r)+(r===cap?0:pool),take(r,c){const a=Math.min(left(r),c),b=c-a;own[r.id]-=a;if(b<=0)return true;if(r===cap||pool<b)return false;pool-=b;return true;}};}
function odAuto(people,focus,D,max){const F=OD_FOCUS[focus]||OD_FOCUS.even,by={},got=[],money=odMoney();for(const o of people)(by[o.location]=by[o.location]||[]).push(o);
  for(const rid in by){const r=R(+rid),need=orderNeed(r),W={},rem={},P=by[rid].slice();
    for(const k in ORDER_KINDS){rem[k]=orderRoom(k,r);const m=F.ks.includes(k)&&rem[k]>=odMin(k);if(focus!=='even'){W[k]=m?200+(need[k]||0):k==='recruit'?0:(need[k]||0)*.5;}else W[k]=k==='recruit'?0:need[k]||0;}
    /* 이미 명령받은 사람의 몫은 뺀다 */for(const q of G.orders||[])if(q.rid===r.id)rem[q.kind]-=Math.max(0,q.goal-q.done);
    while(P.length){let b=null;for(const o of P)for(const k in W){if(!W[k]||rem[k]<odMin(k)||offAPMax(o)<apOfKind(k))continue;const full=Math.min(rem[k],orderEst(o,k,r)*offAPMax(o)*.95*D);let g=full;if(g<odMin(k))continue;const cost=g=>fundCost({kind:k,rid:r.id,goal:g,done:0,work:orderWork(o,k,g,r)}),have=money.room(r);let c=cost(g);
      /* 창고에 맞춰 목표를 줄인다. 너무 작아지면 다른 일을 */if(c>have){const st=k==='recruit'?50:1;g=Math.floor(g*have/c/st)*st;for(let i=0;i<4&&g>0&&(c=cost(g))>have;i++)g=Math.floor(g*.8/st)*st;if(g<Math.max(odMin(k),full*.15)||c>have)continue;}const v=W[k]*(.35+odFit(o,k,r)/2)*bentMul(o,k);if(!b||v>b.v)b={o,k,g,c,v,cut:g<full};}
      if(!b)break;got.push(b);P.splice(P.indexOf(b.o),1);rem[b.k]-=b.g;money.take(r,b.c);W[b.k]*=focus!=='even'&&F.ks.includes(b.k)?.8:.5;}}
  got.sort((a,b)=>b.v-a.v);const sel={},cap={};for(const x of got.slice(0,max)){sel[x.o.id]=x.k;if(x.cut)cap[x.o.id]=x.g;}return {sel,cap,cut:Math.max(0,got.length-max)};}
function orderBatch(sel,D,cap){const N=G.nations[G.player],L=Object.values(odPlan(sel,D,cap)).filter(x=>!x.bad),ap=odBatchAP(L.length);if(!L.length)return {ok:false,msg:'임무를 부여할 수 있는 인재가 없습니다'};if(usesAP(G.player)&&N.ap<ap)return {ok:false,msg:`행동력이 ${ap} 필요합니다`};
  const done=[],b=G.nations[G.player].ap;OD_BATCH=true;try{for(const x of L){const res=orderGive(x.o.id,x.k,x.goal,D,'');if(res.ok)done.push(x);}}finally{OD_BATCH=false;}if(!done.length)return {ok:false,msg:'임무를 부여하지 못했습니다'};if(usesAP(G.player))N.ap=Math.max(0,b-odBatchAP(done.length));
  const by={};for(const x of done)by[ORDER_KINDS[x.k].name]=(by[ORDER_KINDS[x.k].name]||0)+1;let f=0;for(const x of done){const q=fundOf(orderOf(x.o.id));if(q)f+=q.all;}
  return {ok:true,n:done.length,msg:`📯 ${done.length}명에게 특별 임무를 부여했다 — ${Object.entries(by).map(([k,n])=>`${k} ${n}명`).join(' · ')}, 기한 ${D}개월.${f?` 임무비 금전 ${fmt(f)}.`:''}`};}
function odCancelAll(){const n=(G.orders||[]).length;if(!n)return;sureAsk('특별 임무 전체 해제',`특별 임무 ${n}건을 모두 해제합니다. 지금까지의 성과는 유지되지만 공적은 지급되지 않습니다.`,()=>{G.orders=[];if(typeof fundSweep==='function')fundSweep();logMsg(`📯 특별 임무 ${n}건을 모두 해제했다.`);refreshAll();orderBoard();});}
function orderMulti(){const me=meOf(),N=G.nations[G.player],U=UI.od=UI.od||{},T=`${G.me}|${G.turn}|${G.player}`;if(U.mt!==T){U.mt=T;U.sel={};U.foc=null;}U.mD=U.mD||2;U.sort=U.sort||'fit';const kinds=Object.keys(ORDER_KINDS);
  const free=odFree(),ids=new Set(free.map(o=>o.id));for(const id in U.sel)if(!ids.has(+id))delete U.sel[id];U.mrid=null;
  const scope0=free.filter(o=>!U.mrid||o.location===U.mrid),scope=U.un?scope0.filter(odIdle):scope0;
  if(!U.mk||!kinds.includes(U.mk))U.mk='develop';const fitK=o=>U.sel[o.id]||U.mk,can=odCan;
  const by={fit:odCmp(U.mk),ap:(a,b)=>offAPMax(b)-offAPMax(a)||townSort(a,b),name:(a,b)=>a.name.localeCompare(b.name,'ko')}[U.sort]||(()=>0);
  const L=scope.slice().sort((a,b)=>(U.foc?!!U.sel[b.id]-!!U.sel[a.id]:0)||by(a,b)),maxN=()=>usesAP(G.player)?Math.floor(N.ap/apOf('order'))*OD_PER:99;
  const row=o=>{const r=R(o.location);return `<label class="od-m" data-om="${o.id}"><input type="checkbox"${U.sel[o.id]?' checked':''}>${odFaceBtn(o,34)}<span class="od-mn"><b>${esc(o.name)}</b> ${personaTag(o)}${dutyTag(o)}<small><span class="od-fit"></span></small></span><select data-ok1="${o.id}">${kinds.map(k=>`<option value="${k}"${can(o,k)?'':' disabled'}>${ORDER_KINDS[k].name}</option>`).join('')}</select><span class="od-mx"></span><span class="od-wl"></span></label>`;};
  /* 알맞은 순으로 볼 때는 등급마다 제목을 단다 */const grp=o=>U.foc&&U.sel[o.id]?'선택된 인재':!can(o,U.mk)?'현재 수행할 수 없는 인재':!OD_BASE[U.mk]?'적성과 무관한 임무':[`${ORDER_KINDS[U.mk].name} 적성이 낮은 인재`,`${ORDER_KINDS[U.mk].name} 적성이 보통인 인재`,`${ORDER_KINDS[U.mk].name} 적성이 높은 인재`][odGrade(o,U.mk)];
  const rows=()=>{if(U.sort!=='fit')return L.map(row).join('');let h='',g='';for(const o of L){const x=grp(o);if(x!==g){g=x;h+=`<div class="od-gh">${x} <small>${L.filter(p=>grp(p)===x).length}명</small></div>`;}h+=row(o);}return h;};
  const now=(G.orders||[]).map(q=>{const x=OFF(q.to);if(!x)return '';const left=q.D-orderMonth(q);return `<div class="wd-m"><div>${portraitHTML(x,28)} <b>${esc(x.name)}</b> <small class="muted">${esc(orderText(q))} · ${left>0?`${left+1}개월 남음`:left===0?'이달이 기한':`${-left}개월 지남`}${(f=>f&&f.all?` · 임무비 ${fmt(Math.floor(f.g))}/${fmt(f.all)}`:'')(fundOf(q))}${q.why?` · <span class="red">${esc(q.why)}</span>`:''}</small><div class="od-prog"><i style="width:${Math.min(100,q.done/q.goal*100)}%"></i></div></div><div class="line"><small>${orderNum(q,q.done)}</small><button class="small" data-oc="${q.to}">해제</button></div></div>`;}).join('');
  modal(`${asHead('order')}${odTabs('many')}
    ${now?`<details class="od-given"${U.given?' open':''}><summary>진행 중인 특별 임무 ${G.orders.length}건 <button class="small" id="od-ca">전체 해제</button></summary><div class="wd-list">${now}</div></details>`:''}
    ${free.length?`<h4>① 임무 선택 <small class="muted">선택한 임무의 적성이 높은 인재부터 표시됩니다</small></h4><div class="od-kb">${kinds.map(k=>`<button data-ok="${k}" class="${U.mk===k&&!U.foc?'on':''}">${uic(OD_ICON[k])} ${ORDER_KINDS[k].name}</button>`).join('')}</div>
    <details class="od-auto"${U.foc||U.aopen?' open':''}><summary>정책별 자동 배정 <small class="muted">고을 사정과 적성에 맞춰 인재와 임무를 자동으로 배정합니다</small></summary><div class="od-foc">${Object.entries(OD_FOCUS).map(([k,f])=>`<button data-of="${k}" class="${U.foc===k?'on':''}" title="${f.d}">${uic(f.ic)}<b>${f.name}</b><small>${f.d}</small></button>`).join('')}</div></details>
    <div class="line od-bar"><b class="small">기한</b>${[1,2,3,4,5,6].map(d=>`<button class="small${d===U.mD?' primary':''}" data-od="${d}">${d}개월</button>`).join('')}<small class="muted">기한에 따라 목표 수치가 증가합니다.</small></div>
    <h4>② 담당 인물 선택 <small class="muted">초상화를 누르면 인물 정보를 표시합니다</small></h4><div class="line od-bar">${odTownHTML(free.length)}<select id="om-sort">${Object.entries(OD_SORT).map(([k,v])=>`<option value="${k}"${U.sort===k?' selected':''}>${v}</option>`).join('')}</select>${odUnHTML(scope0)}<span class="od-sp"></span><button class="small" id="om-good">적합 인재 선택</button><button class="small" id="om-all">전체 선택</button><button class="small" id="om-none">선택 해제</button></div>
    <div class="od-mlist">${rows()||odNone}</div>`:`<p class="small muted">현재 임무를 부여할 수 있는 인재가 없습니다. ${odOnly()}</p>`}
    <div class="modal-btns fund-btns"><div id="om-fund"></div><span class="small" id="om-sum" style="margin-right:auto;align-self:center"></span><button class="primary" id="om-go">📯 임무 부여</button></div>`,box=>{const q=s=>box.querySelector(s),re=()=>{const l=q('.od-mlist'),t=l?l.scrollTop:0;orderMulti();const l2=document.querySelector('.od-mlist');if(l2)l2.scrollTop=t;};asHeadBind(box);odTabBind(box);
    const paint=()=>{const P=odPlan(U.sel,U.mD,U.cap),V=Object.values(P),ok=V.filter(x=>!x.bad),ap=odBatchAP(ok.length),cost=ok.reduce((a,x)=>a+x.cost,0),short=new Set();{const m=odMoney();for(const x of ok)if(!m.take(x.r,x.cost))short.add(x.o.id);}
      box.querySelectorAll('.od-m').forEach(el=>{const id=+el.dataset.om,o=OFF(id),x=P[id],s=el.querySelector('select'),m=el.querySelector('.od-mx');el.classList.toggle('on',!!x);s.hidden=!x;if(x)s.value=x.k;const k=x?x.k:U.mk;el.querySelector('.od-fit').innerHTML=odFitHTML(o,k);el.querySelector('.od-wl').innerHTML=x?odWarnHTML(o,k,'data-ofix'):'';
        m.innerHTML=x?x.bad?`<em class="no">${x.bad}</em>`:`<b>${orderNum(x.od,x.goal)}</b><small>${x.cost?`임무비 ${fmt(x.cost)}`:x.k==='relief'?'식량으로 수행':''}${short.has(id)?' <em class="no">창고 부족</em>':''}</small>`:can(o,U.mk)?`<small>${ORDER_KINDS[U.mk].name} 월 ${orderNum({key:ORDER_KINDS[U.mk].key},Math.round(orderEst(o,U.mk,R(o.location))*offAPMax(o)*.95))}</small>${(p=>p&&!p.bad&&p.cost?`<small class="muted">임무비 약 ${fmt(p.cost)}</small>`:'')(odPlan({[id]:U.mk},U.mD)[id])}`:`<small class="muted">${ORDER_KINDS[U.mk].name} 할 것 없음</small>`;});
      const over=usesAP(G.player)&&N.ap<ap,go=q('#om-go');q('#om-sum').innerHTML=`<b>${ok.length}명</b> · 행동력 <b class="${over?'red':''}">${ap}</b> <span class="muted">(${OD_PER}명마다 ${apOf('order')} · 남은 행동력 ${N.ap})</span>${V.length>ok.length?` · <span class="red">${V.length-ok.length}명은 수행할 임무가 없어 제외</span>`:''}`;
      q('#om-fund').innerHTML=ok.length?fundManyHTML(ok,cost,short.size):'';go.disabled=!ok.length||over;go.innerHTML=`📯 ${ok.length||''}${ok.length?'명에게 ':''}임무 부여`;};
    odFaceBind(box);{const l=q('.od-mlist');if(l)l.onclick=e=>{const b=e.target.closest('[data-ofix]');if(!b)return;e.preventDefault();const [id,k]=b.dataset.ofix.split(':');U.sel[+id]=k;if(U.cap)delete U.cap[id];paint();};}const au=q('.od-auto');if(au)au.ontoggle=()=>U.aopen=au.open;
    box.querySelectorAll('.od-m input').forEach(c=>c.onchange=()=>{const id=+c.closest('.od-m').dataset.om;if(U.cap)delete U.cap[id];if(c.checked)U.sel[id]=U.mk;else delete U.sel[id];paint();});
    box.querySelectorAll('[data-ok1]').forEach(s=>s.onchange=()=>{U.sel[+s.dataset.ok1]=s.value;if(U.cap)delete U.cap[+s.dataset.ok1];paint();});
    box.querySelectorAll('[data-of]').forEach(b=>b.onclick=()=>{U.foc=b.dataset.of;const res=odAuto(scope,U.foc,U.mD,Math.max(OD_PER,maxN()));U.sel=res.sel;U.cap=res.cap;const n=Object.keys(res.sel).length;if(OD_FOCUS[U.foc].ks.length===1)U.mk=OD_FOCUS[U.foc].ks[0];toast(n?`${OD_FOCUS[U.foc].name}로 ${n}명을 배정했습니다${res.cut?` (행동력 부족으로 ${res.cut}명 제외)`:''}`:'현재 배정할 임무가 없거나 창고가 비었습니다',3000);orderMulti();const l=document.querySelector('.od-mlist'),f=l&&l.querySelector('.od-m.on');if(f)l.scrollTop=0;});
    box.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>{U.mk=b.dataset.ok;U.foc=null;U.cap={};for(const id in U.sel)U.sel[id]=U.mk;re();});box.querySelectorAll('[data-od]').forEach(b=>b.onclick=()=>{U.mD=+b.dataset.od;/* 자동 편성이면 새 기한에 맞춰 다시 짠다 */if(U.foc){const res=odAuto(scope,U.foc,U.mD,Math.max(OD_PER,maxN()));U.sel=res.sel;U.cap=res.cap;}re();});
    box.querySelectorAll('[data-oc]').forEach(b=>b.onclick=()=>{U.given=true;orderCancel(+b.dataset.oc);});const dt=q('.od-given');if(dt)dt.ontoggle=()=>U.given=dt.open;if(q('#od-ca'))q('#od-ca').onclick=ev=>{ev.preventDefault();odCancelAll();};
    if(free.length){q('#om-sort').onchange=ev=>{U.sort=ev.target.value;re();};q('#od-un').onchange=ev=>{U.un=ev.target.checked;if(U.un)for(const id in U.sel)if(OFF(+id)&&!odIdle(OFF(+id)))delete U.sel[id];re();};
      q('#om-all').onclick=()=>{for(const o of L)if(!U.sel[o.id]&&can(o,U.mk))U.sel[o.id]=U.mk;re();};q('#om-good').onclick=()=>{U.sel={};U.foc=null;U.cap={};const g=L.filter(o=>can(o,U.mk)&&odGrade(o,U.mk)===2),n=usesAP(G.player)?Math.max(OD_PER,maxN()):99;for(const o of g.slice(0,n))U.sel[o.id]=U.mk;toast(g.length?`${ORDER_KINDS[U.mk].name} 적합 인재 ${Math.min(n,g.length)}명을 선택했습니다${g.length>n?` (행동력 부족으로 ${g.length-n}명 제외)`:''}`:`현재 ${ORDER_KINDS[U.mk].name} 적합 인재가 없습니다`,3000);re();};q('#om-none').onclick=()=>{U.sel={};U.foc=null;re();};}
    q('#om-go').onclick=async()=>{const bad=Object.values(odPlan(U.sel,U.mD,U.cap)).filter(x=>!x.bad&&!odGrade(x.o,x.k));/* 서투른 일을 맡긴 사람이 있으면 한 번 알린다 */
      if(bad.length){const fx=bad.filter(x=>{const b=odBest(x.o);return b&&b!==x.k&&odGrade(x.o,b)>0;}),v=await ask('적성이 낮은 임무',`<p>이 일은 그의 전문이 아닙니다. 다른 일을 시키는 것이 좋겠습니다.</p><div class="od-badl">${bad.map(x=>`<div>${portraitHTML(x.o,34)}<b>${esc(x.o.name)}</b> ${ORDER_KINDS[x.k].name}${fx.includes(x)?` → <b class="g">${ORDER_KINDS[odBest(x.o)].name}</b> 쪽이 더 적합`:''}</div>`).join('')}</div>`,[{label:'그만두기',value:0},{label:'그대로 부여',value:'go'},...(fx.length?[{label:'적합한 임무로 변경',value:'fix',cls:'primary'}]:[])]);
        if(!v)return;if(v==='fix'){for(const x of fx){U.sel[x.o.id]=odBest(x.o);if(U.cap)delete U.cap[x.o.id];}orderMulti();return;}}
      const res=orderBatch(U.sel,U.mD,U.cap);toast(res.msg,4500);if(res.ok){logMsg(res.msg,'event');U.sel={};U.foc=null;if(typeof sfx==='function')sfx('click');}refreshAll();orderMulti();};paint();});}

// 이 고을에서 내가 뽑아야 하는 병과 (징병 창에서 노란 표시)
function orderUnitAt(r){const od=G&&G.order;return od&&od.unit&&od.rid===r.id&&od.done<od.goal?od.unit:null;}
{const _oa=orderAccept;orderAccept=function(n){if(n&&n.od&&n.od.unit)UI.rcType=n.od.unit;return _oa.apply(this,arguments);};}// 명령받은 병과를 징병 창에서 먼저 고른다
