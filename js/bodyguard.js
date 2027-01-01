/* ============================================================================
   호위무사: 왕과 태수가 믿을 만한 사람을 곁에 두어 목숨을 맡긴다
   - o.gd = 모시는 사람의 id (한 사람에 호위무사 하나) · o.gdS 모신 달 · o.gdGo 0이면 출정에 따라가지 않음 · 주군 o.gdX 1이면 일기토를 스스로 치름
   - 늘 주군 곁에 머물고, 출정하면 함께 나간다. 싸움터에서 주군이 당할 화를 대신 입고, 일기토와 자객도 대신 맞선다
   - 주군이 사로잡히면 다른 일을 제쳐 두고 달마다 구하러 간다
   - 사람이 맡은 인물에게는 권유 창으로 묻는다 (컴퓨터 왕 → 나, 플레이어 → 플레이어)
   ============================================================================ */
const GD={loy:70,war:60,save:.7};
let GD_AUTO=0,GD_SKIP=0;
const gdLord=g=>g&&g.gd!=null?OFF(g.gd):null;
const gdOf=l=>l&&G?G.officers.find(o=>o.gd===l.id&&o.status!=='dead')||null:null;
// 지금 주군을 지킬 수 있는 호위무사
// 같은 자리에 있어야 지킨다: 한 고을에 있거나, 같은 군대로 나섰거나, 함께 길 위에 있을 때 (컴퓨터 호위무사는 늘 따라다닌다)
function gdSide(l,g){if(g.marching||l.marching){if(!(g.marching&&l.marching))return false;const f=o=>G.marches.find(m=>(m.officers||[]).includes(o.id)),a=f(l),b=f(g);return !a||!b||a===b||a.to===b.to;}const hum=isMeAny(g.id);if(g.gdF&&!hum)return !g.travel;if(l.travel||g.travel)return g.travel&&l.travel?hmPlace(l)===hmPlace(g):!hum&&!g.travel&&!hmPlace(l);return g.gdF?!!g.gdStay||whereOf(g)===whereOf(l):whereOf(g)===whereOf(l);}
const gdDuty=l=>{const g=gdOf(l);return g&&g.status==='active'&&!g.hit&&(g.nation===l.nation||g.gdF)&&!(g.injured>0&&g.injSev>=2)&&gdSide(l,g)?g:null;};
const gdMayLord=l=>!!(l&&l.status==='active'&&!isWander()&&(l.king||G.regions.some(r=>r.governor===l.id&&r.owner===l.nation)));
const gdFit=(l,o)=>o!==l&&o.nation===l.nation&&o.status==='active'&&!o.king&&o.gd==null&&!gdOf(o)&&o.age>=16&&!G.regions.some(r=>r.governor===o.id)&&!(o.spouse&&o.spouse.from===l.id)&&ST(o,'war')>=GD.war&&(thSeat(o.id)||isMeAny(l.id)||o.loyalty>=GD.loy);
const gdOdds=(l,o)=>clampN(.35+(o.loyalty-GD.loy)/70+bondOf(l,o)/140-feudOf(l,o)/60+({loyal:.25,just:.1,warm:.05,ambit:-.25,sly:-.1}[personaOf(o)]||0),.05,.97);
const gdWhere=o=>{const nm=id=>{const r=R(id);return r?r.displayName:'알 수 없는 곳';};if(hmPlace(o))return nm(hmPlace(o))+' (회맹)';if(o.status==='captive')return `${o.captor}의 ${nm(o.location)}에 갇힘`;if(o.marching){const m=G.marches.find(m=>(m.officers||[]).includes(o.id));return m?`${wRo(nm(m.to))} 출정 중`:'출정 중';}if(o.travel){const c=(G.convoys||[]).find(c=>(c.officers||c.offs||[]).includes(o.id)),t=c&&c.to;return t?`${wRo(nm(t))} 가는 중`:`길 위 (${nm(o.location)} 근처)`;}return nm(o.location);};
function gdSet(l,g){const old=gdOf(l);if(old)gdEnd(old);for(const r of G.regions){if(r.governor===g.id)r.governor=null;if(r.govPending===g.id)r.govPending=null;}g.gd=l.id;g.gdS=G.turn;g.gdT=null;addBond(l,g,10);if(!thSeat(g.id)){g.loyalty=Math.min(100,g.loyalty+8);if(!g.travel&&!g.marching&&!l.travel&&!l.marching&&l.location)g.location=l.location;}}
function gdEnd(g){g.gd=null;g.gdS=null;}
const gdSay=(o,s,k)=>{for(const x of new Set(o.filter(Boolean).map(q=>q.id)))if(isMeAny(x))seatSay(MPX.on?mpSeatOfMe(x):-1,f=>inSeatOfMe(x,f),s,k||'event');};

