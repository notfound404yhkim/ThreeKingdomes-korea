/* ============================================================================
   함께 하기 ⑤ 일기토
   - 함께 지휘하는 사람은 누구나 제 장수로 일기토를 청하고, 적장의 도전을 받고, 직접 겨룬다.
   - 겨루는 사람의 컴퓨터에서 겨룬다(누르는 대로 바로 움직이게). 그 모습은 초당 열 번 계산하는 쪽으로 보내고,
     계산하는 쪽이 다른 사람들에게 다시 보여 준다. 사기·부상·포박은 계산하는 쪽에서 정한다.
   - 겨루는 사람의 소식이 끊기면 계산하는 쪽에서 컴퓨터가 이어서 겨룬다.
   D.seat: 겨루는 사람의 자리 · D.view: 내 화면에서는 구경만 · D.n: 이 싸움의 몇 번째 일기토인가
   ============================================================================ */
const MDU_ST=['idle','walk','block','wind','charge','active','recover','dodge','stagger'],MDU_PH=['approach','fight','end'],MDU_LATE=7000,MDU_ASK=25000;
const MDU={ask:null,n:0,fw:false};
const mduCo=()=>!!(B&&B.hm&&!B.hm.vs);// 내가 계산하는, 한 편끼리의 싸움
const mduFar=D=>!!(D&&mduCo()&&D.seat!=null&&D.seat!==MP.my);// 다른 사람이 겨루는 일기토
const mduNum=(v,a,b)=>clampN(+v||0,a,b);
const mduWho=D=>D.seat!=null&&D.seat!==MP.my?`${esc(mpbNick(D.seat))} 님이 겨루고 있습니다. 숨죽여 지켜봅니다`:'두 장수의 싸움을 숨죽여 지켜봅니다';
const mduNote=(i,text)=>i===MP.my?toast(text,3000):mpTo(i,{t:'note',text});

// ---------- 주고받는 모습 ----------
function mduPack(D){const r=v=>Math.round((v||0)*100)/100,f=F=>F?[Math.round(F.u.x*10)/10,MDU_ST.indexOf(F.st),r(F.t),Math.round(F.sta),F.exh?1:0,F.kind==='heavy'?1:0,r(F.charge),F.combo||0,r(F.stagD),r(F.blockT),F.dodgeDir||0,r(F.hp)]:0;
  const k=D.nsp||[],x=D.txs||[];D.nsp=[];D.txs=[];const o={n:D.n||0,s:D.seat==null?-1:D.seat,a:B.units.indexOf(D.a),b:B.units.indexOf(D.b),o:[D.a.officer.id,D.b.officer.id],c:[Math.round(D.cx),Math.round(D.cy)],p:Math.max(0,MDU_PH.indexOf(D.phase)),t:r(D.ft),q:D.mineAsked?1:0,w:D.win?(D.win===D.a?0:1):-1,f:[f(D.fa),f(D.fb)]};
  if(k.length)o.k=k;if(x.length)o.x=x.slice(0,12);return o;}
// 받은 모습을 내 화면의 두 장수에게
function mduApply(D,p){D.ft=mduNum(p.t,0,RTD.limit+5);[D.fa,D.fb].forEach((F,i)=>{const x=p.f&&p.f[i];if(!F||!x)return;const hp=mduNum(x[11],0,F.hp),drop=F.hp-hp;
    F.nx=mduNum(x[0],D.cx-D.R*.78,D.cx+D.R*.78);F.st=MDU_ST[x[1]]||'idle';F.t=mduNum(x[2],0,9);F.sta=mduNum(x[3],0,100);F.exh=!!x[4];F.kind=x[5]?'heavy':'light';F.charge=mduNum(x[6],0,1);F.combo=mduNum(x[7],0,2);F.stagD=mduNum(x[8],.05,2);F.blockT=mduNum(x[9],0,99);F.dodgeDir=Math.sign(+x[10]||0);F.hp=hp;D.hp[i]=hp;
    if(drop>.4){const big=drop>10;F.u.hitT=.2;B.shake=Math.max(B.shake||0,big?.32:.12);if(typeof sfx==='function')sfx('hit');}});
  for(const s of (p.k||[]).slice(0,12)){rtSpark(D,+s[0]||0,+s[1]||0,!!s[2]);sfxBattle('clash');}}
