/* ============================================================================
   함께 하기 ⑤-4 등용 부탁
   - 「등용」에서 다른 사람이 맡은 인물을 고르면 내가 대신 움직이지 않고 그 사람에게 묻는다
     (무예로 겨루는 인물은 일기토, 말로 따르는 인물은 설득). 승낙하면 그 사람의 컴퓨터에서 그 사람이 직접 하고,
     행동력도 그 사람의 것을 쓴다. 결과는 부탁한 사람에게 알린다. 거절하거나 달이 바뀌면 아무 일도 없다
   ============================================================================ */
MPD_ICON.rask='🤝';
// 부탁받은 쪽(또는 부탁하기 전)에서 지금 할 수 있는지
function raskWhy(p,o){if(!p)return '그 인물이 이미 떠났거나 다른 곳에 있습니다';if(!o||o.status!=='active')return '지금은 나설 수 없습니다';if(o.marching||o.travel||o.location!==p.location)return '같은 고을에 있지 않습니다';if(o.injured>0)return '다쳐 있습니다';if((o.ap||0)<=0)return '이번 달 행동력이 없습니다';if((needsDuel(p)?p.duelT:p.tryT)===G.turn)return needsDuel(p)?'이번 달에는 이미 겨루었습니다':'이번 달에는 이미 찾아갔습니다';return '';}
const raskOut=rid=>[...MPD.out.values()].some(d=>d.k==='rask'&&d.a.r===rid&&!d.res);
function raskSend(i,id){const p=roninById(id),o=mpMeOff(i);if(!p||!o)return '만날 수 없습니다';if(raskOut(id)||mpWaiting(i,'rask'))return '이미 부탁했습니다. 답을 기다리는 중입니다';const e=raskWhy(p,o);if(e)return `${o.name}: ${e}`;const du=needsDuel(p),nm=p.name,w=du?'일기토':'설득';
  mpDeal(i,'rask',{r:id,du:du?1:0},v=>{mpTell(v?`🤝 ${cJo(o.name,'이','가')} ${nm} ${w} 부탁을 승낙했다. 결과를 기다린다.`:`🤝 ${cJo(o.name,'이','가')} ${nm} ${w} 부탁을 거절했다.`,!!v);if(UI.screen==='region')renderPlace();});
  return `📨 ${o.name}(${mpNickOf(i)}) 님에게 ${nm} ${w}${du?'를':'을'} 부탁했습니다. 승낙하면 그 사람이 직접 나섭니다`;}
{const _ds=duelStart;duelStart=function(id,champId){const i=champId!==G.me?mpFoeMe(champId):-1;if(i<0)return _ds.apply(this,arguments);toast(raskSend(i,id),4000);if(UI.screen==='region')renderPlace();return Promise.resolve();};}
{const _rt=recruitTry;recruitTry=function(id,offId){const i=offId!==G.me?mpFoeMe(offId):-1;if(i<0)return _rt.apply(this,arguments);return {ok:false,wait:true,msg:raskSend(i,id)};};}
// ---------- 부탁받은 쪽 ----------
{const _at=mpAskText;mpAskText=function(d){if(d.k!=='rask')return _at.apply(this,arguments);const o=mpMeOff(d.from),me=meOf(),p=roninById(+d.a.r),st=(p||{}).stats||{},du=!!p&&needsDuel(p),w=du?'일기토':'설득';
  return {n:'등용 부탁',t:du?'일기토로 등용해 달라고 부탁합니다':'인재를 설득해 달라고 부탁합니다',h:p?`<b>${esc(o?o.name:'상대')}</b> 님이 ${esc((R(p.location)||{}).displayName||'')}의 <b>${esc(p.name)}</b>(${esc(p.role)} · 무력 ${st.war||60})을(를) ${du?'일기토로 꺾어':'찾아가 설득해'} 달라고 합니다.<br>${du?`내 무력 <b>${ST(me,'war')}</b> 대 <b>${st.war||60}</b>. 이기면 우리 편이 되고, 지면 내가 가볍게 다칩니다. 승낙하면 <b>내가 직접</b> 겨룹니다.`:`내가 나서면 따를 가능성 <b>${Math.round(recruitChance(p,me)*100)}%</b>.`} <span class="muted">(내 행동력 1)</span>`:'그 인물이 이미 떠났습니다.',
    y1:du?'⚔ 승낙한다':'🤝 승낙한다',n0:'거절한다',no:raskWhy(p,me),lg:v=>`🤝 ${o?o.name:'상대'}의 ${p?p.name+' ':''}${w} 부탁을 ${v?'승낙했다':'거절했다'}.`};};}
