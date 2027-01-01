/* ============================================================================
   함께 하기 ① 자리 · 상태 맞추기 · 달 넘기기   (통신은 mpnet.js, 화면은 mpui.js, 전투는 mpbattle.js)
   - 세계(나라·고을·인물…)는 모두가 같은 것을 갖고, 「나」에 딸린 것(내 인물·행동 대기열·첩보·보고…)만 사람마다 따로다.
     G에는 언제나 내 자리가 펼쳐져 있고, 다른 사람 자리는 MP.seats[i].k 에 접어 둔다.
   - 내정: 각자 제 화면에서 바로 움직이고, 달라진 곳만 op로 주고받는다 (mpDiff/mpApply).
   - 달 넘기기: 방장 컴퓨터가 계산한다. 끝나면 세계 전체와 각자의 자리를 나눠 준다.
   ============================================================================ */
const MP={on:false,host:false,my:0,seats:[],base:null,phase:'off',nick:'',code:'',peers:new Map(),lastOps:0};
// 모두가 함께 쓰는 것
const MP_SHARED=new Set('ver scenario year month turn difficulty nations regions officers marches convoys captives ronin customNations nationNames rankV sexV famV bands bonds feuds weds heroT westCool customScen sim relSeeded events era voy rum rumS nationLabel omP warR hm'.split(' '));
// 이 컴퓨터에서 잠깐 쓰는 것 (주고받지도, 자리에 접지도 않는다)
const MP_LOCAL=new Set(['aiPhase','spendAt','_actor','mp','seq']);
const mpSeatKey=k=>!MP_SHARED.has(k)&&!MP_LOCAL.has(k);

// ---------- 자리 ----------
let MP_CUR=0;// 지금 G에 펼쳐진 자리 (-1: 세계 몫을 계산하는 중)
const MP_WORLD={player:'@',me:null,role:'king'};
function mpFold(){const o={};for(const k of Object.keys(G))if(mpSeatKey(k)){o[k]=G[k];delete G[k];}return o;}
const mpSeatVal=(i,k)=>i===MP_CUR?G[k]:MP.seats[i].k&&MP.seats[i].k[k];
const mpLive=()=>MP.seats.map((s,i)=>i).filter(i=>MP.seats[i]&&!MP.seats[i].gone);
// 한 나라를 여럿이 맡을 수 있다: 왕을 맡은 사람이 앞자리, 없으면 먼저 들어온 사람. mpCo() = 지금 펼친 자리가 앞자리가 아닌가
const mpSeatsOf=n=>mpLive().filter(i=>mpSeatVal(i,'player')===n);
const mpSeatOf=n=>{const L=mpSeatsOf(n);if(L.length<2)return L.length?L[0]:-1;const k=G.nations[n]&&G.nations[n].ruler,i=L.find(i=>mpSeatVal(i,'me')===k);return i==null?L[0]:i;};
const mpCo=()=>MPX.on&&MP_CUR>=0&&mpSeatOf(G.player)!==MP_CUR;
const mpWarIn=(i,n,m)=>{const t=R(m.to),me=OFF(mpSeatVal(i,'me'));return !!(me&&me.status==='active'&&(m.officers.includes(me.id)||!m.meet&&t.owner===n&&me.location===t.id&&!me.marching&&!me.travel));};
const mpWarSeat=(n,m)=>{const L=mpSeatsOf(n),a=mpSeatOf(n);if(L.length<2||mpWarIn(a,n,m))return a;const i=L.find(i=>mpWarIn(i,n,m));return i==null?a:i;};// 그 싸움에 몸소 낀 사람이 치른다
const mpSeatOfMe=id=>{if(id==null)return -1;for(const i of mpLive())if(mpSeatVal(i,'me')===id)return i;return -1;};
function mpGo(i){if(i===MP_CUR)return;const o=mpFold();if(MP_CUR>=0)MP.seats[MP_CUR].k=o;else MP.world=o;
  const k=i>=0?MP.seats[i].k:MP.world;Object.assign(G,k||{});if(i>=0)MP.seats[i].k=null;MP_CUR=i;}
function mpAsSeat(i,f){if(i==null||i<0&&i!==-1)return f();const was=MP_CUR,p=MPX.pass;if(MPX.pass)MPX.pass=i<0?'world':'seat';mpGo(i);try{return f();}finally{mpGo(was);MPX.pass=p;}}
// 세계 몫을 계산할 때 「나」 자리에 앉히는 빈 나라: 어느 나라도 「우리나라」가 아니게 된다
function mpWorldOpen(){MP.world={...MP_WORLD,log:[],intel:{},pending:[],pendingEvents:[],pendingDiplo:[],newCaptives:[],beList:[]};
  Object.defineProperty(G.nations,'@',{configurable:true,enumerable:false,writable:true,value:{id:'@',alive:false,relations:{},treaties:{},capital:null,ruler:null,tax:1,ap:0,gold:0,food:0}});}
