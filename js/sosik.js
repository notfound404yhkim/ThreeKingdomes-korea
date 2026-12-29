/* ============================================================================
   주막 소문: 천하의 큰일이 사람들 입을 타고 들려오고, 그 가운데 미인 이야기를 따라가 찾는다
   - G.rum [{t 일어난 달, k 갈래, s 소문, rid 어디}]  달마다 지난달과 견주어 적는다 (G.rumS 지난달의 모습). 먼 곳의 소식은 늦게 닿는다
   - o.bqo {rid, t, q} 들은 미인 이야기 · o.bq {nm, st 능력, age, role, base, say, cand [고을], ruled, rid, till, met, try, ob} 찾아 나선 미인
     o.bqn 못 들은 횟수(많을수록 잘 들림) · o.bqt 다음 이야기가 나올 달 · o.rumB 술을 산 달
   ============================================================================ */
const RUM={keep:12,drink:30,ask:20,send:60,cool:6,
  ic:{king:'👑',fall:'🔥',rise:'🚩',take:'⚔',dead:'🕯',ally:'🤝',cal:'⚠',love:'🌙'},
  // 이름난 미인: [이름, 언제부터, 언제까지, 이야기, 나라풍]
  who:[['왕소군',-52,-20,'비파를 타면 날아가던 기러기도 내려앉는다'],['초선',186,205,'달도 부끄러워 구름 뒤로 숨는다'],['채문희',190,235,'한 번 들은 가락을 잊지 않는다'],['대교',192,215,'강 건너까지 이름이 났다'],['관나',246,255,'머리카락이 아홉 자나 되어 땅에 끌린다'],['한씨 처녀',515,535,'높은 산에 봉화를 올려 임을 기다린다'],['선화',595,612,'아이들이 그 이름을 노래로 부른다'],['양옥환',735,756,'꽃도 고개를 숙인다']],
  say:['한번 웃으면 저잣거리가 다 멎는다','우물가에 서면 물 긷던 사람들이 두레박을 놓친다','노래 한 가락에 군사들이 창을 내려놓는다','거문고 소리에 학이 내려앉는다','지나간 자리에 꽃 향기가 사흘을 간다'],
  // 만났을 때의 사정: [이야기, 매력으로, 지략으로, 무력으로]
  ob:[['고을의 세도가가 억지로 데려가려고 집을 에워쌌습니다.',['사람들 앞에서 부당함을 말해 물러나게 한다','cha'],['관아의 문서를 뒤져 세도가의 약점을 잡는다','int'],['무리를 꾸짖고 힘으로 쫓아낸다','war']],
    ['발 너머에서 말합니다. “찾아오는 이는 많으나 마음을 보인 이는 없었습니다.”',['꾸밈없이 속마음을 털어놓는다','cha'],['시 한 수를 지어 답한다','int'],['뜰에서 칼춤을 추어 보인다','war']],
    ['병든 아버지의 빚 때문에 팔려 갈 처지라 합니다.',['빚쟁이를 달래 날짜를 늦춘다','cha'],['빚 문서의 잘못된 셈을 짚어 낸다','int'],['패거리를 이끈 빚쟁이와 맞선다','war']]]};

