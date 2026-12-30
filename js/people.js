/* ==========================================================================
   사람을 잇는 일
   1) 적국에 갇힌 우리 사람을 몸값으로 데려오기
   2) 첩보로 알게 된 다른 나라 인물에게 밀서 보내기
   3) 잃은 고을에 남은 명령 거두기
   4) 역사 가족(연개소문 집안 등)을 예전 저장에도 잇기
   5) 방향키로 이어 고르기 · 명령 비용 표시
   ========================================================================== */
// ---------- 1) 갇힌 우리 사람의 몸값 ----------
const capOurs=n=>G.officers.filter(o=>o.status==='captive'&&o.nation===G.player&&o.captor&&o.captor!==G.player&&o.id!==G.me&&(!n||o.captor===n));
const capFree=by=>by==='중립'||!G.nations[by]||!G.nations[by].alive||!kingOf(by);
function capCost(o){if(o.hostage)return o.hostage.cost;const val=(ST(o,'lead')+ST(o,'war')+ST(o,'int')+ST(o,'pol')+ST(o,'cha'))/5,t=treaty(G.player,o.captor),m=t==='동맹'||t==='속국'?.7:t?1:1.4;return Math.round((150+val*5+(o.fame||0)*2)*m*(o.king?2:1)/10)*10;}
// 풀어 줄 가능성: 약조가 있거나 사이가 좋을수록 높다. 신하이면 왕의 신임도 본다
function capOdds(o){if(o.hostage||capFree(o.captor))return 1;const t=treaty(G.player,o.captor),rel=(G.nations[o.captor].relations||{})[G.player]||0;let p=(t==='동맹'||t==='속국'?.9:t?.7:.3)+rel/250-(o.king?.2:0)+(o.ransomTry||0)*.05;
  if(!isKing())p*=clampN(.55+((G.favor==null?50:G.favor))/130,.4,1);return clampN(p,.05,.98);}
function capBuyWhy(o){const N=G.nations[G.player],cap=capOf(G.player);if(!cap)return '도읍이 없습니다';if(o.ransomT===G.turn)return '이번 달에는 이미 제안했습니다';if(usesAP(G.player)&&N.ap<apOf('ransom'))return '행동력이 부족합니다';if((cap.gold||0)<capCost(o))return `도읍 금전이 모자랍니다 (지금 ${fmt(cap.gold||0)})`;return '';}
function capRow(o){const w=capBuyWhy(o);return `<div class="wd-m cap-buy"><div class="line" style="gap:8px">${portraitHTML(o,38)}<span><b>${esc(o.name)}</b> <small class="muted">${esc(o.role)} · ${o.age}세${o.hostage?' · 인질':''}</small><br><small class="muted">${esc(o.captor)} ${esc(capWhere(o))}에 갇힘${o.capMonths?` · ${o.capMonths}달째`:''}</small></span></div><button class="small primary" data-cb="${o.id}" title="${esc(w||'')}">💰 몸값 ${fmt(capCost(o))} <small>될 듯 ${Math.round(capOdds(o)*100)}%</small></button></div>`;}
function capBind(box,back){box.querySelectorAll('[data-cb]').forEach(b=>b.onclick=()=>capBuyAsk(+b.dataset.cb,back));}
async function capBuyAsk(id,back){const o=OFF(id);if(!o||o.status!=='captive')return;const why=capBuyWhy(o),t=treaty(G.player,o.captor),rel=Math.round((G.nations[o.captor]&&G.nations[o.captor].relations[G.player])||0);
  const v=await ask('💰 몸값 치르기',`<div class="nd-head">${portraitHTML(o,56)}<div><b>${esc(o.name)}</b> <small class="muted">${esc(o.role)} · ${o.age}세</small><div class="small">${esc(o.captor)} ${esc(capWhere(o))}에 갇혀 있습니다</div></div></div>
    <p>금전 <b class="cst g">${fmt(capCost(o))}</b> · 행동력 <b class="cst a">${apOf('ransom')}</b>을 들여 풀어 달라고 청합니다. 받아들일 가능성 <b>${Math.round(capOdds(o)*100)}%</b></p>
    <p class="small muted">${capFree(o.captor)?'호족들은 몸값만 받으면 풀어 줍니다.':`두 나라는 지금 ${t?treatyLabel(o.captor):'약조가 없고'} 관계 ${rel}입니다. 약조를 맺고 사이가 좋을수록 잘 풀어 주고 값도 내려갑니다.`} 거절당하면 금전은 쓰지 않습니다.${isKing()?'':' 신하는 왕에게 청하는 것이라 왕의 신임도 봅니다.'}</p>${why?`<p class="red small">${esc(why)}</p>`:''}`,
    why?[{label:'닫기',value:0}]:[{label:'그만두기',value:0},{label:'💰 몸값을 치른다',value:1,cls:'primary'}]);
  if(v){const res=capBuy(id);toast(res.msg,4500);logMsg(res.msg,res.ok?'big':'war');resSfx(res,'deal');refreshAll();}if(back&&(v||$('modal').hidden))back();}
