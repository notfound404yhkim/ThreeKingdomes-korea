/* ============================================================================
   비용 나누기 (우리나라 고을만)
   - 임무비: 왕·태수가 명령을 내리면 그 일에 쓸 금전을 창고에서 따로 떼어 둔다. 맡은 사람만 쓰고, 남으면 창고로 돌아간다.
   - 활동비: 그 밖의 일은 달마다 고을 창고를 인재 수로 나눈 제 몫 안에서만 쓴다. 먼저 일한 사람이 다 써 버리지 못한다.
   - 그 고을을 다스리는 나(왕·태수)는 창고를 자유롭게 쓴다. 병기·배·연구는 고을 공사라 내 몫을 따지지 않는다.
   ============================================================================ */
const PURSE={floor:120,rate:.85,boss:1.5};// 한 사람 몫의 바닥 · 나눠 쓰는 창고 비율 · 태수 몫의 배수
const PURSE_BIG=['engine','ship','research'];
const FUND_KINDS={develop:['develop'],commerce:['commerce'],repair:['repair'],patrol:['patrol'],train:['train'],relief:['relief','ceremony'],recruit:['recruit']};
// 이달 이 고을의 몫: 달이 시작될 때의 창고를 그때 있는 인재 수로 나눈다
function purseOf(r){let p=r.purse;if(!p||p.t!==G.turn){const n=Math.max(1,officersOf(r.owner).filter(o=>o.location===r.id&&o.status==='active'&&!o.travel&&!o.marching&&!(o.injured>0)).length);p=r.purse={t:G.turn,base:Math.max(0,Math.round(r.gold||0)),n,used:{}};}return p;}
function purseShare(r,o){const p=purseOf(r),s=Math.max(PURSE.floor,p.base*PURSE.rate/p.n);return Math.round(s*(r.governor===o.id||o.king?PURSE.boss:1));}
let PURSE_AUTO=false;// 달 끝에 인재들이 알아서 일하는 동안
const purseFree=(r,o)=>!PURSE_AUTO&&!!o&&canCmdSquad(r.id);// 내가 다스리는 고을에서 내가 시키는 일은 몫을 따지지 않는다
// 창고에서 이 사람이 더 쓸 수 있는 금전 (임무비는 빼고)
function purseLeft(r,o,kind){const have=Math.max(0,r.gold||0);if(!o||r.owner!==G.player||purseFree(r,o))return have;if(o.id===G.me&&PURSE_BIG.includes(kind))return have;
  const me=meOf(),keep=o.id!==G.me&&me&&me.location===r.id&&!me.travel&&!me.marching?PURSE.floor:0;/* 내가 있는 고을에서는 내 몫을 남겨 둔다 */
  return Math.max(0,Math.min(have-keep,purseShare(r,o)-(purseOf(r).used[o.id]||0)));}
// ---------- 임무비 ----------
// 남은 일을 다 하는 데 드는 금전. full: 가장 비싼 병과로 뽑아도 되게 넉넉히 (남으면 창고로 돌아간다)
function fundCost(od,full){const r=R(od.rid),left=od.goal>0?clampN(1-od.done/od.goal,0,1):0;if(!left)return 0;const ap=Math.max(1,Math.ceil((od.work||1)*1.2*left));
  if(od.kind==='recruit'){const cs=(od.unit?[od.unit]:recruitTypes(G.player,r).filter(k=>UT[k].cls!=='support'&&(!full||!REGION_UNITS[k]))).map(k=>UT[k].cost);return cs.length?Math.ceil((full?Math.max(...cs):cs.reduce((a,b)=>a+b,0)/cs.length)*(od.goal-od.done)/100):0;}
  if(od.kind==='relief')return 0;if(od.kind==='train')return ap*60;return Math.round(ap*CMD[od.kind].cost/cmdAP(od.kind));}
