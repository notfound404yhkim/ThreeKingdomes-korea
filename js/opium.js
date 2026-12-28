/* ============================================================================
   암시장과 아편: 힘은 두 배가 되지만 몸과 이름을 갉아먹는 위험한 물건
   - r.bm {t 온 달, until 떠나는 달, price 파는 값, stock 남은 물건}  암시장 상인이 머무는 고을 (N.bmT 나라마다 쉬는 달)
   - o.opi {have 가진 첩, add 중독 0~100, until 약 기운이 끝나는 달, n 지금까지 먹은 횟수(= 줄어든 수명)}
   - o.opx [{to, n, price, due}] 다른 나라로 가는 밀수 짐 · N.opiSat 그 나라에 퍼진 정도 · N.opiBan 금지령이 끝나는 달
   ============================================================================ */
const OPI={price:90,months:3,add:22,max:60,ship:30,ships:3,cure:150,cureAdd:35};
const opiOf=o=>(o&&o.opi)||{have:0,add:0,until:0,n:0},opiSet=(o,x)=>{o.opi={...opiOf(o),...x};};
const opiOn=o=>!!(o&&o.opi&&o.opi.until>G.turn);
// 약 기운이 도는 동안의 배수 (중독이 깊으면 내성이 생긴다)와, 끊겼을 때의 금단
const opiMul=o=>{if(!o||!o.opi||!G)return 1;const a=o.opi.add||0;if(opiOn(o))return a>=90?1.5:a>=60?1.75:2;return a>=20?1-(.1+a/250):1;};
const opiWord=a=>a>=80?'폐인 직전':a>=60?'깊은 중독':a>=40?'중독':a>=20?'의존':a>0?'옅은 흔적':'없음';
{const _sm=statMul;statMul=function(o){return _sm.apply(this,arguments)*opiMul(o);};}
// 싸움터: 직접 휘두르는 공격(무력 두 배와 합쳐 두 배쯤)과 그 부대 (battle.js), 자동 전투
const opiAtk=o=>opiOn(o)?1.3:1;
const opiAuto=offs=>(offs||[]).some(opiOn)?1.15:1;

/* ---------- 암시장 상인 ---------- */
const bmHere=r=>!!(r&&r.bm&&r.bm.until>G.turn);
const bmBid=r=>Math.max(1,Math.round(r.bm.price*.75));
function bmSpawn(r,n){const big=Math.random()<.2;r.bm={t:G.turn,until:G.turn+3,price:Math.round(OPI.price*rnd(.7,1.3)),stock:big?rint(20,32):rint(6,15)};
  logTo(n,`🌺 ${r.displayName} 시장 뒷골목에 암시장 상인이 숨어들었다는 소문이 돈다 (두 달쯤 머무름).`,'event');}
function bmMonthly(){for(const r of G.regions)if(r.bm&&r.bm.until<=G.turn+1)r.bm=null;
  for(const n in G.nations){const N=G.nations[n];if(!N)continue;if(N.opiSat){N.opiSat=Math.max(0,N.opiSat-7);if(!(N.opiBan>G.turn)&&N.opiSat>=60&&realNation(n)&&Math.random()<.4){N.opiBan=G.turn+7;logTo([n,...humanOpi(n)],`🚫 ${cJo(n,'이','가')} 아편 금지령을 내렸다. 여섯 달 동안 나루와 고갯길을 샅샅이 뒤진다.`,'event');}}}
  for(const o of G.officers){if(!isMeAny(o.id)||o.status!=='active'||!o.location)continue;const N=G.nations[o.nation];if(!N||G.turn-(N.bmT==null?-1:N.bmT)<4||Math.random()>.3)continue;
    const own=N.wander?[]:regionsOf(o.nation),here=R(o.location),r=N.wander||here.owner===o.nation&&Math.random()<.6?here:pick(own);if(!r||r.bm)continue;N.bmT=G.turn;bmSpawn(r,o.nation);}}
