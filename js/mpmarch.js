/* ============================================================================
   함께 하기 ⑤-5 같은 나라의 유저끼리 함께 떠나고, 왕 유저에게 허락받기
   - 출정·원군 편성: 같은 고을에 있는 다른 유저의 인물도 고를 수 있다. 떠날 때 그 사람에게 묻고, 받아들인 사람만 함께 간다
     (함께 간 싸움은 mpbattle.js가 두 사람이 나누어 지휘하게 한다)
   - 왕이 유저면 출정·약탈·수송의 허락을 굴림으로 정하지 않고 그 사람에게 묻는다. 태수도 출정·약탈은 왕 유저의 허락을 받는다
     답을 기다리는 창은 접을 수 있고, 나중에 허락이 오면 같은 편성으로 다시 눌러 바로 떠난다 (G.cmdOk)
   - 태자 추천·정책 건의·인물 보내 달라는 청·포로 처분 건의·점령지 태수 자청도 왕 유저가 정한다
   - 다른 유저에게 하는 청혼, 유저가 낀 화해 술자리, 유저가 왕인 나라에 부르는 몸값도 그 사람이 정한다
   ============================================================================ */
const MM={on:false,yes:new Set(),q:[]};
// 왕을 다른 유저가 맡았고 지금 물어볼 수 있을 때만 그 왕
const mmKing=()=>{const k=moKing(),i=k?mpFoeMe(k.id):-1;return i>=0&&!mpSeat(i).gone?k:null;};
const mmFarKing=()=>{const k=G&&kingOf(G.player);return MPX.on&&k&&k.id!==G.me&&isMeAny(k.id)?k:null;};// 달 끝 계산 중에도 쓴다
const mmLuck=f=>{const r=Math.random;Math.random=()=>0;try{return f();}finally{Math.random=r;}};// 사람이 받아들인 일은 굴림에서 떨어지지 않는다
const mmFav=v=>{G.favor=clampN((G.favor==null?50:G.favor)+v,0,100);};

/* ---------- 기다리는 창: 아래의 편성 창은 그대로 둔다 ---------- */
function mmHold(h,btn,sec){let end;const el=document.createElement('div');el.id='mm-wait';el.innerHTML=`<div><h3>📨 답을 기다리는 중</h3><p>${h}</p><p class="small muted mm-s"></p><button>${btn}</button></div>`;document.body.appendChild(el);const t0=Date.now(),s=el.querySelector('.mm-s');
  const p=new Promise(r=>{end=v=>{clearInterval(iv);el.remove();r(v);};}),tick=()=>{if(!mpAct())return end(null);const n=Math.floor((Date.now()-t0)/1000);s.textContent=sec?`${Math.max(0,sec-n)}초 안에 답이 없으면 빼고 떠납니다`:`${n}초째 기다리는 중`;},iv=setInterval(tick,500);tick();el.querySelector('button').onclick=()=>end('fold');return {el,p,end};}

/* ---------- 출정·원군 편성에 다른 유저의 인물 ---------- */
const mmMate=(o,rid)=>aplFar(o)&&mpFoeMe(o.id)>=0&&!mpSeat(mpFoeMe(o.id)).gone&&o.status==='active'&&!o.travel&&!o.marching&&!(o.injured>0)&&(rid==null||o.location===rid);
{const _f=freeOfficers;freeOfficers=function(n,rid){const L=_f.apply(this,arguments);if(!MM.on||!mpAct()||n!==G.player)return L;const M=officersOf(n).filter(o=>!L.includes(o)&&mmMate(o,rid)),i=L.findIndex(o=>o.id===G.me)+1;return [...L.slice(0,i),...M,...L.slice(i)];/* 다른 유저는 내 이름 바로 다음에 */};}
function mmDress(){const box=$('modal-box');if(!box||!MP.on)return;for(const c of box.querySelectorAll('.check-list input[type=checkbox]')){const o=OFF(+c.value);if(!o||!aplFar(o))continue;const l=c.closest('label');l.classList.remove('ask-off');l.classList.add('mm-u');const t=l.querySelector('.ask-tag');if(t)t.remove();
    l.insertAdjacentHTML('beforeend',`<span class="mm-tag" title="다른 유저가 맡은 인물입니다. 떠날 때 함께 갈지 그 사람에게 묻습니다">👤 ${esc(mpNickOf(mpFoeMe(o.id)))} · 함께 가자고 청함</span>`);}}
