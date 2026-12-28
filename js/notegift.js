/* ============================================================================
   적은 기록 선물하기: 마지에 적은 글·전쟁 기록을 다른 이에게 준다
   - 주는 곳: 글을 펼친 창 · 사람 메뉴의 「선물하기·하사」 · 인물 정보의 지닌 보물 · 왕의 「상 내리기」 · 다른 나라 사람에게 보내는 밀서
   - 받은 이는 그 글을 간직한다: o.notes 에 {…, by 적은 이, byId, gv 준 이, gvId, gt 받은 달}
   - 한 사람에게 한 달에 한 점 (o.pgT). 같은 이에게 거듭 주면 효과가 줄어든다
   ============================================================================ */
const pgNick=o=>[...new Set([o.name.replace(/\(.*?\)/g,''),...(o.name.match(/\((.*?)\)/g)||[]).map(x=>x.slice(1,-1))])].filter(x=>x.length>=2);
const pgCan=o=>notesOf(o).filter(n=>n.k==='memo'||n.k==='war');
const pgKept=(o,me)=>notesOf(o).filter(n=>n.gvId===me.id);
const pgBoon=(me,o)=>!!(me&&o&&me.king&&o.nation===me.nation);// 왕이 신하에게 내리는 하사
const pgDate=n=>`${n.y<=0?'기원전 '+(1-n.y):n.y}년 ${n.m}월`;
const pgNamed=(o,n)=>pgNick(o).some(x=>(n.ti+' '+n.tx).includes(x));
// far: 만나지 않고 건네는 길 (왕의 하사 · 밀서)
function pgWhy(me,o,far){if(!me||!o||o===me)return '줄 수 없습니다';if(me.status!=='active')return '지금은 할 수 없습니다';if(far){if(o.status!=='active')return `${cJo(o.name,'은','는')} 지금 자리에 없습니다`;}else{const e=meetCheck(me,o);if(e)return e;}
  if(o.pgT===G.turn)return '이달에는 이미 주었습니다';if(isMeAny(o.id)&&notesOf(o).length>=NOTE_MAX)return `${cJo(o.name,'은','는')} 문서를 더 지닐 수 없습니다`;return '';}
const pgDup=(o,n)=>notesOf(o).some(x=>x.ti===n.ti&&x.tx===n.tx);
// 친밀이 오르는 만큼: 정성껏 적을수록, 받는 이의 이름이나 그 나라의 싸움이 적혀 있을수록 크다
function pgGain(me,o,n){const len=n.tx.replace(/\s/g,'').length;let g=n.k==='war'?8:4+Math.min(4,len/40);if(pgNamed(o,n))g+=4;if(n.k==='war'&&n.tx.includes(o.nation))g+=2;if(o.role==='책사')g*=1.25;if(n.byId!=null&&n.byId!==me.id)g*=.6;return Math.max(1,Math.round(g*Math.max(.4,Math.pow(.8,pgKept(o,me).length))));}
const pgSay=(o,n)=>{if(pgNamed(o,n))return pick(['“여기 내 이름이 적혀 있구려. 대대로 물려주겠소.”','“나를 이렇게 적어 주시다니… 잊지 않겠소.”']);if(n.k==='war')return pick(['“그날의 함성이 들리는 듯하오.”','“이 싸움을 기억하는 이가 있어 다행이오.”']);
  return ({ambit:'“글로 남는 것이 오래가는 법이지요.”',bold:'“글은 서툴지만, 이건 두고두고 읽겠소!”',sly:'“행간에 담긴 뜻까지 잘 읽겠소.”',just:'“바른 마음이 담긴 글이오.”',cool:'“찬찬히 읽고 새기겠소.”',loyal:'“가슴에 품고 다니겠습니다.”',warm:'“글씨에서 온기가 느껴지는구려.”'})[personaOf(o)]||'“소중히 간직하겠소.”';};
