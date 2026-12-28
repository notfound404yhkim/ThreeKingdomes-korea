/* ============================================================================
   노름판: 같은 고을에 있는 인물을 불러 금전을 걸고 논다
   - 주령구(14면 주사위) · 박(여섯 막대)은 운, 씨름 · 겨루기 · 활쏘기 · 격구는 직접 조작해 겨룬다 (play.js, 맡기면 무력대로)
   - 성격에 따라 어울리거나 어울리지 않는다. 돈이 떨어지거나 크게 잃으면 일어선다
   - 돈: 나는 지닌 돈, 다음에 이 고을(없으면 도읍) 창고의 금전, 다른 인물은 모은 녹봉(o.coin), 재야 인물은 제 주머니(p.coin)
   - 함께 하기: 부른 사람(방주)의 컴퓨터가 판을 굴린다. 상대 화면에는 물어보는 창이 뜨고, 판마다 낄지 고른다 (메시지 t:'gb')
   ============================================================================ */
const GB_STAKES=[10,30,50,100,200,500],GB_MAX=5,GB_WAIT=25;
const GB_GAMES={
  dice:{n:'주령구',ic:'🎲',d:'열네 면짜리 나무 주사위를 굴립니다. 가장 높은 끗을 낸 사람이 판돈을 가져가고, 가장 낮은 끗을 낸 사람은 주사위에 나온 벌칙을 받습니다.'},
  bak:{n:'박',ic:'🥢',d:'막대 여섯 개를 던져 뒤집힌 개수만큼 끗을 셉니다. 여섯 개가 모두 같은 면으로 떨어지면 최고인 7끗입니다. 막대는 한 번 더 던질 수 있습니다.',opt:[['keep','그대로 두기'],['again','다시 던지기']]},
  ssireum:{n:'씨름',ic:'🤼',img:'20_UI아이콘/07_시설_특기_보물/35_씨름.webp',war:1,d:'둘씩 맞붙어 마지막까지 남는 사람이 이깁니다. 박자에 맞춰 밀고, 상대가 거는 기술을 되받아 넘깁니다.'},
  bow:{n:'활쏘기',ic:'🏹',img:'18_주막의뢰/11_활쏘기_겨루기.webp',war:1,d:'직접 겨누어 화살 세 대를 쏘고 점수를 더합니다. 손떨림이 잦아들 때 놓고, 바람을 셈에 넣습니다.'},
  duel:{n:'겨루기',ic:'⚔',war:1,d:'목검을 들고 둘씩 맞붙습니다. 상대의 낌새를 읽어 강공·견제·막기 가운데 하나를 고릅니다. 셋이 넘으면 대진표를 짜서 끝까지 남는 사람이 이깁니다.'},
  polo:{n:'격구',ic:'🏇',war:1,d:'말을 몰아 구문에 공을 많이 넣은 사람이 이깁니다. 넷이 넘으면 청팀과 홍팀으로 갈라 겨루고, 이긴 편이 판돈을 나눕니다.'}};
const GB_BEATS={lift:'trip',trip:'turn',turn:'lift',rush:'round',round:'hold',hold:'rush'};
// 주령구에 새겨진 열네 벌칙 (사각형 여섯 · 육각형 여덟). 차례가 곧 끗이다
const GB_FACES=[['醜物莫放','더러운 것을 버리지 않기'],['禁聲作舞','소리 없이 춤추기'],['衆人打鼻','여럿이 코 때리기'],['弄面孔過','얼굴을 간질여도 가만있기'],['有犯空過','덤벼들어도 가만있기'],['自唱怪來晩','스스로 「괴래만」 부르기'],['月鏡一曲','「월경」 한 곡 부르기'],['空詠詩過','시 한 수 읊기'],['任意請歌','아무에게나 노래 청하기'],['自唱自飮','혼자 노래하고 혼자 마시기'],['曲臂則盡','팔을 구부려 다 마시기'],['兩盞則放','두 잔이면 쏟아 버리기'],['飮盡大笑','다 마시고 크게 웃기'],['三盞一去','석 잔을 한 번에']];
// 성격: join 어울릴 마음 · max 가진 돈에서 한 판에 걸 수 있는 몫 · stop 이만큼 잃으면 일어선다 · yes/no 하는 말
const GB_MIND={bold:{join:.3,max:.5,stop:.9,yes:'"좋지! 오늘은 밤을 새워 보세."',no:'"오늘은 몸이 무거워 다음에 하세."'},ambit:{join:.1,max:.45,stop:.7,yes:'"판이 크다면 마다할 까닭이 없지."',no:'"그런 자리에 쓸 틈이 없소."'},sly:{join:.2,max:.4,stop:.5,yes:'"허허, 살살 부탁합니다."',no:'"오늘은 끗발이 안 좋을 듯합니다."'},
  warm:{join:.08,max:.25,stop:.5,yes:'"함께 노는 자리라면 기꺼이."',no:'"마음만 받겠습니다."'},loyal:{join:.05,max:.25,stop:.5,yes:'"부르시니 가야지요."',no:'"할 일이 남아 있습니다."'},cool:{join:-.12,max:.2,stop:.35,yes:'"확률을 따져 보니 해 볼 만하군요."',no:'"이길 까닭이 없는 판에는 앉지 않습니다."'},
  care:{join:-.25,max:.12,stop:.25,yes:'"조금만 걸고 하지요."',no:'"돈을 걸고 노는 일은 삼가겠습니다."'},just:{join:-.38,max:.12,stop:.3,yes:'"활이나 씨름이라면 한 번쯤은."',no:'"나랏일 하는 사람이 노름이라니요!"'}};
