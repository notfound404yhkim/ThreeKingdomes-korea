/* ============================================================================
   임무 부여: 상시 임무 · 특별 임무 · 고을 방침을 한 창에서 정한다
   - 상시 임무 (인물.duty, DUTIES): 한 번 정하면 달마다 계속. 행동력·공적 없음. 누르면 바로 정해진다
   - 특별 임무 (G.orders, orders.js): 기한·목표가 있고 행동력·임무비가 들며 공적을 준다. 끝나면 상시 임무로 돌아간다
   - 고을 방침 (고을.policy, POLICIES): 왕이 없는 고을에서 태수가 인재를 부리는 기준. 임무(상시·특별)는 내가 있는 고을에서만 준다
   창 상태는 UI.od — how(duty/order/town) · mrid 고른 고을 · sort 순서 · dk 고른 일 · pk 고른 방침
   ============================================================================ */
const AS_HOW={duty:{ic:'📋',n:'상시 임무',d:'내 고을 인재 · 매월 자동 수행 · 공적 없음'},order:{ic:'📯',n:'특별 임무',d:'내 고을 인재 · 목표와 기한 · 공적 획득'},town:{ic:'🏯',n:'고을 방침',d:'다른 고을은 태수에게 방침만 내려 맡김'}};
function asHead(how){const list=Object.keys(AS_HOW).filter(k=>k!=='town'||isKing());
  return `<div class="modal-head"><h2>📋 임무 부여</h2><button onclick="closeModal()">닫기</button></div><div class="od-tabs as-how">${list.map(k=>`<button class="${k===how?'on':''}" data-how="${k}"><b>${AS_HOW[k].ic} ${AS_HOW[k].n}${k==='order'&&(G.orders||[]).length?` <em>${G.orders.length}</em>`:''}</b><small>${AS_HOW[k].d}</small></button>`).join('')}</div>${typeof moStrip==='function'?moStrip():''}`;}
const asHeadBind=box=>{box.querySelectorAll('[data-how]').forEach(b=>b.onclick=()=>orderBoard({how:b.dataset.how}));if(typeof moStripBind==='function')moStripBind(box);};

// 여는 곳은 모두 orderBoard 하나: {how} 탭 · {rid} 그 고을만 · {kind}/{mode} 특별 임무
{const _ob=orderBoard;orderBoard=function(opt){const U=UI.od=UI.od||{},o=opt||{};if(!isBoss())return _ob(opt);if($('modal').hidden||!document.querySelector('#modal-box .as-how'))U.un=true;/* 새로 열면 늘 임무 없는 인재부터 */
  if(o.kind||o.mode)U.how='order';if(o.how)U.how=o.how;if('rid' in o)U.mrid=o.rid||null;if(!U.how||U.how==='town'&&!isKing())U.how='duty';
  return U.how==='duty'?asDuty():U.how==='town'?asTown():_ob(opt);};}
function dutyDialog(){if(isBoss())return orderBoard({how:'duty'});if(G.order)return orderDialog();return ask('📜 받은 명령','<p>지금 받은 명령이 없습니다. 왕이나 태수가 명령을 내리면 화면 위쪽에 나옵니다.</p><p class="small muted">태수가 되면 맡은 고을의 인재에게 임무를 부여할 수 있습니다.</p>',[{label:'닫기',value:1,cls:'primary'}]);}

