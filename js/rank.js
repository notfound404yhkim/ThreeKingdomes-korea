/* ==========================================================================
   관등 8단계 · 관직 · 승진과 강등 · 골품
   - 관등: 쌓은 공적 + 왕의 승인으로 오른다. 단계가 같아도 공적에 따라 부르는 이름이 다르다 (data.js RANK_DEFAULTS)
   - 단계 효과: 2 녹봉 · 3 임무 효율 +3% · 4 행동력 +1과 정책 건의 · 5 태수 자격과 맡는 부대 +1 · 6 왕에게 올리는 건의가 더 잘 통함 · 7 관직 자격 · 8 행동력 +1 더, 국정 대리 후보
   - 관직(나라.seats): 군사·외교·내정 하나씩, 7단계부터
   - 골품: 신라의 역사 시나리오에서만. 가상 시나리오(동방군웅)는 누구나 끝까지 오른다
   ========================================================================== */
const RK_NEED=[0,10,25,50,90,150,240,360];// 1~8단계에 필요한 공적
const RK_FX=['기본 녹봉과 명령 수행','녹봉이 오름','맡은 일의 효율 +3%','행동력 +1 · 왕에게 정책 건의','태수 임명 자격 · 맡는 부대 +1','왕에게 올리는 건의가 더 잘 받아들여짐','군사·외교·내정 관직 자격','행동력 +1 더 · 국정 대리 후보 · 가장 높은 녹봉'];
const RK_CUM=[.06,.16,.30,.45,.60,.76,.90,1];// 처음 나눌 때 위에서부터의 누적 비율
const RK_SLOT=[.08,.22,.42,.65];// 8·7·6·5단계에 오를 수 있는 인원 (공적이 많은 순서로 나라 인물의 이만큼까지)
// ranksOf는 높은 관등부터. 사용자가 관등을 더하거나 빼도 8단계에 비례해 맞춘다
const rkLvAt=(n,i)=>{const L=ranksOf(n).length;return i>=L?0:L<2?8:Math.round(8-i*7/(L-1));};
const rkLv=o=>!o?0:o.king?9:!o.rank||!G.nations[o.nation]?0:rkLvAt(o.nation,rankTier(o));
const rkNeedAt=(n,i)=>RK_NEED[Math.max(0,rkLvAt(n,i)-1)];
// 단계 안에서 공적에 따라 부르는 이름
function rkName(rk,o){const a=rk.names;if(!a||a.length<2)return rk.name;const lv=rkLv(o)||1,lo=RK_NEED[lv-1],hi=lv<8?RK_NEED[lv]:lo*1.7,m=o.merit||0;return a[clampN(Math.floor((m-lo)/Math.max(1,hi-lo)*a.length),0,a.length-1)];}
const rkAll=rk=>rk.names&&rk.names.length>1?rk.names.join('·'):rk.name;
const mrS=o=>Math.min(100,Math.round(100*Math.sqrt(Math.max(0,(o&&o.merit)||0)/360)));// 공적을 0~100으로 눌러 견준다 (확률 계산용)
// ---------- 골품 ----------
const BONES=[['진골',8,'이벌찬까지'],['6두품',6,'아찬까지'],['5두품',4,'대나마까지'],['4두품',3,'대사까지']];
const BONE6=['강수','설총','최치원','최승우','최언위','설계두','녹진'],BONE5=['열기','구근','소나','심나','취도','핍실','눌최','해론','찬덕'];
const boneOn=n=>!!n&&baseOf(n)==='신라'&&!!G&&G.scenario!=='custom'&&!(G.nations[n]&&G.nations[n].wander);
function boneOf(o){if(!o||o.king||!boneOn(o.nation))return null;if(o.id===G.me||o.exKing||o.royalOf)return BONES[0];const nm=o.historicalName||o.name;if(BONE6.includes(nm))return BONES[1];if(BONE5.includes(nm))return BONES[2];const k=kingOf(o.nation);if(o.famous||k&&kinOf(k).includes(o))return BONES[0];
  const h=nameHash((o.hn0||o.name)+'|bone')%100;return /^[김박석]/.test(o.name)?(h<65?BONES[0]:BONES[1]):h<12?BONES[0]:h<60?BONES[1]:h<86?BONES[2]:BONES[3];}
