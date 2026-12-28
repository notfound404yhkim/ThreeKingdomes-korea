/* ============================================================================
   함께 하기 ⑤-4 왕과 신하가 모두 유저일 때
   - 특별 임무: 왕·태수가 내리면 상대 화면에 묻는 창이 뜨고, 받들면 상대의 「받은 명령」(G.order)이 된다. 상대가 제 손으로 일하고,
     왕은 임무 부여 창 위쪽의 👤 칸에서 얼마나 했는지 본다. 끝나거나 늦으면 왕에게도 보고가 온다
   - 옮겨 가라는 명·태수 부임: 상대가 받아들여야 길을 떠난다
   - 신하의 건의(관등·하사·태수·부임·지휘관·물자·왕위): 가능성을 굴리지 않고 왕을 맡은 유저에게 묻는다
   - 임명·하사는 그대로 되고, 받은 이에게 알린다
   ============================================================================ */
MPD_ICON.order='📯';MPD_ICON.move='🧭';MPD_ICON.petn='🙏';
const MPD_ACT={},MO_NO=4;
const moSeat=o=>{if(!o||!MP.on||!G||o.nation!==G.player)return -1;return mpFoeMe(o.id);};
const moMates=()=>!mpAct()||isWander()?[]:mpOthers().map(i=>({i,o:mpMeOff(i)})).filter(x=>x.o&&x.o.nation===G.player&&x.o.status==='active');
// 상대의 명령이 얼마나 되었는지: 달 안에서는 상대가 바뀔 때마다 보내 준다 (자리마다 따로인 값은 달 끝에만 오가므로)
let MO_LIVE={},MO_SIG='';
function moOrderOf(id){if(!MPX.on)return null;const i=mpSeatOfMe(id);if(i<0||i===MP_CUR)return null;const lv=MO_LIVE[i],od=lv&&lv.turn===G.turn?lv.od:mpSeatVal(i,'order');if(!od||od.D==null||!R(od.rid))return null;const q={...od};delete q.fid;return q;}
const moOver=(f,g,run)=>{const o=f();g(()=>2);try{return run();}finally{g(o);}};

// 태수는 제 고을에 있는 유저에게 관등과 상관없이 일을 맡길 수 있다 (받들지는 그 사람이 정한다)
const moAbove=o=>moSeat(o)>=0&&needsAsk(o);
{const _cb=canBoss;canBoss=function(o){return _cb.apply(this,arguments)||!!o&&!o.king&&moSeat(o)>=0&&ruleDomain().has(o.location);};}
// ---------- 특별 임무 ----------
{const _og=orderGive;orderGive=function(toId,kind,goal,D,unit){const o=OFF(toId),i=moSeat(o);if(i<0)return _og.apply(this,arguments);const me=meOf(),N=G.nations[G.player],r=R(o.location),no=msg=>({ok:false,msg});
  if(!canBoss(o)||!r||r.owner!==G.player)return no('임무를 부여할 수 없는 인물입니다');if(o.travel||o.marching)return no(`${cJo(o.name,'은','는')} 길을 떠나 있습니다`);const cur=moOrderOf(o.id);if(cur&&cur.mp)return no(`${cJo(o.name,'은','는')} 이미 특별 임무를 수행 중입니다`);
  if(mpWaiting(i,'order'))return no('이미 명령을 전했습니다. 답을 기다리는 중입니다');if(!OD_BATCH&&usesAP(G.player)&&N.ap<apOf('order'))return no('임무를 부여할 행동력이 부족합니다');
  goal=Math.min(goal,orderRoom(kind,r));if(goal<=0)return no('더 올릴 것이 없습니다');D=clampN(Math.round(D),1,6);if(!OD_BATCH&&usesAP(G.player))N.ap-=apOf('order');
  const work=orderWork(o,kind,goal,r),od={kind,rid:r.id,goal,D,work,std:orderStd(o,work,.95)};if(kind==='recruit'&&unit&&recruitTypes(G.player,r).includes(unit))od.unit=unit;const t=orderText({...od,key:ORDER_KINDS[kind].key});
  mpDeal(i,'order',{od,hi:moAbove(o)?1:0},v=>{mpTell(v?`📯 ${cJo(o.name,'이','가')} 명을 받들었다 — ${t}, 기한 ${D}개월`:`📯 ${cJo(o.name,'이','가')} 명을 받들지 않았다 — ${t}`,!!v);if(!v)addBond(me,o,-3);refreshAll();if(document.querySelector('#modal-box .mo-strip'))orderBoard();});
  return {ok:true,wait:true,msg:`📯 ${o.name}(${mpNickOf(i)})에게 명령을 전했다 — ${t}, 기한 ${D}개월. 답을 기다린다.`};};}
