/* ==========================================================================
   버려진 고을: 민심이 낮은데 태수도 인재도 없는 고을은 난이 잦다
   - 방치도 neglect(r) 0~1: 돌보는 사람이 하나라도 있으면 0. 민심 50에서 0, 20 아래에서 1. 치안이 40 아래면 1.25배
   - 달마다: 도적 습격 / 의병 봉기(민심 40 아래, 수비군을 이기면 떨어져 나가 새 나라) / 떠돌이 무리가 생겨 반란을 노림
   - 컴퓨터 방랑군은 버려진 고을로 모여들고, 거기서는 더 쉽게 반란을 일으킨다 (wander.js aiWanderMonth)
   ========================================================================== */
const NG={bandit:.16,rise:.13,band:.05,bandMax:4,popup:2,foundGap:4};
function regionTended(r){return G.officers.some(o=>o.status==='active'&&o.nation===r.owner&&o.location===r.id&&!o.travel&&!o.marching);}
function neglect(r){if(!r||!realNation(r.owner)||r.loyalty>=50||regionTended(r))return 0;return clampN((50-r.loyalty)/30*(r.order<40?1.25:1),0,1);}
// 의병 봉기: 수비군보다 많으면 고을이 떨어져 나가고, 아니면 관아를 태우고 흩어진다
function neglectRise(r,g){const n=r.owner,N=G.nations[n],tot=troopsSum(r.troops),men=Math.round(r.pop*.02*(.5+g)/10)*10,mine=isPlayer(n);
  if(men>tot*1.1&&r.loyalty<30&&regionsOf(n).length>1&&G.turn-(N.ngT==null?-99:N.ngT)>=NG.foundGap&&Math.random()<.5){N.ngT=G.turn;r.troops=splitTroops(n,Math.max(100,Math.round(Math.min(men,tot+men*.5)/10)*10));foundNation(r,null,'돌보는 이 없는 고을의 의병을 이끌고');return 'found';}
  shave(r.troops,tot*Math.min(.25,.08+men/(tot+men+1)*.2));r.order=Math.max(0,r.order-12);r.damage=Math.min(.9,r.damage+.06);scarAdd(r,'riot',.7);
  if(mine)logMsg(`🔥 ${r.displayName}에서 의병 약 ${fmt(men)}명이 봉기했다! 돌보는 태수도 인재도 없어 관아가 불타고 병사가 다쳤다.`,'war');return 'rise';}
// 떠돌이 무리: 버려진 고을의 불만을 모아 방랑군이 생긴다
function neglectBand(r){const old=r.owner,used=new Set(G.officers.map(o=>o.name)),o=newOfficer(old,{name:makeName(homeKin(old,'백제'),used),role:'장군',stats:{lead:rint(50,75),war:rint(55,85),int:rint(30,65),pol:rint(30,60),cha:rint(50,80)},age:rint(24,42),loyalty:100,location:r.id});
  const nm=makeWanderNation(o),W=G.nations[nm];W.band=bandMix(10*rint(15,35));W._gold=200;W._food=800;W.bandTrain=40;
  if(isPlayer(old))logMsg(`🏕 ${r.displayName}에 ${cJo(o.name,'이','가')} 이끄는 방랑군이 나타났다. 돌보는 이 없는 고을의 불만을 모아 반란을 노린다.`,'war');return nm;}