const rkCap=o=>{const b=boneOf(o);return b?b[1]:8;};
// ---------- 공적으로 보아 마땅한 자리 ----------
function rkSlots(n){const c=officersOf(n).filter(o=>!o.king&&o.status==='active').length;return RK_SLOT.map((f,i)=>Math.max(i+1,Math.ceil(c*f)));}
deservedTier=function(o){const n=o.nation,L=ranksOf(n).length,m=o.merit||0,ab=officersOf(n).filter(x=>!x.king&&x.status==='active'&&(x.merit||0)>m).length,S=rkSlots(n),cap=rkCap(o);
  for(let i=0;i<L;i++){const lv=rkLvAt(n,i);if(lv>cap||m<RK_NEED[lv-1]||lv>=5&&ab>=S[8-lv])continue;return i;}return L-1;};
// 처음 관등: 능력·이름값 순으로 피라미드 모양. 공적은 그 단계에 맞게
function rkSeed(n){const rs=ranksOf(n),L=rs.length,offs=officersOf(n).filter(o=>o.status==='active'&&!o.king),W=o=>{const s=o.stats;return Math.max(0,(s.lead+s.war+s.int+s.pol+s.cha-260)/3)+(o.famous?25:0)+rnd(0,10);};
  const A=offs.map(o=>({o,v:W(o)})).sort((a,b)=>b.v-a.v);A.forEach(({o},i)=>{const q=(i+.5)/A.length;let lv=8-RK_CUM.findIndex(c=>q<=c);if(i===0&&A.length>=4)lv=8;lv=Math.min(lv,rkCap(o));
    if(o.id===G.me&&!o.famous)lv=Math.min(lv,2);// 새로 만든 내 인물은 낮은 자리에서 시작한다
    let t=0;while(t<L-1&&rkLvAt(n,t)>lv)t++;o.rank=rs[t].id;const lo=rkNeedAt(n,t),hi=lv<8?RK_NEED[lv]:430;o.merit=Math.round(lo+(hi-lo)*rnd(.05,.6));o.health=o.health||rint(70,100);});
  for(const o of G.officers)if(o.nation===n&&o.king){o.merit=100;o.health=o.health||rint(70,95);}}
initOfficerRanks=function(){for(const n of NATION_IDS)if(G.nations[n])rkSeed(n);G.rankV=2;};
// 옛 저장: 예전 관등을 8단계로 옮기고 공적을 새 기준에 맞춘다 (내가 이름을 고친 관등은 그대로 둔다)
const RK_OLD=['대대로,태대형,울절,태대사자,조의두대형,대사자,대형,소사자','좌평,달솔,은솔,덕솔,한솔,나솔,장덕','이벌찬,이찬,잡찬,파진찬,대아찬,아찬,일길찬,사찬,대나마,나마','상수위,이수위,삼수위,상위,하위'];
function rkMigrate(){if(!G||G.rankV===2)return;for(const n in G.nations){const N=G.nations[n];if(!NATIONS[n])continue;const old=N.ranks,keep=old&&isPlayer(n)&&!RK_OLD.includes(old.map(x=>x.name).join(',')),offs=G.officers.filter(o=>o.nation===n&&!o.king);
    if(old&&!keep){const at=new Map(offs.map(o=>[o,old.findIndex(x=>x.id===o.rank)]));N.ranks=makeRanks(n);const L=N.ranks.length;for(const [o,i] of at)if(o.rank)o.rank=N.ranks[i<0?L-1:clampN(Math.round(i/Math.max(1,old.length-1)*(L-1)),0,L-1)].id;}
    if(!N.ranks)continue;for(const o of offs)if(o.rank)o.merit=Math.max(o.merit||0,rkNeedAt(n,Math.min(N.ranks.length-1,rankTier(o)))+Math.round((o.merit||0)/10));}
  G.rankV=2;logMsg('🎖 관등이 8단계로 바뀌어 모두의 관등과 공적을 새 기준에 맞추었습니다.','event');}
{const _lg=loadGame;loadGame=function(){const r=_lg.apply(this,arguments);if(r)try{rkMigrate();}catch(e){console.error(e);}return r;};}

// ---------- 임명: 승진·특진·강등 ----------
{const _ap=appoint;appoint=function(n,offId,rankId){const o=OFF(offId);if(!o||o.nation!==n||o.king)return _ap.apply(this,arguments);const rs=ranksOf(n),to=rs.findIndex(r=>r.id===rankId),b=boneOf(o);
  if(to>=0&&b&&rkLvAt(n,to)>b[1]&&to<rankTier(o))return {ok:false,msg:`${cJo(o.name,'은','는')} ${b[0]}이라 ${b[2]} 오를 수 있습니다`};
  const was=rankTier(o),res=_ap.apply(this,arguments);if(!res.ok)return res;if(to<was)res.msg+=rkRush(o,was);return res;};}