let GBS=null,GBF=null;// 내가 연 판 · 다른 사람이 연 판에 낀 나
const gbMindOf=o=>GB_MIND[personaOf(o)]||GB_MIND.warm;
const gbCoinOf=o=>{const x=o.ron||o;if(x.coin==null)x.coin=o.ron?rint(20,160):coinPay(o)*rint(4,20);return Math.max(0,Math.floor(x.coin));};
// 사람(나·상대)이 쓰는 창고
function gbStore(o){const r=o&&o.location&&R(o.location);return r&&r.owner===o.nation?r.id:(capOf(o.nation)||{}).id||null;}
function gbGold(p,add){if(p.human){const N=G.nations[p.o.nation],s=gbStore(p.o);if(add<0){const l=pkTake(-add,p.o);p.pkw=!l;/* 지닌 돈으로 건 판이면 딴 돈도 내 것 */if(l)at(s,()=>{N.gold-=l;});}else if(add>0){if(p.pkw)p.o.pk=pkOf(p.o)+add;else at(s,()=>{N.gold+=add;});}return Math.max(0,Math.floor(s?R(s).gold||0:N.gold||0))+pkOf(p.o);}
  const x=p.o.ron||p.o,v=gbCoinOf(p.o);if(add)x.coin=Math.max(0,v+add);return Math.max(0,Math.floor(x.coin));}
const gbWar=o=>o.ron?(o.stats||{}).war||50:ST(o,'war');
function gbCands(r){const me=meOf();if(!me||me.location!==r.id)return [];const L=[...innRonin(r.id).filter(p=>p.found).map(ronGuest),...G.officers.filter(o=>o.status==='active'&&o.location===r.id&&o.id!==me.id&&!o.travel&&!o.marching&&!(o.injured>0)&&!(o.sick>0))];
  return L.map(o=>({o,far:o.ron?-1:gbFar(o.id)})).sort((a,b)=>(b.far>=0)-(a.far>=0)||gbBond(b.o)-gbBond(a.o));}
const gbFar=id=>typeof mpFoeMe==='function'?mpFoeMe(id):-1;
const gbBond=o=>o.ron?o.ron.bond||0:bondOf(meOf(),o);
const gbDone=o=>(o.ron||o).gbT===G.turn;
function gbOdds(o,game,stake){const me=meOf(),M=gbMindOf(o),c=gbCoinOf(o);if(gbDone(o)||c<stake)return 0;let p=.5+M.join+gbBond(o)/220+(ST(me,'cha')-60)/300-(o.ron?0:feudOf(me,o)/80);if(me.king&&o.nation===me.nation)p+=.12;
  if(stake>c*M.max)p-=.4;if(GB_GAMES[game].war){const d=gbWar(o)-gbWar(me);p+=clampN(d/90,-.35,.2);if(personaOf(o)==='just')p+=.25;}else if(personaOf(o)==='sly')p+=.08;return clampN(p,.03,.95);}
// 부를 사람 차례: 함께 하는 사람 → 고른 놀이와 금액에 어울릴 마음이 큰 사람 → 돈이 모자란 사람 → 이달에 이미 논 사람
function gbSort(L,game,stake){const v=({o,far})=>far>=0?3:gbDone(o)?-2:gbCoinOf(o)<stake?-1:gbOdds(o,game,stake);return L.map(x=>({x,v:v(x),b:gbBond(x.o)})).sort((a,b)=>b.v-a.v||b.b-a.b).map(e=>e.x);}
const gbWord=p=>p>=.75?'어울릴 듯':p>=.45?'반반':p>0?'어울리지 않을 듯':'';
const gbPick=()=>{const t=G.turn+'|'+G.me+'|'+UI.region;if(!UI.gb||UI.gb.t!==t)UI.gb={t,game:(UI.gb||{}).game||'dice',stake:(UI.gb||{}).stake||30,sel:new Set()};return UI.gb;};
const gbIcon=k=>GB_GAMES[k].img?`<img src="${encodeURI(ASSET+GB_GAMES[k].img)}" alt="">`:`<span>${GB_GAMES[k].ic}</span>`;

