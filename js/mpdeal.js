/* ============================================================================
   함께 하기 ⑤ 둘 사이의 일
   - 말 걸기·주막 술자리: 두 화면에 이야기 창이 열리고, 상대가 호감 / 답 없음 / 친밀 깎기 가운데 고른다
   - 암살·음독: 상대 화면에 창이 떠서 스스로 대응한다. 결과는 나에게도 전해진다
   - 정전·동맹·속국·교역·혼인·연회: 상대가 왕이면 컴퓨터가 정하지 않고 상대에게 묻는다 (달이 바뀔 때까지 답이 없으면 거절)
   ============================================================================ */
const MPD={n:0,out:new Map(),in:[],view:null,modal:null,cap:null,hid:0,key:''};
const MPD_ICON={truce:'🕊',ally:'🤝',vassal:'⛓',trade:'🔁',wed:'💍',feast:'🍽',talk:'🗣'};
const mpAct=()=>MP.on&&G&&MP.phase==='act'&&!MPX.pass&&MP_CUR===MP.my&&!G.over;
const mpFoeMe=id=>{if(!mpAct())return -1;const i=mpSeatOfMe(id);return i>=0&&i!==MP.my?i:-1;};
const mpFoeKing=n=>{if(!mpAct())return -1;const i=mpSeatOf(n),k=i>=0&&kingOf(n);return i>=0&&i!==MP.my&&k&&k.id===mpSeatVal(i,'me')?i:-1;};
const mpWaiting=(i,k)=>[...MPD.out.values()].some(d=>d.to===i&&d.k===k);
function mpDeal(i,k,a,on){const id=MP.my+'.'+(++MPD.n),d={id,k,to:i,a:{...a,turn:G.turn},on};MPD.out.set(id,d);mpFlush();mpTo(i,{t:'deal',id,k,a:d.a});return d;}
function mpNote(i,text,big){mpTo(i,{t:'dnote',text,big:!!big});}
const mpNickOf=i=>(mpSeat(i).nick||'상대');
const mpTell=(t,big)=>{toast(t,4500);logMsg(t,big?'big':'event');};

// ---------- 말 걸기 ----------
{const _tt=talkTo;talkTo=function(meId,oId){const i=meId===G.me?mpFoeMe(oId):-1;if(i<0)return _tt.apply(this,arguments);return mpTalkStart(i,'talk');};}
{const _fd=friendDo;friendDo=function(kind,t,id){const i=t==='o'?mpFoeMe(id):-1;if(i<0)return _fd.apply(this,arguments);if(kind==='gift'){const r=_fd.apply(this,arguments);if(r.ok)mpNote(i,`🎁 ${meOf().name} 님이 선물을 보내왔습니다. (친밀 ${Math.round(bondOf(meOf(),OFF(id)))})`);return r;}
  const me=meOf(),N=G.nations[G.player],r=R(UI.region),c=kind==='drink'?15:0;if(!me||me.location!==r.id||!selfAct(me))return {ok:false,msg:'지금은 만날 수 없습니다'};if(friendDone(t,id))return {ok:false,msg:'이번 달에는 이미 만났습니다'};if(N.gold<c)return {ok:false,msg:lackMsg('gold')};
  const x=mpTalkStart(i,kind);if(x.ok){N.gold-=c;(G.friendT=G.friendT||{})[friendKey(t,id)]=G.turn;}return x;};}
{const _gt=giftTo;giftTo=function(meId,oId){const i=meId===G.me?mpFoeMe(oId):-1,r=_gt.apply(this,arguments);if(i>=0&&r.ok)mpNote(i,`🎁 ${meOf().name} 님이 선물을 건넸습니다. (친밀 ${Math.round(bondOf(meOf(),OFF(oId)))})`);return r;};}
function mpTalkStart(i,how){const me=meOf(),o=OFF(mpSeatVal(i,'me')),N=G.nations[G.player],e=meetCheck(me,o);if(e)return {ok:false,msg:e};if(mpWaiting(i,'talk'))return {ok:false,msg:'아직 이야기하는 중입니다. 상대의 답을 기다리세요'};if(usesAP(G.player)&&N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};if(usesAP(G.player))N.ap--;
  const d=mpDeal(i,'talk',{how,g:Math.max(1,Math.round(3+ST(me,'cha')/16+rnd(0,3)+(how==='talk'?0:3)))},(v,text)=>{mpTell(text,v===1);if(MPD.view&&MPD.view.id===d.id){MPD.view.lines.push({sys:true,text});MPD.view.done=true;mpPopDraw();}});
  MPD.view={type:'talk',id:d.id,i,mine:true,lines:[]};mpPopDraw();return {ok:true,msg:`${how==='drink'?'🍶 '+o.name+'에게 술잔을 건넸습니다':'🗣 '+o.name+'에게 말을 걸었습니다'}. 상대의 답을 기다립니다`};}
