/* ============================================================================
   장터 물품: 주먹밥 · 사약 · 애장품
   - 주먹밥·사약은 o.bag = {rice, poison} 에 담긴다 (소지품 3칸과 따로)
   - 주먹밥: 전투 중 장수 카드의 🍙 단추나 0 → 그 장수의 체력이 조금 찬다. 컴퓨터 장수는 다치면 스스로 먹는다
   - 사약: 같은 고을에 있는 사람의 술잔에 탄다 (40% 안팎). 들키면 원수가 된다
   - 애장품: 소지품으로 지니면 이끄는 군대의 사기가 조금 오른다 (it.mor). 성격에 맞으면 +1
   - 다른 인물은 달마다 받는 녹봉을 모아(o.coin) 필요할 때 스스로 산다
   ============================================================================ */
const BAGS={rice:{n:'주먹밥',i:'🍙',p:10,max:5,d:'전투 중 장수가 먹으면 체력이 15% 찬다'},
  poison:{n:'사약',i:'🧪',p:200,max:2,d:'같은 고을에 있는 사람에게 몰래 먹인다. 성공은 40% 안팎, 들키면 원수가 된다'}};
const RICE={heal:.15,cd:20};
AP_COST.poison=2;
const bagOf=o=>o.bag||(o.bag={});
const bagN=(o,k)=>o&&o.bag&&o.bag[k]||0;
/* ---------- 애장품 (ITEMS에 더한다. pl = 아끼는 성격) ---------- */
const KEEPS={
  redknot:{name:'벗의 붉은 매듭',icon:'🎀',price:90,mor:1,pl:['loyal','warm'],desc:'먼 길 떠나는 벗이 무사하기를 빌며 엮은 매듭.'},
  luckcharm:{name:'행운의 부적',icon:'🧧',price:140,mor:2,pl:['care','sly'],desc:'화살이 비켜 간다는 낡은 부적.'},
  homebell:{name:'고향의 청동방울',icon:'🔔',price:170,mor:2,pl:['warm','care','bold'],desc:'흔들면 고향 마을의 소리가 난다는 방울.'},
  jadetag:{name:'가문의 옥패',icon:'💠',price:260,mor:2,stats:{cha:1},pl:['just','ambit'],desc:'대대로 물려받은 구름무늬 옥패.'},
  oldpommel:{name:'선대의 칼장식',icon:'⚜',price:340,mor:3,stats:{war:1},pl:['bold','cool','loyal'],desc:'선대가 쓰던 칼에서 떼어 낸 고리자루 장식.'}};
for(const k in KEEPS){ITEMS[k]={kind:'애장품',stats:{},special:1,...KEEPS[k]};if(!ITEM_IDS.includes(k))ITEM_IDS.push(k);}
ITEM_KIND_COL.애장품='#6a3a52';
// 이 사람이 지닌 애장품이 올려 주는 사기 (가장 좋은 것 하나)
const keepLike=(o,id)=>!!(ITEMS[id]&&ITEMS[id].pl&&o&&ITEMS[id].pl.includes(personaOf(o)));
const keepMor=(o,id)=>ITEMS[id]&&ITEMS[id].mor?ITEMS[id].mor+(keepLike(o,id)?1:0):0;
function keepBest(o){let b=null,v=0;for(const id of o&&o.items||[]){const m=keepMor(o,id);if(m>v){v=m;b=id;}}return {id:b,v};}
{const _em=ensureMorale;ensureMorale=function(spec){const ds=[spec.att,spec.def],first=ds.map(d=>d.morale==null);_em.apply(this,arguments);
  ds.forEach((d,i)=>{if(!first[i])return;let v=0;for(const o of d.officers||[])if(o.status==='active')v+=keepBest(o).v;v=Math.min(6,v);if(!v)return;
    d.morale=clampN(d.morale+v,5,100);(d.moraleWhy=d.moraleWhy||[]).push(['장수들의 애장품',v]);});};}
