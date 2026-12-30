/* ============================================================================
   회맹의 호위무사: 왕을 따라가 문 앞을 지킨다
   - 왕이 회맹 길에 오르면 곁의 호위무사도 함께 떠난다 (o.hgd = {k 왕의 id}). 오가는 동안 o.travel 이 켜져 있고, 왕이 돌아오면 함께 돌아온다
   - 자리에서 일기토가 벌어지면 왕을 대신해 나설 수 있다. 왕이 앓거나 다쳤어도 호위무사는 나선다
   - 사약을 탄 것이 드러나면 쓰러진 왕의 호위무사가 칼을 뽑아 범인을 찾아간다. 범인에게 호위무사가 있으면 그 사람이 막아선다
   - 사람이 맡은 호위무사에게는 나설지 묻고, 그 사람이 직접 싸운다. 두 쪽이 다 사람이면 두 화면이 함께 겨룬다 (mptalk.js 의 겨루기)
   싸움을 맡는 자리: 그 인물을 맡은 사람 → 그 주군인 왕을 맡은 사람 → 없으면 셈으로 정한다
   함께 하기: 물음 hgq 겨루기를 받겠는가 · hgf 대신 나서겠는가 · hgv 원수를 치겠는가    {t:'hgd', op:'go' 싸움을 맡김 | 'res' 결과}
   ============================================================================ */
const HG={month:0,n:0,wait:new Map()};
const hgFit=o=>!!(o&&o.status==='active'&&!(o.injured>0)&&!(o.sick>0));
// 왕과 함께 있는 호위무사 (먼 길이면 따라나선 사람만)
const hgWith=l=>{const g=l&&gdOf(l);if(!g||g.status!=='active'||g.nation!==l.nation)return null;return hmAway(l)?(g.hgd&&g.hgd.k===l.id?g:null):gdDuty(l)===g&&!g.travel&&!g.marching?g:null;};
// 회맹 자리의 문 앞을 지키는 호위무사
const hgOf=l=>{const g=l&&l.hm&&l.hm.step==='in'?hgWith(l):null;return g&&!(g.injured>0&&g.injSev>=2)?g:null;};
const hgHm=o=>o&&o.hgd?(OFF(o.hgd.k)||{}).hm||null:null;
const hgMeet=o=>{const l=o&&gdLord(o);return l&&hgOf(l)===o?hmOf(l):null;};
const hmNear=o=>hmOf(o)||hgMeet(o);
const hgSame=(a,b)=>{const m=a&&b&&a!==b&&hmOf(a);return m&&m.st==='open'&&hmIn(m).includes(a)&&hmIn(m).includes(b)?m:null;};
const hgSeat=id=>MP.on?mpSeatOfMe(id):G&&id===G.me?0:-1;
const hgMy=()=>MP.on?MP.my:0;
const hgCtl=o=>{const i=hgSeat(o.id);if(i>=0)return i;const l=gdLord(o);return l&&l.status==='active'?hgSeat(l.id):-1;};
const hgGuards=m=>m.L.filter(e=>e.st!=='no').map(e=>hgWith(OFF(e.id))).filter(Boolean);
const hgName=(o,l)=>l&&o!==l?`${l.nation} 왕의 호위무사 ${o.name}`:`${o.nation} 왕 ${o.name}`;
function hgTell(ids,t,big){for(const id of new Set(ids)){if(!isMeAny(id))continue;if(MP.on&&mpAct()){const i=mpSeatOfMe(id);if(i===MP.my)mpTell(t,big);else if(i>=0)mpNote(i,t,big);}else inSeatOfMe(id,()=>{logMsg(t,big?'big':'event');if(!HG.month&&!MPX.pass)toast(t,5500);});}}

// ---------- 함께 떠나고 함께 돌아온다 ----------
{const _hd=hmDepart;hmDepart=function(m,e){const r=_hd.apply(this,arguments),o=OFF(e.id),g=o&&e.st==='go'&&gdOf(o);if(!g||g.status!=='active'||g.nation!==o.nation)return r;
  const no=g.location!==o.location||g.travel||g.marching||g.infil||g.env||g.injured>0&&g.injSev>=2||isMeAny(g.id)&&g.gdGo===0;
  if(no){gdSay([o],`🛡 호위무사 ${cJo(g.name,'은','는')} 회맹 길에 함께하지 못했다.`);return r;}g.hgd={k:o.id};g.travel=true;g.busy=true;gdSay([o,g],`🛡 호위무사 ${cJo(g.name,'이','가')} ${cJo(o.name,'을','를')} 모시고 ${wRo(R(m.rid).displayName)} 떠났다.`);return r;};}
