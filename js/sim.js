// ============================================================
//  모의 전투: 전장(고을·달·날씨·공성전), 양쪽 나라·장수·병력·훈련·사기·병기를 골라
//  직접 지휘하거나 관전한다. 결과는 게임에 남지 않는다.
//  - 처음 화면에서 연다. 고른 시나리오로 임시 세계(G)를 만들어 인물·고을을 빌려 쓰고, 나갈 때 원래 G로 돌려놓는다.
//  - 한쪽에 동맹국을 둘까지 붙일 수 있다 (예: 고구려 vs 신라 + 당나라). 동맹군은 제 나라 색으로 같은 편에서 싸운다.
//  - 외국 세력(당나라·왜)은 모의 전투에서만 쓴다: 신라·백제 병사 그림을 제 나라 색으로 물들이고, 역사 속 장수를 빌려 온다.
// ============================================================
const SIM={cfg:null,prevG:null,active:false,next:null};
// ---------- 외국 세력 (모의 전투 전용) ----------
const SIM_FOREIGN={
  '당나라':{color:'#c8579a',dark:'#7a2a5c',tint:['신라','hue-rotate(-78deg) saturate(.95)'],desc:'대륙의 큰 나라. 중갑 보병·쇠뇌·기병을 두루 갖춘 대군.',
    units:{heavy:['04'],longspear:['145','170'],archer:['05','171'],xbow:['10'],cav:['07'],icav:['146']},
    offs:[['소정방','장군','154',[88,84,76,60,70],['tactics','charge']],['설인귀','장군','158',[82,94,58,40,72],['hero','horse']],['이적','장군','40',[93,74,86,70,80],['foresight','inspire']],
      ['유인궤','책사','41',[74,52,84,78,70],['navy','firstaid']],['계필하력','장군','156',[78,86,52,40,66],['horse','pursuit']]]},
  '왜':{color:'#e0823c',dark:'#8a4416',tint:['백제','hue-rotate(178deg) saturate(.9)'],desc:'바다 건너 섬나라. 배를 타고 와 칼과 활로 싸운다.',
    units:{sword:['01','168'],spear:['02'],shield:['03','169'],longbow:['06'],marine:['144']},
    offs:[['아즈미노 히라부','장군','33',[72,70,56,50,62],['navy','volley']],['가미쓰케노 와카코','장군','30',[68,76,48,42,60],['charge']],
      ['이오하라노 기미오미','장군','157',[66,70,52,46,58],['guard']],['에치노 다쿠쓰','장군','38',[62,80,44,38,64],['hero']]]}
};
function simForeignSetup(){let id=Math.max(0,...G.officers.map(o=>o.id))+1;
  for(const [n,f] of Object.entries(SIM_FOREIGN)){if(NATIONS[n]&&!NATIONS[n].simOnly)continue;/* 시나리오에 이미 있는 나라(광역 지도의 왜 등)는 그대로 */NATIONS[n]={color:f.color,dark:f.dark,tint:f.tint,desc:f.desc,simOnly:true};NATION_UNITS[n]=f.units;
    if(!G.nations[n])G.nations[n]={id:n,gold:0,food:0,tax:1,ap:0,alive:true,relations:{},treaties:{},capital:null,ruler:null,aggro:0,simOnly:true};
    if(!G.officers.some(o=>o.nation===n))for(const [name,role,sprite,[lead,war,int,pol,cha],skills] of f.offs)
      G.officers.push({id:id++,nation:n,name,role,sprite,stats:{lead,war,int,pol,cha},age:45,loyalty:90,location:null,status:'active',injured:0,busy:false,famous:true,king:false,exp:0,merit:0,health:90,rank:null,skills,civRolled:true,fame:0,simOnly:true});}}
function simForeignClear(){for(const n in SIM_FOREIGN){if(NATIONS[n]&&NATIONS[n].simOnly)delete NATIONS[n];delete NATION_UNITS[n];}}
const simNations=()=>Object.keys(G.nations).filter(n=>NATIONS[n]&&unitsOf(n)&&Object.keys(unitsOf(n)).length);
const simOffPow=o=>o.stats.lead+o.stats.war+o.stats.int*.7;
const simOffsOf=n=>G.officers.filter(o=>o.status==='active'&&(n==null||o.nation===n)).sort((a,b)=>simOffPow(b)-simOffPow(a));
const simUnitKeys=n=>Object.keys(unitsOf(n)||{}).filter(k=>UT[k]&&UT[k].cls!=='support');
function simSide(n){const tr={};simUnitKeys(n).slice(0,3).forEach((k,i)=>tr[k]=i===2?200:300);
  return {nation:n,offs:simOffsOf(n).slice(0,2).map(o=>o.id),troops:tr,train:60,morale:65,gear:{},allies:[]};}