// 그 나라로 짐을 보낸 적 있는 사람의 나라들
const humanOpi=n=>G.officers.filter(o=>isMeAny(o.id)&&((o.opx||[]).some(x=>x.to===n)||(o.opTo||[]).includes(n))).map(o=>o.nation);

const opiMine=r=>{const me=meOf();return !!(me&&r&&me.location===r.id&&!me.travel&&!me.marching&&me.status==='active');};
function bmDeal(rid,n){const r=R(rid),me=meOf();if(!opiMine(r)||!bmHere(r))return toast('암시장 상인을 만날 수 없습니다');const P=opiOf(me);
  if(n>0){n=Math.min(n,r.bm.stock,OPI.max-P.have);if(n<=0)return toast(r.bm.stock<=0?'상인의 물건이 다 떨어졌습니다':`${OPI.max}첩까지만 숨겨 지닐 수 있습니다`);const c=n*r.bm.price;if(huntPurse(r,G.player)<c)return toast(lackMsg('gold'));huntPay(r,G.player,-c);r.bm={...r.bm,stock:r.bm.stock-n};opiSet(me,{have:P.have+n});opiDone(`🌺 ${r.displayName} 암시장에서 아편 ${n}첩을 샀다 (금전 ${fmt(c)}).`,'gift');}
  else{n=Math.min(-n,P.have);if(n<=0)return toast('팔 아편이 없습니다');const c=n*bmBid(r);huntPay(r,G.player,c);r.bm={...r.bm,stock:r.bm.stock+n};opiSet(me,{have:P.have-n});opiDone(`🌺 ${r.displayName} 암시장에 아편 ${n}첩을 넘겼다 (금전 +${fmt(c)}).`,'gift');}}
function opiDone(m,s){toast(m,3500);logMsg(m,'event');actSfx(s);refreshAll();}

/* ---------- 먹기 · 끊기 ---------- */
async function opiTake(){const me=meOf(),P=opiOf(me);if(!me||me.status!=='active')return;if(P.have<=0)return toast('가진 아편이 없습니다');if(opiOn(me))return toast('아직 약 기운이 남아 있습니다');
  const na=Math.min(100,P.add+OPI.add),v=await ask('🌺 아편을 먹는다',`<p><b style="color:#9fd68a">${OPI.months}달 동안 모든 능력이 ${na>=90?'1.5':na>=60?'1.75':'두'} 배</b>가 되고, 싸움터에서 공격이 크게 세집니다.</p>
    <p style="color:#ffb08a">⚠ 중독 ${P.add} → <b>${na}</b> (${opiWord(na)}) · 수명 −1년 · 체력 −5</p>
    <p class="small muted">약 기운이 떨어지면 금단으로 능력이 ${Math.round((.1+na/250)*100)}% 떨어집니다. 중독이 깊어지면 참지 못하고 저절로 먹게 되고, 추문이 돌아 명성과 민심을 잃으며, 갑자기 목숨을 잃을 수도 있습니다.</p>`,[{label:'그만두기',value:0},{label:'🌺 먹는다',value:1,cls:'danger'}]);
  if(!v||opiOn(me)||opiOf(me).have<=0)return;opiEat(me);opiDone(`🌺 ${cJo(me.name,'이','가')} 아편을 먹었다. ${OPI.months}달 동안 온몸에 힘이 넘친다 (중독 ${me.opi.add} · ${opiWord(me.opi.add)}).`,'plot');opiBack();}
