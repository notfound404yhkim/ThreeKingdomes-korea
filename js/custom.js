/* ==========================================================================
   가상 시나리오 (✏ 가상 · 동방군웅)
   - 어느 시대의 나라든 넣을 수 있고, 같은 나라를 여러 번 넣어도 된다 ('고구려 2'는 고구려 문화를 따름)
   - 같은 인물은 한 번만 (인물 이름이 열쇠)
   - 지도에서 누르거나 끌어서 땅을 칠하고, 인물은 눌러서 넣거나 지도로 끌어다 놓는다
   - 한 번에 배치: 시나리오 가져오기 · 땅 고르게 나누기 · 빈 땅 나누기 · 역사대로/무작위 인재 · 왕 자동
   설정은 localStorage에 저장되고, 게임을 시작하면 만든 시나리오가 G.customScen에 함께 저장된다.
   ========================================================================== */
const CE_YMAX=3000;/* 연도 칸에 적을 수 있는 가장 늦은 해 */
const CE_KEY='samguk.customScen.v1';
const CE_CORE=['고구려','백제','신라','대가야','금관가야','탐라'];
let CE=null;
const CEU={keep:true,tab:'nation',tool:'paint',brush:null,hist:[],q:'',from:'',sort:'stat',pick:null,hover:0,addOpen:false,era:false,fillN:6,randN:6,impId:'s501',painting:null,last:0};

/* ---------- 색 ---------- */
function ceHue(hex){const r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;if(!d)return 0;
  let h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;return h<0?h+360:h;}
function ceHsl(h,s,l){h=((h%360)+360)%360;s/=100;l/=100;const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;let r=0,g=0,b=0;
  if(h<60)[r,g,b]=[c,x,0];else if(h<120)[r,g,b]=[x,c,0];else if(h<180)[r,g,b]=[0,c,x];else if(h<240)[r,g,b]=[0,x,c];else if(h<300)[r,g,b]=[x,0,c];else [r,g,b]=[c,0,x];
  const t=v=>Math.round((v+m)*255).toString(16).padStart(2,'0');return '#'+t(r)+t(g)+t(b);}

/* ---------- 역사 인물 모음 (모든 시나리오의 왕·이름난 인물, 이름이 같으면 한 사람) ---------- */
let _cePeople=null;
function cePeople(){if(_cePeople)return _cePeople;const m=new Map(),gen=/ 왕$|호족|군장|태수$|수령$/;
  for(const sc of SCENARIOS.filter(s=>s.id!=='custom').sort((a,b)=>a.year-b.year)){
    for(const [n,k] of Object.entries(sc.rulers||{})){if(n==='중립'||gen.test(k.name)||m.has(k.name))continue;const st=k.stats||{};
      m.set(k.name,{name:k.name,role:(st.int||0)>(st.war||0)+8?'책사':'장군',stats:{...st},sprite:k.sprite,...(k.age?{age:k.age}:{}),from:n,year:sc.year,wasKing:true});}
    for(const [n,l] of Object.entries(sc.famous||{}))for(const f of l){if(m.has(f.name))continue;const o={...f,stats:{...f.stats}};delete o.location;delete o.loyalty;delete o.dis;o.from=n;o.year=sc.year;m.set(f.name,o);}}
  return _cePeople=m;}
const ceStatSum=p=>{const s=p.stats||{};return (s.lead||0)+(s.war||0)+(s.int||0)+(s.pol||0)+(s.cha||0);};

/* ---------- 넣을 수 있는 나라 모음 (모든 시대) ---------- */
let _ceCat=null;
function ceCatalog(){if(_ceCat)return _ceCat;const m=new Map();
  for(const n of CE_CORE)m.set(n,{name:n,color:NATIONS[n].color,dark:NATIONS[n].dark,desc:NATIONS[n].desc,aggro:MAJORS.includes(n)?1:.35,major:MAJORS.includes(n),years:[]});
  for(const sc of SCENARIOS.filter(s=>s.id!=='custom').sort((a,b)=>a.year-b.year)){
    for(const n of scenNations(sc)){const e=sc.extra&&sc.extra[n];
      if(!m.has(n)&&e&&e.color)m.set(n,{name:n,color:e.color,dark:e.dark,hue:e.hue,desc:e.desc,aggro:e.aggro!=null?e.aggro:.35,troopMul:e.troopMul,years:[]});
      const c=m.get(n);if(c&&!c.years.includes(sc.year))c.years.push(sc.year);}}
  return _ceCat=[...m.values()];}

