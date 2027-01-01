/* ============================================================================
   궁중의 파벌: 왕자들의 시기와 묘략 (기원전 40·37년 부여) · 여섯 그림자 (1895년 한성)
   - G.cf = {s 시나리오, f:{열쇠:{m:[인물], coh 결속, sus 의심}}, plan:{열쇠:{a,to,who}}, amb:{열쇠:{by,until}}, mole:{'나>남':달}, wu:{인물:{열쇠:달}}, lean:{인물:열쇠}, pr 큰 꾀가 익은 정도, log:[{t,s}]}
   - 컴퓨터 파벌은 한 달 먼저 꾀를 정한다. 내통이 있거나(유화의 귀띔 등) 미리 알면 매복으로 뒤집을 수 있다
   - 유저는 어느 파벌의 사람이면 그 파벌로, 아니면 한쪽을 골라 들어가서 제 돈과 행동력으로 꾀를 쓴다
   - 시나리오마다 다른 것(사냥 대결·마구간·탈출, 밤의 습격)은 eraplus4.js
   ============================================================================ */
MP_SHARED.add('cf');
const CQ_ACT={sow:{n:'이간질',ic:'🗣',g:80,p:.46,d:'안에서 서로를 헐뜯게 해 결속을 떨어뜨린다. 결속이 낮으면 꾀가 자꾸 어그러진다'},lie:{n:'역정보',ic:'📜',g:100,p:.46,d:'거짓 편지를 흘려 임금의 의심을 키운다. 의심이 차면 꾸중·좌천·유배를 당한다'},
  amb:{n:'매복',ic:'🗡',g:120,d:'석 달 동안 그쪽의 꾀를 기다렸다가 뒤집는다. 걸리면 결속이 무너지고 측근이 떠난다'},mole:{n:'내통 포섭',ic:'🤝',g:150,p:.36,d:'여섯 달 동안 그쪽이 다음 달에 무엇을 꾸미는지 미리 안다'}};
const CQ_PLAN={lie:'모함',sow:'이간질',lure:'회유',kill:'자객',stable:'좌천 상소',prize:'큰 꾀를 재촉'};
const CQ_DEF={
  bc40:{n:'부여',t:'일곱 왕자와 주몽',prize:'세자 책봉',pr:30,f:[
    {k:'king',n:'군주파',ic:'👑',d:'금와왕과 막내 갈사. 다툼을 말리고 지나친 쪽을 꾸짖는다',m:['금와왕','갈사','아란불'],acts:[],foe:[]},
    {k:'hard',n:'대소·영포 강경파',ic:'⚔',d:'주몽을 몰아내고 하루빨리 세자 자리를 굳히려 한다',m:['대소','영포','해지','해무','나로','마우령'],acts:['lie','stable','kill','sow','lure','prize'],foe:['ju','king']},
    {k:'ju',n:'주몽 독립파',ic:'🏹',d:'몸을 지키며 힘을 모아 부여를 떠날 때를 기다린다',m:['고주몽','유화','오이','마리','협보','예씨 부인'],acts:['sow','lie','amb'],foe:['hard']},
    {k:'gray',n:'회색지대',ic:'🎲',gray:1,d:'사냥과 술에 빠진 왕자와 바람 부는 쪽에 붙는 왕자',m:['해랑','해솔'],acts:[],foe:[]}]},
  bc37:{n:'부여',t:'일곱 왕자',prize:'세자 책봉',pr:45,f:[
    {k:'king',n:'군주파',ic:'👑',d:'금와왕과 막내 갈사. 남쪽의 주몽과도 다투지 말자고 한다',m:['금와왕','갈사','아란불'],acts:['sow','lie'],foe:['hard']},
    {k:'hard',n:'대소·영포 강경파',ic:'⚔',d:'맏이 대소의 권세와 영포의 성급함이 손을 잡았다. 달아난 주몽을 잊지 못한다',m:['대소','영포','해지','해무','나로','마우령'],acts:['lie','sow','lure','prize','far'],foe:['king']},
    {k:'gray',n:'회색지대',ic:'🎲',gray:1,d:'사냥과 술에 빠진 왕자와 바람 부는 쪽에 붙는 왕자',m:['해랑','해솔'],acts:[],foe:[]}]},
  s1895:{n:'조선',t:'여섯 그림자',prize:'여우 사냥',pr:30,f:[
    {k:'king',n:'왕실·조정',ic:'👑',d:'왕좌와 밀서를 쥔 고종, 열강 사이를 오가는 명성황후와 궁성을 지키는 사람들',m:['명성황후','고종','민영환','심상훈','현흥택','홍계훈','이범진','엄상궁'],acts:['lie','sow'],foe:['jp','un']},
    {k:'un',n:'운현궁',ic:'🏯',d:'왕권을 되돌리려는 대원군과 손자 이준용. 누구의 손이든 잡을 수 있다',m:['흥선대원군','이준용','안경수','권영진'],acts:['lie','lure','sow'],foe:['king','cab']},
    {k:'jp',n:'일본 공사관',ic:'🎌',d:'기습을 꾸미는 미우라와 책사 오카모토. 이노우에는 이권과 흥정을 말한다',m:['미우라 고로','오카모토 류노스케','우치다 사다쓰치','구스노세 기치오','구로다 겐지','이노우에 가오루','우범선','이두황'],acts:['prize','prize','lie','sow','lure','kill'],foe:['king','pow']},
    {k:'qing',n:'청의 잔영',ic:'🐉',d:'물러난 위안스카이와 국경의 군사, 한성에 남은 상단의 돈줄',m:['위안스카이','섭사성','담걸생','탕사오이'],acts:['sow','lie'],foe:['jp']},
    {k:'cab',n:'개화 내각',ic:'📘',gray:1,d:'개혁의 틀을 쥔 김홍집의 내각. 힘의 균형을 따라 기운다',m:['김홍집','박영효','어윤중','유길준','이완용'],acts:['lie'],foe:['un']},
    {k:'pow',n:'열강 공관',ic:'🌐',d:'러시아의 베베르, 미국의 실, 영국의 조던. 보는 눈이 많을수록 밤은 늦게 온다',m:['카를 베베르','존 실','조던','호러스 알렌','사바틴'],acts:['sow'],foe:['jp']}]}};
