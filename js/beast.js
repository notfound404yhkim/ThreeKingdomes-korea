/* ============================================================================
   맹수 출몰: 호랑이 · 곰 · 늑대가 고을에 내려와 백성이 주인공에게 도움을 청한다
   - 사람이 다스리는 나라의 고을(방랑군이면 머무는 고을)에 가끔 나타난다. r.beast = {id,k,n,t,until,hurt,adv}
   - 내가 그 고을에 있으면 촌장이 찾아와 매달린다. 주막 의뢰 맨 위에도 「급한 부탁」으로 남는다
   - 그냥 두면 달마다 사람이 다치고 민심·치안이 떨어진다. 무예가 있는 태수는 스스로 나서기도 한다
   - 잡는 법: 발자국 쫓기(지략) · 덫(금전) · 몰이 사냥(전투) · 홀로 맞서기(무력)
   ============================================================================ */
const BEASTS={
  tiger:{n:'호랑이',ic:'🐯',spr:'203',w:5,num:()=>rint(2,3),unit:'마리',harm:[10,40],fame:14,gold:[160,260],star:3,snd:'tiger',cry:'어흥—!',
    ask:['나리, 살려 주십시오! 간밤에 또 호랑이가 내려와 사람을 물어 갔습니다. 해가 지면 아무도 문밖을 나서지 못합니다.','집채만 한 호랑이가 고갯길에 떡 버티고 앉았습니다. 나무꾼도 장사꾼도 발이 묶였습니다. 제발 도와주십시오!'],
    say:['해가 지면 절대 나가지 마시오. 호랑이가 내려온다오!','어젯밤에도 뒷산에서 어흥 소리가 났소…','호랑이 좀 잡아 주십시오. 무서워 살 수가 없습니다.'],kid:['호랑이가 우리 강아지를 물어 갔어요…','어흥 소리가 나서 이불 속에 숨었어요.']},
  bear:{n:'곰',ic:'🐻',spr:'206',w:4,num:()=>rint(2,3),unit:'마리',harm:[5,20],fame:10,gold:[110,190],star:2,snd:'tiger',cry:'크르릉…',
    ask:['나리! 커다란 곰이 마을로 내려와 곳간 문을 부수고 사람까지 다치게 했습니다. 저희 힘으로는 어쩔 수가 없습니다.','곰이 벌통이며 밭이며 죄다 엎어 놓았습니다. 막아서던 젊은이가 크게 다쳤습니다. 도와주십시오!'],
    say:['곰이 또 내려왔소! 곳간 문이 다 부서졌다오.','산에 나물 캐러 갔다가 곰을 만나 혼쭐이 났소.','누가 저 곰 좀 쫓아 주시오.'],kid:['곰이 우리 집 꿀을 다 먹었어요!','곰 발자국이 제 몸통만 해요.']},
  wolf:{n:'늑대',ic:'🐺',spr:'204',w:2,num:()=>rint(7,11),unit:'마리',harm:[5,15],fame:8,gold:[80,150],star:2,snd:'dog',cry:'아우우—',
    ask:['나리, 늑대 떼가 밤마다 외양간을 덮칩니다. 송아지고 염소고 남아나는 것이 없습니다. 이러다 아이들까지 물려 가겠습니다!'],
    say:['밤마다 늑대 우는 소리에 잠을 못 잡니다.','늑대 떼가 염소를 다 물어 갔소.','아이들은 혼자 내보내지 마시오. 늑대가 돈다오.'],kid:['늑대가 아우우 하고 울어요.','염소가 없어졌어요…']}};
const BEAST_ITEMS={tigerhide:{name:'호피',icon:'🐯',price:700,mor:3,stats:{war:2,cha:3},pl:['bold','ambit'],desc:'고을을 떨게 한 호랑이의 가죽. 깔고 앉으면 절로 위엄이 선다.'},
  bearclaw:{name:'곰 발톱 목걸이',icon:'🐾',price:380,mor:2,stats:{war:2},pl:['bold','loyal'],desc:'손수 잡은 곰의 발톱을 꿴 목걸이. 사냥꾼들이 우러러본다.'}};
