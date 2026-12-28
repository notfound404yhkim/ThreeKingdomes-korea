'use strict';
// ============================================================
//  게임 데이터: 에셋 경로, 국가, 병과, 인물, 시나리오
// ============================================================
const ASSET='assets/';
const MAP_DIR=ASSET+'13_내정/05_동북아광역지도/';// 동북아 광역 지도 (요서·만주·한반도·왜 열도)
const MAP_BASE=MAP_DIR+'01_동북아_광역전략지도_무표기.webp';
const ICON_DIR=ASSET+'13_내정/04_공용지도/';// 거점 아이콘은 공용 지도 폴더의 것을 함께 쓴다

// 유닛 시트 57종 (07_유닛동작). 파일 이름은 01_병사·02_특수유닛의 기본 자세와 같다.
const ROSTER=[["01","백제_검보병","백제","병사"],["02","백제_창보병","백제","병사"],["03","백제_방패병","백제","병사"],["04","신라_중갑병","신라","병사"],["05","신라_단궁병","신라","병사"],["06","백제_장궁병","백제","병사"],["07","신라_창기병","신라","병사"],["08","고구려_궁기병","고구려","병사"],["09","고구려_중기병_개마무사","고구려","병사"],["10","신라_쇠뇌병","신라","병사"],["11","고구려_기수","고구려","병사"],["12","고구려_기마북병","고구려","병사"],["27","고구려_보병장군","고구려","장군"],["28","고구려_군략책사","고구려","책사"],["29","고구려_왕","고구려","왕"],["30","백제_보병장군","백제","장군"],["31","백제_군략책사","백제","책사"],["32","백제_왕","백제","왕"],["33","신라_보병장군","신라","장군"],["34","신라_군략책사","신라","책사"],["35","신라_왕","신라","왕"],["36","고구려_개마기병장군","고구려","장군"],["37","고구려_기마궁장군","고구려","장군"],["38","백제_수군장군","백제","장군"],["39","백제_공성장군","백제","장군"],["40","신라_창병장군","신라","장군"],["41","신라_수성장군","신라","장군"],["42","고구려_정찰책사","고구려","책사"],["43","고구려_기동책사","고구려","책사"],["44","백제_외교책사","백제","책사"],["45","백제_수군책사","백제","책사"],["46","신라_병참책사","신라","책사"],["47","신라_공성책사","신라","책사"],["141","고구려_도끼보병","고구려","병사"],["142","고구려_중갑궁병","고구려","병사"],["143","백제_방패창병","백제","병사"],["144","백제_수군검병","백제","병사"],["145","신라_장창병","신라","병사"],["146","신라_철갑창기병","신라","병사"],["154","고구려_노장_개마군장군","고구려","장군"],["155","고구려_젊은_여성기병장군","고구려","장군"],["156","백제_노장_여성수성장군","백제","장군"],["157","백제_젊은_수군장군","백제","장군"],["158","신라_노장_보병장군","신라","장군"],["159","신라_젊은_여성선봉장군","신라","장군"],["160","고구려_노장_여성군략책사","고구려","책사"],["161","고구려_젊은_정찰책사","고구려","책사"],["162","백제_노장_외교책사","백제","책사"],["163","백제_젊은_여성수군책사","백제","책사"],["164","신라_노장_여성병참책사","신라","책사"],["165","신라_젊은_공성책사","신라","책사"],["166","고구려_여성도끼보병","고구려","병사"],["167","고구려_여성창기병","고구려","병사"],["168","백제_여성검보병","백제","병사"],["169","백제_여성방패병","백제","병사"],["170","신라_여성창보병","신라","병사"],["171","신라_여성단궁병","신라","병사"]]
  .map(([id,name,nation,role])=>({id,name,nation,role}));
const SPRITE={};for(const r of ROSTER)SPRITE[r.id]=r;
// 14~16: 야생동물·습격 무리·사냥꾼 (기본 자세와 시트가 같은 폴더에 있다, 시트 규격은 병사와 같음)
for(const [id,name,dir] of [['201','토끼','14_야생동물'],['202','사슴','14_야생동물'],['203','호랑이','14_야생동물'],['204','늑대','14_야생동물'],['205','멧돼지','14_야생동물'],['206','반달가슴곰','14_야생동물'],
  ['207','산적_도끼병','15_습격유닛'],['208','산적_궁병','15_습격유닛'],['209','해적_검병','15_습격유닛'],['210','해적_창병','15_습격유닛'],['211','도적_단검병','15_습격유닛'],['212','도적_두목','15_습격유닛'],
  ['213','사냥꾼_활','16_사냥꾼'],['214','사냥꾼_창','16_사냥꾼']])SPRITE[id]={id,name,nation:'',role:dir==='14_야생동물'?'짐승':'병사',dir};
const sheetPath=id=>SPRITE[id].dir?`${ASSET}${SPRITE[id].dir}/${id}_${SPRITE[id].name}_시트.webp`:`${ASSET}07_유닛동작/${id}_${SPRITE[id].name}_시트.webp`;
const posePath=id=>SPRITE[id].dir?`${ASSET}${SPRITE[id].dir}/${id}_${SPRITE[id].name}.webp`:`${ASSET}${SPRITE[id].role==='병사'?'01_병사':'02_특수유닛'}/${id}_${SPRITE[id].name}.webp`;
// 17: 사건 삽화
const EVENT_IMG=k=>ASSET+'17_이벤트/'+({thieves:'01_도적_발생',bandits:'02_산적_발생',pirates:'03_해적_발생',locust:'04_메뚜기떼',flood:'05_홍수',quake:'06_지진',drought:'07_가뭄'}[k])+'.webp';
// 불화살 4행이 있는 궁병 계열
const FIRE_IDS=new Set(['05','06','08','10','37','142','171']);
const isMounted=id=>/기병|기마|개마|궁기병/.test(SPRITE[id].name);

// ---------- 국가 ----------
// tint: 시트가 없는 가야·탐라·중립은 백제 시트의 색을 돌려 쓴다 (편 구분용 대체 표현)
const NATIONS={
  '고구려':{color:'#bf6b61',dark:'#7b3429',playable:true,desc:'넓은 북녘 땅과 산성을 바탕으로 사방의 국경을 지킨다. 개마무사·궁기병 같은 기병이 강하다.',scene:'01_고구려'},
  '백제':{color:'#6b9ed3',dark:'#2f5684',playable:true,desc:'강과 들판의 도시들이 강길 교역과 뛰어난 수공업으로 번성한다. 방패·창·장궁으로 단단한 보병 진을 짠다.',scene:'02_백제'},
  '신라':{color:'#d5b568',dark:'#8a6a22',playable:true,desc:'왕경(경주)을 중심으로 이웃 고을을 하나씩 아우른다. 중갑병·장창병·쇠뇌병과 철갑창기병이 주력이다.',scene:'03_신라'},
  '대가야':{color:'#87aa78',dark:'#46663a',tint:['백제','hue-rotate(-118deg) saturate(.9)'],desc:'고령을 중심으로 한 가야 연맹의 맹주. 철 생산이 풍부하다.'},
  '금관가야':{color:'#65b3a5',dark:'#2c6a60',tint:['백제','hue-rotate(-48deg)'],desc:'김해의 철과 바닷길 교역으로 번성한 가야.'},
  '탐라':{color:'#b49bcb',dark:'#665280',tint:['백제','hue-rotate(58deg) saturate(.8)'],desc:'남쪽 바다의 섬나라.'},
  '중립':{color:'#a3a59a',dark:'#5d5f55',tint:['백제','grayscale(.85) brightness(.95)'],desc:'어느 나라에도 속하지 않은 변방 세력.'}
};
// 지도에 칠하는 또렷한 나라 색 (mapfind.js natCol · ui.js scenColor)
const NAT_FIX={'고구려':'#e0483c','백제':'#2f86e0','신라':'#f0c22e','대가야':'#3fae4e','금관가야':'#22b8b0','탐라':'#9a5fe0','중립':'#a09c8c'};
const NATION_IDS=Object.keys(NATIONS);
// 나라가 아닌 무리 (사건·의뢰 전투에서 편 이름과 색으로만 쓴다)
NATIONS['도적떼']={color:'#8a6248',dark:'#4a3020',npc:true,desc:'산적·해적·도적 무리'};NATIONS['재야']={color:'#9a9580',dark:'#55513f',npc:true,desc:'떠돌이 무사·재야 인물'};NATIONS['맹수']={color:'#a08040',dark:'#5a4420',npc:true,desc:'마을을 해치는 짐승'};
const MAJORS=['고구려','백제','신라'];
/* 같은 나라를 여럿 둔 가상 시나리오: '고구려 2'는 고구려의 문화(병과·이름·그림)를 따른다 */
/* 고려·조선처럼 뒤에 선 나라가 빌려 쓰는 문화 (병과·그림·음악). 시나리오를 시작하기 전 화면에서도 쓴다 */
const LATE_BASE={'고려':'고구려','발해':'고구려','후백제':'백제','조선':'백제','동북면':'백제','명주':'신라'};
const baseOf=n=>{let b=NATIONS[n]&&NATIONS[n].base||LATE_BASE[n];if(b&&LATE_BASE[b])b=LATE_BASE[b];return b&&NATIONS[b]?b:n;};
/* 큰 나라: 세 나라와 후삼국·고려·조선 */
const LATE_MAJOR=['고려','조선','동북면','후백제','발해'],isMajor=n=>MAJORS.includes(n)||LATE_MAJOR.includes(n);
/* 한반도 밖 고을의 이름·그림을 빌릴 나라: 고려·조선 시대면 그 나라, 아니면 def */
const homeKin=(n,def)=>{if(isMajor(n)&&NATIONS[n])return n;const a=typeof G!=='undefined'&&G&&G.year>=900&&G.nations?['고려','조선','동북면'].find(x=>NATIONS[x]&&G.nations[x]&&G.nations[x].alive):null;return a||def;};

