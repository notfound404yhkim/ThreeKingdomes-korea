/* ============================================================
   국가 행사 — 왕(나라)·태수(고을)가 연다
   일기토 대회 · 고을 큰 축제 · 궁중(고을) 연회 · 사냥 대회 · 하늘 제사 · 외교 연회(다른 나라 초청)
   정해진 주기는 없다. 다만 같은 행사를 너무 자주 열면 사람들이 지난번 일을 기억해 효과가 줄어든다.
   ============================================================ */
var EV_DEF={
  tourney:{name:'일기토 대회',ic:'wrestling',period:12,ap:3,king:true,gov:true,desc:'장수들이 일대일로 겨룬다. 참가자 충성↑, 우승자 충성·명성↑. 소문을 듣고 재야 무인이 찾아올 수 있다.'},
  festival:{name:'고을 큰 축제',ic:'population',period:12,ap:2,king:true,gov:true,desc:'그 고을 민심·치안↑, 이웃 우리 고을 민심도 조금↑, 석 달 동안 인구가 조금 더 는다.'},
  banquet:{name:'궁중 연회',gname:'고을 연회',ic:'grandFeast',period:6,ap:1,king:true,gov:true,desc:'이곳에 있는 인물들의 충성↑. 불만이 쌓인 인물은 더 많이 오르고, 딴마음을 품은 자가 마음을 돌리기도 한다.'},
  hunt:{name:'사냥 대회',ic:'target',period:6,ap:2,king:true,gov:true,desc:'이곳 장수들과 사냥을 나간다. 참가자 충성↑, 경험↑. 드물게 다치는 사람도 있다.'},
  heaven:{name:'하늘 제사',ic:'sacrificeSupport',period:12,ap:3,king:true,gov:false,desc:'나라 모든 고을 민심↑. 여섯 달 동안 흉년·재해가 덜 일어난다.'},
  diplo:{name:'외교 연회',ic:'alliance',period:6,ap:2,king:true,gov:false,desc:'다른 나라 사람(왕·장군·책사 누구든, 많이 부를수록 비용↑)을 도읍으로 초청한다. 왕이 오면 관계가 크게 오르고, 신하가 오면 그 사람이 우리에게 호감을 품어 나중에 데려오기 쉬워진다.'}};
// 받침에 맞는 조사 (받침 있으면 a)
const evJo=(w,a,b)=>{w=String(w==null?'':w);const ch=w.charCodeAt(w.length-(w.endsWith(')')&&w.length>2?2:1))-0xAC00;return w+(ch>=0&&ch<11172&&ch%28?a:b);};
// 21_국가행사 그림: 행사 아이콘 · 결과 삽화 · 대진표 두루마리 · 우승 상패
var EV_DIR=ASSET+'21_국가행사/';
var EV_IC={court:'01_국가_행사',tourney:'02_일기토_대회',festival:'03_고을_큰_축제',banquet:'04_궁중_연회',hunt:'05_사냥_대회',heaven:'06_하늘_제사',diplo:'07_외교_연회'};
var EV_SC={tourney:'01_일기토_대회_우승',festival:'02_고을_큰_축제_밤',banquet:'03_궁중_외교_연회장',diplo:'03_궁중_외교_연회장'};
const evPath=p=>encodeURI(EV_DIR+p+'.webp');
const evIc=(k,cls='')=>EV_IC[k]?`<img class="uic evic ${cls}" src="${evPath('01_행사아이콘/'+EV_IC[k])}" alt="" draggable="false">`:'';
const evScene=k=>EV_SC[k]?`<div class="ev-scene" style="background-image:url('${evPath('02_결과삽화/'+EV_SC[k])}')"></div>`:'';
const evSize=n=>1+regionsOf(n).length/25;
function evCost(k,n,r,extra){const s=evSize(n),P=r?r.pop:0;
  switch(k){case 'tourney':return {gold:Math.round(600*s),food:0};
    case 'festival':return {gold:Math.round(200+P/150),food:Math.round(500+P/40)};
    case 'banquet':return {gold:Math.round(400*s),food:Math.round(300*s)};
    case 'hunt':return {gold:Math.round(300*s),food:0};
    case 'heaven':return {gold:Math.round(800*s),food:Math.round(2000*s)};
    case 'diplo':{const e=extra||{},cnt=Math.max(1,e.cnt||1),big=Math.max(0,cnt-4);return {gold:Math.round((250+150*cnt+50*big+(e.king?200:0))*s),food:Math.round((150+100*cnt+40*big+(e.king?150:0))*s)};}}
  return {gold:0,food:0};}
const evKey=(k,n,id)=>k+':'+n+':'+(id==null?'':id);
function evMult(k,n,id){const E=G.events||{},l=E[evKey(k,n,id)];if(l==null)return 1;return clampN((G.turn-l)/EV_DEF[k].period,.25,1);}
function evMark(k,n,id){G.events=G.events||{};G.events[evKey(k,n,id)]=G.turn;}
function evAgo(k,n,id){const l=(G.events||{})[evKey(k,n,id)];return l==null?null:G.turn-l;}
// 내가 이 고을에서 행사를 열 수 있는가 — 왕은 우리 고을 어디서나, 태수는 자기가 맡은 고을에서
function evHostRole(rid){const r=R(rid),me=meOf();if(!r||r.owner!==G.player)return null;if(isKing())return 'king';if(me&&me.status==='active'&&r.governor===me.id&&me.location===rid)return 'gov';return null;}
function evPay(n,rid,c,ap){const N=G.nations[n];
  if(ap&&usesAP(n)&&N.ap<ap)return `행동력이 부족합니다 (${ap} 필요)`;
  const ok=at(rid,()=>{if(N.gold<c.gold)return lackMsg('gold');if(N.food<c.food)return lackMsg('food');N.gold-=c.gold;N.food-=c.food;return '';});
  if(ok)return ok;if(ap&&usesAP(n))N.ap-=ap;return '';}