function mpTalkAnswer(d,v){const me=meOf(),o=mpMeOff(d.from);if(!o)return mpPopNext();const b=bondOf(me,o);if(v===1)addBond(me,o,Math.min(20,Math.max(1,+d.a.g||4)));if(v===-1)addBond(me,o,-8);const n=Math.round(bondOf(me,o)),df=n-Math.round(b);
  const w=v===1?'호감으로 답했습니다':v===-1?'불쾌한 기색을 보였습니다':'아무 답도 하지 않았습니다';mpFlush();mpTo(d.from,{t:'dres',id:d.id,v,text:`🗣 ${me.name} 님이 ${w}. 친밀 ${df>=0?'+':''}${df} (${n})`});logMsg(`🗣 ${o.name} 님의 말에 ${w}. 친밀 ${df>=0?'+':''}${df} (${n})`,'event');mpPopNext();}
function mpTalkSay(){const V=MPD.view,e=$('mp-ti');if(!V||!e)return;const t=e.value.trim().slice(0,200);if(!t)return;e.value='';V.lines.push({me:true,text:t});mpTo(V.i,{t:'tk',id:V.id,text:t});mpPopDraw();$('mp-ti')&&$('mp-ti').focus();}

// ---------- 창 (오른쪽 가운데) ----------
function mpPopNext(){MPD.view=null;const d=MPD.in.find(x=>MPD_ICON[x.k]);if(d)MPD.view=d.k==='talk'?{type:'talk',id:d.id,i:d.from,d,lines:d.lines||(d.lines=[])}:{type:'ask',id:d.id,i:d.from,d};if(d)MPD.in=MPD.in.filter(x=>x!==d);mpPopDraw();if(d&&typeof sfx==='function')sfx('click');}
function mpPopDraw(){const V=MPD.view;if(!V||B){mpOff('mp-pop');return;}const o=mpMeOff(V.i),el=mpEl('mp-pop'),old=$('mp-ti'),txt=old?old.value:'';
  const who=`${portraitHTML(o,44)} <b>${esc(o?o.name:'')}</b> <small class="muted">${esc(mpSeatVal(V.i,'player')||'')} · ${esc(mpNickOf(V.i))}</small>`;
  if(V.type==='talk'){const how=V.d&&V.d.a.how;el.innerHTML=`<h3>${V.mine?'🗣 이야기':how==='drink'?'🍶 술잔을 건네 왔습니다':'🗣 말을 걸어 왔습니다'}</h3><div>${who} <small class="muted">친밀 ${Math.round(bondOf(meOf(),o))}</small></div><div class="mp-tk">${V.lines.map(l=>l.sys?`<div class="mp-sys">${esc(l.text)}</div>`:`<div><b style="color:${mpColor(l.me?G.player:mpSeatVal(V.i,'player'))}">${esc(l.me?meOf().name:o.name)}</b> ${esc(l.text)}</div>`).join('')||'<span class="muted">아래에 할 말을 써 보세요.</span>'}</div>
      ${V.done?'':`<div class="mp-ci"><input id="mp-ti" maxlength="200" autocomplete="off" placeholder="할 말을 쓰고 Enter"><button data-s>말하기</button></div>`}
      <div class="modal-btns">${V.mine?`<button data-c>${V.done?'닫기':'창 접기'}</button>`:`<button class="danger" data-v="-1" title="친밀 −8">😠 친밀 깎기</button><button data-v="0" title="친밀 그대로">😐 답 없음</button><button class="primary" data-v="1">😊 호감으로 답하기</button>`}</div>`;
    const I=$('mp-ti');if(I){I.value=txt;for(const ev of ['keydown','keyup','keypress'])I.addEventListener(ev,e=>{e.stopPropagation();if(ev==='keydown'&&e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();mpTalkSay();}});el.querySelector('[data-s]').onclick=mpTalkSay;}
    const t=el.querySelector('.mp-tk');t.scrollTop=t.scrollHeight;const c=el.querySelector('[data-c]');if(c)c.onclick=()=>{if(!V.done)MPD.fold=V;mpPopNext();};el.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>mpTalkAnswer(V.d,+b.dataset.v));return;}
  const A=mpAskText(V.d);el.innerHTML=`<h3>${MPD_ICON[V.d.k]} ${A.t}</h3><div>${who}</div><p>${A.h}</p><p class="small muted">${A.late||'이달이 끝날 때까지 답하지 않으면 거절한 것이 됩니다.'}</p><div class="modal-btns">${A.x||''}<button data-v="0">${A.n0||'거절'}</button><button class="primary" data-v="1" ${A.no?'disabled':''}>${A.no||A.y1||'받아들이기'}</button></div>`;
  el.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{const v=+b.dataset.v,n=mpSeatVal(V.i,'player');logMsg(A.lg?A.lg(v):`${MPD_ICON[V.d.k]} ${n}의 ${A.n} 제안을 ${v?'받아들였다':'물리쳤다'}.`,'event');if(typeof MPD_ACT!=='undefined'&&MPD_ACT[V.d.k])MPD_ACT[V.d.k](V.d,v);mpTo(V.i,{t:'dres',id:V.d.id,v});mpPopNext();});}
