/* ============================================================================
   물건 주고받기: 지닌 것은 무엇이든 주고, 상대가 지닌 것을 달라고 청한다. 소속 없는 재야 인재와도 된다
   - 상대 열쇠: 'o'+인물 id · 'r'+재야 rid. 재야에게 준 물건은 G.ronin 의 그 사람(p.items · bag · wine · opi · notes)에게 쌓이고, 벼슬하면 따라간다(xgCarry)
   - 물건 갈래 t: item 보물·애장품 · bag 장터 물품 · wine 술 · opi 아편 · note 기록 · pup 강아지(주기만) · buy 사서 주는 선물(주기만)
   - 주기: 친밀이 오른다. 재야는 한 달에 한 번 (p.giftT). 받기: 행동력 1 · 한 사람에게 한 달에 한 번 (askT) · 받은 만큼 친밀이 내려간다
   ============================================================================ */
const xgT=key=>{const id=+String(key).slice(1);if(key[0]==='r'){const p=roninById(id);return p?{key,ron:true,h:p,name:p.name}:null;}const o=OFF(id);return o?{key,ron:false,h:o,name:o.name}:null;};
const xgBond=T=>T.ron?Math.round(T.h.bond||0):Math.round(bondOf(meOf(),T.h));
const xgHuman=T=>!T.ron&&isMeAny(T.h.id);
function xgWhy(T){const me=meOf();if(!T||!me)return '만날 수 없습니다';if(!T.ron)return meetCheck(me,T.h)||'';if(!T.h.found)return '아직 누구인지 모릅니다';if(me.status!=='active'||me.travel||me.marching)return '지금은 길 위에 있습니다';return me.location===T.h.location?'':`${cJo(T.name,'은','는')} ${R(T.h.location).displayName}에 있습니다. 그곳으로 가야 만날 수 있습니다`;}
// 친밀(과 같은 나라면 충성)을 바꾸고 실제로 바뀐 만큼을 돌려준다
function xgAdd(T,g){const me=meOf(),b0=xgBond(T),h=T.h;if(T.ron){h.bond=clampN((h.bond||0)+(g>0?Math.max(1,Math.round(g*Math.max(.3,1-(h.bond||0)/120))):g),0,100);}else{addBond(me,h,g);if(h.nation===me.nation&&!h.king&&!isMeAny(h.id))h.loyalty=clampN((h.loyalty||0)+g/4,0,100);}return xgBond(T)-b0;}
const xgSum=d=>`친밀 ${d<0?'−':'+'}${Math.abs(d)}`;
/* ---------- 금전과 비단: k 는 얼마인지 ---------- */
const XG_GOLD=[50,100,300,1000],XG_SILK=[1,5,10];
const xgPurse=h=>{const me=meOf();if(h===me)return Math.floor(pactPurse());return G.officers.includes(h)&&isMeAny(h.id)?pkOf(h):Math.max(0,Math.floor(h.coin||0));};
function xgPurseAdd(h,v){const me=meOf();if(h===me)huntPay(R(me.location),G.player,v);else if(G.officers.includes(h)&&isMeAny(h.id))h.pk=Math.max(0,pkOf(h)+v);else h.coin=Math.max(0,(h.coin||0)+v);}
const xgCash=(h,hide)=>[...XG_GOLD.filter(v=>hide||xgPurse(h)>=v).map(v=>({t:'gold',k:String(v),ic:'💰',nm:`금전 ${fmt(v)}`,c:1})),...XG_SILK.filter(v=>bagN(h,'silk')>=v).map(v=>({t:'silk',k:String(v),ic:'🧵',nm:`비단 ${v}필`,c:1}))];
// 물건값 (값을 치르고 사올 때의 잣대)
const xgWorth=(t,k)=>Math.max(5,Math.round(t==='item'?ITEMS[k].price:t==='bag'?BAGS[k].p:t==='wine'?WINES[k].p:t==='wg'?WGIFTS[k].p:t==='game'?GAME[k].p:t==='silk'?k*12:t==='gold'?+k:t==='opi'?150:t==='pup'?200:40));
// 돈과 비단 선물은 한 달에 받은 것을 모아서 친밀로 친다 (나누어 주어도 이득이 없다)
const xgPour=(t,k)=>t==='gold'?+k:k*20,xgPourG=(h,v,p)=>{const s=h.gft&&h.gft.t===G.turn?h.gft.v:0;return Math.max(1,Math.round((Math.sqrt(s+v)-Math.sqrt(s))*.58*({ambit:1.35,sly:1.25,just:.6,care:.85}[p]||1)));};
/* ---------- 지닌 것 ---------- */
// hide: 다른 사람이 맡은 인물의 남모르는 물건(사약·아편)은 보이지 않는다
function xgHold(h,own,hide){const L=[],me=meOf();for(const id of new Set(h.items||[]))if(ITEMS[id])L.push({t:'item',k:id,ic:ITEMS[id].icon,nm:ITEMS[id].name,c:h.items.filter(x=>x===id).length,d:itemStatTxt(id)});
  for(const k in BAGS)if(k!=='silk'&&bagN(h,k)&&!(hide&&k==='poison'))L.push({t:'bag',k,ic:BAGS[k].i,nm:BAGS[k].n,c:bagN(h,k)});
  for(const k in WINES)if(wineN(h,k))L.push({t:'wine',k,ic:'🍶',nm:WINES[k].n,c:wineN(h,k)});
  if(opiOf(h).have>0&&!hide)L.push({t:'opi',k:'opi',ic:'🌺',nm:'아편 1첩',c:opiOf(h).have});
  for(const k in WGIFTS)if((h.wgift||{})[k]>0)L.push({t:'wg',k,ic:WGIFTS[k].i,nm:WGIFTS[k].n,c:h.wgift[k]});for(const k in GAME)if(gameOf(h)[k]>0)L.push({t:'game',k,ic:GAME[k].ic,nm:GAME[k].n,c:gameOf(h)[k]});
  L.push(...xgCash(h,hide));
  for(const n of notesOf(h))if((n.k==='memo'||n.k==='war')&&(own||n.gvId===me.id))L.push({t:'note',k:String(n.id),ic:NOTE_K[n.k][0],nm:n.ti,c:1,d:NOTE_K[n.k][1]});
  if(own)for(const d of pupsOf(h))L.push({t:'pup',k:String(d.id),ic:'🐕',nm:'강아지',c:1,d:`${DOG_COL[d.col][0]} · ${dogSex(d)}`});return L;}
