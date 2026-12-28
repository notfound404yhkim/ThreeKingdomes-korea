/* ============================================================================
   공성전: 내성 점령 · 사다리 성공률 · 눌러 보는 수치
   (battle.js 뒤에 읽는다. 이미 있는 함수는 감싸서 쓴다)
   - 성 안 가운데에 내성이 있다. 성문이 깨지거나 수비군이 흔들려도 끝나지 않고, 내성을 차지해야 공격군이 이긴다.
   - 무너진 수비 분대는 한 번은 내성으로 물러나 다시 싸운다.
   - 근접 보병은 준비 없이도 사다리를 건다. 성공률은 그 성벽을 지키는 적과 우리 병사 수로 정해진다.
   ============================================================================ */
const KEEP_RX=300,KEEP_RY=150;// 내성 둘레 (이 안에 있는 병사를 센다)
const inKeep=(x,y,m=1)=>B.keep&&((x-B.keep.x)/(KEEP_RX*m))**2+((y-B.keep.y)/(KEEP_RY*m))**2<1;
{const _bf=buildFortress;buildFortress=function(g){_bf.apply(this,arguments);const f=B.fort,k=B.keep={isKeep:true,x:f.cx+f.hw*.12,y:f.cy-6,cap:0,A:0,D:0};
  for(const [dx,r] of [[-112,30],[-58,44],[0,50],[58,44],[112,30]])B.blobs.push({x:k.x+dx,y:k.y,r});
  // 집은 내성과 겹치지 않게 뒤쪽으로
  for(const p of B.props)if(['house1','house2','storage'].includes(p.k)&&inFort(p.x,p.y))p.x=Math.max(p.x,k.x+235);};}
{const _fd=fortDeploy;fortDeploy=function(sqs){_fd.apply(this,arguments);if(!B.keep)return;for(const q of sqs)if(((q.x-B.keep.x)/250)**2+((q.y-B.keep.y)/115)**2<1){q.x=B.keep.x+(q.x<=B.keep.x+20?-265:265);snapSquad(q);}};}
// 내성 그리기: 작은 성벽 마름모와 망루, 가운데 기와집
function drawKeep(ctx,k){const S=92,dx=76,dy=27,X=k.x,Y=k.y,put=(key,x,y,s,b=228)=>{const im=BA(key);if(im)ctx.drawImage(im,x-s/2,y-s*b/256,s,s);};
  const L={x:X-dx*2,y:Y},T={x:X,y:Y-dy*2},Q={x:X+dx*2,y:Y},D={x:X,y:Y+dy*2},side=(a,b,gate)=>{for(let i=0;i<2;i++){const f=(i+.5)/2,x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f;const w=(b.x-a.x)*(b.y-a.y)<0?'wallH':'wallV';if(gate&&i===1)put('gate',x,y,S*1.06,216);else put(w,x,y,S);}};
  side(L,T);side(T,Q);put('tower',T.x,T.y+6,S*.9);put('house2',X,Y+16,128,236);put('tower',L.x,L.y+6,S*.9);put('tower',Q.x,Q.y+6,S*.9);side(Q,D);side(D,L,true);put('tower',D.x,D.y+6,S*.9);
  // 깃발: 수비군 빛깔, 점령될수록 공격군 빛깔이 차오른다
  const fx=X,fy=Y-132;ctx.strokeStyle='#3b2a12';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(fx,fy+52);ctx.lineTo(fx,fy-24);ctx.stroke();const w=46,h=26;ctx.fillStyle=B.sides[1].color;ctx.fillRect(fx,fy-24,w,h);ctx.fillStyle=B.sides[0].color;ctx.fillRect(fx,fy-24+h*(1-k.cap/100),w,h*k.cap/100);ctx.strokeStyle='#ffe9a8';ctx.lineWidth=1.5;ctx.strokeRect(fx,fy-24,w,h);}
