/* ============================================================================
   왕의 수송 임무 (우리나라의 왕이 컴퓨터일 때)
   - 달마다 창고가 바닥나 가는 고을을 찾아, 가까운 고을의 태수나 나에게 물자를 보내라고 명한다.
   - 태수는 그 자리에서 보낸다. 나는 하던 명령(G.order)과 따로 덧붙여 받는다 (G.haul 하나, HAUL.D개월 안에 보내기).
   - 물자는 보내는 고을 창고에서 나가고 내 활동비는 쓰지 않는다. 보낸 양은 transfer를 감싸 센다.
   - 내가 보낼 물자는 임무를 받을 때 그 고을 창고에서 따로 떼어 둔다. 보내거나 임무가 끝나면 창고로 되돌린다.
   G.haul {rid 받을 고을, src 보낼 고을, by 왕, g·f 보낼 금전·식량, kg·kf 떼어 둔 양, dg·df 보낸 양, s 첫 달, D 기한}
   ============================================================================ */
const HAUL={D:2,max:3,hops:3,me:.6,rest:3};// 기한(달) · 한 달에 내리는 임무 · 보낼 고을까지 거리 · 나에게 올 확률 · 내가 쉬는 달
const haulAmt=(g,f)=>[f>0?`식량 ${fmt(Math.round(f))}`:'',g>0?`금전 ${fmt(Math.round(g))}`:''].filter(Boolean).join(' · ')||'없음';
const haulFavor=v=>G.favor=clampN((G.favor==null?50:G.favor)+v,0,100);
const haulComing=id=>(G.convoys||[]).some(c=>c.nation===G.player&&c.to===id&&(c.cargo.gold>0||c.cargo.food>0));
// 이 고을에 모자란 금전·식량 (넉넉하면 null)
function haulWant(r){const fl=regionFlow(r),mon=eatOf(r)+popFood(r),gold=r.gold||0,food=r.food||0;
  const f=food<mon*2&&food+fl.f<mon*2?Math.ceil((mon*4-food)/100)*100:0,g=gold+fl.g<0?Math.max(0,Math.ceil((Math.max(150,-fl.g*3)-gold)/50)*50):0;if(!f&&!g)return null;
  const why=[f?(food<mon*.1?'식량이 다 떨어졌다':`식량이 ${(food/mon).toFixed(1)}달 치뿐이다`):'',g?'급료를 줄 금전이 모자라다':''].filter(Boolean).join('. ');
  return {g,f,why,u:(f?2-food/mon:0)+(g?1:0)+(neighborsOf(r.id).some(i=>R(i).owner!==r.owner&&atWar(r.owner,R(i).owner))?.5:0)};}
// 그 고을을 도울 수 있는 고을: 가까운 순, 많이 댈 수 있는 순
function haulSources(dst,w){const L=[];for(const r of regionsOf(G.player)){if(r===dst)continue;const p=ownPath(G.player,r.id,dst.id);if(!p||p.length-1>HAUL.hops)continue;const sp=supplySpare(r),g=Math.min(w.g,Math.floor(sp.gold/50)*50),f=Math.min(w.f,Math.floor(sp.food/100)*100);
    const cover=((w.g?g/w.g:0)+(w.f?f/w.f:0))/((w.g?1:0)+(w.f?1:0));if(cover>=.25)L.push({r,g,f,cover,hops:p.length-1});}return L.sort((a,b)=>a.hops-b.hops||b.cover-a.cover);}
