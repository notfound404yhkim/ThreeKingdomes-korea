// ============================================================
//  진영 유지 (V): 분대마다 고른 진형(횡대·방진·쐐기·산개)의 모양을 지킨다 (q.keepF) — 파일 끝쪽 「진영 유지」
//  굳게 버티기 (M): 근접 분대는 앞줄, 활·쇠뇌 분대는 뒷줄, 기병은 양 끝 — 버티다가 명령을 받아 움직이고 싸울 때도 이 차례를 지킨다
//  - 켠 분대들은 한 무리(q.kf = 무리 번호)가 되고, 각자 앞줄 가운데에서 본 자리(q.kfOff)를 기억한다
//  - 앞줄에 명령하면 뒷줄은 그 뒤를 따라가고, 적이 사거리에 들면 멈춰 쏜다
//  - 무리의 일부에게만 따로 명령하면 그 분대는 잠시 벗어난다(q.kfOut). M을 다시 누르거나 모두에게 명령하면 돌아온다
// ============================================================
const KF_ROW=1400,KF_GAP=30;
const kfRole=q=>{const g=SQ_GRP(q);return q.machine||g==='archer'||g==='etc'?'back':g==='cav'?'cav':'front';};
const kfAlive=q=>!q.routed&&aliveUnits(q).length>0;
const kfRot=(o,a)=>({x:Math.cos(a)*o.d-Math.sin(a)*o.f,y:Math.sin(a)*o.d+Math.cos(a)*o.f});// d: 앞쪽이 +, f: 옆
const kfUn=(x,y,a)=>({d:Math.cos(a)*x+Math.sin(a)*y,f:-Math.sin(a)*x+Math.cos(a)*y});
const kfMean=l=>({x:l.reduce((a,p)=>a+p.x,0)/l.length,y:l.reduce((a,p)=>a+p.y,0)/l.length});
const kfAng=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
const kfFollows=q=>!!(B.ctrl&&!B.ctrl.dead&&q===B.ctrl.sq&&q.follow);
function kfMembers(id){return B.squads.filter(q=>q.kf===id&&q.side===B.player&&kfAlive(q));}
// 앞줄: 근접 분대 (없으면 기병). 장수를 따라다니는 분대는 다른 앞줄이 있으면 빼고 센다
function kfFront(m){let F=m.filter(q=>kfRole(q)==='front');if(!F.length)F=m.filter(q=>kfRole(q)==='cav');const G=F.filter(q=>!kfFollows(q));return G.length?G:F;}
// 바라볼 쪽: 가까운 적 무리 (없으면 온 적), 너무 붙어 있으면 지금 방향 그대로
function kfDir(p,old){const cs=B.squads.filter(q=>q.side!==B.player&&kfAlive(q)).map(squadCenter);if(!cs.length)return old;
  const near=cs.filter(c=>Math.hypot(c.x-p.x,c.y-p.y)<900),c=kfMean(near.length?near:cs);return Math.hypot(c.x-p.x,c.y-p.y)<90?old:Math.atan2(c.y-p.y,c.x-p.x);}
