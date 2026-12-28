/* ============================================================================
   출정·약탈·수송의 허락
   - 왕과 태수(맡은 고을·관할)는 마음대로 명령한다. 국정을 대신 보는 중신도 그렇다.
   - 그 밖의 인재는 있는 고을의 군대를 편성해 왕에게 건의하고, 허락을 받아야 떠난다.
   - 가능성은 왕의 신임·공적·관등과, 하려는 일의 형편(병력, 남는 수비군, 상대와의 사이, 받을 고을의 사정)으로 정해진다.
   - 허락받으면 출정·약탈은 제 행동력만, 수송은 행동력 1. 물리치면 행동력 1과 신임이 줄고, 같은 일은 다음 달에야 다시 건의할 수 있다.
   - 왕이 맡긴 수송 임무(G.haul)와 나 혼자 옮겨 가는 길은 허락이 필요 없다.
   G.cmdAsk {march|raid|transfer: 거절당한 달}  ·  G.cmdOk 허락받았으나 아직 떠나지 못한 일 {k,from,to,men,val,turn}
   ============================================================================ */
const PC_NAME={march:'출정',raid:'약탈',transfer:'수송'},PC_FAV={march:-2,raid:-3,transfer:-1},PC_LATE=3;
// 허락 없이 명령할 수 있는 고을인가
function cmdFree(id){const r=R(id);if(!r||r.owner!==G.player)return false;if(isKing()||isWander()||ruleDomain().has(id))return true;const k=kingOf(G.player);if(!k)return true;return canCommand(id)&&regentOf(G.player)===meOf();}
const cmdAsk=id=>canCommand(id)&&!cmdFree(id);
// x {from,to,men 병력,left 남는 병력,offs [id],gold,food,pop,gear}
const cmdVal=x=>(x.gold||0)+(x.food||0)/5+(x.pop||0)/2+(x.gear||0)*50;
function cmdDirect(kind,x){if(!cmdAsk(x.from))return true;if(kind!=='transfer')return false;const bare=!x.men&&!x.pop&&!x.gear,o=x.offs||[];
  if(bare&&!o.length&&G.haul&&!haulDone(G.haul)&&G.haul.rid===x.to&&(x.gold||x.food))return true;return bare&&!x.gold&&!x.food&&o.length===1&&o[0]===G.me;}
