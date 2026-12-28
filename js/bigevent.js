/* ==========================================================================
   주요 사건 창과 영웅의 탄생
   1) 달이 넘어간 뒤, 보고보다 먼저 큰일을 그림과 함께 화면 가운데에 띄운다
      적군 접근 · 우리 군 출진 · 새 인물 · 탄생 · 포로 · 죽음 · 재난. 같은 일이 여럿이면 한 창에 줄을 나눠 적는다
      우리 나라 일만 띄우고, 다른 나라 일은 보고 글로만 남긴다. 보고 창 아래에서 끄고 켤 수 있다
   2) 영웅의 탄생: 이끄는 장수 없이 이긴 싸움터에서 이따금 그 나라 기질을 타고난 젊은 장수가 나타난다 (모든 나라)
   ========================================================================== */
const BE={get list(){return G?(G.beList||(G.beList=[])):[];},set list(v){if(G)G.beList=v;},snap:null};// 목록은 사람마다 (함께 하기)
// ---------- 달이 넘어가는 동안 무슨 일이 있었나 ----------
function beSnap(){const m=new Map();for(const o of G.officers)m.set(o.id,{s:o.status,n:o.nation,c:o.captor,k:(o.children||[]).length});return {of:m,war:new Set(G.marches.map(x=>x.id))};}
const beKin=o=>{const me=meOf();return !!me&&(o===me||o.king||kinOf(me).includes(o)||bondOf(me,o)>=40);};
// 암살: 우리 나라 사람, 다른 나라의 왕, 가까운 사람, 내가 꾸민 일이면 알린다. 한 사람은 한 번만
function beSlainNew(o){const s=o.slain;if(!s||o.status!=='dead'||s.t<G.turn-1||(G.beSlain||[]).includes(o.id)||!(s.n===G.player||s.kg||s.a===G.me||beKin(o)))return false;G.beSlain=[...(G.beSlain||[]).slice(-40),o.id];return true;}
function beDiff(S){const n=G.player,L=BE.list,hero=new Set(L.filter(e=>e.t==='hero').map(e=>e.id));if(!S)return;
  for(const o of G.officers){const b=S.of.get(o.id),mine=o.nation===n;
    if(!b){if(mine&&o.status==='active'&&!hero.has(o.id)&&o.id!==G.me)L.push({t:'join',id:o.id});continue;}
    if(beSlainNew(o)){L.push({t:'slain',id:o.id});continue;}
    if(b.s!=='dead'&&o.status==='dead'&&b.n===n)L.push({t:'dead',id:o.id});
    else if(b.s!=='captive'&&o.status==='captive'&&b.n===n&&o.id!==G.me)L.push({t:'lost',id:o.id});
    else if(b.s!=='captive'&&o.status==='captive'&&o.captor===n)L.push({t:'took',id:o.id});
    else if(o.status==='active'&&mine&&o.id!==G.me){if(b.s==='captive'&&b.n===n)L.push({t:'home',id:o.id});else if(b.n!==n||b.s==='captive')L.push({t:'join',id:o.id,from:b.n});}
    if(mine&&o.status==='active'&&(o.children||[]).length>b.k&&beKin(o))for(const c of o.children.slice(-((o.children||[]).length-b.k)))if(G.year-c.born<=1)L.push({t:'born',id:o.id,c:c.name,fem:c.fem});}
  // 새로 길에 오른 군대. 이미 알린 군대는 다시 알리지 않는다
  const seen=new Set(G.beSeen||[]);for(const m of G.marches){if(seen.has(m.id))continue;const own=R(m.to).owner===n;if(m.nation===n&&!m.recalled)L.push({t:'out',m:m.id});else if(m.nation!==n&&own&&!m.ally)L.push({t:'def',m:m.id});else continue;seen.add(m.id);}
  G.beSeen=[...seen].filter(id=>G.marches.some(m=>m.id===id));}
{const _et=endTurn;endTurn=async function(){sstep(()=>{BE.list=[];});try{BE.snap=beSnap();}catch(e){BE.snap=null;}const r=await _et.apply(this,arguments);try{sstep(()=>beDiff(BE.snap));}catch(e){console.error(e);}return r;};}
{const _ca=calamity;calamity=function(r,k){const r0=_ca.apply(this,arguments);if(r.owner===G.player&&!isWander()&&!(isRuler(r.id)&&typeof EVENT_DEF!=='undefined'&&EVENT_DEF[k]))BE.list.push({t:'cal',rid:r.id,k});return r0;};}

