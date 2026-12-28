/* ============================================================================
   의형제: 친밀 70이 넘은 사람과 하늘에 맹세하고 형제가 된다 (한 사람에게 의형제는 살아 있는 이로 4명까지)
   - o.sworn [인물 id…]  o.swV 맹세의 말 (die 생사 · just 충의 · share 고락)  o.swNo {id: 다시 청할 수 있는 달}
   - 한 무리는 모두 서로 의형제다. 새 사람이 들어오면 무리 전체와 형제가 된다
   - swornOf / isSworn 은 strategy.js 에 있다 (친밀 +20, 충성·회유는 kinIn 으로 피붙이처럼 센다)
   ============================================================================ */
const SWORN_MAX=4,SWORN_BOND=70,SWORN_GOLD=100;
const SWORN_VOW={
  die:{ic:'⚔',n:'생사의 맹세',say:'한날한시에 태어나지 못했으나, 한날한시에 죽기를 바라노라.',eff:'같은 싸움터에 서면 사기와 공격이 두 배로 더 오릅니다'},
  just:{ic:'🏛',n:'충의의 맹세',say:'위로는 나라에 보답하고 아래로는 백성을 편안케 하리라.',eff:'같은 나라에 있는 의형제의 충성이 달마다 1.5씩 오릅니다'},
  share:{ic:'🍶',n:'고락의 맹세',say:'기쁨은 함께 나누고, 어려움은 함께 짊어지리라.',eff:'의형제가 선물과 약을 두 배로 자주 보내옵니다'}};
const SWORN_PLACE={봄:'복숭아꽃이 흐드러진 동산에서',여름:'녹음 짙은 느티나무 아래에서',가을:'단풍이 붉게 물든 언덕에서',겨울:'흰 눈이 소복이 쌓인 솔숲에서'};
const swGroup=o=>[o,...swornOf(o)];
const swUnion=(a,b)=>[...new Set([...swGroup(a),...swGroup(b)])];
// 무리 이름과, 나에게 상대가 무엇이 되는지
const swWord=L=>L.every(isF)?'의자매':L.some(isF)?'의남매':'의형제';
const swRel=(o,x)=>x.age>o.age||x.age===o.age&&x.id<o.id?(isF(x)?(isF(o)?'의언니':'의누님'):(isF(o)?'의오라비':'의형')):(isF(x)?'의누이':'의제');
const swMerge=(L,v)=>{for(const x of L){const dead=(x.sworn||[]).filter(i=>!L.some(y=>y.id===i));x.sworn=[...L.filter(y=>y!==x).map(y=>y.id),...dead];x.swV=v;}for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)addBond(L[i],L[j],5);};
// 맺을 수 없는 까닭 (빈 글이면 맺을 수 있다)
function swornWhy(me,o,far){if(!me||!o||me===o||o.status!=='active')return '맺을 수 없습니다';if(isSworn(me,o))return '이미 의형제입니다';
  if(kinOf(me).includes(o)||spOff(me)===o)return '이미 한집안 사람입니다';if(me.age<15||o.age<15)return '열다섯 살이 넘어야 합니다';
  if(swornOf(me).length>=SWORN_MAX)return `의형제는 ${SWORN_MAX}명까지입니다`;if(feudOf(me,o)>=20)return '서로 쌓인 원한부터 풀어야 합니다';
  const b=bondOf(me,o);if(b<SWORN_BOND)return `친밀 ${SWORN_BOND}이 필요합니다 (지금 ${b})`;
  const U=swUnion(me,o);if(U.length>SWORN_MAX+1)return `${cJo(o.name,'은','는')} 이미 의형제가 ${swornOf(o).length}명 있어, 합치면 ${SWORN_MAX}명을 넘습니다`;
  for(const a of swornOf(me))if(feudOf(a,o)>=30)return `의형제 ${cJo(a.name,'이','가')} 원한이 있어 반대합니다`;for(const a of swornOf(o))if(feudOf(a,me)>=30)return `${o.name}의 의형제 ${cJo(a.name,'이','가')} 반대합니다`;
  const no=(me.swNo||{})[o.id];if(no>G.turn)return `마음을 돌릴 때까지 ${no-G.turn}달 더 기다려야 합니다`;return far?'':meetCheck(me,o)||'';}