// 받은 쪽: 믿을 수 있는 값만 받아 내 명령으로 만든다
function moOrderIn(d){const me=meOf(),by=mpMeOff(d.from),a=d.a&&d.a.od,r=a&&R(+a.rid);if(!me||!by||!a||!r||!ORDER_KINDS[a.kind]||r.owner!==G.player||by.nation!==me.nation||me.location!==r.id)return null;const goal=Math.min(+a.goal||0,Math.max(0,orderRoom(a.kind,r)));if(!(goal>0))return null;
  const work=orderWork(me,a.kind,goal,r),od={to:me.id,by:by.id,mp:1,asked:true,kind:a.kind,key:ORDER_KINDS[a.kind].key,rid:r.id,goal,done:0,D:clampN(Math.round(+a.D||2),1,6),s:G.turn,work,std:orderStd(me,work,.95)};if(a.kind==='recruit'&&a.unit&&recruitTypes(G.player,r).includes(a.unit))od.unit=a.unit;return od;}
MPD_ACT.order=(d,v)=>{if(!v&&d.a.hi){logMsg('📯 태수의 부탁을 사양했다.','event');return refreshAll();}if(!v){G.favor=clampN((G.favor==null?50:G.favor)-MO_NO,0,100);logMsg(`📯 명을 받들지 않아 신임이 ${MO_NO} 떨어졌다.`,'war');return refreshAll();}const od=moOrderIn(d);if(!od)return toast('그사이 형편이 바뀌어 맡을 수 없는 일이 되었습니다');G.order=od;G.orderGap=0;fundSweep();const by=OFF(od.by);logMsg(`📜 ${orderWho(by)} ${by.name}의 명령: ${orderAsk(od)}, 기한 ${od.D}개월`,'big');refreshAll();orderBar();setTimeout(()=>{if($('modal').hidden&&!B&&G.order===od)orderDialog();},60);};
function moCancel(id){const o=OFF(id),i=moSeat(o);if(i<0)return;mpTo(i,{t:'od',op:'off'});logMsg(`📯 ${o.name}의 특별 임무를 거두었다.`);toast('📯 명을 거두었습니다',2500);setTimeout(()=>{if(document.querySelector('#modal-box .mo-strip'))orderBoard();},700);}
{const _oc=orderCancel;orderCancel=function(id){return moSeat(OFF(id))>=0?moCancel(id):_oc.apply(this,arguments);};}
{const _mg=mpGot;mpGot=function(m,from){if(m&&m.t==='od'){if(m.op==='now'){const q=m.od;MO_LIVE[from]={turn:G?G.turn:0,od:q&&typeof q==='object'&&ORDER_KINDS[q.kind]?q:null};if(document.querySelector('#modal-box .mo-strip')){const e=document.querySelector('.mo-strip'),h=moStrip();if(h){e.outerHTML=h;moStripBind($('modal-box'));}}return;}if(G&&G.order&&G.order.mp&&G.order.by===mpSeatVal(from,'me')){const t=orderText(G.order);G.order=null;G.orderCool=G.turn;fundSweep();mpTell(`📯 ${cJo(OFF(mpSeatVal(from,'me')).name,'이','가')} 명을 거두었다 — ${t}`);refreshAll();orderBar();}return;}return _mg.apply(this,arguments);};}
{const _dt=mpDealTick;mpDealTick=function(){const r=_dt.apply(this,arguments);if(mpAct()){const od=G.order,s=G.turn+'|'+(od?[od.kind,od.rid,od.goal,od.done,od.D,od.by]:'');if(s!==MO_SIG){MO_SIG=s;for(const {i} of moMates())mpTo(i,{t:'od',op:'now',od:od?mpClone(od):null});}}return r;};const _mc=mpClose;mpClose=function(){MO_LIVE={};MO_SIG='';return _mc.apply(this,arguments);};}
// 명을 내린 사람이 거든 일: 준 쪽이 모두 얼마를 거들었는지(G.odHelp) 적어 두고 보낸다. 받은 쪽은 모자란 만큼만 더하므로 두 번 와도 한 번만 센다
const odSig=(to,od)=>[to,od.rid,od.kind,od.unit||'',od.goal,od.s].join('|');
function odHelpIn(od,to,H){const t=H&&H[odSig(to,od)]||0,g=t-(od.hp||0);if(g>0.001){od.hp=t;odAdd(od,g);return true;}return false;}
// 같은 나라의 다른 유저 (달 끝 계산 중에도 쓴다. moMates는 내정 때만)
const odSeats=()=>MPX.on?mpSeatsOf(G.player).filter(i=>i!==MP_CUR).map(i=>({i,o:OFF(mpSeatVal(i,'me'))})).filter(x=>x.o):[];
function odMates(rid,offId){if(!MPX.on)return [];const L=[];for(const {i,o} of odSeats()){if(o.id===offId)continue;const od=mpAct()?moOrderOf(o.id):mpSeatVal(i,'order');if(!od||!od.mp||od.by!==G.me||od.rid!==rid)continue;
  L.push({od,f:g=>{const H=G.odHelp=G.odHelp||{},k=odSig(o.id,od);H[k]=Math.round(((H[k]||0)+g)*100)/100;if(mpAct())mpTo(i,{t:'od',op:'help',k,v:H[k]});else{const q=mpSeatVal(i,'order');if(q&&q.mp&&q.by===G.me)odHelpIn(q,o.id,H);}}});}return L;}
{const _mg=mpGot;mpGot=function(m,from){if(m&&m.t==='od'&&m.op==='help'){const od=G&&G.order;if(od&&od.mp&&od.by===mpSeatVal(from,'me')&&m.k===odSig(G.me,od)&&+m.v>0&&+m.v<1e6&&odHelpIn(od,G.me,{[m.k]:+m.v})){refreshAll();orderBar();}return;}return _mg.apply(this,arguments);};}
// 달 끝 계산을 시작할 때: 받은 쪽이 이미 달을 마친 뒤에 거든 몫까지 챙기고, 끝난 명령의 기록은 지운다
{const _rd=runDeleg;runDeleg=function(){if(MPX.on&&G.odHelp){const live=new Set();for(const {i,o} of odSeats()){const q=mpSeatVal(i,'order');if(q&&q.mp&&q.by===G.me){live.add(odSig(o.id,q));odHelpIn(q,o.id,G.odHelp);}}for(const k in G.odHelp)if(!live.has(k))delete G.odHelp[k];}return _rd.apply(this,arguments);};}
// 맡은 뒤에 물리면 왕에게 알린다
{const _or=orderRefuse;orderRefuse=async function(od){const r=await _or.apply(this,arguments);if(r&&od&&od.mp){const i=mpFoeMe(od.by);if(i>=0)mpNote(i,`📯 ${cJo(meOf().name,'이','가')} 맡은 일을 내려놓았다 — ${orderText(od)}`,true);}return r;};}
// 달 끝: 해냄·늦음·실패를 왕에게도 보고한다
{const _om=orderMonthly;orderMonthly=function(){const od=G.order&&G.order.mp?G.order:null,me=meOf(),n0=(G.orderNews||[]).length,r=_om.apply(this,arguments);if(od&&MPX.on){const k=mpSeatOfMe(od.by);if(k>=0)for(const x of (G.orderNews||[]).slice(n0))if(x.d&&x.by===od.by)seatSay(k,f=>mpAsSeat(k,f),`📯 ${cJo(me.name,'이','가')} ${x.kind==='done'?(x.d.late>0?`특별 임무를 ${x.d.late}개월 늦게 마쳤다`:'특별 임무를 기한 안에 해냈다'):x.kind==='late'?'특별 임무의 기한을 넘겼다':'특별 임무를 끝내 해내지 못했다'} — ${orderText(od)} (해낸 양 ${orderNum(od,x.d.done)})`,x.kind==='done'?'big':'event');}return r;};}
// 임무 부여 창 위쪽: 함께 하는 유저의 인물
function moStrip(){const L=moMates().filter(x=>!x.o.king&&canBoss(x.o));if(!L.length)return '';return `<div class="mo-strip"><b class="mo-h">👤 함께 하는 유저 <small class="muted">명령을 전하면 그 사람의 화면에 뜹니다</small></b>${L.map(({i,o})=>{const od=moOrderOf(o.id),w=mpWaiting(i,'order'),r=R(o.location),away=o.travel||o.marching;
  return `<div class="mo-r">${portraitHTML(o,34)}<div class="mo-b"><b>${esc(o.name)}</b> <small class="muted">${esc(mpNickOf(i))} · ${away?'길을 떠나 있음':esc(r?r.displayName:'')}</small><small>${w?'답을 기다리는 중…':od?`${esc(orderText(od))} · ${orderNum(od,od.done)}까지 해냄`:'맡은 임무 없음'}</small>${od?`<div class="od-prog"><i style="width:${Math.min(100,od.done/od.goal*100)}%"></i></div>`:''}</div>${od&&od.mp&&od.by===G.me?`<button class="small" data-moc="${o.id}">명 거두기</button>`:`<button class="small primary" data-mog="${o.id}" ${w||away||od&&od.mp?'disabled':''}>📯 임무 내리기</button>`}</div>`;}).join('')}</div>`;}
