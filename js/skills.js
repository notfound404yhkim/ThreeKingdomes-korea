// ============================================================
// 특기와 군대 사기
// - 인물마다 특기 1~2개. 이름난 인물은 역사에 맞춘 특기, 나머지는 능력치에 따라 정해진다.
// - 전투 특기 가운데 '능동'은 전투 중 단추로 쓰고(재사용 시간), '수동'은 늘 붙는다.
// - 내정 특기는 그 일을 맡거나 태수로 있을 때 효과가 난다.
// - 사기: 출전할 때 훈련·군량·민심·연승·원정 거리·특기로 정해지고, 전투 중 오르내린다.
// ============================================================
const SKILLS={
  // 전투 · 능동
  // type: sup = 우리 편을 돕는 특기(초록), dis = 적을 어지럽히는 특기(보라), dmg = 적에게 피해를 주는 특기(빨강)
  charge:{name:'돌격',icon:'🐎',kind:'battle',active:true,type:'sup',cd:35,desc:'장수 분대가 6초 동안 빨라지고 칼끝이 매서워지며 사기가 오른다.'},
  roar:{name:'호령',icon:'📯',kind:'battle',active:true,type:'sup',cd:45,desc:'넓은 범위의 분대 사기를 크게 올리고 무너진 분대를 다시 모은다.'},
  fireplot:{name:'화계',icon:'🔥',kind:'battle',active:true,type:'dmg',cd:40,aim:true,range:900,desc:'지정한 적 분대가 있는 곳에 불을 지른다. 비 오는 날에는 쓸 수 없다.'},
  confuse:{name:'혼란',icon:'🌀',kind:'battle',active:true,type:'dis',cd:35,aim:true,range:900,desc:'고른 적 분대를 5초 동안 갈팡질팡하게 하고 사기를 크게 깎는다.'},
  rumor:{name:'허보',icon:'📜',kind:'battle',active:true,type:'dis',cd:60,desc:'거짓 소식을 퍼뜨려 적 전군의 사기를 떨어뜨린다.'},
  volley:{name:'일제사격',icon:'🎯',kind:'battle',active:true,type:'sup',cd:40,desc:'우리 궁병 모두가 곧바로 활을 쏘고, 5초 동안 화살 위력이 30% 오른다.'},
  taunt:{name:'도발',icon:'😤',kind:'battle',active:true,type:'dis',cd:40,aim:true,range:700,desc:'고른 적 분대가 6초 동안 다른 명령을 듣지 않고 이 장수에게 달려든다.'},
  firstaid:{name:'응급',icon:'🩹',kind:'battle',active:true,type:'sup',cd:50,desc:'주변 분대 병사들의 상처를 싸매어 체력을 30% 되찾게 한다.'},
  guard:{name:'방벽',icon:'🧱',kind:'battle',active:true,type:'sup',cd:45,desc:'주변 우리 분대가 8초 동안 받는 피해가 40% 줄어든다.'},
  wardrum:{name:'진군고',icon:'🥁',kind:'battle',active:true,type:'sup',cd:45,desc:'북을 울려 주변 우리 분대가 8초 동안 25% 빨라지고 15% 세게 친다.'},
  fear:{name:'공포',icon:'👻',kind:'battle',active:true,type:'dis',cd:40,aim:true,range:800,desc:'고른 적 분대를 겁에 질리게 해 6초 동안 걸음이 느려지고 사기가 크게 꺾인다.'},
  arrowrain:{name:'화살비',icon:'🌧',kind:'battle',active:true,type:'dmg',cd:40,aim:true,range:900,desc:'고른 적 분대 위로 화살을 비처럼 퍼부어 큰 피해를 준다.'},
  rockfall:{name:'낙석',icon:'🪨',kind:'battle',active:true,type:'dmg',cd:50,aim:true,range:800,desc:'바위를 굴려 고른 적 분대를 덮친다. 큰 피해를 주고 병사들을 넘어뜨린다.'},
  // 전투 · 수동
  inspire:{name:'고무',icon:'🥁',kind:'battle',desc:'함께 출전하면 우리 군 처음 사기 +8, 격려를 더 자주 쓸 수 있다.'},
  iron:{name:'철벽',icon:'🛡',kind:'battle',desc:'장수 분대가 덜 다치고 사기가 잘 꺾이지 않는다.'},
  archery:{name:'궁술',icon:'🏹',kind:'battle',desc:'우리 궁병의 사거리와 화살 피해가 15% 늘어난다.'},
  horse:{name:'기마',icon:'🐴',kind:'battle',desc:'우리 기병이 10% 빨라지고 돌격 위력이 20% 오른다.'},
  hero:{name:'일기당천',icon:'⚔',kind:'battle',desc:'장수 본인이 매우 강하고, 적을 벨 때마다 주변 적의 사기가 꺾인다.'},
  siegeAtk:{name:'공성',icon:'🪨',kind:'battle',desc:'성벽·성문을 치는 힘이 40% 늘고, 공성전에서 우리 사기 +5.'},
  siegeDef:{name:'수성',icon:'🏯',kind:'battle',desc:'성을 지킬 때 성벽이 25% 더 단단해지고 수비군 사기 +10.'},
  navy:{name:'수군',icon:'⛵',kind:'battle',desc:'강을 건널 때 불리함이 줄고 우리 배가 25% 강해진다.'},
  ambush:{name:'매복',icon:'🌲',kind:'battle',desc:'숲이나 산에서 싸우면 적의 처음 사기 -10.'},
  foresight:{name:'신산',icon:'🔮',kind:'battle',desc:'적의 화계·혼란·허보를 절반쯤 간파하고, 우리 계략을 30% 더 자주 쓴다.'},
  tactics:{name:'진법',icon:'🔰',kind:'battle',desc:'방진을 짠 우리 분대가 25% 덜 다치고, 쐐기진 분대는 15% 더 세게 친다.'},
  pursuit:{name:'추격',icon:'🏇',kind:'battle',desc:'달아나는 적을 칠 때 피해가 50% 늘어난다.'},
  // 내정
  // 내정 특기: 그 일을 맡으면 효과가 크게 늘고(mul), 태수로 있으면 그 고을에 늘 보탬이 된다
  farm:{name:'농정',icon:'🌾',kind:'civil',cmd:['develop'],mul:1.6,desc:'개간 효과 +60%. 태수로 있으면 그 고을 가을 수확 +10%.'},
  trade:{name:'상재',icon:'💰',kind:'civil',cmd:['commerce','trade'],mul:1.6,desc:'상업 진흥·교역선 효과 +60%. 태수로 있으면 그 고을 세금 +10%.'},
  build:{name:'축성',icon:'🧱',kind:'civil',cmd:['repair','rebuild'],mul:1.6,desc:'성벽 보수·복구 효과 +60%.'},
  drill:{name:'훈련',icon:'🎯',kind:'civil',cmd:['train','forge','drill'],mul:1.6,desc:'훈련·무기 정비·부대 훈련 효과 +60%. 태수로 있으면 그 고을 훈련도가 매달 1 오른다.'},
  virtue:{name:'인덕',icon:'🌸',kind:'civil',cmd:['relief','ceremony'],mul:1.6,desc:'구휼·법회 효과 +60%. 태수로 있으면 그 고을 민심이 매달 1 오른다.'},
  irrigate:{name:'수리',icon:'💧',kind:'civil',cmd:['develop'],mul:1.4,desc:'물길을 내는 솜씨. 개간 효과 +40%. 태수로 있으면 수확 +10%, 농업이 매달 조금씩 오르고 가뭄·홍수 피해가 줄어든다.'},
  market:{name:'시전',icon:'🏪',kind:'civil',cmd:['commerce'],mul:1.4,desc:'장터를 꾸리는 솜씨. 상업 진흥 효과 +40%. 태수로 있으면 세금 +5%, 상업이 매달 조금씩 오른다.'},
  levy:{name:'모병',icon:'📣',kind:'civil',cmd:['recruit'],desc:'징병 비용 −25%, 한 번에 더 많이 모아도 행동력이 덜 든다(800명까지 1). 태수로 있으면 징병 가능 인구 +20%.'},
  logistics:{name:'병참',icon:'🍚',kind:'civil',desc:'출정한 군대에 있으면 군량이 25% 덜 든다. 태수로 있으면 그 고을 급료 −15%.'},
  discipline:{name:'엄정',icon:'⚖',kind:'civil',cmd:['patrol'],mul:1.6,desc:'순찰 효과 +60%. 태수로 있으면 치안이 매달 1 오르고 적이 잠입하기 어렵다.'},
  taxman:{name:'세무',icon:'🧾',kind:'civil',desc:'태수로 있으면 그 고을 세금 +12% (다만 민심이 조금씩 떨어진다).'},
  craft:{name:'공예',icon:'🛠',kind:'civil',cmd:['engine','ship'],desc:'병기·함선을 만들 때 비용 −20%, 한 번에 두 대가 나올 가능성 +35%.'},
  medic:{name:'의술',icon:'🌿',kind:'civil',cmd:['heal'],mul:1.4,desc:'치료 효과가 크고, 같은 고을의 다치거나 병든 인물이 더 빨리 낫는다.'},
  talent:{name:'인재안',icon:'👁',kind:'civil',cmd:['search'],mul:1.4,desc:'인재 탐색이 더 잘 된다.'},
  spy:{name:'첩보',icon:'🕵',kind:'civil',desc:'첩보·내통·회유 성공률 +15%, 잘 들키지 않는다.'},
  envoy:{name:'외교',icon:'🤝',kind:'civil',desc:'나라에 있으면 정전·동맹 제안이 더 잘 받아들여진다.'}
};
// 역사 인물의 특기 (왕은 역사 이름으로 찾는다)
const SKILL_BY_NAME={
  '광개토왕':['horse','inspire'],'장수왕':['virtue','envoy'],'근초고왕':['navy','inspire'],'진흥왕':['inspire','virtue'],'성왕':['envoy','virtue'],
  '무령왕':['virtue','build'],'태조왕':['horse','build'],'수로왕':['trade','virtue'],'모용수':['horse','charge'],'의자왕':['charge'],'무열왕':['envoy','spy'],
  '보장왕':['virtue'],'당 고종':['envoy'],'지증왕':['farm','build'],'문자명왕':['envoy'],'고국원왕':['siegeDef'],'개로왕':['build'],'아신왕':['archery'],
  '김유신':['roar','charge'],'계백':['hero','iron'],'연개소문':['hero','roar'],'이사부':['navy','rumor'],'거칠부':['spy','talent'],'김무력':['charge','horse'],
  '사다함':['charge'],'관창':['inspire'],'부여창':['charge'],'근구수':['charge','horse'],'막고해':['ambush'],'고흥':['talent','envoy'],
  '재증걸루':['siegeAtk'],'고이만년':['siegeAtk'],'문주':['envoy','build'],'목협만치':['spy'],'성충':['foresight','envoy'],'흥수':['foresight'],
  '김인문':['envoy','spy'],'김흠순':['inspire'],'연남생':['iron'],'소정방':['charge','navy']
};
// 능력치에 맞는 특기를 고른다 (같은 인물은 늘 같은 결과)
function rollSkills(o,learn){
  const s=o.stats||{},st=k=>s[k]||50;let seed=(o.id||1)*9301+String(o.name||'').split('').reduce((a,c)=>a+c.charCodeAt(0),0)*49297;
  const rand=learn?Math.random:()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const w={};const add=(k,v)=>{w[k]=(w[k]||0)+Math.max(0,v)+(learn?1.5:0);};
  const gen=o.role!=='책사';
  add('hero',(st('war')-78)*3);add('charge',(st('war')-62)*1.2+(gen?6:0));add('iron',(st('lead')-60)+(gen?4:0));add('roar',(st('lead')-76)*2);
  add('inspire',(st('cha')-66)*1.3);add('archery',gen?12:3);add('horse',gen?(st('war')-55):0);add('siegeAtk',gen?(st('lead')-58)*.7:0);add('siegeDef',(st('lead')-58)*.7);
  add('navy',gen?8:2);add('ambush',(st('int')-60)*.8);
  add('volley',gen?(st('lead')-58)*.5+4:2);add('taunt',gen?(st('war')-66)*.9:0);add('firstaid',(st('int')-60)*.5+(gen?0:5));add('tactics',(st('lead')-64)*.8+(st('int')-64)*.4);add('pursuit',gen?(st('war')-60)*.6:0);
  add('guard',(st('lead')-66)*.9+(gen?3:0));add('wardrum',(st('lead')-62)*.6+(st('cha')-62)*.5);add('fear',(st('int')-68)*.9+(st('war')-80)*.6);add('arrowrain',gen?(st('lead')-64)*.7:(st('int')-70)*.5);add('rockfall',(st('int')-66)*.7+(gen?2:0));
  add('fireplot',(st('int')-70)*1.6);add('confuse',(st('int')-70)*1.4);add('rumor',(st('int')-66)*.9);add('foresight',(st('int')-80)*2);
  // 내정 특기는 능력치와 상관없는 타고난 특성: 여기(전투·계략 특기 뽑기)에서는 빼고 아래 rollCivil에서 따로 정한다
  add('spy',(st('int')-66)*.8);add('envoy',(st('pol')-66)*.6+(st('cha')-66)*.4);
  if(learn)for(const k of CIVIL_TRAITS)add(k,4);
  const pickOne=()=>{const ks=Object.keys(w).filter(k=>w[k]>0);const tot=ks.reduce((a,k)=>a+w[k],0);if(!tot)return gen?'charge':'farm';let x=rand()*tot;for(const k of ks){x-=w[k];if(x<=0)return k;}return ks[ks.length-1];};
  // 배울 거리: 아직 없는 특기 가운데 learn개 (능력에 맞는 것이 더 잘 나온다)
  if(learn){for(const k of o.skills||[])delete w[k];const out=[];for(let i=0;i<learn;i++){const k=pickOne();if(!w[k])break;out.push(k);delete w[k];}return out;}
  const out=[pickOne()];delete w[out[0]];
  const top=Math.max(st('lead'),st('war'),st('int'),st('pol'),st('cha'));
  if(o.famous||o.king||top>=88||(top>=78&&rand()<.45)){const k=pickOne();if(!out.includes(k))out.push(k);}
  for(const k of rollCivil(o,rand))if(!out.includes(k))out.push(k);
  return out;
}
// 내정 특성: 정치가 높다고 붙는 것이 아니라 사람마다 타고난다 (정치가 낮은 장수도 농사꾼 기질이 있을 수 있다)
// 대개 하나, 가끔 둘, 셋 중 하나쯤은 없다. 책사는 조금 더 잘 붙는다.
const CIVIL_TRAITS=['farm','trade','build','drill','virtue','irrigate','market','levy','logistics','discipline','taxman','craft','medic','talent'];
function rollCivil(o,rand){rand=rand||Math.random;const p=o.role==='책사'?.85:.68,out=[];if(rand()<p){const pool=CIVIL_TRAITS.slice();
  out.push(pool.splice(Math.floor(rand()*pool.length),1)[0]);if(rand()<.22)out.push(pool.splice(Math.floor(rand()*pool.length),1)[0]);}return out;}
