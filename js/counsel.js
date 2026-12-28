/* ============================================================================
   군무 건의: 이 고을에서 무엇을 하면 좋을지 아뢴다
   - 왕과 그 고을 태수는 「받는」 쪽: 책사가 아뢴 것을 받아들이거나 물리친다 (cnRules)
   - 그 아래 사람은 「올리는」 쪽: 태수(없으면 왕)에게 건의하고, 받아들여지면 그 고을 사람이 달 끝에 한다 (cnOffer · cnPropose)
     윗사람이 유저면 가능성을 굴리지 않고 그 사람 화면에 묻는다 (mporder.js moAsk)
   - 고을에 책사가 있으면 지력이 가장 높은 책사가 나오고, 없으면 「책사 : …」로만 적는다
   - 급한 순서로 늘어놓는다. 개간·순찰·징병 같은 일은 단추를 누르면 건의한 책사가 제 행동력으로 맡아 한다 (cnDo)
   - 출정·원군·등용처럼 내가 정해야 하는 일은 그 창이 열린다. 책사가 없거나 행동력이 모자라면 시설이 열려 직접 한다
   ============================================================================ */
const cnPlace=(c,r)=>PLACES.find(p=>p.cmds.includes(c)&&(!p.cond||p.cond(r)));
// 시설을 연다. 지도에서 아뢴 것이면 그 고을 화면부터 연다
async function cnOpen(r,pid){if(UI.region!==r.id||UI.screen!=='region'){const c=UI.openCmd;await UI.openRegion(r.id);if(UI.region!==r.id)return;UI.openCmd=c;}UI.openPlace(pid);}
const cnAdvisor=r=>officersOf(G.player).filter(o=>o.status==='active'&&o.role==='책사'&&o.location===r.id&&o.id!==G.me&&!o.king&&!o.travel&&!o.marching).sort((a,b)=>ST(b,'int')-ST(a,'int'))[0]||null;
// 건의한 일을 맡아 할 수 있는 책사. 제 입으로 아뢴 일이니 관등이 나보다 높아도 태수가 받아들이면 맡는다
const cnDoer=r=>{const a=cnAdvisor(r);return a&&!isMeAny(a.id)&&(cnRules(r)||canBoss(a))&&!(a.injured>0)?a:null;};
const cnCan=(a,k)=>!!a&&(a.ap||0)>=(k==='recruit'?1:cmdAP(k));
const cnGiven=(r,a,k)=>(G.deleg||[]).filter(d=>d.region===r.id&&d.off===a.id&&d.key===k).length;
function cnDo(r,a,k){if(k!=='recruit')return doCommand(G.player,k,r.id,a.id,null,1,delegMode(a.id));
  const ts=recruitTypes(G.player,r).filter(x=>UT[x].cls!=='support').sort((x,y)=>(r.troops[y]||0)-(r.troops[x]||0)||UT[x].cost-UT[y].cost),t=ts[0],n=t?Math.floor(Math.min(500,maxRecruit(r),(r.gold||0)*.5/UT[t].cost*100)/10)*10:0;return n>=50?recruit(G.player,r.id,a.id,t,n):{ok:false,msg:'금전이나 장정이 모자랍니다'};}
