/* ============================================================================
   무당의 점괘 (국무당 · 신당): 행동력 3 · 복채 금전 20. 한 번 보면 넉 달 동안 다시 볼 수 없다
   - o.omT 마지막으로 점을 본 달 · o.oms=[{n:점괘 번호,u:이 달부터 풀림}] · o.omS 뽑아 본 번호 · G.omP 점괘를 지닌 사람들 · G.omK 이 판의 씨앗
   - 같은 달에 다시 불러와도 같은 점괘가 나온다 (omRoll)
   - 미치는 곳: 왕·무리 우두머리 = 나라(무리) 전체 / 태수 = 맡은 고을과 내가 나선 싸움 / 그 밖 = 내 몸, 머무는 고을, 내가 나선 싸움
   - omMe(사람) · omR(고을) · omN(나라) · omB(전장의 편) 이 그 순간의 덤을 돌려준다. 지닌 사람이 없으면 0
   ============================================================================ */
const OM={gap:4,ap:3,gold:20};
let OM_FIRE=0,OM_SAFE=null;
const omLive=o=>o&&o.oms&&o.status!=='dead'?o.oms.filter(x=>x.u>G.turn):[];
const omSum=(L,k)=>{let s=0;for(const x of L){const v=OMENS[x.n].m;if(v&&v[k])s+=v[k];}return s;};
const omMe=(o,k)=>o&&o.oms&&o.oms.length?omSum(omLive(o),k):0;
const omFolks=()=>G&&G.omP&&G.omP.length?G.omP.map(OFF).filter(o=>o&&o.oms&&o.oms.length&&o.status==='active'):[];
const omBoss=o=>!!(o&&(o.king||G.nations[o.nation]&&G.nations[o.nation].ruler===o.id));
const omIn=(o,r)=>o.nation===r.owner&&(omBoss(o)||r.governor===o.id||o.location===r.id);
const omR=(r,k)=>{if(!G||!G.omP||!G.omP.length||!r)return 0;let s=0;for(const o of omFolks())if(omIn(o,r))s+=omMe(o,k);return s;};
const omN=(n,k)=>{if(!G||!G.omP||!G.omP.length)return 0;let s=0;for(const o of omFolks())if(o.nation===n&&omBoss(o))s+=omMe(o,k);return s;};
const omStat=(o,k)=>omMe(o,k)+omMe(o,'all');
const omTowns=o=>{const n=o.nation,N=G.nations[n];if(!N||N.wander)return [];return regionsOf(n).filter(r=>omIn(o,r));};
const omCrew=o=>officersOf(o.nation).filter(x=>x.status==='active'&&(omBoss(o)||x===o||x.location===o.location||R(x.location)&&R(x.location).owner===o.nation&&R(x.location).governor===o.id));
const omSay=(o,s,k)=>gdSay([o],`🔮 ${s}`,k||'event');
const omName=n=>`「${OMENS[n].t}」`;
// 한 군대에 실린 점괘
const omWho=(n,offs,rid)=>omFolks().filter(o=>o.nation===n&&(omBoss(o)||(offs||[]).some(x=>(x.id==null?x:x.id)===o.id)||rid&&o.location===rid));
const omSide=(spec,i)=>{const d=i?spec.def:spec.att,m={},t=spec.region;if(!G||!G.omP||!G.omP.length||!d||spec.hunt||spec.duelMode||spec.stalk)return m;const W=omWho(d.nation,d.officers,i?t.id:null);m.who=W.map(o=>o.id);
  for(const o of W)for(const x of omLive(o)){const v=OMENS[x.n].m;if(v)for(const k in v)m[k]=(m[k]||0)+v[k];if(OMENS[x.n].b)(m.list=m.list||[]).push(x.n);}
  if(!W.length)return m;const wet=TERRAIN_INFO[t.terrain].key==='river'||spec.sea,men=x=>troopsSum(x.troops)+(x.allies||[]).reduce((a,b)=>a+troopsSum(b.troops),0),foe=i?spec.att:spec.def;
  m.atk=(m.atk||0)+(wet?m.sea||0:0)+(men(d)<men(foe)?m.few||0:0);m.def=(m.def||0)+(wet&&m.sea>0?.15:0)+(i?m.dfn||0:0)+(i&&(isNorth(t)||/변방/.test(t.terrain))?m.north||0:0);return m;};
const omB=(i,k)=>B&&B.om&&B.om[i]&&B.om[i][k]||0;
const omEat=m=>{let s=0;for(const o of omWho(m.nation,m.officers))s+=omMe(o,'eat');return Math.max(.2,1+s);};
const omThreat=t=>omR(t,'calm');
const omExec=o=>Math.max(.05,1+omMe(o,'exec')+(omBoss(o)?0:omN(o.nation,'exec')));
const omHire=(o,by)=>omN(by,'hire')-(omN(o.nation,'firm')+omMe(o,'firm')>0?2:0);
const omWar=(n,b)=>G.nations[n]&&G.nations[n].alive&&n!=='중립'&&!G.nations[n].raider&&n!==b;
const omNear=n=>NATION_IDS.filter(x=>omWar(x,n)&&regionsOf(x).some(r=>neighborsOf(r.id).some(id=>R(id).owner===n)));
const omRel=(n,v)=>{const L=omNear(n);for(const x of L)G.nations[x].relations[n]=clampN((G.nations[x].relations[n]||0)+v,-100,100);return L.length;};
const omLoy=(L,v)=>{for(const r of L)r.loyalty=clampN(r.loyalty+v,0,100);};
const omHeart=(o,v)=>{let k=0;for(const x of omCrew(o))if(!x.king&&x!==o&&!isMeAny(x.id)){x.loyalty=clampN((x.loyalty||60)+v,0,100);k++;}return k;};
const omShave=(r,f)=>{const a=troopsSum(r.troops);shave(r.troops,a*f);return a-troopsSum(r.troops);};
const omPayIn=(o,r,g,f)=>{if(r&&r.owner===o.nation){r.gold=Math.max(0,(r.gold||0)+(g||0));r.food=Math.max(0,(r.food||0)+(f||0));}else{const N=G.nations[o.nation];if(g)N.gold=Math.max(0,N.gold+g);if(f)N.food=Math.max(0,N.food+f);}};
const omNames=L=>L.slice(0,4).map(r=>r.displayName).join('·')+(L.length>4?` 외 ${L.length-4}곳`:'');

/* ---------- 점괘 100 ----------
   t 제목 · s 이름 · g 길(1)/흉(0) · d 이어지는 달(0 = 그 자리에서) · x 풀이 · m 덤 · b 싸움에 쓰임 · need 'town' 고을이 있어야 나옴 · ok(c) · now(c) 뽑은 자리에서 · mo(c) 달마다 · w 나올 무게(보통 10) */
