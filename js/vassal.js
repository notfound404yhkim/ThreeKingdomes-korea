/* ==========================================================================
   속국·합병 외교
   - 큰 나라가 훨씬 약한 이웃에 「속국이 되라」 또는 「나라를 바쳐라(합병)」를 요구한다 (컴퓨터끼리, 컴퓨터→플레이어)
   - 플레이어도 외교 창에서 요구할 수 있다
   - 속국: 서로 치지 않고, 속국은 매달 종주국에 금전·식량을 바친다. 종주국이 약해지면 독립을 선언하기도 한다
   - 받아들여도 나라를 지키려는 충성스러운 태수·인재는 따르지 않는다: 고을을 들고 일어나 새 나라를 세우거나, 벼슬을 버리고 떠난다
   - 합병: 나라가 사라지고 고을과 인재가 큰 나라로 넘어간다. 플레이어 나라가 합병되면 나는 그 나라의 장수·책사로 남는다
   treaties[x] = {type:'속국', until:9999, lord:종주국, since:맺은 달}  (양쪽 같은 내용)
   ========================================================================== */
const VASSAL='속국';
function lordOf(n){const N=G.nations[n];if(!N)return null;for(const [x,t] of Object.entries(N.treaties||{}))if(t&&t.type===VASSAL&&t.lord===x)return x;return null;}
function vassalsOf(n){const N=G.nations[n];if(!N)return [];return Object.entries(N.treaties||{}).filter(([x,t])=>t&&t.type===VASSAL&&t.lord===n).map(([x])=>x);}
function treatyLabel(n,me=G.player){const t=treaty(me,n);if(t!==VASSAL)return t;return lordOf(n)===me?'우리 속국':'종주국 (우리가 속국)';}
function makeVassal(v,lord){const t={type:VASSAL,until:9999,lord,since:G.turn};G.nations[v].treaties[lord]=t;G.nations[lord].treaties[v]={...t};
  G.nations[v].relations[lord]=Math.max(G.nations[v].relations[lord]||0,15);G.nations[lord].relations[v]=Math.max(G.nations[lord].relations[v]||0,40);
  /* 속국은 종주국과 싸우는 나라와 맺은 동맹을 거둔다 */
  for(const [x,t] of Object.entries(G.nations[v].treaties))if(x!==lord&&t.type==='동맹'&&!treaty(lord,x)){delete G.nations[v].treaties[x];delete G.nations[x].treaties[v];}}
function vassalFree(v,lord,msg){delete G.nations[v].treaties[lord];delete G.nations[lord].treaties[v];
  G.nations[lord].relations[v]=clampN((G.nations[lord].relations[v]||0)-40,-100,100);if(msg)logMsg(msg,(v===G.player||lord===G.player)?'big':'war');}
/* 속국 관계를 「관계 파기」로 깨면: 독립 선언 (다른 나라의 신뢰는 떨어지지 않음) */
{const _bt=breakTreaty;breakTreaty=function(a,b){const t=G.nations[a]&&G.nations[a].treaties[b];
  if(t&&t.type===VASSAL){const v=t.lord===a?b:a,l=t.lord;vassalFree(v,l,v===a?`🏴 ${v}이(가) ${l}의 속국에서 벗어나 독립을 선언했다!`:`${l}이(가) 속국 ${v}을(를) 내쳤다.`);return;}
  return _bt.apply(this,arguments);};}

/* ---------- 받아들일 가능성 ---------- */
function overRatio(X,Y){return powerOf(X)/Math.max(1,powerOf(Y));}
// 두 나라 땅 사이의 걸음 수 (맞닿으면 1)
function nationGap(X,Y){const ys=new Set(regionsOf(Y).map(r=>r.id));let fr=regionsOf(X).map(r=>r.id);const seen=new Set(fr);
  for(let d=1;d<=12&&fr.length;d++){const nx=[];for(const id of fr)for(const q of neighborsOf(id)){if(ys.has(q))return d;if(!seen.has(q)){seen.add(q);nx.push(q);}}fr=nx;}return 99;}
// 요구를 물리칠 까닭: 멀리 떨어짐 · 든든한 동맹
function demandWhy(X,Y,kind){const gap=nationGap(X,Y),far=Math.min(kind==='annex'?.25:.35,Math.max(0,gap-2)*.07);
  const allies=Object.keys(G.nations).filter(z=>z!==X&&z!==Y&&G.nations[z].alive&&treaty(Y,z)==='동맹'&&lordOf(Y)!==z);
  const ap=allies.reduce((s,z)=>s+powerOf(z),0),ally=Math.min(.4,ap/Math.max(1,powerOf(X))*.35);
  return {gap,far,allies,ally};}