const xgFind=(h,t,k)=>xgHold(h,true).find(x=>x.t===t&&x.k===String(k));
// 옮길 수 없는 까닭
function xgRoom(to,name,t,k,human){const full=`${cJo(name,'은','는')} 더 지닐 수 없습니다`;if(t==='item')return (to.items||[]).length>=ITEM_HOLD?full+` (소지품 ${ITEM_HOLD}칸)`:'';if(t==='bag')return bagN(to,k)>=BAGS[k].max?full+` (${BAGS[k].max}개까지)`:'';if(t==='wine')return wineN(to,k)>=WINE_MAX?full+` (${WINE_MAX}병까지)`:'';if(t==='opi')return opiOf(to).have>=OPI.max?full:'';if(t==='silk')return bagN(to,'silk')+ +k>BAGS.silk.max?full+` (비단 ${BAGS.silk.max}필까지)`:'';if(t==='note')return human&&notesOf(to).length>=NOTE_MAX?full:'';return '';}
function xgMove(from,to,t,k,gift){if(t==='item'){const a=(from.items||[]).slice(),i=a.indexOf(k);if(i<0)return false;a.splice(i,1);from.items=a;to.items=[...(to.items||[]),k];}
  else if(t==='bag'){if(!bagN(from,k))return false;from.bag={...from.bag,[k]:bagN(from,k)-1};to.bag={...(to.bag||{}),[k]:bagN(to,k)+1};}
  else if(t==='silk'){const v=+k;if(bagN(from,'silk')<v)return false;from.bag={...from.bag,silk:bagN(from,'silk')-v};to.bag={...(to.bag||{}),silk:bagN(to,'silk')+v};if(gift)to.gft={t:G.turn,v:(to.gft&&to.gft.t===G.turn?to.gft.v:0)+xgPour(t,k)};}
  else if(t==='gold'){const v=+k;if(xgPurse(from)<v)return false;xgPurseAdd(from,-v);xgPurseAdd(to,v);if(gift)to.gft={t:G.turn,v:(to.gft&&to.gft.t===G.turn?to.gft.v:0)+xgPour(t,k)};}
  else if(t==='wg'){const n=(from.wgift||{})[k]||0;if(!n)return false;from.wgift={...from.wgift,[k]:n-1};to.wgift={...(to.wgift||{}),[k]:((to.wgift||{})[k]||0)+1};}
  else if(t==='game'){if(!gameOf(from)[k])return false;gameAdd(from,k,-1);gameAdd(to,k,1);}
  else if(t==='wine'){if(!wineN(from,k))return false;from.wine={...from.wine,[k]:wineN(from,k)-1};to.wine={...(to.wine||{}),[k]:wineN(to,k)+1};}
  else if(t==='opi'){if(opiOf(from).have<1)return false;opiSet(from,{have:opiOf(from).have-1});opiSet(to,{have:opiOf(to).have+1});}
  else if(t==='note'){const n=notesOf(from).find(x=>x.id===+k);if(!n)return false;const {id,...x}=n;noteDel(from,+k);if(gift)noteAdd(to,{...x,...gift(n)});else{delete x.gv;delete x.gvId;delete x.gt;if(x.byId===to.id){delete x.by;delete x.byId;}else{x.gv=from.name;x.gvId=from.id;}noteAdd(to,x);}}
  else return false;return true;}