// ---------- 병과 (한 명 = 전장 병사 그림 하나가 대표하는 병사 묶음의 한 사람 몫) ----------
// cls: inf 근접보병 / spear 창병 / shield 방패병 / archer 궁병 / cav 기병 / hacav 궁기병 / support 기수·북병
// hp atk def: 체력·공격·방어, spd: 전장 걸음(px/초), reach: 근접 사거리, cd: 공격 간격
// range rcd adm vel: 사격 사거리·간격·화살 피해·화살 속도, block: 정면 화살 막기, armor: 화살 피해 감소
// vsCav: 기병 상대 배율, charge: 돌격 배율, aura: 사기 북돋움, cost: 100명 모병 금전, power: 자동 전투용 전력
const UT={
  axe:        {name:'도끼보병',cls:'inf',hp:11,atk:3.3,def:2,spd:50,reach:30,cd:1.15,cost:110,power:1.05},
  sword:      {name:'검보병',cls:'inf',hp:10,atk:3,def:2.2,spd:52,reach:30,cd:1.0,cost:100,power:1.0},
  marine:     {name:'수군검병',cls:'inf',hp:10,atk:3,def:2.2,spd:55,reach:30,cd:1.0,cost:120,water:true,power:1.05},
  heavy:      {name:'중갑병',cls:'inf',hp:15,atk:3.4,def:4,spd:42,reach:30,cd:1.2,armor:.35,cost:180,power:1.45},
  spear:      {name:'창보병',cls:'spear',hp:10,atk:2.6,def:2.2,spd:50,reach:40,cd:1.1,vsCav:2.3,cost:100,power:1.0},
  longspear:  {name:'장창병',cls:'spear',hp:10,atk:2.8,def:2.1,spd:46,reach:48,cd:1.2,vsCav:2.7,cost:120,power:1.1},
  shield:     {name:'방패병',cls:'shield',hp:13,atk:2.1,def:3.4,spd:46,reach:28,cd:1.1,block:.7,cost:120,power:1.05},
  shieldspear:{name:'방패창병',cls:'spear',hp:13,atk:2.4,def:3.2,spd:44,reach:40,cd:1.15,block:.5,vsCav:2.1,cost:150,power:1.25},
  archer:     {name:'단궁병',cls:'archer',hp:8,atk:1.6,def:1,spd:52,reach:26,cd:1.2,range:440,rcd:2.0,adm:2.3,vel:430,cost:120,power:.95},
  longbow:    {name:'장궁병',cls:'archer',hp:8,atk:1.6,def:1,spd:50,reach:26,cd:1.2,range:560,rcd:2.4,adm:2.6,vel:500,cost:140,power:1.05},
  harcher:    {name:'중갑궁병',cls:'archer',hp:12,atk:2.2,def:2.6,spd:46,reach:26,cd:1.2,range:470,rcd:2.3,adm:2.5,vel:460,armor:.2,cost:180,power:1.3},
  xbow:       {name:'쇠뇌병',cls:'archer',hp:9,atk:1.6,def:1.4,spd:48,reach:26,cd:1.2,range:430,rcd:3.1,adm:4.2,vel:580,pierce:true,cost:160,power:1.15},
  cav:        {name:'창기병',cls:'cav',hp:15,atk:3.4,def:2.4,spd:118,reach:36,cd:1.1,charge:2.4,cost:240,power:1.65},
  hcav:       {name:'개마무사',cls:'cav',hp:22,atk:3.9,def:4.2,spd:96,reach:36,cd:1.2,charge:3,armor:.4,cost:360,power:2.3},
  icav:       {name:'철갑창기병',cls:'cav',hp:20,atk:3.8,def:4,spd:100,reach:40,cd:1.2,charge:2.9,armor:.35,cost:340,power:2.2},
  hacav:      {name:'궁기병',cls:'hacav',hp:13,atk:2.4,def:2,spd:122,reach:30,cd:1.1,range:380,rcd:2.1,adm:2.1,vel:450,cost:260,power:1.55},
  flag:       {name:'기수',cls:'support',hp:10,atk:1.5,def:1.6,spd:52,reach:28,cd:1.2,aura:1,cost:150,power:.6},
  drum:       {name:'기마북병',cls:'support',hp:12,atk:1.5,def:1.8,spd:104,reach:28,cd:1.2,aura:1.4,cost:220,power:.7},
  // 사냥꾼: 수렵·산악 고을의 특산 병과 (16)
  hunterb:    {name:'사냥꾼 궁수',cls:'archer',hp:9,atk:1.8,def:1.2,spd:56,reach:26,cd:1.1,range:480,rcd:2.0,adm:2.4,vel:470,cost:90,power:.95,spr:['213']},
  hunters:    {name:'사냥꾼 창수',cls:'spear',hp:10,atk:2.8,def:1.8,spd:56,reach:40,cd:1.0,vsCav:1.8,cost:80,power:.95,spr:['214']},
  // 습격 무리 (15): 나라에 속하지 않고 사건·의뢰에만 나온다
  b_axe:      {name:'산적 도끼병',cls:'inf',hp:11,atk:3.2,def:1.8,spd:54,reach:30,cd:1.1,cost:0,power:1,spr:['207'],npc:true},
  b_bow:      {name:'산적 궁병',cls:'archer',hp:8,atk:1.5,def:1,spd:54,reach:26,cd:1.2,range:420,rcd:2.2,adm:2.1,vel:420,cost:0,power:.85,spr:['208'],npc:true},
  p_sword:    {name:'해적 검병',cls:'inf',hp:10,atk:3.1,def:2,spd:56,reach:30,cd:1.0,cost:0,power:1,spr:['209'],npc:true,water:true},
  p_spear:    {name:'해적 창병',cls:'spear',hp:10,atk:2.6,def:2,spd:54,reach:40,cd:1.1,vsCav:2,cost:0,power:.95,spr:['210'],npc:true},
  t_knife:    {name:'도적 단검병',cls:'inf',hp:8,atk:2.8,def:1.4,spd:64,reach:26,cd:.8,cost:0,power:.8,spr:['211'],npc:true},
  t_boss:     {name:'도적 두목',cls:'inf',hp:30,atk:4.5,def:3,spd:58,reach:32,cd:.9,cost:0,power:3,spr:['212'],npc:true},
  // 맹수 (14): 한 마리가 병사 그림 하나 (10명 몫)
  tiger:      {name:'호랑이',cls:'inf',hp:60,atk:7,def:3,spd:92,reach:34,cd:.9,cost:0,power:6,spr:['203'],npc:true,beast:true},
  bear:       {name:'반달가슴곰',cls:'inf',hp:70,atk:6,def:4,spd:60,reach:32,cd:1.1,cost:0,power:6,spr:['206'],npc:true,beast:true},
  wolf:       {name:'늑대',cls:'inf',hp:11,atk:2.4,def:1.2,spd:100,reach:28,cd:.9,cost:0,power:1.0,spr:['204'],npc:true,beast:true},
  boar:       {name:'멧돼지',cls:'inf',hp:26,atk:3.6,def:2.6,spd:84,reach:28,cd:1.0,charge:2.4,cost:0,power:2,spr:['205'],npc:true,beast:true},
  deer:       {name:'사슴',cls:'inf',hp:10,atk:.6,def:1,spd:110,reach:24,cd:1.4,cost:0,power:.3,spr:['202'],npc:true,beast:true,prey:true},
  rabbit:     {name:'토끼',cls:'inf',hp:3,atk:.2,def:.5,spd:120,reach:18,cd:1.6,cost:0,power:.1,spr:['201'],npc:true,beast:true,prey:true}
};
// ---------- 공성병기·선박 ----------
// 고을마다 대수를 쌓아 두고 출정 때 끌고 간다. 전장에서는 한 대가 병사 그림 하나.
// hp def armor: 내구·방어·화살 감소, burn: 불 피해 배율, spd: 걸음, range rcd: 사거리·재장전, crew: 배에 탄 궁수 수
// size: 전장에 그리는 크기, power: 자동 전투에서 병사 몇 명 몫인지
const GEAR={
  catapult:{name:'투석기',kind:'engine',img:'03_병기/13_투석기.webp',cost:320,hp:150,def:3,spd:20,range:950,minRange:230,rcd:7.5,size:118,armor:.6,burn:2.2,power:120,
    desc:'돌을 멀리 던져 성벽을 무너뜨리고 모여 선 적을 흩어 놓는다.'},
  ballista:{name:'연노',kind:'engine',img:'03_병기/14_연노_아이콘.webp',cost:240,hp:110,def:3,spd:24,range:660,rcd:4.2,size:96,armor:.5,burn:2,power:150,
    desc:'큰 쇠뇌. 화살 셋을 잇달아 쏘아 갑옷과 배를 꿰뚫는다. 수비군은 성벽 안쪽에 세운다.'},
  ram:{name:'충차',kind:'engine',img:'03_병기/15_충차.webp',cost:280,hp:300,def:5,spd:30,size:118,armor:.85,burn:3,power:80,
    desc:'지붕 덮인 수레로 성문과 성벽을 들이받는다. 화살에는 강하지만 불에 약하다.'},
  ladder:{name:'운제',kind:'engine',img:'03_병기/216_운제_이동.webp',cost:200,hp:170,def:3,spd:34,size:124,armor:.55,burn:2.6,power:60,
    desc:'바퀴 달린 구름사다리. 성벽에 걸치면 병사들이 그 자리로 성벽을 타고 넘어 성 안으로 들어간다. 불·돌에 약하다.'},
  transport:{name:'수송선',kind:'ship',img:'05_선박/20_수송선.webp',cost:180,hp:160,def:2,size:100,carry:500,power:0,
    desc:'병사 500명을 싣는다. 바닷길 출정에 꼭 필요하고, 강 전장에서는 배다리를 놓아 건널 길을 낸다.'},
  patrol:{name:'순찰선',kind:'ship',img:'05_선박/21_순찰선.webp',cost:150,hp:120,def:2,spd:115,range:360,rcd:2.3,crew:1,size:104,armor:.4,burn:2.4,power:30,
    desc:'가볍고 빠른 배. 여울을 지키고 적의 배다리를 들이받는다.'},
  small:{name:'소형 공격선',kind:'ship',img:'05_선박/63_소형_공격선.webp',cost:220,hp:180,def:2,spd:95,range:380,rcd:2.4,crew:2,size:124,armor:.5,burn:2.2,power:60,
    desc:'궁수 몇이 타고 강을 오르내리며 건너는 적을 쏜다.'},
  mid:{name:'중형 공격선',kind:'ship',img:'05_선박/64_중형_공격선.webp',cost:400,hp:340,def:3,spd:72,range:420,rcd:2.4,crew:4,size:156,armor:.55,burn:2,power:130,
    desc:'궁수와 방패가 실린 주력 전선.'},
  large:{name:'대형 공격선',kind:'ship',img:'05_선박/65_대형_공격선.webp',cost:700,hp:620,def:4,spd:52,range:460,rcd:2.4,crew:7,size:196,armor:.6,burn:1.8,power:260,
    desc:'누각을 올린 큰 배. 느리지만 튼튼하고 화살을 쏟아붓는다.'}
};
const ENGINE_KEYS=['catapult','ballista','ram','ladder'],SHIP_KEYS=['transport','patrol','small','mid','large'];
const gearSum=g=>{let s=0;for(const k in g||{})s+=g[k]||0;return s;};
const gearText=g=>Object.keys(GEAR).filter(k=>g&&g[k]>0).map(k=>`${GEAR[k].name} ${g[k]}${SHIP_KEYS.includes(k)?'척':'기'}`).join(' · ');
// ---------- 관등 (높은 것부터) ----------
// 녹봉: 매달 금전·식량, 해마다 정월에 비단. 식읍: 다스리게 내주는 집(호) 수 — 그만큼 나라 세금이 준다.
// 사용자가 이름·대우를 바꾸거나 관등을 더하고 뺄 수 있다.
// 여덟 단계. 한 단계 안의 이름은 낮은 것부터 (공적이 쌓이면 뒤의 이름으로 불린다). 단계별 필요한 공적·효과는 rank.js
const RANK_DEFAULTS={
  '고구려':['태대형·대대로','위두대형·태대사자·주부','대사자','발위사자·대형','상위사자','소형','제형','선인'],
  '백제':['좌평','은솔·달솔','나솔·한솔·덕솔','시덕·장덕','계덕·고덕','문독·대덕','좌군·무독','극우·진무'],
  '신라':['이벌찬','대아찬·파진찬·잡찬·이찬','일길찬·아찬','급벌찬·사찬','나마·대나마','사지·대사','대오·길사','조위·소오'],
  '가야':['상수위','하한기·차한기','이수위','삼수위','상위','중위','하위','소사']
};
function makeRanks(nation){const nat=nation;
  nation=baseOf(nation);const names=RANK_DEFAULTS[nat]||RANK_DEFAULTS[NATIONS[nat]&&NATIONS[nat].base]||RANK_DEFAULTS[NATIONS[nation].tint?'가야':nation]||RANK_DEFAULTS['가야'];const n=names.length;
  /* 처음 인재가 열둘보다 많은 나라는 한 사람 몫을 줄여 녹봉이 나라 살림에 맞게 한다 */const cnt=typeof G!=='undefined'&&G&&G.officers?G.officers.filter(o=>o.nation===nat&&o.status==='active'&&!o.king).length:0,cus=typeof G!=='undefined'&&G&&G.scenario==='custom',/* 가상 시나리오는 인재를 아무리 많이 놓아도 녹봉 합이 비슷하게 */mul=Math.max(cus?.03:.4,Math.min(1,12/Math.max(1,cnt)));
  return names.map((nm,i)=>{const f=1-i/n,names=nm.split('·');return {id:'r'+i,name:names[names.length-1],names,gold:Math.max(cus&&cnt>30?1:2,Math.round((4+32*f*f)*mul)),food:Math.round((10+50*f)*mul),silk:Math.round(12*f*f),fief:i<2?(2-i)*500:0};});
}
// 하사품 (한 번에 주는 상)
const GIFTS={gold:{name:'금전 300',gold:300,loy:6},silk:{name:'비단 20필',silk:20,loy:8},horse:{name:'좋은 말',gold:450,loy:10},sword:{name:'보검',gold:600,loy:12},fief:{name:'식읍 300호',fief:300,loy:14}};
// 나라별로 모병할 수 있는 병과와 시트
const NATION_UNITS={
  '고구려':{axe:['141','166'],harcher:['142'],cav:['167'],hacav:['08'],hcav:['09'],flag:['11'],drum:['12']},
  '백제':{sword:['01','168'],spear:['02'],shield:['03','169'],shieldspear:['143'],longbow:['06'],marine:['144']},
  '신라':{heavy:['04'],longspear:['145','170'],archer:['05','171'],xbow:['10'],cav:['07'],icav:['146']},
  '가야':{sword:['01','168'],spear:['02'],shield:['03','169'],longbow:['06']}
};
const unitsOf=n=>NATION_UNITS[n]||(n=baseOf(n),0)||NATION_UNITS[n]||NATION_UNITS[NATIONS[n]&&NATIONS[n].tint?'가야':n]||NATION_UNITS['가야'];
// 특수 병과: 나라가 아니라 고을의 땅·산업에 따라 기른다 (어느 나라든 그런 고을을 가지면 뽑을 수 있다)
const REGION_UNITS={
  hcav:{why:'고구려의 정예 철갑 기병 — 북녘 들판과 제철 고을에서 사람과 말에 쇠 갑옷을 입힌다 (고구려만)',ok:r=>r.owner==='고구려'&&(r.economy==='철생산'||r.economy==='목축'||r.terrain==='평원마을'||r.terrain==='변방지')},
  icav:{why:'목장의 말이나 제철 고을의 쇠로 기병에 갑옷을 두른다 (가야·신라의 철갑 기병)',ok:r=>r.economy==='목축'||r.economy==='철생산'&&(r.owner!=='고구려'||r.terrain==='평원마을')},
  hacav:{why:'말 타고 활 쏘는 변방·목장 사람들',ok:r=>r.economy==='목축'||r.terrain==='변방지'||r.economy==='수렵'},
  heavy:{why:'쇠가 넉넉해 두꺼운 갑옷을 입힌다',ok:r=>r.economy==='철생산'||r.economy==='군수'},
  harcher:{why:'성을 지키는 갑옷 입은 궁수',ok:r=>r.terrain==='방어도시'||r.economy==='군수'},
  xbow:{why:'쇠뇌를 만드는 장인이 있다',ok:r=>r.terrain==='방어도시'||r.economy==='수공업'||r.nodeType==='성곽도시'},
  longbow:{why:'사냥꾼과 산사람이 큰 활을 잘 쏜다',ok:r=>r.economy==='수렵'||r.terrain==='산악마을'},
  marine:{why:'배와 물에 익숙한 뱃사람',ok:r=>r.terrain==='강가마을'||r.nodeType==='항구나루'||r.economy==='수산'},
  shieldspear:{why:'큰 고을의 잘 짜인 보병',ok:r=>r.terrain==='번화도시'||r.economy==='상업'||r.economy==='교역'},
  hunterb:{why:'산짐승을 쫓던 사냥꾼들이 활을 들고 나선다',ok:r=>r.economy==='수렵'||r.terrain==='산악마을'},
  hunters:{why:'멧돼지·곰을 창으로 잡던 사냥꾼들',ok:r=>r.economy==='수렵'||r.terrain==='산악마을'&&r.economy!=='철생산'}
};
const BASIC_UNITS=['sword','spear','archer','cav'];// 어느 나라든 기본으로 뽑는 병과
const ANY_SPRITE={};for(const n of ['고구려','백제','신라','가야'])for(const k in NATION_UNITS[n])if(!ANY_SPRITE[k])ANY_SPRITE[k]=NATION_UNITS[n][k];
// 병과의 그림: 그 나라 시트가 있으면 그것, 없으면 그 병과가 있는 다른 나라 시트를 빌린다
const unitSprites=(n,k)=>(UT[k]&&(typeof UT[k].spr==='function'?UT[k].spr(n):UT[k].spr))||((NATIONS[n]?unitsOf(n):null)||{})[k]||ANY_SPRITE[k]||ANY_SPRITE.sword;
// 이 고을에서 뽑을 수 있는 병과: 기본 + 그 나라 고유(도끼보병·장창병·기수…) + 고을 특산
function recruitTypes(n,r){return recruitTypesAll(n,r).filter(k=>techUnitOK(n,k));}/* 대장간 연구로 열린 병과만 */
function recruitTypesAll(n,r){const own=Object.keys(unitsOf(n)||{}).filter(k=>!REGION_UNITS[k]);const set=new Set([...BASIC_UNITS,...own]);if(typeof TECHS!=='undefined'&&G&&G.nations&&G.nations[n]&&!G.nations[n].wander)for(const k in TECHS)if(techLv(n,k)>0)for(const u of TECHS[k].units||[])if(!REGION_UNITS[u])set.add(u);/* 연구로 배운 병과는 어느 나라든 뽑는다 */if(r)for(const k in REGION_UNITS)if(REGION_UNITS[k].ok(r))set.add(k);return [...set].filter(k=>!UT[k].nat||UT[k].nat(n));/* 그 나라가 쓰지 않던 병과는 뺀다 (firearm.js) */}
// 처음 수비군의 병과 비율
const START_MIX={
  '고구려':{axe:.36,harcher:.24,cav:.12,hacav:.12,hcav:.12,flag:.04},
  '백제':{sword:.24,spear:.2,shield:.16,shieldspear:.1,longbow:.26,marine:.04},
  '신라':{heavy:.18,longspear:.28,archer:.2,xbow:.12,cav:.14,icav:.08},
  '가야':{sword:.36,spear:.28,shield:.12,longbow:.24}
};
const mixOf=n=>{const e=typeof eraMix==='function'&&eraMix(n);if(e)return e;if(START_MIX[n])return START_MIX[n];n=baseOf(n);return START_MIX[NATIONS[n].tint?'가야':n];};

