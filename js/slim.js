/* ============================================================================
   화면 정리 — 지도를 넓게, 나머지는 눌러서 연다 (지운 기능은 없고 자리만 옮긴다)
   - 위: 날짜·행동력 · 금전 · 식량 · 병력 · 알림 배지(적군 · 초대 · 회맹 · 명령 · 가는 중 — 있을 때만)
   - 아래: 소식 한 줄 · 내 고을 · 외교·회맹(신하는 건의) · 요약 · ☰ 메뉴 · 다음 달로
   - 고을을 누르면 고을 창(정보·내정·군사·배치)이 열린다. 오른쪽 클릭·길게 누르기는 빠른 명령
   - 위쪽 줄에 있던 단추는 새로 만들지 않고 그 단추 그대로 ☰ 메뉴로 옮긴다 (id·하는 일이 같다). 모르는 단추는 「설정」에 모인다
   ============================================================================ */
const SL={view:'town',tab:'info',ftab:'info',t:0,menu:'role',last:0,open:new Set()};
const slRoot=document.documentElement;slRoot.classList.add('slim');
const slOn=()=>slRoot.classList.contains('side-on'),slPh=()=>slRoot.classList.contains('phone');
const slRole=()=>isWander()?['🏕','방랑군']:isKing()?['👑','군주']:isBoss()?['🏯','태수']:['⚔','장수'];

/* ---------- 고을 창 여닫기 ---------- */
function slOpen(v,tab){if(!G||UI.screen!=='strategy')return;clearTimeout(SL.t);const was=slOn();if(v)SL.view=v;if(tab){const r=MV.sel&&R(MV.sel);if(r&&r.owner===G.player)SL.tab=tab;else SL.ftab=tab;}
  slRoot.classList.add('side-on');renderSide();if(!was||v){const s=$('side');if(s)s.scrollTop=0;}if(SL.view==='town')slSeen();if(typeof mpPlace==='function'&&MP.on)mpPlace();}
function slClose(){clearTimeout(SL.t);slQuickOff();if(!slOn())return false;slRoot.classList.remove('side-on');MV.dirty=true;if(typeof mpPlace==='function'&&MP.on)mpPlace();return true;}
// 열린 창에 고른 고을이 가리면 지도를 그만큼 비킨다
function slSeen(){const s=$('side'),cv=MV.cv,d=MV.sel&&MAP_DEF.regions[MV.sel-1];if(!s||!cv||!d)return;const V=mapView(),b=cv.getBoundingClientRect(),q=s.getBoundingClientRect(),k=V.s/V.dpr,x=b.left+(d.x-V.x0)*k,y=b.top+(d.y-V.y0)*k;
  if(q.width<b.width*.8){const over=x-(q.left-70);if(over>0&&x<=b.right+40)MV.cam.x+=over/k;}else{const over=y-(q.top-60);if(over>0&&y<=b.bottom+40)MV.cam.y+=over/k;}}
{const _mc=UI.mapClick;UI.mapClick=function(id){const pick=!!UI.mapPick;if(!pick&&!slOn())MV.sel=null;const r=_mc.apply(this,arguments);if(!pick&&id&&!MV.sel){MV.sel=id;slClose();return r;}/* 고른 고을을 또 누르면 창을 닫는다 */if(pick||!id||UI.mapPick||UI.screen!=='strategy')return r;slQuickOff();clearTimeout(SL.t);
  // 두 번 누르기(들어가기)와 헷갈리지 않게 잠깐 기다렸다가 연다
  if(slOn()){SL.view='town';renderSide();}else SL.t=setTimeout(()=>{if(UI.screen==='strategy'&&!UI.mapPick&&$('modal').hidden)slOpen('town');},tchOn()?370:280);return r;};
 $('map').addEventListener('dblclick',()=>clearTimeout(SL.t),true);
 const _pm=UI.pickOnMap;UI.pickOnMap=function(){slClose();slMenu(false);return _pm.apply(this,arguments);};
 const _tf=townFocus;townFocus=function(){const r=_tf.apply(this,arguments);if(!UI.mapPick&&UI.screen==='strategy')slOpen('town');return r;};
 const _es=enterStrategy;enterStrategy=function(){if(UI.screen!=='strategy')slClose();return _es.apply(this,arguments);};}