const cmdOkNow=(kind,x)=>{const q=G.cmdOk;return !!(q&&q.turn===G.turn&&q.k===kind&&q.from===x.from&&q.to===x.to&&(x.men||0)<=q.men*1.1+10&&cmdVal(x)<=q.val*1.1+20&&(x.offs||[]).filter(i=>i!==G.me).length<=q.offs+1);};
const cmdNo=kind=>(G.cmdAsk||{})[kind];
// 받아들일 가능성과 그 까닭
function cmdAskInfo(kind,x){const n=G.player,N=G.nations[n],me=meOf(),k=kingOf(n),a=R(x.from),t=R(x.to),why=[];if(!k||!me||!t)return {p:0,why};let p={march:.34,raid:.28,transfer:.42}[kind];
  const add=(v,s)=>{p+=v;if(Math.abs(v)>=.02)why.push([s,v]);},fav=G.favor==null?50:G.favor,ps=personaOf(k),lv=rkLv(me),war=G.marches.some(m=>m.nation!==n&&m.to===x.from),near=neighborsOf(a.id).map(R).filter(r=>r.owner!==n&&r.owner!=='중립'&&atWar(n,r.owner)).reduce((m,r)=>Math.max(m,troopsSum(r.troops)),0);
  add((fav-50)/220,fav>=50?'왕의 신임이 두터움':'왕의 신임이 얕음');add(Math.min(.12,mrS(me)/400),'공적');add(clampN((lv-3)*.025,-.05,.12),lv>=3?`관등 ${lv}단계`:'관등이 낮음');if(kind!=='transfer'&&rkSeatOf(me)==='war')add(.14,seatName(n,'war')+' 자리');
  if(x.men){const L=x.left||0;if(war)add(kind==='raid'?-.12:-.22,'적군이 이 고을로 오고 있음');else if(near&&L<near*.35)add(-.12,'남는 수비군이 적음');else if(L>=Math.max(300,near*.8))add(.07,'고을을 지킬 병사가 남음');}
  if(kind!=='transfer'){const rel=(N.relations||{})[t.owner]||0,it=intelOf(t.id),wall=isSiege(t);if(t.owner==='중립')add(.1,'주인 없는 땅');else if(rel<=-20)add(.1,`${t.owner}와 사이가 나쁨`);else if(rel>=20)add(-.16,`${t.owner}와 사이가 좋음`);
    const kn=t.owner==='중립'?null:nationIntelOf(t.owner);if(kn&&(kn.troops||0)>nationTroops(n)*1.6)add(-.12,`${t.owner}의 군세가 강함`);
    if(kind==='march'){const foe=['live','report'].includes(it.level)?troopsSum(it.d.troops):it.level==='rough'?Math.round(troopsSum(t.troops)/500)*500||troopsSum(t.troops):null,q=foe==null?null:(x.men||0)/Math.max(50,foe*(wall?1.4:1));if(q==null)add(-.06,'적의 병력을 모름');else if(q>=1.5)add(.15,'이길 병력이 됨');else if(q<.9)add(q<.6?-.24:-.15,'병력이 모자람');
      if(G.marches.some(m=>m.nation===n&&m.to===t.id))add(.12,'먼저 떠난 우리 군을 도움');add(ps==='bold'||ps==='ambit'?.08:ps==='care'?-.1:0,{bold:'호방한 왕',ambit:'야심 큰 왕',care:'신중한 왕'}[ps]);}
    else{const os=(x.offs||[]).map(OFF).filter(Boolean),s=os.length?raidSeen(x.men||0,t,os):1;add(s<.3?.12:s>.6?-.14:0,s<.3?'들킬 걱정이 적음':'들키기 쉬움');add(ps==='just'?-.13:ps==='warm'?-.1:ps==='sly'?.07:0,ps==='sly'?'잇속에 밝은 왕':'백성을 아끼는 왕');if((a.gold||0)<200||(a.food||0)<(popFood(a)+eatOf(a))*2)add(.08,'고을 살림이 어려움');}}
  else{const w=haulWant(t),mon=popFood(a)+eatOf(a);if(w&&(x.food&&w.f||x.gold&&w.g))add(.2,'받을 고을이 급함');if(x.men&&G.marches.some(m=>m.nation!==n&&m.to===t.id))add(.28,'위태로운 고을을 도움');
    if(x.food&&(a.food||0)-x.food<mon*2)add(-.24,'이 고을이 먹을 식량이 모자라짐');if(x.gold&&(a.gold||0)-x.gold<100)add(-.12,'이 고을 금고가 비게 됨');if(x.pop)add(-.1,'백성을 옮기는 일');if((x.offs||[]).some(i=>i!==G.me))add(-.06,'다른 인물까지 옮김');if(!x.men&&!x.pop&&cmdVal(x)<600)add(.15,'가벼운 물자');}
  const no=cmdNo(kind);if(no!=null&&G.turn-no<PC_LATE)add(-.1,'얼마 전 물리친 일');
  return {p:clampN(p,.05,.95),why:why.sort((u,v)=>Math.abs(v[1])-Math.abs(u[1])).slice(0,5)};}
const pcCol=p=>p>=.55?'#9fd68a':p>=.3?'#ffd36b':'#ff9a8a',pcWhy=w=>w.map(([t,v])=>`<span style="color:${v>0?'#9fd68a':'#ff9a8a'}">${v>0?'▲':'▼'} ${esc(t)}</span>`).join(' ');
// 떠나기 전에 걸릴 일을 먼저 본다 (허락만 받고 못 떠나는 일이 없게)
function cmdDry(kind,x){const N=G.nations[G.player],a=R(x.from),t=R(x.to),ap=kind==='raid'?apOf('raid'):1;if(N.ap<ap)return '행동력이 모자랍니다';const me=meOf();if(me.travel||me.marching)return '길 위에서는 건의할 수 없습니다';
  if(kind==='march'){const tr=treaty(G.player,t.owner);if(tr)return `${t.owner}와(과)는 ${tr} 중이라 칠 수 없습니다`;if((x.men||0)<100)return '100명 이상 보내야 합니다';if(!(x.offs||[]).length)return '지휘할 장수가 필요합니다';if((x.food||0)>(a.food||0))return '군량이 부족합니다';
    const rt=marchRoute(G.player,x.from,x.to);if(!rt)return '우리 땅을 지나 닿을 수 있는 곳이 아닙니다';if(roadType(rt.path[rt.path.length-1],x.to)==='해로'){const need=Math.ceil(x.men/GEAR.transport.carry);if((x.ships||0)<need)return `바닷길입니다. 수송선이 ${need}척 필요합니다 (보낼 수송선 ${x.ships||0}척)`;}}
  else if(kind==='transfer'&&!x.men&&!cmdVal(x)&&!(x.offs||[]).length)return '보낼 것을 먼저 고르세요';return '';}
