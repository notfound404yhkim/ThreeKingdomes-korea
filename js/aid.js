/* ============================================================================
   원군과 합류
   ① 원군 편성: 「원군 보내기」를 누르면 수송 창이 아니라 지휘관·부대·군량을 짜서 바로 떠나보내는 창이 뜬다
      싸움 전에 닿는 고을을 먼저 골라 준다. 닿은 원군은 그 고을 수비군과 함께 싸운다
   ② 본부대 기다리기: 같은 곳을 치러 간 우리 군대가 따로 닿으면, 먼저 닿은 군대가 먼저 싸울지 기다렸다 함께 칠지 고른다
      기다리는 동안에도 군량은 먹는다. 뒤따르던 군대가 돌아가 버리면 다시 묻는다
   ============================================================================ */
// ---------- ① 원군 편성 ----------
const aidFoes=id=>{const M=guardFoes(id);return {M,when:M.length?Math.min(...M.map(m=>mHold(m)?Math.max(...mComing(m).map(x=>x.delay)):m.delay||0)):null,n:M.reduce((a,m)=>a+troopsSum(m.troops),0)};};
const aidInTime=(eta,when)=>when==null||eta<=when+1;// 달이 끝날 때 길 위의 군대가 먼저 닿고, 그다음 싸운다
const aidComing=(id,when)=>(G.convoys||[]).filter(c=>c.nation===G.player&&c.to===id&&aidInTime(c.eta,when)).reduce((a,c)=>a+troopsSum(c.cargo.troops||{}),0);
const aidWhen=eta=>eta>1?`${eta-1}달 뒤 도착`:eta?'이달 말 도착':'바로 도착';
function aidSrcs(target){const w=aidFoes(target).when;return reinforceSrc(target).filter(r=>canCommand(r.id)).map(r=>{const eta=guardEta(r.id,target);return {r,eta,ok:aidInTime(eta,w),late:w!=null&&eta===w+2};}).sort((a,b)=>b.ok-a.ok||b.late-a.late||troopsSum(b.r.troops)-troopsSum(a.r.troops));}
reinforceDialog=function(target){const S=aidSrcs(target);if(!S.length)return toast(isKing()||ruleDomain().size?'원군을 보낼 수 있는 고을이 없습니다':'원군은 왕과 태수가 정합니다');aidDialog(S[0].r.id,target);};
function aidDialog(from,target){const a=R(from),t=R(target),S=aidSrcs(target),cur=S.find(x=>x.r===a);if(!cur)return reinforceDialog(target);
  const F=aidFoes(target),foe=Math.round(F.n/500)*500||F.n,offs=freeOfficers(G.player,from),keys=Object.keys(a.troops).filter(k=>a.troops[k]>0),here=troopsSum(t.troops)+aidComing(target,F.when),fmax=Math.max(0,Math.floor(a.food||0));
  const first=offs.some(o=>o.id===G.me)?G.me:(offs.find(o=>!needsAsk(o)&&o.id!==a.governor)||offs.find(o=>!needsAsk(o))||{}).id;
  modal(`<h2>🛡 원군 편성</h2>
    <div class="intel" style="border-color:#e0634e;margin-bottom:8px">${F.M.length?`<b class="red">⚔ ${esc([...new Set(F.M.map(m=>m.nation))].join('·'))} 약 ${fmt(foe)}명</b>이 <b>${esc(t.displayName)}</b>${cJo(t.displayName,'을','를').slice(t.displayName.length)} 노립니다 (${F.when>0?F.when+'달 뒤':'이번 달 말'})`:`<b>${esc(t.displayName)}</b>에 원군을 보냅니다`}<br><span class="small">지키는 병력 ${fmt(troopsSum(t.troops))}명${here>troopsSum(t.troops)?` · 오는 원군 ${fmt(here-troopsSum(t.troops))}명`:''}</span></div>
    <div class="line" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>떠날 고을</b><select id="ad-f">${S.map(x=>`<option value="${x.r.id}" ${x===cur?'selected':''}>${esc(x.r.displayName)} (병력 ${fmt(troopsSum(x.r.troops))} · ${aidWhen(x.eta)}${x.ok?'':x.late?' · 전투 2분 뒤 합류':' · 싸움에 늦음'})</option>`).join('')}</select><button id="ad-map">🗺 지도에서 선택</button></div>
    <h3 style="margin:10px 0 4px;font-size:16px">지휘관 <span id="ad-cap" class="small" style="font-weight:normal"></span> <span class="small muted" style="font-weight:normal">${capWhy(a)}</span></h3>
    <div class="check-list">${offs.map(o=>{const ak=needsAsk(o);return `<label${ak?' class="ask-off"':''}><input type="checkbox" value="${o.id}" ${o.id===first?'checked':''}>${portraitHTML(o,30)} ${offName(o)} <span class="muted small">${o.role} · 통솔 ${o.stats.lead} · 무력 ${o.stats.war}</span>${ak?`<span class="ask-tag">🙏 참전 건의 · 수락률 ${Math.round(askOdds(o)*100)}%</span>`:''}</label>`;}).join('')||'<div class="muted">이 고을에 쉬는 장수가 없습니다. 병사만 보내면 그 고을 장수가 지휘합니다.</div>'}</div>
    <h3 style="margin:10px 0 4px;font-size:16px">병력 <span class="quick"><button data-fit class="primary" title="적과 맞설 만큼만 보냅니다">⚖ 필요한 만큼</button><button data-all="1">전군</button><button data-all=".7">70%</button><button data-all=".5">50%</button><button data-all="0">선택 해제</button></span></h3>
    ${squadPickHTML(a,keys,'')}
    <div class="slider-row food-row" style="margin-top:8px"><span>🌾 가져갈 군량</span><input type="range" id="ad-food" min="0" max="${fmax}" step="10" value="0"><b id="ad-food-v"></b><span class="muted small">/ ${fmt(fmax)}</span></div>
    <p id="ad-sum" class="small"></p><div id="ad-pet" class="small pc-box" hidden></div>
    <div class="modal-btns"><button id="ad-tr" style="margin-right:auto" title="금전·식량·백성·병기를 보내려면">🐎 물자 수송</button><button onclick="closeModal()">닫기</button><button class="primary" id="ad-go">🛡 진격</button></div>`,box=>{
      const men=()=>sqSelTroops(a,squadPickSel(box)),fd=$('ad-food'),off=()=>[...box.querySelectorAll('.check-list input:checked')].map(c=>+c.value);
      const fill=(f,near)=>{const w={};for(const k in a.troops)w[k]=(a.troops[k]||0)*f;return squadPickFill(box,a,f>0?w:null,f>=1,near);};
      const petX=()=>{const n=troopsSum(men());return {from,to:target,men:n,left:troopsSum(a.troops)-n,food:+fd.value,gold:0,pop:0,gear:0,offs:off()};};
      const upd=()=>{const tr=men(),n=troopsSum(tr),cap=commanderCap(n,a),cs=[...box.querySelectorAll('.check-list input')];let on=cs.filter(c=>c.checked);if(on.length>cap){on.slice(cap).forEach(c=>c.checked=false);on=on.slice(0,cap);}cs.forEach(c=>c.disabled=!c.checked&&on.length>=cap);$('ad-cap').innerHTML=`<b style="color:#ffe9a8">${on.length}/${cap}명</b>`;
        if(!fd.dataset.touched)fd.value=Math.min(fmax,Math.round(foodUse(tr)*2/10)*10);$('ad-food-v').textContent=fmt(fd.value);const all=here+n;
        $('ad-sum').innerHTML=`보내는 병사 <b>${fmt(n)}</b>명 · 남는 수비군 ${fmt(troopsSum(a.troops)-n)}명<br>${cur.ok?`<b style="color:#9fd68a">${cur.eta?`${aidWhen(cur.eta)} — 싸움이 벌어지기 전에 닿습니다`:'이웃 고을이라 바로 닿습니다'}</b>${F.M.length?` · 함께 지킬 병력 <b style="color:${all<foe?'#ffb39f':'#9fd68a'}">${fmt(all)}명</b> 대 적 약 ${fmt(foe)}명`:''}`:cur.late?`<b style="color:#ffd36b">${aidWhen(cur.eta)} — 싸움이 시작되고 2분 뒤에 전장으로 들어옵니다.</b> 그 전에 싸움이 끝나면 그 뒤에 닿습니다.`:`<b class="red">${aidWhen(cur.eta)} — 싸움이 끝난 뒤에야 닿습니다.</b> 더 가까운 고을에서 보내는 것이 좋습니다.`}${off().includes(G.me)&&cur.ok&&F.M.length?'<br>내가 함께 가므로 수비전을 직접 지휘합니다.':''}`;
        cmdPetShow($('ad-pet'),$('ad-go'),'transfer',petX(),'🛡 진격');if(!n)$('ad-go').disabled=true;};
      box.querySelectorAll('.check-list input').forEach(c=>c.onchange=()=>{squadPickLink(box,c.value,c.checked);upd();});box.querySelectorAll('[data-sq]').forEach(c=>c.onchange=upd);
      box.querySelectorAll('[data-all]').forEach(b=>b.onclick=()=>{fill(+b.dataset.all,true);upd();});
      const fit=()=>{const have=troopsSum(a.troops),want=Math.max(200,F.n*GUARD.enough-here);fill(clampN(want/Math.max(1,have),.1,.8),true);};/* 떠나는 고을도 비우지 않는다 */box.querySelector('[data-fit]').onclick=()=>{fit();upd();};
      fd.oninput=()=>{fd.dataset.touched=1;upd();};$('ad-f').onchange=()=>aidDialog(+$('ad-f').value,target);
      $('ad-map').onclick=()=>UI.pickOnMap({title:`${t.displayName}에 원군을 보낼 고을`,valid:S.map(x=>x.r.id),color:'#7fd0ff',onPick:id=>aidDialog(id,target),onCancel:()=>aidDialog(from,target)});
      $('ad-tr').onclick=()=>transferDialog(from,target);
      if(first)squadPickLink(box,first,true);if(!box.querySelector('[data-sq]:checked')||F.n&&here+troopsSum(men())<F.n||troopsSum(men())>troopsSum(a.troops)*.85)fit();upd();
      $('ad-go').onclick=()=>cmdPetGo('transfer',petX(),say=>{const sel=squadPickSel(box);if(troopsSum(sqSelTroops(a,sel))<=0){toast('보낼 부대를 고르세요');return false;}
        const aj=askJoin(off().slice(0,commanderCap(troopsSum(men()),a)));if(aj.no.length){const s=`${aj.no.map(o=>o.name).join('·')}이(가) 함께 가기를 거절했다.`;toast(s,3500);logMsg('원군 건의: '+s);}
        const res=aidSend(from,target,aj.ok,+fd.value,sel);toast((res.ok?say:'')+res.msg,say?4000:3500);resSfx(res,'march');if(res.ok){actSfx('horn');logMsg(res.msg);closeModal();refreshAll();}return res.ok;});});}