/* ---------- 고을 창: 갈피 나누기 ---------- */
const SL_TABS={my:[['info','정보'],['dom','내정'],['mil','군사'],['ppl','배치']],foe:[['info','정보'],['dip','외교'],['mil','군사'],['ppl','인물·잠입']]};
function slPart(n){const h=n.outerHTML||'',f=n.dataset&&n.dataset.fold;if(f==='sd-meter')return 'dom';if(f==='sd-troop')return 'mil';if(f==='sd-offs')return 'ppl';
  if(/infil/.test(n.className||'')||/infilMenu|infilDo/.test(h))return 'ppl';if(/marchDialog\(|raidDialog|reinforceDialog|aidDialog|병기·함선|이 고을을 노립니다|bandHire|bandFight|도적|산적/.test(h))return 'mil';
  if(/neglect/.test(n.className||''))return 'dom';if(/^(내 관할|★|고을 방침)/.test((n.textContent||'').trim()))return 'head';if(/^태수 /.test((n.textContent||'').trim())&&!/kv/.test(n.className||''))return 'ppl';if(/quickMeet|officerDetail\(/.test(h))return 'ppl';return 'info';}
const slBtnPart=b=>{const f=b.getAttribute('onclick')||'';return /openRegion|goThere|goVisit/.test(f)?'head':/marchDialog|transferDialog|pickMarchSource|raid|aid/i.test(f)?'mil':/delegPolicy/.test(f)?'dom':/orderBoard/.test(f)?'ppl':'info';};
function slArrange(){const s=$('side');if(!s||!G||G.over||s.querySelector(':scope>.sl-top'))return;const kids=[...s.children],town=kids.find(x=>x.classList.contains('sd-town')),r=MV.sel&&R(MV.sel),mine=!!r&&r.owner===G.player,dip=kids.filter(x=>x.matches('.sd-diplo,.sd-empty,.sd-cap'));
  const sum=document.createElement('div');sum.className='sl-sum';const rest=kids.filter(x=>x!==town&&!dip.includes(x)),first=x=>x.matches('.threat,.trip-card,.wander');rest.filter(first).forEach(x=>sum.append(x));if(!isWander())sum.insertAdjacentHTML('beforeend',slSumHTML());rest.filter(x=>!first(x)).forEach(x=>sum.append(x));
  const box=document.createElement('div');box.className='sl-town';
  if(town&&r){const P={},pane=k=>P[k]||(P[k]=Object.assign(document.createElement('div'),{className:'sl-pane'})),head=document.createElement('div');head.className='sl-hd';const h3=town.querySelector(':scope>h3');let row=null;
    if(h3){const m=h3.nextElementSibling;head.append(h3);if(m&&m.matches('.small.muted'))head.append(m);}
    for(const n of [...town.children]){if(n.classList.contains('btnrow')){for(const b of [...n.children]){const k=slBtnPart(b);if(k==='head'){row=row||Object.assign(document.createElement('div'),{className:'btnrow sl-go'});row.append(b);}else{let w=pane(k).querySelector(':scope>.btnrow.sl-br');if(!w){w=Object.assign(document.createElement('div'),{className:'btnrow sl-br'});P[k].prepend(w);}w.append(b);}}n.remove();continue;}
      const k=slPart(n);if(k==='head')head.append(n);else pane(mine?k:k==='dom'?'info':k).append(n);}
    if(mine)pane('dom').insertAdjacentHTML('afterbegin',slPlaces(r));else if(dip.length)dip.forEach(x=>pane('dip').append(x));
    if(row)head.append(row);const T=SL_TABS[mine?'my':'foe'].filter(([k])=>P[k]&&P[k].childNodes.length),cur=T.find(([k])=>k===(mine?SL.tab:SL.ftab))||T[0];
    town.append(head);if(T.length>1){const b=document.createElement('div');b.className='sl-tabs';b.innerHTML=T.map(([k,n])=>`<button type="button" class="${cur&&cur[0]===k?'on':''}" data-slt="${k}">${n}</button>`).join('');town.append(b);}
    for(const [k] of T){P[k].hidden=k!==cur[0];P[k].dataset.pane=k;town.append(P[k]);}box.append(town);}
  else dip.forEach(x=>box.append(x));
  if(!town)SL.view='sum';const v=SL.view,n=slMoves(),top=document.createElement('div');top.className='sl-top';
  top.innerHTML=`<div class="sl-seg">${town?`<button type="button" class="${v==='town'?'on':''}" data-slv="town">🏯 고을</button>`:''}<button type="button" class="${v==='sum'?'on':''}" data-slv="sum">📊 ${isWander()?'무리':'요약'}${n?` <em>${n}</em>`:''}</button></div><button type="button" class="sl-x" data-slx title="닫기 (Esc)">✕</button>`;
  box.hidden=v!=='town';sum.hidden=v!=='sum';s.append(top,box,sum);}
{const _rs=renderSide;renderSide=function(){const s=$('side'),y=s?s.scrollTop:0,k=SL.view+MV.sel,same=k===SL.key,r=_rs.apply(this,arguments);try{slArrange();slBadges();}catch(e){console.error(e);}if(s&&same)s.scrollTop=y;SL.key=SL.view+MV.sel;return r;};}
$('side').addEventListener('click',e=>{const q=x=>e.target.closest(x);let b;if(q('[data-slx]')){slClose();sfx('click');return;}
  if(b=q('[data-slv]')){SL.view=b.dataset.slv;renderSide();$('side').scrollTop=0;sfx('click');return;}
  if(b=q('[data-slt]')){const r=R(MV.sel),k=b.dataset.slt;if(r&&r.owner===G.player)SL.tab=k;else SL.ftab=k;for(const p of $('side').querySelectorAll('.sl-pane'))p.hidden=p.dataset.pane!==k;for(const x of $('side').querySelectorAll('[data-slt]'))x.classList.toggle('on',x===b);sfx('click');return;}
  if(b=q('[data-slp]')){slPlace(+b.dataset.r,b.dataset.slp);return;}
  if(b=q('[data-slg]')){MV.sel=+b.dataset.slg;mapFocus(MV.sel);slOpen('town',b.dataset.k||'info');sfx('click');return;}
  if(b=q('[data-slm]')){slCall(b.dataset.slm);return;}
  if(q('.threat a'))setTimeout(()=>slOpen('town','mil'),0);});
// 내정 갈피: 시설로 바로 가기 (돌볼 수 있는 고을만)
function slPlaces(r){if(!canManage(r.id))return '<p class="small muted">이 고을의 시설은 직접 가 있거나 내 관할일 때 돌볼 수 있습니다.</p>';const A=PLACES.filter(p=>!p.cond||p.cond(r));
  return `<div class="sl-plc">${PLACE_GROUPS.filter(g=>g.ids.length).map(g=>{const L=A.filter(p=>g.ids.includes(p.id)).sort((a,b)=>g.ids.indexOf(a.id)-g.ids.indexOf(b.id));return L.length?`<div><b>${g.icon} ${g.name}</b><span>${L.map(p=>`<button type="button" class="small" data-slp="${p.id}" data-r="${r.id}" title="${esc(PLACE_DESC[p.id]||'')}">${esc(placeName(p,r))}</button>`).join('')}</span></div>`:'';}).join('')}</div>`;}
async function slPlace(id,p){if(!canManage(id))return;UI._care=id;await UI.openRegion(id);if(UI.screen==='region'&&UI.region===id)UI.openPlace(p);}

/* ---------- 요약: 살필 고을 · 장수 ---------- */
const slMoves=()=>{const own=G.player;return (G.marches||[]).filter(m=>m.nation===own||R(m.to).owner===own||visibleMarch(m)).length+(G.convoys||[]).filter(c=>c.nation===own).length;};
function slSumHTML(){const K=isKing(),me=meOf();if(!me)return '';const regs=K?regionsOf(G.player):[...ruleDomain()].map(R).filter(Boolean),bad=[];
  for(const r of regs){const w=[],net=foodNet(r),m=net<0?(r.food||0)/-net:99;if(G.marches.some(x=>x.nation!==G.player&&x.to===r.id))w.push('⚔ 적군');if(r.calamity)w.push(CALAMITY[r.calamity.k].name);if(r.loyalty<40)w.push(`민심 ${Math.round(r.loyalty)}`);if(m<3)w.push(`식량 ${m.toFixed(1)}달`);if(r.order<35)w.push(`치안 ${Math.round(r.order)}`);if(K&&!r.governor&&r.id!==myRegionId())w.push('태수 없음');if(w.length)bad.push({r,w});}
  bad.sort((a,b)=>b.w.length-a.w.length);const L=officersOf(G.player).filter(o=>o.status==='active'),idle=L.filter(o=>o.id!==G.me&&(o.ap||0)>0&&!o.travel&&!o.marching).length,hurt=L.filter(o=>o.injured>0||o.sick>0).length,low=L.filter(o=>!o.king&&o.loyalty<50).length,b=(k,t)=>`<button type="button" class="small" data-slm="${k}">${t}</button>`;
  return `${regs.length?`<div class="card"><h3>🌾 내정 요약 <span class="small muted">${K?'우리':'내 관할'} ${regs.length}곳</span></h3>${bad.length?`<div class="sl-bad">${bad.slice(0,6).map(x=>`<button type="button" data-slg="${x.r.id}" data-k="${x.w[0]==='⚔ 적군'?'mil':'dom'}"><b>${esc(x.r.displayName)}</b><span>${x.w.map(esc).join(' · ')}</span></button>`).join('')}</div>${bad.length>6?`<div class="small muted">이 밖에 ${bad.length-6}곳</div>`:''}`:'<div class="small muted">급히 살필 고을이 없습니다.</div>'}<div class="btnrow">${b('fin','재무')}${b('jobs','임무·소문')}</div></div>`:''}
  <div class="card"><h3>🧑 장수 요약 <span class="small muted">${L.length}명</span></h3><div class="kv"><span>일할 수 있음</span><span>${idle}명</span><span>다치거나 앓음</span><span>${hurt}명</span>${K?`<span>충성 낮음</span><span>${low?`<b class="red">${low}명</b>`:'없음'}</span>`:''}</div><div class="btnrow">${b('people','인재 명단')}${isBoss()?b('assign','임무 부여'):b('duty','받은 명령')}</div></div>`;}

/* ---------- 빠른 명령: 오른쪽 클릭 · 길게 누르기 ---------- */
function slQuickOff(){const q=$('sl-quick');if(q)q.remove();return !!q;}
function slQuick(id,x,y){if(!id||!G||G.over||UI.mapPick||UI.screen!=='strategy')return;clearTimeout(SL.t);slQuickOff();if(MV.drag)MV.drag.moved=true;MV.sel=id;SL.view='town';renderSide();const r=R(id),s=$('side'),q=document.createElement('div');q.id='sl-quick';
  q.innerHTML=`<div class="sq-h"><b style="color:${natCol(r.owner)}">${esc(r.displayName)}</b> <small>${r.owner==='중립'?'빈 땅':esc(r.owner)}</small></div><div class="sq-c"></div><div class="sq-t">${[...s.querySelectorAll('[data-slt]')].map(b=>`<button type="button" class="small" data-q="${b.dataset.slt}">${b.textContent}</button>`).join('')}</div>`;
  const c=q.querySelector('.sq-c');for(const b of s.querySelectorAll('.sl-town .btnrow>button'))if(b.getAttribute('onclick'))c.append(b.cloneNode(true));if(!c.children.length)c.remove();
  q.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;slQuickOff();if(b.dataset.q)slOpen('town',b.dataset.q);});document.body.append(q);const w=q.offsetWidth,h=q.offsetHeight;q.style.left=Math.max(6,Math.min(innerWidth-w-6,x+6))+'px';q.style.top=Math.max(6,Math.min(innerHeight-h-6,y+6))+'px';sfx('click');}
{const cv=$('map');let lp=null,t0=0;const fire=(x,y)=>{if(performance.now()-t0<700)return;t0=performance.now();slQuick(regionAt(mapPoint({clientX:x,clientY:y})),x,y);};
  cv.addEventListener('contextmenu',e=>{e.preventDefault();if(lp){clearTimeout(lp.t);lp=null;}fire(e.clientX,e.clientY);});
  cv.addEventListener('pointerdown',e=>{if(lp){clearTimeout(lp.t);lp=null;return;}if(e.pointerType!=='touch')return;const x=e.clientX,y=e.clientY;lp={x,y,t:setTimeout(()=>{lp=null;if(typeof tchBuzz==='function')tchBuzz(18);fire(x,y);},560)};});
  cv.addEventListener('pointermove',e=>{if(lp&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>10){clearTimeout(lp.t);lp=null;}});for(const k of ['pointerup','pointercancel'])cv.addEventListener(k,()=>{if(lp){clearTimeout(lp.t);lp=null;}});
  addEventListener('pointerdown',e=>{if(!e.target.closest||!e.target.closest('#sl-quick'))slQuickOff();},true);}