// ---------- 지역 ----------
const TERRAIN_INFO={
  '강가마을':{key:'river',agri:60,comm:50,desc:'어업·나루터·수송. 전장에 강과 여울이 있다.'},
  '산악마을':{key:'mountain',agri:30,comm:28,desc:'철·목재·목축. 좁은 산길과 숲.'},
  '번화도시':{key:'urban',agri:42,comm:72,desc:'세금·인재·상업이 풍부하다.'},
  '시골마을':{key:'rural',agri:62,comm:26,desc:'식량과 인구 성장.'},
  '변방지':{key:'frontier',agri:30,comm:22,desc:'초소와 주둔군, 국경 교전이 잦다.'},
  '평원마을':{key:'plain',agri:72,comm:32,desc:'넓은 농경지. 대규모 진형과 기병에 알맞다.'},
  '방어도시':{key:'defense',agri:40,comm:45,desc:'성벽·병기고·군량창고. 공성전의 방어 거점.'}
};
const NODE_INFO={
  '왕도':{pop:52000,wall:80,troops:3200,icon:'09_거점아이콘/01_왕도.webp'},
  '성곽도시':{pop:26000,wall:70,troops:2200,icon:'09_거점아이콘/02_성곽도시.webp'},
  '전략요새':{pop:11000,wall:55,troops:1300,icon:'09_거점아이콘/03_전략요새.webp'},
  '마을':{pop:17000,wall:15,troops:600,icon:'09_거점아이콘/04_마을.webp'},
  '항구나루':{pop:15000,wall:25,troops:700,icon:'09_거점아이콘/05_항구나루.webp'}
};
const STAGES=[{name:'작은 촌락',pop:0},{name:'성장 마을',pop:12000},{name:'지방 도시',pop:24000},{name:'대도시',pop:42000}];
const stageOf=pop=>STAGES.reduce((a,s,i)=>pop>=s.pop?i:a,0);

// 13_내정 원화 (국가 폴더 안의 번호와 이름)
const SCENES={
  inn:['01','주막_내부'],smith:['02','대장간_내부'],shop:['03','상점_내부'],palace:['04','궁궐_내부'],barracks:['05','병영_내부'],
  wall:['06','성벽_위'],capital:['07','도성_전경'],river:['08','강가_마을'],mountain:['09','산악_마을'],urban:['10','번화한_도시_거리'],
  rural:['11','시골_마을'],frontier:['12','변방_주둔_마을'],plain:['13','평원_마을'],defense:['14','방어_성곽_도시'],office:['15','관청_집무실'],
  granary:['16','곡물창고_군량고'],farm:['17','농경_관개시설'],armory:['18','병기고_군수창고'],clinic:['19','의원_약방'],temple:['20','사찰_불전'],
  port:['21','항구_나루터'],stable:['22','마구간_역참'],
  prison:['23','감옥_내부'],home:['24','내_집_내부'],royal:['25','왕의_처소'],manor:['26','태수_관사'],alms:['27','진휼소']
};
// 그림이 없는 나라는 가까운 나라의 내정 그림을 빌려 쓴다 (시나리오에서만 나오는 나라 포함)
const sceneNation=n=>(n=baseOf(n),NATIONS[n]&&NATIONS[n].scene)?n:['탐라','중립','마한'].includes(n)?'백제':['낙랑','대방','공손씨','위','선비','전연','후연','당','옥저','동예','부여','말갈','전한','현도군','비류국','행인국','북옥저','진','후량','송','명','요','거란','여진','북원','몽골','원','홍건적','치청','대연','금','동진','해서여진','돌궐','속말말갈'].includes(n)?'고구려':'신라';
function scenePath(nation,key){const n=sceneNation(nation),s=SCENES[key];return `${ASSET}13_내정/${NATIONS[n].scene}/${s[0]}_${n}_${s[1]}.webp`;}

// ---------- 인물 ----------
// 능력: lead 통솔, war 무력, int 지략, pol 정치, cha 매력
const STAT_NAMES={lead:'통솔',war:'무력',int:'지략',pol:'정치',cha:'매력'};
const SPRITE_POOL={};
for(const r of ROSTER){if(r.role==='병사')continue;const k=r.nation+'_'+r.role;(SPRITE_POOL[k]=SPRITE_POOL[k]||[]).push(r.id);}
// 이름 짓기용 음절 (가상 인물)
const NAME_PARTS={
  '고구려':{sur:['고','을','연','명림','우','재증','소','목','해'],a:['무','대','해','다','사','진','부','용','도','수','마','오','승','소'],b:['루','진','리','부','수','문','성','련','기','걸','해','지','량','덕']},
  '백제':{sur:['사','연','해','진','목','국','백','협','부여'],a:['문','귀','선','조','왕','이','미','달','계','정','영','신','덕','학'],b:['순','미','귀','루','다','지','솔','근','휴','기','덕','유','녕','진']},
  '신라':{sur:['김','박','석','설','비'],a:['무','용','서','유','내','이','거','세','알','도','장','춘','흠','품'],b:['력','종','석','부','지','손','칠','현','신','열','춘','일','순','양']},
  '가야':{sur:['김','허','이'],a:['수','도','이','아','구','겸','질','하','좌'],b:['로','지','형','지','해','부','지','류','진']}
};

