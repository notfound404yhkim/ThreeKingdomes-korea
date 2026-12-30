/* ============================================================================
   함께 하기 ⑤-2 이야기 창과 겨루기
   - 이야기 창은 한 사람에 하나. 이미 이야기하는 사람에게 또 말을 걸면 그 창이 열리고(행동력 없음),
     두 사람이 동시에 말을 걸면 자리 번호가 작은 쪽이 말을 건 것으로 합치고 다른 쪽의 행동력·술값을 돌려준다
   - 사람이 맡은 인물에게 「대화하기」를 누르면 이야깃거리 창(talk.js) 대신 이 창이 바로 뜬다
   - 이야기하다가 ⚔ 일기토를 청할 수 있다. 청한 쪽 컴퓨터가 셈하고, 상대는 누른 것을 보낸다. 저마다 제 장수가 왼쪽에 보인다
   ============================================================================ */
const MPT={fold:[]};MPD_ICON.spar='⚔';
const tkLive=(V,i)=>!!V&&V.type==='talk'&&V.i===i&&!V.done;
const tkById=id=>MPD.view&&MPD.view.id===id?MPD.view:MPT.fold.find(x=>x.id===id)||null;
function tkFind(i){if(tkLive(MPD.view,i))return MPD.view;const f=MPT.fold.find(x=>tkLive(x,i));if(f)return f;const q=MPD.in.find(x=>x.k==='talk'&&x.from===i);return q?{q}:null;}
function tkShow(V){const c=MPD.view;if(V.q){const d=V.q;MPD.in=MPD.in.filter(x=>x!==d);V={type:'talk',id:d.id,i:d.from,d,lines:d.lines||(d.lines=[])};}
  if(c!==V){MPT.fold=MPT.fold.filter(x=>x!==V&&!x.done);if(c&&!c.done){if(c.type==='talk')MPT.fold.push(c);else MPD.in.unshift(c.d);}MPD.view=V;}mpPopDraw();mpHud();}
const tkSys=(V,t)=>{if(!V)return;V.lines.push({sys:true,text:t});if(V===MPD.view)mpPopDraw();};
mpTalkStart=function(i,how){const c=tkFind(i);if(c){tkShow(c);return {ok:false,msg:'🗣 이미 이야기하는 중이라 그 창을 열었습니다'};}
  const me=meOf(),o=OFF(mpSeatVal(i,'me')),N=G.nations[G.player],e=meetCheck(me,o);if(e)return {ok:false,msg:e};if(mpWaiting(i,'talk'))return {ok:false,msg:'아직 이야기하는 중입니다. 상대의 답을 기다리세요'};const ap=usesAP(G.player);if(ap&&N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};if(ap)N.ap--;
  const d=mpDeal(i,'talk',{how,g:Math.max(1,Math.round(3+ST(me,'cha')/16+rnd(0,3)+(how==='talk'?0:3)))},(v,text)=>{mpTell(text,v===1);const V=tkById(d.id);if(V){V.done=true;V.lines.push({sys:true,text});if(V===MPD.view)mpPopDraw();else MPT.fold=MPT.fold.filter(x=>x!==V);}mpHud();});
  // 두 사람이 함께 말을 걸어 내 쪽을 거둘 때 돌려줄 것
  d.back=()=>{if(ap)N.ap++;if(how==='drink'&&UI){if(d.rid&&R(d.rid))at(d.rid,()=>{N.gold+=15;});if(G.friendT)delete G.friendT[friendKey('o',o.id)];}};d.rid=UI.region;
  tkShow({type:'talk',id:d.id,i,mine:true,lines:[]});return {ok:true,msg:`${how==='drink'?'🍶 '+o.name+'에게 술잔을 건넸습니다':'🗣 '+o.name+'에게 말을 걸었습니다'}. 할 말을 써 보세요`};};
mpMeet=function(i){const r=mpTalkStart(i,'talk');if(!r.ok||MPD.view==null)toast(r.msg,3000);refreshAll();};
// 「대화하기」: 사람이 맡은 인물이면 이야기 창부터
{const _to=talkOpen;talkOpen=function(id){const i=mpFoeMe(id);if(i<0)return _to.apply(this,arguments);if(typeof closeQuick==='function')closeQuick();closeModal();mpMeet(i);return true;};}