const moStripBind=box=>{box.querySelectorAll('[data-mog]').forEach(b=>b.onclick=()=>{const o=OFF(+b.dataset.mog),k=odBest(o)||Object.keys(ORDER_KINDS).find(k=>odCan(o,k));if(!k)return toast('그 고을에는 지금 맡길 일이 없습니다');UI.od.un=false;orderBoard({how:'order',mode:'one',kind:k,to:o.id});const e=document.querySelector(`.od-pick [data-oto="${o.id}"]`);if(e)e.scrollIntoView({block:'nearest'});});box.querySelectorAll('[data-moc]').forEach(b=>b.onclick=()=>moCancel(+b.dataset.moc));};

// ---------- 신하의 건의: 왕(또는 그 일을 맡은 이)이 유저면 직접 묻는다 ----------
let MO_PASS=false;
const moWait=(o)=>({ok:false,wait:true,said:true,msg:`📨 ${o.name}에게 뜻을 아뢰었습니다. 답을 기다립니다`});
// 행동력은 청할 때 낸다. 받아들이면 원래 셈을 꼭 되게 해서 한 번 돌린다
function moAsk(o,h,run,no){const i=mpFoeMe(o.id),N=G.nations[G.player];if(N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};if(mpWaiting(i,'petn'))return {ok:false,msg:`이미 ${o.name}에게 청한 일이 있습니다. 답을 기다리는 중입니다`};N.ap--;
  mpDeal(i,'petn',{h},v=>{if(!v){no&&no();mpTell(`🙏 ${cJo(o.name,'이','가')} 청을 물리쳤다 — ${h}`);return refreshAll();}N.ap++;MO_PASS=true;let r;try{r=run();}finally{MO_PASS=false;}if(r&&!r.ok&&N.ap>0&&!r.used)N.ap--;const t=r&&r.msg||'';mpTell(`🙏 ${t}`,!!(r&&r.ok));if(r&&r.ok)mpNote(i,`🙏 청을 들어주었다 — ${h}`);refreshAll();});refreshAll();return moWait(o);}