const cqD=()=>{const c=typeof G!=='undefined'&&G&&G.cf;return c&&CQ_DEF[c.s]&&realNation(CQ_DEF[c.s].n)?CQ_DEF[c.s]:null;};
const cqFD=k=>CQ_DEF[G.cf.s].f.find(x=>x.k===k),cqAl=k=>G.cf.f[k].m.map(OFF).filter(o=>o&&o.status==='active'),cqLead=k=>cqAl(k)[0]||null;
const cqOf=id=>{const D=cqD();if(!D)return null;const f=D.f.find(x=>G.cf.f[x.k].m.includes(id));return f?f.k:null;};
const cqRaw=k=>cqAl(k).reduce((a,o)=>a+(ST(o,'lead')+ST(o,'int')+ST(o,'pol')+ST(o,'cha'))/40+(o.king?8:0),0)*(.5+G.cf.f[k].coh/200);
const cqShare=k=>{const D=cqD();let s=0;for(const f of D.f)s+=cqRaw(f.k);return s?Math.round(cqRaw(k)/s*100):0;};
const cqHum=k=>cqAl(k).some(o=>isMeAny(o.id)),cqLog=s=>{G.cf.log=[{t:`${scenYear(G.year)} ${G.month}월`,s},...(G.cf.log||[])].slice(0,14);};
const cqTell=(k,s,kind)=>pactLog(cqAl(k),s,kind);
// 그 나라 사람과 파벌에 든 유저에게 알린다
const cqSay=(s,kind)=>{const D=cqD();cqLog(s);logTo(D.n,s,kind);for(const f of D.f)for(const o of cqAl(f.k))if(isMeAny(o.id)&&o.nation!==D.n)pactLog([o],s,kind);};
const cqMole=(a,b)=>(G.cf.mole||{})[a+'>'+b]>G.turn;
const cqCoh=(k,v)=>{const f=G.cf.f[k];f.coh=Math.round(clampN(f.coh+v,0,100));},cqSus=(k,v)=>{const f=G.cf.f[k];f.sus=Math.round(clampN(f.sus+v,0,100));};
const cqMove=(id,to)=>{for(const k in G.cf.f)G.cf.f[k].m=G.cf.f[k].m.filter(i=>i!==id);if(to){G.cf.f[to].m=[...G.cf.f[to].m,id];if(G.cf.lean)delete G.cf.lean[id];}};
const cqLean=(a,b)=>Object.values(G.cf.lean||{}).filter(x=>x===a).length*.06-Object.values(G.cf.lean||{}).filter(x=>x===b).length*.06;
function cqOdds(o,a,b,act){const t=cqAl(b).slice().sort((x,y)=>ST(y,'int')-ST(x,'int'))[0];return clampN((CQ_ACT[act].p||1)+(ST(o,'int')-(t?ST(t,'int'):50))/230+(70-G.cf.f[b].coh)/260+cqLean(a,b)+(cqMole(a,b)?.1:0),.1,.9);}
/* 꾀 하나: o = 꾸민 사람, a 쪽이 b 쪽에 */
function cqDo(o,a,b,act){const A=cqFD(a),F=cqFD(b);if(act==='amb'){G.cf.amb={...(G.cf.amb||{}),[b]:{by:a,until:G.turn+3}};return {ok:true,s:`${F.n}의 꾀를 기다리며 사람을 숨겨 두었다 (석 달).`};}
  if(Math.random()>cqOdds(o,a,b,act)){cqSus(a,8);cqTell(b,`${F.ic} ${A.n}의 ${CQ_ACT[act].n}${cJo(CQ_ACT[act].n,'을','를').slice(CQ_ACT[act].n.length)} 알아채고 막았다.`,'event');return {ok:false,s:`${F.n}에 쓴 ${cJo(CQ_ACT[act].n,'이','가')} 들통났다 (우리를 보는 의심 +8).`};}
  if(act==='mole'){G.cf.mole={...(G.cf.mole||{}),[a+'>'+b]:G.turn+6};return {ok:true,s:`${F.n} 안에 귀를 심었다. 여섯 달 동안 그쪽의 다음 꾀를 미리 듣는다.`};}
  if(act==='sow'){cqCoh(b,-rint(16,24));cqTell(b,`${F.ic} 우리 사이에 서로를 헐뜯는 말이 돈다 (결속 ${G.cf.f[b].coh}).`,'war');return {ok:true,s:`${F.n} 사람들이 서로를 의심하기 시작했다 (결속 ${G.cf.f[b].coh}).`};}
  if(b==='king'){cqCoh(b,-10);return {ok:true,s:`${cJo(F.n,'을','를')} 흔드는 글이 궁 안에 돌았다 (결속 ${G.cf.f[b].coh}).`};}
  cqSus(b,rint(16,24));cqTell(b,`${F.ic} 누군가 흘린 편지 때문에 임금의 눈이 우리에게 쏠렸다 (의심 ${G.cf.f[b].sus}).`,'war');return {ok:true,s:`${cJo(F.n,'을','를')} 보는 임금의 의심이 깊어졌다 (의심 ${G.cf.f[b].sus}).`};}
