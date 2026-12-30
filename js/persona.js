/* ============================================================================
   인물의 성격과 궁합 · 민심도 · 가족 관계도 · 왕위 계승 · 인재의 건의
   (court.js 다음에 읽는다. 이미 있는 함수는 감싸서 쓴다)
   ============================================================================ */

// ==================== 1. 성격과 궁합 ====================
const PERSONA={
  loyal:{n:'의리',d:'정과 약속을 중히 여긴다. 충성이 잘 떨어지지 않고 모반을 싫어한다',loy:.15,plot:-.12,pub:3},
  ambit:{n:'야심',d:'큰 자리를 바란다. 자리가 낮으면 충성이 떨어지고 모반에 솔깃한다',loy:-.1,plot:.1,pub:-3},
  warm:{n:'온후',d:'너그럽고 따뜻하다. 백성이 잘 따른다',loy:.05,plot:-.03,pub:6},
  just:{n:'강직',d:'옳고 그름이 분명하다. 백성을 괴롭히는 왕을 싫어한다',loy:.05,plot:-.06,pub:4},
  bold:{n:'호방',d:'시원시원하고 술자리를 즐긴다. 사람을 쉽게 사귄다',loy:0,plot:.02,pub:1},
  cool:{n:'냉철',d:'이치를 따져 움직인다. 정에 잘 흔들리지 않는다',loy:0,plot:0,pub:-1},
  care:{n:'신중',d:'돌다리도 두드린다. 위험한 일에 잘 나서지 않는다',loy:.05,plot:-.05,pub:0},
  sly:{n:'꾀바름',d:'잇속에 밝다. 모반의 냄새를 잘 맡지만 믿음은 얻기 어렵다',loy:-.05,plot:.05,pub:-6}};
const PS_GOOD=new Set(['loyal-warm','bold-loyal','just-loyal','care-warm','bold-warm','cool-just','care-just','care-cool','ambit-cool','ambit-bold','ambit-sly','cool-sly','loyal-loyal','warm-warm']);
const PS_BAD=new Set(['loyal-sly','ambit-loyal','just-sly','ambit-just','sly-warm','bold-care','bold-cool','cool-warm','care-sly','ambit-ambit']);
const HIST_PERSONA={'고주몽':'bold','온조':'just','비류':'ambit','유리':'warm','소서노':'cool','대소':'ambit','금와왕':'warm','송양왕':'care','혁거세 거서간':'just','발기':'ambit','우씨부인':'sly','좌가려':'ambit','어비류':'ambit','연노가':'ambit','광개토왕':'bold','장수왕':'care','근초고왕':'bold','을파소':'just','연개소문':'ambit','김유신':'loyal','김춘추':'cool','계백':'loyal','성왕':'just','의자왕':'bold','고국천왕':'just','태조왕':'bold','미천왕':'warm','을지문덕':'cool','양만춘':'loyal','거칠부':'cool','이사부':'sly','흑치상지':'loyal','소수림왕':'care','개로왕':'bold','진흥왕':'ambit'};
const nameHash=s=>{let h=2166136261;for(const c of String(s||''))h=Math.imul(h^c.codePointAt(0),16777619)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return h>>>0;};
// 이름과 능력에 따라 늘 같은 성격이 나온다 (인물에는 처음 볼 때 새겨 둔다)
function personaOf(o){if(!o)return 'care';if(PERSONA[o.persona])return o.persona;const s=o.stats||{},w={loyal:1,ambit:1,warm:1,just:1,bold:1,cool:1,care:1,sly:.8};
  if(s.war>=74){w.bold+=1;w.loyal+=.5;}if(s.lead>=74){w.ambit+=.6;w.loyal+=.4;}if(s.int>=74){w.cool+=1;w.sly+=.6;w.care+=.4;}if(s.pol>=74){w.just+=1;w.care+=.6;}if(s.cha>=74){w.warm+=1;w.bold+=.4;w.ambit+=.3;}
  let k=HIST_PERSONA[o.hn0||o.name];if(!k){const ks=Object.keys(w),t=ks.reduce((a,x)=>a+w[x],0);let x=nameHash(o.hn0||o.name)/4294967296*t;k=ks[ks.length-1];for(const y of ks){x-=w[y];if(x<0){k=y;break;}}}
  o.persona=k;return k;}
const compatKey=(x,y)=>{const k=x<y?x+'-'+y:y+'-'+x;return PS_GOOD.has(k)?1:PS_BAD.has(k)?-1:0;};
const compat=(a,b)=>a&&b&&a!==b?compatKey(personaOf(a),personaOf(b)):0;
const sexTag=o=>o&&o.sprite!=null&&isF(o)?'<span class="sx-f" title="여자">♀</span>':'';
const personaTag=o=>{const k=personaOf(o);return sexTag(o)+(typeof fgnTag==='function'?fgnTag(o):'')+(o&&o.civil?'<span class="tag">문관</span>':'')+`<span class="ps-tag ps-${k}" title="성격: ${PERSONA[k].n} — ${PERSONA[k].d} (${bentWord(o)})">${typeof uic==='function'?uic('ps_'+k):''}${PERSONA[k].n}</span>`;};
const compatTag=(a,b)=>{const c=compat(a,b);return c>0?'<span class="ps-fit good" title="성격이 잘 통해 친밀이 빨리 쌓입니다">잘 통함</span>':c<0?'<span class="ps-fit bad" title="성격이 안 맞아 친밀이 더디고 원한이 잘 생깁니다">안 맞음</span>':'';};
const personaMates=k=>{const g=[],b=[];for(const x in PERSONA){const c=compatKey(k,x);if(c>0)g.push(PERSONA[x].n);if(c<0)b.push(PERSONA[x].n);}return {g,b};};
// 친밀은 잘 통하면 1.25배, 안 맞으면 0.7배로 쌓이고, 원한은 그 반대
{const _ab=addBond;addBond=function(a,b,v){if(v>0&&a&&b){const c=compat(a,b);v*=c>0?1.25:c<0?.7:1;}return _ab(a,b,v);};}
{const _af=addFeud;addFeud=function(a,b,v){if(v>0&&a&&b&&typeof a==='object'&&typeof b==='object'){const c=compat(a,b);v*=c>0?.75:c<0?1.3:1;}return _af(a,b,v);};}
{const _io=inviteOdds;inviteOdds=function(me,o,kind){return clampN(_io(me,o,kind)+compat(me,o)*.08,.05,.97);};}
{const _pj=plotJoinOdds;plotJoinOdds=function(o){const me=meOf();return clampN(_pj(o)+PERSONA[personaOf(o)].plot+compat(me,o)*.07+(pubOf(me)-50)/300,.02,.9);};}
function personaMonthly(){
  for(const n of turnNations()){const N=G.nations[n];if(!N||!N.alive||N.wander||n==='중립')continue;const k=kingOf(n),offs=G.officers.filter(o=>o.nation===n&&o.status==='active');
    for(const o of offs){if(o.king||o.id===G.me)continue;const ps=personaOf(o),P=PERSONA[ps];let v=P.loy;if(ps==='ambit'&&rankTier(o)<=1)v=.05;if(k){v+=compat(o,k)*.07;if(ps==='just'&&pubOf(k)<40)v-=.2;}o.loyalty=clampN(o.loyalty+v,0,100);}
    // 같은 고을에서 지내다 보면: 통하는 사람끼리 가까워지고, 안 맞는 사람끼리 부딪친다
    if(offs.length<2||Math.random()>.2)continue;const a=pick(offs),near=offs.filter(b=>b!==a&&b.location===a.location&&!kinOf(a).includes(b));if(!near.length)continue;const b=pick(near),c=compat(a,b);if(!c)continue;const mine=n===G.player,b0=bondOf(a,b),f0=feudOf(a,b);
    if(c>0&&f0<20){addBond(a,b,rint(5,9));if(mine&&b0<30&&bondOf(a,b)>=30)logMsg(`🍶 ${PERSONA[personaOf(a)].n} ${cJo(a.name,'과','와')} ${PERSONA[personaOf(b)].n} ${cJo(b.name,'은','는')} 성격이 잘 통해 가까운 사이가 되었다.`);}
    if(c<0&&b0<45){addFeud(a,b,rint(7,13));if(mine&&f0<25&&feudOf(a,b)>=25)logMsg(`😠 ${PERSONA[personaOf(a)].n} ${cJo(a.name,'과','와')} ${PERSONA[personaOf(b)].n} ${cJo(b.name,'은','는')} 성격이 맞지 않아 자꾸 부딪친다.`);}}}

// ==================== 2. 민심도: 백성이 그 사람을 얼마나 따르나 (0~100) ====================
function pubOf(o){if(!o)return 50;if(o.pub==null){const s=o.stats||{};o.pub=clampN(Math.round(40+((s.cha||50)-50)*.32+((s.pol||50)-50)*.12+(o.king?5:0)+PERSONA[personaOf(o)].pub+(nameHash((o.hn0||o.name)+'민')%9-4)),18,82);}return o.pub;}
function addPub(o,v){if(!o||!v)return;pubOf(o);o.pub=clampN(Math.round((o.pub+v)*10)/10,0,100);}
const pubWord=v=>v>=75?'백성이 우러름':v>=60?'백성이 따름':v>=40?'보통':v>=25?'백성이 꺼림':'원망을 삼';
const pubCol=v=>v>=60?'#9fd68a':v>=40?'#e8d3a6':v>=25?'#ffd36b':'#ff9a8a';
const pubMul=o=>1+(pubOf(o)-50)/350;// 내정 보너스: 민심도 85면 +10%, 15면 −10%
const pubPct=o=>{const p=Math.round((pubMul(o)-1)*100);return `${p>=0?'+':''}${p}%`;};
// ---------- 성향: 성격에 따라 전쟁 위주 · 내정 위주 (−1 내정 … +1 전쟁) ----------
const PERSONA_BENT={bold:1,ambit:.8,loyal:.5,cool:0,sly:-.45,care:-.7,just:-.75,warm:-1};
const bentOf=o=>o?PERSONA_BENT[personaOf(o)]||0:0;
const bentWord=o=>{const b=bentOf(o);return b>=.4?'전쟁 위주':b<=-.4?'내정 위주':'두루 밝음';};
const BENT_WAR=new Set(['train','repair','forge','engine','ship','recruit','elite']),BENT_CIV=new Set(['develop','commerce','relief','ceremony','trade','rebuild','search','patrol']);
// 맞는 일은 최대 +12%, 안 맞는 일은 최대 −12%. 두루 밝은 사람은 연구가 +8%
const bentMul=(o,key)=>BENT_WAR.has(key)?1+bentOf(o)*.12:BENT_CIV.has(key)?1-bentOf(o)*.12:key==='research'&&bentOf(o)===0?1.08:1;
const bentTag=o=>{const b=bentOf(o),p=Math.round(Math.abs(b)*12);return `<span class="bent ${b>=.4?'war':b<=-.4?'civ':'mid'}" title="${b>=.4?`훈련·성벽·정비 +${p}%, 개간·상업·민심 돌보기 −${p}%. 싸움터에서 사기가 오르고 출정에 적극적입니다`:b<=-.4?`개간·상업·민심 돌보기 +${p}%, 훈련·성벽·정비 −${p}%. 출정에 신중합니다`:'전쟁과 내정을 가리지 않습니다. 병기 연구 +8%'}">${bentWord(o)}</span>`;};
let CUR_CMD=null;
{const _cg=cmdGain;cmdGain=function(off,stat,base){return _cg(off,stat,base)*pubMul(off)*(CUR_CMD?bentMul(off,CUR_CMD):1);};}
{const _dc0=_doCommand;_doCommand=function(nation,key){const was=CUR_CMD;CUR_CMD=key;try{return _dc0.apply(this,arguments);}finally{CUR_CMD=was;}};}
// 알아서 일할 때: 고을 방침이 「고르게」면 성향에 맞는 일을 먼저 찾는다
function bentWork(n,r,o){const N=G.nations[n],b=bentOf(o),go=(c,a)=>{const x=doCommand(n,c,r.id,o.id,a);return !!(x&&x.ok);};if((r.food||0)<(popFood(r)+eatOf(r))*3)return false;
  if(b>=.4){if(r.train<82&&N.gold>120)return go('train');if((r.wall<r.maxWall*.8||fortAvg(r)<.9)&&N.gold>220)return go('repair');return r.train<92&&N.gold>200?go('forge'):false;}
  if(b<=-.4){if(r.loyalty<58&&N.food>1800)return go('relief');if(r.damage>.1&&N.gold>200)return go('rebuild');if((r.order||0)<55&&N.gold>80)return go('patrol');
    const c=personaOf(o)==='sly'?['commerce','develop']:['develop','commerce'];for(const k of c)if((k==='develop'?r.agri<agriCap(r)-3:r.comm<commCap(r)-3)&&N.gold>200)return go(k);return false;}
  const ks=techsFor(n).filter(k=>!techDone(n,k)&&techReqOK(n,k)).sort((x,y)=>TECHS[x].cost-TECHS[y].cost);return ks.length&&N.gold>TECHS[ks[0]].cost+250?go('research',ks[0]):false;}
{const _ad=aiDomestic;aiDomestic=function(n,r,o,canFeed,dif,pol){const N=G.nations[n],free=!(n===G.player&&dutyOn(o)),tg=r.governor&&OFF(r.governor);
  if(free&&(!pol||pol==='balance')&&!(tg&&tg.traitorTo)&&N.gold>(n===G.player?500:200)&&Math.random()<.4+Math.abs(bentOf(o))*.45){try{if(bentWork(n,r,o))return;}catch(e){console.error(e);}}return _ad.apply(this,arguments);};}
