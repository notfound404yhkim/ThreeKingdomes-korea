/* ============================================================================
   약탈: 고을을 차지하지 않고 금전·식량만 빼앗아 돌아온다
   - 적은 병력은 눈에 잘 안 띈다 → 저항하는 백성들하고만 싸운다
   - 많은 병력은 들킨다 → 수비군이 나와 전쟁처럼 싸운다
   ============================================================================ */
const RAID_ALERT=3;// 한 번 털린 고을은 이만큼의 달 동안 지키는 눈이 많고 남은 것도 적다
const raidAlert=t=>t.raidT!=null&&G.turn-t.raidT<RAID_ALERT;
const raidOK=(n,t)=>t&&t.owner!==n&&!treaty(n,t.owner);
function raidSources(to){return neighborsOf(to).map(R).filter(r=>r.owner===G.player&&canCommand(r.id)&&troopsSum(r.troops)>=100&&roadType(r.id,to)!=='해로');}
const raidLeaders=r=>freeOfficers(r.owner,r.id);
// 들킬 확률: 머릿수가 가장 크고, 치안·경계가 높으면 오르고, 이끄는 사람의 지력과 첩보 솜씨로 줄어든다
function raidSeen(size,t,offs){const wit=offs.reduce((a,o)=>Math.max(a,ST(o,'int')),40);return clampN(.02+Math.pow(size/1300,.85)+(t.order-55)/280+(raidAlert(t)?.25:0)-(wit-55)/260-(offs.some(o=>hasSkill(o,'spy'))?.1:0),.04,.97);}
// 저항하는 백성: 민심이 높은 고을일수록 많이 나선다
function raidFolk(t){return Math.round(clampN(t.pop*.0026*(.35+t.loyalty/100),20,240)/10)*10;}
// 빼앗을 수 있는 양: 짊어질 수 있는 만큼, 창고의 일부만
function raidLoot(t,men,big){const f=(big?.7:.4)*(raidAlert(t)?.5:1);return {gold:Math.floor(Math.min((t.gold||0)*f,men)),food:Math.floor(Math.min((t.food||0)*f,men*5))};}
const raidWord=p=>p<.2?'거의 안 띔':p<.45?'조금 위험함':p<.7?'들키기 쉬움':'거의 들킴';
// 날랜 병사부터 고른다 (기병 → 보병)
function raidPick(r,size){const out={};let left=size;const ks=Object.keys(r.troops).filter(k=>r.troops[k]>0&&UT[k]&&UT[k].cls!=='support').sort((a,b)=>(/cav$/.test(UT[b].cls)?1:0)-(/cav$/.test(UT[a].cls)?1:0)||UT[b].power-UT[a].power);for(const k of ks){if(left<10)break;const n=Math.min(Math.floor(r.troops[k]/10)*10,Math.floor(left/10)*10);if(n>0){out[k]=n;left-=n;}}return out;}
// 약탈 한 번. runner: 전투를 치르는 함수 (플레이어가 끼면 battleRunner, 컴퓨터끼리는 autoBattle)
async function raidRun(n,fromId,toId,size,offIds,runner){const a=R(fromId),t=R(toId),offs=offIds.map(OFF).filter(o=>o&&o.status==='active'&&o.location===fromId);const def=t.owner;if(!offs.length)return {ok:false,msg:'이끌 사람이 필요합니다'};
  const want=raidPick(a,size),men=troopsSum(want);if(men<50)return {ok:false,msg:'보낼 병사가 모자랍니다'};const seen=Math.random()<raidSeen(men,t,offs),tk=takeTroops(a,want),mine=isPlayer(n)||isPlayer(def);
  const folk=raidFolk(t),dOffs=seen?G.officers.filter(o=>o.status==='active'&&o.nation===def&&o.location===t.id&&!(o.injured>0)&&!o.marching&&!o.travel):[];
  const garrison=seen?Object.fromEntries(Object.entries(t.troops).map(([k,v])=>[k,Math.round((v||0)*.6/10)*10])):null,useG=seen&&troopsSum(garrison)>=30,dT=useG?garrison:{hunters:Math.round(folk*.7/10)*10,hunterb:Math.round(folk*.3/10)*10};
  const spec={region:t,raidMode:true,att:{nation:n,troops:{...want},drill:tk.drill||{},sq:tk.sq||null,elite:tk.elite||{},officers:offs,train:a.train,gear:{},food:null},def:{nation:def,troops:dT,drill:useG?{...(t.drill||{})}:{},elite:useG?{...(t.elite||{})}:{},officers:useG?dOffs:[],train:useG?t.train:25,gear:{},food:null},siege:false,wall:0,fortHp:null,defense:useG?Math.round(defenseOf(t)*.45):5,terrainDef:1.05,from:a,sea:false};
  ensureMorale(spec);const res=await runner(spec);const win=res.winner==='att',left={...(res.att||{})};if(!win&&res.auto){const keep=useG?.35:.55;for(const k in want)left[k]=Math.max(left[k]||0,Math.floor(want[k]*keep/10)*10);}const lost=Math.max(0,men-troopsSum(left)),dl=Math.max(0,troopsSum(dT)-troopsSum(res.def||{}));
  if(useG){for(const k in garrison)t.troops[k]=Math.max(0,(t.troops[k]||0)-garrison[k]+((res.def||{})[k]||0));}
  for(const k in left)a.troops[k]=(a.troops[k]||0)+(left[k]||0);mergeUnits(a,left,tk.drill,tk.elite,tk.sq);
  // 사람: 크게 다치거나 붙잡히기도 한다
  const hurt=[];for(const c of res.offCas||[]){const o=OFF(c.id);if(!o)continue;if(c.fate==='captured'&&useG&&o.nation===n&&!win){capture(o,def);if(def===G.player&&dOffs.some(x=>x.id===G.me))o.capFight=G.me;hurt.push(`${cJo(o.name,'이','가')} 사로잡힘`);}else if(c.fate==='dead'&&useG&&!o.king){kill(o,'약탈 싸움에서 쓰러졌다',o.nation===n?def:n);hurt.push(`${cJo(o.name,'이','가')} 전사함`);}else{wound(o,Math.random()<.25);hurt.push(`${cJo(o.name,'이','가')} 다침`);}}
  if(res.auto)for(const o of offs)if(o.status==='active'&&Math.random()<(win?.04:.14))wound(o,Math.random()<.25);
  for(const o of offs){if(o.id!==G.me)markBusy(o);gainExp(o,win?4:2,expFight(o));addMerit(o,win?1.5:-.5);addPub(o,-1.5);}for(let i=1;i<offs.length;i++)addBond(offs[0],offs[i],3);
  let got={gold:0,food:0},item='';if(win){got=raidLoot(t,troopsSum(left),useG);t.gold=Math.max(0,(t.gold||0)-got.gold);t.food=Math.max(0,(t.food||0)-got.food);a.gold=(a.gold||0)+got.gold;a.food=(a.food||0)+got.food;
    const v=vaultOf(t);if(v.length&&Math.random()<(useG?.3:.1)){const id=v.splice(Math.floor(Math.random()*v.length),1)[0];vaultOf(a).push(id);item=` 보물고에서 ${cJo(ITEMS[id].name,'을','를')} 훔쳐 왔다.`;}
    t.loyalty=Math.max(0,t.loyalty-(useG?7:5));t.order=Math.max(0,t.order-7);t.damage=Math.min(.9,t.damage+.05);t.pop=Math.round(t.pop*.996);}
  else{t.loyalty=Math.min(100,t.loyalty+2);const g=t.governor&&OFF(t.governor);if(g&&g.nation===def){addMerit(g,1.5);addPub(g,1.5);}}
  t.raidT=G.turn;const known=seen||!win||Math.random()<.4;if(def!=='중립'&&G.nations[def]){const d=known?(seen?-14:-9):-2;for(const [x,y] of [[n,def],[def,n]])G.nations[x].relations[y]=clampN((G.nations[x].relations[y]||0)+d,-100,100);}
  const lead=offs[0],loot=[got.gold?`금전 ${fmt(got.gold)}`:'',got.food?`식량 ${fmt(got.food)}`:''].filter(Boolean).join(' · ')||'빈 창고뿐';
  const msg=`🏴 ${cJo(lead.name,'이','가')} ${fmt(men)}명으로 ${cJo(t.displayName,'을','를')} 약탈했다 — ${seen?(useG?'들켜서 수비군과 싸워 ':'들켰으나 지키는 군사가 없어 '):`들키지 않고 백성 ${fmt(folk)}명의 저항을 만나 `}${win?`이겼다. ${loot}을 빼앗았다.${item}`:'졌다. 빈손으로 돌아왔다.'}${lost?` 병사 ${fmt(lost)}명을 잃었다.`:''}${hurt.length?` (${hurt.join(', ')})`:''}`;
  if(isPlayer(n))logMsg(msg,win?'big':'war');else if(isPlayer(def))logMsg(known?`⚠ ${n}의 ${lead.name} 무리 ${fmt(men)}명이 ${cJo(t.displayName,'을','를')} 약탈했다! ${win?`${loot}을 빼앗겼다.`:'우리가 물리쳤다.'}${dl&&useG?` 수비군 ${fmt(dl)}명이 쓰러졌다.`:''}`:`⚠ 정체 모를 무리가 ${t.displayName}에서 ${loot}을 빼앗아 달아났다. 발자국은 국경 너머로 이어졌다.`,'war');
  if(typeof MV!=='undefined')MV.dirty=true;return {ok:true,win,seen,known,msg,got,lost,men};}