/* ---------- 설정 ---------- */
const ceBlank=()=>({v:1,t100:0,name:'동방군웅',year:400,nations:[],owners:{},caps:{},people:{},alliances:[]});
const ceClean=s=>String(s||'').replace(/['"`<>&|\\@]/g,'').replace(/\s+/g,' ').trim();
const ceN=id=>CE.nations.find(N=>N.id===id);
const ceOwned=n=>MAP_DEF.regions.filter(d=>CE.owners[d.id]===n).map(d=>d.id);
const cePeopleOf=n=>Object.entries(CE.people).filter(([k,p])=>p.n===n).map(([k])=>k);
function ceAddNation(base,name,def){const cat=ceCatalog().find(x=>x.name===base)||ceCatalog()[0];def={...cat,...(def||{})};
  let id=(name||base).trim()||base;if(id==='중립'||(NATIONS[id]&&NATIONS[id].npc))id+=' 나라';
  if(CE_CORE.includes(id)&&id!==base)id+=' 2';
  if(CE.nations.some(N=>N.id===id)){let k=2;while(CE.nations.some(N=>N.id===id.replace(/ \d+$/,'')+' '+k))k++;id=id.replace(/ \d+$/,'')+' '+k;}
  const dup=id!==base,k=CE.nations.filter(N=>N.base===base).length,shift=47*k+23;
  const N={id,base,color:dup?ceHsl(ceHue(def.color||'#888888')+shift,42,56):def.color,dark:def.dark||'#3b3b33',
    hue:dup?`${def.hue||''} hue-rotate(${shift}deg)`.trim():def.hue,desc:def.desc||'가상의 나라',aggro:def.aggro!=null?def.aggro:.35,troopMul:def.troopMul||1,king:null,virt:null};
  CE.nations.push(N);return N;}
function ceImport(id,withPeople){const sc=SCENARIOS.find(s=>s.id===id);if(!sc)return;const keep=CE;
  CE={...ceBlank(),t100:1,name:keep?keep.name:'동방군웅',year:sc.year,people:withPeople||!keep?{}:keep.people};
  for(const n of scenNations(sc))ceAddNation(n,n,sc.extra&&sc.extra[n]);
  for(const d of MAP_DEF.regions){const o=sc.owners[d.id]||d.owner;if(o!=='중립'&&ceN(o))CE.owners[d.id]=o;}
  for(const [n,c] of Object.entries(sc.capitals||{}))if(CE.owners[c]===n)CE.caps[n]=c;
  CE.alliances=(sc.alliances||[]).filter(([a,b])=>ceN(a)&&ceN(b)).map(p=>p.slice());
  if(withPeople){const P=cePeople();for(const n of scenNations(sc)){const k=sc.rulers&&sc.rulers[n];if(k&&P.has(k.name)&&!CE.people[k.name]){CE.people[k.name]={n,loc:null};ceN(n).king=k.name;}
    for(const f of (sc.famous&&sc.famous[n])||[])if(P.has(f.name)&&!CE.people[f.name])CE.people[f.name]={n,loc:null};}}}
function ceLoad(){try{const o=JSON.parse(localStorage.getItem(CE_KEY)||'null');if(o&&o.v===1&&Array.isArray(o.nations)){CE={...ceBlank(),...o};if(!CE.t100){for(const d of MAP_DEF.regions)if(d.of&&!CE.owners[d.id]&&CE.owners[d.of])CE.owners[d.id]=CE.owners[d.of];CE.t100=1;}if(!CE.name||CE.name==='가상 시나리오')CE.name='동방군웅';return;}}catch(e){}
  CE=null;ceImport('s501',true);}
function ceSave(){try{localStorage.setItem(CE_KEY,JSON.stringify(CE));}catch(e){}}
function ceAutoCap(n){const ids=ceOwned(n);if(!ids.length)return null;
  const sc=id=>{const d=MAP_DEF.regions[id-1];return (d.nodeType==='왕도'?100:d.nodeType==='성곽도시'?50:0)+d.neighbors.filter(i=>CE.owners[i]===n).length*4+(((NODE_INFO[d.nodeType]||{}).pop)||0)/10000;};
  return ids.sort((a,b)=>sc(b)-sc(a))[0];}
/* 어긋난 것 바로잡기: 없는 나라의 땅·인물, 남의 땅에 있는 인물, 다른 나라로 간 왕 */
function ceNorm(){const ids=new Set(CE.nations.map(N=>N.id)),P=cePeople();
  for(const k in CE.owners)if(!ids.has(CE.owners[k]))delete CE.owners[k];
  CE.wanders=(CE.wanders||[]).filter(w=>P.has(w.lead)&&MAP_DEF.regions[w.loc-1]&&CE.people[w.lead]&&CE.people[w.lead].n===CE_W);for(const w of CE.wanders)w.fol=(w.fol||[]).filter(f=>CE.people[f]&&CE.people[f].n===CE_W&&P.has(f));
  for(const [nm,p] of Object.entries(CE.people)){if(p.n===CE_W){if(!ceWOf(nm))delete CE.people[nm];else p.loc=ceWOf(nm).loc;continue;}if(!ids.has(p.n)||!P.has(nm))delete CE.people[nm];else if(p.loc&&CE.owners[p.loc]!==p.n)p.loc=null;}
  for(const N of CE.nations)if(N.king&&(!CE.people[N.king]||CE.people[N.king].n!==N.id))N.king=null;
  for(const k in CE.caps)if(!ids.has(k)||CE.owners[CE.caps[k]]!==k)delete CE.caps[k];
  const seen=new Set();CE.alliances=CE.alliances.filter(([a,b])=>{const key=[a,b].sort().join('|');if(a===b||!ids.has(a)||!ids.has(b)||seen.has(key))return false;seen.add(key);return true;});
  if(CEU.brush&&!ids.has(CEU.brush))CEU.brush=null;if(!CEU.brush)CEU.brush=((ceLanded()[0]||CE.nations[0])||{}).id||null;
  const lead=x=>CE.wanders.some(w=>w.lead===x);if(CEU.wLead&&!lead(CEU.wLead))CEU.wLead=null;if(CEU.wPick&&!lead(CEU.wPick))CEU.wPick=null;if(CEU.pick&&!CE.people[CEU.pick])CEU.pick=null;}
function ceSc(){let sc=SCENARIOS.find(s=>s.id==='custom');if(!sc){sc={id:'custom',year:400,title:'400년 · 동방군웅',desc:'',owners:{},capitals:{},rulers:{},famous:{},alliances:[]};SCENARIOS.push(sc);}return sc;}
/* 설정 → 시나리오 (새 게임·난이도·미리보기가 그대로 쓴다) */
function ceSync(save=true){if(!CE)ceLoad();ceNorm();const sc=ceSc(),P=cePeople();
  const alive=CE.nations.filter(N=>ceOwned(N.id).length),live=new Set(alive.map(N=>N.id));
  sc.year=clampN(Math.round(CE.year==null||isNaN(CE.year)?400:+CE.year),-59,CE_YMAX);sc.title=`${yrT(sc.year)}년 · ${CE.name||'동방군웅'}`;
  const nP=Object.values(CE.people).filter(p=>live.has(p.n)).length;
  sc.desc=`동방군웅 — 시대를 가리지 않고 나라와 인물을 직접 배치한 가상 시나리오. 나라 ${alive.length}곳 · 역사 인물 ${nP}명. `+(alive.length?alive.slice(0,7).map(N=>N.id).join('·')+(alive.length>7?' 등':'')+'이(가) 땅을 나눠 가졌습니다.':'아직 땅을 가진 나라가 없습니다 — ✏ 시나리오 편집을 누르세요.');
  sc.owners={};for(const d of MAP_DEF.regions)sc.owners[d.id]=live.has(CE.owners[d.id])?CE.owners[d.id]:'중립';
  sc.capitals={};sc.rulers={'중립':{name:'변방 호족',stats:{lead:50,war:60,int:35,pol:30,cha:40}}};sc.famous={};sc.extra={};sc.res={};sc.virt={};sc.aggro={};sc.men={};sc.fund={};delete sc.diff;
  sc.alliances=CE.alliances.filter(([a,b])=>live.has(a)&&live.has(b)).map(x=>x.slice());
  for(const N of alive){const n=N.id,regs=ceOwned(n).length;sc.capitals[n]=CE.caps[n]||ceAutoCap(n);
    const kp=N.king&&P.get(N.king);sc.rulers[n]=kp?{name:kp.name,stats:{...kp.stats},sprite:kp.sprite,age:kp.age}:{name:n+' 왕',stats:{lead:60,war:58,int:58,pol:60,cha:60}};
    sc.famous[n]=cePeopleOf(n).filter(nm=>nm!==N.king).map(nm=>{const s=P.get(nm),o={...s,stats:{...s.stats}};delete o.from;delete o.year;delete o.wasKing;if(CE.people[nm].loc)o.location=CE.people[nm].loc;if(CE.people[nm].role==='gov')o.gov=true;if(CE.people[nm].role==='normal')o.noGov=true;return o;});
    if(!CE_CORE.includes(n))sc.extra[n]={color:N.color,dark:N.dark,hue:N.hue,desc:N.desc,aggro:N.aggro!=null?N.aggro:.35,troopMul:N.troopMul||1,base:N.base!==n?N.base:undefined};
    else if(N.aggro!=null&&N.aggro!==(MAJORS.includes(n)?1:.35))sc.aggro[n]=N.aggro;
    sc.res[n]=[Math.round(600+regs*90),Math.round(2500+regs*560)];
    if(N.men!=null)sc.men[n]=N.men;if(N.gold!=null||N.food!=null)sc.fund[n]={gold:N.gold,food:N.food};
    if(N.virt!=null&&N.virt!=='')sc.virt[n]=clampN(+N.virt|0,0,30);}
  const pk=nm=>{const s=P.get(nm);if(!s)return null;const o={...s,stats:{...s.stats}};delete o.from;delete o.year;delete o.wasKing;return o;};
  sc.wanders=(CE.wanders||[]).filter(w=>P.has(w.lead)).map(w=>({lead:pk(w.lead),loc:w.loc,men:clampN(+w.men||300,50,3000),fol:(w.fol||[]).map(pk).filter(Boolean)}));
  if(typeof _scenPowCache!=='undefined'&&_scenPowCache)_scenPowCache.delete(sc);
  {const k=JSON.stringify(CE);if(CEU.sig!==k){CEU.sig=k;UI._pv=null;}}// 바뀐 뒤에는 인물 고르기 명단도 새로 만든다
  if(save)ceSave();return sc;}

/* ---------- 되돌리기 ---------- */
function cePush(){CEU.hist.push(JSON.stringify(CE));if(CEU.hist.length>50)CEU.hist.shift();}
function ceUndo(){const s=CEU.hist.pop();if(!s){ceTip('더 되돌릴 것이 없습니다');return;}CE=JSON.parse(s);ceChanged();}

/* ---------- 땅 일괄 ---------- */
const ceShuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const ceDist=(a,b)=>{const A=MAP_DEF.regions[a-1],B=MAP_DEF.regions[b-1];return Math.hypot(A.x-B.x,A.y-B.y);};
/* 나라들이 도읍(없으면 서로 멀리 떨어진 곳)에서 한 칸씩 번갈아 넓혀 간다 → 이어진 비슷한 크기의 땅 */
function ceSplitLand(nations,fill=1,keep){const all=MAP_DEF.regions.map(d=>d.id);const capsWas={...CE.caps};CE.owners={...(keep||{})};const seeds={};const used=new Set(Object.keys(CE.owners).map(Number));
  for(const N of nations){const mine=ceOwned(N.id);if(mine.length){seeds[N.id]=mine.includes(capsWas[N.id])?capsWas[N.id]:mine[0];continue;}let s=capsWas[N.id];if(!s||used.has(s)){let best=null,bd=-1;for(const c of ceShuffle(all.filter(i=>!used.has(i))).slice(0,24)){const md=used.size?Math.min(...[...used].map(u=>ceDist(c,u))):Math.random();if(md>bd){bd=md;best=c;}}s=best;}
    if(!s)continue;seeds[N.id]=s;used.add(s);CE.owners[s]=N.id;}
  const goal=Math.round(all.length*fill);let count=Object.keys(CE.owners).length,grew=true;
  while(grew&&count<goal){grew=false;for(const N of ceShuffle(nations.slice())){if(count>=goal)break;
    const mine=ceOwned(N.id),opts=[];for(const id of mine)for(const nb of MAP_DEF.regions[id-1].neighbors)if(!CE.owners[nb])opts.push(nb);
    if(!opts.length)continue;const pick=opts[Math.floor(Math.random()*opts.length)];CE.owners[pick]=N.id;count++;grew=true;}}
  CE.caps={};for(const N of nations)if(seeds[N.id])CE.caps[N.id]=seeds[N.id];}
function ceFillNeutral(){let grew=true,n=0;while(grew){grew=false;const opts=[];for(const d of MAP_DEF.regions){if(CE.owners[d.id])continue;const nb=d.neighbors.map(i=>CE.owners[i]).filter(Boolean);if(nb.length)opts.push([d.id,nb[Math.floor(Math.random()*nb.length)]]);}
  for(const [id,o] of ceShuffle(opts))if(!CE.owners[id]){CE.owners[id]=o;n++;grew=true;}}return n;}
function ceAutoCaps(){for(const N of CE.nations){const c=ceAutoCap(N.id);if(c)CE.caps[N.id]=c;}}
function ceRandomAll(k,keep){const cat=ceShuffle(ceCatalog().slice());CE.nations=keep?keep.nations.slice():[];CE.caps={};CE.alliances=CE.alliances.filter(([a,b])=>ceN(a)&&ceN(b));for(const N of CE.nations)if(!keep.kings[N.id])N.king=null;
  /* 세 큰 나라는 대개 넣고, 나머지는 모든 시대에서 고른다 (가끔 같은 나라가 둘) */
  const pick=[];for(const m of MAJORS)if(Math.random()<.8)pick.push(m);for(const c of cat){if(pick.length>=k)break;if(!pick.includes(c.name))pick.push(c.name);}
  if(Math.random()<.4&&pick.length)pick[pick.length-1]=pick[Math.floor(Math.random()*(pick.length-1))]||pick[0];
  for(const b of pick.slice(0,Math.max(0,k-CE.nations.length)))ceAddNation(b);
  ceSplitLand(CE.nations,.85,keep&&keep.owners);ceAutoCaps();for(const k2 in CE.people)delete CE.people[k2];if(keep)ceKeepApply(keep);ceRandomPeople(Math.max(3,Math.round(cePeople().size/CE.nations.length*.6)));ceAutoKings();}

/* ---------- 방랑군: 땅 없이 떠도는 무리 (우두머리 + 따르는 이 + 병사) ----------
   CE.wanders=[{lead,loc,men,fol:[]}], 무리 사람은 CE.people[이름].n='@방랑' */
const CE_W='@방랑';
const ceWOf=nm=>(CE.wanders||[]).find(w=>w.lead===nm||(w.fol||[]).includes(nm));
function ceWOut(nm){const w=ceWOf(nm);if(!w)return;if(w.lead===nm){for(const f of w.fol||[])delete CE.people[f];CE.wanders=CE.wanders.filter(x=>x!==w);if(CEU.wLead===nm)CEU.wLead=null;}else w.fol=w.fol.filter(x=>x!==nm);delete CE.people[nm];}
function ceWNew(nm,loc){const was=CE.people[nm];if(was&&was.n!==CE_W){const WN=ceN(was.n);if(WN&&WN.king===nm)WN.king=null;}ceWOut(nm);CE.wanders=CE.wanders||[];
  CE.wanders.push({lead:nm,loc,men:300,fol:[]});CE.people[nm]={n:CE_W,loc,m:1};return CE.wanders[CE.wanders.length-1];}
function ceWJoin(nm,lead){const w=(CE.wanders||[]).find(x=>x.lead===lead);if(!w||nm===lead)return false;const was=CE.people[nm];if(was&&was.n!==CE_W){const WN=ceN(was.n);if(WN&&WN.king===nm)WN.king=null;}ceWOut(nm);w.fol=w.fol||[];w.fol.push(nm);CE.people[nm]={n:CE_W,loc:w.loc,m:1};return true;}
function ceWanderHTML(){const P=cePeople(),W=CE.wanders||[];
  return `<div class="ce-pg ce-wg" data-drop-w="1"><div class="ce-pgh"><span class="ce-sw" style="background:#d8c08a"></span><b>🏕 방랑군</b> <small>무리 ${W.length}개 · 땅 없이 떠돌며 의병을 모으다 빈 땅이나 민심 나쁜 고을에서 들고일어납니다</small></div>
    ${W.map(w=>`<div class="ce-pr ce-wl${CEU.wLead===w.lead?' on':''}"><b>${esc(w.lead)}</b> <span class="tag gold">우두머리</span><small class="muted">${esc(MAP_DEF.regions[w.loc-1].displayName)}${CE.owners[w.loc]?'':' (빈 땅)'}</small>
      <span class="ce-pbtn"><input type="number" class="ce-wmen" data-wmen="${esc(w.lead)}" value="${w.men}" min="50" max="3000" step="50" title="처음 병사 수">명<button class="small${CEU.wLead===w.lead?' primary':''}" data-wfol="${esc(w.lead)}" title="따르는 이 넣기: 누른 뒤 왼쪽 인물을 누르세요">＋</button><button class="small" data-wpick="${esc(w.lead)}" title="지도에서 무리가 있을 땅 고르기">📍</button><button class="small" data-wout="${esc(w.lead)}" title="무리 없애기">✕</button></span></div>
      ${(w.fol||[]).map(f=>`<div class="ce-pr ce-wf"><span>└ <b>${esc(f)}</b> <small class="muted">${esc((P.get(f)||{}).role||'')}</small></span><span class="ce-pbtn"><button class="small" data-wfout="${esc(f)}" title="빼서 모음으로">✕</button></span></div>`).join('')}`).join('')||'<div class="small muted ce-empty">지도에서 땅을 고르고 「놓을 때 자리: 방랑군」으로 인물을 누르거나, 여기로 끌어다 놓으세요. 빈 땅에도 놓을 수 있습니다.</div>'}
    ${CEU.wLead?`<div class="small ce-wtip">＋ <b>${esc(CEU.wLead)}</b>의 무리에 넣을 사람을 왼쪽에서 누르세요 <button class="tiny" data-wfol="${esc(CEU.wLead)}">그만</button></div>`:''}</div>`;}

/* ---------- 직접 정한 것 남기기 ---------- */
function ceKeepSnap(){const L=CE.lockL||{},C=CE.lockC||{};const owners={},caps={},people={},kings={};
  for(const id in L)if(CE.owners[id])owners[id]=CE.owners[id];
  for(const n in C){const c=CE.caps[n];if(c&&CE.owners[c]===n){owners[c]=n;caps[n]=c;}}
  for(const [nm,p] of Object.entries(CE.people))if(p.m)people[nm]={...p};
  for(const N of CE.nations)if(N.kingM&&N.king&&people[N.king])kings[N.id]=N.king;
  const ids=new Set([...Object.values(owners),...Object.values(people).map(p=>p.n),...CE.nations.filter(N=>N.m||N.fundM).map(N=>N.id)]);
  return {owners,caps,people,kings,wanders:JSON.parse(JSON.stringify(CE.wanders||[])),nations:CE.nations.filter(N=>ids.has(N.id))};}
const ceKeepCount=()=>{const k=ceKeepSnap();return {land:Object.keys(k.owners).length,cap:Object.keys(k.caps).length,ppl:Object.keys(k.people).length,nat:k.nations.length};};
// 남긴 것을 판 위에 다시 얹는다 (나라가 없어졌으면 그 나라째 되살림)
function ceKeepApply(k){for(const N of k.nations){const X=ceN(N.id);if(!X)CE.nations.push(N);else if(X!==N&&N.fundM){X.fundM=1;for(const f of ['men','gold','food'])X[f]=N[f];}}
  for(const id in k.owners)if(ceN(k.owners[id]))CE.owners[id]=k.owners[id];
  for(const n in k.caps)if(CE.owners[k.caps[n]]===n)CE.caps[n]=k.caps[n];
  CE.wanders=(k.wanders||[]).map(w=>({...w,fol:(w.fol||[]).slice()}));
  for(const [nm,p] of Object.entries(k.people))if(p.n===CE_W)CE.people[nm]={...p};else if(ceN(p.n)){for(const N of CE.nations)if(N.king===nm&&N.id!==p.n)N.king=null;CE.people[nm]={...p};if(p.loc&&CE.owners[p.loc]!==p.n)CE.people[nm].loc=null;}
  for(const n in k.kings){const N=ceN(n);if(N&&CE.people[k.kings[n]]&&CE.people[k.kings[n]].n===n){N.king=k.kings[n];N.kingM=1;}}
  CE.lockL={};for(const id in k.owners)if(CE.owners[id]===k.owners[id])CE.lockL[id]=1;CE.lockC={};for(const n in k.caps)if(CE.caps[n]===k.caps[n])CE.lockC[n]=1;}
/* ---------- 땅마다 나라 하나 (군웅할거) ---------- */
function ceBaseFor(id){const cat=new Set(ceCatalog().map(c=>c.name));const scs=SCENARIOS.filter(s=>s.id!=='custom').slice().sort((a,b)=>Math.abs(a.year-(CE.year==null?400:+CE.year))-Math.abs(b.year-(CE.year==null?400:+CE.year)));
  for(const sc of scs){const o=sc.owners&&sc.owners[id];if(o&&o!=='중립'&&cat.has(o)){const e=sc.extra&&sc.extra[o];return o;}}
  const d=MAP_DEF.regions[id-1];if(d.owner&&cat.has(d.owner))return d.owner;return '신라';}
function ceEachRegion(k){CE.nations=CE.nations.filter(N=>k&&k.nations.includes(N));CE.owners={};CE.caps={};CE.alliances=CE.alliances.filter(([a,b])=>ceN(a)&&ceN(b));
  if(k)for(const id in k.owners)CE.owners[id]=k.owners[id];
  for(const d of MAP_DEF.regions){if(CE.owners[d.id])continue;const N=ceAddNation(ceBaseFor(d.id),d.displayName.replace(/\s+/g,''));CE.owners[d.id]=N.id;CE.caps[N.id]=d.id;}
  for(const N of CE.nations)if(!CE.caps[N.id]){const c=ceAutoCap(N.id);if(c)CE.caps[N.id]=c;}
  for(const nm in CE.people)if(!(k&&k.people[nm]))delete CE.people[nm];for(const N of CE.nations)if(!(k&&k.kings[N.id]))N.king=null;
  if(k)ceKeepApply(k);ceHistoryPeople();ceRandomPeople();ceAutoKings();return CE.nations.length;}

/* ---------- 인재 일괄 ---------- */
const ceLanded=()=>CE.nations.filter(N=>ceOwned(N.id).length);
const cePool=()=>[...cePeople().values()].filter(p=>!CE.people[p.name]);
// 시나리오가 없는 먼 뒷날에는 가장 늦은 시나리오 해의 인물을 쓴다
const ceEraY=()=>Math.min(+CE.year||0,Math.max(...SCENARIOS.filter(s=>s.id!=='custom').map(s=>s.year)));
const ceEraOK=p=>!CEU.era||Math.abs((p.year||0)-ceEraY())<=60;
function cePlace(name,n,loc){CE.people[name]={n,loc:loc||null};}
// 나라별 인물 수는 한 번만 센다 (나라 75곳일 때 몇 초씩 멈추던 것)
function ceCounts(){const m={};for(const p of Object.values(CE.people))m[p.n]=(m[p.n]||0)+1;return m;}
function ceHistoryPeople(){let c=0;const L=ceLanded(),m=ceCounts();for(const p of cePool().filter(ceEraOK)){let t=null;for(const N of L)if((N.base===p.from||N.id===p.from)&&(!t||(m[N.id]||0)<(m[t.id]||0)))t=N;if(!t)continue;
  cePlace(p.name,t.id);m[t.id]=(m[t.id]||0)+1;c++;}return c;}
function ceRandomPeople(per){const L=ceLanded();if(!L.length)return 0;let c=0;const pool=ceShuffle(cePool().filter(ceEraOK));
  const m=ceCounts();ceShuffle(L);for(const p of pool){let t=null;for(const N of L)if((per==null||(m[N.id]||0)<per)&&(!t||(m[N.id]||0)<(m[t.id]||0)))t=N;if(!t)break;cePlace(p.name,t.id);m[t.id]=(m[t.id]||0)+1;c++;}return c;}
/* 나라마다 n명이 되도록: 같은 문화(바탕 나라) 인물부터, 모자라면 아무나 */
function ceFillEach(n){let c=0;for(const N of ceLanded()){let have=cePeopleOf(N.id).length;if(have>=n)continue;
  const pool=cePool().filter(ceEraOK),same=ceShuffle(pool.filter(p=>p.from===N.base)),other=ceShuffle(pool.filter(p=>p.from!==N.base));
  for(const p of same.concat(other)){if(have>=n)break;if(CE.people[p.name])continue;cePlace(p.name,N.id);have++;c++;}}return c;}
function ceAutoKings(){const P=cePeople();let c=0;for(const N of ceLanded()){if(N.king)continue;const ps=cePeopleOf(N.id).map(nm=>P.get(nm));if(!ps.length)continue;
  const sc=p=>(p.wasKing?60:0)-Math.abs((p.year||0)-(+CE.year||0))/20+(p.stats.cha||0)+(p.stats.lead||0)+(p.stats.pol||0)*.5;ps.sort((a,b)=>sc(b)-sc(a));N.king=ps[0].name;c++;}return c;}
function ceScatter(){for(const [nm,p] of Object.entries(CE.people)){if(CEU.keep&&p.m)continue;const own=ceOwned(p.n);if(!own.length)continue;p.loc=Math.random()<.35?null:own[Math.floor(Math.random()*own.length)];}}

/* ---------- 편집 창 ---------- */
function ceTip(t){const e=$('ce-tip');if(e)e.innerHTML=t;}
function ceOpen(){if(!CE)ceLoad();ceSync(false);let w=$('ce');
  if(!w){w=document.createElement('div');w.id='ce';w.className='ce';document.body.appendChild(w);
    w.innerHTML=`<div class="ce-box"><div class="ce-top"><b class="ce-title">✏ 동방군웅 편집</b>
      <label>이름 <input id="ce-name" maxlength="20"></label><label>연도 <input id="ce-year" type="number" min="-60" max="${CE_YMAX}" step="1" title="기원전 60년부터 ${CE_YMAX}년까지. 기원전은 빼기로 적습니다 (예: −37 = 기원전 37년)"> <small id="ce-yl"></small></label>
      <span id="ce-sum" class="ce-sum"></span><span class="ce-sp"></span>
      <button id="ce-undo" title="Ctrl+Z">↶ 되돌리기</button><button id="ce-done" class="primary">✔ 편집 끝</button></div>
      <div class="ce-main"><div class="ce-left"><div class="ce-tools" id="ce-tools"></div><div class="ce-mapwrap"><canvas id="ce-map"></canvas></div><div class="ce-tip" id="ce-tip"></div></div>
      <div class="ce-right"><div class="ce-tabs" id="ce-tabs"></div><div class="ce-pane" id="ce-pane"></div></div></div></div>`;
    $('ce-undo').onclick=ceUndo;$('ce-done').onclick=ceClose;
    $('ce-name').onchange=e=>{cePush();CE.name=e.target.value.trim()||'동방군웅';ceChanged();};
    $('ce-year').onchange=e=>{cePush();CE.year=clampN(yrIn(e.target.value||400),-59,CE_YMAX);ceChanged();};
    const up=()=>{clearTimeout(CEU.downT);CEU.down=false;if(CEU.late)setTimeout(()=>{if(CEU.late)ceRender();},0);};
    $('ce-pane').addEventListener('pointerdown',e=>{if(!e.target.closest('button,.ce-nrow,.ce-pc,.ce-pgh'))return;CEU.down=true;clearTimeout(CEU.downT);CEU.downT=setTimeout(up,900);},true);
    for(const ev of ['pointerup','pointercancel','dragstart'])document.addEventListener(ev,up,true);
    ceBindMap();
    document.addEventListener('keydown',ceKey,true);}
  w.hidden=false;CEU.hist=[];if(!CEU.brush){const L=ceLanded();CEU.brush=(L[0]||CE.nations[0]||{}).id||null;}
  ceChanged(false);ceTip('<b>나라</b>를 고르면 붓이 됩니다 → 지도를 누르거나 <b>끌어서</b> 땅을 칠하세요. 오른쪽 단추로 누르면 빈 땅(중립)이 됩니다. <b>⚡ 한 번에 배치</b>로 빠르게 채울 수도 있습니다.');}
function ceClose(){const L=ceLanded();if(!L.length){ceTip('<span style="color:#ff9a8a">⚠ 땅을 가진 나라가 하나도 없습니다. 나라를 넣고 땅을 칠하거나 「⚡ 한 번에 배치」를 쓰세요.</span>');toast('땅을 가진 나라가 없습니다 — 땅을 칠하거나 「⚡ 한 번에 배치」를 쓰세요',3200);return;}
  CEU.pick=CEU.wPick=CEU.wLead=null;CEU.down=false;ceSync();$('ce').hidden=true;if(!L.some(N=>N.id===UI.opt.nation))UI.opt.nation=(L.find(N=>MAJORS.includes(N.id))||L[0]).id;UI.opt.playAs=null;titleRefresh();}
function ceKey(e){const w=$('ce');if(!w||w.hidden)return;const typing=/INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!typing){e.preventDefault();e.stopPropagation();ceUndo();return;}
  if(e.key==='Escape'){e.stopPropagation();if(CEU.pick){CEU.pick=null;ceRender();ceTip('놓기를 그만두었습니다');}else if(CEU.addOpen){CEU.addOpen=false;ceRender();}return;}
  if(typing)return;
  const k={b:'paint',f:'fill',c:'cap',e:'erase'}[e.key.toLowerCase()];if(k){CEU.tool=k;ceRender();e.stopPropagation();return;}
  if(/^[1-9]$/.test(e.key)){const N=CE.nations[+e.key-1];if(N){CEU.brush=N.id;ceRender();e.stopPropagation();}}}
/* 바뀔 때마다: 시나리오 맞추고 지도·판 다시 그림 */
function ceChanged(save=true){ceSync(save);ceDraw();ceRender();}
function ceSummary(){const L=ceLanded(),land=Object.keys(CE.owners).length,np=Object.keys(CE.people).length;
  return `<span class="ce-big"><small>나라</small><b>${L.length}</b>${CE.nations.length>L.length?`<small class="muted">+땅 없음 ${CE.nations.length-L.length}</small>`:''}</span><span class="ce-big"><small>고을</small><b>${land}</b><small>/${MAP_DEF.regions.length}곳</small></span><span class="ce-big"><small>역사 인물</small><b>${np}</b><small>/${cePeople().size}명</small></span>`;}

/* 지도 */
function ceMarks(){const m={},sc=ceSc();for(const p of Object.values(CE.people)){const id=p.loc||sc.capitals[p.n];if(id)m[id]=(m[id]||0)+1;}return m;}
function ceDraw(){const cv=$('ce-map');if(!cv)return;const sc=ceSc();const keep=UI.opt.nation;UI.opt.nation=CEU.brush;
  try{drawScenMap(sc,cv,CEU.hover||null,'',{marks:ceMarks()});}finally{UI.opt.nation=keep;}
  // 방랑군 천막
  if(cv._box&&(CE.wanders||[]).length){const B0=cv._box,k=cv.width/B0.sw,g=cv.getContext('2d');g.save();g.font='bold 12px "Malgun Gothic",sans-serif';g.textAlign='center';
    for(const w of CE.wanders){const d0=MAP_DEF.regions[w.loc-1];if(!d0)continue;const x=(d0.x-B0.sx)*k+12,y=(d0.y-B0.sy)*k-12;g.fillStyle='rgba(90,40,10,.9)';g.beginPath();g.arc(x,y,10,0,Math.PI*2);g.fill();g.strokeStyle='#ffb35a';g.lineWidth=1.5;g.stroke();g.fillStyle='#fff';g.fillText('⛺',x,y+4);g.lineWidth=3;g.strokeStyle='#000c';g.strokeText(w.lead,x,y-14);g.fillStyle='#ffd88a';g.fillText(w.lead,x,y-14);}g.restore();}
  // 인재 탭의 「놓을 땅」 표시
  if(CEU.tab==='people'&&CEU.dest&&cv._box){const B0=cv._box,k=cv.width/B0.sw,d0=MAP_DEF.regions[CEU.dest-1],x=(d0.x-B0.sx)*k,y=(d0.y-B0.sy)*k,g=cv.getContext('2d');
    g.save();g.lineWidth=3;g.strokeStyle='#7fffb0';g.shadowColor='#000';g.shadowBlur=6;g.beginPath();g.arc(x,y,13,0,Math.PI*2);g.stroke();g.font='bold 13px "Malgun Gothic",sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#000d';g.strokeText('📍 '+d0.displayName,x,y+27);g.fillStyle='#b9ffd0';g.fillText('📍 '+d0.displayName,x,y+27);g.restore();}}
function ceAt(e){const cv=$('ce-map'),B0=cv._box;if(!B0)return 0;const r=cv.getBoundingClientRect();return regionAtMask(B0.sx+(e.clientX-r.left)/r.width*B0.sw,B0.sy+(e.clientY-r.top)/r.height*B0.sh);}
function ceRegionTip(id){if(!id)return '';const d=MAP_DEF.regions[id-1],o=CE.owners[id],sc=ceSc(),ps=Object.entries(CE.people).filter(([k,p])=>(p.loc||sc.capitals[p.n])===id).map(([k])=>k);
  return `<b>${esc(d.displayName)}</b> · ${o?`<span style="color:${ceN(o).color}">${esc(o)}</span>`:'빈 땅(중립)'}${o&&sc.capitals[o]===id?' · 🏯 도읍':''} · ${d.terrain}·${d.nodeType}${ps.length?` · 👥 ${ps.map(esc).join(', ')}`:''}`;}
// 지도에서 직접 칠한 땅은 「직접 정한 것」으로 표시해 둔다 (한 번에 배치에서 남길 수 있게)
function ceSetOwner(id,n){if(!id)return false;CE.lockL=CE.lockL||{};if(n)CE.lockL[id]=1;else delete CE.lockL[id];if((CE.owners[id]||null)===(n||null))return false;if(n)CE.owners[id]=n;else delete CE.owners[id];return true;}
function ceFlood(id,n){const from=CE.owners[id]||null;if(from===(n||null))return 0;const seen=new Set([id]),q=[id];let c=0;
  while(q.length){const x=q.shift();ceSetOwner(x,n);c++;for(const y of MAP_DEF.regions[x-1].neighbors)if(!seen.has(y)&&(CE.owners[y]||null)===from){seen.add(y);q.push(y);}}return c;}
// 인물의 자리: 왕 · 태수 · 일반 · 자동(자리가 비면 게임이 알아서 태수로)
const CE_ROLES=[['auto','자동'],['normal','일반'],['gov','태수'],['king','왕']];
const ceLocOf=nm=>{const p=CE.people[nm];return p?(p.loc||ceSc().capitals[p.n]||null):null;};
const ceRoleOf=nm=>{const p=CE.people[nm];if(!p)return 'auto';const N=ceN(p.n);return N&&N.king===nm?'king':(p.role||'auto');};
function ceSetRole(nm,role){const p=CE.people[nm];if(!p)return;const N=ceN(p.n);if(!N)return;p.m=1;
  if(N.king===nm&&role!=='king')N.king=null;
  if(role==='king'){N.king=nm;N.kingM=1;delete p.role;return;}
  if(role==='gov'){const L=ceLocOf(nm);for(const [k,q] of Object.entries(CE.people))if(k!==nm&&q.role==='gov'&&ceLocOf(k)===L)delete q.role;p.role='gov';return;}// 한 고을에 태수는 한 명
  if(role==='normal')p.role='normal';else delete p.role;}
const ceRoleSel=(nm,cls='')=>`<select class="ce-role ${cls}" data-role="${esc(nm)}" title="게임을 시작할 때의 자리">${CE_ROLES.map(([k,t])=>`<option value="${k}"${ceRoleOf(nm)===k?' selected':''}>${t}</option>`).join('')}</select>`;
function cePlaceAt(name,id){const o=CE.owners[id];if(!o){ceTip('<span style="color:#ff9a8a">빈 땅(중립)에는 인물을 놓을 수 없습니다 — 나라 땅을 고르세요</span>');return false;}
  cePush();const was=CE.people[name];if(was&&was.n!==o){const WN=ceN(was.n);if(WN&&WN.king===name)WN.king=null;}if(was&&was.n===CE_W)ceWOut(name);const role=was&&was.n===o?was.role:null;CE.people[name]={n:o,loc:id,m:1};if(CEU.placeRole&&!['auto','wander'].includes(CEU.placeRole))ceSetRole(name,CEU.placeRole);else if(role)ceSetRole(name,role);CEU.pick=null;ceChanged();ceTip(`<b>${esc(name)}</b> → ${esc(o)}의 ${esc(MAP_DEF.regions[id-1].displayName)}${was&&was.n!==o?` (${was.n===CE_W?'방랑군':esc(was.n)}에서 옮김)`:''}`);return true;}
function ceBindMap(){const cv=$('ce-map');
  cv.oncontextmenu=e=>e.preventDefault();
  cv.onpointerdown=e=>{const id=ceAt(e);if(!id)return;cv.setPointerCapture(e.pointerId);
    if(CEU.pick){cePlaceAt(CEU.pick,id);return;}
    // 인재 탭에서는 지도를 누르면 칠하지 않고 「놓을 땅」을 고른다 (다시 누르면 풀기)
    if(CEU.wPick){const w=(CE.wanders||[]).find(x=>x.lead===CEU.wPick);CEU.wPick=null;if(w){cePush();w.loc=id;ceChanged();ceTip(`🏕 <b>${esc(w.lead)}</b>의 무리 → ${esc(MAP_DEF.regions[id-1].displayName)}`);}return;}
    if(CEU.tab==='people'&&e.button===0){if(!CE.owners[id]&&CEU.placeRole!=='wander'){ceTip('<span style="color:#ff9a8a">빈 땅(중립)에는 방랑군만 놓을 수 있습니다 — 「놓을 때 자리: 🏕 방랑군」을 고르거나 나라 땅을 고르세요</span>');return;}CEU.dest=CEU.dest===id?null:id;ceDraw();ceRender();ceTip(CEU.dest?`📍 놓을 땅: <b>${esc(MAP_DEF.regions[id-1].displayName)}</b> (${esc(CE.owners[id]||'빈 땅')}) — 왼쪽 인물을 누르면 여기에 놓입니다`:'놓을 땅을 풀었습니다');return;}
    const erase=e.button===2||CEU.tool==='erase';
    if(CEU.tool==='cap'&&!erase){const o=CE.owners[id];if(!o){ceTip('빈 땅은 도읍이 될 수 없습니다');return;}cePush();CE.caps[o]=id;(CE.lockC=CE.lockC||{})[o]=1;(CE.lockL=CE.lockL||{})[id]=1;ceChanged();ceTip(`🏯 ${esc(o)}의 도읍 → <b>${esc(MAP_DEF.regions[id-1].displayName)}</b>`);return;}
    const n=erase?null:CEU.brush;if(!erase&&!n){ceTip('<span style="color:#ff9a8a">먼저 오른쪽 「🏳 나라」에서 칠할 나라를 고르세요</span>');return;}
    cePush();
    if(CEU.tool==='fill'){const c=ceFlood(id,n);if(!c)CEU.hist.pop();ceChanged();ceTip(c?`🪣 이어진 땅 ${c}곳을 ${n?esc(n):'빈 땅'}(으)로`:'바뀐 곳이 없습니다');return;}
    CEU.painting={n,changed:ceSetOwner(id,n)};CEU.last=id;ceSync(false);ceDraw();};
  cv.onpointermove=e=>{const id=ceAt(e);
    if(CEU.painting&&id&&id!==CEU.last){CEU.last=id;if(ceSetOwner(id,CEU.painting.n)){CEU.painting.changed=true;ceSync(false);}}
    if(id!==CEU.hover){CEU.hover=id;ceDraw();if(!CEU.painting)ceTip(ceRegionTip(id)||(CEU.pick?`📍 <b>${esc(CEU.pick)}</b>을(를) 놓을 고을을 누르세요 (Esc 취소)`:''));}
    cv.style.cursor=CEU.pick?'copy':CEU.tool==='cap'?'pointer':'crosshair';};
  const end=()=>{if(CEU.painting){const ch=CEU.painting.changed;CEU.painting=null;if(ch)ceChanged();else CEU.hist.pop();}};
  cv.onpointerup=end;cv.onpointercancel=end;cv.onpointerleave=()=>{if(!CEU.painting&&CEU.hover){CEU.hover=0;ceDraw();}};
  cv.ondragover=e=>{e.preventDefault();const id=ceAt(e);if(id!==CEU.hover){CEU.hover=id;ceDraw();ceTip(id?'여기에 놓기: '+ceRegionTip(id):'');}};
  cv.ondrop=e=>{e.preventDefault();const nm=e.dataTransfer.getData('text/plain'),id=ceAt(e);if(!nm||!id||!cePeople().has(nm))return;
    if(CEU.placeRole==='wander'&&!CE.people[nm]){cePush();ceWNew(nm,id);ceChanged();ceTip(`🏕 <b>${esc(surFull(nm,'custom'))}</b>이(가) ${esc(MAP_DEF.regions[id-1].displayName)}에서 무리를 이끕니다`);return;}cePlaceAt(nm,id);};}

/* 오른쪽 판 */
const ceStatsMini=p=>['lead','war','int','pol','cha'].map(s=>`${STAT_NAMES[s].slice(0,1)}${p.stats[s]||0}`).join(' ');
function ceRender(){if(!$('ce')||$('ce').hidden)return;if(CEU.down){CEU.late=true;return;}CEU.late=false;
  $('ce-name').value=CE.name;$('ce-year').value=yrOut(CE.year);{const q=$('ce-yl');if(q)q.textContent=CE.year<=0?yrBC(CE.year)+'년':'';}$('ce-sum').innerHTML=ceSummary();$('ce-undo').disabled=!CEU.hist.length;
  const B=CEU.brush&&ceN(CEU.brush);
  const tools=[['paint','🖌','땅 칠하기','B — 누르거나 끌어서 칠함'],['fill','🪣','이어진 땅 채우기','F — 같은 주인끼리 이어진 땅을 한 번에'],['cap','🏯','도읍 정하기','C — 누른 고을을 그 나라의 도읍으로'],['erase','🧹','빈 땅으로','E — 중립으로 (오른쪽 단추도 같음)']];
  $('ce-tools').innerHTML=tools.map(([k,ic,nm,t])=>`<button class="small${CEU.tool===k?' on':''}" data-tool="${k}" title="${t}">${ic} ${nm}</button>`).join('')+
    `<span class="ce-brush">붓: ${B?`<i style="background:${B.color}"></i><b>${esc(B.id)}</b>`:'<span class="muted">나라를 고르세요</span>'}</span>`+(CEU.pick?`<span class="ce-picking">📍 ${esc(CEU.pick)} 놓을 곳을 누르세요 <button class="small" id="ce-pick-x">취소</button></span>`:'');
  $('ce-tools').querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{CEU.tool=b.dataset.tool;ceRender();});
  const px=$('ce-pick-x');if(px)px.onclick=()=>{CEU.pick=null;ceRender();};
  $('ce-tabs').innerHTML=[['nation','🏳 나라'],['people','👥 인재'],['bulk','⚡ 한 번에 배치']].map(([k,t])=>`<button class="${CEU.tab===k?'on':''}" data-tab="${k}">${t}</button>`).join('');
  $('ce-tabs').querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{CEU.tab=b.dataset.tab;CEU.addOpen=false;ceRender();ceDraw();});
  const pane=$('ce-pane'),keep=[...pane.querySelectorAll('[data-scroll]')].map(e=>[e.dataset.scroll,e.scrollTop]);
  pane.innerHTML=CEU.tab==='nation'?(CEU.addOpen?ceAddHTML():ceNationHTML()):CEU.tab==='people'?cePeopleHTML():ceBulkHTML();
  for(const [k,t] of keep){const e=pane.querySelector(`[data-scroll="${k}"]`);if(e)e.scrollTop=t;}
  (CEU.tab==='nation'?(CEU.addOpen?ceBindAdd:ceBindNation):CEU.tab==='people'?ceBindPeople:ceBindBulk)(pane);}