// 내가 받은 명령의 돈을 대는 곳: 그 고을 → 도읍 → 넉넉한 다른 고을 [고을, 낼 수 있는 금전]
// 남겨 둘 몫은 달이 시작될 때의 창고로 정한다 (여러 번 채워도 창고가 마르지 않게)
function fundFrom(r){const cap=capOf(G.player),room=(t,k)=>Math.max(0,(t.gold||0)-Math.max(0,purseOf(t).base)*k),a=[[r,room(r,.1)]];if(cap&&cap!==r)a.push([cap,room(cap,.4)]);
  for(const t of regionsOf(G.player).filter(t=>t!==r&&t!==cap).sort((x,y)=>(y.gold||0)-(x.gold||0)))a.push([t,Math.max(0,Math.min((t.gold||0)-100,room(t,.4)))]);return a;}
const fundRoom=r=>fundFrom(r).reduce((a,x)=>a+x[1],0);
function fundTake(r,want){let g=0;for(const [t,m] of fundFrom(r)){const x=Math.floor(Math.min(want-g,m));if(x>0){t.gold-=x;g+=x;}if(g>=want)break;}return g;}
const fundOrders=()=>[G.order,...(G.orders||[])].filter(od=>od&&od.D!=null&&CMD_OK(od));
const CMD_OK=od=>!!FUND_KINDS[od.kind]&&!!R(od.rid);
// 새 명령에는 임무비를 떼어 주고, 끝나거나 거둔 명령의 남은 돈은 창고로 돌려놓는다
function fundSweep(){if(!G||!G.regions||!G.nations[G.player])return;const F=G.funds=G.funds||{},L=isWander()?[]:fundOrders(),live=new Set();
  for(const od of L){if(od.fid==null){const r=R(od.rid);if(r.owner!==G.player)continue;od.fid=G.fundSeq=(G.fundSeq||0)+1;if(od.to===G.me){const need=fundCost(od,true),g=fundTake(r,need);F[od.fid]={rid:r.id,g,all:g,need,t:G.turn};live.add(String(od.fid));continue;}const need=od.done>=od.goal?0:fundCost(od),cap=capOf(G.player),a=Math.floor(Math.min(need,Math.max(0,(r.gold||0)*.7))),b=cap&&cap!==r?Math.floor(Math.min(need-a,Math.max(0,(cap.gold||0)*.3))):0;
      r.gold=(r.gold||0)-a;if(b)cap.gold-=b;F[od.fid]={rid:r.id,g:a+b,all:a+b,need,t:G.turn};}
    else{const f=F[od.fid],r=f&&R(f.rid);if(f&&r&&od.to===G.me){/* 남은 일에 드는 만큼 모자라면 바로 채워 준다 */const x=od.done<od.goal&&r.owner===G.player?fundCost(od,true)-Math.floor(f.g):0;if(x>=10){const g=fundTake(r,x);f.g+=g;f.all+=g;}}else if(f&&r&&f.t!==G.turn){f.t=G.turn;const x=Math.floor(Math.min((f.need||0)-f.all,Math.max(0,(r.gold||0)*.5)));if(x>=10&&od.done<od.goal&&r.owner===G.player){r.gold-=x;f.g+=x;f.all+=x;}}}
    live.add(String(od.fid));}
  for(const id of Object.keys(F))if(!live.has(id)){const f=F[id],r=R(f.rid);if(r&&r.owner===G.player&&f.g>0)r.gold=(r.gold||0)+f.g;delete F[id];}}
