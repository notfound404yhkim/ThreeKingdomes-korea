/* ============================================================================
   보물 찾기와 고을 조사
   - 고을 조사: 순찰하거나 탐색하면 그 고을의 조사도(r.survey)가 오른다. 25·50·75·100%마다 무언가를 찾아낸다
   - 보물 의뢰: 주막에서 의뢰를 받거나 보물 지도를 산다. 단서가 가리키는 다른 고을로 가서 순찰·탐색하면 자리를 찾아낸다
   - 자리를 찾으면 내가 직접 가서 파낸다. 도굴꾼·무너지는 굴·돌문 글귀·묘지기가 막기도 한다
   - 의뢰는 내 인물에게 적어 둔다 (me.hunts). 남의 나라 고을은 잠입해서 찾는다
   ============================================================================ */
const SV_TIERS=[25,50,75,100],HUNT_MAX=3,HUNT_NEED={1:24,2:34,3:44};
CMD.explore={name:'고을 탐색',place:'wall',cost:0,stat:'int',desc:'골목과 들판, 옛터를 뒤져 고을을 조사한다. 보물 단서를 좇을 때 가장 빠르다.'};
CMD.patrol.desc='치안을 올린다. 둘러보는 동안 고을 조사도 조금 나아간다.';
FOCUS_CMDS.push('explore');CMD_SFX.explore='wall';CMD_ICON.push(['고을 탐색','cmRumor'],['고을 조사','cmPatrol']);
{const w=PLACES.find(p=>p.id==='wall');if(w&&!w.cmds.includes('explore'))w.cmds.push('explore');PLACE_DESC.wall='성벽 보수·순찰·탐색';VISIT_PLACES.inn+=' · 고을 탐색·보물 의뢰';}
INFIL_ACTS.explore={name:'탐색',icon:'🔍',alert:.6,desc:'성 안팎을 뒤져 보물 단서를 좇는다'};
// 보물 찾기로만 나오는 보물
const HUNT_ITEMS={
  bronzebell:{name:'팔주령',icon:'🔔',price:900,stats:{cha:4,int:1},desc:'여덟 가지 끝마다 방울이 달린 옛 제사장의 청동 방울.'},
  slimdagger:{name:'세형동검',icon:'🗡',kind:'무기',price:950,stats:{war:4,lead:1},desc:'아득한 옛날 족장이 지녔던 가늘고 긴 청동 검.'},
  curvedjade:{name:'비취 곱은옥',icon:'💚',price:1200,stats:{cha:4,pol:3},desc:'새벽 숲빛이 도는 굽은 옥. 옛 무덤에서만 나온다.'},
  hermitmap:{name:'선인의 산천도',icon:'📜',kind:'책',price:1300,stats:{int:4,lead:3},desc:'이름 모를 선인이 온 나라의 산줄기와 물길을 그린 두루마리.'},
  nightpearl:{name:'야광주',icon:'🔮',price:2000,stats:{cha:5,int:4},desc:'어두운 방을 달빛처럼 밝힌다는 구슬.'}};
for(const k in HUNT_ITEMS){ITEMS[k]={kind:'보물',special:1,hunt:1,...HUNT_ITEMS[k]};if(!ITEM_IDS.includes(k))ITEM_IDS.push(k);}

/* ---------- 고을 조사 ---------- */
// 지금의 조사 기록. 다른 나라가 조사한 것은 3할만 알려지고, 다 마친 고을은 1년 뒤 절반부터 다시 살필 수 있다 (읽기만 한다)
function survOf(r,n=G.player){const s=r.survey;if(!s)return {v:0,by:n,got:0,log:[]};if(s.by!==n)return {v:Math.min(20,Math.floor((s.v||0)*.3)),by:n,got:0,log:[]};
  if(s.done!=null&&G.turn-s.done>=12)return {v:50,by:n,got:2,log:(s.log||[]).slice(-4)};return {...s,log:(s.log||[]).slice()};}
const survPts=(o,key,apN)=>{const ex=key==='explore',st=ST(o,ex?'int':'war');return (ex?11:5)*(.7+st/200)*(FOCUS_MUL[apN]||1)*(hasSkill(o,'spy')?1.2:1)*(itemsOf(o).includes('geography')||itemsOf(o).includes('hermitmap')?1.25:1)*rnd(.9,1.12);};
// 고을 창고(방랑군이면 내 금전)에 넣는다
// 지닌 돈(o.pk, finance.js): 내가 쓰는 돈은 여기서 먼저 나간다. mine===0 이면 남이 내는 돈
const pkOf=o=>{o=o||meOf();return Math.max(0,Math.floor(o&&o.pk||0));};
function pkTake(v,o){o=o||meOf();const t=Math.min(pkOf(o),Math.max(0,v));if(t>0)o.pk=pkOf(o)-t;return v-t;}
// 내가 벌어들인 돈은 창고가 아니라 내가 지닌 돈이 된다 (떠돌이는 무리의 돈)
function huntPay(r,n,g,f,mine){if(g<0&&n===G.player&&mine!==0)g=-pkTake(-g);const N=G.nations[n],own=r&&r.owner===n;if(g>0&&n===G.player&&mine!==0&&!N.wander){const me=meOf();if(me){me.pk=pkOf(me)+Math.round(g);g=0;}}if(own){r.gold=Math.max(0,(r.gold||0)+(g||0));r.food=Math.max(0,(r.food||0)+(f||0));}else{if(g)N.gold=Math.max(0,N.gold+g);if(f)N.food=Math.max(0,N.food+f);}}
const huntPurse=(r,n,mine)=>(r&&r.owner===n?r.gold||0:G.nations[n].gold)+(n===G.player&&mine!==0?pkOf():0);
const huntSay=(n,s,k)=>{if(MPX.pass==='world')logTo(n,s,k);else if(n===G.player)logMsg(s,k);};
// 조사하다 찾아내는 것: 고을 사정에 맞는 것 가운데 하나
const SURV_FIND={
  talk:{ok:(r,n)=>r.owner===n&&r.loyalty<95,do:r=>{r.loyalty=Math.min(100,r.loyalty+4);return '백성의 억울한 사정을 듣고 풀어 주었다 (민심 +4)';}},
  den:{ok:(r,n)=>r.owner===n&&r.order<95,do:r=>{r.order=Math.min(100,r.order+6);const g=rint(3,9)*10;r.gold=(r.gold||0)+g;return `버려진 절터에 숨은 도둑 소굴을 찾아 흩어 놓았다 (치안 +6 · 금전 ${g})`;}},
  field:{ok:(r,n)=>r.owner===n&&r.agri<agriCap(r)-2,do:r=>{r.agri=Math.min(agriCap(r),r.agri+3);return '묵혀 둔 논밭을 찾아냈다 (농업 +3)';}},
  road:{ok:(r,n)=>r.owner===n&&r.comm<commCap(r)-2,do:r=>{r.comm=Math.min(commCap(r),r.comm+3);return '잊힌 옛 장삿길을 찾아냈다 (상업 +3)';}},
  talent:{ok:r=>G.ronin.some(p=>!p.found&&p.location===r.id),do:r=>{const p=pick(G.ronin.filter(p=>!p.found&&p.location===r.id));markFound(p,r.id);return `숨어 지내던 ${p.name}(${p.role})을(를) 찾아냈다 — 주막에서 만날 수 있다`;}},
  cache:{ok:()=>true,do:(r,n,t)=>{const g=rint(5,9)*10*(t+1),f=rint(10,20)*10*(t+1);huntPay(r,n,g,f);return `땅에 묻힌 옛 곳간을 찾아냈다 (금전 ${g} · 식량 ${f})`;}}};