// 의심이 가득 차면 임금이 벌한다
function cqPunish(k){const D=cqD(),f=G.cf.f[k],K=kingOf(D.n),L=cqAl(k).filter(o=>o.nation===D.n&&!o.king);f.sus=25;if(D.hook&&D.hook.punish&&D.hook.punish(k))return;if(!K||!L.length)return;const o=Math.random()<.6?L[0]:pick(L),w=pick(['scold','down','exile']),hard=w==='exile';
  if(w==='scold'){o.merit=Math.max(0,(o.merit||0)-15);cqCoh(k,-8);}else{for(const r of G.regions)if(r.governor===o.id)r.governor=null;if(!o.marching&&!o.travel){const c=(capOf(D.n)||{}).id,rs=regionsOf(D.n).filter(r=>r.id!==c).sort((a,b)=>hopsBetween(b.id,c,30)-hopsBetween(a.id,c,30));const to=hard?rs[0]:rs[Math.floor(rs.length/2)];if(to)o.location=to.id;}cqCoh(k,hard?-22:-14);}
  if(isMeAny(o.id))inSeatOfMe(o.id,()=>{G.favor=Math.max(0,(G.favor==null?50:G.favor)-(hard?15:8));});else o.loyalty=Math.max(0,(o.loyalty||60)-(hard?12:6));
  cqSay(`⚖ ${esc(K.name)}이(가) ${cqFD(k).n}의 ${cJo(o.name,'을','를')} ${w==='scold'?'여러 신하 앞에서 크게 꾸짖었다':w==='down'?`자리에서 내려 ${R(o.location).displayName}(으)로 보냈다`:`먼 ${R(o.location).displayName}(으)로 귀양 보냈다`}.`.replace(`${esc(K.name)}이(가)`,cJo(K.name,'이','가')).replace(`${(R(o.location)||{}).displayName}(으)로`,(R(o.location)||{}).displayName+josaFit(((R(o.location)||{}).displayName||'이').slice(-1),'(으)로')),'war');}