const fundOf=od=>od&&od.fid!=null&&G.funds&&G.funds[od.fid]||null;
function fundFor(r,o,kind,unit){const od=o&&orderOf(o.id);if(od&&od.unit&&unit&&unit!==od.unit)return null;/* 다른 병과를 뽑는 데는 못 쓴다 */return od&&od.rid===r.id&&(FUND_KINDS[od.kind]||[]).includes(kind)?fundOf(od):null;}
// 화면: 이 사람이 이 일에 쓸 수 있는 금전
function purseHave(r,kind,o,unit){if(!r||r.owner!==G.player||isWander())return r&&r.gold||0;o=o||meOf();const f=fundFor(r,o,kind,unit);return purseLeft(r,o,kind)+(f?f.g:0);}
// 일을 하는 동안 쓸 수 있는 돈만 창고에 보이게 하고, 쓴 만큼 임무비 → 제 몫 순서로 뺀다
let PURSE_IN=false;
function purseRun(nation,rid,offId,kind,fn,unit){const r=R(rid),o=OFF(offId);if(PURSE_IN||nation!==G.player||!r||r.owner!==nation||!o||isWander())return fn();fundSweep();
  const f=fundFor(r,o,kind,unit),use=f?f.g:0,all=r.gold||0,lim=purseLeft(r,o,kind),mine=Math.min(all,lim),p=purseOf(r);if(all<0&&!use)return fn();let res;PURSE_IN=true;r.gold=mine+use;
  try{res=fn();}finally{PURSE_IN=false;const d=mine+use-r.gold,ff=Math.min(use,Math.max(0,d));if(f)f.g=Math.max(0,f.g-ff);const s=d-ff;r.gold=all-s;if(s>0)p.used[o.id]=(p.used[o.id]||0)+s;}
  if(res&&!res.ok&&/금전.*(부족|모자)/.test(res.msg||'')&&all-mine>=1)res.msg=`${o.id===G.me?'이달 내':o.name+'의 이달'} 활동비가 모자랍니다 (몫 ${fmt(purseShare(r,o))} · 남은 ${fmt(Math.floor(lim))}). 창고의 나머지는 다른 인재의 몫이고, 다음 달에 다시 나눕니다`;
  return res;}
{const _dc=_doCommand;_doCommand=function(n,key,rid,offId,arg,apN,mode){if(mode==='exec')return _dc.apply(this,arguments);const a=arguments;return purseRun(n,rid,offId,key,()=>_dc.apply(this,a));};}
{const _rc=_recruit;_recruit=function(n,rid,offId,type){const a=arguments;return purseRun(n,rid,offId,'recruit',()=>_rc.apply(this,a),type);};}
{const _og=orderGive;orderGive=function(toId){const res=_og.apply(this,arguments);if(res&&res.ok){fundSweep();const f=fundOf(orderOf(toId));if(f&&f.all)res.msg+=` 임무비 금전 ${fmt(f.all)}을 따로 떼어 주었다.`;}return res;};}
{const _ra=refreshAll;refreshAll=function(){try{fundSweep();}catch(e){console.error(e);}return _ra.apply(this,arguments);};}
{const _et=endTurn;endTurn=async function(){const res=await _et.apply(this,arguments);try{sstep(()=>{fundSweep();for(const r of regionsOf(G.player))purseOf(r);});}catch(e){console.error(e);}return res;};}
{const _pn=playerNationTurn;playerNationTurn=function(){PURSE_AUTO=true;try{return _pn.apply(this,arguments);}finally{PURSE_AUTO=false;}};}
// ---------- 화면 ----------
{const _oh=orderHero;orderHero=function(od,by){fundSweep();const f=fundOf(od),h=_oh.apply(this,arguments);if(!f)return h;return h+`<div class="purse-line fund">💰 <b>임무비</b> ${f.all?`금전 <b>${fmt(Math.floor(f.g))}</b>${f.g<f.all?` / ${fmt(f.all)}`:''} — 이 일에만 쓰도록 따로 받은 돈입니다. 남으면 창고로 돌아갑니다.`:od.kind==='relief'?'없음 — 구휼은 고을 식량으로 합니다.':'창고가 비어 받지 못했습니다. 내 활동비로 해야 합니다.'}</div>`;};}
function purseLine(r,kind,o,unit){o=o||meOf();if(!o||r.owner!==G.player||isWander())return '';const f=fundFor(r,o,kind,unit),a=[],who=o.id===G.me?'내':esc(o.name);if(f&&f.g>0)a.push(`<b>임무비 ${fmt(Math.floor(f.g))}</b> <small>(먼저 씀)</small>`);
  if(!purseFree(r,o)&&!(o.id===G.me&&PURSE_BIG.includes(kind)))a.push(`${who} 활동비 <b>${fmt(Math.floor(purseLeft(r,o,kind)))}</b> / ${fmt(purseShare(r,o))} <small class="muted">창고를 인재 ${purseOf(r).n}명이 나눠 씁니다</small>`);
  if(kind==='train'){const q=fundFor(r,o,'recruit');if(q&&q.g>0)a.unshift(`<b>징병 임무비 ${fmt(Math.floor(q.g))}</b>`);}
  return a.length?`<div class="purse-line">💰 ${a.join(' · ')}</div>`:'';}
