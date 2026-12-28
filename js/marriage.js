/* ============================================================
   정략결혼 (혼인 동맹)
   - 왕실 자녀나 인재를 다른 나라와 혼인시켜 사이를 좋게 한다.
   - 한쪽 사람이 상대 나라로 건너가 산다(손님). 손님이 품은 두 마음:
       만족(mood) — 혼인 생활과 그 나라가 마음에 드는가
       고향 정(tie) — 떠나온 나라를 얼마나 생각하는가
   - 달마다 여러 일이 생긴다: 아이, 고향에 보내는 소식, 그 나라 매력에 빠져 고향을 등짐(피붙이를 꾀어 내통),
     마음에 안 들어 도망쳐 돌아옴(두 나라 사이 크게 나빠짐), 시름시름 앓다 세상을 떠남, 두 나라가 싸우면 마음고생.
   ============================================================ */
const wRo=w=>{w=String(w||'');const ch=w.charCodeAt(w.length-(w.endsWith(')')&&w.length>2?2:1))-0xAC00;return w+(ch>=0&&ch<11172&&ch%28&&ch%28!==8?'으로':'로');};
const wJo=(w,a,b)=>{w=String(w==null?'':w);const ch=w.charCodeAt(w.length-1)-0xAC00;return w+(ch>=0&&ch<11172&&ch%28?a:b);};
const wedsOf=()=>(G.weds=G.weds||[]);
const wedLive=M=>M.state==='wed';
/* ---------- 사람 고르기: ref = {k:'king'|'kid'|'off', id, name} (kid는 id=부모 id) ---------- */
function wedKid(ref){const p=OFF(ref.id);return p&&(p.children||[]).find(c=>c.name===ref.name);}
function wedRefName(ref){if(ref.k==='kid')return ref.name;const o=OFF(ref.id);return o?o.name:'?';}
function wedRefStats(ref){if(ref.k==='kid'){const p=OFF(ref.id);return p?p.stats:{lead:50,war:50,int:50,pol:50,cha:50};}const o=OFF(ref.id);return o?o.stats:{};}
const wedCha=ref=>ref.k==='kid'?Math.round((wedRefStats(ref).cha||50)*.6+20):ST(OFF(ref.id),'cha');
const wedRoyal=ref=>ref.k==='king'||ref.k==='kid';
function wedRefAge(ref){if(ref.k==='kid'){const c=wedKid(ref);return c?G.year-c.born:0;}const o=OFF(ref.id);return o?o.age:0;}
function wedRefLabel(ref){const nm=esc(wedRefName(ref));if(ref.k==='king')return `<b>${nm}</b> <span class="tag gold">왕</span>`;if(ref.k==='kid')return `<b>${nm}</b> <span class="tag gold">왕실 자녀</span>`;const o=OFF(ref.id);return `<b>${nm}</b> <span class="tag">${o?o.role:''}</span>`;}
// 혼인할 수 있는 사람: 짝이 없는 왕, 열다섯 넘은 왕실 자녀, 짝 없는 인재(16~45세)
function wedCands(n,guest){const out=[];const k=kingOf(n);
  if(k&&!guest&&!k.spouse&&k.status==='active')out.push({k:'king',id:k.id});
  if(k)for(const c of k.children||[])if(!c.joined&&!c.wed&&G.year-c.born>=15)out.push({k:'kid',id:k.id,name:c.name});
  for(const o of G.officers)if(o.nation===n&&o.status==='active'&&!o.king&&!o.spouse&&o.id!==G.me&&o.age>=16&&o.age<=45&&!o.marching&&!o.wedM)out.push({k:'off',id:o.id});
  return out;}
// 혼인은 남자와 여자 사이에
const wedRefF=r=>{if(r.k==='kid'){const c=wedKid(r);return !!(c&&c.fem);}return isF(OFF(r.id));};
const wedRefKey=r=>r.k+':'+r.id+':'+(r.name||'');
function wedRefFrom(key){const [k,id,...nm]=key.split(':');return {k,id:+id,name:nm.join(':')||undefined};}
/* ---------- 받아들일 확률 · 효과 미리보기 ---------- */
function wedHostile(a,b){if(treaty(a,b))return false;const A=G.nations[a],B=G.nations[b];return ((B.relations||{})[a]||0)<-40||((A.relations||{})[b]||0)<-40||(G.marches||[]).some(m=>(m.nation===a&&R(m.to)&&R(m.to).owner===b)||(m.nation===b&&R(m.to)&&R(m.to).owner===a));}
// n이 t에게 청혼. ours = n쪽 사람, theirs = t쪽 사람. guestSide 'n'(우리 사람이 건너감) | 't'(저쪽 사람이 건너옴)
function wedOdds(n,t,ours,theirs,guestSide,dowry){const rel=(G.nations[t].relations||{})[n]||0;
  let p=.3+rel/140+(dowry||0)/2500;
  const pw=Math.max(.3,Math.min(3,(nationTroops(n)+1)/(nationTroops(t)+1)));p+=(pw-1)*.08;
  if(wedRoyal(ours)&&wedRoyal(theirs))p+=.12;else if(wedRoyal(theirs)&&!wedRoyal(ours))p-=.22;else if(wedRoyal(ours)&&!wedRoyal(theirs))p+=.08;
  if(guestSide==='n'&&wedRoyal(ours))p+=.1;// 왕실 자녀를 보내면 볼모를 맡기는 셈이라 반긴다
  if(guestSide==='t')p-=theirs.k==='off'?.15:.05;// 제 사람을 내주기는 꺼린다
  if(wedHostile(n,t))p-=.12;
  if(wedsOf().some(M=>wedLive(M)&&((M.home===n&&M.host===t)||(M.home===t&&M.host===n))))p+=.06;
  return clampN(p,.03,.92);}
