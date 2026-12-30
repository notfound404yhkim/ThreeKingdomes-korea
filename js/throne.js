/* ============================================================================
   왕위 다툼
   ① 섭섭한 형제: 왕의 자식·형제, 그리고 큰 집안의 형제끼리 대우가 기울면 섭섭함(o.prg 0~100)이 쌓인다.
      60이 넘으면 먼저 대우를 요구하고(o.prq {k, t, by 답을 기다리는 달, no 물리침}), 물리치거나 석 달을 넘기면 등을 돌린다.
      컴퓨터 왕은 제 성격과 친분에 따라 들어주기도, 물리치기도 한다
   ② 새 왕의 자격(thFit 0~100): 핏줄·능력·민심도·관등·약점. 신하마다 따를지 정하고(thStay), 못 따르는 이들은 함께 벼슬을 버린다
   ③ 왕의 약점(thDirt): 진짜 허물(아편·밀계·밀수·민심)과 컴퓨터 왕의 숨은 허물. 신하가 캐내어 o.kd {id 왕, L [캐낸 것]} 에 쥔다
      물러나라 압박 · 신하들 앞에 밝히기 · 입을 다물고 관등 받기. 실패하면 역적으로 몰린다. 내가 왕이면 신하가 나를 노린다
   ④ 함께 하기: 한 나라에 여럿이 있을 수 있다. 왕이 바뀌면 신하인 사람에게 새 왕을 인정할지 묻는다 (G.kseen = 마지막으로 본 왕)
   ============================================================================ */
const TH={need:60,wait:3,rest:10,leave:32,
  ps:{warm:.2,just:.15,care:.2,loyal:.1,cool:.1,bold:0,sly:-.1,ambit:-.15},
  want:{gov:'고을을 맡고 싶다',rank:'걸맞은 관등을 받고 싶다',heir:'태자가 되고 싶다'},
  hid:[['bribe','뇌물을 받고 벼슬을 팔았다',18],['grain','흉년에 풀 곡식을 빼돌렸다',20],['letter','적국과 몰래 글을 주고받았다',24],['will','앞 왕이 남긴 말을 숨겼다',22],['feast','나라 곳간을 헐어 밤마다 잔치를 벌였다',14],['harm','죄 없는 신하를 모함해 죽였다',22]]};
const thSeat=id=>MPX.on?isMeAny(id):id===G.me;// 사람이 맡은 인물인가
const thLoy=(o,v)=>{if(!o.king&&!thSeat(o.id))o.loyalty=clampN(o.loyalty+v,0,100);};
const thRum=(s,rid)=>{G.rum=[...(G.rum||[]),{t:G.turn,k:'king',s,rid:rid||null}].slice(-40);};
const thGov=o=>G.regions.find(r=>r.governor===o.id&&r.owner===o.nation)||null;
const thTop=o=>Math.max(...['lead','war','int','pol','cha'].map(k=>ST(o,k)));

/* ==================== ① 섭섭한 형제 ==================== */
function prGroups(n){const m=new Map(),fk=new Map();for(const f of G.officers)for(const c of f.children||[])if(c.id)fk.set(c.id,{f,c});
  for(const o of officersOf(n)){if(o.status!=='active'||o.age<16)continue;const x=fk.get(o.id),k=x&&(!isF(x.f)||x.f.spouse)?hNm(x.f)||x.f.name:hfOf(o)||x&&x.f.name;if(!k)continue;if(!m.has(k))m.set(k,[]);m.get(k).push({o,f:x&&x.f,mom:x&&x.c.mother||(HIST_HALF.has(hNm(o))?'다른 어머니':'')});}return [...m.values()];}
// 달마다 얼마나, 왜 섭섭한가
function prWhy(n,q,g){const o=q.o,K=kingOf(n),why=[],add=(v,t)=>{s+=v;if(t&&v>0)why.push(t);};let s=0;if(!K||o===K)return null;const sib=g.filter(x=>x.o!==o),isKid=q.f===K,bro=sib.some(x=>x.o===K);if(!isKid&&!bro&&!sib.length)return null;
  const hk=heirKeyOf(n),h=hk&&ftNode(hk);if(h&&h.o===o)return {s:-6,why:[],royal:true};
  if(h&&(isKid||bro)&&(h.o?sib.some(x=>x.o===h.o):h.father===ftOff(K.id))){if(h.age<o.age)add(6,'아우가 태자가 됨');else add(o.age>=h.age-2?3:1,'형제가 태자가 됨');}
  if(bro){if(K.age<o.age)add(5,'아우가 왕위에 오름');else if(K.age-o.age<=2)add(3,'나이가 엇비슷한 형제가 왕이 됨');}
  if(isKid&&!h&&sib.some(x=>x.f===K&&Math.abs(x.o.age-o.age)<=3))add(2,'태자가 정해지지 않음');if(q.f&&q.f.status==='dead'&&!bro&&sib.length)add(2,'아버지의 자리를 두고 다툼');
  const gv=thGov(o),sg=sib.filter(x=>x.o!==K);if(gv)add(-4);else if(o.age>=18){add(2,'맡은 고을이 없음');if(sg.some(x=>thGov(x.o)))add(2,'형제만 고을을 맡음');if(thTop(o)>=75)add(1,'재주에 걸맞은 자리가 없음');}
  if(sg.some(x=>rankTier(x.o)<rankTier(o)))add(2,'형제보다 관등이 낮음');if(sib.some(x=>x.mom!==q.mom))add(1,'어머니가 다른 형제');if(sib.some(x=>feudOf(o,x.o)>=20))add(1,'형제 사이가 나쁨');
  const b=bondOf(K,o),fd=feudOf(K,o);if(fd>=25)add(3,'왕과 원한이 있음');else if(b<15)add(1.5,'왕과 서먹함');else if(b>=45)add(-3);if(o.loyalty>=90)add(-2);s+={ambit:3,sly:1,loyal:-4,just:-2,warm:-2,care:-1}[personaOf(o)]||0;
  return {s:clampN(s*.7,-5,9),why,royal:isKid||bro};}