/* ---------- 장터 ---------- */
function keepShop(r){if(!r.kshop||(G.turn||0)-(r.kshopT||0)>=3){const pool=Object.keys(KEEPS),a=[],n=(r.comm||0)>=60?3:2;while(a.length<n){const k=pick(pool);if(!a.includes(k))a.push(k);}r.kshop=a;r.kshopT=G.turn||0;}return r.kshop;}
const goodsPrice=(r,p)=>Math.max(5,Math.round(p*((r.comm||0)>=70?.95:1)/5)*5);
// 시장과 주막에서 물건을 사면 값의 1할이 세금으로 그 고을 금고에 들어간다
function buyTax(r,p){const t=Math.round(p*.1);if(r&&t>0)r.gold=(r.gold||0)+t;return t;}
function goodsPay(r,p){return at(r.id,()=>{const N=G.nations[G.player];if(N.gold+pkOf()<p)return lackMsg('gold');N.gold-=pkTake(p);return '';});}
function goodsDone(m,after){toast(m+(after||''),3000);logMsg(m);resSfx({ok:true},'gift');refreshAll();renderPlace();}
function goodsBuy(rid,k){const r=R(rid),me=meOf(),g=BAGS[k];if(!r||!me||!g)return;if(bagN(me,k)>=g.max)return toast(`${cJo(g.n,'은','는')} ${g.max}개까지 지닐 수 있습니다`);
  const p=goodsPrice(r,g.p),e=goodsPay(r,p);if(e)return toast(e);buyTax(r,p);bagOf(me)[k]=bagN(me,k)+1;goodsDone(`${r.displayName} 장터에서 ${g.i} ${cJo(g.n,'을','를')} 샀다 (금전 ${p}).`,` 가진 것 ${bagN(me,k)}개`);}
function keepBuy(rid,id){const r=R(rid),me=meOf(),it=ITEMS[id];if(!r||!me||!keepShop(r).includes(id))return;if(itemsOf(me).length>=ITEM_HOLD)return toast(`이미 ${ITEM_HOLD}가지를 지니고 있습니다. 팔거나 선물하거나 보물고에 넣은 뒤 사세요`);
  const p=goodsPrice(r,it.price),e=goodsPay(r,p);if(e)return toast(e);buyTax(r,p);r.kshop=r.kshop.filter(x=>x!==id);me.items.push(id);goodsDone(`${r.displayName} 장터에서 ${it.icon} ${cJo(it.name,'을','를')} 샀다 (금전 ${p}).`,` 지니면 군대의 사기 +${keepMor(me,id)}`);}
function goodsHTML(r){const me=meOf();if(!me)return '';const gold=G.nations[G.player].gold+pkOf(),full=itemsOf(me).length>=ITEM_HOLD,row=(i,n,own,d,p,fn,off)=>`<div class="wg gd"><span class="wg-i">${i}</span><span class="wg-t"><b>${n}</b>${own}<br><small class="muted">${d}</small></span><button class="small primary" onclick="${fn}" ${off||gold<p?'disabled':''}>${p} 금전</button></div>`;
  return `<p class="small muted">산 물건은 내가 지닙니다.</p><div class="wg-grid">${Object.entries(BAGS).filter(([,g])=>!g.hide).map(([k,g])=>row(g.i,g.n,` <small class="muted">가진 것 ${bagN(me,k)}/${g.max}</small>`,g.d,goodsPrice(r,g.p),`goodsBuy(${r.id},'${k}')`,bagN(me,k)>=g.max)).join('')}</div>
    <h4 style="margin-top:10px">🍀 애장품 <span class="small muted">지니면 내가 나간 전투에서 우리 군 사기가 조금 오름 · ${3-((G.turn||0)-(keepShop(r),r.kshopT||0))}달 뒤 바뀜</span></h4>
    <div class="wg-grid">${keepShop(r).map(id=>{const it=ITEMS[id];return row(it.icon,it.name,keepLike(me,id)?' <small style="color:#ff9ab8">아끼는 물건</small>':'',`<b style="color:#9fd68a">사기 +${keepMor(me,id)}</b>${itemStatTxt(id).replace(/사기\+\d ?/,'')?' · '+itemStatTxt(id).replace(/사기\+\d ?/,''):''} · ${it.desc}`,goodsPrice(r,it.price),`keepBuy(${r.id},'${id}')`,full);}).join('')||'<p class="small muted">다 팔렸습니다. 곧 새 물건이 들어옵니다.</p>'}</div>
    ${full?`<p class="small" style="color:#f2a99b">소지품 ${ITEM_HOLD}칸이 차서 애장품을 더 살 수 없습니다.</p>`:''}`;}