// ---------- 상시 임무: 알맞은 정도 ----------
const DUTY_KIND={agri:'develop',comm:'commerce',army:'train',defend:'repair',order:'patrol'},DUTY_IC={agri:'cmFarm',comm:'cmTrade',army:'plArmy',defend:'plDefend',order:'plOrder'};
const dutyOf=o=>o.duty&&DUTIES[o.duty]?o.duty:'auto',dutyIc=k=>DUTY_IC[k]?uic(DUTY_IC[k]):DUTIES[k].icon;
function dutyGrade(o,d){if(DUTY_KIND[d])return odGrade(o,DUTY_KIND[d]);if(d==='search'){const v=ST(o,'cha');return v>=74?2:v<50?0:1;}return 1;}
const dutyApt=(o,d)=>DUTY_KIND[d]?odApt(o,DUTY_KIND[d]):statFactor(ST(o,'cha'));
const dutyBest=o=>Object.keys(DUTY_KIND).sort((a,b)=>dutyGrade(o,b)-dutyGrade(o,a)||dutyApt(o,b)-dutyApt(o,a))[0];
// 정하지 않은 인재는: 내가 있는 고을·맡기지 않은 고을에서는 쉬고, 그 밖의 고을에서는 태수가 고을 방침대로 부린다
const dutyFree=r=>{const g=r.governor?OFF(r.governor):null;return r.id===myRegionId()||r.policy==='manual'||!isKing()&&(!g||g.id===G.me)?'미배정':'고을 방침';};
function dutyFitHTML(o,d){if(DUTY_KIND[d])return odFitHTML(o,DUTY_KIND[d]);if(d==='search'){const g=OD_GR[dutyGrade(o,d)];return `<em class="od-gr ${g[0]}">${g[1]}</em> ${STAT_NAMES.cha} <b>${ST(o,'cha')}</b>`;}return `정${ST(o,'pol')} 통${ST(o,'lead')} 무${ST(o,'war')} 매${ST(o,'cha')}`;}
function dutyWarnHTML(o,d){if(dutyGrade(o,d)>0)return '';const b=dutyBest(o),ok=b!==d&&dutyGrade(o,b)>0;return `<span class="od-warn">⚠ 이 일은 그의 전문이 아닙니다. 다른 일을 시키는 것이 좋겠습니다.${ok?` <button type="button" class="small" data-dfix="${o.id}:${b}">${cJo(DUTIES[b].name,'으로','로')} 바꾸기</button>`:''}</span>`;}
function dutySet(o,d){o.duty=d==='auto'?null:d;o.dutyLog=null;}
// 방침마다 먼저 하는 일. 미배정 인재의 자동 수행(dutyFitWork)과 자동 배정(dutyAuto)이 함께 쓴다
const POL_MAIN={agri:['develop'],comm:['commerce'],grow:['develop','commerce'],order:['patrol','relief'],defend:['repair','train'],army:['train'],expand:['train']},polMul=(p,k)=>{const m=POL_MAIN[p];return !m?1:m.includes(k)?3:.6;};
const FIT_W=[.1,1,1.7],fitScore=(o,k,r,pol,need,used)=>(need[k]||0)*polMul(pol,k)*FIT_W[odGrade(o,k)]*odApt(o,k)*Math.pow(.5,used&&used[k]||0);
const fitTop=(o,r,pol,need)=>Math.max(...Object.keys(OD_BASE).map(k=>fitScore(o,k,r,pol,need)));
// 미배정 인재가 방침과 적성에 따라 한 가지 일을 한다. 급한 사정(내통·굶주림·부서진 고을·모자란 병력)과 병기 방침은 false를 돌려 전처럼 aiDomestic에 맡긴다
function dutyFitWork(n,r,o,canFeed,pol,used){const N=G.nations[n],tg=r.governor?OFF(r.governor):null;if(pol==='smith'||tg&&tg.traitorTo&&tg.traitorTo!==n)return false;
  if((r.food||0)<(popFood(r)+eatOf(r))*3&&r.agri<agriCap(r)-10&&pol!=='army'||r.damage>.15)return false;
  const border=neighborsOf(r.id).some(id=>R(id).owner!==n&&atWar(n,R(id).owner)),want=domWant(r,border,1,pol);
  if(canFeed&&troopsSum(r.troops)<want&&maxRecruit(r)>=200&&(odGrade(o,'train')>0||!used.army)){used.army=1;return false;}
  if(border&&N.gold>900&&!used.gear){used.gear=1;return false;}
  autoFill(n,r,o);if(N.gold<domReserve(n))return true;
  const need=orderNeed(r),L=Object.keys(OD_BASE).map(k=>({k,v:fitScore(o,k,r,pol,need,used)})).filter(x=>x.v>0).sort((x,y)=>y.v-x.v);
  for(const x of L.slice(0,3)){const res=doCommand(n,x.k,r.id,o.id);if(res&&res.ok){used[x.k]=(used[x.k]||0)+1;return true;}}return false;}