const prOf=o=>{if(!o||o.king||o.status!=='active'||!realNation(o.nation))return null;for(const g of prGroups(o.nation)){const q=g.find(x=>x.o===o);if(q)return prWhy(o.nation,q,g);}return null;};
function prWant(o,w){if(w.royal&&!heirKeyOf(o.nation)&&w.why.includes('태자가 정해지지 않음')&&Math.random()<.35)return 'heir';if(!thGov(o)&&regionsOf(o.nation).length>1)return 'gov';if(o.rank&&rankTier(o)>1)return 'rank';return w.royal?'heir':'rank';}
function prMonthly(){for(const n of turnNations().slice()){const N=G.nations[n];if(!realNation(n)||N.raider)continue;const K=kingOf(n);if(!K||K.status!=='active')continue;const mine=isPlayer(n)&&isKing()&&K.id===G.me;
    for(const g of prGroups(n))for(const q of g){const o=q.o;if(o===K||o.nation!==n||o.status!=='active'||thSeat(o.id))continue;const w=prWhy(n,q,g);if(!w)continue;o.prg=clampN((o.prg||0)+w.s,0,100);const Q=o.prq;
      if(!Q){if(o.prg>=TH.need&&!((o.prT||0)>G.turn)&&!o.marching&&!o.travel){o.prq={k:prWant(o,w),t:G.turn,by:G.turn+TH.wait};if(mine){(G.pending=G.pending||[]).push({kind:'match',prq:o.id});logMsg(`😠 ${cJo(o.name,'이','가')} 걸맞은 대우를 바란다 — “${TH.want[o.prq.k]}” (석 달 안에 답하지 않으면 등을 돌릴 수 있다)`,'war');}else prAI(n,o);}continue;}
      if(o.prg<40){o.prq=null;o.prT=G.turn+TH.rest;if(mine)logMsg(`🙂 ${o.name}의 마음이 풀렸다.`,'event');continue;}
      if(Q.no==null){if(G.turn>=Q.by){o.prq={...Q,no:G.turn};thLoy(o,-8);if(mine)logMsg(`⚠ 기다리다 지친 ${o.name}의 집에 밤마다 사람이 드나든다. 지금이라도 달래지 않으면 등을 돌릴 것이다.`,'war');}else if(mine)logMsg(`⏳ ${cJo(o.name,'이','가')} 아직 답을 기다린다 (${Q.by-G.turn}달 남음). 사저의 「왕족의 마음」에서 답할 수 있다.`,'event');continue;}
      if(Q.no<G.turn){thLoy(o,-3);if(!o.marching&&!o.travel&&!(o.injured>0)&&Math.random()<.22+(60-o.loyalty)/200+(personaOf(o)==='ambit'?.1:0))prBetray(n,o,g);}}}}
// 컴퓨터 왕의 결정
function prAI(n,o){const K=kingOf(n),k=o.prq.k,p=clampN(.35+bondOf(K,o)/160-feudOf(K,o)/80+(TH.ps[personaOf(K)]||0)+(thTop(o)>=75?.12:0)-(k==='heir'?.25:0),.05,.92),mine=isPlayer(n),say=(s,b)=>{if(mine)logMsg(s,b?'big':'event');};
  if(Math.random()<p){const m=prGrant(n,o,k);if(m){say(`👑 ${cJo(K.name,'이','가')} ${o.name}의 청을 들어주었다 — ${m}.`,1);return;}}
  if(Math.random()<.4&&G.nations[n].gold>150){G.nations[n].gold-=80;prCalm(o,25);say(`🎁 ${cJo(K.name,'이','가')} 섭섭해하는 ${o.name}에게 재물을 내려 달랬다.`);return;}
  prNo(o);say(`😠 ${cJo(K.name,'이','가')} 대우를 바라는 ${o.name}의 청을 물리쳤다. ${o.name}의 얼굴이 굳었다.`,1);if(!mine)thRum(`${n}의 ${cJo(o.name,'이','가')} 푸대접을 받아 이를 갈고 있다네. 집안싸움이 나겠어.`,o.location);}
const prCalm=(o,v)=>{o.prg=Math.max(0,(o.prg||0)-v);if(o.prg<45){o.prq=null;o.prT=G.turn+TH.rest;}};
function prNo(o){thLoy(o,-12);const K=kingOf(o.nation);if(K)addBond(K,o,-8);o.prg=Math.min(100,(o.prg||0)+12);o.prq={...(o.prq||{k:'gov',t:G.turn}),no:G.turn,by:G.turn};}
const prTowns=n=>regionsOf(n).filter(r=>r.id!==G.nations[n].capital&&!r.govPending&&!(r.governor&&thSeat(r.governor))).sort((a,b)=>(a.governor?1:0)-(b.governor?1:0)||(a.governor&&b.governor?ST(OFF(a.governor),'pol')-ST(OFF(b.governor),'pol'):b.pop-a.pop));
function prGrant(n,o,k,rid){const K=kingOf(n);let m='';
  if(k==='gov'){const r=rid?R(rid):prTowns(n).find(r=>!prOf(OFF(r.governor)))||prTowns(n)[0];if(!r||r.owner!==n)return '';const g=r.governor&&OFF(r.governor);if(g&&g!==o)thLoy(g,-6);for(const x of G.regions){if(x.governor===o.id)x.governor=null;if(x.govPending===o.id)x.govPending=null;}
    if(o.location===r.id)r.governor=o.id;else{sendOfficers(n,[o.id],r.id);if(o.location===r.id&&!o.travel)r.governor=o.id;else r.govPending=o.id;}m=`${r.displayName} 태수로 삼았다`;}
  else if(k==='rank'){m=thRankUp(o);if(!m)return '';}
  else{if(!setHeir(n,ftOff(o.id)))return '';for(const g of prGroups(n))if(g.some(x=>x.o===o))for(const x of g)if(x.o!==o&&!x.o.king)x.o.prg=Math.min(100,(x.o.prg||0)+(x.o.age>o.age?18:8));m='태자로 세웠다';}
  o.prg=Math.max(0,(o.prg||0)-55);o.prq=null;o.prT=G.turn+TH.rest+4;thLoy(o,12);if(K)addBond(K,o,10);return m;}
function thRankUp(o,v=1){const rs=ranksOf(o.nation),t=rankTier(o);if(t<=0)return '';o.rank=rs[Math.max(0,t-v)].id;o.merit=Math.max(o.merit||0,rkNeedAt(o.nation,rankTier(o)));return `${wRo(rankOf(o).name)} 올려 주었다`;}
// 등을 돌린다: 맡은 고을을 들고 일어나거나, 왕을 몰아내거나, 남의 나라로 달아난다
function prBetray(n,o,g){const K=kingOf(n),mine=isPlayer(n),gv=thGov(o),loc=o.location;o.prq=null;o.prg=0;o.prT=G.turn+24;addFeud(K,o,40);
  const al=(g||[]).map(x=>x.o).filter(x=>x!==o&&x!==K&&x.nation===n&&x.status==='active'&&!thSeat(x.id)&&(x.prg||0)>=40&&bondOf(o,x)>=20);
  logMsg(`🔥 푸대접을 견디다 못한 ${cJo(o.name,'이','가')} ${K.name}에게 등을 돌렸다!${al.length?` ${al.map(x=>x.name).join('·')}도 뜻을 같이한다.`:''}`,mine?'big':'war');thRum(`${n}의 ${cJo(o.name,'이','가')} 피를 나눈 이에게 칼을 겨누었다네. 왕의 자리가 그리 좋은가.`,loc);
  o.loyalty=10;for(const x of al)thLoy(x,-15);
  if(gv&&gv.id!==G.nations[n].capital&&regionsOf(n).length>1&&!G.officers.some(x=>x.location===gv.id&&thSeat(x.id)&&x.id!==o.id)&&Math.random()<.6){const nm=governorRise(gv,o,n);for(const x of al)if(nm&&x.location===gv.id&&x.nation===n){x.nation=nm;x.rank=null;x.loyalty=80;}return 'rise';}
  if(!thSeat(K.id)&&Math.random()<.4&&thCoupTry(n,o))return 'coup';
  const p=!gv&&Math.random()<.5&&rebelBest(o);if(p){officerRebel(o,p);return 'rebel';}betray(o);return 'flee';}