function demandOdds(X,Y,kind){const ratio=overRatio(X,Y),YN=G.nations[Y],rel=YN.relations[X]||0,ag=YN.aggro!=null?YN.aggro:.5,
  coming=G.marches.some(m=>m.nation===X&&R(m.to)&&R(m.to).owner===Y),fronts=[...nationNeighbors(Y)].filter(z=>z!==X&&!treaty(Y,z)).length;
  const envoy=X===G.player?((typeof nationSkill==='function'&&nationSkill(X,'envoy')?.08:0)+(typeof fameDiplo==='function'?fameDiplo()/150:0)):0;const W=demandWhy(X,Y,kind),why=W.far+W.ally;
  if(kind==='annex')return clampN(clampN((ratio-4.5)*.05+rel/250+(coming?.12:0)+(lordOf(Y)===X?.18:0)-ag*.15+(regionsOf(Y).length<=2?.08:0)+envoy,.02,.5)-why,.02,.5);
  return clampN(clampN((ratio-2)*.12+.05+rel/220+(coming?.2:0)+fronts*.06-ag*.15+envoy,.03,.8)-why,.03,.8);}

/* ---------- 따르지 않는 태수·인재 ---------- */
function rebelNameFor(base){let nm=base+' 부흥군';let k=2;while(G.nations[nm]&&G.nations[nm].alive)nm=base+' 부흥군 '+(k++);return nm;}
/* 한 고을이 떨어져 나가 새 나라가 된다 (foundNation과 같되 이름을 정한다) */
function secedeRegion(r,o,name,why){const old=r.owner,N=ensureNation(name,{desc:`${old}을(를) 지키려는 사람들이 세운 나라.`,aggro:.9});
  r.owner=name;N.capital=r.id;r.loyalty=Math.max(55,r.loyalty);r.order=Math.max(40,r.order-10);
  o.nation=name;o.king=true;o.role='왕';o.rank=null;o.loyalty=100;o.location=r.id;o.traitorTo=null;o.merit=Math.max(o.merit||0,40);N.ruler=o.id;r.governor=o.id;
  for(const x of G.officers)if(x.status==='active'&&x.nation===old&&x.location===r.id&&x!==o){const fl=regionsOf(old)[0];if(fl)x.location=fl.id;}
  if(G.nations[old]&&G.nations[old].capital===r.id){const rest=regionsOf(old);if(rest.length)G.nations[old].capital=rest.sort((a,b)=>b.pop-a.pop)[0].id;}
  ranksOf(name);logMsg(`✊ ${r.displayName}의 ${o.name}이(가) ${why} 「${name}」을(를) 세웠다!`,isPlayer(old)?'big':'war');if(typeof MV!=='undefined')MV.overlayKey='';return name;}
/* kind: 'vassal'(속국이 됨) | 'annex'(나라를 바침). 따르지 않은 사람들의 목록을 돌려준다 */
function dissentOf(Y,X,kind){const out=[];const cap=G.nations[Y].capital,annex=kind==='annex';
  const offs=officersOf(Y).filter(o=>o.status==='active'&&!o.king&&o.id!==G.me&&!o.marching&&!o.travel);
  let rise=0;const maxRise=Math.max(1,Math.floor(regionsOf(Y).length*(annex?.3:.2)));
  for(const o of offs.sort(()=>Math.random()-.5)){const loy=o.loyalty||60;
    /* 충성이 높을수록, 이름난 무장·매력 있는 인물일수록 나라를 넘기지 않으려 한다 */
    let p=(loy-74)/38+(o.famous?.08:0)+(ST(o,'war')>=78||ST(o,'cha')>=78?.06:0)+((o.grudge||{})[X]>=20?.15:0);if(p<=0)continue;
    p=Math.min(p*(annex?1:.45),annex?.55:.28);if(Math.random()>=p)continue;
    const r=R(o.location),gov=r&&r.governor===o.id&&r.owner===Y&&r.id!==cap;
    if(gov&&rise<maxRise&&troopsSum(r.troops)>=200&&(annex||Math.random()<.55)){
      const nm=secedeRegion(r,o,rebelNameFor(baseOf(Y)),annex?`「${Y}을(를) ${X}에 넘길 수 없다」며 고을을 들고 일어나`:`「${X}에 머리를 숙일 수 없다」며 고을을 들고 일어나`);
      G.nations[nm].relations[X]=-80;G.nations[X].relations[nm]=-80;G.nations[nm].relations[Y]=annex?0:-20;rise++;out.push({name:o.name,act:'rise',where:r.displayName,nation:nm});}
    else{if(r&&r.governor===o.id)r.governor=null;o.status='ronin';o.busy=false;
      G.ronin.push({name:o.name,role:o.role,base:baseOf(Y),location:o.location||pick(G.regions).id,stats:o.stats,age:o.age,sprite:o.sprite});
      out.push({name:o.name,act:'leave',where:r?r.displayName:''});logMsg(`🚶 ${o.name}이(가) ${annex?`${X}을(를) 섬길 수 없다`:`${X}의 속국이 된 것을 부끄러이 여겨`} 벼슬을 버리고 떠났다.`,isPlayer(Y)?'big':'');}}
  return out;}

