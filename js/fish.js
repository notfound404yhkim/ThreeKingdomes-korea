/* ============================================================================
   낚시터 (wilds.js의 낚시를 바꾼다): 터를 고르고, 물가에 앉아 직접 던지고 챔질하고 끌어올린다
   - 터마다 사는 고기가 다르고, 달마다 물가에 보이는 낌새가 달라 어느 터가 좋은지 짐작할 수 있다
   - plFish({...}) → {got:[{k,cm}|{k:'pearl'}|{gold}], left} · 맡기면 null (지력대로 정함)
   - 던지기 → 고기 그림자가 다가와 톡톡 건드림 → 찌가 쑥 들어갈 때 챔질 → 줄이 끊어지지 않게 감았다 풀었다
   - 앉아 있는 동안 일이 벌어진다: 고기 떼 · 큰 그림자 · 갈매기(물총새) · 소나기 · 떠내려오는 상자
   ============================================================================ */
const SPOT={river:{
    shoal:{n:'여울목',ic:'🌊',d:'물살이 빨라 쏘가리가 숨어 있다',m:{mandarin:2.6,crucian:.8,carp:.6,catfish:.5},flow:46},
    pool:{n:'깊은 소',ic:'🕳',d:'바닥이 어둡다. 메기와 자라가 산다',m:{catfish:2.2,turtle:2.4,crucian:.5},flow:8},
    reed:{n:'갈대밭',ic:'🌾',d:'물풀 사이로 붕어와 잉어가 논다',m:{crucian:1.5,carp:1.8,mandarin:.4},flow:16},
    boat:{n:'강 한가운데',ic:'🛶',d:'배를 빌려 나간다. 큰 고기가 많고 미끼도 넉넉하다',m:{carp:1.7,mandarin:1.5,turtle:1.4},flow:28,c:45,boat:1}},
  sea:{
    rock:{n:'갯바위',ic:'🪨',d:'바위틈에 도미와 문어가 붙어 있다',m:{bream:2.2,octopus:2,mackerel:.5},flow:30},
    sand:{n:'모래톱',ic:'🏖',d:'얕은 물에 숭어 떼가 오르내린다',m:{mullet:2.2,mackerel:.8,octopus:.5,cod:.3},flow:18},
    pier:{n:'나루 끝',ic:'⚓',d:'고등어가 떼로 몰려온다. 처음 하기에 좋다',m:{mackerel:1.8,mullet:1.2},flow:12},
    boat:{n:'먼바다',ic:'🛶',d:'배를 빌려 나간다. 대구와 큰 도미, 드물게 진주',m:{cod:2.4,bream:1.6,octopus:1.4,pearl:2.2},flow:36,c:45,boat:1}}};
const BAITS={worm:{n:'지렁이',c:0,rare:1,see:1,d:'어디에나 있는 미끼'},shrimp:{n:'새우',c:15,rare:1.7,see:1.35,d:'귀한 고기가 더 잘 문다'}};
// 낌새: [글, 고기 수, 귀한 고기]. 달마다 터마다 하나씩
const SPOT_SIGN=[['물새 떼가 내려앉아 있다',1.35,1],['수면에 잔물결이 톡톡 인다',1.25,1],['물 밑으로 큰 그림자가 지나갔다',1,1.8],['바닥이 훤히 보일 만큼 맑다',.85,1.3],['물이 조금 흐리다',1,1],['동네 아이들이 첨벙거리고 갔다',.65,.8],['조용하고 바람도 없다',1.05,1.1]];
const spotsOf=r=>SPOT[isSea(r)?'sea':'river'],spotSign=(r,k)=>SPOT_SIGN[nameHash(`낚시터${k}/${r.id}/${G.turn}`)%SPOT_SIGN.length];
const fishPool=(r,k,bk)=>{const s=spotsOf(r)[k],g=spotSign(r,k),b=BAITS[bk];return FISH[isSea(r)?'sea':'river'].filter(f=>GAME[f[0]]||f[0]==='pearl').map(([f,p,a,z,h])=>({k:f,w:p*(s.m[f]||1)*(h>=.14?b.rare*g[2]:1)*(f==='cod'&&![11,12,1,2].includes(G.month)?.25:1)*(f==='turtle'&&[12,1,2].includes(G.month)?.1:1),a,z,h}));};
const fishDraw=L=>{let x=Math.random()*L.reduce((s,f)=>s+f.w,0);for(const f of L){x-=f.w;if(x<=0)return f;}return L[0];};