// ---------- 창 ----------
const beScene=k=>{try{return scenePath(G.player,k);}catch(e){return '';}};
const BE_KIND={
  def:{n:'적군이 다가옵니다',ic:'⚔',img:()=>beScene('wall'),s:'horn',c:'#e0634e'},
  out:{n:'우리 군이 출진합니다',ic:'🚩',img:()=>beScene('barracks'),s:'march',c:'#d8b25a'},
  hero:{n:'영웅의 탄생',ic:'⭐',img:()=>beScene('frontier'),s:'win',c:'#ffd54a'},
  join:{n:'새 인물이 함께합니다',ic:'🤝',img:()=>beScene('palace'),s:'bestow',c:'#8fd16a'},
  home:{n:'갇혔던 사람이 돌아왔습니다',ic:'🕊',img:()=>beScene('capital'),s:'bestow',c:'#8fd16a'},
  born:{n:'아이가 태어났습니다',ic:'👶',img:()=>beScene('home'),s:'learn',c:'#f0b8c8'},
  took:{n:'적장을 사로잡았습니다',ic:'⛓',img:()=>beScene('prison'),s:'drum',c:'#d8b25a'},
  lost:{n:'우리 사람이 사로잡혔습니다',ic:'⛓',img:()=>beScene('prison'),s:'fail',c:'#e0634e'},
  slain:{n:'암살 소식',ic:'🗡',img:L=>ASSET+'17_이벤트/'+(L.every(e=>(OFF(e.id).slain||{}).k==='독')?'12_수상한_술잔':'09_암살_성공')+'.webp',s:'plot',c:'#c0392b'},
  dead:{n:'세상을 떠났습니다',ic:'🕯',img:()=>beScene('temple'),s:'lose',c:'#b9b3a4'},
  cal:{n:'재난이 닥쳤습니다',ic:'⚠',img:L=>L[0].k==='plague'?beScene('clinic'):EVENT_IMG(L[0].k),s:'fail',c:'#e0634e'}};
const BE_ORDER=['slain','def','cal','dead','lost','hero','born','join','home','took','out'];
const beEnd=w=>{w=String(w);return w.endsWith(')')?w.slice(-2,-1):w.slice(-1);};
const beSlainBy=(o,s)=>{const a=s.a&&OFF(s.a);if(s.a===G.me)return s.o?'<b class="be-who">내가 꾸민 일이라는 소문이 퍼졌다</b>':'내가 꾸민 일이나, 배후는 드러나지 않았다';return s.o&&a?`배후는 <b class="be-who">${a.nation===s.n?'같은 나라의':esc(a.nation)} ${esc(a.name)}</b>${/[가-힣]/.test(beEnd(a.name))&&![0,8].includes((beEnd(a.name).charCodeAt(0)-44032)%28)?'으로':'로'} 추정된다`:'배후는 알 수 없다';};
const beWhen=m=>m.delay>0?`${m.delay}달 뒤`:'이번 달 말';
const beWhy=o=>{const l=G.log.find(x=>x.s.includes(o.name)&&/전사|처형|죽|숨|세상|암살|자객|병|떠났/.test(x.s));return l?l.s:'';};
function beRow(e){const face=o=>portraitHTML(o,58),ab=o=>`통${ST(o,'lead')} 무${ST(o,'war')} 지${ST(o,'int')} 정${ST(o,'pol')} 매${ST(o,'cha')}`,P=(o,t,sub)=>`<div class="be-r">${face(o)}<div><b class="be-n"><a class="pn" data-pn="${o.id}">${esc(o.name)}</a></b> <small class="muted">${esc(o.role)} · ${o.age}세</small><div>${t}</div>${sub?`<small class="muted">${sub}</small>`:''}</div></div>`,T=id=>`<a class="tn" data-tn="${id}">${esc(R(id).displayName)}</a>`;
  if(e.t==='def'||e.t==='out'){const m=G.marches.find(x=>x.id===e.m);if(!m)return '';const from=m.via&&m.via.length&&e.t==='def'?m.via[m.via.length-1]:m.from,n=troopsSum(m.troops),L=m.officers.map(OFF).filter(Boolean),t=R(m.to),g=troopsSum(t.troops),fog=e.t==='def'?`약 ${fmt(Math.round(n/100)*100||n)}명`:fmt(n)+'명';
    return `<div class="be-r">${L[0]?face(L[0]):`<span class="be-flag" style="background:${natCol(m.nation)}">⚑</span>`}<div><b class="be-n" style="color:${natCol(m.nation)}">${esc(m.nation)}</b> <b>${fog}</b>${L.length&&e.t==='out'?` <small class="muted">${L.map(o=>esc(o.name)).join('·')}</small>`:''}<div>${from!==m.to?T(from)+' → ':''}<b>${T(m.to)}</b> <span class="be-w">${beWhen(m)}</span></div>
      ${e.t==='def'?`<div class="be-g">우리 주둔군 <b style="color:${g<n?'#ff9a8a':'#9fd68a'}">${fmt(g)}명</b>${t.governor&&OFF(t.governor)?` · 태수 ${esc(OFF(t.governor).name)}`:' · 태수 없음'} · 방어도 ${defenseOf(t)}</div>`:`<small class="muted">상대 ${esc(t.owner)}</small>`}</div></div>`;}
  if(e.t==='cal'){const r=R(e.rid),C=CALAMITY[e.k];return `<div class="be-r"><span class="be-flag">${C.ico}</span><div><b class="be-n">${C.name}</b><div>${T(r.id)} · 민심 ${Math.round(r.loyalty)}</div><small class="muted">${({locust:'올해 수확이 크게 줄어듭니다. 구휼로 민심을 달래세요.',drought:'올해 수확이 줄어듭니다.',flood:'창고가 잠기고 집이 쓸려 갔습니다.',quake:'성벽과 집이 무너졌습니다.',plague:'인구와 병사가 줄었습니다. 의원에서 치료할 수 있습니다.'})[e.k]||''}</small></div></div>`;}
  const o=OFF(e.id);if(!o)return '';
  if(e.t==='hero')return P(o,`이끄는 장수 없이 이긴 ${T(e.rid)} 싸움에서 이름을 떨쳤습니다`,`${ab(o)} · 특기 ${skillsOf(o).map(k=>SKILLS[k]?SKILLS[k].name:'').filter(Boolean).join('·')} · ${esc(e.say||'')}`);
  if(e.t==='born')return P(o,`${e.fem?'딸':'아들'} <b>${esc(e.c)}</b>${cJo(e.c,'이','가').slice(e.c.length)} 태어났습니다`);
  if(e.t==='join')return P(o,e.from&&e.from!==G.player?`${esc(e.from)}에서 우리 편이 되었습니다`:`우리 나라의 인물이 되었습니다`,`${ab(o)}${o.location?' · '+esc(R(o.location).displayName):''}`);
  if(e.t==='home')return P(o,`${o.location?T(o.location)+'(으)로 ':''}돌아왔습니다`);
  if(e.t==='took')return P(o,`${esc(o.nation)}의 인물 · ${esc(capWhere(o))} 감옥에 가두었습니다`,ab(o));
  if(e.t==='lost')return P(o,`${esc(o.captor)}에 사로잡혔습니다 · ${esc(capWhere(o))}`,'약조를 맺고 사이가 좋아지면 몸값을 주고 데려올 수 있습니다');
  if(e.t==='slain'){const s=o.slain;return P(o,`<b>${esc(s.n)}</b>의 ${s.kg?'왕 ':''}${esc(cJo(o.name,'이','가'))} ${s.r&&R(s.r)?T(s.r)+'에서 ':''}<b>${s.k==='독'?'독살':'암살'}되었다</b>`,'').replace('</div></div></div>',`</div><div class="be-by">${beSlainBy(o,s)}</div></div></div>`);}
  if(e.t==='dead')return P(o,'',esc(beWhy(o))||'눈을 감았습니다');return '';}