function opiEat(o){const P=opiOf(o);opiSet(o,{have:P.have-1,add:Math.min(100,P.add+OPI.add),until:G.turn+OPI.months,n:P.n+1});o.health=Math.max(5,(o.health==null?80:o.health)-5);}
// 인물 창에서 눌렀으면 그 창으로 돌아간다
function opiBack(){if(UI._opiDet){UI._opiDet=false;officerDetail(G.me);}}
function opiCure(){const me=meOf(),r=me&&R(me.location),N=G.nations[G.player],P=opiOf(me);if(!opiMine(r))return toast('지금은 치료받을 수 없습니다');if(P.add<=0)return toast('치료할 중독이 없습니다');if(usesAP(G.player)&&N.ap<=0)return toast('행동력이 없습니다');if(huntPurse(r,G.player)<OPI.cure)return toast(lackMsg('gold'));
  huntPay(r,G.player,-OPI.cure);if(usesAP(G.player))N.ap--;const a=Math.max(0,P.add-OPI.cureAdd);opiSet(me,{add:a});opiDone(`🌿 의원의 도움으로 아편 기운을 씻어 냈다. 중독 ${P.add} → ${a}${a?'':' — 이제 말끔하다'}.`,'clinic');}

/* ---------- 밀수출 ---------- */
// 살 만한 나라: 이웃(또는 지금 있는 땅)이면 한 달, 멀면 두 달
function opiDests(){const me=meOf(),mine=new Set([me.location,...regionsOf(G.player).map(r=>r.id)]),near=new Set();for(const id of mine)for(const x of [id,...neighborsOf(id)])near.add(R(x).owner);
  return NATION_IDS.filter(n=>n!==G.player&&realNation(n)).map(n=>({n,m:near.has(n)?1:2,price:opiPrice(n),risk:0})).sort((a,b)=>b.price-a.price);}
// 나라마다 다달이 다른 값. 땅이 넓을수록 비싸고, 많이 퍼질수록 떨어진다
function opiPrice(n){const N=G.nations[n],h=nameHash(n+'아편'+Math.floor(G.turn/2))%100/100,s=N.opiSat||0;return Math.round(OPI.price*(1.7+h*1.1+Math.min(.6,regionsOf(n).length*.03))*(1-Math.min(.6,s/140)));}
function opiRisk(n,q){const me=meOf(),N=G.nations[n];return clampN(.1+q*.007+(N.opiSat||0)/400+(N.opiBan>G.turn?.35:0)-(hasSkill(me,'spy')?.07:0)-(Math.min(100,ST(me,'int'))-60)/600,.06,.85);}
function opiShip(rid){const r=R(rid),me=meOf(),N=G.nations[G.player],S=UI.opx||{},P=opiOf(me),d=opiDests().find(x=>x.n===S.to),q=Math.min(+S.n||0,P.have,OPI.ship);if(!opiMine(r))return toast('지금은 보낼 수 없습니다');if(!d||q<=0)return toast('보낼 나라와 양을 고르세요');if((me.opx||[]).length>=OPI.ships)return toast(`짐은 한 번에 ${OPI.ships}곳까지 보낼 수 있습니다`);if(usesAP(G.player)&&N.ap<=0)return toast('행동력이 없습니다');
  if(usesAP(G.player))N.ap--;opiSet(me,{have:P.have-q});me.opx=[...(me.opx||[]),{to:d.n,n:q,price:d.price,risk:opiRisk(d.n,q),due:G.turn+d.m-1}];me.opTo=[...new Set([...(me.opTo||[]),d.n])];opiDone(`📦 아편 ${q}첩을 ${wRo(d.n)} 몰래 실어 보냈다. ${d.m===1?'다음 달':'두 달 뒤'} 소식이 온다.`,'port');}
