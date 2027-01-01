/* ============================================================
   화면의 그림 글자(이모지)를 20_UI아이콘 그림으로 바꾼다
   - 화면(DOM)에 글자가 나타나면 그 자리에서 <img>로 바꾼다 (지도·전장 캔버스 글자, 선택 상자, 말풍선은 그대로)
   - 같은 이모지라도 뒤에 오는 말에 따라 다른 그림을 쓴다 (예: 📋 주막 의뢰 / 📋 일 방침)
   ============================================================ */
var UIC_DIR=ASSET+'20_UI아이콘/';
var UIC_FILE={
  split:'01_부대/01_나누기',merge:'01_부대/02_합치기',equalSplit:'01_부대/03_고르게_나누기',training:'01_부대/04_훈련',eliteTroops:'01_부대/05_특수병',conscription:'01_부대/06_징병',unit:'01_부대/07_부대',disband:'01_부대/08_병사_해산',
  tavernFeast:'02_주막/01_주막_연회',tavernQuest:'02_주막/02_주막_의뢰',workPolicy:'02_주막/03_일_방침',recruit:'02_주막/04_등용',alliance:'02_주막/05_동맹',grandFeast:'02_주막/06_큰_연회',
  money:'03_시장/01_금전',marketGrowth:'03_시장/02_시장_발전도',treasureShop:'03_시장/03_보물_가게',inventory:'03_시장/04_소지품',marketStall:'03_시장/05_시전',peddler:'03_시장/06_행상',
  fame1:'04_위쪽줄_인물/01_명성_등급_1',fame2:'04_위쪽줄_인물/02_명성_등급_2',fame3:'04_위쪽줄_인물/03_명성_등급_3',actionPoints:'04_위쪽줄_인물/04_행동력',assignedPerson:'04_위쪽줄_인물/05_담당_인물',person:'04_위쪽줄_인물/06_인물',talent:'04_위쪽줄_인물/07_인재',population:'04_위쪽줄_인물/08_백성',
  espionage:'05_잠입_외교/01_첩보',infiltration:'05_잠입_외교/02_숨어들기',sendEnvoy:'05_잠입_외교/03_사람_보내기',gift:'05_잠입_외교/04_선물',request:'05_잠입_외교/05_청하기',neutrality:'05_잠입_외교/06_중립',independence:'05_잠입_외교/07_독립_선언',breakRelations:'05_잠입_외교/08_관계_끊기',offer:'05_잠입_외교/09_줄_것',receive:'05_잠입_외교/10_받을_것',
  directCommand:'06_전투/01_직접_지휘',spectate:'06_전투/02_관전',autoPresentation:'06_전투/03_자동_연출',autoCommand:'06_전투/04_자동_지휘',autonomousCombat:'06_전투/05_자율_교전',mockBattle:'06_전투/06_모의_전투',target:'06_전투/07_목표',alarm:'06_전투/08_경고',caution:'06_전투/09_주의',prohibited:'06_전투/10_금지',heavyStrike:'06_전투/11_강타',militaryAward:'06_전투/12_훈장',rank:'06_전투/13_관등',honorPrize:'06_전투/14_공훈_포상',
  governmentOffice:'07_시설_특기_보물/01_관청',domesticOnly:'07_시설_특기_보물/02_내정만',sacrificeSupport:'07_시설_특기_보물/03_제사_후원',unaffiliatedTalent:'07_시설_특기_보물/04_재야_인물',formation:'07_시설_특기_보물/05_진법',lamellarArmor:'07_시설_특기_보물/06_미늘갑옷',helmet:'07_시설_특기_보물/07_투구',advice:'07_시설_특기_보물/08_조언',firstAid:'07_시설_특기_보물/09_응급',physician:'07_시설_특기_보물/10_의원',findTalent:'07_시설_특기_보물/11_인재_찾기',agitation:'07_시설_특기_보물/12_선동',order:'07_시설_특기_보물/13_호령',assassination:'07_시설_특기_보물/14_암살',glassCup:'07_시설_특기_보물/15_유리잔',marriage:'07_시설_특기_보물/16_혼담',ribbon:'07_시설_특기_보물/17_리본',bookSatchel:'07_시설_특기_보물/18_책가방',travelBag:'07_시설_특기_보물/19_여행_가방',smuggler:'07_시설_특기_보물/20_밀수꾼',householdLedger:'07_시설_특기_보물/21_살림_내역',militaryTreatise:'07_시설_특기_보물/22_병법서',taxRegister:'07_시설_특기_보물/23_세무',bridge:'07_시설_특기_보물/24_다리_놓기',divination:'07_시설_특기_보물/25_신산',salt:'07_시설_특기_보물/26_소금',ironSpear:'07_시설_특기_보물/27_철창',taunt:'07_시설_특기_보물/28_도발',fear:'07_시설_특기_보물/29_공포',rest:'07_시설_특기_보물/30_쉬기',dizziness:'07_시설_특기_보물/31_어지러움',affectionRed:'07_시설_특기_보물/32_하트_호감',affectionGold:'07_시설_특기_보물/33_금빛_인연',spectateNoAsk:'07_시설_특기_보물/34_관전_묻지_않기',wrestling:'07_시설_특기_보물/35_씨름',letter:'07_시설_특기_보물/36_편지',
  random:'08_설정_조작/01_무작위',scenarioEditor:'08_설정_조작/02_판_짜기',volumeHigh:'08_설정_조작/03_소리_크게',volumeLow:'08_설정_조작/04_소리_작게',volumeMute:'08_설정_조작/05_소리_끄기',map:'08_설정_조작/06_지도',researchLocked:'08_설정_조작/07_연구_필요'};
