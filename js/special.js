/* ============================================================================
   고을 특색과 행렬
   - 특색: 고을마다 곡창·말·쇠·금광·나루·산·장터·요새·장인 가운데 한두 가지. 지도의 성 옆에 작은 표시로 보이고, 효과가 있다
   - 행렬: 출정·수송·여행하는 화살표 위로 사람이 걸어가고, 언제 닿는지 적힌다
   ============================================================================ */
const SPECS={farm:{t:'곡창',ic:'🌾',c:'#8a6a12',d:'가을 수확 +15%'},horse:{t:'말',ic:'🐎',c:'#6b4423',d:'기병을 모으면 든 금전의 20%가 고을 창고로 돌아옴'},iron:{t:'쇠',ic:'⚒️',c:'#4b5563',d:'병기 연구 ×1.5 · 대장간에서 만드는 무기의 솜씨 +8 · 세금 +5%'},gold:{t:'금광',ic:'✨',c:'#a97a08',d:'달마다 금전 +30 (사금과 금돌)'},port:{t:'나루',ic:'⚓',c:'#1d5f86',d:'세금 +8% · 달마다 물고기로 식량이 더 들어옴'},mount:{t:'산',ic:'⛰️',c:'#3f6b3a',d:'방어도 +6 · 산짐승과 약초가 흔함'},market:{t:'장터',ic:'🧺',c:'#8c4a2a',d:'세금 +10%'},fort:{t:'요새',ic:'🛡️',c:'#5a4a86',d:'방어도 +4 · 고을 훈련을 하면 효과 +20%'},craft:{t:'장인',ic:'🧵',c:'#7a2f55',d:'세금 +5% · 비단이 많이 남'}};
// 그림: 게임의 그림 가운데 뜻이 맞는 것을 골라 쓴다 (글자 그림은 화면 풍과 맞지 않는다)
const SPEC_PIC={farm:'23_시설_군사/06_곡물창고',horse:'10_가축/77_말',iron:'23_시설_군사/07_대장간',gold:'20_UI아이콘/03_시장/01_금전',port:'05_선박/20_수송선',mount:'12_지형소품/150_바위_큰화강암',market:'20_UI아이콘/03_시장/05_시전',fort:'13_내정/04_공용지도/09_거점아이콘/03_전략요새',craft:'23_시설_군사/17_비단'};
const specPic=k=>ASSET+SPEC_PIC[k]+'.webp',specIc=k=>`<img class="sp-i" src="${encodeURI(specPic(k))}" alt="">`,SPEC_SM={};
// 지도에 작게 그릴 그림: 여백을 잘라 내고 미리 줄여 둔다 (큰 그림을 바로 줄이면 지저분해진다)
function specSm(k){if(SPEC_SM[k])return SPEC_SM[k];const im=img(specPic(k));if(!im)return null;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,64,64);return SPEC_SM[k]=c;}
const SPEC_GOLD=[12,19,33,67],SPEC_CACHE={};
function specOf(r){if(!r)return [];const k=r.id+'|'+r.economy;if(SPEC_CACHE[k])return SPEC_CACHE[k];const a=[],e={'농업':'farm','목축':'horse','철생산':'iron','수산':'port','수렵':'mount','상업':'market','교역':'market','군수':'fort','수공업':'craft'}[r.economy];if(SPEC_GOLD.includes(r.id))a.push('gold');if(e)a.push(e);if(r.nodeType==='항구나루')a.push('port');if(r.terrain==='산악마을')a.push('mount');return SPEC_CACHE[k]=[...new Set(a)].slice(0,2);}
const specHas=(r,k)=>specOf(r).includes(k);
{const _ri=regionIncome;regionIncome=function(r){const v=_ri.apply(this,arguments);let k=1;if(specHas(r,'port'))k+=.08;if(specHas(r,'market'))k+=.1;if(specHas(r,'iron'))k+=.05;if(specHas(r,'craft'))k+=.05;return v*k+(specHas(r,'gold')?30*(1-(r.damage||0)*.5):0);};
  const _rh=regionHarvest;regionHarvest=function(r){return _rh.apply(this,arguments)*(specHas(r,'farm')?1.15:1);};
  const _df=defenseOf;defenseOf=function(r){return Math.min(100,_df.apply(this,arguments)+(specHas(r,'mount')?6:0)+(specHas(r,'fort')?4:0));};
  const _rc=_recruit;_recruit=function(n,rid,offId,type,amount){const res=_rc.apply(this,arguments),r=R(rid);if(res&&res.ok&&UT[type]&&['cav','hacav'].includes(UT[type].cls)&&specHas(r,'horse')){const b=Math.round(UT[type].cost*Math.floor(amount/10)*10/100*.2);if(b>0){r.gold=(r.gold||0)+b;res.msg+=` · 말이 흔해 금전 ${fmt(b)}을 아꼈다`;}}return res;};}