// 특진: 필요한 공적에 못 미치는데 올리면, 공적이 더 많은데 자리가 낮은 신하들이 서운해한다
function rkRush(o,was){const n=o.nation,i=rankTier(o),lack=rkNeedAt(n,i)-(o.merit||0);if(lack<=0)return '';const step=rkLv(o)-rkLvAt(n,deservedTier(o)),L=officersOf(n).filter(x=>x!==o&&!x.king&&x.id!==G.me&&x.status==='active'&&(x.merit||0)>(o.merit||0)&&rankTier(x)>=i);if(!L.length)return '';
  const d=clampN(1+step,1,5);for(const x of L){x.loyalty=Math.max(0,x.loyalty-d);if(personaOf(x)==='ambit'||personaOf(x)==='just')addFeud(x,o,4);}return ` — 공적이 모자란 특진이라 신하 ${L.length}명이 서운해한다 (충성 −${d})`;}
function rkDown(o,why){const rs=ranksOf(o.nation),i=rankTier(o);if(!o.rank||i>=rs.length-1)return '';o.rank=rs[i+1].id;const top=RK_NEED[Math.min(7,rkLv(o))];o.merit=Math.min(o.merit||0,Math.max(0,top-1));if(o.id!==G.me)o.loyalty=Math.max(0,o.loyalty-6);return `${cJo(o.name,'이','가')} ${why} ${rkLv(o)}단계 ${wRo(rankOf(o).name)} 강등되었다`;}
// 특별 임무를 한 해 안에 두 번 해내지 못하면 강등
function rkFail(o){if(!o||o.king)return;const last=o.odFail;o.odFail=G.turn;if(last!=null&&G.turn-last<=12){o.odFail=null;const m=rkDown(o,'거듭된 임무 실패로');if(m)logMsg(`⬇ ${m}.`,isPlayer(o.nation)?'war':'');}}
// 달마다: 왕(컴퓨터)은 공적이 찬 사람을 한 단계씩 올린다. 내가 왕이면 알려만 준다
function rkMonthly(n){if(!G.nations[n]||G.nations[n].wander||n==='중립')return;rkSeats(n);const mineKing=isPlayer(n)&&isKing(),L=officersOf(n).filter(o=>!o.king&&o.status==='active'&&o.rank&&rankTier(o)>deservedTier(o));
  if(mineKing){const nu=L.filter(o=>o.rkTold!==deservedTier(o));if(nu.length){for(const o of nu)o.rkTold=deservedTier(o);logMsg(`🎖 공적이 차서 승진을 기다리는 인물: ${nu.slice(0,5).map(o=>o.name).join(', ')}${nu.length>5?` 등 ${nu.length}명`:''}. 관청의 「관등·대우」에서 올려 주세요. 미루면 충성이 떨어집니다.`,'event');}return;}
  for(const o of L){const me=o.id===G.me;if(Math.random()>=(me?clampN(.2+(G.favor==null?50:G.favor)/220,.15,.65):.35))continue;const i=rankTier(o)-1;o.rank=ranksOf(n)[i].id;o.loyalty=Math.min(100,o.loyalty+3);
    if(me)logMsg(`🎖 ${cJo(kingName(n),'이','가')} 공을 치하해 나를 ${rkLv(o)}단계 ${wRo(rankOf(o).name)} 올렸다 — ${RK_FX[rkLv(o)-1]}.`,'big');else if(isPlayer(n)&&rkLv(o)>=5)logMsg(`🎖 ${cJo(o.name,'이','가')} ${wRo(rankOf(o).name)} 승진했다.`,'event');}}
{const _om=officersMonthly;officersMonthly=function(n){const r=_om.apply(this,arguments);try{rkMonthly(n);}catch(e){console.error(e);}return r;};}
function rkPromoteAll(){const L=officersOf(G.player).filter(o=>!o.king&&o.status==='active'&&o.rank&&rankTier(o)>deservedTier(o));for(const o of L){const r=appoint(G.player,o.id,ranksOf(G.player)[deservedTier(o)].id);if(r.ok)logMsg(`🎖 ${r.msg}`);}toast(L.length?`${L.length}명을 공적에 맞게 올렸습니다`:'승진을 기다리는 인물이 없습니다');refreshAll();ranksDialog();}