const moKing=()=>{const k=kingOf(G.player);return k&&k.id!==G.me&&mpFoeMe(k.id)>=0?k:null;};
const moGood=(kind,o,arg)=>{const w=o===meOf()?'저':o.name;return kind==='rank'?`${cJo(w,'을','를')} ${(ranksOf(G.player).find(x=>x.id===arg)||{name:'관등 없음'}).name}에 올려 주십시오`:kind==='gift'?`${w}에게 상을 내려 주십시오 — ${GIFTS[arg].name}`:kind==='gov'?`${cJo(w,'을','를')} ${R(arg).displayName} 태수로 삼아 주십시오`:`${cJo(w,'을','를')} ${cJo(R(arg).displayName,'으로','로')} 보내 주십시오`;};
{const _pr=propose;propose=function(kind,offId,arg){const k=MO_PASS?null:moKing(),o=OFF(offId),me=meOf();if(!k||!o)return _pr.apply(this,arguments);
  return moAsk(k,moGood(kind,o,arg),()=>moOver(()=>proposeOdds,f=>proposeOdds=f,()=>{const far=kind==='gov'&&o.location!==+arg,giving=kind==='gov'&&R(arg).governor===me.id&&o!==me,r=_pr(kind,offId,arg);if(r.ok&&kind==='gov'){for(const x of G.regions)if(x.id!==+arg&&x.governor===o.id)x.governor=null;if(far){R(arg).governor=giving?me.id:null;r.msg=r.msg.replace(/ — .*/,'')+' — '+placeGov(R(arg),o);}if(o!==me)addBond(me,o,12);}else if(r.ok&&kind==='post'&&o!==me)addBond(me,o,6);return r;}),()=>{if(kind==='gov'&&o===me)me.govNo=0;});};}
{const _sa=supplyAsk;supplyAsk=function(src,dst,g,f){const s=R(src),j=s&&supplyJudge(s);if(MO_PASS||!j||mpFoeMe(j.id)<0||!canSupplyAsk(dst)||!(g>0||f>0))return _sa.apply(this,arguments);const no=()=>{(G.supNo=G.supNo||{})[src]=monthIdx()+1;};if((G.supNo||{})[src]>monthIdx())return _sa.apply(this,arguments);
  return moAsk(j,`${s.displayName} 창고에서 ${R(dst).displayName}에 ${mpGoods({gold:Math.floor(g||0),food:Math.floor(f||0)})} 보내 주십시오`,()=>moOver(()=>supplyOdds,x=>supplyOdds=x,()=>_sa(src,dst,g,f)),no);};}
{const _cp=cmdPropose;cmdPropose=function(rid,k,i,oid){const r=R(rid),b=cmdBossOf(r),o=OFF(oid),x=squadsOf(r,k)[i],me=meOf();if(MO_PASS||!b||mpFoeMe(b.id)<0||!o||!x||!cmdOK(r,oid)||me.location!==rid||me.travel||me.marching||r.cmdAskT===G.turn||cmdUsed(o)>=cmdCap(o))return _cp.apply(this,arguments);
  return moAsk(b,`${r.displayName}의 ${UT[k].name} ${i+1}부대를 ${o===me?'저':o.name}에게 맡겨 주십시오`,()=>moOver(()=>cmdPropOdds,f=>cmdPropOdds=f,()=>_cp(rid,k,i,oid)),()=>{r.cmdAskT=G.turn;});};}
{const _cg=crownPropGo;crownPropGo=async function(key,kid){const k=moKing(),x=ftNode(key);if(!k||!x)return _cg.apply(this,arguments);const v=await ask('👑 왕위를 청합니다',`<p>${esc(k.name)}에게 물러나 ${x.o===meOf()?'<b>나</b>':`<b>${esc(x.name)}</b>`}에게 왕위를 넘기라고 청합니다. <b>${esc(mpNickOf(mpFoeMe(k.id)))}</b> 님이 직접 정합니다.</p>`,[{label:'그만두기',value:0},{label:'👑 청한다',value:1,cls:'primary'}]);if(!v)return petitionDialog('crown');const i=mpFoeMe(k.id);if(i<0)return;const N=G.nations[G.player],ap=apOf('recKing');if(N.ap<ap)return toast('행동력이 부족합니다');if(mpWaiting(i,'petn'))return toast('이미 청한 일이 있습니다. 답을 기다리는 중입니다');N.ap-=ap;const h=`이제 물러나 ${x.o===meOf()?'저':x.name}에게 왕위를 넘겨 주십시오`;
  mpDeal(i,'petn',{h,crown:1},v=>{if(!v){G.crownAsk=G.turn;G.favor=clampN((G.favor==null?50:G.favor)-8,0,100);}mpTell(v?`👑 ${cJo(k.name,'이','가')} 물러날 뜻을 비쳤다. 왕이 「왕위 계승」에서 넘기면 이루어진다.`:`👑 ${cJo(k.name,'이','가')} 아직 물러날 때가 아니라고 했다 (신임 −8).`,!!v);refreshAll();});toast(moWait(k).msg,3500);refreshAll();};}
