/* ============================================================================
   성씨 되찾기
   - 역사 인물 자료에는 「연우」「계수」처럼 이름만 적힌 사람이 많다. 왕이 되면 본명(왕호)로 바뀌지만(reign.js), 신하로 있는 동안에는 성씨가 없었다
   - 기록에 성씨가 분명한 사람은 화면 이름을 성씨까지 붙인 본명으로 바꾼다. 처음 이름(o.hn0 · o.historicalName)은 그대로라 초상·성격·핏줄·사건은 끊어지지 않는다
   - 성씨가 전하지 않거나 이름만으로 통하는 사람(오이, 마리, 계백, 이사부, 거칠부, 사다함, 스님들)은 그대로 둔다
   ============================================================================ */
const SUR_FULL={
  // 고구려
  '연우':'고연우','발기':'고발기','계수':'고계수','연불':'고연불','구부':'고구부','이련':'고이련','안승':'고안승','재사':{s53:'고재사','':'극재사'},'무골':'중실무골','묵거':'소실묵거','유리':'고유리',
  // 백제
  '비류':'부여비류','온조':'부여온조','을음':'부여을음','기루':'부여기루','구수':'부여구수','우수':'부여우수','우복':'부여우복','여구':'부여구','근구수':'부여근구수','훈해':'부여훈해','설례':'부여설례','문주':'부여문주','곤지':'부여곤지','모대':'부여모대','여례':'부여례','명농':'부여명농',
  // 신라
  '파사':'박파사','구도':'김구도','이음':'석이음','첨해':'석첨해','대서지':'김대서지','내숙':'김내숙','등흔':'박등흔','원종':'김원종','품일':'김품일','관창':'김관창','반굴':'김반굴','천존':'김천존','죽지':'김죽지',
  // 후백제 · 고려 · 조선
  '신검':'견신검','양검':'견양검','용검':'견용검','금강':'견금강','능애':'견능애','수미강':'견수미강','충숙왕':'왕도(충숙왕)','충혜왕':'왕정(충혜왕)','충목왕':'왕흔(충목왕)','충정왕':'왕저(충정왕)','태종':'이방원(태종)'};
// 뒷날 태어나는 역사 인물 (era.js ERA18_KID)
const SUR_KID={bc18:{'도절':'고도절','해명':'고해명','무휼':'고무휼','노례':'박노례'}};
Object.assign(REIGN,{'고무휼':['고무휼','대무신왕'],'박노례':['박유리','유리 이사금']});
const surFull=(nm,sc)=>{const f=SUR_FULL[nm];return !f?nm:typeof f==='string'?f:f[sc||(typeof G!=='undefined'&&G?G.scenario:'')]||f[''];};
function surSync(start){if(!G||!G.officers)return;const kids=SUR_KID[G.scenario];
  for(const o of G.officers){
    if(kids)for(const c of o.children||[])if(!c.id&&kids[c.name])c.name=kids[c.name];
    if(o.custom||o.reg||!(o.famous||o.historicalName))continue;const k=nmKey(o),full=surFull(k);if(full===k||o.name!==k)continue;
    // 우연히 같은 이름을 지닌 가상 인물은 다른 이름으로
    for(const x of G.officers)if(x!==o&&x.name===full&&!x.famous&&!x.king&&!isMeAny(x.id)&&!x.historicalName)x.name=makeName(NATIONS[x.nation]?x.nation:G.player,new Set(G.officers.map(q=>q.name)),isF(x));
    if(G.officers.some(x=>x!==o&&x.name===full))continue;
    o.nm0=full.replace(/\(.*$/,'');regRename(o,full);
    for(const f of G.officers)for(const c of f.children||[]){if(c.id===o.id)c.name=full;if(c.mother===k&&ftWives(f).some(w=>w.name===full))c.mother=full;}
    if(o.clan&&o.clan.endsWith('|')){o.clan=null;clC.t=-1;}}
  for(const p of G.ronin||[])if(p.famous||p.historicalName){const full=surFull(p.name);if(full!==p.name&&!G.officers.some(x=>x.name===full)){p.historicalName=p.historicalName||p.name;p.name=full;}}}
{const _ng=newGame;newGame=function(){const r=_ng.apply(this,arguments);try{surSync(true);}catch(e){console.error(e);}return r;};
  const _ev=events;events=function(){const r=_ev.apply(this,arguments);if(worldPass())try{surSync();}catch(e){console.error(e);}return r;};
  const _lg=loadGame;loadGame=function(){const r=_lg.apply(this,arguments);if(r)try{surSync();}catch(e){console.error(e);}return r;};}
