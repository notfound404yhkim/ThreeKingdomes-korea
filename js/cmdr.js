/* ============================================================================
   부대 지휘관: 누가 정하나 · 건의 · 컴퓨터의 배정
   - 지휘관은 그 고을 태수가, 태수가 없으면 왕이 정한다. 일반 인재는 부대를 보고 건의만 한다.
   - 컴퓨터(다른 나라와, 내가 다스리지 않는 우리 고을)는 달마다 형편을 보고 지휘관을 배정한다.
   - 출정하는 컴퓨터 군대는 함께 가는 장수가 큰 부대부터 맡는다. 자동 전투에도 지휘 효과가 든다.
   ============================================================================ */
// 이 고을의 부대를 정하는 사람: 고을에 있는 태수, 없으면 왕
function cmdBossOf(r){const g=r&&r.governor?OFF(r.governor):null;return g&&g.status==='active'&&g.nation===r.owner&&g.location===r.id&&!g.travel?g:r&&kingOf(r.owner)||null;}
// 내가 지휘관을 정할 수 있나: 왕 · 그 고을 태수 · 태수도 왕도 없는 내 관할 고을
function canCmdSquad(rid){const r=R(rid),me=meOf();if(!r||r.owner!==G.player)return false;if(isKing()||isWander()||me&&r.governor===me.id)return true;
  const b=cmdBossOf(r);return !(b&&b.location===r.id)&&ruleDomain().has(r.id);}
const cmdBossWord=r=>{const b=cmdBossOf(r);return b?`${b.king?'왕':'태수'} ${b.name}`:'왕';};
// 남이 맡은 부대는 권한 없이 나누거나 합치지 못한다 (지휘관이 바뀌므로)
const sqLocked=(r,x)=>!!(x&&x.c&&x.c!==G.me&&!canCmdSquad(r.id));
const sqLockMsg=r=>`지휘관이 있는 부대는 ${cmdBossWord(r)}만 바꿀 수 있습니다`;

// ---------- 컴퓨터의 배정 ----------
// 어느 부대에 누가 맞나: 통솔이 으뜸, 기병은 무력·궁병은 지략도 조금 본다
function cmdFit(o,k){const c=(UT[k]||{}).cls;return ST(o,'lead')+(c==='cav'||c==='hacav'?ST(o,'war')*.2:c==='archer'?ST(o,'int')*.15:ST(o,'war')*.12);}
const sqWorth=x=>x.n*(1+(x.d||0)/250);
const cmdHeld=(r,oid)=>!!(r.cmdHold&&r.cmdHold[oid]>G.turn);// 건의로 맡은 자리는 한동안 그대로 둔다
// fill: 빈 부대만 채우고 이미 정한 지휘관은 건드리지 않는다. 바뀐 것을 [{k,i,o,old}]로 돌려준다
function aiSquadCmd(r,fill){const out=[];if(!r||!r.owner||!troopsSum(r.troops))return out;
  const S=[];for(const k in r.troops)squadsOf(r,k).forEach((x,i)=>S.push({k,i,x}));
  const free=o=>o&&!o.marching&&!o.travel&&!(o.injured>0);
  if(!fill)for(const s of S)if(s.x.c&&!free(OFF(s.x.c))){delete s.x.c;delete s.x.h;}
  const offs=officersOf(r.owner).filter(o=>cmdOK(r,o.id)&&free(o));if(!offs.length)return out;
  const used=new Map(offs.map(o=>[o.id,cmdUsed(o)])),cap=new Map(offs.map(o=>[o.id,cmdCap(o)])),room=o=>used.get(o.id)<cap.get(o.id),
    best=k=>offs.filter(room).sort((a,b)=>cmdFit(b,k)-6*used.get(b.id)-cmdFit(a,k)+6*used.get(a.id))[0],
    give=(s,o)=>{const old=s.x.c||null;if(old&&used.has(old))used.set(old,used.get(old)-1);s.x.c=o.id;s.x.h=0;used.set(o.id,used.get(o.id)+1);out.push({k:s.k,i:s.i,o,old});};
  S.sort((a,b)=>sqWorth(b.x)-sqWorth(a.x));
  for(const s of S){if(s.x.c||s.x.n<30)continue;const o=best(s.k);if(o)give(s,o);}
  if(fill)return out;
  // 싸움이 가까운 고을은 서둘러 고치고, 안쪽 고을은 손발이 맞은 지휘관을 웬만하면 그대로 둔다
  const war=neighborsOf(r.id).some(id=>R(id).owner!==r.owner&&atWar(r.owner,R(id).owner))||G.marches.some(m=>m.to===r.id&&m.nation!==r.owner);
  for(const s of S){if(s.x.c||s.x.n<100)continue;// 큰 부대가 비었는데 작은 부대에 매인 장수가 있으면 옮긴다
    const t=S.filter(q=>q.x.c&&used.has(q.x.c)&&!cmdHeld(r,q.x.c)&&(q.x.h||0)<(war?70:40)&&sqWorth(q.x)*(war?1.8:2.5)<sqWorth(s.x)).sort((a,b)=>sqWorth(a.x)-sqWorth(b.x))[0];if(!t)continue;
    const o=OFF(t.x.c);delete t.x.c;delete t.x.h;used.set(o.id,used.get(o.id)-1);give(s,o);}
  for(const s of S){if(!s.x.c||cmdHeld(r,s.x.c)||(s.x.h||0)>=(war?35:20))continue;const cur=OFF(s.x.c),o=best(s.k);if(o&&o!==cur&&cmdFit(o,s.k)-6*used.get(o.id)>cmdFit(cur,s.k)+(war?12:20))give(s,o);}
  return out;}