/* ---------- 사약 ---------- */
const poisonOdds=(a,t)=>clampN(.4+(ST(a,'int')-ST(t,'int'))/400+(bondOf(a,t)>=30?.05:0),.3,.5);
function poisonErr(me,t){if(!bagN(me,'poison'))return '사약이 없습니다 (시장에서 삽니다)';const e=meetCheck(me,t);if(e)return e;if(me.injured>0)return '다친 몸으로는 할 수 없습니다';if(t.poisonT===G.turn)return '이달에는 이미 경계하고 있습니다';return '';}
// 결과: 성공하면 숨지거나(6할) 크게 앓고 아무도 모른다. 실패하면 셋 중 둘은 들켜 원수가 된다
function poisonDo(a,t,win){bagOf(a).poison=Math.max(0,bagN(a,'poison')-1);t.poisonT=G.turn;if(win==null)win=Math.random()<poisonOdds(a,t);const mine=t.id===G.me,out={win,dead:false,caught:false},us=isPlayer(a.nation)||isPlayer(t.nation);
  if(win){if(!mine&&Math.random()<.6){const kg=!!t.king;kill(t,'술자리에서 돌아온 뒤 갑자기 숨졌다');if(t.status==='dead')slainMark(a,t,false,'독',kg);out.dead=true;}else{t.sick=Math.max(t.sick||0,3);t.sickSev=true;t.health=Math.max(10,(t.health==null?80:t.health)-15);if(us&&!mine)logMsg(`${cJo(t.name,'이','가')} 술자리에서 돌아온 뒤 중병에 걸렸다.`,'event');}
    out.msg=`🧪 음독 — ${out.dead?`${cJo(t.name,'이','가')} 숨졌다`:mine?'술을 마신 뒤 쓰러졌다. 석 달 동안 크게 앓는다':`${cJo(t.name,'이','가')} 중병에 걸렸다`}. 아무도 까닭을 모른다.`;return out;}
  out.caught=mine||Math.random()<.67;if(out.caught){const KN=assassinKin(a,t);assassinGrief(a,t,false,KN);assassinExposed(a,t,'poison');}
  out.msg=out.caught?`🧪 음독 — ${cJo(a.name,'이','가')} ${mine?'내':t.name+'의'} 술에 사약을 탄 일이 들통났다! 두 사람은 원수가 되었다.`:`🧪 음독 — ${cJo(t.name,'이','가')} 술잔을 엎질러 실패했다. 다행히 들키지는 않았다.`;
  if(us&&(out.caught||a.id===G.me))logMsg(out.msg,out.caught?'war':'event');return out;}
async function poisonAsk(id){const me=meOf(),t=OFF(id),N=G.nations[G.player];if(!me||!t)return;const e=poisonErr(me,t);if(e)return toast(e,3000);const ap=apOf('poison');if(usesAP(G.player)&&N.ap<ap)return toast(`행동력이 부족합니다 (${ap} 필요)`);
  const v=await ask('🧪 음독 시도',`${personalEventArt('poisonAttempt')}<p><b>${esc(t.name)}</b>의 술잔에 사약을 탑니다. 행동력 ${ap} · 사약 1개 소모. 성공할 듯 <b>${Math.round(poisonOdds(me,t)*100)}%</b>.</p><p class="small muted">성공하면 숨지거나 크게 앓으며 아무도 모릅니다. 들키면 <b>원수</b>가 되고, 공이 깎이며 관등이 떨어집니다. 다른 나라 사람이면 나라 사이도 나빠집니다.</p>`,[{label:'그만두기',value:0},{label:'🧪 술잔에 탄다',value:1,cls:'danger'}]);
  if(!v||poisonErr(me,t)||usesAP(G.player)&&N.ap<ap)return;if(usesAP(G.player))N.ap-=ap;const r=poisonDo(me,t);closeModal();toast(r.msg,4500);resSfx({ok:r.win},'ok');refreshAll();}