function simAllySide(n){const tr={};simUnitKeys(n).slice(0,2).forEach((k,i)=>tr[k]=i?150:250);return {nation:n,offs:simOffsOf(n).slice(0,1).map(o=>o.id),troops:tr,train:60,morale:65};}
function simDefault(){const ns=simNations(),a=ns.includes(UI.opt.nation)?UI.opt.nation:ns[0],d=ns.find(n=>n!==a&&MAJORS.includes(n))||ns.find(n=>n!==a)||a;
  const r=G.regions.find(x=>x.terrain==='평원마을')||G.regions[0];
  return {rid:r.id,month:4,weather:'auto',tod:'auto',siege:false,wall:60,defense:40,control:'att',allyCmd:false,sides:[simSide(a),simSide(d)],pick:null,all:{}};}
function simOpen(){
  if(G&&!G.sim)SIM.prevG=G;
  if(!G||!G.sim||G.scenario!==UI.opt.scenario){newGame({...UI.opt,role:'king',wander:false,playAs:null,custom:null,newChar:null,kingName:'',myName:''});G.sim=true;SIM.cfg=null;}
  simForeignSetup();
  if(!SIM.cfg)SIM.cfg=simDefault();simRender();}
function simHome(){closeModal();SIM.active=false;simForeignClear();G=SIM.prevG||null;SIM.prevG=null;show('title');}
const simGearKeys=r=>[...ENGINE_KEYS.filter(k=>k!=='hwacha'),...(r.terrain==='강가마을'?SHIP_KEYS:[])];
// 군대 열쇠: "0"·"1" = 본군, "0.1" = 0편의 두 번째 동맹군
function simArm(key){const [i,j]=String(key).split('.');const s=SIM.cfg.sides[+i];return j==null?s:s.allies[+j];}
const simArmies=()=>SIM.cfg.sides.flatMap((s,i)=>[[String(i),s],...s.allies.map((a,j)=>[i+'.'+j,a])]);
const simMaxOffs=key=>String(key).includes('.')?3:5;
function simArmyHTML(key){const c=SIM.cfg,s=simArm(key),ally=String(key).includes('.'),offs=s.offs.map(OFF).filter(Boolean),r=R(c.rid),i=+String(key)[0];
  const used=simArmies().filter(([k])=>k!==key).map(([,a])=>a.nation);
  return `<div class="${ally?'sim-ally':''}" ${ally?`style="border-color:${NATIONS[s.nation].color}"`:''}>
    ${ally?`<h4>🤝 동맹국 <select data-s="${key}" data-f="nation">${simNations().map(n=>`<option value="${n}"${n===s.nation?' selected':''}${used.includes(n)?' disabled':''}>${n}${NATIONS[n].simOnly?' (외국)':''}</option>`).join('')}</select> <button class="small" data-adel="${key}" title="이 동맹군 빼기">✕ 빼기</button></h4>`:''}
    <div class="sim-sec"><div class="sim-lbl">장수·책사 <span class="muted">${offs.length}/${simMaxOffs(key)}</span></div>
      <div class="sim-offs">${offs.map(o=>`<button class="sim-off" data-off="${key}:${o.id}" title="빼기 · ${esc(effSkills(o).map(k=>SKILLS[k]?SKILLS[k].name:k).join(', '))}">${portraitHTML(o,26)}<b>${esc(o.name)}</b><small>${o.role} · 통${o.stats.lead} 무${o.stats.war} 지${o.stats.int}</small><i>✕</i></button>`).join('')||'<span class="muted small">장수 없음 (병사만 싸웁니다)</span>'}
      <button class="small" data-pick="${key}">${c.pick===key?'▲ 닫기':'＋ 고르기'}</button></div>
      ${c.pick===key?simPickHTML(key):''}</div>
    <div class="sim-sec"><div class="sim-lbl">병력 <span class="muted">합계 ${fmt(troopsSum(s.troops))}명</span> <button class="small" data-zero="${key}">모두 0</button></div>
      <div class="sim-tr">${simUnitKeys(s.nation).map(k=>`<label title="${UT[k].name}">${UT[k].name}<input type="number" min="0" max="6000" step="50" value="${s.troops[k]||0}" data-s="${key}" data-tr="${k}"></label>`).join('')}</div></div>
    <div class="sim-sec sim-row"><label>훈련 <input type="range" min="20" max="100" step="5" value="${s.train}" data-s="${key}" data-f="train"> <b>${s.train}</b></label>
      <label>사기 <input type="range" min="20" max="100" step="5" value="${s.morale}" data-s="${key}" data-f="morale"> <b>${s.morale}</b></label></div>
    ${ally?'':`<div class="sim-sec"><div class="sim-lbl">병기${r.terrain==='강가마을'?'·배':''} <span class="muted small">${i?'수비군은 충차·운제를 쓰지 않습니다':'충차·운제는 공성전에서만'}</span></div>
      <div class="sim-tr">${simGearKeys(r).map(k=>`<label>${GEAR[k].name}<input type="number" min="0" max="6" value="${s.gear[k]||0}" data-s="${key}" data-g="${k}"></label>`).join('')}</div></div>`}
  </div>`;}