function mduReady(D){D.rt=true;D.phase='fight';D.t=0;D.ft=0;D.fa=rtFighter(D.a,0);D.fb=rtFighter(D.b,1);D.keys=new Set();D.msg='';for(const F of [D.fa,D.fb]){F.u.anim=null;F.u.moving=false;F.u.y=D.cy;F.nx=F.u.x;}UI.fieldDuelHud();}
// 구경하는 화면: 다음 소식이 올 때까지 부드럽게 잇는다
function mduView(D,dt){D.t+=dt;if(!D.fa)return;const k=1-Math.exp(-dt*16);
  if(D.phase==='fight'){D.ft+=dt;for(const F of [D.fa,D.fb]){const u=F.u,O=rtFoe(D,F).u,nx=F.nx==null?u.x:F.nx,dx=Math.abs(nx-u.x)>200?nx-u.x:(nx-u.x)*k;F.t+=dt;if(F.st==='block')F.blockT+=dt;u.x+=dx;u.y=D.cy;u.facing=Math.sign(O.x-u.x)||1;if(u.hitT>0)u.hitT=Math.max(0,u.hitT-dt);
      u.moving=Math.abs(dx)>.15&&['walk','block','dodge'].includes(F.st);if(u.moving)u.walk+=Math.abs(dx)*.045+dt;const pose={wind:.05,charge:.3,active:.6,recover:.85}[F.st];u.anim=pose!=null?{row:1,t:pose,dur:1}:F.st==='stagger'?{row:4,t:Math.min(.99,F.t/(F.stagD||.3)),dur:1}:null;}
    for(const s of D.sparks||[])s.t+=dt;if(D.sparks)D.sparks=D.sparks.filter(s=>s.t<.35);UI.rtDuelHudTick();}
  else if(D.phase==='end')mduCheer(D,dt);}
// 이긴 장수가 칼을 치켜든다 (계산하는 쪽이 결과를 알릴 때까지)
function mduCheer(D,dt){const W=D.win,L=W===D.a?D.b:D.a;if(!W)return;L.fallT=99;L.anim=null;L.hitT=0;W.hitT=0;W.moving=L.moving=false;W.facing=L.x>=W.x?1:-1;if(!W.anim&&D.t<1.6)W.anim={row:1,t:0,dur:.5,hitAt:1,done:true,fn:null};if(W.anim){W.anim.t+=dt;if(W.anim.t>=W.anim.dur)W.anim=null;}}

// ---------- 계산하는 쪽 ----------
{const _sd=startFieldDuel;startFieldDuel=function(){const had=B&&B.duel,r=_sd.apply(this,arguments),D=B&&B.duel;if(!D||had||!MP.on||B.spec.duelMode)return r;D.n=B.duelN=(B.duelN||0)+1;D.nsp=[];
  if(mduCo()){const i=D.a.sq.own,V=B.hm.list.find(v=>v.seat===i&&v.human&&!v.out);D.seat=V?i:MP.my;if(V)D.view=D.auto=true;for(const v of B.hm.list){v.st.ctrlTo=null;v.st.keys=null;}}
  UI.duelPick();UI.fieldDuelHud();return r;};}
{const _ft=fieldDuelTick;fieldDuelTick=function(dt){const D=B.duel;if(!mduFar(D)||D.a.dead||D.b.dead||D.a.fled||D.b.fled)return _ft.apply(this,arguments);
  if(D.phase==='ready'){MPB.skip=D.seat;try{rtDuelInit(D);}finally{MPB.skip=null;}D.at=performance.now();return;}
  if(D.phase==='fight')return mduView(D,dt);return _ft.apply(this,arguments);};}