// 컴퓨터 왕을 몰아내려는 거사
function thCoupTry(n,o,W){const K=kingOf(n),fol=officersOf(n).filter(x=>x!==o&&x!==K&&x.status==='active'&&bondOf(o,x)>=45).length,p=clampN(.2+fol*.05+((ST(o,'war')+ST(o,'int')+ST(o,'lead'))/3-62)/110+(50-pubOf(K))/170+(W||0)/170-(typeof gdDuty==='function'&&gdDuty(K)&&gdOf(K)!==o?.12:0),.03,.75);if(Math.random()>=p)return false;
  const res=crown(n,ftOff(o.id),K,'coup');if(!res)return false;logMsg(`🗡 ${cJo(o.name,'이','가')} 군사를 이끌고 궁궐을 에워싸 ${cJo(K.name,'을','를')} 몰아내고 ${n}의 왕이 되었다!`,isPlayer(n)?'big':'war');thOust(n,K);return true;}
// 왕위를 빼앗으면: 쫓겨난 왕과는 원수가 되고, 그 피붙이와 의형제도 앙심을 품는다
{const _cr=crown;crown=function(n,key,old,how){const o=how==='coup'&&old,r=_cr.apply(this,arguments);if(r&&o)try{const h=kingOf(n);if(h&&h!==o&&o.status!=='dead')assassinGrief(h,o,false,assassinKin(h,o));}catch(e){console.error(e);}return r;};}
// 모반하여 갈라서면: 버림받은 왕과 앞장선 이는 원수가 된다
{const foe=(K,o)=>{try{if(K&&o&&K!==o&&K.status==='active'&&o.status==='active'&&o.nation!==K.nation&&feudOf(K,o)<55){feudFoe(K,o);logTo([K.nation,o.nation],`😠 ${cJo(K.name,'은','는')} 모반을 일으킨 ${cJo(o.name,'을','를')} 원수로 새겼다.`,'war');}}catch(e){console.error(e);}};
 const _gr=governorRise;governorRise=function(r,g,old){const K=kingOf(old),x=_gr.apply(this,arguments);if(x)foe(K,g);return x;};
 const _or=officerRebel;officerRebel=function(o){const K=o&&kingOf(o.nation),x=_or.apply(this,arguments);foe(K,o);return x;};
 const _pr=plotRise;plotRise=function(){const p=plotOf(),K=p&&kingOf(p.nation),me=meOf(),x=_pr.apply(this,arguments);if(x&&x.ok)foe(K,me);return x;};}
// 쫓겨난 왕은 나라를 떠난다 (사람이 맡은 왕은 신하로 남아 스스로 정한다)
function thOust(n,K){if(!K||K.status!=='active'||K.nation!==n)return;K.loyalty=20;if(!thSeat(K.id))thQuit(n,[K],`${n}의 왕위에서 쫓겨난`);}

/* ==================== ② 새 왕의 자격 ==================== */
function thFit(n,h,old,how){const why=[],add=(v,t)=>{v=Math.round(v);if(v){s+=v;why.push([t,v]);}};let s=50;const S=h.stats?(ST(h,'lead')+ST(h,'int')+ST(h,'pol')+ST(h,'cha'))/4:60,kids=(old&&old.children||[]),kid=kids.find(c=>c.id&&c.id===h.id),same=old&&old!==h&&(old.exKing||old.king||old.status==='dead');
  add(clampN((S-60)*.7,-20,18),S>=60?'다스릴 재주가 있음':'다스릴 재주가 모자람');add(clampN((pubOf(h)-50)*.4,-15,15),pubOf(h)>=50?'백성이 따름':'백성이 따르지 않음');
  if(kid)add(kids.some(c=>c!==kid&&c.id&&OFF(c.id)&&OFF(c.id).status==='active'&&c.born<kid.born)?12:18,'왕의 자식');else if(same&&kinOf(old).includes(h))add(7,'왕의 피붙이');else if(same)add(-14,'왕의 핏줄이 아님');
  if(h.age<16)add(-14,'너무 어림');if(!kid&&h.rank)add((rkLv(h)-5)*2.5,rkLv(h)>=5?'관등이 높음':'관등이 낮음');if(how==='coup')add(-10,'힘으로 빼앗음');const W=thDirtW(h);if(W>=15)add(-W/4,'떳떳하지 못한 소문');
  return {s:clampN(Math.round(s),0,100),why:why.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))};}
const thWord=s=>s>=70?'훌륭함':s>=55?'무난함':s>=40?'미덥지 못함':'왕의 그릇이 아님';
// 신하마다 새 왕을 따를 마음 (TH.leave 아래면 떠난다)
const thStay=(h,o,fit,old)=>fit+(h.id!=null?bondOf(h,o)*.35-feudOf(h,o)*.5:0)+(o.loyalty-60)*.3+({loyal:8,sly:8,warm:4,ambit:-6}[personaOf(o)]||0)+(personaOf(o)==='just'?(fit>=50?6:-8):0)+(kinOf(h).includes(o)?20:0);
function thLeavers(n,h,old,how,luck){const F=thFit(n,h,old,how),A=officersOf(n).filter(o=>o!==h&&o!==old&&!o.king&&o.status==='active'&&!o.marching&&!o.travel&&!thSeat(o.id)&&!(o.spouse&&o.spouse.from===h.id)),L=A.map(o=>({o,v:thStay(h,o,F.s,old)+(luck?rnd(-8,8):0)})).filter(x=>x.v<TH.leave).sort((a,b)=>a.v-b.v);return {F,L:L.slice(0,Math.floor(A.length*.45)).map(x=>x.o)};}
// 벼슬을 버린다. 셋이 넘고 이끌 만한 사람이 있으면 무리를 지어 떠난다
function thQuit(n,L,why){const mine=isPlayer(n);if(!L.length)return '';for(const o of L)for(const r of G.regions){if(r.governor===o.id)r.governor=null;if(r.govPending===o.id)r.govPending=null;}
  const names=L.map(o=>o.name),ld=L.length>=3?L.slice().sort((a,b)=>ST(b,'lead')+ST(b,'cha')-ST(a,'lead')-ST(a,'cha'))[0]:null,bands=NATION_IDS.filter(x=>!isHuman(x)&&G.nations[x]&&G.nations[x].alive&&G.nations[x].wander).length;let out='';
  if(ld&&ST(ld,'lead')>=60&&bands<RV.max&&ld.location){const go=L.filter(o=>o!==ld).slice(0,4),nm=makeWanderNation(ld),W=G.nations[nm];W.band=bandMix(10*rint(18,40));W._gold=250;W._food=900;W.bandTrain=45;W.relations[n]=-40;if(G.nations[n])G.nations[n].relations[nm]=-40;for(const o of go){o.nation=nm;o.rank=null;o.loyalty=78;o.location=ld.location;o.traitorTo=null;}L=L.filter(o=>o!==ld&&!go.includes(o));out=nm;}
  for(const o of L){o.status='ronin';o.king=false;if(o.role==='왕')o.role=ST(o,'int')>ST(o,'war')?'책사':'장군';G.ronin=[...G.ronin,{name:o.name,role:o.role,base:n,location:o.location||pick(G.regions).id,stats:o.stats,age:o.age,sprite:o.sprite,fem:!!o.fem}];}
  logMsg(names.length===1?`🚶 ${why} ${cJo(names[0],'이','가')} 벼슬을 버리고 떠났다.`:`🚶 ${why} 신하 ${names.length}명이 한꺼번에 벼슬을 버렸다: ${names.slice(0,8).join(', ')}${names.length>8?' 등':''}.${out?` ${cJo(ld.name,'이','가')} 그들을 이끌고 방랑군이 되었다.`:''}`,mine?'big':'war');return out;}
