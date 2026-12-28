/* ==========================================================================
   1) 내가 있는 고을 이름(왼쪽 위 ⚑)을 누르면: 그 고을의 우리 인물과 감옥의 포로
   2) 신하인 내가 왕에게 인물을 보내 달라고 청하기
   3) 관전: 지금 맞붙어 싸우는 우리 부대의 정보
   ========================================================================== */
// ---------- 1) 고을 인물 작은 창 ----------
const herePrison=rid=>G.officers.filter(o=>o.status==='captive'&&o.location===rid&&(o.captor===G.player||o.nation===G.player));
function hereLocTag(o,loc){return `<span class="tb-loc ppl-n" title="누르면 ${esc(loc)}에 있는 우리 인물과 감옥의 포로를 봅니다" onclick="event.stopPropagation();herePop(this)">⚑ ${esc(loc)} ▾</span>`;}
function herePop(el){const old=$('ppl-pop');if(old){const same=old.dataset.k==='here';old.remove();if(same)return;}
  const me=meOf(),r=me&&me.location&&R(me.location);if(!r)return;if(typeof closeQuick==='function')closeQuick();
  const L=pplHere(r).sort((a,b)=>(b.id===G.me)-(a.id===G.me)||(b.king?1:0)-(a.king?1:0)||(b.id===r.governor)-(a.id===r.governor)||bondOf(me,b)-bondOf(me,a)),P=herePrison(r.id);
  const abil=o=>`통${ST(o,'lead')} 무${ST(o,'war')} 지${ST(o,'int')} 정${ST(o,'pol')} 매${ST(o,'cha')}`,rk=o=>{const x=rankOf(o);return x?x.name:o.king?'왕':'관등 없음';};
  const row=o=>`<button class="pp-r" data-pp="${o.id}">${portraitHTML(o,40)}<span><b>${esc(o.name)}</b>${o.id===G.me?' <span class="tag gold">나</span>':o.king?' <span class="tag gold">왕</span>':o.id===r.governor?' <span class="tag">태수</span>':''} <small class="muted">${esc(o.role)} · ${o.king?'':esc(rk(o))+' · '}${o.age}세${o.injured>0?' · 부상':o.busy?' · 이달 일함':''}</small><br><small>${abil(o)}${o!==me?' · 친밀 '+bondOf(me,o):''}</small></span></button>`;
  const cap=o=>`<button class="pp-r" data-pp="${o.id}">${portraitHTML(o,40)}<span><b>${esc(o.name)}</b> <span class="tag" style="color:${(NATIONS[o.nation]||{}).color||'#fff'}">${esc(o.nation)}</span> <small class="muted">${esc(o.role)} · ${o.age}세${o.capMonths?` · 갇힌 지 ${o.capMonths}달`:''}</small><br><small>${abil(o)}</small></span></button>`;
  const d=document.createElement('div');d.id='ppl-pop';d.dataset.k='here';
  d.innerHTML=`<div class="pp-h"><b>⚑ ${esc(r.displayName)}${me.travel?' <small class="muted">(가는 중)</small>':''}</b><button class="pk-x" onclick="pplOff()">✕</button></div>
    <div class="pp-l"><div class="pp-t">우리 나라 인물 <b>${L.length}명</b></div>${L.map(row).join('')||'<p class="small muted">머무는 우리 인물이 없습니다.</p>'}
    <div class="pp-t">감옥에 갇힌 인물 <b>${P.length}명</b></div>${P.map(cap).join('')||'<p class="small muted">갇힌 인물이 없습니다.</p>'}</div>
    <div class="pp-f"><small class="muted">이름을 누르면 자세히 봅니다</small>${P.some(o=>o.captor===G.player)?'<button class="small" data-hp="jail">포로 목록</button>':''}${menAskWhere()?'<button class="small" data-hp="men">🙏 인물 요청</button>':''}</div>`;
  document.body.appendChild(d);d.querySelectorAll('[data-pp]').forEach(b=>b.onclick=()=>{pplOff();officerDetail(+b.dataset.pp);});
  d.querySelectorAll('[data-hp]').forEach(b=>b.onclick=()=>{pplOff();b.dataset.hp==='jail'?prisonersDialog():menAskDialog();});
  const a=el.getBoundingClientRect(),z=d.getBoundingClientRect().width/(d.offsetWidth||1)||1,w=d.offsetWidth*z;const y=a.bottom+6;d.querySelector('.pp-l').style.maxHeight=Math.max(150,(innerHeight-y-110)/z)+'px';
  d.style.left=clampN(a.left,6,innerWidth-w-6)/z+'px';d.style.top=y/z+'px';}