// ---------- 시설 화면 ----------
PLACES.splice(PLACES.findIndex(p=>p.id==='inn')+1,0,{id:'gamble',name:'노름판',scene:'inn',cmds:[]});
PLACE_GROUPS.find(g=>g.id==='folk').ids.splice(1,0,'gamble');PLACE_DESC.gamble='여섯 가지 내기';VISIT_PLACES.gamble='여섯 가지 내기';
{const _ps=placeStatsHTML;placeStatsHTML=function(pid,r){if(pid!=='gamble')return _ps.apply(this,arguments);const me=meOf(),g=(me&&me.gbN)||{};return `<div class="card place-stats"><h3>🎲 노름판</h3><div class="kv"><span>내가 걸 수 있는 금전</span><span><b>${me?fmt(gbGold({human:true,o:me})):0}</b></span><span>지금까지</span><span>${g.n?`${g.n}판 · ${g.v>=0?'<span style="color:#9fd68a">+':'<span class="red">−'}${fmt(Math.abs(g.v))}금</span>`:'아직 없음'}</span></div></div>`;};}
function gambleHTML(r){const me=meOf(),N=G.nations[G.player];if(!me||me.location!==r.id||!selfAct(me))return '<div class="cmd"><h4>🎲 노름판</h4><p>이 고을에 머물고 몸 상태가 좋아야 판을 열 수 있습니다.</p></div>';
  const S=gbPick(),L=gbSort(gbCands(r),S.game,S.stake),gold=gbGold({human:true,o:me});for(const id of [...S.sel])if(!L.some(x=>x.o.id===id))S.sel.delete(id);const K=GB_GAMES[S.game];
  const why=N.ap<=0?'이번 달 행동력이 없습니다':gold<S.stake?'판돈이 부족합니다':!S.sel.size?'함께할 사람을 고르세요':'';
  return `<div class="cmd"><h4>① 놀이 고르기</h4><div class="gb-games">${Object.entries(GB_GAMES).map(([k,g])=>`<button class="${k===S.game?'on':''}" onclick="gbPick().game='${k}';renderPlace()">${gbIcon(k)}<b>${g.n}</b><small>${g.war?'무력':'운'}</small></button>`).join('')}</div><p class="small">${K.d}</p></div>
  <div class="cmd"><h4>② 판돈 정하기</h4><div class="gb-stakes">${GB_STAKES.map(v=>`<button class="${v===S.stake?'on':''}" ${gold<v?'disabled':''} onclick="gbPick().stake=${v};renderPlace()">${v}</button>`).join('')}</div><p class="small muted">이긴 사람이 모두의 판돈을 가져갑니다. 판마다 걸 금액을 바꿀 수 있습니다.</p></div>
  <div class="cmd"><h4>③ 참가자 고르기<span class="small">${S.sel.size}/${GB_MAX}명 선택</span></h4>${L.length?`<div class="gb-list">${L.map(({o,far})=>{const c=far>=0?0:gbCoinOf(o),p=far>=0?0:gbOdds(o,S.game,S.stake),done=far<0&&gbDone(o),poor=far<0&&!done&&c<S.stake,on=S.sel.has(o.id);
    return `<button class="gb-man${on?' on':''}" ${done||poor?'disabled':''} onclick="gbToggle(${o.id})">${portraitHTML(o,38)}<span><b>${esc(o.name)}</b> ${far>=0?'<span class="tag gold">함께 하는 사람</span>':personaTag(o)}<br><small class="muted">${o.ron?'무소속':esc(o.nation)} · 무력 ${gbWar(o)}${far>=0?'':` · 소지금 ${fmt(c)}금`}</small></span><small class="gb-od">${far>=0?'초대 가능':done?'이달 초대 불가':poor?'판돈 부족':`${gbWord(p)} ${Math.round(p*100)}%`}</small></button>`;}).join('')}</div>`:'<p class="small muted">이 고을에 초대할 사람이 없습니다.</p>'}
  <div class="line"><button class="primary" ${why?'disabled':''} onclick="gambleStart()">🎲 판 열기</button><span class="small muted">${why||'행동력 1'}</span></div></div>`;}
function gbToggle(id){const S=gbPick();if(S.sel.has(id))S.sel.delete(id);else if(S.sel.size>=GB_MAX)return toast(`한 판에 ${GB_MAX}명까지 부를 수 있습니다`);else S.sel.add(id);renderPlace();}
{const head=r=>`<div class="place-head"><button onclick="UI.closePlace()">← 시설 목록</button><span class="pl-img" style="background-image:url(&quot;${encodeURI(scenePath(G.player,'inn'))}&quot;)"></span><b>노름판</b><small class="muted">${PLACE_DESC.gamble}</small></div>`,draw=()=>{const r=R(UI.region),e=$('place-panel'),l=e.querySelector('.gb-list'),y=l?l.scrollTop:0;e.innerHTML=head(r)+gambleHTML(r);const n=e.querySelector('.gb-list');if(n)n.scrollTop=y;};
  const _rp=_renderPlace;_renderPlace=function(){return UI.place==='gamble'?draw():_rp.apply(this,arguments);};
  const _rv=renderVisitPlace;renderVisitPlace=function(){return UI.place==='gamble'?draw():_rv.apply(this,arguments);};}

// ---------- 판 벌이기 ----------
const gbAlive=S=>GBS===S&&G&&G.turn===S.turn&&!G.over&&(!MP.on||mpAct());
const gbSeat=(S,o,x)=>{const s={o,k:'p'+(++S.n),net:0,in:true,say:'',...x};s.gold0=gbGold(s);S.seats.push(s);return s;};
function gbNew(game,stake){const me=meOf(),S=GBS={turn:G.turn,rid:me.location,game,stake,seats:[],wait:[],log:[],round:0,n:0,busy:false,id:MP.on?MP.my+'g'+(++MPD.n):'g'};gbSeat(S,me,{human:true,me:true});return S;}
function gambleStart(){const P=gbPick(),me=meOf(),N=G.nations[G.player];if(GBS)return;if(!selfAct(me)||me.location!==UI.region)return toast('지금은 판을 벌일 수 없습니다');if(N.ap<=0)return toast('이번 달 행동력이 없습니다');if(gbGold({human:true,o:me})<P.stake)return toast('판돈이 부족합니다');
  const L=gbCands(R(UI.region)).filter(x=>P.sel.has(x.o.id));if(!L.length)return;N.ap--;const S=gbNew(P.game,P.stake);P.sel.clear();
  for(const {o,far} of L){if(far>=0){if(mpWaiting(far,'gamble'))continue;S.wait.push(far);mpDeal(far,'gamble',{game:S.game,stake:S.stake,gid:S.id},v=>gbFarAnswer(S,far,v));S.log.push(`📨 ${o.name} 님에게 함께할지 물었습니다.`);continue;}
    const ok=Math.random()<gbOdds(o,S.game,S.stake),M=gbMindOf(o);(o.ron||o).gbT=G.turn;if(ok){gbSeat(S,o,{say:M.yes});S.log.push(`${o.name} — 어울리기로 했다. ${M.yes}`);}else S.log.push(`${o.name} — 어울리지 않았다. ${M.no}`);}
  if(S.seats.length<2&&!S.wait.length){N.ap++;S.log.push('아무도 오지 않아 행동력을 쓰지 않았습니다.');}
  renderTop();gbDraw();}