let thLast=null,thIn=0;
function thJudge(n,h,old,how){if(!realNation(n)||!h)return;const {F,L}=thLeavers(n,h,old,how,true);thLast={id:h.id,t:G.turn,F,L:L.map(o=>o.name)};if(!L.length)return;thQuit(n,L,`새 왕 ${cJo(h.name,'을','를')} 섬길 수 없다며`);if(L.length>=2)thRum(`${n}에서 새 왕을 못 섬기겠다고 신하들이 줄줄이 짐을 쌌다네.`,(capOf(n)||{}).id);}
{const _cr=crown;crown=function(n,key,old,how){const res=_cr.apply(this,arguments);if(res&&how!=='death'||res&&thIn)try{thJudge(n,res.h,old,how);if(thIn)thIn=2;}catch(e){console.error(e);}return res;};}
{const _su=succeed;succeed=function(n,dead){const w=thIn;thIn=1;let r;try{r=_su.apply(this,arguments);if(thIn!==2){const k=kingOf(n);if(k&&k!==dead)thJudge(n,k,dead,'death');}}catch(e){console.error(e);}finally{thIn=w;}return r;};}
{const _cn=crownNews;crownNews=async function(h){const r=await _cn.apply(this,arguments),X=thLast;if(X&&X.id===h.id&&X.t===G.turn&&X.L.length){thLast=null;await ask(X.L.length>1?'🚶 신하들이 함께 벼슬을 버렸다':'🚶 벼슬을 버린 신하',`<p>“${esc(cJo(h.name,'은','는'))} 왕의 그릇이 아니다.” ${X.L.length}명이 관을 벗어 놓고 떠났습니다.</p><p><b>${X.L.map(esc).join(' · ')}</b></p>${thFitHTML(X.F)}`,[{label:'알겠다',value:1,cls:'primary'}]);refreshAll();}return r;};}
const thFitHTML=F=>`<p class="small">왕의 자격 <b style="color:${F.s>=55?'#9fd68a':F.s>=40?'#ffd36b':'#ff9a8a'}">${F.s}</b> (${thWord(F.s)})<br>${F.why.slice(0,5).map(([t,v])=>`<span style="color:${v>0?'#9fd68a':'#ff9a8a'}">${v>0?'▲':'▼'} ${t}</span>`).join(' ')}</p>`;
// 왕위 계승 창: 고른 사람의 자격과 떠날 사람을 미리 보여 준다
{const _td=throneDialog;throneDialog=function(){const r=_td.apply(this,arguments);try{const box=$('modal-box'),b=box.querySelector('.th-list .self[data-th]'),x=b&&ftNode(b.dataset.th),line=box.querySelector('#th-heir');if(x&&x.o&&line){const {F,L}=thLeavers(G.player,x.o,meOf(),'abdicate');line.closest('.line').insertAdjacentHTML('beforebegin',`<div class="th-fit">${thFitHTML(F)}<p class="small">${L.length?`지금 물려주면 <b style="color:#ff9a8a">${L.length}명쯤</b>이 함께 벼슬을 버릴 것입니다: ${L.slice(0,6).map(o=>esc(o.name)).join(', ')}${L.length>6?' 등':''}`:'벼슬을 버릴 만큼 못마땅해하는 신하는 없습니다.'}</p></div>`);}}catch(e){console.error(e);}return r;};}

/* ==================== ③ 왕의 약점 ==================== */
function thDirt(k){const L=[],add=(id,t,w)=>L.push({id,t,w:Math.round(w)}),P=opiOf(k);if(!k)return L;if(P.add>=20)add('opium','아편에 빠져 있다',10+P.add/4);if(k.mg)add('mg','밀계를 거느리고 있다',18);if((k.opx||[]).length)add('smug','아편을 남의 나라로 몰래 내다 판다',16);
  const pb=pubOf(k);if(pb<40)add('pub','백성의 원성을 사고 있다',5+(40-pb)*.5);if(k.king&&realNation(k.nation)){const rs=regionsOf(k.nation),a=rs.reduce((s,r)=>s+r.loyalty,0)/Math.max(1,rs.length);if(a<40)add('mob','온 나라의 민심이 바닥이다',12);if((G.nations[k.nation].tax||1)>1.05)add('tax','세금을 무겁게 거두어 제 배를 불린다',9);}
  if(!thSeat(k.id)&&k.king){const ps=personaOf(k),h=nameHash((k.historicalName||k.name)+'|허물'),c=['ambit','sly','bold'].includes(ps)?1+h%2:['just','warm','loyal'].includes(ps)?h%4===0?1:0:h%2+(h%5===0?1:0);for(let i=0;i<c;i++){const x=TH.hid[(h+i*5)%TH.hid.length];if(!L.some(y=>y.id===x[0]))add(...x);}}return L;}