/* ---------- 아래 줄 ---------- */
const slDock=document.createElement('nav');slDock.id='sl-dock';slDock.innerHTML='<div id="sl-news"></div><button type="button" data-d="town"></button><button type="button" data-d="dip"></button><button type="button" data-d="sum"></button><button type="button" data-d="menu">☰<span> 메뉴</span><i class="jb-n" hidden></i></button>';
document.querySelector('#strategy .strat-body').after(slDock);$('sl-news').append($('logbar'));slDock.append($('btn-end'));
slDock.addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b||!G)return;const k=b.dataset.d;sfx('click');if(k==='menu')return slMenu();if(k==='town')return isWander()?goVisit():SL.esc();if(k==='sum'){if(slOn()&&SL.view==='sum')return slClose();return slOpen('sum');}
  if(isWander())return wayDialog();if(isKing())return diploDialog();if(kingOf(G.player))return petitionDialog();toast('지금은 건의를 올릴 왕이 없습니다');});
{const L=$('logbar');let t=0;L.addEventListener('click',e=>{if(e.target.closest('a,button,[onclick],.tn,.nl')||String(getSelection()))return;clearTimeout(t);if(e.detail<2)t=setTimeout(()=>{slDock.classList.toggle('news');L.scrollTop=0;},230);});L.addEventListener('dblclick',()=>{clearTimeout(t);slDock.classList.remove('news');});L.title='누르면 펼치고, 두 번 누르면 크게 봅니다';}
function slDockDraw(){if(!G)return;const set=(k,h,t)=>{const b=slDock.querySelector(`[data-d="${k}"]`);if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h;b.title=t;}},n=slMoves();set('town','🏯<span> 내 고을</span>','내가 있는 고을로 들어갑니다 (Esc)');
  isWander()?set('dip','🧭<span> 내 길</span>','내가 걷는 길을 봅니다'):isKing()?set('dip','🤝<span> 외교·회맹</span>','다른 나라와의 외교와 회맹'):set('dip','🙏<span> 건의</span>','왕에게 건의하고 청합니다');
  set('sum',`📊<span> ${isWander()?'무리':'요약'}</span>${n?`<i class="jb-n">${n}</i>`:''}`,'살필 고을 · 장수 · 움직이는 군대와 수송대');}

