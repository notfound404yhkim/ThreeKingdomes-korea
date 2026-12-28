/* ============================================================================
   뜻밖의 만남: 순찰·탐색하거나 고을을 옮기는 길에 아주 가끔 작은 일이 생긴다 (여덟 달에 한 번까지)
   goods 상단이 잃어버린 짐 · duel 일기토를 거는 허접한 도적 · hurt 쓰러진 나그네 · toll 통행세를 뜯는 산적(길에서만) · bag 길가의 보따리
   - 내 인물에게 적어 둔다: o.encT 마지막으로 만난 달, o.encN 그냥 지나간 횟수(많을수록 잘 생긴다)
   - 순찰을 부하에게 맡기면 그 부하(who)가 겪고, 어떻게 할지는 내가 정한다. 행동력은 들지 않는다
   ============================================================================ */
const ENC={work:.02,road:.05,up:.005,gap:8,w:{goods:3,duel:3,hurt:2,bag:2,toll:2},
  nm:['털보','곰배','돌쇠','왕눈이','점박이','막돌이','칠성이','먹쇠','쌍도끼','외눈이'],
  brag:['“네 이놈! 이 고갯길의 주인이 누군지 아느냐? 바로 나다! …처음 듣는다고?”','“나로 말할 것 같으면 혼자서 백 명을… 아니, 열 명을… 아무튼 덤벼라!”','“칼자루가 좀 헐겁지만 그쪽 목 하나쯤은 문제없다!”','“이름난 사람을 꺾으면 나도 이름이 난다더라. 자, 한판 붙자!”','“어젯밤 꿈에 내가 이겼다! 그러니 오늘도 내가 이긴다!”'],
  hurt:['고갯길에서 굴러 다리를 다쳤다 한다.','며칠을 굶고 열에 시달린 얼굴이다.','도적에게 맞아 옷이 피로 젖어 있다.'],
  pic:{goods:'18_주막의뢰/01_밀수꾼_단속',hurt:'18_주막의뢰/07_역병_돌보기',bag:'18_주막의뢰/08_골동품_감정',toll:'17_이벤트/02_산적_발생'}};
const encImg=k=>k==='duel'?posePath('207'):ASSET+ENC.pic[k]+'.webp';
const encBody=(k,t,sub)=>`<div class="q-banner"><img src="${encodeURI(encImg(k))}" alt="" onerror="this.style.display='none'"><p>${t}</p></div>${sub?`<p class="small muted">${sub}</p>`:''}`;
const encJ=(n,a,b)=>`「${n}」`+cJo(n,a,b).slice(n.length);// 「이름」 뒤에 맞는 조사
const encPc=v=>Math.round(v*100)+'%';
function encSay(r,ic,m,kind,s){logMsg(`${ic} ${r.displayName}: ${m}`,kind||'event');toast(`${ic} ${m}`,4500);actSfx(s||'ok');}

/* ---------- 언제 생기나 ---------- */
function encRoll(road,who){const me=meOf();if(!me||me.status!=='active'||G.over||me.encT!=null&&G.turn-me.encT<ENC.gap&&G.turn>=me.encT)return;const r=dogHere()||(me.location?R(me.location):null);if(!r)return;
  if(Math.random()>=(road?ENC.road:ENC.work)+(me.encN||0)*ENC.up){me.encN=Math.min(8,(me.encN||0)+1);return;}
  me.encT=G.turn;me.encN=0;const W=Object.entries(ENC.w).filter(([k])=>k!=='toll'||road);let x=Math.random()*W.reduce((a,b)=>a+b[1],0),k='goods';for(const [q,w] of W){x-=w;if(x<=0){k=q;break;}}
  encLater(k,road,who||me.id,G.turn);}