MPD_ACT.petn=(d,v)=>{if(v&&d.a.crown&&isKing())MPD.later=()=>throneDialog();};

// ---------- 옮겨 가라는 명 ----------
{const _tr=transfer;transfer=function(nation,from,to,troops,offIds,extra){const H=MO_PASS||nation!==G.player||!mpAct()?[]:(offIds||[]).filter(id=>id!==G.me&&mpFoeMe(id)>=0);if(!H.length)return _tr.apply(this,arguments);const rest=offIds.filter(id=>!H.includes(id)),x=extra||{},said=[];
  for(const id of H){const i=mpFoeMe(id),o=OFF(id);if(!o||o.location!==+from||o.travel||o.marching)continue;if(mpWaiting(i,'move')){said.push(`${o.name}의 답을 기다리는 중입니다`);continue;}
    mpDeal(i,'move',{to:+to},v=>{if(!v){for(const r of G.regions)if(r.govPending===o.id)r.govPending=null;mpTell(`🧭 ${cJo(o.name,'이','가')} 옮겨 가지 않겠다고 했다.`);return refreshAll();}if(o.location!==+from||o.travel||o.marching)return mpTell(`🧭 ${cJo(o.name,'은','는')} 이미 자리를 떠났다.`);MO_PASS=true;let r;try{r=_tr(nation,+from,+to,{},[id],{allowKing:true});}finally{MO_PASS=false;}
      const t=R(+to);if(r.ok&&t.govPending===o.id&&o.location===t.id&&!o.travel){t.governor=o.id;t.govPending=null;}mpTell('🧭 '+r.msg,r.ok);mpNote(i,'🧭 '+r.msg);refreshAll();});said.push(`${o.name}에게 ${cJo(R(to).displayName,'으로','로')} 옮기라는 명을 전했습니다`);}
  const carry=rest.length||Object.values(troops||{}).some(v=>v>0)||x.gold>0||x.food>0||x.pop>0||Object.values(x.gear||{}).some(v=>v>0)||x.sqSel&&Object.keys(x.sqSel).length;if(!carry)return {ok:true,wait:true,msg:'📨 '+said.join(' · ')};const r=_tr(nation,from,to,troops,rest,extra);if(said.length)r.msg+=' · 📨 '+said.join(' · ');return r;};}

