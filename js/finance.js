/* ============================================================================
   금고 출금 · 재무 · F1 화면 바꾸기
   - 지닌 돈: o.pk (내 인물이 몸에 지닌 금전). 고을 창고와 따로이고, 다른 고을에 가거나 자리를 잃어도 내 것이다
     · 꺼내기: 내가 왕이거나 태수(관할 포함)인 고을에 몸소 있을 때만. 넣기: 우리 땅이면 어디서나
     · 내 물건 사기·노름·의뢰·만남처럼 내 일에 쓰는 돈은 지닌 돈이 먼저 나간다 (huntPay · goodsPay · buyItem · gbGold)
     · 의뢰·보물찾기 사례금, 사냥감·낚시·내 물건을 판 돈은 창고가 아니라 지닌 돈이 된다 (huntPay · sellOwn)
     · 한 달에 창고의 3할(적어도 100)을 넘게 꺼내면 민심이 떨어지고, 태수는 왕과도 멀어진다
   - 재무: monthly() · officersMonthly() 와 같은 식으로 고을마다 들고 나는 것을 셈한다 (finTown). 나라 합계는 그 합
   - F1: 전략 지도 ↔ 고을 (전투의 F1은 장수 고르기 그대로)
   ============================================================================ */
/* ==================== ① 지닌 돈 ==================== */
const PK={free:.3,floor:100};
function pkRules(r){const me=meOf();return !!(r&&me&&!isWander()&&r.owner===G.player&&(isKing()||r.governor===me.id||ruleDomain().has(r.id)));}
const pkHere=r=>{const me=meOf();return !!(r&&me&&me.status==='active'&&me.location===r.id&&!me.travel&&!me.marching);};
const pkWhy=r=>!r||r.owner!==G.player||isWander()?'우리 땅의 창고가 아닙니다':!pkRules(r)?'왕이나 이 고을 태수만 꺼낼 수 있습니다':!pkHere(r)?`${r.displayName}에 가 있어야 꺼낼 수 있습니다`:'';
const pkBase=r=>Math.max(1,purseOf(r).base||0);
const pkFree=r=>Math.round(Math.max(PK.floor,pkBase(r)*PK.free));
const pkOut=r=>r.pkO&&r.pkO.t===G.turn?r.pkO.v:0;
const pkPen=(r,v)=>v<=pkFree(r)?0:Math.min(8,Math.ceil((v-pkFree(r))/pkBase(r)*10));
const pkHurt=(r,v)=>Math.max(0,pkPen(r,pkOut(r)+v)-pkPen(r,pkOut(r)));// 지금 v를 꺼내면 떨어질 민심
function pkDraw(rid,v){const r=R(rid),me=meOf(),w=pkWhy(r);if(w)return {ok:false,msg:w};v=Math.floor(Math.min(v,r.gold||0));if(!(v>0))return {ok:false,msg:'꺼낼 금전이 없습니다'};
  const h=pkHurt(r,v),k=kingOf(G.player);r.pkO={t:G.turn,v:pkOut(r)+v};r.gold-=v;me.pk=pkOf(me)+v;let t=`${r.displayName} 금고에서 ${fmt(v)}금을 꺼냈다.`;
  if(h){r.loyalty=Math.max(0,r.loyalty-h);t+=` 나랏돈을 축낸다는 말이 돈다 (민심 −${h}`;if(!isKing()&&k&&k!==me){addBond(me,k,-2*h);t+=` · 왕과 친밀 −${2*h}`;}t+=').';}
  return {ok:true,msg:t};}
function pkPut(rid,v){const r=R(rid),me=meOf();if(!r||r.owner!==G.player||isWander())return {ok:false,msg:'우리 땅의 창고가 아닙니다'};if(!pkHere(r))return {ok:false,msg:`${r.displayName}에 가 있어야 넣을 수 있습니다`};
  v=Math.floor(Math.min(v,pkOf(me)));if(!(v>0))return {ok:false,msg:'지닌 돈이 없습니다'};me.pk=pkOf(me)-v;r.gold=(r.gold||0)+v;if(pkOut(r))r.pkO={t:G.turn,v:Math.max(0,pkOut(r)-v)};
  return {ok:true,msg:`지닌 돈에서 ${fmt(v)}금을 ${r.displayName} 금고에 넣었다.`};}
