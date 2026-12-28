/* ============================================================================
   새 고을 25곳 (76~100): 땅에 비해 고을이 드물던 중국·일본·북방을 나누었다 (자리·경계는 tools/new_towns.py)
   - d.of 원래 고을 · d.area0 나누기 전 넓이. 시나리오가 따로 적지 않으면 주인은 원래 고을을 따른다 (splitOwn)
   - 나눈 고을들의 사람과 군사는 모두 합쳐 나누기 전과 비슷하다 (splitMul). 고을 수로 셈하는 규칙(대국 견제·다스리는 비용·기술)도 땅 크기대로 센다 (landN)
   - 예전 저장은 불러올 때 원래 고을의 사람·군사·창고를 갈라 새 고을을 만든다 (splitSave)
   ============================================================================ */
const SPLIT_FAM={};for(const d of MAP_DEF.regions)if(d.of)(SPLIT_FAM[d.of]=SPLIT_FAM[d.of]||[d.of]).push(d.id);
const splitTop=id=>{const d=MAP_DEF.regions[id-1];return d.of||(SPLIT_FAM[id]?id:0);};
// 시대마다 부르는 이름 [이 해까지, 이름]. 마지막은 그 뒤로 줄곧
const SPLIT_NAME={76:[[720,'어양'],[9999,'계주']],77:[[600,'남피'],[9999,'창주']],78:[[600,'업성'],[960,'위주'],[9999,'대명부']],79:[[600,'임치'],[1100,'역성'],[9999,'제남']],80:[[900,'낭야'],[9999,'기주']],81:[[680,'동래'],[715,'문등'],[1360,'등주'],[9999,'위해']],
  82:[[600,'즉묵'],[1300,'밀주'],[9999,'교주']],83:[[600,'팽성'],[9999,'서주']],84:[[600,'초군'],[9999,'박주']],85:[[600,'회음'],[1100,'초주'],[9999,'회안']],86:[[600,'광릉'],[690,'양주'],[830,'해릉'],[9999,'양주']],87:[[600,'오군'],[9999,'소주']],
  88:[[9999,'북쪽 초원']],89:[[9999,'막남 초원']],90:[[9999,'황수 유역']],91:[[1380,'눈강 서쪽'],[9999,'타안']],92:[[9999,'호란하 유역']],93:[[1408,'아무르강 어귀'],[9999,'노아간']],94:[[9999,'연해주 북쪽']],
  95:[[690,'아나토'],[9999,'나가토']],96:[[690,'구마국'],[1590,'히고'],[9999,'구마모토']],97:[[700,'야마토'],[790,'난바'],[1590,'나라'],[9999,'교토']],98:[[690,'고시'],[9999,'에치젠']],99:[[9999,'이즈모']],100:[[9999,'도사']]};
// 원래 고을과 주인이 달랐던 곳, 도읍을 옮길 곳
const SPLIT_OWN={s313:{78:'후조'},s342:{77:'후조',78:'후조'},s912:{78:'후량'}};
const SPLIT_CAP={s313:{'후조':78},s342:{'후조':78},s550:{'북제':78},s554:{'북제':78}};
const splitName=(id,y)=>{const L=SPLIT_NAME[id];return L?L.find(x=>y<=x[0])[1]:MAP_DEF.regions[id-1].displayName;};
function splitOwn(sc){if(!sc||!sc.owners)return;const X=SPLIT_OWN[sc.id]||{},T=sc.towns=sc.towns||{};
  for(const d of MAP_DEF.regions)if(d.of){if(!sc.owners[d.id])sc.owners[d.id]=X[d.id]||sc.owners[d.of]||MAP_DEF.regions[d.of-1].owner;if(!T[d.id])T[d.id]=splitName(d.id,sc.year);if(T[d.id]==='양주'&&MAP_DEF.regions.some(x=>x.id!==d.id&&(T[x.id]||x.displayName)==='양주'))T[d.id]='태주';}
  const C=sc.capitals;if(!C)return;Object.assign(C,SPLIT_CAP[sc.id]||{});if(C['왜']===73&&sc.year>=342&&sc.year<690)C['왜']=97;}
