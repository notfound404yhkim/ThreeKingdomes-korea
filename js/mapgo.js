/* ============================================================================
   전략 지도에서 오가기
   - 두 번 누른 고을이 내가 있는 곳이 아니면 그리로 갈지 묻는다. 시설은 그 고을에 들어간 뒤에 보인다
     (태수가 다스리는 관할 고을만 가지 않고도 돌볼 수 있다)
   - 가장 멀리서 보면 고을 이름 대신 나라 이름을 땅 크기에 맞춰 크게 적는다
   - 길 위의 군대·수송대·일행을 두 번 누르면(손가락은 가까이만 눌러도) 정보를 본다
   - 왕의 명령 띠는 두 번 누르면 접히고, 접힌 표시를 누르면 다시 펴진다
   ============================================================================ */
/* ---------- 고을로 가기 ---------- */
const mgHere=id=>{const me=meOf();return !!(me&&me.location===id&&me.status==='active'&&!me.travel&&!me.marching&&!infilOf());};
async function goAsk(id){const me=meOf(),r=R(id),inf=infilOf();if(!me||!r)return;
  if(me.status!=='active')return toast('지금은 움직일 수 없습니다');if(me.marching||me.travel)return toast(me.marching?'출정 중이라 다른 고을에 들어갈 수 없습니다':'길을 가는 중입니다. 닿은 뒤에 들어갈 수 있습니다');
  const at=me.location===id,p=at?[id]:ownPath(G.player,me.location,id),m=p?travelMonths(p.length-1):0,care=!at&&!inf&&canManage(id),nm=esc(wRo(r.displayName));
  if(!p&&!care)return toast('우리 땅으로 이어진 길이 없습니다');if(me.injured>0&&!at&&!care)return toast('다친 몸으로는 먼 길을 갈 수 없습니다');
  const v=await ask(`🚶 ${nm} 가기`,`<p>${at?`성안에서 빠져나와 <b>${esc(r.displayName)}</b>으로 돌아가시겠습니까?`:`<b>${esc(r.displayName)}</b>${nm.slice(esc(r.displayName).length)} 가시겠습니까?`}</p><p class="small muted">${inf?`지금 ${esc(R(inf.r).displayName)} 성안에 잠입해 있습니다. 가려면 성안에서 빠져나옵니다.`:`지금 있는 곳 ${esc(R(me.location).displayName)}`}${at||!p?'':` · ${m?`가는 데 ${m}달 걸립니다. 그동안 다른 일을 할 수 없습니다.`:'이웃 고을이라 바로 도착합니다.'}`}${care?'<br>내 관할 고을이라 가지 않고도 돌볼 수 있습니다.':''}</p>`,
    [{label:'그만두기',value:0},...(care?[{label:'가지 않고 관할 돌보기',value:2}]:[]),...(p&&!(me.injured>0&&!at)?[{label:at?'🚪 빠져나와 돌아간다':'🚶 간다',value:1,cls:'primary'}]:[])]);
  if(!v)return;if(v===2){UI._care=id;return UI.openRegion(id);}
  if(inf){const r=infilLeave();logMsg(r.msg);}if(!at)goThere(id);else refreshAll();if(mgHere(id))await UI.openRegion(id);}
{const _or=UI.openRegion;UI.openRegion=async function(id){const r=R(id),me=meOf(),care=UI._care===id;UI._care=null;
  if(r&&me&&!isWander()&&r.owner===G.player&&!G.over&&!care&&!mgHere(id)){if(!(typeof envAt==='function'&&envAt(id)))return goAsk(id);}
  return _or.apply(this,arguments);};}
// 들어와 있던 고을을 떠나면 시설 화면도 닫는다
{const _gt=goThere;goThere=function(id){if(infilOf()){const x=infilLeave();logMsg(x.msg);}const was=UI.screen==='region'&&!UI.visit?UI.region:null,r=_gt.apply(this,arguments),me=meOf();
  if(was!=null&&me&&me.location!==was||was!=null&&me&&me.travel){if(mgHere(me.location)&&R(me.location).owner===G.player)UI.openRegion(me.location);else{MV.sel=id;enterStrategy();}}return r;};}
// 지도를 두 번 눌렀을 때
function mapDbl(e){if(UI.mapPick||!G||G.over)return;const p=mapPoint(e),w=mapWho(p,e);if(w)return walkInfo(w);const id=regionAt(p);if(!id)return;const r=R(id),me=meOf(),inf=infilOf();
  if(typeof envAt==='function'&&envAt(id))return UI.openRegion(id);
  if(r.owner===G.player||isWander()&&me&&me.location===id)return UI.openRegion(id);if(isWander()||inf&&inf.r===id)return;
  if(infilTargets().includes(id))return infilMenu(id);toast(`${r.displayName}은 ${r.owner==='중립'?'주인 없는':r.owner} 땅입니다. 이웃한 우리 고을에 가 있으면 잠입할 수 있습니다`,3000);}

