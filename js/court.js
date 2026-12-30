/* ============================================================
   궁정의 사람들
   1) 후궁: 왕이 (혼인했더라도) 고을을 다지려고 태수나 그 땅 호족 집안에서 배우자를 맞는다.
      득: 그 고을 민심·치안, 그 집안의 충성.  실: 혼례 비용과 궁 살림, 왕비 집안·다른 태수의 시기,
      외척이 커지면 고을 재물을 빼돌리거나 서로 다투고, 어머니가 다른 왕자들을 둘러싼 외가 다툼이 생긴다.
   2) 인물 관계도: 친밀(bondOf)과 원한(feud). 사이가 좋으면 서로 돕고, 원수면 지원을 꺼리며 왕 앞에서 헐뜯는다.
   ============================================================ */
/* 행동마다 드는 행동력 (가벼운 일 1 · 보통 2 · 큰일 3) */
const AP_COST={talk:1,giftP:1,train:1,teach:1,wedCare:1,reconcile:1,promote:1,matchSeek:1,innMate:1,inviteInn:1,ransom:1,truce:1,trade:1,giftN:1,breakT:1,
  seekMate:2,consort:2,matchmake:2,inviteHome:2,ally:2,wed:2,wedRecall:2,vassal:2,
  assassinSelf:3,annex:3,rescue:2};
const apOf=k=>{const c=AP_COST[k]||1;if(c<=1||typeof G==='undefined'||!G||!G.nations||!G.nations[G.player])return c;return Math.min(c,Math.max(1,apMax(G.player)));};// 내 행동력 최대치를 넘지는 않는다 (신하는 최대치가 1~2일 수 있다)
const cJo=(w,a,b)=>{w=String(w==null?'':w);const c=w[w.length-(w.endsWith(')')&&w.length>2?2:1)]||'',ch=c.charCodeAt(0)-0xAC00,j=/\d/.test(c)?[21,8,0,16,0,0,1,8,8,0][+c]/* 숫자로 끝나면 읽는 소리대로: 백·삼·육… */:ch>=0&&ch<11172?ch%28:0;return w+(j&&!(j===8&&b==='로')?a:b);};
/* ---------- 원한 ---------- */
function feudOf(a,b){if(!a||!b||a===b)return 0;return (G.feuds&&G.feuds[bondKey(a.id,b.id)])||0;}
function addFeud(a,b,v){if(!a||!b||a===b)return;G.feuds=G.feuds||{};const k=bondKey(a.id,b.id);const x=clampN((G.feuds[k]||0)+v,0,100);if(x<=0)delete G.feuds[k];else G.feuds[k]=x;}
const relWord=(a,b)=>{const f=feudOf(a,b),d=bondOf(a,b);return isSworn(a,b)?'의형제':f>=50?'원수':f>=25?'사이 나쁨':d>=50?'막역함':d>=30?'가까움':'보통';};
// 지원 요청: 들어줄 사람과 나의 사이가 반영된다
if(typeof supplyOdds==='function'){const _so=supplyOdds;supplyOdds=function(srcId,dstId,g,f){const p=_so.apply(this,arguments);if(p<=.02)return p;const j=supplyJudge(R(srcId)),me=meOf();if(!j||!me||j.king)return p;
  return clampN(p+(bondOf(j,me)-20)/200-feudOf(j,me)/110,.02,.95);};}
/* ---------- 후궁 ---------- */
const consortsOf=k=>(k&&k.consorts)||[];
const consortCost=r=>Math.round((300+r.pop/200)/10)*10;
function consortPlan(rid,kind){const k=kingOf(G.player),r=R(rid);if(!k||!r||r.owner!==G.player)return null;const gv=r.governor&&OFF(r.governor);
  const others=G.regions.filter(q=>q.owner===G.player&&q.id!==rid&&q.governor&&OFF(q.governor)&&!OFF(q.governor).king&&!kinOf(k).includes(OFF(q.governor)));
  const queen=k.spouse;const qOff=queen&&queen.kind==='general'&&queen.from?OFF(queen.from):null;
  return {k,r,gv:kind==='gov'?gv:null,cost:consortCost(r),others,qOff,qNation:queen&&queen.kind==='royal'?queen.from:null,n:consortsOf(k).length};}
function consortTake(rid,kind){const P=consortPlan(rid,kind),N=G.nations[G.player];if(!P)return {ok:false,msg:'할 수 없습니다'};const {k,r}=P;
  if(!isKing())return {ok:false,msg:'왕만 할 수 있습니다'};if(usesAP(G.player)&&N.ap<(apOf('consort')))return {ok:false,msg:'행동력이 부족합니다'};
  if(consortsOf(k).some(c=>c.rid===rid&&c.land)||(k.spouse&&k.spouse.land&&k.spouse.rid===rid))return {ok:false,msg:'이 고을 집안과는 이미 혼인했습니다'};
  if(kind==='gov'&&(!P.gv||P.gv.king||kinOf(k).includes(P.gv)))return {ok:false,msg:'혼인할 태수 집안이 없습니다'};
  const cap=capOf(G.player);const err=at(cap.id,()=>{if(N.gold<P.cost)return lackMsg('gold');N.gold-=P.cost;return '';});if(err)return {ok:false,msg:err};
  if(usesAP(G.player))N.ap-=(apOf('consort'));
  const used=new Set(G.officers.map(o=>o.name));const lines=[];let inlaw=null,name;
  if(kind==='gov'){inlaw=P.gv;name=mateName(k,surOf(inlaw.name,inlaw.nation));linkKin(k,inlaw);inlaw.loyalty=Math.min(100,inlaw.loyalty+15);inlaw.inlaw=true;
    r.loyalty=Math.min(100,r.loyalty+6);r.order=Math.min(100,r.order+5);lines.push(`태수 ${cJo(inlaw.name,'이','가')} 왕의 인척이 되어 충성 +15`,`${r.displayName} 민심 +6·치안 +5`);}
  else{const sur=pickSur(r.owner==='중립'?'백제':G.player);name=mateName(k,sur);r.loyalty=Math.min(100,r.loyalty+12);r.order=Math.min(100,r.order+8);if(r.tribe)r.tribeAsm=(r.tribeAsm||0)+10;
    lines.push(`${r.displayName} 호족 ${name} 집안과 사돈이 되어 민심 +12·치안 +8`);
    if(Math.random()<.45){const role=Math.random()<.5?'장군':'책사';inlaw=newOfficer(G.player,{name:makeName(G.player,used),role,age:rint(20,40),loyalty:80,location:r.id});inlaw.merit=5;inlaw.health=85;inlaw.rank=ranksOf(G.player)[Math.floor(ranksOf(G.player).length*.6)].id;inlaw.inlaw=true;linkKin(k,inlaw);lines.push(`처가의 ${cJo(inlaw.name,'이','가')} 출사했다`);}}
  const wife=!k.spouse;if(wife)k.spouse={name,kind:kind==='gov'?'general':'noble',from:inlaw?inlaw.id:null,rid,land:true};else k.consorts=consortsOf(k).concat([{name,kind,rid,gid:inlaw?inlaw.id:null,turn:G.turn,land:true}]);
  // 불이익
  const bad=[];
  if(!wife&&P.qOff&&P.qOff.status==='active'){P.qOff.loyalty=Math.max(0,P.qOff.loyalty-10);if(inlaw)addFeud(P.qOff,inlaw,30);bad.push(`왕비 집안 ${cJo(P.qOff.name,'이','가')} 서운해한다 (충성 −10${inlaw?', 새 외척과 원수':''})`);}
  if(!wife&&P.qNation&&G.nations[P.qNation]&&G.nations[P.qNation].alive){const Q=G.nations[P.qNation];Q.relations[G.player]=clampN((Q.relations[G.player]||0)-10,-100,100);bad.push(`왕비의 나라 ${cJo(P.qNation,'이','가')} 불쾌해한다 (관계 −10)`);}
  let jealous=0;for(const q of P.others){const g=OFF(q.governor);if(!g||g===inlaw)continue;g.loyalty=Math.max(0,g.loyalty-2);jealous++;if(inlaw&&Math.random()<.3)addFeud(g,inlaw,15);}
  if(jealous)bad.push(`다른 태수 ${jealous}명이 시기한다 (충성 −2)`);
  if(consortsOf(k).length>=3)bad.push('외척이 많아져 궁 안이 시끄러워질 수 있다');
  const msg=`💍 ${cJo(k.name,'이','가')} ${r.displayName}의 ${name} 집안에서 ${wife?'배우자를':'첩을'} 맞았다. `+lines.join(' · ')+(bad.length?' — 그러나 '+bad.join(' · '):'')+'.';
  logMsg(msg,'big');return {ok:true,msg};}
// 왕의 아이: 후궁이 있으면 어머니가 다를 수 있다
if(typeof addChild==='function'){const _ac=addChild;addChild=function(p,born){const c=_ac.apply(this,arguments);if(p&&p.king&&consortsOf(p).length&&Math.random()<consortsOf(p).length/(consortsOf(p).length+1.5))c.mother=pick(consortsOf(p)).name;return c;};}
/* ---------- 달마다: 외척·원한·우정 ---------- */
function courtMonthly(){if(!G)return;G.feuds=G.feuds||{};
  // 원한은 천천히 옅어진다
  if(worldPass())for(const k in G.feuds){G.feuds[k]-=.4;if(G.feuds[k]<=0)delete G.feuds[k];}
  for(const n of turnNations()){const N=G.nations[n];if(!N||!N.alive||N.wander||n==='중립')continue;const mine=n===G.player,k=kingOf(n);
    const offs=G.officers.filter(o=>o.nation===n&&o.status==='active'&&!o.king);if(offs.length<2)continue;
    // 새 원한: 성미가 맞지 않는 두 사람 (이웃 고을 태수끼리, 같은 고을 사람끼리)
    if(Math.random()<.06){const a=pick(offs);const near=offs.filter(b=>b!==a&&(b.location===a.location||(b.location&&a.location&&neighborsOf(a.location).includes(b.location))));
      const b=near.length?pick(near):null;if(b&&!kinOf(a).includes(b)&&bondOf(a,b)<30){const v=rint(12,25)+Math.abs(ST(a,'war')-ST(b,'war'))/10;addFeud(a,b,v);
        if(mine&&feudOf(a,b)>=25)logMsg(`😠 ${cJo(a.name,'과','와')} ${b.name} 사이가 틀어졌다 (공을 두고 다툼).`);}}
    // 새 우정: 같은 고을·이웃에서 함께 일하다 마음이 맞는 두 사람
    if(Math.random()<.08){const a=pick(offs);const near=offs.filter(b=>b!==a&&(b.location===a.location||(b.location&&a.location&&neighborsOf(a.location).includes(b.location)))&&feudOf(a,b)<10);
      const b=near.length?pick(near):null;if(b){addBond(a,b,rint(8,16));if(mine&&bondOf(a,b)>=30&&Math.random()<.5)logMsg(`🍶 ${cJo(a.name,'과','와')} ${b.name}이 함께 일하며 가까워졌다.`);}}
    // 헐뜯기: 원수끼리 왕 앞에서
    for(const a of offs){if(Math.random()>.03)continue;const foes=offs.filter(b=>b!==a&&feudOf(a,b)>=40);if(!foes.length)continue;const b=pick(foes);
      const hit=ST(a,'int')>ST(b,'int')-10&&Math.random()<.6;if(hit){b.merit=Math.max(0,(b.merit||0)-2);b.loyalty=Math.max(0,b.loyalty-3);addFeud(a,b,5);
        if(mine)logMsg(`🗣 ${cJo(a.name,'이','가')} 왕 앞에서 원수 ${cJo(b.name,'을','를')} 헐뜯었다. ${b.name}의 공 −2, 억울해 충성 −3.`,'event');}
      else{a.merit=Math.max(0,(a.merit||0)-1);if(mine)logMsg(`🗣 ${cJo(a.name,'이','가')} ${cJo(b.name,'을','를')} 헐뜯었으나 왕이 믿지 않았다 (${a.name}의 공 −1).`);}}
    // 이웃 태수끼리: 사이가 좋으면 굶는 고을에 식량을 보내고, 원수면 외면한다
    for(const r of regionsOf(n)){const g=r.governor&&OFF(r.governor);if(!g||g.status!=='active'||g.king||g.id===G.me)continue;const need=(eatOf(r)+popFood(r))*2;if((r.food||0)>=need)continue;
      for(const id of neighborsOf(r.id)){const q=R(id);if(q.owner!==n)continue;const h=q.governor&&OFF(q.governor);if(!h||h.status!=='active'||h.king||h.id===G.me)continue;
        const spare=(q.food||0)-(foodUse(q.troops)+popFood(q))*4;
        if(bondOf(g,h)>=25&&feudOf(g,h)<10&&spare>300&&Math.random()<.35){const x=Math.round(Math.min(spare*.3,need-(r.food||0)+200)/10)*10;if(x<=0)continue;q.food-=x;r.food=(r.food||0)+x;addBond(g,h,2);
          if(mine)logMsg(`🤝 ${q.displayName}의 태수 ${cJo(h.name,'이','가')} 가까운 사이인 ${g.name}의 ${r.displayName}에 식량 ${fmt(x)}을 보냈다.`);break;}
        if(feudOf(g,h)>=40&&spare>300&&Math.random()<.15){g.loyalty=Math.max(0,g.loyalty-1);addFeud(g,h,3);if(mine)logMsg(`❄ ${q.displayName}의 태수 ${cJo(h.name,'은','는')} 원수 ${g.name}의 ${r.displayName}이 굶주려도 곡식을 풀지 않는다.`);break;}}}
    // 외척
    if(!k)continue;const cons=consortsOf(k);if(!cons.length)continue;
    if(mine){const cap=capOf(n);if(cap)at(cap.id,()=>{N.gold-=15*cons.length;});}// 궁 살림
    for(const c of cons){const o=c.gid&&OFF(c.gid);if(!o||o.status!=='active'||o.nation!==n)continue;const r=R(o.location);
      // 권세를 믿고 재물을 빼돌림
      if(r&&r.owner===n&&r.governor===o.id&&o.loyalty<65&&Math.random()<.04){const x=Math.round((r.gold||0)*.12);if(x>30){r.gold-=x;o.loyalty=Math.min(100,o.loyalty+2);addFeud(o,pick(offs),8);if(mine)logMsg(`💰 외척 ${cJo(o.name,'이','가')} 권세를 믿고 ${r.displayName} 창고에서 금전 ${fmt(x)}을 빼돌렸다.`,'war');}}}
    // 외가 다툼: 어머니가 다른 왕자들
    const kids=(k.children||[]).filter(c=>!c.joined&&!c.fem&&G.year-c.born>=12);const moms=new Set(kids.map(c=>c.mother||'왕비'));
    if(moms.size>=2&&Math.random()<.02){const ins=cons.map(c=>c.gid&&OFF(c.gid)).filter(o=>o&&o.status==='active'&&o.nation===n);for(const o of ins)o.loyalty=Math.max(0,o.loyalty-4);
      if(ins.length>=2)addFeud(ins[0],ins[1],20);const [x,y]=kids;if(mine)logMsg(`👑 왕자 ${cJo(x.name,'과','와')} ${y.name}의 외가가 다음 왕 자리를 두고 다툰다. 외척들의 충성이 흔들린다.`,'war');}
    // 시기: 왕비 집안
    const qOff=k.spouse&&k.spouse.kind==='general'&&k.spouse.from?OFF(k.spouse.from):null;if(qOff&&qOff.status==='active'&&qOff.nation===n)qOff.loyalty=Math.max(0,qOff.loyalty-.15*cons.length);}
  // 컴퓨터 왕도 민심이 나쁜 고을에서 후궁을 맞는다
  for(const n of turnNations()){if(n===G.player)continue;const N=G.nations[n];if(!N||!N.alive||N.wander||n==='중립')continue;const k=kingOf(n);if(!k||consortsOf(k).length>=4||Math.random()>.015)continue;
    const r=regionsOf(n).sort((a,b)=>a.loyalty-b.loyalty)[0];if(!r||r.loyalty>50||consortsOf(k).some(c=>c.rid===r.id))continue;r.loyalty=Math.min(100,r.loyalty+12);r.order=Math.min(100,r.order+8);k.consorts=consortsOf(k).concat([{name:mateName(k,pickSur(n)),kind:'gentry',rid:r.id,gid:null,turn:G.turn}]);}}
/* ---------- 창: 후궁 · 인물 관계도 ---------- */
// 후궁: 지도에서 고을을 고른 뒤 작은 창에서 집안을 고른다
function consortDialog(){if(!isKing())return toast('왕만 할 수 있습니다');const k=kingOf(G.player);const cons=consortsOf(k);
  const ids=regionsOf(G.player).filter(r=>!cons.some(c=>c.rid===r.id&&c.land)&&!(k.spouse&&k.spouse.land&&k.spouse.rid===r.id)).map(r=>r.id);if(!ids.length)return toast('혼인할 고을이 없습니다');
  closeModal();if(UI.screen!=='strategy')enterStrategy();
  UI.pickOnMap({title:`💍 ${k.spouse?'첩을 들일':'배우자를 맞을'} 고을 — 민심이 낮은 곳일수록 보람이 큽니다`,valid:ids,color:'#ff9ad0',onPick:id=>consortRegionDialog(id),onCancel:()=>familyDialog()});}
function consortRegionDialog(rid){const k=kingOf(G.player),r=R(rid),N=G.nations[G.player];const gv=r.governor&&OFF(r.governor);const okGov=gv&&!gv.king&&!kinOf(k).includes(gv);const cost=fmt(consortCost(r));
  modal(`<h2>💍 ${r.displayName}에서 ${k.spouse?'첩 들이기':'배우자 맞기'}</h2>
    <p class="small">민심 <b>${Math.round(r.loyalty)}</b> · 치안 <b>${Math.round(r.order)}</b> · 태수 ${gv?esc(gv.name)+(gv.king?' (왕)':kinOf(k).includes(gv)?' (이미 인척)':` (충성 ${Math.round(gv.loyalty)})`):'없음'} · 금전 ${cost} · 행동력 ${apOf('consort')} (남은 ${N.ap})</p>
    <div class="wd-list">
      ${okGov?`<div class="wd-m"><div><b>태수 ${esc(gv.name)}의 집안</b><br><small class="muted">태수 충성 +15 · 민심 +6 · 치안 +5</small></div><button class="primary small" data-ct="gov">맞기</button></div>`:''}
      <div class="wd-m"><div><b>이 고을 호족 집안</b><br><small class="muted">민심 +12 · 치안 +8 · 처가 사람이 출사할 수도</small></div><button class="primary small" data-ct="gentry">맞기</button></div></div>
    <p class="small muted">⚠ ${k.spouse?'본처 집안·다른 태수가 시기하고, 첩 한 명당 매달 금전 15가 듭니다. 외척이 커지면 재물을 빼돌리거나 왕자들의 외가가 다툽니다.':'다른 태수들이 조금 시기합니다.'}</p>
    <div class="modal-btns"><button id="cr-re">🗺 다른 고을</button><button onclick="familyDialog()">◀ 가문·혼인</button><button onclick="closeModal()">닫기</button></div>`,box=>{
    box.querySelector('#cr-re').onclick=consortDialog;
    box.querySelectorAll('[data-ct]').forEach(b=>b.onclick=()=>{const res=consortTake(rid,b.dataset.ct);toast(res.msg,5000);refreshAll();if(res.ok)modal(`<h2>💍 혼인</h2><div class="ev-res">${res.msg}</div><div class="modal-btns"><button onclick="consortDialog()">🗺 다른 고을</button><button onclick="familyDialog()">◀ 가문·혼인</button><button class="primary" onclick="closeModal()">닫기</button></div>`);});});}
function reconcile(aid,bid){const a=OFF(aid),b=OFF(bid),N=G.nations[G.player],k=kingOf(G.player);if(!a||!b)return {ok:false,msg:'?'};if(usesAP(G.player)&&N.ap<(apOf('reconcile')))return {ok:false,msg:'행동력이 부족합니다'};
  const cap=capOf(G.player);const e=at(cap.id,()=>{if(N.gold<100)return lackMsg('gold');N.gold-=100;return '';});if(e)return {ok:false,msg:e};if(usesAP(G.player))N.ap-=(apOf('reconcile'));
  const p=clampN(.35+((k?ST(k,'cha'):55)-55)/100+(ST(a,'cha')+ST(b,'cha')-110)/300-feudOf(a,b)/250,.1,.9);
  if(Math.random()<p){addFeud(a,b,-35);addBond(a,b,6);return {ok:true,msg:`술자리를 마련해 ${cJo(a.name,'과','와')} ${cJo(b.name,'을','를')} 화해시켰다 (원한 −35).`};}
  addFeud(a,b,-8);return {ok:false,msg:`${cJo(a.name,'과','와')} ${b.name}의 화해를 꾀했으나 서로 고개를 돌렸다 (원한 −8).`};}