Object.assign(UIC_FILE,{
  wkTemple:'09_토목_학당/01_큰_절',
  wkPagoda:'09_토목_학당/02_구층탑',
  wkWall:'09_토목_학당/03_장성',
  wkTomb:'09_토목_학당/04_왕릉',
  wkDam:'09_토목_학당/05_큰_저수지',
  wkObs:'09_토목_학당/06_천문대',
  wkPalace:'09_토목_학당/07_큰_궁궐',
  wkPort:'09_토목_학당/08_큰_포구',
  wkGranary:'09_토목_학당/09_나라_곳간',
  wkSutra:'09_토목_학당/10_대장경',
  wkSajik:'09_토목_학당/11_종묘와_사직',
  wkConstruction:'09_토목_학당/12_공사_중',
  wkAcademy:'09_토목_학당/13_학당',
  turnWait:'09_토목_학당/14_대기'
});
// 코드에서 바로 쓰기: uic('money')
const uicPath=k=>UIC_FILE[k]?UIC_DIR+UIC_FILE[k]+'.webp':'';
var uic=(k,cls='')=>UIC_FILE[k]?`<img class="uic ${cls}" src="${encodeURI(uicPath(k))}" alt="" draggable="false">`:'';
/* 이모지 → 그림. 배열이면 [뒤에 오는 말 규칙, 그림] 순서로 보고, 마지막 글자 하나는 기본. null = 그대로 둠 */
var UIC_RULES={
  '✂':'split','➗':'equalSplit','🥋':'training','🎌':'unit',
  '⛓':[[/합치|합칠|부대/,'merge'],null],
  '👑':[[/특수병|친위대/,'eliteTroops'],'rank'],
  '➕':[[/징병|병과/,'conscription'],null],
  '🏳':[[/해산|퇴각|물립/,'disband'],null],
  '🍶':'tavernFeast','🎎':'grandFeast',
  '📋':[[/의뢰/,'tavernQuest'],'workPolicy'],
  '🤝':[[/동맹|화친|외교|원군|조약/,'alliance'],'recruit'],
  '💰':[[/시장|상업/,'marketGrowth'],'money'],
  '💎':[[/가게|보물고/,'treasureShop'],'inventory'],
  '🏪':'marketStall','🐫':'peddler',
  '🌱':[[/빈 땅/,null],'fame1'],'🍃':'fame2','🌿':[[/의원|약초/,'physician'],'fame3'],
  '⚡':[[/한 번에|지진/,null],'actionPoints'],
  '🙋':'assignedPerson','🧑':'person','👤':'person','👥':'talent','👪':'population',
  '🕵':'espionage','🥷':'infiltration','📨':'sendEnvoy','🎁':'gift','🙏':'request','🕊':'neutrality','🏴':'independence','💔':'breakRelations','📤':'offer','📥':'receive',
  '🎮':'directCommand','👁':'spectate','🎥':'autoPresentation','🤖':'autoCommand','🧠':'autoCommand','🤺':'autonomousCombat','🏁':'mockBattle','🎯':'target','🚨':'alarm','⚠':'caution','⛔':'prohibited','💥':'heavyStrike','🎖':'militaryAward','🏅':'rank','🏆':'honorPrize',
  '🏛':'governmentOffice','🏠':'domesticOnly','🎐':'sacrificeSupport','🎋':'unaffiliatedTalent','🔰':'formation','🦺':'lamellarArmor','⛑':'helmet','💡':'advice','🩹':'firstAid','🩺':'physician','🔎':'findTalent','📣':'agitation','📢':'agitation','📯':'order','🔪':'assassination','🍷':'glassCup','💍':'marriage','🎀':'ribbon','🎗':'ribbon','🎒':'bookSatchel','🧳':'travelBag','📦':'smuggler','📒':'householdLedger','📘':'militaryTreatise','🧾':'taxRegister','🌉':'bridge','🔮':'divination','🧂':'salt','🔱':'ironSpear','😤':'taunt','👻':'fear','💤':'rest','💫':'dizziness','♥':'affectionRed','💛':'affectionGold','🙈':'spectateNoAsk','🤼':'wrestling','✉':'letter',
  '🎲':'random','✏':'scenarioEditor','🖌':'scenarioEditor','✍':'scenarioEditor','🔊':'volumeHigh','🔉':'volumeLow','🔇':'volumeMute','🗺':'map','🔒':'researchLocked'};
