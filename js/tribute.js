/* ============================================================================
   태수에게 상납: 태수가 아니어도 지닌 돈을 고을 금고에 보탠다 (관청 · 병영의 「상납」)
   - 바친 만큼 내가 그 고을에서 쓸 수 있는 활동비도 늘어난다. 다 쓰지 못한 몫은 다음 달로 넘어간다 (r.purse.cr {사람: 남은 몫})
   - 태수와 친밀·내 공적이 오른다. 한 달에 오르는 데는 끝이 있다 (me.trb {t 달, v 이달에 바친 돈})
   ============================================================================ */
const TRB={bond:6,merit:4};
const trbBond=v=>Math.min(TRB.bond,v<30?0:1+Math.floor(v/100)),trbMerit=v=>Math.min(TRB.merit,Math.round(v/15)/10);
const trbSum=o=>o.trb&&o.trb.t===G.turn?o.trb.v:0;
// 받는 사람: 태수. 도읍인데 태수가 없으면 왕
function trbWho(r){const g=r.governor&&OFF(r.governor);if(g&&g.status==='active'&&g.nation===r.owner)return g;const c=capOf(r.owner);return c&&c.id===r.id?kingOf(r.owner)||null:null;}
const trbOK=r=>{const me=meOf();return !!(r&&me&&!isWander()&&r.owner===G.player&&!pkRules(r)&&pkHere(r));};
// 바친 몫은 달이 바뀌어도 남은 만큼 넘어간다. 그 돈은 다른 인재의 몫을 셈할 때 빼 둔다
{const _po=purseOf;purseOf=function(r){const old=r.purse,p=_po.apply(this,arguments);if(old&&old!==p&&old.cr){let sum=0;const cr={};for(const id in old.cr){const o=OFF(+id);if(!o||o.status!=='active'||o.nation!==r.owner)continue;const s=Math.round(Math.max(PURSE.floor,old.base*PURSE.rate/old.n)),left=Math.floor(Math.min(old.cr[id]-Math.max(0,(old.used[id]||0)-s),Math.max(0,(r.gold||0)-sum)));if(left>=1){cr[id]=left;sum+=left;}}if(sum){p.cr=cr;p.base=Math.max(0,p.base-sum);}}return p;};
  const _ps=purseShare;purseShare=function(r,o){const p=purseOf(r);return _ps.apply(this,arguments)+(p.cr&&p.cr[o.id]||0);};}
function trbGive(rid,v){const r=R(rid),me=meOf();if(!trbOK(r))return {ok:false,msg:!r||r.owner!==G.player?'우리 땅의 고을이 아닙니다':`${r.displayName}에 가 있어야 상납할 수 있습니다`};
  v=Math.floor(Math.min(v||0,pkOf(me)));if(!(v>0))return {ok:false,msg:'바칠 돈이 없습니다'};const g=trbWho(r),s0=trbSum(me),b=g?trbBond(s0+v)-trbBond(s0):0,m=Math.round((trbMerit(s0+v)-trbMerit(s0))*10)/10,p=purseOf(r);
  me.pk=pkOf(me)-v;r.gold=(r.gold||0)+v;p.cr=p.cr||{};p.cr[me.id]=(p.cr[me.id]||0)+v;me.trb={t:G.turn,v:s0+v};const b0=g?bondOf(me,g):0;if(b)addBond(me,g,b);if(m)addMerit(me,m);const bd=g?Math.round(bondOf(me,g)-b0):0;
  const to=g?`${g.king?'왕':'태수'} ${g.name}에게`:`${r.displayName} 금고에`,got=[bd>0?`친밀 +${bd}`:'',m?`공적 +${m}`:''].filter(Boolean).join(' · ');
  const ps=g&&(personaOf(g)||''),say=!g||v<30?'':ps==='just'||ps==='loyal'?'“한 푼도 사사로이 쓰지 않고 고을 살림에 보태겠소.”':ps==='ambit'||ps==='sly'?'“허허, 눈치가 빠른 사람이로군. 잊지 않으리다.”':ps==='cool'||ps==='care'?'“장부에 적어 두겠소. 필요한 데 쓰시오.”':'“고맙소! 덕분에 고을이 숨을 돌리겠소.”';
  return {ok:true,say,msg:`${to} ${fmt(v)}금을 상납했다${got?` (${got})`:''}. 이 고을에서 내가 쓸 수 있는 돈도 그만큼 늘었다.`};}