for(const k in BEAST_ITEMS){ITEMS[k]={kind:'애장품',special:1,beast:1,...BEAST_ITEMS[k]};if(!ITEM_IDS.includes(k))ITEM_IDS.push(k);}
const BEAST_HIRE=120,BEAST_TRAP=60;
SFX.tiger=(t,v)=>{tone(t,150,1.1,{type:'sawtooth',vol:.2*v,attack:.08,glide:62,filter:{type:'bandpass',f:420,q:1.2}});tone(t+.06,92,1.2,{type:'square',vol:.09*v,attack:.1,glide:48,filter:{type:'lowpass',f:380,q:1}});noise(t,1,{vol:.16*v,f:360,q:.8,attack:.1});};

/* ---------- 나타나고, 해치고, 떠난다 (달마다) ---------- */
const beastAt=rid=>{const r=R(rid);return r&&r.beast||null;};
const beastTell=(r,s,k)=>{const L=new Set(G.officers.filter(o=>isMeAny(o.id)&&o.location===r.id).map(o=>o.nation));L.add(r.owner);logTo([...L],s,k);};
function beastSpawn(r,k){const w=[12,1,2].includes(G.month),L=Object.keys(BEASTS).filter(x=>x!=='bear'||!w);if(!k){let x=Math.random()*L.reduce((a,b)=>a+BEASTS[b].w,0);k=L[0];for(const y of L){x-=BEASTS[y].w;if(x<=0){k=y;break;}}}
  const B=BEASTS[k];r.beast={id:`${G.turn}-${r.id}`,k,n:B.num(),t:G.turn,until:G.turn+rint(5,7),hurt:0};
  beastTell(r,`${B.ic} ${r.displayName}에 ${k==='wolf'?'늑대 떼가':cJo(B.n,'이','가')} 나타났다! 백성들이 도와줄 사람을 찾는다.`,'big');}
function beastMonthly(){
  for(const r of G.regions){const b=r.beast;if(!b)continue;const B=BEASTS[b.k],me=G.officers.some(o=>isMeAny(o.id)&&o.location===r.id&&o.status==='active'&&!o.travel);
    if(b.until<=G.turn){r.beast=null;r.loyalty=Math.max(0,r.loyalty-2);beastTell(r,`${B.ic} ${r.displayName}의 ${cJo(B.n,'은','는')} 끝내 잡히지 않은 채 깊은 산으로 돌아갔다${b.hurt?` (그동안 ${b.hurt}명이 다치거나 죽음)`:''}.`,'event');continue;}
    const gv=r.governor&&OFF(r.governor);if(!me&&G.turn>b.t&&gv&&gv.status==='active'&&!gv.travel&&!gv.marching&&!(gv.injured>0)&&gv.location===r.id&&ST(gv,'war')>=62&&Math.random()<.3){r.beast=null;r.loyalty=Math.min(100,r.loyalty+3);gv.fame=(gv.fame||0)+3;beastTell(r,`${B.ic} ${r.displayName} 태수 ${cJo(gv.name,'이','가')} 사냥꾼들을 이끌고 나가 ${cJo(B.n,'을','를')} 잡았다.`,'event');continue;}
    const h=rint(...B.harm);r.beast={...b,hurt:b.hurt+h,adv:null};r.pop=Math.max(500,r.pop-h);r.loyalty=Math.max(0,r.loyalty-2.5);r.order=Math.max(0,r.order-2);beastTell(r,`${B.ic} ${r.displayName}에 ${k2(b)} 또 내려와 ${h}명이 다치거나 죽었다 (민심 −2.5 · 치안 −2).`,'war');}
  for(const o of G.officers){if(!isMeAny(o.id)||o.status!=='active'||!o.location)continue;const N=G.nations[o.nation];if(!N||G.turn-(N.bstT==null?-2:N.bstT)<4||Math.random()>.24)continue;
    const w=!!N.wander,own=w?[]:regionsOf(o.nation),here=R(o.location),r=w||here.owner===o.nation&&Math.random()<.6?here:pick(own);if(!r||r.beast||own.some(x=>x.beast))continue;N.bstT=G.turn;beastSpawn(r);}}
