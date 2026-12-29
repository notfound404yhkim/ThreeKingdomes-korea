/* ============================================================================
   싸움 도중에 닿는 원군
   - 제때 닿은 원군은 지금처럼 수비군과 합쳐 처음부터 싸운다 (aid.js)
   - 한 달 거리까지 온 원군(달이 끝날 때 남은 길이 한 달)은 싸움이 시작되고 LATE_T초 뒤 전장 가장자리에서 들어온다.
     그보다 멀거나, 그 전에 싸움이 끝나면 지금처럼 가던 길을 간다 (고을을 잃었으면 도읍으로)
   - 들어온 원군은 살아남은 만큼: 지켜냈으면 그 고을에, 졌으면 떠나온 고을로 (그곳도 잃었으면 도읍으로)
   - spec.def.late = [{cid 길 위의 무리 번호, nation, from, troops, sq, drill, elite, train, offs:[인물 번호]}] · res.late = {번호: 살아남은 병사}
   - 바다 싸움에는 끼지 못한다. 약탈·사냥·일기토도 마찬가지
   ============================================================================ */
const LATE_T=120,LATE_R=4;// 직접 치를 때: 2분 뒤 · 맡겨서 치를 때: 네 번째 판부터
const lateOf=sp=>sp&&sp.def&&sp.def.late||[],lateMen=L=>L.reduce((a,l)=>a+troopsSum(l.troops),0);
function lateFill(spec){if(spec.naval)return;const L=(G.convoys||[]).filter(c=>c.eta===1&&c.nation===spec.def.nation&&c.to===spec.region.id&&c.cargo&&troopsSum(c.cargo.troops||{})>=10)
  .map(c=>({cid:c.id,nation:c.nation,from:c.from,troops:{...c.cargo.troops},sq:c.cargo.sq||null,drill:{...(c.cargo.drill||{})},elite:{...(c.cargo.elite||{})},train:(R(c.from)||{}).train||spec.def.train,offs:(c.officers||[]).filter(i=>OFF(i)&&OFF(i).status==='active'&&!(OFF(i).injured>0))}));if(L.length)spec.def.late=L;}
const lateNote=s=>s.late&&s.late.length&&s.nation===G.player?`<div class="small" style="color:#9fd6ff">🛡 원군 ${fmt(lateMen(s.late))}명이 싸움 시작 2분 뒤에 닿습니다</div>`:'';

/* ---------- 싸움이 끝난 뒤 ---------- */
// 상처·포로를 셈하기 전에: 싸움터에 들어온 사람은 더는 길 위에 있지 않다
function latePre(spec,res){const L=lateOf(spec).filter(l=>res.late&&res.late[l.cid]);for(const l of L)for(const i of l.offs){const o=OFF(i);if(o){o.travel=false;o.location=spec.region.id;}}return L;}
function latePost(spec,res,L){for(const l of L){const c=(G.convoys||[]).find(x=>x.id===l.cid);if(!c)continue;G.convoys=G.convoys.filter(x=>x!==c);const t=spec.region,won=t.owner===c.nation,src=R(c.from),hr=won?t:src&&src.owner===c.nation?src:capOf(c.nation),tr=res.late[l.cid],n=troopsSum(tr);
    if(res.auto)for(const i of l.offs){const o=OFF(i);if(o&&o.status==='active'&&Math.random()<(won?.08:.2))wound(o,Math.random()<.3);}
    for(const i of c.officers){const o=OFF(i);if(!o)continue;o.travel=false;if(o.status!=='active'||o.nation!==c.nation)continue;if(l.offs.includes(i)){gainExp(o,won?8:4,expFight(o));addMerit(o,won?6:-1);}}
    if(hr&&hr.owner===c.nation)deliver(c.nation,hr.id,{...c.cargo,troops:{...tr}},c.officers);
    logTo(c.nation,`🛡 ${src?src.displayName+'에서 온 ':''}원군이 ${t.displayName} 싸움에 뛰어들었다. ${hr&&hr.owner===c.nation?(won?`살아남은 ${fmt(n)}명은 그대로 머문다.`:`살아남은 ${fmt(n)}명은 ${wRo(hr.displayName)} 물러났다.`):'돌아갈 곳을 잃고 흩어졌다.'}`,'war');}}