const specHTML=r=>{const L=specOf(r);return L.length?`<span class="sp-tags">${L.map(k=>`<span class="sp-tag" style="--c:${SPECS[k].c}" title="${SPECS[k].d}">${specIc(k)}${SPECS[k].t}</span>`).join('')}</span>`:'';};
const specTip=r=>specOf(r).map(k=>`${specIc(k)}<b>${SPECS[k].t}</b> ${SPECS[k].d}`).join('<br>');
let spShow=true;try{spShow=localStorage.getItem('samguk_spec')!=='0';}catch(e){}
function specToggle(on){spShow=!!on;try{localStorage.setItem('samguk_spec',on?'1':'0');}catch(e){}MV.dirty=true;}
const specLegend=()=>`<details class="lg-key"${UI.lgSp?' open':''} ontoggle="UI.lgSp=this.open"><summary>고을 특색</summary><label class="lg"><input type="checkbox" ${spShow?'checked':''} onchange="specToggle(this.checked)"> 지도에 표시</label>${Object.keys(SPECS).map(k=>`<div class="lg" title="${SPECS[k].d}">${specIc(k)}${SPECS[k].t}</div>`).join('')}</details>`;

/* ---------- 지도에 그리기 ---------- */
// 길을 따라 비율 f(0~1)에 있는 자리와 방향
function walkAt(P,f){let L=0;const D=[];for(let i=1;i<P.length;i++){const d=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);D.push(d);L+=d;}let s=clampN(f,0,1)*L;for(let i=0;i<D.length;i++){if(s<=D[i]||i===D.length-1){const k=D[i]?clampN(s/D[i],0,1):0;return {x:P[i].x+(P[i+1].x-P[i].x)*k,y:P[i].y+(P[i+1].y-P[i].y)*k,left:P[i+1].x<P[i].x};}s-=D[i];}return {x:P[0].x,y:P[0].y};}
const walkTop=t=>{let k=null,m=0;for(const x in t||{})if(t[x]>m){m=t[x];k=x;}return k;};
const walkSheet=(n,t,o)=>{const k=walkTop(t),id=k?unitSprites(n,k)[0]:o&&o.sprite;return id&&SPRITE[id]?sheetPath(id):CITY_FILES&&CITY_FILES.civ103?ASSET+CITY_FILES.civ103:null;};
const etaT=n=>n>1?`${n}달 뒤 도착`:'이달 말 도착';
function walkers(){const L=[],me=G.player;for(const m of G.marches||[]){const own=m.nation===me,to=R(m.to);if(!to)continue;let near=own||to.owner===me;if(!near){const s=typeof seenMarch==='function'?seenMarch(m):null;if(s!=='near')continue;}
    const off=OFF((m.officers||[])[0]);L.push({m,p:[...(m.via||[m.from]),m.to],s:walkSheet(m.nation,m.troops,off),lb:own?(mHold(m)?'가까이에 머무는 중':etaT((m.delay||0)+1)):null,c:(NATIONS[m.nation]||{}).color,a:0,b:1});}
  for(const c of G.convoys||[]){if(c.nation!==me||!c.path||c.path.length<2)continue;const t=c.cargo||{},n0=Math.max(1,c.eta0||c.eta||1),g=clampN((n0-c.eta)/n0,0,1),off=OFF((c.officers||[])[0]),men=troopsSum(t.troops||{});L.push({cv:c,p:c.path,s:walkSheet(me,men?t.troops:null,!men&&!(t.food>0)&&off),lb:`${c.back?'돌아오는 중 · ':off&&!men&&!(t.food>0)?off.name.replace(/\(.*\)$/,'')+' · ':''}${etaT(c.aid?c.eta:c.eta)}`,c:'#9fd6ff',a:g,b:Math.min(1,g+1/n0)});}
  const N=G.nations[me];if(N&&N.wTrip&&N.wTrip.path){const T=N.wTrip,p=T.path.slice(T.step||0);if(p.length>1){const k=kingOf(me);L.push({p,s:walkSheet(me,null,k),lb:etaT(Math.ceil((p.length-1)/2)),c:'#ffe9a8',a:0,b:Math.min(1,2/(p.length-1))});}}return L;}