const evUp=(o,k,v)=>{o[k]=clampN((o[k]||0)+v,0,100);};
// 이 행사에 부를 수 있는 우리 인물 (왕: 나라 전체, 태수: 맡은 고을들)
function evPeople(n,rid,role,wide){const dom=role==='gov'?domainOf(meOf()):null;
  return G.officers.filter(o=>o.nation===n&&o.status==='active'&&!o.travel&&o.location&&R(o.location)&&R(o.location).owner===n&&(wide?(dom?dom.has(o.location):true):o.location===rid));}
const favorOf=(o,n)=>(o&&o.favor&&o.favor[n])||0;

/* ---------- 행사 효과 (플레이어·컴퓨터 같이 씀) ---------- */
function evFestival(n,r,mult,host){const g=12*mult;r.loyalty=clampN(r.loyalty+g,0,100);r.order=clampN(r.order+4*mult,0,100);r.festUntil=G.turn+3;
  let nb=0;for(const id of neighborsOf(r.id)){const q=R(id);if(q.owner===n){q.loyalty=clampN(q.loyalty+3*mult,0,100);nb++;}}
  if(host)gainExp(host,2,'cha');
  return `${r.displayName}에서 큰 축제가 열렸다. 민심 +${g.toFixed(1)}, 치안 +${(4*mult).toFixed(1)}${nb?`, 이웃 고을 ${nb}곳 민심 +${(3*mult).toFixed(1)}`:''}. 석 달 동안 인구가 조금 더 는다.`;}
function evBanquet(n,r,mult,people){let back=0;
  for(const o of people){if(o.king)continue;const low=o.loyalty<50;evUp(o,'loyalty',(6+(low?3:0))*mult);if(o.traitorTo&&Math.random()<.4*mult){o.traitorTo=null;back++;}}
  return `연회에 ${people.length}명이 모였다. 충성 +${(6*mult).toFixed(1)} (불만이 있던 사람은 더)${back?` · ${back}명이 품었던 딴마음을 접었다`:''}.`;}
function evHunt(n,r,mult,people){const hurt=[];
  for(const o of people){if(!o.king)evUp(o,'loyalty',3*mult);gainExp(o,3,expFight(o));if(Math.random()<.05){o.injured=Math.max(o.injured||0,1);o.injSev=o.injSev||1;hurt.push(o.name);}}
  const best=people.slice().sort((a,b)=>ST(b,'war')+ST(b,'lead')*.5+rnd(0,30)-(ST(a,'war')+ST(a,'lead')*.5+rnd(0,30)))[0];if(best&&typeof addFame==='function')addFame(best,3,'사냥 대회에서 가장 큰 짐승을 잡음');
  return `사냥 대회에 ${people.length}명이 나갔다. 충성 +${(3*mult).toFixed(1)}, 경험 +3.${best?` ${evJo(best.name,'이','가')} 가장 큰 짐승을 잡았다.`:''}${hurt.length?` ${evJo(hurt.join('·'),'이','가')} 다쳤다.`:''}`;}
function evHeaven(n,mult){const g=5*mult;for(const r of regionsOf(n))r.loyalty=clampN(r.loyalty+g,0,100);G.nations[n].heavenUntil=G.turn+6;
  return `하늘에 제사를 올렸다. 나라 모든 고을 민심 +${g.toFixed(1)}. 여섯 달 동안 흉년·재해가 덜 일어난다.`;}
// 외교 연회: 손님(왕·장군·책사 누구든 최대 3명). 왕이 오면 관계가 크게, 신하가 오면 그 사람이 우리에게 호감을 품는다
function diploFeastOdds(n,t,guests){const B=G.nations[t],rel=(B.relations&&B.relations[n])||0,king=guests.some(o=>o.king);let p=.6+rel/160-(king?.1:0)-Math.min(.15,Math.max(0,guests.length-1)*.015);if(atWar(n,t))p*=.5;return clampN(p,.08,.95);}
function evDiplo(n,t,guests,mult){const A=G.nations[n],B=G.nations[t],k=kingOf(n);B.relations=B.relations||{};A.relations=A.relations||{};
  const war=atWar(n,t),king=guests.find(o=>o.king),subs=guests.filter(o=>!o.king);
  let g=(king?9+((k?ST(k,'cha'):50)-50)/8:0)+Math.min(3,subs.length)*2.5+Math.max(0,subs.length-3);g*=mult*(war?.5:1);g=Math.round(g*10)/10;
  B.relations[n]=clampN((B.relations[n]||0)+g,-100,100);A.relations[t]=clampN((A.relations[t]||0)+g*.6,-100,100);
  for(const o of subs){o.favor=o.favor||{};o.favor[n]=Math.min(40,(o.favor[n]||0)+12*mult);}
  const who=guests.map(o=>o.king?o.name+'(왕)':o.name).join('·');
  return {g,msg:`${t}의 ${evJo(who,'이','가')} 연회에 왔다. ${evJo(t,'과','와')}의 관계 +${g}${subs.length?` · ${evJo(subs.map(o=>o.name).join('·'),'은','는')} 우리에게 호감을 품었다 (나중에 데려오기가 쉬워짐)`:''}.`};}