const OMENS={
1:{t:'백발의 노파',s:'수명 연장',g:1,d:0,x:'타고난 수명이 3~5년 늘고 몸이 가뿐해진다.',now:c=>{const v=rint(3,5);c.o.lifeAdj=(c.o.lifeAdj||0)+v;c.o.health=Math.min(100,(c.o.health||80)+8);return `수명 +${v}년 · 체력 +8`;}},
2:{t:'꺼져가는 등불',s:'수명 단축',g:0,d:0,x:'타고난 수명이 3~5년 줄고 기력이 쇠한다.',now:c=>{const v=rint(3,5);c.o.lifeAdj=(c.o.lifeAdj||0)-v;c.o.health=Math.max(15,(c.o.health||80)-12);return `수명 −${v}년 · 체력 −12`;}},
3:{t:'사면의 깃털',s:'처형 면제',g:1,d:12,x:'사로잡혀도 참수를 당할 일이 거의 없다 (−90%).',m:{exec:-.9}},
4:{t:'붉은 도끼날',s:'단두대 징조',g:0,d:6,x:'사로잡히면 참수당할 위험이 세 배가 되고, 싸움에서 지면 붙잡히기 쉽다.',m:{exec:2,capt:.25}},
5:{t:'승리의 여신',s:'사기 고양',g:1,d:4,b:1,x:'군대의 사기 +15, 공격력 +10%.',m:{mor:15,atk:.1}},
6:{t:'패배의 그림자',s:'사기 붕괴',g:0,d:4,b:1,x:'군대의 사기 −15, 공격력 −10%.',m:{mor:-15,atk:-.1}},
7:{t:'그림자 방패',s:'천명 수호',g:1,d:8,x:'나를 노리는 자객이 열에 아홉은 실패한다.',m:{assn:-.85}},
8:{t:'어둠 속 시선',s:'표적의 밤',g:0,d:4,x:'나를 노리는 자객의 성공률이 두 배가 되고, 달마다 자객이 찾아올 수 있다.',m:{assn:1},mo:c=>{if(Math.random()>.18)return '';const L=G.officers.filter(o=>o.status==='active'&&o.nation!==c.n&&!o.king&&omWar(o.nation,c.n)&&!isMeAny(o.id)&&ST(o,'war')>=55);const a=L.sort((x,y)=>feudOf(y,c.o)-feudOf(x,c.o))[rint(0,Math.min(5,L.length-1))];if(!a||c.o.travel||c.o.marching)return '';inSeatOfMe(c.o.id,()=>{G.pending=G.pending||[];if(!G.pending.some(e=>e.assassin))G.pending.push({kind:'match',assassin:true,a:a.id,mode:'hire'});});return '어둠 속에서 누군가가 나를 지켜보고 있다.';}},
9:{t:'청룡의 숨결',s:'무병장수',g:1,d:12,x:'병이 말끔히 낫고 그동안 병에 걸리지 않는다. 체력이 가득 찬다.',m:{well:1},now:c=>{const s=c.o.sick>0;c.o.sick=0;c.o.sickSev=false;c.o.health=100;return `체력이 가득 참${s?' · 앓던 병이 나음':''}`;}},
10:{t:'검은 안개',s:'역병의 씨앗',g:0,d:4,x:'달마다 병에 걸리기 쉽고, 주둔군이 2%씩 줄어든다.',mo:c=>{let k=0;for(const r of c.L)k+=omShave(r,.02);let s='';if(!(c.o.sick>0)&&!omMe(c.o,'well')&&Math.random()<.3){c.o.sick=rint(2,4);c.o.sickSev=Math.random()<.3;s=` ${cJo(c.o.name,'이','가')} 병석에 누웠다.`;}return k||s?`검은 안개가 가시지 않는다.${k?` 병사 ${fmt(k)}명이 쓰러졌다.`:''}${s}`:'';}},
11:{t:'하늘의 금화',s:'금성대박',g:1,d:4,need:'town',x:'다스리는 고을의 세금이 1.5배로 걷힌다.',m:{tax:.5}},
12:{t:'텅 빈 창고',s:'국고파탄',g:0,d:4,need:'town',x:'세금이 3할 덜 걷히고 병사 급료가 1.5배로 든다.',m:{tax:-.3,pay:.5}},
13:{t:'황금 이삭',s:'풍년의 기적',g:1,d:4,need:'town',x:'곳간이 2할 불어나고 수확이 1.4배가 된다.',m:{farm:.4},now:c=>{let k=0;for(const r of c.L){const v=Math.round((r.food||0)*.2);r.food=(r.food||0)+v;k+=v;}return `식량 +${fmt(k)}`;}},
14:{t:'메마른 대지',s:'대기근',g:0,d:4,need:'town',x:'수확이 4할 줄고, 굶주린 백성이 떠나며 민심이 크게 떨어진다.',m:{farm:-.4},now:c=>{let p=0;for(const r of c.L){const v=Math.round(r.pop*.03);r.pop-=v;p+=v;r.food=Math.round((r.food||0)*.8);}omLoy(c.L,-12);return `인구 −${fmt(p)} · 식량 2할 잃음 · 민심 −12`;}},
15:{t:'창끝의 영광',s:'일기토 신화',g:1,d:4,b:1,x:'일기토에서 무력이 20 높은 것처럼 싸운다.',m:{duel:20}},
16:{t:'부러진 창대',s:'검무 파열',g:0,d:4,b:1,x:'일기토에서 무력이 20 낮은 것처럼 싸우고, 지면 크게 다친다.',m:{duel:-20}},
17:{t:'산골의 기습',s:'기습 천운',g:1,d:4,b:1,x:'싸움을 열자마자 적의 사기 −12, 우리 군은 기세를 탄다. 약탈하러 가면 들킬 확률이 반으로 준다.',m:{ambush:1}},
18:{t:'무너진 진형',s:'역습의 함정',g:0,d:4,b:1,x:'싸움을 열면 가장 큰 부대가 매복에 걸려 혼란에 빠진다. 약탈하러 가면 들키기 쉽다.',m:{trap:1}},
19:{t:'반석의 성채',s:'철벽 진형',g:1,d:4,b:1,x:'지키는 싸움에서 입는 피해 −30%.',m:{dfn:.3}},
20:{t:'갈라진 성문',s:'성문 붕괴',g:0,d:4,b:1,x:'성을 지킬 때 성문이 절반 이하로, 성벽이 3할 약해진다. 지키는 싸움에서 피해 +10%.',m:{gate:1,dfn:-.1}},
21:{t:'질풍의 군마',s:'광풍 돌파',g:1,d:4,b:1,x:'기병의 돌격 피해 +40%, 걸음 +10%.',m:{cav:1}},
22:{t:'꺾인 편자',s:'말발굽 골절',g:0,d:4,b:1,x:'기병의 걸음 −25%, 기병 부대의 사기 −12.',m:{cav:-1}},
23:{t:'투항의 깃발',s:'등용의 바람',g:1,d:4,b:1,x:'포로가 등용에 잘 응하고(+30%p), 싸움에서 이기면 적장이 넘어오기도 한다.',m:{hire:.3,yield:1}},
24:{t:'등 뒤의 비수',s:'배신의 칼날',g:0,d:4,need:'crew',x:'휘하 인물의 충성이 달마다 3씩 떨어지고, 다른 나라와 내통하는 이가 생길 수 있다.',mo:c=>{omHeart(c.o,-3);if(Math.random()>.2)return '';const L=omCrew(c.o).filter(x=>!x.king&&x!==c.o&&!isMeAny(x.id)&&!x.traitorTo&&x.loyalty<65).sort((a,b)=>a.loyalty-b.loyalty),F=omNear(c.n);if(!L.length||!F.length)return '';L[0].traitorTo=pick(F);return '누군가 밤마다 낯선 이를 만난다는 소문이 돈다. 등 뒤가 서늘하다.';}},
25:{t:'적토의 발걸음',s:'명마 헌상',g:1,d:4,b:1,x:'좋은 말을 얻는다. 군대가 한 달 일찍 닿고, 싸움에서 져도 말을 달려 빠져나온다.',m:{swift:1,flee:1},now:c=>{const id=Math.random()<.35?'horse':'gwahama';if(itemsOf(c.o).length<ITEM_HOLD){itemsOf(c.o).push(id);return `${ITEMS[id].name}를 얻어 몸에 지님`;}treasury(c.n).push(id);return `${ITEMS[id].name}를 얻음 (소지품이 가득 차 보물고로)`;}},
26:{t:'미끄러진 안장',s:'낙마 참사',g:0,d:4,b:1,x:'싸움 도중 말을 탄 장수가 굴러떨어져 크게 다칠 수 있다.',m:{fall:1}},
27:{t:'북소리 울림',s:'신병 모집',g:1,d:4,need:'town',x:'징병할 때 행동력 1을 돌려받고, 민심이 떨어지지 않으며, 훈련도 +4.',m:{levy:1}},
28:{t:'성난 함성',s:'징병 폭동',g:0,d:4,need:'town',x:'징병하면 열에 넷은 폭동이 일어나 새 병사의 3할이 달아나고 민심 −8, 치안 −8.',m:{levy:-1}},
29:{t:'옥음의 자비',s:'사면령',g:1,d:0,need:'realm',x:'다른 나라에 갇힌 우리 사람이 풀려나고, 어질다는 소문에 민심과 이웃의 마음이 좋아진다.',now:c=>{const L=G.officers.filter(o=>o.status==='captive'&&o.nation===c.n&&o.captor!==c.n&&!isMeAny(o.id)).slice(0,2);for(const o of L){captiveAct(o,'free',o.captor);}omLoy(c.L,4);omRel(c.n,5);return `${L.length?`${L.map(o=>o.name).join('·')} 풀려남 · `:''}민심 +4 · 이웃 나라와 사이 +5`;}},
30:{t:'가문의 족쇄',s:'연좌제 공포',g:0,d:4,need:'crew',x:'달마다 일족이나 부하 가운데 누군가가 남의 죄에 얽혀 공적 −8, 충성 −10.',mo:c=>{if(Math.random()>.55)return '';const K=new Set(kinOf(c.o).map(x=>x.id)),L=omCrew(c.o).filter(x=>!x.king&&x!==c.o&&!isMeAny(x.id));const k=L.filter(x=>K.has(x.id)),x=pick(k.length?k:L);if(!x)return '';x.merit=Math.max(0,(x.merit||0)-8);x.loyalty=Math.max(0,x.loyalty-10);return `${cJo(x.name,'이','가')} 남의 죄에 얽혀 곤욕을 치렀다 (공적 −8 · 충성 −10).`;}},
31:{t:'구름 위의 눈',s:'천리안',g:1,d:4,x:'모든 고을과 군대의 움직임이 훤히 보인다.',m:{eye:1}},
32:{t:'짙은 장막',s:'안개 장막',g:0,d:4,b:1,x:'싸우는 동안 우리 부대가 번갈아 혼란에 빠지고 화살이 잘 맞지 않는다.',m:{fog:1,arrow:-.2}},
33:{t:'열린 보급로',s:'보급선 황금길',g:1,d:4,b:1,x:'행군과 싸움에서 군량이 절반만 든다.',m:{eat:-.5}},
34:{t:'불타는 수레',s:'군량 약탈',g:0,d:4,b:1,x:'군량이 1.6배로 들고, 행군 중인 군대는 달마다 군량 2할과 병사 5%를 잃는다.',m:{eat:.6},mo:c=>{const L=G.marches.filter(m=>m.nation===c.n&&(omBoss(c.o)||m.officers.includes(c.o.id)));let k=0;for(const m of L){const a=troopsSum(m.troops);shave(m.troops,a*.05);k+=a-troopsSum(m.troops);m.food=Math.round((m.food||0)*.8);}return L.length?`군량 수레가 불탔다. 병사 ${fmt(k)}명이 흩어졌다.`:'';}},
35:{t:'돌과 회칠',s:'성벽 수리',g:1,d:0,need:'town',x:'상한 성벽과 성문이 모두 고쳐지고 성벽이 더 높아진다.',now:c=>{for(const r of c.L){r.fortHp=null;r.wall=Math.min(r.maxWall||100,r.wall+8);r.damage=Math.max(0,r.damage-.1);}return `${omNames(c.L)}: 성벽 내구 100% · 성벽 +8 · 전쟁 피해 −10%`;}},
36:{t:'흔들리는 대지',s:'지진 붕괴',g:0,d:0,need:'town',x:'땅이 흔들려 고을 한 곳의 성벽과 집이 무너진다.',now:c=>{const r=c.r&&c.L.includes(c.r)&&Math.random()<.5?c.r:pick(c.L);calamity(r,'quake');return `${r.displayName}에 지진 — 성벽과 시설이 크게 부서짐`;}},
37:{t:'남풍의 가호',s:'화공 순풍',g:1,d:4,b:1,x:'불과 화살로 주는 피해가 두 배.',m:{fire:1,arrow:1}},
38:{t:'되돌아온 불길',s:'역풍 자폭',g:0,d:4,b:1,x:'화계를 쓰면 열에 여섯은 불길이 우리 진영으로 되돌아온다.',m:{backfire:.6}},
39:{t:'강물의 응답',s:'수공 대박',g:1,d:4,b:1,x:'강과 바다를 끼고 싸우면 공격력 +35%.',m:{sea:.35}},
40:{t:'넘치는 탁류',s:'홍수 고립',g:0,d:2,x:'강가 고을과 바닷길로는 군대를 낼 수 없고, 행군 중이던 군대는 한 달 늦어진다.',m:{flood:1},now:c=>{const L=G.marches.filter(m=>m.nation===c.n&&(omBoss(c.o)||m.officers.includes(c.o.id)));for(const m of L)m.delay=(m.delay||0)+1;return L.length?`행군 중인 군대 ${L.length}갈래가 물에 막혀 한 달 늦어짐`:'';}},
41:{t:'푸른 검기',s:'명검 각성',g:1,d:4,b:1,x:'무력 +10, 내가 벤 칼이 다섯에 한 번 1.8배로 깊이 박힌다.',m:{war:10,crit:.2}},
42:{t:'녹슨 칼날',s:'검신 절단',g:0,d:4,b:1,x:'무기가 상해 무력 −10.',m:{war:-10}},
43:{t:'사신의 언변',s:'천하명성',g:1,d:4,x:'외교와 교역이 잘 풀린다 (맹약 성사 +25%p). 명성 +5.',m:{dip:.25},now:c=>{addFame(c.o,5,'신당의 점괘가 널리 퍼짐');return '명성 +5';}},
44:{t:'고립된 성곽',s:'사면초가',g:0,d:4,need:'realm',x:'이웃 나라들의 마음이 돌아서고(−12) 우리를 치려 든다.',m:{calm:-.3},now:c=>{const k=omRel(c.n,-12);return k?`이웃 나라 ${k}곳과 사이 −12`:'';}},
45:{t:'학자의 등불',s:'현자 강림',g:1,d:4,b:1,x:'지력 +10, 계략 성공률 +15%p, 싸움터의 계략을 더 자주 쓴다.',m:{int:10,plot:.15,wit:1}},
46:{t:'뒤틀린 계책',s:'책략 역화',g:0,d:4,b:1,x:'계략 성공률 −15%p. 싸움터에서 쓴 계략의 절반은 우리 부대에 돌아온다.',m:{plot:-.15,plotBad:.2,back:.5}},
47:{t:'천자의 광채',s:'옥새의 빛',g:1,d:4,need:'crew',x:'매력 +12. 휘하 인물의 충성 +8.',m:{cha:12},now:c=>{const k=omHeart(c.o,8);return k?`인물 ${k}명의 충성 +8`:'';}},
48:{t:'거짓 왕관',s:'참칭의 저주',g:0,d:4,need:'town',x:'매력 −10. 휘하의 충성 −6, 민심 −6. 달마다 반군이 일어날 수 있다.',m:{cha:-10},now:c=>{omHeart(c.o,-6);omLoy(c.L,-6);return '충성 −6 · 민심 −6';},mo:c=>Math.random()<.35?omRiot(c,'거짓 왕을 몰아내자는 무리가 들고일어났다'):''},
49:{t:'함께 든 방패',s:'전우애',g:1,d:4,b:1,x:'원군을 청하면 잘 들어주고(+25%p), 싸움에서 입는 피해 −10%.',m:{ally:.25,def:.1,mor:4}},
50:{t:'무너진 규율',s:'군기 문란',g:0,d:4,b:1,x:'병사들이 백성을 괴롭혀 달마다 민심 −3, 치안 −4. 싸울 때 사기 −8.',m:{mor:-8},mo:c=>{omLoy(c.L,-3);for(const r of c.L)r.order=Math.max(0,r.order-4);return c.L.length?'군기가 풀린 병사들이 백성을 괴롭힌다 (민심 −3 · 치안 −4).':'';}},
51:{t:'재가 된 불사조',s:'불사조 귀환',g:1,d:6,b:1,x:'싸움에서 져도 군사의 6할 이상이 살아 돌아오고, 장수가 죽거나 붙잡히지 않는다.',m:{phoenix:1}},
52:{t:'늪에 빠진 군기',s:'전멸의 늪',g:0,d:4,b:1,x:'싸움에서 지면 남은 군사의 6할이 흩어지고 장수도 붙잡히기 쉽다.',m:{doom:1,capt:.25}},
53:{t:'사막의 환영',s:'신기루 교란',g:1,d:4,b:1,x:'적의 화살과 쇠뇌가 빗나가 피해 −40%.',m:{veil:.4}},
54:{t:'떨어지는 불별',s:'유성 낙하',g:0,d:0,need:'town',x:'불붙은 별이 고을 한 곳에 떨어진다.',now:c=>{const r=pick(c.L),k=omShave(r,.12);r.damage=Math.min(.9,r.damage+.15);r.wall=Math.max(0,r.wall-6);r.pop=Math.round(r.pop*.98);if(typeof scarAdd==='function')scarAdd(r,'riot',.6);return `${r.displayName}에 별똥이 떨어져 병사 ${fmt(k)}명을 잃고 성벽 −6, 고을 피해 +15%`;}},
55:{t:'해신의 노래',s:'용왕의 축복',g:1,d:4,b:1,x:'강과 바다를 끼고 싸우면 공격력 +50%, 입는 피해 −15%.',m:{sea:.5}},
56:{t:'부서진 뱃머리',s:'풍랑 침몰',g:0,d:0,ok:c=>c.L.some(r=>SHIP_KEYS.some(k=>gearOf(r)[k]>0)),x:'풍랑이 일어 배의 4할이 가라앉는다.',now:c=>{let k=0;for(const r of c.L){const g=gearOf(r);for(const s of SHIP_KEYS){const n=Math.ceil((g[s]||0)*.4);if(n){g[s]-=n;k+=n;}}}for(const v of G.convoys||[])if(v.nation===c.n&&v.cargo){v.cargo.gold=Math.round((v.cargo.gold||0)*.7);v.cargo.food=Math.round((v.cargo.food||0)*.7);}return `배 ${k}척을 잃음`;}},
57:{t:'마지막 횃불',s:'황혼의 결의',g:1,d:4,b:1,x:'적보다 수가 적으면 공격력 +40%.',m:{few:.4}},
58:{t:'흩어지는 대열',s:'공포 전염',g:0,d:4,b:1,x:'한 부대가 무너지면 곁의 부대도 함께 무너지기 쉽다.',m:{panic:1}},
59:{t:'종소리의 축제',s:'대사면 축제',g:1,d:0,need:'town',x:'종소리와 함께 잔치가 벌어져 민심과 치안이 크게 오른다.',now:c=>{omLoy(c.L,10);for(const r of c.L){r.order=Math.min(100,r.order+15);r.festUntil=Math.max(r.festUntil||0,G.turn+3);}return '민심 +10 · 치안 +15';}},
60:{t:'밀고자의 편지',s:'역모 발각',g:1,d:4,need:'crew',x:'딴마음을 품은 자가 드러나고, 그동안 휘하가 돌아서지 않는다. 포상 금전 300.',m:{firm:1},now:c=>{const L=omCrew(c.o).filter(x=>x.traitorTo);for(const x of L){x.traitorTo=null;x.loyalty=Math.max(45,x.loyalty);x.merit=Math.max(0,(x.merit||0)-10);}omPayIn(c.o,c.r,300);addMerit(c.o,6);return `${L.length?`${L.map(x=>x.name).join('·')}의 내통을 끊음 · `:''}금전 +300 · 공적 +6`;}},
61:{t:'어둠 속 맹세',s:'진짜 역모',g:0,d:0,need:'town',x:'큰 고을에서 반란이 터진다.',now:c=>omRiot(c,'밤을 틈타 반란이 터졌다',capOf(c.n)&&omIn(c.o,capOf(c.n))?capOf(c.n):null)},
62:{t:'기린의 자취',s:'신수 목격',g:1,d:4,b:1,x:'상서로운 짐승을 보았다는 소문에 사기 +8. 명성 +8.',m:{mor:8},now:c=>{addFame(c.o,8,'기린의 자취를 봄');omLoy(c.L,3);return '명성 +8'+(c.L.length?' · 민심 +3':'');}},
63:{t:'밤의 까마귀',s:'괴조 울음',g:0,d:4,b:1,x:'밤마다 새가 울어 잠을 못 이룬다. 달마다 내 행동력 −1, 밤 싸움에서 사기 −15.',m:{crow:1}},
64:{t:'푸른 불꽃',s:'무기 제련 대성공',g:1,d:4,b:1,x:'공격력 +8%. 왕이면 날 벼리기가 한 단계 오르고, 아니면 좋은 무기를 얻는다.',m:{atk:.08},now:c=>{const t=techOf(c.n);if(c.o.king&&!techDone(c.n,'t_blade')){t.lv.t_blade=(t.lv.t_blade||0)+1;return `「날 벼리기」 ${t.lv.t_blade}단계`;}const id=pick(['ringsword','spear','bow']);if(itemsOf(c.o).length<ITEM_HOLD)itemsOf(c.o).push(id);else treasury(c.n).push(id);return `${cJo(ITEMS[id].name,'을','를')} 얻음`;}},
65:{t:'잿더미 대장간',s:'대장간 화재',g:0,d:0,need:'town',x:'대장간과 병기고에 불이 나 병기와 금전을 잃는다.',now:c=>{let k=0,m=0;for(const r of c.L.slice().sort(()=>Math.random()-.5).slice(0,3)){const g=gearOf(r);for(const s in g){const n=Math.floor((g[s]||0)*.5+Math.random()*.5);g[s]-=n;k+=n;}const v=Math.round((r.gold||0)*.12);r.gold-=v;m+=v;r.train=Math.max(0,r.train-4);}return `${k?`병기 ${k}대와 `:''}금전 ${fmt(m)}이 불탐 · 훈련도 −4`;}},
66:{t:'꺾이지 않는 의',s:'관우급 의리',g:1,d:12,need:'crew',x:'휘하 인물은 붙잡혀도 적에게 넘어가지 않고, 충성이 60 아래로 떨어지지 않는다.',m:{firm:1},now:c=>{for(const x of omCrew(c.o))if(!x.king&&!isMeAny(x.id))x.loyalty=Math.max(60,x.loyalty||0);return '휘하의 충성이 모두 60 이상';},mo:c=>{for(const x of omCrew(c.o))if(!x.king&&!isMeAny(x.id))x.loyalty=Math.max(60,x.loyalty||0);return '';}},
67:{t:'흔들리는 충절',s:'여포급 변심',g:0,d:4,b:1,need:'crew',x:'싸움에서 지면 함께 싸운 장수의 충성 −12, 마음이 약한 자는 그 자리에서 돌아선다.',m:{waver:1}},
68:{t:'북풍의 성벽',s:'만리장성 수호',g:1,d:6,b:1,x:'북방과 변방의 고을을 지킬 때 입는 피해 −35%.',m:{north:.35}},
69:{t:'초원의 말발굽',s:'유목민 습격',g:0,d:0,need:'town',x:'변경에 노략질하는 무리가 나타난다.',now:c=>{const nm=Object.keys(RAIDERS).filter(k=>{const d=RAIDERS[k];return (!d.yr||G.year>=d.yr[0]&&G.year<d.yr[1])&&k!=='왜'&&k!=='왜구'&&!isHuman(k)&&!realNation(k);});const L=c.L.filter(r=>isNorth(r)||/변방/.test(r.terrain)),r=pick(L.length?L:c.L),k=nm.length?pick(nm):null;if(!k){const v=Math.round((r.gold||0)*.2),f=Math.round((r.food||0)*.15);r.gold-=v;r.food-=f;r.order=Math.max(0,r.order-10);return `${r.displayName}이 털려 금전 ${fmt(v)} · 식량 ${fmt(f)}을 빼앗김`;}const d=RAIDERS[k];ensureNation(k,{color:d.color,hue:d.hue,desc:d.desc,aggro:.8,raider:true});if(!regionsOf(k).length)G.nations[k].raider=true;const size=Math.round((900+Math.random()*1200)*(1+G.turn/240)/10)*10;G.marches.push({id:++G.seq,nation:k,from:r.id,to:r.id,troops:splitTroops(k,size),officers:[],train:55,gear:{},delay:0,food:0,via:[r.id],turn:G.turn,raid:true});return `${k} 무리 약 ${fmt(size)}명이 ${r.displayName} 변경에 나타남. 이달이 끝나면 쳐들어온다`;}},
70:{t:'이슬 맺힌 약초',s:'약초 밭 발견',g:1,d:4,b:1,x:'다친 사람이 두 배로 빨리 낫고, 싸움에서 다친 병사 2할이 돌아온다.',m:{herb:1},mo:c=>{let k=0;for(const x of omCrew(c.o)){if(x.injured>0){x.injured--;k++;if(!x.injured)x.injSev=0;}if(x.sick>0)x.sick--;}return k?`약초 덕에 ${k}명의 상처가 빨리 아문다.`:'';}},
71:{t:'쓴 뿌리의 독',s:'독초 중독',g:0,d:4,x:'달마다 체력 −6. 다친 사람이 더디게 낫는다.',mo:c=>{c.o.health=Math.max(10,(c.o.health||80)-6);for(const x of omCrew(c.o))if(x.injured>0&&Math.random()<.5)x.injured++;return '독 기운이 가시지 않는다 (체력 −6).';}},
72:{t:'무덤 밖의 부름',s:'장수 환생',g:1,d:0,w:1.5,ok:c=>omDead(c.n).length>0,x:'죽은 줄 알았던 장수가 살아 돌아온다. 백 년에 한 번 있을까 한 일이다.',now:c=>{const o=omDead(c.n)[0];o.status='active';o.nation=c.n;o.king=false;o.captor=null;o.sick=0;o.injured=0;o.injSev=0;o.health=70;o.lifeAdj=(o.lifeAdj||0)+Math.max(6,o.age-50);o.travel=o.marching=o.busy=false;o.loyalty=95;o.traitorTo=null;o.location=c.o.location;if(!o.rank&&!G.nations[c.n].wander)o.rank=ranksOf(c.n)[ranksOf(c.n).length-1].id;addBond(c.o,o,25);return `${cJo(o.name,'이','가')} 무덤에서 살아 돌아와 곁에 섰다! (친밀 +25)`;}},
73:{t:'한 맺힌 갑옷',s:'원혼의 저주',g:0,d:4,b:1,x:'병사가 쓰러질 때마다 부대의 사기가 1.5배로 떨어진다.',m:{ghost:.5}},
74:{t:'하늘의 호령',s:'천둥 호령',g:1,d:4,b:1,x:'싸움을 열면 천둥이 울려 적장들의 부대가 8초 동안 명령을 듣지 못한다.',m:{thunder:1}},
75:{t:'벼락 맞은 기수',s:'낙뢰 참사',g:0,d:4,b:1,x:'싸움 도중 앞장선 장수가 벼락을 맞아 크게 다칠 수 있다.',m:{bolt:1}},
76:{t:'비단길의 바람',s:'상단 폭풍',g:1,d:4,x:'교역선과 상단의 벌이가 두 배.',m:{trade:1}},
77:{t:'끊어진 교역로',s:'해적·마적 습격',g:0,d:4,x:'교역선과 상단의 벌이가 반으로 줄고, 금전 1할을 빼앗긴다.',m:{trade:-.5},now:c=>{let k=0;if(c.L.length)for(const r of c.L){const v=Math.round((r.gold||0)*.1);r.gold-=v;k+=v;}else{const N=G.nations[c.n];k=Math.round(N.gold*.1);N.gold-=k;}for(const v of G.convoys||[])if(v.nation===c.n&&v.cargo)v.cargo.gold=Math.round((v.cargo.gold||0)*.5);return `금전 −${fmt(k)}`;}},
78:{t:'서고의 불빛',s:'학자 집결',g:1,d:4,need:'town',x:'병기 연구가 1.6배, 고을 일의 효과가 1.15배.',m:{study:.6,work:.15}},
79:{t:'타오르는 죽간',s:'분서갱유',g:0,d:4,need:'town',x:'병기 연구가 멈추고, 선비들이 등을 돌려 민심 −5, 책사들의 충성 −8.',m:{study:-1},now:c=>{omLoy(c.L,-5);let k=0;for(const x of omCrew(c.o))if(x.role==='책사'&&x!==c.o&&!isMeAny(x.id)&&!x.king){x.loyalty=Math.max(0,x.loyalty-8);k++;}return `민심 −5${k?` · 책사 ${k}명의 충성 −8`:''}`;}},
80:{t:'피로 맺은 맹약',s:'동맹 결속',g:1,d:4,need:'realm',x:'동맹이 원군을 잘 내주고(+30%p), 맹약을 맺은 나라와 사이 +15.',m:{ally:.3},now:c=>{const L=Object.keys(G.nations[c.n].treaties);for(const x of L)if(G.nations[x])G.nations[x].relations[c.n]=clampN((G.nations[x].relations[c.n]||0)+15,-100,100);return L.length?`${cJo(L.join('·'),'과의','와의')} 사이 +15`:'';}},
81:{t:'칼을 숨긴 사신',s:'통수 동맹',g:0,d:4,ok:c=>c.N&&!c.N.wander&&Object.keys(c.N.treaties).some(x=>!isHuman(x)&&G.nations[x]&&G.nations[x].alive&&!c.N.treaties[x].lord),x:'맹약을 맺은 나라가 달마다 등을 돌릴 수 있다.',mo:c=>{const L=Object.keys(c.N.treaties).filter(x=>!isHuman(x)&&G.nations[x]&&G.nations[x].alive&&!c.N.treaties[x].lord);if(!L.length||Math.random()>.25)return '';const x=pick(L);delete G.nations[x].treaties[c.n];delete c.N.treaties[x];G.nations[x].relations[c.n]=Math.min(-10,(G.nations[x].relations[c.n]||0)-30);return `${cJo(x,'이','가')} 맹약을 저버리고 칼을 돌렸다!`;}},
82:{t:'맑은 샘물',s:'기적의 우물',g:1,d:2,b:1,x:'샘물을 마신 이들의 행동력이 다시 가득 차고 체력 +15. 군대의 사기 +5.',m:{mor:5},now:c=>{const L=omCrew(c.o);for(const x of L){x.ap=offAPMax(x);x.health=Math.min(100,(x.health||80)+15);if(x.injured>1)x.injured--;if(!x.travel&&!x.marching)x.busy=false;}return `${L.length}명의 행동력이 가득 참 · 체력 +15`;}},
83:{t:'탁한 우물가',s:'독샘 오염',g:0,d:4,need:'town',x:'우물이 더럽혀져 주둔군이 달마다 3%씩 줄어든다.',mo:c=>{let k=0;for(const r of c.L)k+=omShave(r,.03);return k?`탁한 물을 마신 병사 ${fmt(k)}명이 쓰러졌다.`:'';}},
84:{t:'쌓이는 전리품',s:'전리품 산더미',g:1,d:4,b:1,x:'싸움에서 이기면 적의 수에 따라 금전과 식량을 거두고, 보물을 얻기도 한다.',m:{loot:1}},
85:{t:'저주받은 상자',s:'노획물 함정',g:0,d:4,b:1,x:'고을을 빼앗으면 함정이 터져 들어간 군사의 15%를 잃고 장수가 다칠 수 있다.',m:{box:1}},
86:{t:'천하의 대장',s:'대장군 임명',g:1,d:4,b:1,x:'맡을 수 있는 부대 수 +2, 통솔 +8.',m:{lead:8,squad:2}},
87:{t:'어긋난 조정',s:'권력 투쟁',g:0,d:4,need:'town',x:'벼슬아치들이 편을 갈라 싸워 고을 일의 효과가 4분의 1 줄어든다.',m:{work:-.25}},
88:{t:'빛나는 부적',s:'신탁의 방패',g:1,d:24,b:1,x:'목숨이 끊어질 일을 한 번 막아 준다. 막고 나면 부적이 타 버린다.',m:{ward:1}},
89:{t:'풀리지 않는 사슬',s:'저주의 족쇄',g:0,d:4,b:1,x:'싸움터에서 물러날 수 없다. 부대가 거의 다 쓰러질 때까지 싸운다.',m:{chain:1}},
90:{t:'환호하는 거리',s:'민심 폭발',g:1,d:4,need:'town',x:'민심 +20. 그동안 세율을 올려도 민심이 떨어지지 않고 봉기가 일어나지 않는다.',m:{cheer:1},now:c=>{omLoy(c.L,20);return '민심 +20';},mo:c=>{const t=taxLoyalty(c.N.tax);for(const r of c.L){if(t<0)r.loyalty=Math.min(100,r.loyalty-t);r.loyalty=Math.max(40,r.loyalty);}return '';}},
91:{t:'피눈물의 세율',s:'폭정 낙인',g:0,d:4,need:'town',x:'세금이 3할 덜 걷히고, 달마다 백성 1%가 떠나며 민심 −3.',m:{tax:-.3},mo:c=>{let k=0;for(const r of c.L){const v=Math.round(r.pop*.01);r.pop-=v;k+=v;}omLoy(c.L,-3);return `백성 ${fmt(k)}명이 짐을 싸 떠났다 (민심 −3).`;}},
92:{t:'단비의 기도',s:'기우제 성공',g:1,d:0,need:'town',x:'단비가 내려 가뭄과 메뚜기떼가 물러가고 들판이 살아난다.',now:c=>{let k=0;for(const r of c.L){if(r.calamity&&(r.calamity.k==='drought'||r.calamity.k==='locust')){r.calamity=null;k++;}r.harvestMod=Math.max(r.harvestMod||0,.2);r.agri=Math.min(Math.max(r.agri,agriCap(r)),r.agri+3);}return `올해 수확 +20% · 농업 +3${k?` · 재해가 그친 고을 ${k}곳`:''}`;}},
93:{t:'잠긴 성터',s:'장마 수몰',g:0,d:3,x:'길이 물에 잠겨 군대가 한 달 늦게 닿고, 성을 칠 수 없다.',m:{mud:1}},
94:{t:'이름 없는 칼날',s:'영웅 탄생',g:1,d:0,need:'crew',x:'이름 없던 장수의 재주가 활짝 핀다.',now:c=>{const x=omCrew(c.o).filter(x=>!x.king&&x!==c.o&&!isMeAny(x.id)&&x.age<50).sort((a,b)=>fameOf(a)-fameOf(b)).slice(0,6);const o=pick(x);if(!o)return '';const ks=o.role==='책사'?['int','pol']:['war','lead'],out=[];for(const k of ks){const v=rint(8,14),b=o.stats[k];o.stats[k]=Math.min(98,b+v);out.push(`${STAT_NAMES[k]} ${b} → ${o.stats[k]}`);}addMerit(o,15);addFame(o,8,'숨은 재주가 드러남');return `${o.name}: ${out.join(' · ')}`;}},
95:{t:'메마른 재능',s:'재능 소진',g:0,d:4,x:'무엇을 해도 얻는 경험이 7할 줄어든다.',m:{exp:-.7}},
96:{t:'휘날리는 군기',s:'전설의 깃발',g:1,d:4,b:1,x:'군대 전체의 공격력 +10%, 입는 피해 −12%, 사기 +10.',m:{atk:.1,def:.12,mor:10}},
97:{t:'쓰러진 대장기',s:'깃발 추락',g:0,d:4,b:1,x:'싸움 도중 대장기가 쓰러져 모든 부대의 사기 −15, 대장 부대가 혼란에 빠진다.',m:{banner:1}},
98:{t:'고요한 사계',s:'천하태평',g:1,d:4,need:'town',x:'이웃 나라들이 칼을 거두고, 달마다 민심 +2, 치안 +3.',m:{calm:.6},mo:c=>{omLoy(c.L,2);for(const r of c.L){r.order=Math.min(100,r.order+3);r.damage=Math.max(0,r.damage-.02);}return '';}},
99:{t:'피바람의 서막',s:'난세 격화',g:0,d:4,need:'town',x:'이웃 나라들이 부쩍 사나워져 쳐들어올 틈을 노린다.',m:{calm:-.4}},
100:{t:'하늘이 내린 운',s:'대운 대폭발',g:1,d:4,b:1,w:1,x:'하늘이 돕는다! 수명 +5년, 사기 +15, 공격력 +20%, 입는 피해 −15%, 세금 1.4배, 고을 일 1.2배, 모든 능력 +5.',m:{mor:15,atk:.2,def:.15,tax:.4,work:.2,all:5},now:c=>{c.o.lifeAdj=(c.o.lifeAdj||0)+5;c.o.health=100;omLoy(c.L,10);omPayIn(c.o,c.r,500);return '수명 +5년 · 체력 가득 · 금전 +500'+(c.L.length?' · 민심 +10':'');}}
};
const omDead=n=>G.officers.filter(o=>o.status==='dead'&&o.nation===n&&o.age<75&&!o.role.includes('왕')&&!isMeAny(o.id)&&o.id!==G.deadMe).sort((a,b)=>(b.stats.war+b.stats.lead+b.stats.int)-(a.stats.war+a.stats.lead+a.stats.int));
function omRiot(c,why,at){const r=at||c.L.slice().sort((a,b)=>a.loyalty-b.loyalty)[0];if(!r)return '';const k=omShave(r,.15);r.order=Math.max(0,r.order-25);r.loyalty=Math.max(0,r.loyalty-12);r.damage=Math.min(.9,r.damage+.1);if(typeof scarAdd==='function')scarAdd(r,'riot',.8);return `${r.displayName}에서 ${why}. 병사 ${fmt(k)}명을 잃음 · 민심 −12 · 치안 −25`;}