/* ---------- 알림 배지 ---------- */
const slBdg=[document.createElement('div'),document.createElement('div')];slBdg.forEach(b=>b.className='sl-bdg');$('tb-res').after(slBdg[0]);$('rg-res').after(slBdg[1]);
function slBadges(){if(!G||G.over){slBdg.forEach(b=>b.innerHTML='');return;}slDockDraw();const L=[],me=meOf(),add=(k,t,c,ti)=>L.push(`<button type="button" class="${c||''}" data-b="${k}" title="${ti||''}">${t}</button>`);
  const th=(G.marches||[]).filter(m=>m.nation!==G.player&&R(m.to).owner===G.player).length;if(th)add('foe',`⚔ 적군 ${th}`,'hot','우리 고을로 오는 적군이 있습니다');
  if(me){const m=typeof hmOf==='function'?hmOf(hmMe()):null,inv=MP.on&&typeof MPD!=='undefined'?MPD.in.filter(d=>MPD_ICON[d.k]):[],hi=inv.filter(d=>d.k==='hm').length,etc=inv.length-hi+(MP.on&&typeof MPT!=='undefined'?MPT.fold.filter(x=>!x.done).length:0);
    if(hi)add('inv','🍶 회맹 초대','hot','회맹 초대에 답합니다');if(m)m.st==='open'&&me.hm.step==='in'?add('hmin','🍶 회맹 열림','hot','회맹이 열린 고을로 갑니다. 자리는 그곳 관청에 있습니다'):add('hm','🍶 회맹 준비 중','','회맹이 어떻게 되어 가는지 봅니다');for(const q of hmKnowL())add('hs:'+q.id,`🍶 ${esc(R(q.rid).displayName)} 회맹`,'',q.st==='open'?'왕들이 모여 있습니다. 누가 왔는지 봅니다':'왕들이 모이는 중입니다. 누가 오는지 봅니다');
    if(etc)add('inv',`📨 청 ${etc}`,'hot','다른 사람이 보낸 청에 답합니다');if(!isKing()&&!isWander()&&G.order)add('ord','📜 명령','','나에게 내려온 명령');if(G.haul)add('haul','🚚 수송 임무','','맡은 수송 임무');if(me.hit)add('hit','🔪 맡은 일','hot','은밀히 맡은 일과 남은 기한을 봅니다');
    const inf=infilOf();if(inf)add('inf','🥷 잠입 중','hot',`${esc(R(inf.r).displayName)} 성안에 있습니다`);
    const e=typeof envMe==='function'&&envMe(),cv=myConvoy(),far=m&&typeof hmAway==='function'&&hmAway(me)&&me.hm.step!=='in'||me.hm&&me.hm.step==='back';if(e||cv||far||me.marching)add('trip',e&&e.step==='stay'?'📜 사신 일':me.marching&&!cv?'⚔ 출정 중':'🚶 가는 중','','어디로 가는지 봅니다');}
  const h=L.join('');for(const b of slBdg)if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h;}const n=typeof jbList==='function'&&me?jbList().length:0;for(const i of document.querySelectorAll('[data-d="menu"] .jb-n,#sl-rgm .jb-n')){i.textContent=n||'';i.hidden=!n;}}