/* ---------- 주기 ---------- */
function xgGain(T,t,k,h){const me=meOf(),o=T.h,p=personaOf(o);if(t==='item')return Math.max(1,Math.round(itemValue(k)*1.4*(ITEMS[k].likes&&ITEMS[k].likes===o.role?1.5:1)*(keepLike(o,k)?1.3:1)));
  if(t==='gold'||t==='silk')return xgPourG(o,xgPour(t,k),p);if(t==='wg')return Math.max(1,Math.round(WGIFTS[k].p/26*(WGIFTS[k].like.includes(p)?1.4:1)));if(t==='game')return Math.max(1,Math.min(8,Math.round(GAME[k].p/12)));
  if(t==='bag'&&k==='gruel')return o.sick>0||(o.health||80)<50?8:2;if(t==='bag')return k==='poison'?(p==='sly'||p==='ambit'?3:-4):({rice:2,paper:3,med:6})[k]||2;if(t==='wine')return Math.max(1,Math.ceil(WINES[k].b*.6*(p==='bold'?1.35:p==='just'?.75:1)));if(t==='opi')return opiOf(o).add>0?5:p==='just'||p==='care'?-4:2;
  if(t==='note'){const n=notesOf(h||me).find(x=>x.id===+k);return n?pgGain(me,o,n):1;}if(t==='pup')return 12;if(t==='buy'){const x=PRESENTS[k];return Math.round(x.base*(x.likes&&x.likes===o.role?1.6:1));}return 1;}
