/* ============================================================================
   잠입 이어 가기와 침입자
   - 잠입하면 스스로 빠져나올 때까지 그 성안에 머문다. 달이 바뀔 때마다 경계는 조금 풀리지만 들킬 수 있다 (seatPass)
   - 지키는 장수가 있으면 일기토로 겨루어 쓰러뜨려야 들어간다. 진 사람은 다친다
   - 우리 고을에 숨어든 자를 찾아내면 직접 맞설 수 있고, 잡으면 옥에 넣을지 정한다 (pending: match · intr)
   ============================================================================ */
// 다른 사람이 맡은 인물이면 그 사람에게 묻고 둘이 맞붙는다. 아니거나 맡기면 컴퓨터와 겨룬다
async function duelWith(r,o,why){const me=meOf();if(aplFar(o)){const i=mpFoeMe(o.id);aplBox(`${esc(o.name)} 님에게 직접 맞설지 물었습니다.`);const q=await aplAsk(i,{g:'duel',foe:me.id,y:why});closeModal();if(q.v&&mpAct()){mpTo(i,{t:'apl',op:'go',id:q.id,spar:MP.my,host:0});const x=await sparRun(i,true,true);if(x)return x;}}return soloDuel(r,me,aplFoe(o));}
{const _ig=infilGo;infilGo=async function(id,mode){const r=R(id),me=meOf();if(mode!=='fight')return _ig.apply(this,arguments);const p=infilPlan(r),g=p.guard,e=infCheck(id);if(e)return toast(e);if(!g)return _ig.apply(this,arguments);
    const v=await ask(`⚔ ${esc(r.displayName)} 성문`,`${personalEventArt('personalDuel')}<p>${portraitHTML(g,48)} <b>${esc(g.name)}</b>(무력 ${ST(g,'war')})이(가) 성문을 지키고 있습니다. 일기토로 쓰러뜨려야 들어갈 수 있습니다. 내 무력 ${ST(me,'war')} · 행동력 1.</p><p class="small muted">이기면 상대는 다치고 나는 성안으로 들어갑니다. 지면 내가 다친 채 물러납니다.</p>`,[{label:'그만두기',value:0},{label:`맡긴다 (이길 듯 ${Math.round(p.fight*100)}%)`,value:2},{label:'⚔ 직접 겨룬다',value:1,cls:'primary'}]);
    if(!v)return;if(infCheck(id)||!infilTargets().includes(id))return toast('지금은 들어갈 수 없습니다');let won=null;if(v===1){const x=await duelWith(r,g,'gate');if(!G||!x)return;won=!!x.won;}const res=infiltrate(id,'fight',won,g.id);if(MP.on&&mpFoeMe(g.id)>=0)mpNote(mpFoeMe(g.id),won===false||!res.ok?`⚔ ${r.displayName} 성문으로 들이닥친 ${cJo(me.name,'을','를')} 물리쳤다.`:`⚔ ${cJo(me.name,'이','가')} ${r.displayName} 성문을 뚫고 들어왔다. ${cJo(g.name,'은','는')} 다쳤다.`,true);
    toast(res.msg,4500);logMsg(res.msg,res.ok?'event':'war');actSfx(res.ok?'shout':'fail');refreshAll();};}
// 잠입해 있는 동안에는 떠나온 고을 사람을 만날 수 없다
{const _mc=meetCheck;meetCheck=function(me,o){const inf=me&&o&&me.id===G.me&&infilOf();return inf&&o.location!==inf.r?`지금은 ${R(inf.r).displayName} 성안에 숨어 있습니다. 빠져나와야 만날 수 있습니다`:_mc.apply(this,arguments);};}
function infilMonthly(){const me=meOf();if(!me||!me.infil)return;if(!infilOf()){me.infil=null;return;}const f=me.infil,r=R(f.r);if(r.owner==='중립'||!G.nations[r.owner]){return;}
  const p=infilRisk(r,f)*.55;f.alert=Math.max(0,f.alert-1);f.m=(f.m||0)+1;if(Math.random()>=p){logMsg(`🥷 ${r.displayName} 성안에 숨어 ${f.m}달째 지낸다. 아직 들키지 않았다.`,'event');return;}
  const h=G.officers.find(x=>x.id!==me.id&&isMeAny(x.id)&&x.nation===r.owner&&x.location===r.id&&x.status==='active'&&!x.travel&&!x.marching&&!(x.injured>0)&&!x.infil);
  if(h){inSeatOfMe(h.id,()=>{(G.pending=G.pending||[]).push({kind:'match',intr:me.id,r:r.id});});logMsg(`🥷 ${r.displayName}의 경비가 내 발자취를 쫓고 있다! ${cJo(h.name,'이','가')} 나를 찾아 나섰다.`,'war');return;}
  logMsg(`🥷 ${r.displayName} 성안에서 들켰다. ${infCaught(r,1)}`,'war');}