// 명령 하나로 오르는 양 (맡을 책사, 없으면 그 고을에서 가장 잘하는 사람)
function cnBest(k,r){const a=cnDoer(r);if(cnCan(a,k))return `제가 맡으면 한 번에 약 +${Math.max(1,Math.round(orderEst(a,k,r)))}`;const L=officersOf(G.player).filter(o=>o.status==='active'&&o.location===r.id&&!o.travel&&!o.marching&&!(o.injured>0)&&(o.id===G.me||canBoss(o)));if(!L.length)return '';const o=L.sort((a,b)=>orderEst(b,k,r)-orderEst(a,k,r))[0];return `${o.id===G.me?'직접 하면':`${o.name}에게 맡기면`} 한 번에 약 +${Math.max(1,Math.round(orderEst(o,k,r)))}`;}
function counselList(r){const n=G.player,N=G.nations[n],need=orderNeed(r),L=[],men=troopsSum(r.troops),eat=Math.max(1,popFood(r)+eatOf(r)),mon=(r.food||0)/eat,fl=regionFlow(r),K=isKing(),boss=isBoss(),pet=cmdAsk(r.id);
  const add=(v,ic,t,why,say,go,lab)=>L.push({v,ic,t,why,say,go,lab}),cmd=(c,key)=>Object.assign(()=>{const p=cnPlace(c,r);if(!p)return toast('지금은 할 수 없습니다');UI.openCmd={[p.id]:key||CMD[c]&&CMD[c].name||null};UI._popUse=null;cnOpen(r,p.id);},{k:c});
  const place=(id,key)=>()=>{UI.openCmd={[id]:key||null};UI._popUse=null;cnOpen(r,id);};
  // 군사
  const foe=G.marches.filter(m=>m.nation!==n&&m.to===r.id),fm=foe.reduce((a,m)=>a+troopsSum(m.troops),0);
  if(foe.length){const src=reinforceSrc(r.id);add(fm>men?200:120,'🛡',src.length?'원군 부르기':'징병으로 수비 늘리기',`${foe[0].nation}의 군사 약 ${fmt(Math.round(fm/100)*100)}명이 오고 있습니다. 우리 병사는 ${fmt(men)}명입니다.`,src.length?'이웃 고을에서 원군을 부르는 것이 좋겠습니다.':'한 사람이라도 더 뽑아 성을 지키는 것이 좋겠습니다.',src.length?()=>reinforceDialog(r.id):cmd('recruit','징병'),src.length?'원군':'징병');}
  const nb=neighborsOf(r.id).map(R).filter(t=>t.owner!==n&&t.owner!=='중립'&&atWar(n,t.owner)),seen=t=>{const i=intelOf(t.id);return ['live','report'].includes(i.level)?troopsSum(i.d.troops):null;};
  const strong=nb.map(t=>({t,m:seen(t)})).filter(x=>x.m!=null).sort((a,b)=>b.m-a.m)[0];
  if(need.recruit){const low=strong&&strong.m>men*1.2,poor=mon<3||fl.g<-60;if(!poor)add(need.recruit+(low?35:0)+(men<500?25:0),uic('conscription'),'징병',low?`이웃한 ${strong.t.displayName}의 병사가 ${fmt(strong.m)}명으로 우리(${fmt(men)}명)보다 많습니다.`:`주둔한 병사는 ${fmt(men)}명이고, 뽑을 수 있는 장정이 ${fmt(maxRecruit(r))}명 있습니다.`,'징병을 하는 것이 좋겠습니다.',cmd('recruit','징병'));}
  if(need.train>10&&men>0)add(need.train,uic('training'),'훈련',`병사들의 훈련도가 ${Math.round(r.train)}입니다. ${cnBest('train',r)}`,'훈련을 하는 것이 좋겠습니다.',cmd('train'));
  if(need.repair)add(need.repair+(foe.length?60:0),uic('cmWall'),'성벽 보수',`성벽이 ${Math.round(wallEff(r))}/${r.maxWall}입니다.${fortHpOf(r)?' 지난 싸움에 상한 곳도 있습니다.':''} ${cnBest('repair',r)}`,'성벽을 고치는 것이 좋겠습니다.',cmd('repair'));
  if(!foe.length&&men>=500&&canCommand(r.id)){const goal=marchTargets(r.id).filter(x=>x.rt.hops<=2&&!treaty(n,x.t.owner)).map(x=>({t:x.t,m:x.t.owner==='중립'?troopsSum(x.t.troops):seen(x.t)})),win=goal.filter(x=>x.m!=null&&men*.75>=x.m*(isSiege(x.t)?1.7:1.3)).sort((a,b)=>a.m-b.m)[0];
    if(win&&mon>=2)add(win.t.owner==='중립'?52:46,uic('cmMarch'),'출정',`${win.t.displayName}(${win.t.owner})의 병사는 약 ${fmt(win.m)}명뿐입니다. 우리는 ${fmt(men)}명입니다.`,`${cJo(win.t.displayName,'을','를')} 치는 것이 좋겠습니다.${pet?' 왕의 허락을 먼저 받아야 합니다.':''}`,()=>marchDialog(r.id,win.t.id));
    else{const dark=nb.filter(t=>seen(t)==null&&plotAgents(n,t.id).length)[0];if(dark)add(34,'🔎','첩보',`이웃한 ${dark.displayName}(${dark.owner})의 형편을 알지 못합니다.`,'먼저 첩보를 보내 살피는 것이 좋겠습니다.',()=>plotDialog(dark.id));}}
  if(canCmdSquad(r.id)&&men>0){let c=0;for(const k in r.troops)if(r.troops[k]>0)c+=squadsOf(r,k).filter(x=>!x.c).length;const idle=officersOf(n).filter(o=>o.location===r.id&&o.status==='active'&&!o.king).length;if(c&&idle>1)add(24,uic('cmLeader'),'지휘관 배정',`지휘관이 없는 부대가 ${c}개 있습니다.`,'부대마다 지휘관을 세우는 것이 좋겠습니다.',place('barracks','부대'),'병영');}
  // 살림
  if(mon<4)add(mon<1.5?150:mon<2.5?95:55,uic('cmSupply'),canSupplyAsk(r.id)?'지원 요청':'식량 마련',`식량이 약 ${mon.toFixed(1)}달 치밖에 남지 않았습니다.`,canSupplyAsk(r.id)?'다른 고을에 식량을 청하는 것이 좋겠습니다.':'시장에서 식량을 사들이거나 다른 고을에서 실어 오는 것이 좋겠습니다.',canSupplyAsk(r.id)?()=>supplyDialog(r.id):place('shop','곡물 거래'));
  if((r.gold||0)<150)add(fl.g<0?80:48,'💰',canSupplyAsk(r.id)?'지원 요청':'상업',`창고의 금전이 ${fmt(r.gold||0)}뿐이고 달마다 ${fl.g<0?'−':'+'}${fmt(Math.abs(Math.round(fl.g)))}입니다.`,canSupplyAsk(r.id)?'다른 고을에 금전을 청하는 것이 좋겠습니다.':'시장을 키워 세금을 늘리는 것이 좋겠습니다.',canSupplyAsk(r.id)?()=>supplyDialog(r.id):cmd('commerce'));
  if(r.damage>.05)add(40+r.damage*120,uic('cmWall'),'복구',`전쟁으로 고을의 ${Math.round(r.damage*100)}%가 부서졌습니다.`,'부서진 집과 밭을 되살리는 것이 좋겠습니다.',cmd('rebuild'));
  if(need.develop>8)add(need.develop*.75+([2,3,4,5,6,7].includes(G.month)?6:0)+(mon<6?14:0),uic('cmFarm'),'개간',`농업이 ${Math.round(r.agri)}/${agriCap(r)}입니다. ${cnBest('develop',r)}`,'농지를 개간하는 것이 좋겠습니다.',cmd('develop'));
  if(need.commerce>8)add(need.commerce*.75+(fl.g<0?16:0),uic('cmTrade'),'상업',`상업이 ${Math.round(r.comm)}/${commCap(r)}입니다. ${cnBest('commerce',r)}`,'시장을 키우는 것이 좋겠습니다.',cmd('commerce'));
  if(need.patrol)add(need.patrol+(r.order<50?25:0),uic('cmPatrol'),'순찰',`치안이 ${Math.round(r.order)}입니다. ${cnBest('patrol',r)}`,'고을을 순찰해 도적을 막는 것이 좋겠습니다.',cmd('patrol'));
  if(r.loyalty<65)add((80-r.loyalty)*1.2+(r.loyalty<35?40:0),uic('cmRelief'),(r.food||0)>2500?'구휼':'법회',`민심이 ${Math.round(r.loyalty)}입니다.${r.loyalty<35?' 이대로 두면 들고일어날 수 있습니다.':''}`,(r.food||0)>2500?'곡식을 풀어 백성을 달래는 것이 좋겠습니다.':'법회를 열어 백성을 달래는 것이 좋겠습니다.',cmd((r.food||0)>2500?'relief':'ceremony'));
  // 사람
  if(K&&r.id!==N.capital&&r.id!==myRegionId()&&!(r.governor&&OFF(r.governor))&&!r.govPending)add(60,'👤','태수 임명','이 고을에는 태수가 없습니다.','태수를 세우는 것이 좋겠습니다.',place('office','태수 임명'));
  if(boss){const idle=officersOf(n).filter(o=>o.location===r.id&&canDuty(o)&&odIdle(o)&&!(o.injured>0)).length;if(idle)add(28+idle*4,cic('policy'),'임무 부여',`임무가 없는 인재가 ${idle}명 있습니다.`,'쉬고 있는 인재에게 임무를 주는 것이 좋겠습니다.',()=>{UI.od=UI.od||{};UI.od.un=true;orderBoard({how:'duty',rid:r.id});});}
  {const sick=officersOf(n).filter(o=>o.status==='active'&&o.location===r.id&&(o.injured>0||o.sick>0));if(sick.length)add(36,uic('physician'),'치료',`${cJo(sick.slice(0,3).map(o=>o.name).join(', ')+(sick.length>3?` 외 ${sick.length-3}명`:''),'이','가')} 다치거나 앓고 있습니다.`,'의원에서 치료하는 것이 좋겠습니다.',cmd('heal'));}
  {const ron=foundRonin(r.id);if(ron.length)add(42,uic('findTalent2'),'인재 등용',`${ron[0].name}${ron.length>1?` 외 ${ron.length-1}명`:''}의 재야 인재가 이 고을에 있습니다.`,'주막에서 만나 우리 사람으로 삼는 것이 좋겠습니다.',place('inn'),'주막');}
  return L.sort((a,b)=>b.v-a.v);}