function wedGain(ours,theirs){return wedRoyal(ours)&&wedRoyal(theirs)?30:wedRoyal(ours)||wedRoyal(theirs)?20:10;}
// 첫 만족: 짝의 매력, 받는 나라 왕의 매력, 두 나라 사이, 격이 맞는지, 그리고 운
function wedMood0(guest,partner,host,home){const hk=kingOf(host);const rel=(G.nations[host].relations||{})[home]||0;
  let m=50+(wedCha(partner)-60)/2+((hk?ST(hk,'cha'):55)-60)/4+rel/6+rnd(-20,20);
  if(wedRoyal(guest)&&!wedRoyal(partner))m-=10;const ag=Math.abs(wedRefAge(guest)-wedRefAge(partner));if(ag>15)m-=(ag-15)*.8;
  return Math.round(clampN(m,5,95));}
const wedMoodWord=m=>m>=75?'아주 만족':m>=55?'만족':m>=40?'그럭저럭':m>=22?'불만':'몹시 괴로움';
const wedTieWord=t=>t>=70?'고향을 몹시 그리워함':t>=45?'고향을 생각함':t>=20?'이 나라에 정이 듦':'고향을 잊어 감';
/* ---------- 혼인 맺기 ---------- */
function wedDo(n,t,ours,theirs,guestSide,dowry){
  const home=guestSide==='n'?n:t,host=guestSide==='n'?t:n,guestRef=guestSide==='n'?ours:theirs,partner=guestSide==='n'?theirs:ours;
  const hc=capOf(host);if(!hc)return null;const hk=kingOf(host),homeK=kingOf(home);
  const mood=wedMood0(guestRef,partner,host,home);
  let g;// 건너가는 사람 → 받는 나라의 인물
  if(guestRef.k==='kid'){const p=OFF(guestRef.id),c=wedKid(guestRef);if(!p||!c)return null;const role=Math.random()<(p.role==='책사'?.6:.4)?'책사':'장군';const base=rollStats(role),st={};
    for(const k in base)st[k]=clampN(Math.round(base[k]*.55+p.stats[k]*.45+rint(-6,6)),15,98);
    g=newOfficer(host,{name:c.name,fem:!!c.fem,role,stats:st,age:G.year-c.born,loyalty:Math.round(35+mood/2),location:hc.id});g.merit=0;g.health=rint(75,100);
    c.joined=true;c.wed=true;c.id=g.id;linkKin(g,p);for(const s of p.children||[])if(s.id&&s.id!==g.id&&OFF(s.id))linkKin(g,OFF(s.id));g.royalOf=home;}
  else{g=OFF(guestRef.id);if(!g)return null;const r0=R(g.location);if(r0&&r0.governor===g.id)r0.governor=null;
    kinDefect(g,home);g.nation=host;g.location=hc.id;g.traitorTo=null;g.busy=false;g.loyalty=Math.round(35+mood/2);}
  g.rank=ranksOf(host)[Math.max(0,Math.floor(ranksOf(host).length*(wedRoyal(guestRef)?.4:.7)))].id;
  // 짝
  const pName=wedRefName(partner);g.spouse={name:pName,kind:'wed',from:host};
  if(partner.k==='kid'){const c=wedKid(partner);if(c){c.wed=true;c.spouseName=g.name;}const pp=OFF(partner.id);if(pp)linkKin(g,pp);}
  else{const po=OFF(partner.id);if(po){po.spouse={name:g.name,kind:'wed',from:home};linkKin(g,po);
    if(!po.king){const d=(mood-50)/6;po.loyalty=clampN(po.loyalty+d,0,100);}}}
  // 보내는 쪽의 서운함: 피붙이를 먼 나라로 보냈다
  if(homeK&&guestRef.k==='off')addBond(g,homeK,-8);
  // 두 나라
  const gain=wedGain(ours,theirs),A=G.nations[n],B=G.nations[t];
  B.relations[n]=clampN((B.relations[n]||0)+gain,-100,100);A.relations[t]=clampN((A.relations[t]||0)+gain,-100,100);
  let truce=false;if(!treaty(n,t)&&gain>=20){setTreaty(n,t,'정전',gain>=30?24:12);truce=true;}
  if(dowry>0){const cap=capOf(n);if(cap)at(cap.id,()=>{A.gold-=dowry;});const tc=capOf(t);if(tc)tc.gold=(tc.gold||0)+dowry;}
  const M={id:++G.seq,home,host,guest:g.id,partner:{...partner},pName,turn:G.turn,mood,tie:guestRef.k==='kid'?75:Math.round(clampN(45+(g.loyalty0||0),40,80)),state:'wed',kids:0,truce,royal:wedRoyal(guestRef)||wedRoyal(partner)};
  g.wedM=M.id;wedsOf().push(M);
  const msg=`💍 ${home}의 ${wJo(g.name,'이','가')} ${host}의 ${pName}에게 시집·장가를 갔다. ${n}와 ${t}의 관계 +${gain}${truce?` · ${gain>=30?2:1}년 정전`:''}. 첫인상: ${wedMoodWord(mood)}.`;
  logMsg(msg,isPlayer(n)||isPlayer(t)?'big':'');return {M,g,msg};}
