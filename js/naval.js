// ============================================================
//  길 위의 싸움과 해전
//  - 서로 마주 오는 두 군대는 고을이 아니라 그 길 가운데(들판·바다)에서 부딪힌다
//  - 바닷길 싸움은 해전: 분대마다 배 한 척. 보병 배는 적선에 대고 건너가 싸우고, 활부대 배는 갑판에서 화살을 쏜다
// ============================================================

/* ---------- 이번 달 지나는 길 ---------- */
// 길 = 떠난 고을 … 닿을 고을. d달을 더 가야 하는 군대는 이번 달 (전체-1-d)번째 구간을 지난다
const mvPath=m=>[...(m.via&&m.via.length?m.via:[m.from]),m.to];
const mvEdge=(m,d)=>{const p=mvPath(m),i=p.length-2-d;return i>=0&&p[i]!==p[i+1]?[p[i],p[i+1]]:null;};
const mvFoe=(a,b)=>a!==b&&G.nations[a]&&G.nations[b]&&G.nations[a].alive&&G.nations[b].alive&&atWar(a,b);
const lastLeg=m=>{const p=mvPath(m);return [p[p.length-2],m.to];};
// 달 처리에서 부른다. due: 이번 달 닿는 군대, wait: 아직 길 위(이미 한 달 줄어든 뒤), hold: 제자리에서 기다리는 군대
function meetPairs(due,wait,hold){const L=[];for(const m of due){const e=mvEdge(m,0);if(e)L.push({m,e});}for(const m of wait){if(hold.has(m))continue;const e=mvEdge(m,(m.delay||0)+1);if(e)L.push({m,e});}
  const used=new Set(),out=[];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const A=L[i],B_=L[j];if(used.has(A.m)||used.has(B_.m)||A.e[0]!==B_.e[1]||A.e[1]!==B_.e[0]||!mvFoe(A.m.nation,B_.m.nation))continue;
    let a=A.m,b=B_.m,e=A.e;if(!isPlayer(a.nation)&&(isPlayer(b.nation)||troopsSum(b.troops)>troopsSum(a.troops))){[a,b]=[b,a];e=B_.e;}used.add(a);used.add(b);
    out.push({meet:true,a,b,nation:a.nation,foe:b.nation,from:e[0],to:e[1],officers:[...a.officers,...b.officers],troops:a.troops});}
  return out;}
// 내가 지금 떠나면 길에서 마주칠 군대 (보이는 것만)
function meetSoon(path,nation){const out=[];for(const m of G.marches||[]){if(!mvFoe(nation,m.nation)||mHold(m)||!(R(m.to).owner===G.player||(typeof seenMarch==='function'&&seenMarch(m))))continue;
    for(let k=0;k<path.length-1;k++){const e=mvEdge(m,(m.delay||0)-k);if((m.delay||0)-k>=0&&e&&e[0]===path[k+1]&&e[1]===path[k]){out.push({m,k,e});break;}}}return out;}
const meetHint=(path,nation)=>meetSoon(path,nation).map(x=>`⚔ ${roadType(x.e[0],x.e[1])==='해로'?'바다':'길'}에서 ${x.m.nation}군과 마주칩니다 (${x.k?x.k+'달 뒤':'이달 말'}, ${cJo(R(x.e[1]).displayName,'과','와')} ${R(x.e[0]).displayName} 사이)`);

/* ---------- 싸움터 ---------- */
function meetRegion(x,y,sea){const a=R(x),b=R(y);return {...b,displayName:`${a.displayName}–${b.displayName} ${sea?'앞바다':'사이 들판'}`,terrain:sea?'변방지':'평원마을',economy:sea?'':'농경',nodeType:sea?'바다':'들판',owner:'중립',governor:null,wall:0,damage:0,defense:0,troops:{},squads:{},gear:{},food:0,gold:0,den:null,beast:null};}
const seaTag=s=>s.naval?' · <b style="color:#8fd3ff">⛵ 해전</b>':s.meet?' · <b style="color:#ffe08a">길 위의 싸움</b>':'';
const whyFight=(s,att)=>s.meet?`${s.naval?'바다':'길'} 한가운데서 적군과 마주쳤습니다!`:att?'우리가 공격합니다':'적이 쳐들어왔습니다!';
async function resolveMeet(m,runner,notify){const {a,b}=m,sea=roadType(m.from,m.to)==='해로';if(!mvFoe(a.nation,b.nation)||!troopsSum(a.troops)||!troopsSum(b.troops))return;
  const side=x=>({nation:x.nation,troops:{...x.troops},drill:x.drill||{},sq:x.sq||null,elite:x.elite||{},officers:x.officers.map(OFF).filter(o=>o&&o.status==='active'),train:x.train||50,gear:{...(x.gear||{})},food:x.food!=null?Math.round(x.food):null});
  const spec={region:meetRegion(m.from,m.to,sea),meet:{x:m.from,y:m.to,sea},byMe:!!a.byMe,att:side(a),def:side(b),siege:false,gateOpen:false,wall:0,fortHp:null,defense:0,terrainDef:1,from:R(m.from),sea,naval:sea},nm=spec.region.displayName;ensureMorale(spec);
  const seen=[a,b].some(x=>isPlayer(x.nation)||(typeof seenMarch==='function'&&seenMarch(x)));
  const res=seen?await runner(spec):autoBattle(spec);
  try{if(typeof battleFame==='function')battleFame(spec,res);}catch(e){console.error(e);}
  battleToll(spec,res);
  const an=troopsSum(spec.att.troops),dn=troopsSum(spec.def.troops);if(an+dn>=100)G.warR=[...(G.warR||[]),{y:G.year,m:G.month,a:a.nation,d:b.nation,r:m.to,an:Math.round(an),dn:Math.round(dn),w:res.winner==='att'?1:0}].slice(-60);
  const won=res.winner==='att',W=won?a:b,L=won?b:a,wt=won?res.att:res.def,lt=won?res.def:res.att,wg=(won?res.attGear:res.defGear)||W.gear||{},lg=(won?res.defGear:res.attGear)||L.gear||{};
  const left=(x,f)=>{const v=won===(x===a)?won?res.attFood:res.defFood:won?res.defFood:res.attFood;return Math.max(0,Math.round(v!=null?v:(x.food||0)-foodUse(x.troops)*.3));},wf=left(W),lf=left(L);
  // 이긴 군대는 남은 병력으로 가던 길을 간다
  for(const p of W.parts||[])for(const k in p.troops)p.troops[k]=Math.floor(p.troops[k]*Math.min(1,(wt[k]||0)/Math.max(1,W.troops[k]||1))/10)*10;
  for(const k in W.sq||{})W.sq[k]=sqScale(W.sq[k],wt[k]||0);
  W.troops={};for(const k in wt)if(wt[k]>0)W.troops[k]=wt[k];W.gear={...wg};W.food=wf;if(res.bloodless)W.food=W.food||0;
  W.officers=W.officers.filter(id=>{const o=OFF(id);if(!o||o.status!=='active'||o.nation!==W.nation)return false;return true;});
  // 진 군대는 떠나온 곳으로 물러난다
  L._gone=true;G.marches=(G.marches||[]).filter(x=>x!==L);
  L.officers=L.officers.filter(id=>{const o=OFF(id);return o&&o.status==='active'&&o.nation===L.nation;});
  if(G.nations[L.nation].wander)wanderDefeat(L,lt,lf);else{returnHome(L,lt,lg);const h=R(L.from).owner===L.nation?R(L.from):capOf(L.nation);if(h&&lf)h.food=(h.food||0)+lf;}
  if(!troopsSum(W.troops)){W._gone=true;G.marches=G.marches.filter(x=>x!==W);returnHome(W,{},wg);}
  if(G.nations[b.nation].relations)G.nations[b.nation].relations[a.nation]=clampN((G.nations[b.nation].relations[a.nation]||0)-6,-100,100);
  logMsg(`⚔ ${nm}에서 ${cJo(a.nation+'군','과','와')} ${b.nation}군이 마주쳐 싸웠다. ${W.nation}군이 이겨 ${R(W.to).displayName} 쪽으로 계속 나아가고, ${cJo(L.nation+'군','은','는')} 물러났다.`,isPlayer(a.nation)||isPlayer(b.nation)?'big':'war');
  if(notify)notify(spec,res);}