// 임무를 줄 때: 임무비로 얼마를 떼어 주고, 어느 창고에서 나가는지 (fundSweep과 같은 식)
function fundPlan(od){const r=R(od.rid),cap=capOf(G.player),need=fundCost(od),a=Math.floor(Math.min(need,Math.max(0,(r.gold||0)*.7))),b=cap&&cap!==r?Math.floor(Math.min(need-a,Math.max(0,(cap.gold||0)*.3))):0;return {r,cap,need,a,b,lack:Math.max(0,need-a-b)};}
function fundPlanHTML(od){if(od.kind==='relief')return '<div class="fund-plan">💰 <b>임무비</b> 없음 <small>고을 식량으로 수행합니다</small></div>';const p=fundPlan(od),g=p.a+p.b;
  return `<div class="fund-plan${p.lack?' lack':''}">💰 <b>임무비</b> 금전 <b class="fp-n">${fmt(g)}</b>${p.lack?` / 필요 ${fmt(p.need)}`:''} <small>${esc(p.r.displayName)} 창고 ${fmt(Math.floor(p.r.gold||0))} → <b>${fmt(Math.floor((p.r.gold||0)-p.a))}</b>${p.b?` · 도읍 창고 ${fmt(Math.floor(p.cap.gold||0))} → <b>${fmt(Math.floor((p.cap.gold||0)-p.b))}</b>`:''}</small>${p.lack?`<small class="red">${fmt(p.lack)} 부족합니다. 창고가 차는 대로 채워 주며, 그만큼 늦어질 수 있습니다.</small>`:'<small>남은 임무비는 창고로 돌아옵니다</small>'}</div>`;}
// 일괄 배정: 모두 합쳐 얼마를 떼어 주고, 고을 창고마다 얼마가 남는지
function fundManyHTML(L,cost,short){if(!cost)return '<div class="fund-plan">💰 <b>임무비</b> 없음 <small>고을 식량으로 수행합니다</small></div>';const cap=capOf(G.player),out={};let fromCap=0;for(const x of L){if(!x.cost)continue;const r=x.r,z=out[r.id]=out[r.id]||{r,room:Math.max(0,(r.gold||0)*(r===cap?.6:.7)),g:0},a=Math.min(z.room-z.g,x.cost);z.g+=a;if(r!==cap)fromCap+=x.cost-a;}
  const left=cap?Math.max(0,(cap.gold||0)*.3):0,fc=Math.min(fromCap,left);if(cap&&fc>=1){const z=out[cap.id]=out[cap.id]||{r:cap,g:0};z.g+=fc;}const V=Object.values(out).filter(z=>z.g>=1).sort((a,b)=>b.g-a.g),giv=Math.round(V.reduce((a,z)=>a+z.g,0)),n=v=>fmt(Math.floor(v));
  return `<div class="fund-plan${short?' lack':''}">💰 <b>임무비 합계</b> 금전 <b class="fp-n">${fmt(giv)}</b>${giv<cost-1?` / 필요 ${fmt(cost)}`:''} <small>${V.slice(0,3).map(z=>`${esc(z.r.displayName)} 창고 ${n(z.r.gold||0)} → <b>${n((z.r.gold||0)-z.g)}</b>`).join(' · ')}${V.length>3?` 외 ${V.length-3}곳`:''}</small>${short?`<small class="red">창고가 부족해 ${short}명은 늦어질 수 있습니다</small>`:''}</div>`;}