// 미배정 인재에게 적성과 고을 방침·사정에 맞는 상시 임무를 나눈다 (같은 고을에 같은 일이 몰리지 않게)
function dutyAuto(people){const cnt={};let n=0;for(const o of people){const c=cnt[o.location]=cnt[o.location]||{};if(o.duty)c[o.duty]=(c[o.duty]||0)+1;}
  const L=people.filter(o=>dutyOf(o)==='auto'&&!(o.injured>0)).sort((a,b)=>dutyApt(b,dutyBest(b))-dutyApt(a,dutyBest(a)));
  for(const o of L){const r=R(o.location),need=orderNeed(r),c=cnt[o.location];let b=null;for(const d in DUTY_KIND){const g=dutyGrade(o,d),w=(need[DUTY_KIND[d]]||0)+(d==='order'?(need.relief||0)*.5:d==='army'?(need.recruit||0)*.5:0),v=[.25,1,1.7][g]*dutyApt(o,d)*(.5+Math.min(100,w)/100)*Math.sqrt(polMul(r.policy||'balance',DUTY_KIND[d]))*Math.pow(.6,c[d]||0);if(!b||v>b.v)b={d,v};}
    if(!c.search&&dutyGrade(o,'search')>1&&dutyGrade(o,dutyBest(o))<2)b={d:'search'};/* 매력만 뛰어난 사람 하나는 인재 탐색 */
    dutySet(o,b.d);c[b.d]=(c[b.d]||0)+1;n++;}return n;}