/* ---------- 큰일을 소문으로 적기 (달마다 한 번, 세상 차례에) ---------- */
function rumShot(){const k={},own=[],al=[],cal=[];for(const n of NATION_IDS){const N=G.nations[n];if(!N||!N.alive||!realNation(n)||N.wander)continue;const x=kingOf(n);k[n]=x?x.id:0;for(const m in N.treaties||{})if(n<m&&N.treaties[m]&&N.treaties[m].type==='동맹')al.push(n+'|'+m);}for(const r of G.regions){own.push(r.owner);if(r.calamity)cal.push(r.id+':'+r.calamity.k);}return {k,own,al,cal,d:G.officers.filter(o=>o.status==='dead').map(o=>o.id)};}
const rumV=(k,L)=>L[nameHash(k+G.turn)%L.length];
function rumDiff(a,b){const L=[],add=(k,s,rid)=>L.push({t:G.turn,k,s,rid:rid||null}),cap=n=>(capOf(n)||{}).id;
  const gone=new Set(Object.keys(a.k).filter(n=>!(n in b.k)));for(const n of gone){const i=a.own.findIndex((o,j)=>o===n&&b.own[j]!==n);add('fall',`${cJo(n,'이','가')} 끝내 무너졌다더군. 백성들은 새 깃발 아래로 흩어졌다지.`,i>=0?G.regions[i].id:null);}
  for(const n in b.k)if(!(n in a.k))add('rise',`새로 ${n}라는 깃발이 올랐다네. 세상이 또 시끄러워지겠어.`,cap(n));
  for(const n in b.k){if(!a.k[n]||a.k[n]===b.k[n]||!b.k[n])continue;const o=OFF(a.k[n]),k=OFF(b.k[n]);if(!k)continue;const s=k.spouse,u=o&&s&&o.spouse&&s.name===o.spouse.name?s.name:null;
    if(u)add('love',`${n}의 ${cJo(u,'이','가')} 한밤중에 ${cJo(k.name,'을','를')} 찾아가 왕으로 세우고 다시 왕후가 되었다네. 쉬쉬하지만 다 아는 이야기지.`,cap(n));else add('king',o&&o.status==='dead'?`${n}의 ${cJo(o.name,'이','가')} 세상을 떠나고 ${cJo(k.name,'이','가')} 뒤를 이었다더군.`:`${n}의 왕이 바뀌었다네. 이제 ${k.name}의 세상이라지.`,cap(n));}
  const T={};b.own.forEach((o,i)=>{const p=a.own[i];if(p&&o!==p&&!gone.has(p)&&realNation(o)&&(o in a.k))(T[o+'|'+p]=T[o+'|'+p]||[]).push(G.regions[i]);});for(const k in T){const [o,p]=k.split('|'),r=T[k];add('take',p==='중립'?`${cJo(o,'이','가')} 주인 없던 ${r.map(x=>x.displayName).join('·')}까지 손에 넣었다네.`:`${cJo(o,'이','가')} ${p}의 ${cJo(r.map(x=>x.displayName).join('·'),'을','를')} 빼앗았다더군. ${rumV(k,['피난민이 줄을 잇는다네.','밤새 불길이 보였다지.','성문이 하루 만에 열렸다네.','곡식 값부터 오르겠어.'])}`,r[0].id);}
  const was=new Set(a.d),kings=new Set(Object.values(a.k));for(const id of b.d){if(was.has(id)||kings.has(id))continue;const o=OFF(id);if(!o||!(fameOf(o)>=80||o.famous||['lead','war','int','pol','cha'].reduce((s,k)=>s+(o.stats[k]||0),0)>=375))continue;add('dead',`${o.nation}의 ${cJo(o.name,'이','가')} 죽었다는군. ${o.role==='책사'?'그만한 꾀주머니가 또 있을까.':'천하가 아까운 장수를 잃었어.'}`,o.location);}
  for(const x of b.al)if(!a.al.includes(x)){const [m,n]=x.split('|');add('ally',`${cJo(m,'과','와')} ${cJo(n,'이','가')} 손을 잡았다지. ${rumV(x,['누굴 치려는 속셈일까.','사신들이 술을 진탕 마셨다네.','언제까지 가려나.','길목이 조용해지면 좋으련만.'])}`,cap(m));}for(const x of a.al)if(!b.al.includes(x)){const [m,n]=x.split('|');if(m in b.k&&n in b.k)add('ally',`${cJo(m,'과','와')} ${n}의 동맹이 깨졌다네. 조만간 무슨 일이 나겠어.`,cap(m));}
  const C={locust:'메뚜기떼가 들판을 새까맣게 덮었다더군.',drought:'비 한 방울 오지 않아 논이 갈라졌다네.',flood:'강이 넘쳐 마을이 통째로 잠겼다더군.',quake:'땅이 흔들려 성벽이 무너졌다네.',plague:'돌림병이 번져 문을 걸어 잠갔다더군. 의원이 모자란다지.'};for(const x of b.cal)if(!a.cal.includes(x)){const [id,k]=x.split(':');add('cal',`${R(+id).displayName}에 ${C[k]||'큰 재난이 닥쳤다더군.'}`,+id);}
  return L;}
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);try{if(worldPass()){const s=rumShot();if(G.rumS){const L=rumDiff(G.rumS,s);G.rum=[...(G.rum||[]),...L].filter(x=>G.turn-x.t<=RUM.keep).slice(-40);}else G.rum=G.rum||[];G.rumS=s;}if(seatPass()){const me=meOf(),q=me&&me.bq;if(q&&q.ron&&!G.ronin.some(p=>p.name===q.ron)){me.bq=null;me.bqt=G.turn+2;logMsg(`🌸 ${cJo(q.nm,'은','는')} 이미 다른 사람을 따라나섰다고 한다.`,'event');}else if(q&&q.till<=G.turn+1){me.bq=null;me.bqt=G.turn+3;logMsg(`🌸 ${q.nm}의 소문이 잠잠해졌다. 다른 곳으로 떠난 모양이다.`,'event');}}}catch(e){console.error(e);}return r;};}
{const _n=newGame;newGame=function(){const r=_n.apply(this,arguments);try{if(G){G.rum=[];G.rumS=rumShot();}}catch(e){console.error(e);}return r;};}
// 지금 이 고을까지 닿은 소문
const rumHere=r=>(G.rum||[]).filter(x=>G.turn-x.t>=Math.floor(Math.min(16,x.rid?hopsBetween(r.id,x.rid,16):4)/5)).sort((a,b)=>b.t-a.t);