function hgSync(){for(const g of G.officers){if(!g.hgd)continue;const k=OFF(g.hgd.k),ok=k&&k.status==='active'&&k.nation===g.nation;if(ok&&hmAway(k)&&gdLord(g)===k&&g.status==='active')continue;delete g.hgd;if(g.status!=='active')continue;g.travel=false;const r=ok&&!k.travel&&R(k.location)||capOf(g.nation)||regionsOf(g.nation)[0];if(r)g.location=r.id;
  if(isMeAny(g.id))inSeatOfMe(g.id,()=>logMsg(`🛡 회맹 길에서 ${r?r.displayName+'에 ':''}돌아왔다.`,'event'));}}
{const _hh=hmHome;hmHome=function(){const r=_hh.apply(this,arguments);hgSync();return r;};const _hp=htPull;htPull=function(){const r=_hp.apply(this,arguments);if(r){hgSync();htFlush();}return r;};}
{const _sc=stepConvoys;stepConvoys=function(){HG.month++;try{const r=_sc.apply(this,arguments);try{hgSync();for(const m of G.hm||[])if(m.st==='open'&&!m.hgn){m.hgn=1;for(const g of hgGuards(m))if(isMeAny(g.id))inSeatOfMe(g.id,()=>{G.hmFresh=m.id;});}}catch(e){console.error(e);}return r;}finally{HG.month--;}};}
{const _ht=hmTell;hmTell=function(m,t,big){const r=_ht.apply(this,arguments);hgTell(hgGuards(m).map(g=>g.id),t,big);return r;};}
// 문 안의 소리가 문 앞까지 들린다
{const _hq=hmQuarrel;hmQuarrel=function(m,a,b){const v=_hq.apply(this,arguments);if(v)hgTell(hgGuards(m).map(g=>g.id),`🛡 문 안에서 언성이 높아진다. ${a.nation} 왕이 ${b.nation} 왕에게 따져 묻고 있다.`);return v;};}

// ---------- 싸움을 맡긴다 ----------
const hgBusy=()=>!!B||!!DEB||!!SPAR||!!UI.duelOn||!$('modal').hidden||!!SCN.cur||!!PN.cur;
async function hgFree(ms){for(let t=0;t<ms;t+=300){if(!G||G.over)return false;if(!hgBusy())return true;await new Promise(r=>setTimeout(r,300));}return !hgBusy();}
const hgAuto=(a,b)=>soloDuelAuto(ST(a,'war'),ST(b,'war')).won;
// 이 컴퓨터에서 치른다. 이기면 참, 깨지면 null
async function hgHere(q){const a=OFF(+q.me),b=OFF(+q.foe);if(!a||!b)return null;const ok=await hgFree(q.far>=0?20000:45000);if(q.far>=0){if(!ok){mpTo(q.far,{t:'spar',k:'no'});return null;}const o=await sparRun(q.far,!!q.host,true,{a,b,rid:+q.rid});return o?!!o.won:null;}if(!ok)return null;const o=await soloDuel(R(+q.rid)||capOf(a.nation),a,aplFoe(b));return o?!!o.won:null;}
function hgThere(i,q){const n=MP.my+'.'+(++HG.n);return new Promise(res=>{const t0=Date.now(),end=v=>{if(HG.wait.delete(n)){clearInterval(iv);res(v);}},iv=setInterval(()=>{if(!MP.on||!G||mpSeat(i).gone||Date.now()-t0>200000)end(null);},1000);HG.wait.set(n,{i,end});mpTo(i,{t:'hgd',op:'go',n,...q});});}
// fa 가 이겼는가. 사람이 맡은 쪽은 그 화면에서 직접 싸운다
async function hgFight(rid,fa,fb,auto){const ca=hgCtl(fa),cb=hgCtl(fb),my=hgMy(),far=i=>i>=0&&i!==my;let w=null;if(auto&&!far(ca)&&!far(cb)||ca<0&&cb<0)return hgAuto(fa,fb);if(MP.on)mpFlush();
  if(ca>=0&&cb>=0&&ca!==cb){const swap=cb===my,h=swap?[fb,fa,cb,ca]:[fa,fb,ca,cb],q={rid,me:h[0].id,foe:h[1].id,far:h[3],host:1},p={rid,me:h[1].id,foe:h[0].id,far:h[2],host:0};hgThere(h[3],p);const x=h[2]===my?await hgHere(q):await hgThere(h[2],q);w=x==null?null:swap?!x:x;}
  else{const mine=ca>=0,i=mine?ca:cb,q={rid,me:(mine?fa:fb).id,foe:(mine?fb:fa).id,far:-1},x=i===my?await hgHere(q):await hgThere(i,q);w=x==null?null:mine?x:!x;}
  return w==null?hgAuto(fa,fb):w;}