function capBuy(id){const o=OFF(id);if(!o||o.status!=='captive')return {ok:false,msg:'갇혀 있지 않습니다'};const w=capBuyWhy(o);if(w)return {ok:false,msg:w};
  if(o.hostage&&isKing())return payHostage(id);const N=G.nations[G.player],cost=capCost(o),p=capOdds(o),by=o.captor,cap=capOf(G.player);o.ransomT=G.turn;if(usesAP(G.player))N.ap-=apOf('ransom');
  if(Math.random()>=p){o.ransomTry=(o.ransomTry||0)+1;return {ok:false,msg:`${cJo(by,'이','가')} ${o.name}의 몸값을 받지 않았다. 다음 달에 다시 청할 수 있다.`};}
  cap.gold-=cost;const bc=!capFree(by)&&capOf(by);if(bc)bc.gold=(bc.gold||0)+cost;if(G.nations[by]&&by!=='중립')G.nations[by].relations[G.player]=clampN((G.nations[by].relations[G.player]||0)+3,-100,100);
  capHome(o);const me=meOf();if(me)addBond(me,o,12);o.loyalty=Math.min(100,Math.max(70,o.loyalty+10));return {ok:true,msg:`💰 몸값 금전 ${fmt(cost)}을 치르고 ${cJo(o.name,'을','를')} ${by}에서 데려왔다.`};}
function capHome(o){const cap=capOf(G.player);o.status='active';o.captor=null;o.hostage=null;o.capMonths=0;o.ransomTry=0;o.travel=false;o.marching=false;o.nation=G.player;if(cap)o.location=cap.id;const rs=ranksOf(G.player);if(!o.king&&(!o.rank||!rs.some(x=>x.id===o.rank)))o.rank=rs[rs.length-1].id;G.captives=(G.captives||[]).filter(x=>x!==o.id);}
// 외교 창 · 외교 목록 · 옆 칸: 갇힌 우리 사람과 몸값 단추
{const _nd=nationDiplo;nationDiplo=function(n){_nd.apply(this,arguments);const box=$('modal-box');if(!box||$('modal').hidden)return;box.querySelectorAll('[data-rs]').forEach(b=>{const row=b.closest('.wd-m'),nm=row&&row.querySelector('b'),o=nm&&capOurs(n).find(x=>x.name===nm.textContent);if(!o||row.querySelector('[data-cb]'))return;const w=document.createElement('div');w.className='line';w.style.gap='6px';b.replaceWith(w);w.innerHTML=`<button class="small primary" data-cb="${o.id}">💰 몸값 ${fmt(capCost(o))} <small>될 듯 ${Math.round(capOdds(o)*100)}%</small></button>`;w.appendChild(b);});capBind(box,()=>nationDiplo(n));};}
{const _dd=diploDialog;diploDialog=function(){_dd.apply(this,arguments);const L=capOurs(),t=document.querySelector('#modal-box .grid-table');if(!L.length||!t)return;const d=document.createElement('div');d.className='cmd';d.innerHTML=`<h4>⛓ 적국에 갇힌 우리 사람 ${L.length}명</h4>${L.map(capRow).join('')}`;t.before(d);capBind(d,()=>diploDialog());};}
{const _sd=sideDiploHTML;sideDiploHTML=function(n){let h=_sd.apply(this,arguments);const L=capOurs(n);if(!L.length)return h;setTimeout(()=>{const s=$('side');if(s)capBind(s);},0);return h+`<div class="card sd-cap"><h3>⛓ ${n==='중립'?'이 땅 호족':esc(n)}에게 갇힌 우리 사람</h3>${L.map(capRow).join('')}</div>`;};}

