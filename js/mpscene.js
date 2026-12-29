/* ============================================================================
   함께 하기 — 같은 자리의 장면
   누가 잔치 · 대회 · 제사 · 결의를 열면, 그 자리에 있던 다른 유저의 화면에도 같은 장면을 띄운다
   - 보내기: scnCast(갈래, 담을 것, 받을 자리들, 이름). 글과 인물 번호만 보내고 그림은 받는 쪽이 SCN_K[갈래]로 만든다 (HTML은 보내지 않는다)
   - 받을 사람: 손님으로 와 있던 유저(scnOf) · 그 고을에 머물던 유저(scnAt). 길 위 · 다른 고을의 유저에게는 지금처럼 알림과 기록만 간다
   - 같은 이름(id)으로 다시 보내면 떠 있는 장면이 바뀐다 (일기토 대회 대진표). 닫은 장면은 다시 뜨지 않는다
   - 싸움 · 겨루기 · 국무회의 중이면 끝난 뒤에 뜬다. 나를 노리는 자객 창(MPD.modal)이 뜨면 비켜난다
   국무회의는 council.js(coCast · COUW)가 따로 맡는다
   ============================================================================ */
const SCN={cur:null,q:[],shut:new Set(),n:0,iv:0};
const scnOf=L=>L.map(o=>o&&!o.ron?mpFoeMe(o.id):-1).filter(i=>i>=0);
const scnAt=(rid,nat)=>mpAct()?mpOthers().filter(i=>{const o=mpMeOff(i);return o&&o.status==='active'&&!o.travel&&!o.marching&&o.location===rid&&(!nat||o.nation===nat);}):[];
const scnTx=h=>{const d=document.createElement('template');d.innerHTML=String(h||'').replace(/<br\s*\/?>/g,'\n');return d.content.textContent.trim().slice(0,700);};
const scnNo=o=>o.ron?-o.ron.rid:o.id,scnLn=t=>esc(String(t||'').slice(0,700)).replace(/\n/g,'<br>');
function scnCast(k,d,to,id){const L=[...new Set(to)].filter(i=>i>=0&&i!==MP.my);if(!mpAct()||!L.length)return;mpFlush();const m={t:'scn',id:id||MP.my+'.'+Date.now()%1e8+'.'+(++SCN.n),k,d};for(const i of L)mpTo(i,m);}