// 실제로 준다. copy: 마지 한 장을 더 써서 한 벌 베껴 둔다
function pgGive(oid,nid,copy,far){const me=meOf(),o=OFF(oid),n=notesOf(me).find(x=>x.id===nid);if(!n||n.k!=='memo'&&n.k!=='war')return {ok:false,msg:'줄 기록이 없습니다'};far=far||pgBoon(me,o);const e=pgWhy(me,o,far);if(e)return {ok:false,msg:e};if(pgDup(o,n))return {ok:false,msg:'똑같은 기록을 이미 지니고 있습니다'};if(copy&&!bagN(me,'paper'))return {ok:false,msg:'베껴 둘 마지가 없습니다'};
  const g=pgGain(me,o,n),b0=bondOf(me,o),l0=o.loyalty,boon=pgBoon(me,o),{id,...x}=n;noteAdd(o,{...x,by:n.by||me.name,byId:n.byId!=null?n.byId:me.id,gv:me.name,gvId:me.id,gt:G.turn});o.pgT=G.turn;
  if(copy)me.bag={...me.bag,paper:bagN(me,'paper')-1};else noteDel(me,nid);
  addBond(me,o,g);if(o.nation===me.nation&&!o.king&&!isMeAny(o.id))o.loyalty=Math.min(100,o.loyalty+g*(boon?.5:.25));if(feudOf(me,o)>0)addFeud(me,o,-Math.round(g/2));
  const d=bondOf(me,o)-b0,ld=Math.round(((o.loyalty||0)-(l0||0))*10)/10,msg=`📃 ${o.name}에게 ${n.k==='war'?'전쟁 기록':'기록'} ${qJo(n.ti,'을','를')} ${boon?'내렸다':far?'함께 보냈다':'건넸다'}. ${pgSay(o,n)} 친밀 +${d} (${bondOf(me,o)})${ld>0?` · 충성 +${ld}`:''}`;
  if(typeof mpFoeMe==='function'){const i=mpFoeMe(oid);if(i>=0)mpNote(i,`📃 ${me.name} 님이 손수 적은 기록 ${qJo(n.ti,'을','를')} ${boon?'내렸습니다':'주었습니다'}. 내 인물 정보의 「지닌 보물」에서 읽을 수 있습니다. (친밀 ${bondOf(me,o)})`,true);}
  return {ok:true,msg};}
function pgDone(res,back){toast(res.msg,5000);resSfx(res,'gift');if(res.ok)logMsg(res.msg,'event');refreshAll();back&&back();}

/* ---------- 고르기 ---------- */
const pgHead=(t,b)=>`<div class="modal-head"><h2>${t}</h2><button data-back>${b||'돌아가기'}</button></div>`;
// 사람을 먼저 고른 때: 어느 글을 줄까
function pgPickNote(oid,back,far){const me=meOf(),o=OFF(oid);if(!me||!o)return;const L=pgCan(me),boon=pgBoon(me,o),e=pgWhy(me,o,far||boon),pp=bagN(me,'paper'),go=back||closeModal;
  modal(`${pgHead(`📃 ${esc(o.name)}에게 줄 기록`)}<p class="small muted">손수 적은 글을 ${boon?'하사합니다. 멀리 있어도 사람을 시켜 보냅니다':far?'밀서와 함께 보냅니다':'건넵니다'}. 정성껏 길게 적을수록, 받는 이의 이름이나 그 나라의 싸움이 적혀 있을수록 기뻐합니다. 한 사람에게 한 달에 한 점.</p>${e?`<p class="lack-note">${esc(e)}</p>`:''}${L.length?`<div class="nt-l">${L.map(n=>{const dup=pgDup(o,n);return `<button data-n="${n.id}" ${e||dup?'disabled':''}>${NOTE_K[n.k][0]} <b>${esc(n.ti)}</b><small>${NOTE_K[n.k][1]} · ${pgDate(n)}<br>${dup?'이미 똑같은 기록을 지녔습니다':`친밀 약 +${pgGain(me,o,n)}${pgNamed(o,n)?' · 이 사람의 이름이 적힘':''}`}</small></button>`;}).join('')}</div>`:`<p class="muted">적어 둔 기록이 없습니다. ${pp?'가진 마지에 먼저 글을 적으세요.':'시장 「장터 물품」에서 마지를 사서 글을 적으세요.'}</p>`}<div class="modal-btns">${pp?`<button data-w>🖋 새로 적기 (마지 ${pp}장)</button>`:''}</div>`,box=>{box.querySelector('[data-back]').onclick=go;const w=box.querySelector('[data-w]');if(w)w.onclick=()=>noteWrite();box.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>pgAsk(oid,+b.dataset.n,()=>pgPickNote(oid,back,far),go,far));});}