const mmOpen=f=>function(){MM.on=true;try{return f.apply(this,arguments);}finally{MM.on=false;mmDress();}};
marchDialog=mmOpen(marchDialog);aidDialog=mmOpen(aidDialog);
{const _aj=askJoin;askJoin=function(ids){const F=(ids||[]).filter(i=>aplFar(OFF(i)));if(!F.length)return _aj.apply(this,arguments);const r=_aj(ids.filter(i=>!F.includes(i)));for(const i of F){if(MM.yes.has(i))r.ok.push(i);else r.no.push(OFF(i));}return r;};}
// 함께 갈 유저들에게 묻는다 → 받아들인 사람의 번호. 그만두었으면 null
async function mmCompany(kind,x,L){const nm=L.map(i=>`${esc(OFF(i).name)}(${esc(mpNickOf(mpFoeMe(i)))})`).join(' · '),W=mmHold(`<b>${nm}</b> 님에게 함께 떠나자고 청했습니다.`,'기다리지 않고 떠난다',75);W.p.then(v=>{if(v==='fold')aplSkip();});
  const A=await Promise.all(L.map(i=>aplAsk(mpFoeMe(i),{g:'march',k:kind,from:x.from,to:x.to,n:x.men||0,m:x.offs.length}).then(r=>({i,...r}))));W.end(1);if(!mpAct())return null;const ok=A.filter(a=>a.v&&mmMate(OFF(a.i),x.from)).map(a=>a.i),no=A.filter(a=>!ok.includes(a.i));
  if(no.length){const t=`${cJo(no.map(a=>OFF(a.i).name).join('·'),'은','는')} ${no.every(a=>a.late)?'답이 없어':'사양해'} 함께 가지 않는다.`;toast('👤 '+t,3500);logMsg('👤 '+t,'event');}return ok;}

/* ---------- 왕 유저의 허락 ---------- */
{const _cd=cmdDirect;cmdDirect=function(kind,x){if(kind!=='transfer'&&!isKing()&&!isWander()&&mmKing()&&canCommand(x.from)&&regentOf(G.player)!==meOf())return false;return _cd.apply(this,arguments);};}
{const _cs=cmdPetShow;cmdPetShow=function(el,btn,kind,x,label,off){const k=btn&&mmKing();if(!k||cmdDirect(kind,x)||cmdOkNow(kind,x)||cmdNo(kind)===G.turn)return _cs.apply(this,arguments);
  const i=mpFoeMe(k.id),w=mpWaiting(i,'assent')&&[...MPD.out.values()].some(d=>d.to===i&&d.k==='assent'&&d.a.w==='mok'&&!d.res);if(el){el.hidden=false;el.innerHTML=`<span class="pc-k">${portraitHTML(k,34)}</span><span><b>${esc(k.name)}</b>의 허락이 필요합니다 · 👤 <b>${esc(mpNickOf(i))}</b> 님이 직접 정합니다 <span class="muted">물리치면 행동력 1 · 신임 −${-PC_FAV[kind]}</span>${w?'<br><b style="color:#ffd36b">이미 아뢴 일이 있습니다. 답을 기다리는 중입니다</b>':''}</span>`;}
  btn.innerHTML='🙏 왕에게 허락을 청한다';btn.disabled=!!(off||w||G.nations[G.player].ap<1);};}
