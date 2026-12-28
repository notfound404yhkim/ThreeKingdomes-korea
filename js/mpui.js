/* ============================================================================
   함께 하기 ③ 방 · 자리 고르기 · 행동력과 시계 · 채팅 · 서로 주고받는 일
   흐름: 방장이 판을 고르고 방을 연다 → 손님이 코드로 들어와 인물을 고른다 → 시작
         각자 행동 → 모두 「다음 달로」 → 방장이 달을 계산 → 세계와 각자의 자리를 나눠 받음 → 되풀이
   ============================================================================ */
const MP_MAX=6,MP_LIMIT=180;// 방 하나에 여섯 사람까지 · 먼저 마친 사람이 생기면 남은 사람의 시간(초)
const MPI={link:new Map(),guests:new Map(),pops:[],chat:[],ap:null,ready:false,deadline:0,prev:[],waitR:null,frozen:null,full:null,resume:false,talk:null};
const mpEl=(id,cls)=>{let e=$(id);if(!e){e=document.createElement('div');e.id=id;if(cls)e.className=cls;document.body.appendChild(e);}return e;};
const mpOff=id=>{const e=$(id);if(e)e.remove();};
const mpNick=()=>{try{return (localStorage.getItem('samguk_mpnick')||'').slice(0,10);}catch(e){return '';}};
const mpSeat=i=>MP.seats[i]||{};
const mpMeOff=i=>{const id=i===MP_CUR?G.me:mpSeat(i).k?mpSeat(i).k.me:mpSeat(i).me;return OFF(id);};
const mpColor=n=>NATIONS[n]?NATIONS[n].color:'#d9c48f';
const mpOthers=()=>MP.seats.map((s,i)=>i).filter(i=>i!==MP.my&&MP.seats[i]&&!MP.seats[i].gone);
// 남에게 보여 주는 자리 정보
function mpPublic(){return MP.seats.map((s,i)=>{const cur=i===MP_CUR,k=cur?G:s.k||s;return {nick:s.nick,player:k.player||s.player,me:k.me||s.me,role:k.role||s.role,gone:!!s.gone,ready:!!s.ready,ap:s.ap,done:!!s.done};});}
function mpSeatsIn(L){MP.seats=L.map((x,i)=>i===MP.my?{...x,k:null}:{...x,k:{player:x.player,me:x.me,role:x.role}});}
function mpSend(to,m){if(!MP.on&&!MPI.room)return;if(MP.host){const {_ex,...x}=m;let s=null;for(const [link,i] of MPI.link)if((to==='all'||to===i)&&link!==_ex)mpnSend(link,x,s=s||JSON.stringify(x));}else if(MP.hostLink)mpnSend(MP.hostLink,to==='all'?m:{...m,to});}
const mpAll=m=>mpSend('all',m);
function mpTo(i,m){m={...m,from:MP.my,to:i};if(i===MP.my)return mpGot(m,MP.my);if(MP.host)mpSend(i,m);else if(MP.hostLink)mpnSend(MP.hostLink,m);}