function aidSend(from,to,ids,food,sel){const n0=new Set((G.convoys||[]).map(c=>c.id)),n=troopsSum(sqSelTroops(R(from),sel)),res=transfer(G.player,from,to,{},ids,{sqSel:sel,food,allowKing:true});if(!res.ok)return res;
  const c=(G.convoys||[]).find(x=>!n0.has(x.id)&&x.from===from&&x.to===to);if(c)c.aid=true;const who=ids.map(OFF).filter(Boolean).map(o=>o.name).join('·');
  res.msg=`🛡 ${R(from).displayName}에서 ${wRo(R(to).displayName)} 원군 ${fmt(n)}명${who?` (${who})`:''}이 진격했다 — ${c?aidWhen(c.eta):'닿아서 수비군과 합쳤다'}`;return res;}

// ---------- ② 본부대 기다리기 ----------
const canHold=m=>m.nation===G.player&&!m.raid&&!m.wander&&!m.recalled&&(m.delay||0)<=0&&(isKing()||m.officers.includes(G.me)||cmdFree(m.from));
const holdBtnHTML=m=>canHold(m)&&mComing(m).length?`<button class="small" onclick="holdToggle(${m.id})" title="먼저 닿은 군대가 뒤따르는 우리 군대를 기다릴지 정합니다">${mHold(m)?'⚔ 먼저 싸우기':'⏳ 본부대 기다리기'}</button>`:'';
function holdSet(L,v){for(const m of L)m.hold=v;const m=L[0];if(!m)return;const s=v?`${R(m.to).displayName} 앞에 먼저 닿은 군대는 뒤따르는 군대를 기다렸다가 함께 칩니다`:`${R(m.to).displayName}에 먼저 닿은 군대가 이달 말에 바로 싸웁니다`;toast(s,3000);refreshAll();}
function holdToggle(id){const m=G.marches.find(x=>x.id===id);if(!m||!canHold(m)||!mComing(m).length)return;holdSet([m],mHold(m)?0:1);}
// 달을 넘기기 전에 정해야 할 것을 묻는다. 그만두면 false
async function holdAsk(){const dl=L=>L.map(m=>`<div class="small">· ${esc(R(m.from).displayName)}에서 온 <b>${fmt(troopsSum(m.troops))}명</b>${m.officers.length?' ('+m.officers.map(OFF).filter(Boolean).map(o=>esc(o.name)).join('·')+')':''} — ${m.delay>0?m.delay+'달 뒤 닿음':'이번 달 말 닿음'} · 군량 약 ${supplyMonths(m.food||0,m.troops).toFixed(1)}달</div>`).join('');
  for(const to of [...new Set(G.marches.filter(m=>canHold(m)).map(m=>m.to))]){const t=R(to);if(t.owner===G.player)continue;const L=G.marches.filter(m=>m.to===to&&canHold(m)),road=mComing(L[0]);
    if(road.length){if(L.every(m=>m.hold!=null))continue;const last=Math.max(...road.map(m=>m.delay));
      const v=await ask('⚔ 우리 군대가 따로 닿습니다',`<p><b>${esc(t.displayName)}</b> (${esc(t.owner)}) · 주둔군 ${troopInfo(t)}</p><b class="small">먼저 닿는 군대</b>${dl(L)}<b class="small">뒤따르는 군대</b>${dl(road)}<p class="small muted">기다리면 싸우지 않고 머물다가 ${last}달 뒤 모두 모이면 함께 칩니다. 기다리는 동안에도 군량을 먹고, 적이 대비할 수 있습니다. 「출정군 현황」에서 다시 바꿀 수 있습니다.</p>`,[{label:'더 둘러보기',value:'stay'},{label:'⚔ 먼저 싸운다',value:'go'},{label:'⏳ 기다렸다 함께 친다',value:'hold',cls:'primary'}]);
      if(v!=='go'&&v!=='hold')return false;holdSet(L,v==='hold'?1:0);}
    else{const W=L.filter(m=>m.hold===1);if(!W.length)continue;/* 뒤따르던 군대가 닿았으면 함께 싸운다 */if(G.marches.some(m=>m.nation===G.player&&m.to===to&&!(m.delay>0)&&!m.hold)||W.length>1){W.forEach(m=>m.hold=0);continue;}
      const m=W[0],v=await ask('⚔ 뒤따르던 군대가 오지 않습니다',`<p><b>${esc(t.displayName)}</b> 앞에서 기다리던 군대만 남았습니다. 주둔군 ${troopInfo(t)}</p>${dl(W)}`,[{label:'더 둘러보기',value:'stay'},...(canRecall(m)?[{label:'↩ 회군한다',value:'back'}]:[]),{label:'⚔ 혼자서 싸운다',value:'go',cls:'primary'}]);
      if(v==='back'){const s=marchRecall(m)+'.';logMsg(s,'event');refreshAll();}else if(v==='go')m.hold=0;else return false;}}
  return true;}
{const _ef=endTurnFlow;endTurnFlow=async function(force){if(force===true||!G||G.over||MP.on&&(MPI.waitR||MP.phase!=='act'))return _ef.apply(this,arguments);if(UI._holdAsk)return;
  UI._holdAsk=true;let ok=true;try{ok=await holdAsk();}catch(e){console.error(e);}finally{UI._holdAsk=false;}if(!ok)return;return _ef.apply(this,arguments);};}