let HAUL_AI=false;
function haulRelease(){const h=G.haul,r=h&&h.src!=null&&R(h.src);if(!h)return;if(r&&r.owner===G.player){r.gold=(r.gold||0)+(h.kg||0);r.food=(r.food||0)+(h.kf||0);}h.kg=h.kf=0;}
function haulMonthly(){const n=G.player,N=G.nations[n],me=meOf(),k=N&&kingOf(n);if(!N||!N.alive||isKing()||isWander()||!k){haulRelease();G.haul=null;return;}
  G.haulNews=G.haulNews||[];haulSettle(me,k);const cool=G.haulCool=G.haulCool||{},now=monthIdx();let left=HAUL.max;
  const L=regionsOf(n).filter(r=>!(cool[r.id]>now)&&!haulComing(r.id)&&!(G.haul&&G.haul.rid===r.id)).map(r=>({r,w:haulWant(r)})).filter(x=>x.w).sort((a,b)=>b.w.u-a.w.u);
  const free=me&&me.status==='active'&&!me.travel&&!me.marching&&!(me.injured>0&&(me.injSev||1)>=2)&&me.location&&R(me.location).owner===n;
  for(const {r,w} of L){if(left<=0)break;const S=haulSources(r,w);if(!S.length)continue;
    const mine=free&&!G.haul&&!((G.haulMe||0)>now)?S.find(s=>s.r.id===me.location):null;
    // 태수(없는 도읍은 왕)가 있는 고을만. 내가 태수인 고을은 나에게만 시킨다
    const gov=S.map(s=>{const g=s.r.governor&&OFF(s.r.governor),o=g&&g.status==='active'&&g.location===s.r.id&&!g.travel&&!g.marching?g:s.r.id===k.location?k:null;return o&&o.id!==G.me&&s.r.governor!==G.me?{...s,o}:null;}).filter(Boolean)[0];
    if(mine&&(!gov||mine.hops<=gov.hops&&Math.random()<HAUL.me)){haulGive(r,w,mine,k);left--;continue;}if(!gov)continue;left--;cool[r.id]=now+2;const o=gov.o,who=o===k?'':`${gov.r.displayName} 태수 ${o.name}`;
    if(o!==k&&o.loyalty<35&&Math.random()<.35){logMsg(`🚚 ${cJo(k.name,'이','가')} ${who}에게 ${r.displayName}${wRo(r.displayName).slice(r.displayName.length)} 물자를 보내라 명했으나 핑계를 대며 미루었다.`,'war');cool[r.id]=now+1;continue;}
    let res;HAUL_AI=true;try{res=transfer(n,gov.r.id,r.id,{},[],{gold:gov.g,food:gov.f});}finally{HAUL_AI=false;}if(!res.ok)continue;if(o!==k){addMerit(o,1);addBond(o,k,1);}
    const eta=travelMonths(gov.hops);logMsg(`🚚 ${cJo(k.name,'이','가')} ${who?who+'에게 명해 ':gov.r.displayName+'에서 '}${r.displayName}에 ${haulAmt(gov.g,gov.f)}을(를) 보냈다${eta?` (${eta}달 뒤 도착)`:''}.`.replace(/(\d)을\(를\)/,(m,d)=>d+('2459'.includes(d)?'를':'을')),'event');}}