// 직접 암살: 이긴 일기토는 상대의 목숨을 거둔다
async function killAsk(id){const t=OFF(id);if(!t||t.status!=='active')return;const v=await ask('🗡 암살 — 목숨을 건 일기토',`${personalEventArt('personalDuel')}<p>${portraitHTML(t,44)} <b>${esc(t.name)}</b>(무력 ${ST(t,'war')})을(를) 홀로 찾아가 칼을 겨룹니다. 내 무력 ${ST(meOf(),'war')} · 행동력 ${apOf('assassinSelf')} 소모.</p><p class="small muted">이기면 상대는 목숨을 잃고, 지면 내가 석 달 동안 크게 다칩니다. 꾸민 일이 드러나면 공이 깎이고 관등이 떨어집니다.</p>`,[{label:'그만두기',value:0},{label:'🗡 찾아간다',value:1,cls:'danger'}]);if(v)assassinTry(id,'self');}
{const _od=officerDetail;officerDetail=function(id){const r=_od.apply(this,arguments),o=OFF(id),me=meOf(),box=$('modal-box');if(!o||!box||!me)return r;
  const its=box.querySelector('.det-items');if(its&&o.id===G.me)its.insertAdjacentHTML('beforeend',` <span class="small muted">${Object.entries(BAGS).filter(([k])=>bagN(o,k)).map(([k,g])=>`${g.i} ${g.n} ${bagN(o,k)}`).join(' · ')}</span>`);
  else if(its&&o.nation===G.player&&o.coin>0)its.insertAdjacentHTML('beforeend',` <span class="small muted" title="녹봉을 모은 돈입니다. 필요한 물건을 시장에서 스스로 삽니다">🪙 모은 돈 ${fmt(Math.round(o.coin))}</span>`);
  const bt=box.querySelector('.modal-btns');if(bt&&o!==me&&o.status==='active'&&me.status==='active'){const add=(t,f,tip)=>{const b=document.createElement('button');b.textContent=t;b.className='danger';b.title=tip;b.onclick=f;bt.prepend(b);};
    if(bagN(me,'poison')){const e=poisonErr(me,o);if(!e||whereOf(me)===whereOf(o))add('🧪 음독 시도',()=>poisonAsk(o.id),e||'술잔에 사약을 탑니다');}
    if(feudOf(me,o)>=10)add('🗡 암살 (일기토)',()=>killAsk(o.id),'사이가 나쁜 사람을 찾아가 목숨을 걸고 겨룹니다');}
  return r;};}
