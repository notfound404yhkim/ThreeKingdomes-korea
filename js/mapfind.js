/* ============================================================================
   전략 지도: 고을 찾기 · 나라별 고유 색 · 동맹별 보기
   - 고을 찾기: 이름 일부, 초성(ㅍㅇ → 평양), 옛 이름, 지금 땅 이름, 나라 이름으로 찾는다. 「/」 키로 바로 쓴다
   - 나라별 색: 나라마다 서로 뚜렷이 다른 색을 하나씩 갖는다 (G.mapCol에 적어 두어 판이 끝날 때까지 그대로)
   - 동맹별: 우리 편을 먼저 묶고, 나머지는 큰 나라부터 동맹·속국을 묶는다. 약조는 도읍끼리 이은 선으로 보인다.
     남의 나라끼리의 약조는 첩보(또는 내통자)로 아는 것만 보이고, 모르는 나라는 「동맹 모름」 색이다
   ============================================================================ */
/* ---------- 나라별 고유 색 ---------- */
const NAT_PAL=['#e0483c','#2f86e0','#f0c22e','#3fae4e','#9a5fe0','#f08a2c','#22b8b0','#e865a8','#8a5a2e','#a8d648','#5a5fd0','#c0306a','#7fc8f0','#6f7d2a','#f0a58a','#2f6f5a','#c9a0f0','#7a2f2a'];
const colDist=(a,b)=>{const p=colRGB(a),q=colRGB(b),m=(p[0]+q[0])/2;return Math.sqrt((2+m/256)*(p[0]-q[0])**2+4*(p[1]-q[1])**2+(2+(255-m)/256)*(p[2]-q[2])**2);};
// 새 게임: 미리보기에서 본 색 그대로 시작한다 (지도 · 글자 · 화살표 · 전투 화면)
{const _ng=newGame;newGame=function(opt){const r=_ng.apply(this,arguments);try{const sc=SCENARIOS.find(s=>s.id===opt.scenario);if(G&&sc&&sc.id!=='custom'){const P=scenPal(sc);G.mapCol={...P};for(const n in P)if(n!=='중립'&&NATIONS[n]&&NATIONS[n].dynamic)NATIONS[n].color=P[n];}}catch(e){console.error(e);}return r;};}
// 땅이 있는 나라의 색과 겹치지 않는 색을 하나 골라 그 나라의 색으로 정한다
function natCol(n){if(typeof G==='undefined'||!G)return colHex((NATIONS[n]||{}).color);if(!n)return '#888888';const M=G.mapCol=G.mapCol||{};if(M[n])return M[n];
  const used=Object.keys(M).filter(x=>x!==n&&G.nations[x]&&G.nations[x].alive).map(x=>M[x]),far=c=>used.length?Math.min(...used.map(u=>colDist(u,c))):999;
  if(NAT_FIX[n]&&far(NAT_FIX[n])>60)return M[n]=NAT_FIX[n];
  const keep=Object.keys(NAT_FIX).filter(x=>x!==n&&!M[x]&&G.nations[x]&&G.nations[x].alive).map(x=>NAT_FIX[x]),own=vividCol(colHex((NATIONS[n]||{}).color));
  const all=c=>Math.min(far(c),...(keep.length?keep.map(u=>colDist(u,c)):[999]));/* 큰 나라 색은 비워 둔다 */
  return M[n]=[own,...NAT_PAL].map((c,i)=>({c,d:all(c)+(i?0:20)})).sort((a,b)=>b.d-a.d)[0].c;}
/* ---------- 동맹 묶음 ---------- */
const ALLY_US='#e8c34a',ALLY_NONE='#7c8896',ALLY_EMPTY='#5c5a53',ALLY_UNK='#39414f',ALLY_PAL=['#3f8fd8','#d1453a','#37a35a','#a06be0','#e076b0','#1fa8a0','#dd8a3a','#7d5a34'];
// 내가 아는 약조: 내 것은 그대로, 남의 것은 그 나라나 상대 나라에 넣은 첩보 가운데 새것을 따른다
const allySig=n=>Object.entries((G.nations[n]||{}).treaties||{}).filter(([,t])=>t).map(([x,t])=>x+t.type+(t.lord||'')).join();
function allyKey(){const T=[...new Set(G.regions.filter(r=>r.owner!==G.player&&traitorGov(r,G.player)).map(r=>r.owner))];
  return [G.turn,G.player,allySig(G.player),T.map(n=>n+':'+allySig(n)).join(),Object.entries(G.intelN||{}).map(([n,s])=>n+(s?s.turn:'')).join(),NATION_IDS.filter(n=>G.nations[n]&&G.nations[n].alive).length].join('|');}