// 다른 창이 다 닫힌 뒤에 띄운다. 그사이 달이 넘어갔으면 없던 일
function encLater(k,road,who,turn,n=0){setTimeout(()=>{if(!G||G.turn!==turn||UI.monthRun||n>400)return;if(!$('modal').hidden||UI.screen==='battle')return encLater(k,road,who,turn,n+1);encGo(k,road,who).catch(e=>console.error(e));},n?300:900);}
async function encGo(k,road,id){const me=meOf();let o=OFF(id);if(!me||!o||o.status!=='active'||o.nation!==me.nation)o=me;const r=o.location?R(o.location):null;if(!r)return;const F={goods:encGoods,duel:encDuel,hurt:encHurt,bag:encBag,toll:encToll}[k];actSfx('horn');await F(r,o,road);refreshAll();}
const encLead=(o,road)=>o.id===G.me?(road?'길을 가다가':'주변을 살피다가'):`${cJo(o.name,'이','가')} 살피다가`;

/* ---------- 잃어버린 짐 ---------- */
async function encGoods(r,o,road){const me=meOf(),k=pick(GOOD_KEYS),g=GOODS[k],n=clampN(Math.round(rint(50,150)/g.base),2,30),v=Math.round(n*g.base*.9),own=me.sd&&Math.random()<.35,room=isWander()&&cargoCap()-cargoN()>=n;
  const a=await ask('📦 주인 잃은 짐',encBody('goods',`${encLead(o,road)} 풀숲에 나동그라진 짐바리를 찾았습니다. 풀어 보니 <b>${g.ic} ${g.n} ${n}짐</b>입니다. ${own?`짐에 <b>${esc(me.sd.nm)}</b>의 표가 붙어 있습니다!`:'어느 상단의 표가 붙어 있습니다.'}`,own?'':`값으로 치면 금전 ${v}쯤 됩니다. 몰래 챙기면 소문이 날 수도 있습니다.`),
    own?[{label:'🐫 우리 상단으로 돌려보낸다',value:'own',cls:'primary'}]:[{label:'그냥 두고 간다',value:0},{label:'🏚 어려운 백성에게 나눈다',value:'give'},{label:`💰 챙긴다 (${room?'짐에 싣기':'금전 '+v})`,value:'take'},{label:'🤝 주인을 찾아 돌려준다',value:'back',cls:'primary'}]);
  if(a==='own'){me.sd={...me.sd,gold:(me.sd.gold||0)+v};encSay(r,'📦',`잃어버린 ${cJo(g.n,'을','를')} 되찾아 상단 밑천이 ${v} 늘었다.`,'gift');}
  else if(a==='back'){addFame(me,3,'잃어버린 짐을 주인에게 돌려줌');addPub(me,2);const t=Math.random()<.55?Math.round(v*rnd(.25,.5)):0;if(t)huntPay(r,G.player,t);encSay(r,'📦',`짐을 찾은 상단 사람이 거듭 절을 올렸다${t?` (사례 금전 ${t})`:''}.`,'gift');}
  else if(a==='give'){r.loyalty=Math.min(100,r.loyalty+3);addPub(me,3);encSay(r,'📦',`${g.n} ${n}짐을 백성에게 나누어 주었다 (민심 +3).`);}
  else if(a==='take'){if(room){const C=cargoOf();C[k]=(C[k]||0)+n;}else huntPay(r,G.player,v);const bad=Math.random()<.35;if(bad){addFame(me,-3,'남의 짐을 가로챘다는 소문');addPub(me,-3);}encSay(r,'📦',`${g.n} ${n}짐을 챙겼다${room?'':` (금전 +${v})`}${bad?'. 그러나 본 사람이 있어 소문이 돌았다':''}.`,'',bad?'fail':'ok');}}