const mmWhat=(kind,x)=>`${R(x.to).displayName} ${PC_NAME[kind]}`;
function mmPermit(k,kind,x){const N=G.nations[G.player],t0=G.turn,what=mmWhat(kind,x),kin=(x.offs||[]).includes(k.id)?1:0;let W=null,open=true;
  const offs=(x.offs||[]).map(OFF).filter(Boolean).map(o=>o.name).join('·').slice(0,80);
  const ans=v=>{if(!MP.on||!G||G.turn!==t0)return;if(v){G.cmdOk={k:kind,from:x.from,to:x.to,men:x.men||0,val:cmdVal(x),offs:(x.offs||[]).filter(i=>i!==G.me).length,turn:G.turn,kin};mmFav(1);const m=`🙏 ${cJo(k.name,'이','가')} ${what}${cJo(what,'을','를').slice(what.length)} 허락했다.`;logMsg(m,'big');toast(open?m:m+' 편성을 다시 열어 떠날 수 있습니다',4500);}
    else{N.ap=Math.max(0,N.ap-1);(G.cmdAsk=G.cmdAsk||{})[kind]=G.turn;mmFav(PC_FAV[kind]);mpTell(`🙏 ${cJo(k.name,'이','가')} ${what}${cJo(what,'을','를').slice(what.length)} 허락하지 않았다 (행동력 −1 · 신임 −${-PC_FAV[kind]}).`);}
    if(open&&W)W.end(v?1:0);refreshAll();};
  const e=assent(mpFoeMe(k.id),{w:'mok',k:kind,from:x.from,to:x.to,n:x.men||0,l:x.left||0,f:Math.round(x.food||0),g:Math.round(x.gold||0),p:Math.round(x.pop||0),o:offs,kin},ans);if(e){toast(e);return Promise.resolve(0);}
  W=mmHold(`<b>${esc(k.name)}</b>(${esc(mpNickOf(mpFoeMe(k.id)))}) 님에게 ${esc(what)}의 허락을 청했습니다.`,'창을 접고 다른 일을 한다',0);
  return W.p.then(v=>{open=false;if(v==='fold')toast('답이 오면 알려 드립니다. 허락이 나면 편성을 다시 열어 바로 떠날 수 있습니다',4000);return v===1?1:0;});}
{const _go=cmdPetGo;cmdPetGo=async function(kind,x,run){if(!MP.on||!mpAct())return _go.apply(this,arguments);const k=mmKing(),go=$(kind==='march'?'m-go':kind==='raid'?'rd-go':'ad-go'),aid=kind==='transfer'&&!!go,tr=$('t-go');if($('mm-wait'))return false;
  const here=()=>{if((go||tr)&&!(go||tr).isConnected){toast('편성 창이 닫혀 떠나지 않았습니다. 다시 편성해 주세요',3500);return false;}return true;};let kin=false;
  if(k&&!cmdDirect(kind,x)&&!cmdOkNow(kind,x)&&cmdNo(kind)!==G.turn){const bad=cmdDry(kind,x);if(bad)return toast(bad,3500);if(await mmPermit(k,kind,x)!==1){const b=go||tr;if(b&&b.isConnected&&cmdNo(kind)===G.turn){b.disabled=true;b.textContent='이달에는 물리친 일입니다';}return false;}if(!here())return false;}
  if(k&&G.cmdOk&&G.cmdOk.kin&&cmdOkNow(kind,x))kin=true;
  const F=kind==='march'||aid?(x.offs||[]).filter(i=>aplFar(OFF(i))):[];if(!F.length)return _go.call(this,kind,x,run);
  return _go.call(this,kind,x,async say=>{const ask=F.filter(i=>!(kin&&k&&i===k.id)),ok=ask.length?await mmCompany(kind,x,ask):[];if(!ok||!here())return false;if(kin&&k&&F.includes(k.id)&&mmMate(k,x.from))ok.push(k.id);
    const box=$('modal-box');for(const c of box.querySelectorAll('.check-list input:checked'))if(F.includes(+c.value)&&!ok.includes(+c.value))c.checked=false;
    MM.yes=new Set(ok);const was=ok.map(i=>[OFF(i),OFF(i).busy]);for(const [o] of was)o.busy=false;let r=false;try{r=await run(say);}finally{MM.yes=new Set();if(!r)for(const [o,b] of was)o.busy=b;}
    if(r)for(const i of ok){const s=mpFoeMe(i);if(s>=0)mpNote(s,`⚔ ${cJo(meOf().name,'과','와')} 함께 ${R(x.from).displayName}에서 ${wRo(R(x.to).displayName)} 떠났다.`,true);}return r;});};}
