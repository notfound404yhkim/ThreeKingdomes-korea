/* ============================================================================
   스스로 숙이기: 신하의 건의 · 다른 사람이 맡은 나라에 청하기
   - 신하는 「왕에게 건의 → 속국 청하기」로 큰 나라를 섬기자고 권한다. 컴퓨터 왕은 힘의 차이 · 형편 · 성격 · 신임으로 정하고,
     유저 왕에게는 묻는 창이 뜬다(petn). 왕이 뜻을 받아들이면 그 자리에서 청하는 창(submitTo)이 이어진다
   - 섬길 나라의 왕이 유저면 그 사람이 정한다(subm). 아니면 submitOdds 로 갈린다
   ============================================================================ */
const SUBP={wait:3};
const subCan=X=>{const n=G.player,N=G.nations[n];return !!(N&&!N.wander&&realNation(X)&&X!==n&&!lordOf(n)&&!vassalsOf(n).includes(X)&&lordOf(X)!==n);};
const subOdds=X=>{const n=G.player,k=kingOf(n),r=overRatio(X,n),war=[...nationNeighbors(n)].filter(x=>realNation(x)&&!treaty(n,x)).length,fav=G.favor==null?50:G.favor;return clampN(.06+.17*Math.log2(Math.max(.25,r))+Math.min(.16,war*.04)+((G.nations[n].relations||{})[X]||0)/320+(fav-50)/250+({care:.1,warm:.08,cool:.05,sly:.03,loyal:-.05,just:-.06,bold:-.14,ambit:-.18}[personaOf(k)]||0),.02,.85);};
// ---------- 청이 닿은 뒤 ----------
const subWaiting=X=>MP.on&&mpFoeKing(X)>=0&&mpWaiting(mpFoeKing(X),'subm');
async function subSend(X,kind){const i=MP.on?mpFoeKing(X):-1,n=G.player;if(i<0)return subDone(X,kind,Math.random()<=submitOdds(X,kind));mpDeal(i,'subm',{kind},v=>{if(G&&G.player===n)subDone(X,kind,v===1);});toast(mpSent(X,kind==='annex'?'귀부의 뜻':'속국이 되겠다는 청').msg,4000);refreshAll();}
async function subDone(X,kind,yes){const n=G.player,ax=kind==='annex',mine=MP.on?mpSeatsOf(n).filter(i=>i!==MP.my):[],tell=(L,t,b)=>{for(const i of L)if(i!==MP.my)mpNote(i,t,b);};
  if(lordOf(n)&&!(ax&&lordOf(n)===X)||!realNation(X)){toast('그사이 형편이 바뀌어 없던 일이 되었습니다',4000);return refreshAll();}
  if(!yes){G.nations[X].relations[n]=clampN((G.nations[X].relations[n]||0)-3,-100,100);const m=`${cJo(X,'이','가')} 우리의 ${ax?'귀부를':'속국 청을'} 받아들이지 않았다.`;logMsg(m,'war');toast(m,4000);tell(mine,'⛓ '+m);return refreshAll();}
  const r=acceptDemand(X,n,kind),m=ax?`👑 ${cJo(n,'이','가')} 스스로 ${X}에 나라를 바쳤다.`:`⛓ ${cJo(n,'이','가')} 스스로 ${X}의 속국이 되었다.`;logMsg(m,'big');if(MP.on){mpFlush();tell(mine,m,true);tell(mpSeatsOf(X).filter(i=>!mine.includes(i)),m,true);}
  await ask(ax?'👑 나라를 바쳤습니다':'⛓ 속국이 되었습니다',`<p>${ax?`이제 ${esc(G.player)}의 ${esc(meOf().role)}입니다.`:`${esc(X)}에 매달 조공을 바칩니다.`}</p>${dissentHTML(r&&r.ev||[])}`,[{label:'알겠다',value:1,cls:'primary'}]);refreshAll();}