// ---------- 단계 효과 ----------
{const _pp=apParts;apParts=function(o){const P=_pp.apply(this,arguments),l=rkLv(o);if(l>=4&&l<=8){const h=P.findIndex(x=>x[0]==='건강');P.splice(h<0?P.length:h,0,[`관등 ${l}단계`,l===8?2:1]);}return P;};}
{const _am=apMine;apMine=function(){const v=_am.apply(this,arguments),l=rkLv(meOf());return l===8?v+2:l>=4&&l<8?v+1:v;};}
const rkEff=(o,kind)=>{if(!o)return 1;const l=rkLv(o),N=G.nations[o.nation]||{};return (l>=3&&l<=8?1.03:1)*(rkSeat(N,'civ')&&['develop','commerce','relief','ceremony'].includes(kind)?1.04:1)*(rkSeat(N,'war')&&kind==='train'?1.04:1);};
{const _cg=cmdGain;cmdGain=function(off){return _cg.apply(this,arguments)*rkEff(off,typeof CUR_CMD!=='undefined'?CUR_CMD:null);};}
{const _oe=orderEst;orderEst=function(o,kind){const v=_oe.apply(this,arguments);return kind==='recruit'?v:v*rkEff(o,kind);};}
// 다른 인물에게 일을 시키는 것은 왕과 태수(도독 포함)만 한다. 관등이 높아도 자리가 없으면 자기 일만 한다
// 태수 자격: 관등 5단계. 자격 있는 사람이 없으면 아무나 임시로 맡는다
const govFit=o=>!!o&&(o.king||rkLv(o)>=5);
{const _pg=proposeOdds;proposeOdds=function(kind,offId){let p=_pg.apply(this,arguments);const o=OFF(offId),me=meOf();if(!p||!me)return p;if(rkLv(me)>=4)p+=.05;if(rkLv(me)>=6)p+=.07;if(kind==='gov'&&o&&!govFit(o))p-=.25;return clampN(p,.03,.9);};}
{const _sg=setGov;setGov=function(rid){const sel=$('gov-sel'),o=sel&&OFF(+sel.value);const r=_sg.apply(this,arguments);if(o&&!govFit(o)){const t=R(rid||UI.region),L=officersOf(G.player).filter(x=>x!==o&&!x.king&&x.location===o.location&&rkLv(x)>=5&&!isGovernorOf(x));for(const x of L)x.loyalty=Math.max(0,x.loyalty-3);if(L.length)logMsg(`${cJo(o.name,'은','는')} 태수 자격(관등 5단계)에 못 미친다. ${L.map(x=>x.name).slice(0,3).join('·')}${L.length>3?` 등 ${L.length}명`:''}이 서운해한다 (충성 −3).`,'war');}return r;};}

// ---------- 관직: 군사 · 외교 · 내정 ----------
const SEAT={war:{ic:'⚔',n:'군사',st:'lead',fx:'우리 군 사기 +3 · 훈련 효율 +4%'},dip:{ic:'📜',n:'외교',st:'cha',fx:'싸우지 않는 나라와 사이가 달마다 좋아짐 · 교역이 유리해짐'},civ:{ic:'🏛',n:'내정',st:'pol',fx:'개간·상업·민심 효율 +4%'}};
const SEAT_NAME={'고구려':{war:'대모달',dip:'발고추가',civ:'막리지'},'백제':{war:'병관좌평',dip:'내법좌평',civ:'내신좌평'},'신라':{war:'병부령',dip:'영객부령',civ:'상대등'},
  '고려':{war:'판병부사',dip:'예빈경',civ:'문하시중'},'동북면':{war:'도통사',dip:'전객령',civ:'판삼사사'},'조선':{war:'병조판서',dip:'예조판서',civ:'영의정'},'발해':{war:'지부경',dip:'의부경',civ:'대내상'}};
