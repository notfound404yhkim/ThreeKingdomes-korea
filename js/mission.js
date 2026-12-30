/* ============================================================================
   사신의 일 더하기: 선물 · 교역 · 혼담 · 관계 파기 (envoy.js 의 길을 그대로 쓴다)
   - 나라 사이의 일은 모두 사람이 직접 간다. 보낼 신하가 없으면 왕이 몸소 가고, 왕도 갈 수 없으면 할 수 없다. 글만 보내는 길은 없다
   - 보낼 물건은 떠날 때 도읍 창고에서 싣고, 닿은 달에 건네며, 받은 것이나 물리친 것은 사신이 돌아올 때 가져온다
   - 관계 파기는 사신이 닿아 글을 전한 달에 이루어진다. 그때까지는 약조가 그대로다
   - 왕이 몸소 가면 성공률이 오르고 옥에 갇히지 않는다
   e.x = {give:{gold,food,silk,pop}, want, ours, theirs, side}   e.carry = 지금 사신이 싣고 있는 것
   ============================================================================ */
Object.assign(ENVK,{gift:{n:'선물',i:'🎁',d:'예물을 싣고 가 두 나라 사이를 좋게 한다',m:1,x:1,ap:'giftN',say:'선물을 전하고'},trade:{n:'교역',i:'🔁',d:'서로 가진 것을 맞바꾼다. 받은 것은 사신이 돌아올 때 가져온다',m:2,x:1,ap:'trade',say:'교역을 이루고'},wed:{n:'혼담',i:'💍',d:'두 나라 사람을 혼인시켜 사이를 다진다',m:5,x:1,ap:'wed',say:'혼담을 이루고'},cut:{n:'관계 파기',i:'💔',d:'맺은 약조를 끝내겠다는 글을 전한다',m:1,x:1,ap:'breakT',say:'약조를 끝내겠다는 글을 전하고'}});
let MS_ANS=false;// 왕이 창에서 답하는 때: 보낸 나라에는 아래에서 한 번만 알린다
let MS_Q=false;// 사신이 닿아 약조가 깨지는 때: 혼인으로 와 있던 사람의 처분은 달 보고 뒤에 묻는다 (court.js breakTreaty)
const MSK=['gold','food','silk','pop'];
const msGoods=o=>{const r={};for(const k of MSK)r[k]=Math.max(0,Math.floor(+(o&&o[k])||0));return r;};
const msAny=o=>!!o&&MSK.some(k=>o[k]>0);
const msTxt=o=>{o=msGoods(o);return [o.gold&&`금전 ${fmt(o.gold)}`,o.food&&`식량 ${fmt(o.food)}`,o.silk&&`비단 ${fmt(o.silk)}필`,o.pop&&`백성 ${fmt(o.pop)}명`].filter(Boolean).join(' · ')||'없음';};
function msLack(n,g){const c=capOf(n),N=G.nations[n];g=msGoods(g);if(!c)return '도읍이 없습니다';return (c.gold||0)<g.gold?'도읍 창고에 금전이 모자랍니다':(c.food||0)<g.food?'도읍 창고에 식량이 모자랍니다':(N.silk||0)<g.silk?'비단이 모자랍니다':g.pop>c.pop*.1?'백성은 도읍 인구의 1할까지 보낼 수 있습니다':'';}
function msTake(n,g){const c=capOf(n),N=G.nations[n];if(!c)return;g=msGoods(g);c.gold=(c.gold||0)-g.gold;c.food=(c.food||0)-g.food;N.silk=(N.silk||0)-g.silk;if(g.pop){c.pop-=g.pop;c.loyalty=Math.max(0,c.loyalty-g.pop/200);}}
function msPut(n,g){const c=capOf(n),N=G.nations[n];if(!c||!N||!msAny(g))return;g=msGoods(g);c.gold=(c.gold||0)+g.gold;c.food=(c.food||0)+g.food;N.silk=(N.silk||0)+g.silk;c.pop+=g.pop;}
// ---------- 갈 수 있는 사람 ----------
const envKing=n=>{const k=kingOf(n);return k&&k.id===G.me&&!hmBusy(k)?k:null;};
const envCanGo=(n,o)=>!!o&&(envCands(n).includes(o)||!!o.king&&envKing(n)===o);
// ---------- 말이 되는 일인가 · 될 듯한가 ----------
function msWedOK(key,n){if(!key)return false;const r=wedRefFrom(key),o=OFF(r.id);if(!o||o.status!=='active'||o.nation!==n)return false;if(r.k==='king')return !!o.king&&!o.spouse;if(r.k==='kid'){const c=wedKid(r);return !!(o.king&&c&&!c.joined&&!c.wed);}return !o.king&&!o.spouse&&!o.wedM&&!o.marching;}
function msWhy(n,t,kind,x){if(kind==='gift')return capOf(t)&&capOf(n)?'':'도읍이 없어 보낼 수 없습니다';if(kind==='trade')return !capOf(n)||!capOf(t)?'도읍이 없어 교역할 수 없습니다':!isHuman(t)&&((G.nations[t].relations||{})[n]||0)<-50?`${cJo(t,'은','는')} 우리와 거래할 생각이 없습니다 (사이가 너무 나쁨)`:'';
  if(kind==='wed')return x&&!(msWedOK(x.ours,n)&&msWedOK(x.theirs,t))?'혼인할 사람의 형편이 바뀌었습니다':'';return treaty(n,t)?'':'깨뜨릴 약조가 없습니다';}
