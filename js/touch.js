/* ============================================================================
   손가락으로 하기 (휴대폰 · 태블릿)
   - 전투: 한 손가락으로 끌면 화면 이동, 두 손가락으로 벌리면 확대, 분대를 누르면 고르기,
     고른 뒤 빈 곳·적을 누르면 이동·공격 (마우스의 오른쪽 클릭), 고른 것이 없을 때 꾹 누르면 그쪽으로 화면 이동
   - 좁은 화면의 전투는 위에 얇은 띠, 아래에 갈피 단추(분대·명령·진형·장수·상세)만 두어 전장이 보이게 한다
   - 오른쪽 클릭·두 번 클릭이 있어야만 되던 일은 꾹 누르기·두 번 두드리기로도 된다
   ============================================================================ */
const TCH={tool:null,add:false,tab:'dep',held:false};
const tchOn=()=>document.documentElement.classList.contains('touch');
const tchPhone=()=>document.documentElement.classList.contains('phone');
// 전투 판을 얇게 쓰는 화면: 휴대폰, 그리고 손가락으로 하는 태블릿
const tchPb=()=>tchPhone()||tchOn()&&innerWidth<=1420;
const tchBuzz=n=>{try{navigator.vibrate&&navigator.vibrate(n);}catch(e){}};

// ---------- 손가락을 쓰는 기기인지 ----------
{const root=document.documentElement,on=()=>{if(!root.classList.contains('touch')){root.classList.add('touch');if(typeof B!=='undefined'&&B&&UI.screen==='battle')UI.battleHud(true);}};
  if(matchMedia('(pointer:coarse)').matches)root.classList.add('touch');
  addEventListener('pointerdown',e=>{if(e.pointerType==='touch')on();},true);
  // 누르고 있는 동안에는 전투 위 띠를 다시 그리지 않는다 (누르던 단추가 바뀌면 눌러도 듣지 않는다)
  addEventListener('pointerdown',e=>{TCH.held=!!(e.target&&e.target.closest&&e.target.closest('#battle .bt-top,#battle .bt-bottom,#battle #bt-dock'));},true);
  const off=()=>setTimeout(()=>{TCH.held=false;},80);addEventListener('pointerup',off,true);addEventListener('pointercancel',off,true);}

