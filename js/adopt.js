/* ============================================================================
   입양: 장수가 세상을 떠나 홀로 남은 아이를 거둔다
   - 홀로 남은 아이: 세상을 떠난 신하(왕 제외)의 열여섯 살 안 된 아이. 다른 부모가 벼슬하는 인물로 살아 있으면 그 사람이 키운다
   - 자택(사저)에서, 배우자가 있고 부부 사이가 서먹하지 않을 때 (친밀 25부터) 거둘 수 있다. 행동력 2 · 금전 100
   - 아이.adopt={id:친아버지, name, turn}, 아이.bio=친아버지에게서 받은 능력 몫. 그 뒤로는 내 아이와 똑같이 자란다 (kids.js · spouse.js)
   - 아무도 거두지 않으면 여섯 달 뒤부터 다른 신하가 거두기도 하고, 열여섯이 되면 스스로 벼슬길에 나선다
   ============================================================================ */
const ADOPT={ap:2,gold:100,aff:25,max:8,wait:6};
const parWord=p=>p&&p.sprite!=null&&isF(p)?'어머니':'아버지';
const adoptAge=c=>G.year-c.born;
// 아이가 지금 어느 나라에 있나: 아버지의 나라, 그 나라가 사라졌으면 살던 고을의 주인
const adoptNation=p=>G.nations[p.nation]&&G.nations[p.nation].alive?p.nation:p.location&&R(p.location)?R(p.location).owner:null;
const adoptMum=p=>{const x=p.spouse&&mateOff(p.spouse);return x&&x.status!=='dead'?x:null;};
function orphansOf(n){const L=[];for(const p of G.officers){if(p.status!=='dead'||p.king||!p.children||!p.children.length||adoptNation(p)!==n)continue;if(adoptMum(p))continue;p.children.forEach((c,i)=>{if(!c.id&&!c.joined&&!c.wed&&adoptAge(c)>=0&&adoptAge(c)<16)L.push({p,c,i});});}return L;}
function adoptErr(me){if(!me||me.status!=='active')return '지금은 거둘 수 없습니다';if(!me.spouse)return '배우자가 있어야 아이를 거둘 수 있습니다';if(!kidHere())return '길 위에서는 거둘 수 없습니다';if(affOf(me.spouse,me)<ADOPT.aff)return `${me.spouse.name}과의 친밀이 ${ADOPT.aff}은 되어야 합니다`;if((me.children||[]).filter(c=>!c.id&&!c.joined&&!c.wed).length>=ADOPT.max)return `집에 아이가 ${ADOPT.max}명이나 있습니다`;const N=G.nations[me.nation];if(usesAP(me.nation)&&N.ap<ADOPT.ap)return `행동력이 ${ADOPT.ap} 필요합니다`;return '';}
// 데려온다 (컴퓨터 신하도 같이 쓴다)
function adoptMove(me,p,c,own){kidGene(p,c);c.bio=kidBonus(p,c);c.adopt={id:p.id,name:p.name,turn:G.turn,old:c.name};if(p.died&&p.died.by)c.adopt.by=p.died.by;delete c.mother;c.fond=Math.max(c.fond||0,5);
  if(own){const sur0=surOf(c.name,p.nation),sep0=nameSep(p.nation),given=c.name.slice(sur0.length+(c.name.startsWith(sur0+sep0)?sep0.length:0))||c.name;let nm=childSur(me)+nameSep(me.nation)+given;for(let k=0;k<20&&(me.children||[]).some(x=>x.name===nm);k++)nm=childSur(me)+nameSep(me.nation)+(c.fem?femGiven(me.nation):maleGiven(me.nation));c.name=nm;}
  if(!me.king&&c.role==='왕자')c.role='장군';else if(me.king)c.role='왕자';/* 후계자로 정해 둔 아이의 자리(순번)가 밀리지 않게 */const heirs=[];for(const n in G.nations){const m=/^k(\d+)\.(\d+)$/.exec(G.nations[n].heir||''),q=m&&OFF(+m[1]);if(q&&(q===me||q===p)&&q.children&&q.children[+m[2]])heirs.push([n,q.children[+m[2]]]);}
  p.children=p.children.filter(x=>x!==c);(p.given=p.given||[]).push({name:c.adopt.old,born:c.born,to:me.id});(me.children=me.children||[]).push(c);me.children.sort((a,b)=>a.born-b.born);
  for(const [n,k] of heirs){const q=me.children.includes(k)?me:p;G.nations[n].heir=`k${q.id}.${q.children.indexOf(k)}`;}
  for(const x of kinOf(p))if(x.status==='active'&&x!==me)addBond(me,x,8);return c;}
