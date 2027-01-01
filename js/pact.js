/* ============================================================================
   사람을 눌러 하는 부탁: 호위무사 청하기 · 자객 일 맡기기 · 맡은 일 보기
   - 인물을 눌러 나오는 메뉴의 「겨루기」 아래에 「호위무사」, 그 아래에 「은밀한 부탁」(자객·밀계)을 둔다
   - 호위무사: 왕·태수가 아니어도 청할 수 있다. 다른 나라 사람은 친밀 55 이상이거나 피붙이·의형제일 때. 그런 사람은 o.gdF=1 이고, 내 곁에 와서 머문다
     지키는 것은 같은 고을에 있을 때뿐이다 (gdSide, bodyguard.js 의 gdDuty)
   - 자객: o.hit={by 맡긴 이, t 노리는 이, pay 주기로 한 돈, half 먼저 준 돈, n 남은 달, at 향하는 고을, s 맡은 달, u 사람이 맡음, till 기한}
     컴퓨터 인물은 길이 먼 만큼 달이 걸려 닿은 뒤 스스로 칼을 든다. 사람이 맡으면 그 고을에 가서 그 인물을 눌러 노린다
   - 돈을 얹으면 승낙이 쉬워진다. 사람이 맡은 인물에게는 창으로 묻는다 (mpdeal)
   ============================================================================ */
const PACT={gd:[0,100,300,600],hit:[200,400,800,1500],bond:55,war:55};
const gaKin=(a,b)=>kinOf(a).includes(b)||isSworn(a,b)||!!(a.spouse&&a.spouse.from===b.id||b.spouse&&b.spouse.from===a.id);
const gaSpecial=(a,b)=>gaKin(a,b)||bondOf(a,b)>=PACT.bond;
const pactLove=o=>({ambit:1.35,sly:1.4,bold:1,cool:1,care:.9,warm:.7,loyal:.6,just:.5}[personaOf(o)]||1);// 돈에 끌리는 정도
const pactGold=(v,o)=>v>0?Math.min(.42,Math.sqrt(v)/58*pactLove(o)):0;
const pactPurse=()=>{const me=meOf();return huntPurse(me&&R(me.location),G.player);};
function pactPay(v,o){const me=meOf();huntPay(R(me.location),G.player,-v);if(o)o.pk=pkOf(o)+v;}
const pactFar=id=>{const i=typeof mpFoeMe==='function'?mpFoeMe(id):-1;return i;};
const pactLog=(ids,s,k)=>gdSay(ids.filter(Boolean),s,k);

/* ---------- 호위무사 청하기 ---------- */
function gaWhy(me,o){if(!me||!o||me===o)return '청할 수 없습니다';if(o.status!=='active')return '지금은 청할 수 없습니다';if(o.king)return '왕은 맡을 수 없습니다';if(me.gd===o.id)return '내가 지키는 사람입니다';if(o.gd!=null)return o.gd===me.id?'':`이미 ${cJo((OFF(o.gd)||{}).name||'다른 사람','을','를')} 지킵니다`;if(gdOf(o))return '스스로 호위를 둔 사람입니다';if(o.age<16)return '아직 어립니다';
  if(ST(o,'war')<GD.war)return `무력 ${GD.war} 이상이어야 합니다`;if(G.regions.some(r=>r.governor===o.id))return '고을을 맡은 태수입니다';if(o.env||o.hm||o.hit)return '다른 일을 맡고 있습니다';if(o.nation===me.nation)return me.king||bondOf(me,o)>=20||gaKin(me,o)?'':'친밀 20 이상이어야 합니다';
  if(!gaSpecial(me,o))return `다른 나라 사람은 친밀 ${PACT.bond} 이상`;return atWar(me.nation,o.nation)&&bondOf(me,o)<70&&!gaKin(me,o)?'두 나라가 적이라 어렵습니다 (친밀 70)':'';}
function gaOdds(me,o,v){const same=o.nation===me.nation,base=same?gdOdds(me,o)-(gdMayLord(me)?0:.12):.08+bondOf(me,o)/190-feudOf(me,o)/60+(gaKin(me,o)?.18:0)-(atWar(me.nation,o.nation)?.12:0)+({loyal:-.1,just:-.05,warm:.05}[personaOf(o)]||0);return clampN(base+pactGold(v,o),.03,.97);}
const pactPick=(name,L,pv,have,on)=>`<div class="pa-g">${L.map(v=>`<label class="${v>have?'off':''}"><input type="radio" name="${name}" value="${v}" ${v===on?'checked':''} ${v>have?'disabled':''}><span><b>${v?'금전 '+fmt(v):'말로만'}</b><small>${pv(v)}</small></span></label>`).join('')}</div>`;
const pactHead=(o,sub)=>`<div class="nd-head">${portraitHTML(o,64)}<div><b style="font-size:17px">${esc(o.name)}</b> ${personaTag(o)}<br><small class="muted">${sub}</small></div></div>`;
function gaDialog(id){const me=meOf(),o=OFF(id);if(!me||!o)return;if(o.gd===me.id)return gaFree();if(me.gd===o.id)return gdLordDialog();const e=gaWhy(me,o)||meetCheck(me,o);if(e)return toast(e);if(o.gdNo===G.turn)return toast(`${cJo(o.name,'은','는')} 이달에 이미 사양했습니다`);const i=pactFar(id),have=pactPurse(),cur=gdOf(me),f=o.nation!==me.nation;
  modal(`<h2>🛡 호위무사 청하기</h2>${pactHead(o,`${f?esc(o.nation)+' · ':''}무력 ${ST(o,'war')} · 친밀 ${bondOf(me,o)} · ${esc(relWord(me,o))}`)}<p>곁에서 자객과 일기토를 대신 막아 줍니다. <b>같은 고을에 있을 때만</b> 지킬 수 있습니다.</p>${cur?`<p class="small" style="color:#ffd36b">지금의 호위무사 ${esc(cJo(cur.name,'은','는'))} 물러나게 됩니다.</p>`:''}${f?`<p class="small muted">${esc(o.nation)}의 사람으로 남은 채 내 곁에 와서 머뭅니다. 두 나라가 싸우거나 사이가 멀어지면 돌아갑니다.</p>`:''}
    <h4>사례로 건넬 돈 <small class="muted">가진 돈 ${fmt(have)}</small></h4>${pactPick('pa-v',PACT.gd,v=>i>=0?(v?'받아들이면 건넵니다':'상대가 정합니다'):`승낙 ${Math.round(gaOdds(me,o,v)*100)}%`,have,0)}
    <div class="modal-btns"><button onclick="closeModal()">그만두기</button><button class="primary" id="pa-go">🛡 청한다</button></div>`,box=>{box.querySelector('#pa-go').onclick=()=>{const v=+(box.querySelector('[name=pa-v]:checked')||{value:0}).value;closeModal();gaGo(id,v);};});}
