/* ============================================================================
   전쟁과 약탈의 흔적: 고을 그림(city.js)에 그 고을이 겪은 일이 보인다
   - r.scars = {war:{t,v,by,fell,siege}, raid:{t,v,by,win}, riot:{t,v}} : 언제(턴), 얼마나(0~1), 누구에게. 달이 지날수록 옅어지고 피해 복구로 빨리 아문다.
   - 전쟁: 불탄 집·무너진 성벽과 성문·꺾인 나무·꽂힌 화살·그을린 땅. 싸운 뒤 두 달은 불이, 넉 달까지는 연기가 오른다.
   - 약탈: 털린 창고와 장터·흩어진 곡식과 깨진 독·끊어진 우리와 사라진 가축. 집은 대개 남는다.
   - 봉기: 관청 둘레의 작은 불과 부서진 집 몇 채.
   - 싸움이 끝나고 두 달째부터는 목수와 짐꾼이 부서진 집을 고친다.
   건물이 부서진 정도(r.damage)는 예전 그대로 수입·수확에 쓰이고, 여기서는 그림만 다룬다.
   ============================================================================ */
const SCAR_LIFE={war:10,raid:6,riot:4};// 흔적이 남는 달수
Object.assign(CITY_FILES,{fire:'08_효과/59_화공_불꽃.webp',smoke:'08_효과/60_화공_연기.webp',rubble:'04_성곽/54_무너진_성벽_잔해.webp',gate2:'04_성곽/106_성문_심각파손.webp',arrowG:'08_효과/56_화살_지면.webp',log:'12_지형소품/194_쓰러진_나무.webp'});
function scarAdd(r,k,v,o={}){if(!r||!(v>0))return;const old=r.scars&&r.scars[k],s=old?scarS(k,old):0;if(o.fight&&s>=.3)return;/* 작은 싸움이 큰 전쟁의 기록을 지우지 않게 */const x=(r.scars=r.scars||{})[k]={t:G.turn,v:Math.min(1,Math.max(v,s*.8+v*.4)),...o};if(k==='war'&&s>.3){if(old.siege)x.siege=true;if(old.fell||old.broke)x.broke=true;}scarRefresh(r);}
const scarS=(k,x)=>Math.max(0,x.v*(1-(G.turn-x.t)/SCAR_LIFE[k]));
// 지금 남은 흔적 {war:{s,age,…}, …}. 없으면 null
function scarNow(r){if(!r.scars)return null;const O={};let any=false;for(const k in SCAR_LIFE){const x=r.scars[k];if(!x)continue;const s=scarS(k,x);if(s<=.04){delete r.scars[k];continue;}O[k]={...x,s,age:G.turn-x.t};any=true;}return any?O:null;}
// 피해 복구: 고친 만큼 흔적도 지운다
function scarMend(r,g){if(r.scars)for(const k in r.scars){r.scars[k].v-=g*2;if(r.scars[k].v<=.04)delete r.scars[k];}scarRefresh(r);}
function scarRefresh(r){if(typeof CV!=='undefined'&&CV.city&&CV.rid===r.id){CV.city=cityModel(r);CV.bgKey='';}}
// ---------- 언제 남나 ----------
{const _ab=applyBattle;applyBattle=function(spec,res,m){const t=spec.region,a=spec.att.nation,out=_ab.apply(this,arguments);if(!res.bloodless&&t&&t.id!=null){const r=R(t.id),won=res.winner==='att';scarAdd(r,'war',won?(spec.siege?1:.75):(spec.siege?.6:.38),{by:a,fell:won,siege:!!spec.siege});if(won&&m&&m.raid)scarAdd(r,'raid',.7,{by:a,win:true});}return out;};}
{const _rr=raidRun;raidRun=async function(n,from,to){const x=await _rr.apply(this,arguments);if(x&&x.ok){const r=R(to);const who=x.known||isPlayer(n)?n:null;scarAdd(r,'raid',x.win?.85:.32,{by:who,win:x.win});if(x.win&&x.seen)scarAdd(r,'war',.3,{by:who,fight:true});}return x;};}
// ---------- 마을 만들기에 끼어들기 (city.js cityModel이 부른다) ----------
// 사람과 가축의 수
function scarStage(r,stage){const S=scarNow(r);if(!S)return null;const w=S.war?S.war.s:0,d=S.raid?S.raid.s:0,q=S.riot?S.riot.s:0;stage.people=Math.max(3,Math.round(stage.people*(1-.45*w)*(1-.25*d)*(1-.2*q)));stage.animals=Math.round(stage.animals*(1-.5*w)*(1-.8*d));return S;}
function scarCity(c,S,off){const w=S.war?S.war.s:0,d=S.raid?S.raid.s:0,q=S.riot?S.riot.s:0,siege=S.war&&S.war.siege,broke=S.war&&(S.war.fell||S.war.broke),WALL=/^(wallH|wallV|tower|gate)$/;c.scar=S;c.fx=[];c.decals=[];
  c.compounds.forEach((b,i)=>{const p=crand(i,off+77),z=crand(i,off+78),wall=WALL.test(b.key);b.no=i;if(!CITY_FILES[b.key+'_d']&&!(b.key==='barracks'||b.key==='command'))return;
    if(wall){if(!siege){if(p<w*.25)b.damaged=true;return;}if(p<w*.85)b.damaged=true;if(b.key==='gate'){if(broke&&w>.3)b.img='gate2';else if(w>.3)b.damaged=true;}else if(b.key!=='tower'&&z<w*(broke?.38:.18))b.img=b.key==='wallH'?'rubble':'rubbleV';return;}
    if(p<w*.75)b.damaged=true;if(z<w*.36&&b.key!=='rice')b.burnt=b.damaged=true;
    const shop=b.key==='storage'||b.key==='market'||b.key==='inn';if(shop?p<d*1.4:p<d*(b.house?.32:.55))b.damaged=true;if(z<d*.09&&b.key!=='rice')b.burnt=b.damaged=true;
    if(p<q*.35)b.damaged=true;});
  // 약탈: 크게 털렸으면 창고와 장터는 반드시 부서져 있다
  if(d>.35)for(const k of ['storage','market']){const L=c.compounds.filter(b=>b.key===k);if(L.length&&!L.some(b=>b.damaged))L[0].damaged=true;}
  if(w>.5&&!c.compounds.some(b=>b.burnt)){const b=c.compounds.find(b=>b.house&&b.damaged)||c.compounds.find(b=>b.house);if(b)b.burnt=b.damaged=true;}
  c.props.forEach((p,i)=>{if(!['pine','tree','oldtree'].includes(p.key)||crand(i,off+140)>=w*.45)return;p.key=crand(i,off+141)<.5?'log':'stump';p.size=p.key==='log'?84:56;});
  // 불과 연기: 싸움은 달이 넘어갈 때 벌어지므로 다음 달(age 1)까지 가장 세고, 그다음 달은 잔불, 그 뒤로는 연기만
  const hurt=c.compounds.filter(b=>b.damaged&&!WALL.test(b.key)&&b.key!=='rice').sort((a,b)=>(!!b.burnt-!!a.burnt)||crand(a.no,off+90)-crand(b.no,off+90)),hot=(x,s)=>x?x.age<=1?s:x.age===2?s*.55:0:0,h=Math.max(hot(S.war,w)*8,hot(S.raid,d)*2.6,hot(S.riot,q)*4),smk=Math.max(S.war&&S.war.age<=4?w*6:0,S.raid&&S.raid.age<=2?d*2:0,h);
  hurt.slice(0,Math.ceil(Math.max(h,smk))).forEach((b,i)=>{if(i<Math.round(h)){const n=b.burnt?3:2;for(let j=0;j<n;j++)c.fx.push({kind:'fx',key:'fire',x:b.x+(crand(b.no*5+j,off+91)-.5)*b.size*.5,y:b.y+2+j,lift:b.size*(.12+crand(b.no*5+j,off+92)*.34),size:b.size*(.26+crand(b.no*5+j,off+93)*.16),ph:crand(b.no*5+j,off+94)*4});}
    if(i<Math.round(smk))c.fx.push({kind:'fx',key:'smoke',x:b.x+(crand(b.no,off+95)-.5)*b.size*.3,y:b.y+6,lift:b.size*.5,size:b.size*.5,ph:crand(b.no,off+96)*6});});
  // 땅에 남은 것
  const D=c.decals,near=(b,n,salt,k,rx=.62,ry=.3)=>{for(let j=0;j<n;j++)D.push({k,x:b.x+(crand(b.no*9+j,salt)-.5)*b.size*2*rx,y:b.y+b.size*.02+crand(b.no*9+j,salt+1)*b.size*ry,n:b.no*9+j});};
  for(const b of c.compounds){if(b.burnt)D.push({k:'scorch',x:b.x,y:b.y-b.size*.12,r:b.size*.72,a:.62});else if(b.damaged&&w>.15&&!WALL.test(b.key))D.push({k:'scorch',x:b.x,y:b.y-b.size*.1,r:b.size*.5,a:.32*Math.min(1,w*1.6)});
    if(b.damaged&&!WALL.test(b.key))near(b,b.burnt?4:Math.round(1+1.4*w),off+200,'plank',.5,.2);
    if(d>.12&&(b.key==='storage'||b.key==='market'||b.key==='inn')){near(b,Math.round(2+4*d),off+210,'grain',.7,.42);near(b,Math.round(1+3*d),off+220,'sack',.75,.42);near(b,Math.round(1+3*d),off+230,'pot',.75,.45);}
    else if(d>.3&&b.house&&b.damaged)near(b,2,off+235,'pot',.6,.36);}
  const gate=c.compounds.find(b=>b.key==='gate'),mid=gate||{x:(c.zones[0]||{x:300}).x+260,y:600};
  if(w>.08)for(let j=0;j<Math.round(34*w);j++){const near2=j%3!==0;D.push({k:'arrow',x:near2?mid.x+(crand(j,off+240)-.5)*560:140+crand(j,off+240)*1260,y:near2?mid.y-30+crand(j,off+241)*210:190+crand(j,off+241)*700,n:j});}
  if(w>.2)for(let j=0;j<Math.round(9*w);j++)D.push({k:'mud',x:mid.x+(crand(j,off+250)-.5)*620,y:mid.y+20+crand(j,off+251)*260,r:46+crand(j,off+252)*60,a:.3});
  if(d>.45){const m=c.compounds.find(b=>b.key==='market')||c.compounds.find(b=>b.key==='storage');if(m)D.push({k:'cart',x:m.x+m.size*.62,y:m.y+m.size*.3,n:1});}
  c.penGap=Math.max(d>.2?.35+d*.4:0,w>.4?w*.4:0);
  // 고치는 사람들: 다음 달부터 목수와 짐꾼이 부서진 집을 돈다
  const age=Math.min(...Object.values(S).map(x=>x.age)),fix=c.compounds.filter(b=>b.damaged&&!WALL.test(b.key));if(age>=2&&fix.length)c.agents.forEach((a,i)=>{if(i%4)return;const b=fix[(i/4)%fix.length],k=crand(i,off+260)*30;a.key='civ'+['87','103','87','102'][(i/4)%4];a.local=true;a.path=[{x:b.x-34+k,y:b.y+24},{x:b.x+18+k,y:b.y+32}];});}