async function hgGot(q,from){if(q.op==='res'){const w=HG.wait.get(String(q.n));if(w&&w.i===from)w.end(q.w===1?true:q.w===0?false:null);return;}if(q.op!=='go')return;const o=OFF(+q.me);let v=null;if(o&&hgCtl(o)===MP.my&&Number.isInteger(q.far)&&(q.far<0||MP.seats[q.far]&&q.far!==MP.my)){toast('⚔ 곧 일기토가 시작됩니다',2500);try{v=await hgHere(q);}catch(e){console.error(e);}}if(MP.on)mpTo(from,{t:'hgd',op:'res',n:String(q.n),w:v==null?-1:v?1:0});}
{const _mg=mpGot;mpGot=function(m,from){if(m&&m.t==='hgd'){if(G)hgGot(m,from).catch(e=>console.error(e));return;}return _mg.apply(this,arguments);};}
// 다른 사람에게 묻고 답을 기다린다 (자리를 떠나거나 달이 바뀌면 0)
const hgAsk=(i,k,a)=>new Promise(res=>{let done=false;const end=v=>{if(!done){done=true;clearInterval(iv);res(v);}},iv=setInterval(()=>{if(!MP.on||!G||!mpAct()||mpSeat(i).gone)end(0);},1000);mpDeal(i,k,a,v=>end(v||0));});

// ---------- 자리에서 벌어진 일기토 ----------
function hgNo(me,T){const e=meetCheck(me,T);if(e)return e;if(sparDone(me,T,'sparT'))return '이달에는 이미 겨루었습니다';if(usesAP(G.player)&&G.nations[G.player].ap<=0)return '행동력이 없습니다';if(!hgFit(me)&&!hgFit(hgOf(me)))return '내 몸이 성하지 않고, 대신 나설 호위무사도 없습니다';if(!hgFit(T)&&!hgFit(hgOf(T)))return `${cJo(T.name,'은','는')} 몸이 성하지 않아 사양합니다`;if((T.age||30)<13)return '아직 어려 겨룰 수 없습니다';return '';}
const hgFace=(o,s)=>`<div class="env-face">${portraitHTML(o,46)}<span><b>${esc(o.name)}</b> <small class="muted">무력 ${ST(o,'war')}</small><small>${s}</small></span></div>`;
// 나설 사람: 호위무사가 더 세거나 내 몸이 성하지 않으면 호위무사를 먼저 권한다. 그만두면 null
async function hgPick(me,T){const g=hgFit(hgOf(me))?hgOf(me):null;if(!g)return me;const self=hgFit(me),first=!self||!me.gdX&&ST(g,'war')>ST(me,'war');const v=await ask('⚔ 누가 나섭니까?',`<p><b>${esc(T.nation)} 왕 ${esc(T.name)}</b>과(와) 칼로 가리게 되었습니다. 문 앞의 호위무사가 칼자루를 쥐고 들어섭니다.</p>`.replace('</b>과(와)','</b>'+cJo(T.name,'과','와').slice(T.name.length))+hgFace(g,'“제가 대신 나서겠습니다.”')+hgFace(me,self?'몸소 칼을 든다':'<span class="red">몸이 성하지 않아 나설 수 없음</span>'),[{label:'그만둔다',value:0},...(self?[{label:'내가 직접 나선다',value:1,cls:first?'':'primary'}]:[]),{label:`🛡 ${g.name}에게 맡긴다`,value:2,cls:first?'primary':''}]);return v===2?g:v===1?me:null;}
async function hgDuel(id,auto){const me=meOf(),T=OFF(id),m=hgSame(me,T);if(!m||!hmNow())return;const e=hgNo(me,T);if(e)return toast(e);const far=hmFar(T);if(far>=0&&(mpWaiting(far,'hgq')||mpWaiting(far,'spar')))return toast('이미 청했습니다. 답을 기다리는 중입니다');
  let fa=await hgPick(me,T);if(!fa||hgSame(me,T)!==m||!hmNow()||hgNo(me,T))return;const N=G.nations[G.player],ap=usesAP(G.player);if(ap)N.ap--;const back=t=>{if(!G)return;if(ap&&hmNow())N.ap++;mpFlush&&MP.on&&mpFlush();toast(t,4000);hmDraw();refreshAll();};let fb;
  if(far>=0){toast(`⚔ ${T.name}(${mpNickOf(far)}) 님에게 일기토를 청했습니다`,3000);refreshAll();const v=await hgAsk(far,'hgq',{f:fa.id});if(!G||!hmNow())return;if(!v){hmSay(m,null,`${T.nation} 왕이 일기토를 사양했습니다`);return back(`⚔ ${cJo(T.name,'이','가')} 일기토를 사양했습니다. 행동력은 돌려받았습니다`);}fb=v===2&&hgOf(T)||T;}
  else{const g=hgFit(hgOf(T))?hgOf(T):null;fb=g&&(!hgFit(T)||ST(g,'war')>ST(T,'war'))?g:T;}
  // 사람이 맡은 호위무사에게는 나설지 묻는다
  const sub=async(l,g,foe)=>{if(g===l)return l;const i=hgSeat(g.id);if(i<0||i===hgMy())return g;if(await hgAsk(i,'hgf',{l:l.id,f:foe.id}))return g;hgTell([l.id,g.id],`🛡 ${cJo(g.name,'이','가')} 나서지 않아 ${cJo(l.name,'이','가')} 몸소 칼을 들어야 한다.`);return hgFit(l)?l:null;};
  [fa,fb]=await Promise.all([sub(me,fa,fb),sub(T,fb,fa)]);if(!G||!hmNow()||hgSame(me,T)!==m)return;if(!fa||!fb)return back('⚔ 나설 사람이 없어 겨루기가 없던 일이 되었습니다');
  me.sparT={...(me.sparT||{}),[T.id]:G.turn};T.sparT={...(T.sparT||{}),[me.id]:G.turn};hmSay(m,null,`⚔ ${cJo(hgName(fa,me),'과','와')} ${cJo(hgName(fb,T),'이','가')} 칼을 들고 마주 섰습니다`);
  const won=await hgFight(m.rid,fa,fb,auto);if(!G||!hmNow())return;hgDuelEnd(m,me,T,fa,fb,won);}
