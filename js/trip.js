/* ==========================================================================
   길 위에서 취소: 가는 중인 이동·수송·출정을 도중에 멈추거나 되돌린다
   - 떠난 그달이면 없던 일로 (바로 제자리)
   - 이미 달이 지났으면: 지금 지나는 우리 고을에 멈추거나, 온 만큼 걸려 되돌아간다
   - 출정군이 길 위에 있으면 회군 (온 만큼 걸림). 다음 달 말에 싸울 군대도 회군할 수 있다
   ========================================================================== */
const myConvoy=()=>{const me=meOf();return me&&(G.convoys||[]).find(c=>c.officers.includes(me.id))||null;};
const canStopTrip=c=>c.nation===G.player&&(c.officers.includes(G.me)||c.pet===G.me||cmdFree(c.from)||cmdFree(c.to));
// 떠날 때 있던 일을 적어 둔다: 떠난 달, 걸리는 달, 떠나며 비운 태수 자리
{const _tr=transfer;transfer=function(nation,from,to,troops,offIds,extra){const gov=R(from).governor,idle=(offIds||[]).filter(i=>OFF(i)&&!OFF(i).busy),n0=(G.convoys||[]).length,res=_tr.apply(this,arguments);
  if(res.ok&&(G.convoys||[]).length>n0){const c=G.convoys[G.convoys.length-1];c.turn=G.turn;c.eta0=c.eta;c.idle=idle;if(c.officers.includes(gov))c.gov=gov;}return res;};}
const tripGone=c=>c.back?0:Math.max(0,(c.eta0!=null?c.eta0:Math.max(1,c.path.length-2))-c.eta);// 길에 나선 지 몇 달
function tripStop(c){const i=Math.min(tripGone(c),c.path.length-1),id=c.path[i];return i>0&&id!==c.to&&R(id).owner===c.nation?id:null;}// 지금 지나는 우리 고을
function tripDrop(c){for(const r of G.regions)if(c.officers.includes(r.govPending))r.govPending=null;G.convoys=G.convoys.filter(x=>x!==c);}
function tripCancel(c,how){const gone=tripGone(c),a=R(c.from),who=c.officers.map(i=>OFF(i)&&OFF(i).name).filter(Boolean).join('·')||'수송대';
  if(!gone){tripDrop(c);deliver(c.nation,c.from,c.cargo,c.officers);if(a.owner===c.nation&&c.gov&&OFF(c.gov))a.governor=c.gov;if(c.turn===G.turn)for(const i of c.idle||[])if(OFF(i))OFF(i).busy=false;if(c.cargo.pop)a.loyalty=Math.min(100,a.loyalty+c.cargo.pop/800);return `${cJo(who,'이','가')} ${R(c.to).displayName}(으)로 가던 길을 그만두고 ${a.displayName}에 남았다`;}
  const at0=tripStop(c);if(how==='stop'&&at0){tripDrop(c);deliver(c.nation,at0,c.cargo,c.officers);return `${cJo(who,'이','가')} 가던 길을 멈추고 ${R(at0).displayName}에 머물렀다`;}
  for(const r of G.regions)if(c.officers.includes(r.govPending))r.govPending=null;const to=c.to;c.path=c.path.slice(0,Math.min(gone,c.path.length-1)+1).reverse();c.to=c.from;c.from=c.path[0];c.eta=gone;c.eta0=gone;c.back=true;
  return `${cJo(who,'이','가')} ${R(to).displayName}(으)로 가던 길을 돌려 ${a.displayName}(으)로 되돌아간다 (${gone}달 뒤 도착)`;}
async function tripCancelUI(id){const c=(G.convoys||[]).find(x=>x.id===id);if(!c||c.nation!==G.player)return;if(!canStopTrip(c))return toast('내가 멈출 수 있는 길이 아닙니다');if(c.back)return toast('이미 되돌아가는 중입니다');
  const gone=tripGone(c),at0=tripStop(c),mine=c.officers.includes(G.me),me=meOf();
  const v=await ask(mine?'🚶 가던 길을 멈출까요?':'🚚 이동을 취소할까요?',`<p><b>${esc(R(c.from).displayName)}</b> → <b>${esc(R(c.to).displayName)}</b> · ${c.eta}달 뒤 도착 예정${c.officers.length?`<br><span class="small">${c.officers.map(i=>OFF(i)?esc(OFF(i).name):'').join(' · ')}</span>`:''}</p><p class="small muted">${gone?`길에 나선 지 ${gone}달 되었습니다.${at0?` 지금 ${esc(R(at0).displayName)}을(를) 지나고 있습니다.`:''}`:'아직 떠나기 전이라 바로 없던 일이 됩니다.'}</p>`,
    [{label:'계속 간다',value:0},...(gone?[{label:`↩ ${R(c.from).displayName}(으)로 되돌아간다 (${gone}달)`,value:'back',cls:at0?'':'primary'}]:[{label:'✖ 이동 취소',value:'back',cls:'primary'}]),...(at0?[{label:`⛳ ${R(at0).displayName}에 멈춘다`,value:'stop',cls:'primary'}]:[])]);
  if(!v||!G.convoys.includes(c))return;const m=tripCancel(c,v)+'.';logMsg(m,'event');toast(m,3500);refreshAll();if(UI.screen==='region'&&typeof renderRegion==='function')renderRegion();}