/* ---------- 일기토 대회 ---------- */
function tourneyBracket(list){let s=1;while(s<list.length)s*=2;const a=list.slice();while(a.length<s)a.push(null);
  // 강한 사람끼리 첫판에 만나지 않게 (1-8, 4-5, 2-7, 3-6)
  const seedOrder=s===8?[0,7,3,4,1,6,2,5]:s===4?[0,3,1,2]:[0,1];return seedOrder.map(i=>a[i]);}
function tourneyStart(n,rid,ids,role){
  const ppl=ids.map(OFF).filter(Boolean).sort((a,b)=>ST(b,'war')-ST(a,'war'));if(ppl.length<2)return '두 명 이상 골라야 합니다';
  const mult=evMult('tourney',n,role==='gov'?rid:null),c=evCost('tourney',n,R(rid));const err=evPay(n,rid,c,EV_DEF.tourney.ap);if(err)return err;
  evMark('tourney',n,role==='gov'?rid:null);
  const r0=tourneyBracket(ppl).map(o=>o&&o.id);UI.tour={n,rid,role,mult,all:ppl.map(o=>o.id),r0,round:r0.slice(),log:[],rn:1,mi:0,next:[],done:false,auto:false};
  return '';}
const tourRoundName=(len)=>len===2?'결승':len===4?'준결승':len===8?'8강':`${len}강`;
async function tourneyPlay(mode){const T=UI.tour;if(!T||T.done)return;
  const a=T.round[T.mi*2],b=T.round[T.mi*2+1];let win,lose,note='';
  if(a==null||b==null){win=a!=null?a:b;lose=null;note='부전승';}
  else{const A=OFF(a),Bo=OFF(b),me=meOf();const mine=me&&(a===me.id||b===me.id);
    if(T.far){win=T.far.win;lose=win===a?b:a;note=T.far.note;T.far=null;}
    else if(mine&&mode==='self'){const foe=a===me.id?Bo:A;closeModal();const res=await soloDuel(R(T.rid),me,{name:foe.name,role:foe.role,stats:{...foe.stats,war:ST(foe,'war')},sprite:foe.sprite});
      win=res.won?me.id:foe.id;lose=res.won?foe.id:me.id;note='직접 겨룸';}
    else{const r=soloDuelAuto(ST(A,'war'),ST(Bo,'war'));win=r.won?a:b;lose=r.won?b:a;note=`남은 기력 ${Math.round(r.won?r.hp:r.foeHp)}`;}
    gainExp(OFF(win),2,'war');gainExp(OFF(lose),1,'war');}
  T.log.push({rn:tourRoundName(T.round.length),a,b,win,note});T.next.push(win);T.mi++;
  if(T.mi*2>=T.round.length){if(T.next.length===1){T.done=true;tourneyFinish();}else{T.round=T.next;T.next=[];T.mi=0;}}
  tourneyRender();}
function tourneyFinish(){const T=UI.tour,n=T.n,m=T.mult,champ=OFF(T.log[T.log.length-1].win),fin=T.log[T.log.length-1],second=OFF(fin.win===fin.a?fin.b:fin.a);
  for(const id of T.all){const o=OFF(id);if(o&&!o.king)evUp(o,'loyalty',5*m);}
  if(champ){if(!champ.king)evUp(champ,'loyalty',10*m);if(typeof addFame==='function')addFame(champ,10*m,`${R(T.rid).displayName} 일기토 대회 우승`);addMerit(champ,3);}
  if(second&&typeof addFame==='function')addFame(second,4*m,'일기토 대회 준우승');
  let ronin='';if(Math.random()<.35*m){const p=makeRoninNear(T.rid);p.role='장군';p.stats={...p.stats,war:Math.max(p.stats.war||0,rint(70,86))};G.ronin.push(p);ronin=`소문을 듣고 재야 무인 <b>${p.name}</b>(무${p.stats.war})이 ${R(T.rid).displayName}에 찾아왔다 (주막에서 만날 수 있음).`;}
  T.result=`<b>${champ?champ.name:'?'}</b>${champ?evJo(champ.name,'이','가').slice(champ.name.length):''} 우승했다! 참가자 ${T.all.length}명 충성 +${(5*m).toFixed(1)}, 우승자 충성 +${(10*m).toFixed(1)}·명성 +${(10*m).toFixed(1)}.${ronin?'<br>'+ronin:''}`;
  logMsg(`${R(T.rid).displayName}에서 일기토 대회가 열려 ${evJo(champ?champ.name:'','이','가')} 우승했다.`,'big');}