/* ---------- 달마다 ---------- */
function wedMonthly(){for(const M of wedsOf()){if(!wedLive(M))continue;const g=OFF(M.guest);
  if(!g||g.status!=='active'||g.nation!==M.host){M.state=g&&g.status==='dead'?'dead':'over';continue;}
  const H=G.nations[M.host],Hm=G.nations[M.home];if(!H||!H.alive){M.state='over';continue;}
  const hk=kingOf(M.host),mk=Hm&&Hm.alive?kingOf(M.home):null,pc=wedCha(M.partner),mine=isHuman(M.host)||isHuman(M.home);
  const hostile=Hm&&Hm.alive&&wedHostile(M.home,M.host);
  if(hostile&&!M.warHit){M.warHit=true;M.mood=Math.max(0,M.mood-25);M.tie=Math.min(100,M.tie+15);if(mine)logTo([M.host,M.home],`💔 ${M.home}와 ${M.host} 사이가 험악해지자 ${wJo(g.name,'이','가')} 두 나라 사이에서 마음고생을 한다.`,'war');}
  if(!hostile&&M.warHit&&Math.random()<.2)M.warHit=false;
  // 마음의 흐름
  M.mood=clampN(M.mood+(pc-55)/40+((hk?ST(hk,'cha'):55)-55)/60+(((H.relations||{})[M.home]||0))/200-(hostile?1.5:0)+(M.kids?.3:0)+(M.kind?.8:0)-(M.watch>G.turn?.6:0)+rnd(-1.5,1.5),0,100);
  const pull=((hk?ST(hk,'cha'):55)+pc)/2-(mk?ST(mk,'cha'):55);
  M.tie=clampN(M.tie-.5-Math.max(0,pull)/60+(hostile?.4:0)+(M.letter>G.turn?.8:0),0,100);
  if(M.kind&&M.kind<G.turn)M.kind=0;
  // 다리 노릇: 사이가 좋으면 두 나라가 가까워진다
  if(Hm&&Hm.alive&&M.mood>=40&&M.tie>=25&&!hostile){H.relations[M.home]=clampN((H.relations[M.home]||0)+.4,-100,100);Hm.relations[M.host]=clampN((Hm.relations[M.host]||0)+.3,-100,100);}
  const x=Math.random();
  // 아이
  if(M.mood>=45&&x<.03){const c=addChild(g,G.year);M.kids++;g.loyalty=Math.min(100,g.loyalty+3);if(Hm&&Hm.alive){H.relations[M.home]=clampN((H.relations[M.home]||0)+4,-100,100);Hm.relations[M.host]=clampN((Hm.relations[M.host]||0)+4,-100,100);}
    if(mine)logTo([M.host,M.home],`👶 ${M.host}에 사는 ${g.name}와 ${M.pName} 사이에 아이 ${wJo(c.name,'이','가')} 태어났다. 두 나라 피를 이은 아이다 (두 나라 관계 +4).`,'big');continue;}
  // 고향에 소식 (우리가 보낸 사람이면 저쪽 사정을 알려 준다)
  if(Hm&&Hm.alive&&M.tie>=55&&!(M.watch>G.turn)&&x<.11){if(isHuman(M.home)){const hc=capOf(M.host),ms=(G.marches||[]).filter(m=>m.nation===M.host);
      logTo(M.home,`✉ ${wJo(g.name,'이','가')} ${M.host}에서 몰래 소식을 보냈다: 도읍 ${hc?hc.displayName:'?'} 병력 약 ${fmt(Math.round(troopsSum(hc?hc.troops:{})/100)*100)} · 나라 전체 약 ${fmt(Math.round(nationTroops(M.host)/500)*500)} · 금전 약 ${fmt(Math.round(H.gold/100)*100)}${ms.length?` · 출정 준비: ${[...new Set(ms.map(m=>R(m.to).displayName))].join(', ')}`:''}.`,'event');}
    M.tie=Math.max(0,M.tie-2);continue;}
  // 그 나라 매력에 빠져 고향을 등진다 → 고향 피붙이를 꾀어 내통
  if(Hm&&Hm.alive&&M.tie<15&&x<.06){M.state='turned';g.loyalty=Math.min(100,g.loyalty+15);const lured=[];
    for(const k of kinOf(g))if(k.status==='active'&&k.nation===M.home&&!k.king&&Math.random()<.3){k.traitorTo=M.host;lured.push(k.name);}
    Hm.relations[M.host]=clampN((Hm.relations[M.host]||0)-5,-100,100);
    if(mine)logTo([M.host,M.home],`🌀 ${wJo(g.name,'이','가')} ${M.host}의 매력에 깊이 빠져 고향 ${wJo(M.home,'을','를')} 등졌다.${lured.length?` 고향의 피붙이 ${lured.join('·')}까지 꾀어 몰래 ${M.host}와 내통하게 했다!`:''}`,isHuman(M.home)?'war':'big');continue;}
  // 마음에 안 들어 도망친다 → 두 나라 사이가 오히려 나빠진다
  const fleeP=(M.mood<20?.08:0)+(hostile&&M.tie>60?.12:0);
  if(Hm&&Hm.alive&&capOf(M.home)&&x<fleeP*(M.watch>G.turn?.4:1)){M.state='fled';const hc=capOf(M.home);g.nation=M.home;g.location=hc.id;g.loyalty=60;g.rank=ranksOf(M.home)[ranksOf(M.home).length-1].id;g.wedM=null;
    const po=M.partner.k!=='kid'?OFF(M.partner.id):null;if(po){grudge(po,M.home,25);po.loyalty=po.nation===M.host?po.loyalty:po.loyalty;}
    H.relations[M.home]=clampN((H.relations[M.home]||0)-25,-100,100);Hm.relations[M.host]=clampN((Hm.relations[M.host]||0)-10,-100,100);
    let broke=false;if(M.truce&&treaty(M.home,M.host)==='정전'&&Math.random()<.4){delete H.treaties[M.home];delete Hm.treaties[M.host];broke=true;}
    if(mine)logTo([M.host,M.home],`🏃 ${wJo(g.name,'이','가')} ${M.host}의 혼인 생활을 견디지 못하고 ${wRo(M.home)} 도망쳐 돌아왔다! ${M.host}가 모욕으로 여겨 관계가 크게 나빠졌다 (−25)${broke?' · 정전도 깨졌다':''}.`,'war');continue;}
  // 시름시름 앓다 세상을 떠남
  if(M.mood<12&&x<.015){M.state='dead';g.status='dead';const r0=R(g.location);if(r0&&r0.governor===g.id)r0.governor=null;if(typeof kinMourn==='function')kinMourn(g,M.host,25);
    if(Hm&&Hm.alive)Hm.relations[M.host]=clampN((Hm.relations[M.host]||0)-15,-100,100);
    if(mine)logTo([M.host,M.home],`🕯 ${M.host}에 시집·장가간 ${wJo(g.name,'이','가')} 시름시름 앓다 세상을 떠났다. ${M.home}가 ${wJo(M.host,'을','를')} 원망한다 (−15).`,'war');}}}