/* ---------- 세우기 · 그만두기 ---------- */
function gdDialog(){const me=meOf();if(!me)return;const g=gdOf(me),l=gdLord(me);if(l)return gdLordDialog();
  const L=gdMayLord(me)?officersOf(G.player).filter(o=>gdFit(me,o)&&(me.king||o.location===me.location)).sort((a,b)=>ST(b,'war')-ST(a,'war')):[],row=o=>{const i=typeof mpFoeMe==='function'?mpFoeMe(o.id):-1,no=o.gdNo===G.turn;return `<div class="wd-m"><div class="line" style="gap:8px;align-items:center">${portraitHTML(o,38)}<span><b>${esc(o.name)}</b> <small class="muted">${o.age}세</small> ${personaTag(o)}<br><small class="muted">무력 ${ST(o,'war')} · 충성 ${Math.round(o.loyalty)} · 친밀 ${bondOf(me,o)} · 📍 ${esc(gdWhere(o))}</small></span></div><button class="small primary" ${no?'disabled':''} onclick="gdAskGo(${o.id})">${no?'이달에 거절함':i>=0?'권유하기 (상대 플레이어)':`권유하기 · ${Math.round(gdOdds(me,o)*100)}%`}</button></div>`;};
  modal(`<div class="modal-head"><h2>🛡 호위무사</h2><button onclick="closeModal()">닫기</button></div>${g?`<div class="nd-head">${portraitHTML(g,64)}<div><b style="font-size:17px">${esc(g.name)}</b> ${personaTag(g)}<br><small class="muted">무력 ${ST(g,'war')} · 충성 ${Math.round(g.loyalty)} · 📍 ${esc(gdWhere(g))} · ${G.turn-(g.gdS||0)}달째${g.injured>0?' · 다침':''}</small><br>${gdTrustTag(me,g)}</div></div>
      <label class="small"><input type="checkbox" ${me.gdX?'':'checked'} onchange="meOf().gdX=this.checked?0:1"> 내가 일기토에 나서게 되면 (호위무사가 더 셀 때) 대신 싸우게 한다</label><div class="line" style="margin-top:8px"><button class="small danger" onclick="gdFree()">호위를 거둔다</button></div>`:''}
    <p class="small muted">호위무사는 늘 곁에 머물고 출정과 회맹 길에도 함께 나섭니다. 싸움터에서 주군을 대신해 몸을 내던집니다. 일기토에 나서거나 자객을 막아 주고, 주군이 사로잡히면 가장 먼저 구하러 옵니다. 무력 ${GD.war} 이상이고 태수가 아닌 사람만 맡을 수 있습니다. <b style="color:#ffb38a">충성(60)과 친밀(20)이 낮은 사람을 곁에 두면 자객으로 돌변할 수 있으니 신중히 고르세요.</b></p>
    ${!gdMayLord(me)?'<p class="small">같은 고을에 있는 사람을 눌러 「🛡 호위무사 청하기」로 청할 수 있습니다.</p>':`<h4>${g?'다른 사람으로 바꾸기':'맡길 만한 사람'} <small class="muted">${me.king?'온 나라':'이 고을'}</small></h4><div class="wd-list">${L.slice(0,24).map(row).join('')||'<p class="small muted">맡길 만한 사람이 없습니다.</p>'}</div>`}`);}