// 싸움터: 전쟁 위주인 장수가 이끌면 사기가 오르고, 내정 위주면 조금 처진다
{const _em=ensureMorale;ensureMorale=function(spec){const first=[spec.att,spec.def].map(d=>d.morale==null);_em(spec);[spec.att,spec.def].forEach((d,i)=>{if(!first[i]||!d.officers||!d.officers.length)return;const l=d.officers.slice().sort((a,b)=>ST(b,'lead')-ST(a,'lead'))[0],v=Math.round(bentOf(l)*4);if(!v)return;d.morale=clampN(d.morale+v,5,100);(d.moraleWhy=d.moraleWhy||[]).push([`${l.name}의 ${PERSONA[personaOf(l)].n} 성격`,v]);});};}
{const _dc=_doCommand;_doCommand=function(nation,key,rid,offId,arg,apN,mode){const r=_dc.apply(this,arguments);if(r&&r.ok&&!r.order){const v={relief:1.5,ceremony:1.2,heal:.5,patrol:.2}[key];if(v)addPub(OFF(offId),v*clampN(apN||1,1,3)*.8);}return r;};}
{const _ld=largessDo;largessDo=function(rid,kind,amt){const r=R(rid),l0=r?r.loyalty:0,res=_ld(rid,kind,amt);if(res.ok){const v=Math.round(Math.min(3,.5+(r.loyalty-l0)/6)*10)/10;addPub(meOf(),v);res.msg=res.msg.replace(/\.$/,'')+` · 내 민심도 +${v}.`;}return res;};}
// 주막에서 한턱내기: 백성들과 어울려 이름을 알린다
Object.assign(AP_COST,{treat:1,exact:1,crown:2,heir:1,recKing:2,raid:1});
const treatCost=r=>Math.round((40+(r.pop||0)/500)/10)*10;
function treatDo(){const me=meOf(),r=me&&R(me.location),N=G.nations[G.player];if(!r||me.travel)return {ok:false,msg:'지금은 할 수 없습니다'};if(usesAP(G.player)&&N.ap<apOf('treat'))return {ok:false,msg:'행동력이 부족합니다'};
  const cost=treatCost(r),e=at(r.owner===G.player?r.id:null,()=>{if(N.gold<cost)return lackMsg('gold');N.gold-=cost;return '';});if(e)return {ok:false,msg:e};if(usesAP(G.player))N.ap-=apOf('treat');
  const again=me.treatT===G.turn?.5:1;me.treatT=G.turn;const v=Math.round((3+ST(me,'cha')/40+(personaOf(me)==='bold'?1:0))*again*rnd(.85,1.15)*10)/10,l=Math.round(1.5*again*10)/10;addPub(me,v);r.loyalty=Math.min(100,r.loyalty+l);me.fame=(me.fame||0)+.5;
  return {ok:true,msg:`🍶 ${cJo(me.name,'이','가')} ${r.displayName} 주막에서 한턱냈다. 백성들이 이름을 외친다 — 내 민심도 +${v} (${Math.round(me.pub)}), 이 고을 민심 +${l}${again<1?' (이달 두 번째라 효과 절반)':''}.`};}
function treatGo(){const r=treatDo();toast(r.msg,4500);if(r.ok){logMsg(r.msg);if(typeof resSfx==='function')resSfx(r,'gift');}refreshAll();renderPlace();}
function treatHTML(r){const me=meOf();if(!me||me.location!==r.id||me.travel)return '';const v=pubOf(me);
  return `<div class="cmd"><h4>🍶 주막에서 한턱내기 <span class="small">행동력 ${apOf('treat')} · 금전 ${treatCost(r)}</span></h4><p class="small muted">백성들과 어울려 술과 음식을 냅니다. 내 민심도가 크게, 이 고을 민심이 조금 오릅니다.</p><p class="small">내 민심도 <b style="color:${pubCol(v)}">${Math.round(v)}</b> (${pubWord(v)}) · 내정 효과 ${pubPct(me)}</p><button class="primary" onclick="treatGo()">한턱내기</button></div>`;}
// 억지로 더 걷기: 당장 금전·식량을 얻지만 백성의 원망을 산다
function exactGain(r,kind){const k=r.exactT===G.turn?.5:1;return Math.max(10,Math.round((kind==='food'?regionHarvest(r)*.45:regionIncome(r)*2.8)*k*(.7+Math.min(1,r.loyalty/60)*.3)/10)*10);}
function exactApply(r,o,kind){const g=exactGain(r,kind),again=r.exactT===G.turn;r.exactT=G.turn;r[kind]=(r[kind]||0)+g;const l=again?16:11;r.loyalty=Math.max(0,r.loyalty-l);r.order=Math.max(0,r.order-5);const p=again?9:6;addPub(o,-p);const k=kingOf(r.owner);if(k&&k!==o)addPub(k,-2);let riot='';
  if(r.loyalty<25&&Math.random()<.3){const lost=Math.round(troopsSum(r.troops)*.08);shave(r.troops,lost);r.damage=Math.min(.9,r.damage+.05);scarAdd(r,'riot',.5);riot=` 성난 백성이 관아에 돌을 던져 병사 ${fmt(lost)}명이 다쳤다!`;}return {g,l,p,riot};}
function exactDo(rid,kind){const r=R(rid),me=meOf(),N=G.nations[G.player];if(!r||!canManage(rid)||!isRuler(rid))return {ok:false,msg:'왕과 그 고을 태수만 할 수 있습니다'};if(usesAP(G.player)&&N.ap<apOf('exact'))return {ok:false,msg:'행동력이 부족합니다'};if(r.loyalty<5)return {ok:false,msg:'더 걷을 것이 없습니다. 백성들이 이미 등을 돌렸습니다'};
  if(usesAP(G.player))N.ap-=apOf('exact');const x=exactApply(r,me,kind);return {ok:true,msg:`🧾 ${r.displayName} 백성에게서 ${kind==='food'?'식량':'금전'} ${fmt(x.g)}을 강제로 징수했다 — 민심 −${x.l}, 치안 −5, 내 민심도 −${x.p} (${Math.round(me.pub)}).${x.riot}`};}
async function exactGo(rid,kind){const r=R(rid),v=await ask('🧾 강제 징수',`<p>${esc(r.displayName)} 백성에게서 ${kind==='food'?'식량':'금전'} 약 <b>${fmt(exactGain(r,kind))}</b>을 강제로 징수합니다.</p><p class="small" style="color:#ffb38a">민심 −${r.exactT===G.turn?16:11} · 내 민심도 −${r.exactT===G.turn?9:6}${r.loyalty<36?' · 성난 백성이 들고일어날 수 있습니다':''}</p>`,[{label:'그만두기',value:0},{label:'징수한다',value:1,cls:'danger'}]);if(!v)return;const res=exactDo(rid,kind);toast(res.msg,5000);if(res.ok)logMsg(res.msg,'war');refreshAll();renderPlace();}
function exactHTML(r){if(!canManage(r.id)||!isRuler(r.id))return '';return `<div class="cmd"><h4>🧾 강제 징수 <span class="small">행동력 ${apOf('exact')} · 민심 ${Math.round(r.loyalty)}</span></h4><p class="small muted">급할 때 정해진 세금 말고 더 거둡니다. 민심과 내 민심도가 크게 떨어지고, 이달 또 하면 절반만 나옵니다.</p>
  <div class="line" style="gap:4px;flex-wrap:wrap"><button class="danger" onclick="exactGo(${r.id},'gold')">💰 금전 약 ${fmt(exactGain(r,'gold'))}</button><button class="danger" onclick="exactGo(${r.id},'food')">🌾 식량 약 ${fmt(exactGain(r,'food'))}</button></div></div>`;}
function pubMonthly(){
  for(const n of turnNations()){const N=G.nations[n];if(!N||!N.alive||n==='중립'||N.raider)continue;const k=kingOf(n);
    if(k&&!N.wander){const p=(N.tax||1)*20;if(p>22)addPub(k,-(p-22)*.06);else if(p<18)addPub(k,(18-p)*.04);}
    for(const r of regionsOf(n)){const g=r.governor&&OFF(r.governor);if(g&&g.status==='active'){r.loyalty=clampN(r.loyalty+(pubOf(g)-50)/120,0,100);addPub(g,r.loyalty>72?.15:r.loyalty<35?-.25:0);}if(k)r.loyalty=clampN(r.loyalty+(pubOf(k)-50)/250,0,100);}
    // 살림이 거덜 난 컴퓨터 나라는 억지로 걷기도 한다
    if(n!==G.player&&k&&!N.wander){const c=capOf(n);if(c&&(c.gold||0)<80&&pubOf(k)>32&&Math.random()<.08){const r=pick(regionsOf(n)),o=r.governor&&OFF(r.governor)||k;if(r.loyalty>35)exactApply(r,o,'gold');}}}
  for(const o of turnOfficers())if(o.status==='active'&&o.pub!=null)o.pub=Math.round((o.pub+(50-o.pub)*.006)*100)/100;}
// 묵은 곡식: 창고가 품을 만큼을 넘으면 넘는 몫이 달마다 조금씩 썩는다 (쌓아 두기만 하지 말고 진휼·교역·수송에 쓰게)
const granaryCap=r=>Math.round((5000+(r.pop||0)*.2)*(G.nations[r.owner]&&G.nations[r.owner].capital===r.id?2:1)/100)*100;
function granaryMonthly(){let lost=0;const w=[];for(const r of turnRegions()){const x=(r.food||0)-granaryCap(r);if(x<=200)continue;const l=Math.round(x*.05);r.food-=l;if(r.owner===G.player){lost+=l;w.push(r.displayName);}}if(lost>300&&(G.rotT==null||G.turn-G.rotT>=6)){G.rotT=G.turn;logMsg(`🌾 창고가 넘쳐 묵은 곡식 ${fmt(lost)}이 썩었다 (${w.slice(0,4).join('·')}${w.length>4?` 외 ${w.length-4}곳`:''}). 진휼하거나 팔거나 다른 고을로 보내세요.`);}}
// ---------- 의병: 일으키는 사람의 민심도에 따라 다섯 단계로 달라진다 ----------
// mul 모이는 수 · mix 보병/궁병/기병 비율 · tr 훈련도 · food 한 사람이 들고 오는 식량 · help 더해지는 도움
const MILITIA=[
  {at:42,n:'뜻있는 장정들',mul:1,mix:[1,0,0],tr:25,food:0,d:'괭이와 죽창을 든 장정 몇이 따른다'},
  {at:55,n:'마을 의병',mul:1.6,mix:[.8,.2,0],tr:32,food:2,d:'마을마다 의병이 나서고, 백성이 식량을 대 준다'},
  {at:65,n:'의병과 사냥꾼',mul:2.4,mix:[.6,.4,0],tr:42,food:3,d:'활 잘 쏘는 사냥꾼이 함께 오고, 식량도 넉넉히 모인다'},
  {at:75,n:'호족의 사병까지',mul:3.4,mix:[.5,.3,.2],tr:55,food:4,help:'delay',d:'호족이 기병을 보내고, 이웃 고을 백성이 길목을 막아 되치러 오는 군사를 한 달 늦춘다'},
  {at:85,n:'온 백성이 일어섬',mul:4.6,mix:[.45,.3,.25],tr:62,food:5,help:'all',d:'온 고을이 일어서고 숨어 있던 인재가 찾아온다. 이웃 고을까지 들썩인다'}];
const militiaTier=o=>{const p=pubOf(o);let t=-1;MILITIA.forEach((m,i)=>{if(p>=m.at)t=i;});return t;};
// 수: 고을이 클수록, 왕이 민심을 잃었을수록, 그 고을 민심이 낮았을수록 많고, 단계가 오르면 크게 는다. loy = 일어서기 전 민심
function militiaSize(o,r,king,loy){const t=militiaTier(o);if(t<0)return 0;const kp=king?pubOf(king):50,l=loy==null?r.loyalty:loy,d=(62-l)/40+(pubOf(o)-kp)/40;if(d<=0&&t<2)return 0;return Math.round(r.pop*.012*clampN(d,.25,1.4)*(kp>=50?.75:1)*MILITIA[t].mul/10)*10;}
// 단계에 맞는 병과로 나눈다 (그 나라가 뽑을 수 있는 병과 가운데)
function militiaTroops(nm,n,t){const ks=Object.keys(unitsOf(nm)||{}).filter(k=>UT[k]),cheap=f=>ks.filter(k=>f(UT[k].cls)).sort((a,b)=>UT[a].cost-UT[b].cost)[0],inf=cheap(c=>c==='spear'||c==='inf'||c==='shield')||ks[0],arc=cheap(c=>c==='archer')||inf,cav=cheap(c=>/cav$/.test(c))||inf,out={};
  const mix=MILITIA[t].mix;[[arc,mix[1]],[cav,mix[2]]].forEach(([k,q])=>{const v=Math.round(n*q/10)*10;if(v)out[k]=(out[k]||0)+v;});out[inf]=(out[inf]||0)+n-Object.values(out).reduce((a,b)=>a+b,0);return out;}
function militiaJoin(list,nm,king){let tot=0,food=0,top=-1;const w=[],old=king&&king.nation;for(const {o,r,l} of list){const n=militiaSize(o,r,king,l),t=militiaTier(o);if(n<50)continue;const M=MILITIA[t],had=troopsSum(r.troops),add=militiaTroops(nm,n,t);
    for(const k in add)r.troops[k]=(r.troops[k]||0)+add[k];mergeUnits(r,add,Object.fromEntries(Object.keys(add).map(k=>[k,M.tr])));r.train=Math.round(((r.train||0)*had+M.tr*n)/Math.max(1,had+n));r.pop=Math.max(1000,r.pop-n);if(M.food){r.food=(r.food||0)+n*M.food;food+=n*M.food;}tot+=n;top=Math.max(top,t);w.push(`${r.displayName} ${fmt(n)}명`);}
  if(!tot)return '';const M=MILITIA[top],lead=list.find(x=>militiaTier(x.o)===top)||list[0];let s=`의병 ${fmt(tot)}명이 모여들었다 — ${M.n} (${w.join(', ')})`;if(food)s+=`. 백성들이 식량 ${fmt(food)}을 대 주었다`;
  if(M.help){const ids=new Set(list.map(x=>x.r.id));let late=0;for(const m of G.marches)if(ids.has(m.to)&&m.nation===old&&m.turn===G.turn){m.delay=(m.delay||0)+1;late++;}if(late)s+='. 백성들이 길목을 막아 되치러 오는 군사가 한 달 늦어진다';}
  if(M.help==='all'){const near=[...new Set(list.flatMap(x=>neighborsOf(x.r.id)))].map(R).filter(x=>x.owner===old).slice(0,4);for(const x of near){x.order=Math.max(0,x.order-12);x.loyalty=Math.max(0,x.loyalty-7);shave(x.troops,troopsSum(x.troops)*.06);}if(near.length)s+=`. ${near.map(x=>x.displayName).join('·')} 백성도 들썩인다`;
    const p=makeRoninNear(lead.r.id),h=newOfficer(nm,{name:p.name,role:p.role,stats:p.stats,age:p.age,loyalty:80,location:lead.r.id,sprite:p.sprite});h.merit=5;h.health=85;const rs=ranksOf(nm);h.rank=rs[rs.length-1].id;s+=`. 숨어 지내던 ${cJo(p.name,'이','가')} 뜻을 듣고 찾아왔다`;}
  return s;}
