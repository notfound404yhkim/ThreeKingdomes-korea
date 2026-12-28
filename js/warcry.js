/* ============================================================================
   전투 중 장수들의 말 (머리 위 말풍선)
   - 상황 대사: 전투 직전(배치 중) · 전투 시작 · 첫 공격 · 막아 냄 · 동료가 쓰러짐 · 밀림 · 승리 직전 · 적 발견 · 기습 · 구원 · 지원군 · 적장과 맞섬 · 부상 · 전세 역전 · 후퇴 · 승리 · 항복 · 패배.
     그 일이 실제로 일어난 때, 그 자리에 있는 장수가 말한다. 겹치면 급한 것부터 하나씩, 오래된 것은 버린다.
   - 맞붙은 장수끼리는 30초마다 상대의 이름을 부르며 한마디 한다 (처음 만나면 「적장과 맞섬」). 몇 초 뒤 상대가 받아치기도 한다.
   - 승리·패배의 말은 결과 창에 얼굴과 함께 나온다 (wcQuotes).
   - 대사는 WC에 상황별로 모아 둔다. 줄만 더 넣으면 바로 쓰인다.
       '글'                     늘 나올 수 있는 말
       {s:'글',if:c=>…}         형편이 맞을 때만 (c: 아래 wcCtx)
       {s:'글',raw:1}           앞에 상대 이름을 붙이지 않는 말.  {적} = 상대 이름 자리
       {s:'글',by:'us'}         아군 장수만 / 'foe' 적장만 (예우하며 깔보는 말투) / 'sol' 아군 병사만. by가 없으면 양쪽 장수 모두
   - 병사는 이름 없이 말한다. 싸움터에 보이는 병사 가운데 하나를 골라 한 싸움에 상황마다 한 번씩만.
   - 사냥, 단독 일기토, 짐승과의 싸움, 백성의 저항에서는 나오지 않는다.
   - warSay(장수 유닛, 글)은 어떤 글이든 말풍선으로 띄운다.
   ============================================================================ */