// ---------- 전장: 손가락 → 마우스가 하던 일 ----------
{const cv=$('bt'),wrap=cv.parentElement,F=new Map();let g=null,pin=null,last=null;
  const syn=(type,id,p,o)=>cv.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,clientX:p.x,clientY:p.y,pointerId:id,pointerType:'mouse',button:0,buttons:type==='pointerup'?0:1,...o}));
  const pos=e=>({x:e.clientX,y:e.clientY}),loc=p=>bScreen({clientX:p.x,clientY:p.y});
  const picking=()=>B.pickDuel||B.pickAdv||B.pickAtk||B.aim;
  const own=p=>{const w=bWorld(p),u=unitAt(w,B.player,34);return {u,q:u?u.sq:squadAt(p,B.player)};};
  const box=(id,p)=>{const s=loc(p);BI.box={x0:s.x,y0:s.y,x1:s.x,y1:s.y,add:TCH.add,hit:null};g.mode='box';tchBuzz(18);};
  const stopOne=()=>{if(!g)return;clearTimeout(g.hold);if(g.mode==='drag')syn('pointerup',g.id,g.p);BI.box=null;BI.rdrag=null;g=null;};
  // 두드리기: 우리 분대면 고르기, 고른 분대가 있으면 그곳으로 이동·공격
  const tap=(id,p)=>{const s=loc(p),now=performance.now(),dbl=!!last&&now-last.t<380&&Math.hypot(last.x-p.x,last.y-p.y)<34;last=dbl?null:{t:now,x:p.x,y:p.y};
    const click=o=>{syn('pointerdown',id,p,o);syn('pointerup',id,p,o);};
    if(B.watch||B.duel||picking()){click();return;}
    const {u,q}=own(s),ctl=B.ctrl&&!B.ctrl.dead;
    if(q){if(B.phase==='fight'&&dbl&&u&&u.isGen){takeControl(u.officer);return;}
      if(dbl&&canPick(q)){B.sel=new Set(B.squads.filter(o=>o.side===B.player&&o.type===q.type&&!o.routed&&canCmd(o)));selFix();UI.battleSel();return;}
      if(ctl&&!u){if(!canPick(q)){notMine(q);return;}if(TCH.add){B.sel.has(q)?B.sel.delete(q):B.sel.add(q);}else B.sel=new Set([q]);selFix();UI.battleSel();if(typeof sfx==='function')sfx('click');return;}
      click({shiftKey:TCH.add});return;}
    if((B.phase==='fight'||B.phase==='deploy')&&(B.sel.size||ctl)){rightClick(bWorld(s),{shiftKey:false,ctrlKey:false},s);UI.battleSel();return;}
    click();};
  const down=e=>{if(e.pointerType==='mouse')return;e.stopPropagation();if(e.cancelable)e.preventDefault();
    if(!B||B.phase==='loading'||B.phase==='end')return;try{wrap.setPointerCapture(e.pointerId);}catch(_){}
    const p=pos(e);F.set(e.pointerId,p);$('battle').classList.remove('pb-more');
    if(F.size===2){stopOne();const [a,b]=[...F.values()],m=loc({x:(a.x+b.x)/2,y:(a.y+b.y)/2});pin={d:Math.max(20,Math.hypot(a.x-b.x,a.y-b.y)),z:B.cam.z,w:bWorld(m)};last=null;return;}
    if(F.size>2)return;const id=e.pointerId,s=loc(p);g={id,p,p0:p,cx:B.cam.x,cy:B.cam.y,mode:null};
    if(B.duel)return;
    if(TCH.tool==='box'){box(id,p);return;}
    if(TCH.tool==='line'&&B.phase==='fight'&&B.sel.size){BI.rdrag={p0:s,w0:bWorld(s),p1:s,w1:bWorld(s)};g.mode='line';return;}
    if(B.phase==='deploy'&&!picking()){const {q}=own(s);if(q&&canPick(q)){g.own=true;return;}}
    /* 고른 병사가 없으면 꾹 누른 쪽으로 화면이 흘러간다. 고른 병사가 있으면 네모로 여럿 고르기 */const free=()=>!B.sel.size||!!(B.ctrl&&!B.ctrl.dead);if(!picking())g.hold=setTimeout(()=>{if(!g||g.id!==id||g.mode)return;if(B.watch||free())glide();else box(id,g.p);},B.watch||free()?240:420);};
  // 꾹 누르기: 화면 가운데에서 누른 곳을 향해 화면이 움직인다 (전략 지도의 ◀▶를 누르고 있는 느낌). 누른 채 손가락을 옮기면 방향이 바뀐다
  const glide=()=>{const me=g;g.mode='glide';tchBuzz(10);if(B.watch&&B.follow&&typeof watchStop==='function')watchStop();tchFree();let t0=performance.now(),run=0;const ar=glArrow();const step=t=>{if(g!==me||me.mode!=='glide'||!B||B.phase==='end'||B.duel){ar.hidden=true;return;}const dt=clampN((t-t0)/1000,.004,.05);t0=t;run+=dt;const r=wrap.getBoundingClientRect(),dx=me.p.x-r.left-r.width/2,dy=me.p.y-r.top-r.height/2,d=Math.hypot(dx,dy),dead=26;
      if(d>dead){const V=battleView(),v=(300+Math.min(1,run*1.6)*520)*Math.min(1,(d-dead)/90)*dt*BV.dpr/V.s;B.cam.x+=dx/d*v;B.cam.y+=dy/d*v;tchFree();battleView();ar.hidden=false;ar.style.left=me.p.x-r.left+'px';ar.style.top=me.p.y-r.top+'px';ar.style.transform=`translate(-50%,-50%) rotate(${Math.atan2(dy,dx)}rad)`;}else ar.hidden=true;requestAnimationFrame(step);};requestAnimationFrame(step);};
  const glArrow=()=>{let a=$('tch-glide');if(!a){a=document.createElement('div');a.id='tch-glide';a.innerHTML='<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18"/><path d="M15 11l10 9-10 9"/></svg>';wrap.appendChild(a);}a.hidden=true;return a;};
  const move=e=>{if(e.pointerType==='mouse')return;e.stopPropagation();if(!F.has(e.pointerId)||!B)return;const p=pos(e);F.set(e.pointerId,p);
    if(pin&&F.size>=2){const [a,b]=[...F.values()],m=loc({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),z=clampN(pin.z*Math.hypot(a.x-b.x,a.y-b.y)/pin.d,1,tchPb()?6:4);
      B.cam.z=z<1.03?1:z;tchFree();if(B.watch&&(B.follow||B.director)){B.followZ=B.cam.z;return;}
      const V=battleView();B.cam.x=pin.w.x-(m.x*BV.dpr-BV.w/2)/V.s;B.cam.y=pin.w.y-(m.y*BV.dpr-BV.h/2)/V.s;return;}
    if(!g||g.id!==e.pointerId)return;g.p=p;const dx=p.x-g.p0.x,dy=p.y-g.p0.y;
    if(!g.mode){if(Math.hypot(dx,dy)<9)return;clearTimeout(g.hold);if(B.duel)return;
      if(g.own){g.mode='drag';const {q}=own(loc(g.p0));if(q&&!B.sel.has(q)){B.sel=new Set([q]);selFix();}syn('pointerdown',g.id,g.p0);}
      else{g.mode='pan';g.p0=p;g.cx=B.cam.x;g.cy=B.cam.y;if(B.watch&&B.follow&&typeof watchStop==='function')watchStop();}return;}
    if(g.mode==='glide')return;if(g.mode==='pan'){tchFree();const V=BV.V||battleView();B.cam.x=g.cx-(p.x-g.p0.x)*BV.dpr/V.s;B.cam.y=g.cy-(p.y-g.p0.y)*BV.dpr/V.s;return;}
    syn('pointermove',e.pointerId,p);};
  const up=e=>{if(e.pointerType==='mouse')return;e.stopPropagation();if(!F.has(e.pointerId))return;F.delete(e.pointerId);
    if(pin){if(F.size<2)pin=null;g=null;return;}if(!B||!g||g.id!==e.pointerId){g=null;return;}
    const G0=g;g=null;clearTimeout(G0.hold);if(e.type==='pointercancel'&&G0.mode!=='drag'){BI.box=null;BI.rdrag=null;return;}
    if(!G0.mode){tap(e.pointerId,G0.p0);tchTools();return;}
    if(G0.mode==='pan'||G0.mode==='glide')return;
    if(G0.mode==='box'&&BI.box&&!boxBig(BI.box)){BI.box=null;return;}
    syn('pointerup',e.pointerId,G0.p);if(G0.mode==='box'||G0.mode==='line')TCH.tool=null;tchTools();};
  wrap.addEventListener('pointerdown',down,true);wrap.addEventListener('pointermove',move,true);wrap.addEventListener('pointerup',up,true);wrap.addEventListener('pointercancel',up,true);
  for(const t of ['pointerover','pointerout','pointerleave'])wrap.addEventListener(t,e=>{if(e.pointerType==='touch')e.stopPropagation();},true);}