/* ---------- 미인 이야기 ---------- */
const bqOf=o=>(o&&o.bq)||null,bqLeft=q=>q.cand.filter(c=>!q.ruled.includes(c));
function bqMake(src){const me=meOf(),pl=huntPlaces(src);let P=pl;if(!isWander()){const own=pl.filter(p=>R(p.id).owner===G.player);if(own.length>=2)P=own;}if(!P.length&&huntHere(src))P=[{id:src,w:1}];if(!P.length)return null;
  const cand=[],n=Math.min(P.length,3+(P.length>4?1:0));let rest=P.slice();while(cand.length<n&&rest.length){const p=huntPick(rest);cand.push(p.id);rest=rest.filter(x=>x!==p);}
  const used=new Set([...G.officers.map(o=>o.name),...G.ronin.map(o=>o.name),...G.officers.filter(o=>o.bq).map(o=>o.bq.nm)]);
  // 재야에 이미 매력 높은 여인이 있으면 그 사람, 이름난 미인이 있는 때면 그 사람, 아니면 새로 짓는다
  const ron=G.ronin.filter(p=>!p.found&&(p.fem!=null?p.fem:isFemSpr(p.sprite))&&p.stats.cha>=80&&p.age>=18&&p.age<=40).sort((a,b)=>b.stats.cha-a.stats.cha)[0],H=RUM.who.filter(w=>G.year>=w[1]&&G.year<=w[2]&&!used.has(w[0]));
  let nm,st,role='책사',age=rint(18,25),say=pick(RUM.say),src0=null;const tough=Math.random()<.22;
  if(ron&&Math.random()<.6){nm=ron.name;st={...ron.stats,cha:Math.max(86,ron.stats.cha)};role=ron.role;age=ron.age;src0=ron.name;}
  else{if(H.length&&Math.random()<.65){const w=pick(H);nm=w[0];say=w[3];}else{const b=isMajor(G.player)?G.player:pick(['고구려','백제','신라']);for(let i=0;i<30&&(!nm||used.has(nm));i++)nm=femName(b);}
    st=tough?{lead:rint(62,80),war:rint(72,88),int:rint(50,72),pol:rint(35,60),cha:rint(86,94)}:{lead:rint(28,50),war:rint(15,38),int:rint(64,88),pol:rint(50,76),cha:rint(90,98)};if(tough){role='장군';say='말 위에서 활을 쏘는 모습에 모두 넋을 잃는다';}}
  return {nm,st,role,age,say,ron:src0,cand:cand.sort((a,b)=>a-b),ruled:[],rid:pick(cand),src,ob:rint(0,RUM.ob.length-1),try:0,face:rint(0,1)};}
function rumDrink(rid){const me=meOf(),r=R(rid);if(!huntHere(rid)||me.rumB===G.turn)return;if(huntPurse(r,G.player)<RUM.drink)return toast(lackMsg('gold'));huntPay(r,G.player,-RUM.drink);buyTax(r,RUM.drink);me.rumB=G.turn;let m='술 한 순배에 사람들의 입이 열렸다.';
  if(!me.bq&&!(me.bqo&&me.bqo.t+2>=G.turn)&&!((me.bqt||0)>G.turn)){const p=.35+(me.bqn||0)*.2+(ST(me,'cha')-60)/400;const q=Math.random()<p&&bqMake(rid);if(q){me.bqo={rid,t:G.turn,q};me.bqn=0;m='술 한 순배가 돌자, 누군가 목소리를 낮추어 미인 이야기를 꺼낸다.';}else me.bqn=(me.bqn||0)+1;}
  toast('🍶 '+m,3500);actSfx('banquet');refreshAll();}
