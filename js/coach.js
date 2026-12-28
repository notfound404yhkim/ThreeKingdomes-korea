/* ============================================================================
   지도하기 · 지도받기: 친밀 40(TEACH_CLOSE)이 넘은 사람을 만난 자리에서 바로 능력을 주고받는다 (행동력 1, 대화와 같다)
   - 규칙은 strategy.js 의 teach·teachFit·teachFree·teachGo 를 그대로 쓴다 (사저의 가르침 창과 같은 규칙)
   - 여기서는 인물 창의 교류 칸과 작은 만남 창에 단추를 붙이고, 함께 하기에서 상대에게 묻는다
   ============================================================================ */
const COACH_KS=['war','int','lead','pol','cha'];
const coachKs=(me,o,ask)=>COACH_KS.filter(k=>ask?teachFit(o,me,k):teachFit(me,o,k));
// 단추 하나: 무력 지도받기 62 → 스승 85 · 72%
function coachBtn(me,o,k,ask,cls){const t=ask?o:me,p=ask?me:o,N=G.nations[G.player],K=k[0].toUpperCase()+k.slice(1),no=usesAP(G.player)&&N.ap<=0,mp=typeof mpFoeMe==='function'&&mpFoeMe(o.id)>=0;
  return `<button class="${cls||''}" data-coach="${ask?'ask':'give'}:${k}" ${no?'disabled title="이달에 쓸 행동력이 없습니다"':''}>${uic((ask?'ln':'tc')+K)}${STAT_NAMES[k]} <span class="small muted">${ask?`나 ${me.stats[k]} · 스승 ${o.stats[k]}`:`나 ${me.stats[k]} · 제자 ${o.stats[k]}`}${mp?'':` · ${Math.round(teachOdds(t,p,ask)*100)}%`}</span></button>`;}
function coachHTML(o){const me=meOf(),b=bondOf(me,o);let h='<h4 style="margin-top:10px">📖 지도 <span class="small muted">행동력 1 · 퍼센트는 받아들일 가능성</span></h4>';
  if(b<TEACH_CLOSE&&!coachKs(me,o,true).length&&!coachKs(me,o,false).length)return h+`<p class="small muted">친밀 ${TEACH_CLOSE}부터 만난 자리에서 서로 지도할 수 있습니다 (지금 ${b}).</p>`;
  const row=(ask,t)=>{const L=coachKs(me,o,ask);return `<div class="line" style="flex-wrap:wrap;gap:6px;margin:4px 0"><b class="small" style="min-width:58px">${t}</b>${L.length?L.map(k=>coachBtn(me,o,k,ask)).join(''):`<span class="small muted">${ask?'이 사람에게 배울 만한 능력이 없습니다':'이 사람에게 가르칠 만한 능력이 없습니다'}</span>`}</div>`;};
  return h+row(true,'지도받기')+row(false,'지도하기')+'<p class="small muted">가르치는 쪽 능력이 70 이상이고 10 이상 높아야 합니다. 친밀이 40을 넘으면 60 이상, 5 이상 차이로도 됩니다. 성공하면 친밀도 함께 오릅니다.</p>';}
// 왜 안 되는지: 가르치는 쪽 능력, 두 사람의 차이, 친밀
function coachNo(t,p,k){const s=STAT_NAMES[k],v=t.stats[k],d=v-p.stats[k],b=bondOf(t,p);if(v<60)return `${cJo(t.name,'의','의')} ${cJo(s,'이','가')} 60이 되지 않아 가르칠 수 없습니다 (지금 ${v})`;if(d<5)return `${s} 차이가 작아 더 배울 것이 없습니다 (${v} 대 ${p.stats[k]})`;return `친밀 ${TEACH_CLOSE}이 되거나, 가르치는 쪽이 70 이상이면서 10 이상 높아야 합니다 (친밀 ${b} · ${s} ${v} 대 ${p.stats[k]})`;}
function coachDo(id,ask,k){const me=meOf(),o=OFF(id),mp=typeof mpFoeMe==='function'?mpFoeMe(id):-1;
  if(mp>=0){const N=G.nations[G.player],e=meetCheck(me,o),t=ask?o:me,p=ask?me:o;if(e)return {ok:false,msg:e};if(!teachFit(t,p,k))return {ok:false,msg:coachNo(t,p,k)};if(mpWaiting(mp,'coach'))return {ok:false,msg:'이미 뜻을 전했습니다. 답을 기다리는 중입니다'};if(usesAP(G.player)&&N.ap<=0)return {ok:false,msg:'행동력이 없습니다'};if(usesAP(G.player))N.ap--;
    mpDeal(mp,'coach',{ask:ask?1:0,k},v=>{const o=OFF(id),t=ask?o:meOf(),p=ask?meOf():o;if(!v)return mpTell(`📖 ${cJo(o.name,'이','가')} ${STAT_NAMES[k]} 지도를 사양했다.`);if(!teachFit(t,p,k))return mpTell('📖 더 배울 것이 없습니다.');const r=teachGo(t,p,k);mpTell('📖 '+r.msg,true);mpNote(mp,'📖 '+r.msg);refreshAll();});
    return {ok:true,wait:true,msg:`📨 ${o.name}에게 ${STAT_NAMES[k]} ${ask?'지도를 청했습니다':'지도를 제안했습니다'}. 답을 기다립니다`};}
  const e=meetCheck(me,o);if(e)return {ok:false,msg:e};if(!teachFit(ask?o:me,ask?me:o,k))return {ok:false,msg:coachNo(ask?o:me,ask?me:o,k)};
  return ask?teach(G.player,id,me.id,k,true):teach(G.player,me.id,id,k,false);}