// 글을 먼저 고른 때: 누구에게 줄까
function pgPickWho(nid){const me=meOf(),n=notesOf(me).find(x=>x.id===nid);if(!n)return;const L=G.officers.filter(o=>o!==me&&o.status==='active'&&(pgBoon(me,o)||!meetCheck(me,o))).sort((a,b)=>(pgNamed(b,n)-pgNamed(a,n))||bondOf(me,b)-bondOf(me,a));
  modal(`${pgHead(`📃 「${esc(n.ti)}」을(를) 누구에게 줄까`)}<p class="small muted">${me.king?'신하에게는 어디에 있든 내릴 수 있습니다. ':''}같은 고을에 머무는 사람에게 건넬 수 있습니다.</p>${L.length?`<div class="nt-l pg-who">${L.map(o=>{const e=pgWhy(me,o,pgBoon(me,o))||(pgDup(o,n)?'이미 똑같은 기록을 지녔습니다':'');return `<button data-o="${o.id}" ${e?'disabled':''}>${portraitHTML(o,38)}<span><b>${esc(o.name)}</b><small>${o.king?'왕':esc(o.role)}${o.nation!==me.nation?' · '+esc(o.nation):''} · 친밀 ${bondOf(me,o)}<br>${e?esc(e):`친밀 약 +${pgGain(me,o,n)}${pgNamed(o,n)?' · 이름이 적힘':''}`}</small></span></button>`;}).join('')}</div>`:'<p class="muted">지금 이 고을에는 줄 사람이 없습니다.</p>'}`,box=>{box.querySelector('[data-back]').onclick=()=>noteRead(nid);box.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>pgAsk(+b.dataset.o,nid,()=>pgPickWho(nid),noteBack));});}
// 마지막으로 묻는다. no: 그만둘 때, done: 준 다음
async function pgAsk(oid,nid,no,done,far){const me=meOf(),o=OFF(oid),n=notesOf(me).find(x=>x.id===nid);if(!n||!o)return no();const boon=pgBoon(me,o),v=await ask(`📃 ${esc(o.name)}에게 ${boon?'하사할까요':'줄까요'}?`,`<div class="nt-paper k-${n.k} pg-mini"><h3>${esc(n.ti)}</h3><p>${esc(n.tx).replace(/\n/g,'<br>')}</p></div><p class="small muted">주고 나면 내 문서에서 사라지고 받은 이가 간직합니다.${bagN(me,'paper')?` 마지 1장을 더 쓰면 한 벌 베껴 둘 수 있습니다 (가진 것 ${bagN(me,'paper')}장).`:''}${far&&!boon?' 밀서 값(금전 20'+(usesAP(G.player)?' · 행동력 1':'')+')이 듭니다.':''}</p>`,[{label:'그만두기',value:0},...(bagN(me,'paper')?[{label:'한 벌 베껴 두고 준다',value:2}]:[]),{label:boon?'하사한다':'준다',value:1,cls:'primary'}]);
  if(!v)return no();if(far&&!boon)return pgLetter(oid,nid,v===2,done);pgDone(pgGive(oid,nid,v===2,far),done);}
// 밀서에 넣어 보낸다: 밀서가 닿으면 글도 닿는다
function pgLetter(oid,nid,copy,done){const me=meOf(),o=OFF(oid),n=notesOf(me).find(x=>x.id===nid),e=!n?'줄 기록이 없습니다':pgWhy(me,o,true)||(pgDup(o,n)?'똑같은 기록을 이미 지니고 있습니다':copy&&!bagN(me,'paper')?'베껴 둘 마지가 없습니다':'');if(e)return pgDone({ok:false,msg:e},done);
  const a=letterSend(oid,'hi');if(!a.ok)return pgDone(a,done);logMsg(a.msg,'event');pgDone(pgGive(oid,nid,copy,true),done);}

/* ---------- 읽기 창 ---------- */
{const _nr=noteRead;noteRead=function(id){const r=_nr.apply(this,arguments),n=notesOf(meOf()).find(x=>x.id===id),bt=document.querySelector('#modal-box .nt .modal-btns');if(!n||!bt||n.k!=='memo'&&n.k!=='war')return r;
  if(n.gv){const s=document.querySelector('#modal-box .nt-paper small'),e=bt.querySelector('[data-e]');if(s)s.textContent=pgBy(n);if(e)e.remove();}// 받은 글은 고쳐 적지 않는다
  const b=document.createElement('button');b.textContent=meOf().king?'🎁 하사·선물하기':'🎁 선물하기';b.onclick=()=>pgPickWho(id);bt.insertBefore(b,bt.querySelector('[data-b]'));return r;};}
