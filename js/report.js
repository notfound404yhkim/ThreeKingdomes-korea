/* ==========================================================================
   보고에서 바로 찾아보기
   1) 인물 이름 링크: 보고 글의 사람 이름을 누르면 인물 창 (고을 이름 링크는 links.js)
   2) 고을 정보 창 · 나라 정보 창
   3) 가는 중이면 목적지를, 아니면 있는 고을을 위쪽 막대에 보이고 누르면 지도가 그리로 간다
   4) 지도의 빈 곳(바다, 고른 고을의 성에서 먼 땅)을 누르면 고른 것을 푼다
   ========================================================================== */
// ---------- 1) 인물 이름 링크 ----------
let PN_RE=null,PN_KEY='',PN_ID={};
function pnRe(){const k=G.officers.length+'|'+G.turn+'|'+G.officers.reduce((a,o)=>a+(o.status==='dead'?1:0),0);if(k===PN_KEY&&PN_RE)return PN_RE;PN_KEY=k;PN_ID={};
  for(const o of G.officers){if(!o.name||o.name.length<2||NATIONS[o.name])continue;(PN_ID[o.name]=PN_ID[o.name]||[]).push(o.id);}
  const q=Object.keys(PN_ID).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
  return PN_RE=q?new RegExp(`(^|[^가-힣])(${q})(?=$|[^가-힣]|의|이|가|은|는|을|를|와|과|도|만|에게|까지|부터|마저)`,'g'):null;}
// 이름이 같은 사람이 여럿이면: 글에 나온 나라 사람 → 우리 사람 → 살아 있는 사람
function pnPick(name,text){const L=(PN_ID[name]||[]).map(OFF).filter(Boolean);if(L.length<2)return L[0];const v=o=>(text.includes(o.nation)?4:0)+(o.nation===G.player?2:0)+(o.status==='active'?1:o.status==='dead'?-3:0);return L.sort((a,b)=>v(b)-v(a))[0];}
function personLinks(root){if(!root||typeof G==='undefined'||!G||!G.officers)return;const re=pnRe();if(!re)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),L=[];
  for(let n;n=w.nextNode();){if(n.nodeValue.length<2||!n.parentElement||n.parentElement.closest(TN_SKIP+',a.pn'))continue;re.lastIndex=0;if(re.test(n.nodeValue))L.push(n);}
  for(const n of L){const s=n.nodeValue,all=(n.parentElement||{}).textContent||s,f=document.createDocumentFragment();let i=0,m;re.lastIndex=0;
    while((m=re.exec(s))){const o=pnPick(m[2],all),at=m.index+m[1].length;if(!o)continue;f.append(s.slice(i,at));const a=document.createElement('a');a.className='pn';a.dataset.pn=o.id;a.title=`${m[2]} 자세히 보기`;a.textContent=m[2];f.append(a);i=at+m[2].length;}
    if(i){f.append(s.slice(i));n.replaceWith(f);}}}
const nameLinks=root=>{townLinks(root);personLinks(root);};
// 보고·주요 사건 창(또는 그 위에 겹친 창)인가
const REP_KEY=/보고$|주요 사건/;
const repStack=()=>!$('modal').hidden&&!!MN.cur&&[...MN.stack,MN.cur].some(x=>REP_KEY.test(x.key));
// 보고에서 연 창은 「닫기」로도 보고로 돌아간다 (보고를 닫지 않은 채 사라지지 않게)
function repBackBtn(){if(!MN.stack.length||!REP_KEY.test(MN.stack[MN.stack.length-1].key))return;const b=[...document.querySelectorAll('#modal-box .modal-btns button,#modal-box .modal-head button')].filter(x=>/^\s*닫기\s*$/.test(x.textContent));for(const x of b){x.textContent='◀ 보고로 돌아가기';x.onclick=()=>modalPrev();}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('a.pn,a.tn');if(!t||!G)return;const pn=t.classList.contains('pn');if(!pn&&!repStack())return;e.preventDefault();e.stopImmediatePropagation();sfx('click');
  if(pn)officerDetail(+t.dataset.pn);else townInfo(+t.dataset.tn);repBackBtn();},true);
{const _ld=logDialog;logDialog=function(){const r=_ld.apply(this,arguments);personLinks($('modal-box'));return r;};}
{const _rl=renderLog;renderLog=function(){const d=UI.dirtyLog;_rl.apply(this,arguments);if(d&&G)nameLinks($('logbar'));};}