function plFish({me,pool,spot,sea,bait,num,night,season,abundance}){let X;const war=clampN(me.war,20,120),int=clampN(me.int,20,110),WT=128,WB=452,TM=spot.boat?100:80;
  const mk=(f,x,y)=>{f=f||fishDraw(pool);const big=Math.random(),cm=Math.round(f.a+(f.z-f.a)*big*big*.9+(f.z-f.a)*.1*Math.random());return {f,cm,big,x:x==null?(Math.random()<.5?-40:PLW+40):x,y:y==null?rnd(WT+26,WB-20):y,a:rnd(0,6.28),v:rnd(18,34),t:rnd(.5,3),st:'roam',sz:clampN(9+cm*.23,11,38),shy:0};};
  const say=(s,c)=>{X.note=s;X.nc=c||'#fff3c4';X.nt=2.6;};
  const lose=t=>{X.st='idle';X.bob=null;X.hk=null;if(t)say(t,'#ffc4b0');};
  const use=()=>{X.left--;};
  const EV={
    school(){for(let i=0;i<5;i++)X.L.push({...mk(pool.slice().sort((a,b)=>b.w-a.w)[0],-30-i*26,rnd(WT+80,WB-90)),a:0,v:62,st:'pass',t:9});say('물빛이 번뜩인다. 고기 떼가 지나간다!','#bfe8ff');},
    giant(){const f=pool.filter(f=>f.k!=='pearl').sort((a,b)=>b.h-a.h)[0],q=mk(f,PLW+60,rnd(WT+90,WB-70));q.cm=Math.round(f.z*rnd(.86,1));q.sz=clampN(11+q.cm*.25,22,44);q.a=Math.PI;q.big=1;X.L.push(q);say('커다란 그림자가 물 밑을 가른다…','#ffd97a');},
    bird(){X.bird={t:0,x:rnd(260,700),y:rnd(WT+80,WB-110),hit:false};},
    rain(){X.rain=15;say('소나기다! 빗방울 소리에 고기들이 겁을 잊었다','#bfe8ff');},
    box(){X.box={x:-30,y:rnd(WT+70,WB-60),v:rnd(34,46)};say('무언가 떠내려온다. 낚싯대로 건져 보자','#ffd97a');}};
  return plStage({tk:[['KeyR','↩ 거두기']],by:'지력대로',title:`${spot.ic} ${spot.n}`,sub:`${esc(BAITS[bait].n)} ${num}개 · ${TM}초`,imgs:[sheetPath(plFoot(me))],help:[['물 위를 클릭','그 자리에 찌를 던진다. 고기 그림자 바로 위는 놀라 달아나니 조금 앞에 던진다'],['클릭 · Space','찌가 쑥 들어갔을 때 챔질한다. 톡톡 건드릴 때 당기면 놓친다'],['누르고 있기','줄을 감는다. 고기가 날뛸 때는 놓아 주어야 줄이 끊어지지 않는다'],['우클릭 · R','찌를 거두어들인다']],
    init(S){X={L:[],st:'idle',bob:null,hk:null,left:num,got:[],note:'',nt:0,nc:'#fff',ev:rnd(9,14),rain:0,bird:null,box:null,rip:[],sh:0,end:0,man:{x:spot.boat?480:150,y:spot.boat?500:505}};S.X=X;for(let i=0;i<Math.round(7*abundance);i++)X.L.push(mk(null,rnd(80,PLW-80)));S.cv.addEventListener('pointerdown',e=>{if(e.button===2)S.ev.push('+R2');});},
    step(S,dt){const T=S.t;X.nt-=dt;for(const r of X.rip)r.t+=dt;X.rip=X.rip.filter(r=>r.t<1.1);
      if(X.end){X.end-=dt;if(X.end<=0)S.done({got:X.got,left:X.left});return;}
      if((T>=TM||X.left<=0)&&X.st!=='fight'&&X.st!=='bite'){X.end=1.5;S.say(480,240,X.left<=0?'미끼가 떨어졌다':'해가 기운다','#ffe27a',34);return;}
      if(X.rain>0){X.rain-=dt;if(Math.random()<dt*14)X.rip.push({x:rnd(0,PLW),y:rnd(WT,WB),t:.5,s:.5});}
      if((X.ev-=dt)<=0){X.ev=rnd(13,20);EV[pick(['school','giant','bird','rain','box'].filter(k=>!(k==='rain'&&X.rain>0)&&!(k==='box'&&X.box)))]();}
      if(X.L.filter(q=>q.st!=='pass').length<7*abundance&&Math.random()<dt*.6)X.L.push(mk());
      if(X.box){X.box.x+=X.box.v*dt;if(X.box.x>PLW+40)X.box=null;}
      if(X.bird){const b=X.bird;b.t+=dt;if(b.t>1&&!b.hit){b.hit=true;X.rip.push({x:b.x,y:b.y,t:0,s:2});sfx('hit',{vol:.4});for(const q of X.L)if(Math.hypot(q.x-b.x,q.y-b.y)<190&&q.st!=='hook'){q.st='flee';q.a=Math.atan2(q.y-b.y,q.x-b.x);q.t=1.6;}say(sea?'갈매기가 내리꽂혀 고기들이 흩어졌다':'물총새가 내리꽂혀 고기들이 흩어졌다','#ffc4b0');}if(b.t>2.2)X.bird=null;}
      // 손놀림
      for(const e of S.ev){const hit=e==='+M'||e==='+Space';if((e==='+R2'||e==='+KeyR')&&(X.st==='wait'||X.st==='fly')){for(const q of X.L)if(q.st==='near'||q.st==='nib')q.st='roam';lose('');X.skip=true;continue;}
        if(!hit)continue;if(X.skip&&e==='+M'){X.skip=false;continue;}
        if(X.st==='idle'){const y=clampN(S.my,WT+14,WB-6);X.st='fly';X.bob={x:S.mx,y,t:0,d:0};sfx('bow',{vol:.4});}
        else if(X.st==='wait'){const n=X.L.find(q=>q.st==='nib');if(n){n.st='flee';n.t=2;n.a+=Math.PI;use();lose('너무 일찍 당겼다! 미끼만 뜯겼다');sfx('fail');}else if(X.box&&Math.hypot(X.box.x-X.bob.x,X.box.y-X.bob.y)<70){X.box=null;const g=rint(3,9)*10;X.got.push({gold:g});S.say(X.bob.x,X.bob.y-20,`상자를 건졌다! 금전 ${g}`,'#ffe27a',24);sfx('win');lose('');}else lose('');}
        else if(X.st==='bite'){const q=X.hk.q;X.st='fight';q.st='hook';X.skip=true;const h=q.f.h;X.hk={q,D:46+q.sz*.9,ten:34,pw:.55+h*2.1+q.big*.3,sg:0,nx:rnd(.8,1.6),dir:pick([-1,1]),t:0};X.rip.push({x:q.x,y:q.y,t:0,s:1.6});S.say(q.x,q.y-30,'걸었다!','#ffe27a',26);sfx('clash',{vol:.6});}}
      X.skip=X.skip&&S.down;
      // 찌
      if(X.st==='fly'){X.bob.t+=dt;if(X.bob.t>=.55){X.st='wait';X.bob.w=0;X.rip.push({x:X.bob.x,y:X.bob.y,t:0,s:1});sfx('click',{vol:.5});for(const q of X.L){const d=Math.hypot(q.x-X.bob.x,q.y-X.bob.y);if(d<44&&X.rain<=0){q.st='flee';q.t=1.4;q.a=Math.atan2(q.y-X.bob.y,q.x-X.bob.x);}}if(X.box&&Math.hypot(X.box.x-X.bob.x,X.box.y-X.bob.y)<60){X.box=null;const g=rint(3,9)*10;X.got.push({gold:g});S.say(X.bob.x,X.bob.y-20,`상자를 건졌다! 금전 ${g}`,'#ffe27a',24);sfx('win');lose('');}}}
      else if(X.st==='wait'){X.bob.w+=dt;X.bob.x+=spot.flow*.16*dt;X.bob.d=Math.max(0,X.bob.d-dt*5);if(X.bob.x>PLW-10)lose('찌가 물살에 떠내려갔다');}
      else if(X.st==='bite'){X.hk.t-=dt;X.bob.d=1;if(X.hk.t<=0){const q=X.hk.q;q.st='flee';q.t=2;use();lose('늦었다. 미끼만 따먹고 달아났다');sfx('fail');}}
      else if(X.st==='fight'){const H=X.hk,q=H.q,hold=(S.down&&!X.skip)||S.keys.has('Space');H.t+=dt;H.nx-=dt;H.pw=Math.max(.45,H.pw-dt*.035);/* 갈수록 지친다 */if(H.nx<=0){if(H.sg>0){H.sg=0;H.nx=rnd(1,2.1)-q.f.h;}else{H.sg=1;H.nx=rnd(.6,1.2)+q.f.h*1.4;H.dir=-H.dir;X.rip.push({x:q.x,y:q.y,t:0,s:1.8});}}
        const g=1-war/340;H.ten+=((hold?(H.sg?66*H.pw:17):(H.sg?6:-52))*g)*dt;H.ten=clampN(H.ten,0,101);H.D+=(hold?(H.sg?-5:-(23+war*.06)/Math.sqrt(H.pw)):(H.sg?19*H.pw:2.5))*dt;if(H.sg)X.sh=.2;
        const px=X.man.x+(spot.boat?0:70),py=X.man.y-70,k=clampN(H.D/115,0,1),bx=px+(480-px)*k*1.1+H.dir*Math.sin(H.t*2.2)*(H.sg?84:34),by=py-(py-(WT+90))*k;q.x+=(bx-q.x)*Math.min(1,dt*3);q.y+=(clampN(by,WT+20,WB+8)-q.y)*Math.min(1,dt*3);q.a=Math.atan2(q.y-by,H.dir);X.bob.x=q.x;X.bob.y=q.y;if(Math.random()<dt*(H.sg?9:2))X.rip.push({x:q.x+rnd(-14,14),y:q.y+rnd(-8,8),t:.3,s:.9});
        if(H.ten>=100){use();q.st='flee';q.t=2.5;lose('줄이 툭 끊어졌다!');sfx('fail');}else if(H.D>=118){use();q.st='flee';q.t=2.5;lose('바늘이 빠졌다. 놓쳤다!');sfx('fail');}
        else if(H.D<=0){use();X.L.splice(X.L.indexOf(q),1);if(q.f.k==='pearl'){X.got.push({k:'pearl'});S.say(480,210,'조개 속에서 진주가 나왔다!','#ffe27a',34);}else{X.got.push({k:q.f.k,cm:q.cm});S.say(480,210,`${GAME[q.f.k].ic} ${GAME[q.f.k].n} ${q.cm}cm!`,'#ffe27a',36);}sfx('win');lose('');}}
      // 고기
      for(const q of X.L){if(q.st==='hook')continue;q.t-=dt;let v=q.v;const b=X.bob,near=X.st==='wait'&&b.w>.35?Math.hypot(b.x-q.x,b.y-q.y):1e9;
        if(q.st==='flee'){v=170;if(q.t<=0){q.st='roam';q.shy=3;}}
        else if(q.st==='near'||q.st==='nib'){if(X.st!=='wait'){q.st='roam';}else{const a=Math.atan2(b.y-q.y,b.x-q.x);q.a=a;if(near>16+q.sz*.6)v=46;else{v=0;if(q.st==='near'){q.st='nib';q.n=rint(1,3);q.t=rnd(.35,.9);}else if(q.t<=0){if(q.n-->0){b.d=.45;q.t=rnd(.4,.95);X.rip.push({x:b.x,y:b.y,t:.2,s:.6});sfx('click',{vol:.25,gap:.05});}else{X.st='bite';X.hk={q,t:clampN(.62+int/210-q.f.h*.9,.45,1.05)};X.rip.push({x:b.x,y:b.y,t:0,s:1.3});sfx('drum',{vol:.6});}}}}}
        else{q.shy=Math.max(0,q.shy-dt);if(q.st==='roam'&&q.t<=0){q.t=rnd(1.2,3.4);q.a+=rnd(-1.1,1.1);}if(q.st==='pass'&&q.t<=0)q.gone=true;const R=(74+int*.55)*BAITS[bait].see*(X.rain>0?1.5:1);if(near<R&&!q.shy&&!X.L.some(o=>o.st==='near'||o.st==='nib')&&Math.random()<dt*(1.5-q.f.h*1.6))q.st='near';}
        q.x+=Math.cos(q.a)*v*dt+(q.st==='roam'?spot.flow*.1*dt:0);q.y+=Math.sin(q.a)*v*dt*.7;if(q.st==='roam'){if(q.y<WT+24){q.y=WT+24;q.a=-q.a;}if(q.y>WB-14){q.y=WB-14;q.a=-q.a;}if(q.x<30&&Math.cos(q.a)<0||q.x>PLW-30&&Math.cos(q.a)>0)q.a=Math.PI-q.a;}else q.y=clampN(q.y,WT+16,WB-6);}
      X.L=X.L.filter(q=>!q.gone&&q.x>-90&&q.x<PLW+90);X.sh=Math.max(0,X.sh-dt);},
    draw(S,ctx){const t=S.t,win=season==='겨울',fall=season==='가을',sky=night?['#1c2740','#44506e']:X.rain>0?['#7f929c','#b3bdb8']:['#9fc9de','#efe3c2'],wat=night?['#1d3a52','#12263a']:sea?['#4f9ab4','#1f5a7c']:['#6aa79b','#2d6660'];
      let g=ctx.createLinearGradient(0,0,0,WT);g.addColorStop(0,sky[0]);g.addColorStop(1,sky[1]);ctx.fillStyle=g;ctx.fillRect(0,0,PLW,WT);if(!sea||!spot.boat){plHill(ctx,WT-14,58,night?'#26344a':win?'#c9d2d4':'#7f9a94',.006);plHill(ctx,WT+2,34,night?'#1f2f3a':win?'#aebabb':fall?'#a07a42':'#64835a',.012);}
      g=ctx.createLinearGradient(0,WT,0,PLH);g.addColorStop(0,wat[0]);g.addColorStop(1,wat[1]);ctx.fillStyle=g;ctx.fillRect(0,WT,PLW,PLH-WT);
      ctx.strokeStyle='rgba(255,255,255,.13)';ctx.lineWidth=2;for(let i=0;i<34;i++){const y=WT+10+i*i*.32+i*2,x=((i*197+t*spot.flow*(1+i*.03))%(PLW+160))-80,w=20+i*2.4;if(y>PLH)break;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+w/2,y-3-i*.08,x+w,y);ctx.stroke();}
      if(spot===SPOT.river.shoal||spot===SPOT.sea.rock)for(const [x,y,s] of [[300,190,34],[610,250,46],[820,175,30],[430,360,38],[760,390,44]]){ctx.fillStyle='rgba(0,0,0,.2)';ctx.beginPath();ctx.ellipse(x,y+s*.3,s*1.25,s*.42,0,0,7);ctx.fill();ctx.fillStyle=night?'#3b444a':'#7b7f78';ctx.beginPath();ctx.ellipse(x,y,s,s*.55,0,0,7);ctx.fill();ctx.fillStyle=night?'#4c565c':'#9a9d92';ctx.beginPath();ctx.ellipse(x-s*.2,y-s*.16,s*.55,s*.26,0,0,7);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.4)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y+s*.16,s*1.1,s*.5,0,.2,2.9);ctx.stroke();}
      if(spot===SPOT.river.pool){ctx.fillStyle='rgba(8,24,30,.35)';ctx.beginPath();ctx.ellipse(540,300,270,110,0,0,7);ctx.fill();}
      for(const q of X.L){ctx.save();ctx.translate(q.x,q.y);const hk=q.st==='hook',s=q.sz,wg=Math.sin(t*(hk?22:q.st==='flee'?18:6)+q.big*9)*.28;ctx.scale(1,.72);ctx.rotate(q.a);ctx.globalAlpha=hk?.8:.42;ctx.fillStyle='#0c1a22';ctx.beginPath();if(q.f.k==='octopus'){ctx.ellipse(0,0,s*.7,s*.5,0,0,7);for(let i=-2;i<3;i++){ctx.moveTo(-s*.3,i*4);ctx.quadraticCurveTo(-s,i*7+wg*14,-s*1.6,i*5+wg*24);ctx.lineTo(-s*.3,i*4+3);}}else if(q.f.k==='turtle'||q.f.k==='pearl'){ctx.ellipse(0,0,s*.8,s*.62,0,0,7);if(q.f.k==='turtle')ctx.ellipse(s*.95,0,s*.24,s*.2,0,0,7);}else{ctx.ellipse(0,0,s,s*(q.f.k==='catfish'?.27:.36),0,0,7);ctx.moveTo(-s*.8,0);ctx.lineTo(-s*1.55,s*(.36+wg));ctx.lineTo(-s*1.3,s*wg*.5);ctx.lineTo(-s*1.55,s*(-.36+wg));}ctx.fill();ctx.restore();}ctx.globalAlpha=1;
      for(const r of X.rip){ctx.strokeStyle=`rgba(255,255,255,${.65*(1-r.t/1.1)})`;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(r.x,r.y,(6+r.t*36)*r.s,(3+r.t*18)*r.s,0,0,7);ctx.stroke();}
      if(X.box){ctx.save();ctx.translate(X.box.x,X.box.y+Math.sin(t*3)*3);ctx.rotate(Math.sin(t*1.7)*.12);ctx.fillStyle='#6b4522';ctx.fillRect(-20,-14,40,24);ctx.fillStyle='#8a5c2e';ctx.fillRect(-22,-19,44,9);ctx.fillStyle='#d9b45a';ctx.fillRect(-4,-14,8,10);ctx.restore();}
      // 물가 · 배
      if(spot.boat){ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(480,526,210,22,0,0,7);ctx.fill();ctx.fillStyle='#5a3a1e';ctx.beginPath();ctx.moveTo(270,484);ctx.quadraticCurveTo(480,560,690,484);ctx.lineTo(646,532);ctx.quadraticCurveTo(480,572,314,532);ctx.fill();ctx.strokeStyle='#8a6236';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(270,484);ctx.quadraticCurveTo(480,560,690,484);ctx.stroke();}
      else{ctx.fillStyle=night?'#2c3428':win?'#d5d9d2':sea?'#cdb888':fall?'#a08a4c':'#7d9450';ctx.beginPath();ctx.moveTo(0,WB+4);for(let x=0;x<=PLW;x+=48)ctx.lineTo(x,WB+16+Math.sin(x*.013)*16+x*.03);ctx.lineTo(PLW,PLH);ctx.lineTo(0,PLH);ctx.fill();if(spot===SPOT.sea.pier){ctx.fillStyle='#6d4c2a';ctx.fillRect(30,468,250,20);for(let x=40;x<280;x+=34){ctx.fillStyle='#523719';ctx.fillRect(x,486,9,54);}}
        if(spot===SPOT.river.reed)for(let i=0;i<46;i++){const x=i*22-6,h=54+(i*37%46),y=WB+36+(i*13%22);ctx.strokeStyle=night?'#39452f':fall||win?'#b39a56':'#6f8a3a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+4,y-h*.6,x+10+Math.sin(t*1.4+i)*7,y-h);ctx.stroke();ctx.fillStyle='#8a6a3c';ctx.beginPath();ctx.ellipse(x+10+Math.sin(t*1.4+i)*7,y-h,3.5,10,.2,0,7);ctx.fill();}}
      const M=X.man;plMan(ctx,me,M.x,M.y+14,128,false,0,Math.floor(t*1.5)%2);const bend=X.st==='fight'?X.hk.ten/100:0,tx=M.x+92-bend*18,ty=M.y-122+bend*52+(X.sh?rnd(-3,3):0);ctx.strokeStyle='#7a5426';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(M.x+14,M.y-34);ctx.quadraticCurveTo(M.x+58,M.y-98-bend*16,tx,ty);ctx.stroke();
      const b=X.bob;if(b){let bx=b.x,by=b.y;if(X.st==='fly'){const k=b.t/.55;bx=tx+(b.x-tx)*k;by=ty+(b.y-ty)*k-Math.sin(k*Math.PI)*70;}ctx.strokeStyle=X.st==='fight'&&X.hk.ten>75?'#ff8a6a':'rgba(255,255,255,.75)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo((tx+bx)/2,(ty+by)/2+(X.st==='fight'?0:34),bx,by);ctx.stroke();if(X.st!=='fight'){const dy=b.d*13+Math.sin(t*3)*1.5;ctx.save();ctx.beginPath();ctx.rect(bx-14,by-40,28,X.st==='fly'?80:41);ctx.clip();ctx.fillStyle='#d8452f';ctx.fillRect(bx-4,by-19+dy,8,11);ctx.fillStyle='#fff';ctx.fillRect(bx-4,by-8+dy,8,10);ctx.fillStyle='#2b2016';ctx.fillRect(bx-1.5,by-27+dy,3,9);ctx.restore();if(X.st==='bite')plText(ctx,'!',bx,by-46,44,'#ffe27a');}}
      if(X.bird){const k=X.bird.t,u=k<1?k:2-k*.9,y=-40+(X.bird.y+40)*Math.max(0,Math.min(1,u)),x=X.bird.x+(k-1)*170;ctx.save();ctx.translate(x,y);ctx.fillStyle=sea?'#f2f2ec':'#2f8fb0';const f=Math.sin(t*20)*13;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-18,-16-f,-34,-4-f);ctx.quadraticCurveTo(-16,-2,0,7);ctx.quadraticCurveTo(16,-2,34,-4-f);ctx.quadraticCurveTo(18,-16-f,0,0);ctx.fill();ctx.restore();}
      if(X.rain>0){ctx.strokeStyle='rgba(220,235,245,.4)';ctx.lineWidth=1.5;for(let i=0;i<70;i++){const x=(i*137+t*90)%PLW,y=(i*71+t*620)%PLH;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+17);ctx.stroke();}}
      if(X.st==='fight'){const H=X.hk;ctx.fillStyle='rgba(12,16,14,.8)';ctx.fillRect(290,56,380,60);plText(ctx,H.sg?'날뛴다! 줄을 놓아 주세요':'지금 감으세요',480,72,19,H.sg?'#ff9a7a':'#cfe6b8');ctx.fillStyle='#000';ctx.fillRect(310,92,340,14);ctx.fillStyle=H.ten>75?'#e0503a':H.ten>50?'#e8b04a':'#7fc46a';ctx.fillRect(312,94,336*Math.min(100,H.ten)/100,10);plText(ctx,'줄',300,99,13);const y0=WT+20,y1=WB-10;ctx.fillStyle='#000a';ctx.fillRect(PLW-30,y0,12,y1-y0);ctx.fillStyle='#ffd97a';ctx.fillRect(PLW-34,y0+(y1-y0)*(1-clampN(H.D/118,0,1))-4,20,8);}
      ctx.fillStyle='rgba(14,20,18,.78)';ctx.fillRect(0,0,PLW,40);plText(ctx,Math.max(0,Math.ceil(TM-S.t))+'초',44,20,22,'#ffe27a');plText(ctx,`미끼 ${Math.max(0,X.left)}개`,130,20,18);let s=X.got.map(o=>o.gold?`📦${o.gold}`:o.k==='pearl'?'💎':`${GAME[o.k].ic}${o.cm}`).join('  ');plText(ctx,s?'바구니  '+s:'바구니가 비어 있다',PLW-16,20,17,s?'#ffe27a':'#aab3a8','right');
      if(X.nt>0&&X.note&&!X.end){ctx.globalAlpha=Math.min(1,X.nt);plText(ctx,X.note,480,X.st==='fight'?138:64,20,X.nc);ctx.globalAlpha=1;}}});}

