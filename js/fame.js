'use strict';
// ============================================================
//  명성 · 주막 의뢰 · 삽화가 있는 사건
//  명성: 인물마다 쌓인다(o.fame). 내 인물의 명성이 높으면 행동력·인재·외교·민심·충성에 득을 본다.
//  주막 의뢰: 내가 있는 고을 주막에 달마다 올라오는 일. 맹수 퇴치·산적/해적/도적 소탕은 실제 전투로 치를 수 있다.
//  사건: 도적·산적·해적 습격과 메뚜기떼·홍수·지진·가뭄이 우리 고을에 나면 삽화와 함께 대응을 고른다.
// ============================================================
/* 명성 등급 (4번째 값 = 행동력 보너스): 행동력은 오래 쌓아야 늘도록 띄엄띄엄 */
const FAME_TIERS=[[0,'무명','🌱',0],[30,'알려진 사람','🍃',0],[80,'이름난 사람','🌿',0],[160,'명망가','🌳',1],[300,'호걸','⚔',1],[500,'영웅','🏅',1],[800,'대영웅','🎖',2],[1200,'전설','🐉',2],[1800,'천하의 전설','👑',2]];
const fameOf=o=>o?Math.round(o.fame||0):0;
const myFame=()=>fameOf(typeof meOf==='function'?meOf():null);
function fameTier(f){let i=0;FAME_TIERS.forEach((x,j)=>{if(f>=x[0])i=j;});const t=FAME_TIERS[i];return {i,min:t[0],name:t[1],icon:t[2],ap:t[3]||0,next:FAME_TIERS[i+1]||null};}
function addFame(o,v,why){if(!o||!v)return;v=Math.round(v*10)/10;o.fame=Math.max(0,(o.fame||0)+v);
  if(o.id===G.me&&why)logMsg(`📣 명성 ${v>0?'+':''}${v} — ${why} (지금 ${fameOf(o)} · ${fameTier(fameOf(o)).name})`,v>0?'big':'');}
// ---------- 명성의 득 ----------
// 행동력: 명성 등급이 오를 때마다 +1 (알려진 사람 +1 … 전설 +5)
const fameAP=()=>fameTier(myFame()).ap;/* 명성 등급에 따라 +0~4 (이름난 사람 +1 · 호걸 +2 · 대영웅 +3 · 천하의 전설 +4) */
// 다음으로 행동력이 느는 등급
function fameNextAP(f){const a=fameTier(f).ap;return FAME_TIERS.find(x=>(x[3]||0)>a)||null;}
// 건강: 다치거나 병들거나 늙으면 행동력이 준다
function healthAP(){const o=typeof meOf==='function'?meOf():null;if(!o)return {pen:0,why:[]};const why=[];let pen=0;
  if(o.injured>0){const p=o.injSev>=2?2:1;pen+=p;why.push(`${o.injSev>=2?'크게 다침':'다침'} −${p}`);}
  if(o.sick>0){const p=o.sickSev?2:1;pen+=p;why.push(`${o.sickSev?'중병':'병'} −${p}`);}
  if(o.age>=62){pen+=1;why.push('노쇠 −1');}
  return {pen,why};}
// 상단 행동력 옆에 붙는 설명: 명성으로 늘고, 건강으로 준 만큼
function apNoteHTML(){const fa=fameAP(),h=healthAP();if(!fa&&!h.pen)return '';
  return `<span class="ap-note" title="이번 달 최대 행동력: 명성 등급 ${fameTier(myFame()).name} +${fa}${h.pen?' · '+h.why.join(' · '):''}">${fa?`<i class="ap-up">명성 +${fa}</i>`:''}${h.pen?`<i class="ap-down">건강 −${h.pen}</i>`:''}</span>`;}
const fameTalent=()=>Math.min(.25,myFame()/800);
const fameDiplo=()=>Math.min(20,myFame()/15);
const fameVolunteer=()=>Math.min(150,myFame());
function fameBenefits(f){return [
  ['⚡ 매달 행동력',(()=>{const t=fameTier(f),nx=fameNextAP(f);return `${t.ap?`<b>+${t.ap}</b>`:'+0'}${nx?` (명성 ${nx[0]} 「${nx[1]}」이 되면 +${nx[3]})`:' (가장 높음)'}`;})(),fameTier(f).ap>0],
  ['👥 인재 탐색·등용·설득',`+${Math.round(Math.min(.25,f/800)*100)}%`,f>=8],
  ['🤝 외교 제안이 받아들여질 가능성',`+${Math.round(Math.min(20,f/15))}`,f>=15],
  ['🌾 내가 머무는 우리 고을 민심',f>=20?`매달 +${Math.min(1,f/300).toFixed(1)}`:'명성 20부터',f>=20],
  ['🏯 신하의 충성 (왕일 때)',f>=60?'매달 조금씩 오름':'명성 60부터',f>=60],
  ['🧳 스스로 찾아오는 인재',f>=120?'가끔 주막으로 찾아옴':'명성 120부터',f>=120],
  ['📋 주막의 큰 의뢰',f>=40?'호랑이 퇴치까지 맡김':f>=25?'산적·해적 소탕까지':'작은 의뢰만',f>=25],
  ['🏕 의병 모집 (방랑군)',`+${Math.round(Math.min(150,f))}%`,f>=10]];}
function fameHTML(o){const f=fameOf(o),t=fameTier(f),pct=t.next?Math.round((f-t.min)/(t.next[0]-t.min)*100):100;
  return `<div class="fame-box"><div class="fame-head"><span class="fame-ic">${t.icon}</span><div><small>명성</small><b>${f}</b> <span class="fame-tier">${t.name}</span></div></div>
    <div class="bar fame-bar"><i style="width:${pct}%"></i></div><div class="small muted">${t.next?`다음 등급 「${t.next[1]}」까지 ${t.next[0]-f}`:'가장 높은 등급'} · 주막 의뢰·전공·재해 수습으로 쌓입니다</div>
    <div class="fame-ben">${fameBenefits(f).map(([a,b,on])=>`<div class="${on?'on':'off'}"><span>${a}</span><span>${b}</span></div>`).join('')}</div></div>`;}
function initFame(){for(const o of G.officers){if(o.fame!=null)continue;o.fame=o.king?35+rint(0,30):o.famous?rint(25,80):rint(0,10);}}
function fameMonthly(){if(!G.officers.some(o=>o.fame!=null))initFame();const me=meOf();if(!me||me.status!=='active')return;const f=fameOf(me);
  if(f>=20&&me.location&&!me.travel){const r=R(me.location);if(r.owner===G.player)r.loyalty=Math.min(100,r.loyalty+Math.min(1,f/300));}
  if(f>=60&&me.king)for(const o of officersOf(G.player))if(!o.king&&o.loyalty<95)o.loyalty=Math.min(100,o.loyalty+Math.min(.5,f/600));
  if(f>=120&&me.location&&Math.random()<Math.min(.15,f/3000)){const p=makeRoninNear(me.location);p.location=me.location;G.ronin.push(p);logMsg(`📣 명성을 듣고 ${p.name}(${p.role})이(가) ${R(me.location).displayName} 주막으로 찾아왔다. 인재 탐색으로 만나 보세요.`,'big');}
  if(f>500)me.fame=Math.max(500,(me.fame||0)-.3);}/* 아주 높은 명성은 조금씩 바랜다 */
// 전투에 내가 있었으면 명성 (이기면 오르고 지면 조금 깎인다)
function battleFame(spec,res){const me=meOf();if(!me)return;const side=spec.att.officers.some(o=>o.id===me.id)?'att':spec.def.officers.some(o=>o.id===me.id)?'def':null;if(!side)return;
  const foe=side==='att'?spec.def:spec.att,big=troopsSum(foe.troops)>=2500;
  if(res.winner===side)addFame(me,big?5:3,`${spec.region.displayName} 싸움에서 이김`);else addFame(me,-1,`${spec.region.displayName} 싸움에서 짐`);}

// ============================================================
//  의뢰·사건 전투 (나라가 아닌 무리와)
// ============================================================
// 함께 갈 병사: 우리 고을 주둔군(방랑군은 무리)에서 병과 비율대로 떼어 간다
function escortSource(r){return isWander()?bandOf():(r.owner===G.player?r.troops:null);}
function takeEscort(r,n){const src=escortSource(r),out={};if(!src||n<=0)return out;const ks=Object.keys(src).filter(k=>src[k]>0&&UT[k]&&UT[k].cls!=='support'),tot=ks.reduce((a,k)=>a+src[k],0);if(!tot)return out;
  n=Math.min(n,tot);let left=n;ks.forEach((k,i)=>{let v=i===ks.length-1?left:Math.round(src[k]/tot*n/10)*10;v=Math.min(v,src[k],left);if(v>0){out[k]=v;src[k]-=v;left-=v;}});return out;}
function returnEscort(r,troops,sq){const src=escortSource(r);if(!src)return;sq=sq||troops._sq;
  // 고을 병사는 떠날 때의 부대(훈련도·지휘관)로 돌아온다
  if(!isWander()&&src===r.troops){for(const k in troops){const n=troops[k]||0;if(n<=0||UT[k].hire)continue;r.troops[k]=(r.troops[k]||0)+n;mergeUnits(r,{[k]:n},null,null,sq&&sq[k]?{[k]:sq[k]}:null);}return;}
  for(const k in troops)if(troops[k]>0&&!UT[k].hire)src[k]=(src[k]||0)+troops[k];}
function npcSpec(r,foeNation,foeTroops,myTroops,officers){const offs=officers.filter(o=>o&&o.status==='active');const best=offs.reduce((a,o)=>Math.max(a,o.stats.cha),40);
  const mm=clampN(62+(best-60)*.2,35,90);
  return {region:r,npc:true,att:{nation:G.player,troops:myTroops,drill:(myTroops&&myTroops._drill)||{},sq:(myTroops&&myTroops._sq)||null,elite:{},officers:offs,train:55,gear:{},food:null,morale:mm,moraleWhy:[['장수의 인망',Math.round((best-60)*.2)]]},
    def:{nation:foeNation,troops:foeTroops,drill:{},elite:{},officers:[],train:50,gear:{},food:null,morale:foeNation==='맹수'?75:58,moraleWhy:[[foeNation==='맹수'?'굶주린 짐승':'노략질에 맛들인 무리',0]]},
    siege:false,wall:0,defense:0,terrainDef:1,from:r.id,sea:false};}
// 전투를 치른다: 직접(전장) 또는 자동. 돌아오면 끝난 전투 결과
// 고을에서 벌인 싸움이 끝나면 떠났던 시설(열어 둔 명령 칸까지)로 돌아간다. 주막 의뢰는 어디서 맡았든 주막으로
function fightBack(inn){const reg=UI.screen==='region'&&UI.region,rid=reg||inn||null,place=reg&&UI.place||(inn?'inn':null);
  const ok=!!rid&&(R(rid).owner===G.player||fightGuest(rid)||isWander()&&!!meOf()&&meOf().location===rid);if(!ok)return {ok:false,label:'전략 지도로'};
  const p=PLACES.find(x=>x.id===place),nm=p?placeName(p,R(rid)):'고을',j=(nm.charCodeAt(nm.length-1)-0xAC00)%28;
  return {ok,rid,place,cmd:place&&UI.openCmd?UI.openCmd[place]:null,label:nm+(j===0||j===8?'로':'으로')+' 돌아가기'};}
const fightGuest=id=>hmAt(id)||envAt(id);
async function fightReturn(b){if(!b.ok||!(R(b.rid).owner===G.player||isWander()||fightGuest(b.rid)))return enterStrategy();
  await UI.openRegion(b.rid);if(UI.screen!=='region')return enterStrategy();if(b.place){UI.openCmd={[b.place]:b.cmd||null};UI._popUse=null;UI.openPlace(b.place);}}
async function npcFight(spec,direct){if(direct){const back=fightBack(spec.inn);spec.backLabel=back.label;const res=await runBattle(spec,0);
    await fightReturn(back);return res;}
  return spec.hunt?huntAuto(spec):autoBattle(spec);}
// 전투 뒤: 살아남은 병사 돌려보내기, 내 부상
function npcAfter(r,spec,res,escort){const surv={};for(const k in res.att)if(escort[k])surv[k]=Math.min(escort[k],res.att[k]||0);returnEscort(r,surv,escort._sq);
  const lost=troopsSum(escort)-troopsSum(surv);const me=meOf();
  if(isWander()){const N=G.nations[G.player];N.wounded=N.wounded||{};for(const k in escort){const l=(escort[k]||0)-(surv[k]||0);const w=Math.floor(l*.35/10)*10;if(w>0&&!UT[k].hire)N.wounded[k]=(N.wounded[k]||0)+w;}}
  for(const c of res.offCas||[]){const o=OFF(c.id);if(!o)continue;if(c.fate==='dead'||c.fate==='injured'||c.fate==='captured')wound(o,c.fate==='dead');}
  return lost;}
// ---------- 편성: 출정처럼 함께 갈 장수와 병과별 인원을 고른다 ----------
const unitPow=k=>UT[k]&&UT[k].power||1;
const troopPow=t=>Object.keys(t||{}).reduce((a,k)=>a+(t[k]||0)*unitPow(k),0);
// 함께 갈 수 있는 장수: 같은 고을에 있고 이번 달 쉬는 우리 인물 (lead = 앞장설 사람, 늘 포함)
function fightOfficers(r,lead){const l=(isWander()?officersOf(G.player).filter(o=>o.location===r.id&&!o.travel&&o.injured<=0&&o.status==='active'&&!aplFar(o)):freeOfficers(G.player,r.id));return l.filter(o=>!lead||o.id!==lead.id);}
/* ---------- 함께 가자는 부탁 ----------
   같은 고을에 있어도 늘 따라나서지는 않는다. 이번 달 행동력이 없으면 못 가고, 나와 멀거나 나보다 높으면 거절할 수 있다.
   답은 달·사람마다 정해져 있어 창을 다시 열어도 바뀌지 않지만, 선물이나 대화로 친밀이 오르면 마음을 바꿀 수 있다. 따라나서면 행동력 1을 쓴다 (coSpend) */
const coHash=o=>{let h=2166136261;for(const c of `${G.turn}/${o.id}/${G.me}`)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;return (h>>>0)%1000/1000;};
const coSure=o=>{const me=meOf();return !!me&&(isSworn(me,o)||kinOf(me).includes(o)||o.gd===me.id);};
function coOdds(o){const me=meOf();if(!me||!o)return 0;if((o.ap||0)<1&&usesAP(G.player))return 0;if(coSure(o))return 1;const boss=me.king||isWander(),up=needsAsk(o);
  return clampN(.2+bondOf(me,o)*.008+ST(me,'cha')/500+(boss?.08+((o.loyalty==null?60:o.loyalty)-50)/300:up?(o.king?-.25:-.12):canBoss(o)?.12:0)-((o.health==null?80:o.health)<45?.15:0),.05,.97);}