// ---------- 2) 고을 정보 · 나라 정보 ----------
// 고을에 머무는 우리 인물 줄 (누르면 대화·선물 메뉴)
function stayRows(id){const L=officersOf(G.player).filter(o=>o.location===id&&o.status==='active'&&!o.marching&&!o.travel),r=R(id);L.sort((a,b)=>(b.id===G.me)-(a.id===G.me)||(b.king?1:0)-(a.king?1:0)||(b.id===r.governor)-(a.id===r.governor)||rankTier(a)-rankTier(b));
  return {n:L.length,html:`<div class="olist stay-l">${L.map(o=>`<div class="orow clickable" onclick="quickMeet(${o.id},event)" title="눌러서 대화·선물">${portraitHTML(o,38)}<div><b>${esc(o.name)}</b>${o.id===G.me?'<span class="tag gold">나</span>':o.king?'<span class="tag gold">왕</span>':o.id===r.governor?'<span class="tag">태수</span>':''}${o.injured>0?'<span class="tag">부상</span>':''}${o.busy?'<span class="tag blue">이달 일함</span>':''}<div class="muted">${esc(o.role)} · 통${ST(o,'lead')} 무${ST(o,'war')} 지${ST(o,'int')} 정${ST(o,'pol')} 매${ST(o,'cha')}</div></div><span class="stay-go">▸</span></div>`).join('')+rnRows(id)||'<div class="small muted">머무는 인물이 없습니다.</div>'}</div>`};}
function townInfo(id){const r=R(id);if(!r)return;const mine=r.owner===G.player,N=G.nations[r.owner],gov=r.governor?OFF(r.governor):null,tr=treaty(G.player,r.owner),st=mine?stayRows(id):null,th=G.marches.filter(m=>m.to===id&&m.nation!==r.owner&&(mine||seenMarch(m)));
  modal(`<div class="det town-inf"><h2><span style="color:${natCol(r.owner)}">●</span> ${esc(r.displayName)} 고을 정보</h2>
    <p class="small muted" style="margin:0 0 6px"><a class="nt" data-nt="${esc(r.owner)}">${r.owner==='중립'?'빈 땅':esc(r.owner)}</a>${N&&N.capital===id?' 도읍':''}${!mine&&tr?' · '+treatyLabel(r.owner):''} · ${r.terrain} · ${r.nodeType} · ${r.economy}${r.modernName?` · 지금의 ${esc(r.modernName)}`:''}</p>
    ${th.length?`<div class="card threat">${th.map(m=>`<div class="small">⚔ <b>${esc(m.nation)}</b> 약 ${fmt(Math.round(troopsSum(m.troops)/100)*100||troopsSum(m.troops))}명이 오는 중 (${mWhenT(m)})</div>`).join('')}</div>`:''}
    ${mine?`<div class="det-cols"><div><div class="kv"><span>태수</span><span>${gov?esc(gov.name):'없음'}</span><span>인구</span><span>${fmt(r.pop)}</span><span>매달 수입</span><span>약 ${fmt(regionIncome(r))} 금전</span><span>창고</span><span>식량 ${fmt(r.food||0)} · 금전 ${fmt(r.gold||0)}</span></div>
      ${meter('농업',r.agri,agriCap(r))+meter('상업',r.comm,commCap(r))+meter('성벽',r.wall,100,'#b9a58a')+meter('민심',r.loyalty,100,r.loyalty<30?'#e0634e':'#8fd16a')+meter('치안',r.order)}
      <h4>⚔ 주둔군 <b class="tr-big">${fmt(troopsSum(r.troops))}<small>명</small></b></h4>${troopsHTML(r.troops)}</div><div><h4>🧑 체류 인물 ${st.n}명${rnSum(id)}</h4>${st.html}</div></div>`:intelHTML(id)}
    <div class="modal-btns"><button data-ti="map">🗺 지도에서 보기</button>${mine&&!isWander()?'<button data-ti="in">🏯 고을로 들어가기</button>':''}<button class="primary" onclick="closeModal()">닫기</button></div></div>`,box=>{
    box.querySelectorAll('[data-ti]').forEach(b=>b.onclick=()=>{const rep=[...MN.stack,MN.cur].some(x=>x&&/보고$/.test(x.key));closeModal();if(b.dataset.ti==='map')townFocus(id);else UI.openRegion(id);if(rep)repLater();});
    box.querySelectorAll('[data-nt]').forEach(a=>a.onclick=e=>{e.preventDefault();if(a.dataset.nt!=='중립')nationInfo(a.dataset.nt);});});}
// 보고를 다 읽기 전에 지도로 갔을 때: 포로 처분처럼 보고 뒤에 이어질 일을 잃지 않게 한다
function repLater(){if((G.newCaptives||[]).length||(G.pending||[]).length)setTimeout(()=>afterReport(),60);}