function relOverviewDialog(){relSeed();const offs=officersOf(G.player).filter(o=>o.status==='active');const pairs=[],fr=[];
  for(let i=0;i<offs.length;i++)for(let j=i+1;j<offs.length;j++){const a=offs[i],b=offs[j],f=feudOf(a,b),d=bondOf(a,b);if(f>=20)pairs.push([a,b,f]);else if(d>=25&&!kinOf(a).includes(b))fr.push([a,b,d]);}
  relPairSort(pairs);relPairSort(fr);
  modal(`<h2>🫱 인물 관계도</h2>${relTabs('all')}<p class="small muted">친한 사이는 서로 돕고, 원수는 돕지 않고 헐뜯습니다. 원한은 시간이 지나면 옅어집니다. 이름을 오른쪽 클릭하면 상세정보가 열립니다.</p>
    <div class="det-cols"><div><h4>😠 원한 ${pairs.length}</h4><div class="wd-list">${pairs.map(([a,b,f])=>`<div class="wd-m"><div><b class="rc-name" data-op="${a.id}">${esc(a.name)}</b><small class="muted">(${a.age})</small> ↔ <b class="rc-name" data-op="${b.id}">${esc(b.name)}</b><small class="muted">(${b.age})</small> <small style="color:#ff9a8a">${f>=50?'원수':'사이 나쁨'} (${Math.round(f)})</small> ${compatTag(a,b)}${f>=70?' <small class="muted">— 칼부림이 날 수 있음</small>':''}</div><div class="line">${isKing()?`<button class="small" data-rc="${a.id}-${b.id}">🤝 화해시키기 (금전 100)</button>`:''}${(a.id===G.me||b.id===G.me)?(t=>`<button class="small danger" data-as="hire" data-t="${t.id}">🔪 자객 파견 ${killTag('hire')}</button><button class="small danger" data-as="self" data-t="${t.id}">🗡 직접 암살 ${killTag('self')}</button>`)(a.id===G.me?b:a):''}</div></div>`).join('')||'<p class="small muted">없습니다.</p>'}</div></div>
      <div><h4>🍶 가까운 사이 ${fr.length}</h4><div class="wd-list">${fr.slice(0,30).map(([a,b,d])=>`<div class="wd-m"><div><b class="rc-name" data-op="${a.id}">${esc(a.name)}</b><small class="muted">(${a.age})</small> ↔ <b class="rc-name" data-op="${b.id}">${esc(b.name)}</b><small class="muted">(${b.age})</small> <small style="color:#9fd68a">${d>=50?'막역함':d>=35?'가까움':'친한 편'} (${d})</small> ${compatTag(a,b)}</div></div>`).join('')||'<p class="small muted">없습니다.</p>'}</div></div></div>
    ${isKing()?`<h4>🔪 은밀히 없애기</h4><div class="line"><select id="as-k">${offs.filter(o=>!o.king).sort((x,y)=>x.loyalty-y.loyalty).map(o=>`<option value="${o.id}">${esc(o.name)} (충성 ${Math.round(o.loyalty)}${o.traitorTo?' · 딴마음?':''})</option>`).join('')}</select><button class="small danger" data-ask="hire">🔪 자객 파견 ${killTag('hire')}</button><button class="small danger" data-ask="self">🗡 직접 암살 ${killTag('self')}</button></div><p class="small muted">들키면 신하들이 왕을 두려워해 모두의 충성이 떨어집니다.</p>`:''}
    <div class="modal-btns"><button class="primary" onclick="closeModal()">닫기</button></div>`,box=>{
    box.querySelectorAll('[data-as]').forEach(b=>b.onclick=()=>{const t=OFF(+b.dataset.t);const p=assassinOdds(meOf(),t,b.dataset.as);ask('🔪 암살',`${personalEventArt(b.dataset.as==='self'?'personalDuel':'assassinationAttempt')}<p><b>${esc(t.name)}</b>을(를) ${b.dataset.as==='self'?'직접 찾아가 노립니다 (일기토로 겨룹니다). 행동력 '+apOf('assassinSelf')+' 소모':'자객을 파견해 노립니다. 금전 '+KILL_GOLD+' 소모'}. ${b.dataset.as==='self'?'':`성공할 듯 <b>${Math.round(p*100)}%</b>.`}</p><p class="small muted">들키면 공이 깎이고 관등이 떨어지며 왕의 신임을 잃습니다. 그 사람과 피붙이·의형제·친한 벗의 원한도 삽니다.</p>`,[{label:'그만두기',value:0},{label:'🔪 노린다',value:1,cls:'danger'}]).then(v=>{if(v)assassinTry(t.id,b.dataset.as);});});
    box.querySelectorAll('[data-ask]').forEach(b=>b.onclick=()=>{const t=OFF(+$('as-k').value);if(!t)return;const p=assassinOdds(meOf(),t,b.dataset.ask);ask('🔪 은밀히 없애기',`${personalEventArt(b.dataset.ask==='self'?'personalDuel':'assassinationAttempt')}<p><b>${esc(t.name)}</b>을(를) ${b.dataset.ask==='self'?'왕이 직접 처단합니다 (일기토). 행동력 '+apOf('assassinSelf')+' 소모':`자객을 파견해 노립니다. 금전 ${KILL_GOLD} 소모. 성공할 듯 <b>${Math.round(p*100)}%</b>`}.</p><p class="small muted">들키면 모든 신하의 충성이 떨어지고, 피붙이·의형제·친한 벗이 원한을 품습니다.</p>`,[{label:'그만두기',value:0},{label:'🔪 노린다',value:1,cls:'danger'}]).then(v=>{if(v)assassinTry(t.id,b.dataset.ask);});});
    box.querySelectorAll('[data-rc]').forEach(b=>b.onclick=()=>{const [x,y]=b.dataset.rc.split('-').map(Number);const res=reconcile(x,y);toast(res.msg,3500);logMsg(res.msg,'event');refreshAll();relationsDialog();});});}
/* ---------- 암살: 원수가 되면 자객을 보내거나 직접 칼을 든다 (플레이어도 할 수 있음) ---------- */
function assassinOdds(a,b,mode){const r=R(b.location),ord=r?(r.order-50)/400:0;
  return mode==='self'?clampN(.2+(ST(a,'war')-ST(b,'war'))/120-ord,.05,.75):clampN(.22+(ST(a,'int')-ST(b,'war'))/300-ord,.05,.6);}
// 결과를 적용한다. win: 성공 여부(미리 정했으면), 반환 {dead,hurt,caught,msg}
// 남의 손에 숨진 사람에게 누가 언제 어떻게 했는지 적어 둔다. 달이 바뀌면 bigevent.js가 이것을 보고 그림 창을 띄운다 (out: 드러났나)
function slainMark(a,b,out,k,kg){b.slain={t:G.turn,a:a?a.id:0,o:out?1:0,k,n:b.nation,kg:kg?1:0,r:b.location||0};if(a&&out&&kg)slainHeir(a,b);}
// 왕을 해친 이가 드러나면, 뒤를 이은 새 왕이 선왕의 원수로 새기고 두 나라는 원수가 된다
const feudFoe=(a,b)=>{addFeud(a,b,40);const k=bondKey(a.id,b.id);G.feuds[k]=Math.max(55,G.feuds[k]||0);};
function slainHeir(a,b){const n=b.nation,h=kingOf(n);if(!h||h===a||h===b||h.status!=='active'||!G.nations[n]||!G.nations[n].alive)return;feudFoe(a,h);
  if(a.nation!==n&&G.nations[a.nation]){const N=G.nations[n].relations,ty=treaty(n,a.nation);N[a.nation]=Math.min(-60,N[a.nation]||0);if(ty&&ty!==VASSAL){MS_Q=true;try{breakTreaty(a.nation,n);}finally{MS_Q=false;}}}
  logTo([n,a.nation],`😠 ${n}의 새 왕 ${cJo(h.name,'이','가')} 선왕 ${cJo(b.name,'을','를')} 해친 ${cJo(a.name,'을','를')} 원수로 새겼다.`,'war');}
function assassinResolve(a,b,mode,win,sure){if(win==null)win=Math.random()<assassinOdds(a,b,mode);const out={dead:false,hurt:false,caught:false},kg=!!b.king;
  // 누구 짓인지 드러났는가를 먼저 정한다: 드러나지 않으면 이름도 남지 않고 원한도 생기지 않는다
  out.caught=Math.random()<(win?(mode==='self'?.35:.25):(mode==='self'?.55:.5));const G0=out.caught?assassinKin(a,b):null;
  const by=mode==='self'?'직접 휘두른 칼':'보낸 자객',named=`${cJo(a.name,'이','가')} ${by}`,hid=mode==='self'?'정체 모를 이가 휘두른 칼':'누군가 보낸 자객',how=out.caught||a.id===G.me||mode==='self'&&b.id===G.me?named:hid;
  if(win){if(b.id!==G.me&&(sure||Math.random()<.6)){kill(b,`${out.caught?named:hid}에 쓰러졌다`,out.caught&&a.nation!==b.nation?a.nation:null);out.dead=b.status==='dead';if(out.dead)slainMark(a,b,out.caught,mode==='self'?'칼':'자객',kg);/* 신물이 막아 주면 살아남는다 */}else{b.injured=Math.max(b.injured||0,3);b.injSev=2;out.hurt=true;}}
  else{if(mode==='self'&&(sure||Math.random()<.6)){a.injured=Math.max(a.injured||0,sure?3:2);a.injSev=sure?2:1;}}
  let gr='';if(out.caught){assassinExposed(a,b,mode);gr=assassinGrief(a,b,out.dead,G0);}else if(mode==='self'&&!out.dead)addFeud(a,b,15);/* 칼을 맞댄 당사자는 얼굴을 보았다 */
  const who=b.id===G.me?'나':b.name;
  out.msg=`${how}이 ${who==='나'?'나를':cJo(b.name,'을','를')} 노렸다 — `+(out.dead?`${cJo(b.name,'이','가')} 목숨을 잃었다.`:out.hurt?`${who==='나'?'내가':cJo(b.name,'이','가')} 크게 다쳤다.`:'실패했다.')+(out.caught?` ${cJo(a.name,'이','가')} 꾸민 일이 드러났다!${gr}`:'');
  if(isPlayer(a.nation)||isPlayer(b.nation))logMsg('🔪 '+out.msg,out.dead||b.id===G.me?'war':'event');return out;}
// 드러났을 때 원한을 품을 사람: 피붙이·의형제 / 친한 벗(친밀 50부터)
function assassinKin(a,b){const ok=x=>x&&x!==a&&x!==b&&(x.status==='active'||x.status==='captive'),kin=[...new Set([...kinOf(b),...swornOf(b)])].filter(ok);return {kin,pal:G.officers.filter(x=>ok(x)&&!kin.includes(x)&&bondOf(b,x)>=50)};}
// 죽었으면 피붙이·의형제는 원수가 되고 벗도 원한을 품는다. 살아남았으면 당사자가 원수가 되고 피붙이가 앙심을 품는다
function assassinGrief(a,b,dead,K){const foe=x=>{addFeud(a,x,40);const k=bondKey(a.id,x.id);G.feuds[k]=Math.max(55,G.feuds[k]||0);},nm=L=>L.slice(0,4).map(x=>x.name+(x.nation!==b.nation?`(${x.nation})`:'')).join('·')+(L.length>4?` 등 ${L.length}명`:'');const {kin,pal}=K,P=dead?pal:[];
  if(dead){kin.forEach(foe);for(const x of P)addFeud(a,x,15+(bondOf(b,x)-50)*.4);}else{foe(b);for(const x of kin)addFeud(a,x,15);}
  const W=[dead?'':b.name,kin.length?'피붙이·의형제 '+nm(kin):'',P.length?'벗 '+nm(P):''].filter(Boolean);if(!W.length)return ' 원한을 품을 피붙이나 벗은 없었다.';
  const s=W.join(', ');logTo([a.nation,b.nation,...kin.map(x=>x.nation),...P.map(x=>x.nation)],`😠 ${cJo(s,'이','가')} ${a.name}에게 원한을 품었다.`,'war');return ` ${(dead?0:1)+kin.length+P.length}명이 원한을 품었다.`;}
// 처형: 명을 내린 왕을 피붙이·의형제가 원수로, 가까운 벗이 원한으로 새긴다. 왕을 처형하면 새 왕도 원수로 새긴다
function execGrief(o,by,f){const K=realNation(by)&&kingOf(by),kg=!!o.king,n=o.nation,KN=K&&K!==o?assassinKin(K,o):null,r=f();if(KN&&o.status==='dead'){if(KN.kin.length||KN.pal.length)assassinGrief(K,o,true,KN);if(kg&&n!==by&&kingOf(n)!==o)slainHeir(K,o);}return r;}
{const _ca=captiveAct;captiveAct=function(o,act,by){const a=arguments;return act==='kill'&&o&&o.status==='captive'?execGrief(o,by||G.player,()=>_ca.apply(this,a)):_ca.apply(this,a);};}
{const _k=kill;kill=function(o,why,by){const a=arguments;return by&&o&&/처형/.test(why||'')?execGrief(o,by,()=>_k.apply(this,a)):_k.apply(this,a);};}
// 드러나면: 같은 나라면 벌을 받고, 다른 나라면 나라 사이가 크게 나빠진다
function assassinExposed(a,b,mode){if(a.nation!==b.nation){const A=G.nations[a.nation],B=G.nations[b.nation];if(A&&B){B.relations[a.nation]=clampN((B.relations[a.nation]||0)-25,-100,100);}return;}
  if(a.king){for(const o of G.officers)if(o.nation===a.nation&&o.status==='active'&&!o.king)o.loyalty=Math.max(0,o.loyalty-5);return;}// 왕이 신하를 노렸다
  if(a.id===G.me){G.favor=Math.max(0,(G.favor==null?50:G.favor)-25);a.merit=Math.max(0,(a.merit||0)-10);a.rank=ranksOf(a.nation)[ranksOf(a.nation).length-1].id;return;}
  a.merit=0;a.loyalty=Math.max(0,a.loyalty-15);a.rank=ranksOf(a.nation)[ranksOf(a.nation).length-1].id;const r=R(a.location);if(r&&r.governor===a.id)r.governor=null;
  if(Math.random()<.5){a.status='ronin';if(r&&r.governor===a.id)r.governor=null;G.ronin.push({name:a.name,role:a.role,base:a.nation,location:a.location||pick(G.regions).id,stats:a.stats,age:a.age,sprite:a.sprite});if(isPlayer(a.nation))logMsg(`${cJo(a.name,'이','가')} 죄가 드러나자 달아나 재야로 숨었다.`,'war');}}
// 컴퓨터: 원수끼리 (나를 노리면 달 보고 뒤에 직접 겪는다)
function assassinMonthly(){for(const key in (G.feuds||{})){if(G.feuds[key]<70||Math.random()>.012)continue;const [x,y]=key.split('-').map(Number);let a=OFF(x),b=OFF(y);if(!a||!b||a.status!=='active'||b.status!=='active')continue;
  if(isMeAny(a.id)||(!isMeAny(b.id)&&Math.random()<.5&&a.loyalty>b.loyalty))[a,b]=[b,a];if(isMeAny(a.id))continue;// 내가 노리는 건 내가 고른다
  const mode=ST(a,'war')>=68&&Math.random()<.5?'self':'hire';
  if(isMeAny(b.id)){inSeatOfMe(b.id,()=>{G.pending=G.pending||[];if(!G.pending.some(e=>e.assassin))G.pending.push({kind:'match',assassin:true,a:a.id,mode});});continue;}
  assassinResolve(a,b,mode);}}
if(typeof matchDialog==='function'){const _md2=matchDialog;matchDialog=function(ev,next){if(!ev||!ev.assassin)return _md2.apply(this,arguments);assassinComeDialog(ev,next);};}
const PERSONAL_EVENT_ART={"assassinationAttempt": ["08_암살_시도.webp", "암살 시도"], "assassinationSuccess": ["09_암살_성공.webp", "암살 성공"], "assassinationFoiled": ["10_암살_저지.webp", "암살 저지"], "personalDuel": ["11_일기토.webp", "일기토"], "poisonAttempt": ["12_수상한_술잔.webp", "음독 시도"], "secretLetter": ["13_밀서_도착.webp", "밀서 도착"], "collusionExposed": ["14_내통_발각.webp", "내통 발각"]};
function personalEventArt(id){
  const image=PERSONAL_EVENT_ART[id];if(!image)return '';
  return `<img src="${encodeURI(ASSET+'17_이벤트/'+image[0])}" alt="${esc(image[1])}" width="1536" height="1024" style="display:block;width:100%;height:auto;max-height:min(38vh,300px);object-fit:cover;border-radius:7px;margin:8px 0 12px">`;
}
function assassinEventResult(result,next){
  refreshAll();
  if(!result?.msg){next&&next();return;}
  const key=result.dead?'assassinationSuccess':result.hurt?'assassinationAttempt':'assassinationFoiled';
  const title=result.dead?'암살 성공':result.hurt?'암살로 중상을 입었다':'암살 저지';
  return ask(title,personalEventArt(key)+`<p>${esc(result.msg)}</p>`,[{label:'확인',value:true,cls:'primary'}]).then(()=>{next&&next();});
}
function assassinComeDialog(ev,next){const a=OFF(ev.a),me=meOf();if(!a||!me||a.status!=='active'||me.status!=='active'){next&&next();return;}
  const self=ev.mode==='self';
  modal(`<h2>🔪 ${self?`원수 ${cJo(a.name,'이','가')} 직접 칼을 들고 찾아왔다!`:'한밤중에 자객이 들이닥쳤다!'}</h2>${personalEventArt(self?'personalDuel':'assassinationAttempt')}<p>${self?`${portraitHTML(a,48)} ${esc(a.name)}(무${ST(a,'war')})이(가) 앙심을 품고 홀로 찾아왔습니다.`:`누가 보냈는지는 아직 모릅니다. 짐작 가는 원수는 ${esc(a.name)}입니다.`}</p>
    <div class="modal-btns">${self?`<button class="primary" id="as-duel">⚔ 직접 맞선다 (일기토)</button>`:''}${gdDuty(me)?`<button class="primary" id="as-gd">🛡 호위무사 ${esc(gdDuty(me).name)}에게 맡긴다</button>`:''}<button class="${self||gdDuty(me)?'':'primary'}" id="as-auto">${self?'호위 병사에게 맡긴다':'맞서 싸운다'}</button><button id="as-run">몸을 피한다</button></div>`,box=>{
    const done=msg=>{toast(msg,4500);closeModal();refreshAll();next&&next();};
    const result=r=>{closeModal();return assassinEventResult(r,next);};
    const gb=box.querySelector('#as-gd');if(gb)gb.onclick=async()=>{closeModal();const x=await gdMeet(a,me,ev.mode);if(!x)return done('');if(x.msg)return result({msg:x.msg,hurt:!x.won});return beat(true);};const sd=box.querySelector('#as-duel');if(sd)sd.onclick=()=>{closeModal();return beat(false);};const beat=async byG=>{const res=byG?{won:true}:await soloDuel(R(me.location),me,{name:a.name,role:a.role,stats:{...a.stats,war:ST(a,'war')},sprite:a.sprite});
      const r=assassinResolve(a,me,'self',!res.won);if(!res.won)return result(r);if(!r.caught)assassinExposed(a,me,'self');
      const v=await ask('⚔ 원수를 쓰러뜨렸다',`${personalEventArt('assassinationFoiled')}<p>${esc(cJo(a.name,'이','가'))} 칼을 떨어뜨리고 무릎을 꿇었습니다.</p>`,[{label:'살려 보낸다 (원한 풀림)',value:0},{label:'목숨을 거둔다',value:1,cls:'danger'}]);
      if(v){const KN=assassinKin(me,a);kill(a,`${me.name}에게 칼을 겨누었다가 도리어 목숨을 잃었다`,a.nation!==me.nation?me.nation:null);return done(`${cJo(a.name,'을','를')} 베었다.${a.status==='dead'?assassinGrief(me,a,true,KN):''}`);}
      a.injured=Math.max(a.injured||0,2);a.injSev=1;addFeud(a,me,-60);addBond(a,me,10);done(`${cJo(a.name,'을','를')} 살려 보냈다. 원한이 크게 풀렸다.`);};
    box.querySelector('#as-auto').onclick=()=>{const p=self?assassinOdds(a,me,'self')*.8:clampN(.3+(55-ST(me,'war'))/200,.08,.55);return result(assassinResolve(a,me,ev.mode,Math.random()<p));};
    box.querySelector('#as-run').onclick=()=>{const p=self?.25:.2;const r=assassinResolve(a,me,ev.mode,Math.random()<p);return result({...r,msg:r.msg+(r.hurt?'':' 몸을 피해 무사했다.')});};});}
// 자객 파견은 금전만, 직접 암살은 행동력만 든다. 자객은 한 달에 한 번 (금전만으로 줄줄이 보내지 못하게)
const KILL_GOLD=300;
const killTag=m=>m==='self'?`(행동력 ${apOf('assassinSelf')})`:`(금전 ${KILL_GOLD})`;
// 플레이어가 원수를 노린다
async function assassinTry(tid,mode){const me=meOf(),t=OFF(tid),N=G.nations[G.player];if(!me||!t||t.status!=='active')return;if(mode==='self'&&usesAP(G.player)&&N.ap<apOf('assassinSelf'))return toast(`행동력이 부족합니다 (${apOf('assassinSelf')} 필요)`);
  if(mode==='hire'){if(me.hireT===G.turn)return toast('이달에는 이미 자객을 보냈습니다');const cap=capOf(G.player);const loc=me.location&&R(me.location).owner===G.player?me.location:cap&&cap.id;const e=at(loc,()=>{if(N.gold<KILL_GOLD)return lackMsg('gold');N.gold-=KILL_GOLD;return '';});if(e)return toast(e);me.hireT=G.turn;}
  if(mode==='self'&&(me.injured>0||me.travel||me.marching))return toast('지금은 직접 나설 수 없습니다');
  if(mode==='self'&&usesAP(G.player))N.ap-=apOf('assassinSelf');closeModal();
  if(mode==='self'){const gf=gdFoeOf(t);if(gf!==t)toast(`🛡 호위무사 ${cJo(gf.name,'이','가')} 앞을 막아섰다!`,3500);const res=await soloDuel(R(t.location)||R(me.location),me,(f=>({name:f.name,role:f.role,stats:{...f.stats,war:ST(f,'war')},sprite:f.sprite}))(gf));if(gf!==t&&res.won)wound(gf,true);GD_SKIP=1;let r;try{r=assassinResolve(me,t,'self',res.won&&(gf===t||Math.random()<.6),gf===t);}finally{GD_SKIP=0;}return assassinEventResult(r);}
  const r=assassinResolve(me,t,'hire');return assassinEventResult(r);}
/* ---------- 가문·혼인: 본처와 첩 · 짝 구하기 · 혼인 주선 ---------- */
// 배우자·첩의 나이: 처음 볼 때 정해 두고(주인보다 조금 어리게) 해마다 먹는다
function mateAge(s,owner){if(!s)return 0;if(!s.born){const base=owner&&owner.age?owner.age:30;s.born=G.year-Math.max(16,base-(s.kind==='royal'||s.kind==='match'?rint(0,6):rint(2,14)));}return G.year-s.born;}
const spWord=(s,owner)=>!s?'없음':`${esc(s.name)} <small class="muted">${mateAge(s,owner)}세</small> ${wifeTag(s,owner)}${s.kind==='royal'?` <small class="muted">(${esc(s.from)} 왕실)</small>`:s.from&&OFF(s.from)?` <small class="muted">(${esc(OFF(s.from).name)} 집안)</small>`:''}`;
const famOff=c=>c&&c.gid?OFF(c.gid):c&&c.from&&typeof c.from==='number'?OFF(c.from):null;
// 첩을 본처로 세운다: 새 본처 집안은 기뻐하고, 밀려난 쪽은 원한을 품는다
function promoteConsort(idx){const me=meOf(),N=G.nations[G.player];const cs=me&&me.consorts||[];const c=cs[idx];if(!c)return {ok:false,msg:'?'};if(usesAP(G.player)&&N.ap<(apOf('promote')))return {ok:false,msg:'행동력이 부족합니다'};if(usesAP(G.player))N.ap-=(apOf('promote'));
  const old=me.spouse,nf=famOff(c),of=old&&old.kind!=='royal'&&old.from?OFF(old.from):null;const lines=[],bad=[];
  me.spouse={...c,kind:c.off?'match':c.kind==='gentry'?'noble':'general',from:c.gid||null,jeal:0};cs.splice(idx,1);
  if(old)cs.push({...old,from:old.off?old.from:null,kind:'demoted',rid:null,gid:of?of.id:null,nation:old.kind==='royal'?old.from:null,turn:G.turn});me.consorts=cs;me.heirMother=c.name;
  if(nf&&nf.status==='active'){nf.loyalty=Math.min(100,nf.loyalty+12);addBond(me,nf,10);lines.push(`${c.name}의 집안 ${cJo(nf.name,'이','가')} 크게 기뻐한다 (충성 +12)`);}
  if(of&&of.status==='active'){of.loyalty=Math.max(0,of.loyalty-15);addBond(me,of,-12);if(nf)addFeud(of,nf,40);bad.push(`밀려난 ${old.name}의 집안 ${cJo(of.name,'이','가')} 원한을 품었다 (충성 −15${nf?`, ${nf.name}와 원수`:''})`);}
  if(old&&old.kind==='royal'&&G.nations[old.from]&&G.nations[old.from].alive){const Q=G.nations[old.from];Q.relations[G.player]=clampN((Q.relations[G.player]||0)-20,-100,100);bad.push(`${cJo(old.from,'이','가')} 왕실의 딸을 밀어낸 일에 크게 노했다 (관계 −20)`);}
  for(const x of cs){const o=famOff(x);if(o&&o!==of&&o.status==='active')o.loyalty=Math.max(0,o.loyalty-3);}
  const msg=`💠 ${cJo(me.name,'이','가')} ${cJo(c.name,'을','를')} 본처로 세웠다${old?` (${cJo(old.name,'은','는')} 첩의 자리로)`:''}. 앞으로 ${c.name}의 자식이 맏이 대접을 받는다. `+lines.concat(bad).join(' · ');logMsg(msg,'big');return {ok:true,msg};}