function tourneyBracketHTML(T){const r0=T.r0||T.round;const rounds=[r0];let cur=r0,li=0;
  while(cur.length>1){const nx=[];for(let i=0;i<cur.length;i+=2){const L=T.log[li];if(L&&L.a===cur[i]&&L.b===cur[i+1]){nx.push(L.win);li++;}else nx.push(undefined);}rounds.push(nx);cur=nx;}
  const ri=rounds.findIndex(r=>r.length===T.round.length&&r.every((x,i)=>x===T.round[i]));
  const nm=id=>id===null?'<i>(빈자리)</i>':id===undefined?'<i>?</i>':(o=>o?`${esc(o.name)}<small>무${ST(o,'war')}</small>`:'?')(OFF(id));
  const cols=rounds.slice(0,-1).map((r,k)=>{const ms=[];for(let m=0;m<r.length/2;m++){const a=r[2*m],b=r[2*m+1],w=rounds[k+1][m],now=!T.done&&k===ri&&m===T.mi;
      ms.push(`<div class="tb-m${now?' now':''}"><div class="tb-p${w!==undefined&&w===a&&a!=null?' w':w!==undefined&&a!=null?' l':''}${a===G.me?' me':''}">${nm(a)}</div><div class="tb-p${w!==undefined&&w===b&&b!=null?' w':w!==undefined&&b!=null?' l':''}${b===G.me?' me':''}">${nm(b)}</div></div>`);}
    return `<div class="tb-col"><div class="tb-h">${tourRoundName(r.length)}</div><div class="tb-ms">${ms.join('')}</div></div>`;}).join('');
  const ch=rounds[rounds.length-1][0];
  return `<div class="tour-br" style="background-image:url('${evPath('03_대진표/01_대진표_두루마리')}')">${cols}<div class="tb-col tb-win"><div class="tb-h">우승</div><div class="tb-ms"><div class="tb-champ"><img src="${evPath('03_대진표/02_우승_상패')}" alt=""><div>${ch!==undefined?nm(ch):'?'}</div></div></div></div></div>`;}
function tourneyRender(){const T=UI.tour;if(!T)return;const me=meOf(),nm=id=>{const o=OFF(id);return o?`${esc(o.name)} <small class="muted">무${ST(o,'war')}</small>`:'—';};
  const cur=!T.done&&{a:T.round[T.mi*2],b:T.round[T.mi*2+1]};const mine=cur&&me&&(cur.a===me.id||cur.b===me.id)&&cur.a!=null&&cur.b!=null;
  modal(`<h2>${evIc('tourney')} 일기토 대회 <small class="muted">${R(T.rid).displayName}</small></h2>
    ${T.mult<1?`<p class="small muted">지난 대회가 얼마 되지 않아 효과가 ${Math.round(T.mult*100)}%입니다.</p>`:''}
    ${T.done?evScene('tourney'):''}${tourneyBracketHTML(T)}${T.log.length?`<p class="small muted">지난 경기: ${(l=>`${l.rn} ${l.a!=null?esc(OFF(l.a).name):'(빈자리)'} 대 ${l.b!=null?esc(OFF(l.b).name):'(빈자리)'} → <b>${esc(OFF(l.win).name)}</b> (${l.note})`)(T.log[T.log.length-1])}</p>`:''}
    ${T.done?`<div class="ev-res">${T.result}</div><div class="line"><button class="primary" onclick="UI.tour=null;closeModal();refreshAll()">닫기</button></div>`
      :`<div class="tour-cur"><span class="tag gold">${tourRoundName(T.round.length)}</span> ${cur.a!=null?nm(cur.a):'(빈자리)'} <b>대</b> ${cur.b!=null?nm(cur.b):'(빈자리)'}</div>
      <div class="line">${mine?`<button class="primary" onclick="tourneyPlay('self')">${uic('directCommand')} 직접 겨루기</button><button onclick="tourneyPlay('auto')">맡기기</button>`:`<button class="primary" onclick="tourneyPlay('auto')">다음 경기</button>`}<button onclick="tourneyAll()">끝까지 보기</button></div>`}`);}
async function tourneyAll(){const T=UI.tour,me=meOf();while(T&&!T.done){const a=T.round[T.mi*2],b=T.round[T.mi*2+1];if(me&&(a===me.id||b===me.id)&&a!=null&&b!=null)break;await tourneyPlay('auto');}}