const isCivil=k=>CIVIL_TRAITS.includes(k);
// 익힌 특기
function skillsOf(o){if(!o)return [];if(!o.skills){const named=SKILL_BY_NAME[o.historicalName]||SKILL_BY_NAME[o.name];o.skills=(named||rollSkills(o)).slice();if(!named)o.civRolled=true;}
  // 역사 인물·예전 판의 인물: 내정 특성이 없으면 한 번만 정해 준다 (같은 인물은 늘 같은 결과)
  if(!o.civRolled){o.civRolled=true;if(!o.skills.some(isCivil)){let seed=(o.id||1)*7919+31;const r=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};for(const k of rollCivil(o,r))if(!o.skills.includes(k)&&o.skills.length<SKILL_MAX)o.skills.push(k);}}
  return o.skills;}
// 쓸 수 있는 특기 = 익힌 것 + 지닌 소지품이 주는 것
function effSkills(o){const a=skillsOf(o).slice();for(const id of o&&o.items||[]){const it=ITEMS[id];if(it&&it.skill&&!a.includes(it.skill))a.push(it.skill);}return a;}
const hasSkill=(o,k)=>!!o&&effSkills(o).includes(k);
const SKILL_TYPE={sup:'지원',dis:'방해',dmg:'타격'};
const skillTag=(k,from)=>{const s=SKILLS[k];return s?`<span class="skill-tag ${s.kind}${s.active?' act t-'+s.type:''}" title="${s.name}${s.active?' (전투 중 단추로 사용)':''}: ${s.desc}${from?' — '+from:''}">${s.icon} ${s.name}${from?' ✦':''}</span>`:'';};
// 내정 명령에 맞는 특기가 있으면 효과 +40%
let CMD_MUL=1;
// 그 일에 맞는 내정 특기가 여럿이면 곱한다 (농정+수리 개간 = ×1.6×1.4)
function cmdSkillMul(off,key){let m=1;for(const k of effSkills(off)){const s=SKILLS[k];if(s&&s.kind==='civil'&&s.mul&&(s.cmd||[]).includes(key))m*=s.mul;}return m;}
// 고을 태수가 그 특기를 가졌는가 (태수가 그 고을에 있어야 한다)
function govSkill(r,k){const g=r&&r.governor?OFF(r.governor):null;return !!(g&&g.status==='active'&&g.nation===r.owner&&g.location===r.id&&hasSkill(g,k));}
// 태수 특기의 달마다 효과
function govMonthly(){for(const r of G.regions){if(!r.governor)continue;
  if(govSkill(r,'drill'))r.train=Math.min(100,r.train+1);if(govSkill(r,'discipline'))r.order=Math.min(100,r.order+1);
  if(govSkill(r,'irrigate'))r.agri=Math.min(Math.max(r.agri,agriCap(r)),r.agri+.3);if(govSkill(r,'market'))r.comm=Math.min(Math.max(r.comm,commCap(r)),r.comm+.3);if(govSkill(r,'taxman'))r.loyalty=Math.max(0,r.loyalty-.25);}}