const thDirtW=k=>k&&k.king?thDirt(k).reduce((s,x)=>s+x.w,0):k?(opiOf(k).add>=20?15:0)+(k.mg&&k.mg.heat>=50?15:0):0;
const kdOf=()=>{const me=meOf(),K=kingOf(G.player);if(!me||!K||me.king||isWander())return null;const d=me.kd&&me.kd.id===K.id?me.kd:{id:K.id,L:[]},A=thDirt(K),L=A.filter(x=>d.L.includes(x.id));return {me,K,L,W:L.reduce((s,x)=>s+x.w,0),rest:A.length-L.length};};
const kdDig=d=>{const g=mgOf(d.me);return clampN(.25+(ST(d.me,'int')-50)/120+(d.me.location===(capOf(G.player)||{}).id?.1:-.05)+(g&&mgCells(g.m).some(c=>c.k==='ear')?.15:0),.08,.85);};
const kdPress=d=>clampN(d.W/110-.08+(50-pubOf(d.K))/200+(thFit(G.player,d.me,d.K,'coup').s-50)/200+rkLv(d.me)*.01-({bold:.08,ambit:.1}[personaOf(d.K)]||0),.02,.75);
function kdSide(d){const A=officersOf(G.player).filter(o=>o!==d.me&&o!==d.K&&!o.king&&o.status==='active'),Y=A.filter(o=>d.W/120+(60-o.loyalty)/100+bondOf(d.me,o)/110-bondOf(d.K,o)/150-feudOf(d.me,o)/80+({just:.15,loyal:-.2,ambit:.05}[personaOf(o)]||0)>.38),w=L=>L.reduce((s,o)=>s+1+rkLv(o),0),sh=w(Y)/Math.max(1,w(A));return {Y,A,sh,p:clampN(sh*1.05+d.W/250-.12,.03,.9)};}
function kdDialog(){const d=kdOf();if(!d)return toast('지금은 할 수 없습니다');const {me,K}=d,N=G.nations[G.player],low=mgNoAP()||!selfAct(me),S=kdSide(d),dug=(me.kdT||-1)===G.turn,few=d.W<20,ap2=usesAP(G.player)&&N.ap<2,pc=v=>Math.round(v*100)+'%',top=rankTier(me)<=0;
  modal(`<div id="kd-box"><div class="modal-head"><h2>🕵 왕의 약점</h2><button onclick="closeModal()">닫기</button></div><div class="nd-head">${portraitHTML(K,64)}<div><b style="font-size:17px">${esc(K.name)}</b> ${personaTag(K)}<br><small class="muted">민심도 ${Math.round(pubOf(K))} · 나와 친밀 ${bondOf(me,K)}</small></div></div>
    <h4>쥐고 있는 약점 <small class="muted">무게 ${d.W}</small></h4>${d.L.map(x=>`<div class="wd-m"><span>${esc(x.t)}</span><b style="color:#ffd36b">${x.w}</b></div>`).join('')||'<p class="small muted">아직 아는 것이 없습니다.</p>'}
    <div class="med-rx" style="grid-template-columns:1fr"><button ${low||dug?'disabled':''} onclick="kdGo('dig')"><b>🔍 몰래 캐낸다</b><small class="muted">${dug?'이달에는 이미 뒤를 밟았습니다':`알아낼 가능성 ${pc(kdDig(d))} · 행동력 1 · 금전 30 · 들키면 신임이 떨어짐 (지력, 도읍에 있을 때, 밀계의 귀가 있을 때 유리)`}</small></button>
    <button ${low||!d.L.length||top?'disabled':''} onclick="kdGo('hush')"><b>🤐 입을 다무는 대가로 관등을 받는다</b><small class="muted">${top?'이미 가장 높은 관등입니다':'관등 한 단계 · 가장 큰 약점 하나를 돌려줌 · 왕과 멀어짐'}</small></button>
    <button ${low||few||ap2?'disabled':''} onclick="kdGo('press')"><b>👑 물러나라고 압박한다</b><small class="muted">${few?'약점의 무게가 20은 되어야 합니다':`왕이 물러날 가능성 ${pc(kdPress(d))} · 행동력 2 · 실패하면 역적으로 몰림`}</small></button>
    <button ${low||few||ap2?'disabled':''} onclick="kdGo('show')"><b>📣 신하들 앞에 밝힌다</b><small class="muted">${few?'약점의 무게가 20은 되어야 합니다':`내 편에 설 신하 ${S.Y.length}/${S.A.length}명 · 왕을 몰아낼 가능성 ${pc(S.p)} · 행동력 2 · 실패하면 역적으로 몰림`}</small></button></div><p class="small muted">왕이 된 뒤에는 신하들이 나의 자격을 따져 따를지 정합니다.</p>${thFitHTML(thFit(G.player,me,K,'coup'))}</div>`);}
async function kdGo(a){const d=kdOf();if(!d||!selfAct(d.me))return toast('지금은 움직일 수 없습니다');const {me,K}=d,N=G.nations[G.player],r=R(me.location);
  if(a==='dig'){if(me.kdT===G.turn)return;if(huntPurse(r,G.player)<30)return toast(lackMsg('gold'));if(!mgAP())return;huntPay(r,G.player,-30);me.kdT=G.turn;gainExp(me,2,'int');const A=thDirt(K).filter(x=>!d.L.includes(x));
    if(A.length&&Math.random()<kdDig(d)){const x=A.sort((p,q)=>p.w-q.w)[Math.random()<.6?0:A.length-1];me.kd={id:K.id,L:[...d.L.map(y=>y.id),x.id]};const m=`${K.name}의 허물을 알아냈다: ${x.t}.`;logMsg('🕵 '+m,'big');toast('🕵 '+m,4500);actSfx('plot');}
    else if(Math.random()<.22){G.favor=Math.max(0,(G.favor==null?50:G.favor)-12);addBond(me,K,-6);const m='뒤를 캐다가 왕의 귀에 들어갔다 (왕의 신임 −12).';logMsg('🕵 '+m,'war');toast(m,4500);actSfx('fail');}else{toast(A.length?'이번에는 알아낸 것이 없습니다':'아무리 뒤져도 더 나올 것이 없는 듯합니다',4000);actSfx('fail');}refreshAll();return kdDialog();}
  if(a==='hush'){if(!mgAP())return;const x=d.L.slice().sort((p,q)=>q.w-p.w)[0],m=thRankUp(me);me.kd={id:K.id,L:d.L.filter(y=>y!==x).map(y=>y.id)};addBond(me,K,-12);G.favor=Math.max(0,(G.favor==null?50:G.favor)-8);const t=`${cJo(K.name,'이','가')} 떨떠름한 얼굴로 나를 ${m||'달래었다'}.`;logMsg('🤐 '+t,'big');toast(t,4500);actSfx('bestow');refreshAll();return kdDialog();}
  if(usesAP(G.player)&&N.ap<2)return toast('행동력이 2 필요합니다');const S=kdSide(d),p=a==='press'?kdPress(d):S.p,i=a==='press'&&typeof mpFoeMe==='function'?mpFoeMe(K.id):-1;
  if(!await sureAsk(a==='press'?'👑 물러나라고 압박한다':'📣 신하들 앞에 밝힌다',i>=0?`${esc(K.name)}(상대 플레이어)에게 약점을 들이밀고 물러나라 합니다. 답은 상대가 정합니다.`:`이루어질 가능성은 약 <b>${Math.round(p*100)}%</b>입니다. 실패하면 역적으로 몰립니다.`,'밀어붙인다'))return kdDialog();if(!kdOf()||usesAP(G.player)&&N.ap<2)return;if(i>=0&&mpWaiting(i,'oust'))return toast('이미 뜻을 전했습니다. 답을 기다리는 중입니다');N.ap-=2;
  if(i>=0){mpDeal(i,'oust',{w:d.W,t:d.L.slice(0,3).map(x=>x.id)},v=>{const K2=kingOf(G.player);if(v&&K2===K&&kdOf())kdWin(K,'압박에 못 이겨');else kdFail(K);});toast('👑 왕에게 뜻을 전했습니다. 답을 기다립니다',4000);refreshAll();return;}
  if(Math.random()<p)return kdWin(K,a==='press'?'압박에 못 이겨':'신하들의 외침에 밀려');return kdFail(K,S);}