// 나라 칸 아래: 그 나라에 나올 인재 명단 (왕 · 역사 인물 · 가상 인재 수)
function ceRosterHTML(B){const P=cePeople(),sc=ceSc(),regs=ceOwned(B.id).length,ps=cePeopleOf(B.id).map(nm=>P.get(nm)).filter(Boolean).sort((a,b)=>ceStatSum(b)-ceStatSum(a)),v=ceVirtN(B,regs);
  const loc=nm=>{const id=CE.people[nm]&&CE.people[nm].loc||sc.capitals[B.id];return id?esc(MAP_DEF.regions[id-1].displayName):'—';};
  const row=p=>`<div class="ce-rr"><b>${esc(surFull(p.name,'custom'))}</b> <span class="tag">${p.role}</span><small class="muted">${loc(p.name)}</small>${ceRoleSel(p.name,'mini')}<small class="ce-st">${ceStatsMini(p)}</small></div>`;
  const total=ceTotal(B);
  return `<div class="ce-det ce-roster"><div class="ce-det-h">👥 <b>${esc(B.id)}</b> 인재 <b class="ce-rn">${total}</b>명</div>
    ${regs?'':'<p class="small muted">땅이 없어 게임에 나오지 않습니다.</p>'}
    <div class="ce-rlist" data-scroll="roster">${B.king?'':`<div class="ce-rr"><b>가상 왕</b> <span class="tag gold">왕</span><small class="muted">${esc(B.id)} 왕 · 도읍</small></div>`}${ps.map(row).join('')}
      ${v?`<div class="ce-rr virt"><b>가상 인재 ${v}명</b><small class="muted">게임을 시작할 때 ${esc(B.base)} 이름으로 새로 생깁니다</small></div>`:''}
      ${!ps.length&&!v&&B.king?'':''}</div>
    ${ps.length?'':'<p class="small muted">역사 인물이 없습니다 — 「👥 인재」 탭에서 놓으세요.</p>'}</div>`;}