// 이웃한 적국의 장수가 우리 고을에 숨어든다 (내가 그 고을에 있을 때만 알아챈다)
function intrRoll(){const me=meOf();if(!me||me.status!=='active'||me.travel||me.marching||isWander()||me.infil||!me.location)return;const r=R(me.location);if(!r||r.owner!==G.player||G.turn<4||(G.intrT||0)>G.turn)return;if((G.pending||[]).some(e=>e.intr))return;
  if(Math.random()>=.05+(r.order<50?.03:0))return;const L=[];for(const id of neighborsOf(r.id)){const t=R(id),n=t.owner;if(n===G.player||n==='중립'||!G.nations[n]||!G.nations[n].alive||!(atWar(G.player,n)||(G.nations[n].relations||{})[G.player]<-25))continue;for(const o of G.officers)if(o.nation===n&&o.location===id&&o.status==='active'&&!o.king&&o.id!==t.governor&&!o.travel&&!o.marching&&!(o.injured>0)&&o.age>=16&&!isMeAny(o.id)&&ST(o,'war')>=45)L.push(o);}
  if(!L.length)return;const o=pick(L);G.intrT=G.turn+5;(G.pending=G.pending||[]).push({kind:'match',intr:o.id,r:r.id});}
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);try{if(seatPass()){infilMonthly();intrRoll();}}catch(e){console.error(e);}return r;};}
function intrFlee(o,r,rough){const lost=Math.round((r.food||0)*(rough?.12:.06));r.food=Math.max(0,(r.food||0)-lost);r.order=Math.max(0,r.order-(rough?6:3));if(!isMeAny(o.id))return `${cJo(o.name,'은','는')} 곡물창고에 불을 놓고 달아났다 (식량 −${fmt(lost)}, 치안 −${rough?6:3}).`;return `${cJo(o.name,'은','는')} 어둠 속으로 모습을 감추었다 (치안 −${rough?6:3}).`;}
async function intrDialog(ev,next){const o=OFF(ev.intr),r=R(ev.r),me=meOf(),far=o&&isMeAny(o.id),end=()=>{refreshAll();next&&next();};if(!o||!r||!me||o.status!=='active'||r.owner!==G.player||me.status!=='active'||far&&(!o.infil||o.infil.r!==r.id))return end();const hurt=me.injured>0||me.sick>0,gd=clampN(.3+r.order/170-(ST(o,'war')-60)/160,.1,.85),bye=m=>{logMsg(m,'war');toast(m,4500);if(far)mpNote(mpFoeMe(o.id),m,true);end();};
  const v=await ask(`🥷 ${esc(r.displayName)}에 침입자가 나타났다`,`${personalEventArt('assassinationAttempt')}<p>${portraitHTML(o,48)} 순라를 돌던 군사가 <b>${esc(o.nation)}</b>의 <b>${esc(o.name)}</b>(무력 ${ST(o,'war')})을(를) 찾아냈습니다. 창고 쪽으로 달아나고 있습니다.</p><p class="small muted">내 무력 ${ST(me,'war')}. 직접 맞서 이기면 붙잡을 수 있고, 지면 내가 다칩니다.${hurt?' <b class="red">몸이 성하지 않아 직접 나설 수 없습니다.</b>':''}</p>`,[{label:'내버려 둔다',value:0},{label:`군사를 보낸다 (잡을 듯 ${Math.round(gd*100)}%)`,value:2},...(hurt?[]:[{label:'⚔ 직접 맞선다',value:1,cls:'primary'}])]);
  if(!v)return bye(`🥷 ${r.displayName}에 숨어든 ${intrFlee(o,r,false)}`);let won;if(v===2)won=Math.random()<gd;else{const x=await duelWith(r,o,'intr');if(!G)return;if(!x)return bye(`🥷 ${r.displayName}에 숨어든 ${intrFlee(o,r,false)}`);won=!!x.won;gainExp(me,won?3:1,'war');}
  if(far)o.infil=null;if(!won){if(v===1)wound(me,Math.random()<.25);return bye(`🥷 ${v===1?`${cJo(me.name,'이','가')} 침입자 ${o.name}에게 져서 다쳤다. `:'군사들이 침입자를 놓쳤다. '}${intrFlee(o,r,true)}`);}
  wound(o,false);addMerit(me,v===1?4:1);if(v===1)addFame(me,3,`침입자 ${cJo(o.name,'을','를')} 쓰러뜨림`);
  const j=await ask(`🏆 ${esc(cJo(o.name,'을','를'))} 붙잡았다`,`<p>${portraitHTML(o,56)} ${esc(o.nation)}의 <b>${esc(o.name)}</b>이(가) 다친 채 무릎을 꿇었습니다. 어떻게 하시겠습니까?</p><p class="small muted">옥에 넣으면 포로가 되어 등용을 권하거나 몸값을 받을 수 있습니다. 놓아주면 ${esc(o.nation)}과(와)의 사이가 나아지고 그 사람이 은혜를 기억합니다.</p>`,[{label:'놓아준다',value:0},{label:'⛓ 감옥에 넣는다',value:1,cls:'primary'}]);
  if(j){const nc=(G.newCaptives||[]).slice();capture(o,G.player);o.location=r.id;G.newCaptives=nc;return bye(`⛓ ${r.displayName}에 숨어든 ${o.nation}의 ${cJo(o.name,'을','를')} 붙잡아 옥에 넣었다.`);}
  addBond(me,o,15);const N=G.nations[o.nation];if(N&&N.relations)N.relations[G.player]=clampN((N.relations[G.player]||0)+8,-100,100);bye(`🕊 ${r.displayName}에 숨어든 ${o.nation}의 ${cJo(o.name,'을','를')} 놓아주었다. 그가 깊이 고개를 숙이고 떠났다.`);}
{const _md=matchDialog;matchDialog=function(ev,next){if(ev&&ev.intr)return intrDialog(ev,next);return _md.apply(this,arguments);};}
// 위쪽 막대: 지금 숨어 있는 곳
{const _hl=hereLocTag;hereLocTag=function(o){const f=o&&G&&o.id===G.me&&infilOf();return f?`<span class="tb-loc tb-inf" title="${esc(R(f.r).displayName)} 성안에 숨어 있습니다. 지도에서 봅니다" onclick="event.stopPropagation();closeModal();enterStrategy&&UI.screen!=='strategy'&&enterStrategy();townFocus(${f.r})">🥷 ${esc(R(f.r).displayName)} 잠입 중</span>`:_hl.apply(this,arguments);};}