function coAnswer(o){const me=meOf(),p=coOdds(o);if(p<=0)return {ok:false,why:'이번 달 행동력이 없음',say:'“이번 달은 맡은 일로 몸을 뺄 틈이 없습니다.”'};if(coHash(o)<p)return {ok:true};
  if(o.king)return {ok:false,why:'왕의 몸으로 가볍게 나설 수 없음',say:'“나라의 일이 무거워 자리를 비울 수 없네. 그대가 다녀오게.”'};if((o.health==null?80:o.health)<45)return {ok:false,why:'몸이 성치 않음',say:'“몸이 성치 않아 짐만 될 것입니다.”'};
  if((me.king||isWander())&&(o.loyalty==null?60:o.loyalty)<60)return {ok:false,why:`충성이 낮음 (${Math.round(o.loyalty)})`,say:'“…집안에 급한 일이 있어 이번에는 어렵겠습니다.”'};
  if(needsAsk(o)&&bondOf(me,o)<50)return {ok:false,why:'나보다 높은 분 · 아직 가깝지 않음',say:'“내가 자네를 따라나설 까닭이 있는가?”'};
  return {ok:false,why:`아직 가깝지 않음 (친밀 ${bondOf(me,o)})`,say:bondOf(me,o)<20?'“우리가 함께 칼을 들 만한 사이였던가요?”':'“이번에는 다른 이를 찾아보시지요.”'};}
// 행동력을 다 써서 못 가는 사람도 까닭을 보이려고 함께 늘어놓는다
function coTired(r){return !usesAP(G.player)?[]:officersOf(G.player).filter(o=>o.id!==G.me&&!aplFar(o)&&o.status==='active'&&o.location===r.id&&!o.travel&&!o.marching&&o.injured<=0&&(o.ap||0)<1);}
const coList=(r,lead)=>{const T=lead?coTired(r):[],L=fightOfficers(r,lead).filter(o=>!T.includes(o));return [...L,...T];};
function coBadge(o){const p=coOdds(o);return p<=0?'<em class="co-p no">행동력 0 · 갈 수 없음</em>':`<em class="co-p${p<.45?' lo':p>=.75?' hi':''}">행동력 ${o.ap||0} · 친밀 ${bondOf(meOf(),o)} · 승낙 ${Math.round(p*100)}%</em>`;}
// 고를 때 바로 묻는다: 거절하면 칸이 잠기고 까닭이 보인다
function coPick(c,id){if(!c.checked)return true;const o=OFF(+id);if(!o)return true;const a=coAnswer(o);if(a.ok)return true;c.checked=false;c.disabled=true;c.dataset.co='1';const l=c.closest('.fs-off');l.classList.remove('on');l.classList.add('co-no');const e=l.querySelector('.co-p');if(e){e.className='co-p no';e.textContent='거절 — '+a.why;}toast(`${o.name}: ${a.say}`,3500);if(typeof sfx==='function')sfx('click');return false;}
const coSpend=o=>{if(!o||o.id===G.me)return;if(usesAP(G.player))o.ap=Math.max(0,(o.ap||0)-1);markBusy(o);};
// 권장 편성: 상대 전력의 1.5배를 주둔군의 병과 비율대로
// 잘게 나누면 분대가 너무 작아 진다: 많이 있는 병과 2~3개에 몰아서, 병과마다 최소 50명
function fightRecommend(r,foeTroops){const src=escortSource(r)||{},ks=Object.keys(src).filter(k=>src[k]>=30&&UT[k]&&UT[k].cls!=='support').sort((a,b)=>src[b]*unitPow(b)-src[a]*unitPow(a));
  const out={};if(!ks.length)return out;let want=troopPow(foeTroops)*1.6;const n=want>900?3:want>250?2:1;
  // 근접 병과를 먼저, 궁병은 하나만 곁들인다
  const melee=ks.filter(k=>!UT[k].range),ranged=ks.filter(k=>UT[k].range);const pickK=[...melee.slice(0,n),...(n>=2&&ranged.length?[ranged[0]]:[])].slice(0,Math.max(n,1));if(!pickK.length)pickK.push(ks[0]);
  const share=want/pickK.length;for(const k of pickK){const v=Math.min(src[k],Math.max(50,Math.ceil(share/unitPow(k)/10)*10));out[k]=v;want-=v*unitPow(k);}
  // 그래도 모자라면 다른 병과를 더 붙인다
  for(const k of ks){if(want<=0)break;const v=Math.min(src[k]-(out[k]||0),Math.ceil(want/unitPow(k)/10)*10);if(v>=30){out[k]=(out[k]||0)+v;want-=v*unitPow(k);}}
  return out;}
function setupFightHTML(r,foeTroops,beast,lead){const src=escortSource(r)||{},ks=Object.keys(src).filter(k=>src[k]>0&&UT[k]&&UT[k].cls!=='support');const rec=fightRecommend(r,foeTroops);
  const offs=lead&&lead.id===G.me?coList(r,lead):fightOfficers(r,lead),co=!!lead&&lead.id===G.me;const sqMode=!isWander()&&src===r.troops;UI._fs={troops:{...rec},offs:[],hire:beast?20:0,rec,foe:foeTroops,lead:lead?lead.id:null,sqMode,rid:r.id};
  return `<div class="fs-foe"><b>상대</b> ${Object.keys(foeTroops).filter(k=>foeTroops[k]>0).map(k=>`<span class="fs-u"><img src="${encodeURI(posePath(UT[k].spr[0]))}" alt="">${UT[k].name} ${UT[k].beast?Math.max(1,Math.round(foeTroops[k]/10))+'마리':fmt(foeTroops[k])+'명'}</span>`).join('')}</div>
    <div class="fs-sec"><b>장수</b> <span class="small muted">${isWander()?'무리는 3명까지, 병사 1,000명마다 1명씩 더':capWhy(r)} · 통솔·무력이 높을수록 부대가 강하고, 매력이 높으면 처음 사기가 오릅니다</span>
      <div class="fs-offs">${lead?`<label class="fs-off on lock">${portraitHTML(lead,28)}<span><b>${esc(lead.name)}</b><small>${lead.id===G.me?'나 · ':''}통 ${ST(lead,'lead')} 무 ${ST(lead,'war')} 매 ${ST(lead,'cha')}</small></span><input type="checkbox" checked disabled></label>`:''}
      ${offs.map(o=>`<label class="fs-off${co&&coOdds(o)<=0?' co-no':''}">${portraitHTML(o,28)}<span><b>${esc(o.name)}</b><small>${o.role} · 통 ${ST(o,'lead')} 무 ${ST(o,'war')} 매 ${ST(o,'cha')}</small>${co?coBadge(o):''}</span><input type="checkbox" data-fso="${o.id}" ${co&&coOdds(o)<=0?'disabled data-co="1"':''} onchange="${co?'if(!coPick(this,this.dataset.fso))return;':''}squadPickLink($('modal-box'),this.dataset.fso,this.checked);fsUpd()"></label>`).join('')}
      ${!lead&&!offs.length?'<span class="small muted">이 고을에 함께 갈 장수가 없습니다 (병사들만 나섭니다)</span>':''}${lead&&!offs.length?'<span class="small muted">같은 고을에 쉬는 장수가 없어 혼자 이끕니다</span>':''}</div></div>
    <div class="fs-sec"><b>병력</b> <span class="quick"><button class="small" data-fsq="rec">권장대로</button><button class="small" data-fsq="2">권장 ×2</button><button class="small" data-fsq="all">전부</button><button class="small" data-fsq="0">${lead?'나 혼자':'없음'}</button></span> <span class="small muted">(${isWander()?'무리':'이 고을 주둔군'} ${fmt(troopsSum(src))}명)</span>
      ${sqMode?squadPickHTML(r,ks,'fsUpd()'):ks.map(k=>`<div class="slider-row"><span>${UT[k].name}</span><input type="range" min="0" max="${src[k]}" step="10" value="${rec[k]||0}" data-fsk="${k}" oninput="fsUpd()"><b data-fsv="${k}">${fmt(rec[k]||0)}</b><span class="muted small">/ ${fmt(src[k])}</span></div>`).join('')||'<div class="small muted">데려갈 병사가 없습니다.</div>'}</div>
    ${beast?`<label class="small fs-hire"><input type="checkbox" checked onchange="UI._fs.hire=this.checked?20:0;fsUpd()"> <img src="${encodeURI(posePath('213'))}" style="height:28px;vertical-align:middle">🏹 고을 사냥꾼 20명을 함께 데려간다 (금전 40, 이 고을 창고) — 짐승에 강함</label>`:''}
    <div class="fs-sum" id="fs-sum"></div>
    <p class="small muted">직접 싸우면 전장에서 지휘하고, 자동이면 결과만 봅니다. 함께 간 병사 가운데 쓰러진 사람은 돌아오지 않고, 장수는 다칠 수 있습니다.</p>`;}
function fsUpd(){const F=UI._fs;if(!F)return;const box=$('modal-box');if(!box)return;
  F.troops={};if(F.sqMode){F.sel=squadPickSel(box);F.troops=sqSelTroops(R(F.rid),F.sel);}box.querySelectorAll('[data-fsk]').forEach(s=>{F.troops[s.dataset.fsk]=+s.value;const b=box.querySelector(`[data-fsv="${s.dataset.fsk}"]`);if(b)b.textContent=fmt(s.value);});
  const chk=[...box.querySelectorAll('[data-fso]')];F.offs=chk.filter(c=>c.checked).map(c=>+c.dataset.fso);const cap=commanderCap(troopsSum(F.troops),isWander()?null:R(F.rid))-(F.lead?1:0);if(F.offs.length>cap){chk.filter(c=>c.checked).slice(Math.max(0,cap)).forEach(c=>c.checked=false);F.offs=F.offs.slice(0,Math.max(0,cap));}chk.forEach(c=>{c.disabled=!!c.dataset.co||!c.checked&&F.offs.length>=cap;c.closest('.fs-off').classList.toggle('on',c.checked);});
  const offs=[F.lead,...F.offs].map(id=>id&&OFF(id)).filter(Boolean),hire=F.hire?{hunterb:10,hunters:10}:{};
  const mineP=troopPow(F.troops)*(1+offs.reduce((a,o)=>a+(ST(o,'lead')+ST(o,'war'))/2-50,0)/250)+troopPow(hire)*(Object.keys(F.foe).some(k=>UT[k].beast)?1.6:1),foeP=troopPow(F.foe),ratio=mineP/Math.max(1,foeP);
  const word=ratio>=2.2?['압도','#9fd68a']:ratio>=1.4?['유리','#c8e6a0']:ratio>=.95?['팽팽','#ffd36b']:ratio>=.6?['불리','#f2b38b']:['매우 불리','#f2a99b'];
  const n=troopsSum(F.troops);$('fs-sum').innerHTML=`데려가는 병사 <b>${fmt(n)}</b>명${F.hire?' + 사냥꾼 20명':''} · 장수 ${offs.length}명 · 상대 ${fmt(troopsSum(F.foe))} · 형세 <b style="color:${word[1]}">${word[0]}</b> <span class="small muted">(권장 ${fmt(troopsSum(F.rec))}명)</span>${fsOverHTML(F)}`;}
/* 알맞은 병력(권장의 2.5배)을 넘으면: 넘는 만큼 군량과 비용이 들고, 상대가 눈치채 달아날 수 있고, 이겨도 이름이 덜 난다 */
const FS_OVER={mul:2.5,min:100,food:.15,gold:.04,flee:.15,max:.75};
function fsOver(F){const n=troopsSum(F.troops),fit=F.fit||0;if(!fit||n<=fit)return null;const x=n/fit,e=n-fit;return {n,fit,food:Math.max(10,Math.round(e*FS_OVER.food/10)*10),gold:Math.max(5,Math.round(e*FS_OVER.gold/5)*5),flee:clampN((x-1)*FS_OVER.flee,.03,FS_OVER.max),big:x>=2};}
function fsOverHTML(F){if(!F.fit)return '';const o=fsOver(F),b=F.beast?'짐승이':'도적이';if(!o)return `<div class="small muted">알맞은 병력: ${fmt(F.fit)}명까지 — 더 많이 끌고 가면 군량과 비용이 들고 상대가 눈치챕니다</div>`;
  return `<div class="fs-over"><b>⚠ 병력이 너무 많습니다</b> (알맞은 병력 ${fmt(F.fit)}명까지)<br>군량 <b>−${fmt(o.food)}</b> · 비용 <b>−${fmt(o.gold)}금</b> · ${b} 눈치채고 달아날 가능성 <b>${Math.round(o.flee*100)}%</b><small>달아나면 ${F.guard?'명성은 절반만':'사례는 절반, 명성은 3할만'} 얻습니다${o.big?'. 이겨도 “머릿수로 눌렀다”고 하여 명성이 절반입니다':''}</small></div>`;}
function fsPay(r,o){const own=r.owner===G.player,N=G.nations[G.player],have=k=>(own?r[k]||0:N[k]||0)+(k==='gold'?pkOf():0),lack=have('food')<o.food||have('gold')<o.gold;huntPay(r,G.player,-Math.min(o.gold,have('gold')),-Math.min(o.food,have('food')));
  if(!lack)return `군량 ${fmt(o.food)} · 비용 ${fmt(o.gold)}금이 들었다`;if(own){r.loyalty=Math.max(0,r.loyalty-3);return '창고가 모자라 마을에서 먹을 것을 거두었다 (민심 −3)';}addFame(meOf(),-1,'많은 무리를 먹이려 마을에 폐를 끼침');return '식량과 돈이 모자라 마을에 폐를 끼쳤다 (명성 −1)';}
function fsBind(r){const box=$('modal-box');if(!box||!UI._fs)return;const src=escortSource(r)||{};
  if(UI._fs.sqMode){const pick=m=>{const F=UI._fs,want={};for(const k in F.rec)want[k]=m==='rec'?F.rec[k]:m==='2'?F.rec[k]*2:0;squadPickFill(box,r,m==='all'?null:want,m==='all');fsUpd();};box.querySelectorAll('[data-fsq]').forEach(b=>b.onclick=()=>pick(b.dataset.fsq));pick('rec');if(UI._fs.fit)UI._fs.fit=Math.max(UI._fs.fit,troopsSum(UI._fs.troops));/* 부대째 데려가므로 권장으로 고른 부대까지는 괜찮다 */if(UI._fs.lead)squadPickLink(box,UI._fs.lead,true);fsUpd();return;}
  box.querySelectorAll('[data-fsq]').forEach(b=>b.onclick=()=>{const m=b.dataset.fsq;box.querySelectorAll('[data-fsk]').forEach(s=>{const k=s.dataset.fsk,rv=UI._fs.rec[k]||0;s.value=m==='rec'?rv:m==='2'?Math.min(src[k],rv*2):m==='all'?src[k]:0;});fsUpd();});
  fsUpd();}
