/* ==========================================================================
   안채: 배우자와의 친밀 · 대화 · 선물 · 인재와의 혼인 · 아이 이름 짓기
   - 배우자·첩(남편·남첩)마다 따로 친밀도 w.aff(0~100)가 있다. 인재끼리의 친밀(G.bonds)과는 다르다
   - 사저에서 달마다 한 번씩 대화하고 선물할 수 있다 (행동력 없음)
   - 친밀할수록 아이가 잘 생긴다. 아이가 태어나면 이름을 짓는다
   - 친한 인재와도 혼인할 수 있다 (w.off = 인물 id, 그 인물의 spouse도 나를 가리킨다)
   - 시장의 「안채 선물」: 석 달마다 바뀌고, 산 물건은 me.wgift에 담긴다
   ========================================================================== */
const mateWord=o=>isF(o)?'남편':'본처',subWord=o=>isF(o)?'남첩':'첩';
const matesOf=o=>[...(o&&o.spouse?[o.spouse]:[]),...(o&&o.consorts||[])];
const mateRole=(w,o)=>w===o.spouse?mateWord(o):subWord(o);
/* ---------- 여자 인물이 주인공일 때의 말 ---------- */
function famWords(s){const m=typeof G!=='undefined'&&G&&meOf();if(!m||!isF(m)||typeof s!=='string'||!/본처|첩|처가|왕비|왕실의 딸/.test(s))return s;
  return s.replace(/본처를/g,'남편을').replace(/본처가/g,'남편이').replace(/본처는/g,'남편은').replace(/본처와/g,'남편과').replace(/본처로/g,'남편으로').replace(/본처/g,'남편').replace(/왕비/g,'부군').replace(/왕실의 딸/g,'왕실의 아들').replace(/처가/g,'시가').replace(/(^|[^남])첩(?!보|자|경)/g,'$1남첩');}
{const _lg=logMsg;logMsg=function(m,...a){return _lg.call(this,famWords(m),...a);};}
{const _ts=toast;toast=function(m,...a){return _ts.call(this,famWords(m),...a);};}
{const _md=modal;modal=function(html,on){return _md.call(this,/가문·혼인|들이기|맞기|혼담이 들어|💍 혼인<|혼담 제의/.test(html.slice(0,400))?famWords(html):html,on);};}
{const _rp=_renderPlace;_renderPlace=function(){const r=_rp.apply(this,arguments);const m=meOf();if(m&&isF(m)&&(UI.place==='inn'||UI.place==='home'))document.querySelectorAll('.cmd').forEach(c=>{const w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=famWords(n.nodeValue);if(t!==n.nodeValue)n.nodeValue=t;}});return r;};}
/* ---------- 친밀도 ---------- */
const AFF0={noble:32,match:50,royal:28,local:38,general:34,common:45,gentry:32,gov:32,wed:35,demoted:20};
function affOf(w,o){if(!w)return 0;if(w.aff==null){wifePersona(w,o);const x=mateOff(w);w.aff=clampN(Math.max((AFF0[w.kind]||35)+compat(o,w)*8+nameHash(w.name+'|'+o.id)%9-4,x?bondOf(o,x):0),5,80);}return w.aff;}
function addAff(w,o,v){affOf(w,o);if(v>0){const g=compat(o,w);v*=g>0?1.25:g<0?.8:1;if((w.jeal||0)>=30)v*=.7;}const b=w.aff;w.aff=clampN(w.aff+v,0,100);const x=mateOff(w);if(x)addBond(o,x,v*.3);return Math.round(w.aff)-Math.round(b);}
const affWord=v=>v>=80?'금실이 아주 좋음':v>=60?'다정함':v>=40?'무난함':v>=20?'서먹함':'냉랭함';
const affBar=(w,o)=>{const v=Math.round(affOf(w,o));return `<span class="aff"><i style="width:${v}%;background:${v>=60?'#ff8fb0':v>=40?'#e8b86a':'#8d96a0'}"></i></span><b>${v}</b> <small class="muted">${affWord(v)}</small>`;};
/* ---------- 대화 ---------- */
const MTALKS={home:['🏠','집안과 아이 이야기'],state:['🏛','나랏일과 앞날'],song:['🎶','시와 노래'],hunt:['🏹','사냥과 무예']};
const MTALK_LIKE={loyal:['home','state'],ambit:['state','hunt'],warm:['home','song'],just:['state','song'],bold:['hunt','song'],cool:['song','state'],care:['home','state'],sly:['song','hunt']};
const MTALK_BAD={loyal:'hunt',ambit:'home',warm:'state',just:'hunt',bold:'state',cool:'hunt',care:'hunt',sly:'home'};
const mateAt=()=>{const m=meOf();return m&&m.location&&!m.travel&&!m.marching&&m.status==='active'?m:null;};
async function mateTalk(i){const me=mateAt(),w=me&&matesOf(me)[i];if(!w)return toast('지금은 만날 수 없습니다');if(w.talkT===G.turn)return toast('이달에는 이미 이야기를 나누었습니다');wifePersona(w,me);const know=w.know||{};
  const mark=k=>know[k]==null?'':know[k]>=6?' ♥':know[k]<0?' ✕':'';
  const v=await ask(`🗣 ${esc(w.name)}${cJo(w.name,'과','와').slice(w.name.length)} 이야기 나누기`,`<div class="mate-talk">${wifeTag(w,me)} <small class="muted">${PERSONA[w.persona].d}</small><p>${affBar(w,me)}</p><p class="small muted">성격에 맞는 이야기를 좋아합니다. ♥ 좋아함 · ✕ 싫어함</p></div>`,[{label:'그만두기',value:0},...Object.entries(MTALKS).map(([k,[ic,n]])=>({label:`${ic} ${n}${mark(k)}`,value:k}))]);if(!v)return;
  if(w.talkT===G.turn)return;const lk=MTALK_LIKE[w.persona],g=lk[0]===v?7:lk[1]===v?6:MTALK_BAD[w.persona]===v?-2:3;w.know={...know,[v]:g};w.talkT=G.turn;const d=addAff(w,me,g);
  const msg=`🗣 ${cJo(w.name,'과','와')} ${MTALKS[v][1]}를 나누었다. ${g>=6?'눈을 빛내며 즐거워했다':g<0?'지루해하며 말을 돌렸다':'담담히 이야기를 들어 주었다'} (친밀 ${d>=0?'+':'−'}${Math.abs(d)}).`;toast(msg,3500);logMsg(msg);refreshAll();if(UI.place==='home')renderPlace();}