// ---------- 올리는 쪽 ----------
const cnRules=r=>isWander()||isKing()||ruleDomain().has(r.id);
const cnMode=r=>cnRules(r)?'받기':'올리기';
const cnAsked=()=>G.cnAsk&&G.cnAsk.t===G.turn?G.cnAsk:(G.cnAsk={t:G.turn,k:[]});
// 받아들여지면 맡을 사람: 유저가 아닌 이 고을 사람 가운데 행동력이 남고 그 일을 가장 잘하는 이
function cnHand(r,k){const st=CMD[k]&&CMD[k].stat||'lead';return officersOf(G.player).filter(o=>o.status==='active'&&o.location===r.id&&o.id!==G.me&&!isMeAny(o.id)&&!o.travel&&!o.marching&&!(o.injured>0)&&!o.busy&&cnCan(o,k)).sort((a,b)=>(a.king?1:0)-(b.king?1:0)||ST(b,st)-ST(a,st))[0]||null;}
function cnOdds(r,x){const b=cmdBossOf(r),me=meOf();if(!b||!me)return 0;const fav=G.favor==null?50:G.favor;return clampN(.42+clampN((x.v-40)/260,-.12,.25)+bondOf(me,b)/260+(b.king?(fav-50)/220:0)+(ST(me,'int')-60)/260+(me.role==='책사'?.06:0)+(rkLv(me)>=4?.05:0)+(rkLv(me)>=6?.07:0),.06,.94);}
function cnWhy(r,x){const me=meOf(),b=cmdBossOf(r);if(!me||!b||b.id===me.id)return '건의할 윗사람이 없습니다';if(me.status!=='active'||me.location!==r.id||me.travel||me.marching)return '그 고을에 있어야 건의할 수 있습니다';if(cnAsked().k.includes(x.go.k))return '이달에는 이미 건의했습니다';if(G.nations[G.player].ap<1)return '행동력이 없습니다';if(!cnHand(r,x.go.k))return '일을 맡을 사람이 이 고을에 없습니다';return '';}
// 받아들여진 일을 시킨다. 비용은 고을 창고에서 낸다 (그 사람 활동비가 아니라)
function cnCarry(r,k){const o=cnHand(r,k);if(!o)return {ok:false,msg:'일을 맡을 사람이 이 고을에 없습니다'};const was=PURSE_IN;PURSE_IN=true;try{const N=G.nations[G.player],ap=N.ap,res=k==='recruit'?cnDo(r,o,k):doCommand(G.player,k,r.id,o.id,null,1,'order');N.ap=ap;return {...res,o};}finally{PURSE_IN=was;}}
function cnPropose(rid,x){const r=R(rid),k=x.go.k,why=cnWhy(r,x),N=G.nations[G.player],me=meOf(),b=cmdBossOf(r);if(why)return {ok:false,msg:why};
  const mark=()=>cnAsked().k.push(k),bk=`${b.king?'왕':'태수'} ${b.name}`,yes=()=>{const c=cnCarry(r,k);if(!c.ok)return {ok:false,said:true,msg:`${cJo(bk,'은','는')} 옳은 말이라 했으나 하지 못했다 — ${c.msg}`};addMerit(me,.5);addBond(me,b,1);if(b.king)G.favor=Math.min(100,(G.favor==null?50:G.favor)+1);return {ok:true,said:true,msg:`📜 ${cJo(bk,'이','가')} 「${x.t}」 건의를 받아들여 ${c.o.name}에게 맡겼다.${c.order?' 달이 끝날 때 한다.':' '+c.msg}`};};
  if(typeof mpFoeMe==='function'&&mpFoeMe(b.id)>=0){const res=moAsk(b,`[군무 건의] ${r.displayName}: ${x.why.replace(/ (직접 하면|제가 맡으면|\S+에게 맡기면).*$/,'')} ${x.say}`,()=>{N.ap--;return yes();},()=>{});if(res.wait)mark();return res;}
  const p=cnOdds(r,x);mark();N.ap--;if(Math.random()<p)return yes();addBond(me,b,-1);if(b.king)G.favor=Math.max(0,(G.favor==null?50:G.favor)-1);return {ok:false,said:true,msg:`${cJo(bk,'이','가')} 「${x.t}」 건의를 물리쳤다.`};}