function xgSay(T,t,k,g){const o=T.h,p=personaOf(o);if(t==='gold')return p==='just'?'한참을 망설이다 받았다. “…꼭 갚겠소.”':p==='ambit'||p==='sly'?'주머니의 무게를 가늠하더니 눈이 가늘어졌다.':'“이렇게 큰돈을… 요긴하게 쓰겠소.”';if(t==='silk')return '비단 결을 쓸어 보며 낯빛이 환해졌다.';if(t==='game')return '“오늘 저녁상이 푸짐하겠소!”';if(t==='bag'&&k==='gruel')return '“따뜻하구려. 속이 다 풀리오.”';if(t==='bag')return k==='rice'?'“마침 출출하던 참이었소.”':k==='med'?'“귀한 약을… 요긴하게 쓰겠소.”':k==='paper'?'“좋은 종이구려. 무엇을 적어 볼까.”':g>0?'말없이 소매 속에 넣었다. “…쓸 데가 있겠지요.”':'“이런 것을 왜 내게 주시오?” 낯빛이 굳었다.';
  if(t==='wine')return '“오늘 밤이 즐겁겠구려.”';if(t==='opi')return opiOf(o).add>0?'“이, 이것을 어디서…” 두 손으로 덥석 받았다.':g<0?'“이런 것을 내밀다니, 실망했소.”':'“듣던 그 약이로군.” 조심스레 받아 들었다.';if(t==='pup')return '“이 녀석, 눈이 참 맑구려.” 입이 귀에 걸렸다.';
  return p==='bold'?'“하하! 마음에 쏙 드오!”':p==='sly'||p==='ambit'?'“이 은혜, 셈해 두겠소.”':p==='cool'?'“고맙게 받겠소.”':'“이렇게 귀한 것을… 고맙소.”';}
function xgGiveWhy(T,t,k){const e=xgWhy(T);if(e)return e;if(T.ron&&T.h.giftT===G.turn)return '이달에는 이미 선물했습니다';if(t==='buy'){const p=PRESENTS[k],N=G.nations[G.player];if(p.gold&&at(meOf().location,()=>N.gold)<p.gold)return '금전이 모자랍니다';if(p.silk&&(N.silk||0)<p.silk)return '비단이 모자랍니다';return '';}
  if(t==='note'){const n=notesOf(meOf()).find(x=>x.id===+k);if(!n)return '없는 기록입니다';if(!T.ron){const w=pgWhy(meOf(),T.h);if(w)return w;}if(pgDup(T.h,n))return '이미 똑같은 기록을 지녔습니다';}return t==='pup'?'':xgRoom(T.h,T.name,t,k,xgHuman(T));}
function xgGive(key,t,k){const T=xgT(key),me=meOf();if(!T)return {ok:false,msg:'만날 수 없습니다'};const e=xgGiveWhy(T,t,k);if(e)return {ok:false,msg:e};const N=G.nations[G.player];
  if(t==='buy'&&!T.ron)return giftTo(me.id,T.h.id,k);if(t==='item'&&!T.ron)return giveItem(me.id,T.h.id,k);if(t==='note'&&!T.ron)return pgGive(T.h.id,+k);
  const x=t==='buy'?{ic:'🎁',nm:PRESENTS[k].name}:xgFind(me,t,k);if(!x)return {ok:false,msg:'지니지 않은 물건입니다'};const g=xgGain(T,t,k),say=t==='note'?pgSay(T.h,notesOf(me).find(n=>n.id===+k)):xgSay(T,t,k,g);
  if(t==='buy'){const p=PRESENTS[k];if(p.gold)at(me.location,()=>{N.gold-=p.gold;});if(p.silk)N.silk-=p.silk;presentPut(T.h,p);}
  else if(t==='pup'){const d=pupsOf(me).find(y=>String(y.id)===String(k));me.pups=pupsOf(me).filter(y=>y!==d);if(xgHuman(T))T.h.pups=[...pupsOf(T.h),{...d,t:G.turn}];}
  else if(!xgMove(me,T.h,t,k,n=>({by:n.by||me.name,byId:n.byId!=null?n.byId:me.id,gv:me.name,gvId:me.id,gt:G.turn})))return {ok:false,msg:'지니지 않은 물건입니다'};
  if(t==='bag'&&k==='gruel'&&!xgHuman(T)){T.h.bag={...T.h.bag,gruel:bagN(T.h,'gruel')-1};gruelHeal(T.h);}if(T.ron)T.h.giftT=G.turn;const d=xgAdd(T,g),nm=t==='note'?`기록 ${qJo(x.nm,'을','를')}`:cJo(x.nm,'을','를');
  if(!T.ron){const i=mpFoeMe(T.h.id);if(i>=0)mpNote(i,`${x.ic} ${me.name} 님이 ${nm} 주었습니다. (친밀 ${xgBond(T)})`,true);}
  return {ok:true,msg:`${x.ic} ${T.name}에게 ${nm} 주었다. ${say} ${xgSum(d)} (${xgBond(T)})`};}