/* 22_인물_가족: 인물 관계도·가족·혼인·외교·수련·하사품 */
(function(){const F='../22_인물_가족/';const add={famRel:'01_인물_사이',famFamily:'02_가족_혼인',famWife:'03_본처',famConsort:'04_첩',famWed:'05_혼인',famPromote:'06_본처로_세우기',famMatch:'07_혼인_주선',famInnMate:'08_술자리_인연',
  relAll:'09_나라_전체_관계',relMap:'10_관계도',relFeud:'11_원한',relFriend:'12_가까운_사이',relKin:'13_가족_인척',relReconcile:'14_화해',relStab:'15_직접_칼을_듦',relAssassin:'16_자객',relGrudge:'17_나라_원한',
  logSlander:'18_왕_앞에서_헐뜯기',logShare:'19_곡식_나눔',logShun:'20_외면',logEmbezzle:'21_외척_재물_빼돌림',logHeir:'22_왕자_외가_다툼',logJealous:'23_본처의_시기',logMate:'24_배우자_맞음',
  dipTrade:'25_교역',dipVassal:'26_속국_요구',dipTruce:'27_정전_제의',dipAlly:'28_동맹_제의',talk:'29_대화하기',teachEx:'30_가르침_주고받기',
  trLead:'31_병법_수련',trWar:'32_무예_수련',trInt:'33_학문',trPol:'34_치국_공부',trCha:'35_예법_익히기',
  lnLead:'36_병법_배우기',tcLead:'37_병법_가르치기',lnWar:'38_무예_배우기',tcWar:'39_무예_가르치기',lnInt:'40_학문_배우기',tcInt:'41_학문_가르치기',lnPol:'42_치국_배우기',tcPol:'43_치국_가르치기',lnCha:'44_예법_배우기',tcCha:'45_예법_가르치기',
  gWine:'46_좋은_술',gBook:'47_귀한_책',gSword:'48_좋은_칼',gHorse:'49_명마',gSilk:'50_비단_5필',findTalent2:'51_인재_탐색',chiljido:'52_칠지도'};
  for(const k in add)UIC_FILE[k]=F+add[k];
  Object.assign(UIC_RULES,{'🫱':[[/관계도/,'relMap'],'famRel'],'💞':[[/주선/,'famMatch'],'famFamily'],'😠':'relFeud','🔁':'dipTrade','📖':'teachEx','❄':'logShun','💢':'logJealous','💗':'logMate','💠':'famPromote','🌳':'chiljido',
    '🗣':[[/헐뜯/,'logSlander'],'talk'],'🗡':[[/직접/,'relStab'],null],'🔥':[[/원한/,'relGrudge'],null],'👪':[[/가족|인척/,'relKin'],'population'],
    '🔪':[[/자객/,'relAssassin'],'assassination'],'🍶':[[/술자리 인연/,'famInnMate'],[/가까운/,'relFriend'],'tavernFeast'],
    '🎁':[[/^\s*좋은 술/,'gWine'],[/^\s*귀한 책/,'gBook'],[/^\s*좋은 칼/,'gSword'],[/^\s*명마/,'gHorse'],[/^\s*비단/,'gSilk'],'gift'],
    '⛓':[[/속국 요구/,'dipVassal'],[/합치|합칠|부대/,'merge'],null],'🕊':[[/정전/,'dipTruce'],'neutrality'],
    '🤝':[[/동맹 제의/,'dipAlly'],[/곡식|식량/,'logShare'],[/화해/,'relReconcile'],[/동맹|화친|외교|원군|조약/,'alliance'],'recruit'],
    '💰':[[/빼돌/,'logEmbezzle'],[/시장|상업/,'marketGrowth'],'money'],'👑':[[/외가|왕자/,'logHeir'],[/특수병|친위대/,'eliteTroops'],'rank'],
    '🔎':[[/인재 탐색/,'findTalent2'],'findTalent']});})();