// ---------- 시나리오 ----------
// 소유권은 고을_정의.json(5세기 말~6세기 초 참고)을 기본으로 하고 시나리오마다 바꾼 곳만 적는다.
const SCENARIOS=[
  {id:'s550',year:550,title:'550년 · 한강 쟁탈전',
   desc:'양원왕·성왕·진흥왕의 재위가 겹치는 시기. 백제와 신라는 나제동맹으로 손잡고 고구려가 차지한 한강 유역을 노린다. 금관가야는 이미 신라에 합쳐졌고 대가야는 아직 남아 있다.',
   owners:{35:'신라',36:'신라'},
   capitals:{'고구려':13,'백제':26,'신라':33,'대가야':34,'탐라':38,'중립':1},
   rulers:{'고구려':{name:'양원왕',stats:{lead:72,war:60,int:66,pol:70,cha:72}},'백제':{name:'성왕',stats:{lead:80,war:68,int:82,pol:88,cha:86}},'신라':{name:'진흥왕',stats:{lead:86,war:70,int:84,pol:88,cha:92}},
     '대가야':{name:'대가야 왕',stats:{lead:58,war:55,int:55,pol:62,cha:60}},'탐라':{name:'탐라 왕',stats:{lead:40,war:45,int:45,pol:55,cha:55}},'중립':{name:'변방 호족',stats:{lead:50,war:60,int:35,pol:30,cha:40}}},
   // 기록에 이름이 남은 인물 (나머지 장수와 책사는 가상 인물)
   famous:{'신라':[{name:'이사부',role:'장군',stats:{lead:88,war:80,int:78,pol:70,cha:74},age:60},{name:'거칠부',role:'장군',stats:{lead:82,war:72,int:84,pol:76,cha:72},age:48},{name:'김무력',role:'장군',stats:{lead:84,war:86,int:66,pol:52,cha:70},age:38},{name:'사다함',role:'장군',stats:{lead:70,war:88,int:58,pol:40,cha:84},age:15}],
     '백제':[{name:'부여창',role:'장군',stats:{lead:80,war:82,int:70,pol:62,cha:72},age:25}]},
   alliances:[['백제','신라']],aggro:{'고구려':.5}},
  {id:'s501',year:501,title:'501년 · 오국쟁패',
   desc:'고구려는 평양을 도읍으로 남쪽을 누르고, 백제는 웅진으로 옮겨 다시 일어선다. 신라는 지증왕이 즉위했고 낙동강 하류에는 대가야와 금관가야가 버티고 있다.',
   owners:{},
   capitals:{'고구려':13,'백제':24,'신라':33,'대가야':34,'금관가야':36,'탐라':38,'중립':1},
   rulers:{'고구려':{name:'문자명왕',stats:{lead:76,war:62,int:72,pol:78,cha:74}},'백제':{name:'무령왕',age:39,stats:{lead:80,war:74,int:76,pol:86,cha:84}},'신라':{name:'지증왕',stats:{lead:72,war:62,int:74,pol:86,cha:78}},
     '대가야':{name:'대가야 왕',stats:{lead:62,war:58,int:56,pol:64,cha:62}},'금관가야':{name:'금관가야 왕',stats:{lead:58,war:52,int:60,pol:68,cha:64}},'탐라':{name:'탐라 왕',stats:{lead:40,war:45,int:45,pol:55,cha:55}},'중립':{name:'변방 호족',stats:{lead:50,war:60,int:35,pol:30,cha:40}}},
   famous:{},alliances:[]},
  // ---- 시대별 시나리오 (소유는 기본값에서 바꾼 곳만; extra는 그 시대에만 있는 나라) ----
  {id:'bc37',year:-36,title:'기원전 37년 · 고구려 건국',
    desc:'부여를 떠난 스물두 살의 고주몽이 엄리대수를 건너 졸본에 나라를 세운다. 비류수 위쪽에는 활솜씨를 겨루자는 송양의 비류국이, 북쪽에는 금와왕과 일곱 왕자의 부여가, 서쪽에는 한의 현도군이 버티고 있다. 남쪽은 마한의 땅이고 동남쪽에서는 혁거세의 사로국이 자란다. 소서노와 두 아들 비류·온조가 주몽 곁에 있고, 부여에는 유리가 태어난다.',
    owners:{1:'전한',2:'전한',3:'전한',4:'현도군',5:'고구려',6:'고구려',7:'중립',8:'행인국',9:'북옥저',10:'북옥저',11:'중립',12:'낙랑',13:'낙랑',14:'낙랑',15:'옥저',16:'낙랑',17:'낙랑',18:'동예',19:'동예',20:'동예',
      21:'마한',22:'마한',23:'마한',24:'마한',25:'마한',26:'마한',27:'마한',28:'마한',29:'마한',30:'진한',31:'진한',32:'신라',33:'신라',34:'변한',35:'변한',36:'변한',37:'변한',38:'탐라'},
    capitals:{'고구려':5,'신라':33,'현도군':4,'비류국':51,'행인국':8,'북옥저':10,'옥저':15,'낙랑':13,'동예':20,'마한':24,'진한':31,'변한':36,'탐라':38,'중립':11},
    extra:{'현도군':{color:'#b08a7a',hue:'hue-rotate(-150deg) saturate(.5)',desc:'한이 압록강 북쪽을 다스리려고 둔 군현. 토착민에 밀려 서쪽으로 물러났다.',res:[1400,7500],aggro:.15},
      '비류국':{color:'#7f9fc4',hue:'hue-rotate(0deg) saturate(.6)',desc:'비류수 위쪽의 오래된 작은 나라. 송양왕이 졸본의 새 나라와 임금 자리를 겨룬다.',res:[800,4500],aggro:.4},
      '행인국':{color:'#9fb07a',hue:'hue-rotate(-100deg) saturate(.5)',desc:'태백산(백두산) 동남쪽의 작은 나라.',res:[500,3200],aggro:.2},
      '북옥저':{color:'#a08fc0',hue:'hue-rotate(80deg) saturate(.5)',desc:'두만강 가의 부족들. 읍루의 노략질에 시달린다.',res:[600,3500],aggro:.2},
      '낙랑':{color:'#9a8f6a',hue:'hue-rotate(40deg) saturate(.5)',desc:'한이 세운 군현. 평양 일대를 다스린다.',res:[2000,8500],aggro:.1},
      '마한':{color:'#7d9f8c',hue:'hue-rotate(-80deg) saturate(.6)',desc:'쉰 남짓한 소국의 연맹. 진한과 변한에게 조공을 받는다.',res:[1800,9500],aggro:.25},
      '옥저':{color:'#8a7fa8',hue:'hue-rotate(110deg) saturate(.6)',desc:'동해안의 부족 연맹.',res:[700,4000],aggro:.2},
      '동예':{color:'#a8857a',hue:'hue-rotate(150deg) saturate(.5)',desc:'강원 산간과 동해안의 부족.',res:[700,4000],aggro:.2},
      '진한':{color:'#b7a47a',hue:'hue-rotate(20deg) saturate(.6)',desc:'낙동강 동쪽의 소국들.',res:[700,4000],aggro:.2},
      '변한':{color:'#7fa39a',hue:'hue-rotate(-40deg) saturate(.6)',desc:'낙동강 하류와 남해안의 쇠를 다루는 소국들.',res:[900,4500],aggro:.25}},
    rulers:{'고구려':{name:'고주몽',age:22,stats:{lead:88,war:96,int:80,pol:76,cha:93}},'신라':{name:'혁거세 거서간',age:33,stats:{lead:70,war:58,int:74,pol:86,cha:92}},'부여':{name:'금와왕',age:63,stats:{lead:64,war:60,int:64,pol:72,cha:76}},
      '비류국':{name:'송양왕',age:46,stats:{lead:66,war:74,int:62,pol:64,cha:66}},'행인국':{name:'행인국 왕',stats:{lead:52,war:58,int:46,pol:48,cha:52}},'북옥저':{name:'북옥저 거수',stats:{lead:48,war:58,int:42,pol:42,cha:50}},
      '옥저':{name:'옥저 거수',stats:{lead:48,war:58,int:40,pol:42,cha:50}},'동예':{name:'동예 거수',stats:{lead:48,war:58,int:40,pol:42,cha:50}},'현도군':{name:'현도 태수',stats:{lead:64,war:58,int:62,pol:62,cha:48}},'낙랑':{name:'낙랑 태수',stats:{lead:60,war:54,int:64,pol:68,cha:50}},
      '마한':{name:'마한 왕',stats:{lead:60,war:56,int:60,pol:66,cha:68}},'진한':{name:'진한 거수',stats:{lead:50,war:52,int:48,pol:55,cha:55}},'변한':{name:'변한 거수',stats:{lead:52,war:56,int:50,pol:56,cha:54}},'탐라':{name:'탐라 성주',stats:{lead:40,war:45,int:45,pol:55,cha:55}},'중립':{name:'변방 호족',stats:{lead:50,war:60,int:35,pol:30,cha:40}}},
    famous:{},alliances:[['전한','현도군'],['전한','낙랑'],['낙랑','현도군']],aggro:{'고구려':.8},res:{'고구려':[2400,12000]},men:{'고구려':4600}},
  // 기원전 18년: 유리명왕 2년, 온조왕 원년. 비류국(기원전 36년)·행인국(기원전 33년)·북옥저(기원전 28년)는 이미 고구려 땅이다
  {id:'bc18',year:-17,title:'기원전 18년 · 백제 건국',
    desc:'주몽이 세상을 떠나고 부러진 칼을 맞춘 유리가 고구려의 왕이 되었다. 밀려난 온조는 형 비류와 어머니 소서노, 열 신하를 데리고 한강 가에 내려와 나라를 세운다. 북쪽에서는 금와의 맏아들 대소가 옛 원한을 잊지 않고 두 나라를 노려본다. 부여에서 갈라져 나온 세 나라 가운데 누가 살아남을 것인가. 동남쪽에서는 혁거세의 사로국이, 바다 건너와 서쪽에서는 왜와 한이 저마다의 때를 기다린다.',
    owners:{1:'전한',2:'전한',3:'전한',4:'현도군',5:'고구려',6:'고구려',7:'고구려',8:'고구려',9:'고구려',10:'옥저',11:'중립',12:'낙랑',13:'낙랑',14:'낙랑',15:'옥저',16:'낙랑',17:'낙랑',18:'동예',19:'동예',20:'동예',
      21:'백제',22:'백제',23:'마한',24:'마한',25:'마한',26:'마한',27:'마한',28:'마한',29:'마한',30:'진한',31:'진한',32:'신라',33:'신라',34:'변한',35:'변한',36:'변한',37:'변한',38:'탐라'},
    capitals:{'고구려':5,'백제':21,'신라':33,'현도군':4,'옥저':15,'낙랑':13,'동예':20,'마한':24,'진한':31,'변한':36,'탐라':38,'중립':11},
    extra:{'현도군':{color:'#b08a7a',hue:'hue-rotate(-150deg) saturate(.5)',desc:'한이 압록강 북쪽을 다스리려고 둔 군현. 토착민에 밀려 서쪽으로 물러났다.',res:[1400,7500],aggro:.15},
      '낙랑':{color:'#9a8f6a',hue:'hue-rotate(40deg) saturate(.5)',desc:'한이 세운 군현. 평양 일대를 다스리며, 남쪽에 새로 선 백제를 못마땅해한다.',res:[2000,8500],aggro:.25},
      '마한':{color:'#7d9f8c',hue:'hue-rotate(-80deg) saturate(.6)',desc:'쉰 남짓한 소국의 연맹. 목지국의 왕이 이끈다. 온조에게 동북쪽 땅 백 리를 내주었다.',res:[1800,9500],aggro:.25},
      '옥저':{color:'#8a7fa8',hue:'hue-rotate(110deg) saturate(.6)',desc:'동해안의 부족들. 고을마다 군장이 다스린다.',res:[800,4500],aggro:.2},
      '동예':{color:'#a8857a',hue:'hue-rotate(150deg) saturate(.5)',desc:'강원 산간과 동해안의 부족. 산과 내를 경계로 저마다 산다.',res:[700,4000],aggro:.2},
      '진한':{color:'#b7a47a',hue:'hue-rotate(20deg) saturate(.6)',desc:'낙동강 동쪽 열두 소국의 연맹.',res:[700,4000],aggro:.2},
      '변한':{color:'#7fa39a',hue:'hue-rotate(-40deg) saturate(.6)',desc:'구야국을 비롯한 낙동강 하류와 남해안의 소국들. 쇠를 다루어 이웃에 판다.',res:[900,4500],aggro:.25}},
    rulers:{'고구려':{name:'유리왕',age:20,stats:{lead:74,war:78,int:70,pol:72,cha:78}},'백제':{name:'온조왕',age:32,stats:{lead:80,war:72,int:78,pol:86,cha:88}},'신라':{name:'혁거세 거서간',age:52,stats:{lead:70,war:56,int:78,pol:88,cha:93}},
      '부여':{name:'대소왕',age:44,stats:{lead:82,war:84,int:64,pol:62,cha:60}},'옥저':{name:'옥저 군장',stats:{lead:50,war:60,int:42,pol:44,cha:52}},'동예':{name:'동예 군장',stats:{lead:50,war:60,int:42,pol:44,cha:52}},
      '현도군':{name:'현도 태수',stats:{lead:62,war:58,int:62,pol:62,cha:48}},'낙랑':{name:'낙랑 태수',stats:{lead:64,war:58,int:66,pol:68,cha:50}},'마한':{name:'마한 목지국 왕',stats:{lead:60,war:56,int:60,pol:68,cha:70}},
      '진한':{name:'진한 연맹장',stats:{lead:52,war:54,int:50,pol:56,cha:56}},'변한':{name:'구야국 수장',stats:{lead:54,war:58,int:54,pol:60,cha:58}},'탐라':{name:'탐라 성주',stats:{lead:40,war:45,int:45,pol:55,cha:55}},'중립':{name:'변방 호족',stats:{lead:50,war:60,int:35,pol:30,cha:40}}},
    famous:{},alliances:[['전한','현도군'],['전한','낙랑'],['낙랑','현도군']],aggro:{'고구려':.8,'백제':.7},res:{'고구려':[2600,13000],'백제':[2200,11000]},men:{'고구려':4600,'백제':3600}},
  {id:'s53',year:53,title:'53년 · 고구려의 도약',
   desc:'압록강 가의 작은 나라 고구려에 태조왕이 오른다. 남쪽엔 한의 낙랑군, 동쪽엔 옥저·동예, 한강의 백제는 아직 마한의 한 나라이고 진한·변한에서 사로국(신라)과 가야가 자란다. 작은 나라들을 어떻게 아우를 것인가.',
   owners:{1:'중립',2:'중립',3:'중립',4:'고구려',8:'고구려',9:'옥저',10:'옥저',15:'옥저',18:'동예',19:'동예',20:'동예',12:'낙랑',13:'낙랑',14:'낙랑',16:'낙랑',17:'낙랑',
     21:'백제',22:'백제',23:'마한',24:'마한',25:'마한',26:'마한',27:'마한',28:'마한',29:'마한',30:'진한',31:'진한',32:'신라',33:'신라',34:'대가야',37:'변한',35:'금관가야',36:'금관가야'},
   capitals:{'고구려':6,'백제':21,'신라':33,'낙랑':13,'마한':24,'옥저':15,'동예':20,'진한':31,'변한':37,'대가야':34,'금관가야':36,'탐라':38,'중립':2},
   extra:{'낙랑':{color:'#9a8f6a',hue:'hue-rotate(40deg) saturate(.5)',desc:'한이 세운 군현. 평양 일대를 다스린다.',res:[2200,9000],aggro:.35},
     '마한':{color:'#7d9f8c',hue:'hue-rotate(-80deg) saturate(.6)',desc:'쉰 남짓한 소국의 연맹. 목지국의 진왕이 이끈다.',res:[1600,9000],aggro:.3},
     '옥저':{color:'#8a7fa8',hue:'hue-rotate(110deg) saturate(.6)',desc:'동해안의 부족 연맹.',res:[700,4000],aggro:.25},
     '동예':{color:'#a8857a',hue:'hue-rotate(150deg) saturate(.5)',desc:'강원 산간과 동해안의 부족.',res:[700,4000],aggro:.25},
     '진한':{color:'#b7a47a',hue:'hue-rotate(20deg) saturate(.6)',desc:'낙동강 동쪽의 소국들.',res:[700,4000],aggro:.25},
     '변한':{color:'#7fa39a',hue:'hue-rotate(-40deg) saturate(.6)',desc:'남해안의 쇠를 다루는 소국들. 덩이쇠를 왜와 낙랑에 팔아 산다.',res:[800,4000],aggro:.25}},
   rulers:{'고구려':{name:'태조왕',stats:{lead:80,war:74,int:70,pol:80,cha:78}},'백제':{name:'다루왕',stats:{lead:66,war:62,int:62,pol:70,cha:68}},'신라':{name:'유리 이사금',stats:{lead:58,war:50,int:66,pol:76,cha:82}},
     '낙랑':{name:'낙랑 태수',stats:{lead:62,war:55,int:64,pol:68,cha:50}},'마한':{name:'마한 진왕',stats:{lead:56,war:55,int:55,pol:62,cha:62}},'옥저':{name:'옥저 거수',stats:{lead:48,war:58,int:40,pol:42,cha:50}},
     '동예':{name:'동예 거수',stats:{lead:48,war:58,int:40,pol:42,cha:50}},'진한':{name:'진한 거수',stats:{lead:50,war:52,int:48,pol:55,cha:55}},'변한':{name:'변한 거수',stats:{lead:50,war:54,int:50,pol:58,cha:54}},'대가야':{name:'이진아시왕',stats:{lead:60,war:58,int:58,pol:64,cha:66}},
     '금관가야':{name:'수로왕',stats:{lead:70,war:64,int:74,pol:84,cha:86}},'탐라':{name:'탐라 성주',stats:{lead:40,war:45,int:45,pol:55,cha:55}},'중립':{name:'요동 호족',stats:{lead:52,war:60,int:40,pol:35,cha:42}}},
   famous:{},alliances:[],aggro:{'고구려':.9}},
  // ---- 53년과 371년 사이 ----
  {id:'s194',year:194,title:'194년 · 을파소의 개혁',
   desc:'고국천왕이 시골의 선비 을파소를 국상으로 세워 봄에 곡식을 빌려주고 가을에 거두는 진대법을 연다. 왕후 우씨의 친척인 연나부의 좌가려와 어비류는 이를 못마땅해한다. 요동에서는 공손도가 자립했고, 평양에는 아직 한의 낙랑군이 있다. 한강의 백제와 경주의 사로국(신라)도 이웃 소국들을 아우르며 자라는 중이다.',
   owners:{1:'공손씨',2:'공손씨',3:'공손씨',4:'고구려',5:'고구려',6:'고구려',7:'고구려',8:'고구려',9:'고구려',10:'고구려',11:'고구려',12:'낙랑',13:'낙랑',14:'낙랑',15:'고구려',16:'낙랑',17:'낙랑',18:'동예',19:'동예',20:'동예',
     21:'백제',22:'백제',23:'마한',24:'마한',25:'마한',26:'마한',27:'마한',28:'마한',29:'마한',30:'진한',31:'신라',32:'신라',33:'신라',34:'대가야',35:'금관가야',36:'금관가야',37:'대가야',38:'탐라'},
   capitals:{'고구려':6,'공손씨':2,'낙랑':13,'동예':20,'백제':21,'마한':24,'진한':30,'신라':33,'대가야':34,'금관가야':36,'탐라':38},
   extra:{'공손씨':{color:'#7a6a9e',hue:'hue-rotate(70deg) saturate(.6)',desc:'한이 흔들리는 틈에 요동을 차지하고 자립한 공손도의 세력.',res:[2400,10000],aggro:.5},
     '낙랑':{color:'#9a8f6a',hue:'hue-rotate(40deg) saturate(.5)',desc:'한이 세운 군현. 평양 일대를 다스린다.',res:[1800,8000],aggro:.3},
     '마한':{color:'#7d9f8c',hue:'hue-rotate(-80deg) saturate(.6)',desc:'쉰 남짓한 소국의 연맹. 목지국의 진왕이 이끈다.',res:[1500,8000],aggro:.3},
     '동예':{color:'#a8857a',hue:'hue-rotate(150deg) saturate(.5)',desc:'강원 산간과 동해안의 부족.',res:[700,4000],aggro:.25},
     '진한':{color:'#b7a47a',hue:'hue-rotate(20deg) saturate(.6)',desc:'낙동강 동쪽에 남은 소국들.',res:[600,3500],aggro:.2}},
   rulers:{'고구려':{name:'고국천왕',stats:{lead:76,war:70,int:74,pol:84,cha:80}},'백제':{name:'초고왕',stats:{lead:72,war:72,int:60,pol:66,cha:66}},'신라':{name:'벌휴 이사금',stats:{lead:62,war:56,int:72,pol:74,cha:72}},
     '공손씨':{name:'공손도',stats:{lead:80,war:76,int:70,pol:66,cha:60}},'낙랑':{name:'낙랑 태수',stats:{lead:60,war:52,int:64,pol:68,cha:50}},'마한':{name:'마한 진왕',stats:{lead:56,war:55,int:56,pol:62,cha:62}},
     '동예':{name:'동예 거수',stats:{lead:48,war:58,int:40,pol:42,cha:50}},'진한':{name:'진한 거수',stats:{lead:50,war:52,int:48,pol:55,cha:55}},'대가야':{name:'대가야 왕',stats:{lead:58,war:55,int:55,pol:62,cha:60}},
     '금관가야':{name:'거등왕',stats:{lead:60,war:54,int:64,pol:72,cha:70}},'탐라':{name:'탐라 성주',stats:{lead:40,war:45,int:45,pol:55,cha:55}}},
   famous:{'고구려':[{name:'을파소',role:'책사',stats:{lead:50,war:28,int:88,pol:96,cha:84},age:50},{name:'안류',role:'책사',stats:{lead:44,war:30,int:72,pol:76,cha:72},age:46}],
     '신라':[{name:'구도',role:'장군',stats:{lead:74,war:76,int:60,pol:54,cha:62},age:40}]},
   alliances:[],res:{'고구려':[2200,13000],'백제':[1400,7000],'신라':[1400,7000]},aggro:{'고구려':.8}},
  {id:'s246',year:246,title:'246년 · 관구검의 침공',
   desc:'위나라 유주자사 관구검이 요동과 낙랑·대방을 거쳐 고구려로 쳐들어온다. 동천왕은 처음엔 이겼으나 끝내 환도성을 잃고 동쪽으로 쫓긴다. 밀우와 유유의 목숨을 건 계책으로 나라를 되찾을 수 있을까. 남쪽에서는 백제의 고이왕이 나라의 틀을 세운다.',
   owners:{1:'위',2:'위',3:'위',4:'고구려',5:'고구려',6:'고구려',7:'고구려',8:'고구려',9:'고구려',10:'고구려',11:'고구려',12:'위',13:'위',14:'위',15:'고구려',16:'위',17:'위',18:'동예',19:'동예',20:'동예',
     21:'백제',22:'백제',23:'백제',24:'백제',25:'마한',26:'마한',27:'마한',28:'마한',29:'마한',30:'신라',31:'신라',32:'신라',33:'신라',34:'대가야',35:'금관가야',36:'금관가야',37:'대가야',38:'탐라'},
   capitals:{'고구려':6,'위':2,'동예':20,'백제':21,'마한':25,'신라':33,'대가야':34,'금관가야':36,'탐라':38},
   extra:{'위':{color:'#5f6f8a',hue:'hue-rotate(180deg) saturate(.6)',desc:'중원의 위나라. 유주자사 관구검이 요동·낙랑·대방의 군사를 이끈다.',res:[6400,30000],aggro:1.4,troopMul:1.35},
     '마한':{color:'#7d9f8c',hue:'hue-rotate(-80deg) saturate(.6)',desc:'백제에 밀리기 시작한 소국 연맹.',res:[1300,7000],aggro:.3},
     '동예':{color:'#a8857a',hue:'hue-rotate(150deg) saturate(.5)',desc:'강원 산간과 동해안의 부족. 위에 붙었다.',res:[700,4000],aggro:.3}},
   rulers:{'고구려':{name:'동천왕',stats:{lead:78,war:80,int:62,pol:64,cha:78}},'백제':{name:'고이왕',stats:{lead:78,war:70,int:74,pol:86,cha:76}},'신라':{name:'조분 이사금',stats:{lead:66,war:62,int:64,pol:70,cha:70}},
     '위':{name:'관구검',stats:{lead:88,war:80,int:78,pol:70,cha:66}},'마한':{name:'마한 진왕',stats:{lead:54,war:54,int:56,pol:60,cha:60}},'동예':{name:'동예 거수',stats:{lead:48,war:58,int:40,pol:42,cha:50}},
     '대가야':{name:'대가야 왕',stats:{lead:58,war:55,int:55,pol:62,cha:60}},'금관가야':{name:'금관가야 왕',stats:{lead:58,war:52,int:60,pol:68,cha:64}},'탐라':{name:'탐라 성주',stats:{lead:40,war:45,int:45,pol:55,cha:55}}},
   famous:{'고구려':[{name:'밀우',role:'장군',stats:{lead:68,war:84,int:50,pol:42,cha:72},age:40},{name:'유유',role:'장군',stats:{lead:60,war:74,int:80,pol:50,cha:74},age:38},{name:'득래',role:'책사',stats:{lead:40,war:30,int:80,pol:80,cha:76},age:55}],
     '위':[{name:'왕기',role:'장군',stats:{lead:78,war:74,int:64,pol:58,cha:56},age:45}],
     '신라':[{name:'석우로',role:'장군',stats:{lead:80,war:80,int:66,pol:60,cha:74},age:35}]},
   alliances:[],res:{'고구려':[2400,13000],'백제':[2000,10000]},aggro:{'위':1.3,'고구려':.8}},
  {id:'s313',year:313,title:'313년 · 낙랑군 축출',
   desc:'소금 장수로 숨어 살던 미천왕이 왕위에 올라 마침내 낙랑군을 무너뜨린다. 남은 대방군도 바람 앞의 등불이고, 요동에서는 선비족 모용외가 힘을 키운다. 백제의 비류왕과 신라의 흘해 이사금도 저마다 땅을 넓힐 때를 노린다.',
   owners:{1:'선비',2:'선비',3:'선비',4:'고구려',5:'고구려',6:'고구려',7:'고구려',8:'고구려',9:'고구려',10:'고구려',11:'고구려',12:'고구려',13:'고구려',14:'고구려',15:'고구려',16:'대방',17:'대방',18:'백제',19:'동예',20:'동예',
     21:'백제',22:'백제',23:'백제',24:'백제',25:'백제',26:'마한',27:'마한',28:'마한',29:'마한',30:'신라',31:'신라',32:'신라',33:'신라',34:'대가야',35:'금관가야',36:'금관가야',37:'대가야',38:'탐라'},
   capitals:{'고구려':6,'선비':2,'대방':16,'동예':20,'백제':21,'마한':27,'신라':33,'대가야':34,'금관가야':36,'탐라':38},
   extra:{'선비':{color:'#8a6d9e',hue:'hue-rotate(90deg) saturate(.7)',desc:'요서에서 요동을 넘보는 선비족 모용외의 세력.',res:[2800,12000],aggro:.6},
     '대방':{color:'#9a8f6a',hue:'hue-rotate(40deg) saturate(.5)',desc:'낙랑이 무너지고 홀로 남은 군현. 고구려와 백제 사이에 끼어 있다.',res:[800,4000],aggro:.15},
     '마한':{color:'#7d9f8c',hue:'hue-rotate(-80deg) saturate(.6)',desc:'영산강 쪽으로 밀려난 마한의 남은 소국들.',res:[1200,7000],aggro:.25},
     '동예':{color:'#a8857a',hue:'hue-rotate(150deg) saturate(.5)',desc:'동해안의 부족.',res:[600,3500],aggro:.2}},
   rulers:{'고구려':{name:'미천왕',stats:{lead:82,war:80,int:74,pol:72,cha:80}},'백제':{name:'비류왕',stats:{lead:66,war:62,int:66,pol:76,cha:72}},'신라':{name:'흘해 이사금',stats:{lead:60,war:54,int:64,pol:72,cha:70}},
     '선비':{name:'모용외',stats:{lead:82,war:78,int:74,pol:72,cha:74}},'대방':{name:'대방 태수',stats:{lead:54,war:50,int:58,pol:60,cha:48}},'마한':{name:'마한 진왕',stats:{lead:54,war:54,int:56,pol:60,cha:60}},
     '동예':{name:'동예 거수',stats:{lead:48,war:58,int:40,pol:42,cha:50}},'대가야':{name:'대가야 왕',stats:{lead:58,war:55,int:55,pol:62,cha:60}},'금관가야':{name:'금관가야 왕',stats:{lead:58,war:52,int:60,pol:68,cha:64}},'탐라':{name:'탐라 성주',stats:{lead:40,war:45,int:45,pol:55,cha:55}}},
   famous:{'고구려':[{name:'창조리',role:'책사',stats:{lead:60,war:42,int:82,pol:86,cha:76},age:52},{name:'고노자',role:'장군',stats:{lead:78,war:80,int:62,pol:58,cha:68},age:44}]},
   alliances:[],res:{'고구려':[3000,18000],'백제':[2200,11000]},aggro:{'고구려':1.1}},
  {id:'s342',year:342,title:'342년 · 환도성의 위기',
   desc:'전연의 모용황이 대군을 이끌고 고구려의 환도성을 쳐 무너뜨린다. 미천왕의 무덤이 파헤쳐지고 왕의 어머니가 끌려간다. 고국원왕은 나라를 다시 일으킬 수 있을까. 남쪽에서는 백제의 왕자 여구(뒤의 근초고왕)가 때를 기다린다.',
   owners:{1:'전연',2:'전연',3:'전연',4:'고구려',5:'고구려',6:'고구려',7:'고구려',8:'고구려',9:'고구려',10:'고구려',11:'고구려',12:'고구려',13:'고구려',14:'고구려',15:'고구려',16:'고구려',17:'고구려',18:'고구려',19:'고구려',20:'고구려',
     21:'백제',22:'백제',23:'백제',24:'백제',25:'백제',26:'마한',27:'마한',28:'마한',29:'마한',30:'신라',31:'신라',32:'신라',33:'신라',34:'대가야',35:'금관가야',36:'금관가야',37:'대가야',38:'탐라'},
   capitals:{'고구려':6,'전연':2,'백제':21,'마한':27,'신라':33,'대가야':34,'금관가야':36,'탐라':38},
   extra:{'전연':{color:'#8a6d9e',hue:'hue-rotate(90deg) saturate(.7)',desc:'모용황이 세운 선비족의 나라. 날랜 기병으로 요동을 쥐고 고구려를 친다.',res:[6000,27000],aggro:1.4,troopMul:1.4},
     '마한':{color:'#7d9f8c',hue:'hue-rotate(-80deg) saturate(.6)',desc:'영산강 쪽에 남은 마한의 소국들. 백제가 노린다.',res:[1100,6000],aggro:.2}},
   rulers:{'고구려':{name:'고국원왕',stats:{lead:66,war:62,int:62,pol:66,cha:68}},'백제':{name:'비류왕',stats:{lead:62,war:56,int:66,pol:76,cha:72}},'신라':{name:'흘해 이사금',stats:{lead:60,war:54,int:64,pol:72,cha:70}},
     '전연':{name:'모용황',stats:{lead:90,war:86,int:80,pol:78,cha:78}},'마한':{name:'마한 진왕',stats:{lead:52,war:52,int:54,pol:58,cha:58}},'대가야':{name:'대가야 왕',stats:{lead:58,war:55,int:55,pol:62,cha:60}},
     '금관가야':{name:'금관가야 왕',stats:{lead:58,war:52,int:60,pol:68,cha:64}},'탐라':{name:'탐라 성주',stats:{lead:40,war:45,int:45,pol:55,cha:55}}},
   famous:{'전연':[{name:'모용한',role:'장군',stats:{lead:88,war:88,int:80,pol:58,cha:70},age:40},{name:'모용각',role:'장군',stats:{lead:86,war:82,int:84,pol:72,cha:80},age:22}],
     '고구려':[{name:'고무',role:'장군',stats:{lead:74,war:76,int:58,pol:50,cha:62},age:40}],
     '백제':[{name:'여구',role:'장군',stats:{lead:84,war:80,int:78,pol:82,cha:84},age:28}]},
   alliances:[],res:{'고구려':[2000,12000],'백제':[2400,12000]},aggro:{'전연':1.3,'고구려':.6},diff:{'고구려':3}},
  {id:'s371',year:371,title:'371년 · 근초고왕의 북진',
   desc:'근초고왕의 백제가 마한을 아우르고 북으로 평양성까지 쳐 올라간다. 고구려의 고국원왕은 전사할 위기에 놓였다. 바다 건너 왜와 동진에까지 이름을 떨친 백제의 전성기. 서쪽 요동은 막 전연을 무너뜨린 전진이 쥐고 있다.',
   owners:{1:'전진',2:'전진',3:'전진',16:'백제',17:'백제',18:'백제',21:'백제',22:'백제',23:'백제',38:'백제'},
   capitals:{'고구려':6,'백제':21,'신라':33,'대가야':34,'금관가야':36,'전진':2},
   extra:{'전진':{color:'#a0784e',hue:'hue-rotate(15deg) saturate(.7)',desc:'370년 전연을 무너뜨리고 화북과 요동을 차지한 저족 부견의 나라. 고구려와는 사이가 좋아, 이듬해(372) 순도를 보내 불교를 전한다.',res:[3600,16000],aggro:.35}},
   rulers:{'고구려':{name:'고국원왕',stats:{lead:62,war:58,int:58,pol:62,cha:62}},'백제':{name:'근초고왕',stats:{lead:92,war:86,int:84,pol:90,cha:90}},'신라':{name:'내물 마립간',stats:{lead:68,war:58,int:70,pol:78,cha:78}},
     '대가야':{name:'대가야 왕',stats:{lead:58,war:55,int:55,pol:62,cha:60}},'금관가야':{name:'금관가야 왕',stats:{lead:58,war:52,int:60,pol:68,cha:64}},'전진':{name:'부견',stats:{lead:78,war:66,int:80,pol:86,cha:88}}},
   famous:{'백제':[{name:'근구수',role:'장군',stats:{lead:86,war:88,int:70,pol:66,cha:78},age:30},{name:'막고해',role:'장군',stats:{lead:76,war:74,int:68,pol:60,cha:62},age:40},{name:'고흥',role:'책사',stats:{lead:40,war:24,int:88,pol:84,cha:70},age:45}]},
   alliances:[],res:{'백제':[4200,18000],'고구려':[2600,18000]},aggro:{'백제':1.2,'고구려':.7}},
  {id:'s392',year:392,title:'392년 · 광개토대왕의 시대',
   desc:'열여덟의 광개토대왕이 왕위에 오른다. 남으로는 백제의 아신왕과 다투고, 서쪽 요동은 후연이 쥐고 있으며, 신라의 내물 마립간은 왜의 침입에 시달려 고구려에 손을 내민다.',
   owners:{1:'후연',2:'후연',3:'후연',16:'백제',17:'백제',21:'백제',22:'백제',23:'백제'},
   capitals:{'고구려':6,'백제':21,'신라':33,'후연':2,'대가야':34,'금관가야':36,'탐라':38},
   extra:{'후연':{color:'#8a6d9e',hue:'hue-rotate(90deg) saturate(.7)',desc:'요동을 차지한 선비족 모용씨의 나라.',res:[3000,14000],aggro:.6}},
   rulers:{'고구려':{name:'광개토왕',stats:{lead:96,war:92,int:82,pol:80,cha:92}},'백제':{name:'아신왕',stats:{lead:70,war:72,int:60,pol:58,cha:62}},'신라':{name:'내물 마립간',stats:{lead:66,war:56,int:70,pol:78,cha:76}},
     '후연':{name:'모용수',stats:{lead:84,war:80,int:72,pol:70,cha:74}},'대가야':{name:'대가야 왕',stats:{lead:58,war:55,int:55,pol:62,cha:60}},'금관가야':{name:'금관가야 왕',stats:{lead:60,war:54,int:60,pol:68,cha:64}},'탐라':{name:'탐라 왕',stats:{lead:40,war:45,int:45,pol:55,cha:55}}},
   famous:{},alliances:[['고구려','신라']],res:{'고구려':[3800,24000]},aggro:{'고구려':1.2}},
  {id:'s475',year:475,title:'475년 · 장수왕의 남진',
   desc:'평양으로 도읍을 옮긴 장수왕이 3만 군사를 이끌고 백제의 한성을 노린다. 개로왕은 위태롭고, 신라의 자비 마립간은 백제와 손잡아 고구려를 막으려 한다.',
   owners:{23:'고구려',19:'고구려',20:'고구려',21:'백제',22:'백제'},
   capitals:{'고구려':13,'백제':21,'신라':33,'대가야':34,'금관가야':36,'탐라':38,'중립':1},
   rulers:{'고구려':{name:'장수왕',stats:{lead:88,war:80,int:92,pol:92,cha:86}},'백제':{name:'개로왕',stats:{lead:62,war:58,int:64,pol:56,cha:62}},'신라':{name:'자비 마립간',stats:{lead:62,war:54,int:66,pol:74,cha:70}},
     '대가야':{name:'대가야 왕',stats:{lead:58,war:55,int:55,pol:62,cha:60}},'금관가야':{name:'금관가야 왕',stats:{lead:58,war:52,int:60,pol:68,cha:64}},'탐라':{name:'탐라 왕',stats:{lead:40,war:45,int:45,pol:55,cha:55}},'중립':{name:'변방 호족',stats:{lead:50,war:60,int:35,pol:30,cha:40}}},
   famous:{'고구려':[{name:'재증걸루',role:'장군',stats:{lead:74,war:80,int:52,pol:40,cha:48},age:40},{name:'고이만년',role:'장군',stats:{lead:72,war:76,int:56,pol:44,cha:50},age:38}],
     '백제':[{name:'문주',role:'책사',stats:{lead:60,war:44,int:76,pol:80,cha:74},age:40},{name:'목협만치',role:'책사',stats:{lead:56,war:40,int:80,pol:76,cha:62},age:36}]},
   alliances:[['백제','신라']],res:{'고구려':[3800,25000]},aggro:{'고구려':1.2}},
  {id:'s554',year:554,title:'554년 · 관산성 결전',focus:'신라',
   desc:'진흥왕이 나제동맹을 깨고 한강 유역을 모두 차지했다. 성난 백제 성왕이 태자 부여창과 함께 관산성으로 쳐들어오고, 신라는 대가야 정복을 눈앞에 두었다.',
   owners:{21:'신라',22:'신라',23:'신라',19:'신라',35:'신라',36:'신라'},
   capitals:{'고구려':13,'백제':26,'신라':33,'대가야':34,'탐라':38,'중립':1},
   rulers:{'고구려':{name:'양원왕',stats:{lead:70,war:60,int:66,pol:68,cha:70}},'백제':{name:'성왕',stats:{lead:80,war:68,int:82,pol:88,cha:86}},'신라':{name:'진흥왕',stats:{lead:88,war:72,int:86,pol:90,cha:94}},
     '대가야':{name:'도설지왕',stats:{lead:58,war:56,int:55,pol:60,cha:58}},'탐라':{name:'탐라 왕',stats:{lead:40,war:45,int:45,pol:55,cha:55}},'중립':{name:'변방 호족',stats:{lead:50,war:60,int:35,pol:30,cha:40}}},
   famous:{'신라':[{name:'이사부',role:'장군',stats:{lead:88,war:80,int:78,pol:70,cha:74},age:64},{name:'거칠부',role:'장군',stats:{lead:82,war:72,int:84,pol:76,cha:72},age:52},{name:'김무력',role:'장군',stats:{lead:86,war:86,int:66,pol:52,cha:70},age:42},{name:'사다함',role:'장군',stats:{lead:72,war:88,int:58,pol:40,cha:86},age:19}],
     '백제':[{name:'부여창',role:'장군',stats:{lead:80,war:82,int:70,pol:62,cha:72},age:29}]},
   alliances:[],res:{'신라':[3400,16000]},aggro:{'백제':1.2,'고구려':.6}},
  {id:'s660',year:660,title:'660년 · 삼국 최후의 격전',
   desc:'김춘추(무열왕)는 당과 손잡고 백제를 치려 한다. 의자왕의 백제엔 계백과 성충이, 보장왕의 고구려엔 대막리지 연개소문이 있다. 서쪽에서는 당의 대군이 몰려온다. 삼국 쟁패의 마지막 장.',
   owners:{1:'당',2:'당',18:'신라',19:'신라',20:'신라',21:'신라',22:'신라',23:'신라',34:'신라',35:'신라',36:'신라',37:'신라'},
   capitals:{'고구려':13,'백제':26,'신라':33,'당':1,'탐라':38},
   extra:{'당':{color:'#6b6bb8',hue:'hue-rotate(60deg) saturate(.9)',desc:'대륙을 통일한 대제국. 645년에 빼앗은 요동성을 발판 삼아, 신라와 손잡고 바다와 요동으로 쳐들어온다.',res:[11000,56000],aggro:1.1,troopMul:2.2}},
   rulers:{'고구려':{name:'보장왕',stats:{lead:50,war:40,int:62,pol:56,cha:52}},'백제':{name:'의자왕',stats:{lead:76,war:74,int:72,pol:58,cha:70}},'신라':{name:'무열왕',stats:{lead:70,war:56,int:90,pol:92,cha:92}},
     '당':{name:'당 고종',stats:{lead:70,war:60,int:74,pol:80,cha:76}},'탐라':{name:'탐라 왕',stats:{lead:40,war:45,int:45,pol:55,cha:55}}},
   famous:{'고구려':[{name:'연개소문',role:'장군',stats:{lead:94,war:92,int:82,pol:76,cha:80},age:50},{name:'연남생',role:'장군',stats:{lead:70,war:68,int:62,pol:60,cha:58},age:26}],
     '백제':[{name:'계백',role:'장군',stats:{lead:88,war:92,int:68,pol:56,cha:86},age:45},{name:'성충',role:'책사',stats:{lead:50,war:30,int:92,pol:88,cha:76},age:55},{name:'흥수',role:'책사',stats:{lead:46,war:28,int:88,pol:80,cha:66},age:58}],
     '신라':[{name:'김유신',role:'장군',stats:{lead:96,war:90,int:88,pol:80,cha:88},age:65},{name:'김인문',role:'책사',stats:{lead:66,war:56,int:84,pol:86,cha:80},age:31},{name:'김흠순',role:'장군',stats:{lead:80,war:78,int:66,pol:60,cha:70},age:56},{name:'관창',role:'장군',stats:{lead:56,war:76,int:50,pol:40,cha:84},age:16}],
     '당':[{name:'소정방',role:'장군',stats:{lead:92,war:86,int:80,pol:62,cha:72},age:68},{name:'설인귀',role:'장군',stats:{lead:84,war:93,int:60,pol:48,cha:74},age:46},{name:'유인궤',role:'책사',stats:{lead:72,war:52,int:86,pol:84,cha:70},age:58}]},
   alliances:[['신라','당']],res:{'신라':[3800,18000],'백제':[3000,14000],'고구려':[3200,22000]},aggro:{'당':1.1}}
];
// 가야 연맹: 금관가야와 대가야가 함께 있는 시대에는 동맹으로 시작한다 (532년 금관가야가 신라에 항복하기 전까지)
for(const sc of SCENARIOS){const own=new Set(MAP_DEF.regions.map(d=>sc.owners[d.id]||d.owner));sc.alliances=sc.alliances||[];
  if(own.has('대가야')&&own.has('금관가야')&&!sc.alliances.some(p=>p.includes('대가야')&&p.includes('금관가야')))sc.alliances.push(['대가야','금관가야']);}