// 짝(첩)을 구한다
function seekPlan(){const me=meOf();if(!me||me.status!=='active')return [];const r=R(me.location);if(!r)return [];const opts=[];
  const cost=Math.round((150+r.pop/300)/10)*10;
  opts.push({k:'gentry',label:`${r.displayName} 호족 집안`,desc:`예물 금전 ${fmt(cost)}. ${r.owner===G.player?'이 고을 민심 +6. ':''}처가 사람이 함께할 수 있습니다.`,gold:cost,p:clampN(.5+(ST(me,'cha')-60)/100+(me.fame||0)/300,.15,.9)});
  const co=G.officers.filter(o=>o.nation===G.player&&o.status==='active'&&o.location===me.location&&o.id!==me.id&&!o.king&&!kinOf(me).includes(o)).sort((a,b)=>bondOf(me,b)-bondOf(me,a))[0];
  if(co)opts.push({k:'off',label:`함께 일하는 ${co.name}의 집안`,desc:`예물 금전 ${fmt(Math.round(cost*.6))}. ${cJo(co.name,'과','와')} 인척이 되어 충성·친밀이 오르지만, 지금 배우자 집안과 사이가 틀어질 수 있습니다.`,gold:Math.round(cost*.6),off:co.id,p:clampN(.45+bondOf(me,co)/120+(ST(me,'cha')-60)/120-feudOf(me,co)/60,.1,.9)});

  return opts;}
// 먼저 seekMeet으로 만날 사람을 정하고(행동력·금전), 보고 마음에 들면 seekWed로 혼인한다
function seekMeet(k){const me=meOf(),N=G.nations[G.player];const o=k==='common'?{k,label:'주막에서 만난 이',gold:50,p:1}:seekPlan().find(x=>x.k===k);if(!o)return {ok:false,msg:'?'};if(usesAP(G.player)&&N.ap<(apOf(k==='common'?'innMate':'seekMate')))return {ok:false,msg:'행동력이 부족합니다'};
  const loc=me.location&&R(me.location).owner===G.player?me.location:(capOf(G.player)||{}).id;const e=loc?at(loc,()=>{if(N.gold<o.gold)return lackMsg('gold');N.gold-=o.gold;return '';}):'창고가 없습니다';if(e)return {ok:false,msg:e};if(usesAP(G.player))N.ap-=(apOf(k==='common'?'innMate':'seekMate'));
  if(Math.random()>=o.p)return {ok:false,msg:`${o.label}에 혼담을 넣었으나 거절당했다. (예물은 돌아오지 않았다)`};
  const r=R(me.location),x=k==='off'?OFF(o.off):null,name=mateName(me,x?surOf(x.name,x.nation):pickSur(k==='gentry'&&r.owner==='중립'?'백제':G.player)),w={name,born:G.year-clampN((me.age||30)-rint(-2,12),17,me.age>=50?45:38)};
  w.persona=wifePersona(w,me);return {ok:true,offer:{k,o,w,loc,rid:r.id}};}
function seekWed(f){const {k,o,w}=f,me=meOf(),r=R(f.rid),used=new Set(G.officers.map(x=>x.name)),name=w.name;let gid=null;const lines=[],bad=[];
  if(k==='gentry'){if(r.owner===G.player)r.loyalty=Math.min(100,r.loyalty+6);if(Math.random()<.35&&me.nation===G.player){const role=Math.random()<.5?'장군':'책사';const x=newOfficer(G.player,{name:makeName(G.player,used),role,age:rint(20,40),loyalty:80,location:r.id});x.health=85;x.rank=ranksOf(G.player)[ranksOf(G.player).length-1].id;linkKin(me,x);gid=x.id;lines.push(`처가의 ${cJo(x.name,'이','가')} 함께하게 되었다`);}}
  else if(k==='off'){const x=OFF(o.off);linkKin(me,x);x.loyalty=Math.min(100,x.loyalty+10);addBond(me,x,15);gid=x.id;lines.push(`${cJo(x.name,'과','와')} 인척이 되었다 (충성 +10)`);}
  else{me.fame=Math.max(0,(me.fame||0)-2);lines.push('소문이 나 명성 −2');}
  if(!me.spouse){me.spouse={...w,kind:k==='off'?'general':'local',from:gid};}
  else{me.consorts=(me.consorts||[]).concat([{...w,kind:k==='gentry'?'gentry':k==='off'?'gov':'common',rid:r.id,gid,turn:G.turn}]);
    const sf=me.spouse.from&&typeof me.spouse.from==='number'?OFF(me.spouse.from):null;if(sf&&sf.status==='active'){sf.loyalty=Math.max(0,sf.loyalty-6);addBond(me,sf,-8);if(gid&&OFF(gid))addFeud(sf,OFF(gid),20);bad.push(`본처 집안 ${cJo(sf.name,'이','가')} 언짢아한다 (충성 −6)`);}
    if(me.spouse.kind==='royal'&&G.nations[me.spouse.from]){const Q=G.nations[me.spouse.from];Q.relations[G.player]=clampN((Q.relations[G.player]||0)-6,-100,100);bad.push(`본처의 나라 ${cJo(me.spouse.from,'이','가')} 언짢아한다 (관계 −6)`);}
    me.spouse.jeal=(me.spouse.jeal||0)+15;}
  const msg=`💗 ${cJo(me.name,'이','가')} ${cJo(name,'을','를')} ${me.consorts&&me.consorts.some(c=>c.name===name)?'첩으로':'배우자로'} 맞았다. `+lines.concat(bad).join(' · ');logMsg(msg,'big');return {ok:true,msg};}
// 만난 사람을 보여 주고 청혼할지 묻는다
async function seekAsk(k){const res=seekMeet(k);if(!res.ok){toast(res.msg,4500);actSfx('fail');refreshAll();return false;}
  const f=res.offer,{o,w}=f,me=meOf(),P=PERSONA[w.persona],inn=k==='common',first=!me.spouse,F=!isF(me);refreshAll();
  const pic=portraitHTML({name:w.name,fem:F,age:mateAge(w,me),nation:me.nation,sprite:me.sprite,role:'짝',wife:F,queen:!!me.king&&first&&F,consort:!!me.king&&!first&&F},120);
  const v=await ask(inn?'🍶 술자리에서 만난 사람':'💍 혼담 상대',`<div class="mt-meet">${pic}<div><h3>${esc(w.name)}</h3><p>${mateAge(w,me)}세 · ${esc(o.label)}</p>${P?`<p><b style="color:#ffe9a8">${P.n}</b> — ${esc(P.d)}</p>`:''}<p class="small muted">${first?'받아들이면 배우자로 맞습니다.':`받아들이면 ${cJo(subWord(me),'으로','로')} 들입니다. ${esc(me.spouse.name)}의 시기가 쌓입니다.`}${inn?' 소문이 나 명성이 2 깎입니다.':' 거절하면 예물은 돌려받습니다.'}</p></div></div><p><b>${esc(w.name)}</b>에게 청혼할까요?</p>`,[{label:'거절한다',value:0},{label:'💗 청혼한다',value:1,cls:'primary'}]);
  if(!v){if(!inn)at(f.loc,()=>{G.nations[G.player].gold+=o.gold;});toast(inn?`${cJo(w.name,'과','와')} 술잔만 나누고 헤어졌다.`:`${cJo(w.name,'과','와')}의 혼담을 물렸다. 예물은 돌려받았다.`,3500);refreshAll();return false;}
  const d=seekWed(f);toast(d.msg,4500);actSfx('banquet');refreshAll();return true;}
// 혼인 주선: 인재끼리, 또는 인재와 명문가
function matchmakeOdds(a,b){const me=meOf();if(!b)return clampN(.65+(ST(me,'cha')-55)/150,.2,.92);return clampN(.4+bondOf(a,b)/150-feudOf(a,b)/70+(ST(me,'cha')-55)/150+(Math.abs(a.age-b.age)<10?.08:-.05),.05,.92);}
function matchmake(aid,bid){const me=meOf(),N=G.nations[G.player],a=OFF(aid),b=bid?OFF(bid):null;if(!a||a.spouse||(b&&(b.spouse||b===a||isF(a)===isF(b)||kinOf(a).includes(b))))return {ok:false,msg:'혼인할 수 없는 사람입니다'};
  if(usesAP(G.player)&&N.ap<(apOf('matchmake')))return {ok:false,msg:'행동력이 부족합니다'};const cost=b?100:200;const loc=me.location&&R(me.location).owner===G.player?me.location:(capOf(G.player)||{}).id;
  const e=at(loc,()=>{if(N.gold<cost)return lackMsg('gold');N.gold-=cost;return '';});if(e)return {ok:false,msg:e};if(usesAP(G.player))N.ap-=(apOf('matchmake'));
  const p=matchmakeOdds(a,b);
  if(Math.random()<p){if(b){a.spouse={name:b.name,kind:'match',from:b.id};b.spouse={name:a.name,kind:'match',from:a.id};linkKin(a,b);a.loyalty=Math.min(100,a.loyalty+5);b.loyalty=Math.min(100,b.loyalty+5);addBond(me,a,8);addBond(me,b,8);addBond(a,b,20);
      const msg=`💞 ${cJo(me.name,'이','가')} ${cJo(a.name,'과','와')} ${b.name}의 혼인을 주선했다. 두 사람이 인척이 되고 충성 +5, 주선한 ${cJo(me.name,'과','와')} 가까워졌다.`;logMsg(msg,'event');return {ok:true,msg};}
    a.spouse={name:mateName(a,pickSur(G.player)),kind:'noble'};a.loyalty=Math.min(100,a.loyalty+8);addBond(me,a,10);const msg=`💞 ${cJo(me.name,'이','가')} ${cJo(a.name,'을','를')} 명문가와 이어 주었다. ${a.name}의 충성 +8.`;logMsg(msg,'event');return {ok:true,msg};}
  a.loyalty=Math.max(0,a.loyalty-2);addBond(me,a,-3);let extra='';if(b){b.loyalty=Math.max(0,b.loyalty-2);addBond(me,b,-3);if(Math.random()<.5){addFeud(a,b,10);extra=' 억지 혼담에 두 사람 사이가 서먹해졌다.';}}
  return {ok:false,msg:`혼담이 깨졌다.${extra} (충성 −2)`};}
function familyDialog(){const me=meOf();if(!me)return;const cs=me.consorts||[];const single=G.officers.filter(o=>o.nation===G.player&&o.status==='active'&&!o.king&&!o.spouse&&o.id!==me.id&&o.age>=16&&o.age<=50).sort((a,b)=>a.name.localeCompare(b.name,'ko'));
  const U=UI.mm||(UI.mm={a:null,b:''});if(!single.some(o=>o.id===U.a))U.a=single[0]?single[0].id:null;
  const A=U.a&&OFF(U.a),B=U.b&&U.a&&OFF(+U.b)&&isF(OFF(+U.b))!==isF(OFF(U.a))?OFF(+U.b):null;
  modal(`<h2>💞 가문·혼인</h2>
    <h4>${esc(me.name)}의 배우자</h4><div class="wd-list">
      <div class="wd-m"><div>${uic('famWife')}<span class="tag gold">본처</span> ${spWord(me.spouse,me)}${me.spouse&&me.spouse.jeal>=30?' <small style="color:#ff9a8a">— 첩들을 몹시 시기함</small>':''}</div></div>
      ${cs.map((c,i)=>{const o=famOff(c);return `<div class="wd-m"><div>${uic('famConsort')}<span class="tag">첩</span> <b>${esc(c.name)}</b> ${wifeTag(c,me)} ${compatTag(me,c)} <small class="muted">${mateAge(c,me)}세 · ${(wifePersona(me.spouse,me),g=>g>0?'본처와 잘 지냄 · ':g<0?'본처와 안 맞음 · ':'')(compat(me.spouse,c))}${c.kind==='demoted'?'밀려난 본처':c.rid?R(c.rid).displayName+' 집안':''}${o?` · 집안 ${esc(o.name)} (충성 ${Math.round(o.loyalty)}, ${relWord(me,o)})`:''}</small></div><button class="small" data-pr="${i}">💠 본처로 세우기</button></div>`;}).join('')}
    </div>${cs.length?`<p class="small muted">첩을 본처로 세우면 그 집안은 기뻐하고, 밀려난 집안은 원한을 품습니다.</p>`:''}
    <h4>${uic('famWed')} ${me.spouse?'첩 구하기':'혼인'} <small class="muted">(행동력 ${apOf(isKing()&&me.king?'consort':'seekMate')})</small></h4><div class="wd-m"><div class="small muted">${isKing()&&me.king?'태수·호족 집안과 혼인하면 그 고을 민심·치안이 오릅니다.':'지금 머무는 고을에서 혼처를 찾습니다.'}${me.spouse?' 첩을 들이면 본처가 시기합니다.':''} 주막의 「인연」에서도 만날 수 있습니다.</div>${isKing()&&me.king?'<button class="small primary" onclick="consortDialog()">🗺 지도에서 고르기</button>':`<button class="small primary" onclick="mateDialog()">📍 ${me.location?R(me.location).displayName:''}에서 찾기</button>`}</div>
    <h4>💞 혼인 주선 <small class="muted">— 인재끼리 맺어 주기 (행동력 ${apOf('matchmake')})</small></h4>
    ${single.length?`<div class="line"><select id="mm-a">${single.map(o=>`<option value="${o.id}"${o.id===U.a?' selected':''}>${esc(o.name)} (${isF(o)?'여자':'남자'}, ${o.age}세)</option>`).join('')}</select> ↔ <select id="mm-b"><option value="">명문가 집안 (금전 200)</option>${single.filter(o=>o.id!==U.a&&A&&isF(o)!==isF(A)&&!kinOf(A).includes(o)).map(o=>`<option value="${o.id}"${String(o.id)===U.b?' selected':''}>${esc(o.name)} (${o.age}세${A?', '+relWord(A,o):''})</option>`).join('')}</select>
      <button class="primary small" id="mm-go">💞 주선하기${B?' (금전 100)':''}</button></div><p class="small muted">될 듯 ${A?Math.round(matchmakeOdds(A,B)*100):0}% · 이루어지면 두 사람이 인척이 되어 충성이 오르고 주선한 나와 가까워집니다. 사이가 나쁜 사람끼리 맺으려 하면 잘 안 되고, 깨지면 서먹해집니다.</p>`:'<p class="small muted">짝이 없는 인재가 없습니다.</p>'}
    <div class="modal-btns"><button onclick="relationsDialog()">🫱 인물 관계도</button><button class="primary" onclick="closeModal()">닫기</button></div>`,box=>{
    const done=res=>{toast(res.msg,4500);refreshAll();familyDialog();};
    box.querySelectorAll('[data-pr]').forEach(b=>b.onclick=()=>done(promoteConsort(+b.dataset.pr)));
    const ma=box.querySelector('#mm-a');if(ma){ma.onchange=()=>{U.a=+ma.value;U.b='';familyDialog();};box.querySelector('#mm-b').onchange=e=>{U.b=e.target.value;familyDialog();};box.querySelector('#mm-go').onclick=()=>done(matchmake(U.a,U.b?+U.b:null));}});}
// 본처의 시기: 첩이 많으면 두 집안이 다툰다
function jealousyMonthly(){const me=meOf();if(!me||!me.spouse||!(me.consorts||[]).length)return;const s=me.spouse;s.jeal=Math.max(0,(s.jeal||0)-.5);
  if((s.jeal||0)>=30&&Math.random()<.03){const sf=s.from&&typeof s.from==='number'?OFF(s.from):null;const c=pick(me.consorts),cf=famOff(c);if(sf&&cf&&sf!==cf)addFeud(sf,cf,15);if(sf)sf.loyalty=Math.max(0,sf.loyalty-3);
    logMsg(`💢 본처 ${cJo(s.name,'이','가')} 첩 ${cJo(c.name,'을','를')} 몹시 시기해 집안이 시끄럽다.${sf&&cf?` ${cJo(sf.name,'과','와')} ${cf.name} 집안 사이가 틀어졌다.`:''}`,'event');}}

/* ---------- 관계도: 한 사람의 피붙이·인척·가까운 사람·원수 ---------- */
// 처음 판에도 사이가 있게: 나라마다 원한 몇 쌍, 가까운 사이 몇 쌍을 뿌려 둔다 (한 번만)
function relSeed(){if(!G||G.relSeeded)return;G.relSeeded=true;G.feuds=G.feuds||{};
  for(const n of NATION_IDS){const N=G.nations[n];if(!N||!N.alive||n==='중립')continue;const offs=G.officers.filter(o=>o.nation===n&&o.status==='active'&&!o.king);if(offs.length<3)continue;
    for(let i=0;i<Math.min(4,Math.floor(offs.length/4)+1);i++){const a=pick(offs),b=pick(offs);if(a!==b&&!kinOf(a).includes(b))addFeud(a,b,rint(20,55));}
    for(let i=0;i<Math.min(6,Math.floor(offs.length/3)+1);i++){const a=pick(offs),b=pick(offs);if(a!==b&&feudOf(a,b)<5)addBond(a,b,rint(15,35));}}}
// 정렬 기준: 사이 깊은 순(친구=친밀·원수=원한) · 친밀도순 · 나이 많은/적은 순 · 이름순
const REL_SORTS={rel:'사이 깊은 순',bond:'친밀도순',old:'나이 많은 순',young:'나이 적은 순',name:'이름순'};
function relSortBy(list,o,def){const k=UI.relSort||'rel';const f=k==='bond'?(a,b)=>bondOf(o,b)-bondOf(o,a):k==='old'?(a,b)=>b.age-a.age:k==='young'?(a,b)=>a.age-b.age:k==='name'?(a,b)=>a.name.localeCompare(b.name,'ko'):def;return f?list.slice().sort(f):list;}
function relPairSort(ps){const k=UI.relSort||'rel';const f=k==='bond'?(x,y)=>bondOf(y[0],y[1])-bondOf(x[0],x[1]):k==='old'?(x,y)=>Math.max(y[0].age,y[1].age)-Math.max(x[0].age,x[1].age):k==='young'?(x,y)=>Math.min(x[0].age,x[1].age)-Math.min(y[0].age,y[1].age):k==='name'?(x,y)=>x[0].name.localeCompare(y[0].name,'ko'):(x,y)=>y[2]-x[2];return ps.sort(f);}
const relSortSel=()=>`<label class="small rel-sort">정렬 <select onchange="UI.relSort=this.value;relationsDialog()">${Object.entries(REL_SORTS).map(([k,v])=>`<option value="${k}"${(UI.relSort||'rel')===k?' selected':''}>${v}</option>`).join('')}</select></label>`;
const relTabs=k=>`<div class="sp-tabs rel-tabs"><button class="${k==='all'?'on':''}" onclick="UI.relTab='all';relationsDialog()">${uic('relAll')} 우리 나라 전체</button><button class="${k==='one'?'on':''}" onclick="UI.relTab='one';relationsDialog()">${uic('relMap')} 한 사람의 관계도</button>${relSortSel()}</div>`;
function relationsDialog(focus){relSeed();if(focus!=null){UI.relTab='one';UI.relFocus=focus;}if(UI.relTab!=='one')return relOverviewDialog();
  const ours0=G.officers.filter(o=>o.nation===G.player&&o.status==='active');const meX=meOf();const ours=[...ours0.filter(x=>x.id===G.me),...relSortBy(ours0.filter(x=>x.id!==G.me),meX||ours0[0],(a,b)=>(b.king?1:0)-(a.king?1:0)||a.name.localeCompare(b.name,'ko'))];
  let o=OFF(UI.relFocus);if(!o||o.status==='dead')o=ours[0];if(!o)return relOverviewDialog();UI.relFocus=o.id;
  const all=G.officers.filter(x=>x!==o&&x.status==='active');const kin=kinOf(o);
  const tagN=x=>x.nation!==o.nation?` <small class="muted">(${esc(x.nation)})</small>`:'';
  const pr=(x,right)=>`<div class="wd-m rel-row"><div>${portraitHTML(x,26)} <a href="#" data-rf="${x.id}"><b>${esc(x.name)}</b></a>${x.king?' <span class="tag gold">왕</span>':''}${x.id===G.me?' <span class="tag gold">나</span>':''}${tagN(x)} <small class="muted">${x.role} · ${x.age}세</small> ${personaTag(x)} ${compatTag(o,x)}</div><div class="line">${right}</div></div>`;
  const fam=[];if(o.spouse)fam.push(`<div class="wd-m"><div><span class="tag gold">배우자</span> ${spWord(o.spouse,o)}</div></div>`);
  for(const c of o.consorts||[])fam.push(`<div class="wd-m"><div><span class="tag">첩</span> <b>${esc(c.name)}</b> <small class="muted">${mateAge(c,o)}세</small>${famOff(c)?` <small class="muted">집안 ${esc(famOff(c).name)}</small>`:''}</div></div>`);
  const kids=(o.children||[]).filter(c=>!c.id);if(kids.length)fam.push(`<div class="wd-m"><div><span class="tag">자식</span> ${kids.map(c=>`${esc(c.name)} ${G.year-c.born}세${c.mother?` <small class="muted">(어머니 ${esc(c.mother)})</small>`:''}`).join(' · ')}</div></div>`);
  const kinRows=relSortBy(kin.filter(x=>x.status==='active'),o,(a,b)=>bondOf(o,b)-bondOf(o,a)).map(x=>pr(x,`<small>피붙이·인척 · 친밀 <b>${bondOf(o,x)}</b>${feudOf(o,x)?` · <span style="color:#ff9a8a">원한 ${Math.round(feudOf(o,x))}</span>`:''}</small>`));
  const friends=all.filter(x=>!kin.includes(x)&&bondOf(o,x)>=(x.nation===o.nation?25:15)&&feudOf(o,x)<20).sort((a,b)=>bondOf(o,b)-bondOf(o,a)).slice(0,20);const friendsS=relSortBy(friends,o,null);
  const foes=relSortBy(all.filter(x=>feudOf(o,x)>=10),o,(a,b)=>feudOf(o,b)-feudOf(o,a));
  const me=meOf(),gr=Object.entries(o.grudge||{}).filter(([n,v])=>v>=5);
  modal(`<h2>🫱 인물 관계도</h2>${relTabs('one')}
    <div class="line">누구의 관계도? <select id="rel-f">${ours.map(x=>`<option value="${x.id}"${x===o?' selected':''}>${esc(x.name)}${x.id===G.me?' (나)':x.king?' (왕)':''}</option>`).join('')}</select>
      ${personaTag(o)} <small class="muted">${esc(o.role)} · ${o.age}세 · 충성 ${Math.round(o.loyalty)} · 민심도 ${Math.round(pubOf(o))} · ${o.location&&R(o.location)?esc(R(o.location).displayName):'—'}${me&&me!==o?` · 나와 ${relWord(me,o)} (친밀 ${bondOf(me,o)}${feudOf(me,o)?', 원한 '+Math.round(feudOf(me,o)):''})`:''}</small></div>
    <div class="det-cols"><div>
      <h4>👪 가족·인척</h4><div class="wd-list">${fam.join('')+kinRows.join('')||'<p class="small muted">없습니다.</p>'}</div>
      <h4>🍶 가까운 사람 ${friends.length}</h4><div class="wd-list">${friendsS.map(x=>pr(x,`<small style="color:#9fd68a">${relWord(o,x)} (${bondOf(o,x)})</small>`)).join('')||'<p class="small muted">아직 없습니다.</p>'}</div></div>
      <div><h4>😠 원한 ${foes.length}</h4><div class="wd-list">${foes.map(x=>pr(x,`<small style="color:#ff9a8a">${feudOf(o,x)>=50?'원수':'사이 나쁨'} (${Math.round(feudOf(o,x))})</small>${isKing()&&x.nation===G.player&&o.nation===G.player?`<button class="small" data-rc="${o.id}-${x.id}">🤝 화해시키기</button>`:''}${o.id===G.me?`<button class="small danger" data-as="hire" data-t="${x.id}">🔪 자객 파견 ${killTag('hire')}</button><button class="small danger" data-as="self" data-t="${x.id}">🗡 직접 암살 ${killTag('self')}</button>`:''}`)).join('')||'<p class="small muted">없습니다.</p>'}</div>
      ${gr.length?`<h4>🔥 나라에 품은 원한</h4><p class="small">${gr.map(([n,v])=>`${esc(n)} ${Math.round(v)}`).join(' · ')}</p>`:''}</div></div>
    <p class="small muted">${PERSONA[personaOf(o)].n} 성격은 ${personaMates(personaOf(o)).g.join('·')} 성격과 잘 통하고, ${personaMates(personaOf(o)).b.join('·')} 성격과 안 맞습니다. 이름을 누르면 그 사람의 관계도로 넘어갑니다.</p>
    <div class="modal-btns"><button onclick="officerDetail(${o.id})">👤 자세히 보기</button><button class="primary" onclick="closeModal()">닫기</button></div>`,box=>{
    box.querySelector('#rel-f').onchange=e=>{UI.relFocus=+e.target.value;relationsDialog();};
    box.querySelectorAll('[data-rf]').forEach(a=>a.onclick=e=>{e.preventDefault();const x=OFF(+a.dataset.rf);if(x&&x.nation===G.player){UI.relFocus=x.id;relationsDialog();}else officerDetail(+a.dataset.rf);});
    box.querySelectorAll('[data-rc]').forEach(b=>b.onclick=()=>{const [x,y]=b.dataset.rc.split('-').map(Number);const res=reconcile(x,y);toast(res.msg,3500);logMsg(res.msg,'event');refreshAll();relationsDialog();});
    box.querySelectorAll('[data-as]').forEach(b=>b.onclick=()=>{const t=OFF(+b.dataset.t);const p=assassinOdds(meOf(),t,b.dataset.as);ask('🔪 암살',`${personalEventArt(b.dataset.as==='self'?'personalDuel':'assassinationAttempt')}<p><b>${esc(t.name)}</b>을(를) ${b.dataset.as==='self'?'직접 찾아가 노립니다 (일기토로 겨룹니다). 행동력 '+apOf('assassinSelf')+' 소모':`자객을 파견해 노립니다. 금전 ${KILL_GOLD} 소모. 성공할 듯 <b>${Math.round(p*100)}%</b>`}.</p><p class="small muted">들키면 공이 깎이고 관등이 떨어지며 왕의 신임을 잃습니다. 그 사람과 피붙이·의형제·친한 벗의 원한도 삽니다.</p>`,[{label:'그만두기',value:0},{label:'🔪 노린다',value:1,cls:'danger'}]).then(v=>{if(v)assassinTry(t.id,b.dataset.as);});});});}