function msRate(o,n,t,x,fw){const rel=(G.nations[t].relations||{})[n]||0,sum=g=>['gold','food','silk'].reduce((a,k)=>a+tradeWorth(t,k,+(g||{})[k]||0,fw),0),gv=sum(x.give),wv=sum(x.want);if(!wv)return gv>0?2:0;return gv/(wv*(1.12-rel/500))*(1+.03*cfNat(n,'trade'))*(1+omN(n,'dip')*.5)*(1+clampN(envCharm(o)*.3,-.08,.15));}
function msStock(t,w){const c=capOf(t),N=G.nations[t],k=isHuman(t)?1:.6;w=msGoods(w);return !!c&&w.gold<=(c.gold||0)*k&&w.food<=(c.food||0)*k&&w.silk<=(N.silk||0)*k;}
function msP(o,n,t,kind,x,fw){if(kind==='trade'){const r=msRate(o,n,t,x,fw);return r>=1?1:r>.85?(r-.85)/.15:0;}if(kind==='wed')return clampN(wedOdds(n,t,wedRefFrom(x.ours),wedRefFrom(x.theirs),x.side,msGoods(x.give).gold)+envCharm(o)*.5,.03,.95);return 1;}
const msJail=(o,e)=>e.kind==='cut'?clampN(envJailP(o,e)+(o.king?0:.05),0,.45):e.kind==='wed'?envJailP(o,e)*.4:0;
function msGain(o,n,t,g){const tc=capOf(t),hungry=!!tc&&(tc.food||0)<regionsOf(t).reduce((a,r)=>a+popFood(r)+eatOf(r),0)*3;return {hungry,v:(g.gold/30+g.food/(hungry?45:90)+g.pop/40+g.silk*1.5)*(1+clampN(envCharm(o)*.5,-.1,.25))};}
function msDecide(o,e){const x=e.x||{};if(e.kind==='gift')return 1;if(e.kind==='cut')return Math.random()<msJail(o,e)?-1:1;if(Math.random()<msP(o,e.from,e.to,e.kind,x))return 1;return Math.random()<msJail(o,e)?-1:0;}
// ---------- 뜻을 전함: envApply 가 넘겨준다 ----------
function msApply(o,e,v){const n=e.from,t=e.to,K=ENVK[e.kind],x=e.x||{},g=msGoods(x.give),nm=o.name;let ok=false,msg='';if(o.king&&v===-1)v=0;const out=()=>({ok,v,msg,ev:[],o:o.id,to:t,kind:e.kind});if(!realNation(t)){v=0;msg=`${cJo(t,'은','는')} 이미 사라진 나라다.`;return out();}
  const why=v===1?msWhy(n,t,e.kind,x):'';
  if(why){v=0;msg=`${cJo(nm,'이','가')} ${t}에 갔으나 그사이 형편이 바뀌어 돌아온다. (${why})`;}
  else if(e.kind==='gift'){const q=msGain(o,n,t,g),b=(G.nations[t].relations||{})[n]||0;msPut(t,g);e.carry=null;envRel(t,n,q.v);envRel(n,t,3);ok=true;msg=`${t}에 ${cJo(msTxt(g),'을','를')} 전했다${q.hungry&&g.food?' (굶주리던 터라 크게 반겼다)':''}. 관계 ${Math.round(b)} → ${Math.round(G.nations[t].relations[n])}`;}
  else if(e.kind==='trade'){const w=msGoods(x.want);
    if(v===1&&!msStock(t,w)){v=0;msg=`${cJo(t,'이','가')} 그만큼 내줄 여유가 없다며 사신을 돌려보냈다.`;}
    else if(v===1){const r=isHuman(t)?1.2:msRate(o,n,t,x);msTake(t,w);msPut(t,g);e.carry=w;envRel(t,n,2+Math.min(12,Math.max(0,r-1)*6));if(isHuman(t))envRel(n,t,3);ok=true;msg=`${cJo(t,'과','와')} 교역을 맺었다: 준 것 ${msTxt(g)} / 받은 것 ${msTxt(w)}${msAny(w)?' (돌아올 때 가져온다)':''}.`;}
    else{envRel(t,n,-1);msg=`${cJo(t,'이','가')} 교역을 물리쳤다. 더 얹어 주거나 덜 받아야 한다.`;}}
  else if(e.kind==='wed'){const r=v===1&&wedDo(n,t,wedRefFrom(x.ours),wedRefFrom(x.theirs),x.side,0);if(r){msPut(t,g);e.carry=null;ok=true;msg=r.msg.replace(/^💍 /,'');}else{envRel(t,n,-2);msg=`${cJo(t,'이','가')} 혼담을 ${v===1?'맺지 못했다':'물리쳤다'}.`;}}
  else{const tr=G.nations[n].treaties[t],ty=tr&&tr.type,vs=ty===VASSAL,lord=tr&&tr.lord,brk=()=>{MS_Q=true;try{breakTreaty(n,t);}finally{MS_Q=false;}};
    if(ty){if(isHuman(n)&&!(typeof mpAct==='function'&&mpAct()))inSeatOf(n,brk);else brk();ok=true;msg=vs?(lord===n?`${cJo(t,'을','를')} 속국에서 내친다는 글을 전했다.`:`${t}에 홀로 서겠다는 글을 전했다. 이제 ${t}의 속국이 아니다.`):`${t}에 ${ty}의 약조를 끝내겠다는 글을 전했다. 이제 서로 칠 수 있다.`;}else msg='깨뜨릴 약조가 이미 없다.';}
  if(v===-1){envJail(o,t,n);msg+=` ${cJo(t,'이','가')} 사신 ${cJo(nm,'을','를')} 옥에 가두었다!`;}
  e.done=ok?1:-1;if(ok){addMerit(o,K.m);gainExp(o,1,'cha');if(K.m>2)addFame(o,2,`${t}에 가 ${cJo(K.n,'을','를')} 이룸`);}
  if(!MS_ANS)logTo(n,`${K.i} ${o.king?nm:'사신 '+nm}: ${msg}`,v===-1?'war':ok?'big':'event');
  if(isHuman(t)&&t!==n&&!(MP.on&&mpAct()))logTo(t,e.kind==='gift'?`🎁 ${n}의 ${o.king?'왕':'사신'} ${cJo(nm,'이','가')} 선물을 가져왔다 — ${msTxt(g)}.`:`📜 ${n}의 ${o.king?'왕':'사신'} ${cJo(nm,'이','가')} ${K.n}의 뜻을 전하고 갔다 — ${v===-1?'옥에 가두었다':ok?'이루어졌다':'물리쳤다'}.`,e.kind==='gift'?'big':'event');
  if(typeof MV!=='undefined')MV.overlayKey='';return out();}