// 대열 짜기: w = 대열 가운데. 앞줄 → 뒷줄 차례로, 기병은 앞줄 양 끝. 전장 밖으로 나가면 대열째 안으로 민다
function kfSlots(sel,w,ang){const cs=sel.map(squadCenter),lat=i=>kfUn(cs[i].x-w.x,cs[i].y-w.y,ang).f,ix=sel.map((q,i)=>i),by=r=>ix.filter(i=>kfRole(sel[i])===r).sort((a,b)=>lat(a)-lat(b));
  let F=by('front'),K=by('back'),C=by('cav');if(!F.length){F=C;C=[];}if(!F.length){F=K;K=[];}
  const W=i=>grpW(sel[i]),D=i=>grpD(sel[i]),sum=r=>r.reduce((a,i)=>a+W(i)+KF_GAP,0),rows=[];
  const split=l=>{if(!l.length)return;const n=Math.max(1,Math.ceil(sum(l)/KF_ROW)),per=Math.ceil(l.length/n);for(let k=0;k<l.length;k+=per)rows.push(l.slice(k,k+per));};
  split(F);if(C.length){if(sum(rows[0])+sum(C)<=KF_ROW*1.25){const h=Math.ceil(C.length/2);rows[0]=[...C.slice(0,h),...rows[0],...C.slice(h)];C=[];}}split(K);if(C.length)split(C);
  const dep=rows.map(r=>Math.max(...r.map(D))),tot=dep.reduce((a,b)=>a+b,0)+KF_GAP*(rows.length-1);let off=tot/2;const pts=new Array(sel.length);
  rows.forEach((r,ri)=>{const d=off-dep[ri]/2;off-=dep[ri]+KF_GAP;let x=-(sum(r)-KF_GAP)/2;for(const i of r){const v=kfRot({d,f:x+W(i)/2},ang);x+=W(i)+KF_GAP;pts[i]={x:w.x+v.x,y:w.y+v.y};}});
  const x0=Math.min(...pts.map(p=>p.x)),x1=Math.max(...pts.map(p=>p.x)),y0=Math.min(...pts.map(p=>p.y)),y1=Math.max(...pts.map(p=>p.y));
  const dx=x0<60?60-x0:x1>BW-60?BW-60-x1:0,dy=y0<B.yMin+20?B.yMin+20-y0:y1>B.yMax-20?B.yMax-20-y1:0;
  for(const p of pts){p.x=clampN(p.x+dx,30,BW-30);p.y=clampN(p.y+dy,B.yMin,B.yMax);}return pts;}
// 자리 기억: pts[i]는 qs[i]의 자리. 앞줄 가운데를 기준으로 잰다
function kfCapture(g,qs,pts,ang){const F=kfFront(qs);if(!F.length)return;const c=kfMean(F.map(q=>pts[qs.indexOf(q)]));g.dir=ang;qs.forEach((q,i)=>{q.kfOff=kfUn(pts[i].x-c.x,pts[i].y-c.y,ang);});}
function kfMove(q,p,dir){const c=squadCenter(q);
  // 이미 가고 있으면 갈 곳만 바꾼다 (매번 깃점을 옮기면 걸음이 자꾸 처진다)
  if(q.order==='move'&&q.tx!=null&&Math.hypot(p.x-q.x,p.y-q.y)>18){q.tx=clampN(p.x,30,BW-30);q.ty=clampN(p.y,B.yMin,B.yMax);q.manualT=B.time;if(kfAng(q.dir,dir)>.5){q.dir=dir;layoutSquad(q);}return;}
  q.x=c.x;q.y=c.y;if(Math.hypot(p.x-c.x,p.y-c.y)<18){issue(q,'hold');q.dir=dir;return;}issue(q,'move',p.x,p.y);q.dir=dir;layoutSquad(q);q.manualT=B.time;q.manualMove=false;}