function gdFree(){const g=gdOf(meOf());if(!g)return;gdEnd(g);addBond(meOf(),g,-5);const m=`${g.name}의 호위 일을 거두었다.`;logMsg('🛡 '+m,'event');toast(m);gdSay([g],`🛡 ${cJo(meOf().name,'이','가')} 나의 호위 일을 거두었다.`);refreshAll();gdDialog();}
function gdAskGo(id){const me=meOf(),o=OFF(id);if(!o||!gdMayLord(me)||!gdFit(me,o))return toast('지금은 맡길 수 없습니다');const i=typeof mpFoeMe==='function'?mpFoeMe(id):-1;
  if(i>=0){if(mpWaiting(i,'guard'))return toast('이미 권유했습니다. 답을 기다리는 중입니다');mpDeal(i,'guard',{},v=>{const x=OFF(id);if(v&&x&&gdFit(meOf(),x)){gdSet(meOf(),x);mpTell(`🛡 ${cJo(x.name,'이','가')} 나의 호위무사가 되었다!`,true);}else mpTell(`🛡 ${cJo(x?x.name:'상대','은','는')} 호위무사 자리를 사양했다.`);refreshAll();});toast('🛡 호위무사가 되어 달라고 권했습니다. 답을 기다립니다',4000);return;}
  if(o.gdNo===G.turn)return;let m;if(Math.random()<gdOdds(me,o)){gdSet(me,o);m=`${cJo(o.name,'이','가')} 칼을 바치며 맹세했다. “이 목숨 다할 때까지 곁을 지키겠습니다.”`;actSfx('bestow');}else{o.gdNo=G.turn;m=`${cJo(o.name,'은','는')} “과분한 자리입니다.” 하며 사양했다.`;actSfx('fail');}logMsg('🛡 '+m,'event');toast('🛡 '+m,4500);refreshAll();gdDialog();}
if(typeof MPD_ICON!=='undefined'){MPD_ICON.guard='🛡';const _at=mpAskText;mpAskText=function(d){if(d.k!=='guard')return _at.apply(this,arguments);const o=mpMeOff(d.from),me=meOf();return {n:'호위무사',y1:'예, 곁을 지키겠습니다',n0:'아니요',t:'호위무사가 되어 달라는 권유',h:`<b>${esc(o?o.name:'상대')}</b> 님이 나에게 호위무사가 되어 달라고 합니다. 받아들이면 주군이 있는 곳을 늘 볼 수 있고, 주군의 일기토와 자객을 대신 맞서며, 주군이 사로잡히면 구하러 갈 수 있습니다.${me&&me.gd!=null?' 지금 모시는 사람은 떠나게 됩니다.':''}`,no:o&&me&&o.nation===me.nation&&!me.king?'':'같은 나라의 신하일 때만 맡을 수 있습니다'};};}
// 컴퓨터 왕·태수가 나에게 권한다
async function gdComeAsk(ev,next){const l=OFF(ev.gdAsk),me=meOf(),go=()=>next&&next();if(!l||!me||l.status!=='active'||l.nation!==me.nation||me.king||me.gd!=null||gdOf(l)||me.status!=='active')return go();
  const v=await ask('🛡 호위무사가 되겠습니까?',`<div class="nd-head">${portraitHTML(l,72)}<div><b style="font-size:17px">${esc(l.name)}</b> ${personaTag(l)}<br><small class="muted">${l.king?'왕':'태수'} · 나와 친밀 ${bondOf(me,l)} · 📍 ${esc(gdWhere(l))}</small></div></div><p>“그대의 칼이라면 내 목숨을 맡길 수 있겠소. 내 호위무사가 되어 주시겠소?”</p><ul class="small"><li>주군이 있는 곳을 화면 위에서 늘 볼 수 있습니다.</li><li>주군의 일기토와 자객을 대신 맞서고, 주군이 출정하면 함께 나섭니다 (끌 수 있음).</li><li>주군이 사로잡히면 직접 구하러 갈 수 있습니다.</li><li>맡은 고을이 있으면 내놓습니다.</li></ul>`,[{label:'아니요',value:0},{label:'🛡 예, 곁을 지키겠습니다',value:1,cls:'primary'}]);
  if(v){gdSet(l,me);if(G.favor!=null&&l.king)G.favor=Math.min(100,G.favor+8);logMsg(`🛡 ${l.name}의 호위무사가 되었다.`,'big');toast(`🛡 ${l.name}의 호위무사가 되었습니다`,4000);sfx('fanfare');}else{addBond(me,l,-3);logMsg(`🛡 ${cJo(l.name,'이','가')} 권한 호위무사 자리를 사양했다.`,'event');}refreshAll();go();}
{const _md=matchDialog;matchDialog=function(ev,next){if(ev&&ev.gdAsk)return gdComeAsk(ev,next);return _md.apply(this,arguments);};}

