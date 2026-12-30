/* ============================================================================
   도읍은 왕이 있는 곳
   - 왕이 도읍 아닌 우리 고을에 머문 채 달이 바뀌면 그곳을 도읍으로 삼을지 묻는다. 「잠시 머문다」를 고르면 그 고을을 떠날 때까지 다시 묻지 않는다
     옮긴 뒤 CAP.wait 달 동안은 다시 옮길 수 없다. 관청 「태수 임명」 칸에서도 바로 옮길 수 있다
   - 컴퓨터가 맡은 왕은 두 달 넘게 떠나 있으면 도읍으로 돌아가고, 길이 끊겼으면 있는 곳이 도읍이 된다
   - 도읍을 빼앗기면 왕이 피해 간 고을이 새 도읍이 된다 (capNext: strategy · court · vassal 에서 부른다)
   - 왕은 스스로 태수가 될 수 있다 (govHTML 목록 · setGov)
   - 왕이 도읍을 지키는 동안(capSeat): 도읍 세금 +10% · 민심 기준 +5 · 달마다 치안 +1
   나라 상태: N.capT 옮긴 달 · N.kAway 왕이 도읍을 비우고 한 고을에 머문 달 수 · N.capStay 잠시 머물기로 한 고을.  자리 상태: G.capAsk 물어볼 고을
   ============================================================================ */
const CAP={wait:6,gold:300,tax:1.1,loy:5,ord:1};
const capStayR=o=>{const r=o&&o.status==='active'&&!o.travel&&!o.marching&&R(o.location);return r&&r.owner===o.nation?r:null;};
const capSeat=r=>{const N=r&&G.nations[r.owner];if(!N||N.capital!==r.id||N.wander)return false;const k=kingOf(r.owner);return !!k&&capStayR(k)===r;};
const capLeft=n=>{const N=G.nations[n];return N&&N.capT!=null?Math.max(0,N.capT+CAP.wait-G.turn):0;};
// 도읍을 잃었을 때 새 도읍: 왕이 있는 고을, 없으면 백성이 가장 많은 고을
function capNext(n){const L=regionsOf(n),k=kingOf(n),r=k&&k.status==='active'&&L.find(x=>x.id===k.location);return r||L.sort((a,b)=>b.pop-a.pop)[0]||null;}
function capMove(n,id){const N=G.nations[n],old=capOf(n),r=R(id),k=kingOf(n);if(!N||!r||r.owner!==n||N.capital===id)return '';
  if(old&&old!==r){old.gold=(old.gold||0)-Math.round(Math.min(CAP.gold,Math.max(0,old.gold||0)*.4));for(const q of ['gold','food']){const v=Math.round(Math.max(0,old[q]||0)*.6);old[q]=(old[q]||0)-v;r[q]=(r[q]||0)+v;}old.loyalty=Math.max(0,old.loyalty-6);if(k&&old.governor===k.id&&k.location!==old.id)old.governor=null;}
  r.loyalty=Math.min(100,r.loyalty+6);r.order=Math.min(100,r.order+5);N.capital=id;N.capT=G.turn;delete N.kAway;delete N.capStay;if(!r.governor&&k&&k.location===id)r.governor=k.id;
  if(typeof MV!=='undefined'){MV.dirty=true;MV.overlayKey='';}const m=`🏯 ${cJo(nationName(n),'이','가')} ${r.displayName}(으)로 도읍을 옮겼다.`;logTo(NATION_IDS.filter(x=>G.nations[x]&&G.nations[x].alive),josaAuto(m),'big');return josaAuto(m);}
// ---------- 달마다 (세계 몫) ----------
function capMonthly(){for(const n of NATION_IDS){if(!realNation(n))continue;const N=G.nations[n],k=kingOf(n),r=capStayR(k),c=N.capital&&R(N.capital);if(c&&capSeat(c))c.order=Math.min(100,c.order+CAP.ord);
  if(!r||r.id===N.capital){delete N.kAway;if(r)delete N.capStay;continue;}if(N.capStay&&N.capStay!==r.id)delete N.capStay;N.kAway=(N.kAway||0)+1;if(G.turn-(r.conqTurn==null?-99:r.conqTurn)<3)continue;
  if(isMeAny(k.id)){if(!N.capStay&&!capLeft(n))inSeatOfMe(k.id,()=>{G.capAsk=r.id;});continue;}
  if(N.kAway<2||k.hm)continue;const t=transfer(n,r.id,N.capital,{},[k.id],{allowKing:true});if(!t.ok&&N.kAway>=3)capMove(n,r.id);}}
