/* ============================================================================
   시대 이야기
   1) 불만을 품은 인물 (o.dis): 194년 고구려의 좌가려·어비류(연나부 외척), 발기·연노가(왕위를 노리는 왕족과 연노부)
      - 처음 충성이 낮고 달마다 조금씩 더 멀어진다. 충성이 바닥나면 보통 사람보다 조금 더 쉽게 돌아선다
      - 관등·하사품·식읍·혼인·연회로 충성을 75 이상으로 여섯 달 지키면 불만이 풀린다. 컴퓨터 왕도 가끔 금전을 들여 달랜다
      - 발기와 연노가는 요동의 공손씨에게 기운다
   2) 기원전 37년(고주몽 시대): 기원전 19년 유리가 부여에서 찾아오고, 기원전 18년 온조가 남쪽으로 떠나 백제를 세운다
      G.era={yuri,onjo} 지난 일
   ============================================================================ */
const DIS={drift:.35,calm:75,months:6,loy:44,div:1100,gift:80};
const disTo=(o,foes)=>o.dis===2&&G.nations['공손씨']&&G.nations['공손씨'].alive&&o.nation!=='공손씨'&&(foes.includes('공손씨')||!G.regions.some(r=>r.governor===o.id));
function dissentMonthly(n){const N=G.nations[n];if(!N||!N.alive)return;const mine=isPlayer(n),k=kingOf(n);
  for(const o of officersOf(n).slice()){if(!o.dis)continue;if(o.king||o.id===G.me||(typeof isHuman==='function'&&typeof isMeAny==='function'&&isMeAny(o.id))){delete o.dis;continue;}if(o.status!=='active')continue;if(!o.disN)o.disN=n;if(o.disN!==n){delete o.dis;delete o.disOk;continue;}/* 이미 등을 돌렸으면 끝 */
    if(o.loyalty>=DIS.calm){o.disOk=(o.disOk||0)+1;if(o.disOk>=DIS.months){delete o.dis;delete o.disOk;o.loyalty=Math.min(100,o.loyalty+5);logMsg(`🤝 ${cJo(o.name,'이','가')} 오랜 불만을 거두고 ${n} 왕실에 충성을 다짐했다.`,mine?'big':'');}continue;}
    o.disOk=0;if(o.loyalty>42)o.loyalty-=DIS.drift;else if(o.loyalty>=38&&o.loyalty<43)o.loyalty+=.9;/* 저절로는 38 아래로 잘 내려가지 않는다 */
    // 컴퓨터 왕은 금전에 여유가 있을 때 가끔 상을 내려 달랜다 (매력이 높을수록 자주)
    if(k&&!(mine&&isKing())&&!isHuman(n)&&N.gold>600&&Math.random()<.06+ST(k,'cha')/900){N.gold-=DIS.gift;o.loyalty=Math.min(100,o.loyalty+rint(6,11));if(mine)logMsg(`${k.name}이(가) 불만을 품은 ${o.name}에게 상을 내려 달랬다.`,'event');continue;}
    if(mine&&isKing()&&o.loyalty<DIS.loy&&(o.disT==null||G.turn-o.disT>=5)){o.disT=G.turn;logMsg(`⚠ ${o.name}(충성 ${Math.round(o.loyalty)})의 불만이 깊다. 관등을 올리거나 상을 내려 달래지 않으면 등을 돌릴 수 있다.`,'war');}
    if(o.loyalty<DIS.loy&&!o.marching&&!o.travel&&!(o.injured>0)&&Math.random()<(DIS.loy-o.loyalty)/DIS.div)betray(o);}}
{const _om=officersMonthly;officersMonthly=function(n){const r=_om.apply(this,arguments);try{dissentMonthly(n);}catch(e){console.error(e);}return r;};}
{const W={3:'나라를 세우려던 뜻이 막힌 불만',1:'연나부 외척의 불만',2:'왕위와 부의 자리를 둘러싼 불만'};window.disTag=o=>o&&o.dis?`<span class="tag red" style="cursor:help" title="${W[o.dis]||'불만'} — 충성이 달마다 조금씩 더 떨어지고 등을 돌리기 쉽습니다. 상·관등·혼인·연회로 충성을 ${DIS.calm} 이상으로 여섯 달 지키면 풀립니다">불만</span>`:'';}