/* ---------- 내가 호위무사일 때 ---------- */
function gdLordDialog(){const me=meOf(),l=gdLord(me);if(!l)return gdDialog();const cap=l.status==='captive',same=l.location===me.location,go=!me.travel&&!me.marching&&me.status==='active',p=cap?gdSaveOdds(me,l,true):0;
  modal(`<div class="modal-head"><h2>🛡 내가 모시는 주군</h2><button onclick="closeModal()">닫기</button></div><div class="nd-head">${portraitHTML(l,72)}<div><b style="font-size:17px">${esc(l.name)}</b> ${personaTag(l)}<br><small class="muted">${l.king?'왕':'태수'} · 나와 친밀 ${bondOf(me,l)} · ${G.turn-(me.gdS||0)}달째 모심</small><br><b style="color:${cap?'#ff9a8a':'#ffe9a8'}">📍 ${esc(gdWhere(l))}</b>${l.injured>0?' <span class="tag red">다침</span>':''}</div></div>
    <label class="small"><input type="checkbox" ${me.gdGo===0?'':'checked'} onchange="meOf().gdGo=this.checked?1:0"> 주군이 출정하거나 회맹에 가면 나도 함께 나선다</label>
    <div class="line" style="flex-wrap:wrap;gap:6px;margin-top:8px">${l.location?'<button onclick="gdShow()">🗺 지도에서 보기</button>':''}${!cap&&!same&&go?'<button class="primary" onclick="gdFollow()">🚶 주군 곁으로 간다</button>':''}${cap?`<button class="primary" ${!go||me.gdR===G.turn||mgNoAP()?'disabled':''} onclick="gdSaveGo()">🗝 주군을 구하러 간다 (${Math.round(p*100)}% · 행동력 1)</button>`:''}<button class="small danger" onclick="gdQuit()">호위무사를 그만둔다</button></div>
    ${cap?`<p class="small muted">${me.gdR===G.turn?'이달에는 이미 다녀왔습니다.':'실패하면 다치거나 붙잡힐 수 있습니다. 한 달에 한 번씩 다시 나설 수 있습니다.'}</p>`:''}`);}
function gdShow(){const l=gdLord(meOf());if(!l||!l.location)return;closeModal();if(UI.screen!=='strategy')enterStrategy();mapFocus(l.location);MV.sel=l.location;MV.overlayKey='';if(MV.cam.z<2.4)MV.cam.z=2.8;refreshAll();}
function gdFollow(){const l=gdLord(meOf());if(!l)return;closeModal();if(l.travel||l.marching)return toast('주군이 길 위에 있어 따라잡을 수 없습니다. 머무는 곳이 정해지면 가세요');goThere(l.location);}
async function gdQuit(){const me=meOf(),l=gdLord(me);if(!l||!await sureAsk('🛡 호위무사를 그만둔다',`${esc(cJo(l.name,'이','가'))} 서운해할 것입니다 (친밀 −15).`,'그만둔다'))return;gdEnd(me);addBond(me,l,-15);if(l.king&&G.favor!=null)G.favor=Math.max(0,G.favor-10);logMsg(`🛡 ${l.name}의 호위무사를 그만두었다.`,'event');gdSay([l],`🛡 ${cJo(me.name,'이','가')} 호위무사를 그만두고 떠났다.`,'war');closeModal();refreshAll();}