// 소지품을 직접 준 때도 함께 하는 사람에게 알린다
{const _gi=giveItem;giveItem=function(a,b,id){const r=_gi.apply(this,arguments),i=r.ok&&a===G.me?mpFoeMe(b):-1;if(i>=0)mpNote(i,`${ITEMS[id].icon} ${meOf().name} 님이 ${cJo(ITEMS[id].name,'을','를')} 주었습니다. 내 소지품에 들어왔습니다. (친밀 ${Math.round(bondOf(meOf(),OFF(b)))})`,true);return r;};}
/* ---------- 받기 ---------- */
const xgCost=(T,t,k)=>Math.max(1,Math.abs(xgGain(T,t,k,T.h)));// 받은 만큼 친밀이 내려간다: 주었다 도로 받아 이득을 볼 수 없다
const xgPayOf=t=>t==='gold'?0:Math.min(UI.xgPay||0,xgPurse(meOf()));
function xgOdds(T,t,k,pay){const me=meOf(),o=T.h,p=personaOf(o),b=xgBond(T);let v=.12+b/95-xgCost(T,t,k)*.013+({warm:.1,loyal:.05,ambit:-.12,sly:-.1})[p];if(isNaN(v))v=.12+b/95-xgCost(T,t,k)*.013;if(t==='item'&&ITEMS[k].likes===o.role)v-=.08;if(!T.ron){if(isSworn(me,o))v+=.2;if(me.king&&o.nation===me.nation)v+=.25;v-=feudOf(me,o)/50;}if(pay>0)v=Math.max(v,0)+Math.min(1.5,pay/xgWorth(t,k))*.62;return clampN(v,.01,.95);}
const xgCostP=(T,t,k,pay)=>Math.round(xgCost(T,t,k)*Math.max(0,1-(pay||0)/xgWorth(t,k)));
function xgAskWhy(T,t,k){const me=meOf(),e=xgWhy(T);if(e)return e;if(T.h.askT===G.turn)return '이달에는 이미 청했습니다';if(xgHuman(T)&&mpFoeMe(T.h.id)>=0&&mpWaiting(mpFoeMe(T.h.id),'gask'))return '답을 기다리는 중입니다';if(usesAP(G.player)&&G.nations[G.player].ap<=0)return '행동력이 없습니다';return t?xgRoom(me,me.name,t,k,true):'';}
function xgAsk(key,t,k,pay){pay=pay==null?xgPayOf(t):pay;const T=xgT(key),me=meOf();if(!T)return {ok:false,msg:'만날 수 없습니다'};const e=xgAskWhy(T,t,k);if(e)return {ok:false,msg:e};const i=T.ron?-1:mpFoeMe(T.h.id),x=xgHold(T.h,false,xgHuman(T)).find(y=>y.t===t&&y.k===String(k));if(!x)return {ok:false,msg:'그 물건은 이제 없습니다'};if(xgHuman(T)&&i<0)return {ok:false,msg:'지금은 청할 수 없습니다'};
  const nm=t==='note'?`기록 「${x.nm}」`:x.nm,p=xgOdds(T,t,k,pay),c=xgCostP(T,t,k,pay),pt=pay?` (금전 ${fmt(pay)}을 치르고)`:'';if(usesAP(G.player))G.nations[G.player].ap--;T.h.askT=G.turn;
  if(i>=0){mpDeal(i,'gask',{t,k:String(k),nm:x.nm,pay},v=>{const U=xgT(key),my=meOf();if(!v||!U)return mpTell(`🤲 ${cJo(T.name,'이','가')} ${cJo(nm,'을','를')} 내줄 수 없다고 했다.`);if(pay&&xgPurse(my)<pay||xgRoom(my,my.name,t,k,true)||!xgMove(U.h,my,t,k))return mpTell(`🤲 ${cJo(nm,'을','를')} 받지 못했다. 그사이 물건이 없어졌거나 지닐 자리나 치를 돈이 없다.`);if(pay){xgPurseAdd(my,-pay);xgPurseAdd(U.h,pay);}mpTell(`🤲 ${T.name}에게서 ${x.ic} ${cJo(nm,'을','를')} 받았다!${pt}`,true);mpNote(i,`🤲 ${my.name} 님에게 ${x.ic} ${cJo(nm,'을','를')} 내주었습니다.${pay?` 금전 ${fmt(pay)}을 받았습니다.`:''}`,true);refreshAll();});return {ok:true,wait:true,msg:`🤲 ${T.name}에게 ${cJo(nm,'을','를')} 달라고 청했습니다. 답을 기다립니다`};}
  if(Math.random()>=p){const d=xgAdd(T,-2);return {ok:false,said:true,msg:`🤲 ${cJo(T.name,'은','는')} ${cJo(nm,'을','를')} 내주지 않았다. ${({ambit:'“귀한 것을 거저 달라 하시오?”',sly:'“하하, 농담도 잘하시오.”',bold:'“이건 내 것이오!”',just:'“까닭 없이 주고받을 수는 없소.”'})[personaOf(T.h)]||'“미안하오. 아끼는 것이라…”'} ${xgSum(d)}`};}
  if(!xgMove(T.h,me,t,k))return {ok:false,msg:'그 물건은 이제 없습니다'};if(pay){xgPurseAdd(me,-pay);xgPurseAdd(T.h,pay);}const d=c?xgAdd(T,-c):0;return {ok:true,msg:`🤲 ${T.name}에게서 ${x.ic} ${cJo(nm,'을','를')} 받았다.${pt} ${pay>=xgWorth(t,k)?'“셈이 바르시구려. 가져가시오.”':({warm:'“그대라면 아깝지 않소.”',loyal:'“필요하시다면 드려야지요.”',bold:'“좋소, 가져가시오!”'})[personaOf(T.h)]||'“소중히 써 주시오.”'} ${xgSum(d)} (${xgBond(T)})`};}