/* 컴퓨터의 꾀가 이루어진다 */
function cqRun(a,P){const D=cqD(),A=cqFD(a),fa=G.cf.f[a],L=cqLead(a),b=P.to,B=b&&cqFD(b),t=P.who&&OFF(P.who);if(!L)return;
  if(Math.random()<clampN((62-fa.coh)/80,0,.75)){cqTell(a,`${A.ic} 서로 손발이 맞지 않아 꾀가 어그러졌다.`,'event');if(b&&cqHum(b)&&cqMole(b,a))cqTell(b,`${cJo(A.n,'이','가')} 서로 다투느라 때를 놓쳤다고 한다.`,'event');return;}
  const am=b&&(G.cf.amb||{})[a];if(am&&am.by===b&&am.until>=G.turn&&P.a!=='prize'){const q={...G.cf.amb};delete q[a];G.cf.amb=q;cqCoh(a,-25);cqSus(a,20);const S=cqAl(a).slice(1).filter(o=>!isMeAny(o.id)&&!o.king),x=S.length&&Math.random()<.5?pick(S):null,g=D.f.find(f=>f.gray&&f.k!==a);if(x)cqMove(x.id,g?g.k:null);
    cqSay(`🗡 ${A.n}의 ${cJo(CQ_PLAN[P.a]||'꾀','이','가')} ${B.n}의 매복에 걸려 무너졌다!${x?` 측근이던 ${cJo(x.name,'이','가')} 등을 돌렸다.`:''}`,'big');return;}
  if(P.a==='prize'){G.cf.pr=Math.min(100,G.cf.pr+rint(8,14));cqTell(a,`${A.ic} ${D.prize}${josaFit(D.prize.slice(-1),'을(를)')} 향해 한 걸음 더 나아갔다.`,'event');return;}
  if(P.a==='far'){const j=eraFind('고주몽');if(!j||j.nation===D.n||j.status!=='active')return;const win=Math.random()<.12;if(win){j.injured=Math.max(j.injured||0,3);j.injSev=1;}logTo([j.nation],`🗡 부여의 ${cJo(L.name,'이','가')} 보낸 자객이 ${cJo(j.name,'을','를')} 노렸${win?'고, 왕이 팔을 다쳤다':'으나 호위에게 붙잡혔다'}.`,win?'big':'war');cqLog(`🗡 ${cJo(L.name,'이','가')} 남쪽의 ${j.name}에게 자객을 보냈다.`);return;}
  if(P.a==='lure'){const g=D.f.find(f=>f.gray),S=g?cqAl(g.k).filter(o=>!isMeAny(o.id)):[];if(!S.length)return;const o=pick(S);if(Math.random()<.3+cqLean(a,g.k)){cqMove(o.id,a);cqSay(`🎲 ${cJo(o.name,'이','가')} 재물을 받고 ${A.n}에 붙었다.`,'event');}else G.cf.lean={...(G.cf.lean||{}),[o.id]:a};return;}
  if(P.a==='stable'&&D.hook&&D.hook.stable)return D.hook.stable(a,b);
  if(P.a==='kill'){const S=cqAl(b).filter(o=>!o.king&&o.location);const o=t&&S.includes(t)?t:S[0];if(!o)return;const gone=cqAl(a).slice().sort((x,y)=>ST(y,'war')-ST(x,'war'))[0]||L,win=Math.random()<assassinOdds(L,o,'hire')*.55;
    if(win&&(isMeAny(o.id)||o===cqLead(b))){o.injured=Math.max(o.injured||0,3);o.injSev=1;hgTell([o.id],`🗡 어둠 속에서 날아온 칼에 다쳤다! ${A.n}의 짓이 틀림없다.`,true);cqSay(`🗡 누군가 보낸 자객이 ${cJo(o.name,'을','를')} 다치게 했다.`,'war');}else if(win)assassinResolve(gone,o,'hire',true);else{cqSus(a,18);cqSay(`🗡 ${cJo(o.name,'을','를')} 노린 자객이 붙잡혔다. ${A.n}에 의심의 눈이 쏠린다.`,'war');}return;}
  const r=cqDo(L,a,b,P.a);cqTell(a,`${A.ic} ${r.s}`,r.ok?'event':'war');}