// 주막에서: 그 고을에 머물 때 술자리에서 인연을 만난다 (한 달에 한 번)
function innMateHTML(r){const me=meOf();if(!me||me.status!=='active'||me.location!==r.id||me.age<16)return '';const used=false;
  return `<div class="cmd"><h4>🍶 술자리 인연<span class="small">${me.spouse?'첩으로 들이기':'배우자 맞기'} · 행동력 ${apOf('innMate')} · 금전 50</span></h4><p class="small">주막에서 마음이 통하는 이를 만나 ${me.spouse?'첩으로 들입니다. 집안 다툼은 없지만 본처가 시기하고':'짝으로 맞습니다. 집안의 힘은 없고'}, 소문이 나서 명성이 조금(−2) 깎입니다.</p>
    <button ${used?'disabled':''} onclick="innMate()">${used?'이번 달은 이미 술자리를 가졌습니다':'술자리에 끼어 본다'}</button></div>`;}
function innMate(){const me=meOf();if(!me)return;
  if(Math.random()<.35){const N=G.nations[G.player];if(usesAP(G.player)&&N.ap<(apOf('innMate')))return toast('행동력이 부족합니다');if(usesAP(G.player))N.ap-=(apOf('innMate'));me.innMeet=G.turn;toast('술잔만 기울이다 돌아왔다. 마음이 통하는 이는 없었다.',3500);refreshAll();return;}
  me.innMeet=G.turn;seekAsk('common');}

// 왕이 아닌 내 인물: 지금 고을에서 혼처(첩) 찾기
function mateDialog(){const me=meOf();if(!me)return;const r=R(me.location);const opts=seekPlan();
  modal(`<h2>💍 ${r?r.displayName:''}에서 ${me.spouse?'첩 들이기':'배우자 맞기'}</h2><div class="wd-list">${opts.map(o=>`<div class="wd-m"><div><b>${esc(o.label)}</b><br><small class="muted">금전 ${fmt(o.gold)} · 될 듯 ${Math.round(o.p*100)}%</small></div><button class="primary small" data-sk="${o.k}">💍 혼담 넣기</button></div>`).join('')}
    ${me.spouse?'':`<div class="wd-m"><div><b>중매쟁이에게 맡기기</b><br><small class="muted">혼담 한두 곳을 받아 봅니다</small></div><button class="primary small" id="fm-match">알아보기</button></div>`}</div>
    ${me.spouse?'<p class="small muted">⚠ 본처 집안이 언짢아하고 본처의 시기가 쌓입니다.</p>':''}
    <div class="modal-btns"><button onclick="familyDialog()">◀ 가문·혼인</button><button onclick="closeModal()">닫기</button></div>`,box=>{
    box.querySelectorAll('[data-sk]').forEach(b=>b.onclick=()=>{seekAsk(b.dataset.sk).then(()=>familyDialog());});
    const fm=box.querySelector('#fm-match');if(fm)fm.onclick=()=>{const N=G.nations[G.player];if(usesAP(G.player)&&N.ap<(apOf('matchSeek')))return toast('행동력이 부족합니다');if(usesAP(G.player))N.ap-=(apOf('matchSeek'));matchDialog(matchEvent(me),()=>{});};});}
/* ---------- 초대하기: 주막(술자리) · 내 집(관사)으로 인재를 불러 친밀을 쌓는다 ---------- */
const INVITE={inn:{name:'주막 술자리',icon:'🍶',per:20,base:4,reach:0,max:5,desc:'이 고을 인물과 술자리를 열어 친밀도를 높입니다. 이 고을의 무소속 인재도 부를 수 있습니다. 아직 못 찾은 사람은 술자리에서 이름을 알게 되고, 친밀이 높을수록 등용이 쉬워집니다. 원한 관계인 인물끼리는 다툼이 발생할 수 있습니다.'},
  home:{name:'사저 초청',icon:'🏠',per:45,base:7,reach:2,max:6,desc:'인물을 초청하여 친밀도를 높입니다. 거리에 따라 이동 시간이 소요되며, 원한 관계인 인물끼리는 다툼이 발생할 수 있습니다.'}};
const invName=kind=>kind==='home'&&meOf()&&meOf().king?'궁중 초청':INVITE[kind].name;
const invDist=(me,o)=>o.location===me.location?0:Math.min(9,hopsBetween(me.location,o.location));
// 부를 사람: 우리 인물은 번호, 재야 인물은 −rid
const invOff=id=>{if(id>=0)return OFF(id);const p=roninById(-id);return p?ronGuest(p):null;},invBond=(me,o)=>o.ron?o.ron.bond||0:bondOf(me,o);
function inviteCands(kind){const me=meOf(),K=INVITE[kind];if(!me||!me.location)return [];
  return [...(kind==='inn'?innRonin(me.location).map(ronGuest):[]),...G.officers.filter(o=>o.nation===me.nation&&o.status==='active'&&o.id!==me.id&&o.location&&(o.location===me.location||(K.reach&&invDist(me,o)<=K.reach)))].sort((a,b)=>!!b.ron-!!a.ron||invDist(me,a)-invDist(me,b)||invBond(me,b)-invBond(me,a));}
function inviteOdds(me,o,kind){if(o.ron)return clampN((o.anon?.42:.55)+invBond(me,o)/150+(ST(me,'cha')-60)/150+(me.fame||0)/400+(me.king?.1:0),.1,.95);let p=.6+bondOf(me,o)/150-feudOf(me,o)/70+(ST(me,'cha')-60)/150+((me.fame||0)/400);if(me.king)p+=.3;p-=invDist(me,o)*.08;if(kind==='home')p+=.05;return clampN(p,.05,.97);}
const oddsWord=p=>'참석 가능성 '+(p>=.85?'매우 높음':p>=.6?'높음':p>=.35?'보통':'낮음');
function inviteBusy(o){if(o.ron)return friendDone('r',o.ron.rid)?'이달에 이미 만남':null;return o.marching?'출정 중':o.travel?'길 위':o.busy?'일이 바쁨':(o.injured>0)?'다쳐서 누워 있음':null;}
const partyOf=(me,kind)=>(G.parties||[]).find(p=>p.host===me.id&&p.kind===kind);
function inviteDo(kind,ids){const me=meOf(),K=INVITE[kind],N=G.nations[G.player];if(!me)return {ok:false,msg:'?'};const key='inv_'+kind;
  if(partyOf(me,kind))return {ok:false,msg:'먼저 부른 손님들을 기다리는 중입니다'};if(!ids.length)return {ok:false,msg:'부를 사람을 고르세요'};
  if(ids.length>K.max)return {ok:false,msg:`한 번에 ${K.max}명까지 부를 수 있습니다`};
  const apc=apOf(kind==='home'?'inviteHome':'inviteInn');if(usesAP(G.player)&&N.ap<apc)return {ok:false,msg:'행동력이 부족합니다'};const cost=K.per*(ids.length+1);
  const loc=R(me.location)&&R(me.location).owner===G.player?me.location:(capOf(G.player)||{}).id;const e=loc?at(loc,()=>{if(N.gold<cost)return lackMsg('gold');N.gold-=cost;return '';}):'창고가 없습니다';if(e)return {ok:false,msg:e};
  if(usesAP(G.player))N.ap-=apc;me[key]=G.turn;
  const d=Math.max(0,...ids.map(id=>{const o=invOff(id);return o?invDist(me,o):0;}));
  if(d>0){G.parties=G.parties||[];G.parties.push({host:me.id,kind,ids,due:G.turn+d,loc:me.location});const far=ids.map(OFF).filter(o=>o&&invDist(me,o)===d).map(o=>o.name);
    const msg=`${K.icon} ${cJo(me.name,'이','가')} 손님들을 불렀다. 먼 고을 손님(${far.join('·')})이 오는 데 ${d}달 걸려, 잔치는 ${d===1?'이달 말':d+'달 뒤'}에 열린다.`;logMsg(msg,'event');return {ok:true,msg};}
  return inviteResolve(me,kind,ids);}
// 잔치를 실제로 연다 (손님이 다 모이면)
function inviteResolve(me,kind,ids){const K=INVITE[kind];const came=[],no=[],rons=[];
  for(const id of ids){const o=invOff(id);if(!o||o.status!=='active'||(o.ron?o.location!==me.location:o.nation!==me.nation)){if(o)no.push(`${o.name}(올 수 없게 됨)`);continue;}const b=inviteBusy(o);if(b&&!(b==='일이 바쁨')){no.push(`${o.name}(${b})`);continue;}
    if(Math.random()<inviteOdds(me,o,kind))(o.ron?rons:came).push(o);else no.push(`${o.name}(${feudOf(me,o)>=25?'원한이 있어 거절':'핑계를 대고 거절'})`);}
  const lines=[];
  for(const o of came){if(o.location!==me.location)o.guest={loc:me.location,until:G.turn,host:me.id};const g=Math.round(K.base+ST(me,'cha')/25+rint(0,3));addBond(me,o,g);if(feudOf(me,o)>0)addFeud(me,o,-12);if(me.king)o.loyalty=Math.min(100,o.loyalty+2);}
  const known=[];for(const o of rons)if(o.anon){markFound(o.ron,me.location);o.name=o.ron.name;o.anon=false;known.push(`${o.name}(${o.role})`);}
  // 부르지 않았어도 주막에 있던 재야 인물이 끼어들 때가 있다
  if(kind==='inn'&&came.length+rons.length&&Math.random()<.35){const rn=innRonin(me.location).find(x=>!x.found&&!ids.includes(-x.rid));if(rn){markFound(rn,me.location);rons.push(ronGuest(rn));known.push(`${rn.name}(${rn.role}, 옆자리에서 합석)`);}}
  const rg=rons.map(o=>`${o.name} +${roninBond(o.ron,K.base*1.4+ST(me,'cha')/25+rint(0,3))}`);
  let fight=null;for(let i=0;i<came.length;i++)for(let j=i+1;j<came.length;j++){const a=came[i],b=came[j];if(feudOf(a,b)>=25){if(!fight)fight=[a,b];addFeud(a,b,8);addBond(me,a,-3);addBond(me,b,-3);}else addBond(a,b,rint(2,5));}
  if(came.length)lines.push(`${cJo(came.map(o=>o.name).join('·'),'이','가')} 와서 즐겁게 어울렸다 (나와의 친밀 ↑${came.length>1?', 손님끼리도 가까워짐':''})`);if(came.some(o=>o.guest&&o.guest.until===G.turn))lines.push('먼 고을 손님은 이달 동안 머물러, 교류·수련·가르침을 함께할 수 있다');if(rg.length)lines.push(`무소속 인재와 잔을 나누었다 (친밀 ${rg.join(', ')})`);if(known.length)lines.push(`🎋 재야 인물을 새로 알게 되었다: ${known.join(', ')} — 이제 「등용」할 수 있다`);if(!came.length&&!rons.length)lines.push('아무도 오지 않았다');
  if(fight)lines.push(`그런데 원수 사이인 ${cJo(fight[0].name,'과','와')} ${fight[1].name}이 마주쳐 자리가 험악해졌다`);

  if(no.length)lines.push('불참: '+no.join(', '));
  const msg=`${K.icon} ${cJo(me.name,'이','가')} ${kind==='home'?(me.king?'궁에 연회 자리':'집에 손님 자리'):'주막 술자리'}를 마련했다 — `+lines.join('. ')+'.';logMsg(msg,'event');return {ok:came.length+rons.length>0,msg};}
function partiesMonthly(){if(!G.parties||!G.parties.length)return;const left=[];for(const p of G.parties){if(G.turn<p.due){left.push(p);continue;}const h=OFF(p.host);if(h&&h.status==='active')inviteResolve(h,p.kind,p.ids);}G.parties=left;}
// 고른 사람만 카드에 보이고, 「＋ 추가」를 누르면 목록 창이 열린다 (초대 · 모반 동지)
const pickChip=(o,info,rm)=>`<span class="pk-chip">${portraitHTML(o,26)}<span><b>${esc(o.name)}</b> ${o.anon?'':personaTag(o)}<br><small class="muted">${info}</small></span><button class="pk-x" title="빼기" onclick="${rm}">✕</button></span>`;
// 고른 목록은 이달 · 이 인물 동안만 기억한다
function pickSel(key){const t=`${G.me}|${G.turn}|${G.player}`;if(!UI.pkSel||UI.pkSel.t!==t)UI.pkSel={t};return UI.pkSel[key]||(UI.pkSel[key]=new Set());}
async function pickBack(place,cmd){const me=meOf();if(!me)return;closeModal();await UI.openRegion(me.location);if(cmd)UI.openCmd={[place]:cmd};UI.openPlace(place);}
// 지도에서 고을을 누르면 그곳에 있는 사람들 가운데 고른다. people = [인물], open(고을, 돌아가기)
function pickByMap(title,people,open){const place=UI.place||'home',cmd=UI.openCmd&&UI.openCmd[place],back=()=>pickBack(place,cmd),by=new Map();for(const o of people)by.set(o.location,(by.get(o.location)||0)+1);if(!by.size)return toast('고를 수 있는 사람이 없습니다');
  const cp=$('cmd-pop');if(cp)cp.remove();UI.pickOnMap({title,valid:[...by.keys()],color:'#ff8a5a',onCancel:back,onPick:id=>open(id,back)});}
function pickDrop(key,id){pickSel(key).delete(id);renderPlace();}
const INV_SORTS={near:'가까운 순',region:'지역별',bond:'친밀 높은 순',odds:'참석 가능성 순',name:'이름순'};
const townSort=(a,b)=>R(a.location).displayName.localeCompare(R(b.location).displayName,'ko')||a.location-b.location;
const invOut=o=>{const b=inviteBusy(o);return b&&b!=='일이 바쁨';};// 지금은 부를 수 없는 사람
const invInfo=(me,o,kind)=>{const d=invDist(me,o),p=inviteOdds(me,o,kind);if(o.ron)return `<b class="ev-town">무소속 ${esc(o.role)}</b> · ${o.anon?'<span style="color:#ffd36b">와서 어울리면 누구인지 알게 됨</span>':bondTag(invBond(me,o))} · ${oddsWord(p)} (${Math.round(p*100)}%)`;return `<b class="ev-town">${esc(R(o.location).displayName)}</b> · ${d?`<span style="color:#ffd36b">이동 ${d}개월</span>`:'같은 고을'} · ${relWord(me,o)} · ${oddsWord(p)} (${Math.round(p*100)}%)`;};
function inviteHTML(kind){const me=meOf(),K=INVITE[kind];if(!me||me.status!=='active')return '';const all=inviteCands(kind),c=all.filter(o=>!invOut(o)),wait=partyOf(me,kind),sel=pickSel(kind);for(const id of [...sel])if(!c.some(o=>o.id===id))sel.delete(id);
  const on=c.filter(o=>sel.has(o.id)),far=Math.max(0,...on.map(o=>invDist(me,o))),ap=apOf(kind==='home'?'inviteHome':'inviteInn');
  return `<div class="cmd"><h4>${K.icon} ${invName(kind)}<span class="small">1인당 금전 ${K.per} · 행동력 ${ap} · 최대 ${K.max}명</span></h4><p class="small muted">${K.desc}</p>
    ${wait?`<p class="small">🕯 손님들을 기다리는 중 — 잔치는 ${wait.due-G.turn<=1?'이달 말':(wait.due-G.turn)+'달 뒤'}에 열립니다 (${wait.ids.map(id=>OFF(id)?OFF(id).name:'').join('·')}).</p>`:c.length?`<div class="pk-list">${on.map(o=>pickChip(o,invInfo(me,o,kind),`pickDrop('${kind}',${o.id})`)).join('')}<button class="pk-add" onclick="invitePick('${kind}')">＋ 손님 추가</button></div>
    <div class="line"><button class="primary" onclick="inviteGo('${kind}')" ${on.length?'':'disabled'}>${K.icon} 초청</button><span class="small muted">${on.length?`${on.length}/${K.max}명 · 금전 ${fmt(K.per*(on.length+1))}${far?` · ${far===1?'이달 말':far+'달 뒤'}에 열림`:' · 바로 열림'}`:`초청 가능 인물 ${c.length}명`}</span>${kind==='home'?'':'<button onclick="relationsDialog(meOf().id)">🫱 인물 관계도</button>'}</div>`:'<p class="small muted">부를 사람이 없습니다.</p>'}</div>`;}
// 지도에서 고르기: 손님 추가 창을 닫지 않고 지도 오른쪽에 붙여 둔다. 고을을 누르면 목록이 그 고을 사람들 자리로 옮겨 가고, 체크는 목록에서 한다
const invDockOff=()=>{const d=$('inv-dock');if(d)d.remove();};
function inviteMap(kind){const place=UI.place||'home',cmd=UI.openCmd&&UI.openCmd[place],back=()=>pickBack(place,cmd),by=new Map();
  for(const o of inviteCands(kind).filter(o=>!invOut(o)))by.set(o.location,[...(by.get(o.location)||[]),o]);if(!by.size)return toast('부를 사람이 없습니다');
  UI.pickOnMap({title:'손님이 있는 고을',stay:true,valid:[...by.keys()],color:'#ff8a5a',onCancel:async()=>{await back();invitePick(kind);},onPick:id=>{const f=$('inv-dock');if(f&&f._town)f._town(id);},
    badge:id=>{const sel=pickSel(kind);return (by.get(id)||[]).filter(o=>sel.has(o.id)).length;}});
  if(!UI.mapPick)return;$('pick-banner').querySelector('span').innerHTML='🗺 고을을 누르면 그곳 사람들을 보여 줍니다';$('pick-cancel').textContent='지도 닫기 (Esc)';
  invDockOff();const d=document.createElement('aside');d.id='inv-dock';d.className='side';document.querySelector('.strat-body').appendChild(d);invitePick(kind,{dock:d,back});}