/* ---------- 싸움터에 들어온다 (계산하는 쪽) ---------- */
function lateTick(){const L=lateOf(B.spec);if(!L.length||B.lateIn||B.sea||B.time<LATE_T)return;B.lateIn=true;const s0=B.squads.length,u0=B.units.length,S=B.sides[1],F=B.fort,up=!F||B.units.filter(u=>!u.side&&!u.dead&&!u.fled&&u.y<F.cy).length<=B.units.filter(u=>!u.side&&!u.dead&&!u.fled&&u.y>=F.cy).length;
  for(const l of L){const n0=B.squads.length,offs=l.offs.map(OFF).filter(o=>o&&o.status==='active'&&!B.units.some(u=>u.officer===o));armySquads({...l,officers:offs,morale:S.morale},1,false,true);for(const q of B.squads.slice(n0)){q.late=l.cid;for(const u of q.units)if(u.isGen)u.lateG=true;}
    S.men+=troopsSum(l.troops);S.officers.push(...offs);for(const o of offs)for(const k of effSkills(o))if(SKILLS[k]&&SKILLS[k].kind==='battle'&&SKILLS[k].active){S.skillList.push({o,k,ally:false});S.cd[o.id+':'+k]=6;}}
  const Q=B.squads.slice(s0),rows=F?6:Math.max(1,Math.floor((B.yMax-B.yMin-160)/200)+1),cy=(B.yMin+B.yMax)/2,C=B.cos&&B.cos.filter(c=>c.side===1),ch=!B.cos&&B.player===1?cmdScope().chief:null;
  Q.forEach((q,i)=>{const c=Math.floor(i/rows),r=i%rows,n=Math.min(rows,Q.length-c*rows);if(F){q.x=clampN(1330+r*200,80,BW-80);q.y=up?B.yMin+60+c*120:B.yMax-60-c*120;q.dir=up?Math.PI/2:-Math.PI/2;}else{q.x=BW-70-c*170;q.y=clampN(cy+(r-(n-1)/2)*200,B.yMin+50,B.yMax-50);q.dir=Math.PI;}
    snapSquad(q);for(const u of q.units)u.facing=-1;q.hx=q.x;q.hy=q.y;q.cmdBy=q.general?q.general.officer:ch;
    if(B.cos){const me=q.general&&C.find(c=>c.me===q.general.officer.id),sum=k=>B.squads.filter(x=>x.own===k).reduce((a,x)=>a+x.units.length,0);q.own=me?me.seat:C.length?C.slice().sort((a,b)=>sum(a.seat)-sum(b.seat))[0].seat:-1;}
    issue(q,'move',clampN(q.x+Math.cos(q.dir)*330,60,BW-60),clampN(q.y+Math.sin(q.dir)*240,B.yMin,B.yMax));});
  S.start+=B.units.length-u0;const ui=new Map(B.units.slice(u0).map((u,i)=>[u,i]));
  B.lateAdd=mpClone({b:s0,men:S.men,start:S.start,offs:S.officers.map(o=>o.id),sk:S.skillList.map(x=>({o:x.o.id,k:x.k,ally:x.ally})),n:lateMen(L),sq:Q.map(q=>({p:mpbPlain(q),ut:q.ut,el:q.elite?{icon:q.elite.icon,name:q.elite.name}:null,g:q.general?ui.get(q.general):-1,c:q.cmdO?q.cmdO.id:0})),
    u:B.units.slice(u0).map(u=>[Q.indexOf(u.sq),u.sprite,u.isGen?1:0,u.size,u.mounted?1:0,u.mhp,0,0,u.officer?u.officer.id:0,u.id,Math.round(u.x),Math.round(u.y),u.officer?u.officer.name:0])});if(B.mps)B.mps.add=B.lateAdd;lateSay(lateMen(L));}