/* 23_시설_군사 · 24_특기: 시설·출정·패널 제목과 특기 태그 (이모지 뒤에 오는 말을 보고 고른다) */
(function(){const F='../23_시설_군사/',T='../24_특기/특기_';
  const add={fcEcon:'01_경제',fcMil:'02_군무',fcAll:'03_전체_시설',fcFarm:'04_농경지',fcGrain:'05_곡물_거래',fcGranary:'06_곡물창고',fcSmith:'07_대장간',fcArmory:'08_병기고',fcBarracks:'09_병영',fcWall:'10_성벽',fcTemple:'11_사찰',fcStable:'12_역참',fcPrison:'13_감옥',fcRescue:'14_구출',fcAlms:'15_백성에게_베풀기',fcFood:'16_식량',fcSilk:'17_비단',
    pnTroops:'18_주둔군',pnDisband:'19_병사_해산',pnPeople:'20_머무는_인물',pnPolicy:'21_일_방침',pnMeter:'22_지표',pnRonin:'23_재야_인물',pnResign:'24_하야',mcForm:'25_출정_편성',mcFit:'26_적정_병력',mcAmple:'27_넉넉히',mcFood:'28_군량',vaultKey:'29_보물고_열쇠'};
  for(const k in add)UIC_FILE[k]=F+add[k];
  // 특기: 이모지 하나를 여러 특기가 나눠 쓰기도 한다
  const sk={'🐎':['돌격'],'🌀':['혼란'],'📜':['허보'],'🧱':['방벽','축성'],'🥁':['진군고','고무'],'🌧':['화살비'],'🪨':['낙석','공성'],'🛡':['철벽'],'🏹':['궁술'],'🐴':['기마'],'⚔':['일기당천'],'🏯':['수성'],'⛵':['수군'],'🌲':['매복'],'🏇':['추격'],'🌾':['농정'],'🌸':['인덕'],'💧':['수리'],'🍚':['병참'],'⚖':['엄정'],'🛠':['공예']};
  const more={'🐎':[[/^\s*(역참|도읍 자동 보급)/,'fcStable']],'📜':[[/^\s*전체 시설/,'fcAll']],'⚔':[[/^\s*군무/,'fcMil'],[/^\s*주둔군/,'pnTroops'],[/^\s*출정 편성/,'mcForm'],[/^\s*병영/,'fcBarracks']],'🏯':[[/^\s*성벽/,'fcWall'],[/^\s*사찰/,'fcTemple']],
    '🌾':[[/^\s*경제/,'fcEcon'],[/^\s*농경지/,'fcFarm'],[/^\s*곡물 거래/,'fcGrain'],[/^\s*곡물창고/,'fcGranary'],[/^\s*군량/,'mcFood'],[/^\s*식량/,'fcFood']],'⚖':[[/^\s*적정/,'mcFit']],'🛠':[[/^\s*병기고/,'fcArmory']]};
  for(const e in sk){const rules=[];for(const n of sk[e]){const k='sk_'+n;UIC_FILE[k]=T+n;rules.push([new RegExp('^\\s*'+n+'(?![가-힣])'),k]);}UIC_RULES[e]=[...(more[e]||[]),...rules,null];}
  const pre=(e,r)=>{const o=UIC_RULES[e];UIC_RULES[e]=[...r,...(Array.isArray(o)?o:[o===undefined?null:o])];};
  pre('⚒',[[/^\s*대장간/,'fcSmith']]);pre('🧵',[[/^\s*비단/,'fcSilk']]);pre('🗝',[[/잡혀간|억류|구출|구하/,'fcRescue']]);pre('⛓',[[/감옥|포로/,'fcPrison']]);pre('🏳',[[/병사 해산/,'pnDisband']]);pre('🧑',[[/^\s*(머무는|체류)/,'pnPeople']]);
  pre('📋',[[/^\s*(임무 부여|상시 임무|미배정)/,'pnPolicy']]);pre('📈',[[/^\s*(지표|고을 현황)/,'pnMeter']]);pre('🎋',[[/^\s*재야/,'pnRonin']]);pre('🚶',[[/하야|퇴위/,'pnResign']]);pre('💪',[[/^\s*(넉넉히|여유)/,'mcAmple']]);pre('🎁',[[/^\s*(진휼|백성에게)/,'fcAlms']]);UIC_RULES['🔑']='vaultKey';})();
/* 25_정치_모반 · 26_성격 */
(function(){const F='../25_정치_모반/';const add={pmPlot:'01_모반_도모',pmRecruit:'02_동지_끌어들이기',pmRise:'03_거사',pmDefect:'04_투항',pmMilitia:'05_의병',pmPub:'06_민심도',pmTreat:'07_한턱내기',pmExact:'08_강제_징수',pmThrone:'09_왕위_계승',pmHeir:'10_태자_책봉',pmPetition:'11_건의',pmRaid:'12_약탈',pmSubmit:'14_스스로_숙이기',pmGive:'15_나라_바치기',pmName:'16_이름_변경',pmGuest:'17_머무는_손님',pmWander:'18_방랑군'};
  for(const k in add)UIC_FILE[k]=F+add[k];for(const [k,n] of [['loyal','의리'],['ambit','야심'],['warm','온후'],['just','강직'],['bold','호방'],['cool','냉철'],['care','신중'],['sly','꾀바름']])UIC_FILE['ps_'+k]='../26_성격/성격_'+n;
  const pre=(e,r)=>{const o=UIC_RULES[e];UIC_RULES[e]=[...r,...(Array.isArray(o)?o:[o===undefined?null:o])];};
  Object.assign(UIC_RULES,{'🤫':'pmRecruit','✊':'pmRise','🙇':'pmSubmit','🍵':'pmGuest','🏕':'pmWander'});
  pre('🗡',[[/^\s*모반/,'pmPlot']]);pre('🏳',[[/^\s*(고을을 들고|영지와)/,'pmDefect']]);pre('👑',[[/나라를 바/,'pmGive'],[/태자/,'pmHeir'],[/왕위|새 왕/,'pmThrone']]);pre('🙏',[[/에게 건의|참전 건의|추천|건의한다|태수로/,'pmPetition']]);
  pre('🧾',[[/강제 징수|백성에게서/,'pmExact']]);pre('🍶',[[/한턱/,'pmTreat']]);pre('🏴',[[/약탈|명으로/,'pmRaid']]);pre('🌾',[[/의병/,'pmMilitia']]);})();