function gaSet(me,o,v){if(v)pactPay(v,o);gdSet(me,o);o.gdF=o.nation!==me.nation?1:0;if(o.gdF&&!thSeat(o.id))gaStay(me,o);}
function gaGo(id,v){const me=meOf(),o=OFF(id);if(!o||gaWhy(me,o)||pactPurse()<v)return toast('지금은 청할 수 없습니다');const i=pactFar(id);
  if(i>=0){if(mpWaiting(i,'guard'))return toast('이미 청했습니다. 답을 기다리는 중입니다');mpDeal(i,'guard',{v},a=>{const x=OFF(id),m=meOf();if(a&&x&&!gaWhy(m,x)){gaSet(m,x,Math.min(v,pactPurse()));mpTell(`🛡 ${cJo(x.name,'이','가')} 나의 호위무사가 되었다!`,true);}else mpTell(`🛡 ${cJo(x?x.name:'상대','은','는')} 호위무사 자리를 사양했다.`);refreshAll();});return toast('🛡 호위무사가 되어 달라고 청했습니다. 답을 기다립니다',4000);}
  let m;if(Math.random()<gaOdds(me,o,v)){gaSet(me,o,v);m=`${cJo(o.name,'이','가')} 칼을 바치며 맹세했다. “이 목숨 다할 때까지 곁을 지키겠습니다.”`;actSfx('bestow');}else{o.gdNo=G.turn;m=`${cJo(o.name,'은','는')} ${v>=300&&pactLove(o)<.8?'“돈으로 살 수 있는 칼이 아닙니다.”':'“과분한 자리입니다.”'} 하며 사양했다.`;actSfx('fail');}logMsg('🛡 '+m,'event');toast('🛡 '+m,4500);refreshAll();}