const k2=b=>b.k==='wolf'?'늑대 떼가':cJo(BEASTS[b.k].n,'이','가');
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);try{if(worldPass())beastMonthly();if(seatPass()){const me=meOf(),b=me&&me.location&&!me.travel&&!me.marching&&me.status==='active'&&beastAt(me.location);if(b&&me.bstAsk!==b.id&&!(G.pending||[]).some(e=>e.beast))(G.pending=G.pending||[]).push({kind:'match',beast:me.location});}}catch(e){console.error(e);}return r;};}
{const _md=matchDialog;matchDialog=function(ev,next){if(!ev||!ev.beast)return _md.apply(this,arguments);beastAsk(ev.beast).then(v=>{next&&next();if(v)beastLater(ev.beast,v);},e=>{console.error(e);next&&next();});};}
// 알림들이 다 닫힌 뒤에 사냥을 시작한다
function beastLater(rid,v,n=0){setTimeout(()=>{if(!$('modal').hidden&&n<200)return beastLater(rid,v,n+1);if($('modal').hidden)v===3?bsDialog(rid):v===2?beastHire(rid):beastGo(rid);},n?300:500);}

/* ---------- 도움을 청하다 ---------- */
const beastPic=b=>`<img class="bst-pic" src="${encodeURI(posePath(BEASTS[b.k].spr))}" alt="">`;
const beastNum=b=>`${BEASTS[b.k].n} ${b.n}마리`;
async function beastAsk(rid){const r=R(rid),b=beastAt(rid),me=meOf();if(!b||!me||me.location!==rid||me.travel)return 0;me.bstAsk=b.id;const B=BEASTS[b.k],why=questCheck(rid),g=huntPurse(r,G.player);sfx(B.snd);
  const v=await ask(`${B.ic} 백성이 도움을 청합니다 — ${esc(r.displayName)}`,`<div class="q-banner bst-ask">${beastPic(b)}<p>촌장이 숨을 헐떡이며 달려와 엎드린다.<br>“${pick(B.ask)}”</p></div><p class="small">${beastNum(b)} · 그냥 두면 달마다 사람이 다치고 민심과 치안이 떨어집니다.${b.hurt?` 지금까지 ${b.hurt}명이 당했습니다.`:''}</p>${why?`<p class="small" style="color:#ffb08a">⚠ ${esc(why)}</p>`:''}`,
    [{label:'지금은 어렵다',value:0},...(typeof bsOf==='function'&&!bsOf(rid)?[{label:'다른 사람을 보낸다',value:3}]:[]),...(g>=BEAST_HIRE?[{label:`사냥꾼을 보낸다 (금전 ${BEAST_HIRE} · 55%)`,value:2}]:[]),...(why?[]:[{label:'내가 나서겠소! ⚡1',value:1,cls:'primary'}])]);
  if(!v)toast('주막 의뢰의 「급한 부탁」에서 다시 맡을 수 있습니다',3500);return v||0;}
function beastHire(rid){const r=R(rid),b=beastAt(rid),B=b&&BEASTS[b.k];if(!b)return;if(b.hire===G.turn)return toast('이번 달에는 이미 사냥꾼을 보냈습니다');if(huntPurse(r,G.player)<BEAST_HIRE)return toast('금전이 모자랍니다');huntPay(r,G.player,-BEAST_HIRE);let m;
  if(Math.random()<.55){r.beast=null;r.order=Math.min(100,r.order+3);r.loyalty=Math.min(100,r.loyalty+3);m=`사냥꾼들이 ${cJo(B.n,'을','를')} 잡아 돌아왔다 (민심 +3 · 치안 +3)`;actSfx('ok');}else{r.beast={...b,hire:G.turn};m=`사냥꾼들이 ${B.n}에게 쫓겨 빈손으로 돌아왔다`;actSfx('fail');}
  logMsg(`${B.ic} ${r.displayName}: ${m}.`,'event');toast(m,4000);refreshAll();}