/* ---------- 점 보기 ---------- */
const omCtx=o=>{const N=G.nations[o.nation];return {o,n:o.nation,N,L:omTowns(o),r:R(o.location)};};
function omCan(n,c){const d=OMENS[n];if(d.ok&&!d.ok(c))return false;if(d.need==='town')return c.L.length>0;if(d.need==='realm')return !!c.N&&!c.N.wander&&c.L.length>0;if(d.need==='crew')return omCrew(c.o).some(x=>x!==c.o&&!x.king);return true;}
const omKey=()=>{if(G.omK==null)G.omK=Math.floor(Math.random()*1e9)+1;return G.omK;};
function omRoll(o){const c=omCtx(o);let h=omKey()^(G.turn*7919);for(const ch of o.name)h=Math.imul(h^ch.charCodeAt(0),16777619);const rn=mulberry32(h>>>0);rn();const L=Object.keys(OMENS).map(Number).filter(n=>omCan(n,c));let x=rn()*L.reduce((a,n)=>a+(OMENS[n].w||10),0);for(const n of L){x-=OMENS[n].w||10;if(x<=0)return n;}return L[0];}
const omWait=o=>o&&o.omT!=null?Math.max(0,o.omT+OM.gap-G.turn):0;
function omGive(o,n){const d=OMENS[n],c=omCtx(o);o.oms=(o.oms||[]).filter(x=>x.u>G.turn&&x.n!==n);let s='';if(d.d){o.oms.push({n,u:G.turn+d.d});G.omP=G.omP||[];if(!G.omP.includes(o.id))G.omP.push(o.id);}if(d.now)s=d.now(c)||'';o.omS=o.omS||[];if(!o.omS.includes(n))o.omS.push(n);OM_SEE={};return s;}
function omDraw(rid){const me=meOf(),r=R(rid);if(!me||!r)return;if(me.location!==rid||me.status!=='active'||me.travel||me.marching)return toast('이 고을에 머물러야 점을 볼 수 있습니다');const w=omWait(me);
  if(w){actSfx('fail');return toast(`🔮 기운이 아직 얽혀 있다… ${w}달 뒤에 다시 오시게`,3500);}if((me.ap||0)<OM.ap){actSfx('fail');return toast(`행동력이 ${OM.ap} 필요합니다 (남은 행동력 ${me.ap||0})`);}
  if(huntPurse(r,G.player)<OM.gold)return toast(`복채로 금전 ${OM.gold}이 필요합니다`);
  const n=omRoll(me);me.ap-=OM.ap;huntPay(r,G.player,-OM.gold);me.omT=G.turn;const s=omGive(me,n),d=OMENS[n];logMsg(`🔮 ${omShrine(r)}에서 점을 보았다 — 제${n}괘 ${omName(n)} ${d.s}.${s?' '+s+'.':''}`,d.g?'big':'war');refreshAll();omShow(n,s);}
