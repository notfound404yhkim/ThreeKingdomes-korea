/* ============================================================================
   함께 하기 ⑤-5 술자리 초청: 유저가 맡은 인물은 올지 말지 스스로 정한다
   - 주막 술자리·사저(궁중) 초청·주막 연회·술 대접: 부른 손님 가운데 유저가 있으면 먼저 그 사람의 화면에 묻는다
   - 모두 답하면 자리가 열린다. 참석하겠다고 한 유저는 꼭 오고, 사양한 유저는 빠진다. 기다리지 않고 바로 열 수도 있다
   - 술과 돈·행동력은 자리가 열릴 때 쓴다
   ============================================================================ */
MPD_ICON.sul='🍶';
let SUL=null,SUL_YES=new Set(),SUL_NO=new Set();
const sulUsers=ids=>ids.filter(id=>id>=0&&mpFoeMe(id)>=0);
// 유저 손님에게 묻고, 답이 모이면 go(온다는 사람, 사양한 사람)
function sulAsk(users,o,go){if(SUL){toast('이미 보낸 초청의 답을 기다리는 중입니다');return false;}
  const P=SUL={turn:G.turn,name:o.name,ids:new Set(users),yes:[],no:[],deals:[],go,rest:o.rest||0};
  for(const id of users){const i=mpFoeMe(id),p=OFF(id);P.deals.push({id,i,d:mpDeal(i,'sul',{name:o.name,how:o.how,loc:meOf().location,due:o.due?o.due(p):0,with:o.with||[]},v=>{if(SUL!==P)return;P.ids.delete(id);(v?P.yes:P.no).push(id);mpTell(v?`🍶 ${p.name}(${mpNickOf(i)}) 님이 ${o.name}에 오겠다고 했다.`:`🍶 ${p.name}(${mpNickOf(i)}) 님이 ${cJo(o.name,'을','를')} 사양했다.`,!!v);if(!P.ids.size)sulOpen();else sulBar();})});}
  toast(`🍶 ${users.map(id=>OFF(id).name).join('·')} 님에게 초청을 보냈습니다. 답을 기다립니다`,4000);sulBar();return true;}
function sulOpen(){const P=SUL;if(!P)return;SUL=null;for(const x of P.deals)if(P.ids.has(x.id)){MPD.out.delete(x.d.id);mpTo(x.i,{t:'sulx',id:x.d.id});P.no.push(x.id);}sulBar();
  if(!P.yes.length&&!P.rest){mpTell(`🍶 아무도 오지 않아 ${cJo(P.name,'을','를')} 열지 않았다. (금전과 행동력은 쓰지 않았습니다)`);return refreshAll();}
  MPD.later=async()=>{const rid=meOf().location;if(R(rid).owner===G.player){if(UI.screen==='region'&&UI.region!==rid)await UI.openRegion(rid);else UI.region=rid;}SUL_YES=new Set(P.yes);SUL_NO=new Set(P.no);try{await P.go(P.yes,P.no);}finally{SUL_YES=new Set();SUL_NO=new Set();}};}