/* ---------- 구출 ---------- */
const gdSaveOdds=(g,l,direct)=>{const h=g.location&&l.location?hopsBetween(g.location,l.location):6;return clampN(rescueOdds(g,l,direct)+.12-Math.min(12,h)*.02,.08,.75);};
function gdSaveTry(g,l,direct){const by=l.captor,r=R(l.location),back=capOf(l.nation)||R(g.location);if(Math.random()<gdSaveOdds(g,l,direct)){rescueFree(l,back?back.id:g.location);g.location=l.location;addMerit(g,8);addBond(g,l,25);addFame(g,6,'사로잡힌 주군을 구해 냄');if(isMeAny(l.id))inSeatOfMe(l.id,()=>{G.pendingCapture=null;});if(G.nations[by])G.nations[by].relations[l.nation]=clampN((G.nations[by].relations[l.nation]||0)-10,-100,100);
    const s=`🗝 호위무사 ${cJo(g.name,'이','가')} ${r?r.displayName+'의 ':''}옥을 부수고 ${cJo(l.name,'을','를')} 구해 돌아왔다!`;gdSay([l,g],s,'big');if(!isMeAny(l.id)&&!isMeAny(g.id))logTo(l.nation,s,'event');return {ok:true,s};}
  let s=`${cJo(g.name,'이','가')} ${cJo(l.name,'을','를')} 구하러 ${r?r.displayName+'에 ':''}숨어들었으나 경비가 삼엄해 물러났다.`;const x=Math.random();if(x<.07&&G.nations[by]&&G.nations[by].alive&&!thSeat(g.id)){capture(g,by);s=`${cJo(g.name,'이','가')} ${cJo(l.name,'을','를')} 구하려다 함께 붙잡히고 말았다.`;}else if(x<.3){wound(g,x<.14);s+=' 그 와중에 다쳤다.';}
  gdSay([l,g],'🗝 '+s,'war');return {ok:false,s};}
function gdSaveGo(){const me=meOf(),l=gdLord(me);if(!l||l.status!=='captive'||me.gdR===G.turn||me.status!=='active'||me.travel||me.marching)return;if(!mgAP())return;me.gdR=G.turn;const r=gdSaveTry(me,l,true);toast((r.ok?'':'🗝 ')+r.s,5000);actSfx(r.ok?'win':'fail');refreshAll();r.ok?closeModal():gdLordDialog();}

/* ---------- 달마다 ---------- */
function gdMonthly(){for(const g of G.officers.slice()){if(g.gd==null)continue;const l=gdLord(g);if(g.status==='dead'||!l||l.status==='dead'||g.king||!gaOK(l,g)||l.status==='ronin'||g.status==='ronin'){if(l&&l.status==='dead'&&g.status==='active')gdSay([g],`🛡 모시던 ${cJo(l.name,'이','가')} 세상을 떠났다. 지키지 못한 칼이 무겁다.`,'war');gdEnd(g);continue;}
    if(G.regions.some(r=>r.governor===g.id)){gdEnd(g);gdSay([l,g],`🛡 ${cJo(g.name,'이','가')} 태수가 되어 ${l.name}의 호위에서 물러났다.`);continue;}
    if(g.status!=='active')continue;addBond(l,g,1);const hum=isMeAny(g.id);if(!hum)g.loyalty=Math.min(100,isMeAny(l.id)?g.loyalty+1:Math.max(80,g.loyalty));
    if(l.status==='captive'){if(!hum&&!g.travel&&!g.marching&&!(g.injured>0))gdSaveTry(g,l,false);else if(hum)gdSay([g],`🗝 주군 ${cJo(l.name,'이','가')} ${gdWhere(l)}. 화면 위 🛡 표시를 눌러 구하러 갈 수 있다.`,'war');continue;}
    if(l.status!=='active'||hum||g.hit)continue;if(g.gdF){gaStay(l,g);continue;}if(!g.travel&&!g.marching&&!l.travel&&!l.marching&&l.location&&g.location!==l.location)g.location=l.location;}
  // 컴퓨터 왕과 태수도 호위무사를 둔다
  for(const n of NATION_IDS){const N=G.nations[n];if(!realNation(n)||N.raider)continue;const K=kingOf(n),L=[K,...G.regions.filter(r=>r.owner===n&&r.governor).map(r=>OFF(r.governor))].filter((x,i,a)=>x&&x.status==='active'&&a.indexOf(x)===i);
    for(const l of L){if(isMeAny(l.id)||gdOf(l)||Math.random()>(l.king?.18:.02))continue;const o=officersOf(n).filter(o=>gdFit(l,o)&&!o.travel&&!o.marching&&(l.king||o.location===l.location)&&(!isMeAny(o.id)||!((o.gdT||0)>G.turn)&&bondOf(l,o)>=20)).sort((a,b)=>ST(b,'war')+bondOf(l,b)/3-ST(a,'war')-bondOf(l,a)/3)[0];if(!o)continue;
      if(isMeAny(o.id)){o.gdT=G.turn+12;inSeatOfMe(o.id,()=>{(G.pending=G.pending||[]).push({kind:'match',gdAsk:l.id});});continue;}if(isMeAny(l.id))continue;gdSet(l,o);if(l.king)logTo(n,`🛡 ${cJo(l.name,'이','가')} ${cJo(o.name,'을','를')} 호위무사로 삼았다.`,'event');}}}
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);if(worldPass())try{gdMonthly();}catch(e){console.error(e);}return r;};}