// 나라의 고을마다: 다른 나라는 모두, 우리나라는 내가 다스리지 않는 고을만 (내가 왕이면 태수에게 맡긴 고을의 빈 부대만 채운다)
function aiSquadCmdNation(n){const N=G.nations[n],me=meOf();if(!N||!N.alive||N.wander)return;const mine=n===G.player;
  for(const r of regionsOf(n)){if(mine){const b=cmdBossOf(r);if(!b||b===me||b.location!==r.id&&canCmdSquad(r.id)||isKing()&&(r.policy==='manual'||me&&r.id===me.location))continue;}
    const L=aiSquadCmd(r,mine&&isKing());if(mine&&!isKing()&&me&&me.location===r.id&&L.length){const b=cmdBossWord(r),q=L.filter(x=>x.o===me||x.old===me.id);
      if(q.length)logMsg(`⚑ ${cJo(b,'이','가')} ${q.map(x=>x.o===me?`${UT[x.k].name} ${x.i+1}부대를 나에게 맡겼다`:`${UT[x.k].name} ${x.i+1}부대를 ${x.o.name}에게 넘겼다`).join(', ')}.`,'event');}}}
{const _at=aiTurn;aiTurn=function(n,asPlayer){if(n!==G.player)try{aiSquadCmdNation(n);}catch(e){console.error(e);}return _at.apply(this,arguments);};}
{const _pt=playerNationTurn;playerNationTurn=function(){try{aiSquadCmdNation(G.player);}catch(e){console.error(e);}return _pt.apply(this,arguments);};}
// 출정할 장수: 통솔과 맡은 부대를 보고 고른다. 큰 군대면 셋까지, 고을 지킬 사람은 남긴다
function aiLeaders(r,L,send){const n=troopsSum(send),cnt=n>=2400&&L.length>3?3:2,v=o=>ST(o,'lead')+ST(o,'war')*.2+Math.min(12,cmdSquadsOf(o).reduce((a,s)=>a+s.x.n,0)/100);return L.slice().sort((a,b)=>v(b)-v(a)).slice(0,cnt);}
// 컴퓨터가 보낸 군대: 함께 가는 장수가 큰 부대부터 나눠 맡는다 (고을에서 쌓은 호흡은 이어진다)
function marchCmds(m,breath){const S=[];for(const k in m.sq||{})for(const x of m.sq[k]){if(x.c&&!m.officers.includes(x.c)){delete x.c;delete x.h;}S.push({k,x});}
  const offs=m.officers.map(OFF).filter(Boolean),used=new Map(offs.map(o=>[o.id,S.filter(s=>s.x.c===o.id).length]));
  for(const s of S.filter(s=>!s.x.c).sort((a,b)=>sqWorth(b.x)-sqWorth(a.x))){const o=offs.filter(o=>used.get(o.id)<cmdCap(o)).sort((a,b)=>cmdFit(b,s.k)-8*used.get(b.id)-cmdFit(a,s.k)+8*used.get(a.id))[0];if(!o)break;s.x.c=o.id;s.x.h=breath[o.id]||0;used.set(o.id,used.get(o.id)+1);}}
{const _om=_orderMarch;_orderMarch=function(nation,from){const auto=nation!==G.player||G.aiPhase,br={};if(auto){const r=R(from);for(const k in r.squads||{})for(const x of r.squads[k]||[])if(x&&x.c)br[x.c]=Math.max(br[x.c]||0,x.h||0);}
  const res=_om.apply(this,arguments);if(auto&&res&&res.ok)try{const m=G.marches[G.marches.length-1];if(m&&m.nation===nation&&m.from===from)marchCmds(m,br);}catch(e){console.error(e);}return res;};}