// 고른 병과만큼 정확히 떼어 간다
function takeEscortT(r,troops,sel){const src=escortSource(r),out={};if(!src)return out;
  // 고을 병사: 고른 부대(없으면 끝 부대부터)를 통째로 떼어 가고, 부대 정보를 몰래 붙여 둔다 (돌아올 때 제 부대로)
  if(!isWander()&&src===r.troops){const tk=sel?takeSquadSel(r,sel):takeTroops(r,troops);Object.assign(out,tk.troops);Object.defineProperty(out,'_sq',{value:tk.sq});Object.defineProperty(out,'_drill',{value:tk.drill});return out;}for(const k in troops){const v=Math.min(troops[k]||0,src[k]||0);if(v>0){out[k]=v;src[k]-=v;}}return out;}
async function fightFlow(r,title,body,foeNation,foeTroops,beast,opts={}){const me=meOf();if(opts.sk)return skFlow(r,title,body,opts.sk,foeTroops);
  const p=ask(title,body+setupFightHTML(r,foeTroops,beast,me),[{label:'그만두기',value:null},{label:'자동으로 치르기',value:'auto'},{label:'⚔ 직접 싸우기',value:'direct',cls:'primary'}]);{const F=UI._fs;F.beast=!!beast;F.guard=!!opts.guard;F.fit=opts.cap||opts.hunt?0:Math.max(FS_OVER.min,Math.ceil(troopsSum(F.rec)*FS_OVER.mul/10)*10);}fsBind(r);const v=await p;
  if(!v)return null;const F=UI._fs;const cap=opts.cap||(opts.hunt?400:0);if(cap){/* 사냥은 400명까지, 맹수 사냥은 200명까지 */let n=troopsSum(F.troops);if(n>cap){const f=cap/n;for(const k in F.troops)F.troops[k]=Math.floor(F.troops[k]*f/10)*10;}}
  const ov=fsOver(F),k={pay:1,fame:ov&&ov.big?.5:1};if(ov){const paid=fsPay(r,ov);logMsg(`${r.displayName}: 병사 ${fmt(ov.n)}명을 끌고 나서느라 ${paid}.`,'event');
    if(Math.random()<ov.flee){const o2=[me,...F.offs.map(id=>OFF(id))].filter(Boolean);for(const o of o2)if(o!==me)coSpend(o);await ask('💨 이미 달아났다',`<p>${beast?'땅이 울리는 발소리에 짐승들이 깊은 산으로 숨어 버렸다.':'대군이 몰려온다는 소문에 무리가 짐을 싸서 흩어졌다.'} 병사 ${fmt(ov.n)}명이 빈자리만 보고 돌아선다.</p><p class="small">${paid}. ${opts.guard?'상단은 무사하지만 명성은 절반만 오릅니다.':'사례는 절반, 명성은 3할만 얻습니다.'}</p>`,[{label:'돌아간다',value:1,cls:'primary'}]);return {won:true,fled:true,lost:0,direct:false,offs:o2,res:null,k:opts.guard?{pay:1,fame:.5}:{pay:.5,fame:.3}};}}
  const escort=takeEscortT(r,F.troops,F.sqMode&&!cap?F.sel:null),mine={...escort};const offs=[me,...F.offs.map(id=>OFF(id))].filter(Boolean);
  if(F.hire){const store=r.owner===G.player?r:null;const g=40;if(store&&(store.gold||0)>=g){store.gold-=g;mine.hunterb=10;mine.hunters=10;}else if(!store&&G.nations[G.player].gold>=g){G.nations[G.player].gold-=g;mine.hunterb=10;mine.hunters=10;}}
  const spec=npcSpec(r,foeNation,foeTroops,mine,offs);spec.att.sq=escort._sq||null;if(escort._drill)spec.att.drill=escort._drill;if(opts.hunt)spec.hunt=true;if(opts.inn)spec.inn=r.id;const res=await npcFight(spec,v==='direct');const lost=npcAfter(r,spec,res,escort);
  for(const o of offs)if(o!==me){coSpend(o);if(res.winner==='att')gainExp(o,2,expFight(o));}
  return {won:res.winner==='att',lost,direct:v==='direct',offs,res,k};}
const fsNote=fr=>fr.fled?' (상대가 미리 달아났다)':(fr.lost?` (병사 ${fmt(fr.lost)}명을 잃음)`:'')+(fr.k&&fr.k.fame<1?' (머릿수로 눌러 명성은 절반)':'');

// ============================================================
//  주막 의뢰
// ============================================================
// 도적 무리의 규모: 클수록 사람이 많고 두목이 붙으며, 명성이 있어야 맡기고 보상이 크다
const GANG=[{n:'소규모',ic:'·',mul:.45,rw:.6,fm:.6,req:0,boss:0,loss:.6},{n:'중규모',ic:'▲',mul:1,rw:1,fm:1,req:20,boss:1,loss:1},{n:'대규모',ic:'▲▲',mul:2.2,rw:1.9,fm:1.8,req:60,boss:1,loss:1.5},{n:'대도적단',ic:'▲▲▲',mul:4,rw:3.2,fm:3,req:120,boss:3,loss:2.2}];
const GANG_KEYS=['bandit','pirate','thief','escort'];
// 규모에 맞춰 무리를 키운다. 중규모 이상은 두목(도적 두목)이 이끈다
function gangTroops(base,size){const G_=GANG[size],out={};for(const k in base){if(k==='t_boss')continue;out[k]=Math.max(10,Math.round(base[k]*G_.mul/10)*10);}
  if(G_.boss)out.t_boss=10*G_.boss;if(size>=3){out.b_bow=(out.b_bow||0)+80;}return out;}
// 명성에 맞춰 규모를 고른다 (가끔 아직 못 맡는 큰 무리도 올라와 목표가 된다)
function gangSize(f){const w=GANG.map((g,i)=>f>=g.req?[1,3,2.2,1.4][i]:f>=g.req*.5?.5:0);const t=w.reduce((a,b)=>a+b,0);let x=Math.random()*t;for(let i=0;i<w.length;i++){x-=w[i];if(x<0)return i;}return 1;}
// 의뢰마다 싸우는 마당 (skirm.js)
const Q_FIELD={bandit:{map:'camp',mode:'hold'},pirate:{map:'shore',mode:'raid'},thief:{map:'village',mode:'hold',night:1},smuggle:{map:'shore',mode:'hold',night:1},deserter:{map:'village',mode:'raid'},graverob:{map:'tomb',mode:'hold',night:1},escort:{map:'wild',mode:'escort'}},HUNT_FIELD={map:'wild',mode:'hunt'};
const Q_FOE={hunt:()=>({deer:10*rint(4,7),rabbit:10*rint(5,9),...(Math.random()<.3?{boar:10}:{})}),tiger:()=>({tiger:10*rint(1,2)}),bear:()=>({bear:10*rint(1,2)}),wolf:()=>({wolf:10*rint(5,9)}),boar:()=>({boar:10*rint(3,6)}),
  bandit:()=>({b_axe:10*rint(5,10),b_bow:10*rint(3,6)}),smuggle:()=>({t_boss:10,t_knife:10*rint(4,7),p_sword:10*rint(2,4)}),deserter:()=>({b_axe:10*rint(4,8),b_bow:10*rint(2,5),p_spear:10*rint(2,4)}),graverob:()=>({t_boss:10,t_knife:10*rint(3,6)}),pirate:()=>({p_sword:10*rint(5,10),p_spear:10*rint(3,7)}),thief:()=>({t_boss:10,t_knife:10*rint(4,8)})};
const QUESTS={
  tiger:{t:'호랑이 퇴치',spr:'203',kind:'fight',foe:'맹수',star:3,fame:12,gold:[160,260],req:40,w:1.4,ok:r=>/산악|변방|시골/.test(r.terrain)||['수렵','목축','임업'].includes(r.economy)||regionLat(r)==='north',desc:'밤마다 마을로 내려와 가축과 사람을 해치는 호랑이를 잡아 달라고 한다.'},
  bear:{t:'반달가슴곰 퇴치',spr:'206',kind:'fight',foe:'맹수',star:2,fame:7,gold:[90,160],req:15,w:1.4,ok:r=>(/산악|변방|시골/.test(r.terrain)||['수렵','임업'].includes(r.economy)||regionLat(r)==='north')&&![12,1,2].includes(G.month),desc:'겨울잠에서 깬 곰이 밭과 벌통을 엎고 나무꾼을 다치게 했다.'},
  wolf:{t:'늑대 무리 쫓기',spr:'204',kind:'fight',foe:'맹수',star:2,fame:5,gold:[60,120],req:0,ok:r=>/변방|시골|산악/.test(r.terrain)||r.economy==='목축',desc:'늑대 떼가 목장과 외딴 집을 노린다. 무리를 쫓아내 달라.'},
  boar:{t:'멧돼지 잡기',spr:'205',kind:'fight',foe:'맹수',star:1,fame:3,gold:[30,60],food:[200,350],req:0,w:.55,ok:r=>r.economy==='농업'||/시골|평원/.test(r.terrain),desc:'멧돼지들이 밤마다 논밭을 갈아엎는다. 잡으면 고기는 마을 몫.'},
  bandit:{t:'산적 소굴 소탕',spr:'207',kind:'fight',foe:'도적떼',star:3,fame:9,gold:[200,340],order:6,req:25,ok:r=>/산악|변방/.test(r.terrain)||r.nodeType==='전략요새',desc:'고갯길에 산적이 진을 치고 지나는 사람을 턴다. 소굴을 쳐 달라.'},
  pirate:{t:'해적 소탕',spr:'209',kind:'fight',foe:'도적떼',star:3,fame:9,gold:[220,380],order:6,req:25,ok:r=>r.terrain==='강가마을'||r.nodeType==='항구나루'||r.economy==='수산',desc:'해적선이 나루 근처 섬에 숨어 고깃배를 노린다.'},
  thief:{t:'도적 두목 잡기',spr:'212',kind:'fight',foe:'도적떼',star:2,fame:6,gold:[120,220],order:8,req:10,ok:r=>/번화|방어/.test(r.terrain)||['상업','교역','수공업'].includes(r.economy)||r.pop>30000,desc:'장터를 털고 다니는 도적 무리의 두목이 뒷골목에 숨었다고 한다.'},
  escort:{t:'상단 호위',spr:'211',kind:'escort',foe:'도적떼',star:2,fame:4,gold:[200,320],req:10,stat:['war','lead'],ok:r=>['상업','교역'].includes(r.economy)||r.nodeType==='항구나루'||r.terrain==='번화도시',desc:'다음 고을까지 가는 상단을 지켜 달라. 길목에 도적이 나온다는 소문이 있다.'},
  hunt:{t:'사냥 대회',spr:'202',kind:'hunt',foe:'맹수',star:1,fame:4,req:0,ok:r=>r.economy==='수렵'||/산악|시골|변방/.test(r.terrain),desc:'고을 사냥꾼들이 사슴·토끼 사냥 솜씨를 겨룬다. 해가 지기 전에 절반 넘게 잡으면 이름이 난다 — 짐승은 사람이 다가오면 달아난다.'},
  herb:{t:'약초 캐기',spr:'201',kind:'check',stat:['int','war'],star:1,fame:2,gold:[60,120],req:0,ok:r=>/산악/.test(r.terrain)||r.economy==='수렵',desc:'의원이 깊은 산의 약초를 구해 달라고 한다. 짐승이 나오는 길이다.'},
  mediate:{t:'마을 분쟁 중재',ic:'⚖',kind:'check',calm:1,stat:['pol','cha'],star:1,fame:3,loyalty:4,req:0,ok:()=>true,desc:'물길을 두고 두 마을이 다툰다. 공정하게 갈라 달라.'},
  teach:{t:'서당 훈장 대신',ic:'📜',kind:'check',calm:1,stat:['int','cha'],star:1,fame:2,loyalty:2,req:0,ok:()=>true,desc:'훈장이 앓아누웠다. 아이들에게 글을 가르쳐 달라.'},
  smuggle:{t:'밀수꾼 단속',ic:'📦',kind:'fight',foe:'도적떼',star:2,fame:6,gold:[150,260],order:5,req:10,ok:r=>r.nodeType==='항구나루'||['교역','상업'].includes(r.economy),desc:'관문을 피해 소금과 쇠를 몰래 들이는 밀수꾼들이 창고에 모였다. 들이쳐 잡아 달라.'},
  deserter:{t:'패잔병 무리 소탕',ic:'🏴',kind:'fight',foe:'도적떼',star:2,fame:7,gold:[140,240],order:6,req:15,ok:r=>r.nodeType==='전략요새'||/변방|방어/.test(r.terrain)||r.damage>.1,desc:'싸움에 진 패잔병들이 흩어지지 않고 마을을 털며 버틴다.'},
  graverob:{t:'도굴꾼 잡기',ic:'⚱',kind:'fight',foe:'도적떼',star:2,fame:6,gold:[120,200],order:5,req:10,ok:r=>['왕도','성곽도시'].includes(r.nodeType)||r.pop>40000,desc:'옛 무덤을 파헤치는 도굴꾼들이 밤마다 고분에 드나든다.'},
  letter:{t:'먼 길 편지 전하기',ic:'✉',kind:'check',stat:['cha','war'],star:1,fame:2,gold:[40,80],req:0,ok:()=>true,desc:'이웃 고을의 혼처에 보낼 편지와 예물을 맡아 달라. 길이 험하다.'},
  lostkid:{t:'잃어버린 아이 찾기',ic:'🧒',kind:'check',stat:['int','war'],star:1,fame:3,loyalty:3,req:0,ok:()=>true,desc:'나물 캐러 간 아이가 돌아오지 않는다. 산과 들을 뒤져 찾아 달라.'},
  bridge:{t:'다리 놓기 거들기',ic:'🌉',kind:'check',stat:['lead','pol'],star:1,fame:3,loyalty:3,req:0,ok:r=>r.terrain==='강가마을'||r.nodeType==='항구나루'||/평원/.test(r.terrain),desc:'장마에 떠내려간 다리를 다시 놓는다. 일꾼들을 이끌어 달라.'},
  plague:{t:'역병 돌보기',ic:'🩺',kind:'check',stat:['int','cha'],star:2,fame:6,loyalty:6,req:10,ok:r=>r.pop>12000,hurt:.18,desc:'마을에 돌림병이 번진다. 의원을 도와 앓는 이들을 돌봐 달라 (옮을 수도 있다).'},
  appraise:{t:'골동품 감정',ic:'🏺',kind:'check',calm:1,stat:['int','pol'],star:1,fame:2,gold:[90,170],req:0,ok:r=>['상업','교역','수공업'].includes(r.economy)||r.pop>30000,desc:'상인이 진품인지 모를 옛 그릇을 들고 왔다. 감정해 주면 사례하겠다고 한다.'},
  poetry:{t:'시회 참가',ic:'🖌',kind:'check',calm:1,stat:['int','cha'],star:2,fame:6,req:15,ok:r=>r.pop>20000||['왕도','성곽도시'].includes(r.nodeType),desc:'고을 선비들이 시회를 연다. 좋은 시를 지으면 이름이 널리 퍼진다.'},
  wrestle:{t:'씨름 대회',ic:'🤼',kind:'check',stat:['war','lead'],star:1,fame:4,gold:[50,110],req:0,ok:r=>[5,6,8,9].includes(G.month)||r.pop>25000,desc:'단오·추석을 맞아 씨름판이 벌어졌다. 이기면 황소 대신 사례금을 준다.'},
  archery:{t:'활쏘기 겨루기',ic:'🎯',kind:'check',stat:['war','int'],star:2,fame:5,gold:[60,120],req:10,ok:()=>true,desc:'고을 한량들이 과녁 맞히기를 겨룬다. 손끝과 침착함이 필요하다.'},
  stranger:{t:'수상한 나그네 뒤밟기',ic:'🕵',kind:'check',stat:['int','war'],star:2,fame:5,order:5,req:10,ok:r=>r.nodeType==='전략요새'||/변방|방어/.test(r.terrain)||r.pop>25000,desc:'남의 나라 말씨를 쓰는 나그네가 성벽 둘레를 살핀다. 정체를 밝혀 달라.'},
  harvest:{t:'추수 거들기',ic:'🌾',kind:'check',stat:['lead','war'],star:1,fame:2,food:[300,500],loyalty:2,req:0,ok:r=>[9,10].includes(G.month)&&(r.economy==='농업'||/평원|시골/.test(r.terrain)),desc:'일손이 모자라 벼가 논에서 썩어 간다. 함께 거둬 주면 곡식을 나눠 준다.'},
  // calm: 몸을 쓰지 않는 일 — 다쳤거나 앓는 동안에도 맡는다 (questCheck)
  scribe:{t:'편지 대신 써 주기',ic:'✉',kind:'check',calm:1,stat:['int','cha'],star:1,fame:2,gold:[30,60],loyalty:2,req:0,ok:()=>true,desc:'멀리 수자리 간 아들에게 소식을 전하고 싶으나 글을 모른다. 마음을 담아 대신 써 달라.'},
  ledger:{t:'장부 셈 맞추기',ic:'📒',kind:'check',calm:1,stat:['int','pol'],star:1,fame:2,gold:[80,150],req:0,ok:r=>['상업','교역','수공업'].includes(r.economy)||r.pop>15000,desc:'객주의 장부와 곳간의 물건이 맞지 않는다. 앉아서 셈을 짚어 어디가 틀렸는지 찾아 달라.'},
  gossip:{t:'주막 손님 말 모으기',ic:'📣',kind:'check',calm:1,stat:['cha','int'],star:1,fame:2,gold:[40,80],order:3,req:0,ok:()=>true,desc:'요사이 장터 물건이 자꾸 없어진다. 주막에 앉아 오가는 손님들의 말을 듣고 짚이는 사람을 알려 달라.'},
  matchm:{t:'혼담에 다리 놓기',ic:'💍',kind:'check',calm:1,stat:['cha','pol'],star:1,fame:2,gold:[50,100],loyalty:2,req:0,ok:()=>true,desc:'두 집안이 혼인을 바라면서도 자존심 때문에 먼저 말을 꺼내지 못한다. 양쪽 어른을 주막에 불러 말을 이어 달라.'},
  tale:{t:'싸움터 이야기 들려주기',ic:'🍶',kind:'check',calm:1,stat:['cha','lead'],star:1,fame:3,gold:[20,50],req:0,ok:()=>true,desc:'주막 손님들이 싸움터에서 겪은 일을 듣고 싶어 한다. 이야기가 좋으면 술값을 내고 이름도 퍼뜨려 준다.'},
  recipe:{t:'약방문 지어 주기',ic:'🩺',kind:'check',calm:1,stat:['int','pol'],star:1,fame:3,loyalty:3,req:0,ok:()=>true,desc:'의원이 먼 고을에 가고 없다. 의원이 두고 간 책을 읽고 앓는 이에게 맞는 약방문을 적어 달라.'},
  verdict:{t:'송사 시비 가리기',ic:'⚖',kind:'check',calm:1,stat:['int','pol'],star:2,fame:5,order:4,req:10,ok:()=>true,desc:'두 사람이 같은 소를 두고 서로 제 것이라 우긴다. 양쪽 말을 듣고 누가 거짓말을 하는지 가려 달라.'},
  epitaph:{t:'비석 글 지어 주기',ic:'🖌',kind:'check',calm:1,stat:['int','cha'],star:2,fame:5,gold:[120,200],req:15,ok:r=>r.pop>15000||['왕도','성곽도시'].includes(r.nodeType),desc:'이름난 집안이 돌아가신 어른의 비를 세운다. 살아온 길을 기리는 글을 지어 달라.'},
  duel:{t:'떠돌이 무사와 겨루기',ic:'⚔',kind:'duel',stat:['war','war'],star:2,fame:6,gold:[50,100],req:20,ok:r=>r.pop>15000,desc:'주막에 머무는 떠돌이 무사가 이 고을에 자기를 이길 자가 없다고 큰소리친다. 고을 들판에서 일기토로 겨룬다.',hurt:.3}};