{const _pd=mpPopDraw;mpPopDraw=function(){const V=MPD.view;if(!V||B||V.type!=='talk'&&V.d.k!=='spar')return _pd.apply(this,arguments);const o=mpMeOff(V.i);if(!o){MPD.view=null;return mpOff('mp-pop');}
  const el=mpEl('mp-pop'),old=$('mp-ti'),txt=old?old.value:'',foc=old&&document.activeElement===old,sp=V.type==='talk'?V.spar:V.d,sent=mpWaiting(V.i,'spar'),n=mpSeatVal(V.i,'player');
  const who=`${portraitHTML(o,44)} <b>${esc(o.name)}</b> <small class="muted">${esc(n||'')} · ${esc(mpNickOf(V.i))} · 친밀 ${Math.round(bondOf(meOf(),o))}</small>`;
  const ask=sp?`<div class="tk-sp"><b>⚔ ${esc(cJo(o.name,'이','가'))} 일기토를 청합니다!</b><small>칼끝을 감싸고 겨루어 다치지 않습니다. 무력 ${ST(meOf(),'war')} 대 ${ST(o,'war')}</small><div><button data-sp="0">사양한다</button><button class="primary" data-sp="1">⚔ 받아들인다</button></div></div>`:'';
  if(V.type!=='talk')el.innerHTML=`<h3>⚔ 겨루기를 청해 왔습니다</h3><div>${who}</div>${ask}`;
  else{const how=V.d&&V.d.a.how,why=sparWhy(V.i);el.innerHTML=`<h3>${V.mine?'🗣 이야기':how==='drink'?'🍶 술잔을 건네 왔습니다':'🗣 말을 걸어 왔습니다'}<button class="small tk-min" data-min title="창을 접습니다. 다시 열려면 오른쪽 위 이름 옆 단추를 누르세요">─ 접기</button></h3><div>${who}</div><div class="mp-tk">${V.lines.map(l=>l.sys?`<div class="mp-sys">${esc(l.text)}</div>`:`<div><b style="color:${mpColor(l.me?G.player:n)}">${esc(l.me?meOf().name:o.name)}</b> ${esc(l.text)}</div>`).join('')||'<span class="muted">아래에 할 말을 써 보세요.</span>'}</div>${ask}
    ${V.done?'':`<div class="mp-ci"><input id="mp-ti" maxlength="200" autocomplete="off" placeholder="할 말을 쓰고 Enter"><button data-s>말하기</button></div>${sp?'':`<button class="tk-duel" data-duel ${why||sent?'disabled':''} title="${esc(why||'칼끝을 감싸고 한 판 겨룹니다. 받아들이면 두 사람이 직접 싸웁니다')}">⚔ ${sent?'일기토 답을 기다리는 중…':'일기토를 청한다'} <small>${sent?'':why?esc(why):'행동력 1'}</small></button>`}`}
    <div class="modal-btns">${V.mine?`<button data-c>${V.done?'닫기':'창 접기'}</button>`:`<button class="danger" data-v="-1" title="친밀 −8">😠 친밀 깎기</button><button data-v="0" title="친밀 그대로">😐 답 없음</button><button class="primary" data-v="1">😊 호감으로 답하기</button>`}</div>`;}
  const I=$('mp-ti');if(I){I.value=txt;for(const ev of ['keydown','keyup','keypress'])I.addEventListener(ev,e=>{e.stopPropagation();if(ev==='keydown'&&e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();mpTalkSay();}});el.querySelector('[data-s]').onclick=mpTalkSay;if(foc)I.focus();}
  const t=el.querySelector('.mp-tk');if(t)t.scrollTop=t.scrollHeight;const fold=()=>{if(!V.done&&!MPT.fold.includes(V))MPT.fold.push(V);mpPopNext();mpHud();},c=el.querySelector('[data-c]'),m=el.querySelector('[data-min]'),du=el.querySelector('[data-duel]');
  if(c)c.onclick=fold;if(m)m.onclick=fold;if(du)du.onclick=()=>sparAsk(V.i);
  el.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{if(V.spar)sparAnswer(V.spar,0);mpTalkAnswer(V.d,+b.dataset.v);mpHud();});
  el.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{const v=+b.dataset.sp,d=sp;if(V.type==='talk'){V.spar=null;tkSys(V,v?'⚔ 일기토를 받아들였습니다':'일기토를 사양했습니다');}else MPD.view=null;sparAnswer(d,v);if(!v&&V.type!=='talk')mpPopNext();else mpPopDraw();});};}