function bqTake(){const me=meOf(),o=me.bqo;if(!o||me.bq)return;me.bq={...o.q,till:G.turn+8};me.bqo=null;logMsg(`🌸 소문 속의 ${cJo(o.q.nm,'을','를')} 찾아 나선다 — ${o.q.cand.map(x=>R(x).displayName).join(' · ')} 가운데 어딘가.`,'big');toast(`🌸 ${cJo(o.q.nm,'을','를')} 찾아 나섭니다. 그 고을 주막에서 수소문하세요`,4500);actSfx('ok');refreshAll();}
async function bqDrop(){const me=meOf(),q=bqOf(me);if(!q||!await sureAsk('🌸 그만 찾기',`${esc(q.nm)} 찾기를 그만둘까요?`,'그만둔다'))return;me.bq=null;me.bqt=G.turn+2;refreshAll();}
function bqRule(q,x){return {...q,ruled:[...q.ruled,x]};}
// 이 고을에서 수소문하기
function bqAsk(rid){const me=meOf(),q=bqOf(me),r=R(rid);if(!q||q.met||!huntHere(rid)||!bqLeft(q).includes(rid))return;if(!selfAct(me))return toast('지금은 움직일 수 없습니다');if(huntPurse(r,G.player)<RUM.ask)return toast(lackMsg('gold'));if(!mgAP())return;huntPay(r,G.player,-RUM.ask);gainExp(me,1,'cha');
  if(rid===q.rid){me.bq={...q,met:1,till:Math.max(q.till,G.turn+4)};logMsg(`🌸 ${r.displayName}에서 마침내 ${cJo(q.nm,'을','를')} 찾았다!`,'big');sfx('fanfare');refreshAll();return bqMeet();}
  me.bq=bqRule(q,rid);const m=`${r.displayName}에는 그런 사람이 없다. “${huntDir(rid,q.rid)}으로 가는 가마를 보았다”고 한다.`;logMsg('🌸 '+m,'event');toast('🌸 '+m,4500);actSfx('fail');refreshAll();}
function bqSend(){const me=meOf(),q=bqOf(me),r=R(me.location||1);if(!q||q.met)return;const w=bqLeft(q).filter(x=>x!==q.rid);if(!w.length)return toast('남은 고을은 한 곳뿐입니다. 직접 가 보세요');if(huntPurse(r,G.player)<RUM.send)return toast(lackMsg('gold'));if(!mgAP())return;huntPay(r,G.player,-RUM.send);const x=pick(w);me.bq=bqRule(q,x);const m=`발 빠른 사람이 돌아왔다 — ${R(x).displayName}에는 없다고 한다.`;logMsg('🌸 '+m,'event');toast('🌸 '+m,4000);actSfx('ok');refreshAll();}
const bqFace=q=>({name:q.nm,fem:true,age:q.age,nation:isMajor(G.player)?G.player:'고구려',role:q.role,stats:q.st,face:{c:FACE_C[baseOf(G.player)]!=null?FACE_C[baseOf(G.player)]:0,i:2,f:q.face}});
const bqOdds=(me,q,k)=>clampN(.3+(ST(me,k)-50)/110+(k==='cha'?.05:0)+q.try*.15+Math.min(.12,fameOf(me)/1500),.12,.95);
function bqMeet(){const me=meOf(),q=bqOf(me);if(!q||!q.met||!huntHere(q.rid))return;const O=RUM.ob[q.ob],no=usesAP(G.player)&&G.nations[G.player].ap<=0,done=q.tT===G.turn,NM={cha:'매력',int:'지력',war:'무력'};
  modal(`<div id="bq-box"><h2>🌸 ${esc(q.nm)}</h2><div class="med-see">${portraitHTML(bqFace(q),120)}<div><p><b>${q.age}세</b> · ${esc(q.say)}는 그 사람입니다.</p><p>${O[0]}</p><p class="small muted">매력 ${q.st.cha} · 지력 ${q.st.int} · 무력 ${q.st.war}</p></div></div><div class="med-rx" style="grid-template-columns:1fr">${[1,2,3].map(i=>`<button ${no||done?'disabled':''} onclick="bqTry('${O[i][1]}')"><b>${O[i][0]}</b><small class="muted">${NM[O[i][1]]} ${ST(me,O[i][1])} · 가능성 ${Math.round(bqOdds(me,q,O[i][1])*100)}% · 행동력 1</small></button>`).join('')}</div>${done?'<p class="small muted">이달에는 이미 물러났습니다. 다음 달에 다시 찾아오면 조금 더 마음을 열 것입니다.</p>':''}<div class="modal-btns"><button onclick="closeModal()">나중에</button></div></div>`);}