/* ---------- 합병 ---------- */
function annexNation(Y,X){const ev=dissentOf(Y,X,'annex');const YN=G.nations[Y],rs=ranksOf(X),me=meOf(),wasMe=Y===G.player;
  for(const r of regionsOf(Y)){r.owner=X;r.loyalty=Math.max(20,r.loyalty-12);r.policy=null;const g=r.governor&&OFF(r.governor);if(g&&g.nation!==Y)r.governor=null;}
  for(const o of G.officers){if(o.nation!==Y)continue;if(o.status!=='active'){if(o.status==='captive')o.nation=X;continue;}
    const wasKing=o.king;o.nation=X;o.king=false;if(o.role==='왕')o.role=ST(o,'int')>ST(o,'war')?'책사':'장군';
    o.rank=rs[Math.min(rs.length-1,wasKing?1:Math.floor(rs.length/2))].id;o.loyalty=o===me?75:rint(45,70);o.busy=false;}
  for(const [x] of Object.entries(YN.treaties||{})){if(G.nations[x])delete G.nations[x].treaties[Y];}YN.treaties={};
  const XN=G.nations[X];if(YN._gold)XN._gold=(XN._gold||0)+YN._gold;if(YN._food)XN._food=(XN._food||0)+YN._food;YN._gold=0;YN._food=0;YN.alive=false;
  if(wasMe){G.player=X;G.role=me&&me.role==='책사'?'strategist':'general';G.favor=55;bindNation&&bindNation(X);if(typeof refillAP==='function')refillAP(X);}
  if(typeof MV!=='undefined')MV.overlayKey='';
  logMsg(`👑 ${Y}이(가) ${X}에 나라를 바쳐 합쳐졌다.${ev.length?` 따르지 않은 사람 ${ev.length}명.`:''}`,'big');return ev;}

/* ---------- 받아들임 ---------- */
function acceptDemand(X,Y,kind){if(kind==='annex')return {ev:annexNation(Y,X)};
  makeVassal(Y,X);const ev=dissentOf(Y,X,'vassal');logMsg(`⛓ ${Y}이(가) ${X}의 속국이 되었다.${ev.length?` 따르지 않은 사람 ${ev.length}명.`:''}`,isDiploLog(X,Y)?'big':'war');return {ev};}
function refuseDemand(X,Y,kind){const XN=G.nations[X];XN.relations[Y]=clampN((XN.relations[Y]||0)-(kind==='annex'?30:22),-100,100);G.nations[Y].relations[X]=clampN((G.nations[Y].relations[X]||0)-10,-100,100);
  if(treaty(X,Y)==='정전'){delete XN.treaties[Y];delete G.nations[Y].treaties[X];}
  /* 속국이 합병을 거부하면 종주국에서 떨어져 나갈 수 있다 */
  if(kind==='annex'&&lordOf(Y)===X&&Math.random()<.35)vassalFree(Y,X,`🏴 ${Y}이(가) ${X}의 합병 요구를 물리치고 독립을 선언했다!`);
  XN.overWrath={target:Y,until:G.turn+12};}
const dissentHTML=ev=>ev.length?`<div class="vs-ev"><b>따르지 않은 사람들</b>${ev.map(e=>`<div class="small">${e.act==='rise'?`✊ <b>${esc(e.name)}</b> — ${esc(e.where)}에서 「${esc(e.nation)}」을(를) 세움`:`🚶 <b>${esc(e.name)}</b> — 벼슬을 버리고 떠남${e.where?` (${esc(e.where)})`:''}`}</div>`).join('')}</div>`:'<p class="small muted">모두 뜻을 따랐습니다.</p>';