function sulStop(){const P=SUL;if(!P)return;SUL=null;for(const x of P.deals)if(P.ids.has(x.id)){MPD.out.delete(x.d.id);mpTo(x.i,{t:'sulx',id:x.d.id});}for(const id of P.yes){const i=mpFoeMe(id);if(i>=0)mpNote(i,`🍶 ${meOf().name} 님이 ${cJo(P.name,'을','를')} 그만두었습니다.`);}sulBar();toast('🍶 초청을 거두었습니다',2500);}
// 화면 위쪽 작은 막대: 누구의 답을 기다리는지
function sulBar(){if(!SUL){mpOff('mp-sul');return;}const e=mpEl('mp-sul');e.innerHTML=`<span>🍶 <b>${esc(SUL.name)}</b> — ${[...SUL.ids].map(id=>esc(OFF(id).name)).join('·')} 님의 답을 기다리는 중${SUL.yes.length?` · 온다: ${SUL.yes.map(id=>esc(OFF(id).name)).join('·')}`:''}</span>${SUL.yes.length||SUL.rest?'<button class="small" data-o>기다리지 않고 연다</button>':''}<button class="small" data-x>초청 거두기</button>`;const b=e.querySelector('[data-o]');if(b)b.onclick=sulOpen;e.querySelector('[data-x]').onclick=sulStop;}
{const _g=mpGot;mpGot=function(m,from){if(m&&m.t==='sulx'){const v=MPD.view&&MPD.view.id===m.id;MPD.in=MPD.in.filter(d=>!(d.id===m.id&&d.from===from));if(v){MPD.view=null;mpPopNext();toast('🍶 답하기 전에 초청이 끝났습니다',3000);}return;}return _g.apply(this,arguments);};}
{const _me=mpMonthEnd;mpMonthEnd=function(){SUL=null;mpOff('mp-sul');return _me.apply(this,arguments);};const _mc=mpClose;mpClose=function(){SUL=null;mpOff('mp-sul');return _mc.apply(this,arguments);};}
{const _dt=mpDealTick;mpDealTick=function(){if(SUL&&mpAct())for(const x of SUL.deals)if(SUL.ids.has(x.id)&&mpSeat(x.i).gone){SUL.ids.delete(x.id);SUL.no.push(x.id);if(!SUL.ids.size)sulOpen();else sulBar();break;}return _dt.apply(this,arguments);};}

// ---------- 주막 술자리 · 사저 초청 ----------
{const _go=inviteGo;inviteGo=function(kind){const me=meOf(),ids=[...pickSel(kind)],K=INVITE[kind],U=sulUsers(ids),N=G.nations[G.player];if(!U.length||SUL_YES.size||SUL_NO.size||ids.length>K.max||partyOf(me,kind))return _go.apply(this,arguments);
  const ap=apOf(kind==='home'?'inviteHome':'inviteInn');if(usesAP(G.player)&&N.ap<ap)return toast('행동력이 부족합니다');
  sulAsk(U,{name:invName(kind),how:kind,rest:ids.length-U.length,with:ids.filter(id=>id>=0&&!U.includes(id)),due:o=>invDist(me,o)},(yes,no)=>{const s=pickSel(kind);s.clear();for(const id of ids)if(!no.includes(id))s.add(id);return _go(kind);});renderPlace();};}
// 온다고 한 유저는 꼭 온다 (먼 길을 오는 잔치도)
{const _io=inviteOdds;inviteOdds=function(me,o,kind){if(!o.ron&&(SUL_YES.has(o.id)||(G.parties||[]).some(p=>p.host===me.id&&p.kind===kind&&p.due<=G.turn&&(p.yes||[]).includes(o.id))))return 2;return _io.apply(this,arguments);};}
{const _id=inviteDo;inviteDo=function(kind,ids){const n=(G.parties||[]).length,r=_id.apply(this,arguments);if((G.parties||[]).length>n&&SUL_YES.size)G.parties[G.parties.length-1].yes=[...SUL_YES];if(r.ok&&SUL_YES.size&&(G.parties||[]).length>n)for(const id of SUL_YES){const i=mpFoeMe(id);if(i>=0)mpNote(i,`🍶 ${meOf().name} 님의 자리는 먼 손님이 닿는 ${G.parties[G.parties.length-1].due-G.turn<=1?'이달 말':G.parties[G.parties.length-1].due-G.turn+'달 뒤'}에 열립니다.`);}return r;};}
// 자리가 끝나면 온 유저에게도 어땠는지 알린다
const sulTell=(id,t)=>{const i=mpAct()?mpFoeMe(id):MPX.on&&isMeAny(id)&&id!==G.me?mpSeatOfMe(id):-1;if(i>=0)seatSay(i,f=>mpAsSeat(i,f),t,'big');};
{const _ir=inviteResolve;inviteResolve=function(me,kind,ids){const U=MP.on?ids.filter(id=>id>=0&&id!==me.id&&isMeAny(id)):[],b0=U.map(id=>bondOf(me,OFF(id))),r=_ir.apply(this,arguments);U.forEach((id,k)=>{const b=Math.round(bondOf(me,OFF(id)));if(b>b0[k])sulTell(id,`🍶 ${me.name} 님의 ${kind==='home'?(me.king?'궁중 연회':'집 잔치'):'주막 술자리'}에서 즐겁게 어울렸다. 친밀 +${Math.round(b-b0[k])} (${b})`);});return r;};}