/* ---------- 플레이어가 혼인 사이를 돌보기 ---------- */
function wedCare(id,act){const M=wedsOf().find(x=>x.id===id);if(!M||!wedLive(M))return {ok:false,msg:'이미 끝난 혼인입니다'};const g=OFF(M.guest),N=G.nations[G.player];
  if(usesAP(G.player)&&N.ap<(apOf(act==='recall'?'wedRecall':'wedCare')))return {ok:false,msg:'행동력이 부족합니다'};const cap=capOf(G.player);
  const pay=c=>{if(!cap)return '도읍이 없습니다';return at(cap.id,()=>{if(N.gold<c)return lackMsg('gold');N.gold-=c;return '';});};
  let msg='';
  if(act==='letter'&&M.home===G.player){const e=pay(100);if(e)return {ok:false,msg:e};M.tie=Math.min(100,M.tie+12);M.mood=Math.min(100,M.mood+4);M.letter=G.turn+3;msg=`${g.name}에게 안부 편지와 선물을 보냈다. 고향 정 +12, 만족 +4.`;}
  else if(act==='recall'&&M.home===G.player){const hc=capOf(G.player);if(!hc)return {ok:false,msg:'도읍이 없습니다'};M.state='recalled';g.nation=G.player;g.location=hc.id;g.loyalty=Math.max(55,g.loyalty);g.rank=ranksOf(G.player)[ranksOf(G.player).length-1].id;g.wedM=null;
    const H=G.nations[M.host];H.relations[G.player]=clampN((H.relations[G.player]||0)-15,-100,100);msg=`${wJo(g.name,'을','를')} 고향으로 불러들였다. ${M.host}가 서운해한다 (관계 −15).`;}
  else if(act==='kind'&&M.host===G.player){const e=pay(150);if(e)return {ok:false,msg:e};M.mood=Math.min(100,M.mood+12);M.tie=Math.max(0,M.tie-5);M.kind=G.turn+3;g.loyalty=Math.min(100,g.loyalty+4);msg=`${wJo(g.name,'을','를')} 극진히 대접했다. 만족 +12, 충성 +4, 고향 정 −5.`;}
  else if(act==='watch'&&M.host===G.player){M.watch=G.turn+6;M.mood=Math.max(0,M.mood-8);msg=`${wJo(g.name,'을','를')} 여섯 달 동안 몰래 지켜보게 했다. 고향에 소식을 보내거나 도망치기 어렵지만, 눈치챈 ${g.name}의 만족이 떨어졌다 (−8).`;}
  else return {ok:false,msg:'할 수 없는 일입니다'};
  if(usesAP(G.player))N.ap-=(apOf(act==='recall'?'wedRecall':'wedCare'));logMsg(msg,'event');return {ok:true,msg};}