/* ---------- 출정에 함께 나선다 ---------- */
{const _om=_orderMarch;_orderMarch=function(nation,from){const res=_om.apply(this,arguments);try{const m=res&&res.ok&&res.march;if(m)for(const id of m.officers.slice()){const l=OFF(id),g=l&&gdOf(l);if(!g||m.officers.includes(g.id)||g.status!=='active'||g.nation!==nation||g.location!==from||g.travel||g.marching||g.injured>0||thSeat(g.id)&&g.gdGo===0)continue;m.officers.push(g.id);g.busy=true;g.marching=true;res.msg+=` · 호위무사 ${g.name} 동행`;if(thSeat(g.id))gdSay([g],`🛡 주군 ${cJo(l.name,'을','를')} 따라 ${wRo(R(m.to).displayName)} 출정했다.`,'war');}}catch(e){console.error(e);}return res;};}

/* ---------- 싸움터: 화를 대신 입는다 ---------- */
// 실시간 전투가 끝나 다친 사람 목록을 만들 때 (battle.js finishBattle에서 부름)
function gdCas(res){try{for(const g of B.gdHurt||[])if(!res.offCas.some(c=>c.id===g.id))res.offCas.push(g);for(const c of res.offCas){const l=OFF(c.id),g=l&&l.id>=0&&gdDuty(l);if(!g||g.id===c.id||res.offCas.some(x=>x.id===g.id)||Math.random()>GD.save)continue;const s=`🛡 호위무사 ${cJo(g.name,'이','가')} 몸을 던져 ${cJo(l.name,'을','를')} 지켰다!`;c.id=g.id;if(c.fate==='dead'&&Math.random()<.6)c.fate='injured';gdSay([l,g],s,'big');}}catch(e){console.error(e);}}
function gdRestore(){for(const u of B&&B.units||[])if(u._lord){u.officer=u._lord;u._lord=null;}}
// 맡겨서 치른 전투와, 진 뒤에 붙잡힐 때
{const sub=(l,why)=>{if(!GD_AUTO||!l||Math.random()>GD.save)return null;const g=gdDuty(l);if(!g||g===l)return null;gdSay([l,g],`🛡 호위무사 ${cJo(g.name,'이','가')} ${why} ${cJo(l.name,'을','를')} 지켰다!`,'big');return g;};
  const _ab=applyBattle;applyBattle=function(){GD_AUTO++;try{return _ab.apply(this,arguments);}finally{GD_AUTO--;}};
  const _k=kill;kill=function(o,why,by){const g=GD_AUTO&&sub(o,'날아드는 창을 대신 받아');if(g)return Math.random()<.5?_k.call(this,g,'주군을 지키다 싸움터에서 전사했다',by):wound(g,true);return _k.apply(this,arguments);};
  const _w=wound;wound=function(o,sev){const g=GD_AUTO&&sub(o,'앞을 막아서');return g?_w.call(this,g,sev):_w.apply(this,arguments);};
  const _c=capture;capture=function(o,by){const g=GD_AUTO&&o&&o.nation!==by&&regionsOf(o.nation).some(r=>r.owner===o.nation)&&sub(o,'홀로 뒤를 막아');if(!g)return _c.apply(this,arguments);const home=capOf(o.nation)||regionsOf(o.nation)[0];const r=_c.call(this,g,by);if(home)o.location=home.id;o.marching=false;return r;};}