// ---------- 기원전 37년 ----------
const eraFind=nm=>G.officers.find(o=>(o.historicalName||o.name)===nm&&o.status==='active');
function eraStart(){const f=eraFind,jm=f('고주몽'),so=f('소서노'),bi=f('비류'),on=f('온조'),yt=f('연타발');G.era={};
  if(so){for(const x of [bi,on])if(x){linkKin(so,x);addBond(so,x,60);}if(yt){linkKin(yt,so);addBond(yt,so,50);}}
  if(bi&&on){linkKin(bi,on);addBond(bi,on,40);}
  if(jm){for(const nm of ['오이','마리','협보'])addBond(jm,f(nm),55);addBond(jm,so,60);if(!jm.children||!jm.children.length)jm.spouse={name:'예씨',kind:'local'};
    const ds=f('대소');if(ds&&typeof addFeud==='function')addFeud(ds,jm,45);}
  if(on)for(const nm of ['오간','마려'])addBond(on,f(nm),50);
  const A=G.nations['고구려'],B=G.nations['부여'];if(A&&B){A.relations['부여']=B.relations['고구려']=-35;}const C=G.nations['비류국'];if(A&&C)A.relations['비류국']=C.relations['고구려']=-25;}
{const _ng=newGame;newGame=function(opt){const r=_ng.apply(this,arguments);if(G&&G.scenario==='bc37')try{eraStart();}catch(e){console.error(e);}return r;};}
function eraJoin(n,d,age,loc,loy){const o=newOfficer(n,{...d,age,famous:true,loyalty:loy,location:loc});o.merit=0;o.health=90;const rs=ranksOf(n);o.rank=rs[rs.length-1].id;if(typeof skillsOf==='function')skillsOf(o);return o;}
// 유리: 부러진 칼 도막을 들고 아버지를 찾아온다
function eraYuri(){const E=G.era;if(E.yuri||G.year<-18||G.year===-18&&G.month<4||!G.nations['고구려'])return;E.yuri=true;const f=eraFind('고주몽'),jm=f&&f.king?f:null,k=jm||kingOf('고구려');if(!k||!realNation(k.nation)||eraFind('유리'))return;const n=k.nation,cap=G.nations[n].capital;
  const y=eraJoin(n,{name:'유리',role:'장군',stats:{lead:72,war:74,int:68,pol:70,cha:78}},18,cap,96);if(jm)(k.children=k.children||[]).push({name:'유리',born:G.year-18,role:'왕자',joined:true,id:y.id});linkKin(k,y);addBond(k,y,40);
  for(const [nm,role,st] of [['옥지','장군',{lead:66,war:72,int:56,pol:50,cha:60}],['구추','장군',{lead:64,war:70,int:58,pol:52,cha:60}],['도조','책사',{lead:56,war:54,int:68,pol:68,cha:62}]]){const o=eraJoin(n,{name:nm,role,stats:st},20,cap,88);addBond(y,o,45);}
  for(const nm of ['비류','온조']){const o=eraFind(nm);if(o&&o.nation===n&&o.id!==G.me)o.loyalty=Math.max(0,o.loyalty-15);}
  logMsg(`🗡 부여에서 자란 ${jm?jm.name:'고주몽'}의 아들 유리가 부러진 칼 도막을 들고 옥지·구추·도조와 함께 ${n}에 찾아왔다. ${jm?'왕이 칼을 맞추어 보고 크게 기뻐했다':'아버지가 세상을 떠난 것을 알고 크게 울었다'}. 비류와 온조는 앞날을 걱정한다.`,'big');}
