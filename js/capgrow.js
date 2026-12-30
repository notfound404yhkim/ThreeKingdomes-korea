/* ============================================================================
   도읍의 기틀 — 기틀을 하나 골라 다섯 단계까지 다진다
   - 기틀 여섯: 저자(장사) · 뱃길(먼 나라 장사) · 상무(군사) · 권농(농사) · 장인(손재주) · 학당(배움)
   - 한 단계 올릴 때마다 도읍 창고의 금전과 여러 달이 든다. 왕이 도읍에 머물면 한 달에 한 달 몫, 비우면 반 달 몫만 나아간다. 땅의 특색이 맞으면 네 배에 세 배만큼만 든다
   - 이로움은 그 고을이 도읍인 동안만 있다. 도읍을 옮기면 새 도읍에서 새로 시작하고, 돌아오면 전에 키운 만큼 다시 살아난다
   고을 상태 r.cf = {k 기틀, lv 단계, go:{p 나아간 달, m 드는 달}|null}
   ============================================================================ */
const CF={
 market:{n:'저자의 도읍',s:'저자',w:'장사',pic:'market',fit:['market'],d:'큰길 저자에 가게를 늘려 온 나라 물건이 모이게 한다',fx:L=>[`도읍 세금 +${6*L}%`,`도읍 상업이 달마다 +${(.2*L).toFixed(1)}`]},
 trade:{n:'뱃길의 도읍',s:'뱃길',w:'먼 나라 장사',pic:'port',fit:['port'],d:'나루와 고갯길을 닦고 먼 나라 장사꾼이 묵을 객관을 연다',fx:L=>[`온 나라 세금 +${L}%`,`교역에서 우리 물건값을 ${3*L}% 더 쳐 줌`,`사신의 말이 더 잘 먹힘 (+${L}%)`]},
 war:{n:'상무의 도읍',s:'상무',w:'군사',pic:'fort',fit:['fort','horse','iron'],d:'연무장과 무기고를 두어 활쏘기와 말타기를 높이 친다',fx:L=>[`도읍 방어도 +${2*L}`,`도읍 군사의 훈련이 달마다 +${(.6*L).toFixed(1)} (80까지)`,`도읍에서 병사를 모을 때 든 금전의 ${5*L}%가 돌아옴`]},
 farm:{n:'권농의 도읍',s:'권농',w:'농사',pic:'farm',fit:['farm'],d:'둑과 보를 쌓고 왕이 몸소 밭을 갈아 농사를 권한다',fx:L=>[`도읍 가을 수확 +${8*L}%`,`온 나라 가을 수확 +${L}%`,`도읍 농업이 달마다 +${(.2*L).toFixed(1)}`]},
 craft:{n:'장인의 도읍',s:'장인',w:'손재주',pic:'craft',fit:['craft','iron'],d:'솜씨 좋은 장인을 모아 공방 거리를 만든다',fx:L=>[`도읍 세금 +${2*L}%`,`달마다 비단 ${L}필이 남음`,`도읍 대장간에서 만드는 무기의 솜씨 +${2*L}`]},
 study:{n:'학당의 도읍',s:'학당',w:'배움',pic:'study',fit:[],d:'학당을 세워 글과 법도를 가르친다',fx:L=>[`도읍 민심이 ${L}만큼 더 높이 오름`,`도읍 치안이 달마다 +${(.3*L).toFixed(1)}`,`도읍에 있는 신하의 지략·정치가 조금씩 자람`]}};
const CF_G=[300,600,1000,1500,2200],CF_M=[2,3,4,6,8];
const cfPic=k=>k==='study'?ASSET+'20_UI아이콘/09_토목_학당/13_학당.webp':specPic(CF[k].pic),cfIc=k=>`<img class="sp-i" src="${encodeURI(cfPic(k))}" alt="">`;
const cfOf=r=>{const N=r&&G.nations[r.owner];return N&&N.capital===r.id&&!N.wander&&r.cf&&CF[r.cf.k]?r.cf:null;};// 지금 도읍이고 기틀이 있을 때만
const cfLv=(r,k)=>{const c=cfOf(r);return c&&c.k===k?c.lv:0;};
const cfNat=(n,k)=>{const N=G.nations[n],r=N&&N.capital&&R(N.capital);return r&&r.owner===n?cfLv(r,k):0;};
const cfFit=(r,k)=>CF[k].fit.some(x=>specHas(r,x));
const cfNeed=(r,k,lv)=>{const f=cfFit(r,k)?.75:1;return {g:Math.round(CF_G[lv]*f/10)*10,m:Math.max(1,Math.round(CF_M[lv]*f))};};
const cfLeft=(r,c)=>c&&c.go?Math.max(1,Math.ceil((c.go.m-c.go.p)/(capSeat(r)?1:.5))):0;
// 기틀을 정하거나 한 단계 더 키우기 시작한다
function cfStart(n,k){const r=capOf(n),no=m=>({ok:false,msg:m});if(!r||!CF[k])return no('도읍이 없습니다');const c=r.cf;if(c&&c.go)return no('이미 도읍의 기틀을 닦는 공사를 하고 있습니다');const same=c&&c.k===k,lv=same?c.lv:0;if(lv>=5)return no('더 다질 것이 없습니다');const q=cfNeed(r,k,lv);if((r.gold||0)<q.g)return no('도읍 창고에 금전이 모자랍니다');
  r.gold-=q.g;r.cf={k,lv,go:{p:0,m:q.m}};return {ok:true,msg:`🏯 ${r.displayName}을(를) 「${CF[k].n}」으로 다지기 시작했다 — ${lv+1}단계, 금전 ${fmt(q.g)}.`};}