/* ---------- 컴퓨터 나라의 요구 ---------- */
function demand(X,Y,kind){
  /* 내가 장수·책사·태수: 왕(컴퓨터)이 정하고, 받아들이면 나는 따를지 고른다 */
  if(Y===G.player&&!isKing()){if(Math.random()<demandOdds(X,Y,kind)){const r=acceptDemand(X,Y,kind);G.pendingDiplo=G.pendingDiplo||[];G.pendingDiplo.push({from:X,kind:'follow',what:kind,old:Y,ev:r.ev});}
    else{refuseDemand(X,Y,kind);logMsg(`${kingOf(Y)?kingOf(Y).name:Y}이(가) ${X}의 ${kind==='annex'?'합병':'속국'} 요구를 물리쳤다.`,'war');}return;}
  if(Y===G.player&&isKing()){G.pendingDiplo=G.pendingDiplo||[];if(!G.pendingDiplo.some(d=>d.from===X))G.pendingDiplo.push({from:X,kind,ratio:overRatio(X,Y)});return;}
  if(Math.random()<demandOdds(X,Y,kind)){acceptDemand(X,Y,kind);}
  else{refuseDemand(X,Y,kind);if(isDiploLog(X,Y))logMsg(`${Y}이(가) ${X}의 ${kind==='annex'?'합병':'속국'} 요구를 물리쳤다.`,'war');}}
function overlordTurn(){
  /* 1) 조공과 독립 */
  for(const v of NATION_IDS){const N=G.nations[v];if(!N||!N.alive)continue;const L=lordOf(v);if(!L)continue;
    if(!realNation(L)||!realNation(v)){delete N.treaties[L];if(G.nations[L])delete G.nations[L].treaties[v];continue;}
    const regs=regionsOf(v).length,g=Math.max(0,Math.min(Math.floor(N.gold*.12),30+regs*18)),f=Math.max(0,Math.min(Math.floor(N.food*.05),regs*120));
    if(g){N.gold-=g;G.nations[L].gold+=g;}if(f){N.food-=f;G.nations[L].food+=f;}N.tribute={g,f,turn:G.turn};
    if(v!==G.player&&!(v===G.player)){const ratio=overRatio(L,v),rel=N.relations[L]||0;if((ratio<1.5||rel<-35)&&Math.random()<.06)vassalFree(v,L,`🏴 ${v}이(가) ${L}의 속국에서 벗어나 독립을 선언했다!`);}}
  /* 2) 요구 */
  for(const X of NATION_IDS){if(X===G.player||!realNation(X))continue;const XN=G.nations[X];if((XN.overT||0)>G.turn)continue;
    for(const v of vassalsOf(X)){const t=XN.treaties[v];if(G.turn-(t.since||0)>=24&&overRatio(X,v)>=3&&Math.random()<.06){demand(X,v,'annex');XN.overT=G.turn+8;break;}}
    if((XN.overT||0)>G.turn)continue;
    const cands=[...nationNeighbors(X)].filter(y=>{const t=treaty(X,y);return (!t||t==='정전')&&!lordOf(y)&&!vassalsOf(y).length&&!G.nations[y].wander;})
      .map(y=>({y,ratio:overRatio(X,y)})).filter(c=>c.ratio>=3).sort((a,b)=>b.ratio-a.ratio);
    if(!cands.length)continue;if(Math.random()>.035+.03*(XN.aggro!=null?XN.aggro:.5))continue;
    const c=cands[0],kind=c.ratio>=7&&regionsOf(c.y).length<=3?'annex':'vassal';demand(X,c.y,kind);XN.overT=G.turn+10;}}
{const _ad=aiDiplomacy;aiDiplomacy=function(){_ad.apply(this,arguments);try{overlordTurn();}catch(e){console.error(e);}};}