function gbFarAnswer(S,i,v){S.wait=S.wait.filter(x=>x!==i);const o=OFF(mpSeatVal(i,'me'));if(!gbAlive(S)||!o){if(v)mpTo(i,{t:'gb',op:'end',id:S.id,text:'판이 이미 끝났습니다.'});return;}
  if(v===1&&o.location===S.rid){gbSeat(S,o,{human:true,i});S.log.push(`🎲 ${cJo(o.name,'이','가')} 자리에 앉았습니다.`);gbTell(S,{op:'table'});}else S.log.push(`${cJo(o.name,'은','는')} 어울리지 않기로 했습니다.`);if(!S.busy)gbDraw();}
const gbIn=S=>S.seats.filter(p=>p.in);
const gbTable=S=>({game:S.game,stake:S.stake,round:S.round,seats:S.seats.map(p=>({n:p.o.name,k:p.k,net:p.net,in:p.in,r:p.res||'',w:!!p.won})),log:S.log.slice(-6)});
function gbTell(S,m,only){for(const p of S.seats)if(p.i!=null&&(only?p===only:true))mpTo(p.i,{t:'gb',id:S.id,you:p.k,tb:gbTable(S),...m});}

// ---------- 놀이 규칙 ----------
const gbSticks=()=>Array.from({length:6},()=>Math.random()<.5?1:0),gbBak=a=>{const n=a.reduce((x,y)=>x+y,0);return n===0||n===6?7:n;};
const gbGauss=()=>(Math.random()+Math.random()+Math.random()+Math.random()-2)*1.73;
// P=[{k,war,ch,first}] → {win, res:{k:글}, lines}
function gbPlay(game,P){const res={},lines=[],nm={};for(const p of P)nm[p.k]=p.name;let win=null,low=null;
  const best=(pts,re)=>{let L=P.slice();for(;;){const mx=Math.max(...L.map(p=>pts[p.k]));L=L.filter(p=>pts[p.k]===mx);if(L.length===1)return L[0].k;lines.push(`${L.map(p=>p.name).join('·')} — 비겨서 다시 겨룬다.`);for(const p of L){pts[p.k]=re(p);res[p.k]+=' → '+pts[p.k];}}};
  if(game==='dice'){const pts={};for(const p of P){pts[p.k]=rint(1,14);res[p.k]=`${pts[p.k]}끗`;}const mn=Math.min(...Object.values(pts));low=P.find(p=>pts[p.k]===mn);const face=GB_FACES[mn-1];win=best(pts,()=>rint(1,14));if(low.k!==win)lines.push(`${low.name}의 벌칙 — ${face[0]}: ${face[1]}`);return {win,res,lines,face:{...Object.fromEntries(P.map(p=>[p.k,parseInt(res[p.k])]))}};}
  if(game==='bak'){const pts={},st={};for(const p of P){let a=p.first||gbSticks();if(p.ch==='again')a=gbSticks();st[p.k]=a;pts[p.k]=gbBak(a);res[p.k]=`${a.map(x=>x?'▯':'▮').join('')} ${pts[p.k]}끗`;}win=best(pts,()=>gbBak(gbSticks()));return {win,res,lines,st};}
  if(game==='bow'){const Z={calm:[4.35,1],even:[4.6,1.8],bold:[4.7,2.9]},pts={};const shot=p=>{const z=Z[p.ch]||Z[p.st]||Z.even;return clampN(Math.round(z[0]+(p.war-50)*.06+gbGauss()*z[1]),0,10);};for(const p of P){const a=/^p:/.test(p.ch)?p.ch.slice(2).split(',').map(Number):[shot(p),shot(p),shot(p)];pts[p.k]=a[0]+a[1]+a[2];res[p.k]=`${a.join('+')} = ${pts[p.k]}점`;}win=best(pts,shot);return {win,res,lines};}
  if(game==='polo'&&P[0].team!=null){// 편 겨루기: 직접 뛴 사람들이 본 점수를 모은다. 아무도 뛰지 않았으면 무력대로
    const sc=[0,0],pow=[0,1].map(t=>{const L=P.filter(p=>p.team===t);return L.reduce((a,p)=>a+p.war,0)/Math.max(1,Math.sqrt(L.length));});let n=0;for(const p of P){const m=/^t:(\d+)-(\d+)$/.exec(p.ch);if(m){n++;sc[0]+=+m[1];sc[1]+=+m[2];}}const pr=1/(1+Math.exp(-(pow[0]-pow[1])/45));if(!n)for(let i=0;i<6;i++)if(Math.random()<.75)sc[Math.random()<pr?0:1]++;
    if(sc[0]===sc[1]){sc[Math.random()<pr?0:1]++;lines.push('비겨서 한 골을 먼저 넣는 편이 이기기로 했다.');}const t=sc[0]>sc[1]?0:1;for(const p of P)res[p.k]=`${p.team?'홍':'청'}팀${p.goal!=null&&p.goal>0?` · ${p.goal}골`:''}`;lines.push(`청팀 ${sc[0]} : ${sc[1]} 홍팀`);const wins=P.filter(p=>p.team===t).map(p=>p.k);return {win:wins[0],wins,res,lines};}
  if(game==='polo'){const pts={},run=p=>{let n=0;const E=P.filter(q=>q!==p),e=E.reduce((a,q)=>a+(GB_BEATS[p.ch]===q.ch?1:GB_BEATS[q.ch]===p.ch?-1:0),0)/E.length;for(let i=0;i<3;i++)for(let j=0;j<2;j++)if(Math.random()<clampN(.38+(p.war-60)/130+e*.13,.06,.92))n++;return n;};for(const p of P){pts[p.k]=/^g:/.test(p.ch)?+p.ch.slice(2):p.goal!=null?p.goal:run(p);res[p.k]=`${pts[p.k]}골`;}win=best(pts,p=>Math.random()<clampN(.5+(p.war-60)/150,.1,.9)?1:0);return {win,res,lines};}
  return null;}/* 씨름은 play.js의 gbRing */