// 세계 소식은 모두의 보고에
function mpWorldNews(){const L=(MP.world&&MP.world.log)||[];if(!L.length)return;MP.world.log=[];for(const i of mpLive())mpAsSeat(i,()=>{G.log=G.log||[];G.log.unshift(...L.map(x=>({...x})));if(G.log.length>200)G.log.length=200;});}
function mpPasses(f,w,s){if(MPX.pass)return f();let r;try{if(w){mpWorldOpen();MPX.pass='world';mpAsSeat(-1,()=>{try{r=f();}catch(e){console.error(e);}});MPX.pass=null;mpWorldNews();}
  if(s)for(const i of mpLive()){MPX.pass='seat';mpAsSeat(i,()=>{if(G.over)return;try{r=f();}catch(e){console.error(e);}});MPX.pass=null;}}finally{MPX.pass=null;delete G.nations['@'];}return r;}
async function mpPassesA(f){mpWorldOpen();const was=MP_CUR;MPX.pass='world';mpGo(-1);try{await f();}catch(e){console.error(e);}finally{mpGo(was);MPX.pass=null;delete G.nations['@'];mpWorldNews();}}
const mpTurnCaptive=o=>{const m=mpSeatOfMe(o.id),c=mpSeatOf(o.captor);const own=m>=0?m:c;return MPX.pass==='world'?own<0:own===MP_CUR;};
// 새로 앉는 사람의 자리
function mpNewSeatKeys(meId){const o=OFF(meId),n=o.nation,N=G.nations[n];const k={player:n,me:o.id,role:N&&N.wander&&N.ruler===o.id?'wander':o.king?'king':o.role==='책사'?'strategist':'general',log:[],intel:{},pending:[],newCaptives:[],pendingEvents:[],pendingDiplo:[],over:null};
  if(!o.king&&!(N&&N.wander))o.loyalty=100;return k;}