// 자동 전투: 지휘관과 함께 싸우는 병사의 몫만큼 공격·사기 보너스
function cmdAuto(spec,side){const d=side?spec.def:spec.att,ids=new Set((d.officers||[]).map(o=>o.id)),r=spec.region;let sum=0,all=0;
  for(const k in d.troops||{}){const n=d.troops[k]||0;if(n<=0)continue;all+=n;const L=d.sq&&d.sq[k]||(side&&r&&r.owner===d.nation&&r.troops&&r.troops[k]>0?squadsOf(r,k):null);if(!L||!L.length)continue;
    const t=sqSum(L)||1;for(const x of L)if(x.c&&ids.has(x.c)){const b=cmdBonus(OFF(x.c),x.h);sum+=n*x.n/t*(b.atk+b.mor/200);}}
  return all?1+sum/all:1;}

// ---------- 일반 인재: 지휘관 건의 ----------
function cmdPropOdds(r,k,i,oid){const x=squadsOf(r,k)[i],o=OFF(oid),b=cmdBossOf(r),me=meOf();if(!x||!o||!b||!me)return 0;const cur=x.c&&OFF(x.c),fav=G.favor==null?50:G.favor;
  return clampN(.38+(cur?(cmdFit(o,k)-cmdFit(cur,k))/70-(x.h||0)/300-(cur===b?.12:0):.2+(ST(o,'lead')-60)/150)+bondOf(me,b)/250+(b.king?(fav-50)/220:0)-(o===me?.05:0),.04,.93);}
function cmdPropose(rid,k,i,oid){const r=R(rid),N=G.nations[G.player],me=meOf(),b=cmdBossOf(r),o=OFF(oid),x=squadsOf(r,k)[i];
  if(!b||!o||!x||!cmdOK(r,oid))return {ok:false,msg:'건의할 수 없습니다'};if(me.location!==rid||me.travel||me.marching)return {ok:false,msg:'그 고을에 있어야 건의할 수 있습니다'};
  if(r.cmdAskT===G.turn)return {ok:false,msg:'지휘관 건의는 한 달에 한 번만 할 수 있습니다'};if(cmdUsed(o)>=cmdCap(o))return {ok:false,msg:`${o.name}은(는) 부대를 더 맡을 수 없습니다`};if(N.ap<1)return {ok:false,msg:'행동력이 없습니다'};
  const p=cmdPropOdds(r,k,i,oid),nm=`${UT[k].name} ${i+1}부대`;N.ap--;r.cmdAskT=G.turn;
  if(Math.random()>=p){if(b.king)G.favor=Math.max(0,(G.favor==null?50:G.favor)-1);addBond(me,b,-1);return {ok:false,said:true,msg:`${cJo(b.name,'이','가')} ${nm} 지휘관 건의를 물리쳤다.`};}
  const res=setSquadCmd(rid,k,i,oid);if(!res.ok)return res;(r.cmdHold=r.cmdHold||{})[oid]=G.turn+6;if(o!==me)addBond(me,o,4);addMerit(me,.3);return {ok:true,said:true,msg:`⚑ ${cJo(b.name,'이','가')} 건의를 받아들여 ${nm}를 ${o===me?'나':o.name}에게 맡겼다.`};}