function pkDialog(rid){const me=meOf();if(!me||isWander())return;const r=R(rid)||R(me.location);if(!r)return;const w=pkWhy(r),mine=r.owner===G.player,put=mine&&pkHere(r)&&pkOf(me)>0,g=Math.floor(r.gold||0),fl=mine?finTown(r):null;
  modal(`<div class="modal-head"><h2>${cic('gold','sm')} 금고 입출금</h2><button onclick="closeModal()">닫기</button></div>
    <div class="pk-two"><div><small>${esc(r.displayName)} 금고</small><b>${mine?fmt(g):'—'}</b></div><span>⇄</span><div class="me"><small>내가 지닌 돈</small><b>${fmt(pkOf(me))}</b></div></div>
    ${w?`<p class="pk-no">${esc(w)}.</p>`:''}
    ${!w||put?`<div class="line pk-in"><input id="pk-n" type="number" min="1" step="10" value="${Math.max(1,Math.min(100,w?pkOf(me):g||pkOf(me)))}"> 금전 <span class="quick">${[50,100,500,1000].map(v=>`<button class="small" data-pk="${v}">${fmt(v)}</button>`).join('')}</span></div>
    <p class="small" id="pk-say"></p><div class="line pk-go"><button class="primary" id="pk-out" ${w||g<1?'disabled':''}>꺼내기</button><button id="pk-put" ${put?'':'disabled'}>넣기</button><button class="small" id="pk-all" ${put?'':'disabled'}>지닌 돈 모두 넣기</button></div>`:''}
    <p class="small muted">지닌 돈은 물건 사기·노름·의뢰·상단 밑천처럼 내 일에 쓸 때 먼저 나가고, 다른 고을에 가도 자리를 잃어도 내 것입니다. 병사 급료와 고을 공사에는 쓰이지 않습니다.${w?'':` 한 달에 금전 ${fmt(pkFree(r))}까지는 말이 나지 않습니다${pkOut(r)?` (이달에 꺼낸 돈 ${fmt(pkOut(r))})`:''}.`}</p>`,
  box=>{const n=box.querySelector('#pk-n');if(!n)return;const val=()=>Math.max(0,Math.floor(+n.value||0)),say=()=>{const v=Math.min(val(),g),L=[];if(!w&&v>0){const h=pkHurt(r,v);if(h)L.push(`<span class="red">민심 −${h}${isKing()?'':` · 왕과 친밀 −${2*h}`}</span>`);
      if(g-v+fl.g<0)L.push(`<span class="red">꺼내고 나면 다음 달 나갈 돈이 ${fmt(Math.ceil(-(g-v+fl.g)))} 모자랍니다</span>`);if(val()>g)L.push(`금고에 있는 ${fmt(g)}까지만 꺼냅니다`);}box.querySelector('#pk-say').innerHTML=L.join(' · ')||'<span class="muted">&nbsp;</span>';};
    const go=res=>{toast(res.msg,3500);resSfx(res,'gift');if(res.ok){logMsg(res.msg);refreshAll();pkDialog(r.id);}};
    n.oninput=say;box.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{n.value=b.dataset.pk;say();});box.querySelector('#pk-out').onclick=()=>go(pkDraw(r.id,val()));box.querySelector('#pk-put').onclick=()=>go(pkPut(r.id,val()));box.querySelector('#pk-all').onclick=()=>go(pkPut(r.id,pkOf(me)));say();});}
// 상단 칸: 다스리는 고을이면 「지닌 돈 · 금고 출금」, 아니면 지닌 돈이 있을 때만 덧붙인다
{const _pr=purseResHTML;purseResHTML=function(r){const h=_pr.apply(this,arguments),me=meOf();if(!me||isWander()||r.owner!==G.player)return h;const rule=pkRules(r),v=pkOf(me);
  const t=`<div class="res ico clickable res-purse res-pk" onclick="pkDialog(${r.id})" title="내가 몸에 지닌 금전입니다. 누르면 금고에서 꺼내거나 넣습니다"><i class="ri gold">${cic('gold')}</i><div><small>내가 지닌 돈${rule?' · 금고 출금':''}</small><b>${fmt(v)}</b></div></div>`;return rule?t:h+t;};}