let ALLY_W={k:null,P:null,seen:null};
function allyKnow(){const k=allyKey();if(ALLY_W.k===k)return ALLY_W;const P=new Map(),seen=new Set([G.player]),L=[...new Set(NATION_IDS)].filter(n=>n!=='중립'&&G.nations[n]&&G.nations[n].alive);
  const put=(a,b,type,lord,turn)=>{const q=[a,b].sort().join('|'),old=P.get(q);if(!old||turn>=old.turn)P.set(q,{a,b,type:type||null,lord:lord||null,turn});};
  for(const n of L){if(n===G.player)continue;const i=nationIntelOf(n);if(!i)continue;seen.add(n);for(const x of L)if(x!==n){const t=(i.treaties||{})[x],now=(G.nations[n].treaties||{})[x];put(n,x,t,t===VASSAL?(i.lords||{})[x]||(now&&now.lord):null,i.turn);}}
  for(const x of L)if(x!==G.player){const t=(G.nations[G.player].treaties||{})[x];put(G.player,x,t&&t.type,t&&t.lord,G.turn+1);}
  return ALLY_W={k,P,seen};}
const allyTie=(a,b)=>allyKnow().P.get([a,b].sort().join('|'))||null;
function allyGroups(){const L=NATION_IDS.filter((n,i,a)=>a.indexOf(n)===i&&n!=='중립'&&G.nations[n]&&G.nations[n].alive&&!G.nations[n].simOnly&&(regionsOf(n).length||n===G.player)),size=n=>regionsOf(n).length,done=new Set(),out=[];
  const allies=n=>L.filter(x=>x!==n&&(allyTie(n,x)||{}).type==='동맹'),lordX=n=>L.find(x=>{const t=x!==n&&allyTie(n,x);return t&&t.type===VASSAL&&t.lord===x;})||null,vas=n=>L.filter(x=>{const t=x!==n&&allyTie(n,x);return t&&t.type===VASSAL&&t.lord===n;}),seen=allyKnow().seen;
  for(const n of L.slice().sort((a,b)=>(b===G.player)-(a===G.player)||size(b)-size(a))){if(done.has(n))continue;const g=[n];done.add(n);
    const add=(x,how)=>{if(x&&!done.has(x)){done.add(x);g.push(x);g.how=g.how||{};g.how[x]=how;return true;}return false;};
    add(lordX(n),'종주국');for(const x of allies(n))add(x,'동맹');for(let i=0;i<g.length;i++)for(const v of vas(g[i]))add(v,(i?g[i]+' ':'')+'속국');
    out.push({lead:n,m:g,how:g.how||{}});}
  let c=0;for(const g of out){g.us=g.lead===G.player;
    // 다른 묶음에도 동맹이 있으면 적어 준다
    g.also={};for(const n of g.m){const o=allies(n).filter(x=>!g.m.includes(x));if(o.length)g.also[n]=o;}
    g.tie=g.m.length>1||!!g.also[g.lead];g.unk=!g.us&&!g.tie&&!seen.has(g.lead);g.col=g.us?ALLY_US:g.tie?ALLY_PAL[c++%ALLY_PAL.length]:g.unk?ALLY_UNK:ALLY_NONE;}
  return out;}