// 원군: 이미 허락받은 사람은 「옮겨 가라는 명」으로 다시 묻지 않고 한 무리로 보낸다
{const _as=aidSend;aidSend=function(from,to,ids){if(!(ids||[]).some(i=>MM.yes.has(i)))return _as.apply(this,arguments);MO_PASS=true;try{return _as.apply(this,arguments);}finally{MO_PASS=false;}};}

/* ---------- 그 밖의 건의: 행동력을 따로 받지 않는 일. 달 끝에 생긴 일은 새 달에 묻는다 ---------- */
function mmPet(h,yes,no){if(!mmFarKing())return false;MM.q.push({h,yes,no,n:G.player});mmTick();return true;}
function mmTick(){if(!MM.q.length||!mpAct()||B)return;const q=MM.q[0];if(q.n!==G.player||isKing()){MM.q.shift();return;}const k=mmKing();if(!k){if(!mmFarKing())MM.q.shift();return;}const i=mpFoeMe(k.id);if(mpWaiting(i,'petn'))return;MM.q.shift();
  mpDeal(i,'petn',{h:q.h},v=>{const m=(v?q.yes:q.no)();mpTell(`🙏 ${m||(v?'청을 들어주었다.':cJo(k.name,'이','가')+' 청을 물리쳤다.')}`,!!v);refreshAll();});toast(`📨 ${k.name}에게 청을 올렸습니다 — ${q.h}`,3500);}
{const _dt=mpDealTick;mpDealTick=function(){const r=_dt.apply(this,arguments);try{mmTick();}catch(e){console.error(e);MM.q=[];}return r;};const _mc=mpClose;mpClose=function(){MM.q=[];MM.yes=new Set();const e=$('mm-wait');if(e)e.remove();return _mc.apply(this,arguments);};}
// 점령한 고을의 태수 자청
{const _ca=conquestApply;conquestApply=function(c,o){const k=o&&o.askGov&&!isKing()?mmFarKing():null;if(!k)return _ca.apply(this,arguments);const r=_ca.call(this,c,{...o,askGov:false}),rid=c.rid,nm=R(rid).displayName;if(meOf())meOf().govNo=0;if(!r.ok)return r;
  mmPet(`새로 얻은 ${nm}의 태수를 저에게 맡겨 주십시오`,()=>{const t=R(rid);if(!t||t.owner!==G.player)return `${cJo(nm,'은','는')} 이미 우리 땅이 아니다.`;for(const x of G.regions)if(x.id!==rid&&x.governor===G.me)x.governor=null;t.governor=G.me;mmFav(3);return `${cJo(k.name,'이','가')} 청을 받아들여 내가 ${nm} 태수가 되었다.`;},()=>{mmFav(-2);return `${cJo(k.name,'이','가')} ${nm} 태수 자청을 물리쳤다 (신임 −2).`;});
  return {...r,msg:(r.msg==='그대로 두었다'?'':r.msg+' · ')+`${k.name}에게 태수 자리를 청했다`};};}
// 포로 처분 건의
{const _cu=captiveUI;captiveUI=function(id,act,now){const o=OFF(id),k=o&&!isKing()&&act!=='ransom'&&(now||capHere(o))&&!capRight(o)?mmFarKing():null;if(!k)return _cu.apply(this,arguments);if(o.petT===G.turn)return '이미 왕에게 아뢰었습니다. 답을 기다리는 중입니다';o.petT=G.turn;const w={hire:'우리 사람으로 쓰십시오',free:'풀어 주십시오',kill:'처형하십시오'}[act]||'풀어 주십시오',by=G.player;
  mmPet(`포로 ${cJo(o.name,'을','를')} ${w}`,()=>{if(o.status!=='captive'||o.captor!==by)return `${cJo(o.name,'은','는')} 이미 옥에 없다.`;const m=captiveAct(o,act);G.captives=(G.captives||[]).filter(x=>OFF(x)&&OFF(x).status==='captive');return `${cJo(k.name,'이','가')} 건의를 받아들였다 — ${m}`;},()=>`${cJo(k.name,'이','가')} ${o.name}의 일은 두고 보자고 했다.`);return `${k.name}에게 ${o.name}의 처분을 아뢰었습니다`;};}