// 내 민심도로 따를 의병이 어느 단계인지 (인물 창·모반 창)
const militiaWord=o=>{const t=militiaTier(o),nx=MILITIA[t+1];return `${t<0?'따르는 의병 없음':`${t+1}단계 「${MILITIA[t].n}」`}${nx?` · 민심도 ${nx.at}이면 「${nx.n}」`:''}`;};
// 방랑군의 의병 모집도 민심도를 따른다 (0.8~1.8배)
{const _wr=wRecruitPlan;wRecruitPlan=function(r){const p=_wr(r),me=meOf();if(!p||!me)return p;const m=clampN(.8+Math.max(0,militiaTier(me)+1)*.2,.8,1.8);const used=Math.max(0,p.max-p.left);p.max=Math.max(50,Math.floor(p.max*m/10)*10);p.n=p.left=Math.max(0,p.max-used);p.cost=Math.round(p.left*p.per);p.done=p.left<10;return p;};}

// ==================== 3. 가족 관계도 ====================
// 역사 기록에 남은 아버지 (게임 안에 그 사람이 없으면 이름만 보인다)
const HIST_FATHER={'대소':'금와왕','온조':'우태','비류':'우태','소서노':'연타발','태조왕':'고추가 재사','고국천왕':'신대왕','산상왕':'신대왕','발기':'신대왕','연우':'신대왕','계수':'신대왕','동천왕':'산상왕','중천왕':'동천왕','미천왕':'돌고','고국원왕':'미천왕','소수림왕':'고국원왕','고국양왕':'고국원왕','광개토왕':'고국양왕','장수왕':'광개토왕','양원왕':'안원왕','평원왕':'양원왕','영양왕':'평원왕','영류왕':'평원왕',
  '근초고왕':'비류왕','근구수':'근초고왕','근구수왕':'근초고왕','침류왕':'근구수왕','진사왕':'근구수왕','아신왕':'침류왕','개로왕':'비유왕','성왕':'무령왕','위덕왕':'성왕','의자왕':'무왕','눌지 마립간':'내물 마립간','자비 마립간':'눌지 마립간','소지 마립간':'자비 마립간','법흥왕':'지증왕','문무왕':'태종무열왕','김유신':'김서현','김흠순':'김서현','반굴':'김흠순','관창':'품일','김법민':'무열왕','김문왕':'무열왕','김인문':'무열왕','연남생':'연개소문','연남건':'연개소문','연남산':'연개소문','연개소문':'연태조','연정토':'연태조','부여융':'의자왕','부여태':'의자왕','부여효':'의자왕','부여창':'성왕'};
// saved: 예전 저장을 불러온 때 (나이는 건드리지 않는다)
function histFamilies(saved){for(const c of G.officers){const fn=HIST_FATHER[c.hn0||c.name];if(!fn)continue;const f=G.officers.find(x=>x!==c&&(x.hn0||x.name)===fn);if(!saved&&f&&f.age<c.age+17&&c.age<=45)f.age=c.age+17+nameHash(f.name)%4;/* 기록에 맞게 아버지 나이를 올린다 */if(!f||f.age-c.age<14||(f.children||[]).some(k=>k.id===c.id))continue;(f.children=f.children||[]).push({name:c.name,born:G.year-c.age,role:'왕자',joined:true,id:c.id});f.children.sort((a,b)=>a.born-b.born);linkKin(f,c);if(f.spouse)f.spouse.born=Math.min(f.spouse.born||9999,G.year-c.age-17-nameHash(f.spouse.name)%4);}histSibs();}
// 아버지가 같은 형제끼리, 그리고 삼촌과 조카를 피붙이로 잇는다
function histSibs(){const by={};for(const o of G.officers){const f=HIST_FATHER[o.hn0||o.name];if(f)(by[f]=by[f]||[]).push(o);}
  for(const f in by){const L=by[f];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){linkKin(L[i],L[j]);for(const [a,b] of [[L[i],L[j]],[L[j],L[i]]])for(const c of a.children||[])if(c.id&&OFF(c.id))linkKin(OFF(c.id),b);}}}
const ftOff=id=>'o'+id;
function ftNorm(key){if(key&&key[0]==='k'){const [p,i]=key.slice(1).split('.').map(Number),c=OFF(p)&&(OFF(p).children||[])[i];if(c&&c.id&&OFF(c.id))return ftOff(c.id);}return key;}
const ftFather=id=>{for(const f of G.officers){const i=(f.children||[]).findIndex(c=>c.id===id);if(i>=0)return {f,i};}return null;};
const ftWives=o=>[...(o.spouse?[o.spouse]:[]),...(o.consorts||[])];// 0 = 본처(배우자)
const ftHasMain=o=>o.spouse?1:0;
function ftMotherKey(f,c){const ws=ftWives(f);if(!ws.length)return null;let i=c.mother?ws.findIndex(w=>w.name===c.mother):0;if(i<0)i=0;return `s${f.id}.${i}`;}
// 한 사람의 정보와 이어진 사람들
function ftNode(key){key=ftNorm(key);const t=key[0],body=key.slice(1);
  if(t==='o'){const o=OFF(+body);if(!o)return null;const fa=ftFather(o.id),h=(!fa||isF(fa.f)&&!fa.f.spouse)&&hfOf(o);return {key,o,name:o.name,age:o.age,dead:o.status==='dead',male:true,father:fa?ftOff(fa.f.id):null,fatherName:h||null,mother:fa?ftMotherKey(fa.f,fa.f.children[fa.i]):null,spouses:ftWives(o).map((w,i)=>`s${o.id}.${i}`),children:(o.children||[]).map((c,i)=>ftNorm(`k${o.id}.${i}`)),sibs:fa?fa.f.children.map((c,i)=>ftNorm(`k${fa.f.id}.${i}`)).filter(k=>k!==key):h?G.officers.filter(x=>x!==o&&hfOf(x)===h&&!ftFather(x.id)).map(x=>ftOff(x.id)):[]};}
  if(t==='k'){const [p,i]=body.split('.').map(Number),f=OFF(p),c=f&&(f.children||[])[i];if(!c)return null;return {key,c,name:c.name,age:G.year-c.born,father:ftOff(p),mother:ftMotherKey(f,c),spouses:[],children:[],sibs:f.children.map((x,j)=>ftNorm(`k${p}.${j}`)).filter(k=>k!==key),spouseName:c.spouseName};}
  if(t==='s'){const [p,i]=body.split('.').map(Number),h=OFF(p),w=h&&ftWives(h)[i];if(!w)return null;const fam0=famOff(w),fam=fam0&&fam0.name!==w.name?fam0:null;const kids=(h.children||[]).map((c,j)=>({c,k:ftNorm(`k${p}.${j}`)})).filter(x=>ftMotherKey(h,x.c)===`s${p}.${i}`).map(x=>x.k);
    wifePersona(w,h);return {key,w,name:w.name,age:mateAge(w,h),wife:!(i>=ftHasMain(h)),father:null,mother:null,fam:fam?ftOff(fam.id):null,spouses:[ftOff(p)],children:kids,sibs:[]};}
  return null;}
// 그 사람이 여자인가 (배우자·첩은 주인과 반대)
function ftFem(key){const n=ftNode(key);if(!n)return false;if(n.o)return isF(n.o);if(n.c)return !!n.c.fem;return !isF(OFF(+n.spouses[0].slice(1)));}
function ftRelWord(key,focusKey,F){if(key===focusKey)return '';const n=ftNode(key);if(F.father===key||F.mother===key)return ftFem(key)?'어머니':'아버지';if(F.spouses.includes(key)){if(key[0]==='o')return ftFem(key)?'아내':'남편';const m=ftFem(key);return n&&n.wife?(m?'본처':'남편'):m?'첩':'남첩';}if(F.children.includes(key))return ftFem(key)?'딸':'아들';if(F.sibs.includes(key)){return n&&F.age!=null?(n.age>=F.age?(ftFem(key)?'누이(손위)':'형'):ftFem(key)?'누이동생':'아우'):'형제';}return '';}
function ftCard(key,focusKey,F,extra){const n=ftNode(key);if(!n)return '';const me=meOf(),on=key===focusKey,rel=extra||ftRelWord(key,focusKey,F),o=n.o;
  const pic=natFace(kinFace(key,on?60:46),o?natOf(o):n.w?natOf(OFF(+n.spouses[0].slice(1))||{}):n.father?natOf(OFF(+n.father.slice(1))||{}):null);
  const tags=[o&&o.king?'<span class="tag gold">왕</span>':'',o&&me&&o.id===me.id?'<span class="tag gold">나</span>':'',isHeirKey(key)?'<span class="tag gold">태자</span>':'',n.dead?'<span class="tag">세상을 떠남</span>':o&&o.status==='captive'?'<span class="tag red">포로</span>':o&&o.status==='ronin'?'<span class="tag">재야</span>':''].join('');
  const sub=o?`${n.dead?'':n.age+'세 · '}${esc(o.nation)} ${esc(o.role)}${n.dead&&on?`<br>🕯 ${esc(deadWhen(o))}, ${esc(deadWhy(o))}${deadBy(o)?`<br>${esc(deadBy(o))}`:''}`:''}`:n.w?`${n.age}세`:`${n.age}세${n.age<16?' · 아직 어림':''}`;
  return `<button class="ft-card${on?' on':''}${n.dead?' dead':''}" data-ft="${key}"${o&&n.dead?` data-dead="${o.id}"`:''}>${pic}<span class="ft-txt">${rel?`<small class="ft-rel">${rel}</small>`:''}<span><b>${esc(n.name)}</b> ${tags}</span><small class="muted">${sub}</small>${o&&!n.dead?`<small>${personaTag(o)}${F.o&&!on&&F.o!==o?` 친밀 ${bondOf(F.o,o)} ${compatTag(F.o,o)}`:''}</small>`:''}${n.w?`<small>${personaTag(n.w)} ${F.o&&!on?compatTag(F.o,n.w):''}</small>`:''}${n.c?kidLine(OFF(+n.father.slice(1)),n.c):''}</span></button>`;}
function familyTree(key,back){key=ftNorm(key||UI.ftKey||ftOff(G.me));let F=ftNode(key);if(!F){key=ftOff(G.me);F=ftNode(key);}if(!F)return;UI.relTab='one';if(F.o)UI.relFocus=F.o.id;relSeed();
  UI.ftHist=UI.ftHist||[];if(!back&&UI.ftKey&&UI.ftKey!==key)UI.ftHist.push(UI.ftKey);if(UI.ftHist.length>30)UI.ftHist.shift();UI.ftKey=key;const C=(k,x)=>ftCard(k,key,F,x);
  const fa=F.father&&ftNode(F.father);const gpa=fa&&(fa.father?C(fa.father,'할아버지'):fa.fatherName?`<div class="ft-card ghost"><span class="ft-ini">${esc(fa.fatherName.slice(0,1))}</span><span class="ft-txt"><small class="ft-rel">할아버지</small><b>${esc(fa.fatherName)}</b><small class="muted">기록에만 남음</small></span></div>`:'');
  const parents=F.father||F.mother?`${F.father?C(F.father):''}${F.mother?`<span class="ft-tie"></span>${C(F.mother)}`:''}${F.fatherName&&hNm(OFF(+(F.father||'o0').slice(1)))!==F.fatherName?`<div class="ft-card ghost"><span class="ft-ini">${esc(F.fatherName.slice(0,1))}</span><span class="ft-txt"><small class="ft-rel">아버지</small><b>${esc(F.fatherName)}</b><small class="muted">기록에만 남음</small></span></div>`:''}`:F.fatherName?`<div class="ft-card ghost"><span class="ft-ini">${esc(F.fatherName.slice(0,1))}</span><span class="ft-txt"><small class="ft-rel">아버지</small><b>${esc(F.fatherName)}</b><small class="muted">기록에만 남음</small></span></div>`:F.fam?C(F.fam,'집안'):'';
  const old=F.sibs.filter(k=>ftNode(k)&&ftNode(k).age>=F.age),yng=F.sibs.filter(k=>!old.includes(k));
  const inlaw=F.spouses.filter(k=>k[0]==='s').map(k=>ftNode(k)).filter(n=>n&&n.fam).map(n=>C(n.fam,`${n.name} 집안`)).join('');
  // 자식은 어머니별로 묶고, 손주는 그 아래 작게
  const groups=[];for(const k of F.children){const n=ftNode(k);if(!n)continue;const m=F.o?n.mother:null;let g=groups.find(x=>x.m===m);if(!g)groups.push(g={m,ks:[]});g.ks.push(k);}
  const kids=groups.map(g=>`<div class="ft-group">${g.m&&F.spouses.length>1?`<small class="muted">${esc((ftNode(g.m)||{}).name||'')} 소생</small>`:''}<div class="ft-row">${g.ks.map(k=>{const n=ftNode(k),gc=n.children||[];return `<div class="ft-col">${C(k)}${gc.length?`<div class="ft-sub"><small class="muted">손주</small>${gc.map(q=>{const m=ftNode(q);return m?`<button class="tiny" data-ft="${q}">${esc(m.name)} ${m.age}세</button>`:'';}).join('')}</div>`:''}</div>`;}).join('')}</div></div>`).join('');
  const o=F.o,known=new Set([key,F.father,F.mother,fa&&fa.father,F.fam,...F.spouses,...F.children,...F.sibs,...F.spouses.map(k=>(ftNode(k)||{}).fam)].filter(Boolean));
  const other=o?(o.kin||[]).map(OFF).filter(x=>x&&!known.has(ftOff(x.id))):[];
  const ours=officersOf(G.player).filter(x=>x.status==='active').sort((a,b)=>(b.id===G.me)-(a.id===G.me)||(b.king?1:0)-(a.king?1:0)||a.name.localeCompare(b.name,'ko'));
  const me0=meOf(),live=o&&!F.dead;
  modal(`<h2>🫱 인물 관계도</h2>${relTabs('one')}
    <div class="line" style="flex-wrap:wrap;gap:6px">${UI.ftHist.length?'<button class="small" id="ft-back">← 앞 사람</button>':''}<select id="ft-sel"><option value="">인물 고르기…</option>${ours.map(x=>`<option value="${x.id}"${o===x?' selected':''}>${esc(x.name)}${x.id===G.me?' (나)':x.king?' (왕)':''}</option>`).join('')}</select>${o&&!F.dead?`<small class="muted">충성 ${o.king?'-':Math.round(o.loyalty)} · 민심도 ${Math.round(pubOf(o))} · ${o.location&&R(o.location)?esc(R(o.location).displayName):'—'}${me0&&me0!==o?` · 나와 ${relWord(me0,o)} (친밀 ${bondOf(me0,o)}${feudOf(me0,o)?', 원한 '+Math.round(feudOf(me0,o)):''})`:''}</small>`:''}</div><h4>👪 가족 <small class="muted">자식은 부모의 성격과 재능을 닮습니다 · 누르면 그 사람 중심으로, 오른쪽 클릭하면 상세정보</small></h4>
    <div class="ft">${gpa?`<div class="ft-row">${gpa}</div><i class="ft-line"></i>`:''}${parents?`<div class="ft-row">${parents}</div><i class="ft-line"></i>`:''}
      <div class="ft-row mid">${old.map(k=>C(k)).join('')}${C(key)}${F.spouses.map(k=>`<span class="ft-tie"></span>${C(k)}`).join('')}${F.spouseName?`<span class="ft-tie"></span><div class="ft-card ghost"><span class="ft-ini w">${esc(F.spouseName.slice(0,1))}</span><span class="ft-txt"><small class="ft-rel">배우자</small><b>${esc(F.spouseName)}</b></span></div>`:''}${yng.map(k=>C(k)).join('')}</div>
      ${kids?`<i class="ft-line"></i><div class="ft-row kids">${kids}</div>`:`<p class="small muted" style="text-align:center">자식이 없습니다.</p>`}</div>
    ${inlaw||other.length?`<h4>그 밖의 피붙이·인척</h4><div class="ft-row left">${inlaw}${other.map(x=>C(ftOff(x.id),kinWord(x,o)||(x.name[0]===F.name[0]?'일가':'인척'))).join('')}</div>`:''}
    ${live?ftTies(o):''}
    <div class="modal-btns">${isKing()&&F.key!==ftOff(G.me)&&heirable(key)?`<button data-hk="${key}">👑 태자 책봉 · 왕위 계승…</button>`:''}${debutNodeBtn(F)}${live?`<button onclick="officerDetail(${o.id})">👤 자세히 보기</button>`:''}<button class="primary" onclick="closeModal()">닫기</button></div>`,box=>{
    box.classList.add('ft-box');box.querySelectorAll('[data-ft]').forEach(b=>b.onclick=()=>familyTree(b.dataset.ft));const bk=box.querySelector('#ft-back');if(bk)bk.onclick=()=>familyTree(UI.ftHist.pop(),true);
    box.querySelector('#ft-sel').onchange=e=>{if(e.target.value)familyTree(ftOff(+e.target.value));};box.querySelectorAll('[data-rc]').forEach(b=>b.onclick=()=>{const [x,y]=b.dataset.rc.split('-').map(Number),res=reconcile(x,y);toast(res.msg,3500);logMsg(res.msg,'event');refreshAll();familyTree(key,true);});
    box.querySelectorAll('[data-as]').forEach(b=>b.onclick=()=>{const t=OFF(+b.dataset.t),p=assassinOdds(meOf(),t,b.dataset.as);ask('🔪 암살',`${personalEventArt(b.dataset.as==='self'?'personalDuel':'assassinationAttempt')}<p><b>${esc(t.name)}</b>을(를) ${b.dataset.as==='self'?'직접 찾아가 노립니다 (일기토로 겨룹니다). 행동력 '+apOf('assassinSelf')+' 소모':`자객을 파견해 노립니다. 금전 ${KILL_GOLD} 소모. 성공할 듯 <b>${Math.round(p*100)}%</b>`}.</p><p class="small muted">들키면 공이 깎이고 관등이 떨어지며 왕의 신임을 잃습니다. 그 사람과 피붙이·의형제·친한 벗의 원한도 삽니다.</p>`,[{label:'그만두기',value:0},{label:'🔪 노린다',value:1,cls:'danger'}]).then(v=>{if(v)assassinTry(t.id,b.dataset.as);});});const hk=box.querySelector('[data-hk]');if(hk)hk.onclick=()=>throneDialog(hk.dataset.hk);});}