const swornOdds=(me,o)=>clampN(.5+(bondOf(me,o)-SWORN_BOND)/60+compat(me,o)*.12+(ST(me,'cha')-60)/300-(o.king?.15:0)-(o.nation!==me.nation?.2:0),.15,.97);
const swNo=(me,o,n)=>{me.swNo={...(me.swNo||{}),[o.id]:G.turn+n};};
const swFaces=(L,me)=>`<div class="sw-row">${L.slice().sort((a,b)=>b.age-a.age||a.id-b.id).map(x=>`<div>${portraitHTML(x,64)}<b>${esc(x.name)}</b><small class="muted">${x.age}세 · ${x===me?'나':swRel(me,x)}</small></div>`).join('')}</div>`;

/* ---------- 맹세하기 ---------- */
async function swornAsk(id,theirs){const me=meOf(),o=OFF(id),far=!!theirs;let why=swornWhy(me,o,far);if(why)return toast(why,3500);const N=G.nations[G.player],r=R(me.location),mp=typeof mpFoeMe==='function'?mpFoeMe(id):-1;
  if(!theirs){if(usesAP(G.player)&&N.ap<=0)return toast('행동력이 없습니다');if(huntPurse(r,G.player)<SWORN_GOLD)return toast(`제물과 술을 마련할 금전 ${SWORN_GOLD}이 모자랍니다`,3500);if(mp>=0&&mpWaiting(mp,'sworn'))return toast('이미 뜻을 전했습니다. 답을 기다리는 중입니다');}
  const L=swUnion(me,o),v0=swornOf(me).length?me.swV:swornOf(o).length?o.swV:null,p=Math.round(swornOdds(me,o)*100);
  const intro=theirs?`<p>${esc(cJo(o.name,'이','가'))} 술잔을 내려놓고 자세를 고쳐 앉는다.<br>“오래 지켜보았습니다. 저와 ${swWord(L).replace('의','의(義)로 맺은 ')}가 되어 주시겠습니까?”</p>`:`<p>${SWORN_PLACE[SEASON()]} 제물을 차리고 향을 피워 하늘에 맹세합니다.${mp>=0?' 상대가 받아들이면 이루어집니다.':` 받아들일 가능성 <b style="color:${p>=60?'#9fd68a':'#ffd36b'}">${p}%</b>`}</p>`;
  const vow=k=>`<b>${SWORN_VOW[k].ic} ${SWORN_VOW[k].n}</b><br><small>“${SWORN_VOW[k].say}”</small><br><small class="muted">${SWORN_VOW[k].eff}</small>`;
  const v=await ask(`🍑 ${swWord(L)} 맺기`,`${swFaces(L,me)}${intro}${v0?`<div class="sw-vow">${vow(v0)}</div>`:`<p class="small muted">맹세의 말을 고르세요. 나중에 들어오는 의형제도 이 맹세를 따릅니다.</p>${Object.keys(SWORN_VOW).map(k=>`<div class="sw-vow">${vow(k)}</div>`).join('')}`}${theirs?'':`<p class="small muted">행동력 1 · 금전 ${SWORN_GOLD}</p>`}`,
    [{label:theirs?'정중히 사양한다':'그만두기',value:0},...(v0?[{label:'🍑 함께 맹세한다',value:v0,cls:'primary'}]:Object.keys(SWORN_VOW).map(k=>({label:`${SWORN_VOW[k].ic} ${SWORN_VOW[k].n}`,value:k,cls:'primary'})))]);
  if(!v){if(theirs){swNo(me,o,8);addBond(me,o,-3);logMsg(`🍑 ${o.name}의 뜻을 정중히 사양했다.`,'event');}return;}
  why=swornWhy(me,o,far);if(why)return toast(why,3500);
  if(!theirs){huntPay(r,G.player,-SWORN_GOLD);if(usesAP(G.player))N.ap--;
    if(mp>=0){mpDeal(mp,'sworn',{v},x=>{if(!x){swNo(me,o,2);return mpTell(`🍑 ${cJo(o.name,'이','가')} 아직 때가 아니라며 사양했다.`);}const y=swornWhy(me,o,true);if(y)return mpTell('🍑 '+y);const t=swornDo(me,o,v);mpNote(mp,t,true);refreshAll();swornShow(me,t);});toast(`📨 ${o.name}에게 의형제의 뜻을 전했습니다. 답을 기다립니다`,3500);return refreshAll();}
    if(Math.random()*100>=p){swNo(me,o,2);const b=bondOf(me,o);addBond(me,o,-2);const m=`🍑 ${cJo(o.name,'이','가')} “뜻은 고마우나 아직 때가 아닌 듯합니다”라며 사양했다. ${bondChg(me,o,b)}`;actSfx('fail');logMsg(m,'event');toast(m,4500);refreshAll();return;}}
  swornShow(me,swornDo(me,o,v));}