const seatName=(n,k)=>(SEAT_NAME[typeof nationName==='function'?nationName(n):n]||SEAT_NAME[n]||SEAT_NAME[baseOf(n)]||{war:'대장군',dip:'사신장',civ:'재상'})[k];
const rkSeat=(N,k)=>{const o=N&&N.seats&&OFF(N.seats[k]);return o&&o.status==='active'&&G.nations[o.nation]===N&&!o.king&&rkLv(o)>=7?o:null;};
const rkSeatOf=o=>{const N=o&&G.nations[o.nation];for(const k in SEAT)if(N&&rkSeat(N,k)===o)return k;return null;};
const seatCands=n=>officersOf(n).filter(o=>!o.king&&o.status==='active'&&rkLv(o)>=7);
function rkSeats(n){const N=G.nations[n];N.seats=N.seats||{};for(const k in SEAT){const id=N.seats[k];if(id&&!rkSeat(N,k)){const o=OFF(id);N.seats[k]=null;if(isPlayer(n)&&o)logMsg(`${seatName(n,k)} 자리가 비었다 (${o.name}).`,'event');}}
  if(!(isPlayer(n)&&isKing()))for(const k in SEAT){if(rkSeat(N,k))continue;const o=seatCands(n).filter(x=>!rkSeatOf(x)).sort((a,b)=>ST(b,SEAT[k].st)-ST(a,SEAT[k].st))[0];if(o&&Math.random()<.5){N.seats[k]=o.id;if(o.id===G.me)logMsg(`🏛 ${cJo(kingName(n),'이','가')} 나를 ${wRo(seatName(n,k))} 삼았다 — ${SEAT[k].fx}.`,'big');}}
  for(const k in SEAT){const o=rkSeat(N,k);if(o&&o.id!==G.me)o.loyalty=Math.min(100,o.loyalty+.3);}
  if(rkSeat(N,'dip'))for(const t of NATION_IDS){const T=G.nations[t];if(t===n||!T||!T.alive||T.wander||t==='중립'||atWar(n,t))continue;const v=(N.relations||{})[t]||0;if(v>-40&&v<60)N.relations[t]=v+.4;}}
function setSeat(k,id){const N=G.nations[G.player];N.seats=N.seats||{};const o=OFF(id),old=rkSeat(N,k);if(old===o)return;for(const x in SEAT)if(id&&N.seats[x]===id)N.seats[x]=null;N.seats[k]=id||null;if(old)old.loyalty=Math.max(0,old.loyalty-4);if(o){o.loyalty=Math.min(100,o.loyalty+4);logMsg(`🏛 ${cJo(o.name,'을','를')} ${wRo(seatName(G.player,k))} 삼았다.`,'event');}ranksDialog();}
{const _em=ensureMorale;ensureMorale=function(spec){const ds=[spec.att,spec.def],first=ds.map(d=>d.morale==null);_em.apply(this,arguments);ds.forEach((d,i)=>{const o=first[i]&&d.nation&&rkSeat(G.nations[d.nation],'war');if(!o)return;d.morale=clampN(d.morale+3,5,100);(d.moraleWhy=d.moraleWhy||[]).push([`${seatName(d.nation,'war')} ${o.name}`,3]);});};}
{const _to=tradeOdds;tradeOdds=function(){const v=_to.apply(this,arguments);return rkSeat(G.nations[G.player],'dip')?v*1.05:v;};}
// 국정 대리: 왕이 어리거나 크게 앓으면 8단계 중신이 나랏일을 대신 본다 (신하들의 충성에 왕의 매력 대신 대리의 매력도 본다)
function regentOf(n){const k=kingOf(n);if(!k||!(k.age<16||k.sick>0&&k.sickSev||k.injured>0&&k.injSev>=2))return null;return officersOf(n).filter(o=>!o.king&&o.status==='active'&&rkLv(o)===8).sort((a,b)=>(rkSeatOf(b)==='civ')-(rkSeatOf(a)==='civ')||(b.merit||0)-(a.merit||0))[0]||null;}
const kingCha=n=>{const k=kingOf(n),g=regentOf(n);return Math.max(k?k.stats.cha+crownDig(k):50,g?ST(g,'cha'):0);};

