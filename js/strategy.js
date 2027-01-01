'use strict';
// ============================================================
//  국가 운영: 게임 상태, 월간 정산, 명령, 컴퓨터 국가, 저장
// ============================================================
let G=null;// 현재 게임 상태 (저장 파일에 그대로 들어간다)
const R=id=>G.regions[id-1];
const OFF=id=>G.officers.find(o=>o.id===id);
const regionsOf=n=>G.regions.filter(r=>r.owner===n);
const officersOf=n=>G.officers.filter(o=>o.nation===n&&o.status==='active');
const troopsSum=t=>Object.values(t||{}).reduce((a,b)=>a+b,0);
const nationTroops=n=>regionsOf(n).reduce((a,r)=>a+troopsSum(r.troops),0)+G.marches.filter(m=>m.nation===n).reduce((a,m)=>a+troopsSum(m.troops),0);
const rnd=(a,b)=>a+Math.random()*(b-a);
const rint=(a,b)=>Math.floor(rnd(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const clampN=(v,a,b)=>v<a?a:v>b?b:v;
const fmt=n=>Math.round(n).toLocaleString('ko-KR');
const isPlayer=n=>G&&n===G.player;
/* 함께 하기(mpsync.js): 달 계산을 「세계 한 번 + 참가자마다 한 번」으로 나눈다. 혼자 할 때는 모두 예전 그대로 한 번에 돈다.
   mstep(f)  세계와 참가자마다 f를 한 번씩 (그때그때 turnNations 등이 맡은 몫만 준다)
   sstep(f)  참가자마다 (내 일)            wstep(f)  세계 몫으로 한 번만
   isHuman(n) 사람이 맡은 나라인가          logTo(n,글,종류) 그 나라를 맡은 사람의 보고에
   inSeatOf(n,f) 그 나라를 맡은 사람의 자리에서 f                                             */
const MPX={on:false,pass:null};
const mstep=f=>MPX.on?mpPasses(f,true,true):f(),sstep=f=>MPX.on?mpPasses(f,false,true):f(),wstep=f=>MPX.on?mpPasses(f,true,false):f();
const mstepA=f=>MPX.on?mpPassesA(f):f();
const worldPass=()=>!MPX.pass||MPX.pass==='world',seatPass=()=>!MPX.pass||MPX.pass==='seat';
let AUTO_ME=0;/* 위임 중 방랑군 계산 (lab.js) */
const isHuman=n=>MPX.on?mpSeatOf(n)>=0:!AUTO_ME&&isPlayer(n);
const isMeAny=id=>MPX.on?mpSeatOfMe(id)>=0:id===G.me;
const inSeatOf=(n,f)=>MPX.on?(mpSeatOf(n)>=0?mpAsSeat(mpSeatOf(n),f):undefined):f();
const inSeatOfMe=(id,f)=>MPX.on?mpAsSeat(mpSeatOfMe(id),f):f();
// 달 중간에는 상대의 자리가 내 컴퓨터에 없으므로 쪽지로 보낸다
const seatSay=(i,f,s,k)=>{if(MPX.on&&mpAct()&&i>=0&&i!==MP.my)mpNote(i,s,k==='war'||k==='big');else f(()=>logMsg(s,k));};
const logTo=(n,s,k)=>{for(const x of new Set([].concat(n)))if(isHuman(x)){if(MPX.on)for(const i of mpSeatsOf(x))seatSay(i,g=>mpAsSeat(i,g),s,k);else seatSay(-1,g=>g(),s,k);}};
const turnNations=()=>!MPX.pass?NATION_IDS:MPX.pass==='world'?NATION_IDS.filter(n=>!isHuman(n)):mpCo()?[]:[G.player];/* 한 나라를 둘이 맡으면 나라 몫은 앞자리(왕)만 */
const turnOfficers=()=>!MPX.pass?G.officers:MPX.pass==='world'?G.officers.filter(o=>!isHuman(o.nation)&&!isMeAny(o.id)):G.officers.filter(o=>o.id===G.me||o.nation===G.player&&!mpCo()&&!isMeAny(o.id));
const turnRegions=()=>!MPX.pass?G.regions:MPX.pass==='world'?G.regions.filter(r=>!isHuman(r.owner)):mpCo()?[]:G.regions.filter(r=>r.owner===G.player);
const usesAP=n=>isPlayer(n)&&!G.aiPhase;// 위임·왕의 명령은 내 행동력을 쓰지 않는다

// ---------- 고을 창고 ----------
// 금전과 식량은 고을마다 따로 쌓인다. 나라의 금전·식량(N.gold, N.food)은 모든 고을 창고의 합이고,
// 쓰거나 받을 때는 '지금 일을 보는 고을'(G.spendAt) → 도읍 → 다른 고을 순서로 빼고 넣는다.
function capOf(n){const N=G.nations[n];const c=N&&N.capital&&R(N.capital);return c&&c.owner===n?c:regionsOf(n).sort((a,b)=>b.pop-a.pop)[0]||null;}
function storeAdjust(n,key,delta){
  if(!delta)return;const N=G.nations[n];const regs=regionsOf(n);
  if(!regs.length){N['_'+key]=(N['_'+key]||0)+delta;return;}
  const here=G.spendAt&&R(G.spendAt)&&R(G.spendAt).owner===n?R(G.spendAt):null,cap=capOf(n);
  if(delta>0){(here||cap)[key]=((here||cap)[key]||0)+delta;return;}
  let need=-delta;
  const order=[here,cap,...regs.slice().sort((a,b)=>(b[key]||0)-(a[key]||0))].filter((r,i,a)=>r&&a.indexOf(r)===i);
  for(const r of order){const take=Math.min(need,Math.max(0,r[key]||0));r[key]=(r[key]||0)-take;need-=take;if(need<=0)return;}
  cap[key]=(cap[key]||0)-need;// 모자라면 도읍 창고가 빚을 진다
}
function bindNation(n){const N=G.nations[n];
  for(const key of ['gold','food']){
    if(Object.prototype.hasOwnProperty.call(N,key)&&Object.getOwnPropertyDescriptor(N,key).value!=null){// 처음 만들 때·옛 저장: 나라 몫을 창고로 나눈다
      const v=N[key];delete N[key];N['_'+key]=0;const regs=regionsOf(n),cap=capOf(n),tot=regs.reduce((a,r)=>a+r.pop,0)||1;
      for(const r of regs)r[key]=(r[key]||0)+(r===cap?v*.5:v*.5*r.pop/tot);if(!regs.length)N['_'+key]=v;}
    // 플레이어 나라는 고을 일을 보는 동안(at) 그 고을 창고만 본다: 금전·식량은 고을마다 따로 관리하고, 모자라면 수송으로 보낸다
    Object.defineProperty(N,key,{configurable:true,enumerable:false,get(){const h=n===G.player&&G.spendAt&&R(G.spendAt);if(h&&h.owner===n)return Math.round(h[key]||0);return Math.round(regionsOf(n).reduce((a,r)=>a+(r[key]||0),0)+(N['_'+key]||0));},set(v){storeAdjust(n,key,v-this[key]);}});
  }}
function bindAll(){splitSave();for(const n in G.nations)bindNation(n);}
// 어떤 고을의 일로 돈·곡식을 쓰는 동안 (그 고을 창고부터 쓴다)
// 창고가 모자랄 때의 안내 (고을 일을 보는 중이면 그 고을 이름으로)
const lackMsg=k=>{const h=G.spendAt&&R(G.spendAt);const w=k==='gold'?'금전':'식량';return h&&h.owner===G.player?`${h.displayName} 창고에 ${w}이 부족합니다 (다른 고을에서 수송으로 보내세요)`:`${w}이 부족합니다`;};
const storeOf=(r,k)=>Math.round((r&&r[k])||0);
function at(regionId,fn){const prev=G.spendAt;G.spendAt=regionId;try{return fn();}finally{G.spendAt=prev;}}
const foodNet=r=>Math.round(regionHarvest(r)*(1+(r.harvestMod||0))*harvestShare(G.month)+herdFood(r)-(popFood(r)+eatOf(r)*horseUpMul(r))*coldMul(r));// 이달 식량 수지 (monthly와 같은 식)
const popFood=r=>r.pop*.004;// 백성도 먹는다 (한 달)
const DIF=()=>DIFFICULTY[G.difficulty]||DIFFICULTY.normal;

/* 성별: 한 사람의 이름·그림·성별을 맞춘다.
   - 가상 인물은 넷에 하나꼴로 여자(FEM_RATE). 역사 인물과 새로 서는 왕은 남자, 딸이 왕위를 이으면 여왕
   - 인물.fem = true/false. 옛 저장의 가상 인물은 여자 그림을 쓰던 사람이 여자가 된다 */
const FEM_RATE=.27,FEM_SPR=new Set(['155','156','159','160','163','164']),SX={next:null};
const isFemSpr=s=>FEM_SPR.has(String(s));
const isF=o=>!!o&&(o.fem!=null?!!o.fem:!o.famous&&!o.king&&isFemSpr(o.sprite));
const FEM_GIVEN={kr:{a:['소','연','미','선','수','아','은','초','월','난','설','가','혜','단','보','채','서','예'],b:['화','희','란','랑','연','아','영','월','주','옥','비','진','명','설','령']},
  han:{a:['옥','월','청','완','향','소','혜','운','설','문','추','경'],b:['희','란','영','연','지','화','아','정','군','랑']},
  khitan:{a:['소','월','야','탑','아','관음','도'],b:['연','리','란','나','화','노','근']},mohe:{a:['홍','라','소','아','달','설','오'],b:['라','녀','란','희','단','진','미']},
  wa:{a:['아사','하나','사치','도요','미야','유키','치카','누카','아야'],b:['히메','코','메','노히메']}};
function femGiven(n){const S=nameStyleOf(n),k=S.kr?'kr':Object.keys(NAME_STYLES).find(k=>NAME_STYLES[k]===S.st),g=FEM_GIVEN[k==='xianbei'?'han':k]||FEM_GIVEN.kr;let a=pick(g.a),b=pick(g.b);for(let i=0;i<5&&a===b;i++)b=pick(g.b);return a+b;}
function maleGiven(n){const S=nameStyleOf(n);if(S.kr){const p=NAME_PARTS[S.kr];return pick(p.a)+pick(p.b);}const p=S.st;return p.single&&Math.random()<p.single?pick(p.b):pick(p.a)+pick(p.b)+(p.c?pick(p.c):'');}
const nameSep=n=>{const S=nameStyleOf(n);return S.st&&S.st.sep||'';};
const femName=n=>pickSur(n)+nameSep(n)+femGiven(n);
// 짝의 이름: 남자의 아내는 「김씨」, 여자의 남편은 성과 이름
const mateName=(o,sur)=>isF(o)?sur+nameSep(o.nation)+maleGiven(o.nation):sur+'씨';
function makeName(nation,used,sex){/* 나라마다 어울리는 이름 (data.js genName). sex: true 여자 · false 남자 · 없으면 무작위 */
  const f=sex!=null?sex:Math.random()<FEM_RATE,g=f?femName:genName;let nm=null;for(let i=0;i<50&&!nm;i++){const n=g(nation);if(!used.has(n)){used.add(n);nm=n;}}
  if(!nm)nm=g(nation)+'2';SX.next={name:nm,f};return nm;
}
function rollStats(role){
  const r=(a,b)=>rint(a,b);
  return role==='장군'?{lead:r(55,88),war:r(55,92),int:r(28,70),pol:r(20,62),cha:r(38,80)}
    :{lead:r(38,70),war:r(18,52),int:r(66,94),pol:r(55,90),cha:r(48,86)};
}
function spriteFor(nation,role,f){if(f==null)f=SX.next?SX.next.f:false;SX.next=null;
  const b=baseOf(nation),n=NATIONS[b].tint?'백제':b,by=r=>(SPRITE_POOL[n+'_'+r]||[]).filter(id=>isFemSpr(id)===!!f);
  let pool=by(role);if(!pool.length)pool=by('장군');if(!pool.length)pool=SPRITE_POOL[n+'_장군'];
  return pick(pool);
}
function newOfficer(nation,o){
  const hint=SX.next&&SX.next.name===o.name?SX.next.f:null;SX.next=null;const fem=o.fem!=null?!!o.fem:o.king||o.role==='왕'||o.famous?false:o.sprite!=null?isFemSpr(o.sprite):!!hint;
  if(hint&&!fem)o={...o,name:genName(nation)};if(o.sprite!=null&&isFemSpr(o.sprite)!==fem)o={...o,sprite:null};
  const id=++G.seq;
  const off={id,nation,name:o.name,role:o.role||'장군',sprite:o.sprite||spriteFor(nation,o.role||'장군',fem),fem,stats:o.stats||rollStats(o.role||'장군'),
    age:o.age||rint(20,58),loyalty:o.loyalty||rint(70,95),location:o.location||null,status:o.status||'active',injured:0,busy:false,
    famous:!!o.famous,king:!!o.king,exp:0};
  G.officers.push(off);return off;
}
function splitTroops(nation,total){
  const mix=mixOf(nation),t={};let left=total;const keys=Object.keys(mix);
  keys.forEach((k,i)=>{const n=i===keys.length-1?left:Math.round(total*mix[k]/10)*10;t[k]=Math.max(0,n);left-=n;});
  if(t[keys[0]]<0)t[keys[0]]=0;return t;
}

// ---------- 새 게임 ----------
// 지난 판에 생긴 나라를 지운다 / 저장에서 되살린다
// 본디 있는 나라 목록을 기억해 둔다: 새로 선 나라가 탐라 같은 본디 이름을 이어 쓰면, 그 판이 끝난 뒤 본디 나라까지 지워져 새 게임이 시작되지 않았다
let NATION_BASE=null;
function resetDynamicNations(){if(!NATION_BASE)NATION_BASE=NATION_IDS.filter(n=>NATIONS[n]&&!NATIONS[n].dynamic&&!NATIONS[n].simOnly).map(n=>[n,{...NATIONS[n]}]);
  for(const n of Object.keys(NATIONS))if(NATIONS[n]&&NATIONS[n].dynamic)delete NATIONS[n];for(const [n,d] of NATION_BASE)NATIONS[n]={...d};NATION_IDS.splice(0,NATION_IDS.length,...NATION_BASE.map(x=>x[0]));}
function restoreDynamicNations(){for(let i=NATION_IDS.length-1;i>=0;i--)if(NATION_IDS.indexOf(NATION_IDS[i])!==i)NATION_IDS.splice(i,1);for(const [n,d] of Object.entries(G.customNations||{})){NATIONS[n]=d;if(!NATION_IDS.includes(n))NATION_IDS.push(n);}}
// 새 게임은 씨앗(opt.seed)으로 굴린다: 새 게임 화면에서 미리 만든 인재 명단과 실제로 시작한 게임의 인물이 같다
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function newGame(opt){const R0=Math.random;if(opt.seed)Math.random=mulberry32(opt.seed);try{_newGame(opt);}finally{Math.random=R0;}}
function _newGame(opt){
  resetDynamicNations();
  const sc=SCENARIOS.find(s=>s.id===opt.scenario)||SCENARIOS[0];
  G={ver:1,scenario:sc.id,year:sc.year,month:sc.month||1,player:opt.nation,difficulty:opt.difficulty||'normal',seq:0,
    nations:{},regions:[],officers:[],marches:[],convoys:[],log:[],captives:[],turn:0,ronin:[],over:null};
  const used=new Set();
  // 그 시대에만 있는 나라 (낙랑·마한·후연·당 …)
  for(const [n,d] of Object.entries(sc.extra||{})){NATIONS[n]={color:d.color,dark:d.dark||'#3b3b33',tint:['백제',d.hue||'hue-rotate(90deg)'],desc:d.desc,dynamic:true,base:d.base||LATE_BASE[n]||undefined,scene:(b=>NATIONS[b]&&NATIONS[b].scene||undefined)(LATE_BASE[d.base]||d.base||LATE_BASE[n])};if(!NATION_IDS.includes(n))NATION_IDS.push(n);(G.customNations=G.customNations||{})[n]=NATIONS[n];}
  for(const n of NATION_IDS){
    const [gold,food]=(sc.res&&sc.res[n])||(sc.extra&&sc.extra[n]&&sc.extra[n].res)||START_RES[n]||[800,4000];const mul=n===opt.nation?DIF().res:1;
    /*tech*/G.nations[n]={tech:techStart(sc.year,n),id:n,gold:Math.round(gold*mul),food:Math.round(food*mul),tax:1,ap:0,alive:true,relations:{},treaties:{},capital:sc.capitals[n]||null,ruler:null,aggro:sc.extra&&sc.extra[n]?sc.extra[n].aggro:MAJORS.includes(n)?1:n==='중립'?0:.35};
  }
  for(const a of NATION_IDS)for(const b of NATION_IDS)if(a!==b)G.nations[a].relations[b]=a==='중립'||b==='중립'?0:-10;
  for(const [a,b] of sc.alliances){G.nations[a].treaties[b]={type:'동맹',until:9999};G.nations[b].treaties[a]={type:'동맹',until:9999};G.nations[a].relations[b]=G.nations[b].relations[a]=55;}
  // 고을
  for(const d of MAP_DEF.regions){
    const owner=sc.owners[d.id]||d.owner,node=NODE_INFO[d.nodeType],ter=TERRAIN_INFO[d.terrain];
    const minor=!MAJORS.includes(baseOf(owner)),hab=habOf(d);
    const wm=wideMul(d,owner),pop=Math.max(3000,Math.round(node.pop*hab*wideMul(d,owner,'pop')*rnd(.85,1.15)*(minor?.85:1)/100)*100);
    const xm=sc.extra&&sc.extra[owner]&&sc.extra[owner].troopMul||1;
    const troops=Math.round(node.troops*(xm>1?1:.4+.6*hab)*wm*rnd(.85,1.15)*(minor&&xm===1?minorMen(owner):1)*xm*(owner==='중립'?.8:1)/10)*10;
    G.regions.push({id:d.id,owner,originalName:sc.towns&&sc.towns[d.id]||d.originalName,displayName:sc.towns&&sc.towns[d.id]||d.displayName,terrain:d.terrain,economy:d.economy,military:d.military,nodeType:d.nodeType,
      pop,agri:Math.round(ter.agri*rnd(.85,1.1)),comm:Math.round(ter.comm*rnd(.85,1.1)),wall:Math.round(node.wall*rnd(.9,1.05)),maxWall:100,
      loyalty:rint(58,74),order:rint(55,75),train:rint(40,60),troops:splitTroops(owner,troops),damage:0,governor:null,modernName:d.modernName||null,gear:{}});
    // 처음 병기·배: 큰 성에는 연노, 나루에는 순찰선, 백제는 배가 많다
    const r=G.regions[G.regions.length-1],g=r.gear,major=MAJORS.includes(baseOf(owner));
    if(['왕도','성곽도시'].includes(d.nodeType))g.ballista=major?2:1;if(['왕도','성곽도시'].includes(d.nodeType)&&techLv(owner,'t_hwacha'))g.hwacha=1;
    if(hasPort(r)){g.patrol=1;if(major)g.small=1;if(owner==='백제'){g.mid=1;g.transport=1;}}
    if(d.nodeType==='항구나루')g.transport=(g.transport||0)+1;
  }
  // 가상 시나리오: 나라 병력을 직접 정했으면 고을마다 같은 비율로 맞춘다
  for(const [n,men] of Object.entries(sc.men||{})){const L=G.regions.filter(r=>r.owner===n);let left=men,sum=L.reduce((a,r)=>a+troopsSum(r.troops),0);for(const r of L){const c=troopsSum(r.troops),t=sum>0?Math.round(left*c/sum/10)*10:0;r.troops=splitTroops(n,t);left-=t;sum-=c;}}
  wideFolk(sc);
  // 인물: 왕, 이름난 인물, 가상 장수·책사
  for(const n of NATION_IDS){
    if(!regionsOf(n).length){G.nations[n].alive=false;continue;}
    const rule=sc.rulers[n]||{name:n+' 왕',stats:{lead:55,war:55,int:55,pol:55,cha:55}};if(!G.nations[n].capital)G.nations[n].capital=regionsOf(n)[0].id;const cap=G.nations[n].capital;
    const kn=n===opt.nation&&opt.kingName?opt.kingName:rule.name;
    const ks=NATIONS[n].tint?spriteFor(n,'장군'):{'고구려':'29','백제':'32','신라':'35'}[n];
    const king=newOfficer(n,{name:kn,historicalName:rule.name,role:'왕',sprite:rule.sprite||ks,stats:{...rule.stats},age:rule.age||rint(38,52),loyalty:100,location:cap,king:true,...(rule.fem?{fem:true}:{})});
    king.historicalName=rule.name;G.nations[n].ruler=king.id;used.add(rule.name);
    const FL=sc.famous[n]||[],seats=officerSeats(n,cap);let kc=0,kg=0;
    for(const f of FL){used.add(f.name);const own=f.location&&R(f.location)&&R(f.location).owner===n;/* 이름난 책사 넷(넓은 나라는 둘)·장수 둘은 도읍에, 나머지는 사람이 적은 국경·큰 고을부터 (동방군웅은 정한 대로) */const atCap=sc.id==='custom'||(f.role==='책사'?kc++<(seats.n>=7?2:4):kg++<2);const fo=newOfficer(n,{...f,famous:true,location:own?f.location:atCap?cap:seats.next()});
      /* 동방군웅에서 태수로 정한 인물은 그 고을 태수로, 일반으로 정한 인물은 처음에 태수가 되지 않는다 */if(f.gov){const gr=R(fo.location);if(gr)gr.governor=fo.id;}if(f.noGov)fo.noGovStart=true;if(f.dis)fo.dis=f.dis;delete fo.gov;delete fo.noGov;}
    const count=sc.virt&&sc.virt[n]!=null?sc.virt[n]:baseOfficerCount(baseOf(n),regionsOf(n).length,FL.length);
    // 도읍에 둘은 있게, 나머지는 사람이 적은 곳(국경과 큰 고을부터)에 한 사람씩
    for(let i=0;i<count;i++){const role=i%3===2?'책사':'장군';const loc=i+kc+kg<2?cap:seats.next();/* 여성 인재가 아무도 없으면 마지막 한 사람은 여성으로 */const fem=i===count-1&&count>=4&&!G.officers.some(o=>o.nation===n&&isF(o));newOfficer(n,{name:fem?makeName(n,used,true):makeName(n,used),role,location:loc,...(fem?{fem:true}:{})});}
  }
  // 내 인물: 왕이면 왕, 장수·책사면 새 인물로 국경의 큰 고을에서 출사
  if(opt.seed)Math.random=mulberry32(opt.seed+7);// 내 인물을 만드는 방식이 달라도 나머지 인물은 같게
  G.role=opt.role||'king';const mySelf=n=>{const sx=opt.sex==='f'?true:opt.sex==='m'?false:opt.myName?false:undefined,name=opt.myName||makeName(n,used,sx),f=sx!=null?sx:SX.next.f;SX.next=null;return {name,fem:f};};// 내 인물의 성별 (새 게임 화면에서 고름)
  // 명단에서 고른 이름난 인물로 하기 (역할은 그 인물을 따른다)
  const asP=opt.playAs&&G.officers.find(o=>o.nation===G.player&&o.status==='active'&&(o.historicalName||o.name)===opt.playAs);
  if(asP)G.role=asP.king?'king':asP.role==='책사'?'strategist':'general';
  if(asP&&!asP.king){G.me=asP.id;asP.loyalty=100;delete asP.dis;}
  else if(G.role==='king')G.me=G.nations[G.player].ruler;
  else if(G.role==='wander'){// 방랑군으로 시작: 고른 나라 땅 변두리에서 작은 무리를 이끈다
    const home=G.player,hr=regionsOf(home),cap0=G.nations[home].capital;
    const edge=hr.filter(r=>r.id!==cap0&&neighborsOf(r.id).some(id=>R(id).owner!==home));const startR=opt.startRegion&&R(opt.startRegion)?R(opt.startRegion):pick(edge.length?edge:hr.length?hr:G.regions);// 새 게임 화면에서 고른 고을
    const st=rollStats('장군');for(const k in st)st[k]=Math.min(96,st[k]+8);
    const me=newOfficer(home,{...mySelf(home),role:'장군',stats:st,age:rint(20,28),loyalty:100,location:startR.id});me.fresh=true;G.me=me.id;
    const wn=makeWanderNation(me),WN=G.nations[wn];WN._gold=500;WN._food=2000;WN.band=bandMix(300);me.fame=5;
    newOfficer(wn,{name:makeName(home,used),role:'책사',location:startR.id,loyalty:90}).fresh=true;
    G.origin=home;G.player=wn;}
  else{const role=G.role==='general'?'장군':'책사';const regs=regionsOf(G.player).filter(r=>r.id!==G.nations[G.player].capital&&neighborsOf(r.id).some(id=>R(id).owner!==G.player)).sort((a,b)=>troopsSum(b.troops)-troopsSum(a.troops));
    const st=rollStats(role);for(const k in st)st[k]=Math.min(96,st[k]+6);
    const me=newOfficer(G.player,{...mySelf(G.player),role,stats:st,age:rint(22,30),loyalty:100,location:(regs[0]||capOf(G.player)).id});me.fresh=true;G.me=me.id;}
  // 새 게임 화면에서 직접 정한 능력치·특기 (새 인물 또는 고친 가상 인물)
  {const c=opt.custom,pn=asP?(asP.historicalName||asP.name):null,me=G.officers.find(o=>o.id===G.me);
    if(c&&c.on&&(c.for||null)===pn&&me){me.stats={...c.stats};me.skills=(c.skills||[]).slice();if(c.age)me.age=c.age;me.custom=true;
      /* 성별·이름·성격·초상화 */if(c.fem!=null&&!!c.fem!==isF(me)){me.fem=!!c.fem;me.sprite=spriteFor(G.origin||G.player,me.role==='왕'?'장군':me.role,me.fem);if(!me.king&&c.for&&!c.name)me.name=makeName(G.player,used,me.fem);}
      if(c.for&&c.name&&c.name!==me.name&&!G.officers.some(o=>o!==me&&o.name===c.name)){me.name=c.name;used.add(c.name);}if(c.persona)me.persona=c.persona;if(c.face)me.face={...c.face};}}
  // 왕도의 태수는 왕, 나머지는 있는 사람
  if(opt.seed)Math.random=mulberry32(opt.seed+13);
  for(const o of G.officers){const r=R(o.location);if(r&&!r.governor&&o.status==='active'&&o.nation===r.owner&&!o.noGovStart&&(autoGovOK(o,r)||opt.playAs))r.governor=o.id;delete o.noGovStart;}// 고른 역사 인물이 원래 태수면 그대로 (새로 만든 인물은 저절로 태수가 되지 않음)
  // 동방군웅에 놓은 방랑군: 땅 없는 무리로 시작한다 (컴퓨터가 이끈다)
  if(typeof makeWanderNation==='function')for(const w of (sc.wanders||[])){const L=w.lead;if(!L||used.has(L.name)||!R(w.loc))continue;used.add(L.name);const tmp=NATION_IDS.find(x=>G.nations[x]&&G.nations[x].alive)||G.player;const me=newOfficer(tmp,{...L,famous:true,location:w.loc,loyalty:100});const wn=makeWanderNation(me),WN=G.nations[wn];WN._gold=Math.round(300+w.men*.4);WN._food=Math.round(1500+w.men*5);WN.band=bandMix(w.men);WN.bandTrain=40;for(const f of w.fol||[]){if(used.has(f.name))continue;used.add(f.name);newOfficer(wn,{...f,famous:true,location:w.loc,loyalty:85});}
    if(opt.wb&&opt.wb===L.name){G.origin=G.player;G.player=wn;G.me=me.id;G.role='wander';me.fame=Math.max(me.fame||0,5);}}
  // 재야 인물 (주막에서 찾을 수 있음)
  for(let i=0;i<20;i++){const reg=pick(G.regions);const base=reg.owner==='중립'||reg.owner==='탐라'?homeKin(null,'백제'):homeKin(reg.owner,'신라');
    const role=Math.random()<.4?'책사':'장군';G.ronin.push({name:makeName(roninNameNation(reg,base),used),role,base,location:reg.id,stats:rollStats(role),age:rint(17,50),sprite:spriteFor(base,role)});}
  bindAll();
  for(const n in G.nations){const N=G.nations[n];if(n!=='중립'&&N.alive&&!N.wander&&regionsOf(n).length)N.seat0=officersOf(n).length;}// 처음부터 데리고 있던 인재에게는 관리비를 물리지 않는다
  // 첫 가을걷이까지 버틸 만큼 (9달치) 창고를 채워 둔다
  for(const r of G.regions)r.food=Math.round(Math.max(r.food||0,(popFood(r)+eatOf(r))*9));
  // 550년 고구려는 안으로 귀족 다툼, 밖으로 돌궐의 압박에 시달렸다 — 남쪽으로 덜 나선다
  for(const [n,v] of Object.entries(sc.aggro||{}))if(G.nations[n])G.nations[n].aggro=v;
  initOfficerRanks();initFamilies();initItems();G.intel={};G.pending=[];G.newCaptives=[];
  refillAP(G.player);
  for(const o of G.officers)if(typeof skillsOf==='function')skillsOf(o);if(typeof initFame==='function')initFame();// 특기도 씨앗으로 미리 정해 둔다
  if(G.role==='wander')logMsg(`${yrT(sc.year)}년 ${G.month}월, ${meOf().name}이(가) 작은 무리를 이끌고 ${R(meOf().location).displayName}에서 길을 나섰다. 의병을 모으고 인재를 얻어 나라를 세우자.`,'big');
  else logMsg(`${yrT(sc.year)}년 ${G.month}월, ${G.player} ${kingName(G.player)}의 치세가 시작되었다.`,'big');
}
const kingOf=n=>OFF(G.nations[n].ruler);
const kingName=n=>{const k=kingOf(n);return k?k.name:n;};
function apMax(n){const v=apMax0(n);if(n!==G.player)return v;/* 내 행동력은 2~7 (건강이 나쁘면 1까지) */const c=Math.max(2,Math.min(7,v));if(typeof healthAP!=='function')return c;return Math.max(1,c-healthAP().pen);}// 내 건강이 나쁘면 줄어든다
// 내 행동력 (2~7): 기본 2 + 능력(매력·통솔·지력 70 이상이면 +1, 85 이상이면 +2를 넘지 않게 1까지) + 명성 등급(0~4) + 왕은 +1, 땅이 12곳 넘으면 +1
function apMine(){const me=meOf();if(!me)return 3;const fa=typeof fameAP==='function'?fameAP():0;
  const st=G.role==='general'?me.stats.lead:G.role==='strategist'?me.stats.int:me.stats.cha;
  let v=2+(st>=70?1:0)+fa;if(isKing()&&!isWander())v+=1+(regionsOf(G.player).length>=12?1:0);return v;}
function apMax0(n){
  if(n===G.player)return apMine();
  if(G.nations[n]&&G.nations[n].wander){const me=n===G.player?meOf():kingOf(n);return 3+Math.floor((me?me.stats.cha+crownDig(me):50)/35)+(n===G.player&&typeof fameAP==='function'?fameAP():0);}// 방랑군: 우두머리의 인망만큼
  if(n===G.player&&G.role&&G.role!=='king'){const me=meOf();return (me?3+Math.floor((G.role==='general'?me.stats.lead:me.stats.int)/40):3)+(typeof fameAP==='function'?fameAP():0);}
  const k=kingOf(n);return 4+Math.floor((k?k.stats.cha+crownDig(k):50)/30)+Math.min(3,Math.floor(regionsOf(n).length/8))+(n===G.player&&typeof fameAP==='function'?fameAP():0);}
// 내 인물과 내가 있는 곳
const meOf=()=>G&&G.me?OFF(G.me):null;
const myRegionId=()=>{const m=meOf();return m&&m.status==='active'?m.location:null;};
const isKing=()=>!G.role||G.role==='king';
// 왕이 아닌 내가 저절로 태수 자리에 앉지 않게 (태수는 왕이 맡긴다)
const autoGovOK=(o,r)=>!o||!isMeAny(o.id)||!!o.king&&(!r||(G.nations[o.nation]||{}).capital===r.id);/* 사람이 맡은 인물은 저절로 태수가 되지 않는다. 왕은 도읍만 */
// 이 고을의 내정을 내가 직접 할 수 있는가 (내가 있는 곳만)
// 관할: 장수·책사는 있는 곳 + 태수라면 이웃 고을(태수가 없거나 관등이 낮은 곳) + 높은 관등이면 2걸음 안 모든 고을
const isTopRank=o=>o&&!o.king&&o.rank&&rankTier(o)<Math.ceil(ranksOf(o.nation).length/3);
function domainOf(o){const set=new Set();if(!o||o.status!=='active'||!o.location||o.travel)return set;const n=o.nation,loc=R(o.location);if(loc.owner!==n)return set;set.add(loc.id);
  if(o.king)return set;
  if(loc.governor===o.id)for(const id of neighborsOf(loc.id)){const r=R(id);if(r.owner!==n)continue;const g=r.governor?OFF(r.governor):null;if(!g||g.status!=='active'||g===o||(!g.king&&rankTier(g)>rankTier(o)))set.add(id);}
  if(isTopRank(o))for(const r of regionsOf(n))if(hopsBetween(loc.id,r.id,2)<=2&&!(r.governor&&OFF(r.governor)&&OFF(r.governor).king))set.add(r.id);
  return set;}
// 내 관할: 태수면 맡은 고을과 이웃, 왕과 일반 인재는 관등이 높아도 있는 곳만
const myDomain=()=>{const m=meOf();return isKing()||!(m&&m.location&&isRuler(m.location))?new Set(m&&m.status==='active'&&!m.travel&&m.location&&R(m.location).owner===G.player?[m.location]:[]):domainOf(m);};
const canManage=id=>id!=null&&R(id).owner===G.player&&myDomain().has(id);
// 내가 「다스리는」 고을: 왕은 있는 곳, 태수는 맡은 고을과 관할. 왕도 태수도 아니면 관등이 높아도 없다 (내 일은 할 수 있지만 남을 부리지는 못하고, 다른 인재는 알아서 일한다)
const ruleDomain=()=>{const m=meOf();return isKing()||(m&&m.location&&isRuler(m.location))?myDomain():new Set();};
// 이 고을에서 출정·수송을 명령할 수 있는가 (왕은 어디서나, 장수·책사는 내가 있는 곳만 — 태수가 아니면 왕의 허락이 필요하다: petcmd.js)
const canCommand=id=>R(id).owner===G.player&&(isKing()||canManage(id));
// 고을 방침 (태수가 일을 맡기는 기준)
const POLICIES={balance:'⚖ 고르게',agri:'🌾 농지 위주',comm:'💰 시장 위주',smith:'🔨 대장간 위주',order:'🛡 치안 위주',defend:'🧱 방비 위주',army:'⚔ 군사 위주',expand:'🚩 영토 확장'};
/* 방침마다 하는 일과 전쟁 태도: 영토 확장만 스스로 출정·계략, 방비·군사는 반격만, 나머지는 출정하지 않는다 */
const POLICY_DESC={balance:'형편에 맞춰 개간·상업·징병·훈련을 고루 합니다',agri:'개간을 먼저 합니다 (농지가 차면 상업)',comm:'상업을 먼저 합니다 (시장이 차면 개간)',smith:'병기 연구를 먼저 하고, 다 했으면 병기를 만듭니다',order:'순찰·구휼로 치안과 민심을 먼저 돌봅니다',defend:'성벽 수리와 훈련을 먼저 합니다',army:'징병과 훈련을 먼저 합니다',expand:'군사를 키우고, 전쟁 중인 나라의 약한 이웃 고을을 스스로 치며 계략도 씁니다'};
function logMsg(s,kind=''){G.log.unshift({t:`${G.year}.${G.month}`,s,kind});if(G.log.length>200)G.log.pop();if(typeof UI!=='undefined')UI.dirtyLog=true;}

// ---------- 인물: 관등·대우·충성·공적·건강·수명 ----------
function ranksOf(n){const N=G.nations[n];if(!N.ranks)N.ranks=makeRanks(n);return N.ranks;}
const rankOf=o=>{const rk=o&&o.rank?ranksOf(o.nation).find(r=>r.id===o.rank)||null:null;return rk&&rk.names&&rk.names.length>1?{...rk,name:rkName(rk,o)}:rk;};// 이름은 공적에 따라 달라진다 (rank.js)
const rankTier=o=>{const rs=ranksOf(o.nation);const i=rs.findIndex(r=>r.id===o.rank);return i<0?rs.length:i;};// 0이 가장 높다
function addMerit(o,v){if(o)o.merit=Math.round(((o.merit||0)+v)*10)/10;}
// 다치거나 앓거나 늙으면 능력이 떨어진다
function statMul(o){let m=1;if(o.injured>0)m*=o.injSev>=2?.7:.88;if(o.sick>0)m*=.8;if(o.age>62)m*=Math.max(.75,1-(o.age-62)*.015);return m;}
const ST=(o,k)=>Math.round((((o&&o.stats&&o.stats[k])||0)+(o&&(o.wear||o.items&&o.items.length)?itemBonus(o,k):0))*(o?statMul(o):1)*(k==='war'&&o&&o.voc&&o.voc.k==='monk'?.35:1))+(k==='cha'&&o?crownDig(o):0)+(o&&o.oms&&o.oms.length?omStat(o,k):0);
// 공적으로 보아 마땅한 관등 자리: 나라 인물을 공적 순으로 세워 관등 수에 맞춘다
function deservedTier(o){const all=officersOf(o.nation).filter(x=>!x.king).sort((a,b)=>(b.merit||0)-(a.merit||0));const i=Math.max(0,all.indexOf(o));const n=ranksOf(o.nation).length;return Math.min(n-1,Math.floor(i/Math.max(1,all.length)*n));}
// 처음 관등과 공적: 능력·이름값으로
function initOfficerRanks(){
  for(const n of NATION_IDS){const rs=ranksOf(n);const offs=G.officers.filter(o=>o.nation===n&&o.status==='active'&&!o.king);
    for(const o of offs){const s=o.stats;o.merit=Math.max(0,Math.round((s.lead+s.war+s.int+s.pol+s.cha-260)/3+(o.famous?25:0)+rnd(0,10)));o.health=o.health||rint(70,100);}
    offs.sort((a,b)=>b.merit-a.merit).forEach((o,i)=>{o.rank=rs[Math.min(rs.length-1,Math.floor(i/offs.length*rs.length))].id;});
    for(const o of G.officers)if(o.nation===n&&o.king){o.merit=100;o.health=o.health||rint(70,95);}}
}
// 임명: 올리면 충성이 오르고, 내리면 크게 떨어진다
function appoint(n,offId,rankId){
  const o=OFF(offId);if(!o||o.nation!==n||o.king)return {ok:false,msg:'임명할 수 없는 인물'};
  const before=rankTier(o);o.rank=rankId||null;const after=rankTier(o);
  if(after<before)o.loyalty=Math.min(100,o.loyalty+(before-after)*4);else if(after>before)o.loyalty=Math.max(0,o.loyalty-(after-before)*8);
  const rk=rankOf(o);return {ok:true,msg:`${o.name}을(를) ${rk?rk.name:'관등 없음'}(으)로 ${after<before?'올렸다':after>before?'내렸다':'두었다'}`};
}
// 하사: 금전·비단·말·보검·식읍
function bestow(n,offId,key){
  const o=OFF(offId),g=GIFTS[key],N=G.nations[n];if(!o||!g||o.nation!==n)return {ok:false,msg:'줄 수 없습니다'};
  if(g.gold&&N.gold<g.gold)return {ok:false,msg:lackMsg('gold')};if(g.silk&&(N.silk||0)<g.silk)return {ok:false,msg:'비단이 부족합니다'};
  if(g.gold)at(capOf(n)&&capOf(n).id,()=>{N.gold-=g.gold;});if(g.silk)N.silk-=g.silk;if(g.fief)o.fief=(o.fief||0)+g.fief;
  const gain=g.loy*(1-o.loyalty/150);o.loyalty=Math.min(100,o.loyalty+gain);
  return {ok:true,msg:`${o.name}에게 ${g.name}을(를) 내렸다 (충성 +${gain.toFixed(1)})`};
}
// 장수·책사로 할 때: 왕에게 건의한다. 왕의 매력, 나의 공적과 신임에 따라 받아들여지거나 거절된다
function proposeOdds(kind,offId,arg){const N=G.nations[G.player],me=meOf(),k=kingOf(G.player),o=OFF(offId);if(!o||!k||!me)return 0;G.favor=G.favor==null?50:G.favor;
  const myRank=officersOf(G.player).filter(x=>!x.king).sort((a,b)=>(b.merit||0)-(a.merit||0)).indexOf(me);
  let p=.2+G.favor/250+(k.stats.cha+crownDig(k))/400+(myRank>=0&&myRank<3?.12:0)-(o===me?.12:0);
  if(kind==='rank'){const now=rankTier(o),want=ranksOf(G.player).findIndex(r=>r.id===arg);p-=Math.max(0,now-want-1)*.12;p+=(deservedTier(o)>=want?.15:-.1);}
  if(kind==='gift')p+=.05;
  if(kind==='post'){const r=R(arg),cnt=id=>officersOf(G.player).filter(x=>x.location===id&&x.status==='active').length,here=postOf(o);p+=(o===me?.04:-.08)+(cnt(r.id)<2?.12:0)-(here&&here!==r.id&&cnt(here)<2?.12:0)+(neighborsOf(r.id).some(x=>R(x).owner!==G.player&&atWar(G.player,R(x).owner))?.08:0)-(r.id===N.capital?.1:0);}
  if(kind==='gov'){const r=R(arg),g=r.governor?OFF(r.governor):null;const give=g===me&&o!==me;/* 내가 스스로 물려주는 자리: 내 공적이 높아도 걸림돌이 되지 않는다 */p+=(give?Math.max(-.05,(mrS(o)-mrS(g))/150)+.12:(mrS(o)-mrS(g))/150+(g?0:.15))-(r.id===N.capital?1:0)+(o!==me?(ST(o,'pol')-60)/300:0);}
  return clampN(p,.05,.9);}
function propose(kind,offId,arg){
  const N=G.nations[G.player],me=meOf(),k=kingOf(G.player),o=OFF(offId);
  if(N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};if(!o||!k)return {ok:false,msg:'건의할 수 없습니다'};
  const pp=proposeOdds(kind,offId,arg);N.ap--;if(kind==='gov'&&o===me)me.govNo=0;/* 다시 태수를 하고 싶어 한다 */
  const yes=Math.random()<pp;
  if(!yes){G.favor=Math.max(0,G.favor-4);return {ok:false,msg:`${k.name}이(가) 건의를 물리쳤다. (왕의 신임 ${Math.round(G.favor)})`};}
  G.favor=Math.min(100,G.favor+3);addMerit(me,.5);
  const r=kind==='post'?{ok:true,msg:movePost(o,arg)}:kind==='rank'?appoint(G.player,offId,arg):kind==='gov'?(R(arg).governor===me.id&&o!==me&&(me.govNo=1),R(arg).governor=offId,{ok:true,msg:`${o.name}이(가) ${R(arg).displayName}의 태수가 되었다`}):bestow(G.player,offId,arg);
  return {ok:r.ok,msg:`${k.name}이(가) 건의를 받아들였다 — ${r.msg}`};
}
// 매달: 녹봉·식읍, 충성의 오르내림, 배신과 모반
function officersMonthly(n){
  const N=G.nations[n],cap=capOf(n);if(!cap)return;const k=kingOf(n);const famine=new Set();
  let unpaid=false;
  for(const o of officersOf(n)){if(o.king)continue;const rk=rankOf(o);
    if(rk){const pay=()=>{if(N.gold<rk.gold||N.food<rk.food)return false;N.gold-=rk.gold;N.food-=rk.food;return true;};
      const paid=at(cap.id,pay);if(!paid){o.loyalty-=2;unpaid=true;}else o.loyalty+=.2;
      if(G.month===1){if((N.silk||0)>=rk.silk)N.silk-=rk.silk;else o.loyalty-=3;}}
    if(o.fief){at(cap.id,()=>{N.gold-=o.fief/100;});o.loyalty+=.25;}
    if(o.id===G.me){o.loyalty=100;continue;}
    // 공적에 못 미치는 자리면 서운해하고, 넉넉하면 고마워한다
    const gap=rankTier(o)-deservedTier(o);o.loyalty+=gap>0?-gap*.5:Math.min(.6,-gap*.2);
    o.loyalty+=(kingCha(n)-60)/120+(70-o.loyalty)*.01;
    // 혈연: 같은 나라에 피붙이가 있으면 든든하고, 나라에 원한이 있으면 흔들린다. 원한은 천천히 옅어진다
    o.loyalty+=Math.min(.6,kinIn(o,n)*.2)-grudgeOf(o,n)/40+(isPlayer(n)&&meOf()?(bondOf(o,meOf())-10)/400:0);if(o.grudge)for(const x in o.grudge)grudge(o,x,-.4);
    const loc=R(o.location);if(loc&&loc.food<=0)o.loyalty-=.8;
    o.loyalty=clampN(o.loyalty,0,100);
    if(isPlayer(n)&&o.loyalty<35&&!o.warned){o.warned=true;logMsg(`${o.name}의 충성이 흔들린다 (${Math.round(o.loyalty)}). 관등을 올리거나 상을 내리세요.`,'war');}
    if(o.loyalty>=45)o.warned=false;
    if(!o.rank){const rs=ranksOf(n);o.rank=rs[rs.length-1].id;}
    // 내통이 들통나면 쫓겨난다
    if(o.traitorTo&&Math.random()<.025){const r=R(o.location);if(r&&r.governor===o.id)r.governor=null;o.status='ronin';const by=o.traitorTo;o.traitorTo=null;G.ronin.push({name:o.name,role:o.role,base:n,location:o.location,stats:o.stats,age:o.age,sprite:o.sprite});
      G.nations[n].relations[by]=clampN((G.nations[n].relations[by]||0)-15,-100,100);logMsg(`${n}의 ${o.name}이(가) ${by}와(과) 내통한 것이 드러나 쫓겨났다.`,isPlayer(n)||isPlayer(by)?'war':'');continue;}
    // 배신·모반
    if(o.loyalty<30&&!o.marching&&!o.travel&&Math.random()<(30-o.loyalty)/260)betray(o);
  }
  if(isPlayer(n)&&unpaid)logMsg('녹봉을 다 주지 못했다. 인물들의 충성이 떨어진다.','war');
}
function betray(o){
  const n=o.nation,r=R(o.location);
  const foes=r?neighborsOf(r.id).map(R).filter(x=>x.owner!==n&&x.owner!=='중립'&&G.nations[x.owner].alive).map(x=>x.owner):[];
  const kinN=foes.filter(x=>kinIn(o,x)>0&&grudgeOf(o,x)<30);const to=disTo(o,foes)?'공손씨':kinN.length?pick(kinN):foes.filter(x=>grudgeOf(o,x)<30).length?pick(foes.filter(x=>grudgeOf(o,x)<30)):null;
  if(r&&r.owner===n&&r.governor===o.id&&o.loyalty<20&&r.id!==G.nations[n].capital&&r.id!==myRegionId()){
    // 모반: 맡은 고을을 들고 돌아선다
    if(!to||Math.random()<.4){kinDefect(o,n);foundNation(r,o,'맡은 고을을 들고 일어나');return;}
    const nn=to;r.owner=nn;r.governor=o.id;o.nation=nn;o.loyalty=60;o.rank=null;
    for(const x of G.officers)if(x.status==='active'&&x.nation===n&&x.location===r.id&&x!==o){const fl=regionsOf(n)[0];if(fl)x.location=fl.id;}
    logMsg(`${o.name}이(가) ${r.displayName}을(를) 들고 ${nn==='중립'?'스스로 일어섰다':nn+'에 붙었다'}! (모반)`,isPlayer(n)||isPlayer(nn)?'big':'war');MV&&(MV.overlayKey='');return;}
  if(to&&Math.random()<.5){o.nation=to;o.loyalty=55;o.rank=null;const dest=regionsOf(to)[0];o.location=dest?dest.id:null;if(r&&r.governor===o.id)r.governor=null;
    logMsg(`${o.name}이(가) ${n}을(를) 버리고 ${to}(으)로 달아났다.`,isPlayer(n)?'war':'');return;}
  o.status='ronin';if(r&&r.governor===o.id)r.governor=null;G.ronin.push({name:o.name,role:o.role,base:n,location:o.location||pick(G.regions).id,stats:o.stats,age:o.age,sprite:o.sprite});
  logMsg(`${o.name}이(가) 벼슬을 버리고 떠났다.`,isPlayer(n)?'war':'');
}
// 건강과 수명: 병, 부상의 악화, 늙어 죽음, 왕위 계승, 새 인재
// 재야가 이미 많으면 새 인물이 덜 나온다 (오래 하면 수백 명으로 불어나던 것을 막는다)
const roninRoom=()=>clampN((170-G.ronin.length)/130,.04,1);
function healthMonthly(){
  for(const o of turnOfficers()){if(o.status!=='active'&&o.status!=='captive')continue;
    if(o.sick>0){o.sick--;if(o.sickSev&&Math.random()<.06){kill(o,'병으로 세상을 떠났다');continue;}}
    else if(Math.random()<.003+Math.max(0,o.age-45)*.0004*(1-(o.health||80)/200)){o.sick=rint(1,4);o.sickSev=Math.random()<.25;if(isPlayer(o.nation))logMsg(`${o.name}이(가) ${o.sickSev?'중병':'병'}에 걸렸다 (${o.sick}개월 · 능력 저하). 의원에서 치료하세요.`,'event');}
    if(o.injured>0&&o.injSev>=2&&Math.random()<.03){kill(o,'상처가 덧나 숨을 거두었다');continue;}
    if(o.injured<=0)o.injSev=0;
    const ag=o.age-(o.lifeAdj||0)/* 점괘의 수명 */,old=ag>=50?Math.pow((ag-50)/28,2)*.012*(o.sick>0?3:1):0;
    if(Math.random()<old)kill(o,'천수를 다하고 세상을 떠났다');
  }
  // 새 인재가 자라 나온다 (주막의 소문)
  if(worldPass()&&Math.random()<.35*roninRoom()){const reg=pick(G.regions);const base=homeKin(reg.owner,'백제');const used=new Set(G.officers.map(x=>x.name));const role=Math.random()<.45?'책사':'장군';
    G.ronin.push({name:makeName(roninNameNation(reg,base),used),role,base,location:reg.id,stats:rollStats(role),age:rint(16,22),sprite:spriteFor(base,role)});
    logTo(reg.owner,`${reg.displayName}에서 젊은 인재가 이름을 알리기 시작했다는 소문이 있다.`,'event');}
}
function kill(o,why,by){if(by)kinMourn(o,by,30);
  const wasKing=o.king,n=o.nation;o.status='dead';const r=R(o.location);if(r&&r.governor===o.id)r.governor=null;
  logMsg(`${n}의 ${o.name}(${o.age}세)이(가) ${why}.`,isPlayer(n)?(wasKing||o.id===G.me?'big':'war'):'');
  if(wasKing&&G.nations[n]&&G.nations[n].alive)succeed(n,o);
}
// 대를 이을 피붙이가 아무도 없으면 먼 왕족을 찾아 세운다: 선왕과 같은 성을 쓴다
function royalName(n,dead,used){let nm=makeName(n,used);try{if(!nameStyleOf(n).kr)return nm;let s=clSur(dead,n);if(!s||s==='왕실'||s==='우두머리'||s.length>2)s=ROYAL_SUR[n];if(!s)return nm;for(let i=0;i<30;i++){const g=nm.slice(surOf(nm,n).length),x=s+g;if(g&&!used.has(x))return x;nm=makeName(n,used);}}catch(e){console.error(e);}return nm;}
// 왕위 계승: 왕이 죽으면 태자가 잇는다 (내가 왕이었다면 내가 태자로 이어 간다)
function succeed(n,dead){
  const used=new Set(G.officers.map(x=>x.name));const cap=capOf(n);
  // 자식이 있으면 맏이가 잇는다 (열두 살 넘은)
  const kid=(dead.children||[]).filter(c=>G.year-c.born>=12&&(!c.id||(OFF(c.id)&&OFF(c.id).status==='active'))).sort((a,b)=>(a.fem?1:0)-(b.fem?1:0)||a.born-b.born)[0];/* 아들이 먼저, 없으면 딸 */
  if(kid){let h=kid.id?OFF(kid.id):null;
    if(!h){kid.joined=true;h=newOfficer(n,{name:kid.name,fem:!!kid.fem,role:'왕',stats:{lead:rint(45,85),war:rint(35,85),int:rint(40,88),pol:rint(40,88),cha:rint(45,88)},age:G.year-kid.born,loyalty:100,location:cap?cap.id:null,sprite:dead.sprite});kid.id=h.id;h.merit=50;h.health=rint(75,100);}
    h.king=true;h.role='왕';h.rank=null;h.loyalty=100;h.nation=n;linkKin(h,dead);for(const c of dead.children||[])if(c.id&&c.id!==h.id)linkKin(h,OFF(c.id));
    G.nations[n].ruler=h.id;if(cap&&!cap.governor)cap.governor=h.id;if(G.me===dead.id)G.me=h.id;
    logMsg(`${dead.name}의 자식 ${h.name}이(가) ${n}의 왕위를 이었다.`,isPlayer(n)?'big':'war');return;}
  const heir=newOfficer(n,{name:royalName(n,dead,used),role:'왕',king:true,stats:{lead:rint(45,80),war:rint(35,80),int:rint(40,85),pol:rint(40,85),cha:rint(45,85)},age:rint(18,34),loyalty:100,location:cap?cap.id:null,sprite:dead.sprite});
  heir.merit=60;heir.health=rint(70,100);G.nations[n].ruler=heir.id;if(cap&&!cap.governor)cap.governor=heir.id;
  if(G.me===dead.id){G.me=heir.id;}
  logMsg(`${heir.name}이(가) ${n}의 왕위를 이었다.`,isPlayer(n)?'big':'war');
}
function wound(o,severe){o.injured=Math.max(o.injured||0,severe?rint(4,7):rint(2,3));o.injSev=Math.max(o.injSev||0,severe?2:1);
  if(isPlayer(o.nation))logMsg(`${o.name}이(가) ${severe?'크게 다쳤다 (중상: 능력이 크게 떨어지고 덧나면 목숨이 위험하니 의원에서 치료하세요)':'다쳤다 (능력 저하)'}.`,severe?'war':'');}
// 길로 몇 걸음 떨어졌나 (누구 땅이든)
function hopsBetween(a,b,max=6){if(a===b)return 0;let fr=[a];const seen=new Set([a]);for(let d=1;d<=max;d++){const nx=[];for(const x of fr)for(const y of neighborsOf(x)){if(y===b)return d;if(!seen.has(y)){seen.add(y);nx.push(y);}}fr=nx;}return 99;}

// ---------- 계략: 첩보·내통·인재 빼 오기 ----------
// 우리 땅이 아닌 곳은 첩보를 보내야 규모를 안다. 내통한 태수가 있으면 늘 보인다.
const traitorGov=(r,n)=>{const g=r.governor?OFF(r.governor):null;return g&&g.status==='active'&&g.traitorTo===n?g:null;};
function snapshot(r){return {turn:G.turn,troops:{...r.troops},pop:r.pop,wall:r.wall,food:Math.round(r.food||0),gold:Math.round(r.gold||0),train:r.train,loyalty:r.loyalty,gear:{...gearOf(r)},
  officers:G.officers.filter(o=>o.status==='active'&&o.nation===r.owner&&o.location===r.id).map(o=>o.id),gov:r.governor,owner:r.owner};}
// 내가 아는 이 고을의 모습: live(우리 땅·내통) / report(첩보, 6달까지) / rough(이웃, 병력 대강) / null
function intelOf(id){const r=R(id);
  if(r.owner===G.player||traitorGov(r,G.player))return {level:'live',d:snapshot(r),age:0,traitor:r.owner!==G.player};
  const s=G.intel&&G.intel[id];if(s&&s.owner===r.owner&&G.turn-s.turn<=6)return {level:'report',d:s,age:G.turn-s.turn};
  if(neighborsOf(id).some(x=>R(x).owner===G.player))return {level:'rough',d:null,age:0};
  return {level:null};}
// 그 나라의 외교 사정: 맺은 약조, 다른 나라와의 사이, 준비 중인 출정
function nationIntel(n){const N=G.nations[n];return {turn:G.turn,regs:regionsOf(n).length,towns:regionsOf(n).map(r=>r.id),people:G.officers.filter(o=>o.nation===n&&o.status==='active').length,treaties:Object.fromEntries(Object.entries(N.treaties).map(([b,t])=>[b,t.type])),lords:Object.fromEntries(Object.entries(N.treaties).filter(([,t])=>t.lord).map(([b,t])=>[b,t.lord])),relations:{...N.relations},
  marches:G.marches.filter(m=>m.nation===n).map(m=>({to:m.to,size:troopsSum(m.troops),delay:m.delay||0})),gold:N.gold,food:N.food,stock:capOf(n)?{gold:Math.round(capOf(n).gold||0),food:Math.round(capOf(n).food||0),silk:Math.floor(N.silk||0),fw:tradeWorth(n,'food',1)}:null,troops:nationTroops(n),king:kingOf(n)?kingOf(n).name:''};}
// 내 나라에 대해서는 늘 알고, 내통자가 있는 나라는 늘 보인다
function nationIntelOf(n){if(n===G.player)return {...nationIntel(n),age:0};if(G.regions.some(r=>r.owner===n&&traitorGov(r,G.player)))return {...nationIntel(n),age:0,traitor:true};
  const s=G.intelN&&G.intelN[n];if(s&&G.turn-s.turn<=6)return {...s,age:G.turn-s.turn};return null;}
// 다른 나라 군대의 움직임을 아는가: 우리 땅이나 그 이웃을 지나면 보이고, 먼 곳은 그 나라에 첩보를 넣었거나 내통자가 있을 때만
function seenMarch(m){if(m.nation===G.player)return 'own';
  const pts=[m.from,m.to,...(m.via||[])];const near=id=>R(id).owner===G.player||neighborsOf(id).some(x=>R(x).owner===G.player);
  if(pts.some(near))return 'near';
  if(nationIntelOf(m.nation)||(G.intel&&G.intel[m.to]&&G.turn-G.intel[m.to].turn<=3))return 'spy';return null;}
// 원군 요청:장수·책사가 관할 밖 고을에 원군을 청하면 그 고을 태수(또는 왕)가 받아들일지 정한다
// 원군 편성은 그 고을 태수(없으면 그곳에서 가장 노련한 인물)가 형편을 보고 정한다:
// 이웃에 싸우는 적이 있거나 도읍이면 적게, 충성이 높으면 넉넉히 · 장수는 싸움 잘하는 순으로 1~2명
const aidFree=o=>o.status==='active'&&!o.busy&&!o.travel&&!o.marching&&!(o.injured>0)&&!o.king&&!aplFar(o);
function aidBoss(src){const r=R(src);const g=r.governor?OFF(r.governor):null;if(g&&g.location===src&&g.status==='active')return g;
  return officersOf(r.owner).filter(o=>o.location===src&&o.status==='active'&&!aplFar(o)).sort((a,b)=>(b.stats.pol+b.stats.lead)-(a.stats.pol+a.stats.lead))[0]||null;}
function aidPlan(src){const r=R(src),n=r.owner,boss=aidBoss(src);
  const threat=neighborsOf(src).filter(id=>{const o=R(id).owner;return o!==n&&o!=='중립'&&atWar(n,o);}).length;
  let f=threat?.3:.55;if(G.nations[n].capital===src)f-=.15;if(boss&&!boss.king&&boss.id!==G.me)f+=(boss.loyalty-60)/400;f=clampN(f,.2,.7);
  const tr={};for(const k in r.troops)tr[k]=Math.floor((r.troops[k]||0)*f/10)*10;
  const gear={};const gg=gearOf(r);for(const k in gg){const v=Math.floor((gg[k]||0)*f);if(v>0)gear[k]=v;}
  const cands=officersOf(n).filter(o=>o.location===src&&aidFree(o)&&o.id!==G.me).sort((a,b)=>(ST(b,'lead')+ST(b,'war'))-(ST(a,'lead')+ST(a,'war')));
  let offs=cands.filter(o=>!(threat&&o===boss&&cands.length>1)).slice(0,troopsSum(tr)>=1500?2:1);
  return {boss,tr,gear,offs:offs.map(o=>o.id),threat,f};}
// 원군 요청: 왕이 명하면 그대로 따르고, 장수·책사가 청하면 태수가 받아들일지 정한다 (행동력 1)
function requestAid(src,to,meId,order){const r=R(src),n=G.player,me=OFF(meId);const N=G.nations[n];const plan=aidPlan(src);const g=plan.boss;const who=g?g.name:r.displayName+' 사람들';
  if(!order){if(usesAP(n)&&N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};if(usesAP(n))N.ap--;
    const p=clampN(.35+omMe(me,'ally')+(G.favor==null?50:G.favor)/250+(g&&me?bondOf(g,me)/150:0)+mrS(me)/300-(plan.threat?.15:0),.05,.9);
    if(Math.random()>p)return {ok:false,msg:`${who}이(가) 원군 요청을 거절했다. 자기 고을도 위태롭다고 한다.`};}
  if(!plan.offs.length)return {ok:false,msg:`${r.displayName}에는 원군을 이끌 장수가 없다.`};
  if(troopsSum(plan.tr)<100)return {ok:false,msg:`${who}: 고을을 지킬 병력도 빠듯해 원군을 보낼 수 없다고 한다.`};
  const before=N.ap;N.ap++;const res=orderMarch(n,src,to,plan.tr,plan.offs,plan.gear);if(N.ap>before)N.ap=before;// 원군 행군은 행동력을 더 쓰지 않는다
  if(!res||!res.ok)return {ok:false,msg:'원군을 보낼 수 없었다: '+(res?res.msg:'')};
  const names=plan.offs.map(id=>OFF(id).name).join('·');
  return {ok:true,msg:`${who}이(가) ${r.displayName}에서 원군을 보냈다 — 병력 ${fmt(troopsSum(plan.tr))}명, 장수 ${names}${plan.threat?' (이웃에 적이 있어 일부만 보냄)':''}. ${res.msg}`};}
// 계략을 맡길 수 있는 인물: 쉬고 있고, 목표에서 4걸음 안 (장수·책사로 하면 나 자신만)
function plotAgents(n,targetId){return freeOfficers(n).filter(o=>!o.king&&hopsBetween(o.location,targetId)<=4&&(!isPlayer(n)||isKing()||o.id===G.me));}
// 뇌물: 금전만이 아니라 비단·식량·보물로도 (b={gold,silk,food,item}). 보물은 값이 클수록, 상대가 좋아하는 종류(♥)일수록 크게 먹힌다
// 금전으로 친 값: 금전 1 · 비단 1필 8 · 식량 1에 0.25 · 보물은 값의 1.3배(좋아하면 2배)
const bribeObj=b=>typeof b==='object'&&b?{gold:Math.max(0,b.gold|0),silk:Math.max(0,b.silk|0),food:Math.max(0,b.food|0),item:b.item||null}:{gold:Math.max(0,b|0),silk:0,food:0,item:null};
function bribeValue(b,t){b=bribeObj(b);const it=b.item&&ITEMS[b.item];return b.gold+b.silk*8+b.food*.25+(it?it.price*(t&&it.likes&&it.likes===t.role?2:1.3):0);}
// 줄 보물이 어디서 나오나: 왕은 나라 보물고, 신하는 내 소지품
function bribeItemSrc(n){const me=OFF(G.me);return n===G.player&&me&&!me.king?itemsOf(me):treasury(n);}
function plotPay(n,e,gold){const N=G.nations[n],b=bribeObj(gold);if(usesAP(n)&&N.ap<=0)return '행동력이 없습니다';
  if(at(e&&e.location,()=>N.gold)<b.gold)return '금전이 부족합니다';if(b.silk>(N.silk||0))return '비단이 부족합니다';if(b.food&&at(e&&e.location,()=>N.food)<b.food)return '식량이 부족합니다';
  if(b.item&&!bribeItemSrc(n).includes(b.item))return '그 보물을 가지고 있지 않습니다';
  if(!e||(e.busy&&!selfAct(e))||e.travel||e.marching||e.injured>0)return '맡을 인물이 지금 움직일 수 없습니다';
  at(e.location,()=>{N.gold-=b.gold;N.food-=b.food;});N.silk=(N.silk||0)-b.silk;if(b.item){const src=bribeItemSrc(n);src.splice(src.indexOf(b.item),1);}
  if(usesAP(n))N.ap--;markBusy(e);return null;}
// 받은 보물: 넘어오든 말든 상대가 챙긴다 (자리가 없으면 그 나라 보물고로)
function bribeGive(b,t){b=bribeObj(b);if(!b.item||!t)return;if(itemsOf(t).length<ITEM_HOLD)t.items.push(b.item);else if(G.nations[t.nation])treasury(t.nation).push(b.item);}
const spyBonus=e=>(hasSkill(e,'spy')?.15:0)+omMe(e,'plot');
function plotCaught(n,e,t,base){const caught=Math.random()<base+omMe(e,'plotBad')-ST(e,'int')/700-(hasSkill(e,'spy')?.1:0);if(!caught)return '';
  G.nations[t].relations[n]=clampN((G.nations[t].relations[n]||0)-10,-100,100);
  if(Math.random()<.3&&e.id!==G.me&&!e.king){capture(e,t);return ` ${e.name}이(가) 붙잡혔다!`;}
  return ` ${t}이(가) 눈치채고 관계가 나빠졌다.`;}
// 첩보: 병력·인구·성벽·창고·인물을 알아 온다
function spy(n,offId,targetId){const e=OFF(offId),r=R(targetId);if(r.owner===n)return {ok:false,msg:'우리 땅입니다'};
  const err=plotPay(n,e,60);if(err)return {ok:false,msg:err};
  const p=clampN(.5+ST(e,'int')/220-hopsBetween(e.location,targetId)*.05+spyBonus(e),.15,.95);
  if(Math.random()<p){G.intel[targetId]=snapshot(r);(G.intelN=G.intelN||{})[r.owner]=nationIntel(r.owner);addMerit(e,1);return {ok:true,msg:`${e.name}이(가) ${r.displayName}의 사정을 알아 왔다.`};}
  return {ok:false,msg:`${e.name}의 첩보가 실패했다.`+plotCaught(n,e,r.owner,.2)};}
// 내통: 적 태수를 꼬드긴다. 넘어오면 그 고을이 늘 보이고, 태수가 내정·징병을 게을리하며, 우리가 치면 성문을 연다
function suborn(n,offId,targetId,bribe){const e=OFF(offId),r=R(targetId),g=r.governor?OFF(r.governor):null;
  if(!g||g.status!=='active'||g.nation!==r.owner)return {ok:false,msg:'그 고을에는 태수가 없습니다'};if(g.king)return {ok:false,msg:'왕은 꼬드길 수 없습니다'};
  if(g.traitorTo===n)return {ok:false,msg:'이미 우리와 내통하고 있습니다'};
  const err=plotPay(n,e,bribe);if(err)return {ok:false,msg:err};const bv=bribeValue(bribe,g);bribeGive(bribe,g);
  const gap=Math.max(0,rankTier(g)-deservedTier(g));
  const p=clampN(.04+(70-g.loyalty)/120+(ST(e,'int')+ST(e,'cha'))/1000+bv/5000+gap*.04+kinIn(g,n)*.12-grudgeOf(g,n)/100+spyBonus(e),.02,.75);
  if(Math.random()<p){g.traitorTo=n;addMerit(e,3);logMsg(`${r.displayName}의 태수 ${g.name}이(가) 몰래 ${n}와(과) 내통하기로 했다.`,isPlayer(n)?'big':'');
    return {ok:true,msg:`${g.name}이(가) 내통을 약속했다! 그 고을이 늘 보이고, 태수가 일을 게을리하며, 우리가 치면 성문을 열 것이다.`};}
  g.loyalty=Math.min(100,g.loyalty+2);return {ok:false,msg:`${g.name}이(가) 거절했다.`+plotCaught(n,e,r.owner,.3)};}
// 인재 빼 오기: 다른 나라 인물을 우리 관등을 주고 데려온다
function lureOfficer(n,offId,targetId,bribe,rankId){const e=OFF(offId),t=OFF(targetId);
  if(!t||t.status!=='active'||t.nation===n)return {ok:false,msg:'데려올 수 없는 인물'};if(t.king)return {ok:false,msg:'왕은 데려올 수 없습니다'};
  if(hopsBetween(e.location,t.location)>4)return {ok:false,msg:'너무 멉니다'};
  const err=plotPay(n,e,bribe);if(err)return {ok:false,msg:err};const bv=bribeValue(bribe,t);bribeGive(bribe,t);
  const rs=ranksOf(n),offer=Math.max(0,rs.findIndex(r=>r.id===rankId)),old=t.nation;
  const better=rankTier(t)/ranksOf(old).length-offer/rs.length;const gap=Math.max(0,rankTier(t)-deservedTier(t));
  const p=clampN(.05+(70-t.loyalty)/110+(ST(e,'cha')+ST(e,'int'))/900+bv/6000+better*.5+gap*.04-(t.famous?.08:0)+kinIn(t,n)*.12-grudgeOf(t,n)/100-kinIn(t,t.nation)*.05+spyBonus(e)+(typeof favorOf==='function'?favorOf(t,n)/200:0),.02,.85);
  if(Math.random()<p){const reg=R(t.location);if(reg&&reg.governor===t.id)reg.governor=null;
    kinDefect(t,old);t.nation=n;t.loyalty=clampN(55+bv/100,0,90);t.rank=rs[offer].id;t.traitorTo=null;t.warned=false;t.busy=true;
    const dest=R(e.location).owner===n?R(e.location):capOf(n)||R(e.location);t.location=dest.id;addMerit(e,4);
    G.nations[old].relations[n]=clampN((G.nations[old].relations[n]||0)-10,-100,100);
    logMsg(`${e.name}의 회유로 ${old}의 ${t.name}이(가) ${n}(으)로 넘어왔다! (${rs[offer].name})`,isPlayer(n)||isPlayer(old)?'big':'war');
    return {ok:true,msg:`${t.name}이(가) 넘어왔습니다!`};}
  t.loyalty=Math.min(100,t.loyalty+3);return {ok:false,msg:`${t.name}이(가) 거절했다.`+plotCaught(n,e,old,.25)};}
// 컴퓨터 나라도 가끔 계략을 쓴다
function aiPlots(n){const N=G.nations[n];if(N.wander||!regionsOf(n).length||N.gold<900||Math.random()>.12)return;/* 땅 없는 무리는 나라의 계략을 쓰지 않는다 */
  const foes=G.officers.filter(o=>o.status==='active'&&o.nation!==n&&!o.king&&o.loyalty<55&&o.location&&atWar(n,o.nation)&&G.nations[o.nation].alive);
  for(const t of foes){const ag=plotAgents(n,t.location).sort((a,b)=>ST(b,'cha')-ST(a,'cha'))[0];if(!ag)continue;
    const r=R(t.location);if(r.governor===t.id&&Math.random()<.5)suborn(n,ag.id,r.id,300);else lureOfficer(n,ag.id,t.id,300,ranksOf(n)[Math.floor(ranksOf(n).length/2)].id);return;}}
// ---------- 혼인·자식·혈연·원한 ----------
// o.spouse {name,kind,from} · o.kin [인물 id: 부모·자식·형제·처가] · o.children [{name,born,role,joined}] · o.grudge {나라:원한}
const ROYAL_SUR={'고구려':'고','백제':'부여','신라':'김'};
function linkKin(a,b){if(!a||!b||a===b)return;a.kin=a.kin||[];b.kin=b.kin||[];if(!a.kin.includes(b.id))a.kin.push(b.id);if(!b.kin.includes(a.id))b.kin.push(a.id);}
const kinOf=o=>(o.kin||[]).map(OFF).filter(x=>x&&x.status!=='dead'&&x.status!=='gone');
const swornOf=o=>((o&&o.sworn)||[]).map(OFF).filter(x=>x&&x.status!=='dead'&&x.status!=='gone');/* 살아 있는 의형제 (sworn.js) */
const isSworn=(a,b)=>!!(a&&b&&a!==b&&(a.sworn||[]).includes(b.id));
const kinIn=(o,n)=>[...new Set([...kinOf(o),...swornOf(o)])].filter(k=>k.status==='active'&&k.nation===n).length;
function grudge(o,n,v){if(!o||!n||n==='중립')return;o.grudge=o.grudge||{};o.grudge[n]=clampN((o.grudge[n]||0)+v,0,100);if(o.grudge[n]<=0)delete o.grudge[n];}
const grudgeOf=(o,n)=>(o.grudge&&o.grudge[n])||0;
// 피붙이가 죽거나 처형되면 원한을 품는다
function kinMourn(dead,by,v){for(const k of kinOf(dead)){if(k.status!=='active'&&k.status!=='captive')continue;grudge(k,by,v);if(by===k.nation)k.loyalty=Math.max(0,k.loyalty-v*.5);
  if(isPlayer(k.nation)&&v>=30)logMsg(`${k.name}이(가) 피붙이 ${dead.name}의 죽음으로 ${by===k.nation?'나라를 원망한다':by+'에 원한을 품었다'}.`,'war');}}
// 피붙이가 나라를 옮기면 남은 가족이 흔들린다
function kinDefect(o,from){for(const k of kinOf(o))if(k.status==='active'&&k.nation===from&&k.id!==G.me)k.loyalty=Math.max(0,k.loyalty-6);}
// 아이의 성: 왕실은 왕실 성, 어머니가 인물이면 아버지(남편)의 성을 따른다
function childSur(p){if(p.king&&ROYAL_SUR[p.nation])return ROYAL_SUR[p.nation];const h=isF(p)&&p.spouse;if(h){if(h.kind==='royal')return ROYAL_SUR[h.from]||surOf(p.name,p.nation);return surOf(h.name,p.nation);}return surOf(p.name,p.nation);}
function childName(p,fem){return childSur(p)+nameSep(p.nation)+(fem?femGiven(p.nation):maleGiven(p.nation));}
function addChild(p,born){const fem=Math.random()<.48,c={name:childName(p,fem),fem,born,role:p.king?'왕자':Math.random()<(p.role==='책사'?.6:.3)?'책사':'장군',joined:false};(p.children=p.children||[]).push(c);return c;}
// 처음 가족: 나이 든 인물은 이미 혼인했고 아이가 있다. 같은 성씨는 형제일 수 있다
function initFamilies(){const used=new Set(G.officers.map(o=>o.name));
  for(const o of G.officers){if(o.status!=='active'||o.spouse)continue;
    if(o.age>=22&&Math.random()<(o.king?.95:.6)){o.spouse={name:mateName(o,pickSur(o.nation)),kind:'local'};
      const n=o.age>=28?rint(0,3):0;for(let i=0;i<n;i++){const age=rint(0,Math.min(15,o.age-20));addChild(o,G.year-age);}}}
  for(const n of NATION_IDS){const offs=G.officers.filter(o=>o.nation===n&&o.status==='active');
    for(let i=0;i<offs.length;i++)for(let j=i+1;j<offs.length;j++){const a=offs[i],b=offs[j];if(a.fresh||b.fresh)continue;if(a.name[0]===b.name[0]&&Math.abs(a.age-b.age)<15&&Math.random()<.25)linkKin(a,b);}}}
// 매달: 혼인, 아이, 자라서 합류
// 내 아이는 spouse.js가 친밀도로 정한다. 인물끼리 부부면 남편 쪽에서 한 번만 센다
const spOff=o=>{const s=o&&o.spouse,x=s&&typeof s.from==='number'?OFF(s.from):null;return x&&x.name===s.name?x:null;};
const kidSkip=o=>{const x=spOff(o);return o.id===G.me||!!(x&&(x.id===G.me||isF(o)));};
function familyMonthly(){const used=new Set(G.officers.map(o=>o.name));
  for(const o of turnOfficers()){if(o.status!=='active')continue;
    // 혼인 (내 인물은 이벤트로 고른다)
    if(!o.spouse&&o.age>=17&&o.age<=48){if(o.id===G.me){if(!G.pending.some(e=>e.kind==='match')&&G.turn>=(G.nextMatch||3)&&Math.random()<.25){G.pending.push(matchEvent(o));G.nextMatch=G.turn+rint(5,9);}}
      else if(Math.random()<.012){o.spouse={name:mateName(o,pickSur(o.nation)),kind:'local'};o.loyalty=Math.min(100,o.loyalty+2);}}
    // 아이
    if(o.spouse&&o.age>=18&&o.age<=50&&!kidSkip(o)&&Math.random()<.01){const c=addChild(o,G.year);if(isPlayer(o.nation)&&(o.id===G.me||o.king))logMsg(`${o.name}에게 아이 ${c.name}이(가) 태어났다.`,'big');}
    // 열여섯이 되면 재주에 맞는 길로 나선다 (왕의 자식은 왕실에 남아 왕위를 잇는다). 내 자식은 관직에 내보낼지 내가 고른다 (spouse.js adultMonthly)
    for(const c of o.children||[])if(o.id!==G.me&&!c.joined&&G.year-c.born>=16&&c.role!=='왕자')joinChild(o,c);
  }}
function joinChild(p,c){c.joined=true;const path=c.path||kidPath(p,c);c.path=path;const role=path==='장수'?'장군':'책사';const base=rollStats(role);if(path==='문관'){base.pol=Math.min(95,base.pol+12);base.int=Math.max(30,base.int-8);}
  const st={};for(const k in base)st[k]=clampN(Math.round(base[k]*.55+p.stats[k]*.45+rint(-6,6)),15,98);
  const loc=p.location&&R(p.location).owner===p.nation?p.location:(capOf(p.nation)||{}).id;
  if(!loc||!G.nations[p.nation]||!G.nations[p.nation].alive){G.ronin.push({name:c.name,role,base:p.nation,location:pick(G.regions).id,stats:st,age:16,sprite:spriteFor(homeKin(p.nation,'백제'),role,!!c.fem)});return;}
  const o=newOfficer(p.nation,{name:c.name,fem:!!c.fem,role,stats:st,age:G.year-c.born,loyalty:clampN(80+kinIn(p,p.nation)*3,0,100),location:loc});
  if(path==='문관')o.civil=true;o.merit=0;o.health=rint(75,100);o.rank=ranksOf(p.nation)[ranksOf(p.nation).length-1].id;c.id=o.id;linkKin(o,p);
  for(const s of p.children||[])if(s.id&&s.id!==o.id)linkKin(o,OFF(s.id));
  if(p.grudge)o.grudge={...p.grudge};// 부모의 원한을 물려받는다
  logMsg(`${p.name}의 자식 ${o.name}이(가) 장성하여 ${p.nation}의 ${path==='문관'?'문관으로':wRo(path)} 나섰다.`,isPlayer(p.nation)?(p.id===G.me?'big':'event'):'');}
// 내 혼인 이벤트: 형편에 맞는 혼담이 한두 곳에서만 들어온다 (w = 들어올 무게)
function matchEvent(me){const n=me.nation,all=[],gold=(G.nations[n]&&at((capOf(n)||{}).id,()=>G.nations[n].gold))||0,fame=me.fame||0;
  const sur=pick((NAME_PARTS[n]||NAME_PARTS['백제']).sur);
  all.push({k:'noble',w:(1+fame/50+mrS(me)/60+(me.king?1:0))*(gold<400?.2:1),label:`${sur}씨 귀족 가문과 혼인`,desc:'예물 금전 400 · 가문의 인재 한 명 합류 · 해당 가문과 인척 관계 형성',gold:400,sur});
  const gens=officersOf(n).filter(o=>!o.king&&o.id!==me.id&&!kinOf(me).includes(o)).sort((a,b)=>mrS(b)+bondOf(me,b)-mrS(a)-bondOf(me,a)).slice(0,5);
  if(gens.length){const gen=pick(gens);all.push({k:'general',w:.8+bondOf(me,gen)/40,label:`${gen.name} 가문과 혼인`,desc:`${gen.name}의 충성 크게 상승 · 해당 가문의 이탈 가능성 감소`,off:gen.id});}
  const foreign=NATION_IDS.filter(x=>x!==n&&G.nations[x].alive&&x!=='중립'&&(G.nations[n].relations[x]||0)>-50&&kingOf(x));
  if(foreign.length&&(me.king||mrS(me)>=40)){const f=pick(foreign);all.push({k:'royal',w:me.king?1.6:.5,label:`${f} 왕실과 혼인`,desc:`${f}와의 관계 +35 · ${me.king?'2년 정전 체결':'왕의 신임 상승'} · 해당 왕실과 인척 관계 형성`,nation:f});}
  all.push({k:'common',w:me.king?.3:Math.max(.4,1.5-fame/60),label:'평민 가문과 혼인',desc:'예물 없음 · 지금 있는 고을의 민심 +8'});
  const opts=[],cnt=Math.random()<.5?1:2;while(opts.length<cnt&&all.length){let x=Math.random()*all.reduce((a,o)=>a+o.w,0),i=all.findIndex(o=>(x-=o.w)<=0);if(i<0)i=all.length-1;opts.push(all.splice(i,1)[0]);}
  return {kind:'match',me:me.id,opts};}
function resolveMatch(ev,k){const me=OFF(ev.me);if(!me||me.spouse)return '';const o=ev.opts.find(x=>x.k===k);if(!o)return `${me.name}이(가) 이번 혼담을 거절했다.`;const n=me.nation,N=G.nations[n];const used=new Set(G.officers.map(x=>x.name));
  if(o.k==='noble'){if(N.gold<o.gold)return '금전이 모자라 혼담이 깨졌다.';at((capOf(n)||{}).id,()=>{N.gold-=o.gold;});me.spouse={name:mateName(me,o.sur),kind:'noble'};
    const role=Math.random()<.5?'장군':'책사';const inlaw=newOfficer(n,{name:o.sur+pick(NAME_PARTS[n]?NAME_PARTS[n].a:['진'])+pick(NAME_PARTS[n]?NAME_PARTS[n].b:['수']),role,age:rint(20,40),loyalty:88,location:me.location});inlaw.merit=10;inlaw.health=80;inlaw.rank=ranksOf(n)[Math.floor(ranksOf(n).length*.6)].id;linkKin(me,inlaw);
    return `${me.name}이(가) ${o.sur}씨 가문과 혼인했다. 처가의 ${inlaw.name}이(가) 합류했다.`;}
  if(o.k==='general'){const g=OFF(o.off);if(!g)return '';me.spouse={name:mateName(me,surOf(g.name,g.nation)),kind:'general',from:g.id};linkKin(me,g);g.loyalty=Math.min(100,g.loyalty+20);return `${me.name}이(가) ${g.name}의 집안과 혼인했다. ${g.name}의 충성이 크게 올랐다.`;}
  if(o.k==='royal'){const f=o.nation,fk=kingOf(f);me.spouse={name:`${f} ${isF(me)?'왕자':'공주'}`,kind:'royal',from:f};G.nations[n].relations[f]=clampN((G.nations[n].relations[f]||0)+35,-100,100);G.nations[f].relations[n]=clampN((G.nations[f].relations[n]||0)+35,-100,100);
    if(fk)linkKin(me,fk);if(me.king&&!treaty(n,f))setTreaty(n,f,'정전',24);if(!me.king)G.favor=Math.min(100,(G.favor==null?50:G.favor)+10);return `${me.name}이(가) ${f} 왕실과 혼인했다. 두 나라 사이가 가까워졌다.`;}
  if(o.k==='common'){me.spouse={name:mateName(me,pickSur(n)),kind:'common'};const r=R(me.location);if(r)r.loyalty=Math.min(100,r.loyalty+8);return `${me.name}이(가) 고을 백성과 혼인했다. 백성들이 기뻐한다.`;}
  return '';}
// ---------- 수련·학문·가르침 (친밀도) ----------
const bondKey=(a,b)=>a<b?a+'-'+b:b+'-'+a;
// 친밀도: 함께 싸우고 가르치며 쌓인 정 + 혈연 + 같은 나라 − 원한
function bondOf(a,b){if(!a||!b)return 0;let v=(G.bonds&&G.bonds[bondKey(a.id,b.id)])||0;if(kinOf(a).includes(b))v+=40;if(isSworn(a,b))v+=20;if(a.nation===b.nation)v+=10;v-=grudgeOf(a,b.nation)/3;return clampN(Math.round(v),0,100);}
function addBond(a,b,v){if(!a||!b||a===b)return;G.bonds=G.bonds||{};const k=bondKey(a.id,b.id);G.bonds[k]=clampN((G.bonds[k]||0)+v,0,80);}
const TRAIN={lead:'병법 수련',war:'무예 수련',int:'학문',pol:'치국 공부',cha:'예법 익히기'};
// 나(플레이어 인물)는 행동력이 남아 있는 한 한 달에 여러 번 직접 움직일 수 있다
const selfAct=o=>!!o&&o.id===G.me&&o.status==='active'&&!o.travel&&!o.marching&&!(o.injured>0);
const canAct=o=>o&&o.status==='active'&&(!o.busy||o.id===G.me)&&!o.travel&&!o.marching&&o.injured<=0;
const markBusy=o=>{if(!o||o.id===G.me)return;if(o.nation===G.player&&usesAP(o.nation)&&(o.ap||0)>0)return;o.busy=true;};
function trainOff(n,offId,stat){const o=OFF(offId),N=G.nations[n];
  if(n===G.player&&o&&o.id!==G.me){const err=meetCheck(OFF(G.me),o);if(err)return {ok:false,msg:err};}// 직접 만나서 시킨다
  if(!canAct(o))return {ok:false,msg:`${o?o.name:'그 인물'}은(는) 지금 바빠서 할 수 없습니다`};if(usesAP(n)&&N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};if(at(o.location,()=>N.gold)<30)return {ok:false,msg:at(o.location,()=>lackMsg('gold'))};
  at(o.location,()=>{N.gold-=30;});if(usesAP(n))N.ap--;markBusy(o);const v=o.stats[stat];const young=o.age<30?1.3:o.age>50?.6:1;
  let g=0;for(let i=0;i<3;i++)if(Math.random()<(100-v-g)/70*young)g++;g=Math.min(g,100-v);o.stats[stat]+=g;gainExp(o,3,stat);
  return {ok:true,msg:g?`${o.name}의 ${TRAIN[stat]}: ${STAT_NAMES[stat]} +${g} (${o.stats[stat]})`:`${o.name}이(가) ${TRAIN[stat]}에 힘썼으나 능력치는 그대로다 (${STAT_NAMES[stat]} 경험 +3).`};}
// 연회: 주막에서 잔치를 열어 이 고을에 머무는 인물들과 친밀·충성을 쌓는다 (내가 이 고을에 있어야 함, 행동력 1)
const BANQUET={small:{name:'조촐한 술자리',gold:120,food:200,bond:[3,6],loy:[1,3]},grand:{name:'성대한 연회',gold:400,food:600,bond:[6,11],loy:[3,6]}};
let banquetGuests=rid=>{const me=OFF(G.me);return G.officers.filter(o=>o.status==='active'&&o.location===rid&&o!==me&&!o.travel&&!o.marching&&o.nation===G.player);};
// 이 고을에서 찾은 재야 인물 (이달에 이미 만난 사람은 빼고)
const banquetRonin=rid=>foundRonin(rid).filter(p=>!friendDone('r',p.rid)).map(ronGuest);
const BANQUET_LINES=['술잔이 오가며 웃음꽃이 피었다.','장수들이 팔씨름을 벌이며 흥을 돋우었다.','가야금 가락에 모두 시름을 잊었다.','옛 싸움 이야기로 밤이 깊어 갔다.','춤과 노래가 이어지며 서로 마음을 터놓았다.'];
function banquet(rid,kind){const r=R(rid),n=G.player,N=G.nations[n],me=OFF(G.me),b=BANQUET[kind];
  if(!b)return {ok:false,msg:'어떤 연회를 열지 고르세요'};
  if(!me||me.location!==rid||me.travel||me.marching)return {ok:false,msg:'연회는 내가 이 고을에 있어야 열 수 있습니다'};
  if(usesAP(n)&&N.ap<=0)return {ok:false,msg:'이번 달 행동력이 없습니다'};
  if(at(rid,()=>N.gold)<b.gold)return {ok:false,msg:at(rid,()=>lackMsg('gold'))};if(at(rid,()=>N.food)<b.food)return {ok:false,msg:at(rid,()=>lackMsg('food'))};
  const guests=banquetGuests(rid),rons=banquetRonin(rid);if(!guests.length&&!rons.length)return {ok:false,msg:'이 고을에는 연회에 부를 인물이 없습니다'};
  at(rid,()=>{N.gold-=b.gold;N.food-=b.food;});if(usesAP(n))N.ap--;
  const host=.7+ST(me,'cha')/170,lines=[];
  for(const o of guests){const g=Math.max(1,Math.round(rint(b.bond[0],b.bond[1])*host));addBond(me,o,g);let l=0;
    if(!o.king){l=rint(b.loy[0],b.loy[1]);if(!isKing())l=Math.ceil(l/2);o.loyalty=Math.min(100,o.loyalty+l);}
    lines.push(`${o.name} 친밀 +${g}${l?' · 충성 +'+l:''}`);}
  for(const o of rons)lines.push(`무소속 ${o.name} 친밀 +${roninBond(o.ron,rint(b.bond[0],b.bond[1])*host)}`);
  for(let i=0;i<guests.length;i++)for(let j=i+1;j<Math.min(guests.length,i+6);j++)addBond(guests[i],guests[j],1);// 손님끼리도 가까워진다
  r.loyalty=Math.min(100,r.loyalty+(kind==='grand'?2:1));gainExp(me,1,'cha');
  return {ok:true,msg:`${r.displayName}에서 ${cJo(b.name,'을','를')} 열었다. ${pick(BANQUET_LINES)} (${lines.join(', ')})`};}
// 가르칠 만한가: 70 이상이고 10 넘게 높거나, 친밀 40이 넘는 사이면 60 이상이고 5 넘게 높으면 된다
const TEACH_CLOSE=40;
const teachFit=(t,p,stat)=>{const v=t.stats[stat],d=v-p.stats[stat];return v>=70&&d>=10||v>=60&&d>=5&&bondOf(t,p)>=TEACH_CLOSE;};
// 내가 끼는 가르침은 대화처럼 상대가 그 자리에 있기만 하면 된다
const teachFree=(a,b)=>{if(!a||!b)return false;const solo=a.id===G.me||b.id===G.me,f=x=>solo&&x.id!==G.me?x.status==='active'&&!x.travel&&!x.marching:canAct(x);return f(a)&&f(b);};
// 같은 곳에서 이 능력을 가르칠 만한 사람
const teachersOf=(o,stat)=>G.officers.filter(t=>t!==o&&t.status==='active'&&t.nation===o.nation&&whereOf(t)===whereOf(o)&&teachFit(t,o,stat));
const pupilsOf=(o,stat)=>G.officers.filter(p=>p!==o&&p.status==='active'&&p.nation===o.nation&&whereOf(p)===whereOf(o)&&teachFit(o,p,stat));
// 친밀이 얼마나 바뀌었는지: 「친밀 −2 (18 → 16)」
const bondChg=(a,b,v0)=>{const v=Math.round(bondOf(a,b)),d=v-Math.round(v0);return d?`친밀 ${d>0?'+':'−'}${Math.abs(d)} (${Math.round(v0)} → ${v})`:`친밀 ${v} 그대로`;};
// 가르침: 청하면(asking) 스승이, 가르쳐 주면 제자가 받아들일지 친밀도로 정한다
const teachOdds=(t,p,asking)=>clampN(.25+bondOf(t,p)/110+(asking?0:.15)+(isSworn(t,p)?.15:0)-(grudgeOf(t,p.nation)>20?.3:0)+(t.king&&asking?-.15:0),.05,.95);
function teach(n,teacherId,pupilId,stat,asking){const t=OFF(teacherId),p=OFF(pupilId),N=G.nations[n];
  if(n===G.player&&t&&p&&t.id!==G.me&&p.id!==G.me){const err=meetCheck(OFF(G.me),p);if(err)return {ok:false,msg:err};}// 남끼리의 가르침도 내가 그곳에 가서 주선한다
  if(!teachFree(t,p))return {ok:false,msg:'두 사람 모두 쉬고 있어야 합니다'};const solo=t.id===G.me||p.id===G.me;if(whereOf(t)!==whereOf(p))return {ok:false,msg:'같은 곳에 있어야 합니다'};
  if(!teachFit(t,p,stat))return {ok:false,msg:'더 배울 것이 없습니다'};if(usesAP(n)&&N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};
  if(usesAP(n))N.ap--;const bond=bondOf(t,p);
  const pr=teachOdds(t,p,asking);
  if(Math.random()>pr){if(!solo)markBusy(p);addBond(t,p,-2);return {ok:false,msg:asking?`${cJo(t.name,'이','가')} ${p.name}의 청을 거절했다. ${bondChg(t,p,bond)}`:`${cJo(p.name,'이','가')} ${t.name}의 가르침을 마다했다. ${bondChg(t,p,bond)}`};}
  if(!solo){markBusy(t);markBusy(p);}return teachGo(t,p,stat);}
// 가르침이 이루어졌을 때: 제자의 능력·경험, 스승의 공적·경험, 둘의 친밀
function teachGo(t,p,stat){const bond=bondOf(t,p),diff=t.stats[stat]-p.stats[stat];let g=rint(2,2+Math.floor(diff/12));g=Math.max(1,Math.min(g,diff-3,100-p.stats[stat]));p.stats[stat]+=g;addBond(t,p,8);addMerit(t,.5);if(p.id!==G.me&&!p.king&&p.nation===t.nation)p.loyalty=Math.min(100,p.loyalty+1);
  const msg=`${cJo(t.name,'이','가')} ${p.name}에게 ${cJo(STAT_NAMES[stat],'을','를')} 가르쳤다: +${g} (${p.stats[stat]}). ${bondChg(t,p,bond)}`;gainExp(p,2,stat);gainExp(t,1,stat);return {ok:true,msg};}
// ---------- 교류: 대화·선물 (내가 그 인물이 있는 고을에 가 있어야 한다) ----------
const TALKS=['병법을 논했다','옛 싸움 이야기를 나누었다','술잔을 기울였다','나랏일을 함께 걱정했다','고향 이야기를 나누었다','시를 지어 주고받았다','활쏘기를 겨루었다','바둑을 두었다'];
const PRESENTS={wine:{name:'좋은 술',gold:30,base:5,w:'clear'},book:{name:'귀한 책',gold:90,base:8,likes:'책사',it:'goodbook'},sword:{name:'좋은 칼',gold:120,base:8,likes:'장군',it:'goodsword'},horse:{name:'밤색말',gold:250,base:13,it:'steed'},silk:{name:'비단 5필',silk:5,base:9}};
// 초대받아 온 손님은 그달 동안 손님 자리(주인이 있는 고을)에 있는 셈이다
function whereOf(o){return o&&o.guest&&o.guest.until===G.turn&&!o.travel&&!o.marching?o.guest.loc:o&&o.location;}
function meetCheck(me,o){if(!me||!o||me===o)return '만날 수 없습니다';if(me.status!=='active'||me.travel||me.marching)return '지금은 길 위에 있습니다';
  if(o.status!=='active'||o.travel||o.marching)return `${o.name}은(는) 지금 자리에 없습니다`;if(whereOf(me)!==whereOf(o))return `${o.name}은(는) ${R(o.location).displayName}에 있습니다. 그곳으로 가야 만날 수 있습니다 (사저로 초청해도 됩니다)`;return null;}
function talkTo(meId,oId){const me=OFF(meId),o=OFF(oId),N=G.nations[me.nation];const err=meetCheck(me,o);if(err)return {ok:false,msg:err};
  if(usesAP(me.nation)&&N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};if(usesAP(me.nation))N.ap--;
  const g=Math.max(0,Math.round(3+ST(me,'cha')/16+rnd(0,3)-(grudgeOf(o,me.nation)>20?4:0)));const b0=bondOf(me,o);addBond(me,o,g);if(o.nation===me.nation)o.loyalty=Math.min(100,o.loyalty+1);
  return {ok:true,msg:`${cJo(me.name,'이','가')} ${cJo(o.name,'과','와')} ${pick(TALKS)}. 친밀 +${bondOf(me,o)-b0} (${bondOf(me,o)})${compat(me,o)>0?' — 말이 잘 통한다':compat(me,o)<0?' — 어쩐지 말이 겉돈다':''}`};}
// 사서 준 선물도 그 사람의 소지품이 된다 (지닐 자리가 없으면 집에 둔다)
function presentPut(o,p){if(p.it){if((o.items||[]).length<ITEM_HOLD)o.items=[...(o.items||[]),p.it];}else if(p.w){if(wineN(o,p.w)<WINE_MAX)o.wine={...(o.wine||{}),[p.w]:wineN(o,p.w)+1};}else if(p.silk)o.bag={...(o.bag||{}),silk:Math.min(BAGS.silk.max,bagN(o,'silk')+p.silk)};}
function giftTo(meId,oId,k){const me=OFF(meId),o=OFF(oId),N=G.nations[me.nation],p=PRESENTS[k];const err=meetCheck(me,o);if(err)return {ok:false,msg:err};if(!p)return {ok:false,msg:'무엇을 줄지 고르세요'};
  if(p.gold&&N.gold<p.gold)return {ok:false,msg:lackMsg('gold')};if(p.silk&&(N.silk||0)<p.silk)return {ok:false,msg:'비단이 부족합니다'};
  if(p.gold)at(me.location,()=>{N.gold-=p.gold;});if(p.silk)N.silk-=p.silk;
  presentPut(o,p);const g=Math.round(p.base*(p.likes&&p.likes===o.role?1.6:1)*rnd(.8,1.2));const b0=bondOf(me,o);addBond(me,o,g);if(o.nation===me.nation)o.loyalty=Math.min(100,o.loyalty+g/4);
  return {ok:true,msg:`${cJo(me.name,'이','가')} ${o.name}에게 ${cJo(p.name,'을','를')} 건넸다${p.likes===o.role?' — 무척 기뻐한다':''}. 친밀 +${bondOf(me,o)-b0} (${bondOf(me,o)})`};}
// 사로잡기 (내가 잡은 인물은 처분 창에 띄운다)
function capture(o,by){if(o.items&&o.items.length&&G.nations[by]){treasury(by).push(...o.items);if(by===G.player)logMsg('사로잡은 '+o.name+'의 소지품('+o.items.map(i=>ITEMS[i]?ITEMS[i].name:i).join('·')+')을 도읍 보물고에 들였다.');o.items=[];}o.status='captive';o.captor=by;o.marching=false;if(!G.captives.includes(o.id))G.captives.push(o.id);if(by===G.player)(G.newCaptives=G.newCaptives||[]).push(o.id);}
// 포로 처분: 등용·해방·처형
function captiveAct(o,act,by){by=by||G.player;if(!o||o.status!=='captive')return '';const k=kingOf(by);
  if(act==='hire'){const p=clampN(.25+(k?k.stats.cha+crownDig(k):50)/250-(o.king?.5:0)-(G.nations[o.nation]&&G.nations[o.nation].alive?.1:-.2)+kinIn(o,by)*.2-grudgeOf(o,by)/80+(o.loyalty<50?.15:0)+omHire(o,by),.02,.95);
    if(grudgeOf(o,by)>=40||Math.random()>=p){o.loyalty=Math.max(0,o.loyalty-5);return `${o.name}이(가) 등용을 거절했다${grudgeOf(o,by)>=40?' (원한이 깊다)':''}.`;}
    const old=o.nation;o.status='active';o.nation=by;o.loyalty=55+kinIn(o,by)*8;o.location=G.nations[by].capital;o.captor=null;o.sprite=spriteFor(homeKin(by,'백제'),o.role==='왕'?'장군':o.role,isF(o));if(o.role==='왕')o.role='장군';o.king=false;o.rank=ranksOf(by)[ranksOf(by).length-1].id;kinDefect(o,old);
    return `사로잡은 ${o.name}이(가) ${by}에 귀순했다.`;}
  if(act==='free'){const alive=G.nations[o.nation]&&G.nations[o.nation].alive;o.status=alive?'active':'ronin';const home=regionsOf(o.nation)[0];o.location=home?home.id:null;o.captor=null;
    if(!alive)G.ronin.push({name:o.name,role:o.role,base:o.nation,location:pick(G.regions).id,stats:o.stats,age:o.age,sprite:o.sprite});
    if(G.nations[o.nation])G.nations[o.nation].relations[by]=clampN((G.nations[o.nation].relations[by]||0)+10,-100,100);grudge(o,by,-30);for(const x of kinOf(o))grudge(x,by,-15);
    return `${o.name}을(를) 풀어 주었다. ${o.nation}와(과)의 관계가 나아지고, 이 은혜는 오래 기억될 것이다.`;}
  if(act==='kill'){o.status='dead';for(const n of NATION_IDS)if(G.nations[n].relations[by]!=null)G.nations[n].relations[by]=clampN(G.nations[n].relations[by]-5,-100,100);if(G.nations[o.nation])G.nations[o.nation].relations[by]=clampN((G.nations[o.nation].relations[by]||0)-20,-100,100);
    kinMourn(o,by,60);if(o.king&&G.nations[o.nation]&&G.nations[o.nation].alive)succeed(o.nation,o);return `${o.name}을(를) 처형했다. 주변 나라에서 평판이 떨어지고 피붙이들이 원한을 품는다.`;}
  return '';}
// 내가 사로잡혔을 때: 상대 나라가 달마다 정한다 — 등용 제안·석방(몸값)·처형. 결과는 달이 끝난 뒤 창으로 알린다 (G.pendingCapture)
function meCaptiveDecide(o){const by=o.captor,Bn=G.nations[by];if(G.pendingCapture)return;
  if(!Bn||!Bn.alive){G.pendingCapture={kind:'free',by:by||'적',why:'붙잡아 둔 나라가 무너져'};return;}
  if(by==='중립'||!kingOf(by)){o.capMonths=(o.capMonths||0)+1;if(o.capMonths>=2||Math.random()<.5)G.pendingCapture={kind:'free',by,why:'호족들에게 몸값을 치르고',ransom:ransomCost(o)};return;}
  o.capMonths=(o.capMonths||0)+1;if(o.capMonths<2&&Math.random()<.5)return;// 처음 한 달은 대개 갇혀 지낸다
  if(Math.random()>.7)return;
  const val=(ST(o,'lead')+ST(o,'war')+ST(o,'int')+ST(o,'pol')+ST(o,'cha'))/5,f=typeof myFame==='function'?myFame():0,rel=Bn.relations[G.player]||0,gr=grudgeOf(o,by);
  const home=G.nations[G.player],alive=home&&home.alive&&!home.wander&&regionsOf(G.player).length;
  const w={hire:Math.max(.05,(val-50)/55+f/400-(o.king?.2:0)-(o.refused||0)*.15),free:Math.max(.05,.3+rel/200+(alive?.15:0)),kill:Math.max(.03,.07+gr/120+(o.king?.1:0)-f/900+(o.refused||0)*.1)*omExec(o)};
  const tot=w.hire+w.free+w.kill;let x=Math.random()*tot;const kind=x<w.hire?'hire':x<w.hire+w.free?'free':'kill';
  G.pendingCapture={kind,by};}
// 사로잡힌 내가 받는 결정을 실제로 치른다 (창에서 고른 뒤)
function meCaptiveResolve(choice){const o=meOf(),pc=G.pendingCapture;G.pendingCapture=null;if(!o||!pc)return '';const by=pc.by;
  if(pc.kind==='hire'&&choice==='accept'){const old=G.player,wasKing=o.king,ON=G.nations[old];
    o.status='active';o.captor=null;o.nation=by;o.king=false;o.role=o.role==='왕'?'장군':o.role;o.loyalty=70;o.rank=ranksOf(by)[Math.floor(ranksOf(by).length*.6)].id;o.location=G.nations[by].capital||o.location;o.capMonths=0;
    G.captives=G.captives.filter(id=>id!==o.id);
    if(ON&&ON.alive&&wasKing&&!ON.wander){succeed(old,o);if(G.me!==o.id)G.me=o.id;}
    if(ON&&ON.wander){for(const m of officersOf(old))if(m!==o){m.status='ronin';G.ronin.push({name:m.name,role:m.role,base:'백제',location:m.location,stats:m.stats,age:m.age,sprite:m.sprite});}ON.alive=false;}
    G.player=by;G.role=o.role==='책사'?'strategist':'general';bindNation&&bindNation(by);if(typeof MV!=='undefined')MV.overlayKey='';
    const m=`${o.name}이(가) ${by}의 신하가 되었다. 이제 ${by}의 ${o.role}(으)로 살아간다.`;logMsg(m,'big');return m;}
  if(pc.kind==='hire'){o.refused=(o.refused||0)+1;o.capMonths=0;const m=`${o.name}이(가) ${by}의 등용 제안을 물리쳤다. 계속 갇혀 지낸다.`;logMsg(m,'war');return m;}
  if(pc.kind==='free'){const home=capOf(G.player);o.status='active';o.captor=null;o.capMonths=0;G.captives=G.captives.filter(id=>id!==o.id);
    if(home){o.location=home.id;if(!pc.paid)at(home.id,()=>{G.nations[G.player].gold-=Math.min(G.nations[G.player].gold,pc.ransom||400);});}
    else if(!pc.paid&&pc.ransom){const N=G.nations[G.player];N.gold-=Math.min(N.gold,pc.ransom);}
    else{const nb=G.regions.filter(r=>r.owner==='중립'||r.owner!==by);const near=o.location&&R(o.location)?neighborsOf(o.location).map(R).filter(r=>r.owner!==by):[];o.location=(near[0]||pick(nb)||pick(G.regions)).id;for(const m of officersOf(G.player))if(m!==o&&!m.marching)m.location=o.location;}
    const m=`${o.name}이(가) ${pc.why||'몸값을 치르고'} 풀려나 ${R(o.location).displayName}(으)로 돌아왔다.`;logMsg(m,'big');return m;}
  if(pc.kind==='kill'){captiveAct(o,'kill',by);const m=`${by}이(가) ${o.name}을(를) 처형했다.`;logMsg(m,'big');return m;}
  return '';}
// 내가 죽었을 때 이어서 할 사람: 피붙이와 아주 친한 인물 (같은 나라·무리, 살아 있고 사로잡히지 않은)
function heirCandidates(dead){if(!dead)return [];const n=G.player;const kin=new Set(kinOf(dead).map(x=>x.id));
  return G.officers.filter(o=>o.status==='active'&&o.nation===n&&o.id!==dead.id&&(kin.has(o.id)||bondOf(dead,o)>=55)).map(o=>({o,kin:kin.has(o.id),bond:bondOf(dead,o)})).sort((a,b)=>(b.kin-a.kin)||(b.o.king-a.o.king)||b.bond-a.bond).slice(0,6);}
function takeOverAs(id){const o=OFF(id),N=G.nations[G.player];if(!o)return;const dead=OFF(G.deadMe);G.me=o.id;G.pendingHeir=null;G.deadMe=null;
  if(N.wander){N.ruler=o.id;o.loyalty=100;G.role='wander';}else G.role=o.king?'king':o.role==='책사'?'strategist':'general';
  logMsg(`${dead?dead.name+'의 뜻을 이어 ':''}${o.name}이(가) 뒤를 잇는다.`,'big');}
// 컴퓨터 나라의 포로 처분
function aiCaptives(){for(const id of G.captives){const o=OFF(id);if(!o||o.status!=='captive'||(o.captor===G.player&&(isKing()||capRight(o))))continue;if(MPX.on&&!mpTurnCaptive(o))continue;const x=Math.random();
  // 내가 붙잡히면: 몸값을 치르고 풀려나거나, 드물게 처형된다
  if(o.id===G.me){meCaptiveDecide(o);continue;}
  if(x<.15)captiveAct(o,'hire',o.captor);else if(x<.2)captiveAct(o,'free',o.captor);else if(x<.215)captiveAct(o,'kill',o.captor);}
  G.captives=G.captives.filter(id=>OFF(id)&&OFF(id).status==='captive');}
// 비단: 수공업·상업·교역 고을에서 난다
function silkMonthly(n){const N=G.nations[n];let s=0;for(const r of regionsOf(n))s+=effDev(r.comm)/(['수공업','상업','교역'].includes(r.economy)?45:220);N.silk=Math.round(((N.silk||0)+s)*10)/10;}

// ---------- 정보 ----------
function atWar(a,b){if(a===b)return false;const t=G.nations[a].treaties[b];return !t;}
function treaty(a,b){const t=G.nations[a].treaties[b];return t?t.type:null;}
function neighborsOf(id){return MAP_DEF.regions[id-1].neighbors;}
// 길(바닷길 포함)로 이어진 두 고을은 이웃으로 본다 (탐라는 바닷길로만 닿는다)
for(const rd of MAP_DEF.roads){const a=MAP_DEF.regions[rd.from-1],b=MAP_DEF.regions[rd.to-1];if(a&&b){if(!a.neighbors.includes(rd.to))a.neighbors.push(rd.to);if(!b.neighbors.includes(rd.from))b.neighbors.push(rd.from);}}
function roadType(a,b){const r=MAP_DEF.roads.find(x=>(x.from===a&&x.to===b)||(x.from===b&&x.to===a));return r?r.type:'육로';}
const gS=(r,k)=>typeof govSkill==="function"&&govSkill(r,k);// 태수 특기
// 세율: tax 1 = 수확·장사의 2할(20%). 낮추면 민심이 매달 오르고, 올리면 떨어진다
const TAX_LEVELS=[.6,.8,1,1.2,1.4];const taxPct=t=>Math.round(t*20);
const taxLoyalty=t=>t<1?(1-t)*3.3:-(t-1)*4-Math.max(0,t-1.5)*6;/* 30%를 넘으면 민심이 훨씬 빨리 떨어진다 */
const TOWN_BASE=4000;// 작은 고을도 장터와 산물이 있어, 첫 4,000명까지는 벌이가 두 배다 (작은 고을일수록 크게 도움이 된다. 모든 나라에 똑같이)
function regionIncome(r){const n=G.nations[r.owner];const tax=n?n.tax:1;return (r.pop+Math.min(r.pop,TOWN_BASE))/113*(.35+effDev(r.comm)/110)*tax*(.6+r.order/250)*(1-r.damage*.5)*(1+(gS(r,"trade")?.1:0)+(gS(r,"market")?.05:0)+(gS(r,"taxman")?.12:0));}
function regionHarvest(r){return r.pop*effDev(r.agri)/700*(1-r.damage*.6)*(1+(gS(r,"farm")?.1:0)+(gS(r,"irrigate")?.1:0));}// 9·10월 두 번. 백성도 이것을 먹는다
// 유지비: 사람이 많을수록 더 든다
// 방랑군: 병사 800명을 넘는 몫은 급료 1.8배, 인물은 1명당 금전 12·식량 8 (5명째부터 금전 20·식량 12)
function bandUpkeep(n){const N=G.nations[n],b=N.band||{},men=troopsSum(b),k=officersOf(n).length,base=upkeep(b)*.6;
  const big=men>800?base*(men-800)/men*.8:0,og=k*12+Math.max(0,k-4)*8,of=k*8+Math.max(0,k-4)*4;
  return {gold:Math.round(base+big+og),food:Math.round(foodUse(b)+of),troopG:Math.round(base+big),bigG:Math.round(big),offG:og,offF:of,men,k};}
// 나라: 고을 1곳당 인물 5명·병사 2,500명을 넘으면 넘는 만큼 관리비(인물 1명당 금전 15·식량 20)와 대군 유지비(넘는 병사 100명당 금전 3)
const CT_PER=5,CT_MIN=12;
function courtCost(n){const regs=regionsOf(n).length||1,seat=Math.max(regs*CT_PER,CT_MIN,(G.nations[n]||{}).seat0||0),/* seat0: 처음부터 데리고 있던 인재 수 (그만큼은 관리비가 없다). CT_MIN: 고을이 한둘뿐인 작은 나라도 이만큼은 거저 */k=officersOf(n).length,T=regionsOf(n).reduce((a,r)=>a+troopsSum(r.troops),0)+G.marches.filter(m=>m.nation===n).reduce((a,m)=>a+troopsSum(m.troops),0);
  const xo=Math.max(0,k-seat),cap=Math.round(regionsOf(n).reduce((a,r)=>a+2500*wideOf(r.id)*splitMul(r.id),0)),xt=Math.max(0,T-cap),adm=Math.max(0,landN(n)-15),ag=Math.round(adm*8+adm*adm*.4);return {gold:Math.round(xo*15+xt*.03)+ag,food:Math.round(xo*20),xo,xt,k,T,cap,regs,adm,ag,seat};}
function upkeep(t){let s=0;for(const k in t)s+=t[k]*(UT[k]?UT[k].cost:120)/5600;return s;}// 병사 급료 (100금짜리 병사 56명에 한 달 1금)
// 한 달 군량: 병과에 따라 다르다 (기병은 말 먹이까지 1.6배, 기수·북병은 조금 덜)
function foodUse(t){let s=0;for(const k in t){const c=UT[k]?UT[k].cls:'';s+=(t[k]||0)*.07*(c==='cav'||c==='hacav'?1.6:c==='support'?.9:1);}return s;}
// 둔전: 변방·요새 고을의 병사는 스스로 밭을 갈아 급료와 군량이 덜 든다 (DUN.men명까지 DUN.cut만큼. 모든 나라에 똑같이)
const DUN={men:1500,cut:.4},dunOn=r=>/변방/.test(r.terrain||'')||r.nodeType==='전략요새',dunMul=r=>{if(!dunOn(r))return 1;const n=troopsSum(r.troops);return n?1-DUN.cut*Math.min(1,DUN.men/n):1;};
const payOf=r=>upkeep(r.troops)*dunMul(r)*(1+omR(r,'pay')),eatOf=r=>foodUse(r.troops)*dunMul(r);// 고을 주둔군의 한 달 급료 · 군량
// 출정 군량: 가는 길(달) + 싸움 반 달이 꼭 필요한 양, 기본은 거기에 두 달 치를 더 싣는다
const marchFoodNeed=(troops,hops)=>Math.round(foodUse(troops)*(Math.max(1,hops)+.5));
const marchFoodDefault=(troops,hops)=>Math.round(foodUse(troops)*(Math.max(1,hops)+2));
const supplyMonths=(food,troops)=>{const u=foodUse(troops);return u>0?food/u:99;};
// 한 군대를 이끌 수 있는 지휘관 수 (최소 3명, 최대 10명)
// 고을 규모로 정한다: 기본 3명 + 주민 12,000명마다 1명(넷까지) + 성벽·상업·농업의 합이 90을 넘으면 50마다 1명(셋까지). 병사가 아주 많으면 1,000명당 1명까지 더 데려간다
const townLv=r=>r?clampN(3+Math.min(4,Math.floor((r.pop||0)/12000))+clampN(Math.floor(((r.wall||0)+(r.comm||0)+(r.agri||0)-90)/50),0,3),3,10):3;
const TOWN_SZ=l=>l>=9?'큰 도성':l>=7?'큰 고을':l>=5?'중간 고을':'작은 고을';
const commanderCap=(n,r)=>clampN(Math.max(Math.ceil((n||0)/1000),townLv(r)),3,10);
function capWhy(r){const l=townLv(r),p=r?r.pop||0:0,d=r?Math.round((r.wall||0)+(r.comm||0)+(r.agri||0)):0,pn=Math.min(4,Math.floor(p/12000)),dn=clampN(Math.floor((d-90)/50),0,3),nx=[];if(pn<4)nx.push(`주민 ${fmt((pn+1)*12000)}명`);if(dn<3)nx.push(`성벽·상업·농업 합 ${90+(dn+1)*50}`);
  return `<span class="cap-why" title="기본 3명 · 주민 12,000명마다 +1 (지금 ${fmt(p)}명) · 성벽+상업+농업이 90을 넘으면 50마다 +1 (지금 ${d}) · 병사가 많으면 1,000명당 1명까지">🏘 ${TOWN_SZ(l)} <b>${l}명</b>${l<10&&nx.length?` · 다음: ${nx.join(' 또는 ')}`:''}</span>`;}
// 계급 순서: 왕이 맨 위(-1), 관등이 높을수록 작은 수
function rankIdx(o){if(!o)return 99;if(o.king)return -1;try{return rankTier(o);}catch(e){return 50;}}
// 내가 왕이 아니면 왕이나 나보다 높은 이를 출정에 넣으려면 건의해야 한다
function needsAsk(o){const me=meOf();if(!me||me.king||!o||o.id===me.id)return false;return o.king||rankIdx(o)<rankIdx(me);}
function askOdds(o){const me=meOf();const f=typeof myFame==='function'?myFame():0;
  return clampN(.3+bondOf(me,o)/150+mrS(me)/300+ST(me,'cha')/400+f/500-(o.king?.15:0)-Math.max(0,rankIdx(me)-rankIdx(o)-1)*.04,.05,.9);}
// 건의 결과: 받아들인 사람만 남긴다
function askJoin(ids){const me=meOf(),ok=[],no=[];for(const id of ids){const o=OFF(id);if(!needsAsk(o)){ok.push(id);continue;}if(Math.random()<askOdds(o)){ok.push(id);addBond&&addBond(me,o,2);}else no.push(o);}return {ok,no};}
function freeOfficers(n,regionId){return officersOf(n).filter(o=>(!o.busy||o.id===G.me)&&!o.travel&&!o.marching&&o.injured<=0&&(regionId==null||o.location===regionId));}
function regionStrength(r){return troopPower(r.troops,r.train)*(1+wallEff(r)/220)*(tribeHome(r)?1.2:sanHome(r)?1.15:1);}
function troopPower(t,train=50){let s=0;for(const k in t)s+=t[k]*(UT[k]?UT[k].power:1);return s*(.75+train/200);}

// ---------- 명령 (플레이어와 컴퓨터가 함께 쓴다) ----------
// 각 명령은 행동력 1, 담당 인물 1명(이번 달 한 번), 비용을 쓴다
const CMD={
  develop:{name:'개간',place:'farm',cost:60,stat:'pol',desc:'농업을 올려 가을 수확을 늘린다.'},
  commerce:{name:'상업 진흥',place:'shop',cost:60,stat:'pol',desc:'상업을 올려 매달 세금을 늘린다.'},
  repair:{name:'성벽 보수',place:'wall',cost:70,stat:'lead',desc:'손상된 성벽과 성문을 보수한다. 손상이 없으면 성벽을 더 높인다.'},
  patrol:{name:'순찰',place:'wall',cost:20,stat:'war',desc:'치안을 올린다.'},
  train:{name:'훈련',place:'barracks',cost:30,stat:'lead',desc:'주둔군 훈련도를 올린다.'},
  relief:{name:'구휼',place:'granary',cost:0,stat:'cha',desc:'식량 600을 풀어 민심을 올린다.'},
  ceremony:{name:'법회',place:'temple',cost:80,stat:'cha',desc:'민심과 치안을 함께 올린다.'},
  search:{name:'인재 탐색',place:'inn',cost:30,stat:'cha',desc:'소문을 모아 재야 인물을 찾는다.'},
  heal:{name:'치료',place:'clinic',cost:40,stat:'int',desc:'다친 인물을 치료한다.'},
  research:{name:'병기 연구',place:'smith',cost:100,stat:'int',desc:'새 병기와 갑옷을 연구해 새 병과를 편성하고 무기를 개량한다. 연구 성과는 나라 전체에 적용된다.'},
  forge:{name:'무기 정비',place:'smith',cost:50,stat:'war',desc:'무기를 손질해 훈련도와 방비를 올린다.'},
  trade:{name:'교역선',place:'port',cost:40,stat:'pol',desc:'교역선을 띄워 금전을 번다.'},
  rebuild:{name:'복구',place:'office',cost:80,stat:'pol',desc:'전쟁 피해를 복구한다.'},
  engine:{name:'공성병기 제작',place:'armory',cost:0,stat:'int',desc:'투석기·연노·충차를 만든다.'},
  ship:{name:'선박 건조',place:'port',cost:0,stat:'pol',desc:'수송선·공격선을 짓는다.'}
};
// 명령마다 기본 행동력 (큰 공사·연구·제작은 2). 집중(×1~3)을 고르면 그만큼 곱한다
const CMD_AP={research:2,rebuild:2,repair:2,ceremony:2,engine:2};const cmdAP=k=>CMD_AP[k]||1;
const hasPort=r=>r.terrain==='강가마을'||r.nodeType==='항구나루';
const gearOf=r=>r.gear||(r.gear={});
function addGear(to,g){for(const k in g||{})if(g[k]>0)to[k]=(to[k]||0)+g[k];return to;}
// 내정 효과: 맞는 내정 특성(CMD_MUL, ×1.4~2.2)이 크게 좌우하고 능력치는 조금만 보탠다 (능력치 30 → ×0.92, 70 → ×1.08, 100 → ×1.2)
const statFactor=v=>.8+v/250;
function cmdGain(off,stat,base){return base*statFactor(ST(off,stat))*rnd(.88,1.12)*(typeof CMD_MUL==='number'?CMD_MUL:1);}
// 행동력 집중: 행동력을 여럿 한꺼번에 들여 한 번에 크게 한다 (비용도 그만큼, 효과는 조금 덜 늘어난다)
const FOCUS_MUL={1:1,2:1.85,3:2.6};
const FOCUS_CMDS=['develop','commerce','repair','patrol','train','relief','ceremony','forge','trade','rebuild','search','research'];
/* mode: 없음 = 바로 실행(행동력 씀) · 'order' = 인재에게 맡김(금전만 먼저 내고 달 끝에 실행) · 'exec' = 맡긴 일을 달 끝에 실행 */
const doCommand=(nation,key,regionId,offId,arg,apN,mode)=>at(regionId,()=>_doCommand(nation,key,regionId,offId,arg,apN,mode));
function _doCommand(nation,key,regionId,offId,arg,apN,mode){
  const c=CMD[key],r=R(regionId),N=G.nations[nation],off=OFF(offId);
  if(!c||!r||r.owner!==nation)return {ok:false,msg:'명령할 수 없는 곳'};
  const apB=cmdAP(key);if(!mode&&usesAP(nation)&&N.ap<apB)return {ok:false,msg:N.ap<=0?'이번 달 행동력이 없습니다':`행동력이 ${apB} 필요합니다`};
  apN=(mode||usesAP(nation))&&FOCUS_CMDS.includes(key)?clampN(Math.floor(apN||1),1,3):1;const apT=apN*apB;
  if(!mode&&usesAP(nation)&&apT>N.ap)return {ok:false,msg:`행동력이 ${apT} 필요합니다 (남은 행동력 ${N.ap})`};
  if(!off||off.status!=='active'||(mode!=='exec'&&off.busy&&!selfAct(off))||off.nation!==nation)return {ok:false,msg:'담당할 인물이 없습니다'};
  if(mode==='order'){if(off.id===G.me)return {ok:false,msg:'나는 직접 합니다'};if((off.ap||0)<apT)return {ok:false,msg:`${off.name}의 행동력이 모자랍니다 (남은 ⚡${off.ap||0} · 필요 ⚡${apT})`};}
  let cost=c.cost;
  if(key==='engine'||key==='ship'){const G0=GEAR[arg];if(!G0||G0.kind!==(key==='engine'?'engine':'ship'))return {ok:false,msg:'무엇을 만들지 고르세요'};
    if(key==='ship'&&!hasPort(r))return {ok:false,msg:'나루가 없는 곳입니다'};if(!techGearOK(nation,arg))return {ok:false,msg:`대장간에서 「${TECHS[TECH_OF_GEAR[arg]].name}」을(를) 먼저 연구해야 만들 수 있습니다`};cost=Math.round(G0.cost*(hasSkill(off,"craft")?.8:1));}
  if(key==='research'){const T=TECHS[arg];if(!T)return {ok:false,msg:'무엇을 연구할지 고르세요'};if(techDone(nation,arg))return {ok:false,msg:'이미 다 연구했습니다'};if(!techReqOK(nation,arg))return {ok:false,msg:`먼저 「${TECHS[T.req].name}」을(를) 연구해야 합니다`};cost=T.cost;}
  cost*=apN;const reliefFood=600*apN;
  if(mode!=='exec'){if(N.gold<cost)return {ok:false,msg:lackMsg('gold')};
  if(key==='relief'&&N.food<reliefFood)return {ok:false,msg:lackMsg('food')};}
  if(mode==='order'){N.gold-=cost;if(key==='relief')N.food-=reliefFood;off.ap=Math.max(0,(off.ap||0)-apT);markBusy(off);(G.deleg=G.deleg||[]).push({nation,key,region:regionId,off:off.id,arg:arg||null,n:apN,ap:apN,gold:cost,food:key==='relief'?reliefFood:0});
    return {ok:true,order:true,msg:`${off.name}에게 「${CMD[key].name}${arg&&TECHS[arg]?' — '+TECHS[arg].name:arg&&GEAR[arg]?' — '+GEAR[arg].name:''}」 ${apN}회를 맡겼다 — 달이 끝날 때 실행 (금전 ${Math.round(cost)}${key==='relief'?' · 식량 '+reliefFood:''} 먼저 냄)`};}
  if(mode!=='exec'){N.gold-=cost;if(usesAP(nation))N.ap-=apT;}markBusy(off);gainExp(off,1+apN,c.stat);addMerit(off,(key==='search'?.5:1)*apN);
  let msg='';CMD_MUL=cmdSkillMul(off,key)*FOCUS_MUL[apN];
  switch(key){
    case 'develop':{const cp=agriCap(r),g=cmdGain(off,'pol',7)*(isNorth(r)?.7:1)*devSlow(r.agri);if(r.agri>=cp){msg=`이 땅은 더 개간하기 어렵다 (농업 최대 ${cp}${isNorth(r)?' — 북방의 척박한 땅':''})`;break;}r.agri=Math.min(cp,r.agri+g);msg=`농업 +${g.toFixed(1)}${r.agri>=cp?` (최대 ${cp})`:''}`;break;}
    case 'commerce':{const cp=commCap(r),g=cmdGain(off,'pol',7)*devSlow(r.comm);if(r.comm>=cp){msg=`이 고을의 장사는 더 키우기 어렵다 (상업 최대 ${cp} — 인구가 늘거나 상업에 밝은 태수를 두면 오름)`;break;}r.comm=Math.min(cp,r.comm+g);msg=`상업 +${g.toFixed(1)}${r.comm>=cp?` (최대 ${cp})`:''}`;break;}
    case 'repair':{const g=cmdGain(off,'lead',14);const fh=fortHpOf(r);
      if(fh&&fh.some(x=>x<1)){const a=Math.round(fortAvg(r)*100),ga=Math.round(gateHpOf(r)*100);r.fortHp=fh.map(x=>Math.min(1,Math.round((x+g*.025)*100)/100));if(r.fortHp.every(x=>x>=1))r.fortHp=null;
        msg=`성벽·성문 보수: 내구 ${a}% → ${Math.round(fortAvg(r)*100)}% (성문 ${ga}% → ${Math.round(gateHpOf(r)*100)}%)`;}
      else{r.wall=Math.min(r.maxWall,r.wall+g);msg=`성벽 +${g.toFixed(1)}`;}break;}
    case 'patrol':{const g=cmdGain(off,'war',8);r.order=Math.min(100,r.order+g);msg=`치안 +${g.toFixed(1)}`;break;}
    case 'train':{const g=cmdGain(off,'lead',8)*(specHas(r,'fort')?1.2:1);r.train=Math.min(100,r.train+g);msg=`훈련 +${g.toFixed(1)}`;break;}
    case 'relief':{if(r.tribe)r.tribeAsm=(r.tribeAsm||0)+4*apN;if(mode!=='exec')N.food-=reliefFood;const g=cmdGain(off,'cha',9);r.loyalty=Math.min(100,r.loyalty+g);msg=`민심 +${g.toFixed(1)}`;break;}
    case 'ceremony':{if(r.tribe)r.tribeAsm=(r.tribeAsm||0)+4*apN;const g=cmdGain(off,'cha',10);r.loyalty=Math.min(100,r.loyalty+g);r.order=Math.min(100,r.order+g*.6);msg=`민심 +${g.toFixed(1)}, 치안 +${(g*.6).toFixed(1)}`;break;}
    case 'research':{const t=techOf(nation),T=TECHS[arg],need=techNeed(nation,arg);const mul=1+(r.economy==='철생산'?.5:r.economy==='군수'||r.economy==='수공업'?.25:0)+(r.comm||0)/250;
      const g=cmdGain(off,'int',8)*mul*Math.max(0,1+omR(r,'study'));t.cur=arg;t.prog[arg]=(t.prog[arg]||0)+g;
      if(t.prog[arg]>=need){t.prog[arg]=0;t.lv[arg]=(t.lv[arg]||0)+1;t.cur=null;msg=`「${T.name}」${T.max?` ${t.lv[arg]}단계`:''} 연구를 마쳤다!${T.units?' 이제 '+T.units.map(u=>UT[u].name).join('·')+'을(를) 뽑을 수 있다.':''}${T.gear?' 이제 병기고에서 '+T.gear.map(g=>GEAR[g].name).join('·')+'을(를) 만들 수 있다.':''}`;if(isPlayer(nation))logMsg(`⚒ ${nation}: ${msg}`,'big');}
      else msg=`「${T.name}」 연구 +${g.toFixed(1)} (${Math.floor(t.prog[arg])}/${need})`;break;}
    case 'forge':{const g=cmdGain(off,'war',7);r.train=Math.min(100,r.train+g);r.wall=Math.min(r.maxWall,r.wall+g*.4);msg=`훈련 +${g.toFixed(1)}, 성벽 +${(g*.4).toFixed(1)}`;break;}
    case 'trade':{const g=Math.round(cmdGain(off,'pol',90)*(.6+effDev(r.comm)/100)*(1+omR(r,'trade')));N.gold+=g;r.comm=Math.min(Math.max(r.comm,commCap(r)),r.comm+1);msg=`교역 수입 +${g} 금전`;break;}
    case 'heal':{const inj=G.officers.filter(o=>o.nation===nation&&o.status==='active'&&(o.injured>0||o.sick>0));const hd=hasSkill(off,'medic')?3:2;inj.forEach(o=>{o.injured=Math.max(0,o.injured-hd);if(o.injured<=0)o.injSev=0;if(o.sick>0){o.sick=Math.max(0,o.sick-2);if(Math.random()<.5)o.sickSev=false;}});r.loyalty=Math.min(100,r.loyalty+2);msg=inj.length?`${inj.map(o=>o.name).join('·')} 치료`:'민심 +2';break;}
    case 'engine':case 'ship':{const st=key==='engine'?off.stats.int:off.stats.pol;const n=Math.random()<(st-55)/90+(hasSkill(off,"craft")?.35:0)?2:1;const g=gearOf(r);g[arg]=(g[arg]||0)+n;
      msg=`${GEAR[arg].name} ${n}${key==='ship'?'척':'대'} 완성 (보유 ${g[arg]})`;break;}
    case 'rebuild':{const g=cmdGain(off,'pol',.25);r.damage=Math.max(0,r.damage-g);if(typeof scarMend==='function')scarMend(r,g);msg=`피해 복구 ${Math.round(g*100)}%`;break;}
    case 'search':{const here=G.ronin.filter(p=>p.location===regionId);const chance=.25+ST(off,'cha')/220+(here.length?.25:0)+(hasSkill(off,'talent')?.2:0)+(apN-1)*.2+(nation===G.player&&typeof fameTalent==='function'?fameTalent():0);
      if(Math.random()<chance){const p=here.length?pick(here):makeRoninNear(regionId);G.ronin=G.ronin.filter(x=>x!==p);
        // 플레이어는 찾기만 한다: 등용은 주막의 '등용'에서 따로 찾아가 설득하거나 겨룬다
        if(nation===G.player&&typeof markFound==='function'){G.ronin.push(p);markFound(p,regionId);msg=foundMsg(p);break;}
        const joined=Math.random()<.55+ST(off,'cha')/250;
        if(joined){const o=newOfficer(nation,{name:p.name,role:p.role,stats:p.stats,age:p.age,location:regionId,sprite:spriteFor(nation,p.role,isF(p))});o.busy=true;xgCarry(p,o);msg=`${p.name}(${p.role})을(를) 찾아 등용했다!`;}
        else{G.ronin.push({...p,location:regionId});msg=`${p.name}을(를) 찾았으나 아직 마음을 열지 않았다.`;}}
      else msg='쓸 만한 인재를 찾지 못했다.';break;}
  }
  {const sk=skillsOf(off).find(k=>(SKILLS[k].cmd||[]).includes(key));if(sk&&cmdSkillMul(off,key)>1)msg+=` (${SKILLS[sk].icon} ${SKILLS[sk].name} 특기)`;}
  if(apN>1)msg+=` · 행동력 ${apN} 집중`;CMD_MUL=1;
  return {ok:true,msg};
}
function makeRoninNear(regionId){const used=new Set(G.officers.map(o=>o.name));const role=Math.random()<.4?'책사':'장군';const base=homeKin(R(regionId).owner,'신라');
  return {name:makeName(roninNameNation(R(regionId),base),used),role,base,location:regionId,stats:rollStats(role),age:rint(17,45),sprite:spriteFor(base,role)};}

// 징병: 인구를 병사로. 100명 단위
// to: 어느 부대로 넣을지 — 부대 번호(0부터) · 'new'(새 부대) · 없으면 끝 부대부터
const recruit=(nation,regionId,offId,type,amount,to)=>at(regionId,()=>_recruit(nation,regionId,offId,type,amount,to));
function _recruit(nation,regionId,offId,type,amount,to){
  const r=R(regionId),N=G.nations[nation],off=OFF(offId),ut=UT[type];
  if(!r||r.owner!==nation||!ut)return {ok:false,msg:'징병할 수 없습니다'};
  if(!recruitTypes(nation,r).includes(type))return {ok:false,msg:`${r.displayName}에서는 ${ut.name}을(를) 기를 수 없습니다 (그 병과가 나는 고을에서 뽑으세요)`};
  if(usesAP(nation)&&N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};
  if(!off||(off.busy&&!selfAct(off)))return {ok:false,msg:'담당 인물이 없습니다'};
  amount=Math.floor(amount/10)*10;const lv=hasSkill(off,"levy");const cost=Math.round(ut.cost*amount/100*(lv?.75:1));
  if(amount<=0)return {ok:false,msg:'인원을 정하세요'};
  const ap=usesAP(nation)?recruitAP(amount,lv):0;if(ap>N.ap)return {ok:false,msg:`${fmt(amount)}명을 모으려면 행동력이 ${ap} 필요합니다 (남은 행동력 ${N.ap})`};
  if(N.gold<cost)return {ok:false,msg:lackMsg('gold')};
  if(amount>maxRecruit(r))return {ok:false,msg:'징병 가능한 인구가 부족합니다'};
  N.gold-=cost;N.ap-=ap;markBusy(off);
  if(to!=null){const a=recruitPlace(squadsOf(r,type),amount,to);r.squads=r.squads||{};r.squads[type]=a;}
  const old=r.troops[type]||0;r.pop-=amount;r.levy=Math.max(0,levyOf(r)-amount);r.troops[type]=old+amount;
  const tot=troopsSum(r.troops);r.train=Math.round((r.train*(tot-amount)+30*amount)/Math.max(1,tot));
  // 새 병사가 들어오면 그 부대의 훈련도는 섞여서 묽어진다
  squadsOf(r,type);// 새 병사는 끝 부대에 채워져 그 부대 훈련도만 묽어진다
  r.loyalty=Math.max(0,r.loyalty-amount/400);
  return {ok:true,msg:`${ut.name} ${fmt(amount)}명 징병 (금전 ${fmt(cost)}${ap>1?` · 행동력 ${ap}`:''})`};
}
// 새 병사를 부대에 나눠 넣은 모습 (원래 부대는 바꾸지 않고 새 목록을 돌려준다). 고른 부대가 가득 차면 남은 병사는 새 부대로
function recruitPlace(a,n,to){const o=a.map(x=>({...x})),i=to==='new'?-1:to==null?o.length-1:to,l=o[i];if(l){const c=Math.min(n,Math.max(0,SQUAD_MAX-l.n));if(c>0){l.d=Math.round(l.d*l.n/(l.n+c)*10)/10;l.n+=c;n-=c;}}return o.concat(sqSplitMax(n,0));}
// 징병 인원에 따른 행동력: 500명까지 1, 1,500명까지 2, 그 위로 3
const recruitAP=(n,levy)=>{const f=levy?1.6:1;return n<=500*f?1:n<=1500*f?2:3;};
// ---------- 부대: 병과마다 따로 쌓는 부대 훈련도(0~100)와 고을 특수병 ----------
const drillOf=r=>r.drill||(r.drill={});
// 병사가 고을·군대 사이를 옮겨 갈 때 부대 훈련도는 머릿수로 섞고, 특수병은 들어오는 쪽이 더 많으면 이어진다
function mergeUnits(dst,add,drill,elite,sq){const e=dst.elite||(dst.elite={});
  for(const k in add){const a=add[k]||0;if(a<=0)continue;const o=Math.max(0,(dst.troops[k]||0)-a);// dst.troops에는 이미 더해진 뒤
    const inc=sq&&sq[k]&&sq[k].length?sqScale(sq[k],a):sqSplitMax(a,(drill&&drill[k])||0);
    let cur=sqRaw(dst,k);const cs=sqSum(cur);if(cs!==o)cur=cs>0?sqScale(cur,o):sqSplitMax(o,(dst.drill||{})[k]||0);
    let all=cur.concat(inc);if(!isPlayer(dst.owner))all=sqCompact(all);// 컴퓨터 나라는 부대를 굳이 나눠 두지 않는다
    dst.squads[k]=all;squadsOf(dst,k);
    const ie=elite&&elite[k];if(ie&&a>=o)e[k]=ie;else if(!ie&&e[k]&&a>o)delete e[k];}}
const pickUnits=(r,keys)=>{const d={},e={};for(const k of keys){if(r.drill&&r.drill[k])d[k]=r.drill[k];if(r.elite&&r.elite[k])e[k]=r.elite[k];}return {drill:d,elite:e};};
// 병사를 빼 갈 때: 끝 부대부터 떼어 내고, 떼어 낸 부대(병사 수·부대 훈련도)를 함께 들고 간다
function takeTroops(r,want){const out={troops:{},sq:{},drill:{},elite:{}};for(const k in want||{}){const n=Math.min(Math.floor((want[k]||0)/10)*10,r.troops[k]||0);if(n<=0)continue;
  if(r.elite&&r.elite[k])out.elite[k]=r.elite[k];const l=takeSquads(r,k,n);out.troops[k]=n;out.sq[k]=l;const dv=sqAvg(l);if(dv)out.drill[k]=dv;}return out;}
// 고른 부대를 통째로 떼어 간다: sel = {병과:[부대 번호...]} (지휘관·호흡·훈련도를 그대로 들고 감)
function pickSquadSel(r,sel){const out={};for(const k in sel||{}){const a=squadsOf(r,k);const ix=[...new Set(sel[k]||[])].map(Number).filter(i=>a[i]).sort((x,y)=>x-y);if(ix.length)out[k]=ix;}return out;}
function sqSelTroops(r,sel){const t={};for(const k in sel){const a=squadsOf(r,k);t[k]=sel[k].reduce((s,i)=>s+(a[i]?a[i].n:0),0);}return t;}
function takeSquadSel(r,sel){const out={troops:{},sq:{},drill:{},elite:{}};sel=pickSquadSel(r,sel);
  for(const k in sel){const a=squadsOf(r,k),l=sel[k].map(i=>({...a[i]})),n=sqSum(l);if(n<=0)continue;if(r.elite&&r.elite[k])out.elite[k]=r.elite[k];
    r.squads[k]=a.filter((x,i)=>!sel[k].includes(i));r.troops[k]=(r.troops[k]||0)-n;squadsOf(r,k);out.troops[k]=n;out.sq[k]=l;const dv=sqAvg(l);if(dv)out.drill[k]=dv;}
  return out;}
const eliteOf=r=>r.elite||(r.elite={});
// 고을 특수병: 고을의 땅·산업에 따라 한 병과를 그 고을만의 정예로 키운다 (병과가 맞아야 함)
const SPECIAL_TROOPS={
  mount:{name:'산악 정예',icon:'⛰',cls:['inf','spear','archer','shield'],desc:'험한 산길에 익숙해 걸음이 빠르고 단단하다',mod:{spd:1.15,def:1.15}},
  horse:{name:'초원 기마대',icon:'🐎',cls:['cav','hacav'],desc:'목장에서 고른 말로 돌격이 매섭다',mod:{spd:1.1,charge:1.25,atk:1.1}},
  iron:{name:'철갑대',icon:'🛡',cls:['inf','spear','shield','cav'],desc:'제철 고을의 쇠로 갑옷을 두껍게 둘렀다',mod:{def:1.3,hp:1.15,spd:.95}},
  marine:{name:'수군 정예',icon:'🌊',cls:['inf','archer','spear'],desc:'배와 물가 싸움에 익숙하고 물을 건널 때 지치지 않는다',mod:{atk:1.1,hp:1.1}},
  hunter:{name:'명사수',icon:'🏹',cls:['archer','hacav'],desc:'사냥꾼 출신으로 멀리 정확히 쏜다',mod:{range:1.15,adm:1.2}},
  guard:{name:'성곽 수비대',icon:'🏯',cls:['spear','shield','archer','inf'],desc:'성을 지키는 데 이골이 나 무너지지 않는다',mod:{def:1.2,morale:8}},
  elite:{name:'왕도 친위대',icon:'👑',cls:['inf','spear','cav','archer','shield','hacav'],desc:'도성의 가려 뽑은 군사. 모든 능력이 고르게 높다',mod:{atk:1.1,def:1.1,hp:1.1,morale:5}}
};
function regionSpecial(r){
  if(r.nodeType==='왕도'||(G.nations[r.owner]&&G.nations[r.owner].capital===r.id&&r.terrain==='번화도시'))return 'elite';
  if(r.economy==='목축')return 'horse';if(r.economy==='철생산')return 'iron';if(r.economy==='수렵')return 'hunter';
  if(r.economy==='수산'||r.nodeType==='항구나루')return 'marine';if(r.terrain==='산악마을')return 'mount';
  if(r.terrain==='방어도시'||r.terrain==='변방지')return 'guard';if(r.terrain==='평원마을')return 'horse';
  return null;}
// 특수병 양성 비용: 그 병과 병사 100명마다 금전 60, 행동력 2, 부대 훈련도 50 이상이어야 한다
function eliteCost(r,type){return Math.round((r.troops[type]||0)/100*60);}
const makeElite0=(nation,regionId,offId,type)=>at(regionId,()=>{
  const r=R(regionId),N=G.nations[nation],off=OFF(offId),sp=SPECIAL_TROOPS[regionSpecial(r)];
  if(!r||r.owner!==nation||!sp)return {ok:false,msg:'이 고을에서는 특수병을 기를 수 없습니다'};
  if(!UT[type]||!sp.cls.includes(UT[type].cls))return {ok:false,msg:`${sp.name}로 키울 수 없는 병과입니다`};
  if(!(r.troops[type]>0))return {ok:false,msg:'그 병과 병사가 없습니다'};
  if(eliteOf(r)[type])return {ok:false,msg:'이미 특수병입니다'};
  if((squadsOf(r,type),drillOf(r)[type]||0)<50)return {ok:false,msg:'부대 훈련도가 50 이상이어야 특수병으로 키울 수 있습니다'};
  if(usesAP(nation)&&N.ap<2)return {ok:false,msg:'행동력이 2 필요합니다'};
  if(!off||(off.busy&&!selfAct(off)))return {ok:false,msg:'담당 인물이 없습니다'};
  const cost=eliteCost(r,type);if(N.gold<cost)return {ok:false,msg:lackMsg('gold')};
  N.gold-=cost;if(usesAP(nation))N.ap-=2;markBusy(off);gainExp(off,3,'lead');addMerit(off,2);
  eliteOf(r)[type]=regionSpecial(r);
  return {ok:true,msg:`${UT[type].name} ${fmt(r.troops[type])}명을 ${sp.icon} ${sp.name}(으)로 키웠다! (${sp.desc})`};});
// 부대 훈련: 병과 하나만 골라 집중해서 훈련 (고을 훈련 명령보다 그 부대에 크게 붙는다)
// 부대 훈련: 고른 부대(없으면 그 병과 모든 부대)를 훈련한다. 부대마다 훈련도가 따로 오르고, 낮은 부대일수록 많이 오른다
const drillUnit0=(nation,regionId,offId,type,apN,idx)=>at(regionId,()=>{
  const r=R(regionId),N=G.nations[nation],off=OFF(offId);apN=clampN(Math.floor(apN||1),1,3);
  if(!r||r.owner!==nation||!(r.troops[type]>0))return {ok:false,msg:'훈련할 부대가 없습니다'};
  const a=squadsOf(r,type),ix=(idx&&idx.length?idx:a.map((x,i)=>i)).filter(i=>a[i]&&a[i].d<100);
  if(!ix.length)return {ok:false,msg:'더 훈련할 부대가 없습니다 (훈련도 100)'};
  const men=ix.reduce((s,i)=>s+a[i].n,0);
  if(usesAP(nation)&&N.ap<apN)return {ok:false,msg:`행동력이 ${apN} 필요합니다 (남은 행동력 ${N.ap})`};
  if(!off||(off.busy&&!selfAct(off)))return {ok:false,msg:'담당 인물이 없습니다'};
  const cost=drillCost(men,apN);if(N.gold<cost)return {ok:false,msg:lackMsg('gold')};
  N.gold-=cost;if(usesAP(nation))N.ap-=apN;markBusy(off);gainExp(off,1+apN,'lead');addMerit(off,apN);
  CMD_MUL=cmdSkillMul(off,'drill');const base=cmdGain(off,'lead',8)*FOCUS_MUL[apN];CMD_MUL=1;
  let gm=0;for(const i of ix){const x=a[i],bo=x.c?1+(x.h||0)/400+(x.c===off.id?.15:0):1,g=Math.min(100-x.d,base*(1-x.d/160)*bo);x.d=Math.round((x.d+g)*10)/10;gm+=g*x.n;}gm/=Math.max(1,men);
  r.squads[type]=a;squadsOf(r,type);r.train=Math.min(100,r.train+gm*.15);
  const who=a.length>1&&ix.length===a.length?'모든 부대':ix.map(i=>(i+1)+'부대').join('·');
  return {ok:true,msg:`${UT[type].name} ${who} 훈련도 +${gm.toFixed(1)} (지금 ${ix.map(i=>Math.round(a[i].d)).join('·')})${apN>1?` · 행동력 ${apN} 집중`:''}`};});
const drillCost=(men,apN)=>Math.round((20+men/100*4)*apN);
// 징병 가능 인구 = 그 고을 장정 수(r.levy). 뽑으면 줄고, 달마다 인구의 1.5%쯤 다시 찬다 (민심이 높을수록 많이, 겨울엔 덜)
// 장정은 인구의 12%(징발 특기 태수면 14.4%)까지만 쌓인다
const levyCap=r=>Math.round(r.pop*.12*(gS(r,"levy")?1.2:1));
const levyRefill=r=>Math.round(r.pop*.015*(gS(r,"levy")?1.2:1)*(.6+r.loyalty/125)*(MONTH_SEASON(G.month)==='겨울'?.7:1));
function levyOf(r){if(r.levy==null)r.levy=Math.max(Math.round(levyCap(r)*.4),levyCap(r)-troopsSum(r.troops)*.25);return r.levy=Math.min(r.levy,levyCap(r));}
const maxRecruit=r=>Math.max(0,Math.floor(levyOf(r)/10)*10);

// ---------- 길 찾기 ----------
// 우리 땅만 지나 from에서 to까지 가는 가장 짧은 길 (고을 id 목록)
function ownPath(n,from,to){
  if(from===to)return [from];const prev={[from]:null},q=[from];
  while(q.length){const c=q.shift();for(const nb of neighborsOf(c)){if(nb in prev||R(nb).owner!==n)continue;prev[nb]=c;if(nb===to){const p=[to];let x=c;while(x!=null){p.unshift(x);x=prev[x];}return p;}q.push(nb);}}
  return null;
}
// 적 고을 to를 치러 가는 길: 우리 땅을 지나 to와 맞닿은 고을까지. hops = 지나가야 하는 고을 수(=늦어지는 달 수)
function marchRoute(n,from,to){
  if(R(from).owner!==n)return null;if(neighborsOf(from).includes(to))return {path:[from],hops:0};
  const prev={[from]:null},q=[from];
  while(q.length){const c=q.shift();for(const nb of neighborsOf(c)){if(nb in prev||R(nb).owner!==n)continue;prev[nb]=c;
    if(neighborsOf(nb).includes(to)){const p=[nb];let x=c;while(x!=null){p.unshift(x);x=prev[x];}return {path:p,hops:p.length-1};}q.push(nb);}}
  return null;
}
const travelMonths=hops=>Math.max(0,hops-1);// 이웃은 바로, 그 너머는 한 고을마다 한 달

// 수송: 병력·병기·식량·금전·백성·인물을 우리 땅 어디로든. 이웃은 바로, 멀면 거리만큼 늦게 도착한다
function transfer(nation,from,to,troops,offIds,extra){
  const a=R(from),b=R(to);extra=extra||{};
  if(a.owner!==nation||b.owner!==nation||from===to)return {ok:false,msg:'우리 고을끼리만 옮길 수 있습니다'};
  const path=ownPath(nation,from,to);if(!path)return {ok:false,msg:'우리 땅으로 이어진 길이 없습니다'};
  const eta=travelMonths(path.length-1);
  const cargo={troops:{},gear:{},gold:0,food:0,pop:0};
  {const tk=extra.sqSel&&Object.keys(extra.sqSel).length?takeSquadSel(a,extra.sqSel):takeTroops(a,troops);cargo.troops=tk.troops;cargo.sq=tk.sq;cargo.drill=tk.drill;cargo.elite=tk.elite;}
  
  const ag=gearOf(a);for(const k in extra.gear||{}){const n=Math.min(extra.gear[k]||0,ag[k]||0);if(n>0){ag[k]-=n;cargo.gear[k]=n;}}
  cargo.gold=Math.max(0,Math.min(Math.floor(extra.gold||0),a.gold||0));a.gold-=cargo.gold;
  cargo.food=Math.max(0,Math.min(Math.floor(extra.food||0),a.food||0));a.food-=cargo.food;
  cargo.pop=Math.max(0,Math.min(Math.floor((extra.pop||0)/100)*100,Math.floor(a.pop*.1/100)*100));a.pop-=cargo.pop;
  if(cargo.pop)a.loyalty=Math.max(0,a.loyalty-cargo.pop/800);
  const offs=(offIds||[]).map(OFF).filter(o=>o&&o.location===from&&o.status==='active'&&!o.travel&&(!o.king||extra.allowKing));
  for(const o of offs){if(a.governor===o.id)a.governor=null;o.busy=true;}
  if(!a.governor)a.governor=(officersOf(nation).find(o=>o.location===from&&!offs.includes(o)&&autoGovOK(o,a))||{}).id||null;
  const what=[troopsSum(cargo.troops)?`병력 ${fmt(troopsSum(cargo.troops))}`:'',gearSum(cargo.gear)?gearText(cargo.gear):'',cargo.food?`식량 ${fmt(cargo.food)}`:'',cargo.gold?`금전 ${fmt(cargo.gold)}`:'',cargo.pop?`백성 ${fmt(cargo.pop)}`:'',offs.length?offs.map(o=>o.name).join('·'):''].filter(Boolean).join(', ')||'아무것도';
  if(eta<=0){deliver(nation,to,cargo,offs.map(o=>o.id));return {ok:true,msg:`${a.displayName} → ${b.displayName}: ${what} 도착`};}
  for(const o of offs){o.travel=true;}
  (G.convoys=G.convoys||[]).push({id:++G.seq,nation,from,to,cargo,officers:offs.map(o=>o.id),eta,path});
  return {ok:true,msg:`${a.displayName} → ${b.displayName}: ${what} 출발 (${eta}달 뒤 도착)`};
}
function deliver(nation,to,cargo,offIds){
  let b=R(to);if(b.owner!==nation)b=capOf(nation);if(!b)return;
  /* 인물을 먼저 옮긴다 — 지휘관이 도착해 있어야 맡은 부대가 그대로 이어진다 */
  for(const id of offIds||[]){const o=OFF(id);if(!o||o.status!=='active')continue;o.travel=false;o.location=b.id;if(!b.governor&&autoGovOK(o,b))b.governor=o.id;}

  for(const k in cargo.troops)b.troops[k]=(b.troops[k]||0)+cargo.troops[k];mergeUnits(b,cargo.troops,cargo.drill,cargo.elite,cargo.sq);addGear(gearOf(b),cargo.gear);
  b.gold=(b.gold||0)+cargo.gold;b.food=(b.food||0)+cargo.food;b.pop+=cargo.pop;
}
function stepConvoys(){
  const keep=[];for(const c of G.convoys||[]){c.eta--;if(c.eta<=0){deliver(c.nation,c.to,c.cargo,c.officers);if(isHuman(c.nation))logTo(c.nation,`${c.aid?'원군이':'수송대가'} ${R(c.to).displayName}에 도착했다.`);}else keep.push(c);}
  G.convoys=keep;
}
// 인물만 보내기 (인재 화면·지도에서 여러 명을 한꺼번에)
function sendOfficers(nation,ids,to){
  const groups={};for(const id of ids){const o=OFF(id);if(!o||o.nation!==nation||o.travel||o.marching||o.location===to)continue;(groups[o.location]=groups[o.location]||[]).push(id);}
  const msgs=[];for(const f in groups){const r=transfer(nation,+f,to,{},groups[f],{allowKing:true});if(r.ok)msgs.push(r.msg);else msgs.push(`${R(+f).displayName}: ${r.msg}`);}
  return msgs;
}

// 출정 명령: 병력을 빼서 행군 목록에 넣는다. 달이 끝날 때 전투가 벌어진다.
const orderMarch=(nation,from,to,troops,offIds,gear,foodAmt,sqSel)=>at(from,()=>_orderMarch(nation,from,to,troops,offIds,gear,foodAmt,sqSel));
function _orderMarch(nation,from,to,troops,offIds,gear,foodAmt,sqSel){
  const a=R(from),b=R(to),N=G.nations[nation];
  if(a.owner!==nation)return {ok:false,msg:'우리 고을에서만 출정할 수 있습니다'};
  const route=marchRoute(nation,from,to);
  if(!route)return {ok:false,msg:'우리 땅을 지나 닿을 수 있는 곳이 아닙니다'};
  if(b.owner===nation)return {ok:false,msg:'우리 고을입니다. 수송을 쓰세요'};
  const tr=treaty(nation,b.owner);
  if(tr)return {ok:false,msg:`${b.owner}와(과)는 ${tr} 중입니다. 외교에서 먼저 관계를 끊어야 합니다`};
  if(usesAP(nation)&&N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};
  const sent={};let total=0;if(sqSel){sqSel=pickSquadSel(a,sqSel);const st=sqSelTroops(a,sqSel);for(const k in st)if(st[k]>0){sent[k]=st[k];total+=st[k];}}else for(const k in troops){const n=Math.min(Math.floor((troops[k]||0)/10)*10,a.troops[k]||0);if(n>0){sent[k]=n;total+=n;}}
  if(total<100)return {ok:false,msg:'100명 이상 보내야 합니다'};
  const offs=offIds.map(OFF).filter(o=>o&&o.location===from&&(!o.busy||selfAct(o))&&o.injured<=0);
  if(!offs.length)return {ok:false,msg:'지휘할 장수가 필요합니다'};
  // 실어 갈 군량: 플레이어가 고른 만큼 (없으면 기본), 컴퓨터는 창고의 6할까지
  let food=foodAmt!=null?Math.max(0,Math.round(foodAmt)):marchFoodDefault(sent,route.hops);if(!isPlayer(nation))food=Math.min(food,Math.max(marchFoodNeed(sent,route.hops),Math.round(N.food*.6)));
  if(N.food<food)return {ok:false,msg:`군량이 부족합니다 (싣고 갈 ${fmt(food)}, ${a.displayName} 창고 ${fmt(N.food)})`};
  // 병기·배: 가진 만큼만. 바닷길은 수송선 한 척에 500명
  const ag=gearOf(a),gs={};for(const k in gear||{}){const n=Math.min(Math.floor(gear[k]||0),ag[k]||0);if(n>0&&GEAR[k])gs[k]=n;}
  if(roadType(route.path[route.path.length-1],to)==='해로'){const need=Math.ceil(total/GEAR.transport.carry);if((gs.transport||0)<need)return {ok:false,msg:`바닷길입니다. 수송선이 ${need}척 필요합니다 (보낼 수송선 ${gs.transport||0}척)`};}
  N.food-=food;const tk=sqSel?takeSquadSel(a,sqSel):takeTroops(a,sent);for(const k in gs)ag[k]-=gs[k];
  for(const o of offs){o.busy=true;o.marching=true;if(a.governor===o.id)a.governor=null;}
  if(usesAP(nation))N.ap--;
  // 먼 곳에서 떠나면 지나는 고을 수만큼 늦게 닿는다. 컴퓨터는 달을 넘길 때 출정하므로 한 달 뒤에 닿는다 (그사이 미리 볼 수 있다)
  const delay=route.hops+(G.aiPhase?1:0);
  const m={id:++G.seq,nation,from,to,troops:sent,officers:offs.map(o=>o.id),train:a.train,gear:gs,delay,food,via:route.path,turn:G.turn,drill:tk.drill,elite:tk.elite,sq:tk.sq,byMe:isPlayer(nation)&&!G.aiPhase};
  G.marches.push(m);
  return {ok:true,msg:`${a.displayName}에서 ${b.displayName}(으)로 ${fmt(total)}명 출정${delay?` (${delay}달 뒤 도착)`:' 준비'}`,march:m};
}
function cancelMarch(m){
  const a=R(m.from);if(a.owner===m.nation){for(const k in m.troops)a.troops[k]=(a.troops[k]||0)+m.troops[k];mergeUnits(a,m.troops,m.drill,m.elite,m.sq);addGear(gearOf(a),m.gear);}
  for(const id of m.officers){const o=OFF(id);if(o){o.marching=false;o.busy=false;}}
  at(m.from,()=>{G.nations[m.nation].food+=m.food!=null?m.food:Math.round(troopsSum(m.troops)*.15);});if(isPlayer(m.nation))G.nations[m.nation].ap++;
  G.marches=G.marches.filter(x=>x!==m);
}

// ---------- 외교 ----------
// 선물: 금전·식량·백성·비단을 상대 도읍으로 보낸다 (행동력 1)
// 교역 제안: 금전·식량·비단을 서로 바꾼다 (도읍 창고끼리). 상대는 받는 값이 주는 값보다 넉넉하면 받아들인다
// 값: 금전 1 = 1, 비단 1필 = 8, 식량은 그 나라 형편(몇 달 치가 있나)에 따라 0.2~0.45
function tradeWorth(n,k,v,fw){if(!v)return 0;if(k==='gold')return v;if(k==='silk')return v*8;if(fw)return v*fw;const N=G.nations[n],cap=capOf(n);
  const use=regionsOf(n).reduce((a,r)=>a+popFood(r)+eatOf(r),0)||1,mon=cap?at(cap.id,()=>N.food)/use:3;return v*(mon<2?.45:mon<5?.3:.2);}
// 교역 상대의 창고를 얼마나 아나: live(내통) / report(첩보, 6달) / none. st = 도읍 창고(금전·식량·비단), fw = 상대가 치는 식량 값 (모르면 보통 .3으로 어림)
function tradeKnow(n){const s=nationIntelOf(n);if(s&&s.traitor)return {lv:'live',st:s.stock,fw:null,age:0};if(s){const c=capOf(n),d=c&&intelOf(c.id).d,st=s.stock||(d?{gold:d.gold,food:d.food,silk:null}:null);if(st)return {lv:'report',st,fw:st.fw||.3,age:s.age};}return {lv:'none',st:null,fw:.3,age:0};}
function tradeOdds(n,give,want,fw){const rel=G.nations[n].relations[G.player]||0;const sum=(o,side)=>Object.entries(o).reduce((a,[k,v])=>a+tradeWorth(n,k,v,fw),0);
  const gv=sum(give),wv=sum(want);if(!wv)return gv>0?2:0;return gv/(wv*(1.12-rel/500))*(1+omN(G.player,'dip')*.5);}
function tradeNation(target,give,want){const A=G.nations[G.player],B=G.nations[target];if(!B||!B.alive)return {ok:false,msg:'없는 나라'};
  const cap=capOf(G.player),tc=capOf(target);if(!cap||!tc)return {ok:false,msg:'도읍이 없어 교역할 수 없습니다'};
  const cl=o=>({gold:Math.max(0,o.gold|0),food:Math.max(0,o.food|0),silk:Math.max(0,o.silk|0)});give=cl(give);want=cl(want);
  if(!give.gold&&!give.food&&!give.silk&&!want.gold&&!want.food&&!want.silk)return {ok:false,msg:'주고받을 것을 정하세요'};
  if(A.ap<=0)return {ok:false,msg:'행동력이 없습니다'};if((B.relations[G.player]||0)<-50)return {ok:false,msg:`${cJo(target,'은','는')} 우리와 거래할 생각이 없습니다 (관계가 너무 나쁨)`};
  if(give.gold>at(cap.id,()=>A.gold)||give.food>at(cap.id,()=>A.food)||give.silk>(A.silk||0))return {ok:false,msg:`도읍(${cap.displayName}) 창고에 줄 것이 모자랍니다`};
  if(want.gold>at(tc.id,()=>B.gold)*.6||want.food>at(tc.id,()=>B.food)*.6||want.silk>(B.silk||0)*.6){// 창고 사정을 모르고 물어본 것이면 사신이 헛걸음한다 (거저 떠볼 수 없게)
    if(tradeKnow(target).lv==='live')return {ok:false,msg:`${cJo(target,'이','가')} 그만큼 내줄 여유가 없습니다`};A.ap--;return {ok:false,used:true,msg:`${cJo(target,'이','가')} 그만큼 내줄 여유가 없다며 사신을 돌려보냈다.`};}
  A.ap--;const odds=tradeOdds(target,give,want);const ok=odds>=1||(odds>.85&&Math.random()<(odds-.85)/.15);
  if(!ok){B.relations[G.player]=clampN((B.relations[G.player]||0)-1,-100,100);return {ok:false,used:true,msg:`${cJo(target,'이','가')} 교역 제안을 거절했다. (우리가 더 얹어 주거나 덜 받아야 합니다)`};}
  at(cap.id,()=>{A.gold+=want.gold-give.gold;A.food+=want.food-give.food;});A.silk=(A.silk||0)+want.silk-give.silk;
  at(tc.id,()=>{B.gold+=give.gold-want.gold;B.food+=give.food-want.food;});B.silk=(B.silk||0)+give.silk-want.silk;
  B.relations[G.player]=clampN((B.relations[G.player]||0)+2+Math.max(0,odds-1)*6,-100,100);
  const t=o=>[o.gold&&`금전 ${fmt(o.gold)}`,o.food&&`식량 ${fmt(o.food)}`,o.silk&&`비단 ${fmt(o.silk)}필`].filter(Boolean).join('·')||'없음';
  return {ok:true,msg:`${cJo(target,'과','와')} 교역했다: 준 것 ${t(give)} / 받은 것 ${t(want)}`};}
function giftNation(nation,target,g){const A=G.nations[nation],B=G.nations[target];if(!B||!B.alive)return {ok:false,msg:'없는 나라'};
  const cap=capOf(nation),tc=capOf(target);if(!cap||!tc)return {ok:false,msg:'도읍이 없어 보낼 수 없습니다'};
  g={gold:Math.max(0,g.gold|0),food:Math.max(0,g.food|0),pop:Math.max(0,g.pop|0),silk:Math.max(0,g.silk|0)};
  if(!g.gold&&!g.food&&!g.pop&&!g.silk)return {ok:false,msg:'보낼 것을 고르세요'};
  if(usesAP(nation)&&A.ap<=0)return {ok:false,msg:'행동력이 없습니다'};
  if(g.gold>at(cap.id,()=>A.gold))return {ok:false,msg:`도읍(${cap.displayName}) 창고에 금전이 부족합니다`};if(g.food>at(cap.id,()=>A.food))return {ok:false,msg:`도읍(${cap.displayName}) 창고에 식량이 부족합니다`};if(g.silk>(A.silk||0))return {ok:false,msg:'비단이 부족합니다'};if(g.pop>cap.pop*.1)return {ok:false,msg:'백성은 도읍 인구의 1할까지 보낼 수 있습니다'};
  if(usesAP(nation))A.ap--;
  at(cap.id,()=>{A.gold-=g.gold;A.food-=g.food;});A.silk=(A.silk||0)-g.silk;cap.pop-=g.pop;if(g.pop)cap.loyalty=Math.max(0,cap.loyalty-g.pop/200);
  tc.gold=(tc.gold||0)+g.gold;tc.food=(tc.food||0)+g.food;tc.pop+=g.pop;B.silk=(B.silk||0)+g.silk;
  // 굶주리는 나라에는 식량이, 작은 나라에는 백성이 더 고맙다
  const hungry=B.food<regionsOf(target).reduce((a,r)=>a+popFood(r)+eatOf(r),0)*3;
  const gain=g.gold/30+g.food/(hungry?45:90)+g.pop/40+g.silk*1.5;
  B.relations[nation]=clampN((B.relations[nation]||0)+gain,-100,100);A.relations[target]=clampN((A.relations[target]||0)+3,-100,100);
  const what=[g.gold&&`금전 ${fmt(g.gold)}`,g.food&&`식량 ${fmt(g.food)}`,g.pop&&`백성 ${fmt(g.pop)}`,g.silk&&`비단 ${fmt(g.silk)}필`].filter(Boolean).join('·');
  return {ok:true,msg:`${target}에 ${what}을(를) 보냈다${hungry&&g.food?' (굶주리던 터라 크게 반겼다)':''}. 관계 ${Math.round(B.relations[nation])}`};}
function diplomacy(nation,target,kind,gift=0){
  const A=G.nations[nation],B=G.nations[target];if(!B||!B.alive)return {ok:false,msg:'없는 나라'};
  const apc=typeof apOf==='function'?apOf({truce:'truce',ally:'ally',war:'breakT',vassal:'vassal',annex:'annex'}[kind]||'truce'):1;
  if(usesAP(nation)&&A.ap<apc)return {ok:false,msg:apc>1?`행동력이 ${apc} 필요합니다`:'행동력이 없습니다'};
  if(gift>A.gold)return {ok:false,msg:lackMsg('gold')};
  if(usesAP(nation))A.ap-=apc;
  A.gold-=gift;const rel=B.relations[nation]+gift/30;
  const pow=nationTroops(nation)/Math.max(1,nationTroops(target));
  let ok=false,msg='';const envoy=omN(nation,'dip')+(nationSkill(nation,'envoy')?.12:0)+(nation===G.player&&typeof fameDiplo==='function'?fameDiplo()/100:0);// 명성이 높으면 상대가 더 귀 기울인다
  if(kind==='gift'){B.relations[nation]=clampN(rel,-100,100);A.relations[target]=clampN(A.relations[target]+3,-100,100);return {ok:true,msg:`${target}에 금전 ${fmt(gift)}을(를) 보내 관계가 좋아졌다 (${Math.round(B.relations[nation])})`};}
  if(kind==='truce'){const p=clampN(.25+(rel+20)/120+(pow>1.3?.2:0)-(G.marches.some(m=>m.nation===target)?.2:0)+envoy,0,.95);ok=Math.random()<p;
    if(ok){setTreaty(nation,target,'정전',12);msg=`${target}이(가) 정전을 받아들였다 (12개월)`;}else msg=`${target}이(가) 정전을 거절했다`;}
  if(kind==='ally'){const p=clampN((rel-15)/80+(pow>1?.1:0)+envoy,0,.9);ok=Math.random()<p;
    if(ok){setTreaty(nation,target,'동맹',9999);msg=`${target}과(와) 동맹을 맺었다`;}else msg=`${target}이(가) 동맹을 거절했다`;}
  if(kind==='war'){breakTreaty(nation,target);return {ok:true,msg:`${target}에 선전포고했다`};}
  if(!ok)B.relations[nation]=clampN(B.relations[nation]-3,-100,100);else B.relations[nation]=clampN(rel+10,-100,100);
  return {ok,msg};
}
function setTreaty(a,b,type,months){const until=G.turn+months;G.nations[a].treaties[b]={type,until};G.nations[b].treaties[a]={type,until};}
function breakTreaty(a,b){
  const t=G.nations[a].treaties[b];delete G.nations[a].treaties[b];delete G.nations[b].treaties[a];
  G.nations[b].relations[a]=clampN(G.nations[b].relations[a]-(t?45:15),-100,100);
  if(t)for(const n of NATION_IDS)if(n!==a&&n!==b&&G.nations[n]&&G.nations[n].alive)G.nations[n].relations[a]=clampN(G.nations[n].relations[a]-12,-100,100);
  if(t)logMsg(`${a}이(가) ${b}와(과)의 ${t.type}을 깨뜨렸다. 주변 나라의 신뢰가 떨어졌다.`,'war');
}

// ---------- 컴퓨터 국가 ----------
// 플레이어 나라: 왕으로 하면 내가 없는 고을을 그곳 인물이 방침대로 맡고,
// 장수·책사로 하면 왕(컴퓨터)이 나라를 다스린다 — 다만 나와 내가 있는 고을은 건드리지 않는다
// 새 태수가 닿으면 자리를 넘겨받는다 (먼저 앉아 있던 태수가 그대로 있어도, 내가 다스리는 고을이어도)
function govArrive(n){for(const r of regionsOf(n)){const p=r.govPending&&OFF(r.govPending);if(!p||p.status!=='active'||p.nation!==n||p.travel||p.marching||p.location!==r.id)continue;const g=r.governor&&r.governor!==p.id&&OFF(r.governor);r.governor=p.id;r.govPending=null;logMsg(`🏯 ${cJo(p.name,'이','가')} ${r.displayName}에 닿아 ${g?`${g.name}에게서 태수 자리를 넘겨받았다`:'태수 자리에 올랐다'}.`,'event');}}
function playerNationTurn(){
  const n=G.player,N=G.nations[n];if(!N.alive||N.wander)return;govArrive(n);
  if(isKing()){for(const r of regionsOf(n)){if(!r.governor||!OFF(r.governor)||OFF(r.governor).status!=='active'||OFF(r.governor).nation!==n||OFF(r.governor).location!==r.id)autoGovernor(n,r,true);dutyRegion(n,r);/* 상시 임무를 정한 인재가 먼저 */if(r.id===myRegionId()||r.policy==='manual')continue;delegateRegion(n,r);}return;}
  aiTurn(n,true);spareWork(n);courtOfKing(n);
  // 태수인 나: 내 관할 고을에서 방침을 받은 인물이 일한다
  for(const id of ruleDomain()){const r=R(id);if(r&&r.owner===n){dutyRegion(n,r);if(r.id!==myRegionId()&&r.policy!=='manual')delegateRegion(n,r);}}
}
// 내가 왕이 아닐 때, 금전이 없거나 할 일이 없어 남은 인재들의 행동력: 돈이 들지 않는 작은 일을 스스로 한다 (한 고을에서 같은 일은 한 달에 SPARE_CAP까지)
const SPARE_CAP=3,SPARE_N={patrol:'순찰',train:'훈련',talk:'민정 살피기',farm:'농사 거들기',study:'수련',bond:'교류'};
function spareWork(n){const dom=ruleDomain(),cnt={},by={};let used=0;
  for(const o of officersOf(n)){if(o.id===G.me||o.king||o.status!=='active'||o.travel||o.marching||o.injured>0||!o.location||dom.has(o.location))continue;const r=R(o.location);if(!r||r.owner!==n)continue;const c=by[r.id]=by[r.id]||{};
    while((o.ap||0)>0){o.ap--;used++;const w=[];const add=(k,need)=>{if(need>0&&(c[k]||0)<SPARE_CAP)w.push([k,need]);};
      add('patrol',75-r.order);add('train',troopsSum(r.troops)>0?75-r.train:0);add('talk',65-r.loyalty);add('farm',Math.min(25,(agriCap(r)-r.agri)/2));w.push(['study',12],['bond',5]);
      let x=Math.random()*w.reduce((a,q)=>a+q[1],0),k='study';for(const q of w){x-=q[1];if(x<=0){k=q[0];break;}}c[k]=(c[k]||0)+1;
      if(k==='patrol'){r.order=Math.min(100,r.order+1.1*statFactor(ST(o,'war')));gainExp(o,.5,'war');}else if(k==='train'){r.train=Math.min(100,r.train+statFactor(ST(o,'lead')));gainExp(o,.5,'lead');}
      else if(k==='talk'){r.loyalty=Math.min(100,r.loyalty+.6*statFactor(ST(o,'cha')));gainExp(o,.5,'cha');}else if(k==='farm'){r.agri=Math.min(agriCap(r),r.agri+.7*statFactor(ST(o,'pol'))*devSlow(r.agri));gainExp(o,.5,'pol');}
      else if(k==='bond'){const L=officersOf(n).filter(p=>p!==o&&p.id!==G.me&&p.location===r.id&&p.status==='active');if(L.length)addBond(o,pick(L),2);else k='study';}
      if(k==='study')gainExp(o,1);cnt[k]=(cnt[k]||0)+1;}}
  if(used)logMsg(`우리 인재들이 남은 행동력을 스스로 썼다 — 모두 ${used} (${Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(([k,v])=>SPARE_N[k]+' '+v).join(' · ')}).`);return used;}
// 위임: 그 고을에 쉬는 인물마다 명령 하나씩 (행동력은 쓰지 않는다)
// 태수가 없으면 그곳에서 정치가 가장 높은 인물을 앉힌다
function autoGovernor(n,r,log){
  // 다른 고을에서 임명받아 가는 중인 태수: 도착하면 자리를 맡고, 가는 동안에는 다른 이를 앉히지 않는다
  if(r.govPending){const p=OFF(r.govPending);if(!p||p.status!=='active'||p.nation!==n)r.govPending=null;else if(p.location===r.id&&!p.travel){r.governor=p.id;r.govPending=null;if(log&&isPlayer(n))logMsg(`${p.name}이(가) ${r.displayName}에 닿아 태수 자리에 올랐다.`,'event');return;}else return;}
  if(r.governor){const g=OFF(r.governor);if(g&&g.status==='active'&&g.nation===n&&g.location===r.id)return;r.governor=null;}
  const c=officersOf(n).filter(o=>o.location===r.id&&o.id!==G.me&&!o.king).sort((a,b)=>ST(b,'pol')+ST(b,'cha')/2-ST(a,'pol')-ST(a,'cha')/2)[0];
  if(c){r.governor=c.id;if(log&&isPlayer(n))logMsg(`${c.name}이(가) ${r.displayName}의 태수를 맡았다.`,'event');}}
// 왕(컴퓨터)이 장수·책사인 나를 살핀다: 공적이 쌓이면 태수로 앉힌다 (승진은 rank.js rkMonthly)
function courtOfKing(n){const me=meOf(),k=kingOf(n);if(!me||me.status!=='active'||!k)return;
  const r=R(me.location);if(r&&r.owner===n&&r.governor!==me.id&&r.id!==G.nations[n].capital){const g=r.governor?OFF(r.governor):null;
    if(!me.govNo/* 스스로 자리를 내놓은 뒤에는 내가 청할 때까지 앉히지 않는다 */&&rkLv(me)>=5&&(!g||mrS(me)>mrS(g)+8)&&Math.random()<.2){r.governor=me.id;logMsg(`${k.name}이(가) ${me.name}을(를) ${r.displayName}의 태수로 삼았다. 이웃 고을까지 관할한다.`,'big');}}}
function delegateRegion(n,r){
  const N=G.nations[n],dif=1;const pol=r.policy||'balance';
  const offs=officersOf(n).filter(o=>o.location===r.id&&!o.busy&&!o.travel&&!o.marching&&o.injured<=0&&o.id!==G.me&&!dutyOn(o));/* 상시 임무가 있는 인재는 dutyRegion에서 일한다 */
  const foodYear=N.food+regionsOf(n).reduce((a,x)=>a+regionHarvest(x)*(G.month<=10?2:0),0);
  const canFeed=canFeedOf(n,foodYear);
  // 태수가 그 밑 인물들에게 일을 맡긴다: 태수의 정치가 높을수록 많이, 태수가 없으면 하나만
  const gov=r.governor?OFF(r.governor):null;const cnt=gov&&gov.location===r.id?Math.min(4,1+Math.floor(ST(gov,'pol')/35)):1;
  // 상시 임무를 정하지 않은 인재 가운데 태수가 고른 만큼 고을 방침대로 일한다
  const need=orderNeed(r),used={},fit=new Map(offs.map(o=>[o,fitTop(o,r,pol,need)]));/* 방침에 적성이 맞는 사람부터, 태수는 마지막 */offs.sort((a,b)=>(a===gov?1:0)-(b===gov?1:0)||fit.get(b)-fit.get(a));for(const o of offs.slice(0,cnt))if(!dutyFitWork(n,r,o,canFeed,pol,used))aiDomestic(n,r,o,canFeed,dif,pol);
}
// ---------- 컴퓨터 나라의 외교: 불리하면 화친·동맹·조공으로 강대국에 맞선다 ----------
const realNation=n=>n&&n!=='중립'&&G.nations[n]&&G.nations[n].alive&&!G.nations[n].wander&&!G.nations[n].raider&&regionsOf(n).length>0;
function nationNeighbors(n){const s=new Set();for(const r of regionsOf(n))for(const i of neighborsOf(r.id)){const o=R(i).owner;if(o!==n&&realNation(o))s.add(o);}return s;}
// 힘: 병력 + 동맹 병력의 절반 남짓
function powerOf(n){let p=nationTroops(n);for(const [x,t] of Object.entries(G.nations[n].treaties||{}))if(t.type==='동맹'&&realNation(x))p+=nationTroops(x)*.55;return p;}
const isDiploLog=(...ns)=>ns.some(x=>x===G.player||isMajor(x)||(G.player&&nationNeighbors(G.player).has(x)));
function aiDiplomacy(){G.pendingDiplo=G.pendingDiplo||[];
  for(const n of turnNations()){if(n===G.player&&isKing()||!realNation(n))continue;/* 내가 신하면 왕이 알아서 외교한다 */const N=G.nations[n];if((N.diploT||0)>G.turn)continue;
    const nb=[...nationNeighbors(n)],mine=nationTroops(n);if(!nb.length)continue;
    // 가장 위협적인 이웃: 우리와 조약이 없고, 우리보다 훨씬 세거나 지금 우리를 치러 오는 나라
    const coming=x=>G.marches.some(m=>m.nation===x&&R(m.to).owner===n);
    const threats=nb.filter(x=>!treaty(n,x)).map(x=>({x,ratio:powerOf(x)/Math.max(1,powerOf(n)),coming:coming(x)})).filter(t=>t.ratio>1.4||(t.coming&&t.ratio>1.1)).sort((a,b)=>(b.coming-a.coming)||b.ratio-a.ratio);
    if(!threats.length)continue;const T=threats[0],X=T.x;
    // 1) 같은 적을 두려워하는 나라와 손잡기 (적의 이웃이면서 적보다 약한 나라)
    const partners=NATION_IDS.filter(y=>y!==n&&y!==X&&realNation(y)&&!treaty(n,y)&&!treaty(y,X)&&nationNeighbors(y).has(X)&&powerOf(X)>powerOf(y)*1.1&&(G.nations[y].relations[n]||0)>-40)
      .sort((a,b)=>nationTroops(b)-nationTroops(a));
    if(partners.length&&Math.random()<.3){const y=partners[0];
      if(isHuman(y)){inSeatOf(y,()=>{G.pendingDiplo=G.pendingDiplo||[];if(!G.pendingDiplo.some(d=>d.from===n))G.pendingDiplo.push({from:n,kind:'ally',against:X});});N.diploT=G.turn+4;continue;}
      const rel=G.nations[y].relations[n]||0,p=clampN(.35+rel/150+(powerOf(X)/Math.max(1,powerOf(y))-1)*.25,.08,.85);
      if(Math.random()<p){setTreaty(n,y,'동맹',36);G.nations[n].relations[y]=G.nations[y].relations[n]=Math.max(45,rel+15);if(isDiploLog(n,y,X))logMsg(`🤝 ${n}와(과) ${y}이(가) 강성한 ${X}에 맞서 동맹을 맺었다.`,'war');}
      N.diploT=G.turn+3;continue;}
    // 2) 너무 약하면 강대국에 조공하고 화친(정전)을 청한다
    if(T.ratio>1.8||(T.coming&&T.ratio>1.1)){let gift=Math.min(Math.floor(N.gold*.35),Math.round(150+mine*.08));if(gift<50)gift=0;
      if(isHuman(X)){inSeatOf(X,()=>{G.pendingDiplo=G.pendingDiplo||[];if(!G.pendingDiplo.some(d=>d.from===n))G.pendingDiplo.push({from:n,kind:'truce',gift:gift>=50?gift:0});});N.diploT=G.turn+4;continue;}
      const XN=G.nations[X],busy=NATION_IDS.filter(z=>z!==X&&realNation(z)&&!treaty(X,z)&&nationNeighbors(X).has(z)).length;
      const p=clampN(.15+gift/Math.max(200,nationTroops(X)*.12)+(busy>1?.2:0)+(XN.relations[n]||0)/200-(XN.aggro||.5)*.15,.05,.85);
      if(gift>0){N.gold-=gift;XN.gold+=gift;XN.relations[n]=clampN((XN.relations[n]||0)+gift/25,-100,100);}
      if(Math.random()<p){setTreaty(n,X,'정전',12);if(isDiploLog(n,X))logMsg(`🕊 ${n}이(가) ${X}에 ${gift>0?'금전 '+fmt(gift)+'을(를) 바치고 ':''}화친을 청해 1년 동안 싸움을 멈추기로 했다.`,'war');}
      else if(gift>0&&isDiploLog(n,X))logMsg(`${n}이(가) ${X}에 조공을 바쳤으나 화친은 거절당했다.`);
      N.diploT=G.turn+4;continue;}
    // 3) 싸울 곳이 여럿이면 덜 위험한 쪽과 먼저 정전 (한쪽에 힘을 모은다)
    const fronts=nb.filter(x=>!treaty(n,x));if(fronts.length>=2){const z=fronts.filter(x=>x!==X&&!isHuman(x)).sort((a,b)=>nationTroops(a)-nationTroops(b))[0];
      if(z&&Math.random()<.4){const p=clampN(.3+(G.nations[z].relations[n]||0)/150,.1,.8);if(Math.random()<p){setTreaty(n,z,'정전',12);if(isDiploLog(n,z))logMsg(`🕊 ${n}이(가) ${X}에 맞서려고 ${z}와(과) 정전을 맺었다.`,'war');}N.diploT=G.turn+3;}}}}
// 컴퓨터 나라가 나에게 보낸 외교 제안을 받아들임
function acceptDiplo(d){const n=d.from;if(!realNation(n))return '그 나라가 이미 사라졌습니다';
  if(d.kind==='ally'){setTreaty(n,G.player,'동맹',36);G.nations[n].relations[G.player]=G.nations[G.player].relations[n]=Math.max(50,G.nations[n].relations[G.player]||0);return `${n}와(과) 동맹을 맺었다${d.against?` (${d.against}에 맞서)`:''}.`;}
  if(d.kind==='truce'){setTreaty(n,G.player,'정전',12);if(d.gift){const N=G.nations[n],g=Math.min(d.gift,Math.floor(N.gold));N.gold-=g;const cap=capOf(G.player);if(cap)cap.gold=(cap.gold||0)+g;else G.nations[G.player].gold+=g;return `${n}의 조공 금전 ${fmt(g)}을(를) 받고 1년 동안 정전하기로 했다.`;}return `${n}와(과) 1년 동안 정전하기로 했다.`;}
  return '';}
// 한 나라가 너무 커지면 나머지 컴퓨터 나라들이 손을 잡는다
function aiCoalition(){const alive=NATION_IDS.filter(n=>G.nations[n].alive&&n!=='중립');const big=alive.slice().sort((a,b)=>landN(b)-landN(a));const top=big[0];if(!top||landN(top)<15)return;
  const share=landN(top)/Math.max(1,landAll());
  const weak=big.slice(1).filter(n=>!isHuman(n)&&(isMajor(n)||(share>=.4&&['왜','대가야','금관가야','가야'].includes(n))));for(let i=0;i<weak.length;i++)for(let j=i+1;j<weak.length;j++){const a=weak[i],b=weak[j];if(!treaty(a,b)&&Math.random()<(share>=.4?.35:.15)){setTreaty(a,b,'동맹',24);G.nations[a].relations[b]=G.nations[b].relations[a]=Math.max(40,G.nations[a].relations[b]||0);logMsg(`${a}와(과) ${b}이(가) 커져 가는 ${top}에 맞서 동맹을 맺었다.`,'war');}}}
function aiTurn(n,asPlayer){
  const N=G.nations[n];if(!N.alive||(n===G.player&&!asPlayer))return;
  const dom=asPlayer?ruleDomain():new Set();const myReg=asPlayer?myRegionId():null;
  const regs=regionsOf(n);const offs=()=>officersOf(n).filter(o=>!o.busy&&!o.travel&&o.injured<=0&&o.id!==G.me&&!dom.has(o.location));
  for(const r of regs)if(!dom.has(r.id))autoGovernor(n,r,false);
  const dif=asPlayer?1:DIF().ai;
  if(N.aggro>0||asPlayer)aiAttack(n,N,regs.filter(r=>!dom.has(r.id)),offs,dif);// 출정할 장수를 먼저 고르고, 남은 인물이 내정을 맡는다
  // 내정: 쉬는 인물에게 임무 부여
  // 군량으로 1년을 버틸 수 있는 만큼만 군대를 키운다
  const foodYear=N.food+regs.reduce((a,r)=>a+regionHarvest(r)*(G.month<=10?2:0),0);
  const canFeed=canFeedOf(n,foodYear);
  for(const r of regs){if(dom.has(r.id))continue;
    const here=offs().filter(o=>o.location===r.id);if(!here.length)continue;
    here.forEach((o,i)=>{let k=n===G.player?Math.max(0,o.ap||0):offAPMax(o);let did=false;
      while(k-->0){o.busy=false;const g0=N.gold,t0=troopsSum(r.troops),f0=N.food;aiDomestic(n,r,o,canFeed,dif,'balance');if(N.gold===g0&&troopsSum(r.troops)===t0&&N.food===f0)break;did=true;if(n===G.player)o.ap=Math.max(0,(o.ap||0)-1);}
      o.busy=i===0;});/* 첫 사람은 고을을 지키고, 나머지는 일한 뒤에도 옮겨 갈 수 있다 */
  }
  aiMoves(n,regs,offs,myReg);
  if(!asPlayer)aiPlots(n);
}
// 1년 동안 백성을 먹이고도 군대를 먹일 수 있는가
function canFeedOf(n,foodYear){const popYear=regionsOf(n).reduce((a,r)=>a+popFood(r)*12,0);return (foodYear-popYear)/(.07*12)>nationTroops(n)*1.1;}
// 자동 보급(고을 창고 채우기) · 남겨 둘 금전 · 갖추려는 병력
function autoFill(n,r,o){if(n!==G.player||G.autoSupply===false||o.duty==='rest')return;const cap=capOf(n);if(cap&&cap!==r&&(r.gold||0)<300&&(cap.gold||0)>800){const s=Math.min(300-(r.gold||0),(cap.gold||0)-800);cap.gold-=s;r.gold=(r.gold||0)+s;}}
const domReserve=n=>n===G.player?400+officersOf(n).reduce((a,o)=>{const rk=rankOf(o);return a+(rk?rk.gold:0);},0):0;
const domWant=(r,border,dif,pol)=>NODE_INFO[r.nodeType].troops*wideMul(r,r.owner)*(border?1.6:.8)*dif*(pol==='expand'?1.6:pol==='army'?1.4:['grow','agri','comm','smith','order'].includes(pol)?.7:1);
function aiDomestic(n,r,o,canFeed,dif,pol){
    // 적과 내통한 태수가 있는 고을은 일을 게을리하고 병사도 뽑지 않는다
    const tg=r.governor?OFF(r.governor):null;if(tg&&tg.traitorTo&&tg.traitorTo!==n&&tg.status==='active'&&Math.random()<.8)return;
    const N=G.nations[n];
    // 플레이어 고을을 맡은 인물: 자동 보급이 켜져 있으면 고을 창고가 빌 때 도읍에서 일할 돈을 조금 받아 온다 (도읍엔 800을 남김)
    autoFill(n,r,o);
    if(n===G.player&&o.duty&&o.duty!=='auto'&&dutyHere(r)&&dutyWork(n,r,o))return;// 왕·태수가 정해 준 상시 임무
    // 위임받은 인물은 나라 곳간을 바닥내지 않는다 (녹봉·급료 몫을 남김)
    const reserve=domReserve(n);if(N.gold<reserve)return;
    const border=neighborsOf(r.id).some(id=>R(id).owner!==n&&atWar(n,R(id).owner));
    const tot=troopsSum(r.troops);
    const want=domWant(r,border,dif,pol);
    if(polWork(n,r,o,pol))return;
    // 굶주릴 것 같으면 먼저 밭을 일군다
    if((r.food||0)<(popFood(r)+eatOf(r))*3&&r.agri<agriCap(r)-10&&N.gold>60&&pol!=='army'){doCommand(n,'develop',r.id,o.id);return;}
    if(pol==='defend'&&(r.wall<r.maxWall*.9||fortAvg(r)<.95)&&N.gold>200){doCommand(n,'repair',r.id,o.id);return;}
    if(pol==='grow'&&N.gold>150&&r.loyalty>=40){doCommand(n,r.agri/agriCap(r)<r.comm/commCap(r)?'develop':'commerce',r.id,o.id);return;}
    // 병력이 많이 모자라면(목표의 6할 아래) 곳간이 넉넉하지 않아도 먼저 뽑는다
    const short=tot<want*.6;
    if(canFeed&&tot<want&&N.gold>(short?220:400)+reserve&&maxRecruit(r)>=200){
      const types=recruitTypes(n,r);const spc=types.filter(k=>REGION_UNITS[k]);const t=spc.length&&Math.random()<.45?pick(spc):pick(types.filter(k=>UT[k].cls!=='support'));// 고을 특산 병과를 자주 뽑는다
      recruit(n,r.id,o.id,t,Math.min(maxRecruit(r),Math.floor(aiLevyGold(n,r,o,(N.gold-reserve)*(n===G.player&&isKing()?.25:short?.6:.45))/UT[t].cost*100/10)*10,1000));return;}
    if(r.damage>.15&&N.gold>200){doCommand(n,'rebuild',r.id,o.id);return;}
    // 병기·배: 성을 칠 곳이 이웃이면 투석기·충차, 강 건너 적이 있으면 배
    if(border&&N.gold>900){const g=gearOf(r),foesN=neighborsOf(r.id).map(R).filter(t=>t.owner!==n&&atWar(n,t.owner));
      if(foesN.some(isSiege)&&(g.catapult||0)+(g.ram||0)+(g.ladder||0)<3){const ek=((g.ram||0)<(g.catapult||0)?['ram','catapult','ladder']:['catapult','ram','ladder']).find(k=>techGearOK(n,k));if(ek){doCommand(n,'engine',r.id,o.id,ek);return;}}
      if(hasPort(r)&&N.gold>1200&&foesN.some(t=>TERRAIN_INFO[t.terrain].key==='river'||roadType(r.id,t.id)==='해로')&&SHIP_KEYS.reduce((a,k)=>a+(g[k]||0),0)<4){
        doCommand(n,'ship',r.id,o.id,!(g.transport>0)?'transport':n==='백제'&&Math.random()<.5?'mid':'small');return;}
      if(['왕도','성곽도시','전략요새'].includes(r.nodeType)&&!(g.ballista>0)&&N.gold>1100&&techGearOK(n,'ballista')){doCommand(n,'engine',r.id,o.id,'ballista');return;}
      if(!(g.hwacha>1)&&N.gold>1400&&techLv(n,'t_hwacha')){doCommand(n,'engine',r.id,o.id,'hwacha');return;}}
    if(border&&r.train<70){doCommand(n,'train',r.id,o.id);return;}
    if(r.loyalty<45&&N.food>2000){doCommand(n,'relief',r.id,o.id);return;}
    if(border&&(r.wall<r.maxWall*.7||fortAvg(r)<.85)&&N.gold>200){doCommand(n,'repair',r.id,o.id);return;}
    // 남는 돈으로 개간·상업. 다만 징병할 몫(고을 수 × 30)은 남겨 둔다
    if(N.gold>150+(n===G.player?0:regionsOf(n).length*30))doCommand(n,Math.random()<.5?'develop':'commerce',r.id,o.id);
}
function aiMoves(n,regs,offs,myReg){
  // 장수를 국경으로 보내기
  for(const o of offs()){if(o.king||o.id===G.me)continue;const r=R(o.location);if(!r||r.owner!==n)continue;
    const inner=!neighborsOf(r.id).some(id=>R(id).owner!==n);
    if(inner&&Math.random()<.4){const nb=neighborsOf(r.id).map(R).filter(x=>x.owner===n);if(nb.length){const t=pick(nb);o.location=t.id;if(r.governor===o.id)r.governor=null;if(!t.governor)t.governor=o.id;}}}
  // 안쪽 병력을 국경으로 보내기
  for(const r of regs){if(r.id===myReg)continue;const inner=!neighborsOf(r.id).some(id=>R(id).owner!==n);if(!inner)continue;const tot=troopsSum(r.troops);if(tot<600)continue;
    const nb=neighborsOf(r.id).map(R).filter(x=>x.owner===n).sort((a,b)=>troopsSum(a.troops)-troopsSum(b.troops));if(!nb.length)continue;
    const mv={};for(const k in r.troops)mv[k]=Math.floor(r.troops[k]*.4/10)*10;transfer(n,r.id,nb[0].id,mv,[]);}
}
// 출정: 약한 이웃을 노린다. 맞닿은 여러 고을에서 함께 모여 친다 (같은 목표의 행군은 합류)
function aiAttack(n,N,regs,offs,dif){
  const cands=[];const targets=new Set(),cw=N.coWar&&N.coWar.until>=G.turn?N.coWar:null;/* 국무회의의 출병 결의 */
  for(const r of regs)for(const id of neighborsOf(r.id)){const t=R(id);if(t.owner!==n&&atWar(n,t.owner)&&!graceFrom(n,t.owner)&&!G.marches.some(m=>m.nation===n&&m.to===id))targets.add(id);}
  for(const id of targets){const t=R(id);
    const srcs=neighborsOf(id).map(R).filter(r=>r.owner===n&&troopsSum(r.troops)>=600&&offs().some(o=>o.location===r.id&&!o.king));
    if(!srcs.length)continue;
    const mine=srcs.reduce((a,r)=>a+troopPower(r.troops,r.train)*.8,0);
    const theirs=regionStrength(t)+50;const ratio=mine/theirs;
    // 오래 싸우지 않으면 점점 대담해진다
    const bold=Math.min(.3,(N.idle||0)*.03);
    const want=1.25/dif/(N.aggro)+(isHuman(t.owner)&&isKing()?0:.06)+omThreat(t)-tipOf(n,t)-bold-(cw&&t.owner===cw.t?.25:0)-srcs.reduce((a,r)=>a+(r.governor?bentOf(OFF(r.governor)):0),0)/srcs.length*.12;/* 태수가 전쟁 위주면 대담하게, 내정 위주면 신중하게 */
    if(ratio>want)cands.push({srcs,t,ratio,score:ratio+(cw&&t.owner===cw.t?1:0)+(t.nodeType==='왕도'?.3:0)+(isHuman(t.owner)&&isKing()?.15*dif:0)});}/* 내가 신하면 우리나라도 다른 나라와 똑같이 본다 */
  cands.sort((a,b)=>b.score-a.score);
  let launched=0;
  // 땅이 너무 넓으면 다스리기 바빠 덜 나선다 (한 나라가 혼자 다 먹지 않게)
  const ldN=landN(n),wide=Math.min(1,16/Math.max(1,ldN));
  for(const c of cands){if(launched>=(isMajor(n)&&ldN<=15?2:1))break;if(Math.random()>.6*dif*N.aggro*wide)continue;
    let ok=false;
    for(const r of c.srcs){const leaders=offs().filter(o=>o.location===r.id&&!o.king);if(!leaders.length)continue;
      const send={};for(const k in r.troops)send[k]=Math.floor(r.troops[k]*.8/10)*10;
      // 성을 치러 가면 병기를, 강·바다를 건너면 배를 함께 (수비용 연노는 하나 남긴다)
      const g=gearOf(r),gear={},siege=isSiege(c.t),wet=TERRAIN_INFO[c.t.terrain].key==='river'||roadType(r.id,c.t.id)==='해로';
      for(const k in g){if(!(g[k]>0))continue;const kind=GEAR[k].kind;if(kind==='engine'&&(siege||k==='catapult'||k==='hwacha'))gear[k]=k==='ballista'?Math.max(0,g[k]-1):g[k];if(kind==='ship'&&wet)gear[k]=g[k];}
      if(orderMarch(n,r.id,c.t.id,send,aiLeaders(r,leaders,send).map(o=>o.id),gear).ok)ok=true;}
    if(ok)launched++;}
  N.idle=launched?0:(N.idle||0)+1;
}
// 같은 나라가 같은 곳으로 보낸 행군은 한 군대로 합친다
// 먼저 닿은 군대가 기다리는 중인가: 같은 곳으로 오는 우리 군대가 아직 길 위에 있을 때만
const mComing=m=>G.marches.filter(x=>x!==m&&x.nation===m.nation&&x.to===m.to&&x.delay>0);
const mHold=m=>!!m.hold&&(m.delay||0)<=0&&mComing(m).length>0;
const mWhenT=m=>m.delay>0?m.delay+'달 뒤':mHold(m)?(m.nation===G.player?'본부대를 기다리는 중':'가까이에 머무는 중'):'이번 달 말';
function mergeMarches(list){
  const out=[];
  for(const m of list){const o=out.find(x=>x.nation===m.nation&&x.to===m.to);
    if(!o){out.push({...m,troops:{...m.troops},officers:[...m.officers],gear:{...(m.gear||{})},parts:[{from:m.from,troops:{...m.troops},sq:m.sq}],sq:sqCopy(m.sq)});continue;}
    const a=troopsSum(o.troops),b=troopsSum(m.troops);o.train=Math.round((o.train*a+m.train*b)/Math.max(1,a+b));addGear(o.gear,m.gear);
    for(const k in m.troops){const ok=o.troops[k]||0,mk=m.troops[k]||0;o.drill=o.drill||{};o.drill[k]=Math.round((((o.drill[k]||0)*ok)+((m.drill||{})[k]||0)*mk)/Math.max(1,ok+mk));if((m.elite||{})[k]&&mk>=ok)(o.elite=o.elite||{})[k]=m.elite[k];o.troops[k]=ok+mk;}o.officers.push(...m.officers);o.parts.push({from:m.from,troops:{...m.troops},sq:m.sq});o.sq=o.sq||{};for(const k in m.sq||{})(o.sq[k]=o.sq[k]||[]).push(...m.sq[k].map(x=>({...x})));o.food=(o.food||0)+(m.food||0);}
  return out;
}

// ---------- 자동 전투 (컴퓨터끼리, 또는 플레이어가 고른 경우) ----------
// 란체스터식: 매 회차 서로의 전력에 비례해 손실
function autoBattle(spec){
  const A=JSON.parse(JSON.stringify(spec.att.troops)),D=JSON.parse(JSON.stringify(spec.def.troops));
  const ag=spec.att.gear||{},dg=spec.def.gear||{},river=TERRAIN_INFO[spec.region.terrain].key==='river';
  const lead=o=>o.reduce((a,x)=>Math.max(a,x.stats.lead),40);
  ensureMorale(spec);const am=spec.att.morale,dm=spec.def.morale;
  // 사기가 높으면 더 잘 싸우고, 특기를 가진 장수가 많으면 조금 더 세다
  let aMul=(1+lead(spec.att.officers)/220)*(.75+spec.att.train/200)*(.7+am/200)*skillPower(spec.att.officers)*swornAuto(spec.att.officers)*opiAuto(spec.att.officers);
  // 투석기·충차는 성벽의 힘을 깎는다
  const fa=spec.fortHp?spec.fortHp.reduce((a,b)=>a+b,0)/spec.fortHp.length*(spec.fortHp[FORT_GATE]<=.02?.85:1):1;/* 보수하지 않은 피해 */
  const wall=spec.siege?spec.wall*fa*Math.max(.3,1-(ag.catapult||0)*.12-(ag.ram||0)*.14-(ag.ladder||0)*.1)*.92:0;/* 보병 사다리 */
  // 방어도: 성벽 몫은 투석기·충차가 깎고, 나머지(지형·망루·태수)는 늘 남는다
  const dv=spec.defense!=null?spec.defense:spec.wall*.6+10,wallPart=spec.wall*.6,rest=Math.max(0,dv-wallPart);
  let dMul=(1+lead(spec.def.officers)/220)*(.75+spec.def.train/200)*(1+(spec.siege?wallPart*wall/Math.max(1,spec.wall):wallPart*.25)/120+rest/140)*(.7+dm/200)*skillPower(spec.def.officers)*swornAuto(spec.def.officers)*opiAuto(spec.def.officers);
  // 부대 훈련도·특수병: 머릿수로 가중한 보너스 (특수병 +15%, 부대 훈련도 100이면 +25%)
  const unitBonus=s=>{const t=s.troops||{},n=troopsSum(t);if(!n)return 1;let b=0;for(const k in t)b+=(t[k]||0)*(((s.drill||{})[k]||0)/400+((s.elite||{})[k]?.15:0));return 1+b/n;};
  aMul*=unitBonus(spec.att)*(typeof cmdAuto==='function'?cmdAuto(spec,0):1)*techPowMul(spec.att.nation)*regionAutoMul(spec,0)*(typeof wSharpOn==='function'&&wSharpOn(spec.att.nation)?1.06:1);dMul*=unitBonus(spec.def)*(typeof cmdAuto==='function'?cmdAuto(spec,1):1)*techPowMul(spec.def.nation)*regionAutoMul(spec,1)*(typeof wSharpOn==='function'&&wSharpOn(spec.def.nation)?1.06:1);
  // 사기가 낮은 군대는 일찍 무너진다 (도망병)
  const cold=MONTH_SEASON(battleMonth(spec))==='겨울'?.03:0,aBreak=clampN(.35+(50-am)/250,.2,.55)+cold,dBreak=clampN(.2+(50-dm)/300,.1,.4)+cold;/* 겨울에는 더 일찍 꺾인다 */
  // 강: 배다리 없이 여울로만 건너면 불리하고, 강 위의 배가 많은 쪽이 유리하다
  if(river){aMul*=(ag.transport||0)>0?.97:.88;const nv=g=>(g.patrol||0)*.6+(g.small||0)+(g.mid||0)*2+(g.large||0)*3.5;aMul*=1+clampN((nv(ag)-nv(dg))*.04,-.15,.15);}
  const eng=(g,def)=>{let s=0;for(const k of ['catapult','ballista','hwacha'])s+=(g[k]||0)*GEAR[k].power*(def&&spec.siege&&k==='ballista'?1.4:1);return s*powderMul((def?spec.def:spec.att).nation);};
  const pw=(t,m,g,def)=>(troopPower(t,50)+(troopsSum(t)>0?eng(g,def):0))*m;
  let rounds=0,d0=troopsSum(spec.def.troops),mix=null;const LT=lateOf(spec);
  while(troopsSum(A)>0&&troopsSum(D)>0&&rounds<30){
    rounds++;if(rounds===LATE_R&&LT.length){for(const l of LT)for(const k in l.troops)D[k]=(D[k]||0)+l.troops[k];mix={...D};d0+=lateMen(LT);}/* 늦게 닿은 원군이 뛰어든다 */const pa=pw(A,aMul,ag),pd=pw(D,dMul,dg,true);
    const lossA=pd*.09*rnd(.8,1.2),lossD=pa*.09*rnd(.8,1.2);
    shave(A,lossA);shave(D,lossD);
    const ta=troopsSum(A),td=troopsSum(D);
    if(ta<troopsSum(spec.att.troops)*aBreak||td<d0*dBreak)break;
  }
  const win=pw(A,aMul,ag)>pw(D,dMul,dg,true)*1.05&&troopsSum(A)>0?'att':'def';
  // 지는 쪽은 퇴각하며 더 잃는다
  if(win==='att')shave(D,troopsSum(D)*.5);else shave(A,troopsSum(A)*.3);
  // 병기·배도 잃는다: 이긴 쪽은 조금, 진 쪽 병기는 절반쯤 (배는 덜)
  const attGear=lossGear(ag,win==='att'?.1:.5,win==='att'?.08:.3),defGear=lossGear(dg,win==='def'?.1:.5,win==='def'?.08:.3);
  let late;if(mix){late={};const D1={...D};for(const l of LT){const o=late[l.cid]={};for(const k in l.troops){const n=Math.min(D[k]||0,Math.round((D1[k]||0)*l.troops[k]/Math.max(1,mix[k])/10)*10);o[k]=n;D[k]-=n;}}}
  return {...(late?{late}:{}),winner:win,att:A,def:D,auto:true,offCas:[],attGear,defGear,wallLeft:spec.siege?Math.max(.2,1-((ag.catapult||0)*.08+(ag.ram||0)*.1)-rnd(.05,.2)):null};
}
function lossGear(g,fe,fs){const o={};for(const k in g||{}){let n=g[k]||0;const f=GEAR[k]&&GEAR[k].kind==='ship'?fs:fe;for(let i=0;i<(g[k]||0);i++)if(Math.random()<f)n--;if(n>0)o[k]=n;}return o;}
// 해산: 병사를 집으로 돌려보낸다 (행동력 없음). 고을이면 인구로 돌아가고 민심이 조금 오른다 · rid가 없으면 방랑군
function disbandTroops(rid,want){const N=G.nations[G.player];const r=rid?R(rid):null;const t=r?r.troops:(N.band||(N.band={}));
  if(r&&r.owner!==G.player)return {ok:false,msg:'우리 고을이 아닙니다'};const done={};let men=0;
  for(const k in want){const n=Math.min(Math.floor((+want[k]||0)/10)*10,t[k]||0);if(n<=0)continue;t[k]-=n;if(!t[k])delete t[k];done[k]=n;men+=n;}
  if(!men)return {ok:false,msg:'해산할 병사를 정하세요'};const sg=Math.round(upkeep(done)),sf=Math.round(foodUse(done));
  if(r){r.pop+=men;r.loyalty=Math.min(100,r.loyalty+Math.min(4,men/400));r.levy=Math.min(levyCap(r),levyOf(r)+Math.round(men*.5));}
  const what=Object.entries(done).map(([k,n])=>`${UT[k]?UT[k].name:k} ${fmt(n)}`).join('·');
  return {ok:true,msg:`${r?r.displayName+': ':''}${what} — 병사 ${fmt(men)}명을 해산해 ${r?'고향으로 돌려보냈다 (인구 +'+fmt(men)+')':'흩어 보냈다'}. 매달 금전 ${fmt(sg)}·식량 ${fmt(sf)}이(가) 덜 든다.`};}
function shave(t,loss){const tot=troopsSum(t);if(tot<=0)return;const f=Math.max(0,1-loss/tot);for(const k in t)t[k]=Math.max(0,Math.floor(t[k]*f/10)*10);}

// ---------- 달 끝내기 ----------
// battleRunner(spec) -> Promise<result> : 플레이어가 낀 전투는 화면에서 치른다
async function endTurn(battleRunner,notify){
  // 0. 인재에게 맡긴 내정을 실행
  sstep(runDeleg);
  // 1. 컴퓨터 명령
  G.aiPhase=true;try{wstep(aiCoalition);mstep(aiDiplomacy);wstep(()=>{for(const n of turnNations())if(n!==G.player)aiTurn(n);});sstep(playerNationTurn);}finally{G.aiPhase=false;}
  sstep(orderMonthly);wstep(allyGarrisonMonthly);sstep(supplyHint);
  // 2. 행군과 전투: 이번 달 닿는 군대만 싸운다 (먼 곳에서 온 군대는 아직 길 위)
  const due=[],wait=[],hold=new Set(G.marches.filter(mHold));for(const m of G.marches){if(hold.has(m))wait.push(m);/* 본부대를 기다린다 */else if((m.delay||0)<=0)due.push(m);else{m.delay--;wait.push(m);}}
  const marches=mergeMarches(due);G.marches=wait;
  wstep(stepConvoys);
  marches.sort((a,b)=>(a.nation===G.player?0:1)-(b.nation===G.player?0:1));
  {const met=meetPairs(marches,wait,hold);if(met.length){if(MPX.on)await mpMarches(met,battleRunner,notify);else for(const m of met)await resolveMarch(m,battleRunner,notify);for(let i=marches.length-1;i>=0;i--)if(marches[i]._gone)marches.splice(i,1);}}/* 마주 오던 군대는 길에서 먼저 싸운다 (naval.js) */
  if(MPX.on)await mpMarches(marches,battleRunner,notify);else for(const m of marches)await resolveMarch(m,battleRunner,notify);
  // 3. 정산
  mstep(monthly);if(typeof wanderMonthly==='function'){sstep(wTripMonthly);mstep(wanderMonthly);mstep(bandsMonthly);}mstep(skillsMonthly);if(typeof govMonthly==='function')wstep(govMonthly);if(typeof fameMonthly==='function')sstep(fameMonthly);
  mstep(()=>{for(const n of turnNations())if(G.nations[n]&&G.nations[n].alive){silkMonthly(n);officersMonthly(n);if(!isPlayer(n))techAI(n);}});
  mstep(healthMonthly);mstep(familyMonthly);mstep(aiCaptives);
  // 4. 사건
  mstep(()=>events());
  // 5. 다음 달
  G.turn++;G.month++;if(G.month>12){G.month=1;G.year++;for(const o of G.officers)o.age++;}
  const onRoad=new Set();for(const m of G.marches)for(const id of m.officers)onRoad.add(id);
  for(const o of G.officers){o.busy=!!o.travel;o.marching=onRoad.has(o.id);if(o.marching)o.busy=true;if(o.injured>0)o.injured--;}
  for(const n of NATION_IDS){const N=G.nations[n];for(const b in N.treaties)if(N.treaties[b].until<=G.turn){delete N.treaties[b];logTo(n,`${b}와(과)의 정전이 끝났다.`,'war');}}
  sstep(()=>refillAP(G.player));
  sstep(checkEnd);
}
async function resolveMarch(m,battleRunner,notify){
  if(m.meet)return resolveMeet(m,battleRunner,notify);
  const t=R(m.to),src=R(m.from);
  const offs=m.officers.map(OFF).filter(Boolean);
  if(!G.nations[m.nation].alive)return;
  // 그사이 우리 땅이 됐으면 합류
  if(m.ally&&(t.owner===m.nation||treaty(m.nation,t.owner)))allyAidReturn(m,m.troops);// 싸우지 않게 되면 동맹 원군은 돌아간다
  if(t.owner===m.nation){offs.forEach(o=>{o.location=t.id;o.marching=false;});/* 먼저 옮겨야 맡은 부대가 이어진다 */for(const k in m.troops)t.troops[k]=(t.troops[k]||0)+m.troops[k];mergeUnits(t,m.troops,m.drill,m.elite,m.sq);addGear(gearOf(t),m.gear);t.food=(t.food||0)+(m.food||0);return;}
  if(treaty(m.nation,t.owner)){returnHome(m,m.troops,m.gear);if(m.food&&src.owner===m.nation)src.food=(src.food||0)+m.food;return;}
  // 내통한 태수: 성문을 열고 자기 군사를 빼돌려 우리 편이 된다
  const tr=traitorGov(t,m.nation);let traitorTroops=null;
  if(tr){traitorTroops={};for(const k in t.troops){const n=Math.floor((t.troops[k]||0)*.3/10)*10;traitorTroops[k]=n;t.troops[k]-=n;}
    tr.nation=m.nation;tr.traitorTo=null;tr.loyalty=70;tr.rank=ranksOf(m.nation)[Math.floor(ranksOf(m.nation).length/2)].id;t.governor=null;addMerit(tr,8);m.officers.push(tr.id);if(isMeAny(tr.id))turncoat(tr,m.nation);
    const us=unitsOf(m.nation),uk=Object.keys(us);
    for(const k in traitorTroops){const kk=us[k]?k:(uk.find(x=>UT[x].cls===UT[k].cls)||uk[0]);m.troops[kk]=(m.troops[kk]||0)+traitorTroops[k];}
    logMsg(`${t.displayName}의 태수 ${tr.name}이(가) 성문을 열고 ${m.nation}군에 붙었다! (내통)`,isPlayer(m.nation)||isPlayer(t.owner)?'big':'war');}
  const merc=mercJoin(t);
  const defOffs=G.officers.filter(o=>o.status==='active'&&o.nation===t.owner&&o.location===t.id&&o.injured<=0&&!o.marching&&!o.travel);/* 다른 고을로 길을 떠난 사람은 끼지 않는다 */
  const defTroops=JSON.parse(JSON.stringify(t.troops));
  const spec={region:t,byMe:!!m.byMe,att:{nation:m.nation,troops:m.troops,drill:m.drill||{},sq:m.sq||null,elite:m.elite||{},officers:tr?offs.concat([tr]):offs,train:m.train,gear:{...(m.gear||{})},food:m.food!=null?Math.round(m.food):null},def:{nation:t.owner,troops:defTroops,drill:{...(t.drill||{})},elite:{...(t.elite||{})},officers:defOffs,train:t.train,gear:{...gearOf(t)},food:Math.round(t.food||0)},
    siege:isSiege(t)&&!tr,gateOpen:!!tr,wall:tr?Math.round(t.wall*.3):t.wall,fortHp:!tr&&fortHpOf(t)?t.fortHp.slice():null,defense:tr?Math.round(defenseOf(t)*.3):defenseOf(t),terrainDef:t.terrain==='산악마을'?1.15:1.05,from:src,sea:roadType(...lastLeg(m))==='해로'};
  spec.naval=spec.sea&&!spec.siege;/* 성을 치는 상륙은 공성전, 그 밖의 바닷길은 해전 */
  ensureMorale(spec);if(troopsSum(defTroops)>0)lateFill(spec);/* 한 달 거리까지 온 원군 (latearmy.js) */
  let res;
  if(troopsSum(defTroops)<=0){res={winner:'att',att:m.troops,def:{},auto:true,offCas:[],bloodless:true,attGear:{...(m.gear||{})},defGear:{...gearOf(t)}};}
  else if(m.nation===G.player||t.owner===G.player||seenMarch(m))res=await battleRunner(spec);// 우리 전투와 눈에 보이는 이웃 전투 (관전을 고를 수 있다)
  else res=autoBattle(spec);
  if(m.ally){res.att={...res.att};allyAidReturn(m,res.att);}// 동맹 원군: 살아남은 만큼 제 나라로
  const late=latePre(spec,res);if(typeof battleFame==='function')battleFame(spec,res);applyBattle(spec,res,m);if(merc)mercLeave(t,merc,res);if(t.allyG)allyGarrisonSettle(t);latePost(spec,res,late);
  if(notify)notify(spec,res);
}
function mercJoin(t){const N=G.nations[G.player],me=meOf();if(!N||!N.wander||!N.merc||N.merc.by!==t.owner||!me||me.location!==t.id||me.status!=='active'||me.travel)return null;
  const add={...(N.band||{})};if(!troopsSum(add))return null;const total=troopsSum(t.troops)+troopsSum(add);for(const k in add)t.troops[k]=(t.troops[k]||0)+add[k];N.band={};logMsg(`용병 계약에 따라 우리 방랑군이 ${t.displayName} 수비에 나섰다.`,'big');return {add,total};}
function mercLeave(t,mc,res){const N=G.nations[G.player],band={};
  if(t.owner===N.merc.by){const ratio=clampN(troopsSum(t.troops)/Math.max(1,mc.total),0,1);for(const k in mc.add){const n=Math.min(t.troops[k]||0,Math.round(mc.add[k]*ratio/10)*10);t.troops[k]-=n;band[k]=n;}if(typeof addFame==='function')addFame(meOf(),3,`용병으로 ${t.displayName}을(를) 지킴`);}
  else{for(const k in mc.add)band[k]=Math.round(mc.add[k]*.3/10)*10;wLeave(t.owner);}
  N.band=band;logMsg(`${t.displayName} 싸움을 마친 우리 방랑군: ${fmt(troopsSum(band))}명 남음.`,'big');}
// 공성전: 왕도·성곽도시는 성벽 25 이상, 전략요새는 성벽을 60 이상 쌓았을 때
// 방어도: 성벽·거점 종류(성문·망루)·지형·태수·훈련을 합친 수비의 단단함 (0~100)
const NODE_DEF={'왕도':18,'성곽도시':14,'전략요새':22,'항구나루':6};const TERRAIN_DEF={'산악마을':16,'방어도시':12,'강가마을':8};
function defenseOf(r){return Math.round(clampN(wallEff(r)*.6+(NODE_DEF[r.nodeType]||4)+(TERRAIN_DEF[r.terrain]||0)+(r.governor?4:0)+r.train*.06-r.damage*15+(tribeHome(r)?25:sanHome(r)?14:0),0,100));}
// 초원과 숲의 부족은 제 땅에서 강하다: 낯선 군대는 길을 잃고 군량이 끊긴다
// 고구려: 들을 비우고 산성에 들어가 지킨다 (청야)
const sanHome=r=>r.owner==='고구려'&&['산악마을','방어도시','변방지'].includes(r.terrain);
const tribeHome=r=>r.id>38&&(TRIBES.includes(r.owner)||r.owner==='물길');
const towersOf=r=>Math.min(6,Math.floor(r.wall/18)+(['왕도','전략요새'].includes(r.nodeType)?1:0));
const isSiege=t=>['왕도','성곽도시'].includes(t.nodeType)?t.wall>=25:t.nodeType==='전략요새'&&t.wall>=60;
function returnHome(m,troops,gear){const src=R(m.from);if(m.ally)allyAidReturn(m,troops);
  // 병기·배는 떠나온 고을(그곳을 잃었으면 우리 땅 아무 곳)으로
  const gd=src.owner===m.nation?src:regionsOf(m.nation)[0];if(gd)addGear(gearOf(gd),gear);
  // 합류한 군대는 떠나온 고을마다 보낸 만큼 나눠 돌아간다
  if(m.parts&&m.parts.length>1){for(const k in troops){const sent=m.troops[k]||0;if(!sent)continue;let left=troops[k]||0;
      m.parts.forEach((p,i)=>{const r=R(p.from);const share=i===m.parts.length-1?left:Math.floor((troops[k]||0)*(p.troops[k]||0)/sent/10)*10;left-=share;
        const dest=r.owner===m.nation?r:src.owner===m.nation?src:null;if(dest&&share>0){dest.troops[k]=(dest.troops[k]||0)+share;mergeUnits(dest,{[k]:share},m.drill,m.elite,{[k]:(p.sq&&p.sq[k])||null});}});}}
  else if(src.owner===m.nation){for(const k in troops)src.troops[k]=(src.troops[k]||0)+(troops[k]||0);mergeUnits(src,troops,m.drill,m.elite,m.sq);}
  for(const id of m.officers){const o=OFF(id);if(!o)continue;o.marching=false;if(src.owner===m.nation)o.location=src.id;else{const own=regionsOf(m.nation)[0];if(own)o.location=own.id;}}}
function battleToll(spec,res){
  const att=spec.att.nation,def=spec.def.nation;
  if(!res.bloodless){updateStreak(res.winner==='att'?att:def,res.winner==='att'?def:att);for(const o of spec.att.officers){gainExp(o,res.winner==='att'?8:4,expFight(o));battleInsight(o,spec,'att',res.winner==='att');}for(const o of spec.def.officers){gainExp(o,res.winner==='def'?8:4,expFight(o));battleInsight(o,spec,'def',res.winner==='def');}}
  // 인물 피해 (실시간 전투에서 장수 병사 그림이 쓰러진 경우)
  for(const c of res.offCas||[]){const o=OFF(c.id);if(!o)continue;
    if(c.fate==='dead'){const foe=o.nation===att?def:att;if(o.king){kill(o,'싸움터에서 전사했다',foe);continue;}kinMourn(o,foe,30);o.status='dead';o.died={t:G.turn,y:G.year,m:G.month,a:o.age,why:`${foe&&foe!=='중립'?cJo(foe,'과','와')+'의 싸움에서':'싸움터에서'} 전사했다`,by:foe};logMsg(`${o.nation}의 ${o.name}이(가) 전사했다.`,'war');}
    else if(c.fate==='injured'){wound(o,Math.random()<.3);}
    else if(c.fate==='captured'){capture(o,c.by);if(o.status==='captive')logMsg(`${o.nation}의 ${o.name}이(가) 사로잡혔다.`,'war');}}
  // 자동 전투: 장수도 다치거나 죽을 수 있다
  if(res.auto&&!res.bloodless){const side=(offs,lost)=>{for(const o of offs){if(o.status!=='active')continue;const x=Math.random()*(o.id===G.me?2:1);if(x<(lost?.035:.01))kill(o,'싸움터에서 전사했다',o.nation===att?def:att);else if(x<(lost?.2:.08))wound(o,Math.random()<.3);}};side(spec.att.officers,res.winner!=='att');side(spec.def.officers,res.winner!=='def');}
  // 함께 싸운 장수끼리 친해진다
  for(const side of [spec.att.officers,spec.def.officers])for(let i=0;i<side.length;i++)for(let j=i+1;j<side.length;j++)addBond(side[i],side[j],(res.winner==='att')===(side===spec.att.officers)?5:2);
  // 공적
  const mw=res.bloodless?3:spec.siege?10:7;for(const o of spec.att.officers)addMerit(o,res.winner==='att'?mw:-1);for(const o of spec.def.officers)addMerit(o,res.winner==='def'?6:-1);
}
function applyBattle(spec,res,m){
  const t=spec.region,att=spec.att.nation,def=spec.def.nation;
  battleToll(spec,res);
  // 남은 군량: 실시간 전투는 싸운 만큼 줄어든 양, 자동 전투는 반 달 치를 먹은 것으로
  const attFood=spec.att.food==null?0:Math.max(0,Math.round(res.attFood!=null?res.attFood:spec.att.food-foodUse(spec.att.troops)*(res.bloodless?0:.5)));
  if(res.defFood!=null&&!res.bloodless)t.food=Math.max(0,Math.round(res.defFood));
  t.troops={};
  const attG=res.attGear||spec.att.gear||{},defG=res.defGear||spec.def.gear||{};
  if(res.winner==='att'){
    // 함락한 성의 병기·배는 절반쯤 거둔다
    const cap={};for(const k in defG){const n=Math.floor((defG[k]||0)*.5+Math.random()*.5);if(n>0)cap[k]=n;}
    t.gear=addGear({...attG},cap);
    const prev=def;
    // 패한 쪽 장수: 이웃 아군 고을로 달아나거나 붙잡힘
    for(const o of spec.def.officers){if(o.status!=='active')continue;
      const flee=neighborsOf(t.id).map(R).filter(x=>x.owner===prev);
      if(o.king&&flee.length){o.location=flee[0].id;continue;}
      if(flee.length&&Math.random()<.75)o.location=pick(flee).id;
      else{capture(o,att);if(o.status==='captive')logMsg(`${prev}의 ${o.name}이(가) ${att}군에 사로잡혔다.`,'war');}}
    for(const o of G.officers)if(o.status==='active'&&o.nation===prev&&o.location===t.id){const flee=regionsOf(prev).filter(x=>x.id!==t.id);if(flee.length)o.location=flee[0].id;}
    t.food=Math.max(0,(t.food||0)*.6)+attFood;t.gold=Math.max(0,(t.gold||0)*.6);// 창고는 불타고 남은 것을 거둔다 + 싣고 온 군량은 새 고을 창고로
    t.owner=att;t.troops=res.att;t.drill={...(m.drill||{})};t.squads={};for(const k in t.troops){if(!((t.troops[k]||0)>0))continue;let l=m.sq&&m.sq[k]&&m.sq[k].length?sqScale(m.sq[k],t.troops[k]):sqSplitMax(t.troops[k],(m.drill||{})[k]||0);if(!isPlayer(att))l=sqCompact(l);t.squads[k]=l;}/* 지휘관이 아래에서 이 고을로 옮긴 뒤에 맞춘다 */t.elite={...(m.elite||{})};t.governor=null;
    if(!G.nations[att].capital||R(G.nations[att].capital).owner!==att)G.nations[att].capital=t.id;
    if(!kingOf(att)||kingOf(att).status!=='active'){const used=new Set(G.officers.map(o=>o.name));const ch=newOfficer(att,{name:makeName(NAME_PARTS[att]||NATION_NAMESTYLE[att]||KR_NAMEBASE[att]?att:'고구려',used),role:'왕',king:true,stats:{lead:rint(50,75),war:rint(60,88),int:rint(25,55),pol:rint(20,50),cha:rint(45,75)},age:rint(25,45),loyalty:100,location:t.id});ch.merit=30;ch.health=85;G.nations[att].ruler=ch.id;logMsg(`${att}의 우두머리 ${ch.name}이(가) ${t.displayName}에 자리 잡고 나라를 세웠다!`,'war');}t.loyalty=Math.max(25,t.loyalty-25);t.conqTurn=G.turn;t.order=Math.max(20,t.order-20);
    t.damage=Math.min(.9,t.damage+(res.bloodless?.02:spec.siege?.3:.15));t.train=Math.round(spec.att.train*.9);
    if(spec.siege)fortAfter(t,res);
    for(const o of spec.att.officers)if(o.status==='active'){o.location=t.id;o.marching=false;if(!t.governor&&autoGovOK(o,t))t.governor=o.id;}
    // 플레이어가 점령했으면 (왕이거나 내가 함께 간 출정) 다음 달 처음에 주둔 병력·장수·태수를 묻는다. 그때까지는 위의 기본값
    if(att===G.player&&!G.nations[att].wander&&(isKing()||m.officers.includes(G.me)))(G.pendingConq=G.pendingConq||[]).push({rid:t.id,from:m.from,offs:spec.att.officers.filter(o=>o.status==='active').map(o=>o.id)});
    if(G.nations[att].wander)settleWander(att,t);// 방랑군이 땅을 얻으면 나라가 선다
    logMsg(res.bloodless?`${att}군이 비어 있던 ${t.displayName}에 무혈 입성했다.`:`${att}군이 ${t.displayName}을(를) 함락했다! (${prev})`,isPlayer(att)||isPlayer(prev)?'big':'war');
    if(G.nations[prev].capital===t.id){const rest=regionsOf(prev);if(rest.length){const nc=capNext(prev);G.nations[prev].capital=nc.id;logMsg(`${prev}이(가) ${nc.displayName}(으)로 도읍을 옮겼다.`,'war');}}
    if(!regionsOf(prev).length)destroyNation(prev,att);
  }else{
    t.troops=res.def;t.gear={...defG};if(G.nations[att].wander){wanderDefeat(m,res.att,attFood);}else returnHome(m,res.att,attG);{const home=R(m.from).owner===att?R(m.from):capOf(att);if(home&&attFood)home.food=(home.food||0)+attFood;}// 남은 군량은 떠나온 고을로
    if(spec.siege)fortAfter(t,res);
    t.damage=Math.min(.9,t.damage+.05);
    logMsg(`${t.displayName}에서 ${def}군이 ${att}군을 막아냈다.`,isPlayer(att)||isPlayer(def)?'big':'war');
    if(m.raid&&G.nations[def]&&!G.nations[def].raider){const gv=OFF(t.governor)||G.officers.find(o=>o.nation===def&&o.location===t.id&&o.status==='active');if(gv){addMerit(gv,2);if(typeof addFame==='function')addFame(gv,2,`${t.displayName}에서 ${att}의 노략을 막음`);}t.loyalty=Math.min(100,t.loyalty+3);}
  }
  // 싸운 사이는 관계가 나빠진다
  G.nations[def].relations[att]=clampN(G.nations[def].relations[att]-8,-100,100);
}
function destroyNation(n,by){
  const N=G.nations[n];N.alive=false;
  for(const o of G.officers)if(o.nation===n&&o.status==='active'){
    // 나는 사로잡히지 않으면 살아남아 방랑군으로 다시 일어선다 (checkEnd에서)
    if(o.id===G.me){if(by&&Math.random()<.3)capture(o,by);continue;}
    if(by&&Math.random()<.5){capture(o,by);}else{o.status='ronin';G.ronin.push({name:o.name,role:o.role,base:n,location:pick(G.regions).id,stats:o.stats,age:o.age,sprite:o.sprite});}}
  logMsg(`${n}이(가) 멸망했다.`,'big');
}
// 고을 살림 상수: 세금 가운데 그 고을 몫, 자동 보급으로 채워 주는 일할 밑천, 달마다 거두는 곡식의 몫
const TAX_LOCAL=.8,WORK_FUND=120;// 세금의 8할은 그 고을, 2할은 도읍
const harvestShare=m=>m===9||m===10?.6:.08;// 한 해 합 = 2 (전과 같음): 가을 두 달 1.2 + 나머지 열 달 0.8
// 고을 하나의 다음 달 살림 (상단 표시·내역)
function regionFlow(r){const N=G.nations[r.owner],cap=N&&capOf(r.owner)===r,inc=regionIncome(r)*(cap?1:TAX_LOCAL),up=payOf(r)*(gS(r,'logistics')?.85:1);
  const h=regionHarvest(r)*(1+(r.harvestMod||0)),fIn=h*harvestShare(G.month)+herdFood(r),eat=eatOf(r)*coldMul(r)*horseUpMul(r),pe=popFood(r)*coldMul(r);
  return {cap,inc,up,g:inc-up,fIn,eat,pe,f:fIn-eat-pe,fund:!cap&&r.owner===G.player&&G.autoSupply!==false};}
function monthly(){
  const season=MONTH_SEASON(G.month);
  for(const n of turnNations()){const N=G.nations[n];if(!N.alive)continue;
    let gold=0,food=0,up=0,eat=0,popEat=0;const cap=capOf(n);const regs=regionsOf(n);
    for(const r of regs){
      // 세금: 8할은 그 고을 창고에, 2할은 도읍으로 올라간다 (TAX_LOCAL)
      const inc=regionIncome(r);gold+=inc;r.gold=(r.gold||0)+inc*(r===cap?1:TAX_LOCAL);if(cap&&r!==cap)cap.gold=(cap.gold||0)+inc*(1-TAX_LOCAL)*farTaxMul(r);
      {const h=regionHarvest(r)*(1+(r.harvestMod||0)),f=h*harvestShare(G.month);r.food=(r.food||0)+f;food+=f;}
      // 급료와 군량, 백성의 양식은 그 고을 창고에서
      const u=payOf(r)*(gS(r,"logistics")?.85:1)*horseUpMul(r),e=eatOf(r)*coldMul(r)*horseUpMul(r),pe=popFood(r)*coldMul(r);{const hf=herdFood(r);r.food=(r.food||0)+hf;food+=hf;}r.gold-=u;r.food=(r.food||0)-e-pe;up+=u;eat+=e;popEat+=pe;
      // 인구·민심
      const taxEff=taxLoyalty(N.tax);
      {const lt=loyTarget(r),slow=tribeOf(r)&&lt>r.loyalty&&G.turn-(r.conqTurn==null?-99:r.conqTurn)<12?.5:1;r.loyalty=clampN(r.loyalty+taxEff+(lt-r.loyalty)*.03*slow-(r.damage>.3?.8:0),0,100);}tribeAssimilate(r);
      r.order=clampN(r.order+(55-r.order)*.04+(r.governor?.5:-.5),0,100);
      r.pop=Math.round(r.pop*(1+.0035*(r.loyalty/60)*(1-r.damage)*(season==='겨울'?.4:1)+(r.festUntil>G.turn?.002:0)));
      r.levy=Math.min(levyCap(r),levyOf(r)+levyRefill(r));// 장정이 다시 찬다
      for(const k in r.troops)for(const x of squadsOf(r,k))if(x.c)x.h=Math.min(100,(x.h||0)+6);// 부대 편성·평균 훈련도를 맞추고, 지휘관 밑 호흡이 쌓인다
      r.damage=Math.max(0,r.damage-.006);
      r.wall=Math.max(0,r.wall-.05);
      if(G.month===10)r.harvestMod=0;
    }
    // 행군 중인 군대는 떠나온 고을에서 먹인다
    // 행군 중인 군대: 급료는 떠나온 고을에서, 먹는 것은 싣고 간 군량에서. 군량이 떨어지면 병사가 달아나고 사기가 꺾인다
    for(const m of G.marches.filter(x=>x.nation===n)){const u=upkeep(m.troops),e=foodUse(m.troops)*(m.officers.some(id=>hasSkill(OFF(id),"logistics"))?.75:1)*omEat(m);up+=u;at(m.from,()=>{N.gold-=u;});
      if(m.food==null)m.food=Math.round(e*2);m.food-=e;
      if(m.food<0){m.food=0;m.hungry=(m.hungry||0)+1;const lost=Math.round(troopsSum(m.troops)*.07);shave(m.troops,lost);
        if(isPlayer(n))logMsg(`${R(m.to).displayName}(으)로 가는 군대의 군량이 떨어졌다! 병사 ${fmt(lost)}명이 달아나고 사기가 꺾인다. (수송으로 식량을 보낼 수 없으니 군량을 넉넉히 싣고 떠나세요)`,'war');}
      else m.hungry=0;}
    // 인물·병사가 고을 수에 비해 많으면 관리비·대군 유지비 (도읍 창고에서)
    {const cc=courtCost(n);if(cap&&(cc.gold||cc.food)){cap.gold=(cap.gold||0)-cc.gold;cap.food=(cap.food||0)-cc.food;up+=cc.gold;eat+=cc.food;}if(n===G.player)G.lastCourt=cc;}
    if(n===G.player){G.lastIncome={gold:Math.round(gold),up:Math.round(up),food:Math.round(food),eat:Math.round(eat),popEat:Math.round(popEat)};}
    // 모자란 고을은 도읍 창고에서 실어 온다 (나르는 동안 4분의 1을 잃는다). 도읍도 비면 굶주림
    const hungry=[],broke=[];
    // 플레이어: '도읍 자동 보급'을 끄면 고을마다 완전히 따로 (모자라면 직접 수송). 켜 두면 급료·군량이 모자란 만큼만 도읍이 보내고 보고한다
    let sentG=0,sentF=0;const fed=[];
    for(const r of regs){if(r===cap||(n===G.player&&G.autoSupply===false))continue;
      if(r.food<0){const need=-r.food*1.25,take=Math.min(need,Math.max(0,cap.food||0));cap.food-=take;r.food+=take/1.25;sentF+=take;if(take>0)fed.push(r.displayName);}
      if(r.gold<0){const take=Math.min(-r.gold,Math.max(0,cap.gold||0));cap.gold-=take;r.gold+=take;sentG+=take;if(take>0&&!fed.includes(r.displayName))fed.push(r.displayName);}
      // 플레이어 고을: 창고가 거의 비면 일할 밑천도 조금 (도읍엔 900을 남김)
      if(n===G.player&&r.gold<WORK_FUND&&(cap.gold||0)>500){const t=Math.min(WORK_FUND-r.gold,cap.gold-500);cap.gold-=t;r.gold+=t;sentG+=t;if(!fed.includes(r.displayName))fed.push(r.displayName);}}
    if(n===G.player&&fed.length)logMsg(`도읍 ${cap.displayName}에서 모자란 고을에 보급을 보냈다: ${fed.slice(0,6).join(', ')}${fed.length>6?` 외 ${fed.length-6}곳`:''} (금전 ${fmt(sentG)} · 식량 ${fmt(sentF)}, 나르는 동안 식량 4분의 1을 잃음)`);
    for(const r of regs){
      if(r.food<-1){shave(r.troops,troopsSum(r.troops)*.08);r.pop=Math.round(r.pop*.985);r.loyalty=Math.max(0,r.loyalty-6);r.food=0;hungry.push(r.displayName);}
      if(r.gold<-1){r.loyalty=Math.max(0,r.loyalty-3);r.gold=0;broke.push(r.displayName);}
      r.food=Math.round(r.food);r.gold=Math.round(r.gold);}
    if(n===G.player){if(hungry.length)logMsg(`식량이 떨어져 굶주림: ${hungry.join(', ')} — 병사가 흩어지고 백성이 떠납니다. 수송으로 식량을 보내세요!`,'war');
      if(broke.length)logMsg(`급료를 주지 못함: ${broke.join(', ')} — 민심이 떨어졌습니다.`,'war');}
  }
}
// ---------- 새 나라 (이민족·봉기군·모반한 장수) ----------
const RAIDERS={'말갈':{color:'#7d6a4f',hue:'hue-rotate(160deg) saturate(.6) brightness(.85)',desc:'북쪽 산림의 말갈 부족. 기병으로 변방을 노략질한다.',from:[1,8,9,10,7],yr:[-999,950]},
  '거란':{color:'#8f8f5a',hue:'hue-rotate(80deg) saturate(.7)',desc:'요하 너머 초원의 거란 부족.',from:[1,2,4],yr:[-999,960]},
  '왜':{color:'#c48aa8',hue:'hue-rotate(-150deg) saturate(.9)',desc:'바다 건너 왜의 무리. 남쪽 해안을 노략질한다.',from:[36,37,35,28,32],yr:[-999,900]},
  /* 고려·조선 시대의 노략질 */
  '여진':{color:'#5f9e8f',hue:'hue-rotate(-40deg) saturate(.55)',desc:'두만강 너머의 여진 부족. 말을 달려 변방을 노략질한다.',from:[8,9,15,11,20],yr:[950,9999]},
  '왜구':{color:'#c48aa8',hue:'hue-rotate(-150deg) saturate(.9)',desc:'바다를 떠도는 해적의 무리. 남쪽과 서쪽 해안의 고을을 노략질한다.',from:[36,37,35,28,32,25,16,38],yr:[1220,9999]}};
// 지역에 맞는 옛 나라 이름
function rebelName(r){if(G.year>=900)return lateRebel(r);const y=MAP_DEF.regions[r.id-1].y,x=MAP_DEF.regions[r.id-1].x;const used=new Set(NATION_IDS);
  /* 넓은 지도: 요서·산동, 만주 북쪽, 왜 열도, 그리고 한반도 */
  const pool=x<1000&&y>=1200?['청주 호족','동래 호족','황건 잔당']:x<1300&&y<1200?['오환','요동 호족','해족']:y<700?['동부여','북옥저','숙신']:r.id>=71&&r.id<=74||r.id>=95?['쓰쿠시 호족','이즈모','기비']:y<1080?['동부여','북옥저','졸본 호족']:x>1800&&y<1450?['동예','옥저','실직국']:y>=1420&&x<1760?['마한','침미다례','목지국']:['진한','변한','우산국','소문국','감문국'];
  for(const n of pool)if(!used.has(n))return n;return r.displayName+' 봉기군';}
/* 고려·조선 시대에 들고일어나는 무리 */
function lateRebel(r){const {x,y}=MAP_DEF.regions[r.id-1],used=new Set(NATION_IDS);
  const pool=x<1000&&y>=1200?['산동 의병','동래 호족','홍건 잔당']:x<1300&&y<1200?['흥료국','요동 호족','정안국']:y<1080?['정안국','흥료국','해서여진','동여진']:r.id>=71&&r.id<=74||r.id>=95?['쓰쿠시 호족','이즈모','기비']:r.id===38?['탐라국']:x>1800&&y<1450?['명주 호족','동북 호족']:y>=1420&&x<1760?['완산 호족','나주 호족','공주 의병']:y<1420?['패서 호족','양광 호족']:['사벌 호족','경주 호족','진주 의병'];
  for(const n of pool)if(!used.has(n))return n;return r.displayName+' 봉기군';}
function ensureNation(name,def){
  if(!NATIONS[name]){const hue=def.hue||`hue-rotate(${rint(-170,170)}deg) saturate(.8)`;NATIONS[name]={color:def.color||`hsl(${rint(0,359)},38%,55%)`,dark:def.dark||'#3b3b33',tint:['백제',hue],desc:def.desc||'새로 일어선 세력.',dynamic:true};}
  if(!NATION_IDS.includes(name))NATION_IDS.push(name);
  (G.customNations=G.customNations||{})[name]=NATIONS[name];
  if(!G.nations[name]){G.nations[name]={id:name,gold:0,food:0,tax:1,ap:0,alive:true,relations:{},treaties:{},capital:null,ruler:null,aggro:def.aggro||.6,raider:!!def.raider};
    for(const b of NATION_IDS)if(b!==name){G.nations[name].relations[b]=-30;G.nations[b].relations[name]=-30;}}
  const N=G.nations[name];N.alive=true;bindNation&&bindNation(name);return N;}
// 다른 나라 땅이 새 나라로 떨어져 나간다. 우두머리가 왕이 된다
function foundNation(r,leader,why){const old=r.owner;const name=rebelName(r);const N=ensureNation(name,{});
  r.owner=name;N.capital=r.id;r.loyalty=60;r.order=40;
  let k=leader;if(!k){const used=new Set(G.officers.map(o=>o.name));k=newOfficer(name,{name:makeName(homeKin(old,'백제'),used),role:'왕',stats:{lead:rint(45,75),war:rint(50,85),int:rint(30,65),pol:rint(30,65),cha:rint(50,85)},age:rint(25,45),loyalty:100,location:r.id});}
  if(r.governor&&r.governor!==k.id){const g=OFF(r.governor);if(g&&g.nation===old){const fl=regionsOf(old)[0];if(fl)g.location=fl.id;}}
  k.nation=name;k.king=true;k.role='왕';k.rank=null;k.loyalty=100;k.location=r.id;k.traitorTo=null;k.merit=40;k.health=k.health||80;N.ruler=k.id;r.governor=k.id;
  for(const x of G.officers)if(x.status==='active'&&x.nation===old&&x.location===r.id&&x!==k){const fl=regionsOf(old)[0];if(fl)x.location=fl.id;}
  G.nations[old]&&(G.nations[old].relations[name]=-60);ranksOf(name);
  if(G.nations[old]&&G.nations[old].capital===r.id){const nc=capNext(old);if(nc)G.nations[old].capital=nc.id;}
  if(G.nations[old]&&!regionsOf(old).length)destroyNation(old,name);
  logMsg(`${r.displayName}에서 ${cJo(k.name,'이','가')} ${why} 「${name}」${/[가-힣]/.test(name.slice(-1))&&((name.slice(-1).charCodeAt(0)-0xAC00)%28)?'을':'를'} 세웠다!`,isPlayer(old)?'big':'war');if(typeof MV!=='undefined')MV.overlayKey='';return name;}
// 이민족 침입: 변방에 한 달 앞서 나타나 노략질하러 온다
function raiderEvents(){
  for(const [name,d] of Object.entries(RAIDERS)){if(d.yr&&(G.year<d.yr[0]||G.year>=d.yr[1])||name==='왜구'&&G.nations['대마도']&&!G.nations['대마도'].alive&&Math.random()<.8)continue;/* 대마도가 사라지면 왜구도 드물다 */
    if(realNation(name)&&isHuman(name))continue;/* 사람이 맡은 나라는 제멋대로 노략질하지 않는다 */const targets=raidTargets(name,d).filter(r=>!realNation(name)||!treaty(name,r.owner));if(!targets.length)continue;if(Math.random()>Math.min(.12,.01+targets.length*.006))continue;
    const t=pick(targets);ensureNation(name,{color:d.color,hue:d.hue,desc:d.desc,aggro:.8,raider:true});if(!regionsOf(name).length)G.nations[name].raider=true;
    const size=Math.round((900+Math.random()*1800)*(1+G.turn/240)*(1+Math.min(.6,regionsOf(t.owner).length/60))/10)*10;
    G.marches.push({id:++G.seq,nation:name,from:t.id,to:t.id,troops:splitTroops(name,size),officers:[],train:55,gear:{},delay:1,food:0,via:[t.id],turn:G.turn,raid:true});
    logTo(t.owner,`⚠ ${name}의 무리 약 ${fmt(Math.round(size/500)*500)}명이 ${t.displayName} 변경에 나타났다! 다음 달 쳐들어온다.`,'war');}}
// 자연재해: 메뚜기떼·가뭄·홍수·지진·역병
const CALAMITY={locust:{name:'메뚜기떼',ico:'🦗'},drought:{name:'가뭄',ico:'☀'},flood:{name:'홍수',ico:'🌊'},quake:{name:'지진',ico:'⚡'},plague:{name:'역병',ico:'☠'}};
function calamity(r,k){const mine=r.owner===G.player;let s='';r.calamity={k,until:G.turn+(k==='quake'?1:3)};
  if(k==='locust'){r.harvestMod=Math.min(r.harvestMod||0,-.5);r.agri=Math.max(10,r.agri-5);r.food=Math.round((r.food||0)*.85);s=`${r.displayName}에 메뚜기떼가 덮쳤다! 들판이 쑥대밭이 되어 올해 수확이 반으로 줄어든다.`;
    for(const id of neighborsOf(r.id))if(Math.random()<.3&&!R(id).calamity){const n=R(id);n.harvestMod=Math.min(n.harvestMod||0,-.3);n.calamity={k,until:G.turn+2};if(n.owner===G.player)logMsg(`메뚜기떼가 ${n.displayName}까지 번졌다.`,'war');}}
  if(k==='drought'){r.harvestMod=Math.min(r.harvestMod||0,-.35*(gS(r,'irrigate')?.5:1));r.agri=Math.max(10,r.agri-3);s=`${r.displayName}에 가뭄이 들었다. 올해 수확이 줄 것이다.`;}
  if(k==='flood'){const loss=Math.round(r.pop*.025*(gS(r,'irrigate')?.5:1));r.pop-=loss;r.damage=Math.min(.9,r.damage+.1);r.agri=Math.max(10,r.agri-6);r.food=Math.round((r.food||0)*.8);r.harvestMod=Math.min(r.harvestMod||0,-.2);s=`${r.displayName}에 큰물이 졌다! 창고가 잠기고 집이 쓸려 갔다. (인구 −${fmt(loss)})`;}
  if(k==='quake'){const loss=Math.round(r.pop*.03);r.pop-=loss;r.damage=Math.min(.9,r.damage+rnd(.15,.3));r.wall=Math.max(0,r.wall-rint(8,18));r.loyalty=Math.max(0,r.loyalty-5);s=`${r.displayName}에 땅이 흔들렸다! 성벽과 집이 무너졌다. (인구 −${fmt(loss)}, 성벽 하락)`;}
  if(k==='plague'){const loss=Math.round(r.pop*.05);r.pop-=loss;shave(r.troops,troopsSum(r.troops)*.05);s=`${r.displayName}에 역병이 돌았다. (인구 −${fmt(loss)}, 병사도 쓰러짐) 의원에서 치료하세요.`;}
  if(mine)logMsg(s+' 구휼로 민심을 달래세요.','war');if(typeof calamityEvent==='function')calamityEvent(r,k);}
// 민심이 바닥인 고을: 봉기 → 심하면 떨어져 나가 새 나라를 세운다
function revolts(){
  for(const r of turnRegions()){if(r.owner==='중립'||!G.nations[r.owner]||G.nations[r.owner].capital===r.id||r.id===myRegionId())continue;
    if(r.loyalty>=(tribeOf(r)?25:15)||Math.random()>.2||G.turn-(r.conqTurn==null?-99:r.conqTurn)<4)continue;const tot=troopsSum(r.troops);
    const rebels=Math.round(r.pop*.02*(1-r.loyalty/30));
    if(r.loyalty<10&&rebels>tot*1.2&&Math.random()<.5){const ldr=r.governor?OFF(r.governor):null;const lead=ldr&&ldr.loyalty<40?ldr:null;
      r.troops=splitTroops(r.owner,Math.round(Math.min(rebels,tot+rebels*.5)/10)*10);foundNation(r,lead,lead?'백성과 함께 들고일어나':'봉기한 백성을 이끌고');continue;}
    shave(r.troops,tot*.15);r.order=Math.max(0,r.order-15);r.damage=Math.min(.9,r.damage+.08);scarAdd(r,'riot',.8);
    if(r.owner===G.player)logMsg(`${r.displayName}에서 백성들이 봉기했다! 세금을 낮추거나 구휼하세요. 내버려 두면 떨어져 나가 새 나라를 세웁니다.`,'war');}}
function events(){
  G.pendingEvents=[];if(worldPass()){raiderEvents();westPressure();}revolts();
  if(worldPass())for(const n of NATION_IDS){const N=G.nations[n];if(N&&N.alive&&!N.raider&&!N.wander&&n!=='중립'&&!regionsOf(n).length&&!G.marches.some(m=>m.nation===n))destroyNation(n,null);}
  for(const r of G.regions)if(r.calamity&&r.calamity.until<=G.turn)r.calamity=null;
  // 철마다 재해
  const ss=MONTH_SEASON(G.month);
  for(const r of turnRegions()){if(r.calamity)continue;const ag=r.economy==='농업'||r.agri>55;const river=r.terrain==='강가마을'||TERRAIN_INFO[r.terrain].key==='river';
    if(ss==='여름'&&ag&&Math.random()<.006)calamity(r,'locust');
    else if(G.month>=6&&G.month<=8&&river&&Math.random()<.01)calamity(r,'flood');
    else if(ss==='여름'&&Math.random()<.006)calamity(r,'drought');
    else if(Math.random()<.0015)calamity(r,'quake');
    else if(Math.random()<.002+(r.pop>40000?.002:0))calamity(r,'plague');}
  for(const r of turnRegions()){
    if(Math.random()>.03)continue;
    const mine=r.owner===G.player;const roll=Math.random();let s='';
    if(roll<.25){if((r.harvestMod||0)<0||r.calamity)continue;r.harvestMod=.3;s=`${r.displayName}에 풍년의 조짐이 보인다.`;}
    else if(roll<.5){if(typeof raidOccur==='function')raidOccur(r);continue;}// 도적·산적·해적 습격 (우리 고을이면 삽화와 함께 대응을 고른다)
    else if(roll<.64){if(G.nations[r.owner])G.nations[r.owner].gold+=200;s=`${r.displayName}에 교역단이 들러 금전 200을 남겼다.`;}
    else if(roll<.9){const old=Math.random()<roninRoom()?null:G.ronin.filter(x=>x.location===r.id&&!x.found);if(old&&!old.length)continue;const p=old?pick(old):makeRoninNear(r.id);if(!old)G.ronin.push(p);s=`${r.displayName}의 주막에 ${p.name}(${p.role})이라는 인물이 머문다는 소문이 있다.`;}
    else{r.loyalty=Math.min(100,r.loyalty+6);s=`${r.displayName}의 사찰에서 큰 법회가 열려 민심이 좋아졌다.`;}
    if(mine)logMsg(s,'event');
    // 민심이 바닥이면 봉기
  }
}
// 승리 조건: 천하 통일 — 우리를 섬기지 않는 다른 나라가 하나도 없어야 한다 (우리 속국은 합병하지 않아도 된다. 동맹은 남은 나라로 센다. 주인 없는 중립 고을은 나라가 아니다)
// 왕도 5곳(국내성·평양성·웅진·사비·금성)이나 고을 30곳은 알림만 남기고 게임은 이어진다
const servesUs=(n,p=G.player)=>{for(let i=0,x=n;i<6;i++){x=typeof lordOf==='function'?lordOf(x):null;if(!x)return false;if(x===p)return true;}return false;};// 우리 속국, 또는 속국의 속국
const rivalsLeft=(p=G.player)=>[...new Set(G.regions.map(r=>r.owner))].filter(n=>n&&n!==p&&n!=='중립'&&!servesUs(n,p));
const VICTORY_CAPITALS=[6,13,24,26,33];
function checkEnd(){
  const p=G.player;
  // 땅을 모두 잃어도 내가 살아 있으면(사로잡혀 있어도) 방랑군으로 다시 일어선다
  if(!G.nations[p].alive||!G.nations[p].wander&&!regionsOf(p).length){const me0=meOf();
    if(me0&&(me0.status==='active'||me0.status==='captive')&&typeof fallToWander==='function'){fallToWander(p);return;}
    G.over={win:false,msg:`${p}이(가) 멸망했습니다.`};return;}
  const me=meOf();if(me&&me.status==='captive'&&!G.capWarn){G.capWarn=true;logMsg(`${me.name}이(가) ${me.captor}에 사로잡혔다! 그 나라가 등용·석방·처형 가운데 처분을 정한다 (달마다).`,'big');}if(me&&me.status==='active')G.capWarn=false;
  // 내가 죽으면: 피붙이·친한 인물이 있으면 그 사람으로 이어 간다
  if(me&&me.status==='dead'&&!G.pendingHeir){const hs=heirCandidates(me);if(hs.length){G.pendingHeir=hs.map(h=>h.o.id);G.deadMe=me.id;return;}}
  if(G.pendingHeir)return;
  if(me&&me.status!=='active'&&me.status!=='captive'){G.over={win:false,msg:me.status==='dead'?`${me.name}이(가) 세상을 떠났습니다.`:me.status==='captive'?`${me.name}이(가) 적에게 사로잡혔습니다.`:`${me.name}의 이야기는 여기서 끝납니다.`};return;}
  const caps=VICTORY_CAPITALS.every(id=>R(id).owner===p);const cnt=regionsOf(p).length;
  if(!G.greatN)G.greatN={cap:caps,big:cnt>=30};// 처음부터 넓은 나라는 알리지 않는다
  if(cnt>=30&&!G.greatN.big){G.greatN.big=true;logMsg(`👑 ${cJo(p,'이','가')} 고을 ${cnt}곳을 다스리는 대국이 되었다. 천하 통일까지 남은 나라 ${rivalsLeft(p).length}곳.`,'big');}
  if(caps&&!G.greatN.cap){G.greatN.cap=true;logMsg(`👑 ${cJo(p,'이','가')} 삼국의 왕도를 모두 차지했다. 천하 통일까지 남은 나라 ${rivalsLeft(p).length}곳.`,'big');}
  if(G.unified||!cnt||G.nations[p].wander)return;// 통일 뒤에도 이어서 다스리는 중
  if(!rivalsLeft(p).length)G.over={win:true,msg:regionsOf(p).length<G.regions.length&&G.regions.some(r=>r.owner&&servesUs(r.owner,p))?`${cJo(p,'이','가')} 모든 나라를 아우르거나 속국으로 거느려 천하를 통일했습니다!`:`${cJo(p,'이','가')} 모든 나라를 아울러 천하를 통일했습니다!`};
}

// ---------- 시장 곡물 거래 ----------
// 고을 창고의 금전과 식량을 시장에서 바꾼다. 행동력은 들지 않고, 달마다 거래할 수 있는 양(금전 기준)에 한도가 있다.
// 값: 상업·농업이 높을수록, 가을걷이 뒤일수록 식량이 싸다. 보릿고개(봄~초여름)에는 비싸다. 팔 때는 살 때 값의 6.5할.
const GRAIN_SEASON=m=>m>=9&&m<=11?1.25:m<=2||m===12?.95:m<=6?.8:1;
// 거래를 맡은 인물의 솜씨: 💰상재 +12% · 🏪시전 +8% · 정치가 높으면 조금 더 (0.97~1.3배)
function traderMul(o){if(!o)return 1;return clampN(1+(hasSkill(o,'trade')?.12:0)+(hasSkill(o,'market')?.08:0)+(ST(o,'pol')-60)/800,.97,1.3);}
function traderOf(r){const id=UI&&UI.offPick&&UI.offPick['off-grain'],o=id?OFF(id):null;if(o&&o.status==='active'&&o.location===r.id&&o.nation===G.player)return o;
  return G.officers.filter(x=>x.status==='active'&&x.nation===G.player&&x.location===r.id&&!x.marching).sort((a,b)=>traderMul(b)-traderMul(a))[0]||null;}
function grainRates(r,o){o=o===undefined?traderOf(r):o;const gv=(typeof govSkill==='function'&&(govSkill(r,'trade')||govSkill(r,'market')))?1.05:1,tm=traderMul(o),sk=gv*tm;
  const base=4*(.85+(r.comm||0)/400)*(.9+(r.agri||0)/500)*GRAIN_SEASON(G.month);
  const buy=base*sk;              // 금전 1 → 식량
  const sell=.65/base*Math.min(sk,1.18);// 식량 1 → 금전 (사고팔기를 되풀이해 이득이 나지 않게)
  const silkBuy=Math.max(5,10*(1.1-(r.comm||0)/500)/sk),silkSell=Math.min(6*(.9+(r.comm||0)/500)*sk,Math.max(5,10*(1.1-(r.comm||0)/500)/sk)*.88);// 비단 1필 값 (살 때 / 팔 때)
  return {buy,sell,silkBuy,silkSell,season:GRAIN_SEASON(G.month),skill:gv>1,tm,trader:o};}
function grainCap(r){const o=traderOf(r);return Math.round((400+(r.comm||0)*12)*(1+(traderMul(o)-1)*2));}
function grainLeft(r){const t=G.year*12+G.month;if(r.grainT!==t){r.grainT=t;r.grainV=0;}return Math.max(0,grainCap(r)-(r.grainV||0));}
function grainTrade(rid,kind,amt){const r=R(rid);if(!r||r.owner!==G.player)return {ok:false,msg:'우리 고을에서만 거래할 수 있습니다'};
  amt=Math.floor(+amt||0);if(amt<=0)return {ok:false,msg:'거래할 양을 정하세요'};
  const rt=grainRates(r),left=grainLeft(r);if(left<=0)return {ok:false,msg:'이번 달 이 시장에서 거래할 수 있는 양을 다 썼습니다'};
  if(kind==='buy'){const g=Math.min(amt,Math.floor(r.gold||0),left);if(g<=0)return {ok:false,msg:'창고에 금전이 없습니다'};
    const f=Math.floor(g*rt.buy);r.gold-=g;r.food=(r.food||0)+f;r.grainV=(r.grainV||0)+g;
    return {ok:true,msg:`${r.displayName} 시장: 금전 ${fmt(g)}(으)로 식량 ${fmt(f)}을(를) 샀습니다`};}
  if(kind==='silkBuy'){const n=Math.min(amt,Math.floor(Math.min(r.gold||0,left)/rt.silkBuy));if(n<=0)return {ok:false,msg:'금전이 모자랍니다'};const g=Math.round(n*rt.silkBuy);
    r.gold-=g;G.nations[G.player].silk=(G.nations[G.player].silk||0)+n;r.grainV=(r.grainV||0)+g;return {ok:true,msg:`${r.displayName} 시장: 금전 ${fmt(g)}(으)로 비단 ${n}필을 샀습니다`};}
  if(kind==='silkSell'){const N=G.nations[G.player];const n=Math.min(amt,Math.floor(N.silk||0),Math.floor(left/rt.silkSell));if(n<=0)return {ok:false,msg:'팔 비단이 없습니다'};const g=Math.round(n*rt.silkSell);
    N.silk-=n;r.gold=(r.gold||0)+g;r.grainV=(r.grainV||0)+g;return {ok:true,msg:`${r.displayName} 시장: 비단 ${n}필을 팔아 금전 ${fmt(g)}을(를) 받았습니다`};}
  if(kind==='sell'){const maxF=Math.floor(left/rt.sell);const f=Math.min(amt,Math.floor(r.food||0),maxF);if(f<=0)return {ok:false,msg:'창고에 식량이 없습니다'};
    const g=Math.floor(f*rt.sell);if(g<=0)return {ok:false,msg:'너무 적어서 값을 쳐주지 않습니다'};r.food-=f;r.gold=(r.gold||0)+g;r.grainV=(r.grainV||0)+g;
    return {ok:true,msg:`${r.displayName} 시장: 식량 ${fmt(f)}을(를) 팔아 금전 ${fmt(g)}을(를) 얻었습니다`};}
  return {ok:false,msg:'알 수 없는 거래'};}

// ---------- 저장 ----------
const SAVE_KEY=s=>'samguk-save-'+s;
function saveGame(slot){try{return svPut(slot,svWrap(G));}catch(e){console.error(e);return false;}}// 담는 곳은 store.js
function loadGame(slot){let s=null;try{s=svJSON(svText(slot));}catch(e){console.error(e);}return s?loadText(s):false;}
function loadText(s){try{G=JSON.parse(s);resetDynamicNations();restoreDynamicNations();bindAll();if(typeof roninMerge==='function')roninMerge();G.convoys=G.convoys||[];G.intel=G.intel||{};G.pending=G.pending||[];G.newCaptives=G.newCaptives||[];if(!G.officers.some(o=>o.merit!=null))initOfficerRanks();if(!G.role){G.role='king';G.me=G.nations[G.player].ruler;}return true;}catch(e){return false;}}
function saveInfo(slot){try{const g=svHead(svText(slot));return g?`${g.player} · ${yrT(g.year)}년 ${g.month}월 · 고을 ${g.n}`:null;}catch(e){return null;}}

// 고을 살기 좋은 정도 (사람이 얼마나 모여 사나): 산간·변방·북쪽은 사람이 적고, 남쪽 들판은 많다
// 실제 호구 — 백제 76만 호(660), 고구려 69만 7천 호(668) — 처럼 땅이 넓다고 사람이 많지는 않게. 병력은 이보다 덜 줄인다
const HAB_TER={'변방지':.5,'산악마을':.55,'방어도시':.8,'강가마을':1,'번화도시':1,'평원마을':1.35,'시골마을':1.15},HAB_ECO={'농업':1.2,'목축':.8,'수렵':.7,'군수':.85,'철생산':.95};
// 넓은 고을: 만주·초원·중원·왜는 한 고을이 차지하는 땅이 한반도의 서너 배에서 열 배라, 고을 수만 세면 큰 나라가 턱없이 약해진다.
// 지도에서 차지하는 넓이(칸)만큼 사람과 군사를 늘려 준다 (1~2.2배). 고구려·백제·신라가 쥔 변방은 사람이 드물어 덜 늘어난다
const WIDE_AREA={39:987,40:795,41:932,42:1901,43:3772,44:1531,45:753,52:1300,53:1047,54:2143,55:2536,56:642,57:1302,58:977,60:1471,61:1749,62:2332,63:2784,64:3451,65:2368,66:1655,67:1301,68:1498,69:2088,70:3598,72:1112,73:1548,74:971};
const wideOf=id=>WIDE_AREA[id]?clampN(Math.sqrt(WIDE_AREA[id]/600),1,2.2):1,WIDE_FOOD=150,WIDE_FOLK=8;
for(const d of MAP_DEF.regions)if(d.of||d.area0)WIDE_AREA[d.id]=Math.round(d.area/64);
function wideMul(d,owner,k){const m=wideOf(d.id);return (isMajor(owner)?1+(m-1)*(owner==='고구려'?.6:.35):m)*splitMul(d.id,k);}
// 처음 군사를 먹여 살릴 만큼은 백성이 있어야 한다 (군사 한 명에 백성 여덟, 많아야 본디의 2.5배). 그러지 않으면 큰 군대가 한두 해 만에 굶어 흩어진다
function wideFolk(sc){const big=n=>!!(sc.extra&&sc.extra[n]&&sc.extra[n].troopMul>1);for(const r of G.regions)if((r.id>38||big(r.owner))&&r.owner!=='중립'&&!isMajor(r.owner))r.pop=Math.max(r.pop,Math.round(Math.min(r.pop*2.5,troopsSum(r.troops)*WIDE_FOLK)/100)*100);}
// 작은 나라의 군사: 초원·숲의 부족과 바다 건너 왜는 온 부족이 싸움꾼이라 많다
const minorMen=n=>['거란','돌궐','선비','몽골','북원','실위'].includes(n)?1.9:TRIBES.includes(n)||['물길','왜','일본','왜구'].includes(n)?1.35:.7;
function habOf(d){const ys=MAP_DEF.regions.filter(x=>!x.of).map(x=>x.y),y0=Math.min(...ys),y1=Math.max(...ys),south=clampN((d.y-y0)/Math.max(1,y1-y0),0,1);
  return (HAB_TER[d.terrain]||1)*(HAB_ECO[d.economy]||1)*(.75+.35*south);}

// ---------- 부대 편성: 병과마다 여러 부대. 부대마다 병사 수와 부대 훈련도를 따로 갖는다 ----------
// r.squads[병과] = [{n:병사 수, d:부대 훈련도 0~100}]. r.drill[병과]는 그 병과 부대들의 평균 (보기·자동 전투·특수병 조건)
// 병사 수가 바뀌면 저절로 맞춘다: 늘면 끝 부대부터 채우고(새 병사라 그 부대 훈련도가 묽어짐) 넘치면 훈련도 0인 새 부대, 줄면(전사·탈영) 부대마다 고르게 줄인다
const SQUAD_MAX=1000;
const sqSum=a=>a.reduce((s,x)=>s+x.n,0);
const sqAvg=a=>{const n=sqSum(a);return n?Math.round(a.reduce((s,x)=>s+x.n*x.d,0)/n*10)/10:0;};
const sqCopy=o=>{const r={};for(const k in o||{})r[k]=(o[k]||[]).map(x=>({...x}));return r;};
// 옛 저장(부대 = 병사 수만)은 그 병과 평균 훈련도를 모든 부대에 준다
function sqRaw(r,k){r.squads=r.squads||{};const dk=(r.drill||{})[k]||0;return (r.squads[k]||[]).map(x=>{if(typeof x==='number')return {n:Math.round(x),d:dk};const y={n:Math.round((x&&x.n)||0),d:+(x&&x.d)||0};if(x&&x.c){y.c=x.c;y.h=+x.h||0;}return y;}).filter(x=>x.n>0);}
function sqSplitMax(n,d){const a=[];n=Math.round(n);while(n>0){const c=Math.min(n,SQUAD_MAX);a.push({n:c,d:d||0});n-=c;}return a;}
// 부대들을 비율대로 줄이거나 늘려 total명으로 (부대마다 훈련도는 그대로)
function sqScale(a,total){total=Math.max(0,Math.round(total));const S=sqSum(a);if(S<=0||total<=0)return [];
  const out=a.map(x=>({...x,n:Math.floor(x.n*total/S)}));let rem=total-sqSum(out);const ord=out.map((x,i)=>i).sort((i,j)=>a[j].n-a[i].n);
  for(let t=0;rem>0;t++){out[ord[t%ord.length]].n++;rem--;}return out.filter(x=>x.n>0);}
// 여러 부대를 큰 부대로 뭉친다. 지휘관은 호흡이 깊은 순서로 큰 부대부터 이어 맡는다
const sqCompact=a=>{const o=sqSplitMax(sqSum(a),sqAvg(a)),cs=a.filter(x=>x.c).sort((x,y)=>(y.h||0)-(x.h||0));o.forEach((x,i)=>{if(cs[i]){x.c=cs[i].c;x.h=cs[i].h||0;}});return o;};
function squadsOf(r,k){const total=Math.max(0,Math.round(r.troops[k]||0));let a=sqRaw(r,k);const sum=sqSum(a);
  if(sum<total){let add=total-sum;const l=a[a.length-1];if(l&&l.n<SQUAD_MAX){const c=Math.min(add,SQUAD_MAX-l.n);l.d=Math.round(l.d*l.n/(l.n+c)*10)/10;l.n+=c;add-=c;}a.push(...sqSplitMax(add,0));}
  else if(sum>total)a=sqScale(a,total);
  const dd=r.drill||(r.drill={});
  if(total<=0){delete r.squads[k];delete dd[k];return [];}
  for(const x of a)if(x.c&&!cmdOK(r,x.c)){delete x.c;delete x.h;}// 지휘관이 떠났거나 죽으면 풀린다
  r.squads[k]=a;const dv=sqAvg(a);if(dv)dd[k]=dv;else delete dd[k];return a;}
// 끝 부대부터 n명을 떼어 낸다 (떼어 낸 부대 목록을 돌려준다)
function takeSquads(r,k,n){const a=squadsOf(r,k),out=[];const took=Math.min(Math.round(n),Math.round(r.troops[k]||0));let left=took;
  for(let i=a.length-1;i>=0&&left>0;i--){const c=Math.min(left,a[i].n);out.unshift(c===a[i].n?{...a[i]}:{n:c,d:a[i].d});a[i].n-=c;left-=c;}
  r.squads[k]=a.filter(x=>x.n>0);r.troops[k]=(r.troops[k]||0)-took;squadsOf(r,k);return out;}
// 같은 병과 두 부대를 합친다 (최대를 넘는 만큼은 뒤 부대에 남는다). 훈련도는 머릿수로 섞인다
function squadMerge(rid,k,i,j){const r=R(rid),a=squadsOf(r,k);if(i===j||!a[i]||!a[j])return {ok:false,msg:'합칠 부대가 없습니다'};
  if(a[i].n>=SQUAD_MAX)return {ok:false,msg:`부대가 이미 가득 찼습니다 (최대 ${fmt(SQUAD_MAX)}명)`};
  const mv=Math.min(a[j].n,SQUAD_MAX-a[i].n);a[i].d=Math.round((a[i].d*a[i].n+a[j].d*mv)/(a[i].n+mv)*10)/10;a[i].n+=mv;a[j].n-=mv;const left=a[j].n;r.squads[k]=a.filter(x=>x.n>0);squadsOf(r,k);
  return {ok:true,msg:`${UT[k].name} ${i+1}부대에 ${fmt(mv)}명을 합쳤다${left>0?` (${fmt(left)}명은 남음 — 최대 ${fmt(SQUAD_MAX)}명)`:''}`};}
// 한 부대를 둘로 나눈다 (n명을 떼어 새 부대로, 훈련도는 그대로)
function squadSplit(rid,k,i,n){const r=R(rid),a=squadsOf(r,k);if(!a[i])return {ok:false,msg:'나눌 부대가 없습니다'};n=Math.floor((n==null?a[i].n/2:n)/10)*10;
  if(n<10||a[i].n-n<10)return {ok:false,msg:'부대를 나누려면 양쪽에 10명 이상이 있어야 합니다'};a[i].n-=n;a.splice(i+1,0,{n,d:a[i].d});r.squads[k]=a;
  return {ok:true,msg:`${UT[k].name} ${i+1}부대에서 ${fmt(n)}명을 떼어 새 부대를 만들었다`};}
// ---------- 인재가 맡는 부대: 지휘관 · 호흡 ----------
// 부대마다 지휘관(c: 인물 id) 한 명. 지휘관은 그 고을에 있어야 하고, 떠나거나 죽으면 저절로 풀린다
// 호흡(h 0~100): 같은 지휘관 밑에서 달마다 6씩 쌓이고, 지휘관이 바뀌면 0부터
// 보너스 — 전투: 공격 +(통솔-50)/5% (최대 10%) + 호흡/10% (최대 10%), 사기 +2~+6 · 훈련: 훈련도 오름 +호흡/4%, 지휘관이 직접 훈련하면 +15%
const highRank=o=>!!(o&&o.rank&&!o.king&&rkLv(o)>=5);// 5단계부터
const isGovernorOf=o=>{const r=o&&R(o.location);return !!(r&&r.governor===o.id);};
const CMD_SKILLS=['tactics','drill','discipline','charge','inspire'];
// 맡을 수 있는 부대 수: 기본 1 · 통솔 65+ · 통솔 80+ · 높은 관등 · 이름난 명성 · 통솔 특기 · 왕·태수 (최대 5)
function cmdCapParts(o){const p=[['기본',1]];if(!o)return p;const L=ST(o,'lead');
  if(L>=65)p.push(['통솔 65+',1]);if(L>=80)p.push(['통솔 80+',1]);
  if(highRank(o)){const rk=rankOf(o);p.push([`관등 ${rk?rk.name:''}`,1]);}
  if(typeof fameTier==='function'&&fameTier(fameOf(o)).i>=2)p.push([`명성 ${fameTier(fameOf(o)).name}`,1]);
  const sk=CMD_SKILLS.find(k=>hasSkill(o,k));if(sk)p.push([`특기 ${SKILLS[sk].name}`,1]);
  if(o.king||isGovernorOf(o))p.push([o.king?'왕':'태수',1]);if(omMe(o,'squad'))p.push(['점괘',omMe(o,'squad')]);return p;}
const cmdCap=o=>o?clampN(cmdCapParts(o).reduce((a,x)=>a+x[1],0),1,5):0;
function cmdOK(r,id){const o=OFF(id);return !!(o&&o.status==='active'&&o.nation===r.owner&&o.location===r.id);}
function cmdSquadsOf(o){const r=o&&R(o.location);if(!r||!r.squads)return [];const out=[];for(const k in r.squads)(r.squads[k]||[]).forEach((x,i)=>{if(x&&x.c===o.id)out.push({k,i,x});});return out;}
const cmdUsed=o=>cmdSquadsOf(o).length;
const cmdBonus=(o,h)=>({atk:clampN((ST(o,'lead')-50)/500,0,.1)+(h||0)/1000,mor:2+(h||0)/25});
function setSquadCmd(rid,k,i,oid){const r=R(rid),a=squadsOf(r,k),x=a[i];if(!x)return {ok:false,msg:'부대가 없습니다'};
  if(!oid){if(!x.c)return {ok:false,msg:'지휘관이 없습니다'};const o=OFF(x.c);delete x.c;delete x.h;return {ok:true,msg:`${UT[k].name} ${i+1}부대: ${o?o.name+' ':''}지휘에서 뺐다`};}
  const o=OFF(oid);if(!cmdOK(r,oid))return {ok:false,msg:'이 고을에 있는 우리 인물만 맡을 수 있습니다'};
  if(x.c===oid)return {ok:false,msg:'이미 맡고 있습니다'};
  if(cmdUsed(o)>=cmdCap(o))return {ok:false,msg:`${o.name}은(는) 이미 부대 ${cmdCap(o)}개를 맡고 있습니다`};
  x.c=oid;x.h=0;return {ok:true,msg:`${UT[k].name} ${i+1}부대를 ${o.name}에게 맡겼다 (지휘 호흡은 0부터 쌓입니다)`};}
// 지휘관 없는 부대를 큰 부대부터, 통솔 높은 인물에게 남은 자리만큼 맡긴다
function autoSquadCmd(rid){const r=R(rid);const offs=officersOf(r.owner).filter(o=>cmdOK(r,o.id)&&!o.travel).sort((a,b)=>ST(b,'lead')-ST(a,'lead'));let n=0;
  const all=[];for(const k in r.troops)squadsOf(r,k).forEach((x,i)=>{if(!x.c)all.push({k,i,x});});all.sort((a,b)=>b.x.n-a.x.n);
  for(const s of all){const o=offs.find(o=>cmdUsed(o)<cmdCap(o));if(!o)break;s.x.c=o.id;s.x.h=0;n++;}
  return n?{ok:true,msg:`부대 ${n}개에 지휘관을 맡겼다`}:{ok:false,msg:!offs.length?'이 고을에 우리 인물이 없습니다':all.length?'인물들이 맡을 수 있는 부대 수를 다 채웠습니다':'지휘관이 없는 부대가 없습니다'};}

// ---------- 상시 임무: 왕·태수가 인재마다 정한다 (화면은 assign.js) ----------
// 내가 있는 고을에서만 통한다. 다른 고을은 태수가 방침대로 부린다 (「맡기지 않음」인 고을은 전에 정해 둔 상시 임무가 이어진다)
const dutyHere=r=>!!r&&(isKing()||ruleDomain().has(r.id))&&(r.id===myRegionId()||r.policy==='manual');
const dutyOn=o=>!!o.duty&&o.duty!=='auto'&&o.nation===G.player&&dutyHere(R(o.location));
const DUTIES={auto:{icon:'🤖',name:'알아서',desc:'미배정 (다른 고을에서는 고을 방침과 적성에 따라 자동 수행)'},agri:{icon:'🌾',name:'농업',stat:'pol',desc:'개간 (농업이 차면 상업)'},comm:{icon:'💰',name:'상업',stat:'pol',desc:'상업 (차면 개간)'},
  army:{icon:'⚔',name:'징병·훈련',stat:'lead',desc:'훈련도가 60을 넘으면 징병, 아니면 훈련'},defend:{icon:'🧱',name:'성벽·방비',stat:'lead',desc:'성벽 수리 (다 차면 훈련)'},order:{icon:'🛡',name:'치안·민심',stat:'war',desc:'순찰, 민심이 더 낮으면 구휼'},
  search:{icon:'🔎',name:'인재 탐색',stat:'cha',desc:'재야 인물을 찾음'},rest:{icon:'💤',name:'휴식',desc:'임무를 수행하지 않음 (부상·고령 인재)'}};
function dutyRegion(n,r){if(!dutyHere(r))return;const offs=officersOf(n).filter(o=>o.location===r.id&&!o.busy&&!o.travel&&!o.marching&&!(o.injured>0)&&o.id!==G.me&&o.duty&&o.duty!=='auto');for(const o of offs)aiDomestic(n,r,o,true,1,r.policy||'balance');}
function dutyWork(n,r,o){const d=o.duty,N=G.nations[n];if(d==='rest')return true;
  const log=res=>{o.dutyLog={turn:G.turn,ok:!!(res&&res.ok),msg:(res&&res.msg)||''};return true;};const go=(c,arg)=>log(doCommand(n,c,r.id,o.id,arg));
  if(d==='agri')return go(r.agri<agriCap(r)?'develop':'commerce');
  if(d==='comm')return go(r.comm<commCap(r)?'commerce':'develop');
  if(d==='army'){const types=recruitTypes(n,r).filter(k=>UT[k].cls!=='support');const t=pick(types);const amt=t?Math.min(maxRecruit(r),500,Math.floor(Math.max(0,(r.gold||0)-300)*.4/UT[t].cost*100/10)*10):0;
    if(r.train>=60&&amt>=100)return log(recruit(n,r.id,o.id,t,amt));return go('train');}
  if(d==='defend')return go(r.wall<r.maxWall||fortAvg(r)<1?'repair':'train');
  if(d==='order')return go(r.loyalty<r.order&&N.food>2000?'relief':'patrol');
  if(d==='search')return go('search');
  return false;}
// 상시 임무를 정해 줄 수 있는 인물: 왕이든 태수든 내가 있는 고을의 인물
function canDuty(o){if(!o||o.status!=='active'||o.nation!==G.player||o.king||o.id===G.me||!o.location)return false;return o.location===myRegionId()&&(isKing()||ruleDomain().has(o.location));}

// ---------- 부하 장수·책사인 나에게 내려오는 명령 ----------
const ORDER_KINDS={develop:{name:'농업',key:'agri',how:'농경지에서 개간'},commerce:{name:'상업',key:'comm',how:'시장에서 상업'},train:{name:'훈련',key:'train',how:'병영에서 훈련'},
  repair:{name:'성벽',key:'wall',how:'성벽 수리'},patrol:{name:'치안',key:'order',how:'순찰'},recruit:{name:'병사',key:'troops',how:'병영에서 징병'}};
function orderVal(od){const r=R(od.rid);return od.key==='troops'?troopsSum(r.troops):Math.round((od.key==='wall'?wallEff(r):r[od.key]||0)*10)/10;}
function orderIssuer(od){return OFF(od.by);}
function orderMonthly(){G.orderNews=G.orderNews||[];const me=meOf(),od=G.order;
  if(od){const r=R(od.rid),by=orderIssuer(od);if(!r||r.owner!==G.player||isKing()||!me||me.status!=='active'){G.order=null;}
    else{const got=orderVal(od)-od.start;
      if(got>=od.goal){G.order=null;G.orderCool=G.turn+1;G.favor=Math.min(100,(G.favor==null?50:G.favor)+6);addMerit(me,3);if(typeof addFame==='function')addFame(me,1,'명령을 해냄');
        const m=`📜 ${by?by.name:'윗사람'}의 명령을 해냈다 — ${r.displayName} ${ORDER_KINDS[od.kind].name} +${fmt(Math.round(got))}. 공적 +3 · 신임이 올랐다.`;logMsg(m,'big');G.orderNews.push({kind:'done',msg:m,by:od.by});}
      else if(G.turn>=od.until){G.order=null;G.orderCool=G.turn+2;G.favor=Math.max(0,(G.favor==null?50:G.favor)-6);me.merit=Math.max(0,(me.merit||0)-1);
        const m=`📜 ${by?by.name:'윗사람'}의 명령을 해내지 못했다 (${r.displayName} ${ORDER_KINDS[od.kind].name} ${fmt(Math.round(got))}/${fmt(od.goal)}). 신임이 떨어졌다.`;logMsg(m,'war');G.orderNews.push({kind:'fail',msg:m,by:od.by});}}}
  issueOrder();}
function issueOrder(){const me=meOf();if(isKing()||G.role==='wander'||!me||me.status!=='active'||me.travel||me.marching||G.order)return;if((G.orderCool||0)>G.turn||Math.random()>.5)return;
  const r=R(me.location);if(!r||r.owner!==G.player)return;const k=kingOf(G.player);if(!k)return;
  const gov=r.governor?OFF(r.governor):null;const by=gov&&gov!==me&&gov.status==='active'&&gov.location===r.id&&!gov.king?gov:k;
  const border=neighborsOf(r.id).some(id=>R(id).owner!==G.player&&atWar(G.player,R(id).owner));
  const w={develop:r.agri<agriCap(r)-8?Math.min(100,agriCap(r)-r.agri)*(r.agri>100?.6:1):0,commerce:r.comm<commCap(r)-8?Math.min(100,commCap(r)-r.comm)*(r.comm>100?.6:1):0,train:r.train<88?(100-r.train)*(border?1.5:.7):0,repair:wallEff(r)<r.maxWall*.9?40*(border?1.5:.5)*(fortAvg(r)<.9?2:1):0,patrol:r.order<85?100-r.order:0,recruit:maxRecruit(r)>=300?40*(border?1.6:.7):0};
  const tot=Object.values(w).reduce((a,b)=>a+b,0);if(tot<=0)return;let x=Math.random()*tot,kind='develop';for(const kk in w){x-=w[kk];if(x<=0){kind=kk;break;}}
  const K=ORDER_KINDS[kind];let goal=kind==='recruit'?Math.min(Math.floor(maxRecruit(r)*.6/100)*100,500):kind==='repair'?Math.max(4,Math.round(r.maxWall*.08)):kind==='train'?6:kind==='patrol'?6:4;
  if(K.key!=='troops'){const room=K.key==='wall'?r.maxWall-wallEff(r):100-(r[K.key]||0);goal=Math.max(2,Math.min(goal,Math.floor(room)));}if(goal<=0)return;
  const od={by:by.id,kind,key:K.key,rid:r.id,goal,until:G.turn+2,issued:G.turn};od.start=orderVal(od);G.order=od;
  G.orderNews=G.orderNews||[];const m=`📜 ${by===k?'왕 ':'태수 '}${by.name}의 명령: 두 달 안에 ${r.displayName}의 ${K.name}${kind==='recruit'?'를':'을'} ${kind==='recruit'?fmt(goal)+'명 늘려라':'+'+goal+' 올려라'}.`;logMsg(m,'event');G.orderNews.push({kind:'new',msg:m,by:by.id,od});}

// ---------- 동맹 원군: 출정할 때 함께 치거나, 공격받을 때 지켜 준다 ----------
const isAlly=x=>realNation(x)&&treaty(x,G.player)==='동맹';
const alliesOf=()=>NATION_IDS.filter(isAlly);
// 원군을 낼 동맹 고을: 목표(또는 떠나는 고을)에 붙은 그 나라 고을 가운데 병력이 많은 곳
function allySrc(ally,ids){return regionsOf(ally).filter(r=>ids.some(id=>id&&neighborsOf(r.id).includes(id))).sort((a,b)=>troopsSum(b.troops)-troopsSum(a.troops))[0]||null;}
function allyPlan(ally,ids,def){const src=allySrc(ally,ids);if(!src)return null;
  const threat=neighborsOf(src.id).filter(id=>{const o=R(id).owner;return o!==ally&&o!==G.player&&realNation(o)&&atWar(ally,o);}).length;
  let f=(def?.3:.35)-(threat?.15:0)-(G.nations[ally].capital===src.id?.1:0);f=clampN(f,.12,.45);
  const tr={};for(const k in src.troops){const v=Math.floor((src.troops[k]||0)*f/10)*10;if(v>0)tr[k]=v;}return {src,tr,threat,f};}
// 받아들일 확률: 사이·같은 적·상대를 미워하는 정도·명성·선물 · 자기 고을이 위태롭거나 얼마 전에도 보냈으면 낮다
function allyOdds(ally,foe,plan,gift=0){if(!isAlly(ally)||!plan)return 0;const A=G.nations[ally];if(foe&&realNation(foe)&&treaty(ally,foe))return .03;
  const rel=A.relations[G.player]||0,common=realNation(foe)&&powerOf(foe)>powerOf(ally)*.9?.15:0,hate=realNation(foe)?-(A.relations[foe]||0)/250:0,fm=typeof myFame==='function'?myFame()/1000:0;
  return clampN(.25+omN(G.player,'ally')+rel/180+common+hate+fm+gift/Math.max(300,troopsSum(plan.tr)*.6)-(plan.threat?.15:0)-((A.aidT||0)>G.turn?.25:0),.03,.92);}
function allyAsk(ally,foe,plan,gift){const N=G.nations[G.player],A=G.nations[ally];if(N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};
  if(!plan||troopsSum(plan.tr)<100)return {ok:false,msg:`${ally}에는 가까이 보낼 만한 병력이 없습니다`};gift=Math.max(0,Math.min(gift||0,N.gold));
  const p=allyOdds(ally,foe,plan,gift);N.ap--;if(gift){N.gold-=gift;A.gold+=gift;A.relations[G.player]=clampN((A.relations[G.player]||0)+gift/40,-100,100);}A.aidT=G.turn+3;
  if(Math.random()>=p){A.relations[G.player]=clampN((A.relations[G.player]||0)-2,-100,100);return {ok:false,msg:`${ally}이(가) "지금은 군사를 낼 형편이 아니오" 하며 원군을 거절했다${gift?' (보낸 금전은 돌아오지 않음)':''}.`};}
  for(const k in plan.tr)plan.src.troops[k]=Math.max(0,(plan.src.troops[k]||0)-plan.tr[k]);A.relations[G.player]=clampN((A.relations[G.player]||0)+3,-100,100);return {ok:true};}
// 출정군에 붙이기
function allyAidCands(m){return alliesOf().filter(a=>{const pl=allyPlan(a,[m.to,m.from]);return pl&&troopsSum(pl.tr)>=100;});}
function requestAllyAid(m,ally,gift){const plan=allyPlan(ally,[m.to,m.from]);const r=allyAsk(ally,R(m.to).owner,plan,gift);if(!r.ok)return r;
  for(const k in plan.tr)m.troops[k]=(m.troops[k]||0)+plan.tr[k];m.ally=m.ally||{};const a=m.ally[ally]||(m.ally[ally]={src:plan.src.id,troops:{}});for(const k in plan.tr)a.troops[k]=(a.troops[k]||0)+plan.tr[k];
  const msg=`🤝 ${ally}이(가) ${plan.src.displayName}에서 원군 ${fmt(troopsSum(plan.tr))}명을 보내 ${R(m.to).displayName}(으)로 가는 우리 군에 합류시켰다.`;logMsg(msg,'big');return {ok:true,msg};}
// 싸움이 끝나거나 싸우지 않게 되면, 살아남은 원군은 제 나라 고을로 돌아간다
function allyAidReturn(m,surv){if(!m.ally)return;const tot={...m.troops},lines=[];
  for(const [ally,a] of Object.entries(m.ally)){const back={};for(const k in a.troops){const sent=tot[k]||0;if(!sent||!surv)continue;const n=Math.min(surv[k]||0,Math.round((surv[k]||0)*a.troops[k]/sent/10)*10);if(n>0){back[k]=n;surv[k]-=n;}}
    const dest=R(a.src).owner===ally?R(a.src):regionsOf(ally)[0];if(dest)for(const k in back)dest.troops[k]=(dest.troops[k]||0)+back[k];lines.push(`${ally} 원군 ${fmt(troopsSum(back))}명이 돌아갔다`);}
  m.ally=null;if(lines.length&&m.nation===G.player)logMsg('🤝 '+lines.join(' · ')+'.');}
// 공격받는 고을 지키기: 동맹 병사가 그 고을 수비군에 들어와 싸우고, 싸움이 끝나면(또는 몇 달 뒤) 돌아간다
function allyDefCands(rid,foe){return alliesOf().filter(a=>a!==foe&&!(t=>t&&t.allyG&&t.allyG[a])(R(rid))&&(()=>{const pl=allyPlan(a,[rid],true);return pl&&troopsSum(pl.tr)>=100;})());}
function requestAllyDef(rid,ally,foe,gift){const t=R(rid),plan=allyPlan(ally,[rid],true);const r=allyAsk(ally,foe,plan,gift);if(!r.ok)return r;
  for(const k in plan.tr)t.troops[k]=(t.troops[k]||0)+plan.tr[k];t.allyG=t.allyG||{};t.allyG[ally]={src:plan.src.id,troops:{...plan.tr},until:G.turn+3};t.allyBase=troopsSum(t.troops);
  const msg=`🤝 ${ally}이(가) ${plan.src.displayName}에서 원군 ${fmt(troopsSum(plan.tr))}명을 보내 ${t.displayName}을(를) 함께 지킨다.`;logMsg(msg,'big');return {ok:true,msg};}
function allyGarrisonSettle(t){if(!t.allyG)return;const kept=t.owner===G.player,ratio=kept?clampN(troopsSum(t.troops)/Math.max(1,t.allyBase||1),0,1):.3,lines=[];
  for(const [ally,g] of Object.entries(t.allyG)){const back={};for(const k in g.troops){let n=Math.round(g.troops[k]*ratio/10)*10;if(kept)n=Math.min(n,t.troops[k]||0);if(n>0){back[k]=n;if(kept)t.troops[k]-=n;}}
    const dest=R(g.src).owner===ally?R(g.src):regionsOf(ally)[0];if(dest)for(const k in back)dest.troops[k]=(dest.troops[k]||0)+back[k];
    if(kept&&G.nations[ally])G.nations[ally].relations[G.player]=clampN((G.nations[ally].relations[G.player]||0)+3,-100,100);lines.push(`${ally} 원군 ${fmt(troopsSum(back))}명`);}
  t.allyG=null;t.allyBase=null;logMsg(`🤝 ${t.displayName}을(를) 지키던 ${lines.join(' · ')}이 돌아갔다.`);}
function allyGarrisonMonthly(){for(const t of G.regions){if(!t.allyG)continue;if(!isHuman(t.owner)){allyGarrisonSettle(t);continue;}
  const coming=G.marches.some(m=>m.to===t.id&&m.nation!==t.owner&&!treaty(m.nation,t.owner));if(!coming&&Object.values(t.allyG).every(g=>g.until<=G.turn))allyGarrisonSettle(t);}}

// ---------- 물자 지원 요청 (장수·책사·태수): 보내는 고을의 태수(없으면 왕)가 승인해야 수송해 준다 ----------
const monthIdx=()=>G.year*12+G.month+1200;// 기원전에도 0보다 크게
const canSupplyAsk=rid=>rid!=null&&!isKing()&&!G.nations[G.player].wander&&R(rid).owner===G.player&&canManage(rid);
// 그 고을이 내줄 수 있는 몫: 급료 석 달 치(최소 150)·양식 넉 달 치(최소 300)는 남긴다
function supplySpare(r){const up=payOf(r),eat=eatOf(r)+popFood(r);
  return {gold:Math.max(0,Math.floor((r.gold||0)-Math.max(150,up*3))),food:Math.max(0,Math.floor((r.food||0)-Math.max(300,eat*4)))};}
function supplyJudge(src){const g=src.governor&&OFF(src.governor);return g&&g.status==='active'&&g.id!==G.me?g:kingOf(G.player);}
function supplySources(dst){const dom=myDomain();return regionsOf(G.player).filter(r=>r.id!==dst&&!dom.has(r.id)&&ownPath(G.player,r.id,dst))
  .map(r=>({r,sp:supplySpare(r),j:supplyJudge(r),eta:travelMonths(ownPath(G.player,r.id,dst).length-1)})).sort((a,b)=>(b.sp.gold+b.sp.food/2)-(a.sp.gold+a.sp.food/2));}
// 우리 고을이 얼마나 다급한가 (0~1): 다음 달 금전이 바닥나거나 식량이 두 달 치도 안 되면 크다
function supplyNeed(d){const fl=regionFlow(d),mon=eatOf(d)+popFood(d);const g=(d.gold||0)+fl.g<0?1:(d.gold||0)<100?.5:0,f=(d.food||0)<mon*2?1:(d.food||0)<mon*4?.5:0;return Math.max(g,f);}
function supplyOdds(srcId,dstId,g,f){const src=R(srcId),dst=R(dstId),me=meOf(),j=supplyJudge(src);if(!me||!j||(!g&&!f))return 0;
  if((G.supNo||{})[srcId]>monthIdx())return 0;
  const sp=supplySpare(src);const rg=g?g/Math.max(1,sp.gold):0,rf=f?f/Math.max(1,sp.food):0,ratio=Math.max(rg,rf);
  if((g&&sp.gold<=0)&&(f?sp.food<=0:true))return .02;if((f&&sp.food<=0)&&!g)return .02;
  let p=.72-.42*Math.min(ratio,1.6)+supplyNeed(dst)*.18+Math.min(.15,mrS(me)/200)+Math.min(.08,(me.fame||0)/1000);
  if(j.king)p+=((G.favor==null?50:G.favor)-50)/200;else p+=(ST(j,'cha')-55)/400+(j.loyalty>80?.05:0)-(src.id===G.nations[G.player].capital?.1:0);
  return clampN(p,.03,.92);}
function supplyAsk(srcId,dstId,g,f){const N=G.nations[G.player],src=R(srcId),dst=R(dstId),j=supplyJudge(src);
  if(!canSupplyAsk(dstId))return {ok:false,msg:'내가 다스리는 고을에만 지원을 청할 수 있습니다'};
  if(N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};if(!j)return {ok:false,msg:'청할 사람이 없습니다'};
  g=Math.max(0,Math.floor(g||0));f=Math.max(0,Math.floor(f||0));if(!g&&!f)return {ok:false,msg:'청할 금전·식량을 정하세요'};
  if((G.supNo=G.supNo||{})[srcId]>monthIdx())return {ok:false,msg:`${j.name}이(가) 얼마 전에 거절했습니다. 몇 달 뒤에 다시 청하세요`};
  const p=supplyOdds(srcId,dstId,g,f);N.ap--;
  const sp=supplySpare(src),gg=Math.min(g,sp.gold),ff=Math.min(f,sp.food);
  if(Math.random()>=p||(!gg&&!ff)){G.supNo[srcId]=monthIdx()+3;if(j.king)G.favor=Math.max(0,(G.favor==null?50:G.favor)-2);
    return {ok:false,msg:`${src.displayName}의 ${j.name}이(가) 지원 요청을 거절했다. "${gg||ff?'우리 고을도 넉넉지 않소.':'내줄 것이 없소.'}" (3달 동안 다시 청할 수 없음)`};}
  const res=transfer(G.player,srcId,dstId,{},[],{gold:gg,food:ff});if(!res.ok)return res;
  G.supNo[srcId]=monthIdx()+1;addMerit(meOf(),.3);
  const part=gg<g||ff<f?' (다 내줄 수는 없어 줄여서 보냄)':'';
  return {ok:true,msg:`${src.displayName}의 ${j.name}이(가) 지원을 승인했다${part} — ${res.msg}`};}
// 매달: 내가 다스리는 고을이 모자라면 한 번 알려 준다 (석 달에 한 번)
function supplyHint(){if(isKing()||!G.nations[G.player]||G.nations[G.player].wander)return;const dom=[...ruleDomain()].map(R).filter(r=>r&&r.owner===G.player);
  const short=dom.filter(r=>supplyNeed(r)>=1&&!(typeof haulComing==='function'&&haulComing(r.id)));if(!short.length)return;G.supHint=G.supHint||0;if(G.supHint>monthIdx())return;G.supHint=monthIdx()+3;
  logMsg(`${short.map(r=>r.displayName).join(', ')} 창고가 바닥나 갑니다 — 역참의 「지원 요청」(또는 관청 집무실의 「건의·지원」)으로 다른 고을에 물자를 청할 수 있습니다 (그 고을 태수가 승인해야 보냄).`,'war');}

// ---------- 점령 뒤 정리: 남길 병력·돌아갈 장수·태수 ----------
function conquestBack(c){const f=R(c.from);return f&&f.owner===G.player&&f.id!==c.rid&&ownPath(G.player,c.rid,f.id)?f:null;}
function conquestApply(c,o){const t=R(c.rid);if(!t||t.owner!==G.player)return {ok:false,msg:'이미 잃은 고을입니다'};const back=conquestBack(c),out=[];
  const send={};
  if(back&&o.keepBy){for(const k in t.troops){const have=t.troops[k]||0,keep=clampN(Math.round((o.keepBy[k]==null?have:o.keepBy[k])/10)*10,0,have),n=Math.floor((have-keep)/10)*10;if(n>0)send[k]=n;}}// 병과별로 정한 만큼 남김
  else if(back&&o.keep<1)for(const k in t.troops){const n=Math.floor((t.troops[k]||0)*(1-o.keep)/10)*10;if(n>0)send[k]=n;}
  const offs=back?(o.back||[]).filter(id=>{const x=OFF(id);return x&&x.status==='active'&&x.location===t.id;}):[];
  if(troopsSum(send)||offs.length){const r=transfer(G.player,t.id,back.id,send,offs,{allowKing:true});out.push(r.msg);}
  if(isKing()){if(o.gov!==undefined){const g=o.gov?OFF(o.gov):null;t.governor=g&&g.location===t.id&&g.status==='active'?g.id:null;out.push(t.governor?`${OFF(t.governor).name}을(를) ${t.displayName} 태수로 임명했다`:`${t.displayName} 태수 자리는 비워 두었다`);}}
  else if(o.askGov&&OFF(G.me).location===t.id){const k=kingOf(G.player),p=proposeOdds('gov',G.me,t.id);
    if(meOf())meOf().govNo=0;if(Math.random()<p){t.governor=G.me;G.favor=Math.min(100,(G.favor==null?50:G.favor)+3);out.push(`${k?k.name:'왕'}이(가) 청을 받아들여 내가 ${t.displayName} 태수가 되었다`);}
    else{G.favor=Math.max(0,(G.favor==null?50:G.favor)-2);out.push(`${k?k.name:'왕'}이(가) 태수 자청을 물리쳤다 (왕의 신임 ${Math.round(G.favor)})`);}}
  if(!t.governor){const g=officersOf(G.player).find(x=>x.location===t.id&&x.status==='active'&&!x.travel&&autoGovOK(x,t)&&!(isKing()&&o.gov===null));if(g&&!(isKing()&&o.gov===null))t.governor=g.id;}
  return {ok:true,msg:out.join(' · ')||'그대로 두었다'};}

// ---------- 성벽·성문 내구 (싸움 피해가 남는다) ----------
// r.wall: 성벽 수준(내정 관리). r.fortHp: 성벽 조각 21개(변마다 4·4·4·5, 성문은 14번, 망루 17~20번)의 남은 내구 0~1.
// 공성전 피해는 조각마다 그대로 남고, 무너진 조각은 다음 싸움에서도 무너진 채로 시작한다. '성벽 보수'로 메운다.
const FORT_N=21,FORT_GATE=14;
function fortHpOf(r){return r&&r.fortHp&&r.fortHp.length===FORT_N?r.fortHp:null;}
function fortAvg(r){const f=fortHpOf(r);return f?f.reduce((a,b)=>a+b,0)/FORT_N:1;}
function gateHpOf(r){const f=fortHpOf(r);return f?f[FORT_GATE]:1;}
const fortBroken=r=>{const f=fortHpOf(r);return f?f.filter((x,i)=>x<=.02&&i<17&&i!==FORT_GATE).length:0;};
// 실제로 버티는 성벽: 수준 × 남은 내구 (무너져도 터와 해자는 남는다)
function wallEff(r){return r.wall*(.35+.65*fortAvg(r));}
function fortAfter(t,res){
  if(res.fortHp&&res.fortHp.length===FORT_N){t.fortHp=res.fortHp.slice();}
  else{const wl=res.wallLeft!=null?res.wallLeft:.55,cur=fortHpOf(t)||Array(FORT_N).fill(1);
    t.fortHp=cur.map((f,i)=>{let v=f-(1-wl)*rnd(.5,1.5)*(i===FORT_GATE?1.4:i>=17?.5:1);if(v<.1)v=0;return Math.round(Math.max(0,v)*100)/100;});}
  if(t.fortHp.every(x=>x>=1))t.fortHp=null;}
function fortStateTxt(r){if(!fortHpOf(r))return '';const b=fortBroken(r),g=gateHpOf(r);return `내구 ${Math.round(fortAvg(r)*100)}% · 성문 ${g<=.02?'부서짐':Math.round(g*100)+'%'}${b?` · 무너진 곳 ${b}`:''}`;}

// 컴퓨터 나라의 연구: 쓸모 있는 기술 하나를 골라 달마다 진척 (고을 수·난이도에 따라)
function techAI(n){const N=G.nations[n];if(!N||N.wander||NATIONS[n]&&NATIONS[n].npc)return;const t=techOf(n);
  let k=t.cur;if(!k||techDone(n,k)||!techReqOK(n,k)){const c=techsFor(n).filter(x=>!techDone(n,x)&&techReqOK(n,x));if(!c.length)return;k=t.cur=pick(c);}
  t.prog[k]=(t.prog[k]||0)+2.5+Math.min(6,landN(n)/5);if(t.prog[k]>=techNeed(n,k)){t.prog[k]=0;t.lv[k]=(t.lv[k]||0)+1;t.cur=null;}}

// ---------- 인재에게 맡긴 내정: 금전은 맡길 때 내고, 일은 달이 끝날 때 한다 ----------
/* 한 달에 맡을 수 있는 횟수: 그 일에 맞는 능력치 60 미만 1회 · 60~ 2회 · 80~ 3회 */
const delegCap=(o,stat)=>{const v=ST(o,stat);return v>=80?3:v>=60?2:1;};
const delegOf=rid=>(G.deleg||[]).filter(d=>rid==null||d.region===rid);
function delegCancel(i){const d=(G.deleg||[])[i];if(!d)return;G.deleg.splice(i,1);const r=R(d.region),o=OFF(d.off);
  r.gold=(r.gold||0)+d.gold;if(d.food)r.food=(r.food||0)+d.food;if(o&&!o.travel&&!o.marching)o.busy=false;return d;}
function runDeleg(){const L=G.deleg||[];G.deleg=[];
  for(const d of L){const r=R(d.region),o=OFF(d.off),nm=CMD[d.key].name;
    if(!r||r.owner!==d.nation||!o||o.status!=='active'||o.nation!==d.nation||o.location!==d.region){
      if(r&&r.owner===d.nation){r.gold=(r.gold||0)+d.gold;if(d.food)r.food=(r.food||0)+d.food;}
      if(d.nation===G.player)logMsg(`📜 ${o?o.name:'담당자'}이(가) 맡은 「${nm}」을(를) 하지 못했다 — 비용을 돌려받음`);continue;}
    const res=doCommand(d.nation,d.key,d.region,d.off,d.arg,d.n,'exec');
    if(d.nation===G.player)logMsg(`📜 ${r.displayName}: ${o.name} — ${nm}${d.n>1?' '+d.n+'회':''}: ${res.msg}`,res.ok?'':'war');}}

// ============================================================
//  북방과 넓은 나라
//  ① 북방은 척박하다: 농업 최대치가 낮고(거친 땅 55, 북방 들 80), 개간이 덜 되고, 겨울엔 더 먹는다
//     대신 목축·수렵 식량, 싼 기병, 명마, 철·모피 교역, 산성, 추위에 강한 병사
//  ② 넓은 나라: 먼 고을은 세금이 도읍에 덜 올라가고 민심 기준이 낮다. 15고을을 넘으면 행정비
//  ③ 이민족 고을: 민심 기준 50, 빼앗은 뒤 1년은 더디게 회복, 민심 25 아래에서 봉기. 다스리면 차차 동화
//  ④ 노략은 맞닿은 고을 수에 비례  ⑤ 고을 40%를 넘는 나라에는 서쪽 대국이 대군을 보낸다
// ============================================================
const isNorth=r=>regionLat(r)==='north';
const northRough=r=>isNorth(r)&&(/산악|변방/.test(r.terrain)||['목축','수렵'].includes(r.economy));
function landAgri(r){return northRough(r)?80:isNorth(r)?120:150;}
const COMM_BASE=150,DEV_MAX=450;
const coldMul=r=>isNorth(r)&&MONTH_SEASON(G.month)==='겨울'?1.25:1;
/* 목축·수렵: 가축과 사냥으로 얻는 먹을거리 (달마다) */
const herdFood=r=>(r.economy==='목축'?r.pop*.0025:r.economy==='수렵'?r.pop*.0018:0)+(specHas(r,'port')?r.pop*.0012:0)+wideFoodK(r.id)*WIDE_FOOD;/* 너른 땅은 풀밭과 사냥터에서도 먹을 것이 난다 */
/* 목축 고을: 말이 흔해 기병 급료·군량이 싸다 */
function horseUpMul(r){if(r.economy!=='목축')return 1;const t=r.troops||{},n=troopsSum(t);if(!n)return 1;let c=0;for(const k in t)if(UT[k]&&(UT[k].cls==='cav'||UT[k].cls==='hacav'))c+=t[k];return 1-.3*c/n;}
/* 명마: 북방 목축 고을을 가진 나라의 기병 (고을 1~3곳) */
const steedLv=n=>Math.min(3,regionsOf(n).filter(r=>isNorth(r)&&r.economy==='목축').length);
/* 철·모피 교역: 북방 철생산·수렵·목축 고을의 세금 +20% */
{const _ri=regionIncome;regionIncome=function(r){return _ri(r)*(isNorth(r)&&['철생산','수렵','목축'].includes(r.economy)?1.2:1);};}
/* 도읍에서 몇 걸음 */
const _CD={};
function capDist(r){const n=r.owner,N=G.nations[n];if(!N||!N.capital)return 0;const key=N.capital+':'+G.turn;let m=_CD[n];
  if(!m||m.key!==key){m={key,d:{[N.capital]:0}};const q=[N.capital];while(q.length){const x=q.shift();for(const y of neighborsOf(x))if(m.d[y]==null){m.d[y]=m.d[x]+1;q.push(y);}}_CD[n]=m;}
  return m.d[r.id]!=null?m.d[r.id]:9;}
const farTaxMul=r=>1-Math.min(.5,Math.max(0,capDist(r)-5)*.1);
function loyTarget(r){const d=capDist(r);return 60-Math.min(15,Math.max(0,d-5)*2.5)-(d>5&&!r.governor?3:0)-(tribeOf(r)?10:0);}
/* 이민족 고을 */
const TRIBES=['돌궐','속말말갈','해서여진','동진','말갈','거란','부여','읍루','선비','옥저','북옥저','동예','숙신','실위','여진','북원','몽골'];
function tribeOf(r){if(r.tribe===undefined){const d=MAP_DEF.regions[r.id-1];r.tribe=TRIBES.includes(r.owner)?r.owner:(d&&d.y<900&&northRough(r)?(G.year>=950?'여진':'말갈'):null);r.tribeAsm=0;}return r.tribe;}
function tribeAssimilate(r){const tb=tribeOf(r);if(!tb||r.owner===tb||TRIBES.includes(r.owner))return;
  r.tribeAsm=(r.tribeAsm||0)+(r.loyalty>=60?1.2:r.loyalty>=40?.6:.2)+(r.governor?.3:0);
  if(r.tribeAsm>=100){r.tribe=null;r.tribeAsm=0;if(r.owner===G.player)logMsg(`🤝 ${r.displayName}의 ${tb} 사람들이 우리 백성으로 녹아들었다. 이제 이민족 고을이 아니다.`,'big');}}
/* 노략 대상: 그 부족 땅과 맞닿은 고을 + 그 부족의 옛 땅 (땅이 없으면 정해진 변경) */
function raidTargets(name,d){const own=G.regions.filter(r=>r.owner===name);let T;
  if(own.length){const s=new Set();for(const r of own)for(const id of neighborsOf(r.id)){const t=R(id);if(t&&t.owner!==name&&t.owner!=='중립')s.add(t);}T=[...s];}
  else T=d.from.map(R).filter(r=>r&&r.owner!==name&&r.owner!=='중립');
  if(own.length&&name==='왜구')for(const id of d.from){const r=R(id);if(r.owner!==name&&r.owner!=='중립'&&!T.includes(r))T.push(r);}// 섬에 나라가 있어도 배를 타고 멀리 온다
  if(name!=='왜'&&name!=='왜구')for(const r of G.regions)if(r.tribe===name&&r.owner!==name&&r.owner!=='중립'&&!T.includes(r))T.push(r);
  return T.filter(r=>!G.marches.some(m=>m.nation===name&&m.to===r.id)&&G.nations[r.owner]&&!G.nations[r.owner].raider);}
/* ⑤ 서쪽 대국: 고을 40%를 넘는 나라에 대군을 보낸다 */
const WEST_POWERS=['당','수','북주','북제','동위','북위','후연','전연','선비','위','후한','전한','명','요','송','후량','원','대연','치청','금'];
function westPressure(){const owned=landAll();if(!owned)return;
  const big=NATION_IDS.filter(realNation).map(n=>[n,landN(n)]).sort((a,b)=>b[1]-a[1])[0];if(!big)return;const [h,cnt]=big,share=cnt/owned;if(share<.4)return;
  const W=WEST_POWERS.find(n=>n!==h&&realNation(n));if(!W)return;const NW=G.nations[W];NW.relations[h]=Math.min(NW.relations[h]||0,-20);NW.aggro=Math.max(NW.aggro||.5,.85);
  if((G.westCool||0)>G.turn||!atWar(W,h))return;let p=.025+(share-.4)*.15;if(!isHuman(h))p*=.5;if(Math.random()>p)return;
  const fronts=[];for(const r of regionsOf(W))for(const id of neighborsOf(r.id)){const t=R(id);if(t&&t.owner===h)fronts.push([r,t]);}if(!fronts.length)return;
  const [src,t]=pick(fronts);const size=Math.round((10000+Math.random()*10000)*(1+G.turn/400)/100)*100;
  const offs=officersOf(W).filter(o=>o.status==='active'&&!o.busy&&!o.marching&&!o.king).sort((a,b)=>b.stats.lead-a.stats.lead).slice(0,3);for(const o of offs){o.busy=true;o.marching=true;}
  G.marches.push({id:++G.seq,nation:W,from:src.id,to:t.id,troops:splitTroops(W,size),officers:offs.map(o=>o.id),train:65,gear:{catapult:2,ram:2,ladder:2},delay:1,food:Math.round(foodUse(splitTroops(W,size))*5),via:[src.id,t.id],turn:G.turn});
  G.westCool=G.turn+rint(14,24);
  const jo=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-0xAC00;return w+(c>=0&&c%28?a:b);};logMsg(`⚠ ${jo(W,'이','가')} 커져 가는 ${jo(h,'을','를')} 꺾으려 대군 약 ${fmt(size)}명을 일으켰다! ${src.displayName}에서 ${t.displayName}(으)로 다음 달 쳐들어온다.`,isHuman(h)?'war':'big');}
/* 전투: 명마·산성·겨울 추위 (직접 전투의 병과 능력) */
function regionBattleMods(nation,ut,side){const s=B&&B.spec,r=s&&s.region;if(!r)return ut;ut={...ut};
  const sl=steedLv(nation);if(sl&&(ut.cls==='cav'||ut.cls==='hacav')){ut.spd*=1+.04*sl;ut.atk*=1+.03*sl;if(ut.charge)ut.charge*=1+.05*sl;}
  if(side===1&&isNorth(r)&&/산악|방어/.test(r.terrain))ut.def*=1.1;
  if(isNorth(r)&&MONTH_SEASON(G.month)==='겨울'){const c=capOf(nation);if(c&&!isNorth(c)){ut.atk*=.92;ut.spd*=.95;}}
  return ut;}
/* 자동 전투에서도 같은 것 */
function regionAutoMul(spec,side){const r=spec.region,d=side?spec.def:spec.att;let m=1;if(!r||!d)return 1;
  const sl=steedLv(d.nation);if(sl){const t=d.troops||{},n=troopsSum(t);let c=0;for(const k in t)if(UT[k]&&(UT[k].cls==='cav'||UT[k].cls==='hacav'))c+=t[k];if(n)m*=1+.04*sl*c/n;}
  if(side===1&&isNorth(r)&&/산악|방어/.test(r.terrain))m*=1.12;
  if(isNorth(r)&&MONTH_SEASON(G.month)==='겨울'){const c=capOf(d.nation);if(c&&!isNorth(c))m*=.9;}
  return m;}

// ============================================================
//  발전도(농업·상업) 최대치: 100에서 끝나지 않는다
//  - 최대치 = 땅의 바탕 × (1 + 인구·경제·지형·태수 특기에서 오는 몫). 300까지
//    농업 바탕: 남쪽 100 · 북방 들 80 · 북방 거친 땅 55 / 상업 바탕: 100
//  - 100을 넘는 몫은 세금·수확에 6할만 반영된다 (effDev). 개간·진흥도 100을 넘으면 더디다
// ============================================================
const effDev=v=>v<=100?v:100+(v-100)*.6;
const devSlow=v=>v<=100?1:Math.max(.35,100/v);
function agriCapParts(r){const p=[];const pp=Math.min(50,Math.round(r.pop/1500));if(pp)p.push(['인구',pp]);
  if(r.economy==='농업')p.push(['농업 고을',20]);if(/평원|강가/.test(r.terrain))p.push(['너른 들·물가',10]);
  if(gS(r,'irrigate'))p.push(['태수 특기 수리',15]);if(gS(r,'farm'))p.push(['태수 특기 농정',10]);return p;}
function commCapParts(r){const p=[];const pp=Math.min(60,Math.round(r.pop/1200));if(pp)p.push(['인구',pp]);
  if(['상업','교역'].includes(r.economy))p.push(['장사 고을',25]);else if(r.economy==='수공업')p.push(['수공업 고을',15]);
  if(r.terrain==='번화도시'||r.nodeType==='왕도')p.push(['큰 도시',25]);if(r.nodeType==='항구나루'||r.terrain==='강가마을')p.push(['나루·물길',15]);
  if(gS(r,'market'))p.push(['태수 특기 시장',15]);if(gS(r,'trade'))p.push(['태수 특기 교역',10]);return p;}
const sumP=p=>p.reduce((a,x)=>a+x[1],0);
function agriCap(r){return Math.min(DEV_MAX,Math.round(landAgri(r)*(1+sumP(agriCapParts(r))/100)));}
function commCap(r){return Math.min(DEV_MAX,Math.round(COMM_BASE*(1+sumP(commCapParts(r))/100)));}
function devCapHTML(r,kind){const land=kind==='agri'?landAgri(r):COMM_BASE,p=kind==='agri'?agriCapParts(r):commCapParts(r),cap=kind==='agri'?agriCap(r):commCap(r);
  return `최대 <b>${cap}</b> <span class="small muted">= 바탕 ${land}${kind==='agri'&&land<150?' (북방)':''}${p.length?' × (1 + '+p.map(x=>x[0]+' '+x[1]+'%').join(' + ')+')':''} · 100을 넘는 몫은 6할만 효과</span>`;}

/* 한반도 밖 나라 땅의 재야 인물은 그 나라식 이름 */
function roninNameNation(r,base){const o=r&&r.owner;if(o&&NATION_NAMESTYLE[o])return o;return base;}

// ============================================================
//  행동력은 인물마다 (o.ap). 나라 전체 행동력 N.ap는 "지금 일하는 인물"의 행동력을 가리킨다
// ============================================================
/* 한 달 행동력: 나는 2~7 (명성·능력·왕), 다른 인물은 1~4 (통솔·지력·정치 중 하나라도 75 이상 +1, 가장 높은 능력 레벨 5 이상 +1, 왕 +1, 병·노환 −1) */
function offAPMax(o){if(!o||o.status!=='active')return 0;return clampN(apParts(o).reduce((a,x)=>a+x[1],0),1,7);}
/* 모든 인물(나·다른 인재·적 나라 인재)이 같은 식: 기본 2 + 주 능력 75 이상 +1 + 명성 등급 +0~2 + 왕·방랑군 우두머리 +2 / 태수 +1 + 관등 4단계 +1·8단계 +2 (rank.js) − 건강(다침·병·노쇠) / 1~7 */
function apMainStat(o){if(o.id===G.me&&o.nation===G.player&&G.role)return G.role==='general'?'lead':G.role==='strategist'?'int':'cha';return o.king?'cha':o.role==='책사'?'int':'lead';}
function healthPenOf(o){let p=0;if(o.injured>0)p+=o.injSev>=2?2:1;if(o.sick>0)p+=o.sickSev?2:1;if(o.age>=62)p+=1;return p;}
const AP_BASE=2;
function apParts(o){const P=[['기본',AP_BASE]],k=apMainStat(o);if(ST(o,k)>=75)P.push([STAT_NAMES[k]+' 75 이상',1]);const t=fameTier(fameOf(o));if(t.ap)P.push(['명성 「'+t.name+'」',t.ap]);if(o.king)P.push(['왕',2]);else{const NN=G.nations[o.nation];if(NN&&NN.wander&&(NN.ruler===o.id||(o.id===G.me&&o.nation===G.player)))P.push(['무리 우두머리',2]);else if(G.regions.some(r=>r.governor===o.id&&r.owner===o.nation))P.push(['태수',1]);}const h=healthPenOf(o);if(h)P.push(['건강',-h]);return P;}
/* 지금 행동력을 쓰는 인물: 정해 둔 인물(G._actor)이 없으면 나 */
function apActor(){const a=G._actor!=null?OFF(G._actor):null;return a&&a.nation===G.player&&a.status==='active'?a:meOf();}
function asActor(id,fn){const p=G._actor;G._actor=id;try{return fn();}finally{G._actor=p;}}
/* 나라의 ap를 인물 행동력으로 잇는다 (저장하지 않음). 내 나라가 아니면 예전처럼 나라 값 */
function installAP(){for(const n of Object.keys(G.nations||{})){const N=G.nations[n];if(!N)continue;const d=Object.getOwnPropertyDescriptor(N,'ap');if(d&&d.get)continue;const v=d?d.value:0;delete N.ap;if(N._ap==null)N._ap=v||0;
  Object.defineProperty(N,'ap',{configurable:true,enumerable:false,get(){if(n!==G.player)return 99;/* 다른 나라는 인물마다 행동력으로 따로 센다 (aiTurn) */const o=apActor();return o?Math.max(0,o.ap||0):0;},set(x){if(n!==G.player){this._ap=x;return;}const o=apActor();if(o)o.ap=Math.max(0,Math.round(x));}});}}
function refillAP(n){installAP();for(const o of G.officers)if(o.nation===n&&o.status==='active')o.ap=offAPMax(o);}
/* 내 나라 인물들의 남은 행동력 합 (일할 수 있는 사람만) */
function apLeftAll(){return G.officers.filter(o=>o.nation===G.player&&o.status==='active'&&!o.marching&&!o.travel&&!(o.injured>0&&o.id!==G.me)).reduce((a,o)=>a+Math.max(0,o.ap||0),0);}
/* 인물이 하는 일은 그 인물의 행동력을 쓴다 */
{const W=(name,idx)=>{const f=window[name];if(typeof f!=='function')return;window[name]=function(){const a=arguments;return asActor(a[idx],()=>f.apply(this,a));};};
  W('_doCommand',3);W('_recruit',2);W('propose',1);W('trainOff',1);/* 가르침은 먼저 나선 사람이 낸다: 청하면 제자, 가르쳐 주면 스승 */{const f=window.teach;window.teach=(n,t,p,s,ask)=>asActor(ask?p:t,()=>f(n,t,p,s,ask));}W('requestAid',2);W('talkTo',0);}
const makeElite=(n,r,o,t)=>asActor(o,()=>purseRun(n,r,o,'elite',()=>makeElite0(n,r,o,t)));
const drillUnit=(n,r,o,t,a,ix)=>asActor(o,()=>purseRun(n,r,o,'train',()=>orderTrack(n,r,o,()=>drillUnit0(n,r,o,t,a,ix))));
/* 맡긴 일을 거두면 행동력도 돌려준다 */
{const _dc=delegCancel;delegCancel=function(i){const d=(G.deleg||[])[i];const o=d&&OFF(d.off);const res=_dc.apply(this,arguments);if(d&&o&&o.status==='active'){o.ap=Math.min(offAPMax(o),(o.ap||0)+(d.ap||d.n||1));if(!o.travel&&!o.marching)o.busy=false;}return res;};}
/* 불러오기·새 나라 */
{const _lg=loadGame;loadGame=function(){const ok=_lg.apply(this,arguments);if(ok&&G&&G.nations){const had=G.officers.some(o=>o.nation===G.player&&o.ap!=null);installAP();if(!had)refillAP(G.player);}return ok;};}

/* 내 행동력도 같은 식 */
{const _am=apMax;apMax=function(n){if(n===G.player&&typeof meOf==='function'&&meOf())return offAPMax(meOf());return _am(n);};}
/* 적 나라의 이번 달 행동력 합 (정보용) */
function nationAPSum(n){return G.officers.filter(o=>o.nation===n&&o.status==='active').reduce((a,o)=>a+offAPMax(o),0);}

// ============================================================
//  태수 자율 권한 (왕으로 할 때, 내가 없는 고을): 🏠 내정만 · 🛡 반격 · ⚔ 적극
// ============================================================
const AUTH={home:{ic:'🏠',n:'내정만',d:'태수는 내정만 합니다'},
  counter:{ic:'🛡',n:'반격',d:'이웃 적이 우리를 노리고 군대를 내보냈거나 최근 3달 안에 쳐들어왔을 때, 병력이 1.3배 넘게 앞서면 그 고을을 되받아 칩니다'},
  active:{ic:'⚔',n:'적극',d:'전쟁 중인 나라의 이웃 고을이 약하면(1.5배 넘게 앞서면) 스스로 치고, 계략(꼬드기기·회유·첩보)도 씁니다'}};
/* 전쟁 태도는 고을 방침에서: 영토 확장 → 스스로 출정·계략, 방비·군사 위주 → 반격만, 나머지 → 출정하지 않음 */
const authOf=r=>{const p=r&&r.policy;return p==='expand'?'active':p==='army'||p==='defend'?'counter':'home';};
/* 쳐들어온 적의 출발 고을을 적어 둔다 (반격의 근거) */
{const _rm=resolveMarch;resolveMarch=async function(m){try{const t=R(m.to);if(t&&t.owner===G.player&&m.nation!==G.player)(G.hitBy=G.hitBy||{})[m.from]=G.turn;}catch(e){}return _rm.apply(this,arguments);};}
/* 태수가 출정을 따진다: 병력 7할을 보내되 고을엔 300 이상 남김. 지력이 낮을수록 적의 힘을 잘못 본다 (±24%: 지력 40) */
function govMarchPlan(n,r,gov,a){const tot=troopsSum(r.troops);if(tot<600)return null;
  const send={};for(const k in r.troops)send[k]=Math.floor((r.troops[k]||0)*.7/10)*10;let s=troopsSum(send);
  if(tot-s<300){const f=Math.max(0,(tot-300)/Math.max(1,s));for(const k in send)send[k]=Math.floor(send[k]*f/10)*10;s=troopsSum(send);}if(s<300)return null;
  const leaders=freeOfficers(n,r.id).filter(o=>!o.king&&o.id!==G.me).sort((x,y)=>(x===gov)-(y===gov)||ST(y,'lead')-ST(x,'lead'));if(!leaders.length)return null;
  const err=Math.max(0,(100-ST(gov,'int'))/250),mine=troopPower(send,r.train)*.8,cands=[];
  for(const id of neighborsOf(r.id)){const t=R(id);if(!t||t.owner===n||!atWar(n,t.owner)||treaty(n,t.owner)||graceFrom(n,t.owner))continue;if(G.marches.some(m=>m.nation===n&&m.to===id))continue;
    let why;if(a==='counter'){const hit=((G.hitBy||{})[id]??-99)>=G.turn-3,coming=G.marches.some(m=>m.nation===t.owner&&m.from===id&&R(m.to)&&R(m.to).owner===n);if(!hit&&!coming)continue;why=coming?'적이 군대를 내보낸 틈을 타':'쳐들어온 적에게 되갚으려';}else why='약한 틈을 노려';
    const ratio=mine/((regionStrength(t)+50)*rnd(1-err,1+err));if(ratio<(a==='counter'?1.3:1.5)-bentOf(gov)*.15)continue;cands.push({t,ratio,why,score:ratio+(t.nodeType==='왕도'?.3:0)});}
  if(!cands.length)return null;cands.sort((x,y)=>y.score-x.score);const c=cands[0];
  const g=gearOf(r),gear={},siege=isSiege(c.t),wet=TERRAIN_INFO[c.t.terrain].key==='river'||roadType(r.id,c.t.id)==='해로';
  for(const k in g){if(!(g[k]>0)||!GEAR[k])continue;const kind=GEAR[k].kind;if(kind==='engine'&&(siege||k==='catapult'||k==='hwacha'))gear[k]=k==='ballista'?Math.max(0,g[k]-1):g[k];if(kind==='ship'&&wet)gear[k]=g[k];}
  /* 군량: 그 고을 창고에서 싣고 간다. 모자라면 보낼 병력을 줄이고, 그래도 300이 안 되면 그만둔다 */
  const rt=marchRoute(n,r.id,c.t.id);if(!rt)return null;const avail=at(r.id,()=>G.nations[n].food);let need=marchFoodNeed(send,rt.hops);
  if(need>avail){const f=avail/Math.max(1,need)*.95;for(const k in send)send[k]=Math.floor(send[k]*f/10)*10;if(troopsSum(send)<300)return null;need=marchFoodNeed(send,rt.hops);}
  const food=Math.max(need,Math.min(marchFoodDefault(send,rt.hops),avail));
  return {t:c.t,ratio:c.ratio,why:c.why,send,offs:aiLeaders(r,leaders,send).map(o=>o.id),gear,food};}
/* 적극: 한 달에 15% 정도, 곳간 800 이상일 때 계략을 하나 쓴다 (지력 55 이상인 인물이 있을 때) */
function govPlot(n,r,gov){const N=G.nations[n];if(N.gold<800||Math.random()>.15)return;
  const ag=[gov,...freeOfficers(n,r.id).filter(o=>!o.king&&o.id!==G.me&&o!==gov)].sort((a,b)=>ST(b,'int')+ST(b,'cha')-ST(a,'int')-ST(a,'cha'))[0];if(!ag||ST(ag,'int')<55)return;
  const foes=G.officers.filter(o=>o.status==='active'&&o.nation!==n&&!o.king&&o.loyalty<55&&o.location&&atWar(n,o.nation)&&G.nations[o.nation]&&G.nations[o.nation].alive&&hopsBetween(r.id,o.location,4)<=3);
  let res=null,what='';
  if(foes.length){const t=foes.sort((a,b)=>a.loyalty-b.loyalty)[0],tr=R(t.location);
    if(tr.governor===t.id&&!t.traitorTo&&Math.random()<.5){res=suborn(n,ag.id,tr.id,300);what=`${tr.displayName} 태수 ${t.name} 꼬드기기`;}
    else{res=lureOfficer(n,ag.id,t.id,300,ranksOf(n)[Math.floor(ranksOf(n).length/2)].id);what=`${t.name} 회유`;}}
  else{const ts=neighborsOf(r.id).map(R).filter(t=>t.owner!==n&&atWar(n,t.owner));if(!ts.length)return;const t=pick(ts);res=spy(n,ag.id,t.id);what=`${t.displayName} 첩보`;}
  if(res)logMsg(`📜 ${ag.name}(${r.displayName})이(가) 스스로 계략을 썼다 — ${what}: ${res.msg}`,res.ok?'event':'');}
function govAutonomy(n){if(!isKing())return;const N=G.nations[n];if(!N||!N.alive||N.wander)return;let launched=0;
  for(const r of regionsOf(n)){const a=authOf(r);if(a==='home'||r.policy==='manual'||r.id===myRegionId())continue;
    const gov=r.governor?OFF(r.governor):null;if(!gov||gov.status!=='active'||gov.nation!==n||gov.location!==r.id||gov.marching||gov.travel||gov.injured>0)continue;
    if(a==='active')govPlot(n,r,gov);
    if(launched>=2||(r.authT??-9)>G.turn-3||G.marches.some(m=>m.nation===n&&m.from===r.id)||N.gold<300)continue;
    const p=govMarchPlan(n,r,gov,a);if(!p)continue;r.authT=G.turn;launched++;
    if(G.authAsk){(G.authProps=G.authProps||[]).push({rid:r.id,to:p.t.id,gov:gov.id,send:p.send,offs:p.offs,gear:p.gear,food:p.food,why:p.why,ratio:p.ratio,turn:G.turn});continue;}
    const res=orderMarch(n,r.id,p.t.id,p.send,p.offs,p.gear,p.food);
    if(res.ok)logMsg(`📜 ${gov.name}(${r.displayName} 태수)이(가) ${p.why} ${p.t.displayName}(으)로 ${fmt(troopsSum(res.march?res.march.troops:p.send))}명을 이끌고 출정했다`,'war');else r.authT=null;}}
/* 위임 내정보다 먼저 (나선 인물은 내정을 하지 않는다) */
{const _pt=playerNationTurn;playerNationTurn=function(){try{govAutonomy(G.player);}catch(e){console.error(e);}return _pt.apply(this,arguments);};}

/* 내정 위주 방침: 그 일을 먼저 한다 (할 게 없으면 false — 평소대로) */
function polWork(n,r,o,pol){const N=G.nations[n];if(N.gold<120)return false;const go=(c,a)=>{const res=doCommand(n,c,r.id,o.id,a);return !!(res&&res.ok);};
  if(pol==='agri')return r.agri<agriCap(r)-2?go('develop'):r.comm<commCap(r)-2?go('commerce'):false;
  if(pol==='comm')return r.comm<commCap(r)-2?go('commerce'):r.agri<agriCap(r)-2?go('develop'):false;
  if(pol==='smith'){const ks=techsFor(n).filter(k=>!techDone(n,k)&&techReqOK(n,k)).sort((a,b)=>TECHS[a].cost-TECHS[b].cost);if(ks.length&&N.gold>TECHS[ks[0]].cost+100)return go('research',ks[0]);
    const g=gearOf(r),ek=['catapult','ram','ladder','hwacha','ballista'].find(k=>techGearOK(n,k)&&!(g[k]>=2));return ek&&N.gold>400?go('engine',ek):false;}
  if(pol==='order'){if(r.loyalty<60&&N.food>1500)return go('relief');if(r.loyalty<85||(r.order||0)<80)return go('patrol');return false;}
  return false;}
/* 전쟁 태도는 방침에서 */

{const _pt2=playerNationTurn;playerNationTurn=function(){for(const r of regionsOf(G.player))if(r.policy==='grow')r.policy='balance';return _pt2.apply(this,arguments);};}
/* 계략: 그 고을 창고로, 같은 곳 첩보는 6달에 한 번 */
govPlot=function(n,r,gov){if(Math.random()>.15)return;const gold=at(r.id,()=>G.nations[n].gold);if(gold<500)return;
  const ag=[gov,...freeOfficers(n,r.id).filter(o=>!o.king&&o.id!==G.me&&o!==gov)].sort((a,b)=>ST(b,'int')+ST(b,'cha')-ST(a,'int')-ST(a,'cha'))[0];if(!ag||ST(ag,'int')<55)return;
  const foes=G.officers.filter(o=>o.status==='active'&&o.nation!==n&&!o.king&&o.loyalty<55&&o.location&&atWar(n,o.nation)&&G.nations[o.nation]&&G.nations[o.nation].alive&&hopsBetween(r.id,o.location,4)<=3);
  const S=G.govSpyT=G.govSpyT||{};let res=null,what='';
  at(r.id,()=>{if(foes.length){const t=foes.sort((a,b)=>a.loyalty-b.loyalty)[0],tr=R(t.location);if((S['o'+t.id]??-99)>G.turn-4)return;S['o'+t.id]=G.turn;
      if(tr.governor===t.id&&!t.traitorTo&&Math.random()<.5){res=suborn(n,ag.id,tr.id,300);what=`${tr.displayName} 태수 ${t.name} 꼬드기기`;}else{res=lureOfficer(n,ag.id,t.id,300,ranksOf(n)[Math.floor(ranksOf(n).length/2)].id);what=`${t.name} 회유`;}}
    else{const ts=neighborsOf(r.id).map(R).filter(t=>t.owner!==n&&atWar(n,t.owner)&&(S[t.id]??-99)<=G.turn-6);if(!ts.length)return;const t=pick(ts);S[t.id]=G.turn;res=spy(n,ag.id,t.id);what=`${t.displayName} 첩보`;}});
  if(res)logMsg(`📜 ${ag.name}(${r.displayName})이(가) 스스로 계략을 썼다 — ${what}: ${res.msg}`,res.ok?'event':'');};

/* 처음 가상 인물 수: 고을마다 한 사람은 있게 (왕과 역사 인물을 빼고 모자란 만큼). 세 나라는 적어도 열 남짓, 작은 나라도 넷은 된다. 중립은 고을 셋에 하나꼴 */
function baseOfficerCount(n,regs,fam){regs=regs||0;fam=fam||0;if(n==='중립')return Math.max(1,Math.round(regs/3));const mj=isMajor(n),want=mj?Math.max(n==='고구려'?13:11,regs+3):regs>=8?regs+3:Math.max(4,regs+1);return Math.max(mj?4:2,want-fam);}
/* 처음 자리: 도읍 밖 고을 가운데 사람이 가장 적은 곳부터 (같으면 국경, 그다음 큰 고을) */
function officerSeats(n,cap){const edge=r=>neighborsOf(r.id).some(id=>R(id).owner!==n)?1:0,L=regionsOf(n).filter(r=>r.id!==cap).sort((a,b)=>edge(b)-edge(a)||b.pop-a.pop);
  return {n:L.length,next(){if(!L.length)return cap;const c={};for(const o of G.officers)if(o.nation===n)c[o.location]=(c[o.location]||0)+1;let best=L[0];for(const r of L)if((c[r.id]||0)<(c[best.id]||0))best=r;return best.id;}};}