async function gaFree(){const g=gdOf(meOf());if(!g)return;const v=await ask('🛡 나의 호위무사',`${pactHead(g,`무력 ${ST(g,'war')} · 친밀 ${bondOf(meOf(),g)} · 📍 ${esc(gdWhere(g))} · ${G.turn-(g.gdS||0)}달째`)}<p>${esc(cJo(g.name,'이','가'))} 나를 지키고 있습니다. 호위를 그만두게 하시겠습니까?</p><p class="small muted">서운해할 수 있습니다 (친밀 −5).</p>`,[{label:'그대로 둔다',value:0,cls:'primary'},{label:'호위를 거둔다',value:1,cls:'danger'}]);if(!v||gdOf(meOf())!==g)return;gdEnd(g);addBond(meOf(),g,-5);const m=`${g.name}의 호위 일을 거두었다.`;logMsg('🛡 '+m,'event');toast(m);pactLog([g],`🛡 ${cJo(meOf().name,'이','가')} 나의 호위 일을 거두었다.`);refreshAll();}
// 다른 나라에서 온 호위무사: 곁에 와서 머문다
const gaStay=(l,g)=>{if(l&&l.status==='active'&&!l.travel&&!l.marching&&g.status==='active'&&!g.travel&&!g.marching){const p=whereOf(l);if(p)g.guest={loc:p,until:G.turn,host:l.id,gd:1};}};
const gaOK=(l,g)=>l.nation===g.nation||!!g.gdF&&G.nations[g.nation]&&G.nations[g.nation].alive!==false&&(gaKin(l,g)||bondOf(l,g)>=(atWar(l.nation,g.nation)?70:35));
{const _e=gdEnd;gdEnd=function(g){if(g){if(g.guest&&g.guest.gd)delete g.guest;g.gdF=0;g.gdStay=0;}return _e.apply(this,arguments);};}
{const _ra=refreshAll;refreshAll=function(){try{if(G&&!MPX.pass&&!UI.monthRun){const me=meOf(),g=me&&gdOf(me);if(g&&g.gdF&&!thSeat(g.id)&&!(g.guest&&g.guest.loc===whereOf(me)&&g.guest.until===G.turn))gaStay(me,g);const l=me&&me.gdF&&gdLord(me);if(l&&me.gdStay&&!(me.guest&&me.guest.until===G.turn&&me.guest.loc===whereOf(l)))gaStay(l,me);}}catch(e){console.error(e);}return _ra.apply(this,arguments);};}
// 사람이 맡은 호위무사가 다른 나라 주군 곁으로 간다
{const _f=gdFollow;gdFollow=function(){const me=meOf(),l=gdLord(me);if(!me.gdF||!l)return _f.apply(this,arguments);closeModal();if(l.travel||l.marching||l.status!=='active')return toast('주군이 길 위에 있어 따라잡을 수 없습니다');me.gdStay=me.gdStay?0:1;if(!me.gdStay){if(me.guest&&me.guest.gd)delete me.guest;toast('🛡 내 고을로 돌아왔습니다');}else{gaStay(l,me);toast(`🛡 ${R(whereOf(l)).displayName}에서 ${l.name} 곁을 지킵니다. 달마다 머뭅니다`,4500);}refreshAll();};
  const _d=gdLordDialog;gdLordDialog=function(){const r=_d.apply(this,arguments),me=meOf();if(me&&me.gdF&&me.gdStay){const L=document.querySelector('#modal-box .line');if(L){const b=L.querySelector('[onclick="gdFollow()"]');if(b)b.remove();L.insertAdjacentHTML('afterbegin','<button onclick="gdFollow()">🚶 내 고을로 돌아간다</button>');L.insertAdjacentHTML('beforebegin','<p class="small green">지금 주군 곁에 머물며 지키고 있습니다.</p>');}}return r;};}
{const _at=mpAskText;mpAskText=function(d){const r=_at.apply(this,arguments);if(d.k==='guard'&&r){const o=mpMeOff(d.from),me=meOf(),v=+d.a.v||0;if(v)r.h+=` 받아들이면 사례로 <b>금전 ${fmt(v)}</b>을 받습니다.`;if(o&&me){r.no=gaWhy(o,me)&&!me.gd?'지금은 맡을 수 없습니다':'';if(me.king)r.no='왕은 맡을 수 없습니다';}}
    if(d.k==='hit'){const o=mpMeOff(d.from),t=OFF(+d.a.t),me=meOf(),v=+d.a.v||0,far=t&&me?hopsBetween(me.location,whereOf(t)||t.location,12):0;return {n:'자객 일',t:'은밀한 부탁',h:`<b>${esc(o?o.name:'상대')}</b> 님이 <b>${esc(t?`${t.nation}의 ${t.name}`:'?')}</b>을(를) 없애 달라고 합니다. 선금 <b>금전 ${fmt(Math.floor(v/2))}</b>, 일이 끝나면 <b>${fmt(v-Math.floor(v/2))}</b>을 더 받습니다.<br><small class="muted">${t&&R(whereOf(t))?`지금 ${esc(R(whereOf(t)).displayName)}에 있습니다${far&&far<99?` (고을 ${far}곳 거리)`:''}. `:''}그 고을에 가서 그 인물을 누르면 노릴 수 있습니다.</small>`,y1:'🔪 맡겠다',n0:'거절한다',x:'<button data-v="2" title="거절하고, 노림을 받는 사람에게 누가 꾸민 일인지 알립니다">🤫 거절하고 귀띔한다</button>',no:!t||t.status!=='active'||!me||me.hit||me.king||t===me?'맡을 수 없습니다':'',lg:v=>v===1?'🔪 은밀한 부탁을 맡았다.':v===2?'🤫 은밀한 부탁을 거절하고 표적에게 알렸다.':'🔪 은밀한 부탁을 거절했다.'};}return r;};}