/* ---------- 선물 ---------- */
// s: 'f' 여자에게 · 'm' 남자에게 · 'b' 누구에게나
const WGIFTS={honey:{n:'꿀과자',i:'🍯',p:50,s:'b',like:['warm','bold','care'],d:'꿀을 발라 튀긴 과자'},scent:{n:'향주머니',i:'🌸',p:110,s:'b',like:['warm','cool','sly'],d:'향초를 넣은 비단 주머니'},poem:{n:'시집',i:'📜',p:130,s:'b',like:['cool','just'],d:'옛 시를 베껴 엮은 책'},tea:{n:'귀한 차',i:'🍵',p:100,s:'b',like:['care','loyal'],d:'바다 건너온 찻잎'},zither:{n:'거문고',i:'🎶',p:300,s:'b',like:['cool','just','warm'],d:'오동나무로 짠 현악기'},
  comb:{n:'얼레빗',i:'🪮',p:60,s:'f',like:['care','warm','loyal'],d:'대추나무를 깎은 빗'},rouge:{n:'연지와 분',i:'💄',p:90,s:'f',like:['sly','bold'],d:'홍화로 만든 연지'},cloth:{n:'비단 옷감',i:'🧵',p:150,s:'f',like:['ambit','sly','loyal'],d:'무늬를 넣어 짠 비단'},hairpin:{n:'옥비녀',i:'💚',p:180,s:'f',like:['just','cool','loyal'],d:'푸른 옥을 깎은 비녀'},beads:{n:'구슬 목걸이',i:'📿',p:240,s:'f',like:['ambit','bold','sly'],d:'마노와 유리구슬을 꿴 목걸이'},
  wine:{n:'묵은 술',i:'🍶',p:90,s:'m',like:['bold','warm','sly'],d:'여러 해 묵힌 맑은 술'},brush:{n:'붓과 벼루',i:'🖌',p:140,s:'m',like:['just','cool','care'],d:'글 쓰는 이의 벗'},quiver:{n:'활집',i:'🏹',p:160,s:'m',like:['bold','loyal','ambit'],d:'가죽에 옻칠한 활집'},buckle:{n:'옥 띠고리',i:'🎗',p:190,s:'m',like:['ambit','sly','loyal'],d:'허리띠에 다는 옥 장식'},saddle:{n:'말안장 장식',i:'🐎',p:250,s:'m',like:['bold','ambit','care'],d:'금동을 뚫어 새긴 장식'}};
