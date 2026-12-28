/* ============================================================================
   들은 소문: 주막·술자리·마을 사람·보고로 들은 소문을 모아 두고 다시 본다
   - G.hrd [{t 들은 달(turn), y, m, src 들은 곳(inn·cup·folk·news), c 갈래(big·tal·love·etc), i 그림, s 소문, at 들은 고을, to 소문 속 고을, pin}]  사람마다 따로 (나눠 보지 않음)
   - 같은 소문은 한 번만 적는다. 150개를 넘으면 오래된 것부터 버리되, 표시해 둔 것(pin)은 남긴다
   - 보는 곳: 위쪽 「임무」 창과 주막의 「떠도는 소문」 칸
   ============================================================================ */
const HRD={max:150,src:{inn:'주막',cup:'주막 술자리',folk:'마을 사람',news:'들어온 소식'},cat:{big:'천하의 큰일',tal:'인재',love:'미인',etc:'그 밖'}};
const HRD_FOLK=/소문|숨어 지낸|봤다는 말이|눈여겨보시오|범상치 않은|있는 것 같더라고요/,HRD_NEWS=/소문(이|을|의| 속)/;
const heardCat=s=>/재야|인재|머문다|젊은이|선비|무사|눈여겨|범상치|낯선 사람이 내렸|사람이 있는|있는 것 같더라고요/.test(s)?'tal':/^🌸|미인/u.test(s)?'love':'etc';
// 소문에 나오는 고을 (이름이 긴 것부터)
function heardTo(s,at){let b=null;for(const r of G.regions)if(r.id!==at&&s.includes(r.displayName)&&(!b||r.displayName.length>b.displayName.length))b=r;if(b)return b.id;const a=at&&R(at);return a&&s.includes(a.displayName)?at:null;}
function heardList(){if(!G.hrd){G.hrd=[];/* 예전 저장: 남아 있는 보고에서 소문을 옮겨 적는다 */for(const l of (G.log||[]).slice().reverse())if(HRD_NEWS.test(l.s)){const [y,m]=String(l.t).split('.').map(Number);heardPut({src:'news',s:l.s,y,m,t:G.turn-((G.year-y)*12+G.month-m)});}}return G.hrd;}
function heardPut(x){const s=String(x.s||'').trim();if(!s)return;const L=G.hrd;if(x.k&&L.some(q=>q.k===x.k&&G.turn-q.t<12))return;const key=s.replace(/^\P{L}+/u,'');if(L.some(q=>q.s.replace(/^\P{L}+/u,'')===key&&(q.ev!=null||x.ev!=null?q.ev===x.ev:Math.abs(q.t-(x.t!=null?x.t:G.turn))<12)))return;
  const e={t:x.t!=null?x.t:G.turn,y:x.y!=null?x.y:G.year,m:x.m!=null?x.m:G.month,src:x.src,c:x.c||heardCat(s),s};if(x.i)e.i=x.i;if(x.ev!=null)e.ev=x.ev;if(x.k)e.k=x.k;if(x.at)e.at=x.at;const to=x.to||heardTo(s,x.at);if(to)e.to=to;
  L.push(e);while(L.length>HRD.max){const i=L.findIndex(q=>!q.pin);L.splice(i<0?0:i,1);}}
function heardAdd(x){try{if(!G||!G.regions||!meOf())return;heardList();heardPut(x);}catch(e){console.error(e);}}

/* ---------- 듣는 자리마다 적기 ---------- */
const heardRum=(L,at)=>{for(const x of L.slice().reverse())heardAdd({src:'inn',c:'big',i:RUM.ic[x.k],s:x.s,ev:x.t,at,to:x.rid});};
{const _rh=rumHTML;rumHTML=function(r){const h=_rh.apply(this,arguments),me=meOf();try{if(me&&huntHere(r.id)){heardRum(rumHere(r).slice(0,me.rumB===G.turn?10:3),r.id);for(const p of G.ronin.filter(p=>p.location===r.id))heardAdd({src:'inn',c:'tal',at:r.id,k:'p:'+p.name,s:`${cJo(p.name,'이','가')} 이 근처에 머문다고 한다. (${p.role})`});}}catch(e){console.error(e);}
  return h.replace(/(<div class="cmd rum"><h4>👂 떠도는 소문[\s\S]*?<\/h4>)/,`$1<button class="small hrd-open" onclick="heardDialog()">📖 들은 소문 모아 보기 <b>${me?heardList().length:0}</b></button>`);};}
{const _rd=rumDrink;rumDrink=function(rid){const a=meOf()&&meOf().bqo,r=_rd.apply(this,arguments),me=meOf(),b=me&&me.bqo;if(b&&b!==a&&b.q)heardAdd({src:'cup',c:'love',i:'🌸',at:rid,to:b.q.cand[0],s:`${b.q.cand.map(x=>R(x).displayName).join(' · ')} 어딘가에 ${cJo(b.q.nm,'이라는','라는')} 사람이 있는데, ${b.q.say}더군.`});return r;};}
// 같은 인재 이야기는 말이 조금 달라도 한 번만 (이름이 나오면 이름으로, 아니면 됨됨이와 고을로)
function heardKey(s,at){const p=(G.ronin||[]).find(p=>s.includes(p.name));if(p)return 'p:'+p.name;const w=/힘이 장사|모르는 게 없|사람을 잘 이끄|셈이 밝|누구나 따르/.exec(s);return w?w[0]+'@'+(heardTo(s,at)||at):null;}
{const _tt=townTalk;townTalk=function(a){const r=_tt.apply(this,arguments);try{const S=CV.say;if(S&&a&&String(a.key).startsWith('civ')&&HRD_FOLK.test(S.text))heardAdd({src:'folk',c:/소문이 있어요/.test(S.text)?'etc':'tal',s:S.text,at:CV.rid,k:heardKey(S.text,CV.rid)});}catch(e){console.error(e);}return r;};}
{const _lm=logMsg;logMsg=function(s){const r=_lm.apply(this,arguments);if(typeof s==='string'&&HRD_NEWS.test(s))heardAdd({src:'news',s});return r;};}