// ---------- 2) 왕에게 인물을 청하기 ----------
// 신하인 내가 우리 고을에 머물 때, 한 달에 한 번. 왕은 다른 고을에서 여유 있는 사람을 골라 보낸다
const MEN_KIND={any:{n:'누구든',d:'왕이 형편을 보아 고릅니다',f:o=>Math.max(ST(o,'lead')+ST(o,'war'),ST(o,'pol')+ST(o,'int'))},
  war:{n:'싸울 장수',d:'통솔·무력이 높은 사람',f:o=>ST(o,'lead')+ST(o,'war')},pol:{n:'다스릴 인재',d:'정치·매력이 높은 사람',f:o=>ST(o,'pol')+ST(o,'cha')*.5},int:{n:'꾀 많은 책사',d:'지력이 높은 사람',f:o=>ST(o,'int')*1.5}};
const menAt=id=>officersOf(G.player).filter(o=>o.location===id&&o.status==='active').length;
function menAskWhere(){const me=meOf();if(!me||isKing()||isWander()||!kingOf(G.player)||kingOf(G.player).status!=='active'||me.status!=='active'||me.travel||me.marching||!me.location)return null;const r=R(me.location);return r&&r.owner===G.player?r:null;}
// 올 수 있는 사람: 다른 고을에 있고, 태수가 아니고, 그 고을이 비지 않는 사람 (도읍에 왕만 남는 것도 막는다)
function menCands(r){return postPeople(G.player).filter(o=>o.id!==G.me&&o.location!==r.id&&!postSeat(o)&&!(o.injured>0)&&menAt(o.location)>=2&&ownPath(G.player,o.location,r.id));}
// 받아들일 가능성과 까닭. o가 있으면 그 사람을 콕 집어 청하는 것
function menAskOdds(r,o){const why=[],n=menAt(r.id),fav=G.favor==null?50:G.favor,avg=officersOf(G.player).filter(x=>x.status==='active').length/Math.max(1,regionsOf(G.player).length);let p=.3;const add=(v,t)=>{p+=v;if(Math.abs(v)>=.02)why.push([t,v]);};
  add((fav-50)/200,fav>=50?'왕의 신임이 두터움':'왕의 신임이 얕음');
  add(n<=1?.28:n===2?.18:n===3?.08:n>=6?-.22:0,n<=3?`이 고을 인물이 ${n}명뿐`:`이미 인물이 ${n}명 있음`);if(n>avg+1.5)add(-.1,'다른 고을보다 인물이 많음');
  if((G.marches||[]).some(m=>m.to===r.id&&m.nation!==G.player&&atWar(G.player,m.nation)))add(.15,'적군이 오고 있음');else if(neighborsOf(r.id).some(x=>R(x).owner!==G.player&&atWar(G.player,R(x).owner)))add(.08,'싸우는 나라와 맞닿음');
  if(o){add(-.1,'사람을 콕 집어 청함');const left=menAt(o.location);if(left<=2)add(-.12,`${R(o.location).displayName}에도 사람이 적음`);if(rankTier(o)<2)add(-.1,'높은 관등의 중신');}
  return {p:clampN(p,.05,.92),why:why.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))};}
const menWait=()=>Math.max(0,(G.menAsk||0)-G.turn);
function menAskGo(kind,oid){const r=menAskWhere();if(!r)return {ok:false,msg:'우리 고을에 머물 때 청할 수 있습니다'};const N=G.nations[G.player],k=kingOf(G.player),me=meOf(),C=menCands(r);if(menWait())return {ok:false,msg:`${menWait()}달 뒤에 다시 청할 수 있습니다`};if(N.ap<1)return {ok:false,msg:'행동력이 없습니다'};
  const o0=oid?C.find(x=>x.id===oid):null;if(oid&&!o0||!C.length)return {ok:false,msg:'지금 보낼 수 있는 인물이 없습니다'};N.ap--;const {p}=menAskOdds(r,o0);
  if(Math.random()>=p){G.menAsk=G.turn+2;G.favor=Math.max(0,(G.favor==null?50:G.favor)-2);return {ok:false,said:true,msg:`${cJo(k.name,'이','가')} 지금은 보낼 사람이 없다며 청을 물리쳤다 (왕의 신임 −2).`};}
  G.menAsk=G.turn+1;const f=(MEN_KIND[kind]||MEN_KIND.any).f,o=o0||C.map(x=>({x,v:f(x)+(menAt(x.location)-2)*6-hopsBetween(x.location,r.id)*5+Math.random()*12})).sort((a,b)=>b.v-a.v)[0].x,from=R(o.location).displayName;
  const m=movePost(o,r.id);addBond(me,o,4);return {ok:true,said:true,o,msg:`${cJo(k.name,'이','가')} 청을 받아들여 ${from}의 ${cJo(o.name,'을','를')} 보냈다 — ${m}.`};}