// 나라마다 처음 금전·식량
const START_RES={'고구려':[3200,22000],'백제':[3000,13000],'신라':[2800,12000],'대가야':[1200,5000],'금관가야':[1100,4500],'탐라':[500,2500],'중립':[300,2000]};
const DIFFICULTY={
  easy:{label:'쉬움',ai:.75,aim:.10,react:.9,res:1.25},
  normal:{label:'보통',ai:1,aim:.06,react:.55,res:1},
  hard:{label:'어려움',ai:1.3,aim:.03,react:.3,res:.85}
};
// 연도: 안에서는 끊김 없이 센다 (1=1년, 0=기원전 1년, -36=기원전 37년). 보일 때만 yrT로 바꾼다. 화면에는 「기원전」을 붙이지 않는다 (가상 시나리오 편집의 연도 입력 칸만 yrBC)
const yrT=y=>String((y=+y||0)<=0?1-y:y),yrBC=y=>'기원전 '+(1-y),yrIn=v=>(v=Math.round(+v||0))<0?v+1:v||1,yrOut=y=>y<=0?y-1:y;
const logT=t=>{const m=/^(-?\d+)\.(.+)$/.exec(t);return m&&+m[1]<=0?`${1-m[1]}.${m[2]}`:t;};
const scT=s=>s.replace(/^(기원전 )?\d+년\s*·\s*/,'');
const MONTH_SEASON=m=>m<=2||m===12?'겨울':m<=5?'봄':m<=8?'여름':'가을';