// 떠돌이가 되면 지닌 돈은 무리의 돈이 된다. 내 인물이 죽어 다음 사람으로 이어지면 지닌 돈을 물려받는다
function pkTidy(){const me=G&&meOf();if(!me)return;if(G.pkMe!=null&&G.pkMe!==G.me){const o=OFF(G.pkMe);if(o&&o.status==='dead'&&pkOf(o)){const v=pkOf(o);me.pk=pkOf(me)+v;o.pk=0;logMsg(`${cJo(o.name,'이','가')} 지녔던 ${fmt(v)}금을 물려받았다.`);}}G.pkMe=G.me;
  if(isWander()&&pkOf(me)){const v=pkOf(me);me.pk=0;G.nations[G.player].gold+=v;logMsg(`지니고 있던 ${fmt(v)}금을 무리의 살림에 보탰다.`);}}
{const _rt=renderTop;renderTop=function(){try{pkTidy();}catch(e){console.error(e);}return _rt.apply(this,arguments);};}

/* ==================== ② 재무 ==================== */
// 고을 하나가 이달에서 다음 달로 넘어갈 때 들고 나는 것
function finTown(r){const n=r.owner,N=G.nations[n],cap=capOf(n),isCap=r===cap,inG=[],outG=[],inF=[],outF=[],add=(a,k,v)=>{if(Math.abs(v)>=.5)a.push([k,v]);};
  const inc=regionIncome(r),A=effDev(r.comm)/110,mk=inc*A/(.35+A);add(inG,'🏪 시장 수익',mk);add(inG,'🏠 집집마다 거둔 세금',inc-mk);
  if(isCap){let up=0;for(const x of regionsOf(n))if(x!==r)up+=regionIncome(x)*(1-TAX_LOCAL)*farTaxMul(x);add(inG,'📦 다른 고을이 올린 세금',up);}
  else if(cap)add(outG,'📦 도읍으로 올리는 세금 (2할)',inc*(1-TAX_LOCAL));
  const pay=payOf(r)*(gS(r,'logistics')?.85:1)*horseUpMul(r);let mu=0;for(const m of G.marches)if(m.nation===n){const a=R(m.from);if((a&&a.owner===n?a:cap)===r)mu+=upkeep(m.troops);}
  add(outG,'⚔ 병사 급료',pay);add(outG,'🚩 출정군 급료',mu);
  const hv=regionHarvest(r)*(1+(r.harvestMod||0)),farm=hv*harvestShare(G.month),eat=eatOf(r)*coldMul(r)*horseUpMul(r);add(inF,G.month===9||G.month===10?'🌾 농지 수익 (가을걷이)':'🌾 농지 수익',farm);add(inF,'🐄 가축·사냥',herdFood(r));
  outF.push(['⚔ 병사 군량',eat],['🏠 백성 양식',popFood(r)*coldMul(r)]);
  if(isCap){let sg=0,sf=0,fief=0;for(const o of officersOf(n)){if(o.king)continue;const rk=rankOf(o);if(rk){sg+=rk.gold;sf+=rk.food;}if(o.fief)fief+=o.fief/100;}const cc=courtCost(n);
    add(outG,'📜 인물 녹봉',sg);add(outG,'🏘 식읍',fief);add(outG,'🏛 관리비·대군 유지비',cc.gold);add(outF,'📜 인물 녹봉 (식량)',sf);add(outF,'🏛 관리비 (식량)',cc.food);}
  return finSum({r,inG,outG,inF,outF,mk,inc,farm,hv,armyG:pay+mu,armyF:eat,gold:r.gold||0,food:r.food||0});}