// ---------- 방 만들기 ----------
const MP_ERR={blocked:'Firebase 중계소에 닿지 못했습니다. 인터넷 연결과 Realtime Database 규칙을 확인해 주세요.',timeout:'상대에게 닿지 못했습니다. 방 코드를 확인하고 다시 해 주세요. 계속 안 되면 공유기나 회사망이 직접 연결(WebRTC)을 막는 것일 수 있습니다.',none:'그런 방이 없습니다. 코드를 다시 확인해 주세요. 방장과 게임 판이 다를 때도 이렇게 나오니, 모두 같은 새 판인지도 봐 주세요.',server:'Firebase 중계소가 응답하지 않습니다. 잠시 뒤 다시 해 주세요.',closed:'연결이 끊겼습니다.'};
const mpErr=e=>MP_ERR[e&&e.message]||'연결하지 못했습니다. 잠시 뒤 다시 해 주세요.';
function mpBox(html){const el=mpEl('mp-room','modal');el.innerHTML=`<div class="modal-box mp-box">${html}</div>`;return el;}
const MP_NOTE='<p class="small muted mp-note">방 연결 신호(SDP/ICE)만 Firebase Realtime Database를 거쳐 오가고, 그 뒤 게임 데이터는 두 컴퓨터가 직접 주고받습니다. 아는 사람과만 코드를 나누세요.</p>';
function mpNickAsk(title,body,label){return new Promise(res=>{const el=mpBox(`<h2>${title}</h2>${body}<label class="mp-l">내 이름 <input id="mp-nick" maxlength="10" value="${esc(mpNick())}" placeholder="상대에게 보일 이름"></label>${label.code?`<label class="mp-l">방 코드 <input id="mp-code" maxlength="8" autocomplete="off" placeholder="예: K7M2QX" style="text-transform:uppercase"></label>`:''}${MP_NOTE}<div class="modal-btns"><button data-x>취소</button><button class="primary" data-ok>${label.ok}</button></div>`);
    const nk=el.querySelector('#mp-nick'),cd=el.querySelector('#mp-code');(nk.value&&cd?cd:nk).focus();const go=()=>{const n=nk.value.trim().replace(/[<>"]/g,'')||'이름 없음',c=cd?cd.value.toUpperCase().replace(/[^A-Z0-9]/g,''):'';if(cd&&c.length!==6){toast('방 코드는 여섯 글자입니다');cd.focus();return;}try{localStorage.setItem('samguk_mpnick',n);}catch(e){}res({nick:n,code:c});};
    el.querySelector('[data-ok]').onclick=go;el.querySelector('[data-x]').onclick=()=>{mpOff('mp-room');res(null);};el.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')go();};});}
async function mpRoomOpen(resume){const a=await mpNickAsk(resume==='live'?'👥 친구 부르기':resume?'👥 상대를 다시 초대하기':'👥 함께 하기 — 방 만들기',resume==='live'?`<p>지금 하는 판에 방을 엽니다. 기다릴 것 없이 하던 일을 계속하시고, 친구는 방 코드로 들어와 인물을 고르면 됩니다. (한 방에 ${MP_MAX}명까지)</p>${G&&G.lab&&Object.keys(G.lab).length?'<p class="small muted">실험실에서 정한 것은 함께 하는 동안 쉽니다.</p>':''}`:`<p>${resume?'이어서 할 판에 상대를 부릅니다.':'고른 나라와 인물로 방을 엽니다.'} 상대가 방 코드로 참가해 인물을 고르면 시작합니다. (한 방에 ${MP_MAX}명까지)</p>`,{ok:'방 만들기'});if(!a){if(!resume)G=null;return;}
  mpBox('<h2>방을 여는 중…</h2><p class="muted">중계소에 연결하고 있습니다.</p>');mpWire();let code;
  for(let i=0;i<4;i++){code=mpnRand(6);try{await mpnHost(code);break;}catch(e){if(e.message==='taken'&&i<3)continue;mpnStop();const el=mpBox(`<h2>방을 열지 못했습니다</h2><p>${mpErr(e)}</p><div class="modal-btns"><button data-x>닫기</button><button class="primary" data-r>다시 하기</button></div>`);el.querySelector('[data-x]').onclick=()=>{mpOff('mp-room');if(!resume)G=null;};el.querySelector('[data-r]').onclick=()=>mpRoomOpen(resume);return;}}
  MP.host=true;MP.code=code;MP.my=0;MP_CUR=0;MP.nick=a.nick;MPI.room=true;MPI.resume=!!resume;MPI.prev=resume&&G.mp?(G.mp.seats||[]).filter((s,i)=>i!==G.mp.my&&s&&s.k).map(s=>({nick:s.nick,k:s.k})):[];delete G.mp;
  MP.seats=[{nick:a.nick,k:null}];MPI.shut=false;if(resume==='live')return mpLiveStart();mpRoomDraw();}
function mpWho(o){return o?`<b style="color:${mpColor(o.nation)}">${esc(o.nation)}</b> ${esc(o.name)} <small class="muted">${o.king?'왕':esc(o.role)}</small>`:'<span class="muted">인물 고르는 중…</span>';}
function mpRoomDraw(){if(!MPI.room||!MP.host||MP.on)return;const gs=[...MPI.guests.values()],picked=gs.filter(g=>g.me);
  const el=mpBox(`<h2>👥 함께 하기 <small class="muted">${gs.length+1}/${MP_MAX}명</small></h2><div class="mp-code"><span>방 코드</span><b>${MP.code}</b><button data-c>📋 복사</button></div><p class="small muted">함께할 사람들에게 이 코드를 알려 주세요. 처음 화면에서 <b>🔑 방 참가하기</b>를 누르고 이 코드를 넣으면 됩니다. 나까지 <b>${MP_MAX}명</b>이 함께할 수 있습니다.</p>
    <div class="mp-list"><div class="mp-row">${portraitHTML(meOf(),44)}<div><b>${esc(MP.nick)}</b> <small class="muted">방장 (나)</small><br>${mpWho(meOf())}</div></div>${gs.map(g=>`<div class="mp-row">${g.me?portraitHTML(OFF(g.me),44):'<span class="mp-q">?</span>'}<div><b>${esc(g.nick||'손님')}</b><br>${mpWho(g.me&&OFF(g.me))}</div></div>`).join('')}${Array.from({length:Math.max(0,MP_MAX-1-gs.length)},(_,i)=>`<div class="mp-row mp-empty"><span class="mp-q">${gs.length+i+2}</span><div class="muted">${i||gs.length?'빈자리':'들어올 사람을 기다리는 중입니다'}</div></div>`).join('')}</div><div class="mp-lt">${mpShutBtn()}<small class="muted">시작한 뒤에 처음 오는 사람을 받을지</small></div>
    <div class="modal-btns"><button data-x>방 닫기</button><button class="primary big" data-go ${picked.length&&picked.length===gs.length?'':'disabled'}>${picked.length&&picked.length===gs.length?`${picked.length+1}명으로 시작 ▶`:gs.length?`${esc(gs.filter(g=>!g.me).map(g=>g.nick||'손님').join(', '))} 님이 고르면 시작할 수 있습니다`:'한 사람이라도 들어오면 시작할 수 있습니다'}</button></div>`);
  el.querySelector('[data-c]').onclick=()=>{const t=MP.code;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('방 코드를 복사했습니다'),()=>toast('복사하지 못했습니다. 코드를 직접 적어 주세요: '+t,4000));};
  el.querySelector('[data-x]').onclick=()=>{const r=MPI.resume;mpClose();mpOff('mp-room');if(!r)G=null;};el.querySelector('[data-go]').onclick=mpStartAll;}
const mpTaken=()=>{const s=new Set([mpSeatVal(0,'me')]);for(const g of MPI.guests.values())if(g.me&&OFF(g.me))s.add(g.me);for(const i of mpOthers())s.add(mpSeatVal(i,'me'));return [...s];};// 이미 맡은 인물 (나라는 함께 맡을 수 있다)
// 사람마다 새 번호를 매길 구간을 나눠 준다. 나간 사람 자리에 새로 와도 남이 쓰는 구간과 겹치지 않게 늘 위로만 간다
const mpSeqNew=()=>MP.seqTop=Math.max(MP.seqTop||0,Math.ceil((mpMaxId()+1)/1e6)*1e6)+1e6;
const mpWorldMsg=()=>({t:'world',on:MP.on,G:mpClone(mpSharedOf()),host:MP.nick,taken:mpTaken(),prev:MPI.prev.concat(MP.on?MP.seats.filter(s=>s.gone&&s.k).map(s=>({nick:s.nick,k:s.k})):[]).map(p=>({nick:p.nick,me:p.k.me}))});
function mpMaxId(){let m=0;for(const o of G.officers)if(o.id<1e12)m=Math.max(m,+o.id||0);for(const a of [G.marches,G.ronin,G.bands||[],G.weds||[]])for(const x of a)m=Math.max(m,+x.id||0,+x.rid||0);return Math.max(m,+G.seq||0);}
function mpSeatFor(g){const p=MPI.prev.find(x=>x.k&&x.k.me===g.me&&OFF(g.me)&&x.k.player===OFF(g.me).nation)||MP.seats.find(s=>s.gone&&s.k&&s.k.me===g.me&&OFF(g.me)&&s.k.player===OFF(g.me).nation);return p?{k:p.k,old:true}:{k:mpNewSeatKeys(g.me),old:false};}
function mpSeatAdd(link,g){let i=MP.seats.findIndex((s,j)=>j&&s.gone&&s.k&&s.k.me===g.me);if(i<0)i=MP.seats.findIndex((s,j)=>j&&s.gone);if(i<0)i=MP.seats.length;const x=mpSeatFor(g);MP.seats[i]={nick:g.nick,k:mpClone(x.k),link};MPI.link.set(link,i);MPI.guests.delete(link);if(!x.old)mpAsSeat(i,()=>{refillAP(G.player);G.log=(G.log||[]);logMsg(`${yrT(G.year)}년 ${G.month}월, ${G.player}의 ${meOf().name}(으)로 함께 하기 시작했다.`,'big');});return i;}
function mpStartMsg(i,sq){return {t:'start',my:i,G:mpClone(mpSharedOf()),k:mpClone(MP.seats[i].k),seats:mpPublic(),code:MP.code,seq:sq,mon:MP.phase};}
function mpStartAll(){if(MP.on)return;const L=[...MPI.guests].filter(([l,g])=>g.me);if(!L.length)return;MP.on=true;MPX.on=true;for(const [link,g] of L)mpSeatAdd(link,g);mpoNotes();mpRebase();MP.seqTop=0;
  for(const [link,i] of MPI.link)mpnSend(link,mpStartMsg(i,mpSeqNew()));mpOff('mp-room');mpBegin();MPI.resume?refreshAll():startGameShow();}
// 새 판이면 여느 때처럼 첫 안내 창
function startGameShow(){MPI.show=true;startGame();}
{const _sg=startGame;startGame=function(){if(MPI.want){MPI.want=false;newGame(UI.opt);mpRoomOpen(false);return;}if(MPI.show){MPI.show=false;const _n=newGame;newGame=()=>{};try{return _sg.apply(this,arguments);}finally{newGame=_n;}}if(MP.on||MPI.room)mpClose();return _sg.apply(this,arguments);};}
function mpBegin(){MP.phase='act';MPI.ready=false;MPI.deadline=0;MPI.ap=null;MPI.chat=[];for(const s of MP.seats){s.ready=false;s.done=false;}MPI.room=true;clearInterval(MPI.iv);MPI.iv=setInterval(mpTick,400);mpHud();mpChatDraw();}

// ---------- 방 참가하기 (방 코드로) ----------
async function mpEnter(){const a=await mpNickAsk('🔑 방 참가하기','<p>방장이 알려 준 여섯 글자 코드를 넣으세요.</p>',{ok:'참가하기',code:true});if(!a)return;mpBox('<h2>방에 참가하는 중…</h2><p class="muted">방장의 컴퓨터를 찾고 있습니다. 길면 20초쯤 걸립니다.</p><div class="modal-btns"><button data-x>취소</button></div>').querySelector('[data-x]').onclick=()=>{mpClose();mpOff('mp-room');};
  mpWire();MP.host=false;MP.nick=a.nick;MP.code=a.code;MPI.room=true;try{MP.hostLink=await mpnJoin(a.code);mpnSend(MP.hostLink,{t:'hello',nick:a.nick,v:MPN_VER});mpBox('<h2>들어왔습니다</h2><p class="muted">방장에게서 판을 받는 중…</p>');}
  catch(e){if(!MPI.room)return;mpClose();const el=mpBox(`<h2>들어가지 못했습니다</h2><p>${mpErr(e)}</p><div class="modal-btns"><button data-x>닫기</button><button class="primary" data-r>다시 하기</button></div>`);el.querySelector('[data-x]').onclick=()=>mpOff('mp-room');el.querySelector('[data-r]').onclick=mpEnter;}}
// 받은 세계를 펼친다
function mpAdopt(S,k,my,seq){const sq=Math.max(seq||0,MP.seqMine||0);G={...S,...(k||{}),seq:sq};resetDynamicNations();restoreDynamicNations();bindAll();installAP();if(G.customScen&&typeof ceSc==='function')try{Object.assign(ceSc(),mpClone(G.customScen));}catch(e){}G.spendAt=null;MP.my=my;MP_CUR=my;if(typeof MV!=='undefined')MV.overlayKey='';}
// 인물 고르기: 나라마다 묶어서. 전에 하던 인물이 있으면 그것이 기본
// 지도: 지금 판의 땅 주인을 그대로 그린다. 고을을 누르면 그 나라와 그 고을 사람을 먼저 보여 준다
function mpPickMap(el,n){const cv=el.querySelector('#mp-map');if(!cv)return;const sc={owners:{},capitals:{},rulers:{},title:'',desc:''};for(const r of G.regions)sc.owners[r.id]=r.owner;for(const x of NATION_IDS)if(realPick(x)&&G.nations[x].capital)sc.capitals[x]=G.nations[x].capital;
  const marks={};for(const o of officersOf(n))if(o.status==='active'&&o.location)marks[o.location]=(marks[o.location]||0)+1;const o0=UI.opt.nation,z=MPI.pickZ?2.4:1;UI.opt.nation=n;try{drawScenMap(sc,cv,MPI.pickR||null,'📍',{marks,zoom:z,center:MPI.pickZ||null});}finally{UI.opt.nation=o0;}
  const at=e=>{const r=cv.getBoundingClientRect(),b=cv._box,id=regionAtMask(b.sx+(e.clientX-r.left)/r.width*b.sw,b.sy+(e.clientY-r.top)/r.height*b.sh);return id?R(id):null;};
  return at;}
const mpGovTag=o=>{const g=o.king?null:G.regions.find(r=>r.governor===o.id&&r.owner===o.nation);return g?` <span class="tag gov" title="${esc(g.displayName)} 태수">🏯 태수</span>`:'';};
function mpPick(m){MPI.world=m;mpAdopt(m.G,{player:Object.keys(m.G.nations)[0],me:null,role:'king',log:[]},0,1);const prev=m.prev.find(p=>p.nick===MP.nick)||m.prev[0],dead=o=>!o||o.status!=='active';if(MPI.pickMe==null||dead(OFF(MPI.pickMe))||m.taken.includes(MPI.pickMe))MPI.pickMe=prev&&!dead(OFF(prev.me))&&!m.taken.includes(prev.me)?prev.me:null;const tk=new Set(m.taken),tn=new Set(m.taken.map(OFF).filter(Boolean).map(o=>o.nation));
  const ns=NATION_IDS.filter(n=>n!=='중립'&&G.nations[n]&&G.nations[n].alive&&!G.nations[n].raider&&officersOf(n).length).sort((a,b)=>regionsOf(b).length-regionsOf(a).length);
  if(!MPI.pickN||!ns.includes(MPI.pickN))MPI.pickN=MPI.pickMe?OFF(MPI.pickMe).nation:ns.find(n=>!tn.has(n))||ns[0];
  if(!img(MAP_BASE))loadImg(MAP_BASE).then(()=>{if($('mp-map')&&MPI.world===m)draw();});
  const setN=x=>{MPI.pickN=x;const k=G.nations[x].ruler,o=k&&OFF(k);MPI.pickMe=o&&o.status==='active'&&!tk.has(k)?k:null;};
  const draw=()=>{const n=MPI.pickN,rr=MPI.pickR&&R(MPI.pickR)&&R(MPI.pickR).owner===n?MPI.pickR:(MPI.pickR=null),L=officersOf(n).slice().sort((a,b)=>(rr?(b.location===rr)-(a.location===rr):0)||(b.king-a.king)||(!!b.famous-!!a.famous)||(rankTier(a)-rankTier(b))),sel=MPI.pickMe&&OFF(MPI.pickMe);
    const el=mpBox(`<h2>🎭 맡을 인물 고르기</h2><p class="small muted">${yrT(G.year)}년 ${G.month}월 · 방장 <b>${esc(m.host)}</b>. 서로 다른 나라를 맡아 겨뤄도 되고, 같은 나라의 다른 인물을 골라 힘을 합쳐도 됩니다. 왕을 고르면 나라를 다스리고, 장수나 책사를 고르면 그 사람으로 살아갑니다.${prev&&!dead(OFF(prev.me))?` 지난번에는 <b>${esc(OFF(prev.me).name)}</b>(${esc(OFF(prev.me).nation)})이었습니다.`:''}</p>
      <div class="mp-pk"><div class="mp-pkm"><div class="mp-mapw"><canvas id="mp-map"></canvas><button class="small" data-z>${MPI.pickZ?'🗺 전체 보기':'🔍 크게 보기'}</button></div><p class="small muted" id="mp-maph">🗺 지도에서 고을을 누르면 그 나라를 고르고, 그 고을 사람을 먼저 보여 줍니다. 숫자는 그곳에 있는 인물 수</p><div class="mp-ns">${ns.map(x=>`<button data-n="${esc(x)}" class="${x===n?'on':''}" ${tn.has(x)?'title="이 나라에 이미 함께할 사람이 있습니다"':''}><i style="background:${scenColor({},x)}"></i>${esc(x)} <small>고을 ${regionsOf(x).length} · 인물 ${officersOf(x).length}${tn.has(x)?' · 👥':''}</small></button>`).join('')}</div></div>
      <div class="mp-pkl"><h4 style="border-color:${mpColor(n)}">${esc(n)}${rr?` <small>📍 ${esc(R(rr).displayName)} 사람 먼저 (${L.filter(o=>o.location===rr).length}명)</small>`:` <small>인물 ${L.length}명</small>`}</h4>
      <div class="bp-grid mp-offs">${L.map(o=>`<button class="bp-off${sel===o?' self':''}" data-o="${o.id}" ${tk.has(o.id)?'disabled title="다른 사람이 맡았습니다"':''}>${portraitHTML(o,44)}<span class="bp-txt"><span class="bp-name">${esc(o.name)} <small class="muted">${o.king?'👑 왕':esc(o.role)} · ${o.age}세</small>${mpGovTag(o)}</span><span class="bp-meta">통${ST(o,'lead')} 무${ST(o,'war')} 지${ST(o,'int')} 정${ST(o,'pol')} 매${ST(o,'cha')}</span><span class="bp-meta${rr&&o.location===rr?' here':''}">📍 ${o.location&&R(o.location)?esc(R(o.location).displayName):'길 위'}</span></span></button>`).join('')}</div></div></div>
      <div class="modal-btns"><button data-x>나가기</button><button class="primary big" data-ok ${sel&&!dead(sel)?'':'disabled'}>${sel?`${wRo(sel.name)} 하기 ▶`:'인물을 고르세요'}</button></div>`);
    el.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{MPI.pickR=null;setN(b.dataset.n);draw();});el.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{MPI.pickMe=+b.dataset.o;const s=el.querySelector('.mp-offs').scrollTop;draw();const q=document.querySelector('#mp-room .mp-offs');if(q)q.scrollTop=s;});
    el.querySelector('.mp-box').classList.add('mp-wide');{const at=mpPickMap(el,n),cv=el.querySelector('#mp-map'),can=r=>r&&ns.includes(r.owner);cv.onmousemove=e=>{const r=at(e);cv.style.cursor=can(r)?'pointer':'default';cv.title=r?`${r.displayName} · ${r.owner}${can(r)?'':' (고를 수 없음)'}`:'';};
      cv.onclick=e=>{const r=at(e);if(!r)return;if(!can(r)){toast(`${r.displayName}: ${r.owner==='중립'?'주인 없는 땅입니다':'고를 수 없는 나라입니다'}`);return;}MPI.pickR=r.id;if(r.owner!==MPI.pickN)setN(r.owner);const here=officersOf(r.owner).filter(o=>o.location===r.id&&o.status==='active'&&!tk.has(o.id)).sort((a,b)=>(b.king-a.king)||(!!b.famous-!!a.famous)||(rankTier(a)-rankTier(b)));if(here[0])MPI.pickMe=here[0].id;if(typeof sfx==='function')sfx('click');draw();};
      el.querySelector('[data-z]').onclick=()=>{MPI.pickZ=MPI.pickZ?0:MPI.pickR||(G.nations[MPI.pickN]||{}).capital||1;draw();};}
    el.querySelector('[data-x]').onclick=()=>{mpClose();mpOff('mp-room');G=null;};el.querySelector('[data-ok]').onclick=()=>{mpnSend(MP.hostLink,{t:'pick',me:MPI.pickMe});mpWaitStart();};};
  if(MPI.sentPick&&!m.again)return;if(m.lost){MPI.sentPick=false;toast('그사이 고른 인물을 맡을 수 없게 되었습니다. 다시 골라 주세요.',4000);}draw();}
function mpWaitStart(){const o=OFF(MPI.pickMe);const el=mpBox(`<h2>기다리는 중…</h2><div class="mp-row">${portraitHTML(o,48)}<div><b>${esc(MP.nick)}</b><br>${mpWho(o)}</div></div><p class="muted">${MPI.world&&MPI.world.on?'곧 들어갑니다. 달을 넘기는 중이면 그 달이 끝난 뒤에 판이 열립니다.':'방장이 시작하면 판이 열립니다.'}</p><div class="modal-btns"><button data-b>◀ 다시 고르기</button></div>`);MPI.sentPick=true;el.querySelector('[data-b]').onclick=()=>{MPI.sentPick=false;mpnSend(MP.hostLink,{t:'pick',me:null});mpPick(MPI.world);};}

// ---------- 오가는 말 ----------
function mpWire(){mpnStop();MPN.onMsg=(l,m)=>{try{mpRecv(l,m);}catch(e){console.error(e);}};MPN.onClose=(l,why)=>mpGone(l,why);MPN.onOpen=()=>{};MPN.onErr=()=>{};}
function mpRecv(link,m){
  if(!MP.host){if(m.to!=null&&m.to!==MP.my)return;return mpGot(m,m.from!=null?m.from:0);}
  const seat=MPI.link.get(link);
  if(seat==null){// 아직 자리가 없는 손님
    if(m.t==='hello'){if(m.v!==MPN_VER)return mpnSend(link,{t:'no',why:'게임 판이 서로 다릅니다. 모두 같은 새 판으로 맞춰 주세요.'});{const why=mpWhyNot(String(m.nick||'손님').slice(0,10));if(why)return mpnSend(link,{t:'no',why});}MPI.guests.set(link,{nick:String(m.nick||'손님').slice(0,10),me:null});mpnSend(link,mpWorldMsg());mpRoomDraw();if(MP.on)mpSay(`👋 ${MPI.guests.get(link).nick} 님이 방에 들어와 인물을 고르고 있습니다`);return;}
    const g=MPI.guests.get(link);if(!g)return;
    if(m.t==='pick'){const o=m.me?OFF(+m.me):null;g.me=null;if(o&&o.status==='active'&&!mpTaken().includes(o.id)&&realPick(o.nation))g.me=o.id;else if(m.me)return mpnSend(link,{...mpWorldMsg(),again:true});for(const [l,x] of MPI.guests)if(x!==g&&!x.me)mpnSend(l,mpWorldMsg());mpRoomDraw();if(MP.on&&g.me)mpJoinNow();}
    return;}
  m.from=seat;if(m.to!=null&&m.to!==0)return mpSend(m.to,m);
  if(m.t==='ops'){mpGotOps(m.ops,seat);if(MP.phase==='act')mpSend('all',{t:'ops',ops:m.ops,_ex:link});return;}
  mpGot(m,seat);}
const realPick=n=>n!=='중립'&&G.nations[n]&&G.nations[n].alive&&!G.nations[n].raider;
// 이미 시작한 판에 들어오는 손님: 달을 계산하는 중이면 끝난 뒤에
function mpJoinNow(){if(!MP.on||!MP.host||MP.phase!=='act')return;for(const [l,g] of MPI.guests){const o=g.me&&OFF(g.me);if(g.me&&!(o&&o.status==='active'&&realPick(o.nation)&&!mpLive().some(i=>mpSeatVal(i,'me')===g.me))){g.me=null;mpnSend(l,{...mpWorldMsg(),again:true,lost:true});}}const L=[...MPI.guests].filter(([l,g])=>g.me);if(!L.length)return;mpFlush();for(const [link,g] of L){const i=mpSeatAdd(link,g);mpFlush();mpnSend(link,mpStartMsg(i,mpSeqNew()));mpSay(`👋 ${g.nick} 님이 ${OFF(g.me).nation}의 ${OFF(g.me).name}(으)로 들어왔습니다`);}mpAll({t:'seats',seats:mpPublic()});mpHud();mpFullSay();}
function mpGot(m,from){switch(m.t){
  case 'no':mpClose();mpBox(`<h2>들어갈 수 없습니다</h2><p>${esc(m.why)}</p><div class="modal-btns"><button class="primary" onclick="mpOff('mp-room')">확인</button></div>`);return;
  case 'world':if(MP.on)return;return mpPick(m);
  case 'start':{mpAdopt(m.G,m.k,m.my,m.seq);MP.seqMine=m.seq;MP.on=true;MPX.on=true;MP.code=m.code;mpSeatsIn(m.seats);mpRebase();mpOff('mp-room');mpBegin();startGameShow();return;}
  case 'seats':if(MP.host)return;{const r=mpSeat(MP.my).ready;mpSeatsIn(m.seats);if(MP.seats[MP.my])MP.seats[MP.my].ready=r;}mpHud();return;
  case 'ops':return mpGotOps(m.ops,from);
  case 'chat':mpChatIn(from,m.text,m.w?MP.my:null);if(MP.host&&!m.w)for(const i of mpOthers())if(i!==from)mpSend(i,{t:'chat',from,text:String(m.text).slice(0,200)});return;
  case 'say':mpSay(m.text);return;
  case 'kick':MPI.kicked=true;return;
  case 'ap':{const s=mpSeat(from);s.ap=m.ap;s.done=!!m.done;if(MP.host)for(const i of mpOthers())if(i!==from)mpSend(i,{...m,from});mpHud();return;}
  case 'rdy':{const s=mpSeat(from);s.ready=!!m.v;if(MP.host){for(const i of mpOthers())if(i!==from)mpSend(i,{t:'rdy',v:m.v,from});mpCheckAll();}mpHud();mpWaitDraw();return;}
  case 'dl':MPI.deadline=m.ms>0?Date.now()+m.ms:0;mpHud();return;
  case 'freeze':mpFlush();MP.phase='month';MP.snap=JSON.stringify(G);MPI.wars=null;mpHud();mpnSend(MP.hostLink,{t:'frozen',k:(()=>{const o={};for(const k of Object.keys(G))if(mpSeatKey(k))o[k]=G[k];return mpClone(o);})()});if(MPI.waitR){MPI.waitR(true);MPI.waitR=null;}return;
  case 'frozen':{const s=mpSeat(from);s.k=m.k;s.fz=true;if(MPI.frozen)MPI.frozen();return;}
  case 'war':MPI.wars=m.w;MPI.vs=m.vs;mpWaitDraw();return;
  case 'full':{if(mpbHold(m,from))return;MP.seqMine=G.seq;mpAdopt(m.G,m.k,MP.my,MP.seqMine);mpSeatsIn(m.seats);MPI.all=m.all;mpRebase();MP.snap=null;MP.phase='act';mpMonthEnd();if(MPI.full){MPI.full(true);MPI.full=null;}return;}
  default:if(typeof mpGotBattle==='function'&&mpGotBattle(m,from))return;if(typeof mpGotDeal==='function')mpGotDeal(m,from);}}
// ---------- 달 넘기기 ----------
function mpSetReady(v){MPI.ready=v;mpSeat(MP.my).ready=v;mpAll({t:'rdy',v,from:MP.my});if(MP.host)mpCheckAll();mpHud();mpWaitDraw();}
function mpCheckAll(){if(!MP.host||MP.phase!=='act'||!mpLive().every(i=>mpSeat(i).ready))return;mpFlush();MP.phase='month';MPI.wars=null;const need=mpOthers();for(const i of need)mpSeat(i).fz=false;mpAll({t:'freeze'});mpHud();
  const ok=()=>{if(MP.phase==='month'&&mpOthers().every(i=>mpSeat(i).fz)){MPI.frozen=null;if(MPI.waitR){MPI.waitR(true);MPI.waitR=null;}}};MPI.frozen=ok;ok();}
function mpMonthEnd(){MPI.ready=false;MPI.deadline=0;MPI.ap=null;MPI.wars=null;for(const s of MP.seats){s.ready=false;s.done=false;}mpOff('mp-wait');mpbMonthEnd();mpHud();}
// 달 계산의 맨 뒤에 붙는 일 (실록·가문·큰 공사·배움터·겨루기). 판을 나눠 주기 전에 방장 컴퓨터에서만 한 번 돈다
const MONTH_TAIL=[],mpTail=()=>{for(const f of MONTH_TAIL)try{f();}catch(e){console.error(e);}};
{const _et=endTurn;endTurn=async function(br,nt){if(!MP.on){const r=await _et.apply(this,arguments);mpTail();return r;}
  if(MP.host){const r=await _et.apply(this,arguments);mpTail();const pub=mpPublic(),all=MP.seats.map((s,i)=>({nick:s.nick,k:i===MP_CUR?null:mpClone(s.k)}));const mine={};for(const k of Object.keys(G))if(mpSeatKey(k))mine[k]=G[k];all[0].k=mpClone(mine);const S=mpClone(mpSharedOf());
    for(const i of mpOthers())mpSend(i,{t:'full',G:S,k:all[i].k,seats:pub.map(x=>({...x,ready:false,done:false})),all:all.map((x,j)=>j===i?{nick:x.nick,k:null}:x)});MP.phase='act';mpRebase();mpMonthEnd();setTimeout(mpJoinNow,300);return r;}
  const ok=await new Promise(r=>{MPI.full=r;});if(ok)return;const r=await _et.apply(this,arguments);mpTail();return r;};}/* 방장이 사라졌으면 내 컴퓨터에서 이어서 계산 */
{const _ask=ask;ask=function(t){if(MPI.skipAsk&&t==='다음 달로'){MPI.skipAsk=false;return Promise.resolve(true);}return _ask.apply(this,arguments);};}
{const _ef=endTurnFlow;endTurnFlow=async function(force){if(!MP.on)return _ef.apply(this,arguments);if(B&&!B.mpv&&B.phase!=='end'){toast('싸움이 끝난 뒤에 이달 일을 마칠 수 있습니다',3000);return;}if(MPI.waitR&&MP.phase==='act'){toast('이미 이달 일을 마쳤습니다. 상대가 마치면 저절로 다음 달로 넘어갑니다',3000);return;}if(MPI.waitR||MP.phase!=='act')return;
  if(force!==true){const N=G.nations[G.player];if(!onRoad()&&N.ap>0&&!wStuck()){const ok=await ask('이달 일을 마칠까요?',`아직 내 행동력이 ${N.ap} 남았습니다. 상대의 행동력이 남아 있어도 마칠 수 있습니다. 마치면 기다렸다가 모두 마치는 대로 함께 다음 달로 넘어갑니다.`,[{label:'더 명령하기',value:false},{label:'마치기 ▶',value:true,cls:'primary'}]);if(!ok)return;}}
  if(MPI.waitR||MP.phase!=='act')return;const go=new Promise(r=>{MPI.waitR=r;});mpSetReady(true);const ok=await go;mpWaitDraw();if(!ok)return;mpShut();await new Promise(r=>setTimeout(r));MPI.skipAsk=true;try{return await _ef.call(this);}finally{MPI.skipAsk=false;}};}
$('btn-end').onclick=()=>endTurnFlow();if($('btn-region-end'))$('btn-region-end').onclick=()=>endTurnFlow();
// 달이 넘어갈 때 열려 있던 창을 닫는다 (물어보던 창은 그만두기로)
function mpShut(){UI.apAsking=false;for(let i=0;i<8&&!$('modal').hidden;i++){const c=typeof MN!=='undefined'&&MN.cur;if(c&&c.ask&&c.ask.cancel)c.ask.cancel();else closeModal();}}
// 「다음 달로」 단추: 마치고 기다리는 동안은 눌린 채로 둔다
function mpEndBtn(){const w=MP.on&&!!MPI.waitR&&MP.phase==='act';for(const id of ['btn-end','btn-region-end']){const b=$(id);if(!b||b.classList.contains('mp-rdy')===w)continue;if(!b.dataset.t)b.dataset.t=b.innerHTML;b.classList.toggle('mp-rdy',w);b.innerHTML=w?'⏳ 기다리는 중':b.dataset.t;}}
function mpCancelReady(){if(!MPI.waitR||MP.phase!=='act')return;const r=MPI.waitR;MPI.waitR=null;mpSetReady(false);r(false);mpOff('mp-wait');}
// 기다리는 동안의 창
function mpWarNews(){MPI.wars=MP.wars;MPI.vs=MP.vs;mpAll({t:'war',w:MP.wars,vs:MP.vs||false});mpWaitDraw();}
function mpWaitDraw(){mpEndBtn();const busy=B||!$('modal').hidden,mon=MP.on&&MP.phase==='month'&&!busy;if(!mon){mpOff('mp-wait');return;}
  let h='';{const W=(MPI.wars||[]).filter(w=>w.left>0&&w.seat!==MP.my&&!mpSeat(w.seat).gone),mine=(MPI.wars||[]).find(w=>w.seat===MP.my&&w.left>0);
    const V=MPI.vs&&MPI.vs.s&&!MPI.vs.s.includes(MP.my)?MPI.vs:null;// 플레이어끼리 맞붙는 싸움을 곁에서 본다
    if(V){const nm=V.s.map(i=>`<b>${esc((mpSeat(i)||{}).nick||'상대')}</b> 님`).join(V.co?'과 ':', ');h=`<h2>⚔ ${V.co?'상대의 전쟁이 끝나지 않았습니다':'플레이어끼리 맞붙었습니다'}</h2><p>${nm}이 ${V.co&&V.s.length>1?'함께 ':''}싸우고 있습니다.</p><div class="modal-btns">${V.at==null?'<span class="muted">싸울 채비를 하는 중…</span>':MPI.waitOK?'<span class="muted">기다리는 중…</span>':`<button data-w="ok">기다리기</button><button class="primary" data-w="see" data-s="${V.at}">👁 관전하기</button>`}</div>`;}
    else if(W.length&&!mine){const w=W[0];h=`<h2>⚔ 상대의 전쟁이 끝나지 않았습니다</h2>${W.map(x=>`<p><b>${esc(mpSeat(x.seat).nick)}</b> 님의 싸움 <b>${x.left}</b>곳이 남았습니다.</p>`).join('')}<div class="modal-btns">${MPI.waitOK?'<span class="muted">기다리는 중…</span>':'<button data-w="ok">기다리기</button>'}<button class="primary" data-w="see" data-s="${w.seat}">👁 관전하기</button></div>`;}
    else h=`<h2>한 달이 지나는 중…</h2>`;if(MP.host&&(V||W.length))h+=`<p class="small muted">오래 멈춰 있는 사람이 있으면 <button class="small" onclick="mpInfo()">👥 함께 하는 사람</button>에서 내보낼 수 있습니다. 그 뒤는 컴퓨터가 맡습니다.</p>`;}
  const el=mpEl('mp-wait');if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=`<div class="mp-card">${h}</div>`;el.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{const k=b.dataset.w;if(k==='ok'){MPI.waitOK=true;mpWaitDraw();}if(k==='see'&&typeof mpWatchAsk==='function')mpWatchAsk(+b.dataset.s);});}}
// ---------- 0.4초마다: 달라진 것 보내기, 행동력, 시계 ----------
function mpMyAp(){const me=meOf();if(!me||me.status!=='active'||onRoad()||G.over)return 0;return G.nations[G.player].ap||0;}
function mpTick(){if(!MP.on||!G||MP_CUR!==MP.my||MPX.pass)return;if(MP.phase==='act')try{mpFlush();}catch(e){console.error(e);}
  if(MP.phase==='act'){const ap=mpMyAp(),key=ap+'/'+MPI.ready;if(key!==MPI.ap){MPI.ap=key;const s=mpSeat(MP.my);s.ap=ap;s.done=ap<=0;mpAll({t:'ap',ap,done:s.done,from:MP.my});mpHud();}
    if(MP.host){const L=mpLive(),any=L.some(i=>mpSeat(i).done||mpSeat(i).ready),left=L.some(i=>!mpSeat(i).ready)&&L.length>1;if(any&&left&&!MPI.deadline){MPI.deadline=Date.now()+MP_LIMIT*1000;mpAll({t:'dl',ms:MP_LIMIT*1000});}else if((!any||!left)&&MPI.deadline){MPI.deadline=0;mpAll({t:'dl',ms:0});}}
    if(MPI.deadline&&Date.now()>=MPI.deadline&&!MPI.waitR&&!B){MPI.deadline=0;mpShut();toast('⏰ 시간이 다 되어 이달 일을 마칩니다',3500);endTurnFlow(true);}}
  if(MP.dirty&&(UI.screen==='strategy'||UI.screen==='region')&&$('modal').hidden&&!/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement||{}).tagName||'')&&Date.now()-(MPI.rf||0)>1500){MP.dirty=false;MPI.rf=Date.now();try{refreshAll();}catch(e){console.error(e);}}
  mpHudTime();mpPlace();mpWaitDraw();if(typeof mpDealTick==='function')mpDealTick();}