const mpGoods=o=>[o.gold&&`금전 ${fmt(o.gold)}`,o.food&&`식량 ${fmt(o.food)}`,o.silk&&`비단 ${fmt(o.silk)}필`].filter(Boolean).join(' · ')||'없음';
function mpAskText(d){const n=mpSeatVal(d.from,'player'),a=d.a;const rel=Math.round((G.nations[G.player].relations||{})[n]||0),r=` <span class="muted">(지금 관계 ${rel})</span>`;
  if(d.k==='truce')return {n:'정전',t:'정전을 청해 왔습니다',h:`${esc(cJo(n,'이','가'))} 열두 달 동안 싸우지 말자고 합니다.${r}`};if(d.k==='ally')return {n:'동맹',t:'동맹을 청해 왔습니다',h:`${esc(cJo(n,'이','가'))} 서로 치지 않고 돕는 동맹을 맺자고 합니다.${r}`};
  if(d.k==='vassal')return {n:'속국',t:'속국이 되라고 합니다',h:`${esc(cJo(n,'이','가'))} 우리에게 속국이 되라고 요구합니다. 받아들이면 달마다 조공을 바칩니다. 물리치면 사이가 크게 나빠집니다.`};
  if(d.k==='trade'){const w=mpGoodsIn(a.want),N=G.nations[G.player],c=capOf(G.player),lack=!c||w.gold>at(c.id,()=>N.gold)||w.food>at(c.id,()=>N.food)||w.silk>(N.silk||0);return {n:'교역',t:'교역을 청해 왔습니다',h:`우리가 받을 것: <b>${mpGoods(mpGoodsIn(a.give))}</b><br>우리가 줄 것: <b>${mpGoods(w)}</b>${r}`,no:lack?'도읍 창고가 모자랍니다':''};}
  if(d.k==='wed'){let O='',T='';try{O=wedRefLabel(a.O);T=wedRefLabel(a.T);}catch(e){}return {n:'혼인',t:'혼담을 넣어 왔습니다',h:`${esc(n)}의 <b>${O}</b>와(과) 우리 <b>${T}</b>의 혼인입니다. ${a.side==='n'?'그쪽 사람이 우리에게 옵니다.':'우리 사람이 그 나라로 건너갑니다.'}${+a.dowry?` 예물 금전 ${fmt(+a.dowry)}.`:''}${r}`,no:O&&T?'':'혼인할 수 없습니다'};}
  if(d.k==='feast')return {n:'연회 초청',t:'연회에 초청해 왔습니다',h:`${esc(n)}의 도읍에서 여는 연회에 ${(Array.isArray(a.g)?a.g:[]).map(OFF).filter(Boolean).map(o=>`<b>${esc(o.name)}</b>`).join(', ')}을(를) 부릅니다. 가면 두 나라 사이가 좋아집니다.${r}`};return {n:'',t:'',h:''};}