// ---------- 임명·하사를 받은 이에게 알린다 ----------
const moTell=(id,t,big)=>{const i=moSeat(OFF(id));if(i>=0)mpNote(i,t,big);};
{const _ap=appoint;appoint=function(n,id){const r=_ap.apply(this,arguments);if(r.ok&&!MO_PASS)moTell(id,`🎖 ${meOf().name}의 임명 — ${r.msg}`,true);return r;};}
{const _bs=bestow;bestow=function(n,id){const r=_bs.apply(this,arguments);if(r.ok&&!MO_PASS)moTell(id,`🎁 ${meOf().name}의 하사 — ${r.msg}`,true);return r;};}
{const _bi=bestowItem;bestowItem=function(n,id){const r=_bi.apply(this,arguments);if(r.ok)moTell(id,`🎁 ${r.msg}`,true);return r;};}
{const _sg=setGov;setGov=function(rid){const t=R(rid||UI.region),was=t&&t.governor,r=_sg.apply(this,arguments);if(!t)return r;const now=t.governor;if(was!=null&&was!==now)moTell(was,`🏯 ${t.displayName} 태수 자리가 다른 이에게 넘어갔습니다.`,true);if(now!=null&&now!==was)moTell(now,`🏯 ${meOf().name}의 명으로 ${t.displayName} 태수가 되었습니다.`,true);return r;};}