// 사이가 나쁜 이가 나에게 술을 권한다: 화해일 수도, 사약일 수도 있다
function cupDialog(ev,next){const a=OFF(ev.a),me=meOf();if(!a||!me||a.status!=='active'||me.status!=='active'){next&&next();return;}
  modal(`<h2>🍶 ${esc(cJo(a.name,'이','가'))} 술을 권한다</h2>${personalEventArt('poisonAttempt')}<p>${portraitHTML(a,48)} 사이가 좋지 않던 ${esc(cJo(a.name,'이','가'))} 술병을 들고 찾아와 말합니다. “지난 일은 잊고 한잔하십시다.”</p><p class="small muted">진심일 수도 있고, 다른 뜻이 있을 수도 있습니다.</p><div class="modal-btns"><button class="primary" id="cup-y">잔을 받는다</button><button id="cup-n">사양한다</button></div>`,box=>{
    const done=m=>{toast(m,4500);closeModal();refreshAll();next&&next();};
    box.querySelector('#cup-y').onclick=()=>{if(ev.real)return done(poisonDo(a,me).msg);addFeud(a,me,-30);addBond(a,me,6);const m=`🍶 ${cJo(a.name,'과','와')} 잔을 비우며 묵은 감정을 풀었다. 원한이 줄었다.`;logMsg(m,'event');done(m);};
    box.querySelector('#cup-n').onclick=()=>{addFeud(a,me,4);done(`${a.name}의 술을 사양했다. ${ev.real?'술병을 거두는 손이 떨리고 있었다.':'서운한 얼굴로 돌아갔다.'}`);};});}
{const _md=matchDialog;matchDialog=function(ev,next){if(ev&&ev.cup)return cupDialog(ev,next);return _md.apply(this,arguments);};}
/* ---------- 다른 인물: 녹봉을 모아 필요한 것을 산다 ---------- */
const coinPay=o=>o.king?40:Math.round(3+((rankOf(o)||{}).gold||5)*1.5);// 녹봉에 제 땅·살림에서 나는 것을 조금 더한다
function goodsMonthly(){const me=meOf(),foes={};for(const key in G.feuds||{}){if(G.feuds[key]<28)continue;const [x,y]=key.split('-').map(Number);(foes[x]=foes[x]||[]).push(y);(foes[y]=foes[y]||[]).push(x);}
  const war={},atW=n=>war[n]!=null?war[n]:war[n]=NATION_IDS.some(x=>x!==n&&x!=='중립'&&G.nations[x]&&G.nations[x].alive&&G.nations[n]&&G.nations[n].treaties&&atWar(n,x));
  for(const o of turnOfficers()){if(o.status!=='active'||o.id===G.me)continue;const inc=coinPay(o);if(o.coin==null)o.coin=inc*rint(4,20);o.coin=Math.min(1500,o.coin+inc);
    const r=o.location&&R(o.location);if(!r||o.travel||o.marching||r.owner!==o.nation)continue;const near=me&&o.nation===G.player&&me.location===r.id;
    // 싸움터에 나갈 장수는 주먹밥을 챙긴다
    if(o.role!=='책사'&&atW(o.nation)&&bagN(o,'rice')<3&&Math.random()<.3){const p=goodsPrice(r,BAGS.rice.p);if(o.coin>=p*2){o.coin-=p;buyTax(r,p);bagOf(o).rice=bagN(o,'rice')+1;}}
    // 마음에 드는 애장품 하나 · 살림이 넉넉하면 제 일에 맞는 보물도
    if(itemsOf(o).length<ITEM_HOLD&&!keepBest(o).id&&Math.random()<.02){const l=keepShop(r).filter(k=>o.coin>=goodsPrice(r,ITEMS[k].price)*1.3).sort((a,b)=>keepMor(o,b)-keepMor(o,a));
      if(l.length){const k=l[0];o.coin-=goodsPrice(r,ITEMS[k].price);buyTax(r,goodsPrice(r,ITEMS[k].price));r.kshop=r.kshop.filter(x=>x!==k);o.items.push(k);if(near)logMsg(`${cJo(o.name,'이','가')} 장터에서 ${ITEMS[k].icon} ${cJo(ITEMS[k].name,'을','를')} 샀다.`);}}
    else if(itemsOf(o).length<2&&o.coin>=350&&Math.random()<.025){const l=shopOf(r).filter(k=>!ITEMS[k].mor&&(!ITEMS[k].likes||ITEMS[k].likes===o.role)&&o.coin>=shopPrice(r,k));
      if(l.length){const k=pick(l);o.coin-=shopPrice(r,k);buyTax(r,shopPrice(r,k));r.shop=r.shop.filter(x=>x!==k);o.items.push(k);if(near)logMsg(`${cJo(o.name,'이','가')} 모아 둔 녹봉으로 ${ITEMS[k].icon} ${cJo(ITEMS[k].name,'을','를')} 샀다.`);}}
    // 원수가 있고 그럴 만한 성격이면 사약을 구해 두었다가, 같은 고을에서 만나면 쓴다
    const F=(foes[o.id]||[]).map(OFF).filter(x=>x&&x.status==='active');if(!F.length)continue;
    if(!bagN(o,'poison')){const p=goodsPrice(r,BAGS.poison.p);if(['sly','ambit','cool'].includes(personaOf(o))&&o.coin>=p&&Math.random()<.04){o.coin-=p;buyTax(r,p);bagOf(o).poison=1;}continue;}
    const t=F.find(x=>x.location===o.location&&!x.travel&&!x.marching)||F.find(x=>x.nation===o.nation&&!x.travel&&!x.marching&&x.location);if(!t||Math.random()>(t.location===o.location?.25:.1))continue;// 다른 고을이면 술자리를 핑계로 찾아간다
    if(isMeAny(t.id))inSeatOfMe(t.id,()=>{G.pending=G.pending||[];if(!G.pending.some(e=>e.cup||e.assassin))G.pending.push({kind:'match',cup:true,a:o.id,real:true});});else poisonDo(o,t);}
  // 원한을 풀려고 술을 들고 오는 이도 있다
  if(me&&me.status==='active'&&me.location&&!me.travel&&!me.marching&&Math.random()<.12){const L=(G.officers||[]).filter(x=>x.id!==me.id&&x.status==='active'&&x.location===me.location&&!x.travel&&!x.marching&&feudOf(me,x)>=20&&['warm','just','loyal','bold','care'].includes(personaOf(x)));
    G.pending=G.pending||[];if(L.length&&!G.pending.some(e=>e.cup||e.assassin))G.pending.push({kind:'match',cup:true,a:pick(L).id,real:false});}}
{const _et=endTurn;endTurn=async function(){const res=await _et.apply(this,arguments);try{mstep(goodsMonthly);}catch(e){console.error(e);}return res;};}
/* ---------- 전투: 주먹밥 ---------- */
// 0을 눌렀을 때 먹을 사람: 조종 중인 장수 → 고른 분대의 장수 → 주먹밥을 가진 가장 다친 장수
function riceFocus(){const ok=u=>u&&!u.dead&&!u.fled&&u.officer;if(ok(B.ctrl))return B.ctrl.officer;const L=B.squads.filter(q=>q.side===B.player&&ok(q.general)&&(!q.ally||B.spec.allyCmd)),s=L.find(q=>B.sel.has(q));if(s)return s.general.officer;
  const h=L.map(q=>q.general).filter(u=>bagN(u.officer,'rice')).sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp)[0];return h?h.officer:null;}