const mpGoodsIn=o=>({gold:Math.max(0,(o&&o.gold)|0),food:Math.max(0,(o&&o.food)|0),silk:Math.max(0,(o&&o.silk)|0)});

// ---------- 나라 사이의 일: 상대 왕에게 묻는다 ----------
const mpRel=(a,b,v)=>{const N=G.nations[a];N.relations[b]=clampN((N.relations[b]||0)+v,-100,100);};
const mpSent=(t,w)=>({ok:true,wait:true,msg:`📨 ${t}에 ${cJo(w,'을','를')} 전했습니다. 상대의 답을 기다립니다`});
{const _dp=diplomacy;diplomacy=function(nation,target,kind,gift=0){const i=nation===G.player?mpFoeKing(target):-1;if(i<0)return _dp.apply(this,arguments);if(kind==='war'||kind==='gift'){const r=_dp.apply(this,arguments);if(r.ok)mpNote(i,kind==='war'?`⚔ ${cJo(nation,'이','가')} 우리와의 약조를 깨뜨렸다!`:`🎁 ${nation}에서 금전 ${fmt(gift)}을(를) 보내왔다`,kind==='war');return r;}
  if(kind==='annex')return {ok:false,msg:'다른 사람이 맡은 나라에는 합병을 요구할 수 없습니다'};if(mpWaiting(i,kind))return {ok:false,msg:'이미 뜻을 전했습니다. 답을 기다리는 중입니다'};const A=G.nations[nation],ap=apOf(kind==='truce'?'truce':kind);if(usesAP(nation)&&A.ap<ap)return {ok:false,msg:`행동력이 ${ap} 필요합니다`};if(gift>A.gold)return {ok:false,msg:lackMsg('gold')};if(usesAP(nation))A.ap-=ap;A.gold-=gift;
  const w=kind==='truce'?'정전':kind==='ally'?'동맹':'속국';mpDeal(i,kind,{},v=>{if(!v){if(kind==='vassal')refuseDemand(nation,target,'vassal');else mpRel(target,nation,-3);return mpTell(`${MPD_ICON[kind]} ${cJo(target,'이','가')} ${w} 제안을 거절했다.`);}
    if(kind==='vassal')acceptDemand(nation,target,'vassal');else{setTreaty(nation,target,w,kind==='truce'?12:9999);mpRel(target,nation,10);mpRel(nation,target,10);}mpTell(`${MPD_ICON[kind]} ${cJo(target,'이','가')} ${kind==='vassal'?'우리의 속국이 되었다!':kind==='truce'?'정전을 받아들였다 (12개월)':'동맹을 받아들였다!'}`,true);refreshAll();});return mpSent(target,w+' 제안');};}
{const _tn=tradeNation;tradeNation=function(target,give,want){const i=mpFoeKing(target);if(i<0)return _tn.apply(this,arguments);const n=G.player,A=G.nations[n],T=G.nations[target],cap=capOf(n);give=mpGoodsIn(give);want=mpGoodsIn(want);if(!cap||!capOf(target))return {ok:false,msg:'도읍이 없어 교역할 수 없습니다'};if(!Object.values(give).some(Boolean)&&!Object.values(want).some(Boolean))return {ok:false,msg:'주고받을 것을 정하세요'};if(mpWaiting(i,'trade'))return {ok:false,msg:'이미 교역을 청했습니다. 답을 기다리는 중입니다'};if(A.ap<=0)return {ok:false,msg:'행동력이 없습니다'};
  const lack=()=>give.gold>at(cap.id,()=>A.gold)||give.food>at(cap.id,()=>A.food)||give.silk>(A.silk||0);if(lack())return {ok:false,msg:`도읍(${cap.displayName}) 창고에 줄 것이 모자랍니다`};A.ap--;
  mpDeal(i,'trade',{give,want},v=>{if(!v){mpRel(target,n,-1);return mpTell(`🔁 ${cJo(target,'이','가')} 교역 제안을 거절했다.`);}const tc=capOf(target);if(!tc||lack()||want.gold>at(tc.id,()=>T.gold)||want.food>at(tc.id,()=>T.food)||want.silk>(T.silk||0)){const m='🔁 그사이 창고가 모자라게 되어 교역이 이루어지지 않았다.';mpNote(i,m);return mpTell(m);}
    at(cap.id,()=>{A.gold+=want.gold-give.gold;A.food+=want.food-give.food;});A.silk=(A.silk||0)+want.silk-give.silk;at(tc.id,()=>{T.gold+=give.gold-want.gold;T.food+=give.food-want.food;});T.silk=(T.silk||0)+give.silk-want.silk;mpRel(target,n,3);mpRel(n,target,3);mpTell(`🔁 ${cJo(target,'과','와')} 교역했다: 준 것 ${mpGoods(give)} / 받은 것 ${mpGoods(want)}`,true);refreshAll();});return mpSent(target,'교역 제안');};}
{const _gn=giftNation;giftNation=function(n,target){const i=n===G.player?mpFoeKing(target):-1,r=_gn.apply(this,arguments);if(i>=0&&r.ok)mpNote(i,`🎁 ${n}에서 선물이 왔다 — ${r.msg.replace(target+'에 ','').replace('보냈다','보내왔다')}`,true);return r;};}
{const _wd=wedDialog;wedDialog=function(t){const r=_wd.apply(this,arguments),i=mpFoeKing(t),go=document.querySelector('#modal-box #wd-go');if(i<0||!go)return r;const W=UI.wed;go.onclick=()=>{const n=G.player,N=G.nations[n],O=W.ours&&wedRefFrom(W.ours),T=W.theirs&&wedRefFrom(W.theirs);if(!O||!T)return toast('혼인할 사람을 고르세요');if(mpWaiting(i,'wed'))return toast('이미 혼담을 넣었습니다. 답을 기다리는 중입니다');if(usesAP(n)&&N.ap<apOf('wed'))return toast('행동력이 부족합니다');
    const c=capOf(n);if(W.dowry>0&&(!c||at(c.id,()=>N.gold)<W.dowry))return toast(lackMsg('gold'));if(usesAP(n))N.ap-=apOf('wed');const side=W.side,dw=W.dowry;mpDeal(i,'wed',{O,T,side,dowry:dw},v=>{if(!v){mpRel(t,n,-2);return mpTell(`💍 ${cJo(t,'이','가')} 혼담을 거절했다.`);}const x=wedDo(n,t,O,T,side,dw);UI.wed=null;x?toast(x.msg,4500):mpTell('💍 혼인이 이루어지지 못했다.');if(x)mpNote(i,x.msg,true);refreshAll();});closeModal();toast(mpSent(t,'혼담').msg,4000);refreshAll();};return r;};}
{const _df=diploFeastUI;diploFeastUI=function(rid){const r=_df.apply(this,arguments),t=UI.dfSelT,i=t?mpFoeKing(t):-1,go=document.querySelector('#modal-box #df-go');if(i<0||!go||MPD.pass)return r;go.onclick=()=>{const n=G.player,N=G.nations[n],sel=(UI.dfSel||[]).slice();if(!sel.length)return;if(mpWaiting(i,'feast'))return toast('이미 초청했습니다. 답을 기다리는 중입니다');if(usesAP(n)&&N.ap<EV_DEF.diplo.ap)return toast('행동력이 부족합니다');
    mpDeal(i,'feast',{g:sel},v=>{if(!v){if(usesAP(n))N.ap=Math.max(0,N.ap-EV_DEF.diplo.ap);refreshAll();return mpTell(`🍽 ${cJo(t,'이','가')} 연회 초청을 사양했다.`);}MPD.later=()=>{const od=diploFeastOdds;diploFeastOdds=()=>2;MPD.pass=true;try{UI.dfT=t;UI.dfSelT=t;UI.dfSel=sel;_df(rid);const b=document.querySelector('#modal-box #df-go');if(b)b.click();}finally{diploFeastOdds=od;MPD.pass=false;}};});closeModal();toast(mpSent(t,'연회 초청').msg,4000);};return r;};}