function simSideHTML(i){const c=SIM.cfg,s=c.sides[i],used=simArmies().filter(([k])=>k!==String(i)).map(([,a])=>a.nation);
  const tot=troopsSum(s.troops)+s.allies.reduce((a,x)=>a+troopsSum(x.troops),0);
  return `<div class="sim-side" style="border-color:${NATIONS[s.nation].color}">
    <h3>${i?'🛡 수비군':'⚔ 공격군'} <select data-s="${i}" data-f="nation">${simNations().map(n=>`<option value="${n}"${n===s.nation?' selected':''}${used.includes(n)?' disabled':''}>${n}${NATIONS[n].simOnly?' (외국)':''}</option>`).join('')}</select>
      ${s.allies.length?`<span class="muted small">+ ${s.allies.map(a=>`<b style="color:${NATIONS[a.nation].color}">${a.nation}</b>`).join(', ')} · 모두 ${fmt(tot)}명</span>`:''}</h3>
    ${simArmyHTML(String(i))}
    ${s.allies.map((a,j)=>simArmyHTML(i+'.'+j)).join('')}
    ${s.allies.length<2?`<button class="small sim-addally" data-aadd="${i}">🤝 동맹국 붙이기 (${s.allies.length}/2)</button>`:''}
  </div>`;}
function simPickHTML(key){const c=SIM.cfg,s=simArm(key),all=!!c.all[key],other=simArmies().filter(([k])=>k!==key).flatMap(([,a])=>a.offs);
  const list=simOffsOf(all?null:s.nation).filter(o=>!other.includes(o.id)).slice(0,80);
  return `<div class="sim-pick"><label class="small"><input type="checkbox" data-all="${key}"${all?' checked':''}> 모든 나라 인물 보기</label>
    <div class="sim-plist">${list.map(o=>`<button class="sim-po${s.offs.includes(o.id)?' on':''}" data-po="${key}:${o.id}" title="${esc(effSkills(o).map(k=>SKILLS[k]?SKILLS[k].name:k).join(', '))}">${portraitHTML(o,26)}<span class="po-t"><b>${esc(o.name)}</b> <small>${o.role}${all?' · '+o.nation:''}</small><br><span>통${o.stats.lead} 무${o.stats.war} 지${o.stats.int}</span></span></button>`).join('')||'<span class="muted small">고를 인물이 없습니다</span>'}</div></div>`;}