const MATE_TREASURE=['earring','pearl','mirror','glasscup','jadeflute','belt','crown','incense','falcon'];
const wgiftOf=o=>o.wgift||(o.wgift={});
const giftSexOK=(k,o)=>WGIFTS[k].s==='b'||WGIFTS[k].s===(isF(o)?'m':'f');// o = 나 (짝은 반대 성별)
function wgiftShop(r){if(!r.wshop||(G.turn||0)-(r.wshopT||0)>=3){const pool=Object.keys(WGIFTS),n=(r.comm||0)>=60?6:5,a=[];while(a.length<n){const k=pick(pool);if(!a.includes(k))a.push(k);}r.wshop=a;r.wshopT=G.turn||0;}
  const me=meOf();let l=r.wshop.filter(k=>giftSexOK(k,me));if(l.length<3)for(const k of ['honey','scent','tea','poem'])if(l.length<3&&!l.includes(k))l.push(k);return l;}
const wgiftPrice=(r,k)=>Math.round(WGIFTS[k].p*((r.comm||0)>=70?.95:1)/5)*5;
function wgiftBuy(rid,k){const r=R(rid),me=meOf(),N=G.nations[G.player],p=wgiftPrice(r,k);if(!me||!wgiftShop(r).includes(k))return;const e=at(r.id,()=>{if(N.gold+pkOf()<p)return lackMsg('gold');N.gold-=pkTake(p);return '';});if(e)return toast(e);buyTax(r,p);const b=wgiftOf(me);b[k]=(b[k]||0)+1;
  const m=`${r.displayName} 시장에서 ${cJo(WGIFTS[k].n,'을','를')} 샀다 (금전 ${p}).`;toast(m+' 사저에서 선물할 수 있습니다.',3000);logMsg(m);if(typeof resSfx==='function')resSfx({ok:true},'gift');refreshAll();renderPlace();}
const likeWho=(k,me)=>matesOf(me).filter(w=>(wifePersona(w,me),WGIFTS[k].like.includes(w.persona)));
function wgiftShopHTML(r){const me=meOf();if(!me)return '';const l=wgiftShop(r),N=G.nations[G.player],own=wgiftOf(me),has=matesOf(me).length;
  return `<p class="small muted">${has?'사저에서 '+(isF(me)?'남편':'아내')+'에게 줍니다':'짝이 생기면 줄 수 있습니다'} · 지닌 선물 ${Object.values(own).reduce((a,b)=>a+b,0)}개</p><div class="wg-grid">${l.map(k=>{const g=WGIFTS[k],p=wgiftPrice(r,k),w=likeWho(k,me);return `<div class="wg"><span class="wg-i">${g.i}</span><span class="wg-t"><b>${g.n}</b>${own[k]?` <small class="muted">가진 것 ${own[k]}</small>`:''}<br><small class="muted">${w.length?`<span style="color:#ff9ab8">♥ ${w.map(x=>esc(x.name)).join('·')}</span>`:g.d}</small></span><button class="small primary" onclick="wgiftBuy(${r.id},'${k}')" ${N.gold+pkOf()<p?'disabled':''}>${p} 금전</button></div>`;}).join('')}</div>`;}