const WC={
  // 30초 간격 교전 · 연속 합
  clash:['아직도 서 있느냐? 다음 합이 끝이다!','숨이 턱까지 찼구나. 이제 내 차례다!','방패가 울리는 소리가 요란하군!','창끝이 흔들린다! 집중력이 떨어졌나?','한 번 더 부딪혀 보자. 어느 쪽이 부러질지!','전열이 무너지기 직전이다. 버텨봐라!','땀내가 여기까지 풍기는군. 끝이 가깝다!','피가 끓는구나! 이대로 밀어붙인다!'],
  // 전투 직전 (배치하는 동안)
  pre:[{s:'내가 칼을 들면 나아간다. 그전엔 한 발도 움직이지 마라.',by:'us'},{s:'끈 좀 봐 줘. 아까부터 손이 떨려서 매듭이 안 져.',by:'sol'},{s:'먼 길 오셨소. 돌아갈 길은 남겨 두셨는지?',by:'foe',if:c=>c.def}],
  // 첫 공격 (맞붙는 순간)
  charge:[{s:'길을 열어라. 내가 선두에 선다!',by:'us',if:c=>c.att||!c.siege},{s:'간다! 야, 나 혼자 보내지 마!',by:'sol',if:c=>c.att||!c.siege},{s:'먼저 오시게. 어디까지 오는지 보겠소.',by:'foe',if:c=>c.def}],
  // 공격을 막았을 때 (blockF = 막힌 쪽의 적장)
  block:[{s:'잘 막았다. 숨을 고르고 내 신호를 기다려라.',by:'us'},{s:'막았어! 내 방패 봐. 한 번 더 맞으면 쪼개지겠는데?',by:'sol'}],
  blockF:[{s:'그 한 수는 훌륭했소. 두 번도 막을 수 있겠소?',by:'foe'}],
  // 동료가 쓰러졌을 때
  fall:[{s:'저자를 데려와라. 살아 있는지 내가 직접 확인하겠다.',by:'us'},{s:'야, 눈 떠 봐. 아까 빌려 간 돈 아직 안 갚았잖아.',by:'sol'},{s:'부관을 들것에 올려라. 그가 누울 자리는 내가 지킨다.',by:'foe'}],
  // 밀릴 때
  push:[{s:'뒤쪽 병사들부터 빼라. 마지막 대열은 내가 맡는다.',by:'us'},{s:'장군, 저쪽에도 적입니다! 어디로 가야 합니까?',by:'sol'},{s:'방금 누가 후퇴를 명했나? …아니다. 부상자부터 내보내라.',by:'foe'}],
  // 승리 직전 (nearF = 무너지는 적장)
  near:[{s:'추격은 여기까지다. 흩어진 병력부터 모아라.',by:'us'},{s:'저놈들 진짜 가는 거야? 가만있어 봐. 발소리가 멀어진다.',by:'sol'}],
  nearF:[{s:'깃발은 가져가시오. 내 병사들이 돌아갈 길만 열어 주시오.',by:'foe'}],
  // 일기토를 시작할 때 (asked = 우리가 청함)
  duel:[{s:'네 병사들을 물려라. 내 병사들도 물리겠다.',by:'us'},{s:'장군, 투구부터 쓰십시오! 제 것이라도 쓰고 가세요!',by:'sol'},{s:'병사들 앞에서 망신을 주고 싶진 않았소. 그대가 청한 일이오.',by:'foe',raw:1,if:c=>c.asked}],
  // 전투 시작 (앞의 것은 쳐들어가는 쪽)
  start:[{s:'북을 울려라. 전군, 전진!',if:c=>c.att},'깃발을 높이 들어라. 우리 군이 왔음을 알려라!',{s:'오늘 저 고개를 넘어 집으로 가는 길을 열겠다!',if:c=>c.att&&c.rough}],
  // 적을 발견했을 때
  spot:[{s:'저 먼지 뒤에 깃발이 보인다!',if:c=>!c.wet},{s:'말발굽 소리다. 적이 온다!',if:c=>c.foeCav},{s:'숲이 너무 조용하군. 모두 멈춰라.',if:c=>c.rough&&!c.siege}],
  // 기습을 당했을 때
  ambush:[{s:'매복이다! 흩어진 자들은 내 곁으로!',if:c=>c.hid},{s:'놀란 말을 잡아라! 물러서지 마라!',if:c=>c.cav},'첫 일격에 무너지진 않는다. 대열을 되찾아라!',{s:'내 목소리가 들리는 자는 이리 모여라!',by:'us'},{s:'옆이다! 방패 들어, 방패!',by:'sol'},{s:'이런 수를 숨겨 두셨군. 좋소, 이제 내 차례요.',by:'foe'}],
  // 아군을 구할 때 (one = 다친 장수에게, 아니면 무너진 부대를 보고)
  save:[{s:'내 어깨를 잡아. 함께 돌아간다.',if:c=>c.one},{s:'아직 네 이름을 전사자 명부에 올릴 생각은 없다!',if:c=>c.one},'뒤는 내가 맡겠다. 부상자부터 데리고 가라!'],
  // 지원군이 도착했을 때 (동맹군이 싸움에 끼어든 때)
  aid:['저 깃발을 보라! 우리 군이다!',{s:'늦었군. 그래도 가장 필요한 때에 왔어.',if:c=>B.time>25},'원군이 왔다! 북을 다시 울려라!',{s:'원군이 왔다. 지친 병력부터 교대시켜라!',by:'us'},{s:'저기 봐! 저 깃발, 우리 거잖아!',by:'sol'}],
  aidF:[{s:'원군까지 부르셨소? 나 하나를 제법 높이 쳐주시는군.',by:'foe'}],
  // 적장과 맞설 때
  foe:['네 이름은 익히 들었다. 내 이름은 오늘 기억하게 될 거다.',{s:'네가 적장인가? 그럼 긴말은 필요 없겠군.',raw:1},'그대와 겨룰 날을 기다렸다. 오라!'],
  // 부상을 입었을 때
  hurt:['아직 검을 놓지 않았다.','갑옷값은 했군. 이 정도면 싸울 만하다!','잠깐 숨만 고르겠다. 아직 끝난 게 아니야.',{s:'팔은 움직인다. 의원은 뒤에 쓰러진 자에게 보내라.',by:'us'},{s:'아, 따갑네. 잠깐만, 투구에 피 들어갔어.',by:'sol'},{s:'내 갑옷을 벤 사람은 오랜만이오. 이름이 뭐라 하셨소?',by:'foe'}],
  // 전세가 뒤집혔을 때 (hold = 아직 밀리지만 적도 지친 때)
  turn:[{s:'적의 북소리가 멎었다. 지금이다!',if:c=>!c.hold},{s:'조금만 더 버텨라. 저들도 지쳤다!',if:c=>c.hold},{s:'저 깃발이 물러난다! 우리가 길을 열었다!',if:c=>!c.hold}],
  // 후퇴할 때 (all = 온 군대가 물러날 때)
  retreat:['살아서 돌아간다. 부상자를 두고 가지 마라!',{s:'전군, 물러서라! 마지막 사람이 건널 때까지 내가 남겠다.',if:c=>c.all},{s:'오늘의 패배는 내가 짊어진다. 너희는 돌아가라.',if:c=>c.all}],
  // 승리했을 때
  win:['북을 멈춰라. 이제 부상자들의 목소리를 들어라.',{s:'성문을 열어라. 백성이 먼저 들어간다.',if:c=>c.siege&&c.att&&!c.raid},'이겼다. 자, 이제 돌아갈 사람의 이름을 불러라.',{s:'각 대열은 인원을 확인해라. 돌아오지 않은 자부터 보고하라.',by:'us'}],
  // 적이 항복했을 때 (적장을 사로잡은 때)
  yield:['무기를 내려놓은 자는 건드리지 마라.','항복을 받아들인다. 다친 자부터 돌봐라.','검을 내려라. 더는 목숨을 걸 이유가 없다.'],
  // 패배했을 때
  lose:['내가 판단을 그르쳤다. 남은 이들만은 데려가라.','깃발을 챙겨라. 저게 있어야 흩어진 병사들이 우릴 찾는다.','돌아가면 내가 먼저 유가족을 찾아가겠다.',{s:'각 대열은 인원을 확인해라. 돌아오지 않은 자부터 보고하라.',by:'us'},{s:'오늘 일은 기억하겠소. 이 빚을 갚을 때 다시 뵙지.',by:'foe'},{s:'깃발은 가져가시오. 내 병사들이 돌아갈 길만 열어 주시오.',by:'foe'}],
  // 싸움이 끝난 뒤의 병사
  after:[{s:'오늘 불침번 누구냐? …나다. 물 한 모금만 마시고 갈게.',by:'sol'}]
};
const WC_GAP=30,WC_REAL=9000,WC_NEAR=330;let WC_TOP=84;// 전투 시간 간격(초) · 빠르게 돌려도 지킬 실제 간격 · 맞붙은 거리 · 위쪽 정보창 높이
const WC_PR={ambush:9,near:9,nearF:10,yield:8,duel:8,turn:7,retreat:7,aid:7,aidF:7,push:7,hurt:6,save:6,fall:6,charge:6,block:8,blockF:7,start:5,pre:5,spot:4};// 겹칠 때 먼저 나올 차례
function warSay(u,text,ms){if(!B||!u||!text)return;if(typeof fixJosa==='function')text=fixJosa(text);B.says=(B.says||[]).filter(x=>x.u!==u);B.says.push({u,s:String(text).slice(0,80),t0:performance.now(),ms:ms||Math.min(7000,2600+text.length*90)});}
const wcUp=u=>u&&!u.dead&&!u.fled&&u.sq&&!u.sq.routed;
const wcMute=()=>{const sp=B.spec;return !!(sp.hunt||sp.duelMode||sp.att.nation==='맹수'||sp.def.nation==='맹수'||sp.raidMode&&!(sp.def.officers||[]).length);};
const wcSt=()=>B.wc=B.wc||{at:10,used:{},last:null,real:0,q:[],ck:0,lt:0,evAt:-9e9,evSide:[-9e9,-9e9,-9e9],sol:new Set(),poll:0,met:new Set(),hurt:new Set(),rout:new Set(),cap:new Set(),cd:{},worst:[0,0]};
// 이 편의 형편: 대사를 고를 때 쓴다
function wcCtx(side,x){const sp=B.spec,t=sp.region||{},k=TERRAIN_INFO[t.terrain]&&TERRAIN_INFO[t.terrain].key||'',cav=s=>B.squads.some(q=>q.side===s&&q.ut&&q.ut.cls==='cav');
  return {side,att:side===0,def:side===1,role:side===B.player?'us':'foe',siege:!!B.fort,raid:!!sp.raidMode,rough:/forest|frontier|mountain/.test(k)&&!sp.sea,wet:!!(sp.sea||B.weather&&(B.weather.wet||B.weather.key==='snow')),cav:cav(side),foeCav:cav(1-side),hid:wcAmb(side)===1,...x};}