const pgBy=n=>`${pgDate(n)} ${n.by} 적음${n.gv&&n.gv!==n.by?` · ${cJo(n.gv,'이','가')} 줌`:''}`;
// 내가 준 글을 그 사람의 정보 창에서 다시 읽는다
function pgLook(oid,nid){const o=OFF(oid),n=o&&notesOf(o).find(x=>x.id===nid);if(!n||n.gvId!==G.me)return;modal(`<div class="nt"><div class="nt-paper k-${n.k}"><h3>${esc(n.ti)}</h3><p>${esc(n.tx).replace(/\n/g,'<br>')}</p><small>${esc(pgBy(n))}</small></div><p class="small muted">${esc(cJo(o.name,'이','가'))} 간직하고 있습니다.</p><div class="modal-btns"><button class="primary" onclick="officerDetail(${oid})">돌아가기</button></div></div>`);}
DET_BAG.push((o,mine)=>{const me=meOf();if(mine||!me||o.status!=='active'||!notesOf||!G.officers.includes(o))return '';const L=pgCan(me),K=pgKept(o,me).filter(n=>n.k==='memo'||n.k==='war'),boon=pgBoon(me,o),e=pgWhy(me,o,boon);if(!L.length&&!K.length)return '';
  return `<div class="bagbox">${L.length?`<div class="bagrow"><span>📃 <b>내가 적은 기록</b> ${L.length}점${e?` <small class="muted">${esc(e)}</small>`:''}</span><button class="small primary" onclick="pgPickNote(${o.id},()=>officerDetail(${o.id}))" ${e?'disabled':''}>${boon?'하사하기':'선물하기'}</button></div>`:''}${K.length?`<h4>📜 간직한 글 <span class="small muted">내가 준 것 ${K.length}점</span></h4><div class="nt-l">${K.map(n=>`<button onclick="pgLook(${o.id},${n.id})" class="k-${n.k}">${NOTE_K[n.k][0]} <b>${esc(n.ti)}</b><small>${pgDate(n)} 적음</small></button>`).join('')}</div>`:''}</div>`;});

/* ---------- 사람 메뉴의 선물 고르기 · 상 내리기 · 밀서 ---------- */
{const _qm=quickMeet;quickMeet=function(id){_qm.apply(this,arguments);const box=$('quick-meet'),o=OFF(id),me=meOf();if(!box||!o||!me||o===me)return;const at=box.querySelector('[data-q="gifts"] .muted');if(at)at.textContent=`${Object.keys(PRESENTS).length+1}가지`;const sub=box.querySelector('.qm-sub:has([data-q="giftback"])');if(!sub)return;
  const n=pgCan(me).length,e=pgWhy(me,o,pgBoon(me,o))||(n||bagN(me,'paper')?'':'마지가 있어야 함'),b=document.createElement('button');b.className='qm-pg';b.disabled=!!e;b.innerHTML=`📃 내가 적은 기록 <span class="small muted">${e?esc(e):n?n+'점 · 친밀이 오름':'먼저 마지에 적기'}</span>`;b.onclick=ev=>{ev.stopPropagation();closeQuick();pgPickNote(id);};sub.appendChild(b);box.style.top=Math.max(8,Math.min(parseFloat(box.style.top)||0,innerHeight-box.offsetHeight-8))+'px';};}
{const _gd=giftDialog;giftDialog=function(id){const r=_gd.apply(this,arguments),me=meOf(),o=OFF(id),ln=document.querySelector('#modal-box [data-g]');if(!ln||!me||!o||!pgBoon(me,o))return r;const n=pgCan(me).length,e=pgWhy(me,o,true)||(n?'':'적어 둔 기록이 없습니다'),b=document.createElement('button');b.disabled=!!e;b.innerHTML=`📃 손수 적은 기록 <span class="small muted">${e?esc(e):n+'점'}</span>`;b.onclick=()=>pgPickNote(id,()=>giftDialog(id));ln.parentNode.appendChild(b);return r;};}
{const _ld=letterDialog;letterDialog=function(id){const r=_ld.apply(this,arguments),me=meOf(),o=OFF(id),hi=document.querySelector('#modal-box .lt-l [data-lt="join"]');if(!hi||!me||!o)return r;const n=pgCan(me).length,e=letterWhy(o,'hi')||pgWhy(me,o,true)||(n?'':'적어 둔 기록이 없습니다 (마지에 적습니다)'),b=document.createElement('button');b.className='lt-r';b.disabled=!!e;b.innerHTML=`<span class="lt-i">📃</span><span><b>내가 적은 기록을 함께 보낸다</b><small>${e?`<span class="red">${esc(e)}</span>`:`${n}점 가운데 고릅니다 · 받은 이가 간직합니다`}</small></span><span class="lt-c">${costMark('금전 20'+(usesAP(G.player)?' · 행동력 1':''))}</span>`;b.onclick=()=>pgPickNote(id,()=>letterFor(o)?letterDialog(id):closeModal(),true);hi.before(b);return r;};}
