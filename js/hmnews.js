/* ============================================================================
   회맹의 소식 — 자리에 앉지 않은 신하와 장수도 우리 왕의 회맹, 우리 고을의 회맹을 안다
   - 소식: 우리 왕이 떠남 · 자리가 열림(모인 왕의 이름) · 끝남 · 깨짐 · 돌아옴 · 자리에서 터진 큰일(사약, 일기토)
     자리에서 나눈 말, 다툼, 몰래 꾸민 일은 모인 왕과 문 앞의 호위무사만 안다 (hoemeng.js hmTell)
   - 모인 왕: 위쪽 알림 「회맹 소식」, 고을 정보, 우리 고을 관청에서 본다. 자리에 앉는 것은 왕만 한다
   ============================================================================ */
// 이 회맹을 아는 나라: 왕이 참석한 나라와 고을 주인
const hmNations=m=>[...new Set([...m.L.filter(e=>e.st!=='no'&&e.st!=='ask').map(e=>(OFF(e.id)||{}).nation),R(m.rid).owner])].filter(realNation);
// 자리에 앉은 왕과 문 앞의 호위무사: 이미 따로 듣는다
const hmInner=m=>[...m.L.filter(e=>e.st!=='no').map(e=>e.id),...hgGuards(m).map(g=>g.id)];
// ns 나라의 사람들에게 알린다. no 는 이미 들은 사람
function hmNewsTo(ns,no,t,big){const N=new Set(ns),X=new Set(no);hgTell(G.officers.filter(o=>o.status==='active'&&N.has(o.nation)&&!X.has(o.id)&&isMeAny(o.id)).map(o=>o.id),t,big);}
const hmNews=(m,t,big)=>hmNewsTo(hmNations(m),hmInner(m),t,big);

{const _hd=hmDepart;hmDepart=function(m,e){const r=_hd.apply(this,arguments),o=OFF(e.id);if(o&&e.st==='go')hmNewsTo([o.nation],[o.id,(hgWith(o)||{}).id],`🍶 우리 왕 ${cJo(o.name,'이','가')} 회맹에 나가려고 ${wRo(R(m.rid).displayName)} 떠났다. (${hmWhen(m.left)} 닿음)`);return r;};}
{const _hh=hmHome;hmHome=function(o){const was=o&&o.hm&&hmAway(o),g=was&&hgWith(o),r=_hh.apply(this,arguments);if(was&&!o.hm&&o.status==='active'&&o.king)hmNewsTo([o.nation],[o.id,(g||{}).id],`🍶 우리 왕 ${cJo(o.name,'이','가')} 회맹 길에서 ${R(o.location)?wRo(R(o.location).displayName)+' ':''}돌아왔다.`);return r;};}
{const _hc=hmCancel;hmCancel=function(m,why){const ns=m.L.filter(e=>['go','in'].includes(e.st)).map(e=>(OFF(e.id)||{}).nation),no=hmInner(m),r=_hc.apply(this,arguments);if(ns.length)hmNewsTo(ns,no,`🍶 ${R(m.rid).displayName}에서 열려던 회맹이 깨졌다. ${why}`);return r;};}

// ---------- 모인 왕 보기 ----------
// 내가 알 수 있지만 자리에 있지는 않은 회맹. 아직 모이는 중이면 우리 왕이 이미 떠났거나 우리 고을로 오는 왕이 있을 때만
const hmKnow=m=>{const me=hmMe();if(!me||isWander()||hmNear(me)===m||!hmNations(m).includes(G.player))return false;return m.st==='open'||m.L.some(e=>e.st==='go'&&(R(m.rid).owner===G.player||(OFF(e.id)||{}).nation===G.player));};
const hmKnowL=()=>G&&!G.over?(G.hm||[]).filter(hmKnow):[];
const hmWho=m=>m.L.filter(e=>['yes','go','here','in'].includes(e.st)).map(e=>[OFF(e.id),e]).filter(([o])=>o&&o.status==='active');
function hmSeeRow(m){const own=n=>n===G.player;return `<div class="hm-row">${hmWho(m).map(([o,e])=>`<span>${portraitHTML(o,52)}<b>${esc(o.name)}</b><small style="color:${natCol(o.nation)}">${esc(nationName(o.nation))}${own(o.nation)?' · 우리 왕':''}</small>${m.st==='open'?'':`<small class="muted">${e.st==='go'?`오는 중 · ${hmWhen(m.left)}`:e.st==='yes'&&o.location!==m.rid?'곧 떠남':'와 있음'}</small>`}</span>`).join('')}</div>`;}
const hmSeeText=m=>m.st==='open'?`왕 ${hmIn(m).length}명이 모여 회맹의 자리를 열었습니다. 이달이 지나면 저마다 제 나라로 돌아갑니다.`:`${hmWhen(m.left)}에 왕들이 모여 회맹의 자리를 엽니다.`;
function hmSeeDialog(id){const m=hmFind(id);if(!m||!hmKnow(m))return toast('회맹이 이미 끝났습니다');const r=R(m.rid),mine=r.owner===G.player;
  modal(`<h2>🍶 ${esc(r.displayName)}의 회맹</h2><p>${hmSeeText(m)}</p>${hmSeeRow(m)}<p class="small muted">자리에는 왕만 앉습니다. 안에서 나눈 이야기는 모인 왕들만 압니다.${mine&&m.st==='open'?' 우리 고을이니 그곳에 있으면 손님으로 온 왕을 만날 수 있습니다.':''}</p><div class="modal-btns"><button data-h="map">🗺 지도에서 보기</button>${mine?'<button data-h="in">🏯 고을로 들어가기</button>':''}<button class="primary" onclick="closeModal()">닫기</button></div>`,box=>box.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{closeModal();if(b.dataset.h==='map'){if(UI.screen!=='strategy')enterStrategy();townFocus(m.rid);}else UI.openRegion(m.rid);}));}
// 고을 정보: 다른 나라 땅이라도 우리 왕이 나간 자리는 모인 왕이 보인다 (우리 고을은 체류 인물에 이미 나온다)
{const _ti=townInfo;townInfo=function(id){const r=_ti.apply(this,arguments),t=R(id),m=t&&t.owner!==G.player&&hmKnowL().find(m=>m.rid===id),b=m&&(document.querySelector('#modal-box .town-inf .modal-btns')||document.querySelector('#modal-box .modal-btns'));if(b)b.insertAdjacentHTML('beforebegin',`<h4>🍶 회맹</h4><p class="small">${hmSeeText(m)}</p>${hmSeeRow(m)}`);return r;};}
// 우리 고을 관청(도읍이면 궁궐): 안에서 회맹이 열리고 있음을 본다
{const _rp=renderPlace;renderPlace=function(){const v=_rp.apply(this,arguments);if(UI.visit||UI.place!=='office')return v;const m=hmKnowL().find(m=>m.st==='open'&&m.rid===UI.region),pp=$('place-panel');if(!m||!pp||pp.querySelector('.hm-hall'))return v;const h=pp.querySelector('.place-head'),x=`<div class="cmd hm-hall hm-see"><h4>🍶 안에서 회맹이 열리고 있습니다</h4><p>큰 마루의 문이 닫혀 있고, 안에서 왕 ${hmIn(m).length}명이 잔을 나누고 있습니다.</p>${hmSeeRow(m)}<p class="small muted">자리에는 왕만 앉습니다.</p></div>`;h?h.insertAdjacentHTML('afterend',x):pp.insertAdjacentHTML('afterbegin',x);return v;};}