/* ---------- 플레이어가 받는 요구 ---------- */
{const _df=diploAskFlow;diploAskFlow=async function(){const list=G.pendingDiplo||[],mine=list.filter(d=>d.kind==='vassal'||d.kind==='annex'||d.kind==='follow');G.pendingDiplo=list.filter(d=>!mine.includes(d));
  for(const d of mine){if(d.kind==='follow'){await followAsk(d);continue;}const X=d.from;if(!realNation(X)||!G.nations[G.player]||G.nations[G.player].wander||!isKing())continue;if(d.kind==='vassal'&&lordOf(G.player)===X)continue;
    const k=kingOf(X),ratio=overRatio(X,G.player),annex=d.kind==='annex',ef=envFace(d);
    const head=`<div class="nd-head">${k?portraitHTML(k,56):''}<div><b style="color:${NATIONS[X].color}">${esc(X)}</b>의 사신이 거만하게 들어섭니다. <span class="small muted">(${esc(X)}의 힘은 우리의 약 <b>${ratio.toFixed(1)}배</b> · 관계 ${Math.round(G.nations[G.player].relations[X]||0)})</span></div></div>${envFaceHTML(ef)}`;
    const loyal=officersOf(G.player).filter(o=>o.status==='active'&&!o.king&&o.id!==G.me&&(o.loyalty||0)>=85).length;
    const body=annex?`<p>"${esc(X)}의 대왕께서 이르시기를, 이제 그대의 나라를 바치고 신하가 되라 하셨소. 그러면 그대와 백성의 목숨은 지켜 주겠소."</p>
        <ul class="small"><li>받아들이면 <b>나라가 ${esc(X)}에 합쳐지고</b>, 나는 ${esc(X)}의 신하(장수·책사)로 남아 계속합니다.</li><li>나라를 지키려는 충성스러운 태수·인재는 따르지 않고 <b>고을을 들고 일어나거나 떠날 수 있습니다</b> (충성 85 이상 ${loyal}명).</li><li>거절하면 ${esc(X)}와(과)의 관계가 크게 나빠지고 곧 쳐들어올 수 있습니다.</li></ul>`
      :`<p>"우리 대왕께 머리를 숙이고 해마다 조공을 바치시오. 그리하면 ${esc(X)}이(가) 그대의 나라를 건드리지 않겠소."</p>
        <ul class="small"><li>받아들이면 <b>${esc(X)}의 속국</b>: 서로 치지 않고, 매달 금전·식량 일부를 바칩니다. 나중에 외교 창의 「관계 파기」로 독립을 선언할 수 있습니다.</li><li>나라의 자존심을 꺾는 일이라 <b>일부 충성스러운 태수·인재가 따르지 않을 수 있습니다</b> (충성 85 이상 ${loyal}명).</li><li>거절하면 ${esc(X)}와(과)의 관계가 나빠지고 쳐들어올 수 있습니다.</li></ul>`;
    const v=await ask(annex?`👑 ${X}의 합병 요구`:`⛓ ${X}의 속국 요구`,head+body,[...envJailBtn(ef),{label:'거절한다',value:0},{label:annex?'나라를 바친다':'속국이 된다',value:1,cls:'primary'}]);
    if(v===-1){if(await envJailAsk(ef,X))envJailIn(ef,X,d.kind);else mine.push(d);continue;}
    if(v){const r=acceptDemand(X,G.player===X?null:G.player,d.kind);await ask(annex?'👑 나라를 바쳤습니다':'⛓ 속국이 되었습니다',`<p>${annex?`이제 ${esc(G.player)}의 ${esc(meOf().role)}입니다.`:`${esc(X)}에 매달 조공을 바칩니다.`}</p>${dissentHTML(r.ev)}`,[{label:'알겠다',value:1,cls:'primary'}]);}
    else{refuseDemand(X,G.player,d.kind);logMsg(`${X}의 ${annex?'합병':'속국'} 요구를 물리쳤다. ${X}이(가) 노하였다.`,'war');}}
  return _df.apply(this,arguments);};}
/* acceptDemand(X,Y) — 위에서 G.player===X인 경우는 없다 (플레이어가 받는 쪽) */