// ---------- 2) 밀서 ----------
// 아는 사람: 첩보·내통으로 이름을 알게 됐거나 전부터 사귄 사람
function letterKnown(o){return bondOf(meOf(),o)>=8||o.traitorTo===G.player||Object.values(G.intel||{}).some(s=>s&&(s.officers||[]).includes(o.id))||!!(R(o.location)&&intelOf(o.location).level==='live');}
const letterFor=o=>{const me=meOf();return !!(me&&o&&o!==me&&!o.ron&&o.status==='active'&&o.nation&&o.nation!==G.player&&o.nation!=='중립'&&o.nation!=='재야'&&G.nations[o.nation]&&letterKnown(o));};
const letterGold=p=>20+(p&&p.gold||0);
function letterRisk(o){const r=R(o.location),me=meOf();return clampN(.1+(r?r.order/700:.05)-(hasSkill(me,'spy')?.08:0)-ST(me,'int')/900+(treaty(G.player,o.nation)?-.05:.03),.02,.35);}
function letterOdds(o){const me=meOf(),b=bondOf(me,o);if(o.king||b<35)return 0;return clampN(.05+(65-o.loyalty)/110+(b-30)/110+(ST(me,'cha')-60)/220+(typeof compat==='function'?compat(me,o)*.05:0)+(hasSkill(me,'spy')?.08:0)-grudgeOf(o,G.player)/150-(o.famous?.06:0),.02,.75);}
function letterWhy(o,k){const me=meOf(),N=G.nations[G.player],p=PRESENTS[k];if(!me||me.status!=='active')return '지금은 보낼 수 없습니다';if(me.travel||me.marching)return '길 위에서는 밀서를 보낼 수 없습니다';if(o.letT===G.turn)return '이번 달에는 이미 보냈습니다';if(usesAP(G.player)&&N.ap<=0)return '행동력이 없습니다';const e=at(me.location,()=>N.gold<letterGold(p)?'금전이 모자랍니다':'');if(e)return e;if(p&&p.silk&&(N.silk||0)<p.silk)return '비단이 모자랍니다';return '';}
function letterSend(id,k){const o=OFF(id),me=meOf(),N=G.nations[G.player],p=PRESENTS[k];if(!letterFor(o))return {ok:false,msg:'밀서를 보낼 수 없는 인물입니다'};const w=letterWhy(o,k);if(w)return {ok:false,msg:w};if(k==='join'&&!letterOdds(o))return {ok:false,msg:'아직 그런 말을 꺼낼 사이가 아닙니다'};
  if(usesAP(G.player))N.ap--;at(me.location,()=>{N.gold-=letterGold(p);});if(p&&p.silk)N.silk-=p.silk;o.letT=G.turn;gainExp(me,1,'cha');const caught=Math.random()<letterRisk(o),b0=bondOf(me,o),land=o.nation;let msg='',ok=true;
  const seen=()=>{G.nations[land].relations[G.player]=clampN((G.nations[land].relations[G.player]||0)-6,-100,100);o.loyalty=Math.max(0,o.loyalty-3);return ` 그러나 밀서가 ${land} 관리의 손에 들어가 두 나라 사이가 나빠졌다.`;};
  if(k==='join'){if(Math.random()<letterOdds(o)){const r=R(o.location);addMerit(me,4);if(r&&r.governor===o.id){o.traitorTo=G.player;msg=`✉ ${land}의 태수 ${cJo(o.name,'이','가')} 답장을 보내왔다 — 우리와 몰래 통하기로 했다!`;}
      else{for(const g of G.regions)if(g.governor===o.id)g.governor=null;if(typeof kinDefect==='function')kinDefect(o,land);o.nation=G.player;o.loyalty=rint(65,82);o.traitorTo=null;o.busy=true;const rs=ranksOf(G.player);o.rank=isWander()?null:rs[Math.floor(rs.length*.6)].id;const h=R(me.location);o.location=h&&(h.owner===G.player||isWander())?h.id:capOf(G.player).id;G.nations[land].relations[G.player]=clampN((G.nations[land].relations[G.player]||0)-8,-100,100);msg=`✉ 밀서를 받은 ${land}의 ${cJo(o.name,'이','가')} 밤길을 달려 우리에게 왔다!`;}
      addBond(me,o,6);return {ok:true,msg,big:true};}
    addBond(me,o,-2);ok=false;msg=`✉ ${o.name}의 답장: “말씀은 고마우나 아직은 따를 수 없소.”`;return {ok,said:true,msg:msg+(caught?seen():'')};}
  const c=typeof compat==='function'?compat(me,o):0,g=Math.max(1,Math.round((3+ST(me,'cha')/22+(p?p.base*(p.likes===o.role?1.4:1)*.9:0)+c*2)*rnd(.85,1.15)-(grudgeOf(o,G.player)>20?3:0)));addBond(me,o,g);const d=bondOf(me,o)-b0;
  msg=`✉ ${land}의 ${o.name}에게 ${p?cJo(p.name,'을','를')+' 얹어 ':''}밀서를 보냈다. ${pick(c>0?['“글에서 벗의 마음이 느껴지오.”','“언젠가 술잔을 나누고 싶소.”']:c<0?['“뜻은 알겠소.” 짧은 답이 왔다.','“조심해서 보내시오.”']:['“먼 곳에서 온 글, 반갑게 읽었소.”','“안부를 물어 주니 고맙소.”'])} 친밀 +${d} (${bondOf(me,o)})`;return {ok:true,msg:msg+(caught?seen():'')};}
