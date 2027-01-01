/* ============================================================================
   밀계(密契): 왕·장수·방랑객 누구나 신분을 그대로 둔 채 뒤에서 몰래 거느리는 모임
   - 계주 o.mg {nm 이름, t 세운 달, men 계원, heat 노출도 0~100, gold 곳간, cells {고을: {k, lv, u 지령 내린 달}}, sub [간부 id…], book [달마다 장부]}
   - 간부 o.mgBoss = 계주 id (다른 플레이어도 될 수 있고, 함께 부린다)
   - 소굴: bm 암시장(벌이) · ear 귀(첩보) · knife 칼(자객·도둑)
   ============================================================================ */
const MG={found:300,cells:6,subs:4,hire:80,cell:200,up:[0,0,300,500],use:10};
const MG_CELL={bm:{n:'암시장',ic:'🌺',d:'다달이 돈을 벌고 암시장 상인이 늘 머문다. 밀수출이 덜 들킨다'},ear:{n:'귀',ic:'👂',d:'그 고을의 사정이 달마다 들어온다. 2단계부터 나라 사정까지 안다'},knife:{n:'칼',ic:'🗡',d:'보호비를 걷고 자객과 도둑을 부린다'}};
// 「이름」 뒤에 알맞은 조사를 붙인다
const qJo=(w,a,b)=>{w=String(w||'');return `「${w}」`+cJo(w,a,b).slice(w.length);};
const mgOf=o=>{if(!o)return null;if(o.mg)return {L:o,m:o.mg};const L=o.mgBoss&&OFF(o.mgBoss);return L&&L.mg&&L.status!=='dead'?{L,m:L.mg}:null;};
const mgSubs=m=>(m.sub||[]).map(OFF).filter(o=>o&&o.status!=='dead');
const mgCells=m=>Object.entries(m.cells||{}).map(([id,c])=>({r:R(+id),...c}));
const mgCap=m=>20+mgCells(m).reduce((s,c)=>s+c.lv*10,0)+mgSubs(m).length*10;
const mgFree=m=>m.men-mgCells(m).length*MG.use;
const mgInc=(m,c)=>Math.round((c.k==='bm'?(30+(c.r.comm||0)*.35)*c.lv:c.k==='knife'?25*c.lv:10*c.lv)*(1+mgSubs(m).length*.05));
const mgHeatWord=h=>h>=75?'관아의 추적을 받는 중':h>=50?'소문이 널리 퍼짐':h>=25?'소문이 돌기 시작함':'아직 알려지지 않음';
const mgAll=()=>G.officers.filter(o=>o.mg&&o.status!=='dead');
// 이 밀계에 든 사람(플레이어)들에게만 알린다
function mgTell(L,s,kind){for(const id of new Set([L.id,...(L.mg&&L.mg.sub||[])]))if(isMeAny(id))seatSay(MPX.on?mpSeatOfMe(id):-1,g=>inSeatOfMe(id,g),`🌑 [${L.mg?L.mg.nm:'밀계'}] `+s,kind||'event');}
const mgHeat=(m,v)=>{m.heat=clampN(Math.round((m.heat+v)*10)/10,0,100);};