function hgDuelEnd(m,A,T,fa,fb,won){const w=won?fa:fb,l=won?fb:fa,wk=won?A:T,lk=won?T:A;addBond(A,T,4);gainExp(w,3,'war');gainExp(l,2,'war');addFame(w,2,`${cJo(l.name,'과','와')} 겨루어 이김`);for(const [g,k] of [[w,wk],[l,lk]])if(g!==k){addBond(k,g,4);addMerit(g,g===w?4:1);}let hurt=false;if(l!==lk&&Math.random()<.25){wound(l,false);hurt=true;}
  const s=`⚔ ${R(m.rid).displayName}의 회맹 자리에서 ${cJo(hgName(w,wk),'이','가')} ${cJo(hgName(l,lk),'과','와')} 겨루어 이겼다!${hurt?` ${cJo(l.name,'은','는')} 조금 다쳤다.`:''}`;
  if(hmFind(m.id))hmSay(m,null,s.replace(/^⚔ /,''));{const I=[A.id,T.id,w.id,l.id,...hgGuards(m).map(g=>g.id)];hgTell(I,s,true);hmNewsTo([A.nation,T.nation,R(m.rid).owner],I,s);}if(MP.on)mpFlush();hmDraw();refreshAll();if(hgBusy())return;
  modal(`<h2>${won?'🏆 이겼다':'💥 졌다'}</h2><div class="sp-h">${portraitHTML(w,64)}<span>${esc(w.name)}의 승리</span></div><p>${esc(s.replace(/^⚔ /,''))}</p><p class="small">${fa===A?'':`🛡 ${esc(cJo(fa.name,'이','가'))} 나를 대신해 싸웠습니다. `}${esc(T.nation)} 왕과 친밀 +4 · 이긴 사람 명성 +2</p><div class="modal-btns"><button class="primary" onclick="closeModal()">확인</button></div>`);}
{const _sn=sparNo;sparNo=function(me,o,k){return k==='sparT'&&hgSame(me,o)?hgNo(me,o):_sn.apply(this,arguments);};
 const _sg=sparGo;sparGo=function(id,k,auto){return k==='war'&&hgSame(meOf(),OFF(id))?hgDuel(id,auto):_sg.apply(this,arguments);};
 const _sa=sparAsk;sparAsk=function(i){const o=mpMeOff(i);return o&&hgSame(meOf(),o)?hgDuel(o.id):_sa.apply(this,arguments);};
 const _sm=sparMenu;sparMenu=function(id){const r=_sm.apply(this,arguments),me=meOf(),o=OFF(id),h=me&&hgSame(me,o)&&document.querySelector('#modal-box .sp-cs');if(h){const a=hgOf(me),b=hgOf(o);if(a||b)h.insertAdjacentHTML('beforebegin',`<p class="small hg-n">🛡 일기토에는 문 앞의 호위무사가 대신 나설 수 있습니다. ${[a&&`내 호위무사 <b>${esc(a.name)}</b> (무력 ${ST(a,'war')})`,b&&`상대의 호위무사 <b>${esc(b.name)}</b> (무력 ${ST(b,'war')})`].filter(Boolean).join(' · ')}</p>`);}return r;};}