async function kdWin(K,why){const me=meOf(),n=G.player,left=G.nations[n].ap,res=crown(n,ftOff(me.id),K,'coup');if(!res)return toast('왕위에 오를 수 없습니다');me.kd=null;G.role='king';G.plot=null;G.order=null;G.kseen={n,id:me.id};me.ap=left;bindNation&&bindNation(n);const m=`👑 ${cJo(K.name,'이','가')} ${why} 물러나고 ${cJo(me.name,'이','가')} ${n}의 왕위에 올랐다!`;logMsg(m,'big');thOust(n,K);sfx('fanfare');refreshAll();await crownNews(me,res.mood);}
async function kdFail(K,S){const me=meOf();me.kd=null;G.favor=0;addFeud(K,me,45);logMsg(`🩸 ${cJo(K.name,'이','가')} “모함이다! 저 역적을 잡아라!” 하고 외쳤다.`,'war');actSfx('fail');for(const o of S?S.Y.slice(0,6):[])thLoy(o,-6);
  const v=await ask('🩸 역적으로 몰렸다',`<div class="nd-head">${portraitHTML(K,56)}<div><b>${esc(K.name)}</b><br>“감히 왕을 모함하다니!”</div></div><ul class="small"><li><b>달아난다</b>: 벼슬을 버리고 가까운 이들과 방랑군이 됩니다.</li><li><b>엎드려 빈다</b>: 관등이 맨 아래로 떨어지고 맡은 고을을 잃습니다.</li></ul>`,[{label:'엎드려 빈다',value:0},{label:'🚶 달아난다',value:1,cls:'primary'}]);
  if(v){leaveToWander('역적으로 몰려');enterStrategy();}else{const rs=ranksOf(G.player);me.rank=rs[rs.length-1].id;me.merit=0;for(const r of G.regions)if(r.governor===me.id)r.governor=null;addFame(me,-5,'왕 앞에 엎드려 빎');}refreshAll();}
if(typeof MPD_ICON!=='undefined'){MPD_ICON.oust='👑';const _at=mpAskText;mpAskText=function(d){if(d.k!=='oust')return _at.apply(this,arguments);const o=mpMeOff(d.from),w=clampN(+d.a.w||0,0,200);return {n:'왕위에서 물러나라는',t:'물러나라는 압박',h:`<b>${esc(o?o.name:'상대')}</b>${cJo(o?o.name:'상대','이','가').slice((o?o.name:'상대').length)} 나의 허물(무게 ${w})을 쥐고 왕위에서 물러나라 합니다. 받아들이면 왕위를 넘기고 신하로 남습니다. 물리치면 상대는 역적으로 몰립니다.`,no:isKing()?'':'이미 왕이 아닙니다'};};}

/* ---------- 달마다: 야심 있는 신하가 왕의 약점을 노린다 ---------- */
function thPlotMonthly(){for(const n of turnNations().slice()){const N=G.nations[n];if(!realNation(n)||N.raider)continue;const K=kingOf(n);if(!K||K.status!=='active')continue;const D=thDirt(K),W=D.reduce((s,x)=>s+x.w,0);if(W<20||(N.thT||0)>G.turn)continue;const mine=isPlayer(n)&&isKing()&&K.id===G.me;if(Math.random()>=(mine?.05+W/500:.004+W/6000))continue;
    const C=officersOf(n).filter(o=>o!==K&&!o.king&&o.status==='active'&&!o.travel&&!o.marching&&!thSeat(o.id)&&(['ambit','sly'].includes(personaOf(o))||(o.prg||0)>=50)&&ST(o,'int')>=50&&bondOf(K,o)<45).sort((a,b)=>rkLv(b)*5+ST(b,'int')-bondOf(K,b)-rkLv(a)*5-ST(a,'int')+bondOf(K,a)),o=C[0];if(!o)continue;N.thT=G.turn+(mine?9:18);
    if(mine){(G.pending=G.pending||[]).push({kind:'match',blk:o.id});continue;}
    if(!thCoupTry(n,o,W)){logMsg(`🗡 ${n}의 ${cJo(o.name,'이','가')} ${K.name}의 허물을 들추어 왕위를 노렸으나 실패하고 달아났다.`,isPlayer(n)?'big':'war');addFeud(K,o,40);o.loyalty=10;for(const r of G.regions)if(r.governor===o.id)r.governor=null;betray(o);}}}