// 일기토: 주군 대신 나선다
{const _sd=startFieldDuel;startFieldDuel=function(mine,foe){if(B&&!B.duel&&!B.spec.duelMode&&!(B.hm&&B.hm.vs))for(const u of [mine,foe]){const l=u&&u.officer,g=l&&l.id>=0&&!l.gdX&&gdDuty(l);if(!g||ST(g,'war')<=ST(l,'war')||(B.gdHurt||[]).some(c=>c.id===g.id)||B.units.some(x=>x.isGen&&x.officer===g&&(x.dead||x.fled)))continue;u._lord=l;u.officer=g;addText(u.x,u.y-120,`🛡 ${g.name}: “내가 대신 상대하마!”`,'#fff6d0','#23405f',2.4);}return _sd.apply(this,arguments);};
  const _cc=duelCapChance;duelCapChance=function(win,lose){return lose&&lose._lord?0:_cc.apply(this,arguments);};
  const _dr=duelResult;duelResult=function(win,lose){const g=lose._lord&&lose.officer,hp=lose.hp,sway=lose.sway,p=g?_cc(win,lose):0;const r=_dr.apply(this,arguments);if(g){lose.hp=hp;lose.sway=sway;const cap=Math.random()<p;(B.gdHurt=B.gdHurt||[]).push({id:g.id,fate:cap?'captured':'injured',by:B.sides[win.side].nation});for(const x of B.units)if(x.isGen&&x.officer===g&&x!==lose&&!x.dead)x.hp=Math.max(1,Math.round((x.mhp||x.hp)*.15));if(lose.side===B.player)toast(`🛡 ${cJo(g.name,'이','가')} ${lose._lord.name} 대신 싸우다 ${cap?'사로잡혔다':'쓰러졌다'}. 주군은 무사하다`,4500);}gdRestore();return r;};}

/* ---------- 자객을 막아선다 ---------- */
const gdBlock=g=>clampN(.5+(ST(g,'war')-60)/100,.4,.92);
{const _ao=assassinOdds;assassinOdds=function(a,b){const p=_ao.apply(this,arguments),g=b&&gdDuty(b);return g&&g!==a?p*(1-gdBlock(g)):p;};
  const _ar=assassinResolve;assassinResolve=function(a,b,mode,win,sure){const g=!GD_SKIP&&gdDuty(b);if(!g||g===a)return _ar.apply(this,arguments);if(win==null)win=Math.random()<_ao(a,b,mode);if(!win||Math.random()>gdBlock(g))return _ar.call(this,a,b,mode,!!win,sure);
    const r=_ar.call(this,a,b,mode,false,sure);let s=`🛡 호위무사 ${cJo(g.name,'이','가')} 칼을 뽑아 막아섰다`;if(Math.random()<.35){wound(g,Math.random()<.3);s+=' (다침)';}s+=`. ${cJo(b.name,'은','는')} 무사하다.`;r.msg+=' '+s;addBond(b,g,6);gdSay([b,g],s,'big');return r;};}