function menAskDialog(){const r=menAskWhere();if(!r){toast('우리 고을에 머물 때 왕에게 청할 수 있습니다');return;}const U=UI.men=UI.men||{kind:'any',o:null},k=kingOf(G.player),N=G.nations[G.player],K=MEN_KIND[U.kind],C=menCands(r).sort((a,b)=>K.f(b)-K.f(a));if(U.o&&!C.some(o=>o.id===U.o))U.o=null;
  const so=U.o&&OFF(U.o),q=menAskOdds(r,so),col=p=>p>=.55?'#9fd68a':p>=.3?'#ffd36b':'#ff9a8a',n=menAt(r.id),wait=menWait(),keep=(document.querySelector('#modal-box .men-list')||{}).scrollTop||0;
  const why=!C.length?'다른 고을에 여유 있는 인물이 없습니다':wait?`${wait}달 뒤에 다시 청할 수 있습니다`:N.ap<1?'행동력이 없습니다':'';
  modal(`<div class="modal-head"><h2>🙏 인물 파견 요청</h2><button onclick="closeModal()">닫기</button></div>
    <div class="nd-head">${portraitHTML(k,56)}<div><b>${esc(k.name)}</b> <small class="muted">왕의 신임 ${Math.round(G.favor==null?50:G.favor)}</small><br><span class="small"><b>${esc(r.displayName)}</b>에 지금 우리 인물 <b style="color:${n<=2?'#ffb38a':'#9fd68a'}">${n}명</b></span></div></div>
    <p class="small muted" style="margin:6px 0">인물을 이 고을로 보내 달라고 왕에게 청합니다. 들어주면 그 인물이 바로 길을 떠나고, 거절당하면 신임이 2 떨어집니다.</p>
    <div class="line" style="gap:6px;flex-wrap:wrap"><b class="small">어떤 사람을</b>${Object.entries(MEN_KIND).map(([a,b])=>`<button class="small${U.kind===a?' primary':''}" data-mk="${a}" title="${b.d}">${b.n}</button>`).join('')}</div>
    <div class="bp-grid pet-list men-list"><button class="bp-off${so?'':' self'}" data-mo="0"><span class="bp-txt"><span class="bp-name">왕에게 맡긴다</span><span class="bp-meta">${K.d}<br>가장 잘 들어줍니다</span></span><b class="pet-pc" style="color:${col(menAskOdds(r).p)}">${Math.round(menAskOdds(r).p*100)}%</b></button>
      ${C.map(o=>{const p=menAskOdds(r,o).p;return `<button class="bp-off${o===so?' self':''}" data-mo="${o.id}">${portraitHTML(o,40)}<span class="bp-txt"><span class="bp-name">${esc(o.name)} <small class="muted">${esc(o.role)} · ${o.age}세</small></span><span class="bp-meta">통${ST(o,'lead')} 무${ST(o,'war')} 지${ST(o,'int')} 정${ST(o,'pol')} 매${ST(o,'cha')}<br>📍 ${esc(R(o.location).displayName)} · ${hopsBetween(o.location,r.id)}걸음</span></span><b class="pet-pc" style="color:${col(p)}">${Math.round(p*100)}%</b></button>`;}).join('')}</div>
    <p class="small pet-why">${q.why.map(([t,v])=>`<span style="color:${v>0?'#9fd68a':'#ff9a8a'}">${v>0?'▲':'▼'} ${esc(t)}</span>`).join(' ')}</p>
    <div class="modal-btns"><span class="small" style="margin-right:auto;align-self:center">${why?`<span class="red">${why}</span>`:`<b>${so?esc(so.name):'왕에게 맡긴다'}</b> · 받아들일 가능성 약 <b style="color:${col(q.p)}">${Math.round(q.p*100)}%</b> · 행동력 1`}</span><button class="primary" id="men-go" ${why?'disabled':''}>🙏 청한다</button></div>`,box=>{
    const l=box.querySelector('.men-list');if(l)l.scrollTop=keep;box.querySelectorAll('[data-mk]').forEach(b=>b.onclick=()=>{U.kind=b.dataset.mk;menAskDialog();});box.querySelectorAll('[data-mo]').forEach(b=>b.onclick=()=>{U.o=+b.dataset.mo||null;menAskDialog();});
    box.querySelector('#men-go').onclick=()=>{const res=menAskGo(U.kind,U.o);U.o=null;closeModal();toast(res.msg,4500);if(res.said)logMsg(res.msg,res.ok?'big':'war');refreshAll();};});}
{const _pet=petitionDialog;petitionDialog=function(){_pet.apply(this,arguments);const t=document.querySelector('#modal-box .rel-tabs');if(!t||!t.querySelector('[data-pt]')||t.querySelector('[data-men]')||!menAskWhere())return;const b=document.createElement('button');b.dataset.men='1';b.innerHTML=`${uic('pnPeople')} 인물 요청`;b.title='이 고을로 인물을 보내 달라고 청합니다';b.onclick=()=>menAskDialog();t.appendChild(b);};}