function invitePick(kind,D){const me=meOf(),K=INVITE[kind],sel=new Set(pickSel(kind)),all=inviteCands(kind),out=all.filter(invOut).length,dock=D&&D.dock;let town=null;
  const done=()=>{if(!dock){closeModal();renderPlace();return;}if(UI.mapPick){UI.mapPick.onCancel=null;UI.cancelPick();}return D.back();};
  const mount=(html,bind)=>{if(!dock)return modal(html,bind);dock.innerHTML=html;bind(dock);};
  // 지도에서 누른 고을 사람들에 표시하고 그 자리로 목록을 옮긴다
  const focus=()=>{const list=dock&&dock.querySelector('.ev-pick');if(!list)return;let first=null;for(const l of list.querySelectorAll('.ev-p')){const on=+l.dataset.town===town;l.classList.toggle('here',on);if(on&&!first)first=l;}if(first)list.scrollTop+=first.getBoundingClientRect().top-list.getBoundingClientRect().top-4;};
  const draw=()=>{const k=UI.invSort||(dock?'region':'near'),c=all.filter(o=>!invOut(o)).sort((a,b)=>k==='name'?a.name.localeCompare(b.name,'ko'):k==='region'?invDist(me,a)-invDist(me,b)||townSort(a,b)||invBond(me,b)-invBond(me,a):k==='bond'?invBond(me,b)-invBond(me,a):k==='odds'?inviteOdds(me,b,kind)-inviteOdds(me,a,kind):!!b.ron-!!a.ron||invDist(me,a)-invDist(me,b)||invBond(me,b)-invBond(me,a));for(const id of [...sel])if(!c.some(o=>o.id===id))sel.delete(id);
    mount(`<div class="modal-head"><h2>${K.icon} 손님 추가</h2><button id="pk-no">닫기</button></div><div class="line" style="gap:8px;align-items:center;flex-wrap:wrap"><label class="small rel-sort">정렬 <select id="pk-sort">${Object.entries(INV_SORTS).map(([v,l])=>`<option value="${v}"${v===k?' selected':''}>${l}</option>`).join('')}</select></label><span class="small muted">누르거나 끌어서 고릅니다${out?` · 지금 올 수 없는 ${out}명은 뺐습니다 (출정·이동·부상·이달에 만남)`:''}</span>${K.reach?`<button class="small" id="pk-map" style="margin-left:auto">🗺 ${dock?'지도 닫기':'지도에서 고르기'}</button>`:''}</div>
      <div class="ev-pick" data-max="${K.max}" data-all="${K.max}">${c.map(o=>`<label class="ev-p${town===o.location?' here':''}" data-town="${o.location}"><input type="checkbox" data-inv="${kind}" value="${o.id}"${sel.has(o.id)?' checked':''}> ${portraitHTML(o,26)} <span><b>${esc(o.name)}</b> ${o.anon?'':personaTag(o)}<br><small class="muted">${invInfo(me,o,kind)}</small></span></label>`).join('')}</div>
      <div class="modal-btns"><span class="small muted" id="inv-n-${kind}" style="margin-right:auto;align-self:center">${sel.size}/${K.max}명</span><button class="primary" id="pk-ok">추가하기</button></div>`,box=>{
      const read=()=>{box.querySelectorAll('input[data-inv]').forEach(x=>x.checked?sel.add(+x.value):sel.delete(+x.value));};
      const upd=()=>{read();if(dock)UI.pkSel[kind]=new Set(sel);};upd();box.querySelector('.ev-pick').addEventListener('change',upd);
      box.querySelector('#pk-sort').onchange=e=>{read();UI.invSort=e.target.value;draw();};box.querySelector('#pk-no').onclick=done;
      const mp=box.querySelector('#pk-map');if(mp)mp.onclick=()=>{read();UI.pkSel[kind]=new Set(sel);if(dock)UI.cancelPick();else inviteMap(kind);};if(town!=null)focus();
      box.querySelector('#pk-ok').onclick=()=>{read();UI.pkSel[kind]=new Set(sel);done();};});};
  if(dock)dock._town=id=>{town=id;focus();sfx('click');};
  draw();}
{const _cp=UI.cancelPick;UI.cancelPick=()=>{invDockOff();return _cp();};}
// 고른 사람이 있는 고을에 「✔ 수」를 띄운다
{const _mr=mapRender;mapRender=function(dt){_mr(dt);try{const o=UI.mapPick;if(!o||!o.badge||!MV.V)return;const ctx=MV.ctx,V=MV.V,q=1/V.s;ctx.setTransform(V.s,0,0,V.s,-V.x0*V.s,-V.y0*V.s);
  for(const id of o.valid){const n=o.badge(id),P=MAP_DEF.regions[id-1];if(!n||!P)continue;const x=P.x+24*q,y=P.y-26*q;ctx.fillStyle='#1d5a2c';ctx.strokeStyle='#9dffb0';ctx.lineWidth=2*q;roundRect(ctx,x-18*q,y-11*q,36*q,22*q,8*q);ctx.fill();ctx.stroke();
    ctx.fillStyle='#fff';ctx.font=`bold ${13*q}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('✔ '+n,x,y+q);}}catch(e){}};}
function inviteGo(kind){const N=G.nations[G.player],ap0=N.ap,res=inviteDo(kind,[...pickSel(kind)]);if(res.ok||N.ap<ap0)pickSel(kind).clear();/* 금전·행동력이 모자라 못 불렀으면 고른 사람은 남겨 둔다 */toast(res.msg,6000);refreshAll();renderPlace();}
// 목록 순서: 왼쪽 줄을 위에서 아래로 다 채우고 오른쪽 줄로 이어진다 (세로로 끌면 정렬 순서대로 골라진다)
function pickCols(box){if(!box||box.classList.contains('wd-col'))return;const n=box.querySelectorAll(':scope > .ev-p').length,w=box.clientWidth;if(!n||!w)return;const cols=Math.max(1,Math.min(n,Math.floor((w+10)/265)));box.style.gridTemplateColumns=`repeat(${cols},minmax(0,1fr))`;box.style.gridTemplateRows=`repeat(${Math.ceil(n/cols)},auto)`;box.style.gridAutoFlow='column';}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;if(n.classList.contains('ev-pick'))pickCols(n);else if(n.querySelectorAll)n.querySelectorAll('.ev-pick').forEach(pickCols);}}).observe(document.documentElement,{childList:true,subtree:true});
addEventListener('resize',()=>document.querySelectorAll('.ev-pick').forEach(pickCols));
// 고른 사람 수를 고쳐 쓴다 (끌어서 고르기는 dragcheck.js)
(function(){const count=box=>{if(!box)return;const inp=box.querySelector('input[data-inv]');if(!inp)return;if(inp.dataset.inv==='plot'){plotCountUpd();return;}const el=document.getElementById('inv-n-'+inp.dataset.inv);if(el)el.textContent=`${box.querySelectorAll('input:checked').length+(+box.dataset.base||0)}/${box.dataset.all||box.dataset.max}명`;};
  document.addEventListener('change',e=>{const b=e.target&&e.target.closest&&e.target.closest('.ev-pick');if(b)count(b);});})();
/* ============================================================
   포로: 갇힌 고을 · 왕/태수의 처분(석방·처형·몸값 요구) · 잠입 구출(직접/명령)
   ============================================================ */
const capWhere=o=>{const r=o&&R(o.location);return r?r.displayName:'?';};
// 사로잡히면 붙잡은 나라의 고을에 가둔다 (그 자리가 그 나라 땅이 아니면 가까운 그 나라 고을, 없으면 도읍)
if(typeof capture==='function'){const _cp=capture;capture=function(o,by){_cp.apply(this,arguments);try{const r=R(o.location);if(!r||r.owner!==by){const rs=regionsOf(by);let best=null,bd=99;
  for(const q of rs){const d=r&&typeof hopsBetween==='function'?hopsBetween(r.id,q.id):0;if(d<bd){bd=d;best=q;}}o.location=(best||capOf(by)||{}).id||o.location;}}catch(e){}};}
// 내가 처분할 수 있나: 왕이거나, 그 포로가 갇힌 고을을 내가 맡고 있으면
function capMine(o){if(!o||o.captor!==G.player)return false;if(isKing())return true;return !!(o.location&&isRuler(o.location));}
/* 처분은 두 자리에서만 한다: ① 내가 참여한 전투가 끝난 바로 그때 ② 포로가 갇힌 고을에 내가 직접 가 있을 때
   내가 참여한 전투의 포로(capFight)는 왕이 아니어도 내가 바로 정한다. 그 밖에는 왕에게 건의 */
let CAP_FIGHT=false;
{const _ab=applyBattle;applyBattle=function(spec){CAP_FIGHT=[...spec.att.officers,...spec.def.officers].some(o=>o&&o.id===G.me);try{return _ab.apply(this,arguments);}finally{CAP_FIGHT=false;}};}
{const _cp2=capture;capture=function(o){const f=CAP_FIGHT;_cp2.apply(this,arguments);o.capFight=f&&o.id!==G.me?G.me:null;};}
const capRight=o=>!!o&&(capMine(o)||o.captor===G.player&&(o.capFight===G.me||isWander()));
const capHere=o=>{const me=meOf();return !!(me&&o&&me.status==='active'&&!me.travel&&!me.marching&&me.location===o.location);};
const capGo=o=>`<button class="small" onclick="closeModal();goThere(${o.location})">🚶 ${esc(capWhere(o))}(으)로 가기</button>`;
// 몸값 요구: 그 나라가 형편과 사이에 따라 치른다
function ransomAsk(o,by){by=by||G.player;const X=o.nation,XN=G.nations[X];if(!XN||!XN.alive||XN.wander)return {ok:false,msg:`${o.name}의 나라가 없어 몸값을 받을 곳이 없습니다`};
  if(o.ransomAsk===G.turn)return {ok:false,msg:'이번 달은 이미 몸값을 요구했습니다'};o.ransomAsk=G.turn;
  const cost=Math.round(ransomCost(o)*(o.king?3:1.5)/10)*10,rel=(XN.relations||{})[by]||0,val=(ST(o,'lead')+ST(o,'war')+ST(o,'int')+ST(o,'pol')+ST(o,'cha'))/5;
  const xc=capOf(X);const p=clampN(.25+rel/200+(val-50)/120+(o.king?.4:0)+(o.famous?.1:0),.05,.92);
  if(!xc||(xc.gold||0)<cost||Math.random()>=p){XN.relations[by]=clampN(rel-3,-100,100);return {ok:false,msg:`${cJo(X,'이','가')} ${o.name}의 몸값(금전 ${fmt(cost)})을 치르지 않겠다고 했다.`};}
  xc.gold-=cost;const here=R(o.location)&&R(o.location).owner===by?R(o.location):capOf(by);if(here)here.gold=(here.gold||0)+cost;
  o.status='active';o.captor=null;o.hostage=null;o.location=xc.id;G.captives=G.captives.filter(x=>x!==o.id);XN.relations[by]=clampN((XN.relations[by]||0)+3,-100,100);
  return {ok:true,msg:`💰 ${cJo(X,'이','가')} 몸값 금전 ${fmt(cost)}을 치르고 ${cJo(o.name,'을','를')} 데려갔다.`};}
if(typeof captiveAct==='function'){const _ca=captiveAct;captiveAct=function(o,act,by){if(act==='ransom'){const r=ransomAsk(o,by);return r.msg;}return _ca.apply(this,arguments);};}
if(typeof captiveUI==='function'){const _cu=captiveUI;captiveUI=function(id,act,now){const o=OFF(id);if(o&&!now&&!capHere(o))return `${capWhere(o)} 감옥에 직접 가야 처분할 수 있습니다`;if(o&&!isKing()&&capRight(o)){const by=now?'싸움터에서 내린 처분':capMine(o)?capWhere(o)+' 태수의 처분':'내가 잡은 포로의 처분',msg=captiveAct(o,act);logMsg(`(${by}) `+msg,act==='kill'?'war':'event');G.captives=G.captives.filter(x=>OFF(x)&&OFF(x).status==='captive');refreshAll();return msg;}
  if(act==='ransom'&&o){const msg=captiveAct(o,act);logMsg(msg,'event');refreshAll();return msg;}return _cu.apply(this,arguments);};}
/* ---------- 관계 파기: 우리 땅에 와 있는 상대 나라 사람을 플레이어가 처분 ---------- */
function breakDecideDialog(ids,next){const list=ids.map(OFF).filter(o=>o&&o.status==='active'&&o.wedFrom);if(!list.length){next&&next();return;}
  modal(`<h2>💔 관계 파기 — 우리 땅의 ${esc(list[0].wedFrom)} 사람</h2><p class="small muted">혼인으로 와 있던 사람들입니다. 돌려보내면 관계 +5, 인질로 잡으면 몸값을 받을 수 있고, 처형하면 깊은 원한을 삽니다.</p>
    <div class="wd-list">${list.map(o=>`<div class="wd-m"><div>${portraitHTML(o,36)} <b>${esc(o.name)}</b> <small class="muted">${esc(o.wedFrom)}에서 옴 · 📍 ${capWhere(o)}</small></div><div class="line"><button class="small" data-bd="back" data-id="${o.id}">🏠 돌려보내기</button><button class="small" data-bd="hold" data-id="${o.id}">⛓ 인질로 잡기</button><button class="small danger" data-bd="kill" data-id="${o.id}">🩸 처형</button></div></div>`).join('')}</div>`,box=>{
    box.querySelectorAll('[data-bd]').forEach(b=>b.onclick=()=>{const o=OFF(+b.dataset.id),home=o.wedFrom,H=G.nations[home];const M=wedsOf().find(m=>m.guest===o.id&&m.host===G.player);let msg='';
      if(b.dataset.bd==='back'){const hc=capOf(home);o.nation=home;o.location=hc?hc.id:o.location;o.wedM=null;const r0=G.regions.find(q=>q.governor===o.id);if(r0)r0.governor=null;if(H)H.relations[G.player]=clampN((H.relations[G.player]||0)+5,-100,100);if(M)M.state='returned';msg=`🏠 ${cJo(o.name,'을','를')} ${home}로 돌려보냈다. ${cJo(home,'이','가')} 고마워한다 (관계 +5).`;}
      if(b.dataset.bd==='hold'){const r0=G.regions.find(q=>q.governor===o.id);if(r0)r0.governor=null;o.nation=home;capture(o,G.player);o.hostage={by:G.player,home,cost:Math.round(ransomCost(o)*1.5/10)*10,since:G.turn};if(H)H.relations[G.player]=clampN((H.relations[G.player]||0)-10,-100,100);for(const k of kinOf(o))if(k.status==='active')grudge(k,G.player,15);if(M)M.state='hostage';
        msg=`⛓ ${cJo(o.name,'을','를')} 인질로 붙잡았다 (📍 ${capWhere(o)}). ${cJo(home,'이','가')} 분노한다 (관계 −10). 몸값을 받으면 풀어 줄 수 있다.`;}
      if(b.dataset.bd==='kill'&&labNoKill())return toast('실험실에서 처형을 금지해 두었습니다');if(b.dataset.bd==='kill'){o.nation=home;if(M)M.state='executed';for(const k of kinOf(o))if(k.status==='active')grudge(k,G.player,35);kill(o,`${G.player}에서 처형되었다`,G.player);if(H)H.relations[G.player]=clampN((H.relations[G.player]||0)-30,-100,100);
        for(const n of NATION_IDS)if(n!==G.player&&G.nations[n].alive)G.nations[n].relations[G.player]=clampN((G.nations[n].relations[G.player]||0)-3,-100,100);msg=`🩸 ${cJo(o.name,'을','를')} 처형했다. ${cJo(home,'이','가')} 원한을 품고, 다른 나라들도 꺼림칙해한다.`;}
      o.wedFrom=null;logMsg(msg,'war');toast(msg,4000);refreshAll();breakDecideDialog(ids,next);});});}
// 관계 파기 감싼 것에서 우리 땅 사람은 자동으로 돌려보냈는데, 왕이면 직접 정하게 바꾼다
if(typeof breakTreaty==='function'){const _bt2=breakTreaty;breakTreaty=function(a,b){const mine=(isPlayer(a)||isPlayer(b))&&isKing();const other=isPlayer(a)?b:a;
  const keep=mine?wedsOf().filter(M=>wedLive(M)&&isPlayer(M.host)&&M.home===other).map(M=>{const g=OFF(M.guest);if(g){g.wedFrom=M.home;}return M;}):[];
  if(keep.length)keep.forEach(M=>M.state='deciding');const r=_bt2.apply(this,arguments);
  if(keep.length){keep.forEach(M=>{if(M.state==='deciding')M.state='wed';});const ids=keep.map(M=>M.guest);
    if(isPlayer(a)&&!MS_Q)setTimeout(()=>breakDecideDialog(ids,()=>{closeModal();}),400);else{G.pending=G.pending||[];G.pending.push({kind:'match',breakIds:ids});}}return r;};}
if(typeof matchDialog==='function'){const _md3=matchDialog;matchDialog=function(ev,next){if(ev&&ev.breakIds)return breakDecideDialog(ev.breakIds,next);return _md3.apply(this,arguments);};}
/* ---------- 구출: 잠입해서 직접 / 인물에게 계략으로 명령 ---------- */
const ourCaptivesAt=rid=>G.officers.filter(o=>o.status==='captive'&&o.nation===G.player&&o.captor!==G.player&&o.location===rid);
function rescueFree(o,to){o.status='active';o.captor=null;o.hostage=null;o.capMonths=0;o.location=to;G.captives=G.captives.filter(x=>x!==o.id);}
function rescueOdds(e,o,direct,inf){const r=R(o.location);return clampN(.25+(ST(e,'war')+ST(e,'int')-120)/260-r.order/400+(hasSkill(e,'spy')?.1:0)-(inf?inf.alert*.04:0)+(direct?.08:-.03)-(o.king?.1:0),.05,.8);}
function infilRescue(oid){const inf=infilOf(),me=meOf(),N=G.nations[G.player];if(!inf)return {ok:false,msg:'성안에 있지 않습니다'};const r=R(inf.r),o=OFF(oid);
  if(!o||o.status!=='captive'||o.location!==r.id)return {ok:false,msg:'그 사람은 여기 갇혀 있지 않습니다'};const apc=apOf('rescue');if(N.ap<apc)return {ok:false,msg:`행동력이 ${apc} 필요합니다`};N.ap-=apc;gainExp(me,2,'war');
  const p=rescueOdds(me,o,true,inf);const back=capOf(G.player)||R(me.location);
  if(Math.random()<p){rescueFree(o,back?back.id:me.location);me.infil=null;addMerit(me,4);addBond(me,o,20);if(G.nations[r.owner])G.nations[r.owner].relations[G.player]=clampN((G.nations[r.owner].relations[G.player]||0)-10,-100,100);
    const msg=`🗝 옥문을 열고 ${cJo(o.name,'을','를')} 구해 함께 성을 빠져나왔다! (${back?wRo(back.displayName):''} 돌아옴)`;logMsg(msg,'big');return {ok:true,msg};}
  inf.alert+=2;let msg=`${cJo(o.name,'을','를')} 구하려 옥으로 다가갔지만 경비가 삼엄해 물러났다.`;if(Math.random()<Math.min(.85,infilRisk(r,inf)*1.4))msg+=' 그러나 '+infCaught(r,1.5);return {ok:false,msg};}
function plotRescue(eid,oid){const e=OFF(eid),o=OFF(oid),N=G.nations[G.player];if(!o||o.status!=='captive')return {ok:false,msg:'구할 사람이 없습니다'};const r=R(o.location);
  const apc=apOf('rescue');if(usesAP(G.player)&&N.ap<apc)return {ok:false,msg:`행동력이 ${apc} 필요합니다`};const err=plotPay(G.player,e,100);if(err)return {ok:false,msg:err};if(usesAP(G.player))N.ap-=apc-1;
  const p=rescueOdds(e,o,false)-hopsBetween(e.location,r.id)*.03;
  if(Math.random()<p){rescueFree(o,e.location);addMerit(e,4);addBond(e,o,20);if(G.nations[r.owner])G.nations[r.owner].relations[G.player]=clampN((G.nations[r.owner].relations[G.player]||0)-10,-100,100);return {ok:true,msg:`🗝 ${cJo(e.name,'이','가')} ${r.displayName}에 숨어들어 ${cJo(o.name,'을','를')} 구해 왔다!`};}
  return {ok:false,msg:`${cJo(e.name,'이','가')} ${o.name} 구출에 실패했다.`+plotCaught(G.player,e,r.owner,.5)};}
// 계략 창에 구출 칸
if(typeof plotDialog==='function'){const _pd=plotDialog;plotDialog=function(target){_pd.apply(this,arguments);const cs=ourCaptivesAt(target);const box=document.querySelector('#modal-box');if(!cs.length||!box||!$('pl-ag'))return;
  const d=document.createElement('div');d.className='cmd';const e0=OFF(+$('pl-ag').value);
  d.innerHTML=`<h4>🗝 갇힌 우리 사람 구출 <span class="small muted">금전 100 · 행동력 ${apOf('rescue')}</span></h4><p>옥에서 빼내 옵니다. 실패하면 붙잡힐 수 있습니다.</p>
    <div class="line"><select id="pl-rc">${cs.map(o=>`<option value="${o.id}">${esc(o.name)}${o.hostage?' (인질)':''}</option>`).join('')}</select><span class="small" id="pl-rcp"></span><button class="primary" id="pl-rcgo">구출 보내기</button></div>`;
  box.insertBefore(d,box.querySelector('.modal-btns'));const upd=()=>{const e=OFF(+$('pl-ag').value),o=OFF(+$('pl-rc').value);if(e&&o)$('pl-rcp').textContent=`될 듯 ${Math.round(Math.max(.05,rescueOdds(e,o,false)-hopsBetween(e.location,o.location)*.03)*100)}%`;};
  $('pl-ag').addEventListener('change',upd);$('pl-rc').onchange=upd;upd();
  $('pl-rcgo').onclick=()=>{const res=plotRescue(+$('pl-ag').value,+$('pl-rc').value);logMsg(`계략(${R(target).displayName}): ${res.msg}`,res.ok?'big':'war');toast(res.msg,4000);closeModal();refreshAll();};};}
// 적에게 잡힌 우리 사람: 나라 외교 창에 (어느 고을에 갇혔는지, 몸값·구출)
if(typeof nationDiplo==='function'){const _nd2=nationDiplo;nationDiplo=function(n){_nd2.apply(this,arguments);const cs=G.officers.filter(o=>o.status==='captive'&&o.nation===G.player&&o.captor===n&&!o.hostage);const box=document.querySelector('#modal-box');if(!cs.length||!box)return;
  const d=document.createElement('div');d.className='cmd';d.innerHTML=`<h4>⛓ ${esc(n)}에 사로잡힌 우리 사람</h4>${cs.map(o=>`<div class="wd-m"><div><b>${esc(o.name)}</b> <small class="muted">📍 ${capWhere(o)}에 갇혀 있음</small></div><button class="small" data-rs="${o.location}">🗝 구출 계략</button></div>`).join('')}`;
  box.insertBefore(d,box.querySelector('.modal-btns'));d.querySelectorAll('[data-rs]').forEach(b=>b.onclick=()=>plotDialog(+b.dataset.rs));};}

// 잠입해 있을 때: 이 고을에 갇힌 우리 사람
function infilCapHTML(r){const cs=ourCaptivesAt(r.id);if(!cs.length)return '';const me=meOf(),N=G.nations[G.player],inf=infilOf();
  return `<div class="small muted" style="margin-top:6px">⛓ 옥에 갇힌 우리 사람 ${cs.length}명 — 구출 (행동력 ${apOf('rescue')})</div><div class="infil-people">${cs.map(o=>`<div class="ip-row"><span class="ip-who">${portraitHTML(o,30)}<span><b>${esc(o.name)}</b>${o.hostage?' <span class="tag">인질</span>':''}<br><small class="muted">${o.role} · ${o.capMonths||0}달째</small></span></span><span class="ip-acts"><button class="small primary" ${N.ap<apOf('rescue')?'disabled':''} onclick="infilRescueDo(${o.id})">🗝 구출 ${Math.round(rescueOdds(me,o,true,inf)*100)}%</button></span></div>`).join('')}</div>`;}
function infilRescueDo(id){const res=infilRescue(id);toast(res.msg,4500);if(!res.ok)logMsg(res.msg,'war');refreshAll();}

/* ---------- 마을 시설: 감옥 · 내 집 ---------- */
function prisonHTML(r){const cs=G.officers.filter(o=>o.status==='captive'&&o.captor===G.player&&o.location===r.id);const can=o=>capRight(o),here=o=>capHere(o);
  const away=G.officers.filter(o=>o.status==='captive'&&o.nation===G.player&&o.captor!==G.player);
  const otherHere=G.officers.filter(o=>o.status==='captive'&&o.captor===G.player&&o.location!==r.id).length;
  let h=`<div class="cmd"><h4>⛓ 이 감옥의 포로 ${cs.length}명<span class="small" title="치안이 높을수록 적이 포로를 구출하기 어렵습니다">치안 ${Math.round(r.order)}</span></h4>${cs.length?`<div class="wd-list">${cs.map(o=>`<div class="wd-m"><div>${portraitHTML(o,34)} <b>${esc(o.name)}</b> <small class="muted">${esc(o.nation)} · ${o.role} · ${o.age}세 · 무${ST(o,'war')} 지${ST(o,'int')}${o.hostage?' · 인질':''}${grudgeOf(o,G.player)>=20?' · 우리 세력에 원한이 있음':''}</small></div>
      <div class="line">${!here(o)?`<small class="muted">이 감옥에 직접 와야 포로를 처분할 수 있습니다</small>${capGo(o)}`:`${can(o)?'':'<small class="muted">아래 처분은 왕의 허락이 필요합니다 — 누르면 왕에게 건의합니다</small>'}<button class="small" onclick="prisonAct(${o.id},'hire')">등용 권유</button><button class="small" onclick="prisonAct(${o.id},'free')">풀어주기</button><button class="small" ${o.ransomAsk===G.turn?'disabled':''} onclick="prisonAct(${o.id},'ransom')">💰 몸값 요구${o.hostage?' ('+fmt(o.hostage.cost)+')':''}</button><button class="small danger" onclick="prisonAct(${o.id},'kill')">처형</button>`}</div></div>`).join('')}</div>`:'<p class="small muted">수감 중인 포로가 없습니다.</p>'}
    ${otherHere?`<button class="small prison-other" onclick="prisonersDialog(null,${r.id})">⛓ 다른 고을 포로 ${otherHere}명 보기</button>`:''}</div>`;
  const awayList=away.length?`<div class="wd-list">${away.map(o=>`<div class="wd-m"><div><b>${esc(o.name)}</b> <small class="muted">${esc(o.captor)}의 ${capWhere(o)}에 갇힘 · ${o.capMonths||0}달째${o.hostage?' · 몸값 '+fmt(o.hostage.cost):''}</small></div><div class="line"><button class="small primary" onclick="capBuyAsk(${o.id})">💰 몸값 ${fmt(capCost(o))} <small>수락 가능성 ${Math.round(capOdds(o)*100)}%</small></button><button class="small" onclick="plotDialog(${o.location})">🗝 구출 계략</button></div></div>`).join('')}</div><p class="small muted">약조를 맺었거나 사이가 좋으면 상대가 몸값 제안을 받아들일 가능성이 높아집니다. 직접 잠입해 구출하거나 인물에게 구출 계략을 맡길 수 있습니다.</p>`:'';
  h+=awayList?fold('prison-away',`🗝 적국에 억류된 아군 ${away.length}명`,awayList,false):
    '<div class="cmd prison-empty"><b>🗝 적국에 억류된 아군 0명</b></div>';
  return h;}
// 그 고을로 갈지 묻는다. 바로 닿으면 place 시설까지 연다
async function askGo(id,place){const me=meOf(),r=R(id);if(!me||!r)return;if(me.status!=='active'||me.injured>0)return toast('지금은 움직일 수 없습니다');if(me.location===id&&!me.travel)return place?pickBack(place):toast('지금 있는 고을입니다');if(me.travel||me.marching)return toast('지금은 길 위에 있습니다');
  const p=ownPath(G.player,me.location,id);if(!p)return toast('우리 땅으로 이어진 길이 없습니다');const m=travelMonths(p.length-1);
  const v=await ask(`🚶 ${esc(r.displayName)}${wRo(r.displayName).slice(r.displayName.length)} 가기`,`<p><b>${esc(r.displayName)}</b>${wRo(r.displayName).slice(r.displayName.length)} 가시겠습니까?</p><p class="small muted">지금 있는 곳 ${esc(R(me.location).displayName)} · ${m?`가는 데 ${m}달 걸립니다. 그동안 다른 일을 할 수 없습니다.`:'이웃 고을이라 바로 도착합니다.'}</p>`,[{label:'그만두기',value:0},{label:'🚶 간다',value:1,cls:'primary'}]);
  if(!v)return;goThere(id);if(me.location===id&&!me.travel&&place)pickBack(place);}
// 우리 나라가 가둔 포로 모두: 누가 어느 고을에 있는지, 지도에서 어디인지
function prisonersDialog(only,exclude){const me=meOf(),all=G.officers.filter(o=>o.status==='captive'&&o.captor===G.player&&R(o.location)),far=o=>{if(!me||!me.location)return 99;if(o.location===me.location)return 0;const p=ownPath(G.player,me.location,o.location);return p?p.length-1:99;};
  const by=new Map();for(const o of all.filter(o=>(!only||o.location===only)&&o.location!==exclude).sort((a,b)=>far(a)-far(b)||a.location-b.location)){if(!by.has(o.location))by.set(o.location,[]);by.get(o.location).push(o);}
  const place=id=>{const o=by.get(id)[0],d=far(o),m=travelMonths(d);return capHere(o)?'내가 있는 고을':d===0?'내 위치':d>=99?'이어진 길이 없음':m?`가는 데 ${m}달`:'이웃 고을 · 바로 도착';};
  modal(`<div class="modal-head"><h2>⛓ 포로 목록 <span class="small muted">${[...by.values()].reduce((s,l)=>s+l.length,0)}명</span></h2><button onclick="closeModal()">닫기</button></div>
    <p class="small muted">포로는 갇힌 고을에 직접 가야 처분(등용 권유 · 풀어주기 · 몸값 요구 · 처형)할 수 있습니다. <b>고을 이름을 두 번 누르면</b> 그곳으로 갈 수 있습니다.</p>
    ${by.size?[...by].map(([id,l])=>`<div class="cap-town"><div class="cap-th" data-cgo="${id}" title="두 번 누르면 이곳으로 갑니다"><span><b>📍 ${esc(R(id).displayName)}</b> <small class="muted">${place(id)} · 치안 ${Math.round(R(id).order)}</small></span><span class="line" style="gap:4px"><button class="small" data-cm="${id}">🗺 위치 보기</button>${me&&me.location!==id&&far(l[0])<99&&!me.travel&&!me.marching?capGo(l[0]):''}</span></div>
      ${l.map(o=>`<div class="wd-m"><div class="line" style="gap:8px;align-items:center">${portraitHTML(o,38)}<span><a href="#" data-co="${o.id}"><b>${esc(o.name)}</b></a> <small class="muted">${esc(o.nation)} · ${o.king?'왕':o.role} · ${o.age}세${o.hostage?' · 인질':''}</small><br><small class="muted">통${o.stats.lead} 무${o.stats.war} 지${o.stats.int} 정${o.stats.pol} 매${o.stats.cha}${grudgeOf(o,G.player)>=20?' · 우리 세력에 원한이 있음':''}</small></span></div><small class="muted cap-r" title="등용 권유 · 풀어주기 · 몸값 요구 · 처형">${capRight(o)?'내가 바로 처분할 수 있음':'처분하려면 왕의 허락 필요'}</small></div>`).join('')}</div>`).join(''):'<p class="small muted">수감 중인 포로가 없습니다.</p>'}
    <div class="modal-btns">${by.size>1?'<button id="cap-all">🗺 모두 지도에서 보기</button>':''}${only?'<button id="cap-back">전체 목록</button>':''}</div>`,box=>{
    box.querySelectorAll('[data-co]').forEach(a=>a.onclick=e=>{e.preventDefault();officerDetail(+a.dataset.co);});
    box.querySelectorAll('[data-cm]').forEach(b=>b.onclick=()=>{const id=+b.dataset.cm;closeModal();townFocus(id);toast(`📍 ${R(id).displayName}`);});
    box.querySelectorAll('[data-cgo]').forEach(d=>d.ondblclick=e=>{if(!e.target.closest('button'))askGo(+d.dataset.cgo,'prison');});
    const al=box.querySelector('#cap-all');if(al)al.onclick=()=>UI.pickOnMap({title:'포로가 갇힌 고을',valid:[...by.keys()],color:'#ff8a5a',onCancel:()=>prisonersDialog(null,exclude),onPick:id=>prisonersDialog(id,exclude)});
    const bk=box.querySelector('#cap-back');if(bk)bk.onclick=()=>prisonersDialog(null,exclude);});}
function prisonAct(id,act){const msg=captiveUI(id,act);toast(msg,4000);refreshAll();}
function prisonPay(id){const res=payHostage(id);toast(res.msg,4000);refreshAll();}
// ---------- 가르침 (사저): 같은 고을 인물과 머무는 손님에게 배우거나 가르친다 ----------
const TEACH_KS=['lead','war','int','pol','cha'];
// 사람마다 묶는다: [{o, ks:[능력]}]
function teachList(me,mode){const by=new Map();for(const k of TEACH_KS)for(const x of mode==='ask'?teachersOf(me,k):pupilsOf(me,k)){if(!by.has(x))by.set(x,{o:x,ks:[]});by.get(x).ks.push(k);}return [...by.values()].sort((a,b)=>canAct(b.o)-canAct(a.o)||bondOf(me,b.o)-bondOf(me,a.o));}
function teachHTML(){const me=meOf();if(!me||me.status!=='active')return '';const a=teachList(me,'ask').length,g=teachList(me,'give').length;
  return `<div class="cmd"><h4>📖 가르침<span class="small">행동력 1</span></h4><p class="small muted">이 고을에 있는 인물이나 머무는 손님과 능력을 배우고 가르칩니다.</p><div class="line"><button onclick="teachDialog('ask')">${uic('cmAsk')} 가르침 청하기 <small class="muted">${a}명</small></button><button onclick="teachDialog('give')">${uic('cmGive')} 가르쳐 주기 <small class="muted">${g}명</small></button></div></div>`;}
function teachDialog(mode,whoId){const me=meOf();if(!me)return;const N=G.nations[G.player],o=isKing()&&whoId&&OFF(whoId)||me,ask1=mode==='ask',L=teachList(o,mode),busy=!canAct(o),myAp=asActor(o.id,()=>N.ap),noAp=usesAP(G.player)&&myAp<=0,cap=k=>k[0].toUpperCase()+k.slice(1);
  const who=isKing()?officersOf(G.player).filter(x=>x.status==='active'&&!aplFar(x)&&(x===me||whereOf(x)===whereOf(me)&&!x.travel&&!x.marching)):[me];
  modal(`<div class="modal-head"><h2>${uic(ask1?'cmAsk':'cmGive')} ${ask1?'가르침 청하기':'가르쳐 주기'}</h2><button onclick="closeModal()">닫기</button></div>
    <div class="line" style="gap:8px;flex-wrap:wrap;align-items:center"><button class="small${ask1?' primary':''}" data-tm="ask">${uic('cmAsk')} 가르침 청하기</button><button class="small${ask1?'':' primary'}" data-tm="give">${uic('cmGive')} 가르쳐 주기</button>${who.length>1?`<label class="small">${ask1?'배울 사람':'가르칠 사람'} <select id="tc-who">${who.map(x=>`<option value="${x.id}"${x===o?' selected':''}>${esc(x.name)}${x===me?' (나)':''}</option>`).join('')}</select></label>`:''}<span class="small muted">${o===me?'':esc(o.name)+' '}행동력 1 (남은 ${myAp})</span></div>
    ${busy?`<p class="small">${cJo(o.name,'은','는')} 이달 임무 중이거나 다쳐서 할 수 없습니다.</p>`:noAp?'<p class="small">이달에 쓸 행동력이 없습니다.</p>':''}
    <div class="wd-list tc-list">${L.map(({o:x,ks})=>{const t=ask1?x:o,p=ask1?o:x,pr=Math.round(teachOdds(t,p,ask1)*100),free=o===me?teachFree(o,x):canAct(x);return `<div class="wd-m"><div class="line" style="gap:8px;align-items:center">${portraitHTML(x,34)}<span><b>${esc(x.name)}</b> ${personaTag(x)} ${compatTag(o,x)}<br><small class="muted">친밀 ${bondOf(o,x)} · 받아들일 가능성 <b style="color:${pr>=60?'#9fd68a':pr>=35?'#ffd36b':'#ff9a8a'}">${pr}%</b>${free?'':' · 바쁨'}</small></span></div><div class="line" style="flex-wrap:wrap;gap:4px;justify-content:flex-end">${ks.map(k=>`<button class="small" data-tc="${k}:${x.id}" ${busy||noAp||!free?'disabled':''}>${uic((ask1?'ln':'tc')+cap(k))}${STAT_NAMES[k]} <small class="muted">${ask1?o.stats[k]+' → 스승 '+x.stats[k]:'제자 '+x.stats[k]}</small></button>`).join('')}</div></div>`;}).join('')||`<p class="small muted">${ask1?'이 고을에 배울 만한 스승이 없습니다. 능력이 70 이상이면서 10 이상 높은 인물이어야 합니다 (친밀 40이 넘으면 60 이상, 5 이상 차이).':'이 고을에 가르칠 만한 제자가 없습니다. 내 능력이 70 이상이면서 10 이상 높아야 합니다 (친밀 40이 넘으면 60 이상, 5 이상 차이).'}</p>`}</div>
    <p class="small muted">친밀이 높을수록 잘 받아들입니다. 성공하면 친밀이 오르고, 거절당하면 2 떨어집니다.</p>`,box=>{
    box.querySelectorAll('[data-tm]').forEach(b=>b.onclick=()=>teachDialog(b.dataset.tm,o.id));const w=box.querySelector('#tc-who');if(w)w.onchange=()=>teachDialog(mode,+w.value);
    box.querySelectorAll('[data-tc]').forEach(b=>b.onclick=()=>{const [k,id]=b.dataset.tc.split(':');const res=teach(G.player,ask1?+id:o.id,ask1?o.id:+id,k,ask1);toast(res.msg,4000);resSfx(res,'learn');if(!res.wait)logMsg(res.msg);refreshAll();if(UI.place==='home')renderPlace();teachDialog(mode,o.id);});});}
function homeFold(id,label,content,defaultOpen=false){
  const key='residence-'+id;
  return content?`<details class="home-fold" data-fold="${key}" ${(UI.folds?.[key]??defaultOpen)?'open':''}><summary>${label}</summary>${content}</details>`:'';
}
function homeSelectGroup(button){
  const root=button.closest('.home-groups'),id=button.dataset.homeGroup;
  UI.homeGroup=id;
  for(const item of root.querySelectorAll('[data-home-group]'))item.setAttribute('aria-pressed',String(item===button));
  for(const panel of root.querySelectorAll('[data-home-panel]'))panel.hidden=panel.dataset.homePanel!==id;
}
function homeHTML(r){
  const me=meOf();
  if(!me)return '';
  const royal=isKing(),wandering=isWander();
  const guests=G.officers.filter(o=>o.status==='active'&&o.guest&&o.guest.host===me.id&&o.guest.until===G.turn&&o.guest.loc===me.location);
  const guestList=guests.length?`<div class="cmd"><h4>🍵 머무는 손님 <span class="small">이달까지 머묾</span></h4>${guests.map(o=>`<div class="orow" style="justify-content:space-between">${portraitHTML(o,30)}<span style="flex:1"><b>${esc(o.name)}</b> <small class="muted">${esc(R(o.location).displayName)}에서 옴 · ${relWord(me,o)}</small></span><button class="small" onclick="quickMeet(${o.id},event)">🗣 교류</button><button class="small" onclick="officerDetail(${o.id})">👤 자세히</button></div>`).join('')}</div>`:'';
  const family=`<div class="home-actions"><button onclick="relationsDialog(meOf().id)">🫱 인물 관계도</button><button onclick="clanDialog()">🩸 가문과 족보</button></div>`
    +guestList+homeFold('invite',invName('home'),inviteHTML('home'),!!partyOf(me,'home')||pickSel('home').size>0)+mateCardHTML()+homeFold('fam','💞 가문·혼인','<div id="fam-in" class="cmd"></div>',true)+homeFold('kin','양자·의형제',adoptHTML()+swornCardHTML());
  const practice=teachHTML()+wayCardHTML()+homeFold('household','돌봄·호위·상단',
    homeDogCard()+gdCard()+(medLv(me)>0?medCardHTML():'')+(sdOf(me)?sdCardHTML():''));
  const court=(royal&&!wandering?`<div class="home-actions"><button onclick="throneDialog()">👑 왕위 계승</button><button class="danger" onclick="dissolveDialog()">🏚 세력 해체</button></div>`+reignCard()+prCard():
    !royal?`<div class="home-actions"><button onclick="if(UI.pet)UI.pet.f=null;petitionDialog()">🙏 왕에게 건의</button></div>`:'')+leaveCardHTML(r);
  const intrigue=(!royal&&!wandering&&kingOf(G.player)?`<div class="home-actions"><button onclick="kdDialog()">🕵 왕의 약점</button></div>`:'')
    +plotHTML(r)+mgCardHTML()+pvCard(r);
  const groups=[
    ['family','가문·교류','famFamily',family],
    ['practice','수련·생활','teachEx',practice],
    ['court','조정·거취','governmentOffice',court],
    ['intrigue','밀계·사병','conscription',intrigue]
  ].filter(group=>group[3]);
  const selected=groups.some(group=>group[0]===UI.homeGroup)?UI.homeGroup:groups[0][0];
  const toggle=groups.map(([id,label,icon])=>`<button type="button" data-home-group="${id}" aria-controls="home-panel-${id}" aria-pressed="${id===selected}" onclick="homeSelectGroup(this)">${uic(icon)}${label}</button>`).join('');
  return `<div class="home-groups"><div class="home-group-nav" role="group" aria-label="사저 기능">${toggle}</div>${groups.map(([id,label,,content])=>`<section class="home-group-panel" id="home-panel-${id}" data-home-panel="${id}" aria-label="${label}" ${id===selected?'':'hidden'}>${content}</section>`).join('')}</div>`;
}
// ---------- 백성에게 베풀기: 금전·식량·비단을 풀어 민심을 올린다 (관청·궁궐) ----------
const LARGESS={gold:{name:'금전',icon:'💰',amts:[200,500,1000],val:1,unit:''},food:{name:'식량',icon:'🌾',amts:[1000,2000,4000],val:.12,unit:''},silk:{name:'비단',icon:'🧵',amts:[10,20,40],val:14,unit:'필'}};
AP_COST.largess=1;
function largessGain(r,kind,amt){const me=meOf(),L=LARGESS[kind];let pts=amt*L.val;if(kind==='food'){const s=grainRates(r).season;if(s<1)pts*=1.5;}
  let g=8*Math.sqrt(pts/Math.max(20,(r.pop||1000)/100))*(1+((me?ST(me,'cha'):60)-60)/200);
  if(r.largessTurn===G.turn)g*=Math.pow(.5,r.largessN||1);// 같은 달에 거듭하면 덜 먹힌다
  g=Math.min(g,100-r.loyalty);return Math.max(0,Math.round(g*10)/10);}
function largessDo(rid,kind,amt){const r=R(rid),N=G.nations[G.player],L=LARGESS[kind];if(!r||!canManage(rid)||!isRuler(rid))return {ok:false,msg:'고을 창고를 푸는 일은 왕과 그 고을 태수만 할 수 있습니다'};
  if(usesAP(G.player)&&N.ap<apOf('largess'))return {ok:false,msg:'행동력이 부족합니다'};if(r.loyalty>=100)return {ok:false,msg:'민심이 이미 가득합니다'};
  if(kind==='silk'){if((N.silk||0)<amt)return {ok:false,msg:'비단이 모자랍니다'};}else{const e=at(r.id,()=>N[kind]<amt?lackMsg(kind):'');if(e)return {ok:false,msg:e};}
  const g=largessGain(r,kind,amt);if(kind==='silk')N.silk-=amt;else at(r.id,()=>{N[kind]-=amt;});if(usesAP(G.player))N.ap-=apOf('largess');
  r.largessN=r.largessTurn===G.turn?(r.largessN||1)+1:1;r.largessTurn=G.turn;r.loyalty=Math.min(100,r.loyalty+g);let extra='';
  if(kind==='silk'){const o=Math.round(g/2*10)/10;r.order=Math.min(100,(r.order||0)+o);extra=` · 호족들이 흡족해해 치안 +${o}`;}
  if(kind==='food'&&grainRates(r).season<1)extra=' · 끼니가 귀한 철이라 더 고마워한다';
  const me=meOf();if(me)me.fame=(me.fame||0)+Math.round(g/3);
  return {ok:true,msg:`${L.icon} ${r.displayName} 백성에게 ${L.name} ${fmt(amt)}${L.unit}을 베풀었다 — 민심 +${g}${extra}.`};}
function largessHTML(r){if(!canManage(r.id)||!isRuler(r.id))return UI.place==='alms'?`<div class="cmd"><h4>🎁 진휼 시행</h4><p class="small muted">창고를 열어 진휼할 수 있는 사람은 왕과 이 고을의 태수뿐입니다. 주막의 「백성 접대」로도 개인 민심을 높일 수 있습니다.</p></div>`:'';const N=G.nations[G.player],k=UI.largessK||'gold',L=LARGESS[k];
  const have=k==='silk'?(N.silk||0):(k==='gold'?r.gold:r.food)||0,again=r.largessTurn===G.turn;
  return `<div class="cmd"><h4>🎁 진휼 시행 <span class="small">행동력 ${apOf('largess')} · 민심 ${Math.round(r.loyalty)}</span></h4>
    <p class="small muted">금전·식량·비단을 풀어 민심을 올립니다. 겨울이나 보릿고개에 식량을 풀면 민심이 더 크게 오릅니다. 비단을 베풀면 호족의 불만이 줄고 치안도 나아집니다.${again?' <b>이번 달에는 이미 진휼을 시행해 다시 베풀어도 효과가 작습니다.</b>':''}</p>
    <div class="line" style="gap:4px;flex-wrap:wrap">${Object.entries(LARGESS).map(([x,v])=>`<button class="small ${x===k?'primary':''}" onclick="UI.largessK='${x}';renderPlace()">${v.icon} ${v.name}</button>`).join('')}<span class="small muted">가진 ${L.name} ${fmt(Math.floor(have))}${L.unit}</span></div>
    <div class="line" style="gap:4px;flex-wrap:wrap;margin-top:4px">${L.amts.map(a=>`<button onclick="largessGo(${r.id},'${k}',${a})" ${have<a||r.loyalty>=100?'disabled':''}>${fmt(a)}${L.unit} → 민심 +${largessGain(r,k,a)}</button>`).join('')}</div></div>`;}
function largessGo(rid,k,a){const res=largessDo(rid,k,a);toast(res.msg,4000);if(res.ok){logMsg(res.msg);if(typeof resSfx==='function')resSfx(res,'gift');}refreshAll();renderPlace();}
// ---------- 새 판: 처음 있는 부대들에 지휘관을 어느 정도 맡겨 둔다 (인물 수·맡을 수 있는 부대 수만큼) ----------
function startSquadCmds(){for(const r of G.regions){if(!r.owner||!r.troops)continue;try{autoSquadCmd(r.id);}catch(e){continue;}
  for(const k in (r.squads||{}))(r.squads[k]||[]).forEach(x=>{if(x&&x.c&&!x.h)x.h=rint(15,45);});}}
{const _ng=newGame;newGame=function(){const res=_ng.apply(this,arguments);try{startSquadCmds();}catch(e){console.warn(e);}return res;};}

// ---------- 통일 뒤에도 이어 하기 ----------
function keepRuling(){if(!G.over||!G.over.win)return closeModal();const m=G.over.msg;G.over=null;G.endless=true;G.unified=true;closeModal();
  logMsg(`👑 ${m} — 이제 넓은 나라를 지켜 내야 한다. 민심과 충성을 돌보지 않으면 봉기와 독립이 잇따른다.`,'big');refreshAll();}
// ---------- 합병은 쉽게 되지 않는다: 판 초반·제법 큰 나라·잇단 합병이면 거절이 늘어난다 ----------
{const _do=demandOdds;demandOdds=function(X,Y,kind){let p=_do(X,Y,kind);const n=regionsOf(Y).length,XN=G.nations[X]||{};
  if(kind==='annex'){p-=(G.turn<12?.15:G.turn<24?.07:0)+(n>=5?.15:n>=3?.08:0)+(XN.annexT!=null&&G.turn-XN.annexT<12?.15:0);return clampN(p,.02,.4);}
  p-=(G.turn<6?.1:0)+(XN.vassalT!=null&&G.turn-XN.vassalT<6?.08:0);return clampN(p,.03,.8);};}
{const _an=annexNation;annexNation=function(Y,X){if(G.nations[X])G.nations[X].annexT=G.turn;return _an.apply(this,arguments);};}
{const _ac=acceptDemand;acceptDemand=function(X,Y,kind){if(kind!=='annex'&&G.nations[X])G.nations[X].vassalT=G.turn;return _ac.apply(this,arguments);};}
// ---------- 민심·충성을 돌보지 않으면: 봉기·태수 독립 ----------
const empireStrain=n=>Math.max(0,landN(n)-15)/15;// 고을 30곳이면 1
function unrestMonthly(){
  for(const n of turnNations()){const N=G.nations[n];if(!N||!N.alive||n==='중립'||N.raider||N.wander)continue;const rs=regionsOf(n);if(rs.length<4)continue;const st=empireStrain(n),cap=N.capital;
    // 넓은 나라: 도읍에서 먼 고을일수록 민심이 조금씩 샌다
    if(st>0)for(const r of rs){if(r.id===cap)continue;const d=capDist(r);r.loyalty=Math.max(0,r.loyalty-st*.3*Math.min(2,Math.max(.5,d/4)));}
    for(const r of rs){if(r.id===cap||r.id===myRegionId())continue;if(G.turn-(r.conqTurn==null?-99:r.conqTurn)<3)continue;
      if(isPlayer(n)&&r.loyalty<30&&(r.unrestWarnT==null||G.turn-r.unrestWarnT>=4)){r.unrestWarnT=G.turn;logMsg(`⚠ ${r.displayName}의 민심이 흉흉하다 (${Math.round(r.loyalty)}). 세금을 낮추거나 진휼소에서 베풀지 않으면 봉기가 일어난다.`,'war');}
      if(r.loyalty<24&&r.loyalty>=15&&Math.random()<(24-r.loyalty)/70*(1+st*.5)){const tot=troopsSum(r.troops);shave(r.troops,tot*.1);r.order=Math.max(0,r.order-12);r.damage=Math.min(.9,r.damage+.05);scarAdd(r,'riot',.6);
        if(isPlayer(n))logMsg(`🔥 ${r.displayName}에서 성난 백성들이 들고일어났다! 관아가 불타고 병사가 다쳤다. 이대로 두면 떨어져 나가 새 나라가 된다.`,'war');}}
    if(isPlayer(n)&&isKing()&&(N.cabalT==null||G.turn-N.cabalT>=6)){const dg=rs.map(r=>({r,g:r.governor&&OFF(r.governor)})).filter(({r,g})=>g&&!g.king&&g.id!==G.me&&r.id!==cap&&g.loyalty<45);let pr=null;for(const a of dg)for(const b of dg)if(!pr&&a!==b&&bondOf(a.g,b.g)>=25&&hopsBetween(a.r.id,b.r.id)<=4)pr=[a,b];
      if(pr){N.cabalT=G.turn;logMsg(`⚠ ${pr[0].r.displayName} 태수 ${cJo(pr[0].g.name,'과','와')} ${pr[1].r.displayName} 태수 ${cJo(pr[1].g.name,'이','가')} 은밀히 서신을 주고받는다는 소문이다. 둘 다 충성이 낮아, 하나가 일어서면 함께 일어날 수 있다.`,'war');}}
    // 충성이 낮은 태수는 독립을 노린다 (한 나라에 한 달 한 번)
    for(const r of rs.slice().sort(()=>Math.random()-.5)){if(r.id===cap||r.id===myRegionId())continue;const g=r.governor&&OFF(r.governor);
      if(!g||g.king||g.id===G.me||g.status!=='active'||g.nation!==n||g.marching||g.travel||g.location!==r.id||g.loyalty>=40)continue;
      if(isPlayer(n)&&g.loyalty<35&&(g.riseWarnT==null||G.turn-g.riseWarnT>=6)){g.riseWarnT=G.turn;logMsg(`⚠ ${r.displayName} 태수 ${g.name}의 충성이 낮다 (${Math.round(g.loyalty)}). ${homeBase(r,g).strong?`민심(${Math.round(r.loyalty)})을 얻었고 따르는 인물도 ${homeBase(r,g).fol.length}명이라, 이 고을에서 일어설 수 있다`:'딴마음을 품고 있다는 소문이 돈다'} — 상을 내리거나 관등을 올리거나 태수를 바꾸세요.`,'war');}
      const amb=(ST(g,'lead')+ST(g,'cha'))/200,hb=homeBase(r,g),p=(40-g.loyalty)/400*amb*(1+st)*(hb.strong?1.8:.5)*(capDist(r)>4?1.3:1);// 따르는 인물이 많고 민심이 높은 고을에서 일어선다
      if(troopsSum(r.troops)<300||Math.random()>=p)continue;governorRise(r,g,n);break;}}}
function governorRise(r,g,old){const nm=foundNation(r,g,'왕을 더는 섬길 수 없다며 독립을 선언하고');const ON=G.nations[old];
  const take=neighborsOf(r.id).map(R).filter(x=>x.owner===old&&x.id!==(ON&&ON.capital)&&x.id!==myRegionId()&&(x.loyalty<45||(x.governor&&OFF(x.governor)&&OFF(x.governor).loyalty<45&&bondOf(g,OFF(x.governor))>=30))).slice(0,2);
  for(const x of take){x.owner=nm;x.policy=null;const xg=x.governor&&OFF(x.governor);const fl=regionsOf(old)[0];
    if(xg&&xg.nation===old){if(xg.loyalty<45&&bondOf(g,xg)>=30){xg.nation=nm;xg.loyalty=70;xg.rank=null;}else{if(fl)xg.location=fl.id;x.governor=null;}}
    for(const o of G.officers)if(o.status==='active'&&o.nation===old&&o.location===x.id&&o!==xg&&fl)o.location=fl.id;}
  if(take.length)logMsg(`${take.map(x=>x.displayName).join('·')}도 「${nm}」을(를) 따랐다.`,isPlayer(old)?'big':'war');
  if(ON){ON.relations[nm]=-70;G.nations[nm].relations[old]=-70;}if(typeof MV!=='undefined')MV.overlayKey='';return nm;}

// ==================== 스스로 숙이기 (왕) · 모반 도모 (신하) ====================
Object.assign(AP_COST,{submit:2,plotInvite:2,plotRise:3});
// ---------- 왕: 스스로 속국이 되겠다고 청하거나 나라를 바친다 ----------
function submitOdds(X,kind){const r=overRatio(X,G.player),rel=(G.nations[X].relations||{})[G.player]||0;
  let p=(kind==='annex'?.6:.45)+Math.min(.3,(r-1)*.1)+rel/200+(treaty(G.player,X)==='동맹'?.15:0)-(nationGap(X,G.player)>3?.2:0);return clampN(p,.1,.97);}
function submitOK(X){if(!isKing()||!realNation(X)||X===G.player)return null;const N=G.nations[G.player];if(N.wander)return null;const lord=lordOf(G.player);
  return {vassal:!lord&&!vassalsOf(G.player).includes(X)&&lordOf(X)!==G.player,annex:(!lord||lord===X)&&lordOf(X)!==G.player};}
async function submitTo(X,kind){const N=G.nations[G.player],ok=submitOK(X);if(!ok||!ok[kind])return toast('지금은 할 수 없습니다');
  if(usesAP(G.player)&&N.ap<apOf('submit'))return toast(`행동력이 ${apOf('submit')} 필요합니다`);
  const loyal=officersOf(G.player).filter(o=>!o.king&&o.status==='active'&&o.loyalty>=74).length;
  if(subWaiting(X))return toast('이미 뜻을 전했습니다. 답을 기다리는 중입니다');
  const go=await ask(kind==='annex'?`👑 ${X}에 나라를 바친다`:`⛓ ${X}의 속국이 되겠다고 청한다`,
    `<p>${kind==='annex'?`나라가 사라지고 모든 고을과 인재가 <b>${esc(X)}</b>에 넘어갑니다. 나는 ${esc(X)}의 신하가 됩니다.`:`<b>${esc(X)}</b>${cJo(X,'을','를').slice(X.length)} 섬기며 매달 금전·식량 일부를 바칩니다. 서로 치지 않습니다.`}</p>
    <p class="small">${MP.on&&mpFoeKing(X)>=0?`그 나라 왕을 맡은 <b>${esc(mpNickOf(mpFoeKing(X)))}</b> 님이 직접 답합니다`:`받아들일 가능성 약 <b>${Math.round(submitOdds(X,kind)*100)}%</b>`} · 행동력 ${apOf('submit')}</p>
    <p class="small" style="color:#ffb38a">충성이 높은 신하(충성 74 이상 ${loyal}명)는 나라를 넘기는 것을 부끄러이 여겨 떠나거나, 맡은 고을을 들고 일어설 수 있습니다.</p>`,
    [{label:'그만둔다',value:0},{label:kind==='annex'?'👑 나라를 바친다':'⛓ 속국이 되겠다고 청한다',value:1,cls:'primary'}]);if(!go)return;
  if(usesAP(G.player))N.ap-=apOf('submit');
  return subSend(X,kind);}// 받아들일지는 subpet.js
if(typeof nationDiplo==='function'){const _nd3=nationDiplo;nationDiplo=function(n){_nd3.apply(this,arguments);const ok=submitOK(n);const box=document.querySelector('#modal-box');if(!ok||!box||(!ok.vassal&&!ok.annex))return;
  const d=document.createElement('div');d.className='cmd';d.innerHTML=`<h4>🙇 스스로 숙이기 <span class="small">행동력 ${apOf('submit')}</span></h4><p class="small muted">힘이 모자라면 먼저 머리를 숙여 나라와 백성을 지킬 수 있습니다. 충성스러운 신하는 따르지 않을 수 있습니다.</p>
    <div class="line">${ok.vassal?`<button data-sb="vassal">⛓ 속국이 되겠다고 청하기 <small>약 ${Math.round(submitOdds(n,'vassal')*100)}%</small></button>`:''}${ok.annex?`<button class="danger" data-sb="annex">👑 나라를 바치기 <small>약 ${Math.round(submitOdds(n,'annex')*100)}%</small></button>`:''}</div>`;
  box.insertBefore(d,box.querySelector('.modal-btns')||null);d.querySelectorAll('[data-sb]').forEach(b=>b.onclick=()=>{closeModal();submitTo(n,b.dataset.sb);});};}

// ---------- 여러 고을이 함께 떨어져 나가기 (플레이어의 거사 · 컴퓨터 태수들의 연합 모반이 같이 쓴다) ----------
// 떨어져 나가기 전에 고을마다 「따를 병사의 몫 f」와 「따르지 않는 우리 인물 loy」를 적어 둔다
function rebelSnap(r,f,keep){return {r,f,l:r.loyalty,loy:G.officers.filter(o=>o.status==='active'&&o.nation===r.owner&&o.location===r.id&&!keep.has(o.id)&&!o.travel&&!o.marching)};}
// 충신들이 물러날 곳: 맞닿은 옛 나라 고을 가운데 병력이 많은 곳, 없으면 가장 가까운 곳
function rebelRefuge(old,r){const near=neighborsOf(r.id).map(R).filter(x=>x.owner===old).sort((a,b)=>troopsSum(b.troops)-troopsSum(a.troops))[0];if(near)return near;
  return regionsOf(old).sort((a,b)=>hopsBetween(r.id,a.id,12)-hopsBetween(r.id,b.id,12))[0]||null;}
const NEW_GRACE=4;// 새 나라가 선 뒤 이만큼의 달 동안 옛 주인이 아닌 나라는 지켜본다
const graceFrom=(n,owner)=>{const N=G.nations[owner];return !!(N&&N.graceT>G.turn&&N.bornFrom!==n);};
function rebelApply(snaps,nm,old,fresh){const out=[],ids=new Set(snaps.map(s=>s.r.id)),ON=G.nations[old];
  for(const s of snaps){s.r.owner=nm;s.r.policy=null;s.r.vaultOwner=nm;}
  if(ON&&ids.has(ON.capital)){const rest=capNext(old);if(rest)ON.capital=rest.id;}
  if(fresh){const N=G.nations[nm];N.graceT=G.turn+NEW_GRACE;N.bornFrom=old;// 이미 오던 다른 나라 군대는 내분을 지켜보려고 돌아간다
    for(const m of G.marches.slice())if(ids.has(m.to)&&m.nation!==old&&m.nation!==nm&&!m.raid&&!isPlayer(m.nation)){cancelMarch(m);logMsg(`${m.nation}군은 ${R(m.to).displayName}의 내분을 듣고 군사를 돌려 지켜보기로 했다.`,'war');}}
  for(const s of snaps){const r=s.r,nb=rebelRefuge(old,r);if(!nb)continue;const loyT={};
    for(const k in r.troops){loyT[k]=Math.floor((r.troops[k]||0)*(1-s.f)/10)*10;r.troops[k]=Math.max(0,(r.troops[k]||0)-loyT[k]);}
    for(const o of s.loy){if(r.governor===o.id)r.governor=null;o.location=nb.id;}
    const lt=troopsSum(loyT);if(lt<50)continue;
    if(isPlayer(old)&&isKing()){for(const k in loyT)nb.troops[k]=(nb.troops[k]||0)+loyT[k];mergeUnits(nb,loyT);out.push({r,nb,lt,offs:s.loy.filter(o=>!o.king),back:true});continue;}// 내 나라면 병사만 물러나고, 되찾을지는 내가 정한다
    const offs=s.loy.filter(o=>!o.king&&o.id!==G.me&&!(o.injured>0)).sort((a,b)=>ST(b,'lead')-ST(a,'lead')).slice(0,4);for(const o of offs){o.marching=true;o.busy=true;}
    const d=clampN(hopsBetween(nb.id,r.id),1,4);
    G.marches.push({id:++G.seq,nation:old,from:nb.id,to:r.id,troops:loyT,officers:offs.map(o=>o.id),train:r.train||50,gear:{},delay:d,food:Math.max(600,lt),via:[nb.id],turn:G.turn});out.push({r,nb,lt,offs,m:G.marches[G.marches.length-1]});}
  if(typeof MV!=='undefined')MV.overlayKey='';return out;}
const rebelBackText=out=>out.length>2?`모두 ${out.length}곳에서 따르지 않은 병사 ${fmt(out.reduce((s,x)=>s+x.lt,0))}명이 ${out[0].back?'이웃 고을로 물러나 왔다':'물러났다가 곧 되치러 온다'}`:out.map(x=>{const who=`병사 ${fmt(x.lt)}명${x.offs.length?`과 ${x.offs.map(o=>o.name).join('·')}`:''}`;
  return x.back?`${x.r.displayName}에서 ${cJo(who,'이','가')} ${wRo(x.nb.displayName)} 물러나 왔다`:`${x.r.displayName}에서 따르지 않은 ${cJo(who,'이','가')} ${wRo(x.nb.displayName)} 물러났다가 ${x.m.delay<=1?'다음 달':x.m.delay+'달 뒤'} 되치러 온다`;}).join('. ');
const govFollow=(o,g)=>clampN(.5+(ST(o,'lead')-60)/200+(ST(o,'cha')-60)/250+(50-g.loyalty)/200,.25,.9);// 태수가 제 고을 병사를 얼마나 데리고 일어나나

// 컴퓨터 태수의 독립: 뜻이 맞는 태수들과 함께, 민심이 바닥인 이웃 고을까지
governorRise=function(r,g,old){const ON=G.nations[old],bad=x=>x.owner===old&&x.id!==r.id&&x.id!==(ON&&ON.capital)&&x.id!==myRegionId();
  const fel=regionsOf(old).filter(bad).map(x=>({x,o:x.governor&&OFF(x.governor)})).filter(({x,o})=>o&&!o.king&&o.id!==G.me&&o.status==='active'&&o.nation===old&&o.location===x.id&&!o.marching&&!o.travel&&hopsBetween(r.id,x.id)<=4&&
    ((o.loyalty<45&&(bondOf(g,o)>=25||o.loyalty<30))||(o.loyalty<60&&bondOf(g,o)>=55))).sort((a,b)=>a.o.loyalty-b.o.loyalty).slice(0,5);
  const core=new Set([r.id,...fel.map(q=>q.x.id)]),hb=homeBase(r,g),keep=new Set([g.id,...fel.map(q=>q.o.id),...hb.fol.map(x=>x.id)]),hl=r.loyalty;
  const mob=regionsOf(old).filter(x=>bad(x)&&!core.has(x.id)&&x.loyalty<30&&neighborsOf(x.id).some(i=>core.has(i))).slice(0,2);
  const snaps=[rebelSnap(r,Math.min(.95,govFollow(g,r)+(hb.strong?.15:0)),keep),...fel.map(q=>rebelSnap(q.x,govFollow(q.o,q.x),keep)),...mob.map(x=>rebelSnap(x,.6,keep))];
  const nm=foundNation(r,g,fel.length?`${fel.map(q=>q.x.displayName+' 태수 '+q.o.name).join('·')}${cJo(fel[fel.length-1].o.name,'과','와').slice(fel[fel.length-1].o.name.length)} 손잡고 독립을 선언하며`:hb.strong?'백성과 따르는 이들의 뜻을 모아 독립을 선언하고':'왕을 더는 섬길 수 없다며 독립을 선언하고');homeRally(r,g,hb,nm,hl,old);
  for(const q of fel){q.o.nation=nm;q.o.loyalty=Math.max(72,q.o.loyalty);q.o.rank=null;addBond(g,q.o,8);}
  const out=rebelApply(snaps,nm,old,true);for(const x of mob)x.governor=null;const mil=militiaJoin([{o:g,r,l:snaps[0].l},...fel.map((q,i)=>({o:q.o,r:q.x,l:snaps[i+1].l}))],nm,kingOf(old));if(mil)logMsg(`🌾 ${mil}.`,isPlayer(old)?'big':'war');
  if(ON){ON.relations[nm]=-80;G.nations[nm].relations[old]=-80;}
  const more=[...fel.map(q=>q.x.displayName),...mob.map(x=>x.displayName)];
  if(more.length)logMsg(`✊ 연합 모반! ${more.join('·')}도 함께 일어나 「${nm}」에 들어갔다 (모두 ${more.length+1}곳).`,isPlayer(old)?'big':'war');
  if(out.length&&isPlayer(old))logMsg(`${rebelBackText(out)}.`,'war');return nm;};

// ---------- 신하: 모반 도모 — 동지를 끌어들이고, 모이면 거사 ----------
const plotOf=()=>{const p=G.plot,me=meOf();if(!p||!me||p.by!==me.id||me.nation!==p.nation||me.status!=='active'){if(p&&(!me||p.by!==me.id||me.nation!==p.nation))G.plot=null;return null;}return p;};
const canPlot=()=>{const me=meOf();return !!(me&&me.status==='active'&&!me.king&&!isWander()&&G.nations[G.player]&&!G.nations[G.player].wander&&realNation(G.player));};
function plotJoinOdds(o){const me=meOf(),n=me.nation;let p=.08+(60-o.loyalty)/(o.loyalty>60?110:80)+bondOf(me,o)/110-feudOf(me,o)/60+grudgeOf(o,n)/70+(ST(me,'cha')-60)/200+((me.fame||0)/500);
  if(typeof kinOf==='function'&&kinOf(me).includes(o))p+=.25;if(o.king)p=0;return clampN(p,.02,.9);}
const plotGovOf=(o,rid)=>G.regions.find(r=>r.governor===o.id&&r.owner===o.nation&&r.id!==rid)||null;// 그가 태수로 있는 다른 고을
function plotTravel(o,rid){if(o.location===rid||plotGovOf(o,rid))return 0;return Math.min(6,hopsBetween(o.location,rid));}
const plotRiskOf=o=>.04+o.loyalty/600+(bondOf(meOf(),o)<20?.04:0);// 거절당했을 때 늘어나는 들킬 위험
const plotCost=n=>apOf('plotInvite')+Math.ceil(Math.max(0,n-4)/3);// 4명까지 기본, 그다음은 세 명마다 행동력 1
const PLOT_SORTS={odds:'포섭 확률 순',bond:'친밀 높은 순',loyal:'충성 낮은 순',near:'가까운 고을 순',region:'지역별',gov:'태수 먼저'};
function plotCands(){const p=plotOf(),me=meOf();if(!p)return [];const inP=new Set(p.members.map(m=>m.id)),ref=new Set(p.refused||[]);
  let l=officersOf(p.nation).filter(o=>o.status==='active'&&!o.king&&o.id!==me.id&&o.location&&!inP.has(o.id)&&!ref.has(o.id)).map(o=>({o,odds:plotJoinOdds(o),bond:bondOf(me,o),hops:hopsBetween(o.location,p.rid,12),gov:plotGovOf(o,p.rid)}));
  if(UI.plotGovOnly)l=l.filter(x=>x.gov);const k=UI.plotSort||'odds',by=(a,b)=>b.odds-a.odds;
  const f={odds:by,bond:(a,b)=>b.bond-a.bond||by(a,b),loyal:(a,b)=>a.o.loyalty-b.o.loyalty||by(a,b),near:(a,b)=>a.hops-b.hops||by(a,b),region:(a,b)=>a.hops-b.hops||townSort(a.o,b.o)||by(a,b),gov:(a,b)=>!!b.gov-!!a.gov||by(a,b)}[k]||by;return l.sort(f);}
function plotStart(mode,to){if(!canPlot())return toast('지금은 모의할 수 없습니다');const me=meOf(),r=R(me.location);if(!r||r.owner!==me.nation)return toast('우리 나라 고을에 있어야 합니다');
  G.plot={by:me.id,nation:me.nation,mode,to:mode==='defect'?to:null,rid:r.id,members:[],refused:[],exposure:0,start:G.turn};toast(`🤫 ${r.displayName}에서 몰래 일을 꾸미기 시작했다`);renderPlace();}
function plotInvite(ids){const p=plotOf(),N=G.nations[G.player],me=meOf();if(!p)return {ok:false,msg:'모의 중인 거사가 없습니다'};
  ids=ids.filter(id=>{const o=OFF(id);return o&&o.status==='active'&&o.nation===p.nation&&!p.members.some(m=>m.id===id);});if(!ids.length)return {ok:false,msg:'포섭할 사람을 고르세요'};
  const cost=plotCost(ids.length);if(usesAP(G.player)&&N.ap<cost)return {ok:false,msg:`${ids.length}명을 포섭하려면 행동력이 ${cost} 필요합니다 (남은 ${N.ap})`};if(usesAP(G.player))N.ap-=cost;
  const yes=[],no=[];for(const id of ids){const o=OFF(id);
    if(Math.random()<plotJoinOdds(o)){const g=plotGovOf(o,p.rid),t=plotTravel(o,p.rid);p.members.push({id,due:G.turn+t,gov:g?g.id:null,arrived:t===0});addBond(me,o,4);yes.push({n:o.name,d:g?`${g.displayName}에서 함께 일어남`:t?`${t}달 뒤 도착`:''});}
    else{p.refused.push(id);p.exposure+=plotRiskOf(o);no.push(o.name);}}
  const msg=`🤫 ${yes.length?`${cJo(yes.map(y=>y.n).join('·'),'이','가')} 뜻을 같이하기로 했다${yes.some(y=>y.d)?` (${yes.filter(y=>y.d).map(y=>y.n+' '+y.d).join(', ')})`:''}`:'아무도 뜻을 같이하지 않았다'}${no.length?`. ${cJo(no.join('·'),'은','는')} 고개를 저었다 — 입을 다물지는 알 수 없다`:''}.`;
  return {ok:yes.length>0,msg};}
const plotChecked=()=>[...document.querySelectorAll('input[data-inv="plot"]:checked')].map(x=>+x.value);// 목록 창에서 고른 사람
const plotRiskText=ids=>`거절 시 발각 위험 약 +${Math.round(ids.map(OFF).filter(Boolean).reduce((s,o)=>s+(1-plotJoinOdds(o))*plotRiskOf(o),0)*100)}%`;
function plotGoInvite(){const r=plotInvite([...pickSel('plot')]);if(!/행동력이/.test(r.msg))pickSel('plot').clear();toast(r.msg,6000);refreshAll();renderPlace();}
const plotOddsTag=v=>`<b style="color:${v>=.6?'#9fd68a':v>=.3?'#ffd36b':'#ff9a8a'}">${Math.round(v*100)}%</b>`;
const plotInfo=(me,o,gov,rid)=>{const t=plotTravel(o,rid);return `충성 ${Math.round(o.loyalty)} · ${relWord(me,o)} · ${gov?`🏯 ${esc(gov.displayName)} 태수 (병력 ${fmt(troopsSum(gov.troops))}) — 해당 고을에서 거사 동참`:t?`${esc(R(o.location).displayName)} · <span style="color:#ffd36b">이동 ${t}개월</span>`:`${esc(R(o.location).displayName)} · 이 고을`}`;};
function plotMap(){if(!plotOf())return;UI.plotGovOnly=false;pickByMap('포섭할 인물이 있는 고을',plotCands().map(x=>x.o),(id,back)=>plotPick(id,back));}
function plotPick(rid,back){const p=plotOf(),me=meOf(),sel=new Set(pickSel('plot')),done=()=>{UI.plotGovOnly=false;if(back)back();else{closeModal();renderPlace();}};if(!p)return;
  const draw=()=>{const c=plotCands().filter(x=>rid==null||x.o.location===rid);modal(`<div class="modal-head"><h2>🤫 ${rid==null?'동지 추가':`${esc(R(rid).displayName)}에 있는 사람 ${c.length}명`}</h2><button id="pk-no">닫기</button></div><div class="line" style="gap:8px;align-items:center;flex-wrap:wrap"><label class="small rel-sort">정렬 <select id="pk-sort">${Object.entries(PLOT_SORTS).map(([k,v])=>`<option value="${k}"${(UI.plotSort||'odds')===k?' selected':''}>${v}</option>`).join('')}</select></label><label class="small"><input type="checkbox" id="pk-gov" ${UI.plotGovOnly?'checked':''}> 태수만</label><span class="small muted">누르거나 끌어서 고릅니다</span><button class="small" id="pk-map" style="margin-left:auto">🗺 ${rid==null?'지도에서 고르기':'다른 고을 고르기'}</button></div>
      ${c.length?`<div class="ev-pick">${c.map(({o,odds,gov})=>`<label class="ev-p"><input type="checkbox" data-inv="plot" value="${o.id}"${sel.has(o.id)?' checked':''}> ${portraitHTML(o,26)} <span><b>${esc(o.name)}</b> ${plotOddsTag(odds)} ${personaTag(o)} ${compatTag(me,o)}<br><small class="muted">${plotInfo(me,o,gov,p.rid)}</small></span></label>`).join('')}</div>`:'<p class="small muted">포섭할 인물이 없습니다.</p>'}
      <div class="modal-btns"><span class="small muted" id="inv-n-plot" style="margin-right:auto;align-self:center"></span><button class="primary" id="pk-ok">추가하기</button></div>`,box=>{
      // 「태수만」으로 가려진 사람의 선택은 그대로 둔다
      const read=()=>box.querySelectorAll('input[data-inv]').forEach(x=>x.checked?sel.add(+x.value):sel.delete(+x.value));
      box.querySelector('#pk-sort').onchange=e=>{read();UI.plotSort=e.target.value;draw();};box.querySelector('#pk-gov').onchange=e=>{read();UI.plotGovOnly=e.target.checked;draw();};box.querySelector('#pk-no').onclick=done;
      box.querySelector('#pk-map').onclick=()=>{read();UI.pkSel.plot=sel;closeModal();plotMap();};box.querySelector('#pk-ok').onclick=()=>{read();UI.pkSel.plot=sel;done();};plotCountUpd();});};draw();}
async function plotDrop(){if(await sureAsk('🤫 모의 그만두기','모의를 그만둘까요? 모은 동지도 흩어집니다.','모의를 그만두기')){G.plot=null;renderPlace();}}
function plotCountUpd(){const ids=plotChecked(),el=$('inv-n-plot');if(el)el.textContent=ids.length?`${ids.length}명 · 행동력 ${plotCost(ids.length)} · ${plotRiskText(ids)}`:'고른 사람 없음';}
// 따를 병사의 몫
function plotFollow(p){const me=meOf(),r=R(p.rid),arr=p.members.filter(m=>m.arrived&&!m.gov).map(m=>OFF(m.id)).filter(Boolean);const isGov=r.governor===me.id;
  const lead=arr.reduce((s,o)=>s+ST(o,'lead'),ST(me,'lead'))/(arr.length+1);
  return clampN(.2+(isGov?.25:(r.governor&&!p.members.some(m=>m.id===r.governor)?-.1:0))+arr.length*.07+(ST(me,'cha')-60)/200+(lead-60)/250+(50-r.loyalty)/200,.12,.88);}
function plotMonthly(){const p=G.plot;if(!p)return;const me=OFF(p.by);if(!me||me.status!=='active'||me.nation!==p.nation){G.plot=null;return;}
  if(R(p.rid).owner!==p.nation){G.plot=null;logMsg(`🤫 ${cJo(R(p.rid).displayName,'이','가')} 남의 땅이 되어 꾸미던 일이 흐지부지되었다.`,'event');return;}
  for(const m of p.members){const o=OFF(m.id);if(!o||o.status!=='active'||o.nation!==p.nation){m.gone=true;continue;}
    if(m.gov){const g=R(m.gov);if(g.owner===p.nation&&g.governor===o.id)continue;m.gov=null;m.arrived=false;m.due=G.turn+Math.min(6,hopsBetween(o.location,p.rid));}// 태수 자리를 잃은 동지는 거사할 곳으로 온다
    if(m.arrived&&o.location!==p.rid&&!o.marching&&!o.travel){m.arrived=false;m.due=G.turn+Math.min(6,hopsBetween(o.location,p.rid));}// 다른 고을로 불려 간 동지
    if(!m.arrived&&G.turn>=m.due&&!o.marching&&!o.travel){const was=o.location;o.location=p.rid;m.arrived=true;if(was!==p.rid)logMsg(`🤫 ${cJo(o.name,'이','가')} 남몰래 ${wRo(R(p.rid).displayName)} 와서 때를 기다린다.`,'event');}}
  p.members=p.members.filter(m=>!m.gone);p.exposure+=.03+p.members.length*.01;
  if(p.exposure>=1||Math.random()<p.exposure*.12){G.plotExposed=true;}}
async function plotExposedFlow(){if(!G.plotExposed)return;G.plotExposed=false;const p=plotOf();if(!p)return;const me=meOf(),k=kingOf(p.nation),here=me.location===p.rid&&!me.travel&&!me.marching,govs=p.members.filter(m=>m.gov).length;
  const v=await ask('⚠ 모반이 들통났다',`<p>${k?esc(k.name):'왕'}의 귀에 내가 일을 꾸민다는 말이 들어갔다! 군사들이 나를 잡으러 온다.</p><ul class="small"><li><b>지금 거사</b>: 모인 동지${govs?`와 태수 ${govs}명이`:'와'} 함께 바로 들고일어납니다${here?'':' (거사할 고을에 있어야 함)'}.</li><li><b>달아난다</b>: 벼슬을 버리고 방랑군이 됩니다.</li><li><b>엎드려 빈다</b>: 관등·태수 자리·공적을 모두 잃고, 동지들의 충성도 흔들립니다.</li></ul>`,
    [{label:'🙇 엎드려 빈다',value:'beg'},{label:'🚶 달아난다',value:'flee'},...(here?[{label:'✊ 지금 거사',value:'rise',cls:'primary'}]:[])]);
  if(v==='rise'){const r=plotRise(true);toast(r.msg,6000);}
  else if(v==='flee'){G.plot=null;leaveToWander('모반이 들통나자');toast('🏕 방랑군이 되었습니다',4000);}
  else{G.plot=null;me.merit=0;me.rank=ranksOf(me.nation)[ranksOf(me.nation).length-1].id;for(const r of G.regions)if(r.governor===me.id)r.governor=null;G.favor=Math.max(0,(G.favor==null?50:G.favor)-35);
    for(const m of p.members){const o=OFF(m.id);if(o)o.loyalty=Math.max(0,o.loyalty-10);}logMsg(`🙇 ${cJo(me.name,'이','가')} 모반을 들켜 엎드려 빌었다. 관등과 자리를 모두 잃었다.`,'big');}
  refreshAll();}
// 함께 일어날 태수들 (거사할 때 아직 그 고을을 쥐고 있는 사람만)
function plotGovs(p){return p.members.filter(m=>m.gov).map(m=>({o:OFF(m.id),g:R(m.gov)})).filter(({o,g})=>o&&g&&o.status==='active'&&o.nation===p.nation&&g.owner===p.nation&&g.governor===o.id&&!o.marching&&!o.travel);}
// 거사: 독립(새 나라) 또는 다른 나라에 고을을 들고 붙는다. 고을마다 따르지 않은 병사·인물이 이웃 고을로 물러나 되치러 온다
function plotRise(forced){const p=plotOf(),N=G.nations[G.player],me=meOf();if(!p)return {ok:false,msg:'모의 중인 거사가 없습니다'};const r=R(p.rid),old=p.nation;
  if(me.location!==r.id||me.travel||me.marching)return {ok:false,msg:`${r.displayName}에 있어야 일어설 수 있습니다`};if(r.owner!==old)return {ok:false,msg:'그 고을이 이미 우리 나라 땅이 아닙니다'};
  if(r.id===G.nations[old].capital&&!forced&&p.members.filter(m=>m.arrived).length<3)return {ok:false,msg:'도읍에서 일어서려면 동지가 3명은 모여 있어야 합니다'};
  if(!forced){if(usesAP(G.player)&&N.ap<apOf('plotRise'))return {ok:false,msg:`행동력이 ${apOf('plotRise')} 필요합니다`};if(usesAP(G.player))N.ap-=apOf('plotRise');}
  const f=plotFollow(p),govs=plotGovs(p),mem=p.members.filter(m=>m.arrived&&!m.gov).map(m=>OFF(m.id)).filter(o=>o&&o.status==='active'&&o.nation===old&&o.location===r.id&&!o.marching&&!o.travel);
  const keep=new Set([me.id,...mem.map(o=>o.id),...govs.map(q=>q.o.id)]);const snaps=[rebelSnap(r,f,keep),...govs.map(q=>rebelSnap(q.g,govFollow(q.o,q.g),keep))];
  const why=`${mem.length+govs.length?`동지 ${mem.length+govs.length}명과 함께 `:''}들고일어나`,defect=p.mode==='defect'&&realNation(p.to);let nm;
  if(defect){nm=p.to;r.owner=nm;r.governor=me.id;me.nation=nm;me.rank=null;me.loyalty=100;G.player=nm;G.role=me.role==='책사'?'strategist':'general';G.favor=65;
    delete G.nations[old].treaties[nm];delete G.nations[nm].treaties[old];logMsg(`✊ ${cJo(me.name,'이','가')} ${why} 영지 ${cJo(r.displayName,'과','와')} 함께 ${nm}에 귀순했다!`,'big');}
  else{nm=secedeRegion(r,me,rebelName(r),why);G.player=nm;G.role='king';}
  for(const o of mem){o.nation=nm;o.location=r.id;o.loyalty=Math.max(75,o.loyalty);o.rank=null;o.busy=false;addBond(me,o,10);}
  for(const {o} of govs){o.nation=nm;o.loyalty=Math.max(75,o.loyalty);o.rank=null;o.busy=false;addBond(me,o,10);}
  G.nations[old].relations[nm]=-90;G.nations[nm].relations[old]=-90;const out=rebelApply(snaps,nm,old,!defect),mil=militiaJoin([{o:me,r,l:snaps[0].l},...govs.map((q,i)=>({o:q.o,r:q.g,l:snaps[i+1].l}))],nm,kingOf(old));
  bindNation&&bindNation(nm);refillAP(nm);G.plot=null;
  const msg=`✊ 거사! ${r.displayName}의 병사 ${Math.round(f*100)}%(${fmt(troopsSum(r.troops))}명)가 따랐다.${govs.length?` ${govs.map(q=>`${q.g.displayName}(${q.o.name})`).join('·')}에서도 함께 일어섰다.`:''}${mil?` ${mil}.`:''}${out.length?' '+rebelBackText(out)+'!':''}`;logMsg(msg,'big');refreshAll();return {ok:true,msg};}
function plotHTML(r){if(!canPlot())return '';const p=plotOf(),me=meOf();
  if(!p){const foes=[...nationNeighbors(me.nation)].filter(n=>n!==me.nation);
    return `<div class="cmd"><h4>🗡 모반 모의 <span class="small">은밀히 동지를 모아 거사</span></h4><p class="small muted">${esc(R(me.location).displayName)}에서 은밀히 거사를 준비합니다. 동지를 포섭할수록 발각 위험이 커지며, 태수를 포섭하면 해당 고을도 거사에 동참합니다.</p>
      <div class="pl-way"><span><b>독립 건국</b><small>내 나라를 세웁니다</small></span><button onclick="plotStart('indep')">✊ 독립 건국</button></div>${foes.length?`<div class="pl-way"><span><b>영지와 함께 귀순</b><small>고을을 들고 다른 나라로 갑니다</small></span><label>귀순할 나라 <select id="pl-to">${foes.map(n=>`<option>${esc(n)}</option>`).join('')}</select></label><button onclick="plotStart('defect',$('pl-to').value)">🏳 귀순</button></div>`:''}</div>`;}
  const r0=R(p.rid),c=plotCands(),arr=p.members.filter(m=>m.arrived&&!m.gov).length,f=plotFollow(p),risk=Math.min(100,Math.round(p.exposure*100)),govs=plotGovs(p),sel=pickSel('plot'),N=G.nations[G.player];for(const id of [...sel])if(!c.some(x=>x.o.id===id))sel.delete(id);const on=c.filter(x=>sel.has(x.o.id)),pc=plotCost(Math.max(1,on.length));
  const men=Math.round(troopsSum(r0.troops)*f+govs.reduce((s,q)=>s+troopsSum(q.g.troops)*govFollow(q.o,q.g),0));
  const mrow=m=>{const o=OFF(m.id);return o?`<div class="small">· <b>${esc(o.name)}</b> <span class="muted">${m.gov?`${esc(R(m.gov).displayName)}에서 거사 동참 (병력 ${fmt(troopsSum(R(m.gov).troops))})`:m.arrived?'도착함':`${Math.max(1,m.due-G.turn)}달 뒤 도착`}</span></div>`:'';};
  return `<div class="cmd" style="border-color:#c96a4a"><h4>🗡 모반 모의 — ${p.mode==='defect'?`${esc(p.to)}에 귀순`:'독립 건국'} <span class="small">거사할 곳 ${esc(r0.displayName)}</span></h4>
    <div class="small">발각 위험 <b style="color:${risk>=60?'#ff8a7a':risk>=30?'#ffd36b':'#9fd68a'}">${risk}%</b> · 동지 ${p.members.length}명 (모임 ${arr}명) · 함께 일어날 고을 <b>${govs.length+1}곳</b> · 따를 병사 약 <b>${fmt(Math.round(men/10)*10)}명</b> (이 고을 ${Math.round(f*100)}%)${(m=>m>=50?` · ${uic('pmMilitia')}의병 약 <b>${fmt(m)}명</b>`:'')([[me,r0],...govs.map(q=>[q.o,q.g])].reduce((s,[o,g])=>s+militiaSize(o,g,kingOf(p.nation)),0))}</div>
    <div class="small muted">${uic('pmMilitia')} 내 민심도 ${Math.round(pubOf(me))} — ${militiaWord(me)}. 주막에서 백성을 접대하거나 진휼하면 오릅니다.</div>
    ${p.members.map(mrow).join('')}
    ${c.length?`<div class="pk-list">${on.map(({o,odds,gov})=>pickChip(o,`포섭 확률 ${plotOddsTag(odds)} · ${plotInfo(me,o,gov,p.rid)}`,`pickDrop('plot',${o.id})`)).join('')}<button class="pk-add" onclick="plotPick()">＋ 동지 추가</button></div><div class="small muted">${on.length?`${on.length}명 고름 · ${plotRiskText(on.map(x=>x.o.id))}`:`포섭 가능 인물 ${c.length}명`}</div>`:'<p class="small muted">포섭할 인물이 없습니다.</p>'}
    <div class="line" style="flex-wrap:wrap;gap:4px;margin-top:4px">${c.length?`<button id="plot-go" onclick="plotGoInvite()" ${!on.length||(usesAP(G.player)&&N.ap<pc)?'disabled':''}>🤫 동지 포섭 (행동력 ${pc})</button>`:''}<button class="danger" onclick="plotGoRise()" ${me.location!==p.rid?'disabled title="거사할 고을에 있어야 합니다"':''}>✊ 거사 일으키기 (행동력 ${apOf('plotRise')})</button><button class="small" onclick="plotDrop()">그만두기</button></div></div>`;}
function plotGoRise(){const r=plotRise();toast(r.msg,7000);if(!r.ok)return;const me=meOf();if(me&&R(me.location).owner===G.player)renderPlace();else enterStrategy();}
// 전략 지도: 도모하는 동안 함께 일어날 고을에 붉은 고리
{const _mr2=mapRender;mapRender=function(dt){_mr2(dt);try{const p=G&&G.plot&&canPlot()?plotOf():null;if(!p||!MV.V)return;const ctx=MV.ctx,V=MV.V,q=1/V.s;ctx.save();ctx.setTransform(V.s,0,0,V.s,-V.x0*V.s,-V.y0*V.s);
  const mark=(id,t)=>{const P=MAP_DEF.regions[id-1];if(!P)return;ctx.strokeStyle='#ff5a3a';ctx.lineWidth=3*q;ctx.setLineDash([6*q,4*q]);ctx.beginPath();ctx.arc(P.x,P.y-8*q,24*q,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.font=`bold ${11*q}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(t).width+8*q;ctx.fillStyle='rgba(90,20,10,.92)';ctx.fillRect(P.x-w/2,P.y-46*q,w,15*q);ctx.fillStyle='#ffe2d6';ctx.fillText(t,P.x,P.y-38*q);};
  mark(p.rid,'거사할 곳');for(const {o,g} of plotGovs(p))mark(g.id,`함께: ${o.name}`);ctx.restore();}catch(e){}};}