// 편성 창 아래에 가능성과 까닭을 보이고 단추 글을 바꾼다
function cmdPetShow(el,btn,kind,x,label,off){if(!btn)return;const put=(h,l,d)=>{if(el){el.innerHTML=h;el.hidden=!h;}btn.innerHTML=l;btn.disabled=!!d;};if(cmdDirect(kind,x))return put('',label,off);const k=kingOf(G.player);
  if(cmdOkNow(kind,x))return put(`<b style="color:#9fd68a">✔ ${esc(k.name)}이(가) 이미 허락한 일입니다</b>`,label,off);
  if(cmdNo(kind)===G.turn)return put(`<b class="red">이달에는 ${PC_NAME[kind]} 건의를 다시 할 수 없습니다</b> <span class="muted">왕이 이미 물리쳤습니다. 다음 달에 다시 건의하세요.</span>`,'🙏 왕에게 건의',true);
  const q=cmdAskInfo(kind,x);put(`<span class="pc-k">${portraitHTML(k,34)}</span><span><b>${esc(k.name)}</b>의 허락이 필요합니다 · 들어줄 가능성 <b style="color:${pcCol(q.p)}">${Math.round(q.p*100)}%</b> <span class="muted">물리치면 행동력 1 · 신임 −${-PC_FAV[kind]}</span><br><span class="pet-why">${pcWhy(q.why)}</span></span>`,`🙏 왕에게 건의 (행동력 ${kind==='raid'?apOf('raid'):1})`,off||G.nations[G.player].ap<1);}
// 건의하고, 허락하면 run(앞말)을 부른다. run은 떠났으면 참을 돌려준다
async function cmdPetGo(kind,x,run){if(cmdDirect(kind,x))return run('');const N=G.nations[G.player],k=kingOf(G.player),me=meOf();
  const go=async say=>{const s0=G.seq,ok=await run(say);if(ok){for(const m of [...G.marches,...(G.convoys||[])])if(m.id>s0&&m.nation===G.player&&(m.officers||[]).every(i=>OFF(i)&&OFF(i).nation===G.player)){m.pet=G.me;m.petOk=G.cmdOk;}G.cmdOk=null;if(kind==='transfer')N.ap=Math.max(0,N.ap-1);refreshAll();}return ok;};
  const bad=cmdDry(kind,x);if(bad)return toast(bad,3500);if(cmdOkNow(kind,x))return go('');if(cmdNo(kind)===G.turn)return toast(`이달에는 ${PC_NAME[kind]} 건의를 다시 할 수 없습니다`);
  const q=cmdAskInfo(kind,x),t=R(x.to),what=kind==='transfer'?`${t.displayName}${wRo(t.displayName).slice(t.displayName.length)} 수송`:`${t.displayName} ${PC_NAME[kind]}`;
  if(Math.random()<q.p){G.cmdOk={k:kind,from:x.from,to:x.to,men:x.men||0,val:cmdVal(x),offs:(x.offs||[]).filter(i=>i!==G.me).length,turn:G.turn};G.favor=Math.min(100,(G.favor==null?50:G.favor)+1);logMsg(`🙏 ${cJo(k.name,'이','가')} ${what} 건의를 허락했다.`,'big');return go(`${cJo(k.name,'이','가')} 허락했다. `);}
  N.ap=Math.max(0,N.ap-1);(G.cmdAsk=G.cmdAsk||{})[kind]=G.turn;const d=PC_FAV[kind];G.favor=clampN((G.favor==null?50:G.favor)+d,0,100);logMsg(`🙏 ${cJo(k.name,'이','가')} ${what} 건의를 물리쳤다 (신임 ${String(d).replace('-','−')}).`,'war');if(typeof resSfx==='function')resSfx({ok:false},'deal');
  const w=q.why.filter(v=>v[1]<0).slice(0,2),SAY={march:'“지금은 군사를 움직일 때가 아니다.”',raid:'“도적질로 나라의 이름을 더럽힐 수 없다.”',transfer:'“그 물자는 이곳에 두어라.”'};closeModal();refreshAll();
  await ask('🙏 건의를 물리쳤다',`<div class="nd-head">${portraitHTML(k,56)}<div><b>${esc(k.name)}</b> ${personaTag(k)}<br><span>${SAY[kind]}</span></div></div><p>${esc(what)} 건의가 받아들여지지 않았습니다. 신임 <b>${String(d).replace('-','−')}</b> (지금 ${Math.round(G.favor)})</p>${w.length?`<p class="small">왕이 꺼린 까닭 · ${pcWhy(w)}</p>`:''}<p class="small muted">${PC_NAME[kind]} 건의는 다음 달에 다시 할 수 있습니다. 허락 없이 군대를 움직이려면 태수가 되어야 합니다.</p>`,[{label:'물러난다',value:1,cls:'primary'}]);refreshAll();return false;}