MPD_ICON.gask='🤲';
{const _t=mpAskText;mpAskText=function(d){if(d.k!=='gask')return _t.apply(this,arguments);const a=d.a||{},me=meOf(),o=OFF(mpSeatVal(d.from,'me')),x=xgHold(me,true).find(y=>y.t===a.t&&y.k===String(a.k));return {n:'물건 부탁',t:'물건을 달라고 청합니다',h:`${esc(o?o.name:'상대')} 님이 ${x?`<b>${x.ic} ${esc(x.nm)}</b>`:'물건'}을(를) 달라고 합니다. ${a.pay?`대신 <b>금전 ${fmt(a.pay)}</b>을 치르겠다고 합니다. `:''}내주면 내게서 사라집니다.`,y1:'내준다',n0:'거절한다',no:x?'':'이제 지니고 있지 않습니다'};};}
/* ---------- 창 ---------- */
let xgBack=null;
function xgOpen(key,tab,back){if(back!==undefined)xgBack=back;const T=xgT(key),me=meOf();if(!T||!me)return toast('만날 수 없습니다');tab=tab||'give';const e=xgWhy(T),give=tab==='give',hum=xgHuman(T),ap=usesAP(G.player),again=()=>xgT(key)?xgOpen(key,tab):closeModal();
  const cell=x=>{const w=give?xgGiveWhy(T,x.t,x.k):xgAskWhy(T,x.t,x.k),g=w?0:give?xgGain(T,x.t,x.k):0;return `<button data-x="${x.t}:${esc(x.k)}" ${w?'disabled':''}><span class="xg-i">${x.ic}</span><span><b>${esc(x.nm)}</b>${x.c>1?` <small class="xg-c">×${x.c}</small>`:''}<small>${w?`<span class="red">${esc(w)}</span>`:(x.d?x.d+' · ':'')+(give?(g<0?`<span class="red">친밀 약 −${-g}</span>`:`친밀 약 +${g}`):hum?'상대가 직접 정함':`내줄 듯 ${Math.round(xgOdds(T,x.t,x.k,xgPayOf(x.t))*100)}% · ${x.t==='gold'?'':`값 약 ${fmt(xgWorth(x.t,x.k))} · `}친밀 −${xgCostP(T,x.t,x.k,xgPayOf(x.t))}`)}</small></span></button>`;};
  const sec=(t,L)=>L.length?`<h4>${t}</h4><div class="nt-l xg-l${L[0].t==='gold'||L[0].t==='silk'?' xg-m':''}">${L.map(cell).join('')}</div>`:'',H=xgHold(give?me:T.h,give,!give&&hum),of=(...k)=>H.filter(x=>k.includes(x.t)),buy=Object.entries(PRESENTS).map(([k,p])=>({t:'buy',k,ic:'🎁',nm:p.name,c:1,d:p.gold?'금전 '+p.gold:'비단 '+p.silk+'필'}));
  modal(`<div class="xg"><div class="modal-head"><h2>🤲 ${esc(T.name)} — 물건 주고받기</h2><button data-b>${xgBack?'돌아가기':'닫기'}</button></div><div class="nd-head">${T.ron?rnFace(T.h,58):portraitHTML(T.h,58)}<div><b>${esc(T.name)}</b> <small class="muted">${T.ron?'재야 · 소속 없음':esc(T.h.nation)+' · '+(T.h.king?'왕':esc(T.h.role))}</small><br><span class="small">나와 친밀 <b>${xgBond(T)}</b></span></div></div>
    <div class="line chips"><button data-tab="give" class="${give?'primary':''}">🎁 주기</button><button data-tab="take" class="${give?'':'primary'}">🙏 달라고 청하기</button></div>
    <p class="small muted">${give?(T.ron?'소속이 없는 재야 인재에게는 한 달에 한 번 선물할 수 있습니다. 준 물건은 나중에 벼슬해도 그대로 지닙니다.':'지닌 것은 무엇이든 줄 수 있습니다. 준 물건은 그 사람이 지닙니다.'):`한 사람에게 한 달에 한 번 청할 수 있습니다${ap?' (행동력 1)':''}. 친밀이 높을수록, 값싼 물건일수록 잘 내줍니다.${hum?'':' 받으면 그만큼 친밀이 내려갑니다.'}`}</p>${e?`<p class="lack-note">${esc(e)}</p>`:''}
    ${give?'':`<div class="line chips"><span class="small muted">함께 내놓을 금전</span>${[0,50,100,300,600,1000].filter(v=>v<=xgPurse(me)).map(v=>`<button class="small ${(UI.xgPay||0)===v?'primary':''}" data-pay="${v}">${v?fmt(v):'없음'}</button>`).join('')}</div>`}<div class="xg-b">${give?sec('💰 금전·비단',of('gold','silk')):''}${sec('💎 보물·무기·옷·말',of('item'))}${sec('🎒 장터 물품·술·잡은 것',of('bag','wine','opi','pup','wg','game'))}${give?'':sec('💰 금전·비단',of('gold','silk'))}${sec('📜 적은 기록',of('note'))}${give?sec('🛍 사서 주는 선물',buy):''}${!give&&!H.length?`<p class="muted">${esc(cJo(T.name,'이','가'))} 지닌 물건이 없습니다.</p>`:''}</div></div>`,box=>{
    box.querySelector('[data-b]').onclick=()=>xgBack?xgBack():closeModal();box.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>xgOpen(key,b.dataset.tab));box.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>{UI.xgPay=+b.dataset.pay;again();});
    box.querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{const s=b.dataset.x,i=s.indexOf(':'),t=s.slice(0,i),k=s.slice(i+1),x=H.concat(give?buy:[]).find(y=>y.t===t&&y.k===k);if(!x)return again();if(give&&t==='note'&&!T.ron)return pgAsk(T.h.id,+k,again,again);
      if(give&&(['item','note','pup'].includes(t)||t==='gold'&&+k>=300)&&!await sureAsk(`${x.ic} 선물하기`,`${esc(T.name)}에게 「${esc(x.nm)}」을(를) 줄까요?`,'준다'))return again();
      if(!give&&!await sureAsk('🤲 달라고 청하기',`${esc(T.name)}에게 「${esc(x.nm)}」을(를) 달라고 청할까요?${xgPayOf(t)?` 금전 ${fmt(xgPayOf(t))}을 내놓습니다.`:''}${hum?'':` 내줄 듯 ${Math.round(xgOdds(T,t,k,xgPayOf(t))*100)}%.`}`,'청한다'))return again();
      const r=give?xgGive(key,t,k):xgAsk(key,t,k);toast(r.msg,4500);resSfx(r,'gift');if(r.ok&&!r.wait||r.said)logMsg(r.msg,'event');refreshAll();again();});});}