// 가족 관계도 아래: 가까운 사람과 원한 (이름을 누르면 그 사람 중심으로)
function ftTies(o){const kin=new Set(kinOf(o)),all=G.officers.filter(x=>x!==o&&x.status==='active'),pm=personaMates(personaOf(o));
  const friends=relSortBy(all.filter(x=>!kin.has(x)&&!isSworn(o,x)&&bondOf(o,x)>=(x.nation===o.nation?25:15)&&feudOf(o,x)<20).sort((a,b)=>bondOf(o,b)-bondOf(o,a)).slice(0,20),o,null),foes=relSortBy(all.filter(x=>feudOf(o,x)>=10),o,(a,b)=>feudOf(o,b)-feudOf(o,a)),gr=Object.entries(o.grudge||{}).filter(([n,v])=>v>=5);
  const row=(x,right)=>`<div class="wd-m rel-row"><button class="ft-name" data-ft="${ftOff(x.id)}">${natFace(portraitHTML(x,42),natOf(x))}<span><b>${esc(x.name)}</b>${x.king?' <span class="tag gold">왕</span>':''}${x.id===G.me?' <span class="tag gold">나</span>':''} <small class="muted">${x.age}세</small> ${personaTag(x)} ${compatTag(o,x)}</span></button><div class="line">${right}</div></div>`;
  return `<div class="det-cols"><div><h4>🍶 가까운 사이 ${friends.length}</h4><div class="wd-list">${friends.map(x=>row(x,`<small style="color:#9fd68a">${relWord(o,x)} (${bondOf(o,x)})</small>`)).join('')||'<p class="small muted">아직 없습니다.</p>'}</div></div>
    <div><h4>😠 원한 ${foes.length}</h4><div class="wd-list">${foes.map(x=>row(x,`<small style="color:#ff9a8a">${feudOf(o,x)>=50?'원수':'사이 나쁨'} (${Math.round(feudOf(o,x))})</small>${isKing()&&x.nation===G.player&&o.nation===G.player?`<button class="small" data-rc="${o.id}-${x.id}">🤝 화해시키기</button>`:''}${o.id===G.me?`<button class="small danger" data-as="hire" data-t="${x.id}">🔪 자객 파견 ${killTag('hire')}</button><button class="small danger" data-as="self" data-t="${x.id}">🗡 직접 암살 ${killTag('self')}</button>`:''}`)).join('')||'<p class="small muted">없습니다.</p>'}</div>
      ${gr.length?`<h4>🔥 나라에 품은 원한</h4><p class="small">${gr.map(([n,v])=>`${esc(n)} ${Math.round(v)}`).join(' · ')}</p>`:''}</div></div><p class="small muted">${PERSONA[personaOf(o)].n} 성격은 ${bentWord(o)}이며, ${pm.g.join('·')} 성격과 잘 통하고, ${pm.b.join('·')} 성격과 안 맞습니다.</p>`;}
// 「한 사람의 관계도」는 가족과 친밀·원한을 한 창에서 보여 준다
{const _rd=relationsDialog;relationsDialog=function(focus){if(focus!=null)return familyTree(ftOff(focus));if(UI.relTab==='one'||UI.relTab==='fam')return familyTree(UI.ftKey||(UI.relFocus!=null?ftOff(UI.relFocus):null),true);return _rd.apply(this,arguments);};}

// 관계도에서 오른쪽 클릭 = 그 인물의 상세정보 (돌아오는 단추를 함께 둔다)
const relBack=()=>UI.relTab==='all'?relationsDialog():familyTree(UI.ftKey,true);
function relDetail(key){let n=ftNode(key);if(!n)return;if(n.w&&mateOff(n.w)){key=ftOff(mateOff(n.w).id);n=ftNode(key);}
  if(n.o){officerDetail(n.o.id);const m=$('modal-box').querySelector('.modal-btns');if(m){m.querySelectorAll('button').forEach(b=>{if(/관계도/.test(b.textContent))b.remove();});m.insertAdjacentHTML('afterbegin','<button onclick="relBack()">← 관계도로</button>');}return;}
  // 배우자·첩·어린 자식은 인재가 아니므로 간단한 창으로 보여 준다
  const h=n.w?OFF(+n.spouses[0].slice(1)):OFF(+n.father.slice(1)),x=n.w||n.c;if(n.c)kidGene(h,n.c);const pk=n.w||G.year-n.c.born>=5?PERSONA[personaOf(x)]:null,fm=ftFem(key),kv=[['나이',n.age+'세'],['성별',fm?'여자':'남자'],[n.w?(fm?'남편':'아내'):isF(h)?'어머니':'아버지',esc(h.name)]];
  if(n.w)kv.push(['신분',fm?(n.wife?'본처':'첩'):n.wife?'남편':'남첩'],['집안',n.fam?esc(ftNode(n.fam).name)+' 집안':n.w.kind==='royal'?esc(n.w.from||'')+' 왕실':n.w.rid&&R(n.w.rid)?esc(R(n.w.rid).displayName)+' 집안':'알려지지 않음'],['자식',n.children.map(k=>{const c=ftNode(k);return c?esc(c.name)+' '+c.age+'세':'';}).filter(Boolean).join(' · ')||'없음'],['둘 사이',compatTag(h,n.w)||'보통']);
  else kv.push([isF(h)?'아버지':'어머니',n.mother&&ftNode(n.mother)?esc(ftNode(n.mother).name):'—'],['배우자',n.spouseName?esc(n.spouseName):'미혼']);
  modal(`<h2>👤 ${esc(n.name)}</h2><div class="kv">${kv.map(([a,b])=>`<span>${a}</span><span>${b}</span>`).join('')}<span>성격</span><span>${pk?personaTag(x):'아직 모름'}</span></div>${n.c?`<p>${kidLine(h,n.c)}</p>`:''}${pk?`<p class="small muted">${esc(pk.d||pk.desc||'')}</p>`:''}<div class="modal-btns"><button onclick="relBack()">← 관계도로</button>${debutNodeBtn(n)}<button class="primary" onclick="closeModal()">닫기</button></div>`);}
document.addEventListener('contextmenu',e=>{const c=e.target&&e.target.closest&&e.target.closest('#modal-box [data-ft],#modal-box [data-op]');if(!c)return;e.preventDefault();relDetail(c.dataset.ft||ftOff(+c.dataset.op));});

// ==================== 부모를 닮는 자식 ====================
// 성격마다 잘 물려주는 능력과 특기
const PERSONA_APT={loyal:{lead:4,cha:3},ambit:{lead:4,war:3},warm:{cha:6,pol:1},just:{pol:5,int:2},bold:{war:5,cha:2},cool:{int:6,pol:1},care:{pol:4,int:3},sly:{int:4,cha:3}};
const PERSONA_SKILL={loyal:['inspire','guard','iron'],ambit:['charge','roar','tactics'],warm:['virtue','medic','firstaid'],just:['discipline','taxman','siegeDef'],bold:['hero','horse','archery'],cool:['foresight','confuse','ambush'],care:['logistics','build','farm'],sly:['spy','rumor','trade']};
// 배우자·첩의 성격: 늘 같은 사람은 같은 성격 (그 사람이 게임 속 인물이면 그 인물의 성격)
function wifePersona(w,owner){if(!w)return null;if(PERSONA[w.persona])return w.persona;const x=typeof w.from==='number'&&OFF(w.from);w.persona=x&&x.name===w.name?personaOf(x):Object.keys(PERSONA)[nameHash(w.name+'|'+(owner?owner.id:0))%8];return w.persona;}
// 배우자·첩이 게임 속 인물이면 그 인물
const mateOff=w=>{const x=w&&(w.off?OFF(w.off):typeof w.from==='number'?OFF(w.from):null);return x&&x.name===w.name?x:null;};
const wifeTag=(w,owner)=>w?(wifePersona(w,owner),personaTag(w)):'';
const momOf=(p,c)=>{const ws=ftWives(p);return c.mother&&ws.find(w=>w.name===c.mother)||ws[0]||null;};
// 타고난 성격과 재질: 성격은 어머니·아버지에게서 넷 중 셋, 나머지는 제 것. 재질은 부모·외가의 특기에서
function kidGene(p,c){if(c.persona||c.id)return c;const m=momOf(p,c),mp=m&&wifePersona(m,p),fp=personaOf(p),h=nameHash(c.name+'|'+c.born+'|'+p.id),r=(h%1000)/1000,all=Object.keys(PERSONA);c.persona=mp&&r<.38?mp:r<(mp?.76:.6)?fp:all[(h>>>10)%8];
  if((h>>>4)%100<48){const x=m&&famOff(m),pool=[...skillsOf(p),...(x?skillsOf(x):[]),...(mp?PERSONA_SKILL[mp]:[]),...PERSONA_SKILL[c.persona]].filter(k=>SKILLS[k]);if(pool.length)c.trait=pool[(h>>>14)%pool.length];}return c;}
// 능력에 더해지는 몫: 어머니 성격 + 아버지·자기 성격의 절반 + 외가 어른의 재주 + 부모 금실
function kidBonus(p,c){const m=momOf(p,c),b={lead:0,war:0,int:0,pol:0,cha:0},add=(ps,q)=>{const a=PERSONA_APT[ps];for(const k in a||{})b[k]+=a[k]*q;};if(m)add(wifePersona(m,p),1);add(personaOf(p),.5);add(c.persona,.5);const x=m&&famOff(m);if(x)for(const k in b)b[k]+=clampN(((x.stats||{})[k]-55)*.12,-2,5);const g=m?compat(p,m):0;if(g>0)for(const k in b)b[k]+=1;if(g<0)b.cha-=2;for(const k in b)b[k]=Math.round(b[k]-1.6);return b;}// 고루 오르기보다 닮은 쪽이 도드라지게 평균을 낮춘다
const kidTalent=(p,c)=>Object.entries(kidBonus(p,c)).filter(([k,v])=>v>=3).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k])=>STAT_NAMES[k]);
// 어릴 때는 커 가며 하나씩 드러난다: 다섯 살 성격, 여덟 살 재능, 열 살 특기 재질
function kidLine(p,c){if(!p||c.id)return '';kidGene(p,c);const a=G.year-c.born;if(a<5)return '<small class="muted">성격은 아직 모름</small>';const t=a>=8?kidTalent(p,c):[];return `<small>${personaTag(c)}${t.length?` ${t.join('·')}에 재능`:''}${a>=10&&c.trait?` · 「${SKILLS[c.trait].name}」 재질`:''}${a>=10?` · <b>${kidPath(p,c)}</b> 재목`:''}</small>`;}
// 장성해 인물이 될 때 한 번 반영한다
function kidGrow(p,c){if(!c.id||c.grown)return;c.grown=true;const o=OFF(c.id);if(!o||!c.persona)return;o.persona=c.persona;o.pub=null;const b=kidBonus(p,c),up=[];for(const k in b)if(o.stats[k]!=null){o.stats[k]=clampN(o.stats[k]+b[k],15,99);if(b[k]>=3)up.push(`${STAT_NAMES[k]} +${b[k]}`);}
  let tr='';if(c.trait&&!skillsOf(o).includes(c.trait)&&skillsOf(o).length<SKILL_MAX){o.skills.push(c.trait);tr=SKILLS[c.trait].name;}
  if(isPlayer(o.nation)&&(p.id===G.me||p.king)){const m=momOf(p,c),like=m&&m.persona===c.persona?'어머니':personaOf(p)===c.persona?'아버지':'';logMsg(`👪 ${cJo(o.name,'은','는')} ${like?like+'를 닮아 ':''}${PERSONA[c.persona].n} 성격으로 자랐다${up.length?` (${up.join(', ')})`:''}${tr?`. 「${tr}」 특기를 타고났다`:''}.`,'event');}}
