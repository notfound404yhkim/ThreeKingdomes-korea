'use strict';
// ============================================================
//  실시간 전투
//  눈싸움 대작전 엔진에서 가져온 것:
//   - 몸 충돌과 버티기: 유닛이 자리를 차지하고, 버티고 선 적은 밀리지 않아 전열이 생긴다
//   - 달리다 부딪히면 넘어짐('꽈당!') → 기병 돌격이 보병을 넘어뜨린다 (창병은 버틴다)
//   - 포물선 투사체(높이 z, 중력) → 화살·불화살, 바람에 밀림
//   - 조준 흔들림: 움직인 직후·맞은 직후에는 화살이 빗나간다
//   - 휠 확대·축소(포인터 기준), 카메라 끌기, 화면 흔들림, 떠오르는 글자
//   - 경기 전 배치 화면: 클릭·상자 선택, 오른쪽 클릭으로 모양 그대로 옮기기, 숫자 키 진형
//   - 부서지는 벽 → 성벽·성문·망루(정상·파손·잔해)
//   - 컴퓨터 난이도(반응 간격, 조준 오차)
// ============================================================
const BW=3000,BH=2000,GRAV=900,UNIT_SPACE=15,CELL=64;// UNIT_SPACE: 몸 반지름 (보병 둘이 30 안으로는 겹치지 않음)
const TRIP=.45,FALL_T=.9;
const SWAY0=.02,SWAY_WALK=.08,SWAY_RUN=.13,SWAY_HIT=.12,SWAY_SETTLE=.09;
const TIME_LIMIT=480;// 초: 넘기면 공격군이 물러난다
const SQ_MAX=36,MAX_FIG=340;
let B=null;

const BT_ASSETS=()=>{
  const t=ASSET+'06_지형/',p=ASSET+'12_지형소품/',c=ASSET+'04_성곽/',e=ASSET+'08_효과/';
  return {grass:t+'22_평지.webp',mountain:t+'23_산악지대.webp',bank:t+'24_강가.webp',water:t+'25_강물.webp',forest:t+'26_숲.webp',road:t+'179_황토길_직선.webp',gravel:t+'180_자갈밭.webp',
    sand:t+'181_모래톱.webp',dry:t+'182_마른_초지.webp',marsh:t+'183_얕은_습지.webp',ford:t+'187_여울.webp',forestEdge:t+'188_숲_가장자리.webp',foothill:t+'189_산기슭.webp',
    pine:p+'151_나무_소나무.webp',tree:p+'152_나무_활엽수.webp',oldtree:p+'153_나무_고목.webp',rock:p+'150_바위_큰화강암.webp',flat:p+'149_바위_낮은판석.webp',mossy:p+'195_이끼_낀_바위.webp',
    bush:p+'190_관목.webp',reeds:p+'191_갈대_군락.webp',grass2:p+'192_억새_포기.webp',stump:p+'193_그루터기.webp',log:p+'194_쓰러진_나무.webp',stones:p+'148_돌무더기.webp',
    gate:c+'17_성문.webp',gate1:c+'52_성문_파손.webp',gate2:c+'106_성문_심각파손.webp',tower:c+'19_망루.webp',tower1:c+'53_망루_파손.webp',
    wallH:c+'18_성벽_수평.webp',wallH1:c+'51_성벽_수평_파손.webp',wallV:c+'성벽_수직.webp',wallV1:c+'성벽_수직_파손.webp',rubble:c+'54_무너진_성벽_잔해.webp',
    house1:ASSET+'09_마을/67_주거_목조가옥.webp',house2:ASSET+'09_마을/68_주거_기와집.webp',storage:ASSET+'09_마을/69_고상창고.webp',
    arrow:e+'55_화살_비행.webp',arrowG:e+'56_화살_지면.webp',fireArrow:e+'57_불화살_비행.webp',dust:e+'58_화살_착탄_먼지.webp',fire:e+'59_화공_불꽃.webp',smoke:e+'60_화공_연기.webp',
    sladder:ASSET+'03_병기/217_성벽_등반_사다리.webp',s_sladder:ASSET+'03_병기/217_성벽_등반_사다리_시트.webp',
    s_catapult:ASSET+'03_병기/13_투석기_시트.webp',s_ballista:ASSET+'03_병기/14_연노_시트.webp',s_ram:ASSET+'03_병기/15_충차_시트.webp',s_ladder:ASSET+'03_병기/215_운제_시트.webp',s_hwacha:ASSET+'03_병기/j_화차_시트.webp',powderFx:ASSET+'08_효과/화약무기_효과_시트.webp',singijeon:ASSET+'08_효과/신기전_비행.webp',
    paddy:ASSET+'09_마을/74_논.webp',farm:ASSET+'09_마을/73_농장.webp',hut:ASSET+'09_마을/66_주거_초가움집.webp',smithy:ASSET+'09_마을/70_대장간.webp',market:ASSET+'09_마을/71_시장.webp',inn:ASSET+'09_마을/72_주막.webp',
    cow:ASSET+'10_가축/76_소.webp',horse:ASSET+'10_가축/77_말.webp',pig:ASSET+'10_가축/75_흑돼지.webp',ship1:ASSET+'05_선박/20_수송선.webp',ship2:ASSET+'05_선박/21_순찰선.webp',
    alert:e+'상태_경계.webp',up:e+'상태_사기상승.webp',down:e+'상태_사기저하.webp',search:e+'상태_수색.webp',
    ...Object.fromEntries(Object.keys(GEAR).map(k=>['g_'+k,ASSET+GEAR[k].img]))};
};
const BA=k=>img(B.assets[k]);

// ---------- 그림 받기 ----------
// 땅·성벽·소품은 전장을 구울 때 꼭 있어야 하므로 기다린다. 큰 병기 그림과 불꽃은 그 싸움에 나온 것만 잠깐 기다리고, 나머지는 쓰일 때 뒤에서 받는다
// (병기 그림 한 장이 병사 그림 열 장 크기라, 모두 기다리면 휴대폰에서 전장이 늦게 열린다)
function btSheets(spec){const S=new Set();for(const s of [spec.att,spec.def,...(spec.att.allies||[]),...(spec.def.allies||[])]){for(const k in s.troops)if(s.troops[k]>0&&UT[k])unitSprites(s.nation,k).forEach(id=>S.add(id));for(const o of s.officers||[])if(o&&o.sprite)S.add(o.sprite);}return [...[...S].map(sheetPath),...[...S].map(eraMotionPath).filter(Boolean)];}
const BT_LATE=['s_catapult','s_ballista','s_ram','s_ladder','s_hwacha','s_sladder','sladder','powderFx','singijeon'];
function btLoad(spec,assets){
  const gear=new Set([spec.att,spec.def,...(spec.att.allies||[]),...(spec.def.allies||[])].flatMap(s=>Object.keys(s.gear||{}).filter(k=>s.gear[k]>0))),late=new Set(BT_LATE);
  const must=Object.keys(assets).filter(k=>!late.has(k)).map(k=>assets[k]),men=btSheets(spec),soon=[...gear].map(k=>assets['s_'+k]).filter(Boolean),all=[...must,...men];let n=0;
  const me=B,cap=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]),show=()=>{n++;const m=document.getElementById('bt-mid');if(B===me&&B.phase==='loading'&&m)m.innerHTML=`<b>전장을 준비하는 중… ${Math.min(99,Math.round(n/all.length*100))}%</b>`;};
  // 병사 그림부터 받고 병기 그림은 그다음에 받는다. 한 장이 끝내 오지 않아도 전장은 열린다
  const first=Promise.all(all.map(s=>loadImg(s).then(show)));
  return cap(first,15000).then(()=>soon.length?cap(loadAll(soon),900):null);}
// 곧 벌어질 싸움의 병사 그림을 미리 받아 둔다 (우리 군대가 가는 곳 · 우리에게 오는 군대)
const BTW={key:''};
function btWarm(){if(typeof G==='undefined'||!G||!G.marches||B)return;const L=G.marches.filter(m=>m.nation===G.player||R(m.to)&&R(m.to).owner===G.player),key=G.turn+'|'+L.map(m=>m.id).join(',');if(!L.length||BTW.key===key)return;BTW.key=key;
  setTimeout(()=>{if(B||!G)return;try{const S=new Set(),side=(n,t,O)=>btSheets({att:{nation:n,troops:t||{},officers:O},def:{nation:n,troops:{},officers:[]}}).forEach(x=>S.add(x)),of=l=>(l||[]).map(OFF).filter(Boolean);
    for(const m of L){const r=R(m.to);side(m.nation,m.troops,of(m.officers));if(r&&r.owner!==m.nation)side(r.owner,r.troops,officersOf(r.owner).filter(o=>o.location===r.id).slice(0,8));if(S.size>40)break;}
    loadAll([...S]);}catch(e){console.warn(e);}},1200);}

// ---------- 시작 ----------
// spec: strategy.js의 전투 정보, playerSide: 0 공격 / 1 수비
// opts.watch: 관전 — 양쪽 모두 컴퓨터가 지휘하고 나는 보기만 한다
function runBattle(spec,playerSide,opts={}){
  return new Promise(async resolve=>{
    const assets=BT_ASSETS();
    B={spec,assets,player:playerSide,resolve,phase:'loading',time:0,speed:1,paused:false,units:[],squads:[],arrows:[],grounds:[],fx:[],texts:[],fires:[],
      blobs:[],segs:[],zones:[],props:[],stones:[],bridges:[],crossings:[],sel:new Set(),cam:{z:1,x:BW/2,y:BH/2},shake:0,uid:0,sqid:0,aiT:[0,0],endT:0,autoPlayer:false,
      dif:DIF(),weather:pickWeather(spec),yMin:60,yMax:BH-40,log:[]};B.tod=pickTod(spec);B.winter=isWinter();
    UI.showBattle();{const bt=document.getElementById('battle');if(bt)bt.classList.remove('dueling');}
    await btLoad(spec,assets);
    buildField();buildArmies();
    for(const s of [0,1])autoDeploy(s);
    if(spec.hunt)huntScatter();
    B.phase='deploy';B.cam={z:1,x:BW/2,y:BH/2};
    if(spec.duelMode){B.autoPlayer=true;UI.battleHud(true);startFight();const ga=B.units.find(u=>u.isGen&&u.side===0),gb=B.units.find(u=>u.isGen&&u.side===1);if(ga&&gb){const fl=spec.flip?-1:1;/* 유저끼리: 받은 쪽 화면에서도 청한 사람이 왼쪽 */ga.x=BW/2-420*fl;gb.x=BW/2+420*fl;ga.y=gb.y=(B.yMin+B.yMax)/2;startFieldDuel(ga,gb,true);const D=B.duel;for(const u of B.units)if(!u.isGen){const a=(!u.side!==!!spec.flip?Math.PI/2:-Math.PI/2)+Math.random()*Math.PI,rr=D.R*rnd(1.05,1.4);u.x=D.cx+Math.cos(a)*rr;u.y=clampN(D.cy+Math.sin(a)*rr/1.7,B.yMin,B.yMax);u.facing=u.x<D.cx?1:-1;}B.cam={z:2.7,x:BW/2,y:ga.y+70};}return;}
    if(opts.watch){B.watch=true;B.mine=!!opts.mine;B.autoPlayer=true;B.speed=1.5;}
    UI.battleHud(true);skyIntro();
    if(B.watch){const me=B;setTimeout(()=>{if(B===me)startFight();},1200);}
  });
}
// 날씨: 계절과 위도(북쪽은 겨울에 눈이 잦고, 여름엔 장마)를 따른다. spec.weather로 정할 수도 있다(모의 전투)
function battleMonth(spec){return spec.month||(typeof G!=='undefined'&&G&&G.month)||4;}
function regionLat(r){const d=r&&MAP_DEF.regions[r.id-1];return !d?'mid':d.y<1080?'north':d.y>1440?'south':'mid';}
function pickWeather(spec){const mk={clear:()=>({id:'clear',name:'맑음',wx:0,wy:0}),
    wind:()=>{const a=rnd(0,Math.PI*2),s=rnd(40,95);return {id:'wind',name:'바람',wx:Math.cos(a)*s,wy:Math.sin(a)*s*.6};},
    rain:()=>({id:'rain',name:'비',wx:rnd(-25,25),wy:0,wet:true}),snow:()=>({id:'snow',name:'눈',wx:rnd(-18,18),wy:0,wet:true})};
  if(spec&&mk[spec.weather])return mk[spec.weather]();
  const m=spec?battleMonth(spec):4,se=MONTH_SEASON(m),lat=regionLat(spec&&spec.region);
  const W=se==='겨울'?(lat==='north'?{snow:.45,clear:.3,wind:.25}:lat==='mid'?{snow:.25,clear:.45,wind:.3}:{snow:.08,rain:.07,clear:.5,wind:.35})
    :se==='여름'?{rain:m===7?.45:.32,clear:.46,wind:.22}:se==='가을'?{clear:.5,wind:.4,rain:.1}:{clear:.55,wind:.3,rain:.15};
  let x=Math.random();for(const k in W){x-=W[k];if(x<0)return mk[k]();}return mk.clear();}

// ---------- 전장 만들기 ----------
function buildField(){
  if(B.spec.naval)return seaField();
  const r=B.spec.region,ter=TERRAIN_INFO[r.terrain].key;B.terrain=ter;
  const bg=document.createElement('canvas');bg.width=BW/2;bg.height=BH/2;// 절반 해상도로 굽고 늘려 그린다 (메모리 절약)
  const g=bg.getContext('2d');g.scale(.5,.5);
  const tile=(k,x,y,w=256,h=256,rot=0)=>{const im=BA(k);if(!im)return;if(rot){g.save();g.translate(x+w/2,y+h/2);g.rotate(rot);g.drawImage(im,-w/2,-h/2,w,h);g.restore();}else g.drawImage(im,x,y,w,h);};
  for(let y=0;y<BH;y+=256)for(let x=0;x<BW;x+=256)tile('grass',x,y);
  const patch=(k,cx,cy,rad,alpha=1)=>{// 가장자리가 흐린 둥근 땅 조각
    const c=document.createElement('canvas'),s=Math.ceil(rad*2);c.width=c.height=s;const p=c.getContext('2d');
    for(let y=0;y<s;y+=256)for(let x=0;x<s;x+=256){const im=BA(k);if(im)p.drawImage(im,x,y,256,256);}
    p.globalCompositeOperation='destination-in';const gr=p.createRadialGradient(s/2,s/2,rad*.45,s/2,s/2,rad);gr.addColorStop(0,`rgba(0,0,0,${alpha})`);gr.addColorStop(1,'rgba(0,0,0,0)');
    p.fillStyle=gr;p.fillRect(0,0,s,s);g.drawImage(c,cx-rad,cy-rad);};
  const seedN=(r.id*7919)%1000;let sd=seedN+1;const srand=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
  // 공통: 마른 풀 조각, 가운데를 가로지르는 황토길
  for(let i=0;i<7;i++)patch(srand()<.5?'dry':'gravel',srand()*BW,srand()*BH,rnd(160,320),.75);
  const roadY=BH*(.42+srand()*.16);for(let x=0;x<BW;x+=200)tile('road',x,roadY-100,200,200,Math.PI/2);
  const addProp=(k,x,y,size,block=0)=>{B.props.push({k,x,y,size});if(block)B.blobs.push({x,y,r:block});};
  const scatter=(n,keys,area,blockR)=>{for(let i=0;i<n;i++){const x=area.x+srand()*area.w,y=area.y+srand()*area.h;const k=keys[Math.floor(srand()*keys.length)];
    const big=['pine','tree','oldtree'].includes(k),rock=k==='rock'||k==='mossy';addProp(k,x,y,big?rnd(120,160):rock?rnd(70,95):rnd(44,70),big?16:rock?blockR:0);}};
  // 가장자리 장식 (배치 구역 한가운데는 비운다)
  scatter(14,['pine','tree','oldtree','bush','stump','grass2','stones'],{x:0,y:0,w:BW,h:180},20);
  scatter(14,['pine','tree','oldtree','bush','stump','grass2','stones'],{x:0,y:BH-200,w:BW,h:200},20);
  if(ter==='river'){
    // 세로 강, 여울 두세 곳. 깊은 물은 걸어서 못 건너고(수군검병은 헤엄친다) 여울·배다리로만 건넌다.
    // 성이 있으면 강을 공격군 쪽으로 옮겨 '강을 건너 성을 친다'
    const rx=B.spec.siege?BW*.36:BW*.5,hw=110;B.river={x:rx,hw};
    for(let y=-40;y<BH;y+=200){patch('sand',rx-hw-30,y+100,110,.9);patch('sand',rx+hw+30,y+100,110,.9);}
    for(let y=0;y<BH;y+=220)tile('water',rx-hw,y,hw*2,230);
    const fords=[BH*.25,BH*.52,BH*.8].filter((_,i)=>i!==1||B.spec.siege||srand()<.6);B.fords=fords;
    for(const fy of fords){tile('ford',rx-hw-20,fy-110,hw*2+40,220,Math.PI/2);B.zones.push({kind:'ford',x:rx-hw,y:fy-90,w:hw*2,h:180,mul:.7,name:'여울'});B.crossings.push({y:fy,h:180,kind:'ford'});}
    B.zones.push({kind:'water',x:rx-hw,y:0,w:hw*2,h:BH,mul:.32,name:'강'});
    scatter(16,['reeds','reeds','grass2','mossy'],{x:rx-hw-140,y:0,w:hw*2+280,h:BH},0);
  }else if(ter==='mountain'){
    for(let x=-60;x<BW;x+=230){tile('mountain',x,-60,260,260);tile('mountain',x,BH-210,260,260);tile('foothill',x,170,240,140);tile('foothill',x,BH-320,240,140,Math.PI);}
    B.yMin=290;B.yMax=BH-300;
    for(let i=0;i<4;i++){const cx=BW*(.3+srand()*.4),cy=BH*(.3+srand()*.4),rad=rnd(150,230);patch('forest',cx,cy,rad,.95);B.zones.push({kind:'forest',cx,cy,r:rad*.8,mul:.62,cover:.7,name:'숲'});scatter(7,['pine','pine','tree'],{x:cx-rad*.7,y:cy-rad*.7,w:rad*1.4,h:rad*1.4},0);}
  }else{
    const forests=ter==='rural'||ter==='frontier'?3:ter==='plain'?1:2;
    for(let i=0;i<forests;i++){const cx=BW*(.25+srand()*.5),cy=srand()<.5?BH*(.18+srand()*.12):BH*(.7+srand()*.12),rad=rnd(140,220);patch('forest',cx,cy,rad,.95);B.zones.push({kind:'forest',cx,cy,r:rad*.8,mul:.62,cover:.7,name:'숲'});scatter(6,['pine','tree','oldtree'],{x:cx-rad*.7,y:cy-rad*.7,w:rad*1.4,h:rad*1.4},0);}
    if(ter==='frontier')scatter(10,['rock','mossy','stones','flat'],{x:BW*.3,y:200,w:BW*.4,h:BH-400},26);
    if(ter==='plain')scatter(6,['grass2','bush','stump'],{x:BW*.25,y:300,w:BW*.5,h:BH-600},0);
  }
  regionFeatures(g,r,ter,srand,patch,tile,scatter,addProp);
  if(B.spec.siege)buildFortress(g);
  if(B.snowGround){g.fillStyle='rgba(236,242,250,.3)';g.fillRect(0,0,BW,BH);}
  B.bg=bg;
}
// 성곽: 내정 도시 미리보기의 마름모 요새 배치를 크게 키운 것. 성벽 조각마다 내구도가 있다.
function buildFortress(g){
  const cx=BW*.73,cy=BH*.5,segs=4,size=230,dx=size*.83,dy=size*.29;
  const pts=[{x:cx-segs*dx,y:cy},{x:cx,y:cy-segs*dy},{x:cx+segs*dx,y:cy},{x:cx,y:cy+segs*dy}];
  B.fort={cx,cy,hw:segs*dx,hh:segs*dy,pts};
  const wall=B.spec.wall,dv=B.spec.defense||0,hpBase=(120+wall*9+dv*3)*((B.spec.def.officers||[]).some(o=>o.status==='active'&&hasSkill(o,'siegeDef'))?1.25:1);// 수성 특기: 성벽이 더 단단하다// 방어도가 높을수록 성벽·성문·망루가 단단하다
  // 안쪽 땅은 자갈, 집 몇 채
  const gc=document.createElement('canvas');gc.width=BW;gc.height=BH;
  for(let e=0;e<4;e++){const a=pts[e],b=pts[(e+1)%4],key=(b.x-a.x)*(b.y-a.y)<0?'wallH':'wallV';
    // 성문은 공격군 쪽(왼쪽 아래) 변의 한가운데: 그 변만 다섯 조각으로 나눠 가운데 조각을 성문으로 (모서리 망루와 겹치지 않게)
    const n=e===3?5:segs;
    for(let i=0;i<n;i++){const f=(i+.5)/n,x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f;
      const isGate=e===3&&i===2;const hp=isGate?hpBase*(.5+dv/400):hpBase;/* 성문은 성벽보다 약하다 (약 6할) */
      const s={id:B.segs.length,key:isGate?'gate':key,x,y,size:isGate?size*1.05:size*(n/segs>1?.92:1),hp,mhp:hp,gate:isGate,dead:false,blobs:[],ax:a.x,ay:a.y,bx:b.x,by:b.y,f0:i/n,f1:(i+1)/n};
      for(let k=0;k<5;k++){const ff=(i+(k+.5)/5)/n;const bl={x:a.x+(b.x-a.x)*ff,y:a.y+(b.y-a.y)*ff,r:26,seg:s};s.blobs.push(bl);B.blobs.push(bl);}
      B.segs.push(s);}}
  for(const p of pts){const t={id:B.segs.length,key:'tower',x:p.x,y:p.y+15,size:size*.95,hp:hpBase*(1.5+dv/200),mhp:hpBase*(1.5+dv/200),tower:true,dead:false,blobs:[]};const bl={x:p.x,y:p.y+10,r:40,seg:t};t.blobs.push(bl);B.blobs.push(bl);B.segs.push(t);}
  /* 지난 싸움의 피해: 보수하지 않은 조각은 상한 채로, 무너진 조각은 무너진 채로 시작한다 */
  const fh=B.spec.fortHp;if(fh&&fh.length===B.segs.length)B.segs.forEach((s,i)=>{const f=clampN(fh[i],0,1);if(f<=.02){s.hp=0;s.dead=true;for(const b of s.blobs){const j=B.blobs.indexOf(b);if(j>=0)B.blobs.splice(j,1);}}else s.hp=s.mhp*f;});
  // 성 안 바닥
  g.save();g.beginPath();g.moveTo(pts[0].x,pts[0].y);for(const p of pts.slice(1))g.lineTo(p.x,p.y);g.closePath();g.clip();
  const gr=BA('gravel');if(gr)for(let y=cy-segs*dy;y<cy+segs*dy;y+=256)for(let x=cx-segs*dx;x<cx+segs*dx;x+=256){g.globalAlpha=.8;g.drawImage(gr,x,y,256,256);}
  g.globalAlpha=1;g.restore();
  for(const [k,fx,fy] of [['house2',.55,-.15],['storage',.7,.2],['house1',.42,.28]])B.props.push({k,x:cx+fx*segs*dx*.8,y:cy+fy*segs*dy*1.6,size:150});
}
const inFort=(x,y)=>B.fort&&Math.abs(x-B.fort.cx)/B.fort.hw+Math.abs(y-B.fort.cy)/B.fort.hh<1;
function zoneAt(x,y){for(const z of B.zones){if(z.r!=null){if(Math.hypot(x-z.cx,y-z.cy)<z.r)return z;}else if(x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h){if(z.kind==='water'&&B.zones.some(f=>(f.kind==='ford'||f.kind==='bridge')&&x>=f.x&&x<=f.x+f.w&&y>=f.y&&y<=f.y+f.h))continue;return z;}}return null;}

// ---------- 군대 만들기 ----------
function buildArmies(){
  const s=B.spec,maxMen=Math.max(armyMen(s.att),armyMen(s.def));
  B.fig=s.hunt?10:Math.max(10,Math.ceil(maxMen/MAX_FIG/10)*10);/* 사냥: 짐승 한 마리 = 병사 그림 하나 */
  ensureMorale(s);
  B.sides=[s.att,s.def].map((d,i)=>{const allyOffs=new Set((d.allies||[]).flatMap(a=>a.officers||[]));const offs=[...(d.officers||[]),...allyOffs].filter(o=>o.status==='active');
    const passive=new Set();const skillList=[];for(const o of offs)for(const k of effSkills(o)){if(!SKILLS[k]||SKILLS[k].kind!=='battle')continue;if(SKILLS[k].active)skillList.push({o,k,ally:allyOffs.has(o)});else passive.add(k);}
    const cd={};for(const x of skillList)cd[x.o.id+':'+x.k]=6;// 싸움이 시작되고 6초 뒤부터 쓸 수 있다
    return {i,nation:d.nation,color:NATIONS[d.nation].color,dark:NATIONS[d.nation].dark,officers:[...(d.officers||[]),...allyOffs],train:d.train||50,start:0,men:armyMen(d),rally:0,
      morale:d.morale,moraleWhy:d.moraleWhy||[],passive,skillList,cd,food:d.food!=null?d.food:null,starve:false};});
  [s.att,s.def].forEach((d0,side)=>{for(const d of [d0,...(d0.allies||[])])armySquads(d,side,d!==d0);
    B.sides[side].start=B.units.filter(u=>u.side===side).length;
  });
  buildGear();if(B.sea)seaArmies();
}
// 한 무리의 병사를 분대로 나누어 세운다 (late: 싸움 도중에 닿은 원군 · latearmy.js)
function armySquads(d,side,ally,late){const s=B.spec;{
    const units=unitsOf(d.nation);const order=Object.keys(d.troops).filter(k=>d.troops[k]>0&&UT[k]);
    // 병과마다 분대로 나누기
    const groups=[];
    // 그 고을의 부대 편성을 따른다 (부대마다 따로, 큰 부대는 다시 나눔)
    const rg=!ally&&!late&&s.region&&typeof squadsOf==='function'&&s.region.owner===d.nation&&s.region.troops?s.region:null;
    for(const k of order){const sl=rg?squadsOf(rg,k):(d.sq&&d.sq[k]&&d.sq[k].length&&typeof sqScale==='function'?sqScale(d.sq[k],d.troops[k]):null);const S=sl?sl.reduce((a,b)=>a+b.n,0):0;
      let parts0=S>0?sl.map(x=>({men:d.troops[k]*x.n/S,dr:x.d,c:x.c,h:x.h})):[{men:d.troops[k],dr:null}];
      // 병사 그림 둘보다 작은 부대는 앞 부대에 붙인다 (훈련도는 머릿수로 섞음)
      parts0=parts0.reduce((o,p)=>{const l=o[o.length-1];if(l&&p.men<B.fig*2){l.dr=(l.dr*l.men+p.dr*p.men)/Math.max(1,l.men+p.men);l.men+=p.men;}else o.push({...p});return o;},[]);
      for(const pt of parts0){let n=Math.max(1,Math.round(pt.men/B.fig));const parts=Math.ceil(n/SQ_MAX);for(let p=0;p<parts;p++){const c=Math.round(n/(parts-p));n-=c;groups.push({type:k,count:c,dr:pt.dr,c:pt.c,h:pt.h});}}}
    // 장수는 가장 큰 근접 분대부터 맡는다
    const offs=d.officers.filter(o=>o.status==='active');
    // 맡은 부대가 있는 장수는 자기 부대(그중 가장 큰 것)를 이끌고, 나머지 장수는 남은 큰 근접 분대부터
    const used=new Set();for(const o of offs){const mine=groups.filter(g=>g.c===o.id&&!g.general).sort((a,b)=>b.count-a.count);if(mine.length){mine[0].general=o;used.add(o.id);}}
    const lead=groups.filter(g=>!g.general).sort((a,b)=>(UT[b.type].cls==='archer'?0:b.count)-(UT[a.type].cls==='archer'?0:a.count));let li=0;
    offs.forEach(o=>{if(used.has(o.id))return;const g=lead[li++];if(g)g.general=o;else groups.push({type:Object.keys(units)[0],count:0,general:o});});
    const PS=B.sides[side].passive;
    for(const gq of groups){
      // 궁술·기마 특기는 병과의 성질을 바꾼다 (이 전투에서만)
      let ut=UT[gq.type];const cls=ut.cls;
      if(PS.has('archery')&&(cls==='archer'||cls==='hacav'))ut={...ut,range:Math.round(ut.range*1.15)};
      if(PS.has('horse')&&(cls==='cav'||cls==='hacav'))ut={...ut,spd:ut.spd*1.1,charge:(ut.charge||2.2)*1.2};
      // 고을 특수병: 병과의 능력을 바꾼다 / 부대 훈련도: 손발이 맞아 더 세게 치고 덜 흔들린다
      const spk=(d.elite||{})[gq.type],sp=spk&&typeof SPECIAL_TROOPS!=='undefined'&&SPECIAL_TROOPS[spk],dr=gq.dr!=null?gq.dr:((d.drill||{})[gq.type]||0);
      if(typeof techMods==='function'&&!NATIONS[d.nation]?.npc)ut=techMods(d.nation,ut);/* 대장간 개량 */
      if(typeof regionBattleMods==='function'&&!NATIONS[d.nation]?.npc&&G&&G.nations)ut=regionBattleMods(d.nation,ut,side);/* 명마·산성·추위 */
      if(typeof wSharpOn==='function'&&G&&G.nations&&wSharpOn(d.nation))ut={...ut,atk:ut.atk*1.06};/* 방랑군 무기 손질 */
      if(sp){ut={...ut};for(const m in sp.mod){if(m==='morale')continue;if(m==='charge')ut.charge=(ut.charge||2.2)*sp.mod[m];else if(ut[m]!=null)ut[m]*=sp.mod[m];}}
      const sq={id:++B.sqid,side,nation:d.nation,ally,train:d.train||B.sides[side].train,type:gq.type,ut,units:[],formation:UT[gq.type].cls==='archer'||UT[gq.type].cls==='hacav'?'loose':'line',x:0,y:0,tx:null,ty:null,dir:side?Math.PI:0,
        order:'hold',target:null,morale:0,routed:false,general:null,fire:false,shootT:0,lostSince:0,init:0,flankT:0,boostT:0,alertT:0,layoutN:0,aimSq:null,aiNext:0};
      const pool=unitSprites(d.nation,gq.type);
      for(let i=0;i<gq.count;i++)addUnit(sq,pool[i%pool.length],false);
      if(gq.general){const o=gq.general;const u=addUnit(sq,o.sprite,true);u.officer=o;sq.general=u;}
      // 처음 사기: 군대 사기(훈련·군량·연승·특기…) + 이 분대 장수의 인망
      sq.init=sq.units.length;sq.morale=clampN((ally&&d.morale!=null?d.morale:B.sides[side].morale)+(sq.general?(sq.general.officer.stats.cha+crownDig(sq.general.officer)-60)*.1:-3)+rnd(-4,4),10,98);
      sq.base=sq.morale;
      sq.dmgMul=(PS.has('archery')&&(cls==='archer'||cls==='hacav')?1.15:1)*(1+dr/350);
      if(dr||sp){sq.morale=clampN(sq.morale+dr/12+(sp&&sp.mod.morale||0),10,99);sq.base=sq.morale;}sq.elite=sp?sp:null;sq.drill=dr;
      {const co=gq.c&&offs.find(o=>o.id===gq.c);if(co&&typeof cmdBonus==='function'){const cb=cmdBonus(co,gq.h);sq.dmgMul*=1+cb.atk;sq.morale=clampN(sq.morale+cb.mor,10,99);sq.base=sq.morale;sq.cmdO=co;sq.breath=gq.h||0;}}/* 맡은 지휘관이 함께 싸우면: 통솔·호흡 보너스 */
      {const sw=sq.general&&swornFight(sq.general.officer,offs);if(sw){sq.dmgMul*=1+sw.atk;sq.morale=clampN(sq.morale+sw.mor,10,99);sq.base=sq.morale;}}/* 의형제와 함께 */if(sq.general&&opiOn(sq.general.officer))sq.dmgMul*=1.2;/* 아편 기운 */
        sq.iron=!!(sq.general&&hasSkill(sq.general.officer,'iron'));
      if(s.siege&&side===0&&(cls==='inf'||cls==='spear'||cls==='shield')&&!ut.range&&!UT[gq.type].beast)sq.ladN=Math.min(3,1+Math.floor(gq.count/12));/* 공성: 근접 보병은 사다리를 메고 간다 */
      sq.name=(sq.general?sq.general.officer.name+' ':sq.cmdO?sq.cmdO.name+' 휘하 ':'')+(sp?sp.icon:'')+(sq.units.some(u=>!u.isGen)?sq.ut.name+(UT[gq.type].beast?' 무리':'대'):'친위대');
      if(sq.units.length)B.squads.push(sq);
    }}
}
// ---------- 공성병기·배 ----------
// 끌고 온 병기와 배를 전장에 세운다. 쓸 수 없는 것(들판의 충차, 강 없는 곳의 배)은 뒤에 남겨 두었다가 그대로 돌려받는다.
function buildGear(){
  [B.spec.att,B.spec.def].forEach((d,side)=>{
    const g=d.gear||{},S=B.sides[side];S.gearAll={...g};S.gearUsed={};S.machines=[];
    for(const k in g){const G0=GEAR[k];let n=g[k]||0;if(!G0||n<=0)continue;
      if(B.sea&&(G0.kind!=='ship'||k==='transport'))continue;if(G0.kind==='ship'){if(!B.river)continue;if(k==='transport'){if(side===0)buildBridges(Math.min(3,n));continue;}}
      if((k==='ram'||k==='ladder')&&!(B.fort&&side===0))continue;
      n=Math.min(n,6);S.gearUsed[k]=n;
      for(let i=0;i<n;i++)makeMachine(side,k,i+1);}
  });
}
function makeMachine(side,k,no){
  const G0=GEAR[k];
  const ut={name:G0.name,cls:G0.kind,gear:k,hp:G0.hp,atk:0,def:G0.def,spd:G0.spd||0,range:G0.range||0,rcd:G0.rcd||3,armor:G0.armor||0,burn:G0.burn||1,minRange:G0.minRange||0,crew:G0.crew||0,power:0};
  const sq={id:++B.sqid,side,type:k,ut,units:[],formation:'line',x:0,y:0,tx:null,ty:null,dir:side?Math.PI:0,order:'hold',target:null,morale:100,routed:false,general:null,fire:false,shootT:0,
    lostSince:0,init:1,flankT:0,boostT:0,alertT:0,layoutN:0,aimSq:null,aiNext:0,machine:k,ship:G0.kind==='ship',wallSeg:null,name:`${G0.name} ${no}`,dmgMul:G0.kind==='ship'&&B.sides[side].passive.has('navy')?1.25:(k==='catapult'||k==='ballista')?powderMul((side?B.spec.def:B.spec.att).nation):1};
  const u={id:++B.uid,side,sq,sprite:null,isGen:false,type:k,x:0,y:0,hp:G0.hp,mhp:G0.hp,dead:false,fled:false,target:null,atkT:rnd(0,1),rcdT:rnd(1,3),anim:null,walk:0,
    facing:side?-1:1,fy:1,hitT:0,fallT:0,kbx:0,kby:0,sway:SWAY0,searchT:0,size:G0.size,mounted:false,pose:0,moving:false,chargeOK:false,vx:0,vy:0,spd:0,
    machine:k,ship:G0.kind==='ship',burst:0,burstT:0,burstTg:null};
  sq.units.push(u);B.units.push(u);B.squads.push(sq);B.sides[side].machines.push(u);return sq;
}
// 배다리: 공격군의 수송선을 강에 줄지어 묶어 건널 길을 낸다 (여울을 피해 놓는다)
function buildBridges(n){
  const rv=B.river;const cands=[.38,.66,.12,.9,.5].map(f=>BH*f).filter(y=>!B.crossings.some(c=>Math.abs(c.y-y)<170));
  for(let i=0;i<n&&i<cands.length;i++){const y=cands[i];
    const zone={kind:'bridge',x:rv.x-rv.hw,y:y-35,w:rv.hw*2,h:70,mul:.6,name:'배다리'};B.zones.unshift(zone);
    const cr={y,h:70,kind:'bridge'};B.crossings.push(cr);
    B.bridges.push({y,hp:260,mhp:260,side:0,dead:false,zone,cr,hitT:0});}
}
function breakBridge(b){
  if(b.dead)return;b.dead=true;B.zones=B.zones.filter(z=>z!==b.zone);B.crossings=B.crossings.filter(c=>c!==b.cr);
  const rv=B.river;addText(rv.x,b.y-50,'배다리가 끊어졌다!','#fff','#1d4f7a',1.4);B.shake=.3;sfxBattle('crash');
  for(let i=0;i<8;i++)B.fx.push({k:'dust',x:rv.x+rnd(-rv.hw,rv.hw),y:b.y+rnd(-20,20),t:-Math.random()*.3,dur:.5,size:rnd(40,70)});
  // 다리 위에 있던 병사는 물에 빠진다
  for(const u of B.units){if(u.dead||u.fled||u.ship||u.sq.ut.water)continue;if(Math.abs(u.x-rv.x)<rv.hw&&Math.abs(u.y-b.y)<40){if(Math.random()<.35){die(u,null);addText(u.x,u.y-40,'풍덩!','#fff','#1d4f7a',.7);}}}
}
const crossingAt=y=>{let best=null;for(const c of B.crossings)if(Math.abs(y-c.y)<c.h/2&&(!best||Math.abs(y-c.y)<Math.abs(y-best.y)))best=c;return best;};
// 강을 건너야 하는 길이면 가장 알맞은 여울·배다리로 돌아가는 길잡이 (눈싸움에는 없던 것)
function riverWaypoint(u,gx,gy){
  const rv=B.river;if(!rv||u.ship||u.sq.ut.water)return null;
  const rx=rv.x,hw=rv.hw,band=hw+4;
  const su=u.x<rx?-1:1,sg=gx<rx?-1:1;
  if(Math.abs(u.x-rx)<band){// 물 위(여울·다리)에 있다: 건너편 둑까지 곧장
    const c=crossingAt(u.y);if(!c)return null;
    if(Math.abs(gx-rx)<band&&crossingAt(gy)===c)return null;
    return {x:rx+sg*(hw+40),y:clampN(gy,c.y-c.h/2+12,c.y+c.h/2-12)};}
  if(su===sg)return null;
  let best=null,bd=1e9;for(const c of B.crossings){const d=Math.abs(u.y-c.y)+Math.abs(gy-c.y);if(d<bd){bd=d;best=c;}}
  if(!best)return null;
  const ey=clampN(u.y,best.y-best.h/2+14,best.y+best.h/2-14),nearX=rx+su*(hw+28);
  if(Math.hypot(u.x-nearX,u.y-ey)>46)return {x:nearX,y:ey};
  return {x:rx-su*(hw+40),y:ey};
}
// 깊은 물에 들어간 병사(밀려서라도)는 가까운 둑으로 나온다
function riverFix(u){
  const rv=B.river;if(!rv||u.ship||u.sq.ut.water)return;
  if(Math.abs(u.x-rv.x)<rv.hw&&!crossingAt(u.y)){u.x=u.x<rv.x?rv.x-rv.hw-1:rv.x+rv.hw+1;}
}
const inWaterZone=(x,y)=>{const z=zoneAt(x,y);return z&&(z.kind==='water'||z.kind==='ford'||z.kind==='bridge')?z.kind:null;};
function addUnit(sq,sprite,isGen){
  const ut=sq.ut,o=null;const mounted=isMounted(sprite);
  const u={id:++B.uid,side:sq.side,sq,sprite,isGen,type:sq.type,x:0,y:0,hp:0,mhp:0,dead:false,fled:false,target:null,atkT:rnd(0,1),rcdT:rnd(0,2),
    anim:null,walk:Math.random()*4,facing:sq.side?-1:1,fy:1,hitT:0,fallT:0,kbx:0,kby:0,sway:SWAY0,searchT:Math.random()*.3,size:(mounted?78:64)*(isGen?1.2:1),
    mounted,pose:0,moving:false,lastHitBy:null,chargeOK:true,vx:0,vy:0,spd:0};
  if(isGen){u.hp=u.mhp=0;}else{u.hp=u.mhp=ut.hp;}
  sq.units.push(u);B.units.push(u);return u;
}
function genStats(u){const s=u.officer.stats;u.hero=hasSkill(u.officer,'hero');u.mhp=u.hp=(60+ST(u.officer,'war')*.9)*(u.hero?1.5:1);u.size=u.mounted?84:70;}

// ---------- 분대 진형 ----------
const FORMATIONS={line:'횡대',square:'방진',wedge:'쐐기',loose:'산개'};
// 분대가 차지하는 폭(옆)·깊이(앞뒤): 줄 세우기·집결에서 서로 겹치지 않게 쓴다
function sqSpan(q){const n=Math.max(1,aliveUnits(q).filter(u=>!u.isGen).length),sp=q.machine?90:q.ut.cls==='cav'||q.ut.cls==='hacav'?50:33,f=q.formation||'line';
  if(q.machine)return {w:n*sp,d:sp};if(f==='wedge'){const rows=Math.ceil(Math.sqrt(n));return {w:(2*rows-1)*sp,d:rows*sp*.95};}
  const cols=f==='square'?Math.ceil(Math.sqrt(n)):Math.ceil(Math.sqrt(n*3.2)),rows=Math.ceil(n/cols),s=f==='loose'?sp*1.7:sp;return {w:cols*s,d:rows*s*.95};}
const sqWidth=q=>sqSpan(q).w,sqDepth=q=>sqSpan(q).d;
function slotOffsets(n,form,sp){
  const out=[];if(n<=0)return out;
  if(form==='wedge'){let row=0,placed=0;while(placed<n){const k=Math.min(2*row+1,n-placed);for(let i=0;i<k;i++)out.push({f:(i-(k-1)/2)*sp,d:row*sp*.95});placed+=k;row++;}
    const md=out.reduce((a,o)=>Math.max(a,o.d),0);for(const o of out)o.d-=md/2;return out;}
  const cols=form==='square'?Math.ceil(Math.sqrt(n)):Math.ceil(Math.sqrt(n*3.2));const rows=Math.ceil(n/cols);const s=form==='loose'?sp*1.7:sp;
  for(let i=0;i<n;i++){const r=Math.floor(i/cols),c=i%cols,inRow=r===rows-1?n-r*cols:cols;out.push({f:(c-(inRow-1)/2)*s,d:(r-(rows-1)/2)*s*.95});}
  return out;
}
function layoutSquad(sq){
  let alive=sq.units.filter(u=>!u.dead&&!u.fled&&!u.desert);if(!alive.length)alive=sq.units.filter(u=>!u.dead&&!u.fled);const sp=sq.ut.cls==='cav'||sq.ut.cls==='hacav'?50:33;// 칸 간격은 몸 크기보다 조금 넓게
  const gen=alive.find(u=>u.isGen),rest=alive.filter(u=>!u.isGen);
  const offs=slotOffsets(rest.length,sq.formation,sp);
  // 지금 자리와 가까운 순으로 칸을 다시 나눠 덜 섞이게
  const c=Math.cos(sq.dir),s=Math.sin(sq.dir);
  /* 좌우(f)로 줄을 나누고, 같은 줄 안에서는 앞뒤(d)도 지금 자리 순서대로 — 전엔 좌우만 맞춰 앞사람이 뒷자리를 받아 거꾸로 걸어가곤 했다 */
  const lat=u=>(u.y-sq.y)*c-(u.x-sq.x)*s,dep=u=>-((u.x-sq.x)*c+(u.y-sq.y)*s);
  rest.sort((a,b)=>lat(a)-lat(b));offs.sort((a,b)=>a.f-b.f||a.d-b.d);
  for(let i=0;i<offs.length;){let j=i;while(j<offs.length&&Math.abs(offs[j].f-offs[i].f)<1)j++;rest.slice(i,j).sort((a,b)=>dep(a)-dep(b)).forEach((u,k)=>{u.slot=offs[i+k];});i=j;}
  rest.forEach(u=>{if(!u.slot)u.slot={f:0,d:0};});
  // 장수는 분대 바로 뒤에서 지휘한다 (곁의 분대 사기를 북돋움)
  if(gen)gen.slot={f:0,d:offs.reduce((a,o)=>Math.max(a,o.d),0)+sp*1.1};
  sq.layoutN=sq.units.reduce((n,u)=>n+(!u.dead&&!u.fled?1:0),0);sq.layDir=sq.dir;
}
function slotPos(sq,u){const c=Math.cos(sq.dir),s=Math.sin(sq.dir);const o=u.slot||{f:0,d:0};
  // d: 뒤쪽이 +, f: 앞을 볼 때 오른쪽
  return {x:sq.x-s*o.f-c*o.d,y:sq.y+c*o.f-s*o.d};}
function squadCenter(sq){let x=0,y=0,n=0;for(const u of sq.units)if(!u.dead&&!u.fled&&!u.desert){x+=u.x;y+=u.y;n++;}if(!n)for(const u of sq.units)if(!u.dead&&!u.fled){x+=u.x;y+=u.y;n++;}/* 도망병은 뺀다 */return n?{x:x/n,y:y/n,n}:{x:sq.x,y:sq.y,n:0};}
const aliveUnits=sq=>sq.units.filter(u=>!u.dead&&!u.fled);

// ---------- 배치 ----------
function deployZone(side){
  if(side===1&&B.fort){const f=B.fort;return {x:f.cx-f.hw*.62,y:f.cy-f.hh*.6,w:f.hw*1.4,h:f.hh*1.2,fort:true};}
  const w=BW*.27;return side===0?{x:90,y:B.yMin+40,w,h:B.yMax-B.yMin-80}:{x:BW-90-w,y:B.yMin+40,w,h:B.yMax-B.yMin-80};
}
function autoDeploy(side){
  if(B.sea)return seaDeploy(side);
  const z=deployZone(side),all=B.squads.filter(q=>q.side===side);
  // 배는 강 위: 공격군은 북쪽 끝, 수비군은 남쪽 끝에서 띄운다
  const ships=all.filter(q=>q.ship);
  ships.forEach((q,i)=>{const rv=B.river;q.dir=side?-Math.PI/2:Math.PI/2;q.x=rv.x+((i%2)?30:-30);q.y=side?BH-110-i*130:110+i*130;clampDeploy(q,z);snapSquad(q);});
  const sqs=all.filter(q=>!q.ship);
  if(z.fort){fortDeploy(sqs);return;}
  const dir=side?Math.PI:0;const front=side?z.x+z.w*.25:z.x+z.w*.78,mid=side?z.x+z.w*.55:z.x+z.w*.48,back=side?z.x+z.w*.85:z.x+z.w*.18;
  const lanes={front:[],mid:[],flank:[],back:[]};
  for(const q of sqs){const c=q.ut.cls;(c==='archer'||c==='hacav'&&!B.fort?lanes.mid:c==='cav'?lanes.flank:c==='support'||q.machine?lanes.back:lanes.front).push(q);}
  if(B.fort&&side===1){lanes.front.push(...lanes.flank);lanes.flank=[];}
  const cy=z.y+z.h/2;
  const place=(list,x,spread)=>{const n=list.length;list.forEach((q,i)=>{q.dir=dir;q.x=x;q.y=cy+(i-(n-1)/2)*spread;q.formation=q.ut.cls==='archer'?'loose':q.formation;});};
  const sp=(list,h)=>Math.min(h/Math.max(1,list.length),260);
  place(lanes.front,front,sp(lanes.front,z.h));place(lanes.mid,mid,sp(lanes.mid,z.h));place(lanes.back,back,sp(lanes.back,z.h*.6));
  lanes.flank.forEach((q,i)=>{q.dir=dir;q.x=front+(side?40:-40);q.y=i%2?z.y+z.h*.08+Math.floor(i/2)*150:z.y+z.h*.92-Math.floor(i/2)*150;});
  if(B.fort&&side===1){for(const q of lanes.mid){q.x=Math.min(q.x,B.fort.cx-B.fort.hw*.25);}}
  for(const q of sqs){clampDeploy(q,z);snapSquad(q);}
}
// 성 안 배치: 마름모 안쪽 격자에 궁병을 성벽 가까이, 근접병은 그 뒤, 기수·북병은 가운데
function fortDeploy(sqs){
  const f=B.fort,pts=[];
  for(let y=f.cy-f.hh*.55;y<=f.cy+f.hh*.55;y+=95)for(let x=f.cx-f.hw*.7;x<=f.cx+f.hw*.7;x+=150){if(Math.abs(x-f.cx)/f.hw+Math.abs(y-f.cy)/f.hh<.72)pts.push({x,y});}
  pts.sort((a,b)=>a.x-b.x||Math.abs(a.y-f.cy)-Math.abs(b.y-f.cy));
  const men=sqs.filter(q=>!q.machine);
  const order=[...men.filter(q=>q.ut.range),...men.filter(q=>!q.ut.range&&q.ut.cls!=='support'),...men.filter(q=>q.ut.cls==='support')];
  order.forEach((q,i)=>{const p=pts[Math.min(i,pts.length-1)]||{x:f.cx,y:f.cy};q.x=p.x;q.y=p.y;q.dir=Math.PI;q.formation='square';snapSquad(q);});
  // 연노는 서쪽 두 성벽 바로 안쪽에 고루, 투석기는 그 뒤 가운데에
  const mach=sqs.filter(q=>q.machine),isB=q=>q.machine==='ballista'||q.machine==='hwacha',bal=mach.filter(isB),cat=mach.filter(q=>!isB(q));
  const P=f.pts;
  bal.forEach((q,i)=>{const e=i%2?0:3,a=P[e],b=P[(e+1)%4];const t=(Math.floor(i/2)+.5)/Math.ceil(bal.length/2)*.8+.1;
    const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;q.x=x+(f.cx-x)*.2;q.y=y+(f.cy-y)*.2;q.dir=Math.PI;snapSquad(q);});
  cat.forEach((q,i)=>{q.x=f.cx-f.hw*.15+i*40;q.y=f.cy+(i-(cat.length-1)/2)*110;q.dir=Math.PI;snapSquad(q);});
}
function snapSquad(q){layoutSquad(q);for(const u of aliveUnits(q)){const p=slotPos(q,u);u.x=p.x;u.y=clampN(p.y,B.yMin,B.yMax);if(u.isGen&&!u.mhp)genStats(u);
  // 수비군은 성벽 안쪽으로
  if(B.fort&&q.side===1&&B.phase!=='fight'){const f=B.fort,k=Math.abs(u.x-f.cx)/f.hw+Math.abs(u.y-f.cy)/f.hh;if(k>.86){u.x=f.cx+(u.x-f.cx)*.86/k;u.y=f.cy+(u.y-f.cy)*.86/k;}}}}

// ---------- 전투 시작 ----------
// ---------- 지휘 범위: 내 등급에 맞게 ----------
// 왕·이 고을 태수·총대장(이 싸움에서 가장 높은 장수)이면 우리 분대 모두를 부리고,
// 그 밖의 장수는 내 장수 분대와 내게 딸린 분대만 부린다 (나머지는 총대장이 알아서 지휘)
function cmdScope(){if(B._scope)return B._scope;const me=typeof meOf==='function'?meOf():null;
  const gens=B.squads.filter(q=>q.side===B.player&&q.general).map(q=>q.general),myG=me&&gens.find(g=>g.officer===me),r=B.spec&&B.spec.region;
  let all=true,why=myG?'총대장':'총지휘',chief=null;
  const score=o=>{let v=(o.king?1000:0)+(r&&r.governor===o.id?500:0)+(o.merit||0)/10+ST(o,'lead')/10;try{const rk=rankOf(o),rs=ranksOf(o.nation);if(rk)v+=(rs.length-rankTier(o))*20;}catch(e){}return v;};
  if(gens.length)chief=gens.map(g=>g.officer).sort((a,b)=>score(b)-score(a))[0];
  // 왕이 함께 싸우면 왕이 총대장 — 태수라도 왕 아래에서는 자기 분대만
  if(myG&&gens.length>1){if(me.king)why='왕';else if(gens.some(g=>g.officer.king)){all=false;why='장수';}else if(r&&r.governor===me.id)why='태수';else if(chief===me)why='총대장';else{all=false;why='장수';}}
  const troops=B.squads.filter(q=>q.side===B.player&&!q.general);gens.forEach(g=>{g.sq.cmdBy=g.officer;});troops.forEach((q,i)=>{q.cmdBy=gens.length?gens[i%gens.length].officer:null;});
  if(B.spec&&B.spec.sim){all=true;why='총지휘';}/* 모의 전투: 모든 분대를 지휘 */
  B._scope={all,why,me,chief};return B._scope;}
// 함께 하기에서 한 편을 둘 이상이 나누어 지휘하는 중인가 (B.cos = 지휘하는 사람들, q.own = 그 분대를 맡은 자리 · mpbattle.js)
const coOn=()=>!!(B&&B.cos&&B.cos.filter(c=>c.side===B.player).length>1);
function canCmd(q){if(!B||!q||q.side!==B.player)return false;if(q.ally&&!B.spec.allyCmd)return false;if(B.cos)return q.own===mpbMe();const sc=cmdScope();return sc.all||q.cmdBy===sc.me;}
const canPick=q=>B.phase!=='fight'&&!coOn()||canCmd(q);// 배치 중에는 우리 분대 모두 (나누어 지휘할 때는 내 몫만)
function notMine(q){const c=squadCenter(q);if(coOn()){addText(c.x,c.y-70,q.own>=0?`이 분대는 ${mpbNick(q.own)} 님이 지휘합니다`:'이 분대는 컴퓨터가 지휘합니다','#fff','#334',1.1);return;}const sc=cmdScope();addText(c.x,c.y-70,`이 분대는 총대장 ${sc.chief?sc.chief.name:''}이(가) 지휘합니다`,'#fff','#334',1.1);}
function startFight(){
  if(B.phase!=='deploy')return;B.phase='fight';B.time=0;
  if(!B.watch&&!B.spec.duelMode){B._scope=null;const sc=cmdScope(),n=B.squads.filter(q=>q.side===B.player&&canCmd(q)).length;
    B.scopeMsg=coOn()?`🤝 함께 지휘: 내 분대 ${n}개 — 나머지는 ${mpbMates()} 님이 지휘합니다`:sc.all?`${sc.why==='왕'?'👑':sc.why==='태수'?'🏯':'🚩'} ${sc.why}: 우리 분대를 모두 부립니다 — 분대를 클릭·끌기로 고르고 오른쪽 클릭 (Q 전체 · 장수 조종 중엔 Shift+클릭)`:`🎖 장수: 내 분대 ${n}개만 부립니다 — 나머지는 총대장 ${sc.chief?sc.chief.name:''}이(가) 지휘합니다`;
    addText(BW/2,BH*.3+60,B.scopeMsg,'#fff6d0','#3d4a2a',4.5);}
  if(!B.watch&&typeof sfx==='function'){sfx('warcry',{gap:.5,vol:1.3});if(typeof sfxBattle==='function')sfxBattle('drum');}
  for(const q of B.squads){q.tx=null;q.order='hold';q.hx=q.x;q.hy=q.y;}
  for(const u of B.units)if(u.isGen&&!u.mhp)genStats(u);
  if(!B.spec.duelMode){addText(BW/2,BH*.3,B.spec.hunt?'사냥 시작!':'전투 시작!','#fff3c4','#7a3b13',2);sfxBattle('horn');}
  if(B.spec.hunt)addText(BW/2,BH*.3+50,`${HUNT_LIMIT/60|0}분 ${HUNT_LIMIT%60}초 안에 많이 잡으세요 — 사슴·토끼는 사람이 다가오면 달아납니다. 활과 말이 좋습니다`,'#fff6d0','#3d4a2a',5);
  UI.battleHud(true);
  // 처음엔 장수를 직접 조종하는 상태로: 내 장수, 없으면 내가 부릴 수 있는 첫 장수
  if(!B.watch&&!B.autoPlayer){const sc=cmdScope(),me=typeof meOf==='function'?meOf():null;
    const gs=B.squads.filter(q=>q.side===B.player&&q.general&&!q.general.dead&&!q.general.fled&&canCmd(q)).map(q=>q.general);
    const g=gs.find(x=>x.officer===me)||gs.find(x=>sc.all||x.officer===sc.me);if(g)takeControl(g.officer);}
}

// ---------- 공간 격자 (주변 유닛 빨리 찾기) ----------
const GW=Math.ceil(BW/CELL)+2,GH=Math.ceil(BH/CELL)+2;let GRID=null;
function buildGrid(){
  if(!GRID){GRID=new Array(GW*GH);for(let i=0;i<GRID.length;i++)GRID[i]=[];}
  for(const c of GRID)c.length=0;
  for(const u of B.units){if(u.dead||u.fled)continue;const cx=clampN(Math.floor(u.x/CELL)+1,0,GW-1),cy=clampN(Math.floor(u.y/CELL)+1,0,GH-1);GRID[cy*GW+cx].push(u);}
}
function forNear(x,y,r,fn){
  const x0=clampN(Math.floor((x-r)/CELL)+1,0,GW-1),x1=clampN(Math.floor((x+r)/CELL)+1,0,GW-1),y0=clampN(Math.floor((y-r)/CELL)+1,0,GH-1),y1=clampN(Math.floor((y+r)/CELL)+1,0,GH-1);
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){const c=GRID[cy*GW+cx];for(let i=0;i<c.length;i++)if(fn(c[i])===false)return;}
}
function nearestEnemy(u,r,filter){let best=null,bd=r*r;
  forNear(u.x,u.y,r,o=>{if(o.side===u.side||o.dead||o.fled||o.ship)return;if(filter&&!filter(o))return;const d=(o.x-u.x)**2+(o.y-u.y)**2;if(d<bd){bd=d;best=o;}});return best;}

// ---------- 갱신 ----------
function battleUpdate(rdt){
  if(!B||B.phase==='loading')return;
  let dt=Math.min(.05,rdt)*(B.paused?0:B.speed);
  if(B.hitStop>0&&dt>0){B.hitStop-=Math.min(.05,rdt);dt*=.08;}// 멈칫: 벤 순간 잠깐 느려진다
  updFx(dt);
  if(B.phase==='end'&&B.endFx)endFxTick(Math.min(.05,rdt));
  if(B.phase!=='fight'||dt<=0)return;
  if(B.duel){fieldDuelTick(dt);return;}/* 전장 일기토: 둘러선 병사들은 지켜보고 두 장수만 겨룬다 */
  B.time+=dt;if(!B.watch)duelAiTick();if(typeof warcryTick==='function')warcryTick();if(B.spec.hunt)preyTick(dt);
  for(const S of B.sides)for(const k in S.cd)if(S.cd[k]>0)S.cd[k]-=dt;// 특기 재사용 시간
  B.ccd=B.ccd||{};for(const k in B.ccd)if(B.ccd[k]>0)B.ccd[k]-=dt;// 총돌격·집결 재사용 시간
  // 작은 걸음으로 나눠 계산 (빠르게 돌려도 충돌이 튀지 않게)
  const steps=Math.ceil(dt/.034);const h=dt/steps;
  for(let s=0;s<steps;s++){
    buildGrid();
    // 사기를 북돋는 장수·기수·북병 자리와 양쪽 남은 수 (분대마다 다시 세지 않도록)
    B.aliveCnt=[0,0];B.auras=[[],[]];
    for(const u of B.units){if(u.dead||u.fled||u.machine)continue;B.aliveCnt[u.side]++;if(u.sq.routed)continue;
      if(u.isGen)B.auras[u.side].push({x:u.x,y:u.y,r:300,v:.6+u.officer.stats.lead/90});
      else if(u.sq.ut.aura&&u.id%3===0)B.auras[u.side].push({x:u.x,y:u.y,r:240,v:.5+u.sq.ut.aura*.6});}
    for(const side of [0,1]){B.aiT[side]-=h;if(B.aiT[side]>0)continue;
      if(side!==B.player||B.autoPlayer||B.watch){B.aiT[side]=B.dif.react*(side===B.player?.6:1)+rnd(0,.3);aiCommand(side);}
      else{B.aiT[side]=.7;const sc=cmdScope();if(!sc.all||B.squads.some(q=>q.ally&&!canCmd(q)))aiCommand(side,q=>!canCmd(q)||(engageOn(q)&&idleSquad(q)));else aiCommand(side,q=>engageOn(q)&&idleSquad(q));if(!B.spec.allyCmd)aiSkills(side,x=>x.ally);}}// 자율 교전: 명령 없이 서 있는 우리 분대는 알아서 싸운다
    for(const q of B.squads)updSquad(q,h);
    if(B.tactic&&B.phase==='fight')tacticTick();
    for(const u of B.units)if(!u.dead&&!u.fled){const ax=u.x,ay=u.y;updUnit(u,h);u.ix=u.x-ax;u.iy=u.y-ay;}
    giveWay(h);// 서 있는 아군이 길을 비켜 준다 (giveway.js)
    collide(h);
    updArrows(h);updStones(h);updFires(h);
  }
  if(B.ctrl&&(B.ctrl.dead||B.ctrl.fled))releaseControl(`${B.ctrl.officer.name}이(가) 쓰러져 직접 조종이 풀렸습니다`);
  B.sndT=(B.sndT||0)-dt;if(B.sndT<=0){B.sndT=.45;battleSound();}
  // 군량: 싸움이 길어질수록 병과에 맞춰 줄어든다 (8분 = 약 한 달 치). 떨어지면 그 군대의 사기가 계속 꺾인다
  B.foodT=(B.foodT||0)-dt;if(B.foodT<=0){B.foodT=1;for(const s of [0,1]){const S=B.sides[s];if(S.food==null)continue;
    const tr={};for(const u of B.units)if(u.side===s&&!u.dead&&!u.fled&&!u.machine&&!u.isGen)tr[u.sq.type]=(tr[u.sq.type]||0)+B.fig;
    S.food=Math.max(0,S.food-foodUse(tr)/TIME_LIMIT*(1+omB(s,'eat')));
    if(S.food<=0&&!S.starve){S.starve=true;const c=B.squads.find(q=>q.side===s&&aliveUnits(q).length);if(c){const p=squadCenter(c);addText(p.x,p.y-90,'군량이 떨어졌다!','#ffd0c4','#7a1d12',1.6);}}}}
  B.endT-=dt;if(B.endT<=0){B.endT=.5;checkBattleEnd();}
}
// 자율 교전 대상: 대기 중이고, 플레이어가 "정지(H)"로 세워 두지 않았고, 마지막 명령 뒤 5초가 지난 분대 (직접 조종 중인 장수를 따르는 분대는 빼고)
function idleSquad(q){if(q.stay||q.order!=='hold')return false;if(B.ctrl&&q.general===B.ctrl&&q.follow)return false;return B.time-(q.manualT==null?-99:q.manualT)>5&&B.time>3;}
// 전장의 소리: 맞붙은 병사 수에 따라 웅성임·칼 소리·함성·비명·말발굽·북
function battleSound(){if(typeof sfx!=='function')return;
  if(B.paused){battleAmbience(0);return;}
  let eng=0,cav=0;for(const u of B.units){if(u.dead||u.fled||u.machine)continue;if(u.target&&!u.target.dead)eng++;if(u.mounted&&u.moving&&u.spd>60)cav++;}
  const lv=Math.min(1,eng/50);battleAmbience(.12+lv*.88);
  const n=Math.min(4,Math.ceil(eng/12));for(let i=0;i<n;i++)setTimeout(()=>{if(B&&B.phase==='fight')sfx('clash',{gap:.04,vol:.45+Math.random()*.5});},Math.random()*430);
  if(eng>6&&Math.random()<.12+lv*.3)sfx('shout',{gap:2.2,vol:.65+lv*.7});
  if(eng>2&&Math.random()<.25+lv*.4)sfx('hit',{gap:.15,vol:.5+lv*.5});
  // 분대가 처음 맞붙을 때 큰 함성 (분대마다 한 번, 12초 뒤 다시)
  for(const q of B.squads){if(q.routed||q.machine)continue;const fighting=q.units.some(u=>!u.dead&&u.target&&!u.target.dead);if(fighting&&!q.inMelee&&B.time-(q.cryT||-99)>12){q.cryT=B.time;sfx('warcry',{gap:1.4,vol:q.side===B.player?1:.8});}q.inMelee=fighting;}
  // 쓰러지는 소리: 이번에 쓰러진 만큼 (한 번에 셋까지) 비명과 쿵
  const dn=B.deathN||0,nd=dn-(B.deathSeen||0);if(nd>0){for(let i=0;i<Math.min(3,nd);i++)setTimeout(()=>{if(!B)return;sfx(Math.random()<.45?'cry':'fall',{gap:.09,vol:.65+Math.random()*.4});},Math.random()*400);B.deathSeen=dn;}
  if(cav>4&&Math.random()<.5)sfx('hooves',{gap:1.1,vol:.6+Math.min(.6,cav/30)});
  const adv=B.squads.some(q=>!q.routed&&(q.order==='attack'||q.order==='move')&&aliveUnits(q).length);if(adv&&eng<20)sfx('march',{gap:3.2,vol:.7});}
// ---------- 장수 직접 조종 ----------
// C 또는 장수 단추: 그 장수를 직접 움직인다. WASD 또는 빈 곳 클릭 = 이동, 적 클릭 = 내 분대에 공격 명령.
// 가까이 온 적은 장수가 알아서 벤다. 1~4 = 그 장수의 특기, E = 전군 돌격, Z = 전군 집결, X = 내 분대 따라오기 켬/끔, Esc = 풀기
function takeControl(o){
  if(!B||B.watch)return;{const gu=B.units.find(u=>u.isGen&&u.officer===o);if(gu&&gu.sq.ally&&!B.spec.allyCmd){addText(gu.x,gu.y-84,`${o.name}은(는) 동맹군 장수입니다 — 동맹군이 알아서 싸웁니다`,'#fff','#334',1.2);return;}}
  if(B.phase!=='fight'){addText(B.cam.x,B.cam.y,'전투가 시작된 뒤에 장수를 직접 움직일 수 있습니다','#fff','#334',1.2);return;}
  const g=o?genUnitOf(o):null;
  if(!g||g.dead||g.fled){addText(B.cam.x,B.cam.y,'움직일 수 있는 장수가 없습니다','#fff','#334',1.2);return;}
  if(B.ctrl===g){releaseControl();return;}
  {const sc=cmdScope();if(!sc.all&&o!==sc.me){addText(g.x,g.y-84,`${o.name}은(는) 총대장 ${sc.chief?sc.chief.name:''}의 지휘를 받습니다`,'#fff','#334',1.2);return;}}
  B.ctrl=g;B.ctrlTo=null;B.ctrlAtk=null;B.camFree=B.camHold=false;g.target=null;g.sq.follow=true;B.sel=new Set([g.sq]);B.cam.x=g.x;B.cam.y=g.y;if(B.cam.z<1.8)B.cam.z=2.2;
  addText(g.x,g.y-84,`${o.name}: 내가 앞장선다!`,'#fff6d0','#7a5b13',1.4);
  UI.battleSel&&UI.battleSel();UI.battleSkillsTick&&UI.battleSkillsTick();
}
function releaseControl(msg){if(!B||!B.ctrl)return;const g=B.ctrl;B.ctrl=null;B.ctrlTo=null;B.ctrlAtk=null;
  if(g.sq&&g.sq.order==='move'&&g.sq.follow)issue(g.sq,'hold');
  if(msg)addText(B.cam.x,B.cam.y-40,msg,'#fff','#334',1.4);
  UI.battleSel&&UI.battleSel();UI.battleSkillsTick&&UI.battleSkillsTick();}
// ---------- 직접 베기: 조종 중 F 또는 가까운 적 클릭 ----------
// 앞쪽 부채꼴 안의 적을 최대 3명까지 한 번에 벤다. 맞히면 피해 숫자·베기 궤적·타격음·짧은 멈칫(히트스톱)·화면 흔들림.
// 1.3초 안에 이어서 맞히면 연타가 쌓여 위력이 붙는다 (최대 +90%)
function ctrlStrike(aim){const g=B.ctrl;if(!g||g.dead||g.fled||B.phase!=='fight')return;if((g.strikeT||0)>B.time)return;
  g.strikeT=B.time+.42;const q=g.sq,reach=(q.ut.reach||30)+48;
  let ax=aim?aim.x-g.x:(BI.hover?bWorld(BI.hover).x-g.x:g.facing),ay=aim?aim.y-g.y:(BI.hover?bWorld(BI.hover).y-g.y:0);
  if(!aim){const ne=nearestEnemy(g,reach+30);if(ne){ax=ne.x-g.x;ay=ne.y-g.y;}}
  const al=Math.hypot(ax,ay)||1;ax/=al;ay/=al;g.facing=ax>=0?1:-1;
  const foes=B.units.filter(t=>t.side!==g.side&&!t.dead&&!t.fled&&!t.machine);
  const hits=foes.map(t=>{const dx=t.x-g.x,dy=t.y-g.y,d=Math.hypot(dx,dy);return {t,d,dot:(dx*ax+dy*ay)/(d||1)};}).filter(o=>o.d<=reach+(o.t.mounted?10:0)&&(o.dot>.15||o.d<26)).sort((a,b)=>a.d-b.d).slice(0,3);
  g.anim={row:1,t:0,dur:.32,hitAt:9,done:true};
  B.slashes=B.slashes||[];B.slashes.push({x:g.x,y:g.y-26,a:Math.atan2(ay,ax),r:reach*.9,t0:performance.now(),hit:hits.length>0});
  if(!hits.length){g.combo=0;if(typeof sfx==='function')sfx('click');return;}
  g.combo=(g.lastHitT&&B.time-g.lastHitT<1.3?(g.combo||0):0)+1;g.lastHitT=B.time;const cm=1+Math.min(6,g.combo-1)*.15;
  const side=B.sides[g.side],base=(3+ST(g.officer,'war')/25)*opiAtk(g.officer)*(g.hero?1.6:1)*(.8+(g.sq.train||side.train)/250)*moraleMul(q.morale)*cm;
  for(const o of hits){const t=o.t,def=t.isGen?3.5:t.sq.ut.def;const dmg=base*rnd(.9,1.15)*10/(10+def*3)*1.25;damage(t,dmg,g,false);
    const dd=o.d||1;t.kbx=(t.kbx||0)+(t.x-g.x)/dd*150;t.kby=(t.kby||0)+(t.y-g.y)/dd*150;t.hitT=B.time;
    addText(t.x,t.y-(t.size||60)*.7,String(Math.max(1,Math.round(dmg*10))),g.combo>=3?'#ffd54a':'#fff',t.dead?'#8f1f1b':'#00000099',.7);
    if(t.sq&&!t.sq.routed)t.sq.morale=Math.max(0,t.sq.morale-(t.dead?1.2:.4));}
  if(g.combo>=2)addText(g.x,g.y-96,`${g.combo}연타!${g.combo>=4?' 🔥':''}`,'#ffe9a8','#7a3b13',.8);
  B.hitStop=Math.max(B.hitStop||0,hits.some(o=>o.t.dead)?.075:.045);B.shake=Math.max(B.shake||0,.1+Math.min(.12,g.combo*.02));
  if(typeof sfx==='function'){sfx('hit',{vol:1.2});if(hits.some(o=>o.t.dead))sfx('fall',{gap:.1});}if(Math.random()<.5)sfxBattle('clash');}
// 조종 중인 장수의 분대: 따라오기 ↔ 그 자리 지키기
function ctrlFollow(){if(!B.ctrl)return;const q=B.ctrl.sq;q.follow=!q.follow;if(!q.follow)issue(q,'hold');addText(B.ctrl.x,B.ctrl.y-84,q.follow?'따라오너라!':'그 자리를 지켜라!','#fff6d0','#7a5b13',1.2);}
function ctrlCycle(){const gs=B.squads.filter(q=>q.side===B.player&&q.general&&!q.general.dead&&!q.general.fled&&(!coOn()||canCmd(q))).map(q=>q.general);if(!gs.length)return;
  const i=gs.indexOf(B.ctrl);takeControl(gs[(i+1)%gs.length].officer);}
function ctrlUnit(u,dt){
  const q=u.sq;let vx=0,vy=0;const K=BI.keys;
  /* 장수 걸음: WASD (화살표는 화면 이동. A는 짧게 누르면 공격 명령이라, 0.2초 넘게 누르고 있을 때만 걷는다) */const aHeld=K.has('KeyA')&&performance.now()-(BI.aDown||0)>200;
  if(K.has('KeyW'))vy-=1;if(K.has('KeyS'))vy+=1;if(K.has('WalkL')||aHeld)vx-=1;if(K.has('KeyD'))vx+=1;
  if(vx||vy)B.camHold=false;if(vx||vy||(B.ctrlTo||B.ctrlAtk)&&B.sel.has(q)&&!B.camHold)B.camFree=false;// 장수가 움직이면 화면이 다시 장수를 따라간다
  /* WASD를 누르면 이동·공격 명령은 풀린다 */if(vx||vy){B.ctrlTo=null;B.ctrlAtk=null;}
  // 공격은 병사와 같게: 적을 누르거나 A+클릭 = 그 적(분대)을 쫓아가 싸움 · A+빈 곳 = 가는 길에 만나는 적과 싸우며 그리로 · 서 있을 때는 손 닿는 적과 저절로 싸움
  const A=B.ctrlAtk,reachOf=t=>(q.ut.reach||30)+(t.mounted?8:0)+(t.machine?t.size*.3:0);
  if(A&&A.sq&&(A.sq.routed||!aliveUnits(A.sq).some(t=>!t.fled)))B.ctrlAtk=null;
  if(u.target&&(u.target.dead||u.target.fled))u.target=null;
  if(vx||vy)u.target=null;
  else if(u.searchT<=0){u.searchT=.2;const C=B.ctrlAtk;
    if(C&&C.sq){let best=null,bd=1e9;for(const t of aliveUnits(C.sq)){if(t.fled)continue;const d=Math.hypot(t.x-u.x,t.y-u.y);if(d<bd){bd=d;best=t;}}u.target=best;}
    else if(C)u.target=nearestEnemy(u,260);
    else u.target=B.ctrlTo?null:nearestEnemy(u,(q.ut.reach||30)+40);}
  if(u.target){const t=u.target,d=Math.hypot(t.x-u.x,t.y-u.y);
    if(d<=reachOf(t)+6){u.facing=t.x>=u.x?1:-1;if(u.atkT<=0)meleeAttack(u,t);applyKB(u,dt);u.moving=false;return;}
    if(B.ctrlAtk){vx=(t.x-u.x)/d;vy=(t.y-u.y)/d;}}
  if(!vx&&!vy){const C=B.ctrlAtk;
    if(C&&!C.sq){const dx=C.x-u.x,dy=C.y-u.y,d=Math.hypot(dx,dy);if(d<14)B.ctrlAtk=null;else{vx=dx/d;vy=dy/d;}}
    else if(B.ctrlTo){const dx=B.ctrlTo.x-u.x,dy=B.ctrlTo.y-u.y,d=Math.hypot(dx,dy);if(d<8)B.ctrlTo=null;else{vx=dx/d;vy=dy/d;}}}
  const ox=u.x,oy=u.y;
  if(vx||vy){const l=Math.hypot(vx,vy),sp=unitSpeed(u)*zoneMulXY(u.x,u.y,q);u.x+=vx/l*sp*dt;u.y+=vy/l*sp*dt;
    if(Math.abs(vx)>.3)u.facing=vx>0?1:-1;if(Math.abs(vy)>.35)u.fy=vy>0?1:-1;}
  applyKB(u,dt);
  u.x=clampN(u.x,10,BW-10);u.y=clampN(u.y,B.yMin,B.yMax);if(B.river)riverFix(u);
  const mv=Math.hypot(u.x-ox,u.y-oy);u.moving=mv>1e-3;u.spd=dt>0?mv/dt:0;if(u.moving)u.walk+=mv*.06*(u.mounted?.75:1);
}
// 전군 돌격: 모든 분대가 가장 가까운 적 분대를 친다 · 전군 집결: 모든 분대가 조종 중인 장수(없으면 화면 가운데) 곁으로
function cmdReady(k){B.ccd=B.ccd||{};if(B.ccd[k]>0){addText(B.cam.x,B.cam.y,`${{charge:'총돌격',gather:'집결'}[k]}: ${Math.ceil(B.ccd[k])}초 뒤 사용 가능`,'#fff','#334',1.2);return false;}B.ccd[k]=CMD_CD[k];return true;}
function allCharge(){if(!cmdReady('charge'))return;const foes=B.squads.filter(q=>q.side!==B.player&&!q.routed&&aliveUnits(q).length&&!q.ship);if(!foes.length)return;let n=0;
  for(const q of B.squads){if(q.side!==B.player||q.routed||!aliveUnits(q).length||q.ship||!canCmd(q))continue;const c=squadCenter(q);
    const t=foes.map(f=>({f,d:Math.hypot(squadCenter(f).x-c.x,squadCenter(f).y-c.y)})).sort((a,b)=>a.d-b.d)[0].f;
    if(q.machine==='ram'||q.machine==='catapult')continue;issue(q,'attack',0,0,t);q.manualT=B.time;q.stay=false;n++;}
  const g=B.ctrl&&!B.ctrl.dead?B.ctrl:null;addText(g?g.x:B.cam.x,(g?g.y:B.cam.y)-84,`${g?g.officer.name+': ':''}전군, 돌격하라!`,'#fff6d0','#8f1f1b',1.5);sfxBattle('horn');if(typeof sfx==='function'){sfx('warcry',{gap:.5,vol:1.3});sfx('shout',{gap:.5,vol:1.1});}UI.battleSel();}
function allGather(){if(!cmdReady('gather'))return;const g=B.ctrl&&!B.ctrl.dead?B.ctrl:null;const p=g?{x:g.x,y:g.y}:{x:B.cam.x,y:B.cam.y};
  const qs=B.squads.filter(q=>q.side===B.player&&!q.routed&&aliveUnits(q).length&&!q.ship&&q!==(g&&g.sq)&&canCmd(q));
  if(qs.length){// 적 무리 쪽을 앞으로: 장수보다 조금 앞에 앞줄, 그 뒤에 궁병, 양옆에 기병 — 분대 폭만큼 떨어져 겹치지 않게
    const foes=B.squads.filter(q=>q.side!==B.player&&!q.routed&&aliveUnits(q).length);let fx=B.player===0?BW:0,fy=p.y;
    if(foes.length){fx=0;fy=0;for(const f of foes){const c=squadCenter(f);fx+=c.x;fy+=c.y;}fx/=foes.length;fy/=foes.length;}
    let dx=fx-p.x,dy=fy-p.y;const dl=Math.hypot(dx,dy)||1;dx/=dl;dy/=dl;const px=-dy,py=dx;
    for(const q of qs)if(!q.machine&&!q.keepF&&q.formation!=='square'){q.formation='square';layoutSquad(q);}// 모일 때는 방진으로 뭉쳐 자리를 덜 차지한다
    const front=qs.filter(q=>!q.machine&&(SQ_GRP(q)==='inf'||SQ_GRP(q)==='pole'));const base=front.length?front:qs;
    const L=base.reduce((a,q)=>a+sqWidth(q),0)+24*(base.length-1),cx=p.x+dx*90,cy=p.y+dy*90;
    const slots=lineSlots(qs,{x:cx-px*L/2,y:cy-py*L/2},{x:cx+px*L/2,y:cy+py*L/2});
    for(const s0 of slots){const q=s0.q;issue(q,'move',s0.x,s0.y);q.dir=s0.dir;q.manualT=B.time;q.manualMove=true;q.stay=false;orderPing(s0.x,s0.y,'move');}}
  addText(p.x,p.y-84,`${g?g.officer.name+': ':''}모두 내 곁으로 모여라!${qs.some(q=>!q.keepF)?' (방진)':''}`,'#fff6d0','#244f7a',1.5);sfxBattle('drum');UI.battleSel();}
// 진격 명령을 받을 분대: 장수를 조종 중이면 (따라오는 내 분대를 뺀) 우리 분대 모두, 아니면 고른 분대 (없으면 모두)
function advanceSquads(){const mine=B.squads.filter(q=>q.side===B.player&&!q.routed&&aliveUnits(q).length&&!q.ship&&q.machine!=='ram'&&q.machine!=='catapult'&&canCmd(q));
  if(B.ctrl&&!B.ctrl.dead){const sel=mine.filter(q=>B.sel.has(q)&&q!==B.ctrl.sq);if(sel.length)return B.sel.has(B.ctrl.sq)&&mine.includes(B.ctrl.sq)?sel.concat([B.ctrl.sq]):sel;return mine.filter(q=>!(q===B.ctrl.sq&&q.follow));}const sel=mine.filter(q=>B.sel.has(q));return sel.length?sel:mine;}
// 진격: 그 지점으로 가되, 가는 길에 가까운 적을 만나면 싸운다 (적을 누르면 모두 그 적을 친다)
function advanceOrder(w,p,qs){qs=qs||advanceSquads();if(!qs.length)return;const g=B.ctrl&&!B.ctrl.dead?B.ctrl:null;
  const eu=unitAt(w,1-B.player),enq=eu?eu.sq:p?squadAt(p,1-B.player):null;
  if(enq){for(const q of qs){issue(q,'attack',0,0,enq);q.manualT=B.time;q.stay=false;}const tc=squadCenter(enq);orderPing(tc.x,tc.y,'attack');
    addText(g?g.x:tc.x,(g?g.y:tc.y)-84,`${g?g.officer.name+': ':''}모두 저놈들을 쳐라!`,'#fff6d0','#8f1f1b',1.4);}
  else{/* 찍은 곳으로 모여 간다 (흩어져 있으면 찍은 곳을 가운데로 대형을 새로 짬) */const gp=groupSlots(qs,w);
    qs.forEach((q,i)=>{const c=gp.cs[i],t=gp.pts[i],tx=t.x,ty=t.y;q.x=c.x;q.y=c.y;issue(q,'move',tx,ty);q.dir=gp.ang;layoutSquad(q);q.amove={x:tx,y:ty};q.manualT=B.time;q.stay=false;q.manualMove=false;ctrlJoin(q,t);});
    orderPing(w.x,w.y,'attack');addText(g?g.x:w.x,(g?g.y:w.y)-84,`${g?g.officer.name+': ':''}${qs.length>1?'모두 ':''}저곳으로 진격하라!`,'#fff6d0','#8f1f1b',1.4);}
  sfxBattle('horn');if(typeof sfx==='function'){sfx('warcry',{gap:.6,vol:1.1});}UI.battleSel();}
// 진격 중인 분대: 가까운 적 분대를 만나면 치고, 끝나면 다시 목표로
function amoveTick(q,dt){const a=q.amove;if(!a||q.routed)return;q.amT=(q.amT||0)-dt;if(q.amT>0)return;q.amT=.4;
  if(q.order==='attack'&&q.target&&!q.target.routed&&aliveUnits(q.target).length)return;
  const c=squadCenter(q),reach=q.ut.range?q.ut.range*1.05:300;/* 공격 이동: 보이는 거리 안의 적을 친다 */const al=Math.hypot(a.x-c.x,a.y-c.y);let best=null,bd=reach;
  for(const f of B.squads){if(f.side===q.side||f.routed||!aliveUnits(f).length)continue;const fc=squadCenter(f),d=Math.hypot(fc.x-c.x,fc.y-c.y);if(d>140&&al>60&&(fc.x-c.x)*(a.x-c.x)+(fc.y-c.y)*(a.y-c.y)<.1*d*al)continue;/* 코앞이 아니면 가는 쪽의 적만 (뒤의 적에게 되돌아가지 않게) */if(d<bd){bd=d;best=f;}}
  if(best){issue(q,'attack',0,0,best);q.amove=a;return;}
  if(Math.hypot(a.x-c.x,a.y-c.y)<30){q.amove=null;return;}
  if(q.order!=='move'||q.tx==null){issue(q,'move',a.x,a.y);q.amove=a;}}
function updSquad(q,dt){
  const alive=aliveUnits(q);if(!alive.length)return;
  if(alive.length<q.layoutN*(fKeep(q)?.94:.85)||alive.length>q.layoutN||!q.machine&&!q.routed&&q.layDir!=null&&Math.cos(q.dir-q.layDir)<.6)layoutSquad(q);/* 바라보는 쪽이 크게 바뀌면 앞뒤 칸을 다시 나눈다 (앞줄이 되려고 뒤로 걷는 일이 없게) */
  q.flankT=Math.max(0,q.flankT-dt);q.boostT=Math.max(0,q.boostT-dt);q.alertT=Math.max(0,q.alertT-dt);
  if(q.chargeT>0)q.chargeT-=dt;if(q.confT>0){q.confT-=dt;if(q.confT<=0)orderResume(q);}if(q.guardT>0)q.guardT-=dt;if(q.drumT>0)q.drumT-=dt;if(q.slowT>0)q.slowT-=dt;if(q.volleyT>0)q.volleyT-=dt;if(q.lockT>0){q.lockT-=dt;if(q.lockT<=0){q.lockTo=null;orderResume(q);}else if(q.lockTo&&aliveUnits(q.lockTo).length){q.order='attack';q.target=q.lockTo;}}
  if(q.machine){updMachineSquad(q,dt);return;}
  // 사기: 장수·기수 곁에서 회복, 측면을 찔리면 떨어진다
  if(!q.routed){
    let regen=.35;
    const c=squadCenter(q);
    for(const a of B.auras[q.side]){const d=Math.hypot(a.x-c.x,a.y-c.y);if(d<a.r)regen=Math.max(regen,a.v);}
    // 맞붙어 싸우는 동안에는 회복이 더디고, 군 전체가 크게 꺾이면 모두 흔들린다
    const engaged=alive.some(u=>u.target&&!u.target.dead);if(engaged)regen*=.25;
    const S=B.sides[q.side],lost=1-B.aliveCnt[q.side]/Math.max(1,S.start);
    if(lost>.55)regen-=(lost-.55)*2.4;
    if(q.flankT>0)regen-=1.6;
    if(B.sides[q.side].starve)regen=Math.min(regen-.7,-.5);// 굶주린 군대는 장수 곁에서도 사기가 계속 떨어진다
    // 쉬면서 되찾는 사기는 그 군대의 본디 사기(q.base)까지. 격려·돌격으로 넘친 사기는 천천히 가라앉는다
    const base=q.base||70;
    if(regen>0)q.morale=q.morale<base?Math.min(base,q.morale+regen*dt):q.boostT>0||q.chargeT>0?q.morale:Math.max(base,q.morale-.5*dt);
    else q.morale=clampN(q.morale+regen*dt,0,100);
    winterMorale(q);if(q.morale<12&&B.time>3)routSquad(q);
    else moraleEffects(q,alive,dt);
  }else{
    q.morale=clampN(q.morale+.25*dt,0,100);
  }
  if(q.kf&&q.side===B.player)kfTick(q.kf);else if(q.keepF)keepFace(q);// 굳게 버티기 · 진영 유지 (keepform.js)
  if(q.amove&&q.side===B.player)amoveTick(q,dt);
  // 직접 조종하는 장수의 분대는 장수를 따라간다 (X로 끄고 켬 · 공격 명령 중에는 적을 쫓는다)
  if(B.ctrl&&q.general===B.ctrl&&q.follow&&!q.routed&&q.order!=='attack'&&!(q.lockT>0)&&!(q.confT>0)){const g=B.ctrl;const d=Math.hypot(g.x-q.x,g.y-q.y);
    if(d>70){q.order='move';q.tx=clampN(g.x,30,BW-30);q.ty=clampN(g.y,B.yMin,B.yMax);if(d>120)q.dir=Math.atan2(g.y-q.y,g.x-q.x);}}
  // 분대 깃점 이동: 걸음이 가장 느린 병사에 맞춰 함께 움직인다
  if(q.tx!=null&&!q.routed){
    const dx=q.tx-q.x,dy=q.ty-q.y,d=Math.hypot(dx,dy);
    let slow=0,n=0;for(const u of alive){const p=slotPos(q,u);if(!u.target&&!u.desert){slow+=Math.hypot(u.x-p.x,u.y-p.y);n++;}}
    const coh=n?slow/n:0;const sp=kfSpeed(q)*(fKeep(q)?keepPace(q,coh,alive):coh>90?.5:coh>55?.8:1)*(zoneMulXY(q.x,q.y,q));
    if(d<4){q.tx=null;if(q.order==='move')q.order='hold';if(q.manualMove){q.manualMove=false;q.manualT=B.time;}}// 직접 옮긴 분대는 닿은 뒤 5초 동안 자리를 지킨다
    else{const st=Math.min(d,sp*dt);q.x+=dx/d*st;q.y+=dy/d*st;}
  }
  // 공격 명령: 목표 분대를 따라간다
  if(q.order==='attack'&&q.target&&!q.routed){
    const tc=squadCenter(q.target);
    if(!tc.n||q.target.routed&&Math.random()<dt*.5){const c=squadCenter(q);q.order='hold';q.target=null;q.tx=null;q.x=c.x;q.y=c.y;/* 쫓던 자리로 계속 걸어가지 않게, 지금 선 자리에 */}
    else{const c=squadCenter(q);const d=Math.hypot(tc.x-c.x,tc.y-c.y);
      const ranged=q.ut.range&&q.ut.cls!=='cav';
      if(ranged){const want=q.ut.range*.82;if(d>want){q.tx=tc.x-(tc.x-c.x)/d*want;q.ty=tc.y-(tc.y-c.y)/d*want;}else q.tx=null;}
      else{q.tx=tc.x;q.ty=tc.y;}
      if(d>30)keepTurn(q,Math.atan2(tc.y-c.y,tc.x-c.x),dt);}
  }
  // 궁병 분대: 사거리 안의 적 분대를 고른다
  if(q.ut.range){q.shootT-=dt;if(q.shootT<=0){q.shootT=.6;q.aimSq=pickShootTarget(q);}}
}
// 사기가 높으면 기세를 올리고, 낮으면 흔들리다가 병사가 하나둘 달아난다. 혼란에 빠진 분대는 갈팡질팡한다.
function moraleEffects(q,alive,dt){if(B.spec.hunt&&q.ut.prey)return;
  const c=()=>squadCenter(q);
  if(q.morale>=85&&!q.hiMsg&&B.time>2){q.hiMsg=true;const p=c();addText(p.x,p.y-60,'사기 충천!','#e6fbff','#1d5a7a',1.1);}
  else if(q.morale<70)q.hiMsg=false;
  if(q.morale<35&&!q.loMsg&&B.time>3){q.loMsg=true;const p=c();addText(p.x,p.y-60,'흔들린다!','#ffe9c4','#7a4a12',1.1);}
  else if(q.morale>50)q.loMsg=false;
  if(q.morale<28&&B.time>5&&Math.random()<(28-q.morale)/28*.45*dt){
    const cand=alive.filter(u=>!u.isGen&&!u.desert&&!u.anim);
    if(cand.length>1){const u=cand[Math.floor(Math.random()*cand.length)];u.desert=true;u.target=null;
      if(B.time-(q.desertMsgT||-9)>4){q.desertMsgT=B.time;addText(u.x,u.y-46,'도망병!','#ffd0c4','#7a1d12',.9);}}}
  if(q.confT>0&&Math.random()<dt*2.2){const p=c();q.order='move';q.target=null;q.tx=clampN(p.x+rnd(-140,140),30,BW-30);q.ty=clampN(p.y+rnd(-140,140),B.yMin,B.yMax);}
}
function minSpeed(q){let m=1e9;for(const u of q.units)if(!u.dead&&!u.fled)m=Math.min(m,unitSpeed(u));return m===1e9?50:m;}
function unitSpeed(u){const ch=(u.sq.chargeT>0?1.4:1)*(u.sq.drumT>0?1.25:1)*(u.sq.slowT>0?.55:1);if(u.isGen)return (u.mounted?100:56)*ch*SPD_K;return u.sq.ut.spd*(B.weather.wet?.9:1)*ch*SPD_K;}
const SPD_K=1.15;// 전장 걸음 빠르기 (모든 병사·장수)
function zoneMulXY(x,y,q){if(q&&q.ship)return 1;const z=zoneAt(x,y);if(!z)return 1;if((z.kind==='paddy'||z.kind==='marsh')&&q&&(q.machine||q.ut.cls==='cav'||q.ut.cls==='hacav'))return z.mul*.75;if(z.kind==='water'&&q&&q.ut.water)return .5;if(q&&q.machine&&z.kind==='forest')return .45;if(z.kind==='forest'&&q&&(q.ut.cls==='cav'||q.ut.cls==='hacav'))return .5;return z.mul;}
function pickShootTarget(q){
  const c=squadCenter(q);let best=null,bd=1e9;const rng=q.ut.range*skyRng();
  const pref=q.order==='attack'&&q.target?q.target:null;
  for(const o of B.squads){if(o.side===q.side)continue;const oc=squadCenter(o);if(!oc.n)continue;const d=Math.hypot(oc.x-c.x,oc.y-c.y);
    if(d>rng+60)continue;let score=d-(o===pref?400:0)-(o.ut.cls==='archer'?40:0)+(o.routed?300:0);if(score<bd){bd=score;best=o;}}
  return best;
}
function routSquad(q){
  if(q.routed||q.machine||B.spec.hunt&&q.ut.prey)return;q.routed=true;q.order='retreat';q.target=null;q.tx=null;
  const c=squadCenter(q);addText(c.x,c.y-60,'궤주!','#ffd0c4','#7a1d12',1.2);
  for(const o of B.squads)if(o.side===q.side&&o!==q&&!o.routed){const oc=squadCenter(o);if(Math.hypot(oc.x-c.x,oc.y-c.y)<380)o.morale-=4;}
  for(const u of q.units){u.target=null;}
}
function rally(q){
  if(!q.routed&&q.morale>70)return false;q.routed=false;q.order='hold';q.morale=Math.max(q.morale,45);const c=squadCenter(q);q.x=c.x;q.y=c.y;q.tx=null;layoutSquad(q);
  q.boostT=3;addText(c.x,c.y-60,'재집결!','#e8ffd0','#2f5f17',1);return true;
}

// ---------- 유닛 ----------
// 이 적이 노리는 분대로 가는 쪽(앞 60도 남짓)에 있는가
function aheadOf(u,o,at){const tc=at._cT===B.time?at._c:(at._cT=B.time,at._c=squadCenter(at)),ax=tc.x-u.x,ay=tc.y-u.y,bx=o.x-u.x,by=o.y-u.y;return ax*bx+ay*by>.5*Math.hypot(ax,ay)*Math.hypot(bx,by);}
function updUnit(u,dt){
  const q=u.sq,ut=q.ut;
  if(u.machine){updMachine(u,dt);return;}
  u.hitT=Math.max(0,u.hitT-dt);u.atkT-=dt;u.rcdT-=dt;u.searchT-=dt;
  if(u.fallT>0){u.fallT-=dt;applyKB(u,dt);return;}
  const ox=u.x,oy=u.y;
  // 공격 동작 진행 (2행·4행), 정해진 프레임에서 판정
  if(u.anim){u.anim.t+=dt;const a=u.anim;
    if(!a.done&&a.t>=a.hitAt){a.done=true;a.fn&&a.fn();}
    if(a.t>=a.dur)u.anim=null;else{applyKB(u,dt);return;}}
  if(u.hitT>0){applyKB(u,dt);return;}
  if(u===B.ctrl){u.ctT=B.time;ctrlUnit(u,dt);return;}// 플레이어가 직접 움직이는 장수
  const sp=unitSpeed(u)*zoneMulXY(u.x,u.y,q)*(B.ladders&&B.ladders.length?ladderSlow(u):1);
  let gx=null,gy=null,run=false;
  if(q.routed||q.order==='retreat'||u.desert){
    // 달아나기: 자기 쪽 가장자리로 (궤주한 분대, 퇴각 명령, 사기가 꺾여 도망치는 병사)
    gx=u.side===0?-80:BW+80;gy=u.y+(Math.random()-.5)*4;run=true;u.target=null;
    if(u.x<-30||u.x>BW+30){u.fled=true;return;}
  }else{
    const ranged=!!ut.range&&!u.isGen;
    // 가까이 붙은 적은 누구든 친다
    const threatR=(ut.reach||30)+26;
    if(u.target&&(u.target.dead||u.target.fled))u.target=null;
    if(u.searchT<=0&&!ut.prey){u.searchT=.25+Math.random()*.15;
      const near=nearestEnemy(u,threatR+6);
      if(fKeep(q))keepTarget(u,near,threatR,ranged);// 진영 유지: 제 칸에서 손 닿는 적만 친다
      else if(near)u.target=near;
      else if(!ranged||u.isGen){
        const engR=q.order==='attack'?280:q.order==='move'?70:150;const home=slotPos(q,u);const leash=q.order==='attack'?420:230;
        if(!u.target||Math.hypot(u.target.x-home.x,u.target.y-home.y)>leash||q.order==='attack'&&q.target&&u.target.sq!==q.target&&!aheadOf(u,u.target,q.target)){
          const at=q.order==='attack'&&q.target&&!q.target.routed?q.target:null,inL=o=>Math.hypot(o.x-home.x,o.y-home.y)<leash;
          /* 공격 명령: 찍은 적 분대를 먼저 노리고, 다른 적은 가는 길 앞을 막을 때만 친다 (전엔 뒤쪽의 가까운 적에게 되돌아갔다) */
          u.target=at?nearestEnemy(u,engR,o=>o.sq===at&&inL(o))||nearestEnemy(u,150,o=>aheadOf(u,o,at)&&inL(o)):nearestEnemy(u,engR,inL);}
        if(q.order==='move'&&u.target&&Math.hypot(u.target.x-u.x,u.target.y-u.y)>threatR+10)u.target=null;
      }else if(u.target&&Math.hypot(u.target.x-u.x,u.target.y-u.y)>threatR+20)u.target=null;}
    if(u.target){
      const t=u.target,d=Math.hypot(t.x-u.x,t.y-u.y),reach=(ut.reach||30)+(t.mounted?8:0)+(t.machine?t.size*.3:0);
      if(d<=reach+6){u.facing=t.x>=u.x?1:-1;if(u.atkT<=0)meleeAttack(u,t);gx=null;}
      else{gx=t.x;gy=t.y;run=ut.cls==='cav'&&d<260;
        /* 성 안의 적을 노리는데 성벽에 막히면: 벽을 치거나, 무너진 틈으로 돌아 들어간다 (전엔 벽에 붙어 화살만 맞다가 궤주했다) */
        if(B.fort&&u.side===0&&!ranged&&!u.isGen&&!t.machine){const seg=wallInWay(u,gx,gy);if(seg){run=false;const w=wallBlock(u,seg,dt);if(w){gx=w.x;gy=w.y;}else gx=null;}}
        if(gx!=null&&B.fort){const w=fortWaypoint(u,gx,gy);if(w){gx=w.x;gy=w.y;}}}
    }
    if(gx==null&&!u.target){
      // 사격
      if(ranged&&q.aimSq&&(q.order!=='move'||ut.cls==='hacav')&&u.rcdT<=0){
        const tg=pickVictim(q.aimSq,u);if(tg&&Math.hypot(tg.x-u.x,tg.y-u.y)<ut.range*skyRng()+30){shoot(u,tg);applyKB(u,dt);return;}}
      // 성벽 공격: 성 밖 공격군의 근접병이 벽에 막히면 벽을 친다
      const p=slotPos(q,u);gx=p.x;gy=p.y;
      if(B.fort&&u.side===0&&!ranged&&!u.isGen){const seg=wallInWay(u,gx,gy);if(seg){const w=wallBlock(u,seg,dt);if(w){gx=w.x;gy=w.y;}else gx=null;}}
      if(gx!=null&&B.fort){const w=fortWaypoint(u,gx,gy);if(w){gx=w.x;gy=w.y;}}
    }
    if(u.gvT>B.time&&gx!=null&&!u.target&&gwCanYield(u)){const w=gwStep(u);gx=w.x;gy=w.y;}// 지나가는 아군에게 길을 비킨다
    /* 수비군: 가까이 걸린 사다리를 밀어 넘어뜨린다 */
    if(!u.target&&u.side===1&&!ranged&&!u.isGen&&B.sls&&B.sls.length&&q.order!=='move'){const g=slPushGoal(u);if(g!==undefined){if(g){gx=g.x;gy=g.y;}else gx=null;}}
  }
  if(gx!=null&&B.river){const w=riverWaypoint(u,gx,gy);if(w){gx=w.x;gy=w.y;}}
  if(gx!=null){const dx=gx-u.x,dy=gy-u.y,d=Math.hypot(dx,dy);
    if(d>2){setEraMotionFacing(u,dx,dy);const s=Math.min(d,sp*(run?1.18:!u.target&&d>18?1.3:1)*dt);/* 제자리에서 처진 병사는 서둘러 따라붙는다 */u.x+=dx/d*s;u.y+=dy/d*s;
      if(Math.abs(dx)>d*.3)u.facing=dx>0?1:-1;if(Math.abs(dy)>d*.35)u.fy=dy>0?1:-1;}}
  else if(!u.target&&q.order!=='retreat'){u.facing=Math.cos(q.dir)>=0?1:-1;}
  applyKB(u,dt);
  if(u.y<B.yMin)u.y=B.yMin;if(u.y>B.yMax)u.y=B.yMax;
  if(!q.routed){if(u.x<10)u.x=10;if(u.x>BW-10)u.x=BW-10;}
  if(B.river)riverFix(u);
  const mv=Math.hypot(u.x-ox,u.y-oy);u.moving=mv>sp*dt*.25;u.spd=dt>0?mv/dt:0;
  if(u.moving)u.walk+=mv*.06*(u.mounted?.75:1);
  // 조준 흔들림 (눈싸움과 같은 규칙): 움직이면 커지고 서 있으면 가라앉는다
  const tg=u.moving?(run?SWAY_RUN:SWAY_WALK):0;u.sway=tg>u.sway?Math.min(tg,u.sway+dt*.8):Math.max(SWAY0,u.sway-dt*SWAY_SETTLE);
  if(!u.moving&&!u.target)u.chargeOK=true;
}
function applyKB(u,dt){if(u.kbx||u.kby){const k=Math.pow(.004,dt);u.x+=u.kbx*dt;u.y+=u.kby*dt;u.kbx*=k;u.kby*=k;if(Math.abs(u.kbx)+Math.abs(u.kby)<2){u.kbx=u.kby=0;}}}
function pickVictim(sq,u){const al=aliveUnits(sq);if(!al.length)return null;let best=null,bd=1e18;for(let i=0;i<4;i++){const o=al[Math.floor(Math.random()*al.length)];const d=(o.x-u.x)**2+(o.y-u.y)**2;if(d<bd){bd=d;best=o;}}return best;}

// ---------- 근접 공격 ----------
function meleeAttack(u,t){
  setEraMotionFacing(u,t.x-u.x,t.y-u.y);
  const ut=u.sq.ut,mo=u.sq.morale;u.atkT=(u.isGen?1:ut.cd)*rnd(.9,1.15)*(mo<35?1.2:mo>=80?.9:1)*(u.crowd>.5?1+.06*crowdMul(u):1);
  if(u.sq.confT>0&&Math.random()<.5){u.atkT=.4;return;}// 혼란: 제대로 치지 못한다
  // 기병 돌격: 빠르게 달려와 처음 부딪히면 즉시 큰 피해 + 넘어뜨림
  const charging=(ut.cls==='cav'||u.isGen&&u.mounted)&&u.chargeOK&&u.spd>unitSpeed(u)*.55;
  u.chargeOK=false;
  if(charging){hitMelee(u,t,true);u.anim={row:1,t:.3,dur:.5,hitAt:9,done:true};return;}
  u.anim={row:1,t:0,dur:.5,hitAt:.3,done:false,fn:()=>{if(!t.dead&&Math.hypot(t.x-u.x,t.y-u.y)<(ut.reach||30)+22+(t.machine?t.size*.3:0))hitMelee(u,t,false);}};
}
function hitMelee(u,t,charge){
  const a=u.sq.ut,d=t.sq.ut,side=B.sides[u.side];
  if(Math.random()<.25)sfxBattle('clash');
  let atk=u.isGen?(3+ST(u.officer,'war')/25)*opiAtk(u.officer)*(u.hero?1.6:1):a.atk,def=t.isGen?3.5:d.def;
  let mul=(.8+(u.sq.train||side.train)/250)*rnd(.8,1.2);
  const gen=u.sq.general;if(gen&&!gen.dead)mul*=1+gen.officer.stats.lead/600;if(!u.isGen&&keepIn(u))mul*=KEEP.atk;
  mul*=moraleMul(u.sq.morale)*(u.sq.dmgMul||1)*(u.sq.chargeT>0?1.25:1)*(u.sq.drumT>0?1.15:1);// 사기·특기
  if(side.passive.has('tactics')&&u.sq.formation==='wedge')mul*=1.15;if(t.sq.routed&&side.passive.has('pursuit'))mul*=1.5;
  const tCav=t.sq.ut.cls==='cav'||t.sq.ut.cls==='hacav'||t.mounted;
  if(a.vsCav&&tCav)mul*=a.vsCav;
  // 옆이나 뒤를 찌르면 더 아프고 사기가 꺾인다
  const behind=(u.x-t.x)*t.facing<-8&&!t.target&&!t.machine;
  if(behind){mul*=1.4;t.sq.flankT=2;t.sq.alertT=1.5;}
  // 강을 건너는 중에는 버티기 어렵다 (수군검병은 물에 익숙하다)
  if(B.river){const zt=d.water?null:inWaterZone(t.x,t.y),zu=a.water?null:inWaterZone(u.x,u.y);
    if(zt)mul*=zt==='bridge'?1.2:1.3;if(zu&&!side.passive.has('navy'))mul*=.8;}
  // 병기는 도끼로 부순다
  if(t.machine){mul*=u.type==='axe'||u.type==='heavy'?3:2;charge=false;}
  if(charge){
    const brace=d.vsCav&&!t.moving;// 서 있는 창병은 돌격을 받아낸다
    if(brace){mul*=.8;// 오히려 기병이 다친다
      damage(u,d.atk*d.vsCav*.7,t,false);addText(t.x,t.y-50,'창벽!','#ffffff','#244f7a',.8);}
    else{mul*=(a.charge||2.2)*(u.sq.chargeT>0?1.3:1);
      // 꽈당: 눈싸움의 '달리다 부딪히면 넘어짐'
      if(Math.random()<TRIP*(t.isGen?.3:1)*(d.cls==='shield'?.6:1)){t.fallT=FALL_T;t.anim=null;const dd=Math.hypot(t.x-u.x,t.y-u.y)||1;t.kbx+=(t.x-u.x)/dd*160;t.kby+=(t.y-u.y)/dd*160;if(Math.random()<.35)addText(t.x,t.y-46,'꽈당!','#ffffff','#5b4636',.8);}
      B.shake=Math.max(B.shake,.12);}
  }
  const dmg=atk*mul*10/(10+def*3)*.45;
  damage(t,dmg,u,behind);
}
function damage(t,dmg,src,flank){
  if(t.dead)return;
  // 성 안의 수비군은 방어도만큼 덜 다친다 (성가퀴·망루 엄호)
  if(B.fort&&t.side===1&&!t.machine&&inFort(t.x,t.y))dmg*=1-(B.spec.defense||0)/350;if(B.sls&&t.side===0&&!t.machine&&onSL(t))dmg*=1.1;if(t.sq.iron)dmg*=.8;if(src&&!flank)dmg*=keepDef(t,src);if(t.sq.guardT>0)dmg*=.6;if(!t.machine&&t.sq.formation==='square'&&B.sides[t.side].passive.has('tactics'))dmg*=.75;if(t.crowd>.5)dmg*=1+.07*crowdMul(t);t.hp-=dmg;t.sway=Math.max(t.sway,SWAY_HIT);
  if(src)t.lastHitBy=src;
  if(t.hp<=0){die(t,src);return;}
  if(t.machine){t.hitT=.12;return;}
  if(!t.isGen&&!t.anim&&t.fallT<=0&&Math.random()<.5)t.hitT=.2;
}
function die(u,src){B.deathN=(B.deathN||0)+1;
  if(u.machine){u.dead=true;u.hp=0;u.anim=null;u.deadT=B.time;
    addText(u.x,u.y-u.size*.6,u.ship?`${u.sq.ut.name} 침몰!`:`${u.sq.ut.name} 파괴!`,'#fff',u.ship?'#1d4f7a':'#5b4636',1.2);B.shake=Math.max(B.shake,.25);sfxBattle('crash');
    for(let i=0;i<6;i++)B.fx.push({k:'dust',x:u.x+rnd(-40,40),y:u.y+rnd(-15,15),t:-Math.random()*.3,dur:.5,size:rnd(50,80)});
    for(const o of B.squads)if(o.side===u.side&&!o.machine)o.morale-=2;
    return;}
  u.dead=true;u.hp=0;u.anim=null;u.target=null;u.pose=Math.random()<.25?6:2;u.deadT=B.time;
  const q=u.sq;q.morale-=Math.max(1.1,68/Math.max(6,q.init))*(q.routed?.3:1)*(q.iron?.6:1)*(B.fort&&u.side===0?.7:1);/* 공성군은 희생을 각오한다 */// 한 명 쓰러질 때 분대 사기 (반을 잃으면 약 −34)
  if(src&&src.sq)src.sq.morale=Math.min(100,src.sq.morale+.15);
  // 일기당천: 장수가 적을 벨 때마다 둘레의 적이 겁을 먹는다
  if(src&&src.hero&&!src.dead){for(const o of B.squads){if(o.side!==u.side||o.machine)continue;const oc=squadCenter(o);if(Math.hypot(oc.x-u.x,oc.y-u.y)<260)o.morale-=3;}
    if(Math.random()<.15)addText(src.x,src.y-70,'일기당천!','#fff','#8f1f1b',.8);}
  if(u.isGen){
    addText(u.x,u.y-70,`${u.officer.name} 쓰러짐!`,'#fff','#8f1f1b',1.6);B.shake=.35;sfxBattle('gen');
    for(const o of B.squads)if(o.side===u.side)o.morale-=o===q?25:10;
    for(const o of B.squads)if(o.side!==u.side)o.morale=Math.min(100,o.morale+8);
    swornRage(u);u.officerFate=pickFate(u);
  }
}
function pickFate(u){const r=Math.random();return r<.35?'dead':r<.75?'injured':'captured';}

// ---------- 사격 ----------
function shoot(u,t){
  setEraMotionFacing(u,t.x-u.x,t.y-u.y);
  const ut=u.sq.ut,fire=u.sq.fire&&FIRE_IDS.has(u.sprite)&&!B.weather.wet;
  u.rcdT=ut.rcd*(fire?1.3:1)*rnd(.9,1.15);u.facing=t.x>=u.x?1:-1;if(ut.gun){gunShoot(u,t);return;}
  u.anim={row:fire?3:1,t:0,dur:.55,hitAt:.33,done:false,fn:()=>{
    if(t.dead)return;
    // 과녁이 움직이는 방향을 앞질러 겨눈다 (컴퓨터는 레벨이 높을수록 정확)
    const d=Math.hypot(t.x-u.x,t.y-u.y),T=d/ut.vel+.25;
    const lead=u.side===B.player&&!B.autoPlayer?.8:1-B.dif.aim*3;
    let tx=t.x+(t.vx||0)*T*lead,ty=t.y+(t.vy||0)*T*lead;
    const err=(u.sway+B.dif.aim*(u.side===B.player?.6:1)+(isNight()?.02:0))*d;
    tx+=gauss()*err*.6;ty+=gauss()*err*.6;
    // 바람을 거슬러 겨누기 (반쯤만)
    tx-=B.weather.wx*T*T*.25;ty-=B.weather.wy*T*T*.25;
    const z0=30,vx=(tx-u.x)/T,vy=(ty-u.y)/T,vz=(.5*GRAV*T*T-z0)/T;
    B.arrows.push({x:u.x+u.facing*10,y:u.y,z:z0,vx,vy,vz,side:u.side,dmg:ut.adm*(u.sq.dmgMul||1)*(u.sq.machine?1:moraleMul(u.sq.morale))*(u.sq.volleyT>0?1.3:1),pierce:!!ut.pierce,fire,src:u,t:0,sx:u.x});
    if(B.arrows.length%6===0)sfxBattle('bow');
  }};
}
const gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)*2;
function updArrows(dt){
  for(const a of B.arrows){
    a.vx+=B.weather.wx*dt;a.vy+=B.weather.wy*dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.vz-=GRAV*dt;a.z+=a.vz*dt;a.t+=dt;
    if(a.z<(a.bolt?60:40)&&(a.vz<0||a.bolt)){let hit=null,hd=1e9;
      forNear(a.x,a.y,70,o=>{if(o.side===a.side||o.dead||o.fled||o===a.last)return;const r=o.machine?o.size*.3:o.mounted?18:14;const d=(o.x-a.x)**2+(o.y-a.y)**2;if(d<r*r&&d<hd){hd=d;hit=o;}});
      if(hit){arrowHit(a,hit);
        // 연노 화살은 꿰뚫고 계속 날아간다
        if(a.pn>0&&!hit.machine){a.pn--;a.dmg*=.6;a.last=hit;}else{a.dead=true;continue;}}}
    if(a.z<=0&&a.gun){a.dead=true;if(Math.random()<.5)B.fx.push({k:'powderImpact',x:a.x,y:a.y,t:0,dur:.3,size:24});}
    else if(a.z<=0){a.dead=true;if(B.grounds.length>500)B.grounds.shift();B.grounds.push({x:a.x,y:a.y,ang:Math.atan2(a.vy-a.vz*.3,a.vx),t:0,flip:a.vx<0,big:a.bolt});
      B.fx.push({k:a.src?.machine==='hwacha'?'powderImpact':'dust',x:a.x,y:a.y,t:0,dur:.4,size:40});
      const br=bridgeAt(a.x,a.y);
      if(br&&br.side!==a.side){br.hp-=a.fire?7:.6;br.hitT=B.time;if(br.hp<=0)breakBridge(br);}
      else if(a.fire&&Math.random()<fireP(.45)&&!inWaterZone(a.x,a.y))addFire(a.x,a.y);}
    if(a.x<-50||a.x>BW+50||a.y<-50||a.y>BH+50)a.dead=true;
  }
  B.arrows=B.arrows.filter(a=>!a.dead);
}
function bridgeAt(x,y){const rv=B.river;if(!rv)return null;for(const b of B.bridges)if(!b.dead&&Math.abs(x-rv.x)<rv.hw+10&&Math.abs(y-b.y)<38)return b;return null;}
function arrowHit(a,t){
  const tu=t.sq.ut;
  if(t.machine){// 병기·배: 나무라 불에 약하고, 연노 화살은 판자도 뚫는다
    let dmg=a.dmg*rnd(.8,1.2)*(a.fire?tu.burn*1.4:1)*(1-tu.armor*(a.bolt?.35:1))*(a.bolt&&t.ship?1.6:1);
    damage(t,dmg*.55*10/(10+tu.def*1.2),a.src,false);if(a.fire&&Math.random()<fireP(.25))t.burnT=Math.max(t.burnT||0,3);return;}
  let dmg=a.dmg*(a.fire?(windy()?1.4:1.25):1)*rnd(.8,1.2);
  if(B.river&&!tu.water&&inWaterZone(t.x,t.y))dmg*=1.25;// 물 건너는 중에는 방패를 제대로 못 든다
  if(!a.pierce&&tu.armor&&!t.isGen)dmg*=1-tu.armor;
  if(t.isGen)dmg*=.6;
  // 정면에서 날아온 화살은 방패가 막는다
  if(tu.block&&!t.isGen&&Math.sign(a.vx)!==t.facing)dmg*=1-tu.block;
  const z=zoneAt(t.x,t.y);if(z&&z.cover)dmg*=z.cover;
  if(B.fort&&inFort(t.x,t.y)&&!inFort(a.sx,a.y))dmg*=.5;// 성벽 뒤
  if(B.fort&&t.side===0&&!inFort(t.x,t.y)&&a.src&&inFort(a.src.x,a.src.y))dmg*=.5;/* 공성군은 큰 방패·나무 가림막을 앞세우고 다가간다 */
  if(a.gun)gunFear(t);
  damage(t,dmg*.55*10/(10+(t.isGen?2:tu.def)*1.2),a.src,false);
  t.sq.morale-=B.fort&&t.side===0?.04:.08;t.sq.alertT=.6;/* 공성군은 화살을 각오하고 왔다 */
}
function addFire(x,y){B.fires.push({x,y,t:0,dur:rnd(4,6),r:30});}
function updFires(dt){
  for(const f of B.fires){f.t+=dt;if(Math.random()<dt*2)forNear(f.x,f.y,f.r,o=>{if(!o.dead&&!o.fled&&Math.hypot(o.x-f.x,o.y-f.y)<f.r){if(o.ship)return;const pw=f.pow||1;if(o.machine){damage(o,.9*pw*o.sq.ut.burn*2,null,false);o.burnT=Math.max(o.burnT||0,2);return;}damage(o,.9*pw,null,false);o.sq.morale-=.3*pw;}});}
  B.fires=B.fires.filter(f=>f.t<f.dur);
}

// ---------- 성벽 ----------
// 성 밖에서 성 안의 목표로 가는 길이 성벽에 막혔는지
function wallInWay(u,gx,gy){
  if(!B.fort)return null;const ins=inFort(u.x,u.y),ing=inFort(gx,gy);if(ins===ing)return null;
  // 무너진 틈이 가까우면 그리로 간다
  const gap=nearestGap(u);if(gap&&Math.hypot(gap.x-u.x,gap.y-u.y)<(gap.sl||gap.lad?380:900))return null;/* 무너진 틈·성문이 있으면 돌아서라도 그리로 */
  // 가장 가까운 성벽 조각
  let best=null,bd=1e9,gate=null;for(const s of B.segs){if(s.dead||s.tower)continue;const d=Math.hypot(s.x-u.x,s.y-u.y);if(s.gate)gate=s;if(d<bd){bd=d;best=s;}}
  /* 성문이 살아 있고 너무 멀지 않으면 성문을 친다 — 성벽보다 약하고 무너지면 길이 넓다 */
  if(gate&&gate!==best){const dg=Math.hypot(gate.x-u.x,gate.y-u.y);if(dg<bd+450&&dg<1100)return gate;}
  return bd<520?best:null;
}
function nearestGap(u){let best=null,bd=1e9;for(const s of B.segs){if(!s.dead||s.tower)continue;const d=Math.hypot(s.x-u.x,s.y-u.y);if(d<bd){bd=d;best=s;}}
  if(u.side===0&&!u.machine)for(const l of B.ladders||[]){if(l.dead||!l.dock||l.dock.seg.dead||l.sl&&l.own!==u.sq&&u.sq.ladN>0)continue;/* 사다리가 남은 분대는 제 사다리를 건다 */const d=Math.hypot(l.dock.x-u.x,l.dock.y-u.y)+(l.sl?120:-60);if(d<bd){bd=d;best=l.dock;}}/* 운제·사다리로 넘는 틈 (사다리는 좁아서 가까울 때만) */
  return best;}
function nearestBlob(u,s){let best=s.blobs[0],bd=1e9;for(const b of s.blobs){const d=Math.hypot(b.x-u.x,b.y-u.y);if(d<bd){bd=d;best=b;}}return best;}
// 성 안팎을 오갈 때 무너진 틈으로 돌아가는 길잡이
function fortWaypoint(u,gx,gy){
  const ins=inFort(u.x,u.y),ing=inFort(gx,gy);if(ins===ing)return null;
  const gap=nearestGap(u);if(!gap)return null;
  const f=B.fort,ox=gap.x-f.cx,oy=gap.y-f.cy,ol=Math.hypot(ox,oy)||1;
  const outP={x:gap.x+ox/ol*70,y:gap.y+oy/ol*40},inP={x:gap.x-ox/ol*80,y:gap.y-oy/ol*45};
  const from=ins?inP:outP,to=ins?outP:inP;
  if(Math.hypot(u.x-from.x,u.y-from.y)>40&&Math.hypot(u.x-gap.x,u.y-gap.y)>50)return ins?from:fortDetour(u,from);
  return to;
}
function wallAttack(u,s){
  const ut=u.sq.ut;u.atkT=ut.cd*rnd(.9,1.2);
  u.anim={row:1,t:0,dur:.5,hitAt:.3,done:false,fn:()=>{if(s.dead)return;
    const m=(u.type==='axe'||u.type==='heavy'?1.6:1)*(.8+B.sides[u.side].train/250)*(B.sides[u.side].passive.has('siegeAtk')?1.4:1);s.hp-=ut.atk*.55*m;s.hitT=B.time;
    if(s.hp<=0)breakSeg(s);}};
}
function breakSeg(s){
  s.dead=true;for(const b of s.blobs){const i=B.blobs.indexOf(b);if(i>=0)B.blobs.splice(i,1);}
  addText(s.x,s.y-80,s.gate?'성문 돌파!':'성벽 붕괴!','#fff','#5b4636',1.5);B.shake=.5;sfxBattle('crash');
  for(let i=0;i<14;i++)B.fx.push({k:'dust',x:s.x+rnd(-60,60),y:s.y+rnd(-20,20),t:-Math.random()*.4,dur:.5,size:rnd(50,90)});
  for(const q of B.squads)if(q.side===1)q.morale-=s.gate?15:6;/* 성문이 뚫리면 수비군이 크게 흔들린다 */
}

// ---------- 공성병기·배 ----------
// 병기는 사람이 아니라서 사기가 없고 달아나지 않는다. 대신 불에 약하고, 부서지면 끝.
function updMachineSquad(q,dt){
  q.morale=100;const u=q.units[0];if(!u||u.dead)return;
  if(q.machine==='ladder'&&q.side===B.player&&B.phase==='fight'&&!u.dock&&q.tx==null&&B.time-(q.manualT||-99)>4)ladderSeek(q);/* 우리 운제는 명령이 없으면 알아서 성벽으로 */
  if(q.tx!=null){const dx=q.tx-q.x,dy=q.ty-q.y,d=Math.hypot(dx,dy);const lag=Math.hypot(u.x-q.x,u.y-q.y);
    if(d<4){q.tx=null;if(q.order==='move')q.order='hold';}
    else{const sp=unitSpeed(u)*(lag>60?.3:1)*zoneMulXY(q.x,q.y,q);const st=Math.min(d,sp*dt);q.x+=dx/d*st;q.y+=dy/d*st;}}
  if(q.order==='attack'&&q.target){const tc=squadCenter(q.target);
    if(!tc.n){q.order='hold';q.target=null;}
    else if(q.ut.range){const d=Math.hypot(tc.x-u.x,tc.y-u.y),want=q.ut.range*.8;
      if(d>want){q.tx=tc.x-(tc.x-u.x)/d*want;q.ty=tc.y-(tc.y-u.y)/d*want;if(q.ship)shipClamp(q);}else q.tx=null;}}
}
function shipClamp(q){const rv=B.river;if(!rv)return;if(q.tx!=null){q.tx=clampN(q.tx,rv.x-rv.hw+28,rv.x+rv.hw-28);q.ty=clampN(q.ty,40,BH-40);}q.x=clampN(q.x,rv.x-rv.hw+28,rv.x+rv.hw-28);}
// 배가 배다리 쪽으로 다가가면 막힌다 (멀어지는 것은 괜찮다)
function bridgeBlock(y0,y1){for(const b of B.bridges){if(b.dead)continue;const d0=Math.abs(y0-b.y),d1=Math.abs(y1-b.y);if(d1<62&&d1<d0)return b;}return null;}
function updMachine(u,dt){
  const q=u.sq,ut=q.ut,k=u.machine;
  u.rcdT-=dt;u.atkT-=dt;u.hitT=Math.max(0,u.hitT-dt);
  if(u.anim){u.anim.t+=dt;if(u.anim.t>=u.anim.dur)u.anim=null;}
  if(u.burnT>0){u.burnT-=dt;damage(u,dt*1.2*ut.burn,null,false);if(u.dead)return;if(Math.random()<dt*3)B.fx.push({k:'dust',x:u.x+rnd(-20,20),y:u.y-20,t:0,dur:.5,size:40});}
  const ox=u.x,oy=u.y;let gx=q.x,gy=q.y;
  // 충차: 가까운 성벽 조각(성문 먼저)을 들이받는다
  if(k==='ram'&&B.fort){
    let s=q.wallSeg&&!q.wallSeg.dead?q.wallSeg:null;
    if(!s){let bd=110;for(const o of B.segs){if(o.dead||o.tower)continue;const bl=nearestBlob(u,o);const d=Math.hypot(bl.x-u.x,bl.y-u.y);if(d<bd){bd=d;s=o;}}if(s)q.wallSeg=s;}
    if(s){const bl=nearestBlob(u,s);const d=Math.hypot(bl.x-u.x,bl.y-u.y);
      if(d<bl.r+u.size*.3+24){gx=null;u.facing=bl.x>=u.x?1:-1;if(u.atkT<=0)ramHit(u,s);}
      else if(Math.hypot(q.x-bl.x,q.y-bl.y)<170){gx=bl.x;gy=bl.y;}}
  }
  if(k==='ladder'&&B.fort){
    if(u.dock){gx=null;if(u.dock.seg.dead)u.dock=null;}
    else{let s=q.wallSeg&&!q.wallSeg.dead&&!q.wallSeg.gate?q.wallSeg:null;
      if(!s){let bd=150;for(const o of B.segs){if(o.dead||o.tower||o.gate)continue;const bl=nearestBlob(u,o);const d=Math.hypot(bl.x-u.x,bl.y-u.y);if(d<bd){bd=d;s=o;}}if(s)q.wallSeg=s;}
      if(s){const bl=nearestBlob(u,s);const d=Math.hypot(bl.x-u.x,bl.y-u.y);
        if(d<bl.r+u.size*.3+26){ladderDock(u,s,bl);gx=null;}else if(Math.hypot(q.x-bl.x,q.y-bl.y)<210){gx=bl.x;gy=bl.y;}}}
  }
  if(gx!=null){
    if(u.ship){const rv=B.river;gx=clampN(gx,rv.x-rv.hw+28,rv.x+rv.hw-28);}
    else{if(B.river){const w=riverWaypoint(u,gx,gy);if(w){gx=w.x;gy=w.y;}}if(B.fort){const w=fortWaypoint(u,gx,gy);if(w){gx=w.x;gy=w.y;}}}
    const dx=gx-u.x,dy=gy-u.y,d=Math.hypot(dx,dy);
    if(d>3){const s=Math.min(d,unitSpeed(u)*zoneMulXY(u.x,u.y,q)*dt);let nx=u.x+dx/d*s,ny=u.y+dy/d*s;
      if(u.ship){const b=bridgeBlock(u.y,ny);
        if(b){ny=u.y;if(b.side!==u.side&&u.atkT<=0){u.atkT=1.2;b.hp-=ut.hp/12;b.hitT=B.time;B.shake=Math.max(B.shake,.1);if(Math.random()<.5)addText(u.x,u.y-50,'들이받기!','#fff','#1d4f7a',.8);if(b.hp<=0)breakBridge(b);}}}
      u.x=nx;u.y=ny;if(Math.abs(dx)>d*.25)u.facing=dx>0?1:-1;if(Math.abs(dy)>d*.3)u.fy=dy>0?1:-1;else if(Math.abs(dx)>d*.8)u.fy=1;}
  }
  if(u.ship){const rv=B.river;u.x=clampN(u.x,rv.x-rv.hw+24,rv.x+rv.hw-24);u.y=clampN(u.y,40,BH-40);}
  else{u.y=clampN(u.y,B.yMin,B.yMax);u.x=clampN(u.x,10,BW-10);if(B.river)riverFix(u);}
  const mv=Math.hypot(u.x-ox,u.y-oy);u.moving=mv>unitSpeed(u)*dt*.2;u.spd=dt>0?mv/dt:0;if(u.moving)u.walk+=mv*.05;
  // 쏘기: 배는 움직이면서도, 투석기·연노는 멈춰 서서
  if(u.burst>0){u.burstT-=dt;if(u.burstT<=0){u.burst--;u.burstT=u.machine==='hwacha'?.07:.28;const t=u.burstTg;if(u.machine==='hwacha')hwachaShot(u,t);else if(t&&!t.dead)launchBolt(u,t);}}
  else if(ut.range&&u.rcdT<=0&&(u.ship||!u.moving)){const tg=machineTarget(u);if(tg)machineFire(u,tg);else u.rcdT=.6;}
}
function machineTarget(u){
  const q=u.sq,k=u.machine,ut=q.ut,rng=ut.range*(B.weather.wet?.92:1)*(isNight()?.92:1);
  const inR=(x,y)=>{const d=Math.hypot(x-u.x,y-u.y);return d<=rng&&d>=(ut.minRange||0);};
  // 공격군 투석기는 성벽부터 (따로 공격 명령을 받지 않았다면)
  if(k==='catapult'&&B.fort&&u.side===0&&!(q.order==='attack'&&q.target)){
    let s=q.wallSeg&&!q.wallSeg.dead&&inR(q.wallSeg.x,q.wallSeg.y)?q.wallSeg:null;
    if(!s){let bd=1e9;for(const o of B.segs){if(o.dead||o.tower)continue;const d=Math.hypot(o.x-u.x,o.y-u.y)+(o.gate?-150:0);if(inR(o.x,o.y)&&d<bd){bd=d;s=o;}}}
    if(s)return {seg:s,x:s.x,y:s.y-8};
  }
  let best=null,bs=1e9;
  for(const o of B.squads){if(o.side===u.side)continue;const c=squadCenter(o);if(!c.n||!inR(c.x,c.y))continue;
    let s=Math.hypot(c.x-u.x,c.y-u.y);
    if(q.order==='attack'&&q.target===o)s-=2000;
    if(o.machine)s-=k==='ballista'||u.ship?500:350;
    if(o.ship&&(k==='ballista'||u.ship))s-=300;
    if(o.ship&&k==='catapult')s+=600;
    if(k==='catapult')s-=c.n*6;// 모여 있는 무리를 노린다
    if(o.routed)s+=400;
    if(s<bs){bs=s;best=o;}}
  if(!best)return null;
  const t=pickVictim(best,u);return t?{unit:t,x:t.x,y:t.y}:null;
}
function machineFire(u,tg){
  const q=u.sq,ut=q.ut,k=u.machine;u.facing=tg.x>=u.x?1:-1;u.fy=tg.y<u.y-Math.abs(tg.x-u.x)*.4?-1:1;
  const fire=q.fire&&!B.weather.wet;
  u.rcdT=ut.rcd*rnd(.9,1.12)*(fire?1.2:1);u.anim={t:0,dur:.55};
  if(k==='catapult'){
    const d=Math.hypot(tg.x-u.x,tg.y-u.y);const err=(.035+B.dif.aim*(u.side===B.player&&!B.autoPlayer?.3:1))*d;
    const tx=tg.x+gauss()*err*.5-B.weather.wx*.4,ty=tg.y+gauss()*err*.35;
    const T=d/340+.7,z0=50;
    B.stones.push({x:u.x+u.facing*20,y:u.y,z:z0,vx:(tx-u.x)/T,vy:(ty-u.y)/T,vz:(.5*GRAV*T*T-z0)/T,side:u.side,src:u,fire,t:0});
    sfxBattle('throw');return;}
  if(k==='hwacha'){hwachaFire(u,tg.unit);return;}
  if(k==='ballista'){u.burst=3;u.burstT=0;u.burstTg=tg.unit;return;}
  if(u.ship){// 배에 탄 궁수들이 한꺼번에 쏜다
    const tsq=tg.unit.sq;for(let i=0;i<ut.crew;i++){const t=i?pickVictim(tsq,u)||tg.unit:tg.unit;launchArrow(u,t,{dmg:2.4,vel:460,fire,ox:rnd(-u.size*.25,u.size*.25),oy:rnd(-8,8)});}
    if(B.arrows.length%4===0)sfxBattle('bow');}
}
function launchArrow(u,t,o){
  const sx=u.x+(o.ox||0),sy=u.y+(o.oy||0);
  const d=Math.hypot(t.x-sx,t.y-sy),T=d/o.vel+(o.bolt?.05:.25);
  const lead=u.side===B.player&&!B.autoPlayer?.8:1-B.dif.aim*3;
  let tx=t.x+(t.vx||0)*T*lead,ty=t.y+(t.vy||0)*T*lead;
  const err=((o.sway!=null?o.sway:.06)+B.dif.aim*(u.side===B.player?.6:1))*d;tx+=gauss()*err*.6;ty+=gauss()*err*.6;
  tx-=B.weather.wx*T*T*.25;ty-=B.weather.wy*T*T*.25;
  const z0=o.z0||30,vx=(tx-sx)/T,vy=(ty-sy)/T,vz=(.5*GRAV*T*T-z0)/T;
  const arrow={x:sx,y:sy,z:z0,vx,vy,vz,side:u.side,dmg:o.dmg,pierce:!!o.pierce,fire:!!o.fire,src:u,t:0,sx,bolt:!!o.bolt,pn:o.pn||0};
  if(u.machine==='hwacha'){
    const rack=hwachaRackOrigin(u);
    arrow.hwacha=true;arrow.launchDX=rack.x-sx;arrow.launchDY=rack.y-(sy-z0);
  }
  B.arrows.push(arrow);
}
function launchBolt(u,t){u.facing=t.x>=u.x?1:-1;launchArrow(u,t,{dmg:9,vel:780,pierce:true,bolt:true,pn:2,sway:.015,z0:28,fire:u.sq.fire&&!B.weather.wet});sfxBattle('bow');}
function updStones(dt){
  for(const s of B.stones){s.vx+=B.weather.wx*dt*.3;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vz-=GRAV*dt;s.z+=s.vz*dt;s.t+=dt;if(s.z<=0){s.dead=true;stoneImpact(s);}}
  B.stones=B.stones.filter(s=>!s.dead);
}
function stoneImpact(s){
  B.shake=Math.max(B.shake,.18);
  const wet=B.river&&inWaterZone(s.x,s.y)==='water';
  for(let i=0;i<4;i++)B.fx.push({k:'dust',x:s.x+rnd(-25,25),y:s.y+rnd(-10,10),t:-i*.05,dur:.5,size:rnd(60,90)});
  // 성벽에 맞으면 벽이 먼저 받는다 (수비군 돌은 자기 성벽을 넘어간다)
  if(s.side===0)for(const seg of B.segs){if(seg.dead)continue;
    for(const bl of seg.blobs)if(Math.hypot(bl.x-s.x,(bl.y-s.y)*1.4)<bl.r+34){seg.hp-=seg.tower?55:85;seg.hitT=B.time;if(seg.hp<=0)breakSeg(seg);sfxBattle('crash');return;}}
  const br=bridgeAt(s.x,s.y);if(br&&br.side!==s.side){br.hp-=70;br.hitT=B.time;if(br.hp<=0)breakBridge(br);}
  const R0=46;let hits=0;
  forNear(s.x,s.y,R0+60,o=>{if(o.dead||o.fled)return;const r=R0+(o.machine?o.size*.3:0);const d=Math.hypot(o.x-s.x,o.y-s.y);if(d>r)return;
    if(o.side===s.side&&Math.random()<.6)return;// 우리 편 머리 위로도 떨어진다 (덜 맞는다)
    const f=1-d/r*.6;damage(o,(o.machine?60:14)*f,s.src,false);hits++;
    if(!o.machine){o.sq.morale-=.8;if(!o.dead&&Math.random()<.4){o.fallT=FALL_T*.8;o.anim=null;const dd=d||1;o.kbx+=(o.x-s.x)/dd*140;o.kby+=(o.y-s.y)/dd*140;}}});
  if(hits>=3)addText(s.x,s.y-40,'쾅!','#fff','#5b4636',.9);
  if(s.fire&&!wet)addFire(s.x,s.y);
}
function ramHit(u,s){
  u.atkT=2.2*rnd(.9,1.1);u.anim={t:0,dur:.6};u.fy=s.y<u.y-10?-1:1;
  const m=.8+B.sides[u.side].train/250;s.hp-=75*m*(s.gate?1.3:1);s.hitT=B.time;B.shake=Math.max(B.shake,.12);
  B.fx.push({k:'dust',x:(u.x+s.x)/2,y:u.y-10,t:0,dur:.4,size:60});if(Math.random()<.3)addText(u.x,u.y-60,'쿵!','#fff','#5b4636',.8);
  sfxBattle('crash');if(s.hp<=0)breakSeg(s);
}
// 컴퓨터가 병기·배를 부리는 법
function aiMachine(q,side,foes,mine){
  const k=q.machine,c=squadCenter(q);if(!c.n)return;
  if(q.ship){const rv=B.river;
    const ships=foes.filter(f=>f.ship).map(f=>({f,c:squadCenter(f)})).sort((a,b)=>Math.abs(a.c.y-c.y)-Math.abs(b.c.y-c.y));
    if(ships.length&&q.ut.range){if(q.order!=='attack'||q.target!==ships[0].f)issue(q,'attack',0,0,ships[0].f);return;}
    // 적의 배다리를 들이받아 끊는다
    const eb=B.bridges.filter(b=>!b.dead&&b.side!==side).sort((a,b)=>Math.abs(a.y-c.y)-Math.abs(b.y-c.y))[0];
    if(eb&&(q.machine==='patrol'||!q.ut.range||q.id%2===0)){const ty=eb.y+(c.y<eb.y?-50:50);if(Math.abs((q.ty??q.y)-ty)>20)issue(q,'move',rv.x,ty);return;}
    // 강을 건너는 적, 둑 가까운 적을 쏜다
    const land=foes.filter(f=>!f.ship).map(f=>({f,c:squadCenter(f)})).filter(o=>o.c.n&&Math.abs(o.c.x-rv.x)<q.ut.range*.85)
      .sort((a,b)=>(Math.abs(a.c.x-rv.x)+Math.abs(a.c.y-c.y)*.5)-(Math.abs(b.c.x-rv.x)+Math.abs(b.c.y-c.y)*.5));
    if(land.length){const t=land[0];if(Math.abs(t.c.y-c.y)>90)issue(q,'move',rv.x+(t.c.x<rv.x?-40:40),t.c.y);}
    return;}
  const pickSeg=()=>{let s=q.wallSeg&&!q.wallSeg.dead?q.wallSeg:null;
    if(!s){s=B.segs.find(o=>o.gate&&!o.dead)||null;if(!s){let bd=1e9;for(const o of B.segs){if(o.dead||o.tower)continue;const d=Math.hypot(o.x-c.x,o.y-c.y);if(d<bd){bd=d;s=o;}}}q.wallSeg=s;}return s;};
  if(k==='ladder'){if(B.fort&&side===0)ladderSeek(q);return;}
  if(k==='ram'){if(!B.fort||side!==0)return;const s=pickSeg();
    if(s){const bl=nearestBlob(c,s);if(Math.hypot((q.tx!=null?q.tx:q.x)-bl.x,(q.ty!=null?q.ty:q.y)-bl.y)>30&&Math.hypot(c.x-bl.x,c.y-bl.y)>bl.r+70)issue(q,'move',bl.x,bl.y);}
    return;}
  if(side===1&&B.fort)return;// 성 안에서 쏜다
  if(k==='catapult'&&B.fort&&side===0){const s=pickSeg();
    if(s){const d=Math.hypot(s.x-c.x,s.y-c.y);
      if(d>q.ut.range*.92||d<q.ut.minRange+40){const ang=Math.atan2(c.y-s.y,c.x-s.x),want=q.ut.range*.72;let tx=s.x+Math.cos(ang)*want,ty=s.y+Math.sin(ang)*want;
        if(B.river&&Math.abs(tx-B.river.x)<B.river.hw+40)tx=B.river.x-B.river.hw-50;issue(q,'move',tx,ty);}}
    return;}
  // 들판: 우리 근접 분대 뒤를 따라가다가 적이 사거리에 들면 멈춰 쏜다
  const near=foes.map(f=>squadCenter(f)).filter(p=>p.n).reduce((a,p)=>Math.min(a,Math.hypot(p.x-c.x,p.y-c.y)),1e9);
  if(near<q.ut.range*.85&&near>(q.ut.minRange||0)){if(q.order!=='hold')issue(q,'hold');return;}
  const fr=mine.filter(o=>!o.machine&&!o.ut.range).map(o=>squadCenter(o)).filter(p=>p.n);
  if(fr.length){let fx=0,fy=0;fr.forEach(p=>{fx+=p.x;fy+=p.y;});fx/=fr.length;fy/=fr.length;
    const tx=fx+(side?1:-1)*(k==='catapult'?380:260);if(Math.hypot(tx-c.x,fy-c.y)>120)issue(q,'move',tx,fy);}
}

// ---------- 몸 충돌 (눈싸움 엔진과 같은 규칙) ----------
// 겹친 유닛은 서로 밀어내고, 무거운 쪽(크기 제곱)이 덜 밀린다.
// 적끼리는 버티고 선 쪽이 밀리지 않아서, 걸어 들어오는 쪽이 비켜난다 → 전열이 생긴다.
function collide(dt){
  const sz=o=>o.machine?o.size/48:o.mounted?1.55:1;
  for(const u of B.units)u._cr=0;
  for(const u of B.units){if(u.dead||u.fled||u.fallT>0)continue;
    const su=sz(u);
    forNear(u.x,u.y,UNIT_SPACE*(su+4.2),o=>{if(o===u||o.dead||o.fled||o.fallT>0)return;
      const so=sz(o);const dx=u.x-o.x,dy=u.y-o.y,d=Math.hypot(dx,dy),gw=o.side===u.side&&gwPass(u,o),m=UNIT_SPACE*(su+so)*(B.sea?.74:gw?.72:1);
      if(d>=m)return;
      if(u.ship!==o.ship&&(u.machine||o.machine)){// 배와 땅 위의 것은 서로 밀지 않는다 (배는 물 위, 사람은 둑)
        if(u.ship)return;}
      if(u.ship&&o.ship&&u.side!==o.side&&!(u.bumpT>B.time)&&u.spd>25){// 배끼리 들이받기
        u.bumpT=B.time+1.5;const r=so/su;damage(o,18*su/so,u,false);damage(u,9*r,o,false);B.shake=Math.max(B.shake,.12);addText(o.x,o.y-50,'충돌!','#fff','#1d4f7a',.8);}
      const wu=su*su,wo=so*so,pu=u.moving,po=o.moving,same=o.side===u.side;
      if(same&&!u.machine&&!o.machine&&d<m*.75)u._cr++;// 너무 붙은 같은 편 (밀집)
      let share=wo/(wu+wo);if(gw)share=u.gwT===B.time?share*.55:1-(1-share)*.55;/* 비키는 쪽이 더 밀려난다 */if(!same&&pu!==po)share=pu?1:wo>wu*1.5?.15:0;
      if(d>.01){const p=(m-d)*.5*share;u.x+=dx/d*p;u.y+=dy/d*p;}else{u.x+=rnd(-1,1);u.y+=rnd(-1,1);}
      // 달리던 기병이 적 보병을 들이받으면 넘어뜨린다 ('꽈당!')
      if(!same&&u.mounted&&!o.mounted&&!o.machine&&u.spd>unitSpeed(u)*.7&&u.chargeOK!==null&&!(o.bumpT>B.time)){
        o.bumpT=B.time+1.2;const brace=o.sq.ut.vsCav&&!o.moving;
        if(brace){damage(u,o.sq.ut.atk*.8,o,false);}
        else if(Math.random()<TRIP*.6){o.fallT=FALL_T;o.anim=null;o.kbx-=dx/(d||1)*120;o.kby-=dy/(d||1)*120;damage(o,1.2,u,false);if(Math.random()<.25)addText(o.x,o.y-46,'꽈당!','#ffffff','#5b4636',.8);}}
    });
    if(!u.ship)for(const k of B.blobs){if(k.lad&&!k.lad.dead&&k.lad.dock&&u.side===0&&!u.machine)continue;const dx=u.x-k.x,dy=u.y-k.y,d=Math.hypot(dx,dy),m=k.r+9*su;if(d<m&&d>.01){u.x=k.x+dx/d*m;u.y=k.y+dy/d*m;}}
  }
  for(const u of B.units)u.crowd=u.crowd==null?u._cr:u.crowd+(u._cr-u.crowd)*Math.min(1,dt*3);
  crowdWarn();
}
// 밀집 벌칙: 같은 편과 너무 붙어 선 병사는 더 다치고(화살·칼을 피할 틈이 없음) 손이 느려진다
const crowdMul=u=>!u||u.machine||!u.crowd?1:Math.min(5,u.crowd);
function crowdWarn(){if(!B||B.phase!=='fight'||(B._crT||0)>B.time)return;B._crT=B.time+1;
  for(const q of B.squads){if(q.side!==B.player||q.machine||q.ship||q.routed)continue;const al=aliveUnits(q);if(al.length<4)continue;
    const avg=al.reduce((a,u)=>a+(u.crowd||0),0)/al.length;q.crowdAvg=avg;
    if(avg>1.3&&B.time-(q.crowdMsgT||-99)>10){q.crowdMsgT=B.time;const c=squadCenter(q);addText(c.x,c.y-64,'밀집! 피해↑·공격↓','#ffe9c4','#7a4a12',1);}}}

// ---------- 컴퓨터 지휘 ----------
function aiCommand(side,only){
  const mine=B.squads.filter(q=>q.side===side&&!q.routed&&aliveUnits(q).length);
  const foes=B.squads.filter(q=>q.side!==side&&!q.routed&&aliveUnits(q).length);
  if(!foes.length)return;
  if(!only)aiSkills(side);
  const cen=q=>squadCenter(q);
  const fortHold=B.fort&&side===1&&B.segs.some(s=>!s.dead&&!s.tower);
  const men=a=>a.filter(q=>!q.machine);
  const myPow=men(mine).reduce((a,q)=>a+aliveUnits(q).length*q.ut.hp,0),foePow=men(foes).reduce((a,q)=>a+aliveUnits(q).length*q.ut.hp,0);
  const cautious=!fortHold&&side===1&&myPow<foePow*.7&&B.time<40;
  // 강 수비: 강을 사이에 두고 여울·배다리 앞을 지킨다 (적이 건너오면 친다)
  const rv=B.river,riverDef=rv&&!rv.open&&!B.fort&&side===1&&myPow<foePow*1.8;
  const landFoes=foes.filter(f=>!f.ship);
  const guards=men(mine).filter(q=>!q.ut.range&&q.ut.cls!=='support');
  for(const q of mine){
    if(only&&!only(q))continue;
    if(q.machine){aiMachine(q,side,foes,mine);continue;}
    if(q.ut.prey&&B.spec.hunt)continue;/* 사냥감은 preyTick이 몬다 */
    if(!landFoes.length)continue;
    const c=cen(q);
    const defendingFort=fortHold&&!(q.late&&!inFort(c.x,c.y));/* 성 밖에 닿은 원군은 성을 에운 적을 친다 */
    const near=landFoes.map(f=>({f,c:cen(f)})).map(o=>({...o,d:Math.hypot(o.c.x-c.x,o.c.y-c.y)})).sort((a,b)=>a.d-b.d);if(fortHold&&!defendingFort)near.sort((a,b)=>inFort(a.c.x,a.c.y)-inFort(b.c.x,b.c.y)||a.d-b.d);
    const n0=near[0];const cls=q.ut.cls;
    if(riverDef&&cls!=='support'){
      const crossed=near.filter(o=>o.c.x>rv.x+rv.hw*.3&&!o.f.machine);
      if(cls==='archer'||cls==='hacav'){const cr=B.crossings.slice().sort((a,b)=>Math.abs(a.y-c.y)-Math.abs(b.y-c.y))[0];
        const tx=rv.x+rv.hw+q.ut.range*.35,ty=cr?cr.y+((q.id%3)-1)*90:c.y;if(Math.hypot(tx-q.x,ty-q.y)>70&&q.order!=='move')issue(q,'move',tx,ty);continue;}
      if(crossed.length){if(q.order!=='attack'||q.target!==crossed[0].f)issue(q,'attack',0,0,crossed[0].f);continue;}
      const crs=B.crossings.slice().sort((a,b)=>a.y-b.y);
      if(crs.length){const cr=crs[guards.indexOf(q)%crs.length]||crs[0];const tx=rv.x+rv.hw+(cls==='cav'?320:75),ty=cr.y;
        if(Math.hypot(tx-(q.tx!=null?q.tx:q.x),ty-(q.ty!=null?q.ty:q.y))>40)issue(q,'move',tx,ty);continue;}
    }
    if(q.general&&!q.general.dead&&B.sides[side].rally<=0){const low=mine.filter(o=>o.morale<35&&Math.hypot(cen(o).x-c.x,cen(o).y-c.y)<300);if(low.length){doRally(side,q);}}
    if(defendingFort){
      // 성을 지킨다: 궁병은 성벽 가까이, 근접병은 무너진 틈과 성문 뒤
      const gap=B.segs.find(s=>s.dead&&!s.tower);
      if(cls==='archer'||cls==='hacav'){if(n0.d>q.ut.range*.95){const f=B.fort;const tx=f.cx-f.hw*.45,ty=clampN(n0.c.y,f.cy-f.hh*.4,f.cy+f.hh*.4);if(Math.hypot(tx-q.x,ty-q.y)>60)issue(q,'move',tx,ty);}}
      else if(gap&&(cls!=='support')){const intruder=near.find(o=>inFort(o.c.x,o.c.y));if(intruder)issue(q,'attack',0,0,intruder.f);else{const f=B.fort;issue(q,'move',gap.x+(f.cx-gap.x)*.25,gap.y+(f.cy-gap.y)*.25);}}
      else{const intruder=near.find(o=>inFort(o.c.x,o.c.y));if(intruder)issue(q,'attack',0,0,intruder.f);}
      continue;}
    if(cls==='support'){const buddy=mine.filter(o=>o.ut.cls!=='support'&&o.ut.cls!=='archer').sort((a,b)=>Math.hypot(cen(a).x-c.x,cen(a).y-c.y)-Math.hypot(cen(b).x-c.x,cen(b).y-c.y))[0];
      if(buddy){const bc=cen(buddy);const bx=bc.x-Math.cos(buddy.dir)*110,by=bc.y-Math.sin(buddy.dir)*110;if(Math.hypot(bx-q.x,by-q.y)>80)issue(q,'move',bx,by);}continue;}
    if(cls==='archer'||cls==='hacav'){
      const rng=q.ut.range;
      // 적 근접병이 붙으면 물러난다 (궁기병은 빠르게 빠짐)
      const threat=near.find(o=>o.d<(cls==='hacav'?220:150)&&o.f.ut.cls!=='archer');
      if(threat&&(cls==='hacav'||Math.random()<.5)){const away=Math.atan2(c.y-threat.c.y,c.x-threat.c.x);issue(q,'move',clampN(c.x+Math.cos(away)*220,60,BW-60),clampN(c.y+Math.sin(away)*220,B.yMin,B.yMax));continue;}
      if(B.fort&&side===0){const f=B.fort;const tx=f.cx-f.hw-rng*.55;if(Math.abs(q.x-tx)>80&&n0.d>rng*.9)issue(q,'move',tx,clampN(c.y,f.cy-f.hh,f.cy+f.hh));continue;}
      if(cautious){continue;}
      if(n0.d>rng*.9)issue(q,'attack',0,0,n0.f);else if(q.order!=='hold'&&q.order!=='attack')issue(q,'hold');
      continue;}
    if(cautious&&n0.d>500)continue;
    // 기병: 적 궁병이나 이미 싸우고 있는 분대의 옆을 노린다
    if(cls==='cav'){
      const archers=near.filter(o=>o.f.ut.cls==='archer'&&o.d<1300);
      const tgt=archers.length?archers[0]:near.find(o=>o.f.ut.cls!=='spear')||n0;
      if(q.order!=='attack'||q.target!==tgt.f){
        // 정면이 창병이면 옆으로 돌아간다
        const fr=tgt.f;const fc=tgt.c;const side2=Math.sign(c.y-fc.y)||1;
        if(tgt.d>420&&fr.ut.cls==='spear'){issue(q,'move',fc.x-Math.cos(fr.dir)*200,clampN(fc.y+side2*260,B.yMin,B.yMax));}
        else issue(q,'attack',0,0,fr);}
      continue;}
    // 보병
    if(B.fort&&side===0){
      // 공성: 성벽이 남아 있으면 가장 가까운 조각을 치고, 틈이 나면 그리로 들어간다
      const gap=B.segs.find(s=>s.dead&&!s.tower)||(B.ladders||[]).find(l=>!l.dead&&l.dock&&!l.dock.seg.dead&&(!l.sl||l.own===q||!(q.ladN>0)));/* 걸린 운제·사다리도 들어갈 길 */
      if(gap){const intruderTarget=near.find(o=>inFort(o.c.x,o.c.y))||n0;issue(q,'attack',0,0,intruderTarget.f);}
      else{let best=null,bd=1e9;for(const s of B.segs){if(s.dead||s.tower)continue;const escal=q.escal=q.ladN>0&&q.id%3===1;/* 사다리 분대 절반은 성벽을 타고, 나머지는 성문을 친다 */if(escal&&s.gate)continue;const d=Math.hypot(s.x-c.x,s.y-c.y)+(s.gate?-250:0);if(d<bd){bd=d;best=s;}}
        if(best&&(q.order!=='move'||Math.hypot((q.tx??q.x)-best.x,(q.ty??q.y)-best.y)>30))issue(q,'move',best.x,best.y);}
      continue;}
    const tgt=cls==='spear'?(near.find(o=>(o.f.ut.cls==='cav'||o.f.ut.cls==='hacav')&&o.d<600)||n0):n0;
    if(q.order!=='attack'||q.target!==tgt.f)issue(q,'attack',0,0,tgt.f);
  }
}
// 혼란·도발에 걸리기 전 명령을 적어 두었다가, 풀리면 (그 사이 새 명령이 있으면 그것을) 이어 간다
function orderSave(q){if(q.confT>0||q.lockT>0)return;q.pend=null;q.savedOrd={order:q.order,x:q.tx,y:q.ty,target:q.target,amove:q.amove};}
function orderResume(q){if(q.confT>0||q.lockT>0||q.routed)return;const o=q.pend||q.savedOrd,am=q.pend?q.amove:q.savedOrd&&q.savedOrd.amove;q.pend=q.savedOrd=null;if(!o)return;
  if(o.order==='attack'&&o.target&&!o.target.routed&&aliveUnits(o.target).length)issue(q,'attack',0,0,o.target);else if(o.order==='move'&&o.x!=null)issue(q,'move',o.x,o.y);else if(am)issue(q,'move',am.x,am.y);else issue(q,'hold');q.amove=am||null;}
function issue(q,order,x,y,target){
  if(q.routed)return;if(B.byHand)q.ordT=B.time;
  if(q.confT>0||q.lockT>0){q.pend={order,x,y,target:target||null};if(B.byHand&&!(q.deafT>B.time)){q.deafT=B.time+2;const c=squadCenter(q);addText(c.x,c.y-70,`${q.confT>0?'혼란':'도발'}이 풀리면 명령을 따릅니다`,'#e0d8ff','#3b2a6b',1);}return;}
  q.order=order;q.target=target||null;q.amove=null;
  if(order==='attack'&&target)for(const u of q.units)if(u.target&&u.target.sq!==target&&Math.hypot(u.target.x-u.x,u.target.y-u.y)>(q.ut.reach||30)+30)u.target=null;/* 멀리 쫓던 다른 적은 놓는다 */
  if(order==='move'){q.tx=clampN(x,30,BW-30);q.ty=clampN(y,B.yMin,B.yMax);if(q.ship){q.ty=clampN(y,40,BH-40);shipClamp(q);}const d=Math.hypot(q.tx-q.x,q.ty-q.y);if(d>40)q.dir=Math.atan2(q.ty-q.y,q.tx-q.x);}
  if(order==='hold'){q.tx=null;const c=squadCenter(q);q.x=c.x;q.y=c.y;}
  if(order==='attack'){const c=squadCenter(q);q.x=c.x;q.y=c.y;}
  if(order==='retreat'){q.tx=null;q.target=null;}
  for(const u of q.units)if(order!=='attack')u.target=null;
}
function doRally(side,q){
  const S=B.sides[side];if(S.rally>0||!q.general||q.general.dead)return false;
  S.rally=S.passive.has('inspire')?18:30;const g=q.general,c={x:g.x,y:g.y};let n=0;
  for(const o of B.squads){if(o.side!==side)continue;const oc=squadCenter(o);if(Math.hypot(oc.x-c.x,oc.y-c.y)<360){o.morale=Math.min(100,o.morale+22+g.officer.stats.cha/10);if(o.routed)rally(o);o.boostT=4;n++;}}
  g.anim={row:1,t:0,dur:.6,hitAt:9,done:true};
  addText(g.x,g.y-80,`${g.officer.name}: 물러서지 마라!`,'#fff6d0','#7a5b13',1.6);sfxBattle('horn');
  return n>0;
}

// ---------- 특기 쓰기 ----------
const PLOTS=['fireplot','confuse','rumor','fear'];
// 전군 명령의 재사용 시간 (초)
const CMD_CD={charge:40,gather:20};
const genUnitOf=o=>B.units.find(u=>u.officer===o);
const skillCd=(side,o,k)=>Math.max(0,B.sides[side].cd[o.id+':'+k]||0);
// 쓰면 null, 못 쓰면 까닭을 돌려준다
function castSkill(side,o,k,tq){
  const S=B.sides[side],F=B.sides[1-side],sk=SKILLS[k],g=genUnitOf(o),key=o.id+':'+k;
  if(B.phase!=='fight')return '전투가 시작된 뒤에 쓸 수 있습니다';
  if(!g||g.dead||g.fled||g.sq.routed)return `${o.name}이(가) 싸울 수 없습니다`;
  if(skillCd(side,o,k)>0)return `${sk.name}: ${Math.ceil(skillCd(side,o,k))}초 뒤 사용 가능`;
  if(k==='fireplot'&&B.weather.wet)return wetWhy();
  if(sk.aim){if(!tq||tq.side===side||tq.machine&&!tq.ship&&k==='confuse'||!aliveUnits(tq).length)return '적 분대를 고르세요';
    const c=squadCenter(tq);if(Math.hypot(c.x-g.x,c.y-g.y)>sk.range)return `너무 멉니다 (${o.name} 근처의 적만 고를 수 있습니다)`;}
  S.cd[key]=sk.cd*(S.passive.has('foresight')&&PLOTS.includes(k)?.7:1);
  const say=(t,bg)=>addText(g.x,g.y-82,`${o.name}: ${t}`,'#fff6d0',bg||'#7a5b13',1.6);
  g.anim={row:1,t:0,dur:.6,hitAt:9,done:true};
  // 신산: 적의 계략을 꿰뚫어 본다
  if(PLOTS.includes(k)&&F.passive.has('foresight')&&Math.random()<.5){say(sk.name+'!','#3b2a6b');const fc=tq?squadCenter(tq):{x:BW/2,y:BH/2};addText(fc.x,fc.y-70,'간파당했다!','#e0d8ff','#3b2a6b',1.5);return null;}
  switch(k){
    case 'charge':{const q=g.sq;q.chargeT=6;q.morale=Math.min(100,q.morale+15);q.boostT=3;for(const u of q.units)u.chargeOK=true;say('돌격하라!','#8f1f1b');sfxBattle('horn');break;}
    case 'roar':{for(const q of B.squads){if(q.side!==side||q.machine)continue;const c=squadCenter(q);if(Math.hypot(c.x-g.x,c.y-g.y)<560){q.morale=Math.min(100,q.morale+30);if(q.routed)rally(q);q.boostT=4;for(const u of q.units)u.desert=false;}}say('나를 따르라!');sfxBattle('drum');break;}
    case 'fireplot':{const c=squadCenter(tq);for(let i=0;i<(windy()?11:7);i++)B.fires.push({x:c.x+rnd(-80,80),y:c.y+rnd(-55,55),t:0,dur:rnd(6,9),r:46,pow:2.5});tq.morale-=10;tq.alertT=2;
      say('불을 질러라!','#8f3b13');addText(c.x,c.y-74,'화계!','#ffe0b0','#8f3b13',1.5);sfxBattle('crash');break;}
    case 'confuse':{orderSave(tq);tq.confT=5;tq.morale-=25;tq.target=null;const c=squadCenter(tq);say('적을 어지럽혀라!','#3b2a6b');addText(c.x,c.y-74,'혼란!','#e0d8ff','#3b2a6b',1.5);break;}
    case 'volley':{let n=0;for(const q of B.squads){if(q.side!==side||!q.ut.range||q.machine)continue;q.volleyT=5;q.shootT=0;for(const u of q.units)u.rcdT=Math.min(u.rcdT,rnd(0,.3));n++;}say(n?'일제히 쏘아라!':'쏠 궁병이 없구나…','#244f7a');sfxBattle('bow');break;}
    case 'taunt':{orderSave(tq);tq.lockT=6;tq.lockTo=g.sq;tq.order='attack';tq.target=g.sq;const c=squadCenter(tq);say('겁쟁이들아, 덤벼라!','#8f1f1b');addText(c.x,c.y-74,'도발!','#ffd0c4','#8f1f1b',1.4);break;}
    case 'guard':{for(const q of B.squads){if(q.side!==side||q.machine)continue;const c=squadCenter(q);if(Math.hypot(c.x-g.x,c.y-g.y)<460){q.guardT=8;addText(c.x,c.y-60,'방벽!','#e8f4ff','#2a4f7a',.9);}}say('방패를 겹쳐 막아라!','#2a4f7a');sfxBattle('crash');break;}
    case 'wardrum':{for(const q of B.squads){if(q.side!==side||q.machine)continue;const c=squadCenter(q);if(Math.hypot(c.x-g.x,c.y-g.y)<520){q.drumT=8;q.morale=Math.min(100,q.morale+8);}}say('북을 울려라, 나아가자!','#7a5b13');sfxBattle('drum');break;}
    case 'fear':{tq.slowT=6;tq.morale-=20;const c=squadCenter(tq);say('저놈들의 넋을 빼앗아라!','#3b2a6b');addText(c.x,c.y-74,'공포!','#e0d8ff','#3b2a6b',1.5);break;}
    case 'arrowrain':{const c=squadCenter(tq);let n=0;for(const u of aliveUnits(tq)){if(Math.hypot(u.x-c.x,u.y-c.y)>170||Math.random()<.45)continue;damage(u,rnd(4,8),g,false);n++;}
      for(let i=0;i<5;i++)setTimeout(()=>sfxBattle('bow'),i*90);tq.morale-=8;tq.alertT=2;say('하늘을 화살로 덮어라!','#244f7a');addText(c.x,c.y-74,'화살비!','#e8f4ff','#244f7a',1.5);B.shake=Math.max(B.shake,.15);break;}
    case 'rockfall':{const c=squadCenter(tq);for(const u of aliveUnits(tq)){const d=Math.hypot(u.x-c.x,u.y-c.y);if(d>130)continue;damage(u,rnd(5,9)*(1-d/260),g,false);if(!u.dead&&!u.isGen&&!u.machine){u.fallT=FALL_T;u.anim=null;const a=Math.atan2(u.y-c.y,u.x-c.x);u.kbx+=Math.cos(a)*140;u.kby+=Math.sin(a)*140;}}
      tq.morale-=12;say('바위를 굴려라!','#5b4636');addText(c.x,c.y-74,'낙석!','#fff','#5b4636',1.6);B.shake=.45;sfxBattle('crash');break;}
    case 'firstaid':{for(const q of B.squads){if(q.side!==side||q.machine)continue;const c=squadCenter(q);if(Math.hypot(c.x-g.x,c.y-g.y)<420)for(const u of aliveUnits(q))u.hp=Math.min(u.mhp,u.hp+u.mhp*.3);}say('상처를 싸매라!','#2f5f17');break;}
    case 'rumor':{let i=0;for(const q of B.squads){if(q.side===side||q.machine)continue;q.morale-=12;if(i++<4){const c=squadCenter(q);addText(c.x,c.y-60,'동요!','#e0d8ff','#3b2a6b',1);}}
      say(B.fort&&side===0?'성 안에 배신자가 있다!':side===0?'너희 뒤가 뚫렸다!':'너희 본진이 불탄다!','#3b2a6b');break;}
  }
  return null;
}
// 컴퓨터 장수도 알맞은 때에 특기를 쓴다 (한 번에 하나)
function aiSkills(side,filt){
  const S=B.sides[side];if(!S.skillList.length)return;
  const foes=B.squads.filter(q=>q.side!==side&&!q.machine&&!q.routed&&aliveUnits(q).length);if(!foes.length)return;
  for(const x0 of S.skillList){if(filt&&!filt(x0))continue;const {o,k}=x0;if(skillCd(side,o,k)>0)continue;const g=genUnitOf(o);if(!g||g.dead||g.fled||g.sq.routed)continue;
    const near=foes.map(q=>{const c=squadCenter(q);return {q,d:Math.hypot(c.x-g.x,c.y-g.y)};}).sort((a,b)=>a.d-b.d);
    let tq=null,go=false;
    if(k==='charge')go=near[0].d<420&&!g.sq.ut.range;
    else if(k==='roar')go=B.squads.filter(q=>q.side===side&&!q.machine&&aliveUnits(q).length&&(q.routed||q.morale<40)).length>=2;
    else if(k==='rumor')go=B.time>12&&near[0].d<700;
    else if(k==='fireplot'){if(B.weather.wet)continue;const c=near.filter(x=>x.d<SKILLS[k].range).sort((a,b)=>aliveUnits(b.q).length-aliveUnits(a.q).length)[0];if(c){tq=c.q;go=true;}}
    else if(k==='volley')go=near[0].d<900&&B.squads.some(q=>q.side===side&&q.ut.range&&!q.machine&&aliveUnits(q).length);
    else if(k==='taunt'){const c=near.find(x=>x.d<SKILLS[k].range&&x.q.ut.range);if(c){tq=c.q;go=true;}}
    else if(k==='firstaid')go=B.time>20&&g.sq.units.some(u=>!u.dead&&u.hp<u.mhp*.6);
    else if(k==='guard')go=B.squads.some(q=>q.side===side&&!q.machine&&aliveUnits(q).some(u=>u.target)&&Math.hypot(squadCenter(q).x-g.x,squadCenter(q).y-g.y)<460);
    else if(k==='wardrum')go=near[0].d<650&&near[0].d>200;
    else if(k==='fear'||k==='arrowrain'||k==='rockfall'){const c=near.filter(x=>x.d<SKILLS[k].range).sort((a,b)=>aliveUnits(b.q).length-aliveUnits(a.q).length)[0];if(c){tq=c.q;go=true;}}
    else if(k==='confuse'){const c=near.find(x=>x.d<SKILLS[k].range&&x.q.morale>30&&!x.q.confT);if(c){tq=c.q;go=true;}}
    if(go&&!castSkill(side,o,k,tq))return;
  }
}
// 플레이어: 단추를 누르면 바로 쓰거나(화계·혼란은) 적 분대를 고른다
function useSkill(oid,k){
  if(!B||B.watch)return;const x=B.sides[B.player].skillList.find(s=>s.o.id===oid&&s.k===k);if(!x)return;
  const g=genUnitOf(x.o);
  if(SKILLS[k].aim){const why=g&&(g.dead||g.fled)?`${x.o.name}이(가) 싸울 수 없습니다`:skillCd(B.player,x.o,k)>0?`${SKILLS[k].name}: ${Math.ceil(skillCd(B.player,x.o,k))}초 뒤 사용 가능`:B.phase!=='fight'?'전투가 시작된 뒤에 쓸 수 있습니다':k==='fireplot'&&B.weather.wet?wetWhy():null;
    if(why){addText(B.cam.x,B.cam.y,why,'#fff','#334',1.2);return;}
    B.aim=B.aim&&B.aim.o===x.o&&B.aim.k===k?null:{o:x.o,k};if(B.aim){toast(`${SKILLS[k].icon} ${SKILLS[k].name}: ${x.o.name} 가까이(${SKILLS[k].range}보 안)의 적 분대를 누르세요 · 오른쪽 클릭/Esc 취소`,3500);if(g&&!g.dead){B.cam.x=g.x;B.cam.y=g.y;}}return;}
  const why=castSkill(B.player,x.o,k,null);if(why)addText(g&&!g.dead?g.x:B.cam.x,(g&&!g.dead?g.y:B.cam.y)-60,why,'#fff','#334',1.2);
}
function aimAt(w){
  const a=B.aim;B.aim=null;const en=unitAt(w,1-B.player);let tq=en?en.sq:null;
  if(!tq){let bd=160;for(const q of B.squads){if(q.side===B.player||!aliveUnits(q).length)continue;const c=squadCenter(q);const d=Math.hypot(c.x-w.x,c.y-w.y);if(d<bd){bd=d;tq=q;}}}
  const why=castSkill(B.player,a.o,a.k,tq);if(why)addText(w.x,w.y-30,why,'#fff','#334',1.2);
  UI.battleSkillsTick&&UI.battleSkillsTick();
}

// ---------- 끝 ----------
function sideFighting(s){return B.units.some(u=>u.side===s&&!u.dead&&!u.fled&&!u.sq.routed&&!u.machine);}
function checkBattleEnd(){
  for(const s of [0,1])if(B.sides[s].rally>0)B.sides[s].rally-=.5;
  if(B.spec.hunt){const left=B.units.filter(u=>u.side===1&&!u.dead&&!u.fled).length;
    if(!sideFighting(0)){finishBattle(1);return;}if(!left){addText(BW/2,BH*.3,'사냥감을 모두 잡았다!','#fff3c4','#2f5f17',2);finishBattle(0,'hunt');return;}
    if(B.time>HUNT_LIMIT){addText(BW/2,BH*.3,'사냥 끝! 남은 짐승은 숲으로 달아났다','#fff','#333',2);finishBattle(0,'hunt-time');}return;}
  const a=sideFighting(0),d=sideFighting(1);
  if(!a||!d){finishBattle(a?0:1);return;}
  if(B.time>TIME_LIMIT){addText(BW/2,BH*.3,'시간이 다 되어 공격군이 물러납니다','#fff','#333',2);finishBattle(1,'timeout');}
}
function finishBattle(winner,why){
  if(B.phase==='end')return;B.phase='end';if(typeof battleAmbience==='function')battleAmbience(null);B.winner=winner;B.why=why;
  // 살아남은 병사를 병과별로 세기
  const res={winner:winner===0?'att':'def',att:{},def:{},offCas:[],fig:B.fig,why,attFood:B.sides[0].food,defFood:B.sides[1].food};
  gdRestore();for(const side of [0,1]){const out=side===0?res.att:res.def;const won=side===winner;
    for(const u of B.units){if(u.side!==side||u.isGen||u.machine)continue;
      let men=0;if(!u.dead){men=u.desert?B.fig*.3:u.fled||u.sq.routed?B.fig*(won?.9:.6):B.fig;}else if(won)men=B.fig*.25;// 도망병은 대부분 돌아오지 않는다 · 이긴 쪽은 부상병 일부가 돌아온다
      if(!won&&!u.dead&&!u.fled&&!u.sq.routed&&!u.desert)men=B.fig*.7;// 진 쪽은 물러나며 흩어진다
      const bag=u.sq.late?(res.late=res.late||{})[u.sq.late]=res.late[u.sq.late]||{}:out;bag[u.type]=(bag[u.type]||0)+men;}
    for(const k in out)out[k]=Math.round(out[k]/10)*10;if(side)for(const c in res.late||{})for(const k in res.late[c])res.late[c][k]=Math.round(res.late[c][k]/10)*10;
    for(const u of B.units)if(u.side===side&&u.isGen){
      if(u.dead)res.offCas.push({id:u.officer.id,fate:u.officerFate==='captured'&&won&&!u.duelCap?'injured':u.officerFate,by:B.sides[1-side].nation});
      else if(!won&&Math.random()<.12)res.offCas.push({id:u.officer.id,fate:'captured',by:B.sides[1-side].nation});}
  }
  gdCas(res);
  if(B.fort){const segs=B.segs.filter(s=>!s.tower);res.wallLeft=segs.reduce((a,s)=>a+(s.dead?0:s.hp/s.mhp),0)/segs.length;res.fortHp=B.segs.map(s=>s.dead?0:Math.round(s.hp/s.mhp*100)/100);}
  // 병기·배: 부서진 것은 잃고, 진 쪽이 끌고 나오지 못한 병기는 절반쯤 버린다 (배는 노 저어 빠져나간다)
  res.gearLost=[{},{}];
  for(const side of [0,1]){const S=B.sides[side],won=side===winner,g={...(S.gearAll||{})},lost=res.gearLost[side];
    const lose=k=>{if(g[k]>0){g[k]--;lost[k]=(lost[k]||0)+1;}};
    for(const u of S.machines||[]){if(u.dead||(!won&&!u.ship&&Math.random()<.5))lose(u.machine);}
    if(side===0)for(const b of B.bridges)if(b.dead||(!won&&Math.random()<.4))lose('transport');
    res[side===0?'attGear':'defGear']=g;}
  res.nat={};for(const u of B.units){if(u.isGen||u.machine)continue;const n=sqNat(u.sq);const e=res.nat[n]=res.nat[n]||{side:u.side,ally:!!u.sq.ally,start:0,alive:0};e.start++;if(!u.dead&&!u.fled)e.alive++;}
  res.stats=[0,1].map(s=>{const us=B.units.filter(u=>u.side===s&&!u.machine);return {start:B.sides[s].start,alive:us.filter(u=>!u.dead&&!u.fled).length,dead:us.filter(u=>u.dead).length,fled:us.filter(u=>u.fled).length};});
  if(B.spec.hunt){res.kills={};res.preyN={};for(const u of B.units)if(u.side===1&&!u.isGen){res.preyN[u.type]=(res.preyN[u.type]||0)+1;if(u.dead)res.kills[u.type]=(res.kills[u.type]||0)+1;}}
  if(B.duelOut)res.duel=B.duelOut;B.result=res;
  if(B.spec.duelMode){setTimeout(()=>{if(B&&B.result===res)closeBattle();},1400);return;}/* 단독 일기토: 결과 창 없이 돌아가 결과는 부른 쪽이 알린다 */
  startEndFx(winner,why);/* 승리·패배 연출 (2.8초) 뒤 결과 창 */
  setTimeout(()=>{if(B&&B.result===res)UI.battleResult(res);},2800);
}
function retreatAll(){if(B.phase!=='fight')return;for(const q of B.squads)if(q.side===B.player&&(!coOn()||canCmd(q)))routSquad(q);addText(BW/2,BH*.3,coOn()?`${mpbNick(mpbMe())} 님의 부대가 물러난다!`:'전군 퇴각!','#fff','#7a1d12',2);}
// 관전 중 결과로 건너뛰기: 남은 싸움은 계산으로 끝낸다
function skipBattle(){if(!B||B.phase==='end')return;const sp=B.spec,r=sp.hunt?huntAuto(sp):autoBattle(mergeAllies(sp));B.phase='end';B.result=r;closeBattle();toast(`${sp.region.displayName} 전투: ${r.winner==='att'?sp.att.nation:sp.def.nation} 승리 (공격 ${fmt(troopsSum(r.att))} · 수비 ${fmt(troopsSum(r.def))} 남음)`,3500);}
function closeBattle(){if(typeof battleAmbience==='function')battleAmbience(null);const r=B.result;const res=B.resolve;B=null;UI.hideBattle();res(r);}

// ---------- 효과 ----------
// 배경색은 '#334'·'#223344'·'#22334499' 어느 꼴이든 받는다 (예전에는 세 글자 꼴이 잘못된 색이 되어 배경이 아무 색으로나 칠해졌다)
const textBg=c=>{const h=String(c||'#333344');return /^#[0-9a-f]{3}$/i.test(h)?'#'+[...h.slice(1)].map(x=>x+x).join('')+'dd':/^#[0-9a-f]{6}$/i.test(h)?h+'dd':h;};
function addText(x,y,s,c,bg,big=1){if(typeof fixJosa==='function')s=fixJosa(s);B.texts.push({x,y,s,c,bg:textBg(bg),t:0,big});}
function updFx(dt){
  for(const f of B.fx)f.t+=dt;B.fx=B.fx.filter(f=>f.t<f.dur);
  for(const t of B.texts)t.t+=dt;B.texts=B.texts.filter(t=>t.t<1.4);
  for(const gr of B.grounds)gr.t+=dt;if(B.grounds.length&&B.grounds[0].t>25)B.grounds=B.grounds.filter(g=>g.t<25);
  B.shake=Math.max(0,B.shake-dt);
}
let audioCtx=null;
function sfxBattle(kind){if(typeof sfx==='function')sfx(kind==='crash'?'crash':kind,{gap:kind==='bow'||kind==='crash'?.08:.15});}

// ---------- 그리기 ----------
const BV={cv:null,ctx:null,mini:null,w:0,h:0,dpr:1};
// 전장을 가리는 단추판의 두께 (화면 점). 0.4초마다 다시 잰다
let VP={t:0,l:0,r:0,b:0,at:-1e9};
function viewPad(){if(B.duel)return {t:0,l:0,r:0,b:0};const now=performance.now();if(now-VP.at<400)return VP;const c=BV.cv.getBoundingClientRect(),q=id=>{const e=$(id);if(!e||e.hidden)return null;const r=e.getBoundingClientRect();return r.width&&r.height?r:null;};
  const top=q('bt-mid'),low=[q('bt-cmds'),q('bt-deploy')].filter(Boolean),dock=[q('bt-skills'),q('bt-sel')].filter(Boolean);
  VP={at:now,t:top?Math.max(0,top.bottom-c.top+12):0,b:low.length?Math.max(0,c.bottom-Math.min(...low.map(r=>r.top))+24):0,l:dock.length?Math.max(0,Math.max(...dock.map(r=>r.right))-c.left+12):0,r:60};return VP;}
// 고른 분대가 단추판에 가려 있으면 보이는 곳까지만 화면을 옮긴다
function camShow(qs){const us=qs.flatMap(aliveUnits);if(!us.length)return;const V=battleView(),P=viewPad(),d=BV.dpr,X=us.map(u=>(u.x-V.x0)*V.s/d),Y=us.map(u=>(u.y-V.y0)*V.s/d);
  const mv=(a,b,lo,hi)=>b-a>hi-lo?a-lo:a<lo?a-lo:b>hi?b-hi:0;// 다 안 들어가면 앞쪽 끝을 맞춘다
  B.cam.x+=mv(Math.min(...X),Math.max(...X),P.l+30,BV.w/d-30)*d/V.s;B.cam.y+=mv(Math.min(...Y),Math.max(...Y),P.t+60,BV.h/d-P.b-10)*d/V.s;}
function battleView(){
  const cv=BV.cv,box=cv.parentElement.getBoundingClientRect();const dpr=Math.min(2,devicePixelRatio||1);
  if(cv.width!==Math.round(box.width*dpr)||cv.height!==Math.round(box.height*dpr)){cv.width=Math.round(box.width*dpr);cv.height=Math.round(box.height*dpr);}
  BV.w=cv.width;BV.h=cv.height;BV.dpr=dpr;
  const base=Math.min(BV.w/BW,BV.h/BH);const s=base*B.cam.z;
  const vw=BV.w/s,vh=BV.h/s;
  // 카메라는 전장 밖으로 나가지 않게 (눈싸움의 camClamp)
  // 단추판·장수 카드에 가린 만큼은 더 움직일 수 있다 (전체 보기에서도 방향키로 가린 곳을 본다)
  const P=viewPad(),k=dpr/s,mx=Math.min(vw,BW)/2,my=Math.min(vh,BH)/2;
  B.cam.x=clampN(B.cam.x,mx-P.l*k,BW-mx+P.r*k);B.cam.y=clampN(B.cam.y,my-P.t*k,BH-my+P.b*k);
  return {s,x0:B.cam.x-vw/2,y0:B.cam.y-vh/2,vw,vh};
}
function battleRender(){
  if(!B||!B.bg)return;
  const ctx=BV.ctx,V=battleView();BV.V=V;
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#22301f';ctx.fillRect(0,0,BV.w,BV.h);
  const sh=B.shake>0?B.shake*14:0;
  ctx.setTransform(V.s,0,0,V.s,(-V.x0+rnd(-sh,sh))*V.s,(-V.y0+rnd(-sh,sh))*V.s);
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(B.bg,0,0,BW,BH);
  const inView=(x,y,m=120)=>x>V.x0-m&&x<V.x0+V.vw+m&&y>V.y0-m&&y<V.y0+V.vh+m*1.5;
  // 배치 구역
  if(B.phase==='deploy'){const z=deployZone(B.player);ctx.fillStyle='rgba(255,236,170,.10)';ctx.strokeStyle='rgba(255,236,170,.55)';ctx.setLineDash([18,12]);ctx.lineWidth=3;
    if(z.fort){const p=B.fort.pts;ctx.beginPath();ctx.moveTo(p[0].x,p[0].y);for(const q of p.slice(1))ctx.lineTo(q.x,q.y);ctx.closePath();ctx.fill();ctx.stroke();}
    else{ctx.fillRect(z.x,z.y,z.w,z.h);ctx.strokeRect(z.x,z.y,z.w,z.h);}ctx.setLineDash([]);}
  // 땅에 박힌 화살
  const ag=BA('arrowG');if(ag)for(const g of B.grounds){if(!inView(g.x,g.y))continue;ctx.globalAlpha=g.t>20?(25-g.t)/5:1;ctx.drawImage(ag,g.x-12,g.y-20,24,24);}ctx.globalAlpha=1;
  // 불
  const fi=BA('fire'),sm=BA('smoke');
  for(const f of B.fires){const fr=Math.floor(B.time*10+f.x)%4;if(sm){ctx.globalAlpha=.55;ctx.drawImage(sm,fr*64,0,64,64,f.x-30,f.y-90,60,60);}ctx.globalAlpha=1;if(fi)ctx.drawImage(fi,fr*64,0,64,64,f.x-28,f.y-50,56,56);}
  // 배다리
  for(const b of B.bridges)if(!b.dead)drawBridge(ctx,b);
  // 쓰러진 병사 (아래에 먼저)
  if(B.sea)drawSeaFx(ctx,V);else for(const u of B.units)if(u.dead&&inView(u.x,u.y))drawUnit(ctx,u);
  // 살아 있는 것과 소품·성벽을 y 순서로
  const things=[];
  for(const u of B.units)if((!u.dead||B.sea)&&!u.fled&&!u.hid&&inView(u.x,u.y))things.push(u);if(B.sea)things.push(...boatThings(inView));
  for(const p of B.props)if(inView(p.x,p.y,200))things.push(p);
  for(const s of B.segs)if(inView(s.x,s.y,260))things.push(s);
  if(B.keep&&inView(B.keep.x,B.keep.y,320)){drawKeepRing(ctx);things.push(B.keep);}
  if(B.sls)for(const l of B.sls)if((!l.dead||B.time-l.deadT<2.5)&&inView(l.dock.x,l.dock.y,200))things.push(l);
  things.sort((a,b)=>a.y-b.y);
  // 발밑 표시 (나라 색, 고른 분대는 금색 고리)
  BI.boxIn=BI.box&&boxBig(BI.box)?boxSquads(BI.box):null;
  for(const u of things){if(!u.sq||u.dead||B.sea&&!u.machine)continue;const sel=BI.boxIn&&BI.boxIn.includes(u.sq)||B.sel.has(u.sq)&&(!BI.boxIn||BI.box.add),hov=BI.hoverSq===u.sq&&!sel;const r=u.machine?u.size*.34:u.mounted?16:12;
    ctx.beginPath();ctx.ellipse(u.x,u.y,r,r*.45,0,0,Math.PI*2);ctx.fillStyle=sqCol(u.sq)+(sel?'cc':hov?'aa':'66');ctx.fill();
    if(sel){ctx.strokeStyle='#ffe9a8';ctx.lineWidth=2;ctx.stroke();}
    else if(hov){ctx.strokeStyle=u.side===B.player?'rgba(255,255,255,.75)':'rgba(255,120,100,.9)';ctx.lineWidth=1.5;ctx.stroke();}
    if(u.isGen&&!u.dead){const rc=genRoleCol(u),pr=.5+.5*Math.sin(B.time*3+u.id);ctx.save();ctx.globalAlpha=.26+.14*pr;ctx.fillStyle=rc;ctx.beginPath();ctx.ellipse(u.x,u.y,r+26,(r+26)*.45,0,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=1;ctx.strokeStyle=rc;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(u.x,u.y,r+10+pr*5,(r+10+pr*5)*.45,0,0,Math.PI*2);ctx.stroke();ctx.restore();}}
  for(const t of things){if(t.isBoat){drawBoat(ctx,t);continue;}if(B.sea&&t.sq&&!t.dead&&!t.machine)seaFoot(ctx,t);if(t.isKeep)drawKeep(ctx,t);else if(t.sl)drawSL(ctx,t);else if(t.sq)drawUnit(ctx,t);else if(t.mhp!=null)drawSeg(ctx,t);else drawProp(ctx,t);}
  if(B.fort)drawPlanting(ctx,inView);
  // 화살
  const ar=BA('arrow'),fa=BA('fireArrow'),sg=BA('singijeon'),sgSmoke=BA('powderFx');
  for(const a of B.arrows){
    if(!inView(a.x,a.y))continue;
    if(a.gun){drawShot(ctx,a);continue;}
    if(a.hwacha&&sg)drawSingijeon(ctx,a,sg,sgSmoke);
    else{
      const im=a.fire?fa:ar;if(!im)continue;
      const ang=Math.atan2(a.vy-a.vz,a.vx),s=a.bolt?56:32;
      ctx.save();ctx.translate(a.x,a.y-a.z);ctx.rotate(ang);ctx.drawImage(im,-s/2,-s/2,s,s);ctx.restore();
    }
    ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(a.x-4,a.y-1,8,2);}
  // 투석기 돌 (그림자와 함께)
  for(const s of B.stones){if(!inView(s.x,s.y))continue;ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(s.x,s.y,10,4,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=s.fire?'#e0702a':'#5d5a55';ctx.strokeStyle='#2b2926';ctx.lineWidth=2;ctx.beginPath();ctx.arc(s.x,s.y-s.z,9,0,Math.PI*2);ctx.fill();ctx.stroke();
    if(s.fire){ctx.fillStyle='rgba(255,190,80,.5)';ctx.beginPath();ctx.arc(s.x,s.y-s.z,15,0,Math.PI*2);ctx.fill();}}
  // 먼지
  const du=BA('dust'), powder=BA('powderFx');
  for(const f of B.fx){
    if(f.t<0||drawPowderEffect(ctx,f,powder))continue;
    if(f.k==='flash'||f.k==='rocketFlare'){drawFlash(ctx,{...f,size:f.size*.35});continue;}
    if(du){const fr=Math.min(3,Math.floor(f.t/f.dur*4));ctx.drawImage(du,fr*64,0,64,64,f.x-f.size/2,f.y-f.size*.8,f.size,f.size);}
  }
  // 이동 목표 표시
  for(const q of B.sel){if(q.tx!=null&&q.side===B.player){ctx.strokeStyle='rgba(255,233,168,.8)';ctx.lineWidth=2;ctx.setLineDash([8,8]);const c=squadCenter(q);ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(q.tx,q.ty);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(q.tx,q.ty,10,0,Math.PI*2);ctx.stroke();}
    if(q.order==='attack'&&q.target){const tc=squadCenter(q.target);ctx.strokeStyle='rgba(255,110,90,.85)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(tc.x,tc.y,26,0,Math.PI*2);ctx.stroke();}}
  // 오른쪽 끌기 중: 분대들이 설 자리와 바라볼 쪽을 미리 보여 준다
  if(BI.rdrag&&Math.hypot(BI.rdrag.p1.x-BI.rdrag.p0.x,BI.rdrag.p1.y-BI.rdrag.p0.y)>16){const sel=[...B.sel].filter(q=>q.side===B.player&&!q.routed&&aliveUnits(q).length&&!q.ship);
    const a=BI.rdrag.w0,b=BI.rdrag.w1;ctx.strokeStyle='rgba(255,233,168,.9)';ctx.lineWidth=3;ctx.setLineDash([12,8]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);
    for(const s of lineSlots(sel,a,b)){const c=Math.cos(s.dir),sn=Math.sin(s.dir),hw=(s.q.ut.cls==='cav'||s.q.ut.cls==='hacav'?50:33)*Math.ceil(Math.sqrt(aliveUnits(s.q).length*3.2))/2;
      ctx.fillStyle='rgba(255,233,168,.22)';ctx.strokeStyle='rgba(255,233,168,.85)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(s.x+sn*hw,s.y-c*hw);ctx.lineTo(s.x-sn*hw,s.y+c*hw);ctx.lineTo(s.x-sn*hw-c*26,s.y+c*hw-sn*26);ctx.lineTo(s.x+sn*hw-c*26,s.y-c*hw-sn*26);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(s.x+c*10,s.y+sn*10);ctx.lineTo(s.x+c*34,s.y+sn*34);ctx.stroke();ctx.beginPath();ctx.moveTo(s.x+c*34,s.y+sn*34);ctx.lineTo(s.x+c*24-sn*8,s.y+sn*24+c*8);ctx.lineTo(s.x+c*24+sn*8,s.y+sn*24-c*8);ctx.closePath();ctx.fillStyle='rgba(255,233,168,.9)';ctx.fill();}}
  // 베기 궤적: 부채꼴 호가 번쩍였다 사라진다
  if(B.slashes&&B.slashes.length){const now=performance.now();B.slashes=B.slashes.filter(z=>now-z.t0<220);
    for(const z of B.slashes){const k=(now-z.t0)/220;ctx.save();ctx.globalAlpha=(1-k)*.95;ctx.lineCap='round';
      for(let i=0;i<3;i++){ctx.strokeStyle=i===0?(z.hit?'#fff6d0':'#cfd8e0'):i===1?(z.hit?'rgba(255,200,90,.7)':'rgba(200,210,220,.5)'):'rgba(255,255,255,.35)';ctx.lineWidth=(z.hit?9:6)-i*2.5;
        ctx.beginPath();ctx.ellipse(z.x,z.y,z.r*(.75+i*.1+k*.2),z.r*(.45+i*.06+k*.12),0,z.a-1.1+k*.5,z.a+1.1+k*.5);ctx.stroke();}ctx.restore();}}
  // 명령 표시: 누른 곳에 고리가 퍼졌다가 사라진다
  if(B.pings&&B.pings.length){const now=performance.now();B.pings=B.pings.filter(g=>now-g.t0<650);
    for(const g of B.pings){const k=(now-g.t0)/650,atk=g.kind==='attack';ctx.globalAlpha=1-k;ctx.strokeStyle=atk?'#ff6b55':'#ffe27a';ctx.lineWidth=atk?4:3;
      ctx.beginPath();ctx.ellipse(g.x,g.y,(atk?24:10)+k*(atk?22:26),((atk?24:10)+k*(atk?22:26))*.5,0,0,Math.PI*2);ctx.stroke();
      if(!atk){ctx.beginPath();ctx.moveTo(g.x,g.y-34+k*14);ctx.lineTo(g.x-7,g.y-46+k*14);ctx.lineTo(g.x+7,g.y-46+k*14);ctx.closePath();ctx.fillStyle='#ffe27a';ctx.fill();}}
    ctx.globalAlpha=1;}
  drawNight(ctx,V);// 밤 어둠 (sky.js)
  // 분대 깃발 (화면 크기 그대로)
  ctx.setTransform(1,0,0,1,0,0);
  for(const q of B.squads){const c=squadCenter(q);if(!c.n||!inView(c.x,c.y))continue;if(B.spec.duelMode&&!q.general)continue;/* 단독 일기토: 구경꾼 머리표는 숨김 */drawBanner(ctx,q,c,V);}
  for(const u of B.units)if(u.isGen&&!u.dead&&!u.fled&&inView(u.x,u.y))drawGenPlate(ctx,u,V);
  if(B.duel)drawFieldDuel(ctx,V);if(B.pickDuel)drawDuelPick(ctx,V);
  drawGateMark(ctx,V);
  for(const t of B.texts){let sx=(t.x-V.x0)*V.s,sy=(t.y-V.y0)*V.s-t.t*40*BV.dpr;const a=t.t>1?1-(t.t-1)/.4:1;
    let big=t.big;/* 좁은 화면: 글이 화면보다 길면 줄여서 다 보이게 */if(BV.w<1000*BV.dpr){ctx.font=`bold ${Math.round(15*big*BV.dpr)}px "Malgun Gothic",sans-serif`;const w0=ctx.measureText(String(t.s)).width+18*BV.dpr,mx=BV.w-12*BV.dpr;if(w0>mx)big*=mx/w0;const hw=Math.min(w0,mx)/2+5*BV.dpr;if(sx>-hw&&sx<BV.w+hw)sx=clampN(sx,hw,BV.w-hw);}ctx.globalAlpha=a;ctx.font=`bold ${Math.round(15*big*BV.dpr)}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    const message=String(t.s),mark=message.match(/^(🎮|🎥)\s*/u),label=mark?message.slice(mark[0].length):message;
    const icon=mark&&battleIconArt(BATTLE_TEXT_ICONS[mark[1]]),size=18*big*BV.dpr,tw=ctx.measureText(label).width;
    const w=tw+(icon?size:0)+14*BV.dpr;ctx.fillStyle=t.bg;roundRect(ctx,sx-w/2,sy-13*big*BV.dpr,w,26*big*BV.dpr,6*BV.dpr);ctx.fill();
    ctx.fillStyle=t.c;drawBattleIconLabel(ctx,label,sx,sy,tw,icon,size);ctx.globalAlpha=1;}
  if(typeof drawSays==='function')drawSays(ctx,V);// 장수들의 말풍선 (warcry.js)
  // 고르는 상자
  if(BI.box&&boxBig(BI.box))drawBox(ctx,BI.box);
  if(B.weather.id==='snow'){ctx.fillStyle='rgba(225,232,245,.14)';ctx.fillRect(0,0,BV.w,BV.h);ctx.fillStyle='rgba(255,255,255,.85)';
    for(let i=0;i<120;i++){const x=((i*173.3+B.time*(20+B.weather.wx)+Math.sin(B.time*1.3+i)*18)%BV.w+BV.w)%BV.w,y=(i*97.1+B.time*(55+i%5*9))%BV.h,r=(1.2+i%3*.7)*BV.dpr;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}}
  // 비
  else if(B.weather.wet){ctx.fillStyle='rgba(20,30,45,.22)';ctx.fillRect(0,0,BV.w,BV.h);ctx.strokeStyle='rgba(200,215,235,.35)';ctx.lineWidth=1*BV.dpr;ctx.beginPath();
    for(let i=0;i<140;i++){const x=(i*137.5+B.time*(80+B.weather.wx))%BV.w,y=(i*89.3+B.time*700)%BV.h;ctx.moveTo(x,y);ctx.lineTo(x+B.weather.wx*.08*BV.dpr-3,y+14*BV.dpr);}ctx.stroke();}
  if(B.watch&&B.follow)drawWatchCaption(ctx);
  drawMinimap();
}
function roundRect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function drawMachine(ctx,u){
  if(!u.ship&&BA('s_'+u.machine)){drawMachineSheet(ctx,u,BA('s_'+u.machine));return;}
  const im=BA('g_'+u.machine);if(!im)return;const s=u.size;
  let x=u.x,y=u.y;
  if(u.ship)y+=Math.sin(B.time*2+u.id)*2;// 물결에 흔들림
  if(u.anim){const p=u.anim.t/u.anim.dur;x+=u.facing*Math.sin(p*Math.PI)*(u.machine==='ram'?14:-5);}
  if(u.dead){if(u.ship){const t=B.time-u.deadT;if(t>3)return;ctx.globalAlpha=Math.max(0,1-t/3);y+=t*8;}else ctx.globalAlpha=.55;}
  if(u.hitT>0)ctx.globalAlpha*=.75;
  if(u.facing<0){ctx.save();ctx.translate(x,y);ctx.scale(-1,1);ctx.drawImage(im,-s/2,-s*113/128,s,s);ctx.restore();}
  else ctx.drawImage(im,x-s/2,y-s*113/128,s,s);
  ctx.globalAlpha=1;
  if(u.burnT>0&&!u.dead){const fi=BA('fire');if(fi){const fr=Math.floor(B.time*10+u.id)%4;ctx.drawImage(fi,fr*64,0,64,64,x-24,y-s*.7,48,48);}}
  if(!u.dead){const w=Math.min(70,s*.5),yy=y-s*.92;ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(x-w/2-1,yy-1,w+2,6);ctx.fillStyle=u.hp/u.mhp>.5?'#d6b07a':'#e0634e';ctx.fillRect(x-w/2,yy,w*Math.max(0,u.hp/u.mhp),4);}
}
function drawBridge(ctx,b){
  const rv=B.river,im=BA('g_transport');const x0=rv.x-rv.hw-14,x1=rv.x+rv.hw+14;
  if(im){for(let i=0;i<3;i++){const cx=rv.x+(i-1)*rv.hw*.62;ctx.drawImage(im,cx-48,b.y-60,96,96);}}
  // 배 위에 깐 널판
  ctx.fillStyle=b.hp<b.mhp*.4?'#6b4a2e':'#8a6440';ctx.fillRect(x0,b.y-14,x1-x0,24);
  ctx.strokeStyle='rgba(40,25,10,.6)';ctx.lineWidth=2;ctx.beginPath();for(let x=x0+12;x<x1;x+=16){ctx.moveTo(x,b.y-14);ctx.lineTo(x,b.y+10);}ctx.stroke();
  ctx.strokeStyle=B.sides[b.side].color;ctx.lineWidth=3;ctx.strokeRect(x0,b.y-14,x1-x0,24);
  if(b.hp<b.mhp&&B.cam.z>1.1){const w=80;ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(rv.x-w/2,b.y-26,w,5);ctx.fillStyle='#d6b07a';ctx.fillRect(rv.x-w/2,b.y-26,w*b.hp/b.mhp,5);}
}
function drawUnit(ctx,u){
  if(u.machine){drawMachine(ctx,u);return;}
  let sheet=unitSheet(u.sprite,sqNat(u.sq));if(!sheet)return;
  // 직접 조종 중인 장수: 발밑에 금빛 고리, 가려는 곳에 표시
  if(u===B.ctrl&&!u.dead){const t=B.time*4;ctx.save();ctx.strokeStyle='#ffd54a';ctx.lineWidth=3;ctx.globalAlpha=.75+.25*Math.sin(t);ctx.beginPath();ctx.ellipse(u.x,u.y+2,30,13,0,0,Math.PI*2);ctx.stroke();
    if(B.ctrlTo){ctx.globalAlpha=.8;ctx.beginPath();ctx.ellipse(B.ctrlTo.x,B.ctrlTo.y,14,6,0,0,Math.PI*2);ctx.stroke();}ctx.restore();}
  let row=2,col=2;
  if(u.dead){row=u.pose;col=0;}
  else if(u.fallT>0){row=2;col=0;}
  else if(u.anim){row=u.anim.row;col=Math.min(3,Math.floor(u.anim.t/u.anim.dur*4));}
  else if(u.hitT>0&&!u.isGen){row=4;col=Math.min(3,Math.floor((.2-u.hitT)/.2*4));}
  else if(u.moving){row=u.fy<0?5:0;col=Math.floor(u.walk)%4;}
  else if(u.sq.ut.cls==='support'&&!u.isGen&&Math.floor(B.time*1.3+u.id)%5===0){row=1;col=Math.floor(B.time*6)%4;}
  let vertical=false;
  if(u.motionY&&!u.dead&&!(u.fallT>0)&&!(u.hitT>0)&&(!u.anim||row===1||row===3)){
    const src=eraMotionPath(u.sprite), alt=src&&unitSheet(u.sprite,sqNat(u.sq),src);
    if(alt){
      sheet=alt;vertical=true;
      const up=u.motionY<0?1:0;
      if(u.anim)row=2+up;
      else if(u.moving)row=up;
      else{row=2+up;col=0;}
    }
  }
  const s=u.size,flip=!vertical&&u.facing<0;
  if(u.isGen&&!u.dead)drawGenFlag(ctx,u);
  if(u.dead){ctx.globalAlpha=.85;}
  const cy=B.endFx&&u.cheerY?u.cheerY:0;/* 승리 환호: 들썩임 */
  if(flip){ctx.save();ctx.translate(u.x,u.y-cy);ctx.scale(-1,1);ctx.drawImage(sheet,col*96,row*96,96,96,-s/2,-s*84/96,s,s);ctx.restore();}
  else ctx.drawImage(sheet,col*96,row*96,96,96,u.x-s/2,u.y-cy-s*84/96,s,s);
  ctx.globalAlpha=1;
  // 체력 막대 (다친 병사와 장수)
  if(!u.dead&&!u.isGen&&u.hp<u.mhp&&B.cam.z>1.4){const w=u.isGen?34:20;const y=u.y-s*.9;ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(u.x-w/2-1,y-1,w+2,5);ctx.fillStyle=u.isGen?'#ffd54a':u.hp/u.mhp>.5?'#7ad36b':'#e0634e';ctx.fillRect(u.x-w/2,y,w*Math.max(0,u.hp/u.mhp),3);}
}
function drawSeg(ctx,s){
  let k=s.key;if(s.dead){k='rubble';}else if(s.hp<s.mhp*.5){k=s.gate?(s.hp<s.mhp*.25?'gate2':'gate1'):s.tower?'tower1':k+'1';}
  const im=BA(k);if(!im)return;const size=s.dead?s.size*.8:s.size;
  if(s.hitT&&B.time-s.hitT<.08){ctx.globalAlpha=.8;}
  // 성문 그림은 바닥선이 성벽보다 아래에 있어 조금 올려 그린다
  ctx.drawImage(im,s.x-size/2,s.y-size*((s.gate&&!s.dead)?216:228)/256,size,size);ctx.globalAlpha=1;
  if(!s.dead&&s.hp<s.mhp&&B.cam.z>1.2){const w=60;ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(s.x-w/2,s.y-size*.75,w,5);ctx.fillStyle='#d6b07a';ctx.fillRect(s.x-w/2,s.y-size*.75,w*s.hp/s.mhp,5);}
}
// 분대 머리표의 명령 그림: 무엇을 하고 있는지 한눈에
function battleIconArt(key){
  const src=key&&uicPath(key);
  return src?img(src):null;
}
function drawBattleIconLabel(ctx,label,x,y,width,icon,size){
  if(icon)ctx.drawImage(icon,x-(width+size)/2,y-size/2,size,size);
  ctx.fillText(label,x+(icon?size/2:0),y);
}
const BATTLE_TEXT_ICONS={'🎮':'directCommand','🎥':'autoPresentation'};
function orderIcon(q){if(q.routed)return '💨';if(B.ctrl&&B.ctrl.sq===q)return '🎮';if(q.follow)return '🚩';if(q.stay)return '⛔';if(q.order==='attack'||aliveUnits(q).some(u=>u.target))return '⚔';if(q.tx!=null)return '➜';return '·';}
function drawProp(ctx,p){const im=BA(p.k);if(!im)return;ctx.drawImage(im,p.x-p.size/2,p.y-p.size*.9,p.size,p.size);}
function drawBanner(ctx,q,c,V){
  const d=BV.dpr;const mu=q.machine?q.units[0]:null;const sx=(c.x-V.x0)*V.s,sy=(c.y-V.y0)*V.s-((mu?mu.size*.95:48)*V.s+18*d);
  const al=aliveUnits(q).filter(u=>!u.isGen).length,order=q.side===B.player&&!mu&&canCmd(q)?orderIcon(q):'';
  const commandIcon=order==='🎮'?battleIconArt('directCommand'):null,iconSize=16*d;
  const label=(typeof coTag==='function'?coTag(q):'')+(q.ally?'🤝':'')+(order==='🎮'?'':order)+(q.elite?q.elite.icon:'')+(mu?q.name:`${q.ut.name} ${al*B.fig}`)+(q.ladN>0&&q.side===B.player&&B.fort?` 🪜${q.ladN}`:'')+(q.group?` [${q.group}]`:'');
  ctx.font=`bold ${Math.round(12*d)}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
  const tw=ctx.measureText(label).width,w=Math.max(tw+(commandIcon?iconSize:0)+12*d,46*d);const col=sqDark(q);
  ctx.globalAlpha=q.routed?.6:.92;ctx.fillStyle=col;roundRect(ctx,sx-w/2,sy-9*d,w,18*d,4*d);ctx.fill();
  if(BI.boxIn&&BI.boxIn.includes(q)){ctx.strokeStyle='#7dff95';ctx.lineWidth=2.5*d;ctx.stroke();}else if(B.sel.has(q)){ctx.strokeStyle='#ffe9a8';ctx.lineWidth=2*d;ctx.stroke();}
  else if(BI.hoverSq===q){ctx.strokeStyle=q.side===B.player?'rgba(255,255,255,.8)':'#ff8a75';ctx.lineWidth=1.5*d;ctx.stroke();}
  ctx.fillStyle='#fff';drawBattleIconLabel(ctx,label,sx,sy,tw,commandIcon,iconSize);
  // 사기 막대
  if(mu){ctx.globalAlpha=1;if(q.fire){ctx.fillStyle='#ffb35a';ctx.fillText('🔥',sx+w/2+8*d,sy);}return;}
  ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(sx-w/2,sy+10*d,w,4*d);ctx.fillStyle=q.morale>50?'#8fd16a':q.morale>25?'#e9c25a':'#e0634e';ctx.fillRect(sx-w/2,sy+10*d,w*q.morale/100,4*d);
  ctx.globalAlpha=1;
  const icon=q.routed||q.morale<28||q.confT>0?'down':q.boostT>0||q.chargeT>0||q.morale>=85?'up':q.alertT>0?'alert':null;
  if(icon){const im=BA(icon);if(im)ctx.drawImage(im,sx+w/2+2*d,sy-12*d,24*d,24*d);}
}
function drawMinimap(){
  const m=BV.mini;if(!m)return;const g=m.getContext('2d');const W=m.width,H=m.height;
  g.clearRect(0,0,W,H);g.globalAlpha=.9;g.drawImage(B.bg,0,0,W,H);g.globalAlpha=1;
  const sx=W/BW,sy=H/BH;
  if(B.fort){g.strokeStyle='#d8c39a';g.lineWidth=1.5;g.beginPath();const p=B.fort.pts;g.moveTo(p[0].x*sx,p[0].y*sy);for(const q of p.slice(1))g.lineTo(q.x*sx,q.y*sy);g.closePath();g.stroke();}
  if(B.fort){const gt=B.segs.find(s=>s.gate);if(gt){g.fillStyle=gt.dead?'#888':'#ffcf5a';g.beginPath();g.arc(gt.x*sx,gt.y*sy,4,0,Math.PI*2);g.fill();g.strokeStyle='#3a2a10';g.lineWidth=1;g.stroke();}}
  if(B.keep){g.fillStyle=B.keep.cap>0?'#ff6a4a':'#9fd0ff';g.strokeStyle='#fff';g.lineWidth=1.5;g.fillRect(B.keep.x*sx-5,B.keep.y*sy-4,10,8);g.strokeRect(B.keep.x*sx-5,B.keep.y*sy-4,10,8);}
  for(const b of B.bridges)if(!b.dead){g.fillStyle='#8a6440';g.fillRect((B.river.x-B.river.hw)*sx,b.y*sy-1.5,B.river.hw*2*sx,3);}
  for(const u of B.units){if(u.dead||u.fled||u.hid)continue;g.fillStyle=u.isGen?'#ffd54a':sqCol(u.sq);const z=u.machine?5:u.isGen?3:2;
    if(u.machine){g.strokeStyle='#fff';g.lineWidth=1;g.strokeRect(u.x*sx-z/2,u.y*sy-z/2,z,z);}g.fillRect(u.x*sx-z/2,u.y*sy-z/2,z,z);}
  for(const u of B.units){if(!u.isGen||u.dead||u.fled)continue;g.fillStyle=genRoleCol(u);g.strokeStyle=sqDark(u.sq);g.lineWidth=1.5;g.beginPath();g.arc(u.x*sx,u.y*sy,u===B.ctrl?5:4,0,Math.PI*2);g.fill();g.stroke();}
  const V=BV.V;if(V){g.strokeStyle='#fff';g.lineWidth=1;g.strokeRect(V.x0*sx,V.y0*sy,V.vw*sx,V.vh*sy);}
}

// ---------- 조작 ----------
const BI={box:null,drag:null,pan:null,keys:new Set(),last:null};
function bScreen(e){const r=BV.cv.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
function bWorld(p){const V=BV.V||battleView();return {x:V.x0+p.x*BV.dpr/V.s,y:V.y0+p.y*BV.dpr/V.s};}
function unitAt(w,side,r=26){let best=null,bd=1e18;for(const u of B.units){if(u.dead||u.fled||(side!=null&&u.side!==side))continue;
  const cy=u.machine?u.y-u.size*.35:u.y-26,rr=u.machine?Math.max(r,u.size*.42):r;const d=(u.x-w.x)**2+(cy-w.y)**2;if(d<rr*rr&&d<bd){bd=d;best=u;}}return best;}
// 분대 고르기를 쉽게: 깃발(머리표) → 병사 → 분대가 차지한 넓이 순으로 찾는다 (p는 화면 좌표)
function bannerRect(q,c,V){const d=BV.dpr,mu=q.machine?q.units[0]:null;const sx=(c.x-V.x0)*V.s,sy=(c.y-V.y0)*V.s-((mu?mu.size*.95:48)*V.s+18*d);return {x:sx/d,y:sy/d,hw:34,hh:12};}
function squadAt(p,side){if(!B)return null;const V=BV.V||battleView(),w=bWorld(p);
  const pool=B.squads.filter(q=>(side==null||q.side===side)&&!(q.side===B.player&&q.routed&&false)&&aliveUnits(q).length);
  // 1) 깃발
  for(const q of pool){const r=bannerRect(q,squadCenter(q),V);if(Math.abs(p.x-r.x)<=r.hw&&Math.abs(p.y-r.y)<=r.hh+(q.general&&!q.general.dead?8:0))return q;}
  // 2) 병사 (조금 넉넉하게)
  const u=unitAt(w,side,30);if(u)return u.sq;
  // 3) 분대가 서 있는 넓이 안 (화면에서 너무 작으면 넓혀 잡는다)
  const pad=Math.max(14,16/V.s*BV.dpr);let best=null,bd=1e18;
  for(const q of pool){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const v of q.units){if(v.dead||v.fled)continue;x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y-(v.machine?v.size*.6:44));y1=Math.max(y1,v.y);}
    if(w.x<x0-pad||w.x>x1+pad||w.y<y0-pad||w.y>y1+pad)continue;const c=squadCenter(q),dd=(c.x-w.x)**2+(c.y-20-w.y)**2;if(dd<bd){bd=dd;best=q;}}
  return best;}
// 명령을 내린 곳에 잠깐 퍼지는 표시 (이동 = 금빛, 공격 = 붉은빛)
function orderPing(x,y,kind){if(!B)return;B.pings=B.pings||[];B.pings.push({x,y,kind,t0:performance.now()});if(B.pings.length>12)B.pings.shift();}
// 오른쪽 끌기: 고른 분대들을 그은 선을 따라 나란히 세우고, 적이 있는 쪽을 보게 한다
function lineSlots(sel,a,b){const L=Math.hypot(b.x-a.x,b.y-a.y)||1,ux=(b.x-a.x)/L,uy=(b.y-a.y)/L;const S0=lineSlots0(sel,a,b,L,ux,uy);return S0;}
function lineSlots0(sel,a,b,L,ux,uy){
  // 선과 수직인 두 방향 가운데 적 무리 쪽을 앞으로
  const foes=B.squads.filter(q=>q.side!==B.player&&!q.routed&&aliveUnits(q).length);let fx=B.player===0?BW:0,fy=(a.y+b.y)/2;
  if(foes.length){fx=0;fy=0;for(const f of foes){const c=squadCenter(f);fx+=c.x;fy+=c.y;}fx/=foes.length;fy/=foes.length;}
  let nx=-uy,ny=ux;const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;if((fx-mx)*nx+(fy-my)*ny<0){nx=-nx;ny=-ny;}
  // 지금 선 방향으로 놓인 차례대로 자리를 주면 서로 엇갈리지 않는다
  const dir=Math.atan2(ny,nx),proj=q=>{const c=squadCenter(q);return (c.x-a.x)*ux+(c.y-a.y)*uy;};
  // 줄 하나에 차례대로 (off = 적 반대쪽으로 물러선 거리). 분대 폭을 재서 서로 겹치지 않게, 줄이 짧으면 양옆으로 넘쳐 놓는다
  const GAP=24;
  const put=(list,a1,b1,off)=>{list.sort((p,q)=>proj(p)-proj(q));const n=list.length,L1=Math.hypot(b1.x-a1.x,b1.y-a1.y)||1,vx=(b1.x-a1.x)/L1,vy=(b1.y-a1.y)/L1;
    const ws=list.map(sqWidth),tot=ws.reduce((x,y)=>x+y,0)+GAP*(n-1),extra=n>1&&tot<L1?(L1-tot)/(n-1):0;
    let t=(L1-(tot+extra*(n-1)))/2;const mx0=(a1.x+b1.x)/2,my0=(a1.y+b1.y)/2;
    return list.map((q,i)=>{const cpos=t+ws[i]/2;t+=ws[i]+GAP+extra;const along=cpos-L1/2,bx=mx0+vx*along,by=my0+vy*along;
      return {q,c:squadCenter(q),x:clampN(bx-nx*off,30,BW-30),y:clampN(by-ny*off,B.yMin,B.yMax),dir,along,w:ws[i]};});};
  const G0={front:[],back:[],flank:[]};for(const q of sel){const g=SQ_GRP(q);G0[q.machine||g==='archer'||g==='etc'?'back':g==='cav'?'flank':'front'].push(q);}
  if([G0.front,G0.back,G0.flank].filter(x=>x.length).length<=1)return put(sel.slice(),a,b,0);
  const out=[],fr=G0.front.length?G0.front:G0.back.splice(0);const F=put(fr,a,b,0);out.push(...F);
  const depF=Math.max(...fr.map(sqDepth));
  if(G0.back.length){const depB=Math.max(...G0.back.map(sqDepth));out.push(...put(G0.back,a,b,Math.max(70,depF/2+depB/2+GAP)));}
  if(G0.flank.length){const fl=G0.flank.sort((p,q)=>proj(p)-proj(q)),half=Math.ceil(fl.length/2);
    // 앞줄 양 끝 바깥에서부터 기병 분대 폭만큼씩
    let lo=Math.min(...F.map(o=>o.along-o.w/2)),hi=Math.max(...F.map(o=>o.along+o.w/2));const mx0=(a.x+b.x)/2,my0=(a.y+b.y)/2;
    fl.forEach((q,i)=>{const left=i<half,w=sqWidth(q);let along;if(left){along=lo-GAP-w/2;lo=along-w/2;}else{along=hi+GAP+w/2;hi=along+w/2;}
      const bx=mx0+ux*along,by=my0+uy*along;out.push({q,c:squadCenter(q),x:clampN(bx-nx*20,30,BW-30),y:clampN(by-ny*20,B.yMin,B.yMax),dir});});}
  return out;}
// ---------- 전술 명령: 병과마다 다른 역할을 한 번에 ----------
const TACTICS={break:{name:'정면 돌파',icon:'🗡️',key:'KeyB',kb:'B',desc:'보병·창병이 쐐기진으로 진격, 궁병은 뒤따르며 사격, 기병은 기다렸다가 맞붙으면 돌격'},
  flank:{name:'측면 포위',icon:'🌀',key:'KeyN',kb:'N',desc:'보병·창병이 정면을 막고, 기병이 둘로 나뉘어 양옆으로 돌아 적 뒤를 침, 궁병은 뒤에서 사격'},
  hold:{name:'굳게 버티기',icon:'🏯',key:'KeyM',kb:'M',desc:'창·방패는 방진, 보병은 횡대로 앞줄을 지키고 활·쇠뇌는 뒷줄에서 쏘고, 기병은 양 끝에 있다가 다가온 적을 역습. 앞줄에 이동·공격을 명령하면 뒷줄도 차례를 지키며 따라감'},
  lure:{name:'유인 후퇴',icon:'🎣',key:'Comma',kb:',',desc:'앞 분대가 물러나며 적을 끌어들이고, 양옆에 숨은 기병과 함께 돌아서 들이침 (적이 쫓아오면 또는 15초 뒤)'}};
function tacSquads(){const mine=B.squads.filter(q=>q.side===B.player&&!q.routed&&aliveUnits(q).length&&!q.ship&&q.machine!=='ram'&&q.machine!=='catapult'&&canCmd(q)&&!(B.ctrl&&!B.ctrl.dead&&q===B.ctrl.sq&&q.follow));
  const sel=mine.filter(q=>B.sel.has(q));return sel.length>=2?sel:mine;}
const tFoes=()=>B.squads.filter(q=>q.side!==B.player&&!q.routed&&aliveUnits(q).length&&!q.ship);
function tCenter(list){let x=0,y=0;for(const q of list){const c=squadCenter(q);x+=c.x;y+=c.y;}return list.length?{x:x/list.length,y:y/list.length}:null;}
function tMove(q,x,y,engage,dir){const c=squadCenter(q);q.x=c.x;q.y=c.y;issue(q,'move',x,y);if(dir!=null)q.dir=dir;layoutSquad(q);q.amove=engage?{x:q.tx,y:q.ty}:null;q.manualT=B.time;q.stay=false;q.manualMove=!engage;}
function tAttackNear(q,from){const fs=tFoes();if(!fs.length)return;const c=from||squadCenter(q);const t=fs.map(f=>({f,d:Math.hypot(squadCenter(f).x-c.x,squadCenter(f).y-c.y)})).sort((a,b)=>a.d-b.d)[0].f;issue(q,'attack',0,0,t);q.manualT=B.time;q.stay=false;q.amove=null;}
function tForm(q,f){if(q.machine||q.keepF)return;/* 진영 유지를 켠 분대는 고른 진형 그대로 */q.formation=f;layoutSquad(q);}
function useTactic(kind){if(!B||B.watch||B.phase!=='fight')return;const T=TACTICS[kind];if(!T)return;
  if((B.tacCd||0)>B.time){addText(B.cam.x,B.cam.y,`전술은 ${Math.ceil(B.tacCd-B.time)}초 뒤에 다시 내릴 수 있습니다`,'#fff','#334',1);return;}
  const qs=tacSquads(),foes=tFoes();if(!qs.length||!foes.length)return;
  const O=tCenter(qs),E=tCenter(foes);let fx=E.x-O.x,fy=E.y-O.y;const fl=Math.hypot(fx,fy)||1;fx/=fl;fy/=fl;const lx=-fy,ly=fx,dir=Math.atan2(fy,fx);
  const G0={front:[],arch:[],cav:[]};for(const q of qs){const g=SQ_GRP(q);G0[q.machine||g==='archer'||g==='etc'?'arch':g==='cav'?'cav':'front'].push(q);}
  if(!G0.front.length&&G0.cav.length&&kind!=='flank'){G0.front=G0.cav;G0.cav=[];}
  const st={kind,t0:B.time,fx,fy,lx,ly,dir,front:G0.front.map(q=>q.id),arch:G0.arch.map(q=>q.id),cav:G0.cav.map(q=>({id:q.id,phase:'wait'})),done:false};
  const F=tCenter(G0.front)||O;
  if(kind==='break'){
    G0.front.forEach(q=>{tForm(q,'wedge');const c=squadCenter(q);tMove(q,E.x+(c.x-F.x)*.5,E.y+(c.y-F.y)*.5,true,dir);});
    G0.arch.forEach(q=>{const c=squadCenter(q);tMove(q,E.x-fx*230+(c.x-O.x)*.6,E.y-fy*230+(c.y-O.y)*.6,true,dir);});
    G0.cav.forEach(q=>{issue(q,'hold');q.stay=true;q.manualT=B.time;});}
  if(kind==='flank'){
    G0.front.forEach(q=>{tForm(q,'line');const c=squadCenter(q);tMove(q,E.x-fx*60+(c.x-F.x)*.7,E.y-fy*60+(c.y-F.y)*.7,true,dir);});
    G0.arch.forEach(q=>{const c=squadCenter(q);tMove(q,E.x-fx*240+(c.x-O.x)*.6,E.y-fy*240+(c.y-O.y)*.6,true,dir);});
    // 기병: 양쪽으로 나눠 적의 옆으로 크게 돌아간다
    const cv=G0.cav.slice().sort((a,b)=>{const ca=squadCenter(a),cb=squadCenter(b);return (ca.x*lx+ca.y*ly)-(cb.x*lx+cb.y*ly);});const half=Math.ceil(cv.length/2);
    st.cav=cv.map((q,i)=>{const s=i<half?-1:1;const wx=E.x+lx*s*380-fx*40,wy=E.y+ly*s*380-fy*40;tMove(q,wx,wy,false,dir);return {id:q.id,phase:'go',wx,wy};});}
  if(kind==='hold'){
    const w=Math.max(260,Math.min(900,G0.front.length*130)),a={x:F.x-lx*w/2,y:F.y-ly*w/2},b={x:F.x+lx*w/2,y:F.y+ly*w/2};
    for(const s of lineSlots(qs,a,b)){const q=s.q,g=SQ_GRP(q);if(G0.front.includes(q))tForm(q,g==='pole'?'square':'line');tMove(q,s.x,s.y,false,s.dir);q.stay=true;}}
  if(kind==='lure'){const back=(d,q,side)=>{const c=squadCenter(q);return {x:c.x-fx*d+lx*(side||0),y:c.y-fy*d+ly*(side||0)};};
    G0.front.forEach(q=>{tForm(q,'loose');const p=back(260,q);tMove(q,p.x,p.y,false,dir);q.stay=true;});
    G0.arch.forEach(q=>{const p=back(320,q);tMove(q,p.x,p.y,false,dir);q.stay=true;});
    const cv=G0.cav.slice().sort((a,b)=>{const ca=squadCenter(a),cb=squadCenter(b);return (ca.x*lx+ca.y*ly)-(cb.x*lx+cb.y*ly);});const half=Math.ceil(cv.length/2);
    st.cav=cv.map((q,i)=>{const s=i<half?-1:1;const wx=F.x-fx*150+lx*s*340,wy=F.y-fy*150+ly*s*340;tMove(q,wx,wy,false,dir);q.stay=true;return {id:q.id,phase:'hide'};});}
  B.tactic=st;B.tacCd=B.time+15;const g=B.ctrl&&!B.ctrl.dead?B.ctrl:null,p=g||F;
  addText(p.x,p.y-90,`${g?g.officer.name+': ':''}${T.icon} ${T.name}!`,'#fff6d0','#5a3d12',1.6);sfxBattle(kind==='lure'||kind==='hold'?'drum':'horn');if(typeof sfx==='function')sfx('shout',{gap:.5,vol:1});UI.battleSel();}
// 전술의 다음 단계: 기병 돌격 시점, 유인 뒤 반격 등
function tacticTick(){const st=B.tactic;if(!st||st.done)return;const el=B.time-st.t0;const byId=id=>B.squads.find(q=>q.id===id&&!q.routed&&aliveUnits(q).length&&!(q.ordT>st.t0));/* 전술 뒤에 직접 명령한 분대는 놓아둔다 */
  const front=st.front.map(byId).filter(Boolean),arch=st.arch.map(byId).filter(Boolean),fs=tFoes();if(!fs.length||el>90){st.done=true;B.tactic=null;return;}
  const engaged=list=>list.some(q=>aliveUnits(q).some(u=>u.target&&!u.target.dead&&u.target.side!==B.player));
  const near=(list,r)=>list.some(q=>{const c=squadCenter(q);return fs.some(f=>{const d=squadCenter(f);return Math.hypot(d.x-c.x,d.y-c.y)<r;});});
  if(st.kind==='break'){if(engaged(front)||el>14){for(const c of st.cav){const q=byId(c.id);if(q&&c.phase==='wait'){q.stay=false;tAttackNear(q);c.phase='go';}}st.done=true;
    const q0=front[0]||arch[0];if(q0&&st.cav.length){const c=squadCenter(q0);addText(c.x,c.y-90,'🐎 기병, 지금이다! 돌격하라!','#fff6d0','#8f1f1b',1.4);sfxBattle('horn');}}}
  if(st.kind==='flank'){let left=0;for(const c of st.cav){const q=byId(c.id);if(!q||c.phase!=='go'){continue;}left++;const p=squadCenter(q);
      if(Math.hypot(p.x-c.wx,p.y-c.wy)<110||el>16){tAttackNear(q,{x:p.x+st.fx*200,y:p.y+st.fy*200});c.phase='hit';addText(p.x,p.y-80,'적의 옆구리를 쳐라!','#fff6d0','#8f1f1b',1.2);}}
    if(!left)st.done=true;}
  if(st.kind==='hold'){// 다가온 적에게 기병이 역습
    const guard=front.concat(arch);for(const c of st.cav){const q=byId(c.id);if(!q||c.phase!=='wait')continue;const qc=squadCenter(q);
      const t=fs.find(f=>{const d=squadCenter(f);return guard.some(g=>{const gc=squadCenter(g);return Math.hypot(d.x-gc.x,d.y-gc.y)<240;})&&Math.hypot(d.x-qc.x,d.y-qc.y)<700;});
      if(t){q.stay=false;issue(q,'attack',0,0,t);q.manualT=B.time;c.phase='hit';addText(qc.x,qc.y-80,'역습하라!','#fff6d0','#8f1f1b',1.2);}}
    if(el>60)st.done=true;}
  if(st.kind==='lure'){if(!st.turned&&(near(front,230)||el>15)){st.turned=true;st.done=true;
      for(const q of front){q.stay=false;tForm(q,'line');tAttackNear(q);}for(const q of arch){q.stay=false;q.manualT=B.time;}
      for(const c of st.cav){const q=byId(c.id);if(q){q.stay=false;tAttackNear(q);}}
      const p=tCenter(front)||tCenter(arch);if(p){addText(p.x,p.y-90,'🎣 걸려들었다! 돌아서서 쳐라!','#fff6d0','#8f1f1b',1.6);sfxBattle('horn');if(typeof sfx==='function')sfx('warcry',{gap:.5,vol:1.2});}}}
  if(st.done)B.tactic=null;}
// 분대 성질 묶음: 보병 / 창·방패 / 궁병 / 기병
const SQ_GRP=q=>{const c=q.ut&&q.ut.cls;return c==='inf'?'inf':c==='spear'||c==='shield'?'pole':c==='archer'?'archer':c==='cav'||c==='hacav'?'cav':'etc';};
const SQ_GRP_NAME={all:'전체',inf:'보병',pole:'창·방패',archer:'궁병',cav:'기병',eng:'병기'};
const SQ_GRP_ICO={all:'👥',inf:'⚔️',pole:'🛡️',archer:'🏹',cav:'🐎',eng:'🪨'},SQ_GRP_KEYS=['inf','pole','archer','cav','eng'];
// 병기(투석기·연노·화차·충차·운제)는 따로 한 묶음. 「전체」 단추와 다른 병과에는 들지 않고, 배는 병기로 치지 않는다
const inGrp=(q,g)=>g==='eng'?!!q.machine&&!q.ship:!q.machine&&(g==='all'||SQ_GRP(q)===g);
// 장수 조종 중 고르기: 장수가 직접 이끄는 분대를 고르면 장수도 함께, 다른 분대는 그 분대만. 아무것도 남지 않으면 장수 분대로 돌아간다
function selFix(){if(B&&B.ctrl&&!B.ctrl.dead&&B.phase==='fight'&&!B.sel.size)B.sel.add(B.ctrl.sq);}
function selectClass(g,add){if(!B)return;const list=B.squads.filter(q=>q.side===B.player&&!q.routed&&aliveUnits(q).length&&inGrp(q,g)&&canPick(q));
  if(!list.length){addText(B.cam.x,B.cam.y,g==='eng'?'부릴 수 있는 병기가 없습니다':`부릴 수 있는 ${SQ_GRP_NAME[g]} 분대가 없습니다`,'#fff','#334',1);return;}
  if(!add)B.sel.clear();for(const q of list)B.sel.add(q);const dp=B.phase==='deploy',tc=squadCenter(list[0]);if(dp)camShow(list);/* 배치 중: 안내판에 가려 있으면 보이게 옮기고, 글도 분대 위에 띄운다 */addText(dp?tc.x:B.cam.x,dp?tc.y-84:B.cam.y,g==='eng'?`병기 ${list.length}대`:`${SQ_GRP_NAME[g]} ${list.length}개 분대`,'#fff6d0','#334',1);if(typeof sfx==='function')sfx('click');UI.battleSel();}
// A: 공격 이동 — 누른 곳으로 가며 만나는 적과 싸운다 (적을 누르면 그 적을 친다)
function startAtkMove(){B.pickAtk=true;B.pickAdv=false;if(BV.cv)BV.cv.style.cursor='crosshair';const c=squadCenter([...B.sel][0]);addText(c.x,c.y-80,'⚔ 공격할 곳을 누르세요 (오른쪽 클릭 = 취소)','#fff6d0','#7a1d12',1.2);}
function lineOrder(a,b){if(B.ctrl&&!B.ctrl.dead&&B.phase==='fight'&&![...B.sel].some(q=>q!==B.ctrl.sq&&q.side===B.player)){ctrlOwnOrder({x:(a.x+b.x)/2,y:(a.y+b.y)/2},null);return;}const sel=(B.ctrl&&!B.ctrl.dead?advanceSquads():[...B.sel]).filter(q=>q.side===B.player&&!q.routed&&aliveUnits(q).length&&!q.ship);if(!sel.length)return;
  for(const s of lineSlots(sel,a,b)){const q=s.q;q.manualT=B.time;q.stay=false;q.manualMove=true;q.x=s.c.x;q.y=s.c.y;issue(q,'move',s.x,s.y);q.dir=s.dir;layoutSquad(q);orderPing(s.x,s.y,'move');}
  if(typeof sfx==='function')sfx('click');}
// 오른쪽 클릭한 곳의 성벽 조각
function segAt(w){if(!B.fort)return null;let best=null,bd=80;for(const s of B.segs){if(s.dead||s.tower)continue;for(const bl of s.blobs){const d=Math.hypot(bl.x-w.x,bl.y-40-w.y);if(d<bd){bd=d;best=s;}}}return best;}
// 끌어서 고르는 네모: 그 안에 병사가 하나라도 든, 내가 부릴 수 있는 우리 분대
const boxBig=b=>Math.abs(b.x1-b.x0)>7||Math.abs(b.y1-b.y0)>7;
function boxSquads(b){const a=bWorld({x:Math.min(b.x0,b.x1),y:Math.min(b.y0,b.y1)}),c=bWorld({x:Math.max(b.x0,b.x1),y:Math.max(b.y0,b.y1)});
  return B.squads.filter(q=>q.side===B.player&&!q.routed&&canPick(q)&&aliveUnits(q).some(u=>u.x>=a.x&&u.x<=c.x&&u.y-20>=a.y&&u.y-20<=c.y));}
function drawBox(ctx,b){const d=BV.dpr,x=Math.min(b.x0,b.x1)*d,y=Math.min(b.y0,b.y1)*d,w=Math.abs(b.x1-b.x0)*d,h=Math.abs(b.y1-b.y0)*d,L=BI.boxIn||[];
  ctx.save();ctx.fillStyle='rgba(110,255,140,.13)';ctx.fillRect(x,y,w,h);ctx.strokeStyle='rgba(0,20,5,.75)';ctx.lineWidth=4*d;ctx.strokeRect(x,y,w,h);ctx.strokeStyle='#7dff95';ctx.lineWidth=2*d;ctx.strokeRect(x,y,w,h);
  const s=L.length?`${L.length}개 분대`:'분대 없음';ctx.font=`bold ${14*d}px "Malgun Gothic",sans-serif`;const tw=ctx.measureText(s).width+14*d,tx=Math.min(Math.max(b.x1*d+(b.x1>=b.x0?8*d:-tw-8*d),4*d),BV.w-tw-4*d),ty=Math.min(Math.max(b.y1*d-12*d,4*d),BV.h-28*d);
  ctx.fillStyle='rgba(8,28,14,.9)';roundRect(ctx,tx,ty,tw,24*d,5*d);ctx.fill();ctx.fillStyle=L.length?'#b9ffc6':'#cfc8b4';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(s,tx+7*d,ty+12*d);ctx.restore();}
function battleInput(cv){
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('pointerdown',e=>{if(!B||B.phase==='loading'||B.phase==='end')return;
    const p=bScreen(e),w=bWorld(p);try{cv.setPointerCapture(e.pointerId);}catch(_){}BI.last=p;
    if(e.button===1||e.button===0&&e.altKey){BI.pan={p,cx:B.cam.x,cy:B.cam.y};return;}
    if(B.watch){if(e.button===0){watchPick(p,w);battlePick(w,p);}return;}// 관전: 누른 분대·장수를 따라가며 확대 (빈 곳 = 풀기)
    if(B.duel)return;
    if(B.pickDuel){if(e.button===0){const f=duelPickAt(p,w);if(f)duelPickDone(f);else addText(w.x,w.y-30,'적 장수를 누르세요 (Esc·오른쪽 클릭 = 그만두기)','#fff','#334',.9);}else duelPickCancel();return;}
    if(B.pickAdv){B.pickAdv=false;cv.style.cursor='default';if(e.button===0&&B.phase==='fight')advanceOrder(w,p);return;}// 진격할 곳 고르기
    if(B.pickAtk){B.pickAtk=false;cv.style.cursor='default';if(e.button===0&&B.phase==='fight'&&B.ctrl&&!B.ctrl.dead&&![...B.sel].some(q=>q!==B.ctrl.sq&&q.side===B.player)){ctrlAttackAt(w,p);return;}if(e.button===0&&B.phase==='fight'){const foe=squadAt(p,B.player?0:1);if(foe)rightClick(w,e,p);else advanceOrder(w,p);}return;}// A 공격 이동
    if(B.aim){if(e.button===0)aimAt(w);else{B.aim=null;UI.battleSkillsTick&&UI.battleSkillsTick();}return;}// 특기 과녁 고르기
    // 오른쪽: 놓을 때 판단 (짧게 누르면 이동·공격, 끌면 그은 선을 따라 나란히 서기)
    if(e.button===2){if(B.phase==='fight'&&B.sel.size){BI.rdrag={p0:p,w0:w,p1:p,w1:w};return;}rightClick(w,e,p);return;}
    const hit=()=>{const u=unitAt(w,B.player);
    if(u&&u===B.ctrl&&B.phase==='fight'&&!e.shiftKey&&!e.ctrlKey&&!(B.sel.size===1&&B.sel.has(u.sq))){B.sel=new Set([u.sq]);UI.battleSel();return true;}// 다른 분대를 고른 채 조종 중인 장수를 누르면 장수 분대로
    if(u&&u.isGen&&B.phase==='fight'&&!e.shiftKey&&(B.ctrl||e.detail>=2)){takeControl(u.officer);return true;}// 조종 중에 다른 장수를 누르거나, 장수를 두 번 누르면 그 장수를 조종
    const hq=u?u.sq:(B.ctrl&&!e.shiftKey?null:squadAt(p,B.player));
    if(hq&&!canPick(hq)){notMine(hq);return true;}
    if(hq){const q=hq;
      if(e.ctrlKey){for(const o of B.squads)if(o.side===B.player&&o.type===q.type&&!o.routed&&canCmd(o))B.sel.add(o);}
      else if(e.shiftKey){B.sel.has(q)?B.sel.delete(q):B.sel.add(q);}
      else if(B.ctrl&&!B.ctrl.dead&&B.phase==='fight'){B.sel=new Set([q]);}// 조종 중: 조종은 그대로, 누른 분대만 고른다 (함께 고르려면 Shift)
      else if(!B.sel.has(q)){B.sel.clear();B.sel.add(q);}
      selFix();
      if(B.phase==='deploy')BI.drag={w,sq:[...B.sel].map(o=>({o,x:o.x,y:o.y}))};
      UI.battleSel();return true;}
      return false;};
    // 싸우는 중: 분대 위에서 끌기 시작해도 네모로 고를 수 있게, 누른 분대는 손을 뗄 때 고른다
    if(B.phase!=='fight'&&hit())return;
    BI.box={x0:p.x,y0:p.y,x1:p.x,y1:p.y,add:e.shiftKey,hit:B.phase==='fight'?hit:null};
  });
  cv.addEventListener('pointerleave',()=>{BI.hover=null;BI.hoverSq=null;});
  cv.addEventListener('pointermove',e=>{if(!B)return;const p=bScreen(e);BI.hover=p;
    if(BI.rdrag){BI.rdrag.p1=p;BI.rdrag.w1=bWorld(p);return;}
    if(BI.pan){const V=BV.V;B.cam.x=BI.pan.cx-(p.x-BI.pan.p.x)*BV.dpr/V.s;B.cam.y=BI.pan.cy-(p.y-BI.pan.p.y)*BV.dpr/V.s;return;}
    if(BI.drag){const w=bWorld(p),z=deployZone(B.player);for(const d of BI.drag.sq){d.o.x=d.x+w.x-BI.drag.w.x;d.o.y=d.y+w.y-BI.drag.w.y;clampDeploy(d.o,z);snapSquad(d.o);}return;}
    if(BI.box){BI.box.x1=p.x;BI.box.y1=p.y;if(boxBig(BI.box)){UI.battleTip&&UI.battleTip(null,e);cv.style.cursor='crosshair';return;}}
    const w=bWorld(p);const en=unitAt(w,1-B.player);UI.battleTip&&UI.battleTip(unitAt(w,B.player)||en,e);
    // 마우스 아래 분대를 밝게: 우리 분대면 손가락, 적이면 (고른 분대가 있을 때) 과녁
    const hs=BI.box||BI.drag?null:squadAt(p,null);BI.hoverSq=hs;
    cv.style.cursor=B.aim||B.pickAtk||B.pickAdv||(hs&&hs.side!==B.player&&B.sel.size&&B.phase==='fight')?'crosshair':hs&&hs.side===B.player&&!B.watch?'pointer':'default';
  });
  const up=e=>{if(!B)return;
    if(BI.rdrag){const r=BI.rdrag;BI.rdrag=null;const far=Math.hypot(r.p1.x-r.p0.x,r.p1.y-r.p0.y)>16;
      if(far)lineOrder(r.w0,r.w1);else rightClick(r.w0,e,r.p0);return;}
    if(BI.box){const b=BI.box;if(boxBig(b)){const L=boxSquads(b);if(!b.add)B.sel.clear();for(const q of L)B.sel.add(q);selFix();if(L.length&&typeof sfx==='function')sfx('click');}
      else if(b.hit&&b.hit()){}
      else if(B.ctrl&&B.phase==='fight'&&b.add&&squadAt({x:b.x1,y:b.y1},B.player)){const q=squadAt({x:b.x1,y:b.y1},B.player);// 조종 중 Shift+클릭: 고른 분대에 넣고 빼기
        if(canCmd(q)){B.sel.has(q)?B.sel.delete(q):B.sel.add(q);selFix();if(typeof sfx==='function')sfx('click');UI.battleSel();}}
      else if(B.ctrl&&B.phase==='fight'&&[...B.sel].some(q=>q!==B.ctrl.sq&&q.side===B.player&&canCmd(q))){/* 조종 중이라도 다른 분대를 함께 골랐으면: 클릭 = 고른 분대 모두에게 (오른쪽 클릭과 같게) */rightClick(bWorld({x:b.x1,y:b.y1}),e,{x:b.x1,y:b.y1});}
      else if(B.ctrl&&B.phase==='fight'){// 직접 조종 중 클릭: 적이면 내 분대에 공격 명령, 빈 곳이면 장수가 그리로 간다
        const w=bWorld({x:b.x1,y:b.y1}),eu0=unitAt(w,1-B.player),enq=(eu0||{}).sq||squadAt({x:b.x1,y:b.y1},1-B.player);
        battlePick(w,{x:b.x1,y:b.y1});if(enq)ctrlAttackAt(w,{x:b.x1,y:b.y1});
        else{B.ctrlTo={x:clampN(w.x,10,BW-10),y:clampN(w.y,B.yMin,B.yMax)};B.ctrlAtk=null;orderPing(B.ctrlTo.x,B.ctrlTo.y,'move');}}
      else if(!b.add&&!battlePick(bWorld({x:b.x1,y:b.y1}),{x:b.x1,y:b.y1}))B.sel.clear();
      BI.box=null;UI.battleSel();}
    BI.drag=null;BI.pan=null;};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('dblclick',e=>{if(!B||B.watch)return;const u=unitAt(bWorld(bScreen(e)),B.player,34);if(u&&u.isGen&&B.phase==='fight'){if(B.ctrl!==u)takeControl(u.officer);return;}if(u){for(const o of B.squads)if(o.side===B.player&&o.type===u.type&&!o.routed&&canCmd(o))B.sel.add(o);UI.battleSel();}});
  // 휠: 포인터 아래를 중심으로 확대 (눈싸움의 camWheel)
  cv.addEventListener('wheel',e=>{if(!B)return;e.preventDefault();const p=bScreen(e),before=bWorld(p);
    if(B.ctrl&&!B.sel.has(B.ctrl.sq))B.camFree=true;/* 조종 중인 장수를 고르지 않았으면 장수가 아니라 마우스가 있는 곳을 확대한다 */
    B.cam.z=clampN(B.cam.z*(e.deltaY<0?1.2:1/1.2),1,4);if(B.cam.z<1.03)B.cam.z=1;if(B.watch&&(B.follow||B.director)){B.followZ=B.cam.z;return;}
    const V=battleView();B.cam.x=before.x-(p.x*BV.dpr-BV.w/2)/V.s;B.cam.y=before.y-(p.y*BV.dpr-BV.h/2)/V.s;if(B.cam.z<=1.02){B.cam.x=BW/2;B.cam.y=BH/2;}/* 다 줄이면 전장 한가운데 */},{passive:false});
}
function clampDeploy(q,z){
  if(B.sea){const b=boatOf(q),h=b?b.hx*.7:40;q.x=clampN(q.x,z.x+h,Math.max(z.x+h,z.x+z.w-h));q.y=clampN(q.y,B.yMin,B.yMax);if(B.shore)q.x=Math.min(q.x,BW-SHORE-h-40);return;}
  if(q.ship){const rv=B.river;q.x=clampN(q.x,rv.x-rv.hw+30,rv.x+rv.hw-30);q.y=q.side?clampN(q.y,BH*.62,BH-60):clampN(q.y,60,BH*.38);return;}
  if(z.fort){const f=B.fort;const k=Math.abs(q.x-f.cx)/f.hw+Math.abs(q.y-f.cy)/f.hh;if(k>.82){q.x=f.cx+(q.x-f.cx)*.82/k;q.y=f.cy+(q.y-f.cy)*.82/k;}return;}q.x=clampN(q.x,z.x,z.x+z.w);q.y=clampN(q.y,z.y,z.y+z.h);}
function rightClick(w,e,p){
  // 장수를 직접 조종하는 중: 다른 분대를 고르지 않았으면 오른쪽 클릭 = 그 장수와 장수 분대만 (적이면 공격, 빈 곳이면 그리로)
  if(B.ctrl&&!B.ctrl.dead&&B.phase==='fight'&&![...B.sel].some(q=>q!==B.ctrl.sq&&q.side===B.player)){ctrlOwnOrder(w,p);return;}
  if(!B.sel.size)return;
  let sel=[...B.sel].filter(q=>q.side===B.player&&!q.routed&&canPick(q));
  if(B.phase==='fight')for(const q of sel){q.manualT=B.time;q.stay=false;q.manualMove=true;q.ladSeg=null;}
  if(B.phase==='deploy'){// 모양 그대로 옮기기
    let cx=0,cy=0;sel.forEach(q=>{cx+=q.x;cy+=q.y;});cx/=sel.length;cy/=sel.length;const z=deployZone(B.player);
    for(const q of sel){q.x+=w.x-cx;q.y+=w.y-cy;clampDeploy(q,z);snapSquad(q);}return;}
  const eu=unitAt(w,1-B.player),enq=eu?eu.sq:p?squadAt(p,1-B.player):null;
  if(enq){const isShip=!!(enq.ship||eu&&eu.ship);for(const q of sel){if(q.machine==='ram'||(isShip&&!q.ut.range&&!q.ship))issue(q,'move',w.x,w.y);else issue(q,'attack',0,0,enq);}
    if(B.ctrl&&!B.ctrl.dead&&sel.includes(B.ctrl.sq)&&!isShip){B.ctrlAtk={sq:enq};B.ctrlTo=null;}/* 장수도 함께 그 적을 친다 */
    const tc=squadCenter(enq);orderPing(tc.x,tc.y,'attack');if(typeof sfx==='function')sfx('shout',{gap:1.2,vol:.8});return;}
  // 성벽 조각을 누르면 충차·투석기가 그 조각을 노린다
  const seg=segAt(w);
  if(seg&&sel.some(q=>q.machine==='ram'||q.machine==='catapult'||q.machine==='ladder')){
    for(const q of sel){if(q.machine==='ladder'&&!seg.gate&&!seg.tower){const u0=q.units[0];if(u0&&u0.dock)continue;q.wallSeg=seg;const t=ladderSpot(seg,squadCenter(q));issue(q,'move',t.x,t.y);q.manualT=B.time;}
      else if(q.machine==='ram'){q.wallSeg=seg;const bl=nearestBlob(squadCenter(q),seg);issue(q,'move',bl.x,bl.y);}
      else if(q.machine==='catapult'){q.wallSeg=seg;const c=squadCenter(q),d=Math.hypot(seg.x-c.x,seg.y-c.y);if(d>q.ut.range*.95){const want=q.ut.range*.75;issue(q,'move',seg.x+(c.x-seg.x)/d*want,seg.y+(c.y-seg.y)/d*want);}else issue(q,'hold');}}
    addText(seg.x,seg.y-90,'저 성벽을 쳐라!','#fff','#5b4636',1);
    sel=sel.filter(q=>q.machine!=='ram'&&q.machine!=='catapult'&&q.machine!=='ladder');if(!sel.length)return;}
  /* 보병으로 성벽 조각을 누르면 그 조각에 사다리를 걸고 넘는다 (성문이면 성문을 친다) */
  if(seg&&B.fort&&B.player===0){const foot=sel.filter(q=>!q.machine&&!q.ut.range&&['inf','spear','shield'].includes(q.ut.cls));
    if(foot.length){const n=segNormal(seg),bl=nearestBlob(w,seg);for(const q of foot){q.ladSeg=seg;q.slPick=null;issue(q,'move',bl.x+n.x*150,bl.y+n.y*150);}
      addText(seg.x,seg.y-90,seg.gate?'성문을 깨뜨려라!':foot.some(q=>q.ladN>0)?`사다리를 걸어라! (성공률 ${Math.round(climbOdds(foot[0],bl).p*100)}%)`:'저 성벽을 쳐라!','#fff','#5b4636',1);orderPing(bl.x,bl.y,'attack');if(typeof sfx==='function')sfx('shout',{gap:1.2,vol:.8});
      sel=sel.filter(q=>!foot.includes(q));if(!sel.length)return;}}
  // 찍은 곳으로: 모여 있으면 서로의 자리 그대로, 흩어져 있으면 찍은 곳을 가운데로 대형을 새로 짠다
  if(!sel.length)return;const gp=groupSlots(sel,w);
  sel.forEach((q,i)=>{const c=gp.cs[i],t=gp.pts[i];q.x=c.x;q.y=c.y;issue(q,'move',t.x,t.y);if(gp.far)q.dir=gp.ang;layoutSquad(q);ctrlJoin(q,t);});
  orderPing(w.x,w.y,'move');if(typeof sfx==='function')sfx('click');
}
function battleKey(e,down){
  if(!B||B.phase==='loading')return;
  // 숫자 패드도 윗줄 숫자와 똑같이
  const k=/^Numpad[1-9]$/.test(e.code)?'Digit'+e.code.slice(6):e.code;
  if(B&&B.duel&&B.duel.rt&&rtDuelKey(k,down,e))return;/* 실시간 일기토는 키를 모두 가져간다 */
  if(k==='KeyA'&&!down){if(BI.aCan&&performance.now()-(BI.aDown||0)<230&&B&&B.phase==='fight')startAtkMove();BI.aCan=false;}
  {const ck=['Digit1','Digit2','Digit3','Digit4','Digit5'].indexOf(k);if(down&&e.altKey&&ck>=0&&!B.watch){e.preventDefault();selectClass(SQ_GRP_KEYS[ck],e.shiftKey);return;}}
  // A: 짧게 눌렀다 떼면 공격 이동 (떼는 순간 판단), 꾹 누르고 있으면 화면이 왼쪽으로
  if(down&&k==='KeyA'&&!e.ctrlKey&&!e.altKey&&!e.repeat){BI.aDown=performance.now();BI.aCan=B.phase==='fight'&&!B.watch&&[...B.sel].some(q=>q.side===B.player&&canCmd(q));}
  if(down&&!e.ctrlKey&&!e.altKey&&B.phase==='fight'&&!B.watch){const tk=Object.keys(TACTICS).find(t=>TACTICS[t].key===k);if(tk){e.preventDefault();useTactic(tk);return;}}
  if(down){
    if(B.duel){if(down){const mi=['Digit1','Digit2','Digit3'].indexOf(k);if(mi>=0){e.preventDefault();fieldDuelMove(Object.keys(DUEL_MOVES)[mi]);}else if(k==='Space'){e.preventDefault();fieldDuelAuto();}}return;}
    if(B.pickDuel&&down&&k==='Escape'){duelPickCancel();return;}
    if(B.watch){if(k==='Tab'){e.preventDefault();watchCycle(e.shiftKey?-1:1);return;}if(k==='Escape'){watchStop();return;}if(k==='KeyV'){watchDirector();return;}}
    if(B.watch&&!['Space','Equal','NumpadAdd','Minus','NumpadSubtract'].includes(k)){if(['KeyW','KeyS','KeyD','KeyA','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)){}else return;}
    if(k==='Space'){e.preventDefault();if(B.phase==='deploy')startFight();else B.paused=!B.paused;UI.battleHudTick(true);}
    if(k==='Enter'&&B.phase==='deploy')startFight();
    if(k==='KeyA'&&(e.ctrlKey||e.altKey)||k==='KeyQ'){e.preventDefault();B.sel=new Set(B.squads.filter(q=>q.side===B.player&&!q.routed&&aliveUnits(q).length&&canPick(q)));UI.battleSel();}
    if(k==='KeyH')cmdSel('hold');
    if(k==='KeyV'&&!B.watch&&!e.ctrlKey&&!e.altKey&&!e.repeat)toggleKeep();// 진영 유지
    if(k==='KeyM'&&B.phase==='deploy'&&!B.watch&&!e.ctrlKey&&!e.altKey&&!e.repeat)wallForm();// 굳게 버티기 (배치 중)
    // T: 마우스가 있는 곳으로 진격 (마우스가 전장 밖이면 누를 곳을 고르게 한다)
    if(k==='KeyT'&&B.phase==='fight'&&!B.watch){if(BI.hover)advanceOrder(bWorld(BI.hover),BI.hover);else{B.pickAdv=true;addText(B.cam.x,B.cam.y,'진격할 곳을 누르세요','#fff','#334',1);}}
    if(k==='KeyR')cmdSel('retreat');
    if(k==='KeyF')cmdSel('fire');
    if(k==='KeyG')cmdSel('rally');
    // 장수 직접 조종
    if(k==='KeyC'&&!B.watch){const q=[...B.sel].find(x=>x.side===B.player&&x.general&&!x.general.dead);if(B.ctrl&&(!q||q.general===B.ctrl))releaseControl();else if(q)takeControl(q.general.officer);else ctrlCycle();}
    if(k==='Tab'&&!B.watch){e.preventDefault();squadCycle(e.shiftKey?-1:1);}
    if(k==='KeyJ'&&!B.watch&&!e.ctrlKey&&!e.altKey){const r=toggleEngageSel();if(r){addText(B.cam.x,B.cam.y,`${r.all?'모든 분대':'고른 분대 '+r.n+'개'} 자율 교전 ${r.on?'켬':'끔'}`,'#fff6d0','#334',1.1);if(UI.battleSel)UI.battleSel();}}
    if(B.phase==='fight'&&!B.watch){if(k==='KeyE')allCharge();if(k==='KeyZ')allGather();
    
  if(k==='KeyX'&&B.ctrl){ctrlFollow();UI.battleSel();}}
    // 부대 지정: Ctrl+1~9 로 고른 분대를 부대로 지정하고, 1~9 로 다시 고른다 (두 번 누르면 화면이 그리로).
    // 브라우저가 Ctrl+숫자를 탭 바꾸기로 가로채는 일이 있어 Shift+1~9 로도 지정된다
    const gk=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9'].indexOf(k);
    if(gk>=0&&!B.watch&&!e.altKey){const n=gk+1;e.preventDefault();
      if(e.ctrlKey||e.shiftKey){const mine=[...B.sel].filter(q=>q.side===B.player&&canCmd(q)&&aliveUnits(q).length);if(!mine.length){addText(B.cam.x,B.cam.y,'먼저 부대로 지정할 분대를 고르세요','#fff','#334',1);}else{for(const q of B.squads)if(q.group===n)q.group=null;for(const q of mine)q.group=n;addText(B.cam.x,B.cam.y,`${n}부대: 분대 ${mine.length}개 지정 — ${n}을(를) 누르면 다시 고릅니다`,'#fff6d0','#334',1.1);if(typeof sfx==='function')sfx('click');}}
      else{const g=B.squads.filter(q=>q.group===n&&q.side===B.player&&aliveUnits(q).length&&!q.routed);
        if(!g.length)addText(B.cam.x,B.cam.y,`${n}부대가 비어 있습니다 (분대를 고르고 Ctrl+${n})`,'#fff','#334',1);
        else{const again=BI.lastGroup===n&&performance.now()-BI.lastGroupT<450;
          // 장수를 조종 중이면 조종은 그대로 두고 그 부대만 고른다
          B.sel=new Set(g);
          if(again){const c=squadCenter(g[0]);B.cam.x=c.x;B.cam.y=c.y;}else addText(squadCenter(g[0]).x,squadCenter(g[0]).y-70,`${n}부대 (${g.length}개 분대)`,'#fff6d0','#334',.8);
          BI.lastGroup=n;BI.lastGroupT=performance.now();}}
      UI.battleSel();UI.battleRoster&&UI.battleRoster();}
    // K · L · ; · ' = '특기 장수'(skillFocus)의 특기 1~4
    {const sk=SKILL_KEYS.indexOf(k);
      if(sk>=0&&!B.watch&&!e.ctrlKey&&!e.altKey){e.preventDefault();const o=skillFocus();const g=o&&genUnitOf(o);const at=g&&!g.dead?g:{x:B.cam.x,y:B.cam.y+84};
        if(!o)addText(B.cam.x,B.cam.y,'특기를 쓸 장수가 없습니다 — 장수 분대를 고르거나 조종하세요','#fff','#334',1);
        else{const l=B.sides[B.player].skillList.filter(x=>x.o===o);if(l[sk])useSkill(o.id,l[sk].k);else addText(at.x,at.y-84,l.length?`${o.name}의 특기는 ${l.length}개뿐입니다`:`${o.name}은(는) 전투 특기가 없습니다`,'#fff','#334',1);}
        UI.battleSkillsTick();}}
    if(k==='KeyI'&&!B.watch){B.sel=new Set(B.squads.filter(q=>q.side===B.player&&canCmd(q)&&!q.routed&&!q.machine&&aliveUnits(q).length&&!aliveUnits(q).some(u=>u.target)&&q.order!=='attack'));UI.battleSel();addText(B.cam.x,B.cam.y,`쉬고 있는 분대 ${B.sel.size}개`,'#fff','#334',1);}
    if(k==='Slash'&&e.shiftKey){e.preventDefault();UI.battleHelp&&UI.battleHelp();}
    {const fk=/^F([1-9])$/.exec(k);if(fk&&!B.watch){e.preventDefault();genKey(GEN_FK.indexOf(+fk[1]));}}
    const dg=['KeyY','KeyU','KeyO','KeyP'].indexOf(k);
    // Y·U·O·P: 진형, 언제나 (장수를 조종 중이고 고른 분대가 없으면 우리 분대 모두)
    if(dg>=0&&!B.watch){e.preventDefault();
      {const f=['line','square','wedge','loose'][dg];let sel=[...B.sel].filter(q=>q.side===B.player&&!q.machine&&aliveUnits(q).length);
        if(!sel.length&&B.ctrl){sel=B.squads.filter(q=>q.side===B.player&&!q.machine&&!q.routed&&aliveUnits(q).length&&canCmd(q));B.sel=new Set(sel);}
        if(!sel.length)addText(B.cam.x,B.cam.y,'먼저 진형을 바꿀 분대를 고르세요 (Q = 전체)','#fff','#334',1.1);
        else{cmdSel('form',f);const c=squadCenter(sel[0]);addText(c.x,c.y-70,`${FORMATIONS[f]}${sel.length>1?` (${sel.length}개 분대)`:''}!`,'#fff6d0','#3d4a2a',1.1);}}}
    if(k==='Equal'||k==='NumpadAdd')B.speed=Math.min(3,B.speed+.5);
    if(k==='Minus'||k==='NumpadSubtract')B.speed=Math.max(.5,B.speed-.5);
    if(k==='Escape'){if(B.aim){B.aim=null;UI.battleSkillsTick&&UI.battleSkillsTick();}else if(B.ctrl&&[...B.sel].some(q=>q!==B.ctrl.sq)){B.sel=new Set([B.ctrl.sq]);UI.battleSel();}else if(B.ctrl)releaseControl();else{B.sel.clear();UI.battleSel();}}
  }
  if(['KeyW','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)||(k==='KeyA'&&!e.ctrlKey&&!e.altKey)){down?BI.keys.add(k):BI.keys.delete(k);if(k.startsWith('Arrow'))e.preventDefault();}
}
function panKeys(dt){if(!B)return;const V=BV.V;if(!V)return;const sp=900/B.cam.z*dt;
  if(B.duel){const D=B.duel,f=Math.min(1,dt*2.5),ph=typeof tchPb==='function'&&tchPb();B.cam.x+=(D.cx-B.cam.x)*f;B.cam.y+=(D.cy+(ph?innerHeight>innerWidth?-30:-70:70)-B.cam.y)*f;B.cam.z+=((ph&&innerHeight>innerWidth?4.2:2.7)-B.cam.z)*Math.min(1,dt*1.5);return;}
  if(B.watch&&(B.follow||B.director)){if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].some(x=>BI.keys.has(x)))watchStop();else{const t=watchTarget(dt);if(t){const f=Math.min(1,dt*3);B.cam.x+=(t.x-B.cam.x)*f;B.cam.y+=(t.y-30-B.cam.y)*f;B.cam.z+=((B.followZ||2.2)-B.cam.z)*Math.min(1,dt*2);return;}}}
  // 직접 조종 중에는 WASD가 장수를 움직이고 화면은 장수를 따라간다. 화살표를 누르면 화면만 따로 움직이고, 다시 WASD로 걸으면 장수에게 돌아온다
  const ctl=B.ctrl&&!B.ctrl.dead,K=BI.keys;if(ctl&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].some(x=>K.has(x)))B.camFree=B.camHold=true;

  if(ctl&&!B.camFree){const g=B.ctrl,f=Math.min(1,dt*4);B.cam.x+=(g.x-B.cam.x)*f;B.cam.y+=(g.y-30-B.cam.y)*f;return;}
  // 화살표 = 언제나 화면 이동 · WASD = 조종 중이 아닐 때 화면 이동
  if(!ctl&&K.has('KeyW')||K.has('ArrowUp'))B.cam.y-=sp;if(!ctl&&K.has('KeyS')||K.has('ArrowDown'))B.cam.y+=sp;
  if(!ctl&&K.has('KeyA')||K.has('ArrowLeft'))B.cam.x-=sp;if(!ctl&&K.has('KeyD')||K.has('ArrowRight'))B.cam.x+=sp;
  // 마우스를 화면 가장자리에 대면 그쪽으로 (확대했을 때만 의미가 있다)
  const h=BI.hover;if(h&&B.cam.z>1.02&&!BI.pan&&!BI.box&&!BI.rdrag&&!BI.drag){const m=16,W=BV.w/BV.dpr,H=BV.h/BV.dpr;
    if(h.x<m)B.cam.x-=sp*(1-h.x/m);else if(h.x>W-m)B.cam.x+=sp*(1-(W-h.x)/m);
    if(h.y<m)B.cam.y-=sp*(1-h.y/m);else if(h.y>H-m)B.cam.y+=sp*(1-(H-h.y)/m);}}
function cmdSel(kind,arg){
  if(!B||B.watch)return;const sel=[...B.sel].filter(q=>q.side===B.player);
  if(kind==='form'){for(const q of sel){if(q.machine)continue;q.formation=arg;if(B.phase==='deploy')snapSquad(q);else layoutSquad(q);}UI.battleSel();return;}
  if(B.phase!=='fight')return;
  // 자리 지키기: 고른 분대가 없으면 내가 부리는 분대 모두
  if(kind==='hold'){let hs=sel.filter(q=>canCmd(q));if(!hs.length){hs=B.squads.filter(q=>q.side===B.player&&canCmd(q)&&!q.routed&&aliveUnits(q).length&&!(B.ctrl&&q===B.ctrl.sq));}
    hs.forEach(q=>{issue(q,'hold');q.stay=true;q.amove=null;});const c=hs[0]?squadCenter(hs[0]):{x:B.cam.x,y:B.cam.y};
    if(hs.length)addText(c.x,c.y-70,`⛔ 자리를 지켜라! (${hs.length}개 분대)`,'#fff6d0','#244f7a',1.1);UI.battleSel();return;}
  if(kind!=='hold')sel.forEach(q=>{q.manualT=B.time;q.stay=false;});
  if(kind==='retreat')sel.forEach(q=>{issue(q,'move',B.player===0?120:BW-120,squadCenter(q).y);q.dir=B.player===0?Math.PI:0;layoutSquad(q);q.dir=B.player===0?0:Math.PI;});
  if(kind==='fire'){const on=!sel.some(q=>q.fire);sel.forEach(q=>{if(q.ut.range)q.fire=on;});if(B.weather.wet&&on)addText(B.cam.x,B.cam.y,wetWhy(),'#fff','#334',1);}
  if(kind==='rally'){const g=sel.find(q=>q.general&&!q.general.dead)||B.squads.find(q=>q.side===B.player&&q.general&&!q.general.dead&&(!coOn()||canCmd(q)));if(!g){addText(B.cam.x,B.cam.y,'격려할 장수가 없습니다','#fff','#334',1);}else if(B.sides[B.player].rally>0)addText(B.cam.x,B.cam.y,`격려는 ${Math.ceil(B.sides[B.player].rally)}초 뒤 사용 가능`,'#fff','#334',1);else doRally(B.player,g);}
  UI.battleSel();
}
function minimapClick(e){if(!B)return;const r=BV.mini.getBoundingClientRect();B.cam.x=(e.clientX-r.left)/r.width*BW;B.cam.y=(e.clientY-r.top)/r.height*BH;if(B.cam.z<1.5)B.cam.z=2;}

// 장수를 직접 조종하면서 다른 분대와 함께 장수 분대도 골라 명령하면, 장수가 그 자리로 걸어가고 분대가 따라간다
function ctrlFollowTo(){const g=B&&B.ctrl;if(!g||g.dead)return;if(B.ctrlAtk)return;const q=g.sq;if(!q||!q.follow||q.order!=='move'||q.tx==null||!B.sel.has(q)||![...B.sel].some(o=>o!==q&&o.side===B.player))return;
  B.ctrlTo={x:clampN(q.tx,10,BW-10),y:clampN(q.ty,B.yMin,B.yMax)};g.target=null;}
{const _rc=rightClick,_lo=lineOrder,_ao=advanceOrder;
  rightClick=function(){const r=_rc.apply(this,arguments);ctrlFollowTo();return r;};
  lineOrder=function(){const r=_lo.apply(this,arguments);ctrlFollowTo();return r;};
  advanceOrder=function(){const r=_ao.apply(this,arguments);ctrlFollowTo();return r;};}
// 플레이어가 손수 내린 명령임을 표시한다
{const hand=f=>function(){const p=B&&B.byHand;if(B)B.byHand=true;try{return f.apply(this,arguments);}finally{if(B)B.byHand=p;}};
  rightClick=hand(rightClick);lineOrder=hand(lineOrder);advanceOrder=hand(advanceOrder);cmdSel=hand(cmdSel);allCharge=hand(allCharge);allGather=hand(allGather);}
// 장수 조종 중 오른쪽 클릭 (다른 분대를 고르지 않았을 때): 그 장수에 붙은 분대만 움직인다. 모두 진격은 T
function ctrlOwnOrder(w,p){const g=B.ctrl,q=g.sq;const eu=unitAt(w,1-B.player),enq=eu?eu.sq:p?squadAt(p,1-B.player):null;
  if(enq){ctrlAttackAt(w,p);return;}
  B.ctrlTo={x:clampN(w.x,10,BW-10),y:clampN(w.y,B.yMin,B.yMax)};B.ctrlAtk=null;g.target=null;q.stay=false;
  if(!q.follow){issue(q,'move',B.ctrlTo.x,B.ctrlTo.y);q.manualT=B.time;}else if(q.order==='attack'){issue(q,'hold');}
  orderPing(B.ctrlTo.x,B.ctrlTo.y,'move');}
// Tab: 분대 목록 순서대로 하나씩 고른다 (Shift+Tab 거꾸로). 장수가 이끄는 분대는 그 장수를 직접 조종, 나머지는 그 분대만 골라 화면을 옮긴다
function squadCycle(dir){if(!B||B.watch)return;if(B.phase!=='fight'){ctrlCycle();return;}
  const list=B.squads.filter(q=>q.side===B.player&&!q.ship&&!q.routed&&aliveUnits(q).length&&canCmd(q));if(!list.length)return;
  if(B.ctrl&&!B.ctrl.dead){ctrlTab(list,dir);return;}
  const cur=B.sel.size===1?[...B.sel][0]:null;let i=list.indexOf(cur);
  i=i<0?(dir>0?0:list.length-1):(i+dir+list.length)%list.length;const q=list[i];
  const g=q.general&&!q.general.dead&&!q.general.fled?q.general:null;const sc=cmdScope();
  if(g&&(sc.all||g.officer===sc.me)){if(B.ctrl!==g)takeControl(g.officer);return;}
  if(B.ctrl)releaseControl();B.sel=new Set([q]);const c=squadCenter(q);B.cam.x=c.x;B.cam.y=c.y;
  addText(c.x,c.y-70,q.name||q.ut.name,'#fff6d0','#334',.8);if(typeof sfx==='function')sfx('click');UI.battleSel&&UI.battleSel();}
// 장수 조종 중 Tab: 조종은 그대로. Tab = 다음 분대만 고르기 (장수가 이끄는 분대면 그 장수로 조종을 옮김), Shift+Tab = 다음 분대를 더하기
function ctrlTab(list,dir){const cg=B.ctrl.sq;const others=[...B.sel].filter(q=>q!==cg&&list.includes(q));
  const last=others.length?others[others.length-1]:cg;let i=list.indexOf(last);if(i<0)i=list.indexOf(cg);
  const say=q=>{const c=squadCenter(q);addText(c.x,c.y-70,(B.sel.size>1?'함께: ':'')+(q.name||q.ut.name),'#fff6d0','#334',.8);if(typeof sfx==='function')sfx('click');UI.battleSel();};
  if(dir<0){for(let k=1;k<=list.length;k++){const q=list[(i+k)%list.length];if(q===cg||B.sel.has(q))continue;B.sel.add(q);say(q);return;}
    addText(B.ctrl.x,B.ctrl.y-84,'모든 분대를 골랐습니다','#fff','#334',.9);return;}
  const q=list[(i+1)%list.length];if(q===cg){B.sel=new Set([cg]);UI.battleSel();return;}
  const g=q.general&&!q.general.dead&&!q.general.fled?q.general:null;const sc=cmdScope();
  if(g&&(sc.all||g.officer===sc.me)){takeControl(g.officer);return;}
  B.sel=new Set([q]);say(q);}

// 자율 교전: 분대마다 켜고 끈다. 정하지 않은 분대는 처음 고른 값(G.engageDef, 배치 때 고름)을 따른다
// 기본은 끔 (예전 'samguk_engage'에 저장된 켬은 쓰지 않음)
function engageDef(){if(G.engageDef==null){try{const v=localStorage.getItem('samguk_engage2');if(v!=null)G.engageDef=v==='1';}catch(e){}}return G.engageDef===true;}
const engageOn=q=>q.engage!=null?!!q.engage:engageDef();
function setEngage(qs,on){for(const q of qs)q.engage=on;}
// 단추: 고른 분대가 있으면 그 분대만, 없으면 우리 분대 모두. 다 켜져 있으면 끄고, 아니면 켠다
function toggleEngageSel(){const mine=B.squads.filter(q=>q.side===B.player&&aliveUnits(q).length&&!q.machine&&canPick(q));
  let qs=mine.filter(q=>B.sel.has(q));const all=!qs.length;if(all)qs=mine;if(!qs.length)return null;
  const on=!qs.every(engageOn);setEngage(qs,on);return {on,n:qs.length,all};}

// F1~F9: 장수 카드 순서대로. 배치 중에는 그 장수의 분대를 고르고(두 번 누르면 화면이 그리로), 전투 중에는 직접 조종한다. F4는 메인 화면이라 건너뛴다
const GEN_FK=[1,2,3,5,6,7,8,9];
const cardGens=()=>B.squads.filter(q=>q.side===B.player&&q.general&&(!q.ally||B.spec.allyCmd)&&(!coOn()||canCmd(q))).map(q=>q.general);
const genFk=i=>GEN_FK[i]?'F'+GEN_FK[i]:'';
function genSelect(g){const q=g.sq,again=B.sel.size===1&&B.sel.has(q);B.sel=new Set([q]);if(again){B.cam.x=g.x;B.cam.y=g.y;}else camShow([q]);addText(g.x,g.y-84,`${g.officer.name} 분대를 골랐습니다`,'#fff6d0','#334',1);if(typeof sfx==='function')sfx('click');UI.battleSel();UI.battleSkillsTick();}
function genKey(i){if(!B||B.phase!=='fight'&&B.phase!=='deploy'||i<0)return;const gens=cardGens();const g=gens[i];
  if(!g){addText(B.cam.x,B.cam.y,`${genFk(i)}: 장수가 없습니다 (우리 장수 ${gens.length}명)`,'#fff','#334',1);return;}
  if(g.dead||g.fled){addText(B.cam.x,B.cam.y,`${g.officer.name}은(는) 싸울 수 없습니다`,'#fff','#334',1);return;}
  if(B.phase==='deploy')return genSelect(g);
  if(B.ctrl===g){const c=g;B.cam.x=c.x;B.cam.y=c.y;B.camFree=B.camHold=false;return;}takeControl(g.officer);}
// ---------- 일기토 (전투 중) ----------
const genWar=u=>u&&u.officer?(typeof ST==='function'?Math.max(5,ST(u.officer,'war')+omMe(u.officer,'duel')):((u.officer.stats||{}).war||60)):60;
function duelFoeOf(g){const foes=B.units.filter(u=>u.isGen&&u.side!==g.side&&!u.dead&&!u.fled&&!(B.duelDone||new Set()).has(u));if(!foes.length)return null;
  return foes.sort((a,b)=>Math.hypot(a.x-g.x,a.y-g.y)-Math.hypot(b.x-g.x,b.y-g.y))[0];}
// 받아들일 확률: 무력이 비슷하거나 높으면 잘 받고, 사기가 높을수록 자신 있어 한다
function duelAccept(chal,foe){const p=.4+(genWar(foe)-genWar(chal))/70+((foe.sq?foe.sq.morale:60)-60)/300;return Math.max(.1,Math.min(.92,p));}
function sideMorale(side,d){for(const q of B.squads)if(q.side===side&&!q.machine)q.morale=Math.max(0,Math.min(100,q.morale+d));}
// 결과: 이긴 쪽 사기 +, 진 쪽 사기 −, 진 장수는 크게 다친다
function duelResult(win,lose,big){B.duelDone=B.duelDone||new Set();B.duelDone.add(win);B.duelDone.add(lose);
  sideMorale(win.side,+(big?16:12));sideMorale(lose.side,-(big?16:12));if(lose.sq)lose.sq.morale=Math.max(0,lose.sq.morale-15);
  /* 포박: 이긴 장수의 무력이 높을수록 잘 사로잡는다 (10~50%) — 진 장수는 전장에서 끌려 나가고, 그 분대 사기가 더 꺾인다 */
  const capP=duelCapChance(win,lose);
  if(Math.random()<capP){lose.dead=true;lose.hp=0;lose.anim=null;lose.target=null;lose.pose=2;lose.deadT=B.time;lose.officerFate='captured';lose.duelCap=true;
    sideMorale(lose.side,-6);sideMorale(win.side,+4);if(B.ctrl===lose)releaseControl();
    addText(lose.x,lose.y-110,`${lose.officer.name} 포박!`,'#fff','#7a1d12',2.2);
    if(lose.side===B.player)logMsg&&logMsg(`일기토에서 진 ${lose.officer.name}이(가) ${win.officer.name}에게 사로잡혔다!`,'war');
    else logMsg&&logMsg(`${win.officer.name}이(가) 일기토에서 ${lose.officer.name}을(를) 사로잡았다!`,'big');}
  else{lose.hp=Math.max(1,Math.round((lose.mhp||lose.hp)*.15));lose.sway=Math.max(lose.sway||0,SWAY_HIT);}
  B.lastDuelCap=lose.duelCap?lose:null;
  addText(win.x,win.y-90,`일기토 승리! ${win.officer.name}`,'#fff6d0','#7a1d12',2);addText(lose.x,lose.y-70,'일기토 패배…','#ffd0c4','#323a4a',1.6);
  B.shake=Math.max(B.shake||0,.35);if(typeof sfxBattle==='function')sfxBattle('gen');
  if(lose.side===B.player)logMsg&&logMsg(`일기토에서 ${lose.officer.name}이(가) ${win.officer.name}에게 졌다 — 우리 군의 사기가 꺾였다.`,'war');
  else logMsg&&logMsg(`일기토에서 ${win.officer.name}이(가) ${lose.officer.name}을(를) 꺾었다 — 우리 군의 사기가 올랐다!`,'big');}
// 거절: 피한 쪽 사기 −(지는 것보다 조금 덜), 청한 쪽 사기 +
function duelRefused(chal,foe){B.duelDone=B.duelDone||new Set();B.duelDone.add(foe);sideMorale(foe.side,-8);sideMorale(chal.side,+5);
  addText(foe.x,foe.y-80,`${foe.officer.name}: 일기토를 피했다!`,'#ffd0c4','#323a4a',1.6);}
// 우리 장수가 청한다
function duelChallenge(foePre){if(!B||B.phase!=='fight'||B.watch||B.duel)return;
  /* 청하는 장수: 조종 중인 장수, 아니면 고른 분대의 장수 */
  const g=B.ctrl&&!B.ctrl.dead?B.ctrl:([...B.sel].map(q=>q.side===B.player&&canCmd(q)&&q.general&&!q.general.dead?q.general:null).find(Boolean)||null);
  if(!g){addText(B.cam.x,B.cam.y,'일기토를 청할 장수를 고르세요 (장수를 조종하거나 장수가 있는 분대를 고름)','#fff','#334',1.1);return;}
  if((B.duelCd||0)>B.time){addText(g.x,g.y-84,`일기토는 ${Math.ceil(B.duelCd-B.time)}초 뒤에 다시 청할 수 있습니다`,'#fff','#334',1);return;}
  if(!duelFoeOf(g)){addText(g.x,g.y-84,'겨룰 적 장수가 없습니다','#fff','#334',1.1);return;}
  if(!foePre){B.pickDuel={g};UI.duelPick&&UI.duelPick();addText(g.x,g.y-84,'겨룰 적 장수를 누르세요','#fff6d0','#7a1d12',1.2);return;}
  const foe=foePre;
  B.duelCd=B.time+45;const p=duelAccept(g,foe);addText(g.x,g.y-90,`${g.officer.name}: "${foe.officer.name}! 나와서 한판 겨루자!"`,'#fff6d0','#7a1d12',1.8);
  if(Math.random()>=p){duelRefused(g,foe);UI.battleSel&&UI.battleSel();return;}
  startFieldDuel(g,foe,true);}
// 적 장수가 청해 온다 (무력에 자신이 있을 때, 30초마다 한 번쯤 따져 본다)
function duelAiTick(){if(B.phase!=='fight'||B.paused||UI.duelOn)return;B.duelAiT=(B.duelAiT==null?B.time+40:B.duelAiT);if(B.time<B.duelAiT)return;B.duelAiT=B.time+30;
  const mine=B.units.filter(u=>u.isGen&&u.side===B.player&&!u.dead&&!u.fled&&(!u.sq.ally||B.spec.allyCmd)&&(!coOn()||u.sq.own>=0));if(!mine.length)return;/* 동맹군 장수에게는 묻지 않는다 */
  const foes=B.units.filter(u=>u.isGen&&u.side!==B.player&&!u.dead&&!u.fled&&!(B.duelDone||new Set()).has(u));
  for(const f of foes){const tgt=mine.filter(m=>!(B.duelDone||new Set()).has(m)).sort((a,b)=>genWar(a)-genWar(b))[0];if(!tgt)return;
    if(genWar(f)>=genWar(tgt)+8&&Math.random()<.35){UI.battleDuelAsk&&UI.battleDuelAsk(f,tgt);return;}}}

// ---------- 사냥 (주막 '사냥 대회'): 사슴·토끼를 쫓아 정해진 시간 안에 잡는다 ----------
const HUNT_LIMIT=150;
const battleLimit=()=>B&&B.spec&&B.spec.hunt?HUNT_LIMIT:TIME_LIMIT;
// 사냥감 무리를 들판 여기저기에 흩어 놓는다
function huntScatter(){const spots=[];for(const q of B.squads){if(q.side!==1)continue;let x=0,y=0;
    for(let t=0;t<30;t++){x=rnd(BW*.38,BW-120);y=rnd(B.yMin+80,B.yMax-80);if(spots.every(p=>Math.hypot(p.x-x,p.y-y)>260))break;}spots.push({x,y});
    q.formation='loose';q.x=x;q.y=y;q.hx=x;q.hy=y;for(const u of q.units){u.x=x+rnd(-90,90);u.y=clampN(y+rnd(-70,70),B.yMin,B.yMax);}layoutSquad(q);}}
// 사람이 다가오면 반대쪽으로 달아나고, 아니면 풀을 뜯으며 조금씩 옮겨 다닌다. 가장자리에 몰리면 옆으로 빠진다
function preyTick(dt){if(B.phase!=='fight')return;B.preyT=(B.preyT||0)-dt;if(B.preyT>0)return;B.preyT=.35;
  const hunters=B.units.filter(u=>u.side===0&&!u.dead&&!u.fled&&!u.machine);
  for(const q of B.squads){if(q.side!==1||!q.ut.prey)continue;const al=aliveUnits(q);if(!al.length)continue;const c=squadCenter(q);
    let near=null,bd=1e9;for(const h of hunters){const d=Math.hypot(h.x-c.x,h.y-c.y);if(d<bd){bd=d;near=h;}}
    const scare=q.ut===UT.rabbit?230:300;
    if(near&&bd<scare){let dx=c.x-near.x,dy=c.y-near.y;const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;const far=260;
      let tx=c.x+dx*far,ty=c.y+dy*far;const M=70;
      if(tx<M||tx>BW-M||ty<B.yMin+M||ty>B.yMax-M){/* 가장자리: 왼쪽·오른쪽으로 꺾어 빠진다 (더 넓은 쪽) */
        const a1={x:c.x-dy*far,y:c.y+dx*far},a2={x:c.x+dy*far,y:c.y-dx*far};const room=p=>Math.min(p.x-M,BW-M-p.x,p.y-B.yMin-M,B.yMax-M-p.y);const p=room(a1)>room(a2)?a1:a2;tx=p.x;ty=p.y;}
      issue(q,'move',clampN(tx,M,BW-M),clampN(ty,B.yMin+M,B.yMax-M));q.spook=B.time;
      if(!q.spookMsg||B.time-q.spookMsg>8){q.spookMsg=B.time;addText(c.x,c.y-40,q.ut.name+'가 놀라 달아난다!','#fff','#4a5a2a',.8);}}
    else if(B.time-(q.spook||-9)>3&&Math.random()<.12){issue(q,'move',clampN(c.x+rnd(-90,90),80,BW-80),clampN(c.y+rnd(-70,70),B.yMin+80,B.yMax-80));}}}
// 자동으로 치르는 사냥: 장수의 무력·통솔, 활·말을 탄 사람이 많을수록 많이 잡는다
function huntAuto(spec){const a=spec.att,offs=(a.officers||[]).filter(o=>o.status==='active');const best=offs.reduce((m,o)=>Math.max(m,(ST(o,'war')+ST(o,'lead'))/2),45);
  const tot=Math.max(1,troopsSum(a.troops)),rngd=Object.keys(a.troops).reduce((s,k)=>s+(UT[k]&&(UT[k].range||UT[k].cls==='cav'||UT[k].cls==='hacav')?a.troops[k]:0),0)/tot;
  const rate=clampN(.25+(best-55)/120+rngd*.3+(a.troops.hunterb?.12:0)+Math.min(.1,tot/3000),.12,.9);
  const kills={},preyN={},att={...a.troops};let lost=0;
  for(const k in spec.def.troops){const n=Math.round(spec.def.troops[k]/10);preyN[k]=n;let c=0;for(let i=0;i<n;i++)if(Math.random()<rate*(UT[k].prey?1:1.2))c++;kills[k]=c;if(!UT[k].prey)lost+=10*rint(0,2)*n;}
  if(lost){const k0=Object.keys(att).sort((x,y)=>att[y]-att[x])[0];if(k0)att[k0]=Math.max(0,att[k0]-lost);}
  return {winner:'att',att,def:{},offCas:[],kills,preyN,why:'hunt-auto',stats:[]};}

function duelCapChance(win,lose){return Math.max(.1,Math.min(.5,.25+(genWar(win)-genWar(lose))/100));}

// ---------- 운제(구름사다리) ----------
// 성벽 바깥 자리 (성 가운데에서 바깥쪽으로 조금)
function ladderSpot(seg,from){const bl=nearestBlob(from,seg),f=B.fort,ox=bl.x-f.cx,oy=bl.y-f.cy,ol=Math.hypot(ox,oy)||1;return {x:bl.x+ox/ol*55,y:bl.y+oy/ol*32};}
// 알아서 성벽 고르기: 성문·망루는 빼고, 다른 운제가 고른 조각도 피해 가장 가까운 조각
function ladderSeek(q){const u=q.units[0];if(!u||u.dead||u.dock)return;const c=squadCenter(q);let s=q.wallSeg&&!q.wallSeg.dead&&!q.wallSeg.gate?q.wallSeg:null;
  if(!s){const taken=new Set(B.squads.filter(o=>o!==q&&o.machine==='ladder'&&o.wallSeg).map(o=>o.wallSeg));let bd=1e9;
    for(const o of B.segs){if(o.dead||o.tower||o.gate||taken.has(o))continue;const d=Math.hypot(o.x-c.x,o.y-c.y);if(d<bd){bd=d;s=o;}}q.wallSeg=s;}
  if(!s)return;const t=ladderSpot(s,c);if(Math.hypot((q.tx!=null?q.tx:q.x)-t.x,(q.ty!=null?q.ty:q.y)-t.y)>30)issue(q,'move',t.x,t.y);}
// 걸치기: 그 자리 성벽(가까운 덩이 둘)을 공격군 병사가 지나갈 수 있게 한다
function ladderDock(u,s,bl){if(u.dock)return;u.dock={x:bl.x,y:bl.y,seg:s,lad:u};u.facing=bl.x>=u.x?1:-1;u.fy=bl.y<u.y-4?-1:1;u.dockT=B.time;
  for(const b of s.blobs)if(Math.hypot(b.x-bl.x,b.y-bl.y)<60)b.lad=u;(B.ladders=B.ladders||[]).push(u);
  addText(bl.x,bl.y-90,'운제를 걸었다! 성벽을 넘어라!','#fff6d0','#5b4636',1.6);B.shake=Math.max(B.shake||0,.12);if(typeof sfxBattle==='function')sfxBattle('crash');
  for(const q of B.squads)if(q.side===1&&!q.machine)q.morale-=3;}
// 사다리를 오르내리는 동안은 느리다
function ladderSlow(u){if(u.side!==0||u.machine)return 1;let m=1;for(const l of B.ladders){if(l.dead||!l.dock)continue;const d=Math.hypot(l.dock.x-u.x,l.dock.y-u.y);if(l.sl){if(d<42)m=Math.min(m,.4);}else if(d<62)m=Math.min(m,.45);}return m;}
// 성문 표시: 성문 위에 이름과 내구도 (무너지면 '돌파')
function drawGateMark(ctx,V){if(!B.fort)return;if(B.keep)drawKeepMark(ctx,V);const gt=B.segs.find(s=>s.gate);if(!gt||gt.x<V.x0-300||gt.x>V.x0+V.vw+300||gt.y<V.y0-300||gt.y>V.y0+V.vh+300)return;const d=BV.dpr;
  const sx=(gt.x-V.x0)*V.s,sy=(gt.y-V.y0)*V.s-gt.size*.95*V.s-6*d;const label=gt.dead?'🚪 성문 돌파!':'🚪 성문';
  ctx.font=`bold ${Math.round(12*d)}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';const w=Math.max(ctx.measureText(label).width+14*d,64*d);
  ctx.globalAlpha=.92;ctx.fillStyle=gt.dead?'#4a4a4a':'#6a3a12';roundRect(ctx,sx-w/2,sy-9*d,w,18*d,4*d);ctx.fill();ctx.strokeStyle='#ffcf5a';ctx.lineWidth=1.5*d;ctx.stroke();
  ctx.fillStyle='#fff';ctx.fillText(label,sx,sy);
  if(!gt.dead){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(sx-w/2,sy+10*d,w,4*d);ctx.fillStyle=gt.hp/gt.mhp>.5?'#d6b07a':'#e0634e';ctx.fillRect(sx-w/2,sy+10*d,w*Math.max(0,gt.hp/gt.mhp),4*d);}
  ctx.globalAlpha=1;}

// ---------- 사다리 (보병이 메고 가는 공성 사다리) ----------
// 근접 보병 분대는 공성전에서 사다리 1~3개를 메고 간다. 성벽에 막히면 하나를 걸고(2초 남짓) 한 줄로 타고 넘는다.
// 오르는 동안은 느리고 더 다친다. 수비군 근접병은 가까운 사다리를 밀어 넘어뜨린다 (오르던 병사는 떨어진다).
// 성벽 조각의 안쪽(성 가운데 쪽) 방향
function segNormal(s){const dx=s.bx-s.ax,dy=s.by-s.ay,l=Math.hypot(dx,dy)||1;let nx=-dy/l,ny=dx/l;if(nx*(B.fort.cx-s.x)+ny*(B.fort.cy-s.y)<0){nx=-nx;ny=-ny;}return {x:nx,y:ny};}
const onSL=u=>B.sls.some(l=>!l.dead&&Math.abs(l.dock.x-u.x)<40&&Math.abs(l.dock.y-u.y)<40&&Math.hypot(l.dock.x-u.x,l.dock.y-u.y)<40);
// 사다리를 걸 자리: 고른 조각(오른쪽 클릭) 또는 분대에서 가까운 성벽 조각, 다른 사다리·운제와 겹치지 않는 덩이
function slSpot(u,q){const ok=(s,b)=>!s.dead&&!b.lad&&!B.sls?.some(l=>!l.dead&&Math.hypot(l.dock.x-b.x,l.dock.y-b.y)<70);
  if(q.slPick&&ok(q.slPick.seg,q.slPick.bl))return q.slPick;
  const c=squadCenter(q);let cand=null;
  if(q.ladSeg&&!q.ladSeg.dead&&!q.ladSeg.gate&&!q.ladSeg.tower)cand=[q.ladSeg];
  else{cand=B.segs.filter(s=>!s.dead&&!s.tower&&!s.gate&&Math.hypot(s.x-c.x,s.y-c.y)<460);}
  let best=null,bd=1e9;for(const s of cand)s.blobs.forEach((b,i)=>{if(!ok(s,b))return;const nearTower=B.segs.some(t=>t.tower&&Math.hypot(t.x-b.x,t.y-b.y)<110);const d=Math.hypot(b.x-c.x,b.y-c.y)+(i===0||i===4?40:0)+(nearTower?220:0);/* 모서리 망루 옆은 피한다 */if(d<bd){bd=d;best={seg:s,bl:b};}});
  q.slPick=best;return best;}
// 막힌 병사: 사다리가 있으면 걸러 가고, 없으면 벽(성문)을 친다. 돌려주는 값: 갈 곳, null이면 제자리
function wallBlock(u,seg,dt){const q=u.sq;
  if(q.ladN>0&&(q.ladSeg?!q.ladSeg.gate:!seg.gate||q.escal)){const p=slSpot(u,q);/* 성문을 노리면 성문을 치고, 성벽에 막히면 사다리를 건다 */if(p){const d=Math.hypot(p.bl.x-u.x,p.bl.y-u.y);
      if(d<p.bl.r+26){u.facing=p.bl.x>=u.x?1:-1;if(B.time-(u.plantSeen||-9)>.3)u.plantT=0;u.plantSeen=B.time;u.plantT=(u.plantT||0)+dt;if(u.plantT>=2.2)slTry(q,p.seg,p.bl);return null;}/* 자리를 뜨면 처음부터 */
      return {x:p.bl.x,y:p.bl.y};}}
  const bl=nearestBlob(u,seg),db=Math.hypot(bl.x-u.x,bl.y-u.y);
  if(db<bl.r+22){u.facing=bl.x>=u.x?1:-1;if(u.atkT<=0)wallAttack(u,seg);return null;}
  return {x:bl.x,y:bl.y};}
function slPlant(q,seg,bl){const n=segNormal(seg);
  const L={sl:true,side:q.side,own:q,dock:{x:bl.x,y:bl.y,seg},fx:bl.x+(n.x>0?-58:58),fy:bl.y+24,n,y:bl.y+20,/* 바깥쪽으로 비스듬히 기대 세운다 */hp:100,mhp:100,dead:false,t0:B.time,bl};
  L.dock.lad=L;L.bls=seg.blobs.filter(b=>!b.lad&&Math.hypot(b.x-bl.x,b.y-bl.y)<36);for(const b of L.bls)b.lad=L;/* 이웃 덩이까지 비켜야 한 사람이 지나간다 */(B.ladders=B.ladders||[]).push(L);(B.sls=B.sls||[]).push(L);q.ladN--;q.slPick=null;for(const x of q.units)x.plantT=0;
  addText(bl.x,bl.y-96,'사다리를 걸었다!','#fff6d0','#5b4636',1.1);if(typeof sfxBattle==='function')sfxBattle('clash');
  for(const o of B.squads)if(o.side===1&&!o.machine)o.morale-=1;}
// 수비군이 밀어낼 사다리: 자기 자리에서 260 안쪽. 돌려주는 값: undefined(없음) / 갈 곳 / null(밀고 있음)
function slPushGoal(u){const home=slotPos(u.sq,u);let best=null,bd=1e9;
  for(const l of B.sls){if(l.dead||l.dock.seg.dead)continue;const d=Math.min(Math.hypot(l.dock.x-home.x,l.dock.y-home.y),Math.hypot(l.dock.x-u.x,l.dock.y-u.y)+40);if(d<260&&d<bd){bd=d;best=l;}}
  if(!best)return undefined;const f=B.fort,cx=f.cx-best.dock.x,cy=f.cy-best.dock.y,cl=Math.hypot(cx,cy)||1,ip={x:best.dock.x+cx/cl*52,y:best.dock.y+cy/cl*52};/* 성 가운데 쪽 (모서리에서도 성 안) */
  if(Math.hypot(ip.x-u.x,ip.y-u.y)<30){u.facing=best.dock.x>=u.x?1:-1;if(u.atkT<=0)slHit(u,best);return null;}return ip;}
function slHit(u,l){const ut=u.sq.ut;u.atkT=ut.cd*rnd(.9,1.2);
  u.anim={row:1,t:0,dur:.5,hitAt:.3,done:false,fn:()=>{if(l.dead)return;l.hp-=(6+(ut.atk||4)*.5)*(u.type==='axe'||u.type==='heavy'?1.5:1);l.hitT=B.time;if(l.hp<=0)slTopple(l);}};}
function slTopple(l){l.dead=true;l.deadT=B.time;for(const b of l.bls||[l.bl])if(b.lad===l)b.lad=null;
  addText(l.dock.x,l.dock.y-96,'사다리를 밀어 넘겼다!','#fff','#244f7a',1.2);if(typeof sfxBattle==='function')sfxBattle('crash');
  for(const u of B.units){if(u.dead||u.side!==0||u.machine)continue;const d=Math.hypot(l.dock.x-u.x,l.dock.y-u.y);if(d<48){damage(u,6,null,false);if(!u.dead){u.fallT=FALL_T;u.anim=null;u.kbx-=l.n.x*120;u.kby-=l.n.y*120;}}}
  if(l.own&&!l.own.dead)l.own.morale-=3;for(const o of B.squads)if(o.side===1&&!o.machine)o.morale=Math.min(100,o.morale+1.5);}
// 그리기: 바깥 땅에서 성벽 위로 기대 세운 사다리 (넘어지면 바깥으로 눕는다)
function drawSL(ctx,l){if(BA('sladder')&&BA('s_sladder')){drawSLImg(ctx,l);return;}const im=null;let fx=l.fx,fy=l.fy,tx=l.dock.x+l.n.x*4,ty=l.dock.y-86,a=1;
  if(l.dead){const t=Math.min(1,(B.time-l.deadT)/.5);a=Math.max(0,1-(B.time-l.deadT-.5)/2);const ox=fx-l.n.x*100,oy=fy-l.n.y*60+10;tx=tx+(ox-tx)*t;ty=ty+(oy-ty)*t;}
  const L=Math.hypot(tx-fx,ty-fy)||1,ang=Math.atan2(ty-fy,tx-fx)+Math.PI/2;
  ctx.save();ctx.globalAlpha=a*(l.hitT&&B.time-l.hitT<.08?.75:1);ctx.translate(fx,fy);ctx.rotate(ang);
  if(im){const w=L*im.width/im.height;ctx.drawImage(im,-w/2,-L,w,L);}
  else{ctx.strokeStyle='#5a3a1c';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(-7,-L);ctx.moveTo(8,0);ctx.lineTo(7,-L);ctx.stroke();
    ctx.strokeStyle='#8a6034';ctx.lineWidth=3;ctx.beginPath();for(let y=-10;y>-L+4;y-=13){ctx.moveTo(-8,y);ctx.lineTo(8,y);}ctx.stroke();
    ctx.strokeStyle='#c09060';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(-8,-L);ctx.stroke();}
  ctx.restore();ctx.globalAlpha=1;
  if(!l.dead&&l.hp<l.mhp){const w=34;ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(tx-w/2-1,ty-13,w+2,6);ctx.fillStyle=l.hp/l.mhp>.5?'#d6b07a':'#e0634e';ctx.fillRect(tx-w/2,ty-12,w*Math.max(0,l.hp/l.mhp),4);}}

// 성 밖에서 틈까지 가는 곧은길이 성을 가로지르면, 성 모서리 바깥을 돌아간다
function fortCross(x0,y0,x1,y1){for(let k=1;k<10;k++){const t=k/10;if(inFort(x0+(x1-x0)*t,y0+(y1-y0)*t))return true;}return false;}
function fortDetour(u,to){if(!fortCross(u.x,u.y,to.x,to.y))return to;const f=B.fort;let best=to,bd=1e9;
  for(const p of f.pts){const ox=p.x-f.cx,oy=p.y-f.cy,ol=Math.hypot(ox,oy)||1,c={x:p.x+ox/ol*120,y:clampN(p.y+oy/ol*90,B.yMin,B.yMax)};
    if(fortCross(u.x,u.y,c.x,c.y))continue;const d=Math.hypot(c.x-u.x,c.y-u.y)+Math.hypot(to.x-c.x,to.y-c.y)+(fortCross(c.x,c.y,to.x,to.y)?600:0);if(d<bd){bd=d;best=c;}}
  return best;}
// ---------- 공성 병기 동작 시트 (03_병기/*_시트.webp) ----------
// 1024×1536, 한 칸 256×256. 행: 1 이동 · 2 작동(발사·타격·전개) · 3 대기/피격/파손/완파 (오른쪽 아래=앞) / 4~6 같은 순서로 오른쪽 위(뒤). 왼쪽은 좌우 반전.
const SHEET_K=1.3;/* 시트 한 칸은 아이콘보다 여백이 넓어 조금 크게 그린다 */
function machineFrame(u){const r0=u.fy<0?3:0;
  if(u.dead)return [r0+2,3];
  if(u.machine==='ladder'&&u.dock)return [r0+1,Math.min(3,Math.floor((B.time-(u.dockT||0))/.3))];/* 운제: 걸치면 사다리를 펼친 채로 */
  if(u.machine==='hwacha'&&u.burst>0&&u.hwachaSalvoSize)
    return [r0+1,Math.min(3,Math.floor(4*(1-u.burst/u.hwachaSalvoSize)))];
  if(u.anim)return [r0+1,Math.min(3,Math.floor(u.anim.t/u.anim.dur*4))];
  if(u.hitT>0)return [r0+2,1];
  if(u.moving)return [r0,Math.floor(u.walk*1.5)%4];
  return [r0+2,u.hp<u.mhp*.5?2:0];}
function drawMachineSheet(ctx,u,sh){const S=u.size*SHEET_K,[r,c]=machineFrame(u);let a=1;
  if(u.dead){const t=B.time-u.deadT;a=t>6?.6:1;}if(u.hitT>0&&!u.dead)a*=.85;
  ctx.save();ctx.globalAlpha=a;ctx.translate(u.x,u.y);if(u.facing<0)ctx.scale(-1,1);ctx.drawImage(sh,c*256,r*256,256,256,-S*128/256,-S*228/256,S,S);ctx.restore();ctx.globalAlpha=1;
  if(u.burnT>0&&!u.dead){const fi=BA('fire');if(fi){const fr=Math.floor(B.time*10+u.id)%4;ctx.drawImage(fi,fr*64,0,64,64,u.x-24,u.y-u.size*.7,48,48);}}
  if(!u.dead){const w=Math.min(70,u.size*.5),yy=u.y-u.size*.92;ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(u.x-w/2-1,yy-1,w+2,6);ctx.fillStyle=u.hp/u.mhp>.5?'#d6b07a':'#e0634e';ctx.fillRect(u.x-w/2,yy,w*Math.max(0,u.hp/u.mhp),4);}}
// 보병 사다리: 그림의 바닥점(68,220)을 땅에, 성벽 접점(183,28)을 성벽 위에 맞춘다
const SL_GX=[206,207,209,210,206,50,62,74,77,79,79,84,56,57,58,59,58,60,67,75,78,76,79,83];/* 칸마다 바닥점 x */
function drawSLImg(ctx,l){const fx=l.fx,fy=l.fy,tx=l.dock.x,ty=l.dock.y-80;const mir=tx<fx;
  if(l.dead){const t=B.time-l.deadT,a=Math.max(0,1-(t-1)/2);if(a<=0)return;const sh=BA('s_sladder'),rear=ty<fy&&Math.abs(tx-fx)<20?0:0,r=2+rear,S=140;
    ctx.save();ctx.globalAlpha=a;ctx.translate(fx-l.n.x*30,fy-l.n.y*20);if(mir)ctx.scale(-1,1);ctx.drawImage(sh,3*256,r*256,256,256,-S*SL_GX[11]/256,-S*225/256,S,S);ctx.restore();ctx.globalAlpha=1;return;}
  const im=BA('sladder'),vx=(mir?-1:1)*115,vy=-192,L=Math.hypot(tx-fx,ty-fy),sc=L/Math.hypot(vx,vy),rot=Math.atan2(ty-fy,tx-fx)-Math.atan2(vy,vx);
  ctx.save();if(l.hitT&&B.time-l.hitT<.08)ctx.globalAlpha=.75;ctx.translate(fx,fy);ctx.rotate(rot);ctx.scale(mir?-sc:sc,sc);ctx.drawImage(im,-68,-220);ctx.restore();ctx.globalAlpha=1;
  if(l.hp<l.mhp){const w=34;ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(tx-w/2-1,ty-13,w+2,6);ctx.fillStyle=l.hp/l.mhp>.5?'#d6b07a':'#e0634e';ctx.fillRect(tx-w/2,ty-12,w*Math.max(0,l.hp/l.mhp),4);}}
// 사다리를 세우는 병사: 분대마다 가장 오래 세운 한 명 자리에 '세우기' 칸
function drawPlanting(ctx,inView){const sh=BA('s_sladder');if(!sh)return;
  for(const q of B.squads){if(!(q.ladN>0))continue;let best=null;for(const u of q.units)if(!u.dead&&u.plantT>.05&&B.time-(u.plantSeen||-9)<.25&&(!best||u.plantT>best.plantT))best=u;
    if(!best||!inView(best.x,best.y))continue;const p=q.slPick;const up=p?p.bl.y<best.y:true,mir=p?p.bl.x<best.x:best.facing<0,r=up?4:1,c=Math.min(3,Math.floor(best.plantT/2.2*4)),S=140;
    ctx.save();ctx.translate(best.x,best.y+4);if(mir)ctx.scale(-1,1);ctx.drawImage(sh,c*256,r*256,256,256,-S*SL_GX[r*4+c]/256,-S*225/256,S,S);ctx.restore();}}

// ---------- 지역 특성 전장 ----------
// 고을의 지형·거점·산업·위치(북·중·남)·계절을 전장에 옮긴다. B.fieldTags는 전투 머리판에 보인다.
//  해안(항구나루·수산): 아래쪽이 바다(못 들어감)와 모래톱, 배 / 농업·시골·평원: 논(걷기 느림, 기병·병기는 더) / 목축: 탁 트인 풀밭과 소·말
//  철생산·군수: 바위·자갈과 대장간 / 수렵: 숲이 더 / 상업·교역·번화: 길가 마을(집·장터·주막) / 강가: 강변 습지
//  겨울 북쪽(또는 눈 오는 날): 눈 덮인 땅 / 가을: 마른 풀이 많다
function regionFeatures(g,r,ter,srand,patch,tile,scatter,addProp){const tags=[];const eco=r.economy,node=r.nodeType,sp=B.spec;
  const se=MONTH_SEASON(battleMonth(sp)),lat=regionLat(r);
  const TN={river:'강가',mountain:'산악',urban:'번화가',rural:'시골',frontier:'변방',plain:'평원',defense:'요새지'};tags.push(TN[ter]||'들판');
  const midX=x=>x>BW*.33&&x<BW*.67;
  // 해안
  if((node==='항구나루'||eco==='수산')&&ter!=='mountain'){/* 강가 나루면 강이 바다로 흘러든다 */const sy=BH-300;
    for(let x=-40;x<BW;x+=200)patch('sand',x+100,sy+10,140,.95);
    for(let y=sy+60;y<BH;y+=220)for(let x=0;x<BW;x+=220)tile('water',x,y,230,230);
    B.props=B.props.filter(p=>p.y<sy+20);B.blobs=B.blobs.filter(b=>b.y<sy+20);/* 바닷속 나무·돌은 치운다 */
    B.yMax=Math.min(B.yMax,sy-20);B.zones.push({kind:'sea',x:0,y:sy+40,w:BW,h:BH-sy,mul:.2,name:'바다'});
    addProp(srand()<.5?'ship1':'ship2',BW*(.2+srand()*.2),sy+170,150);addProp('ship1',BW*(.62+srand()*.2),sy+200,170);
    scatter(8,['reeds','grass2','stones'],{x:0,y:sy-60,w:BW,h:90},0);tags.push('해안');}
  // 논·밭
  if(eco==='농업'||ter==='rural'||ter==='plain'){const n=eco==='농업'?3:2;
    for(let i=0;i<n;i++){let w=rnd(380,560),h=rnd(220,300),x=BW*(.34+srand()*.24)-w/2+(i-1)*rnd(0,260),y=i%2?BH*(.22+srand()*.1):BH*(.62+srand()*.1);
      if(B.river){const rl=B.river.x-B.river.hw-90,rr=B.river.x+B.river.hw+90;if(x<rr&&x+w>rl)x=i%2?rr+40:rl-w-40;}/* 강물 위에는 논을 내지 않는다 */
      if(sp.siege&&x+w>BW*.73-860)x=BW*.73-860-w;/* 성 앞은 비운다 */
      if(B.yMax<y+h||y<B.yMin)continue;let row=0;for(let yy=y;yy<y+h;yy+=47,row++)for(let xx=x+(row%2?86:0);xx<x+w;xx+=172)tile('paddy',xx-100,yy-129,200,200);/* 마름모 논배미를 엇갈려 깐다 */
      B.zones.push({kind:'paddy',x,y,w,h,mul:.78,name:'논'});}
    addProp('farm',BW*.5+rnd(-200,200),B.yMin+70,170);addProp('hut',BW*.42,B.yMax-40,130);addProp('hut',BW*.6,B.yMax-30,130);tags.push('논');}
  // 목축: 트인 풀밭과 가축
  if(eco==='목축'){B.props=B.props.filter(p=>!(['pine','tree','oldtree'].includes(p.k)&&midX(p.x)));
    for(let i=0;i<7;i++){const k=['cow','horse','horse','cow','pig'][i%5];addProp(k,BW*(.15+srand()*.7),i%2?B.yMin+40+srand()*90:B.yMax-30-srand()*90,k==='pig'?42:64);}tags.push('목초지');}
  // 철·군수: 바위산 자락
  if(eco==='철생산'||eco==='군수'){for(let i=0;i<4;i++)patch('gravel',BW*(.3+srand()*.4),BH*(.25+srand()*.5),rnd(140,220),.9);
    scatter(eco==='철생산'?12:6,['rock','mossy','stones','flat'],{x:BW*.3,y:B.yMin+150,w:BW*.4,h:B.yMax-B.yMin-300},26);
    if(eco==='철생산'){addProp('smithy',BW*.5+rnd(-150,150),B.yMin+60,150);tags.push('광산 자락');}}
  // 수렵: 숲이 더
  if(eco==='수렵'){for(let i=0;i<2;i++){const cx=BW*(.3+srand()*.4),cy=i?BH*.3:BH*.7,rad=rnd(150,210);patch('forest',cx,cy,rad,.95);B.zones.push({kind:'forest',cx,cy,r:rad*.8,mul:.62,cover:.7,name:'숲'});scatter(6,['pine','tree','oldtree'],{x:cx-rad*.7,y:cy-rad*.7,w:rad*1.4,h:rad*1.4},0);}tags.push('사냥터 숲');}
  // 상업·교역·번화: 길가 마을
  if(eco==='상업'||eco==='교역'||ter==='urban'){const ks=['market','inn','hut','hut','market','inn'];
    const ry=BH*.3;for(let x=0;x<BW;x+=200)tile('road',x,ry-100,200,200,Math.PI/2);
    for(let i=0;i<8;i++){const k=ks[i%6],x=BW*((sp.siege?.12:.36)+i*.04)+rnd(-20,20),top=i%2===0;addProp(k,x,top?ry-95:ry+125,k==='hut'?120:150,34);}/* 길 양쪽에 늘어선 집·장터·주막 (지나갈 수 없다) */tags.push('길가 마을');}
  // 강가: 강변 습지
  if(ter==='river'&&B.river){for(let i=0;i<3;i++){const side=i%2?1:-1,cx=B.river.x+side*(B.river.hw+150),cy=BH*(.2+srand()*.6),rad=rnd(110,160);if(B.fords&&B.fords.some(f=>Math.abs(f-cy)<140))continue;patch('marsh',cx,cy,rad,.9);B.zones.push({kind:'marsh',cx,cy,r:rad*.75,mul:.7,name:'습지'});}tags.push('습지');}
  // 계절
  if(se==='가을'){for(let i=0;i<5;i++)patch('dry',srand()*BW,B.yMin+srand()*(B.yMax-B.yMin),rnd(200,320),.8);}
  B.snowGround=se==='겨울'&&(lat==='north'||B.weather.id==='snow');
  tags.push(se+(B.snowGround?'(눈밭)':''));if(lat==='north')tags.push('북방');else if(lat==='south')tags.push('남방');
  B.fieldTags=tags;}

// 전장 특성 미리 보기 (모의 전투 설정 화면): regionFeatures와 같은 규칙으로 이름만
function fieldTagsPreview(r,m){const ter=TERRAIN_INFO[r.terrain].key,eco=r.economy,t=[];
  t.push({river:'강가',mountain:'산악',urban:'번화가',rural:'시골',frontier:'변방',plain:'평원',defense:'요새지'}[ter]||'들판');
  if((r.nodeType==='항구나루'||eco==='수산')&&ter!=='mountain')t.push('해안');if(eco==='농업'||ter==='rural'||ter==='plain')t.push('논');
  if(eco==='목축')t.push('목초지');if(eco==='철생산')t.push('광산 자락');if(eco==='수렵')t.push('사냥터 숲');if(eco==='상업'||eco==='교역'||ter==='urban')t.push('길가 마을');if(ter==='river')t.push('습지');
  const lat=regionLat(r),se=MONTH_SEASON(m);t.push(se+(se==='겨울'&&lat==='north'?'(눈밭)':''));if(lat!=='mid')t.push(lat==='north'?'북방':'남방');return t.join(' · ');}

// ---------- 장수 표시: 역할(왕·장수·책사)마다 색·깃발 글자·이름표 ----------
const genRole=u=>{const o=u.officer||{};return o.king||o.role==='왕'?'king':o.role==='책사'?'strat':'gen';};
const genRoleCol=u=>({king:'#ffd54a',strat:'#7cc4ff',gen:'#ff7a5c'})[genRole(u)];
const genIcon=u=>({king:'👑',strat:'📜',gen:'⚔'})[genRole(u)];
const genGlyph=u=>({king:'王',strat:'策',gen:'將'})[genRole(u)];
// 등 뒤에 꽂은 나라 색 깃발 (역할 글자, 바람에 흔들림)
function drawGenFlag(ctx,u){const s=u.size,f=u.facing<0?1:-1,px=u.x+f*s*.2,top=u.y-s*1.62,bot=u.y-s*.4,wv=Math.sin(B.time*4+u.id)*3,fw=32,fh=40;
  ctx.save();ctx.strokeStyle='#3a2a14';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(px,bot);ctx.lineTo(px,top-4);ctx.stroke();
  ctx.fillStyle=sqCol(u.sq);ctx.strokeStyle=genRoleCol(u);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px,top);ctx.lineTo(px+f*fw,top+wv);ctx.lineTo(px+f*fw,top+fh+wv);ctx.lineTo(px+f*fw*.5,top+fh-7+wv*.5);ctx.lineTo(px,top+fh);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#fff';ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=2.5;ctx.font='bold 22px "Batang","Malgun Gothic",serif';ctx.textAlign='center';ctx.textBaseline='middle';const gx=px+f*fw*.5,gy=top+fh*.45+wv*.6;ctx.strokeText(genGlyph(u),gx,gy);ctx.fillText(genGlyph(u),gx,gy);ctx.restore();}
// 머리 위 이름표: 역할 그림 + 이름, 테두리는 역할 색, 아래는 체력
function drawGenPlate(ctx,u,V){const d=BV.dpr,sx=(u.x-V.x0)*V.s,sy=(u.y-V.y0)*V.s-u.size*1.7*V.s-12*d,rc=genRoleCol(u),label=genIcon(u)+' '+u.officer.name;
  ctx.font=`bold ${Math.round(12*d)}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(label).width+16*d;
  ctx.globalAlpha=.95;ctx.fillStyle=sqDark(u.sq);roundRect(ctx,sx-w/2,sy-10*d,w,20*d,10*d);ctx.fill();ctx.strokeStyle=u===B.ctrl?'#ffffff':rc;ctx.lineWidth=(u===B.ctrl?3:2)*d;ctx.stroke();
  ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.fillText(label,sx,sy+.5*d);
  const bw=w*.8;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(sx-bw/2,sy+11*d,bw,4*d);ctx.fillStyle=u.hp/u.mhp>.35?rc:'#e0634e';ctx.fillRect(sx-bw/2,sy+11*d,bw*Math.max(0,u.hp/u.mhp),4*d);}

// ---------- 관전 클로즈업 ----------
// 분대·장수를 누르면 화면이 따라가며 확대한다(휠로 배율 조절). Tab/Shift+Tab 다음 분대, V 자동 연출(가장 치열한 곳을 골라 옮겨 다님), Esc·WASD·빈 곳 클릭 = 풀기.
function watchFollow(t){B.follow=t;B.sel=new Set(t?[t.sq||t]:[]);if(t&&!(B.followZ>1.6))B.followZ=2.2;if(UI.watchBar)UI.watchBar();}
function watchStop(){B.follow=null;B.director=false;B.sel=new Set();if(UI.watchBar)UI.watchBar();}
function watchPick(p,w){const u=unitAt(w,null,30);if(u&&u.isGen){B.director=false;watchFollow(u);return;}const q=squadAt(p,null);if(q){B.director=false;watchFollow(q);return;}watchStop();}
function watchPool(){return B.squads.filter(q=>!q.routed&&aliveUnits(q).length&&!q.ut.prey).sort((a,b)=>a.side-b.side||a.id-b.id);}
function watchCycle(dir){const l=watchPool();if(!l.length)return;const cur=B.follow&&(B.follow.sq||B.follow);let i=l.indexOf(cur);i=(i+dir+l.length)%l.length;B.director=false;watchFollow(l[i]);}
function watchDirector(){B.director=!B.director;if(B.director){B.dirT=0;B.follow=null;}else watchStop();if(UI.watchBar)UI.watchBar();addText(B.cam.x,B.cam.y,B.director?'🎥 자동 연출: 가장 치열한 곳을 따라갑니다':'자동 연출 끔','#fff6d0','#334',1.1);}
// 볼거리 점수: 맞붙은 병사·장수·사기 흔들림
function watchHeat(q){const al=aliveUnits(q);let n=0;for(const u of al)if(u.target&&!u.target.dead)n++;return n*2+(q.general&&!q.general.dead&&q.general.target?6:0)+(q.morale<35?4:0)+(q.machine&&q.units[0]&&(q.units[0].anim||q.units[0].dock)?5:0);}
function watchTarget(dt){
  if(B.director){B.dirT=(B.dirT||0)-dt;const cur=B.follow&&(B.follow.sq||B.follow);const alive=cur&&aliveUnits(cur).length&&!cur.routed;
    if(!alive||B.dirT<=0){const l=watchPool();let best=null,bs=-1;for(const q of l){const h=watchHeat(q)*(q===cur?1.3:1);if(h>bs){bs=h;best=q;}}
      if(best&&best!==cur){B.follow=best.general&&!best.general.dead&&best.general.target?best.general:best;B.sel=new Set([best]);if(!(B.followZ>1.6))B.followZ=2.1;if(UI.watchBar)UI.watchBar();}B.dirT=7;}}
  const f=B.follow;if(!f)return null;
  if(f.isGen){if(!f.dead&&!f.fled)return {x:f.x,y:f.y};B.follow=f.sq;}
  const q=B.follow,c=squadCenter(q);if(!c.n){if(B.director){B.dirT=0;return null;}watchStop();return null;}return c;}
// 화면 위 자막: 따라가는 분대(장수)의 이름·병력·사기·하는 일, 위아래 영화 띠
function drawWatchCaption(ctx){const f=B.follow,d=BV.dpr,W=BV.w,H=BV.h,q=f.sq||f;if(!q||!q.units)return;
  ctx.save();ctx.fillStyle='rgba(0,0,0,.42)';const bar=Math.round(H*.05);ctx.fillRect(0,0,W,bar);ctx.fillRect(0,H-bar,W,bar);
  const S=B.sides[q.side],al=aliveUnits(q).filter(u=>!u.isGen).length;
  const what=q.routed?'달아나는 중':aliveUnits(q).some(u=>u.target&&!u.target.dead)?'맞붙어 싸우는 중':q.tx!=null?'움직이는 중':'자리를 지키는 중';
  const line=f.isGen?`${genIcon(f)} ${f.officer.name} (${f.officer.role}) · 체력 ${Math.round(f.hp/f.mhp*100)}% · ${q.machine?q.name:q.ut.name+' '+fmt(al*B.fig)+'명'} · 사기 ${Math.round(q.morale)}`
    :`${q.general&&!q.general.dead?genIcon(q.general)+' '+q.general.officer.name+' · ':''}${q.machine?q.name:q.ut.name+' '+fmt(al*B.fig)+'명'} · 사기 ${Math.round(q.morale)} · ${what}`;
  const txt=`${sqNat(q)}${q.ally?' (동맹)':''} ${q.side===0?'공격':'수비'} — ${line}${B.director?' · 자동 연출':''}`;
  ctx.font=`bold ${Math.round(14*d)}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';const icon=battleIconArt(B.director?'autoPresentation':'spectate'),size=22*d,tw=ctx.measureText(txt).width,w=tw+(icon?size:0)+28*d,y=H-bar-150*d;
  ctx.fillStyle=S.dark;ctx.globalAlpha=.9;roundRect(ctx,W/2-w/2,y-15*d,w,30*d,15*d);ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=S.color;ctx.lineWidth=2*d;ctx.stroke();ctx.fillStyle='#fff';drawBattleIconLabel(ctx,txt,W/2,y,tw,icon,size);ctx.restore();}

// ---------- 특기 단축키 ----------
const SKILL_KEYS=['KeyK','KeyL','Semicolon','Quote'],SKILL_KEY_TXT=['K','L',';',"'"];
// 단축키가 가리키는 장수: 조종 중인 장수 → 고른 분대의 장수 → (특기 가진 장수가 하나뿐이면) 그 장수. 특기 없는 장수는 건너뛴다
function skillFocus(){if(!B)return null;const S=B.sides[B.player],list=(S.skillList||[]).filter(x=>(!x.ally||B.spec.allyCmd)&&(!coOn()||canCmd((genUnitOf(x.o)||{}).sq)));const has=o=>o&&list.some(x=>x.o===o)&&(()=>{const g=genUnitOf(o);return g&&!g.dead&&!g.fled;})();
  if(B.ctrl&&!B.ctrl.dead&&has(B.ctrl.officer))return B.ctrl.officer;
  for(const q of B.sel)if(q.side===B.player&&q.general&&has(q.general.officer))return q.general.officer;
  const all=[...new Set(list.map(x=>x.o))].filter(has);return all.length===1?all[0]:null;}

// ---------- 동맹군 ----------
// spec.att/def.allies = [{nation,troops,officers,train,morale}] — 같은 편에서 제 나라 색·그림으로 싸운다
const armyMen=d=>troopsSum(d.troops)+(d.allies||[]).reduce((a,x)=>a+troopsSum(x.troops),0);
const sqNat=q=>q&&q.nation||B.sides[q.side].nation;
const sqCol=q=>(NATIONS[sqNat(q)]||NATIONS[B.sides[q.side].nation]).color;
const sqDark=q=>(NATIONS[sqNat(q)]||NATIONS[B.sides[q.side].nation]).dark;
// 자동 셈(결과로 건너뛰기)용: 동맹군 병력·장수를 본군에 합친다
function mergeAllies(sp){if(!sp.att.allies&&!sp.def.allies)return sp;const m=d=>{if(!d.allies||!d.allies.length)return d;const tr={...d.troops};for(const a of d.allies)for(const k in a.troops)tr[k]=(tr[k]||0)+a.troops[k];return {...d,troops:tr,officers:[...d.officers,...d.allies.flatMap(a=>a.officers||[])]};};return {...sp,att:m(sp.att),def:m(sp.def)};}

// ---------- 여러 분대를 한 곳으로 ----------
// 모여 있으면(가운데에서 GRP_KEEP 안) 서로의 자리를 그대로 옮기고, 흩어져 있으면 찍은 곳을 가운데로
// 앞줄 = 근접·기병, 뒷줄 = 궁병·병기. 줄 안에서는 지금 좌우 순서대로 (서로 엇갈려 지나가지 않게)
const GRP_KEEP=240,GRP_ROW_W=1000;
function grpW(q){if(q.machine)return 90;let a=1e9,b=-1e9;for(const u of aliveUnits(q)){if(u.isGen||!u.slot)continue;a=Math.min(a,u.slot.f);b=Math.max(b,u.slot.f);}return a>b?100:b-a+(q.ut.cls==='cav'||q.ut.cls==='hacav'?60:40);}
function grpD(q){if(q.machine)return 110;let a=1e9,b=-1e9;for(const u of aliveUnits(q)){if(u.isGen||!u.slot)continue;a=Math.min(a,u.slot.d);b=Math.max(b,u.slot.d);}return a>b?80:b-a+50;}
function groupSlots(sel,w){const cs=sel.map(q=>squadCenter(q));let cx=0,cy=0;cs.forEach(c=>{cx+=c.x;cy+=c.y;});cx/=sel.length;cy/=sel.length;
  const spread=Math.max(0,...cs.map(c=>Math.hypot(c.x-cx,c.y-cy)));
  // 무리 바깥을 누르면 그쪽을 바라보고 나란히 서고, 무리 안쪽(분대 사이)을 누르면 분대들이 지금 바라보는 방향 그대로 그 자리에 붙어 선다
  // (예전에는 안쪽을 누르면 서로의 간격을 그대로 두거나 첫 분대 방향으로 줄을 새로 짜서, 모이지 않고 옆으로 벌어져 보였다)
  const far=Math.hypot(w.x-cx,w.y-cy)>Math.max(60,spread*.8);let ang;
  if(far)ang=Math.atan2(w.y-cy,w.x-cx);
  else{let sx=0,sy=0;for(const q of sel){sx+=Math.cos(q.dir||0);sy+=Math.sin(q.dir||0);}ang=Math.hypot(sx,sy)>.01?Math.atan2(sy,sx):(sel[0].dir||0);}
  if(sel.length<2||far&&spread<=GRP_KEEP)return {cs,ang,far,pts:cs.map(c=>({x:w.x+(c.x-cx),y:w.y+(c.y-cy)}))};
  const co=Math.cos(ang),si=Math.sin(ang),lat=c=>-(c.x-cx)*si+(c.y-cy)*co;
  const idx=sel.map((q,i)=>i),back=i=>!!(sel[i].machine||sel[i].ut.range&&sel[i].ut.cls!=='cav');
  const rows=[];for(const grp of [idx.filter(i=>!back(i)),idx.filter(back)]){grp.sort((a,b)=>lat(cs[a])-lat(cs[b]));/* 한 줄 폭은 GRP_ROW_W 안으로, 넘치면 다음 줄 */const nr=Math.max(1,Math.ceil(grp.reduce((t,i)=>t+grpW(sel[i])+30,0)/GRP_ROW_W)),per=Math.ceil(grp.length/nr);for(let k=0;k<grp.length;k+=per)rows.push(grp.slice(k,k+per));}
  const pts=new Array(sel.length),GAP=30;const depths=rows.map(r=>Math.max(...r.map(i=>grpD(sel[i]))));const total=depths.reduce((a,b)=>a+b,0)+GAP*(rows.length-1);
  let off=total/2;/* 앞줄이 찍은 곳보다 조금 앞에, 모두의 가운데가 찍은 곳 */
  rows.forEach((r,ri)=>{const dpt=off-depths[ri]/2;off-=depths[ri]+GAP;const ws=r.map(i=>grpW(sel[i])),W=ws.reduce((a,b)=>a+b,0)+GAP*(r.length-1);let x=-W/2;
    r.forEach((i,k)=>{const f=x+ws[k]/2;x+=ws[k]+GAP;pts[i]={x:w.x+co*dpt-si*f,y:w.y+si*dpt+co*f};});});
  return {cs,ang,far,pts};}

// 여러 분대 명령에 조종 중인 장수의 분대가 들어 있으면: 그 분대는 장수를 따라오므로(X) 장수도 그 자리로 걸어간다
// (전엔 따라오기가 이동 목표를 장수 자리로 덮어써, 진격 명령을 받고도 장수 곁·뒤로 돌아가곤 했다)
function ctrlJoin(q,t){const g=B.ctrl;if(!g||g.dead||q!==g.sq||!q.follow)return;const pt={x:clampN(t.x,10,BW-10),y:clampN(t.y,B.yMin,B.yMax)};if(q.amove){B.ctrlAtk=pt;B.ctrlTo=null;}else{B.ctrlTo=pt;B.ctrlAtk=null;}g.target=null;B.camFree=!!B.camHold;}
// ---------- 일기토 상대 고르기 ----------
const duelFoes=g=>B.units.filter(u=>u.isGen&&u.side!==g.side&&!u.dead&&!u.fled&&!(B.duelDone||new Set()).has(u));
function duelPickAt(p,w){const g=B.pickDuel.g,fs=duelFoes(g);let best=null,bd=60*60;
  for(const f of fs){const d=(f.x-w.x)**2+(f.y-30-w.y)**2;if(d<bd){bd=d;best=f;}}
  if(!best){const q=squadAt(p,1-B.player);if(q&&q.general&&fs.includes(q.general))best=q.general;}return best;}
function duelPickDone(f){const g=B.pickDuel&&B.pickDuel.g;B.pickDuel=null;UI.duelPick&&UI.duelPick();if(g&&!g.dead)duelChallenge(f);}
function duelPickCancel(){B.pickDuel=null;UI.duelPick&&UI.duelPick();addText(B.cam.x,B.cam.y,'일기토를 그만두었다','#fff','#334',.8);}
// 고를 수 있는 적 장수: 붉게 고동치는 고리와 받아 줄 가능성
function drawDuelPick(ctx,V){const g=B.pickDuel.g;if(!g||g.dead){B.pickDuel=null;return;}const d=BV.dpr,pr=.5+.5*Math.sin(B.time*6+performance.now()/160);
  for(const f of duelFoes(g)){const sx=(f.x-V.x0)*V.s,sy=(f.y-V.y0)*V.s;ctx.save();ctx.strokeStyle='#ff5a3c';ctx.lineWidth=(3+pr*2)*d;ctx.globalAlpha=.6+.4*pr;ctx.beginPath();ctx.ellipse(sx,sy,(40+pr*8)*V.s,(18+pr*4)*V.s,0,0,Math.PI*2);ctx.stroke();
    const t=`⚔ 무력 ${genWar(f)} · 받을 듯 ${Math.round(duelAccept(g,f)*100)}%`;ctx.globalAlpha=1;ctx.font=`bold ${Math.round(11*d)}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(t).width+12*d;const ty=sy+30*V.s+10*d;
    ctx.fillStyle='rgba(122,29,18,.92)';roundRect(ctx,sx-w/2,ty-9*d,w,18*d,9*d);ctx.fill();ctx.fillStyle='#fff';ctx.fillText(t,sx,ty);ctx.restore();}}

// ---------- 전장 일기토: 두 장수가 진 한가운데서 맞붙고 둘러선 병사들이 지켜본다 ----------
// 흐름: approach(말을 몰고 나옴) → ready(수를 고름: 1 강공 · 2 견제 · 3 막기) → clash(달려들어 칼을 섞음) → … → end(쓰러짐·환호) → 전투 재개
function startFieldDuel(mine,foe,mineAsked){if(!B||B.duel)return;
  const me=mine.side===B.player?mine:foe,en=me===mine?foe:mine;
  let cx=(me.x+en.x)/2,cy=(me.y+en.y)/2;if(B.fort&&inFort(cx,cy)!==inFort(me.x,me.y))cx=me.x+(en.x-me.x)*.35;/* 성 안팎에 걸치면 청한 쪽 가까이 */
  cx=clampN(cx,260,BW-260);cy=clampN(cy,B.yMin+200,B.yMax-120);
  const L=me.x<=en.x?me:en;
  B.duel={a:me,b:en,mineAsked,cx,cy,R:250,phase:'approach',t:0,hp:[100,100],round:0,log:[],last:null,pick:null,auto:false,res:null,
    spot:new Map([[L,{x:cx-75,y:cy}],[L===me?en:me,{x:cx+75,y:cy}]]),off:new Map([[me,0],[en,0]]),home:new Map(B.units.filter(u=>!u.dead&&!u.fled).map(u=>[u,{x:u.x,y:u.y}]))};
  B.arrows=[];B.pickDuel=null;B.aim=null;
  for(const u of B.units){u.anim=null;u.target=null;u.hitT=0;if(u!==me&&u!==en)u.fallT=0;}
  if(B.ctrl)B.ctrlTo=null;
  addText(cx,cy-150,`⚔ 일기토 — ${me.officer.name} 대 ${en.officer.name}`,'#fff6d0','#7a1d12',1.8);
  if(typeof sfx==='function'){sfx('warcry',{vol:1.2});}sfxBattle('drum');UI.fieldDuelHud&&UI.fieldDuelHud();}
// 수 겨루기 (주막 일기토와 같은 규칙): 강공 ▶ 견제 ▶ 막기 ▶ 강공. 무력이 높을수록 크게 벤다
function fieldDuelResolve(D,mv){const M=DUEL_MOVES,keys=Object.keys(M);let em=keys[Math.floor(Math.random()*3)];if(D.last&&Math.random()<.35)em=keys.find(k=>M[k].beats===D.last);D.last=mv;
  const mw=genWar(D.a),ew=genWar(D.b),dmg=(w1,w2,big)=>Math.round((big?22:7)*(1+(w1-w2)/60)*rnd(.85,1.15));
  if(mv===em)return {mv,em,kind:'tie',da:dmg(ew,mw,false),db:dmg(mw,ew,false)};
  if(M[mv].beats===em)return {mv,em,kind:'win',da:0,db:dmg(mw,ew,true)};
  return {mv,em,kind:'lose',da:dmg(ew,mw,true),db:0};}
function fieldDuelMove(mv){const D=B&&B.duel;if(!D||D.phase!=='ready'||!DUEL_MOVES[mv])return;D.round++;D.res=fieldDuelResolve(D,mv);D.phase='clash';D.t=0;D.hit=false;UI.fieldDuelHud&&UI.fieldDuelHud();}
function fieldDuelAuto(){const D=B&&B.duel;if(!D||D.view)return;D.auto=!D.auto;if(D.auto&&D.phase==='ready')D.t=Math.max(D.t,.4);UI.fieldDuelHud&&UI.fieldDuelHud();}
function fieldDuelTick(dt){const D=B.duel;D.t+=dt;const A=D.a,E=D.b,sp=u=>D.spot.get(u),other=u=>u===A?E:A;
  if(A.dead||E.dead||A.fled||E.fled){B.duel=null;UI.fieldDuelHud&&UI.fieldDuelHud();return;}
  // 둘러선 병사들: 둘레 밖으로 비켜서서 가운데를 바라본다
  for(const u of B.units){if(u.dead||u.fled||u===A||u===E)continue;const dx=u.x-D.cx,dy=(u.y-D.cy)*1.7,d=Math.hypot(dx,dy)||1;let mv=false;
    if(!u.machine&&d<D.R){const k=Math.min(1,dt*2.2),tx=D.cx+dx/d*D.R,ty=D.cy+dy/1.7/d*D.R;u.x+=(tx-u.x)*k;u.y+=(ty-u.y)*k;mv=true;}
    u.moving=mv;if(mv)u.walk+=dt*5;if(!u.machine&&d<D.R*2.2)u.facing=u.x<D.cx?1:-1;}
  const walkTo=(u,x,y,spd)=>{const dx=x-u.x,dy=y-u.y,d=Math.hypot(dx,dy);if(d<2){u.moving=false;return true;}const s=Math.min(d,spd*dt);u.x+=dx/d*s;u.y+=dy/d*s;u.moving=true;u.walk+=s*.06*(u.mounted?.75:1);return false;};
  const face=u=>{u.facing=other(u).x>=u.x?1:-1;};
  if(D.phase==='approach'){/* 말을 몰고 나온다 */const a=walkTo(A,sp(A).x,sp(A).y,320),b=walkTo(E,sp(E).x,sp(E).y,320);
    const ok=a&&b;face(A);face(E);if(ok||D.t>3.5){A.x=sp(A).x;A.y=sp(A).y;E.x=sp(E).x;E.y=sp(E).y;A.moving=E.moving=false;D.phase='ready';D.t=0;UI.fieldDuelHud&&UI.fieldDuelHud();}return;}
  if(D.phase==='ready'){face(A);face(E);A.moving=E.moving=false;if(D.auto&&D.t>.7){const ks=Object.keys(DUEL_MOVES);fieldDuelMove(ks[Math.floor(Math.random()*3)]);}return;}
  if(D.phase==='clash'){const r=D.res,T=D.t;
    // 0~.3 서로 달려든다 · .3 칼을 휘두른다 · .5 맞는다 · .5~1 제자리로
    const lunge=T<.3?T/.3:T<.62?1:Math.max(0,1-(T-.62)/.38);
    for(const u of [A,E]){const s=sp(u),dir=other(u).x>=s.x?1:-1;let k=40*lunge;
      if(D.hit&&T<.9){const loser=r.kind==='win'?E:r.kind==='lose'?A:null;if(u===loser)k-=34*Math.sin(Math.min(1,(T-.5)/.4)*Math.PI);}
      u.x=s.x+dir*k;u.y=s.y;u.moving=T<.3||T>.62;if(u.moving)u.walk+=dt*8;face(u);}
    if(T>=.3&&!D.swing){D.swing=true;for(const u of [A,E])u.anim={row:1,t:0,dur:.45,hitAt:1,done:true,fn:null};sfxBattle('clash');}
    for(const u of [A,E])if(u.anim){u.anim.t+=dt;if(u.anim.t>=u.anim.dur)u.anim=null;}
    if(T>=.5&&!D.hit){D.hit=true;D.hp[0]-=r.da;D.hp[1]-=r.db;const M=DUEL_MOVES;
      const tx=`${M[r.mv].ic}${M[r.mv].n} 대 ${M[r.em].ic}${M[r.em].n}`;
      addText(D.cx,D.cy-120,tx,'#fff','#334',1.1);
      if(r.kind==='tie'){addText(A.x,A.y-80,'-'+r.da,'#ffd0c4','#7a1d12',1);addText(E.x,E.y-80,'-'+r.db,'#ffd0c4','#7a1d12',1);A.hitT=E.hitT=.2;B.shake=Math.max(B.shake||0,.15);}
      else{const L=r.kind==='win'?E:A,W=other(L),n=r.kind==='win'?r.db:r.da;addText(L.x,L.y-80,'베였다! -'+n,'#fff','#7a1d12',1.3);addText(W.x,W.y-100,'베었다!','#fff6d0','#2f5f17',1);L.hitT=.35;B.shake=Math.max(B.shake||0,.3);B.hitStop=.12;}
      for(let i=0;i<6;i++)B.fx.push({k:'dust',x:D.cx+rnd(-20,20),y:D.cy+rnd(-10,10),t:-Math.random()*.1,dur:.45,size:rnd(26,46)});
      if(typeof sfx==='function')sfx(r.kind==='tie'?'clash':'hit');
      D.log.push({...r,hp:[...D.hp]});UI.fieldDuelHud&&UI.fieldDuelHud();}
    if(T>=1){D.swing=false;for(const u of [A,E])u.hitT=0;
      if(D.hp[0]<=0||D.hp[1]<=0||D.round>=12){if(D.hp[0]>0&&D.hp[1]>0){if(D.hp[0]>=D.hp[1])D.hp[1]=0;else D.hp[0]=0;}D.phase='end';D.t=0;D.win=D.hp[1]<=0?A:E;
        const L=other(D.win);L.fallT=99;L.anim=null;addText(D.win.x,D.win.y-120,`${D.win.officer.name} 승리!`,'#fff6d0',D.win===A?'#2f5f17':'#7a1d12',2);
        if(typeof sfx==='function'){sfx(D.win===A?'win':'fall');setTimeout(()=>{if(typeof sfx==='function')sfx('shout',{vol:1.2});},300);}sfxBattle('drum');}
      else D.phase='ready';D.t=0;UI.fieldDuelHud&&UI.fieldDuelHud();}
    return;}
  if(D.phase==='end'){const W=D.win;W.facing=other(W).x>=W.x?1:-1;
    if(!W.anim&&D.t<1.6)W.anim={row:1,t:0,dur:.5,hitAt:1,done:true,fn:null};if(W.anim){W.anim.t+=dt;if(W.anim.t>=W.anim.dur)W.anim=null;}/* 이긴 장수가 칼을 치켜든다 */
    /* 이긴 쪽 병사들이 환호한다 */if(Math.random()<dt*6){const fans=B.units.filter(u=>u.side===W.side&&!u.dead&&!u.isGen&&!u.machine&&Math.hypot(u.x-D.cx,u.y-D.cy)<D.R*1.8);const u=fans[Math.floor(Math.random()*fans.length)];if(u&&!u.anim)u.anim={row:1,t:0,dur:.5,hitAt:1,done:true,fn:null};}
    for(const u of B.units)if(u.anim&&u!==W&&!u.isGen){u.anim.t+=dt;if(u.anim.t>=u.anim.dur)u.anim=null;}
    if(D.t>2.4)finishFieldDuel();}}
function finishFieldDuel(){const D=B.duel;if(!D)return;const W=D.win,L=W===D.a?D.b:D.a;L.fallT=0;for(const u of B.units)if(!u.isGen)u.anim=null;
  B.duel=null;if(B.spec.duelMode){B.duelOut={won:W.side===B.player,hp:Math.max(0,Math.round(D.hp[0])),foeHp:Math.max(0,Math.round(D.hp[1])),rounds:D.round};UI.fieldDuelHud&&UI.fieldDuelHud();finishBattle(W.side,'duel');return;}
  duelResult(W,L,W===D.a?!D.mineAsked:D.mineAsked);const cap=B.lastDuelCap;
  if(cap)toast(W===D.a?`🪢 ${cap.officer.name}을(를) 사로잡았다! 싸움이 끝나면 포로로 데려갑니다`:`🪢 ${cap.officer.name}이(가) 사로잡혔다…`,4500);
  UI.fieldDuelHud&&UI.fieldDuelHud();UI.battleSel&&UI.battleSel();UI.battleSkills&&UI.battleSkills();UI.battleHudTick&&UI.battleHudTick(true);}
// 그리기: 바닥에 둘레, 두 장수 머리 위 큰 체력
function drawFieldDuel(ctx,V){const D=B.duel,d=BV.dpr,P=(x,y)=>({x:(x-V.x0)*V.s,y:(y-V.y0)*V.s}),c=P(D.cx,D.cy);
  ctx.save();ctx.globalAlpha=.35;ctx.strokeStyle='#ffe2a0';ctx.lineWidth=3*d;ctx.setLineDash([10*d,8*d]);ctx.beginPath();ctx.ellipse(c.x,c.y,D.R*.82*V.s,D.R*.82/1.7*V.s,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.restore();
  const _fl=B.spec.flip;[[D.a,D.hp[0],_fl?'#e0634e':'#7fd16a'],[D.b,D.hp[1],_fl?'#7fd16a':'#e0634e']].forEach(([u,hp,col])=>{const p=P(u.x,u.y),y=p.y-u.size*2.35*V.s-14*d,w=110*d;
    ctx.fillStyle='rgba(0,0,0,.7)';roundRect(ctx,p.x-w/2-2*d,y-2*d,w+4*d,12*d,4*d);ctx.fill();ctx.fillStyle=col;ctx.fillRect(p.x-w/2,y,w*Math.max(0,hp)/100,8*d);
    ctx.font=`bold ${Math.round(10*d)}px "Malgun Gothic",sans-serif`;ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(Math.max(0,Math.round(hp)),p.x,y+4*d);if(B.spec.duelMode&&u.officer.id===G.me){ctx.font=`bold ${Math.round(14*d)}px "Malgun Gothic",sans-serif`;ctx.lineWidth=3*d;ctx.strokeStyle='#000b';ctx.strokeText('나 ▼',p.x,y-11*d);ctx.fillStyle='#ffe27a';ctx.fillText('나 ▼',p.x,y-11*d);}});
  if(D.phase!=='approach'&&!D.rt){ctx.font=`bold ${Math.round(16*d)}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.lineWidth=4*d;ctx.strokeStyle='#000a';const t=D.phase==='end'?'':`${D.round+(D.phase==='ready'?1:0)}합`;ctx.strokeText(t,c.x,c.y-215*V.s);ctx.fillStyle='#ffe9a8';ctx.fillText(t,c.x,c.y-215*V.s);}}

// 조종 중인 장수의 공격 명령 (병사와 같은 방식): 적을 누르면 장수와 장수 분대가 그 적을 쫓아가 싸우고, 빈 곳이면 가는 길에 만나는 적과 싸우며 그리로 간다
function ctrlAttackAt(w,p){const g=B.ctrl;if(!g||g.dead)return;const q=g.sq;const eu=unitAt(w,1-B.player),enq=eu?eu.sq:p?squadAt(p,1-B.player):null;
  B.ctrlTo=null;g.target=null;q.stay=false;q.manualT=B.time;
  if(enq){B.ctrlAtk={sq:enq};if(aliveUnits(q).some(u=>!u.isGen))issue(q,'attack',0,0,enq);const tc=squadCenter(enq);orderPing(tc.x,tc.y,'attack');
    if(typeof sfx==='function')sfx('shout',{gap:1.2,vol:.8});addText(g.x,g.y-84,'저놈들을 쳐라!','#fff6d0','#8f1f1b',1);return;}
  B.ctrlAtk={x:clampN(w.x,10,BW-10),y:clampN(w.y,B.yMin,B.yMax)};if(!q.follow){issue(q,'move',B.ctrlAtk.x,B.ctrlAtk.y);q.amove={...B.ctrlAtk};}else if(q.order==='attack')issue(q,'hold');
  orderPing(B.ctrlAtk.x,B.ctrlAtk.y,'attack');addText(g.x,g.y-84,'저곳으로 진격하라!','#fff6d0','#8f1f1b',1);}

// ---------- 단독 일기토 (주막의 떠돌이 무사·무예로 겨루는 재야 인물): 고을 들판에서 두 사람이 맞붙고 구경꾼이 둘러선다 ----------
// foe = {name, stats, sprite, role}. 돌아오면 {won, hp, foeHp, rounds} (그만두면 null)
async function soloDuel(r,me,foe,flip){
  const fo={id:-(1000+Math.floor(Math.random()*1e6)),nation:'재야',name:foe.name,role:foe.role||'장군',stats:{lead:50,war:60,int:40,pol:40,cha:50,...foe.stats},sprite:foe.sprite,status:'active',skills:[],items:[],loyalty:0};
  {const same=x=>x.name===foe.name&&x.sprite===foe.sprite&&x.status!=='dead',q=G.officers.find(same),z=!q&&(G.ronin||[]).find(same);if(q)fo.asId=q.id;else if(z)fo.as={...z,status:'ronin'};}/* 얼굴은 진짜 그 사람의 것으로 (어느 화면에서나 같게) */
  const spec={region:r,npc:true,duelMode:true,weather:'clear',
    att:{nation:G.player,troops:{hunters:40,hunterb:20},drill:{},elite:{},officers:[me],train:50,gear:{},food:null,morale:70,moraleWhy:[]},
    def:{nation:'재야',troops:{hunters:30,hunterb:20},drill:{},elite:{},officers:[fo],train:50,gear:{},food:null,morale:70,moraleWhy:[]},
    siege:false,wall:0,defense:0,terrainDef:1,from:r.id,sea:false};
  if(flip)spec.flip=true;const back=fightBack();spec.backLabel=back.label;const res=await runBattle(spec,0);
  await fightReturn(back);
  return res&&res.duel?res.duel:{won:res&&res.winner==='att',hp:0,foeHp:0,rounds:0};}
// 맡겨서 치르는 일기토 (같은 규칙을 계산으로)
function soloDuelAuto(wa,wb){const M=DUEL_MOVES,ks=Object.keys(M);let ha=100,hb=100,last=null;const dmg=(w1,w2,big)=>Math.round((big?22:7)*(1+(w1-w2)/60)*rnd(.85,1.15));
  for(let i=0;i<12&&ha>0&&hb>0;i++){const mv=ks[Math.floor(Math.random()*3)];let em=ks[Math.floor(Math.random()*3)];if(last&&Math.random()<.35)em=ks.find(k=>M[k].beats===last);last=mv;
    if(mv===em){ha-=dmg(wb,wa,false);hb-=dmg(wa,wb,false);}else if(M[mv].beats===em)hb-=dmg(wa,wb,true);else ha-=dmg(wb,wa,true);}
  if(ha>0&&hb>0){if(ha>=hb)hb=0;else ha=0;}return {won:hb<=0,hp:Math.max(0,ha),foeHp:Math.max(0,hb)};}
// 관전 ↔ 직접 지휘 (직접 싸우던 전투를 컴퓨터에게 맡기고 지켜보다가 다시 잡을 수 있다)
function toWatch(){if(!B||B.watch||B.phase!=='fight')return;if(B.ctrl)releaseControl();B.watchDirect={auto:B.autoPlayer};B.watch=true;B.mine=true;B.autoPlayer=true;B.sel=new Set();B.aim=null;B.pickAtk=B.pickAdv=false;B.pickDuel=null;UI.duelPick&&UI.duelPick();
  addText(B.cam.x,B.cam.y-60,'👁 관전 — 우리 군은 컴퓨터가 지휘합니다','#fff','#334',1.4);UI.battleHud(true);}
function toDirect(){if(!B||!B.watchDirect)return;const w=B.watchDirect;B.follow=null;B.director=false;B.watch=false;B.mine=false;B.autoPlayer=w.auto;B.watchDirect=null;
  addText(B.cam.x,B.cam.y-60,'🎮 직접 지휘로 돌아왔습니다','#fff','#334',1.4);UI.battleHud(true);}

// ---------- 승리·패배 연출: 큰 글자, 함성·북 또는 퇴각 나팔, 이긴 쪽은 무기를 치켜들고 환호, 진 쪽은 등을 보이고 달아난다 ----------
function startEndFx(winner,why){const neutral=B.watch&&!B.mine,won=winner===B.player;
  const W=B.sides[winner],L=B.sides[1-winner];
  const sub=why==='timeout'?(won?'적이 끝내 성을 넘지 못하고 물러간다':'시간이 다 되어 물러난다'):why==='hunt-time'?'사냥이 끝났다':(won?`${L.nation} 군이 무너져 달아난다`:`우리 군이 무너졌다 — ${W.nation} 군의 승리`);
  B.endFx={t:0,winner,won,neutral,title:neutral?`${W.nation} 승리`:won?'승리!':'패배…',sub:neutral?`${L.nation} 군이 무너졌다`:sub,col:neutral?W.color:won?'#ffd54a':'#c9c2b8'};
  for(const u of B.units)if(!u.dead&&!u.fled){u.target=null;if(u.side!==winner&&!u.machine){u.endRun=true;}}
  for(const q of B.squads){q.tx=null;q.order='hold';}
  B.arrows=[];B.slow=0;B.shake=Math.max(B.shake||0,.25);{const bt=document.getElementById('battle');if(bt)bt.classList.add('dueling');}/* 명령판 숨김 */
  if(typeof sfx!=='function')return;
  if(neutral){sfx('horn');setTimeout(()=>sfx('shout',{vol:1}),400);return;}
  const tune=!B.spec.hunt&&!B.spec.duelMode&&typeof bgmOnce==='function'&&bgmOnce(won?'승리':'패배',G&&G.player);// 승리·패배 곡 (bgm.js)
  if(won){if(!tune)sfx('win');setTimeout(()=>sfx('warcry',{vol:1.3}),250);setTimeout(()=>sfxBattle('drum'),700);setTimeout(()=>sfx('shout',{vol:1.2}),1300);setTimeout(()=>sfxBattle('drum'),1700);}
  else{sfx('horn',{vol:1.1});if(!tune)setTimeout(()=>sfx('lose'),600);setTimeout(()=>sfx('shout',{vol:.6}),300);}}
function endFxTick(dt){const E=B.endFx;E.t+=dt;const wc={x:0,y:0,n:0};for(const u of B.units)if(u.side===E.winner&&!u.dead&&!u.fled){wc.x+=u.x;wc.y+=u.y;wc.n++;}if(wc.n){wc.x/=wc.n;wc.y/=wc.n;}
  for(const u of B.units){if(u.dead||u.fled||u.machine)continue;
    if(u.side===E.winner){/* 환호: 제자리에서 무기를 치켜들고 들썩인다 */if(!u.anim&&Math.random()<dt*1.6)u.anim={row:1,t:0,dur:.5,hitAt:9,done:true,fn:null};
      u.hop=(u.hop||0)+dt*(6+((u.id*7)%5));u.cheerY=Math.max(0,Math.sin(u.hop))*6;u.moving=false;}
    else if(u.endRun){/* 패주: 이긴 군대 반대쪽으로 달아난다 */let dx=u.x-wc.x,dy=u.y-wc.y;const l=Math.hypot(dx,dy)||1;const sp=(u.mounted?150:95)*dt;u.x=clampN(u.x+dx/l*sp,10,BW-10);u.y=clampN(u.y+dy/l*sp*.6,B.yMin,B.yMax);u.facing=dx>=0?1:-1;u.moving=true;u.walk+=sp*.07;}
    if(u.anim){u.anim.t+=dt;if(u.anim.t>=u.anim.dur)u.anim=null;}}}
// 화면 위에 큰 글자와 빛·어둠
function drawEndFx(){const E=B.endFx,ctx=BV.ctx,d=BV.dpr,w=BV.w,h=BV.h,t=E.t;ctx.save();ctx.setTransform(1,0,0,1,0,0);
  const a=Math.min(1,t/.5);
  if(E.won||E.neutral){const g=ctx.createRadialGradient(w/2,h*.38,10,w/2,h*.38,w*.6);g.addColorStop(0,`rgba(255,220,120,${.22*a})`);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
  else{ctx.fillStyle=`rgba(20,16,14,${.45*a})`;ctx.fillRect(0,0,w,h);const g=ctx.createRadialGradient(w/2,h/2,h*.2,w/2,h/2,w*.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(60,0,0,${.5*a})`);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
  const sc=t<.35?.6+t/.35*.55:t<.55?1.15-(t-.35)/.2*.15:1;const fs=Math.round(86*d*sc);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.globalAlpha=a;ctx.font=`900 ${fs}px "Malgun Gothic",serif`;
  ctx.lineWidth=10*d;ctx.strokeStyle=E.won?'#5a2a08':'#000';ctx.strokeText(E.title,w/2,h*.36);
  const gr=ctx.createLinearGradient(0,h*.36-fs/2,0,h*.36+fs/2);if(E.won){gr.addColorStop(0,'#fff6c8');gr.addColorStop(.5,'#ffd54a');gr.addColorStop(1,'#d08a1c');}else{gr.addColorStop(0,E.neutral?'#fff':'#e8e2da');gr.addColorStop(1,E.col);}
  ctx.fillStyle=gr;ctx.fillText(E.title,w/2,h*.36);
  if(t>.5){ctx.globalAlpha=Math.min(1,(t-.5)/.4);ctx.font=`bold ${Math.round(20*d)}px "Malgun Gothic",sans-serif`;ctx.lineWidth=5*d;ctx.strokeStyle='#000c';ctx.strokeText(E.sub,w/2,h*.36+fs*.62);ctx.fillStyle='#fff3d6';ctx.fillText(E.sub,w/2,h*.36+fs*.62);}
  ctx.restore();}
{const _br=battleRender;battleRender=function(){_br.apply(this,arguments);if(B&&B.endFx)drawEndFx();};}

// ============================================================
//  실시간 일기토: 움직이기(A/D·←→) · 베기 J · 강타 K(누르고 있다 떼기) · 막기 L(누르고 있기, 맞기 직전이면 받아치기) · 피하기 Space · T 맡기기
//  모든 공격은 예비 동작 → 타격 → 회복. 기력이 바닥나면 지쳐서 공격·피하기를 못 한다
// ============================================================
const RTD={lightWind:.24,lightAct:.08,lightRec:.24,comboWind:.15,heavyMin:.42,heavyMax:1.05,heavyAct:.12,heavyRec:.48,dodge:.3,dodgeInv:.22,parryWin:.2,
  costLight:12,costHeavy:22,costDodge:24,blockLight:10,blockHeavy:26,regen:30,regenBlock:9,limit:60,minGap:56};
function rtFighter(u,side){const war=genWar(u),int=u.officer?(typeof ST==='function'?ST(u.officer,'int'):(u.officer.stats||{}).int||50):50;
  return {u,side,hp:100,sta:100,st:'idle',t:0,kind:null,combo:0,hit:false,exh:false,blockT:0,stagD:0,charge:0,war,int,
    reach:105+(u.mounted?15:0)+(u.sq&&u.sq.ut&&u.sq.ut.cls==='pole'?15:0),spd:clampN(1.12-war/400,.85,1.05),inp:{dir:0,block:false,heavy:false,light:false,dodge:false},
    ai:{cd:rnd(.3,.6),blockUntil:0,heavyUntil:0,moveUntil:0,moveDir:0}};}
function rtDuelInit(D){D.rt=true;D.phase='fight';D.t=0;D.ft=0;D.fa=rtFighter(D.a,0);D.fb=rtFighter(D.b,1);D.keys=new Set();D.msg='';
  for(const F of [D.fa,D.fb]){F.u.anim=null;F.u.moving=false;F.u.y=D.cy;}
  addText(D.cx,D.cy-150,'싸움이 시작됐다!','#fff6d0','#7a1d12',1.4);if(typeof sfx==='function')sfx('warcry',{vol:1});UI.fieldDuelHud&&UI.fieldDuelHud();}
const rtFoe=(D,F)=>F===D.fa?D.fb:D.fa;
/* 상태 바꾸기 */
function rtSet(F,st){F.st=st;F.t=0;F.hit=false;}
function rtCanAct(F){return ['idle','walk','block'].includes(F.st);}
/* 사람의 입력 → F.inp (나의 장수, 맡기지 않았을 때) */
function rtDuelKey(k,down,e){const D=B.duel;if(!D||!D.rt)return false;
  if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK','KeyL','KeyA','KeyD','KeyT','KeyU'].includes(k))e.preventDefault();
  if(down&&k==='KeyT'&&!e.repeat){rtDuelAuto();return true;}
  if(D.phase!=='fight'||D.auto||B.watch)return true;const F=D.fa,I=F.inp;
  if(down)D.keys.add(k);else D.keys.delete(k);
  const L=D.keys.has('KeyA')||D.keys.has('ArrowLeft'),Rr=D.keys.has('KeyD')||D.keys.has('ArrowRight');I.dir=(Rr?1:0)-(L?1:0);
  I.block=D.keys.has('KeyL');I.heavy=D.keys.has('KeyK');
  if(down&&!e.repeat){if(k==='KeyJ')I.lightAt=D.ft;if(k==='Space')I.dodgeAt=D.ft;}
  return true;}
/* 화면 단추(마우스·터치)로도 */
function rtDuelBtn(act,down){const D=B&&B.duel;if(!D||!D.rt||D.phase!=='fight'||D.auto||B.watch)return;const I=D.fa.inp;
  if(act==='light'&&down)I.lightAt=D.ft;else if(act==='dodge'&&down)I.dodgeAt=D.ft;else if(act==='heavy')I.heavy=down;else if(act==='block')I.block=down;else if(act==='left')I.dir=down?-1:0;else if(act==='right')I.dir=down?1:0;}
function rtDuelAuto(){const D=B&&B.duel;if(!D||D.view)return;D.auto=!D.auto;if(D.rt){const I=D.fa.inp;I.dir=0;I.block=I.heavy=I.light=I.dodge=false;D.keys&&D.keys.clear();}
  toast(D.auto?'👁 싸움을 맡기고 지켜봅니다 (T: 다시 직접)':'🎮 직접 싸웁니다',1800);UI.fieldDuelHud&&UI.fieldDuelHud();}
/* 적 장수(또는 맡긴 내 장수)의 판단: 무력·지력이 높을수록 빨리 읽고 잘 막고 받아친다 */
function rtAI(D,F,dt){const O=rtFoe(D,F),I=F.inp,A=F.ai,now=D.ft,dist=Math.abs(F.u.x-O.u.x),toward=Math.sign(O.u.x-F.u.x)||1;
  const skill=clampN((F.war*.55+F.int*.45)/100,.3,.98),react=clampN(.36-(F.war+F.int)/700,.11,.32);
  I.light=false;I.dodge=false;
  if(I.block&&now>A.blockUntil)I.block=false;
  if(I.heavy&&now>A.heavyUntil)I.heavy=false;
  if(now>A.moveUntil)I.dir=0;
  /* 위협: 상대가 예비 동작 중 → 반응 시간 뒤에 막기·받아치기·피하기·끊어 치기 */
  const threat=(O.st==='wind'||O.st==='charge')&&dist<=O.reach+25;
  if(threat){if(!A.seen||A.seenSt!==O.st+O.combo){A.seen=now;A.seenSt=O.st+O.combo;A.plan=null;}
    if(now-A.seen>=react&&!A.plan){const r=Math.random();
      if(O.st==='charge'){/* 강타: 막으면 깨진다 → 피하거나 물러서거나, 빈틈에 먼저 벤다 */
        if(r<skill*.45&&rtCanAct(F)&&!F.exh&&dist<=F.reach)A.plan='strike';else if(r<.25+skill*.45&&F.sta>=RTD.costDodge&&!F.exh)A.plan='dodge';else if(r<.4+skill*.4)A.plan='back';else A.plan='block';}
      else{/* 베기: 받아치기를 노려 맞기 직전에 막는다 (실력이 좋을수록 잘 맞춘다) */
        if(r<.25+skill*.55)A.plan='parry';else if(r<.5+skill*.3)A.plan='block';else if(r<.6+skill*.2&&F.sta>=RTD.costDodge)A.plan='dodge';else A.plan='none';}}
    if(A.plan==='strike'){I.light=true;A.plan='done';}
    else if(A.plan==='dodge'){I.dodge=true;A.plan='done';}
    else if(A.plan==='back'){I.dir=-toward;A.moveUntil=now+.45;}
    else if(A.plan==='block'){I.block=true;A.blockUntil=now+rnd(.45,.8);}
    else if(A.plan==='parry'){const left=(O.st==='wind'?(O.combo>0?RTD.comboWind:RTD.lightWind)*O.spd:.2)-O.t;const aim=rnd(.04,.12+(1-skill)*.25);if(left<=aim){I.block=true;A.blockUntil=now+rnd(.35,.6);A.plan='done';}}
    return;}
  A.seen=null;A.plan=null;
  if(F.st==='charge'){/* 강타를 모으는 중: 정한 만큼 모은 뒤 뗀다 */return;}
  A.cd-=dt;if(A.cd>0)return;A.cd=react*rnd(.7,1.3);
  const open=O.st==='recover'||O.st==='stagger'||O.exh||(O.st==='active'&&O.hit),inR=dist<=F.reach-6;
  if(F.exh||F.sta<22){/* 지치면 물러서서 막는다 */if(dist<F.reach+40){I.dir=-toward;A.moveUntil=now+.4;}if(Math.random()<.5){I.block=true;A.blockUntil=now+rnd(.4,.7);}return;}
  if(open&&inR){if(O.st==='stagger'&&O.stagD-O.t>.5&&F.sta>=RTD.costHeavy&&Math.random()<.5){I.heavy=true;A.heavyUntil=now+RTD.heavyMin*F.spd+rnd(.02,.2);}else I.light=true;return;}
  if(open&&!inR){I.dir=toward;A.moveUntil=now+.3;return;}
  if(dist>F.reach-4){I.dir=toward;A.moveUntil=now+rnd(.2,.45);return;}
  if(dist<RTD.minGap+20&&Math.random()<.4){I.dir=-toward;A.moveUntil=now+.25;return;}
  const r=Math.random(),aggr=.3+skill*.25;
  if(r<aggr)I.light=true;
  else if(r<aggr+.12&&F.sta>=RTD.costHeavy+10){I.heavy=true;A.heavyUntil=now+rnd(RTD.heavyMin*F.spd+.02,.95);}
  else if(r<aggr+.3){I.dir=Math.random()<.5?toward:-toward;A.moveUntil=now+rnd(.15,.35);}
  else if(r<aggr+.42){I.block=true;A.blockUntil=now+rnd(.3,.6);}}
/* 맞히기 */
function rtResolve(D,F){const O=rtFoe(D,F),dist=Math.abs(F.u.x-O.u.x),heavy=F.kind==='heavy';
  if(dist>F.reach){addText(F.u.x+Math.sign(O.u.x-F.u.x)*60,F.u.y-90,'헛침','#ddd','#333',.8);return;}
  if(O.st==='dodge'&&O.t<RTD.dodgeInv*(O.dodgeInv||1)){addText(O.u.x,O.u.y-100,'피했다!','#bfe6ff','#1d3a5a',1);return;}
  const base=heavy?14+F.charge*12:6+Math.min(2,F.combo)*1;let dmg=base*(.7+F.war/170)*(1.15-O.war/400)*rnd(.9,1.1);
  const face=Math.sign(F.u.x-O.u.x)===Math.sign(O.u.facing||1);
  if(O.st==='block'&&face){
    if(O.blockT<=RTD.parryWin){/* 받아치기 */rtSet(F,'stagger');F.stagD=heavy?.75:.55;O.sta=Math.min(100,O.sta+8);
      addText((F.u.x+O.u.x)/2,F.u.y-110,'받아치기!','#fff6d0','#2f5f17',1.4);rtSpark(D,(F.u.x+O.u.x)/2,F.u.y-60,true);sfxBattle('clash');B.hitStop=.14;B.shake=Math.max(B.shake||0,.25);rtLog(D,O,'parry');return;}
    if(!heavy&&!O.exh){O.sta-=RTD.blockLight;dmg*=.15;rtSpark(D,(F.u.x+O.u.x)/2,F.u.y-60,false);sfxBattle('clash');
      if(O.sta<=0){O.exh=true;rtSet(O,'stagger');O.stagD=.5;addText(O.u.x,O.u.y-100,'막기가 무너졌다!','#fff','#7a1d12',1.1);}}
    else{O.sta-=RTD.blockHeavy;dmg*=.5;rtSet(O,'stagger');O.stagD=.45;addText(O.u.x,O.u.y-100,'막기가 깨졌다!','#fff','#7a1d12',1.2);sfxBattle('crash');B.shake=Math.max(B.shake||0,.3);}
    O.hp-=dmg;rtHitFx(D,O,dmg,true);return;}
  O.hp-=dmg;/* 맞으면 하던 동작이 끊긴다 */rtSet(O,'stagger');O.stagD=heavy?.5:.26;O.kb=(heavy?70:26)*Math.sign(O.u.x-F.u.x);
  rtHitFx(D,O,dmg,false,heavy);rtLog(D,F,heavy?'heavy':'light');}
function rtHitFx(D,O,dmg,blocked,heavy){const n=Math.max(1,Math.round(dmg));addText(O.u.x,O.u.y-85,(blocked?'-':heavy?'강타! -':'-')+n,blocked?'#ffe9a8':'#fff',blocked?'#5a4a20':'#7a1d12',blocked?.9:heavy?1.4:1.1);
  if(!blocked){O.u.hitT=.2;B.hitStop=Math.max(B.hitStop||0,heavy?.13:.06);B.shake=Math.max(B.shake||0,heavy?.32:.12);if(typeof sfx==='function')sfx('hit');}}
function rtSpark(D,x,y,big){for(let i=0;i<(big?10:5);i++)B.fx.push({k:'dust',x:x+rnd(-14,14),y:y+rnd(-14,14),t:-Math.random()*.05,dur:.3,size:rnd(14,big?34:22)});(D.sparks=D.sparks||[]).push({x,y,t:0,big});}
function rtLog(D,F,k){(D.stat=D.stat||{})[F.side+k]=((D.stat||{})[F.side+k]||0)+1;}
/* 한 사람의 한 틀 */
function rtStep(D,F,dt){const O=rtFoe(D,F),I=F.inp,u=F.u,toward=Math.sign(O.u.x-u.x)||1;F.t+=dt;
  u.facing=toward;
  /* 기력 */const regen=F.st==='block'?RTD.regenBlock:['idle','walk'].includes(F.st)?RTD.regen*(.85+F.war/400):0;F.sta=Math.min(100,F.sta+regen*dt);if(F.exh&&F.sta>=35)F.exh=false;if(F.sta<=0){F.sta=0;F.exh=true;}
  if(F.kb){const m=F.kb*Math.min(1,dt*10);u.x+=m;F.kb-=m;if(Math.abs(F.kb)<1)F.kb=0;}
  const can=rtCanAct(F)&&!F.exh;/* 누른 키는 0.18초 동안 기억 (동작이 끝나자마자 이어지게) */if(I.lightAt!=null&&D.ft-I.lightAt<.18)I.light=true;if(I.dodgeAt!=null&&D.ft-I.dodgeAt<.18)I.dodge=true;const used=()=>{I.lightAt=null;};
  /* 할 일 고르기 */
  if(rtCanAct(F)){
    if(I.dodge&&can&&F.sta>=RTD.costDodge){F.sta-=RTD.costDodge;rtSet(F,'dodge');F.dodgeDir=-toward;I.dodge=false;I.dodgeAt=null;}
    else if(I.light&&can&&F.sta>=RTD.costLight){F.sta-=RTD.costLight;F.kind='light';F.combo=0;rtSet(F,'wind');I.light=false;used();}
    else if(I.heavy&&can&&F.sta>=RTD.costHeavy){F.sta-=RTD.costHeavy;F.kind='heavy';F.combo=0;rtSet(F,'charge');}
    else if(I.block){if(F.st!=='block'){rtSet(F,'block');F.blockT=0;}}
    else if(I.dir){if(F.st!=='walk')rtSet(F,'walk');}
    else if(F.st!=='idle')rtSet(F,'idle');}
  /* 상태마다 */
  const sp=F.spd;u.anim=null;u.moving=false;
  switch(F.st){
    case 'walk':case 'block':{const v=(F.st==='block'?55:150)*(1.05-sp*.1)*I.dir;if(v){u.x+=v*dt;u.moving=true;u.walk+=Math.abs(v)*dt*.045;}if(F.st==='block')F.blockT+=dt;break;}
    case 'wind':{const w=(F.combo>0?RTD.comboWind:RTD.lightWind)*sp;u.anim={row:1,t:.05,dur:1};if(F.t>=w){rtSet(F,'active');}break;}
    case 'charge':{u.anim={row:1,t:.3,dur:1};F.charge=clampN((F.t-RTD.heavyMin*sp)/(RTD.heavyMax-RTD.heavyMin),0,1);if((!I.heavy&&F.t>=RTD.heavyMin*sp)||F.t>=RTD.heavyMax){rtSet(F,'active');}break;}
    case 'active':{u.anim={row:1,t:.6,dur:1};u.x+=toward*(F.kind==='heavy'?160:90)*dt;if(!F.hit){F.hit=true;rtResolve(D,F);if(F.st!=='active')break;}if(F.t>=(F.kind==='heavy'?RTD.heavyAct:RTD.lightAct))rtSet(F,'recover');break;}
    case 'recover':{u.anim={row:1,t:.85,dur:1};const rec=(F.kind==='heavy'?RTD.heavyRec:RTD.lightRec)*sp;
      if(F.kind==='light'&&I.light&&F.combo<2&&!F.exh&&F.sta>=RTD.costLight&&F.t>.06){F.sta-=RTD.costLight;F.combo++;I.light=false;used();F.st='wind';F.t=0;F.hit=false;break;}/* 이어 베기 (3번까지) */
      if(F.t>=rec){F.combo=0;rtSet(F,'idle');}break;}
    case 'dodge':{const k=1-F.t/RTD.dodge;u.x+=F.dodgeDir*360*k*dt;u.moving=true;u.walk+=dt*8;if(F.t>=RTD.dodge)rtSet(F,'idle');break;}
    case 'stagger':{u.anim={row:4,t:Math.min(.99,F.t/F.stagD),dur:1};if(F.t>=F.stagD){F.combo=0;rtSet(F,'idle');}break;}}
  I.light=false;I.dodge=false;/* 기억해 둔 시간(lightAt·dodgeAt)이 지나면 사라진다 */
  /* 둘레 안, 서로 겹치지 않게 */
  u.x=clampN(u.x,D.cx-D.R*.78,D.cx+D.R*.78);u.y=D.cy;
  const gap=Math.abs(u.x-O.u.x);if(gap<RTD.minGap){u.x=O.u.x-toward*RTD.minGap;}}
function rtDuelTick(dt){const D=B.duel;if(D.phase==='ready')rtDuelInit(D);const A=D.fa,E=D.fb;D.ft+=dt;D.t+=dt;
  const meAI=D.auto||B.watch;if(meAI)rtAI(D,A,dt);rtAI(D,E,dt);
  rtStep(D,A,dt);rtStep(D,E,dt);D.hp[0]=Math.max(0,A.hp);D.hp[1]=Math.max(0,E.hp);
  for(const s of D.sparks||[])s.t+=dt;if(D.sparks)D.sparks=D.sparks.filter(s=>s.t<.35);
  for(const u of B.units)if(u.anim&&u!==A.u&&u!==E.u&&!u.isGen){u.anim.t+=dt;if(u.anim.t>=u.anim.dur)u.anim=null;}
  UI.rtDuelHudTick&&UI.rtDuelHudTick();
  const over=A.hp<=0||E.hp<=0||D.ft>=RTD.limit;
  if(over){if(A.hp>0&&E.hp>0){if(A.hp>=E.hp)D.hp[1]=0;else D.hp[0]=0;}rtDuelEnd(D);}}
function rtDuelEnd(D){D.phase='end';D.t=0;D.round=Math.round(D.ft);D.win=D.hp[1]<=0?D.a:D.b;
    for(const F of [D.fa,D.fb]){F.u.anim=null;F.u.moving=false;}
    const L=D.win===D.a?D.b:D.a;L.fallT=99;L.anim=null;addText(D.win.x,D.win.y-120,`${D.win.officer.name} 승리!`,'#fff6d0',D.win===D.a?'#2f5f17':'#7a1d12',2);
    if(typeof sfx==='function'){sfx(D.win===D.a?'win':'fall');setTimeout(()=>{if(typeof sfx==='function')sfx('shout',{vol:1.2});},300);}sfxBattle('drum');UI.fieldDuelHud&&UI.fieldDuelHud();}
{const _ft=fieldDuelTick;fieldDuelTick=function(dt){const D=B.duel;if(D&&(D.phase==='ready'||D.phase==='fight')&&!(D.a.dead||D.b.dead||D.a.fled||D.b.fled))return rtDuelTick(dt);return _ft(dt);};}
/* 그리기: 기력 막대, 예비 동작 빛, 휘두름, 막기, 휘청임, 남은 시간 */
{const _dd=drawFieldDuel;drawFieldDuel=function(ctx,V){_dd(ctx,V);const D=B.duel;if(!D||!D.rt||!D.fa)return;const d=BV.dpr,P=(x,y)=>({x:(x-V.x0)*V.s,y:(y-V.y0)*V.s});
  for(const F of [D.fa,D.fb]){const u=F.u,p=P(u.x,u.y),top=p.y-u.size*2.35*V.s-14*d,w=110*d,fx=u.facing||1,hy=P(u.x,u.y-u.size*.62).y;
    /* 기력 */ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillRect(p.x-w/2-2*d,top+11*d,w+4*d,6*d);ctx.fillStyle=F.exh?'#8a6a6a':'#f2c94c';ctx.fillRect(p.x-w/2,top+12*d,w*F.sta/100,4*d);
    if(F.exh){ctx.font=`bold ${Math.round(11*d)}px "Malgun Gothic",sans-serif`;ctx.fillStyle='#ffb3a0';ctx.textAlign='center';ctx.fillText('지침',p.x,top+26*d);}
    const ex=p.x+fx*40*V.s;
    if(F.st==='wind'){ctx.save();ctx.globalAlpha=.55+.45*Math.sin(D.ft*40);ctx.fillStyle='#fffbe6';ctx.beginPath();ctx.arc(ex,hy,9*d,0,Math.PI*2);ctx.fill();ctx.restore();}
    if(F.st==='charge'){const r=(10+F.charge*22)*d;ctx.save();ctx.globalAlpha=.6;ctx.strokeStyle='#ff5a3a';ctx.lineWidth=4*d;ctx.beginPath();ctx.arc(ex,hy,r,0,Math.PI*2);ctx.stroke();ctx.restore();
      ctx.font=`bold ${Math.round(26*d)}px sans-serif`;ctx.textAlign='center';ctx.lineWidth=5*d;ctx.strokeStyle='#000';ctx.strokeText('!',p.x,top-14*d);ctx.fillStyle='#ff5a3a';ctx.fillText('!',p.x,top-14*d);}
    if(F.st==='active'){ctx.save();ctx.strokeStyle=F.kind==='heavy'?'rgba(255,120,80,.95)':'rgba(255,255,240,.9)';ctx.lineWidth=(F.kind==='heavy'?8:5)*d;ctx.beginPath();
      const R=F.reach*.8*V.s,a0=fx>0?-1.1:Math.PI+1.1,a1=fx>0?.5:Math.PI-.5;ctx.arc(p.x,hy,R,Math.min(a0,a1),Math.max(a0,a1));ctx.stroke();ctx.restore();}
    if(F.st==='block'){const par=F.blockT<=RTD.parryWin;ctx.save();ctx.strokeStyle=par?'rgba(160,230,255,.95)':'rgba(120,170,255,.7)';ctx.lineWidth=(par?6:4)*d;ctx.beginPath();
      const R=34*d,c=fx>0?0:Math.PI;ctx.arc(p.x+fx*14*V.s,hy,R,c-1,c+1);ctx.stroke();ctx.restore();}
    if(F.st==='stagger'){ctx.font=`${Math.round(14*d)}px sans-serif`;ctx.textAlign='center';ctx.fillText('💫',p.x+Math.sin(D.ft*12)*8*d,top-6*d);}
    if(F.st==='dodge'){ctx.save();ctx.globalAlpha=.25;ctx.fillStyle='#bfe6ff';ctx.beginPath();ctx.ellipse(p.x-F.dodgeDir*20*V.s,hy,18*d,30*d,0,0,Math.PI*2);ctx.fill();ctx.restore();}}
  for(const s of D.sparks||[]){const p=P(s.x,s.y),k=s.t/.35;ctx.save();ctx.globalAlpha=1-k;ctx.strokeStyle=s.big?'#fff3a0':'#ffd27a';ctx.lineWidth=3*d;for(let i=0;i<8;i++){const a=i*Math.PI/4,r1=(6+k*30)*d*(s.big?1.4:1);ctx.beginPath();ctx.moveTo(p.x+Math.cos(a)*r1*.4,p.y+Math.sin(a)*r1*.4);ctx.lineTo(p.x+Math.cos(a)*r1,p.y+Math.sin(a)*r1);ctx.stroke();}ctx.restore();}
  if(D.phase==='fight'){const c=P(D.cx,D.cy),left=Math.max(0,Math.ceil(RTD.limit-D.ft));ctx.font=`bold ${Math.round(18*d)}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.lineWidth=4*d;ctx.strokeStyle='#000a';ctx.strokeText(left+'초',c.x,c.y-215*V.s);ctx.fillStyle=left<=10?'#ff9a7a':'#ffe9a8';ctx.fillText(left+'초',c.x,c.y-215*V.s);}};}