function opiArrive(me){const keep=[];for(const x of me.opx||[]){if(x.due>G.turn){keep.push(x);continue;}const N=G.nations[x.to],mine=G.nations[me.nation];
    if(!realNation(x.to)||x.to===me.nation){opiSet(me,{have:opiOf(me).have+x.n});logMsg(`📦 ${cJo(x.to,'은','는')} 이제 거래할 수 없는 곳이라 아편 ${x.n}첩이 되돌아왔다.`,'event');continue;}
    if(Math.random()<x.risk){const d=Math.round(8+x.n/2);for(const [a,b] of [[N,me.nation],[mine,x.to]])if(a&&a.relations)a.relations[b]=clampN((a.relations[b]||0)-d,-100,100);addFame(me,-6,'아편 밀수가 들통남');addPub(me,-4);
      logTo([me.nation,x.to],`🚨 ${x.to}에서 ${me.nation} ${me.name}의 아편 ${x.n}첩이 적발되어 불태워졌다! 두 나라 사이가 나빠졌다 (관계 −${d}).`,'war');continue;}
    const g=Math.round(x.n*x.price*rnd(.92,1.1)),r=R(me.location);huntPay(r,me.nation,g);N.opiSat=Math.min(100,(N.opiSat||0)+x.n*1.6);
    const t=pick(regionsOf(x.to)),l=Math.min(8,Math.round(x.n*.25*10)/10);t.loyalty=Math.max(0,t.loyalty-l);t.order=Math.max(0,t.order-l);
    logMsg(`💰 ${wRo(x.to)} 보낸 아편 ${x.n}첩이 몰래 팔렸다. 금전 +${fmt(g)}.`,'big');logTo(x.to,`🌺 ${t.displayName}에 어디선가 아편이 흘러들어 백성이 병들고 있다 (민심 −${l} · 치안 −${l}).`,'war');}
  me.opx=keep;}

/* ---------- 달마다: 중독 ---------- */
const opiOld=y=>y>=50?Math.pow((y-50)/28,2)*.012:0;
function opiMine1(me){if((me.opx||[]).length&&me.location)opiArrive(me);const P=me.opi;if(!P)return;
  if(P.n&&Math.random()<opiOld(me.age+P.n)-opiOld(me.age)+(P.add>=70?.025:0)){kill(me,'아편에 몸이 무너져 세상을 떠났다');return;}
  if(P.until>G.turn+1)return opiTalk(me);if(P.until===G.turn+1)logMsg(`🌺 약 기운이 떨어져 간다. ${P.add>=20?`다음 달부터 금단으로 능력이 ${Math.round((.1+P.add/250)*100)}% 떨어진다.`:''}`,'event');
  if(P.add>=50&&P.have>0&&P.until<=G.turn&&Math.random()<.35){opiEat(me);opiSet(me,{until:me.opi.until+1});/* 달이 넘어가기 전이라 한 달 더 */logMsg(`🌺 ${cJo(me.name,'은','는')} 끝내 참지 못하고 아편에 다시 손을 댔다 (중독 ${me.opi.add} · ${opiWord(me.opi.add)}).`,'war');}
  else if(P.add>0&&P.until<=G.turn){const a=Math.max(0,P.add-6);opiSet(me,{add:a});if(!a)logMsg('🌿 오랜 괴로움 끝에 아편을 완전히 끊었다!','big');else if(P.add>=20&&a<20)logMsg('🌿 금단이 가라앉았다. 몸이 제자리로 돌아온다.','event');}
  opiTalk(me);}
// 추문: 깊이 빠지면 소문이 난다
function opiTalk(me){const a=opiOf(me).add;if(a<40||Math.random()>.2)return;addFame(me,-3,'아편에 빠졌다는 추문');addPub(me,-3);if(me.king){for(const o of officersOf(me.nation))if(!o.king&&!isMeAny(o.id))o.loyalty=Math.max(0,o.loyalty-1.5);logMsg('🌺 왕이 아편에 빠졌다는 말이 돌아 신하들의 충성이 흔들린다 (모두 −1.5).','war');}else if(!isWander())G.favor=Math.max(0,(G.favor==null?50:G.favor)-5);}
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);try{if(worldPass())bmMonthly();if(seatPass()){const me=meOf();if(me&&me.status==='active')opiMine1(me);}}catch(e){console.error(e);}return r;};}