/* 27_내정_명령: 고을 방침 · 내정 명령 · 병기 연구 · 고을 특수병 · 방랑군 명령 */
(function(){const F='../27_내정_명령/';const add={plEven:'01_방침_고르게',plFarm:'02_방침_농지',plSmith:'03_방침_대장간',plOrder:'04_방침_치안',plDefend:'05_방침_방비',plArmy:'06_방침_군사',plExpand:'07_방침_영토확장',plSelf:'08_방침_직접',
  cmAsk:'09_가르침_청하기',cmGive:'10_가르쳐_주기',cmNation:'11_국가명_변경',cmTown:'12_지명_변경',cmLeader:'13_지휘관_배정',cmFarm:'14_개간',cmTrade:'15_상업_진흥',cmRelief:'16_구휼',cmWall:'17_성벽_보수',cmPatrol:'18_순찰',cmMass:'19_법회',cmRebuild:'20_복구',cmSeat:'21_태수_임명',
  cmTech:'22_병기_연구',cmEngine:'23_공성병기_제작',cmShip:'24_선박_건조',cmSail:'25_교역선',cmSupply:'26_자동_보급',cmRumor:'27_주막의_소문',cmDrink:'28_주막_술자리',cmGuest:'29_손님_초청',cmOrder:'30_명령_하달',
  tk_t_shield:'31_연구_방패술',tk_t_heavy:'32_연구_찰갑',tk_t_hacav:'33_연구_기사술',tk_t_hcav:'34_연구_개마갑주',tk_t_icav:'35_연구_철갑기병',tk_t_xbow:'36_연구_쇠뇌',tk_t_marine:'37_연구_수전술',tk_t_banner:'38_연구_군악깃발',tk_t_ladder:'39_연구_운제',tk_t_ram:'40_연구_충차',tk_t_catapult:'41_연구_투석기',tk_t_ballista:'42_연구_연노',tk_t_blade:'43_연구_날벼리기',tk_t_arrow:'44_연구_화살촉',
  spMount:'45_특수병_산악정예',spHorse:'46_특수병_초원기마대',spIron:'47_특수병_철갑대',spMarine:'48_특수병_수군정예',spHunter:'49_특수병_명사수',spGuard:'50_특수병_성곽수비대',
  waWork:'51_품팔이',waHone:'52_무기_손질',waArm:'53_의병_무장',waGentry:'54_호족과_친분',waSpar:'55_동료_대련',waPray:'56_기원',waMove:'57_이웃_고을로'};
  for(const k in add)UIC_FILE[k]=F+add[k];
  const pre=(e,r)=>{const o=UIC_RULES[e];UIC_RULES[e]=[...r,...(Array.isArray(o)?o:[o===undefined?null:o])];};
  pre('⚖',[[/^\s*고르게/,'plEven']]);pre('🌾',[[/^\s*(농지 위주|농업)/,'plFarm'],[/^\s*품팔이/,'waWork']]);pre('🔨',[[/^\s*대장간/,'plSmith']]);pre('🛡',[[/^\s*치안/,'plOrder'],[/^\s*철갑대/,'spIron'],[/^\s*의병 무장/,'waArm']]);
  pre('🧱',[[/^\s*(방비|성벽·방비)/,'plDefend']]);pre('⚔',[[/^\s*(군사 위주|징병·훈련)/,'plArmy'],[/^\s*동료 대련/,'waSpar']]);pre('🚩',[[/^\s*(영토 확장|부임지)/,'plExpand']]);pre('✋',[[/^\s*맡기지/,'plSelf']]);
  pre('🐎',[[/^\s*도읍 자동 보급/,'cmSupply'],[/^\s*초원 기마대/,'spHorse']]);pre('📯',[[/^\s*(특별 임무|임무 부여|\d+명에게 임무|명령한다|기한을 정해)/,'cmOrder']]);pre('🍶',[[/^\s*주막 술자리/,'cmDrink']]);pre('🏠',[[/^\s*(사저 초청|궁중 초청|초청)/,'cmGuest']]);
  pre('⛰',[[/^\s*산악 정예/,'spMount']]);pre('🌊',[[/^\s*수군 정예/,'spMarine']]);pre('🏹',[[/^\s*명사수/,'spHunter']]);pre('🏯',[[/^\s*성곽 수비대/,'spGuard'],[/^\s*호족과/,'waGentry']]);pre('⚒',[[/^\s*무기 손질/,'waHone']]);pre('⛩',[[/^\s*기원/,'waPray']]);pre('🚶',[[/^\s*이웃 고을로/,'waMove']]);})();