// ---------- 육성: 능력(통솔·무력·지략·정치·매력)마다 경험과 레벨이 따로 있다 ----------
// 인물.xp = {능력:경험} · 인물.slv = {능력:레벨}. 한 일에 맞는 능력의 경험이 오른다
const LV_MAX=10,SKILL_MAX=7,STAT_KEYS=['lead','war','int','pol','cha'];
const lvNeed=lv=>5*lv*(lv+1);// 2레벨 10, 3레벨 30, 4레벨 60, 5레벨 100 …
const LV_SKILL=[3,6,9];/* 능력마다 이 레벨에 그 능력의 특기를 하나 배운다 (모두 합해 최대 7개) */
const lvOfExp=x=>{let lv=1;while(lv<LV_MAX&&x>=lvNeed(lv))lv++;return lv;};
const EXP_MAIN={'장군':['lead','war'],'책사':['int','pol'],'왕':['lead','pol','cha']};// 어느 능력인지 정해지지 않은 일
const expFight=o=>o.role==='책사'?['int','lead']:['war','lead'];// 싸움
function xpOf(o){if(!o.xp){o.xp={};for(const k of STAT_KEYS)o.xp[k]=0;
    // 옛 저장: 하나로 쌓은 경험을 역할에 맞게 나누고, 그만큼의 레벨은 이미 받은 것으로 친다
    const old=o.exp||0,w={'장군':{lead:.4,war:.4,cha:.2},'책사':{int:.5,pol:.3,cha:.2},'왕':{lead:.4,pol:.3,cha:.3}}[o.role]||{lead:.5,war:.5};if(old)for(const k in w)o.xp[k]=old*w[k];delete o.exp;delete o.lv;}
  if(!o.slv){o.slv={};for(const k of STAT_KEYS)o.slv[k]=lvOfExp(o.xp[k]||0);}return o.xp;}
const statLv=(o,k)=>lvOfExp(xpOf(o)[k]||0);
const topStat=o=>STAT_KEYS.reduce((a,k)=>(xpOf(o)[k]||0)>(o.xp[a]||0)?k:a,STAT_KEYS.reduce((a,k)=>o.stats[k]>o.stats[a]?k:a));
const levelOf=o=>Math.max(...STAT_KEYS.map(k=>statLv(o,k)));// 가장 높은 능력의 레벨
// 경험 얻기. k: 능력 하나 또는 여럿(나눠 가짐). 없으면 역할의 주된 능력
function gainExp(o,n,k){if(!o||o.status!=='active')return;const x=xpOf(o),ks=k?[].concat(k):EXP_MAIN[o.role]||EXP_MAIN['장군'];for(const s of ks)x[s]=(x[s]||0)+n/ks.length;checkLevel(o);}
// 능력마다 배울 수 있는 특기
const STAT_SKILL={lead:['iron','roar','volley','tactics','guard','wardrum','siegeAtk','siegeDef','navy','archery','drill','logistics','build','levy'],war:['charge','hero','horse','taunt','pursuit','fear','archery','siegeAtk','arrowrain','discipline'],
  int:['fireplot','confuse','rumor','foresight','ambush','rockfall','firstaid','medic','craft','spy'],pol:['farm','trade','irrigate','market','taxman','discipline','build','logistics','craft'],cha:['inspire','roar','wardrum','virtue','envoy','talent','levy','market','taunt']};