/* ---------- 사냥 ---------- */
const beastTroops=(b,d)=>{const n=Math.max(1,b.k==='wolf'?Math.round(b.n*(d>0?.65:d<0?1.3:1)):b.n-(d>0?1:0)+(d<0?1:0));return {[BEASTS[b.k].spr==='206'?'bear':b.k]:n*10};};
const beastTrack=me=>clampN(.35+ST(me,'int')/170+(hasSkill(me,'archery')||hasSkill(me,'ambush')?.1:0)+dogNose(me),.25,.95);
const beastSolo=(me,b)=>clampN((ST(me,'war')-52)/62+(hasSkill(me,'hero')?.1:0)+(hasSkill(me,'archery')?.05:0)-(b.k==='tiger'?.12:0)+dogFight(me),.04,.92);
async function beastGo(rid){const r=R(rid),b=beastAt(rid),me=meOf(),N=G.nations[G.player];if(!b)return toast('맹수는 이미 떠났습니다');const fresh=b.adv&&b.advT===G.turn,why=questCheck(rid);if(why&&!(fresh&&N.ap<=0&&why==='이번 달 행동력이 없습니다'))return toast(why);if(UI._bst)return;UI._bst=true;const B=BEASTS[b.k],cp=$('cmd-pop');if(cp)cp.style.display='none';
  const pc=v=>Math.round(v*100)+'%',g=huntPurse(r,G.player),set=x=>{r.beast={...r.beast,...x};},head=t=>`<div class="q-banner bst-ask">${beastPic(b)}<p>${t}</p></div>`;let adv=fresh?b.adv:0,paid=!!fresh;
  try{
    const tk=beastTrack(me),so=beastSolo(me,b);
    const v=await ask(`${B.ic} ${B.n} 사냥 — ${esc(r.displayName)}`,head(fresh?adv>0?'짐승이 숨은 곳을 알아냈다. 이제 덮치기만 하면 된다.':'성난 짐승이 덤불 너머에서 으르렁댄다.':`고을 뒷산에 ${beastNum(b)}의 발자국이 어지럽다. 어떻게 잡을까?`)+(fresh?'':`<p class="small muted">발자국을 잘 쫓거나 덫을 놓으면 상대할 짐승이 줄고, 쫓다가 들키면 성난 짐승이 늘어납니다.</p>`),
      [{label:'그만두기',value:0},...(fresh?[]:[{label:`발자국을 쫓는다 (지략 · ${pc(tk)})`,value:'track'},{label:`덫과 미끼를 놓는다 (금전 ${BEAST_TRAP}${g<BEAST_TRAP?' — 모자람':''})`,value:'trap'}]),...(b.k==='wolf'?[]:[{label:`홀로 맞선다 (무력 · ${pc(so)})`,value:'solo',cls:'danger'}]),{label:'몰이 사냥을 벌인다',value:'drive',cls:'primary'}]);
    if(!v)return;if(v==='trap'&&g<BEAST_TRAP){toast('금전이 모자랍니다');return;}
    let note='';
    if(v==='track'||v==='trap'){N.ap--;paid=true;if(v==='trap'){huntPay(r,G.player,-BEAST_TRAP);adv=1;note='덫에 걸린 짐승이 울부짖는다. 남은 놈만 잡으면 된다!';}
      else{gainExp(me,2,'int');if(Math.random()<tk){adv=1;note='발자국을 따라가 굴에서 잠든 짐승을 찾아냈다. 지금이 기회다!';}else{adv=-1;note='바람이 바뀌었다! 냄새를 맡은 짐승들이 먼저 덤벼든다!';}}
      set({adv,advT:G.turn});sfx(B.snd);}
    if(v==='solo'){if(!paid)N.ap--;gainExp(me,4,'war');sfx(B.snd);if(Math.random()<so){logMsg(`${B.ic} ${me.name}이(가) 홀로 ${b.k==='tiger'?'활 한 자루만 들고 호랑이와 맞서':'창 한 자루로 곰과 맞서'} 쓰러뜨렸다!`,'big');await beastWin(r,b,true);}
      else{const sv=Math.random()<.35;wound(me,sv);set({adv:null});const m=`${B.n}의 앞발에 맞아 ${sv?'크게 ':''}다친 채 업혀 내려왔다.`;logMsg(`${B.ic} ${r.displayName}: ${m}`,'war');addFame(me,-1,`${B.n} 사냥에 실패함`);toast(m,4500);actSfx('fail');}return;}
    const fr=await fightFlow(r,`${B.ic} ${B.n} 사냥 — ${esc(r.displayName)}`,head(note||`몰이꾼들이 징을 울리며 산을 에워싼다. ${B.cry}`)+`<p class="small">🏔 덤비기 전에 몸을 낮추는 때를 보아 옆으로 구르세요. 못 알아챈 짐승을 활로 맞히면 급소입니다.</p>`,'맹수',beastTroops(b,adv),true,{sk:HUNT_FIELD});
    if(!fr)return;if(!paid)N.ap--;
    if(fr.won)await beastWin(r,b,false,fr);
    else{set({adv:null});const m=`${cJo(B.n,'을','를')} 잡지 못하고 물러났다${fr.lost?` (병사 ${fmt(fr.lost)}명을 잃음)`:''}.`;logMsg(`${B.ic} ${r.displayName}: ${m}`,'war');addFame(me,-1,`${B.n} 사냥에 실패함`);toast(m,4500);actSfx('fail');}
  }catch(e){console.error(e);}finally{UI._bst=false;if(cp)cp.style.display='';if(paid&&typeof markBusy==='function')markBusy(me);refreshAll();}}
