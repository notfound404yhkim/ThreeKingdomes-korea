/* ============================================================================
   받은 일: 위쪽 「임무」 단추 — 윗사람의 명령 · 보물 의뢰 · 찾아 나선 미인 · 급한 부탁 · 주막에 걸린 의뢰 · 떠도는 소문을 한곳에서 본다
   저마다 남은 기한과 가야 할 고을을 적고, 누르면 지도나 그 고을 주막으로 간다. 새로 저장하는 것은 없다
   ============================================================================ */
const jbTowns=()=>{const me=meOf();return isWander()?[me&&me.location&&R(me.location)].filter(Boolean):regionsOf(G.player);};
function jbList(){const me=meOf(),L=[];if(!me||!G||G.over)return L;const od=!isKing()&&!isWander()&&G.order?orderFix(G.order):null;
  if(od){const by=OFF(od.by),fin=od.done>=od.goal;L.push({ic:'📜',t:`${by?esc(by.name):'윗사람'}의 명령`,s:`${esc(orderText(od))} <span class="muted">(지금까지 ${orderNum(od,od.done)})</span>`,left:od.D-orderMonth(od),fin,at:[od.rid],b:'<button class="small" onclick="closeModal();orderDialog()">명령 보기</button>'});}
  for(const h of huntsOf(me)){const it=ITEMS[h.item],at=h.spot?[h.rid]:huntLeft(h);L.push({ic:it.icon,t:`보물 찾기 — ${it.name}`,s:`「${esc(h.clue)}」${h.pay?` · 사례금 ${h.pay}`:' · 찾으면 내 보물'}<br><span class="muted">${h.spot?'자리를 찾았습니다. 그 고을에 가서 파내세요':'그 고을에서 순찰하거나 고을을 탐색하면 자리를 찾습니다'}</span>`,left:h.until-G.turn,fin:!!h.spot,at,inn:1});}
  const q=bqOf(me);if(q)L.push({ic:'🌸',t:`${esc(q.nm)} 찾기`,s:`“${esc(q.say)}”<br><span class="muted">${q.met?'있는 곳을 알았습니다. 그 고을 주막에서 만나세요':'그 고을 주막에서 수소문하세요'}</span>`,left:q.till-G.turn,at:q.met?[q.rid]:bqLeft(q),inn:1});
  for(const r of jbTowns()){const b=r.beast;if(b)L.push({ic:BEASTS[b.k].ic,t:`급한 부탁 — ${BEASTS[b.k].n} 사냥`,s:`${beastNum(b)}가 고을에 내려와 사람을 해칩니다${b.hurt?`. 지금까지 ${b.hurt}명이 당했습니다`:''}`,left:b.until-G.turn,at:[r.id],inn:1});}
  return L;}
// 아직 맡지 않은 의뢰: 내가 있는 고을과, 이미 들러서 본 우리 고을
function jbOpen(){const me=meOf(),L=[];if(!me)return L;for(const r of jbTowns()){const here=me.location===r.id&&!me.travel&&!me.marching;if(isWander()&&here&&r.wjTurn===G.turn)for(const j of r.wjobs||[])if(!j.done)L.push({r,here,t:WJOBS[j.k].t,left:1,gold:j.gold,food:j.food,fame:WJOBS[j.k].fame});
    if(!r.quests)continue;for(const q of r.quests)if(!q.done&&(q.until||0)>G.turn&&QUESTS[q.k]){const Q=qInfo(q);L.push({r,here,t:Q.t+(Q.gang?` (${Q.gang.n} 무리)`:''),left:q.until-G.turn,gold:q.gold,food:q.food,fame:Q.fame,lock:myFame()<Q.req?Q.req:0});}}
  return L.sort((a,b)=>b.here-a.here||a.left-b.left);}