function growSkills(o,stat,n=3){const have=skillsOf(o),pool=(STAT_SKILL[stat]||[]).filter(k=>SKILLS[k]&&!have.includes(k)),out=[];while(out.length<n&&pool.length)out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  if(out.length<n)for(const k of rollSkills(o,n))if(out.length<n&&!out.includes(k)&&!have.includes(k))out.push(k);return out;}
function checkLevel(o){xpOf(o);const mine=o.nation===G.player;
  for(const k of STAT_KEYS){const to=statLv(o,k);while((o.slv[k]||1)<to){o.slv[k]=(o.slv[k]||1)+1;const lv=o.slv[k],b=o.stats[k],g=Math.random()<.4?2:1;o.stats[k]=Math.min(100,b+g);let sk=false;
      if(LV_SKILL.includes(lv)&&skillsOf(o).length+(o.skillPick?1:0)+(o.skillQ||[]).length<SKILL_MAX){sk=true;
        if(!mine){const a=growSkills(o,k,1);if(a.length)o.skills.push(a[0]);}else if(o.skillPick)(o.skillQ=o.skillQ||[]).push(k);else{const a=growSkills(o,k);if(a.length)o.skillPick=a;else sk=false;}}
      if(mine)logMsg(`${o.name}의 ${cJo(STAT_NAMES[k],'이','가')} Lv ${lv}${lv===3||lv===6?'이':lv===10?'이':'가'} 되었다 (${STAT_NAMES[k]} ${b} → ${o.stats[k]})${sk?' — 새 특기를 고를 수 있다!':''}`,o.id===G.me||sk?'big':'');}}}
function learnSkill(oId,k){const o=OFF(oId);if(!o||!o.skillPick||!o.skillPick.includes(k))return {ok:false,msg:'배울 수 없습니다'};
  skillsOf(o).push(k);o.skillPick=null;while(!o.skillPick&&(o.skillQ||[]).length){const a=growSkills(o,o.skillQ.shift());if(a.length&&skillsOf(o).length<SKILL_MAX)o.skillPick=a;}
  return {ok:true,msg:`${o.name}이(가) 새 특기 「${SKILLS[k].icon} ${SKILLS[k].name}」을(를) 익혔다!`};}