// 기습을 당했나: 1 = 숲·산의 매복, 2 = 밤의 습격
function wcAmb(side){const d=side?B.spec.def:B.spec.att;if((d.moraleWhy||[]).some(w=>w[0]==='적의 매복'))return 1;return side===1&&B.tod==='night'&&typeof isNightRaid==='function'&&isNightRaid(B.spec)?2:0;}
// 형편에 맞는 말 가운데 아직 안 나온 것부터 고른다
function wcLine(k,foe,c){c=c||{};let L=(WC[k]||[]).filter(x=>(c.role==='sol'?x.by==='sol':!x.by||x.by===c.role)&&(!x.if||x.if(c)));if(!L.length)return '';const S=wcSt(),U=S.used[k]=S.used[k]||new Set();let P=L.filter(x=>!U.has(x));if(!P.length){L.forEach(x=>U.delete(x));P=L;}if(c.role==='foe'&&Math.random()<.7){/* 적장은 제 말투를 먼저 */const F=P.filter(x=>x.by==='foe');if(F.length)P=F;}
  const x=P[Math.floor(Math.random()*P.length)],s=x.s||x,nm=foe&&foe.officer&&foe.officer.name;U.add(x);return !nm||x.raw?s.replace(/\{적\}/g,nm||'적장'):s.includes('{적}')?s.replace(/\{적\}/g,nm):`${nm}! ${s}`;}