// ---------- 달마다 (세계 몫) ----------
function cfMonthly(){for(const n of NATION_IDS){if(!realNation(n))continue;const r=capOf(n);if(!r)continue;let c=cfOf(r);const k=kingOf(n);
  if(!(k&&isMeAny(k.id))&&!(c&&c.go)&&G.turn>=3&&Math.random()<.1){const q0=c?c.k:null,L=Object.keys(CF),pk=q0||pick(L.filter(x=>cfFit(r,x)).length?L.filter(x=>cfFit(r,x)):L),lv=c&&c.k===pk?c.lv:0;if(lv<4&&(r.gold||0)>cfNeed(r,pk,lv).g*1.4){const x=cfStart(n,pk);if(x.ok&&isHuman(n))logTo(n,josaAuto(x.msg),'event');c=cfOf(r);}}
  if(!c)continue;const L=c.lv;if(L){if(c.k==='market')r.comm=Math.min(commCap(r),r.comm+.2*L);if(c.k==='farm')r.agri=Math.min(agriCap(r),r.agri+.2*L);if(c.k==='war'&&r.train<80)r.train=Math.min(80,r.train+.6*L);if(c.k==='craft')G.nations[n].silk=(G.nations[n].silk||0)+L;if(c.k==='study'){r.order=Math.min(100,r.order+.3*L);for(const o of officersOf(n))if(o.location===r.id&&!o.travel&&!o.marching){gainExp(o,.15*L,'int');gainExp(o,.15*L,'pol');}}}
  if(c.go){c.go.p+=capSeat(r)?1:.5;if(c.go.p>=c.go.m){c.lv++;c.go=null;const m=josaAuto(`🏯 ${r.displayName}이(가) 「${CF[c.k].n}」 ${c.lv}단계가 되었다! ${CF[c.k].fx(c.lv).join(' · ')}.`);logTo(n,m,'big');if(typeof MV!=='undefined')MV.overlayKey='';}}}}
MONTH_TAIL.push(()=>wstep(cfMonthly));
// ---------- 이로움 ----------
{const _i=regionIncome;regionIncome=function(r){const a=cfLv(r,'market'),b=cfLv(r,'craft'),t=r?cfNat(r.owner,'trade'):0;return _i.apply(this,arguments)*(1+.06*a+.02*b)*(1+.01*t);};
 const _h=regionHarvest;regionHarvest=function(r){return _h.apply(this,arguments)*(1+.08*cfLv(r,'farm'))*(1+.01*(r?cfNat(r.owner,'farm'):0));};
 const _l=loyTarget;loyTarget=function(r){return _l.apply(this,arguments)+cfLv(r,'study');};
 const _d=defenseOf;defenseOf=function(r){return Math.min(100,_d.apply(this,arguments)+2*cfLv(r,'war'));};
 const _c=_recruit;_recruit=function(n,rid,offId,type,amount){const res=_c.apply(this,arguments),r=R(rid),L=cfLv(r,'war');if(L&&res&&res.ok&&UT[type]){const b=Math.round(UT[type].cost*Math.floor(amount/10)*10/100*.05*L);if(b>0){r.gold=(r.gold||0)+b;res.msg+=` · 상무의 도읍이라 금전 ${fmt(b)}을 아꼈다`;}}return res;};}