function simRender(){const c=SIM.cfg,r=R(c.rid);
  const regs=G.regions.slice().sort((a,b)=>a.displayName.localeCompare(b.displayName,'ko'));const anyAlly=c.sides.some(s=>s.allies.length);
  modal(`<div class="sim"><h2>⚔ 모의 전투 <small class="muted">— 결과는 게임에 남지 않습니다</small></h2>
    <div class="sim-field">
      <label>전장 <select data-k="rid">${regs.map(x=>`<option value="${x.id}"${x.id===c.rid?' selected':''}>${esc(x.displayName)} — ${x.terrain}·${x.nodeType}·${x.economy}</option>`).join('')}</select></label>
      <label>달 <select data-k="month">${[1,2,3,4,5,6,7,8,9,10,11,12].map(m=>`<option value="${m}"${m===c.month?' selected':''}>${m}월 (${MONTH_SEASON(m)})</option>`).join('')}</select></label>
      <label>날씨 <select data-k="weather">${[['auto','계절·지역에 따라'],['clear','맑음'],['wind','바람'],['rain','비'],['snow','눈']].map(([k,l])=>`<option value="${k}"${k===c.weather?' selected':''}>${l}</option>`).join('')}</select></label>
      <label>시각 <select data-k="tod">${[['auto','대개 낮'],['day','낮'],['dusk','저녁'],['night','밤']].map(([k,l])=>`<option value="${k}"${k===(c.tod||'auto')?' selected':''}>${l}</option>`).join('')}</select></label>
      <label><input type="checkbox" data-k="siege"${c.siege?' checked':''}> 🏯 공성전</label>
      ${c.siege?`<label>성벽 <input type="number" min="10" max="100" step="5" value="${c.wall}" data-k="wall"></label><label>방어도 <input type="number" min="0" max="100" step="5" value="${c.defense}" data-k="defense"></label>`:''}
      <div class="sim-tags">🗺 ${esc(fieldTagsPreview(r,c.month))} <span class="muted">· ${TERRAIN_INFO[r.terrain].desc}</span></div>
    </div>
    <div class="sim-sides">${simSideHTML(0)}${simSideHTML(1)}</div>
    <div class="sim-ctl"><b>지휘</b> ${[['att','⚔ 공격군을 직접 지휘'],['def','🛡 수비군을 직접 지휘'],['watch','👁 관전 (양쪽 모두 컴퓨터)']].map(([k,l])=>`<label><input type="radio" name="sim-ctl" value="${k}"${c.control===k?' checked':''}> ${l}</label>`).join('')}
      ${anyAlly?`<label title="끄면 우리 편 동맹군은 컴퓨터가 알아서 싸웁니다"><input type="checkbox" data-k="allyCmd"${c.allyCmd?' checked':''}> 🤝 동맹군도 직접 지휘</label>`:''}</div>
    <div class="modal-btns"><button id="sim-home">◀ 처음 화면</button><button id="sim-swap" title="공격군과 수비군을 맞바꿉니다 (동맹군도 함께)">⇄ 양쪽 맞바꾸기</button><button class="primary big" id="sim-go">⚔ 전투 시작</button></div></div>`,box=>simBind(box));}
function simBind(box){const c=SIM.cfg,num=(v,d)=>{const n=Math.round(+v);return isFinite(n)?n:d;};
  box.querySelectorAll('[data-k]').forEach(e=>e.onchange=()=>{const k=e.dataset.k;
    if(k==='siege'||k==='allyCmd')c[k]=e.checked;else if(k==='weather'||k==='tod')c[k]=e.value;else c[k]=num(e.value,c[k]);
    if(k==='rid'){const r=R(c.rid);for(const s of c.sides)for(const g in s.gear)if(!simGearKeys(r).includes(g))delete s.gear[g];}
    if(k==='wall')c.wall=clampN(c.wall,10,100);if(k==='defense')c.defense=clampN(c.defense,0,100);simRender();});
  box.querySelectorAll('[data-f]').forEach(e=>{const key=e.dataset.s,s=simArm(key),f=e.dataset.f;
    if(f==='nation')e.onchange=()=>{const v=e.value.replace(/ \(외국\)$/,'');if(key.includes('.')){const [i,j]=key.split('.');c.sides[+i].allies[+j]=simAllySide(v);}else{const al=c.sides[+key].allies;c.sides[+key]={...simSide(v),allies:al};}c.pick=null;simRender();};
    else{e.oninput=()=>{e.nextElementSibling.textContent=e.value;};e.onchange=()=>{s[f]=num(e.value,s[f]);};}});
  box.querySelectorAll('[data-tr]').forEach(e=>e.onchange=()=>{simArm(e.dataset.s).troops[e.dataset.tr]=clampN(num(e.value,0),0,6000);simRender();});
  box.querySelectorAll('[data-g]').forEach(e=>e.onchange=()=>{simArm(e.dataset.s).gear[e.dataset.g]=clampN(num(e.value,0),0,6);});
  box.querySelectorAll('[data-zero]').forEach(e=>e.onclick=()=>{simArm(e.dataset.zero).troops={};simRender();});
  box.querySelectorAll('[data-pick]').forEach(e=>e.onclick=()=>{const k=e.dataset.pick;c.pick=c.pick===k?null:k;simRender();});
  box.querySelectorAll('[data-all]').forEach(e=>e.onchange=()=>{c.all[e.dataset.all]=e.checked;simRender();});
  box.querySelectorAll('[data-po]').forEach(e=>e.onclick=()=>{const [key,ids]=e.dataset.po.split(':'),id=+ids,s=simArm(key);
    if(s.offs.includes(id))s.offs=s.offs.filter(x=>x!==id);else if(s.offs.length>=simMaxOffs(key)){toast(`장수는 ${key.includes('.')?'동맹군에 셋':'한쪽에 다섯'}까지 데려갈 수 있습니다`);return;}else s.offs.push(id);simRender();});
  box.querySelectorAll('[data-off]').forEach(e=>e.onclick=()=>{const [key,ids]=e.dataset.off.split(':');const s=simArm(key);s.offs=s.offs.filter(x=>x!==+ids);simRender();});
  box.querySelectorAll('[data-aadd]').forEach(e=>e.onclick=()=>{const s=c.sides[+e.dataset.aadd],used=simArmies().map(([,a])=>a.nation);
    const ns=simNations().filter(n=>!used.includes(n)&&n!=='중립');const n=ns.find(x=>NATIONS[x].simOnly)||ns[0];if(!n){toast('붙일 수 있는 나라가 없습니다');return;}s.allies.push(simAllySide(n));c.pick=null;simRender();});
  box.querySelectorAll('[data-adel]').forEach(e=>e.onclick=()=>{const [i,j]=e.dataset.adel.split('.');c.sides[+i].allies.splice(+j,1);c.pick=null;c.all={};simRender();});
  box.querySelectorAll('input[name=sim-ctl]').forEach(e=>e.onchange=()=>{c.control=e.value;});
  $('sim-home').onclick=simHome;
  $('sim-swap').onclick=()=>{c.sides.reverse();c.pick=null;c.all={};simRender();};
  $('sim-go').onclick=()=>simGo();}