function lateSay(n){const mine=B.player===1&&!(B.watch&&!B.mine),q=B.squads[B.squads.length-1],p=q?squadCenter(q):{x:BW/2,y:BH/2};MPB.skip=null;toast(`🛡 ${mine?'우리':B.sides[1].nation} 원군 ${fmt(n)}명이 전장에 닿았다! (${B.fort?p.y<B.fort.cy?'위쪽':'아래쪽':'오른쪽'} 가장자리)`,4500);sfxBattle('horn');if(typeof sfx==='function')sfx('shout',{vol:1.2});
  if(!B.mpv)addText(p.x,p.y-90,`${B.sides[1].nation} 원군이 닿았다!`,'#fff6d0','#2f5f17',2.4);UI.battleRoster();UI.battleSkills();UI.battleHudTick(true);}
{const _bu=battleUpdate;battleUpdate=function(){const r=_bu.apply(this,arguments);if(B&&B.phase==='fight'&&!B.mpv&&!B.duel&&!B.spec.duelMode&&!B.spec.hunt&&B.spec.def.late)lateTick();return r;};}
{const _sf=startFight;startFight=function(){const was=B&&B.phase,r=_sf.apply(this,arguments);if(B&&was==='deploy'&&B.phase==='fight'&&lateLeft()!=null)toast(`🛡 원군 ${fmt(lateMen(lateOf(B.spec)))}명이 오고 있습니다. 2분을 버티면 전장에 닿습니다`,5000);return r;};}
// 우리 원군이 닿을 때까지 남은 초 (없거나 이미 닿았으면 null)
const lateLeft=()=>B&&B.sides&&lateOf(B.spec).length&&!B.sea&&B.player===1&&!(B.watch&&!B.mine)&&!B.lateIn&&B.phase!=='end'?Math.max(0,Math.ceil(LATE_T-(B.phase==='fight'?B.time:0))):null;
{const _ht=UI.battleHudTick;UI.battleHudTick=function(){const r=_ht.apply(this,arguments),s=lateLeft();let e=$('bt-late');if(s==null){if(e)e.remove();return r;}if(!e){e=document.createElement('div');e.id='bt-late';$('battle').appendChild(e);}const t=`🛡 원군 ${fmt(lateMen(lateOf(B.spec)))}명 · ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')} 뒤`;if(e.textContent!==t)e.textContent=t;return r;};}
{const _cb=closeBattle;closeBattle=function(){const e=$('bt-late');if(e)e.remove();return _cb.apply(this,arguments);};}

/* ---------- 보는 쪽 ---------- */
function lateGot(m){if(!B||!B.sides||B.phase==='loading'||B.phase==='end'||!Array.isArray(m.sq)||B.squads.length!==m.b)return;B.lateIn=true;const S=B.sides[1],O=(id,n,sp)=>B.units.map(u=>u.officer).find(o=>o&&o.id===id)||mpbOff(id,n,sp),of=new Map();
  for(const x of m.u)if(x[8])of.set(x[8],O(x[8],x[12],x[1]));const o_=id=>of.get(id)||O(id);S.men=m.men;S.start=m.start;S.officers=m.offs.map(o_);S.skillList=m.sk.map(x=>({...x,o:o_(x.o)}));
  const Q=m.sq.map(d=>({...d.p,ut:d.ut,elite:d.el,units:[],general:null,target:null,aimSq:null,amove:null,cmdO:d.c?o_(d.c):null})),U=m.u.map(x=>{const sq=Q[x[0]],u={id:x[9],side:1,sq,sprite:x[1],isGen:!!x[2],type:sq.type,x:x[10],y:x[11],nx:x[10],ny:x[11],hp:x[5],mhp:x[5],dead:false,fled:false,target:null,anim:null,walk:Math.random()*4,facing:-1,fy:1,hitT:0,fallT:0,size:x[3],mounted:!!x[4],pose:0,moving:false,vx:0,vy:0,spd:0,officer:x[8]?o_(x[8]):undefined,atkT:0,rcdT:0,sway:0,kbx:0,kby:0};sq.units.push(u);return u;});
  m.sq.forEach((d,i)=>{if(d.g>=0)Q[i].general=U[d.g];});B.squads.push(...Q);B.units.push(...U);lateSay(m.n);}
{const _r=mpbRead;mpbRead=function(m){if(m.add)try{lateGot(m.add);}catch(e){console.error(e);}const r=_r.apply(this,arguments);/* 원군이 들어온 소식을 놓쳤으면 다시 받는다 */if(m.q&&B&&B.mpv&&B.phase==='fight'&&m.q.length>B.squads.length&&!(performance.now()-(B.mpv.lk||-9e3)<3000)){B.mpv.lk=performance.now();mpTo(B.mpv.from,{t:'bkey'});}return r;};}