/* ---------- 플레이어가 요구하기 (외교 창) ---------- */
{const _dp=diplomacy;diplomacy=function(nation,target,kind,gift=0){if(kind!=='vassal'&&kind!=='annex')return _dp.apply(this,arguments);
  const A=G.nations[nation],B=G.nations[target];if(!B||!B.alive)return {ok:false,msg:'없는 나라'};
  const apc=typeof apOf==='function'?apOf(kind):1;if(usesAP(nation)&&A.ap<apc)return {ok:false,msg:`행동력이 ${apc} 필요합니다`};if(usesAP(nation))A.ap-=apc;
  const p=demandOdds(nation,target,kind);
  if(Math.random()<p){const r=acceptDemand(nation,target,kind);const n=r.ev.length;
    setTimeout(()=>ask(kind==='annex'?`👑 ${target}이(가) 나라를 바쳤습니다`:`⛓ ${target}이(가) 속국이 되었습니다`,dissentHTML(r.ev),[{label:'알겠다',value:1,cls:'primary'}]),50);
    return {ok:true,msg:kind==='annex'?`${target}이(가) 나라를 바쳐 우리에 합쳐졌다!${n?` (따르지 않은 사람 ${n}명)`:''}`:`${target}이(가) 우리의 속국이 되었다!${n?` (따르지 않은 사람 ${n}명)`:''}`};}
  refuseDemand(nation,target,kind);return {ok:false,msg:`${target}이(가) ${kind==='annex'?'합병':'속국'} 요구를 물리쳤다. 관계가 크게 나빠졌다.`};};}
function vassalOK(n){if(!realNation(n)||!G.nations[G.player]||G.nations[G.player].wander)return {vassal:false,annex:false,ratio:0};const t=treaty(G.player,n),r=overRatio(G.player,n),lord=lordOf(n);
  return {vassal:(!t||t==='정전')&&!lord&&!lordOf(G.player)&&!G.nations[n].wander,annex:t!=='동맹'&&(lord===G.player||(!t||t==='정전')&&r>=4)&&!lordOf(G.player)&&!G.nations[n].wander,ratio:r};}
function vassalBtns(n){const v=vassalOK(n);let h='';
  if(v.vassal)h+=` <button data-n="${n}" data-k="vassal" title="받아들일 가능성 약 ${Math.round(demandOdds(G.player,n,'vassal')*100)}% · 우리 힘 ${v.ratio.toFixed(1)}배${demandWhyText(n,'vassal').replace(/<br>/g,' ')}">⛓ 속국 요구</button>`;
  if(v.annex)h+=` <button data-n="${n}" data-k="annex" title="받아들일 가능성 약 ${Math.round(demandOdds(G.player,n,'annex')*100)}%${demandWhyText(n,'annex').replace(/<br>/g,' ')}">👑 합병 요구</button>`;return h;}
function demandWhyText(n,kind){const W=demandWhy(G.player,n,kind),t=[];if(W.far>0)t.push(`멀리 떨어짐(${W.gap>=99?'길 없음':W.gap+'걸음'}) −${Math.round(W.far*100)}%`);if(W.ally>0)t.push(`동맹 ${W.allies.join('·')} 믿음 −${Math.round(W.ally*100)}%`);return t.length?'<br>⚠ '+t.join(' · '):'';}
function vassalCards(n){const v=vassalOK(n);let h='';const tb=G.nations[n].tribute,lord=lordOf(n);
  if(v.vassal)h+=`<button data-a="vassal"><span>⛓</span><b>속국 요구</b><small>행동력 ${apOf('vassal')} · 가능성 약 ${Math.round(demandOdds(G.player,n,'vassal')*100)}% · 힘 ${v.ratio.toFixed(1)}배${demandWhyText(n,'vassal')}</small></button>`;
  if(v.annex)h+=`<button data-a="annex"><span>👑</span><b>합병 요구</b><small>행동력 ${apOf('annex')} · 가능성 약 ${Math.round(demandOdds(G.player,n,'annex')*100)}%${lord===G.player?' · 우리 속국':''}${demandWhyText(n,'annex')}</small></button>`;
  if(lord===G.player&&tb)h+=`<div class="small muted vs-tb">⛓ 매달 조공: 금전 ${fmt(tb.g)} · 식량 ${fmt(tb.f)}</div>`;
  if(lordOf(G.player)===n){const my=G.nations[G.player].tribute;h+=`<div class="small muted vs-tb">⛓ 우리가 매달 바침${my?`: 금전 ${fmt(my.g)} · 식량 ${fmt(my.f)}`:''} — 「관계 파기」 = 독립 선언</div>`;}
  return h;}

/* ==========================================================================
   고을 방침: Ctrl·Shift를 누른 채 누르면 여러 고을을 골라 한 번에 방침을 정한다
   ========================================================================== */