// 잡았다: 백성의 사례와 가죽
async function beastWin(r,b,solo,fr){const me=meOf(),B=BEASTS[b.k],gold=Math.round(rint(...B.gold)*(1+G.turn/400)/10)*10,fame=B.fame+(solo?8:0);r.beast=null;r.order=Math.min(100,r.order+6);r.loyalty=Math.min(100,r.loyalty+8);huntPay(r,G.player,gold);gainExp(me,3,'war');addMerit(me,3);actSfx('win');
  const id=b.k==='tiger'?'tigerhide':b.k==='bear'?'bearclaw':null,full=itemsOf(me).length>=ITEM_HOLD,vr=isWander()?null:r.owner===G.player?r:vaultHome(me),sell={tiger:320,bear:180,wolf:110}[b.k],hurt=b.k==='bear'?G.officers.filter(o=>o.nation===G.player&&o.status==='active'&&o.location===r.id&&o.injured>0):[];
  const O=[...(id&&!full?[{label:`${ITEMS[id].icon} ${cJo(ITEMS[id].name,'을','를')} 만들어 지닌다`,value:'keep',cls:'primary'}]:[]),...(id&&vr?[{label:`${ITEMS[id].name} — ${esc(vr.displayName)} 보물고에 넣는다`,value:'vault'}]:[]),{label:`가죽을 판다 (금전 ${sell})`,value:'sell'},...(hurt.length?[{label:`웅담으로 다친 이를 고친다 (${hurt.length}명)`,value:'gall'}]:[]),{label:'고기와 가죽을 백성에게 나눈다 (민심 +5 · 명성 +3)',value:'give',cls:id&&!full?'':'primary'}];
  let v=await ask(`🎉 ${cJo(B.n,'을','를')} 잡았다!`,`<div class="q-banner bst-ask">${beastPic(b)}<p>${solo?'홀로 맹수를 쓰러뜨렸다는 소문이 삽시간에 퍼진다. ':''}백성들이 몰려나와 절을 올린다.<br>“이제야 발 뻗고 자겠습니다. 이 은혜를 어찌 갚을지…”</p></div>${id?`<div class="hunt-get">${itemCard(id)}</div>`:''}<p class="small">명성 +${fame} · 사례금 ${gold} · 민심 +8 · 치안 +6${fr&&fr.lost?` · 병사 ${fmt(fr.lost)}명을 잃음`:''}</p>`,O);
  if(v==null)v='give';let m='';if(v==='keep'){me.items=[...itemsOf(me),id];m=` ${cJo(ITEMS[id].name,'을','를')} 지니게 되었다.`;}else if(v==='vault'){vaultOf(vr).push(id);m=` ${cJo(ITEMS[id].name,'을','를')} ${vr.displayName} 보물고에 넣었다.`;}else if(v==='sell'){huntPay(r,G.player,sell);m=` 가죽을 팔아 금전 ${sell}을 얻었다.`;}else if(v==='gall'){for(const o of hurt){o.injured=Math.max(0,o.injured-3);if(!o.injured)o.injSev=0;}m=` 웅담으로 ${hurt.map(o=>o.name).join('·')}의 상처를 돌보았다.`;}else{r.loyalty=Math.min(100,r.loyalty+5);m=' 고기와 가죽은 백성에게 나누어 주었다.';}
  addFame(me,fame+(v==='give'?3:0),`${r.displayName}의 ${cJo(B.n,'을','를')} ${solo?'홀로 ':''}잡음`);logMsg(`${B.ic} ${r.displayName}을(를) 떨게 하던 ${cJo(B.n,'을','를')} 잡았다. 사례금 ${gold}을 받았다.${m}`,'big');toast(`${B.ic} ${cJo(B.n,'을','를')} 잡았다!${m}`,4500);}