const omLeft=(n,u)=>u?`${u-G.turn}달 동안`:'';
function omCardHTML(n,s,u){const d=OMENS[n];return `<div class="om-card ${d.g?'good':'bad'}${d.w?' rare':''}"><i>제${n}괘 · ${d.g?'길':'흉'}${d.w?' · 천에 하나':''}</i><h3>${d.t}</h3><b>${d.s}</b><p>${d.x}</p>${s?`<p class="om-now">${esc(s)}</p>`:''}${u?`<small>${u-G.turn}달 동안 이어짐</small>`:'<small>그 자리에서 이루어짐</small>'}</div>`;}
function omShow(n,s){const d=OMENS[n],say=d.w?'“이, 이런 괘는 내 평생 처음일세…!”':d.g?pick(['“허허, 하늘이 그대를 보고 웃는구먼.”','“좋은 괘일세. 때를 놓치지 말게.”','“신령께서 고개를 끄덕이셨네.”']):pick(['“쯧쯧… 몸을 낮추고 때를 기다리게.”','“신령께서 등을 돌리셨네. 조심, 또 조심하게.”','“어두운 기운이 따라붙었구먼.”']);
  modal(`<div class="om-draw" id="om-draw"><div class="om-jar"><s></s><s></s><s></s><s></s><s></s><em></em></div><p>무당이 눈을 감고 산통을 흔든다…</p></div>`);actSfx('dice');setTimeout(()=>{const b=$('om-draw');if(!b||$('modal').hidden)return;const x=(meOf().oms||[]).find(x=>x.n===n);b.classList.add('open');b.innerHTML=omCardHTML(n,s,x&&x.u)+`<p class="om-say">${say}</p><div class="modal-btns"><button onclick="omBook()">📜 점괘첩</button><button class="primary" onclick="closeModal()">물러난다</button></div>`;actSfx(d.g?(d.w?'fanfare':'win'):'fail');},1500);}