// 약탈당한 쪽에도 알린다
{const _rr=raidRun;raidRun=async function(n,from,to){const def=R(to).owner,mine=n===G.player&&mpAct(),i=mine?mpSeatOf(def):-1,x=await _rr.apply(this,arguments);if(x&&x.ok&&i>=0&&i!==MP.my){const g=x.got||{},l=mpGoods({gold:g.gold,food:g.food}),nm=R(to).displayName;mpNote(i,x.known?`⚠ ${n}의 무리 ${fmt(x.men)}명이 ${cJo(nm,'을','를')} 약탈했다! ${x.win?`${cJo(l,'을','를')} 빼앗겼다.`:'우리가 물리쳤다.'}`:`⚠ 정체 모를 무리가 ${nm}에서 ${cJo(l,'을','를')} 빼앗아 달아났다.`,true);}return x;};}

// ---------- 암살 · 음독 · 꾀기 ----------
{const _at=assassinTry;assassinTry=async function(tid,mode){const i=mpFoeMe(tid);if(i<0)return _at.apply(this,arguments);const me=meOf(),t=OFF(tid),N=G.nations[G.player],ap=apOf('assassinSelf');if(!me||t.status!=='active')return;if(mpWaiting(i,'kill'))return toast('이미 손을 썼습니다. 결과를 기다리는 중입니다');
  if(mode==='hire'){if(me.hireT===G.turn)return toast('이달에는 이미 자객을 보냈습니다');const cap=capOf(G.player),loc=me.location&&R(me.location).owner===G.player?me.location:cap&&cap.id,e=loc?at(loc,()=>{if(N.gold<KILL_GOLD)return lackMsg('gold');N.gold-=KILL_GOLD;return '';}):'창고가 없습니다';if(e)return toast(e);me.hireT=G.turn;}
  else{if(me.injured>0||me.travel||me.marching)return toast('지금은 직접 나설 수 없습니다');if(usesAP(G.player)){if(N.ap<ap)return toast(`행동력이 부족합니다 (${ap} 필요)`);N.ap-=ap;}}closeModal();mpKill(i,mode==='hire'?'hire':'self');toast(mode==='hire'?'🔪 자객을 보냈습니다. 결과를 기다립니다…':'🔪 칼을 품고 찾아갑니다. 상대가 어떻게 나올까요…',4000);refreshAll();};}