function survFind(r,n,t,had){let L=[['talk','den','field','road'],['talent','field','road','den','cache'],['talent','cache','talk'],['cache']][t].filter(k=>SURV_FIND[k].ok(r,n)&&!had.includes(k));if(L.includes('talent')&&Math.random()<.6)L=['talent'];const k=pick(L.length?L:['cache']);had.push(k);let s=SURV_FIND[k].do(r,n,t);
  if(t===3&&Math.random()<.4){const id=randomItem(500);if(r.owner===n){vaultOf(r).push(id);s+=` · 옛터에서 ${ITEMS[id].icon} ${ITEMS[id].name}도 나와 보물고에 넣었다`;}else{huntPay(null,n,Math.round(ITEMS[id].price*.4));s+=` · 옛터에서 나온 ${ITEMS[id].name}을(를) 팔아 금전 ${Math.round(ITEMS[id].price*.4)}`;}}
  return s;}
// 조사도를 올린다. 찾아낸 것은 기록에 남고, 결과 글을 돌려준다
function survAdd(r,n,o,pts){const s=survOf(r,n),had=s.had?s.had.slice():[],was=s.v;s.v=Math.min(100,s.v+pts);s.by=n;const out=[];
  while(s.got<4&&s.v>=SV_TIERS[s.got]){const x=survFind(r,n,s.got,had);s.got++;s.log.push({t:`${G.year}.${G.month}`,s:x});out.push(x);}
  s.had=had;s.log=s.log.slice(-8);if(s.v>=100&&was<100){s.done=G.turn;if(o){addMerit(o,2);if(o.id===G.me&&n===G.player&&!MPX.pass)addFame(o,1,`${r.displayName} 구석구석을 조사함`);}}r.survey=s;
  const big=o&&o.id===G.me&&n===G.player&&!MPX.pass;for(const x of out)huntSay(n,`🔍 ${r.displayName} 조사: ${x}.`,big?'big':'');
  return `고을 조사 ${Math.round(s.v)}%${out.length?' — '+out.join(' / '):''}`;}

/* ---------- 순찰·탐색에 조사를 잇는다 ---------- */
{const _dc=_doCommand;_doCommand=function(n,key,rid,offId,arg,apN,mode){const res=_dc.apply(this,arguments);
  if(!res||!res.ok||res.order||key!=='patrol'&&key!=='explore'||!isHuman(n))return res;
  try{const r=R(rid),o=OFF(offId),pts=survPts(o,key,clampN(Math.floor(apN||1),1,3)),a=survAdd(r,n,o,pts),h=huntWork(o,n,rid,pts*(key==='patrol'?1.5:1.1));res.msg=fixJosa([res.msg,a,...h].filter(Boolean).join(' · ')).replace(/^\s*·\s*/,'');}catch(e){console.error(e);}
  return res;};}
{const _rc=runCmd;runCmd=function(){const r=_rc.apply(this,arguments);huntSpotAsk();return r;};}
// 방랑군: 머무는 고을을 둘러본다
function wExplore(){const e=wCheck();if(e)return {ok:false,msg:e};const me=meOf(),N=G.nations[G.player],r=R(me.location);N.ap--;gainExp(me,2,'int');const pts=survPts(me,'explore',1),a=survAdd(r,G.player,me,pts),h=huntWork(me,G.player,r.id,pts*1.1);return {ok:true,msg:fixJosa([`${cJo(r.displayName,'을','를')} 둘러보았다`,a,...h].join(' · '))};}
function wExploreGo(){wDo(wExplore);huntSpotAsk();}
// 남의 나라 고을: 잠입해서 찾는다 (조사 기록은 남기지 않고 보물 단서만 좇는다)
{const _ia=infilAct;infilAct=function(kind){const inf=infilOf(),rid=inf&&inf.r,me=meOf(),res=_ia.apply(this,arguments);if(kind!=='explore'||!res||!res.ok||!rid)return res;
  const h=huntWork(me,G.player,rid,survPts(me,'explore',1)*1.1),t=h.join(' · ')||`${R(rid).displayName} 구석구석을 뒤졌지만 눈에 띄는 것이 없다.`;res.msg=fixJosa((t+' '+(res.msg||'')).trim());return res;};}
{const _id=infilDo;infilDo=function(k){const r=_id.apply(this,arguments);if(k==='explore')huntSpotAsk();return r;};}