async function adoptAsk(pid,name,born){const me=meOf(),p=OFF(pid),c=p&&(p.children||[]).find(x=>x.name===name&&x.born===born),e=adoptErr(me,c);if(e)return toast(e);if(!c||!orphansOf(me.nation).some(x=>x.c===c))return toast('이미 다른 집에서 거두었습니다');
  const loc=R(me.location).owner===me.nation?me.location:(capOf(me.nation)||{}).id;if(!loc||(R(loc).gold||0)<ADOPT.gold)return toast(`창고에 금전 ${ADOPT.gold}이 있어야 합니다`);
  const sur0=surOf(c.name,p.nation),sep0=nameSep(p.nation),given=c.name.slice(sur0.length+(c.name.startsWith(sur0+sep0)?sep0.length:0))||c.name,nw=childSur(me)+nameSep(me.nation)+given,w=me.spouse||null,same=nw===c.name;
  const v=await ask('🏠 아이를 거두시겠습니까?',`<div class="nd-head"><span class="kid-ic">${uic(adoptAge(c)<3?'kidBorn':c.fem?'kidGirl':'kidSon')}</span><div><b style="font-size:17px">${esc(c.name)}</b> <small class="muted">${c.fem?'딸':'아들'} · ${adoptAge(c)}세</small> ${kidLine(p,c)}<br><small class="muted">${esc(p.name)}의 아이${p.died?` · ${parWord(p)}는 ${esc(p.died.why)}`:''}</small></div></div>
    <p>${w?esc(cJo(w.name,'과','와'))+' 함께 ':'홀로 '}이 아이를 ${me.king?'왕실에서':'집에서'} 키웁니다. 아이는 친부모에게서 받은 재주를 지닌 채, 내 자식과 똑같이 자라 장성하면 벼슬길에 나설 수 있습니다.</p><p class="small muted">행동력 ${ADOPT.ap} · 금전 ${ADOPT.gold}. 세상을 떠난 ${esc(p.name)}의 피붙이들이 고마워합니다 (친밀 +8).${me.king?' 왕의 자식이 되므로 태자로도 세울 수 있습니다.':''}</p>`,[{label:'그만두기',value:0},{label:same?`${c.name}${josaFit(c.name.slice(-1),'(으)로')} 거둔다`:`본디 이름 「${c.name}」 그대로`,value:'keep',...(same?{cls:'primary'}:{})},...(same?[]:[{label:`내 성을 주어 「${nw}」${josaFit(nw.slice(-1),'(으)로')}`,value:'own',cls:'primary'}])]);if(!v)return;
  const e2=adoptErr(me,c);if(e2)return toast(e2);const N=G.nations[me.nation];if(usesAP(me.nation))N.ap-=ADOPT.ap;R(loc).gold-=ADOPT.gold;adoptMove(me,p,c,v==='own');if(w)addAff(w,me,3);me.pub=clampN(pubOf(me)+2,0,100);
  const m=`🏠 ${cJo(me.name,'이','가')} ${w?cJo(w.name,'과','와')+' 뜻을 모아 ':''}${p.name}의 ${c.fem?'딸':'아들'} ${cJo(c.adopt.old,'을','를')} 거두어 ${c.fem?'양녀':'양자'}로 삼았다${v==='own'&&!same?` (새 이름 ${c.name})`:''}.`;logMsg(m,'big');toast(m,4500);if(typeof actSfx==='function')actSfx('talk');refreshAll();if(UI.place==='home')renderPlace();}