/* ---------- 창 ---------- */
function eventsDialog(rid){const role=evHostRole(rid);if(!role)return toast('이 고을에서는 행사를 열 수 없습니다');const n=G.player,r=R(rid),N=G.nations[n];
  const cap=capOf(n),here=role==='king'?(rid):rid;
  const card=(k,body,btn)=>{const D=EV_DEF[k];const id=k==='festival'?null:(role==='gov'?rid:null);const ago=k==='festival'||k==='diplo'?null:evAgo(k,n,id),m=k==='festival'||k==='diplo'?1:evMult(k,n,id);
    return `<div class="ev-card"><div class="ev-ic">${evIc(k)}</div><div class="ev-b"><h4>${role==='gov'&&D.gname?D.gname:D.name} <small class="muted">행동력 ${D.ap}</small></h4><p class="small">${D.desc}</p>${body||''}
      ${ago!=null?`<p class="small ${m<1?'warn':'muted'}">지난번 ${ago}달 전${m<1?` — 사람들이 아직 기억해 효과 ${Math.round(m*100)}%`:''}</p>`:''}<div class="line">${btn}</div></div></div>`;};
  const costTxt=c=>`<span class="ev-cost">금전 ${fmt(c.gold)}${c.food?` · 식량 ${fmt(c.food)}`:''}</span>`;
  const stock=at(rid,()=>`<span class="muted small">${r.displayName} 창고: 금전 ${fmt(N.gold)} · 식량 ${fmt(N.food)} · 행동력 ${N.ap}</span>`);
  const myRegs=role==='king'?regionsOf(n):[...domainOf(meOf())].map(R).filter(q=>q.owner===n);
  const fSel=`<select id="ev-freg">${myRegs.map(q=>`<option value="${q.id}"${q.id===rid?' selected':''}>${q.displayName} (민심 ${Math.round(q.loyalty)})</option>`).join('')}</select>`;
  const here0=evPeople(n,rid,role,false),wide=evPeople(n,rid,role,true);
  let h=`<h2>${evIc('court')} ${role==='king'?'국가 행사':'고을 행사'} <small class="muted">${r.displayName}</small></h2><p class="small muted">${role==='king'?'왕이 나라의 큰 행사를 엽니다.':'태수가 맡은 고을에서 행사를 엽니다.'} 너무 자주 열면 효과가 줄어듭니다.</p>${stock}<div class="ev-grid">`;
  h+=card('tourney',`<p class="small">${costTxt(evCost('tourney',n,r))} · 참가할 수 있는 장수 ${wide.length}명</p>`,`<button class="primary" onclick="tourneyPickUI(${rid})" ${wide.length<2?'disabled':''}>참가자 고르기</button>`);
  {const fr=R(+((UI.evFreg&&myRegs.some(q=>q.id===UI.evFreg))?UI.evFreg:rid));const m=evMult('festival',n,fr.id),ago=evAgo('festival',n,fr.id);
    h+=card('festival',`<p class="small">고을: ${fSel}</p><p class="small" id="ev-fcost">${costTxt(evCost('festival',n,fr))}${ago!=null?` · 이 고을 지난 축제 ${ago}달 전${m<1?` (효과 ${Math.round(m*100)}%)`:''}`:''}</p>`,`<button class="primary" onclick="evRun('festival',${rid})">축제 열기</button>`);}
  h+=card('banquet',`<p class="small">${costTxt(evCost('banquet',n,r))} · 이곳 인물 ${here0.length}명</p>`,`<button class="primary" onclick="evRun('banquet',${rid})" ${here0.length?'':'disabled'}>연회 열기</button>`);
  h+=card('hunt',`<p class="small">${costTxt(evCost('hunt',n,r))} · 이곳 장수 ${here0.filter(o=>!o.king).length}명</p>`,`<button class="primary" onclick="evRun('hunt',${rid})" ${here0.length?'':'disabled'}>사냥 나가기</button>`);
  if(role==='king'){h+=card('heaven',`<p class="small">${costTxt(evCost('heaven',n,r))} · 고을 ${regionsOf(n).length}곳</p>`,`<button class="primary" onclick="evRun('heaven',${rid})">제사 올리기</button>`);
    h+=card('diplo','',`<button class="primary" onclick="diploFeastUI(${cap?cap.id:rid})">초청할 나라 고르기</button>`);}
  h+=`</div><div class="line"><button onclick="closeModal()">닫기</button></div>`;
  modal(h,box=>{const s=box.querySelector('#ev-freg');if(s)s.onchange=()=>{UI.evFreg=+s.value;eventsDialog(rid);};});}
function evRun(k,rid){const role=evHostRole(rid);if(!role)return;const n=G.player,me=meOf();let r=R(rid),msg='';
  if(k==='festival'){const s=$('ev-freg');if(s)r=R(+s.value);if(!r||r.owner!==n)return;const m=evMult('festival',n,r.id);const err=evPay(n,r.id,evCost('festival',n,r),EV_DEF.festival.ap);if(err)return toast(err);evMark('festival',n,r.id);msg=evFestival(n,r,m,me);}
  else{const id=role==='gov'?rid:null,m=evMult(k,n,id),c=evCost(k,n,r);
    const ppl=evPeople(n,rid,role,false);if((k==='banquet'||k==='hunt')&&!ppl.length)return toast('이곳에 인물이 없습니다');
    const err=evPay(n,rid,c,EV_DEF[k].ap);if(err)return toast(err);evMark(k,n,id);
    if(k==='banquet')msg=evBanquet(n,r,m,ppl);else if(k==='hunt')msg=evHunt(n,r,m,ppl);else if(k==='heaven')msg=evHeaven(n,m);}
  if(me&&typeof addFame==='function')addFame(me,k==='heaven'?3:1,`${evJo(EV_DEF[k].name,'을','를')} 엶`);
  logMsg(msg,'big');refreshAll();modal(`<h2>${evIc(k)} ${role==='gov'&&EV_DEF[k].gname?EV_DEF[k].gname:EV_DEF[k].name}</h2>${evScene(k)}<div class="ev-res">${msg}</div><div class="line"><button class="primary" onclick="eventsDialog(${rid})">행사 목록</button><button onclick="closeModal()">닫기</button></div>`);}