function delegBanner(){const o=UI.mapPick;if(!o||!o.deleg)return;const n=(o.multi||new Set()).size,b=$('pick-banner');
  b.innerHTML=`<span>🏯 <b>고을 방침</b> — 고을을 누르세요 <small class="muted">(Ctrl·Shift+누르기: 여러 곳)</small>${n?` · <b style="color:#9fe8a8">${n}곳 고름</b>`:''}</span>${n?`<button id="dg-multi" class="primary">✔ ${n}곳 방침 정하기</button><button id="dg-clear">지우기</button>`:''}<button id="pick-cancel">취소 (Esc)</button>`;
  $('pick-cancel').onclick=()=>UI.cancelPick();
  if(n){$('dg-multi').onclick=()=>{const ids=[...o.multi];UI.mapPick=null;MV.targets=null;MV.targetColor=null;b.hidden=true;delegPolicyModal(ids[0],ids);};$('dg-clear').onclick=()=>{o.multi.clear();delegBanner();};}}
{const _dm=delegMap;delegMap=function(){_dm.apply(this,arguments);if(UI.mapPick&&UI.mapPick.deleg){UI.mapPick.multi=new Set();delegBanner();}};}
{const _mc=UI.mapClick;UI.mapClick=function(id,e){const o=UI.mapPick;
  if(o&&o.deleg&&id&&o.valid.has(id)){const mod=e&&(e.ctrlKey||e.shiftKey||e.metaKey);o.multi=o.multi||new Set();
    if(mod){if(o.multi.has(id))o.multi.delete(id);else o.multi.add(id);delegBanner();return;}
    if(o.multi.size){o.multi.add(id);const ids=[...o.multi];UI.mapPick=null;MV.targets=null;MV.targetColor=null;$('pick-banner').hidden=true;delegPolicyModal(ids[0],ids);return;}}
  return _mc.apply(this,arguments);};}
{const _pm=delegPolicyModal;delegPolicyModal=function(id,ids){if(!ids||ids.length<2)return _pm(id);
  const regs=ids.map(R).filter(r=>r&&r.owner===G.player);if(!regs.length)return delegMap();const same=regs.every(r=>(r.policy||'balance')===(regs[0].policy||'balance'))?(regs[0].policy||'balance'):null;
  const cards=[...Object.entries(POLICIES),['manual','✋ 맡기지 않음']].map(([k,l])=>`<button class="dg-pol${same===k?' on':''}" data-p="${k}"><b>${l}</b><small>${k==='manual'?'상시 임무를 정한 인재만 일합니다':POLICY_DESC[k]}</small></button>`).join('');
  modal(`<h2>🏯 ${regs.length}곳에 같은 방침</h2><p class="small">${regs.map(r=>`<span class="dg-chip">${polIc(r)} ${esc(r.displayName)}</span>`).join(' ')}</p>
    <div class="dg-pols">${cards}</div><div class="modal-btns"><button id="dg-done">끝내기</button><button class="primary" id="dg-more">🗺 다른 고을 고르기</button></div>`,box=>{
    box.querySelectorAll('.dg-pol').forEach(b=>b.onclick=()=>{for(const r of regs)r.policy=b.dataset.p;toast(`${regs.length}곳: ${b.dataset.p==='manual'?'✋ 맡기지 않음':POLICIES[b.dataset.p]}`);closeModal();delegMap();});
    box.querySelector('#dg-done').onclick=()=>delegDone();box.querySelector('#dg-more').onclick=()=>{closeModal();delegMap();};});};}