for(const b of slBdg)b.addEventListener('click',e=>{const x=e.target.closest('[data-b]');if(!x)return;const k=x.dataset.b;sfx('click');if(k==='hmin')return hmTown();if(k==='hm')return hmStatus();if(k.startsWith('hs:'))return hmSeeDialog(k.slice(3));if(k==='ord')return orderDialog();if(k==='haul')return haulDialog();if(k==='hit')return jobsDialog();if(k==='inv'){if(!MPD.view){const f=MPD.in.some(d=>MPD_ICON[d.k]);if(f)mpPopNext();else{const V=MPT.fold.find(q=>!q.done);if(V)tkShow(V);}}return;}
  if(UI.screen!=='strategy')enterStrategy();if(k==='inf'){const f=infilOf();if(f){MV.sel=f.r;mapFocus(f.r);slOpen('town','ppl');}return;}slOpen('sum');});
{const _rt=renderTop;renderTop=function(){const r=_rt.apply(this,arguments);try{slBadges();}catch(e){console.error(e);}return r;};setInterval(()=>{if(G&&!G.over&&(UI.screen==='strategy'||UI.screen==='region'))try{slBadges();}catch(e){}},1000);}

/* ---------- ☰ 메뉴 ---------- */
const slMenuEl=document.createElement('div');slMenuEl.id='sl-menu';slMenuEl.hidden=true;document.body.append(slMenuEl);
const SLE={};{const T=document.querySelector('#strategy .tb-btns'),g=q=>T.querySelector(q);Object.assign(SLE,{people:g('#btn-people'),court:g('#btn-court'),fin:g('.btn-fin'),jobs:g('.btn-jobs'),log:g('#btn-log'),save:g('#btn-save'),mp:g('#btn-mplive'),watch:g('#btn-watch'),lab:g('#btn-lab'),fs:g('#btn-fs'),sound:g('#btn-sound'),home:g('.btn-home'),mode:g('#map-mode')});
  const known=new Set(Object.values(SLE));let i=0;for(const e of [...T.children])if(!known.has(e))SLE['x'+i++]=e;/* 나중에 다른 파일이 붙인 단추 */T.remove();}