// 화면을 손으로 옮기면 조종 중인 장수를 따라가던 것을 멈춘다 (장수에게 이동을 시키면 다시 따라간다)
function tchFree(){if(B&&B.ctrl&&!B.ctrl.dead)B.camFree=B.camHold=true;}

// ---------- 전장 옆 단추: 더하기 · 네모 · 줄 세우기 · 풀기 ----------
function tchTools(){let el=$('tch-tools');const on=tchOn()&&B&&UI.screen==='battle'&&!B.watch&&!B.duel&&(B.phase==='fight'||B.phase==='deploy');
  if(!on){if(el)el.hidden=true;return;}
  if(!el){el=document.createElement('div');el.id='tch-tools';$('battle').appendChild(el);
    el.innerHTML=`<button data-tt="add"><b>＋</b><span>더하기</span></button><button data-tt="box"><b>▭</b><span>네모</span></button><button data-tt="line"><b>╱</b><span>줄 서기</span></button><button data-tt="off"><b>✕</b><span>풀기</span></button>`;
    el.querySelectorAll('[data-tt]').forEach(b=>b.onclick=()=>{const k=b.dataset.tt;if(!B)return;
      if(k==='add'){TCH.add=!TCH.add;if(TCH.add)toast('누르는 분대를 차례로 더합니다. 다시 누르면 뺍니다',2200);}
      else if(k==='box'){TCH.tool=TCH.tool==='box'?null:'box';if(TCH.tool)toast('손가락으로 네모를 그려 분대를 고르세요',2200);}
      else if(k==='line'){TCH.tool=TCH.tool==='line'?null:'line';if(TCH.tool)toast('줄을 그으면 고른 분대가 그 줄에 나란히 섭니다',2400);}
      else if(tchPick())tchCancel();
      else{TCH.tool=null;B.sel.clear();if(B.ctrl)releaseControl();UI.battleSel();UI.battleSkillsTick&&UI.battleSkillsTick();}
      if(typeof sfx==='function')sfx('click');tchTools();});}
  el.hidden=false;const pk=tchPick(),n=B.sel.size;const f=k=>el.querySelector(`[data-tt="${k}"]`);
  f('add').classList.toggle('on',TCH.add);f('box').classList.toggle('on',TCH.tool==='box');f('line').classList.toggle('on',TCH.tool==='line');f('line').hidden=B.phase!=='fight'||n<2;
  f('add').hidden=f('box').hidden=!!pk;const o=f('off');o.hidden=!pk&&!n&&!B.ctrl;o.classList.toggle('hot',!!pk);const t=pk?'그만두기':B.ctrl&&!B.ctrl.dead&&n<2?'조종 풀기':`풀기 ${n||''}`;if(o.lastChild.textContent!==t)o.lastChild.textContent=t;}