async function blkDialog(ev,next){const o=OFF(ev.blk),me=meOf(),n=G.player,go=()=>next&&next();if(!o||o.status!=='active'||o.nation!==n||!isKing())return go();const D=thDirt(me);if(!D.length)return go();const W=D.reduce((s,x)=>s+x.w,0),S=officersOf(n).filter(q=>q!==o&&!q.king&&q.status==='active'&&!thSeat(q.id)&&W/120+(60-q.loyalty)/100+bondOf(o,q)/110-bondOf(me,q)/150>.38),p=clampN(.75-W/110+(pubOf(me)-50)/150,.08,.9),cap=capOf(n),top=rankTier(o)<=0;
  const v=await ask('🕵 약점을 쥔 신하',`<div class="nd-head">${portraitHTML(o,64)}<div><b>${esc(o.name)}</b> ${personaTag(o)}<br><small class="muted">충성 ${Math.round(o.loyalty)} · 나와 친밀 ${bondOf(me,o)}</small></div></div><p>“전하를 두고 <b>${D.slice(0,3).map(x=>esc(x.t)).join(', ')}</b>는 말이 있습니다. 소신이 그 증거를 쥐고 있으니, 이 입을 어찌하시겠습니까?”</p><p class="small muted">밝혀지면 편들 신하 ${S.length}명 · 부인하여 넘길 가능성 ${Math.round(p*100)}%</p>`,
    [{label:'⛓ 모함죄로 내쫓는다',value:'out'},...(cap&&cap.gold>=200?[{label:'💰 금전 200으로 입을 막는다',value:'gold'}]:[]),...(top?[]:[{label:'🎖 관등을 올려 달랜다',value:'rank'}]),{label:`사람들 앞에서 부인한다 (${Math.round(p*100)}%)`,value:'deny',cls:'primary'}]);let m='';
  if(v==='gold'){cap.gold-=200;thLoy(o,4);m=`${o.name}에게 금전 200을 쥐여 주고 입을 막았다.`;}else if(v==='rank'){m=`${cJo(o.name,'을','를')} ${thRankUp(o)}. 그는 입을 다물기로 했다.`;thLoy(o,8);}
  else if(v==='out'){thQuit(n,[o],'모함죄로 쫓겨난');addPub(me,-4);for(const q of officersOf(n))if(personaOf(q)==='just')thLoy(q,-6);m='강직한 신하들의 눈빛이 싸늘해졌다.';}
  else if(Math.random()<p){thLoy(o,-15);addPub(me,2);m=`아무도 ${o.name}의 말을 믿지 않았다. 그는 얼굴을 들지 못했다.`;}
  else{addPub(me,-10);for(const r of regionsOf(n))r.loyalty=Math.max(0,r.loyalty-3);for(const q of S)thLoy(q,-6);logMsg('📣 왕의 허물이 온 나라에 퍼졌다 (민심도 −10 · 고을 민심 −3).','war');
    const w=S.length>=2?await ask('📣 물러나라는 외침',`<p>${esc(o.name)}의 말에 신하 <b>${S.length}명</b>이 무릎을 꿇고 왕위에서 물러나라 청합니다.</p><p class="small"><b>${S.slice(0,8).map(q=>esc(q.name)).join(' · ')}</b></p><p class="small muted">버티면 이들은 함께 벼슬을 버립니다. 물러나면 ${esc(cJo(o.name,'이','가'))} 왕이 되고 나는 신하로 남습니다.</p>`,[{label:'👑 왕위를 내놓는다',value:1,cls:'danger'},{label:'끝까지 버틴다',value:0,cls:'primary'}]):0;
    if(w){const res=crown(n,ftOff(o.id),me,'coup');if(res){G.role=me.role==='책사'?'strategist':'general';G.favor=40;G.kseen={n,id:o.id};bindNation&&bindNation(n);m=`👑 ${cJo(o.name,'이','가')} ${me.name}의 허물을 밝혀 왕위를 빼앗았다.`;logMsg(m,'big');refreshAll();await crownNews(o,res.mood);return go();}}
    else{thQuit(n,[o,...S.slice(0,6)],'허물 있는 왕을 섬길 수 없다며');m=S.length>2?'왕은 자리를 지켰으나 조정이 텅 비었다.':`왕은 자리를 지켰고 ${cJo(o.name,'은','는')} 떠났다.`;}}
  if(m){logMsg('🕵 '+m,'event');toast(m,4500);}refreshAll();go();}

/* ---------- 대우를 바라는 왕족에게 답하기 (내가 왕) ---------- */
async function prAsk(id,next){const o=OFF(id),n=G.player,me=meOf(),go=()=>next&&next();if(!o||!o.prq||o.nation!==n||o.status!=='active'||!isKing())return go();const w=prOf(o)||{why:[],royal:false},T=prTowns(n),k=o.prq.k,road=o.travel||o.marching,p=clampN(.35+(ST(me,'cha')-50)/130+bondOf(me,o)/180-(personaOf(o)==='ambit'?.12:0),.1,.9),g=(capOf(n)||{}).gold||0;UI.prR=T[0]&&T[0].id;
  const say={gov:'언제까지 뒷방을 지키고 있어야 합니까? 고을 하나쯤은 맡겨 주십시오.',rank:'형제들과 견주어 제 자리가 너무 낮습니다. 걸맞은 관등을 내려 주십시오.',heir:'나라의 뒤를 이을 사람은 저입니다. 태자로 세워 주십시오.'}[k];
  const v=await ask(`😠 대우를 바라는 ${esc(o.name)}`,`<div class="nd-head">${portraitHTML(o,72)}<div><b style="font-size:17px">${esc(o.name)}</b> <small class="muted">${o.age}세</small> ${personaTag(o)}<br><small class="muted">충성 ${Math.round(o.loyalty)} · 나와 친밀 ${bondOf(me,o)} · 섭섭함 ${Math.round(o.prg||0)}</small></div></div><p>“${say}”</p><p class="small">섭섭한 까닭: ${w.why.map(esc).join(' · ')||'오래 쌓인 서운함'}</p>${T.length&&!road?`<p class="small">맡길 고을 <select onchange="UI.prR=+this.value">${T.slice(0,30).map(r=>`<option value="${r.id}">${esc(r.displayName)} — ${r.governor&&OFF(r.governor)?'태수 '+esc(OFF(r.governor).name):'태수 없음'}</option>`).join('')}</select></p>`:''}<p class="small" style="color:#ffb38a">${o.prq.no!=null?'이미 마음이 돌아섰습니다. 지금 달래지 않으면 등을 돌릴 것입니다.':`${Math.max(0,o.prq.by-G.turn)}달 안에 답하지 않으면 등을 돌릴 수 있습니다.`}</p>`,
    [{label:'나중에 답한다',value:0},{label:'물리친다',value:'no',cls:'danger'},...(g>=100?[{label:`🎁 재물로 달랜다 (금전 100 · ${Math.round(p*100)}%)`,value:'calm'}]:[]),...(k==='heir'?[{label:'👑 태자로 세운다',value:'heir'}]:[]),...(rankTier(o)>0?[{label:'🎖 관등을 올린다',value:'rank',cls:k==='rank'?'primary':''}]:[]),...(T.length&&!road?[{label:'🏯 고을을 맡긴다',value:'gov',cls:k==='gov'?'primary':''}]:[])]);
  let m='';if(!v)return go();if(v==='no'){prNo(o);m=`${o.name}의 청을 물리쳤다. 굳은 얼굴로 물러갔다 (충성 −12).`;}
  else if(v==='calm'){capOf(n).gold-=100;if(Math.random()<p){prCalm(o,28);thLoy(o,5);addBond(me,o,4);m=`${o.name}의 마음이 조금 풀렸다.`;}else{o.prg=Math.min(100,(o.prg||0)+4);m=`${cJo(o.name,'은','는')} “제가 재물을 바랐습니까?” 하며 돌아섰다.`;}}
  else{const x=prGrant(n,o,v,v==='gov'?UI.prR:null);if(!x)m='지금은 그렇게 할 수 없습니다';else{if(v!==k&&k==='heir'){o.prg=Math.min(100,o.prg+20);}m=`${cJo(o.name,'을','를')} ${x}. 섭섭함이 크게 풀렸다.`;}}
  logMsg('👪 '+m,'event');toast(m,4500);refreshAll();if($('modal').hidden&&UI.screen==='region'&&UI.place==='home')renderPlace();go();}
{const _md=matchDialog;matchDialog=function(ev,next){if(ev&&ev.prq)return prAsk(ev.prq,next);if(ev&&ev.blk)return blkDialog(ev,next);return _md.apply(this,arguments);};}
function prCard(){const n=G.player,L=[];for(const g of prGroups(n))for(const q of g){if(q.o.king||thSeat(q.o.id))continue;const w=prWhy(n,q,g);if(w)L.push({o:q.o,w});}if(!L.length)return '';L.sort((a,b)=>!!b.o.prq-!!a.o.prq||(b.o.prg||0)-(a.o.prg||0));
  return `<div class="cmd"><h4>👪 왕족의 마음 <span class="small muted">섭섭함이 60을 넘으면 대우를 요구합니다</span></h4>${L.slice(0,8).map(({o,w})=>`<div class="wd-m"><div class="line" style="gap:8px;align-items:center">${portraitHTML(o,34)}<span><b>${esc(o.name)}</b> <small class="muted">${o.age}세 · 충성 ${Math.round(o.loyalty)}</small><br><small class="muted">${w.why.slice(0,3).map(esc).join(' · ')||'별다른 불만이 없음'}</small></span></div><span><b style="color:${(o.prg||0)>=60?'#ff9a8a':(o.prg||0)>=35?'#ffd36b':'#9fd68a'}">섭섭함 ${Math.round(o.prg||0)}</b>${o.prq?` <button class="small primary" onclick="prAsk(${o.id})">답하기</button>`:''}</span></div>`).join('')}</div>`;}
{const _od=officerDetail;officerDetail=function(id){const r=_od.apply(this,arguments);try{const o=OFF(id),kv=o&&o.nation===G.player&&!o.king&&document.querySelector('#modal-box .det-head .kv'),w=kv&&prOf(o);if(w&&(o.prg||0)>=20&&o.id!==G.me)kv.insertAdjacentHTML('beforeend',`<span>섭섭함</span><span>${Math.round(o.prg)} <small class="muted">${w.why.slice(0,3).map(esc).join(' · ')}</small>${o.prq&&isKing()?` <button class="small" onclick="prAsk(${o.id})">답하기</button>`:''}</span>`);}catch(e){console.error(e);}return r;};}
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);for(const f of [prMonthly,thPlotMonthly])try{f();}catch(e){console.error(e);}return r;};}