function gbNpc(S,p){const g=S.game,ps=personaOf(p.o);if(g==='bow')return ps==='bold'||ps==='ambit'?'bold':ps==='care'||ps==='cool'?'calm':'even';if(!GB_GAMES[g].opt)return 'go';return gbBak(p.first)<=(ps==='bold'?3:ps==='care'?2:3)?'again':'keep';}

// ---------- 한 판 ----------
async function gbRound(){const S=GBS;if(!S||S.busy||!gbAlive(S))return;const stake=S.stake;S.busy=true;for(const p of S.seats){p.res='';p.won=false;p.face=null;p.st=null;}
  for(const p of gbIn(S))if(!p.me&&!p.human&&(gbGold(p)<stake||stake>p.gold0*Math.min(1,gbMindOf(p.o).max*1.6)))gbLeave(S,p,gbGold(p)<stake?'돈이 떨어져 일어섰다':'판이 너무 크다며 일어섰다');
  const P=gbIn(S);if(P.length<2){S.busy=false;S.log.push('함께할 사람이 없습니다.');return gbDraw();}if(gbGold(P[0])<stake){S.busy=false;toast('판돈이 부족합니다');return gbDraw();}
  if(S.game==='bak'){for(const p of P)p.first=gbSticks();await gbToss(S,P);if(!gbAlive(S))return;}if(typeof gbTeams==='function')gbTeams(S,P);S.brk=null;const K=GB_GAMES[S.game],O=K.opt;S.polo=null;
  const lv=S.game==='polo'&&P.some(p=>p.i!=null);const foes=K.war&&!GB_RING[S.game]&&!lv?p=>gbSides(S,P,p):()=>null;const ch=await Promise.all(P.map(p=>p.me?(K.war?lv?'go':gbMine(S,P):O?new Promise(r=>{S.ask=r;}):'go'):p.i!=null?gbAskFar(S,p,foes(p)):gbNpc(S,p)).concat([(gbDraw(),0)]));S.ask=null;if(!gbAlive(S))return;
  const Q=[];P.forEach((p,i)=>{p.ch=ch[i];if(p.ch==='out')gbLeave(S,p,'그만두고 일어섰다');else if(p.ch==='sit')p.res='쉼';else if(gbGold(p)<stake)p.res='돈이 모자람';else Q.push(p);});
  if(Q.length<2||!Q.includes(P[0])){S.busy=false;S.log.push('이번 판은 사람이 모자라 열리지 않았습니다.');gbTell(S,{op:'res'});return gbDraw();}
  if(S.teams&&![0,1].every(t=>Q.some(p=>S.teams[p.k]===t)))S.teams=null;if(S.game==='dice'||S.game==='bak'&&Q.some(p=>p.ch==='again'))await gbToss(S,S.game==='bak'?Q.filter(p=>p.ch==='again'):Q);if(!gbAlive(S))return;if(lv&&Q.some(p=>p.i!=null)){await gbPoloLive(S,Q);if(!gbAlive(S))return;}else if(lv){const m=Q.find(p=>p.me);gbTeams(S,Q);m.ch=await gbMine(S,Q);if(!gbAlive(S))return;}
  const X=GB_RING[S.game]?await gbRing(S,Q):gbPlay(S.game,Q.map(p=>({k:p.k,name:p.o.name,war:gbWar(p.o),ch:String(p.ch),first:p.first,goal:S.polo?S.polo[p.k]:null,team:S.teams?S.teams[p.k]:null})));if(!X||!gbAlive(S))return;S.round++;const W=Q.find(p=>p.k===X.win);
  const WL=X.wins?Q.filter(p=>X.wins.includes(p.k)):[W],gain=Math.floor(stake*(Q.length-WL.length)/WL.length);for(const p of Q){const w=WL.includes(p),d=w?gain:-stake;gbGold(p,d);p.net+=d;p.res=X.res[p.k];p.won=w;if(X.face)p.face=X.face[p.k];if(X.st)p.st=X.st[p.k];}
  S.log.push(`— ${S.round}판 (${GB_GAMES[S.game].n} · ${stake}금) —`,...X.lines,`🏆 ${WL.map(p=>p.o.name).join(' · ')} ${WL.length>1?'저마다 ':''}+${fmt(gain)}금`);
  const me=S.seats[0];for(const p of Q)if(!p.me&&(p.bd=p.bd||0)<4){p.bd++;p.o.ron?p.o.ron.bond=clampN((p.o.ron.bond||0)+1,0,100):addBond(me.o,p.o,1);}
  for(const p of Q){if(p.human)continue;const M=gbMindOf(p.o);if(gbGold(p)<=0)gbLeave(S,p,'빈손이 되어 일어섰다');else if(p.net<=-p.gold0*M.stop&&Math.random()<.6)gbLeave(S,p,'더 잃기 전에 일어섰다');else if(personaOf(p.o)==='sly'&&p.net>=stake*3&&Math.random()<.4)gbLeave(S,p,'딴 돈을 챙겨 슬그머니 일어섰다');}
  S.busy=false;gbTell(S,{op:'res'});gbDraw();if(typeof sfx==='function')sfx('click');}