// 게임을 시작할 때의 인재 수 (왕이 역사 인물이면 따로 세지 않는다)
function ceTotal(N){const regs=ceOwned(N.id).length,np=cePeopleOf(N.id).length;if(!regs)return np;return (N.king&&cePeopleOf(N.id).includes(N.king)?0:1)+np+ceVirtN(N,regs);}
// 게임을 시작하면 생길 가상 인재 수 (비워 두면 땅에 맞춰)
const ceVirtN=(N,regs)=>regs?(N.virt!=null&&N.virt!==''?+N.virt:(typeof baseOfficerCount==='function'?baseOfficerCount(N.base||N.id,regs,cePeopleOf(N.id).filter(x=>x!==N.king).length):0)):0;
/* ---------- 병력과 재정 ---------- */
const CE_FUND={men:['병력',300000,'명'],gold:['금전',999990,''],food:['식량',9999990,'']};
const ceFundVal=(k,v)=>{v=String(v).replace(/[^0-9.]/g,'');return v===''?null:clampN(Math.round(+v/10)*10,0,CE_FUND[k][1]);};
// 실제 게임을 한 번 만들어 보고 나라마다 시작할 때의 병력·금전·식량과 달마다의 살림을 센다
let _cePrev=null;
function cePreview(){const key=JSON.stringify([CE.year,CE.nations,CE.owners,CE.caps,CE.people]);if(_cePrev&&_cePrev.key===key)return _cePrev;
  const L=ceLanded(),keep=G,m={};if(L.length)try{ceSync(false);newGame({scenario:'custom',nation:L[0].id,difficulty:'normal',role:'king',seed:UI.opt.seed||20240,playAs:null,kingName:'',myName:''});
    for(const N of L){const g=G.nations[N.id];if(!g||!g.alive)continue;m[N.id]={men:regionsOf(N.id).reduce((a,r)=>a+troopsSum(r.troops),0),gold:g.gold,food:g.food,b:budgetOf(N.id)};}}
  catch(e){console.warn(e);}finally{G=keep;}
  return _cePrev={key,m};}