function nationInfo(n){n=n||G.player;const N=G.nations[n];if(!N)return;const own=n===G.player,k=kingOf(n),ni=own?null:nationIntelOf(n),regs=own||ni&&!ni.towns?regionsOf(n):ni?ni.towns.map(R).filter(Boolean):[],kn=own?null:natKnow(n),cap=capOf(n),men=G.officers.filter(o=>o.nation===n&&o.status==='active'),sum=f=>regs.reduce((a,r)=>a+(f(r)||0),0),col=natCol(n);
  if(N.wander){const me=meOf();if(own&&me)return officerDetail(me.id);return;}
  const kv=(a,b)=>`<span>${a}</span><span>${b}</span>`,avg=f=>regs.length?Math.round(sum(f)/regs.length):0,rel=Object.entries(own?N.relations:ni?ni.relations:{}).filter(([b])=>b!==n&&b!=='중립'&&G.nations[b]&&G.nations[b].alive&&!G.nations[b].raider).map(([b,v])=>[b,own?Math.round((G.nations[b].relations||{})[n]||0):v]).sort((a,b)=>b[1]-a[1]);
  const hk=(own||ni)&&typeof heirKeyOf==='function'?heirKeyOf(n):null,hx=hk&&ftNode(hk);/* 태자: 왕 바로 다음에 놓고 금빛으로 표시한다. 아직 어려 출사하지 않은 태자도 보인다 */
  const held=own?capOurs():[],top=men.filter(o=>!(hx&&hx.o===o)).sort((a,b)=>(b.king?1:0)-(a.king?1:0)||rankTier(a)-rankTier(b)||(b.merit||0)-(a.merit||0)).slice(0,(own?12:6)-(hx?1:0)),menOf=o=>`<button data-of="${o.id}"${hx&&hx.o===o?' class="heir"':''}>${portraitHTML(o,34)}<span><b>${esc(o.name)}</b>${hx&&hx.o===o?' <span class="tag gold">태자</span>':''}<small class="muted">${o.king?'왕':esc((own&&rankOf(o)||{}).name||o.role)}</small></span></button>`,heirB=hx?hx.o?menOf(hx.o):`<button data-hx="${hk}" class="heir">${kinFace(hk,34)}<span><b>${esc(hx.name)}</b> <span class="tag gold">태자</span><small class="muted">${hx.age}세 · 아직 출사하지 않음</small></span></button>`:own&&isKing()&&throneCands().length?'<button data-go="heir" class="heir none"><span><b>👑 태자를 정하지 않음</b><small class="muted">누르면 태자를 세웁니다</small></span></button>':'';
  const topKing=top.filter(o=>o.king),topRest=top.filter(o=>!o.king);
  const trOf=b=>own?(treaty(n,b)?treatyLabel(b):''):ni&&ni.treaties[b]||'';
  modal(`<div class="det nat-inf"><h2><span style="color:${col}">⚑</span> ${esc(n)} 나라 정보</h2>
    <div class="nd-head">${k?portraitHTML(k,64):''}<div><div><b style="font-size:19px">${k?esc(k.name):'왕 없음'}</b> <span class="muted small">왕${k?` · ${k.age}세`:''}</span>${hx?` <button class="small nat-heir" ${hx.o?`data-of="${hx.o.id}"`:`data-hx="${hk}"`}>👑 태자 <b>${esc(hx.name)}</b></button>`:''}</div>
      <div class="small muted">${esc((NATIONS[n]||{}).desc||'')}</div></div></div>
    <div class="det-cols"><div><h4>📊 나라 형편</h4><div class="kv">${kv('도읍',cap?`<b>${esc(cap.displayName)}</b>`:'없음')}${kv('고을',own?regs.length+'곳':kn.regs)}${own?kv('인구',fmt(sum(r=>r.pop)))+kv('주둔 병력',fmt(sum(r=>troopsSum(r.troops)))+'명')+kv('출정 중',fmt(G.marches.filter(m=>m.nation===n).reduce((a,m)=>a+troopsSum(m.troops),0))+'명')+kv('금전',fmt(sum(r=>r.gold)))+kv('식량',fmt(sum(r=>r.food)))+kv('비단',fmt(N.silk||0))+kv('매달 세금',`약 ${fmt(sum(regionIncome))} (세율 ${taxPct(N.tax||1)}%)`)+kv('평균 민심',avg(r=>r.loyalty))+kv('평균 치안',avg(r=>r.order)):kv('병력',kn.men)}${kv('인물',own?men.length+'명':ni?(ni.people!=null?ni.people:men.length)+'명':natNo)}${own?'':kv('첩보',ni?natAge(ni):'<span class="muted">없음 — 그 나라 고을에 첩보를 보내면 6달 동안 보입니다</span>')}</div>
      <h4>🏯 고을${own||ni?` ${regs.length}곳`:''}</h4><div class="nat-towns">${regs.sort((a,b)=>(b===cap)-(a===cap)||b.pop-a.pop).map(r=>`<button class="small" data-tw="${r.id}">${r===cap?'★ ':''}${esc(r.displayName)}${own?` <small>${fmt(troopsSum(r.troops))}명</small>`:''}</button>`).join('')||`<span class="small muted">${own||ni?'없음':'첩보를 보내면 알 수 있습니다.'}</span>`}</div></div>
      <div><h4>🤝 다른 나라와의 사이</h4>${rel.length?`<div class="nat-rel">${rel.map(([b,v])=>`<button data-nt="${esc(b)}"><i style="background:${natCol(b)}"></i><b>${esc(b)}</b><span>${esc(trOf(b)||'약조 없음')}</span><u style="color:${v>20?'#9fd68a':v<-20?'#ff9a8a':'#ffe9a8'}">${v>0?'+':''}${Math.round(v)}</u></button>`).join('')}</div>`:`<p class="small muted">${own?'이웃한 나라가 없습니다.':'첩보를 보내면 알 수 있습니다.'}</p>`}
      ${held.length?`<h4>⛓ 적국에 갇힌 우리 사람 ${held.length}명</h4>${held.map(capRow).join('')}`:''}
      ${own||ni?`<h4>👥 주요 인물</h4><div class="nat-men">${topKing.map(menOf).join('')}${heirB}${topRest.map(menOf).join('')}</div>`:''}</div></div>
    <div class="modal-btns">${own?'<button data-go="off">인재 목록</button>':''}${isKing()?`<button data-go="dip">외교</button>`:''}<button class="primary" onclick="closeModal()">닫기</button></div></div>`,box=>{
    box.querySelectorAll('[data-tw]').forEach(b=>b.onclick=()=>townInfo(+b.dataset.tw));box.querySelectorAll('[data-nt]').forEach(b=>b.onclick=()=>nationInfo(b.dataset.nt));box.querySelectorAll('[data-of]').forEach(b=>b.onclick=()=>officerDetail(+b.dataset.of));capBind(box,()=>nationInfo(n));box.querySelectorAll('[data-hx]').forEach(b=>b.onclick=()=>familyTree(b.dataset.hx));
    box.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>b.dataset.go==='heir'?throneDialog():b.dataset.go==='off'?officersDialog():own?diploDialog():nationDiplo(n));});}