function gbLeave(S,p,t){p.in=false;S.log.push(`${cJo(p.o.name,'은','는')} ${t}.`);if(p.i!=null)mpTo(p.i,{t:'gb',op:'end',id:S.id,text:`자리에서 일어났습니다. ${p.net>=0?'+':'−'}${fmt(Math.abs(p.net))}금`});
  if(!p.human&&p.net<-p.gold0*.5&&['ambit','sly','just'].includes(personaOf(p.o))&&S.seats[0].net>0){p.sore=true;if(p.o.ron)p.o.ron.bond=clampN((p.o.ron.bond||0)-4,0,100);else addBond(S.seats[0].o,p.o,-4);S.log.push(`${cJo(p.o.name,'은','는')} 잃은 돈이 분한 눈치다. (친밀 −4)`);}}
function gbEnd(){const S=GBS;if(!S)return;const alive=gbAlive(S);GBS=null;if(typeof plShut==='function')plShut();if(S.ask)S.ask('out');for(const p of S.seats)if(p.i!=null&&p.in)mpTo(p.i,{t:'gb',op:'end',id:S.id,text:`판이 끝났습니다. ${p.net>=0?'+':'−'}${fmt(Math.abs(p.net))}금`});for(const i of S.wait)mpTo(i,{t:'gb',op:'end',id:S.id,text:'판이 끝났습니다.'});
  if(!alive)return;const m=S.seats[0];if(S.round){const g=m.o.gbN||{n:0,v:0};m.o.gbN={n:g.n+S.round,v:g.v+m.net};const t=`🎲 노름판(${GB_GAMES[S.game].n}) ${S.round}판 — ${cJo(S.seats.slice(1).map(p=>p.o.name).join('·'),'과','와')} 어울려 ${m.net>0?`금전 ${fmt(m.net)}을 땄다`:m.net<0?`금전 ${fmt(-m.net)}을 잃었다`:'본전이었다'}.`;logMsg(t,'event');toast(t,4000);}
  closeModal();refreshAll();if(S.next)S.next();}
// 던진 것이 빙글빙글 도는 동안
async function gbToss(S,P){S.toss=new Set(P.map(p=>p.k));gbDraw();if(typeof sfx==='function'){sfx('bow');setTimeout(()=>sfx('click'),420);setTimeout(()=>sfx('hit',{vol:.4}),900);}await new Promise(r=>setTimeout(r,1150));S.toss=null;}
const gbSpin=k=>k==='dice'?`<span class="gb-spin"><i class="gb-die">${pick(GB_FACES)[0]}</i></span>`:`<span class="gb-spin sticks">${[0,1,2,3,4,5].map(i=>`<i style="--i:${i}"></i>`).join('')}</span>`;
// 대진표
const gbBrk=S=>S.brk&&S.brk.length?`<div class="gb-brk">${S.brk.map((r,i)=>`<div><small>${r.filter(m=>m.b).length===1&&r.length===1?'결승':i+1+'회전'}</small>${r.map(m=>`<span><b class="${m.w===0?'w':m.w===1?'l':''}">${esc(m.a)}</b>${m.b?`<em>대</em><b class="${m.w===1?'w':m.w===0?'l':''}">${esc(m.b)}</b>`:'<em>부전승</em>'}</span>`).join('')}</div>`).join('<i>▶</i>')}</div>`:'';
function gbChoose(v){const S=GBS;if(S&&S.ask){const f=S.ask;S.ask=null;f(v);}}

// ---------- 판 화면 ----------
const gbDie=n=>`<span class="gb-die${n<=6?' sq':''}" title="${GB_FACES[n-1][1]}">${GB_FACES[n-1][0]}</span>`;
const gbStick=a=>`<span class="gb-sticks">${a.map(x=>`<i class="${x?'up':''}"></i>`).join('')}</span>`;
function gbDraw(){const S=GBS;if(!S)return;const K=GB_GAMES[S.game],me=S.seats[0],P=gbIn(S),gold=gbGold(me),O=K.opt;
  const seat=p=>`<div class="gb-seat${p.in?'':' out'}${p.won?' won':''}">${portraitHTML(p.o,54)}<b>${esc(p.o.name)}</b><small class="muted">${p.me?'나':p.i!=null?'함께 하는 사람':PERSONA[personaOf(p.o)].n} · ${fmt(gbGold(p))}금</small><div class="gb-res">${S.toss&&S.toss.has(p.k)?gbSpin(S.game):`${p.face?gbDie(p.face):''}${p.st?gbStick(p.st)+' ':''}${esc(p.in||p.res?(p.st?(p.res||'').replace(/^[▯▮]+ /,''):p.res||''):'일어섬')||(S.teams&&S.teams[p.k]!=null?`<b style="color:${PL_TEAM[S.teams[p.k]].c}">${PL_TEAM[S.teams[p.k]].n}</b>`:'&nbsp;')}`}</div><small style="color:${p.net>=0?'#9fd68a':'#f2a99b'}">${p.net>=0?'+':'−'}${fmt(Math.abs(p.net))}</small></div>`;
  modal(`<h2>${gbIcon(S.game)} 노름판 — ${K.n}</h2><div class="gb-table">${S.seats.map(seat).join('')}</div>${gbBrk(S)}
    <div class="gb-log">${S.log.slice(-7).map(l=>`<div>${esc(l)}</div>`).join('')}</div>
    ${S.busy?(O&&!me.chosen&&S.ask?`<div class="gb-ask">${S.game==='bak'?`내 막대 ${gbStick(me.first)} <b>${gbBak(me.first)}끗</b>`:'어떻게 할까요?'}<div class="line">${O.map(([k,n])=>`<button class="primary" data-ch="${k}">${n}</button>`).join('')}</div></div>`:`<p class="muted">${S.toss?S.game==='dice'?'주령구가 구릅니다…':'막대가 돌며 떨어집니다…':K.war?'겨루는 중…':'상대가 정하기를 기다리는 중…'}</p>`)
    :`<div class="gb-ask">이번 판 판돈 <span class="gb-stakes">${GB_STAKES.map(v=>`<button class="${v===S.stake?'on':''}" data-st="${v}" ${gold<v?'disabled':''}>${v}</button>`).join('')}</span></div>
    <div class="modal-btns"><button data-end>판 마치기</button><button class="primary" data-go ${P.length<2||gold<S.stake?'disabled':''}>${S.round?'한 판 더':'시작하기'} ▶</button></div>${P.length<2?`<p class="small muted">${S.wait.length?'상대의 답을 기다리는 중입니다.':'함께할 사람이 없습니다.'}</p>`:''}`}`,box=>{
    box.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{box.querySelector('.gb-ask').innerHTML='<p class="muted">상대가 정하기를 기다리는 중…</p>';gbChoose(b.dataset.ch);});box.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{S.stake=+b.dataset.st;gbDraw();});
    const e=box.querySelector('[data-end]'),g=box.querySelector('[data-go]');if(e)e.onclick=gbEnd;if(g)g.onclick=gbRound;const l=box.querySelector('.gb-log');l.scrollTop=l.scrollHeight;});}