// 나에게 내린다
function haulGive(r,w,s,k){s.r.gold-=s.g;s.r.food-=s.f;G.haul={rid:r.id,src:s.r.id,kg:s.g,kf:s.f,by:k.id,g:s.g,f:s.f,dg:0,df:0,s:G.turn+1,D:HAUL.D,why:w.why};logMsg(`🚚 ${k.name}의 추가 임무: ${r.displayName}에 ${haulAmt(s.g,s.f)} 수송 — ${w.why}`,'event');G.haulNews.push({kind:'new'});}
const haulRate=h=>((h.g?Math.min(1,h.dg/h.g):0)+(h.f?Math.min(1,h.df/h.f):0))/((h.g?1:0)+(h.f?1:0)||1),haulDone=h=>h.dg>=h.g&&h.df>=h.f;
const haulPay=(h,m)=>Math.round(clampN(1.2+h.g/250+h.f/800,1.5,4)*(m<=1?1.3:1)*10)/10;
function haulSettle(me,k){const h=G.haul;if(!h)return;const r=R(h.rid),m=G.turn-h.s+1,now=monthIdx();if(!me||me.status!=='active'||!r||r.owner!==G.player){haulRelease();G.haul=null;if(r)logMsg(`🚚 ${r.displayName}${wRo(r.displayName).slice(r.displayName.length)} 보내라던 수송 임무가 없던 일이 되었다.`);return;}
  const p=haulRate(h),ok=haulDone(h);if(!ok&&m<h.D)return;const b0=orderMeSnap(me);haulRelease();G.haul=null;G.haulMe=now+HAUL.rest;(G.haulCool=G.haulCool||{})[r.id]=now+(ok?2:0);let st;
  if(ok){st='done';addMerit(me,haulPay(h,m));haulFavor(m<=1?5:3);addBond(me,k,2);if(typeof addFame==='function')addFame(me,1,'급한 고을을 도움');r.loyalty=Math.min(100,r.loyalty+2);const g=r.governor&&OFF(r.governor);if(g&&g!==me&&g!==k)addBond(me,g,3);logMsg(`🚚 ${r.displayName}에 물자를 보내 급한 살림을 구했다.`,'big');}
  else if(p>=.5){st='part';addMerit(me,Math.round(haulPay(h,2)*p*5)/10);haulFavor(1);logMsg(`🚚 ${r.displayName}에 물자를 일부만 보냈다 (${haulAmt(h.dg,h.df)}).`,'event');}
  else{st='fail';haulFavor(-4);me.merit=Math.max(0,(me.merit||0)-.5);logMsg(`🚚 ${r.displayName}${wRo(r.displayName).slice(r.displayName.length)} 물자를 보내라는 임무를 해내지 못했다. 공적 −0.5 · 신임 −4.`,'war');}
  G.haulNews.push({kind:st,h:{...h},m,b0,b1:orderMeSnap(me)});}
{const _om=orderMonthly;orderMonthly=function(){const x=_om.apply(this,arguments);try{haulMonthly();}catch(e){HAUL_AI=false;console.error(e);}return x;};}
// ---------- 보낸 양 세기 ----------
{const _tr=transfer;transfer=function(n,from,to){const h=G.haul,a=R(from),mine=h&&n===G.player&&h.rid===to&&!HAUL_AI&&!G.aiPhase,g0=a&&a.gold||0,f0=a&&a.food||0,c0=(G.convoys||[]).length,res=_tr.apply(this,arguments);
  if(mine&&res.ok){const g=Math.max(0,g0-(a.gold||0)),f=Math.max(0,f0-(a.food||0));if(g||f){h.dg+=g;h.df+=f;if((G.convoys||[]).length>c0)G.convoys[G.convoys.length-1].haul={g,f};res.msg+=haulDone(h)?' · 수송 임무를 해냈다 (달이 바뀌면 보고)':` · 수송 임무에 남은 양 ${haulAmt(h.g-h.dg,h.f-h.df)}`;}}return res;};}
{const _tc=tripCancel;tripCancel=function(c){const h=G.haul,q=c.haul;if(h&&q&&h.rid===c.to){h.dg=Math.max(0,h.dg-q.g);h.df=Math.max(0,h.df-q.f);}delete c.haul;return _tc.apply(this,arguments);};}
// ---------- 화면 ----------
const haulFrom=()=>{const me=meOf();return me&&me.status==='active'&&!me.travel&&!me.marching&&me.location&&R(me.location).owner===G.player?R(me.location):null;};
// 지금 있는 고을에서 남은 양을 바로 보낼 수 있나
function haulPlan(){const h=G.haul,a=haulFrom();if(!h)return null;if(!a)return {err:'길 위에서는 보낼 수 없습니다'};if(a.id===h.rid)return {err:'물자를 받을 고을에 와 있습니다. 다른 고을로 가서 보내세요'};const p=ownPath(G.player,a.id,h.rid);if(!p)return {err:'우리 땅으로 이어진 길이 없습니다'};
  const own=a.id===h.src,wg=Math.max(0,h.g-h.dg),wf=Math.max(0,h.f-h.df),g=Math.min(wg,Math.floor(Math.max(0,(a.gold||0)+(own&&h.kg||0)))),f=Math.min(wf,Math.floor(Math.max(0,(a.food||0)+(own&&h.kf||0))));return {a,own,g,f,lack:g<wg||f<wf,eta:travelMonths(p.length-1),err:!g&&!f&&(wg||wf)?`${a.displayName} 창고가 비어 보낼 것이 없습니다`:''};}