// 온조: 어머니와 형, 열 신하를 데리고 남쪽 한강 가로 떠난다
const eraLand=()=>[21,22].map(R).filter(r=>r&&['마한','중립'].includes(r.owner)&&!isHuman(r.owner)&&!G.marches.some(m=>m.to===r.id))[0]||null;
function eraFound(on){const r=eraLand();if(!r)return false;const old=on.nation,was=r.owner,go=[on,...['비류','소서노','오간','마려'].map(eraFind)].filter(o=>o&&o.nation===old&&!o.king&&o.id!==G.me&&!(typeof isMeAny==='function'&&isMeAny(o.id))&&!o.marching&&!o.travel);
  for(const o of go){for(const x of G.regions){if(x.governor===o.id)x.governor=null;if(x.govPending===o.id)x.govPending=null;}for(const x of G.regions)for(const c in x.squads||{})for(const q of x.squads[c]||[])if(q.c===o.id)q.c=null;}
  const _rn=rebelName;rebelName=()=>'백제';try{foundNation(r,on,'어머니 소서노와 형 비류, 따르는 신하들을 데리고 남쪽으로 내려와');}finally{rebelName=_rn;}
  for(const o of go)if(o!==on){o.nation='백제';o.location=r.id;o.loyalty=88;o.rank=null;o.traitorTo=null;o.busy=false;}const B=G.nations['백제'];B.aggro=.7;r.troops=splitTroops('백제',Math.max(800,troopsSum(r.troops)));
  at(r.id,()=>{B.gold+=400;B.food+=1500;});const rel=(a,v)=>{if(G.nations[a]&&a!=='중립')G.nations[a].relations['백제']=B.relations[a]=v;};rel(old,30);rel(was,10);if(typeof MV!=='undefined'){MV.dirty=true;MV.overlayKey='';}return true;}
function eraOnjo(){const E=G.era;if(E.onjo||G.year<-17||G.year===-17&&G.month<3||!G.nations['고구려'])return;E.onjo=true;const on=eraFind('온조');if(!on||on.king||on.id===G.me||(typeof isMeAny==='function'&&isMeAny(on.id))||G.nations['백제']&&G.nations['백제'].alive||!realNation(on.nation)||!eraLand())return;
  if(isPlayer(on.nation)&&isKing()&&!G.mp){G.pending=G.pending||[];G.pending.push({kind:'match',onjo:on.id});return;}eraFound(on);}
async function eraOnjoAsk(ev,next){const on=OFF(ev.onjo);if(!on||on.status!=='active'||!isPlayer(on.nation)||!eraLand())return next&&next();
  const v=await ask('🚩 온조가 남쪽으로 떠나려 합니다',`<div class="nd-head">${portraitHTML(on,64)}<div><b>${esc(on.name)}</b> ${personaTag(on)}<br><small class="muted">충성 ${Math.round(on.loyalty)}</small></div></div><p>"형님과 어머니를 모시고 남쪽으로 내려가 새 땅에 나라를 세우고자 합니다. 허락해 주십시오."</p><p class="small muted">보내 주면 온조·비류·소서노·오간·마려가 ${esc(eraLand().displayName)}에서 백제를 세우고 우리와 사이가 좋습니다. 붙잡으면 나라에 남지만 마음이 멀어져 등을 돌리기 쉬워집니다.</p>`,[{label:'붙잡는다',value:0},{label:'보내 준다',value:1,cls:'primary'}]);
  if(v)eraFound(on);else{for(const nm of ['온조','비류']){const o=eraFind(nm);if(o&&isPlayer(o.nation)&&o.id!==G.me){o.loyalty=Math.max(0,o.loyalty-20);o.dis=3;}}logMsg('온조와 비류를 붙잡았다. 두 사람의 얼굴빛이 어둡다.','big');}refreshAll();next&&next();}
{const _md=matchDialog;matchDialog=function(ev,next){if(ev&&ev.onjo)return eraOnjoAsk(ev,next);return _md.apply(this,arguments);};}
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);if((G.scenario==='bc37'||G.scenario==='bc40')&&(typeof worldPass!=='function'||worldPass()))try{G.era=G.era||{};eraYuri();eraOnjo();}catch(e){console.error(e);}return r;};}