/* ---------- 일기토를 거는 허접한 도적 ---------- */
async function encDuel(r,o){const me=meOf(),mine=o.id===G.me,real=Math.random()<.1,nm=pick(ENC.nm),st=real?{lead:rint(60,80),war:rint(78,90),int:rint(35,60),pol:rint(20,45),cha:rint(45,70)}:{lead:rint(15,35),war:rint(20,46),int:rint(10,35),pol:rint(8,25),cha:rint(20,45)},sick=o.injured>0,talk=clampN(.35+(ST(o,'cha')-50)/110,.15,.9);
  const v=await ask(`⚔ 일기토를 거는 도적 「${nm}」`,encBody('duel',`이 빠진 칼을 든 사내가 ${mine?'앞을':`${esc(o.name)}의 앞을`} 막아섭니다.<br>${pick(ENC.brag)}`,`${esc(o.name)} 무력 ${ST(o,'war')} · 상대는 ${real?'허술한 차림인데 눈빛만은 매섭습니다':'아무리 보아도 허술합니다'}${sick?' · 다친 몸이라 겨룰 수 없습니다':''}`),
    [{label:'못 본 척 지나간다',value:0},{label:`💬 타일러 돌려보낸다 (매력 · ${encPc(talk)})`,value:'talk'},...(sick?[]:[...(mine&&gdDuty(me)?[{label:`🛡 호위무사 ${gdDuty(me).name}에게 맡긴다`,value:'guard'}]:[]),{label:'맡겨서 겨루기',value:'auto'},{label:'⚔ 받아 준다',value:'direct',cls:'primary'}])]);
  if(!v){encSay(r,'⚔',`「${nm}」의 “겁먹었구나!” 하는 소리가 등 뒤로 멀어졌다.`);return;}
  if(v==='talk'){gainExp(o,2,'cha');if(Math.random()<talk){addPub(me,2);r.order=Math.min(100,r.order+1);encSay(r,'💬',`${encJ(nm,'이','가')} 칼을 내려놓고 고향으로 돌아갔다 (치안 +1).`);}else{const t=Math.min(rint(10,25),huntPurse(r,G.player));if(t)huntPay(r,G.player,-t);encSay(r,'💬',`말이 길어지는 사이 「${nm}」에게 주머니를 털렸다${t?` (금전 −${t})`:''}.`,'','fail');}return;}
  if(v==='guard')o=gdDuty(me)||o;const foe={name:nm,role:'장군',stats:st,sprite:'207'},out=v==='direct'?await soloDuel(r,o,foe):soloDuelAuto(ST(o,'war'),st.war);if(!out)return;
  if(!out.won){gainExp(o,2,'war');wound(o,false);if(!real)addFame(me,-1,'이름 없는 도적에게 짐');encSay(r,'💥',real?`「${nm}」의 솜씨는 진짜였다! ${cJo(o.name,'이','가')} 다친 채 물러났다.`:`${cJo(o.name,'이','가')} 「${nm}」에게 졌다. 두고두고 놀림거리가 될 것이다.`,'war','fail');return;}
  gainExp(o,real?6:3,'war');addFame(me,real?6:1,real?'숨은 고수를 꺾음':'허풍쟁이 도적을 혼내 줌');const g=rint(15,45);
  const w=await ask(`🏆 ${encJ(nm,'을','를')} 꺾었다`,encBody('duel',real?'사내가 무릎을 꿇습니다. “제 칼을 받아 낸 분은 처음입니다. 거두어 주십시오.”':'사내가 넙죽 엎드립니다. “아이고, 살려 주십시오! 집에 늙은 어머니가 계십니다!”',real?`통${st.lead} 무${st.war} 지${st.int} 정${st.pol} 매${st.cha}`:''),
    real?[{label:'갈 길을 가게 한다',value:'free'},{label:'🤝 거두어 함께한다',value:'join',cls:'primary'}]:[{label:`빼앗은 돈을 거두고 쫓아낸다 (금전 ${g})`,value:'gold'},{label:'관아에 넘긴다 (치안 +3)',value:'jail'},{label:'노잣돈을 쥐여 보낸다 (금전 10)',value:'free',cls:'primary'}]);
  if(w==='join'){const p={name:nm,role:'장군',base:isMajor(G.player)?G.player:'백제',location:r.id,stats:st,age:rint(22,38),bond:30,sprite:spriteFor('백제','장군',false)},x=joinRonin(p,r.id,o);x.fem=false;encSay(r,'🤝',`허술한 도적인 줄 알았던 ${encJ(x.name,'이','가')} 우리와 함께하게 되었다!`,'big','learn');}
  else if(w==='jail'){r.order=Math.min(100,r.order+3);encSay(r,'⛓',`${encJ(nm,'을','를')} 관아에 넘겼다 (치안 +3).`);}
  else if(w==='gold'){huntPay(r,G.player,g);encSay(r,'🏆',`${encJ(nm,'을','를')} 혼내어 쫓아냈다 (금전 +${g}).`,'','win');}
  else{if(!real&&huntPurse(r,G.player)>=10)huntPay(r,G.player,-10);addPub(me,real?2:4);addFame(me,1,'진 상대에게 너그러움');encSay(r,'🏆',`${encJ(nm,'을','를')} 너그럽게 보내 주었다. 몇 번이고 돌아보며 절을 했다.`,'gift');}}