function omBook(){const me=meOf(),S=new Set(me&&me.omS||[]);modal(`<div class="modal-head"><h2>📜 점괘첩 <small class="muted">${S.size} / 100</small></h2><button onclick="closeModal()">닫기</button></div><p class="small muted">뽑아 본 점괘는 풀이가 적힙니다.</p><div class="om-book">${Object.keys(OMENS).map(k=>{const d=OMENS[k],on=S.has(+k);return `<div class="om-b ${on?(d.g?'good':'bad'):'no'}"><small>${k}</small><b>${d.t}</b><span>${on?`${d.s} — ${d.x}`:'아직 뽑지 못함'}</span></div>`;}).join('')}</div>`);}
const omShrine=r=>G.nations[r.owner]&&G.nations[r.owner].capital===r.id?'국무당':'신당';
function omHTML(r){const me=meOf();if(!me)return '';const here=me.location===r.id&&me.status==='active'&&!me.travel&&!me.marching,w=omWait(me),low=(me.ap||0)<OM.ap,poor=huntPurse(r,G.player)<OM.gold,A=omLive(me),why=!here?'이 고을에 머물러야 점을 볼 수 있습니다.':w?`기운이 아직 얽혀 있다… ${w}달 뒤에 다시 점을 볼 수 있습니다.`:low?`행동력이 ${OM.ap} 필요합니다 (남은 행동력 ${me.ap||0}).`:poor?`복채로 금전 ${OM.gold}이 필요합니다.`:'';
  return `<div class="cmd om-box"><h4>🔮 점을 본다</h4><p class="small">“${w?'기운이 아직 얽혀 있네. 억지로 풀면 탈이 나는 법일세.':'신령께서 무어라 하시는지 어디 들어 보세.'}”</p><p class="small muted">산통에서 백 가지 괘 가운데 하나가 나옵니다. 좋은 괘도 나쁜 괘도 있습니다. 한 번 보면 ${OM.gap}달 동안 다시 볼 수 없습니다.</p>${why?`<p class="small lack-note">${why}</p>`:''}<div class="line"><button class="primary" ${why?'disabled':''} onclick="omDraw(${r.id})">산통을 흔든다 · 행동력 ${OM.ap} · 금전 ${OM.gold}</button><button onclick="omBook()">📜 점괘첩 ${(me.omS||[]).length}/100</button></div></div>
    <div class="cmd"><h4>지금 내게 붙은 기운</h4>${A.length?A.map(x=>omCardHTML(x.n,'',x.u)).join(''):'<p class="small muted">없습니다.</p>'}<p class="small muted">${omBoss(me)?(isWander()?'무리의 우두머리이므로 무리 전체에 미칩니다.':'왕이므로 나라 전체에 미칩니다.'):'내 몸과 내가 맡거나 머무는 고을, 내가 나선 싸움에 미칩니다.'}</p></div>`;}