// ============================================================
//  동북아 광역 지도: 새 권역(39~75)과 요동·만주의 시대별 주인
//  권역 정의의 기본 소유는 5세기 말~6세기 초 (요서·산동 북위, 만주 고구려, 거란·말갈·왜·우산국).
//  시나리오마다 그 시대에 맞게 덮어쓴다. 시나리오가 직접 적은 소유가 언제나 우선.
// ============================================================
const WIDE_G={W:[39,40,41,64,65,66,67,68,69],LD:[45,46,47,48,49],BY:[52,53,56],NE:[57,59],MG:[54,55,58,60,61],NW:[42,43]};
// 시대에만 나오는 나라 (시나리오 extra와 같은 꼴). 색은 지도에서 서로 가려지게, hue는 백제 병사 그림(푸른색)을 돌리는 값
const WIDE_LIB={
  '전한':{color:'#a88a4e',hue:'hue-rotate(-170deg) saturate(.6)',desc:'중원의 한나라. 요서·요동·하북·산동에 군현을 두었으나 조정은 환관과 외척의 다툼에 바쁘다.',res:[7000,32000],aggro:.12,troopMul:1.3},
  '후한':{color:'#a88a4e',hue:'hue-rotate(-170deg) saturate(.6)',desc:'중원의 한나라. 요서·하북·산동에 군현을 두었다.',res:[7000,32000],aggro:.15,troopMul:1.4},
  '부여':{color:'#8fa86a',hue:'hue-rotate(-125deg) saturate(.6)',desc:'송화강 가 넓은 들의 오래된 나라. 고구려와 뿌리가 같다.',res:[1600,8000],aggro:.3},
  '읍루':{color:'#5f9e8f',hue:'hue-rotate(-40deg) saturate(.55)',desc:'동북 숲속의 사냥꾼 부족. 독화살을 잘 쓰고 배를 타고 노략질한다.',res:[500,3000],aggro:.35},
  '물길':{color:'#5f9e8f',hue:'hue-rotate(-40deg) saturate(.55)',desc:'읍루의 뒤를 이은 동북의 부족들. 부여를 넘보며 고구려와 다툰다.',res:[700,3600],aggro:.4},
  '말갈':{color:'#6dafa0',hue:'hue-rotate(-40deg) saturate(.6)',desc:'송화강·목단강 일대의 부족들. 고구려에 기대거나 맞서며 날랜 기병을 낸다.',res:[900,4500],aggro:.4},
  '선비':{color:'#8a6d9e',hue:'hue-rotate(90deg) saturate(.7)',desc:'요하 상류와 초원의 유목 부족들.',res:[2400,10000],aggro:.45},
  '거란':{color:'#c9b27a',hue:'hue-rotate(-165deg) saturate(.55)',desc:'요하 상류의 유목민. 소와 말을 치며 이웃을 노략질한다.',res:[1000,5000],aggro:.4},
  '후조':{color:'#9e6f6f',hue:'hue-rotate(150deg) saturate(.4)',desc:'갈족 석씨가 세운 화북의 나라. 하북과 산동을 쥐었다.',res:[4400,19000],aggro:.3,troopMul:1.3},
  '북위':{color:'#7f8aa0',hue:'hue-rotate(10deg) saturate(.35)',desc:'선비족 탁발씨가 화북을 통일한 나라. 요서의 용성과 산동을 다스린다.',res:[7000,32000],aggro:.2,troopMul:1.4},
  '북제':{color:'#8a8fb0',hue:'hue-rotate(20deg) saturate(.4)',desc:'동위를 이어 하북·산동을 다스리는 고씨의 나라.',res:[6000,28000],aggro:.25,troopMul:1.3},
  '왜':{color:'#939cce',hue:'hue-rotate(22deg) saturate(.7)',desc:'바다 건너 섬의 나라들. 가야·백제와 교역하고 때로 바다를 건너 쳐들어온다.',res:[1800,9000],aggro:.28},
  '우산국':{color:'#a699c7',hue:'hue-rotate(45deg) saturate(.5)',desc:'동해 가운데 섬나라. 험한 바다에 기대어 산다.',res:[300,1500],aggro:.1}
};
const fill=(o,ids,n)=>{for(const i of ids)o[i]=n;return o;};
// 시나리오마다: owners(새 권역·요동), capitals, rulers, alliances
const WIDE={
  bc37:{owners:Object.assign(fill({},WIDE_G.W,'전한'),fill({},[45,47,49],'전한'),fill({},[46,48],'현도군'),{44:'선비',50:'중립',51:'비류국',57:'부여'},fill({},WIDE_G.NW,'선비'),fill({},WIDE_G.BY,'부여'),{59:'북옥저'},fill({},WIDE_G.MG,'읍루')),
    capitals:{'전한':65,'부여':53,'선비':42,'읍루':58,'왜':73,'우산국':75},
    rulers:{'전한':{name:'원제',age:38,stats:{lead:44,war:34,int:66,pol:62,cha:62}},'왜':{name:'왜의 거수',stats:{lead:48,war:52,int:46,pol:52,cha:54}}}},
  bc18:{owners:Object.assign(fill({},WIDE_G.W,'전한'),fill({},[45,47,49],'전한'),fill({},[46,48],'현도군'),{44:'선비',50:'중립',51:'고구려',57:'부여'},fill({},WIDE_G.NW,'선비'),fill({},WIDE_G.BY,'부여'),{59:'고구려'},fill({},WIDE_G.MG,'읍루')),
    capitals:{'전한':65,'부여':53,'선비':42,'읍루':58,'왜':73,'우산국':75},
    rulers:{'전한':{name:'성제',age:33,stats:{lead:42,war:36,int:62,pol:54,cha:66}},'선비':{name:'선비 추장',stats:{lead:68,war:76,int:50,pol:44,cha:62}},'읍루':{name:'읍루 추장',stats:{lead:56,war:70,int:42,pol:38,cha:50}},'왜':{name:'왜국 수장',stats:{lead:50,war:54,int:48,pol:54,cha:56}}}},
  s53:{owners:Object.assign(fill({},WIDE_G.W,'후한'),fill({},[45,46,49],'후한'),fill({},[47,48,50],'중립'),{51:'고구려',44:'선비'},fill({},WIDE_G.NW,'선비'),fill({},WIDE_G.BY,'부여'),fill({},WIDE_G.NE,'옥저'),fill({},WIDE_G.MG,'읍루')),
    capitals:{'후한':65,'부여':53,'선비':42,'읍루':58,'왜':73,'우산국':75},
    rulers:{'후한':{name:'광무제',stats:{lead:88,war:72,int:86,pol:90,cha:88}},'부여':{name:'부여 왕',stats:{lead:62,war:60,int:58,pol:64,cha:62}},'왜':{name:'노국왕',stats:{lead:50,war:52,int:50,pol:58,cha:56}}}},
  s194:{owners:Object.assign(fill({},WIDE_G.W,'후한'),fill({},WIDE_G.LD,'공손씨'),{50:'고구려',51:'고구려',44:'선비'},fill({},WIDE_G.NW,'선비'),fill({},WIDE_G.BY,'부여'),fill({},WIDE_G.NE,'고구려'),fill({},WIDE_G.MG,'읍루')),
    capitals:{'후한':65,'부여':53,'선비':42,'읍루':58,'왜':73,'우산국':75},
    rulers:{'후한':{name:'헌제',stats:{lead:40,war:30,int:62,pol:56,cha:60}},'부여':{name:'위구태',stats:{lead:66,war:64,int:60,pol:64,cha:66}}}},
  s246:{owners:Object.assign(fill({},WIDE_G.W,'위'),fill({},WIDE_G.LD,'위'),{50:'고구려',51:'고구려',44:'선비'},fill({},WIDE_G.NW,'선비'),fill({},WIDE_G.BY,'부여'),fill({},WIDE_G.NE,'고구려'),fill({},WIDE_G.MG,'읍루')),
    capitals:{'부여':53,'선비':42,'읍루':58,'왜':73,'우산국':75},
    rulers:{'부여':{name:'마여',stats:{lead:58,war:56,int:58,pol:62,cha:60}},'왜':{name:'히미코',fem:true,stats:{lead:56,war:40,int:84,pol:82,cha:90}}}},
  s313:{owners:Object.assign(fill({},[39,40,41,64,66],'선비'),fill({},[65,67,68,69],'후조'),fill({},WIDE_G.LD,'중립'),{50:'고구려',51:'고구려',44:'선비'},fill({},WIDE_G.NW,'선비'),fill({},WIDE_G.BY,'부여'),fill({},WIDE_G.NE,'고구려'),fill({},WIDE_G.MG,'읍루')),
    capitals:{'후조':65,'부여':53,'읍루':58,'왜':73,'우산국':75},
    rulers:{'후조':{name:'석륵',stats:{lead:90,war:84,int:80,pol:72,cha:76}}}},
  s342:{owners:Object.assign(fill({},[39,40,41,64,66],'전연'),fill({},[65,67,68,69],'후조'),fill({},WIDE_G.LD,'전연'),{50:'고구려',51:'고구려',44:'전연'},fill({},WIDE_G.NW,'중립'),fill({},WIDE_G.BY,'부여'),fill({},WIDE_G.NE,'고구려'),fill({},WIDE_G.MG,'읍루')),
    capitals:{'후조':65,'부여':53,'읍루':58,'왜':73,'우산국':75},
    rulers:{'후조':{name:'석호',stats:{lead:82,war:86,int:60,pol:40,cha:50}}}},
  s371:{owners:Object.assign(fill({},WIDE_G.W,'전진'),fill({},WIDE_G.LD,'전진'),{50:'고구려',51:'고구려',56:'고구려',44:'전진',52:'부여',53:'부여'},fill({},WIDE_G.NW,'중립'),fill({},WIDE_G.NE,'고구려'),fill({},WIDE_G.MG,'물길')),
    capitals:{'부여':53,'물길':58,'왜':73,'우산국':75},alliances:[['백제','왜']]},
  s392:{owners:Object.assign(fill({},WIDE_G.W,'후연'),fill({},WIDE_G.LD,'후연'),{50:'고구려',51:'고구려',56:'고구려',44:'후연',52:'부여',53:'부여'},fill({},WIDE_G.NW,'거란'),fill({},WIDE_G.NE,'고구려'),fill({},WIDE_G.MG,'물길')),
    capitals:{'부여':53,'거란':42,'물길':58,'왜':73,'우산국':75},alliances:[['백제','왜']]},
  s475:{owners:Object.assign({52:'부여',53:'부여'},fill({},WIDE_G.MG,'물길')),
    capitals:{'북위':40,'부여':53,'거란':42,'물길':58,'왜':73,'우산국':75},
    rulers:{'북위':{name:'효문제',stats:{lead:74,war:60,int:84,pol:92,cha:84}}}},
  s501:{owners:{},capitals:{'북위':40,'거란':42,'말갈':58,'왜':73,'우산국':75},
    rulers:{'북위':{name:'선무제',stats:{lead:62,war:52,int:66,pol:64,cha:62}}}},
  s550:{owners:Object.assign(fill({},WIDE_G.W,'북제'),{75:'신라'}),capitals:{'북제':65,'거란':42,'말갈':58,'왜':73},
    rulers:{'북제':{name:'문선제',stats:{lead:84,war:78,int:70,pol:56,cha:60}}}},
  s554:{owners:Object.assign(fill({},WIDE_G.W,'북제'),{75:'신라'}),capitals:{'북제':65,'거란':42,'말갈':58,'왜':73},
    rulers:{'북제':{name:'문선제',stats:{lead:84,war:78,int:70,pol:56,cha:60}}}},
  s660:{owners:Object.assign(fill({},WIDE_G.W,'당'),{45:'당',48:'당',75:'신라'}),capitals:{'거란':42,'말갈':58,'왜':73},
    rulers:{'왜':{name:'사이메이',fem:true,stats:{lead:58,war:44,int:70,pol:74,cha:72}}},alliances:[['백제','왜'],['고구려','말갈']]}
};
function wideScenarios(){
  for(const sc of SCENARIOS){const w=WIDE[sc.id]||{owners:{}};
    sc.owners={...w.owners,...sc.owners};sc.capitals={...(w.capitals||{}),...sc.capitals};sc.rulers={...(w.rulers||{}),...(sc.rulers||{})};splitOwn(sc);
    sc.alliances=[...(sc.alliances||[]),...(w.alliances||[])];
    // 그 시대에 땅을 가진 나라 가운데 기본 나라도, 시나리오 extra도 아닌 것은 광역 지도의 나라 목록에서
    const own=new Set(MAP_DEF.regions.map(d=>sc.owners[d.id]||d.owner));sc.extra=sc.extra||{};
    for(const n of own)if(!NATIONS[n]&&!sc.extra[n]&&WIDE_LIB[n])sc.extra[n]={...WIDE_LIB[n]};
    for(const n of own)if(!NATIONS[n]&&!sc.extra[n])console.warn('시나리오',sc.id,'에 정의 없는 나라',n);}}