function mpKill(i,mode){const tid=mpSeatVal(i,'me');mpDeal(i,'kill',{a:G.me,mode},(v,text)=>{if(text==null){const r=assassinResolve(meOf(),OFF(tid),mode);text='🔪 '+r.msg;}else{const w=cJo(meOf().name,'이','가');text=text.replace('누군가 보낸 자객',w+' 보낸 자객').replace('정체 모를 이가 휘두른 칼',w+' 직접 휘두른 칼');}mpTell(text,true);refreshAll();});}
{const _im=infilMeet;infilMeet=function(kind,oid){const i=mpFoeMe(oid);if(i<0)return _im.apply(this,arguments);if(kind!=='kill')return {ok:false,msg:'다른 사람이 맡은 인물은 꾀거나 헐뜯을 수 없습니다'};const inf=infilOf(),N=G.nations[G.player],A=INFIL_MEET.kill,o=OFF(oid);if(!inf||!o||o.location!==inf.r)return {ok:false,msg:'그 인물을 만날 수 없습니다'};if(mpWaiting(i,'kill'))return {ok:false,msg:'이미 손을 썼습니다. 결과를 기다리는 중입니다'};if(N.ap<(A.ap||1))return {ok:false,msg:`행동력이 ${A.ap||1} 필요합니다`};N.ap-=A.ap||1;inf.alert+=A.alert;mpKill(i,'self');return {ok:true,msg:`🔪 ${o.name}의 처소로 숨어듭니다. 상대가 어떻게 나올까요…`};};}
{const _ls=letterSend;letterSend=function(id,k){const i=mpFoeMe(id);if(i>=0&&k==='join')return {ok:false,msg:'다른 사람이 맡은 인물은 우리 편으로 부를 수 없습니다'};const r=_ls.apply(this,arguments);if(i>=0&&(r.ok||r.said))mpNote(i,`✉ ${G.player}의 ${meOf().name} 님이 밀서${PRESENTS[k]?'와 선물':''}를 보내왔다. (친밀 ${Math.round(bondOf(meOf(),OFF(id)))})`);return r;};}
{const _pd=poisonDo;poisonDo=function(a,t){const i=a.id===G.me?mpFoeMe(t.id):-1;if(i<0)return _pd.apply(this,arguments);t.poisonT=G.turn;mpDeal(i,'cup',{a:a.id},(v,text)=>{mpTell(text||'🍶 상대가 자리에 나오지 않았다.');refreshAll();});return {win:true,msg:'🍶 술상을 차리고 불렀습니다. 상대가 잔을 받을까요…'};};}
{const _t=toast;toast=function(s){if(MPD.cap)MPD.cap(String(s));return _t.apply(this,arguments);};}
// 상대가 내게 한 일: 화면 한가운데 창으로 묻는다
function mpDanger(d){const a=OFF(+d.a.a),me=meOf(),from=d.from;if(!a||!me||a.id!==mpSeatVal(from,'me')||me.status!=='active'||a.status!=='active'){mpTo(from,{t:'dres',id:d.id,v:0,text:'상대를 만날 수 없어 일이 이루어지지 않았다.'});return;}
  let again=false;if(MPI.waitR){mpCancelReady();again=true;toast('일이 생겨 잠시 멈춥니다. 끝나면 다시 상대를 기다립니다',3000);}let last='';const M=MPD.modal={d,done:false,duel:false};const mode=d.a.mode==='hire'?'hire':'self';
  const fin=()=>{if(M.done)return;M.done=true;MPD.modal=null;MPD.cap=null;if(again)setTimeout(()=>{if(mpAct()&&!MPI.waitR&&!B)endTurnFlow(true);},900);if(M.no)last=`🍶 ${me.name} 님이 술을 사양했다.`;const nm=me.name,j=(x,y)=>cJo(nm,x,y);last=last.replace('나를 노렸다',j('을','를')+' 노렸다').replace('내가 크게',j('이','가')+' 크게').replace('내 술에',nm+'의 술에').replace(/^(🧪 음독 — )술을 마신 뒤/,'$1'+j('이','가')+' 술을 마신 뒤');mpFlush();mpTo(from,{t:'dres',id:d.id,v:1,text:(d.k==='kill'?'🔪 ':'')+(last||'일이 끝났다.')});};
  M.show=()=>{MPD.cap=s=>{last=s;};if(d.k==='cup'){cupDialog({a:a.id,real:true},fin);const n=document.querySelector('#modal-box #cup-n');if(n){const f=n.onclick;n.onclick=()=>{M.no=true;f();};}}else assassinComeDialog({a:a.id,mode},fin);const x=document.querySelector('#modal-box #as-duel');if(x)x.addEventListener('click',()=>{M.duel=true;},true);};
  M.auto=()=>{if(M.done)return;closeModal();if(d.k==='cup')last=`🍶 ${me.name} 님은 술자리에 나오지 않았다.`;else last=assassinResolve(a,me,mode,Math.random()<(mode==='self'?assassinOdds(a,me,'self')*.8:clampN(.3+(55-ST(me,'war'))/200,.08,.55))).msg;const t=last;fin();toast(t,4500);};M.show();if(typeof sfx==='function')sfx('shout');}
{const _sr=mpSetReady;mpSetReady=function(v){if(v&&MPD.modal&&!MPD.modal.duel)MPD.modal.auto();return _sr.apply(this,arguments);};}