// 내성 둘레 고리 (땅에)
function drawKeepRing(ctx){const k=B.keep;if(!k)return;const hot=k.cap>0;ctx.save();ctx.strokeStyle=hot?B.sides[0].color:'rgba(255,233,168,.55)';ctx.lineWidth=hot?5:3;ctx.setLineDash([18,12]);ctx.beginPath();ctx.ellipse(k.x,k.y,KEEP_RX,KEEP_RY,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  if(hot){ctx.lineWidth=9;ctx.globalAlpha=.85;ctx.beginPath();ctx.ellipse(k.x,k.y,KEEP_RX,KEEP_RY,0,-Math.PI/2,-Math.PI/2+Math.PI*2*k.cap/100);ctx.stroke();}ctx.restore();}
// 내성 이름표 (화면 좌표)
function drawKeepMark(ctx,V){const k=B.keep;if(!k)return;const d=BV.dpr,sx=(k.x-V.x0)*V.s,sy=(k.y-V.y0)*V.s-178*V.s-6*d,label=k.cap>0?`🏯 내성 점령 ${Math.floor(k.cap)}%`:'🏯 내성';ctx.font=`bold ${Math.round(12*d)}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(label).width+14*d;
  ctx.globalAlpha=.93;ctx.fillStyle=k.cap>0?'#7a2418':'#2f3f56';roundRect(ctx,sx-w/2,sy-9*d,w,18*d,4*d);ctx.fill();ctx.strokeStyle='#ffcf5a';ctx.lineWidth=1.5*d;ctx.stroke();ctx.fillStyle='#fff';ctx.fillText(label,sx,sy);ctx.globalAlpha=1;}

// ---------- 점령과 끝나는 조건 ----------
const keepPost=(q,m=1)=>{const a=(q.id*2.4)%(Math.PI*2),k=B.keep;return {x:k.x+Math.cos(a)*215*m,y:k.y+Math.sin(a)*100*m};};
const fortOpen=()=>B.segs.some(s=>s.dead&&!s.tower)||(B.ladders||[]).some(l=>!l.dead&&l.dock&&!l.dock.seg.dead);
function keepTick(dt){const k=B.keep;let A=0,D=0;for(const u of B.units){if(u.dead||u.fled||u.machine||u.sq.routed||!inKeep(u.x,u.y))continue;if(u.side)D++;else A++;}k.A=A;k.D=D;const was=k.cap;
  // 공격군이 수비군보다 많이 둘러싸면 오른다. 맞서는 수비군이 있으면 더디고, 밀리면 도로 떨어진다
  if(A>=3&&A>D*1.25)k.cap=Math.min(100,k.cap+dt*6.5*clampN(A/14,.35,1.3)*(D?.4:1));else if(D>=A)k.cap=Math.max(0,k.cap-dt*(D?5:1.2));
  if(was<=0&&k.cap>0){addText(k.x,k.y-190,'내성을 에워쌌다!','#fff6d0','#7a2418',1.6);sfxBattle('horn');}
  if(was<50&&k.cap>=50){addText(k.x,k.y-190,'내성이 절반 넘어갔다!','#fff6d0','#7a2418',1.6);for(const q of B.squads)if(q.side===1&&!q.machine)q.morale-=5;}
  if(!sideFighting(1)&&!k.told){k.told=true;addText(k.x,k.y-210,B.player===0?'수비군이 흩어졌다! 내성을 점령하라!':'수비군이 흩어졌다!','#fff6d0','#7a2418',2);}
  // 다시 무너진 수비병은 성을 버리고 달아난다
  for(const q of B.squads){if(q.side===1&&q.routed&&!q.machine){q.routT=(q.routT||0)+dt;if(q.routT>5)for(const u of q.units)if(!u.dead&&!u.fled&&Math.random()<dt*.3)u.fled=true;}
    // 사다리는 18초마다 하나씩 다시 짠다 (한 분대가 셋까지)
    if(q.side===0&&q.ladOK==null)q.ladOK=q.ladN>0;if(q.ladOK&&!q.routed){q.ladT=(q.ladT||0)+dt;if(q.ladT>18){q.ladT=0;if(q.ladN<3)q.ladN++;}}}
  if(k.cap>=100){addText(k.x,k.y-190,'내성 함락!','#fff3c4','#8f1f1b',2.2);finishBattle(0,'keep');}}
{const _cb=checkBattleEnd;checkBattleEnd=function(){if(!B.fort||!B.keep||B.spec.hunt||B.spec.duelMode)return _cb.apply(this,arguments);for(const s of [0,1])if(B.sides[s].rally>0)B.sides[s].rally-=.5;
  if(!sideFighting(0)){finishBattle(1);return;}if(B.quit&&!sideFighting(1)){finishBattle(0,'retreat');return;}
  if(B.time>battleLimit()){addText(BW/2,BH*.3,'시간이 다 되어 공격군이 물러납니다','#fff','#333',2);finishBattle(1,'timeout');return;}keepTick(.5);};}
{const _ra=retreatAll;retreatAll=function(){if(B&&B.phase==='fight')B.quit=true;return _ra.apply(this,arguments);};}
// 무너진 수비 분대는 한 번은 내성으로 물러나 다시 선다
{const _rs=routSquad;routSquad=function(q){if(!B.keep||q.side!==1||q.routed||q.machine||q.fell||B.quit||B.phase!=='fight'||aliveUnits(q).length<3)return _rs.apply(this,arguments);
  q.fell=true;q.keepGuard=true;q.morale=50;q.lockT=0;q.confT=0;for(const u of q.units){u.target=null;u.desert=false;}const c=squadCenter(q),p=keepPost(q,.95);q.x=c.x;q.y=c.y;issue(q,'move',p.x,p.y);q.manualT=B.time;addText(c.x,c.y-60,'내성으로 물러난다!','#ffe9c4','#7a4a12',1.3);};}
// 성문·성벽·사다리 때문에 싸우기도 전에 무너지지 않게, 사기 피해를 줄인다
const giveMorale=v=>{for(const q of B.squads)if(q.side===1&&!q.machine)q.morale=Math.min(100,q.morale+v);};
{const _bs=breakSeg;breakSeg=function(s){_bs.apply(this,arguments);giveMorale(s.gate?8:3);};}
{const _sp=slPlant;slPlant=function(){_sp.apply(this,arguments);giveMorale(.7);};}
{const _ld=ladderDock;ladderDock=function(u){if(u.dock)return;_ld.apply(this,arguments);giveMorale(1.5);};}
// 내성에 기대어 싸우는 수비군은 덜 다친다
{const _dm=damage;damage=function(u,v,...a){if(B.keep&&u.side===1&&!u.machine&&inKeep(u.x,u.y))v*=.85;return _dm.call(this,u,v,...a);};}

// ---------- 컴퓨터 지휘: 내성을 노리고, 지킨다 ----------
{const _ai=aiCommand;aiCommand=function(side,only){if(!B.keep||B.spec.hunt)return _ai.apply(this,arguments);const mine=B.squads.filter(q=>q.side===side&&!q.routed&&!q.machine&&aliveUnits(q).length&&(!only||only(q))),foes=B.squads.filter(q=>q.side!==side&&!q.routed&&!q.machine&&aliveUnits(q).length),open=fortOpen();
  const near=(q,r)=>{const c=squadCenter(q);let b=null,bd=r;for(const f of foes){const p=squadCenter(f),d=Math.hypot(p.x-c.x,p.y-c.y);if(d<bd){bd=d;b=f;}}return b;},go=(q,m)=>{const p=keepPost(q,m),c=squadCenter(q);if(Math.hypot(p.x-c.x,p.y-c.y)>70){if(q.order!=='move'||Math.hypot((q.tx??q.x)-p.x,(q.ty??q.y)-p.y)>40)issue(q,'move',p.x,p.y);}else if(q.order==='move')issue(q,'hold');};
  const taken=new Set();
  if(side===0){if(open||!foes.length)for(const q of mine){const c=squadCenter(q),ins=inFort(c.x,c.y);
      // 성이 뚫리면 궁병도 쏠 수 있는 데까지 따라 들어간다
      if(q.ut.range&&foes.length){const cl=near(q,150);if(cl&&!cl.ut.range)continue;taken.add(q);const f=near(q,1e9);if(!near(q,q.ut.range*.85)){if(q.order!=='attack'||q.target!==f)issue(q,'attack',0,0,f);}else if(q.order==='move')issue(q,'hold');continue;}
      if(foes.length&&!(q.id%3===0||ins))continue;const f=near(q,ins?230:170);if(f&&ins===inFort(squadCenter(f).x,squadCenter(f).y))continue;if(q.ut.range&&foes.length&&!ins)continue;taken.add(q);go(q,1);}}
  else{// 틈이 나면 셋 중 하나는 내성을 지킨다
    if(open)for(const q of mine)if(q.id%3===0&&!q.ut.range)q.keepGuard=true;
    for(const q of mine){if(!q.keepGuard)continue;taken.add(q);const f=near(q,300);if(f&&inKeep(squadCenter(f).x,squadCenter(f).y,1.5)){if(q.order!=='attack'||q.target!==f)issue(q,'attack',0,0,f);}else go(q,.95);}}
  if(!only&&!foes.length)return;if(!only)aiSkills(side);return _ai.call(this,side,q=>!taken.has(q)&&(!only||only(q)));};}

// ---------- 사다리: 준비 없이도 걸고, 지키는 적에 따라 성공률이 달라진다 ----------
function climbOdds(q,bl){let def=0,att=0;for(const u of B.units){if(u.dead||u.fled||u.machine||u.sq.routed)continue;const d=Math.hypot(u.x-bl.x,u.y-bl.y);if(u.side===1){if(d<260&&inFort(u.x,u.y))def+=u.isGen?3:u.sq.ut.range?.7:1;}else if((d<230||u.sq===q)&&!u.sq.ut.range)att+=u.isGen?3:1;}
  const S=B.sides[0];let p=.95-.95*def/(def+att*.8+6)-((B.spec.wall||50)-50)/500;p+=(S.train-50)/500+(S.passive.has('siegeAtk')?.1:0);if(B.sides[1].passive.has('siegeDef'))p-=.1;if(q&&q.type==='axe')p+=.03;return {p:clampN(p,.06,.95),def:Math.round(def),att:Math.round(att)};}
function slTry(q,seg,bl){const o=climbOdds(q,bl),pc=Math.round(o.p*100);if(Math.random()<o.p){slPlant(q,seg,bl);addText(bl.x,bl.y-118,`성공률 ${pc}%`,'#d8ffd0','#2f5f17',.9);return true;}
  q.ladN--;q.slPick=null;q.morale-=2;addText(bl.x,bl.y-96,`사다리가 밀려났다! (성공률 ${pc}%)`,'#ffd0c4','#7a1d12',1.3);sfxBattle('crash');const n=segNormal(seg);let k=0;
  for(const u of q.units){u.plantT=-2.5;if(u.dead||u.fled||k>=4||Math.hypot(u.x-bl.x,u.y-bl.y)>70)continue;k++;damage(u,5,null,false);if(!u.dead){u.fallT=FALL_T;u.anim=null;u.kbx-=n.x*90;u.kby-=n.y*90;}}giveMorale(.8);return false;}
// 사다리를 가진 분대 둘 중 하나는 성문 대신 가까운 성벽을 넘는다
{const _ww=wallInWay;wallInWay=function(u,gx,gy){const q=u.sq,r=_ww.apply(this,arguments);if(!r||u.side!==0||u.machine||!(q.ladN>0))return r;if(q.escal==null)q.escal=q.id%2===0;if(q.ladSeg||!q.escal||!r.gate)return r;
  let b=null,bd=520;for(const s of B.segs){if(s.dead||s.tower||s.gate)continue;const d=Math.hypot(s.x-u.x,s.y-u.y);if(d<bd){bd=d;b=s;}}return b||r;};}

// ---------- 눌러 보는 수치 ----------
const appx=(v,s)=>`약 ${fmt(Math.max(s,Math.round(v/s)*s))}`;
function battleInfoHTML(t){const bar=(v,m,c)=>`<div class="bar"><i style="width:${clampN(v/m*100,0,100)}%;background:${c}"></i></div>`;
  if(t.sq){const q=t.sq,al=aliveUnits(q),mine=q.side===B.player,ut=q.ut,S=B.sides[q.side];if(!al.length)return '';const hp=al.reduce((a,u)=>a+u.hp,0),mx=q.units.reduce((a,u)=>a+u.mhp,0),men=al.filter(u=>!u.isGen).length*B.fig,atk=ut.atk*10*moraleMul(q.morale)*(.8+(q.train||S.train)/250),def=ut.def*10,g=q.general&&!q.general.dead?q.general:null,n=(v,s)=>mine?fmt(Math.round(v)):appx(v,s);
    if(q.machine){const u=q.units[0];return `<h4 style="color:${S.color}">${esc(q.name||ut.name)}</h4><div class="bi-r"><span>내구</span><b>${n(u.hp*10,50)} / ${n(u.mhp*10,50)}</b></div>${bar(u.hp,u.mhp,'#d6b07a')}${ut.range?`<div class="bi-r"><span>공격력</span><b>${n((ut.atk||0)*10,10)}</b></div><div class="bi-r"><span>사거리</span><b>${Math.round(ut.range)}</b></div>`:''}<p class="small muted">불과 도끼에 약합니다.</p>`;}
    return `<h4 style="color:${S.color}">${esc(ut.name)} 분대${g?` <small>${esc(g.officer.name)}</small>`:''}</h4><div class="bi-r"><span>병사</span><b>${n(men,50)}명</b></div><div class="bi-r"><span>체력</span><b>${n(hp*10,100)} / ${n(mx*10,100)}</b></div>${bar(hp,mx,hp/mx>.5?'#8fd16a':'#e0634e')}
      <div class="bi-r"><span>공격력</span><b>${n(atk,5)}</b></div><div class="bi-r"><span>방어력</span><b>${n(def,5)}</b></div>${ut.range?`<div class="bi-r"><span>사거리</span><b>${Math.round(ut.range)}</b></div>`:''}<div class="bi-r"><span>사기</span><b style="color:${moraleColor(q.morale)}">${mine?Math.round(q.morale)+' · ':''}${moraleWord(q.morale)}</b></div>${ut.vsCav?'<div class="small">기병에게 강함</div>':''}${q.side===0&&q.ladN>0&&B.fort?`<div class="small">사다리 ${q.ladN}개</div>`:''}<p class="small muted">공격력·방어력은 병사 한 명 기준${mine?'':', 적은 어림값'}입니다.</p>`;}
  if(t.seg){const s=t.seg,mine=B.player===1,n=v=>mine?fmt(Math.round(v)):appx(v,50),nm=s.gate?'성문':s.tower?'망루':'성벽',dv=B.spec.defense||0;let h=`<h4>${nm}</h4><div class="bi-r"><span>내구</span><b>${s.dead?'무너짐':n(s.hp)+' / '+n(s.mhp)}</b></div>${bar(s.dead?0:s.hp,s.mhp,s.hp/s.mhp>.5?'#d6b07a':'#e0634e')}<div class="bi-r"><span>방어도</span><b>${mine?dv:appx(dv,5)}</b></div>`;
    if(!s.dead&&!s.tower&&!s.gate){const sel=[...B.sel].find(q=>q.side===0&&q.ladN>0),o=climbOdds(sel,nearestBlob({x:s.x,y:s.y},s)),pc=Math.round(o.p*100);h+=`<div class="bi-r"><span>사다리 성공률</span><b style="color:${pc>=60?'#9fd68a':pc>=35?'#ffd36b':'#ff9a8a'}">${pc}%</b></div><div class="small">지키는 적 약 ${fmt(o.def*B.fig)}명 · ${sel?'고른 분대와 ':''}곁의 공격군 약 ${fmt(o.att*B.fig)}명</div>`;}
    return h+`<p class="small muted">${s.gate?'성벽보다 약합니다. 충차와 도끼병이 잘 부숩니다.':s.tower?'넘거나 부술 수 없는 모서리입니다.':B.player===0?'보병을 고르고 오른쪽 클릭하면 사다리를 겁니다. 곁에 병사가 많고 지키는 적이 적을수록 잘 됩니다.':'가까이에 병사를 두면 사다리를 막기 쉽습니다.'}</p>`;}
  if(t.keep){const k=B.keep;return `<h4>🏯 내성</h4><div class="bi-r"><span>점령</span><b>${Math.floor(k.cap)}%</b></div>${bar(k.cap,100,B.sides[0].color)}<div class="bi-r"><span>둘레 공격군</span><b>약 ${fmt(k.A*B.fig)}명</b></div><div class="bi-r"><span>둘레 수비군</span><b>약 ${fmt(k.D*B.fig)}명</b></div><p class="small muted">${B.player===0?'고리 안에서 수비군보다 많아야 점령이 오릅니다. 다 차면 이깁니다.':'고리 안에서 공격군에게 밀리지 않으면 점령을 막을 수 있습니다.'}</p>`;}return '';}
UI.battleInfo=t=>{let el=$('bt-info');if(!t||!B){B&&(B.info=null);if(el)el.remove();return;}B.info=t;if(!el){el=document.createElement('div');el.id='bt-info';el.className='bt-info';($('battle')||document.body).appendChild(el);el.addEventListener('pointerdown',e=>e.stopPropagation());}
  const h=battleInfoHTML(t);if(!h){UI.battleInfo(null);return;}el.innerHTML=`<button class="bt-info-x" title="닫기" onclick="UI.battleInfo(null)">✕</button>${h}`;};
// 누른 자리에 무엇이 있나: 적 분대 → 내성 → 성문·성벽·망루
function battlePick(w,p){if(!B)return false;const sd=B.watch?null:1-B.player,V=BV.V||battleView(),hit=B.squads.find(q=>{if(sd!=null&&q.side!==sd||!aliveUnits(q).length)return false;const r=bannerRect(q,squadCenter(q),V);return Math.abs(p.x-r.x)<=r.hw&&Math.abs(p.y-r.y)<=r.hh;})||(u=>u&&u.sq)(unitAt(w,sd,20));if(hit){UI.battleInfo({sq:hit});return true;}
  if(B.keep&&Math.abs(w.x-B.keep.x)<165&&w.y>B.keep.y-150&&w.y<B.keep.y+70){UI.battleInfo({keep:1});return true;}
  if(B.fort){let s=segAt(w);if(!s)for(const t of B.segs)if((t.tower||t.gate)&&Math.abs(t.x-w.x)<70&&w.y>t.y-150&&w.y<t.y+25)s=t;if(s){UI.battleInfo({seg:s});return true;}}
  const q=squadAt(p,sd);if(q){UI.battleInfo({sq:q});return true;}UI.battleInfo(null);return false;}
{const _bs=UI.battleSel;UI.battleSel=function(){const r=_bs.apply(this,arguments);if(B&&!B.watch){const s=[...B.sel].filter(q=>q.side===B.player);if(s.length===1&&!(B.info&&(B.info.seg||B.info.keep||B.info.sq&&B.info.sq.side!==B.player)))UI.battleInfo({sq:s[0]});else if(B.info&&B.info.sq&&B.info.sq.side===B.player&&!B.sel.has(B.info.sq))UI.battleInfo(null);}return r;};}
{const _ht=UI.battleHudTick;UI.battleHudTick=function(){const r=_ht.apply(this,arguments);if(!B)return r;if(B.info)UI.battleInfo(B.info);if(B.keep&&$('bt-mid')){const k=B.keep;$('bt-mid').insertAdjacentHTML('beforeend',`<div class="bt-keep">🏯 내성 점령 <span class="bar"><i style="width:${k.cap}%;background:${B.sides[0].color}"></i></span> <b>${Math.floor(k.cap)}%</b></div>`);}return r;};}
{const _sf=startFight;startFight=function(){const r=_sf.apply(this,arguments);if(B&&B.keep&&B.phase==='fight')addText(B.keep.x,B.keep.y-230,B.player===0?'내성을 점령하라!':'내성을 지켜라!','#fff6d0','#5a3d12',3);return r;};}
{const _cl=closeBattle;closeBattle=function(){const e=$('bt-info');if(e)e.remove();return _cl.apply(this,arguments);};}