/* ---------- 화면 ---------- */
function opiStateHTML(o){const P=opiOf(o),on=opiOn(o),m=opiMul(o);return `<div class="opi-st"><div class="opi-bar"><i style="width:${P.add}%"></i></div><small>중독 <b>${P.add}</b> · ${opiWord(P.add)} · ${on?`<b style="color:#9fd68a">약 기운 ${P.until-G.turn}달 (능력 ×${m})</b>`:m<1?`<b style="color:#ff9a8a">금단: 능력 −${Math.round((1-m)*100)}%</b>`:'평소 몸'}${P.n?` · <span style="color:#ffb08a">줄어든 수명 ${P.n}년</span>`:''}</small></div>`;}
function opiHTML(r){const me=meOf();if(!me)return '';const P=opiOf(me),here=opiMine(r),bm=bmHere(r),ships=me.opx||[];if(!bm&&!P.have&&!P.add&&!ships.length)return '';const gold=huntPurse(r,G.player),N=G.nations[G.player],noAp=usesAP(G.player)&&N.ap<=0;
  let h=`<div class="cmd opi"><h4>🌺 암시장 <span class="small muted">${bm?'상인이 와 있음':'상인 없음'} · 내 아편 ${P.have}첩</span></h4>`;
  if(!here)return h+'<p class="small muted">은밀한 거래라 내가 직접 이 고을에 있어야 합니다.</p></div>';
  if(bm){const b=(n,l)=>`<button class="small" onclick="bmDeal(${r.id},${n})" ${n>0?(r.bm.stock<1||gold<r.bm.price*Math.min(n,r.bm.stock)||P.have>=OPI.max?'disabled':''):(P.have<1?'disabled':'')}>${l}</button>`,mx=Math.min(r.bm.stock,Math.floor(gold/r.bm.price),OPI.max-P.have);
    h+=`<p class="small">“쉿, 목소리를 낮추시오. 관아가 알면 둘 다 끝이오.” <span class="muted">${r.bm.until-G.turn>1?`${r.bm.until-G.turn-1}달 뒤 떠남`:'이달에 떠남'}</span></p>
    <div class="opi-row"><span>사기 <b>${r.bm.price}</b>금/첩 <small class="muted">남은 물건 ${r.bm.stock}첩</small></span><span>${b(1,'1첩')}${b(5,'5첩')}${b(Math.max(1,mx),`살 수 있는 만큼 (${Math.max(0,mx)})`)}</span></div>
    <div class="opi-row"><span>팔기 <b>${bmBid(r)}</b>금/첩 <small class="muted">가진 것 ${P.have}첩</small></span><span>${b(-1,'1첩')}${b(-5,'5첩')}${b(-Math.max(1,P.have),`모두 (${P.have})`)}</span></div>`;}
  h+=`<h4 style="margin-top:10px">🩸 내 몸</h4>${opiStateHTML(me)}<div class="line" style="gap:6px;flex-wrap:wrap"><button class="danger" onclick="opiTake()" ${P.have<1||opiOn(me)?'disabled':''}>🌺 아편 먹기 <span class="small">능력 ${P.add+OPI.add>=90?'1.5':P.add+OPI.add>=60?'1.75':'두'} 배 · ${OPI.months}달</span></button>${opiCureBtn(r)}</div>
    <h4 style="margin-top:10px">📦 다른 나라로 밀수출 <span class="small muted">행동력 1 · 한 번에 ${OPI.ship}첩까지</span></h4>`;
  for(const x of ships)h+=`<p class="small">📦 <b>${esc(x.to)}</b> 가는 길 · ${x.n}첩 · 첩당 ${x.price}금 · ${x.due-G.turn<=0?'다음 달':'두 달 뒤'} 도착</p>`;
  if(P.have<1)h+='<p class="small muted">보낼 아편이 없습니다. 암시장 상인에게 사 두세요.</p>';
  else{const D=opiDests(),S=UI.opx=UI.opx||{};if(!D.some(d=>d.n===S.to))S.to=(D[0]||{}).n;S.n=clampN(+S.n||Math.min(10,P.have),1,Math.min(P.have,OPI.ship));const d=D.find(x=>x.n===S.to);
    if(!d)h+='<p class="small muted">보낼 만한 나라가 없습니다.</p>';else{const rk=Math.round(opiRisk(d.n,S.n)*100);
      h+=`<div class="opi-ds">${D.map(x=>`<button class="small${x.n===S.to?' primary':''}" onclick="UI.opx.to='${esc(x.n)}';renderPlace()">${esc(x.n)}${G.nations[x.n].opiBan>G.turn?' 🚫':''} <small>${x.price}금 · ${x.m}달</small></button>`).join('')}</div>
      <div class="opi-row"><span>보낼 양 <b>${S.n}</b>첩</span><span>${[[-5,'−5'],[-1,'−1'],[1,'+1'],[5,'+5']].map(([k,l])=>`<button class="small" onclick="UI.opx.n=${S.n}+${k};renderPlace()">${l}</button>`).join('')}<button class="small" onclick="UI.opx.n=${OPI.ship};renderPlace()">가득</button></span></div>
      <p class="small">잘 팔리면 약 <b style="color:#ffe39a">${fmt(S.n*d.price)}금</b> · 들킬 위험 <b style="color:${rk>=35?'#ff9a8a':rk>=20?'#ffd36b':'#9fd68a'}">${rk}%</b>${G.nations[d.n].opiBan>G.turn?' · <span style="color:#ff9a8a">금지령이 내려진 나라</span>':''}</p>
      <button class="primary" onclick="opiShip(${r.id})" ${noAp||ships.length>=OPI.ships?'disabled':''}>📦 ${esc(wRo(d.n))} 몰래 보낸다</button>`;}}
  return h+'<p class="small muted">같은 나라에 거듭 보내면 값이 떨어지고 금지령이 내려집니다. 들키면 짐을 잃고 명성과 나라 사이가 나빠집니다.</p></div>';}