// 창고에는 돈이 있는데 제 몫을 다 써서 못 쓸 때의 까닭 (그런 처지가 아니면 빈 글)
function purseWhy(r,kind,o,need,unit){o=o||meOf();if(!o||r.owner!==G.player||isWander()||purseHave(r,kind,o,unit)>=need||(r.gold||0)<need)return '';const me=o.id===G.me,used=Math.round(purseOf(r).used[o.id]||0);
  return `<div class="lack-note purse-why">⚠ ${esc(r.displayName)} 창고에는 <b>${fmt(Math.floor(r.gold||0))}</b>이 있지만, 이달 ${me?'내':esc(o.name)+'의'} 활동비 ${fmt(purseShare(r,o))}${used>0?` 가운데 <b>${fmt(used)}</b>을 이미 썼습니다`:'으로는 모자랍니다'}.<br>창고의 나머지는 다른 인재의 몫이며, 활동비는 다음 달에 다시 나옵니다.</div>`;}
// 살림 띠: 임무비로 내는 만큼은 창고에서 나가지 않는다
{const _cc=cmdCostOf;cmdCostOf=function(c){const k=_cc.apply(this,arguments),b=c.querySelector('[onclick^="runCmd("]'),kind=b?b.getAttribute('onclick').split("'")[1]:c.querySelector('#rc-n')?'recruit':null;
  if(kind&&k.cg>0&&!isWander()){const f=fundFor(R(UI.region),pickOff('off-'+kind)||meOf(),kind,kind==='recruit'?($('rc-type')||{}).value:null);if(f)k.cg=Math.max(0,k.cg-f.g);}return k;};}

// ---------- 우리나라를 컴퓨터가 꾸릴 때 (내가 왕이 아님) ----------
// 징병에 쓸 돈: 우리나라에서는 그 사람이 쓸 수 있는 만큼만 (넘치게 잡으면 명령이 퇴짜를 맞고 한 달을 놀았다). 두 달 치 급료는 남긴다
function aiLevyGold(n,r,o,g){return n===G.player?Math.max(0,Math.min(g,Math.floor(purseHave(r,'recruit',o)),(r.gold||0)-payOf(r)*2)):g;}
// 왕이 달마다 남는 고을의 금전을 거두어 국경과 빈 고을에 나눠 준다. 내가 다스리는 고을은 건드리지 않는다
const LEVEL={keep:1200,take:.5,border:900,inner:450,cap:900,mine:300,mineIn:180};// cap 도읍 · mine 내가 맡은 변방·국경 고을 · mineIn 그 밖의 내 고을 (거두지는 않고 보태 주기만 한다)
function purseLevel(){const n=G.player,N=G.nations[n];if(!N||!N.alive||N.wander||isKing()||G.autoSupply===false)return;const dom=ruleDomain(),L=regionsOf(n).filter(r=>!dom.has(r.id));if(L.length<2)return;let pool=0;const took=[];
  for(const r of L){const x=Math.floor(Math.max(0,(r.gold||0)-LEVEL.keep)*LEVEL.take);if(x>=20){r.gold-=x;pool+=x;took.push([r,x]);}}if(!pool)return;const all=pool;
  const bd=r=>neighborsOf(r.id).some(i=>R(i).owner!==n&&atWar(n,R(i).owner)),cp=capOf(n),W=[...L.map(r=>({r,need:Math.max(0,(r===cp?LEVEL.cap:bd(r)?LEVEL.border:LEVEL.inner)-(r.gold||0)),b:r===cp?3:bd(r)?1:0,h:officersOf(n).some(o=>o.location===r.id)})),...[...dom].map(R).filter(r=>r&&r.owner===n).map(r=>({r,need:Math.max(0,(bd(r)||dunOn(r)?LEVEL.mine:LEVEL.mineIn)-(r.gold||0)),b:2,h:true,mine:1}))].filter(x=>x.need>0&&x.h).sort((p,q)=>q.b-p.b||q.need-p.need),got=[];
  for(const w of W){const g=Math.min(pool,w.need);w.r.gold=(w.r.gold||0)+g;pool-=g;if(w.mine&&g>=1)got.push(`${w.r.displayName} ${fmt(Math.round(g))}`);if(pool<=0)break;}
  if(got.length)logMsg(`💰 조정에서 내가 맡은 고을에 금전을 보냈다: ${got.slice(0,5).join(' · ')}${got.length>5?` 외 ${got.length-5}곳`:''}.`,'event');
  if(pool>0)for(const [r,x] of took)r.gold+=pool*x/all;/* 나눠 주고 남은 것은 거둔 곳으로 */}