function questsOf(r){if(r.qTurn===G.turn&&r.quests)return r.quests;
  /* 아직 맡지 않았고 기한이 남은 의뢰는 그대로 둔다 */
  const keep=(r.quests||[]).filter(q=>!q.done&&(q.until||0)>G.turn);const H=r.qHist=r.qHist||{};
  const pool=Object.keys(QUESTS).filter(k=>QUESTS[k].ok(r)),fights=pool.filter(k=>QUESTS[k].kind!=='check'),checks=pool.filter(k=>QUESTS[k].kind==='check');
  const list=keep.map(q=>q.k);for(const k of list)H[k]=G.turn;/* 남아 있는 동안은 '최근에 본 것' */const wOf=k=>{const ago=G.turn-(H[k]??-99);return (QUESTS[k].w||1)*(ago<3?.08:ago<6?.35:ago<10?.7:1);};
  const take=arr=>{const c=arr.filter(k=>!list.includes(k));if(!c.length)return;const t=c.reduce((a,k)=>a+wOf(k),0);let x=Math.random()*t;for(const k of c){x-=wOf(k);if(x<=0){list.push(k);return;}}list.push(c[c.length-1]);};
  const want=4+(Math.random()<.5?1:0),calm=checks.filter(k=>QUESTS[k].calm);if(!list.some(k=>QUESTS[k].kind!=='check'))take(fights.length?fights:checks);/* 몸을 쓰지 않는 일은 늘 둘은 있다 */for(let i=0;i<3&&list.filter(k=>QUESTS[k].calm).length<2;i++)take(calm);for(let i=0;list.length<want&&i<8;i++)take(pool);
  // 도적 무리 의뢰는 규모가 다른 것이 하나 더 올라오기도 한다
  {const g=list.slice(keep.length).find(k=>GANG_KEYS.includes(k)&&k!=='escort');if(g&&Math.random()<.45&&list.filter(k=>k===g).length<2)list.push(g);}
  const f0=myFame(),used=[];
  const sc=1+G.turn/220;const fresh=list.slice(keep.length);for(const k of fresh)H[k]=G.turn;
  r.quests=[...keep,...fresh.map(k=>{const q=QUESTS[k];const foe=Q_FOE[k]||(k==='escort'?Q_FOE.thief:null);let troops=null,size=null;
    if(GANG_KEYS.includes(k)){size=gangSize(f0);for(let t=0;t<4&&used.includes(k+size);t++)size=gangSize(f0);if(used.includes(k+size))size=(size+1)%GANG.length;used.push(k+size);}
    if(foe){troops=foe();if(size!=null)troops=gangTroops(troops,size);for(const u in troops)if(u!=='t_boss'&&(!UT[u].beast||u==='wolf'||u==='boar'))troops[u]=Math.max(10,Math.round(troops[u]*sc/10)*10);}
    const rw=size!=null?GANG[size].rw:1;
    if(k==='duel'){const base=NAME_PARTS[r.owner]&&NATIONS[r.owner]&&!NATIONS[r.owner].tint?r.owner:'백제';const w=clampN(rint(58,74)+Math.round(f0/12)+Math.round(G.turn/120),55,93);
      return {k,size,done:false,troops:null,foe:{name:makeName(NATION_NAMESTYLE[r.owner]?r.owner:base,new Set()),role:'장군',stats:{lead:rint(40,60),war:w,int:rint(30,55),pol:rint(25,50),cha:rint(35,60)},sprite:spriteFor(base,'장군')},gold:Math.round(rint(q.gold[0],q.gold[1])*(1+(w-65)/40)/10)*10,food:0};}
    return {k,size,done:false,troops,gold:q.gold?Math.round(rint(q.gold[0],q.gold[1])*rw/10)*10:0,food:q.food?rint(q.food[0],q.food[1]):0};}).map(q=>(q.until=G.turn+rint(2,3),q))];
  r.qTurn=G.turn;return r.quests;}
// 규모까지 반영한 의뢰 정보 (이름·명성·조건·치안)
function qInfo(q){const Q=QUESTS[q.k];if(q.size==null)return Q;const g=GANG[q.size];
  const t=q.k==='thief'&&q.size===0?'좀도둑 무리 잡기':q.k==='escort'?Q.t+(q.size>=2?' (큰 상단)':''):Q.t;
  return {...Q,t,gang:g,fame:Math.round(Q.fame*g.fm),req:q.k==='escort'?Math.max(Q.req,g.req>=60?40:0):Math.max(g.req,q.size?Q.req:0),order:Q.order?Math.round(Q.order*(.6+q.size*.4)):0,star:Math.min(3,Math.max(1,q.size+1))};}
function questChance(q,me){const Q=QUESTS[q.k];const s=(ST(me,Q.stat[0])+ST(me,Q.stat[1]))/2;return clampN(.4+(s-55)/70-Q.star*.07,.08,.95);}
function questCheck(rid,calm){const me=meOf(),N=G.nations[G.player];if(!me||me.status!=='active')return '내 인물이 움직일 수 없습니다';if(me.location!==rid||me.travel)return '이 고을에 있어야 의뢰를 맡을 수 있습니다';if(me.injured>0&&!calm)return '다친 몸으로는 몸 쓰는 의뢰를 맡을 수 없습니다';if(onCampaign())return '출정 중에는 의뢰를 맡을 수 없습니다 (군대가 돌아온 뒤에)';if(N.ap<=0)return '이번 달 행동력이 없습니다';return null;}
/* 내가 출정 중이거나, 우리 군대가 길 위에 있거나(방랑군), 먼 길을 가는 중 */
function onCampaign(){const me=meOf(),N=G.nations[G.player];if(!me)return false;if(me.marching)return true;if((G.marches||[]).some(m=>m.nation===G.player&&(m.officers||[]).includes(me.id)))return true;if(N&&N.wander&&((G.marches||[]).some(m=>m.nation===G.player)||N.wTrip))return true;return false;}
function questIcon(Q){return Q.spr?`<img src="${encodeURI(posePath(Q.spr))}" alt="">`:`<span class="q-emoji">${Q.ic}</span>`;}
const questN=r=>questsOf(r).filter(q=>!q.done).length+huntInnN(r);
function questListHTML(r){const qs=questsOf(r),me=meOf(),f=myFame(),whyA=questCheck(r.id),whyC=questCheck(r.id,1);
  return `<div class="quests">${qs.map((q,i)=>{const Q=qInfo(q),why=Q.calm?whyC:whyA,lock=f<Q.req,rw=[`📣 명성 +${Q.fame}`,q.gold?`금전 ${q.gold}`:'',q.food?`식량 ${q.food}`:'',Q.order?`치안 +${Q.order}`:'',Q.loyalty?`민심 +${Q.loyalty}`:'',Q.kind==='hunt'?'식량·사례금 (잡은 만큼)':''].filter(Boolean).join(' · ');
    return `<div class="quest${q.done?' done':''}${lock?' lock':''}"><span class="q-img">${questIcon(Q)}</span><div class="q-main"><b>${Q.t}</b>${Q.gang?` <span class="q-gang g${q.size}">${Q.gang.n} 무리</span>`:''} <span class="q-star">${'★'.repeat(Q.star)}${'☆'.repeat(3-Q.star)}</span>${Q.calm?' <span class="tag q-calm">다쳐도 할 수 있음</span>':''}
      <div class="small">${Q.desc}</div><div class="small q-rw">보상: ${rw}</div>${!q.done&&q.until?`<div class="small muted">${q.until-G.turn<=1?'이번 달이 지나면 사라짐':(q.until-G.turn)+'달 동안 남음'}</div>`:''}
      ${Q.kind==='duel'&&q.foe&&me?`<div class="small muted">상대 <b>${esc(q.foe.name)}</b> 무력 ${q.foe.stats.war} · 내 무력 ${ST(me,'war')}</div>`:''}${Q.kind==='check'&&me?`<div class="small muted">성공 가능성 약 ${Math.round(questChance(q,me)*100)}% (${STAT_NAMES[Q.stat[0]]}·${STAT_NAMES[Q.stat[1]]})</div>`:''}${Q.kind!=='check'&&q.troops?`<div class="small muted">${skTxt(q.troops)}</div>`:''}</div>
      <div class="q-act">${q.done?'<span class="tag">끝남</span>':lock?`<span class="small lock-t">명성 ${Q.req} 필요</span>`:`<button class="primary small" ${why?`disabled title="${why}"`:''} onclick="questGo(${r.id},${i})">맡기 ⚡1</button>`}</div></div>`;}).join('')}</div>${huntListHTML(r)}
    ${whyC?`<p class="small muted">${whyC}</p>`:whyA?'<p class="small">다친 동안에는 <b>「다쳐도 할 수 있음」</b> 표시가 있는 의뢰를 맡을 수 있습니다.</p>':''}<p class="small muted">맡지 않은 의뢰는 2~3달 남고, 한 번 나온 의뢰는 한동안 다시 잘 나오지 않습니다. 내 명성 <b>${f}</b> (${fameTier(f).name}) — 큰 의뢰는 명성이 있어야 맡깁니다.</p>`;}
