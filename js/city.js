'use strict';
// ============================================================
//  살아 있는 내정 도시 (에셋의 '내정 도시 성장 미리보기' 배치 규칙을 게임 데이터에 연결)
//  인구 → 성장 단계, 지역 유형 → 지형·도로·시설 배치, 전쟁 피해 → 파손 이미지
// ============================================================
const CITY_W=1536,CITY_H=1024;
const CIV_NAMES={81:'청년_짐꾼',82:'청년_농사꾼',83:'청년_도공',84:'아가씨_물긷는이',85:'아가씨_직조공',86:'아가씨_장터일꾼',87:'아저씨_목수',88:'아저씨_상인',89:'아저씨_어부',90:'아줌마_장의일꾼',91:'아줌마_조리하는이',92:'아줌마_농사꾼',93:'할아버지_지팡이',94:'할아버지_이야기꾼',95:'할아버지_바구니장이',96:'할머니_장터상인',97:'할머니_직조공',98:'할머니_약초채집',99:'아이_동네소년',100:'아이_동네소녀',101:'아이_놀이하는아이',102:'청년_나무꾼_도끼질',103:'일꾼_짐꾼_운반',104:'일꾼_농사꾼_벼베기',116:'대장장이_망치질',121:'봉기_청년_쇠스랑',123:'봉기_아저씨_나무도끼'};
const ANIMAL_NAMES={127:'흑돼지',128:'분홍돼지',129:'소',130:'말',131:'닭',132:'병아리',133:'개',134:'나귀_짐운반',135:'흑돼지_새끼',136:'분홍돼지_새끼',137:'송아지',138:'망아지',139:'강아지',140:'나귀_새끼'};
const CITY_FILES={grass:'06_지형/22_평지.webp',water:'06_지형/25_강물.webp',bank:'06_지형/24_강가.webp',mountain:'06_지형/23_산악지대.webp',dry:'06_지형/182_마른_초지.webp',road:'06_지형/179_황토길_직선.webp',forest:'06_지형/26_숲.webp',foothill:'06_지형/189_산기슭.webp',gravel:'06_지형/180_자갈밭.webp',
  hut:'09_마을/66_주거_초가움집.webp',wood:'09_마을/67_주거_목조가옥.webp',tile:'09_마을/68_주거_기와집.webp',storage:'09_마을/69_고상창고.webp',smith:'09_마을/70_대장간.webp',market:'09_마을/71_시장.webp',inn:'09_마을/72_주막.webp',farm:'09_마을/73_농장.webp',rice:'09_마을/74_논.webp',
  hut_d:'09_마을/107_주거_초가움집_파손.webp',wood_d:'09_마을/108_주거_목조가옥_파손.webp',tile_d:'09_마을/109_주거_기와집_파손.webp',storage_d:'09_마을/110_고상창고_파손.webp',smith_d:'09_마을/111_대장간_파손.webp',market_d:'09_마을/112_시장_파손.webp',inn_d:'09_마을/113_주막_파손.webp',farm_d:'09_마을/114_농장_파손.webp',rice_d:'09_마을/115_논_파손.webp',
  barracks:'09_마을/67_주거_목조가옥.webp',command:'09_마을/68_주거_기와집.webp',gate:'04_성곽/17_성문.webp',tower:'04_성곽/19_망루.webp',wallH:'04_성곽/18_성벽_수평.webp',wallV:'04_성곽/성벽_수직.webp',
  gate_d:'04_성곽/52_성문_파손.webp',tower_d:'04_성곽/53_망루_파손.webp',wallH_d:'04_성곽/51_성벽_수평_파손.webp',wallV_d:'04_성곽/성벽_수직_파손.webp',
  boat:'05_선박/20_수송선.webp',patrolBoat:'05_선박/21_순찰선.webp',
  pine:'12_지형소품/151_나무_소나무.webp',tree:'12_지형소품/152_나무_활엽수.webp',oldtree:'12_지형소품/153_나무_고목.webp',bush:'12_지형소품/190_관목.webp',rock:'12_지형소품/150_바위_큰화강암.webp',stones:'12_지형소품/148_돌무더기.webp',reeds:'12_지형소품/191_갈대_군락.webp',stump:'12_지형소품/193_그루터기.webp'};
for(const id in CIV_NAMES)CITY_FILES['civ'+id]=`11_민간인/${id}_${CIV_NAMES[id]}_시트.webp`;
for(const id in ANIMAL_NAMES)CITY_FILES['animal'+id]=`10_가축/${id}_${ANIMAL_NAMES[id]}_시트.webp`;
const cityImg=k=>{if(k==='rubbleV'||k.startsWith('burnt:'))return scarImg(k);if(k.startsWith('guard'))return unitSheet(CITY_GUARD[k.slice(5)]||'02',k.slice(5));return img(ASSET+CITY_FILES[k]);};
const CITY_GUARD={'고구려':'141','백제':'02','신라':'145'};
for(const n of NATION_IDS)if(!CITY_GUARD[n])CITY_GUARD[n]='02';

const facilityNames={hut:'초가 움집',wood:'목조 가옥',tile:'기와 가옥',storage:'고상창고',smith:'대장간',market:'시장',inn:'주막',farm:'농장',rice:'논',gate:'성문',tower:'망루',wallH:'성벽',wallV:'성벽',boat:'나루터 수송선',patrolBoat:'순찰선',barracks:'주둔 병영',command:'수비 관청'};
// 시설을 누르면 열리는 내정 장소
const FACILITY_PLACE={storage:'granary',smith:'smith',market:'shop',inn:'inn',farm:'farm',rice:'farm',gate:'wall',tower:'wall',wallH:'wall',wallV:'wall',boat:'port',patrolBoat:'port',barracks:'barracks',command:'office',hut:'office',wood:'office',tile:'office'};