// 식량도: 내가 맡은 고을이 석 달 치가 안 되면 곡식이 가장 넉넉한 고을에서 실어 보낸다 (자동 보급처럼 4분의 1을 잃는다)
function foodLevel(){const n=G.player,N=G.nations[n];if(!N||!N.alive||N.wander||isKing()||G.autoSupply===false)return;const dom=ruleDomain(),got=[];
  for(const id of dom){const r=R(id);if(!r||r.owner!==n)continue;let need=Math.max(400,(eatOf(r)+popFood(r))*3)-(r.food||0);if(need<50)continue;const src=regionsOf(n).filter(x=>!dom.has(x.id)).map(x=>({x,s:(x.food||0)-Math.max(1500,(eatOf(x)+popFood(x))*8)})).sort((p,q)=>q.s-p.s)[0];if(!src||src.s<100)continue;
    const t=Math.min(src.s*.5,need*4/3);src.x.food-=t;r.food=(r.food||0)+t*.75;got.push(`${r.displayName} ${fmt(Math.round(t*.75))}`);}
  if(got.length)logMsg(`🌾 조정에서 내가 맡은 고을에 식량을 보냈다: ${got.slice(0,5).join(' · ')}${got.length>5?` 외 ${got.length-5}곳`:''}.`,'event');}
{const _pl=playerNationTurn;playerNationTurn=function(){try{purseLevel();foodLevel();}catch(e){console.error(e);}return _pl.apply(this,arguments);};}

// 내정 화면 상단 맨 앞: 창고를 마음대로 못 쓰는 일반 인재에게는 내 활동비부터 보인다 (왕·태수처럼 창고를 직접 쓰면 없음)
function purseResHTML(r){fundSweep();const me=meOf();if(!me||isWander()||r.owner!==G.player||me.travel||me.marching)return '';
  if(purseFree(r,me)){/* 왕은 나라 전체, 태수는 관할 고을의 금전이 내 금전 */const K=isKing(),L=K?regionsOf(G.player):[...ruleDomain()].map(R).filter(x=>x&&x.owner===G.player),g=K?G.nations[G.player].gold:L.reduce((a,x)=>a+(x.gold||0),0);
    return `<div class="res ico clickable res-purse" onclick="budgetDialog()" title="${K?'왕은 모든 고을 창고의 금전을 씁니다':'태수는 관할 고을 창고의 금전을 씁니다'}. 일을 하는 고을의 창고에서 나갑니다. 누르면 살림 내역을 봅니다"><i class="ri gold">${cic('gold')}</i><div><small>내 금전 (${K?'나라 전체':L.length>1?`관할 ${L.length}곳`:'이 고을 창고'})</small><b>${fmt(Math.floor(g))}</b></div></div>`;}
  if(me.location!==r.id)return '';
  const left=Math.floor(purseLeft(r,me)),all=purseShare(r,me);return `<div class="res ico clickable res-purse${left<30?' out':''}" onclick="purseDialog()" title="이달 내가 이 고을 창고에서 쓸 수 있는 금전입니다. 누르면 설명을 봅니다"><i class="ri gold">${cic('gold')}</i><div><small>내 금전 · 활동비${left>=30?' (이달)':(r.gold||0)<30?' (창고가 빔)':' (다음 달에 다시)'}</small><b>${fmt(left)}<small> / ${fmt(all)}</small></b></div></div>`;}