// 인물을 보내 달라는 청: 다른 유저의 인물은 왕이라도 마음대로 보낼 수 없으니 빼고 고른다
{const _mc=menCands;menCands=function(){const L=_mc.apply(this,arguments);return MPX.on?L.filter(o=>!isMeAny(o.id)):L;};}
{const _mg=menAskGo;menAskGo=function(kind,oid){const k=MO_PASS?null:mmKing(),r=k&&menAskWhere(),o=oid?OFF(oid):null;if(!k||!r||menWait()||!menCands(r).length||oid&&!menCands(r).includes(o))return _mg.apply(this,arguments);
  const res=moAsk(k,o?`${cJo(o.name,'을','를')} ${wRo(r.displayName)} 보내 주십시오`:`${r.displayName}에 일할 사람을 보내 주십시오`,()=>{G.menAsk=0;const x=mmLuck(()=>_mg(kind,oid));if(!x.ok)x.used=true;return x;},()=>{G.menAsk=G.turn+2;mmFav(-2);});if(res.wait)G.menAsk=G.turn+1;return res;};}

/* ---------- 유저에게 직접 묻는 일 ---------- */
// 청혼
{const _p=propose2;propose2=function(id){const o=OFF(id),i=o?mpFoeMe(id):-1;if(i<0||!propCands().includes(o)||propErr(o))return _p.apply(this,arguments);const N=G.nations[G.player];if(usesAP(G.player)&&N.ap<apOf('seekMate'))return {ok:false,msg:'행동력이 부족합니다'};if(o.spouse)return {ok:false,msg:'이미 혼인한 사람입니다'};
  const e=assent(i,{w:'wed'},v=>{if(!v){o.propT=G.turn+4;addBond(meOf(),o,-3);return mpTell(`💔 ${cJo(o.name,'이','가')} 청혼을 정중히 물리쳤다 (친밀 −3).`);}if(!propCands().includes(o))return mpTell('💍 그사이 형편이 바뀌어 혼인이 이루어지지 않았다.');const pe=propErr(o),r=pe?{ok:false,msg:pe}:mmLuck(()=>_p(id));mpTell(r.ok?r.msg:`💍 혼인이 이루어지지 않았다 — ${r.msg}`,!!r.ok);mpNote(i,r.ok?r.msg:`💍 혼인이 이루어지지 않았다 — ${r.msg}`,!!r.ok);});
  return e?{ok:false,msg:e}:asWait(o.name,'청혼했습니다');};}
// 화해 술자리: 낀 유저가 모두 좋다고 해야 화해한다
{const _r=reconcile;reconcile=function(aid,bid){const a=OFF(aid),b=OFF(bid),F=[a,b].filter(o=>o&&mpFoeMe(o.id)>=0);if(!F.length)return _r.apply(this,arguments);const N=G.nations[G.player];if(usesAP(G.player)&&N.ap<apOf('reconcile'))return {ok:false,msg:'행동력이 부족합니다'};
  const nm=F[0].name,step=()=>{const o=F.shift();if(!o){const r=mmLuck(()=>_r(aid,bid));mpTell(r.msg,!!r.ok);for(const q of [a,b]){const s=mpFoeMe(q.id);if(s>=0)mpNote(s,'🍶 '+r.msg);}return '';}const t=o===a?b:a;return assent(mpFoeMe(o.id),{w:'recon',o:t.id},v=>v?step():mpTell(`🍶 ${cJo(o.name,'이','가')} ${cJo(t.name,'과','와')} 화해할 뜻이 없다고 했다.`));},e=step();return e?{ok:false,msg:e}:asWait(nm,'화해할 뜻을 물었습니다');};}