/* ---------- 길 위의 군대와 사람 ---------- */
function mapWho(p,e){if(typeof seatNear==='function'&&seatNear(p))return null;const w=walkOn(p);if(w)return w.w;const lod=mapLod(),pad=(typeof tchOn==='function'&&tchOn()?30:12)/lod;let best=null,bd=pad*pad;
  for(const h of MV.walk||[]){const dx=Math.max(h.x-p.x,0,p.x-h.x-h.W),dy=Math.max(h.y-p.y,0,p.y-h.y-h.H),d=dx*dx+dy*dy;if(d<bd){bd=d;best=h.w;}}if(best)return best;
  const m=marchAt(p);if(m)return {m};
  for(const c of G.convoys||[]){if(c.nation!==G.player||!c.path)continue;for(let i=1;i<c.path.length;i++){const a=MAP_DEF.regions[c.path[i-1]-1],b=MAP_DEF.regions[c.path[i]-1],dx=b.x-a.x,dy=b.y-a.y,t=clampN(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1),d=(p.x-a.x-dx*t)**2+(p.y-a.y-dy*t)**2;if(d<bd*.6){bd=d;best={cv:c};}}}return best;}
function walkInfo(w){if(w.m)return marchInfo(w.m);if(!w.cv)return;const c=w.cv,t=c.cargo||{},L=(c.officers||[]).map(i=>OFF(i)).filter(Boolean),men=troopsSum(t.troops||{}),row=(a,b)=>`<tr><td>${a}</td><td>${b}</td></tr>`,load=[t.food>0?`식량 ${fmt(t.food)}`:'',t.gold>0?`금전 ${fmt(t.gold)}`:''].filter(Boolean).join(' · '),to=R(c.back?c.from:c.to),mine=L.some(o=>o.id===G.me);
  modal(`<h2>${men||load?'🚚 수송대':'🚶 길을 가는 사람'}</h2><table class="mi-t">${row('나라',esc(nationName(c.nation)))}${row('가는 길',`${esc(R(c.back?c.to:c.from).displayName)} → <b>${esc(to.displayName)}</b>${c.back?' (돌아오는 중)':''}`)}${row('도착',esc(etaT(c.eta)))}${men?row('병사',`<b>${fmt(men)}명</b> <small class="muted">${Object.entries(t.troops).filter(([,n])=>n>0).map(([k,n])=>`${UT[k]?UT[k].name:k} ${fmt(n)}`).join(' · ')}</small>`):''}${load?row('짐',load):''}</table>
    ${L.length?`<div class="olist">${L.map(o=>`<div class="orow clickable" data-wo="${o.id}">${portraitHTML(o,42)}<div><b>${esc(o.name)}</b>${o.id===G.me?' <span class="tag gold">나</span>':''}<div class="small muted">${esc(o.role)} · 통${o.stats.lead} 무${o.stats.war} 지${o.stats.int} 정${o.stats.pol} 매${o.stats.cha}</div></div></div>`).join('')}</div>`:'<p class="small muted">이끄는 인물 없이 병사들이 나르고 있습니다.</p>'}
    <div class="modal-btns">${mine&&myTripOn()?'<button id="wi-x">되돌아가기</button>':''}<button class="primary" onclick="closeModal()">닫기</button></div>`,box=>{box.querySelectorAll('[data-wo]').forEach(d=>d.onclick=()=>officerDetail(+d.dataset.wo));const x=box.querySelector('#wi-x');if(x)x.onclick=()=>{closeModal();myTripCancel();};});}