function drawWalkers(ctx,K,lod){const T=MK*mapText(lod),seen={},sz=Math.max(60*K,50/lod),hit=[];MV.walk=hit;for(const w of walkers()){const P=w.p.map(id=>MAP_DEF.regions[id-1]).filter(Boolean);if(P.length<2)continue;const key=w.p.join('-'),i=seen[key]=(seen[key]||0)+1,len=P.reduce((s,p,j)=>j?s+Math.hypot(p.x-P[j-1].x,p.y-P[j-1].y):0,0)*(w.b-w.a),f=((MV.pulse*26*K/Math.max(1,len))+(i-1)*.27)%1,at=walkAt(P,w.a+(w.b-w.a)*(.06+.86*f)),fade=Math.min(1,f*8,(1-f)*8),im=w.s&&img(w.s);
    if(im){ctx.save();ctx.globalAlpha=fade;ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(at.x,at.y-2*K,sz*.24,sz*.09,0,0,7);ctx.fill();ctx.translate(at.x,at.y-2*K);if(at.left)ctx.scale(-1,1);ctx.drawImage(im,(Math.floor(MV.pulse*6+i)%4)*96,0,96,96,-sz/2,-sz*84/96,sz,sz);ctx.restore();if(fade>.25)hit.push({w,id:w.m?'m'+w.m.id:w.cv?'c'+(w.cv.id||G.convoys.indexOf(w.cv)):'w',x:at.x-sz*.27,y:at.y-sz*.8,W:sz*.54,H:sz*.82});}
    if(w.lb){const m=walkAt(P,w.a+(w.b-w.a)*.5),dy=(i-1)*17*T;ctx.font=`bold ${10.5*T}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';const tw=ctx.measureText(w.lb).width+10*K;ctx.fillStyle='rgba(18,26,32,.9)';roundRect(ctx,m.x-tw/2,m.y+9*K+dy,tw,15*T,4*K);ctx.fill();ctx.strokeStyle=w.c||'#fff';ctx.lineWidth=1.2*K;ctx.stroke();ctx.fillStyle='#fff';ctx.fillText(w.lb,m.x,m.y+9*K+dy+7.8*T);}}}
{const _mr=mapRender;mapRender=function(dt){_mr(dt);try{const V=MV.V;if(!V||!G)return;const ctx=MV.ctx,lod=V.s/V.dpr,K=MK*Math.max(1,11/(26*MK*lod));ctx.save();ctx.setTransform(V.s,0,0,V.s,-V.x0*V.s,-V.y0*V.s);
  if(spShow&&!MV.nat&&12*K*lod>=6){ctx.textAlign='center';ctx.textBaseline='middle';for(const d of MAP_DEF.regions){const L=specOf(R(d.id));L.forEach((k,i)=>{const q=Math.max(8*K,9.4/lod),x=d.x+12*K+q+i*q*2.05,y=d.y-3*K,im=specSm(k);ctx.fillStyle='rgba(20,14,6,.35)';ctx.beginPath();ctx.arc(x+.7*K,y+1.2*K,q,0,7);ctx.fill();ctx.fillStyle='#eadbb2';ctx.strokeStyle='#5b4122';ctx.lineWidth=1.5*K;ctx.beginPath();ctx.arc(x,y,q,0,7);ctx.fill();ctx.stroke();if(im){const s=q*1.72;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(im,x-s/2,y-s/2,s,s);}});}}
  drawWalkers(ctx,K,lod);ctx.restore();walkTick();}catch(e){}};}
// 병사 그림 위의 커서: 고을보다 먼저 본다. 커서를 가만히 두어도 그림이 지나가면 설명이 따라 바뀐다
function walkOn(p){const L=MV.walk||[];for(let i=L.length-1;i>=0;i--){const h=L[i];if(p.x>=h.x&&p.x<=h.x+h.W&&p.y>=h.y&&p.y<=h.y+h.H)return h;}return null;}
function walkTick(){const e=MV.ptr;if(!e||MV.drag||UI.mapPick||UI.screen!=='strategy')return;const h=walkOn(mapPoint(e)),id=h?h.id:null;if(id===(MV.walkId||null))return;MV.walkId=id;if(h){MV.cv.style.cursor='pointer';UI.walkHover(h.w,e);}else{MV.cv.style.cursor='';UI.mapHover(regionAt(mapPoint(e)),e);}}