/* ---------- 보물 의뢰 ---------- */
const huntQ=(nm,a,b)=>`「${nm}」`+cJo(nm,a,b).slice(nm.length);
const huntsOf=o=>o&&o.hunts||[];
const huntById=id=>huntsOf(meOf()).find(h=>h.id===id);
const huntLeft=h=>h.cand.filter(c=>!h.ruled.includes(c));// 아직 가능성이 남은 고을
const HUNT_IMG=n=>encodeURI(ASSET+'18_주막의뢰/'+n+'.webp');
// 의뢰인: ask = 물건을 찾아 돌려 달라 (사례금), map = 보물 지도를 사서 내 것으로 삼는다
const HUNT_CL=[
  {k:'ask',n:'몰락한 집안의 후손',img:'04_먼_길_편지_전하기',s:'난리 통에 할아버님이 묻어 두신 가보가 있습니다. 찾아 주시면 사례는 넉넉히 하겠습니다.'},
  {k:'ask',n:'떠돌이 스님',img:'12_수상한_나그네_뒤밟기',s:'절이 불탈 때 스승께서 감춰 두신 물건이 있소. 부처님 곁으로 돌려놓고 싶소이다.'},
  {k:'ask',n:'늙은 상단 우두머리',img:'08_골동품_감정',s:'젊을 적 도적에게 빼앗긴 물건이 그 고을 어딘가에 묻혔다 하오. 늙은이의 마지막 소원이라오.'},
  {k:'map',n:'눈빛이 매서운 도굴꾼',img:'03_도굴꾼_잡기',fake:.15,s:'쉿, 목소리 낮추시오. 손을 씻으려고 이 지도를 파는 거요. 값만 쳐 주면 당신 것이오.'},
  {k:'map',n:'떠돌이 책장수',img:'08_골동품_감정',fake:.1,s:'헌책 사이에서 이런 그림이 나왔습니다. 저는 겁이 많아 못 갑니다만, 나리라면…'},
  {k:'map',n:'다리를 저는 늙은 뱃사람',img:'12_수상한_나그네_뒤밟기',fake:.08,s:'이 다리로는 이제 못 가오. 술값만 주면 내 평생 간직한 그림을 드리리다.'}];
const HUNT_SPOT={'강가마을':['물안개 걷히는 강가 버드나무 아래','옛 나루터 돌무지 곁'],'산악마을':['해가 늦게 드는 골짜기의 바위굴','벼락 맞은 소나무가 선 고갯마루'],'번화도시':['무너진 옛 관아 터의 우물 속','저잣거리 뒤편 버려진 창고 밑'],'시골마을':['돌담이 무너진 외딴집 뒤란','당산나무 뿌리 밑'],'변방지':['바람 부는 옛 봉수대 아래','버려진 초소의 마루 밑'],'평원마을':['들판 한가운데 외로운 옛 무덤','세 갈래 길 돌장승 밑'],'방어도시':['옛 성벽의 셋째 치 아래','허물어진 군기고 바닥']};
const huntDir=(a,b)=>{const p=MAP_DEF.regions[a-1],q=MAP_DEF.regions[b-1],d=Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI;return ['동쪽','동남쪽','남쪽','서남쪽','서쪽','서북쪽','북쪽','동북쪽'][(Math.round(d/45)+8)%8];};
// 내가 갈 수 있는 다른 고을들: 우리 땅(길이 이어진 네 고을 안)과, 드물게 맞닿은 남의 땅
function huntPlaces(src){const L=[];if(isWander()){for(const r of G.regions){const h=hopsBetween(src,r.id,3);if(h>=1&&h<=3)L.push({id:r.id,w:h===1?.6:1});}return L;}
  const own=regionsOf(G.player);for(const r of own){if(r.id===src)continue;const p=ownPath(G.player,src,r.id);if(p&&p.length-1<=4)L.push({id:r.id,w:p.length===2?.7:1});}
  const few=L.length<3,seen=new Set();for(const r of own)for(const x of neighborsOf(r.id)){if(seen.has(x)||R(x).owner===G.player||treaty(G.player,R(x).owner)==='동맹'||hopsBetween(src,x,4)>4)continue;seen.add(x);L.push({id:x,w:few?.8:.12});}
  return L;}
const huntPick=L=>{let x=Math.random()*L.reduce((a,b)=>a+b.w,0);for(const p of L){x-=p.w;if(x<=0)return p;}return L[L.length-1];};
function huntMake(src,force){const me=meOf(),pl=huntPlaces(src);if(!pl.length)return null;const f=myFame();
  let star=force||(x=>x<.5?1:x<.86?2:3)(Math.random()-Math.min(.1,-f/1500));if(!force&&f<15&&star===3)star=2;
  const lo=[0,0,480,1000][star],hi=[0,520,1100,9999][star],mine=itemsOf(me),on=huntsOf(me).map(h=>h.item),pool=ITEM_IDS.filter(id=>ITEMS[id].price>=lo&&ITEMS[id].price<=hi&&!ITEMS[id].beast&&relicOK(id)&&!mine.includes(id)&&!on.includes(id));if(!pool.length)return null;
  const rare=pool.filter(id=>ITEMS[id].hunt),item=rare.length&&Math.random()<.4?pick(rare):pick(pool),price=ITEMS[item].price;
  const t=huntPick(pl),r=R(t.id),cand=[t.id];let rest=pl.filter(p=>p.id!==t.id);while(cand.length<star&&rest.length){const p=huntPick(rest);cand.push(p.id);rest=rest.filter(x=>x!==p);}cand.sort((a,b)=>a-b);
  const cl=rint(0,HUNT_CL.length-1),C=HUNT_CL[cl],ob=star===1?[pick(['none','keeper','trap'])]:star===2?[pick(['trap','riddle','robber','keeper'])]:[pick(['riddle','trap']),'robber'];
  return {id:`${G.turn}-${src}-${rint(1000,9999)}`,item,rid:t.id,src,cl,star,cand,ruled:[],p:{},ob,st:0,spot:0,fake:Math.random()<(C.fake||0)?1:0,qz:rint(0,HUNT_QUIZ.length-1),
    cost:C.k==='map'?Math.max(20,Math.round(price*.12/10)*10):0,pay:C.k==='ask'?Math.round(price*.5/10)*10:0,mon:6+star*2,
    clue:`${R(src).displayName}에서 ${huntDir(src,t.id)}, ${pick(HUNT_SPOT[r.terrain]||HUNT_SPOT['시골마을'])}`};}