function finSum(x){const s=a=>a.reduce((t,v)=>t+v[1],0);x.g=s(x.inG)-s(x.outG);x.f=s(x.inF)-s(x.outF);x.gi=s(x.inG);x.go=s(x.outG);x.fi=s(x.inF);x.fo=s(x.outF);return x;}
// 여러 고을을 더한다. 나라 전체이면 고을에서 도읍으로 옮기는 돈은 지우고, 먼 길에 잃는 몫만 남긴다
function finAll(L,whole){const T=L.map(r=>r.r?r:finTown(r)),o={T,mk:0,inc:0,farm:0,hv:0,armyG:0,armyF:0,gold:0,food:0};for(const k of ['inG','outG','inF','outF']){const m=new Map();for(const t of T)for(const [a,v] of t[k])m.set(a,(m.get(a)||0)+v);o[k]=[...m];}
  for(const t of T)for(const k of ['mk','inc','farm','hv','armyG','armyF','gold','food'])o[k]+=t[k];
  if(whole){const cut=(a,w)=>{const i=a.findIndex(x=>x[0].startsWith(w));return i<0?0:a.splice(i,1)[0][1];},up=cut(o.outG,'📦'),got=cut(o.inG,'📦');if(up-got>=.5)o.outG.push(['📦 먼 길에 잃는 세금',up-got]);}
  return finSum(o);}
// 상단·징병 창이 쓰는 나라 살림도 같은 셈으로
{const _bo=budgetOf;budgetOf=function(n){const N=G.nations[n];if(!N||N.wander)return _bo.apply(this,arguments);const x=finAll(regionsOf(n),true),netG=x.g,netF=x.f,toHarvest=G.month<=9?9-G.month:21-G.month,monG=netG<0?N.gold/-netG:99,monF=netF<0?N.food/-netF:99;N._harvest=x.hv;
  return {inG:x.inG,outG:x.outG,inF:x.inF,outF:x.outF,netG,netF,monG,monF,lvG:netG<0&&N.gold+netG<0?2:netG<0&&monG<3?1:0,lvF:netF<0&&N.food+netF<0?2:netF<0&&(monF<3||monF<toHarvest&&monF<5)?1:0,toHarvest,harvest:x.hv};};}
// 내 관할: 내가 직접 꾸리는 고을만 (다른 태수가 맡은 곳은 뺀다)
const finMine=()=>{const me=meOf(),K=isKing(),D=ruleDomain();return regionsOf(G.player).filter(r=>{const g=r.governor&&OFF(r.governor);if(g&&me&&g===me)return true;if(g&&g.status==='active'&&g.nation===G.player)return false;return K||D.has(r.id);});};
const finN=v=>fmt(Math.abs(Math.round(v))),finSg=v=>`<b class="${v<0?'fn-m':'fn-p'}">${Math.round(v)<0?'−':'+'}${finN(v)}</b>`;
const FIN_COL=[['name','고을'],['farm','🌾 농지'],['inc','🏪 시장·세금'],['army','⚔ 병사 운용비'],['g','금전 남음'],['f','식량 남음'],['store','창고 (금전 · 식량)']];
function finSort(k){const s=UI.finS||{k:'name',d:1};UI.finS={k,d:s.k===k?-s.d:k==='name'?1:-1};finDialog(UI.finV||'sum');}
function finTable(T){const s=UI.finS||{k:'name',d:1},v={name:t=>t.r.displayName,farm:t=>t.farm,inc:t=>t.inc,army:t=>t.armyG,g:t=>t.g,f:t=>t.f,store:t=>t.gold}[s.k],cap=capOf(G.player);
  const L=T.slice().sort((a,b)=>s.d*(s.k==='name'?v(a).localeCompare(v(b),'ko'):v(a)-v(b)));
  return `<h4 class="fn-h">고을별 <small class="muted">${T.length}곳 · 고을을 누르면 자세히 · 제목을 누르면 정렬</small></h4><div class="fn-wrap"><table class="fn-tb"><thead><tr>${FIN_COL.map(([k,n])=>`<th class="${s.k===k?'on':''}" onclick="finSort('${k}')">${n}${s.k===k?(s.d>0?' ▲':' ▼'):''}</th>`).join('')}</tr></thead><tbody>${L.map(t=>{const gv=t.r.governor&&OFF(t.r.governor);
    return `<tr onclick="finDialog(${t.r.id})"><td><b>${t.r===cap?'★ ':''}${esc(t.r.displayName)}</b><small>${gv?esc(gv.name):t.r===cap?'도읍':'태수 없음'}</small></td><td>+${finN(t.farm)}<small>식량</small></td><td>+${finN(t.inc)}<small>금전</small></td><td>−${finN(t.armyG)}<small>군량 −${finN(t.armyF)}</small></td><td>${finSg(t.g)}</td><td>${finSg(t.f)}</td><td class="${t.gold+t.g<0||t.food+t.f<0?'fn-bad':''}">${finN(t.gold)}<small>식량 ${finN(t.food)}</small></td></tr>`;}).join('')}</tbody></table></div>`;}