// 켜고 끄기: 고른 분대가 둘 이상이면 그 분대들, 아니면 내가 부리는 분대 모두
function kfPick(){const mine=B.squads.filter(q=>q.side===B.player&&kfAlive(q)&&!q.ship&&!q.machine&&canPick(q)),sel=mine.filter(q=>B.sel.has(q));return sel.length>=2?sel:mine;}
const kfOn=qs=>qs.length>0&&qs.every(q=>q.kf&&!q.kfOut);
const kfSay=(qs,t,c)=>{const p=qs.length?kfMean(qs.map(squadCenter)):B.cam;addText(p.x,p.y-90,t,'#fff6d0',c||'#244f7a',1.5);};
function wallForm(){if(!B||B.watch||B.phase!=='fight'&&B.phase!=='deploy')return;const dep=B.phase==='deploy',qs=(dep?kfPick():tacSquads()).filter(q=>!q.machine);if(!qs.length)return;
  if(kfOn(qs)){for(const q of qs){kfClear(q);q.stay=false;q.manualT=B.time;}if(B.tactic&&B.tactic.kind==='hold')B.tactic=null;kfSay(qs,'굳게 버티기 풂','#334');UI.battleSel();return;}
  let ang,pts;
  if(dep){const ctr=kfMean(qs.map(squadCenter));ang=kfDir(ctr,qs[0].dir||0);for(const q of qs){const r=SQ_GRP(q);if(kfRole(q)==='front')q.formation=r==='pole'?'square':'line';}pts=kfSlots(qs,ctr,ang);}
  else{// 자리 잡기와 기병 역습은 전술 코드(battle.js)를 그대로 쓰되, 전술 재사용 시간과는 상관없다
    const cd=B.tacCd,t0=B.tactic,kp=qs.map(q=>q.keepF);for(const q of qs)q.keepF=false;B.tacCd=0;kfTactic('hold');B.tacCd=cd;qs.forEach((q,i)=>q.keepF=kp[i]);if(!B.tactic||B.tactic===t0)return;
    ang=B.tactic.dir;pts=qs.map(q=>q.order==='move'&&q.tx!=null?{x:q.tx,y:q.ty}:squadCenter(q));}
  B.kfG=B.kfG||{};const id=B.kfN=(B.kfN||0)+1,g=B.kfG[id]={id,dir:ang,t:0,ot:B.time||0};for(const q of qs){q.kf=id;q.kfOut=false;q.kfPref=null;}kfCapture(g,qs,pts,ang);
  if(dep){const z=deployZone(B.player);qs.forEach((q,i)=>{q.dir=ang;q.x=pts[i].x;q.y=pts[i].y;q.stay=true;clampDeploy(q,z);snapSquad(q);});kfSay(qs,`🏯 굳게 버티기! 근접은 앞, 활은 뒤 (${qs.length}개 분대)`);sfxBattle('drum');}
  UI.battleSel();}
function kfClear(q){q.kf=null;q.kfOut=false;q.kfOff=null;q.kfPref=null;}
const kfBusy=q=>aliveUnits(q).some(u=>u.target&&!u.target.dead&&!u.target.fled);