function letterDialog(id){const o=OFF(id),me=meOf();if(!letterFor(o))return toast('밀서를 보낼 수 없는 인물입니다');const b=bondOf(me,o),N=G.nations[G.player],j=letterOdds(o),r=R(o.location),gov=r&&r.governor===o.id,ap=usesAP(G.player)?' · 행동력 1':'',row=(k,ic,t,cost,d)=>{const w=letterWhy(o,k)||(k==='join'&&!j?(o.king?'왕은 꾈 수 없습니다':'친밀 35가 되면 보낼 수 있습니다'):'');return `<button class="lt-r" data-lt="${k}" ${w?'disabled':''}><span class="lt-i">${ic}</span><span><b>${t}</b><small>${w?`<span class="red">${esc(w)}</span>`:d}</small></span><span class="lt-c">${costMark(cost+ap)}</span></button>`;};
  modal(`<div class="det"><h2>✉ 밀서 보내기</h2><div class="nd-head">${natFace(portraitHTML(o,64),o.nation)}<div><b style="font-size:18px">${esc(o.name)}</b> <small class="muted">${esc(o.nation)} · ${o.king?'왕':gov?'태수':esc(o.role)} · ${o.age}세</small><br><span class="small">나와 친밀 <b>${b}</b> ${typeof personaTag==='function'?personaTag(o)+' '+compatTag(me,o):''}</span><br><small class="muted">들킬 위험 약 ${Math.round(letterRisk(o)*100)}% · 들키면 두 나라 사이가 나빠집니다</small></div></div>
    <div class="lt-l">${row('hi','✉','안부를 묻는다','금전 20','글로 마음을 전합니다 · 친밀이 조금 오릅니다')}${Object.entries(PRESENTS).map(([k,p])=>row(k,'🎁',`${p.name}${cJo(p.name,'과','와').slice(p.name.length)} 함께 보낸다`,p.gold?'금전 '+letterGold(p):`금전 ${letterGold(p)} · 비단 ${p.silk}`,p.likes?`${p.likes}가 특히 좋아합니다${p.likes===o.role?' — 이 사람에게 잘 맞습니다':''}`:'친밀이 오릅니다')).join('')}
      ${row('join','🤝',gov?'몰래 통하자고 청한다':'우리에게 오라고 청한다','금전 20',`될 듯 ${Math.round(j*100)}% · ${gov?'넘어오면 그 고을이 늘 보이고, 우리가 치면 성문을 엽니다':'넘어오면 우리 인물이 됩니다'}`)}</div>
    <div class="modal-btns"><button onclick="officerDetail(${id})">👤 자세히 보기</button><button class="primary" onclick="closeModal()">닫기</button></div></div>`,box=>{box.querySelectorAll('[data-lt]').forEach(x=>x.onclick=()=>{const res=letterSend(id,x.dataset.lt);toast(res.msg,5000);resSfx(res,'gift');if(res.ok||res.said)logMsg(res.msg,res.big?'big':'event');refreshAll();if(letterFor(o))letterDialog(id);else closeModal();});});}