// 이 주막에 나온 보물 이야기: 석 달마다 바뀐다 (내 인물에게 적어 두어, 둘이 하는 판에서도 저마다 다르다)
function huntOffers(r){const me=meOf();if(!me)return [];const O=me.hofs||(me.hofs={});let q=O[r.id];if(q&&G.turn-q.t<3&&q.n===G.player)return q.L;
  const busy=r.nodeType==='왕도'||r.nodeType==='항구나루'||r.terrain==='번화도시',k=Math.random()<(busy?.1:.3)?0:1+(Math.random()<(busy?.5:.25)?1:0),L=[];for(let i=0;i<k;i++){const h=huntMake(r.id);if(h&&!L.some(x=>x.item===h.item))L.push(h);}
  O[r.id]={t:G.turn,n:G.player,L};for(const x of Object.keys(O))if(G.turn-O[x].t>=3)delete O[x];return L;}
const huntHere=rid=>{const me=meOf();return !!me&&me.status==='active'&&!me.travel&&!me.marching&&(me.location===rid&&(R(rid).owner===G.player||isWander())||(infilOf()||{}).r===rid);};
function huntTake(rid,hid){const me=meOf(),r=R(rid),L=huntOffers(r),h=L.find(x=>x.id===hid);if(!h)return toast('이미 지나간 이야기입니다');if(!huntHere(rid))return toast('이 고을에 있어야 의뢰를 받을 수 있습니다');
  if(huntsOf(me).length>=HUNT_MAX)return toast(`보물 찾기는 한꺼번에 ${HUNT_MAX}건까지 맡을 수 있습니다`);if(h.cost>huntPurse(r,G.player))return toast(`금전이 ${fmt(h.cost)} 필요합니다`);
  if(h.cost)huntPay(r,G.player,-h.cost);me.hofs[rid].L=L.filter(x=>x!==h);me.hunts=[...huntsOf(me),{...h,until:G.turn+h.mon}];
  logMsg(`🗺 ${HUNT_CL[h.cl].n}에게서 ${h.cost?'보물 지도를 샀다':'보물 의뢰를 받았다'}: ${ITEMS[h.item].name} — ${h.clue}.`,'big');toast(fixJosa(`${ITEMS[h.item].icon} ${ITEMS[h.item].name}을(를) 찾아 나섭니다 — ${huntLeft(h).map(x=>R(x).displayName).join(' · ')}에서 순찰하거나 탐색하세요`),5500);if(typeof actSfx==='function')actSfx('ok');MV.dirty=true;refreshAll();}
async function huntDrop(hid){const me=meOf(),h=huntById(hid);if(!h)return;const v=await ask('🗺 보물 찾기를 그만둘까요?',`<p>${ITEMS[h.item].icon} <b>${ITEMS[h.item].name}</b>의 단서를 버립니다.${h.pay?' 의뢰인이 실망합니다 (명성 −1).':''}</p>`,[{label:'계속 찾는다',value:0},{label:'그만둔다',value:1,cls:'danger'}]);if(!v)return;me.hunts=huntsOf(me).filter(x=>x.id!==hid);if(h.pay)addFame(me,-1,'보물 의뢰를 저버림');refreshAll();}
// 주막에서 단서 더 캐기: 틀린 고을 하나를 지운다
function huntAsk(hid,rid){const me=meOf(),h=huntById(hid),r=R(rid),N=G.nations[G.player];if(!h||!huntHere(rid))return;if(!selfAct(me))return toast('지금은 움직일 수 없습니다');if(N.ap<=0)return toast('이번 달 행동력이 없습니다');if(huntPurse(r,G.player)<30)return toast('술값 30금이 모자랍니다');
  huntPay(r,G.player,-30);buyTax(r,30);N.ap--;gainExp(me,1,'cha');const w=huntLeft(h).filter(x=>x!==h.rid);let m;if(w.length&&Math.random()<.45+ST(me,'cha')/220){const x=pick(w);h.ruled=[...h.ruled,x];m=`술잔을 돌리며 캐물었다 — ${R(x).displayName}에는 그런 것이 없다고 한다.`;}else m='술잔을 돌리며 캐물었지만 다들 고개를 저었다.';logMsg('🗺 '+m);toast(m,3500);refreshAll();}
// 순찰·탐색한 만큼 단서가 모인다. 내가 하면 다, 부하가 하면 절반
function huntWork(o,n,rid,pts){const out=[];for(const q of G.officers){if(q.nation!==n||!huntsOf(q).length)continue;const self=q===o;
    q.hunts=q.hunts.map(h0=>{if(h0.spot||!h0.cand.includes(rid)||h0.ruled.includes(rid))return h0;const h={...h0,p:{...h0.p},ruled:[...h0.ruled]},need=HUNT_NEED[h.star],nm=ITEMS[h.item].name,seen=q.id===G.me&&n===G.player||MPX.pass==='world';let m='';
      h.p[rid]=Math.min(need,(h.p[rid]||0)+pts*(self?1:.5)*(1+survOf(R(rid),n).v/250));
      if(rid===h.rid&&h.p[rid]>=need){h.spot=1;m=`${huntQ(nm,'이','가')} 묻힌 듯한 자리를 찾아냈다!`;}
      else if(rid!==h.rid&&h.p[rid]>=need*.45){h.ruled.push(rid);const L=huntLeft(h);m=`${huntQ(nm,'은','는')} 이 고을에 없다${L.length===1?` — 남은 곳은 ${R(L[0]).displayName}뿐`:''}`;}
      else if(seen)out.push(`「${nm}」 단서 ${Math.round(h.p[rid]/need*100)}%`);
      if(m){if(seen)out.push(m);huntSay(n,`🗺 ${R(rid).displayName}: ${o&&!self?o.name+'이(가) 알려 왔다 — ':''}${m}`,'big');}return h;});}
  return out;}
// 자리를 찾았고 내가 그 고을에 있으면 바로 파 볼지 묻는다
function huntSpotAsk(){const h=huntsOf(meOf()).find(h=>h.spot&&huntHere(h.rid));if(h)setTimeout(()=>{if($('modal').hidden)huntDig(h.id);},500);}