// ---------- 0.3초마다: 뒷줄을 앞줄 뒤에 붙이고, 싸움이 끝나면 앞줄도 다시 맞춘다 ----------
function kfTick(id){const g=B.kfG&&B.kfG[id];if(!g||B.time<g.t)return;g.t=B.time+.3;if(B.autoPlayer||B.watch){g.spd=0;return;}
  const m=kfMembers(id).filter(q=>!q.kfOut&&q.kfOff),F=kfFront(m);g.spd=0;if(!F.length||m.length<2)return;
  const free=q=>!(q.confT>0||q.lockT>0||q.stay||kfFollows(q)),goal=q=>q.order==='move'&&q.tx!=null?{x:q.tx,y:q.ty}:squadCenter(q);
  const tgD=q=>q.target?(a=>Math.hypot(a.x,a.y))((c=>{const t=squadCenter(q.target);return {x:t.x-c.x,y:t.y-c.y};})(squadCenter(q))):1e9;
  const atk=F.some(q=>q.order==='attack'),fight=F.some(kfBusy)||F.some(q=>q.order==='attack'&&tgD(q)<260);g.fight=fight;
  const refOf=()=>kfMean(F.map(q=>{const p=goal(q),o=kfRot(q.kfOff,g.dir);return {x:p.x-o.x,y:p.y-o.y};}));let ref=refOf();
  const still=F.every(q=>q.order==='hold');
  if(atk||fight||still){const nd=kfDir(ref,g.dir);if(kfAng(nd,g.dir)>.6){g.dir=nd;ref=refOf();}}
  // 앞줄: 싸움이 끝나고 할 일이 없으면 흐트러진 줄을 다시 맞춘다
  if(still&&!fight&&!B.fort&&F.every(q=>!q.amove&&free(q))&&B.time-(g.ot||0)>2){const off=q=>{const c=squadCenter(q),o=kfRot(q.kfOff,g.dir);return Math.hypot(ref.x+o.x-c.x,ref.y+o.y-c.y);};
    if(F.some(q=>off(q)>75)){for(const q of F){const o=kfRot(q.kfOff,g.dir);kfMove(q,{x:ref.x+o.x,y:ref.y+o.y},g.dir);}g.ot=B.time;}}
  const fc=kfMean(F.map(squadCenter));
  for(const q of m){if(F.includes(q)||!free(q))continue;const role=kfRole(q);if(role==='front'||role==='cav'&&(q.order==='attack'||q.amove||kfBusy(q)))continue;
    if(role==='back'){if(q.order==='attack'&&q.target)q.kfPref=q.target;q.amove=null;if(q.kfPref&&!kfAlive(q.kfPref))q.kfPref=null;}
    const c=squadCenter(q),o=kfRot(q.kfOff,g.dir),want={x:clampN(ref.x+o.x,30,BW-30),y:clampN(ref.y+o.y,B.yMin,B.yMax)};
    if(role==='back'&&(atk||fight||still)){// 앞줄 뒤에 있고 쏠 적이 사거리 안이면 멈춰서 쏜다
      const s=kfUn(c.x-fc.x,c.y-fc.y,g.dir).d,a=q.aimSq&&kfAlive(q.aimSq)?squadCenter(q.aimSq):null,rng=q.ut.range*skyRng();
      if(a&&Math.hypot(a.x-c.x,a.y-c.y)<rng&&s<Math.min(-60,q.kfOff.d*.6)&&s>q.kfOff.d-rng*.8){if(q.order!=='hold'){issue(q,'hold');q.dir=Math.atan2(a.y-c.y,a.x-c.x);}continue;}}
    const p=goal(q);if(q.order==='attack'||Math.hypot(p.x-want.x,p.y-want.y)>(q.order==='move'?40:60))kfMove(q,want,g.dir);}
  // 걸음 맞추기: 가장 느린 분대에 맞춘다. 갈 길이 많이 남은 분대가 있으면 먼저 가는 분대가 늦춘다
  const mv=m.filter(q=>q.order==='move'&&q.tx!=null);g.spd=Math.min(...m.map(minSpeed));g.rem=mv.length?Math.max(...mv.map(q=>Math.hypot(q.tx-q.x,q.ty-q.y))):0;
  g.far=Math.max(0,...m.filter(q=>kfRole(q)==='back').map(q=>q.kfOff.d-kfUn(squadCenter(q).x-fc.x,squadCenter(q).y-fc.y,g.dir).d));
  g.lag=Math.max(0,...m.filter(q=>kfRole(q)==='back').map(q=>kfUn(squadCenter(q).x-fc.x,squadCenter(q).y-fc.y,g.dir).d-q.kfOff.d));}
// 분대 걸음 (updSquad에서 부른다)
function kfSpeed(q){const v=minSpeed(q);if(!q.kf||q.kfOut||q.side!==B.player||kfFollows(q))return v;const g=B.kfG&&B.kfG[q.kf];if(!g||!g.spd||g.fight)return v;
  if(q.order==='move'&&q.tx!=null){const rem=Math.hypot(q.tx-q.x,q.ty-q.y);return Math.min(v,g.spd)*(rem<g.rem-70?.65:1);}
  if(q.order==='attack')return Math.min(v,g.spd)*(g.lag>70||g.far>120?.6:1);/* 뒷줄이 앞에 있거나 너무 처졌으면 앞줄이 늦춘다 */return v;}