const SL_N={people:'인재',court:'궁궐·관청',fin:'재무',jobs:'임무·소문',log:'보고',save:'저장·불러오기',mp:'친구와 함께',watch:'전투 관전 설정',lab:'실험실',fs:'글씨 크기',sound:'소리',home:'메인 화면'},SL_KEEP=['fs','sound'];
const slCall=k=>{if(k==='assign')return orderBoard({rid:null});if(k==='duty')return dutyDialog();const e=SLE[k];if(e)e.click();};
function slMenu(v){const on=v==null?slMenuEl.hidden:v;if(!on){if(slMenuEl.hidden)return false;slMenuEl.hidden=true;return true;}if(!G)return false;slQuickOff();slMenuEl.hidden=false;slMenuDraw();return true;}
function slMenuDraw(){const [ri,rn]=slRole(),K=isKing(),W=isWander(),me=meOf(),tb=[['role',`${ri} ${rn}`],['me','🙋 나'],['map','🗺 지도'],['set','⚙ 설정']],cur=SL.menu;const fn=(ic,n,f,t)=>({ic,n,f,t}),el=k=>({k});
  const S={role:W?[['무리 돌보기',[el('people'),el('jobs'),fn('🏘','머무는 고을로',()=>goVisit()),fn('📊','무리 요약',()=>slSumGo())],1],['기록',[el('log')],1]]:
      [['나라 살림',[el('people'),el('court'),el('fin'),el('jobs'),...(isBoss()?[fn('📋','임무 부여',()=>orderBoard({rid:null}))]:[fn('📜','받은 명령',()=>dutyDialog())]),fn('📊','요약',()=>slSumGo())],1],
       K?['외교',[fn('🤝','외교·회맹',()=>diploDialog()),fn('🏳','우리 나라 정보',()=>nationInfo())],1]:['왕과 나라',[fn('🙏','왕에게 건의',()=>kingOf(G.player)?petitionDialog():toast('지금은 건의를 올릴 왕이 없습니다')),fn('🏳','우리 나라 정보',()=>nationInfo())],1],
       ['기록',[el('log'),fn('📖','실록',()=>silDialog())],1]],
    me:[['내 정보',me?[fn('🙋','내 인물 정보',()=>officerDetail(me.id)),fn('📣','명성',()=>fameDialog()),fn('🎒','보물·소지품',()=>treasureDialog()),...(W?[]:[fn('🏠','가문·혼인',()=>familyDialog(1))]),fn('🕸','인물 관계도',()=>relationsDialog())]:[],1]],
    map:[['지도 보기',[{mode:1},fn('🚩','나라 목록·기호 설명',()=>{if(UI.screen!=='strategy')enterStrategy();legendFold(false);}),fn('🔎','고을 찾기',()=>{if(UI.screen!=='strategy')enterStrategy();setTimeout(()=>$('mf-in').focus(),60);}),fn('◎','내 위치',()=>{if(UI.screen!=='strategy')enterStrategy();$('btn-me').click();})],1],['조작법',[{help:1}],0]],
    set:[['이 판',[el('save'),el('mp'),el('home')],1],['화면·소리',[el('fs'),el('sound')],1],['진행',[el('watch'),el('lab'),...Object.keys(SLE).filter(k=>/^x\d/.test(k)).map(el)],1]]}[cur];
  slMenuEl.innerHTML=`<div class="sm-box"><div class="sm-h"><b>☰ 메뉴</b><button type="button" class="sl-x" data-mx title="닫기 (Esc)">✕</button></div><div class="sl-tabs">${tb.map(([k,n])=>`<button type="button" class="${k===cur?'on':''}" data-mt="${k}">${n}</button>`).join('')}</div><div class="sm-b"></div>${cur==='role'?`<details class="sm-g" open><summary>나라 창고와 수치</summary><div class="sm-res tb-res">${resHTML()}</div></details>`:''}</div>`;
  const B=slMenuEl.querySelector('.sm-b');for(const [t,L,open] of S){const d=document.createElement('details');d.open=!!open;d.className='sm-g';d.innerHTML=`<summary>${t}</summary><div class="sm-l"></div>`;const l=d.lastElementChild;
    for(const x of L){if(x.k&&!SLE[x.k])continue;if(x.help){l.insertAdjacentHTML('beforeend',`<ul class="small">${(tchOn()?['누르기 — 고을 창 열기','길게 누르기 — 빠른 명령','두 번 누르기 — 그 고을로 들어가기·가기','끌기 — 지도 옮기기 · 두 손가락 — 확대·축소']:['클릭 — 고을 창 열기','오른쪽 클릭 — 빠른 명령','더블클릭 · F1 — 고을 안으로 들어가기','휠 · ＋ － — 확대·축소 · 0 — 전체 보기','/ — 고을 찾기 · 끌기 · 방향키 · WASD — 이동','Esc — 열린 창 닫기, 없으면 내 고을로']).map(h=>`<li>${h}</li>`).join('')}</ul>`);continue;}
      if(x.mode){const w=document.createElement('label');w.className='sm-i sm-m';w.append('🗺 지도 색');w.append(SLE.mode);l.append(w);continue;}
      const w=document.createElement('div');w.className='sm-i';w.tabIndex=0;w.setAttribute('role','button');if(x.k){w.append(SLE[x.k]);w.title=SLE[x.k].title||'';w.insertAdjacentHTML('beforeend',`<span>${SL_N[x.k]||SLE[x.k].title.split('—')[0].trim()||SLE[x.k].textContent.trim()}</span>`);}else w.innerHTML=`<i>${x.ic}</i><span>${x.n}</span>`;
      w.onclick=e=>{if(x.k&&SLE[x.k].contains(e.target)){if(!SL_KEEP.includes(x.k))slMenu(false);return;}if(!x.k||!SL_KEEP.includes(x.k))slMenu(false);x.k?SLE[x.k].click():x.f();};w.onkeydown=e=>{if(e.key==='Enter'&&e.target===w)w.click();};l.append(w);}
    B.append(d);}
  slMenuEl.querySelectorAll('[data-mt]').forEach(b=>b.onclick=()=>{SL.menu=b.dataset.mt;slMenuDraw();sfx('click');});}