/* ---------- 쓰러진 나그네 ---------- */
async function encHurt(r,o,road){const me=meOf(),M=medM(me),can=o===me&&medLv(me)>=1&&M.h>=1,g=huntPurse(r,G.player),a=await ask('🌿 쓰러진 나그네',encBody('hurt',`${encLead(o,road)} 길가에 쓰러진 나그네를 보았습니다. ${pick(ENC.hurt)}`),
    [{label:'갈 길이 바쁘다',value:0},...(g>=25?[{label:'🏥 의원에 데려가 약값을 낸다 (금전 25)',value:'pay',cls:can?'':'primary'}]:[]),...(can?[{label:'🌿 내가 직접 고친다 (약재 1첩)',value:'med',cls:'primary'}]:[]),...(g<25&&!can?[{label:'물과 먹을 것을 나누어 준다',value:'food',cls:'primary'}]:[])]);
  if(!a){addPub(me,-1);encSay(r,'🌿','나그네를 두고 지나쳤다. 마음 한구석이 무겁다.','','fail');return;}
  if(a==='pay'){huntPay(r,G.player,-25);addFame(me,2,'쓰러진 나그네를 구함');addPub(me,2);}else if(a==='med'){medSet(me,{h:M.h-1,xp:M.xp+3,free:M.free+1});addFame(me,3,'길에서 나그네를 고쳐 줌');addPub(me,3);}else addPub(me,2);
  if(Math.random()<.25){const p=makeRoninNear(r.id);p.location=r.id;p.bond=40;G.ronin=[...G.ronin,p];markFound(p,r.id);encSay(r,'🌿',`기운을 차린 나그네는 재야 ${wRo(p.role)} 숨어 지내던 ${p.name}였다. 「이 은혜를 잊지 않겠소」 — 주막에서 다시 만날 수 있다.`.replace(`${p.name}였다`,cJo(p.name,'이었다','였다')),'big','gift');}
  else encSay(r,'🌿','나그네가 기운을 차리고 눈물로 고마워했다.','gift');}

/* ---------- 길가의 보따리 ---------- */
async function encBag(r,o,road){const me=meOf();const a=await ask('👝 길가의 보따리',encBody('bag',`${encLead(o,road)} 바위 아래 단단히 묶인 보따리를 보았습니다. 안에서 무언가 바스락거립니다.`),[{label:'건드리지 않는다',value:0},{label:'🏛 관아에 맡긴다',value:'off'},{label:'👝 풀어 본다',value:'open',cls:'primary'}]);
  if(!a)return;if(a==='off'){addPub(me,2);encSay(r,'👝','보따리를 관아에 맡겼다. 며칠 뒤 주인이 찾아갔다고 한다.');return;}
  const x=Math.random();if(x<.34){const g=rint(25,90);huntPay(r,G.player,g);encSay(r,'👝',`돈꾸러미가 들어 있었다 (금전 +${g}).`,'gift');}else if(x<.54){medSet(me,{h:medM(me).h+3});encSay(r,'👝','잘 말린 약재가 들어 있었다 (약재 +3첩).','gift');}else if(x<.74){const k=pick(['int','lead','pol']);gainExp(me,6,k);encSay(r,'👝',`낡은 책 몇 권이 들어 있었다. 밤새 읽었다 (${{int:'지력',lead:'통솔',pol:'정치'}[k]} 경험 +6).`,'','learn');}
  else if(x<.88){wound(o,false);encSay(r,'🐍',`독사가 튀어나와 ${cJo(o.name,'을','를')} 물었다! 가벼운 부상을 입었다.`,'war','fail');}else encSay(r,'👝','돌멩이와 마른 풀뿐이었다. 멀리서 아이들이 키득거리며 달아났다.');}