// 다른 창이 덮거나 닫혔으면 판을 접는다
setInterval(()=>{const S=GBS;if(!S)return;if(!gbAlive(S)){gbEnd();if(!$('modal').hidden&&document.querySelector('#modal-box .gb-table'))closeModal();return;}if($('modal').hidden&&!S.busy)gbEnd();else if($('modal').hidden)gbDraw();},700);

// ---------- 함께 하기 ----------
function gbAskFar(S,p,x){return new Promise(r=>{const sec=x&&x.live?170:x&&(x.foe||x.foes)?GB_PLAY_SEC[S.game]:GB_WAIT;const rk=S.id+'.'+S.round+'.'+Math.random().toString(36).slice(2,7);let T=null;const f=v=>{clearTimeout(T);S.far.delete(rk);r(v);};(S.far=S.far||new Map()).set(rk,{p,f});T=setTimeout(()=>f('sit'),(sec+3)*1000);gbTell(S,{op:'ask',rk,first:p.first||null,sec,...(x||{})},p);});}
if(typeof MPD_ICON!=='undefined'){MPD_ICON.gamble='🎲';
  const _at=mpAskText;mpAskText=function(d){if(d.k!=='gamble')return _at.apply(this,arguments);const K=GB_GAMES[d.a.game]||GB_GAMES.dice,me=meOf(),o=mpMeOff(d.from),st=Math.max(0,+d.a.stake||0);return {n:'노름판',t:'노름판에 불렀습니다',h:`<b>${K.n}</b> · 한 판에 <b>${fmt(st)}금</b><br><small class="muted">${K.d} 판마다 낄지 고를 수 있고, 언제든 일어설 수 있습니다.</small>`,no:!me||!o||me.location!==o.location?'같은 고을이 아닙니다':gbGold({human:true,o:me})<st?'금전이 모자랍니다':''};};
  const _pd=mpPopDraw;mpPopDraw=function(){const r=_pd.apply(this,arguments),V=MPD.view,e=$('mp-pop');if(V&&V.type==='ask'&&V.d.k==='gamble'&&e){const a=e.querySelector('[data-v="0"]'),b=e.querySelector('[data-v="1"]');if(a)a.textContent='어울리지 않기';if(b&&!b.disabled)b.textContent='어울리기';}return r;};
  const _gd=mpGotDeal;mpGotDeal=function(m,from){if(m.t!=='gb')return _gd.apply(this,arguments);if(!G)return;
    if(m.op==='ch'){const S=GBS,q=S&&S.far&&S.far.get(m.rk);if(q&&q.p.i===from){const ok=['sit','out','go','auto',...((GB_GAMES[S.game].opt||[]).map(x=>x[0]))];q.f(ok.includes(m.v)||typeof m.v==='string'&&gbPlayOK(S.game,m.v)?m.v:'sit');}return;}
    if(m.op==='leave'){const S=GBS,p=S&&S.id===m.id&&S.seats.find(x=>x.i===from&&x.in);if(p){for(const q of [...(S.far||new Map()).values()])if(q.p===p)return q.f('out');gbLeave(S,p,'그만두고 일어섰다');if(!S.busy)gbDraw();}return;}
    if(m.op==='end'){if(GBF&&GBF.id===m.id&&GBF.from===from){GBF.end=String(m.text||'');GBF.ask=null;gbFarDraw();}return;}
    if(m.op==='live'){if(GBF&&GBF.id===m.id&&GBF.from===from)gbLiveFar(m,from).catch(e=>console.error(e));return;}if(!m.tb)return;GBF={id:m.id,from,you:m.you,tb:m.tb,turn:G.turn,ask:m.op==='ask'?{rk:m.rk,first:Array.isArray(m.first)?m.first:null,foe:m.foe||null,live:m.live&&typeof m.live==='object'?m.live:null,foes:Array.isArray(m.foes)?m.foes:null,mates:Array.isArray(m.mates)?m.mates:null,side:m.side?1:0,till:Date.now()+clampN(+m.sec||GB_WAIT,5,170)*1000}:null};gbFarDraw();if(m.op==='ask'&&typeof sfx==='function')sfx('click');if(GBF.ask&&GBF.ask.live)gbFarPlay().catch(e=>console.error(e));};
  setInterval(()=>{const F=GBF;if(!F)return;if(!mpAct()||G.turn!==F.turn){GBF=null;mpOff('gb-pop');return;}if(F.ask){const s=Math.ceil((F.ask.till-Date.now())/1000),e=document.querySelector('#gb-pop .gb-sec');if(s<=0){if(F.ask.play)plShut();else gbFarSend(F.ask.foe?'auto':'sit');}else if(e)e.textContent=s;}},500);}
