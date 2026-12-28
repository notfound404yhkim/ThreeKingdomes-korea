/* ============================================================================
   화면 손질 모음
   - 인물 고르기: 고를 때 목록이 맨 위로 튀지 않게
   - 인물 정보: 🌑 밀계 패거리 단추 · 💎 지닌 보물 칸
   - 하야: 관청과 내 집에서만 (전략 지도 옆판의 단추는 없앴다)
   - 작은 만남 창: 「지도하기」와 「지도 받기」를 따로
   ============================================================================ */
// ---------- 인물 고르기: 보던 자리 지키기 ----------
{const _rr=rosterRefresh,SEL=['.ro-list','.ro-side','.ro-left','.ro-map','.ro-here-list','.ro-wrap'];rosterRefresh=function(sc){const box=$('roster'),key=sc.id+'|'+UI.opt.nation,keep={},outer=[];
  if(box&&UI._roKey===key){for(const s of SEL){const el=box.querySelector(s);if(el)keep[s]=[el.scrollTop,el.scrollLeft];}for(let e=box;e;e=e.parentElement)if(e.scrollTop)outer.push([e,e.scrollTop]);}
  const h=box?box.offsetHeight:0;if(box&&h&&UI._roKey===key)box.style.minHeight=h+'px';
  const r=_rr.apply(this,arguments);UI._roKey=key;if(box){const put=()=>{for(const s in keep){const el=box.querySelector(s);if(el){el.scrollTop=keep[s][0];el.scrollLeft=keep[s][1];}}for(const [e,t] of outer)e.scrollTop=t;};put();requestAnimationFrame(()=>{put();box.style.minHeight='';});}return r;};}

// ---------- 밀계 패거리 ----------
// 내 패거리는 다 보이고, 남의 패거리는 소문이 퍼졌거나(노출도 50) 아주 가까운 사이(친밀 70)라야 짐작한다
function mgKnown(o){const g=mgOf(o),me=meOf(),my=mgOf(me);if(!g)return null;if(o===me||my&&my.L===g.L)return {g,full:true};if(g.m.heat>=50||bondOf(me,o)>=70)return {g,full:g.m.heat>=75};return null;}
function mgCrewDialog(id){const o=OFF(id);if(!o)return;const k=mgKnown(o),me=meOf();const card=(x,t)=>`<button class="mgc" onclick="officerDetail(${x.id})">${portraitHTML(x,46)}<span><b>${esc(x.name)}</b>${x===me?' <span class="tag gold">나</span>':''}<br><small class="muted">${t} · ${esc(x.nation)} · 무${ST(x,'war')} 지${ST(x,'int')}</small></span></button>`;
  let h;if(!k)h=`<p>${esc(cJo(o.name,'이','가'))} 어느 밀계에 몸담고 있는지 알려진 것이 없습니다.</p><p class="small muted">밀계의 소문이 널리 퍼지거나 아주 가까운 사이(친밀 70)가 되면 알 수 있습니다.</p>`;
  else{const {g,full}=k,S=mgSubs(g.m),show=full?S:S.filter(x=>x===o||x===me);h=`<p><b>「${esc(g.m.nm)}」</b> <small class="muted">${mgHeatWord(g.m.heat)}${full?` · 계원 ${g.m.men}명 · 소굴 ${mgCells(g.m).length}곳`:''}</small></p><div class="mgc-l">${card(g.L,'계주')}${show.map(x=>card(x,'간부')).join('')}</div>${S.length>show.length?`<p class="small muted">그 밖에 이름이 드러나지 않은 간부가 ${S.length-show.length}명 있는 듯합니다.</p>`:''}${full&&!S.length?'<p class="small muted">아직 간부가 없습니다.</p>':''}`;}
  modal(`<div class="modal-head"><h2>🌑 ${esc(o.name)}의 밀계 패거리</h2><button onclick="officerDetail(${id})">돌아가기</button></div>${h}`);}

// ---------- 인물 정보: 지닌 보물 ----------
// 다른 파일이 더하는 물건(탕약·마지·밀서)은 DET_BAG 에 [(인물)=>HTML] 로 넣는다
const DET_BAG=[];
function detGemHTML(o){const L=itemsOf(o),mine=o.id===G.me,bag=DET_BAG.map(f=>{try{return f(o,mine)||'';}catch(e){console.error(e);return '';}}).join('');
  return `<div class="cmd det-gem" style="margin-top:10px"><h4>💎 지닌 보물 <span class="small muted">${L.length} / ${ITEM_HOLD}</span></h4>${L.length?`<div class="dg-l">${L.map(id=>itemCard(id,ITEMS[id]?`<div class="small muted">${esc(ITEMS[id].desc)}</div>`:'')).join('')}</div>`:'<p class="small muted">지닌 보물이 없습니다.</p>'}${bag}</div>`;}
{const _od=officerDetail;officerDetail=function(id){const r=_od.apply(this,arguments),o=OFF(id),box=$('modal-box');if(!o||!box||!box.querySelector('.det'))return r;
  const cols=box.querySelector('.det-cols');if(cols&&!box.querySelector('.det-gem'))cols.insertAdjacentHTML('afterend',detGemHTML(o));
  const its=box.querySelector('.det-items');if(its)its.onclick=()=>{const g=box.querySelector('.det-gem');if(g)g.scrollIntoView({block:'center',behavior:'smooth'});};
  const bt=box.querySelector('.modal-btns');if(bt&&!bt.querySelector('.mg-crew')){const b=document.createElement('button');b.className='mg-crew';b.innerHTML='🌑 밀계 패거리';b.onclick=()=>mgCrewDialog(id);const rel=[...bt.children].find(x=>/관계도/.test(x.textContent));rel?rel.after(b):bt.prepend(b);}return r;};}