async function questGo(rid,i){const r=R(rid),q=questsOf(r)[i],Q=qInfo(q),me=meOf(),N=G.nations[G.player];const e=questCheck(rid,Q&&Q.calm);if(e){toast(e);return;}if(!q||q.done)return;
  const cp=$('cmd-pop');if(cp)cp.style.display='none';
  const reward=(k={pay:1,fame:1})=>{if(k.pay<1){q.gold=Math.round(q.gold*k.pay/10)*10;q.food=Math.round(q.food*k.pay/10)*10;}const fm=Math.max(1,Math.round(Q.fame*k.fame));q.done=true;addFame(me,fm,`${r.displayName} 주막 의뢰 「${Q.t}」을(를) 해냄`);gainExp(me,2);addMerit(me,1);
    const store=r.owner===G.player?r:null;if(q.gold)huntPay(r,G.player,q.gold);if(q.food){if(store)store.food=(store.food||0)+q.food;else N.food+=q.food;}
    if(Q.order)r.order=Math.min(100,r.order+Q.order);if(Q.loyalty)r.loyalty=Math.min(100,r.loyalty+Q.loyalty);
    return `「${Q.t}」을(를) 해냈다! 명성 +${fm}${q.gold?` · 사례금 ${q.gold}`:''}${q.food?` · 식량 ${q.food}`:''}`;};
  let msg='',ok=false;
  if(Q.kind==='duel'){const foe=q.foe||{name:'떠돌이 무사',role:'장군',stats:{war:68},sprite:spriteFor('백제','장군')};
    const v=await ask(`⚔ ${Q.t} — ${esc(r.displayName)}`,`<div class="q-banner">${questIcon(Q)}<p>${Q.desc}</p></div><div class="duel-arena"><div class="duel-side">${portraitHTML(me,64)}<b>${esc(me.name)}</b><span class="small muted">무력 ${ST(me,'war')}</span></div><div class="duel-vs">VS</div><div class="duel-side">${portraitHTML({...foe,sprite:foe.sprite,nation:'재야'},64)}<b>${esc(foe.name)}</b><span class="small muted">무력 ${foe.stats.war}</span></div></div><p class="small">강공 ▶ 견제 ▶ 막기 ▶ 강공. 직접 겨루면 들판에서 두 사람이 맞붙고 구경꾼이 둘러섭니다 — 겨루는 중에도 「👁 맡기고 관전」으로 지켜볼 수 있습니다. 지면 다칠 수 있습니다.</p>`,
      [{label:'그만두기',value:null},{label:'맡겨서 겨루기',value:'auto'},{label:'⚔ 직접 겨루기',value:'direct',cls:'primary'}]);
    if(!v){if(cp)cp.style.display='';return;}N.ap--;const out=v==='direct'?await soloDuel(r,me,foe):soloDuelAuto(ST(me,'war'),foe.stats.war);
    if(out.won){msg=reward()+` — ${foe.name}을(를) 꺾었다`;ok=true;gainExp(me,2,'war');}
    else{q.done=true;addFame(me,-1,`「${Q.t}」에서 ${foe.name}에게 짐`);msg=`${foe.name}에게 졌다… (명성 −1)`;if(Math.random()<Q.hurt){wound(me,false);msg+=' 다치기까지 했다.';}}}
  else if(Q.kind==='check'){N.ap--;if(Math.random()<questChance(q,me)){msg=reward();ok=true;}else{q.done=true;addFame(me,-1,`「${Q.t}」을(를) 그르침`);msg=`「${Q.t}」을(를) 해내지 못했다. (명성 −1)`;if(Q.hurt&&Math.random()<Q.hurt){wound(me,false);msg+=' 다치기까지 했다.';}}}
  else{let troops=q.troops,title=`${Q.t}${Q.gang?` (${Q.gang.n} 무리)`:''} — ${esc(r.displayName)}`,body=`<div class="q-banner">${questIcon(Q)}<p>${Q.desc}</p></div>`;
    if(Q.kind==='hunt'){const fr=await skFlow(r,title,body+'<p class="small">🏹 사슴·토끼는 사람이 다가오면 달아납니다. 살금살금 다가가 먼저 쏘고, 사냥꾼과 함께 몰면 더 잘 잡힙니다.</p>',HUNT_FIELD,troops);if(!fr){if(cp)cp.style.display='';return;}N.ap--;
      const K=fr.res.kills||{},P=fr.res.preyN||{},got=(K.deer||0)+(K.rabbit||0),all=Math.max(1,(P.deer||0)+(P.rabbit||0));
      q.food=(K.deer||0)*rint(50,70)+(K.rabbit||0)*rint(10,18)+(K.boar||0)*rint(80,110);q.gold=got*rint(3,6);
      const what=[K.deer?`사슴 ${K.deer}마리`:'',K.rabbit?`토끼 ${K.rabbit}마리`:'',K.boar?`멧돼지 ${K.boar}마리`:''].filter(Boolean).join(' · ')||'빈손';
      if(got/all>=.5){msg=reward()+` — ${what} (${got}/${all})`;ok=true;}
      else{q.done=true;const store=r.owner===G.player?r:null;if(q.food){if(store)store.food=(store.food||0)+q.food;else N.food+=q.food;}if(q.gold)huntPay(r,G.player,q.gold);
        if(got>0){addFame(me,1,`「${Q.t}」에서 ${got}마리를 잡음`);msg=`「${Q.t}」: ${what} (${got}/${all}) — 절반을 못 넘겨 이름은 조금만 났다 (명성 +1${q.food?`, 식량 ${q.food}`:''})`;}
        else{addFame(me,-1,`「${Q.t}」에서 빈손으로 돌아옴`);msg=`「${Q.t}」에서 한 마리도 못 잡았다… (명성 −1)`;}}
      if(fr.lost)msg+=` (병사 ${fmt(fr.lost)}명을 잃음)`;}
    else if(Q.kind==='escort'){N.ap--;const sneak=clampN(.45+(ST(me,'war')+ST(me,'lead'))/400,.3,.8);
      if(Math.random()<sneak){msg=reward()+' (길목이 조용했다)';ok=true;}
      else{body=`<div class="q-banner"><img src="${encodeURI(posePath('211'))}" alt=""><p>길목에서 도적 떼가 상단을 덮쳤다!</p></div>`;const fr=await skFlow(r,`상단 호위 — 도적의 습격${Q.gang?` (${Q.gang.n} 무리)`:''}`,body,Q_FIELD.escort,troops);
        if(!fr||!fr.won){q.done=true;addFame(me,-2,'상단을 지키지 못함');msg='상단을 지키지 못했다… (명성 −2)';}else{msg=reward(fr.k)+fsNote(fr);ok=true;}}}
    else{const fr=await skFlow(r,title,body,Q.foe==='맹수'?HUNT_FIELD:Q_FIELD[q.k]||Q_FIELD.bandit,troops);if(!fr){if(cp)cp.style.display='';return;}N.ap--;
      if(fr.won){msg=reward(fr.k)+fsNote(fr);ok=true;}else{q.done=true;addFame(me,-2,`「${Q.t}」에서 물러남`);msg=`「${Q.t}」에서 물러났다… (명성 −2${fr.lost?`, 병사 ${fmt(fr.lost)}명을 잃음`:''})`;}}}
  markBusy(me);logMsg(`${r.displayName}: ${msg}`,ok?'big':'');toast(msg,4500);if(typeof actSfx==='function')actSfx(ok?'win':'fail');if(cp)cp.style.display='';refreshAll();}
function questDialog(rid){const r=R(rid);modal(`<h2>📋 ${esc(r.displayName)} 주막 의뢰</h2>${questListHTML(r)}<div class="modal-btns"><button onclick="closeModal()">닫기</button></div>`);}

// ============================================================
//  삽화가 있는 사건 (우리 고을)
// ============================================================
const RAID_KIND=r=>r.terrain==='강가마을'||r.nodeType==='항구나루'||r.economy==='수산'?'pirates':/산악|변방/.test(r.terrain)||r.nodeType==='전략요새'?'bandits':'thieves';
const RAID_INFO={thieves:{name:'도적',foe:()=>({t_boss:10,t_knife:10*rint(4,9)}),loss:{food:.12,order:8,pop:.01}},
  bandits:{name:'산적',foe:()=>({b_axe:10*rint(6,12),b_bow:10*rint(3,7)}),loss:{gold:.15,order:10,pop:.02}},
  pirates:{name:'해적',foe:()=>({p_sword:10*rint(6,12),p_spear:10*rint(3,8)}),loss:{food:.15,gold:.1,pop:.02}}};
const EVENT_DEF={thieves:{title:'도적 발생',desc:'마을 곡물창고에 도적이 들었습니다. 주민들이 곡물과 물자의 피해를 호소하고 있습니다.'},
  bandits:{title:'산적 발생',desc:'산에서 내려온 산적들이 민가의 재물을 빼앗고 있습니다. 산길의 통행과 주민 안전이 위협받고 있습니다.'},
  pirates:{title:'해적 발생',desc:'해적선이 나루터에 접근해 상륙했습니다. 주민들이 피난하고 물자가 약탈될 위험에 놓였습니다.'},
  locust:{title:'메뚜기 떼 발생',desc:'갑자기 메뚜기 떼가 밀려와 농작물을 갉아먹고 있습니다. 올해 수확량이 줄어들 우려가 큽니다.'},
  flood:{title:'홍수 발생',desc:'계속된 비로 강물이 범람해 논과 민가를 덮쳤습니다. 수해 지역 주민들이 구호를 기다리고 있습니다.'},
  quake:{title:'지진 발생',desc:'땅이 크게 흔들리고 성벽과 가옥이 무너졌습니다. 부서진 시설과 주민 피해를 조사해야 합니다.'},
  drought:{title:'가뭄 발생',desc:'오랜 가뭄으로 하천과 우물이 마르고 곡식이 시들고 있습니다. 물과 식량의 배급이 필요합니다.'}};
// 습격: 나라가 컴퓨터면 곧바로 피해, 우리 고을이면 사건으로 미뤄 고르게 한다
// 습격 무리의 규모: 대개 작거나 중간, 해가 갈수록 큰 무리가 잦아진다 (치안이 낮은 고을도)
function raidSize(r){const y=Math.min(1,(G.turn||0)/120),low=r.order<40?1:0;const w=[4,4,1+y*2+low,y*1.2+low*.6];const t=w.reduce((a,b)=>a+b,0);let x=Math.random()*t;for(let i=0;i<4;i++){x-=w[i];if(x<0)return i;}return 1;}
function raidOccur(r){const k=RAID_KIND(r),I=RAID_INFO[k],size=raidSize(r);const sc=1+G.turn/220,foe=gangTroops(I.foe(),size);for(const u in foe)if(u!=='t_boss')foe[u]=Math.round(foe[u]*sc/10)*10;
  if(r.owner===G.player&&!isWander()){(G.pendingEvents=G.pendingEvents||[]).push({k,rid:r.id,foe,size});return;}
  raidLoss(r,k,GANG[size].loss);}
function raidLoss(r,k,mul){const L=RAID_INFO[k].loss;let s=[];if(L.food){const v=Math.round((r.food||0)*L.food*mul);r.food=Math.max(0,(r.food||0)-v);if(v)s.push(`식량 −${fmt(v)}`);}
  if(L.gold){const v=Math.round((r.gold||0)*L.gold*mul);r.gold=Math.max(0,(r.gold||0)-v);if(v)s.push(`금전 −${fmt(v)}`);}
  if(L.pop){const v=Math.round(r.pop*L.pop*mul);r.pop-=v;if(v)s.push(`인구 −${fmt(v)}`);}if(L.order){r.order=Math.max(0,r.order-L.order*mul);s.push(`치안 −${Math.round(L.order*mul)}`);}return s.join(', ');}
function calamityEvent(r,k){if(r.owner===G.player&&!isWander()&&EVENT_DEF[k])(G.pendingEvents=G.pendingEvents||[]).push({k,rid:r.id});}
// 재해 대응: [이름, 설명, 비용, 효과]
const CAL_CHOICES={
  locust:[['방제 인력 동원','들에 사람을 풀어 메뚜기를 잡고 불을 놓는다',{gold:150},r=>{r.harvestMod=(r.harvestMod||0)/2;return '피해를 절반으로 줄였다';}],['곡물 비축','창고 문을 단단히 닫고 남은 곡식을 지킨다',{gold:60},r=>{r.food=Math.round((r.food||0)*1.1);r.loyalty=Math.min(100,r.loyalty+2);return '창고의 곡식을 지켜 냈다';}]],
  flood:[['구호대 파견','물에 잠긴 마을에 식량과 사람을 보낸다',{food:800},r=>{r.loyalty=Math.min(100,r.loyalty+8);r.pop+=Math.round(r.pop*.01);return '민심 +8, 떠돌던 백성이 돌아왔다';}],['제방 보수','무너진 둑을 다시 쌓는다',{gold:200},r=>{r.damage=Math.max(0,r.damage-.06);r.agri=Math.min(Math.max(r.agri,agriCap(r)),r.agri+4);return '피해 복구, 농업 회복';}]],
  quake:[['구조 인력 파견','무너진 집에서 사람을 구한다',{gold:150},r=>{r.loyalty=Math.min(100,r.loyalty+6);r.pop+=Math.round(r.pop*.012);return '민심 +6, 많은 사람을 구했다';}],['시설 복구','성벽과 관아부터 다시 세운다',{gold:250},r=>{r.wall=Math.min(100,r.wall+8);r.damage=Math.max(0,r.damage-.1);return '성벽·시설 복구';}]],
  drought:[['관개 정비','우물을 파고 물길을 낸다',{gold:200},r=>{r.harvestMod=(r.harvestMod||0)/2;r.agri=Math.min(Math.max(r.agri,agriCap(r)),r.agri+2);return '수확 피해를 절반으로 줄였다';}],['곡물 방출','관청 창고를 열어 곡식을 나눈다',{food:1000},r=>{r.loyalty=Math.min(100,r.loyalty+8);return '민심 +8';}]]};