const wcGens=(side,f)=>B.units.filter(u=>u.isGen&&u.officer&&u.side===side&&(f||wcUp)(u));
// 말할 총대장: 왕, 없으면 통솔이 높은 이 (동맹군 장수는 뒤로)
const wcChief=(side,f)=>wcGens(side,f).sort((a,b)=>(!!a.sq.ally-!!b.sq.ally)||(!!b.officer.king-!!a.officer.king)||b.officer.stats.lead-a.officer.stats.lead)[0]||null;
const wcNear=(side,x,y,r,not)=>{let b=null,bd=r;for(const u of wcGens(side)){if(u===not)continue;const d=Math.hypot(u.x-x,u.y-y);if(d<bd){bd=d;b=u;}}return b;};
// 말풍선이 뜰 자리가 창에 가리지 않나 (배치 안내 · 명령판 · 왼쪽 목록 · 작은 지도)
function wcClear(u){const V=B.sayV;if(!V)return true;const c=BV.cv.getBoundingClientRect(),d=BV.dpr,x=(u.x-V.x0)*V.s/d+c.left,y=(u.y-V.y0)*V.s/d+c.top-(u.isGen?u.size*1.7:u.size)*V.s/d;const box={l:x-150,r:x+150,t:y-70,b:y+10};
  for(const e of document.querySelectorAll('#bt-deploy,#bt-dock,.bt-right,#bt-mini,#bt-gens,.bt-left')){const q=e.getBoundingClientRect();if(q.width&&q.height&&box.l<q.right&&box.r>q.left&&box.t<q.bottom&&box.b>q.top)return false;}return true;}
// 말할 아군 병사: 화면에 보이는 이 가운데, 일이 일어난 곳(x,y) 가까이에서
const wcSeen=u=>{const V=B.sayV;if(!V)return true;const x=(u.x-V.x0)*V.s,y=(u.y-V.y0)*V.s;return x>30&&x<BV.w-30&&y>WC_TOP*BV.dpr&&y<BV.h-60;};
function wcSoldier(side,at,f){const U=B.units.filter(u=>u.side===side&&!u.isGen&&!u.machine&&!u.dead&&!u.fled&&!u.desert&&(!f||f(u)));let L=U.filter(wcSeen);if(L.length>60)L=L.sort(()=>Math.random()-.5).slice(0,60);{const C=L.filter(wcClear);if(C.length)L=C;}if(!L.length)L=U;if(!L.length)return null;if(at)L=L.sort((a,b)=>Math.hypot(a.x-at.x,a.y-at.y)-Math.hypot(b.x-at.x,b.y-at.y)).slice(0,10);return L[Math.floor(Math.random()*L.length)];}
// 병사의 말을 차례에 넣는다 (누가 말할지는 나올 때 고른다)
function wcSol(k,side,o={}){const S=wcSt();if(side!==B.player||S.sol.has(k)||S.q.some(e=>e.k===k&&e.sol))return;const at=S.ck+(o.wait||0);S.q.push({k,sol:{at:o.at,f:o.f},side,c:{...o.c,role:'sol'},at,till:at+7000,ok:o.ok});}
// 맞붙은 두 장수: 서로의 부대가 싸우고 있거나 가까이 있는 짝
function wcPair(){const mine=wcGens(0),foes=wcGens(1);let best=null;
  for(const a of mine)for(const b of foes){const ca=squadCenter(a.sq),cb=squadCenter(b.sq),d=Math.min(Math.hypot(a.x-b.x,a.y-b.y),Math.hypot(ca.x-cb.x,ca.y-cb.y));if(d>WC_NEAR)continue;if(!(wiHit(a.sq)||wiHit(b.sq)))continue;const v=d+(B.wc.last&&B.wc.last.includes(a)?120:0)+(B.wc.last&&B.wc.last.includes(b)?120:0);if(!best||v<best.v)best={v,a,b};}
  return best;}