// ---------- 화면: 상시 임무 ----------
function asDuty(){const U=UI.od,me=meOf();U.sort=U.sort||'fit';if(!DUTIES[U.dk]||U.dk==='auto'||U.dk==='rest')U.dk='agri';const ks=Object.keys(DUTIES).filter(k=>k!=='auto'&&k!=='rest')/* 휴식은 사람마다 고르는 목록에만 둔다 */,k=U.dk,D=DUTIES[k];
  const all=officersOf(G.player).filter(o=>canDuty(o)&&o.location&&R(o.location).owner===G.player);
  U.mrid=null;const scope=U.un?all.filter(odIdle):all,has=o=>dutyOf(o)===k;
  const cmp={fit:(a,b)=>has(b)-has(a)||dutyGrade(b,k)-dutyGrade(a,k)||dutyApt(b,k)-dutyApt(a,k),ap:(a,b)=>offAPMax(b)-offAPMax(a)||townSort(a,b),name:(a,b)=>a.name.localeCompare(b.name,'ko')}[U.sort]||(()=>0),L=scope.slice().sort(cmp);
  const grp=o=>has(o)?`현재 이 임무를 맡은 인재`:k==='rest'?'그 밖의 인재':[`${D.name} 적성이 낮은 인재`,`${D.name} 적성이 보통인 인재`,`${D.name} 적성이 높은 인재`][dutyGrade(o,k)];
  const row=o=>{const r=R(o.location);return `<label class="od-m" data-om="${o.id}"><input type="checkbox">${odFaceBtn(o,34)}<span class="od-mn"><b>${esc(o.name)}</b> ${personaTag(o)}<small><span class="od-fit"></span></small></span><select data-dk="${o.id}">${Object.keys(DUTIES).map(x=>`<option value="${x}">${x==='auto'?dutyFree(r):DUTIES[x].name}</option>`).join('')}</select><span class="od-mx"></span><span class="od-wl"></span></label>`;};
  let h='',g='';for(const o of L){if(U.sort==='fit'){const x=grp(o);if(x!==g){g=x;h+=`<div class="od-gh">${x} <small>${L.filter(p=>grp(p)===x).length}명</small></div>`;}}h+=row(o);}
  modal(`${asHead('duty')}${all.length?`<h4>① 임무 선택 <small class="muted">${esc(D.desc)}</small></h4><div class="od-kb">${ks.map(x=>`<button data-ok="${x}" class="${x===k?'on':''}">${dutyIc(x)} ${DUTIES[x].name} <small data-n="${x}"></small></button>`).join('')}<button id="as-auto" class="as-autob" title="임무 없는 인재마다 적성과 고을 사정에 맞는 상시 임무를 골라 맡깁니다">✨ 자동 배정 <small>${all.filter(o=>dutyOf(o)==='auto').length||''}</small></button></div>
    <h4>② 담당 인물 선택 <small class="muted">누르면 바로 배정되고, 다시 누르면 해제됩니다 · 초상화를 누르면 인물 정보</small></h4>
    <div class="line od-bar">${odTownHTML(all.length)}<select id="om-sort">${Object.entries(OD_SORT).map(([x,v])=>`<option value="${x}"${U.sort===x?' selected':''}>${v}</option>`).join('')}</select>${odUnHTML(all)}<span class="od-sp"></span><button class="small" id="as-none">전체 배정 해제</button></div>
    <div class="od-mlist as-list">${h||odNone}</div>`:`<p class="small muted">현재 임무를 부여할 인재가 없습니다. ${odOnly()}</p>`}
    <div class="modal-btns"><span class="small" id="om-sum" style="margin-right:auto;align-self:center"></span></div>`,box=>{const q=s=>box.querySelector(s),re=()=>{const l=q('.od-mlist'),t=l?l.scrollTop:0;asDuty();const l2=document.querySelector('.od-mlist');if(l2)l2.scrollTop=t;};asHeadBind(box);odFaceBind(box);
    const paint=()=>{box.querySelectorAll('[data-n]').forEach(e=>{const n=all.filter(o=>dutyOf(o)===e.dataset.n).length;e.textContent=n||'';});
      box.querySelectorAll('.od-m').forEach(el=>{const o=OFF(+el.dataset.om),r=R(o.location),d=dutyOf(o),on=d===k,od=orderOf(o.id),K=DUTY_KIND[d],lg=o.dutyLog&&o.dutyLog.turn>=G.turn-1?o.dutyLog:null;el.classList.toggle('on',on);el.classList.toggle('as-set',d!=='auto'&&!on);el.querySelector('input').checked=on;el.querySelector('select').value=d;
        el.querySelector('.od-fit').innerHTML=dutyFitHTML(o,on||d==='auto'||d==='rest'?k:d);el.querySelector('.od-wl').innerHTML=(d==='auto'?'':dutyWarnHTML(o,d))+(od&&d!=='auto'?`<span class="as-od">📯 특별 임무 중 — ${esc(orderText(od))}. 끝나면 상시 임무로 돌아갑니다</span>`:'');
        el.querySelector('.od-mx').innerHTML=lg&&!lg.ok&&d!=='auto'?`<em class="no" title="${esc(lg.msg)}">지난달 못 함</em>`:K?`<small>월 +${orderEst(o,K,r).toFixed(0)}</small>`:'';});
      const n=all.filter(o=>dutyOf(o)!=='auto').length;if(q('#om-sum'))q('#om-sum').innerHTML=all.length?`상시 임무를 정한 인재 <b>${n}</b>/${all.length}명 <span class="muted">· 비용은 해당 고을 창고에서 지출</span>`:'';};
    if(!all.length)return;
    box.querySelectorAll('.od-m input').forEach(c=>c.onchange=()=>{dutySet(OFF(+c.closest('.od-m').dataset.om),c.checked?k:'auto');sfx('click');paint();});
    box.querySelectorAll('[data-dk]').forEach(s=>s.onchange=()=>{dutySet(OFF(+s.dataset.dk),s.value);sfx('click');paint();});
    q('.od-mlist').onclick=e=>{const b=e.target.closest('[data-dfix]');if(!b)return;e.preventDefault();const [id,d]=b.dataset.dfix.split(':');dutySet(OFF(+id),d);sfx('click');paint();};
    box.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>{U.dk=b.dataset.ok;asDuty();});q('#om-sort').onchange=e=>{U.sort=e.target.value;asDuty();};q('#od-un').onchange=e=>{U.un=e.target.checked;asDuty();};

    const auto=()=>{const L=all.filter(o=>dutyOf(o)==='auto'),n=dutyAuto(all);if(n)U.un=false;/* 누구에게 무엇이 갔는지 보이게 */const c={};for(const o of L)if(o.duty)c[o.duty]=(c[o.duty]||0)+1;toast(n?`적성에 맞게 ${n}명 배정 — ${Object.entries(c).map(([d,x])=>`${DUTIES[d].name} ${x}`).join(' · ')}`:'맡길 수 있는 인재가 없습니다 (다친 사람은 쉽니다)',4000);re();};
    q('#as-auto').onclick=()=>{if(all.some(o=>dutyOf(o)==='auto'&&!(o.injured>0)))return auto();sureAsk('모두 다시 배정','임무 없는 인재가 없습니다. 모든 인재의 상시 임무를 적성에 맞게 새로 나눌까요? 휴식 중인 인재와 특별 임무는 그대로 둡니다.',()=>{for(const o of all)if(o.duty!=='rest')dutySet(o,'auto');auto();});};
    q('#as-none').onclick=()=>{const n=all.filter(o=>o.duty).length;if(!n)return toast('배정된 상시 임무가 없습니다');sureAsk('상시 임무 전체 배정 해제',`인재 ${n}명의 상시 임무 배정을 해제합니다. 특별 임무는 유지됩니다.`,()=>{for(const o of all)dutySet(o,'auto');asDuty();});};
    paint();});}