// ---------- 기원전 18년 ----------
// 처음 사이: 유리와 온조는 이복형제, 대소는 주몽의 아들들을 미워한다. 송양의 딸이 유리의 왕후이고, 남해는 혁거세의 태자다
function era18Start(){const f=eraFind,yu=f('유리왕'),on=f('온조왕'),bi=f('비류'),so=f('소서노'),ds=f('대소왕'),gw=f('금와'),gs=f('갈사'),hy=f('혁거세 거서간'),al=f('알영'),nh=f('박남해'),sy=f('송양'),ss=f('송씨부인');G.era={};
  const kid=(p,o,b)=>{if(!p||!o)return;p.children=(p.children||[]).filter(c=>c.id||c.name!==o.name);if(!p.children.some(c=>c.id===o.id))p.children.push({name:o.name,born:G.year-o.age,role:'왕자',fem:o.fem||undefined,joined:true,id:o.id,grown:true});linkKin(p,o);addBond(p,o,45);};
  if(so){so.spouse=null;so.children=(so.children||[]).filter(c=>c.id);kid(so,bi);kid(so,on);}if(bi&&on){linkKin(bi,on);addBond(bi,on,40);}
  if(on){for(const nm of ['오간','마려','을음','해루'])addBond(on,f(nm),50);if(f('을음'))linkKin(on,f('을음'));}
  if(yu){yu.children=[];yu.spouse=null;if(ss)eraWed(yu,ss);for(const nm of ['옥지','구추','도조'])addBond(yu,f(nm),50);for(const nm of ['오이','마리','협보','부분노','부위염','재사','무골','묵거'])addBond(yu,f(nm),35);if(on&&typeof addFeud==='function')addFeud(yu,on,12);}kid(sy,ss);
  if(gw){if(ds)gw.children=(gw.children||[]).filter(c=>c.id);kid(gw,ds);kid(gw,gs);if(ds&&gs)linkKin(ds,gs);}if(ds&&yu&&typeof addFeud==='function')addFeud(ds,yu,30);
  if(hy&&al)eraWed(hy,al);if(nh){kid(hy,nh);kid(al,nh);nh.children=[];G.nations['신라'].heir='o'+nh.id;}
  /* 나라를 함께 세운 신하들은 새 임금을 믿고 따른다 */for(const o of G.officers)if(!o.king&&o.famous&&['고구려','백제','신라'].includes(o.nation))o.loyalty=Math.max(o.loyalty||0,rint(86,95));
  const rel=(a,b,v)=>{const A=G.nations[a],B=G.nations[b];if(A&&B)A.relations[b]=B.relations[a]=v;};rel('고구려','부여',-35);rel('백제','부여',-15);rel('고구려','백제',5);rel('백제','마한',35);rel('백제','낙랑',-20);rel('고구려','현도군',-20);rel('고구려','선비',-20);rel('신라','진한',15);}
{const _ng=newGame;newGame=function(){const r=_ng.apply(this,arguments);if(G&&G.scenario==='bc18')try{era18Start();}catch(e){console.error(e);}return r;};}
// 뒷날 태어나는 사람 [해, 달, 아버지 기록 이름, 이름, 알림]
const ERA18_KID=[[-16,2,'유리왕','도절','맏아들 도절'],[-11,5,'유리왕','해명','둘째 아들 해명. 뒷날 힘이 세고 굳세기로 이름날 아이다'],[-8,4,'박남해','노례','아들 노례. 떡을 깨물어 잇자국이 많은 이가 왕이 된다던 그 아이, 뒷날의 유리 이사금이다'],[4,9,'유리왕','무휼','셋째 아들 무휼. 뒷날의 대무신왕이다']];
function era18(){const E=G.era=G.era||{},at=(y,m)=>G.year>y||G.year===y&&G.month>=m;
  for(const [y,m,p,nm,tx] of ERA18_KID){const k='k'+nm;if(E[k]||!at(y,m))continue;E[k]=1;const o=eraFind(p);if(!o||!realNation(o.nation)||(o.children||[]).some(c=>c.name===nm))continue;(o.children=o.children||[]).push({name:nm,born:G.year,role:o.king?'왕자':'아들',joined:false});logMsg(`👶 ${o.nation}의 ${o.name}에게 아이가 태어났다. ${tx}.`,isPlayer(o.nation)?'big':'');}
  if(!E.tal&&at(-1,3)){E.tal=1;const k=kingOf('신라');if(k&&G.nations['신라'].alive&&!eraFind('석탈해')){const o=eraJoin('신라',{name:'석탈해',role:'장군',stats:{lead:76,war:74,int:82,pol:74,cha:82}},17,G.nations['신라'].capital,84);if(eraFind('호공'))addBond(o,eraFind('호공'),25);logMsg('⛵ 어릴 적 궤짝에 실려 아진포에 떠내려온 석탈해가 자라 신라의 조정에 나왔다. 키가 크고 슬기가 남다르다고 한다.',isPlayer('신라')?'big':'event');}}
  if(!E.sin&&at(9,1)){E.sin=1;const o=eraFind('왕망'),N=G.nations['전한'];if(o&&N&&N.alive&&o.nation==='전한'&&!o.king&&!isHuman('전한')&&!(typeof isMeAny==='function'&&isMeAny(o.id))&&kingOf('전한')){crown('전한','o'+o.id,kingOf('전한'),'abdicate');if(o.king){setNationName('전한','신');logMsg('👑 왕망이 한의 임금에게서 자리를 물려받아 스스로 황제가 되고, 나라 이름을 「신」으로 바꾸었다.','big');}}}}
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);if(G.scenario==='bc18'&&(typeof worldPass!=='function'||worldPass()))try{era18();}catch(e){console.error(e);}return r;};}