// ---------- 신하의 건의 ----------
const subWhy=()=>{const me=meOf(),n=G.player,l=lordOf(n),w=(G.subAsk||0)-G.turn;return l?`이미 ${cJo(l,'을','를')} 섬기고 있습니다`:w>0?`${w}달 뒤에 다시 권할 수 있습니다`:me.travel||me.marching?'길 위에서는 건의할 수 없습니다':usesAP(n)&&G.nations[n].ap<1?'행동력이 없습니다':'';};
function subPetDialog(x){const me=meOf(),n=G.player,k=kingOf(n);if(!me||isKing()||isWander()||!k)return;const L=NATION_IDS.filter(subCan).sort((a,b)=>powerOf(b)-powerOf(a)),X=L.includes(x)?x:L[0],hum=!!mmKing(),why=subWhy()||(X?'':'섬길 만한 나라가 없습니다');
  modal(`<div class="det env-w sub-w"><div class="modal-head"><h2>⛓ 속국 청하기를 건의</h2><button data-b>돌아가기</button></div><p class="small muted">큰 나라를 섬겨 싸움을 그치자고 ${esc(k.name)}에게 권합니다. 속국이 되면 그 나라와 서로 치지 않는 대신 매달 금전과 식량 일부를 바칩니다. 충성스러운 신하가 떠나거나 고을이 들고일어설 수도 있습니다.</p>
    <div class="env-l">${L.map(q=>{const o=kingOf(q),r=overRatio(q,n);return `<button class="env-r${q===X?' on':''}" data-x="${esc(q)}">${o?portraitHTML(o,36):''}<span><b style="color:${natCol(q)}">${esc(nationName(q))}</b> ${o?esc(o.name):''}<small class="muted">힘이 우리의 ${r.toFixed(1)}배 · 관계 ${Math.round((G.nations[q].relations||{})[n]||0)}${treaty(n,q)?' · '+esc(treaty(n,q)):''}${MP.on&&mpFoeKing(q)>=0?' · 👤 직접 답함':` · 그 나라가 받아들일 듯 ${Math.round(submitOdds(q,'vassal')*100)}%`}</small></span>${hum?'':`<b>${Math.round(subOdds(q)*100)}%</b>`}</button>`;}).join('')}</div>
    <div class="modal-btns"><span class="small" style="margin-right:auto;align-self:center">${why?`<span class="red">${esc(why)}</span>`:hum?`왕을 맡은 <b>${esc(mpNickOf(mpFoeMe(k.id)))}</b> 님이 직접 정합니다 · 행동력 1`:`왕이 뜻을 받아들일 듯 <b>${Math.round(subOdds(X)*100)}%</b> · 행동력 1 · 물리치면 신임 −5`}</span><button class="primary" data-go ${why?'disabled':''}>🙏 권한다</button></div></div>`,box=>{box.querySelector('[data-b]').onclick=()=>petitionDialog();box.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>subPetDialog(b.dataset.x));box.querySelector('[data-go]').onclick=()=>{closeModal();subPet(X);};});}