// ---------- 오른쪽 위: 상대의 남은 행동력과 남은 시간 ----------
function mpHud(){if(!MP.on||!G)return;const el=mpEl('mp-hud');el.innerHTML=`<div class="mp-h"><b>👥 함께 하기</b><span id="mp-time"></span></div>${mpOthers().map(i=>{const s=mpSeat(i),o=mpMeOff(i),n=mpSeatVal(i,'player');return `<div class="mp-u" style="--c:${mpColor(n)}">${o?portraitHTML(o,30):''}<div><b>${esc(s.nick)}</b> <small>${esc(n||'')} ${o?esc(o.name):''}</small><div class="mp-ap">${MP.phase!=='act'?'<span class="muted">달을 넘기는 중</span>':s.ready?'<span class="mp-ok">✔ 이달 일을 마침</span>':s.ap==null?'<span class="muted">…</span>':s.ap>0?`행동력 <b>${s.ap}</b> <i>${'●'.repeat(Math.min(8,s.ap))}</i> 남음`:'행동력을 다 씀'}${typeof mpMeetBtn==='function'?mpMeetBtn(i):''}</div></div></div>`;}).join('')||`<div class="mp-u"><div><small>지금은 혼자입니다. 코드를 알려 주면 친구가 들어옵니다.</small></div></div>`}${MPI.waitR&&MP.phase==='act'?`<div class="mp-u mp-mine"><div><b>나</b> <span class="mp-ok">✔ 이달 일을 마침</span><div class="small">모두 마치면 저절로 넘어갑니다</div><button class="small" onclick="mpCancelReady()">◀ 더 할 일이 있다</button></div></div>`:''}${mpFoot()}`;mpHudTime();mpPlace();}
function mpHudTime(){const t=$('mp-time');if(!t)return;if(!MPI.deadline||MP.phase!=='act'){t.textContent='';t.className='';return;}const s=Math.max(0,Math.ceil((MPI.deadline-Date.now())/1000)),x=`⏱ ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;if(t.textContent!==x)t.textContent=x;t.className=s<=30?'hot':'';t.title='남은 시간이 다 되면 저절로 이달 일을 마칩니다';}
// 화면마다 빈 자리로
function mpPlace(){const h=$('mp-hud'),c=$('mp-chat'),sc=UI.screen;if(!h)return;const w=sc==='region'?document.querySelector('.rg-view'):sc==='strategy'?document.querySelector('.map-wrap'):null;
  if(w){const r=w.getBoundingClientRect();h.style.cssText=`top:${Math.round(r.top+8)}px;right:${Math.round(innerWidth-r.right+10)}px`;}else if(sc==='battle')h.style.cssText='display:none';/* 전투 중에는 가리지 않게 감춘다 */
  h.classList.toggle('bt',sc==='battle');if(c){c.className='at-'+sc+(MPI.chatOff?' off':'')+(MPI.chatDrag?' drag':'');mpChatAt(c,sc,w);}}
// 채팅창 자리: 처음에는 아래쪽 안내줄·단추 위. 제목 줄을 끌면 옮겨지고 화면(지도·고을·전투)마다 따로 기억한다. 두 번 누르면 처음 자리로
let MP_CPOS=null;const mpCPos=()=>{if(!MP_CPOS)try{MP_CPOS=JSON.parse(localStorage.getItem('samguk_mpchat')||'{}')||{};}catch(e){MP_CPOS={};}return MP_CPOS;},mpCSave=()=>{try{localStorage.setItem('samguk_mpchat',JSON.stringify(mpCPos()));}catch(e){}};
function mpChatAt(c,sc,w){if(MPI.chatDrag)return;const W=c.offsetWidth||340,H=c.offsetHeight||60,p=mpCPos()[sc];let x,b;
  if(p){x=p[0]*innerWidth;b=p[1]*innerHeight;}
  else{const top=q=>{const e=document.querySelector(q),r=e&&e.getBoundingClientRect();return r&&r.height?r.top:null;};x=12;b=60;
    if(sc==='region'&&w){const t=top('.rg-view-btns'),r=w.getBoundingClientRect();x=r.left+12;b=innerHeight-(t==null?r.bottom-46:t)+10;}
    else if(sc==='battle'&&document.documentElement.classList.contains('phb')){const t=top('#pb-tabs')||top('#bt-dock');x=innerWidth-W-6;b=innerHeight-(t==null?innerHeight-190:t)+6;}/* 휴대폰: 갈피 단추 위 */
    else if(sc==='battle'){const t=top('#bt-mini');x=innerWidth-W-10;b=innerHeight-(t==null?innerHeight-170:t)+8;}/* 전투: 작은 지도 위 */
    else if(sc==='strategy'&&w){const t=top('.map-hint'),r=w.getBoundingClientRect();x=r.right-W-(r.width>W+420?120:12);b=innerHeight-(t==null?r.bottom-34:t)+10;}}
  x=Math.max(4,Math.min(innerWidth-W-4,x));b=Math.max(4,Math.min(innerHeight-H-4,b));c.style.left=Math.round(x)+'px';c.style.right='auto';c.style.bottom=Math.round(b)+'px';}
function mpChatGrab(c){const h=c.querySelector('.mp-ct');h.title='끌어서 옮기기 · 두 번 누르면 처음 자리로';let s=null;
  h.addEventListener('pointerdown',e=>{if(e.button||e.target.closest('button'))return;const r=c.getBoundingClientRect();s={x:e.clientX,y:e.clientY,l:r.left,b:innerHeight-r.bottom,w:r.width,h:r.height,on:false};try{h.setPointerCapture(e.pointerId);}catch(_){}e.preventDefault();e.stopPropagation();});
  h.addEventListener('pointermove',e=>{if(!s)return;const dx=e.clientX-s.x,dy=e.clientY-s.y;if(!s.on){if(Math.hypot(dx,dy)<4)return;s.on=MPI.chatDrag=true;c.classList.add('drag');}
    s.nl=Math.max(4,Math.min(innerWidth-s.w-4,s.l+dx));s.nb=Math.max(4,Math.min(innerHeight-s.h-4,s.b-dy));c.style.left=s.nl+'px';c.style.right='auto';c.style.bottom=s.nb+'px';});
  const end=()=>{if(!s)return;if(s.on){mpCPos()[UI.screen]=[s.nl/innerWidth,s.nb/innerHeight];mpCSave();}s=null;MPI.chatDrag=false;c.classList.remove('drag');};h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end);
  h.addEventListener('dblclick',e=>{if(e.target.closest('button'))return;delete mpCPos()[UI.screen];mpCSave();mpPlace();});}
window.addEventListener('resize',()=>{if(MP.on&&$('mp-chat'))mpPlace();});
// ---------- 채팅 ----------
function mpSay(t){MPI.chat.push({sys:true,text:typeof josaAuto==='function'?josaAuto(String(t)):String(t)});mpChatDraw();}
// 채팅에서 부르는 이름: 인물(별명). to: 귓속말을 받는 자리 (없으면 모두에게)
const mpChatNm=i=>{const o=mpMeOff(i),k=mpSeat(i).nick||'이름 없음';return o?o.name.replace(/\(.*\)$/,'')+'('+k+')':k;};
function mpChatIn(i,text,to){text=String(text||'').slice(0,200);if(!text)return;MPI.chat.push({i,nick:mpChatNm(i),n:mpSeatVal(i,'player'),text,to:to==null?null:to===MP.my?'나':mpChatNm(to),mine:i===MP.my});if(i!==MP.my&&MPI.chatOff&&(to!=null||document.documentElement.classList.contains('phone')))toast((to!=null?'🔒 ':'💬 ')+mpChatNm(i)+' : '+text,4500);if(MPI.chat.length>80)MPI.chat.shift();if(i!==MP.my&&typeof sfx==='function')sfx('click');
  // 전장에서는 그 사람 장수의 말풍선으로도
  if(to==null&&B&&typeof warSay==='function'){const id=mpSeatVal(i,'me'),n=mpSeatVal(i,'player'),u=B.units.find(x=>x.isGen&&!x.dead&&x.officer&&x.officer.id===id)||B.units.find(x=>x.isGen&&!x.dead&&x.sq&&x.sq.nation===n);if(u)warSay(u,text,Math.min(9000,3500+text.length*110));}
  mpChatDraw();if(to==null&&typeof mpTalkIn==='function')mpTalkIn(i,text);}
// Tab: 모두 → 한 사람씩 돌아가며 받는 이를 고른다. 나간 사람은 건너뛴다
function mpChatTo(d){const L=[null,...mpOthers()],i=L.indexOf(MPI.chatTo);MPI.chatTo=d?L[(Math.max(0,i)+d+L.length)%L.length]:i<0?null:MPI.chatTo;mpChatWho();}
function mpChatWho(){const b=$('mp-who'),I=$('mp-in');if(!b||!I)return;if(MPI.chatTo!=null&&!mpOthers().includes(MPI.chatTo))MPI.chatTo=null;const t=MPI.chatTo,n=t==null?'모두에게':'🔒 '+mpChatNm(t);if(b.textContent!==n)b.textContent=n;b.style.color=t==null?'':mpColor(mpSeatVal(t,'player'));b.classList.toggle('one',t!=null);I.placeholder=t==null?'할 말을 쓰고 Enter · Tab 한 사람에게':'이 사람만 봅니다 · Tab 바꾸기';}
function mpChatSend(){const e=$('mp-in');if(!e)return;const t=e.value.trim();if(!t)return;const to=MPI.chatTo;if(to!=null&&!mpOthers().includes(to)){mpChatWho();return toast('그 사람은 방을 나갔습니다. 받는 이를 다시 골라 주세요');}e.value='';mpChatIn(MP.my,t,to);if(to!=null)mpTo(to,{t:'chat',text:t.slice(0,200),w:1});else mpAll({t:'chat',text:t.slice(0,200),from:MP.my});}
function mpChatDraw(){if(!MP.on)return;let el=$('mp-chat');if(!el){el=mpEl('mp-chat');el.innerHTML=`<div class="mp-ct"><b>💬 채팅</b><button id="mp-ctg" title="접기·펴기">▾</button></div><div id="mp-cl"></div><button id="mp-who" title="누르거나 Tab — 받는 이를 바꿉니다">모두에게</button><div class="mp-ci"><input id="mp-in" maxlength="200" autocomplete="off" placeholder="할 말을 쓰고 Enter"><button id="mp-send">보내기</button></div>`;
    mpChatGrab(el);$('mp-send').onclick=mpChatSend;$('mp-who').onclick=()=>{mpChatTo(1);$('mp-in').focus();};$('mp-ctg').onclick=()=>{MPI.chatOff=!MPI.chatOff;$('mp-ctg').textContent=MPI.chatOff?'▴':'▾';mpPlace();};const I=$('mp-in');for(const ev of ['keydown','keyup','keypress'])I.addEventListener(ev,e=>{e.stopPropagation();if(ev==='keydown'){if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();mpChatSend();}if(e.key==='Tab'){e.preventDefault();mpChatTo(e.shiftKey?-1:1);}if(e.key==='Escape')I.blur();}});}
  const l=$('mp-cl');l.innerHTML=MPI.chat.slice(-40).map(x=>x.sys?`<div class="mp-sys">${esc(x.text)}</div>`:`<div class="${x.to?'mp-wh':''}">${x.to?'🔒 ':''}<b style="color:${mpColor(x.n)}">${x.to&&x.mine?'나':esc(x.nick||'')}</b>${x.to?` → <b>${esc(x.to)}</b>`:''} : ${esc(x.text)}</div>`).join('');l.scrollTop=l.scrollHeight;mpChatWho();mpPlace();}

// ---------- 끊김 · 나가기 · 저장 ----------
function mpStamp(){if(!G)return;const all=MPI.all;G.mp={v:1,my:MP.my,seats:MP.seats.map((s,i)=>({nick:s.nick,k:i===MP.my?null:mpClone(MP.host?s.k:all&&all[i]&&all[i].k||null)||{player:s.player,me:s.me}}))};}
{const _sv=saveGame;saveGame=function(){if(MP.on&&MP_CUR===MP.my)mpStamp();try{return _sv.apply(this,arguments);}finally{if(MP.on&&G)delete G.mp;}};}
{const _lo=loadGame;loadGame=function(){if(MP.on||MPI.room)mpClose();const r=_lo.apply(this,arguments);if(r&&G&&G.mp){if((G.mp.seats||[]).length>1)setTimeout(mpAskInvite,120);else delete G.mp;}return r;};}
async function mpAskInvite(){if(!G||!G.mp||MP.on)return;const L=G.mp.seats.filter((s,i)=>i!==G.mp.my&&s).map(s=>({nick:s.nick,o:s.k&&OFF(s.k.me)}));
  const v=await ask('👥 함께 하던 판입니다',`<p>${L.map(x=>`<b>${esc(x.nick||'상대')}</b>${x.o?` (${esc(x.o.nation)} ${esc(x.o.name)})`:''}`).join(', ')} 님과 함께 하던 판입니다. 다시 초대할까요?</p><p class="small muted">혼자 이어 하면 상대가 맡던 인물은 컴퓨터가 움직입니다. 초대하면 상대는 지금 있는 인물 가운데서 고르며, 지난번 인물이 먼저 골라져 있습니다.</p>`,[{label:'혼자 이어 하기',value:0},{label:'👥 초대하기',value:1,cls:'primary'}]);if(v)mpRoomOpen(true);else delete G.mp;}
function mpClose(){clearInterval(MPI.iv);mpnStop();MP.on=false;MPX.on=false;MP.host=false;MP.phase='off';MP.hostLink=null;MP.base=null;MP.seats=[];MP.my=0;MP_CUR=0;MP.seqMine=0;MP.seqTop=0;MPI.ban=null;MPI.chatTo=null;MPI.room=false;MPI.want=false;MPI.link.clear();MPI.guests.clear();MPI.prev=[];MPI.all=null;MPI.waitR=null;MPI.deadline=0;MPI.sentPick=false;MPI.pickMe=null;MPI.pickN=null;for(const id of ['mp-hud','mp-chat','mp-wait','mp-pop'])mpOff(id);}
function mpGone(link,why){
  if(MP.host){const g=MPI.guests.get(link);if(g){MPI.guests.delete(link);mpRoomDraw();return;}const i=MPI.link.get(link);if(i==null)return;MPI.link.delete(link);const s=mpSeat(i);s.gone=true;s.ready=false;if(typeof mpBattleGone==='function')mpBattleGone(i);const o=s.k&&OFF(s.k.me);mpSay(`🔌 ${s.nick} 님과의 연결이 끊겼습니다. ${o?cJo(o.name,'은','는')+' ':''}이제 컴퓨터가 맡습니다. 같은 코드(${MP.code})로 다시 들어올 수 있습니다.`);toast(`🔌 ${s.nick} 님과의 연결이 끊겼습니다`,4500);mpAll({t:'say',text:`🔌 ${s.nick} 님이 나갔습니다`});mpAll({t:'seats',seats:mpPublic()});if(MP.phase==='act'&&!B)saveGame('auto');mpCheckAll();if(MPI.frozen)MPI.frozen();mpHud();mpWaitDraw();return;}
  if(!MP.on){if(!MPI.room)return;mpClose();mpBox(`<h2>방이 닫혔습니다</h2><p>방장과의 연결이 끊겼습니다.</p><div class="modal-btns"><button class="primary" onclick="mpOff('mp-room')">확인</button></div>`);return;}
  mpHostLost();}
// 방장이 사라짐: 내 컴퓨터에 있는 판으로 혼자 이어 간다
function mpHostLost(){if(B&&MP.phase==='month'){B.result=null;B.mpv=null;closeBattle();}/* 달 계산이 끊겼으니 그달 처음으로 돌아간다 */closeModal();$('busy').hidden=true;const mid=MP.phase==='month',snap=MP.snap;mpStamp();const st=G.mp,full=MPI.full,w=MPI.waitR;
  if(mid&&snap){G=JSON.parse(snap);resetDynamicNations();restoreDynamicNations();bindAll();installAP();}mpClose();G.mp=st;MP.snap=null;
  toast(`🔌 ${MPI.kicked?'방장이 방에서 내보냈습니다':'방장과의 연결이 끊겼습니다'}. ${mid?'이달 「다음 달로」를 누르기 전으로 돌아가':'여기서부터'} 혼자 이어 갑니다. 상대 인물은 컴퓨터가 맡습니다.`,7000);MPI.kicked=false;if(!mid)saveGame('auto');MPI.full=null;if(w)w(false);if(full)full(false);if(UI.screen==='strategy'||UI.screen==='region')refreshAll();}
// 처음 화면의 단추
{const a=$('btn-start'),b=document.createElement('button');b.id='btn-mp';b.className='big';b.textContent='👥 함께 하기 (방 만들기)';b.title='이 나라·인물로 방을 열고 상대를 부릅니다';b.onclick=()=>{MPI.want=true;a.click();};a.after(b);
  const l=$('btn-load-title'),c=document.createElement('button');c.id='btn-mp-in';c.textContent='🔑 방 참가하기';c.title='상대가 만든 방에 방 코드로 참가합니다';c.onclick=mpEnter;l.after(c);}