MPD_ACT.rask=(d,v)=>{if(!v)return;const f=MPD.later;MPD.later=()=>{if(f){f();MPD.later=()=>raskRun(d);}else raskRun(d);};};
async function raskRun(d){const from=d.from,me=meOf(),id=+d.a.r,p=roninById(id),e=raskWhy(p,me);if(e){toast(e,3500);return mpNote(from,`🤝 ${cJo(me.name,'이','가')} 나섰으나 일이 이루어지지 않았다: ${e}`);}
  let again=false;if(MPI.waitR){mpCancelReady();again=true;toast('부탁받은 일을 하는 동안 잠시 멈춥니다. 끝나면 다시 상대를 기다립니다',3000);}
  const nm=p.name;let m='';if(needsDuel(p)){await duelStart(id,me.id,{asked:true});if(!MP.on)return;const won=!roninById(id);m=p.duelT!==G.turn?`🤝 ${cJo(me.name,'이','가')} 마음을 바꾸어 ${cJo(nm,'과','와')} 겨루지 않았다.`:won?`⚔ ${cJo(me.name,'이','가')} 일기토에서 ${cJo(nm,'을','를')} 꺾어 우리 편으로 맞았다!`:`⚔ ${cJo(me.name,'이','가')} ${nm}에게 졌다 (가벼운 부상). 다음 달에 다시 겨룰 수 있다.`;}
  else{const r=recruitTry(id,me.id);toast(r.msg,4000);if(r.ok)logMsg(r.msg,r.joined?'big':'');m=`🤝 ${me.name}: ${r.msg}`;refreshAll();if(UI.screen==='region')renderPlace();}
  mpFlush();mpNote(from,m,/우리 편으로/.test(m));if(again)setTimeout(()=>{if(mpAct()&&!MPI.waitR&&!B&&$('modal').hidden)endTurnFlow(true);},900);}
// 고르는 칸에 다른 사람이 맡은 인물을 알리고, 고르면 단추가 「부탁」으로 바뀐다
{const _rb=recruitBind;recruitBind=function(pp){const r=_rb.apply(this,arguments);if(!pp||!MP.on)return r;pp.querySelectorAll('[data-rsel]').forEach(s=>{const id=+s.dataset.rsel,b=pp.querySelector(`[data-rgo="${id}"]`),p=roninById(id);if(!b||!p)return;for(const x of s.options){const i=mpFoeMe(+x.value);if(i>=0)x.textContent=`👤 ${mpNickOf(i)} · ${x.textContent}`;}
  const h=b.innerHTML,ds=b.disabled,done=(needsDuel(p)?p.duelT:p.tryT)===G.turn,re=()=>{const i=mpFoeMe(+s.value),w=raskOut(id);b.innerHTML=w?'답을 기다리는 중…':i>=0?(needsDuel(p)?'⚔ 일기토 부탁하기':'🤝 설득 부탁하기'):h;b.disabled=w||(i>=0?done:ds);b.title=i>=0?'다른 사람이 맡은 인물입니다. 승낙하면 그 사람이 직접 나서고, 그 사람의 행동력을 씁니다':'';};s.addEventListener('change',re);re();});return r;};}

/* ============================================================================
   남이 맡은 인물이 나설 일 (aplay)
   - 일기토 대회·나라 대항 겨루기에서 다른 사람이 맡은 인물의 차례가 되면 그 사람에게 묻고, 직접 하겠다면 그 사람의 화면에서 한다
     묻기(deal aplay) → 승낙 → {t:'apl',op:'go'} → 그쪽에서 겨룬 뒤 {t:'apl',op:'r',r:결과}. 답이 없거나 끊기면 무력대로 셈한다
   - 두 사람 모두 직접 하겠다면 일기토(mptalk.js sparRun)로 맞붙는다
   - 원군·동맹 원군·포로 등용·혼인 주선·왕위 계승·공사 감독·배움터 스승도 그 사람이 받아들여야 이루어진다
   ============================================================================ */