// 계산으로 치르는 해전: 말은 배에서 쓸모가 없고, 활과 물에 익은 군사, 공격선이 힘을 낸다
const SEA_CLS={cav:.62,hacav:.85,archer:1.12,support:1};
function seaMul(d){const t=d.troops||{},n=troopsSum(t);if(!n)return 1;let s=0;for(const k in t){const u=UT[k];s+=t[k]*(u?u.water?1.25:SEA_CLS[u.cls]||1:1);}const g=d.gear||{},nv=(g.patrol||0)*.6+(g.small||0)+(g.mid||0)*2+(g.large||0)*3.5;return s/n*(1+Math.min(.35,nv*.05));}
{const _ra=regionAutoMul;regionAutoMul=function(spec,side){return _ra.apply(this,arguments)*(spec&&spec.naval?seaMul(side?spec.def:spec.att):1);};}

/* ============================================================
   바다 싸움터
   ============================================================ */
const seaOn=()=>!!(B&&B.sea);
const SHORE=230;// 상륙을 막는 싸움이면 오른쪽 끝이 뭍
function seaField(){B.terrain='sea';B.sea=true;B.shore=!B.spec.meet;B.yMin=120;B.yMax=BH-90;B.river={x:(BW-(B.shore?SHORE:0))/2,hw:(BW-(B.shore?SHORE:0))/2-30,open:true};B.sails=new Map();
  const bg=document.createElement('canvas');bg.width=BW/2;bg.height=BH/2;const g=bg.getContext('2d');g.scale(.5,.5);const im=BA('water');for(let y=0;y<BH;y+=256)for(let x=0;x<BW;x+=256)if(im)g.drawImage(im,x,y,257,257);else{g.fillStyle='#2f6f73';g.fillRect(x,y,257,257);}
  const gr=g.createLinearGradient(0,0,0,BH);gr.addColorStop(0,'rgba(10,44,82,.62)');gr.addColorStop(.5,'rgba(14,66,104,.42)');gr.addColorStop(1,'rgba(8,40,74,.6)');g.fillStyle=gr;g.fillRect(0,0,BW,BH);
  let s=(B.spec.region.id*7919)%2147483647||7;const sr=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  for(let i=0;i<26;i++){const x=sr()*BW,y=sr()*BH,r=120+sr()*260,k=g.createRadialGradient(x,y,0,x,y,r),d=sr()<.5;k.addColorStop(0,d?'rgba(6,34,66,.28)':'rgba(120,200,210,.13)');k.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=k;g.fillRect(x-r,y-r,r*2,r*2);}
  if(B.shore){const edge=y=>BW-SHORE+40*Math.sin(y/190)+22*Math.sin(y/71+1);const strip=(off,k,col)=>{g.save();g.beginPath();g.moveTo(BW+10,-10);for(let y=-10;y<=BH+10;y+=20)g.lineTo(edge(y)+off,y);g.lineTo(BW+10,BH+10);g.closePath();if(col){g.fillStyle=col;g.fill();}else{g.clip();const t=BA(k);if(t)for(let y=0;y<BH;y+=256)for(let x=BW-512;x<BW;x+=256)g.drawImage(t,x,y,256,256);}g.restore();};
    strip(-26,null,'rgba(150,215,215,.35)');strip(-8,null,'rgba(255,255,255,.55)');strip(0,'sand');strip(95,'grass');for(let i=0;i<9;i++)B.props.push({k:['pine','tree','bush','rock'][Math.floor(sr()*4)],x:BW-20-sr()*70,y:140+sr()*(BH-200),size:80+sr()*50});}
  B.bg=bg;}