/* ---------- 통행세를 뜯는 산적 ---------- */
async function encToll(r,o){const me=meOf(),c=Math.min(60,20+Math.round(Math.max(0,huntPurse(r,G.player))*.03)),w=clampN(.35+(ST(o,'war')-55)/75,.1,.93),t=clampN(.3+(ST(o,'cha')-50)/100,.12,.88),sick=o.injured>0;
  const a=await ask('🪓 통행세를 내라는 산적',encBody('toll',`산적 대여섯이 통나무로 길을 막았습니다.<br>“이 길을 지나려면 통행세를 내야지. 한 사람 앞에 금전 ${c}!”`),[...(huntPurse(r,G.player)>=c?[{label:`내고 지나간다 (금전 ${c})`,value:'pay'}]:[]),{label:`💬 구슬린다 (매력 · ${encPc(t)})`,value:'talk'},...(sick?[{label:'먼 길로 돌아간다',value:0}]:[{label:`⚔ 호통치며 칼을 뽑는다 (무력 · ${encPc(w)})`,value:'war',cls:'primary'}])]);
  if(!a){encSay(r,'🪓','산적을 피해 먼 길로 돌아갔다.');return;}if(a==='pay'){huntPay(r,G.player,-c);encSay(r,'🪓',`통행세를 내고 지나왔다 (금전 −${c}).`,'','fail');return;}
  gainExp(o,3,a==='war'?'war':'cha');if(Math.random()<(a==='war'?w:t)){r.order=Math.min(100,r.order+(a==='war'?3:1));addFame(me,a==='war'?2:1,'길을 막은 산적을 물리침');encSay(r,'🪓',a==='war'?'산적들이 통나무를 버리고 달아났다 (치안 +3).':'산적 우두머리가 껄껄 웃으며 길을 열어 주었다 (치안 +1).','','win');}
  else{const l=Math.min(c*2,huntPurse(r,G.player));if(l)huntPay(r,G.player,-l);if(a==='war')wound(o,false);encSay(r,'🪓',`${a==='war'?`${cJo(o.name,'이','가')} 다치고 `:'말이 통하지 않아 '}짐을 빼앗겼다${l?` (금전 −${l})`:''}.`,'war','fail');}}

/* ---------- 잇기 ---------- */
// 순찰·탐색·인재 탐색을 마쳤을 때 (왕이나 부하에게 보낸 명령서는 빼고)
{const _dc=_doCommand;_doCommand=function(){const res=_dc.apply(this,arguments);if(UI._encC)UI._encC.res=res;return res;};}
{const _rc=runCmd;runCmd=function(c){const s=$('off-'+c),id=s?+s.value:0;UI._encC={};let r;try{r=_rc.apply(this,arguments);}finally{const x=UI._encC.res;UI._encC=null;if(['patrol','explore','search'].includes(c)&&x&&x.ok&&!x.order)encRoll(false,id);}return r;};}
{const _we=wExploreGo;wExploreGo=function(){const N=G.nations[G.player],a=N.ap,r=_we.apply(this,arguments);if(N.ap<a)encRoll(false);return r;};}
{const _id=infilDo;infilDo=function(k){const r=_id.apply(this,arguments);if(k==='explore'&&infilOf())encRoll(false);return r;};}
// 내 인물이 다른 고을로 옮겨 갔을 때
function encMove(){try{const me=G&&meOf();if(!me||UI.monthRun||MPX.pass)return;const k=G.me,ok=me.status==='active'&&!me.marching&&!!me.location,p=UI.encL,mv=ok&&p&&p.k===k&&p.g===G.scenario&&p.l&&p.l!==me.location&&Math.abs(G.turn-p.t)<=1&&hopsBetween(p.l,me.location,3)<=3;UI.encL={k,g:G.scenario,l:ok?me.location:0,t:G.turn};if(mv)encRoll(true);}catch(e){console.error(e);}}
{const _ra=refreshAll;refreshAll=function(){const r=_ra.apply(this,arguments);encMove();return r;};}
{const _ar=afterReport;afterReport=function(){const r=_ar.apply(this,arguments);encMove();return r;};}