function cmdPropUI(rid,k,i){const r=R(rid),x=squadsOf(r,k)[i],b=cmdBossOf(r),me=meOf(),N=G.nations[G.player];if(!x)return;const cur=x.c&&OFF(x.c);
  const why=!me||me.location!==rid||me.travel||me.marching?'이 고을에 있어야 건의할 수 있습니다':r.cmdAskT===G.turn?'이달에는 이미 건의했습니다':N.ap<1?'행동력이 없습니다':'';
  const L=officersOf(r.owner).filter(o=>cmdOK(r,o.id)&&!o.travel&&!o.marching&&o.id!==x.c).map(o=>({o,used:cmdUsed(o),cap:cmdCap(o),p:cmdPropOdds(r,k,i,o.id)})).sort((a,b)=>(a.used>=a.cap)-(b.used>=b.cap)||b.p-a.p);
  modal(`<h2>⚑ ${esc(UT[k].name)} ${i+1}부대 지휘관</h2><p class="small muted">${fmt(x.n)}명 · 훈련도 ${Math.round(x.d)} · 지금 지휘관 <b>${cur?esc(cur.name)+(cur===me?' (나)':''):'없음'}</b>${cur?` (지휘 호흡 ${Math.round(x.h||0)}/100)`:''}</p>
    <div class="nd-head">${b?portraitHTML(b,48):''}<div>지휘관은 <b>${esc(cmdBossWord(r))}</b>이 정합니다.<br><small class="muted">알맞은 사람을 건의할 수 있습니다 · 행동력 1 · 한 달에 한 번</small></div></div>${why?`<p class="small" style="color:#ffb38a">${why}</p>`:''}
    <div class="sqc-list">${L.map(({o,used,cap,p})=>{const full=used>=cap;return `<div class="sqc-row${full?' full':''}">${portraitHTML(o,38)}<div class="sqc-main"><b>${esc(o.name)}${o===me?' (나)':''}</b> <small class="muted">통솔 ${ST(o,'lead')} · 무력 ${ST(o,'war')}</small><div class="small">맡은 부대 <b>${used}</b>/${cap}${full?'':` · 받아들일 가능성 <b style="color:${p>=.55?'#9fd68a':p>=.3?'#ffd36b':'#ff9a8a'}">${Math.round(p*100)}%</b>`}</div></div>${full?'<button class="small" disabled>자리 없음</button>':`<button class="small primary" ${why?'disabled':''} data-o="${o.id}">🙏 건의</button>`}</div>`;}).join('')||'<p class="muted">건의할 다른 인물이 없습니다.</p>'}</div>
    <div class="modal-btns"><button onclick="closeModal()">닫기</button></div>`,box=>box.querySelectorAll('[data-o]').forEach(q=>q.onclick=()=>{closeModal();const res=cmdPropose(rid,k,i,+q.dataset.o);toast(res.msg,3500);if(res.said)logMsg(res.msg,res.ok?'event':'');if(res.ok)sfx('click');refreshAll();}));}
{const _ui=sqCmdUI;sqCmdUI=function(rid,k,i){return canCmdSquad(rid)?_ui.apply(this,arguments):cmdPropUI(rid,k,i);};}
{const _sp=squadSplitUI;squadSplitUI=function(rid,k,i){const r=R(rid);if(sqLocked(r,squadsOf(r,k)[i]))return toast(sqLockMsg(r));return _sp.apply(this,arguments);};}
{const _mc=squadMergeChecked;squadMergeChecked=function(rid,k){const r=R(rid),a=squadsOf(r,k),s=(UI.sqChk&&UI.sqChk[rid+'|'+k])||new Set();if([...s].some(i=>sqLocked(r,a[i])))return toast(sqLockMsg(r));return _mc.apply(this,arguments);};}