function gbFarSend(v){const F=GBF;if(!F||!F.ask)return;mpTo(F.from,{t:'gb',op:'ch',id:F.id,rk:F.ask.rk,v});F.ask=null;gbFarDraw();}
function gbFarDraw(){const F=GBF;if(!F)return mpOff('gb-pop');const T=F.tb,K=GB_GAMES[T.game]||GB_GAMES.dice,e=mpEl('gb-pop'),play=!!(F.ask&&(F.ask.foe||F.ask.foes)),O=K.opt||[['go',play?({bow:'🏹 활 쏘러 나가기',polo:'🏇 말에 오르기',ssireum:'🤼 맞붙기',duel:'⚔ 목검 들기'})[T.game]:K.war?'참가하기':'던지기']];
  e.innerHTML=`<h3>${K.ic} 노름판 — ${K.n} <small class="muted">한 판 ${fmt(+T.stake||0)}금</small></h3><div class="gb-mini">${(T.seats||[]).map(s=>`<div class="${s.w?'won':''}${s.in?'':' out'}"><b>${esc(s.n)}${s.k===F.you?' (나)':''}</b><span>${esc(s.r)}</span><em style="color:${s.net>=0?'#9fd68a':'#f2a99b'}">${s.net>=0?'+':'−'}${fmt(Math.abs(+s.net||0))}</em></div>`).join('')}</div><div class="gb-log">${(T.log||[]).map(l=>`<div>${esc(l)}</div>`).join('')}</div>
   ${F.end!=null?`<p>${esc(F.end)}</p><div class="modal-btns"><button class="primary" data-x>닫기</button></div>`:F.ask?`<div class="gb-ask">${F.ask.first?`내 막대 ${gbStick(F.ask.first)} <b>${gbBak(F.ask.first)}끗</b>`:F.ask.foe?`상대는 <b>${esc(String(F.ask.foe.name||''))}</b> (무력 ${+F.ask.foe.war||0})`:`이번 판에 ${fmt(+T.stake||0)}금을 겁니다`} <small class="muted">(<span class="gb-sec">${Math.max(0,Math.ceil((F.ask.till-Date.now())/1000))}</span>초)</small><div class="line">${O.map(([k,n])=>`<button class="primary" data-ch="${k}">${n}</button>`).join('')}${F.ask.foe?'':'<button data-ch="sit">이번 판 쉬기</button><button data-ch="out">일어서기</button>'}</div></div>`:'<p class="muted">다음 판을 기다리는 중… <button class="tiny" data-l>일어서기</button></p>'}`;
  e.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>play&&b.dataset.ch==='go'?gbFarPlay():gbFarSend(b.dataset.ch));const x=e.querySelector('[data-x]'),l=e.querySelector('[data-l]');if(x)x.onclick=()=>{GBF=null;mpOff('gb-pop');refreshAll();};if(l)l.onclick=()=>mpTo(F.from,{t:'gb',op:'leave',id:F.id});const g=e.querySelector('.gb-log');g.scrollTop=g.scrollHeight;}

// ---------- 인물이 먼저 부를 때 (혼자 할 때, 달마다 가끔) ----------
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);try{if(!MP.on&&seatPass()&&!isWander()){const me=meOf();if(selfAct(me)&&Math.random()<.07&&!(G.pending||[]).some(e=>e.gb)){const L=gbCands(R(me.location)).filter(x=>!x.o.ron&&x.far<0&&['bold','sly','ambit','warm'].includes(personaOf(x.o))&&gbCoinOf(x.o)>=50);if(L.length){const o=pick(L).o;(G.pending=G.pending||[]).push({kind:'match',gb:o.id,game:pick(Object.keys(GB_GAMES)),st:pick([10,30,30,50])});}}}}catch(e){console.error(e);}return r;};
 const _md=matchDialog;matchDialog=function(ev,next){if(!ev||!ev.gb)return _md.apply(this,arguments);const o=OFF(ev.gb),me=meOf(),K=GB_GAMES[ev.game];if(!o||!K||!selfAct(me)||o.status!=='active'||o.location!==me.location||o.travel||o.marching||gbCoinOf(o)<ev.st||gbGold({human:true,o:me})<ev.st)return next&&next();
  ask(`${K.ic} ${esc(cJo(o.name,'이','가'))} 노름판에 부릅니다`,`<div class="nd-head">${portraitHTML(o,64)}<div><b>${esc(o.name)}</b> ${personaTag(o)}<br><small class="muted">친밀 ${Math.round(bondOf(me,o))} · 무력 ${gbWar(o)}</small></div></div><p>"${K.n} 한 판 어떻습니까? 한 판에 ${ev.st}금이면 됩니다."</p><p class="small muted">${K.d}</p>`,[{label:'어울리지 않기',value:0},{label:'어울리기',value:1,cls:'primary'}]).then(v=>{if(!v){addBond(me,o,-1);return next&&next();}
    const S=gbNew(ev.game,ev.st);S.next=next;o.gbT=G.turn;gbSeat(S,o,{});S.log.push(`${cJo(o.name,'과','와')} 마주 앉았다.`);for(const x of gbCands(R(me.location)).filter(x=>!x.o.ron&&x.o!==o&&x.far<0).slice(0,6))if(gbIn(S).length<4&&Math.random()<gbOdds(x.o,S.game,S.stake)*.4){x.o.gbT=G.turn;gbSeat(S,x.o,{});S.log.push(`${cJo(x.o.name,'이','가')} 구경하다 끼어들었다.`);}gbDraw();});};}