/* ---------- 세우기 · 살림 ---------- */
const mgGo=()=>{const me=meOf();return !!(me&&me.status==='active'&&!me.travel&&!me.marching&&me.location);};
function mgAP(){const N=G.nations[G.player];if(!usesAP(G.player))return true;if(N.ap<=0){toast('행동력이 없습니다');return false;}N.ap--;return true;}
const mgNoAP=()=>usesAP(G.player)&&G.nations[G.player].ap<=0;
const mgClean=s=>String(s||'').replace(/[<>&"'\\]/g,'').trim().slice(0,8);
function mgFound(nm){const me=meOf(),r=me&&R(me.location);nm=mgClean(nm);if(!mgGo())return toast('지금은 세울 수 없습니다');if(mgOf(me))return toast('이미 밀계에 몸담고 있습니다');if(!nm)return toast('밀계의 이름을 지어 주세요');if(huntPurse(r,G.player)<MG.found)return toast(lackMsg('gold'));if(!mgAP())return;
  huntPay(r,G.player,-MG.found);me.mg={nm,t:G.turn,men:12,heat:0,gold:100,cells:{},sub:[],book:[]};mgDone(`${r.displayName}의 어두운 방에서 피를 나눠 마시고 밀계 ${qJo(nm,'을','를')} 맺었다. 따르는 계원 12명.`,'plot','home');}
function mgDone(s,snd,tab){const me=meOf(),g=mgOf(me);toast('🌑 '+s,4500);logMsg(`🌑 ${s}`,'event');actSfx(snd||'plot');refreshAll();if(tab!==null)mgDialog(tab||UI.mgTab);}
function mgHire(){const g=mgOf(meOf());if(!g||!mgGo())return toast('지금은 할 수 없습니다');const m=g.m,cap=mgCap(m);if(m.men>=cap)return toast('더 거느리려면 소굴이나 간부를 늘려야 합니다');if(m.gold<MG.hire)return toast('밀계 곳간이 부족합니다');if(!mgAP())return;
  const n=Math.min(cap-m.men,Math.round(5+Math.min(100,ST(meOf(),'cha'))/12+rint(0,3)));m.men+=n;m.gold-=MG.hire;mgHeat(m,3);mgDone(`갈 곳 없는 사람 ${n}명이 새로 계원이 되었다 (모두 ${m.men}명).`,'recruit','home');}
function mgPut(v){const me=meOf(),g=mgOf(me);if(!g||!mgGo())return;const r=R(me.location);if(v>0){v=Math.min(v,Math.floor(huntPurse(r,G.player)));if(v<=0)return toast(lackMsg('gold'));huntPay(r,G.player,-v);g.m.gold+=v;}else{if(g.L!==me)return toast('곳간에서 꺼내는 일은 계주만 할 수 있습니다');v=-Math.min(-v,Math.floor(g.m.gold));if(!v)return toast('밀계 곳간이 비었습니다');g.m.gold+=v;huntPay(r,G.player,-v);}
  mgDone(v>0?`밀계 곳간에 금전 ${fmt(v)}을 넣었다.`:`밀계 곳간에서 금전 ${fmt(-v)}을 꺼냈다.`,'gift','home');}
async function mgEnd(){const me=meOf(),g=mgOf(me);if(!g)return;const own=g.L===me,v=await ask(own?'🌑 밀계를 해산할까요?':'🌑 밀계에서 탈퇴할까요?',own?`<p>「${esc(g.m.nm)}」의 소굴을 모두 닫고 계원을 돌려보냅니다. 곳간에 남은 ${fmt(g.m.gold)}금은 돌려받습니다.</p>`:`<p>「${esc(g.m.nm)}」에서 손을 뗍니다. 더는 몫을 받지 못합니다.</p>`,[{label:'그만두기',value:0},{label:own?'해산하기':'탈퇴하기',value:1,cls:'danger'}]);if(!v||!mgOf(me))return mgDialog();
  if(own){const nm=g.m.nm;huntPay(R(me.location),G.player,Math.round(g.m.gold));mgTell(me,'계주가 밀계를 해산했다.','event');mgBreak(me);closeModal();toast(`🌑 밀계 ${qJo(nm,'을','를')} 해산했다`);}else{g.L.mg={...g.m,sub:g.m.sub.filter(x=>x!==me.id)};me.mgBoss=null;closeModal();const i=typeof mpFoeMe==='function'?mpFoeMe(g.L.id):-1;if(i>=0)mpNote(i,`🌑 ${cJo(me.name,'이','가')} 밀계를 떠났습니다.`);toast('🌑 밀계를 떠났다');}refreshAll();}
function mgBreak(L){for(const id of L.mg.sub||[]){const o=OFF(id);if(o&&o.mgBoss===L.id)o.mgBoss=null;}L.mg=null;}

/* ---------- 간부 ---------- */
function mgJoinWhy(me,o){if(!o||o===me||o.status!=='active')return '청할 수 없습니다';if(mgOf(o))return '이미 다른 밀계 사람입니다';if(o.age<15)return '아직 어립니다';if(feudOf(me,o)>=20)return '원한이 있습니다';if(bondOf(me,o)<50)return '친밀 50이 필요합니다';return '';}
const mgJoinOdds=(me,o)=>clampN(.25+(bondOf(me,o)-50)/90+(isSworn(me,o)?.3:0)+({ambit:.15,sly:.2,bold:.05,just:-.25,care:-.1}[personaOf(o)]||0)-(o.king?.3:0),.05,.95);
// 계주도 간부도 청할 수 있다. quick = 체류 인물 메뉴에서 바로 청할 때 (밀계 창을 띄우지 않는다)
function mgInvite(id,quick){const me=meOf(),o=OFF(id),g=mgOf(me),m=g&&g.m,L=g&&g.L,mp=typeof mpFoeMe==='function'?mpFoeMe(id):-1,tab=quick?null:'sub';if(!m||!mgGo())return;const far=mp<0&&!isMeAny(id)?(mgHid(o)?'':mgJoinWhy(me,o)):mgOf(o)?'이미 다른 밀계 사람입니다':'';if(far)return toast(far);if(mgSubs(m).length>=MG.subs)return toast(`간부는 ${MG.subs}명까지입니다`);if((m.no||{})[id]>G.turn)return toast('얼마 전에 거절했습니다. 때를 기다리세요');if(mp>=0&&mpWaiting(mp,'milgye'))return toast('답을 기다리는 중입니다');if(!mgAP())return;
  const join=()=>{L.mg={...L.mg,sub:[...(L.mg.sub||[]),id]};o.mgBoss=L.id;const b=L!==me&&typeof mpFoeMe==='function'?mpFoeMe(L.id):-1;if(b>=0)mpNote(b,`🌑 간부 ${cJo(me.name,'이','가')} ${cJo(o.name,'을','를')} 밀계에 들였습니다.`);};
  if(mp>=0){mpDeal(mp,'milgye',{nm:m.nm},v=>{if(!L.mg||!mgOf(me)||mgOf(me).L!==L)return;if(!v||mgOf(o)||mgSubs(L.mg).length>=MG.subs)return mpTell(`🌑 ${cJo(o.name,'이','가')} 밀계에 들지 않겠다고 했다.`);join();mpTell(`🌑 ${cJo(o.name,'이','가')} 밀계 「${L.mg.nm}」의 간부가 되었다!`,true);mpNote(mp,`🌑 밀계 「${L.mg.nm}」의 간부가 되었습니다. 왕의 처소나 사저의 「밀계」에서 함께 부릴 수 있습니다.`,true);refreshAll();if(UI.mgOpen&&$('mg-box'))mgDialog();});return mgDone(`${o.name}에게 밀계에 들라고 은밀히 청했다. 답을 기다린다.`,'plot',tab);}
  if(!mgOf(o)&&Math.random()<mgJoinOdds(me,o)){join();addBond(me,o,5);return mgDone(`${cJo(o.name,'이','가')} 밀계 「${m.nm}」의 간부가 되었다.`,'ok',tab);}
  m.no={...(m.no||{}),[id]:G.turn+3};mgHeat(m,5);mgDone(`${cJo(o.name,'은','는')} 못 들은 것으로 하겠다며 자리를 떴다 (노출도 +5).`,'fail',tab);}
// 다른 밀계 사람인데 내가 그것을 모르는 경우: 단추로 티를 내지 않고, 청하면 거절당한다
const mgHid=o=>!!(o&&mgOf(o)&&!isMeAny(o.id)&&!(typeof mgKnown==='function'&&mgKnown(o)))&&o.status==='active'&&o.age>=15&&feudOf(meOf(),o)<20&&bondOf(meOf(),o)>=50;
// 체류 인물 메뉴의 「밀계에 초대하기」: 할 수 없으면 까닭을 적은 채 흐리게
function mgAskState(o){const me=meOf(),g=mgOf(me);if(!g||!o||o===me||o.status!=='active')return null;const m=g.m,og=mgOf(o);if(og&&og.L===g.L)return {in:og.L===o?'계주':'간부'};
  const hu=isMeAny(o.id),mp=typeof mpFoeMe==='function'?mpFoeMe(o.id):-1,b=Math.round(bondOf(me,o)),no=(m.no||{})[o.id];let why='';
  if(!mgGo())why='지금은 할 수 없습니다';else if(!hu&&!mgHid(o)){why=og&&!mgKnown(o)?mgJoinWhy(me,{...o,mg:null,mgBoss:null}):mgJoinWhy(me,o);if(why==='친밀 50이 필요합니다')why=`친밀 50부터 (지금 ${b})`;}
  if(!why)why=mgSubs(m).length>=MG.subs?`간부 ${MG.subs}자리가 찼습니다`:no>G.turn?`거절당함 · ${no-G.turn}달 뒤에 다시`:mp>=0&&mpWaiting(mp,'milgye')?'답을 기다리는 중':mgNoAP()?'행동력이 없습니다':'';
  return {why,tx:hu?'직접 답함':`들어올 듯 ${Math.round(mgJoinOdds(me,o)*100)}%`};}
{const _qm=quickMeet;quickMeet=function(id){_qm.apply(this,arguments);const box=$('quick-meet'),d=box&&box.querySelector('[data-q="detail"]'),s=d&&mgAskState(OFF(id));if(!s)return;const nm=esc(mgOf(meOf()).m.nm);
  if(s.in)d.insertAdjacentHTML('beforebegin',`<div class="small muted qm-mg">🌑 밀계 「${nm}」의 ${s.in}</div>`);
  else{const b=document.createElement('button');b.className='qm-mgb';b.disabled=!!s.why;b.title=`밀계 「${mgOf(meOf()).m.nm}」의 간부로 청합니다. 거절당하면 노출도가 5 오릅니다`;b.innerHTML=`🌑 밀계에 초대하기 <span class="small muted">${s.why||s.tx+(usesAP(G.player)?' · 행동력 1':'')}</span>`;b.onclick=e=>{e.stopPropagation();closeQuick();mgInvite(id,true);};d.before(b);}
  box.style.top=Math.max(8,Math.min(parseFloat(box.style.top)||0,innerHeight-box.offsetHeight-8))+'px';};}
function mgDrop(id){const me=meOf(),o=OFF(id);if(!me.mg||!o)return;me.mg={...me.mg,sub:me.mg.sub.filter(x=>x!==id)};o.mgBoss=null;addBond(me,o,-10);const i=typeof mpFoeMe==='function'?mpFoeMe(id):-1;if(i>=0)mpNote(i,`🌑 밀계 「${me.mg.nm}」에서 쫓겨났습니다.`,true);mgDone(`${cJo(o.name,'을','를')} 밀계에서 내보냈다 (친밀 −10).`,'fail','sub');}

/* ---------- 소굴 ---------- */
function mgOpen(k){const me=meOf(),g=mgOf(me);if(!g||!MG_CELL[k]||!mgGo())return;const m=g.m,r=R(me.location);if(m.cells[r.id])return toast('이 고을에는 이미 소굴이 있습니다');if(mgCells(m).length>=MG.cells)return toast(`소굴은 ${MG.cells}곳까지입니다`);if(mgFree(m)<MG.use)return toast(`소굴을 지킬 계원 ${MG.use}명이 필요합니다`);if(m.gold<MG.cell)return toast('밀계 곳간이 부족합니다');if(!mgAP())return;
  m.gold-=MG.cell;m.cells={...m.cells,[r.id]:{k,lv:1,u:-1}};mgHeat(m,4);if(k==='ear')mgSee(r,1);mgDone(`${r.displayName}에 ${MG_CELL[k].n} 소굴을 차렸다.`,'plot','cell');}
function mgUp(id){const g=mgOf(meOf()),c=g&&g.m.cells[id];if(!c||c.lv>=3)return;const p=MG.up[c.lv+1];if(g.m.gold<p)return toast('밀계 곳간이 부족합니다');g.m.gold-=p;g.m.cells={...g.m.cells,[id]:{...c,lv:c.lv+1}};mgHeat(g.m,3);mgDone(`${R(id).displayName}의 ${MG_CELL[c.k].n} 소굴을 ${c.lv+1}단계로 키웠다.`,'ok','cell');}
function mgShut(id){const g=mgOf(meOf()),c=g&&g.m.cells[id];if(!c)return;const x={...g.m.cells};delete x[id];g.m.cells=x;mgHeat(g.m,-5);mgDone(`${R(id).displayName}의 소굴을 조용히 거두었다.`,'ok','cell');}
function mgSee(r,lv){if(r.owner===G.player)return;(G.intel=G.intel||{})[r.id]=snapshot(r);if(lv>=2&&realNation(r.owner))(G.intelN=G.intelN||{})[r.owner]=nationIntel(r.owner);}
// 같은 고을에 소굴을 둔 다른 밀계
const mgRivals=(L,id)=>mgAll().filter(o=>o!==L&&o.mg.cells[id]);

/* ---------- 지령: 소굴마다 한 달에 한 번, 밀계 곳간의 돈으로 ---------- */
const mgOdds=(m,c,r,base)=>clampN(base+c.lv*.1+mgSubs(m).length*.03-(r.order-50)/300-m.heat/400-(80-mwCoh(m))/300,.08,.92);
const MG_ACT={
  rob:{k:'knife',n:'곳간 털기',cost:60,heat:9,d:'그 고을 창고에서 금전을 훔친다',far:1,p:.35},
  kill:{k:'knife',n:'자객 보내기',cost:200,heat:14,d:'그 고을에 머무는 인물을 노린다',who:1},
  raid:{k:'knife',n:'다른 밀계 치기',cost:50,heat:5,d:'같은 고을에 숨은 다른 밀계의 소굴을 친다',rival:1},
  rumor:{k:'ear',n:'뜬소문 퍼뜨리기',cost:60,heat:5,d:'민심과 치안을 흔든다',far:1,p:.55},
  sway:{k:'ear',n:'마음 흔들기',cost:100,heat:5,d:'그 고을 인물의 충성을 떨어뜨린다',far:1,who:1,p:.45},
  smug:{k:'bm',n:'아편 들여오기',cost:120,heat:4,d:'뒷길로 아편을 싸게 들여와 내가 지닌다'},
  alms:{n:'빈민 돕기',cost:80,heat:-12,d:'민심을 얻고 노출도를 낮춘다'}};
function mgActs(L,m,c){const mine=c.r.owner===G.player;return Object.entries(MG_ACT).filter(([,a])=>(!a.k||a.k===c.k)&&!(a.far&&mine)&&!(a.rival&&!mgRivals(L,c.r.id).some(F=>mwOn(L.mg.kn,F.id))));}
function mgPeople(r,act){return infilPeople(r).filter(o=>!isMeAny(o.id)&&o.id!==G.me&&!(act==='sway'&&(o.king||o.loyalty==null))&&!(mgOf(meOf())&&mgOf(o)&&mgOf(o).L===mgOf(meOf()).L));}
function mgOrder(id,act,tid){const me=meOf(),g=mgOf(me),A=MG_ACT[act],r=R(id);if(!g||!A||me.status!=='active')return;const m=g.m,c0=m.cells[id];if(!c0||A.k&&A.k!==c0.k)return;if(c0.u===G.turn)return toast('이 소굴은 이달에 이미 움직였습니다');if(m.gold<A.cost)return toast('밀계 곳간이 부족합니다');
  const c={r,...c0};let t=null;if(A.who){t=OFF(tid);if(!t)return mgPick(id,act);if(!mgPeople(r,act).includes(t))return toast('그 사람은 이제 그곳에 없습니다');}if(A.far&&r.owner===G.player)return;
  let foe=null;if(A.rival){foe=mgRivals(g.L,id).find(F=>mwOn(m.kn,F.id));if(!foe)return toast('이 고을에 다른 밀계가 없습니다');}
  m.gold-=A.cost;m.cells={...m.cells,[id]:{...c0,u:G.turn}};mgHeat(m,A.heat);let s='',ok=true;const win=A.p?Math.random()<mgOdds(m,c,r,A.p):true;
  if(act==='rob'){if(win){const v=Math.round(Math.min((r.gold||0)*.3,rint(90,150)*c.lv));r.gold=Math.max(0,(r.gold||0)-v);m.gold+=v;s=`${r.displayName} 창고에서 금전 ${fmt(v)}을 훔쳐 냈다.`;logTo(r.owner,`🌑 ${r.displayName} 창고에 도둑이 들어 금전 ${fmt(v)}을 잃었다!`,'war');}}
  else if(act==='rumor'){if(win){const v=4+c.lv*2;r.loyalty=Math.max(0,r.loyalty-v);r.order=Math.max(0,r.order-v/2);s=`${r.displayName}에 뜬소문이 번졌다 (민심 −${v} · 치안 −${v/2}).`;logTo(r.owner,`🌑 ${r.displayName}에 흉흉한 소문이 돌아 민심이 흔들린다 (민심 −${v}).`,'war');}}
  else if(act==='sway'){if(win){const v=6+c.lv*4;t.loyalty=Math.max(0,t.loyalty-v);addBond(me,t,3);s=`${t.name}의 마음이 흔들렸다 (충성 −${v}).`;}}
  else if(act==='kill'){const x=assassinResolve(me,t,'hire',Math.random()<clampN(assassinOdds(me,t,'hire')+c.lv*.06,.05,.75));ok=x.dead||x.hurt;s=x.msg;if(x.caught)mgHeat(m,10);}
  else if(act==='raid'){ok=Math.random()<clampN(.5+(mgPow(m,c)-mgPow(foe.mg,foe.mg.cells[id]))/60,.1,.9);s=ok?mgBeat(g.L,foe,id):(m.men=Math.max(0,m.men-5),`「${foe.mg.nm}」의 소굴을 쳤으나 도리어 쫓겨났다 (계원 −5).`);}
  else if(act==='smug'){const P=opiOf(me),n=Math.min(2+c.lv*2,OPI.max-P.have);opiSet(me,{have:P.have+Math.max(0,n)});s=`뒷길로 아편 ${n}첩이 들어왔다 (가진 것 ${P.have+n}첩).`;}
  else if(act==='alms'){r.loyalty=Math.min(100,r.loyalty+2);addPub(me,1);s=`${r.displayName}의 가난한 이들에게 쌀을 돌렸다 (민심 +2 · 내 민심도 +1 · 노출도 −12).`;}
  if(!win){ok=false;m.men=Math.max(0,m.men-3);mgHeat(m,5);s=`${r.displayName}에서 ${A.n}에 실패했다. 계원 셋이 붙잡혔다 (노출도 +5).`;}
  mgDone(s,ok?'plot':'fail','cell');}
function mgPick(id,act){const r=R(id),A=MG_ACT[act],me=meOf(),L=mgPeople(r,act),c=mgOf(me).m.cells[id];
  modal(`<div id="mg-box"><h2>${A.k?MG_CELL[A.k].ic:'🌑'} ${A.n} — ${esc(r.displayName)}</h2><p class="small muted">${A.d} · 밀계 곳간 ${A.cost}금 · 노출도 +${A.heat}${act==='kill'?' · 들키면 피붙이·의형제·친한 벗의 원한을 사고 벌이 따릅니다':''}</p><div class="olist">${L.map(o=>`<div class="orow" style="justify-content:space-between">${portraitHTML(o,34)}<span style="flex:1"><b>${esc(o.name)}</b> <small class="muted">${o.king?'왕':esc(o.role||'')} · 무 ${ST(o,'war')} 지 ${ST(o,'int')}${act==='sway'?' · 충성 '+Math.round(o.loyalty):''}</small></span><button class="small danger" onclick="mgOrder(${id},'${act}',${o.id})">${act==='kill'?`노린다 (${Math.round(clampN(assassinOdds(me,o,'hire')+c.lv*.06,.05,.75)*100)}%)`:'흔든다'}</button></div>`).join('')||'<p class="muted">노릴 만한 사람이 없습니다.</p>'}</div><div class="modal-btns"><button onclick="mgDialog('cell')">뒤로</button></div></div>`);}
const mgPow=(m,c)=>(c?c.lv*12:0)+m.men*.4+mgSubs(m).length*4;
// 이긴 쪽이 진 쪽의 소굴을 한 단계 무너뜨린다
function mgBeat(W,F,id){const c=F.mg.cells[id],r=R(id),x={...F.mg.cells},g=Math.round(Math.min(F.mg.gold*.2,150));if(c.lv>1)x[id]={...c,lv:c.lv-1};else delete x[id];F.mg.cells=x;F.mg.men=Math.max(0,F.mg.men-6);F.mg.gold-=g;W.mg.gold+=g;mgHeat(W.mg,3);
  mgTell(F,`${r.displayName}에서 「${W.mg.nm}」의 습격을 받아 소굴이 ${c.lv>1?'크게 부서졌다':'무너졌다'} (계원 −6 · 금전 −${g}).`,'war');return `${r.displayName}에서 「${F.mg.nm}」의 소굴을 ${c.lv>1?'부수었다':'쓸어 냈다'} (금전 +${g}).`;}

/* ---------- 달마다 ---------- */
function mgMonth(L){const m=L.mg,cs=mgCells(m),rows=[],men0=m.men;let sum=0;const add=(t,v)=>{rows.push([t,v]);sum+=v;};
  for(const c of cs){add(`${c.r.displayName} ${MG_CELL[c.k].n}`,mgInc(m,c));if(c.k!=='ear')c.r.order=Math.max(0,c.r.order-.3*c.lv);if(c.k==='bm'&&!(c.r.bm&&c.r.bm.until>G.turn+1))c.r.bm={t:G.turn,until:G.turn+3,price:Math.round(OPI.price*rnd(.65,.95)),stock:rint(6,10)+c.lv*3};}
  if(m.men)add('계원 품삯',-m.men);const hs=mgSubs(m).filter(o=>isMeAny(o.id)&&o.location&&o.status==='active');if(sum>0)for(const o of hs){const v=Math.round(sum*.15);if(v>0){rows.push([`${o.name} 몫`,-v]);inSeatOfMe(o.id,()=>huntPay(R(o.location),o.nation,v));}}
  const net=rows.reduce((s,x)=>s+x[1],0);m.gold=Math.round(m.gold+net);if(m.gold<0){const out=Math.min(m.men,Math.ceil(-m.gold/4));m.men-=out;m.gold=0;mgTell(L,`품삯이 밀려 계원 ${out}명이 떠났다.`,'war');}
  mgHeat(m,cs.reduce((s,c)=>s+c.lv*.6,0)+m.men/40-3.5);
  // 관군의 단속: 노출도가 높을수록, 치안이 좋을수록 잦다. 왕이 거느린 밀계는 제 나라 관군이 눈감아 준다
  for(const c of cs){if(!m.cells[c.r.id]||c.r.owner==='중립')continue;const own=c.r.owner===L.nation,p=(m.heat-22)/220*(.5+c.r.order/100)*(own&&L.king?.15:1);if(Math.random()<p)mgBust(L,c,own);}
  if(m.heat>=95){const lost=mgCells(m).filter(()=>Math.random()<.5);const x={...m.cells};for(const c of lost)delete x[c.r.id];m.cells=x;m.men=Math.round(m.men/2);m.heat=55;if(isMeAny(L.id))inSeatOfMe(L.id,()=>addFame(L,-10,'밀계의 우두머리라는 소문'));mgTell(L,`나라마다 밀계 토벌에 나섰다! 소굴 ${lost.length}곳과 계원 절반을 잃었다.`,'war');}
  for(const c of mgCells(m))for(const F of mgRivals(L,c.r.id))if(F.id>L.id&&Math.random()<mwHit(L,F)){const w=mgPow(m,c)+rnd(0,30)>mgPow(F.mg,F.mg.cells[c.r.id])+rnd(0,30),[A,D]=w?[L,F]:[F,L];mgTell(A,mgBeat(A,D,c.r.id),'big');break;}
  m.book=[{t:`${G.year}년 ${G.month}월`,rows,net,men:m.men,dm:m.men-men0,heat:m.heat,gold:m.gold},...(m.book||[])].slice(0,6);if(cs.length||m.men)mgTell(L,`이달의 장부: ${net>=0?'벌이':'손해'} 금전 ${net>=0?'+':'−'}${fmt(Math.abs(net))} · 곳간 ${fmt(m.gold)} · 계원 ${m.men}명 · ${mgHeatWord(m.heat)}.`);}
function mgBust(L,c,own){const m=L.mg,x={...m.cells},id=c.r.id;if(c.lv>1)x[id]={...x[id],lv:c.lv-1};else delete x[id];m.cells=x;m.men=Math.max(0,m.men-rint(4,8));mgHeat(m,-8);const known=Math.random()<.35;
  mgTell(L,`${c.r.displayName}의 ${MG_CELL[c.k].n} 소굴이 관군에 들켜 ${c.lv>1?'한 단계 무너졌다':'문을 닫았다'}.${known?' 배후가 나라는 것까지 드러났다!':''}`,'war');
  logTo(c.r.owner,`🚨 ${c.r.displayName}에서 밀계 「${m.nm}」의 소굴을 적발했다${known?` — 우두머리는 ${L.nation} ${L.name}!`:'. 배후는 알 수 없다'}.`,'event');if(!known)return;
  if(!own){const N=G.nations[c.r.owner];if(N&&N.relations)N.relations[L.nation]=clampN((N.relations[L.nation]||0)-10,-100,100);}
  else if(isMeAny(L.id))inSeatOfMe(L.id,()=>{addFame(L,-4,'밀계가 드러남');if(!L.king&&!isWander())G.favor=Math.max(0,(G.favor==null?50:G.favor)-10);});else L.loyalty=Math.max(0,(L.loyalty||50)-10);}
// 계주가 죽으면 간부인 플레이어, 같은 집안을 잇는 플레이어 차례로 물려받고, 없으면 흩어진다
function mgHeir(L){const m=L.mg,h=mgSubs(m).find(o=>isMeAny(o.id)&&o.status==='active')||(isMeAny(L.id)||m.hu?G.officers.find(o=>isMeAny(o.id)&&o.status==='active'&&o.nation===L.nation&&!mgOf(o)):null);
  if(!h){if(m.hu&&G.turn-(m.dead=m.dead||G.turn)<2)return;for(const id of m.sub||[]){const o=OFF(id);if(o)o.mgBoss=null;}L.mg=null;return;}
  const s=(m.sub||[]).filter(x=>x!==h.id);h.mgBoss=null;h.mg={...m,sub:s,dead:0};L.mg=null;for(const id of s){const o=OFF(id);if(o)o.mgBoss=h.id;}mgTell(h,`계주 ${cJo(L.name,'이','가')} 세상을 떠나 ${cJo(h.name,'이','가')} 밀계를 물려받았다.`,'big');}
// 컴퓨터의 밀계: 야심 있고 꾀 많은 이들이 드물게 세운다 (천하에 셋까지)
const MG_NAMES=['흑련계','야행계','청사계','월영계','묵림계','적호계','운무계','철선계'];
function mgWorld(){for(const L of G.officers){if(!L.mg)continue;if(L.status==='dead'){mgHeir(L);continue;}if(isMeAny(L.id))L.mg.hu=1;mgMonth(L);}
  for(const o of G.officers)if(o.mgBoss){const B=OFF(o.mgBoss);if(!B||!B.mg)o.mgBoss=null;}
  const ai=mgAll().filter(o=>!isMeAny(o.id)&&!o.mg.hu);if(ai.length<4&&Math.random()<.08){const c=G.officers.filter(o=>o.status==='active'&&!o.king&&!isMeAny(o.id)&&!mgOf(o)&&o.location&&ST(o,'int')>=68&&['ambit','sly'].includes(personaOf(o))),o=c.length&&pick(c),nm=o&&pick(MG_NAMES.filter(n=>!mgAll().some(x=>x.mg.nm===n)));if(o&&nm)o.mg={nm,t:G.turn,men:30,heat:0,gold:250,cells:{[o.location]:{k:'bm',lv:1,u:-1}},sub:[],book:[]};}
  for(const L of ai){const m=L.mg,n=mgCells(m).length;if(!n&&m.gold<MG.cell||L.status!=='active'||!L.location){if(!n)L.mg=null;continue;}if(m.heat>45)continue;if(m.men<20+n*10&&m.gold>150){m.men+=8;m.gold-=MG.hire;}else if(n<4&&m.gold>=MG.cell+80&&mgFree(m)>=MG.use){const id=pick([L.location,...neighborsOf(L.location)]);if(!m.cells[id]&&R(id).owner!=='중립'){m.gold-=MG.cell;m.cells={...m.cells,[id]:{k:pick(['bm','bm','knife','ear']),lv:1,u:-1}};}}}}
// 귀 소굴의 소식은 밀계 사람마다 따로 받는다
function mgNews(){const g=mgOf(meOf());if(!g)return;for(const c of mgCells(g.m)){if(c.k==='ear')mgSee(c.r,c.lv);}}
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);try{if(worldPass())mgWorld();if(seatPass())mgNews();}catch(e){console.error(e);}return r;};}
// 암시장 소굴이 있는 나라로는 밀수출이 덜 들킨다
{const _or=opiRisk;opiRisk=function(n){const v=_or.apply(this,arguments),g=mgOf(meOf());return g&&mgCells(g.m).some(c=>c.k==='bm'&&c.r.owner===n)?Math.max(.03,v-.1):v;};}