let ALLY_C={k:null,g:[]};
function allyNow(){const k=allyKey()+G.player+G.regions.map(r=>r.owner).join();if(ALLY_C.k!==k)ALLY_C={k,g:allyGroups()};return ALLY_C.g;}
function allyCol(n){if(n==='중립')return ALLY_EMPTY;const g=allyNow().find(g=>g.m.includes(n));if(!g)return ALLY_NONE;if(g.m[0]===n||g.m.length<2)return g.col;/* 묶음 안의 다른 나라는 조금 밝게 */const p=colRGB(g.col).map(v=>Math.round(v+(255-v)*.2));return '#'+p.map(v=>v.toString(16).padStart(2,'0')).join('');}
function allyLegend(sw){const L=allyNow(),two=L.filter(g=>g.m.length>1),half=L.filter(g=>g.m.length<2&&g.tie&&!g.us),one=L.filter(g=>g.m.length<2&&(!g.tie||g.us)&&!g.unk),unk=L.filter(g=>g.unk),nm=(g,n)=>`${lgNat(n)}${g.how[n]?` <span class="muted">${esc(g.how[n])}</span>`:''}${g.also[n]?` <span class="muted">(+${esc(g.also[n].join('·'))})</span>`:''}`;
  let h='<h5>동맹별 — 한편끼리 같은 색</h5>';
  for(const g of two)h+=`<div class="lg-rk" style="color:${g.us?'#ffe9a8':allyCol(g.m[1])}">${g.us?'우리 편':esc(g.lead)+' 편'}</div>`+g.m.map(n=>sw(allyCol(n),nm(g,n),n===G.player?'me':'')).join('');
  if(half.length)h+=`<div class="lg-rk">다른 편의 한 나라와만 동맹</div>`+half.map(g=>sw(g.col,`${lgNat(g.lead)} <span class="muted">↔ ${g.also[g.lead].map(lgNat).join('·')}</span>`)).join('');
  if(!two.length&&!half.length)h+=`<div class="lg muted">${unk.length?'아는 동맹이 없습니다.':'지금은 어느 나라도 동맹을 맺지 않았습니다.'}</div>`;
  if(one.length){const us=one.find(g=>g.us);if(us)h+=sw(ALLY_US,`${lgNat(us.lead)} <span class="muted">우리 · 동맹 없음</span>`,'me');const o=one.filter(g=>!g.us);if(o.length)h+=sw(ALLY_NONE,`<span>동맹 없음 <span class="muted">${o.map(g=>lgNat(g.lead)).join(' · ')}</span></span>`,'wrap');}
  if(unk.length)h+=sw(ALLY_UNK,`<span>동맹 모름 <span class="muted">${unk.map(g=>lgNat(g.lead)).join(' · ')}</span></span>`,'wrap')+'<div class="lg-n muted">첩보를 보내면 6달 동안 그 나라의 동맹이 보입니다</div>';
  if(G.regions.some(r=>r.owner==='중립'))h+=sw(ALLY_EMPTY,'빈 땅');
  return h+(two.length?'<div class="lg"><span style="color:#8fe6a4">━</span> 동맹 · <span style="color:#d3b4ff">━</span> 종주국과 속국</div>':'');}
// 도읍끼리 이은 약조의 선 (mapview.js mapRender가 길을 그린 뒤 부른다)
function allyLines(ctx,K,lod){if(MV.mode!=='ally')return;const at=n=>{const r=capOf(n)||regionsOf(n)[0];return r&&MAP_DEF.regions[r.id-1];},w=Math.max(4*K,3/lod);
  for(const t of allyKnow().P.values()){if(t.type!=='동맹'&&t.type!==VASSAL)continue;const a=at(t.a),b=at(t.b);if(!a||!b)continue;
    const mx=(a.x+b.x)/2-(b.y-a.y)*.12,my=(a.y+b.y)/2+(b.x-a.x)*.12;for(const [c,q] of [['rgba(20,24,18,.75)',w*1.9],[t.type===VASSAL?'#d3b4ff':'#8fe6a4',w]]){ctx.strokeStyle=c;ctx.lineWidth=q;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(mx,my,b.x,b.y);ctx.stroke();}}}
/* ---------- 고을 찾기 ---------- */
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const choOf=s=>[...String(s)].map(c=>{const v=c.charCodeAt(0)-44032;return v>=0&&v<11172?CHO[Math.floor(v/588)]:c;}).join('');
function townFind(q){q=q.replace(/\s+/g,'').toLowerCase();const my=myRegionId(),nz=s=>String(s||'').replace(/\s+/g,'').toLowerCase();
  if(!q){const cap=(capOf(G.player)||{}).id;return G.regions.filter(r=>r.owner===G.player).sort((a,b)=>(b.id===my)-(a.id===my)||(b.id===cap)-(a.id===cap)||a.displayName.localeCompare(b.displayName,'ko'));}
  const cho=/^[ㄱ-ㅎ]+$/.test(q),score=r=>{const d=nz(r.displayName),o=nz(r.originalName),m=nz(r.modernName),n=nz(r.owner);if(cho){const c=choOf(d);return c.startsWith(q)?0:c.includes(q)?2:choOf(n).startsWith(q)?6:9;}
    return d===q?-1:d.startsWith(q)?0:d.includes(q)?1:o.includes(q)?3:m.includes(q)?4:n.includes(q)?5:9;};
  return G.regions.map(r=>({r,s:score(r)})).filter(x=>x.s<9).sort((a,b)=>a.s-b.s||(b.r.owner===G.player)-(a.r.owner===G.player)||a.r.displayName.localeCompare(b.r.displayName,'ko')).map(x=>x.r);}