// 작은 메뉴와 인물 창에 밀서 단추
{const _qm=quickMeet;quickMeet=function(id,ev){_qm.apply(this,arguments);const box=$('quick-meet'),o=OFF(id);if(!box||!letterFor(o))return;const b=document.createElement('button');b.innerHTML='✉ 밀서 보내기 <span class="small muted">행동력 1</span>';b.onclick=e=>{e.stopPropagation();closeQuick();letterDialog(id);};box.insertBefore(b,box.querySelector('[data-q="detail"]'));const n=box.querySelector('.qm-note');if(n)n.textContent=`${o.nation}에 있어 만날 수는 없지만 밀서는 보낼 수 있습니다`;const t=parseFloat(box.style.top)||0;box.style.top=Math.max(8,Math.min(t,innerHeight-box.offsetHeight-8))+'px';};}
{const _od=officerDetail;officerDetail=function(id){const r=_od.apply(this,arguments);const box=document.querySelector('#modal-box .modal-btns'),o=OFF(id);if(box&&o){if(letterFor(o)){const b=document.createElement('button');b.textContent='✉ 밀서 보내기';b.onclick=()=>letterDialog(id);box.prepend(b);}
  if(o.status==='captive'&&o.nation===G.player&&o.captor!==G.player&&o.id!==G.me){const b=document.createElement('button');b.className='primary';b.textContent=`💰 몸값 ${fmt(capCost(o))}으로 데려오기`;b.onclick=()=>capBuyAsk(id,()=>officerDetail(id));box.prepend(b);}}return r;};}
// 첩보에 성공하면 누가 있는지 바로 알려 준다
const spyNames=id=>{const s=G.intel&&G.intel[id],L=s?(s.officers||[]).map(OFF).filter(Boolean):[];return L.length?` 머무는 인물 ${L.length}명: ${L.slice(0,4).map(o=>o.name).join('·')}${L.length>4?' 등':''}.`:' 머무는 인물은 없다.';};
{const _sp=spy;spy=function(n,a,id){const r=_sp.apply(this,arguments);if(r.ok&&n===G.player)r.msg+=spyNames(id);return r;};}
// 첩보 칸의 인물 목록
function intelPeople(d,r){const L=(d.officers||[]).map(OFF).filter(o=>o&&o.status!=='dead');return `<div style="margin-top:6px"><b class="small">🧑 체류 인물 ${L.length}명</b>${L.length?' <small class="muted">누르면 밀서를 보낼 수 있습니다</small>':''}</div><div class="olist stay-l">${L.map(o=>`<div class="orow clickable" onclick="quickMeet(${o.id},event)">${portraitHTML(o,36)}<div><b>${esc(o.name)}</b>${o.king?'<span class="tag gold">왕</span>':d.gov===o.id?'<span class="tag">태수</span>':''}${o.traitorTo===G.player?'<span class="tag gold">내통</span>':''}${o.nation===G.player?'<span class="tag gold">우리 편</span>':''}<div class="muted">${esc(o.role)} · 통${o.stats.lead} 무${o.stats.war} 지${o.stats.int} · 충성 ${loyWord(o.loyalty)}${meOf()&&bondOf(meOf(),o)?` · 친밀 ${bondOf(meOf(),o)}`:''}</div></div><span class="stay-go">✉</span></div>`).join('')||'<div class="small muted">이 고을에는 머무는 인물이 없습니다.</div>'}</div>`;}

