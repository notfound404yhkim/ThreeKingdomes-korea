/* ============================================================================
   항구 무역: 해안 고을의 나루터에서 배를 띄워 다른 항구와 사고판다
   - 한 항구에서 한 척씩. 밑천을 싣고 떠나 거리만큼 뒤에 돌아온다 (G.voy)
   - 물건값은 항구 · 물건마다 석 달에 한 번 바뀐다. 멀수록, 귀할수록 많이 남고 풍랑 · 해적도 만난다
   - 가끔 외국 상선이 닿는다(r.fship): 그동안 먼바다로도 떠날 수 있고, 가게에 바다 건너 물건이 놓인다
   ============================================================================ */
const VOY_GOODS={silk:{n:'비단·베',ic:'🧵',ok:r=>['수공업','상업'].includes(r.economy)},salt:{n:'소금·건어물',ic:'🧂',ok:r=>r.economy==='수산'},iron:{n:'쇳덩이·농기구',ic:'⚒',ok:r=>['철생산','군수'].includes(r.economy)},fur:{n:'모피·인삼',ic:'🦌',ok:r=>['수렵','목축'].includes(r.economy)},grain:{n:'곡식',ic:'🌾',ok:r=>r.economy==='농업'},ware:{n:'토기·칠기',ic:'🏺',ok:r=>['교역','상업'].includes(r.economy)}};
const VOY_INV=[100,200,300,500,800],VOY_FAR=[['서역 상단의 바닷길','sea1',.3,4],['남해 여러 나라','sea2',.38,5]],VOY_SAIL={1:'가까움',2:'보통',3:'멂',4:'아주 멂',5:'아주 멂'};
PLACES.find(p=>p.id==='port').cond=r=>hasPort(r)||COAST.has(r.id);
const voyHash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,0x5bd1e995);return ((h^h>>>15)>>>0)%1000/1000;};
const voySea=(a,b)=>clampN(Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/600),1,4);const voyXY=id=>MAP_DEF.regions[id-1];
const voyMax=r=>Math.min(800,Math.max(100,Math.round((100+r.comm*6)/100)*100)),voyShips=r=>{const g=gearOf(r);return (g.transport||0)*2+(g.mid||0)+(g.small||0)+(g.patrol||0);};
const voyMan=r=>{const L=officersOf(r.owner).filter(o=>o.status==='active'&&o.location===r.id&&!o.travel&&!o.marching);return L.sort((a,b)=>voyWit(b)-voyWit(a))[0]||null;},voyWit=o=>ST(o,'pol')+ST(o,'cha')*.3+(fgnOf(o)?30:0);
// 어디로 갈 수 있나: 너무 사이가 나쁜 나라(-40 아래)의 항구는 받아 주지 않는다
function voyPorts(r){const n=r.owner,L=[...COAST].map(R).filter(x=>x&&x.id!==r.id&&(x.owner===n||x.owner==='중립'||((G.nations[n]||{}).relations||{})[x.owner]>=-40));const out=L.map(x=>({id:x.id,n:x.displayName,own:x.owner,eta:voySea(voyXY(r.id),voyXY(x.id))}));if(r.fship>=G.turn)for(const f of VOY_FAR)out.push({id:f[1],n:f[0],own:'바다 건너',eta:f[3],far:f[2]});return out.sort((a,b)=>!!b.far-!!a.far||a.eta-b.eta);}
// 남는 몫 어림과 위험
function voyRate(r,d,k){const x=d.far?null:R(d.id),q=Math.floor(G.turn/3),W=VOY_GOODS[k],m=voyMan(r);let v=voyHash(d.id+'|'+k+'|'+q)*.42-.3+d.eta*.075+(d.far||0);if(x&&W.ok(x))v-=.14;if(W.ok(r))v+=.1;if(x&&x.owner===r.owner)v-=.1;if(x&&x.owner!==r.owner&&x.owner!=='중립')v+=clampN((G.nations[r.owner].relations[x.owner]||0)/800,-.05,.1);
  v+=(r.comm-50)/900;if(m)v+=(ST(m,'pol')-60)/350+(fgnOf(m)?.12:0);return clampN(v,-.3,.9);}
function voyRisk(r,d){const M=G.month,b=.03+d.eta*.03+(M>=6&&M<=8?.07:M===12||M<=2?.04:0);/* 여름 태풍 · 겨울 바람 */return clampN(b*(1-Math.min(.5,voyShips(r)*.1)),.02,.35);}
const voyOf=r=>(G.voy||[]).find(v=>v.from===r.id);
function voySend(r,did,k,inv){const N=G.nations[r.owner],d=voyPorts(r).find(x=>String(x.id)===String(did));if(!d||!VOY_GOODS[k]||voyOf(r)||inv>voyMax(r))return false;const got=at(r.id,()=>{if(N.gold<inv)return false;N.gold-=inv;return true;});if(!got)return false;const m=voyMan(r);
  (G.voy=G.voy||[]).push({id:++G.seq,nation:r.owner,from:r.id,to:d.id,tn:d.n,k,inv,eta:d.eta,rate:voyRate(r,d,k),risk:voyRisk(r,d),who:m?m.name:''});return true;}
