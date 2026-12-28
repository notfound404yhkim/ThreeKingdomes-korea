/* ============================================================================
   원군 (우리 고을로 적이 올 때)
   - 원군을 정하는 사람은 왕과 태수다. 일반 인재에게는 원군 고르기가 나오지 않고, 제때 닿을 수 있으면 직접 지키러 갈 수 있다.
   - 우리 왕이 컴퓨터면 달마다 위태로운 고을을 살펴 가까운 고을에서 스스로 원군을 보낸다. 내가 태수인 고을의 병사는 건드리지 않는다.
   ============================================================================ */
const GUARD={enough:1.15,max:3,left:200};// 적의 몇 배까지 채우나 · 한 고을에 보낼 고을 수 · 보내는 고을에 남길 병사
const guardFoes=id=>G.marches.filter(m=>m.to===id&&m.nation!==G.player&&R(id).owner===G.player);
const guardEta=(a,b)=>{const p=ownPath(G.player,a,b);return p?travelMonths(p.length-1):99;};
// ---------- 내가 보낼 수 있는 원군 ----------
function reinforceSrc(target){if(isWander())return [];const dom=ruleDomain();return regionsOf(G.player).filter(r=>r.id!==target&&(isKing()||dom.has(r.id))&&troopsSum(r.troops)>0&&ownPath(G.player,r.id,target));}
const aidBtnHTML=(id,close)=>reinforceSrc(id).length?`<button class="${close?'':'small '}primary" onclick="${close?'closeModal();':''}reinforceDialog(${id})">🛡 원군 보내기</button>`:'';
// 내가 싸움 전에 닿을 수 있을 때만
function defendBtnHTML(m){const me=meOf(),a=me&&me.status==='active'&&!me.travel&&!me.marching&&me.location;if(!a||a===m.to||guardEta(a,m.to)>(m.delay||0))return '';return `<button class="small" onclick="goThere(${m.to})" title="내가 그 고을에 있으면 수비전을 직접 지휘합니다">🚶 직접 지키러</button>`;}
const guardNote=()=>`${isKing()||ruleDomain().size?'원군: 이웃 고을의 병력을 보내 지킬 병력을 늘립니다 (이웃은 바로 닿음).':'원군은 왕이 형편을 보고 보냅니다.'} 내가 그 고을에 있으면 수비전을 직접 지휘할 수 있습니다.`;
reinforceDialog=function(target){const src=reinforceSrc(target);if(!src.length)return toast(isKing()||ruleDomain().size?'원군을 보낼 수 있는 고을이 없습니다':'원군은 왕과 태수가 정합니다');
  UI.pickOnMap({title:`${R(target).displayName}에 원군을 보낼 고을`,valid:src.map(r=>r.id),color:'#7fd0ff',onPick:id=>aidDialog(id,target)});};
// ---------- 왕이 보내는 원군 ----------
function guardMonthly(){const n=G.player,N=G.nations[n],k=N&&kingOf(n);if(!N||!N.alive||isKing()||isWander()||!k)return;
  const under=[...new Set(G.marches.filter(m=>m.nation!==n&&R(m.to).owner===n).map(m=>m.to))].map(id=>{const t=R(id),M=guardFoes(id),foe=M.reduce((a,m)=>a+troopPower(m.troops,m.train),0);return {t,foe,when:Math.min(...M.map(m=>m.delay||0)),who:M[0].nation};}).sort((a,b)=>(b.t.id===N.capital)-(a.t.id===N.capital)||a.when-b.when),busy=new Set(under.map(x=>x.t.id));
  for(const {t,foe,when,who} of under){const coming=()=>(G.convoys||[]).filter(c=>c.nation===n&&c.to===t.id&&c.eta<=when+1).reduce((a,c)=>a+troopPower(c.cargo.troops||{},50),0),short=()=>foe*GUARD.enough-regionStrength(t)-coming();if(short()<=0)continue;
    const S=regionsOf(n).filter(r=>r!==t&&!busy.has(r.id)&&r.governor!==G.me).map(r=>({r,eta:guardEta(r.id,t.id)})).filter(x=>x.eta<=when).sort((a,b)=>a.eta-b.eta||troopsSum(b.r.troops)-troopsSum(a.r.troops)),sent=[];
    for(const {r,eta} of S){if(sent.length>=GUARD.max||short()<=0)break;const P=aidPlan(r.id),all=troopsSum(P.tr);if(all<100||troopsSum(r.troops)-all<GUARD.left)continue;
      // 모자란 만큼만 보낸다
      const f=clampN(short()/Math.max(1,troopPower(P.tr,r.train)),.25,1),tr={};for(const x in P.tr)tr[x]=Math.floor(P.tr[x]*f/10)*10;if(troopsSum(tr)<100)continue;
      const lead=officersOf(n).some(o=>o.location===t.id&&o.status==='active'&&!(o.injured>0)),offs=!lead&&!sent.length?P.offs.filter(i=>i!==r.governor).slice(0,1):[];
      let res;HAUL_AI=true;try{res=transfer(n,r.id,t.id,tr,offs);}finally{HAUL_AI=false;}if(res.ok)sent.push(`${r.displayName} ${fmt(troopsSum(tr))}명${eta?` (${eta}달 뒤 도착)`:''}`);}
    if(sent.length)logMsg(`🛡 ${cJo(k.name,'이','가')} ${who}에 맞서 ${t.displayName}에 원군을 보냈다 — ${sent.join(' · ')}.`,'event');
    else if((G.guardNo=G.guardNo||{})[t.id]!==G.turn-1){logMsg(`🛡 ${t.displayName}${cJo(t.displayName,'이','가').slice(t.displayName.length)} 위태롭지만 제때 원군을 보낼 고을이 없다.`,'war');G.guardNo[t.id]=G.turn;}
    else G.guardNo[t.id]=G.turn;}}
{const _om=orderMonthly;orderMonthly=function(){const x=_om.apply(this,arguments);try{guardMonthly();}catch(e){HAUL_AI=false;console.error(e);}return x;};}