function coachRun(id,s,after){const [a,k]=s.split(':'),res=coachDo(id,a==='ask',k);toast(res.msg,4000);resSfx(res,'learn');if(!res.wait)logMsg(res.msg);refreshAll();after&&after();}

// 사저의 가르침 창 · 인물 창의 수련 칸에서도 사람이 맡은 인물에게는 먼저 묻는다
{const _t=teach;teach=function(n,tid,pid,k,asking){const o=tid===G.me?pid:pid===G.me?tid:null;if(n===G.player&&o!=null&&typeof mpFoeMe==='function'&&mpFoeMe(o)>=0)return coachDo(o,tid!==G.me,k);if(n===G.player&&MP.on&&[tid,pid].some(x=>mpFoeMe(x)>=0))return {ok:false,msg:'다른 사람이 맡은 인물의 가르침은 그 사람이 직접 정합니다'};return _t.apply(this,arguments);};}
// 인물 창 · 교류 칸
{const _mh=meetHTML;meetHTML=function(o){const h=_mh.apply(this,arguments);if(!h||meetCheck(meOf(),o))return h;return h.replace(/<\/div>\s*$/,coachHTML(o)+'</div>');};}
{const _od=officerDetail;officerDetail=function(id){const r=_od.apply(this,arguments),box=$('modal-box');if(box)box.querySelectorAll('[data-coach]').forEach(b=>b.onclick=()=>coachRun(id,b.dataset.coach,()=>{const y=box.scrollTop,m=$('modal').scrollTop;officerDetail(id);box.scrollTop=y;$('modal').scrollTop=m;}));return r;};}
// 작은 만남 창: 「지도…」를 누르면 펼쳐진다
{const _cq=closeQuick;closeQuick=function(){UI.qmCoach=null;return _cq.apply(this,arguments);};}
{const _qm=quickMeet;quickMeet=function(id){if(UI.qmCoach&&UI.qmCoach!==id)UI.qmCoach=null;_qm.apply(this,arguments);const box=$('quick-meet'),o=OFF(id),me=meOf(),talk=box&&box.querySelector('[data-q="talk"]');if(!talk||!o||bondOf(me,o)<TEACH_CLOSE)return;
  const A=coachKs(me,o,true),T=coachKs(me,o,false);if(!A.length&&!T.length)return;const open=UI.qmCoach===id;
  talk.insertAdjacentHTML('afterend',open?`<div class="qm-sub"><button data-cq>◀ 지도 고르기 닫기</button>${A.length?`<div class="small muted qm-note">지도받기 · 행동력 1</div>${A.map(k=>coachBtn(me,o,k,true)).join('')}`:''}${T.length?`<div class="small muted qm-note">지도하기 · 행동력 1</div>${T.map(k=>coachBtn(me,o,k,false)).join('')}`:''}</div>`:`<button data-cq>📖 ${A.length&&T.length?'지도받기·지도하기':A.length?'지도받기':'지도하기'}… <span class="small muted">행동력 1</span></button>`);
  const again=()=>quickMeet(id,{clientX:parseFloat(box.style.left)+box.offsetWidth+6,clientY:parseFloat(box.style.top)+20,stopPropagation(){}});
  box.querySelector('[data-cq]').onclick=e=>{e.stopPropagation();UI.qmCoach=open?null:id;UI.qmGift=null;again();};
  box.querySelectorAll('[data-coach]').forEach(b=>b.onclick=e=>{e.stopPropagation();coachRun(id,b.dataset.coach,again);});
  const gf=box.querySelector('[data-q="gifts"]');if(gf)gf.addEventListener('click',()=>{UI.qmCoach=null;},true);
  box.style.top=Math.max(8,Math.min(parseFloat(box.style.top)||0,innerHeight-box.offsetHeight-8))+'px';};}
// 함께 하기: 상대가 맡은 인물에게는 묻는다
if(typeof MPD_ICON!=='undefined'){MPD_ICON.coach='📖';const _at=mpAskText;mpAskText=function(d){if(d.k!=='coach')return _at.apply(this,arguments);const me=meOf(),o=mpMeOff(d.from),k=STAT_NAMES[d.a.k]?d.a.k:'war',s=STAT_NAMES[k],ask=+d.a.ask,t=ask?me:o,p=ask?o:me;
  return {n:'지도',t:ask?'가르침을 청해 왔습니다':'지도해 주겠다고 합니다',h:ask?`내게 <b>${cJo(s,'을','를')}</b> 배우고 싶어 합니다 (나 ${me.stats[k]} · 상대 ${o.stats[k]}). 내 능력은 줄지 않고 친밀이 오릅니다.`:`상대에게 <b>${cJo(s,'을','를')}</b> 배울 수 있습니다 (나 ${me.stats[k]} · 상대 ${o.stats[k]}). 친밀도 함께 오릅니다.`,no:teachFit(t,p,k)?'':'더 배울 것이 없습니다'};};}