wideScenarios();

// ============================================================
//  병기 연구 (대장간): 새 병과를 여는 기술 + 단계형 개량. 나라마다 G.nations[n].tech={lv:{키:단계},prog:{키:진척},cur}
//  era: 이 해가 지난 시나리오에서는 처음부터 연구되어 있다 (개량은 eraLv의 해마다 한 단계씩)
// ============================================================
const TECHS={
  t_shield:{name:'방패술',icon:'🛡',units:['shield'],need:40,cost:90,era:150,desc:'큰 방패로 화살과 창을 막는 보병을 기른다'},
  t_shieldspear:{name:'방패창 진법',icon:'🔰',units:['shieldspear'],req:'t_shield',need:60,cost:120,era:420,desc:'방패 뒤에서 창을 내미는 단단한 진을 짠다'},
  t_heavy:{name:'찰갑 제작',icon:'🥋',units:['heavy'],need:60,cost:130,era:380,desc:'쇠 비늘을 엮은 두꺼운 갑옷 — 중갑병'},
  t_hacav:{name:'기사술',icon:'🏹',units:['hacav'],need:50,cost:110,era:250,desc:'말 위에서 활을 쏘는 법을 익힌다 — 궁기병'},
  t_hcav:{name:'개마 갑주',icon:'🐎',units:['hcav'],req:'t_hacav',need:80,cost:170,era:400,desc:'사람과 말 모두에 쇠 갑옷을 입힌다 — 개마무사'},
  t_icav:{name:'철갑 기병',icon:'⚔',units:['icav'],req:'t_heavy',need:80,cost:170,era:550,desc:'찰갑을 입은 창기병 — 철갑창기병'},
  t_xbow:{name:'쇠뇌 제작',icon:'🎯',units:['xbow'],need:60,cost:130,era:520,desc:'방아쇠로 쏘는 쇠뇌 — 갑옷을 꿰뚫는다'},
  t_marine:{name:'수전술',icon:'⚓',units:['marine'],need:45,cost:100,era:350,desc:'배 위에서 싸우는 수군 검병을 기른다'},
  t_banner:{name:'군악·깃발',icon:'🚩',units:['flag','drum'],need:40,cost:90,era:450,desc:'깃발과 북으로 군을 부린다 — 기수·기마북병'},
  t_ladder:{name:'운제 제작',icon:'🪜',gear:['ladder'],need:35,cost:80,era:120,desc:'바퀴 달린 높은 사다리 수레 — 성벽에 군사를 올린다'},
  t_ram:{name:'충차 제작',icon:'🐏',gear:['ram'],need:50,cost:110,era:300,desc:'지붕 덮인 수레에 큰 통나무를 달아 성문을 부순다'},
  t_catapult:{name:'투석기 제작',icon:'🪨',gear:['catapult'],req:'t_ram',need:75,cost:150,era:420,desc:'지렛대로 큰 돌을 던져 성벽과 진을 무너뜨린다'},
  t_ballista:{name:'연노 제작',icon:'🏹',gear:['ballista'],req:'t_xbow',need:70,cost:140,era:540,desc:'여러 발을 잇달아 쏘는 큰 쇠뇌 — 성 위와 들판에서 적을 쏜다'},
  t_blade:{name:'날 벼리기',icon:'🗡',max:3,need:[45,75,110],cost:110,eraLv:[300,520,1200],desc:'칼·창·도끼의 날을 벼린다 — 근접 공격 +6% (단계마다)'},
  t_armor:{name:'미늘갑옷',icon:'🦺',max:3,need:[45,75,110],cost:110,eraLv:[320,540,1200],desc:'갑옷을 손본다 — 모든 병사 방어 +8%·체력 +4% (단계마다)'},
  t_arrow:{name:'화살촉 개량',icon:'➶',max:3,need:[45,75,110],cost:110,eraLv:[280,500,1200],desc:'쇠 화살촉과 깃을 고친다 — 활·쇠뇌 피해 +6%·사거리 +4% (단계마다)'}};