function ceFundHTML(B){const v=cePreview().m[B.id];if(!v)return '<label>병력·재정</label><div class="small muted">땅을 칠하면 정할 수 있습니다</div>';
  const inp=k=>`<label class="ce-fd">${CE_FUND[k][0]} <input type="number" data-fund="${k}" min="0" max="${CE_FUND[k][1]}" step="100" value="${B[k]??''}" placeholder="${v[k]}"></label>`;
  const b=v.b,sg=x=>`<b class="${x<0?'red':'green'}">${x<0?'−':'+'}${fmt(Math.abs(Math.round(x)))}</b>`,mon=(have,net)=>net>=0?'':` <span class="${have/-net<6?'red':'muted'}">(약 ${Math.floor(have/-net)}달 버팀)</span>`;
  const tip=(i,o)=>esc(i.map(x=>x[0]+' +'+fmt(Math.round(x[1]))).concat(o.map(x=>x[0]+' −'+fmt(Math.round(x[1])))).join('\n'));
  return `<label>병력·재정</label><div class="ce-fund"><div class="ce-fds">${inp('men')}${inp('gold')}${inp('food')}</div>
    <div class="small" title="보통 난이도로 시작한 첫 달의 살림">매달 <span title="${tip(b.inG,b.outG)}">금전 ${sg(b.netG)}${mon(v.gold,b.netG)}</span> · <span title="${tip(b.inF,b.outF)}">식량 ${sg(b.netF)}${mon(v.food,b.netF)}</span></div>
    <div class="small muted">비우면 자동(흐린 숫자)입니다. 식량은 가을걷이 전에는 줄어드는 것이 보통입니다. ${B.fundM?'<button class="tiny" id="ce-fund-x">자동으로</button>':''}</div></div>`;}
/* 게임을 시작할 때: 처음 인재는 관리비에서 빼고, 정한 재정을 넣고, 비워 두었으면 첫해를 버틸 만큼 채운다 */
function ceStartFunds(){const sc=ceSc();for(const n in G.nations){const N=G.nations[n],L=regionsOf(n);if(n==='중립'||!N.alive||N.wander||!L.length)continue;const k=officersOf(n).length;N.seat0=k;
    const b=budgetOf(n),F=(sc.fund||{})[n]||{},cap=capOf(n)||L[0],sum=q=>L.reduce((a,r)=>a+(r[q]||0),0);
    if(F.gold==null){if(b.netG<0)cap.gold=(cap.gold||0)-b.netG*12;}
    else{const t=sum('gold');for(const r of L)r.gold=t>0?r.gold*F.gold/t:0;if(!(t>0))cap.gold=F.gold;}
    if(F.food==null){if(k>L.length*CT_PER)cap.food=(cap.food||0)+b.outF.slice(2).reduce((a,x)=>a+x[1],0)*9;}
    else{const t=sum('food');for(const r of L)r.food=t>0?r.food*F.food/t:F.food/L.length;}}}
function ceNationHTML(){const sc=ceSc(),B=CEU.brush&&ceN(CEU.brush);
  const rows=CE.nations.map((N,i)=>{const regs=ceOwned(N.id).length,np=cePeopleOf(N.id).length,cap=sc.capitals[N.id];
    return `<div class="ce-nrow${CEU.brush===N.id?' on':''}" data-n="${esc(N.id)}" title="누르면 붓으로 고름 (숫자키 ${i<9?i+1:''})"><span class="ce-sw" style="background:${N.color}"></span>
      <div class="ce-nm"><b>${esc(N.id)}</b>${N.base!==N.id?` <small class="muted">${esc(N.base)} 문화</small>`:''}<small>${regs?'':'<em>땅 없음 — 게임에 안 나옴</em>'}${N.king?`👑 ${esc(N.king)}`:''}${cap?` · 🏯 ${esc(MAP_DEF.regions[cap-1].displayName)}`:''}</small></div>
      <div class="ce-nstat" title="게임을 시작할 때 인재 ${ceTotal(N)}명 = ${N.king&&cePeopleOf(N.id).includes(N.king)?'':'가상 왕 1 + '}역사 인물 ${np}명 + 가상 인재 ${ceVirtN(N,regs)}명"><span><b>${regs}</b><small>고을</small></span><span><b>${ceTotal(N)}</b><small>인재</small></span></div>
      <button class="small ce-x" data-del="${esc(N.id)}" title="이 나라 빼기 (땅은 빈 땅, 인물은 다시 모음으로)">✕ 빼기</button></div>`;}).join('');
  let det='';const nNew=CE.nations.filter(N=>N.m).length;
  if(B){const others=CE.nations.filter(N=>N.id!==B.id),ally=new Set(CE.alliances.filter(p=>p.includes(B.id)).map(p=>p.find(x=>x!==B.id)));const core=CE_CORE.includes(B.id);
    const ps=cePeopleOf(B.id);const autoV=baseOfficerCount(B.base,ceOwned(B.id).length,ps.filter(x=>x!==B.king).length);
    det=`<div class="ce-det"><div class="ce-det-h"><span class="ce-sw" style="background:${B.color}"></span><b>${esc(B.id)}</b> 자세히</div>
      <div class="ce-grid">
        <label>이름</label><div>${core?`<span class="muted small">본래 나라라 이름은 그대로입니다</span>`:`<input id="ce-rn" value="${esc(B.id)}" maxlength="10">`}</div>
        <label>색</label><div>${core?`<span class="muted small">본래 색</span>`:`<input id="ce-col" type="color" value="${B.color}">`}</div>
        <label>문화</label><div class="small">${esc(B.base)} <span class="muted">— 병과·이름·그림을 따름</span></div>
        <label>왕</label><div><select id="ce-king"><option value="">가상 왕 (${esc(B.id)})</option>${ps.map(nm=>`<option value="${esc(nm)}"${B.king===nm?' selected':''}>${esc(surFull(nm,'custom'))}</option>`).join('')}</select></div>
        <label>성향</label><div><select id="ce-ag">${[[.2,'얌전함 — 먼저 잘 치지 않음'],[.35,'조심스러움'],[.6,'보통'],[1,'사나움'],[1.3,'아주 사나움']].map(([v,t])=>`<option value="${v}"${Math.abs((B.aggro??.35)-v)<.01?' selected':''}>${t}</option>`).join('')}</select></div>
        <label>가상 인재</label><div><input id="ce-virt" type="number" min="0" max="30" placeholder="자동 ${autoV}" value="${B.virt??''}" style="width:80px"> <span class="small muted">명 (비우면 땅에 맞게 ${autoV}명)</span></div>
        ${ceFundHTML(B)}
        <label>도읍</label><div class="small">${sc.capitals[B.id]?esc(MAP_DEF.regions[sc.capitals[B.id]-1].displayName)+(CE.caps[B.id]?'':' <span class="muted">(자동)</span>'):'<span class="muted">땅이 없음</span>'} <button class="small" id="ce-captool">🏯 지도에서 고르기</button></div>
        <label>동맹</label><div class="ce-allies">${others.length?others.map(N=>`<button class="small ce-al${ally.has(N.id)?' on':''}" data-al="${esc(N.id)}"><i style="background:${N.color}"></i>${esc(N.id)}</button>`).join(''):'<span class="small muted">다른 나라가 없습니다</span>'}</div>
      </div></div>${ceRosterHTML(B)}`;}
  return `<div class="ce-hint">나라를 누르면 <b>붓</b>이 됩니다. 지도를 누르거나 끌어서 칠하세요. 같은 나라를 여러 번 넣어도 됩니다.</div>
    <div class="ce-nhead"><b>🏳 나라 ${CE.nations.length}곳</b><button class="small primary" id="ce-add">＋ 나라 넣기</button>${nNew?`<button class="small" id="ce-delnew" title="직접 넣은 나라 ${nNew}곳을 모두 뺍니다">✕ 직접 넣은 나라 모두 빼기 (${nNew})</button>`:''}</div>
    <div class="ce-nlist" data-scroll="nl">${rows||'<p class="muted small">아직 나라가 없습니다.</p>'}</div>
    ${det}`;}