// 실제로 맺는다 (알림 글을 돌려준다)
function swornDo(me,o,v){const L=swUnion(me,o);v=swornOf(me).length&&me.swV||swornOf(o).length&&o.swV||(SWORN_VOW[v]?v:'share');swMerge(L,v);addBond(me,o,10);addFame(me,5,'의형제를 맺음');
  for(const x of L)if(x!==me&&!x.king&&!isMeAny(x.id)&&x.nation===me.nation)x.loyalty=Math.min(100,x.loyalty+15);
  const t=`🍑 ${L.slice().sort((a,b)=>b.age-a.age).map(x=>x.name).join('·')} — ${SWORN_PLACE[SEASON()]} ${cJo(swWord(L),'을','를')} 맺었다! (${SWORN_VOW[v].n})`;logMsg(t,'big');return t;}
function swornShow(me,t){sfx('bestow');refreshAll();const L=swGroup(me),V=SWORN_VOW[me.swV]||SWORN_VOW.share;
  ask(`🍑 ${cJo(swWord(L),'이','가')} 되었습니다`,`${swFaces(L,me)}<div class="sw-vow" style="text-align:center">“${V.say}”</div><p class="small">친밀이 크게 오르고, 같은 싸움터에 서면 힘이 나며, 나라가 달라도 서로를 잊지 않습니다. 의형제를 죽인 나라에는 모두가 원한을 품습니다.</p>`,[{label:'잔을 들어 함께 마신다',value:1,cls:'primary'}]).then(()=>refreshAll());}
const SEASON=()=>MONTH_SEASON(G.month);

/* ---------- 의절 ---------- */
function swornLeave(o){for(const x of swornOf(o))x.sworn=(x.sworn||[]).filter(i=>i!==o.id);o.sworn=[];delete o.swV;}
async function swornBreak(id){const me=meOf(),o=OFF(id);if(!isSworn(me,o))return;const all=swornOf(me).length>1;
  const v=await ask('🗡 의절',`<p><b>${esc(o.name)}</b>과의 맹세를 깨뜨립니다.${all?' 다른 의형제들과의 맹세는 남습니다.':''}</p><p class="small" style="color:#ffb08a">친밀이 크게 떨어지고, 명성 −8, 상대의 충성 −15. 열두 달 동안 다시 맺을 수 없습니다.</p>`,[{label:'그만두기',value:0},{label:'옷자락을 베어 의절한다',value:1,cls:'danger'}]);
  if(!v||!isSworn(me,o))return;const i=typeof mpFoeMe==='function'?mpFoeMe(id):-1;swornCut(me,o);addFame(me,-8,'의절');const m=`🗡 ${cJo(me.name,'은','는')} ${cJo(o.name,'과','와')} 의절했다.`;logMsg(m,'war');toast(m,4000);if(i>=0)mpNote(i,m,true);refreshAll();officerDetail(id);}
// a가 b를 무리에서 내보낸다 (b의 다른 의형제들도 b와 멀어진다)
function swornCut(a,b){for(const x of swornOf(b))if(x!==a)addBond(x,b,-10);swornLeave(b);addBond(a,b,-40);swNo(a,b,12);if(!b.king&&!isMeAny(b.id))b.loyalty=Math.max(0,b.loyalty-15);}

/* ---------- 싸움터 ---------- */
// 같은 편에 의형제가 있으면 사기·공격이 오른다 (battle.js createSquads · 자동 전투)
function swornFight(o,offs){const n=Math.min(3,swornOf(o).filter(x=>(offs||[]).some(y=>y.id===x.id)).length);if(!n)return null;const k=o.swV==='die'?2:1;return {mor:(3+n*2)*k,atk:(.02+n*.02)*k};}
function swornAuto(offs){let s=0;for(const o of offs||[]){const f=swornFight(o,offs);if(f)s+=f.atk/2;}return 1+Math.min(.12,s);}
// 의형제가 쓰러지면 남은 형제의 부대가 분노로 일어선다
function swornRage(u){if(!u.officer||!(u.officer.sworn||[]).length)return;for(const q of B.squads){const g=q.general;if(q.side!==u.side||!g||g===u||g.dead||!isSworn(g.officer,u.officer))continue;q.morale=Math.min(100,Math.max(q.morale,q.base||50)+20);q.dmgMul=(q.dmgMul||1)*1.2;addText(g.x,g.y-84,`${u.officer.name}의 원수!`,'#ffe9a8','#8f1f1b',2);}}