// ---------- 하야: 관청 · 내 집 ----------
function leaveCardHTML(r){const me=meOf();if(!me||isWander()||me.status!=='active'||r&&me.location!==r.id)return '';const k=isKing();
  return `<div class="cmd leave"><h4>🚶 ${k?'퇴위':'하야'}</h4><p class="small">${k?'왕위를 넘기고 자리에서 물러납니다. 나라에 남거나, 모든 것을 내려놓고 떠날 수 있습니다.':`${esc(G.player)}의 신하를 그만두고 나라를 떠나 방랑길에 오릅니다. 가까운 이들이 따라나서기도 합니다.`}</p><button onclick="cmdPopClose();abdicateDialog()">🚶 ${k?'퇴위':'하야'}…</button></div>`;}

// ---------- 작은 만남 창: 지도하기 / 지도 받기 ----------
function coachWhy(me,o,ask){const b=bondOf(me,o);if(coachKs(me,o,ask).length)return '';if(b<TEACH_CLOSE)return `친밀 ${TEACH_CLOSE}부터 (지금 ${b})`;return ask?'이 사람에게 배울 만한 능력이 없음':'이 사람에게 가르칠 만한 능력이 없음';}
{const _qm=quickMeet;quickMeet=function(id){_qm.apply(this,arguments);const box=$('quick-meet'),o=OFF(id),me=meOf(),talk=box&&box.querySelector('[data-q="talk"]');if(!talk||!o||!me)return;const old=box.querySelector('[data-cq]');if(old){const s=old.closest('.qm-sub');(s||old).remove();}
  const again=()=>quickMeet(id,{clientX:parseFloat(box.style.left)+box.offsetWidth+6,clientY:parseFloat(box.style.top)+20,stopPropagation(){}}),open=UI.qmCoach===id?UI.qmCoachK||'give':null;
  const part=(k,t)=>{const ask=k==='ask',L=coachKs(me,o,ask),why=coachWhy(me,o,ask);return open===k&&!why?`<div class="qm-sub"><button data-cq="${k}">◀ ${t} 닫기</button><div class="small muted qm-note">행동력 1 · 퍼센트는 받아들일 가능성 (거절당할 수도 있음)</div>${L.map(x=>coachBtn(me,o,x,ask)).join('')}</div>`:`<button data-cq="${k}" ${why?`disabled title="${why}"`:''}>${ask?'🙇':'📖'} ${t}${why?` <span class="small muted">${why}</span>`:'… <span class="small muted">행동력 1</span>'}</button>`;};
  talk.insertAdjacentHTML('afterend',part('give','지도하기')+part('ask','지도 받기'));
  box.querySelectorAll('[data-cq]').forEach(b=>b.onclick=e=>{e.stopPropagation();const k=b.dataset.cq;if(open===k)UI.qmCoach=null;else{UI.qmCoach=id;UI.qmCoachK=k;}UI.qmGift=null;again();});
  box.querySelectorAll('[data-coach]').forEach(b=>b.onclick=e=>{e.stopPropagation();coachRun(id,b.dataset.coach,again);});
  box.style.top=Math.max(8,Math.min(parseFloat(box.style.top)||0,innerHeight-box.offsetHeight-8))+'px';};}

/* 「이(가)」처럼 둘 다 적힌 조사를 앞 글자에 맞춰 하나로 고친다 */
const josaAuto=s=>typeof s!=='string'||!s.includes('(')?s:s.replace(/([가-힣])((?:<\/[a-z]+>|[」』”"])*)(이\(가\)|을\(를\)|은\(는\)|과\(와\)|와\(과\)|\(으\)로)/g,(m,c,t,j)=>{const f=(c.charCodeAt(0)-44032)%28;return c+t+(j[0]==='이'?(f?'이':'가'):j[0]==='을'?(f?'을':'를'):j[0]==='은'?(f?'은':'는'):j==='(으)로'?(f&&f!==8?'으로':'로'):(f?'과':'와'));});
{const _l=logMsg;logMsg=function(s,...a){return _l.call(this,josaAuto(s),...a);};const _t=toast;toast=function(s,...a){return _t.call(this,josaAuto(s),...a);};const _m=modal;modal=function(h,...a){return _m.call(this,josaAuto(h),...a);};}