/* 고른 고을에 초록 고리 */
{const _mr=mapRender;mapRender=function(dt){_mr(dt);try{const o=UI.mapPick;if(!o||!o.deleg||!o.multi||!o.multi.size||!MV.V)return;const ctx=MV.ctx,V=MV.V,q=1/V.s;ctx.setTransform(V.s,0,0,V.s,-V.x0*V.s,-V.y0*V.s);
  for(const id of o.multi){const P=MAP_DEF.regions[id-1];if(!P)continue;ctx.strokeStyle='#7dff9a';ctx.lineWidth=3*q;ctx.beginPath();ctx.arc(P.x,P.y-26*q,15*q,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle='#7dff9a';ctx.font=`bold ${12*q}px sans-serif`;ctx.textAlign='center';ctx.fillText('✔',P.x+13*q,P.y-38*q);}}catch(e){}};}

/* ---------- 내가 신하일 때: 왕이 속국·합병을 받아들이면 따를지 고른다 ---------- */
function leaveToWander(why){const me=meOf();if(!me)return;const old=G.player,name=makeWanderNation(me),N=G.nations[name];
  N._gold=200+ST(me,'cha')*3;N._food=1200;N.band=bandMix(Math.floor((80+ST(me,'cha')*2+ST(me,'lead'))/10)*10);
  const r0=R(me.location);if(r0&&r0.governor===me.id)r0.governor=null;
  const fol=officersOf(old).filter(o=>o!==me&&o.status==='active'&&!o.king&&o.location===me.location&&(bondOf(me,o)>=40||(typeof kinOf==='function'&&kinOf(me).includes(o)))).slice(0,2);
  for(const o of fol){const r=R(o.location);if(r&&r.governor===o.id)r.governor=null;o.nation=name;o.rank=null;o.king=false;o.loyalty=Math.max(70,o.loyalty||70);o.busy=false;}
  G.player=name;G.role='wander';refillAP(name);if(typeof MV!=='undefined')MV.overlayKey='';
  logMsg(`🚶 ${cJo(me.name,'이','가')} ${why} 벼슬을 버리고 ${fol.length?fol.map(o=>o.name).join('·')+'와(과) 함께 ':''}방랑군이 되었다.`,'big');return fol;}
function riseWithRegion(r,X,why,oldN){const me=meOf();const nm=secedeRegion(r,me,rebelNameFor(baseOf(oldN||G.player)),why);
  G.nations[nm].relations[X]=-80;G.nations[X].relations[nm]=-80;G.player=nm;G.role='king';bindNation&&bindNation(nm);refillAP(nm);if(typeof MV!=='undefined')MV.overlayKey='';return nm;}
async function followAsk(d){const me=meOf();if(!me||me.status!=='active')return;const X=d.from,annex=d.what==='annex',old=d.old,k=kingOf(annex?X:old);
  const gr=G.regions.find(r=>r.governor===me.id&&(r.owner===G.player));
  const head=`<div class="nd-head">${k?portraitHTML(k,56):''}<div>${annex?`<b>${esc(old)}</b>의 왕이 나라를 <b style="color:${NATIONS[X].color}">${esc(X)}</b>에 바쳤습니다.`:`<b>${esc(old)}</b>이(가) <b style="color:${NATIONS[X].color}">${esc(X)}</b>의 속국이 되었습니다.`}</div></div>`;
  const body=`<p>${annex?`이제 우리는 ${esc(X)}의 신하입니다. 나는 어떻게 할 것인가?`:`왕이 ${esc(X)}에 머리를 숙이고 조공을 바치기로 했습니다. 나는 어떻게 할 것인가?`}</p>${dissentHTML(d.ev||[])}
    <ul class="small"><li><b>따른다</b>: ${annex?`${esc(X)}의 ${esc(me.role)}(으)로 남습니다.`:'지금처럼 섬깁니다.'}</li>${gr?`<li><b>고을을 들고 일어선다</b>: 내가 맡은 <b>${esc(gr.displayName)}</b>(병력 ${fmt(troopsSum(gr.troops))})을(를) 들고 새 나라를 세워 왕이 됩니다. ${esc(X)}와(과) 싸우게 됩니다.</li>`:''}<li><b>떠난다</b>: 벼슬을 버리고 가까운 이들과 방랑군이 됩니다.</li></ul>`;
  const opts=[{label:'🚶 떠난다 (방랑군)',value:'leave'}];if(gr)opts.push({label:`✊ ${gr.displayName}을(를) 들고 일어선다`,value:'rise'});opts.push({label:'따른다',value:'follow',cls:'primary'});
  const v=await ask(annex?`👑 ${old}이(가) ${X}에 합쳐졌습니다`:`⛓ ${old}이(가) ${X}의 속국이 되었습니다`,head+body,opts);
  if(v==='rise'&&gr){const nm=riseWithRegion(gr,X,annex?`「${old}을(를) ${X}에 넘길 수 없다」며 ${gr.displayName}을(를) 들고 일어나`:`「${X}에 머리 숙일 수 없다」며 ${gr.displayName}을(를) 들고 일어나`,old);toast(`✊ 「${nm}」의 왕이 되었습니다`,4000);}
  else if(v==='leave'){leaveToWander(annex?`「${X}을(를) 섬길 수 없다」며`:`「${X}에 머리 숙인 나라는 섬길 수 없다」며`);toast('🏕 방랑군이 되었습니다',4000);}
  else logMsg(`${me.name}은(는) ${annex?X+'을(를) 섬기기로':'왕의 뜻을 따르기로'} 했다.`);
  refreshAll();}