// 나눈 고을 하나의 배율: k='pop' 사람(거둘 곡식도 함께 본다), 그 밖에는 군사
const _splitMul={};
function splitMul(id,k){const p=splitTop(id);if(!p)return 1;const pop=k==='pop',key=p+(pop?'p':'t');if(_splitMul[key])return _splitMul[key];const P=MAP_DEF.regions[p-1],w0=clampN(Math.sqrt(P.area0/64/600),1,2.2);
  const f=ag=>{const v=(d,w)=>NODE_INFO[d.nodeType][pop?'pop':'troops']*(pop?habOf(d):.7+.3*habOf(d))*(ag?TERRAIN_INFO[d.terrain][ag]:1)*w;let s=0;for(const i of SPLIT_FAM[p])s+=v(MAP_DEF.regions[i-1],wideOf(i));return v(P,w0)/s;};
  return _splitMul[key]=clampN(pop?(f(0)+f('agri')+f('comm'))/3:f(0),.25,1);}
// 너른 땅의 풀밭·사냥터에서 나는 먹을 것도 나누기 전만큼을 갈라 갖는다
const wideFoodK=id=>{const p=splitTop(id);return p?(clampN(Math.sqrt(MAP_DEF.regions[p-1].area0/64/600),1,2.2)-1)/SPLIT_FAM[p].length:wideOf(id)-1;};
// 땅 크기로 센 고을 수: 셋으로 나눈 고을은 셋이 아니라 1.7곳쯤으로 본다
const landWt=id=>{const p=splitTop(id);return p?1/Math.sqrt(SPLIT_FAM[p].length):1;};
const landN=n=>{let s=0;for(const r of G.regions)if(r.owner===n)s+=landWt(r.id);return s;};
const landAll=()=>{let s=0;for(const r of G.regions)if(r.owner&&r.owner!=='중립')s+=landWt(r.id);return s;};
// 예전 저장 불러오기
function splitSave(){if(!G||!G.regions||!G.regions.length||G.regions.length>=MAP_DEF.regions.length)return;
  const had=G.regions.length,share={};for(const p in SPLIT_FAM){let s=0;for(const i of SPLIT_FAM[p])s+=NODE_INFO[MAP_DEF.regions[i-1].nodeType].pop;for(const i of SPLIT_FAM[p])share[i]=NODE_INFO[MAP_DEF.regions[i-1].nodeType].pop/s;}
  for(const d of MAP_DEF.regions){if(d.id<=had)continue;const q=G.regions[d.of-1],ter=TERRAIN_INFO[d.terrain],node=NODE_INFO[d.nodeType],nm=splitName(d.id,G.year),k=share[d.id];
    const r={id:d.id,owner:q.owner,originalName:nm,displayName:nm,terrain:d.terrain,economy:d.economy,military:d.military,nodeType:d.nodeType,pop:Math.max(1000,Math.round(q.pop*k/100)*100),agri:Math.max(ter.agri,Math.round((q.agri||0)*.7)),comm:Math.max(ter.comm,Math.round((q.comm||0)*.7)),wall:node.wall,maxWall:100,
      loyalty:q.loyalty,order:q.order,train:q.train||50,troops:{},damage:0,governor:null,modernName:null,gear:{},gold:Math.round((q.gold||0)*k),food:Math.round((q.food||0)*k)};
    // 특수병과 장수가 맡은 부대는 원래 고을에 남긴다
    for(const c in q.troops||{}){if(q.elite&&q.elite[c])continue;const led=((q.squads||{})[c]||[]).reduce((a,s)=>a+(s.c!=null?(s.n||0):0),0),n=Math.floor(Math.max(0,q.troops[c]-led)*k/10)*10;if(n>0)r.troops[c]=n;}
    if(q.conqTurn!=null)r.conqTurn=q.conqTurn;G.regions.push(r);}
  for(const p in SPLIT_FAM){const q=G.regions[p-1],L=SPLIT_FAM[p].slice(1).map(i=>G.regions[i-1]);q.pop=Math.max(1000,Math.round(q.pop*share[p]/100)*100);
    for(const r of L){q.gold=(q.gold||0)-r.gold;q.food=(q.food||0)-r.food;for(const c in r.troops){const s=(q.squads||{})[c];if(s)s.sort((a,b)=>(b&&b.c?1:0)-(a&&a.c?1:0));const t=takeTroops(q,{[c]:r.troops[c]});(r.squads=r.squads||{})[c]=t.sq[c];if(t.drill[c])(r.drill=r.drill||{})[c]=t.drill[c];}}}
  G.splitT=G.turn;}