/* ---------- 자객 일 맡기기 ---------- */
MPD_ICON.hit='🔪';
function klrWhy(me,o){if(!me||!o||me===o)return '맡길 수 없습니다';if(o.status!=='active'||o.travel||o.marching)return '지금은 맡길 수 없습니다';if(o.king)return '왕에게는 맡길 수 없습니다';if(o.hit)return '이미 다른 일을 맡았습니다';if(o.injured>0)return '다쳐 있습니다';if(o.env||o.hm)return '다른 일을 맡고 있습니다';if(o.gd!=null&&o.gd!==me.id)return '누군가를 지키고 있습니다';if(G.regions.some(r=>r.governor===o.id)&&!thSeat(o.id))return '태수라 고을을 비울 수 없습니다';if(ST(o,'war')<PACT.war)return `무력 ${PACT.war} 이상이어야 합니다`;if(G.officers.some(x=>x.hit&&x.hit.by===me.id))return '이미 맡긴 일이 끝나지 않았습니다';return '';}
function klrOdds(me,o,t,v){if(gaKin(o,t))return 0;const own=kingOf(o.nation)===t;return clampN(-.06+bondOf(me,o)/170+(me.king&&me.nation===o.nation?.14:0)+({ambit:.14,sly:.18,bold:.04,cool:.06,care:-.1,loyal:own||t.nation===o.nation?-.25:.02,just:-.28,warm:-.22}[personaOf(o)]||0)+feudOf(o,t)/140+Math.min(.42,Math.sqrt(v)/105*pactLove(o))-Math.max(0,.4-klrWin(o,t))*.55-Math.min(.2,klrTrip(o,t)*.02)-bondOf(o,t)/85-(own?.45:t.nation===o.nation?.1:0)+(atWar(o.nation,t.nation)?.06:0),0,.95);}
const klrWin=(o,t)=>assassinOdds(o,t,'self');
const klrTrip=(o,t)=>{const a=whereOf(o)||o.location,b=whereOf(t)||t.location;return travelMonths(Math.min(40,hopsBetween(a,b,40)));};
const klrWhen=n=>n<=0?'이달 말':n+'달 뒤';
function klrTargets(me,o){return G.officers.filter(t=>t!==me&&t!==o&&t.status==='active'&&t.location&&realNation(t.nation)&&(t.age==null||t.age>=15));}
function klrDialog(id){const me=meOf(),o=OFF(id);if(!me||!o)return;const e=klrWhy(me,o)||meetCheck(me,o);if(e)return toast(e);if(o.hitNo===G.turn)return toast(`${cJo(o.name,'은','는')} 이달에 이미 고개를 저었습니다`);const i=pactFar(id),have=pactPurse(),A=klrTargets(me,o),foes=A.filter(t=>feudOf(me,t)>=20).sort((a,b)=>feudOf(me,b)-feudOf(me,a)),NS=[...(foes.length?['@']:[]),...new Set(A.map(t=>t.nation))].sort((a,b)=>(b==='@')-(a==='@')||(b===G.player)-(a===G.player)||a.localeCompare(b,'ko'));let n=NS[0],tid=0;
  modal(`<h2>🔪 자객 일 맡기기</h2>${pactHead(o,`무력 ${ST(o,'war')} · 친밀 ${bondOf(me,o)} · ${o.nation===G.player?'우리 사람':esc(o.nation)}`)}
    <div class="line pa-t"><select id="ht-n">${NS.map(x=>`<option value="${esc(x)}">${x==='@'?'😠 나와 원한이 있는 사람':esc(x)}</option>`).join('')}</select><select id="ht-t"></select></div><div id="ht-i" class="small pa-i"></div>
    <h4>줄 돈 <small class="muted">절반은 먼저, 나머지는 일이 끝나면 · 가진 돈 ${fmt(have)}</small></h4><div id="ht-v"></div><p class="small muted">들키면 맡긴 사람까지 드러날 수 있습니다. 맡을 사람이 노림을 받는 이와 가까우면 귀띔할 수도 있습니다.</p>
    <div class="modal-btns"><button onclick="closeModal()">그만두기</button><button class="danger" id="ht-go">🔪 맡긴다</button></div>`,box=>{const $n=box.querySelector('#ht-n'),$t=box.querySelector('#ht-t'),$i=box.querySelector('#ht-i'),$v=box.querySelector('#ht-v');let v=0;
      const draw=()=>{const t=OFF(tid);if(!t){$i.textContent='고를 사람이 없습니다';$v.innerHTML='';box.querySelector('#ht-go').disabled=true;return;}const r=R(whereOf(t)||t.location),k=klrTrip(o,t),g=gdOf(t),know=t.nation===G.player||r&&me.location===r.id;
          $i.innerHTML=`${portraitHTML(t,44)}<span><b>${esc(t.name)}</b> ${t.king?'왕':esc(t.role)} · 무력 ${ST(t,'war')} · 📍 ${esc(r?r.displayName:'?')}<br>${i>=0?`맡은 사람이 그 고을에 가서 직접 노립니다 (기한 ${klrDue(k)}달)`:`닿는 때 <b>${klrWhen(k)}</b> · 성공할 듯 <b>${Math.round(klrWin(o,t)*100)}%</b>`}${know?g?` · 🛡 호위무사 ${esc(g.name)}`:' · 호위 없음':''}</span>`;
          const ps=PACT.hit;if(!v||v>have)v=ps.filter(x=>Math.ceil(x/2)<=have)[0]||0;$v.innerHTML=pactPick('ht-p',ps,x=>i>=0?'상대가 정합니다':`승낙 ${Math.round(klrOdds(me,o,t,x)*100)}%`,have*2,v);$v.querySelectorAll('input').forEach(q=>q.onchange=()=>{v=+q.value;});box.querySelector('#ht-go').disabled=!v;};
      const fill=()=>{const L=n==='@'?foes:A.filter(t=>t.nation===n).sort((a,b)=>(b.king?1:0)-(a.king?1:0)||feudOf(me,b)-feudOf(me,a)||a.name.localeCompare(b.name,'ko'));$t.innerHTML=L.map(t=>`<option value="${t.id}">${esc(t.name)}${t.king?' (왕)':''}${feudOf(me,t)>=20?' 😠':''}</option>`).join('');tid=L[0]?L[0].id:0;draw();};
      $n.onchange=()=>{n=$n.value;fill();};$t.onchange=()=>{tid=+$t.value;draw();};fill();box.querySelector('#ht-go').onclick=()=>{closeModal();klrGo(id,tid,v);};});}