PLACES.push({id:'shrine',name:'신당',scene:'temple',cmds:[]});PLACE_DESC.shrine='점괘 보기';VISIT_PLACES.shrine=PLACE_DESC.shrine;{const g=PLACE_GROUPS.find(g=>g.id==='folk').ids;g.splice(g.indexOf('temple')+1,0,'shrine');}
{const _pn=placeName;placeName=function(p,r){return p.id==='shrine'&&r?omShrine(r):_pn.apply(this,arguments);};}
{const _lt=hereLocTag;hereLocTag=function(o){let h=_lt.apply(this,arguments);try{const A=omLive(meOf());if(A.length)h+=` <span class="tb-loc ppl-n om-tag ${OMENS[A[A.length-1].n].g?'good':'bad'}" title="${esc(A.map(x=>`${OMENS[x.n].t} — ${OMENS[x.n].x} (${x.u-G.turn}달)`).join('\n'))}" onclick="event.stopPropagation();omNow()">🔮 ${OMENS[A[A.length-1].n].t}${A.length>1?` 외 ${A.length-1}`:''} · ${A[A.length-1].u-G.turn}달</span>`;}catch(e){}return h;};}
function omNow(){const A=omLive(meOf());modal(`<div class="modal-head"><h2>🔮 내게 붙은 기운</h2><button onclick="closeModal()">닫기</button></div>${A.map(x=>omCardHTML(x.n,'',x.u)).join('')||'<p class="muted">없습니다.</p>'}<div class="modal-btns"><button onclick="omBook()">📜 점괘첩</button></div>`);}
{const _ra=refreshAll;refreshAll=function(){try{if(G&&!MPX.pass&&G.omK==null)omKey();}catch(e){}return _ra.apply(this,arguments);};}

/* ---------- 달마다 ---------- */
function omMonthly(){if(!G.omP||!G.omP.length)return;for(const id of G.omP.slice()){const o=OFF(id);if(!o||o.status==='dead'){G.omP=G.omP.filter(x=>x!==id);continue;}
    if(o.status==='active')for(const x of omLive(o)){const d=OMENS[x.n];if(d.mo)try{const s=d.mo(omCtx(o));if(s)omSay(o,`${omName(x.n)} ${s}`,d.g?'event':'war');}catch(e){console.error(e);}}
    for(const x of o.oms)if(x.u<=G.turn+1)omSay(o,`${omName(x.n)}의 기운이 다했다.`);o.oms=o.oms.filter(x=>x.u>G.turn+1);if(!o.oms.length)G.omP=G.omP.filter(x=>x!==id);}}
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);if(worldPass())try{omMonthly();}catch(e){console.error(e);}return r;};}
{const _hm=healthMonthly;healthMonthly=function(){const r=_hm.apply(this,arguments);for(const o of omFolks())if(omMe(o,'well')){o.sick=0;o.sickSev=false;}return r;};}
{const _ap=refillAP;refillAP=function(){const r=_ap.apply(this,arguments);for(const o of omFolks())if(omMe(o,'crow')&&o.nation===arguments[0])o.ap=Math.max(1,(o.ap||0)-1);return r;};}
{const _rv=revolts;revolts=function(){const L=[];if(G.omP&&G.omP.length)for(const r of G.regions)if(r.loyalty<30&&omR(r,'cheer')){L.push([r,r.loyalty]);r.loyalty=40;}return _rv.apply(this,arguments);};}

/* ---------- 고을 살림 ---------- */
{const _ri=regionIncome;regionIncome=function(r){const v=_ri.apply(this,arguments),k=omR(r,'tax');return k?v*Math.max(.1,1+k):v;};}
{const _rh=regionHarvest;regionHarvest=function(r){const v=_rh.apply(this,arguments),k=omR(r,'farm');return k?v*Math.max(.1,1+k):v;};}
{const _cg=cmdGain;cmdGain=function(o){const v=_cg.apply(this,arguments),k=o&&omR(R(o.location),'work');return k?v*(1+k):v;};}
{const _ge=gainExp;gainExp=function(o,n,k){const e=omMe(o,'exp');return _ge.call(this,o,e?n*Math.max(.1,1+e):n,k);};}
{const _rc=_recruit;_recruit=function(nation,rid,offId,type,amount){const r=R(rid),l0=r?r.loyalty:0,res=_rc.apply(this,arguments);const k=res&&res.ok?omR(r,'levy'):0;if(!k)return res;const n=Math.floor(amount/10)*10;
  if(k>0){r.loyalty=l0;r.train=Math.min(100,r.train+4);const o=OFF(offId);if(o&&usesAP(nation))o.ap=(o.ap||0)+1;res.msg+=' · 🔮 북소리에 장정들이 앞다투어 모였다 (행동력 +1 · 훈련 +4)';}
  else if(Math.random()<.4){const x=Math.min(r.troops[type]||0,Math.round(n*.3/10)*10);r.troops[type]-=x;squadsOf(r,type);r.loyalty=Math.max(0,r.loyalty-8);r.order=Math.max(0,r.order-8);res.msg+=` · 🔮 징병에 성난 백성이 폭동을 일으켜 ${fmt(x)}명이 달아났다 (민심 −8 · 치안 −8)`;}return res;};}
{const _rs=raidSeen;raidSeen=function(size,t,offs){const p=_rs.apply(this,arguments);const o=offs&&offs[0];if(!o||!G.omP||!G.omP.length)return p;const W=omWho(o.nation,offs);let k=1;for(const x of W)k*=omMe(x,'ambush')?.5:omMe(x,'trap')?1.5:1;return clampN(p*k,.02,.98);};}