// ---------- 보기 · 고르기 ----------
const cfTag=r=>{const c=cfOf(r);return c?`<span class="sp-tag cf-tag" style="--c:#8a5a12" title="${esc(CF[c.k].d)}${c.lv?` — ${esc(CF[c.k].fx(c.lv).join(' · '))}`:''}">${cfIc(c.k)}${CF[c.k].n} ${c.lv?c.lv+'단계':'닦는 중'}</span>`:'';};
const cfPips=lv=>`<span class="cf-pips">${[1,2,3,4,5].map(i=>`<i class="${i<=lv?'on':''}"></i>`).join('')}</span>`;
function cfDialog(sel){const n=G.player,r=capOf(n),me=meOf(),K=!!(me&&me.king&&!isWander());if(!r)return toast('도읍이 없습니다');const c=cfOf(r),U=UI.cf=sel&&CF[sel]?sel:CF[UI.cf]?UI.cf:c?c.k:Object.keys(CF).find(k=>cfFit(r,k))||'market',X=CF[U],same=c&&c.k===U,lv=same?c.lv:0,q=lv<5?cfNeed(r,U,lv):null,gold=Math.floor(r.gold||0),go=c&&c.go,left=cfLeft(r,c);
  const why=!K?'도읍의 기틀은 왕이 정합니다':go?`${CF[c.k].n} ${c.lv+1}단계 공사가 ${left}달 남았습니다`:lv>=5?'끝까지 다졌습니다':gold<q.g?'도읍 창고에 금전이 모자랍니다':'';
  modal(`<div class="det cf-w"><div class="modal-head"><h2>🏯 도읍의 기틀 — ${esc(r.displayName)}</h2><button onclick="closeModal()">닫기</button></div>
    <p class="small muted">기틀을 하나 골라 다섯 단계까지 다집니다. 도읍을 옮기면 새 도읍에서 새로 시작합니다.</p>
    ${c?`<div class="cf-now">${cfIc(c.k)}<span><b>${CF[c.k].n}</b> ${cfPips(c.lv)} <small>${c.lv?esc(CF[c.k].fx(c.lv).join(' · ')):'아직 이로움이 없습니다'}</small>${go?`<small class="cf-go">🔨 ${c.lv+1}단계 공사 중 — ${left}달 남음${capSeat(r)?'':' (왕이 도읍을 비워 더딤)'}</small>`:''}</span></div>`:''}
    <div class="cf-g">${Object.entries(CF).map(([k,x])=>`<button class="${k===U?'on':''}" data-k="${k}"><img src="${encodeURI(cfPic(k))}" alt=""><b>${x.n}</b><small>${x.w}</small>${cfFit(r,k)?'<em>땅이 알맞음</em>':''}${c&&c.k===k?cfPips(c.lv):''}</button>`).join('')}</div>
    <div class="cf-d"><h4>${X.n} <span class="small muted">${X.d}</span></h4><table class="cf-t">${[1,2,3,4,5].map(i=>`<tr class="${i===lv?'now':i===lv+1?'nx':''}"><th>${i}단계</th><td>${X.fx(i).join(' · ')}</td></tr>`).join('')}</table>
    ${q?`<p class="small">${lv+1}단계까지 금전 <b class="${gold<q.g?'red':''}">${fmt(q.g)}</b> (도읍 창고 ${fmt(gold)}) · <b>${q.m}달</b>${cfFit(r,U)?' · 땅이 알맞아 덜 듭니다':''}${capSeat(r)?'':' · 왕이 도읍을 비우면 두 배로 걸립니다'}</p>`:''}${c&&!same&&!go&&c.lv?`<p class="small lack-note">기틀을 바꾸면 지금까지 다진 「${CF[c.k].n}」 ${c.lv}단계는 사라집니다.</p>`:''}</div>
    <div class="modal-btns">${why?`<span class="small muted" style="margin-right:auto;align-self:center">${esc(why)}</span>`:''}<button class="primary" data-go ${why?'disabled':''}>${same&&lv?`한 단계 더 다진다`:'이 기틀로 정한다'} (행동력 1)</button></div></div>`,box=>{box.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>cfDialog(b.dataset.k));const g=box.querySelector('[data-go]');g.onclick=async()=>{const N=G.nations[n];if(usesAP(n)&&N.ap<1)return toast('행동력이 없습니다');if(c&&!same&&c.lv&&!await sureAsk('🏯 도읍의 기틀을 바꾼다',`「${CF[c.k].n}」 ${c.lv}단계가 사라지고 「${X.n}」으로 처음부터 다시 다집니다.`,'바꾼다'))return cfDialog(U);const x=cfStart(n,U);if(x.ok&&usesAP(n))N.ap--;const m=josaAuto(x.msg);toast(m,4000);if(x.ok){logMsg(m,'big');if(typeof actSfx==='function')actSfx('deal');}refreshAll();cfDialog(U);};});}