// 방침 단추 · 연구 카드 · 특수병에서 바로 쓰는 그림
var POL_IC={balance:'plEven',agri:'plFarm',comm:'marketGrowth',smith:'plSmith',order:'plOrder',defend:'plDefend',army:'plArmy',expand:'plExpand',manual:'plSelf'};
var polIc=r=>uic(POL_IC[r.policy||'balance']||'plEven');
var techIc=k=>uic('tk_'+k)||TECHS[k].icon;
var SP_IC={mount:'spMount',horse:'spHorse',iron:'spIron',marine:'spMarine',hunter:'spHunter',guard:'spGuard',elite:'eliteTroops'};
var spIc=k=>uic(SP_IC[k])||(SPECIAL_TROOPS[k]||{}).icon||'';
/* 내정 명령 단추: 이모지 없이 글자만 있던 명령에 그림을 붙인다 (명령 이름 앞부분 → 그림) */
Object.assign(UIC_FILE,{cmMarch:'../19_왕의집무실/07_출정',cmMove:'../19_왕의집무실/08_수송',cmGov:'../19_왕의집무실/09_고을_위임'});
var CMD_ICON=[['징병','conscription'],['훈련','training'],['출정','cmMarch'],['수송','cmMove'],['구휼','cmRelief'],['왕의 집무실','governmentOffice'],['관청 집무실','governmentOffice'],['세율','taxRegister'],['복구','cmRebuild'],['태수','cmSeat'],['도읍 자동 보급','cmSupply'],['주막 술자리','cmDrink'],['사저 초청','cmGuest'],['궁중 초청','cmGuest'],['위임 중인 고을','cmGov'],
  ['개간','cmFarm'],['상업 진흥','cmTrade'],['선박 건조','cmShip'],['교역선','cmSail'],['병기 연구','cmTech'],['무기 정비','sk_공예'],['공성병기 제작','cmEngine'],['성벽 보수','cmWall'],['순찰','cmPatrol'],['법회','cmMass'],['치료','physician'],['환자 보기','firstAid'],['무기·갑옷 만들기','sk_공예'],['사병','conscription'],['병졸로 들어간다','conscription'],['술 사기','tavernFeast'],['인재 탐색','findTalent2'],['주막의 소문','cmRumor'],
  ['호족·상단의 의뢰','tavernQuest'],['호족과 친분','waGentry'],['품팔이','waWork'],['무기 손질','waHone'],['의병 무장','waArm'],['무리 훈련','training'],['동료 대련','waSpar'],['기원','waPray'],['이웃 고을로','waMove'],['정규군 모집','conscription']];