// 남는 자리: 장수들이 스스로 나설지 정한다 (바쁘거나 마음이 없으면 빠진다)
function tourneyVolunteers(pool,slots){const came=[],skip=[];
  const cand=pool.filter(o=>!aplFar(o)).map(o=>{const r=R(o.location);let why=null,p=.35+(ST(o,'war')-60)/70+(o.loyalty-60)/200+((o.fame||0)/400);
    if(o.marching)why='출정 중';else if(o.travel)why='길을 떠나 있음';else if(o.busy)why='맡은 일이 바쁨';
    else if(r&&r.governor===o.id&&(r.order<40||r.loyalty<35))why='고을이 어지러워 자리를 비울 수 없음';
    else if(ST(o,'war')<45&&Math.random()<.8)why='무예에 자신이 없음';
    return {o,why,p:clampN(p,.05,.95)};});
  for(const c of cand.sort((x,y)=>y.p-x.p)){if(c.why){skip.push([c.o,c.why]);continue;}if(came.length<slots&&Math.random()<c.p)came.push(c.o);else if(came.length<slots)skip.push([c.o,'나서지 않음']);}
  return {came,skip};}
function tourneyPickUI(rid){const role=evHostRole(rid);if(!role)return;const n=G.player,ppl=evPeople(n,rid,role,true).filter(o=>!(o.injured>0)).sort((a,b)=>ST(b,'war')-ST(a,'war'));
  const m=evMult('tourney',n,role==='gov'?rid:null);const size=UI.tourSize||8;
  modal(`<h2>${evIc('tourney')} 일기토 대회 — 참가자</h2>
    <div class="line"><b>인원</b> ${[4,8].map(k=>`<button class="small ${k===size?'primary':''}" data-sz="${k}">${k}명</button>`).join('')}
      <small class="muted">비용 금전 ${fmt(evCost('tourney',n,R(rid)).gold)} · 행동력 ${EV_DEF.tourney.ap}${m<1?` · 지난 대회가 얼마 안 되어 효과 ${Math.round(m*100)}%`:''}</small></div>
    <p class="small muted">꼭 부를 사람만 고르세요. 남는 자리는 장수들이 스스로 나서고, 바쁘거나 마음이 없는 사람은 빠집니다.</p>
    <div class="ev-pick">${ppl.map(o=>`<label class="ev-p"><input type="checkbox" value="${o.id}"> <b>${aplTag(o)}</b>${o.id===G.me?' <span class="tag gold">나</span>':''} <small class="muted">${R(o.location).displayName} · 무${ST(o,'war')}${o.marching?' · 출정 중':o.travel?' · 길 위':''}</small></label>`).join('')}</div>
    <div class="line"><span id="ev-pn" class="small muted"></span><button class="primary" id="ev-go">대회 열기</button><button onclick="eventsDialog(${rid})">뒤로</button></div>`,box=>{
      const cbs=[...box.querySelectorAll('.ev-pick input')],upd=()=>{const k=cbs.filter(c=>c.checked).length;box.querySelector('#ev-pn').textContent=`부름 ${k}명 · 스스로 나설 자리 ${size-k}`;cbs.forEach(c=>c.disabled=!c.checked&&k>=size);};
      cbs.forEach(c=>c.onchange=upd);upd();
      box.querySelectorAll('[data-sz]').forEach(b=>b.onclick=()=>{UI.tourSize=+b.dataset.sz;tourneyPickUI(rid);});
      box.querySelector('#ev-go').onclick=async()=>{const inv=await tourAsk(cbs.filter(c=>c.checked).map(c=>+c.value),rid);if(!inv)return closeModal();const pool=ppl.filter(o=>!inv.includes(o.id)&&o.id!==G.me);
        const v=tourneyVolunteers(pool,size-inv.length);const ids=inv.concat(v.came.map(o=>o.id));if(ids.length<2){tourneyPickUI(rid);return toast('나설 사람이 모자랍니다 — 몇 명을 직접 불러 주세요');}
        const err=tourneyStart(n,rid,ids,role);if(err)return toast(err);
        const busy=v.skip.filter(([o,w])=>w!=='나서지 않음'&&w!=='무예에 자신이 없음');
        const note=`🏆 일기토 대회 참가 — 부름 ${inv.length}명${v.came.length?`, 스스로 나섬: ${v.came.map(o=>o.name).join('·')}`:''}${busy.length?` · 불참: ${busy.slice(0,4).map(([o,w])=>`${o.name}(${w})`).join(', ')}${busy.length>4?` 외 ${busy.length-4}명`:''}`:''}${ids.length<size?` · ${size-ids.length}자리는 비어 부전승`:''}`;
        logMsg(note,'event');toast(note,5000);refreshAll();tourneyRender();};});}