const jbLeft=n=>n<=0?'<span class="jb-l hot">기한이 다 됨</span>':n===1?'<span class="jb-l hot">이번 달까지</span>':`<span class="jb-l">${n}달 남음</span>`;
function jbPlace(id,inn){const r=R(id),me=meOf(),here=me&&me.location===id&&!me.travel&&!me.marching,go=inn&&here&&(r.owner===G.player||isWander());return `<span class="jb-at">${here?'📍':'🗺'} <b>${esc(r.displayName)}</b>${here?' <small class="muted">지금 여기</small>':r.owner!==G.player?` <small class="muted">${esc(r.owner)}</small>`:''} ${go?`<button class="small" onclick="jbInn(${id})">주막으로</button>`:`<button class="small" onclick="jbMap(${id})">지도에서 보기</button>`}</span>`;}
function jbMap(id){closeModal();const cp=$('cmd-pop');if(cp)cp.remove();townFocus(id);}
async function jbInn(id){closeModal();const cp=$('cmd-pop');if(cp)cp.remove();if(UI.screen!=='region'||UI.region!==id)await UI.openRegion(id);if(UI.screen==='region')UI.openPlace('inn');}
function jobsDialog(){if(!G)return;const me=meOf(),L=jbList(),O=jbOpen(),loc=me&&me.location&&R(me.location),S=loc?rumHere(loc).slice(0,6):[],bo=me&&!me.bq&&me.bqo&&G.turn-me.bqo.t<=2?me.bqo:null;
  modal(`<div class="modal-head"><h2>📋 임무와 소문</h2><button onclick="closeModal()">닫기</button></div>
    <h4 class="jb-h">지금 맡은 일 <small class="muted">${L.length}건</small></h4>${L.map(j=>`<div class="quest jb"><span class="q-img hunt-ic">${j.ic}</span><div class="q-main"><b>${j.t}</b> ${j.fin?'<span class="mp-ok">✔</span> ':''}${jbLeft(j.left)}<div class="small">${j.s}</div><div class="jb-w">${j.at.map(id=>jbPlace(id,j.inn)).join('')}</div></div>${j.b?`<div class="q-act">${j.b}</div>`:''}</div>`).join('')||'<p class="small muted">맡은 일이 없습니다. 주막의 「의뢰·정보」에서 의뢰를 받거나 소문을 들어 보세요.</p>'}
    <h4 class="jb-h">주막에 걸린 의뢰 <small class="muted">아직 맡지 않은 일 — 그 고을 주막에서 맡습니다</small></h4>${O.slice(0,12).map(o=>`<div class="jb-r"><b>${o.t}</b> ${jbLeft(o.left)} <small class="muted">📣 +${o.fame}${o.gold?` · 금전 ${o.gold}`:''}${o.food?` · 식량 ${o.food}`:''}${o.lock?` · <span class="red">명성 ${o.lock} 필요</span>`:''}</small>${jbPlace(o.r.id,1)}</div>`).join('')||'<p class="small muted">들러 본 주막에 남은 의뢰가 없습니다.</p>'}
    <h4 class="jb-h">들려오는 소문 <small class="muted">${loc?esc(loc.displayName)+'에서':''}</small></h4>${bo?`<div class="jb-r">🌸 “${bo.q.cand.map(x=>esc(R(x).displayName)).join(' · ')} 어딘가에 ${esc(bo.q.nm)}${cJo(bo.q.nm,'이라는','라는').slice(bo.q.nm.length)} 사람이 있다더군.” ${jbPlace(bo.rid,1)}</div>`:''}${S.map(x=>`<div class="rum-r"><span>${RUM.ic[x.k]||'·'}</span><span>“${esc(x.s)}” <small class="muted">${G.turn-x.t<=0?'이달':G.turn-x.t+'달 전'}</small></span></div>`).join('')||(bo?'':'<p class="small muted">요즘은 큰일이 없습니다.</p>')}`);}
function jbBadge(){const n=G?jbList().length:0;for(const b of document.querySelectorAll('.btn-jobs')){let i=b.querySelector('.jb-n');if(!i){i=document.createElement('i');i.className='jb-n';b.appendChild(i);}i.textContent=n||'';i.hidden=!n;}}
for(const b of document.querySelectorAll('.btn-jobs'))b.onclick=()=>jobsDialog();
{const _rr=renderTop;renderTop=function(){const r=_rr.apply(this,arguments);try{jbBadge();}catch(e){console.error(e);}return r;};}