var cmdName=t=>(t||'').replace(/^[^가-힣A-Za-z0-9「]+/,'').trim();
var cmdIcon=t=>{const n=cmdName(t);if(/에 합류 청하기/.test(n))return uic('alliance');const x=CMD_ICON.find(c=>n.startsWith(c[0]));return x?uic(x[1]):'';};
/* 27_내정_명령 58~90: 안채·자녀·선물·보물 + 짝이 없던 이모지의 기본 그림 */
(function(){const F='../27_내정_명령/';const add={inRoom:'58_안채',inTalk:'59_대화하기',inGift:'60_안채_선물',kidBorn:'61_아이_탄생',kidSon:'62_장성한_아들',kidGirl:'63_장성한_딸',kidCivil:'64_문관',odBonus:'65_추가_달성',odRefuse:'66_명령_거부',
  gi_honey:'67_선물_꿀과자',gi_scent:'68_선물_향주머니',gi_poem:'69_선물_시집',gi_tea:'70_선물_귀한차',gi_zither:'71_선물_거문고',gi_comb:'72_선물_얼레빗',gi_rouge:'73_선물_연지와분',gi_cloth:'74_선물_비단옷감',gi_hairpin:'75_선물_옥비녀',gi_beads:'76_선물_구슬목걸이',gi_wine:'77_선물_묵은술',gi_brush:'78_선물_붓과벼루',gi_quiver:'79_선물_활집',gi_buckle:'80_선물_옥띠고리',gi_saddle:'81_선물_말안장장식',
  gi_earring:'82_선물_금귀걸이',gi_pearl:'83_선물_진주목걸이',gi_mirror:'84_선물_청동거울',gi_glasscup:'85_선물_유리잔',gi_jadeflute:'86_선물_옥피리',gi_belt:'87_선물_금제허리띠',gi_crown:'88_선물_금관',gi_incense:'89_선물_금동향로',gi_falcon:'90_선물_해동청'};
  const G34='../34_전투_소모품_애장품/',a34={gdRice:'01_주먹밥',gdPoison:'02_사약',gdDuel:'03_원한_일기토',gdCharm:'04_행운의_부적',gdJade:'05_가문의_옥패',gdKnot:'06_벗의_붉은매듭',gdBell:'07_고향의_청동방울',gdPommel:'08_선대의_칼장식'};for(const k in a34)UIC_FILE[k]=G34+a34[k];
  for(const k in add)UIC_FILE[k]=F+add[k];UIC_FILE.lostKid='../18_주막의뢰/05_잃어버린_아이_찾기';
  const pre=(e,r)=>{const o=UIC_RULES[e];UIC_RULES[e]=[...r,...(Array.isArray(o)?o:[o===undefined?null:o])];};
  // 짝이 없으면 쓰는 그림: 규칙 목록의 마지막 칸을 채운다
  const def=(m)=>{for(const e in m){const o=UIC_RULES[e];if(Array.isArray(o)){if(o[o.length-1]==null)o[o.length-1]=m[e];}else if(o===undefined)UIC_RULES[e]=m[e];}};
  // 선물·보물 이름
  for(const [e,n,k] of [['🍯','꿀과자','gi_honey'],['🌸','향주머니','gi_scent'],['📜','시집','gi_poem'],['🍵','귀한 차','gi_tea'],['🎶','거문고','gi_zither'],['🪮','얼레빗','gi_comb'],['💄','연지','gi_rouge'],['🧵','비단 옷감','gi_cloth'],['💚','옥비녀','gi_hairpin'],['📿','구슬 목걸이','gi_beads'],['🍶','묵은 술','gi_wine'],['🖌','붓과 벼루','gi_brush'],['🏹','활집','gi_quiver'],['🎗','옥 띠고리','gi_buckle'],['🐎','말안장','gi_saddle'],
    ['💛','금귀걸이','gi_earring'],['📿','진주 목걸이','gi_pearl'],['🪞','청동거울','gi_mirror'],['🍷','유리잔','gi_glasscup'],['🎶','옥피리','gi_jadeflute'],['🎗','금제 허리띠','gi_belt'],['👑','금관','gi_crown'],['🏺','금동 향로','gi_incense'],['🦅','해동청','gi_falcon'],
    ['🗡','환두대도','gSword'],['⚔','금장 환두대도','gSword'],['🐎','(천리마|과하마)','gHorse'],['🛡','(찰갑|명광개)','lamellarArmor'],['📜','역사서','gBook'],['🔔','농경문','fcFarm'],['⛓','덩이쇠','fcSmith'],['🗣','대화하기','inTalk'],['🎀','안채 선물','inGift'],['🎁','(안채 )?선물$','inGift']])pre(e,[[new RegExp('^\\s*'+n),k]]);
  // 34_전투_소모품_애장품
  UIC_RULES['🍙']='gdRice';UIC_RULES['🧧']='gdCharm';pre('💠',[[/^\s*가문의/,'gdJade']]);UIC_RULES['⚜']='gdPommel';pre('🧪',[[/^\s*(사약|음독|술잔)/,'gdPoison']]);pre('🎀',[[/^\s*벗의/,'gdKnot']]);pre('🔔',[[/^\s*고향의/,'gdBell']]);pre('🗡',[[/^\s*(암살|직접 암살|찾아간다)/,'gdDuel']]);
  // 뒤에 오는 말로 고르기
  pre('📜',[[/첩보/,'espionage'],[/시나리오|배치|나라에 넣/,'scenarioEditor'],[/맡/,'cmGov'],[/명령|분부/,'cmOrder']]);pre('🗡',[[/의뢰/,'tavernQuest'],[/벼리기/,'tk_t_blade']]);pre('🩸',[[/피붙이/,'relKin']]);pre('🕯',[[/손님/,'cmGuest']]);pre('✨',[[/나라/,'cmNation'],[/특기/,'advice']]);pre('🚪',[[/추방|빠져/,'waMove']]);pre('🪨',[[/공성병기/,'cmEngine']]);pre('⚡',[[/지진/,'cmRebuild']]);pre('🌱',[[/빈 땅/,'cmFarm']]);pre('⛓',[[/속국|나라를 바/,'dipVassal']]);pre('🏳',[[/나라/,'unit']]);
  def({'🏯':'fcWall','🚩':'unit','🔥':UIC_FILE['sk_화계']?'sk_화계':'relGrudge','💨':'waMove','⚔':'fcMil','🪜':'tk_t_ladder','⚓':'tk_t_marine','🐏':'tk_t_ram','🪨':'cmEngine','🗡':'relStab','🌀':'sk_혼란','🎣':'sk_매복','🐎':'gHorse','🚪':'fcWall','📜':'letter','🪢':'fcPrison','🏳':'independence','📍':'map','🕯':'waPray','🚶':'waMove','⛓':'fcPrison','🩸':'assassination','🗝':'fcRescue','🌾':'fcFood','🧵':'fcSilk','⚡':'actionPoints',
    '⛺':'pmWander','🪣':'plExpand','🧹':'cmRebuild','✨':'talent','📌':'target','⚖':'plEven','➕':'talent','🛡':'sk_철벽','🏹':'sk_궁술','🐉':'honorPrize','⚱':'vaultKey','🧒':'lostKid','🏺':'gi_incense','🐂':'cmTrade','🛠':'fcArmory','👶':'kidBorn','🏃':'waMove','😮':'caution','⚙':'scenarioEditor','🧱':'fcWall','🥁':'training','🌧':'sk_화살비','🐴':'lamellarArmor','⛵':'cmShip','🏇':'gHorse','🌸':'sk_인덕','🌌':'divination','🎶':'gi_jadeflute','📿':'gi_beads','🪞':'gi_mirror','🦅':'gi_falcon',
    '🎓':'kidCivil','👩':'kidGirl','⚒':'fcSmith','⛰':'spMount','🌊':'spMarine','🦗':'plFarm','☀':'fcFarm','☠':'physician','🚚':'cmMove','⛳':'target','🏚':'cmRebuild','⚰':'fcPrison','🦌':'sk_궁술','🏘':'fcAll','🌙':'infiltration','📈':'marketGrowth','⏭':'autoPresentation','🔨':'tk_t_blade','✋':'plSelf','🏞':'fcFarm','⛩':'waPray','🦊':'peddler','🍯':'gi_honey','🔔':'fcFarm'});})();