/* ---------- 죽음·풀려남·배신 ---------- */
{const _km=kinMourn;kinMourn=function(dead,by,v){const r=_km.apply(this,arguments);for(const k of swornOf(dead)){if(k.status!=='active'&&k.status!=='captive'||kinOf(dead).includes(k))continue;grudge(k,by,v+10);if(by===k.nation)k.loyalty=Math.max(0,k.loyalty-v*.5);if(v>=30)logTo(k.nation,`🍑 ${cJo(k.name,'이','가')} 의형제 ${dead.name}의 죽음에 통곡하며 ${by===k.nation?'나라를 원망한다':by+'에 원한을 품었다'}.`,'war');}return r;};}
{const _ca=captiveAct;captiveAct=function(o,act,by){const m=_ca.apply(this,arguments);if(act==='free'&&o)for(const x of swornOf(o))grudge(x,by||G.player,-15);return m;};}
// 사람이 맡은 인물의 의형제는 같은 나라에 있는 한 나라를 버리지 않는다
{const _bt=betray;betray=function(o){if(o&&swornOf(o).some(x=>x.nation===o.nation&&x.status==='active'&&(isMeAny(x.id)||x.king))){o.loyalty=Math.max(35,o.loyalty);return;}return _bt.apply(this,arguments);};}
{const _lo=letterOdds;letterOdds=function(o){const p=_lo.apply(this,arguments);return p>0&&isSworn(meOf(),o)?clampN(p+.25,.02,.9):p;};}

/* ---------- 달마다 ---------- */
// 세상 몫: 인물끼리도 드물게 맺는다. 나라를 떠났다 다시 나온 의형제는 새 자리로 이어 준다
function swornWorld(){for(const o of G.officers){if(!(o.sworn||[]).length||o.status==='dead')continue;
    o.sworn=o.sworn.filter(OFF);if(!o.king&&!isMeAny(o.id)){const n=swornOf(o).filter(x=>x.nation===o.nation&&x.status==='active').length;if(n)o.loyalty=Math.min(100,o.loyalty+(o.swV==='just'?1.5:.5));}}
  if(Math.random()>.06)return;const P=[];for(const k in G.bonds||{}){if(G.bonds[k]<48)continue;const [a,b]=k.split('-').map(x=>OFF(+x));if(!a||!b||a.nation!==b.nation||isMeAny(a.id)||isMeAny(b.id)||a.location!==b.location||a.status!=='active'||b.status!=='active'||isSworn(a,b)||kinOf(a).includes(b)||spOff(a)===b||feudOf(a,b)>=10||a.age<15||b.age<15||swUnion(a,b).length>SWORN_MAX+1||swUnion(a,b).some(x=>isMeAny(x.id)))continue;P.push([a,b]);}
  if(!P.length)return;const [a,b]=pick(P),L=swUnion(a,b);swMerge(L,a.swV||b.swV||pick(Object.keys(SWORN_VOW)));logTo(a.nation,`🍑 ${cJo(a.name,'과','와')} ${cJo(b.name,'이','가')} 의형제를 맺었다는 이야기가 퍼졌다.`,'event');}