function evCostOK(r,c){return (!c.gold||(r.gold||0)>=c.gold)&&(!c.food||(r.food||0)>=c.food);}
const evCostTxt=c=>[c.gold?`금전 ${c.gold}`:'',c.food?`식량 ${c.food}`:''].filter(Boolean).join(' · ');
function eventCard(e){const r=R(e.rid),D=EVENT_DEF[e.k];return `<div class="ev-card"><img class="ev-img" src="${encodeURI(EVENT_IMG(e.k))}" alt=""><div class="ev-cap"><b>${D.title}</b> — ${esc(r.displayName)}</div></div><p class="ev-desc">${D.desc}</p>`;}
async function eventFlow(){const list=(G.pendingEvents||[]).splice(0);
  for(const e of list){const r=R(e.rid);if(!r||r.owner!==G.player)continue;const me=meOf(),ruler=me,rule=isRuler(r.id),hereMe=!!(me&&me.location===r.id&&!me.travel&&!me.marching&&me.status==='active');
    if(RAID_INFO[e.k]){const I=RAID_INFO[e.k],gov=r.governor?OFF(r.governor):null;let cmdr=rule&&hereMe?me:gov&&gov.status==='active'&&gov.location===r.id?gov:null;
      const gs=GANG[e.size!=null?e.size:1],guard=Math.round((60+r.pop/800)*(.6+gs.loss*.4));
      let v=rule?null:'gov';if(!rule&&hereMe&&!(me.injured>0))v=await ask(`📜 ${EVENT_DEF[e.k].title}`,eventCard(e)+`<p class="small">${gs.n} 무리 ${I.name} 약 <b>${skCount(e.foe)}</b>명이 내가 머무는 ${esc(r.displayName)}에 나타났습니다. 막는 일은 ${gov?esc(gov.name):'이 고을 사람들'}이 정하지만, 내가 토벌에 나설 수도 있습니다.</p>`,[{label:gov?(gov.king?'왕에게 맡긴다':'태수에게 맡긴다'):'맡겨 둔다',value:'gov'},{label:'⚔ 토벌에 나선다',value:'mefight',cls:'primary'}]);
      if(v==='mefight'){cmdr=me;v='fight';}else if(v==='gov')v=cmdr&&troopsSum(r.troops)>=skCount(e.foe)*2?'fight':(r.gold||0)>=guard?'guard':'none';
      if(rule)v=await ask(`📜 ${EVENT_DEF[e.k].title}`,eventCard(e)+`<p class="small"><span class="q-gang g${e.size!=null?e.size:1}">${gs.n} 무리</span> ${I.name} 약 <b>${skCount(e.foe)}</b>명${e.foe.t_boss?' (두목이 이끎)':''} · ${esc(r.displayName)} 주둔군 ${fmt(troopsSum(r.troops))}명 · 지휘할 사람: ${cmdr?esc(cmdr.name)+(cmdr===me?' (나)':' (태수)'):'<span class="cost-lack">없음 (주둔군만 나섬)</span>'}</p>`,
        [{label:`그냥 둔다 (약탈 피해)`,value:'none'},{label:`경비 강화 (금전 ${guard})`,value:'guard'},{label:`⚔ ${e.k==='pirates'?'수군 출정':e.k==='bandits'?'토벌대 출정':'치안병 파견'}`,value:'fight',cls:'primary'}]);
      if(v==='guard'){if((r.gold||0)>=guard){r.gold-=guard;const s=raidLoss(r,e.k,.35*gs.loss);logMsg(`${r.displayName}: 경비를 늘려 ${I.name} 피해를 줄였다 (${s}).`);}else{const s=raidLoss(r,e.k,gs.loss);logMsg(`${r.displayName}: 금전이 모자라 경비를 늘리지 못했다. ${I.name}에게 털렸다 (${s}).`,'war');}continue;}
      if(v==='fight'){let offs=cmdr?[cmdr]:[],res,lost=0;const K={map:e.k==='pirates'?'shore':'village',mode:'raid',night:e.k==='thieves'?1:0,guard:r.order>=65?3:2};
        if(cmdr===me){const fr=await skFlow(r,`⚔ 토벌 — ${gs.n} ${I.name} 무리`,`<p class="small">${I.name} 무리가 마을로 들어섰습니다. 집과 곳간이 털리기 전에 막아야 합니다.</p>`,K,e.foe,{cancel:false})||{res:{winner:'def'},lost:0,offs:[me]};res=fr.res;lost=fr.lost;offs=fr.offs;}
        else if(!cmdr&&!skSoldK(r).length){const s=raidLoss(r,e.k,gs.loss);logMsg(`${r.displayName}: 맞설 병사가 없어 ${I.name}에게 털렸다 (${s}).`,'war');continue;}
        else{const sq={r,...K,foe:skHeads(e.foe),me:null,offs,sold:skDraft(r,Math.min(SK_SMAX,Math.ceil(skCount(e.foe)*1.15))),hunters:0,nation:G.player};res=skAuto(sq);lost=skAfter(r,sq,res);}
        if(res.winner==='att'){r.order=Math.min(100,r.order+5);const loot=Math.round((40+troopsSum(e.foe)*.8)*gs.rw*Math.max(.4,1-(res.burnt||0)*.12));for(const o of offs)if(o!==me)markBusy(o);r.gold=(r.gold||0)+loot;logMsg(`${r.displayName}: ${I.name}을(를) 물리쳤다! 빼앗긴 재물 ${loot}을(를) 되찾고 치안이 올랐다.${res.burnt?` 집 ${res.burnt}채가 털렸다.`:''}${lost?` (병사 ${fmt(lost)}명 잃음)`:''}`,'big');
          if(me&&(rule||cmdr===me))addFame(me,Math.round((cmdr===me?5:1.5)*gs.fm*10)/10,`${r.displayName}의 ${I.name}을(를) 물리침`);}
        else{const s=raidLoss(r,e.k,1.2*gs.loss);logMsg(`${r.displayName}: 토벌에 실패했다… ${I.name}이(가) 더 날뛰었다 (${s}${lost?`, 병사 ${fmt(lost)}명 잃음`:''}).`,'war');}continue;}
      const s=raidLoss(r,e.k,gs.loss);logMsg(`${r.displayName}: ${I.name}에게 털렸다 (${s}).`,'war');if(me&&rule)addFame(me,-.5,'백성을 돌보지 않음');continue;}
    const ch=CAL_CHOICES[e.k];if(!ch)continue;
    const v=!rule?ch.findIndex(c=>evCostOK(r,c[2])):await ask(`📜 ${EVENT_DEF[e.k].title}`,eventCard(e)+`<p class="small muted">${esc(r.displayName)} 창고: 금전 ${fmt(r.gold||0)} · 식량 ${fmt(r.food||0)}</p>`,
      [{label:'지켜본다',value:-1},...ch.map((c,i)=>({label:`${c[0]} (${evCostTxt(c[2])})${evCostOK(r,c[2])?'':' — 모자람'}`,value:i,cls:i===0?'primary':''}))]);
    if(v>=0){const c=ch[v];if(!evCostOK(r,c[2])){logMsg(`${r.displayName}: 창고가 모자라 ${c[0]}을(를) 하지 못했다.`,'war');continue;}
      if(c[2].gold)r.gold-=c[2].gold;if(c[2].food)r.food-=c[2].food;const s=c[3](r);logMsg(`${r.displayName}: ${rule?'':(g=>g?g.name+(g.king?'':' 태수')+'의 ':'')(r.governor&&OFF(r.governor))}${c[0]} — ${s}.`,rule?'big':'event');if(me&&rule)addFame(me,2,`${r.displayName}의 ${EVENT_DEF[e.k].title.replace(' 발생','')} 수습`);}
  }}

// ============================================================
//  인재 등용: '찾기'(소문을 좇아 만나기)와 '등용'(찾아가 설득·겨루기)을 나눈다
//  - 찾은 인물은 그 고을 주막의 '등용' 칸에 남는다 (p.found)
//  - 등용 성공률은 명성이 크게 좌우하고, 뛰어난 인물일수록 어렵다. 거듭 찾아가면 조금씩 쉬워진다(삼고초려)
//  - 무예가 뛰어난 장수(무력 72 이상)는 말로는 따르지 않는다: 일기토로 이겨야 한다
// ============================================================
const roninTop=p=>Math.max(...['lead','war','int','pol','cha'].map(k=>(p.stats||{})[k]||0));
const needsDuel=p=>p.role==='장군'&&((p.stats||{}).war||0)>=72&&(p.bond||0)<70;/* 친밀 70이면 겨루지 않고 말로도 따른다 */
function markFound(p,rid){p.found=true;p.location=rid;p.rid=p.rid||1e9+parseInt(String(nameHash(p.name+'|'+p.sprite)).replace(/\W/g,''),36)%8e8;/* 어느 컴퓨터에서 만나도 같은 번호 */p.tries=p.tries||0;}
function foundMsg(p){return `${p.name}(${p.role})을(를) 찾았다! 주막의 「🤝 등용」에서 찾아가 ${needsDuel(p)?'무예를 겨루세요 — 자기를 쓰러뜨려야 따르겠다는 무장입니다':'설득하세요'}.`;}
const foundRonin=rid=>G.ronin.filter(p=>p.found&&p.location===rid);
const roninById=id=>G.ronin.find(p=>p.rid===id);
// 연회·술자리에 부르는 재야 인물: 우리 인물과 섞어 다룰 수 있게 만든 손님 (id는 −rid, 본래 인물은 ron)
const ronGuest=p=>({...p,id:-(p.rid=p.rid||++G.seq),nation:'재야',status:'active',sprite:p.sprite||spriteFor('백제',p.role),ron:p,...(p.found?{}:{anon:true,name:'이름 모를 '+(p.role==='책사'?'선비':'무사')})});
// 이 고을에 있는 재야 모두 (아직 못 찾은 사람은 이름을 모르는 손님으로 술자리에 부른다)
const innRonin=rid=>G.ronin.filter(p=>p.location===rid).sort((a,b)=>!!b.found-!!a.found);
// 재야 인물의 친밀을 올리고 이달에 만난 것으로 적는다 (이미 가까우면 덜 오른다)
function roninBond(p,v){const g=Math.max(1,Math.round(v*Math.max(.3,1-(p.bond||0)/120)));p.bond=clampN((p.bond||0)+g,0,100);(G.friendT=G.friendT||{})[friendKey('r',p.rid)]=G.turn;return g;}
function recruitChance(p,off){const f=typeof myFame==='function'?myFame():0;
  return clampN(.1+(ST(off,'cha')-60)/220+Math.min(.42,f/320)-(roninTop(p)-70)/110+(p.tries||0)*.07+(hasSkill(off,'talent')?.1:0)+Math.min(.35,(p.bond||0)/200),.03,.92);}
function joinRonin(p,rid,by){G.ronin=G.ronin.filter(x=>x!==p);
  const base=isWander()?(isMajor(p.base)?p.base:'백제'):G.player;
  const o=newOfficer(G.player,{name:p.name,role:p.role,stats:p.stats,age:p.age,location:rid,sprite:p.sprite||spriteFor(base,p.role),loyalty:rint(72,90)});o.busy=true;if(by)addBond(by,o,15);const me=meOf();if(me&&p.bond)addBond(me,o,Math.round(p.bond*.6));/* 그동안 쌓은 친밀을 이어 간다 */return o;}
function recruitApCheck(){const N=G.nations[G.player];if(N.ap<=0)return '이번 달 행동력이 없습니다';return null;}
// 설득: 행동력 1 · 한 사람에게 한 달에 한 번
function recruitTry(id,offId){const p=roninById(id),off=OFF(offId),N=G.nations[G.player];if(!p||!off)return {ok:false,msg:'만날 수 없습니다'};
  const e=recruitApCheck();if(e)return {ok:false,msg:e};if(needsDuel(p))return {ok:false,msg:`${p.name}은(는) 말로는 따르지 않습니다. 겨루어 이기세요`};
  if(p.tryT===G.turn)return {ok:false,msg:'이번 달에는 이미 찾아갔습니다'};
  N.ap--;p.tryT=G.turn;gainExp(off,1,'cha');const c=recruitChance(p,off);
  if(Math.random()<c){const o=joinRonin(p,p.location,off);return {ok:true,joined:o,msg:`${p.name}(${p.role})이(가) ${off.name}의 청을 받아들여 함께하기로 했다!`};}
  p.tries=(p.tries||0)+1;return {ok:true,msg:`${p.name}이(가) 아직 마음을 열지 않았다. (다시 찾아가면 조금 쉬워지고, 명성이 높을수록 잘 따릅니다)`};}

// ---------- 일기토: 세 가지 수(강공·견제·막기)를 골라 겨룬다 ----------
// 강공 ▶ 견제 ▶ 막기 ▶ 강공 (이기는 수를 내면 크게 베고, 같은 수면 서로 조금씩 다친다). 무력 차이가 피해에 붙는다
const DUEL_MOVES={atk:{n:'강공',ic:'⚔',beats:'feint'},feint:{n:'견제',ic:'🌀',beats:'guard'},guard:{n:'막기',ic:'🛡',beats:'atk'}};
async function duelStart(id,champId,opt={}){const p=roninById(id),c=OFF(champId),N=G.nations[G.player];if(!p||!c)return;
  const e=asActor(champId,recruitApCheck);if(e){toast(e);return;}if(p.duelT===G.turn){toast('이번 달에는 이미 겨루었습니다. 다음 달에 다시 오세요');return;}
  const v=await ask(`⚔ 일기토 — ${esc(p.name)}`,`<div class="duel-arena"><div class="duel-side">${portraitHTML(c,64)}<b>${esc(c.name)}</b><span class="small muted">무력 ${ST(c,'war')}</span></div><div class="duel-vs">VS</div><div class="duel-side">${portraitHTML({...p,sprite:p.sprite||spriteFor('백제',p.role),nation:'재야'},64)}<b>${esc(p.name)}</b><span class="small muted">무력 ${(p.stats||{}).war||60}</span></div></div><p class="small">이기면 ${esc(p.name)}이(가) 함께하고, 지면 ${esc(c.name)}이(가) 가볍게 다칩니다. 직접 겨루면 들판에서 맞붙습니다 (겨루는 중 「👁 맡기고 관전」 가능).</p>`,
    [...(opt.asked?[]:[{label:'그만두기',value:null}]),{label:'맡겨서 겨루기',value:'auto'},{label:'⚔ 직접 겨루기',value:'direct',cls:'primary'}]);if(!v)return;
  asActor(champId,()=>{N.ap--;});markBusy(c);p.duelT=G.turn;const foe={name:p.name,role:p.role,stats:p.stats||{war:60},sprite:p.sprite||spriteFor('백제',p.role)};
  const out=v==='direct'?await soloDuel(R(c.location)||R(p.location),c,foe):soloDuelAuto(ST(c,'war'),foe.stats.war);UI.duel={p,c,hp:[out.won?1:0,out.won?0:1]};duelEnd();}
function duelRender(){const D=UI.duel;if(!D)return;const {p,c}=D;const pw=(p.stats||{}).war||60,cw=ST(c,'war');
  const bar=(v,col)=>`<div class="duel-hp"><i style="width:${Math.max(0,v)}%;background:${col}"></i><b>${Math.max(0,Math.round(v))}</b></div>`;
  const face=(o,nm,w,hp,col)=>`<div class="duel-side">${portraitHTML(o,64)}<b>${esc(nm)}</b><span class="small muted">무력 ${w}</span>${bar(hp,col)}</div>`;
  const res=D.over?(D.hp[1]<=0?`<div class="duel-res win">🏆 ${esc(p.name)}을(를) 쓰러뜨렸다!</div>`:`<div class="duel-res lose">💥 ${esc(c.name)}이(가) 졌다…</div>`):'';
  modal(`<h2>⚔ 일기토 — ${esc(p.name)}</h2><p class="small muted">강공 ▶ 견제 ▶ 막기 ▶ 강공. 상대의 수를 읽어 이기는 수를 내세요. 무력이 높을수록 더 크게 벱니다.</p>
    <div class="duel-arena">${face(c,c.name,cw,D.hp[0],'#7fd16a')}<div class="duel-vs">VS<div class="small muted">${D.round}합</div></div>${face({...p,sprite:p.sprite||spriteFor('백제',p.role),nation:'재야'},p.name,pw,D.hp[1],'#e0634e')}</div>
    <div class="duel-log">${D.log.slice(-4).map(l=>`<div>${l}</div>`).join('')||'<div class="muted">맞서 칼을 겨눈다…</div>'}</div>${res}
    <div class="modal-btns">${D.over?`<button class="primary" id="duel-close">${D.hp[1]<=0?'함께하자고 청한다':'물러난다'}</button>`:Object.entries(DUEL_MOVES).map(([k,m])=>`<button class="duel-mv" data-mv="${k}"><span>${m.ic}</span>${m.n}</button>`).join('')}</div>`,box=>{
    box.querySelectorAll('[data-mv]').forEach(b=>b.onclick=()=>duelMove(b.dataset.mv));
    const cl=$('duel-close');if(cl)cl.onclick=duelEnd;});}