const klrDue=k=>k*2+5;
function klrSet(me,o,t,v,u){const half=Math.min(Math.ceil(v/2),pactPurse()),n=u?0:klrTrip(o,t);if(half>0)pactPay(half,o);o.hit={by:me.id,t:t.id,pay:v,half,n,at:whereOf(t)||t.location,home:o.location,s:G.turn,till:G.turn+klrDue(klrTrip(o,t)),...(u?{u:1}:{})};if(!u){o.travel=true;o.busy=true;}}
function klrGo(id,tid,v){const me=meOf(),o=OFF(id),t=OFF(tid);if(!o||!t||klrWhy(me,o)||pactPurse()<Math.ceil(v/2))return toast('지금은 맡길 수 없습니다');const i=pactFar(id);
  if(i>=0){if(mpWaiting(i,'hit'))return toast('이미 부탁했습니다. 답을 기다리는 중입니다');mpDeal(i,'hit',{t:tid,v},a=>{const x=OFF(id),y=OFF(tid),m=meOf();if(a===1&&x&&y&&!klrWhy(m,x)&&y.status==='active'){klrSet(m,x,y,v,1);mpTell(`🔪 ${cJo(x.name,'이','가')} 부탁을 맡았다.`,true);}else{addBond(m,x,-3);mpTell(`🔪 ${cJo(x?x.name:'상대','은','는')} 은밀한 부탁을 거절했다.`);}refreshAll();});return toast('🔪 은밀히 뜻을 전했습니다. 답을 기다립니다',4000);}
  let m;if(Math.random()<klrOdds(me,o,t,v)){klrSet(me,o,t,v);m=`${cJo(o.name,'이','가')} 말없이 고개를 끄덕이고 어둠 속으로 떠났다. (${klrWhen(o.hit.n)}에 닿는다)`;actSfx('plot');}
  else{o.hitNo=G.turn;addBond(me,o,-4);m=`${cJo(o.name,'은','는')} ${gaKin(o,t)?'“나더러 그 사람을 해치라는 말이오?” 하며 크게 노했다.':'“못 들은 것으로 하겠소.” 하며 물러났다.'}`;actSfx('fail');if(Math.random()<(gaKin(o,t)?.9:bondOf(o,t)>=35||personaOf(o)==='just'||kingOf(o.nation)===t?.4:.06)){klrTell(o,t,me);m+=' 입단속이 될지 걱정이다.';}}
  logMsg('🔪 '+m,'event');toast('🔪 '+m,4500);refreshAll();}
// 표적에게 누가 꾸민 일인지 알린다
function klrTell(o,t,by){if(!t||!by)return;addBond(o,t,15);addFeud(t,by,35);if(t.nation!==by.nation&&G.nations[t.nation]&&G.nations[t.nation].relations)G.nations[t.nation].relations[by.nation]=clampN((G.nations[t.nation].relations[by.nation]||0)-10,-100,100);pactLog([t],`🤫 ${cJo(o.name,'이','가')} 은밀히 귀띔했다 — ${cJo(by.name,'이','가')} 나를 해치려고 사람을 구하고 있다!`,'war');}
MPD_ACT.hit=(d,v)=>{if(v!==2)return;const by=mpMeOff(d.from),t=OFF(+d.a.t),me=meOf();if(!by||!t)return;klrTell(me,t,by);refreshAll();};

/* ---------- 내가 맡았을 때 ---------- */
// 지금 그 사람을 직접 노릴 수 있는 곳에 있는가: 1 같은 고을, 2 그 성안에 숨어 있음
function klrNear(me,t){const p=whereOf(t)||t.location,f=infilOf();if(t.travel||t.marching||me.status!=='active')return 0;if(f)return f.r===p?2:0;return !me.travel&&!me.marching&&whereOf(me)===p?1:0;}
function klrStrike(id){const me=meOf(),t=OFF(id);if(!me||!t||!me.hit||me.hit.t!==id)return;const k=klrNear(me,t);if(!k)return toast('그 인물이 있는 고을에 가야 합니다');if(k===2)return infilMeetDo('kill',id);
  const by=OFF(me.hit.by);return ask('🗡 칼을 품고 다가간다',`${personalEventArt('assassinationAttempt')}<p><b>${esc(t.name)}</b>(무력 ${ST(t,'war')})을(를) 노립니다. 일기토로 겨루며 행동력 ${apOf('assassinSelf')}이 듭니다.</p><p class="small muted">${by?esc(by.name)+'의 부탁입니다. ':''}들키면 공과 관등을 잃고, 그 사람의 피붙이와 벗이 원한을 품습니다.</p>`,[{label:'물러난다',value:0},{label:'🗡 노린다',value:1,cls:'danger'}]).then(v=>{if(v)assassinTry(id,'self');});}
function klrDrop(ask0){const me=meOf();if(!me||!me.hit)return;const by=OFF(me.hit.by);ask('🔪 맡은 일을 그만둔다',`<p>${by?esc(cJo(by.name,'이','가')):'맡긴 사람이'} 크게 실망합니다 (친밀 −15). 받은 선금 ${fmt(me.hit.half||0)}은 돌려줍니다.</p>`,[{label:'계속한다',value:0,cls:'primary'},{label:'그만둔다',value:1,cls:'danger'}]).then(v=>{if(!v||!me.hit)return;const h=me.hit,b=Math.min(pkOf(me),h.half||0);me.pk=pkOf(me)-b;if(by){by.pk=pkOf(by)+b;addBond(me,by,-15);pactLog([by],`🔪 ${cJo(me.name,'이','가')} 맡은 일을 그만두고 선금을 돌려보냈다.`,'war');}me.hit=null;logMsg('🔪 맡은 자객 일을 그만두었다.','event');closeModal();refreshAll();});}
// 컴퓨터가 나에게 맡긴다
async function klrCome(ev,next){const go=()=>{refreshAll();next&&next();},q=ev.hitAsk,by=OFF(q.by),t=OFF(q.t),me=meOf();if(!by||!t||!me||me.hit||me.king||by.status!=='active'||t.status!=='active')return go();const half=Math.ceil(q.v/2),r=R(whereOf(t)||t.location),v=await ask('🌙 은밀한 부탁',`${pactHead(by,`${by.king?'왕':esc(by.role)} · 나와 친밀 ${bondOf(me,by)}`)}<p>“${esc(t.nation)}의 <b>${esc(t.name)}</b>… 그자가 살아 있는 한 내가 발을 뻗고 잘 수 없소. 그대의 칼을 빌려 주시오.”</p><p class="small muted">선금 금전 ${fmt(half)}, 일이 끝나면 ${fmt(q.v-half)} · 지금 ${esc(r?r.displayName:'?')}에 있음 · 기한 ${klrDue(klrTrip(me,t))}달. 그 고을에 가서 그 인물을 누르면 노릴 수 있습니다.</p>`,[{label:'거절한다',value:0},{label:'🤫 거절하고 귀띔한다',value:2},{label:'🔪 맡겠다',value:1,cls:'primary'}]);
  if(v===1){me.pk=pkOf(me)+half;me.hit={by:by.id,t:t.id,pay:q.v,half,n:0,at:r?r.id:0,home:me.location,s:G.turn,till:G.turn+klrDue(klrTrip(me,t)),u:1};addBond(me,by,4);logMsg(`🔪 ${by.name}의 은밀한 부탁을 맡았다 — ${t.nation}의 ${t.name}. 선금 ${fmt(half)}을 받았다.`,'event');toast('🔪 「임무」 창에서 표적이 있는 곳을 볼 수 있습니다',4000);}
  else if(v===2){klrTell(me,t,by);addBond(me,by,-20);logMsg(`🤫 ${by.name}의 부탁을 거절하고 ${t.name}에게 알렸다.`,'event');}else addBond(me,by,-4);go();}
{const _md=matchDialog;matchDialog=function(ev,next){if(ev&&ev.hitAsk)return klrCome(ev,next);return _md.apply(this,arguments);};}