// 내 집에 붙이기 · 매달 돌리기
{const _et2=endTurn;endTurn=async function(){const res=await _et2.apply(this,arguments);try{sstep(plotMonthly);}catch(e){console.error(e);}return res;};}


// ---------- 외교 목록: 속국·합병을 큰 단추 하나로 묶고, 누르면 세부 (요구하기 / 스스로 숙이기) ----------
function vassalOpts(n){const v=vassalOK(n),s=submitOK(n)||{},o=[];
  if(v.vassal)o.push({k:'vassal',ico:uic('dipVassal'),t:'속국 요구',d:`상대가 우리를 섬기며 조공을 바침 · 행동력 ${apOf('vassal')} · 가능성 약 ${Math.round(demandOdds(G.player,n,'vassal')*100)}% · 힘 ${v.ratio.toFixed(1)}배${demandWhyText(n,'vassal')}`});
  if(v.annex)o.push({k:'annex',ico:'👑',t:'합병 요구',d:`상대 나라를 통째로 우리에 합침 · 행동력 ${apOf('annex')} · 가능성 약 ${Math.round(demandOdds(G.player,n,'annex')*100)}%${demandWhyText(n,'annex')}`});
  if(s.vassal)o.push({k:'s-vassal',ico:uic('pmSubmit'),t:'속국이 되겠다고 청하기',d:`우리가 ${cJo(n,'을','를')} 섬기며 조공을 바침 · 행동력 ${apOf('submit')} · 받아들일 가능성 약 ${Math.round(submitOdds(n,'vassal')*100)}%`,warn:1});
  if(s.annex)o.push({k:'s-annex',ico:uic('pmGive'),t:'나라를 바치기',d:`우리 나라가 ${n}에 합쳐지고 나는 그 나라 신하가 됨 · 행동력 ${apOf('submit')} · 가능성 약 ${Math.round(submitOdds(n,'annex')*100)}%`,warn:1});return o;}