function bqTry(k){const me=meOf(),q=bqOf(me);if(!q||!q.met||q.tT===G.turn||!huntHere(q.rid))return;if(!selfAct(me))return toast('지금은 움직일 수 없습니다');if(!mgAP())return;gainExp(me,3,k);if(Math.random()>=bqOdds(me,q,k)){me.bq={...q,try:q.try+1,tT:G.turn,till:Math.max(q.till,G.turn+4)};logMsg(`🌸 ${cJo(q.nm,'은','는')} 아직 마음을 열지 않았다.`,'event');actSfx('fail');refreshAll();return bqMeet();}
  me.bq={...q,ok:1,till:Math.max(q.till,G.turn+4)};actSfx('win');refreshAll();bqChoose();}
const bqWedOk=me=>!isF(me)&&me.age>=18;
function bqChoose(){const me=meOf(),q=bqOf(me);if(!q||!q.ok||!huntHere(q.rid))return;modal(`<div id="bq-box"><h2>🌸 ${cJo(esc(q.nm),'이','가')} 마음을 열었다</h2><div class="med-see">${portraitHTML(bqFace(q),120)}<div><p>“이런 분은 처음 뵙습니다. 앞으로 어찌하면 좋겠습니까?”</p><p class="small muted">통${q.st.lead} 무${q.st.war} 지${q.st.int} 정${q.st.pol} 매${q.st.cha}</p></div></div><div class="med-rx" style="grid-template-columns:1fr"><button onclick="bqEnd('join')"><b>🤝 우리와 함께하자고 한다</b><small class="muted">신하로 맞습니다. 머무는 고을의 민심이 달마다 조금씩 오릅니다</small></button>${bqWedOk(me)?`<button onclick="bqEnd('wed')"><b>💍 청혼한다</b><small class="muted">${me.spouse?`첩으로 맞습니다. ${esc(me.spouse.name)}의 시기가 쌓입니다`:'배우자로 맞습니다'} · 신하로도 함께합니다</small></button>`:''}<button onclick="bqEnd('free')"><b>🍃 바라는 대로 살도록 돕는다</b><small class="muted">명성 +8 · 민심도 +4</small></button></div></div>`);}
function bqEnd(how){const me=meOf(),q=bqOf(me);if(!q||!q.ok||!huntHere(q.rid))return;me.bq=null;me.bqt=G.turn+RUM.cool;closeModal();if(q.ron)G.ronin=G.ronin.filter(p=>p.name!==q.ron);
  if(how==='free'){addFame(me,8,`${cJo(q.nm,'을','를')} 대가 없이 도움`);addPub(me,4);toast(`🍃 ${cJo(q.nm,'이','가')} 깊이 절하고 떠났습니다`,4000);refreshAll();return;}
  const own=R(me.location).owner===G.player||isWander(),o=newOfficer(G.player,{name:q.nm,fem:true,role:q.role,stats:q.st,age:q.age,loyalty:88,location:own?me.location:(capOf(G.player)||{}).id||me.location});o.health=92;o.merit=0;o.beauty=1;o.face=bqFace(q).face;o.busy=true;const rk=!isWander()&&ranksOf(G.player);if(rk&&rk.length)o.rank=rk[rk.length-1].id;skillsOf(o);addBond(me,o,40);
  let m=`🌸 절세가인 ${cJo(o.name,'이','가')} 우리와 함께하게 되었다 (매력 ${q.st.cha}).`;
  if(how==='wed'&&bqWedOk(me)){const first=!me.spouse,w={name:o.name,kind:'match',from:o.id,gid:o.id,off:o.id,born:G.year-o.age,turn:G.turn,persona:personaOf(o),aff:68};linkKin(me,o);if(first)me.spouse=w;else{me.consorts=[...(me.consorts||[]),{...w,rid:null}];me.spouse.jeal=(me.spouse.jeal||0)+18;}o.spouse={name:me.name,kind:'match',from:me.id};o.loyalty=100;m=`💍 ${cJo(me.name,'이','가')} 절세가인 ${cJo(o.name,'을','를')} ${first?mateWord(me):subWord(me)}${first?'로':'으로'} 맞았다. 온 고을이 떠들썩하다.`.replace('본처로','아내로');}
  addFame(me,4,`소문의 미인 ${cJo(o.name,'을','를')} 찾아냄`);logMsg(m,'big');toast(m,5000);sfx('fanfare');refreshAll();officerDetail(o.id);}