// ---------- 달라진 곳만 주고받기 ----------
// op = [길, 종류, 값…]   길의 칸이 '#12'면 id가 12인 원소
const MP_ADD=new Set(['gold','food','_gold','_food','silk','pop','pk','coin']);// 둘이 함께 바꿀 수 있는 수: 더하고 뺀 만큼만 보낸다
const MP_ADDIN=new Set(['troops','relations','bonds','feuds','band','bag','wine','wgift','game']);
const MP_POUCH=new Set(['bag','wine','wgift','game']);// 주머니: 여럿이 함께 넣고 빼도 더하고 뺀 만큼만 오간다
const MP_UNIQ=new Set(['shop','kshop','wshop']);// 같은 것이 둘 있을 수 없는 목록 (시장에 나온 물건)
const mpObj=x=>x!==null&&typeof x==='object';
const mpClone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
const mpHasId=a=>a.length>0&&a.every(x=>mpObj(x)&&x.id!=null);
// 칸 순서가 달라도 같은 것은 같은 글자가 되게. 뺄 것은 글자가 아니라 자료 그대로 보낸다 (받는 쪽에서 따옴표를 바꾸므로)
const mpKeyOf=x=>JSON.stringify(x,(k,v)=>mpObj(v)&&!Array.isArray(v)?Object.keys(v).sort().reduce((o,q)=>{o[q]=v[q];return o;},{}):v);
const mpBag=(a)=>{const m=new Map();for(const x of a){const j=mpKeyOf(x);m.set(j,(m.get(j)||0)+1);}return m;};
const MP_LISTS=new Set(['ronin','captives','bands','marches','convoys','officers','weds','vault','items','shop','kshop','wshop','voy','hm']);
const mpStrs=a=>Array.isArray(a)&&a.every(x=>typeof x==='string');
const mpNmUniq=a=>new Set(a.map(x=>x&&x.name)).size===a.length;
function mpDiffV(a,b,path,out){
  if(a===b)return;const ta=mpObj(a),tb=mpObj(b);
  if(!ta||!tb||Array.isArray(a)!==Array.isArray(b)){if(typeof a==='number'&&typeof b==='number'){if(a!==a&&b!==b)return;const k=path[path.length-1],p=path[path.length-2];if(MP_ADD.has(k)||MP_ADDIN.has(p)){out.push([path,'+',b-a]);return;}}
    if(typeof b==='function'||b===undefined){if(a!==undefined)out.push([path,'d']);return;}out.push([path,'s',b]);return;}
  if(Array.isArray(b)){const nm=path[path.length-1];
    // 재야 인물은 고유 번호가 없다: 이름으로 맞춰 달라진 칸만 보낸다. 통째로 뺐다 넣으면 여럿이 같은 사람을 함께 만났을 때 사람 수만큼 불어난다
    if(nm==='ronin'&&path.length===1&&mpNmUniq(a)&&mpNmUniq(b)){const A=new Map(a.map(x=>[x.name,x])),add=[];for(const x of b){const o=A.get(x.name);if(!o)add.push(x);else{A.delete(x.name);mpDiffV(o,x,path.concat('@'+x.name),out);}}const del=[...A.keys()];if(del.length||add.length)out.push([path,'n',del,add]);return;}
    if(MP_LISTS.has(nm)){if((mpHasId(a)||!a.length)&&(mpHasId(b)||!b.length)&&(a.length||b.length)){const A=new Map(a.map(x=>[x.id,x])),del=[],add=[];for(const x of b){const o=A.get(x.id);if(!o)add.push(x);else{A.delete(x.id);mpDiffV(o,x,path.concat('#'+x.id),out);}}for(const id of A.keys())del.push(id);if(del.length||add.length)out.push([path,'i',del,add]);return;}
      const A=mpBag(a),add=[];for(const x of b){const j=mpKeyOf(x);if(A.get(j)>0)A.set(j,A.get(j)-1);else add.push(x);}const del=[];for(const [j,n] of A)for(let i=0;i<n;i++)del.push(JSON.parse(j));if(del.length||add.length)out.push([path,'l',del,add]);return;}
    if(a.length===b.length&&b.length&&mpObj(b[0])){for(let i=0;i<b.length;i++)mpDiffV(a[i],b[i],path.concat(i),out);return;}
    if(JSON.stringify(a)!==JSON.stringify(b))out.push([path,'s',b]);return;}
  for(const k of Object.keys(b)){const y=b[k];if(y===undefined||typeof y==='function'||k==='_harvest')continue;/* _harvest: 화면에 적으려고 그때그때 셈하는 값 */const pa=path[path.length-1],P=path.concat(k);
    if(!(k in a)||a[k]===undefined){if(MP_POUCH.has(pa)&&typeof y==='number'){if(y)out.push([P,'+',y]);}else if(MP_POUCH.has(k)&&path.length>1&&mpObj(y)&&!Array.isArray(y)){if(Object.values(y).some(v=>v)){out.push([P,'o']);mpDiffV({},y,P,out);}}else if(k==='pk'&&typeof y==='number'){if(y)out.push([P,'+',y]);}else if((k==='items'||k==='vault')&&mpStrs(y)){if(y.length)out.push([P,'l',[],y.slice()]);}else out.push([P,'s',y]);continue;}mpDiffV(a[k],y,P,out);}
  for(const k of Object.keys(a))if(!(k in b)||b[k]===undefined){if(MP_POUCH.has(path[path.length-1])&&typeof a[k]==='number'){if(a[k])out.push([path.concat(k),'+',-a[k]]);}else if(a[k]!==undefined)out.push([path.concat(k),'d']);}}