/* ==================== ④ 새 왕을 인정할 것인가 ==================== */
function thWatch(){if(!G||G.over||UI.monthRun||MPX.pass||G.player==='@')return;const me=meOf(),n=G.player,N=G.nations[n];if(!me||me.status!=='active'||!N||N.wander||!N.ruler){if(G.kseen)G.kseen=null;return;}
  // 자리와 하는 일이 어긋나면 맞춘다 (다른 사람이 나에게 왕위를 넘기거나 빼앗았을 때)
  if(me.king&&!isKing()){G.role='king';G.plot=null;G.order=null;bindNation&&bindNation(n);logMsg(`👑 ${cJo(me.name,'이','가')} ${n}의 왕위에 올랐다!`,'big');toast(`👑 ${n}의 왕이 되었습니다`,5000);}else if(!me.king&&isKing()&&N.ruler!==me.id){G.role=me.role==='책사'?'strategist':'general';G.favor=40;}
  const S=G.kseen;G.kseen={n,id:N.ruler};if(!S||S.n!==n||S.id===N.ruler||me.king)return;thLater(N.ruler,n);}
function thLater(id,n,c=0){setTimeout(()=>{if(!G||G.player!==n||G.nations[n].ruler!==id||c>400)return;if(!$('modal').hidden||UI.screen==='battle'||UI.monthRun)return thLater(id,n,c+1);thAccept(id).catch(e=>console.error(e));},c?300:700);}
async function thAccept(id){const h=OFF(id),me=meOf(),n=G.player;if(!h||!me||me.king)return;const F=thFit(n,h,null,''),gr=G.regions.find(r=>r.governor===me.id&&r.owner===n&&r.id!==G.nations[n].capital);
  const v=await ask('👑 새 왕을 인정하겠습니까?',`<div class="nd-head">${portraitHTML(h,72)}<div><b style="font-size:17px">${esc(h.name)}</b> ${personaTag(h)}<br><small class="muted">${h.age}세 · 나와 친밀 ${bondOf(me,h)} · 민심도 ${Math.round(pubOf(h))}</small></div></div><p>${esc(n)}의 왕이 바뀌었습니다. 나는 어떻게 할 것인가?</p>${thFitHTML(F)}<ul class="small"><li><b>인정하고 남는다</b>: 새 왕의 신하로 계속 섬깁니다.</li><li><b>떠난다</b>: 벼슬을 버리고 가까운 이들과 방랑군이 됩니다.</li>${gr?`<li><b>고을을 들고 일어선다</b>: 내가 맡은 ${esc(gr.displayName)}에서 새 나라를 세웁니다.</li>`:''}</ul>`,
    [{label:'🚶 떠난다',value:'go'},...(gr?[{label:'✊ 고을을 들고 일어선다',value:'rise'}]:[]),{label:'🙇 인정하고 남는다',value:'ok',cls:'primary'}]);
  if(!kingOf(n)||kingOf(n)!==h||G.player!==n)return;const tell=s=>logTo(n,s,'war');
  if(v==='go'){leaveToWander('새 왕을 섬길 수 없다며');tell(`🚶 ${cJo(me.name,'이','가')} 새 왕을 인정하지 않고 나라를 떠났다.`);enterStrategy();}else if(v==='rise'&&gr.owner===n&&gr.governor===me.id){const nm=riseWithRegion(gr,n,'새 왕을 인정할 수 없다며',n);tell(`✊ ${cJo(me.name,'이','가')} 새 왕을 인정하지 않고 ${gr.displayName}에서 「${nm}」을 세웠다!`);enterStrategy();}
  else{addBond(me,h,8);G.favor=clampN(50+Math.round(bondOf(me,h)/3),40,85);logTo(n,`🙇 ${cJo(me.name,'이','가')} 새 왕 ${cJo(h.name,'을','를')} 받들기로 했다.`,'event');}refreshAll();}
{const _ra=refreshAll;refreshAll=function(){const r=_ra.apply(this,arguments);try{thWatch();}catch(e){console.error(e);}return r;};}
{const _ar=afterReport;afterReport=function(){const r=_ar.apply(this,arguments);try{thWatch();}catch(e){console.error(e);}return r;};}
// 내가 스스로 물려주었거나 청해서 세운 왕은 묻지 않는다
{const see=()=>{if(G&&G.nations[G.player])G.kseen={n:G.player,id:G.nations[G.player].ruler};};const _cr=crown;crown=function(){const r=_cr.apply(this,arguments);if(r&&!MPX.pass&&UI._thOwn)see();return r;};
  const _ab=abdicate;abdicate=async function(){UI._thOwn=1;try{return await _ab.apply(this,arguments);}finally{UI._thOwn=0;}};const _cp=crownPropGo;crownPropGo=async function(){UI._thOwn=1;try{return await _cp.apply(this,arguments);}finally{UI._thOwn=0;}};}