// ---------- 주막 연회 ----------
{const _bg=banquetGuests;banquetGuests=function(){const L=_bg.apply(this,arguments);return SUL_NO.size?L.filter(o=>!SUL_NO.has(o.id)):L;};}
{const _rb=runBanquet;runBanquet=function(k){const rid=UI.region,b=BANQUET[k],who=banquetGuests(rid),U=sulUsers(who.map(o=>o.id));if(!b||!U.length||SUL_YES.size||SUL_NO.size)return _rb.apply(this,arguments);if(usesAP(G.player)&&G.nations[G.player].ap<=0)return toast('행동력이 없습니다');
  sulAsk(U,{name:b.name,how:'feast',rest:who.length-U.length+banquetRonin(rid).length,with:who.filter(o=>!U.includes(o.id)).slice(0,8).map(o=>o.id)},async yes=>{const b0=yes.map(id=>bondOf(meOf(),OFF(id)));await _rb(k);yes.forEach((id,i)=>{const n=Math.round(bondOf(meOf(),OFF(id)));if(n>b0[i])sulTell(id,`🍶 ${meOf().name} 님의 ${b.name}에서 즐겁게 어울렸다. 친밀 +${Math.round(n-b0[i])} (${n})`);});});};}
// ---------- 술 대접하기 ----------
{const _wt=wineTreat;wineTreat=function(id,k){const i=mpFoeMe(id),o=OFF(id),me=meOf(),w=WINES[k];if(i<0||SUL_YES.has(id))return _wt.apply(this,arguments);const e=meetCheck(me,o);if(e)return toast(e);if(!w||!wineN(me,k))return toast('그 술이 없습니다');if(o.drkT===G.turn)return toast('이달에는 이미 함께 마셨습니다');if(usesAP(G.player)&&G.nations[G.player].ap<=0)return toast('행동력이 없습니다');
  sulAsk([id],{name:w.n+' 대접',how:'wine'},()=>{const b0=bondOf(me,o),r=_wt(id,k),n=Math.round(bondOf(me,o));if(n>b0)sulTell(id,`🍶 ${me.name} 님과 ${cJo(w.n,'을','를')} 나누었다. 친밀 +${Math.round(n-b0)} (${n})`);return r;});};}

{const _at=mpAskText;mpAskText=function(d){if(d.k!=='sul')return _at.apply(this,arguments);const o=mpMeOff(d.from),nm=esc(o?o.name:'상대'),a=d.a,me=meOf(),r=R(+a.loc),W=(Array.isArray(a.with)?a.with:[]).map(OFF).filter(Boolean).slice(0,6),due=+a.due||0,out=me.marching?'출정 중이라 갈 수 없음':me.travel?'길 위라 갈 수 없음':me.injured>0?'다쳐서 갈 수 없음':'';
  return {n:'술자리',t:a.how==='wine'?'술 한잔하자고 합니다':'술자리에 초청해 왔습니다',y1:'참석한다',n0:'사양한다',no:out,lg:v=>`🍶 ${o?o.name:'상대'} 님의 ${a.how==='wine'?'술':'술자리'} 초청에 ${v?'가기로 했다':'사양하는 답을 보냈다'}.`,
    h:`${nm} 님이 <b>${esc(r?r.displayName:'')}</b>에서 ${a.how==='wine'?`<b>${esc(String(a.name||'').replace(' 대접','').slice(0,20))}</b> 한잔하자고 합니다.`:`여는 <b>${esc(String(a.name||'술자리').slice(0,20))}</b>에 부릅니다.`}${W.length?`<br><small class="muted">함께 부른 사람: ${W.map(x=>esc(x.name)).join(', ')}</small>`:''}<br><small class="muted">가면 친밀이 오릅니다${o&&feudOf(me,o)>0?' (맺힌 원한도 조금 풀립니다)':''}. ${due?`먼 길이라 ${due}달 걸리지만, 내 자리를 비우지는 않습니다.`:'행동력은 들지 않습니다.'} 사양해도 잃는 것은 없습니다.</small>`};};}