/* ---------- 달마다 ---------- */
function klrHome(o){if(!o.hit)return;if(!o.hit.u){o.travel=false;o.busy=false;const h=R(o.hit.home),r=h&&h.owner===o.nation?h:capOf(o.nation)||regionsOf(o.nation)[0];if(r&&o.status==='active')o.location=r.id;}o.hit=null;}
function klrPaid(o,h){const by=OFF(h.by),rest=h.pay-(h.half||0);if(!by||rest<=0)return 0;let got=Math.min(pkOf(by),rest);by.pk=pkOf(by)-got;const r=capOf(by.nation);if(got<rest&&r&&by.status==='active'){const x=Math.min(r.gold||0,rest-got);r.gold-=x;got+=x;}o.pk=pkOf(o)+got;if(got<rest){addBond(o,by,-12);return got;}addBond(o,by,8);return got;}
function klrDone(o,win){const h=o.hit,by=OFF(h.by),t=OFF(h.t),tn=t?t.name:'표적';if(win){const g=klrPaid(o,h);pactLog([by],`🔪 ${cJo(o.name,'이','가')} 맡은 일을 마쳤다 — ${cJo(tn,'이','가')} 쓰러졌다.${g?` 남은 돈 ${fmt(g)}을 건넸다.`:''}`,'big');if(h.u)pactLog([o],`🔪 ${by?by.name:'맡긴 사람'}에게서 남은 돈 ${fmt(g)}을 받았다.`,'big');}klrHome(o);}
function klrFail(o,why,cut){const h=o.hit,by=OFF(h.by);if(by&&cut)addBond(o,by,-cut);pactLog([by,h.u?o:null],`🔪 ${h.u?cJo(o.name,'이','가')+' 맡은 일':`${o.name}에게 맡긴 일`}이 틀어졌다 — ${why}`,'war');klrHome(o);}
function klrSlain(o,t){return t&&t.status==='dead'&&t.slain&&t.slain.a===o.id;}
function klrMonthly(){for(const o of G.officers.slice()){const h=o.hit;if(!h)continue;const t=OFF(h.t),by=OFF(h.by);if(o.status!=='active'){if(o.status==='captive'&&h.u&&klrSlain(o,t)){klrDone(o,true);continue;}/* 해치우고 붙잡힌 사람도 남은 돈은 받는다 */if(o.status!=='captive'||!h.u){pactLog([by],`🔪 ${o.name}에게서 소식이 끊겼다.`,'war');o.travel=false;o.hit=null;}continue;}
    if(!t||t.status!=='active'){if(klrSlain(o,t))klrDone(o,true);else if(t&&t.status==='captive'&&G.turn<h.till)continue;else klrFail(o,`${cJo(t?t.name:'표적','은','는')} 이미 손댈 것도 없게 되었다.`,0);continue;}
    if(h.u){if(G.turn>=h.till)klrFail(o,`기한이 지나도록 ${cJo(t.name,'을','를')} 어쩌지 못했다.`,8);continue;}
    if(h.met){klrFail(o,`${cJo(t.name,'은','는')} 살아남았다.`,0);continue;}
    if(h.n>0){h.n--;continue;}if(t.travel||t.marching){h.w=(h.w||0)+1;if(h.w>6)klrFail(o,`${cJo(t.name,'이','가')} 길 위에 있어 끝내 만나지 못했다.`,0);continue;}
    const p=whereOf(t)||t.location;if(p!==h.at){h.n=travelMonths(Math.min(40,hopsBetween(h.at,p,40)));h.at=p;if(h.n>0){h.n--;continue;}}
    if(isMeAny(t.id)){h.met=1;inSeatOfMe(t.id,()=>{(G.pending=G.pending||[]).push({kind:'match',assassin:true,a:o.id,mode:'self'});});continue;}
    const x=assassinResolve(o,t,'self');if(x.dead){if(x.caught&&by&&Math.random()<.4)klrOut(o,t,by);klrDone(o,true);continue;}
    let s=x.hurt?`${cJo(t.name,'이','가')} 크게 다쳤으나 목숨은 건졌다.`:`${cJo(t.name,'은','는')} 무사하다.`;if(x.caught&&by&&Math.random()<.5){klrOut(o,t,by);s+=' 내가 시킨 일이라는 것까지 드러났다!';}if(x.caught&&t.nation!==o.nation&&o.status==='active'&&Math.random()<.35){pactLog([by],`🔪 ${o.name}에게 맡긴 일이 틀어졌다 — ${s} ${cJo(o.name,'은','는')} 붙잡혔다.`,'war');o.travel=false;o.busy=false;o.location=p;o.hit=null;capture(o,t.nation);continue;}klrFail(o,s,0);}}