// 내 몫: 돌아가신 형제 기리기 · 도움 · 찾아옴 · 의절 · 청해 옴
function swornMine(){const me=meOf();if(!me)return;
  for(const i of me.sworn||[]){const x=OFF(i);if(x&&x.status==='dead'&&!(me.swM||[]).includes(i)){me.swM=[...(me.swM||[]),i];logMsg(`🕯 의형제 ${cJo(x.name,'이','가')} 세상을 떠났다. ${cJo(me.name,'은','는')} 사흘 밤낮을 목 놓아 울었다.`,'big');}}
  const f=me.swV==='share'?2:1;
  for(const x of swornOf(me)){if(isMeAny(x.id))continue;
    if(bondOf(me,x)<35||feudOf(me,x)>=40){swornCut(me,x);logMsg(`🗡 ${cJo(x.name,'이','가')} 옷자락을 베어 던지며 의절을 알려 왔다. 멀어진 마음을 돌리지 못했다.`,'war');continue;}
    if(x.status==='ronin'&&me.status==='active'&&!me.travel&&!me.marching&&Math.random()<.5){swornCome(me,x);continue;}
    if(x.status==='active'&&me.injured>0&&Math.random()<.35*f){me.injured=Math.max(0,me.injured-1);logMsg(`🍑 의형제 ${cJo(x.name,'이','가')} 귀한 약을 보내왔다. 상처가 빨리 아문다${me.injured?` (${me.injured}달 남음)`:' (다 나음)'}.`,'event');continue;}
    if(x.status==='active'&&me.location&&!me.travel&&Math.random()<.05*f){const g=rint(4,12)*10;huntPay(R(me.location),G.player,g);logMsg(`🍑 의형제 ${cJo(x.name,'이','가')} 안부 편지와 함께 금전 ${g}을 보내왔다.`,'event');}}
  if(me.status!=='active'||me.travel||me.marching||swornOf(me).length>=SWORN_MAX||(G.pending||[]).some(e=>e.sworn))return;
  const c=G.officers.filter(o=>o!==me&&!o.king&&!isMeAny(o.id)&&o.location===me.location&&bondOf(me,o)>=SWORN_BOND+5&&!swornWhy(me,o));if(c.length&&Math.random()<.12)(G.pending=G.pending||[]).push({kind:'match',sworn:pick(c).id});}
// 떠돌던 의형제가 소식을 듣고 찾아온다
function swornCome(me,x){G.ronin=G.ronin.filter(p=>p.name!==x.name);const rs=ranksOf(me.nation);x.status='active';x.nation=me.nation;x.location=me.location||(capOf(me.nation)||{}).id||null;x.king=false;if(x.role==='왕')x.role='장군';x.loyalty=88;x.captor=null;x.traitorTo=null;x.busy=false;x.travel=null;x.marching=false;x.rank=isWander()||!rs.length?null:rs[rs.length-1].id;
  logMsg(`🍑 떠돌던 의형제 ${cJo(x.name,'이','가')} ${cJo(me.name,'을','를')} 찾아와 함께하기로 했다!`,'big');}
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);try{if(worldPass())swornWorld();if(seatPass())swornMine();}catch(e){console.error(e);}return r;};}
{const _md=matchDialog;matchDialog=function(ev,next){if(!ev||!ev.sworn)return _md.apply(this,arguments);if(swornWhy(meOf(),OFF(ev.sworn),true)){next&&next();return;}swornAsk(ev.sworn,true).then(()=>next&&next(),e=>{console.error(e);next&&next();});};}

