/* ============================================================================
   함께 하기 ④ 전투
   - 싸움은 한 사람의 컴퓨터가 계산하고, 보는 사람에게는 움직임만 초당 여덟 번 보낸다 (관전 · 맞대결 모두).
   - 맞대결 · 함께 지휘: 계산하는 쪽이 다른 사람의 명령을 받아 그 사람 대신 내려 준다. 모두 배치를 마치면 시작한다.
     맞대결은 고르게 겨루도록 일기토·장수 직접 조종·멈춤·빠르기를 쓰지 않는다. 한 편끼리 함께 지휘할 때는 모두 쓴다 (일기토는 mpduel.js).
     한 편에 사람이 둘 이상이면 분대를 나누어 맡는다 (q.own = 맡은 자리, -1 = 컴퓨터). 분대는 서로 넘길 수 있다.
   B.mps: 내가 계산하는 싸움을 내보내는 상태 · B.mpv: 남이 계산하는 싸움을 보는 상태
   B.hm: 내가 계산하는 싸움에 낀 다른 사람들 {list:[{seat,side,human,auto,rdy,st,tx}],vs:맞대결인가} · B.cos: 지휘하는 사람들 [{seat,side,me}]
   ============================================================================ */
const MPB={wait:new Map(),n:0,subs:new Set(),rx:false,later:null,closed:null};
const MPB_DEPLOY=100,MPB_DEPLOY_CO=180;// 배치 시간(초): 맞대결 / 한 편끼리
const mpbMe=()=>MPB.rec?MPB.rec.seat:MP.my,mpbNick=i=>(mpSeat(i)||{}).nick||'상대';
const mpbMates=()=>(B.cos||[]).filter(c=>c.side===B.player&&c.seat!==mpbMe()).map(c=>mpbNick(c.seat)).join(', ');
const mpbRule=()=>B.hm?B.hm.vs:B.mpv?B.mpv.rule||!B.mpv.play:false;// 맞대결 규칙으로 싸우는가
const coTag=q=>coOn()&&q.side===B.player&&q.own>=0&&!canCmd(q)?mpbNick(q.own).slice(0,5)+'·':'';// 다른 사람이 맡은 분대 머리표
const mpRng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
function mpSpecOut(sp){const side=d=>({...d,officers:(d.officers||[]).map(o=>o.id),allies:(d.allies||[]).map(side)});const o={};for(const k of Object.keys(sp))if(!['region','from','att','def','_mpv','_hm'].includes(k)&&typeof sp[k]!=='function')o[k]=sp[k];return mpClone({...o,region:sp.region.id,from:sp.from&&sp.from.id||null,att:side(sp.att),def:side(sp.def)});}
function mpSpecIn(s){const side=d=>{const x={...d,officers:(d.officers||[]).map(OFF).filter(Boolean)};if(d.allies&&d.allies.length)x.allies=d.allies.map(side);else delete x.allies;return x;};return {...s,region:s.meet?meetRegion(s.meet.x,s.meet.y,s.meet.sea):R(s.region),from:s.from?R(s.from):null,att:side(s.att),def:side(s.def)};}

// ---------- 누가 치를까 ----------
// 그 싸움에 몸소 낀 사람들. 같은 나라 사람이 둘 이상 끼었으면 모두
const mpbIn=(spec,i)=>{const n=mpSeatVal(i,'player'),me=OFF(mpSeatVal(i,'me'));return !!me&&me.status==='active'&&(spec.att.nation===n&&spec.att.officers.some(o=>o.id===me.id)||spec.def.nation===n&&(spec.def.officers.some(o=>o.id===me.id)||!spec.meet&&spec.region.id===me.location&&!me.marching&&!me.travel));};
const mpbCrew=(spec,who)=>{const C=[];for(const i of who){const L=mpSeatsOf(mpSeatVal(i,'player')).filter(j=>mpbIn(spec,j));for(const j of L.length>1?L:[i])if(!C.includes(j))C.push(j);}return C;};
async function mpBattle(spec,who,runner){const L=mpbCrew(spec,who).filter(i=>!mpSeat(i).gone);if(!L.length)return autoBattle(spec);
  if(L.length===1){const i=L[0];return await(i===MP.my?runner(spec):mpbAway(i,{t:'battle',spec:mpSpecOut(spec)},spec))||autoBattle(spec);}
  return await mpbVs(spec,L)||autoBattle(spec);}/* 결과 없이 끊긴 싸움은 계산으로 치른다 */
// 다른 사람 컴퓨터에 맡기고 결과를 기다린다
function mpbAway(i,m,spec){const id=++MPB.n;return new Promise(res=>{MPB.wait.set(id,{seat:i,spec,res});mpSend(i,{...m,id});});}
const mpbSide=(spec,i)=>spec.att.nation===mpSeatVal(i,'player')?0:1;
async function mpbVs(spec,L){const out=mpSpecOut(spec),id=++MPB.n,side=i=>mpbSide(spec,i);
  const vote=i=>i===MP.my?mpbVsAsk(spec,L):new Promise(res=>{MPB.wait.set('v'+id+'/'+i,{seat:i,res});mpSend(i,{t:'vsask',id,spec:out,L});setTimeout(()=>{if(MPB.wait.delete('v'+id+'/'+i))res('auto');},70000);});
  const V=await Promise.all(L.map(vote)),live=L.filter(i=>!mpSeat(i).gone),dir=live.filter(i=>V[L.indexOf(i)]==='direct');
  if(!dir.length){const r=autoBattle(spec),t=`⚔ ${spec.region.displayName} 전투: ${r.winner==='att'?spec.att.nation:spec.def.nation} 승리`;for(const i of live)i===MP.my?toast(t,4000):mpSend(i,{t:'note',text:t});return r;}
  // 맡긴 사람의 몫: 한 편에 직접 지휘하는 사람이 있으면 그 사람이 모두, 없으면 컴퓨터가
  const sim=dir.includes(MP.my)?MP.my:dir[0],me=i=>mpSeatVal(i,'me'),list=live.filter(i=>i!==sim&&(dir.includes(i)||!dir.some(j=>side(j)===side(i)))).map(i=>({seat:i,side:side(i),human:dir.includes(i),me:me(i)})),hm={me:me(sim),list};
  if(MP.vs){MP.vs.at=sim;MP.vs.s=[sim,...list.map(v=>v.seat)];mpWarNews();}let r;
  if(sim===MP.my)r=await mpbVsRun(spec,side(sim),hm);else{const shut=list.some(v=>v.seat===MP.my)?new Promise(res=>{MPB.closed=res;}):null;r=await mpbAway(sim,{t:'vsgo',spec:out,side:side(sim),hm},spec);if(shut&&B&&B.mpv)await Promise.race([shut,new Promise(res=>setTimeout(res,30000))]);if(B&&B.mpv)closeBattle();MPB.closed=null;}
  return r;}