fishGo=async function(rid,sk){const r=R(rid),me=meOf(),s=spotsOf(r)[sk],bk=BAITS[me.baitK]?me.baitK:'worm',b=BAITS[bk],w=wildWhy(r),cost=b.c+((s||{}).c||0);if(!s||w)return toast(w);if(huntPurse(r,G.player)<cost)return toast(lackMsg('gold'));if(UI._wild)return;UI._wild=true;
  try{cmdPopClose();if(!mgAP())return;if(cost)huntPay(r,G.player,-cost);const pool=fishPool(r,sk,bk),sg=spotSign(r,sk),num=s.boat?6:4,sea=isSea(r),got=[],h=new Date().getHours();
    const v=await plFish({me:{...gbCard(me),int:ST(me,'int')},pool,spot:s,sea,bait:bk,num,night:h>=20||h<5,season:[12,1,2].includes(G.month)?'겨울':[9,10,11].includes(G.month)?'가을':'',abundance:sg[1]});
    let L=v&&v.got;if(!L){L=[];for(let i=0;i<num;i++){const f=fishDraw(pool);if(Math.random()<fishOdds(me,f.h,{h:bk==='shrimp'?.08:.02})*Math.min(1.1,sg[1])*.8)L.push(f.k==='pearl'?{k:'pearl'}:{k:f.k,cm:Math.round(f.a+(f.z-f.a)*rnd(0,.8))});}}
    for(const x of L){if(x.gold){huntPay(r,G.player,x.gold);got.push({t:`📦 떠내려온 상자 (금전 ${x.gold})`});continue;}
      if(x.k==='pearl'){if(itemsOf(me).length<ITEM_HOLD){me.items=[...itemsOf(me),'pearl'];got.push({t:'💎 진주'});}else{huntPay(r,G.player,120);got.push({t:'진주 (금전 120)'});}continue;}
      const f=pool.find(p=>p.k===x.k),g=GAME[x.k],n=x.cm>f.a+(f.z-f.a)*.7?2:1;gameAdd(me,x.k,n);got.push({k:x.k,cm:x.cm,t:`${g.ic} ${g.n} ${x.cm}cm${n>1?' (값 두 배)':''}`});}
    gainExp(me,1,'int');const big=got.filter(g=>g.cm).sort((a,c)=>c.cm-a.cm)[0],best=me.fishBest;let rec='';if(big&&(!best||big.cm>best.cm)){me.fishBest={k:big.k,cm:big.cm};if(best&&big.cm>=60){rec=' 지금까지 잡은 것 가운데 가장 크다!';addFame(me,1,`${big.cm}cm ${cJo(GAME[big.k].n,'을','를')} 낚음`);}}
    logMsg('🎣 '+(got.length?`${r.displayName} ${s.n}에서 낚시를 했다 — ${got.map(g=>g.t).join(', ')}.${rec}`:`${r.displayName} ${s.n}에 하루 종일 앉아 있었지만 빈 바구니로 돌아왔다.`),'event');actSfx(got.length?'ok':'fail');
    await ask('🎣 낚시를 마쳤다',`<p>${got.length?got.map(g=>`<span class="tag">${g.t}</span>`).join(' '):'빈 바구니로 돌아왔습니다.'}</p>${rec?`<p style="color:#ffd36b">🏅${rec}</p>`:''}<p class="small muted">「사냥」의 「팔기」에서 팔 수 있습니다. 날것은 달이 바뀌면 절반이 상합니다.</p>`,[{label:'좋다',value:1,cls:'primary'}]);
  }catch(e){console.error(e);}finally{UI._wild=false;refreshAll();}};