// ---------- 소지품: 무기·갑옷·말·책·보물 ----------
// stats: 능력치 더하기 · skill: 지니고 있으면 쓸 수 있는 특기 · likes: 이 역할이 받으면 더 기뻐한다
const ITEMS={
  ringsword:{name:'환두대도',icon:'🗡',kind:'무기',price:400,stats:{war:5},likes:'장군',desc:'고리자루 큰 칼. 장수들이 탐내는 칼.'},
  goldsword:{name:'금장 환두대도',icon:'⚔',kind:'무기',price:900,stats:{war:8,cha:2},likes:'장군',desc:'금실로 감은 고리자루 큰 칼. 왕이 공신에게 내리던 칼.'},
  spear:{name:'철창',icon:'🔱',kind:'무기',price:350,stats:{war:4,lead:1},likes:'장군',desc:'날이 긴 쇠창.'},
  bow:{name:'각궁',icon:'🏹',kind:'무기',price:500,stats:{war:3},skill:'archery',likes:'장군',desc:'쇠뿔로 만든 센 활. 지니면 궁술 특기.'},
  armor:{name:'찰갑',icon:'🛡',kind:'갑옷',price:600,stats:{lead:3},skill:'iron',likes:'장군',desc:'쇳조각을 엮은 갑옷. 지니면 철벽 특기.'},
  helmet:{name:'종장판 투구',icon:'⛑',kind:'갑옷',price:300,stats:{lead:2,war:1},likes:'장군',desc:'세로 철판을 이어 붙인 투구.'},
  horse:{name:'천리마',icon:'🐎',kind:'말',price:800,stats:{lead:3,war:2},skill:'horse',likes:'장군',desc:'하루에 천 리를 달린다는 말. 지니면 기마 특기.'},
  horsearmor:{name:'말갑옷',icon:'🐴',kind:'말',price:550,stats:{lead:2},skill:'charge',likes:'장군',desc:'말까지 쇠로 감싼 개마. 지니면 돌격 특기.'},
  artofwar:{name:'병법서',icon:'📘',kind:'책',price:500,stats:{lead:3,int:3},likes:'책사',desc:'옛 병법을 적은 책.'},
  starmap:{name:'천문도',icon:'🌌',kind:'책',price:700,stats:{int:4},skill:'foresight',likes:'책사',desc:'별자리를 새긴 그림. 지니면 신산 특기.'},
  geography:{name:'지리지',icon:'🗺',kind:'책',price:450,stats:{int:2},skill:'ambush',likes:'책사',desc:'산천과 길을 적은 책. 지니면 매복 특기.'},
  medbook:{name:'의방서',icon:'🌿',kind:'책',price:350,stats:{int:2},skill:'medic',likes:'책사',desc:'약초와 침술을 적은 책. 지니면 의술 특기.'},
  history:{name:'역사서',icon:'📜',kind:'책',price:400,stats:{pol:4,int:1},likes:'책사',desc:'나라의 내력을 적은 책.'},
  crown:{name:'금관',icon:'👑',kind:'보물',price:1500,stats:{cha:8,pol:2},desc:'나뭇가지·사슴뿔 모양 장식이 달린 금관.'},
  belt:{name:'금제 허리띠',icon:'🎗',kind:'보물',price:700,stats:{cha:5},desc:'금 드리개가 달린 허리띠.'},
  earring:{name:'금귀걸이',icon:'💛',kind:'보물',price:300,stats:{cha:3},desc:'굵은고리 금귀걸이.'},
  mirror:{name:'청동거울',icon:'🪞',kind:'보물',price:450,stats:{pol:4},desc:'잔무늬를 새긴 거울.'},
  incense:{name:'금동 향로',icon:'🏺',kind:'보물',price:1100,stats:{cha:4,pol:4},skill:'virtue',desc:'용과 봉황을 새긴 향로. 지니면 인덕 특기.'},
  sevensword:{name:'칠지도',icon:'🌳',kind:'보물',price:1800,stats:{lead:3,cha:6},skill:'envoy',desc:'가지가 일곱인 칼. 나라 사이의 예물. 지니면 외교 특기.'},
  jadeflute:{name:'옥피리',icon:'🎶',kind:'보물',price:900,stats:{cha:5},skill:'inspire',desc:'불면 마음이 가라앉는다는 피리. 지니면 고무 특기.'},
  // 고을 특산 — 그 고을 시장에서 주로 나온다
  maekgung:{name:'맥궁',icon:'🏹',kind:'무기',price:650,stats:{war:4,lead:1},skill:'archery',likes:'장군',special:1,desc:'북방 맥족이 만든 짧고 센 활. 지니면 궁술 특기.'},
  gwahama:{name:'과하마',icon:'🐎',kind:'말',price:500,stats:{lead:2,war:1},likes:'장군',special:1,desc:'과일나무 밑으로도 지나간다는 작고 날랜 말.'},
  falcon:{name:'해동청',icon:'🦅',kind:'보물',price:600,stats:{cha:3,war:1},special:1,desc:'북녘 산에서 잡은 송골매. 귀인들이 탐낸다.'},
  myeonggwang:{name:'명광개',icon:'🛡',kind:'갑옷',price:1000,stats:{lead:4,war:1},skill:'iron',likes:'장군',special:1,desc:'금빛 옻칠을 한 갑옷. 햇빛에 번쩍인다. 지니면 철벽 특기.'},
  glasscup:{name:'유리잔',icon:'🍷',kind:'보물',price:800,stats:{cha:5},special:1,desc:'먼 서역에서 바닷길로 건너온 푸른 유리잔.'},
  pearl:{name:'진주 목걸이',icon:'📿',kind:'보물',price:500,stats:{cha:3,pol:1},special:1,desc:'남쪽 바다에서 캔 진주를 꿴 목걸이.'},
  farmbronze:{name:'농경문 청동기',icon:'🔔',kind:'보물',price:550,stats:{pol:3},skill:'farm',likes:'책사',special:1,desc:'밭 가는 사람을 새긴 청동기. 지니면 개간 특기.'},
  ironingot:{name:'덩이쇠 묶음',icon:'⛓',kind:'보물',price:450,stats:{pol:2,lead:1},skill:'drill',special:1,desc:'가야의 쇳덩이. 돈처럼 쓰이고 무기도 만든다. 지니면 훈련 특기.'}
};
// 고을 경제에 따라 시장에 잘 나오는 물건
const SHOP_SPECIAL={
  군수:['spear','helmet','bow','artofwar','geography'],
  철생산:['ironingot','ringsword','spear','armor','helmet','horsearmor','goldsword'],
  수공업:['myeonggwang','incense','mirror','goldsword','belt','jadeflute'],
  상업:['glasscup','belt','earring','mirror','history','artofwar'],
  교역:['glasscup','starmap','sevensword','pearl','medbook'],
  목축:['gwahama','horse','horsearmor'],
  수렵:['maekgung','falcon','bow'],
  농업:['farmbronze','medbook','history','earring'],
  수산:['pearl','glasscup','geography']
};
const ITEM_IDS=Object.keys(ITEMS);
const ITEM_HOLD=3;// 한 사람이 지닐 수 있는 수
const itemsOf=o=>o.items||(o.items=[]);
// 보물고는 고을마다 따로 있다 (왕과 그 고을 태수가 관리) · treasury(n)은 도읍 보물고
const vaultOf=r=>{r=typeof r==='object'?r:R(r);if(!r)return [];if(r.vaultOwner===undefined)r.vaultOwner=r.owner;const v=r.vault||(r.vault=[]);const N=G.nations[r.owner];if(N&&N.capital===r.id&&N.items&&N.items.length){v.push(...N.items);N.items=[];}return v;};
const treasury=n=>{const N=G.nations[n],c=capOf(n);if(!c)return N.items||(N.items=[]);const v=vaultOf(c);if(N.items&&N.items.length){v.push(...N.items);N.items=[];}return v;};
const vaultHome=o=>{const r=o&&o.location&&R(o.location);return r&&r.owner===o.nation?r:capOf(o.nation);};// 그 사람이 있는 고을(내 나라 땅이면), 아니면 도읍
const vaultsOf=n=>regionsOf(n).filter(r=>vaultOf(r).length);
// 그 고을의 주인 노릇: 왕, 또는 바로 그 고을의 태수 (머물기만 하는 인물은 아니다)
const isRuler=rid=>{const r=R(rid);return !!(r&&r.owner===G.player&&(isKing()||r.governor===G.me));};
const canVault=isRuler;const NO_VAULT={ok:false,msg:'보물고는 왕과 그 고을 태수만 다룰 수 있습니다'};
function itemBonus(o,k){let s=0;for(const id of o&&o.items||[]){const it=ITEMS[id];if(it&&it.stats&&it.stats[k])s+=it.stats[k];}return s;}
const itemTag=id=>{const it=ITEMS[id];if(!it)return '';const st=itemStatTxt(id);return `<span class="item-tag" title="${it.name} (${it.kind}): ${it.desc}">${it.icon} ${it.name} <small>${st}${it.skill?' · '+SKILLS[it.skill].name:''}</small></span>`;};
// 보물 카드: 큰 아이콘(종류별 바탕색) + 이름·능력치·특기
const ITEM_KIND_COL={보물:'#5d4590',무기:'#7e3426',갑옷:'#3f5468',말:'#6a4c2a',책:'#2c5a48'};
const itemStatTxt=id=>{const it=ITEMS[id];return [...(it.mor?['사기+'+it.mor]:[]),...Object.entries(it.stats||{}).map(([k,v])=>STAT_NAMES[k]+'+'+v)].join(' ');};// 사기: 애장품 (goods.js)
const itemCard=(id,extra='')=>{const it=ITEMS[id];if(!it)return '';return `<div class="item-card"><div class="ic-ico" style="background:${ITEM_KIND_COL[it.kind]||'#555'}">${it.icon}</div><div class="ic-body"><div><b>${it.name}</b> <span class="ic-kind">${it.kind}</span></div><div class="ic-st">${itemStatTxt(id)}${it.skill?` · <span class="ic-sk">${SKILLS[it.skill].icon} ${SKILLS[it.skill].name} 특기</span>`:''}</div>${extra}</div></div>`;};
const itemValue=id=>Math.round((ITEMS[id]?ITEMS[id].price:300)/60);// 친밀·충성 오름 폭의 바탕
function randomItem(maxPrice){const ids=ITEM_IDS.filter(id=>ITEMS[id].price<=(maxPrice||9999)&&!ITEMS[id].special);const w=ids.map(id=>1500/ITEMS[id].price);let x=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<ids.length;i++){x-=w[i];if(x<=0)return ids[i];}return ids[0];}
// 처음: 나라 보물고에 몇 점, 이름난 인물은 하나씩 지니고 시작
const ITEM_BY_NAME={'김유신':['goldsword'],'계백':['ringsword'],'연개소문':['horse'],'광개토왕':['horsearmor'],'근초고왕':['sevensword'],'진흥왕':['crown'],'성충':['history'],'흥수':['starmap'],'소정방':['armor'],'이사부':['geography'],'거칠부':['history'],'모용수':['horse']};
function initItems(){
  for(const n of NATION_IDS){const N=G.nations[n];if(!N||!N.alive)continue;N.items=N.items||[];const k=isMajor(n)?3:1;for(let i=0;i<k;i++)N.items.push(randomItem(900));}
  for(const o of G.officers){const l=ITEM_BY_NAME[o.historicalName]||ITEM_BY_NAME[o.name];if(l)o.items=l.slice();}
}
// ---------- 고을 시장: 고을마다 특산물이 나오고, 석 달마다 물건이 바뀐다 ----------
// 물건 수: 상업이 높고 고을이 클수록 많다 (2~5) · 왕도·번화도시는 귀한 보물도 나온다
function shopSize(r){return clampN(2+(r.comm>=45?1:0)+(r.comm>=75?1:0)+(r.nodeType==='왕도'||r.terrain==='번화도시'?1:0),2,5);}
function shopSpecials(r){const l=(SHOP_SPECIAL[r.economy]||[]).slice();if(r.nodeType==='항구나루'||r.terrain==='강가마을')l.push('glasscup','pearl');if(r.nodeType==='왕도')l.push('crown','belt','goldsword');return [...new Set(l)];}
function rollShop(r){const sp=shopSpecials(r),a=[],n=shopSize(r);let guard=0;
  while(a.length<n&&guard++<50){const id=sp.length&&Math.random()<.7?pick(sp):randomItem();if(!a.includes(id))a.push(id);}
  r.shop=a;r.shopTurn=G.turn||0;return a;}