function riceEat(o,auto){if(!B||B.phase!=='fight'||B.duel||!o)return false;const u=genUnitOf(o);if(!u||u.dead||u.fled)return false;const say=t=>{if(!auto)addText(u.x,u.y-84,t,'#fff','#334',1);return false;};
  if(!bagN(o,'rice'))return say('주먹밥이 없습니다');if(u.riceT>B.time)return say(`${Math.ceil(u.riceT-B.time)}초 뒤에 먹을 수 있습니다`);if(u.hp>=u.mhp*.99)return say('아직 배고프지 않습니다');
  const h=Math.min(u.mhp-u.hp,u.mhp*RICE.heal);u.hp+=h;o.bag.rice--;u.riceT=B.time+RICE.cd;addText(u.x,u.y-84,`🍙 체력 +${Math.round(h)}`,'#fff6d0','#2f5a34',1.2);if(!auto&&UI.battleSkillsTick)UI.battleSkillsTick();return true;}
{const _bu=battleUpdate;let last=0;battleUpdate=function(){const r=_bu.apply(this,arguments);if(B&&B.phase==='fight'&&!B.duel&&!B.spec.duelMode&&!B.spec.hunt){if(B.time<last)last=0;if(B.time-last>1){last=B.time;
  for(const q of B.squads){const u=q.general;if(!u||u.dead||u.fled||!u.officer||u.hp>=u.mhp*.5||!bagN(u.officer,'rice'))continue;if(q.side===B.player&&!q.ally&&!B.autoPlayer&&!B.watch)continue;riceEat(u.officer,true);}}}return r;};}
{const _bs=UI.battleSkills;UI.battleSkills=function(){const r=_bs.apply(this,arguments),el=$('bt-skills');if(!el||!B||B.watch||B.spec.duelMode)return r;
  el.querySelectorAll('.gcard').forEach(c=>{const o=OFF(+c.dataset.gc);if(!o||!bagN(o,'rice'))return;let k=c.querySelector('.gc-sk');if(!k){k=document.createElement('div');k.className='gc-sk';c.appendChild(k);}
    const b=document.createElement('button');b.className='rice t-sup';b.dataset.rice=o.id;b.title=`주먹밥을 먹어 ${o.name}의 체력을 ${Math.round(RICE.heal*100)}% 채웁니다 · 단축키 0 (조종하거나 고른 장수, 없으면 가장 다친 장수) · ${RICE.cd}초마다`;b.innerHTML='<span>🍙</span><small></small><i></i>';b.onclick=()=>riceEat(o);k.appendChild(b);});UI.battleSkillsTick();return r;};}
{const _bt=UI.battleSkillsTick;UI.battleSkillsTick=function(){const r=_bt.apply(this,arguments);if(!B)return r;document.querySelectorAll('#bt-skills [data-rice]').forEach(b=>{const o=OFF(+b.dataset.rice),u=o&&genUnitOf(o),n=bagN(o,'rice'),cd=u?Math.max(0,(u.riceT||0)-B.time):0,out=!u||u.dead||u.fled;
  b.disabled=out||!n||cd>0||B.phase!=='fight';b.querySelector('small').textContent='주먹밥 '+n;b.querySelector('i').textContent=cd>0?Math.ceil(cd):'';b.classList.toggle('cd',cd>0);});return r;};}
document.addEventListener('keydown',e=>{if((e.code!=='Digit0'&&e.code!=='Numpad0')||e.repeat||e.ctrlKey||e.altKey||!B||B.watch||B.phase!=='fight'||B.duel||B.spec.duelMode||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName||''))return;
  const o=riceFocus();if(o)riceEat(o);else addText(B.cam.x,B.cam.y,'주먹밥을 먹을 장수를 고르거나 조종하세요','#fff','#334',1);});