/* ---------- 화면 ---------- */
function swornBtn(o,cls){const me=meOf();if(!me||!o||o===me||o.status!=='active')return '';if(isSworn(me,o))return `<button class="${cls||''} danger" data-sw="cut">🗡 의절하기</button>`;const w=swornWhy(me,o);return `<button class="${cls||''}" data-sw="ask" ${w?'disabled':''}>🍑 의형제 맺기 <span class="small muted">${w?esc(w):`행동력 1 · 금전 ${SWORN_GOLD}`}</span></button>`;}
const swBind=(box,id)=>box.querySelectorAll('[data-sw]').forEach(b=>b.onclick=e=>{e.stopPropagation();closeQuick();b.dataset.sw==='ask'?swornAsk(id):swornBreak(id);});
{const _od=officerDetail;officerDetail=function(id){const r=_od.apply(this,arguments),o=OFF(id),box=$('modal-box');if(!o||!box)return r;const h=[...box.querySelectorAll('h4')].find(x=>x.textContent==='가족·혈연');if(!h)return r;
  const L=(o.sworn||[]).map(OFF).filter(Boolean),kin=[...h.parentNode.querySelectorAll('.small')].find(x=>x.firstElementChild&&x.firstElementChild.textContent==='혈연');
  if(kin){kin.insertAdjacentHTML('afterend',`<div class="small sw-line" style="margin-top:4px"><b>의형제</b> ${L.length?L.map(x=>`<a href="#" data-swk="${x.id}">${esc(x.name)}</a> <span class="muted">(${x.status==='dead'?'고인':swRel(o,x)+(x.nation!==o.nation?' · '+x.nation:'')+(x.status==='captive'?' · 포로':x.status==='ronin'?' · 재야':'')})</span>`).join(' · ')+(o.swV?` <span class="muted">— ${SWORN_VOW[o.swV].n}</span>`:''):'없음'}</div>`);
    h.parentNode.querySelectorAll('[data-swk]').forEach(a=>a.onclick=e=>{e.preventDefault();officerDetail(+a.dataset.swk);});}
  const line=box.querySelector('button[data-meet="talk"]');if(line)line.insertAdjacentHTML('afterend',swornBtn(o));else if(isSworn(meOf(),o)){const mb=box.querySelector('.modal-btns');if(mb)mb.insertAdjacentHTML('afterbegin',swornBtn(o));}swBind(box,id);return r;};}
{const _qm=quickMeet;quickMeet=function(id){_qm.apply(this,arguments);const box=$('quick-meet'),o=OFF(id),me=meOf();if(!box||!o||!me||o===me||isSworn(me,o)||bondOf(me,o)<50||meetCheck(me,o))return;const d=box.querySelector('[data-q="detail"]');if(d)d.insertAdjacentHTML('beforebegin',swornBtn(o));swBind(box,id);box.style.top=Math.max(8,Math.min(parseFloat(box.style.top)||0,innerHeight-box.offsetHeight-8))+'px';};}
// 사저: 내 의형제와, 의형제가 될 만한 사람
function swornCardHTML(){const me=meOf();if(!me)return '';const L=swornOf(me),row=(x,sub,btn)=>`<div class="orow" style="justify-content:space-between">${portraitHTML(x,34)}<span style="flex:1"><b>${esc(x.name)}</b> <small class="muted">${sub}</small></span>${btn}</div>`,at=x=>x.status==='captive'?'포로':x.status==='ronin'?'떠도는 중':x.location&&R(x.location)?esc(R(x.location).displayName):'길 위';
  const c=L.length>=SWORN_MAX?[]:G.officers.filter(o=>o!==me&&o.status==='active'&&!isSworn(me,o)&&!kinOf(me).includes(o)&&spOff(me)!==o&&bondOf(me,o)>=40).sort((a,b)=>bondOf(me,b)-bondOf(me,a)).slice(0,4);
  return `<div class="cmd sw-card"><h4>🍑 의형제 ${L.length}/${SWORN_MAX}<span class="small">${L.length&&me.swV?SWORN_VOW[me.swV].n:'친밀 '+SWORN_BOND+' 이상'}</span></h4>${L.map(x=>row(x,`${swRel(me,x)} · 친밀 ${bondOf(me,x)} · ${x.nation!==me.nation?esc(x.nation)+' ':''}${at(x)}`,`<button class="small" onclick="officerDetail(${x.id})">👤 자세히</button>`)).join('')}
    ${c.length?`<p class="small muted" style="margin:6px 0 2px">의형제가 될 만한 사람</p>${c.map(x=>{const w=swornWhy(me,x);return row(x,`친밀 ${bondOf(me,x)}${w?' · '+esc(w):''}`,w?`<button class="small" onclick="officerDetail(${x.id})">👤 자세히</button>`:`<button class="small primary" onclick="swornAsk(${x.id})">🍑 청하기</button>`);}).join('')}`:L.length?'':'<p class="small muted">아직 가까운 사람이 없습니다. 대화와 선물, 연회로 친밀을 쌓아 보세요.</p>'}</div>`;}
{const _ft=ftTies;ftTies=function(o){const h=_ft.apply(this,arguments),L=swornOf(o);if(!L.length)return h;return `<h4>🍑 의형제 ${L.length}${o.swV?` <small class="muted">${SWORN_VOW[o.swV].n}</small>`:''}</h4><div class="wd-list">${L.map(x=>`<div class="wd-m rel-row"><button class="ft-name" data-ft="${ftOff(x.id)}">${natFace(portraitHTML(x,42),natOf(x))}<span><b>${esc(x.name)}</b> <small class="muted">${x.age}세</small> ${personaTag(x)}</span></button><div class="line"><small style="color:#ffd9a8">${swRel(o,x)} (${bondOf(o,x)})</small></div></div>`).join('')}</div>${h}`;};}

/* ---------- 함께 하기: 상대가 맡은 인물에게는 묻는다 ---------- */
if(typeof MPD_ICON!=='undefined'){MPD_ICON.sworn='🍑';const _at=mpAskText;mpAskText=function(d){if(d.k!=='sworn')return _at.apply(this,arguments);const me=meOf(),o=mpMeOff(d.from),V=SWORN_VOW[d.a.v]||SWORN_VOW.share,w=swornWhy(me,o,true);return {n:'의형제',t:'의형제를 맺자고 합니다',h:`“${V.say}”<br><small class="muted">${V.n} · ${V.eff}</small>`,no:w||''};};}