// 선물할 때 오르는 친밀 (좋아하는 것 1.5배, 지난번과 같은 것이면 6할)
function giftGain(w,o,k,tr){wifePersona(w,o);let g=tr?Math.min(24,7+ITEMS[k].price/70):4+WGIFTS[k].p/38;if(!tr&&WGIFTS[k].like.includes(w.persona))g*=1.5;if(w.lastGift===k)g*=.6;return g;}
function mateGift(i){const me=mateAt(),w=me&&matesOf(me)[i];if(!w)return toast('지금은 만날 수 없습니다');if(w.giftT===G.turn)return toast('이달에는 이미 선물했습니다');wifePersona(w,me);const own=wgiftOf(me),ks=Object.keys(own).filter(k=>own[k]>0&&WGIFTS[k]&&giftSexOK(k,me)),tr=[...new Set(itemsOf(me).filter(k=>MATE_TREASURE.includes(k)))];
  const card=(k,t)=>{const g=t?ITEMS[k]:WGIFTS[k],lk=!t&&g.like.includes(w.persona),v=Math.round(giftGain(w,me,k,t)*(compat(me,w)>0?1.25:compat(me,w)<0?.8:1)*((w.jeal||0)>=30?.7:1));return `<button class="wg" data-wg="${t?'t':'g'}:${k}"><span class="wg-i">${t?g.icon:g.i}</span><span class="wg-t"><b>${t?g.name:g.n}</b>${t?' <span class="tag">내 보물</span>':own[k]>1?` <small class="muted">×${own[k]}</small>`:''}<br><small class="muted">${t?'능력치를 주는 보물 — 주면 돌려받지 못합니다':g.d}${w.lastGift===k?' · 지난번과 같음':''}</small></span><b style="color:#ff9ab8">${lk?'♥ ':''}+${v}</b></button>`;};
  modal(`<div class="modal-head"><h2>🎁 ${esc(w.name)}에게 선물</h2><button onclick="closeModal()">닫기</button></div><p>${wifeTag(w,me)} ${affBar(w,me)}</p>${ks.length||tr.length?`<div class="wg-grid">${ks.map(k=>card(k)).join('')}${tr.map(k=>card(k,1)).join('')}</div>`:'<p class="muted">지닌 선물이 없습니다. 시장의 「안채 선물」에서 살 수 있습니다.</p>'}`,box=>box.querySelectorAll('[data-wg]').forEach(b=>b.onclick=()=>{const [t,k]=b.dataset.wg.split(':');
    if(w.giftT===G.turn)return;const T=t==='t',lk=!T&&WGIFTS[k].like.includes(w.persona),g=giftGain(w,me,k,T);if(T){const x=itemsOf(me).indexOf(k);if(x<0)return;itemsOf(me).splice(x,1);}else{own[k]--;if(own[k]<=0)delete own[k];}
    w.giftT=G.turn;w.lastGift=k;w.jeal=Math.max(0,(w.jeal||0)-6);const d=addAff(w,me,g);let ex='';if(w!==me.spouse&&me.spouse&&me.spouse.giftT!==G.turn){me.spouse.jeal=Math.min(60,(me.spouse.jeal||0)+2);ex=` ${mateWord(me)} ${cJo(me.spouse.name,'이','가')} 조금 샘을 냈다.`;}
    const msg=`🎁 ${esc(w.name)}에게 ${cJo(T?ITEMS[k].name:WGIFTS[k].n,'을','를')} 선물했다. ${lk?'무척 마음에 들어 했다':'기뻐했다'} (친밀 +${d}).${ex}`;closeModal();toast(msg,3500);logMsg(msg);refreshAll();if(UI.place==='home')renderPlace();}));}
/* ---------- 아이 ---------- */
// 건강: 둘 다 튼튼할수록 잘 생기고, 다치거나 병들면 어렵다. 끝내 아이가 드문 부부도 있다
const fitOf=x=>x?clampN(.35+(x.health==null?80:x.health)/125,.35,1.15)*(x.injured>0||x.sick>0?.3:1):1;
const rareCouple=(w,o)=>nameHash(w.name+'~'+o.id)%100<14;
function birthOdds(w,o){const v=affOf(w,o),n=(o.children||[]).length,wa=isF(o)?o.age:(mateOff(w)?mateOff(w).age:mateAge(w,o)),ma=isF(o)?mateAge(w,o):o.age;if(o.age<17||wa<17||wa>46||ma>66)return 0;
  let p=(.006+.06*Math.pow(v/100,1.4))/(1+n*.25)*(wa<=34?1:wa<=40?.5:.18)*fitOf(o)*fitOf(mateOff(w))*(rareCouple(w,o)?.08:1);if(o.marching||o.travel||(mateOff(w)&&mateOff(w).location!==o.location))p*=.3;return p;}
function birthMonthly(){const me=meOf();if(!me||me.status!=='active')return;for(const w of matesOf(me)){const mum=isF(me)?me:w;/* 아이를 낳은 어머니는 열 달 동안 다시 낳지 않는다 */if((mum.bornT==null?-99:mum.bornT)+10>(G.turn||0)||Math.random()>=birthOdds(w,me))continue;mum.bornT=G.turn||0;const c=addChild(me,G.year);if(w===me.spouse)delete c.mother;else c.mother=w.name;{const nn=()=>kidSur(me,c)+nameSep(me.nation)+(c.fem?femGiven(me.nation):maleGiven(me.nation));for(let i=0;i<20&&(i===0||me.children.some(x=>x!==c&&x.name===c.name));i++)c.name=nn();}c.persona=null;kidGene(me,c);c.fresh=G.turn;addAff(w,me,4);
    logMsg(`👶 ${cJo(me.name,'과','와')} ${w.name} 사이에 ${c.fem?'딸':'아들'}이 태어났다.`,'big');G.pending=G.pending||[];G.pending.push({kind:'match',birth:{p:me.id,name:c.name,born:c.born}});}}