function diploFeastUI(rid){const n=G.player,cap=capOf(n);const ts=Object.keys(G.nations).filter(t=>t!==n&&G.nations[t].alive&&!G.nations[t].raider&&kingOf(t));
  const t=UI.dfT&&ts.includes(UI.dfT)?UI.dfT:ts[0];if(!t)return toast('초청할 나라가 없습니다');
  const kg=kingOf(t),rest=officersOf(t).filter(o=>o.status==='active'&&!o.king).sort((a,b)=>(b.famous?1:0)-(a.famous?1:0)||ST(b,'war')+ST(b,'int')-ST(a,'war')-ST(a,'int'));
  const theirs=(kg&&kg.status==='active'?[kg]:[]).concat(rest);
  if(!UI.dfSel||UI.dfSelT!==t){UI.dfSel=kg?[kg.id]:[];UI.dfSelT=t;}
  const sel=new Set(UI.dfSel.filter(id=>theirs.some(o=>o.id===id))),guests=[...sel].map(OFF);
  const c=evCost('diplo',n,cap,{king:guests.some(o=>o.king),cnt:guests.length});const rel=(G.nations[t].relations||{})[n]||0;const m=evMult('diplo',n,t),ago=evAgo('diplo',n,t);
  modal(`<h2>${evIc('diplo')} 외교 연회</h2><p class="small muted">다른 나라 사람을 도읍 ${cap.displayName}으로 초청합니다. 손님은 왕·장군·책사 누구든 몇 명이든 함께 부를 수 있고, 많이 부를수록 비용이 늘어납니다(다섯 번째 손님부터는 한 명당 더 비쌈). 왕이 오면 두 나라 사이가 크게 좋아지고, 신하가 오면 그 사람이 우리에게 호감을 품어 나중에 데려오기 쉬워집니다. 상대가 거절하면 행동력만 씁니다.</p>
    <div class="line">초청할 나라 <select id="df-t">${ts.map(x=>`<option${x===t?' selected':''}>${x}</option>`).join('')}</select> <small class="muted">관계 ${Math.round(rel)}${atWar(n,t)?' · 전쟁 중(받아들일 확률·효과 절반)':''}</small></div>
    <h4 style="margin:8px 0 2px">손님 고르기 <small class="muted">${sel.size}명 골랐음</small> <button class="tiny" id="df-all">모두</button> <button class="tiny" id="df-none">없음</button></h4>
    <div class="ev-pick">${theirs.map(o=>`<label class="ev-p"><input type="checkbox" value="${o.id}" ${sel.has(o.id)?'checked':''}> <b>${esc(o.name)}</b> ${o.king?'<span class="tag gold">왕</span>':`<span class="tag">${o.role}</span>`} <small class="muted">통${ST(o,'lead')} 무${ST(o,'war')} 지${ST(o,'int')} 매${ST(o,'cha')}${favorOf(o,n)?` · 호감 ${Math.round(favorOf(o,n))}`:''}</small></label>`).join('')||'<p class="small muted">부를 사람이 없습니다.</p>'}</div>
    <p class="small">비용 금전 ${fmt(c.gold)} · 식량 ${fmt(c.food)} · 행동력 ${EV_DEF.diplo.ap} · 받아들일 확률 약 ${Math.round(diploFeastOdds(n,t,guests)*100)}%${ago!=null?` · 이 나라 지난 연회 ${ago}달 전${m<1?` (효과 ${Math.round(m*100)}%)`:''}`:''}</p>
    <div class="line"><button class="primary" id="df-go" ${sel.size?'':'disabled'}>초청하기</button><button onclick="eventsDialog(${rid})">뒤로</button></div>`,box=>{
      box.querySelector('#df-t').onchange=e=>{UI.dfT=e.target.value;diploFeastUI(rid);};
      box.querySelector('#df-all').onclick=()=>{UI.dfSel=theirs.map(o=>o.id);diploFeastUI(rid);};box.querySelector('#df-none').onclick=()=>{UI.dfSel=[];diploFeastUI(rid);};
      box.querySelectorAll('.ev-pick input').forEach(cb=>cb.onchange=()=>{const s2=new Set(UI.dfSel||[]);cb.checked?s2.add(+cb.value):s2.delete(+cb.value);UI.dfSel=[...s2];diploFeastUI(rid);});
      box.querySelector('#df-go').onclick=()=>{UI.dfT=t;const N=G.nations[n];if(usesAP(n)&&N.ap<EV_DEF.diplo.ap)return toast('행동력이 부족합니다');
        if(Math.random()>=diploFeastOdds(n,t,guests)){if(usesAP(n))N.ap-=EV_DEF.diplo.ap;logMsg(`${evJo(t,'이','가')} 우리의 연회 초청를 사양했다.`);refreshAll();return modal(`<h2>${evIc('diplo')} 외교 연회</h2><div class="ev-res">${evJo(t,'이','가')} 초청를 사양했다. (행동력 ${EV_DEF.diplo.ap} 씀, 금전·식량은 그대로)</div><div class="line"><button onclick="diploFeastUI(${rid})">다시</button><button onclick="closeModal()">닫기</button></div>`);}
        const err=evPay(n,cap.id,c,EV_DEF.diplo.ap);if(err)return toast(err);evMark('diplo',n,t);const res=evDiplo(n,t,guests,m);
        if(meOf()&&typeof addFame==='function')addFame(meOf(),1,`${evJo(t,'을','를')} 연회로 맞이함`);logMsg(res.msg,'big');UI.dfSel=null;refreshAll();
        modal(`<h2>${evIc('diplo')} 외교 연회</h2>${evScene('diplo')}<div class="ev-res">${res.msg}</div><div class="line"><button class="primary" onclick="eventsDialog(${rid})">행사 목록</button><button onclick="closeModal()">닫기</button></div>`);};});}