// ---------- 다른 명령과 잇기 ----------
// 손수 내린 명령을 받은 분대를 표시해, 명령이 끝난 뒤 무리와 견준다
let kfTactic;
{const _is=issue;issue=function(q){if(B&&B.kfHand&&q)q.kfO=true;return _is.apply(this,arguments);};
 const _gs=groupSlots;groupSlots=function(sel,w){const L=sel.filter(q=>q.kf);if(!B||B.phase!=='fight'||sel.length<2||!L.some(q=>kfRole(q)!=='back'))return _gs.apply(this,arguments);
   const cs=sel.map(squadCenter),c=kfMean(cs),ang=kfDir(w,Math.atan2(w.y-c.y,w.x-c.x));return {cs,ang,far:true,pts:kfSlots(sel,w,ang)};};
 const _idle=idleSquad;idleSquad=function(q){if(q.kf&&!q.kfOut&&kfRole(q)!=='cav')return false;/* 버티는 분대는 스스로 뛰쳐나가지 않는다 */return _idle.apply(this,arguments);};
 const _aim=pickShootTarget;pickShootTarget=function(q){const t=q.kf&&!q.kfOut&&q.kfPref;if(t&&kfAlive(t)){const a=squadCenter(q),b=squadCenter(t);if(Math.hypot(a.x-b.x,a.y-b.y)<q.ut.range*skyRng())return t;}return _aim.apply(this,arguments);};
 kfTactic=useTactic;const _tac=useTactic;useTactic=function(kind){if(kind==='hold')return wallForm();const t0=B&&B.tactic,qs=B?tacSquads():[];const r=_tac.apply(this,arguments);if(B&&B.tactic&&B.tactic!==t0){for(const q of qs)kfClear(q);kfTile();}return r;};// 전술은 전술대로 움직인다
 const hand=f=>function(){if(!B||B.kfHand||B.phase!=='fight'||!B.kfG)return f.apply(this,arguments);for(const q of B.squads)q.kfO=false;B.kfHand=true;try{return f.apply(this,arguments);}finally{if(B){B.kfHand=false;kfAfter();}}};
 rightClick=hand(rightClick);lineOrder=hand(lineOrder);advanceOrder=hand(advanceOrder);allCharge=hand(allCharge);allGather=hand(allGather);
 const _cs=hand(cmdSel);cmdSel=function(kind){if(kind==='form'&&B&&!B.watch)for(const q of B.sel)if(q.kf&&q.side===B.player){kfClear(q);q.stay=false;}/* 다른 진형을 고르면 굳게 버티기에서 빠진다 */const r=_cs.apply(this,arguments);if(kind==='retreat'&&B&&B.phase==='fight'&&B.kfG)kfRetreat();return r;};}
function kfAfter(){const ids=new Set(B.squads.filter(q=>q.kfO&&q.kf).map(q=>q.kf));for(const id of ids){const g=B.kfG[id],m=kfMembers(id),O=m.filter(q=>q.kfO);if(!g||!O.length)continue;
    const F=kfFront(m),all=F.every(q=>q.kfO);let G=g,qs=O;
    if(!F.length||!all){if(O.length>1&&O.some(q=>kfRole(q)!=='back')&&O.some(q=>kfRole(q)==='back')){/* 앞줄·뒷줄이 섞인 일부에게 명령: 그 분대들끼리 새 무리 */const n=B.kfN=(B.kfN||0)+1;G=B.kfG[n]={id:n,dir:g.dir,t:0};for(const q of O){q.kf=n;q.kfOut=false;}}
      else{for(const q of O)q.kfOut=true;continue;}}
    else for(const q of O)q.kfOut=false;
    if(all&&F.some(q=>q.order!=='hold'))for(const q of m)if(!q.kfO&&!q.kfOut)q.stay=false;// 앞줄이 움직이면 버티던 뒷줄도 따라나선다
    G.ot=B.time;G.t=0;for(const q of qs)q.kfPref=null;
    const FO=kfFront(qs);if(!FO.every(q=>q.order==='move'&&q.tx!=null))continue;const P=FO.map(q=>({x:q.tx,y:q.ty}));if(P.some((a,i)=>P.some((b,k)=>k>i&&Math.hypot(a.x-b.x,a.y-b.y)<40)))continue;// 성벽처럼 한 점으로 몰리는 명령은 자리를 새로 기억하지 않는다
    const c=kfMean(P),dir=FO.length>1||qs.length>1?FO[0].dir:kfDir(c,G.dir);G.dir=dir;for(const q of qs)if(q.order==='move'&&q.tx!=null)q.kfOff=kfUn(q.tx-c.x,q.ty-c.y,dir);
    // 뒷줄이 앞줄보다 앞에 놓였으면 (선 긋기 등) 뒤로 돌린다
    for(const q of qs)if(kfRole(q)==='back'&&q.kfOff.d>-60)q.kfOff.d=-120;}
  kfTile();}