// 둘 다 이 싸움에서 처음 적장을 만났으면 이름을 걸고 맞서고, 아니면 연속 합의 말
const wcMeet=(a,b)=>{const M=wcSt().met,first=!M.has(a)&&!M.has(b);M.add(a);M.add(b);return first?'foe':'clash';};
// 할 말을 차례에 넣는다. wait = 몇 밀리초 뒤, cd = 이 편이 같은 상황의 말을 다시 할 때까지(전투 시간 초)
function wcAdd(k,u,o={}){if(!u)return;const S=wcSt(),key=k+u.side;if(o.cd&&S.cd[key]>B.time)return;if(o.cd)S.cd[key]=B.time+o.cd;S.q=S.q.filter(e=>!(e.k===k&&!e.sol&&e.side===u.side));S.q.push({k,u,side:u.side,c:o.c,at:S.ck+(o.wait||0),till:S.ck+(o.wait||0)+5000,ok:o.ok});}
// 싸움터에서 일어난 일을 살핀다
function wcWatch(S){const P=B.player;
  if(!S.init){S.init=true;const w=[0,1].map(s=>wcAmb(s));S.amb=w;S.n0=[0,1].map(s=>Math.max(1,B.units.filter(u=>u.side===s&&!u.isGen&&!u.machine).length));
    for(const s of [0,1])if(s===0||s===P&&!B.fort)wcAdd('start',wcChief(s),{wait:1200+(s===P?0:1500)});
    if(!S.preF)wcAdd('pre',wcChief(1-P),{wait:3600,ok:()=>!S.touch});wcSol('pre',P,{wait:3000,ok:()=>!S.touch});
    for(const s of [0,1])if(s===1||s===P&&!B.fort&&(w[s]||Math.random()<.8))wcAdd('spot',wcChief(s),{wait:6000+(s===P?0:2500),ok:()=>!S.touch});
    S.ally=[0,1].map(s=>B.squads.some(q=>q.side===s&&q.ally));return;}
  if(!S.touch)S.touch=B.squads.some(q=>!q.machine&&wiHit(q));
  if(S.touch&&!S.ambSaid){S.ambSaid=true;for(const s of [0,1])if(S.amb[s]){wcAdd('ambush',wcChief(s),{wait:300});wcSol('ambush',s,{wait:2400,f:u=>wiHit(u.sq)});}else{const g=wcGens(s).filter(u=>wiHit(u.sq))[0]||wcChief(s);wcAdd('charge',g,{wait:300+(s===P?0:2600)});if(!S.amb[1-s]||s===P)wcSol('charge',s,{wait:2700});}}
  // 병사들: 다친 이, 곁의 동료를 잃은 이
  if(S.touch&&B.time-(S.t1=S.t1||B.time)>9){wcSol('hurt',P,{f:u=>u.hp<u.mhp*.7});const q=!S.sol.has('fall')&&B.squads.find(q=>q.side===P&&!q.machine&&!q.routed&&wiHit(q)&&q.units.length>5&&q.units.filter(u=>u.dead).length>=q.units.length*.35);if(q)wcSol('fall',P,{f:u=>u.sq===q});}
  for(const s of [0,1])if(S.ally[s]&&B.squads.some(q=>q.side===s&&q.ally&&!q.routed&&wiHit(q))){S.ally[s]=false;const u=wcChief(s);if(u&&!u.sq.ally)wcAdd('aid',u,{wait:400});if(s===P){wcSol('aid',s,{wait:2800});wcAdd('aidF',wcChief(1-s),{wait:5200});}}
  // 다친 장수, 그를 구하러 나서는 동료, 사로잡힌 장수
  for(const u of B.units){if(!u.isGen||!u.officer||u.fled)continue;
    if(u.dead){if(u.officerFate==='captured'&&!S.cap.has(u)){S.cap.add(u);wcAdd('yield',wcNear(1-u.side,u.x,u.y,600)||wcChief(1-u.side),{wait:900});}else if(!S.cap.has(u)){S.cap.add(u);wcAdd('fall',wcNear(u.side,u.x,u.y,700)||wcChief(u.side),{wait:900});}continue;}
    if(u.mhp&&u.hp<u.mhp*.45&&!S.hurt.has(u)){S.hurt.add(u);if(!u.sq.routed)wcAdd('hurt',u,{wait:200});const h=wcNear(u.side,u.x,u.y,450,u);if(h)wcAdd('save',h,{wait:3600,cd:25,c:{one:true},ok:()=>!u.dead});}}
  // 무너진 부대
  const gone=[[],[]];for(const q of B.squads)if(q.routed&&!q.machine){if(!S.rout.has(q)){S.rout.add(q);gone[q.side].push(q);}}else S.rout.delete(q);
  for(const s of [0,1]){if(!gone[s].length)continue;const Q=B.squads.filter(q=>q.side===s&&!q.machine),all=Q.filter(q=>q.routed||!squadCenter(q).n).length>=Q.length*.5,g=gone[s].map(q=>q.general).filter(u=>u&&u.officer&&!u.dead&&!u.fled).sort((a,b)=>b.officer.stats.lead-a.officer.stats.lead)[0];
    if(g)wcAdd('retreat',g,{cd:18,c:{all}});else{const c=squadCenter(gone[s][0]),h=wcNear(s,c.x,c.y,450);if(h&&Math.random()<.6)wcAdd('save',h,{wait:500,cd:25});}
    // 적의 공격을 막아 냈다: 무너진 적 부대 앞에 버티고 선 우리 부대
    if(s!==P){const c=squadCenter(gone[s][0]),hold=B.squads.find(q=>q.side===P&&!q.machine&&!q.routed&&q.morale>=40&&squadCenter(q).n&&Math.hypot(squadCenter(q).x-c.x,squadCenter(q).y-c.y)<420);if(hold){wcAdd('block',wcNear(P,c.x,c.y,600)||wcChief(P),{wait:300,cd:45});wcSol('block',P,{wait:2600,at:c,f:u=>u.sq===hold});wcAdd('blockF',wcNear(s,c.x,c.y,900),{wait:5200,cd:9999});}}}
  // 전세: 남은 병사의 비율로 견준다
  if(!B.aliveCnt)return;const sh=[0,1].map(s=>B.aliveCnt[s]/S.n0[s]);
  for(const s of [0,1]){const d=sh[s]-sh[1-s];S.worst[s]=Math.min(S.worst[s],d);const u=()=>wcChief(s);if(d<=-.12&&!S.cd['pushed'+s]){S.cd['pushed'+s]=1;wcAdd('push',u());wcSol('push',s,{wait:2700});}
    if(S.worst[s]<=-.07&&d>=.03&&!S.cd['turned'+s]){S.cd['turned'+s]=1;wcAdd('turn',u(),{c:{hold:false}});}
    else if(d<=-.08&&gone[1-s].length&&!S.cd['hold'+s]){S.cd['hold'+s]=1;wcAdd('turn',u(),{c:{hold:true}});}}
  // 승리 직전: 적은 거의 다 달아났고 우리는 서 있다
  if(!S.near){const st=[0,0];for(const u of B.units)if(!u.dead&&!u.fled&&!u.isGen&&!u.machine&&!u.sq.routed)st[u.side]++;const f=1-P;if(st[f]/S.n0[f]<=.42&&st[P]>=st[f]*1.7&&B.squads.some(q=>q.side===f&&q.routed)){S.near=true;wcAdd('nearF',wcChief(f,x=>!x.dead&&!x.fled));wcAdd('near',wcChief(P),{wait:200});wcSol('near',P,{wait:400});}}}
