/* ============================================================================
   함께 하기 ⑤-3 놀이판: 씨름 · 격구 · 겨루기를 사람끼리 한 판에서 겨룬다 (play.js의 net)
   - 한 사람(sim)의 컴퓨터가 셈하고, 다른 사람은 누른 것을 보내고 모습을 받는다. {t:'pl', pid, op}
     op 'in' 누른 것·준비 · 'st' 모습 · 'hb' 살아 있음 · 'quit' 그만둠
   - 모두 「시작」을 누르면 시작한다. 맡겼거나 소식이 끊긴 사람은 컴퓨터가 대신 움직인다
   - 노름판(gamble.js)과 나라 대항 겨루기(match.js)가 쓴다. 활쏘기는 저마다 쏘아 점수를 견준다
   ============================================================================ */
const PN={cur:null,n:0},pnId=()=>MP.my+'p'+(++PN.n)+'.'+Math.random().toString(36).slice(2,6);
const PN_KEYS=['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
function pnNew({pid,sim,host,k,peers}){const now=()=>performance.now(),n={pid,sim:!!sim,host,k,peers:(peers||[]).map(p=>({i:p.i,k:p.k,on:false,auto:false,rdy:false,seen:0,out:false,say:[],acts:[],inp:{mx:300,my:300,keys:new Set(),ev:[]}})),evs:[],acts:[],st:[],wait:'상대가 준비하기를 기다립니다…',go:false,at:0,t0:now(),sn:0,tk:0};
  const send=(i,m)=>mpTo(i,{t:'pl',pid,...m});n.send=send;
  n.open=S=>{n.S=S;PN.cur=n;n.t0=now();n.tm=setInterval(()=>n.beat(),250);n.beat();};
  n.end=v=>{clearInterval(n.tm);if(PN.cur===n)PN.cur=null;if(v==null)for(const i of n.sim?n.peers.map(p=>p.i):[n.host])send(i,{op:'quit'});};
  n.press=()=>{const b=n.S.e.querySelector('[data-au]');if(b)b.click();};
  n.beat=()=>{const S=n.S,t=now();if(!S||S.out)return;
    if(!n.sim){if(t-n.sn>240){n.sn=t;send(n.host,{op:'in',r:S.on?1:0,a:S.auto?1:0,c:Math.round(t)});}if(mpSeat(n.host).gone||t-(n.at||n.t0)>(n.at?9000:90000)){toast('상대의 소식이 끊겨 놀이를 그만둡니다',3500);S.done(null);}return;}
    for(const p of n.peers){if(mpSeat(p.i).gone)p.out=true;p.on=!p.out&&p.rdy&&t-p.seen<3500;if(!p.out)send(p.i,{op:'hb',...(p.c!=null?{c:p.c,h:Math.round(t-p.ct)}:{})});}
    if(!n.go){const all=n.peers.every(p=>p.out||p.rdy);if(all&&!n.ra)n.ra=t;if(all&&!S.on&&t-n.ra>30000)n.press();
      if(S.on&&!n.sa)n.sa=t;if(S.on&&(all||t-n.sa>(n.peers.some(p=>!p.out&&!p.seen)?90000:30000))){n.go=true;n.wait='';S.t=0;n.tk=t;if(typeof sfx==='function')sfx('drum');}}
    else if(t-n.tk>400){/* 창이 가려져 그리기가 멈췄다: 셈은 이어 간다 */for(let k=Math.min(20,Math.floor((t-n.tk)/50));k>0&&!S.out;k--)S.tick(.05);}};
  n.got=(m,from)=>{const S=n.S,t=now();if(!S||S.out)return;
    if(n.sim){const p=n.peers.find(x=>x.i===from);if(!p)return;if(m.op==='quit'){p.out=true;return;}if(m.op!=='in')return;p.seen=t;if(Number.isFinite(m.c)){p.c=m.c;p.ct=t;}p.auto=!!m.a;if(m.r)p.rdy=true;if(Number.isFinite(m.mx)&&Number.isFinite(m.my)){p.inp.mx=clampN(m.mx,0,PLW);p.inp.my=clampN(m.my,0,PLH);}if(Array.isArray(m.ks))p.inp.keys=new Set(m.ks.slice(0,8));if(Array.isArray(m.ev)&&p.inp.ev.length<12)p.inp.ev.push(...m.ev.slice(0,6));if(Array.isArray(m.ac)&&p.acts.length<20)p.acts.push(...m.ac.slice(0,8));return;}
    if(from!==n.host)return;n.at=t;if(m.op==='hb'&&Number.isFinite(m.c)&&Number.isFinite(m.h)){const g=clampN((t-m.c-m.h)/2000,0,.25);n.lag=n.lag==null?g:n.lag*.8+g*.2;}/* 소식이 오는 데 걸리는 시간 */if(m.op==='quit'&&!(S.X&&S.X.end)){toast('상대가 놀이를 그만두었습니다',3500);S.done(null);return;}if(m.op==='st')n.st.push(m);};
  return n;}
{const _g=mpGot;mpGot=function(m,from){if(m&&m.t==='pl'){const n=PN.cur;if(n&&n.pid===m.pid)try{n.got(m,from);}catch(e){console.error(e);}return;}return _g.apply(this,arguments);};}
// 아직 시작 전이면 참 (둘 다 「시작」을 누를 때까지 멈춰 있다)
function pnWait(n,S){n.tk=performance.now();if(!n.sim&&!n.go&&n.st.length){n.go=true;n.wait='';}if(!n.go){S.t=0;S.ev.length=0;return true;}return false;}
const pnEv=(n,e,show)=>{n.evs.push(e);show(e,0);},pnOut=(n,m)=>{const E=n.evs;n.evs=[];for(const p of n.peers)if(!p.out)n.send(p.i,{op:'st',...m,E,...(p.say.length?{y:p.say.splice(0)}:{})});};

/* ---------- 격구 ---------- */
function pnPolo(n,S,X,dt,{team,side}){if(pnWait(n,S))return true;const r2=v=>Math.round(v*100)/100;
  if(n.sim){n.sn-=dt;n.ln=(n.ln||0)-dt;if(n.sn<=0||X.end&&!n.fin){n.sn=.06;if(X.end)n.fin=true;const L=n.ln<=0;if(L)n.ln=1;pnOut(n,{s:r2(S.t),R:X.R.map(r=>[Math.round(r.x*10)/10,Math.round(r.y*10)/10,r2(r.a),Math.round(r.v),r2(Math.max(0,r.sw)),r2(r.swA||0),r.g,Math.round(r.st),r.bo>0?1:0]),b:[X.ball.x,X.ball.y,X.ball.vx,X.ball.vy].map(v=>Math.round(v*10)/10),w:X.wait>0?1:0,T:X.T,z:X.end?1:0,...(L?{L:X.R.map(r=>({k:r.k,name:r.name,war:r.war,tm:r.tm,c:r.c}))}:{})});}return false;}
  // 보는 쪽: 누른 것을 보내고, 받은 모습을 부드럽게 잇는다
  if(X.end){X.end-=dt;if(X.end<=0){const o={};for(const r of X.R)if(!r.me)o[r.k]=r.g;S.done({me:X.R[0].g,goals:o,team:team?X.T.slice():null});}return true;}
  n.iv=(n.iv||[]).concat(S.ev.filter(e=>['+M','+Space','+KeyK'].includes(e))).slice(0,6);const ks=[...S.keys].filter(k=>PN_KEYS.includes(k)),q={mx:Math.round(S.mx),my:Math.round(S.my),ks},j=JSON.stringify(q);n.ic=(n.ic||0)-dt;if(!S.auto&&(n.iv.length||n.ic<=0&&j!==n.ij)){n.ic=.05;n.ij=j;n.sn=performance.now();n.send(n.host,{op:'in',r:1,a:0,c:Math.round(n.sn),...q,ev:n.iv});n.iv=[];}
  for(const m of n.st.splice(0)){if(Array.isArray(m.L)&&!n.ord){n.ord=m.L.map(d=>({k:String(d.k),name:String(d.name||'').slice(0,20),war:+d.war||50,tm:d.tm?1:0,c:/^#\w{6}$/.test(d.c)?d.c:'#ffd54a',me:d.k===n.k,x:0,y:0,a:0,v:0,sw:0,g:0,wk:0,st:100,bo:0,nw:true}));X.R=n.ord.slice().sort((a,b)=>(b.me?1:0)-(a.me?1:0));}if(!n.ord)continue;
    S.t=+m.s||0;(m.R||[]).forEach((d,i)=>{const r=n.ord[i];if(!r)return;r.nx=d[0];r.ny=d[1];r.a=d[2];r.v=d[3];if(d[4]>r.sw+.1)r.swA=d[5];r.sw=d[4];r.g=d[6];r.st=d[7];r.bo=d[8]?.2:0;if(r.nw||Math.hypot(r.nx-r.x,r.ny-r.y)>170){r.nw=false;r.x=r.nx;r.y=r.ny;}});
    const b=X.ball,far=Math.hypot(m.b[0]-b.x,m.b[1]-b.y)>200;b.nx=m.b[0];b.ny=m.b[1];b.vx=m.b[2];b.vy=m.b[3];if(far||X.wait){b.x=b.nx;b.y=b.ny;}X.wait=m.w?1:0;X.T=m.T||X.T;
    for(const e of m.E||[]){const r=n.ord.find(x=>x.k===e.k);plGoal(S,{team,side,t:e.g?1:0,me:!!(r&&r.me),nm:r?r.name:''});}for(const y of m.y||[])S.say(+y[0],+y[1],String(y[2]).slice(0,30),y[3],+y[4]||16);
    if(m.z&&!X.end){X.end=1.9;plPoloEnd(S,X,team,side);}}
  if(!n.ord)return true;/* 소식이 오는 동안 움직였을 만큼 앞당겨 그려 셈하는 쪽 화면과 맞춘다 (부드럽게 잇느라 뒤처지는 몫도 함께) */const k=1-Math.exp(-dt*18),ld=(n.lag||0)+.055,b=X.ball,bx=v=>clampN(v,24,PLW-24),by=v=>clampN(v,84,PLH-34);for(const r of X.R){r.nx+=Math.cos(r.a)*r.v*dt;r.ny+=Math.sin(r.a)*r.v*dt;r.x+=(bx(r.nx+Math.cos(r.a)*r.v*ld)-r.x)*k;r.y+=(by(r.ny+Math.sin(r.a)*r.v*ld)-r.y)*k;r.wk+=r.v*dt*.06;if(r.sw>0)r.sw-=dt;}
  if(!X.wait&&b.nx!=null){b.nx+=b.vx*dt;b.ny+=b.vy*dt;b.x+=(bx(b.nx+b.vx*ld)-b.x)*k;b.y+=(by(b.ny+b.vy*ld)-b.y)*k;}return true;}

/* ---------- 씨름: 서로 밀고, 기술을 걸고, 되받는다 ---------- */
function pnWrestle(n,S,X,dt,{mw,fw,zone,pos}){if(pnWait(n,S))return;if(X.fx&&(X.fx.t-=dt)<=0)X.fx=null;X.sh*=Math.pow(.02,dt);
  if(X.end){X.end-=dt;if(X.end<=0)S.done(clampN(Math.round(50+X.p/2),X.win?50:0,X.win?100:49));return;}
  const show=(e,i)=>{const mine=e.by===i,x=(mine?400:560)+X.p*1.6;if(e.k==='fx'){X.fx={k:e.mv,t:.5,me:mine};X.sh=mine?.18:-.18;const nm=PL_MV[e.mv][0];S.say(x,150,mine?nm+'!':e.r==='late'?nm+'에 걸렸다!':'당했다!',mine?'#ffe27a':'#ffb0a0',mine?34:30);sfx(mine?'hit':'fall');}
    else if(e.k==='tele'){if(!mine)sfx('talk');}else if(e.k==='push'){if(!mine)X.sh=e.q?-.18:.1;}else if(e.k==='end'){X.win=mine;X.tele=X.mt=null;X.end=1.7;S.txt=[];S.say(480,130,mine?'이겼다!':'졌다!',mine?'#ffe27a':'#ffb0a0',46);sfx(mine?'win':'fail');}};
  X.sp=1.25+S.t*.022;X.ph+=dt*X.sp;X.lock=Math.max(0,X.lock-dt);const ac=[];
  if(!S.auto)for(const e of S.ev){if(e[0]!=='+')continue;const c=e.slice(1),K=Object.keys(PL_MV);let mv=K.find(k=>PL_MV[k].includes(c));if(!mv&&c==='M'&&S.my>440){const i=Math.floor((S.mx-210)/184);if(S.mx>=210&&i<3)mv=K[i];}
    if(mv){if(X.tele||X.cd<=0)ac.push('m:'+mv);else S.say(480+X.p*1.6-90,210,'아직 숨이 차다','#ffd0a0',18);continue;}
    if((c==='Space'||c==='M')&&X.lock<=0){X.lock=.32;const d=Math.abs(pos()-.5),q=d<zone*.35?2:d<zone?1:0;ac.push('p:'+q);X.sh=q?.18:-.1;S.say(400+X.p*1.6,235,q>1?'영차!!':q?'영차!':'헛심!',q>1?'#ffe27a':q?'#fff':'#ffd0a0',q>1?28:q?22:18);if(q)sfx('drum',{gap:.05});}}
  if(!n.sim){if(ac.length)n.send(n.host,{op:'in',r:1,a:0,ac});for(const t of [X.tele,X.mt])if(t)t.t=Math.max(0,t.t-dt);X.cd=Math.max(0,X.cd-dt);
    for(const m of n.st.splice(0)){S.t=+m.s||0;X.p=-m.p;X.tele=m.tl[1];X.mt=m.tl[0];X.cd=m.cd[1];for(const e of m.E||[])if(e.k==='end'||PL_MV[e.mv]||e.k==='push')show(e,1);}return;}
  const N=n.N=n.N||{p:0,tl:[null,null],cd:[1.5,1.5],ai:[{p:.6,c:null},{p:.6,c:null}]},P=n.peers[0],W=[mw,fw],ev=e=>pnEv(n,e,show),add=(s,v)=>{N.p=clampN(N.p+(s?-v:v),-100,100);};
  const act=(s,a)=>{const [k,v]=String(a).split(':'),f=1-s;if(k==='p'){const q=clampN(+v||0,0,2);add(s,(q>1?7:q?5:-6)*(q?1+(W[s]-W[f])/220:1));ev({k:'push',by:s,q});return;}if(k!=='m'||!PL_MV[v])return;
    const T=N.tl[s];if(T){N.tl[s]=null;if(GB_BEATS[v]===T.k){add(s,18);N.cd[s]=Math.max(0,N.cd[s]-1);ev({k:'fx',by:s,mv:v,r:'win'});}else{add(f,20);ev({k:'fx',by:f,mv:T.k,r:'wrong'});}return;}
    if(N.cd[s]>0||N.tl[f])return;const d=clampN(1.9-W[s]/160,1.2,1.75);N.tl[f]={k:v,t:d,d};N.cd[s]=3.6;ev({k:'tele',by:s,mv:v});};
  // 맡긴 사람 몫: 무력이 높을수록 박자를 잘 맞추고 잘 되받는다
  const ai=s=>{const A=N.ai[s],T=N.tl[s];A.p-=dt;if(A.p<=0){A.p=rnd(.5,.95);const r=Math.random(),g=.35+W[s]/200;act(s,'p:'+(r<g*.4?2:r<g?1:0));}if(T&&T.t<T.d*.55&&A.c!==T){A.c=T;if(Math.random()<.35+W[s]/220)act(s,'m:'+plBeat(T.k));else if(Math.random()<.5)act(s,'m:'+pick(Object.keys(PL_MV)));}else if(!T&&N.cd[s]<=0&&!N.tl[1-s]&&Math.random()<dt*.7)act(s,'m:'+pick(Object.keys(PL_MV)));};
  if(S.auto)ai(0);else ac.forEach(a=>act(0,a));if(P.on&&!P.auto)P.acts.splice(0).forEach(a=>act(1,a));else{P.acts=[];ai(1);}
  for(const s of [0,1]){N.cd[s]=Math.max(0,N.cd[s]-dt);const T=N.tl[s];if(T&&(T.t-=dt)<=(s?-.12:0)){N.tl[s]=null;add(1-s,20);ev({k:'fx',by:1-s,mv:T.k,r:'late'});}}
  add(0,(mw-fw)*.05*dt);X.p=N.p;X.tele=N.tl[0];X.mt=N.tl[1];X.cd=N.cd[0];if(Math.abs(N.p)>=100||S.t>=X.T)ev({k:'end',by:N.p===0?(mw>=fw?0:1):N.p>0?0:1});
  n.sn-=dt;if(n.sn<=0||n.evs.length){n.sn=.07;pnOut(n,{s:S.t,p:Math.round(N.p*10)/10,tl:N.tl.map(t=>t&&{k:t.k,t:Math.max(0,t.t),d:t.d}),cd:N.cd});}}

/* ---------- 겨루기(목검): 둘이 한꺼번에 수를 낸다 ---------- */
function pnSpar(n,S,X,dt,{mw,fw}){if(pnWait(n,S))return;const M=DUEL_MOVES,K=Object.keys(M),RT=4;for(const i of [0,1])X.show[i]+=(X.hp[i]-X.show[i])*Math.min(1,dt*6);
  if(X.end){X.end-=dt;if(X.end<=0)S.done(clampN(Math.round(50+(X.hp[0]-X.hp[1])/2),X.win?50:0,X.win?100:49));return;}
  const show=(e,i)=>{if(e.k==='turn'){X.n=e.n;X.w=X.RT=RT;X.pk=null;X.op=false;}else if(e.k==='pk'){if(e.by!==i)X.op=true;}
    else if(e.k==='fx'){const k=e.c[i],o=e.c[1-i];X.w=0;X.pk=null;X.fx={t:.75,k,e:o,r:!k?o?'late':'tie':!o?'win':k===o?'tie':M[k].beats===o?'win':'lose',da:e.d[i],db:e.d[1-i],hit:false,hp:[e.hp[i],e.hp[1-i]]};}
    else if(e.k==='end'){X.win=e.by===i;X.w=0;X.fx=null;X.end=1.7;S.txt=[];S.say(480,130,X.win?'이겼다!':'졌다!',X.win?'#ffe27a':'#ffb0a0',46);sfx(X.win?'win':'fail');}};
  if(X.fx){const f=X.fx;f.t-=dt;if(!f.hit&&f.t<.42){f.hit=true;X.hp=f.hp;const t=f.r==='win'?M[f.k].n+(f.k==='atk'?'이':'가')+' 통했다!':f.r==='tie'?f.k?'칼이 맞부딪쳤다':'서로 노려보기만 했다':f.r==='late'?'머뭇거리다 맞았다!':M[f.e].n+'에 당했다!';S.say(480,120,t,f.r==='win'?'#ffe27a':f.r==='tie'?'#fff':'#ffb0a0',32);if(f.da)S.say(350,190,'−'+f.da,'#ffb0a0',24);if(f.db)S.say(610,190,'−'+f.db,'#ffe27a',24);sfx(f.r==='tie'?'clash':'hit');}if(f.t<=0)X.fx=null;}
  X.w=Math.max(0,X.w-dt);X.tell=X.pk?X.op?'두 사람의 칼이 움직인다!':'수를 정했다. 상대를 기다린다':X.op?'상대가 수를 정했다!':'어느 수를 낼 것인가';let my=null;
  if(!S.auto&&X.w>0&&!X.pk)for(const e of S.ev){if(e[0]!=='+')continue;const c=e.slice(1);let k=K.find(k=>SP_KEY[k].includes(c));if(!k&&c==='M'&&S.my>448){const i=Math.floor((S.mx-150)/224);if(S.mx>=150&&i<3)k=K[i];}if(k){my=X.pk=k;sfx('click');break;}}
  if(!n.sim){if(my)n.send(n.host,{op:'in',r:1,a:0,ac:[X.n+':'+my]});for(const m of n.st.splice(0)){S.t=+m.s||0;for(const e of m.E||[])show(e,1);}return;}
  const N=n.N=n.N||{hp:[100,100],n:0,ph:'gap',t:.8,c:[null,null],ai:[0,0]},P=n.peers[0],W=[mw,fw],ev=e=>pnEv(n,e,show),dmg=(a,b,big)=>Math.round((big?21:7)*(1+(a-b)/75)*rnd(.85,1.15)),put=(s,k)=>{if(N.c[s]||!M[k])return;N.c[s]=k;ev({k:'pk',by:s});};N.t-=dt;
  if(N.ph==='gap'){if(N.t<=0){N.ph='pick';N.n++;N.t=RT+.35;N.c=[null,null];N.ai=[rnd(.6,1.8),rnd(.6,1.8)];ev({k:'turn',n:N.n});}}
  else if(N.ph==='pick'){if(S.auto){if((N.ai[0]-=dt)<=0)put(0,pick(K));}else if(my)put(0,my);if(P.on&&!P.auto)for(const a of P.acts.splice(0)){const [t,k]=String(a).split(':');if(+t===N.n)put(1,k);}else if((N.ai[1]-=dt)<=0)put(1,pick(K));
    if(N.c[0]&&N.c[1]||N.t<=0){const [a,b]=N.c;let d=[0,0];if(a&&b){if(a===b)d=[dmg(fw,mw,false),dmg(mw,fw,false)];else if(M[a].beats===b)d=[0,dmg(mw,fw,true)];else d=[dmg(fw,mw,true),0];}else if(a)d=[0,dmg(mw,fw,false)+4];else if(b)d=[dmg(fw,mw,false)+4,0];N.hp=N.hp.map((h,i)=>Math.max(0,h-d[i]));N.ph='fx';N.t=1.05;ev({k:'fx',c:[a,b],d,hp:N.hp});}}
  else if(N.t<=0){const h=N.hp;if(h[0]<=0||h[1]<=0||N.n>=12)ev({k:'end',by:h[0]===h[1]?(mw>=fw?0:1):h[0]>h[1]?0:1});else{N.ph='gap';N.t=.3;}}
  if(n.evs.length)pnOut(n,{s:S.t});}

/* ---------- 노름판과 잇는다 ---------- */
// 격구: 끼기로 한 사람이 모두 한 마당에서 뛴다
async function gbPoloLive(S,Q){gbTeams(S,Q);S.polo=null;const me=Q.find(p=>p.me),far=Q.filter(p=>p.i!=null),T=S.teams,pid=pnId();for(const p of far)gbTell(S,{op:'live',pid,k:p.k,side:T?T[p.k]:-1},p);
  const v=await plPolo({me:gbCard(me.o),...gbSides(S,Q,me),net:pnNew({pid,sim:true,k:'me',peers:far})});if(!v){me.ch='auto';return;}S.polo=v.goals;S.polo[me.k]=v.me;me.ch=T?`t:${v.team[0]}-${v.team[1]}`:'g:'+v.me;}
async function gbLiveFar(m,from){const e=$('gb-pop');if(e)e.hidden=true;const tm=m.side===0||m.side===1;await plPolo({me:gbCard(meOf()),foes:[],...(tm?{mates:[],side:m.side}:{}),net:pnNew({pid:String(m.pid),host:from,k:String(m.k)})});const x=$('gb-pop');if(x)x.hidden=false;}
// 씨름·겨루기: 사람 둘이 만나면 한 판에서. a가 이긴 정도(0~100)를 돌려준다
async function gbRingLive(S,Z,a,b){const s=b.me?b:a,c=s===a?b:a,pid=pnId(),card=p=>({foe:gbCard(p.o),war:gbWar(p.o)}),far=gbAskFar(S,c,{...card(s),live:{pid,i:s.me?MP.my:s.i}}),num=v=>typeof v==='string'&&/^w:\d+$/.test(v)?+v.slice(2):null;
  let v=s.me?await Z.f({me:gbCard(s.o),foe:gbCard(c.o),net:pnNew({pid,sim:true,k:'a',peers:[{i:c.i,k:'b'}]})}):num(await gbAskFar(S,s,{...card(c),live:{pid,i:c.i,sim:1}}));if(v==null){const w=num(await far);if(w!=null)v=100-w;}if(v==null)return null;v=v>=50?Math.max(51,v):v;return s===a?v:100-v;}
const pnLive=L=>pnNew({pid:String(L.pid),sim:!!L.sim,host:+L.i,k:L.sim?'a':'b',peers:L.sim?[{i:+L.i,k:'b'}]:[]});