// 몸값: 그 나라의 왕이 유저면 그 사람이 정한다
{const _ra=ransomAsk;ransomAsk=function(o,by){by=by||G.player;const i=o&&by===G.player?mpFoeKing(o.nation):-1;if(i<0||o.ransomAsk===G.turn)return _ra.apply(this,arguments);const X=o.nation,xc=capOf(X),cost=Math.round(ransomCost(o)*(o.king?3:1.5)/10)*10;if(!xc)return _ra.apply(this,arguments);
  const e=assent(i,{w:'rans',o:o.id,c:cost,by},v=>{if(!v){o.ransomAsk=G.turn;mpRel(X,by,-3);return mpTell(`💰 ${cJo(X,'이','가')} ${o.name}의 몸값(금전 ${fmt(cost)})을 치르지 않겠다고 했다.`);}if(o.status!=='captive'||o.captor!==by)return mpTell(`💰 ${cJo(o.name,'은','는')} 이미 옥에 없다.`);o.ransomAsk=null;const r=mmLuck(()=>_ra(o,by));mpTell(r.msg,!!r.ok);mpNote(i,r.msg,!!r.ok);});
  return e?{ok:false,msg:e}:{ok:true,wait:true,msg:`📨 ${X}에 ${o.name}의 몸값 금전 ${fmt(cost)}을 불렀습니다. 답을 기다립니다`};};}