const TECH_OF_UNIT={},TECH_OF_GEAR={};for(const k in TECHS){for(const u of TECHS[k].units||[])TECH_OF_UNIT[u]=k;for(const g of TECHS[k].gear||[])TECH_OF_GEAR[g]=k;}
/* 공성병기는 연구해야 만든다 (배는 그대로) */
function techGearOK(n,g){const k=TECH_OF_GEAR[g];if(!k)return true;const N=G&&G.nations&&G.nations[n];if(!N||N.wander)return true;return techLv(n,k)>0;}
// 나라의 연구 (없으면 그 해에 맞춰 만든다 — 옛 저장·새로 선 나라)
function techOf(n){const N=G&&G.nations&&G.nations[n];if(!N)return {lv:{},prog:{},cur:null};if(!N.tech)N.tech=techStart(G.year||250,n);return N.tech;}
function techStart(year,n){const t={lv:{},prog:{},cur:null};for(const k in TECHS){const T=TECHS[k];if(T.max)t.lv[k]=(T.eraLv||[]).filter(y=>year>=y).length;else if(year>=T.era)t.lv[k]=1;}if(n&&typeof faGrant==='function')faGrant(t,year,n);return t;}
const techLv=(n,k)=>techOf(n).lv[k]||0;
function techUnitOK(n,u){const k=TECH_OF_UNIT[u];if(!k)return true;const N=G&&G.nations&&G.nations[n];if(!N||N.wander)return true;return techLv(n,k)>0;}
function techNeed(n,k){const T=TECHS[k],l=techLv(n,k);return T.max?(T.need[l]||0):T.need;}
function techDone(n,k){const T=TECHS[k];return techLv(n,k)>=(T.max||1);}
function techReqOK(n,k){const T=TECHS[k];return !T.req||techLv(n,T.req)>0;}
// 이 나라에 쓸모 있는 기술 (그 나라가 뽑을 수 있는 병과를 여는 것 + 개량)
function techsFor(n){return Object.keys(TECHS).filter(k=>(k!=='t_hcav'||n==='고구려')&&techFromOK(n,k));}/* 개마무사만 고구려 */
/* 그 해가 되어야, 그 나라가 쓰던 것이라야 연구 목록에 나온다 */
function techFromOK(n,k){const T=TECHS[k];return techLv(n,k)>0||(!T.from||(G&&G.year||0)>=(typeof T.from==='function'?T.from(n):T.from))&&(!T.nat||T.nat(n));}
// 전투 능력 개량
function techMods(n,ut){const b=techLv(n,'t_blade'),a=techLv(n,'t_armor'),w=ut.gun?0:techLv(n,'t_arrow'),p=techLv(n,'t_powder');if(!b&&!a&&!w&&!p)return ut;ut={...ut};if(p&&ut.range&&ut.adm)ut.adm*=1.12;
  if(!ut.range||ut.cls==='cav')ut.atk*=1+.06*b;if(ut.range&&ut.adm){ut.adm*=1+.06*w;ut.range=Math.round(ut.range*(1+.04*w));}ut.def*=1+.08*a;ut.hp*=1+.04*a;return ut;}
const techPowMul=n=>1+.025*(techLv(n,'t_blade')+techLv(n,'t_armor')+techLv(n,'t_arrow'))+.03*techLv(n,'t_powder');
const powderMul=n=>typeof G!=='undefined'&&G&&G.nations&&G.nations[n]&&techLv(n,'t_powder')?1.3:1;// 화포: 투석기·연노

// ============================================================
//  나라마다 어울리는 가상 이름 (한반도 밖 나라는 한국 성씨를 쓰지 않는다)
// ============================================================
const NAME_STYLES={
  /* 중원: 한족식 성 + 한두 글자 이름 */
  han:{sur:['이','왕','장','유','조','양','정','설','배','두','한','진','손','마','곽','위','소','방','노','최','하','원','송','풍','염','후','반','공','구양','사마','제갈','상관'],
    a:['정','인','세','경','무','사','문','덕','원','현','지','언','홍','충','계','숙','자','중','희','소','군','명','회','영'],
    b:['방','귀','적','업','기','순','진','략','통','명','원','도','융','표','칙','휘','상','량','소','엄','윤','건','흠','보'],single:.3},
  /* 선비(모용·탁발·우문…): 선비 성 + 한식 이름 */
  xianbei:{sur:['모용','탁발','우문','독고','장손','하란','흘두릉','단','원','보륙고','울지','하발'],
    a:['수','황','외','각','준','덕','도','규','충','영','경','소','숭','가','성','윤'],b:['원','린','보','진','량','흥','고','연','희','성','달','근'],single:.45},
  /* 거란: 야율·소씨 등 + 거란 말 이름 */
  khitan:{sur:['야율','소','심밀','을실','대하','요련'],a:['아','올','갈','적','속','할','열','달','몰','고','사','안','흘','녹','알','달로','배','우'],
    b:['보','로','저','고','리','단','가','욕','온','라','휴','말','불','근','돌'],c:['기','진','리','사','고','','','']},
  /* 말갈·읍루·물길: 부족식 이름 */
  mohe:{sur:['걸걸','걸사','대','돌지','흑수','속말','백산','불열','낙','이','고','아'],a:['조','중','걸','돌','비','무','야','사','달','말','아','굴','계','고','타'],
    b:['영','상','우','계','루','리','갈','지','물','라','하','돌','발','긴'],c:['우','고','리','지','','','','']},
  /* 왜: 씨족 이름 + 왜식 이름 */
  wa:{sur:['소가','모노노베','오토모','나카토미','기노','가쓰라기','아베','하타','오와리','기비','쓰쿠시','가미쓰케노','이키','와니'],
    a:['우마','이루','가마','미치','사네','나가','오시','아라','다케','히로','마사','야스','도모','구니','가네','하야'],b:['코','카','타리','나리','마로','히토','오','쓰네','모리','가이','토','미'],sep:' '},
  /* 부여·옥저·동예: 예맥계 이름 */
  buyeo:{sur:['해','부여','위구','마','간','우','고','을'],a:['부','대','위','마','간','여','구','태','소','금','해','우'],b:['루','여','태','위','라','두','지','모','와','부','소','진']},
  /* 탐라: 고·양·부 세 성 */
  tamna:{sur:['고','양','부'],a:['을','후','말','계','순','다','여','문'],b:['나','라','로','지','석','충','보','근']}};
const NATION_NAMESTYLE={'당':'han','수':'han','북제':'han','북주':'han','후한':'han','전한':'han','현도군':'han','위':'han','낙랑':'han','대방':'han','공손씨':'han','후조':'han','전진':'han','진':'han',
  '선비':'xianbei','전연':'xianbei','후연':'xianbei','북위':'xianbei','동위':'xianbei','서위':'xianbei',
  '거란':'khitan','말갈':'mohe','읍루':'mohe','물길':'mohe','숙신':'mohe','실위':'khitan','왜':'wa','부여':'buyeo','옥저':'buyeo','동예':'buyeo','비류국':'buyeo','행인국':'buyeo','북옥저':'buyeo','탐라':'tamna'};
const KR_NAMEBASE={'마한':'백제','진한':'신라','변한':'가야','우산국':'신라','대가야':'가야','금관가야':'가야'};
/* 이름의 바탕: 한반도 나라는 NAME_PARTS, 그 밖은 NAME_STYLES */
function nameStyleOf(n){if(NAME_PARTS[n])return {kr:n};if(LATE_BASE[n]&&KR_NAMEBASE[n])return {kr:KR_NAMEBASE[n]};if(NATIONS[n]&&NATIONS[n].base&&NATIONS[n].base!==n)return nameStyleOf(NATIONS[n].base);if(NAME_PARTS[n])return {kr:n};if(KR_NAMEBASE[n])return {kr:KR_NAMEBASE[n]};const s=NATION_NAMESTYLE[n];if(s)return {st:NAME_STYLES[s]};
  if(NATIONS[n]&&NATIONS[n].tint)return {kr:'가야'};return {kr:'백제'};}
function genName(n){const S=nameStyleOf(n);if(S.kr){const p=NAME_PARTS[S.kr];return pick(p.sur)+pick(p.a)+pick(p.b);}
  const p=S.st,sur=pick(p.sur);let g=p.single&&Math.random()<p.single?pick(p.b):pick(p.a)+pick(p.b)+(p.c?pick(p.c):'');return sur+(p.sep||'')+g;}
function pickSur(n){const S=nameStyleOf(n);return S.kr?pick(NAME_PARTS[S.kr].sur):pick(S.st.sur);}
/* 이름에서 성을 찾는다 (긴 성부터) */
function surOf(name,n){const S=nameStyleOf(n),L=(S.kr?NAME_PARTS[S.kr].sur:S.st.sur).slice().sort((a,b)=>b.length-a.length);const f=L.find(s=>name.startsWith(s));if(f)return f;const sp=name.indexOf(' ');return sp>0?name.slice(0,sp):name[0];}
/* 자식 이름: 부모의 성 + 그 나라식 이름 */
function childNameOf(p){const S=nameStyleOf(p.nation),sur=surOf(p.name,p.nation);if(S.kr){const np=NAME_PARTS[S.kr];return sur+pick(np.a)+pick(np.b);}
  const st=S.st;return sur+(st.sep||'')+(st.single&&Math.random()<st.single?pick(st.b):pick(st.a)+pick(st.b)+(st.c?pick(st.c):''));}