// ---------- 3) 관전: 지금 싸우는 우리 부대 ----------
const wiSide=()=>B.mine?B.player:B.sides.findIndex(S=>S.nation===G.player);
const wiHit=q=>{for(const u of aliveUnits(q)){const t=u.target;if(t&&!t.dead&&!t.fled)return true;}return false;};
function wiFoe(q){const c=new Map();for(const u of aliveUnits(q)){const t=u.target;if(t&&!t.dead&&t.sq)c.set(t.sq,(c.get(t.sq)||0)+1);}return [...c].sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0]||null;}
const wiMen=q=>aliveUnits(q).filter(u=>!u.isGen).length*B.fig;
const wiName=q=>q.machine?q.name:q.ut.name;
function watchInfo(){let el=$('bt-wi');const sd=B&&B.watch&&B.sides&&!B.spec.duelMode?wiSide():-1;if(sd<0||B.phase!=='fight'){if(el)el.hidden=true;return;}
  if(!el){el=document.createElement('div');el.id='bt-wi';$('bt-dock').appendChild(el);el.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-wi]');if(!b)return;const q=B&&B.squads.find(x=>x.id===+b.dataset.wi);if(!q)return;B.director=false;const g=q.general;watchFollow(g&&!g.dead&&!g.fled?g:q);watchInfo();});}
  el.hidden=false;const all=B.squads.filter(q=>q.side===sd&&!q.ship);for(const q of all){if(q._w0==null)q._w0=q.units.filter(u=>!u.isGen).length*B.fig;if(!q.routed&&wiHit(q))q._wf=B.time;}
  const live=all.filter(q=>aliveUnits(q).length),run=live.filter(q=>q.routed),on=live.filter(q=>!q.routed&&q._wf!=null&&B.time-q._wf<2),mv=live.filter(q=>!q.routed&&!on.includes(q)&&q.tx!=null),st=live.length-run.length-on.length-mv.length,fol=B.follow&&(B.follow.sq||B.follow);
  const row=q=>{const g=q.general&&!q.general.dead&&!q.general.fled?q.general:null,n=wiMen(q),m=Math.round(q.morale||0),f=wiFoe(q),hp=q.machine?Math.round(q.units[0].hp/q.units[0].mhp*100):0;
    return `<button class="wi-r${fol===q?' on':''}" data-wi="${q.id}" title="누르면 이 부대를 따라가며 봅니다">${g?portraitHTML(g.officer,38):`<span class="wi-ic">${q.machine?'🪨':RS_ICO[q.ut.cls]||'⚔️'}</span>`}<span class="wi-t"><b>${g?esc(g.officer.name)+' ':''}<small>${q.ally?'🤝':''}${esc(wiName(q))}</small></b>
      <span class="wi-n">${q.machine?`내구 ${hp}%`:`병사 <b>${fmt(n)}</b>/${fmt(q._w0)}`} · 사기 <b style="color:${moraleColor(m)}">${m}</b>${g?` · 체력 ${Math.round(g.hp/g.mhp*100)}%`:''}</span><i class="wi-b"><i style="width:${q.machine?hp:Math.min(100,n/Math.max(1,q._w0)*100)}%"></i></i>
      <span class="wi-f">${f?`▶ ${f.general&&!f.general.dead?esc(f.general.officer.name)+' ':''}${esc(wiName(f))}${f.machine?'':' '+fmt(wiMen(f))+'명'}`:'▶ 성벽·시설을 치는 중'}</span></span></button>`;};
  el.innerHTML=`<div class="wi-h">⚔ 싸우는 우리 부대 <b>${on.length}</b> <small>/ ${live.length}</small></div>${on.map(row).join('')||'<p class="small muted" style="margin:4px 2px">아직 맞붙은 부대가 없습니다.</p>'}<div class="wi-s">${[mv.length&&`이동 ${mv.length}`,st&&`대기 ${st}`,run.length&&`<span style="color:#ff9a8a">달아남 ${run.length}</span>`].filter(Boolean).join(' · ')}</div>`;}
{const _ht=UI.battleHudTick;let last=0;UI.battleHudTick=function(force){const r=_ht.apply(this,arguments);const now=performance.now();if(B&&(force||now-last>450)){last=now;watchInfo();}return r;};}