function ceBindNation(p){p.querySelectorAll('.ce-nrow').forEach(r=>r.onclick=e=>{if(e.target.closest('[data-del]'))return;if(ceN(r.dataset.n))CEU.brush=r.dataset.n;if(CEU.tool==='erase')CEU.tool='paint';ceDraw();ceRender();});
  p.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{const id=b.dataset.del;cePush();CE.nations=CE.nations.filter(N=>N.id!==id);if(CEU.brush===id)CEU.brush=(CE.nations[0]||{}).id||null;ceChanged();ceTip(`${esc(id)}을(를) 뺐습니다 (↶ 되돌리기 가능)`);});
  $('ce-add').onclick=()=>{CEU.addOpen=true;ceRender();};const dn=$('ce-delnew');if(dn)dn.onclick=()=>{cePush();const k=CE.nations.filter(N=>N.m).length;CE.nations=CE.nations.filter(N=>!N.m);if(CEU.brush&&!ceN(CEU.brush))CEU.brush=(CE.nations[0]||{}).id||null;ceChanged();ceTip(`직접 넣은 나라 ${k}곳을 뺐습니다 (↶ 되돌리기 가능)`);};
  const B=CEU.brush&&ceN(CEU.brush);if(!B)return;
  const rn=$('ce-rn');if(rn)rn.onchange=()=>{const v=ceClean(rn.value);if(!v||v===B.id){rn.value=B.id;return;}if(CE.nations.some(N=>N.id===v)||CE_CORE.includes(v)||v==='중립'||(NATIONS[v]&&NATIONS[v].npc)){ceTip('<span style="color:#ff9a8a">이미 있는 이름입니다</span>');rn.value=B.id;return;}
    cePush();const old=B.id;B.id=v;for(const k in CE.owners)if(CE.owners[k]===old)CE.owners[k]=v;for(const p2 of Object.values(CE.people))if(p2.n===old)p2.n=v;if(CE.caps[old]){CE.caps[v]=CE.caps[old];delete CE.caps[old];}if(CE.lockC&&CE.lockC[old]){CE.lockC[v]=1;delete CE.lockC[old];}
    CE.alliances=CE.alliances.map(pr=>pr.map(x=>x===old?v:x));CEU.brush=v;ceChanged();};
  const col=$('ce-col');if(col)col.onchange=()=>{cePush();B.color=col.value;ceChanged();};
  $('ce-king').onchange=e=>{cePush();B.king=e.target.value||null;B.kingM=B.king?1:0;if(B.king&&CE.people[B.king]){delete CE.people[B.king].role;CE.people[B.king].m=1;}ceChanged();};
  p.querySelectorAll('[data-role]').forEach(s=>{s.onchange=()=>{cePush();ceSetRole(s.dataset.role,s.value);ceChanged();};});
  $('ce-ag').onchange=e=>{cePush();B.aggro=+e.target.value;ceChanged();};
  $('ce-virt').onchange=e=>{cePush();B.virt=e.target.value===''?null:clampN(+e.target.value|0,0,30);ceChanged();};
  p.querySelectorAll('[data-fund]').forEach(i=>i.onchange=()=>{cePush();const k=i.dataset.fund;B[k]=ceFundVal(k,i.value);if(B.men==null&&B.gold==null&&B.food==null)delete B.fundM;else B.fundM=1;ceChanged();});
  {const x=$('ce-fund-x');if(x)x.onclick=()=>{cePush();B.men=B.gold=B.food=null;delete B.fundM;ceChanged();ceTip(`<b>${esc(B.id)}</b>의 병력과 재정을 자동으로 돌렸습니다`);};}
  $('ce-captool').onclick=()=>{CEU.tool='cap';ceRender();ceTip('🏯 도읍으로 삼을 고을을 지도에서 누르세요');};
  p.querySelectorAll('[data-al]').forEach(b=>b.onclick=()=>{cePush();const o=b.dataset.al,i=CE.alliances.findIndex(pr=>pr.includes(B.id)&&pr.includes(o));if(i>=0)CE.alliances.splice(i,1);else CE.alliances.push([B.id,o]);ceChanged();});}