// 물러서기: 우리 쪽 뒤로, 대열 그대로 (활이 더 뒤에)
function kfRetreat(){const by={};for(const q of B.squads)if(q.kf&&q.kfO&&!q.kfOut&&kfAlive(q)&&B.sel.has(q))(by[q.kf]=by[q.kf]||[]).push(q);
  for(const id in by){const qs=by[id],g=B.kfG[id];if(qs.length<2||!g)continue;const c=kfMean(qs.map(squadCenter)),w={x:B.player===0?300:BW-300,y:c.y},ang=B.player===0?0:Math.PI,pts=kfSlots(qs,w,ang);kfCapture(g,qs,pts,ang);qs.forEach((q,i)=>kfMove(q,pts[i],ang));g.ot=B.time;}}

// ---------- 화면 ----------
function kfTile(){const box=$('bt-cmds');if(!box||!B)return;const set=(k,n,N)=>{const b=box.querySelector(`[data-c="${k}"]`);if(b){b.classList.toggle('on',n>0&&n===N);b.classList.toggle('half',n>0&&n<N);}};
  const qs=keepPick(),ws=kfPick();set('keep',qs.filter(q=>q.keepF).length,qs.length);set('tac:hold',ws.filter(q=>q.kf&&!q.kfOut).length,ws.length);
  for(const f in FORMATIONS)set('form:'+f,qs.filter(q=>q.formation===f&&!(q.kf&&!q.kfOut)).length===qs.length?qs.length:0,qs.length);}
{const _et=engageTile;engageTile=function(){const r=_et.apply(this,arguments);kfTile();return r;};}
const kfTag=q=>q.side!==B.player?'':(q.keepF?' · <span style="color:#bfe0ff">진영 유지</span>':'')+(q.kf?q.kfOut?' · <span class="muted" title="따로 명령을 받아 대열에서 벗어났습니다. M을 누르거나 모두에게 명령하면 돌아갑니다">대열 벗어남</span>':' · <span style="color:#ffe2a8">굳게 버티기</span>':'');

// ---------- 진영 유지 (V): 고른 진형의 모양을 지킨다 ----------
// 병사는 제 칸 둘레에서 손 닿는 적만 치고, 분대는 맞붙으면 멈춰 조금씩 밀고, 빈자리는 바로 메운다. 굳게 버티는 근접·활 분대도 같은 규칙
const fKeep=q=>q.side===B.player&&!q.machine&&!q.ship&&!(q.confT>0)&&!!(q.keepF||q.kf&&!q.kfOut&&!B.autoPlayer&&kfRole(q)!=='cav');
function keepPick(){const mine=B.squads.filter(q=>q.side===B.player&&kfAlive(q)&&!q.ship&&!q.machine&&canPick(q)),sel=mine.filter(q=>B.sel.has(q));return sel.length?sel:mine;}
function toggleKeep(){if(!B||B.watch||B.phase!=='fight'&&B.phase!=='deploy')return;const qs=keepPick();if(!qs.length)return;
  const on=!qs.every(q=>q.keepF);for(const q of qs){q.keepF=on;if(on&&B.phase==='fight'){if(q.order==='hold'){const c=squadCenter(q);q.x=c.x;q.y=c.y;}layoutSquad(q);}}
  const by=Object.keys(FORMATIONS).map(f=>[FORMATIONS[f],qs.filter(q=>q.formation===f).length]).filter(x=>x[1]).map(([n,c])=>`${n} ${c}`).join(' · ');
  kfSay(qs,on?`🔰 진영 유지! (${by})`:'진영 유지 끔',on?0:'#334');if(on)sfxBattle('drum');UI.battleSel();}