function mateMonthly(){const me=meOf();if(!me)return;for(const w of matesOf(me).slice()){affOf(w,me);if(w.talkT!==G.turn-1&&w.giftT!==G.turn-1&&w.talkT!==G.turn&&w.giftT!==G.turn&&w.aff>25)w.aff-=.5;
    // 인재였던 짝이 세상을 떠남
    const x=w.off&&OFF(w.off);if(x&&x.status==='dead'){if(w===me.spouse)me.spouse=null;else me.consorts=me.consorts.filter(q=>q!==w);logMsg(`🕯 ${mateRole(w,me)} ${cJo(w.name,'을','를')} 떠나보냈다.`,'war');}}}
// 아이의 성: 어머니가 여럿을 거느리면 그 아이 아버지의 성
function kidSur(p,c){if(isF(p)&&c.mother&&!(p.king&&ROYAL_SUR[p.nation]))return surOf(c.mother,p.nation);return childSur(p);}
/* ---------- 자란 아이: 성격·재능에 맞는 길 (장수·책사·문관), 관직에 내보낼지 고르기 ---------- */
const KID_PATH={장수:{i:'⚔',d:'군대를 이끌고 싸웁니다',s:['lead','war']},책사:{i:'📜',d:'계책과 학문으로 돕습니다',s:['int']},문관:{i:'🏛',d:'고을 살림과 백성을 돌봅니다',s:['pol','cha']}};
function kidScores(p,c){kidGene(p,c);const b=kidBonus(p,c),st=p.stats||{},h=nameHash(c.born+'|'+p.id+'|'+c.persona),v=k=>b[k]*1.5+((st[k]||55)-55)*.08,S={장수:(v('lead')+v('war'))/2,책사:v('int'),문관:(v('pol')+v('cha'))/2};
  S['책사']-=1.5;S['문관']+=1;S['장수']+=h%3;S['책사']+=(h>>>4)%3;S['문관']+=(h>>>8)%3;for(const [q,n] of Object.entries(b))if(n>=3)S[q==='int'?'책사':q==='lead'||q==='war'?'장수':'문관']+=4+n*.5;/* 눈에 띄는 재능이 길을 정한다 */if(c.trait){const t=SKILLS[c.trait];S[t&&t.kind==='civil'?'문관':(STAT_SKILL.int||[]).includes(c.trait)?'책사':'장수']+=3;}return S;}
function kidPath(p,c){if(c.path)return c.path;const S=kidScores(p,c);return Object.keys(S).sort((a,b)=>S[b]-S[a])[0];}
const kidByRef=q=>{const p=OFF(q.p);return p&&(p.children||[]).find(x=>x.name===q.name&&x.born===q.born);};
function adultMonthly(){const me=meOf();if(!me||me.status!=='active')return;for(const c of me.children||[]){if(c.joined||c.id||c.wed||c.asked||G.year-c.born<16)continue;c.asked=true;logMsg(`🎓 ${c.fem?'딸':'아들'} ${cJo(c.name,'이','가')} 장성했다.`,'big');(G.pending=G.pending||[]).push({kind:'match',adult:{p:me.id,name:c.name,born:c.born}});}}
function adultDialog(ev,next){const p=OFF(ev.adult.p),c=kidByRef(ev.adult);if(!c||c.joined||c.id||p.id!==G.me)return next&&next();const best=kidPath(p,c),t=kidTalent(p,c),m=momOf(p,c),fin=()=>{closeModal();refreshAll();if(UI.place==='home'&&UI.screen==='region')renderPlace();next&&next();};
  modal(`<h2>🎓 ${esc(c.name)}의 앞날</h2><div class="birth"><div class="birth-ic">${uic(c.fem?'kidGirl':'kidSon')}</div><div><b style="font-size:18px">${esc(c.name)}</b> <small class="muted">${c.fem?'딸':'아들'} · ${G.year-c.born}세${m?' · '+esc(m.name)+'의 아이':''}</small><br>${personaTag(c)} ${t.length?`<small>${t.join('·')}에 재능</small>`:''}${c.trait?` <small>「${SKILLS[c.trait].name}」 재질</small>`:''}</div></div>
    <p>장성한 ${c.fem?'딸':'아들'}을 관직에 내보내시겠습니까?</p><div class="mt-list">${Object.entries(KID_PATH).map(([k,x])=>`<div class="cmd"><div><h4>${x.i} ${k}${k===best?' <span class="tag gold">재능에 맞음</span>':''}</h4><small class="muted">${x.d}</small></div><button class="${k===best?'primary':''}" data-ad="${k}">${wRo(k)} 내보내기</button></div>`).join('')}</div>
    <p class="small muted">재능에 맞는 길이면 능력치가 더 좋습니다. 집에 두면 사저에서 언제든 다시 정할 수 있습니다.</p><div class="modal-btns"><button data-ad="home">집에 둔다</button></div>`,box=>box.querySelectorAll('[data-ad]').forEach(b=>b.onclick=()=>{const k=b.dataset.ad;
      if(k!=='home'){c.path=k;joinChild(p,c);const o=c.id&&OFF(c.id);if(o){const s=KID_PATH[k].s;if(k===best)for(const q of s)o.stats[q]=Math.min(98,o.stats[q]+4);addBond(p,o,45);toast(`🎓 ${cJo(o.name,'이','가')} ${wRo(k)} 관직에 나섰다 (통${o.stats.lead} 무${o.stats.war} 지${o.stats.int} 정${o.stats.pol} 매${o.stats.cha})`,4500);}}else{c.home=true;toast(`${cJo(c.name,'을','를')} 집에 두기로 했다.`,2500);}fin();}));}