/* ---------- 배 ---------- */
const boatDims=n=>{const c=Math.max(3,Math.ceil(Math.sqrt(Math.max(1,n)*2.6))),r=Math.ceil(Math.max(1,n)/c),w=c*25,h=r*22;return {c,r,rx:w/2+34,ry:Math.max(26,h/2+14),L:w+128,D:Math.max(34,h/2+20)};};
function boatOf(q){if(!q||!seaOn())return null;if(q.boat)return q.boat;if(q.machine){if(!q.ship)return null;const s=q.units[0]?q.units[0].size:120;return q.boat={mach:true,rx:0,ry:0,L:s*.92,D:s*.2,hx:s*.46,hy:s*.2};}
  const n=q.units.filter(u=>!u.isGen).length,d=boatDims(n+1);return q.boat={...d,hx:d.L/2,hy:d.D+16,ar:!!q.ut.range,bf:q.side?-1:1,v:q.side?-1:1,ph:Math.random()*6,grap:[]};}
const crewOf=q=>q.units.some(u=>!u.dead&&!u.fled);
const boatOn=q=>!!q&&!q.sunkT&&crewOf(q);
const seaQ=()=>B.squads.filter(q=>(q.boat||boatOf(q))&&boatOn(q));
// 갑판 안쪽인가 (1 이하면 안)
const deckN=(q,x,y)=>{const b=q.boat;if(!b||b.mach)return 9;return Math.pow(Math.pow(Math.abs(x-q.x)/b.rx,2.6)+Math.pow(Math.abs(y-q.y)/b.ry,2.6),1/2.6);};
const deckPt=(q,x,y,k)=>{const n=deckN(q,x,y);if(n<=(k||1))return {x,y};return {x:q.x+(x-q.x)*(k||1)/n,y:q.y+(y-q.y)*(k||1)/n};};
const decksOf=u=>{const b=u.sq.boat;return b&&!b.mach?[u.sq,...(b.grap||[]).filter(o=>o.boat&&!o.boat.mach&&boatOn(o))]:[];};
const seaReach=(u,t)=>{if(!t)return false;const q=u.sq,b=q.boat;if(!b||b.mach)return true;if(t.machine)return (b.grap||[]).includes(t.sq);const d=t.deck||t.sq;return decksOf(u).includes(d)||Math.hypot(t.x-u.x,t.y-u.y)<(q.ut.reach||30)+14;};

/* ---------- 군대를 배에 태운다 ---------- */
function seaArmies(){for(const q of B.squads){if(q.machine)continue;let ut={...q.ut,water:true};const side=B.sides[q.side],native=!!UT[q.type].water;
    if(ut.cls==='cav'||ut.cls==='hacav'){// 말은 배 밑에 매어 두고 걸어서 싸운다
      const us=unitsOf(q.nation),want=ut.cls==='hacav'?'archer':'inf',alt=Object.keys(us).find(k=>UT[k].cls===want&&!UT[k].beast)||Object.keys(us).find(k=>!['cav','hacav'].includes(UT[k].cls)),pool=alt?unitSprites(q.nation,alt):[];
      ut={...ut,cls:want,spd:52,hp:Math.min(ut.hp,13),charge:1,reach:30};if(want==='archer')ut.range=Math.min(ut.range,UT[alt]&&UT[alt].range||ut.range);
      q.units.forEach((u,i)=>{if(u.isGen||!pool.length)return;u.sprite=pool[i%pool.length];u.mounted=false;u.size=64;u.hp=u.mhp=ut.hp;});if(typeof loadAll==='function')loadAll(pool.map(sheetPath));q.dmgMul*=.85;}
    if(native){ut.atk*=1.2;ut.def*=1.15;}q.ut=ut;q.formation='line';if(side.passive.has('navy'))q.dmgMul*=1.12;q.stay=false;boatOf(q);}}
function seaDeploy(side){const z=deployZone(side),all=B.squads.filter(q=>q.side===side),dir=side?Math.PI:0,men=all.filter(q=>!q.machine),A=men.filter(q=>!q.ut.range&&q.ut.cls!=='support'),C=men.filter(q=>!A.includes(q)),M=all.filter(q=>q.ship);
  const col=(L,x,dx)=>{const per=8;L.forEach((q,i)=>{const c=Math.floor(i/per),k=Math.min(per,L.length-c*per),j=i%per,h=(B.yMax-B.yMin-60)/Math.max(k,4);q.dir=dir;q.x=x+c*dx;q.y=(B.yMin+B.yMax)/2+(j-(k-1)/2)*Math.min(h,260);});};
  const s=side?1:-1,fx=side?z.x+z.w*.2:z.x+z.w*.8;col(M,fx+(side?-60:60),s*120);col(A,fx+s*(M.length?170:0),s*300);col(C,side?z.x+z.w*.82:z.x+z.w*.18,-s*120);
  for(const q of all){boatOf(q);if(q.boat.bf){q.boat.bf=q.boat.v=side?-1:1;}clampDeploy(q,z);}
  const Q=all;for(let t=0;t<30;t++)seaPush(Q,1);for(const q of all){clampDeploy(q,z);snapSquad(q);}}