/* ---------- 파내기 ---------- */
// 돌문의 글귀 [물음, 맞는 답, 틀린 답들]
const HUNT_QUIZ=[['아침에는 길고 한낮에는 짧으며, 해가 지면 사라지는 것을 밟고 서라.','그림자',['바람','강물']],['날개 없이 날고 눈 없이 우는 것이 문을 연다.','구름',['매미','제비']],['먹을수록 늘어나고, 아무도 무르지 못하는 것의 수만큼 두드려라.','나이',['곡식','빚']],['이가 있어도 물지 못하고, 날마다 머리 위를 지나는 것을 바쳐라.','빗',['톱','칼']],['깎을수록 커지는 것의 이름을 말하라.','구멍',['산','나무']],['주인보다 남이 더 자주 부르는 것을 새겨라.','이름',['노래','문패']]];
const huntOdds=(o,k,star)=>clampN(.42+ST(o,k)/170-star*.08+(hasSkill(o,'spy')&&k==='int'?.08:0)+(k==='int'?dogNose(o):k==='war'?dogFight(o):0),.2,.95);
async function huntDig(hid){const me=meOf(),h0=huntById(hid);if(!h0||!h0.spot)return;const r=R(h0.rid);if(!huntHere(r.id))return toast(`${r.displayName}에 있어야 파낼 수 있습니다`);if(me.injured>0)return toast('다친 몸으로는 파낼 수 없습니다');if(UI._dig)return;UI._dig=true;const cp=$('cmd-pop');if(cp)cp.style.display='none';
  // 고친 의뢰를 다시 적는다 (목록이 바뀌어도 어긋나지 않게)
  const save=x=>{me.hunts=huntsOf(me).map(h=>h.id===hid?{...h,...x}:h);};const pc=v=>Math.round(v*100)+'%';
  const back=(m,hurt)=>{const need=HUNT_NEED[h0.star];save({spot:0,p:{...h0.p,[r.id]:Math.round(need*.6)}});if(hurt){wound(me,false);m+=' 다치기까지 했다.';}logMsg(`🗺 ${r.displayName}: ${m}`,'war');toast(m+' 조금 더 살펴 다시 자리를 찾아야 합니다.',5000);if(typeof actSfx==='function')actSfx('fail');};
  const head=(img,t)=>`<div class="q-banner"><img src="${HUNT_IMG(img)}" alt=""><p>${t}</p></div>`,it=ITEMS[h0.item],store=()=>huntPurse(r,G.player);
  try{
    for(let i=h0.st;i<h0.ob.length;i++){let k=h0.ob[i];const fightOK=r.owner===G.player||isWander();if(k==='robber'&&!fightOK)k='watch';
      if(k==='none')continue;
      if(k==='trap'){const a=huntOdds(me,'int',h0.star),b=huntOdds(me,'war',h0.star),c=h0.star*30+20,v=await ask('⛏ 무너질 듯한 굴',head('08_골동품_감정',`${esc(h0.clue)}. 흙을 걷어 내자 좁은 굴이 나왔다. 천장에서 돌가루가 떨어진다.`),[{label:'다음에',value:0},{label:`조심스레 더듬어 들어간다 (지략 · ${pc(a)})`,value:'int'},{label:`힘으로 버티며 뚫는다 (무력 · ${pc(b)})`,value:'war'},{label:`버팀목을 받친다 (금전 ${c}${store()<c?' — 모자람':''})`,value:'gold',cls:'primary'}]);
        if(!v||v==='gold'&&store()<c){if(v)toast('금전이 모자랍니다');return;}if(v==='gold')huntPay(r,G.player,-c);else{gainExp(me,2,v);if(Math.random()>(v==='int'?a:b)){back('굴이 무너져 물러났다.',Math.random()<.5);return;}}}
      else if(k==='riddle'){const q=HUNT_QUIZ[h0.qz%HUNT_QUIZ.length],op=[q[1],...q[2]].sort(()=>Math.random()-.5),v=await ask('🪨 돌문의 글귀',head('08_골동품_감정',`흙 속에서 돌문이 드러났다. 이끼를 긁어 내자 글귀가 보인다.`)+`<p class="hunt-q">「${q[0]}」</p>`,[{label:'다음에',value:0},...op.map(x=>({label:x,value:x}))]);
        if(!v)return;gainExp(me,1,'int');if(v!==q[1]){save({qz:(h0.qz+1)%HUNT_QUIZ.length});h0.qz=(h0.qz+1)%HUNT_QUIZ.length;back('돌문이 우르릉 울리더니 굳게 닫혔다.',false);return;}toast('돌문이 스르르 열렸다!',2200);}
      else if(k==='keeper'){const a=huntOdds(me,'cha',h0.star),b=huntOdds(me,'int',h0.star),c=h0.star*40+30,v=await ask('👴 묘지기',head('04_먼_길_편지_전하기','등불을 든 묘지기가 앞을 막아선다. “여기가 어디라고 함부로 삽을 대시오!”'),[{label:'물러난다',value:0},{label:`사정을 말하고 설득한다 (매력 · ${pc(a)})`,value:'cha'},{label:`밤을 틈타 몰래 판다 (지략 · ${pc(b)})`,value:'int'},{label:`제사 비용을 대 준다 (금전 ${c}${store()<c?' — 모자람':''})`,value:'gold',cls:'primary'}]);
        if(!v||v==='gold'&&store()<c){if(v)toast('금전이 모자랍니다');return;}if(v==='gold'){huntPay(r,G.player,-c);if(r.owner===G.player)r.loyalty=Math.min(100,r.loyalty+1);}else{gainExp(me,2,v);if(Math.random()>(v==='cha'?a:b)){if(v==='int')addFame(me,-1,'남의 무덤을 파다 들킴');back(v==='cha'?'묘지기는 끝내 고개를 저었다.':'묘지기에게 들켜 쫓겨났다.',false);return;}}}
      else if(k==='watch'){const a=huntOdds(me,'int',h0.star),b=huntOdds(me,'war',h0.star),v=await ask('🔦 횃불이 다가온다',head('12_수상한_나그네_뒤밟기','남의 나라 땅이라 병사를 부를 수 없다. 도굴꾼 몇이 횃불을 들고 다가온다.'),[{label:'물러난다',value:0},{label:`숨죽여 따돌린다 (지략 · ${pc(a)})`,value:'int',cls:'primary'},{label:`혼자 맞선다 (무력 · ${pc(b)})`,value:'war'}]);
        if(!v)return;gainExp(me,2,v);if(Math.random()>(v==='int'?a:b)){back('도굴꾼들에게 쫓겨 물러났다.',v==='war'||Math.random()<.3);return;}}
      else if(k==='robber'){const fr=await fightFlow(r,`⚱ 도굴꾼 무리 — ${esc(r.displayName)}`,head('03_도굴꾼_잡기','같은 보물을 노리던 도굴꾼 무리가 자리를 지키고 있다. “먼저 본 사람이 임자지!”'),'도적떼',gangTroops(Q_FOE.graverob(),h0.star>=3?2:1),false,{sk:Q_FIELD.graverob});
        if(!fr)return;if(!fr.won){back('도굴꾼 무리에게 밀려났다.',false);return;}if(fr.lost)logMsg(`도굴꾼을 쫓아냈다 (병사 ${fmt(fr.lost)}명을 잃음).`);}
      h0.st=i+1;save({st:i+1});}
    await huntGet(hid,r);
  }catch(e){console.error(e);}finally{UI._dig=false;if(cp)cp.style.display='';refreshAll();}}