MONTH_TAIL.push(()=>wstep(capMonthly));
// ---------- 이로움 ----------
{const _l=loyTarget;loyTarget=function(r){return _l.apply(this,arguments)+(capSeat(r)?CAP.loy:0);};const _i=regionIncome;regionIncome=function(r){return _i.apply(this,arguments)*(capSeat(r)?CAP.tax:1);};}
const CAP_FX=[['늘','세금을 모두 도읍 창고에 두고, 다른 고을 세금의 2할도 도읍으로 옵니다'],['늘','곡식 창고가 두 배로 큽니다'],['늘','백성이 봉기하거나 태수가 떨어져 나가지 않습니다'],['늘','공성전에서 지키는 군사의 사기 +8'],['늘','큰 궁궐 · 종묘와 사직을 지을 수 있고, 가까운 고을일수록 민심이 잘 오릅니다'],['왕','도읍 세금 +10% · 민심이 5만큼 더 높이 오름 · 치안이 달마다 +1']];
const capFxHTML=()=>`<ul class="cap-fx small">${CAP_FX.map(([w,t])=>`<li>${w==='왕'?'<b class="green">왕이 머무는 동안</b> ':''}${t}</li>`).join('')}</ul>`;
// ---------- 묻기 ----------
async function capDialog(id,auto){const n=G.player,N=G.nations[n],r=R(id),old=capOf(n),me=meOf();if(!r||r.owner!==n||!me||!me.king||N.capital===id)return;const left=capLeft(n);if(left)return toast(`도읍을 옮긴 지 얼마 되지 않았습니다 (${left}달 뒤에 다시)`,3500);
  const pal=old&&(old.wk||[]).filter(w=>!w.b&&(w.k==='palace'||w.k==='sajik')).map(w=>w.nm),c=old?Math.round(Math.min(CAP.gold,Math.max(0,old.gold||0)*.4)):0;
  const v=await ask('🏯 도읍을 옮길까요?',`<p>지금 도읍은 <b>${old?esc(old.displayName):'없음'}</b>이고, 왕인 나는 <b>${esc(r.displayName)}</b>에 머물고 있습니다. 왕이 머무는 곳을 도읍으로 삼으면 이렇게 됩니다.</p>
    <ul class="cap-fx small">${old?`<li>${esc(old.displayName)} 창고의 금전과 식량 6할을 옮겨 옵니다 (옮기는 데 금전 ${fmt(c)})</li><li>${esc(old.displayName)} 민심 −6</li>`:''}<li>${esc(r.displayName)} 민심 +6 · 치안 +5</li><li>${CAP.wait}달 동안은 다시 옮길 수 없습니다</li>${pal&&pal.length?`<li>${esc(pal.join(' · '))}은(는) ${esc(old.displayName)}에 그대로 남습니다</li>`:''}${old&&cfOf(old)?`<li>「${CF[old.cf.k].n}」으로 키운 이로움은 멈추고, 새 도읍에서 새로 키웁니다 (돌아오면 되살아남)</li>`:''}</ul>
    <details class="small"><summary>도읍이 되면 좋은 점</summary>${capFxHTML()}</details>`,[{label:auto?'잠시 머문다 (도읍은 그대로)':'그만두기',value:0},{label:`🏯 ${esc(r.displayName)}을(를) 도읍으로`,value:1,cls:'primary'}]);
  if(MP.on&&!MPX.pass&&MP.phase==='act'&&!mpAct())return;if(!v){if(auto&&G.nations[n])G.nations[n].capStay=id;return;}if(R(id).owner!==n||G.nations[n].capital===id)return;const m=capMove(n,id);if(m){toast(m,4000);if(typeof sfx==='function')sfx('fanfare');}refreshAll();if(UI.screen==='region'&&UI.place)renderPlace();}
{const _da=diploAskFlow;diploAskFlow=async function(){const r=await _da.apply(this,arguments);const id=G.capAsk;G.capAsk=null;const me=meOf();if(id&&me&&me.king&&!isWander()&&capStayR(me)===R(id))try{await capDialog(id,true);}catch(e){console.error(e);}return r;};}
// ---------- 태수 임명 칸 ----------
{const _gh=govHTML;govHTML=function(){const h=_gh.apply(this,arguments),me=meOf();if(!me||!me.king||isWander())return h;const n=G.player,c=capOf(n),r=capStayR(me),left=capLeft(n);
  return h+`<div class="cap-box"><div class="line"><span>🏯 도읍 <b>${c?esc(c.displayName):'없음'}</b>${c&&capSeat(c)?' <span class="tag gold">왕이 머무는 중</span>':` <span class="small muted">${r?`나는 ${esc(r.displayName)}에 있음`:'나는 길 위에 있음'}</span>`}</span>${r&&r!==c?`<button class="small primary" onclick="capDialog(${r.id})" ${left?`disabled title="${left}달 뒤에 다시 옮길 수 있습니다"`:''}>🏯 ${esc(r.displayName)}을(를) 도읍으로${left?` (${left}달 뒤)`:''}</button>`:''}</div>
    <details class="small"><summary>도읍의 이로움</summary>${capFxHTML()}</details><p class="small muted" style="margin:4px 0 0">다른 고을로 옮기려면 그곳으로 가거나 나를 그 고을 태수로 임명하세요. 그곳에서 달을 넘기면 도읍을 옮길지 묻습니다.</p></div>`;};}
{const _sg=setGov;setGov=function(rid){const s=$('gov-sel'),o=s&&OFF(+s.value),t=R(rid||UI.region);if(o&&o.king&&(o.travel||o.marching))return toast('지금은 길 위에 있어 맡을 수 없습니다',3000);const r=_sg.apply(this,arguments);if(o&&o.king&&t&&G.nations[o.nation].capital!==t.id&&(t.governor===o.id||t.govPending===o.id))toast(`👑 ${t.displayName}은(는) 내가 직접 다스립니다. 그곳에서 달을 넘기면 도읍을 옮길지 묻습니다`,4500);return r;};}