// ---------- 사약이 드러났다: 호위무사가 칼을 뽑는다 ----------
// t = {a 범인, b 쓰러진 왕, ga·gb 두 호위무사, rid, dead, ids 자리에 있던 왕}
function hgAvenge(t){const g=OFF(t.gb),x=t.ga&&OFF(t.ga),u=[g,x].find(o=>o&&isMeAny(o.id));if(HG.month||MPX.pass){if(u){inSeatOfMe(u.id,()=>{G.hgAsk=t;});return;}return hgAvengeEnd(t,hgFoe(t),null);}setTimeout(()=>hgAvengeRun(t).catch(e=>console.error(e)),1500);}
const hgFoe=t=>{const x=t.ga&&OFF(t.ga);return hgFit(x)?x:OFF(t.a);};
const hgCause=t=>{const a=OFF(t.a),b=OFF(t.b);return `${cJo(b.name,'이','가')} 받은 잔에서 사약이 드러났습니다. 잔을 건넨 이는 <b>${esc(a.nation)} 왕 ${esc(a.name)}</b>입니다.${t.dead?` <b class="red">${esc(cJo(b.name,'은','는'))} 끝내 숨졌습니다.</b>`:''}`;};
const hgVs=(g,f,t)=>hgFace(g,g.id===G.me?'나':'칼을 뽑아 든 호위무사')+hgFace(f,f.id===G.me?'나':f.id===t.a?'사약을 탄 왕':gdLord(f)===meOf()?'나를 지키는 호위무사':'앞을 막아선 그쪽 호위무사');
async function hgAvengeRun(t){const g=OFF(t.gb),a=OFF(t.a),b=OFF(t.b);if(!hgFit(g)||!a||a.status!=='active'||MP.on&&!mpAct())return;let f=hgFoe(t);const gi=hgSeat(g.id),bi=b.status==='active'?hgSeat(b.id):-1,my=hgMy(),own=gi>=0;let v=1;const who=own?gi:bi;
  if(who===my){if(!await hgFree(45000))v=2;else v=await ask(own?'🗡 주군의 원수가 눈앞에 있다':'🛡 호위무사가 칼을 뽑았다',`<p>${hgCause(t)}</p>${hgVs(g,f,t)}<p class="small muted">${own?'이기면 주군의 원수를 갚고, 지면 크게 다칩니다.':'이기면 범인을 처단하고, 지면 호위무사가 크게 다칩니다.'}</p>`,own?[{label:'참는다',value:0},{label:'🗡 처단하러 간다',value:1,cls:'primary'}]:[{label:'말린다',value:0},{label:'맡기고 결과만',value:2},{label:'⚔ 직접 맡아 싸운다',value:1,cls:'primary'}]);}
  else if(who>=0)v=await hgAsk(who,'hgv',{...t,own:own?1:0});if(!G||MP.on&&!mpAct())return;
  if(!v){hgTell([...t.ids,t.ga,t.gb].filter(Boolean),`🛡 호위무사 ${cJo(g.name,'은','는')} 칼자루를 쥐었다가 ${own?'끝내 참았다':'왕의 만류에 물러섰다'}.`);return;}
  if(!hgFit(g)||a.status!=='active')return;f=hgFoe(t);const fi=hgCtl(f);let auto=v===2;
  if(fi===my&&who!==my){if(await hgFree(30000)){const x=await ask('🗡 칼을 뽑아 들고 달려든다',`<p>${esc(b.nation)} 왕의 호위무사 <b>${esc(g.name)}</b>${cJo(g.name,'이','가').slice(g.name.length)} 문을 박차고 들어왔습니다. “주군의 잔에 독을 탄 자가 누구냐!”</p>${hgVs(g,f,t)}`,[{label:'맡기고 결과만',value:2},{label:f===meOf()?'⚔ 맞선다':`⚔ ${f.name}에게 막게 한다`,value:1,cls:'primary'}]);auto=x===2;}else auto=true;}
  if(!G)return;if(fi>=0&&fi!==my)hgTell([t.a,t.ga].filter(Boolean),`🗡 ${b.nation} 왕의 호위무사 ${cJo(g.name,'이','가')} 칼을 뽑아 들고 달려든다!`,true);const won=await hgFight(t.rid,g,f,auto);if(!G||MP.on&&!mpAct())return;hgAvengeEnd(t,f,won);}