// 석 달이 지났거나 처음이면 새로 들인다 (필요할 때만 계산)
function shopOf(r){if(!r.shop||(G.turn||0)-(r.shopTurn||0)>=3)rollShop(r);return r.shop;}
const shopPrice=(r,id)=>Math.round(ITEMS[id].price*(shopSpecials(r).includes(id)?.85:1)*(r.comm>=70?.95:1)/10)*10;// 특산물은 싸다
// 시장에서 사기: 그 고을 창고(모자라면 나라) 금전으로 · 왕은 보물고에, 장수·책사는 자기 소지품에
function buyItem(n,id,rid){const N=G.nations[n],it=ITEMS[id],r=R(rid);if(!it||!r||!shopOf(r).includes(id))return {ok:false,msg:'지금 파는 물건이 아닙니다'};
  const price=shopPrice(r,id);const mine=n===G.player&&meOf()&&!meOf().king;/* 내 소지품이 될 물건은 지닌 돈부터 */if(at(r.id,()=>N.gold)+(mine?pkOf():0)<price)return {ok:false,msg:at(r.id,()=>lackMsg('gold'))};// 그 고을 창고 금전으로
  const me=OFF(G.me),toSelf=n===G.player&&me&&!me.king;
  if(toSelf&&itemsOf(me).length>=ITEM_HOLD)return {ok:false,msg:`이미 ${ITEM_HOLD}가지를 지니고 있습니다. 보물고에 반납하거나 선물한 뒤 사세요`};
  at(r.id,()=>{N.gold-=toSelf?pkTake(price):price;});buyTax(r,price);r.shop=r.shop.filter(x=>x!==id);
  if(toSelf){me.items.push(id);return {ok:true,msg:`${r.displayName} 시장에서 ${it.icon} ${it.name}을(를) 샀다 (금전 ${price}). 내 소지품에 넣었다.`};}
  vaultOf(r).push(id);return {ok:true,msg:`${r.displayName} 시장에서 ${it.icon} ${cJo(it.name,'을','를')} 사서 ${r.displayName} 보물고에 넣었다 (금전 ${price}).`};}
// 팔기: 시장은 산 값의 절반 남짓에 사 간다 (상업이 클수록, 그 고을 특산물이 아닐수록 더 쳐 준다)
function sellPrice(r,id){const it=ITEMS[id];if(!it||!r)return 0;return Math.max(10,Math.round(it.price*clampN(.45+(r.comm||0)/400,.45,.7)*(shopSpecials(r).includes(id)?.8:1)/10)*10);}
function soldToShop(r,id){shopOf(r);if(!r.shop.includes(id))r.shop.push(id);}// 판 물건은 그 시장에 나온다 (도로 살 수 있다)
// 보물고 물건 팔기: 그 고을 시장 값으로 그 고을 창고에
function sellTreasure(n,id,rid){if(n===G.player&&!canVault(rid!=null?rid:(capOf(n)||{}).id))return NO_VAULT;const cap=rid!=null?R(rid):capOf(n),T=cap?vaultOf(cap):treasury(n),i=T.indexOf(id),it=ITEMS[id];if(i<0||!it)return {ok:false,msg:'보물고에 없는 물건'};if(!cap)return {ok:false,msg:'고을이 없어 팔 수 없습니다'};
  const p=sellPrice(cap,id);T.splice(i,1);at(cap.id,()=>{G.nations[n].gold+=p;});soldToShop(cap,id);
  return {ok:true,msg:`${cap.displayName} 보물고의 ${it.icon} ${cJo(it.name,'을','를')} 시장에 팔았다 (금전 +${p}).`};}
// 보물고끼리 옮기기
function moveVault(id,from,to){if(!canVault(from))return NO_VAULT;const a=vaultOf(from),b=vaultOf(to),i=a.indexOf(id);if(i<0||!R(to))return {ok:false,msg:'옮길 수 없습니다'};a.splice(i,1);b.push(id);return {ok:true,msg:`${ITEMS[id].icon} ${cJo(ITEMS[id].name,'을','를')} ${R(from).displayName}에서 ${wRo(R(to).displayName)} 옮겼다.`};}
// 지닌 물건 팔기: 그 사람이 있는 고을 시장에서 · 값은 판 사람이 지닌다 (방랑군은 무리 금전)
function sellOwn(oId,id,rid){const o=OFF(oId),r=R(rid),it=ITEMS[id];if(!o||!r||!it)return {ok:false,msg:'팔 수 없습니다'};const i=(o.items||[]).indexOf(id);if(i<0)return {ok:false,msg:'지니고 있지 않은 물건'};
  if(o.location!==r.id)return {ok:false,msg:'그 고을에 가 있어야 팔 수 있습니다'};const n=o.nation,p=sellPrice(r,id);o.items.splice(i,1);if(G.nations[n]&&G.nations[n].wander)G.nations[n].gold+=p;else o.pk=pkOf(o)+p;soldToShop(r,id);
  return {ok:true,msg:`${cJo(o.name,'이','가')} ${r.displayName} 시장에서 ${it.icon} ${cJo(it.name,'을','를')} 팔았다 (금전 +${p}).`};}
// 하사: 왕이 보물고의 물건을 신하에게 내린다 — 충성이 크게 오른다
function bestowItem(n,oId,id,rid,byId){if(byId!=null&&byId===G.me&&!canVault(rid!=null?rid:(capOf(n)||{}).id))return NO_VAULT;const o=OFF(oId),T=rid!=null?vaultOf(rid):treasury(n),it=ITEMS[id];const i=T.indexOf(id);const giver=byId!=null?OFF(byId):kingOf(n),gk=!giver||giver.king;
  if(!o||o.status!=='active'||o.nation!==n)return {ok:false,msg:'내릴 수 없는 인물'};if(i<0)return {ok:false,msg:'보물고에 없는 물건'};
  if(itemsOf(o).length>=ITEM_HOLD)return {ok:false,msg:`${o.name}은(는) 이미 ${ITEM_HOLD}가지를 지니고 있습니다`};
  T.splice(i,1);o.items.push(id);const like=it.likes&&it.likes===o.role?1.5:1;const g=Math.round(itemValue(id)*like*rnd(.9,1.1));
  const lg=gk?g:Math.round(g*.6);if(!o.king&&o!==giver)o.loyalty=Math.min(100,o.loyalty+lg);if(giver&&giver!==o)addBond(giver,o,Math.round(g/2));
  if(o.king||o===giver)return {ok:true,msg:`보물고에서 ${it.icon} ${cJo(it.name,'을','를')} 수령했습니다.`};
  return {ok:true,msg:`${o.name}에게 ${it.icon} ${cJo(it.name,'을','를')} 하사했다. 충성 +${lg}${like>1?' (무척 기뻐한다)':''}`};}