function cqMonth(){const D=cqD();if(!D)return;const C=G.cf;
  for(const f of D.f){const x=C.f[f.k];x.m=x.m.filter(i=>{const o=OFF(i);return o&&o.status!=='dead';});if(x.coh<75)cqCoh(f.k,3);if(x.sus>0)cqSus(f.k,-2);}
  for(const k in C.mole||{})if(C.mole[k]<=G.turn){const q={...C.mole};delete q[k];C.mole=q;}
  for(const k in C.amb||{})if(C.amb[k].until<G.turn){const q={...C.amb};delete q[k];C.amb=q;}
  // 회색지대의 마음은 수시로 바뀐다
  for(const f of D.f)if(f.gray)for(const o of cqAl(f.k))if(!isMeAny(o.id)&&Math.random()<.28){const T=D.f.filter(x=>!x.gray&&x.k!=='king'&&cqAl(x.k).length),x=pick(T);if(!x)continue;C.lean={...(C.lean||{}),[o.id]:x.k};cqTell(x.k,`🎲 ${cJo(o.name,'이','가')} 요즘 우리 쪽에 말을 흘린다.`,'event');const E=D.f.find(y=>C.plan&&C.plan[y.k]&&C.plan[y.k].to===x.k);if(E&&cqHum(x.k)&&Math.random()<.5)cqTell(x.k,`🎲 ${o.name}: "${E.n}에서 이달에 ${cJo(CQ_PLAN[C.plan[E.k].a]||'무언가','을','를')} 꾸민다 하더이다."`,'war');}
  for(const f of D.f){const P=(C.plan||{})[f.k];if(P){const q={...C.plan};delete q[f.k];C.plan=q;cqRun(f.k,P);}}
  for(const f of D.f)if(C.f[f.k].sus>=70&&cqAl(f.k).length)cqPunish(f.k);
  // 다음 달 꾀 (우두머리가 사람이면 스스로 정한다)
  for(const f of D.f){const L=cqLead(f.k);if(!L||!f.acts.length||isMeAny(L.id)||Math.random()>(f.k==='hard'||f.k==='jp'?.75:.45))continue;let a=pick(f.acts);const T=f.foe.filter(k=>cqAl(k).length),to=T.length?T[Math.random()<.65?0:rint(0,T.length-1)]:null;if(a==='amb'){if(to&&!(C.amb||{})[to])C.amb={...(C.amb||{}),[to]:{by:f.k,until:G.turn+3}};continue;}if(!to&&a!=='prize'&&a!=='far')continue;if(a==='stable'&&(to!=='ju'||C.st&&C.st.until>G.turn))a='lie';
    const P={a,to,...(a==='kill'&&to?{who:(pick(cqAl(to).filter(o=>!o.king))||{}).id}:{})};C.plan={...(C.plan||{}),[f.k]:P};
    if(to&&cqHum(to)&&!cqMole(to,f.k)&&D.hook&&D.hook.warn)D.hook.warn(to,f.k,P);}
  if(D.hook&&D.hook.month)D.hook.month();}
function cqStart(){const D=CQ_DEF[G.scenario];if(!D||!realNation(D.n)||G.cf)return;const f={};for(const x of D.f)f[x.k]={m:x.m.map(eraFind).filter(Boolean).map(o=>o.id),coh:x.gray?50:72,sus:0};G.cf={s:G.scenario,f,plan:{},amb:{},mole:{},wu:{},lean:{},pr:D.pr,log:[]};if(D.hook&&D.hook.start)D.hook.start();}