/* ---------- 화면 ---------- */
// 주막 의뢰 맨 위의 「급한 부탁」
{const _ql=questListHTML;questListHTML=function(r){const h=_ql.apply(this,arguments),b=r&&r.beast;if(!b)return h;const B=BEASTS[b.k],why=questCheck(r.id),fresh=b.adv&&b.advT===G.turn,g=huntPurse(r,G.player),here=meOf()&&meOf().location===r.id;
  return `<div class="quest bst-row"><span class="q-img">${questIcon(B)}</span><div class="q-main"><b>${B.n} 사냥</b> <span class="q-gang g2">급한 부탁</span> ${huntStars(B.star)}<div class="small">${beastNum(b)}${b.k==='wolf'?'가 무리 지어':'가'} 고을에 내려와 사람을 해친다.${b.hurt?` 지금까지 ${b.hurt}명이 당했다.`:''} 백성들이 도움을 기다린다.</div><div class="small q-rw">보상: 📣 명성 +${B.fame} · 금전 ${B.gold.join('~')} · 민심 +8 · 치안 +6 · 가죽</div><div class="small muted">그냥 두면 달마다 민심 −2.5 · 치안 −2</div></div>
    <div class="q-act bst-act"><button class="primary small" ${why&&!fresh?`disabled title="${esc(why)}"`:''} onclick="beastGo(${r.id})">나서기 ${fresh?'':'⚡1'}</button><button class="small" ${!here||g<BEAST_HIRE||b.hire===G.turn?'disabled':''} onclick="beastHire(${r.id})">사냥꾼 보내기 · 금전 ${BEAST_HIRE}</button></div></div>${h}`;};}
{const _ss=survSideHTML;survSideHTML=function(id){const h=_ss.apply(this,arguments),r=R(id),b=r.beast,me=meOf();if(!b||!me||r.owner!==G.player&&me.location!==id)return h;const B=BEASTS[b.k],here=me.location===id&&!me.travel,why=questCheck(id);
  return `<div class="intel" style="border-color:#e0874e"><b>${B.ic} ${beastNum(b)} 출몰</b> <span class="small muted">${b.hurt?`${b.hurt}명이 당함`:'백성이 도움을 청함'}</span>${here?`<div class="btnrow"><button class="primary" ${why?`disabled title="${esc(why)}"`:''} onclick="beastGo(${id})">🏹 사냥에 나서기</button></div>`:'<div class="small muted">직접 가면 잡을 수 있습니다.</div>'}</div>${h}`;};}
{const _mr=mapRender;mapRender=function(){_mr.apply(this,arguments);if(!G||!MV.cv||!MV.V)return;const me=meOf(),L=G.regions.filter(r=>r.beast&&(r.owner===G.player||me&&me.location===r.id));if(!L.length)return;const V=MV.V,ctx=MV.ctx,q=MK*Math.max(1,13/(22*MK*V.s/V.dpr));
  ctx.save();ctx.setTransform(V.s,0,0,V.s,-V.x0*V.s,-V.y0*V.s);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${17*q}px "Segoe UI Emoji",sans-serif`;
  for(const r of L){const d=MAP_DEF.regions[r.id-1],x=d.x+25*q,y=d.y+2*q+1.5*q*Math.sin(MV.pulse*4);ctx.fillStyle='rgba(92,28,12,.93)';ctx.strokeStyle='#ff9b5a';ctx.lineWidth=2*q;ctx.beginPath();ctx.arc(x,y,13*q,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.fillText(BEASTS[r.beast.k].ic,x,y+q);}
  ctx.restore();};}
// 마을 그림: 맹수가 고을 가장자리를 어슬렁거린다 (누르면 운다)
for(const k in BEASTS){const s=BEASTS[k].spr;CITY_FILES['animal'+s]=`14_야생동물/${s}_${SPRITE[s].name}_시트.webp`;ANI_SAY[s]=[BEASTS[k].snd,BEASTS[k].cry];}
{const _cf=cityFrame;cityFrame=function(city,t){const L=_cf.apply(this,arguments),r=CV.city===city&&CV.rid&&R(CV.rid),b=r&&r.beast;if(!b)return L;const n=Math.min(4,b.n),A=city._bst&&city._bst.id===b.id?city._bst.a:(city._bst={id:b.id,a:Array.from({length:n},(_,i)=>({i}))}).a;
  A.forEach((ref,i)=>{const q=t*.05+i*.22+(b.t%7),x=CITY_W*(.5+.37*Math.cos(q)),y=CITY_H*(.55+.33*Math.sin(q));L.push({key:'animal'+BEASTS[b.k].spr,x,y,size:b.k==='wolf'?96:140,row:0,col:Math.floor((t+i*.3)*5)%4,flip:-Math.sin(q)<0,kind:'actor',ref});});
  return L.sort((a,b)=>a.y-b.y||a.x-b.x);};}
{const _tl=townLines;townLines=function(r,k){const L=_tl.apply(this,arguments),b=r&&r.beast;if(b)L.push([14,civWho(k)==='kid'?BEASTS[b.k].kid:BEASTS[b.k].say]);return L;};}
// 달 중간에 그 고을로 들어서도 매달린다
{const _or=UI.openRegion;UI.openRegion=function(id){const p=_or.apply(this,arguments);Promise.resolve(p).then(()=>setTimeout(()=>{try{const me=meOf(),b=beastAt(id);if(!b||!me||me.bstAsk===b.id||me.location!==id||me.travel||UI.region!==id||UI.screen!=='region'||!$('modal').hidden||(MPX.on&&MPX.pass))return;beastAsk(id).then(v=>{if(v)beastLater(id,v);});}catch(e){console.error(e);}},600));return p;};}