// 그 고을을 화면 가운데로 옮기고 고른 뒤 고리로 알려 준다. 지도에서 고르는 중이면 자리만 보여 준다
function townFocus(id){const r=R(id);if(!r)return;if(UI.screen!=='strategy')enterStrategy();if(!UI.mapPick)MV.sel=id;mapFocus(id);if(MV.cam.z<2.8)MV.cam.z=3;MV.ping={id,t:performance.now()};if(!UI.mapPick)renderSide();}
function findDraw(){const inp=$('mf-in'),box=$('mf-list');if(!inp||!box||!G)return;const q=inp.value.trim(),L=townFind(q),my=myRegionId();UI.mfL=L.map(r=>r.id);UI.mfI=clampN(UI.mfI||0,0,Math.max(0,L.length-1));
  box.innerHTML=(q?'':'<div class="mf-h">우리 고을 — 이름을 적으면 모든 고을에서 찾습니다</div>')+(L.length?L.map((r,i)=>{const cap=G.nations[r.owner]&&G.nations[r.owner].capital===r.id;return `<button class="mf-r${i===UI.mfI?' on':''}" data-mf="${r.id}"><i style="background:${natCol(r.owner)}"></i><b>${cap?'★':''}${esc(r.displayName)}</b><span>${r.owner==='중립'?'빈 땅':esc(r.owner)}${r.id===my?' · 내 위치':''}${q&&r.modernName&&!r.displayName.includes(q)&&r.modernName.includes(q)?' · 지금의 '+esc(r.modernName):q&&r.originalName!==r.displayName&&r.originalName.includes(q)?' · 옛 이름 '+esc(r.originalName):''}</span></button>`;}).join(''):'<div class="mf-h">그런 이름의 고을이 없습니다</div>');
  box.hidden=false;const on=box.querySelector('.on');if(on)on.scrollIntoView({block:'nearest'});}
function findPick(id){const inp=$('mf-in');inp.value='';UI.mfI=0;$('mf-list').hidden=true;inp.blur();townFocus(id);sfx('click');}
{const inp=$('mf-in'),box=$('mf-list');if(inp&&box){
  inp.addEventListener('focus',()=>{UI.mfI=0;findDraw();});inp.addEventListener('input',()=>{UI.mfI=0;findDraw();});inp.addEventListener('blur',()=>{box.hidden=true;});
  inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.isComposing&&e.key!=='Escape')return;if(e.key==='Enter'){const id=(UI.mfL||[])[UI.mfI||0];if(id)findPick(id);else toast('그런 이름의 고을이 없습니다');e.preventDefault();}
    else if(e.key==='Escape'){inp.value='';inp.blur();}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){const n=(UI.mfL||[]).length;if(n){UI.mfI=((UI.mfI||0)+(e.key==='ArrowDown'?1:n-1))%n;findDraw();}e.preventDefault();}});
  box.addEventListener('pointerdown',e=>{e.preventDefault();/* 누르는 동안 목록이 닫히지 않게 */});box.addEventListener('click',e=>{const b=e.target.closest('[data-mf]');if(b)findPick(+b.dataset.mf);});
  document.addEventListener('keydown',e=>{if(e.key!=='/'||!G||UI.screen!=='strategy'||!$('modal').hidden||e.target.closest&&e.target.closest('input,select,textarea'))return;e.preventDefault();inp.focus();});}}