function geneMonthly(){for(const p of turnOfficers()){if(!p.children||!p.children.length)continue;for(const c of p.children)if(c.id)kidGrow(p,c);else kidGene(p,c);}
  // 금실: 성격이 잘 통하는 부부는 아이를 더 잘 얻는다
  for(const o of turnOfficers()){if(o.status!=='active'||o.age<18||o.age>48||kidSkip(o))continue;const ws=ftWives(o);if(!ws.length)continue;for(const w of ws){wifePersona(w,o);if(compat(o,w)>0&&Math.random()<(o.id===G.me?.012:.003)){const c=addChild(o,G.year);if(w!==o.spouse)c.mother=w.name;else delete c.mother;c.persona=null;kidGene(o,c);if(isPlayer(o.nation)&&(o.id===G.me||o.king))logMsg(`금실 좋은 ${cJo(o.name,'과','와')} ${w.name} 사이에 아이 ${cJo(c.name,'이','가')} 태어났다.`,'big');break;}}}
  // 본처와 첩의 궁합: 안 맞으면 시기가 깊어지고, 통하면 누그러진다
  const me=meOf();if(me&&me.spouse)for(const c of me.consorts||[]){wifePersona(c,me);const g=compat(me.spouse,c);if(g<0)me.spouse.jeal=Math.min(60,(me.spouse.jeal||0)+.9);else if(g>0)me.spouse.jeal=Math.max(0,(me.spouse.jeal||0)-.4);}}
// 첩이 있는 집: 아이의 어머니를 정해 둔다 (왕은 court.js가 이미 정한다)
{const _ac3=addChild;addChild=function(p,born){const c=_ac3.apply(this,arguments),cs=p&&p.consorts||[];if(c&&!c.mother&&!p.king&&cs.length&&(!p.spouse||Math.random()<cs.length/(cs.length+1.5)))c.mother=pick(cs).name;return c;};}

// ==================== 4. 태자 책봉 · 왕위 계승 ====================
// 태자: N.heir = 'o인물' 또는 'k아버지.몇째' (자라서 출사하면 저절로 그 인물을 가리킨다)
function heirKeyOf(n){const N=G.nations[n];if(!N||!N.heir)return null;const k=ftNorm(N.heir),x=ftNode(k);if(!x||x.dead||(x.o&&(x.o.status!=='active'||x.o.nation!==n||x.o.king)))return null;return k;}
function isHeirKey(key){for(const n of NATION_IDS){const N=G.nations[n];if(N&&N.alive&&N.heir&&heirKeyOf(n)===key)return true;}return false;}
function heirable(key){const n=G.player,x=ftNode(key);if(!x||x.w)return false;if(x.o)return x.o.status==='active'&&x.o.nation===n&&!x.o.king;const f=OFF(+x.father.slice(1));return !!(f&&f.nation===n&&f.status!=='dead');}
// 자식(아직 인물이 아닌)을 인물로 만든다
function heirOfficer(n,key,old){const x=ftNode(key);if(!x)return null;if(x.o)return x.o;const c=x.c,f=OFF(+x.father.slice(1)),cap=capOf(n);c.joined=true;const st={};for(const k of ['lead','war','int','pol','cha'])st[k]=clampN(Math.round(rint(40,85)*.55+((f.stats||{})[k]||55)*.45),25,95);
  const h=newOfficer(n,{name:c.name,role:'장군',stats:st,age:G.year-c.born,loyalty:100,location:cap?cap.id:null,sprite:f.sprite,fem:!!c.fem});c.id=h.id;h.merit=30;h.health=rint(78,100);linkKin(h,f);for(const s of f.children||[])if(s.id&&s.id!==h.id)linkKin(h,OFF(s.id));kidGrow(f,c);return h;}
// 신하들의 마음: 밀려난 자식, 새 왕과 서먹하거나 원한 있는 사람, 야심가, 강직한 사람이 흔들린다
function crownMood(n,h,old,mul){const out=[];const bio=old&&(old.children||[]).some(c=>c.id&&c.id===h.id),hAge=h.age||0,sons=new Set((old&&old.children||[]).filter(c=>c.id&&c.id!==h.id).map(c=>c.id)),oldKin=new Set(old?kinOf(old).map(x=>x.id):[]);
  for(const o of officersOf(n)){if(o===h||o===old||o.status!=='active'||o.king)continue;let l=0;const why=[],b=h.id!=null?bondOf(h,o):10,f=h.id!=null?feudOf(h,o):0,ps=personaOf(o);
    if(sons.has(o.id)){const elder=o.age>hAge;l-=elder?24:bio?12:20;why.push(elder?'맏이인데 밀려남':'왕자인데 밀려남');if(ps==='ambit')l-=6;}
    else if(oldKin.has(o.id)&&!bio){l-=9;why.push('왕실 집안이 밀려남');}
    if(f>=25){l-=12;why.push('새 왕과 원한이 있음');}else if(b<18){l-=6;why.push('새 왕과 서먹함');}else if(b>=45){l+=6;why.push('새 왕과 가까움');}
    if(ps==='just'&&!bio){l-=5;why.push('핏줄이 아니라 못마땅함');}if(ps==='ambit'&&(o.merit||0)>(h.merit||0)&&!bio){l-=6;why.push('자기가 더 낫다고 여김');}const c=h.stats?compat(h,o):0;if(c){l+=c*3;why.push(c>0?'성격이 통함':'성격이 안 맞음');}
    if(pubOf(h)>=65)l+=2;l=Math.round(l*(mul||1));if(l)out.push({o,l,why});}
  return out.sort((a,b)=>a.l-b.l);}
function crownReact(n,h,old,mul){const m=crownMood(n,h,old,mul);for(const x of m){if(x.o.id!==G.me)x.o.loyalty=clampN(x.o.loyalty+x.l,0,100);if(x.l<=-8){if(old&&old.status==='active')addBond(old,x.o,x.l*.5);addBond(h,x.o,x.l*.4);if(x.l<=-15)addFeud(h,x.o,-x.l*.8);}}
  const bad=m.filter(x=>x.l<=-8&&x.o.id!==G.me);if(isPlayer(n)&&bad.length)logMsg(`😠 ${h.name}의 일로 ${bad.slice(0,4).map(x=>`${x.o.name}(${x.why[0]})`).join(', ')}${bad.length>4?` 외 ${bad.length-4}명`:''}의 충성이 크게 떨어졌다.`,'war');return m;}
function setHeir(n,key){const N=G.nations[n],x=ftNode(key);if(!x)return null;const old=kingOf(n);N.heir=key;const h=x.o||{name:x.name,age:x.age,merit:0,stats:null,pub:50,id:null};
  if(x.o){x.o.loyalty=Math.min(100,x.o.loyalty+15);if(old)addBond(old,x.o,12);return crownReact(n,x.o,old,.4);}
  // 아직 어린 자식이면 형들의 마음만 상한다
  const m=[];for(const c of old&&old.children||[]){const s=c.id&&OFF(c.id);if(s&&s.status==='active'&&s.nation===n&&s.age>x.age){const l=-9;s.loyalty=clampN(s.loyalty+l,0,100);addBond(old,s,-5);m.push({o:s,l,why:['맏이인데 밀려남']});}}
  if(isPlayer(n)&&m.length)logMsg(`😠 아우 ${cJo(h.name,'이','가')} 태자가 되자 ${m.map(q=>q.o.name).join('·')}의 충성이 떨어졌다.`,'war');return m;}
// 왕위에 올린다. old가 살아 있으면 물러난 왕은 으뜸 신하로 남는다
function crown(n,key,old,how){const N=G.nations[n],h=heirOfficer(n,key,old),cap=capOf(n);if(!h)return null;const mood=crownReact(n,h,old,how==='abdicate'?1:.6);
  if(old&&old.status==='active'){old.king=false;old.role=ST(old,'int')>ST(old,'war')?'책사':'장군';old.rank=ranksOf(n)[0].id;old.loyalty=95;old.exKing=true;}
  h.king=true;h.role='왕';h.rank=null;h.loyalty=100;h.nation=n;h.traitorTo=null;h.status='active';N.ruler=h.id;N.heir=null;for(const r of G.regions)if(r.governor===h.id&&(!cap||r.id!==cap.id))r.governor=null;
  if(cap){if(!h.marching&&!h.travel)h.location=cap.id;if(!cap.governor||(old&&cap.governor===old.id))cap.governor=h.id;}if(typeof MV!=='undefined')MV.overlayKey='';return {h,mood};}
// 자란 자식이 없을 때 왕위를 이을 왕실 사람: 피붙이가 먼저, 다음은 같은 집안에서 관등이 높은 이 (사람이 맡은 인물은 빼 둔다)
function royalKin(n,dead){if((dead.children||[]).some(c=>G.year-c.born>=12&&(!c.id||OFF(c.id)&&OFF(c.id).status==='active')))return null;const kin=new Set(kinOf(dead).map(x=>x.id)),cl=clanOf(dead);
  return G.officers.filter(o=>o!==dead&&o.status==='active'&&o.nation===n&&!o.king&&o.age>=12&&!isMeAny(o.id)&&clanOf(o)===cl).sort((a,b)=>kin.has(b.id)-kin.has(a.id)||isF(a)-isF(b)||rankTier(a)-rankTier(b)||b.age-a.age)[0]||null;}
{const _su=succeed;succeed=function(n,dead){const key=heirKeyOf(n),x=key&&ftNode(key);
  if(x&&(x.o||x.age>=12)){const res=crown(n,key,dead,'death');if(res){if(G.me===dead.id&&!isMeAny(res.h.id))G.me=res.h.id;logMsg(`태자 ${cJo(res.h.name,'이','가')} ${dead.name}의 뒤를 이어 ${n}의 왕위에 올랐다.`,isPlayer(n)?'big':'war');return;}}
  const kn=royalKin(n,dead);if(kn){const res=crown(n,ftOff(kn.id),dead,'death');if(res){if(G.me===dead.id&&!isMeAny(res.h.id))G.me=res.h.id;logMsg(`뒤를 이을 자란 자식이 없어, 왕실의 ${cJo(res.h.name,'이','가')} ${dead.name}의 뒤를 이어 ${n}의 왕위에 올랐다.`,isPlayer(n)?'big':'war');return;}}
  for(const c of dead.children||[])if(!c.id)kidGene(dead,c);_su(n,dead);for(const c of dead.children||[])kidGrow(dead,c);const k=kingOf(n);if(k&&k!==dead)crownReact(n,k,dead,.5);};}