/* ---------- 창 ---------- */
function wedDialog(t){const n=G.player;if(!isKing())return toast('혼인 동맹은 왕이 정합니다');const B=G.nations[t];if(!B||!B.alive)return;
  const W=UI.wed&&UI.wed.t===t?UI.wed:(UI.wed={t,side:'n',ours:null,theirs:null,dowry:300});
  const oursL=wedCands(n,W.side==='n');let theirsL=wedCands(t,W.side==='t');
  if(!oursL.some(r=>wedRefKey(r)===W.ours))W.ours=oursL[0]?wedRefKey(oursL[0]):null;{const f0=W.ours&&wedRefF(wedRefFrom(W.ours));theirsL=theirsL.filter(r=>!W.ours||wedRefF(r)!==f0);}
  if(!theirsL.some(r=>wedRefKey(r)===W.theirs))W.theirs=theirsL[0]?wedRefKey(theirsL[0]):null;
  const O=W.ours&&wedRefFrom(W.ours),T=W.theirs&&wedRefFrom(W.theirs);
  const st=r=>{const s=wedRefStats(r);return (wedRefF(r)?'여자 · ':'남자 · ')+(r.k==='kid'?`${wedRefAge(r)}세 · 매력 약 ${wedCha(r)}`:`${wedRefAge(r)}세 · 통${s.lead} 무${s.war} 지${s.int} 매${ST(OFF(r.id),'cha')}${OFF(r.id).loyalty!=null&&r.k==='off'?` · 충성 ${Math.round(OFF(r.id).loyalty)}`:''}`);};
  const list=(L,sel,name)=>L.map(r=>{const key=wedRefKey(r);return `<label class="ev-p"><input type="radio" name="${name}" value="${esc(key)}" ${key===sel?'checked':''}> ${wedRefLabel(r)} <small class="muted">${st(r)}</small></label>`;}).join('')||'<p class="small muted">혼인할 사람이 없습니다.</p>';
  const rel=Math.round((B.relations||{})[n]||0);let prev='';
  if(O&&T){const p=wedOdds(n,t,O,T,W.side,W.dowry),gain=wedGain(O,T),guest=W.side==='n'?O:T,partner=W.side==='n'?T:O,host=W.side==='n'?t:n,home=W.side==='n'?n:t;
    const m=wedMood0(guest,partner,host,home);const warn=[];
    if(W.side==='n'&&O.k==='off')warn.push(`${wJo(esc(wedRefName(O)),'은','는')} 우리 나라를 떠나 ${t} 사람이 됩니다. 남은 피붙이들의 충성이 조금 떨어집니다.`);
    if(W.side==='n'&&O.k==='kid')warn.push(`왕실 자녀가 ${t}에 볼모처럼 머뭅니다. 고향 정이 깊으면 그곳 사정을 몰래 알려 줍니다.`);
    if(W.side==='t')warn.push(`${wJo(esc(wedRefName(T)),'이','가')} 우리 나라 사람이 됩니다. 그러나 고향을 그리워하면 우리 사정을 ${t}에 흘리거나 도망칠 수 있습니다.`);
    if(partner.k==='off'&&(W.side==='n'?false:true))warn.push(`짝이 될 ${esc(wedRefName(O))}의 충성은 혼처가 마음에 들면 오르고, 안 들면 떨어집니다.`);
    warn.push('만족이 낮으면 도망쳐 돌아와 두 나라 사이가 오히려 나빠질 수 있고, 그 나라 매력에 빠지면 고향을 등질 수도 있습니다.');
    prev=`<div class="ev-res small">받아들일 확률 약 <b>${Math.round(p*100)}%</b> · 관계 +${gain}${!treaty(n,t)&&gain>=20?` · ${gain>=30?2:1}년 정전`:''} · 건너가는 사람의 첫 만족 예상 <b>${wedMoodWord(m)}</b> (짝의 매력·${host} 왕 매력·두 나라 사이·나이 차이로 정해지고 운이 섞입니다)<ul>${warn.map(w=>`<li>${w}</li>`).join('')}</ul></div>`;}
  const mine=wedsOf().filter(M=>wedLive(M)&&(M.home===n||M.host===n));
  modal(`<h2>💍 ${wJo(t,'과','와')} 혼인 동맹</h2><p class="small muted">혼인으로 두 나라 사이를 좋게 합니다 (행동력 ${apOf('wed')}). 관계 ${rel}.</p>
    <div class="line"><button class="${W.side==='n'?'primary':''}" id="wd-sn">📤 우리 사람을 보낸다</button><button class="${W.side==='t'?'primary':''}" id="wd-st">📥 ${t} 사람을 맞아들인다</button>
      <span class="small">예물 <select id="wd-dw">${[0,300,800,1500].map(v=>`<option value="${v}"${W.dowry===v?' selected':''}>${v?'금전 '+fmt(v):'없음'}</option>`).join('')}</select></span></div>
    <div class="det-cols"><div><h4>우리 쪽 ${W.side==='n'?'(건너갈 사람)':'(맞을 짝)'}</h4><div class="ev-pick wd-col">${list(oursL,W.ours,'wd-o')}</div></div>
      <div><h4>${t} 쪽 ${W.side==='t'?'(건너올 사람)':'(맞을 짝)'}</h4><div class="ev-pick wd-col">${list(theirsL,W.theirs,'wd-t')}</div></div></div>
    ${prev}
    <div class="line"><button class="primary" id="wd-go" ${O&&T?'':'disabled'}>💍 혼담 넣기</button><button onclick="nationDiplo('${t}')">뒤로</button></div>
    ${mine.length?`<h4>지금 맺어진 혼인</h4><div class="wd-list">${mine.map(M=>{const g=OFF(M.guest);const out=M.home===n;
      return `<div class="wd-m"><div><b>${esc(g.name)}</b> <small class="muted">${M.home} → ${M.host} · 짝 ${esc(M.pName)} · ${G.turn-M.turn}달째${M.kids?` · 아이 ${M.kids}`:''}</small><br><small>만족 <b>${wedMoodWord(M.mood)}</b> (${Math.round(M.mood)}) · ${wedTieWord(M.tie)} (${Math.round(M.tie)})${M.watch>G.turn?' · 감시 중':''}</small></div>
        <div class="line">${out?`<button class="small" data-wc="letter" data-id="${M.id}">✉ 안부·선물 (금전 100)</button><button class="small danger" data-wc="recall" data-id="${M.id}">불러들이기</button>`:`<button class="small" data-wc="kind" data-id="${M.id}">극진히 대접 (금전 150)</button><button class="small" data-wc="watch" data-id="${M.id}">몰래 지켜보기</button>`}</div></div>`;}).join('')}</div>`:''}`,box=>{
    box.querySelector('#wd-sn').onclick=()=>{W.side='n';wedDialog(t);};box.querySelector('#wd-st').onclick=()=>{W.side='t';wedDialog(t);};
    box.querySelector('#wd-dw').onchange=e=>{W.dowry=+e.target.value;wedDialog(t);};
    box.querySelectorAll('input[name="wd-o"]').forEach(r=>r.onchange=()=>{W.ours=r.value;wedDialog(t);});box.querySelectorAll('input[name="wd-t"]').forEach(r=>r.onchange=()=>{W.theirs=r.value;wedDialog(t);});
    box.querySelectorAll('[data-wc]').forEach(b=>b.onclick=()=>{const res=wedCare(+b.dataset.id,b.dataset.wc);toast(res.msg,3500);refreshAll();wedDialog(t);});
    box.querySelector('#wd-go').onclick=()=>{const N=G.nations[n];if(usesAP(n)&&N.ap<(apOf('wed')))return toast('행동력이 부족합니다');
      if(W.dowry>0){const cap=capOf(n);if(!cap||at(cap.id,()=>N.gold)<W.dowry)return toast(lackMsg('gold'));}
      if(usesAP(n))N.ap-=(apOf('wed'));const p=wedOdds(n,t,O,T,W.side,W.dowry);
      if(Math.random()>=p){B.relations[n]=clampN((B.relations[n]||0)-2,-100,100);const msg=`${wJo(t,'이','가')} 혼담을 거절했다. (행동력 1 씀, 예물은 그대로)`;logMsg(msg,'event');refreshAll();
        return modal(`<h2>💍 혼담</h2><div class="ev-res">${msg}</div><div class="line"><button onclick="wedDialog('${t}')">다시</button><button onclick="closeModal()">닫기</button></div>`);}
      const res=wedDo(n,t,O,T,W.side,W.dowry);UI.wed=null;refreshAll();
      modal(`<h2>💍 혼인 동맹</h2><div class="ev-res">${res?res.msg:'혼인이 이뤄지지 못했습니다'}</div><div class="line"><button class="primary" onclick="wedDialog('${t}')">혼인 동맹 창</button><button onclick="closeModal()">닫기</button></div>`);};});}