function cnOffer(r,all,said){const me=meOf(),b=cmdBossOf(r),L=counselList(r),show=all?L:L.slice(0,4),N=G.nations[G.player];
  modal(`<div class="modal-head"><h2>\u{1F4DC} 군무 건의 올리기 — ${esc(r.displayName)}</h2><button onclick="closeModal()">닫기</button></div>
    ${b?`<div class="nd-head">${portraitHTML(b,64)}<div><b>${esc(b.name)}</b> <span class="tag gold">${b.king?'왕':'태수'}</span> ${personaTag(b)}<br><small class="muted">${b.king?`왕의 신임 ${Math.round(G.favor==null?50:G.favor)}`:`나와의 친밀 ${Math.round(bondOf(me,b))}`}${typeof mpFoeMe==='function'&&mpFoeMe(b.id)>=0?` · 유저 ${esc(mpNickOf(mpFoeMe(b.id)))}`:''} · 내 행동력 <b>${N.ap}</b></small></div></div>`:''}
    <p class="small muted" style="margin:6px 0">이 고을에 필요한 일을 ${b?`${b.king?'왕':'태수'}에게`:''} 건의합니다. 받아들여지면 다른 인재가 그 일을 맡고, 나는 공적과 신뢰를 얻습니다.</p>
    ${said?`<p class="cn-said">${esc(said)}</p>`:''}
    <div class="cn-list">${show.length?show.map((x,i)=>{const k=x.go.k,why=k?cnWhy(r,x):'',u=b&&typeof mpFoeMe==='function'&&mpFoeMe(b.id)>=0,h=k&&cnHand(r,k);return `<div class="cn-row"><span class="cn-ic">${x.ic}</span><div class="cn-say"><p>${esc(x.say)}</p><small class="muted">${esc(x.why)}</small></div><span class="cn-act">${k?`<button class="${why?'':'primary'}" data-cp="${i}" ${why?`disabled title="${esc(why)}"`:''}>🙏 건의한다 · ${esc(x.lab||x.t)}</button><small class="muted">${why?esc(why):`행동력 1 · ${u?'상대가 직접 정함':`받아들일 듯 ${Math.round(cnOdds(r,x)*100)}%`}${h?` · 맡을 이 ${esc(h.name)}`:''}`}</small><button class="small" data-cg="${i}">직접 한다 ▸</button>`:`<button data-cg="${i}">${esc(x.lab||x.t)} ▸</button>`}</span></div>`;}).join(''):'<div class="cn-row"><div class="cn-say"><p>고을이 두루 안정되어 있습니다. 지금은 건의할 일이 없습니다.</p></div></div>'}</div>
    <div class="modal-btns">${L.length>4?`<button id="cn-all" style="margin-right:auto">${all?'급한 것만 보기':`나머지 ${L.length-4}가지 더 보기`}</button>`:''}<button onclick="closeModal()">닫기</button></div>`,box=>{
    box.querySelectorAll('[data-cg]').forEach(q=>q.onclick=()=>{const x=show[+q.dataset.cg];closeModal();x.go();});
    box.querySelectorAll('[data-cp]').forEach(q=>q.onclick=()=>{const res=cnPropose(r.id,show[+q.dataset.cp]);if(res.said&&!res.wait)logMsg(res.msg,res.ok?'event':'');if(typeof resSfx==='function')resSfx(res,'ok');refreshAll();counselDialog(r.id,all,res.msg);});
    const m=box.querySelector('#cn-all');if(m)m.onclick=()=>counselDialog(r.id,!all);});}