function finDialog(v){if(!G)return;if(isWander())return budgetDialog();const me=meOf(),M=finMine(),king=isKing(),cap=capOf(G.player),many=M.length>1,loc=me&&me.location&&R(me.location),own=M.length?M:loc&&loc.owner===G.player?[loc]:[];
  if(v==null)v=many?'sum':own.length?own[0].id:'nat';if(typeof v==='number'&&(!R(v)||R(v).owner!==G.player))v='sum';if(v==='sum'&&!many)v='nat';UI.finV=v;
  const town=typeof v==='number'?R(v):null,all=v==='nat',x=town?finTown(town):finAll(all?regionsOf(G.player):M,all);
  const opts=own.slice().sort((a,b)=>a.displayName.localeCompare(b.displayName,'ko'));if(town&&!opts.includes(town))opts.unshift(town);
  const tab=(k,n,on)=>`<button class="${on?'on':''}" onclick="finDialog('${k}')">${n}</button>`,tabs=((many?tab('sum',`🏘 내 관할 ${M.length}곳`,v==='sum'):'')+tab('nat','🏯 나라 전체',v==='nat'))+(opts.length?`<select id="fn-sel"><option value="">고을 고르기…</option>${opts.map(r=>`<option value="${r.id}" ${r===town?'selected':''}>${r===cap?'★ ':''}${esc(r.displayName)}</option>`).join('')}</select>`:'');
  const card=(i,n,val,sub)=>`<div class="fn-c"><small>${i} ${n}</small><div>${val}</div><small class="muted">${sub}</small></div>`;
  const rows=(a,s,c)=>a.map(([k,n])=>`<tr><td>${k}</td><td class="num ${c}">${s}${finN(n)}</td></tr>`).join('')||'<tr><td class="muted">없음</td><td></td></tr>';
  const box=(ic,t,have,ins,outs,gi,go,net)=>{const nx=have+net,lv=net<0&&nx<0?2:net<0&&have/-net<3?1:0;return `<div class="bud${lvCls(lv)}"><h4>${ic} ${t} ${lvMark(lv)}</h4><table class="bud-t"><tbody><tr><th>벌이</th><th class="num green">+${finN(gi)}</th></tr>${rows(ins,'+','green')}<tr><th>나가는 것</th><th class="num red">−${finN(go)}</th></tr>${rows(outs,'−','red')}
    <tr class="bud-net"><td>한 달에 남는 것</td><td class="num ${net<0?'red':'green'}">${net<0?'−':'+'}${finN(net)}</td></tr></tbody></table><div class="small fn-nx">지금 ${finN(have)} → 다음 달 <b class="${nx<0?'red':''}">${nx<0?'−':''}${finN(nx)}</b>${net<0&&have/-net<60?` · 약 ${have>0?(have/-net).toFixed(1):0}달 버팀`:''}</div></div>`;};
  const used=x.T?x.T.reduce((a,t)=>a+purseOf(t.r).base-(t.gold||0),0):purseOf(town).base-(town.gold||0),tips=[];
  if(x.g<0&&x.gold+x.g*3<0)tips.push('세율을 올리거나 상업을 키우고, 병사를 줄이면 금전이 덜 나갑니다.');if(x.f<0&&x.food+x.f*3<0)tips.push('시장에서 식량을 사거나, 농지를 늘리거나, 수확까지 병사를 줄이세요.');
  if(town&&town!==cap&&G.autoSupply!==false&&(x.gold+x.g<0||x.food+x.f<0))tips.push('도읍 자동 보급이 켜져 있어, 모자란 만큼은 도읍 창고에서 보내 줍니다 (도읍에 여유가 있을 때).');
  modal(`<div class="modal-head"><h2>${cic('gold','sm')} 재무${town?` — ${esc(town.displayName)}`:''}</h2><button onclick="closeModal()">닫기</button></div><div class="cp-tabs fn-tabs">${tabs}</div>
    <div class="fn-cards">${card('🌾','농지 수익',`<b class="fn-p">+${finN(x.farm)}</b> 식량`,`한 해로 나누면 달마다 약 ${finN(x.hv/6)}`)}${card('🏪','시장 수익',`<b class="fn-p">+${finN(x.mk)}</b> 금전`,`집집마다 거둔 세금 +${finN(x.inc-x.mk)}`)}${card('⚔','병사 운용비',`<b class="fn-m">−${finN(x.armyG)}</b> 금전`,`군량 −${finN(x.armyF)} 식량`)}${card('📒','한 달에 남는 것',`${finSg(x.g)} 금전`,`식량 ${x.f<0?'−':'+'}${finN(x.f)}`)}</div>
    <div class="det-cols">${box('💰','금전',x.gold,x.inG,x.outG,x.gi,x.go,x.g)}${box('🌾','식량',x.food,x.inF,x.outF,x.fi,x.fo,x.f)}</div>
    ${tips.length?`<div class="bud-tip">💡 ${tips.join('<br>💡 ')}</div>`:''}${x.T&&v==='sum'?finTable(x.T):x.T&&king?(o=>`${M.length?finTable(x.T.filter(t=>M.includes(t.r))):''}${o.length?`<details class="fn-oth"><summary>태수가 맡은 고을 ${o.length}곳 보기</summary>${finTable(o)}</details>`:''}`)(x.T.filter(t=>!M.includes(t.r))):''}
    <p class="small muted">지금 그대로 「다음 달로」를 눌렀을 때의 셈입니다. 개간·징병·의뢰처럼 따로 쓰는 돈은 들어 있지 않습니다.${used>=1?` 이달 들어 창고에서 나간 금전은 ${finN(used)}입니다.`:used<=-1?` 이달 들어 창고에 들어온 금전은 ${finN(used)}입니다.`:''}</p>
    ${town&&pkRules(town)?`<div class="modal-btns"><button onclick="pkDialog(${town.id})">💰 금고 입출금</button></div>`:''}`,
  box=>{const s=box.querySelector('#fn-sel');if(s)s.onchange=()=>finDialog(s.value?+s.value:'sum');});}
{const _bd=budgetDialog;budgetDialog=function(){return isWander()?_bd.apply(this,arguments):finDialog('nat');};}
for(const b of document.querySelectorAll('.btn-fin'))b.onclick=()=>{if(G)finDialog(UI.screen==='region'&&R(UI.region)&&(isKing()||pkRules(R(UI.region)))?UI.region:null);};

/* ==================== ③ F1: 전략 지도 ↔ 고을 ==================== */
function f1Town(){const me=meOf(),s=MV.sel&&R(MV.sel),here=me&&me.location&&R(me.location);if(isWander())return here?here.id:null;if(s&&canManage(s.id))return s.id;if(here&&here.owner===G.player)return here.id;const c=capOf(G.player);return c?c.id:null;}
addEventListener('keydown',e=>{if(e.key!=='F1'||e.ctrlKey||e.altKey||e.metaKey||!G||(UI.screen!=='strategy'&&UI.screen!=='region'))return;e.preventDefault();if(e.repeat||!$('modal').hidden||UI.mapPick||$('home-ask')||$('busy')&&!$('busy').hidden)return;
  if(UI.screen==='region'){MV.sel=UI.region;enterStrategy();sfx('click');}else{const id=f1Town();if(!id)return toast('들어갈 고을이 없습니다');UI.openRegion(id);sfx('click');}});