// 배끼리 겹치지 않게 민다
function seaPush(Q,k){for(let i=0;i<Q.length;i++)for(let j=i+1;j<Q.length;j++){const a=Q[i],b=Q[j],A=a.boat,C=b.boat,hx=A.hx+C.hx,hy=A.hy+C.hy;let dx=b.x-a.x,dy=b.y-a.y;const n=Math.hypot(dx/hx,dy/hy);const lim=a.side===b.side?1.04:1;if(n>=lim)continue;if(n<.02){dy=hy*.1*(i%2?1:-1);dx=0;}
      // 옆구리로 미는 것이 자연스럽다
      const m=Math.max(n,.05),px=dx*(lim/m-1),py=dy*(lim/m-1),yy=Math.abs(dy)<4?(a.id<b.id?4:-4):0,wa=1/A.L,wb=1/C.L,s=k*.5;const fa=wb/(wa+wb),fb=wa/(wa+wb);a.x-=px*fb*s;a.y-=(py+yy)*fb*s;b.x+=px*fa*s;b.y+=(py+yy)*fa*s;}}
const seaClamp=q=>{const b=q.boat,r=B.shore?BW-SHORE-70:BW;q.x=clampN(q.x,b.hx*.6,r-b.hx*.6);q.y=clampN(q.y,B.yMin-10,B.yMax);};