// 절세가인이 머무는 고을은 민심이 조금씩 오른다
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);try{if(worldPass())for(const o of G.officers)if(o.beauty&&o.status==='active'&&o.location){const x=R(o.location);if(x&&x.owner===o.nation)x.loyalty=Math.min(100,x.loyalty+.4);}}catch(e){console.error(e);}return r;};}

/* ---------- 화면 ---------- */
function rumHTML(r){const me=meOf();if(!me)return '';const here=huntHere(r.id),L=rumHere(r),open=here&&me.rumB===G.turn,q=bqOf(me),o=here&&!q&&me.bqo&&me.bqo.rid===r.id&&G.turn-me.bqo.t<=2?me.bqo.q:null,S=L.slice(0,open?10:3),ago=t=>G.turn-t<=0?'이달':`${G.turn-t}달 전`;
  let h=`<div class="cmd rum"><h4>👂 떠도는 소문 <span class="small muted">천하의 큰일 · 먼 곳의 소식은 늦게 닿음</span></h4>${S.map(x=>`<div class="rum-r"><span>${RUM.ic[x.k]||'·'}</span><span>“${esc(x.s)}” <small class="muted">${ago(x.t)}</small></span></div>`).join('')||'<p class="small muted">요즘은 큰일이 없는지 다들 날씨 이야기뿐이다.</p>'}${here?`<div class="line"><button ${open||huntPurse(r,G.player)<RUM.drink?'disabled':''} onclick="rumDrink(${r.id})">🍶 ${open?'이달에는 이미 한 잔 샀음':`술 한 순배 돌리기 ${RUM.drink}금`}</button>${open?'':`<small class="muted">${L.length>3?`소문 ${Math.min(10,L.length)-3}개를 더 듣고, `:''}숨은 이야기를 들을 수도 있습니다</small>`}</div>`:''}</div>`;
  if(o)h+=`<div class="cmd rum bq"><h4>🌸 미인 이야기</h4><p>“${o.cand.map(x=>R(x).displayName).join(' · ')} 어딘가에 <b>${esc(o.nm)}</b>${cJo(o.nm,'이라는','라는').slice(o.nm.length)} 사람이 있는데, ${esc(o.say)}더군.”</p><button class="primary" onclick="bqTake()">🌸 찾아 나선다</button> <small class="muted">여덟 달 안에 그 고을 주막에서 수소문합니다</small></div>`;
  if(q){const l=bqLeft(q),at=here&&l.includes(r.id),no=mgNoAP();h+=`<div class="cmd rum bq"><h4>🌸 ${esc(q.nm)} 찾기 <span class="small muted">${q.till-G.turn}달 남음</span></h4><p class="small">“${esc(q.say)}”</p><p>${q.met?`<b>${esc(R(q.rid).displayName)}</b>에 있습니다.`:`있을 만한 곳: ${q.cand.map(x=>q.ruled.includes(x)?`<s class="muted">${esc(R(x).displayName)}</s>`:`<b>${esc(R(x).displayName)}</b>`).join(' · ')}`}</p><div class="line">${q.met?(here&&r.id===q.rid?`<button class="primary" onclick="${q.ok?'bqChoose()':'bqMeet()'}">🌸 만나러 간다</button>`:'<small class="muted">그 고을로 가야 만날 수 있습니다</small>'):`<button class="primary" ${at&&!no?'':'disabled'} onclick="bqAsk(${r.id})">👂 여기서 수소문 ⚡1 · ${RUM.ask}금</button><button ${l.length>1&&!no&&here?'':'disabled'} onclick="bqSend()">🏃 사람을 보내 한 곳 알아보기 ⚡1 · ${RUM.send}금</button>`}<button class="small" onclick="bqDrop()">그만 찾기</button></div>${!q.met&&!at?'<small class="muted">위에 적힌 고을로 가서 그곳 주막에서 수소문하세요.</small>':''}</div>`;}
  return h;}
{const _hi=huntInnHTML;huntInnHTML=function(r){return rumHTML(r)+_hi.apply(this,arguments);};}
{const _od=officerDetail;officerDetail=function(id){const r=_od.apply(this,arguments),o=OFF(id),kv=o&&o.beauty&&document.querySelector('#modal-box .det-head .kv');if(kv)kv.insertAdjacentHTML('beforeend','<span>이름난 까닭</span><span>🌸 절세가인 <small class="muted">머무는 고을 민심 달마다 +0.4</small></span>');return r;};}