/* ---------- 목숨 · 자객 · 포로 ---------- */
{const _ao=assassinOdds;assassinOdds=function(a,b){const p=_ao.apply(this,arguments),k=omMe(b,'assn');return k?clampN(p*Math.max(.1,1+k),.01,.95):p;};}
function omWard(o){if(!omMe(o,'ward'))return false;o.oms=o.oms.filter(x=>!(OMENS[x.n].m&&OMENS[x.n].m.ward));omSay(o,`「빛나는 부적」이 타오르며 ${o.name}의 목숨을 지켰다!`,'big');return true;}
{const _k=kill;kill=function(o,why){if(o&&!/천수|병으로/.test(why||'')&&(OM_SAFE&&OM_SAFE===o.nation||omWard(o)))return;return _k.apply(this,arguments);};
  const _c=capture;capture=function(o,by){if(OM_SAFE&&o&&OM_SAFE===o.nation)return;return _c.apply(this,arguments);};
  const _ca=captiveAct;captiveAct=function(o,act,by){if(act==='kill'&&o&&o.status==='captive'&&omExec(o)<1&&Math.random()>omExec(o)){const s=_ca.call(this,o,'free',by);omSay(o,`「사면의 깃털」 — 형장에서 칼이 멈추었다. ${cJo(o.name,'이','가')} 풀려났다!`,'big');return s;}return _ca.apply(this,arguments);};}

/* ---------- 행군 ---------- */
{const _om=_orderMarch;_orderMarch=function(nation,from,to,troops,offIds){const a=R(from),b=R(to),W=G.omP&&G.omP.length&&a&&b?omWho(nation,offIds):[];const has=k=>W.some(o=>omMe(o,k)>0);
  if(W.length){if(has('flood')&&(b.terrain==='강가마을'||a.terrain==='강가마을'||roadType(from,to)==='해로'))return {ok:false,msg:'🔮 넘치는 탁류 — 강물이 불어 건널 수 없습니다'};if(has('mud')&&isSiege(b))return {ok:false,msg:'🔮 잠긴 성터 — 장마로 성을 칠 수 없습니다'};}
  const res=_om.apply(this,arguments);if(W.length&&res&&res.ok&&res.march){const m=res.march;if(has('swift')&&m.delay>0){m.delay--;res.msg+=' · 🔮 적토의 발걸음: 한 달 일찍 닿음';}if(has('mud')){m.delay=(m.delay||0)+1;res.msg+=' · 🔮 길이 잠겨 한 달 늦어짐';}}return res;};}

/* ---------- 천리안 ---------- */
let OM_SEE={};
const omEye=()=>G&&G.omP&&G.omP.length&&omMe(meOf(),'eye')>0;
{const _io=intelOf;intelOf=function(id){const x=_io.apply(this,arguments);if(x.level==='live'||!omEye())return x;const k=G.turn+':'+id;if(!OM_SEE[k]){if(OM_SEE.t!==G.turn)OM_SEE={t:G.turn};OM_SEE[k]=snapshot(R(id));}return {level:'report',d:OM_SEE[k],age:0};};
  const _no=nationIntelOf;nationIntelOf=function(n){const x=_no.apply(this,arguments);if(x||!omEye()||!G.nations[n])return x;const k=G.turn+'n'+n;if(OM_SEE.t!==G.turn)OM_SEE={t:G.turn};return OM_SEE[k]||(OM_SEE[k]={...nationIntel(n),age:0});};
  const _sm=seenMarch;seenMarch=function(m){return _sm.apply(this,arguments)||(omEye()?'spy':null);};}

/* ---------- 싸움: 처음 사기와 맡긴 싸움 ---------- */
{const _em=ensureMorale;ensureMorale=function(spec){const ds=[spec.att,spec.def],first=ds.map(d=>d.morale==null);const r=_em.apply(this,arguments);if(G&&G.omP&&G.omP.length)ds.forEach((d,i)=>{if(!first[i])return;const m=omSide(spec,i),v=(m.mor||0);if(v){d.morale=clampN(d.morale+v,5,100);(d.moraleWhy=d.moraleWhy||[]).push(['🔮 점괘',v]);}});return r;};}
const omAutoMul=m=>1+(m.atk||0)+(m.def||0)*.9+(m.cav||0)*.06+(m.ambush?.12:0)-(m.trap?.12:0)+(m.thunder?.12:0)-(m.bolt?.06:0)-(m.fall?.06:0)-(m.fog?.1:0)-(m.banner?.14:0)-(m.panic?.06:0)+(m.fire?.08:0)+(m.arrow||0)*.12-(m.backfire?.06:0)+(m.veil?.08:0)-(m.ghost?.06:0)-(m.gate?.15:0)+(m.wit?.05:0)-(m.back?.05:0);
{const _ra=regionAutoMul;regionAutoMul=function(spec,side){const v=_ra.apply(this,arguments);if(!G||!G.omP||!G.omP.length)return v;return v*Math.max(.4,omAutoMul(omSide(spec,side)));};}
// 싸움이 끝난 뒤 살아남은 사람
function omAfter(spec,res){if(!res||!G||!G.omP||!G.omP.length||spec.hunt||spec.duelMode||spec.stalk||res.om)return res;res.om=1;for(const i of [0,1]){const d=i?spec.def:spec.att,m=omSide(spec,i);if(!m.who||!m.who.length)continue;const key=i?'def':'att',won=res.winner===key,out=res[key]=res[key]||{},ids=new Set((d.officers||[]).map(o=>o.id));
    if(!won&&m.phoenix){for(const k in d.troops)out[k]=Math.max(out[k]||0,Math.floor(d.troops[k]*.6/10)*10);res.offCas=(res.offCas||[]).filter(c=>!ids.has(c.id)||c.fate==='injured');res.omSafe=d.nation;}
    else if(!won&&m.doom){for(const k in out)out[k]=Math.floor((out[k]||0)*.4/10)*10;}
    if(!won&&m.capt&&!m.phoenix&&!res.auto)for(const o of d.officers||[])if(!(res.offCas||[]).some(c=>c.id===o.id)&&Math.random()<m.capt*.6)(res.offCas=res.offCas||[]).push({id:o.id,fate:'captured',by:(i?spec.att:spec.def).nation});
    if(m.herb&&!(!won&&m.phoenix))for(const k in d.troops){const lost=d.troops[k]-(out[k]||0);if(lost>0)out[k]=(out[k]||0)+Math.floor(lost*.2/10)*10;}
    res.offCas=(res.offCas||[]).filter(c=>{const o=OFF(c.id);if(!o||!ids.has(c.id))return true;if(c.fate==='captured'&&omMe(o,'flee')){omSay(o,'「적토의 발걸음」 — 말을 달려 적진을 빠져나왔다!','big');return false;}if(c.fate==='dead'&&omWard(o)){c.fate='injured';}return true;});
    if((m.bolt||m.fall)&&res.auto&&Math.random()<.3){const o=pick((d.officers||[]).filter(o=>o.status==='active'));if(o)res.offCas.push({id:o.id,fate:'injured'});}}
  return res;}
{const _ab=autoBattle;autoBattle=function(spec){return omAfter(spec,_ab.apply(this,arguments));};}
{const _fb=finishBattle;finishBattle=function(){const was=B&&B.phase,r=_fb.apply(this,arguments);if(B&&was!=='end'&&B.result)try{omAfter(B.spec,B.result);}catch(e){console.error(e);}return r;};}
// 다른 나라 장수가 넘어온다
function omTurnCoat(o,n){const old=o.nation;if(o.status==='captive')G.captives=G.captives.filter(id=>id!==o.id);G.newCaptives=(G.newCaptives||[]).filter(id=>id!==o.id);o.status='active';o.captor=null;o.nation=n;o.loyalty=65;o.traitorTo=null;o.location=(capOf(n)||regionsOf(n)[0]||{id:o.location}).id;o.rank=G.nations[n].wander?null:ranksOf(n)[ranksOf(n).length-1].id;o.marching=o.travel=false;kinDefect(o,old);}
{const _ap=applyBattle;applyBattle=function(spec,res,m){if(!G.omP||!G.omP.length)return _ap.apply(this,arguments);const M=[omSide(spec,0),omSide(spec,1)],n0=[spec.att.nation,spec.def.nation],T=spec.region,had=[troopsSum(spec.att.troops),troopsSum(spec.def.troops)],w=res.winner==='att'?0:1,l=1-w;let r;OM_SAFE=res.omSafe||null;try{r=_ap.apply(this,arguments);}finally{OM_SAFE=null;}
  try{const who=i=>(M[i].who||[]).map(OFF).filter(Boolean),tell=(i,s,k)=>gdSay(who(i),'🔮 '+s,k||'event');if(res.bloodless)return r;
    if(M[w].loot){const g=Math.round(120+had[l]*.25),f=Math.round(had[l]*.8),d=w===0?(T.owner===n0[0]?T:R(m&&m.from)||T):T;if(d&&d.owner===n0[w]){d.gold=(d.gold||0)+g;d.food=(d.food||0)+f;}else G.nations[n0[w]].gold+=g;let it='';if(Math.random()<.3){const id=randomItem(900);treasury(n0[w]).push(id);it=` · ${ITEMS[id].name}`;}tell(w,`전리품이 산더미처럼 쌓였다! 금전 ${fmt(g)} · 식량 ${fmt(f)}${it}`,'big');}
    if(M[w].yield&&Math.random()<.4){const o=pick((l?spec.def:spec.att).officers.filter(o=>o.id>=0&&!o.king&&!isMeAny(o.id)&&o.status!=='dead'&&o.nation===n0[l]));if(o&&!omN(n0[l],'firm')){omTurnCoat(o,n0[w]);tell(w,`적장 ${cJo(o.name,'이','가')} 깃발을 눕히고 우리에게 넘어왔다!`,'big');}}
    if(w===0&&M[0].box&&T.owner===n0[0]){const k=omShave(T,.15);const o=pick(spec.att.officers.filter(o=>o.status==='active'));let s='';if(o&&Math.random()<.35){wound(o,Math.random()<.3);s=` ${cJo(o.name,'이','가')} 다쳤다.`;}tell(0,`빼앗은 상자에서 불길이 솟았다! 병사 ${fmt(k)}명을 잃었다.${s}`,'war');}
    if(M[l].waver){const L=(l?spec.def:spec.att).officers.filter(o=>o.id>=0&&!o.king&&!isMeAny(o.id)&&o.status==='active'&&o.nation===n0[l]);for(const o of L)o.loyalty=Math.max(0,(o.loyalty||60)-12);const o=L.filter(o=>o.loyalty<45&&(!l||T.owner!==n0[l]||true))[0];if(o&&!M[l].firm&&Math.random()<.35&&omWar(n0[w],n0[l])){omTurnCoat(o,n0[w]);tell(l,`패색이 짙어지자 ${cJo(o.name,'이','가')} 적에게 돌아섰다!`,'war');}else if(L.length)tell(l,'진 싸움 뒤로 장수들의 눈빛이 흔들린다 (충성 −12).','war');}
  }catch(e){console.error(e);}return r;};}