/* ---------- 움직임: 분대의 깃점이 곧 배 ---------- */
{const _sc=squadCenter;squadCenter=function(q){if(!seaOn()||!q.boat||q.machine)return _sc.apply(this,arguments);let n=0;for(const u of q.units)if(!u.dead&&!u.fled&&!u.desert)n++;if(!n)for(const u of q.units)if(!u.dead&&!u.fled)n++;return {x:q.x,y:q.y,n};};
 const _sp=slotPos;slotPos=function(q,u){if(!seaOn()||!q.boat||q.machine)return _sp.apply(this,arguments);const o=u.bs||{x:0,y:0};return {x:q.x+o.x*(q.boat.bf||1),y:q.y+o.y};};
 const _ls=layoutSquad;layoutSquad=function(q){const r=_ls.apply(this,arguments);if(seaOn()&&!q.machine&&boatOf(q)){const b=q.boat,L=q.units.filter(u=>!u.dead&&!u.fled&&!u.isGen&&!u.desert),g=q.units.find(u=>u.isGen&&!u.dead&&!u.fled),n=L.length,c=Math.max(1,Math.min(b.c,n)),rows=Math.ceil(n/c);
     L.sort((a,d)=>((a.bs||a.slot||{}).y||0)-((d.bs||d.slot||{}).y||0));L.forEach((u,i)=>{const row=Math.floor(i/c),k=row===rows-1?n-row*c:c;u.bs={x:((i%c)-(k-1)/2)*25+6,y:(row-(rows-1)/2)*22};});if(g)g.bs={x:-b.rx+22,y:0};}return r;};
 const _ss=sqSpan;sqSpan=function(q){return seaOn()&&q.boat?{w:q.boat.hy*2+16,d:q.boat.L+10}:_ss.apply(this,arguments);};
 const _ne=nearestEnemy;nearestEnemy=function(u,r,f){if(!seaOn()||!u||!u.sq||!u.sq.boat||u.machine)return _ne.apply(this,arguments);return _ne.call(this,u,r,o=>seaReach(u,o)&&(!f||f(o)));};
 const _us=updSquad;updSquad=function(q,dt){if(!seaOn()||!boatOf(q)||q.machine)return _us.apply(this,arguments);const x=q.x,y=q.y,b=q.boat;_us.apply(this,arguments);if(q.sunkT)return;const T=q.order==='attack'&&q.target;
     if(b.grap.length){const stick=T&&b.grap.includes(T)&&!q.ut.range?0:.35;q.x=x+(q.x-x)*stick;q.y=y+(q.y-y)*stick;if(!stick)q.tx=null;}
     // 근접 배는 적선 옆구리에 나란히 댄다 (한쪽이 차 있으면 반대쪽)
     if(T&&!q.ut.range&&!q.routed&&!b.grap.includes(T)&&boatOf(T)){const H=(b.hy+T.boat.hy)*.97;let s=q.y<T.y?-1:1;const full=k=>B.squads.some(o=>o!==q&&o.boat&&o.side===q.side&&o.boat.grap&&o.boat.grap.includes(T)&&Math.sign(o.y-T.y)===k);if(full(s)&&!full(-s)&&Math.abs(q.x-T.x)>b.hx)s=-s;
       q.tx=T.x+(full(s)?(q.x<T.x?-1:1)*b.hx*.9:0);q.ty=clampN(T.y+s*H,B.yMin,B.yMax);}
     const c=Math.cos(q.dir);if(Math.abs(c)>.25&&!b.grap.length)b.bf=c>0?1:-1;};
 const _uu=updUnit;updUnit=function(u,dt){const q=u.sq;if(!seaOn()||u.machine||!q.boat)return _uu.apply(this,arguments);if(u.leap||u.dead||u.fled)return;
     if(u.target&&!seaReach(u,u.target))u.target=null;
     if(q.routed||q.order==='retreat'){u.target=null;u.anim=null;u.hitT=Math.max(0,u.hitT-dt);u.fallT=Math.max(0,u.fallT-dt);if((u.deck||q)===q){const p=slotPos(q,u),k=Math.min(1,dt*4);u.x+=(p.x-u.x)*k;u.y+=(p.y-u.y)*k;}u.moving=false;u.spd=0;u.facing=q.side?1:-1;return;}
     _uu.apply(this,arguments);if(u.mounted)u.chargeOK=false;};
 // 장수를 직접 조종: 배가 떨어져 있으면 WASD·클릭이 배를 몬다. 적선에 맞대면 장수가 갑판을 걸어 다니며 싸운다
 const _cu=ctrlUnit;ctrlUnit=function(u,dt){const q=u.sq,b=q.boat;if(!seaOn()||!b||b.mach)return _cu.apply(this,arguments);q.follow=false;q.manualT=B.time;if(b.grap.length||(u.deck||q)!==q)return _cu.apply(this,arguments);
     const K=BI.keys,aHeld=K.has('KeyA')&&performance.now()-(BI.aDown||0)>200,vx=(K.has('KeyD')?1:0)-(K.has('WalkL')||aHeld?1:0),vy=(K.has('KeyS')?1:0)-(K.has('KeyW')?1:0),free=!q.routed&&!(q.lockT>0)&&!(q.confT>0);
     if(vx||vy){B.camFree=B.camHold=false;B.ctrlTo=B.ctrlAtk=null;if(free){const l=Math.hypot(vx,vy);if(q.order!=='move')issue(q,'move',q.x,q.y);q.amove=null;q.tx=clampN(q.x+vx/l*160,30,BW-30);q.ty=clampN(q.y+vy/l*160,B.yMin,B.yMax);if(vx)q.dir=vx>0?0:Math.PI;b.steer=true;}}
     else if(b.steer){b.steer=false;if(q.order==='move')issue(q,'hold');}
     else if(B.ctrlTo){const c=B.ctrlTo;B.ctrlTo=null;B.camFree=!!B.camHold;if(free)issue(q,'move',c.x,c.y);}
     else if(B.ctrlAtk){const c=B.ctrlAtk;B.ctrlAtk=null;B.camFree=!!B.camHold;if(free&&c.sq){if(q.order!=='attack'||q.target!==c.sq)issue(q,'attack',0,0,c.sq);}else if(free)issue(q,'move',c.x,c.y);}
     u.target=null;const p=slotPos(q,u),k=Math.min(1,dt*4);u.x+=(p.x-u.x)*k;u.y+=(p.y-u.y)*k;u.facing=(b.bf||1)>0?1:-1;u.moving=false;u.spd=0;};
 const _co=collide;collide=function(dt){_co.apply(this,arguments);if(seaOn()&&B.phase==='fight')seaTick(dt);};
 const _af=addFire;addFire=function(x,y){if(!seaOn())return _af.apply(this,arguments);const q=B.squads.find(q=>q.boat&&!q.boat.mach&&boatOn(q)&&deckN(q,x,y)<=1.05);if(!q)return;_af.apply(this,arguments);const f=B.fires[B.fires.length-1];if(f){f.bq=q;q.morale-=1;}};
 const _am=aiMachine;aiMachine=function(q,side,foes,mine){if(!seaOn())return _am.apply(this,arguments);if(!q.ship)return;const c=squadCenter(q);if(!c.n)return;const L=foes.map(f=>({f,c:squadCenter(f)})).filter(o=>o.c.n).sort((a,b)=>Math.hypot(a.c.x-c.x,a.c.y-c.y)-Math.hypot(b.c.x-c.x,b.c.y-c.y));if(L.length&&(q.order!=='attack'||q.target!==L[0].f))issue(q,'attack',0,0,L[0].f);};
 const _dt=duelAiTick;duelAiTick=function(){if(seaOn())return;return _dt.apply(this,arguments);};
 const _dc=duelChallenge;duelChallenge=function(){if(seaOn()){if(B.phase==='fight')addText(B.cam.x,B.cam.y,'흔들리는 배 위에서는 일기토를 벌일 수 없습니다','#fff','#1d4f7a',1.1);return;}return _dc.apply(this,arguments);};
 const _sf=startFight;startFight=function(){const was=B&&B.phase,r=_sf.apply(this,arguments);if(was==='deploy'&&seaOn()&&B.phase==='fight')addText(BW/2,BH*.3+70,'해전! 보병 배는 적선에 대고 건너가 싸우고, 활부대 배는 갑판에서 화살을 쏩니다','#eaf7ff','#1d4f7a',1.5);return r;};
}
const splash=(x,y,s)=>B.fx.push({k:'dust',x,y,t:0,dur:.5,size:s||50});
function leapTo(u,q,x,y){const p=deckPt(q,x,y,.86),d=Math.hypot(p.x-u.x,p.y-u.y);u.anim=null;u.leap={t:0,dur:clampN(d/190,.28,.7),x0:u.x,y0:u.y,ox:p.x-q.x,oy:p.y-q.y,q,h:clampN(d*.35,14,46)};u.facing=p.x>=u.x?1:-1;}
function seaTick(dt){const Q=[];for(const q of B.squads){if(!boatOf(q))continue;const b=q.boat;if(b.px==null){b.px=q.x;b.py=q.y;}
    if(b.mach){const u=q.units[0];if(u&&!u.dead){q.x=u.x;q.y=u.y;Q.push(q);}continue;}
    if(!crewOf(q)){if(!q.sunkT){q.sunkT=B.time||.01;const gone=q.units.every(u=>u.fled||u.desert);q.gone=gone&&q.x<40||gone&&q.x>BW-SHORE-120;if(!q.gone){addText(q.x,q.y-70,'배를 빼앗겼다!','#fff',q.side===B.player?'#7a1d12':'#1d4f7a',1.3);for(let i=0;i<7;i++)splash(q.x+rnd(-b.hx,b.hx)*.8,q.y+rnd(0,b.hy),rnd(50,80));sfxBattle('crash');}}continue;}
    // 물러나는 배
    if(q.routed||q.order==='retreat'){const out=q.side?(B.shore?BW-SHORE-60:BW+b.hx):-b.hx,sp=(b.grap.length?26:74)*dt;b.bf=q.side?1:-1;q.x+=Math.sign(out-q.x)*Math.min(Math.abs(out-q.x),sp);if(Math.abs(out-q.x)<8){for(const u of q.units)if(!u.dead)u.fled=true;q.gone=true;q.sunkT=B.time||.01;continue;}}
    Q.push(q);}
  seaPush(Q,.6);for(const q of Q){if(q.boat.mach){const u=q.units[0];u.x=clampN(q.x,40,(B.shore?BW-SHORE:BW)-40);u.y=clampN(q.y,B.yMin,B.yMax);q.x=u.x;q.y=u.y;continue;}if(!(q.routed||q.order==='retreat'))seaClamp(q);}
  // 맞댄 배
  for(const q of Q)q.boat.grap=[];for(let i=0;i<Q.length;i++)for(let j=i+1;j<Q.length;j++){const a=Q[i],c=Q[j];if(a.side===c.side||a.boat.mach&&c.boat.mach)continue;if(Math.hypot((c.x-a.x)/(a.boat.hx+c.boat.hx),(c.y-a.y)/(a.boat.hy+c.boat.hy))>1.13)continue;a.boat.grap.push(c);c.boat.grap.push(a);
      const k=a.id+'/'+c.id;if(!B.sails.has(k)){B.sails.set(k,1);if(!a.boat.mach&&!c.boat.mach){addText((a.x+c.x)/2,(a.y+c.y)/2-46,'배를 맞대었다!','#fff','#1d4f7a',1);B.shake=Math.max(B.shake,.12);sfxBattle('crash');}}}
  // 배가 움직인 만큼 갑판 위의 것도 함께
  for(const q of B.squads){const b=q.boat;if(!b||b.mach)continue;b.dx=q.x-b.px;b.dy=q.y-b.py;b.sp=Math.hypot(b.dx,b.dy)/Math.max(.001,dt);b.px=q.x;b.py=q.y;}
  for(const f of B.fires)if(f.bq&&f.bq.boat){f.x+=f.bq.boat.dx||0;f.y+=f.bq.boat.dy||0;}
  for(const u of B.units){const q=u.sq;if(u.machine||!q.boat)continue;if(!u.deck)u.deck=q;const D=u.deck.boat;if(D&&!u.leap){u.x+=D.dx||0;u.y+=D.dy||0;}if(u.dead||u.fled)continue;
    if(u.leap){const l=u.leap;l.t+=dt;const k=Math.min(1,l.t/l.dur),tx=l.q.x+l.ox,ty=l.q.y+l.oy;u.x=l.x0+(tx-l.x0)*k;u.y=l.y0+(ty-l.y0)*k;u.lz=Math.sin(k*Math.PI)*l.h;if(k>=1){u.deck=l.q;u.leap=null;u.lz=0;u.leapT=B.time+1.6;}continue;}
    if(u.desert){splash(u.x,u.y+20,44);if(Math.random()<.3)addText(u.x,u.y-30,'풍덩!','#fff','#1d4f7a',.7);u.fled=true;continue;}
    const L=decksOf(u);if(!L.includes(u.deck)){leapTo(u,q,u.x,u.y);continue;}
    const n=deckN(u.deck,u.x,u.y);if(n>1){const p=deckPt(u.deck,u.x,u.y,.985),ux=u.x,uy=u.y;u.x=p.x;u.y=p.y;if((u.leapT||0)>B.time)continue;
      if(u===B.ctrl){const o=L.find(o=>o!==u.deck&&Math.hypot(deckPt(o,ux,uy).x-ux,deckPt(o,ux,uy).y-uy)<64);if(o)leapTo(u,o,ux,uy);continue;}
      const t=u.target;if(q.ut.range&&!u.isGen)continue;if(t&&!t.machine&&t.deck&&t.deck!==u.deck&&!t.leap&&L.includes(t.deck)&&Math.hypot(t.x-u.x,t.y-u.y)<190){if(Math.random()<.5)leapTo(u,t.deck,t.x,t.y);else u.leapT=B.time+.5;}
      else if(!t&&u.deck!==q)leapTo(u,q,u.x,u.y);}}
  // 화살은 물에 꽂히지 않는다
  if(B.grounds.length)B.grounds=B.grounds.filter(g=>B.squads.some(q=>q.boat&&!q.boat.mach&&!q.sunkT&&deckN(q,g.x,g.y)<=1)&&(g.t<3));
}
/* 멀티에서 보는 쪽: 배 자리는 상대가 보내 준다 */
function seaView(dt){if(!seaOn())return;const k=1-Math.exp(-dt*11);for(const q of B.squads){const b=boatOf(q);if(!b||b.mach)continue;if(q.nx!=null){const ox=q.x;q.x+=(q.nx-q.x)*k;q.y+=(q.ny-q.y)*k;b.sp=Math.abs(q.x-ox)/Math.max(.001,dt);}if(!crewOf(q)&&!q.sunkT){q.sunkT=B.time||.01;q.gone=q.x<40||q.x>BW-SHORE-120;}}}