const aplFar=o=>!!o&&MPX.on&&o.id!==G.me&&isMeAny(o.id);// 다른 사람이 맡은 인물인가
const aplTag=o=>{const i=mpFoeMe(o.id);return (i>=0?`👤 ${esc(mpNickOf(i))} · `:'')+esc(o.name);};
MPD_ICON.aplay='🎯';MPD_ICON.assent='🤝';
const APL=new Map(),APL_END=new Set();let APL_NG=null;
const mpLater=f=>{const g=MPD.later;MPD.later=g?()=>{g();MPD.later=f;}:f;};
function aplBox(t){modal(`<h2>🎯 답을 기다리는 중</h2><p>${t}</p><div class="modal-btns"><button onclick="aplSkip()">기다리지 않고 맡긴다</button></div>`);}
function aplSkip(){for(const f of [...APL_END])f(null);}
function aplWait(i,sec,start){return new Promise(res=>{const t0=Date.now();let done=false;const end=v=>{if(done)return;done=true;clearInterval(iv);APL_END.delete(end);res(v);},iv=setInterval(()=>{if(!MP.on||!mpAct()||mpSeat(i).gone||Date.now()-t0>sec*1000)end(null);},300);APL_END.add(end);start(end);});}
async function aplAsk(i,a,sec=75){let d;const v=await aplWait(i,sec,end=>{d=mpDeal(i,'aplay',a,v=>end(v));});if(v==null){MPD.out.delete(d.id);if(MP.on)mpTo(i,{t:'apl',op:'x',id:d.id});}return {v:v||0,late:v==null,id:d.id};}
async function aplRes(i,id){const r=await aplWait(i,420,end=>APL.set(id,{i,end}));APL.delete(id);return r;}
// ---------- 부탁받은 쪽 ----------
const aplHold=async f=>{let again=false;if(MPI.waitR){mpCancelReady();again=true;toast('겨루는 동안 잠시 멈춥니다. 끝나면 다시 상대를 기다립니다',3000);}try{return await f();}finally{if(again)setTimeout(()=>{if(mpAct()&&!MPI.waitR&&!B&&$('modal').hidden)endTurnFlow(true);},900);}};
const aplFoe=o=>({name:o.name,role:o.role==='왕'?'장군':o.role,stats:{...o.stats,war:ST(o,'war')},sprite:o.sprite});
const APL_IN=new Map();// 승낙하고 차례를 기다리는 겨루기
MPD_ACT.aplay=(d,v)=>{if(v)APL_IN.set(d.id,d);};
async function aplGo(d,m){const me=meOf(),foe=OFF(+d.a.foe),out=r=>mpTo(d.from,{t:'apl',op:'r',id:d.id,r});if(!me||!foe||B||me.status!=='active')return out(null);
  await aplHold(async()=>{let r=null;try{if(m.spar!=null){const x=await sparRun(+m.spar,!!m.host,true);r=x?{w:x.won?1:0}:null;}
    else if(d.a.g==='ng')r={s:await ngPlayAll(NG_G[d.a.ng]?d.a.ng:'bow',me,foe,G.player,String(d.a.fn||''),null)};
    else{const x=await soloDuel(R(me.location)||capOf(G.player),me,aplFoe(foe));r=x?{w:x.won?1:0}:null;}}catch(e){console.error(e);}
    if(!MP.on)return;if(!$('modal').hidden&&d.a.g==='ng')closeModal();out(r);toast(r?'겨루기 결과를 전했습니다':'겨루기를 마치지 못해 무력대로 셈합니다',3000);});}
{const _mg=mpGot;mpGot=function(m,from){if(m&&m.t==='apl'){if(!G)return;const id=String(m.id);
    if(m.op==='x'){APL_IN.delete(id);MPD.in=MPD.in.filter(x=>x.id!==id);if(MPD.view&&MPD.view.id===id)mpPopNext();return;}
    if(m.op==='go'){const d=APL_IN.get(id);if(!d||d.from!==from)return;APL_IN.delete(id);mpLater(()=>aplGo(d,m));return;}
    if(m.op==='r'){const w=APL.get(id);if(w&&w.i===from)w.end(m.r&&typeof m.r==='object'?m.r:null);return;}return;}
    return _mg.apply(this,arguments);};
  const _me=mpMonthEnd;mpMonthEnd=function(){APL_IN.clear();APL_NG=null;return _me.apply(this,arguments);};const _mc=mpClose;mpClose=function(){APL_IN.clear();APL_NG=null;return _mc.apply(this,arguments);};}