/* ---------- 컴퓨터 나라: 서로 혼인하고, 우리에게도 혼담을 넣는다 ---------- */
function aiWedMonth(){const ns=NATION_IDS.filter(x=>x!=='중립'&&G.nations[x]&&G.nations[x].alive&&!G.nations[x].raider&&!G.nations[x].wander&&kingOf(x)&&regionsOf(x).length);
  for(const n of ns){if(isHuman(n)||Math.random()>.04)continue;
    const others=ns.filter(t=>t!==n&&((G.nations[t].relations||{})[n]||0)>-35);if(!others.length)continue;const t=pick(others);
    const side=Math.random()<.6?'n':'t',oursL=wedCands(n,side==='n'),theirsL=wedCands(t,side==='t');if(!oursL.length||!theirsL.length)continue;
    const ours=pick(oursL),tl=theirsL.filter(r=>wedRefF(r)!==wedRefF(ours));if(!tl.length)continue;const theirs=pick(tl),dowry=G.nations[n].gold>3000?800:300;
    if(isHuman(t)){inSeatOf(t,()=>{if(!isKing()||(G.pending||[]).some(e=>e.wed)||G.turn<(G.envoyT||0)||(G.pendingDiplo||[]).length)return;G.envoyT=G.turn+rint(3,5);G.pending=G.pending||[];G.pending.push({kind:'match',wed:true,from:n,side,ours:wedRefKey(ours),theirs:wedRefKey(theirs),dowry});});continue;}
    if(Math.random()<wedOdds(n,t,ours,theirs,side,dowry))wedDo(n,t,ours,theirs,side,dowry);}}