const grownHome=()=>{const me=meOf();return me?(me.children||[]).filter(c=>!c.joined&&!c.id&&!c.wed&&G.year-c.born>=16):[];};
function birthDialog(ev,next){const p=OFF(ev.birth.p),c=p&&(p.children||[]).find(x=>x.name===ev.birth.name&&x.born===ev.birth.born);if(!c||p.id!==G.me)return next&&next();const sur=kidSur(p,c),sep=nameSep(p.nation),given=c.name.slice(sur.length+sep.length),m=momOf(p,c),mk=()=>c.fem?femGiven(p.nation):maleGiven(p.nation);
  const sug=[given];for(let i=0;i<30&&sug.length<5;i++){const g=mk();if(!sug.includes(g))sug.push(g);}
  modal(`<h2>👶 아이가 태어났습니다</h2><div class="birth"><div class="birth-ic">👶</div><div><b style="font-size:18px">${c.fem?'딸':'아들'}</b><br><small class="muted">${esc(p.name)} · ${m?esc(m.name):''}의 ${p.children.indexOf(c)+1}번째 아이</small></div></div>
    <p>이름을 지어 주세요.</p><div class="birth-nm"><b>${esc(sur)}</b><input id="bn" maxlength="4" value="${esc(given)}"><button id="bn-r" title="다른 이름">🎲 다른 이름</button></div><div class="line" id="bn-s" style="gap:6px;flex-wrap:wrap">${sug.map(g=>`<button class="small" data-g="${esc(g)}">${esc(sur+sep+g)}</button>`).join('')}</div>
    <div class="modal-btns"><button class="primary" id="bn-ok">이 이름으로</button></div>`,box=>{const inp=box.querySelector('#bn');box.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{inp.value=b.dataset.g;});box.querySelector('#bn-r').onclick=()=>{inp.value=mk();};
    box.querySelector('#bn-ok').onclick=()=>{const g=inp.value.replace(/[^\p{L}]/gu,'').slice(0,4)||given,nm=sur+sep+g;if((p.children||[]).some(x=>x!==c&&x.name===nm))return toast('같은 이름의 아이가 있습니다');c.name=nm;const msg=`👶 ${c.fem?'딸':'아들'}의 이름을 「${nm}」${cJo(nm,'이라','라').slice(nm.length)} 지었다.`;logMsg(msg,'big');toast(msg,3000);closeModal();refreshAll();next&&next();};});}
{const _md6=matchDialog;matchDialog=function(ev,next){if(ev&&ev.birth)return birthDialog(ev,next);if(ev&&ev.adult)return adultDialog(ev,next);return _md6.apply(this,arguments);};}
{const _et6=endTurn;endTurn=async function(){const res=await _et6.apply(this,arguments);for(const f of [birthMonthly,mateMonthly,adultMonthly])try{sstep(f);}catch(e){console.error(e);}return res;};}
/* ---------- 인재와의 혼인 ---------- */
const PROP_NEED=()=>meOf().spouse?55:40;// 본처(남편)는 친밀 40, 첩(남첩)은 55부터
function propCands(){const me=meOf();if(!me)return [];return G.officers.filter(o=>o.nation===me.nation&&o.status==='active'&&o.id!==me.id&&!o.king&&!o.spouse&&!o.wedM&&isF(o)!==isF(me)&&o.age>=16&&!kinOf(me).includes(o)&&!isSworn(me,o)).sort((a,b)=>bondOf(me,b)-bondOf(me,a));}
function propOdds(o){const me=meOf(),b=bondOf(me,o);if(b<PROP_NEED())return 0;return clampN(.35+(b-40)/75+compat(me,o)*.1+(ST(me,'cha')-60)/220+(me.king?.08:0)-feudOf(me,o)/60-(me.spouse?.2:0)-Math.max(0,Math.abs(me.age-o.age)-12)*.015,.05,.95);}
const propErr=o=>{const me=meOf();return bondOf(me,o)<PROP_NEED()?`친밀 ${PROP_NEED()} 필요`:o.location!==me.location||o.travel||o.marching||me.travel||me.marching?'같은 고을에 있어야 함':(o.propT||0)>G.turn?`${o.propT-G.turn}달 뒤 다시`:'';};
function propHTML(){const me=meOf(),L=propCands();return `<h4>${uic('logMate')} 인재에게 청혼 <small class="muted">친밀 ${PROP_NEED()}부터 · 행동력 ${apOf('seekMate')} · 예물 금전 200</small></h4><div class="wd-list prop-list">${L.slice(0,12).map(o=>{const e=propErr(o);return `<div class="wd-m"><div class="line" style="gap:8px;align-items:center">${portraitHTML(o,34)}<span><b>${esc(o.name)}</b> ${personaTag(o)} ${compatTag(me,o)}<br><small class="muted">${o.age}세 · ${o.role} · 친밀 <b style="color:#ffe9a8">${bondOf(me,o)}</b> · ${esc(R(o.location)?R(o.location).displayName:'—')}</small></span></div>${e?`<small class="muted">${e}</small>`:`<button class="small primary" data-prop="${o.id}">💍 청혼 ${Math.round(propOdds(o)*100)}%</button>`}</div>`;}).join('')||`<p class="small muted">짝이 없는 ${isF(me)?'남자':'여자'} 인재가 없습니다.</p>`}</div>`;}
function propose2(id){const me=meOf(),o=OFF(id),N=G.nations[G.player];if(!me||!o||!propCands().includes(o))return {ok:false,msg:'혼인할 수 없는 사람입니다'};const e0=propErr(o);if(e0)return {ok:false,msg:e0};if(usesAP(G.player)&&N.ap<apOf('seekMate'))return {ok:false,msg:'행동력이 부족합니다'};
  const p=propOdds(o),loc=R(me.location).owner===G.player?me.location:(capOf(G.player)||{}).id;const e=loc?at(loc,()=>{if(N.gold<200)return lackMsg('gold');N.gold-=200;return '';}):'창고가 없습니다';if(e)return {ok:false,msg:e};if(usesAP(G.player))N.ap-=apOf('seekMate');
  if(Math.random()>=p){o.propT=G.turn+4;addBond(me,o,-6);const msg=`💔 ${cJo(o.name,'이','가')} 청혼을 정중히 물리쳤다 (친밀 −6).`;logMsg(msg,'event');return {ok:false,msg};}
  const first=!me.spouse,w={name:o.name,kind:'match',from:o.id,gid:o.id,off:o.id,born:G.year-o.age,turn:G.turn,persona:personaOf(o)};w.aff=clampN(bondOf(me,o)+8,45,90);linkKin(me,o);
  if(first)me.spouse=w;else{me.consorts=(me.consorts||[]).concat([{...w,rid:null}]);me.spouse.jeal=(me.spouse.jeal||0)+15;const s=me.spouse,sf=famOff(s);if(sf&&sf!==o&&sf.status==='active'){sf.loyalty=Math.max(0,sf.loyalty-6);addBond(me,sf,-8);addFeud(sf,o,20);}}
  o.spouse={name:me.name,kind:'match',from:me.id};o.loyalty=Math.min(100,o.loyalty+15);addBond(me,o,10);const msg=`💍 ${cJo(me.name,'이','가')} ${cJo(o.name,'과','와')} 혼인했다. ${cJo(o.name,'은','는')} ${first?mateWord(me):subWord(me)}이자 신하로 곁에 머문다 (충성 +15).`.replace('본처이자','아내이자');logMsg(msg,'big');return {ok:true,msg};}