/* ---------- 들어가는 곳 ---------- */
{const _qm=quickMeet;quickMeet=function(id){_qm.apply(this,arguments);const box=$('quick-meet'),o=OFF(id),me=meOf(),d=box&&box.querySelector('[data-q="detail"]');if(!d||!o||!me||o===me||meetCheck(me,o))return;const b=document.createElement('button');b.className='qm-xg';b.innerHTML='🤲 물건 주고받기… <span class="small muted">선물·부탁</span>';b.onclick=e=>{e.stopPropagation();closeQuick();xgOpen('o'+id,'give',null);};
  const g=box.querySelector('[data-q="gifts"]')||box.querySelector('.qm-sub:has([data-q="giftback"])');if(g){g.after(b);g.remove();/* 선물은 이 창의 「주기」에 다 있다 */UI.qmGift=null;}else d.before(b);box.style.top=Math.max(8,Math.min(parseFloat(box.style.top)||0,innerHeight-box.offsetHeight-8))+'px';};}
DET_BAG.push((o,mine)=>{const me=meOf();return mine||!me||!G.officers.includes(o)||o.status!=='active'||meetCheck(me,o)?'':`<div class="bagrow"><span>🤲 <b>물건 주고받기</b> <small class="muted">지닌 것을 주거나 달라고 청합니다</small></span><button class="small primary" onclick="xgOpen('o${o.id}','give',()=>officerDetail(${o.id}))">열기</button></div>`;});
{const _rd=roninDetail;roninDetail=function(p){const r=_rd.apply(this,arguments),bt=document.querySelector('#modal-box .rn-det .modal-btns');if(!bt||!p.found||!p.rid)return r;const T=xgT('r'+p.rid),e=xgWhy(T),b=document.createElement('button');b.textContent='🤲 물건 주고받기';b.disabled=!!e;if(e)b.title=e;b.onclick=()=>xgOpen('r'+p.rid,'give',()=>{const q=roninById(p.rid);q?roninDetail(q):closeModal();});bt.insertBefore(b,bt.lastElementChild);
  const H=(p.items||[]).filter(k=>ITEMS[k]);if(H.length)bt.insertAdjacentHTML('beforebegin',`<h4>💎 지닌 물건</h4><div>${H.map(itemTag).join('')}</div>`);return r;};}
/* ---------- 재야에게 준 물건은 벼슬한 뒤에도 따라간다 ---------- */
function xgCarry(p,o){if(!p||!o||p===o)return;if((p.items||[]).length)o.items=[...(o.items||[]),...p.items].slice(0,ITEM_HOLD);for(const k of ['bag','wine','opi','wgift','game'])if(p[k])o[k]={...p[k]};if((p.notes||[]).length)o.notes=p.notes.map(n=>({...n}));for(const k of ['pgT','askT'])if(p[k]!=null)o[k]=p[k];}
{const _jr=joinRonin;joinRonin=function(p){const o=_jr.apply(this,arguments);xgCarry(p,o);return o;};}