// 보물을 손에 넣고, 어떻게 할지 정한다
async function huntGet(hid,r){const me=meOf(),h=huntById(hid);if(!h)return;const it=ITEMS[h.item],C=HUNT_CL[h.cl],star=h.star,end=()=>{me.hunts=huntsOf(me).filter(x=>x.id!==hid);};
  gainExp(me,1+star,'int');addMerit(me,star);if(typeof actSfx==='function')actSfx('win');
  if(h.fake){const g=rint(4,9)*10;end();huntPay(r,G.player,g);addFame(me,1,'가짜 보물 소동');logMsg(`🗺 ${r.displayName}에서 상자를 파냈지만 ${it.name}은(는) 흙으로 빚은 가짜였다. 함께 있던 엽전 ${g}금만 챙겼다.`,'event');await ask('📦 가짜였다!',`<p>상자를 열자 흙으로 빚은 ${esc(cJo(it.name,'이','가'))} 나왔다. ${esc(C.n)}에게 속은 모양이다.</p><p class="small">바닥에 깔린 엽전 ${g}금은 챙겼습니다.</p>`,[{label:'허탈하게 웃는다',value:1,cls:'primary'}]);return;}
  const coin=star*rint(3,7)*10,fl=itemsOf(me).length>=ITEM_HOLD,vr=isWander()?null:r.owner===G.player?r:vaultHome(me),sell=Math.round(it.price*.6/10)*10,B=[];
  if(h.pay)B.push({label:`🤝 의뢰인에게 돌려준다 (사례금 ${h.pay} · 명성 +${star*4})`,value:'give',cls:'primary'});
  if(!fl)B.push({label:`내가 지닌다${h.pay?` (명성 −${star*2})`:` (명성 +${star*2})`}`,value:'keep',cls:h.pay?'':'primary'});
  if(vr)B.push({label:`${esc(vr.displayName)} 보물고에 넣는다${h.pay?` (명성 −${star*2})`:''}`,value:'vault',cls:!h.pay&&fl?'primary':''});
  if(!h.pay)B.push({label:`판다 (금전 ${sell})`,value:'sell'});
  huntPay(r,G.player,coin);end();
  let v=await ask(`✨ ${cJo(it.name,'을','를')} 찾았다!`,`<div class="hunt-get">${itemCard(h.item)}</div><p class="small">${esc(h.clue)}에서 파냈습니다. 함께 묻혀 있던 금전 ${coin}도 챙겼습니다.${fl?` 이미 ${ITEM_HOLD}가지를 지니고 있어 더 지닐 수 없습니다.`:''}</p>`,B);
  if(v==null)v=h.pay?'give':!fl?'keep':vr?'vault':'sell';
  const s0=`${r.displayName}에서 ${it.icon} ${it.name}을(를) 찾아냈다`;let m;const greed=h.pay&&v!=='give';
  if(v==='give'){huntPay(r,G.player,h.pay);const q=R(h.src);if(q.owner===G.player)q.loyalty=Math.min(100,q.loyalty+2);m=`${s0} — ${C.n}에게 돌려주고 사례금 ${h.pay}을(를) 받았다.`;addFame(me,star*4,`${it.name}을(를) 찾아 돌려줌`);}
  else if(v==='sell'){huntPay(r,G.player,sell);m=`${s0} — ${sell}금에 팔았다.`;addFame(me,star,`${it.name}을(를) 찾아냄`);}
  else if(v==='vault'||v!=='keep'&&fl&&vr){vaultOf(vr).push(h.item);m=`${s0} — ${vr.displayName} 보물고에 넣었다.`;addMerit(me,star);addFame(me,greed?-star*2:star*2,greed?`의뢰받은 ${it.name}을(를) 돌려주지 않음`:`${it.name}을(를) 찾아냄`);}
  else if(fl){huntPay(r,G.player,sell);m=`${s0} — 지닐 수 없어 ${sell}금에 팔았다.`;}
  else{me.items=[...itemsOf(me),h.item];m=`${s0} — 내가 지니기로 했다.`;addFame(me,greed?-star*2:star*2,greed?`의뢰받은 ${it.name}을(를) 돌려주지 않음`:`${it.name}을(를) 찾아냄`);}
  logMsg('✨ '+m,'big');toast(fixJosa(m),5000);}
// 달마다: 기한이 지난 의뢰는 사라진다 (달이 넘어가기 바로 앞에 돈다)
function huntMonthly(){for(const o of G.officers){const L=huntsOf(o);if(!L.length)continue;const gone=L.filter(h=>h.until<=G.turn+1);if(!gone.length)continue;o.hunts=L.filter(h=>h.until>G.turn+1);if(isMeAny(o.id))for(const h of gone)logTo(o.nation,`🗺 ${ITEMS[h.item].name}의 단서가 식었다 — 누군가 먼저 파 갔다고 한다.`,'event');}}
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);if(worldPass())try{huntMonthly();}catch(e){console.error(e);}return r;};}

/* ---------- 화면 ---------- */
const huntStars=n=>`<span class="q-star">${'★'.repeat(n)}${'☆'.repeat(3-n)}</span>`;
function huntMap(rid){closeModal();show('strategy');MV.sel=rid;mapFocus(rid);refreshAll();}
// 후보 고을 한 줄: 찾은 정도와 거기로 가는 길
function huntPlace(h,c,rid){const r=R(c),need=HUNT_NEED[h.star],no=h.ruled.includes(c),p=Math.round((h.p[c]||0)/need*100),here=huntHere(c),own=r.owner===G.player;
  return `<div class="hunt-pl${no?' no':''}"><b>${esc(r.displayName)}</b><small class="muted">${own?'우리 땅':esc(r.owner)}${here?' · 여기':''}</small>${no?'<small>없음</small>':`<span class="bar"><i style="width:${h.spot&&c===h.rid?100:p}%"></i></span><small>${h.spot&&c===h.rid?'자리 찾음':p+'%'}</small>${here?'':`<button class="small" onclick="huntMap(${c})">지도에서 보기</button>`}`}</div>`;}
