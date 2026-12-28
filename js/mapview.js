'use strict';
// ============================================================
//  전략 지도: 광역 지형 지도 + 고을ID 마스크로 칠한 소유 세력 + 연결로 + 거점 미니어처
// ============================================================
const MV={cv:null,ctx:null,ids:null,overlay:null,overlayKey:'',border:null,hl:new Map(),cam:{z:3,x:1700,y:1200},zMin:.6,zMax:8,sel:null,hover:null,mode:'faction',drag:null,dirty:true,pulse:0,targets:null};
const MAP_W=MAP_DEF.width||3072,MAP_H=MAP_DEF.height||2048;
// 거점·이름표·화살표 크기 (지도 좌표 기준, 옛 1536 지도의 값에 곱함). 넓은 지도에서 한반도를 볼 때(확대 2.5~3) 예전 크기쯤
const MK=1;
const mapText=lod=>Math.max(1.12,Math.min(1.65,14.5/(12*lod)));// 지도 글씨: 화면에서 14.5픽셀쯤 되도록 최대 1.65배까지 키운다
const mapLod=()=>MV.V?MV.V.s/MV.V.dpr:1;// 지도 1칸이 화면 몇 픽셀인지
function mapInit(cv){
  MV.cv=cv;MV.ctx=cv.getContext('2d');
  // 고을 ID를 펼쳐 둔다 (클릭한 자리의 고을 찾기, 색칠하기)
  const ids=new Uint8Array(MASK_W*MASK_H);
  MASK_RLE.forEach((row,y)=>{let x=0;for(const run of row.split(',')){const [v,n]=run.split(':').map(Number);ids.fill(v,y*MASK_W+x,y*MASK_W+x+n);x+=n;}});
  MV.ids=ids;
  // 고을 경계선
  const b=document.createElement('canvas');b.width=MASK_W;b.height=MASK_H;const g=b.getContext('2d');const im=g.createImageData(MASK_W,MASK_H);const d=im.data;
  for(let y=1;y<MASK_H-1;y++)for(let x=1;x<MASK_W-1;x++){const i=y*MASK_W+x,v=ids[i];if(!v)continue;
    if(ids[i+1]!==v||ids[i-1]!==v||ids[i+MASK_W]!==v||ids[i-MASK_W]!==v){const o=i*4;const coast=!ids[i+1]||!ids[i-1]||!ids[i+MASK_W]||!ids[i-MASK_W];d[o]=coast?40:28;d[o+1]=coast?30:24;d[o+2]=20;d[o+3]=coast?0:150;}}
  g.putImageData(im,0,0);MV.border=b;
  // 고을별 범위
  MV.box={};for(let y=0;y<MASK_H;y++)for(let x=0;x<MASK_W;x++){const v=ids[y*MASK_W+x];if(!v)continue;const bb=MV.box[v]||(MV.box[v]={x0:x,y0:y,x1:x,y1:y});if(x<bb.x0)bb.x0=x;if(x>bb.x1)bb.x1=x;if(y<bb.y0)bb.y0=y;if(y>bb.y1)bb.y1=y;}
  mapInput(cv);
  loadImg(MAP_BASE).then(()=>MV.dirty=true);
  for(const k in NODE_INFO)loadImg(ICON_DIR+NODE_INFO[k].icon).then(()=>MV.dirty=true);
}
const regionAtPx=(x,y)=>{x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=MASK_W||y>=MASK_H)return 0;return MV.ids[y*MASK_W+x];};
// 한 고을만 칠한 판 (강조 표시용)
function regionMask(id){
  if(MV.hl.has(id))return MV.hl.get(id);const bb=MV.box[id];if(!bb)return null;
  const w=bb.x1-bb.x0+1,h=bb.y1-bb.y0+1;const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');const im=g.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(MV.ids[(y+bb.y0)*MASK_W+x+bb.x0]===id){const o=(y*w+x)*4;im.data[o]=im.data[o+1]=im.data[o+2]=255;im.data[o+3]=255;}
  g.putImageData(im,0,0);const r={c,x:bb.x0,y:bb.y0};MV.hl.set(id,r);return r;
}
// 외교 관계 지도: 우리와 어떤 사이인지를 색으로 [이름, 땅 색, 글자 색]
const REL_KIND={me:['우리','#e8c34a','#ffe9a8'],lord:['종주국·속국','#a06be0','#d3b4ff'],ally:['동맹','#2f9e52','#8fe6a4'],truce:['정전·화친','#3f8fd8','#9fd0ff'],calm:['약조 없음 — 싸울 수 있음','#d9964a','#ffcf9a'],foe:['적대 — 사이가 나쁨','#cf3b2c','#ff9a8a'],none:['빈 땅','#7d7a70','#cbbfa6']};
function relKind(n){if(n===G.player)return 'me';const B=G.nations[n];if(n==='중립'||!B||!B.alive)return 'none';const t=treaty(G.player,n);if(t==='동맹')return 'ally';if(t===VASSAL)return 'lord';if(t)return 'truce';return (B.relations[G.player]||0)<-20||G.marches.some(m=>m.nation===n&&R(m.to).owner===G.player)?'foe':'calm';}
function modeColor(r){
  const m=MAP_DEF.modes;
  if(MV.mode==='terrain')return m.terrain.palette[r.terrain];
  if(MV.mode==='economy')return m.economy.palette[r.economy];
  if(MV.mode==='military')return m.military.palette[r.military];
  if(MV.mode==='relation')return REL_KIND[relKind(r.owner)][1];if(MV.mode==='ally')return allyCol(r.owner);if(MV.mode==='faction')return natCol(r.owner);
  return NATIONS[r.owner].color;
}
function buildOverlay(){
  const key=MV.mode+'|'+G.player+'|'+G.regions.map(r=>r.owner+r.terrain).join(',')+(MV.mode==='relation'?NATION_IDS.map(relKind).join():MV.mode==='ally'?allyKey():'');
  if(key===MV.overlayKey&&MV.overlay)return;
  MV.overlayKey=key;
  const c=MV.overlay||document.createElement('canvas');c.width=MASK_W;c.height=MASK_H;const g=c.getContext('2d');const im=g.createImageData(MASK_W,MASK_H);const d=im.data;
  // 나라별 색: 나라마다 제 색 그대로. 우리 땅만 조금 더 진하게, 빈 땅은 옅게
  const col=[[0,0,0,0]];for(const r of G.regions){const h=modeColor(r)||'#888888';let rgb=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)],a=MV.mode==='faction'?112:135;
    if(MV.mode==='faction')a=r.owner==='중립'?80:r.owner===G.player?178:164;
    col[r.id]=[...rgb,a];}
  const ids=MV.ids;for(let i=0;i<ids.length;i++){const v=ids[i];if(!v)continue;const cc=col[v],o=i*4;d[o]=cc[0];d[o+1]=cc[1];d[o+2]=cc[2];d[o+3]=cc[3];}
  g.putImageData(im,0,0);MV.overlay=c;
  // 우리 영토의 바깥 테두리 (금빛): 우리 고을과 남의 고을·바다가 맞닿는 곳
  const mine=new Uint8Array(256);for(const r of G.regions)if(r.owner===G.player)mine[r.id]=1;
  const bc=MV.mineEdge||document.createElement('canvas');bc.width=MASK_W;bc.height=MASK_H;const bg=bc.getContext('2d');const bi=bg.createImageData(MASK_W,MASK_H);const bd=bi.data;
  for(let y=1;y<MASK_H-1;y++)for(let x=1;x<MASK_W-1;x++){const i=y*MASK_W+x;if(!mine[ids[i]])continue;
    if(!mine[ids[i+1]]||!mine[ids[i-1]]||!mine[ids[i+MASK_W]]||!mine[ids[i-MASK_W]]){const o=i*4;bd[o]=255;bd[o+1]=222;bd[o+2]=90;bd[o+3]=255;}}
  bg.putImageData(bi,0,0);
  // 한 번만 그려 둔다: 어두운 바깥선 + 빛나는 금빛 선 (매 프레임 그림자 효과를 쓰지 않도록)
  const gl=MV.mineGlow||document.createElement('canvas');gl.width=MASK_W;gl.height=MASK_H;const gg=gl.getContext('2d');gg.clearRect(0,0,MASK_W,MASK_H);
  gg.globalAlpha=.6;gg.filter='brightness(0)';for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]])gg.drawImage(bc,dx,dy);gg.filter='none';
  gg.globalAlpha=1;gg.shadowColor='#ffd54a';gg.shadowBlur=7;for(const [dx,dy] of [[0,0],[1,0],[0,1],[-1,0],[0,-1]])gg.drawImage(bc,dx,dy);
  MV.mineGlow=gl;
}
function mapView(){
  const cv=MV.cv,box=cv.parentElement.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);
  if(cv.width!==Math.round(box.width*dpr)||cv.height!==Math.round(box.height*dpr)){cv.width=Math.round(box.width*dpr);cv.height=Math.round(box.height*dpr);MV.dirty=true;}
  const base=Math.max(cv.width/(MAP_W*.88),cv.height/MAP_H);// z=1: 동북아 전체가 화면에 거의 차도록 (한반도를 보려면 2.5~3)
  MV.zMin=Math.min(1,Math.min(cv.width/MAP_W,cv.height/MAP_H)/base*.95);MV.cam.z=clampN(MV.cam.z,MV.zMin,MV.zMax);// 지도 전체가 보이게까지 줄일 수 있다
  const s=base*MV.cam.z,vw=cv.width/s,vh=cv.height/s;
  MV.cam.x=vw>=MAP_W?MAP_W/2:clampN(MV.cam.x,vw/2,MAP_W-vw/2);MV.cam.y=vh>=MAP_H?MAP_H/2:clampN(MV.cam.y,vh/2,MAP_H-vh/2);
  return {s,x0:MV.cam.x-vw/2,y0:MV.cam.y-vh/2,vw,vh,dpr};
}
function mapRender(dt){
  if(!G||!MV.cv)return;
  MV.pulse+=dt;
  const base=img(MAP_BASE);
  const ctx=MV.ctx,V=mapView();MV.V=V;const lod=V.s/V.dpr,K=MK,T=MK*mapText(lod);/* T: 글씨 크기 */
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#1d3a4a';ctx.fillRect(0,0,MV.cv.width,MV.cv.height);
  ctx.setTransform(V.s,0,0,V.s,-V.x0*V.s,-V.y0*V.s);
  if(base)ctx.drawImage(base,0,0,MAP_W,MAP_H);
  buildOverlay();ctx.drawImage(MV.overlay,0,0);ctx.drawImage(MV.border,0,0);
  // 우리 영토 테두리: 어두운 바깥선 위에 빛나는 금빛 선 (굵게 보이도록 조금씩 비켜 여러 번)
  if(MV.mineGlow&&(MV.mode==='faction'||MV.mode==='relation'||MV.mode==='ally')){ctx.globalAlpha=.8+.2*Math.sin(MV.pulse*2.2);ctx.drawImage(MV.mineGlow,0,0);ctx.globalAlpha=1;}
  // 행군 대상 후보 강조
  // 내 관할 고을: 옅은 금빛
  if(!MV.targets&&MV.domain&&MV.domain.length>1){ctx.globalAlpha=.16;for(const id of MV.domain){const m=regionMask(id);if(m)ctx.drawImage(tintMask(m,'#ffd54a'),m.x,m.y);}ctx.globalAlpha=1;}
  if(MV.targets){for(const id of MV.targets){const m=regionMask(id);if(!m)continue;ctx.globalAlpha=.25+.15*Math.sin(MV.pulse*5);ctx.drawImage(tintMask(m,MV.targetColor||'#ff6b4a'),m.x,m.y);}ctx.globalAlpha=1;}
  for(const id of [MV.hover,MV.sel]){if(!id)continue;const m=regionMask(id);if(!m)continue;ctx.globalAlpha=id===MV.sel?.32+.1*Math.sin(MV.pulse*4):.18;ctx.drawImage(m.c,m.x,m.y);ctx.globalAlpha=1;}
  // 연결로
  const lw=Math.max(1.2/lod,1);/* 멀리서 보아도 길이 보이게 */
  for(const r of MAP_DEF.roads){const p=r.points;ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);if(p.length===3&&!r.poly)ctx.quadraticCurveTo(p[1][0],p[1][1],p[2][0],p[2][1]);else for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);
    ctx.lineWidth=Math.max(lw,(r.type==='해로'?2:2.4)*K);ctx.strokeStyle=r.type==='해로'?'rgba(140,220,255,.8)':'rgba(255,231,180,.75)';ctx.setLineDash(r.type==='해로'?[6*K,5*K]:[]);ctx.lineJoin='round';ctx.stroke();ctx.setLineDash([]);}
  allyLines(ctx,K,lod);
  // 행군 화살표
  const P=id=>MAP_DEF.regions[id-1];
  const pathArrow=(ids,col,dash)=>{for(let i=0;i<ids.length-1;i++){const a=P(ids[i]),b=P(ids[i+1]);if(i<ids.length-2){ctx.strokeStyle=col;ctx.lineWidth=3*K;ctx.setLineDash((dash||[4,5]).map(v=>v*K));ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);}else drawArrow(ctx,a.x,a.y,b.x,b.y,col);}};
  // 우리 군의 출정 (먼 곳에서 떠나면 지나는 길도)
  for(const m of G.marches){if(m.nation!==G.player)continue;pathArrow([...(m.via||[m.from]),m.to],NATIONS[m.nation].color);}
  // 우리 땅으로 다가오는 적군: 붉게 깜빡인다
  for(const m of G.marches){if(m.nation===G.player||R(m.to).owner!==G.player)continue;const a=P(m.via?m.via[m.via.length-1]:m.from),b=P(m.to);
    ctx.globalAlpha=.65+.35*Math.sin(MV.pulse*6);drawArrow(ctx,a.x,a.y,b.x,b.y,'#ff3b2f');ctx.globalAlpha=1;
    ctx.font=`bold ${11*T}px "Malgun Gothic",sans-serif`;const tx=`⚔ ${m.nation} ${mWhenT(m)}`;const w=ctx.measureText(tx).width+10*K;
    ctx.fillStyle='rgba(120,20,15,.92)';roundRect(ctx,(a.x+b.x)/2-w/2,(a.y+b.y)/2-12*K-8*T,w,16*T,4*K);ctx.fill();ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(tx,(a.x+b.x)/2,(a.y+b.y)/2-12*K);}
  // 다른 나라끼리의 출정: 우리 땅 가까이는 보이고(주황), 먼 곳은 첩보로 안 것만(보라 점선)
  for(const m of G.marches){if(m.nation===G.player||R(m.to).owner===G.player)continue;const seen=typeof seenMarch==='function'?seenMarch(m):null;if(!seen)continue;
    const a=P(m.via?m.via[m.via.length-1]:m.from),b=P(m.to);const col=seen==='near'?'#ffad4a':'#c79cff';
    ctx.globalAlpha=.8;if(seen==='near')drawArrow(ctx,a.x,a.y,b.x,b.y,col);else{ctx.strokeStyle=col;ctx.lineWidth=3*K;ctx.setLineDash([6*K,5*K]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);drawArrow(ctx,(a.x+b.x)/2,(a.y+b.y)/2,b.x,b.y,col);}ctx.globalAlpha=1;
    ctx.font=`bold ${10*T}px "Malgun Gothic",sans-serif`;const tx=`${m.nation}→${R(m.to).owner}${seen==='spy'?' (첩보)':''}`;const w=ctx.measureText(tx).width+8*K;
    ctx.fillStyle='rgba(50,30,10,.85)';roundRect(ctx,(a.x+b.x)/2-w/2,(a.y+b.y)/2-11*K-7*T,w,14*T,3*K);ctx.fill();ctx.fillStyle=col;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(tx,(a.x+b.x)/2,(a.y+b.y)/2-11*K);}
  // 수송대
  for(const c of G.convoys||[]){if(c.nation!==G.player)continue;pathArrow(c.path,'#9fd6ff',[2,4]);}
  // 거점과 이름
  const showName=12*K*lod>=6,showTroop=10*K*lod>=5.5;
  const LQ=[],icons=[];
  for(const d of MAP_DEF.regions){const r=R(d.id);const icon=img(ICON_DIR+NODE_INFO[r.nodeType].icon);
    const sz=(r.nodeType==='왕도'?52:r.nodeType==='마을'||r.nodeType==='항구나루'?40:44)*K*Math.max(1,9/(44*K*lod));/* 멀리서도 거점이 9px 밑으로 작아지지 않게 */
    if(icon)ctx.drawImage(icon,d.x-sz/2,d.y-sz*.78,sz,sz);icons.push([d.x-sz*.4,d.y-sz*.6,sz*.8,sz*.7,d.id]);
    const dr=Math.max(5*K,3.5/lod);ctx.beginPath();ctx.arc(d.x,d.y+2*K,dr,0,Math.PI*2);ctx.fillStyle=natCol(r.owner);ctx.fill();ctx.lineWidth=Math.max(1.5*K,1/lod);ctx.strokeStyle='#fff';ctx.stroke();
    if(showName)LQ.push([d,r,sz]);}
  // 이름표는 거점 그림을 다 그린 뒤에, 서로 겹치지 않는 자리(아래 → 위 → 오른쪽 → 왼쪽)를 골라 적는다
  const put=labelObstacles(T,K,lod),ov=(a,b)=>Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));
  LQ.sort((a,b)=>(b[1].owner===G.player)-(a[1].owner===G.player));
  for(const [d,r,sz] of LQ){
    const cap=G.nations[r.owner]&&G.nations[r.owner].capital===r.id;
    /* 이름 자리: 거점 바로 아래, 지도 정의에서 옆으로 비켜 둔 고을은 그 옆 (siteLabel은 넓은 지도에서 어긋난 곳이 있어 쓰지 않음) */const L=d.label&&Math.abs(d.label.x-d.x)>8?{x:d.label.x+Math.sign(d.label.x-d.x)*(14*K+(T-K)*30),y:d.y}:{x:d.x,y:d.y+13*K+9*T};if(d.id===put.me&&L.x===d.x)L.y+=11*put.q;/* 내 자리의 금빛 고리 아래로 */const name=(cap?'★':'')+r.displayName;
    ctx.font=`${cap?'bold ':''}${12*T}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    const w=ctx.measureText(name).width+10*K;
    {const bh=(showTroop?33:19)*T,bx=p=>[p.x-w/2,p.y-9*T,w,bh],cost=p=>{const b=bx(p);let c=0;for(const q of put)c+=ov(b,q);for(const q of icons)if(q[4]!==d.id)c+=ov(b,q)*.6;return c/(w*bh);};
      let best=L,bc=cost(L);if(bc>.04)for(const p of [{x:d.x,y:d.y+13*K+9*T},{x:d.x,y:d.y-sz*.7-(showTroop?25:10)*T},{x:d.x+sz*.42+w/2,y:d.y-4*T},{x:d.x-sz*.42-w/2,y:d.y-4*T}]){const c=cost(p);if(c<bc-.05){bc=c;best=p;}}L.x=best.x;L.y=best.y;put.push(bx(L));}
    const ours=r.owner===G.player;// 우리 고을 이름표: 짙은 바탕에 금빛 글자와 테두리
    ctx.fillStyle=ours?'rgba(58,40,10,.95)':'rgba(250,244,228,.93)';roundRect(ctx,L.x-w/2,L.y-9*T,w,18*T,4*K);ctx.fill();ctx.strokeStyle=ours?'#ffd54a':(NATIONS[r.owner]||{dark:'#555'}).dark;ctx.lineWidth=(ours?2:1.5)*K;ctx.stroke();
    ctx.fillStyle=ours?'#ffe9a8':'#2a2418';ctx.fillText(name,L.x,L.y+.5*K);
    if(!showTroop)continue;
    // 병력 (우리 땅은 정확히, 이웃 땅은 대강, 먼 땅은 모름)
    const t=troopInfo(r);ctx.font=`bold ${10*T}px "Malgun Gothic",sans-serif`;const tw=ctx.measureText(t).width+8*K;
    ctx.fillStyle=r.owner===G.player?'rgba(40,60,30,.9)':'rgba(40,32,28,.82)';roundRect(ctx,L.x-tw/2,L.y+10*T,tw,13*T,3*K);ctx.fill();ctx.fillStyle='#fff';ctx.fillText(t,L.x,L.y+17*T);
  }
  if(typeof wkMap==='function')wkMap(ctx,K,T);// 큰 공사 (works.js)
  // 재해가 난 고을
  ctx.font=`${18*K}px "Segoe UI Emoji",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
  for(const r of G.regions)if(r.calamity&&typeof CALAMITY!=='undefined'){const d=MAP_DEF.regions[r.id-1];ctx.globalAlpha=.75+.25*Math.sin(MV.pulse*4);ctx.fillStyle='rgba(40,20,10,.75)';ctx.beginPath();ctx.arc(d.x-24*K,d.y-24*K,12*K,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.fillText(CALAMITY[r.calamity.k].ico,d.x-24*K,d.y-23*K);ctx.globalAlpha=1;}
  // 우리 땅에서 들킨 떠돌이 무리: 천막 표시 (방랑군이면 내 길도 점선으로)
  for(const b of (G.bands||[]))if(!b.hiredBy&&b.known&&b.known[G.player]&&R(b.region).owner===G.player){const d=MAP_DEF.regions[b.region-1];ctx.fillStyle='rgba(90,40,10,.88)';ctx.beginPath();ctx.arc(d.x+24*K,d.y-24*K,12*K,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ffb35a';ctx.lineWidth=1.5*K;ctx.stroke();ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('⛺',d.x+24*K,d.y-23*K);}
  for(const n in G.nations){const W=G.nations[n];if(!W.alive||!W.wander||n===G.player)continue;const k=typeof kingOf==='function'&&kingOf(n);if(!k||k.status!=='active'||!k.location)continue;if(R(k.location).owner!==G.player&&troopInfo(R(k.location))==='?')continue;
    const d=MAP_DEF.regions[k.location-1],x=d.x+20*K,y=d.y-34*K;ctx.fillStyle='rgba(90,40,10,.9)';ctx.beginPath();ctx.arc(x,y,12*K,0,Math.PI*2);ctx.fill();ctx.strokeStyle=(NATIONS[n]||{color:'#ffb35a'}).color;ctx.lineWidth=2*K;ctx.stroke();ctx.fillStyle='#fff';ctx.font=`${16*K}px "Segoe UI Emoji",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';{const wi=img(ASSET+'25_정치_모반/18_방랑군.webp');if(wi)ctx.drawImage(wi,x-10*K,y-10*K,20*K,20*K);else ctx.fillText('🏕',x,y+K);}
    if(showName){ctx.font=`bold ${10*T}px "Malgun Gothic",sans-serif`;const t=k.name+' 무리',w=ctx.measureText(t).width+6*K;ctx.fillStyle='rgba(60,28,8,.92)';ctx.fillRect(x+13*K,y-7*T,w,14*T);ctx.fillStyle='#ffe2b8';ctx.textAlign='left';ctx.fillText(t,x+16*K,y+.5*K);}}
  {const N=G.nations[G.player];if(N&&N.wTrip){const p=N.wTrip.path.slice(N.wTrip.step).map(i=>MAP_DEF.regions[i-1]);ctx.save();ctx.setLineDash([6*K,5*K]);ctx.strokeStyle='rgba(255,233,168,.85)';ctx.lineWidth=2.5*K;ctx.beginPath();p.forEach((d,i)=>i?ctx.lineTo(d.x,d.y):ctx.moveTo(d.x,d.y));ctx.stroke();ctx.restore();}}
  MV.meFlag=null;
  // 내 인물이 있는 곳: 금빛 고리와 깃발 (길 위라면 가는 곳에 흐리게)
  const me=typeof meOf==='function'?meOf():null,post=typeof myPost==='function'?myPost():null;
  if(me&&me.status==='active'&&me.location){let loc=me.location,moving=false;const cv=(G.convoys||[]).find(c=>c.officers.includes(me.id));const eq=typeof envRoadOf==='function'&&envRoadOf(me);if(cv){loc=cv.to;moving=true;}else if(eq){loc=eq.to;moving=!eq.stay;}
    if(post&&post!==loc)postFlag(ctx,MAP_DEF.regions[post-1],K*Math.max(1,14/(27*K*lod)),T);// 떠나 있어도 원래 부임지를 알 수 있게
    const d=MAP_DEF.regions[loc-1];const K2=K*Math.max(1,14/(27*K*lod));/* 멀리서 볼 때도 내 자리가 보이게 */const pr=3*K2*Math.sin(MV.pulse*3);ctx.globalAlpha=moving?.55:1;
    ctx.strokeStyle='#ffd54a';ctx.lineWidth=4*K2;ctx.beginPath();ctx.arc(d.x,d.y-6*K2,27*K2+pr,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='rgba(60,40,0,.8)';ctx.lineWidth=1.5*K2;ctx.stroke();
    // 깃대와 깃발
    const q=K2,fx=d.x+20*q,fy=d.y-34*q;ctx.strokeStyle='#3b2a12';ctx.lineWidth=2.5*q;ctx.beginPath();ctx.moveTo(fx,fy+30*q);ctx.lineTo(fx,fy-22*q);ctx.stroke();
    ctx.fillStyle='#ffd54a';ctx.beginPath();ctx.moveTo(fx,fy-22*q);ctx.lineTo(fx+(30+Math.sin(MV.pulse*4)*2)*q,fy-15*q);ctx.lineTo(fx,fy-6*q);ctx.closePath();ctx.fill();ctx.strokeStyle='#5b3d0a';ctx.lineWidth=1.2*q;ctx.stroke();
    const u=Math.max(q,T);ctx.font=`bold ${11*u}px "Malgun Gothic",sans-serif`;ctx.textAlign='left';ctx.textBaseline='middle';const stop=moving&&typeof myTripOn==='function'&&myTripOn(),at=post===loc,t=moving?`★ 나(${at?'부임지로 ':''}가는 중)${stop?' ✕ 취소':''}`:at?'★ 나 · 부임지':'★ 나';const w=ctx.measureText(t).width+8*q;
    if(stop){ctx.globalAlpha=1;MV.meFlag={x:fx-4*q,y:fy-24*q,w:w+10*q,h:43*q};}ctx.fillStyle='rgba(60,40,0,.92)';roundRect(ctx,fx+3*q,fy+2*q,w,15*u,3*q);ctx.fill();ctx.fillStyle='#ffe9a8';ctx.fillText(t,fx+7*q,fy+2*q+8*u);ctx.globalAlpha=1;}
  if(MV.sel){const d=MAP_DEF.regions[MV.sel-1];const q=K*Math.max(1,12/(22*K*lod));ctx.strokeStyle='#ffe9a8';ctx.lineWidth=2.5*q;ctx.beginPath();ctx.arc(d.x,d.y-8*q,(22+3*Math.sin(MV.pulse*4))*q,0,Math.PI*2);ctx.stroke();}
}
// 이름표가 피할 자리: 내 깃발과 「나」 표시
function labelObstacles(T,K,lod){const me=typeof meOf==='function'?meOf():null;if(!me||me.status!=='active'||!me.location)return [];const cv=(G.convoys||[]).find(c=>c.officers.includes(me.id)),eq=typeof envRoadOf==='function'&&envRoadOf(me),d=MAP_DEF.regions[(cv?cv.to:eq?eq.to:me.location)-1],q=K*Math.max(1,14/(27*K*lod)),u=Math.max(q,T),at=typeof myPost==='function'&&myPost()===me.location;
  const O=[[d.x+20*q,d.y-56*q,32*q,24*q],[d.x+23*q,d.y-32*q,(at?82:36)*u,15*u]];O.me=d.id;O.q=q;return O;}
// 내 부임지: 거점 왼쪽에 하늘색 깃발
function postFlag(ctx,d,q,T){const u=Math.max(q,T||q);const fx=d.x-20*q,fy=d.y-34*q;ctx.strokeStyle='#1d3346';ctx.lineWidth=2.5*q;ctx.beginPath();ctx.moveTo(fx,fy+30*q);ctx.lineTo(fx,fy-22*q);ctx.stroke();
  ctx.fillStyle='#8fd0ff';ctx.beginPath();ctx.moveTo(fx,fy-22*q);ctx.lineTo(fx-28*q,fy-15*q);ctx.lineTo(fx,fy-6*q);ctx.closePath();ctx.fill();ctx.strokeStyle='#1d3346';ctx.lineWidth=1.2*q;ctx.stroke();
  ctx.font=`bold ${11*u}px "Malgun Gothic",sans-serif`;ctx.textAlign='right';ctx.textBaseline='middle';const t='내 부임지',w=ctx.measureText(t).width+8*q;ctx.fillStyle='rgba(14,34,52,.92)';roundRect(ctx,fx-3*q-w,fy+2*q,w,15*u,3*q);ctx.fill();ctx.fillStyle='#cfeaff';ctx.fillText(t,fx-7*q,fy+2*q+8*u);}
const tintCache=new Map();
function tintMask(m,color){const k=m.x+'|'+m.y+color;if(tintCache.has(k))return tintCache.get(k);const c=document.createElement('canvas');c.width=m.c.width;c.height=m.c.height;const g=c.getContext('2d');g.drawImage(m.c,0,0);g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,c.width,c.height);tintCache.set(k,c);return c;}
function troopInfo(r){
  const n=troopsSum(r.troops);
  if(r.owner===G.player)return fmt(n);
  const it=intelOf(r.id);
  if(it.level==='live')return '👁 '+fmt(n);
  if(it.level==='report')return '≈'+fmt(troopsSum(it.d.troops));
  if(it.level==='rough')return '약 '+fmt(Math.round(n/1000)*1000||500);
  return '?';
}
function drawArrow(ctx,x0,y0,x1,y1,col){const K=MK*Math.max(1,3/(4*MK*mapLod()));
  const a=Math.atan2(y1-y0,x1-x0),d=Math.hypot(x1-x0,y1-y0);const sx=x0+Math.cos(a)*14*K,sy=y0+Math.sin(a)*14*K,ex=x1-Math.cos(a)*18*K,ey=y1-Math.sin(a)*18*K;
  ctx.strokeStyle='#2a1a10';ctx.lineWidth=7*K;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex,ey);ctx.stroke();
  ctx.strokeStyle=col;ctx.lineWidth=4*K;ctx.setLineDash([10*K,6*K]);ctx.lineDashOffset=-MV.pulse*30*K;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex,ey);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle=col;ctx.strokeStyle='#2a1a10';ctx.lineWidth=2*K;ctx.beginPath();ctx.moveTo(ex+Math.cos(a)*10*K,ey+Math.sin(a)*10*K);ctx.lineTo(ex+Math.cos(a+2.5)*12*K,ey+Math.sin(a+2.5)*12*K);ctx.lineTo(ex+Math.cos(a-2.5)*12*K,ey+Math.sin(a-2.5)*12*K);ctx.closePath();ctx.fill();ctx.stroke();
}
function mapPoint(e){const r=MV.cv.getBoundingClientRect(),V=MV.V||mapView();return {x:V.x0+(e.clientX-r.left)*V.dpr/V.s,y:V.y0+(e.clientY-r.top)*V.dpr/V.s};}
function regionAt(p){let id=regionAtPx(p.x,p.y);
  // 바다를 눌러도 가장 가까운 거점이 가까우면 그 고을
  const hr=Math.max(28*MK,16/mapLod());let best=null,bd=hr*hr;for(const d of MAP_DEF.regions){const dd=(d.x-p.x)**2+(d.y-8*MK-p.y)**2;if(dd<bd){bd=dd;best=d.id;}}
  return best||id;}
// 지도에 보이는 행군 화살표 가운데 누른 곳에 가까운 것 (고을 거점 바로 위는 고을을 누른 것으로 본다)
function visibleMarch(m){if(m.nation===G.player)return true;if(R(m.to).owner===G.player)return true;return typeof seenMarch==='function'&&!!seenMarch(m);}
const seatNear=p=>{const gr=Math.max(24*MK,12/mapLod());return MAP_DEF.regions.some(d=>(d.x-p.x)**2+(d.y-8*MK-p.y)**2<gr*gr);};
function marchAt(p){const P=id=>MAP_DEF.regions[id-1];const lod=mapLod();let best=null,bd=Math.max(8*MK,10/lod)**2;
  if(seatNear(p))return null;
  for(const m of G.marches||[]){if(!visibleMarch(m))continue;const ids=m.nation===G.player?[...(m.via||[m.from]),m.to]:[m.via?m.via[m.via.length-1]:m.from,m.to];
    for(let i=0;i<ids.length-1;i++){const a=P(ids[i]),b=P(ids[i+1]),dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy||1;const t=clampN(((p.x-a.x)*dx+(p.y-a.y)*dy)/L,0,1);const qx=a.x+dx*t,qy=a.y+dy*t,dd=(p.x-qx)**2+(p.y-qy)**2;if(dd<bd){bd=dd;best=m;}}}
  return best;}
const onMeFlag=p=>{const f=MV.meFlag;return !!(f&&!UI.mapPick&&p.x>=f.x&&p.x<=f.x+f.w&&p.y>=f.y&&p.y<=f.y+f.h);};// 「나(가는 중) ✕ 취소」 깃발
function mapInput(cv){
  // 두 손가락: 벌리면 확대, 오므리면 축소, 함께 밀면 이동
  const PT=new Map(),two=()=>{const [a,b]=[...PT.values()];return {clientX:(a.x+b.x)/2,clientY:(a.y+b.y)/2,d:Math.max(20,Math.hypot(a.x-b.x,a.y-b.y))};};
  const off=e=>{PT.delete(e.pointerId);if(PT.size<2&&MV.pinch){MV.pinch=null;const p=[...PT.values()][0];MV.drag=p?{x:p.x,y:p.y,cx:MV.cam.x,cy:MV.cam.y,moved:true}:null;return true;}return false;};
  cv.addEventListener('pointercancel',e=>{off(e);if(!PT.size)MV.drag=null;});
  cv.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){PT.set(e.pointerId,{x:e.clientX,y:e.clientY});if(PT.size===2){cv.setPointerCapture(e.pointerId);const m=two();MV.pinch={d:m.d,z:MV.cam.z,at:mapPoint(m)};MV.drag=null;return;}if(PT.size>2)return;}MV.drag={x:e.clientX,y:e.clientY,cx:MV.cam.x,cy:MV.cam.y,moved:false};cv.setPointerCapture(e.pointerId);});
  cv.addEventListener('pointermove',e=>{if(PT.has(e.pointerId))PT.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(MV.pinch){if(PT.size<2)return;const m=two(),r=cv.getBoundingClientRect(),P=MV.pinch;MV.cam.z=clampN(P.z*m.d/P.d,MV.zMin,MV.zMax);const V=mapView();MV.cam.x=P.at.x-((m.clientX-r.left)*V.dpr-cv.width/2)/V.s;MV.cam.y=P.at.y-((m.clientY-r.top)*V.dpr-cv.height/2)/V.s;UI.mapHover(null);return;}
    if(e.pointerType==='touch'&&MV.drag&&MV.drag.moved)UI.mapHover(null);else{const p=mapPoint(e),pt=e.pointerType==='touch'?null:{clientX:e.clientX,clientY:e.clientY};MV.ptr=pt;const wh=!MV.drag&&!UI.mapPick&&typeof walkOn==='function'?walkOn(p):null;MV.walkId=wh?wh.id:null;const mh=!wh&&!MV.drag&&!UI.mapPick?marchAt(p):null;MV.hoverMarch=mh;if(wh){cv.style.cursor='pointer';UI.walkHover(wh.w,e);}else if(mh){cv.style.cursor='pointer';UI.marchHover&&UI.marchHover(mh,e);}else{cv.style.cursor='';if(onMeFlag(p))cv.style.cursor='pointer';const id=regionAt(p);if(id!==MV.hover){MV.hover=id;UI.mapHover(id,e);}else UI.mapHover(id,e);}}
    if(MV.drag){const dx=e.clientX-MV.drag.x,dy=e.clientY-MV.drag.y;if(Math.hypot(dx,dy)>(e.pointerType==='touch'?10:4))MV.drag.moved=true;if(MV.drag.moved){const V=MV.V;MV.cam.x=MV.drag.cx-dx*V.dpr/V.s;MV.cam.y=MV.drag.cy-dy*V.dpr/V.s;}}});
  cv.addEventListener('pointerup',e=>{if(off(e))return;if(MV.drag&&!MV.drag.moved){const p=mapPoint(e),wh=!UI.mapPick&&typeof walkOn==='function'?walkOn(p):null,m=!UI.mapPick?marchAt(p)||wh&&wh.w.m&&!seatNear(p)&&wh.w.m||null:null;if(onMeFlag(p))myTripCancel();else if(m&&typeof marchInfo==='function')marchInfo(m);else{const id=regionAt(p);UI.mapClick(id,e);}}MV.drag=null;});
  cv.addEventListener('pointerleave',()=>{MV.hover=null;MV.ptr=null;MV.walkId=null;UI.mapHover(null);});
  cv.addEventListener('dblclick',e=>{if(UI.mapPick)return;const id=regionAt(mapPoint(e));if(id&&(R(id).owner===G.player||(typeof isWander==='function'&&isWander()&&meOf()&&meOf().location===id)))UI.openRegion(id);});
  cv.addEventListener('wheel',e=>{e.preventDefault();const r=cv.getBoundingClientRect(),before=mapPoint(e);MV.cam.z=clampN(MV.cam.z*Math.pow(1.0018,-e.deltaY*(e.deltaMode===1?30:1)),MV.zMin,MV.zMax);
    const V=mapView();MV.cam.x=before.x-((e.clientX-r.left)*V.dpr-MV.cv.width/2)/V.s;MV.cam.y=before.y-((e.clientY-r.top)*V.dpr-MV.cv.height/2)/V.s;},{passive:false});
}
// 확대 단추·키보드: 화면 가운데를 기준으로
function mapZoom(f){if(f===0){MV.cam.z=MV.zMin;MV.cam.x=MAP_W/2;MV.cam.y=MAP_H/2;return;}MV.cam.z=clampN(MV.cam.z*f,MV.zMin,MV.zMax);}
document.addEventListener('keydown',e=>{if(typeof UI==='undefined'||UI.screen!=='strategy'||e.target.closest('input,select,textarea')||!document.getElementById('modal').hidden)return;
  if(e.key==='+'||e.key==='=')mapZoom(1.25);else if(e.key==='-'||e.key==='_')mapZoom(1/1.25);else if(e.key==='0')mapZoom(0);
  else if(MAP_KEY[e.code]&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();if(!e.repeat)mapPan(e.code);}});
// 방향키·WASD: 누르고 있는 동안 지도가 부드럽게 움직인다 (두 개를 함께 누르면 비스듬히). 글쇠 자리로 보므로 한글 자판에서도 된다
const MAP_KEY={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]},MAP_HELD=new Set();let MAP_PAN=0;
function mapPan(code){MAP_HELD.add(code);if(MAP_PAN)return;let t0=performance.now(),run=0;
  const step=t=>{if(!MAP_HELD.size||UI.screen!=='strategy'||!document.getElementById('modal').hidden){MAP_HELD.clear();MAP_PAN=0;return;}
    const dt=clampN((t-t0)/1000,.012,.05);t0=t;run+=dt;let x=0,y=0;for(const k of MAP_HELD){x+=MAP_KEY[k][0];y+=MAP_KEY[k][1];}x=clampN(x,-1,1);y=clampN(y,-1,1);const v=(700+Math.min(1,run*2)*700)*dt/MV.cam.z/(x&&y?1.41:1);MV.cam.x+=x*v;MV.cam.y+=y*v;MAP_PAN=requestAnimationFrame(step);};
  MAP_PAN=requestAnimationFrame(step);}
document.addEventListener('keyup',e=>MAP_HELD.delete(e.code));addEventListener('blur',()=>MAP_HELD.clear());
function mapFocus(id){const d=MAP_DEF.regions[id-1];MV.cam.x=d.x;MV.cam.y=d.y;}

// 고를 수 있는 고을이 화면 밖에만 있으면 가장 가까운 곳이 보이게 지도를 옮긴다
function mapShowPicks(ids){const P=ids.map(id=>MAP_DEF.regions[id-1]).filter(Boolean);if(!P.length||!MV.cv)return;const V=mapView(),mx=V.vw*.08,my=V.vh*.12;
  if(P.some(d=>d.x>V.x0+mx&&d.x<V.x0+V.vw-mx&&d.y>V.y0+my&&d.y<V.y0+V.vh-my))return;const h=d=>Math.hypot(d.x-MV.cam.x,d.y-MV.cam.y),n=P.sort((p,q)=>h(p)-h(q))[0];MV.cam.x=n.x;MV.cam.y=n.y;}