function voyMonthly(){const keep=[];for(const v of G.voy||[]){v.eta--;if(v.eta>0){keep.push(v);continue;}const n=v.nation,N=G.nations[n];if(!N||!N.alive)continue;let r=R(v.from);if(r.owner!==n)r=capOf(n);if(!r)continue;const W=VOY_GOODS[v.k],x=typeof v.to==='number'?R(v.to):null;let rate=v.rate+(Math.random()-.5)*.16,t='';
    if(Math.random()<v.risk){const lost=.35+Math.random()*.5,p=Math.random()<.4;rate=(1+rate)*(1-lost)-1;t=p?'해적을 만나 짐을 빼앗겼다. ':'풍랑을 만나 짐을 잃었다. ';}
    const back=Math.max(0,Math.round(v.inv*(1+rate)));at(r.id,()=>{N.gold+=back;});r.comm=Math.min(Math.max(r.comm,commCap(r)),r.comm+(t?.3:1));
    if(x&&x.owner!==n&&x.owner!=='중립'){const a=N.relations,b=G.nations[x.owner];if(b){a[x.owner]=clampN((a[x.owner]||0)+2,-100,100);b.relations[n]=clampN((b.relations[n]||0)+2,-100,100);x.gold=(x.gold||0)+Math.round(v.inv*.08);x.comm=Math.min(Math.max(x.comm,commCap(x)),x.comm+.4);}}
    const g=back-v.inv;logTo(n,`⛵ ${r.displayName}의 배가 ${v.tn}에서 돌아왔다. ${t}${W.ic} ${W.n} 밑천 ${fmt(v.inv)} → ${fmt(back)}금 (${g>=0?'+':'−'}${fmt(Math.abs(g))})`,t?'war':'event');}
  G.voy=keep;
  for(const id of COAST){const r=R(id);if(!r||r.owner==='중립')continue;if(!(r.fship>=G.turn)&&Math.random()<(G.year<40?0:.035)){r.fship=G.turn+2;logTo(r.owner,`⛵ ${r.displayName} 나루에 바다 건너 상선이 닿았다. 석 달 동안 머문다.`,'event');}
    /* 컴퓨터 나라도 여유가 있으면 배를 띄운다 */const N=G.nations[r.owner];if(isHuman(r.owner)||!N||N.wander||voyOf(r)||(r.gold||0)<130||Math.random()>.3)continue;let best=null;for(const d of voyPorts(r))for(const k in VOY_GOODS){const v=voyRate(r,d,k)/Math.sqrt(d.eta);if(!best||v>best.v)best={v,d,k};}if(best&&best.v>.1)voySend(r,best.d.id,best.k,(r.gold||0)>=500&&voyMax(r)>=200?200:100);}}
{const _sc=stepConvoys;stepConvoys=function(){const r=_sc.apply(this,arguments);try{voyMonthly();}catch(e){console.error(e);}return r;};}
{const _ss=shopSpecials;shopSpecials=function(r){const l=_ss.apply(this,arguments);return r.fship>=G.turn||COAST.has(r.id)?[...new Set([...l,'glasscup','pearl'])]:l;};}
// ---------- 나루터 화면 ----------
const voyPick=r=>{if(!UI.voy||UI.voy.r!==r.id)UI.voy={r:r.id,to:null,k:Object.keys(VOY_GOODS).find(k=>VOY_GOODS[k].ok(r))||'ware',inv:100};return UI.voy;};
const voyRateTxt=v=>`<span style="color:${v>=.15?'#9fd68a':v>=0?'#ffe39a':'#f2a99b'}">${v>=0?'+':'−'}${Math.round(Math.abs(v)*100)}%</span>`;
function voyHTML(r){if(!COAST.has(r.id))return '';const N=G.nations[r.owner],cur=voyOf(r),others=(G.voy||[]).filter(v=>v.nation===r.owner&&v.from!==r.id),row=v=>`${VOY_GOODS[v.k].ic} <b>${esc(R(v.from).displayName)} → ${esc(v.tn)}</b> · 밑천 ${fmt(v.inv)}금 · ${v.eta}달 뒤 돌아옴`;
  const oth=others.length?`<p class="small muted">다른 항구의 배: ${others.map(row).join('<br>')}</p>`:'',ship=r.fship>=G.turn?`<p style="color:#8fd0f0">🌏 바다 건너 상선이 ${r.fship-G.turn+1}달 더 머뭅니다. 먼바다로도 떠날 수 있습니다.</p>`:'';
  if(cur)return `<div class="cmd"><h4>⛵ 항구 무역</h4>${ship}<p>${row(cur)}</p>${oth}</div>`;
  const S=voyPick(r),P=voyPorts(r);if(!P.some(d=>String(d.id)===String(S.to)))S.to=P.length?P[0].id:null;const d=P.find(x=>String(x.id)===String(S.to)),gold=r.gold||0,mx=voyMax(r),m=voyMan(r);if(S.inv>mx)S.inv=mx;const v=d?voyRate(r,d,S.k):0,rk=d?voyRisk(r,d):0;
  const why=N.ap<=0?'이번 달 행동력이 없습니다':!d?'교역할 수 있는 항구가 없습니다':gold<S.inv?'이 고을 창고의 금전이 모자랍니다':'';
  return `<div class="cmd voy"><h4>⛵ 항구 무역<span class="small">행동력 1</span></h4>${ship}<p class="small">밑천을 들여 교역선을 띄웁니다. 물건값은 석 달마다 바뀝니다. 나루에 배가 많으면 풍랑과 해적의 위험이 줄어듭니다. 정치가 높은 인물이나 외국 출신 인물이 이 고을에 있으면 이문이 커집니다.</p>
  <div class="voy-l"><b>어디로</b><div class="voy-to">${P.map(x=>`<button class="${x===d?'on':''}" onclick="voyPick(R(${r.id})).to='${x.id}';renderPlace()"><b>${esc(x.n)}</b><small class="muted">${esc(x.own)} · ${x.eta}달</small>${voyRateTxt(voyRate(r,x,S.k))}</button>`).join('')}</div></div>
  <div class="voy-l"><b>무엇을</b><div class="voy-k">${Object.entries(VOY_GOODS).map(([k,g])=>`<button class="${k===S.k?'on':''}" title="${g.ok(r)?'이 고을에서 나는 물건이라 싸게 싣습니다':''}" onclick="voyPick(R(${r.id})).k='${k}';renderPlace()">${g.ic} ${g.n}${g.ok(r)?' ★':''}</button>`).join('')}</div></div>
  <div class="voy-l"><b>밑천</b><div class="gb-stakes">${VOY_INV.filter(x=>x<=mx).map(x=>`<button class="${x===S.inv?'on':''}" ${gold<x?'disabled':''} onclick="voyPick(R(${r.id})).inv=${x};renderPlace()">${x}</button>`).join('')}</div></div>
  ${d?`<p>예상 이문 <b>${voyRateTxt(v)}</b> (약 ${v>=0?'+':'−'}${fmt(Math.abs(Math.round(S.inv*v)))}금) · 위험 ${Math.round(rk*100)}% · ${d.eta}달 뒤 돌아옴${m?`<br><small class="muted">장사를 맡을 인물: ${esc(m.name)} (정치 ${ST(m,'pol')})${fgnOf(m)?' 🌏':''}</small>`:''}</p>`:''}
  <div class="line"><button class="primary" ${why?'disabled':''} onclick="voyGo(${r.id})">⛵ 배 띄우기</button><span class="small muted">${why||'★ 이 고을에서 나는 물건'}</span></div>${oth}</div>`;}