// 컴퓨터가 넣은 혼담: 달 보고 뒤에 묻는다 (matchDialog 차례에 끼워 넣음)
if(typeof matchDialog==='function'){const _md=matchDialog;matchDialog=function(ev,next){if(!ev||!ev.wed)return _md.apply(this,arguments);wedOfferDialog(ev,next);};}
function wedOfferDialog(ev,next){const n=ev.from,me=G.player,B=G.nations[n];const O=wedRefFrom(ev.ours),T=wedRefFrom(ev.theirs);
  const ok=B&&B.alive&&wedCands(n,ev.side==='n').some(r=>wedRefKey(r)===ev.ours)&&wedCands(me,ev.side==='t').some(r=>wedRefKey(r)===ev.theirs);if(!ok){next&&next();return;}
  const guest=ev.side==='n'?O:T,partner=ev.side==='n'?T:O,host=ev.side==='n'?me:n,home=ev.side==='n'?n:me;const m=wedMood0(guest,partner,host,home);
  modal(`<h2>💍 ${wJo(n,'이','가')} 혼담을 넣었습니다</h2><p>${n}의 ${wJo(esc(wedRefName(O)),'과','와')} 우리 ${esc(wedRefName(T))}의 혼인을 청합니다.</p><div class="wd-pair"><div>${n} 쪽 ${wedRefLabel(O)}</div><div>우리 쪽 ${wedRefLabel(T)}</div></div><p>${ev.side==='n'?`${wJo(esc(wedRefName(O)),'이','가')} 우리 나라로 건너옵니다.`:`우리 ${wJo(esc(wedRefName(T)),'이','가')} ${wRo(n)} 건너갑니다.`}${ev.dowry?` 예물 금전 ${fmt(ev.dowry)}을 보냈습니다.`:''}</p>
    <div class="ev-res small">받아들이면 관계 +${wedGain(O,T)}${!treaty(me,n)&&wedGain(O,T)>=20?` · ${wedGain(O,T)>=30?2:1}년 정전`:''} · 건너가는 사람의 첫 만족 예상 <b>${wedMoodWord(m)}</b>. 거절하면 ${n}와의 관계 −6.</div>
    <div class="modal-btns"><button id="wo-no">거절하기</button><button class="primary" id="wo-yes">받아들이기</button></div>`,box=>{
    box.querySelector('#wo-yes').onclick=()=>{const res=wedDo(n,me,O,T,ev.side,ev.dowry);if(res)toast(res.msg,4000);closeModal();refreshAll();next&&next();};
    box.querySelector('#wo-no').onclick=()=>{B.relations[me]=clampN((B.relations[me]||0)-6,-100,100);logMsg(`${n}의 혼담을 거절했다 (관계 −6).`,'event');closeModal();refreshAll();next&&next();};});}
/* ---------- 관계를 끊으면: 혼인으로 보낸 사람이 돌아오려 한다 — 상대가 악의를 품으면 포로·인질·처형 ---------- */
function wedBreakFate(M){const g=OFF(M.guest),H=G.nations[M.host],Hm=G.nations[M.home];if(!g||g.status!=='active'||!H||!Hm||!Hm.alive)return null;
  const rel=(H.relations||{})[M.home]||0,ag=H.aggro!=null?H.aggro:.5,hk=kingOf(M.host);
  // 정이 든 사람은 스스로 남기도 한다
  if(M.mood>=70&&M.tie<40&&Math.random()<.5){M.state='stayed';g.loyalty=Math.min(100,g.loyalty+10);g.wedM=null;if(typeof kinMourn==='function')for(const k of kinOf(g))if(k.nation===M.home&&k.status==='active')k.loyalty=Math.max(0,k.loyalty-3);
    return {kind:'stay',msg:`💔 ${wJo(g.name,'은','는')} ${M.pName}과의 정을 끊지 못해 ${M.host}에 남기로 했다.`};}
  const malice=clampN(.12+(-rel)/160+ag*.3+(M.mood<30?.12:0)-(M.kids?.15:0)-(hk?(ST(hk,'cha')-60)/300:0),.03,.9);const x=Math.random();
  if(x<malice*.3&&!labNoKill()){M.state='executed';if(typeof kinMourn==='function')kinMourn(g,M.host,40);kill(g,`${M.host}에서 앙갚음으로 처형되었다`,M.host);
    Hm.relations[M.host]=clampN((Hm.relations[M.host]||0)-30,-100,100);for(const k of kinOf(g))if(k.status==='active')grudge(k,M.host,30);
    return {kind:'kill',msg:`🩸 ${wJo(M.host,'이','가')} 관계를 파기한 데 앙심을 품고 ${wJo(g.name,'을','를')} 처형했다! 피붙이들이 ${wJo(M.host,'을','를')} 원수로 여긴다 (관계 −30).`};}
  if(x<malice){M.state='hostage';const cost=Math.round((ransomCost(g)*(wedRoyal(M.guest)?2:1)*1.5)/10)*10;capture(g,M.host);g.hostage={by:M.host,home:M.home,cost,since:G.turn};
    for(const k of kinOf(g))if(k.status==='active'&&k.nation===M.home)grudge(k,M.host,15);
    return {kind:'hostage',msg:`⛓ ${wJo(M.host,'이','가')} 돌아가려던 ${wJo(g.name,'을','를')} 붙잡아 인질로 삼았다. 몸값으로 금전 ${fmt(cost)}을 요구한다.`};}
  const hc=capOf(M.home);M.state='returned';g.nation=M.home;g.location=hc?hc.id:g.location;g.loyalty=Math.max(60,g.loyalty);g.rank=ranksOf(M.home)[ranksOf(M.home).length-1].id;g.wedM=null;
  const r0=G.regions.find(r=>r.governor===g.id);if(r0)r0.governor=null;
  return {kind:'back',msg:`🏠 ${wJo(g.name,'이','가')} ${M.host}에서 무사히 ${wRo(M.home)} 돌아왔다.${M.kids?' 아이들은 그곳에 남았다.':''}`};}