{const _g=mpGotDeal;mpGotDeal=function(m,from){if(!G)return;
  if(m.t==='tk'){const l={text:String(m.text||'').slice(0,200)};let c=tkFind(from);if(!c&&MPD.view&&MPD.view.type==='talk'&&MPD.view.i===from)c=MPD.view;if(!c){toast(`🗣 ${mpNickOf(from)}: ${l.text}`,3500);return;}
    if(c.q)(c.q.lines=c.q.lines||[]).push(l);else{c.lines.push(l);if(c===MPD.view)mpPopDraw();else if(!MPD.view)tkShow(c);else{toast(`🗣 ${mpNickOf(from)}: ${l.text}`,3500);mpHud();}}return;}
  if(m.t==='deal'&&m.k==='talk'&&m.a&&typeof m.a==='object'){const d={id:m.id,k:'talk',a:m.a,from,lines:[]},mine=[...MPD.out.values()].find(x=>x.k==='talk'&&x.to===from&&!x.res),c=tkFind(from);
    if(mine){const V=tkById(mine.id);if(MP.my<from){tkSys(V,'마침 상대도 말을 걸어 와 한자리에 마주 앉았습니다.');return;}
      MPD.out.delete(mine.id);mine.back&&mine.back();if(V){V.id=d.id;V.mine=false;V.d=d;tkSys(V,'마침 상대도 말을 걸어 와 한자리에 마주 앉았습니다.');toast('🗣 두 사람이 함께 말을 걸어 한 창으로 모았습니다 (내 행동력은 돌려받음)',3500);}else MPD.in.push(d);refreshAll();return;}
    if(c&&c.q)MPD.in=MPD.in.filter(x=>x!==c.q);else if(c){c.id=d.id;c.d=d;c.mine=false;if(c===MPD.view)mpPopDraw();return;}}
  if(m.t==='deal'&&m.k==='spar'){const c=tkFind(from);if(c&&!c.q){c.spar={id:m.id,k:'spar',a:m.a||{},from};if(c===MPD.view)mpPopDraw();else if(!MPD.view)tkShow(c);else toast(`⚔ ${mpNickOf(from)} 님이 일기토를 청했습니다. 접어 둔 이야기 창을 열어 보세요`,4000);if(typeof sfx==='function')sfx('warcry',{vol:.6});return;}}
  return _g.apply(this,arguments);};}
{const _at=mpAskText;mpAskText=function(d){return d.k==='spar'?{n:'일기토',t:'일기토를 청해 왔습니다',h:''}:_at.apply(this,arguments);};}
{const _me=mpMonthEnd;mpMonthEnd=function(){const r=_me.apply(this,arguments);MPT.fold=[];return r;};const _mc=mpClose;mpClose=function(){MPT.fold=[];if(SPAR)SPAR.lost=true;return _mc.apply(this,arguments);};}
{const _dt=mpDealTick;mpDealTick=function(){if(MPT.fold.length&&mpAct()){const n=MPT.fold.length;MPT.fold=MPT.fold.filter(x=>!x.done&&!mpSeat(x.i).gone);if(n!==MPT.fold.length)mpHud();}return _dt.apply(this,arguments);};}
{const _mb=mpMeetBtn;mpMeetBtn=function(i){const c=mpAct()&&tkFind(i);return c?`<button class="tiny mp-mt on" onclick="tkShow(tkFind(${i}))" title="접어 둔 이야기 창을 엽니다">💬 이야기 창${c.spar?' ⚔':''}</button>`:_mb.apply(this,arguments);};}