/* ---------- 그리기 ---------- */
const WOOD=['#8a5a32','#a06c3c','#6e4526','#5a371d'];
const boatArts=new Map();
function boatArt(L,D,col,ar){const key=[Math.round(L),Math.round(D),col,ar?1:0].join('/');if(boatArts.has(key))return boatArts.get(key);if(boatArts.size>60)boatArts.clear();
  const H=30,W=L+90,T=150,h=T+D*2+H+40,Z=2,mk=()=>{const c=document.createElement('canvas');c.width=W*Z;c.height=h*Z;const g=c.getContext('2d');g.scale(Z,Z);g.translate(W/2,T+D);g.lineJoin='round';return [c,g];};
  const [c1,g]=mk(),[c2,f]=mk(),a=L/2;
  const top=g=>{g.moveTo(-a,-D*.5);g.quadraticCurveTo(-a*.82,-D,-a*.5,-D);g.lineTo(a*.5,-D);g.quadraticCurveTo(a*.86,-D*.8,a+14,-20);},bot=(g,o)=>{g.quadraticCurveTo(a*.86,D*.8+o,a*.5,D+o);g.lineTo(-a*.5,D+o);g.quadraticCurveTo(-a*.82,D+o,-a,D*.5+o);};
  // 물에 비친 그늘과 물거품
  g.fillStyle='rgba(4,22,40,.42)';g.beginPath();g.ellipse(0,D*.55+H,a+16,D*.75+10,0,0,7);g.fill();
  // 뱃전 (앞쪽 옆구리)
  let k=g.createLinearGradient(0,0,0,D+H);k.addColorStop(0,'#7b4c28');k.addColorStop(.6,'#5b361b');k.addColorStop(1,'#2f1b0d');g.fillStyle=k;g.strokeStyle='#22130a';g.lineWidth=2.5;
  g.beginPath();g.moveTo(-a,-D*.5);g.lineTo(-a,D*.5);g.lineTo(-a+8,D*.5+H*.7);g.quadraticCurveTo(-a*.8,D+H,-a*.5,D+H);g.lineTo(a*.42,D+H);g.quadraticCurveTo(a*.84,D*.8+H*.8,a+14,-20);g.closePath();g.fill();g.stroke();
  g.strokeStyle='rgba(20,10,4,.45)';g.lineWidth=1.3;for(const o of [H*.33,H*.66]){g.beginPath();g.moveTo(-a+3,D*.5+o*.9);g.quadraticCurveTo(-a*.82,D+o,-a*.5,D+o);g.lineTo(a*.46,D+o);g.quadraticCurveTo(a*.85,D*.8+o*.7,a+12,-18);g.stroke();}
  g.fillStyle=col;g.globalAlpha=.8;g.beginPath();g.moveTo(-a*.5,D+4);g.lineTo(a*.48,D+4);g.lineTo(a*.47,D+9);g.lineTo(-a*.5,D+9);g.closePath();g.fill();g.globalAlpha=1;
  // 갑판
  g.beginPath();top(g);bot(g,0);g.closePath();k=g.createLinearGradient(0,-D,0,D);k.addColorStop(0,'#a87a4a');k.addColorStop(1,'#c4945c');g.fillStyle=k;g.fill();g.save();g.clip();g.strokeStyle='rgba(80,48,22,.42)';g.lineWidth=1.2;for(let y=-D+9;y<D;y+=10){g.beginPath();g.moveTo(-a,y);g.lineTo(a+14,y);g.stroke();for(let x=-a+((y+D)%20<10?22:48);x<a;x+=56){g.beginPath();g.moveTo(x,y-10);g.lineTo(x,y);g.stroke();}}
  g.fillStyle='rgba(60,34,14,.3)';g.fillRect(-a,-D,L+20,7);g.restore();g.strokeStyle='#3a2412';g.lineWidth=3;g.beginPath();top(g);bot(g,0);g.closePath();g.stroke();
  // 뒤쪽 난간과 방패
  const rail=(g,y,sh)=>{g.fillStyle='#6b4122';g.strokeStyle='#2c1a0c';g.lineWidth=1.6;g.beginPath();g.rect(-a*.56,y-13,a*1.1,8);g.fill();g.stroke();for(let x=-a*.54;x<=a*.54;x+=27){g.fillRect(x-2,y-14,4,16);if(sh){g.fillStyle=col;g.beginPath();g.arc(x+13,y-6,8.5,0,7);g.fill();g.stroke();g.fillStyle='#e8cf94';g.beginPath();g.arc(x+13,y-6,2.6,0,7);g.fill();g.fillStyle='#6b4122';}}};
  rail(g,-D+2,false);
  // 이물 장식
  g.strokeStyle='#4a2c15';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(a+8,-16);g.quadraticCurveTo(a+24,-30,a+18,-46);g.stroke();g.fillStyle=col;g.beginPath();g.arc(a+18,-48,6,0,7);g.fill();
  // 고물의 돛대와 깃발
  const mx=-a+26;g.strokeStyle='#4a2c15';g.lineWidth=5;g.beginPath();g.moveTo(mx,0);g.lineTo(mx,-D-92);g.stroke();g.fillStyle='rgba(236,222,190,.96)';g.strokeStyle='#5b4426';g.lineWidth=1.6;g.beginPath();g.moveTo(mx+3,-D-84);g.quadraticCurveTo(mx+34,-D-80,mx+56,-D-88);g.quadraticCurveTo(mx+50,-D-60,mx+56,-D-34);g.quadraticCurveTo(mx+32,-D-26,mx+3,-D-34);g.closePath();g.fill();g.stroke();g.fillStyle=col;g.globalAlpha=.9;g.beginPath();g.arc(mx+30,-D-58,12,0,7);g.fill();g.globalAlpha=1;
  if(ar){// 활부대 배: 앞뒤로 가림판을 세운다
    g.fillStyle='#7d5530';g.strokeStyle='#2c1a0c';g.lineWidth=1.6;for(let x=-a*.4;x<a*.5;x+=40){g.beginPath();g.rect(x,-D-22,28,22);g.fill();g.stroke();g.fillStyle='rgba(20,10,4,.55)';g.fillRect(x+11,-D-16,6,9);g.fillStyle='#7d5530';}}
  // 앞쪽 난간은 병사 발치를 가린다
  rail(f,D+4,true);boatArts.set(key,[c1,c2,W,h,T+D]);return boatArts.get(key);}