// ---------- 오가는 말 ----------
function mpGotDeal(m,from){if(!G)return;if(m.t==='dnote'){logMsg(String(m.text),m.big?'war':'event');toast(String(m.text),4500);MP.dirty=true;return;}
  if(m.t==='deal'){if(!m.a||typeof m.a!=='object'||MPD.in.length>20||!(MPD_ICON[m.k]||m.k==='kill'||m.k==='cup'))return;MPD.in.push({id:m.id,k:m.k,a:m.a,from});return;}
  if(m.t==='dres'){const d=MPD.out.get(m.id);if(!d||d.to!==from)return;if(MP.phase!=='act'){d.res=m;return;}MPD.out.delete(m.id);if(MPD.fold&&MPD.fold.id===m.id)MPD.fold=null;d.on(+m.v||0,m.text==null?undefined:String(m.text));MP.dirty=true;return;}
  if(m.t==='tk'){const l={text:String(m.text||'').slice(0,200)},V=MPD.view,q=MPD.in.find(x=>x.id===m.id);if(V&&V.id===m.id){V.lines.push(l);mpPopDraw();}else if(q)(q.lines=q.lines||[]).push(l);else if(MPD.fold&&MPD.fold.id===m.id){MPD.fold.lines.push(l);if(!V){MPD.view=MPD.fold;MPD.fold=null;mpPopDraw();}else toast(`🗣 ${mpNickOf(from)}: ${l.text}`,3500);}}}