/* ---------- 겨루기 ---------- */
let SPAR=null;// {i 상대 자리, host 내가 셈하는가, at 마지막 소식, inp 상대가 누른 것, last 받은 모습}
function sparWhy(i){const me=meOf(),o=mpMeOff(i),N=G.nations[G.player];if(!o||meetCheck(me,o))return '같은 고을에 있어야 합니다';if(me.injured>0)return '내가 다쳐 있습니다';if(o.injured>0)return '상대가 다쳐 있습니다';if((me.sparT||{})[o.id]===G.turn)return '이달에는 이미 겨루었습니다';if(usesAP(G.player)&&N.ap<=0)return '행동력이 없습니다';return '';}
function sparAsk(i){const e=sparWhy(i);if(e)return toast(e);if(mpWaiting(i,'spar'))return;const N=G.nations[G.player],ap=usesAP(G.player),o=mpMeOff(i);if(ap)N.ap--;
  mpDeal(i,'spar',{},v=>{if(!v){if(ap)N.ap++;mpTell(`⚔ ${cJo(o.name,'이','가')} 일기토를 사양했다.`);tkSys(tkFind(i),'상대가 일기토를 사양했습니다 (행동력은 돌려받음)');refreshAll();return;}sparRun(i,true);});
  tkSys(tkFind(i),'⚔ 일기토를 청했습니다');refreshAll();}
function sparAnswer(d,v){mpTo(d.from,{t:'dres',id:d.id,v:v?1:0});if(v)sparRun(d.from,false);}
async function sparRun(i,host,tour,P){const me=P?P.a:meOf(),o=P?P.b:mpMeOff(i);/* P: 내세운 두 사람과 고을 (hmguard.js) */if(!me||!o||B||SPAR){mpTo(i,{t:'spar',k:'no'});return toast('지금은 겨룰 수 없습니다');}
  if(typeof closeQuick==='function')closeQuick();closeModal();mpOff('mp-pop');const S=SPAR={i,host,at:performance.now(),ln:0,dn:0,ls:0,ds:0,sn:0,rq:0};let out=null;
  try{out=await soloDuel(R(P?P.rid:sparAt(me))||capOf(G.player),me,{name:o.name,role:o.role==='왕'?'장군':o.role,stats:{...o.stats,war:ST(o,'war')},sprite:o.sprite},!host);}catch(e){console.error(e);}
  SPAR=null;if(!MP.on)return;if(!S.over){if(!S.lost)mpTo(i,{t:'spar',k:'no'});mpPopDraw();return;}
  if(tour){mpPopDraw();return out;}/* 대회의 한 판: 뒤처리는 대회가 한다 */
  if(host&&out){const w=out.won?me:o,l=out.won?o:me;me.sparT={...(me.sparT||{}),[o.id]:G.turn};o.sparT={...(o.sparT||{}),[me.id]:G.turn};addBond(me,o,5);addFame(w,2,`${cJo(l.name,'과','와')} 겨루어 이김`);gainExp(w,2,'war');gainExp(l,1,'war');
    const m=`⚔ ${R(sparAt(me))?R(sparAt(me)).displayName+'에서 ':''}${cJo(w.name,'이','가')} ${cJo(l.name,'과','와')} 겨루어 이겼다! (친밀 +5 · 이긴 이 명성 +2)`;mpTell(m,true);mpFlush();mpNote(i,m,true);mpTo(i,{t:'spar',k:'res',text:m});const c=tkFind(i);if(c&&!c.q)tkSys(c,m);refreshAll();}
  mpPopDraw();}