/* 이름 찾기: 입력 칸은 그대로 두고 목록만 새로 그린다 (칸까지 새로 그리면 조합 중인 한글이 끊긴다) */
function ceListOnly(p,sel,html,bind){const t=document.createElement('template');t.innerHTML=html;const a=p.querySelector(sel),b=t.content.querySelector(sel);if(!a||!b)return;a.replaceWith(b);bind(p);}
// 자판을 친 차례대로 풀어 비교한다: '곡'까지 쳤어도 '고구려'가 나오고, 초성(ㄱㄱㄹ)으로도 찾는다
const HAN_L=[...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'],HAN_V='ㅏ,ㅐ,ㅑ,ㅒ,ㅓ,ㅔ,ㅕ,ㅖ,ㅗ,ㅗㅏ,ㅗㅐ,ㅗㅣ,ㅛ,ㅜ,ㅜㅓ,ㅜㅔ,ㅜㅣ,ㅠ,ㅡ,ㅡㅣ,ㅣ'.split(','),HAN_T=',ㄱ,ㄲ,ㄱㅅ,ㄴ,ㄴㅈ,ㄴㅎ,ㄷ,ㄹ,ㄹㄱ,ㄹㅁ,ㄹㅂ,ㄹㅅ,ㄹㅌ,ㄹㅍ,ㄹㅎ,ㅁ,ㅂ,ㅂㅅ,ㅅ,ㅆ,ㅇ,ㅈ,ㅊ,ㅋ,ㅌ,ㅍ,ㅎ'.split(',');
const hanKeys=c=>{const n=c.charCodeAt(0)-0xAC00;return n<0||n>11171?c:HAN_L[Math.floor(n/588)]+HAN_V[Math.floor(n%588/28)]+HAN_T[n%28];};
function hanFind(name,q){if(!q||name.includes(q))return true;const N=[...name];if(/^[ㄱ-ㅎ]+$/.test(q))return N.map(c=>hanKeys(c)[0]).join('').includes(q);
  const k=[...q].map(hanKeys).join('');for(let i=0;i<N.length;i++)if(N.slice(i).map(hanKeys).join('').startsWith(k))return true;return false;}

function ceAddHTML(){const q=(CEU.addQ||'').trim(),cat=ceCatalog().filter(c=>hanFind(c.name,q));
  return `<div class="ce-hint"><button class="small" id="ce-add-back">◀ 돌아가기</button> 넣을 나라를 누르세요 — 이미 있는 나라를 또 누르면 <b>같은 나라가 하나 더</b> 생깁니다 (예: 고구려 2).</div>
    <input id="ce-addq" placeholder="나라 이름 찾기" value="${esc(CEU.addQ||'')}">
    <div class="ce-cat" data-scroll="cat">${cat.map(c=>{const n=CE.nations.filter(N=>N.base===c.name).length;return `<button class="ce-catb" data-addn="${esc(c.name)}" title="${esc((c.desc||'')+(c.years.length?'\n나오는 시나리오: '+c.years.map(yrT).join('·')+'년':''))}"><i style="background:${c.color}"></i><b>${esc(c.name)}</b><small>${c.years.length?(c.years.length>2?`${yrT(c.years[0])}~${yrT(c.years[c.years.length-1])}년 <span class="ce-cy">${c.years.length}시대</span>`:c.years.map(yrT).join('·')+'년'):'기본 나라'}${n?` · 지금 ${n}`:''}</small></button>`;}).join('')}</div>
    <div class="ce-new"><b>✨ 새 나라 만들기</b><div><input id="ce-newn" placeholder="나라 이름" maxlength="10"> <select id="ce-newb">${ceCatalog().map(c=>`<option value="${esc(c.name)}">${esc(c.name)} 문화</option>`).join('')}</select> <button class="small primary" id="ce-newgo">만들기</button></div><small class="muted">문화는 병과·이름·그림을 정합니다.</small></div>`;}
function ceBindAdd(p){$('ce-add-back').onclick=()=>{CEU.addOpen=false;ceRender();};
  const q=$('ce-addq');q.oninput=()=>{CEU.addQ=q.value;ceListOnly(p,'.ce-cat',ceAddHTML(),ceBindAdd);};
  p.querySelectorAll('[data-addn]').forEach(b=>b.onclick=()=>{cePush();const N=ceAddNation(b.dataset.addn);N.m=1;CEU.brush=N.id;CEU.tool='paint';CEU.addOpen=false;ceChanged();ceTip(`<b>${esc(N.id)}</b>을(를) 넣었습니다 — 이제 지도에 땅을 칠하세요`);});
  $('ce-newgo').onclick=()=>{const nm=ceClean($('ce-newn').value);if(!nm){ceTip('<span style="color:#ff9a8a">나라 이름을 적으세요</span>');return;}cePush();const N=ceAddNation($('ce-newb').value,nm,{desc:'직접 만든 가상의 나라'});N.m=1;CEU.brush=N.id;CEU.tool='paint';CEU.addOpen=false;ceChanged();ceTip(`✨ <b>${esc(N.id)}</b>을(를) 만들었습니다 — 지도에 땅을 칠하세요`);};}

const cePlaceRoleHTML=()=>`<div class="ce-prole">놓을 때 자리: ${CE_ROLES.concat([['wander','🏕 방랑군']]).map(([k,t])=>`<button class="tiny${(CEU.placeRole||'auto')===k?' on':''}" data-prole="${k}">${t}</button>`).join('')} <small class="muted">자동 = 태수 자리가 비면 게임이 알아서 앉힘</small></div>`;
function cePeopleHTML(){const P=cePeople(),q=CEU.q.trim(),B=CEU.brush&&ceN(CEU.brush);
  const froms=[...new Set([...P.values()].map(p=>p.from))].sort((a,b)=>a.localeCompare(b,'ko'));
  const sorter={stat:(a,b)=>ceStatSum(b)-ceStatSum(a),year:(a,b)=>a.year-b.year||ceStatSum(b)-ceStatSum(a),name:(a,b)=>a.name.localeCompare(b.name,'ko')}[CEU.sort];
  const bBase=B?B.base:null;const match=p=>hanFind(p.name,q)&&(!CEU.from||(CEU.from==='@brush'?(bBase&&p.from===bBase):p.from===CEU.from))&&ceEraOK(p);
  const pool=cePool().filter(match).sort(sorter);
  const card=p=>`<div class="ce-pc" draggable="true" data-pn="${esc(p.name)}" title="누르면 ${CEU.dest&&CE.owners[CEU.dest]?esc(MAP_DEF.regions[CEU.dest-1].displayName)+'에':B?esc(B.id)+' 도읍에':'붓 나라에'} 놓음 · 지도로 끌어다 놓으면 그 고을에">${portraitHTML({...p,king:!!p.wasKing,sprite:p.sprite||spriteFor(NATIONS[p.from]&&!NATIONS[p.from].dynamic?p.from:'백제',p.role),nation:NATIONS[p.from]?p.from:'백제'},30)}<div><b>${esc(surFull(p.name,'custom'))}</b> <span class="tag">${p.wasKing?'👑 ':''}${p.role}</span><small class="muted">${esc(p.from)} · ${yrT(p.year)}년</small><small class="ce-st">${ceStatsMini(p)}</small></div></div>`;
  const groups=CE.nations.map(N=>{const ps=cePeopleOf(N.id).filter(nm=>hanFind(nm,q)).map(nm=>P.get(nm)).sort(sorter);const sc=ceSc();
    return `<div class="ce-pg${CEU.brush===N.id?' on':''}" data-drop-n="${esc(N.id)}"><div class="ce-pgh" data-n="${esc(N.id)}"><span class="ce-sw" style="background:${N.color}"></span><b>${esc(N.id)}</b> <small>${cePeopleOf(N.id).length}명 · 가상 인재 ${ceVirtN(N,ceOwned(N.id).length)}명 더</small>${ceOwned(N.id).length?'':' <span class="tag ce-noland" title="땅이 없는 나라는 게임에 나오지 않습니다">땅 없음</span>'}</div>
      ${ps.map(p=>{const loc=CE.people[p.name].loc||sc.capitals[N.id];return `<div class="ce-pr" draggable="true" data-pn="${esc(p.name)}"><b>${esc(surFull(p.name,'custom'))}</b>${N.king===p.name?' <span class="tag gold">왕</span>':CE.people[p.name].role==='gov'?' <span class="tag">태수</span>':''}<small class="muted">${loc?esc(MAP_DEF.regions[loc-1].displayName):'—'}${CE.people[p.name].loc?'':' (도읍)'}</small>
        <span class="ce-pbtn">${ceRoleSel(p.name)}<button class="small" data-pick="${esc(p.name)}" title="지도에서 놓을 고을 고르기">📍</button><button class="small" data-out="${esc(p.name)}" title="빼서 모음으로">✕</button></span></div>`;}).join('')||'<div class="small muted ce-empty">여기로 끌어다 놓거나, 왼쪽 인물을 누르세요</div>'}</div>`;}).join('');
  return `<div class="ce-ptools"><input id="ce-q" placeholder="🔎 이름 찾기" value="${esc(CEU.q)}"><select id="ce-from" title="인물이 원래 속했던 나라로 거르기"><option value="">모든 나라</option>${B?`<option value="@brush"${CEU.from==='@brush'?' selected':''}>${esc(B.id)} 인물만</option>`:''}${froms.map(f=>`<option${CEU.from===f?' selected':''}>${esc(f)}</option>`).join('')}</select>
      <select id="ce-sort"><option value="stat"${CEU.sort==='stat'?' selected':''}>능력 높은 순</option><option value="year"${CEU.sort==='year'?' selected':''}>시대 순</option><option value="name"${CEU.sort==='name'?' selected':''}>이름 순</option></select>
      <label class="small"><input type="checkbox" id="ce-era"${CEU.era?' checked':''}> ${yrT(ceEraY())}년 앞뒤 60년만</label></div>
    ${CEU.dest?`<div class="ce-hint ce-dest">📍 <b>놓을 땅: ${esc(MAP_DEF.regions[CEU.dest-1].displayName)}</b> <span style="color:${CE.owners[CEU.dest]?ceN(CE.owners[CEU.dest]).color:'#aaa'}">(${esc(CE.owners[CEU.dest]||'빈 땅')})</span> — 왼쪽 인물을 누르면 이 땅에 놓입니다. 지도에서 다른 땅을 누르면 바뀝니다. <button class="small" id="ce-dest-x">풀기</button>${cePlaceRoleHTML()}</div>`:`<div class="ce-hint"><b>지도에서 땅을 누르면</b> 그 땅이 놓을 곳이 되고, 왼쪽 인물을 누르면 거기에 놓입니다. 땅을 고르지 않으면 붓 나라(${B?`<b style="color:${B.color}">${esc(B.id)}</b>`:'없음'})의 도읍에 들어갑니다. 지도나 오른쪽 나라 칸으로 끌어다 놓아도 됩니다. 같은 인물은 한 번만 놓을 수 있습니다.${cePlaceRoleHTML()}</div>`}
    <div class="ce-cols"><div class="ce-pool"><h4>놓을 인물 ${pool.length}명</h4><div class="ce-plist" data-scroll="pool">${pool.map(card).join('')||'<p class="small muted">남은 인물이 없습니다</p>'}</div></div>
      <div class="ce-placed"><h4>나라별 인물</h4><div class="ce-plist" data-scroll="placed">${ceWanderHTML()}${groups||'<p class="small muted">나라가 없습니다</p>'}</div></div></div>`;}
function ceBindPeople(p){const q=$('ce-q');q.oninput=()=>{CEU.q=q.value;ceListOnly(p,'.ce-cols',cePeopleHTML(),ceBindPeople);};
  $('ce-from').onchange=e=>{CEU.from=e.target.value;ceRender();};$('ce-sort').onchange=e=>{CEU.sort=e.target.value;ceRender();};$('ce-era').onchange=e=>{CEU.era=e.target.checked;ceRender();};
  p.querySelectorAll('[draggable=true]').forEach(c=>{c.ondragstart=e=>{e.dataTransfer.setData('text/plain',c.dataset.pn);e.dataTransfer.effectAllowed='move';c.classList.add('drag');};c.ondragend=()=>c.classList.remove('drag');});
  const dx=$('ce-dest-x');if(dx)dx.onclick=()=>{CEU.dest=null;ceDraw();ceRender();};
  p.querySelectorAll('.ce-pc').forEach(c=>c.onclick=()=>{const nm0=c.dataset.pn;
    if(CEU.wLead){cePush();if(ceWJoin(nm0,CEU.wLead)){ceChanged();ceTip(`🏕 <b>${esc(nm0)}</b> → ${esc(CEU.wLead)}의 무리`);}return;}
    if(CEU.placeRole==='wander'){if(!CEU.dest){ceTip('<span style="color:#ff9a8a">먼저 지도에서 무리가 있을 땅을 누르세요 (빈 땅도 됩니다)</span>');return;}cePush();ceWNew(nm0,CEU.dest);ceChanged();ceTip(`🏕 <b>${esc(nm0)}</b>이(가) ${esc(MAP_DEF.regions[CEU.dest-1].displayName)}에서 무리를 이끕니다 — ＋로 따르는 이를 넣을 수 있습니다`);return;}
    if(CEU.dest&&!CE.owners[CEU.dest]){ceTip('<span style="color:#ff9a8a">빈 땅에는 방랑군만 놓을 수 있습니다</span>');return;}
    if(CEU.dest&&CE.owners[CEU.dest]){ceWOut(nm0);cePlaceAt(nm0,CEU.dest);return;}ceWOut(nm0);const B=CEU.brush&&ceN(CEU.brush);if(!B){ceTip('<span style="color:#ff9a8a">먼저 붓 나라를 고르세요 (오른쪽 나라 칸 이름을 누르기)</span>');return;}
    cePush();cePlace(c.dataset.pn,B.id);CE.people[c.dataset.pn].m=1;ceChanged();ceTip(`<b>${esc(c.dataset.pn)}</b> → ${esc(B.id)}${ceOwned(B.id).length?'':' <span style="color:#ffcf7a">(이 나라는 아직 땅이 없어 게임에 나오지 않습니다 — 땅을 칠하세요)</span>'}`);});
  p.querySelectorAll('.ce-pgh').forEach(h=>h.onclick=()=>{CEU.brush=h.dataset.n;ceDraw();ceRender();});
  p.querySelectorAll('[data-drop-n]').forEach(g=>{g.ondragover=e=>{e.preventDefault();g.classList.add('over');};g.ondragleave=()=>g.classList.remove('over');
    g.ondrop=e=>{e.preventDefault();g.classList.remove('over');const nm=e.dataTransfer.getData('text/plain'),n=g.dataset.dropN;if(!nm||!cePeople().has(nm))return;cePush();ceWOut(nm);cePlace(nm,n);CE.people[nm].m=1;ceChanged();ceTip(`<b>${esc(surFull(nm,'custom'))}</b> → ${esc(n)}${ceOwned(n).length?'':' <span style="color:#ffcf7a">(이 나라는 아직 땅이 없어 게임에 나오지 않습니다 — 땅을 칠하세요)</span>'}`);};});
  p.querySelectorAll('[data-role]').forEach(s=>{s.onclick=e=>e.stopPropagation();s.onchange=()=>{cePush();ceSetRole(s.dataset.role,s.value);ceChanged();ceTip(`<b>${esc(s.dataset.role)}</b>: ${CE_ROLES.find(x=>x[0]===s.value)[1]}`);};});
  p.querySelectorAll('[data-prole]').forEach(b=>b.onclick=()=>{CEU.placeRole=b.dataset.prole;ceRender();});
  p.querySelectorAll('[data-wfol]').forEach(b=>b.onclick=()=>{CEU.wLead=CEU.wLead===b.dataset.wfol?null:b.dataset.wfol;ceRender();});
  p.querySelectorAll('[data-wpick]').forEach(b=>b.onclick=()=>{CEU.wPick=b.dataset.wpick;ceTip(`📍 <b>${esc(CEU.wPick)}</b>의 무리가 있을 땅을 지도에서 누르세요 (빈 땅도 됩니다)`);});
  p.querySelectorAll('[data-wout]').forEach(b=>b.onclick=()=>{cePush();ceWOut(b.dataset.wout);ceChanged();});
  p.querySelectorAll('[data-wfout]').forEach(b=>b.onclick=()=>{cePush();ceWOut(b.dataset.wfout);ceChanged();});
  p.querySelectorAll('[data-wmen]').forEach(s=>{s.onclick=e=>e.stopPropagation();s.onchange=()=>{const w=(CE.wanders||[]).find(x=>x.lead===s.dataset.wmen);if(!w)return;cePush();w.men=clampN(Math.round((+s.value||300)/10)*10,50,3000);ceChanged();};});
  {const wg=p.querySelector('[data-drop-w]');if(wg){wg.ondragover=e=>{e.preventDefault();wg.classList.add('over');};wg.ondragleave=()=>wg.classList.remove('over');
    wg.ondrop=e=>{e.preventDefault();e.stopPropagation();wg.classList.remove('over');const nm=e.dataTransfer.getData('text/plain');if(!nm||!cePeople().has(nm))return;cePush();
      if(CEU.wLead&&ceWJoin(nm,CEU.wLead)){ceChanged();ceTip(`🏕 <b>${esc(surFull(nm,'custom'))}</b> → ${esc(CEU.wLead)}의 무리`);return;}
      const loc=CEU.dest||(MAP_DEF.regions.filter(d=>!CE.owners[d.id])[0]||MAP_DEF.regions[0]).id;ceWNew(nm,loc);ceChanged();ceTip(`🏕 <b>${esc(surFull(nm,'custom'))}</b>이(가) ${esc(MAP_DEF.regions[loc-1].displayName)}에서 무리를 이끕니다 — 📍로 땅을 바꿀 수 있습니다`);};}}
  p.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{CEU.pick=b.dataset.pick;ceRender();ceTip(`📍 <b>${esc(CEU.pick)}</b>을(를) 놓을 고을을 지도에서 누르세요 (Esc 취소)`);});
  p.querySelectorAll('[data-out]').forEach(b=>b.onclick=()=>{cePush();delete CE.people[b.dataset.out];ceChanged();});
  /* 모음 쪽으로 끌어 놓으면 빼기 */
  const pool=p.querySelector('.ce-pool');pool.ondragover=e=>e.preventDefault();pool.ondrop=e=>{e.preventDefault();const nm=e.dataTransfer.getData('text/plain');if(CE.people[nm]){cePush();ceWOut(nm);delete CE.people[nm];ceChanged();}};}

/* 시나리오 땅을 다시 가져올 때: 직접 넣은 나라(그 시대에 없는 나라)를 남길지 없앨지 묻는다. null 그만두기 · {keep,ids} */
async function ceAskNew(id){const sc=SCENARIOS.find(s=>s.id===id),own=new Set(scenNations(sc)),L=CE.nations.filter(N=>N.m&&!own.has(N.id));if(!L.length)return {keep:null,ids:new Set()};
  const v=await ask('🏳 직접 넣은 나라를 어떻게 할까요?',`<p>${esc(sc.title)}의 땅을 다시 가져옵니다. 직접 넣은 나라 <b>${L.length}곳</b>이 있습니다.</p><div class="ce-newl">${L.map(N=>`<span><i class="ce-sw" style="background:${N.color}"></i><b>${esc(N.id)}</b> <small class="muted">고을 ${ceOwned(N.id).length}곳 · 인물 ${cePeopleOf(N.id).length}명</small></span>`).join('')}</div><p class="small muted">남기면 그 나라의 땅·도읍·왕·인물은 그대로 두고 나머지만 시나리오대로 바뀝니다. 없애면 그 땅도 시나리오대로 돌아갑니다. 어느 쪽이든 ↶ 되돌리기가 됩니다.</p>`,
    [{label:'그만두기',value:0},{label:'🗑 없애고 가져오기',value:'no'},{label:'📌 남기고 가져오기',value:'yes',cls:'primary'}]);return v?{keep:v==='yes',ids:new Set(L.map(N=>N.id))}:null;}