const throneCands=()=>{const n=G.player,k=kingOf(n),out=[];if(!k)return out;(k.children||[]).forEach((c,i)=>{const key=ftNorm(`k${k.id}.${i}`);if(heirable(key))out.push({key,child:true});});const seen=new Set(out.map(x=>x.key));for(const o of officersOf(n)){if(o.king||o.status!=='active'||seen.has(ftOff(o.id)))continue;out.push({key:ftOff(o.id),kin:kinOf(k).includes(o)});}return out;};
// 혈연: 자식 2 · 피붙이 1 · 남 0
const kinTo=(k,o,child)=>child?2:k&&o&&k!==o&&kinOf(k).includes(o)?1:0;
const THRONE_SORTS={kin:'혈연 가까운 순',bond:'친밀 높은 순',calm:'덜 흔들리는 순',pub:'민심도 높은 순',sum:'능력 높은 순',merit:'공적 높은 순',loy:'충성 높은 순',old:'나이 많은 순',young:'나이 어린 순'};
// 왕의 결정 창
function throneDialog(sel){if(!isKing())return toast('왕만 정할 수 있습니다');const n=G.player,k=meOf(),N=G.nations[n],hk=heirKeyOf(n),L=throneCands();if(!L.length)return toast('뒤를 이을 사람이 없습니다');const keepT=(document.querySelector('#modal-box .th-list')||{}).scrollTop||0,so=THRONE_SORTS[UI.thSort]?UI.thSort:'kin',moodOf=(q,key)=>q.o?crownMood(n,q.o,k,1):(k.children||[]).filter(c=>c.id&&OFF(c.id)&&OFF(c.id).status==='active'&&OFF(c.id).age>q.age).map(c=>({o:OFF(c.id),l:-24,why:['맏이인데 밀려남']}));
  for(const x of L){const q=ftNode(x.key),o=q.o;x.rk=kinTo(k,o,x.child);x.age=q.age;x.name=q.name;x.v={kin:x.rk*1000+(o?petBond(k,o):0),bond:o?petBond(k,o):x.child?50:-1,calm:so==='calm'?moodOf(q).reduce((s,m)=>s+Math.min(0,m.l),0):0,pub:o?pubOf(o):-1,sum:o?ST(o,'lead')+ST(o,'war')+ST(o,'int')+ST(o,'pol')+ST(o,'cha'):-1,merit:o?o.merit||0:-1,loy:o?o.loyalty:-1,old:q.age,young:-q.age}[so];}
  L.sort((a,b)=>(b.key===hk)-(a.key===hk)||b.v-a.v||a.name.localeCompare(b.name,'ko'));
  sel=sel&&L.some(x=>x.key===sel)?sel:hk||L[0].key;const S=ftNode(sel);
  const info=x=>{const q=ftNode(x.key),o=q.o;return `<button class="bp-off${x.key===sel?' self':''}" data-th="${x.key}">${kinFace(x.key,38)}<span class="bp-txt"><span class="bp-name">${esc(q.name)} <small class="muted">${q.age}세</small>${x.rk?` <span class="tag th-kin">${x.rk===2?'자식':'피붙이'}</span>`:''}${x.key===hk?' <span class="tag gold">태자</span>':''}</span><span class="bp-meta">${o?`${personaTag(o)} 통${ST(o,'lead')} 무${ST(o,'war')} 지${ST(o,'int')} 정${ST(o,'pol')} 매${ST(o,'cha')}<br>친밀 <b style="color:#ffe9a8">${petBond(k,o)}</b> · 충성 ${Math.round(o.loyalty)} · 공적 ${Math.round(o.merit||0)} · 민심도 ${Math.round(pubOf(o))}`:`${kidLine(OFF(+q.father.slice(1)),q.c)} ${q.age<12?'너무 어려 왕위에는 못 오름':'아직 출사하지 않음'}`}</span></span></button>`;};
  const mood=moodOf(S);const bad=mood.filter(x=>x.l<=-5),good=mood.filter(x=>x.l>=5),can=!!S.o||S.age>=12;
  modal(`<div class="modal-head"><h2>👑 왕위 계승</h2><button onclick="closeModal()">닫기</button></div><p class="small muted">태자를 정해 두면 왕이 세상을 떠났을 때 뒤를 잇습니다. 살아 있을 때 왕위를 계승시킬 수도 있습니다. 밀려난 자식과 새 왕과 서먹한 신하는 마음이 돌아섭니다.</p>
    <div class="det-cols"><div><h4 class="th-h"><span>누구에게? <small class="muted">${L.length}명</small></span><label class="small rel-sort">정렬 <select id="th-sort">${Object.entries(THRONE_SORTS).map(([v,l])=>`<option value="${v}"${v===so?' selected':''}>${l}</option>`).join('')}</select></label></h4><div class="bp-grid th-list">${L.map(info).join('')}</div></div>
    <div><h4>${esc(S.name)}이 왕이 되면</h4><p class="small">흔들리는 사람 <b style="color:#ff9a8a">${bad.length}명</b> · 반기는 사람 <b style="color:#9fd68a">${good.length}명</b></p><div class="wd-list">${[...bad.slice(0,10),...good.slice(-4)].map(x=>`<div class="wd-m"><div><b>${esc(x.o.name)}</b> <small class="muted">${x.why.join(' · ')}</small></div><b style="color:${x.l<0?'#ff9a8a':'#9fd68a'}">충성 ${x.l>0?'+':'−'}${Math.abs(x.l)}</b></div>`).join('')||'<p class="small muted">크게 마음 쓰는 사람이 없습니다.</p>'}</div>
      <div class="line" style="flex-wrap:wrap;gap:6px;margin-top:8px"><button class="primary" id="th-heir" ${sel===hk?'disabled':''}>${uic('pmHeir')} 태자로 세우기 <small>(행동력 ${apOf('heir')} · 위의 4할만큼 흔들림)</small></button><button class="danger" id="th-crown" ${can?'':'disabled title="열두 살은 되어야 합니다"'}>👑 왕위 계승 <small>(행동력 ${apOf('crown')})</small></button></div></div></div>`,box=>{
    box.querySelector('.th-list').scrollTop=keepT;box.querySelector('#th-sort').onchange=e=>{UI.thSort=e.target.value;box.querySelector('.th-list').scrollTop=0;throneDialog(sel);};
    box.querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>throneDialog(b.dataset.th));
    box.querySelector('#th-heir').onclick=()=>{if(usesAP(n)&&N.ap<apOf('heir'))return toast('행동력이 부족합니다');if(usesAP(n))N.ap-=apOf('heir');const nm=S.name;setHeir(n,sel);const m=`👑 ${cJo(nm,'을','를')} 태자로 세웠다.`;logMsg(m,'big');toast(m,3500);refreshAll();throneDialog(sel);};
    box.querySelector('#th-crown').onclick=()=>abdicate(sel);});}
async function abdicate(key){const n=G.player,N=G.nations[n],me=meOf(),x=ftNode(key);if(usesAP(n)&&N.ap<apOf('crown'))return toast(`행동력이 ${apOf('crown')} 필요합니다`);
  const v=await ask('👑 왕위 계승',`<p><b>${esc(x.name)}</b>에게 왕위를 계승시킵니다. 되돌릴 수 없습니다. 이 뒤로 누구로 이어 가시겠습니까?</p>`,[{label:'그만두기',value:0},{label:`물러난 왕(${me.name})으로 남기`,value:'old',...(x.o&&x.o.id!==G.me&&isMeAny(x.o.id)?{cls:'primary'}:{})},...(x.o&&x.o.id!==G.me&&isMeAny(x.o.id)?[]:[{label:`새 왕(${x.name})으로 이어 하기`,value:'new',cls:'primary'}])]);if(!v)return throneDialog(key);
  const ap=Math.max(0,N.ap-apOf('crown'));const res=crown(n,key,me,'abdicate');if(!res)return toast('왕위를 계승시킬 수 없습니다');const h=res.h;
  if(v==='new'){G.me=h.id;h.ap=ap;G.role='king';}else{G.role=me.role==='책사'?'strategist':'general';G.favor=80;me.ap=ap;}
  bindNation&&bindNation(n);const m=`👑 ${cJo(h.name,'이','가')} ${me.name}의 왕위를 계승했다.`;logMsg(m,'big');refreshAll();await crownNews(h,res.mood);}

// ==================== 5. 인재의 건의 ====================
// 왕(플레이어)에게: 자신이나 다른 사람을 태수·태자로 추천해 온다
function suggestMake(){const n=G.player,N=G.nations[n],k=meOf(),cap=N.capital,offs=officersOf(n).filter(o=>!o.king&&o.status==='active'&&o.id!==G.me&&!o.marching&&!o.travel);if(offs.length<3)return null;const gq=o=>ST(o,'pol')*.5+ST(o,'lead')*.3+ST(o,'cha')*.2;
  if((k.age>=45||pubOf(k)<40||Math.random()<.12)&&!heirKeyOf(n)&&Math.random()<.5){const by=pick(offs),kids=(k.children||[]).map((c,i)=>ftNorm(`k${k.id}.${i}`)).filter(q=>heirable(q)&&ftNode(q).age>=10);let key=null,self=false;
    if(personaOf(by)==='ambit'&&mrS(by)>25&&Math.random()<.35){key=ftOff(by.id);self=true;}else if(kids.length)key=kids.slice().sort((a,b)=>{const x=ftNode(a).o,y=ftNode(b).o;return (y?bondOf(by,y):10)-(x?bondOf(by,x):10);})[0];else{const f=offs.filter(o=>o!==by).sort((a,b)=>bondOf(by,b)+pubOf(b)-bondOf(by,a)-pubOf(a))[0];if(f)key=ftOff(f.id);}
    if(key)return {t:'heir',by:by.id,key,self};}
  const rs=regionsOf(n).filter(r=>r.id!==cap&&!r.govPending).map(r=>({r,g:r.governor&&OFF(r.governor)})).filter(x=>!x.g||(x.g.id!==G.me&&gq(x.g)<62)).sort((a,b)=>(a.g?1:0)-(b.g?1:0)||Math.random()-.5);if(!rs.length)return null;
  const free=offs.filter(o=>!G.regions.some(r=>r.governor===o.id));for(const {r,g} of rs.slice(0,4)){const c=free.filter(o=>!g||gq(o)>gq(g)+8);if(!c.length)continue;const own=c.filter(o=>['ambit','bold','sly'].includes(personaOf(o)));let by,to;
    if(own.length&&Math.random()<.5){by=to=own.sort((a,b)=>gq(b)-gq(a))[0];}else{to=c.sort((a,b)=>gq(b)-gq(a))[0];by=offs.filter(o=>o!==to&&o!==g).sort((a,b)=>bondOf(to,b)-bondOf(to,a))[0];if(!by)continue;}return {t:'gov',by:by.id,to:to.id,rid:r.id,was:g?g.id:null,self:by===to};}
  return null;}
function suggestMonthly(){if(!isKing()||isWander()||!meOf()||meOf().status!=='active')return;if(G.nextSug==null)G.nextSug=G.turn+3;if(G.turn<G.nextSug||Math.random()>.35||(G.pending||[]).some(e=>e.suggest))return;const s=suggestMake();if(!s)return;G.nextSug=G.turn+rint(3,6);G.pending=G.pending||[];G.pending.push({kind:'match',suggest:s});}
function placeGov(r,o){for(const x of G.regions){if(x.governor===o.id)x.governor=null;if(x.govPending===o.id)x.govPending=null;}if(o.location===r.id){r.governor=o.id;return `${cJo(o.name,'이','가')} ${r.displayName} 태수가 되었다`;}
  sendOfficers(G.player,[o.id],r.id).forEach(m=>logMsg(m));if(o.location===r.id&&!o.travel)r.governor=o.id;else r.govPending=o.id;return `${cJo(o.name,'이','가')} ${r.displayName} 태수로 부임한다`;}
async function suggestDialog(ev,next){const s=ev.suggest,by=OFF(s.by),me=meOf();if(!by||by.status!=='active'||by.nation!==G.player)return next&&next();let title,body,to,r;
  if(s.t==='gov'){to=OFF(s.to);r=R(s.rid);if(!to||to.status!=='active'||to.nation!==G.player||r.owner!==G.player)return next&&next();const g=r.governor&&OFF(r.governor);title='🙏 태수 추천';
    body=`<p>"${s.self?`소신에게 <b>${esc(r.displayName)}</b>을 맡겨 주십시오. 반드시 잘 다스리겠습니다.`:`<b>${esc(r.displayName)}</b>에는 <b>${esc(to.name)}</b>만 한 사람이 없습니다. 태수로 삼아 주십시오.`}"</p><p class="small">${esc(to.name)}: 정치 ${ST(to,'pol')} · 통솔 ${ST(to,'lead')} · 매력 ${ST(to,'cha')} · 민심도 ${Math.round(pubOf(to))} · 충성 ${Math.round(to.loyalty)}<br>지금 태수: ${g?`${esc(g.name)} (정치 ${ST(g,'pol')} · 충성 ${Math.round(g.loyalty)}) — 바꾸면 서운해합니다`:'없음'}</p>`;}
  else{const x=ftNode(s.key);if(!x||!heirable(s.key))return next&&next();title=s.self?'😮 뒤를 잇겠다는 청':'🙏 태자 추천';body=`<p>"${s.self?'감히 아룁니다. 나라의 앞날을 소신에게 맡겨 주십시오.':`나라의 뒤가 든든해야 합니다. <b>${esc(x.name)}</b>을 태자로 세우십시오.`}"</p><p class="small">${esc(x.name)} ${x.age}세${x.o?` · ${personaTag(x.o)} 민심도 ${Math.round(pubOf(x.o))}`:''}. 받아들이면 태자가 되고, 밀려난 사람들의 충성이 떨어집니다.</p>`;}
  const v=await ask(title,`<div class="nd-head">${portraitHTML(by,56)}<div><b>${esc(by.name)}</b> ${personaTag(by)}<br><small class="muted">${esc(by.role)} · 공적 ${Math.round(by.merit||0)} · 충성 ${Math.round(by.loyalty)}</small></div></div>${body}`,[{label:'물리친다',value:0},{label:'받아들인다',value:1,cls:'primary'}]);let m;
  if(v){by.loyalty=Math.min(100,by.loyalty+4);if(s.t==='gov'){const g=r.governor&&OFF(r.governor);if(g){g.loyalty=Math.max(0,g.loyalty-8);addFeud(g,by,12);}to.loyalty=Math.min(100,to.loyalty+6);if(to!==by)addBond(to,by,10);m=placeGov(r,to)+` (${by.name}의 추천).`;}else{const nm=ftNode(s.key).name;setHeir(G.player,s.key);m=`👑 ${by.name}의 뜻을 받아들여 ${cJo(nm,'을','를')} 태자로 세웠다.`;}}
  else{const l=(personaOf(by)==='ambit'?5:2)+(s.self?2:0);by.loyalty=Math.max(0,by.loyalty-l);m=`${by.name}의 청을 물리쳤다 (충성 −${l}).`;}
  logMsg(m,v?'big':'');toast(m,4000);refreshAll();next&&next();}
{const _md5=matchDialog;matchDialog=function(ev,next){if(ev&&ev.suggest)return suggestDialog(ev,next);return _md5.apply(this,arguments);};}
// 내가 신하일 때: 왕에게 자신이나 다른 사람을 태수·태자로 추천한다
function heirPropOdds(key){const me=meOf(),k=kingOf(G.player),x=ftNode(key);if(!k||!x)return 0;const kid=(k.children||[]).some((c,i)=>ftNorm(`k${k.id}.${i}`)===key),self=x.o===me;return clampN(.08+(G.favor==null?50:G.favor)/260+(kid?.22:-.1)+(self&&!kid?-.12:0)+(k.age>=55?.1:0)+(pubOf(k)<40?.06:0)+(x.o?(pubOf(x.o)-50)/200+bondOf(k,x.o)/300:0),.02,.85);}
// 건의 창에서 지도로: 고을을 고르거나(gov), 누른 고을에 있는 사람만 추려 본다(who)
function petitionMap(what){const U=UI.pet,n=G.player,N=G.nations[n],me=meOf(),place=UI.place||'home',cmd=UI.openCmd&&UI.openCmd[place],back=async()=>{await pickBack(place,cmd);petitionDialog();};
  const throne=U.t==='heir'||U.t==='crown',who=(throne?throneCandsFor(n).map(x=>ftNode(x.key).o):officersOf(n).filter(o=>!o.king&&o.status==='active')).filter(o=>o&&o.location&&!o.travel&&!o.marching);
  const ids=what==='post'?postRegs(n,OFF(U.o)).map(r=>r.id):what==='gov'?regionsOf(n).filter(r=>r.id!==N.capital).map(r=>r.id):[...new Set(who.map(o=>o.location))];if(!ids.length)return toast('고를 수 있는 고을이 없습니다');
  UI.pickOnMap({title:what==='post'?'옮겨 갈 부임지':what==='gov'?'태수를 추천할 고을':'추천할 인물이 있는 고을',valid:ids,color:what!=='who'?'#ffd36b':'#ff8a5a',onCancel:back,onPick:id=>{if(what==='gov')U.r=id;else if(what==='post')U.p=id;else{U.f=id;const o=who.find(x=>x.location===id);if(throne)U[U.t==='crown'?'c':'h']=ftOff(o.id);else U.o=o.id;}back();}});}