/* ---------- 화면 ---------- */
function mgDialog(tab){const me=meOf(),g=mgOf(me);UI.mgTab=tab=tab||UI.mgTab||'home';UI.mgOpen=true;if(!me)return;const r=R(me.location),no=mgNoAP();
  if(!g){modal(`<div id="mg-box"><h2>🌑 밀계(密契)를 맺는다</h2><p>신분은 그대로 둔 채, 뒤에서 몰래 사람을 거느리는 모임입니다. 고을마다 <b>소굴</b>을 차려 돈과 소식을 모으고, 자객과 도둑을 부립니다.</p>
      <p><input id="mg-nm" maxlength="8" autocomplete="off" placeholder="이름 (예: 흑련계)" style="width:200px"> <button class="small" id="mg-rnd">🎲 아무거나</button></p><p class="small muted">금전 ${MG.found} · 행동력 1 · 지금 쓸 수 있는 금전 ${r?fmt(huntPurse(r,G.player)):0}</p>
      <div class="modal-btns"><button onclick="closeModal()">그만두기</button><button class="primary" id="mg-go" ${!mgGo()||no||huntPurse(r,G.player)<MG.found?'disabled':''}>🌑 밀계를 맺는다</button></div></div>`,box=>{const I=box.querySelector('#mg-nm');for(const e of ['keydown','keyup','keypress'])I.addEventListener(e,x=>x.stopPropagation());box.querySelector('#mg-rnd').onclick=()=>{I.value=pick(MG_NAMES);};box.querySelector('#mg-go').onclick=()=>mgFound(I.value);});return;}
  const m=g.m,own=g.L===me,cs=mgCells(m),inc=cs.reduce((s,c)=>s+mgInc(m,c),0)-m.men;let h='';
  if(tab==='home')h=`<div class="kv"><span>계주</span><span>${esc(g.L.name)}${own?' (나)':''}</span><span>계원</span><span><b>${m.men}</b> / ${mgCap(m)}명 <small class="muted">· 미배치 ${Math.max(0,mgFree(m))}명</small></span><span>곳간</span><span><b>${fmt(m.gold)}</b>금 <small class="muted">· 다음 달 예상 증감 ${inc>=0?'+':'−'}${fmt(Math.abs(inc))}금</small></span><span>노출도</span><span><div class="opi-bar"><i style="width:${m.heat}%"></i></div><small>${Math.round(m.heat)} · ${mgHeatWord(m.heat)}</small></span></div>
    <div class="opi-row"><span>계원 모집 <small class="muted">비용 ${MG.hire}금 · 행동력 1 · 노출도 +3</small></span><span><button class="small primary" onclick="mgHire()" ${no||m.gold<MG.hire||m.men>=mgCap(m)?'disabled':''}>모집하기</button></span></div>
    <div class="opi-row"><span>곳간에 금전 넣기 <small class="muted">사용 가능 ${r?fmt(huntPurse(r,G.player)):0}금</small></span><span>${[100,500,1000].map(v=>`<button class="small" onclick="mgPut(${v})">${fmt(v)}</button>`).join('')}</span></div>
    ${own?`<div class="opi-row"><span>곳간에서 금전 꺼내기</span><span>${[100,500].map(v=>`<button class="small" onclick="mgPut(-${v})" ${m.gold<1?'disabled':''}>${v}</button>`).join('')}<button class="small" onclick="mgPut(-1e9)" ${m.gold<1?'disabled':''}>전액</button></span></div>`:'<p class="small muted">간부는 벌이가 난 달마다 1할 5푼을 몫으로 받습니다.</p>'}
    <p class="small muted">노출도가 높을수록 관군의 단속을 받을 가능성이 커집니다. 「빈민 돕기」 지령으로 노출도를 낮출 수 있습니다.</p>`;
  else if(tab==='cell'){const here=r&&!m.cells[r.id];h=cs.map(c=>{const used=m.cells[c.r.id].u===G.turn,rv=mgRivals(g.L,c.r.id).filter(F=>mwOn(m.kn,F.id));return `<div class="mg-cell"><div><b>${MG_CELL[c.k].ic} ${esc(c.r.displayName)}</b> <small class="muted">${esc(c.r.owner)} · ${MG_CELL[c.k].n} ${c.lv}단계 · 달마다 +${mgInc(m,c)}금${rv.length?` · <span style="color:#ff9a8a">「${esc(rv[0].mg.nm)}」도 숨어 있음</span>`:''}</small></div>
        <div class="line" style="flex-wrap:wrap;gap:5px">${used?'<small class="muted">이달의 지령을 마쳤습니다</small>':mgActs(g.L,m,c).map(([k,a])=>`<button class="small" title="${a.d} · 노출도 ${a.heat>0?'+':'−'}${Math.abs(a.heat)}" onclick="mgOrder(${c.r.id},'${k}')" ${m.gold<a.cost?'disabled':''}>${a.n} <small>${a.cost}금${a.p?` · ${Math.round(mgOdds(m,c,c.r,a.p)*100)}%`:''}</small></button>`).join('')}
        ${c.lv<3?`<button class="small" onclick="mgUp(${c.r.id})" ${m.gold<MG.up[c.lv+1]?'disabled':''}>⬆ 키우기 <small>${MG.up[c.lv+1]}금</small></button>`:''}<button class="small danger" onclick="mgShut(${c.r.id})">거두기</button></div></div>`;}).join('')||'<p class="muted">아직 소굴이 없습니다.</p>';
    if(here)h+=`<h4 style="margin-top:12px">지금 있는 ${esc(r.displayName)}에 차리기 <small class="muted">곳간 ${MG.cell}금 · 행동력 1 · 미배치 계원 ${MG.use}명</small></h4>${Object.entries(MG_CELL).map(([k,c])=>`<div class="opi-row"><span>${c.ic} <b>${c.n}</b> <small class="muted">${c.d}</small></span><span><button class="small primary" onclick="mgOpen('${k}')" ${no||m.gold<MG.cell||mgFree(m)<MG.use||cs.length>=MG.cells||!mgGo()?'disabled':''}>차린다</button></span></div>`).join('')}`;else if(cs.length)h+='<p class="small muted">다른 고을로 가면 그곳에 새 소굴을 차릴 수 있습니다.</p>';}
  else if(tab==='sub'){const S=mgSubs(m);h=`<p class="small muted">간부 한 명마다 계원 자리 +10, 벌이 +5%, 지령 성공 +3%. 소굴을 함께 부립니다.</p><div class="olist">${S.map(o=>`<div class="orow" style="justify-content:space-between">${portraitHTML(o,34)}<span style="flex:1"><b>${esc(o.name)}</b> <small class="muted">${esc(o.nation)}${isMeAny(o.id)?' · 플레이어':''}</small></span>${own?`<button class="small" onclick="mgDrop(${o.id})">내보내기</button>`:''}</div>`).join('')||'<p class="muted">아직 간부가 없습니다.</p>'}</div>`;
    if(S.length<MG.subs){const hu=o=>isMeAny(o.id),C=G.officers.filter(o=>o!==me&&!mgOf(o)&&o.status==='active'&&(hu(o)||!mgJoinWhy(me,o))).sort((a,b)=>hu(b)-hu(a)||bondOf(me,b)-bondOf(me,a)).slice(0,8);h+=`<h4 style="margin-top:10px">밀계에 초대하기 <small class="muted">행동력 1 · 친밀 50부터 · 고을의 체류 인물을 눌러도 초대할 수 있습니다</small></h4><div class="olist">${C.map(o=>`<div class="orow" style="justify-content:space-between">${portraitHTML(o,34)}<span style="flex:1"><b>${esc(o.name)}</b> <small class="muted">${esc(o.nation)} · 친밀 ${Math.round(bondOf(me,o))} · ${hu(o)?'플레이어 (직접 답함)':'들어올 듯 '+Math.round(mgJoinOdds(me,o)*100)+'%'}</small></span><button class="small primary" onclick="mgInvite(${o.id})" ${no?'disabled':''}>초대한다</button></div>`).join('')||'<p class="muted">친밀 50이 넘는 사람이 없습니다.</p>'}</div>`;}}
  else if(tab==='base')h=dbBody(r);
  else if(tab==='war')h=mwTab(g);
  if(tab==='home'||!h)h+='<details class="mw-bk"'+(tab==='book'?' open':'')+'><summary>밀계 장부</summary>'+((m.book||[]).map(b=>`<div class="mg-cell"><div><b>${esc(b.t)}</b> <b style="color:${b.net>=0?'#ffe39a':'#ff9a8a'}">${b.net>=0?'+':'−'}${fmt(Math.abs(b.net))}금</b> <small class="muted">곳간 ${fmt(b.gold)} · 계원 ${b.men}명${b.dm?` (${b.dm>0?'+':'−'}${Math.abs(b.dm)})`:''} · 노출도 ${Math.round(b.heat)}</small></div>${b.rows.map(([t,v])=>`<div class="mg-bk"><span>${esc(t)}</span><span style="color:${v>=0?'#ffe39a':'#f2a99b'}">${v>=0?'+':'−'}${fmt(Math.abs(v))}</span></div>`).join('')}</div>`).join('')||'<p class="muted">한 달이 지나면 첫 장부가 적힙니다.</p>')+'</details>';
  modal(`<div id="mg-box"><h2>🌑 밀계 「${esc(m.nm)}」</h2><div class="cp-tabs">${[['home','살림'],['cell',`소굴·지령 <em>${cs.length}</em>`],['sub',`간부 <em>${mgSubs(m).length}</em>`],['base','본거지'],['war',`다른 밀계·밀명${m.job?' <em>!</em>':''}`]].map(([k,l])=>`<button class="${k===tab?'on':''}" onclick="mgDialog('${k}')">${l}</button>`).join('')}</div>${h}<div class="modal-btns"><button class="danger" onclick="mgEnd()">${own?'밀계 해산':'밀계 탈퇴'}</button><button class="primary" onclick="closeModal()">닫기</button></div></div>`);}