// 대열을 지킨 이점: 제 칸에 선 병사는 옆 동료와 서로 엄호해 정면에서 덜 다치고 더 세게 친다 (옆·뒤를 찔리거나 화살을 맞을 때는 그대로)
const KEEP={def:.9,atk:1.05};
const keepIn=u=>{if(!fKeep(u.sq))return false;const s=slotPos(u.sq,u);return Math.hypot(u.x-s.x,u.y-s.y)<46;};
const keepDef=(t,src)=>!t.isGen&&Math.hypot(src.x-t.x,src.y-t.y)<130&&keepIn(t)?KEEP.def:1;
// 병사가 노릴 적: 제 칸에서 너무 멀어지지 않는 적만 (장수는 조금 더 멀리)
function keepTarget(u,near,tr,ranged){const q=u.sq,h=slotPos(q,u),rc=q.ut.reach||30,L=u.isGen?170:rc+32,inL=o=>Math.hypot(o.x-h.x,o.y-h.y)<L,reach=rc+10;
  if(near&&(inL(near)||q.order!=='move'&&Math.hypot(near.x-u.x,near.y-u.y)<reach)){u.target=near;return;}
  if(u.target&&inL(u.target)&&Math.hypot(u.target.x-u.x,u.target.y-u.y)<(u.isGen?170:rc+50))return;
  u.target=q.order==='move'||ranged&&!u.isGen?null:nearestEnemy(u,u.isGen?150:rc+50,inL);}
// 분대 걸음: 줄이 흐트러지면 늦추고, 맞붙으면 멈춰 조금씩 민다
function keepPace(q,coh,alive){const k=coh>70?.3:coh>45?.55:coh>25?.8:1;q.kpC=0;if(q.order!=='attack')return k;
  const r=(q.ut.reach||30)+16,n=alive.filter(u=>u.target&&!u.target.dead&&Math.hypot(u.target.x-u.x,u.target.y-u.y)<r+(u.target.mounted?8:0)).length/alive.length;q.kpC=n;if(!n)return k;
  // 맞붙어 밀리거나 밀면 대열째 함께 움직인다 (기준점이 병사들을 따라간다)
  let mx=0,my=0,N=0;for(const u of alive)if(!u.isGen){const s=slotPos(q,u);mx+=u.x-s.x;my+=u.y-s.y;N++;}if(N){q.x+=mx/N*.08;q.y+=my/N*.08;}
  return n>=.45?0:k*.4;}
// 바라보는 쪽: 천천히 돌고, 맞붙어 싸우는 동안에는 크게 어긋날 때만 돈다
function keepTurn(q,a,dt){if(!fKeep(q)){q.dir=a;return;}const d=Math.atan2(Math.sin(a-q.dir),Math.cos(a-q.dir)),m=Math.abs(d);if(q.kpC>.1&&m<1.1)return;q.dir=m>.9?a:q.dir+clampN(d,-1.4*dt,1.4*dt);}
// 서 있을 때: 옆이나 뒤로 다가온 적 쪽으로 돌아선다 (3초에 한 번까지)
function keepFace(q){if(!fKeep(q)||q.order!=='hold'||kfFollows(q)||B.time<(q.kpT||0))return;q.kpT=B.time+.6;const c=squadCenter(q);let b=null,bd=320;
  for(const f of B.squads){if(f.side===q.side||!kfAlive(f))continue;const p=squadCenter(f),d=Math.hypot(p.x-c.x,p.y-c.y);if(d<bd&&d>60){bd=d;b=p;}}
  if(b){const a=Math.atan2(b.y-c.y,b.x-c.x);if(kfAng(a,q.dir)>.9){q.dir=a;layoutSquad(q);q.kpT=B.time+3;}}}