function hgAvengeEnd(t,f,won){const g=OFF(t.gb),a=OFF(t.a),b=OFF(t.b),ga=f!==a?f:null;if(!g||!f||!a||g.status!=='active'||a.status!=='active')return;if(won==null)won=hgAuto(g,f);const hum=isMeAny(a.id),G1=`${b.nation} 왕의 호위무사 ${g.name}`,A=`${a.nation} 왕 ${a.name}`,vs=hgVs(g,f,t);let s,dead=false;
  if(won){gainExp(g,4,'war');addMerit(g,10);if(b.status==='active')addBond(b,g,15);
    if(ga){wound(ga,true);const hit=Math.random()<(hum?.4:.5);if(hit)wound(a,!hum);s=`🗡 ${cJo(G1,'이','가')} 막아선 호위무사 ${cJo(ga.name,'을','를')} 쓰러뜨렸다! ${cJo(A,'은','는')} ${hit?(hum?'칼을 맞고 다친 채':'크게 다친 채'):'그 틈에'} 몸을 피했다.`;}
    else if(!hum&&Math.random()<.55){const KN=assassinKin(g,a);kill(a,`회맹 자리에서 사약을 쓴 것이 드러나 호위무사 ${g.name}의 칼에 쓰러졌다`,b.nation);dead=a.status!=='active';if(dead){slainMark(g,a,true,'칼',true);assassinGrief(g,a,true,KN);s=`🗡 ${cJo(G1,'이','가')} 사약을 탄 ${cJo(A,'을','를')} 그 자리에서 베었다!`;}}
    if(!s){wound(a,true);if(hum)a.health=Math.max(10,(a.health==null?80:a.health)-10);s=`🗡 ${cJo(G1,'이','가')} 사약을 탄 ${cJo(A,'을','를')} 칼로 쓰러뜨렸다! 크게 다쳤으나 목숨은 건졌다.`;}addFame(g,dead?10:6,t.dead?'주군의 원수를 갚음':'주군을 해친 자를 응징함');}
  else{gainExp(g,2,'war');gainExp(f,3,'war');if(ga){addMerit(ga,8);addBond(a,ga,12);}if(!isMeAny(g.id)&&Math.random()<.2){const KN=assassinKin(f,g);kill(g,'주군의 원수를 갚으려다 쓰러졌다');dead=g.status==='dead';if(dead&&KN.kin.length+KN.pal.length)assassinGrief(f,g,true,KN);}else wound(g,true);s=`🗡 ${cJo(G1,'이','가')} 원수를 갚으려 달려들었으나 ${ga?`${a.nation} 왕의 호위무사 ${ga.name}`:A}에게 ${dead?'목숨을 잃었다':'져 크게 다쳤다'}.`;}
  hgTell([...t.ids,t.ga,t.gb].filter(Boolean),s,true);if(HG.month||MPX.pass)logTo([a.nation,b.nation].filter(n=>realNation(n)&&!t.ids.concat(t.ga,t.gb).some(id=>isMeAny(id)&&(OFF(id)||{}).nation===n)),s,'war');else hmNewsTo([a.nation,b.nation,R(t.rid).owner],[...t.ids,t.ga,t.gb],s,true);if(typeof slAdd==='function')slAdd('dip',s.replace(/^🗡 /,''));htFlush();
  if(HG.month||MPX.pass)return;if(typeof actSfx==='function')actSfx(won?'win':'fail');refreshAll();const M=[g.id,t.b,f.id,t.a].map(hgSeat);if(M.includes(hgMy())&&!hgBusy())modal(`<h2>🗡 호위무사의 칼</h2><div class="hm-ans">${vs}</div><p>${esc(s.replace(/^🗡 /,''))}</p><div class="modal-btns"><button class="primary" onclick="closeModal()">확인</button></div>`);}