// ---------- 플레이어 ----------
function raidButton(to){const t=R(to);if(isWander()||!raidOK(G.player,t))return '';const s=raidSources(to);return s.length?`<div class="btnrow"><button onclick="raidDialog(${to})" title="차지하지 않고 금전·식량만 빼앗아 돌아옵니다">🏴 약탈하기…</button></div>`:'';}
function raidPickMap(from){const ts=[...new Set(regionsOf(G.player).filter(r=>from==null?canCommand(r.id):r.id===from).flatMap(r=>neighborsOf(r.id)))].filter(i=>raidOK(G.player,R(i))&&raidSources(i).length);if(!ts.length)return toast(from!=null?raidWhy(R(from)):'약탈할 수 있는 이웃 고을이 없습니다',4000);UI.pickOnMap({title:'약탈할 고을',valid:ts,color:'#e8a04a',onPick:id=>raidDialog(id,from)});}
function raidDialog(to,from){const t=R(to),N=G.nations[G.player],src=raidSources(to);if(!raidOK(G.player,t))return toast('약조를 맺은 나라는 약탈할 수 없습니다');if(!src.length)return toast('맞닿은 우리 고을에 병사가 없습니다');
  const U=UI.rd&&UI.rd.to===to?UI.rd:UI.rd={to,size:200,offs:null};if(from!=null)U.from=from;if(!src.some(r=>r.id===U.from))U.from=(src.find(r=>r.id===myRegionId())||src.find(r=>raidLeaders(r).length)||src[0]).id;const a=R(U.from),ls=raidLeaders(a).sort((x,y)=>(y.id===G.me)-(x.id===G.me)||ST(y,'int')+ST(y,'war')-ST(x,'int')-ST(x,'war')),mx=Math.min(3000,Math.floor(Object.values(raidPick(a,99999)).reduce((s,x)=>s+x,0)/10)*10);
  U.size=clampN(U.size,50,Math.max(50,mx));if(!U.offs||!U.offs.every(i=>ls.some(o=>o.id===i)))U.offs=ls[0]?[ls[0].id]:[];const offs=U.offs.map(OFF),p=offs.length?raidSeen(U.size,t,offs):1,know=['live','report','own'].includes(intelOf(to).level),lt=raidLoot(t,U.size*.9,false),ap=apOf('raid'),w=raidPick(a,U.size);
  modal(`<div class="modal-head"><h2>🏴 ${esc(t.displayName)} 약탈</h2><button onclick="closeModal()">닫기</button></div><p class="small muted">고을을 차지하지 않고 금전·식량만 빼앗아 돌아옵니다. 적게 가면 저항하는 백성하고만 싸우고, 많이 가면 들켜서 수비군과 싸웁니다.</p>
    <div class="line">출발지 <select id="rd-f">${src.map(r=>`<option value="${r.id}"${r.id===U.from?' selected':''}>${esc(r.displayName)} (병력 ${fmt(troopsSum(r.troops))})</option>`).join('')}</select></div>
    <h4>이끌 사람 <small class="muted">2명까지 · 지력이 높으면 덜 들킴</small></h4><div class="ev-pick" data-max="2">${ls.map(o=>`<label class="ev-p"><input type="checkbox" class="rd-o" value="${o.id}"${U.offs.includes(o.id)?' checked':''}> <b>${esc(o.name)}</b> <small class="muted">${o.id===G.me?'나 · ':''}무력 ${ST(o,'war')} · 지력 ${ST(o,'int')}</small></label>`).join('')||'<p class="small muted">쉬는 인물이 없습니다.</p>'}</div>
    <h4>병력 <b id="rd-n">${fmt(U.size)}</b>명</h4><input type="range" id="rd-s" min="50" max="${Math.max(50,mx)}" step="10" value="${U.size}" style="width:100%"><div class="line" style="gap:4px">${[100,200,400,800,1500].filter(v=>v<=mx).map(v=>`<button class="small" data-rs="${v}">${fmt(v)}</button>`).join('')}</div><div class="small muted" id="rd-w">${Object.entries(w).map(([k,v])=>UT[k].name+' '+fmt(v)).join(' · ')}</div>
    <div class="card" style="margin-top:8px"><div>들킬 확률 <b id="rd-p" style="color:${p<.3?'#9fd68a':p<.6?'#ffd36b':'#ff9a8a'}">${Math.round(p*100)}%</b> (${raidWord(p)})${raidAlert(t)?' · <span style="color:#ffb38a">얼마 전 털려 경계가 심함</span>':''}</div>
      <div class="small">안 들키면: 저항하는 백성 약 ${fmt(raidFolk(t))}명 · 들키면: 수비군(${troopInfo(t)}) 가운데 6할쯤이 급히 나와 맞섬</div><div class="small">빼앗을 것: ${know?`금전 ${fmt(lt.gold)}쯤 · 식량 ${fmt(lt.food)}쯤`:`많아야 금전 ${fmt(Math.floor(U.size*.9))} · 식량 ${fmt(Math.floor(U.size*4.5))} (창고 사정은 첩보가 있어야 압니다)`}</div><div class="small muted">사이가 나빠지고, 이끈 사람의 민심도가 조금 떨어집니다.</div></div>
    <div id="rd-pet" class="small pc-box" hidden></div><div class="modal-btns"><button class="primary" id="rd-go" ${!offs.length||usesAP(G.player)&&N.ap<ap?'disabled':''}>🏴 약탈하러 간다 (행동력 ${ap})</button></div>`,box=>{
    box.querySelector('#rd-f').onchange=e=>{U.from=+e.target.value;U.offs=null;raidDialog(to);};const s=box.querySelector('#rd-s');s.oninput=()=>{U.size=+s.value;U.acc=1;box.querySelector('#rd-n').textContent=fmt(U.size);};s.onchange=()=>raidDialog(to);
    box.querySelectorAll('[data-rs]').forEach(b=>b.onclick=()=>{const v=+b.dataset.rs;U.size=U.acc?U.size+v:v;U.acc=1;raidDialog(to);});box.querySelectorAll('.rd-o').forEach(c=>c.onchange=()=>{U.offs=[...box.querySelectorAll('.rd-o:checked')].map(x=>+x.value);setTimeout(()=>raidDialog(to),0);});
    const petX=()=>({from:U.from,to,men:troopsSum(w),left:troopsSum(a.troops)-troopsSum(w),offs:U.offs.slice()});cmdPetShow(box.querySelector('#rd-pet'),box.querySelector('#rd-go'),'raid',petX(),`🏴 약탈하러 간다 (행동력 ${ap})`,!offs.length||usesAP(G.player)&&N.ap<ap);
    box.querySelector('#rd-go').onclick=()=>cmdPetGo('raid',petX(),async say=>{closeModal();if(say)toast(say,2500);if(usesAP(G.player))N.ap-=ap;const r=await raidRun(G.player,U.from,to,U.size,U.offs,battleRunner);$('busy').hidden=true;if(!r.ok){if(usesAP(G.player))N.ap+=ap;return toast(r.msg);}UI.rd=null;if(UI.screen!=='strategy')enterStrategy();refreshAll();if(typeof resSfx==='function')resSfx({ok:r.win},'win');
      await ask(r.win?'🏴 약탈 성공':'🏴 약탈 실패',`<p>${esc(r.msg.replace('🏴 ',''))}</p>`,[{label:'확인',value:1,cls:'primary'}]);refreshAll();return true;});});}