// 태수 자리에 없는 사람이 「금고 입출금」에서 넣는 돈도 상납과 같다
{const _pp=pkPut;pkPut=function(rid,v){return trbOK(R(rid))?trbGive(rid,v):_pp.apply(this,arguments);};}
function trbBody(r){const me=meOf(),g=trbWho(r),pk=pkOf(me),s0=trbSum(me),full=trbBond(s0)>=TRB.bond&&trbMerit(s0)>=TRB.merit,d=Math.min(pk,pk>=100?100:pk);
  return `<div class="trb-top">${g?portraitHTML(g,46):''}<div>${g?`<b>${g.king?'왕':'태수'} ${esc(g.name)}</b> <small class="muted">나와 친밀 ${bondOf(me,g)}</small>`:'<b>태수 자리가 비어 있습니다</b>'}<br><small>고을 금고 <b>${fmt(Math.floor(r.gold||0))}</b> · 내가 쓸 수 있는 활동비 <b>${fmt(Math.floor(purseLeft(r,me)))}</b> · 지닌 돈 <b class="trb-pk">${fmt(pk)}</b></small></div></div>
    <p class="small">지닌 돈을 고을 금고에 바칩니다. <b>바친 만큼 징병·내정에 쓸 수 있는 내 몫이 늘고</b>, ${g?'태수와 친밀·':''}공적이 오릅니다.${full?' <span class="muted">(이달에는 더 오르지 않습니다)</span>':''}</p>
    ${pk?`<div class="line trb-in"><input class="trb-n" type="number" min="1" max="${pk}" step="10" value="${d}"> 금전 ${[50,100,500,1000].filter(v=>v<=pk).map(v=>`<button class="small" onclick="this.parentNode.querySelector('.trb-n').value=${v}">${fmt(v)}</button>`).join('')}<button class="small" onclick="this.parentNode.querySelector('.trb-n').value=${pk}">모두</button><button class="primary" onclick="trbDo(${r.id},+this.parentNode.querySelector('.trb-n').value)">🎁 상납</button></div>`:'<p class="small muted">지닌 돈이 없습니다. 상단·의뢰·사냥 등으로 번 돈이 지닌 돈이 됩니다.</p>'}`;}
// 상납 창의 살림 띠: 금전과 식량을 따로 두지 않고 한 줄 한 칸으로 보인다 (누르면 살림 내역)
{const _cb=cmdBudgetHTML;cmdBudgetHTML=function(c){const h=_cb.apply(this,arguments);if(!h||!c.classList.contains('trb'))return h;const N=G.nations[G.player],b=budgetOf(G.player),lv=Math.max(b.lvG,b.lvF),one=(n,have,net)=>`${n} <b>${fmt(Math.round(have))}</b> <small>(매달 ${net<0?'−':'+'}${fmt(Math.abs(Math.round(net)))}${net<0?` · 약 ${Math.max(0,have/-net).toFixed(1)}달`:''})</small>`;
  return `<div class="cb-row${lvCls(lv)}" onclick="budgetDialog()" title="누르면 살림 내역"><span class="cb-it${lvCls(lv)}">${cic('gold','sm')} 나라 살림 — ${one('금전',N.gold,b.netG)} · ${one('식량',N.food,b.netF)}${lvMark(lv)}</span></div>`;};}
const trbCard=r=>trbOK(r)?`<div class="cmd trb"><h4>🎁 ${(trbWho(r)||{}).king?'왕':'태수'}에게 상납</h4>${trbBody(r)}</div>`:'';
function trbDo(rid,v){const res=trbGive(rid,v);toast(res.say?`${res.msg} ${res.say}`:res.msg,res.ok?5000:3000);resSfx(res,'gift');if(!res.ok)return;logMsg('🎁 '+res.msg,'event');const box=$('trb-box');if(box)closeModal();refreshAll();if(UI.screen==='region')renderPlace();}
function trbDialog(rid){const r=R(rid||UI.region);if(!trbOK(r))return toast('이 고을에서는 상납할 수 없습니다');modal(`<div id="trb-box"><h2>🎁 ${(trbWho(r)||{}).king?'왕':'태수'}에게 상납</h2>${trbBody(r)}<div class="modal-btns"><button onclick="closeModal()">닫기</button></div></div>`);}
{const _lc=leaveCardHTML;leaveCardHTML=function(r){return (r?trbCard(r):'')+_lc.apply(this,arguments);};
  // 돈이 모자랄 만한 자리에서 바로 열 수 있게
  const _pl=purseLine;purseLine=function(r,kind,o){const h=_pl.apply(this,arguments);return h&&(!o||o.id===G.me)&&trbOK(r)&&pkOf(meOf())>0?h.replace(/<\/div>$/,` <button class="small trb-go" onclick="trbDialog(${r.id})">🎁 지닌 돈 ${fmt(pkOf(meOf()))} · 상납해서 쓰기</button></div>`):h;};}