// 배치하는 동안: 장수가 군기를 잡고, 병사가 투구 끈을 매고, 적장이 말을 건넨다
{const _bu=battleUpdate;battleUpdate=function(){const r=_bu.apply(this,arguments);if(B&&B.phase==='deploy'&&!B.watch&&!wcMute()){const S=wcSt(),now=performance.now();S.d0=S.d0||now;const t=now-S.d0,say=(k,u)=>{const x=u&&wcLine('pre',null,u.isGen?wcCtx(u.side):{role:'sol'});if(x)warSay(u,x);return !!x;};
  if(!S.preU&&t>1800){S.preU=1;say(0,wcChief(B.player,u=>wcUp(u)&&wcSeen(u)&&wcClear(u))||wcChief(B.player));}else if(!S.sol.has('pre')&&t>5600){S.sol.add('pre');say(0,wcSoldier(B.player));}else if(!S.preF&&t>9600){const u=wcChief(1-B.player,u=>wcUp(u)&&wcSeen(u)&&wcClear(u));if(!u)S.d0+=1000;else{S.preF=1;say(0,u);}}}return r;};}
function warcryTick(){if(B.duel||wcMute())return;const S=wcSt(),now=performance.now();S.ck+=Math.min(100,now-(S.lt||now));S.lt=now;
  if(S.ck>=S.poll){S.poll=S.ck+250;wcWatch(S);
    // 급한 것부터 하나: 온 전장에서 2.4초, 같은 편은 4.5초는 띄운다
    S.q=S.q.filter(e=>S.ck<e.till);if(S.ck-S.evAt>=2400){const L=S.q.filter(e=>S.ck>=e.at&&S.ck-S.evSide[e.sol?2:e.side]>=(e.sol?6000:4500)&&!(e.u&&(B.says||[]).some(x=>x.u===e.u&&now-x.t0<1800))).sort((a,b)=>WC_PR[b.k]-WC_PR[a.k]||(b.side===B.player)-(a.side===B.player));
      for(const e of L){S.q=S.q.filter(x=>x!==e);const u=e.sol?wcSoldier(e.side,e.sol.at,e.sol.f):e.u;if(!u||u.dead||u.fled||!e.sol&&e.k!=='retreat'&&e.k!=='nearF'&&!wcUp(u)||e.ok&&!e.ok())continue;const t=wcLine(e.k,null,wcCtx(e.side,e.c));if(!t)continue;if(e.sol)S.sol.add(e.k);warSay(u,t);S.evAt=S.evSide[e.sol?2:e.side]=S.ck;S.at=Math.max(S.at,B.time+6);break;}}}
  if(S.re&&B.time>=S.re.at&&now>=S.re.real){const {u,foe,k}=S.re;S.re=null;if(wcUp(u)&&wcUp(foe))warSay(u,wcLine(k,foe,wcCtx(u.side)));}
  if(B.time<S.at||now-S.real<WC_REAL)return;const P=wcPair();if(!P){S.at=B.time+2;return;}
  const first=(S.turn=(S.turn==null?(Math.random()<.5?0:1):1-S.turn))?P.b:P.a,other=first===P.a?P.b:P.a,k=wcMeet(P.a,P.b);S.at=B.time+WC_GAP;S.real=now;S.last=[P.a,P.b];warSay(first,wcLine(k,other,wcCtx(first.side)));if(Math.random()<.6)S.re={u:other,foe:first,k,at:B.time+3,real:now+3200};}