function haulHero(h,by){const r=R(h.rid);return `<div class="od-hero">${by?portraitHTML(by,64):''}<div class="od-hero-b"><small>${by?esc(by.name)+'의 추가 임무':'추가 임무'}</small><div class="od-hero-t">${uic('cmMove')}<span>${esc(r.displayName)}</span> <span>수송</span></div><div class="hl-amt">${h.f?`<span>식량 <b>${fmt(h.f)}</b></span>`:''}${h.g?`<span>금전 <b>${fmt(h.g)}</b></span>`:''}</div>${h.why?`<div class="od-uwhy">“${esc(h.why)}.”</div>`:''}</div></div>`;}
async function haulDialog(fresh){const h=G.haul;if(!h)return;const by=OFF(h.by),P=haulPlan(),fin=haulDone(h),left=h.D-(G.turn-h.s+1);
  const rows=fin?`<p class="or-n"><b>다 보냈습니다.</b><br>달이 바뀌면 왕에게 보고됩니다.</p>`:`<div class="or-pr">${h.dg||h.df?`<div><span>보낸 양 <b>${haulAmt(h.dg,h.df)}</b></span></div>`:''}${P.err?`<div>${esc(P.err)}</div>`:`${P.own&&(h.kg||h.kf)?`<div><span>따로 떼어 둔 물자 <b>${haulAmt(h.kg,h.kf)}</b></span></div>`:''}${P.lack?`<div class="red">창고가 모자라 ${haulAmt(P.g,P.f)}까지만 보낼 수 있습니다</div>`:''}`}</div>
    <p class="or-n">기한 <b>${left<=0?'이달까지':`${left+1}개월`}</b> · 해내면 공적 +${haulPay(h,G.turn-h.s+1)}와 신임이 오릅니다.<br>고을 창고의 물자를 보내며, 내 활동비와 행동력은 들지 않습니다.${P.eta?`<br>도착까지 ${P.eta}달 걸립니다.`:''}</p>${stockLine(P.a||haulFrom()||R(h.src))}`;
  const v=await ask('🚚 수송 임무',haulHero(h,by)+rows,[...(fin?[]:[{label:'받들지 않는다',value:'no',cls:'od-no'}]),{label:fresh&&!fin?'나중에 보낸다':'닫기',value:0,cls:fin||P.err?'primary':''},...(!fin&&!P.err?[{label:'지금 보낸다',value:'go',cls:'primary'}]:[])]);
  if(G.haul!==h)return;if(v==='go'){const q=haulPlan();if(!q||q.err)return toast(q&&q.err||'보낼 수 없습니다');haulRelease();const res=transfer(G.player,q.a.id,h.rid,{},[],{gold:q.g,food:q.f});toast(res.msg,4500);logMsg(res.msg,'event');if(typeof resSfx==='function')resSfx(res,'march');refreshAll();}
  else if(v==='no'){const y=await ask('수송 임무를 받들지 않기',`<p>${by?esc(by.name):'왕'}의 추가 임무를 물리칩니다.</p><div class="od-pen"><div>왕의 신임 <b>−4</b> (지금 ${Math.round(G.favor==null?50:G.favor)})</div></div><p class="small muted">왕이 다른 고을 태수에게 다시 맡깁니다.</p>`,[{label:'그만두기',value:0},{label:'받들지 않는다',value:1,cls:'primary'}]);
    if(y&&G.haul===h){haulRelease();G.haul=null;G.haulMe=monthIdx()+HAUL.rest;haulFavor(-4);const m='🚚 수송 임무를 받들지 않았다 — 신임 −4.';logMsg(m,'war');toast(m,3500);refreshAll();}else return haulDialog(fresh);}}