// 겨루던 사람의 소식이 끊겼다: 여기서 컴퓨터가 이어서 겨룬다
function mduTake(D){if(!D||!mduFar(D))return;const nick=mpbNick(D.seat);D.seat=MP.my;D.view=false;D.auto=true;if(D.pz)B.paused=false;D.pz=null;toast(`${nick} 님의 소식이 끊겨 컴퓨터가 이어서 겨룹니다 (T: 내가 직접)`,3500);UI.fieldDuelHud();UI.battleHudTick(true);}
// 일기토 동안의 멈춤·빠르기는 겨루는 사람만 바꾼다
{const _bu=battleUpdate;battleUpdate=function(){const D=B&&B.duel;if(mduFar(D)){if(D.pz==null){D.pz=!!B.paused;D.sz=B.speed;}if(!!B.paused!==D.pz||B.speed!==D.sz){B.paused=D.pz;B.speed=D.sz;UI.battleHudTick(true);}if(D.phase==='fight'&&performance.now()-(D.at||0)>MDU_LATE)mduTake(D);}return _bu.apply(this,arguments);};}
// 결과 알림은 함께 싸우는 사람 모두에게
{const _ff=finishFieldDuel;finishFieldDuel=function(){MDU.fw=mduCo();try{return _ff.apply(this,arguments);}finally{MDU.fw=false;}};
 const _t=toast;toast=function(s){if(MDU.fw&&B&&B.hm&&s)for(const v of B.hm.list)if(v.human&&!v.out&&v.side===B.player)mpTo(v.seat,{t:'note',text:String(s)});return _t.apply(this,arguments);};}
{const _ex=mpbExec;mpbExec=function(m,V){const a=m.a||[],D=B.duel;
  if(m.f==='dst'){const p=a[0];if(!p||!D||D.seat!==V.seat||D.n!==p.n||D.phase!=='fight'||!D.fa)return;D.at=performance.now();mduApply(D,p);MPB.skip=V.seat;
    try{for(const t of (p.x||[]).slice(0,12))if(typeof t[2]==='string')addText(+t[0]||0,+t[1]||0,t[2].slice(0,60),t[3],t[4],mduNum(t[5]||1,.5,3));if(p.p===2&&(p.w===0||p.w===1)){D.hp[p.w]=Math.max(1,D.hp[p.w]);D.hp[1-p.w]=0;rtDuelEnd(D);}}finally{MPB.skip=null;}return;}
  if(m.f==='dans'){const K=MDU.ask;if(K&&K.id===a[0]&&K.seat===V.seat)K.end(!!a[1]);return;}
  if(m.f==='duel'){const no=t=>{V.sig='';mduNote(V.seat,t);};if(!mduCo()||B.phase!=='fight')return;if(D)return no('이미 일기토가 벌어지고 있습니다');if(UI.duelOn)return no('적장의 도전에 답하는 중이라 지금은 청할 수 없습니다');
    const g=B.units[a[0]],foe=B.units[a[1]];if(!g||!g.isGen||g.dead||g.fled||!g.sq||g.sq.own!==V.seat||!foe||!duelFoes(g).includes(foe))return no('지금은 그 장수와 겨룰 수 없습니다');
    mpbAs(V,[],null,()=>{const c=B.ctrl;B.ctrl=g;try{duelChallenge(foe);}finally{B.ctrl=c;}});V.sig='';return;}
  return _ex.apply(this,arguments);};}
{const _dr=mpbDrop;mpbDrop=function(i){if(B&&MDU.ask&&MDU.ask.seat===i)MDU.ask.end(null);if(B&&B.duel&&B.duel.seat===i)mduTake(B.duel);return _dr.apply(this,arguments);};}

// ---------- 적장의 도전: 그 장수를 맡은 사람에게 묻는다 ----------
{const _a=UI.battleDuelAsk;UI.battleDuelAsk=async function(foe,mine){if(!mduCo()||!coOn()||UI.duelOn)return _a.apply(this,arguments);const b=B,seat=mine.sq.own,V=B.hm.list.find(v=>v.seat===seat&&v.human&&!v.out);
  addText(foe.x,foe.y-100,`${foe.officer.name}: “${mine.officer.name}! 나와서 겨루어라!”`,'#fff6d0','#7a1d12',2);
  if(!V){if(seat!==MP.my)return;b.duelAsk=MP.my;try{return await _a.apply(this,arguments);}finally{b.duelAsk=null;}}
  const was=B.paused,id=++MDU.n;B.paused=true;UI.duelOn=true;b.duelAsk=seat;const v=await new Promise(res=>{const tm=setTimeout(()=>res(null),MDU_ASK);MDU.ask={id,seat,end:x=>{clearTimeout(tm);res(x);}};mpTo(seat,{t:'dask',id:B.mps&&B.mps.id,k:id,a:B.units.indexOf(foe),b:B.units.indexOf(mine)});});
  MDU.ask=null;UI.duelOn=false;b.duelAsk=null;if(B!==b||B.phase!=='fight')return;B.paused=was;UI.battleHudTick(true);
  if(v===null){addText(foe.x,foe.y-80,`${foe.officer.name}이(가) 기다리다 말머리를 돌렸다`,'#fff6d0','#323a4a',1.6);return;}
  if(!v){duelRefused(foe,mine);UI.battleSel();return;}UI.battleDuel(mine,foe,false);};}
{const _g=mpGotBattle;mpGotBattle=function(m,from){if(m.t!=='dask')return _g.apply(this,arguments);if(!B||!B.mpv||!B.mpv.play||B.mpv.id!==m.id||B.mpv.from!==from)return true;const foe=B.units[m.a],mine=B.units[m.b],b=B;if(!foe||!mine||!foe.officer||!mine.officer)return true;
  if(B.pickDuel)duelPickCancel();let done=false;const tm=setTimeout(()=>{if(!done){done=true;closeModal();}},MDU_ASK-3000);UI.duelAskDlg(foe,mine).then(v=>{if(done)return;done=true;clearTimeout(tm);if(B===b&&B.phase==='fight')mpbCmd('dans',[m.k,!!v]);});return true;};}