async function mpbVsRun(spec,side,hm){$('busy').hidden=true;if(hm&&hm.list.length)spec._hm=hm;else delete spec._hm;const r=await runBattle(spec,side);delete spec._hm;$('busy').hidden=false;return r;}
// 맞대결이나 함께 싸울 전투가 다가왔다: 직접 지휘할지 (1분 안에)
function mpbVsAsk(spec,L){if(B&&B.mpv)closeBattle();/* 앞 싸움의 결과를 아직 보고 있으면 닫는다 */const my=G.player,me=spec.att.nation===my?0:1,foe=me?spec.att.nation:spec.def.nation,nat=i=>mpSeatVal(i,'player'),mates=(L||[]).filter(i=>i!==MP.my&&nat(i)===my),foes=(L||[]).filter(i=>nat(i)===foe);
  if(!foes.length){const c=watchCfg().join;if(c==='direct'||c==='auto')return Promise.resolve(c);}
  return new Promise(res=>{const t0=Date.now(),nm=a=>a.map(i=>esc(mpbNick(i))).join(', ');$('busy').hidden=true;let done=false;const end=v=>{if(done)return;done=true;clearInterval(iv);closeModal();$('busy').hidden=false;res(v);};
  const side=(d,c)=>`<div class="side-box ${c}" style="border-color:${NATIONS[d.nation].color}"><b style="font-size:17px;color:${NATIONS[d.nation].color}">${d.nation}</b> ${c?'수비':'공격'}<br>병력 <b>${fmt(troopsSum(d.troops))}</b>명<br><span class="small">${d.officers.map(o=>esc(o.name)).join(', ')||'지휘관 없음'}</span>${lateNote(d)}</div>`;
  const both=mates.length?`🤝 ${nm(mates)} 님도 직접 지휘를 고르면 <b>분대를 나누어 함께 지휘합니다</b>. 내 인물의 분대는 내가 맡고, 나머지는 고르게 나눕니다 (서로 넘길 수 있습니다). 한 사람만 고르면 그 사람이 모두 지휘합니다.`:'';
  modal(`<h2>⚔ ${foes.length?nm(foes)+' 님과의 싸움!':esc(spec.region.displayName)+' 전투'}</h2><p>${foes.length?esc(spec.region.displayName)+' — ':''}${spec.meet?whyFight(spec):me===0?'우리가 공격합니다':(foes.length?'상대가':'적이')+' 쳐들어왔습니다'}${seaTag(spec)}${mates.length?` · <b style="color:#9fe08a">${nm(mates)} 님과 함께</b>`:''}</p><div class="vs">${side(spec.att,'')}<div class="mid">VS</div>${side(spec.def,'r')}</div><p class="small muted">${both}${foes.length?`${both?'<br>':''}한 사람이라도 직접 지휘를 고르면 전장에서 겨룹니다. 아무도 맡지 않은 군대는 컴퓨터가 지휘합니다.`:''} <b id="mp-vt"></b></p><div class="modal-btns"><button data-v="auto">${foes.length||!mates.length?'컴퓨터에게 맡기기':'맡기기'}</button><button class="primary" data-v="direct">직접 지휘</button></div>`,box=>box.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>end(b.dataset.v)));
  const iv=setInterval(()=>{const l=60-Math.floor((Date.now()-t0)/1000),e=$('mp-vt');if(e)e.textContent=`${l}초 뒤에는 직접 지휘로 봅니다`;if(l<=0||!MP.on)end('direct');},500);});}
function mpBattleGone(i){for(const [id,w] of [...MPB.wait])if(w.seat===i){MPB.wait.delete(id);w.res(w.spec?autoBattle(w.spec):'auto');}
  MPB.subs.delete(i);if(!B)return;mpbDrop(i);if(B.mpv&&B.mpv.from===i){toast('싸움을 보여 주던 상대와 끊겼습니다',3500);closeBattle();}}

// 함께 지휘하던 사람이나 맞대결 상대가 나갔다: 같은 편이 있으면 그 사람이, 없으면 컴퓨터가 이어서 지휘한다
function mpbDrop(i){const H=B&&B.hm,V=H&&H.list.find(v=>v.seat===i&&!v.out);if(!V)return;V.out=true;V.human=false;V.rdy=true;V.st.ctrl=null;B.cos=B.cos.filter(c=>c.seat!==i);
  const L=B.cos.filter(c=>c.side===V.side),to=L.length?(L.find(c=>c.seat===MP.my)||L[0]).seat:-1;for(const q of B.squads)if(q.own===i)q.own=to;
  addText(B.cam.x,B.cam.y,`${mpbNick(i)} 님의 연결이 끊겨 ${to<0?'컴퓨터가 대신 지휘합니다':to===MP.my?'내가 그 분대까지 지휘합니다':mpbNick(to)+' 님이 그 분대까지 지휘합니다'}`,'#fff','#7a1d12',1.6);mpbOwnFix();if(H.ready)startFight();}
// 맡은 분대가 달라졌을 때 화면을 맞춘다
function mpbOwnFix(){if(!B||!B.sides||B.phase==='loading'||B.phase==='end')return;for(const q of [...B.sel])if(!canPick(q))B.sel.delete(q);if(B.ctrl&&!canCmd(B.ctrl.sq))releaseControl();UI.battleSkills();UI.battleRoster();UI.battleSel();}
// 한 편의 분대를 지휘하는 사람들에게 나눈다: 제 인물의 분대와 제게 딸린 분대는 제가, 나머지는 병과마다 고르게
function mpbShare(){for(const q of B.squads)q.own=-1;for(const s of [0,1]){const C=B.cos.filter(c=>c.side===s),S=B.squads.filter(q=>q.side===s&&(!q.ally||B.spec.allyCmd));if(!C.length)continue;if(C.length===1){for(const q of S)q.own=C[0].seat;continue;}
  const sum={},by={},men=q=>Math.max(1,q.units.length),kind=q=>q.ship?'ship':q.machine?'mach':SQ_GRP(q);for(const c of C)sum[c.seat]=0;
  const give=(q,i)=>{q.own=i;sum[i]+=men(q);const k=kind(q)+'/'+i;by[k]=(by[k]||0)+men(q);},least=q=>{const v=c=>sum[c.seat]+(q?(by[kind(q)+'/'+c.seat]||0)*.7:0);return C.slice().sort((a,b)=>v(a)-v(b))[0].seat;};
  const gen=S.filter(q=>q.general).sort((a,b)=>ST(b.general.officer,'lead')-ST(a.general.officer,'lead')),mine=o=>o&&C.find(c=>c.me===o.id);
  for(const q of gen){const c=mine(q.general.officer);if(c)give(q,c.seat);}for(const q of S)if(q.own<0){const c=mine(q.cmdO);if(c)give(q,c.seat);}
  for(const q of gen)if(q.own<0)give(q,least());
  for(const q of S.filter(q=>q.own<0).sort((a,b)=>men(b)-men(a))){const g=q.cmdO&&gen.find(x=>x.general.officer===q.cmdO);give(q,g&&sum[g.own]<=Math.min(...Object.values(sum))*1.25?g.own:least(q));}}}
// 분대 넘기기 (제 인물이 이끄는 분대는 빼고). 받는 사람에게 알린다
function mpbGive(qs,to,from){const a=B.cos.find(c=>c.seat===from),b=B.cos.find(c=>c.seat===to);if(!a||!b||a===b||a.side!==b.side)return 0;const L=qs.filter(q=>q&&q.own===from&&!(q.general&&q.general.officer.id===a.me));if(!L.length)return 0;
  const V=B.hm.list.find(v=>v.seat===from);for(const q of L){q.own=to;q.follow=false;if(V&&V.st.ctrl&&V.st.ctrl.sq===q)V.st.ctrl=null;if(B.ctrl&&B.ctrl.sq===q)releaseControl();}
  const t=`🤝 ${mpbNick(from)} 님이 분대 ${L.length}개를 맡겼습니다 (${L.map(q=>q.name).slice(0,4).join(', ')}${L.length>4?' …':''})`;if(to===MP.my)toast(t,3500);else mpTo(to,{t:'note',text:t});mpbOwnFix();return L.length;}
async function mpbGiveAsk(){if(!coOn())return;const C=B.cos.filter(c=>c.side===B.player&&c.seat!==MP.my),qs=[...B.sel].filter(q=>canCmd(q)&&aliveUnits(q).length&&!(q.general&&q.general.officer.id===G.me));
  if(!qs.length)return toast('넘길 분대를 먼저 고르세요 (내 인물이 이끄는 분대는 넘길 수 없습니다)',3000);
  const to=C.length>1?await ask('분대 넘기기',`고른 분대 ${qs.length}개를 누구에게 맡길까요?`,[{label:'그만두기',value:-1},...C.map(c=>({label:mpbNick(c.seat)+' 님',value:c.seat}))]):C[0].seat;if(to==null||to<0||!B||B.phase==='end')return;
  if(B.mpv){B.sel=new Set(qs);if(B.phase==='deploy')mpbDep(true);mpbCmd('give',[to]);}else mpbGive(qs,to,MP.my);toast(`🤝 ${mpbNick(to)} 님에게 분대 ${qs.length}개를 넘겼습니다`,2500);}