// ---------- 3) 위쪽 막대: 있는 고을 · 가는 곳 ----------
function myRoad(){const me=meOf(),N=G.nations[G.player];if(!me)return null;const c=myConvoy();if(c)return {from:c.from,to:c.to,m:c.eta,back:c.back};
  if(N&&N.wTrip)return {from:me.location,to:N.wTrip.to,m:Math.max(1,(N.wTrip.path||[]).length-1-(N.wTrip.step||0))};
  const a=G.marches.find(m=>m.officers.includes(me.id));if(a)return {from:a.from,to:a.to,m:a.delay||0,war:true};return null;}
hereLocTag=function(o,loc,bar){const go=(id,t)=>`<span class="tb-loc" title="지도에서 ${esc(R(id).displayName)} 보기" onclick="event.stopPropagation();closeModal();townFocus(${id})">${t}</span>`,ppl=`<span class="tb-ppl ppl-n" title="${esc(loc)}에 있는 우리 인물과 감옥의 포로" onclick="event.stopPropagation();herePop(this)">🧑 ▾</span>`,q=myRoad();
  if(q&&R(q.to))return `<span class="tb-road">${q.war?'⚔':q.back?'↩':'🚶'} ${R(q.from)?go(q.from,esc(R(q.from).displayName)):''} → ${go(q.to,`<b>${esc(R(q.to).displayName)}</b>`)} <em>${q.m>0?q.m+'달 뒤 도착':'이달 말 도착'}</em></span>`;
  return `${go(o.location,'⚑ '+esc(loc))}${ppl}`;};