// ---------- 일기토 대회 ----------
// 부른 사람 가운데 다른 사람이 맡은 인물에게 나올지 묻는다 → 나오는 사람들
async function tourAsk(ids,rid){const F=ids.filter(id=>mpFoeMe(id)>=0);if(!F.length)return ids;aplBox(`${F.map(id=>esc(OFF(id).name)).join(', ')} 님에게 일기토 대회에 나올지 물었습니다.`);const no=[];
  const end=Promise.all(F.map(id=>aplAsk(mpFoeMe(id),{g:'tour',rid})));const A=await end;F.forEach((id,k)=>{if(!A[k].v)no.push(id);});if(!mpAct())return null;if(no.length)logMsg(`🏆 ${no.map(id=>OFF(id).name).join('·')}: 대회에 나오지 않는다고 답했다.`,'event');return ids.filter(id=>!no.includes(id));}
async function tourFar(T,a,b,mode){const sa=mpFoeMe(a),sb=mpFoeMe(b),mine=a===G.me||b===G.me,L=[[a,b,sa],[b,a,sb]].filter(x=>x[2]>=0);aplBox(`${L.map(x=>esc(OFF(x[0]).name)).join(', ')} 님에게 직접 겨룰지 물었습니다. (${esc(OFF(a).name)} 대 ${esc(OFF(b).name)})`);
  const Q=await Promise.all(L.map(x=>aplAsk(x[2],{g:'duel',foe:x[1]}))),D=L.map((x,k)=>({me:x[0],foe:x[1],i:x[2],id:Q[k].id,v:Q[k].v})).filter(x=>x.v);if(!D.length||!mpAct())return null;const self=mine&&mode==='self',done=(id,w)=>({win:w?id:id===a?b:a,note:'직접 겨룸'});
  if(self){const d=D[0];mpTo(d.i,{t:'apl',op:'go',id:d.id,spar:MP.my,host:0});closeModal();const x=await sparRun(d.i,true,true);return x?done(G.me,x.won):null;}
  aplBox(`${D.map(d=>esc(OFF(d.me).name)).join(' 님과 ')} 님이 겨루고 있습니다.`);const d=D[0];if(D.length>1){const e=D[1];mpTo(e.i,{t:'apl',op:'go',id:e.id,spar:d.i,host:0});mpTo(d.i,{t:'apl',op:'go',id:d.id,spar:e.i,host:1});}else mpTo(d.i,{t:'apl',op:'go',id:d.id});
  const r=await aplRes(d.i,d.id);return r&&(r.w===0||r.w===1)?done(d.me,r.w):null;}
{const _tp=tourneyPlay;tourneyPlay=async function(mode){const T=UI.tour;if(!T||T.done||T.wait)return;const a=T.round[T.mi*2],b=T.round[T.mi*2+1];
    if(a!=null&&b!=null&&(mpFoeMe(a)>=0||mpFoeMe(b)>=0)){T.wait=true;try{T.far=await tourFar(T,a,b,mode);}catch(e){console.error(e);}T.wait=false;if(UI.tour!==T)return;}
    return _tp.apply(this,arguments);};
  const _tf=tourneyFinish;tourneyFinish=function(){const T=UI.tour,r=_tf.apply(this,arguments);if(mpAct())for(const id of T.all){const i=mpFoeMe(id);if(i>=0)mpNote(i,`🏆 ${R(T.rid).displayName} 일기토 대회 — ${String(T.result||'').replace(/<br>.*/,'').replace(/<[^>]+>/g,'')}`,true);}return r;};}