// 방랑군의 먼 길: 지금 있는 고을에서 멈춘다. 떠난 그달이면 군량과 행동력을 돌려받는다
{const _wt=wTravel;wTravel=function(to){const N=G.nations[G.player],f=N.food,ap=N.ap,res=_wt.apply(this,arguments);if(res.ok&&N.wTrip)Object.assign(N.wTrip,{turn:G.turn,food0:f-N.food,ap0:ap});return res;};}
async function wTripCancelUI(){const N=G.nations[G.player],t=N&&N.wTrip,me=meOf();if(!t||!me)return;const fresh=t.turn===G.turn&&!t.step;
  const v=await ask('🚶 가던 길을 멈출까요?',`<p><b>${esc(R(t.to).displayName)}</b>(으)로 가는 중입니다. 멈추면 지금 있는 <b>${esc(R(me.location).displayName)}</b>에 머뭅니다.</p><p class="small muted">${fresh?'아직 떠나기 전이라 군량과 행동력을 돌려받습니다.':'이미 쓴 군량은 돌아오지 않습니다.'}</p>`,[{label:'계속 간다',value:0},{label:'⛳ 여기에 멈춘다',value:1,cls:'primary'}]);
  if(!v||N.wTrip!==t)return;for(const o of officersOf(G.player))o.travel=false;N.wTrip=null;if(fresh){N.food+=t.food0||0;if(t.ap0!=null)N.ap=t.ap0;}const m=`가던 길을 멈추고 ${R(me.location).displayName}에 머물렀다.`;logMsg(m,'event');toast(m,3000);refreshAll();}
// 내가 가는 중일 때 누를 단추 (지도 깃발·옆 칸·알림에서 함께 쓴다)
function myTripCancel(){const N=G.nations[G.player];if(N&&N.wTrip)return wTripCancelUI();const c=myConvoy();if(c)return tripCancelUI(c.id);}
const myTripOn=()=>{const N=G&&G.nations[G.player];return !!(N&&N.wTrip||myConvoy()&&!myConvoy().back);};
// ---------- 출정군 회군 ----------
const canRecall=m=>m.nation===G.player&&!m.ally&&!m.raid&&!m.wander&&!m.recalled&&(m.officers.includes(G.me)||m.pet===G.me||cmdFree(m.from));
function marchRecall(m){if(m.turn===G.turn){cancelMarch(m);return `${R(m.to).displayName} 출정을 취소했다`;}
  const gone=Math.max(1,Math.min(G.turn-m.turn,(m.via||[m.from]).length)),via=(m.via||[m.from]).slice(0,gone+1).reverse();if(via.length<2)via.unshift(via[0]);
  for(const i of m.officers){const o=OFF(i);if(o){o.marching=false;o.travel=true;}}G.marches=G.marches.filter(x=>x!==m);
  (G.convoys=G.convoys||[]).push({id:++G.seq,nation:m.nation,from:via[0],to:m.from,cargo:{troops:m.troops,gear:m.gear||{},gold:0,food:m.food||0,pop:0,sq:m.sq,drill:m.drill,elite:m.elite},officers:m.officers.slice(),eta:gone,eta0:gone,path:via,back:true,turn:G.turn});
  return `${R(m.to).displayName}(으)로 가던 군사를 돌렸다 — ${gone}달 뒤 ${R(m.from).displayName}에 돌아온다`;}
async function marchRecallUI(id){const m=G.marches.find(x=>x.id===id);if(!m||!canRecall(m))return toast('돌릴 수 없는 군대입니다');const same=m.turn===G.turn;
  const v=await ask(same?'⚔ 출정을 취소할까요?':'↩ 회군할까요?',`<p><b>${esc(R(m.from).displayName)}</b> → <b>${esc(R(m.to).displayName)}</b> · ${fmt(troopsSum(m.troops))}명</p><p class="small muted">${same?'아직 떠나기 전이라 병사·군량·행동력이 모두 돌아옵니다.':'병사와 남은 군량을 가지고 온 만큼 걸려 돌아옵니다. 쓴 행동력은 돌아오지 않습니다.'}</p>`,[{label:'계속 간다',value:0},{label:same?'✖ 출정 취소':'↩ 회군한다',value:1,cls:'primary'}]);
  if(!v||!G.marches.includes(m))return;const s=marchRecall(m)+'.';logMsg(s,'event');toast(s,3500);refreshAll();}
// 옆 칸 맨 위: 내가 가는 중이면 바로 멈출 수 있게
{const _rs=renderSide;renderSide=function(){const res=_rs.apply(this,arguments);const side=$('side'),c=G&&!isWander()&&myConvoy();if(side&&c)side.insertAdjacentHTML('afterbegin',`<div class="card trip-card"><h3>🚶 ${c.back?'되돌아가는 중':'가는 중'}</h3><div class="orow" style="justify-content:space-between"><span class="small">${esc(R(c.from).displayName)} → <b>${esc(R(c.to).displayName)}</b> · ${c.eta}달 뒤 도착</span>${c.back?'':'<button class="small primary" onclick="myTripCancel()">✖ 이동 취소</button>'}</div></div>`);return res;};}