/* ---------- 내가 쓰는 꾀 ---------- */
const cqSee=()=>{const D=cqD(),me=meOf();return !!(D&&me&&me.status==='active'&&(me.nation===D.n||cqOf(me.id)));};
function cqUse(k,act){const me=meOf(),a=cqOf(me.id),A=CQ_ACT[act];if(!a||a===k||!cqSee())return;if(((G.cf.wu||{})[me.id]||{})[k]===G.turn+1)return toast('이달에는 이미 그쪽에 손을 썼습니다');if(pactPurse()<A.g)return toast('가진 돈이 부족합니다');if(!mgAP())return;pactPay(A.g);G.cf.wu={...(G.cf.wu||{}),[me.id]:{...((G.cf.wu||{})[me.id]||{}),[k]:G.turn+1}};const r=cqDo(me,a,k,act);toast('🎭 '+r.s,5000);logMsg('🎭 '+r.s,r.ok?'event':'war');actSfx(r.ok?'plot':'fail');refreshAll();cqDialog();}
function cqWin(id,k){const me=meOf(),a=cqOf(me.id),o=OFF(id);if(!a||!o||isMeAny(id))return;if(((G.cf.wu||{})[me.id]||{})[k]===G.turn+1)return toast('이달에는 이미 그쪽에 손을 썼습니다');if(pactPurse()<100)return toast('가진 돈이 부족합니다');if(!mgAP())return;pactPay(100,o);G.cf.wu={...(G.cf.wu||{}),[me.id]:{...((G.cf.wu||{})[me.id]||{}),[k]:G.turn+1}};addBond(me,o,4);const ok=Math.random()<cqWinP(me,o,a);if(ok)cqMove(id,a);else G.cf.lean={...(G.cf.lean||{}),[id]:a};const s=ok?`${cJo(o.name,'이','가')} ${cqFD(a).n}에 들어왔다.`:`${cJo(o.name,'은','는')} 술만 얻어 마시고 웃었다. 그래도 이쪽에 말을 흘릴 듯하다.`;toast('🎲 '+s,4500);logMsg('🎲 '+s,'event');refreshAll();cqDialog();}
const cqWinP=(me,o,a)=>clampN(.18+bondOf(me,o)/160+(ST(me,'cha')-60)/200+((G.cf.lean||{})[o.id]===a?.15:0),.05,.85);
function cqJoin(k){const me=meOf();if(!cqSee()||cqOf(me.id))return;ask(`${cqFD(k).ic} ${cqFD(k).n}에 선다`,`<p>${esc(cqFD(k).d)}.</p><p class="small muted">이쪽 사람들과 친해지고, 맞서는 쪽의 표적이 될 수 있습니다.</p>`,[{label:'그만두기',value:0},{label:'이쪽에 선다',value:1,cls:'primary'}]).then(v=>{if(!v||cqOf(me.id))return cqDialog();cqMove(me.id,k);for(const o of cqAl(k))if(o!==me)addBond(me,o,6);logMsg(`🎭 나는 ${cqFD(k).n}에 서기로 했다.`,'event');refreshAll();cqDialog();});}
function cqDialog(){const D=cqD(),me=meOf();if(!D||!cqSee())return;const a=cqOf(me.id),no=mgNoAP(),have=pactPurse(),W=(G.cf.wu||{})[me.id]||{};
  const bar=(t,v,c)=>`<span class="cf-b" title="${t} ${v}"><i style="width:${v}%;background:${c}"></i><em>${t} ${v}</em></span>`;
  const row=f=>{const x=G.cf.f[f.k],L=cqAl(f.k),mine=f.k===a,P=(G.cf.plan||{})[f.k],see=a&&cqMole(a,f.k),used=W[f.k]===G.turn+1;if(!L.length)return `<div class="mg-cell muted">${f.ic} <b>${f.n}</b> <small>흩어졌다</small></div>`;
    return `<div class="mg-cell${mine?' mw-j':''}"><div>${f.ic} <b>${f.n}</b>${mine?' <span class="tag">우리</span>':''} <small class="muted">${f.d}</small></div><div class="cf-m">${L.slice(0,8).map(o=>`<span title="${esc(o.name)}" onclick="officerDetail(${o.id})">${portraitHTML(o,34)}<small>${esc(o.name)}${isMeAny(o.id)?' 👤':''}</small></span>`).join('')}</div><div class="cf-bs">${bar('힘',cqShare(f.k),'#c9a24a')}${bar('결속',x.coh,'#6fa87a')}${f.k==='king'?'':bar('의심',x.sus,'#c8604a')}</div>${see?`<div class="small mw-m">🤝 ${P?`다음 달 꾀: <b>${CQ_PLAN[P.a]||'먼 곳의 자객'}</b>${P.to?` → ${P.to===a?'<b class="red">우리</b>':cqFD(P.to).n}`:''}${P.who&&OFF(P.who)?` (${esc(OFF(P.who).name)})`:''}`:'다음 달에는 아무 꾀도 없다'}</div>`:''}
    ${f.gray&&!mine?`<div class="small muted">${L.filter(o=>(G.cf.lean||{})[o.id]&&cqFD(G.cf.lean[o.id])).map(o=>`${esc(o.name)}: 요즘 ${cqFD(G.cf.lean[o.id]).n} 쪽과 어울림`).join(' · ')}</div>`:''}
    ${!a?`<div class="line"><button class="small" onclick="cqJoin('${f.k}')">이쪽에 선다</button></div>`:mine?'':`<div class="line" style="flex-wrap:wrap;gap:5px">${used?'<small class="muted">이달에는 이미 손을 썼습니다</small>':Object.entries(CQ_ACT).filter(([k])=>!(k==='mole'&&see)&&!(k==='amb'&&(G.cf.amb||{})[f.k]&&G.cf.amb[f.k].by===a)).map(([k,A])=>`<button class="small" title="${A.d}" onclick="cqUse('${f.k}','${k}')" ${no||have<A.g?'disabled':''}>${A.ic} ${A.n} <small>${A.g}금${A.p?` · ${Math.round(cqOdds(me,a,f.k,k)*100)}%`:''}</small></button>`).join('')+(f.gray?L.filter(o=>!isMeAny(o.id)).slice(0,5).map(o=>`<button class="small" onclick="cqWin(${o.id},'${f.k}')" ${no||have<100?'disabled':''}>🎲 ${esc(o.name)} 회유 <small>100금 · ${Math.round(cqWinP(me,o,a)*100)}%</small></button>`).join(''):'')}</div>`}</div>`;};
  modal(`<div class="det"><div class="modal-head"><h2>🎭 ${D.t}</h2><button onclick="closeModal()">닫기</button></div>${D.hook&&D.hook.top?D.hook.top(a):''}<p class="small muted">한쪽에 하나씩, 달마다 손을 쓸 수 있습니다 (행동력 1) · 가진 돈 ${fmt(have)}</p>${D.f.slice().sort((x,y)=>(y.k===a)-(x.k===a)).map(row).join('')}${(G.cf.log||[]).length?`<details class="mw-bk"><summary>궁 안의 소문</summary>${G.cf.log.map(l=>`<div class="small"><span class="muted">${l.t}</span> ${esc(l.s)}</div>`).join('')}</details>`:''}</div>`);}
{const _mc=mgCardHTML;mgCardHTML=function(){const h=_mc.apply(this,arguments);if(!h||!cqSee())return h;const D=cqD(),a=cqOf(meOf().id);return `<div class="cmd"><h4>🎭 궁중의 파벌 <span class="small muted">${D.t}</span></h4><p class="small">${a?`나는 ${cqFD(a).ic} ${cqFD(a).n} · 결속 ${G.cf.f[a].coh}${a==='king'?'':` · 의심 ${G.cf.f[a].sus}`}`:'아직 어느 쪽에도 서지 않았습니다.'}</p><button class="primary" onclick="cmdPopClose();cqDialog()">🎭 들여다보기</button></div>`+h;};}
{const _jl=jbList;jbList=function(){const L=_jl.apply(this,arguments);try{const D=cqD(),me=meOf(),a=D&&me&&cqOf(me.id),h=a&&D.hook&&D.hook.job&&D.hook.job(a);if(h)L.push(h);}catch(e){console.error(e);}return L;};}
{const _ng=newGame;newGame=function(){const r=_ng.apply(this,arguments);try{if(G)cqStart();}catch(e){console.error(e);}return r;};
 const _ev=events;events=function(){const r=_ev.apply(this,arguments);try{if(G.cf&&worldPass())cqMonth();}catch(e){console.error(e);}return r;};}