function voyGo(id){const r=R(id),S=voyPick(r),N=G.nations[G.player];if(!(canManage(id)||canCommand(id))||N.ap<=0)return toast('지금은 배를 띄울 수 없습니다');if(!voySend(r,S.to,S.k,S.inv))return toast('배를 띄우지 못했습니다');N.ap--;const v=voyOf(r);logMsg(`⛵ ${r.displayName}에서 ${v.tn}(으)로 배를 띄웠다. (${VOY_GOODS[v.k].n} · 밑천 ${fmt(v.inv)}금 · ${v.eta}달)`);toast(`⛵ ${v.tn}(으)로 배를 띄웠습니다`);refreshAll();}
PLACE_DESC.port='선박 건조·교역·낚시';
// 배 목록은 처음부터 만들어 둔다 (함께 하기에서 두 사람이 한꺼번에 처음 만들면 한쪽이 덮어쓴다)
{const fix=()=>{if(G)G.voy=G.voy||[];},_n=newGame;newGame=function(){const r=_n.apply(this,arguments);fix();return r;};const _l=loadGame;loadGame=function(){const r=_l.apply(this,arguments);if(r)fix();return r;};if(typeof mpStartAll==='function'){const _s=mpStartAll;mpStartAll=function(){fix();return _s.apply(this,arguments);};}}