function drawBoat(ctx,t){const q=t.q,b=q.boat,col=sqCol(q),[c1,c2,W,h,oy]=boatArt(b.L,b.D,col,b.ar);b.v=(b.v||1)+(((b.bf||1)-(b.v||1)))*.09;let s=b.v;if(Math.abs(s)<.3)s=s<0?-.3:.3;const bob=Math.sin((B.time||performance.now()/1000)*1.7+b.ph)*1.6;
  ctx.save();ctx.translate(q.x,q.y);let al=1;if(q.sunkT){const k=(B.time-q.sunkT)/4;if(q.gone||k>=1){ctx.restore();return;}al=Math.max(0,1-k);ctx.globalAlpha=al;ctx.translate(0,k*36);ctx.rotate(.22*k*(b.bf||1));}
  if(!t.front){const mv=(b.sp||0)>12&&!q.sunkT,T=B.time||0;
    ctx.strokeStyle=`rgba(235,250,255,${.34*al})`;ctx.lineWidth=2.4;ctx.beginPath();ctx.ellipse(0,b.D*.55+30,b.L/2+13+Math.sin(T*2+b.ph)*3,b.D*.75+10,0,.1,Math.PI-.1);ctx.stroke();
    if(mv){ctx.strokeStyle='rgba(240,252,255,.5)';for(let i=0;i<3;i++){const e=((T*.9+i/3)%1),x=-(b.bf||1)*(b.L/2+10+e*90);ctx.globalAlpha=al*(1-e)*.7;ctx.beginPath();ctx.ellipse(x,b.D*.4+24,16+e*26,8+e*14,0,0,7);ctx.stroke();}ctx.globalAlpha=al;}
    // 노
    ctx.lineCap='round';for(let x=-b.L*.3;x<=b.L*.3;x+=46){const p=T*(mv?4.2:1.1)+x*.012,dx=Math.cos(p)*(mv?20:7),dy=Math.max(0,Math.sin(p))*(mv?9:3);ctx.strokeStyle='#5d3a1d';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x*s,b.D+16);ctx.lineTo(x*s-dx*(b.bf||1),b.D+50-dy);ctx.stroke();ctx.strokeStyle='#8a6236';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x*s-dx*.8*(b.bf||1),b.D+42-dy);ctx.lineTo(x*s-dx*(b.bf||1),b.D+51-dy);ctx.stroke();}}
  ctx.translate(0,bob*.4);ctx.scale(s,1);ctx.drawImage(t.front?c2:c1,-W/2,-oy,W,h);ctx.restore();}