// 한 창에 네 줄까지, 넘치면 「외 ○명」. 창이 어떻게 닫히든 다음으로 이어진다
function beShow(t,L){const K=BE_KIND[t],rows=L.map(beRow).filter(Boolean);if(!rows.length)return Promise.resolve();return new Promise(res=>{let done=false;const end=()=>{if(done)return;done=true;clearInterval(tm);if(!$('modal').hidden)closeModal();res();},tm=setInterval(()=>{if($('modal').hidden)end();},200);
  modal(`<div class="be-box" style="--be:${K.c}"><h2 class="be-key">주요 사건 ${K.n}</h2><div class="be-art${t==='slain'?' be-sl':''}"><img src="${encodeURI(K.img(L))}" alt=""><div class="be-cap"><span>${K.ic}</span> ${t==='slain'&&L.length===1?`${esc(cJo(OFF(L[0].id).name,'이','가'))} ${OFF(L[0].id).slain.k==='독'?'독살':'암살'}되었다`:(t==='dead'&&L.length===1?'한 사람이 ':'')+K.n}</div></div><div class="be-l">${rows.slice(0,6).join('')}</div>${rows.length>6?`<p class="small muted">그 밖에 ${rows.length-6}건은 보고에 있습니다.</p>`:''}
    <div class="modal-btns"><button class="primary" id="be-ok">확인</button></div></div>`,box=>{box.querySelector('#be-ok').onclick=end;const im=box.querySelector('.be-art>img');im.onerror=()=>{im.style.display='none';};});sfx(K.s,{vol:.8});});}