// 왕위를 지금 넘기라고 청한다: 가능성과 그 까닭
const petBond=(a,b)=>a&&b&&a!==b?bondOf(a,b):0;
function crownPropInfo(key){const n=G.player,me=meOf(),k=kingOf(n),x=ftNode(key),why=[];if(!k||!x)return {p:0,why};const o=x.o,add=(v,t)=>{if(Math.abs(v)>=.02)why.push([t,v]);p+=v;};let p=-.12;
  const fav=G.favor==null?50:G.favor,kid=(k.children||[]).some((c,i)=>ftNorm(`k${k.id}.${i}`)===key),hk=heirKeyOf(n);
  add((fav-50)/200,fav>=50?'왕의 신임이 두터움':'왕의 신임이 얕음');if(kid)add(.18,'왕의 자식');else if(o===me)add(-.06,'핏줄이 아닌 내가 왕위를 청함');
  if(hk===key)add(.16,'이미 태자');else if(hk)add(-.1,`태자 ${ftNode(hk).name}이 있음`);
  if(k.age>=50)add(k.age>=62?.16:.08,'왕이 늙음');else if(k.age<36)add(-.06,'왕이 젊음');add((50-pubOf(k))/260,pubOf(k)<50?'왕의 민심도가 낮음':'왕의 민심도가 높음');
  if(o){add((pubOf(o)-50)/170,pubOf(o)>=50?'민심도가 높음':'민심도가 낮음');add(Math.min(.15,mrS(o)/300),'공적');const fol=officersOf(n).filter(q=>q!==o&&q!==k&&q.status==='active'&&petBond(o,q)>=45).length;add(Math.min(.16,fol*.03),`따르는 신하 ${fol}명`);}
  if(personaOf(k)==='ambit')add(-.08,'야심이 큰 왕');return {p:clampN(p,.01,.6),why:why.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,5)};}
const CROWN_WAIT=6;// 거절당하면 여섯 달 동안 다시 청하지 못한다
const crownWait=()=>Math.max(0,(G.crownAsk!=null?G.crownAsk+CROWN_WAIT:0)-G.turn);
// 왕위를 청했다가 거절당한 뒤: 신임이 크게 깎이고, 나를 내세웠다면 자리까지 잃을 수 있다
function crownPropFail(x,kid){const me=meOf(),k=kingOf(G.player),self=x.o===me,fav=G.favor==null?50:G.favor,d=self?30:kid?8:18;G.favor=Math.max(0,fav-d);G.crownAsk=G.turn;let m=`${cJo(k.name,'이','가')} ${kid&&!self?'아직 물러날 때가 아니라며 물리쳤다':'"감히 왕의 자리를 입에 올리는가!" 하며 크게 노했다'} (왕의 신임 −${d})`;
  if(self&&Math.random()<clampN(.75-fav/130,.15,.75)){const rs=ranksOf(G.player),t=rankTier(me),to=Math.min(rs.length-1,t+1),seat=postSeat(me),out=[];if(me.rank&&to>t){me.rank=rs[to].id;out.push(`관등이 ${rs[to].name}(으)로 내려갔다`);}if(seat){seat.governor=seat.governor===me.id?null:seat.governor;seat.govPending=seat.govPending===me.id?null:seat.govPending;autoGovernor(G.player,seat,true);out.push(`${seat.displayName} 태수 자리를 빼앗겼다`);}if(out.length)m+='. '+out.join('고, ').replace(/다고, /g,'고, ');}
  return m+'.';}
// 새 왕이 즉위했음을 알리는 창
async function crownNews(h,mood){const bad=mood.filter(q=>q.l<=-8&&q.o.id!==G.me&&q.o.nation===G.player&&q.o.status==='active');await ask('👑 새 왕이 즉위했다',`<div class="nd-head">${portraitHTML(h,64)}<div><b style="font-size:17px">${esc(h.name)}</b><br>${esc(G.player)}의 새 왕 · ${h.age}세 · ${personaTag(h)} · 민심도 ${Math.round(pubOf(h))}</div></div>${bad.length?`<p class="small">마음이 돌아선 사람: ${bad.slice(0,8).map(q=>`<b>${esc(q.o.name)}</b> (충성 ${Math.round(q.o.loyalty)})`).join(', ')}</p><p class="small muted">상을 내리거나 술자리에 불러 달래지 않으면 딴마음을 품을 수 있습니다.</p>`:'<p class="small muted">신하들이 새 왕을 받아들였습니다.</p>'}`,[{label:'알겠다',value:1,cls:'primary'}]);refreshAll();if(UI.screen!=='strategy')enterStrategy();}
async function crownPropGo(key,kid){const n=G.player,N=G.nations[n],me=meOf(),k=kingOf(n),x=ftNode(key),self=x.o===me,ap=apOf('recKing'),info=crownPropInfo(key);
  const v=await ask('👑 왕위를 청합니다',`<p>${esc(k.name)}에게 물러나 ${self?'<b>나</b>':`<b>${esc(x.name)}</b>`}에게 왕위를 넘기라고 청합니다. 받아들일 가능성은 약 <b>${Math.round(info.p*100)}%</b>입니다.</p><p class="small" style="color:#ffb38a">거절당하면 왕의 신임이 ${self?30:kid?8:18} 떨어집니다.${self?' 관등이 내려가거나 태수 자리를 빼앗길 수도 있습니다.':''} ${CROWN_WAIT}개월 동안 다시 청할 수 없습니다.</p>`,[{label:'그만두기',value:0},{label:'👑 청한다',value:1,cls:'primary'}]);
  if(!v)return petitionDialog('crown');if(N.ap<ap)return toast('행동력이 부족합니다');N.ap-=ap;
  if(Math.random()>=info.p){const m=crownPropFail(x,kid);logMsg(m,'war');toast(m,5000);refreshAll();return;}
  const left=N.ap,res=crown(n,key,k,'abdicate');if(!res)return toast('왕위를 넘길 수 없습니다');const h=res.h;G.order=null;G.crownAsk=null;
  if(h===me){G.role='king';G.plot=null;me.ap=left;}else{G.favor=clampN(55+Math.round(petBond(me,h)/3),55,90);addBond(me,h,20);}
  bindNation&&bindNation(n);const m=`👑 ${cJo(k.name,'이','가')} 청을 받아들여 물러나고 ${cJo(h.name,'이','가')} 왕위에 올랐다.`;logMsg(m,'big');refreshAll();await crownNews(h,res.mood);}
// ---------- 건의 창 ----------
const PET_SORTS={odds:'가능성 높은 순',pol:'정치 높은 순',lead:'통솔 높은 순',merit:'공적 높은 순',pub:'민심도 높은 순',bond:'친밀 높은 순',kin:'혈연 가까운 순',loy:'충성 높은 순',near:'가까운 순'};
function petitionDialog(tab){const me=meOf(),n=G.player,N=G.nations[n],k=kingOf(n);if(isKing()||isWander()||!k)return;const U=UI.pet=UI.pet||{};if(tab)U.t=tab;const t=U.t||'gov',throne=t==='heir'||t==='crown',KEY=t==='crown'?'c':'h';
  const oldList=document.querySelector('#modal-box .pet-list'),keep=oldList&&oldList.dataset.t===t?oldList.scrollTop:0;
  const mineR=r=>r.governor===me.id,rs=regionsOf(n).filter(r=>r.id!==N.capital).sort((a,b)=>mineR(b)-mineR(a)||(a.governor?1:0)-(b.governor?1:0)||a.displayName.localeCompare(b.displayName,'ko'));if(!rs.some(r=>r.id===U.r))U.r=(rs.find(r=>!mineR(r))||rs[0]||{}).id;const giving=t==='gov'&&U.r&&mineR(R(U.r));/* 내가 다스리는 고을을 남에게 넘긴다 */
  // 사람 줄: {key, o, name, age, child}
  const all=throne?throneCandsFor(n).map(x=>{const q=ftNode(x.key);return {key:x.key,o:q.o,name:q.name,age:q.age,child:x.child,q};}):(t==='post'?postPeople(n):officersOf(n).filter(o=>!o.king&&o.status==='active'&&!(giving&&o===me))).map(o=>({key:o.id,o,name:o.name,age:o.age}));
  if(U.f&&!all.some(x=>x.o&&x.o.location===U.f))U.f=null;const L=all.filter(x=>!U.f||x.o&&x.o.location===U.f),cur=()=>throne?U[KEY]:U.o;
  if(!L.some(x=>x.key===cur())){const mine=L.find(x=>x.o===me),first=t==='heir'?L[0]:mine||L[0];if(throne)U[KEY]=first&&first.key;else U.o=first&&first.key;}
  const S=L.find(x=>x.key===cur()),rp=t==='post'&&S?postRegs(n,S.o).sort((a,b)=>a.displayName.localeCompare(b.displayName,'ko')):[];if(t==='post'&&!rp.some(r=>r.id===U.p))U.p=rp[0]&&rp[0].id;
  const rid=t==='gov'?U.r:t==='post'?U.p:null,memo=new Map(),odds=x=>{if(!memo.has(x.key))memo.set(x.key,t==='gov'?(rid?proposeOdds('gov',x.key,rid):0):t==='post'?(rid&&postOf(x.o)!==rid?proposeOdds('post',x.key,rid):0):t==='heir'?heirPropOdds(x.key):crownPropInfo(x.key).p);return memo.get(x.key);};
  const goal=rid||me.location,dist=x=>x.o&&x.o.location?(x.o.location===goal?0:hopsBetween(x.o.location,goal)):99,num={odds,pol:x=>x.o?ST(x.o,'pol'):0,lead:x=>x.o?ST(x.o,'lead'):0,merit:x=>x.o?x.o.merit||0:0,pub:x=>x.o?pubOf(x.o):0,bond:x=>petBond(me,x.o),kin:x=>kinTo(throne?k:me,x.o,x.child),loy:x=>x.o?x.o.loyalty:0,near:x=>-dist(x)};const so=PET_SORTS[U.s]?U.s:'odds';
  L.sort((a,b)=>(b.o===me)-(a.o===me)||num[so](b)-num[so](a)||a.name.localeCompare(b.name,'ko'));
  const seatOf=o=>{const r=o&&postSeat(o),at=R(o.location)?esc(R(o.location).displayName):'—';return r&&r.id===o.location&&!o.travel?`${at} 태수`:at+(o.travel?' (이동 중)':o.marching?' (출정)':'')+(r?` · ${esc(r.displayName)} 태수`:'');},hk=heirKeyOf(n),pc=p=>`<b class="pet-pc" style="color:${p>=.55?'#9fd68a':p>=.3?'#ffd36b':'#ff9a8a'}">${Math.round(p*100)}%</b>`;
  const card=x=>{const o=x.o,on=S&&x.key===S.key;return `<button class="bp-off${on?' self':''}" data-pk="${x.key}">${o?portraitHTML(o,40):kinFace(x.key,40)}<span class="bp-txt"><span class="bp-name">${esc(x.name)}${o===me?' (나)':''} <small class="muted">${x.age}세${x.child?' · 왕의 자식':''}</small>${!x.child&&kinTo(throne?k:me,o)?` <span class="tag th-kin">${throne?'왕의 피붙이':'내 피붙이'}</span>`:''}${x.key===hk?' <span class="tag gold">태자</span>':''} ${o?personaTag(o):''}</span><span class="bp-meta">${o?`정${ST(o,'pol')} 통${ST(o,'lead')} 무${ST(o,'war')} 지${ST(o,'int')} 매${ST(o,'cha')}<br>공적 ${Math.round(o.merit||0)} · 민심도 ${Math.round(pubOf(o))}${o!==me?` · 친밀 ${petBond(me,o)} · 충성 ${Math.round(o.loyalty)}`:''}<br>📍 ${seatOf(o)}`:x.age<12?'아직 어림':'아직 출사하지 않음'}</span></span>${pc(odds(x))}</button>`;};
  const ROW='class="line" style="gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0"',rinfo=id=>{const r=R(id);if(!r)return '';const g=r.governor&&OFF(r.governor);const pd=r.govPending&&r.govPending!==r.governor&&OFF(r.govPending);return `<p class="small pet-r">${g?`태수 <b>${esc(g.name)}${g===me?' (나)':''}</b> (정치 ${ST(g,'pol')} · 공적 ${Math.round(g.merit||0)})`:'태수 없음'}${pd?` · <b>${esc(pd.name)}</b> 부임하는 중`:''} · 인구 ${fmt(r.pop)} · 민심 ${Math.round(r.loyalty)} · 치안 ${Math.round(r.order)} · 병력 ${fmt(troopsSum(r.troops))} · 인물 ${officersOf(n).filter(o=>o.location===id).length}명</p>`;};
  const p=S?odds(S):0,ap=throne?apOf('recKing'):1,road=me.travel||me.marching,wait=t==='crown'?crownWait():0,young=t==='crown'&&S&&!S.o&&S.age<12,ci=t==='crown'&&S?crownPropInfo(S.key):null,mood=t==='crown'&&S&&S.o?crownMood(n,S.o,k,1).filter(q=>q.o!==me):[],ok=!!S&&!road&&!wait&&!young&&N.ap>=ap&&(throne||rid);
  const INTRO={gov:'고을을 맡길 태수를 추천합니다. 나를 추천해도 되고, 내가 다스리는 고을을 다른 사람에게 넘겨도 됩니다.',post:'나나 다른 인물의 부임지를 옮겨 달라고 청합니다. 받아들여지면 바로 길을 떠납니다.',heir:`태자는 <b>지금 왕이 세상을 떠난 뒤</b> 왕위를 잇는 사람입니다. 지금 태자: <b>${hk?esc(ftNode(hk).name):'없음'}</b>`,crown:'<b>지금 바로</b> 물러나 왕위를 넘기라고 청합니다. 받아들여지면 그 자리에서 새 왕이 됩니다.'};
  modal(`<div class="modal-head"><h2>🙏 왕에게 건의</h2><button onclick="closeModal()">닫기</button></div><div class="nd-head">${portraitHTML(k,56)}<div><b>${esc(k.name)}</b> ${personaTag(k)}<br><small class="muted">${k.age}세 · 왕의 신임 ${Math.round(G.favor==null?50:G.favor)} · 민심도 ${Math.round(pubOf(k))}</small></div></div>
    <div class="sp-tabs rel-tabs">${[['gov','🏯 태수 추천'],['post','🚩 부임지 이동'],['heir','👑 태자 추천'],['crown','👑 왕위 요청']].map(([a,b])=>`<button class="${t===a?'on':''}" data-pt="${a}">${b}</button>`).join('')}</div>
    <p class="small muted" style="margin:6px 0">${INTRO[t]}</p>
    ${throne?'':`<div ${ROW}><b class="small">${t==='gov'?'고을':'어디로'}</b> <select id="pt-r">${(t==='gov'?rs:rp).map(r=>`<option value="${r.id}"${r.id===rid?' selected':''}>${esc(r.displayName)} — ${mineR(r)?'내가 다스림':r.governor&&OFF(r.governor)?'태수 '+esc(OFF(r.governor).name):'태수 없음'}${r.id===N.capital?' · 도읍':''}</option>`).join('')}</select><button class="small" data-pm="${t}">🗺 지도에서 고르기</button></div>${rid?rinfo(rid):''}`}
    <div ${ROW}><b class="small">누구를</b> <label class="small rel-sort">정렬 <select id="pt-s">${Object.entries(PET_SORTS).map(([v,l])=>`<option value="${v}"${v===so?' selected':''}>${l}</option>`).join('')}</select></label><span class="small muted">${L.length}명 · 오른쪽 숫자는 받아들일 가능성</span><button class="small" data-pm="who" style="margin-left:auto">🗺 지도에서 고르기</button>${U.f?`<button class="small" id="pt-all">${esc(R(U.f).displayName)}만 보는 중 ✕</button>`:''}</div>
    <div class="bp-grid pet-list" data-t="${t}">${L.map(card).join('')||'<p class="small muted">지금 추천할 수 있는 인물이 없습니다.</p>'}</div>
    ${ci?`<p class="small pet-why">${ci.why.map(([w,v])=>`<span style="color:${v>0?'#9fd68a':'#ff9a8a'}">${v>0?'▲':'▼'} ${esc(w)}</span>`).join(' ')}</p><p class="small">왕이 되면 흔들리는 신하 <b style="color:#ff9a8a">${mood.filter(q=>q.l<=-5).length}명</b> · 반기는 신하 <b style="color:#9fd68a">${mood.filter(q=>q.l>=5).length}명</b></p>`:''}
    ${giving?`<p class="small" style="color:#ffe9a8">내 태수 자리를 이 인물에게 넘깁니다.${S&&S.o&&S.o.location!==U.r?' 닿을 때까지는 내가 계속 다스립니다.':''}</p>`:''}${t==='heir'&&S&&!S.child?'<p class="small" style="color:#ffb38a">왕의 핏줄이 아닌 사람(특히 나)을 추천했다 거절당하면 신임이 크게 떨어집니다.</p>':t==='post'&&S&&postSeat(S.o)?`<p class="small" style="color:#ffb38a">옮기면 ${esc(postSeat(S.o).displayName)} 태수 자리를 내놓습니다.</p>`:''}
    <div class="modal-btns"><span class="small" style="margin-right:auto;align-self:center">${S?`<b>${esc(S.name)}</b> · 받아들일 가능성 약 ${pc(p)} · 행동력 ${ap}`:''}${road?' <span class="red">(길 위에서는 건의할 수 없습니다)</span>':wait?` <span class="red">(${wait}개월 뒤 다시 청할 수 있음)</span>`:young?' <span class="red">(열두 살은 되어야 함)</span>':N.ap<ap?` <span class="red">(남은 ${N.ap} — 부족)</span>`:''}</span><button class="primary" id="pt-go" ${ok?'':'disabled'}>🙏 건의한다</button></div>`,box=>{
    const list=box.querySelector('.pet-list');if(list)list.scrollTop=keep;const on=(id,f)=>{const e=box.querySelector(id);if(e)e.onchange=()=>{f(e.value);petitionDialog();};};
    box.querySelectorAll('[data-pm]').forEach(b=>b.onclick=()=>petitionMap(b.dataset.pm));box.querySelectorAll('[data-pt]').forEach(b=>b.onclick=()=>{U.f=null;petitionDialog(b.dataset.pt);});const al=box.querySelector('#pt-all');if(al)al.onclick=()=>{U.f=null;petitionDialog();};
    on('#pt-r',v=>{if(t==='gov')U.r=+v;else U.p=+v;});on('#pt-s',v=>U.s=v);box.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{const v=b.dataset.pk;if(throne)U[KEY]=v;else U.o=+v;petitionDialog();});
    box.querySelector('#pt-go').onclick=()=>{let res;if(t==='crown')return crownPropGo(S.key,!!S.child);if(t==='post'){const o=S.o;res=propose('post',U.o,U.p);if(res.ok&&o!==me)addBond(me,o,6);}
      else if(t==='gov'){const o=S.o,far=o.location!==U.r;res=propose('gov',U.o,U.r);if(res.ok){for(const x of G.regions)if(x.id!==U.r&&x.governor===U.o)x.governor=null;if(far){R(U.r).governor=giving?me.id:null;/* 내 고을은 새 태수가 닿을 때까지 내가 맡는다 */res.msg=res.msg.replace(/ — .*/,'')+' — '+placeGov(R(U.r),o);}if(o!==me)addBond(me,o,12);}}
      else if(mmKing()){/* 왕이 유저면 그 사람이 정한다 */const kid=S.child,key=S.key,so=S.o,nm=S.name,d=kid?4:so===me?16:9;N.ap-=ap-1;res=moAsk(k,`${so===me?'저를':cJo(nm,'을','를')} 태자로 세워 주십시오`,()=>{N.ap=Math.max(0,N.ap-1);setHeir(n,key);G.favor=Math.min(100,(G.favor==null?50:G.favor)+2);if(so&&so!==me)addBond(me,so,20);return {ok:true,msg:`👑 ${cJo(k.name,'이','가')} 건의를 받아들여 ${cJo(nm,'을','를')} 태자로 세웠다.`};},()=>{G.favor=Math.max(0,(G.favor==null?50:G.favor)-d);});if(!res.wait)N.ap+=ap-1;}
      else{N.ap-=ap;const kid=S.child;if(Math.random()<p){setHeir(n,S.key);G.favor=Math.min(100,(G.favor==null?50:G.favor)+2);if(S.o&&S.o!==me)addBond(me,S.o,20);res={ok:true,msg:`👑 ${cJo(k.name,'이','가')} 건의를 받아들여 ${cJo(S.name,'을','를')} 태자로 세웠다.`};}else{const d=kid?4:S.o===me?16:9;G.favor=Math.max(0,(G.favor==null?50:G.favor)-d);res={ok:false,msg:`${cJo(k.name,'이','가')} ${kid?'아직 때가 아니라며 물리쳤다':'"감히 왕실의 일을 입에 올리는가!" 하며 크게 노했다'} (왕의 신임 −${d}).`};}}
      closeModal();toast(res.msg,4500);logMsg(res.msg,res.ok?'big':'war');refreshAll();};});}