// 찾은 고을에 퍼지는 고리
{const _mr3=mapRender;mapRender=function(dt){_mr3(dt);try{const p=MV.ping;if(!p||!MV.V)return;const t=(performance.now()-p.t)/1000;if(t>3){MV.ping=null;return;}const ctx=MV.ctx,V=MV.V,q=(V.dpr||1)/V.s,P=MAP_DEF.regions[p.id-1];if(!P)return;ctx.save();ctx.setTransform(V.s,0,0,V.s,-V.x0*V.s,-V.y0*V.s);
  for(let i=0;i<2;i++){const u=(t*1.1+i*.5)%1;ctx.globalAlpha=(1-u)*Math.min(1,3-t);ctx.strokeStyle='#ffffff';ctx.lineWidth=7*q;ctx.beginPath();ctx.arc(P.x,P.y-8*q,(24+u*62)*q,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#ff4d2e';ctx.lineWidth=4*q;ctx.stroke();}ctx.restore();}catch(e){}};}
/* ---------- 초상화 왼쪽 위에 나라 이름 ---------- */
function natFace(pic,n){if(!n||!pic)return pic||'';const s=n==='중립'?'재야':n;return `<span class="nf">${pic}<i style="background:${s==='재야'?'#6b675a':natCol(n)}" title="${esc(s)}">${esc(s.length>5?s.slice(0,4)+'…':s)}</i></span>`;}
const natOf=o=>o.status==='ronin'?'재야':o.nation;
/* ---------- 나라 찾기: 왼쪽 창에서 나라 이름을 누르면 그 땅 전체가 보이게 옮기고 잠시 반짝인다 ---------- */
function nationFocus(n){let P=regionsOf(n).map(r=>MAP_DEF.regions[r.id-1]);if(!P.length){const k=n!=='중립'&&kingOf(n),r=k&&k.location&&R(k.location);if(r&&(n===G.player||r.owner===G.player||troopInfo(r)!=='?'))P=[MAP_DEF.regions[r.id-1]];}
  if(!P.length){toast(`${n}: 땅이 없어 어디 있는지 모릅니다`);return;}const x0=Math.min(...P.map(d=>d.x)),x1=Math.max(...P.map(d=>d.x)),y0=Math.min(...P.map(d=>d.y)),y1=Math.max(...P.map(d=>d.y)),V=MV.V||mapView(),base=V.s/MV.cam.z;
  // 왼쪽 창에 가리지 않게 그만큼 비켜서 가운데에 놓는다
  const cv=MV.cv,el=$('map-legend'),lw=el&&!el.classList.contains('fold')?Math.min(cv.width*.4,(el.offsetWidth+10)*V.dpr):0,w=Math.max(160,x1-x0+190),h=Math.max(160,y1-y0+190);
  MV.cam.z=clampN(Math.min((cv.width-lw)/w,cv.height/h)/base,MV.zMin,3);const s=base*MV.cam.z;MV.cam.x=(x0+x1)/2-lw/2/s;MV.cam.y=(y0+y1)/2;MV.natPing={n,ids:P.map(d=>d.id),t:performance.now()};sfx('click');}
{const _mr4=mapRender;mapRender=function(dt){_mr4(dt);try{const p=MV.natPing;if(!p||!MV.V)return;const t=(performance.now()-p.t)/1000;if(t>3.6){MV.natPing=null;return;}const ctx=MV.ctx,V=MV.V,q=(V.dpr||1)/V.s;ctx.save();ctx.setTransform(V.s,0,0,V.s,-V.x0*V.s,-V.y0*V.s);const a=(.55+.45*Math.sin(t*7))*Math.min(1,3.6-t);
  let X=0,Y=0;for(const id of p.ids){const d=MAP_DEF.regions[id-1];X+=d.x;Y+=d.y;ctx.globalAlpha=a;ctx.strokeStyle='#fff';ctx.lineWidth=6*q;ctx.beginPath();ctx.arc(d.x,d.y-6*q,24*q,0,Math.PI*2);ctx.stroke();ctx.strokeStyle=natCol(p.n);ctx.lineWidth=3.5*q;ctx.stroke();}
  X/=p.ids.length;Y/=p.ids.length;ctx.globalAlpha=Math.min(1,3.6-t);ctx.font=`bold ${26*q}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=6*q;ctx.strokeStyle='rgba(20,16,8,.9)';ctx.strokeText(p.n,X,Y-46*q);ctx.fillStyle='#fff3c4';ctx.fillText(p.n,X,Y-46*q);ctx.restore();}catch(e){}};}