function mpDiff(){installAP();/* 달 중에 새로 생긴 나라의 행동력 칸도 자리마다 따로 (안 하면 한 사람만 다른 값을 갖는다) */const out=[];for(const k of MP_SHARED){if(k in G&&G[k]!==undefined){if(!(k in MP.base))out.push([[k],'s',G[k]]);else mpDiffV(MP.base[k],G[k],[k],out);}else if(k in MP.base)out.push([[k],'d']);}return out;}
const mpStep=(o,p)=>typeof p==='string'&&p[0]==='#'&&Array.isArray(o)?o.find(x=>x&&String(x.id)===p.slice(1)):typeof p==='string'&&p[0]==='@'&&Array.isArray(o)?o.find(x=>x&&x.name===p.slice(1)):o[p];
const MP_BADKEY=/^(__proto__|constructor|prototype)$/;
function mpApplyOne(root,op){const [path,t]=op;if(!Array.isArray(path)||!path.length||path.some(p=>MP_BADKEY.test(p))||!MP_SHARED.has(path[0])||root===G&&path.length===3&&path[0]==='nations'&&path[2]==='ap')return;let o=root;for(let i=0;i<path.length-1;i++){o=mpStep(o,path[i]);if(!mpObj(o))return;}const k=path[path.length-1];
  if(typeof k==='string'&&k[0]==='#'){const i=Array.isArray(o)?o.findIndex(x=>x&&String(x.id)===k.slice(1)):-1;if(i>=0&&t==='s')o[i]=mpClone(op[2]);return;}
  if(t==='s'){o[k]=mpClone(op[2]);return;}if(t==='d'){delete o[k];return;}
  if(t==='o'){if(!mpObj(o[k])||Array.isArray(o[k]))o[k]={};return;}
  if(t==='+'){o[k]=(typeof o[k]==='number'?o[k]:0)+op[2];if(path[path.length-2]==='game'&&o[k]<=0)delete o[k];return;}
  if(!Array.isArray(o[k]))o[k]=[];const L=o[k];
  if(t==='i'){for(const id of op[2]){const i=L.findIndex(x=>x.id===id);if(i>=0)L.splice(i,1);}for(const x of op[3])if(!L.some(y=>y.id===x.id))L.push(mpClone(x));return;}
  if(t==='n'){for(const n of op[2]){const i=L.findIndex(x=>x&&x.name===n);if(i>=0)L.splice(i,1);}for(const x of op[3])if(!L.some(y=>y&&y.name===x.name))L.push(mpClone(x));return;}
  if(t==='l'){for(const d of op[2]){const j=mpKeyOf(d),i=L.findIndex(x=>mpKeyOf(x)===j);if(i>=0)L.splice(i,1);}for(const x of op[3])if(mpObj(x)||typeof x==='string'&&!MP_UNIQ.has(k)||!L.includes(x))L.push(mpClone(x));}}
// 겹친 사람 합치기: 재야에 같은 사람이 둘 이상이면 하나로, 두 나라가 같은 달에 함께 데려간 사람은 먼저 온 쪽에만 남긴다
function roninMerge(){const S=new Map(),out=[];for(const p of G.ronin||[]){const k=p.name+'|'+p.sprite,q=S.get(k);if(!q){S.set(k,p);out.push(p);continue;}if(p.found&&!q.found){q.found=true;q.location=p.location;q.rid=p.rid;}q.bond=Math.max(q.bond||0,p.bond||0)||q.bond;}const n=(G.ronin||[]).length-out.length;if(n)G.ronin=out;return n;}
function twinMerge(){const S=new Map();let n=0;for(const o of G.officers.slice().sort((a,b)=>a.id-b.id)){if(o.status!=='active'||o.king)continue;const k=[o.name,o.sprite,o.age,o.role].join('|'),q=S.get(k);if(!q){S.set(k,o);continue;}if(isMeAny(o.id)||isMeAny(q.id))continue;for(const r of G.regions)if(r.governor===o.id)r.governor=null;for(const m of G.marches)m.officers=(m.officers||[]).filter(x=>x!==o.id);logTo([o.nation],`👤 ${cJo(o.name,'은','는')} ${o.nation===q.nation?'한 사람이 두 번 적혀 있어 명부를 바로잡았다':`${q.nation}의 부름에 먼저 답해 그리로 갔다`}.`,'event');G.officers=G.officers.filter(x=>x!==o);n++;}return n;}
{const _et=endTurn;endTurn=async function(){try{roninMerge();if(MPX.on)twinMerge();}catch(e){console.error(e);}return _et.apply(this,arguments);};}
function mpApply(root,ops){for(const op of ops)try{mpApplyOne(root,op);}catch(e){console.error('op',op,e);}}
const mpSharedOf=()=>{const o={};for(const k of MP_SHARED)if(G[k]!==undefined)o[k]=G[k];return o;};
function mpRebase(){installAP();/* 나라 보물을 도읍 보물고로 옮기는 일을 모두가 같은 때에 한다 (따로 하면 둘로 늘어난다) */for(const n in G.nations)if(G.nations[n]&&G.nations[n].items&&G.nations[n].items.length)try{treasury(n);}catch(e){}MP.base=mpClone(mpSharedOf());}
// 나라가 새로 생기거나 바뀌었을 때 딸린 것들을 다시 잇는다
function mpRebind(){for(const [n,d] of Object.entries(G.customNations||{})){NATIONS[n]=d;if(!NATION_IDS.includes(n))NATION_IDS.push(n);}bindAll();installAP();if(typeof MV!=='undefined')MV.overlayKey='';}
// 내 쪽에서 달라진 것 보내기
function mpFlush(){if(!MP.on||!MP.base||!G)return 0;const ops=mpDiff();if(!ops.length)return 0;const j=mpClone(ops);mpApply(MP.base,j);MP.lastOps=ops.length;mpSend('all',{t:'ops',ops:j});return ops.length;}
function mpGotOps(ops,from){if(!G||!MP.base)return;if(MP.phase==='month'){if(MP.host)mpApply(G,ops);return;}/* 달을 계산하는 중: 끝나면 세계 전체를 나눠 주므로 넘겨주지 않는다 */const mine=mpDiff();/* 아직 못 보낸 내 변화는 그대로 두고 */if(mine.length){const j=mpClone(mine);mpApply(MP.base,j);mpSend('all',{t:'ops',ops:j});}
  const nat=G.nations&&Object.keys(G.nations).length;mpApply(G,ops);mpApply(MP.base,ops);if(ops.some(o=>o[0][0]==='customNations'||o[0][0]==='nations'&&(o[0].length<=2||o[0][2]==='capital'))||nat!==Object.keys(G.nations).length)mpRebind();
  if(ops.some(o=>o[0][0]==='regions'&&(o[0][2]==='owner'||o[0].length<3))&&typeof MV!=='undefined')MV.overlayKey='';MP.dirty=true;}