// 맡긴 사람까지 드러났다
function klrOut(o,t,by){const L=t.status==='dead'?kinOf(t).concat(swornOf(t)).filter(x=>x!==by):[t];for(const x of L)addFeud(x,by,35);if(t.nation!==by.nation&&G.nations[t.nation]&&G.nations[t.nation].relations)G.nations[t.nation].relations[by.nation]=clampN((G.nations[t.nation].relations[by.nation]||0)-20,-100,100);logTo([...new Set([t.nation,by.nation])],`😠 ${cJo(t.name,'을','를')} 노린 칼 뒤에 ${cJo(by.name,'이','가')} 있었다는 것이 드러났다.`,'war');}
// 원한이 깊은 왕과 벗이 가끔 나에게 맡긴다
function klrRoll(){const me=meOf();if(!me||me.king||me.status!=='active'||me.hit||me.travel||me.marching||isWander()||ST(me,'war')<60||(me.hitT||0)>G.turn||Math.random()>.07||(G.pending||[]).some(e=>e.hitAsk))return;const C=G.officers.filter(o=>o!==me&&!isMeAny(o.id)&&o.status==='active'&&o.nation===me.nation&&(o.king||o.location===me.location)&&bondOf(me,o)>=18&&personaOf(o)!=='just');const P=[];for(const by of C)for(const t of G.officers)if(t!==by&&t!==me&&t.status==='active'&&t.location&&feudOf(by,t)>=40&&!gaKin(me,t))P.push([by,t]);if(!P.length)return;const [by,t]=pick(P);me.hitT=G.turn+10;(G.pending=G.pending||[]).push({kind:'match',hitAsk:{by:by.id,t:t.id,v:rint(4,12)*50*(t.king?2:1)}});}
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);try{if(worldPass())klrMonthly();if(seatPass())klrRoll();}catch(e){console.error(e);}return r;};}
// 혼자 하는 판에서는 해치운 자리에서 바로 셈을 치른다
{const _er=assassinEventResult;assassinEventResult=function(){const me=G&&meOf();if(me&&me.hit&&!MPX.on&&klrSlain(me,OFF(me.hit.t)))klrDone(me,true);return _er.apply(this,arguments);};}
// 숨어들어 노릴 때도 호위무사가 막는다
{const _ic=infilMeetChance;infilMeetChance=function(k,o){const p=_ic.apply(this,arguments),g=k==='kill'&&gdDuty(o);return g&&g!==meOf()?p*(1-gdBlock(g)):p;};
  const _im=infilMeet;infilMeet=function(k,id){const o=OFF(id),g=k==='kill'&&o&&gdDuty(o),r=_im.apply(this,arguments);if(g&&g!==meOf()&&r&&r.assassination&&!r.assassination.dead&&!r.assassination.hurt){r.msg+=` 🛡 호위무사 ${cJo(g.name,'이','가')} 앞을 막아섰다.`;addBond(o,g,4);}return r;};}