// ---------- 그리기 ----------
// 불탄 그림·뒤집은 잔해는 한 번만 굽는다
const SCAR_IMG={};
function scarImg(k){if(SCAR_IMG[k])return SCAR_IMG[k];const flip=k==='rubbleV',im=cityImg(flip?'rubble':k.slice(6));if(!im||!im.width)return null;const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');if(flip){g.translate(c.width,0);g.scale(-1,1);g.drawImage(im,0,0);}else{g.drawImage(im,0,0);g.globalCompositeOperation='source-atop';const q=g.createLinearGradient(0,c.height*.15,0,c.height*.9);q.addColorStop(0,'rgba(14,10,8,.86)');q.addColorStop(.55,'rgba(24,16,12,.68)');q.addColorStop(1,'rgba(30,20,14,.38)');g.fillStyle=q;g.fillRect(0,0,c.width,c.height);}return SCAR_IMG[k]=c;}
function scarFx(ctx,th,im){const t=CV.t;if(th.key==='fire'){const f=Math.floor(t*8+th.ph*3)%4,s=th.size*(1+.07*Math.sin(t*9+th.ph*5));ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(th.x,th.y-th.lift-s*.3,2,th.x,th.y-th.lift-s*.3,s*1.1);g.addColorStop(0,'rgba(255,140,40,.32)');g.addColorStop(1,'rgba(255,90,20,0)');ctx.fillStyle=g;ctx.fillRect(th.x-s*1.2,th.y-th.lift-s*1.5,s*2.4,s*2.4);ctx.restore();ctx.drawImage(im,f*64,0,64,64,th.x-s/2,th.y-th.lift-s*.9,s,s);return;}
  // 연기: 피어올라 커지며 옅어진다
  for(let i=0;i<4;i++){const k=((t*.16+th.ph*.17+i/4)%1),s=th.size*(.55+k*1.15);ctx.save();ctx.globalAlpha=.62*Math.min(1,k*5)*(1-k);ctx.drawImage(im,((i+Math.floor(th.ph))%4)*64,0,64,64,th.x-s/2+k*34+Math.sin(t*.7+i*2+th.ph)*5,th.y-th.lift-s*.6-k*118,s,s);ctx.restore();}}
// 땅에 굽는 것: 그을음 → 흙 → 흩어진 물건
function scarGround(g,c){if(!c.decals)return;const R2=(n,s)=>crand(n,s+500);
  for(const o of c.decals)if(o.k==='scorch'||o.k==='mud'){g.save();g.translate(o.x,o.y);g.scale(1,.42);const q=g.createRadialGradient(0,0,o.r*.1,0,0,o.r),col=o.k==='mud'?'92,68,42':'22,16,12';q.addColorStop(0,`rgba(${col},${o.a})`);q.addColorStop(.6,`rgba(${col},${o.a*.6})`);q.addColorStop(1,`rgba(${col},0)`);g.fillStyle=q;g.beginPath();g.arc(0,0,o.r,0,7);g.fill();g.restore();}
  const ar=cityImg('arrowG');for(const o of c.decals.slice().sort((a,b)=>a.y-b.y)){const n=o.n||0;g.save();g.translate(o.x,o.y);
    if(o.k==='plank'){g.rotate((R2(n,1)-.5)*2.4);const L=11+R2(n,2)*13;g.fillStyle='rgba(20,14,8,.35)';g.fillRect(-L/2+1,1.5,L,3.6);g.fillStyle=R2(n,3)<.4?'#3a2a1e':'#7a5734';g.fillRect(-L/2,-2,L,3.6);g.fillStyle='rgba(255,230,180,.22)';g.fillRect(-L/2,-2,L,1.4);}
    else if(o.k==='arrow'){if(ar){if(n%2)g.scale(-1,1);g.drawImage(ar,-11,-20,22,22);}}
    else if(o.k==='grain'){for(let j=0;j<26;j++){const a=R2(n*31+j,4)*6.28,d=Math.sqrt(R2(n*31+j,5))*17;g.fillStyle=['#e9cf86','#d9b45c','#c79a45'][j%3];g.fillRect(Math.cos(a)*d,Math.sin(a)*d*.45,2.2,1.6);}}
    else if(o.k==='sack'){const f=R2(n,6)<.5?-1:1;g.scale(f,1);g.fillStyle='rgba(20,14,8,.35)';g.beginPath();g.ellipse(1,3,13,4.5,0,0,7);g.fill();g.fillStyle='#b8925a';g.strokeStyle='#6d4f2b';g.lineWidth=1.4;g.beginPath();g.ellipse(0,-2,11,6.5,-.15,0,7);g.fill();g.stroke();g.fillStyle='#8d6a3c';g.beginPath();g.ellipse(9.5,-3,3,4,0,0,7);g.fill();g.fillStyle='#e9cf86';for(let j=0;j<12;j++)g.fillRect(11+R2(n*17+j,7)*11,-1+R2(n*17+j,8)*5,2.2,1.6);}
    else if(o.k==='pot'){g.fillStyle='rgba(20,14,8,.3)';g.beginPath();g.ellipse(0,3,11,4,0,0,7);g.fill();g.strokeStyle='#3b2417';g.lineWidth=1;for(let j=0;j<5;j++){const x=(R2(n*13+j,9)-.5)*20,y=(R2(n*13+j,10)-.5)*8,z=3+R2(n*13+j,11)*4;g.fillStyle=j%2?'#7b4a2f':'#5e3826';g.beginPath();g.moveTo(x-z,y+z*.5);g.lineTo(x-z*.3,y-z*.8);g.lineTo(x+z,y);g.lineTo(x+z*.3,y+z*.7);g.closePath();g.fill();g.stroke();}}
    else if(o.k==='cart'){g.fillStyle='rgba(20,14,8,.35)';g.beginPath();g.ellipse(4,8,40,9,0,0,7);g.fill();g.save();g.rotate(-.28);g.fillStyle='#7d5a35';g.strokeStyle='#4a321c';g.lineWidth=2;g.fillRect(-32,-12,56,14);g.strokeRect(-32,-12,56,14);g.beginPath();for(let x=-22;x<22;x+=11){g.moveTo(x,-12);g.lineTo(x,2);}g.stroke();g.beginPath();g.moveTo(24,-4);g.lineTo(52,-14);g.stroke();g.restore();for(const [x,y,ry] of [[-18,6,13],[32,8,5]]){g.strokeStyle='#4a321c';g.lineWidth=3.4;g.beginPath();g.ellipse(x,y,13,ry,0,0,7);g.stroke();g.lineWidth=1.6;g.beginPath();for(let a=0;a<3.1;a+=.785){g.moveTo(x-Math.cos(a)*13,y-Math.sin(a)*ry);g.lineTo(x+Math.cos(a)*13,y+Math.sin(a)*ry);}g.stroke();}}
    g.restore();}}
// 끊어진 우리
function scarPen(g,pen,gap,i){const P=[[pen.x,pen.y,1,0,pen.w],[pen.x+pen.w,pen.y,0,1,pen.h],[pen.x,pen.y+pen.h,1,0,pen.w],[pen.x,pen.y,0,1,pen.h]];P.forEach(([x,y,dx,dy,L],e)=>{const n=dx?6:4,s=L/n;for(let j=0;j<n;j++){const id=i*50+e*10+j,x0=x+dx*s*j,y0=y+dy*s*j;if(crand(id,700)<gap){if(crand(id,701)<.55){/* 바닥에 떨어진 가로대 */g.save();g.translate(x0+dx*s/2+6,y0+dy*s/2+9);g.rotate((crand(id,702)-.5)*1.8);g.fillStyle='#6b5438';g.fillRect(-s*.4,-2,s*.8,4);g.restore();}continue;}
    g.strokeStyle='#6b5438';g.lineWidth=4;g.beginPath();g.moveTo(x0,y0);g.lineTo(x0+dx*s,y0+dy*s);g.stroke();g.strokeStyle='#b29763';g.lineWidth=1.5;g.stroke();}});}
// 왼쪽 위 알림: 무슨 일을 겪었는지
const scarWhen=x=>{const m=(G.year*12+G.month-1)-x.age;return `${yrT(Math.floor(m/12))}년 ${(m%12+12)%12+1}월`;};
function scarLines(S){const L=[],by=x=>x.by?`${x.by}군`:'정체 모를 무리';if(S.war&&!S.war.fight)L.push([S.war.fell?'🔥':'🛡',`${scarWhen(S.war)} ${S.war.fell?(R(CV.rid)&&S.war.by===R(CV.rid).owner?`${by(S.war)}이 함락시킴`:`${by(S.war)}에 함락됨`):`${by(S.war)}의 공격을 막아 냄`}`]);if(S.raid)L.push([S.raid.win===false?'🛡':'🏚',`${scarWhen(S.raid)} ${S.raid.win===false?`${by(S.raid)}의 약탈을 막아 냄`:S.raid.fire?'곡물창고가 불탐':`${S.raid.by==='도적떼'?'도적떼':by(S.raid)}에게 약탈당함`}`]);if(S.riot)L.push(['✊',`${scarWhen(S.riot)} 백성이 봉기함`]);return L;}
function scarBadge(ctx,c,cv,dpr){const L=scarLines(c.scar);if(!L.length)return;ctx.save();ctx.setTransform(1,0,0,1,0,0);const f=14*dpr;ctx.font=`bold ${f}px "Malgun Gothic",sans-serif`;ctx.textAlign='left';ctx.textBaseline='middle';const w=Math.max(...L.map(l=>ctx.measureText(l[0]+' '+l[1]).width))+20*dpr,lh=f*1.55,h=L.length*lh+8*dpr,x=10*dpr,y=10*dpr;ctx.fillStyle='rgba(46,18,14,.86)';ctx.strokeStyle='#c8603f';ctx.lineWidth=1.5*dpr;ctx.beginPath();ctx.roundRect(x,y,w,h,7*dpr);ctx.fill();ctx.stroke();ctx.fillStyle='#ffe2cf';L.forEach((l,i)=>ctx.fillText(l[0]+' '+l[1],x+10*dpr,y+4*dpr+lh*(i+.5)));ctx.restore();}