function duelMove(mv){const D=UI.duel;if(!D||D.over)return;const {p,c}=D;const pw=(p.stats||{}).war||60,cw=ST(c,'war');D.round++;
  // 상대는 지난 내 수를 조금 따라 읽는다
  const keys=Object.keys(DUEL_MOVES),last=D.last;let em=keys[Math.floor(Math.random()*3)];if(last&&Math.random()<.35)em=keys.find(k=>DUEL_MOVES[k].beats===last);D.last=mv;
  const dmg=(w1,w2,big)=>Math.round((big?22:7)*(1+(w1-w2)/60)*rnd(.85,1.15));const M=DUEL_MOVES;
  let t=`<b>${esc(c.name)}</b> ${M[mv].ic}${M[mv].n} · <b>${esc(p.name)}</b> ${M[em].ic}${M[em].n} — `;
  if(mv===em){const a=dmg(pw,cw,false),b=dmg(cw,pw,false);D.hp[0]-=a;D.hp[1]-=b;t+=`맞부딪쳐 서로 다쳤다 (−${a} / −${b})`;sfx('clash');}
  else if(M[mv].beats===em){const b=dmg(cw,pw,true);D.hp[1]-=b;t+=`<span style="color:#9fd68a">베었다! −${b}</span>`;sfx('hit');}
  else{const a=dmg(pw,cw,true);D.hp[0]-=a;t+=`<span style="color:#ff9a8a">베였다… −${a}</span>`;sfx('hit');}
  D.log.push(t);if(D.hp[0]<=0||D.hp[1]<=0||D.round>=12){D.over=true;if(D.hp[0]>0&&D.hp[1]>0){if(D.hp[0]>=D.hp[1])D.hp[1]=0;else D.hp[0]=0;}sfx(D.hp[1]<=0?'win':'fall');}
  duelRender();}
function duelEnd(){const D=UI.duel;UI.duel=null;if(!D)return closeModal();const {p,c}=D;
  if(D.hp[1]<=0){const o=joinRonin(p,p.location,c);gainExp(c,4,'war');addFame(meOf(),3,`일기토에서 ${p.name}을(를) 꺾음`);const msg=`${p.name}이(가) "내가 졌소. 이제부터 그대를 따르겠소!" — 함께하기로 했다!`;toast(msg,4000);logMsg(msg,'big');}
  else{p.tries=(p.tries||0)+1;c.injured=Math.max(c.injured||0,1);gainExp(c,2,'war');const msg=`${c.name}이(가) ${p.name}에게 졌다 (가벼운 부상). 다음 달에 다시 겨룰 수 있습니다.`;toast(msg,4000);logMsg(msg,'war');}
  closeModal();refreshAll();if(UI.screen==='region')renderPlace();}

// 주막의 '등용' 칸 (나라·방랑군 함께)
function recruitHTML(r){const list=foundRonin(r.id),N=G.nations[G.player];
  const here=officersOf(G.player).filter(o=>o.location===r.id&&o.status==='active'&&!o.marching);const me=meOf();
  const sorted=here.slice().sort((a,b)=>(b.id===G.me)-(a.id===G.me)||ST(b,'cha')-ST(a,'cha'));const champs=here.slice().sort((a,b)=>ST(b,'war')-ST(a,'war'));
  const body=list.length?list.map(p=>{const duel=needsDuel(p),st=p.stats||{};
    const who=duel?champs:sorted;const sel=`<select data-rsel="${p.rid}">${who.map(o=>`<option value="${o.id}">${o.id===G.me?'🙋 ':''}${esc(o.name)} (${duel?'무력 '+ST(o,'war'):'매력 '+ST(o,'cha')+' · '+Math.round(recruitChance(p,o)*100)+'%'})</option>`).join('')}</select>`;
    const done=duel?p.duelT===G.turn:p.tryT===G.turn;
    return `<div class="rc-ronin"><span class="rr-face">${portraitHTML({...p,sprite:p.sprite||spriteFor('백제',p.role),nation:'재야'},40)}</span><div class="rr-info"><b>${esc(p.name)}</b> <span class="small muted">${p.role} · ${p.age||'?'}세</span>${duel?' <span class="rr-duel">⚔ 무예로 겨루어야 함</span>':''}
      <div class="small">통${st.lead} 무${st.war} 지${st.int} 정${st.pol} 매${st.cha}${p.tries?` · <span class="muted">찾아간 횟수 ${p.tries}</span>`:''} · ${bondTag(p.bond||0)}${p.role==='장군'&&(st.war||0)>=72&&!duel?' <span class="small" style="color:#9fd68a">마음이 통해 말로도 따름</span>':''}</div>
      <div class="line" style="margin-top:3px;gap:4px;flex-wrap:wrap">${who.length?sel:'<span class="small muted">이 고을에 나설 우리 인물이 없습니다</span>'}${who.length?`<button class="small primary" data-rgo="${p.rid}" ${N.ap<=0||done?'disabled':''}>${duel?'⚔ 일기토':'🤝 등용 청하기'}</button>`:''}${done?'<span class="small muted">이번 달은 끝</span>':''}</div></div></div>`;}).join('')
    :'<p class="small muted">아직 찾은 인물이 없습니다. 먼저 「인재 탐색」으로 이 고을의 재야 인물을 찾으세요.</p>';
  return `<div class="cmd"><h4>🤝 등용<span class="small">찾은 인물 ${list.length}명 · 행동력 1</span></h4><p class="small">찾아낸 인물을 찾아가 함께하자고 청합니다. <b>명성</b>이 높을수록, 나서는 이의 <b>매력</b>이 높을수록 잘 따르고, 뛰어난 인물일수록 어렵습니다. 무예가 뛰어난 장수는 <b>일기토</b>로 이겨야 따릅니다.</p>${list.length?`<div class="line rc-bond"><span class="small">💚 <b>친밀</b>이 높을수록 잘 따릅니다. 연회나 술자리에 부르거나 따로 만나 보세요.</span><button class="small" onclick="cmdGo('inn','친분 쌓기')">친분 쌓기</button>${isWander()?'':`<button class="small" onclick="cmdGo('inn','술자리 초청')">술자리 초청</button>`}</div>`:''}${body}</div>`;}
function recruitBind(pp){if(!pp)return;pp.querySelectorAll('[data-rgo]').forEach(b=>b.onclick=()=>{const id=+b.dataset.rgo,p=roninById(id),s=pp.querySelector(`[data-rsel="${id}"]`);if(!p||!s)return;const oid=+s.value;
  if(needsDuel(p)){duelStart(id,oid);return;}const res=recruitTry(id,oid);toast(res.msg,3500);if(res.ok)logMsg(res.msg,res.joined?'big':'');if(typeof actSfx==='function')actSfx(res.joined?'learn':res.ok||res.wait?'ok':'fail');refreshAll();if(UI.screen==='region')renderPlace();});}

// ============================================================
//  관청: 호족·상단의 의뢰 (방랑군) — 달마다 고을마다 2~3건. 누가·무슨 일·상대·보상이 다 보인다
// ============================================================
const WJOBS={
  raid:{t:'도적 소굴 토벌',who:'호족',ic:'⚔',kind:'fight',fame:4,order:4,desc:c=>`${c}의 장원을 노리는 도적 떼가 산속에 소굴을 틀었다. 쳐 없애 주면 사례하겠다고 한다.`},
  caravan:{t:'상단 호위',who:'상단',ic:'🐂',kind:'escort',fame:3,desc:c=>`${c}의 짐수레가 이웃 고을로 간다. 길목에 도적이 나온다는 소문이 있어 무리째 지켜 달라고 한다. 조용히 지나가면 싸울 일도 없다.`},
  granary:{t:'곳간 지키기',who:'호족',ic:'🌾',kind:'check',stat:['war','lead'],fame:1,desc:c=>`가을걷이를 쌓아 둔 ${c}의 곳간에 밤마다 도둑이 든다. 며칠 밤 지켜 주면 곡식으로 갚겠다고 한다.`},
  debt:{t:'빚 받아 오기',who:'상단',ic:'💰',kind:'check',stat:['cha','war'],fame:1,desc:c=>`${c}에게 돈을 빌리고 버티는 토호가 있다. 말로든 힘으로든 받아 오면 받은 돈의 3할을 준다.`},
  drill:{t:'사병 훈련',who:'호족',ic:'🛡',kind:'check',stat:['lead','war'],fame:2,desc:c=>`${c}의 사병들이 오합지졸이다. 한 달 동안 창 쓰는 법과 진 치는 법을 가르쳐 달라고 한다.`},
  books:{t:'장부 정리',who:'상단',ic:'📒',kind:'check',calm:1,stat:['int','pol'],fame:1,pay:[90,170],desc:c=>`${c}이(가) 밀린 장부를 정리해 달라고 한다. 앉아서 셈만 맞추면 되는 일이다.`},
  pact:{t:'호족 사이 다툼 중재',who:'호족',ic:'⚖',kind:'check',calm:1,stat:['pol','cha'],fame:2,pay:[60,120],desc:c=>`${c}이(가) 이웃 호족과 땅 경계를 두고 다툰다. 양쪽을 한자리에 앉혀 말로 풀어 달라고 한다.`},
  copy:{t:'관아 문서 베끼기',who:'관아',ic:'📜',kind:'check',calm:1,stat:['int','pol'],fame:1,pay:[50,100],desc:c=>`${c}의 호적과 문서가 비에 젖어 못 쓰게 되었다. 글 아는 이가 옮겨 적어 달라고 한다.`},
  rebels:{t:'민란 무리 진압',who:'관아',ic:'🔥',kind:'fight',fame:8,order:8,req:30,desc:c=>`관아의 힘이 미치지 않는 골짜기에서 무리가 들고일어나 이웃 마을을 턴다. ${c}이(가) 큰 사례를 걸었다.`}};
function wjClient(r,who){const base=NAME_PARTS[r.owner]&&NATIONS[r.owner]&&!NATIONS[r.owner].tint?r.owner:'백제',sur=pickSur(NATION_NAMESTYLE[r.owner]?r.owner:base);
  return who==='호족'?`${sur}씨 호족`:who==='상단'?`${sur} 행수의 상단`:`${r.displayName} 관아`;}
function wjobsOf(r){if(r.wjTurn===G.turn&&r.wjobs)return r.wjobs;const f=myFame(),men=Math.max(100,troopsSum(bandOf())),me=meOf();
  const pool=Object.keys(WJOBS).filter(k=>!WJOBS[k].req||f>=WJOBS[k].req*.6);const keys=[];
  const fights=pool.filter(k=>WJOBS[k].kind!=='check'),checks=pool.filter(k=>WJOBS[k].kind==='check');
  keys.push(pick(fights));const c=checks.filter(k=>!keys.includes(k));if(c.length)keys.push(pick(c));if(Math.random()<.6){const rest=pool.filter(k=>!keys.includes(k));if(rest.length)keys.push(pick(rest));}if(!keys.some(k=>WJOBS[k].calm))keys.push(pick(checks.filter(k=>WJOBS[k].calm)));
  r.wjobs=keys.map(k=>{const J=WJOBS[k],client=wjClient(r,J.who);let troops=null,gold=0,food=0,foeMen=0;
    if(J.kind!=='check'){foeMen=clampN(Math.round(men*rnd(.35,.7)*(k==='rebels'?1.5:k==='caravan'?.8:1)/10)*10,60,1500);
      troops=k==='rebels'?{b_axe:Math.round(foeMen*.55/10)*10,b_bow:Math.round(foeMen*.25/10)*10,t_knife:Math.max(10,Math.round(foeMen*.2/10)*10)}:{b_axe:Math.round(foeMen*.65/10)*10,b_bow:Math.max(10,Math.round(foeMen*.35/10)*10)};
      gold=Math.round((foeMen*rnd(.5,.8)+(k==='caravan'?160:60))*(k==='rebels'?1.4:1)/10)*10;food=k==='caravan'?0:Math.round(foeMen*rnd(1.2,2)/10)*10;}
    else{const pw=Math.min(1.8,.5+men/1500);if(k==='granary'){food=Math.round(rint(280,520)*pw/10)*10;gold=rint(2,5)*10;}if(k==='debt')gold=Math.round(rint(120,260)*pw/10)*10;if(J.pay)gold=Math.round(rint(J.pay[0],J.pay[1])/10)*10;if(k==='drill'){gold=Math.round(rint(100,190)*pw/10)*10;food=rint(10,20)*10;}}
    const star=J.kind==='check'?1:Math.min(3,Math.max(1,Math.round(foeMen/men*3+(k==='rebels'?1:0))));
    return {k,client,troops,gold,food,foeMen,star,done:false};});
  r.wjTurn=G.turn;return r.wjobs;}
function wjChance(j,me){const J=WJOBS[j.k];if(J.kind!=='check')return 0;const s=(ST(me,J.stat[0])+ST(me,J.stat[1]))/2;return clampN(.45+(s-55)/70,.12,.93);}
function wjEscortQuiet(me){return clampN(.45+(ST(me,'war')+ST(me,'lead'))/400,.3,.8);}
function wjobsHTML(r){const js=wjobsOf(r),me=meOf(),f=myFame(),whyA=wCheck(),whyC=wCheck(1);
  return `<div class="quests">${js.map((j,i)=>{const J=WJOBS[j.k],why=J.calm?whyC:whyA,lock=J.req&&f<J.req;
    const rw=[`📣 명성 +${J.fame}`,j.gold?`💰 금전 ${fmt(j.gold)}`:'',j.food?`🌾 식량 ${fmt(j.food)}`:'',J.order?`치안 +${J.order}`:''].filter(Boolean).join(' · ');
    const info=J.kind==='escort'?`길목의 도적: ${skTxt(j.troops)} · 조용히 지나갈 가능성 ${Math.round(wjEscortQuiet(me)*100)}%`:J.kind==='check'?`성공 가능성 약 ${Math.round(wjChance(j,me)*100)}% (${STAT_NAMES[J.stat[0]]}·${STAT_NAMES[J.stat[1]]}) · 실패하면 명성 −1`
      :`상대: ${Object.keys(j.troops).map(k=>UT[k].name+' 약 '+fmt(j.troops[k])+'명').join(' · ')} (모두 약 ${fmt(j.foeMen)}명 · 우리 ${fmt(troopsSum(bandOf()))}명)${J.kind==='escort'?` · 조용히 지나갈 가능성 ${Math.round(wjEscortQuiet(me)*100)}%`:''}`;
    return `<div class="quest${j.done?' done':''}${lock?' lock':''}"><span class="q-img"><span class="q-emoji">${J.ic}</span></span><div class="q-main"><b>${J.t}</b> <span class="q-gang">${esc(j.client)}</span> <span class="q-star">${'★'.repeat(j.star)}${'☆'.repeat(3-j.star)}</span>${J.calm?' <span class="tag q-calm">다쳐도 할 수 있음</span>':''}
      <div class="small">${J.desc(esc(j.client))}</div><div class="small q-rw">보상: ${rw}</div><div class="small muted">${info}</div></div>
      <div class="q-act">${j.done?'<span class="tag">끝남</span>':lock?`<span class="small lock-t">명성 ${J.req} 필요</span>`:`<button class="primary small" ${why?`disabled title="${why}"`:''} onclick="wjobGo(${r.id},${i})">맡기 ⚡1</button>`}</div></div>`;}).join('')}</div>
    ${whyC||whyA?`<p class="small muted">${whyC||whyA}</p>`:''}<p class="small muted">의뢰는 달마다 바뀝니다. 상대 규모는 우리 무리 크기에 맞춰 나옵니다. 싸움 의뢰는 직접 싸우거나 자동으로 치를 수 있습니다.</p>`;}