// 달이 바뀌는 사이에 벌어진 일은 보고를 다 본 뒤에 묻는다
{const _ar=afterReport;afterReport=function(){const r=_ar.apply(this,arguments);if(G&&G.hgAsk){const t=G.hgAsk;G.hgAsk=null;Promise.resolve(r).then(()=>{let k=0;const f=()=>{if(!G||k++>240)return;if(hgBusy()||!hmNow())return setTimeout(f,500);hgAvengeRun(t).catch(e=>console.error(e));};setTimeout(f,600);});}return r;};}

// ---------- 다른 사람에게 묻는 글 ----------
if(typeof MPD_ICON!=='undefined'){MPD_ICON.hgq='⚔';MPD_ICON.hgf='🛡';MPD_ICON.hgv='🗡';const _at=mpAskText;mpAskText=function(d){if(!['hgq','hgf','hgv'].includes(d.k))return _at.apply(this,arguments);const a=d.a||{},me=meOf(),bad={n:'회맹',t:'알 수 없는 글',h:'',no:'받을 수 없음'};
  if(d.k==='hgq'){const o=mpMeOff(d.from),f=OFF(+a.f),g=hgFit(hgOf(me))?hgOf(me):null;if(!o||!f)return bad;return {n:'일기토',t:'칼로 가리자고 합니다',y1:'⚔ 직접 나선다',n0:'사양한다',no:hgFit(me)?'':'몸이 성하지 않음',x:g?`<button class="${hgFit(me)?'':'primary'}" data-v="2">🛡 ${esc(g.name)}에게 맡긴다 (무력 ${ST(g,'war')})</button>`:'',late:'이달이 끝날 때까지 답하지 않으면 사양한 것이 됩니다.',lg:v=>`⚔ ${o.nation} 왕의 일기토를 ${v?'받아들였다':'사양했다'}.`,h:`<b>${esc(o.nation)} 왕 ${esc(o.name)}</b>이(가) 회맹 자리에서 일기토를 청했습니다. `.replace('</b>이(가)','</b>'+cJo(o.name,'이','가').slice(o.name.length))+`${f===o?'그 왕이 몸소':`호위무사 <b>${esc(f.name)}</b>${cJo(f.name,'이','가').slice(f.name.length)} 대신`} 나섭니다. 상대 무력 ${ST(f,'war')} · 내 무력 ${ST(me,'war')}. 행동력은 들지 않습니다.`};}
  if(d.k==='hgf'){const l=OFF(+a.l),f=OFF(+a.f);if(!l||!f)return bad;return {n:'호위',t:'주군이 칼을 맞대게 되었습니다',y1:'🛡 대신 나선다',n0:'나서지 않는다',no:hgFit(me)?'':'몸이 성하지 않음',late:'답하지 않으면 주군이 몸소 싸웁니다.',lg:v=>`🛡 회맹 자리에서 주군을 ${v?'대신해 나섰다':'대신하지 않았다'}.`,h:`${esc(cJo(l.name,'을','를'))} 대신해 <b>${esc(f.name)}</b>${cJo(f.name,'과','와').slice(f.name.length)} 겨루시겠습니까? 상대 무력 ${ST(f,'war')} · 내 무력 ${ST(me,'war')}. 이기면 공적과 명성을 얻습니다.`};}
  const g=OFF(+a.gb),A=OFF(+a.a),b=OFF(+a.b);if(!g||!A||!b)return bad;const f=hgFoe(a),own=!!a.own;return {n:'복수',t:own?'주군의 원수가 눈앞에 있습니다':'호위무사가 칼을 뽑았습니다',y1:own?'🗡 처단하러 간다':'⚔ 직접 맡아 싸운다',n0:own?'참는다':'말린다',x:own?'':'<button data-v="2">맡기고 결과만</button>',no:'',late:'답하지 않으면 칼을 거둔 것이 됩니다.',lg:v=>`🗡 호위무사의 칼을 ${v?'막지 않았다':'거두게 했다'}.`.replace(/^🗡 호위무사의 칼을 (막지 않았다|거두게 했다)/,own?(v?'🗡 주군의 원수를 치러 나섰다':'🗡 칼자루를 쥐었다가 참았다'):'🗡 호위무사의 칼을 $1'),h:`${hgCause(a)} ${f===A?'':`그쪽 호위무사 <b>${esc(f.name)}</b>${cJo(f.name,'이','가').slice(f.name.length)} 앞을 막아섰습니다. `}상대 무력 ${ST(f,'war')} · ${own?'내':esc(g.name)+'의'} 무력 ${ST(g,'war')}. 지면 크게 다칩니다.`};};}