if(typeof breakTreaty==='function'){const _bt=breakTreaty;breakTreaty=function(a,b){const r=_bt.apply(this,arguments);try{
  const out=[];for(const M of wedsOf()){if(!wedLive(M))continue;if(!((M.home===a&&M.host===b)||(M.home===b&&M.host===a)))continue;
    if(isPlayer(M.host)){const g=OFF(M.guest),hc=capOf(M.home);if(g&&g.status==='active'&&hc){M.state='returned';g.nation=M.home;g.location=hc.id;g.wedM=null;const r0=G.regions.find(q=>q.governor===g.id);if(r0)r0.governor=null;out.push(`🏠 ${M.home}에서 온 ${wJo(g.name,'을','를')} 고향으로 돌려보냈다.`);}continue;}
    const f=wedBreakFate(M);if(f)out.push(f.msg);}
  if(out.length){const mine=isPlayer(a)||isPlayer(b);for(const m of out)logMsg(m,mine?'war':'');if(mine)setTimeout(()=>toast(out.join(' / '),8000),350);}}catch(e){console.error(e);}return r;};}
// 인질: 몸값을 치르면 돌아온다 (컴퓨터 나라도 형편이 되면 치른다). 오래 안 치르면 등용하거나 처형한다
function hostagesOf(home,by){return G.officers.filter(o=>o.status==='captive'&&o.hostage&&o.hostage.home===home&&(!by||o.captor===by));}
function payHostage(id){const o=OFF(id),N=G.nations[G.player];if(!o||o.status!=='captive'||!o.hostage)return {ok:false,msg:'?'};const cap=capOf(G.player);
  if(usesAP(G.player)&&N.ap<(apOf('ransom')))return {ok:false,msg:'행동력이 부족합니다'};const e=at(cap.id,()=>{if(N.gold<o.hostage.cost)return lackMsg('gold');N.gold-=o.hostage.cost;return '';});if(e)return {ok:false,msg:e};if(usesAP(G.player))N.ap-=(apOf('ransom'));
  const by=o.captor,cost=o.hostage.cost;const bc=capOf(by);if(bc)bc.gold=(bc.gold||0)+cost;hostageFree(o);const msg=`💰 몸값 금전 ${fmt(cost)}을 치르고 ${wJo(o.name,'을','를')} ${by}에서 데려왔다.`;logMsg(msg,'big');return {ok:true,msg};}
function hostageFree(o){const home=o.hostage.home;o.status='active';o.captor=null;o.nation=home;const hc=capOf(home);o.location=hc?hc.id:o.location;o.loyalty=Math.max(65,o.loyalty);o.rank=ranksOf(home)[ranksOf(home).length-1].id;o.hostage=null;G.captives=G.captives.filter(x=>x!==o.id);}
if(typeof aiCaptives==='function'){const _ac=aiCaptives;aiCaptives=function(){const hs=G.officers.filter(o=>o.status==='captive'&&o.hostage);hs.forEach(o=>o.status='hostage');try{_ac.apply(this,arguments);}finally{hs.forEach(o=>{if(o.status==='hostage')o.status='captive';});}
  for(const o of hs){if(o.status!=='captive')continue;const h=o.hostage,Hm=G.nations[h.home],by=o.captor,age=G.turn-h.since;
    if(!Hm||!Hm.alive||!G.nations[by]||!G.nations[by].alive){o.hostage=null;continue;}
    if(!isPlayer(h.home)&&Math.random()<.25){const hc=capOf(h.home);if(hc&&(hc.gold||0)>=h.cost){hc.gold-=h.cost;const bc=capOf(by);if(bc)bc.gold=(bc.gold||0)+h.cost;if(isPlayer(by))logMsg(`💰 ${wJo(h.home,'이','가')} 인질 ${o.name}의 몸값 금전 ${fmt(h.cost)}을 보내와 풀어 주었다.`,'big');hostageFree(o);continue;}}
    if(isPlayer(by))continue;
    if(age>=6&&Math.random()<.15){if(labNoKill()||Math.random()<.5){o.hostage=null;captiveAct(o,'hire',by);if(isPlayer(h.home))logMsg(`⛓ 몸값을 받지 못한 ${wJo(by,'이','가')} 인질 ${wJo(o.name,'을','를')} 제 신하로 삼았다.`,'war');}
      else{o.hostage=null;for(const k of kinOf(o))if(k.status==='active')grudge(k,by,25);kill(o,`${by}에 인질로 잡혀 있다 처형되었다`,by);}}}};}
// 나라별 외교 창에 인질 목록과 몸값 단추
if(typeof nationDiplo==='function'){const _nd=nationDiplo;nationDiplo=function(n){_nd.apply(this,arguments);const hs=hostagesOf(G.player,n);if(!hs.length)return;const box=document.querySelector('#modal-box');if(!box)return;
  const d=document.createElement('div');d.className='cmd';d.innerHTML=`<h4>⛓ ${esc(n)}에 인질로 잡힌 우리 사람</h4>${hs.map(o=>`<div class="wd-m"><div><b>${esc(o.name)}</b> <small class="muted">${G.turn-o.hostage.since}달째 · 오래 두면 등용되거나 처형될 수 있음</small></div><button class="small primary" data-hs="${o.id}">💰 몸값 치르기 (금전 ${fmt(o.hostage.cost)})</button></div>`).join('')}`;
  const btns=box.querySelector('.modal-btns');box.insertBefore(d,btns||null);d.querySelectorAll('[data-hs]').forEach(b=>b.onclick=()=>{const res=payHostage(+b.dataset.hs);toast(res.msg,4000);refreshAll();nationDiplo(n);});};}