// ---------- 정책 건의 (4단계부터) ----------
function polAskOdds(r,k){const fav=G.favor==null?50:G.favor,nd=orderNeed(r),m=(POL_MAIN[k]||[]).reduce((s,x)=>Math.max(s,nd[x]||0),0);return clampN(.15+fav/250+m/420+(rkLv(meOf())-4)*.05+(rkSeatOf(meOf())==='civ'?.15:0)-(k==='expand'?.1:0),.05,.92);}
function policyAskDialog(){const me=meOf(),n=G.player,k=kingOf(n),N=G.nations[n];if(!me||isKing()||isWander()||!k)return;if(rkLv(me)<4)return toast('정책 건의는 관등 4단계부터 할 수 있습니다');const L=regionsOf(n).filter(r=>r.id!==N.capital).sort((a,b)=>(b.id===me.location)-(a.id===me.location)||a.displayName.localeCompare(b.displayName,'ko'));if(!L.length)return toast('방침을 청할 고을이 없습니다');const U=UI.pol=UI.pol||{};if(!L.some(r=>r.id===U.r))U.r=L[0].id;const r=R(U.r),now=r.policy||'balance';if(!POLICIES[U.k]||U.k===now)U.k=Object.keys(POLICIES).find(x=>x!==now);const p=polAskOdds(r,U.k),wait=Math.max(0,(G.polAsk||0)-G.turn),why=wait?`${wait}달 뒤에 다시 청할 수 있습니다`:N.ap<1?'행동력이 없습니다':me.travel||me.marching?'길 위에서는 건의할 수 없습니다':'',nm=x=>(POLICIES[x]||'맡기지 않음').replace(/^\S+\s/,'');
  modal(`<div class="modal-head"><h2>📜 정책 건의</h2><button onclick="closeModal()">닫기</button></div><p class="small muted">고을을 어떤 방침으로 다스릴지 왕에게 청합니다. 들어주면 그 고을 태수가 새 방침대로 사람을 부립니다.</p>
    <div class="line" style="gap:8px;align-items:center;flex-wrap:wrap"><b class="small">고을</b><select id="pa-r">${L.map(x=>`<option value="${x.id}"${x.id===r.id?' selected':''}>${esc(x.displayName)}${x.id===me.location?' (여기)':''} — ${nm(x.policy||'balance')}</option>`).join('')}</select><span class="small">지금 방침 <b>${nm(now)}</b></span></div>
    <div class="rk-pol">${Object.keys(POLICIES).filter(x=>x!==now).map(x=>`<button class="${x===U.k?'on':''}" data-pk="${x}"><b>${POLICIES[x]}</b><small>${POLICY_DESC[x]}</small><em>${Math.round(polAskOdds(r,x)*100)}%</em></button>`).join('')}</div>
    <div class="modal-btns"><span class="small" style="margin-right:auto;align-self:center">${why?`<span class="red">${why}</span>`:`<b>${nm(U.k)}</b> · 받아들일 가능성 약 <b>${Math.round(p*100)}%</b> · 행동력 1`}</span><button class="primary" id="pa-go" ${why?'disabled':''}>📜 건의한다</button></div>`,box=>{
    box.querySelector('#pa-r').onchange=e=>{U.r=+e.target.value;policyAskDialog();};box.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{U.k=b.dataset.pk;policyAskDialog();});
    box.querySelector('#pa-go').onclick=()=>{if(mmKing()){const key=U.k,t=nm(key),res=moAsk(k,`${r.displayName}의 방침을 「${t}」${wRo(t).slice(t.length)} 바꾸어 주십시오`,()=>{N.ap--;R(r.id).policy=key;G.favor=Math.min(100,(G.favor==null?50:G.favor)+2);addMerit(meOf(),1);return {ok:true,msg:`${cJo(k.name,'이','가')} 건의를 받아들여 ${r.displayName}의 방침을 「${t}」${wRo(t).slice(t.length)} 바꾸었다 (공적 +1).`};},()=>{G.polAsk=G.turn+2;G.favor=Math.max(0,(G.favor==null?50:G.favor)-1);});if(res.wait)G.polAsk=G.turn+1;closeModal();toast(res.msg,4000);return refreshAll();}
      N.ap--;const ok=Math.random()<p;G.polAsk=G.turn+(ok?1:2);let m;if(ok){r.policy=U.k;G.favor=Math.min(100,(G.favor==null?50:G.favor)+2);addMerit(me,1);m=`📜 ${cJo(k.name,'이','가')} 건의를 받아들여 ${r.displayName}의 방침을 「${nm(U.k)}」${wRo(nm(U.k)).slice(nm(U.k).length)} 바꾸었다 (공적 +1).`;}else{G.favor=Math.max(0,(G.favor==null?50:G.favor)-1);m=`📜 ${cJo(k.name,'이','가')} ${r.displayName} 방침 건의를 물리쳤다 (신임 −1).`;}closeModal();toast(m,4000);logMsg(m,ok?'big':'war');refreshAll();};});}
{const _pet=petitionDialog;petitionDialog=function(){_pet.apply(this,arguments);const t=document.querySelector('#modal-box .rel-tabs');if(!t||!t.querySelector('[data-pt]')||t.querySelector('[data-pol]'))return;const b=document.createElement('button');b.dataset.pol='1';b.innerHTML='📜 정책 건의';if(rkLv(meOf())<4){b.disabled=true;b.title='관등 4단계부터 할 수 있습니다';}b.onclick=()=>policyAskDialog();t.appendChild(b);};}