// ---------- 받는 쪽 ----------
// 물리친 건의는 이달에 다시 아뢰지 않는다 (화면에서만)
const cnNo=r=>{const c=UI.cnNo;return c&&c.t===G.turn&&c.g===G.player?c.s:(UI.cnNo={t:G.turn,g:G.player,s:new Set()}).s;};
function counselDialog(rid,all,said){const r=R(rid==null?UI.region:rid);if(!r||r.owner!==G.player)return;if(!cnRules(r))return cnOffer(r,all,said);const a=cnAdvisor(r),dr=cnDoer(r),L=counselList(r).filter(x=>!cnNo().has(r.id+x.t)),show=all?L:L.slice(0,3),who=a?esc(a.name):'책사',lead=['가장 급한 일입니다.','그다음으로,','그리고'];
  const lv=v=>v>=90?['급함','hot']:v>=45?['권함','mid']:['여유 있을 때','low'];
  modal(`<div class="modal-head"><h2>\u{1F4DC} 군무 건의 받기 — ${esc(r.displayName)}</h2><button onclick="closeModal()">닫기</button></div>
    ${a?`<div class="nd-head">${portraitHTML(a,64)}<div><b>${esc(a.name)}</b> <span class="tag blue">책사</span> ${personaTag(a)}<br><small class="muted">지력 ${ST(a,'int')} · 정치 ${ST(a,'pol')}${dr?` · 남은 행동력 <b>${a.ap||0}</b>/${offAPMax(a)}`:''}</small></div></div>`:''}
    ${said?`<p class="cn-said"><b class="cn-who">${who} :</b> ${esc(said)}</p>`:''}
    ${show.length?`<div class="cn-list">${show.map((x,i)=>{const [t,c]=lv(x.v);return `<div class="cn-row"><span class="cn-ic">${x.ic}</span><div class="cn-say"><p><b class="cn-who">${who} :</b> ${i<3?lead[i]+' ':''}${esc(x.say)}</p><small class="muted"><em class="cn-lv ${c}">${t}</em> ${esc(x.why)}</small></div>${(()=>{const k=x.go.k,on=k&&cnCan(dr,k),g=on||k&&dr?cnGiven(r,dr,k):0;return `<span class="cn-act"><button class="${i?'':'primary'}" data-cn="${i}" title="${on?`건의를 받아들여 ${esc(dr.name)}에게 맡깁니다`:'창을 열어 직접 정합니다'}">${on?`받아들인다 · ${esc(x.lab||x.t)}`:k&&dr?`직접 · ${esc(x.lab||x.t)}`:esc(x.lab||x.t)+' ▸'}</button><small class="muted">${on?`행동력 ${k==='recruit'?1:cmdAP(k)}`:k&&dr?'책사 행동력 없음':''}${g?`${on?' · ':''}<b>이달 ${g}번 맡김</b>`:''}</small><button class="small" data-cno="${i}">물리친다</button></span>`;})()}</div>`;}).join('')}</div>`
      :`<div class="cn-list"><div class="cn-row"><div class="cn-say"><p><b class="cn-who">${who} :</b> 고을이 두루 안정되어 있습니다. 지금은 급히 할 일이 없습니다.</p></div></div></div>`}
    ${a?dr?`<p class="small muted">「받아들인다」를 누르면 ${cJo(esc(a.name),'이','가')} 제 행동력으로 맡아 합니다. 물리친 건의는 이달에 다시 아뢰지 않습니다. ▸ 표시가 있는 일은 창을 열어 직접 정합니다.</p>`:'':'<p class="small muted">이 고을에 책사를 두면 그 책사가 직접 나와 아뢰고 일도 맡습니다.</p>'}
    <div class="modal-btns">${L.length>3?`<button id="cn-all" style="margin-right:auto">${all?'급한 것만 보기':`나머지 건의 ${L.length-3}가지 더 보기`}</button>`:''}<button onclick="closeModal()">알겠다</button></div>`,box=>{
    box.querySelectorAll('[data-cn]').forEach(b=>b.onclick=()=>{const x=show[+b.dataset.cn],k=x.go.k;if(k&&cnCan(dr,k)){const res=cnDo(r,dr,k);if(typeof resSfx==='function')resSfx(res,'ok');if(res.ok&&!res.order)logMsg(`${r.displayName}: ${dr.name} — ${res.msg}`);refreshAll();return counselDialog(r.id,all,res.ok?res.order?`맡겨 주십시오. ${x.t} 일은 이달이 끝날 때까지 해 놓겠습니다.`:`분부대로 했습니다. ${res.msg}`:`송구하오나 할 수 없습니다. ${res.msg}`);}closeModal();x.go();});box.querySelectorAll('[data-cno]').forEach(b=>b.onclick=()=>{cnNo().add(r.id+show[+b.dataset.cno].t);counselDialog(r.id,all);});const m=box.querySelector('#cn-all');if(m)m.onclick=()=>counselDialog(r.id,!all);});}