/* ---------- 사저 화면과 가문 창 ---------- */
const grownHTML=()=>grownHome().map(c=>`<div class="wd-m"><div><b>${esc(c.name)}</b> <small class="muted">${c.fem?'딸':'아들'} · ${G.year-c.born}세</small></div><button class="small" onclick="adultDialog({adult:{p:${G.me},name:'${esc(c.name)}',born:${c.born}}})">🎓 앞날 정하기</button></div>`).join('');
function mateCardHTML(){const h=mateCard0(),g=grownHTML();return g?h.replace(/<\/div>$/,`<div class="wd-list">${g}</div></div>`):h;}
function mateCard0(){const me=meOf(),L=matesOf(me);if(!L.length)return `<div class="cmd"><h4>💞 안채<span class="small">짝이 없습니다</span></h4><p class="small muted">「가문·혼인」에서 혼처를 찾거나, 친한 인재에게 청혼할 수 있습니다.</p></div>`;
  return `<div class="cmd mates"><h4>💞 안채<span class="small">대화·선물은 달마다 한 번씩</span></h4>${L.map((w,i)=>{const x=mateOff(w),p=birthOdds(w,me);wifePersona(w,me);return `<div class="mate"><div class="mate-h">${mateFace(w,me,46)}<div><b>${esc(w.name)}</b> <span class="tag${w===me.spouse?' gold':''}">${mateRole(w,me)}</span> ${wifeTag(w,me)} <small class="muted">${x?x.age:mateAge(w,me)}세</small><br>${affBar(w,me)}</div></div>
    <div class="line"><button class="small" onclick="mateTalk(${i})" ${w.talkT===G.turn?'disabled':''}>🗣 대화하기</button><button class="small" onclick="mateGift(${i})" ${w.giftT===G.turn?'disabled':''}>🎁 선물</button>${debutBtn(me,ftWives(me).indexOf(w),'small')}<small class="muted" title="부부의 나이·건강·친밀도에 따라 달라집니다">👶 아이 소식 <b>${p<=0?'어려움':p<.008?'드묾':p<.022?'낮음':p<.042?'보통':'높음'}</b></small></div></div>`;}).join('')}</div>`;}
{const _fd=familyDialog;familyDialog=function(){_fd.apply(this,arguments);const box=$('modal-box'),me=meOf();if(!box||!me)return;const rows=box.querySelectorAll('.wd-list')[0];if(rows)rows.querySelectorAll('.wd-m').forEach((d,i)=>{const w=matesOf(me)[me.spouse?i:i-1];if(w&&d.firstElementChild)d.firstElementChild.insertAdjacentHTML('beforeend',`<div class="small">친밀 ${affBar(w,me)}</div>`);});
  const hs=[...box.querySelectorAll('h4')].find(h=>/혼인 주선/.test(h.textContent));if(hs){hs.insertAdjacentHTML('beforebegin',propHTML());box.querySelectorAll('[data-prop]').forEach(b=>b.onclick=()=>{const res=propose2(+b.dataset.prop);toast(res.msg,4500);refreshAll();if(UI.place==='home')renderPlace();familyDialog();});}
  const kids=(me.children||[]);if(kids.length&&hs)hs.insertAdjacentHTML('beforebegin',`<h4>👶 자식 ${kids.length}명</h4><p class="small">${kids.map(c=>`${c.fem?'딸':'아들'} <b>${esc(c.name)}</b> ${G.year-c.born}세 ${kidLine(me,c)}`).join('<br>')}</p>`);};}