// ---------- 3) 잃은 고을의 명령 거두기 ----------
function orderSweep(t0){if(!G||!G.regions||isWander())return;const lost=id=>{const r=R(id);return !r||r.owner!==G.player;};
  if(G.order&&lost(G.order.rid)){const od=G.order,nm=R(od.rid)?R(od.rid).displayName:'그 고을',fresh=(G.orderNews||[]).some(x=>x.kind==='new'&&x.od&&x.od.rid===od.rid);G.order=null;G.orderGap=1;G.orderCool=0;
    if(fresh){const M=(G.orderNews||[]).filter(x=>x.kind==='new'&&x.od&&x.od.rid===od.rid).map(x=>x.msg);G.log=G.log.filter(l=>!M.includes(l.s));}
    else logMsg(`📜 ${cJo(nm,'을','를')} 잃어 그곳에서 하던 명령이 거두어졌다.`,'event');if(typeof fundSweep==='function')try{fundSweep();}catch(e){}UI.dirtyLog=true;}
  if(G.orderNews)G.orderNews=G.orderNews.filter(x=>!(x.kind==='new'&&x.od&&lost(x.od.rid)));if(Array.isArray(G.orders))G.orders=G.orders.filter(o=>!o||!o.rid||!lost(o.rid));}
{const _et=endTurn;endTurn=async function(){const r=await _et.apply(this,arguments);try{sstep(()=>orderSweep());}catch(e){console.error(e);}return r;};}
{const _lo=loadGame;loadGame=function(){const r=_lo.apply(this,arguments);if(r)try{orderSweep();if((G.famV||0)<3){histFamilies(true);G.famV=3;}}catch(e){console.error(e);}return r;};}
{const _ng=newGame;newGame=function(){const r=_ng.apply(this,arguments);if(G)G.famV=3;return r;};}

// ---------- 5) 방향키로 이어 고르기 ----------
// 고르는 순간 창을 다시 그려 선택 칸이 초점을 잃던 곳: 같은 칸을 찾아 다시 잡아 준다 (↓를 거듭 누르면 다음 사람)
document.addEventListener('change',e=>{const s=e.target;if(!s||s.tagName!=='SELECT')return;const box=s.closest('#modal-box,.cmd-pop-box,#place-panel,#side')||document,id=s.id,q=[...box.querySelectorAll('select')],i=q.indexOf(s),n=s.options.length;
  setTimeout(()=>{if(s.isConnected)return;const a=document.activeElement;if(a&&a!==document.body&&a.isConnected&&a.tagName!=='BUTTON')return;const host=box.isConnected?box:(box.id&&$(box.id))||document,t=id&&$(id)||[...host.querySelectorAll('select')].filter((x,j)=>j===i&&Math.abs(x.options.length-n)<3)[0];if(t&&t.offsetParent)t.focus({preventScroll:true});},0);},true);

// 비용 글: 「금전 20 · 행동력 1」에서 드는 것만 큼직하게
function costMark(h){return String(h||'').split(' · ').map(x=>{const t=x.replace(/<[^>]*>/g,'').trim(),m=/^(금전|식량|비단|행동력)\s*(?:약\s*)?[\d,.]+(?:\s*[~–-]\s*[\d,.]+)?(?:개|필)?$/.exec(t);return m?`<span class="cst ${({금전:'g',식량:'f',비단:'s',행동력:'a'})[m[1]]}">${x.trim()}</span>`:x;}).join(' · ').replace(/(<\/span>) · (?=<span class="cst)/g,'$1 ');}