// ---------- 부대 해산: 부대를 통째로, 또는 원하는 인원만 (행동력 없음 · 왕과 태수만) ----------
// list: [{k,i,n}] — 그 부대에서 n명
function disbandSquads(rid,list){const r=R(rid);if(!canCmdSquad(rid))return {ok:false,msg:`부대 해산은 ${cmdBossWord(r)}만 할 수 있습니다`};const done={};let men=0,whole=0;
  for(const k of new Set(list.map(x=>x.k))){const a=squadsOf(r,k);for(const q of list.filter(x=>x.k===k)){const s=a[q.i];if(!s)continue;const n=clampN(Math.round(q.n),0,s.n);if(n<=0)continue;if(n===s.n)whole++;s.n-=n;done[k]=(done[k]||0)+n;men+=n;}
    r.squads[k]=a.filter(x=>x.n>0);r.troops[k]=Math.max(0,Math.round((r.troops[k]||0)-(done[k]||0)));if(!r.troops[k])delete r.troops[k];else squadsOf(r,k);}
  if(!men)return {ok:false,msg:'해산할 병사를 정하세요'};const sg=Math.round(upkeep(done)),sf=Math.round(foodUse(done));r.pop+=men;r.loyalty=Math.min(100,r.loyalty+Math.min(4,men/400));r.levy=Math.min(levyCap(r),levyOf(r)+Math.round(men*.5));
  return {ok:true,msg:`🏳 ${r.displayName}: ${Object.entries(done).map(([k,n])=>`${UT[k].name} ${fmt(n)}명`).join('·')}을 고향으로 돌려보냈다${whole?` (부대 ${whole}개 해산)`:''}. 매달 금전 ${fmt(sg)}·식량 ${fmt(sf)}이 덜 든다.`};}
function squadDisbandUI(rid,k,idx){const r=R(rid),a=squadsOf(r,k),L=idx.filter(i=>a[i]);if(!L.length)return;if(!canCmdSquad(rid))return toast(`부대 해산은 ${cmdBossWord(r)}만 할 수 있습니다`);const one=L.length===1,tot=L.reduce((s,i)=>s+a[i].n,0),x=a[L[0]],c=one&&x.c&&OFF(x.c);
  const go=n=>{closeModal();clearSqChk(rid,k);const res=disbandSquads(rid,one?[{k,i:L[0],n}]:L.map(i=>({k,i,n:a[i].n})));toast(res.msg,4000);if(res.ok){logMsg(res.msg);sfx('click');}refreshAll();};
  modal(`<h2>🏳 ${esc(UT[k].name)} ${L.map(i=>i+1+'부대').join('·')} 해산</h2><p>${one?'지금':'모두'} <b>${fmt(tot)}명</b>${c?` · 지휘관 ${esc(c.name)}`:''} · 훈련도 ${Math.round(L.reduce((s,i)=>s+a[i].n*a[i].d,0)/tot)}</p>
    ${one?`<div class="sp-row"><input id="ds-n" type="number" min="1" max="${tot}" step="10" value="${tot}"> 명 돌려보냄 <input id="ds-r" type="range" min="0" max="${tot}" step="10" value="${tot}"></div><div class="sp-q">${[['부대 전체',tot],['절반',Math.round(tot/20)*10],['100',100],['200',200],['500',500]].filter(([t,v],i)=>i===0||v>0&&v<tot).map(([t,v])=>`<button class="small" data-v="${v}">${t}</button>`).join('')}</div>`:''}
    <p class="small" id="ds-i"></p><p class="small muted">돌아간 병사는 이 고을 인구가 되고 민심이 조금 오릅니다. 행동력은 들지 않습니다. 다시 쓰려면 징병해야 합니다.</p>
    <div class="modal-btns"><button onclick="closeModal()">그만두기</button><button class="primary" id="ds-go">🏳 해산한다</button></div>`,box=>{const n=box.querySelector('#ds-n'),g=box.querySelector('#ds-r'),b=box.querySelector('#ds-go'),val=()=>one?clampN(Math.round(+n.value||0),0,tot):tot;
      const show=()=>{const v=val(),d={[k]:v};box.querySelector('#ds-i').innerHTML=v?`${v===tot?'<b style="color:#ff9a8a">부대가 없어집니다</b>':`남는 병사 <b>${fmt(tot-v)}</b>명`} · 매달 금전 <b>${fmt(Math.round(upkeep(d)))}</b> · 식량 <b>${fmt(Math.round(foodUse(d)))}</b> 절약`:'돌려보낼 인원을 정하세요';b.disabled=!v;b.textContent=v===tot?'🏳 부대 전체 해산':`🏳 ${fmt(v)}명 해산`;};
      if(one){n.oninput=()=>{g.value=val();show();};n.onchange=()=>{n.value=val();show();};g.oninput=()=>{n.value=+g.value>=tot-9?tot:g.value;show();};box.querySelectorAll('[data-v]').forEach(q=>q.onclick=()=>{n.value=g.value=q.dataset.v;show();});}
      show();b.onclick=()=>go(val());});}