/* ---------- 인물 메뉴 ---------- */
{const _qm=quickMeet;quickMeet=function(id,ev){const r=_qm.apply(this,arguments),box=$('quick-meet'),o=OFF(id),me=meOf();if(!box||!o||!me||o===me)return r;const d=box.querySelector('[data-q="detail"]'),L=[],mk=(c,h,f,t,no)=>{const b=document.createElement('button');b.className=c;b.innerHTML=h;if(t)b.title=t;if(no)b.classList.add('dim');b.onclick=e=>{e.stopPropagation();if(no)return toast(`${b.textContent.trim()} — ${no}`,3500);closeQuick();f();};return b;},near=!meetCheck(me,o);
    if(me.hit&&me.hit.t===id){const k=klrNear(me,o),p=R(whereOf(o)||o.location);L.push(k?mk('qm-hit','🗡 칼을 품고 노린다 <span class="small muted">맡은 일</span>',()=>klrStrike(id)):mk('qm-hit',`🔪 맡은 일의 표적 <span class="small muted">${p?esc(p.displayName)+'에 가야 함':''}</span>`,()=>p&&p.owner!==G.player&&!isWander()?infilMenu(p.id):jbMap(p.id),'그 고을에 가거나 숨어들면 노릴 수 있습니다'));}
    if(o.gd===me.id)L.push(mk('qm-gd on','🛡 나의 호위무사 <span class="small muted">누르면 거두기</span>',()=>gaFree()));else if(me.gd===id)L.push(mk('qm-gd on','🛡 내가 지키는 사람',()=>gdLordDialog()));
    else if(near){const w=gaWhy(me,o)||(o.gdNo===G.turn?'이달에 사양함':'');L.push(mk('qm-gd','🛡 호위무사 청하기',()=>gaDialog(id),w||'곁에서 나를 지켜 달라고 청합니다',w));}
    const mg=box.querySelector('.qm-mgb');
    if(near){const w=klrWhy(me,o)||(o.hitNo===G.turn?'이달에 거절함':'');if(!mg)L.push(mk('qm-ht','🌑 은밀한 부탁…',()=>klrDialog(id),w||'자객 일을 맡깁니다',w));
      else{const b=mk('qm-ht','🌑 은밀한 부탁…',()=>0);mg.remove();b.onclick=e=>{e.stopPropagation();const s=document.createElement('div');s.className='qm-sub';s.append(mg,mk('qm-ht','🔪 자객 일 맡기기',()=>klrDialog(id),w,w));(b.closest('.qm-two')||b).after(s);b.remove();fit();};L.push(b);}}
    const sp=box.querySelector('.qm-spar');for(const b of L)d?d.before(b):box.append(b);if(me.hit&&me.hit.t===id&&L[0]){const f=box.querySelector('button');if(f&&f!==L[0])f.before(L[0]);}
    // 짧은 단추 둘은 한 줄에 놓아 메뉴가 길어지지 않게 한다
    const two=(a,b)=>{if(!a||!b)return;const w=document.createElement('div');w.className='qm-two';a.before(w);w.append(a,b);for(const x of [a,b]){const s=x.querySelector('.small');if(s){if(!x.title)x.title=s.textContent;s.remove();}if(x.disabled){const t=x.title;x.disabled=false;x.classList.add('dim');x.onclick=e=>{e.stopPropagation();toast(`${x.textContent.trim()} — ${t}`,3500);};}}};
    {const c=[...box.querySelectorAll(':scope>[data-cq]')];if(c.length===2)two(c[0],c[1]);two(box.querySelector(':scope>.qm-gd:not(.on)'),box.querySelector(':scope>.qm-ht'));const w=box.querySelector(':scope>[data-w="open"]:disabled');if(w&&!wineSum(me))w.remove();}
    const fit=()=>{const t=parseFloat(box.style.top)||0;box.style.top=Math.max(8,Math.min(t,innerHeight-box.offsetHeight-8))+'px';};fit();return r;};}

/* ---------- 맡은 일 보기 ---------- */
{const _jl=jbList;jbList=function(){const L=_jl.apply(this,arguments),me=meOf();if(!me||!G||G.over)return L;const A=[];
    if(me.hit){const t=OFF(me.hit.t),by=OFF(me.hit.by),p=t&&R(whereOf(t)||t.location),k=t&&klrNear(me,t);A.push({ic:'🔪',t:`암살 의뢰 — ${esc(t?`${t.nation}의 ${t.name}`:'?')}`,s:`${esc(by?by.name:'누군가')}의 부탁 · 남은 돈 ${fmt(me.hit.pay-(me.hit.half||0))}<br><span class="muted">${k?'지금 그 고을에 있습니다. 바로 노릴 수 있습니다':'그 고을에 가거나 숨어들어 그 인물을 누르면 노릴 수 있습니다'}</span>`,left:me.hit.till-G.turn,at:p?[p.id]:[],b:`${k?`<button class="small danger" onclick="closeModal();klrStrike(${t.id})">🗡 노린다</button>`:''}<button class="small" onclick="klrDrop()">그만두기</button>`});}
    const l=gdLord(me);if(l)A.push({ic:'🛡',t:`${esc(l.name)} 호위`,s:`${gdDuty(l)===me?'<b class="green">같은 고을에서 지키고 있습니다</b>':'<b class="red">떨어져 있어 지킬 수 없습니다</b>'} · ${G.turn-(me.gdS||0)}달째`,left:null,at:l.location&&l.status!=='dead'?[whereOf(l)||l.location]:[],b:'<button class="small" onclick="closeModal();gdLordDialog()">주군 살피기</button>'});
    const e=envMe();if(e&&ENVK[e.kind])A.push({ic:'📜',t:`사신 — ${esc(e.to)}에 ${ENVK[e.kind].n}`,s:`<span class="muted">${{go:`${envWhen(e.eta)} 도착`,stay:'왕을 만나 뜻을 전하세요',wait:'답을 기다립니다',back:`${envWhen(e.eta)} 귀국`}[e.step]||''}</span>`,left:null,at:[e.rid]});
    if(G.haul&&!isWander())A.push({ic:'🚚',t:'수송 임무',s:`${esc(R(G.haul.rid).displayName)}에 ${haulAmt(G.haul.kg,G.haul.kf)}<br><span class="muted">${esc(G.haul.why||'')}</span>`,left:G.haul.s+G.haul.D-G.turn,at:[G.haul.rid],b:'<button class="small" onclick="closeModal();haulDialog()">임무 보기</button>'});
    for(const o of G.officers)if(o.hit&&o.hit.by===me.id){const t=OFF(o.hit.t);A.push({ic:'🌑',t:`${esc(o.name)}에게 맡긴 일`,s:`${esc(t?t.name:'?')}을(를) 노립니다<br><span class="muted">${o.hit.u?'맡은 사람이 틈을 보고 있습니다':`${klrWhen(o.hit.n)}에 닿습니다`}</span>`,left:o.hit.u?o.hit.till-G.turn:null,at:[],sub:1});}
    return [...A.filter(x=>!x.sub),...L,...A.filter(x=>x.sub)];};
  const _lf=jobsDialog;jobsDialog=function(){const r=_lf.apply(this,arguments);return r;};}