// 결과 창: 명령 결과와 같은 모양
function haulResHTML(q,by){const h=q.h,r=R(h.rid),p=Math.floor(haulRate(h)*100),[st,cl]=q.kind==='done'?[q.m<=1?'제때 보냄':'기한 안에 완료','yes']:q.kind==='part'?['일부만 보냄','wait']:['실패','no'];
  const g=(ic,nm,k)=>{const a=Math.round(q.b0[k]*10)/10,b=Math.round(q.b1[k]*10)/10,v=Math.round((b-a)*10)/10;return v?`<div class="or-g${v<0?' bad':''}">${uic(ic)}<span>${nm}</span><b>${v>0?'+':'−'}${Math.abs(v)}</b><small>${a} → ${b}</small></div>`:'';},gs=g('odBonus','공적','merit')+g('affectionRed','신임','favor')+g('fame1','명성','fame');
  return `<div class="or ${cl}"><div class="or-top">${by?portraitHTML(by,60):''}<div class="or-h"><small>${by?esc(by.name)+'의 추가 임무':'추가 임무'}</small><div class="or-t">${uic('cmMove')}<span>${esc(r.displayName)}</span> <span>수송</span></div></div><span class="or-st">${st}</span></div>
    <div class="or-pr"><div><span>목표 <b>${haulAmt(h.g,h.f)}</b></span><em>${p}%</em></div><div class="or-bar"><i style="width:${clampN(p,0,100)}%"></i></div><div><span>보낸 양 <b>${haulAmt(h.dg,h.df)}</b></span></div></div>${gs?`<h4>${q.kind==='fail'?'잃은 것':'받은 보상'}</h4><div class="or-gs">${gs}</div>`:''}</div>`;}
{const _of=orderFlow;orderFlow=async function(){await _of.apply(this,arguments);const L=(G.haulNews||[]).splice(0);for(const q of L){if(q.kind==='new')await haulDialog(true);else await ask(q.kind==='fail'?'🚚 수송 임무 실패':'🚚 수송 임무 결과',haulResHTML(q,OFF(q.h.by)),[{label:'확인',value:1,cls:'primary'}]);}if(L.length)refreshAll();};}
// 화면 위 띠: 받은 명령 띠 아래에 따로
{const _ob=orderBar;orderBar=function(){_ob.apply(this,arguments);let b=$('haul-bar');const h=G&&!G.over&&G.haul&&(UI.screen==='strategy'||UI.screen==='region')?G.haul:null;if(!h){if(b)b.remove();return;}
  if(!b){b=document.createElement('div');b.id='haul-bar';document.body.appendChild(b);b.onclick=()=>haulDialog();}const fin=haulDone(h),left=h.D-(G.turn-h.s+1);b.className=fin?'done':left<=0?'late':'';
  b.innerHTML=`<b>🚚 추가 임무</b> ${esc(R(h.rid).displayName)}에 ${haulAmt(fin?h.g:h.g-h.dg,fin?h.f:h.f-h.df)} 수송 ${fin?'<span class="ob-ok">✓ 보냄 — 달이 바뀌면 보고</span>':`<span class="small">${left<=0?'이달이 기한':`${left+1}개월 남음`}</span>`}`;};}
// 역참의 「수송」에 임무 표시, 수송 창은 받을 고을부터 고른다
{const _mk=orderMark;orderMark=function(){_mk.apply(this,arguments);const h=G&&!G.over&&G.haul,a=h&&!haulDone(h)&&haulFrom();if(!a||UI.screen!=='region'||UI.region!==a.id||UI.visit||a.id===h.rid)return;const box=$('places');
  if(box){box.querySelectorAll('button[data-p="stable"]').forEach(b=>b.classList.add('od-mark'));box.querySelectorAll('button[data-g]').forEach(b=>{const g=PLACE_GROUPS.find(x=>x.id===b.dataset.g);if(g&&g.id!=='all'&&g.ids&&g.ids.includes('stable'))b.classList.add('od-mark');});}
  if(UI.place==='stable')document.querySelectorAll('.cmd-chip').forEach(b=>{if(/^수송/.test((b.dataset.k||b.textContent).trim()))b.classList.add('od-mark');});};}
{const _td=transferDialog;transferDialog=function(from,to){if(G.haul&&G.haul.src===from)haulRelease();/* 직접 양을 정할 수 있게 창고로 되돌린다 */return _td.call(this,from,to==null&&G.haul&&!haulDone(G.haul)&&from!==G.haul.rid?G.haul.rid:to);};}