const civStages=[{houses:5,facilities:2,people:12,animals:4},{houses:9,facilities:4,people:26,animals:8},{houses:13,facilities:7,people:44,animals:14},{houses:18,facilities:10,people:70,animals:22}];
const civilianByJob={storage:['81','103','92'],farm:['82','104','92'],market:['86','88','96','103'],smith:['116'],inn:['91','90','84'],rice:['104','82','92']};
const citizens=['81','82','83','84','85','86','87','88','89','90','91','92','93','94','95','96','97','98','99','100','101'];
function crand(n,salt=0){let x=Math.imul(n+1,1103515245)^Math.imul(salt+19,2654435761);x^=x>>>16;x=Math.imul(x,2246822519);return ((x^(x>>>13))>>>0)/4294967296;}
function csample(list,n,salt){return list[Math.floor(crand(n,salt)*list.length)];}
function nearestRoad(point,paths){let best=point,d=Infinity;for(const road of paths){const dx=road.x2-road.x,dy=road.y2-road.y;const f=Math.max(0,Math.min(1,((point.x-road.x)*dx+(point.y-road.y)*dy)/(dx*dx+dy*dy||1)));const c={x:road.x+dx*f,y:road.y+dy*f};const dd=Math.hypot(c.x-point.x,c.y-point.y);if(dd<d){d=dd;best=c;}}return best;}
function regionalLayout(region){
 const normalWest=[170,340,510].flatMap(x=>[190,345,495].map(y=>({x,y}))).sort((a,b)=>a.y-b.y||a.x-b.x);
 const normalEast=[1070,1240,1410].flatMap(x=>[190,345,495].map(y=>({x,y}))).sort((a,b)=>a.y-b.y||a.x-b.x);
 const layout={west:normalWest,east:normalEast,left:90,zoneWest:{x:90,y:112,w:525,h:420},zoneEast:{x:1015,y:110,w:465,h:425},farm:{x:115,y:680,w:665,h:270},market:{x:720,y:305,w:290,h:320},industry:{x:1100,y:555,w:360,h:125},pasture:{x:835,y:705,w:645,h:270},fields:[[240,840],[500,875],[690,950],[340,730]],store:[690,690],shops:[[825,455],[965,610],[1190,645],[845,605],[1390,650]],pens:[[920,800],[1095,800],[1270,800],[1095,935]],terrain:[],homeRoadX:588};
 if(region==='river')Object.assign(layout,{left:345,west:[395,540,685].flatMap(x=>[190,345,495].map(y=>({x,y}))).sort((a,b)=>a.y-b.y||a.x-b.x),zoneWest:{x:340,y:112,w:410,h:420},farm:{x:345,y:700,w:450,h:255},market:{x:355,y:535,w:365,h:150},fields:[[445,855],[640,900],[750,945],[460,755]],store:[710,690],shops:[[455,635],[615,620],[1190,645],[825,600],[1360,650]],homeRoadX:763,terrain:[]});
 if(region==='mountain')Object.assign(layout,{left:280,west:[[380,245],[520,205],[655,270],[420,390],[550,365],[685,425],[455,535],[600,520],[720,560]].map(([x,y])=>({x,y})),east:[[880,230],[1020,270],[1160,215],[900,390],[1045,420],[1180,370],[900,530],[1045,555],[1175,520]].map(([x,y])=>({x,y})),zoneWest:{x:305,y:150,w:455,h:450},zoneEast:{x:830,y:150,w:420,h:450},farm:{x:350,y:665,w:475,h:305},market:{x:715,y:430,w:235,h:190},industry:{x:960,y:630,w:290,h:135},pasture:{x:850,y:785,w:445,h:190},fields:[[475,820],[650,845],[790,950],[495,700]],store:[775,690],shops:[[820,580],[945,660],[1080,715],[830,450],[1230,750]],pens:[[900,820],[1060,820],[1220,820],[1060,955]],homeRoadX:740,terrain:[['mountain',0,0,300,360],['mountain',1230,0,306,410],['mountain',0,585,315,439],['mountain',1320,590,216,434],['foothill',270,0,170,185],['foothill',1130,0,165,180],['forest',0,350,300,260],['forest',1220,425,316,260]]});
 if(region==='rural')Object.assign(layout,{west:[[180,225],[370,185],[535,245],[240,385],[430,385],[600,435],[170,525],[400,510],[580,525]].map(([x,y])=>({x,y})),east:[[1020,240],[1210,190],[1390,250],[1035,395],[1240,385],[1380,440],[1000,530],[1190,510],[1410,530]].map(([x,y])=>({x,y})),homeRoadX:650,terrain:[['forest',0,0,180,145],['forest',1300,0,236,170],['forest',0,850,220,174],['dry',1260,780,276,244]],fields:[[230,815],[460,925],[720,940],[365,690]],farm:{x:75,y:650,w:750,h:320}});
 if(region==='urban')Object.assign(layout,{market:{x:690,y:295,w:335,h:345},industry:{x:1060,y:545,w:400,h:130},terrain:[['gravel',690,295,335,345,.95],['gravel',1060,550,400,130,.65]],shops:[[805,440],[970,600],[1175,650],[850,610],[1380,650]],homeRoadX:588});
 if(region==='frontier')Object.assign(layout,{west:normalWest,east:[[865,350],[1030,350],[1195,350],[1360,350],[865,465],[1030,465],[1195,465],[1360,465],[1045,575]].map(([x,y])=>({x,y})),zoneEast:{x:810,y:270,w:660,h:340},market:{x:690,y:325,w:230,h:285},industry:{x:1100,y:625,w:360,h:100},pasture:{x:835,y:755,w:645,h:220},shops:[[795,495],[950,630],[1210,715],[800,640],[1390,705]],terrain:[['mountain',0,0,260,165],['foothill',1180,0,356,120],['dry',0,725,170,299],['forest',1370,0,166,260]],pens:[[920,840],[1095,840],[1270,840],[1095,955]]});
 if(region==='defense')Object.assign(layout,{west:[145,290,435].flatMap(x=>[235,390,535].map(y=>({x,y}))).sort((a,b)=>a.y-b.y||a.x-b.x),east:[1135,1280,1425].flatMap(x=>[235,390,535].map(y=>({x,y}))).sort((a,b)=>a.y-b.y||a.x-b.x),zoneWest:{x:85,y:145,w:400,h:410},zoneEast:{x:1080,y:145,w:420,h:410},terrain:[['mountain',0,0,170,150],['foothill',1350,0,186,150],['forest',0,860,150,164]],farm:{x:120,y:700,w:660,h:245},pasture:{x:835,y:720,w:625,h:230}});
 return layout;
}
function addFortress(compounds,cx,cy,segments){
 const size=145,dx=size*.83,dy=size*.29;
 const points=[{x:cx-segments*dx,y:cy},{x:cx,y:cy-segments*dy},{x:cx+segments*dx,y:cy},{x:cx,y:cy+segments*dy}];
 for(let edge=0;edge<4;edge++){const a=points[edge],b=points[(edge+1)%4],key=(b.x-a.x)*(b.y-a.y)<0?'wallH':'wallV';for(let i=0;i<segments;i++){
   const f=(i+.5)/segments,x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f;
   compounds.push({key:edge===2&&i===Math.floor(segments/2)?'gate':key,x,y,size:edge===2&&i===Math.floor(segments/2)?164:size,facility:true});
  }}
 for(const p of points)compounds.push({key:'tower',x:p.x,y:p.y+15,size:132,facility:true});
 return points;
}
// r: 게임의 고을 데이터
function cityModel(r){
 const nation=r.owner,region=TERRAIN_INFO[r.terrain].key,level=stageOf(r.pop);
 const baseStage=civStages[level],stage={...baseStage},offset=r.id*13+7,river=region==='river',layout=regionalLayout(region),left=layout.left;
 if(region==='urban'){stage.houses=Math.min(18,baseStage.houses+2);stage.people=baseStage.people+5+level*5;stage.animals=Math.max(2,Math.round(baseStage.animals*.55));}
 if(region==='rural'){stage.people=Math.round(baseStage.people*.85);stage.animals=Math.round(baseStage.animals*1.16);}
 if(region==='mountain'){stage.houses=Math.max(4,baseStage.houses-1);stage.people=Math.round(baseStage.people*.8);}
 if(region==='frontier'){stage.people=Math.round(baseStage.people*.75);stage.animals=Math.max(3,Math.round(baseStage.animals*.8));}
 // 민심이 낮거나 피해가 크면 거리에 사람이 줄고, 봉기 직전이면 봉기 주민이 보인다
 stage.people=Math.round(stage.people*(.6+r.loyalty/250)*(1-r.damage*.5));
  const scar=typeof scarStage==='function'?scarStage(r,stage):null;// 전쟁·약탈의 흔적 (scar.js)
 const compounds=[],houses=[],jobs=[],props=[],zones=[],pens=[],paths=[];
 const addRoad=(x,y,x2,y2,width)=>paths.push({x,y,x2,y2,width});
 const addZone=(name,x,y,w,h,kind)=>zones.push({name,x,y,w,h,kind});
 const lots=[...layout.west,...layout.east],z=layout.zoneWest,ez=layout.zoneEast;
 addZone('주거지',z.x,z.y,z.w,z.h,'residential');
 if(level>=2)addZone('새 주거지',ez.x,ez.y,ez.w,ez.h,'residential');
 for(let i=0;i<stage.houses;i++){
   const lot=lots[i],regionChance=(region==='rural'||region==='mountain')?0.18:(region==='urban'?-0.12:0),chance=Math.min(.99,crand(i,offset+3)+regionChance),key=level===0?'hut':level===1?(chance<.4?'wood':'hut'):level===2?(chance<.20?'tile':chance<.7?'wood':'hut'):(chance<.52?'tile':chance<.88?'wood':'hut');
   const house={key,x:lot.x+(crand(i,offset+6)-.5)*10,y:lot.y+(crand(i,offset+7)-.5)*8,size:key==='tile'?142:132,house:true};houses.push(house);compounds.push(house);
 }
 const build=(key,x,y,size=145)=>{const b={key,x,y,size,facility:true};compounds.push(b);jobs.push(b);return b;};
 const farm=layout.farm,market=layout.market,industry=layout.industry,pasture=layout.pasture;
 addZone('농경지',farm.x,farm.y,farm.w,farm.h,'farm');
 build('farm',...layout.fields[0],region==='plain'?215:190);build('storage',...layout.store,145);
 if(level>=1){addZone(region==='river'?'강가 장터':'장터',market.x,market.y,market.w,market.h,'market');build('market',...layout.shops[0],165);build(nation==='고구려'||region==='mountain'?'farm':'rice',...layout.fields[1],205);}
 if(level>=2){addZone('공방·창고',industry.x,industry.y,industry.w,industry.h,'industry');build('inn',...layout.shops[1],142);build('smith',...layout.shops[2],145);build(region==='urban'?'market':'farm',...(region==='urban'?[960,435]:layout.fields[2]),region==='urban'?142:184);if(region==='urban')build('storage',1080,650,130);}
 if(level>=3){build('market',...layout.shops[3],150);build('storage',...layout.shops[4],140);build(region==='urban'?'inn':nation==='고구려'||region==='mountain'?'farm':'rice',...(region==='urban'?[730,620]:layout.fields[3]),region==='urban'?140:184);}
 // 작은 마을에도 주막·대장간은 하나씩 둔다 (명령을 내릴 수 있도록)
 if(level<2){build('inn',...layout.shops[1],128);if(level<1)build('smith',...layout.shops[2],128);}
 addZone('목축지',pasture.x,pasture.y,pasture.w,pasture.h,'pasture');
 for(let i=0;i<level+1;i++){const [x,y]=layout.pens[i];pens.push({x:x-75,y:y-58,w:150,h:116});}
 const homeRoadX=layout.homeRoadX;
 if(region==='mountain'){
  addRoad(345,300,520,345,14);addRoad(520,345,620,510,14);addRoad(620,510,740,665,15);addRoad(740,665,570,820,12);
  if(level>=1){addRoad(620,510,825,610,18);addRoad(825,610,1080,680,15);addRoad(740,665,950,850,12);}
  if(level>=2){addRoad(825,610,900,410,16);addRoad(900,410,1190,345,14);addRoad(900,410,1005,225,12);addRoad(1080,680,1225,845,11);}
  if(level>=3){addRoad(520,345,690,280,11);addRoad(1190,345,1180,520,12);addRoad(570,820,790,925,12);}
 }else if(region==='river'){
  addRoad(345,250,345,610,18);addRoad(345,250,763,250,12);addRoad(345,610,710,690,19);addRoad(345,610,445,855,14);
  if(level>=1){addRoad(345,610,825,555,24);addRoad(763,250,763,555,16);addRoad(825,555,950,690,15);}
  if(level>=2){addRoad(825,555,1460,555,25);addRoad(1010,555,1010,160,16);addRoad(1010,250,1460,250,13);addRoad(950,690,1460,690,18);}
  if(level>=3){addRoad(1010,410,1460,410,13);addRoad(710,690,640,900,13);addRoad(950,690,1095,935,12);}
 }else if(region==='rural'){
  addRoad(170,285,385,315,12);addRoad(385,315,530,565,13);addRoad(530,565,690,690,15);addRoad(530,565,300,800,12);
  if(level>=1){addRoad(530,565,825,555,18);addRoad(825,555,965,610,15);addRoad(690,690,1095,800,13);}
  if(level>=2){addRoad(825,555,1010,355,17);addRoad(1010,355,1380,390,15);addRoad(965,610,1390,650,17);}
  if(level>=3){addRoad(385,315,590,480,12);addRoad(1010,355,1240,210,12);addRoad(690,690,690,950,12);}
 }else{
  addRoad(homeRoadX,255,homeRoadX,645,18);addRoad(left+35,255,homeRoadX,255,12);addRoad(homeRoadX,645,690,645,18);addRoad(homeRoadX,645,homeRoadX,810,13);
  if(level>=1){addRoad(left+10,555,1010,555,region==='urban'?32:25);addRoad(790,555,790,690,20);addRoad(690,690,1150,690,14);addRoad(left+30,405,homeRoadX,405,12);}
  if(level>=2){addRoad(1010,555,1470,555,region==='urban'?32:25);addRoad(1010,110,1010,690,18);addRoad(1010,255,1460,255,12);addRoad(690,690,1470,690,18);addRoad(790,330,790,555,16);}
  if(level>=3){addRoad(left+25,555,homeRoadX,555,16);addRoad(1010,410,1460,410,13);addRoad(1460,255,1460,690,13);addRoad(790,690,790,945,12);}
 }
 const guards=[];
 const fortified=region==='defense'||region==='frontier'||r.wall>=50;
 if(fortified){
   const defensive=region==='defense'||r.nodeType==='왕도'||r.nodeType==='성곽도시',cx=defensive?780:1150,cy=defensive?255:190,segments=defensive?(level>=2?3:2):2;
   const corners=addFortress(compounds,cx,cy,segments);const start=corners[0].x,end=corners[2].x;
   addZone(defensive?'내성 방어 구역':'변방 주둔 요새',start-22,Math.max(15,corners[1].y-85),end-start+44,corners[3].y-corners[1].y+110,'military');
   build(defensive?'command':'barracks',cx-55,cy+10,115);build('storage',cx+75,cy+18,100);
   const count=Math.min(14,2+Math.round(troopsSum(r.troops)/400));
   for(let i=0;i<count;i++)guards.push({key:'guard'+nation,x:start+40+i*(end-start-80)/Math.max(1,count-1),y:cy+55,phase:crand(i,offset+99)*6,size:60});
 }else build('barracks',1300,560,118);
 if(river){compounds.push({key:'boat',x:120,y:540,size:110,facility:true},{key:'patrolBoat',x:205,y:700,size:100,facility:true});addZone('나루터',55,415,270,310,'harbor');}
 // 피해: 일부 건물을 파손 이미지로
 compounds.forEach((b,i)=>{if(CITY_FILES[b.key+'_d']&&crand(i,offset+77)<r.damage*1.3)b.damaged=true;});
 const greens=['pine','tree','oldtree','bush','rock','stones','stump'];
 for(let i=0;i<45;i++){
   const x=left+crand(i,offset+100)*(CITY_W-left-35),y=105+crand(i,offset+101)*865;
   if(zones.some(z=>x>=z.x-15&&x<=z.x+z.w+15&&y>=z.y-15&&y<=z.y+z.h+15))continue;
   if(paths.some(p=>x>=Math.min(p.x,p.x2)-40&&x<=Math.max(p.x,p.x2)+40&&y>=Math.min(p.y,p.y2)-38&&y<=Math.max(p.y,p.y2)+38))continue;
   if(compounds.some(b=>Math.abs(b.x-x)<100&&Math.abs(b.y-y)<105))continue;
   const key=csample(greens,i,offset+102);props.push({key,x,y,size:['pine','tree','oldtree'].includes(key)?116:58});
 }
 const agents=[];for(let i=0;i<stage.people;i++){
   const home=houses[i%houses.length],local=i%3===0,job=local?home:jobs[i%jobs.length];
   let role=local?csample(citizens,i,offset+31):csample(civilianByJob[job.key]||citizens,i,offset+33);
   if(r.loyalty<25&&i%5===0)role=i%2?'121':'123';
   const padX=(crand(i,offset+50)-.5)*60,padY=(crand(i,offset+51)-.5)*30,x0=home.x+padX,y0=home.y+25+padY;
   const workX=job.x+((Math.floor(i/jobs.length)%4)-1.5)*30,workY=job.y+29+((Math.floor(i/jobs.length)%3)-1)*22;
   const x1=local?x0+32*(i%2?1:-1):workX,y1=local?y0+25:workY;
   const start={x:x0,y:y0},end={x:x1,y:y1};const path=local?[start,end]:[start,nearestRoad(start,paths),nearestRoad(end,paths),end];
   agents.push({key:'civ'+role,path,phase:crand(i,offset+52)*28,size:57,i,local});
 }
 const animals=[];for(let i=0;i<stage.animals;i++){
   const penIndex=i%pens.length,pen=pens[penIndex],slot=Math.floor(i/pens.length),cols=3,rows=Math.ceil(Math.ceil((stage.animals-penIndex)/pens.length)/cols);
   const groups=[['127','128','135','136'],['129','137','130','138'],['131','132','133','139'],['134','140','129','137']];const animal=csample(groups[penIndex%groups.length],i,offset+60);
   const x=pen.x+pen.w*((slot%cols)+.5)/cols,y=pen.y+pen.h*(Math.floor(slot/cols)+.5)/rows;
   animals.push({key:'animal'+animal,x,y,phase:crand(i,offset+65)*Math.PI*2,size:animal==='131'||animal==='132'?44:55,i});
 }
 const city={nation,region,level,stage,compounds,props,agents,animals,guards,paths,zones,pens,terrainTiles:layout.terrain};if(scar)scarCity(city,scar,offset);return city;
}
function pathPosition(path,t){const lengths=path.slice(1).map((p,i)=>Math.hypot(p.x-path[i].x,p.y-path[i].y)),total=lengths.reduce((a,b)=>a+b,0);let target=t*total;for(let i=0;i<lengths.length;i++){if(target<=lengths[i]||i===lengths.length-1){const a=path[i],b=path[i+1],f=lengths[i]?Math.min(1,target/lengths[i]):0;return{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,flip:b.x<a.x};}target-=lengths[i];}return{...path[0],flip:false};}
function cityFrame(city,t){
 const things=[...city.compounds,...city.props].map(x=>({...x,kind:'object'}));
 for(const a of city.agents){const cycle=(t+a.phase)%28,moving=cycle<5||cycle>=23,returning=cycle>=23;const progress=cycle<5?cycle/5:returning?1-(cycle-23)/5:1;const p=pathPosition(a.path,progress);const working=!moving&&cycle<19;things.push({key:a.key,x:p.x,y:p.y,size:a.size,row:moving?0:1,col:moving?Math.floor((t+a.phase)*5)%4:working?Math.floor((t+a.phase)*3)%4:0,flip:returning?!p.flip:p.flip,kind:'actor',ref:a});}
 for(const a of city.animals){const q=t*.25+a.phase,x=a.x+Math.sin(q)*9,y=a.y+Math.cos(q*1.3)*7;things.push({key:a.key,x,y,size:a.size,row:Math.sin(q*2)>.6?0:1,col:Math.floor((t+a.phase)*3)%4,flip:Math.cos(q)<0,kind:'actor',ref:a});}
 for(const a of city.guards){const q=t*.3+a.phase;things.push({key:a.key,x:a.x+Math.sin(q)*20,y:a.y+Math.cos(q)*3,size:a.size,row:0,col:Math.floor((t+a.phase)*4)%4,flip:Math.cos(q)<0,kind:'actor',ref:a});}
 if(city.fx)for(const f of city.fx)things.push(f);
 return things.sort((a,b)=>a.y-b.y||a.x-b.x);
}
// ---------- 그리기 ----------
// 그림에 건물이 없는 시설은 그 시설이 있을 구역으로 보여 준다
const PLACE_ZONE={home:'residential',clinic:'residential',temple:'residential',alms:'market',stable:'pasture',barracks:'military',prison:'military',armory:'industry',port:'harbor'};
const CV={cv:null,ctx:null,city:null,rid:null,t:0,zoom:1,cam:{x:CITY_W/2,y:CITY_H/2},bg:null,bgKey:'',roadPattern:null,drag:null,hover:null};
function cityPreload(){return loadAll(Object.values(CITY_FILES).map(f=>ASSET+f));}
function citySet(r){CV.city=cityModel(r);CV.rid=r.id;CV.bgKey='';CV.zoom=1;CV.cam={x:CITY_W/2,y:CITY_H/2};}
function cityBounds(){const w=CITY_W/CV.zoom,h=CITY_H/CV.zoom;return{x:Math.max(0,Math.min(CITY_W-w,CV.cam.x-w/2)),y:Math.max(0,Math.min(CITY_H-h,CV.cam.y-h/2)),w,h};}
function cityTerrain(){
 // 땅은 한 번 굽는다
 // 그림이 아직 덜 불러와졌을 때 구운 땅은 잠깐만 쓰고 다시 굽는다 (예전에는 초록 바탕으로 굳어 버렸다)
 const now=performance.now();
 if(CV.bgKey===CV.rid+'|'+CV.city.level&&CV.bg&&(CV.bgFull||now-CV.bgT<250||now-CV.bgStart>8000))return CV.bg;
 if(CV.bgKey!==CV.rid+'|'+CV.city.level)CV.bgStart=now;
 {const city=CV.city,need=['grass','road',...(city.decals?['arrowG']:[]),...city.terrainTiles.map(t=>t[0]),...(city.region==='river'?['water','bank']:[])];CV.bgFull=need.every(k=>cityImg(k));CV.bgT=performance.now();}
 const c=document.createElement('canvas');c.width=CITY_W;c.height=CITY_H;const g=c.getContext('2d');const city=CV.city;
 const grass=cityImg('grass');if(grass)for(let y=0;y<CITY_H;y+=256)for(let x=0;x<CITY_W;x+=256)g.drawImage(grass,x,y,256,256);
 if(city.region==='river'){const water=cityImg('water'),bank=cityImg('bank');for(let y=0;y<CITY_H;y+=256){if(water)g.drawImage(water,0,y,190,256);if(bank){g.save();g.translate(340,y);g.scale(-1,1);g.drawImage(bank,0,0,160,256);g.restore();}}for(const y of [530,690]){g.fillStyle='#6f5133';g.fillRect(187,y,106,34);g.fillStyle='#a58252';g.fillRect(190,y+3,100,28);g.strokeStyle='#64482d';g.lineWidth=2;for(let x=194;x<290;x+=10){g.beginPath();g.moveTo(x,y+3);g.lineTo(x,y+31);g.stroke();}}}
 for(const [key,x,y,w,h,alpha=1] of city.terrainTiles){const im=cityImg(key);if(!im)continue;const p=document.createElement('canvas');p.width=w;p.height=h;const pc=p.getContext('2d');pc.globalAlpha=alpha;pc.drawImage(im,0,0,w,h);pc.globalAlpha=1;pc.globalCompositeOperation='destination-in';
   const f=42;for(const e of [x>0?[0,0,f,0]:null,x+w<CITY_W?[w,0,w-f,0]:null,y>0?[0,0,0,f]:null,y+h<CITY_H?[0,h,0,h-f]:null].filter(Boolean)){const gr=pc.createLinearGradient(...e);gr.addColorStop(0,'transparent');gr.addColorStop(1,'#fff');pc.fillStyle=gr;pc.fillRect(0,0,w,h);}g.drawImage(p,x,y);}
 for(const z of city.zones){if(z.kind==='residential'||z.kind==='harbor')continue;g.fillStyle=z.kind==='farm'?'#7f773c27':z.kind==='pasture'?'#465d302e':z.kind==='market'?'#b9a57642':z.kind==='military'?'#82735c3b':'#9e927348';g.fillRect(z.x,z.y,z.w,z.h);}
 const road=cityImg('road');let pat=null;if(road){const t=document.createElement('canvas');t.width=56;t.height=128;t.getContext('2d').drawImage(road,100,0,56,256,0,0,56,128);pat=g.createPattern(t,'repeat');}
 g.lineCap='round';for(const rd of city.paths){g.strokeStyle='#95825388';g.lineWidth=rd.width+4;g.beginPath();g.moveTo(rd.x,rd.y);g.lineTo(rd.x2,rd.y2);g.stroke();g.strokeStyle=pat||'#ad996abf';g.lineWidth=rd.width;g.stroke();}
 for(const [i,pen] of city.pens.entries()){if(city.penGap){scarPen(g,pen,city.penGap,i);continue;}g.strokeStyle='#6b5438';g.lineWidth=4;g.strokeRect(pen.x,pen.y,pen.w,pen.h);g.strokeStyle='#b29763';g.lineWidth=1.5;g.strokeRect(pen.x+2,pen.y+2,pen.w-4,pen.h-4);}
 if(city.scar)scarGround(g,city);
 CV.bg=c;CV.bgKey=CV.rid+'|'+CV.city.level;return c;
}
function cityRender(dt){
 if(!CV.cv||!CV.city)return;CV.t+=dt;
 const cv=CV.cv,box=cv.parentElement.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);
 // 화면 비율에 맞춰 3:2 원본을 꽉 채운다
 if(cv.width!==Math.round(box.width*dpr)||cv.height!==Math.round(box.height*dpr)){cv.width=Math.round(box.width*dpr);cv.height=Math.round(box.height*dpr);}
 const ctx=CV.ctx,b=cityBounds();const s=Math.min(cv.width/b.w,cv.height/b.h);const ox=(cv.width-b.w*s)/2,oy=(cv.height-b.h*s)/2;CV.V={b,s,ox,oy,dpr};
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#2b3a24';ctx.fillRect(0,0,cv.width,cv.height);
 ctx.setTransform(s,0,0,s,ox-b.x*s,oy-b.y*s);
 ctx.drawImage(cityTerrain(),0,0);
 const odP=typeof orderSpots==='function'?orderSpots().map(x=>x[0]):[],odL=[],pkL=[];
 for(const th of cityFrame(CV.city,CV.t)){const dk=th.damaged&&CITY_FILES[th.key+'_d']?th.key+'_d':th.key,key=th.img||(th.burnt?'burnt:'+dk:dk);const im=cityImg(key);if(!im)continue;if(th.kind==='fx'){scarFx(ctx,th,im);continue;}const size=th.size,off=size*.5,base=size*.88;
   if(th.kind==='actor'){if(th.flip){ctx.save();ctx.translate(th.x,th.y);ctx.scale(-1,1);ctx.drawImage(im,th.col*96,th.row*96,96,96,-off,-base,size,size);ctx.restore();}else ctx.drawImage(im,th.col*96,th.row*96,96,96,th.x-off,th.y-base,size,size);}
   else{if(odP.length&&th.kind==='object'&&odP.includes(FACILITY_PLACE[th.key])){ctx.save();ctx.shadowColor='#ffd21f';ctx.shadowBlur=(5+3*Math.sin(CV.t*4))*dpr;for(let i=0;i<4;i++)ctx.drawImage(im,th.x-off,th.y-base,size,size);ctx.restore();odL.push(th);}
    else if(th.facility&&FACILITY_PLACE[th.key]&&(CV.hover===th.key||CV.pick===FACILITY_PLACE[th.key])){/* 마우스를 올린 시설(그림이든 오른쪽 목록이든)은 파랗게 */ctx.save();if(CV.pick){ctx.fillStyle='rgba(70,170,255,.3)';ctx.strokeStyle='#8fd4ff';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(th.x,th.y-size*.06,size*.5,size*.2,0,0,7);ctx.fill();ctx.stroke();}ctx.shadowColor='#4db8ff';ctx.shadowBlur=(9+3*Math.sin(CV.t*5))*dpr;for(let i=0;i<3;i++)ctx.drawImage(im,th.x-off,th.y-base,size,size);ctx.restore();if(CV.pick)pkL.push(th);}else ctx.drawImage(im,th.x-off,th.y-base,size,size);}}
 ctx.font='bold 16px "Malgun Gothic",sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
 for(const z of CV.city.zones){const w=ctx.measureText(z.name).width+16;ctx.fillStyle='#25352bbb';ctx.fillRect(z.x+6,z.y+6,w,24);ctx.fillStyle='#f3e7c7';ctx.fillText(z.name,z.x+14,z.y+18);}
  // 목록에서 가리킨 시설: 파란 이름표 하나
  {let th=pkL.sort((a,b)=>b.size-a.size||b.y-a.y)[0];const z=CV.pick&&!th&&CV.city.zones.find(z=>z.kind===PLACE_ZONE[CV.pick]);
   if(z){ctx.fillStyle=`rgba(70,170,255,${.17+.05*Math.sin(CV.t*5)})`;ctx.strokeStyle='#8fd4ff';ctx.lineWidth=4;ctx.fillRect(z.x,z.y,z.w,z.h);ctx.strokeRect(z.x,z.y,z.w,z.h);th={x:z.x+z.w/2,y:z.y+z.h/2+16,size:0};}
   if(th){const p=PLACES.find(x=>x.id===CV.pick),t=p?placeName(p,R(CV.rid)):'';ctx.font='bold 22px "Malgun Gothic",sans-serif';ctx.textAlign='center';const w=ctx.measureText(t).width+22,y=Math.max(20,th.y-th.size*.88-16);ctx.fillStyle='#123a5ce6';ctx.strokeStyle='#8fd4ff';ctx.lineWidth=2;ctx.beginPath();ctx.rect(th.x-w/2,y-17,w,34);ctx.fill();ctx.stroke();ctx.fillStyle='#e6f5ff';ctx.fillText(t,th.x,y+1);ctx.textAlign='left';ctx.font='bold 16px "Malgun Gothic",sans-serif';}}
  // 임무 시설: 노란 화살표
 {const seen=new Set();for(const th of odL.sort((a,b)=>b.y-a.y)){const p=FACILITY_PLACE[th.key];if(seen.has(p)||(p==='wall'&&th.key!=='gate'&&odL.some(q=>q.key==='gate')))continue;seen.add(p);const y=th.y-th.size*.88-14+Math.sin(CV.t*4)*5;ctx.fillStyle='#ffd21f';ctx.strokeStyle='#3a2a00';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(th.x-15,y-12);ctx.lineTo(th.x+15,y-12);ctx.lineTo(th.x,y+10);ctx.closePath();ctx.stroke();ctx.fill();
  ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeText('임무',th.x,y-25);ctx.fillText('임무',th.x,y-25);ctx.textAlign='left';}}
 // 계절 빛
 const season=MONTH_SEASON(G.month);ctx.setTransform(1,0,0,1,0,0);
 {const S=CV.city.scar,w=S&&S.war&&S.war.age<=3?S.war.s:0;if(w>.2){ctx.fillStyle=`rgba(84,46,24,${.15*w})`;ctx.fillRect(0,0,cv.width,cv.height);}}// 자욱한 연기
 if(season==='겨울'){ctx.fillStyle='rgba(210,225,245,.16)';ctx.fillRect(0,0,cv.width,cv.height);}
 else if(season==='가을'){ctx.fillStyle='rgba(230,150,60,.08)';ctx.fillRect(0,0,cv.width,cv.height);}
  if(CV.city.scar)scarBadge(ctx,CV.city,cv,dpr);
}
function cityPoint(e){const r=CV.cv.getBoundingClientRect(),V=CV.V;if(!V||!V.b)return {x:-1e9,y:-1e9};return {x:V.b.x+((e.clientX-r.left)*V.dpr-V.ox)/V.s,y:V.b.y+((e.clientY-r.top)*V.dpr-V.oy)/V.s};}
function facilityAt(p){if(!CV.city)return null;return CV.city.compounds.filter(b=>FACILITY_PLACE[b.key]&&Math.abs(b.x-p.x)<b.size*.42&&p.y>=b.y-b.size*.8&&p.y<=b.y+b.size*.12).sort((a,b)=>b.y-a.y)[0];}
function cityInput(cv){
 CV.cv=cv;CV.ctx=cv.getContext('2d');
 // 두 손가락으로 확대·축소
 const PT=new Map(),two=()=>{const [a,b]=[...PT.values()];return {clientX:(a.x+b.x)/2,clientY:(a.y+b.y)/2,d:Math.max(20,Math.hypot(a.x-b.x,a.y-b.y))};},off=e=>{PT.delete(e.pointerId);if(PT.size<2&&CV.pinch){CV.pinch=null;const p=[...PT.values()][0];CV.drag=p?{x:p.x,y:p.y,cx:CV.cam.x,cy:CV.cam.y,moved:true}:null;return true;}return false;};
 cv.addEventListener('pointercancel',e=>{off(e);if(!PT.size)CV.drag=null;});
 cv.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){PT.set(e.pointerId,{x:e.clientX,y:e.clientY});if(PT.size===2){cv.setPointerCapture(e.pointerId);const m=two();CV.pinch={d:m.d,z:CV.zoom,at:cityPoint(m)};CV.drag=null;return;}if(PT.size>2)return;}CV.drag={x:e.clientX,y:e.clientY,cx:CV.cam.x,cy:CV.cam.y,moved:false};cv.setPointerCapture(e.pointerId);});
 cv.addEventListener('pointermove',e=>{if(!CV.city||!CV.V||!CV.V.b)return;if(PT.has(e.pointerId))PT.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(CV.pinch){if(PT.size<2||CV.pinch.at.x<-1e8)return;const m=two(),P=CV.pinch,q=cv.getBoundingClientRect(),d=CV.V.dpr;CV.zoom=clampN(P.z*m.d/P.d,1,3);const s=Math.min(cv.width/(CITY_W/CV.zoom),cv.height/(CITY_H/CV.zoom));CV.cam={x:P.at.x-((m.clientX-q.left)*d-cv.width/2)/s,y:P.at.y-((m.clientY-q.top)*d-cv.height/2)/s};const b=cityBounds();CV.cam={x:b.x+b.w/2,y:b.y+b.h/2};return;}
   const p=cityPoint(e);const f=facilityAt(p);CV.hover=f?f.key:null;cv.style.cursor=f||townActorAt(p)?'pointer':'grab';
   UI.cityHover(f,e);
   if(CV.drag&&CV.zoom>1){const dx=e.clientX-CV.drag.x,dy=e.clientY-CV.drag.y;if(Math.hypot(dx,dy)>(e.pointerType==='touch'?10:4))CV.drag.moved=true;if(CV.drag.moved){CV.cam.x=CV.drag.cx-dx*CV.V.dpr/CV.V.s;CV.cam.y=CV.drag.cy-dy*CV.V.dpr/CV.V.s;}}});
 cv.addEventListener('pointerup',e=>{if(off(e))return;if(CV.drag&&!CV.drag.moved){const q=townActorAt(cityPoint(e));if(q)townTalk(q);const f=!q&&facilityAt(cityPoint(e));if(f)UI.openPlace(FACILITY_PLACE[f.key],f);}CV.drag=null;});
 cv.addEventListener('pointerleave',()=>{CV.hover=null;UI.cityHover(null);});
 cv.addEventListener('wheel',e=>{e.preventDefault();const p=cityPoint(e);if(p.x<-1e8)return;CV.zoom=clampN(CV.zoom*(e.deltaY<0?1.2:1/1.2),1,3);
    /* 마우스 아래 있던 곳이 그대로 있게 한다 (전엔 그곳이 화면 가운데로 와서 자꾸 한쪽으로 쏠렸다) */
    const q=cv.getBoundingClientRect(),V=CV.V,s=Math.min(cv.width/(CITY_W/CV.zoom),cv.height/(CITY_H/CV.zoom));CV.cam={x:p.x-((e.clientX-q.left)*V.dpr-cv.width/2)/s,y:p.y-((e.clientY-q.top)*V.dpr-cv.height/2)/s};const b=cityBounds();CV.cam={x:b.x+b.w/2,y:b.y+b.h/2};},{passive:false});
}