function huntRow(h,rid){const it=ITEMS[h.item],L=huntLeft(h),inn=UI.place==='inn'&&rid!=null&&huntHere(rid);
  return `<div class="quest hunt"><span class="q-img hunt-ic">${it.icon}</span><div class="q-main"><b>${it.name}</b> ${huntStars(h.star)} <span class="small muted">${itemStatTxt(h.item)} · ${Math.max(0,h.until-G.turn)}달 남음${h.pay?` · 사례금 ${h.pay}`:' · 내 보물'}</span><div class="small">「${esc(h.clue)}」</div>${h.cand.map(c=>huntPlace(h,c,rid)).join('')}
    <div class="line hunt-act">${h.spot?huntHere(h.rid)?`<button class="primary small" onclick="huntDig('${h.id}')">⛏ 보물 파내기</button>`:`<span class="small" style="color:#ffe9a8">자리를 찾았습니다 — ${esc(R(h.rid).displayName)}에 직접 가면 파낼 수 있습니다</span>`:''}${!h.spot&&inn&&L.length>1?`<button class="small" onclick="huntAsk('${h.id}',${rid})">🍶 단서 더 캐기 ⚡1 · 금전 30</button>`:''}<button class="small" onclick="huntDrop('${h.id}')">그만두기</button></div></div></div>`;}
// 보물을 찾는 의뢰도 주막 의뢰와 한 목록에 함께 놓인다 (fame.js questListHTML 끝에 이어 붙임)
function huntInnHTML(r){return '';}
const huntInnN=r=>meOf()&&huntHere(r.id)?huntOffers(r).length:0;
function huntListHTML(r){const me=meOf();if(!me)return '';const H=huntsOf(me),here=huntHere(r.id),L=here?huntOffers(r):[],full=H.length>=HUNT_MAX;
  return `${L.length?`<div class="quests">${L.map(h=>{const C=HUNT_CL[h.cl],it=ITEMS[h.item],lack=h.cost>huntPurse(r,G.player);return `<div class="quest hunt"><span class="q-img"><img src="${HUNT_IMG(C.img)}" alt=""></span><div class="q-main"><b>${C.n}</b> ${huntStars(h.star)}<div class="small">“${C.s}”</div><div class="small">${it.icon} <b>${it.name}</b> <span class="muted">${itemStatTxt(h.item)}</span> · 「${esc(h.clue)}」</div><div class="small muted">짐작 가는 곳 ${h.cand.map(c=>esc(R(c).displayName)).join(' · ')} · 기한 ${h.mon}달</div><div class="small q-rw">${h.pay?`찾아 주면 사례금 ${h.pay} · 명성 +${h.star*4}`:'찾으면 내 보물'}</div></div>
      <div class="q-act"><button class="primary small" ${full||lack?'disabled':''} onclick="huntTake(${r.id},'${h.id}')">${h.cost?`지도 사기 ${costMark(`금전 ${h.cost}`)}`:'의뢰 받기'}</button></div></div>`;}).join('')}</div>${full?`<p class="small muted">보물 찾기는 한꺼번에 ${HUNT_MAX}건까지 맡을 수 있습니다.</p>`:''}`:''}${H.length?`<h5 class="hunt-h">🗺 찾아 나선 보물 ${H.length}/${HUNT_MAX}</h5><div class="quests">${H.map(h=>huntRow(h,r.id)).join('')}</div>`:''}${H.length||L.length?'<p class="small muted">보물은 단서가 가리키는 고을에서 <b>순찰</b>하거나 <b>고을 탐색</b>을 하면 자리를 찾아 파낼 수 있습니다. 남의 나라 고을은 잠입해서 탐색합니다.</p>':''}`;}
const survBar=s=>`<div class="surv-bar"><i style="width:${s.v}%"></i>${SV_TIERS.map((t,i)=>`<em class="${s.got>i?'on':''}" style="left:${t}%"></em>`).join('')}</div>`;
// 고을 정보 쪽의 「고을 조사」 칸 (시설 안에서도 오른쪽 아래 정보에 함께 보인다). 방랑군은 주막에서 탐색 단추와 함께
function survFold(r){const s=survOf(r),H=huntsOf(meOf()).filter(h=>h.cand.includes(r.id)&&!h.ruled.includes(r.id)),nx=SV_TIERS[s.got];
  return fold('rg-survey',`🔍 고을 조사 <span class="fold-sum on">${Math.round(s.v)}%</span>`,`${survBar(s)}<p class="small muted" style="margin:4px 0">${s.v>=100?'구석구석 다 살폈습니다. 1년 뒤 다시 살필 수 있습니다.':`성벽·망루에서 <b>순찰</b>하거나 <b>고을 탐색</b>을 하면 오릅니다. ${nx}%가 되면 무언가를 찾아냅니다.`}</p>${s.log.length?`<div class="surv-log">${s.log.slice().reverse().map(l=>`<div class="small"><span class="muted">${l.t}</span> ${esc(fixJosa(l.s))}</div>`).join('')}</div>`:''}${H.length?`<h5 class="hunt-h">이 고을의 보물 단서</h5><div class="quests">${H.map(h=>huntRow(h,r.id)).join('')}</div>`:''}`);}