Object.assign(UIC_RULES,{'🏗':'wkConstruction','🏫':'wkAcademy','⏳':'turnWait'});
var UIC_RE=new RegExp('('+Object.keys(UIC_RULES).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')\\uFE0F?','gu');
function uicPick(e,after){const r=UIC_RULES[e];if(!Array.isArray(r))return r;for(let i=0;i<r.length-1;i++)if(r[i][0].test(after))return r[i][1];return r[r.length-1];}
var UIC_SKIP=new Set(['OPTION','SELECT','TEXTAREA','INPUT','SCRIPT','STYLE','CANVAS','TITLE']);
// 선택 상자에는 그림을 넣을 수 없으니 이모지를 글자로 바꾸거나 뺀다
var UIC_OPT=/(?![▶◀✔✖©®™↔↕])\p{Extended_Pictographic}[\uFE0F\u200D]*/gu;
function optText(n){const t=n.nodeValue,s=t.replace(/🙋\s*/gu,'나 · ').replace(/⚡\s*/gu,'행동력 ').replace(UIC_OPT,'').replace(/ {2,}/g,' ').replace(/★(?=\s*·|\s*$)/g,'');if(s!==t)n.nodeValue=s;}
function uicText(n){const t=n.nodeValue;if(!t)return;if(n.parentNode&&n.parentNode.nodeName==='OPTION'){optText(n);return;}UIC_RE.lastIndex=0;if(!UIC_RE.test(t))return;
  for(let p=n.parentNode;p&&p!==document.body;p=p.parentNode){if(UIC_SKIP.has(p.nodeName)||(p.classList&&p.classList.contains('no-uic')))return;}
  if(!n.parentNode)return;
  const nextTxt=()=>{let s=n.nextSibling||n.parentNode.nextSibling;/* 그림 칸에 이모지만 있으면 바로 옆 이름 칸을 본다 */return s?(s.textContent||'').trim().slice(0,16):'';};
  const frag=document.createDocumentFragment();let last=0,changed=false;UIC_RE.lastIndex=0;let m;
  while((m=UIC_RE.exec(t))){const after=(t.slice(m.index+m[0].length,m.index+m[0].length+16)||'')+(m.index+m[0].length>=t.length?nextTxt():'');const k=uicPick(m[1],after);if(!k||!UIC_FILE[k])continue;
    if(m.index>last)frag.appendChild(document.createTextNode(t.slice(last,m.index)));
    const im=document.createElement('img');im.className='uic';im.alt=m[1];im.draggable=false;im.src=encodeURI(UIC_DIR+UIC_FILE[k]+'.webp');frag.appendChild(im);last=m.index+m[0].length;changed=true;}
  if(!changed)return;if(last<t.length)frag.appendChild(document.createTextNode(t.slice(last)));/* 한 덩어리로 감싸 둔다 — 부모가 flex여도 글자와 그림이 떨어지지 않게 */const w=document.createElement('span');w.className='uic-w';w.appendChild(frag);n.parentNode.replaceChild(w,n);}
function uicScan(root){if(!root)return;if(root.nodeType===3){uicText(root);return;}if(root.nodeType!==1||UIC_SKIP.has(root.nodeName)&&root.nodeName!=='SELECT'&&root.nodeName!=='OPTION')return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),list=[];let n;while((n=w.nextNode()))list.push(n);list.forEach(uicText);}
(function(){if(typeof MutationObserver==='undefined')return;
  const ob=new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')uicText(m.target);else m.addedNodes.forEach(uicScan);}});
  const go=()=>{uicScan(document.body);ob.observe(document.body,{childList:true,subtree:true,characterData:true});};
  if(document.body)go();else document.addEventListener('DOMContentLoaded',go);})();