// ---------- 화면: 고을 방침 (왕) ----------
const polName=k=>k==='manual'?'맡기지 않음':(POLICIES[k]||POLICIES.balance).replace(/^\S+\s/,''),polKeys=()=>[...Object.keys(POLICIES),'manual'],polOf=r=>POLICIES[r.policy]||r.policy==='manual'?r.policy:'balance';
const POL_WAR={home:'출정하지 않음',counter:'반격만',active:'스스로 출정'};
function asTown(){const U=UI.od,ks=polKeys();if(!ks.includes(U.pk))U.pk='balance';const k=U.pk,mine=myRegionId(),cap=G.nations[G.player].capital,edge=r=>neighborsOf(r.id).some(x=>R(x).owner!==G.player&&atWar(G.player,R(x).owner)),E={};
  const L=delegRegs().slice();for(const r of L)E[r.id]=edge(r);L.sort((a,b)=>E[b.id]-E[a.id]||a.displayName.localeCompare(b.displayName,'ko'));
  const row=r=>{const g=r.governor?OFF(r.governor):null,ok=g&&g.status==='active'&&g.location===r.id,offs=officersOf(G.player).filter(o=>o.location===r.id),n=offs.filter(dutyOn).length;
    return `<label class="od-m" data-tr="${r.id}"><input type="checkbox">${ok?odFaceBtn(g,34):'<span class="as-nog">—</span>'}<span class="od-mn"><b class="ev-town">${esc(r.displayName)}</b>${r.id===cap?' <span class="tag">도읍</span>':''}${E[r.id]?' <span class="tag as-edge">국경</span>':''}<small>${ok?`태수 ${esc(g.name)} (정치 ${ST(g,'pol')})`:'태수 없음'} · 인재 ${offs.length}명</small><small>${n?`상시 임무 ${n}명 · `:''}병력 ${fmt(troopsSum(r.troops))} · 민심 ${Math.round(r.loyalty)}</small></span><select data-tp="${r.id}">${ks.map(x=>`<option value="${x}">${polName(x)}</option>`).join('')}</select><span class="od-mx"></span></label>`;};
  modal(`${asHead('town')}<p class="small muted" style="margin:2px 0 6px">내가 없는 고을의 인재는 <b>태수의 지휘 아래</b> 고을 방침과 적성에 따라 매월 자동으로 일합니다.${mine&&R(mine)?` 내가 있는 ${esc(R(mine).displayName)}${cJo(R(mine).displayName,'은','는').slice(R(mine).displayName.length)} 직접 다스립니다.`:''}</p>
    ${L.length?`<h4>① 방침 선택 <small class="muted">${k==='manual'?'태수에게 맡기지 않습니다. 전에 정해 둔 상시 임무만 이어집니다':POLICY_DESC[k]}</small></h4><div class="od-kb">${ks.map(x=>`<button data-ok="${x}" class="${x===k?'on':''}">${uic(POL_IC[x])} ${polName(x)} <small data-n="${x}"></small></button>`).join('')}</div>
    <div class="line od-bar"><h4 style="margin:0">② 대상 고을 선택 <small class="muted">누르면 바로 적용됩니다</small></h4><span class="od-sp"></span><button class="small" id="as-map">🗺 지도에서 선택</button><button class="small" id="as-all">전체 고을에 적용</button></div>
    <div class="od-mlist as-list">${L.map(row).join('')}</div>`:'<p class="small muted">맡길 다른 고을이 없습니다.</p>'}
    <div class="modal-btns"><label class="small" style="margin-right:auto;align-self:center"><input type="checkbox" id="auth-ask" ${G.authAsk?'checked':''}> 태수가 출정하기 전에 나에게 묻기 (모든 고을)</label></div>`,box=>{const q=s=>box.querySelector(s);asHeadBind(box);odFaceBind(box);q('#auth-ask').onchange=e=>{G.authAsk=e.target.checked;};if(!L.length)return;
    const paint=()=>{box.querySelectorAll('[data-n]').forEach(e=>{e.textContent=L.filter(r=>polOf(r)===e.dataset.n).length||'';});box.querySelectorAll('.od-m').forEach(el=>{const r=R(+el.dataset.tr),p=polOf(r),a=authOf(r);el.classList.toggle('on',p===k);el.querySelector('input').checked=p===k;el.querySelector('select').value=p;el.querySelector('.od-mx').innerHTML=a==='home'?'':`<small${a==='active'?' class="as-hot"':''}>${POL_WAR[a]}</small>`;});};
    box.querySelectorAll('.od-m input').forEach(c=>c.onchange=()=>{const r=R(+c.closest('.od-m').dataset.tr);r.policy=c.checked?k:'balance';sfx('click');paint();});
    box.querySelectorAll('[data-tp]').forEach(s=>s.onchange=()=>{R(+s.dataset.tp).policy=s.value;sfx('click');paint();});
    box.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>{U.pk=b.dataset.ok;asTown();});q('#as-map').onclick=()=>{UI.asBack=true;closeModal();delegMap();};
    q('#as-all').onclick=()=>sureAsk('모든 고을에 같은 방침',`고을 ${L.length}곳을 모두 「${polName(k)}」${cJo(polName(k),'으로','로').slice(polName(k).length)} 바꿉니다.`,()=>{for(const r of L)r.policy=k;asTown();});paint();});}
// 지도에서 방침을 고르고 나면, 이 창에서 갔을 때는 이 창으로 돌아온다
function delegDone(){const b=UI.asBack;UI.asBack=false;closeModal();refreshAll();if(b)orderBoard({how:'town'});}