// 거두기: 신하에게서 도로 받아 보물고에 — 충성이 떨어진다
function reclaimItem(n,oId,id,rid){const o=OFF(oId);if(!o||o.nation!==n)return {ok:false,msg:'거둘 수 없습니다'};const i=itemsOf(o).indexOf(id);if(i<0)return {ok:false,msg:'지니지 않은 물건'};
  o.items.splice(i,1);(rid!=null?vaultOf(rid):vaultOf(vaultHome(o)||capOf(n))).push(id);const l=Math.round(itemValue(id)*.8)+3;if(!o.king&&o.id!==G.me)o.loyalty=Math.max(0,o.loyalty-l);
  if(o.id===G.me)return {ok:true,msg:`${ITEMS[id].icon} ${cJo(ITEMS[id].name,'을','를')} 보물고에 반납했습니다.`};
  return {ok:true,msg:`${o.name}에게서 ${ITEMS[id].name}을(를) 거두었다.${!o.king&&o.id!==G.me?` 충성 -${l}`:''}`};}
// 선물: 내가 지닌 물건을 직접 만나서 준다 — 친밀이 크게 오르고, 같은 나라면 충성도 오른다
function giveItem(meId,oId,id){const me=OFF(meId),o=OFF(oId);const err=meetCheck(me,o);if(err)return {ok:false,msg:err};
  const i=itemsOf(me).indexOf(id);if(i<0)return {ok:false,msg:'지니지 않은 물건'};if(itemsOf(o).length>=ITEM_HOLD)return {ok:false,msg:`${o.name}은(는) 더 지닐 수 없습니다`};
  me.items.splice(i,1);o.items.push(id);const it=ITEMS[id];const like=it.likes&&it.likes===o.role?1.5:1;const g=Math.round(itemValue(id)*1.4*like*rnd(.9,1.1));
  addBond(me,o,g);if(o.nation===me.nation&&!o.king)o.loyalty=Math.min(100,o.loyalty+g/3);
  return {ok:true,msg:`${o.name}에게 ${it.icon} ${it.name}을(를) 주었다. 친밀 +${g}${like>1?' — 무척 기뻐한다!':''}`};}
// 내 물건을 보물고에 넣기 / 보물고에서 가져가기(왕이 아니면 하사를 받아야 한다)
function depositItem(meId,id){const me=OFF(meId);const i=itemsOf(me).indexOf(id);if(i<0)return {ok:false,msg:'지니지 않은 물건'};const vr=vaultHome(me);me.items.splice(i,1);(vr?vaultOf(vr):treasury(me.nation)).push(id);
  if(!me.king){const k=kingOf(me.nation);if(k)addBond(me,k,Math.round(itemValue(id)/2));addMerit(me,Math.round(itemValue(id)/4));}
  return {ok:true,msg:`${cJo(ITEMS[id].name,'을','를')} ${vr?vr.displayName:'나라'} 보물고에 반납했습니다.`};}
// 매달: 컴퓨터 나라는 가끔 자기 고을 시장에서 보물을 사고, 충성 낮은 신하에게 내린다 · 죽은 이의 소지품은 나라로
function itemsMonthly(){
  for(const n of turnNations()){const N=G.nations[n];if(!N||!N.alive||n===G.player||n==='중립'||N.gold<2500||Math.random()>.08)continue;
    const rs=regionsOf(n);if(!rs.length)continue;const r=pick(rs);const l=shopOf(r).filter(id=>shopPrice(r,id)<=N.gold*.25);
    if(l.length){const id=pick(l);at(r.id,()=>{N.gold-=shopPrice(r,id);});r.shop=r.shop.filter(x=>x!==id);vaultOf(r).push(id);}}
  if(worldPass())for(const o of G.officers){if(!o.items||!o.items.length)continue;
    if(o.status==='dead'){const N=G.nations[o.nation],vr=N&&N.alive?vaultHome(o):null;if(vr)vaultOf(vr).push(...o.items);o.items=[];}}
  // 고을이 넘어가면 그 보물고도 함께 넘어간다
  if(worldPass())for(const r of G.regions){if(!r.vault||!r.vault.length){r.vaultOwner=r.owner;continue;}if(r.vaultOwner!==r.owner){const was=r.vaultOwner;r.vaultOwner=r.owner;
    if(isHuman(r.owner))logTo(r.owner,`${cJo(r.displayName,'을','를')} 차지하며 그 보물고의 ${r.vault.length}점(${r.vault.slice(0,4).map(i=>ITEMS[i].name).join('·')})을 손에 넣었다.`,'big');else if(isHuman(was))logTo(was,`${cJo(r.displayName,'이','가')} 넘어가며 그 보물고의 ${r.vault.length}점을 잃었다.`,'event');}}
  for(const n of turnNations()){const N=G.nations[n];if(!N||!N.alive||n===G.player&&G.role==='king')continue;const vs=vaultsOf(n);if(!vs.length||Math.random()>.3)continue;const vr=pick(vs),T=vaultOf(vr);
    const low=officersOf(n).filter(o=>!o.king&&o.id!==G.me&&itemsOf(o).length<ITEM_HOLD).sort((a,b)=>a.loyalty-b.loyalty)[0];
    if(low&&low.loyalty<75){const id=T[0];const r=bestowItem(n,low.id,id,vr.id);if(r.ok&&(n===G.player||low.id===G.me))logMsg(`${kingOf(n)?kingOf(n).name:n}이(가) ${r.msg}`,low.id===G.me?'big':'');}}
  // 가끔 나라 땅에서 보물이 나온다
  if(worldPass()&&Math.random()<.06){const n=pick(NATION_IDS.filter(x=>G.nations[x].alive&&x!=='중립'));if(n&&regionsOf(n).length){const id=randomItem(1200),vr=pick(regionsOf(n));vaultOf(vr).push(id);if(isHuman(n))logTo(n,`${vr.displayName} 땅에서 ${ITEMS[id].icon} ${ITEMS[id].name}이(가) 출토되어 그 고을 보물고에 들어왔다.`,'big');}}
}
// 나라 안에 그 특기를 가진 인물이 있는지 (외교)
const nationSkill=(n,k)=>G.officers.some(o=>o.status==='active'&&o.nation===n&&hasSkill(o,k));
// 매달: 인덕 태수는 민심을, 의술 인물은 같은 고을 사람을 돌본다
function skillsMonthly(){
  for(const o of turnOfficers())if(o.status==='active')checkLevel(o);
  itemsMonthly();
  for(const r of turnRegions()){const g=r.governor?OFF(r.governor):null;if(g&&g.status==='active'&&g.nation===r.owner&&hasSkill(g,'virtue'))r.loyalty=Math.min(100,r.loyalty+1);}
  const medics=G.officers.filter(o=>o.status==='active'&&o.location&&hasSkill(o,'medic'));if(!medics.length)return;
  const at=new Set(medics.map(o=>o.nation+'@'+o.location));
  for(const o of turnOfficers()){if(o.status!=='active'||!at.has(o.nation+'@'+o.location))continue;
    if(o.injured>0){o.injured--;if(o.injured<=0)o.injSev=0;}if(o.sick>0&&Math.random()<.5)o.sick--;}
}