async function wjobGo(rid,i){const r=R(rid),j=wjobsOf(r)[i],J=WJOBS[j.k],me=meOf(),N=G.nations[G.player];const e=wCheck(J&&J.calm);if(e){toast(e);return;}if(!j||j.done)return;
  const cp=$('cmd-pop');if(cp)cp.style.display='none';
  const pay=(mul=1,fk=1)=>{j.done=true;const fm=Math.max(1,Math.round(J.fame*fk));const g=Math.round(j.gold*mul),fd=Math.round(j.food*mul);huntPay(r,G.player,g);N.food+=fd;addFame(me,fm,`${j.client}의 의뢰 「${J.t}」을(를) 해냄`);gainExp(me,2);if(J.order)r.order=Math.min(100,r.order+J.order);
    return `${j.client}의 「${J.t}」을(를) 해냈다! 명성 +${fm}${g?` · 금전 ${fmt(g)}`:''}${fd?` · 식량 ${fmt(fd)}`:''}`;};
  const fail=(t,fm=1)=>{j.done=true;addFame(me,-fm,`${j.client}의 의뢰 「${J.t}」을(를) 그르침`);return t+` (명성 −${fm})`;};
  let msg='',ok=false;const title=`${J.ic} ${J.t} — ${esc(j.client)}`,body=`<div class="q-banner"><span class="q-emoji" style="font-size:40px">${J.ic}</span><p>${J.desc(esc(j.client))}</p></div>`;
  if(J.kind==='check'){N.ap--;if(Math.random()<wjChance(j,me)){msg=pay();ok=true;}else{msg=fail(`「${J.t}」을(를) 해내지 못했다.`);if(j.k==='granary'&&Math.random()<.3){wound(me,false);msg+=' 도둑과 맞붙다 다쳤다.';}}}
  else if(J.kind==='escort'){N.ap--;if(Math.random()<wjEscortQuiet(me)){msg=pay()+' (길목이 조용했다)';ok=true;}
    else{const fr=await fightFlow(r,`🐂 상단 호위 — 도적의 습격`,`<div class="q-banner"><span class="q-emoji" style="font-size:40px">⚔</span><p>길목에서 도적 떼가 ${esc(j.client)}의 짐수레를 덮쳤다!</p></div>`,'도적떼',j.troops,false,{guard:true,sk:Q_FIELD.escort});
      if(!fr||!fr.won)msg=fail('짐수레를 지키지 못했다…',2);else{msg=pay(fr.k.pay,fr.k.fame)+fsNote(fr);ok=true;}}}
  else{const fr=await fightFlow(r,title,body,'도적떼',j.troops,false);if(!fr){if(cp)cp.style.display='';return;}N.ap--;
    if(fr.won){msg=pay(fr.k.pay,fr.k.fame)+fsNote(fr);ok=true;}else msg=fail(`「${J.t}」에서 물러났다…${fr.lost?` 병사 ${fmt(fr.lost)}명을 잃었다.`:''}`,2);}
  markBusy(me);logMsg(`${r.displayName}: ${msg}`,ok?'big':'');toast(msg,4500);if(typeof actSfx==='function')actSfx(ok?'win':'fail');if(cp)cp.style.display='';refreshAll();if(UI.screen==='region')renderPlace();}

// ============================================================
//  교류: 주막에서 재야 인물·다른 나라 인물과 술잔을 나누고, 선물하고, 일을 거들어 친밀을 쌓는다
//  - 재야 인물은 우리 무리에 대한 친밀(p.bond), 다른 나라 인물은 나와의 친밀(addBond)
//  - 친밀은 등용(재야)·포섭·꼬드기기 확률을 올린다. 재야 무장은 친밀 70이면 겨루지 않아도 따른다
//  - 한 사람에게 한 달에 한 번, 행동력 1
// ============================================================
const FRIEND_ACTS={
  drink:{name:'술 한잔',icon:'🍶',gold:()=>15,base:7,desc:'주막에서 술잔을 나누며 이야기한다',like:'장군'},
  gift:{name:'선물',icon:'🎁',gold:t=>Math.round(20+t*.6),base:13,desc:'그가 아낄 만한 물건을 보낸다 (뛰어난 인물일수록 값이 든다)',like:'책사'},
  help:{name:'일 거들기',icon:'🛠',gold:()=>0,base:8,desc:'그의 일이나 부탁을 함께 해 준다 (돈은 들지 않고, 명성이 조금 오르기도 한다)',like:null}};
function bondTag(v){v=Math.round(v);const c=v>=70?'#9fd68a':v>=40?'#ffe9a8':v>=15?'#e8d8b0':'#b9ad96';const w=v>=70?'막역함':v>=40?'가까움':v>=15?'안면 있음':'낯섦';return `<span style="color:${c}">친밀 ${v} (${w})</span>`;}
/* 교류할 수 있는 사람: 이 고을에서 찾은 재야 인물 + 이 고을에 있는 다른 나라 인물 */
function friendTargets(r){const L=[];for(const p of foundRonin(r.id))L.push({t:'r',id:p.rid,p,name:p.name,role:p.role,top:roninTop(p),bond:p.bond||0,face:{...p,sprite:p.sprite||spriteFor('백제',p.role),nation:'재야'},sub:'재야'});
  const me=meOf();for(const o of G.officers)if(o.status==='active'&&o.location===r.id&&o.nation!==G.player&&!o.marching&&o.nation!=='재야')L.push({t:'o',id:o.id,o,name:o.name,role:o.role,top:roninTop(o),bond:bondOf(me,o),face:o,sub:`${o.nation}${o.king?' 왕':o.id===r.governor?' 태수':''} · 충성 ${Math.round(o.loyalty)}`});
  return L;}
const friendKey=(t,id)=>t+id;
function friendDone(t,id){return ((G.friendT||{})[friendKey(t,id)])===G.turn;}
function friendGain(kind,x){const me=meOf(),A=FRIEND_ACTS[kind];let g=A.base*(.7+ST(me,'cha')/150)*rnd(.8,1.2);if(A.like&&A.like===x.role)g*=1.3;
  if(x.t==='o'&&x.o.king)g*=.5;g*=Math.max(.25,1-x.bond/110);/* 이미 가까우면 덜 오른다 */return Math.max(1,Math.round(g));}
function friendDo(kind,t,id){const me=meOf(),N=G.nations[G.player],A=FRIEND_ACTS[kind],r=R(UI.region);
  if(!me||me.location!==r.id)return {ok:false,msg:'내가 이 고을에 있어야 만날 수 있습니다'};if(!selfAct(me))return {ok:false,msg:'지금은 사람을 만날 수 없습니다'};
  if(N.ap<=0)return {ok:false,msg:'이번 달 행동력이 없습니다'};
  const x=friendTargets(r).find(y=>y.t===t&&y.id===id);if(!x)return {ok:false,msg:'그 사람을 만날 수 없습니다'};if(friendDone(t,id))return {ok:false,msg:'이번 달에는 이미 만났습니다'};
  const cost=A.gold(x.top);if(N.gold<cost)return {ok:false,msg:lackMsg('gold')};
  N.gold-=cost;N.ap--;(G.friendT=G.friendT||{})[friendKey(t,id)]=G.turn;gainExp(me,1,'cha');
  /* 낯선 사이에서 매력이 낮으면 가끔 어색하게 끝난다 */
  if(x.bond<15&&Math.random()<clampN((55-ST(me,'cha'))/120,0,.3))return {ok:true,msg:`${A.icon} ${x.name}과(와) 만났지만 이야기가 겉돌았다… (친밀 그대로)`};
  const g=friendGain(kind,x);let extra='';
  if(t==='r'){x.p.bond=clampN((x.p.bond||0)+g,0,100);}else addBond(me,x.o,g);
  if(kind==='help'&&Math.random()<.35&&typeof addFame==='function'){addFame(me,1,`${x.name}의 일을 거듦`);extra=' · 명성 +1';}
  const nb=t==='r'?x.p.bond:bondOf(me,x.o);
  const line=kind==='drink'?pick(['밤늦도록 세상 이야기를 나누었다','술잔이 오가며 웃음이 터졌다','젊은 날의 이야기를 털어놓았다']):kind==='gift'?pick(['선물을 받고 고마워했다','"이런 귀한 것을…" 하며 반겼다','말없이 고개를 숙여 받았다']):pick(['함께 땀을 흘리며 일을 마쳤다','부탁을 들어주자 크게 기뻐했다','어려운 일을 함께 풀어냈다']);
  return {ok:true,msg:`${A.icon} ${x.name}: ${line} — 친밀 +${g} (지금 ${Math.round(nb)})${cost?' · 금전 '+cost:''}${extra}`};}
function friendHTML(r){const L=friendTargets(r),N=G.nations[G.player],me=meOf();if(!L.length)return '';const here=me&&me.location===r.id;
  const rows=L.map(x=>{const done=friendDone(x.t,x.id);
    return `<div class="fr-row"><span class="fr-face">${portraitHTML(x.face,36)}</span><div class="fr-info"><b>${esc(x.name)}</b> <span class="small muted">${x.role} · ${x.sub}</span><div class="small">${bondTag(x.bond)}${x.t==='o'&&!x.o.king?` · 포섭 ${Math.round((typeof wPersuadeChance==='function'&&isWander()?wPersuadeChance(x.o):infilMeetChance('sway',x.o))*100)}%`:''}${x.t==='r'&&!needsDuel(x.p)?` · 등용 ${Math.round(recruitChance(x.p,me)*100)}%`:x.t==='r'?' · <span class="muted">친밀 70이면 겨루지 않고 따름</span>':''}</div>
      <div class="fr-acts">${Object.entries(FRIEND_ACTS).map(([k,A])=>{const c=A.gold(x.top);return `<button class="small" title="${A.desc}${A.like?' · '+A.like+'이 좋아함':''}" ${!here||done||N.ap<=0||N.gold<c?'disabled':''} onclick="friendClick('${k}','${x.t}',${x.id})">${A.icon} ${A.name}${c?' <small>'+c+'금</small>':''}${A.like===x.role?' <small class="fr-like">♥</small>':''}</button>`;}).join('')}${x.t==='r'?friendJoinBtn(x,here):''}${done?'<span class="small muted">이번 달은 만남</span>':''}</div></div></div>`;}).join('');
  return `<div class="cmd"><h4>🍶 교류 — 친분 쌓기<span class="small">${L.length}명 · 행동력 1</span></h4><p class="small">재야 인물이나 이 고을에 있는 다른 나라 인물과 어울려 <b>친밀</b>을 쌓습니다. 친밀이 높을수록 <b>등용·포섭·꼬드기기</b>가 잘 되고, 재야 무장은 친밀 70이면 겨루지 않아도 따릅니다. 한 사람에게 한 달에 한 번 (♥ = 좋아하는 방식).${here?'':' <b style="color:#ffb38a">내가 이 고을에 있어야 합니다.</b>'}</p><div class="fr-list">${rows}</div></div>`;}
// 교류하던 자리에서 바로 등용을 청한다 (내가 나선다)
function friendJoinBtn(x,here){const p=x.p,d=needsDuel(p),done=d?p.duelT===G.turn:p.tryT===G.turn,me=meOf();return `<button class="small primary" title="${d?'말로는 따르지 않는 무장입니다. 일기토로 이기면 함께합니다':'함께하자고 청합니다. 친밀이 높을수록 잘 따릅니다'} · 행동력 1" ${!here||done||G.nations[G.player].ap<=0?'disabled':''} onclick="friendJoin(${p.rid})">${d?'⚔ 일기토로 등용':`🤝 등용 ${Math.round(recruitChance(p,me)*100)}%`}</button>${done?`<span class="small muted">${d?'일기토는':'등용은'} 다음 달에</span>`:''}`;}
function friendJoin(id){const p=roninById(id),me=meOf();if(!p||!me)return;if(!selfAct(me))return toast('지금은 사람을 만날 수 없습니다');if(needsDuel(p)){duelStart(id,me.id);return;}
  const res=recruitTry(id,me.id);toast(res.msg,3500);if(res.ok)logMsg(res.msg,res.joined?'big':'');if(typeof actSfx==='function')actSfx(res.joined?'learn':res.ok?'ok':'fail');refreshAll();if(UI.screen==='region')renderPlace();}
function friendClick(k,t,id){const res=friendDo(k,t,id);toast(res.msg,3500);if(res.ok){logMsg(res.msg);if(typeof actSfx==='function')actSfx('ok');}else if(typeof actSfx==='function')actSfx('fail');refreshAll();if(UI.screen==='region'&&typeof renderPlace==='function')renderPlace();}

{const _rt=recruitTry;recruitTry=function(id,offId){return asActor(offId,()=>_rt.apply(this,arguments));};}

/* 새 의뢰 아이콘 (에셋 18_주막의뢰, 128px 그림) */
const QUEST_ICONS={smuggle:'01_밀수꾼_단속',deserter:'02_패잔병_무리_소탕',graverob:'03_도굴꾼_잡기',letter:'04_먼_길_편지_전하기',lostkid:'05_잃어버린_아이_찾기',bridge:'06_다리_놓기_거들기',plague:'07_역병_돌보기',appraise:'08_골동품_감정',poetry:'09_시회_참가',wrestle:'10_씨름_대회',archery:'11_활쏘기_겨루기',stranger:'12_수상한_나그네_뒤밟기',harvest:'13_추수_거들기'};
for(const k in QUEST_ICONS)if(QUESTS[k])QUESTS[k].img=ASSET+'18_주막의뢰/'+QUEST_ICONS[k]+'.webp';
{const _qi=questIcon;questIcon=function(Q){return Q&&Q.img?`<img class="q-icon" src="${encodeURI(Q.img)}" alt="">`:_qi(Q);};}