// 일기토: 청한 쪽이 먼저, 상대가 받고, 둘러선 우리 병사가 거든다
{const _sd=startFieldDuel;startFieldDuel=function(mine,foe,mineAsked){const had=B&&B.duel,r=_sd.apply(this,arguments),D=B&&B.duel;if(!D||had||wcMute())return r;const S=wcSt(),say=u=>{const o=u===D.a?D.b:D.a,c=wcCtx(u.side,{asked:mineAsked}),k='duel'+c.role,t=!S.cd[k]&&wcLine('duel',o,c);if(t)S.cd[k]=1;B.says=[];warSay(u,t||wcLine('foe',o,c));},later=(ms,f)=>setTimeout(()=>{if(B&&B.duel===D&&!D.win)f();},ms),
    sol=()=>{if(S.sol.has('duel'))return;const u=wcSoldier(B.player,{x:D.cx,y:D.cy});if(u){S.sol.add('duel');warSay(u,wcLine('duel',null,{role:'sol'}));B.says[B.says.length-1].edge=true;/* 화면 밖이면 가장자리에서 외친다 */}};
  wcMeet(D.a,D.b);if(mineAsked){say(D.a);later(1900,sol);later(4300,()=>say(D.b));}else{say(D.b);later(2400,()=>say(D.a));later(4300,sol);}return r;};}
// 일기토에서 우리 장수가 받아치면 적장이 한마디
{const _rl=rtLog;rtLog=function(D,F,k){const r=_rl.apply(this,arguments);if(k==='parry'&&F.u.side===B.player&&!wcMute()&&!wcSt().cd.parry&&D.ft>5){wcSt().cd.parry=1;const u=F===D.fa?D.fb.u:D.fa.u;warSay(u,wcLine('blockF',null,wcCtx(u.side)));}return r;};}
// 끝난 뒤: 이긴 장수와 진 장수의 한마디 (결과 창)
{const _se=startEndFx;startEndFx=function(){B.says=[];return _se.apply(this,arguments);};}
function wcQuotes(res){if(!B||wcMute())return '';const w=res.winner==='att'?0:1,fate=u=>{const c=res.offCas.find(x=>x.id===u.officer.id);return c?c.fate:'';},can=u=>!/dead|captured/.test(fate(u));
  const one=side=>{const u=wcChief(side,x=>can(x)&&!x.dead)||wcChief(side,can);if(!u)return '';const took=side===w&&res.offCas.some(c=>c.fate==='captured'&&c.by===B.sides[side].nation),k=side===w?(took&&Math.random()<.5?'yield':'win'):B.quit&&side===B.player?'retreat':'lose',t=wcLine(k,null,wcCtx(side,{all:true}));
    return t?`<div class="wc-q${side===w?'':' lost'}">${portraitHTML(u.officer,44)}<div><b style="color:${B.sides[side].color}">${esc(u.officer.name)}</b><span>“${esc(t)}”</span></div></div>`:'';};
  const sol=!B.watch||B.mine?wcLine('after',null,{role:'sol'}):'',h=one(w)+one(1-w)+(sol&&B.units.some(u=>u.side===B.player&&!u.isGen&&!u.dead)?`<div class="wc-q sol"><i>🛡</i><div><b style="color:${B.sides[B.player].color}">${B.sides[B.player].nation} 병사</b><span>“${sol}”</span></div></div>`:'');return h?`<div class="wc-qs">${h}</div>`:'';}