const slSumGo=()=>{if(UI.screen!=='strategy')enterStrategy();slOpen('sum');};
slMenuEl.addEventListener('mousedown',e=>{if(e.target===slMenuEl)slMenu(false);});slMenuEl.addEventListener('click',e=>{if(e.target.closest('[data-mx]')){slMenu(false);sfx('click');}});
// 고을 화면 위쪽도 ☰ 하나로
{const b=document.createElement('button');b.id='sl-rgm';b.type='button';b.title='재무 · 임무 · 보고 · 저장 · 설정';b.innerHTML='☰<i class="jb-n" hidden></i>';b.onclick=()=>slMenu();$('btn-region-end').before(b);}

/* ---------- Esc: 빠른 명령 → 메뉴 → 고을 창 → 내 고을 ---------- */
SL.esc=()=>escHome();
addEventListener('keydown',e=>{if(e.code!=='Escape'||UI._escUsed||!$('modal').hidden)return;if(slQuickOff()||slMenu(false)||UI.screen==='strategy'&&!/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName||'')&&slClose()){UI._escUsed=true;e.stopImmediatePropagation();e.preventDefault();}},true);

/* ---------- 나라 목록은 접어 두고 시작 · 지도 색 여섯 가지 ---------- */
try{if(!localStorage.getItem('samguk_slim')){localStorage.setItem('samguk_slim','1');localStorage.setItem('samguk_lgfold','1');UI.lgFold=true;}}catch(e){UI.lgFold=true;}