function adoptHTML(){const me=meOf();if(!me||isWander())return '';const L=orphansOf(me.nation).sort((a,b)=>(b.p.died?b.p.died.t:-1)-(a.p.died?a.p.died.t:-1)||a.c.born-b.c.born);
  const row=({p,c})=>{const e=adoptErr(me,c);return `<div class="wd-m adp"><div class="line" style="gap:8px;align-items:center;flex-wrap:nowrap"><span class="kid-ic">${uic(adoptAge(c)<3?'kidBorn':c.fem?'kidGirl':'kidSon')}</span><span><b>${esc(c.name)}</b> <span class="tag">${c.fem?'딸':'아들'}</span> <small class="muted">${adoptAge(c)}세</small> ${kidLine(p,c)}<br><small class="muted">${esc(p.name)}의 아이${p.died?` · ${esc(yrT(p.died.y))}년 ${parWord(p)}가 ${esc(p.died.why)}`:''} · 📍 ${esc((R(nurAt(p))||{}).displayName||'')} 탁아소 · 친밀 ${nurB(c)}</small>${e?`<br><small style="color:#ffb38a">${esc(e)}</small>`:''}</span></div><button class="small primary" ${e?`disabled title="${esc(e)}"`:''} onclick="adoptAsk(${p.id},'${esc(c.name)}',${c.born})">거두기</button></div>`;};
  return `<div class="cmd adopt"><h4>🏠 입양<span class="small">행동력 ${ADOPT.ap} · 금전 ${ADOPT.gold}</span></h4><p class="small muted">세상을 떠난 신하의 자녀 가운데 돌봐 줄 이가 없는 아이를 거두어 키웁니다. 「민생 → 탁아소」에서 아이와 친해지면 더 쉽게 거둘 수 있습니다.</p>${L.length?`<div class="wd-list">${L.slice(0,12).map(row).join('')}</div>${L.length>12?`<small class="muted">그 밖에 ${L.length-12}명</small>`:''}`:'<p class="small">지금 거둘 수 있는 아이가 없습니다.</p>'}</div>`;}

/* ---------- 능력: 친부모에게서 받은 몫 6할 반 + 새 부모 3할 반 + 함께 보낸 시간 ---------- */
{const _kb=kidBonus;kidBonus=function(p,c){const b=_kb.apply(this,arguments);if(!c||!c.adopt||!c.bio)return b;for(const k in b){const e=Math.round((c.edu||{})[k]||0);b[k]=Math.round((b[k]-e)*.35+(c.bio[k]||0)*.65)+e;}return b;};}
{const _kl=kidLine;kidLine=function(p,c){const h=_kl.apply(this,arguments);return c&&c.adopt?`<span class="tag blue" title="친${parWord(OFF(c.adopt.id))} ${esc(c.adopt.name)}${c.adopt.old!==c.name?' · 본디 이름 '+esc(c.adopt.old):''}">${c.fem?'양녀':'양자'}</span> ${h}`:h;};}

/* ---------- 누가 어떻게 세상을 떠났나 ---------- */
{const _k=kill;kill=function(o,why,by){const fresh=o&&!o.died;if(fresh)o.died={t:G.turn,y:G.year,m:G.month,a:o.age,why:String(why||'세상을 떠났다'),by:by||null};const r=_k.apply(this,arguments);if(fresh&&o.status!=='dead')delete o.died;/* 신물이 살려 낸 사람 */return r;};}
{const _ca=captiveAct;captiveAct=function(o,act,by){const r=_ca.apply(this,arguments);if(o&&act==='kill'&&o.status==='dead'&&!o.died)o.died={t:G.turn,y:G.year,m:G.month,a:o.age,why:`${by||G.player}에 사로잡혀 처형되었다`,by:by||G.player};return r;};}