const gdFoeOf=t=>{const g=gdDuty(t);return g&&g.id!==G.me?g:t;};// 내가 직접 노릴 때 앞을 막아서는 사람
// 나를 노린 자객 앞에 호위무사를 세운다. 반환 {msg, won}
async function gdMeet(a,me,mode){const g=gdDuty(me);if(!g)return null;let won;if(mode==='self'){const res=await soloDuel(R(me.location),g,{name:a.name,role:a.role,stats:{...a.stats,war:ST(a,'war')},sprite:a.sprite});won=!!res.won;}else won=Math.random()<Math.min(.95,gdBlock(g)+.12);
  addBond(me,g,8);if(!won)wound(g,true);else if(Math.random()<.2)wound(g,false);if(won&&mode==='self')return {won,g,msg:''};GD_SKIP=1;let r;try{r=assassinResolve(a,me,mode,won?false:Math.random()<.35);}finally{GD_SKIP=0;}const s=won?`🛡 ${cJo(g.name,'이','가')} 자객을 물리쳤다.`:`🛡 ${cJo(g.name,'이','가')} 막아서다 크게 다쳤다.`;logMsg(s,'big');return {won,g,msg:s+' '+r.msg};}

/* ---------- 화면 ---------- */
{const _lt=hereLocTag;hereLocTag=function(o){let h=_lt.apply(this,arguments);try{const me=meOf(),l=gdLord(me),g=!l&&gdOf(me);if(l)h+=` <span class="tb-loc ppl-n gd-tag${l.status==='captive'?' bad':''}" title="내가 모시는 주군이 있는 곳" onclick="event.stopPropagation();gdLordDialog()">🛡 ${esc(l.name)} · ${esc(gdWhere(l))}</span>`;else if(g)h+=` <span class="tb-loc ppl-n gd-tag" title="나의 호위무사" onclick="event.stopPropagation();gdDialog()">🛡 ${esc(g.name)}</span>`;}catch(e){}return h;};}
function gdCard(){const me=meOf(),l=gdLord(me),g=gdOf(me);if(!l&&!g&&!gdMayLord(me))return '';/* 그 밖의 사람은 인물 메뉴에서 청한다 (pact.js) */return `<div class="cmd"><h4>🛡 호위무사</h4>${l?`<p class="small">나는 <b>${esc(l.name)}</b>의 호위무사입니다. 📍 ${esc(gdWhere(l))}</p>`:g?`<p class="small"><b>${esc(cJo(g.name,'이','가'))}</b> 곁을 지킵니다. 무력 ${ST(g,'war')} · 📍 ${esc(gdWhere(g))}</p>`:'<p class="small muted">아직 호위무사를 두지 않았습니다.</p>'}<div class="line"><button class="${g||l?'':'primary'}" onclick="gdDialog()">${l?'주군 살피기':g?'호위무사 살피기':'호위무사 구하기'}</button></div></div>`;}
{const _od=officerDetail;officerDetail=function(id){const r=_od.apply(this,arguments);try{const o=OFF(id),l=gdLord(o),g=o&&gdOf(o),me=meOf(),kv=o&&document.querySelector('#modal-box .det-head .kv');if(kv){if(l)kv.insertAdjacentHTML('beforeend',`<span>모시는 주군</span><span>🛡 ${esc(l.name)}</span>`);if(g)kv.insertAdjacentHTML('beforeend',`<span>호위무사</span><span>🛡 ${esc(g.name)} <small class="muted">무력 ${ST(g,'war')}</small></span>`);if(me&&o!==me&&gdMayLord(me)&&gdFit(me,o)&&(me.king||o.location===me.location))kv.insertAdjacentHTML('beforeend',`<span>호위무사</span><span><button class="small" onclick="gdDialog()">🛡 곁에 두기…</button></span>`);}}catch(e){console.error(e);}return r;};}
// 내가 옮겨 가면 호위무사도 곧바로 따라온다
{const _ra=refreshAll;refreshAll=function(){try{if(G&&!MPX.pass&&!UI.monthRun){const me=meOf(),g=me&&me.status==='active'&&!me.travel&&!me.marching&&gdOf(me);if(g&&!thSeat(g.id)&&g.status==='active'&&g.nation===me.nation&&!g.travel&&!g.marching&&me.location&&g.location!==me.location&&!G.regions.some(r=>r.governor===g.id))g.location=me.location;}}catch(e){console.error(e);}return _ra.apply(this,arguments);};}