function neglectMonthly(){const list=[];let pop=0,bands=NATION_IDS.filter(n=>!isHuman(n)&&G.nations[n]&&G.nations[n].alive&&G.nations[n].wander).length;
  for(const r of turnRegions().slice().sort(()=>Math.random()-.5)){const n=r.owner,N=G.nations[n];if(!N||N.capital===r.id||G.turn-(r.conqTurn==null?-99:r.conqTurn)<3)continue;const g=neglect(r);if(!g)continue;const mine=isPlayer(n);if(mine)list.push(r);
    if(r.loyalty<40&&Math.random()<NG.rise*g){neglectRise(r,g);continue;}
    if(bands<NG.bandMax&&Math.random()<NG.band*g){neglectBand(r);bands++;continue;}
    if((!mine||pop<NG.popup)&&Math.random()<.02+NG.bandit*g){if(mine)pop++;raidOccur(r);}}
  // 우리 고을은 넉 달에 한 번 모아서 알린다
  if(list.length&&(G.ngWarnT==null||G.turn-G.ngWarnT>=4)){G.ngWarnT=G.turn;const L=list.sort((a,b)=>a.loyalty-b.loyalty);logMsg(`⚠ 돌보는 태수도 인재도 없이 민심이 떨어진 고을: ${L.slice(0,4).map(r=>`${r.displayName}(민심 ${Math.round(r.loyalty)})`).join(' · ')}${L.length>4?` 외 ${L.length-4}곳`:''}. 도적·봉기·반란이 일어나기 쉽다.`,'war');}}
{const _ev=events;events=function(){const res=_ev.apply(this,arguments);try{neglectMonthly();}catch(e){console.error(e);}return res;};}
// 고을 정보: 버려진 고을이면 까닭과 위험을 보여 준다
function neglectNote(r){const g=neglect(r);if(!g||G.nations[r.owner].capital===r.id)return '';const w=g>=.66?'매우 높음':g>=.33?'높음':'있음';return `<div class="ng-note">⚠ <b>돌보는 사람이 없습니다</b> · 도적·봉기·반란 위험 <b>${w}</b><br><small>태수나 인재를 보내거나 민심을 50 이상으로 올리면 사라집니다.</small></div>`;}
// ==================== 충성이 낮은 인재의 반란: 성공하기 쉬운 곳을 골라 노린다 ====================
// 따르는 인물과 민심을 얻은 태수는 맡은 고을에서 독립한다(court.js). 그런 기반이 없는 태수와 다른 인재는 3고을 안의 빈 땅이나 허술한 고을을 재어 보고, 이길 만할 때만 일어선다
const RV={loy:38,hops:3,need:1.15,div:180,max:6};
const rebelMates=o=>officersOf(o.nation).filter(x=>x!==o&&!x.king&&!isMeAny(x.id)&&x.status==='active'&&x.location===o.location&&!x.travel&&!x.marching&&!G.regions.some(r=>r.governor===x.id)&&x.loyalty<60&&bondOf(o,x)>=30).slice(0,2);
// 태수의 제 고을 기반: 따르는 인물(친밀 30 이상)과 고을 민심, 태수 자신의 민심도. 튼튼하면 다른 곳을 노리지 않고 제 고을에서 일어선다 (court.js governorRise)
function homeBase(r,g){const fol=officersOf(g.nation).filter(x=>x!==g&&!x.king&&!isMeAny(x.id)&&x.status==='active'&&x.location===r.id&&!x.travel&&!x.marching&&bondOf(g,x)>=30&&x.loyalty<85),score=fol.length*.5+Math.max(0,(r.loyalty-45)/35)+Math.max(0,(pubOf(g)-45)/50);return {fol,score,strong:r.loyalty>=50&&(score>=1.4||fol.length>0&&score>=1)};}
// 제 고을에서 일어섰을 때: 따르는 인물은 물러나지 않고 새 나라에 남는다 (의병은 court.js militiaJoin)
function homeRally(r,g,hb,nm,loy0,old){r.loyalty=Math.max(r.loyalty,loy0);for(const x of hb.fol){x.nation=nm;x.location=r.id;x.rank=null;x.traitorTo=null;x.loyalty=Math.max(72,x.loyalty);}
  if(hb.fol.length)logMsg(`${cJo(hb.fol.map(x=>x.name).join('·'),'이','가')} ${g.name}의 편에 섰다.`,isPlayer(old)?'war':'event');}
// 한 곳을 노렸을 때: 따르는 병사, 넘어올 수비병, 맞설 힘, 승산(1이면 비김)
function rebelPlan(o,r,mates){const own=r.owner===o.nation,free=r.owner==='중립';if(!own&&!free)return null;if(own&&(r.id===(G.nations[r.owner]||{}).capital||r.id===myRegionId()))return null;
  const tot=troopsSum(r.troops),g=own?neglect(r):0,held=own&&r.governor&&OFF(r.governor)&&OFF(r.governor).location===r.id;
  const men=Math.floor((150+ST(o,'lead')*3+ST(o,'cha')*3+mates.length*130)/10)*10,folk=Math.floor((own?r.pop*.015*Math.max(0,1-r.loyalty/70):r.pop*.006)*(.6+ST(o,'cha')/100)/10)*10,over=own?Math.floor(tot*(held?.08:.15+.35*g)/10)*10:0;
  const foe=(tot-over)*(own?1.25-.4*g:1.05)*(isSiege(r)?1.35:1)*(held?1.2:1);return {r,own,men,folk,over,ratio:(men+folk+over)/Math.max(50,foe)};}