function mpGotBattle(m,from){switch(m.t){
  case 'battle':(async()=>{let r;const sp=mpSpecIn(m.spec);try{r=await battleRunner(sp);}catch(e){console.error(e);r=autoBattle(sp);}mpbDone(m.id,r);})();return true;
  case 'vsgo':(async()=>{let r;const sp=mpSpecIn(m.spec);try{r=await mpbVsRun(sp,m.side,m.hm);}catch(e){console.error(e);r=autoBattle(sp);}mpbDone(m.id,r);})();return true;
  case 'vsask':mpbVsAsk(mpSpecIn(m.spec),m.L).then(v=>mpSend(0,{t:'vsv',id:m.id,v}));return true;
  case 'vsv':{const k='v'+m.id+'/'+from,w=MPB.wait.get(k);if(w){MPB.wait.delete(k);w.res(m.v==='direct'?'direct':'auto');}return true;}
  case 'bres':{const w=MPB.wait.get(m.id);if(w&&w.seat===from){MPB.wait.delete(m.id);w.res(m.res);}return true;}
  case 'note':toast(m.text,4000);return true;
  case 'see':MPB.subs.add(from);if(mpbOwn())mpbSendSet(from);else mpTo(from,{t:'seew'});return true;
  case 'unsee':MPB.subs.delete(from);return true;
  case 'seew':toast('상대가 아직 싸움을 고르는 중입니다. 시작되면 바로 보여 드립니다',3500);return true;
  case 'bkey':if(mpbOwn())B.mps.key=true;return true;
  case 'bset':mpbOpen(m,from);return true;
  case 'bs':if(B&&B.mpv&&B.mpv.id===m.id&&B.mpv.from===from)mpbRead(m);return true;
  case 'bend':if(B&&B.mpv&&B.mpv.id===m.id&&B.mpv.from===from)mpbEnd(m);return true;
  case 'bcmd':{const V=B&&B.hm&&B.mps&&B.mps.id===m.id&&B.hm.list.find(v=>v.seat===from&&v.human);if(V)mpbExec(m,V);return true;}
  }return false;}
// 싸우는 동안 달라진 것(사로잡은 장수의 상처, 경험 등)을 먼저 보내고 결과를 보낸다
function mpbDone(id,r){mpFlush();mpSend(0,{t:'bres',id,res:mpClone(r)});}
function mpWatchAsk(i){MPI.waitOK=true;mpTo(i,{t:'see'});toast('👁 상대의 싸움을 보러 갑니다…',2000);mpWaitDraw();}
function mpbMonthEnd(){MPB.subs.clear();MPI.waitOK=false;if(B&&B.mpv)closeBattle();}
// 달이 끝나 새 세계가 왔는데 아직 맞대결 결과를 보는 중이면, 다 본 뒤에 펼친다
function mpbHold(m,from){if(!B||!B.mpv)return false;if(B.mpv.play&&B.phase==='end'&&!MPB.later){const go=MPB.later=()=>{if(MPB.later!==go)return;MPB.later=null;if(B&&B.mpv)closeBattle();mpGot(m,from);};setTimeout(go,30000);return true;}closeBattle();return false;}

// ---------- 같은 전장 만들기 ----------
{const _rb=runBattle;runBattle=function(spec,side){if(MP.on&&MPI.waitR&&MP.phase==='act'&&!spec._mpv){mpCancelReady();toast('싸움을 시작해 이달 일을 다시 이어 갑니다. 끝나면 「다음 달로」를 다시 누르세요',3500);}if(MP.on&&!spec.duelMode&&!spec.hunt&&spec.mpSeed==null)spec.mpSeed=Math.random()*2147483647|0;const p=_rb.apply(this,arguments);if(B&&spec._hm){const h=spec._hm;B.hm={list:h.list.map(v=>({...v,rdy:!v.human,auto:false,out:false,st:{},tx:[],sig:''})),ready:false,go:false,vs:h.list.some(v=>v.side!==side)};B.cos=[{seat:MP.my,side,me:h.me},...h.list.filter(v=>v.human).map(v=>({seat:v.seat,side:v.side,me:v.me}))];}return p;};}
{const _bf=buildField;buildField=function(){const sd=B.spec.mpSeed;if(sd==null)return _bf.apply(this,arguments);const v=B.spec._mpv,r=Math.random;if(v){B.weather=v.weather;B.tod=v.tod;B.winter=v.winter;}Math.random=mpRng(sd);try{return _bf.apply(this,arguments);}finally{Math.random=r;}};}
{const _ba=buildArmies;buildArmies=function(){if(B.spec._mpv)return mpbBuild(B.spec._mpv);const r=_ba.apply(this,arguments);if(B.hm)mpbShare();return r;};}
{const _ad=autoDeploy;autoDeploy=function(){if(B.spec._mpv)return;return _ad.apply(this,arguments);};}
const mpbOwn=()=>{if(!MP.on||!B||B.mpv||!B.sides||B.spec.mpSeed==null||B.phase==='loading'||B.phase==='end')return null;if(!B.mps)B.mps={id:MP.my+'-'+B.spec.mpSeed,sent:new WeakSet(),ls:[],tx:[],sy:[],t:0,n:0};return B.mps;};
const mpbPlain=q=>{const p={};for(const k in q){const v=q[k];if(v===null||typeof v==='number'||typeof v==='string'||typeof v==='boolean')p[k]=v;}return p;};
function mpbSet(){const si=new Map(B.squads.map((q,i)=>[q,i])),ui=new Map(B.units.map((u,i)=>[u,i]));return mpClone({fig:B.fig,weather:B.weather,tod:B.tod,winter:B.winter,nb:B.bridges.length,
  sides:B.sides.map(S=>({...mpbPlain(S),officers:S.officers.map(o=>o.id),moraleWhy:S.moraleWhy,passive:[...S.passive],skillList:S.skillList.map(x=>({o:x.o.id,k:x.k,ally:x.ally})),cd:S.cd,gearAll:S.gearAll,gearUsed:S.gearUsed})),
  sq:B.squads.map(q=>({p:mpbPlain(q),ut:q.ut,el:q.elite?{icon:q.elite.icon,name:q.elite.name}:null,g:q.general?ui.get(q.general):-1,c:q.cmdO?q.cmdO.id:0})),
  u:B.units.map(u=>[si.get(u.sq),u.sprite,u.isGen?1:0,u.size,u.mounted?1:0,u.mhp,u.machine||0,u.ship?1:0,u.officer?u.officer.id:0,u.id,Math.round(u.x),Math.round(u.y),u.officer?u.officer.name:0])});}
function mpbSendSet(i){const S=mpbOwn();if(!S)return;const v=B.hm&&B.hm.list.find(v=>v.seat===i);S.key=true;S.lad=0;mpTo(i,{t:'bset',id:S.id,seed:B.spec.mpSeed,spec:mpSpecOut(B.spec),set:mpbSet(),play:!!(v&&v.human),side:v?v.side:0,mine:!!v,vs:!B.hm||B.hm.vs,cos:v&&v.human?B.cos:null,go:B.phase==='fight'});}
const mpbOff=(id,name,sp)=>OFF(id)||{id,name:name||'?',sprite:sp,stats:{lead:50,war:50,int:50,pol:50,cha:50},status:'active',skills:[],items:[]};
function mpbBuild(m){B.fig=m.fig;const offs=new Map(),O=(id,n,sp)=>{if(!offs.has(id))offs.set(id,mpbOff(id,n,sp));return offs.get(id);};
  for(const x of m.u)if(x[8])O(x[8],x[12],x[1]);
  B.sides=m.sides.map(S=>({...S,officers:S.officers.map(id=>O(id)),passive:new Set(S.passive),skillList:S.skillList.map(x=>({...x,o:O(x.o)})),machines:[]}));
  B.squads=m.sq.map(d=>({...d.p,ut:d.ut,elite:d.el,units:[],general:null,target:null,aimSq:null,amove:null,cmdO:d.c?O(d.c):null}));
  B.units=m.u.map(x=>{const sq=B.squads[x[0]],u={id:x[9],side:sq.side,sq,sprite:x[1],isGen:!!x[2],type:sq.type,x:x[10],y:x[11],nx:x[10],ny:x[11],hp:x[5],mhp:x[5],dead:false,fled:false,target:null,anim:null,walk:Math.random()*4,facing:sq.side?-1:1,fy:1,hitT:0,fallT:0,size:x[3],mounted:!!x[4],pose:0,moving:false,vx:0,vy:0,spd:0,machine:x[6]||undefined,ship:!!x[7],officer:x[8]?O(x[8]):undefined,atkT:0,rcdT:0,sway:0,kbx:0,kby:0};sq.units.push(u);if(u.machine)B.sides[sq.side].machines.push(u);return u;});
  m.sq.forEach((d,i)=>{if(d.g>=0)B.squads[i].general=B.units[d.g];});if(m.nb&&B.river)buildBridges(m.nb);}