// ---------- 사기 ----------
// 출전하는 군대의 처음 사기와 그 까닭 [[까닭, 더하기]]
function armyMorale(spec,side){
  const d=side===0?spec.att:spec.def,foe=side===0?spec.def:spec.att,N=G.nations[d.nation],t=spec.region;
  const offs=(d.officers||[]).filter(o=>o.status==='active'),why=[];let v=65;
  const add=(label,x)=>{x=Math.round(x);if(x){why.push([label,x]);v+=x;}};
  add('훈련',((d.train||50)-50)*.3);
  if(offs.length){const best=offs.reduce((a,o)=>Math.max(a,o.stats.cha),0);add('장수의 인망',(best-60)*.15);}else add('이끄는 장수 없음',-8);
  if(offs.some(o=>hasSkill(o,'inspire')))add('고무',8);
  if(offs.some(o=>o.king))add('왕이 함께 싸움',10);
  if(offs.length&&offs.filter(o=>!o.king&&o.id!==G.me).length){const ls=offs.filter(o=>!o.king&&o.id!==G.me);const avg=ls.reduce((a,o)=>a+(o.loyalty||70),0)/ls.length;if(avg<50)add('장수들이 딴마음',-8);}
  // 군량: 공격군은 싣고 온 식량, 수비군은 고을 창고로 몇 달 버틸 수 있는지
  {const food=d.food!=null?d.food:(N?N.food:1),mon=typeof supplyMonths==='function'?supplyMonths(food,d.troops||{}):3;
    if(food<=0)add('군량이 떨어짐',-18);else if(mon<1)add('군량이 바닥남',-10);else if(mon<2)add('군량이 빠듯함',-4);else if(mon>=4)add('군량이 넉넉함',4);}
  if(N&&N.streak)add(N.streak>0?`${N.streak}연승`:`${-N.streak}연패`,clampN(N.streak*3,-12,12));
  if(side===1){add('민심',((t.loyalty||60)-60)*.2);if(N&&N.capital===t.id)add('도읍을 지킴',8);
    if(spec.siege&&offs.some(o=>hasSkill(o,'siegeDef')))add('수성',10);}
  else{const hops=spec.from&&typeof hopsBetween==='function'?hopsBetween(spec.from.id,t.id):1;if(hops>2)add('먼 원정',-Math.min(12,(hops-2)*3));
    if(spec.siege&&offs.some(o=>hasSkill(o,'siegeAtk')))add('공성',5);}
  const rough=t.terrain==='산악마을'||TERRAIN_INFO[t.terrain]&&/forest|frontier|mountain/.test(TERRAIN_INFO[t.terrain].key||'');
  if(rough&&(foe.officers||[]).some(o=>o.status==='active'&&hasSkill(o,'ambush')))add('적의 매복',-10);
  return {v:Math.round(clampN(v,15,98)),why};
}
function ensureMorale(spec){for(const s of [0,1]){const d=s?spec.def:spec.att;if(d.morale==null){const m=armyMorale(spec,s);d.morale=m.v;d.moraleWhy=m.why;}}}
const moraleWord=m=>m>=80?'충천':m>=60?'높음':m>=40?'보통':m>=25?'흔들림':'무너지기 직전';
const moraleColor=m=>m>=80?'#7fe0ff':m>=60?'#8fd16a':m>=40?'#d7d07a':m>=25?'#e9a25a':'#e0634e';
// 사기에 따른 싸움 솜씨
const moraleMul=m=>m>=80?1.15:m>=60?1.05:m>=40?1:m>=25?.88:.78;
// 자동 전투에서 특기가 주는 힘 (전투 특기 하나에 3%, 많아야 15%)
function skillPower(offs){let n=0;for(const o of offs||[])if(o.status==='active')for(const k of effSkills(o))if(SKILLS[k]&&SKILLS[k].kind==='battle')n++;return 1+Math.min(.15,n*.03);}
function updateStreak(winner,loser){const W=G.nations[winner],L=G.nations[loser];if(W)W.streak=Math.max(0,W.streak||0)+1;if(L)L.streak=Math.min(0,L.streak||0)-1;}

// ---------- 실전에서 익히기: 싸움을 치르며 그 싸움에 맞는 특기를 깨우친다 ----------
// 이기면 12%, 지면 5% (한 싸움에 한 번). 이끈 병과·싸움터에 따라 배울 거리가 정해진다
function battleInsight(o,spec,side,won){if(!o||o.status!=='active'||skillsOf(o).length>=SKILL_MAX)return null;
  if(Math.random()>=(won?.12:.05))return null;
  const d=side==='att'?spec.att:spec.def,tr=d.troops||{},tot=Math.max(1,troopsSum(tr)),share=f=>Object.keys(tr).reduce((a,k)=>a+(UT[k]&&f(UT[k])?tr[k]:0),0)/tot;
  const pool=[];const add=(ks,n)=>{for(let i=0;i<n;i++)pool.push(...ks);};
  if(share(u=>u.range&&u.cls!=='hacav')>.25)add(['archery','volley','arrowrain'],2);
  if(share(u=>u.cls==='cav'||u.cls==='hacav')>.25)add(['horse','charge','pursuit'],2);
  if(share(u=>u.cls==='inf'||u.cls==='spear'||u.cls==='pole')>.3)add(['iron','guard','taunt'],1);
  if(spec.siege)add(side==='att'?['siegeAtk','rockfall']:['siegeDef','rockfall'],2);
  if(spec.sea)add(['navy'],3);
  if(!won)add(['firstaid','guard'],1);else add(['wardrum','tactics','roar'],1);
  if(ST(o,'int')>=70)add(['ambush','confuse','fireplot'],1);
  const have=new Set(skillsOf(o)),cand=pool.filter(k=>SKILLS[k]&&!have.has(k));if(!cand.length)return null;
  const k=cand[Math.floor(Math.random()*cand.length)];o.skills.push(k);
  if(o.nation===G.player)logMsg(`${o.name}이(가) 싸움을 치르며 「${SKILLS[k].icon} ${SKILLS[k].name}」을(를) 깨우쳤다! (실전 습득)`,'big');
  return k;}
// 직접 정하기: 유형에 맞는 특기를 무작위로 (n개)
const CUST_SK_POOL={war:['hero','charge','roar','iron','horse','taunt','pursuit','archery','guard','wardrum','fear'],
  wit:['fireplot','confuse','foresight','ambush','rumor','rockfall','tactics','spy','firstaid','siegeDef'],
  gov:['farm','trade','build','irrigate','market','taxman','craft','logistics','levy','medic','discipline'],
  lord:['virtue','inspire','roar','talent','envoy','wardrum','discipline','guard','tactics']};
function custRollSkills(type,n){let pool=(CUST_SK_POOL[type]||Object.keys(SKILLS)).filter(k=>SKILLS[k]);pool=pool.slice();const out=[];
  /* 왕형·고르게는 전투 하나 + 내정 하나가 되도록 */
  if(type==='lord'||type==='even'||!CUST_SK_POOL[type]){const b=pool.filter(k=>SKILLS[k].kind==='battle'),c=pool.filter(k=>SKILLS[k].kind!=='battle');
    if(b.length)out.push(b[Math.floor(Math.random()*b.length)]);if(c.length&&n>1)out.push(c[Math.floor(Math.random()*c.length)]);}
  while(out.length<n&&pool.length){const k=pool.splice(Math.floor(Math.random()*pool.length),1)[0];if(!out.includes(k))out.push(k);}
  return out.slice(0,n);}