// ---------- 보는 쪽 · 멀리서 겨루는 쪽 ----------
// 내 장수로 청한다: 상대를 고른 뒤 계산하는 쪽에 알린다
function mduCall(dc,foe){if(!B.mpv.play||B.phase!=='fight'||B.duel)return;if(!foe)return dc();const g=B.ctrl&&!B.ctrl.dead?B.ctrl:[...B.sel].map(q=>canCmd(q)&&q.general&&!q.general.dead?q.general:null).find(Boolean);if(!g)return;mpbCmd('duel',[B.units.indexOf(g),B.units.indexOf(foe)]);B.duelCd=B.time+45;}
function mduGot(p){if(!p||!B||B.phase!=='fight'||!B.mpv)return;let D=B.duel;const a=B.units[p.a],b=B.units[p.b];if(!a||!b)return;if(D&&D.n!==p.n){mduShut();D=null;}
  const own=B.mpv.play&&p.s===MP.my;
  if(!D){const cx=+p.c[0]||0,cy=+p.c[1]||0;D=B.duel={n:p.n,a,b,mineAsked:!!p.q,cx,cy,R:250,phase:'approach',t:0,ft:0,hp:[100,100],round:0,log:[],last:null,pick:null,res:null,auto:!own,view:!own,seat:p.s<0?null:p.s,was:[a.officer,b.officer],nsp:[],txs:[],sn:0};
    a.officer=OFF(p.o[0])||a.officer;b.officer=OFF(p.o[1])||b.officer;/* 호위무사가 대신 나섰을 수 있다 */B.arrows=[];B.pickDuel=null;UI.duelPick();B.aim=null;B.ctrlTo=null;BI.keys.clear();sfx('warcry',{vol:1.2});sfxBattle('drum');UI.fieldDuelHud();}
  if(!D.view&&!own){/* 소식이 늦어 계산하는 쪽이 이어받았다 */D.view=D.auto=true;D.seat=p.s<0?null:p.s;if(D.phase==='end')D.phase='fight';toast('연결이 늦어져 일기토를 컴퓨터가 이어서 겨룹니다',3500);UI.fieldDuelHud();}
  if(p.p>=1&&!D.fa){if(own)rtDuelInit(D);else mduReady(D);}
  if(own||!D.fa)return;if(D.phase==='fight')mduApply(D,p);
  if(p.p===2&&D.phase!=='end'&&(p.w===0||p.w===1)){D.phase='end';D.t=0;D.win=p.w?D.b:D.a;D.hp[1-p.w]=0;sfx(p.w?'fall':'win');sfxBattle('drum');UI.fieldDuelHud();}}
function mduShut(){const D=B&&B.duel;if(!D||!B.mpv)return;B.duel=null;D.a.officer=D.was[0];D.b.officer=D.was[1];for(const u of [D.a,D.b]){u.fallT=0;u.hitT=0;u.anim=null;u.moving=false;}UI.fieldDuelHud();if(B.phase==='fight'){UI.battleSel();UI.battleSkills();UI.battleHudTick(true);}}
// 한 틀: 내가 겨루면 여기서 계산해 보내고, 아니면 구경한다
function mduFrame(rdt){const D=B.duel;if(!D)return;let dt=B.paused?0:Math.min(.05,rdt)*(B.speed||1);if(B.hitStop>0&&dt>0){B.hitStop-=Math.min(.05,rdt);dt*=.08;}
  if(D.view){mduView(D,dt);return;}if(!D.fa){D.t+=dt;return;}
  if(D.phase==='fight'){if(dt>0){MPB.tap=D.txs;try{rtDuelTick(dt);}finally{MPB.tap=null;}}}else mduCheerT(D,dt);
  D.sn-=rdt;if(D.phase==='end'?!D.sent:D.sn<=0){D.sn=.1;D.sent=D.phase==='end';mpbCmd('dst',[mduPack(D)]);}}
const mduCheerT=(D,dt)=>{D.t+=dt;mduCheer(D,dt);};
{const _sp=rtSpark;rtSpark=function(D,x,y,big){if(MP.on&&D&&D.nsp&&D.nsp.length<12)D.nsp.push([Math.round(x),Math.round(y),big?1:0]);return _sp.apply(this,arguments);};}