// 이 고을에서 바로 칠 수 있는 곳 (길이 이어지고, 약조가 없는 남의 고을)
const raidNear=r=>neighborsOf(r.id).map(R).filter(t=>raidOK(G.player,t)&&roadType(r.id,t.id)!=='해로');
// 왜 여기서는 약탈할 수 없나
function raidWhy(r){const nb=neighborsOf(r.id).map(R),out=nb.filter(t=>t.owner!==G.player);if(!out.length)return `${r.displayName}의 이웃은 모두 우리 고을입니다. 국경 고을에서만 약탈할 수 있습니다`;
  const ty=out.filter(t=>treaty(G.player,t.owner));if(ty.length===out.length)return `이웃한 ${[...new Set(ty.map(t=>t.owner))].join('·')}와(과) 약조 중이라 약탈할 수 없습니다`;if(!raidNear(r).length)return '이웃한 적 고을이 바다 건너라 약탈할 수 없습니다';
  if(troopsSum(r.troops)<100)return '약탈을 나갈 병사가 100명은 있어야 합니다';return canCommand(r.id)?'':'이 고을의 병사를 이끌 권한이 없습니다';}
// 약탈할 수 있는 가까운 우리 고을
function raidSpots(r){return regionsOf(G.player).filter(x=>x!==r&&troopsSum(x.troops)>=100&&raidNear(x).length).map(x=>({x,h:hopsBetween(r.id,x.id)})).sort((a,b)=>a.h-b.h).slice(0,3).map(q=>q.x);}
// 병영의 약탈 카드
function raidCardHTML(r){if(isWander())return '';const why=raidWhy(r),T=why?[]:raidNear(r),S=why?raidSpots(r):[];
  return `<div class="cmd"><h4>🏴 약탈 <span class="small">행동력 ${apOf('raid')}</span></h4><p>맞닿은 적 고을을 차지하지 않고 금전·식량만 빼앗아 옵니다. 적은 병력은 들키지 않습니다.</p>${cmdAskTag(r.id)}${why?`<p class="raid-why">⚠ ${esc(why)}</p>${S.length?`<div class="small muted">약탈을 나갈 수 있는 가까운 고을</div><div class="line raid-go">${S.map(x=>`<button onclick="${canCommand(x.id)?`raidPickMap(${x.id})`:`goThere(${x.id})`}">${esc(x.displayName)}${canCommand(x.id)?'에서 약탈':'(으)로 가기'} <small class="muted">→ ${raidNear(x).slice(0,2).map(t=>esc(t.displayName)).join('·')}</small></button>`).join('')}</div>`:''}`
    :`<div class="line raid-go">${T.slice(0,6).map(t=>`<button onclick="raidDialog(${t.id},${r.id})">🏴 ${esc(t.displayName)} <small class="muted">${esc(t.owner)}</small></button>`).join('')}</div><button class="primary" onclick="raidPickMap(${r.id})">🗺 지도에서 고르기</button>`}</div>`;}