function subPet(X){const n=G.player,k=kingOf(n),e=subWhy();if(e||!subCan(X)||!k)return toast(e||'지금은 권할 수 없습니다');const N=G.nations[n],h=`${cJo(X,'을','를')} 섬기는 속국이 되어 싸움을 그치고 나라와 백성을 지키십시오`,fav=v=>{G.favor=clampN((G.favor==null?50:G.favor)+v,0,100);};
  if(mmKing()){const i=mpFoeMe(k.id);if(mpWaiting(i,'petn'))return toast('이미 청한 일이 있습니다. 답을 기다리는 중입니다');if(usesAP(n))N.ap--;G.subAsk=G.turn+SUBP.wait;mpDeal(i,'petn',{h,sub:X},v=>{fav(v?1:-3);mpTell(v?`⛓ ${cJo(k.name,'이','가')} ${cJo(X,'을','를')} 섬기자는 뜻을 받아들였다. 청을 넣을지는 왕이 마지막으로 정한다.`:`⛓ ${cJo(k.name,'이','가')} ${cJo(X,'을','를')} 섬기자는 건의를 물리쳤다 (신임 −3).`,!!v);refreshAll();});toast(moWait(k).msg,3500);return refreshAll();}
  if(usesAP(n))N.ap--;G.subAsk=G.turn+SUBP.wait;if(Math.random()>=subOdds(X)){fav(-5);const m=`⛓ ${cJo(k.name,'이','가')} "나라를 남의 손에 맡기자는 말인가!" 하며 ${cJo(X,'을','를')} 섬기자는 건의를 물리쳤다 (신임 −5).`;toast(m,5000);logMsg(m,'war');return refreshAll();}
  const m=`⛓ ${cJo(k.name,'이','가')} 건의를 받아들여 ${X}에 속국이 되겠다는 뜻을 전했다.`;logMsg(m,'event');toast(m,4000);return subSend(X,'vassal');}
{const _pet=petitionDialog;petitionDialog=function(){_pet.apply(this,arguments);const t=document.querySelector('#modal-box .rel-tabs');if(!t||!t.querySelector('[data-pt]')||t.querySelector('[data-sub]'))return;const b=document.createElement('button'),l=lordOf(G.player);b.dataset.sub='1';b.innerHTML='⛓ 속국 청하기';b.title=l?`이미 ${cJo(l,'을','를')} 섬기고 있습니다`:'큰 나라를 섬겨 싸움을 그치자고 왕에게 권합니다';b.disabled=!!l;b.onclick=()=>subPetDialog();t.appendChild(b);};}

// ---------- 묻는 글 ----------
if(typeof MPD_ICON!=='undefined'){MPD_ICON.subm='⛓';const _at=mpAskText;mpAskText=function(d){const a=d.a||{};
  if(d.k==='petn'&&a.sub&&realNation(String(a.sub))){const X=String(a.sub),r=_at.apply(this,arguments),n=G.player,ok=submitOK(X);return {...r,t:'신하가 속국이 되자고 권합니다',y1:'뜻을 받아들인다',no:ok&&ok.vassal?'':'지금은 할 수 없음',h:`${r.h}<br><small class="muted">${esc(X)}의 힘은 우리의 ${overRatio(X,n).toFixed(1)}배 · 관계 ${Math.round((G.nations[X].relations||{})[n]||0)}${mpFoeKing(X)>=0?' · 그 나라 왕을 맡은 사람이 직접 답합니다':` · 그 나라가 받아들일 듯 ${Math.round(submitOdds(X,'vassal')*100)}%`}. 받아들이면 ${esc(X)}에 청을 넣을지 한 번 더 묻습니다.</small>`};}
  if(d.k==='subm'){const n=mpSeatVal(d.from,'player'),ax=a.kind==='annex';return {n:ax?'귀부':'속국 청',t:ax?'나라를 바치겠다고 합니다':'우리를 섬기겠다고 합니다',y1:'받아들인다',n0:'물리친다',no:lordOf(n)&&!(ax&&lordOf(n)===G.player)?'이미 다른 나라를 섬김':'',lg:v=>`⛓ ${n}의 ${ax?'귀부':'속국 청'}을 ${v?'받아들였다':'물리쳤다'}.`,h:`${esc(cJo(n,'이','가'))} ${ax?'나라를 들어 우리에게 합치겠다고 합니다. 받아들이면 그 나라의 고을과 인재가 모두 우리 것이 됩니다.':'우리의 속국이 되겠다고 청합니다. 받아들이면 서로 치지 않고, 달마다 조공을 받습니다.'} <span class="muted">(지금 관계 ${Math.round((G.nations[G.player].relations||{})[n]||0)})</span>`};}
  return _at.apply(this,arguments);};
 const _pa=MPD_ACT.petn;MPD_ACT.petn=function(d,v){const X=d.a&&d.a.sub;if(!X)return _pa&&_pa.apply(this,arguments);if(v&&isKing()&&realNation(String(X)))MPD.later=()=>submitTo(String(X),'vassal');};}