// ---------- 194년: 왕후 우씨 ----------
// 우씨부인은 연나부 우소의 딸이자 고국천왕의 왕후(180년). 좌가려·어비류가 그의 친척이다. 두 사람 사이에는 아이가 없었다
function eraWed(k,u){if(k.spouse&&k.spouse.from!==u.id)k.consorts=[...(k.consorts||[]),{...k.spouse,rid:null}];k.spouse={name:u.name,kind:'match',from:u.id};u.spouse={name:k.name,kind:'match',from:k.id};linkKin(k,u);}
function eraUshi(){const f=eraFind,k=f('고국천왕'),u=f('우씨부인');if(!u)return;u.children=[];if(k&&!k.custom){k.children=(k.children||[]).filter(c=>c.id);k.spouse=null;eraWed(k,u);addBond(k,u,45);u.loyalty=95;/* 왕후는 도읍에서 왕 곁에 머문다. 맡던 고을이 있으면 도읍의 다른 사람이 대신 간다 */const r=u.location&&R(u.location);if(r&&u.location!==k.location){const g=r.governor===u.id,x=G.officers.find(o=>o.nation===u.nation&&o.status==='active'&&!o.king&&o!==u&&o.location===k.location&&!G.regions.some(q=>q.governor===o.id));if(x)x.location=r.id;if(g)r.governor=x?x.id:null;}u.location=k.location;}
  for(const nm of ['좌가려','어비류'])if(f(nm)){linkKin(u,f(nm));addBond(u,f(nm),45);}addBond(u,f('연우'),30);}
{const _ng=newGame;newGame=function(){const r=_ng.apply(this,arguments);if(G&&G.scenario==='s194')try{eraUshi();}catch(e){console.error(e);}return r;};}
// 왕이 뒤를 이을 아이도 태자도 없이 죽으면, 우씨가 한밤에 왕의 아우 연우를 찾아가 왕으로 세우고 그의 왕후가 된다 (197년의 일)
{const _su=succeed;succeed=function(n,dead){const N=G.nations[n];let u=null,y=null;try{if(G.scenario==='s194'&&n==='고구려'&&(dead.historicalName||dead.name)==='고국천왕'&&!heirKeyOf(n)&&!(dead.children||[]).some(c=>G.year-c.born>=12)){u=eraFind('우씨부인');y=eraFind('연우');if(!u||!y||u.nation!==n||y.nation!==n)u=null;else N.heir='o'+y.id;}}catch(e){console.error(e);u=null;}
  const r=_su.apply(this,arguments);if(!u||!y.king)return r;
  eraWed(y,u);addBond(y,u,30);const b=eraFind('발기');if(b&&b.nation===n&&!b.king){if(!(typeof isMeAny==='function'&&isMeAny(b.id))){b.loyalty=Math.min(b.loyalty,30);b.dis=2;}addFeud(b,y,45);addFeud(b,u,35);}
  logTo(n,`🌙 왕후 우씨가 왕의 죽음을 숨기고 한밤에 아우 고연우를 찾아가 왕으로 세웠다. 우씨는 다시 왕후가 되었다.${b&&b.nation===n?' 형인 고발기가 크게 노했다.':''}`,'big');return r;};}