// ---------- 화면 ----------
// 인물 상세: 관등 · 관직 · 골품 · 다음 단계까지 남은 공적
function rkInfoHTML(o){if(o.king)return '<span>관등</span><span><b class="tag gold">왕</b></span>';const rk=rankOf(o),lv=rkLv(o),st=rkSeatOf(o),b=boneOf(o);if(!rk||!lv)return '<span>관등</span><span class="muted">없음</span>';const m=o.merit||0,i=rankTier(o),up=i>0?rkNeedAt(o.nation,i-1):null,want=rankTier(o)>deservedTier(o),cap=b&&lv>=b[1];
  return `<span>관등</span><span title="${esc(rkAll(rk))}"><b class="tag gold">${esc(rk.name)}</b> <b>${lv}단계</b> <span class="small muted">/ 8 · 녹봉 달마다 금전 ${rk.gold} · 식량 ${rk.food}</span><br><span class="small" style="color:#cfe6b8">${RK_FX[lv-1]}</span><br><span class="small muted">${up==null?'가장 높은 관등':cap?`${b[0]}이라 더 오를 수 없음`:want?'<b style="color:#ffd36b">공적이 차서 승진을 기다리는 중</b>':m>=up?'공적은 찼으나 윗자리에 더 공이 큰 사람이 있음':`다음 단계까지 공적 ${Math.round((up-m)*10)/10} 남음 (${Math.round(m)} / ${up})`}</span></span>${st?`<span>관직</span><span><b class="tag gold">${SEAT[st].ic} ${seatName(o.nation,st)}</b> <span class="small muted">${SEAT[st].fx}</span></span>`:''}${b?`<span>골품</span><span>${b[0]} <span class="small muted">${b[2]} 오를 수 있음</span></span>`:''}${regentOf(o.nation)===o?'<span>국정 대리</span><span class="small">왕을 대신해 나랏일을 보는 중</span>':''}`;}
{const _od=officerDetail;officerDetail=function(id){_od.apply(this,arguments);const o=OFF(id),kv=o&&document.querySelector('#modal-box .det-head .kv');if(kv)kv.insertAdjacentHTML('afterbegin',rkInfoHTML(o));};}
ranksDialog=function(){const n=G.player,rs=ranksOf(n),edit=isKing(),N=G.nations[n],me=meOf(),holders=id=>officersOf(n).filter(o=>o.rank===id),cost=rs.reduce((a,x)=>{const c=holders(x.id).length;return {g:a.g+x.gold*c,f:a.f+x.food*c,s:a.s+x.silk*c};},{g:0,f:0,s:0}),wait=officersOf(n).filter(o=>!o.king&&o.status==='active'&&o.rank&&rankTier(o)>deservedTier(o)),keep=($('modal-box')||{}).scrollTop||0;
  modal(`<div class="modal-head"><h2>🎖 관등과 대우 — ${esc(n)}</h2><button onclick="closeModal()">닫기</button></div>
    <p class="small muted">공적이 차고 왕이 승인하면 오릅니다. 5단계부터는 자리 수가 정해져 있어 공적이 많은 순서로 오릅니다. 공적이 찼는데 올려 주지 않으면 충성이 떨어지고, 공적이 모자란 사람을 특진시키면 다른 신하들이 서운해합니다.${boneOn(n)?' 신라는 골품에 따라 오를 수 있는 관등이 다릅니다 (진골은 끝까지, 6두품은 아찬, 5두품은 대나마, 4두품은 대사까지).':''}</p>
    <h4>관직 <small class="muted">관등 7단계부터 맡을 수 있습니다</small></h4><div class="rk-seats">${Object.entries(SEAT).map(([k,S])=>{const o=rkSeat(N,k),c=seatCands(n);return `<div class="rk-seat"><b>${S.ic} ${seatName(n,k)}</b> <small class="muted">${S.n}</small>${edit?`<select data-seat="${k}"><option value="0">비워 둠</option>${c.sort((a,b)=>ST(b,S.st)-ST(a,S.st)).map(x=>`<option value="${x.id}"${x===o?' selected':''}>${esc(x.name)} · ${STAT_NAMES[S.st]} ${ST(x,S.st)}</option>`).join('')}</select>`:`<div>${o?esc(o.name):'<span class="muted">비어 있음</span>'}</div>`}<small>${S.fx}</small></div>`;}).join('')}</div>
    <h4>관등 ${rs.length}단계</h4><div class="rk-wrap"><table class="grid-table rk-t"><thead><tr><th>단계</th><th>관등</th><th>필요 공적</th><th>효과</th><th>금전/달</th><th>식량/달</th><th>비단/해</th><th>인원</th>${edit?'<th></th>':''}</tr></thead><tbody>
    ${rs.map((x,i)=>{const h=holders(x.id),lv=rkLvAt(n,i);return `<tr data-i="${i}"${me&&!me.king&&me.rank===x.id?' class="rk-me"':''}><td class="num"><b>${lv}</b></td><td>${edit?`<input data-f="name" value="${esc(x.name)}" maxlength="8" style="width:84px">`:`<b>${esc(x.name)}</b>`}${x.names&&x.names.length>1?`<br><small class="muted">${esc(rkAll(x))}</small>`:''}</td><td class="num">${rkNeedAt(n,i)}</td><td class="small">${RK_FX[lv-1]}</td>${['gold','food','silk'].map(f=>`<td>${edit?`<input data-f="${f}" type="number" min="0" value="${x[f]}" style="width:58px">`:x[f]}</td>`).join('')}<td class="num" title="${esc(h.map(o=>o.name).join(', '))}">${h.length}</td>${edit?`<td><button class="tiny danger" data-del ${rs.length<=2?'disabled':''} title="이 관등을 없앱니다">✕</button></td>`:''}</tr>`;}).join('')}</tbody></table></div>
    <p class="small">지금 녹봉: 매달 금전 ${fmt(cost.g)} · 식량 ${fmt(cost.f)}, 해마다 비단 ${fmt(cost.s)} (가진 비단 ${fmt(N.silk||0)})</p>
    ${wait.length?`<p class="small" style="color:#ffd36b">승진을 기다리는 인물 ${wait.length}명: ${wait.slice(0,8).map(o=>esc(o.name)).join(', ')}${wait.length>8?' …':''}</p>`:''}
    <div class="modal-btns">${edit?`${wait.length?`<button class="primary" onclick="rkPromoteAll()">🎖 공적에 맞게 모두 올리기</button>`:''}<button id="rk-add">관등 추가</button><button id="rk-reset">나라 기본값으로</button><button class="primary" id="rk-save">저장</button>`:'<span class="small muted">관등은 왕이 정합니다.</span>'}<button onclick="closeModal()">닫기</button></div>`,box=>{
    box.scrollTop=keep;if(!edit)return;box.querySelectorAll('[data-seat]').forEach(s=>s.onchange=()=>setSeat(s.dataset.seat,+s.value));
    const read=()=>box.querySelectorAll('tr[data-i]').forEach(tr=>{const x=rs[+tr.dataset.i];tr.querySelectorAll('input[data-f]').forEach(inp=>{const f=inp.dataset.f,v=inp.value.trim();if(f==='name'){if(v&&v!==x.name){x.name=v;delete x.names;}}else x[f]=Math.max(0,+v||0);});});
    box.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{read();const i=+b.closest('tr').dataset.i,gone=rs.splice(i,1)[0],low=rs[Math.min(i,rs.length-1)];officersOf(n).forEach(o=>{if(o.rank===gone.id)o.rank=low.id;});ranksDialog();});
    $('rk-add').onclick=()=>{read();rs.push({id:'c'+(++G.seq),name:'새 관등',gold:4,food:8,silk:0,fief:0});ranksDialog();};
    $('rk-reset').onclick=()=>{const def=makeRanks(n),L=rs.length;officersOf(n).forEach(o=>{const i=rs.findIndex(x=>x.id===o.rank);if(i>=0)o.rank=def[clampN(Math.round(i/Math.max(1,L-1)*(def.length-1)),0,def.length-1)].id;});N.ranks=def;ranksDialog();};
    $('rk-save').onclick=()=>{read();toast('관등을 저장했습니다');officersDialog();};});};