/* ---------- 함께 하기 창: 접힌 채로 시작 ---------- */
if(typeof mpPlace==='function'){const _pl=mpPlace;mpPlace=function(){if(!MPI._sl){MPI._sl=1;MPI.hudMin=true;MPI.chatOff=true;}const r=_pl.apply(this,arguments),h=$('mp-hud');if(h){h.classList.toggle('mini',!!MPI.hudMin&&UI.screen!=='battle');if(UI.screen==='strategy'&&slOn()&&!slPh())h.style.right=($('side').offsetWidth*(parseFloat(getComputedStyle(slRoot).getPropertyValue('--uiz'))||1)+12)+'px';}return r;};
  document.addEventListener('click',e=>{if(slPh()||!e.target.closest)return;if(e.target.closest('#mp-hud .mp-h')){MPI.hudMin=!MPI.hudMin;mpPlace();}else if(e.target.closest('#mp-chat.off .mp-ct')&&!e.target.closest('button'))$('mp-ctg').click();});}

/* ---------- 긴 설명은 두 줄로 접는다 (「더 보기」로 편다). 묻는 창은 그대로 ---------- */
{const _a=ask;ask=function(){const r=_a.apply(this,arguments),b=$('modal-box');if(b)b.dataset.ask='1';return r;};const _m=modal;modal=function(){const b=$('modal-box');if(b)delete b.dataset.ask;return _m.apply(this,arguments);};}
const SL_LONG='.cmd-pop-box p,#place-panel .cmd p,#modal-box:not([data-ask]) p.small.muted,.sl-pane .small.muted';
function slFold(){for(const p of document.querySelectorAll(SL_LONG)){if(p.dataset.sl||p.offsetParent===null)continue;const t=p.textContent.trim();if(t.length<80||p.querySelector('button,input,select,a,.sl-more,b.red')||/lack-note/.test(p.className)||p.closest('details:not([open])'))continue;p.dataset.sl='1';const k=t.slice(0,40);if(SL.open.has(k))continue;p.classList.add('sl-cl');
    if(p.scrollHeight<=p.clientHeight+3){p.classList.remove('sl-cl');continue;}const b=document.createElement('button');b.type='button';b.className='sl-more';b.textContent='더 보기 ▾';b.onclick=e=>{e.preventDefault();e.stopPropagation();SL.open.add(k);p.classList.remove('sl-cl');b.remove();};p.after(b);}}
{let q=0;const go=()=>{if(q)return;q=1;requestAnimationFrame(()=>{q=0;try{slFold();}catch(e){}});},o=new MutationObserver(go);for(const id of ['modal-box','place-panel','side'])if($(id))o.observe($(id),{childList:true,subtree:true});new MutationObserver(m=>{if(m.some(x=>[...x.addedNodes].some(n=>n.id==='cmd-pop')))go();}).observe(document.body,{childList:true});}

/* ---------- 궁궐·관청의 명령을 갈래로 묶는다 ---------- */
const SL_CG=[['🏛 정무·사람',/집무실|태수|건의|임관/],['🌾 살림',/도읍의 기틀|세율|보급|복구|진휼|징수|상납/],['⚔ 군사',/출정|수송/],['📜 그 밖',/./]];
{const _rp=renderPlace;renderPlace=function(){const r=_rp.apply(this,arguments);try{const g=UI.place==='office'&&document.querySelector('#place-panel .cmd-index');if(g&&g.children.length>5&&!g.querySelector('.sl-cg')){const L=[...g.children];for(const [n,re] of SL_CG){const M=L.filter(b=>b.isConnected&&!b._sl&&re.test(b.dataset.k||b.textContent));if(!M.length)continue;const h=document.createElement('div');h.className='sl-cg';h.textContent=n;g.append(h);for(const b of M){b._sl=1;g.append(b);}}}}catch(e){console.error(e);}return r;};}
// 얼굴: 겨루기 상대는 진짜 그 사람의 얼굴로, 세상을 떠난 사람은 어디서나 회색으로
{const _ph=portraitHTML;portraitHTML=function(o,...r){if(o&&o.asId)o=OFF(o.asId)||o;else if(o&&o.as)o=o.as;const h=_ph.call(this,o,...r);return o&&o.status==='dead'&&typeof h==='string'?h.replace('class="portrait','class="portrait gone'):h;};}