// ---------- 나라 대항 겨루기: 우리 쪽에서 나설 사람 ----------
{const _go=ngGo;ngGo=async function(X){const i=mpFoeMe(X.oa);if(i<0)return _go.apply(this,arguments);const o=OFF(X.oa);aplBox(`${esc(o.name)} 님에게 ${esc(X.B)}와의 겨루기에 나설지 물었습니다.`);const q=await aplAsk(i,{g:'ng',ng:X.g,foe:X.ob,fn:X.B});closeModal();
    if(q.v&&mpAct()){mpTo(i,{t:'apl',op:'go',id:q.id});APL_NG={i,id:q.id,o:X.oa};}
    else{const s=ngBest(X.A,30).find(x=>!aplFar(x))||meOf();X.oa=s.id;mpTell(`🏇 ${cJo(o.name,'이','가')} ${q.late?'답이 없어':'사양하여'} ${cJo(s.name,'이','가')} 대신 나선다.`);}
    return _go.apply(this,arguments);};
  const _pa=ngPlayAll;ngPlayAll=async function(g,O,F,n,fn,box){const w=APL_NG;if(!w||!O||w.o!==O.id)return _pa.apply(this,arguments);APL_NG=null;aplBox(`${esc(O.name)} 님이 ${esc(fn)}의 ${esc(F.name)}과(와) 겨루고 있습니다.`);const r=await aplRes(w.i,w.id);closeModal();const L=ngList(g),s=[],S=r&&Array.isArray(r.s)&&r.s.length===L.length?r.s.map(Number):[];
    for(let k=0;k<L.length;k++){s.push(Number.isFinite(S[k])?clampN(S[k],0,100):ngSim[L[k]](ngWar(O),ngWar(F)));if(box)await box(L[k],s);}return s;};
  const _nc=ngChallenge;ngChallenge=function(t,g,sk,oid){if(mpFoeMe(oid)>=0&&mpFoeKing(t)>=0)return toast('다른 사람이 맡은 나라와 겨룰 때는 내 인물이나 우리 신하가 나서야 합니다',4000);return _nc.apply(this,arguments);};}

// ---------- 받아들여야 이루어지는 일 (assent) ----------
// a.w: aid 원군 · ally 동맹 원군 · capt 포로 등용 · mm 혼인 주선 · crown 왕위 · post 직분
function assent(i,a,on){if([...MPD.out.values()].some(d=>d.to===i&&d.k==='assent'&&d.a.w===a.w&&!d.res))return '이미 물었습니다. 답을 기다리는 중입니다';mpDeal(i,'assent',a,v=>{on(v);refreshAll();});return '';}
const asWait=(nm,t)=>({ok:false,wait:true,msg:`📨 ${nm}에게 ${t}. 답을 기다립니다`});
// 원군: 그 고을을 다스리는 사람(태수, 없으면 와 있는 왕)이 정한다. 스스로 이끌 수도 있다
let AID_ME=null;
const aidWho=src=>{const r=R(src),g=r&&r.governor?OFF(r.governor):null,o=g&&g.location===src&&g.status==='active'?g:kingOf(r.owner);return o&&aplFar(o)&&o.location===src&&o.status==='active'&&!o.travel&&!o.marching?o:null;};
{const _ap=aidPlan;aidPlan=function(src){const p=_ap.apply(this,arguments),o=AID_ME&&OFF(AID_ME);if(o&&o.location===src)p.offs=[o.id,...p.offs.filter(id=>id!==o.id)].slice(0,2);return p;};
  const _ra=requestAid;requestAid=function(src,to,meId,order){const o=aidWho(src),i=o?mpFoeMe(o.id):-1;if(i<0)return _ra.apply(this,arguments);const N=G.nations[G.player];if(!order&&usesAP(G.player)&&N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};
    const e=assent(i,{w:'aid',src,to,n:troopsSum(_ap(src).tr)},v=>{if(!v)return mpTell(`🛡 ${cJo(o.name,'이','가')} 원군을 보내지 않겠다고 했다.`);AID_ME=v===2?o.id:null;let r;try{r=_ra(src,to,meId,true);}finally{AID_ME=null;}mpTell('🛡 '+r.msg,!!r.ok);mpNote(i,'🛡 '+r.msg,!!r.ok);});if(e)return {ok:false,msg:e};if(!order&&usesAP(G.player))N.ap--;return asWait(o.name,`${R(to).displayName}으로 갈 원군을 청했습니다`);};}