/* ---------- 싸움터 ---------- */
const omGens=i=>B.units.filter(u=>u.isGen&&u.side===i&&!u.dead&&!u.fled&&!u.sq.routed);
const omSqs=i=>B.squads.filter(q=>q.side===i&&!q.machine&&!q.routed&&aliveUnits(q).length);
const omTxt=(q,t,c)=>{const p=squadCenter(q);addText(p.x,p.y-84,t,'#f4e6ff',c||'#4a2a6b',1.7);};
{const _ba=buildArmies;buildArmies=function(){const r=_ba.apply(this,arguments);try{const s=B.spec;B.om=[omSide(s,0),omSide(s,1)];if(!G||!G.omP||!G.omP.length)return r;for(const q of B.squads){if(q.machine)continue;const m=B.om[q.side];if(m.atk)q.dmgMul=(q.dmgMul||1)*Math.max(.3,1+m.atk);if(m.cav&&(q.ut.cls==='cav'||q.ut.cls==='hacav')){q.ut={...q.ut};if(m.cav>0){q.ut.spd*=1.1;q.ut.charge=(q.ut.charge||2.2)*1.4;}else{q.ut.spd*=.75;q.morale=clampN(q.morale-12,10,99);q.base=q.morale;}}}
  if(B.om[1].gate)for(const g of B.segs){const k=g.gate?.45:.7;g.hp*=k;g.mhp*=k;}}catch(e){console.error(e);}return r;};}
{const _sf=startFight;startFight=function(){const was=B&&B.phase,r=_sf.apply(this,arguments);if(was!=='deploy'||!B||B.phase!=='fight'||!B.om)return r;try{B.omT=[];const mine=B.om[B.player];if(mine&&mine.list&&!B.watch)toast('🔮 '+[...new Set(mine.list)].map(n=>`${OMENS[n].t} — ${OMENS[n].s}`).join('  /  '),5200);
  for(const i of [0,1]){const m=B.om[i];if(!m||!m.who)continue;const F=1-i;
    if(m.ambush){for(const q of omSqs(F))q.morale=Math.max(12,q.morale-12);for(const q of omSqs(i))q.drumT=Math.max(q.drumT||0,14);const q=omSqs(F)[0];if(q)omTxt(q,'기습이다!');}
    if(m.trap){const q=omSqs(i).sort((a,b)=>aliveUnits(b).length-aliveUnits(a).length)[0];if(q){orderSave(q);q.confT=8;q.morale=Math.max(13,q.morale-12);for(const u of aliveUnits(q))if(!u.isGen&&Math.random()<.3)u.hp*=.5;omTxt(q,'매복에 걸렸다!','#7a1d12');}}
    if(m.thunder)for(const u of omGens(F)){orderSave(u.sq);u.sq.confT=8;u.sq.morale=Math.max(13,u.sq.morale-8);omTxt(u.sq,'⚡ 천둥에 명령이 끊겼다!');}
    if(m.crow&&isNight()){for(const q of omSqs(i))q.morale=Math.max(13,q.morale-15);const q=omSqs(i)[0];if(q)omTxt(q,'까마귀가 운다…','#2a2350');}
    if(m.bolt&&Math.random()<.7)B.omT.push({t:rnd(15,45),f:()=>{const u=omGens(i)[0];if(!u)return;damage(u,u.hp*.6,null,false);u.fallT=FALL_T;u.sq.morale-=12;addText(u.x,u.y-96,`⚡ ${cJo(u.officer.name,'이','가')} 벼락을 맞았다!`,'#fff6d0','#7a1d12',2.2);B.shake=.5;sfxBattle('crash');}});
    if(m.fall&&Math.random()<.7)B.omT.push({t:rnd(18,60),f:()=>{const u=omGens(i).find(u=>u.mounted)||omGens(i)[0];if(!u)return;damage(u,u.hp*.45,null,false);u.fallT=FALL_T*1.6;u.sq.morale-=8;addText(u.x,u.y-96,`${cJo(u.officer.name,'이','가')} 말에서 떨어졌다!`,'#fff6d0','#7a1d12',2);}});
    if(m.banner)B.omT.push({t:rnd(25,45),f:()=>{for(const q of omSqs(i))q.morale-=15;const u=omGens(i)[0];if(u){orderSave(u.sq);u.sq.confT=5;omTxt(u.sq,'대장기가 쓰러졌다!','#7a1d12');}}});
    if(m.fog){const go=()=>{const q=pick(omSqs(i));if(q){orderSave(q);q.confT=4;omTxt(q,'안개 속에서 길을 잃었다','#3a4350');}B.omT.push({t:B.time+rnd(20,32),f:go});};B.omT.push({t:12,f:go});}}
  }catch(e){console.error(e);}return r;};}
{const _ce=checkBattleEnd;checkBattleEnd=function(){if(B.omT&&B.omT.length){const L=B.omT.filter(x=>B.time>=x.t);if(L.length){B.omT=B.omT.filter(x=>B.time<x.t);for(const x of L)try{x.f();}catch(e){console.error(e);}}}return _ce.apply(this,arguments);};}
{const _dm=damage;damage=function(t,dmg,src){if(B.om&&!t.dead){const i=t.side,F=1-i,d=B.om[i],a=B.om[F];if(d&&d.def)dmg*=Math.max(.3,1-d.def);if(OM_FIRE&&a&&a.fire)dmg*=2;if(src&&src.isGen&&src.officer&&src.officer.oms&&Math.random()<omMe(src.officer,'crit')){dmg*=1.8;addText(t.x,t.y-60,'깊이 베었다!','#dff4ff','#1d5a7a',1);}
    if(t.isGen&&dmg>=t.hp&&t.officer&&t.officer.oms&&omWard(t.officer)){t.hp=Math.max(1,(t.mhp||60)*.35);addText(t.x,t.y-90,'부적이 빛났다!','#fff6d0','#4a2a6b',2);return;}arguments[1]=dmg;return _dm.call(this,t,dmg,src,arguments[3]);}return _dm.apply(this,arguments);};
  const _ah=arrowHit;arrowHit=function(a,t){if(!B.om)return _ah.apply(this,arguments);const k=Math.max(.1,1+omB(a.side,'arrow'))*(1-Math.min(.9,omB(t.side,'veil')));if(k===1)return _ah.apply(this,arguments);const d=a.dmg;a.dmg=d*k;try{return _ah.apply(this,arguments);}finally{a.dmg=d;}};
  const _uf=updFires;updFires=function(){OM_FIRE++;try{return _uf.apply(this,arguments);}finally{OM_FIRE--;}};
  const _di=die;die=function(u){const r=_di.apply(this,arguments);const k=B.om&&!u.machine&&omB(u.side,'ghost');if(k)u.sq.morale-=k*Math.max(1.1,68/Math.max(6,u.sq.init))*(u.sq.routed?.3:1);return r;};
  const _rs=routSquad;routSquad=function(q){if(B.om&&!q.routed&&!q.machine){if(omB(q.side,'chain')&&aliveUnits(q).length>Math.max(1,q.init*.12)){q.morale=Math.max(q.morale,13);if(!q.omCh){q.omCh=1;omTxt(q,'물러설 곳이 없다!','#7a1d12');}return;}
      if(omB(q.side,'panic')){const c=squadCenter(q);for(const o of omSqs(q.side))if(o!==q){const p=squadCenter(o);if(Math.hypot(p.x-c.x,p.y-c.y)<420)o.morale-=9;}}}return _rs.apply(this,arguments);};
  const _rt=retreatAll;retreatAll=function(){if(B&&B.phase==='fight'&&omB(B.player,'chain')){addText(B.cam.x,B.cam.y,'🔮 풀리지 않는 사슬 — 물러날 수 없다!','#fff','#7a1d12',2);return;}return _rt.apply(this,arguments);};
  const _cs=castSkill;castSkill=function(side,o,k,tq){const n=B.fires.length,r=_cs.apply(this,arguments);if(r||!B.om)return r;const g=genUnitOf(o);
    if(PLOTS.includes(k)&&omB(side,'wit'))B.sides[side].cd[o.id+':'+k]*=.6;
    if(k==='fireplot'&&g&&B.fires.length>n&&Math.random()<omB(side,'backfire')){const c=squadCenter(g.sq);for(const f of B.fires.slice(n)){f.x=c.x+rnd(-80,80);f.y=c.y+rnd(-55,55);}if(tq)tq.morale+=10;g.sq.morale-=10;omTxt(g.sq,'역풍이다! 불길이 되돌아온다!','#8f3b13');}
    else if(PLOTS.includes(k)&&g&&Math.random()<omB(side,'back')){if(tq){tq.confT=0;tq.slowT=0;}orderSave(g.sq);g.sq.confT=5;g.sq.morale-=12;omTxt(g.sq,'계책이 되돌아왔다!','#7a1d12');}return r;};}