// ---------- 컴퓨터 나라 ----------
function raidPlanAI(n){const N=G.nations[n],rs=regionsOf(n).filter(r=>troopsSum(r.troops)>=600&&freeOfficers(n,r.id).some(o=>!o.king&&o.id!==G.me)),c=[];for(const r of rs)for(const i of neighborsOf(r.id)){const t=R(i);if(t.owner==='중립'||!raidOK(n,t)||raidAlert(t)||graceFrom(n,t.owner)||roadType(r.id,i)==='해로'||(N.relations[t.owner]||0)>10)continue;const v=(t.gold||0)+(t.food||0)*.15;if(v>300)c.push({r,t,v});}if(!c.length)return null;c.sort((a,b)=>b.v-a.v);const x=c[Math.floor(Math.random()*Math.min(3,c.length))];
  const off=freeOfficers(n,x.r.id).filter(o=>!o.king&&o.id!==G.me).sort((a,b)=>ST(b,'int')+ST(b,'war')-ST(a,'int')-ST(a,'war'))[0];return {n,from:x.r.id,to:x.t.id,size:Math.round(Math.min(troopsSum(x.r.troops)*.35,rint(15,55)*10)/10)*10,off:off.id};}
async function raidMonthly(){for(const n of NATION_IDS){const N=G.nations[n];if(!realNation(n)||isHuman(n)||n==='중립')continue;if(Math.random()>.03*(.5+(N.aggro!=null?N.aggro:.5)))continue;const p=raidPlanAI(n);if(!p)continue;if(isHuman(R(p.to).owner)){inSeatOf(R(p.to).owner,()=>(G.pendingRaids=G.pendingRaids||[]).push(p));continue;}try{await raidRun(n,p.from,p.to,p.size,[p.off],async s=>autoBattle(s));}catch(e){console.error(e);}}}
async function raidFlow(){const l=(G.pendingRaids||[]).splice(0);for(const p of l){if(!realNation(p.n)||R(p.from).owner!==p.n||!isPlayer(R(p.to).owner)||treaty(p.n,G.player))continue;const o=OFF(p.off);if(!o||o.status!=='active')continue;
  const r=await raidRun(p.n,p.from,p.to,p.size,[p.off],async s=>{if(troopsSum(s.def.troops)===0||!s.def.officers.length&&s.def.troops.hunters)return autoBattle(s);return battleRunner(s);});$('busy').hidden=true;if(!r.ok)continue;if(UI.screen!=='strategy')enterStrategy();refreshAll();const t=R(p.to);if(!isRuler(t.id)&&!(meOf()&&meOf().location===t.id))continue;
  await ask(r.win?'🏴 약탈당했다':'🏴 약탈을 막았다',`${r.win?`<img class="rd-ill" src="${encodeURI(ASSET+'25_정치_모반/13_약탈당함.webp')}" alt="">`:''}<p>${r.known?`<b>${esc(p.n)}</b>의 ${esc(o.name)} 무리 ${fmt(r.men)}명이`:'정체 모를 무리가'} <b>${esc(t.displayName)}</b>에 쳐들어왔습니다${r.seen?'. 순찰병이 먼저 알아채 수비군이 맞섰습니다':'. 몰래 들어와 백성들만 맞섰습니다'}.</p><p>${r.win?`금전 ${fmt(r.got.gold)} · 식량 ${fmt(r.got.food)}을 빼앗겼습니다. 치안을 높이면 몰래 들어오는 무리를 더 잘 알아챕니다.`:'물리쳤습니다. 백성들이 기뻐합니다.'}</p>`,[{label:'확인',value:1,cls:'primary'}]);refreshAll();}}
{const _et4=endTurn;endTurn=async function(){const res=await _et4.apply(this,arguments);try{await mstepA(raidMonthly);}catch(e){console.error(e);}return res;};}
// 달이 바뀐 뒤, 이번 달 보고가 뜨기 전에 처리한다 (모반이 들통난 일 · 약탈당한 일)
{const _of=orderFlow;orderFlow=async function(){const res=await _of.apply(this,arguments);try{await plotExposedFlow();}catch(e){console.error(e);}try{await raidFlow();}catch(e){console.error(e);}return res;};}