/* ---------- 보기 ---------- */
const heardAgo=t=>{const n=G.turn-t;return n<=0?'이달':n<12?n+'달 전':Math.floor(n/12)+'년 전';};
function heardDialog(){if(!G)return;const U=UI.hrd=UI.hrd||{c:'all',q:''},A=heardList(),n=c=>A.filter(x=>c==='all'||(c==='pin'?x.pin:x.c===c)).length;
  modal(`<div class="modal-head"><h2>📖 들은 소문</h2><button onclick="closeModal()">닫기</button></div>
    <p class="small muted">주막·술자리·마을 사람·보고에서 들은 소문을 들은 때와 함께 적어 둡니다. 소문은 들은 때의 이야기라 지금은 달라졌을 수 있습니다. 오래된 것은 차례로 지워지니, 남길 것은 ☆를 누르세요.</p>
    <div class="hrd-top"><div class="hrd-tabs">${[['all','모두'],['big',HRD.cat.big],['tal',HRD.cat.tal],['love',HRD.cat.love],['etc',HRD.cat.etc],['pin','★ 표시한 것']].map(([k,t])=>`<button class="small" data-hc="${k}">${t} <em>${n(k)}</em></button>`).join('')}</div><input id="hrd-q" type="search" placeholder="사람·고을 이름으로 찾기" value="${esc(U.q)}"></div><div id="hrd-l" class="hrd-l"></div>`,box=>{
    const l=box.querySelector('#hrd-l'),I=box.querySelector('#hrd-q'),draw=()=>{const q=U.q.trim(),V=A.filter(x=>(U.c==='all'||(U.c==='pin'?x.pin:x.c===U.c))&&(!q||x.s.includes(q)||x.at&&R(x.at).displayName.includes(q))).sort((a,b)=>b.t-a.t||A.indexOf(b)-A.indexOf(a));box.querySelectorAll('[data-hc]').forEach(b=>b.classList.toggle('on',b.dataset.hc===U.c));let last='';
      l.innerHTML=V.map(x=>{const d=yrT(x.y)+'년 '+x.m+'월',h=d!==last?`<h4 class="hrd-d">${d} <small class="muted">${heardAgo(x.t)}</small></h4>`:'';last=d;const i=x.i||({tal:'🧑',love:'🌸',big:'🌏'})[x.c]||'👂',s=x.i||!/^\P{L}+/u.test(x.s)?x.s:x.s.replace(/^[^\p{L}“「]+/u,'');
        return h+`<div class="hrd-r${x.pin?' pin':''}"><span class="hrd-i">${i}</span><div class="hrd-s">${/[“"]/.test(s)||x.src==='news'?esc(s):`“${esc(s)}”`}<div class="small muted">${x.at?`${esc(R(x.at).displayName)} ${HRD.src[x.src]}에게서`.replace('주막에게서','주막에서').replace('술자리에게서','술자리에서'):HRD.src[x.src]}</div></div><div class="hrd-b">${x.to&&R(x.to)?`<button class="small" data-hm="${x.to}">🗺 ${esc(R(x.to).displayName)}</button>`:''}<button class="small hrd-p" data-hp="${A.indexOf(x)}" title="${x.pin?'표시를 뗍니다':'표시해 두면 오래되어도 지워지지 않습니다'}">${x.pin?'★':'☆'}</button></div></div>`;}).join('')||`<p class="muted">${A.length?'여기에 드는 소문이 없습니다.':'아직 들은 소문이 없습니다. 주막에 들르거나 마을 사람에게 말을 걸어 보세요.'}</p>`;
      l.querySelectorAll('[data-hm]').forEach(b=>b.onclick=()=>jbMap(+b.dataset.hm));l.querySelectorAll('[data-hp]').forEach(b=>b.onclick=()=>{const x=A[+b.dataset.hp];if(!x)return;if(x.pin)delete x.pin;else x.pin=1;const c=box.querySelector('[data-hc="pin"] em');if(c)c.textContent=n('pin');draw();});};
    box.querySelectorAll('[data-hc]').forEach(b=>b.onclick=()=>{U.c=b.dataset.hc;draw();});I.oninput=()=>{U.q=I.value;draw();};for(const ev of ['keydown','keyup'])I.addEventListener(ev,e=>{if(e.key!=='Escape')e.stopPropagation();});draw();});}
{const _jd=jobsDialog;jobsDialog=function(){const me=meOf(),loc=me&&me.location&&!me.travel&&!me.marching&&R(me.location);if(loc)try{heardRum(rumHere(loc).slice(0,6),loc.id);}catch(e){console.error(e);}const r=_jd.apply(this,arguments),h=[...document.querySelectorAll('#modal-box h4.jb-h')].find(x=>x.textContent.includes('들려오는 소문'));
  if(h)h.insertAdjacentHTML('beforeend',` <button class="small hrd-open" onclick="heardDialog()">📖 들은 소문 모아 보기 <b>${heardList().length}</b></button>`);return r;};}
for(const b of document.querySelectorAll('.btn-jobs'))b.onclick=()=>jobsDialog();