const tchPick=()=>!!(B&&(B.pickDuel||B.pickAdv||B.pickAtk||B.aim));
function tchCancel(){if(B.pickDuel)duelPickCancel();B.pickAdv=B.pickAtk=false;B.aim=null;UI.battleSkillsTick&&UI.battleSkillsTick();}

// ---------- 좁은 화면의 전투 판 ----------
const TCH_TABS=[['dep','배치'],['sq','분대'],['cmd','명령'],['form','진형·전술'],['gen','장수'],['sel','상세']];
function tchHud(){const bt=$('battle');document.documentElement.classList.toggle('phb',tchPb());if(!B||!tchPb()){bt.classList.remove('pb','pb-more');return;}
  let bar=$('pb-bar'),tabs=$('pb-tabs');bt.classList.add('pb');
  if(!bar){bar=document.createElement('div');bar.id='pb-bar';const side=s=>`<div class="pb-s" data-s="${s}"><b></b><span></span><i><u></u></i></div>`;
    bar.innerHTML=side(0)+`<div class="pb-m"><button data-pb="go" class="primary">시작</button><button data-pb="pause">Ⅱ</button><button data-pb="spd">1×</button><button data-pb="more">⋯</button></div>`+side(1);bt.appendChild(bar);
    bar.querySelector('[data-pb=go]').onclick=()=>{if(B&&B.phase==='deploy'){const b=$('bt-go');b?b.click():startFight();}};
    bar.querySelector('[data-pb=pause]').onclick=()=>{if(!B)return;const b=$('bt-pause');b?b.click():(B.paused=!B.paused);tchHud();};
    bar.querySelector('[data-pb=spd]').onclick=()=>{if(!B)return;const L=[1,1.5,2,3,.5];const want=L[(L.indexOf(B.speed)+1)%L.length];tchSpeed(want);tchHud();};
    bar.querySelector('[data-pb=more]').onclick=()=>bt.classList.toggle('pb-more');
    tabs=document.createElement('div');tabs.id='pb-tabs';tabs.innerHTML=TCH_TABS.map(([k,t])=>`<button data-pt="${k}">${t}</button>`).join('');bt.appendChild(tabs);
    tabs.querySelectorAll('[data-pt]').forEach(b=>b.onclick=()=>{TCH.tab=TCH.tab===b.dataset.pt?'':b.dataset.pt;if(typeof sfx==='function')sfx('click');tchHud();});
    const h=document.createElement('button');h.className='small pb-help';h.textContent='❓ 조작법';h.onclick=()=>{bt.classList.remove('pb-more');UI.battleHelp();};const top=bt.querySelector('.bt-top');top.appendChild(h);top.addEventListener('click',e=>{if(e.target.closest('#bt-watch,#bt-auto,#bt-flee,#bt-home,#bt-give'))bt.classList.remove('pb-more');});}
  const dep=B.phase==='deploy';
  for(const s of [0,1]){const S=B.sides&&B.sides[s];if(!S)return;const n=B.units.filter(u=>u.side===s&&!u.dead&&!u.fled&&!u.isGen&&!u.machine).length,sq=B.squads.filter(q=>q.side===s&&!q.machine&&aliveUnits(q).length),m=sq.length?sq.reduce((a,q)=>a+q.morale,0)/sq.length:0,e=bar.querySelector(`[data-s="${s}"]`),b=e.querySelector('b'),u=e.querySelector('u');
    b.textContent=S.nation+(s===B.player&&!B.watch?' ★':'');b.style.color=S.color;e.querySelector('span').textContent=fmt(n*B.fig);u.style.width=Math.max(0,Math.min(100,m))+'%';u.style.background=moraleColor(m);}
  const q=k=>bar.querySelector(`[data-pb=${k}]`),t=Math.floor(B.time||0),tx=(B.paused?'▶ ':'Ⅱ ')+`${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;
  q('go').hidden=!dep;q('pause').hidden=dep;if(q('pause').textContent!==tx)q('pause').textContent=tx;q('pause').classList.toggle('on',!!B.paused);const sp=B.speed+'×';if(q('spd').textContent!==sp)q('spd').textContent=sp;q('spd').hidden=dep;
  // 갈피: 배치 중엔 「배치」, 싸움이 시작되면 「분대」부터
  if(B._pbPh!==B.phase){B._pbPh=B.phase;TCH.tab=dep?'dep':B.phase==='fight'?'sq':TCH.tab;if(dep){TCH.add=false;TCH.tool=null;}}
  const ctl=!!(B.ctrl&&!B.ctrl.dead);if(ctl&&!B._pbCt)TCH.tab='sel';else if(!ctl&&B._pbCt&&TCH.tab==='sel'&&!dep)TCH.tab='sq';B._pbCt=ctl;
  const tab=B.watch?'watch':TCH.tab;bt.dataset.pt=tab;tabs.hidden=!!B.watch;
  tabs.querySelectorAll('[data-pt]').forEach(b=>{const k=b.dataset.pt;b.hidden=k==='dep'?!dep:k==='sq'?dep:false;b.classList.toggle('on',k===tab);if(k==='sel'){const l=ctl?'🎮 조종':'상세';if(b.textContent!==l)b.textContent=l;}});
  // 처음에는 우리 진영을 가까이 보여 준다 (전장 전체는 두 손가락으로 오므려서)
  if(dep&&!B._pbCam){B._pbCam=1;const mine=B.squads.filter(q=>q.side===B.player);if(mine.length){const c=mine.map(squadCenter);B.cam.z=innerHeight>innerWidth?2.6:1.5;B.cam.x=c.reduce((a,p)=>a+p.x,0)/c.length;B.cam.y=c.reduce((a,p)=>a+p.y,0)/c.length;}}}
function tchSpeed(v){let n=0;while(B&&B.speed!==v&&n++<8){const b=$(B.speed<v?'bt-fast':'bt-slow'),was=B.speed;if(b)b.click();if(!B||B.speed===was)break;}}
{const _ht=UI.battleHudTick;UI.battleHudTick=function(force){if(TCH.held&&!force)return;const r=_ht.apply(this,arguments);tchHud();tchTools();return r;};}
{const _bs=UI.battleSel;UI.battleSel=function(){const r=_bs.apply(this,arguments);if(B&&tchPb()&&B.info&&B.info.sq&&B.info.sq.side===B.player)UI.battleInfo(null);/* 우리 분대 정보는 「상세」에서 */
  if(tchOn()&&B){const h=$('bt-sel').querySelector(':scope>span.muted');if(h)h.textContent='분대를 누르면 고르고, 빈 곳·적을 누르면 이동·공격합니다. 빈 곳을 꾹 누르면 그쪽으로 화면이 움직입니다.';}tchTools();return r;};}
{const _bh=UI.battleHud;UI.battleHud=function(){const r=_bh.apply(this,arguments);if(tchOn()&&B&&B.phase==='deploy'){const h=$('bt-deploy').querySelector(':scope>span.muted');if(h)h.innerHTML='분대를 <b>끌면</b> 옮겨집니다 · 분대를 누르고 빈 곳을 누르면 그리로 · 빈 곳을 끌면 화면 이동 · <b>두 손가락</b>으로 확대·축소';const b=$('bt-go');if(b)b.textContent='전투 시작';}tchHud();tchTools();return r;};}
{const _vp=viewPad;viewPad=function(){if(!B||!tchPb())return _vp.apply(this,arguments);if(B.duel)return innerHeight>innerWidth?{t:260,l:0,r:0,b:260}:{t:130,l:0,r:0,b:130};const p=$('pb-tabs'),c=BV.cv.getBoundingClientRect(),r=p&&!p.hidden?p.getBoundingClientRect():null;return {t:52,l:0,r:0,b:r&&r.height?Math.max(0,c.bottom-r.top+10):120};};}
{const _at=addText;addText=function(x,y,s,...a){return _at.call(this,x,y,tchOn()&&typeof s==='string'?tchWord(s):s,...a);};}
{const _to=toast;toast=function(s,...a){return _to.call(this,tchOn()&&typeof s==='string'?tchWord(s):s,...a);};}
// 마우스·글쇠 말을 손가락 말로
function tchWord(s){return s.replace(/\s*\((?:Esc·)?오른쪽 클릭(?:\/Esc)? ?=? ?(?:그만두기|취소)\)/g,'').replace(/ · 오른쪽 클릭\/Esc 취소/g,'').replace(/분대를 클릭·끌기로 고르고 오른쪽 클릭 \([^)]*\)/,'분대를 누르고, 갈 곳이나 적을 누르세요').replace(/\(Q = 전체 · 아래 분대 목록\)/,'(아래 「분대」 목록)');}
// 조작법: 손가락으로 할 때
{const _hp=UI.battleHelp;UI.battleHelp=()=>{if(!tchOn())return _hp();const el=$('bt-help');if(!el)return;if(!el.hidden){el.hidden=true;return;}
  const row=(k,d)=>`<tr><td><kbd>${k}</kbd></td><td>${d}</td></tr>`;
  el.innerHTML=`<h3>⚔ 전장 조작법 <button class="small" onclick="$('bt-help').hidden=true">닫기</button></h3><div class="bh-cols">
    <table><caption>화면</caption>${row('한 손가락 끌기','화면 이동')+row('꾹 누르고 있기','고른 병사가 없을 때, 누른 쪽으로 화면이 계속 움직인다')+row('두 손가락','벌리면 확대, 오므리면 축소')+row('작은 지도','누른 곳으로 화면 이동')+row('⋯','퇴각 · 자동 지휘 · 관전 · 날씨와 군량')}</table>
    <table><caption>분대</caption>${row('분대 누르기','고르기 (두 번 누르면 같은 병과 모두)')+row('빈 곳 누르기','고른 분대가 그리로 이동')+row('적 누르기','고른 분대가 그 적을 공격')+row('▭ 네모','네모 안의 분대를 모두 고르기 (분대를 고른 뒤에는 꾹 눌렀다 끌어도 된다)')+row('＋ 더하기','켜 두면 누르는 분대를 차례로 더한다')+row('╱ 줄 서기','그은 줄을 따라 나란히 선다')+row('✕ 풀기','고른 것·조종·겨누던 것을 그만둔다')}</table>
    <table><caption>장수</caption>${row('장수 두 번 누르기','그 장수를 직접 조종')+row('「장수」의 얼굴','직접 조종')+row('특기 그림','그 특기 쓰기')}</table></div>`;el.hidden=false;};}

// ---------- 오른쪽 클릭 → 꾹 누르기, 두 번 클릭 → 두 번 두드리기 (아이폰은 스스로 만들어 주지 않는다) ----------
{let s=null,eat=0,ctx=0,dc=0,lt=null;const LP='#modal-box [data-ft],#modal-box [data-op]',DC='[data-cgo],#rg-log,.rg-log,#map,[data-id="custom"],.mp-ct';
  addEventListener('contextmenu',()=>{ctx=performance.now();if(s){clearTimeout(s.t);s=null;}},true);addEventListener('dblclick',()=>{dc=performance.now();},true);
  addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||!e.target.closest)return;const c=e.target.closest(LP);if(!c)return;const o={x:e.clientX,y:e.clientY,c:e.target};
    o.t=setTimeout(()=>{s=null;if(performance.now()-ctx<900)return;eat=performance.now();tchBuzz(18);o.c.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:o.x,clientY:o.y,button:2}));},620);s=o;},true);
  addEventListener('pointermove',e=>{if(s&&Math.hypot(e.clientX-s.x,e.clientY-s.y)>10){clearTimeout(s.t);s=null;}},true);
  for(const t of ['pointerup','pointercancel'])addEventListener(t,()=>{if(s){clearTimeout(s.t);s=null;}},true);
  addEventListener('click',e=>{if(eat&&performance.now()-eat<900){eat=0;e.stopPropagation();e.preventDefault();return;}
    if(!tchOn()||!e.isTrusted||!e.target.closest)return;const c=e.target.closest(DC);if(!c)return;const now=performance.now();
    if(lt&&lt.c===c&&now-lt.t<360){lt=null;const T=e.target,x=e.clientX,y=e.clientY;setTimeout(()=>{if(performance.now()-dc>400&&T.isConnected)T.dispatchEvent(new MouseEvent('dblclick',{bubbles:true,cancelable:true,clientX:x,clientY:y}));},60);}else lt={c,t:now};},true);}

// ---------- 좁은 화면의 넓은 표 → 줄마다 카드로 ----------
function tchTables(){if(!tchPhone())return;const box=document.querySelector('#modal-box');if(!box)return;const W=box.clientWidth-20;
  for(const t of box.querySelectorAll('table')){if(t.classList.contains('tstack')||t.closest('.bt-help')||!t.offsetParent)continue;const h=t.tHead&&t.tHead.rows[0]||(t.rows[0]&&t.rows[0].querySelector('th')&&!t.rows[0].querySelector('td')?t.rows[0]:null);
    t.style.zoom='';if(t.scrollWidth<=W+2||t.rows.length<2)continue;const L=h?[...h.cells].flatMap(c=>Array(c.colSpan||1).fill(c.textContent.trim().replace(/[▲▼↕]/g,''))):[];if(h&&!h.querySelector('button,[onclick],[data-sort]'))h.classList.add('ts-h');else if(h)h.classList.add('ts-s');
    for(const r of t.rows){if(r===h)continue;let i=0;for(const c of r.cells){const l=L[i];if(l&&i>0&&c.colSpan<2)c.dataset.th=l;if(c.querySelector('button,select,input'))c.classList.add('ts-b');i+=c.colSpan||1;}}
    t.classList.add('tstack');}}
{let q=0;const box=document.querySelector('#modal-box');if(box)new MutationObserver(()=>{if(q||!tchPhone())return;q=1;requestAnimationFrame(()=>{q=0;tchTables();});}).observe(box,{childList:true,subtree:true});}

// ---------- 전장 일기토: 긴 단추 글을 두 줄로 나누어 엄지로 누르기 쉽게 ----------
{const _fh=UI.fieldDuelHud;UI.fieldDuelHud=()=>{const r=_fh();const el=$('bt-duel');if(el&&!el.hidden&&tchOn()){for(const b of el.querySelectorAll('.rt-b')){const w=document.createTreeWalker(b,4);let n;while(n=w.nextNode()){const m=n.data.match(/\s*\((누르고 있[^)]*)\)/);if(m){n.data=n.data.replace(m[0],'');const t=document.createElement('small');t.textContent=m[1].replace('누르고 있다 떼기','눌렀다 떼기').replace('누르고 있기','누르고 있기');b.appendChild(t);break;}}}
  const a=el.querySelector('[data-fdauto]');if(a){const w=document.createTreeWalker(a,4);let n;while(n=w.nextNode())n.data=n.data.replace(' (T)','');}}return r;};}

// ---------- 함께 하기: 좁은 화면에서는 접어 두고, 누르면 펼친다 ----------
{const _pl=mpPlace;mpPlace=function(){if(tchPhone()&&!MPI._ph){MPI._ph=1;MPI.chatOff=true;MPI.hudMin=true;}const cg=$('mp-ctg');if(cg&&cg.textContent!==(MPI.chatOff?'▴':'▾'))cg.textContent=MPI.chatOff?'▴':'▾';const r=_pl.apply(this,arguments);const h=$('mp-hud');if(h)h.classList.toggle('mini',tchPhone()&&!!MPI.hudMin);const i=$('mp-in');if(i&&tchOn()&&!i.dataset.tc){i.dataset.tc=1;i.placeholder='할 말을 쓰세요';}return r;};
  document.addEventListener('click',e=>{if(!tchPhone()||!e.target.closest)return;if(e.target.closest('#mp-hud .mp-h')){MPI.hudMin=!MPI.hudMin;mpPlace();}else if(e.target.closest('#mp-chat.off .mp-ct')&&!e.target.closest('button'))$('mp-ctg').click();});
  const _at=mpChatAt;mpChatAt=function(c,sc,w){if(!tchPhone()||MPI.chatDrag||mpCPos()[sc]||sc!=='strategy'||!w)return _at.apply(this,arguments);
    const r=w.getBoundingClientRect(),t=$('side-tab'),q=t&&t.offsetParent?t.getBoundingClientRect():null,W=c.offsetWidth,off=c.classList.contains('off');let x=r.right-W-52,b=innerHeight-r.bottom+10;if(!off||q&&q.right+6>x){x=r.right-W-(off?52:6);b=innerHeight-(q?q.top:r.bottom-50)+7;}c.style.left=Math.max(4,Math.round(x))+'px';c.style.right='auto';c.style.bottom=Math.round(b)+'px';};}