// ---------- 다른 사람이 맡은 나라에 닿았을 때 보여 줄 글 ----------
function msAskHTML(e){const x=e.x||{},n=e.from;if(e.kind==='trade')return `<p>서로 가진 것을 맞바꾸자고 합니다.</p><p>우리가 받을 것 <b>${msTxt(x.give)}</b><br>우리가 줄 것 <b>${msTxt(x.want)}</b></p>`;
  if(e.kind==='wed'){let O='',T='';try{O=wedRefLabel(wedRefFrom(x.ours));T=wedRefLabel(wedRefFrom(x.theirs));}catch(q){}return `<p>${esc(n)}의 ${O} · 우리 ${T}의 혼인을 청합니다. ${x.side==='n'?'그쪽 사람이 우리에게 옵니다.':'우리 사람이 그 나라로 건너갑니다.'}${msAny(x.give)?` 예물로 ${cJo(msTxt(x.give),'을','를')} 가져왔습니다.`:''}</p>`;}
  const t=treaty(n,G.player);return `<p>“맺었던 ${esc(t||'')} 약조를 이 글로 끝내겠소.”</p><p class="small muted">글을 받은 이상 약조는 깨집니다. 사신을 어떻게 할지만 정할 수 있습니다.</p>`;}
const msLackIn=e=>e.kind==='trade'&&!msStock(G.player,(e.x||{}).want)?'우리 도읍 창고가 모자라 받아들일 수 없습니다':'';
// ---------- 보내기 전에 살피기 ----------
function msAsk(t,kind,x,back){const n=G.player;if(!isKing())return toast('나라 사이의 일은 왕이 정합니다');const why=msWhy(n,t,kind,x)||msLack(n,x.give);if(why)return toast(why,3500);envSendDialog(t,kind,back,x);}
async function msCut(t,back){const ty=treaty(G.player,t),vs=ty===VASSAL;if(!ty)return toast('깨뜨릴 약조가 없습니다');
  const ok=await ask(vs?'속국 관계 끝내기':'관계 파기',`<p>${esc(cJo(t,'과','와'))}의 ${vs?'속국 관계를':esc(ty)+' 약조를'} 끝냅니다.</p><ul class="small"><li>사신이 닿아 글을 전한 달에 끝납니다. 그때까지는 서로 칠 수 없습니다.</li>${vs?'':'<li>다른 나라들의 믿음도 떨어집니다.</li>'}<li>노한 왕이 사신을 옥에 가둘 수 있습니다.</li></ul>`,[{label:'그만두기',value:false},{label:'사신을 고른다',value:true,cls:'danger'}]);if(!ok)return back&&back();envSendDialog(t,'cut',back,{give:{}});}
// 국무회의에서 정한 일: 알맞은 신하를 골라 보낸다
function msAuto(n,t,kind){const why=envWhy(n,t,kind);if(why)return {ok:false,msg:why};if(envList(n).some(o=>o.env.to===t&&o.env.kind===kind&&o.env.step!=='back'))return {ok:false,msg:`이미 ${t}에 같은 일로 사신이 가 있다.`};
  const gov=o=>G.regions.some(r=>r.governor===o.id)?.15:0,L=envCands(n).filter(o=>!isMeAny(o.id)).sort((a,b)=>envCharm(b)-gov(b)-envCharm(a)+gov(a));if(!L.length)return {ok:false,msg:'보낼 사람이 없어 사신을 보내지 못했다.'};
  const c=capOf(n),gift=ENVK[kind].x||kind==='vassal'||kind==='annex'||!c||(c.gold||0)<500?0:100;if(gift)c.gold-=gift;const e=envStart(L[0],t,kind,gift,0,ENVK[kind].x?{give:{}}:null);return {ok:true,msg:`${cJo(L[0].name,'을','를')} ${t}에 사신으로 보냈다 — ${ENVK[kind].n}. ${envWhen(e.eta)} ${R(e.rid).displayName}에 닿는다.`};}