function throneCandsFor(n){const k=kingOf(n),out=[];if(!k)return out;(k.children||[]).forEach((c,i)=>{const key=ftNorm(`k${k.id}.${i}`);if(heirable(key))out.push({key,child:true});});const seen=new Set(out.map(x=>x.key));for(const o of officersOf(n).filter(o=>!o.king&&o.status==='active').sort((a,b)=>(b.id===G.me)-(a.id===G.me)||pubOf(b)-pubOf(a)))if(!seen.has(ftOff(o.id)))out.push({key:ftOff(o.id)});return out;}
// 컴퓨터 나라: 왕이 늙으면 태자를 세우고, 아주 늙으면 왕위를 계승시키기도 한다
function heirMonthly(){for(const n of turnNations()){const N=G.nations[n];if(!N||!N.alive||N.wander||N.raider||n==='중립'||(isPlayer(n)&&isKing()))continue;const k=kingOf(n);if(!k||k.status!=='active')continue;
  if(!heirKeyOf(n)&&k.age>=48&&Math.random()<.06){const ks=(k.children||[]).map((c,i)=>ftNorm(`k${k.id}.${i}`)).filter(q=>{const x=ftNode(q);return x&&!x.dead&&(!x.o||(x.o.status==='active'&&x.o.nation===n));});if(ks.length){N.heir=ks[Math.random()<.75?0:rint(0,ks.length-1)];const x=ftNode(N.heir);if(isPlayer(n))logMsg(`👑 ${cJo(k.name,'이','가')} ${cJo(x.name,'을','를')} 태자로 세웠다.`,'big');if(x.o)crownReact(n,x.o,k,.4);}}
  else if(k.age>=66&&heirKeyOf(n)&&ftNode(heirKeyOf(n)).age>=16&&Math.random()<.015){const res=crown(n,heirKeyOf(n),k,'abdicate');if(res)logMsg(`👑 ${n}의 ${cJo(k.name,'이','가')} 늙어 자리에서 물러나고 ${cJo(res.h.name,'이','가')} 왕위를 계승했다.`,isPlayer(n)?'big':'war');}}}

// ==================== 화면에 붙이기 ====================
{const _od=officerDetail;officerDetail=function(id){_od.apply(this,arguments);const o=OFF(id),box=document.querySelector('#modal-box');if(!o||!box)return;const me=meOf(),v=pubOf(o),kv=box.querySelector('.det-head .kv');
  if(kv){const pm=personaMates(personaOf(o));kv.insertAdjacentHTML('beforeend',`<span>성격</span><span>${personaTag(o)} ${bentTag(o)} ${me&&me!==o?compatTag(me,o):''} <span class="small muted" title="${esc(PERSONA[personaOf(o)].d)}">통함: ${pm.g.join('·')||'없음'} / 안 맞음: ${pm.b.join('·')||'없음'}</span></span><span>${uic('pmPub')} 민심도</span><span style="color:${pubCol(v)}">${Math.round(v)} (${pubWord(v)}) <span class="small muted">내정 ${pubPct(o)}</span></span>${o.id===G.me?`<span>따를 의병</span><span class="small" title="${esc((MILITIA[militiaTier(o)]||{d:'민심도 42부터 의병이 따른다'}).d)}">${militiaWord(o)}</span>`:''}`);}
  const bt=box.querySelector('.det .modal-btns');if(bt){if(o.nation!==G.player){const b=document.createElement('button');b.innerHTML='🫱 관계도';b.onclick=()=>familyTree(ftOff(id));bt.prepend(b);}if(o.id===G.me&&o.king&&isKing()){const t=document.createElement('button');t.innerHTML='👑 왕위 계승';t.onclick=()=>throneDialog();bt.prepend(t);}}};}
{const _fd=familyDialog;familyDialog=function(){_fd.apply(this,arguments);const b=document.querySelector('#modal-box .modal-btns');if(!b)return;b.insertAdjacentHTML('afterbegin',`${isKing()&&!isWander()?'<button onclick="throneDialog()">👑 왕위 계승</button>':''}`);};}
{const _ng2=newGame;newGame=function(){const res=_ng2.apply(this,arguments);try{histFamilies();for(const o of G.officers){personaOf(o);pubOf(o);}for(const o of G.officers){ftWives(o).forEach(w=>wifePersona(w,o));for(const c of o.children||[])if(!c.id)kidGene(o,c);else c.grown=true;}G.nextSug=G.turn+3;}catch(e){console.warn(e);}return res;};}
{const _et3=endTurn;endTurn=async function(){const res=await _et3.apply(this,arguments);for(const f of [personaMonthly,pubMonthly,granaryMonthly,geneMonthly,heirMonthly,suggestMonthly])try{(f===suggestMonthly?sstep:mstep)(f);}catch(e){console.error(e);}return res;};}

// ==================== 사신: 왕만 맞는다 · 여러 나라가 잇달아 오지 않는다 ====================
// 내가 신하면 우리 왕이 스스로 정하고, 기록에만 남는다
function kingEnvoy(d){if(!realNation(d.from)||treaty(d.from,G.player))return;const k=kingOf(G.player),F=G.nations[d.from],rel=(G.nations[G.player].relations||{})[d.from]||0,wars=[...nationNeighbors(G.player)].filter(x=>!treaty(G.player,x)).length;
  let p=d.kind==='ally'?.45+rel/200+(d.against&&!treaty(G.player,d.against)?.2:-.1):.45+(d.gift||0)/900+(wars>=3?.2:wars>=2?.1:0)-(overRatio(G.player,d.from)>2.5?.15:0);p=clampN(p-bentOf(k)*.2,.08,.92);
  const what=d.kind==='ally'?'동맹을 청해':'화친을 청해',kn=k?k.name:'왕';if(Math.random()<p){const m=acceptDiplo(d);logMsg(`📜 ${cJo(d.from,'이','가')} ${what} 오자 ${cJo(kn,'이','가')} 받아들였다. ${m}`,'event');}
  else{F.diploT=G.turn+8;F.relations[G.player]=clampN((F.relations[G.player]||0)-5,-100,100);logMsg(`📜 ${cJo(d.from,'이','가')} ${what} 왔으나 ${cJo(kn,'이','가')} 물리쳤다.`);}}
// 한 달에 한 나라만. 화친·동맹·혼담 사신이 다녀가면 석 달에서 다섯 달은 새 사신이 오지 않는다 (속국·합병 요구만 예외로 바로 온다)
{const _da=diploAskFlow;diploAskFlow=async function(){const all=(G.pendingDiplo||[]).splice(0),keep=all.filter(d=>d.kind==='follow'),hard=all.filter(d=>d.kind==='vassal'||d.kind==='annex'),soft=all.filter(d=>!keep.includes(d)&&!hard.includes(d));let later=[];
  if(!isKing()){if(!isWander())soft.forEach(kingEnvoy);G.pendingDiplo=[...keep,...hard];return _da.apply(this,arguments);}
  const now=[];if(hard.length){hard.sort((a,b)=>powerOf(b.from)-powerOf(a.from));now.push(hard[0]);later=hard.slice(1);}
  const ok=soft.filter(d=>realNation(d.from)&&!treaty(d.from,G.player));if(!now.length&&ok.length&&G.turn>=(G.envoyT||0)){const sc=d=>nationTroops(d.from)+(d.gift||0)*4+(d.kind==='ally'?1500:0)-(d.from===G.lastEnvoy?4000:0);ok.sort((a,b)=>sc(b)-sc(a));now.push(ok[0]);}
  for(const d of soft)if(!now.includes(d)&&G.nations[d.from])G.nations[d.from].diploT=G.turn+rint(3,7);// 발길을 돌린 나라는 다음 기회에
  if(now.length){G.envoyT=G.turn+rint(3,5);G.lastEnvoy=now[0].from;}G.pendingDiplo=[...keep,...now];const r=await _da.apply(this,arguments);G.pendingDiplo=[...(G.pendingDiplo||[]),...later];return r;};}