// ---------- 출정한 군대 맞붙이기 ----------
// 내 싸움끼리는 차례로, 서로 다른 사람의 싸움은 동시에. 자리를 바꿔 앉는 동안 다른 계산이 끼지 않게 줄을 세운다
let MP_LOCK=Promise.resolve();
function mpLock(){let free;const p=new Promise(r=>free=r),w=MP_LOCK;MP_LOCK=w.then(()=>p);return w.then(()=>free);}
async function mpMarches(L,runner,notify){MP.wars=mpLive().map(()=>({left:0,all:0}));
  const who=m=>{const t=R(m.to);return [...new Set([mpWarSeat(m.nation,m),mpWarSeat(m.foe||t.owner,m)].filter(i=>i>=0))];};
  // 같은 나라 사람이 둘 이상 몸소 낀 싸움은 함께 치른다
  const crew=m=>{const C=[];for(const i of who(m)){const n=mpSeatVal(i,'player'),L=mpSeatsOf(n).filter(j=>mpWarIn(j,n,m));for(const j of L.length>1?L:[i])if(!C.includes(j))C.push(j);}return C;};
  const Q=mpLive().map(()=>[]),both=[],rest=[];for(const m of L){const w=who(m);if(crew(m).length>1)both.push(m);else if(w.length===1)Q[mpLive().indexOf(w[0])].push(m);else rest.push(m);}
  // 내 인물이 끼인 싸움부터
  for(const q of Q)q.sort((a,b)=>{const k=m=>{const i=who(m)[0],me=OFF(mpSeatVal(i,'me'));return me&&(m.officers.includes(me.id)||me.location===m.to&&R(m.to).owner===mpSeatVal(i,'player'))?0:1;};return k(a)-k(b);});
  const run=async(m)=>{let free=await mpLock();const w=who(m),seat=w.length?w[0]:-1,all=[...new Set([...mpSeatsOf(m.nation),...mpSeatsOf(m.foe||R(m.to).owner)])];let was=MP_CUR;const enter=()=>{was=MP_CUR;if(seat<0)mpWorldOpen();mpGo(seat);},leave=()=>{mpGo(was);if(seat<0){delete G.nations['@'];mpWorldNews();}};
    let sp=null,rs=null;enter();const old=new Set(G.log||[]);try{await resolveMarch(m,async spec=>{leave();free();let r;try{r=await mpBattle(spec,who(m),runner);sp=spec;rs=r;}finally{free=await mpLock();enter();}return r;},notify);}catch(e){console.error(e);}finally{const news=(G.log||[]).filter(x=>!old.has(x)&&!/^📣 명성/.test(x.s));for(const i of all)if(i!==MP_CUR&&news.length)mpAsSeat(i,()=>{G.log=news.map(x=>({...x})).concat(G.log||[]);if(sp&&rs)battleFame(sp,rs);});leave();free();}};
  mpLive().forEach((s,j)=>{MP.wars[j]={seat:s,left:Q[j].length,all:Q[j].length};});mpWarNews();
  await Promise.all(Q.map(async(q,j)=>{for(const m of q){await run(m);MP.wars[j].left--;mpWarNews();}}));
  for(const m of both){MP.vs={s:crew(m),at:null,co:who(m).length<2};mpWarNews();await run(m);}MP.vs=false;for(const m of rest)await run(m);mpWarNews();}