vassalBtns=function(n){return vassalOpts(n).length?`<button data-n="${n}" data-k="vsm" title="속국·합병 요구, 또는 스스로 숙이기">${uic('dipVassal')} 속국·합병</button>`:'';};
function vassalMenu(n){const o=vassalOpts(n);
  modal(`<div class="modal-head"><h2>⛓ ${esc(n)} — 속국·합병</h2><button onclick="diploDialog()">뒤로</button></div>
    ${o.filter(x=>!x.warn).length?'<h4>요구하기</h4>':''}<div class="nd-acts">${o.filter(x=>!x.warn).map(x=>`<button data-vk="${x.k}"><span>${x.ico}</span><b>${x.t}</b><small>${x.d}</small></button>`).join('')}</div>
    ${o.filter(x=>x.warn).length?'<h4 style="margin-top:10px">🙇 스스로 숙이기 <span class="small muted">충성스러운 신하는 따르지 않을 수 있음</span></h4>':''}<div class="nd-acts">${o.filter(x=>x.warn).map(x=>`<button class="danger" data-vk="${x.k}"><span>${x.ico}</span><b>${x.t}</b><small>${x.d}</small></button>`).join('')}</div>`,box=>{
    box.querySelectorAll('[data-vk]').forEach(b=>b.onclick=async()=>{const k=b.dataset.vk;if(k.startsWith('s-')){closeModal();await submitTo(n,k.slice(2));return;}
      if(ENVK[k])return envSendDialog(n,k,()=>vassalMenu(n));const res=diplomacy(G.player,n,k,0);toast(res.msg,3500);resSfx(res,'deal');logMsg(res.msg,'event');refreshAll();diploDialog();});});}