function mgCardHTML(){const me=meOf();if(!me)return '';const g=mgOf(me);return `<div class="cmd"><h4>🌑 밀계 <span class="small muted">${g?`「${esc(g.m.nm)}」 소굴 ${mgCells(g.m).length} · 곳간 ${fmt(g.m.gold)}금`:'몰래 맺은 모임'}</span></h4><p class="small">${g?`계원 ${g.m.men}명 · ${mgHeatWord(g.m.heat)}`:'지금 신분을 그대로 둔 채, 뒤에서 몰래 사람을 거느립니다.'}</p><button class="primary" onclick="cmdPopClose();mgDialog('home')">🌑 ${g?'밀계 살펴보기':'밀계 맺기'}</button></div>`;}
// 밀계는 왕의 처소나 자택(사저)에서만 부린다. 집이 없는 방랑군은 머무는 곳 첫 화면에서 (ui.js 방랑군 칸)
{const _od=officerDetail;officerDetail=function(id){const r=_od.apply(this,arguments),kv=id===G.me&&document.querySelector('#modal-box .det-head .kv'),g=kv&&mgOf(meOf());if(g)kv.insertAdjacentHTML('beforeend',`<span>밀계</span><span>「${esc(g.m.nm)}」 ${g.L.id===G.me?'계주':'간부'} <small class="muted">${isWander()?'머무는 곳':meOf().king?'왕의 처소':'사저'}에서 부립니다</small></span>`);return r;};}
if(typeof MPD_ICON!=='undefined'){MPD_ICON.milgye='🌑';const _at=mpAskText;mpAskText=function(d){if(d.k!=='milgye')return _at.apply(this,arguments);return {n:'밀계',t:'밀계에 들라고 은밀히 청해 왔습니다',h:`밀계 「${esc(mgClean(d.a.nm))}」의 간부가 됩니다. 소굴을 함께 부리고, 벌이가 난 달마다 1할 5푼을 몫으로 받습니다. 나라가 달라도 함께할 수 있습니다.`,no:mgOf(meOf())?'이미 밀계에 있습니다':''};};}