function simSpec(){const c=SIM.cfg,r=R(c.rid);
  const army=s=>({nation:s.nation,troops:Object.fromEntries(Object.entries(s.troops).filter(([k,v])=>v>0)),drill:{},elite:{},officers:s.offs.map(OFF).filter(o=>o&&o.status==='active'),train:s.train,morale:s.morale,moraleWhy:[]});
  const side=(s,i)=>{const gear={};for(const k in s.gear)if(s.gear[k]>0&&!(i===1&&(k==='ram'||k==='ladder')))gear[k]=s.gear[k];
    return {...army(s),gear,food:null,allies:s.allies.filter(a=>troopsSum(a.troops)>0).map(army)};};
  return {region:r,sim:true,allyCmd:!!c.allyCmd,att:side(c.sides[0],0),def:side(c.sides[1],1),siege:!!c.siege,wall:c.siege?c.wall:0,defense:c.siege?c.defense:0,fortHp:null,
    terrainDef:r.terrain==='산악마을'?1.15:1.05,from:r.id,sea:false,month:c.month,weather:c.weather==='auto'?null:c.weather,tod:!c.tod||c.tod==='auto'?null:c.tod};}
const simSideName=d=>d.nation+(d.allies&&d.allies.length?'·'+d.allies.map(a=>a.nation).join('·'):'');
async function simGo(){const c=SIM.cfg;
  if(!troopsSum(c.sides[0].troops)||!troopsSum(c.sides[1].troops)){toast('양쪽 본군 모두 병력이 있어야 합니다');return;}
  const spec=simSpec();closeModal();SIM.active=true;SIM.next=null;
  const res=await runBattle(spec,c.control==='def'?1:0,{watch:c.control==='watch'});
  if(!SIM.next&&res){/* 결과로 건너뛰었으면 짧은 결과 창 */const w=res.winner==='att'?simSideName(spec.att):simSideName(spec.def),A=armyMen(spec.att),D=armyMen(spec.def);
    SIM.next=await ask(`🏁 모의 전투 결과 — ${w} 승리`,`<p>${esc(spec.region.displayName)}${spec.siege?' 공성전':' 전투'} (결과로 건너뜀)</p><p>공격 ${simSideName(spec.att)} ${fmt(A)} → <b>${fmt(troopsSum(res.att))}</b> · 수비 ${simSideName(spec.def)} ${fmt(D)} → <b>${fmt(troopsSum(res.def))}</b></p>`,[{label:'◀ 처음 화면',value:'home'},{label:'⚙ 설정 바꾸기',value:'setup'},{label:'🔁 같은 설정으로 다시',value:'again',cls:'primary'}]);}
  const nx=SIM.next||'setup';SIM.next=null;
  if(nx==='again')simGo();else if(nx==='home')simHome();else{show('title');simRender();}}