const mpAsk1=k=>k!=='kill'&&k!=='cup';
function mpDealTick(){if(!mpAct()){if($('mp-pop')&&(B||MP.phase!=='act'))mpOff('mp-pop');return;}
  for(const [id,d] of [...MPD.out]){if(d.res){MPD.out.delete(id);d.on(+d.res.v||0,d.res.text==null?undefined:String(d.res.text));}else if(mpSeat(d.to).gone){MPD.out.delete(id);if(d.k==='kill')d.on(0);else if(d.k!=='cup')mpTell(`${MPD_ICON[d.k]} 상대가 나가 답을 받지 못했다.`);}}
  MPD.in=MPD.in.filter(d=>!mpSeat(d.from).gone&&(!mpAsk1(d.k)||d.a.turn===G.turn));if(MPD.view&&!MPD.view.done&&mpSeat(MPD.view.i).gone)MPD.view=null;
  const free=!B&&$('modal').hidden&&(UI.screen==='strategy'||UI.screen==='region');
  if(MPD.modal){if(free&&!MPD.modal.duel){if(++MPD.hid>2){MPD.hid=0;MPD.modal.show();}}else MPD.hid=0;}else if(free){const d=MPD.in.find(x=>!mpAsk1(x.k));if(d){MPD.in=MPD.in.filter(x=>x!==d);mpDanger(d);}else if(MPD.later){const f=MPD.later;MPD.later=null;f();}}
  if(!MPD.view&&MPD.in.some(x=>mpAsk1(x.k)))mpPopNext();else if(!B&&MPD.view&&!$('mp-pop')||!MPD.view&&$('mp-pop'))mpPopDraw();
  const k=mpOthers().map(i=>mpCanMeet(i)?1:0).join('');if(k!==MPD.key){MPD.key=k;mpHud();}}
// 달이 바뀌면 답 없는 제안은 거절로 친다
{const _me=mpMonthEnd;mpMonthEnd=function(){const r=_me.apply(this,arguments);for(const [id,d] of [...MPD.out])if(mpAsk1(d.k)&&!d.res){MPD.out.delete(id);logMsg(`${MPD_ICON[d.k]} ${mpNickOf(d.to)} 님에게서 ${d.k==='talk'?'아무 답도 없었다':'답이 없어 이야기가 흐지부지되었다'}.`,'event');}MPD.view=null;MPD.fold=null;mpOff('mp-pop');return r;};}
{const _mc=mpClose;mpClose=function(){MPD.out.clear();MPD.in=[];MPD.view=MPD.fold=MPD.modal=MPD.cap=MPD.later=null;return _mc.apply(this,arguments);};}
// 같은 고을에 있으면 오른쪽 위 이름 옆에 「만나기」
const mpCanMeet=i=>{if(!mpAct())return false;const me=meOf(),o=mpMeOff(i);return !!(me&&o&&!meetCheck(me,o));};
let mpMeetBtn=i=>mpCanMeet(i)?`<button class="tiny mp-mt" onclick="mpMeet(${i})" title="같은 고을에 있습니다. 행동력 1을 써서 말을 겁니다">🗣 만나기</button>`:'';
function mpMeet(i){const r=mpTalkStart(i,'talk');toast(r.msg,3500);refreshAll();}