/* ---------- 컴퓨터 왕·태수도 행사를 연다 (달이 바뀔 때) ---------- */
function aiEventsMonth(){if(!G)return;
  for(const n of MPX.pass?turnNations():Object.keys(G.nations)){const N=G.nations[n];if(!N.alive||N.raider||!kingOf(n))continue;const regs=regionsOf(n);if(!regs.length)continue;
    if(n===G.player){// 우리 나라의 다른 태수들: 맡은 고을이 넉넉하고 민심이 낮으면 스스로 축제를 연다
      for(const r of regs){const gv=r.governor&&OFF(r.governor);if(!gv||gv.id===G.me||gv.king||gv.status!=='active')continue;
        const c=evCost('festival',n,r);if(r.loyalty<50&&(r.gold||0)>c.gold*3&&(r.food||0)>c.food*4&&evMult('festival',n,r.id)>=1&&Math.random()<.08){
          at(r.id,()=>{N.gold-=c.gold;N.food-=c.food;});evMark('festival',n,r.id);logMsg(`${r.displayName}의 태수 ${evJo(gv.name,'이','가')} 고을 큰 축제를 열었다 (금전 ${fmt(c.gold)}·식량 ${fmt(c.food)}). `+evFestival(n,r,1,gv).replace(/^.*?열렸다\. /,''));}}
      continue;}
    const cap=capOf(n),gold=N.gold;if(!cap)continue;
    // 민심이 낮은 고을에 축제
    const low=regs.slice().sort((a,b)=>a.loyalty-b.loyalty)[0];
    if(low&&low.loyalty<45&&gold>2000&&evMult('festival',n,low.id)>=1&&Math.random()<.15){const c=evCost('festival',n,low);if(N.food>c.food*3){at(low.id,()=>{N.gold-=c.gold;N.food-=c.food;});evMark('festival',n,low.id);evFestival(n,low,1,null);}}
    // 신하들 충성이 낮으면 연회
    const offs=officersOf(n).filter(o=>o.status==='active'&&!o.king);const avg=offs.length?offs.reduce((a,o)=>a+o.loyalty,0)/offs.length:100;
    if(avg<60&&gold>1500&&evMult('banquet',n,null)>=1&&Math.random()<.15){const c=evCost('banquet',n,cap);at(cap.id,()=>{N.gold-=c.gold;N.food-=c.food;});evMark('banquet',n,null);evBanquet(n,cap,1,offs.filter(o=>o.location===cap.id));}
    // 부자 나라는 가끔 일기토 대회
    if(gold>3500&&offs.length>=4&&evMult('tourney',n,null)>=1&&Math.random()<.04){const c=evCost('tourney',n,cap);at(cap.id,()=>{N.gold-=c.gold;});evMark('tourney',n,null);
      let ps=offs.slice().sort((a,b)=>ST(b,'war')-ST(a,'war')).slice(0,8);while(ps.length>1){const nx=[];for(let i=0;i<ps.length;i+=2){if(!ps[i+1]){nx.push(ps[i]);continue;}const r=soloDuelAuto(ST(ps[i],'war'),ST(ps[i+1],'war'));nx.push(r.won?ps[i]:ps[i+1]);}ps=nx;}
      for(const o of offs.slice(0,8))evUp(o,'loyalty',5);const ch=ps[0];if(ch){evUp(ch,'loyalty',10);if(typeof addFame==='function')addFame(ch,10,`${n} 일기토 대회 우승`);logMsg(`${n}의 ${cap.displayName}에서 일기토 대회가 열려 ${evJo(ch.name,'이','가')} 우승했다.`);}}
    // 다른 나라와 사이를 좋게 하려고 외교 연회 (우리를 부르기도 한다)
    if(gold>2500&&Math.random()<.05){const ts=Object.keys(G.nations).filter(t=>t!==n&&G.nations[t].alive&&!G.nations[t].raider&&kingOf(t)&&!atWar(n,t)&&((G.nations[t].relations||{})[n]||0)>-30&&evMult('diplo',n,t)>=1);
      const t=ts.length?pick(ts):null;if(t){const kg=kingOf(t);const c=evCost('diplo',n,cap,{king:true,cnt:1});at(cap.id,()=>{N.gold-=c.gold;N.food-=c.food;});evMark('diplo',n,t);const res=evDiplo(n,t,[kg],1);
        if(isHuman(t))logTo(t,`${evJo(n,'이','가')} 우리 왕을 연회에 초청했다. ${evJo(n,'과','와')}의 관계 +${res.g}.`,'big');}}}}
// 하늘 제사: 재해가 덜 일어난다 (절반은 막힘)
if(typeof calamity==='function'){const _cal=calamity;calamity=function(r,k){const N=r&&G.nations[r.owner];if(N&&N.heavenUntil>G.turn&&Math.random()<.5)return;return _cal.apply(this,arguments);};}
if(typeof endTurn==='function'){const _et=endTurn;endTurn=async function(){const res=await _et.apply(this,arguments);try{mstep(aiEventsMonth);}catch(e){console.error(e);}try{if(typeof courtMonthly==='function'){mstep(courtMonthly);wstep(assassinMonthly);sstep(jealousyMonthly);sstep(partiesMonthly);mstep(unrestMonthly);}}catch(e){console.error(e);}try{if(typeof wedMonthly==='function'){wstep(wedMonthly);wstep(aiWedMonth);}}catch(e){console.error(e);}try{if(typeof aiFoundRename==='function')wstep(aiFoundRename);if(typeof aiWanderMonth==='function')wstep(aiWanderMonth);}catch(e){console.error(e);}return res;};}