/* ---------- 나라 이름 ---------- */
let MN_KEY='',MN_L=[],MN_AREA=null;
function natLabels(){const key=G.regions.map(r=>r.owner).join();if(key===MN_KEY)return MN_L;MN_KEY=key;if(!MN_AREA){MN_AREA=new Float64Array(256);for(const v of MV.ids)MN_AREA[v]++;}
  const seen=new Set(),by={};for(const r of G.regions){if(seen.has(r.id)||r.owner==='중립')continue;const n=r.owner,q=[r.id],C=[];seen.add(r.id);while(q.length){const id=q.pop();C.push(id);for(const x of neighborsOf(id))if(!seen.has(x)&&R(x).owner===n){seen.add(x);q.push(x);}}
    let a=0,x=0,y=0,x0=1e9,x1=0,y0=1e9,y1=0;for(const id of C){const w=MN_AREA[id]||1,b=MV.box[id],d=MAP_DEF.regions[id-1],cx=b?(b.x0+b.x1)/2:d.x,cy=b?(b.y0+b.y1)/2:d.y;a+=w;x+=cx*w;y+=cy*w;if(b){x0=Math.min(x0,b.x0);x1=Math.max(x1,b.x1);y0=Math.min(y0,b.y0);y1=Math.max(y1,b.y1);}}
    x/=a;y/=a;const at=regionAtPx(x,y);if(!at||R(at).owner!==n){const d=C.map(id=>MAP_DEF.regions[id-1]).sort((p,q)=>(p.x-x)**2+(p.y-y)**2-(q.x-x)**2-(q.y-y)**2)[0];x=d.x;y=d.y;}
    (by[n]=by[n]||[]).push({n,a,x,y,w:x1>x0?x1-x0:80,h:y1>y0?y1-y0:80,c:C.length});}
  const L=[];for(const n in by)by[n].sort((p,q)=>q.a-p.a).forEach((c,i)=>{if(!i||c.a>by[n][0].a*.35)L.push({...c,sub:i>0});});return MN_L=L.sort((p,q)=>p.sub-q.sub||(q.n===G.player)-(p.n===G.player)||q.a-p.a);}
{const _mr=mapRender;mapRender=function(){_mr.apply(this,arguments);if(!MV.nat||!G||!MV.V)return;const V=MV.V,ctx=MV.ctx,lod=V.s/V.dpr,P=[];ctx.save();ctx.setTransform(V.s,0,0,V.s,-V.x0*V.s,-V.y0*V.s);ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  for(const c of natLabels()){const t=nationName(c.n),k=t.length*1.08;let q=clampN(Math.min(c.w*lod*.9/k,c.h*lod*.55,Math.sqrt(c.a)*lod*.55),c.sub?11:13,innerWidth<=640?26:42),ok=null;
    for(const f of [1,.8,.65]){const z=Math.max(11,q*f)/lod,w=z*k,h=z*1.15;for(const dy of [0,-.9,.9,-1.7,1.7]){const b=[c.x-w/2,c.y+dy*z-h/2,w,h];if(!P.some(o=>b[0]<o[0]+o[2]&&o[0]<b[0]+b[2]&&b[1]<o[1]+o[3]&&o[1]<b[1]+b[3])){ok={z,y:c.y+dy*z,b};break;}}if(ok)break;}
    if(!ok)continue;P.push(ok.b);const mine=c.n===G.player;ctx.font=`900 ${ok.z}px "Malgun Gothic",sans-serif`;ctx.lineWidth=ok.z*.24;ctx.strokeStyle='rgba(22,14,6,.86)';ctx.strokeText(t,c.x,ok.y);ctx.fillStyle=mine?'#ffe27a':'#fff8e6';ctx.fillText(t,c.x,ok.y);}
  ctx.restore();};}

/* ---------- 명령 띠 접기 ---------- */
const BAR_F={};let BAR_T=0,BAR_ID='',BAR_P=0;
const barKey={'order-bar':()=>G.order&&`${G.order.rid}.${G.order.kind}.${G.order.s}`,'haul-bar':()=>G.haul&&`${G.haul.rid}.${G.haul.s}`};
function barFold(){for(const id in barKey){const b=$(id);if(!b)continue;const f=!!BAR_F[id]&&BAR_F[id]===barKey[id]();if(f)b.innerHTML=id==='order-bar'?'<b>📜 명령</b> <small>▾</small>':'<b>🚚 임무</b> <small>▾</small>';b.classList.toggle('bar-fold',f);b.title=f?'눌러서 다시 펴기':'누르면 자세히, 두 번 누르면 접기';}}
{const _ob=orderBar;orderBar=function(){const r=_ob.apply(this,arguments);if(G)barFold();return r;};}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#order-bar,#haul-bar');if(!b)return;e.stopPropagation();e.preventDefault();const id=b.id,now=performance.now();
  if(b.classList.contains('bar-fold')){BAR_F[id]=null;BAR_ID='';orderBar();return;}
  if(BAR_ID===id&&now-BAR_P<340){clearTimeout(BAR_T);BAR_ID='';BAR_F[id]=barKey[id]();orderBar();return;}
  BAR_ID=id;BAR_P=now;clearTimeout(BAR_T);BAR_T=setTimeout(()=>{if(BAR_ID!==id)return;BAR_ID='';id==='order-bar'?orderDialog():haulDialog();},340);},true);