{const _at=mpAskText;mpAskText=function(d){const o=mpMeOff(d.from),nm=esc(o?o.name:'상대');
  if(d.k==='order'){const od=moOrderIn(d);if(!od)return {n:'명령',t:'명령이 내려왔습니다',h:'그사이 형편이 바뀌어 맡을 수 없는 일이 되었습니다.',no:'맡을 수 없음',n0:'닫기'};const cur=G.order&&G.order.done<G.order.goal?orderFix(G.order):null;return {n:'명령',lg:v=>`📯 ${o?o.name:'윗사람'}의 명령을 ${v?'받들었다':'받들지 않았다'}.`,t:d.a.hi?'태수가 일을 부탁해 왔습니다':`${o&&o.king?'왕':'윗사람'}의 명령이 내려왔습니다`,y1:'명을 받든다',n0:'받들지 않는다',no:cur&&cur.mp?'이미 맡은 명이 있습니다':'',
    h:`${nm}: <b>${esc(orderAsk(od))}</b><br>기한 <b>${od.D}개월</b> · 제때 마치면 공적 <b>+${orderPay(od,od.D)}</b>, 한 달 만에 마치면 +${orderPay(od,1)}<br><small class="muted">필요한 행동력 약 ${Math.max(1,Math.round(od.work))} · 임무비는 고을 창고에서 따로 나옵니다 · ${d.a.hi?'내 관등이 더 높아 사양해도 괜찮습니다':`받들지 않으면 신임 −${MO_NO}`}</small>${cur&&!cur.mp?`<br><small class="red">지금 맡은 「${esc(orderAsk(cur))}」 대신 이 일을 맡습니다.</small>`:''}`};}
  if(d.k==='move'){const r=R(+d.a.to);return {n:'옮겨 가라는',lg:v=>`🧭 옮겨 가라는 명을 ${v?'따르기로 했다':'따르지 않았다'}.`,t:'옮겨 가라는 명입니다',y1:'길을 떠난다',n0:'그대로 있겠다',h:`${nm}: <b>${esc(r?r.displayName:'')}</b>${r?cJo(r.displayName,'으로','로').slice(r.displayName.length):''} 옮겨 가라고 합니다.${r&&r.govPending===G.me?' 닿으면 그곳의 <b>태수</b>가 됩니다.':''}`,no:r&&r.owner===G.player?'':'갈 수 없는 곳'};}
  if(d.k==='petn')return {n:'건의',lg:v=>`🙏 ${o?o.name:'신하'}의 청을 ${v?'들어주었다':'물리쳤다'}.`,t:'신하가 청을 올렸습니다',y1:'들어준다',n0:'물리친다',h:`${nm}: “${esc(String(d.a.h||'').slice(0,200))}”`};
  return _at.apply(this,arguments);};}