// ---------- 내보내기 ----------
const MPB_A=(()=>{let s='';for(let c=35;c<127;c++)if(c!==60&&c!==62&&c!==92)s+=String.fromCharCode(c);return s;})(),MPB_I=Object.fromEntries([...MPB_A].map((c,i)=>[c,i]));
const mpbE=v=>{v=clampN(Math.round(v)||0,0,7920);return MPB_A[Math.floor(v/89)]+MPB_A[v%89];},mpbD=(s,i)=>MPB_I[s[i]]*89+MPB_I[s[i+1]];
const MPB_ORD=['hold','move','attack','retreat'],MPB_FM=['line','square','wedge','loose'];
const mpbTo=()=>{const L=new Set(MPB.subs);if(B.hm)for(const v of B.hm.list)if(!v.out)L.add(v.seat);return [...L].filter(i=>i!==MP.my&&!mpSeat(i).gone);};
function mpbStream(rdt){const S=mpbOwn();if(!S)return;const L=mpbTo();for(const i of L)if(!(S.told=S.told||new Set()).has(i)){S.told.add(i);mpbSendSet(i);}if(!L.length){S.tx=[];S.sy=[];return;}
  S.t-=rdt;if(S.t>0)return;S.t=.12;S.n++;if(S.key){S.key=false;S.add=B.lateAdd||null;S.ls=[];S.sig={};S.n=0;S.lad=0;S.resend=true;if(B.hm)for(const v of B.hm.list)v.sig='';}const m={t:'bs',id:S.id,T:Math.round(B.time*100)/100,ph:B.phase};if(S.add){m.add=S.add;S.add=null;}let u='';
  B.units.forEach((x,i)=>{let f=(x.dead?1:0)|(x.fled?2:0)|(x.moving?4:0)|(x.facing<0?8:0)|(x.fy<0?16:0)|(x.fallT>0?32:0)|(x.hitT>0?64:0)|(x.desert?128:0)|(x.target&&!x.target.dead?256:0)|(x.burnT>0?512:0);f+=1024*(x.dead?Math.min(5,x.pose||0):x.anim?Math.min(5,x.anim.row):6);
    const s=mpbE(x.x)+mpbE(x.y)+mpbE(f)+MPB_A[clampN(Math.ceil((x.hp||0)/(x.mhp||1)*88),0,88)];if(S.ls[i]!==s){S.ls[i]=s;u+=mpbE(i)+s;}});if(u)m.u=u;
  const na=[];for(const a of B.arrows)if(!S.sent.has(a)){S.sent.add(a);const shot=[a.x,a.y,a.z,a.vx,a.vy,a.vz].map(Math.round).concat(a.fire?1:0,a.gun?2:a.bolt?1:0);if(a.gun&&a.src)shot.push(Math.round(a.src.x),Math.round(a.src.y),a.src.facing<0?-1:1,a.src.motionY||0);else if(a.hwacha)shot.push(1,Math.round(a.launchDX||0),Math.round(a.launchDY||0),B.units.indexOf(a.src));na.push(shot);}if(na.length)m.a=na.slice(0,120);
  const ns=[];for(const a of B.stones)if(!S.sent.has(a)){S.sent.add(a);ns.push([a.x,a.y,a.z,a.vx,a.vy,a.vz].map(Math.round).concat(a.fire?1:0));}if(ns.length)m.st=ns;
  if(S.tx.length)m.x=S.tx.splice(0);if(S.sy.length)m.sy=S.sy.splice(0);
  if(S.n%3===0){const si=new Map(B.squads.map((q,i)=>[q,i]));S.sig=S.sig||{};const put=(k,v)=>{const j=JSON.stringify(v);if(S.sig[k]!==j){S.sig[k]=j;m[k]=v;}};
    put('q',B.squads.map(q=>[Math.max(0,MPB_ORD.indexOf(q.order)),q.tx==null?-1:Math.round(q.tx),q.ty==null?-1:Math.round(q.ty),q.target?si.get(q.target):-1,Math.round(q.morale),(q.routed?1:0)|(q.fire?2:0)|(q.stay?4:0)|(q.follow?8:0)|(q.keepF?16:0)|(q.confT>0?32:0)|(q.lockT>0?64:0)|(q.boostT>0||q.chargeT>0?128:0),Math.max(0,MPB_FM.indexOf(q.formation)),Math.round((q.dir||0)*100),q.ladN||0].concat(B.sea?[Math.round(q.x),Math.round(q.y),q.boat&&q.boat.bf||1]:[])));
    put('s',B.sides.map(x=>({r:Math.round(x.rally||0),f:x.food==null?null:Math.round(x.food),v:!!x.starve,c:Object.fromEntries(Object.entries(x.cd).map(([k,v])=>[k,Math.ceil(Math.max(0,v))]))})));
    put('f',B.fires.map(f=>[Math.round(f.x),Math.round(f.y)]));if(B.segs.length)put('g',B.segs.map(x=>x.dead?-1:Math.round(x.hp)));if(B.bridges.length)put('b',B.bridges.map(x=>x.dead?-1:Math.round(x.hp)));if(B.keep)put('k',[Math.round(B.keep.cap*10)/10,B.keep.A,B.keep.D]);
    if(B.sls)put('l',B.sls.map(l=>[l.dock.x,l.dock.y,l.fx,l.fy,l.n.x*100,l.n.y*100,l.y,l.dead?-1:l.hp].map(Math.round)));
    if(B.hm){put('o',B.squads.map(q=>q.own));put('c',B.cos.map(c=>[c.seat,c.side,c.me]));put('w',[B.paused?1:0,B.speed]);}
    put('d',B.duel?B.duel.n||1:0);put('z',[...B.duelDone||[]].map(u=>B.units.indexOf(u)));put('e',B.duelAsk==null?0:B.duelAsk+1);}
  if(B.duel)m.D=mduPack(B.duel);
  const H=B.hm;for(const i of L){const V=H&&H.list.find(v=>v.seat===i);if(!V){mpTo(i,m);continue;}const x={...m};
    if(S.n%3===0){const st=V.st,v=[H.ready&&H.list.every(o=>o===V||o.rdy)?1:0,V.rdy?1:0,B.phase==='deploy'?Math.max(0,Math.ceil((H.dl-performance.now())/1000)):0,Object.fromEntries(Object.entries(st.ccd||{}).map(([k,v])=>[k,Math.max(0,Math.ceil(v))])),Math.round((st.tacCd||0)*10)/10,Math.max(0,Math.ceil((st.duelCd||0)-B.time))],j=JSON.stringify(v);if(j!==V.sig){V.sig=j;x.v=v;}}
    if(V.tx.length){x.x=(m.x||[]).concat(V.tx);V.tx=[];}mpTo(i,x);}}
{const _at=addText;addText=function(x,y,s,c,bg,big=1){if(!B)return;const S=B.mps,priv=/^#334/.test(bg||'');const row=[Math.round(x),Math.round(y),s,c,bg,big];if(MPB.tap&&MPB.tap.length<12)MPB.tap.push(row);if(MPB.skip!=null)row.push(MPB.skip);if(MPB.rx&&priv){if(MPB.rec)MPB.rec.tx.push(row);return;}_at.apply(this,arguments);if(S&&!priv&&S.tx.length<30){row[2]=B.texts[B.texts.length-1].s;S.tx.push(row);}};}
{const _ws=warSay;warSay=function(u,text,ms){_ws.apply(this,arguments);if(B&&B.mps&&u&&text&&B.mps.sy.length<8)B.mps.sy.push([B.units.indexOf(u),(B.says[B.says.length-1]||{}).s||text]);};}
{const _fb=finishBattle;finishBattle=function(winner,why){const S=mpbOwn(),L=S?mpbTo():[];if(S&&B.phase!=='end'){S.t=0;mpbStream(0);}const r=_fb.apply(this,arguments);if(S&&B&&B.phase==='end'&&!S.done){S.done=true;const m={t:'bend',id:S.id,winner,why:why||null,res:mpClone(B.result)};for(const i of L)mpTo(i,m);}return r;};}
{const _cb=closeBattle;closeBattle=function(){if(!B)return;const S=B.mps,v=B.mpv;if(v)mduShut();if(MDU.ask)MDU.ask.end(null);if(S&&!S.done){S.done=true;for(const i of mpbTo())mpTo(i,{t:'bend',id:S.id,skip:true});}if(v&&!v.end)mpTo(v.from,{t:'unsee'});const res=B.resolve;if(!res)B.resolve=()=>{};mpOff('mp-bt');const e=$('battle');if(e){e.classList.remove('mp-live');e.classList.remove('mp-co');e.classList.remove('dueling');}
  const r=_cb.apply(this,arguments);if(v){if(MPB.closed)MPB.closed();if(MPB.later)MPB.later();if(MP.on&&MP.phase==='month')$('busy').hidden=false;}return r;};}

// ---------- 남의 싸움 보기 ----------
function mpbOpen(m,from){if(B){if(!B.mpv||B.mpv.id===m.id){if(!B.mpv)mpTo(from,{t:'unsee'});return;}closeBattle();}closeModal();$('busy').hidden=true;const spec=mpSpecIn(m.spec);spec._mpv=m.set;spec.mpSeed=m.seed;runBattle(spec,m.side,m.play?{}:{watch:true,mine:!!m.mine});B.mpv={id:m.id,from,play:!!m.play,rule:!!m.vs,T:0,first:true};if(m.play&&m.cos)B.cos=m.cos;$('battle').classList.add(m.play&&!m.vs?'mp-co':'mp-live');mpOff('mp-wait');}
function mpbEnd(m){const v=B.mpv;v.end=true;mduShut();if(m.skip||B.phase==='loading'){B.result=m.res||null;closeBattle();return;}B.phase='end';B.winner=m.winner;B.why=m.why;B.result=m.res;if(typeof battleAmbience==='function')battleAmbience(null);startEndFx(m.winner,m.why);const me=B;setTimeout(()=>{if(B!==me)return;if(v.play)UI.battleResult(m.res);else setTimeout(()=>{if(B===me)closeBattle();},1500);},2800);}
const MPB_FOE={dead:false};
// 보는 쪽 화면의 총구 섬광·연기와 화차 발사 동작 (계산하는 쪽의 gunShoot·hwachaShot과 같은 모양)
function mpbShotFx(a,gun,hw){if(B.fx.length>260)return;
  if(gun&&a.length>10){const up=a[11]||0,ax=up?0:a[10],x=a[8]+ax*34,y=a[9]-28+up*10;if(B.fx.some(f=>f.k==='flash'&&f.t<.05&&f.x===x&&f.y===y))return;/* 총통은 한 번에 여러 발 */
    B.fx.push({k:'flash',x,y,t:0,dur:.16,size:36},{k:'powderSmoke',x,y,t:-.04,dur:.72,size:48,dx:ax*15,dy:up*6-12});}
  else if(hw){const u=B.units[a[11]];if(!u||u.dead)return;if(!u.anim)u.anim={row:1,t:0,dur:1.12};
    if(!(u.flareT>B.time)){u.flareT=B.time+.27;const p=hwachaRackOrigin(u);B.fx.push({k:'rocketFlare',x:p.x,y:p.y,t:0,dur:.23,size:57,flip:u.facing<0},{k:'powderSmoke',x:p.x,y:p.y,t:-.08,dur:.83,size:62,dx:u.facing*9,dy:-17});}}}
function mpbRead(m){const v=B.mpv;if(B.phase==='loading'||B.phase==='end')return;v.T=m.T;v.at=performance.now();
  const start=m.ph==='fight'&&B.phase==='deploy';if(start){B.phase='fight';B.time=m.T;if(v.play){sfxBattle('horn');addText(BW/2,BH*.3,'전투 시작!','#fff3c4','#7a3b13',2);}for(const q of B.squads){q.order='hold';q.tx=null;}UI.battleHud(true);if(v.play&&coOn()){B.scopeMsg=`🤝 함께 지휘: 내 분대 ${B.squads.filter(canCmd).length}개 — 나머지는 ${mpbMates()} 님이 지휘합니다`;addText(BW/2,BH*.3+60,B.scopeMsg,'#fff6d0','#3d4a2a',4.5);}
    if(v.play&&!v.rule){const g=B.squads.filter(q=>q.general&&canCmd(q)).map(q=>q.general),me=g.find(u=>u.officer.id===G.me)||g[0];if(me)takeControl(me.officer);}}
  const own=q=>v.play&&B.phase==='deploy'&&canCmd(q),du=u=>B.duel&&B.duel.fa&&(u===B.duel.a||u===B.duel.b);// 배치 중에는 내 분대를 내 화면에서 정한다
  if(m.u)for(let i=0;i<m.u.length;i+=9){const u=B.units[mpbD(m.u,i)];if(!u||own(u.sq))continue;const x=mpbD(m.u,i+2),y=mpbD(m.u,i+4),f=mpbD(m.u,i+6),row=Math.floor(f/1024),hp=MPB_I[m.u[i+8]]/88;
    u.nx=x;u.ny=y;if(du(u)){u.hp=hp*u.mhp;if(f&1&&!u.dead){u.dead=true;u.deadT=B.time;u.pose=row<6?row:0;}u.fled=!!(f&2);continue;}/* 겨루는 두 장수는 mpduel.js가 움직인다 */if(v.first||start||Math.hypot(x-u.x,y-u.y)>260){u.x=x;u.y=y;}const dead=!!(f&1);if(dead&&!u.dead){u.deadT=B.time;u.pose=row<6?row:0;B.deathN=(B.deathN||0)+1;}u.dead=dead;u.fled=!!(f&2);u.moving=!!(f&4);u.facing=f&8?-1:1;u.fy=f&16?-1:1;u.fallT=f&32?.3:0;if(f&64&&!(u.hitT>0))u.hitT=.2;u.desert=!!(f&128);u.target=f&256?MPB_FOE:null;u.burnT=f&512?1:0;
    if(!dead&&row<6&&(!u.anim||u.anim.row!==row))u.anim={row,t:0,dur:.5};u.hp=hp*u.mhp;}
  if(m.u)v.first=false;if(m.a)for(const a of m.a){const gun=a[7]===2,hw=!gun&&!!a[8];B.arrows.push({x:a[0],y:a[1],z:a[2],vx:a[3],vy:a[4],vz:a[5],fire:a[6],bolt:a[7]===1,gun,hwacha:hw,launchDX:hw?a[9]||0:0,launchDY:hw?a[10]||0:0,t:0});mpbShotFx(a,gun,hw);}if(m.st)for(const a of m.st)B.stones.push({x:a[0],y:a[1],z:a[2],vx:a[3],vy:a[4],vz:a[5],fire:a[6]});
  if(m.x)for(const t of m.x)if(typeof t[2]==='string'&&t[6]!==MP.my)addText(+t[0]||0,+t[1]||0,t[2].slice(0,120),t[3],t[4],clampN(+t[5]||1,.5,5));if(m.sy)for(const [i,s] of m.sy)if(B.units[i])warSay(B.units[i],String(s));
  if(m.q)m.q.forEach((d,i)=>{const q=B.squads[i];if(!q||own(q))return;q.order=MPB_ORD[d[0]];q.tx=d[1]<0?null:d[1];q.ty=d[2]<0?null:d[2];q.target=d[3]>=0?B.squads[d[3]]:null;q.morale=d[4];const f=d[5];q.routed=!!(f&1);q.fire=!!(f&2);q.stay=!!(f&4);q.follow=!!(f&8);q.keepF=!!(f&16);q.confT=f&32?1:0;q.lockT=f&64?1:0;q.boostT=f&128?1:0;q.formation=MPB_FM[d[6]];q.dir=d[7]/100;q.ladN=d[8];if(B.sea&&d.length>9){q.nx=d[9];q.ny=d[10];if(boatOf(q))q.boat.bf=d[11];if(v.first||Math.abs(q.nx-q.x)>300){q.x=q.nx;q.y=q.ny;}}if(q.routed)B.sel.delete(q);});
  if(m.s)m.s.forEach((d,i)=>{const S=B.sides[i];S.rally=d.r;S.food=d.f;S.starve=d.v;S.cd=d.c;});if(m.f)B.fires=m.f.map(f=>({x:f[0],y:f[1]}));
  if(m.g)m.g.forEach((h,i)=>{const s=B.segs[i];if(!s)return;if(h<0&&!s.dead){s.dead=true;B.shake=.5;sfxBattle('crash');for(let k=0;k<12;k++)B.fx.push({k:'dust',x:s.x+rnd(-60,60),y:s.y+rnd(-20,20),t:-Math.random()*.4,dur:.5,size:rnd(50,90)});}else if(h>=0){if(h<s.hp)s.hitT=B.time;s.hp=h;}});
  if(m.b)m.b.forEach((h,i)=>{const b=B.bridges[i];if(b){if(h<0)b.dead=true;else b.hp=h;}});if(m.k&&B.keep){B.keep.cap=m.k[0];B.keep.A=m.k[1];B.keep.D=m.k[2];}
  if(m.l){const old=B.sls||[];B.sls=m.l.map((d,i)=>{const l=old[i]||{sl:true,mhp:100,dead:false};Object.assign(l,{dock:{x:d[0],y:d[1]},fx:d[2],fy:d[3],n:{x:d[4]/100,y:d[5]/100},y:d[6]});if(d[7]<0){if(!l.dead){l.dead=true;l.deadT=B.time;}}else l.hp=d[7];return l;});}
  if(m.v){v.vs=m.v;v.vsAt=performance.now();B.ccd={...m.v[3]};B.tacCd=m.v[4];B.duelCd=B.time+(+m.v[5]||0);}if(m.w&&!v.rule){v.pa=B.paused=!!m.w[0];v.sp=B.speed=m.w[1];}if(m.c&&v.play)B.cos=m.c.map(c=>({seat:c[0],side:c[1],me:c[2]}));
  if(m.o){let ch=false;m.o.forEach((o,i)=>{const q=B.squads[i];if(!q||q.own===o)return;q.own=o;ch=true;if(v.play&&B.phase==='deploy'&&canCmd(q)){for(const u of q.units){u.x=u.nx;u.y=u.ny;}const c=squadCenter(q);q.x=c.x;q.y=c.y;}});if(ch&&v.play)mpbOwnFix();}
  if(m.z)B.duelDone=new Set(m.z.map(i=>B.units[i]).filter(Boolean));if('e' in m)B.duelAsk=m.e?m.e-1:null;if('d' in m&&!m.d)mduShut();if(m.D)mduGot(m.D);}
function mpbView(rdt){const v=B.mpv,dt=Math.min(.1,rdt)*(v.rule||v.sp==null?1:v.pa?0:v.sp);if(!v.key){v.key=true;mpTo(v.from,{t:'bkey'});}updFx(dt);if(B.phase==='end'){if(B.endFx)endFxTick(dt);return;}if(mpSeat(v.from).gone){closeBattle();return;}
  if(B.duel)mduFrame(rdt);else if(B.phase==='fight'&&performance.now()-(v.at||0)<1500){B.time+=dt;B.time+=(v.T+.1-B.time)*Math.min(1,dt*2);}
  const mine=v.play&&B.phase==='deploy',k=1-Math.exp(-Math.min(.1,rdt)*11);for(const u of B.units){if(mine&&canCmd(u.sq)){u.nx=u.x;u.ny=u.y;continue;}if(u.dead){u.x=u.nx;u.y=u.ny;continue;}if(u.fled||B.duel&&B.duel.fa&&(u===B.duel.a||u===B.duel.b))continue;const dx=(u.nx-u.x)*k,dy=(u.ny-u.y)*k;u.x+=dx;u.y+=dy;if(u.moving)u.walk+=Math.hypot(dx,dy)*.07+dt*.6;if(u.hitT>0)u.hitT=Math.max(0,u.hitT-dt);if(u.anim){u.anim.t+=dt;if(u.anim.t>=u.anim.dur)u.anim=null;}}
  for(const L of [B.arrows,B.stones])for(const a of L){a.vx+=B.weather.wx*dt*(L===B.stones?.3:1);if(L===B.arrows){a.vy+=B.weather.wy*dt;if(a.hwacha)a.t+=dt;}a.x+=a.vx*dt;a.y+=a.vy*dt;a.vz-=GRAV*dt;a.z+=a.vz*dt;if(a.z<=0){a.dead=true;B.fx.push({k:a.hwacha?'powderImpact':'dust',x:a.x,y:a.y,t:0,dur:.45,size:L===B.stones?80:36});if(L===B.arrows){if(B.grounds.length>400)B.grounds.shift();B.grounds.push({x:a.x,y:a.y,t:0});}}}
  B.arrows=B.arrows.filter(a=>!a.dead);B.stones=B.stones.filter(a=>!a.dead);
  if(B.phase==='fight'){B.sndT=(B.sndT||0)-dt;if(B.sndT<=0){B.sndT=.45;if(!B.duel)battleSound();}
    if(v.play){if(!!B.autoPlayer!==!!v.auto){v.auto=!!B.autoPlayer;mpbCmd('auto',[v.auto]);}const e=B.squads.map(q=>canCmd(q)?engageOn(q)?'1':'0':'-').join('');if(e!==v.eg){v.eg=e;mpbCmd('eng',[e]);}
      // 장수 직접 조종: 누른 자리와 걸음 키를 계산하는 쪽으로 보낸다
      if(B.ctrl){if(B.ctrl.dead||B.ctrl.fled)releaseControl(`${B.ctrl.officer.name}이(가) 쓰러져 직접 조종이 풀렸습니다`);else if(!canCmd(B.ctrl.sq))releaseControl();}
      if(B.ctrlTo){const c=B.ctrlTo;B.ctrlTo=null;B.camFree=!!B.camHold;mpbCmd('cto',[Math.round(c.x),Math.round(c.y)]);}const ks=B.ctrl?mpbKeys():'';if(ks)B.camFree=B.camHold=false;if(ks!==(v.ks||'')){v.ks=ks;mpbCmd('ck',[ks]);}}}
  if(v.play){if(v.rule)B.paused=false;else{if(!!B.paused!==!!v.pa){v.pa=!!B.paused;mpbCmd('pau',[v.pa]);}if(B.speed!==(v.sp||1)){v.sp=B.speed;mpbCmd('spd',[v.sp]);}}
    if(B.phase==='deploy'&&coOn()){v.dt=(v.dt||0)-rdt;if(v.dt<=0){v.dt=.4;mpbDep();}}}
  if(!v.play){const b=document.querySelector('#battle [data-c="skip"]');if(b&&b.textContent!=='관전 그만하기')b.textContent='관전 그만하기';}
  mpbBar();}
// ---------- 배치와 시작 (맞대결 · 함께 지휘) ----------
function mpbBar(){let h='';if(B&&B.phase==='deploy'){const H=B.hm,L=H?H.list.filter(v=>v.human):[],w=mpbRule()?'상대':'함께 싸우는 사람',s=L.length?[H.ready,L.map(v=>[mpbNick(v.seat),v.rdy]),Math.max(0,Math.ceil((H.dl-performance.now())/1000))]:B.mpv&&B.mpv.play&&B.mpv.vs?[B.mpv.vs[1],[[B.cos&&B.cos.length===2?mpbNick(B.mpv.from):w,B.mpv.vs[0]]],Math.max(0,B.mpv.vs[2]-Math.floor((performance.now()-B.mpv.vsAt)/1000))]:null,st=r=>r?'<b>준비 끝</b>':'배치 중';if(s)h=`⏱ 배치 시간 ${s[2]}초 · 나: ${st(s[0])}${s[1].map(([n,r])=>` · ${esc(n)}: ${st(r)}`).join('')}`;}
  else if(B&&(B.hm||B.mpv)&&B.duelAsk!=null&&B.duelAsk!==MP.my)h=`🤺 ${esc(mpbNick(B.duelAsk))} 님이 적장의 일기토를 받을지 정하고 있습니다`;if(!h){mpOff('mp-bt');return;}const e=mpEl('mp-bt');if(e.innerHTML!==h)e.innerHTML=h;}
{const _sf=startFight;startFight=function(){if(!B)return;if(B.mpv){if(B.mpv.play&&B.phase==='deploy')mpbReady();return;}const H=B.hm;if(H&&B.phase==='deploy'&&!H.go){const all=()=>H.list.every(v=>v.rdy);if(!H.ready){H.ready=true;if(!all())toast('준비를 마쳤습니다. 모두 배치를 끝내면 시작합니다',3000);}if(!all())return;H.go=true;}const r=_sf.apply(this,arguments);if(B&&H&&H.vs){B.sel=new Set(B.squads.filter(q=>canCmd(q)&&q.general).slice(0,1));UI.battleHud(true);}return r;};}
const mpbSpots=()=>B.squads.map((q,i)=>canCmd(q)?[i,Math.round(q.x),Math.round(q.y),Math.round((q.dir||0)*100),Math.max(0,MPB_FM.indexOf(q.formation))]:0).filter(Boolean);
// 배치하는 동안 내 분대를 옮기면 함께 싸우는 사람에게도 보인다
function mpbDep(now){const a=mpbSpots(),j=JSON.stringify(a);if(j===B.mpv.dep&&!now)return;const first=B.mpv.dep==null;B.mpv.dep=j;if(!first||now)mpbCmd('dep',[a]);}
function mpbReady(){mpbCmd('ready',[mpbSpots()]);if(!B.mpv.rdy){B.mpv.rdy=true;toast('준비를 마쳤습니다. 모두 배치를 끝내면 시작합니다 (그 전까지는 다시 옮기고 또 누를 수 있습니다)',4000);}}
function mpbHmTick(rdt){const H=B.hm;for(const v of H.list)if(!v.out&&mpSeat(v.seat).gone)mpbDrop(v.seat);if(!B)return;
  if(B.phase==='deploy'){if(!H.dl)H.dl=performance.now()+(H.vs?MPB_DEPLOY:MPB_DEPLOY_CO)*1000;if(performance.now()>H.dl&&H.list.some(v=>v.human)){for(const v of H.list)v.rdy=true;H.ready=true;startFight();}}
  else if(B.phase==='fight'&&!B.duel){const dt=B.paused?0:rdt*B.speed;for(const v of H.list){if(!v.human)continue;const st=v.st,c=st.ccd;for(const k in c||{})if(c[k]>0)c[k]-=dt;if(st.ctrl&&(st.ctrl.dead||st.ctrl.fled||st.ctrl.sq.own!==v.seat))st.ctrl=null;if(st.tactic&&dt)mpbAs(v,[],null,()=>tacticTick());}}mpbBar();}
// 그 사람 자리로 바꿔 앉아 명령을 내린다
function mpbAs(V,sel,cam,f){const st=V.st,keep={};for(const k of ['player','sel','ctrl','ctrlTo','ctrlAtk','camFree','aim','tactic','tacCd','ccd','cam','autoPlayer','pings','byHand','duelCd'])keep[k]=B[k];const ui={};for(const k of ['battleSel','battleSkillsTick','battleRoster','battleHudTick','battleHud','battleInfo']){ui[k]=UI[k];UI[k]=()=>{};}
  Object.assign(B,{player:V.side,sel:new Set(sel),ctrl:st.ctrl||null,ctrlTo:st.ctrlTo||null,ctrlAtk:st.ctrlAtk||null,camFree:false,aim:null,tactic:st.tactic||null,tacCd:st.tacCd||0,ccd:st.ccd||{},duelCd:st.duelCd||0,cam:cam?{z:2,x:+cam[0]||0,y:+cam[1]||0}:{...B.cam},autoPlayer:false,pings:[]});const rx=MPB.rx,rec=MPB.rec;MPB.rx=true;MPB.rec=V;const b=B;
  try{f();}catch(e){console.error(e);}finally{MPB.rx=rx;MPB.rec=rec;Object.assign(UI,ui);for(const k of ['tactic','tacCd','ccd','duelCd','ctrl','ctrlTo','ctrlAtk'])st[k]=b[k];Object.assign(b,keep);}}
{const _t=toast;toast=function(){if(MPB.rx)return;return _t.apply(this,arguments);};const _s=sfx;sfx=function(k){if(MPB.rx&&k==='click')return;return _s.apply(this,arguments);};}
function mpbCmd(f,a,t){const v=B.mpv;mpTo(v.from,{t:'bcmd',id:v.id,f,a:a||[],tq:t==null?-1:t,sel:B.squads.map((q,i)=>B.sel.has(q)&&canCmd(q)?i:-1).filter(i=>i>=0),cam:[Math.round(B.cam.x),Math.round(B.cam.y)]});}
const MPB_OK=new Set(['cmdSel','useTactic','allCharge','allGather','wallForm','toggleKeep','retreatAll','lineOrder','ctrlFollow']);
const MPB_KEY={u:['KeyW'],d:['KeyS'],l:['WalkL'],r:['KeyD']},MPB_NOKEY=new Set();
const mpbKeys=()=>Object.keys(MPB_KEY).filter(k=>MPB_KEY[k].some(x=>BI.keys.has(x))||k==='l'&&BI.keys.has('KeyA')&&performance.now()-(BI.aDown||0)>200).join('');
const mpbXY=w=>({x:clampN(+(w&&w.x)||0,0,BW),y:clampN(+(w&&w.y)||0,0,BH)});
function mpbExec(m,V){const a=m.a||[],mine=q=>!!q&&q.own===V.seat,sel=(m.sel||[]).map(i=>B.squads[i]).filter(q=>mine(q)&&(B.phase!=='fight'||aliveUnits(q).length));/* 오는 사이 전멸한 분대는 뺀다 */
  if(m.f==='ready'||m.f==='dep'){if(B.phase!=='deploy')return;const z=deployZone(V.side);for(const d of a[0]||[]){const q=B.squads[d[0]];if(!mine(q))continue;q.x=+d[1]||0;q.y=+d[2]||0;q.dir=(+d[3]||0)/100;q.formation=MPB_FM[d[4]]||'line';clampDeploy(q,z);snapSquad(q);}if(m.f==='ready'){V.rdy=true;if(B.hm.ready)startFight();}return;}
  if(m.f==='give'){mpbGive(sel,+a[0],V.seat);return;}if(m.f==='pau'||m.f==='spd'){if(B.hm.vs||UI.duelOn||B.duel&&B.duel.seat!==V.seat){if(B.mps.sig)delete B.mps.sig.w;return;}/* 지금은 바꿀 수 없다: 그쪽 화면을 되돌린다 */if(m.f==='pau')B.paused=!!a[0];else B.speed=clampN(+a[0]||1,.5,3);if(B.duel){B.duel.pz=!!B.paused;B.duel.sz=B.speed;}UI.battleHudTick(true);return;}
  if(B.phase!=='fight')return;if(m.f==='auto'){V.auto=!!a[0];return;}if(m.f==='eng'){B.squads.forEach((q,i)=>{const c=String(a[0])[i];if(mine(q)&&c!=='-')q.engage=c==='1';});return;}
  if(m.f==='ck'){V.st.keys=new Set([...String(a[0]||'')].map(k=>(MPB_KEY[k]||[])[0]).filter(Boolean));return;}
  const tq=B.squads[m.tq],foe=tq&&tq.side!==V.side&&aliveUnits(tq).length?tq:null,at=(u,f)=>{const ua=unitAt;unitAt=()=>u;try{f();}finally{unitAt=ua;}};
  mpbAs(V,sel,m.cam,()=>{if(m.f==='castSkill'){const x=B.sides[V.side].skillList.find(s=>s.o.id===a[0]&&s.k===a[1]),g=x&&genUnitOf(x.o);if(!x||g&&!mine(g.sq))return;const why=castSkill(V.side,x.o,x.k,foe);if(why)addText(g&&!g.dead?g.x:B.cam.x,(g&&!g.dead?g.y:B.cam.y)-60,why,'#fff','#334',1.2);return;}
    if(m.f==='ctl'){const o=a[0]&&OFF(a[0]),g=o&&genUnitOf(o);if(g){if(mine(g.sq)&&B.ctrl!==g)takeControl(o);}else if(B.ctrl)releaseControl();return;}
    if(m.f==='cto'){if(B.ctrl){B.ctrlTo=mpbXY({x:a[0],y:a[1]});B.ctrlAtk=null;}return;}
    const solo=B.ctrl&&!B.ctrl.dead&&!sel.some(q=>q!==B.ctrl.sq);// 장수만 부리는 중이면 장수가 직접 친다
    if(m.f==='ctrlAttackAt'||m.f==='rightClick'&&solo&&foe){if(B.ctrl)at(foe?aliveUnits(foe)[0]:null,()=>ctrlAttackAt(mpbXY(a[0]),null));return;}
    if(m.f==='rightClick'||m.f==='advanceOrder'){if(foe){const ship=foe.ship;for(const q of m.f==='advanceOrder'?advanceSquads():sel){if(q.routed)continue;q.manualT=B.time;q.stay=false;q.manualMove=true;q.ladSeg=null;const c=squadCenter(foe);B.byHand=true;if(q.machine==='ram'||ship&&!q.ut.range&&!q.ship)issue(q,'move',c.x,c.y);else issue(q,'attack',0,0,foe);B.byHand=false;}if(B.ctrl&&!ship&&sel.includes(B.ctrl.sq)){B.ctrlAtk={sq:foe};B.ctrlTo=null;}return;}
      at(null,()=>{const w=mpbXY(a[0]);m.f==='rightClick'?rightClick(w,{},null):advanceOrder(w,null);});return;}
    if(m.f==='lineOrder')return lineOrder(mpbXY(a[0]),mpbXY(a[1]));if(MPB_OK.has(m.f))window[m.f](...a);});}
// 보는 쪽에서 누른 명령은 계산하는 쪽으로 보낸다
for(const n of MPB_OK){const f=window[n];window[n]=function(...a){if(B&&B.mpv){if(!B.mpv.play)return;if(B.phase==='deploy')return n==='cmdSel'||n==='wallForm'||n==='toggleKeep'?f.apply(this,a):undefined;if(B.phase==='fight')mpbCmd(n,n==='lineOrder'?[{x:a[0].x,y:a[0].y},{x:a[1].x,y:a[1].y}]:a.filter(x=>x===null||typeof x!=='object'));if(n==='lineOrder'){orderPing((a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2,'move');sfx('click');}return;}return f.apply(this,a);};}
for(const n of ['rightClick','advanceOrder','ctrlAttackAt']){const f=window[n];window[n]=function(w,...a){if(B&&B.mpv&&B.phase==='fight'){if(!B.mpv.play)return;const p=n==='rightClick'?a[1]:a[0],eu=unitAt(w,1-B.player),q=eu?eu.sq:p?squadAt(p,1-B.player):null;mpbCmd(n,[{x:w.x,y:w.y}],q?B.squads.indexOf(q):-1);const c=q?squadCenter(q):w;orderPing(c.x,c.y,q||n!=='rightClick'?'attack':'move');sfx(q?'shout':'click',{gap:1.2,vol:.8});return;}return f.call(this,w,...a);};}
{const _cs=castSkill;castSkill=function(side,o,k,tq){if(B&&B.mpv){if(B.mpv.play)mpbCmd('castSkill',[o.id,k],tq?B.squads.indexOf(tq):-1);return null;}return _cs.apply(this,arguments);};}
{const _sk=skipBattle;skipBattle=function(){if(B&&B.mpv){B.result=null;closeBattle();return;}if(B&&B.hm)return;return _sk.apply(this,arguments);};}
// 맞대결과 함께 지휘의 규칙
const mpbRec=q=>q&&q.own>=0&&q.own!==MP.my?B.hm.list.find(v=>v.seat===q.own&&v.human):null;
const mpbHand=q=>q.own===MP.my?!B.autoPlayer:!!(q=mpbRec(q))&&!q.auto;// 사람이 손수 부리는 분대인가 (내가 계산하는 싸움에서)
{const _sc=cmdScope;cmdScope=function(){if(B&&(B.hm||B.mpv))return {all:true,why:'총지휘',me:null,chief:null};return _sc.apply(this,arguments);};
 const _tc=takeControl;takeControl=function(o){if(!B||!B.hm&&!B.mpv||!o)return _tc.apply(this,arguments);const g=genUnitOf(o);if(g&&coOn()&&!canCmd(g.sq)){notMine(g.sq);return;}if(mpbRule()){if(g&&!g.dead){B.sel=new Set([g.sq]);UI.battleSel();}return;}
   const was=B.ctrl,r=_tc.apply(this,arguments);if(B.mpv&&B.ctrl&&B.ctrl!==was)mpbCmd('ctl',[B.ctrl.officer.id]);return r;};
 const _rl=releaseControl;releaseControl=function(){const was=B&&B.ctrl,r=_rl.apply(this,arguments);if(was&&B&&B.mpv&&B.mpv.play)mpbCmd('ctl',[0]);return r;};
 const _dc=duelChallenge;duelChallenge=function(){if(B&&(B.hm||B.mpv)){if(mpbRule()){toast('맞대결에서는 일기토를 걸 수 없습니다');return;}if(B.mpv)return mduCall(()=>_dc(),arguments[0]);if(UI.duelOn)return;}return _dc.apply(this,arguments);};
 const _da=duelAiTick;duelAiTick=function(){if(B&&B.hm&&B.hm.vs)return;return _da.apply(this,arguments);};
 const _tw=toWatch;toWatch=function(){if(B&&(B.hm||B.mpv)){toast(`${mpbRule()?'맞대결에서는':'함께 지휘할 때는'} 관전으로 바꿀 수 없습니다. 「자동 지휘」로 맡길 수 있습니다`);return;}return _tw.apply(this,arguments);};
 // 컴퓨터는 사람이 부리지 않는 분대만 지휘한다. 사람이 부리는 분대는 자율 교전을 켜고 쉬고 있을 때만
 const human=s=>B.hm&&B.cos.some(c=>c.side===s),idle=q=>{const v=mpbRec(q);return !(v&&v.st.ctrl&&v.st.ctrl===q.general&&q.follow)&&idleSquad(q);};
 const _ai=aiCommand;aiCommand=function(side){if(!human(side))return _ai.apply(this,arguments);aiSkills(side);return _ai.call(this,side,q=>mpbHand(q)?engageOn(q)&&idle(q):true);};
 const _as=aiSkills;aiSkills=function(side,f){if(!human(side))return _as.apply(this,arguments);return _as.call(this,side,x=>{const g=genUnitOf(x.o);return (!f||f(x))&&!(g&&mpbHand(g.sq));});};
 const as=(f,sq)=>function(x){const V=B.hm&&mpbRec(sq(x));if(!V)return f.apply(this,arguments);const b=B,st=V.st,p=b.player,a=b.autoPlayer,c=b.ctrl,to=b.ctrlTo,at=b.ctrlAtk,cf=b.camFree,ks=BI.keys;b.player=V.side;b.autoPlayer=V.auto;b.ctrl=st.ctrl||null;b.ctrlTo=st.ctrlTo||null;b.ctrlAtk=st.ctrlAtk||null;BI.keys=st.keys||MPB_NOKEY;
   try{return f.apply(this,arguments);}finally{st.ctrlTo=b.ctrlTo;st.ctrlAtk=b.ctrlAtk;b.player=p;b.autoPlayer=a;b.ctrl=c;b.ctrlTo=to;b.ctrlAtk=at;b.camFree=cf;BI.keys=ks;}};updSquad=as(updSquad,q=>q);updUnit=as(updUnit,u=>u.sq);}
{const _bs=UI.battleSel;UI.battleSel=function(){if(B&&coOn())for(const q of [...B.sel])if(q.side===B.player&&!canCmd(q))B.sel.delete(q);return _bs.apply(this,arguments);};}
{const _bu=battleUpdate;battleUpdate=function(rdt){if(B&&B.mpv){if(B.phase!=='loading')mpbView(rdt);return;}if(B&&B.hm){if(B.hm.vs){B.speed=1;B.paused=false;}$('battle').classList.add(B.hm.vs?'mp-live':'mp-co');}const r=_bu.apply(this,arguments);if(MP.on&&B&&B.phase!=='loading'){if(B.hm)mpbHmTick(rdt);if(B&&B.phase!=='end')mpbStream(rdt);}return r;};}
// 창을 내려놓아도 상대가 멈춰 보이지 않게, 그동안 흐른 만큼 계산한다
{let at=performance.now(),fr=at;const seen=()=>{fr=performance.now();requestAnimationFrame(seen);};requestAnimationFrame(seen);/* 창이 가려져 화면 갱신이 멈춰도 싸움은 이어 간다 */setInterval(()=>{const now=performance.now(),d=Math.min(1.5,(now-at)/1000);at=now;if(!document.hidden&&now-fr<900||!MP.on||!B||B.mpv||B.phase==='loading'||!(mpbOwn()&&mpbTo().length)&&!mpoHurry())return;/* 보는 사람이 없어도 모두가 내 싸움이 끝나기를 기다리면 흐르게 한다 */for(let t=0;t<d&&B;t+=.05)battleUpdate(.05);},250);}