/* ---------- 옛 저장: 성별을 한 번 정해 둔다 ---------- */
function sexSweep(){if(!G||G.sexV)return;G.sexV=1;for(const o of G.officers){if(o.fem!=null)continue;let f=isF(o);if(f&&o.id===G.me&&(o.spouse||(o.consorts||[]).length))f=false;const s=o.spouse,x=s&&typeof s.from==='number'?OFF(s.from):null;if(f&&x&&x.name===s.name&&isF(x)&&x.fem!=null)f=false;o.fem=f;
    if(!f&&isFemSpr(o.sprite)&&o.id!==G.me)o.sprite=spriteFor(homeKin(o.nation,'백제'),o.role==='책사'?'책사':'장군',false);if(f&&s&&/씨$/.test(s.name))s.name=mateName(o,s.name.slice(0,-1));}}
{const _lo=loadGame;loadGame=function(){const r=_lo.apply(this,arguments);if(r)try{sexSweep();}catch(e){console.error(e);}return r;};}
{const _ng=newGame;newGame=function(){const r=_ng.apply(this,arguments);if(G)G.sexV=1;return r;};}
/* ---------- 새 게임 화면: 새 인물의 성별 ---------- */
{const s=$('my-sex'),w=$('sex-wrap');if(s){s.onchange=()=>{UI.opt.sex=s.value;titleRefresh();};const _tr=titleRefresh;titleRefresh=function(){const r=_tr.apply(this,arguments);w.hidden=!!UI.opt.playAs||custFor(null)||(!UI.opt.wander&&$('role').value==='king');return r;};}}