async function bigEventFlow(){const L=BE.list.splice(0);if(G.beOff||!L.length||G.over)return;for(const t of BE_ORDER){const S=L.filter(e=>e.t===t);if(t==='cal'){const by={};for(const e of S)(by[e.k]=by[e.k]||[]).push(e);for(const k in by)await beShow('cal',by[k]);}else if(S.length)await beShow(t,S);}}
// 보고 창 아래: 주요 사건 창 켜고 끄기
function beToggle(b){G.beOff=!G.beOff;b.textContent=G.beOff?'주요 사건 창 켜기':'주요 사건 창 끄기';toast(G.beOff?'이제 큰일도 보고 글로만 알립니다':'큰일이 있으면 그림 창으로 알립니다');}
function beRepBtn(box){const m=box.querySelector('.modal-btns');if(!m||m.querySelector('.be-tg'))return;const b=document.createElement('button');b.className='be-tg small';b.textContent=G.beOff?'주요 사건 창 켜기':'주요 사건 창 끄기';b.onclick=()=>beToggle(b);m.prepend(b);}

// ---------- 영웅의 탄생 ----------
// 나라 기질: 능력치에 더하는 값 · 타고나는 특기 · 한마디
const HERO_KIND={'고구려':{st:{war:12,lead:8},sk:['horse','charge','hero'],say:'북녘 들판을 달리며 자란 기백'},'백제':{st:{lead:10,cha:6,int:4},sk:['guard','archery','navy'],say:'굳은 방패와 활솜씨'},'신라':{st:{cha:12,war:6,lead:4},sk:['inspire','roar','iron'],say:'낭도들이 따르는 화랑의 기상'},
  '대가야':{st:{war:8,lead:6},sk:['iron','guard','craft'],say:'쇠를 벼리며 길러 낸 힘'},'금관가야':{st:{war:6,lead:6,int:4},sk:['navy','iron','craft'],say:'쇠와 바다를 아는 젊은이'},'탐라':{st:{war:8,cha:5},sk:['navy','archery','ambush'],say:'거친 바다가 키운 담력'}};
const HERO_ETC=[[/당|위|한|조|진|연|제|수|명$|송|후량|홍건/,{st:{lead:11,int:8},sk:['tactics','siegeAtk','volley'],say:'병서를 외우며 자란 재주'}],[/선비|거란|돌궐|말갈|부여|옥저|동예|예맥|읍루|여진|북원|몽골|^요$|^원$/,{st:{war:12,lead:5},sk:['horse','ambush','pursuit'],say:'말 위에서 자란 날램'}],[/왜|일본|대마도/,{st:{war:10,cha:4},sk:['navy','charge','fear'],say:'물결을 두려워하지 않는 용맹'}]];
const heroKind=n=>{const b=baseOf(n);return HERO_KIND[b]||(HERO_ETC.find(x=>x[0].test(b))||[])[1]||HERO_KIND['고구려'];};
const HERO_P=.3,HERO_GAP=10;
function heroBorn(n,rid){const K=heroKind(n),used=new Set(G.officers.map(o=>o.name));let name='';for(let i=0;i<40&&(!name||used.has(name));i++)name=genName(n);const st={lead:rint(62,76),war:rint(66,80),int:rint(40,66),pol:rint(30,55),cha:rint(52,72)};for(const k in K.st)st[k]=clampN(st[k]+K.st[k]+rint(0,5),20,96);
  const o=newOfficer(n,{name,role:'장군',stats:st,age:rint(16,22),loyalty:rint(85,98),location:rid,fem:Math.random()<.12});o.skills=[...new Set([K.sk[0],pick(K.sk.slice(1))])];o.civRolled=true;o.hero=true;o.merit=6;o.fame=12;o.health=rint(85,100);const rs=ranksOf(n);if(rs&&rs.length)o.rank=rs[Math.max(0,rs.length-2)].id;if(typeof personaOf==='function')personaOf(o);
  G.heroT=G.heroT||{};G.heroT[n]=G.turn;logMsg(`⭐ 영웅의 탄생 — ${R(rid).displayName} 싸움에서 이끄는 장수 없이 군사를 모아 이긴 젊은이 ${o.name}(${o.age}세)이(가) ${n}의 장수가 되었다.`,n===G.player?'big':'event');if(n===G.player)BE.list.push({t:'hero',id:o.id,rid,say:K.say});return o;}
{const _ab=applyBattle;applyBattle=function(spec,res){const att=spec.att.nation,def=spec.def.nation,A=spec.att.officers.length,D=spec.def.officers.length,big=Math.min(troopsSum(spec.att.troops),troopsSum(spec.def.troops))>=150,rid=spec.region.id,r=_ab.apply(this,arguments);
  try{const w=res.winner==='att'?att:def,cnt=res.winner==='att'?A:D,N=G.nations[w];if(!res.bloodless&&big&&!cnt&&N&&N.alive&&!N.wander&&!N.raider&&w!=='중립'&&realNation(w)&&R(rid).owner===w&&G.turn-((G.heroT||{})[w]==null?-99:G.heroT[w])>=HERO_GAP&&Math.random()<HERO_P)heroBorn(w,rid);}catch(e){console.error(e);}return r;};}