// ---------- 받은 쪽이 그리는 것 ----------
const SCN_K={
  feast(d){const L=(Array.isArray(d.w)?d.w:[]).slice(0,60).map(x=>invOff(+x)).filter(Boolean),h=OFF(+d.h),S=[h,...L].filter(Boolean).slice(0,9),n=G.nations[d.n]?d.n:G.player;
    const img=d.g?EV_DIR+'02_결과삽화/'+(d.f?'02_고을_큰_축제_밤':'03_궁중_외교_연회장')+'.webp':scenePath(n,VOC[d.v]?'temple':'inn');
    return `<div class="fs-w"><div class="fs-img${d.bad?' bad':''}" style="background-image:url(&quot;${encodeURI(img)}&quot;)"><div class="fs-t">${d.bad?'🧪':VOC[d.v]?VOC[d.v].ic:'🎎'} ${scnLn(d.t)}</div><div class="fs-g">${S.map(x=>`<span class="${x.status==='dead'?'dead':''}">${portraitHTML(x,52)}<small>${esc(x.name)}${x.id===G.me?' (나)':''}</small></span>`).join('')}${L.length>8?`<span class="fs-more">외 ${L.length-8}명</span>`:''}</div></div><div class="fs-l">${h?`<p class="small muted">${esc(h.name)} 님이 연 자리에 함께했습니다.</p>`:''}${(Array.isArray(d.l)?d.l:[]).slice(0,6).filter(Boolean).map(x=>`<p>${scnLn(x)}</p>`).join('')}</div></div>`;},
  tour(d){const A=x=>(Array.isArray(x)?x:[]).slice(0,32).map(v=>v==null?null:+v),r=R(+d.rid),T={rid:+d.rid,r0:A(d.r0),round:A(d.round),mi:+d.mi||0,done:!!d.done,log:(Array.isArray(d.log)?d.log:[]).slice(0,40).map(x=>({a:x[0],b:x[1],win:x[2],note:String(x[3]||'').slice(0,40)}))};if(!r||!T.r0.length)return '';
    const nm=id=>{const o=OFF(id);return o?`${esc(o.name)}${id===G.me?' (나)':''} <small class="muted">무${ST(o,'war')}</small>`:'(빈자리)';},l=T.log[T.log.length-1],a=T.round[T.mi*2],b=T.round[T.mi*2+1],mine=!T.done&&(a===G.me||b===G.me);
    return `<h2>${evIc('tourney')} 일기토 대회 <small class="muted">${esc(r.displayName)}</small></h2>${T.done?evScene('tourney'):''}${tourneyBracketHTML(T)}${l?`<p class="small muted">지난 경기: ${nm(l.a)} 대 ${nm(l.b)} → <b>${nm(l.win)}</b> (${esc(l.note)})</p>`:''}${T.done?`<div class="ev-res">${scnLn(d.res)}</div>`:`<div class="tour-cur"><span class="tag gold">${tourRoundName(T.round.length)}</span> ${nm(a)} <b>대</b> ${nm(b)}${mine?' — <b class="green">내 차례입니다</b>':''}</div>`}`;},
  sworn(d){const me=meOf(),o=OFF(+d.o);if(!o)return '';const L=swGroup(o),V=SWORN_VOW[o.swV]||SWORN_VOW.share;return `<h2>🍑 ${esc(cJo(swWord(L),'이','가'))} 되었습니다</h2>${L.includes(me)?swFaces(L,me):`<div class="sw-row">${L.map(x=>`<div>${portraitHTML(x,64)}<b>${esc(x.name)}</b><small class="muted">${x.age}세</small></div>`).join('')}</div>`}<div class="sw-vow" style="text-align:center">“${V.say}”</div><p class="small">${L.includes(me)?'친밀이 크게 오르고, 같은 싸움터에 서면 힘이 나며, 나라가 달라도 서로를 잊지 않습니다.':'하늘에 맹세하는 자리를 곁에서 지켜보았습니다.'}</p>`;},
  ev(d){const D=EV_DEF[d.k],r=R(+d.rid),h=OFF(+d.h);if(!D||!r)return '';return `<h2>${evIc(d.k)} ${esc(d.g&&D.gname?D.gname:D.name)} <small class="muted">${esc(r.displayName)}</small></h2>${evScene(d.k)}${h?`<p class="small muted">${esc(h.name)} 님이 연 자리에 함께했습니다.</p>`:''}<div class="ev-res">${scnLn(d.x)}</div>`;},
  crown(d){const h=OFF(+d.h);if(!h)return '';return `<h2>👑 새 왕이 즉위했다</h2><div class="nd-head">${portraitHTML(h,96)}<div><b style="font-size:19px">${esc(h.name)}${h.id===G.me?' (나)':''}</b><br>${esc(nationName(h.nation))}의 새 왕 · ${h.age}세</div></div><p>${h.id===G.me?'신하들이 뜰에 엎드려 절을 올립니다.':'문무백관이 뜰에 늘어서 새 왕에게 절을 올렸습니다.'}</p>`;}};
const SCN_SND={feast:d=>actSfx(d.bad?'fail':VOC[d.v]?'temple':'banquet'),tour:d=>d.done?actSfx('ok'):sfx('click',{vol:.5}),sworn:()=>sfx('bestow'),ev:()=>actSfx('banquet'),crown:()=>sfx('fanfare')};

// ---------- 띄우기 ----------
const scnBusy=()=>!mpAct()||!!B||!!DEB||!!COUV||!!COUW||!!PL||!!UI.duelOn||!!PN.cur||!!MPD.modal;
function scnGot(m){const id=String(m.id);if(!G||!SCN_K[m.k]||!m.d||typeof m.d!=='object'||SCN.shut.has(id))return;const me=meOf();if(!me||me.status==='dead')return;const s={id,k:m.k,d:m.d};
  if(SCN.cur&&SCN.cur.id===id){SCN.cur.k=s.k;SCN.cur.d=s.d;scnDraw(!scnBusy());return;}const i=SCN.q.findIndex(x=>x.id===id);if(i>=0)SCN.q[i]=s;else if(SCN.q.length<6)SCN.q.push(s);if(!SCN.iv)SCN.iv=setInterval(scnTick,400);scnTick();}