const boatThings=(inView)=>{const L=[];if(!seaOn())return L;for(const q of B.squads){const b=boatOf(q);if(!b||b.mach||q.gone||q.sunkT&&B.time-q.sunkT>4||!inView(q.x,q.y,b.L))continue;L.push({isBoat:true,q,x:q.x,y:q.y-b.D-12},{isBoat:true,front:true,q,x:q.x,y:q.y+b.D-1});}return L;};
// 물결
function drawSeaFx(ctx,V){const T=B.time||performance.now()/1000;ctx.strokeStyle='rgba(205,238,246,.2)';ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();const st=150;for(let y=Math.floor(V.y0/st)*st;y<V.y0+V.vh+st;y+=st)for(let x=Math.floor(V.x0/st)*st;x<V.x0+V.vw+st;x+=st){const n=((x*73856093)^(y*19349663))>>>0,ox=n%110,oy=(n>>8)%120,p=Math.sin(T*.9+(n%628)/100);if(p<-.1||B.shore&&x+ox>BW-SHORE-90)continue;const w=16+22*p,X=x+ox+T*7%40,Y=y+oy;ctx.moveTo(X-w,Y);ctx.quadraticCurveTo(X-w/2,Y-6*p-2,X,Y);ctx.quadraticCurveTo(X+w/2,Y+5*p+2,X+w,Y);}ctx.stroke();}
{const _du=drawUnit;drawUnit=function(ctx,u){if(!seaOn()||u.machine)return _du.apply(this,arguments);if(u.dead&&(u.deck||u.sq).sunkT)return;const z=u.lz||0;if(!z)return _du.apply(this,arguments);ctx.save();ctx.translate(0,-z);_du.apply(this,arguments);ctx.restore();};}

function seaFoot(ctx,u){const q=u.sq,sel=BI.boxIn&&BI.boxIn.includes(q)||B.sel.has(q)&&(!BI.boxIn||BI.box.add),hov=BI.hoverSq===q&&!sel,r=u.mounted?15:11;if(u.lz)return;ctx.beginPath();ctx.ellipse(u.x,u.y,r,r*.45,0,0,7);ctx.fillStyle=sqCol(q)+(sel?'dd':hov?'aa':'77');ctx.fill();if(sel||hov){ctx.strokeStyle=sel?'#ffe9a8':u.side===B.player?'rgba(255,255,255,.75)':'rgba(255,120,100,.9)';ctx.lineWidth=sel?2:1.5;ctx.stroke();}
  if(u.isGen){const rc=genRoleCol(u),p=.5+.5*Math.sin(B.time*3+u.id);ctx.save();ctx.strokeStyle=rc;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(u.x,u.y,r+6+p*3,(r+6+p*3)*.45,0,0,7);ctx.stroke();ctx.restore();}}
if(typeof mpbView==='function'){const _mv=mpbView;mpbView=function(rdt){const r=_mv.apply(this,arguments);if(B)seaView(Math.min(.1,rdt));return r;};}

/* ---------- 지도: 이달 마주칠 곳 ---------- */
{const _mr=mapRender;mapRender=function(dt){_mr(dt);try{const V=MV.V;if(!V||!G||!(G.marches||[]).length)return;const S=new Map();for(const m of G.marches){if(m.nation!==G.player||mHold(m))continue;const p=mvPath(m),h=p.length-2-(m.delay||0);for(const x of meetSoon(p.slice(Math.max(0,h)),m.nation))S.set(x.e.slice().sort().join('-'),x);}
    if(!S.size)return;const ctx=MV.ctx,lod=V.s/V.dpr,K=MK*Math.max(1,11/(26*MK*lod));ctx.save();ctx.setTransform(V.s,0,0,V.s,-V.x0*V.s,-V.y0*V.s);ctx.textAlign='center';ctx.textBaseline='middle';
    for(const x of S.values()){const a=MAP_DEF.regions[x.e[0]-1],b=MAP_DEF.regions[x.e[1]-1],X=(a.x+b.x)/2,Y=(a.y+b.y)/2,r=(11+1.5*Math.sin(MV.pulse*4))*K;ctx.fillStyle='rgba(122,24,16,.95)';ctx.strokeStyle='#ffd88a';ctx.lineWidth=1.8*K;ctx.beginPath();ctx.arc(X,Y,r,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.font=`bold ${12*K}px "Segoe UI Symbol",sans-serif`;ctx.fillText('⚔',X,Y+.5*K);}
    ctx.restore();}catch(e){}};}