/* ---------- 받는 쪽의 물음 ---------- */
{const _at=mpAskText;mpAskText=function(d){const a=d.a,me=meOf(),o=mpMeOff(d.from),nm=`<b>${esc(o?o.name:'상대')}</b>`,rn=id=>{const r=R(+id);return r?esc(r.displayName):'';},ro=id=>{const r=R(+id);return r?esc(wRo(r.displayName)):'';};
  if(d.k==='aplay'&&a.g==='march'){const t=R(+a.to),raid=a.k==='transfer';return {n:raid?'원군':'출정',t:raid?'🛡 함께 원군으로 가자고 합니다':'⚔ 함께 출정하자고 합니다',h:`${nm} 님이 ${rn(a.from)}에서 ${ro(a.to)} <b>${fmt(+a.n||0)}</b>명을 이끌고 떠납니다.${t&&!raid?` 상대는 <b>${esc(t.owner)}</b>입니다.`:''} ${raid?'함께 가면 그 고을로 옮겨 가 머물고, 싸움이 나면 부대를 나누어 직접 지휘합니다.':'함께 가면 싸움에서 부대를 나누어 직접 지휘합니다. 돌아올 때까지 다른 일은 할 수 없습니다.'}`,y1:'⚔ 함께 간다',n0:'사양한다',late:'75초 안에 답하지 않으면 사양한 것이 됩니다.',no:me.location!==+a.from||me.travel||me.marching?'같은 고을에 있지 않음':me.injured>0?'다쳐서 갈 수 없음':'',lg:v=>`⚔ ${o?o.name:'상대'}의 ${raid?'원군':'출정'}에 ${v?'함께 가기로 했다':'함께 가지 않았다'}.`};}
  if(d.k!=='assent')return _at.apply(this,arguments);
  if(a.w==='mok'){const f=R(+a.from),t=R(+a.to),w=PC_NAME[a.k]||'출정',ok=f&&t&&f.owner===G.player,ld=[+a.n?`병력 <b>${fmt(+a.n)}</b>명`:'',+a.f?`식량 ${fmt(+a.f)}`:'',+a.g?`금전 ${fmt(+a.g)}`:'',+a.p?`백성 ${fmt(+a.p)}명`:''].filter(Boolean).join(' · '),tr=ok&&a.k!=='transfer'?treaty(G.player,t.owner):'';
    return {n:w,t:`🙏 ${w}의 허락을 청합니다`,h:`${nm} 님이 <b>${rn(a.from)}</b>에서 <b>${ro(a.to)}</b> ${a.k==='march'?'출정하려 합니다':a.k==='raid'?'약탈하러 가려 합니다':'병력과 물자를 보내려 합니다'}.${ok&&a.k!=='transfer'?` 상대는 <b>${esc(t.owner)}</b>${t.owner==='중립'?'':` (관계 ${Math.round((G.nations[G.player].relations||{})[t.owner]||0)})`}입니다.`:''}<br>${ld}${a.o?`<br>가는 이: ${esc(String(a.o).slice(0,90))}`:''}${+a.n?`<br><span class="muted">남는 수비군 ${fmt(+a.l||0)}명</span>`:''}${+a.kin?'<br><b style="color:#ffd36b">나도 함께 가자고 합니다. 허락하면 나도 떠납니다.</b>':''}`,y1:+a.kin?'허락하고 함께 간다':'허락한다',n0:'허락하지 않는다',no:!ok?'형편이 바뀜':tr?`${tr} 중인 나라입니다`:'',lg:v=>`🙏 ${o?o.name:'신하'}의 ${t?t.displayName+' ':''}${cJo(w,'을','를')} ${v?'허락했다':'허락하지 않았다'}.`};}
  if(a.w==='wed')return {n:'청혼',t:'💍 청혼해 왔습니다',h:`${nm} 님(${o?o.age:'?'}세, ${o?esc(o.role):''})이 나에게 혼인하자고 합니다. 지금 친밀은 ${o?Math.round(bondOf(me,o)):0}입니다.${o&&o.spouse?' 이미 짝이 있는 사람입니다.':''}`,y1:'💍 받아들인다',n0:'정중히 물리친다',no:me.spouse?'이미 혼인했습니다':'',lg:v=>`💍 ${o?o.name:'상대'}의 청혼을 ${v?'받아들였다':'물리쳤다'}.`};
  if(a.w==='recon'){const t=OFF(+a.o);return {n:'화해',t:'🍶 화해하는 술자리에 부릅니다',h:`${nm} 님이 나와 <b>${esc(t?t.name:'')}</b> 사이를 풀어 주려 합니다. 가면 원한이 옅어지고 조금 친해집니다.`,y1:'화해한다',n0:'그럴 뜻이 없다',lg:v=>`🍶 ${cJo(t?t.name:'상대','과','와')} ${v?'화해하기로 했다':'화해하지 않았다'}.`};}
  if(a.w==='rans'){const t=OFF(+a.o),xc=capOf(G.player),c=+a.c||0;return {n:'몸값',t:'💰 몸값을 불러 왔습니다',h:`${esc(cJo(String(a.by),'이','가'))} 사로잡은 <b>${esc(t?t.name:'')}</b>의 몸값으로 금전 <b>${fmt(c)}</b>을 부릅니다. 치르면 우리 도읍으로 돌아옵니다. (도읍 금전 ${fmt(xc?xc.gold||0:0)})`,y1:'몸값을 치른다',n0:'치르지 않는다',no:!t||t.status!=='captive'?'이미 풀려남':!xc||(xc.gold||0)<c?'도읍 창고가 모자람':'',lg:v=>`💰 ${t?t.name:''}의 몸값을 ${v?'치르기로 했다':'치르지 않았다'}.`};}
  return _at.apply(this,arguments);};}

/* ---------- 달 중간에 나라나 인물이 바뀌면 (망명·등용·승계) 다른 사람에게 바로 알린다 ---------- */
{let last=null;const _dt=mpDealTick;mpDealTick=function(){const r=_dt.apply(this,arguments);if(mpAct()){const j=G.player+'/'+G.me;if(last!==j){last=j;for(const i of mpLive())if(i!==MP.my)mpTo(i,{t:'seatk',n:G.player,me:G.me});}}return r;};
 const _mc=mpClose;mpClose=function(){last=null;return _mc.apply(this,arguments);};
 const _mg=mpGot;mpGot=function(m,from){if(m&&m.t==='seatk'){const s=MP.seats&&MP.seats[from];if(mpAct()&&s&&s.k&&G.nations[m.n]&&OFF(+m.me)&&(s.k.player!==m.n||s.k.me!==+m.me)){s.k.player=m.n;s.k.me=+m.me;mpHud();}return;}return _mg.apply(this,arguments);};}