function sparLost(t){const S=SPAR;if(!S||S.lost)return;S.lost=true;toast(t||'상대의 소식이 끊겨 겨루기를 그만두었습니다',4000);if(B&&B.spec.duelMode)closeBattle();}
const sparOn=()=>!!(SPAR&&B&&B.spec&&B.spec.duelMode&&B.duel);
// 받은 모습에서 두 사람의 차례만 바꾼다 (내 장수가 앞). 서 있는 자리는 뒤집지 않아 두 화면이 똑같다: 청한 사람이 왼쪽
function sparFlip(D,p){const X=x=>D.cx+(x-(p.c&&+p.c[0]||0)),dy=D.cy-(p.c&&+p.c[1]||0),f=x=>x&&x.map((v,k)=>k===0?X(v):v);return {...p,f:[f(p.f&&p.f[1]),f(p.f&&p.f[0])],k:(p.k||[]).map(s=>[X(+s[0]||0),(+s[1]||0)+dy,s[2]]),x:(p.x||[]).map(t=>[X(+t[0]||0),(+t[1]||0)+dy,...t.slice(2)]),w:p.w<0?p.w:1-p.w};}
{const _ai=rtAI;rtAI=function(D,F){const S=SPAR;if(!sparOn()||!S.host||F!==D.fb||S.inp&&S.inp.a)return _ai.apply(this,arguments);const r=S.inp,I=F.inp;if(!r)return;I.dir=clampN(+r.d||0,-1,1);I.block=!!r.b;I.heavy=!!r.h;if(r.l!==S.ls){S.ls=r.l;I.lightAt=D.ft;}if(r.o!==S.ds){S.ds=r.o;I.dodgeAt=D.ft;}};}
{const _rt=rtDuelTick;rtDuelTick=function(dt){if(!sparOn())return _rt.apply(this,arguments);const S=SPAR,D=B.duel,now=performance.now();B.speed=1;if(now-S.at>(D.phase==='ready'?30000:9000)||mpSeat(S.i).gone)return sparLost();
  if(S.host){if(D.phase==='ready'){if(!S.rdy)return;D.nsp=[];D.txs=[];S.at=now;}
    MPB.tap=D.txs=D.txs||[];try{_rt.apply(this,arguments);}finally{MPB.tap=null;}S.sn-=dt;if(D.phase==='end'||S.sn<=0){S.sn=.066;mpTo(S.i,{t:'spar',k:'st',p:mduPack(D)});}if(D.phase==='end')S.over=true;return;}
  if(D.phase==='ready'){S.rq-=dt;if(S.rq<=0){S.rq=.5;mpTo(S.i,{t:'spar',k:'rdy'});}if(S.last){mduReady(D);sfx('warcry',{vol:1});}return;}
  const I=D.fa.inp;if(I.lightAt!=null){S.ln++;I.lightAt=null;}if(I.dodgeAt!=null){S.dn++;I.dodgeAt=null;}const q={d:I.dir||0,b:I.block?1:0,h:I.heavy?1:0,l:S.ln,o:S.dn,a:D.auto?1:0},j=JSON.stringify(q);S.sn-=dt;if(j!==S.sig||S.sn<=0){S.sig=j;S.sn=.3;mpTo(S.i,{t:'spar',k:'in',...q});}
  mduView(D,dt);};}
function sparGot(m,from){if(m.k==='res'){const c=tkFind(from);if(c&&!c.q)tkSys(c,String(m.text||'').slice(0,200));return;}const S=SPAR;if(!S||S.i!==from)return;S.at=performance.now();if(m.k==='no'){if(!S.over)sparLost('상대가 자리를 떠나 겨루기를 그만두었습니다');return;}if(m.k==='rdy'){S.rdy=true;return;}if(m.k==='in'){S.inp=m;S.rdy=true;return;}
  if(m.k==='st'&&!S.host&&m.p){S.last=m.p;if(!sparOn())return;const D=B.duel;if(!D.fa||D.phase!=='fight')return;const p=sparFlip(D,m.p);mduApply(D,p);for(const t of p.x.slice(0,12))if(typeof t[2]==='string')addText(t[0],t[1],t[2].slice(0,60),t[3],t[4],mduNum(t[5]||1,.5,3));
    if(p.p===2&&(p.w===0||p.w===1)){S.over=true;D.hp[p.w]=Math.max(1,D.hp[p.w]);D.hp[1-p.w]=0;rtDuelEnd(D);}}}
{const _mg=mpGot;mpGot=function(m,from){if(m&&m.t==='spar'){try{sparGot(m,from);}catch(e){console.error(e);}return;}return _mg.apply(this,arguments);};}