// 동맹국의 왕이 사람이면 그 사람이 정한다
function allyFar(ally,to,gift,run){const i=mpFoeKing(ally);if(i<0)return null;const N=G.nations[G.player];if(N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};const e=assent(i,{w:'ally',to,gift},v=>{N.ap++;if(!v){N.ap--;return mpTell(`🤝 ${cJo(ally,'이','가')} 원군을 거절했다.`);}const r=moOver(()=>allyOdds,f=>allyOdds=f,run);if(!r.ok){if(N.ap>0)N.ap--;mpTell(r.msg);}else toast(r.msg,4500);mpNote(i,r.msg,!!r.ok);});if(e)return {ok:false,msg:e};N.ap--;return asWait(ally,'원군을 청했습니다');}
{const _a=requestAllyAid;requestAllyAid=function(m,ally,gift){return allyFar(ally,m.to,gift||0,()=>{const q=G.marches.includes(m)?m:G.marches.find(x=>x.nation===m.nation&&x.from===m.from&&x.to===m.to);return q?_a(q,ally,gift):{ok:false,msg:'그사이 군대가 자리를 떠나 원군이 합류하지 못했다'};})||_a.apply(this,arguments);};
  const _d=requestAllyDef;requestAllyDef=function(rid,ally,foe,gift){return allyFar(ally,rid,gift||0,()=>_d(rid,ally,foe,gift))||_d.apply(this,arguments);};}
// 사로잡힌 사람에게 등용을 권한다
{const _ca=captiveAct;captiveAct=function(o,act,by){const i=act==='hire'&&o&&o.status==='captive'?mpFoeMe(o.id):-1;if(i<0)return _ca.apply(this,arguments);by=by||G.player;const e=assent(i,{w:'capt',by},v=>{if(!v)mpTell(`⛓ ${cJo(o.name,'이','가')} 우리의 권유를 물리쳤다.`);else mpTell(`⛓ ${cJo(o.name,'이','가')} 권유를 받아들였다.`,true);});return e||`${o.name}에게 우리를 섬기라고 권했다. 답을 기다린다.`;};}
// 혼인 주선: 당사자에게 묻는다
{const _mm=matchmake;matchmake=function(aid,bid){const a=OFF(aid),b=bid?OFF(bid):null,L=[a,b].filter(o=>o&&mpFoeMe(o.id)>=0);if(!L.length)return _mm.apply(this,arguments);const N=G.nations[G.player];if(a.spouse||b&&(b.spouse||b===a||isF(a)===isF(b)||kinOf(a).includes(b)))return {ok:false,msg:'혼인할 수 없는 사람입니다'};if(usesAP(G.player)&&N.ap<apOf('matchmake'))return {ok:false,msg:'행동력이 부족합니다'};
    const step=()=>{const o=L.shift();if(!o){const all=[a,b].every(x=>!x||mpFoeMe(x.id)>=0),run=()=>_mm(aid,bid),r=all?moOver(()=>matchmakeOdds,f=>matchmakeOdds=f,run):run();mpTell(r.msg,!!r.ok);for(const x of [a,b])if(x&&mpFoeMe(x.id)>=0)mpNote(mpFoeMe(x.id),r.msg,!!r.ok);return '';}
      const t=o===a?b:a;return assent(mpFoeMe(o.id),{w:'mm',o:t?t.id:0},v=>{if(!v)return mpTell(`💞 ${cJo(o.name,'이','가')} 혼담을 사양했다.`);step();});};const nm=L[0].name,e=step();return e?{ok:false,msg:e}:asWait(nm,'혼인할 뜻이 있는지 물었습니다');};}