function rebelBest(o){const mates=rebelMates(o);let best=null;for(const r of G.regions){if(r.governor===o.id)continue;const p=rebelPlan(o,r,mates);if(!p||p.ratio<RV.need)continue;const h=hopsBetween(o.location,r.id);if(!(h<=RV.hops))continue;p.h=h;p.mates=mates;p.score=Math.min(3,p.ratio)+(p.own?0:.3)-h*.15;if(!best||p.score>best.score)best=p;}return best;}
function officerRebel(o,p){const old=o.nation,r=p.r,mine=isPlayer(old),nm=makeWanderNation(o),W=G.nations[nm],offs=[o,...p.mates];
  for(const x of G.regions)if(x.governor===o.id)x.governor=null;// 태수였다면 맡은 고을을 버리고 떠난다
  for(const x of p.mates){x.nation=nm;x.rank=null;x.loyalty=75;x.traitorTo=null;}
  for(const x of offs){x.location=r.id;x.busy=true;x.marching=true;}
  if(p.over)shave(r.troops,p.over);r.pop=Math.max(1000,r.pop-p.folk);W._gold=200;W.bandTrain=45;
  const n=p.men+p.folk+p.over;W.relations[old]=-70;if(G.nations[old])G.nations[old].relations[nm]=-70;
  G.marches.push({id:++G.seq,nation:nm,from:r.id,to:r.id,troops:bandMix(n),officers:offs.map(x=>x.id),train:45+Math.round(ST(o,'lead')/10),gear:{},delay:0,food:Math.round(n*2),via:[r.id],turn:G.turn,wander:true});
  logMsg(`✊ ${old}의 ${cJo(o.name,'이','가')} ${p.mates.length?p.mates.map(x=>x.name).join('·')+'와(과) 함께 ':''}등을 돌려 ${p.own?`지키는 힘이 약한 ${r.displayName}`:`빈 땅 ${r.displayName}`}에서 반란을 일으켰다! (약 ${fmt(n)}명${p.over?`, 수비병 ${fmt(p.over)}명이 넘어감`:''})`,mine?'war':'big');return nm;}
function rebelMonthly(){let bands=NATION_IDS.filter(n=>!isHuman(n)&&G.nations[n]&&G.nations[n].alive&&G.nations[n].wander).length;
  for(const n of turnNations().slice()){if(!realNation(n)||G.nations[n].raider||regionsOf(n).length<2)continue;const mine=isPlayer(n);
    for(const o of officersOf(n).slice().sort((a,b)=>a.loyalty-b.loyalty)){if(o.loyalty>=RV.loy)break;if(o.king||o.id===G.me||o.status!=='active'||!o.location||o.travel||o.marching||o.injured>0||G.regions.some(r=>r.govPending===o.id))continue;const home=G.regions.find(r=>r.governor===o.id);if(home&&(home.id===G.nations[n].capital||homeBase(home,o).strong))continue;// 제 고을 기반이 튼튼한 태수는 거기서 일어선다
      const p=rebelBest(o);if(!p)continue;
      // 우리 인재면 적어도 한 달 앞서 소문이 돈다
      if(mine&&(o.rvWarnT==null||G.turn-o.rvWarnT>=6)){o.rvWarnT=G.turn;logMsg(`⚠ ${o.name}(충성 ${Math.round(o.loyalty)})이(가) 딴마음을 품고 ${p.own?'지키는 힘이 약한 ':'빈 땅 '}${cJo(p.r.displayName,'을','를')} 엿본다는 소문이다. 상을 내려 달래거나, 그곳에 태수와 병사를 보내세요.`,'war');continue;}
      const amb=(ST(o,'lead')+ST(o,'cha'))/130*(personaOf(o)==='ambit'?1.7*(rkLv(o)>=6?1.35:1):1),pr=(RV.loy+4-o.loyalty)/RV.div*amb*Math.min(1.8,p.ratio);
      if(bands>=RV.max||Math.random()>=pr)continue;officerRebel(o,p);bands++;break;}}}
{const _ev=events;events=function(){const res=_ev.apply(this,arguments);try{rebelMonthly();}catch(e){console.error(e);}return res;};}