function baitPick(k){meOf().baitK=k;renderPlace();sfx('click');}
fishHTML=function(r){const me=meOf();if(!me||me.location!==r.id||!(hasPort(r)||isSea(r)))return '';const w=wildWhy(r),g=huntPurse(r,G.player),B=me.fishBest,bk=BAITS[me.baitK]?me.baitK:'worm';
  return `<div class="cmd"><h4>🎣 ${isSea(r)?'바다':'강'}낚시 <span class="small muted">행동력 1</span></h4><p class="small">터를 고르면 물가로 나가 직접 찌를 던집니다. 터마다 사는 고기가 다르고, 낌새는 달마다 바뀝니다.</p>${w?`<p class="small lack-note">${esc(w)}</p>`:''}
    <div class="cp-tabs">${Object.entries(BAITS).map(([k,b])=>`<button class="${k===bk?'on':''}" onclick="baitPick('${k}')" title="${b.d}">미끼 · ${b.n}${b.c?` (${b.c}금)`:''}</button>`).join('')}</div>
    ${Object.entries(spotsOf(r)).map(([k,s])=>{const c=BAITS[bk].c+(s.c||0);return `<div class="opi-row wild-s"><span><b>${s.ic} ${s.n}</b> <small class="muted">${s.d}</small><br><small>👀 ${spotSign(r,k)[0]}</small></span><span><button class="small primary" onclick="fishGo(${r.id},'${k}')" ${w||g<c?'disabled':''}>나간다${c?` · ${c}금`:''}</button></span></div>`;}).join('')}
    ${B?`<p class="small muted">🏅 낚시 기록 · ${GAME[B.k].n} ${B.cm}cm</p>`:''}${gameN(me)?`<div class="line"><button class="small" onclick="sellGo()">🧺 잡은 것 ${gameN(me)}개 팔러 가기</button></div>`:''}</div>`;};

// 인물 창의 소지품에 잡은 것도 보인다
DET_BAG.push((o,mine)=>gameN(o)?`<div class="bagrow"><span>🧺 <b>사냥·낚시로 얻은 것</b> ${Object.entries(gameOf(o)).filter(([k])=>GAME[k]).map(([k,n])=>`<span class="tag">${GAME[k].ic} ${GAME[k].n} ${n}</span>`).join(' ')}</span>${mine&&o.location&&!o.travel&&!o.marching?'<button class="small" onclick="sellGo()">시장에서 팔기</button>':''}</div>`:'');
{const _od=officerDetail;officerDetail=function(id){const r=_od.apply(this,arguments),o=OFF(id),its=$('modal-box')&&$('modal-box').querySelector('.det-items');if(its&&o&&gameN(o))its.insertAdjacentHTML('beforeend',` <span class="small">🧺 사냥·낚시로 얻은 것 ${gameN(o)}개</span>`);return r;};}