function squadDisbandChecked(rid,k){const s=[...((UI.sqChk&&UI.sqChk[rid+'|'+k])||[])].sort((a,b)=>a-b);if(!s.length)return toast('해산할 부대를 먼저 체크하세요');squadDisbandUI(rid,k,s);}
// 멀리 있는 고을의 병영: 부대마다 지휘관·나누기·해산만 (징병·훈련은 그곳에 가야 한다)
function remoteSquadsHTML(r){const mine=k=>squadsOf(r,k).some(x=>x.c===G.me)?1:0,ks=Object.keys(r.troops).filter(k=>r.troops[k]>0&&UT[k]).sort((a,b)=>mine(b)-mine(a));return ks.length?`<div class="cmd"><h4>🎌 부대 <span class="small muted">${fmt(troopsSum(r.troops))}명</span></h4>${ks.map(k=>`<div class="rsq"><b class="small">${esc(UT[k].name)}</b>${sqStatHTML(r,k)}${squadRowsHTML(r,k)}</div>`).join('')}</div>`:'';}

// ---------- 부대 창의 징병 단추: 못 뽑으면 까닭을 단추에 쓰고, 누르면 어떻게 하면 되는지 알려 준다 ----------
function rcWhy(r,k){const nm=UT[k].name,all=recruitTypesAll(G.player,r),tk=TECH_OF_UNIT[k];
  if(tk&&!techUnitOK(G.player,k))return {t:'연구 필요',m:`${nm}은(는) 대장간에서 「${TECHS[tk].name}」을(를) 연구해야 뽑을 수 있습니다. 지금 있는 병사는 그대로 싸웁니다`,go:'smith'};
  if(!all.includes(k)){const at=REGION_UNITS[k]?regionsOf(G.player).filter(x=>REGION_UNITS[k].ok(x)).slice(0,3).map(x=>x.displayName):[];return {t:'다른 고을 병과',m:`${nm}은(는) 그 병과가 나는 고을에서만 뽑습니다${at.length?` (${at.join('·')})`:''}`};}
  if(maxRecruit(r)<10)return {t:'뽑을 백성 없음',m:'징병 가능한 인구가 없습니다. 달마다 다시 찹니다'};if(pickAP('off-recruit')<=0)return {t:'행동력 없음',m:'이달에 쓸 행동력이 없습니다'};return null;}
function rcBtnHTML(r,k){const w=rcWhy(r,k);return w?`<button class="small rc-no" onclick="rcWhyShow('${k}')" title="${esc(w.m)}">${uic('conscription')} 징병 <small>${w.t}</small></button>`:`<button class="small primary${orderUnitAt(r)===k?' od-unit':''}" onclick="squadRecruitUI('${k}')" title="이 병과를 바로 징병 (끝 부대부터 채우고 넘치면 새 부대) · 500명까지 행동력 1">${uic('conscription')} 징병 <small>⚡1~3</small></button>`;}
async function rcWhyShow(k){const r=R(UI.region),w=rcWhy(r,k);if(!w)return squadRecruitUI(k);const v=await ask(`${esc(UT[k].name)} 징병`,`<p>${esc(w.m)}.</p>`,[...(w.go?[{label:'대장간으로 가기',value:1,cls:'primary'}]:[]),{label:'닫기',value:0}]);if(v)UI.openPlace(w.go);}