// 왕위를 물려받을지
{const _ab=abdicate;abdicate=async function(key){const x=ftNode(key),i=x&&x.o?mpFoeMe(x.o.id):-1;if(i<0)return _ab.apply(this,arguments);const N=G.nations[G.player];if(usesAP(G.player)&&N.ap<apOf('crown'))return toast(`행동력이 ${apOf('crown')} 필요합니다`);const nm=x.o.name,e=assent(i,{w:'crown'},v=>{if(!v)return mpTell(`👑 ${cJo(nm,'이','가')} 왕위를 받지 않겠다고 했다.`);mpTell(`👑 ${cJo(nm,'이','가')} 왕위를 받들겠다고 했다.`,true);mpLater(()=>{if(isKing())_ab(key);});});toast(e||asWait(nm,'왕위를 이을 뜻을 물었습니다').msg,4000);};}
// 공사 감독·배움터 스승: 받아들이면 set(id)
function postAsk(w,id,set){const o=id?OFF(id):null,i=o?mpFoeMe(o.id):-1;if(i<0)return set(id||null);const t=w==='wk'?'공사 감독':'배움터의 스승',e=assent(i,{w:'post',p:w},v=>{if(!v)return mpTell(`🏗 ${cJo(o.name,'이','가')} ${t} 자리를 사양했다.`);set(id);mpTell(`🏗 ${cJo(o.name,'이','가')} ${cJo(t,'을','를')} 맡았다.`,true);});toast(e||asWait(o.name,`${cJo(t,'을','를')} 맡아 달라고 청했습니다`).msg,3500);}
// 수련은 그 사람이 스스로 한다
{const _tr=trainOff;trainOff=function(n,id){return mpFoeMe(id)>=0?{ok:false,msg:'다른 사람이 맡은 인물의 수련은 그 사람이 직접 합니다'}:_tr.apply(this,arguments);};}