function ceKeepNew(K,q){if(q.keep==null)return K;if(!q.keep){if(!K)return K;for(const o of ['owners','kings','caps'])for(const k in K[o])if(q.ids.has(o==='owners'?K[o][k]:k))delete K[o][k];for(const nm in K.people)if(q.ids.has(K.people[nm].n))delete K.people[nm];K.nations=K.nations.filter(N=>!q.ids.has(N.id));return K;}
  K=K||{owners:{},caps:{},people:{},kings:{},wanders:[],nations:[]};for(const id in CE.owners)if(q.ids.has(CE.owners[id]))K.owners[id]=CE.owners[id];for(const n of q.ids){if(CE.caps[n])K.caps[n]=CE.caps[n];const N=ceN(n);if(!K.nations.includes(N))K.nations.push(N);if(N.king)K.kings[n]=N.king;}
  for(const [nm,p] of Object.entries(CE.people))if(q.ids.has(p.n))K.people[nm]={...p};return K;}
function ceBulkHTML(){const sc0=SCENARIOS.filter(s=>s.id!=='custom').sort((a,b)=>a.year-b.year);
  const row=(id,label,desc,extra='')=>`<div class="ce-brow"><button data-bulk="${id}">${label}</button>${extra}<small class="muted">${desc}</small></div>`;
  const kc=ceKeepCount();
  return `<div class="ce-hint">누르면 바로 바뀝니다. 마음에 안 들면 <b>↶ 되돌리기</b>(Ctrl+Z).</div>
    <div class="ce-keep"><label><input type="checkbox" id="ce-keep"${CEU.keep?' checked':''}> <b>📌 내가 직접 정한 것은 남기기</b></label><small class="muted">지도에 직접 칠한 땅 ${kc.land}곳 · 직접 정한 도읍 ${kc.cap}곳 · 직접 놓은 인물 ${kc.ppl}명 (그 나라 ${kc.nat}곳) — 켜 두면 아래 단추가 이것은 건드리지 않고 나머지만 채웁니다.</small>${kc.land+kc.cap+kc.ppl?'<button class="tiny" data-bulk="unlock">📌 표시 모두 풀기</button>':''}</div>
    <h4>🗺 나라와 땅</h4>
    ${row('import','📜 시나리오 그대로 가져오기','그 시대의 나라·땅·도읍·동맹·인물을 그대로 가져옵니다',`<select id="ce-imp">${sc0.map(s=>`<option value="${s.id}"${CEU.impId===s.id?' selected':''}>${yrT(s.year)}년 · ${esc(scT(s.title))}</option>`).join('')}</select>`)}
    ${row('split','⚖ 지금 나라들로 땅 고르게 나누기','도읍(없으면 서로 먼 곳)에서 한 칸씩 번갈아 넓혀 이어진 땅을 비슷하게 나눕니다')}
    ${row('each','🏯 땅마다 나라 하나 (군웅할거)',`고을 ${MAP_DEF.regions.length}곳이 저마다 다른 나라가 됩니다. 문화는 그 땅의 옛 주인을 따르고, 인물은 같은 문화 나라부터 고르게, 왕까지 정합니다`)}
    ${row('fillneu','🌱 빈 땅을 이웃 나라에 나누기','중립 고을을 맞닿은 나라에 붙입니다')}
    ${row('caps','🏯 도읍 다시 정하기','나라마다 왕도·큰 성을 도읍으로')}
    ${row('clear','🧹 모든 땅 비우기','나라는 남기고 땅만 모두 빈 땅으로')}
    ${row('random','🎲 완전히 무작위 판','나라·땅·인물·왕을 모두 새로 뽑습니다',`<label class="small">나라 <input id="ce-randn" type="number" min="2" max="16" value="${CEU.randN}" style="width:52px">곳</label>`)}
    <h4>💰 병력과 재정</h4>
    ${row('fund','💰 모든 나라에 똑같이 넣기','적은 칸만 바뀝니다. 나라 하나씩은 「🏳 나라」 탭에서 정합니다',`<span class="ce-fds">${['men','gold','food'].map(k=>`<label class="ce-fd">${CE_FUND[k][0]} <input type="number" id="ce-all-${k}" min="0" max="${CE_FUND[k][1]}" step="100" value="${(CEU.all||{})[k]??''}"></label>`).join('')}</span>`)}
    ${row('fundx','↩ 병력·재정 모두 자동으로','땅과 인재 수에 맞춰 알아서 정합니다')}
    <h4>👥 인재</h4>
    <label class="small ce-erachk"><input type="checkbox" id="ce-era2"${CEU.era?' checked':''}> 아래 배치에 ${yrT(ceEraY())}년 앞뒤 60년 인물만 쓰기</label>
    ${row('history','📜 역사대로 배치','인물을 원래 나라(같은 문화의 나라)에 넣습니다. 같은 나라가 여럿이면 고르게')}
    ${row('rand','🎲 무작위로 고르게 나누기','남은 인물을 모든 나라에 같은 수가 되도록 섞어 넣습니다')}
    ${row('fill','➕ 나라마다 채우기','모자란 나라만 같은 문화 인물부터 채웁니다',`<label class="small"><input id="ce-filln" type="number" min="1" max="40" value="${CEU.fillN}" style="width:52px">명까지</label>`)}
    ${row('kings','👑 왕 자동으로 정하기','왕이 없는 나라는 그 나라 인물 가운데 왕이었던 사람·매력·통솔이 높은 사람을 왕으로')}
    ${row('scatter','🗺 인물을 여러 고을에 흩어 놓기','도읍에만 모여 있지 않게 그 나라 고을로 나눠 둡니다')}
    ${row('unplace','↩ 인물 모두 빼기','모든 인물을 다시 모음으로')}
    <h4>↺ 처음으로</h4>${row('reset','처음 판(501년)으로','이름·연도는 남기고 모두 501년 시나리오로 되돌립니다')}`;}
function ceBindBulk(p){const imp=$('ce-imp');imp.onchange=()=>{CEU.impId=imp.value;};const kp=$('ce-keep');if(kp)kp.onchange=()=>{CEU.keep=kp.checked;};
  $('ce-randn').onchange=e=>{CEU.randN=clampN(+e.target.value|0,2,16);};$('ce-filln').onchange=e=>{CEU.fillN=clampN(+e.target.value|0,1,40);};$('ce-era2').onchange=e=>{CEU.era=e.target.checked;};
  p.querySelectorAll('[data-bulk]').forEach(b=>b.onclick=async()=>{const k=b.dataset.bulk,nq=k==='import'||k==='reset'?await ceAskNew(k==='reset'?'s501':CEU.impId):{keep:null};if(!nq)return;cePush();let msg='';
    const K=ceKeepNew(CEU.keep?ceKeepSnap():null,nq),nmsg=nq.keep==null?'':nq.keep?` · 📌 직접 넣은 나라 ${nq.ids.size}곳은 남김`:` · 🗑 직접 넣은 나라 ${nq.ids.size}곳은 없앰`;const kept=K&&(Object.keys(K.owners).length+Object.keys(K.people).length)?' · 📌 직접 정한 것은 그대로':'';
    if(k==='unlock'){CE.lockL={};CE.lockC={};for(const q of Object.values(CE.people))delete q.m;for(const N of CE.nations){delete N.m;delete N.kingM;delete N.fundM;}msg='📌 직접 정한 표시를 모두 풀었습니다';}
    else if(k==='each'){const n=ceEachRegion(K);CEU.brush=(CE.nations[0]||{}).id||null;msg=`🏯 땅마다 나라 하나 — 나라 ${n}곳`+kept;}
    else if(k==='import'){const nm=CE.name;ceImport(CEU.impId,true);if(K)ceKeepApply(K);CE.name=nm;CEU.brush=(ceLanded()[0]||{}).id||null;msg='📜 '+esc(SCENARIOS.find(s=>s.id===CEU.impId).title)+' 그대로 가져왔습니다'+nmsg;}
    else if(k==='split'){if(!CE.nations.length){CEU.hist.pop();ceTip('<span style="color:#ff9a8a">먼저 나라를 넣으세요</span>');return;}ceSplitLand(CE.nations,1,K&&K.owners);if(K)ceKeepApply(K);msg='⚖ 땅을 나라 '+CE.nations.length+'곳이 고르게 나눴습니다'+kept;}
    else if(k==='fillneu')msg=`🌱 빈 땅 ${ceFillNeutral()}곳을 이웃 나라에 붙였습니다`;
    else if(k==='caps'){CE.caps={};ceAutoCaps();if(K)Object.assign(CE.caps,K.caps);msg='🏯 도읍을 다시 정했습니다'+kept;}
    else if(k==='clear'){CE.owners=K?{...K.owners}:{};CE.caps=K?{...K.caps}:{};msg='🧹 모든 땅을 비웠습니다'+kept;}
    else if(k==='random'){ceRandomAll(CEU.randN,K);CEU.brush=(CE.nations[0]||{}).id||null;msg='🎲 무작위로 새로 배치했습니다 — 마음에 들 때까지 다시 눌러 보세요'+kept;}
    else if(k==='history')msg=`📜 인물 ${ceHistoryPeople()}명을 원래 나라에 넣었습니다`;
    else if(k==='rand')msg=`🎲 인물 ${ceRandomPeople()}명을 고르게 나눴습니다`;
    else if(k==='fill')msg=`➕ 인물 ${ceFillEach(CEU.fillN)}명을 채웠습니다`;
    else if(k==='fund'){const V={};for(const f of ['men','gold','food']){const x=ceFundVal(f,$('ce-all-'+f).value);if(x!=null)V[f]=x;}CEU.all=V;if(!Object.keys(V).length){CEU.hist.pop();ceTip('<span style="color:#ff9a8a">병력·금전·식량 가운데 하나는 적으세요</span>');return;}let c=0;for(const N of CE.nations){if(K&&N.fundM)continue;Object.assign(N,V);c++;}msg=`💰 나라 ${c}곳의 ${Object.keys(V).map(f=>CE_FUND[f][0]).join('·')}을(를) 똑같이 맞췄습니다`;}
    else if(k==='fundx'){for(const N of CE.nations){if(K&&N.fundM)continue;N.men=N.gold=N.food=null;}msg='↩ 병력과 재정을 자동으로 돌렸습니다'+(K&&CE.nations.some(N=>N.fundM)?' · 📌 직접 정한 나라는 그대로':'');}
    else if(k==='kings')msg=`👑 ${ceAutoKings()}나라의 왕을 정했습니다`;
    else if(k==='scatter'){ceScatter();msg='🗺 인물을 여러 고을에 흩어 놓았습니다';}
    else if(k==='unplace'){CE.people={};for(const N of CE.nations)N.king=null;if(K)ceKeepApply(K);msg='↩ 인물을 모두 뺐습니다'+kept;}
    else if(k==='reset'){const nm=CE.name,yr=CE.year;ceImport('s501',true);if(K)ceKeepApply(K);CE.name=nm;CE.year=yr;CEU.brush=(ceLanded()[0]||{}).id||null;msg='↺ 501년 판으로 되돌렸습니다'+nmsg;}
    ceChanged();ceTip(msg+' · <span class="muted">↶ 되돌리기 가능</span>');sfx&&sfx('click');});}

/* ---------- 타이틀에 붙이기 ---------- */
ceLoad();ceSync(false);
{const _tr=titleRefresh;titleRefresh=function(){if(UI.opt.scenario==='custom'){ceSync(false);if(!ceLanded().length){ceImport('s501',true);ceSync();}}_tr();
  if(UI.opt.scenario==='custom'){const p=$('step1-pick');if(p&&!p.querySelector('.ce-open-btn'))p.insertAdjacentHTML('afterbegin','<button class="primary ce-open-btn" onclick="ceOpen()" title="나라·땅·인재를 직접 놓습니다">✏ 시나리오 편집<small>나라·땅·인재 배치</small></button>');}};}
if(UI.screen!=='strategy'&&$('scenarios')){titleInit();const cb=$('scenarios').querySelector('[data-id="custom"]');if(cb)cb.ondblclick=()=>{UI.opt.scenario='custom';titleRefresh();ceOpen();};}
/* 게임에 만든 시나리오를 함께 저장하고, 불러오면 되살린다 */
{const _ng=newGame;newGame=function(opt){_ng(opt);if(G&&G.scenario==='custom'){try{ceStartFunds();}catch(e){console.warn(e);}}if(G&&G.scenario==='custom')G.customScen=JSON.parse(JSON.stringify(SCENARIOS.find(s=>s.id==='custom')));};}
{const _lg=loadGame;loadGame=function(){const ok=_lg.apply(this,arguments);if(ok&&G&&G.customScen)Object.assign(ceSc(),JSON.parse(JSON.stringify(G.customScen)));return ok;};}