// 떠난 그달에 출정을 취소하면 받았던 허락은 그대로 남는다
{const _cm=cancelMarch;cancelMarch=function(m){const r=_cm.apply(this,arguments);if(m.petOk&&m.petOk.turn===G.turn&&m.nation===G.player)G.cmdOk=m.petOk;return r;};}
// 명령 칸에 붙는 말
const cmdAskTag=id=>cmdAsk(id)?'<p class="small pc-tag">🙏 왕의 허락을 받아야 떠날 수 있습니다</p>':'';
// 「왕에게 건의」 창에도 놓는다
function cmdPetDialog(){const me=meOf(),k=kingOf(G.player),id=myRegionId();if(!me||!k||!id||!cmdAsk(id))return toast('내가 있는 우리 고을에서 건의할 수 있습니다');const r=R(id),D={march:['cmMarch','적 고을을 치러 갑니다','marchDialog'],raid:[null,'차지하지 않고 금전·식량만 빼앗아 옵니다','raidPickMap'],transfer:['cmMove','다른 우리 고을로 병력과 물자를 보냅니다','transferDialog']};
  modal(`<div class="modal-head"><h2>🙏 왕에게 건의</h2><button onclick="closeModal()">닫기</button></div><div class="nd-head">${portraitHTML(k,56)}<div><b>${esc(k.name)}</b> ${personaTag(k)}<br><small class="muted">왕의 신임 ${Math.round(G.favor==null?50:G.favor)}</small></div></div><p class="small muted">왕도 태수도 아니면 <b>${esc(r.displayName)}</b>의 군대와 물자를 움직일 때 왕의 허락이 필요합니다. 편성을 마치면 들어줄 가능성이 보입니다.</p>
    <div class="pc-list">${Object.entries(D).map(([key,[ic,d]])=>{const no=cmdNo(key)===G.turn,w=key==='raid'&&raidWhy(r);return `<button data-pc="${key}" ${no||w?'disabled':''}><b>${key==='raid'?'🏴':uic(ic)} ${PC_NAME[key]}</b><small>${esc(no?'이달에는 왕이 이미 물리쳤습니다':w||d)}</small></button>`;}).join('')}</div>`,box=>{box.querySelectorAll('[data-pc]').forEach(b=>b.onclick=()=>{const f=D[b.dataset.pc][2];closeModal();window[f](id);});});}
{const _pet=petitionDialog;petitionDialog=function(){_pet.apply(this,arguments);const t=document.querySelector('#modal-box .rel-tabs');if(!t||!t.querySelector('[data-pt]')||t.querySelector('[data-pcmd]')||!cmdAsk(myRegionId()))return;const b=document.createElement('button');b.dataset.pcmd='1';b.innerHTML='⚔ 출정·약탈·수송';b.onclick=()=>cmdPetDialog();t.appendChild(b);};}