function scnTick(){if(!MP.on||!G)return scnClear();const busy=scnBusy();if(!SCN.cur&&!busy){const s=SCN.q.shift();if(s){s.el=document.createElement('div');s.el.id='scn';document.body.appendChild(s.el);SCN.cur=s;scnDraw(true);}}if(SCN.cur&&SCN.cur.el.hidden!==busy)SCN.cur.el.hidden=busy;if(!SCN.cur&&!SCN.q.length){clearInterval(SCN.iv);SCN.iv=0;}}
function scnDraw(snd){const s=SCN.cur;if(!s)return;let h='';try{h=SCN_K[s.k](s.d);}catch(e){console.error(e);}if(!h)return scnShut();const o=s.el.firstChild,top=o?o.scrollTop:0,going=s.k==='tour'&&!s.d.done;s.el.innerHTML=`<div class="scn-box">${h}<div class="modal-btns"><button class="${going?'':'primary'}" onclick="scnShut()">${going?'그만 보기':'닫기'}</button></div></div>`;if(top)s.el.firstChild.scrollTop=top;if(snd)try{SCN_SND[s.k](s.d);}catch(e){}}
function scnShut(){const s=SCN.cur;if(!s)return;SCN.shut.add(s.id);s.el.remove();SCN.cur=null;refreshAll();scnTick();}
function scnClear(){if(SCN.cur)SCN.cur.el.remove();clearInterval(SCN.iv);SCN.cur=null;SCN.q=[];SCN.iv=0;SCN.shut.clear();}
{const _mg=mpGot;mpGot=function(m,from){if(m&&m.t==='scn'){try{scnGot(m);}catch(e){console.error(e);}return;}return _mg.apply(this,arguments);};const _mc=mpClose;mpClose=function(){scnClear();return _mc.apply(this,arguments);};}

// ---------- 여는 쪽에서 보내기 ----------
// 주막 연회 · 술자리 · 사저 초청 · 궁중/고을 연회 · 큰 불공과 굿
{const _fs=feastShow;feastShow=function(t,who,lines,o){const r=_fs.apply(this,arguments);if(mpAct()){const q=o||{};scnCast('feast',{t:scnTx(t),h:G.me,n:G.player,w:who.filter(Boolean).map(scnNo),g:q.grand?1:0,f:q.fest?1:0,v:q.voc||'',bad:q.bad?1:0,l:q.bad?['술잔이 돈 뒤 자리가 술렁이더니 잔치가 흐트러졌다.']:lines.map(scnTx)},scnOf(who));}return r;};}
// 일기토 대회: 나서는 사람과 그 고을에 있는 사람이 대진표를 함께 본다
{const _tr=tourneyRender;tourneyRender=function(){const r=_tr.apply(this,arguments),T=UI.tour;if(T&&mpAct()){T.sid=T.sid||'tour.'+MP.my+'.'+Date.now()%1e8;scnCast('tour',{rid:T.rid,r0:T.r0,round:T.round,mi:T.mi,done:T.done?1:0,log:T.log.map(l=>[l.a,l.b,l.win,l.note]),res:scnTx(T.result)},[...scnOf(T.all.map(OFF)),...scnAt(T.rid)],T.sid);}return r;};}
{const _ss=swornShow;swornShow=function(me){const r=_ss.apply(this,arguments);if(mpAct())scnCast('sworn',{o:me.id},scnAt(me.location));return r;};}
// 사냥 대회 · 제천 · 축제
{const _er=evRun;evRun=function(k,rid){let at=+rid;if(k==='festival'){const s=$('ev-freg');if(s)at=+s.value;}const r=_er.apply(this,arguments);if(k!=='banquet'&&mpAct()){const e=document.querySelector('#modal-box .ev-res');if(e)scnCast('ev',{k,rid:at,h:G.me,g:evHostRole(rid)==='gov'?1:0,x:scnTx(e.innerHTML)},scnAt(at,k==='festival'?'':G.player));}return r;};}
// 외교 연회: 손님과 도읍에 있는 우리 사람
{const _ed=evDiplo;evDiplo=function(n,t,guests){const r=_ed.apply(this,arguments);if(mpAct()&&n===G.player){const c=capOf(n);scnCast('feast',{t:`${nationName(n)}의 외교 연회`,h:G.me,n,w:guests.map(o=>o.id),g:1,l:[`${cJo(nationName(t),'의','의')} 손님을 맞아 풍악을 울리고 상을 차렸다. 두 나라의 사이가 가까워졌다.`]},[...scnOf(guests),...(c?scnAt(c.id,n):[])]);}return r;};}
// 새 왕의 즉위: 도읍에 있는 사람과 왕이 된 사람
{const _cn=crownNews;crownNews=function(h){if(mpAct()&&h){const c=capOf(h.nation);scnCast('crown',{h:h.id},[...scnOf([h]),...(c?scnAt(c.id,h.nation):[])]);}return _cn.apply(this,arguments);};}