// ---------- 4) 빈 곳을 누르면 고른 것을 푼다 ----------
{const _mc=UI.mapClick;UI.mapClick=function(id,e){if(!UI.mapPick&&MV.sel){let off=!id;if(id&&id===MV.sel&&e&&MV.V){const p=mapPoint(e),d=MAP_DEF.regions[id-1],k=MV.V.s/(MV.V.dpr||1);off=Math.hypot(p.x-d.x,p.y-d.y)*k>46;}
  if(off){MV.sel=null;if(typeof closeQuick==='function')closeQuick();renderSide();return;}}return _mc.apply(this,arguments);};}

// ---------- 고을 화면 옆 칸: 주둔군 아래 체류 인물 ----------
{const _rr=renderRegion;renderRegion=function(){const r0=_rr.apply(this,arguments);const r=R(UI.region),box=$('rg-stats');if(!r||!box||UI.visit||r.owner!==G.player||UI.screen!=='region')return r0;const f=box.querySelector('details[data-fold="rg-troop"]');if(!f)return r0;const s=stayRows(r.id);f.insertAdjacentHTML('afterend',fold('rg-stay',`🧑 체류 인물 <span class="fold-sum">${s.n}명${rnSum(r.id)}</span>`,s.html,true)+(capOf(G.player)===r?dipGlance():''));
  box.querySelectorAll('[data-dg]').forEach(b=>b.onclick=()=>{const n=b.dataset.dg;isKing()?nationDiplo(n):nationInfo(n);});return r0;};}
/* 도읍(궁궐) 옆 칸: 다른 나라와의 사이를 한눈에. 막대는 그 나라가 우리를 보는 마음(-100~100) */
function dipGlance(){const me=G.player,N=G.nations[me];if(!N||N.wander)return '';const mine=new Set(regionsOf(me).flatMap(r=>neighborsOf(r.id)).map(id=>R(id)&&R(id).owner));
  const L=Object.keys(G.nations).filter(n=>n!==me&&n!=='중립'&&G.nations[n].alive&&!G.nations[n].raider&&!G.nations[n].wander&&NATIONS[n]&&regionsOf(n).length).map(n=>{const t=treaty(me,n),rel=clampN(Math.round(G.nations[n].relations[me]||0),-100,100);
    const war=G.marches.some(m=>m.nation===n&&R(m.to)&&R(m.to).owner===me||m.nation===me&&R(m.to)&&R(m.to).owner===n);return {n,t,rel,war,near:mine.has(n)};});if(!L.length)return '';
  const c={};for(const x of L){const k=x.t?(x.t===VASSAL?'속국':x.t):x.war?'교전':x.rel<=-30?'적대':'';if(k)c[k]=(c[k]||0)+1;}
  L.sort((a,b)=>(b.war-a.war)||(!!b.t-!!a.t)||(b.near-a.near)||b.rel-a.rel);
  const word=x=>x.rel>=60?'가까움':x.rel>=20?'좋음':x.rel>-20?'그저 그럼':x.rel>-50?'나쁨':'원수',row=x=>{const tl=x.t?treatyLabel(x.n)+(x.t==='정전'?` ${Math.max(0,N.treaties[x.n].until-G.turn)}달`:''):x.war?'교전 중':'약조 없음',cls=x.war?'war':x.t==='동맹'?'ally':x.t==='정전'?'truce':x.t?'vas':'none',w=Math.abs(x.rel)/2;
    return `<button class="dg-row" data-dg="${esc(x.n)}" title="${esc(x.n)} — 우리를 보는 마음 ${x.rel} (${word(x)}) · ${tl}${x.near?' · 땅이 맞닿음':''}"><i class="dg-dot" style="background:${natCol(x.n)}"></i><b>${esc(x.n)}</b>${x.near?'<small class="dg-near">이웃</small>':''}<span class="dg-bar"><i style="${x.rel<0?`right:50%;width:${w}%;background:#d9705e`:`left:50%;width:${w}%;background:#8fcf7a`}"></i></span><span class="dg-num ${x.rel>=20?'good':x.rel<=-20?'bad':''}">${x.rel>0?'+':''}${x.rel}</span><span class="dg-tag ${cls}">${tl}</span></button>`;};
  const A=L.slice(0,9),Z=L.slice(9);return fold('rg-dip',`🤝 외교 관계 <span class="fold-sum">${Object.entries(c).map(([k,v])=>`${k} ${v}`).join(' · ')||`${L.length}나라`}</span>`,`<div class="dg-list">${A.map(row).join('')}${Z.length?`<details class="dg-more"><summary>나머지 ${Z.length}나라 더 보기</summary>${Z.map(row).join('')}</details>`:''}</div>${isKing()?`<div class="line"><button class="small" onclick="diploDialog()">${uic('mnDiplo')||'🤝'} 외교 창 열기</button></div>`:''}`,true);}