function survCardHTML(r){const s=survOf(r),H=huntsOf(meOf()).filter(h=>h.cand.includes(r.id)&&!h.ruled.includes(r.id)),me=meOf(),w=isWander(),dis=w&&(wCheck()||me.location!==r.id);
  return `<div class="cmd"><h4>🔍 고을 조사<span class="small">조사도 ${Math.round(s.v)}%</span></h4><p class="small">${w?'고을을 둘러보면':'순찰하거나 탐색하면'} 조사도가 오릅니다. 25·50·75·100%마다 숨은 인재, 묻힌 곳간, 묵은 땅 같은 것을 찾아냅니다. 다 조사한 고을은 1년 뒤 다시 살필 수 있습니다.</p>${survBar(s)}
    ${w?`<div class="line" style="margin-top:6px"><button class="primary" ${dis?`disabled title="${esc(String(wCheck()||''))}"`:''} onclick="wExploreGo()">🔍 고을 탐색 ⚡1</button></div>`:''}
    ${s.log.length?`<div class="surv-log">${s.log.slice().reverse().map(l=>`<div class="small"><span class="muted">${l.t}</span> ${esc(fixJosa(l.s))}</div>`).join('')}</div>`:'<p class="small muted">아직 찾아낸 것이 없습니다.</p>'}
    ${H.length?`<h5 class="hunt-h">이 고을의 보물 단서</h5><div class="quests">${H.map(h=>huntRow(h,r.id)).join('')}</div>`:''}</div>`;}
// 전략 지도 오른쪽 칸: 고른 고을의 조사도와 보물 단서
function survSideHTML(id){const r=R(id),me=meOf();if(!me)return '';const mine=r.owner===G.player,w=isWander(),s=survOf(r),H=huntsOf(me).filter(h=>h.cand.includes(id)&&!h.ruled.includes(id)),here=huntHere(id);if(!H.length&&!mine&&!(w&&here))return '';
  return `<div class="surv-side">${mine||w?`<div class="small">🔍 고을 조사 <b>${Math.round(s.v)}%</b></div>${survBar(s)}`:''}${H.map(h=>`<div class="small hunt-side">${ITEMS[h.item].icon} <b>${ITEMS[h.item].name}</b> ${h.spot&&h.rid===id?'자리를 찾았습니다':`단서 ${Math.round((h.p[id]||0)/HUNT_NEED[h.star]*100)}%`}${h.spot&&h.rid===id&&here?` <button class="primary small" onclick="huntDig('${h.id}')">⛏ 파내기</button>`:!here?` <span class="muted">— ${mine||w?'가서 '+(w?'탐색':'순찰·탐색'):'잠입해서 탐색'}</span>`:''}</div>`).join('')}${w&&here?`<button class="small" ${wCheck()?'disabled':''} onclick="wExploreGo()">🔍 고을 탐색 ⚡1</button>`:''}</div>`;}
// 지도 표시: 보물이 있을 만한 고을
{const _mr=mapRender;mapRender=function(){_mr.apply(this,arguments);if(!G||!MV.cv||!MV.V)return;const H=huntsOf(meOf());if(!H.length)return;const V=MV.V,ctx=MV.ctx,lod=V.s/V.dpr,q=MK*Math.max(1,13/(22*MK*lod)),m={};for(const h of H)for(const c of h.spot?[h.rid]:huntLeft(h))m[c]=Math.max(m[c]||0,h.spot?2:1);
  ctx.save();ctx.setTransform(V.s,0,0,V.s,-V.x0*V.s,-V.y0*V.s);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${15*q}px "Segoe UI Emoji",sans-serif`;
  for(const c in m){const d=MAP_DEF.regions[c-1],x=d.x-24*q,y=d.y+4*q+(m[c]>1?2*q*Math.sin(MV.pulse*4):0);ctx.fillStyle='rgba(58,38,8,.92)';ctx.strokeStyle=m[c]>1?'#ffe27a':'#c9a04e';ctx.lineWidth=2*q;ctx.beginPath();ctx.arc(x,y,12*q,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.fillText(m[c]>1?'⛏':'🗺',x,y+q);}
  ctx.restore();};}
// 백성도 아는 만큼 귀띔한다: 진짜 자리면 수상한 이야기, 아니면 금시초문
{const _tl=townLines;townLines=function(r,k){const L=_tl.apply(this,arguments);try{for(const h of huntsOf(meOf())){if(h.spot||!h.cand.includes(r.id)||h.ruled.includes(r.id))continue;const nm=ITEMS[h.item].name;if(h.rid===r.id)L.push([6,['밤이면 저쪽에서 이상한 불빛이 어른거린다오.','얼마 전에도 삽을 든 외지인이 다녀갔소.',`${nm}? 할아버지께 들은 적이 있는 것 같소만…`]]);else L.push([5,[`${nm}? 여기선 처음 듣는 이야기요.`,'보물이라니, 이 고을엔 파 볼 만한 데도 없소.']]);}}catch(e){console.error(e);}return L;};}
// 주막에 들어서면 이야기꾼이 먼저 말을 건다 (이야기마다 한 번)
{const _op=UI.openPlace;UI.openPlace=function(pid){const r=_op.apply(this,arguments);if(pid==='inn'&&G&&!(MPX.on&&MPX.pass))setTimeout(()=>{try{huntMeet();}catch(e){console.error(e);}},700);return r;};}
async function huntMeet(){const rid=UI.region,me=meOf();if(UI.screen!=='region'||UI.place!=='inn'||!rid||!$('modal').hidden||$('cmd-pop')||!huntHere(rid)||!selfAct(me)||huntsOf(me).length>=HUNT_MAX)return;const r=R(rid),h=huntOffers(r).filter(x=>!x.seen).sort((a,b)=>b.star-a.star)[0];if(!h)return;for(const x of huntOffers(r))x.seen=1;
  const C=HUNT_CL[h.cl],it=ITEMS[h.item],lack=h.cost>huntPurse(r,G.player),v=await ask(`🗺 ${C.n}`,`<div class="q-banner"><img src="${HUNT_IMG(C.img)}" alt=""><p>${cJo(C.n,'이','가')} 곁에 와 앉는다. “${C.s}”</p></div><div class="hunt-get">${itemCard(h.item)}</div><p class="small">단서: 「${esc(h.clue)}」 · 짐작 가는 곳 ${h.cand.map(c=>`<b>${esc(R(c).displayName)}</b>`).join(' · ')}<br>기한 ${h.mon}달 · ${h.pay?`찾아 주면 사례금 ${h.pay}과 명성`:'찾으면 내 보물'}</p>`,[{label:'나중에 생각한다',value:0},{label:h.cost?`지도를 산다 (금전 ${h.cost}${lack?' — 모자람':''})`:'의뢰를 받는다',value:1,cls:'primary'}]);
  if(v)huntTake(rid,h.id);}