function opiCureBtn(r){const me=meOf(),P=opiOf(me),N=G.nations[G.player];return P.add>0?`<button onclick="opiCure()" ${huntPurse(r,G.player)<OPI.cure||usesAP(G.player)&&N.ap<=0?'disabled':''}>🌿 의원에게 해독 치료 <span class="small">중독 −${OPI.cureAdd} · 금전 ${OPI.cure} · 행동력 1</span></button>`:'';}
{const _sh=shopHTML;shopHTML=function(r){return opiHTML(r)+_sh.apply(this,arguments);};}
// 의원 (ui.js · wander.js)
function opiClinicHTML(r){const me=meOf();return opiOf(me).add>0&&opiMine(r)?`<div class="cmd"><h4>🌿 아편 해독 <span class="small muted">행동력 1</span></h4>${opiStateHTML(me)}<div class="line">${opiCureBtn(r)}</div></div>`:'';}
{const _od=officerDetail;officerDetail=function(id){const r=_od.apply(this,arguments),o=OFF(id),kv=document.querySelector('#modal-box .det-head .kv'),P=opiOf(o);if(!kv||!o||!(P.add>0||P.have>0&&o.id===G.me||opiOn(o)))return r;
  kv.insertAdjacentHTML('beforeend',`<span>아편</span><span>${opiStateHTML(o)}${o.id===G.me?`<button class="small" id="opi-eat" ${P.have<1||opiOn(o)?'disabled':''}>🌺 먹기 (가진 것 ${P.have}첩)</button>`:''}</span>`);const b=$('opi-eat');if(b)b.onclick=()=>{UI._opiDet=true;opiTake().then(()=>{if(UI._opiDet)opiBack();});};return r;};}
{const _tl=townLines;townLines=function(r,k){const L=_tl.apply(this,arguments);if(bmHere(r))L.push([5,'저 뒷골목 상인, 어쩐지 눈빛이 수상해.']);return L;};}