MPD_ACT.assent=(d,v)=>{const a=d.a;if(a.w==='capt'){const me=meOf();if(!me||me.status!=='captive'||me.captor!==a.by)return;G.pendingCapture={kind:'hire',by:a.by};const m=meCaptiveResolve(v?'accept':'refuse');if(m)toast(m,5000);if(v){UI.region=null;enterStrategy();}refreshAll();mpFlush();}
  if(a.w==='crown'&&v)logMsg('👑 왕위를 받들겠다고 답했다.','event');};
{const _at=mpAskText;mpAskText=function(d){const a=d.a,me=meOf(),o=mpMeOff(d.from),nm=`<b>${esc(o?o.name:'상대')}</b>`;
  if(d.k==='aplay'){const f=OFF(+a.foe);if(a.g==='tour'){const r=R(+a.rid);return {n:'대회',t:'일기토 대회에 나와 달라고 합니다',h:`${nm} 님이 ${esc(r?r.displayName:'')}에서 일기토 대회를 엽니다. 나가면 내 차례마다 직접 겨룰지 묻습니다. 우승하면 이름이 크게 오릅니다.`,y1:'나간다',n0:'나가지 않는다',no:me.injured>0?'다쳐서 나갈 수 없음':'',lg:v=>`🏆 일기토 대회에 ${v?'나가기로 했다':'나가지 않기로 했다'}.`};}
    if(a.g==='ng'){const g=NG_G[a.ng]||NG_G.bow;return {n:'겨루기',t:'나라를 대표해 나서 달라고 합니다',h:`${nm} 님이 <b>${esc(String(a.fn||''))}</b>와의 <b>${g.ic} ${g.n}</b>에 나서 달라고 합니다. 상대는 <b>${esc(f?f.name:'')}</b> (무력 ${f?ngWar(f):'?'}). 승낙하면 <b>내가 직접</b> 합니다.`,y1:'🏇 나선다',n0:'사양한다',no:!f||me.injured>0?'나설 수 없음':'',lg:v=>`🏇 나라 대항 겨루기에 ${v?'나서기로 했다':'나서지 않았다'}.`};}
    return {n:'겨루기',t:'⚔ 내 차례입니다',h:`일기토 대회에서 <b>${esc(f?f.name:'')}</b> (무력 ${f?ST(f,'war'):'?'})과(와) 겨룹니다. 내 무력은 <b>${ST(me,'war')}</b>입니다. 상대도 사람이 맡은 인물이고 직접 겨루겠다고 하면 두 사람이 맞붙습니다.`,y1:'⚔ 직접 겨룬다',n0:'맡긴다',no:!f?'겨룰 수 없음':'',lg:v=>`⚔ 대회의 차례를 ${v?'직접 겨루기로 했다':'맡겼다'}.`};}
  if(d.k!=='assent')return _at.apply(this,arguments);
  if(a.w==='aid'){const s=R(+a.src),t=R(+a.to),p=s&&s.owner===G.player?aidPlan(s.id):null,n=p?Math.max(0,+a.n||0):0;return {n:'원군',t:'원군을 보내 달라고 합니다',h:`${nm} 님이 <b>${esc(t?t.displayName:'')}</b>${t?cJo(t.displayName,'으로','로').slice(t.displayName.length):''} 가는 군대를 도와 달라고 합니다. ${esc(s?s.displayName:'')}에서 약 <b>${fmt(n)}</b>명이 떠납니다.`,x:n>=100?'<button data-v="2">⚔ 내가 이끌고 간다</button>':'',y1:'장수들을 보낸다',n0:'보내지 않는다',no:n<100?'보낼 병력이 없음':!p.offs.length?'이끌 장수가 없음':'',lg:v=>`🛡 원군을 ${v===2?'직접 이끌고 가기로 했다':v?'보내기로 했다':'보내지 않았다'}.`};}
  if(a.w==='ally'){const t=R(+a.to),n=mpSeatVal(d.from,'player');return {n:'원군',t:'동맹국이 원군을 청해 왔습니다',h:`${esc(cJo(n,'이','가'))} <b>${esc(t?t.displayName:'')}</b> 싸움에 우리 병사를 보태 달라고 합니다.${+a.gift?` 예물로 금전 ${fmt(+a.gift)}을 보내겠다고 합니다.`:''} 싸움이 끝나면 살아남은 만큼 돌아옵니다.`,y1:'원군을 보낸다',n0:'거절한다',lg:v=>`🤝 ${n}의 원군 청을 ${v?'받아들였다':'거절했다'}.`};}
  if(a.w==='capt')return {n:'등용',t:`⛓ ${esc(String(a.by))}에서 섬기라고 권합니다`,h:`${nm} 님이 옥에 갇힌 나에게 <b>${esc(String(a.by))}</b>의 신하가 되라고 권합니다. 받아들이면 풀려나 그 나라 사람이 됩니다. 물리치면 계속 갇혀 지냅니다.`,y1:'받아들인다',n0:'물리친다',no:me.status!=='captive'||me.captor!==a.by?'이미 풀려났습니다':'',lg:v=>`⛓ ${a.by}의 권유를 ${v?'받아들였다':'물리쳤다'}.`};
  if(a.w==='mm'){const t=OFF(+a.o);return {n:'혼담',t:'💞 혼인을 주선하겠다고 합니다',h:`${nm} 님이 나와 <b>${t?esc(t.name):'어느 명문가 사람'}</b>의 혼인을 주선하려 합니다.${t?` 그 사람은 ${t.age}세이고 나와의 친밀은 ${Math.round(bondOf(me,t))}입니다.`:''}`,y1:'좋다고 한다',n0:'사양한다',no:me.spouse?'이미 혼인했습니다':'',lg:v=>`💞 혼담을 ${v?'받아들였다':'사양했다'}.`};}
  if(a.w==='crown')return {n:'왕위',t:'👑 왕위를 물려주려 합니다',h:`${nm} 님이 물러나고 나에게 <b>왕위</b>를 넘기려 합니다. 받아들이면 내가 왕이 됩니다.`,y1:'받든다',n0:'사양한다',lg:v=>`👑 왕위를 ${v?'받들기로 했다':'사양했다'}.`};
  return {n:'직분',t:a.p==='wk'?'🏗 공사 감독을 맡아 달라고 합니다':'📖 배움터의 스승이 되어 달라고 합니다',h:`${nm} 님의 부탁입니다. ${a.p==='wk'?`맡으면 내 정치(${ST(me,'pol')})만큼 공사가 빨라집니다.`:'맡으면 달마다 공적이 오르고, 배우고 나온 이들과 사제의 정이 생깁니다.'} 행동력은 들지 않습니다.`,y1:'맡는다',n0:'사양한다',lg:v=>`${a.p==='wk'?'🏗 공사 감독':'📖 배움터 스승'} 자리를 ${v?'맡았다':'사양했다'}.`};};}