function purseDialog(){const r=R(UI.region),me=meOf();if(!r||!me)return;const p=purseOf(r),used=Math.round(p.used[me.id]||0),f=fundOf(orderOf(me.id));
  modal(`<h2>${cic('gold','sm')} 내가 쓸 수 있는 금전</h2><p>${esc(r.displayName)} 창고를 인재 ${p.n}명이 나눠 씁니다.</p>
    <table class="purse-tb"><tr><td><b>활동비</b></td><td>이달 몫 ${fmt(purseShare(r,me))} · 쓴 돈 ${fmt(used)} · <b style="color:#ffe9a8">남은 돈 ${fmt(Math.floor(purseLeft(r,me)))}</b></td></tr><tr><td><b>임무비</b></td><td>${f&&f.all?`<b style="color:#ffe9a8">${fmt(Math.floor(f.g))}</b> / ${fmt(f.all)} · 명령받은 일에만 씁니다`:'없음 · 금전이 드는 명령을 받으면 따로 나옵니다'}</td></tr><tr><td><b>고을 창고</b></td><td>${fmt(Math.floor(r.gold||0))} · 다른 인재들의 몫이 함께 들어 있습니다</td></tr></table>
    <p class="small muted">활동비는 다음 달에 다시 나옵니다. 태수나 왕이 되면 이 제한 없이 창고를 씁니다.</p><div class="modal-btns"><button class="primary" onclick="closeModal()">닫기</button></div>`);}
// 내정 화면 상단: 활동비 다음에 내 임무비를 따로
function fundResHTML(r){fundSweep();const me=meOf(),od=me&&orderOf(me.id),f=fundOf(od);if(!f||!f.all)return '';const here=od.rid===r.id;
  return `<div class="res ico clickable res-fund" onclick="orderDialog()" title="왕·태수의 명령을 해내라고 고을 창고에서 따로 떼어 준 돈입니다. 이 일에 가장 먼저 쓰고, 남으면 창고로 돌아갑니다. 누르면 명령을 봅니다"><i class="ri">${uic('cmOrder')}</i><div><small>내 임무비 · ${odWhat(od)}${here?'':` (${esc(R(od.rid).displayName)})`}</small><b>${fmt(Math.floor(f.g))}<small> / ${fmt(f.all)}</small></b></div></div>`;}
// 명령 창의 살림 띠: 「금전·식량」은 모든 고을을 합친 나라 전체 살림이고, 임무비는 따로 보인다
{const _cb=cmdBudgetHTML;cmdBudgetHTML=function(c){let h=_cb.apply(this,arguments);if(!h||isWander())return h;h=h.replace('금전 <b>','나라 전체 금전 <b>').replace('식량 <b>','나라 전체 식량 <b>');
  const b=c.querySelector('[onclick^="runCmd("]'),kind=b?b.getAttribute('onclick').split("'")[1]:c.querySelector('#rc-n')?'recruit':null,f=kind&&fundFor(R(UI.region),pickOff('off-'+kind)||meOf(),kind,kind==='recruit'?($('rc-type')||{}).value:null);if(!f||!f.all)return h;
  let cost=+c.dataset.cg||0;if(kind==='recruit'){const t=c.querySelector('#rc-type'),n=Math.floor((+c.querySelector('#rc-n').value||0)/10)*10;cost=t&&UT[t.value]?Math.round(UT[t.value].cost*n/100):0;}
  const use=Math.min(f.g,cost);return h.replace('<span class="cb-it',`<span class="cb-it cb-fund">${uic('cmOrder')} 임무비 <b>${fmt(Math.floor(f.g))}</b>${use?` → <b>${fmt(Math.floor(f.g-use))}</b>`:''} <small>(먼저 씀)</small></span><span class="cb-it`);};}