/* ---------- 달마다 ---------- */
function adoptMonthly(){const seen=new Map();
  // 둘이 같은 달에 같은 아이를 거두었으면 먼저 거둔 집에 둔다 (여럿이 할 때)
  for(const o of G.officers)for(const c of o.children||[])if(c.adopt){const k=c.adopt.id+'|'+c.adopt.old+'|'+c.born;if(seen.has(k)&&!c.id){o.children=o.children.filter(x=>x!==c);logTo(o.nation,`🏠 ${c.adopt.name}의 아이는 다른 집에서 먼저 거두었다.`,'event');}else seen.set(k,o);}
  for(const p of G.officers){// 새로 홀로 남은 아이를 알린다
    if(p.status==='dead'&&!p.orpT){p.orpT=G.turn||1;const n=adoptNation(p);if(!n||p.king)continue;const L=orphansOf(n).filter(x=>x.p===p);if(L.length&&isHuman(n))logTo(n,`🕯 ${cJo(p.name,'이','가')} 세상을 떠나 ${L.map(x=>`${x.c.fem?'딸':'아들'} ${x.c.name}(${adoptAge(x.c)}세)`).join('·')}만 홀로 남아 ${(R(nurAt(p))||{}).displayName||''} 탁아소에서 지내게 되었다.`,'big');}
    // 장성한 양자·양녀: 친형제와 이어지고, 아버지를 죽인 나라를 잊지 않는다
    for(const c of p.children||[])if(c.adopt&&c.id&&!c.adopt.done){c.adopt.done=1;const o=OFF(c.id),bp=OFF(c.adopt.id);if(!o)continue;if(bp){for(const s of bp.children||[])if(s.id)linkKin(o,OFF(s.id));for(const x of kinOf(bp))linkKin(o,x);for(const q of G.officers)for(const s of q.children||[])if(s!==c&&s.id&&s.adopt&&s.adopt.id===bp.id)linkKin(o,OFF(s.id));}if(c.adopt.by&&G.nations[c.adopt.by]&&c.adopt.by!==o.nation)grudge(o,c.adopt.by,25);addBond(p,o,20);}}
  // 아무도 거두지 않은 아이
  for(const p of G.officers){if(p.status!=='dead'||p.king||!p.orpT||!(p.children||[]).length)continue;const n=adoptNation(p);if(!n||n==='중립'||adoptMum(p))continue;
    for(const c of p.children.slice()){if(c.id||c.joined||c.wed)continue;const a=adoptAge(c);if(a<16&&nurLoved(c))continue;/* 정을 붙인 사람이 있으면 다른 집에서 데려가지 않는다 */if(a>=16){if(realNation(n)){const nn=p.nation,lo=p.location;p.nation=n;if(!R(lo)||R(lo).owner!==n)p.location=(capOf(n)||{}).id;try{joinChild(p,c);}finally{p.nation=nn;p.location=lo;}const o=c.id&&OFF(c.id);if(o&&p.died&&p.died.by&&p.died.by!==n&&G.nations[p.died.by])grudge(o,p.died.by,30);}else c.joined=true;continue;}
      if(G.turn-p.orpT<ADOPT.wait||Math.random()>.08)continue;const T=officersOf(n).filter(o=>o.status==='active'&&!o.king&&!isMeAny(o.id)&&o.spouse&&o.age>=24&&o.age<=58&&(o.children||[]).length<3).map(o=>({o,v:bondOf(o,p)+(kinOf(p).includes(o)?60:0)+(personaOf(o)==='warm'?20:0)+Math.random()*25})).sort((x,y)=>y.v-x.v)[0];
      if(T){adoptMove(T.o,p,c,false);logTo(n,`🏠 ${cJo(T.o.name,'이','가')} 세상을 떠난 ${p.name}의 ${c.fem?'딸':'아들'} ${cJo(c.name,'을','를')} 거두어 키우기로 했다.`,'event');}}}}
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);if(worldPass())try{adoptMonthly();}catch(e){console.error(e);}return r;};}
// 옛 저장: 이미 세상을 떠난 사람은 알리지 않는다
{const _lg=loadGame;loadGame=function(){const r=_lg.apply(this,arguments);if(r)try{for(const o of G.officers)if(o.status==='dead'&&!o.orpT)o.orpT=Math.max(1,G.turn||1);}catch(e){console.error(e);}return r;};}