// ---------- 화면 ----------
const hgDoorHTML=m=>{const L=hmIn(m).map(hgOf).filter(Boolean),r=R(m.rid);return L.length?`<h4>🛡 문 앞의 호위무사</h4><div class="olist stay-l">${L.map(o=>o.id===G.me?`<div class="orow">${portraitHTML(o,38)}<div><b>${esc(o.name)}</b> <span class="tag gold">나</span><div class="muted">${esc(gdLord(o).name)}의 호위무사</div></div></div>`:hmRow(o,r)).join('')}</div>`:'';};
{const _hh=hmHallHTML;hmHallHTML=function(m){const me=hmMe(),h=_hh.apply(this,arguments);if(hgMeet(me)!==m)return h.replace(/<\/div>$/,hgDoorHTML(m)+'</div>');const l=gdLord(me);return `<div class="cmd hm-hall"><h4>🛡 문 앞을 지킨다</h4><p>안에서는 왕 ${hmIn(m).length}명이 잔을 나누고, 나는 문 앞에서 ${esc(cJo(l.name,'을','를'))} 지킵니다. 일기토가 벌어지면 대신 나설지 묻고, 주군의 잔에서 사약이 드러나면 범인을 치러 갈 수 있습니다.</p><div class="hm-row">${hmIn(m).map(o=>`<span>${portraitHTML(o,52)}<b>${esc(o.name)}</b><small style="color:${natCol(o.nation)}">${esc(nationName(o.nation))}${o===l?' · 주군':''}</small></span>`).join('')}</div>${hgDoorHTML(m)}</div>`;};}
const hgWay=()=>{const me=hmMe(),h=hgHm(me);return h?{h,l:OFF(me.hgd.k)}:null;};
{const _sw=stuckWhy;stuckWhy=function(o){const x=o||meOf(),h=x&&x.status==='active'&&hgHm(x),l=h&&OFF(x.hgd.k);return h?h.step==='in'?`🛡 ${cJo(l.name,'을','를')} 모시고 회맹이 열린 ${R(h.rid).displayName}에 와 있습니다`:`🛡 ${cJo(l.name,'을','를')} 모시고 회맹에${h.step==='back'?'서 돌아오는':' 가는'} 중입니다 (${hmWhen(h.eta)} 도착)`:_sw.apply(this,arguments);};}
{const _or=onRoad;onRoad=()=>{const w=hgWay();return w&&w.h.step==='in'?false:_or();};}
{const _eh=escHome;escHome=function(){const w=hgWay();if(w&&w.h.step==='in')return hmTown();return _eh.apply(this,arguments);};}
{const _rs=renderSide;renderSide=function(){const r=_rs.apply(this,arguments),s=$('side'),me=G&&!G.over&&hmMe(),w=s&&me&&hgWay(),m=me&&hgMeet(me);if(w&&w.h.step!=='in')s.insertAdjacentHTML('afterbegin',`<div class="card trip-card"><h3>🛡 주군을 모시고 가는 길</h3><span class="small">${esc(R(w.h.step==='back'?w.h.rid:w.h.home).displayName)} → <b>${esc(R(w.h.step==='back'?w.h.home:w.h.rid).displayName)}</b> · ${hmWhen(w.h.eta)} 도착</span></div>`);
  else if(m&&m.st==='open')s.insertAdjacentHTML('afterbegin',`<div class="card trip-card"><h3>🛡 회맹의 문 앞 — ${esc(R(m.rid).displayName)}</h3><div class="orow" style="justify-content:space-between"><span class="small">${hmIn(m).map(o=>esc(o.name)).join(' · ')}</span><button class="small primary" onclick="closeModal();hmTown('office')">🏯 문 앞으로</button></div></div>`);return r;};}