// 말풍선: 장수 이름표 위에 (위쪽 정보창에 가리면 발밑에), 화면 밖으로 나가지 않게
let WC_T0=0;
function drawSays(ctx,V){B.sayV={x0:V.x0,y0:V.y0,s:V.s};if(!B.says||!B.says.length)return;if(B.duel&&B.duel.phase==='fight'&&typeof tchPb==='function'&&tchPb())return;/* 좁은 화면: 겨루는 두 장수를 말풍선이 가리지 않게 */const now=performance.now(),d=BV.dpr;
  // 위쪽 정보창의 실제 높이 (창이 좁으면 두 줄이 된다)
  if(now-WC_T0>800){WC_T0=now;const c=BV.cv.getBoundingClientRect();let m=0;for(const id of ['bt-mid','bt-a0','bt-a1']){const e=document.getElementById(id),q=e&&e.getBoundingClientRect();if(q&&q.height)m=Math.max(m,q.bottom-c.top);}WC_TOP=Math.max(84,m+6);}B.says=B.says.filter(x=>now-x.t0<x.ms&&!x.u.dead&&!x.u.fled);const boxes=[];
  for(const x of B.says){const u=x.u,gen=u.isGen;let ax=(u.x-V.x0)*V.s,ay=(u.y-V.y0)*V.s-(gen?u.size*1.7*V.s+26*d:u.size*V.s+4*d);if(x.edge){ax=clampN(ax,30*d,BV.w-30*d);ay=clampN(ay,(WC_TOP+130)*d,BV.h*.55);}if(ax<-40*d||ax>BV.w+40*d||ay<-30*d||ay>BV.h+60*d)continue;
    const age=now-x.t0,al=Math.min(1,age/160,(x.ms-age)/400),fs=Math.round((gen?14:13)*d),max=Math.min(300*d,BV.w*.7);ctx.save();ctx.globalAlpha=Math.max(0,al);ctx.font=`${gen?'bold ':''}${fs}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    if(!x.L||x.Lm!==max){x.L=[];x.Lm=max;let l='';for(const w of x.s.split(' ')){const t=l?l+' '+w:w;if(ctx.measureText(t).width>max&&l){x.L.push(l);l=w;}else l=t;}if(l)x.L.push(l);}
    const w=Math.max(...x.L.map(t=>ctx.measureText(t).width))+24*d,lh=fs*1.35,h=x.L.length*lh+14*d,bx=clampN(ax-w/2,6*d,Math.max(6*d,BV.w-w-6*d));const down=ay-h-10*d<WC_TOP*d,foot=(u.y-V.y0)*V.s+16*d;let by=down?Math.max(foot,WC_TOP*d):ay-h-10*d;for(const q of boxes)if(bx<q.x+q.w&&bx+w>q.x&&by<q.y+q.h&&by+h>q.y)by=down||q.y-h-8*d<WC_TOP*d?q.y+q.h+12*d:q.y-h-8*d;const flip=by>ay;boxes.push({x:bx,y:by,w,h});
    const tx=clampN(ax,bx+16*d,bx+w-16*d),mine=u.side===B.player;ctx.fillStyle='#fffaf0';ctx.strokeStyle=mine?'#2f6fb0':'#b0392c';ctx.lineWidth=2.5*d;ctx.beginPath();roundRect(ctx,bx,by,w,h,9*d);ctx.fill();ctx.stroke();
    const ey=flip?by:by+h,g=flip?-1:1;ctx.beginPath();ctx.moveTo(tx-7*d,ey-g*d);ctx.lineTo(clampN(ax,tx-10*d,tx+10*d),ey+g*10*d);ctx.lineTo(tx+7*d,ey-g*d);ctx.fill();ctx.stroke();ctx.fillRect(tx-6*d,flip?by:by+h-3*d,12*d,3*d);
    ctx.fillStyle='#2a1c10';x.L.forEach((t,i)=>ctx.fillText(t,bx+w/2,by+7*d+lh*(i+.5)));ctx.restore();}}
