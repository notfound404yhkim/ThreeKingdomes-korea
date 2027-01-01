'use strict';
// ============================================================
//  화면과 조작: 타이틀, 전략 지도, 내정, 대화상자, 전투 HUD, 주 루프
// ============================================================
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const UI={screen:'title',sound:true,dirtyLog:true,dirtySide:true,opt:{scenario:'s550',nation:'신라',difficulty:'normal'},region:null,place:null,toastT:null};

// ---------- 조사 고치기 ----------
// "이사부이(가)", "금귀걸이을(를)"처럼 이름 뒤에 붙인 겹조사를 앞 글자 받침에 맞춰 하나로 고른다.
// 화면에 글자가 들어갈 때마다(대화상자·기록·알림·옆 패널 …) 자동으로 고친다.
const JOSA=[['이(가)','이','가'],['가(이)','이','가'],['을(를)','을','를'],['를(을)','을','를'],['은(는)','은','는'],['는(은)','은','는'],['과(와)','과','와'],['와(과)','과','와'],['이나(나)','이나','나'],['아(야)','아','야'],['이라는(라는)','이라는','라는'],['(이)라는','이라는','라는'],['(이)라고','이라고','라고'],['(이)다','이다','다'],['(으)로','으로','로'],['으로(로)','으로','로']];
const DIGIT_FINAL={0:1,1:8,2:0,3:16,4:0,5:0,6:1,7:8,8:8,9:0};// 영·일·이·삼·사·오·육·칠·팔·구의 받침 (8=ㄹ)
function finalOf(ch){const c=ch.charCodeAt(0);if(c>=0xAC00&&c<=0xD7A3)return (c-0xAC00)%28;if(/[0-9]/.test(ch[0]))return DIGIT_FINAL[ch[0]];return -1;}
const JOSA_RE=new RegExp('([가-힣0-9][)」』”]?)('+JOSA.map(j=>j[0].replace(/[()]/g,'\\$&')).join('|')+')','g');
function fixJosa(s){if(!s||s.indexOf('(')<0)return s;return s.replace(JOSA_RE,(m,ch,jo)=>{const j=JOSA.find(x=>x[0]===jo);const f=finalOf(ch);if(f<0)return m;
  const has=j[1]==='으로'?f!==0&&f!==8:f!==0;return ch+(has?j[1]:j[2]);});}
// 이름이 고리(링크)로 감싸여 조사만 따로 떨어진 글: 바로 앞 형제의 마지막 글자를 본다
function fixLead(n,v){const p=n.previousSibling;if(!p||v.indexOf('(')<0||v.indexOf('(')>3)return fixJosa(v);const c=(p.textContent||'').slice(-2);return c?fixJosa(c+v).slice(c.length):fixJosa(v);}
function fixJosaIn(root){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){const v=n.nodeValue;if(v.indexOf('(')<0)continue;const f=fixLead(n,v);if(f!==v)n.nodeValue=f;}
  if(root.querySelectorAll){fixTitle(root);root.querySelectorAll('[title],[placeholder]').forEach(fixTitle);}}
function fixTitle(e){for(const a of ['title','placeholder']){const t=e.getAttribute&&e.getAttribute(a);if(t&&t.indexOf('(')>=0){const f=fixJosa(t);if(f!==t)e.setAttribute(a,f);}}}
new MutationObserver(ms=>{for(const m of ms){if(m.type==='attributes'){fixTitle(m.target);continue;}if(m.type==='characterData'){const v=m.target.nodeValue;if(v&&v.indexOf('(')>=0){const f=fixJosa(v);if(f!==v)m.target.nodeValue=f;}}
  else for(const n of m.addedNodes){if(n.nodeType===3){const v=n.nodeValue;if(v.indexOf('(')>=0){const f=fixLead(n,v);if(f!==v)n.nodeValue=f;}}else if(n.nodeType===1&&n.tagName!=='SCRIPT')fixJosaIn(n);}}})
  .observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['title','placeholder']});

// ---------- 공통 ----------
// 접기/펼치기: 상태를 기억해 다음에도 그대로
UI.folds=(()=>{try{return JSON.parse(localStorage.getItem('samguk-folds')||'{}');}catch(e){return {};}})();
const fold=(key,title,html,def=true)=>`<details class="fold" data-fold="${key}" ${(UI.folds[key]!=null?UI.folds[key]:def)?'open':''}><summary>${title}</summary><div class="fold-body">${html}</div></details>`;
document.addEventListener('toggle',e=>{const d=e.target;if(!d.dataset||!d.dataset.fold)return;UI.folds[d.dataset.fold]=d.open;try{localStorage.setItem('samguk-folds',JSON.stringify(UI.folds));}catch(_){}},true);
function show(id){if(id!=='region'){const cp=document.getElementById('cmd-pop');if(cp)cp.remove();UI.openCmd={};}if(id!=='strategy'&&UI.mapPick){const o=UI.mapPick;o.onCancel=null;UI.cancelPick&&UI.cancelPick();}for(const s of ['title','strategy','region','battle'])$(s).hidden=s!==id;UI.screen=id;closeQuick&&closeQuick();
  // 화면마다 배경음악: 타이틀 / 내 나라 가락 / 전투
  if(typeof musicPlay==='function')musicPlay(id==='title'?titleTrack():id==='battle'?'battle':G&&G.player||'title');
  if(typeof sndBattleMix==='function')sndBattleMix(id==='battle');}
function toast(s,ms=2200){const t=$('toast');t.textContent=s;t.hidden=false;clearTimeout(UI.toastT);UI.toastT=setTimeout(()=>t.hidden=true,ms);}
function modal(html,onBind){const m=$('modal');$('modal-box').innerHTML=html;m.hidden=false;if(onBind)onBind($('modal-box'));}
function closeModal(){$('modal').hidden=true;$('modal-box').innerHTML='';}
function ask(title,body,buttons){return new Promise(res=>{modal(`<h2>${title}</h2><div>${body}</div><div class="modal-btns">${buttons.map((b,i)=>`<button data-i="${i}" class="${b.cls||''}">${b.label}</button>`).join('')}</div>`,box=>{
  box.querySelectorAll('.modal-btns button').forEach(btn=>btn.onclick=()=>{closeModal();res(buttons[+btn.dataset.i].value);});});});}
const statBar=(k,v)=>`<div class="statrow"><span class="muted">${STAT_NAMES[k]}</span><div class="bar"><i style="width:${v}%"></i></div><b>${v}</b></div>`;
const meter=(label,v,max=100,col)=>`<div class="statrow"><span class="muted">${label}</span><div class="bar"><i style="width:${clampN(v/max*100,0,100)}%;${col?'background:'+col:''}"></i></div><b>${Math.round(v)}</b></div>`;
function troopsHTML(t,nation){const ks=Object.keys(t||{}).filter(k=>t[k]>0);if(!ks.length)return '<div class="muted small">병력 없음</div>';nation=nation||G.player;const us=unitsOf(nation)||{};const tot=troopsSum(t)||1;
  return `<div class="troops2">${ks.map(k=>{const sp=unitSprites(nation,k)[0];return `<div class="tr"><span class="tr-ico">${sp?portraitHTML({sprite:sp,nation},30):''}</span><span class="tr-name">${UT[k].name}<small>${({inf:'보병',spear:'창병',shield:'방패',archer:'궁병',cav:'기병',hacav:'궁기병',support:'보조'})[UT[k].cls]||''}</small></span><span class="tr-bar"><i style="width:${Math.round(t[k]/tot*100)}%"></i></span><b>${fmt(t[k])}</b></div>`;}).join('')}<div class="tr total"><span></span><span class="tr-name">합계</span><span></span><b>${fmt(troopsSum(t))}</b></div></div>`;}
const offName=o=>`${esc(o.name)}${o.king?'<span class="tag gold">왕</span>':G.nations[o.nation]&&G.nations[o.nation].heir&&typeof isHeirKey==='function'&&isHeirKey(ftOff(o.id))?'<span class="tag gold">태자</span>':o.famous?'<span class="tag">역사</span>':''}${typeof healthTag==='function'?healthTag(o):''}${o.busy?'<span class="tag blue">임무 중</span>':''}`;

// ---------- 타이틀 ----------
// 새 게임: 1단계 시나리오(세력도에서 나라도 고름) → 2단계 나라·역할·이름·난이도
const ROLES=[['king','👑','왕','국가를 통치하며 내정·외교·인사·군사를 총괄합니다.'],['general','⚔','장수','군대를 지휘하고 영지를 수호하며, 전공을 쌓아 관등을 높입니다.'],['strategist','📜','책사','계책과 내정으로 왕을 보좌하며, 첩보·회유·외교에 능합니다.']];
const scenYear=y=>(y<=0?yrBC(y):yrT(y))+'년';
function titleInit(){
  $('scenarios').innerHTML=SCENARIOS.filter(s=>s.id!=='custom').sort((a,b)=>a.year-b.year).map(s=>`<button class="scen${s.year<=0?' scen-bc':''}" data-id="${s.id}"><span class="yr">${scenYear(s.year)}</span><b>${scT(s.title)}</b></button>`).join('')+(SCENARIOS.some(s=>s.id==='custom')?'<button class="scen scen-custom" data-id="custom" title="동방군웅 — 나라·땅·인재를 직접 배치하는 가상 시나리오 (두 번 누르면 편집)"><span class="yr">✏ 가상</span><b>동방군웅</b></button>':'');
  $('scenarios').style.setProperty('--scen-n',Math.ceil($('scenarios').children.length/2));
  $('scenarios').querySelectorAll('.scen').forEach(b=>b.onclick=()=>{UI.opt.scenario=b.dataset.id;UI.opt.playAs=null;const ld=SCENARIOS.find(s=>s.id===b.dataset.id);if(ld&&ld.lead)UI.opt.nation=ld.focus;titleRefresh();});
  $('btn-start').onclick=()=>{const nm=$('king-name').value.trim();UI.opt.role=UI.opt.wander?'wander':$('role').value;if(UI.opt.wander){const sc=SCENARIOS.find(s=>s.id===UI.opt.scenario);const sr=UI.opt.startRegion||wanderDefaultStart(sc);UI.opt.startRegion=sr;const ow=sc.owners[sr]||MAP_DEF.regions[sr-1].owner;UI.opt.nation=ow!=='중립'&&scenNations(sc).includes(ow)?ow:(scenNations(sc).find(isMajor)||scenNations(sc)[0]);UI.opt.playAs=null;}if(UI.opt.role==='king'){UI.opt.kingName=nm;UI.opt.myName='';}else{UI.opt.kingName='';UI.opt.myName=nm;}UI.opt.difficulty=$('difficulty').value;startGame();};
  $('btn-next').onclick=()=>titleStep(2);$('btn-back').onclick=()=>titleStep(1);$('btn-next2').onclick=()=>titleStep(3);$('btn-wander1').onclick=()=>{UI.opt.wander=true;UI.opt.playAs=null;titleStep(3);};$('btn-back3').onclick=()=>titleStep(2);
  $('btn-load-title').onclick=()=>saveDialog(true);
  $('btn-sim').onclick=()=>simOpen();
  // 세력도에서 나라 누르기
  const cv=$('scen-map');
  const nationAt=e=>{const r=cv.getBoundingClientRect(),B0=UI._scenBox;if(!B0)return null;const mx=B0.sx+(e.clientX-r.left)/r.width*B0.sw,my=B0.sy+(e.clientY-r.top)/r.height*B0.sh;
    const id=regionAtMask(mx,my);if(!id)return null;const sc=SCENARIOS.find(s=>s.id===UI.opt.scenario);const o=sc.owners[id]||MAP_DEF.regions[id-1].owner;return scenNations(sc).includes(o)?o:null;};
  cv.onmousemove=e=>{const n=nationAt(e);cv.style.cursor=n?'pointer':'default';cv.title=n?`${n}(으)로 하기`:'나라 땅을 누르면 그 나라를 고릅니다';};
  cv.onclick=e=>{const n=nationAt(e);if(n){UI.opt.wb=null;UI.opt.nation=n;UI.opt.wander=false;$('king-name').value='';titleRefresh();sfx('click');}};
  // 나라를 두 번 누르면 바로 다음 단계(나라·역할 고르기)로
  cv.ondblclick=e=>{const n=nationAt(e);if(n){UI.opt.wb=null;UI.opt.nation=n;UI.opt.wander=false;UI.opt.playAs=null;titleStep(2);sfx('click');}};
  titleStep(1);
}
const regionAtMask=(mx,my)=>{const x=Math.floor(mx*MASK_W/MAP_W),y=Math.floor(my*MASK_H/MAP_H);if(x<0||y<0||x>=MASK_W||y>=MASK_H)return 0;return scenIds()[y*MASK_W+x];};
// 시작 화면의 ESC: 앞 단계로 (인물 → 나라 → 시나리오). 위에 뜬 창(함께 하기 방·편집·불러오기 등)이 있으면 그 창이 먼저다
function titleEsc(){if(UI._escUsed||[...document.querySelectorAll('.modal,#ce')].some(x=>!x.hidden&&x.getClientRects().length))return;const b=$({2:'btn-back',3:'btn-back3'}[UI.titleStep]);if(b){sfx('click');b.click();}}
function titleStep(n){$('title-step1').hidden=n!==1;$('title-step2').hidden=n!==2;$('title-step3').hidden=n!==3;UI.titleStep=n;titleRefresh();$('title-box')&&($('title-box').scrollTop=0);document.querySelector('.title-box').scrollTop=0;}
function titleRefresh(){
  if(UI.screen==='title'&&typeof titleTrack==='function')musicPlay(titleTrack());
  const sc=SCENARIOS.find(s=>s.id===UI.opt.scenario);
  if(!scenNations(sc).includes(UI.opt.nation))UI.opt.nation=(sc.lead&&sc.focus)||scenNations(sc).find(isMajor)||scenNations(sc)[0];
  $('scenarios').querySelectorAll('.scen').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===sc.id));
  scenPreview(sc);
  {const n=UI.opt.nation,df=scenDifficulty(sc,n),cnt=MAP_DEF.regions.filter(d=>(sc.owners[d.id]||d.owner)===n).length,offs=(scenPower(sc)[n]||{offs:0}).offs,al=(sc.alliances||[]).filter(p=>p.includes(n)).map(p=>p.find(x=>x!==n));
    $('step1-pick').innerHTML=`<div class="pc-name"><span class="nat-king" style="--nc:${scenColor(sc,n)}">${scenKingFace(sc,n,58)}</span><div><small>선택 국가</small><b class="${n.length>=4?'long':''}" style="color:${scenColor(sc,n)}">${n}</b><small>${esc(scenRuler(sc,n).name)}</small></div></div>
      <div class="pc-stat"><small>난이도</small><b class="diff d${df.s}" title="${esc(df.why||'')}">${df.stars}</b><span class="diff d${df.s}" title="${esc(df.why||'')}">${df.word}</span></div>
      <div class="pc-stat"><small>고을</small><b>${cnt}</b><span>곳</span></div>
      <div class="pc-stat"><small>인재</small><b>${offs}</b><span>명</span></div>
      ${al.length?`<div class="pc-stat"><small>동맹</small><b class="pc-al" title="${al.join(' · ')}">${al.join('·')}</b></div>`:''}`;}
  // 고른 나라의 동맹·적대·중립은 지도 바로 옆에 (스크롤하지 않아도 보이게)
  {const n=UI.opt.nation;$('sp-rel').innerHTML=`<div class="sr-head"><span class="pc-flag" style="background:${scenColor(sc,n)}"></span><b class="${n.length>=4?'long':''}" style="color:${scenColor(sc,n)}">${n}</b>의 외교</div>`+scenRelHTML(sc,n);}
  $('step2-head').innerHTML=`<span class="yr">${scenYear(sc.year)}</span> <b>${esc(scT(sc.title))}</b>`;
  $('nations').innerHTML=scenNations(sc).map(n=>{const k=scenRuler(sc,n),c=scenColor(sc,n),cnt=MAP_DEF.regions.filter(d=>(sc.owners[d.id]||d.owner)===n).length,df=scenDifficulty(sc,n),fam=(scenPower(sc)[n]||{offs:0}).offs,ex=(sc.extra&&sc.extra[n])||NATIONS[n]||{};/* 큰 나라든 작은 나라든 같은 꼴로: 군주 얼굴 · 난이도 · 소개 */
    return `<button class="nat" data-n="${n}" style="border-left-color:${c}"><span class="nat-king" style="--nc:${c}">${scenKingFace(sc,n,64)}</span><div><b>${n}</b> <span class="muted">${esc(k.name)} · ${cnt}곳 · 인재 ${fam}명</span><span class="diff d${df.s}" title="${esc(df.why||'')}">${df.stars} ${df.word}</span><small>${esc(ex.desc||'작은 나라')}</small></div></button>`;}).join('')
    +`<button class="nat minor wander-card" data-n="__wander"><span class="nat-flag" style="background:#d8c08a">🏕</span><div><b>방랑군</b> <span class="muted">나라 없이 시작</span><span class="diff d5">★★★★★ 매우 어려움</span><small>작은 무리를 이끌고 원하는 고을에서 길을 나섭니다. 의병과 인재를 모아 빈 땅에서 거병하거나 반란을 일으켜 나라를 세웁니다.</small></div></button>`
    +(sc.id==='custom'?(sc.wanders||[]).map(w=>`<button class="nat minor wander-card" data-n="__wb:${esc(w.lead.name)}"><span class="nat-flag" style="background:#c9a46a">⛺</span><div><b>${esc(w.lead.name)}의 무리</b> <span class="muted">놓은 방랑군 · 병사 ${fmt(w.men)}${w.fol.length?' · 따르는 이 '+w.fol.map(f=>esc(f.name)).join('·'):''}</span><span class="diff d4">★★★★ 어려움</span><small>${esc(MAP_DEF.regions[w.loc-1].displayName)}에서 우두머리 ${esc(w.lead.name)}(으)로 시작합니다. 편집 창에서 놓은 무리를 직접 이끕니다.</small></div></button>`).join(''):'');
  $('nations').querySelectorAll('.nat').forEach(b=>{const w=b.dataset.n==='__wander',wb=b.dataset.n.startsWith('__wb:')?b.dataset.n.slice(5):null;b.setAttribute('aria-pressed',wb?UI.opt.wb===wb:w?!!UI.opt.wander&&!UI.opt.wb:!UI.opt.wander&&!UI.opt.wb&&b.dataset.n===UI.opt.nation);
    if(wb){b.onclick=()=>{UI.opt.wb=wb;UI.opt.wander=false;UI.opt.playAs=null;titleRefresh();};b.ondblclick=()=>{UI.opt.wb=wb;UI.opt.wander=false;UI.opt.playAs=null;titleStep(3);};return;}
    if(w){b.onclick=()=>{UI.opt.wb=null;UI.opt.wander=true;UI.opt.playAs=null;titleRefresh();};b.ondblclick=()=>{UI.opt.wb=null;UI.opt.wander=true;UI.opt.playAs=null;titleStep(3);};return;}
    b.ondblclick=()=>{UI.opt.wb=null;UI.opt.nation=b.dataset.n;UI.opt.wander=false;UI.opt.playAs=null;titleStep(3);};b.onclick=()=>{UI.opt.wb=null;UI.opt.nation=b.dataset.n;UI.opt.wander=false;UI.opt.playAs=null;$('king-name').value='';titleRefresh();};});
  const role=$('role').value;
  $('roles').innerHTML=ROLES.map(([k,ic,nm,d])=>`<button class="role-card" data-role="${k}" aria-pressed="${k===role}"><span class="rc-ic">${ic}</span><div><b>${nm}</b><small>${d}</small></div></button>`).join('');
  $('roles').querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>{$('role').value=b.dataset.role;UI.opt.playAs=null;UI.opt.newChar=sc.id+'|'+UI.opt.nation;$('king-name').value='';titleRefresh();});
  $('name-label').textContent=role==='king'?'왕 이름':'내 이름';
  $('king-name').placeholder=role==='king'?scenRuler(sc,UI.opt.nation).name:'비워 두면 자동으로 정합니다';
  $('btn-start').textContent=role==='king'?'왕으로 시작':role==='general'?'장수로 출사하기':role==='wander'?'방랑군으로 길 떠나기':'책사로 출사하기';
  $('title-bg').style.backgroundImage=`url("${encodeURI(scenePath(NATIONS[UI.opt.nation]?UI.opt.nation:'백제','capital'))}")`;
  {const n=UI.opt.nation,df=scenDifficulty(sc,n),cnt=MAP_DEF.regions.filter(d=>(sc.owners[d.id]||d.owner)===n).length;
    $('step3-head').innerHTML=`<span class="yr">${scenYear(sc.year)}</span> <b>${esc(scT(sc.title))}</b> · <b class="${n.length>=4?'long':''}" style="color:${scenColor(sc,n)}">${n}</b> <span class="muted">${esc(scenRuler(sc,n).name)} · 고을 ${cnt}곳</span> <span class="diff d${df.s}">${df.stars} ${df.word}</span>`;}
  // 놓은 방랑군을 직접 이끌기 (동방군웅)
  {const WB=UI.opt.wb&&sc.id==='custom'?(sc.wanders||[]).find(w=>w.lead.name===UI.opt.wb):null;if(UI.opt.wb&&!WB)UI.opt.wb=null;
    if(WB){['lbl-roster','roster','lbl-roles','roles','wander-start'].forEach(id=>$(id).hidden=true);
      $('step3-head').innerHTML=`<span class="yr">${scenYear(sc.year)}</span> <b>${esc(scT(sc.title))}</b> · <b style="color:#d8c08a">⛺ ${esc(WB.lead.name)}의 무리</b> <span class="muted">${esc(MAP_DEF.regions[WB.loc-1].displayName)} · 병사 ${fmt(WB.men)}${WB.fol.length?' · '+WB.fol.map(f=>esc(f.name)).join('·'):''}</span>`;
      $('name-label').textContent='우두머리';$('king-name').value='';$('king-name').placeholder=WB.lead.name+' (편집 창에서 정한 인물)';$('btn-start').textContent=`⛺ ${WB.lead.name}의 무리 이끌기`;return;}}
  // 방랑군: 인물 명단·역할 대신 시작할 고을을 고른다
  const W=!!UI.opt.wander;['lbl-roster','roster','lbl-roles','roles'].forEach(id=>$(id).hidden=W);$('wander-start').hidden=!W;$(W?'roster':'wander-start').innerHTML='';/* 감춘 쪽에 남은 「직접 정하기」 칸이 겹치지 않게 */
  if(W){$('step3-head').innerHTML=`<span class="yr">${scenYear(sc.year)}</span> <b>${esc(scT(sc.title))}</b> · <b style="color:#d8c08a">🏕 방랑군</b> <span class="muted">나라 없이 시작</span>`;
    $('name-label').textContent='내 이름';$('king-name').placeholder='비워 두면 자동으로 정합니다';$('king-name').disabled=false;$('btn-start').textContent='🏕 방랑군으로 길 떠나기';if(UI.titleStep===3)wanderStartRefresh(sc);return;}
  if(UI.titleStep===3)rosterRefresh(sc);
}
// 방랑군이 처음 설 고을: 고르지 않으면 빈 땅(중립) 가운데 하나, 없으면 큰 나라 변두리
function wanderDefaultStart(sc){const own=id=>sc.owners[id]||MAP_DEF.regions[id-1].owner;const neu=MAP_DEF.regions.filter(d=>own(d.id)==='중립');if(neu.length)return neu[0].id;const edge=MAP_DEF.regions.filter(d=>d.neighbors.some(n=>own(n)!==own(d.id)));return (edge[0]||MAP_DEF.regions[0]).id;}
function wanderStartRefresh(sc){const own=id=>sc.owners[id]||MAP_DEF.regions[id-1].owner;if(!UI.opt.startRegion||!MAP_DEF.regions[UI.opt.startRegion-1])UI.opt.startRegion=wanderDefaultStart(sc);
  const sel=UI.opt.startRegion,d=MAP_DEF.regions[sel-1],o=own(sel),nb=d.neighbors.map(i=>MAP_DEF.regions[i-1]);
  const tips=[o==='중립'?'🚩 빈 땅 — 여기서 곧바로 거병할 수 있습니다 (호족의 군사와 싸움)':`⚠ ${o} 땅 — 반란을 일으키거나 빈 땅으로 옮겨 가야 합니다`,
    nb.some(x=>own(x.id)==='중립')?'이웃에 빈 땅이 있습니다':'',
    ['번화도시','방어도시'].includes(d.terrain)||d.nodeType==='왕도'?'큰 고을이라 의병은 많이 모이지만 수비가 단단합니다':d.terrain==='시골마을'||d.terrain==='변방지'?'외진 곳이라 눈에 덜 띄고 수비가 약합니다':''].filter(Boolean);
  const sp=Object.keys(REGION_UNITS).filter(k=>REGION_UNITS[k].ok(d)).map(k=>UT[k].name);
  $('wander-start').innerHTML=`<div class="row-label">③ 시작할 고을 — 지도에서 누르세요</div>
    <div class="ws-wrap"><canvas id="start-map" class="start-map"></canvas>
    <div class="ws-info"><small>시작할 곳</small><b class="ws-name">${esc(d.displayName)}</b>
      <div class="kv"><span>주인</span><span style="color:${scenColor(sc,o)}"><b>${o}</b></span><span>지형</span><span>${d.terrain} · ${d.nodeType}</span><span>산업</span><span>${d.economy}</span><span>특산 병과</span><span>${sp.join(', ')||'없음'}</span><span>이웃</span><span>${nb.map(x=>`<span style="color:${scenColor(sc,own(x.id))}">${esc(x.displayName)}</span>`).join(', ')}</span></div>
      ${tips.map(s=>`<p class="small">${s}</p>`).join('')}
      <div class="small muted">처음 무리: 병사 300 · 금전 500 · 식량 2,000 · 책사 1명</div>
      <div class="row-label" style="margin-top:8px">내 인물</div><div class="cust-mode"><button class="small${custFor(null)?'':' on'}" data-cmode="rand">🎲 무작위로</button><button class="small${custFor(null)?' on':''}" data-cmode="own">✍ 직접 정하기</button></div>${custFor(null)?'<p class="small" style="color:#ffe9a8">↓ 아래에서 성별·나이·성격·초상화·능력치를 정하세요</p>':''}</div></div>${custFor(null)?'<div id="cust-box" class="cust-wide"></div>':''}`;
  $('wander-start').querySelectorAll('[data-cmode]').forEach(b=>b.onclick=()=>{UI.opt.custom=b.dataset.cmode==='own'?(custFor(null)?UI.opt.custom:custNew(null,CUSTOM_PRESETS.war.st,['hero'])):null;titleRefresh();});
  if($('cust-box'))custRender($('cust-box'));
  const cv=$('start-map');drawScenMap(sc,cv,sel);
  const at=e=>{const r=cv.getBoundingClientRect(),B0=UI._scenBox;const mx=B0.sx+(e.clientX-r.left)/r.width*B0.sw,my=B0.sy+(e.clientY-r.top)/r.height*B0.sh;return regionAtMask(mx,my);};
  cv.onclick=e=>{const id=at(e);if(id){UI.opt.startRegion=id;wanderStartRefresh(sc);sfx('click');}};
  cv.onmousemove=e=>{const id=at(e);cv.style.cursor=id?'pointer':'default';cv.title=id?MAP_DEF.regions[id-1].displayName+' ('+own(id)+')':'';};}
// 고을의 인물: 우리 편(우리 땅이 아니면) · 그 나라 인물(첩보가 있을 때) · 재야(찾은 인물과 소문)
function regionPeopleHTML(id,mine){const r=R(id),ours=G.officers.filter(o=>o.status==='active'&&o.nation===G.player&&o.location===id);
  const it=typeof intelOf==='function'?intelOf(id):{level:'none'},seeFoe=!mine&&r.owner!=='중립'&&(it.level==='live'||it.level==='report');
  const foes=seeFoe?G.officers.filter(o=>o.status==='active'&&o.nation===r.owner&&o.location===id):[];
  const found=typeof foundRonin==='function'?foundRonin(id):[],rumor=G.ronin.filter(p=>p.location===id&&!p.found).length;
  const row=(o,tag)=>`<div class="orow clickable" onclick="officerDetail(${o.id})">${portraitHTML(o,28)}<div>${offName?offName(o):esc(o.name)}${tag||''}<div class="muted small">${o.role} · 통${o.stats.lead} 무${o.stats.war} 지${o.stats.int} 정${o.stats.pol} 매${o.stats.cha}</div></div></div>`;
  let h='';
  if(!mine&&ours.length)h+=`<div class="small" style="margin-top:6px"><b>🧑 우리 인물</b> ${ours.length}명</div><div class="olist">${ours.map(o=>row(o,o.id===G.me?' <span class="tag gold">나</span>':'')).join('')}</div>`;
  // 그 나라 인물은 첩보 카드(위)에 나온다 — 국경 너머로만 보이면 안내만
  if(!mine&&r.owner!=='중립'&&it.level==='rough')h+=`<div class="small muted" style="margin-top:6px">👁 이 고을의 ${esc(r.owner)} 인물은 첩보를 넣어야 알 수 있습니다.</div>`;
  if(!mine&&(found.length||rumor))/* 우리 고을은 체류 인물 목록에 함께 나온다 */h+=`<div class="ronin-box"><b>🎋 재야 인물</b>${found.map(p=>`<div class="small">· <a class="tn" role="button" onclick="rnOpen(${rnKey(p)},event)"><b>${esc(p.name)}</b></a> ${p.role} <span class="muted">통${p.stats.lead} 무${p.stats.war} 지${p.stats.int} 정${p.stats.pol} 매${p.stats.cha}</span>${typeof needsDuel==='function'&&needsDuel(p)?' <span class="tag red">일기토</span>':''} — 주막 「🤝 등용」</div>`).join('')}${rumor?`<div class="small muted">· 아직 찾지 못한 재야 인물 소문 ${rumor}명 — 주막에서 「🔎 인재 탐색」</div>`:''}</div>`;
  return h;}
// 시나리오에서 고른 나라의 이웃 관계: 동맹 · 적대(쳐들어올 만한 나라) · 중립(멀거나 먼저 치지 않는 나라)
function scenRelations(sc,n){const own=id=>sc.owners[id]||MAP_DEF.regions[id-1].owner;const mine=MAP_DEF.regions.filter(d=>own(d.id)===n);
  const nbOwners=new Set();for(const d of mine)for(const i of d.neighbors){const o=own(i);if(o!==n)nbOwners.add(o);}
  const aggro=x=>(sc.aggro&&sc.aggro[x]!=null)?sc.aggro[x]:(sc.extra&&sc.extra[x]&&sc.extra[x].aggro!=null)?sc.extra[x].aggro:(NATIONS[x]&&NATIONS[x].aggro!=null)?NATIONS[x].aggro:isMajor(x)?.9:.3;const fierce=x=>((sc.aggro&&sc.aggro[x])||(sc.extra&&sc.extra[x]&&sc.extra[x].aggro)||0)>=1;
  const cnt=x=>MAP_DEF.regions.filter(d=>own(d.id)===x).length;const out={ally:[],foe:[],neutral:[]};
  for(const x of scenNations(sc)){if(x===n)continue;const nb=nbOwners.has(x),ag=aggro(x),xm=(sc.extra&&sc.extra[x]&&sc.extra[x].troopMul)||1;const e={n:x,nb,cnt:cnt(x),big:xm>1.2};
    const dip=(sc.dip&&sc.dip.foe||[]).some(p=>p.includes(n)&&p.includes(x));if((sc.alliances||[]).some(p=>p.includes(n)&&p.includes(x))){e.why=nb?'국경을 맞댄 동맹':'멀리 있는 동맹';out.ally.push(e);}
    else if(sc.dip?dip:fierce(x)||isMajor(x)||(nb&&ag>=.5)){e.why=[nb?'국경을 맞댐':'멀리 있는 맞수',fierce(x)?'사나움':'',e.big?'대군':''].filter(Boolean).join(' · ');out.foe.push(e);}
    else{e.why=nb?'이웃':'먼 곳';out.neutral.push(e);}}
  const neu=[...nbOwners].includes('중립')?MAP_DEF.regions.filter(d=>own(d.id)==='중립'&&mine.some(m=>m.neighbors.includes(d.id))).length:0;
  out.foe.sort((a,b)=>b.nb-a.nb||b.cnt-a.cnt);out.neutral.sort((a,b)=>b.nb-a.nb||b.cnt-a.cnt);return {...out,neu};}
function scenRelHTML(sc,n){const R0=scenRelations(sc,n);const chip=(e,k)=>`<span class="rel-chip ${k}" title="${esc(e.why)}"><i style="background:${scenColor(sc,e.n)}"></i>${esc(e.n)}<small>${k==='neu'?(e.nb?'이웃 ':'')+e.cnt+'곳':esc(e.why)+' · '+e.cnt+'곳'}</small></span>`;
  const row=(t,cls,l,empty)=>`<div class="rel-row"><b class="rel-lbl ${cls}">${t}</b><div class="rel-list ${cls}">${l.length?l.map(e=>chip(e,cls)).join(''):`<span class="small muted">${empty}</span>`}</div></div>`;
  return `<div class="pc-rel">${row('🤝 동맹','ally',R0.ally,'없음')}${row('⚔ 적대','foe',R0.foe,'없음')}${row('🕊 중립','neu',R0.neutral,'없음')}${R0.neu?`<div class="rel-row" title="국경을 맞댄, 주인 없는 고을"><b class="rel-lbl none">🌱 빈땅</b><div class="rel-list neu"><span class="rel-chip neu"><i style="background:#a09c8c"></i>${R0.neu}곳</span></div></div>`:''}</div>`;}
// 시나리오 난이도: 고른 나라의 땅·이웃 강국·동맹으로 어림한다 (★ 많을수록 어려움)
// 시나리오에서 고를 수 있는 나라: 땅이 있는 모든 나라 (중립 제외). 큰 세 나라를 앞에
function scenNations(sc){const own={};for(const d of MAP_DEF.regions){const o=sc.owners[d.id]||d.owner;own[o]=(own[o]||0)+1;}return Object.keys(own).filter(n=>n!=='중립').sort((a,b)=>(sc.late?(b===sc.focus)-(a===sc.focus):0)||(isMajor(b)-isMajor(a))||(MAJORS.indexOf(a)-MAJORS.indexOf(b))||own[b]-own[a]);}
// 고르는 화면의 군주 얼굴 (게임을 시작했을 때와 같은 얼굴)
const scenKingFace=(sc,n,size)=>{const k=scenRuler(sc,n);return portraitHTML({name:k.name,historicalName:k.name,king:true,role:'왕',fem:!!k.fem,age:k.age||{'장수왕':69,'의자왕':64}[k.name]||45,sprite:k.sprite||{'고구려':'29','백제':'32','신라':'35'}[baseOf(n)],nation:n},size);};
const scenRuler=(sc,n)=>(sc.rulers&&sc.rulers[n])||{name:n+' 왕',stats:{lead:55,war:55,int:55,pol:55,cha:55}};
function scenDifficulty(sc,n){const own={};for(const d of MAP_DEF.regions){const o=sc.owners[d.id]||d.owner;own[o]=(own[o]||0)+1;}
  // 맞설 나라: 동맹이 아닌 두 나라와, 그 시대의 사나운 나라(위·전연 같은) — 병력 배율만큼 크게 본다
  const fierce=Object.entries(sc.extra||{}).filter(([x,v])=>(v.aggro||0)>=1).map(([x,v])=>[x,v.troopMul||1]);
  const W={};for(const d of MAP_DEF.regions){const o=sc.owners[d.id]||d.owner;let w=1;try{w=northRough(d)?.45:isNorth(d)?.7:1;}catch(e){}W[o]=(W[o]||0)+w;}
  const total=MAP_DEF.regions.filter(d=>(sc.owners[d.id]||d.owner)!=='중립').length,share=(own[n]||0)/Math.max(1,total),wide=(own[n]||0)>20;
  const me=W[n]||0,foes=MAJORS.filter(x=>x!==n&&!(sc.alliances||[]).some(p=>p.includes(n)&&p.includes(x))).map(x=>[x,1]).concat(fierce);const big=Math.max(1,...foes.map(([x,m])=>(own[x]||0)*m));/* 맞설 나라는 고을 수 그대로, 내 땅만 북방을 가볍게 */const ally=(sc.alliances||[]).some(p=>p.includes(n));
  const ratio=me/big;let s=ratio>=2?1:ratio>=1.2?2:ratio>=.7?3:ratio>=.35?4:5;if(ally&&s>1)s--;
  /* 땅이 넓으면: 3할 5푼 넘으면 이웃이 연합해 견제, 20곳 넘으면 다스리는 비용·먼 고을 세금 손실 */if(share>=.35)s++;if(wide)s++;s=Math.max(1,Math.min(5,s));if(sc.diff&&sc.diff[n])s=sc.diff[n];// 시나리오가 따로 정한 난이도
  return {s,word:['','쉬움','조금 쉬움','보통','어려움','매우 어려움'][s],stars:'★'.repeat(s)+'☆'.repeat(5-s)};}
// 나라 인재 명단: 씨앗으로 게임을 미리 한 번 만들어 그 나라 인물을 모두 보여 준다 (시작하면 같은 인물이 나온다)
const sexText=f=>f?'<span class="sx-t f">♀ 여자</span>':'<span class="sx-t m">♂ 남자</span>';
const govTag=p=>p.gov&&p.gov.length&&!p.king?`<span class="tag gov" title="${esc(p.gov.map(g=>g.name).join('·'))} 태수">🏯 태수</span>`:'';// 군주처럼 태수도 한눈에
const ROLE_TAG={'왕':['👑','왕','gold'],'장군':['⚔','장수','red'],'책사':['📜','책사','blue']};
function rosterPreview(sc){UI.opt.seed=UI.opt.seed||(1+Math.floor(Math.random()*2e9));const n=UI.opt.nation,key=sc.id+'|'+n+'|'+UI.opt.seed;if(UI._pv&&UI._pv.key===key)return UI._pv;
  const keep=G;let pv={key,list:[]};
  try{newGame({scenario:sc.id,nation:n,difficulty:UI.opt.difficulty||'normal',role:'king',seed:UI.opt.seed,playAs:null,kingName:'',myName:''});
    const offs=officersOf(n).sort((a,b)=>(b.king-a.king)||((b.famous?1:0)-(a.famous?1:0))||(a.role===b.role?0:a.role==='장군'?-1:1)||(b.stats.lead+b.stats.war+b.stats.int+b.stats.pol+b.stats.cha)-(a.stats.lead+a.stats.war+a.stats.int+a.stats.pol+a.stats.cha));
    pv.list=offs.map(o=>{const kin=kinOf(o).map(k=>k.name),bonds=offs.filter(x=>x!==o).map(x=>({x,v:bondOf(o,x)-(kinOf(o).includes(x)?40:0)-10})).filter(b=>b.v>0).sort((a,b)=>b.v-a.v).slice(0,3);
      return {name:o.historicalName||o.name,shown:o.name,portraitIdentity:typeof portraitIdOf==='function'?portraitIdOf(o):undefined,role:o.king?'왕':o.role,king:!!o.king,fem:isF(o),famous:!!o.famous,age:o.age,stats:{...o.stats},sprite:o.sprite,nation:n,loyalty:Math.round(o.loyalty),
        loc:o.location?R(o.location).displayName:'',locId:o.location||null,gov:G.regions.filter(r=>r.governor===o.id).map(r=>({id:r.id,name:r.displayName,cap:G.nations[n].capital===r.id,near:neighborsOf(r.id).filter(i=>R(i).owner===n).length})),skills:skillsOf(o).slice(),health:o.age>=62?'노쇠함':o.age>=50?'나이가 들어 조금 쇠함':o.age<20?'어리고 팔팔함':'건강함',
        spouse:o.spouse?o.spouse.name:null,children:(o.children||[]).length,kin,bonds:bonds.map(b=>({name:b.x.name,v:b.v})),grudge:Object.entries(o.grudge||{}).filter(([k,v])=>v>=20).map(([k])=>k)};});}
  catch(e){console.error(e);}finally{G=keep;}
  return UI._pv=pv;}
function rosterDetail(p){if(!p)return `<div class="ro-det muted small">인물을 누르면 여기에 자세한 정보가 나옵니다.</div>`;const [ic,lb,cl]=ROLE_TAG[p.role]||ROLE_TAG['장군'];
  const sk=p.skills.map(k=>SKILLS[k]?`<span class="skill-tag ${SKILLS[k].kind}${SKILLS[k].active?' act t-'+SKILLS[k].type:''}" title="${esc(SKILLS[k].desc)}">${SKILLS[k].icon} ${SKILLS[k].name}</span>`:'').join(' ');
  return `<div class="ro-det"><div class="rd-head">${portraitHTML({...p,nation:NATIONS[p.nation]?p.nation:'백제'},64)}<div><b style="font-size:17px">${esc(p.shown)}</b> <span class="tag ${cl}">${ic} ${lb}</span>${govTag(p)}${p.famous?'<span class="tag">역사 인물</span>':p.king?'':'<span class="tag">가상 인물</span>'}<div class="small muted">${sexText(p.fem)} · ${p.age}세 · ${esc(p.health)} · 소재지 ${esc(p.loc)}</div>${p.gov&&p.gov.length?`<div class="rd-gov">${p.gov.map(g=>p.king?`👑 도읍 <b>${esc(g.name)}</b> 직접 통치`:`🏯 <b>${esc(g.name)}</b> 태수${g.cap?' (도읍)':''} — 밑의 인물에게 일을 맡기고, 관등이 높으면 이웃 고을${g.near?' '+g.near+'곳':''}까지 관할`).join('<br>')}</div>`:''}</div></div>
    <div class="rd-stats">${['lead','war','int','pol','cha'].map(s=>statBar(s,p.stats[s])).join('')}</div>
    <div class="rd-sec"><b>성격</b><div>${typeof personaTag==='function'?`${personaTag(p)} <span class="muted small">${PERSONA[personaOf(p)].d}</span>`:''}</div></div>
    <div class="rd-sec"><b>특기</b><div>${sk||'<span class="muted small">없음</span>'}</div></div>
    <div class="rd-sec"><b>관계</b><div class="small">${[p.famNew?'배우자·자녀는 시작할 때 새로 정해집니다':p.spouse?`배우자 ${esc(p.spouse)}${p.children?` · 자녀 ${p.children}명`:''}`:'미혼',p.kin.length?`혈연: ${p.kin.map(esc).join(', ')}`:'',p.bonds.length?`가까운 사이: ${p.bonds.map(b=>`${esc(b.name)} (친밀 ${b.v})`).join(', ')}`:'',p.grudge.length?`원한: ${p.grudge.join(', ')}`:''].filter(Boolean).join('<br>')}</div></div>
    ${p.king?'':`<div class="small muted">충성 ${p.loyalty}</div>`}</div>`;}
function rosterRefresh(sc){const n=UI.opt.nation;const pv=rosterPreview(sc),list=pv.list;
  if(UI.opt.playAs&&!list.some(p=>p.name===UI.opt.playAs))UI.opt.playAs=null;
  // 기본은 그 나라 왕. '직접 만들기'를 누르거나 새 인물의 역할을 고른 경우에만 새 인물
  const nk=sc.id+'|'+n;if(!UI.opt.playAs&&UI.opt.newChar!==nk){const k=list.find(p=>p.king);if(k){UI.opt.playAs=k.name;$('role').value='king';}}
  const sel=list.find(p=>p.name===(UI.rosterView||UI.opt.playAs))||list.find(p=>p.name===UI.opt.playAs)||null;
  const st=p=>['lead','war','int','pol','cha'].map(s=>`<span>${STAT_NAMES[s].slice(0,1)}<b>${p.stats[s]}</b></span>`).join('');
  const cnt={왕:0,장군:0,책사:0};list.forEach(p=>cnt[p.role]=(cnt[p.role]||0)+1);
  $('roster').innerHTML=`<div class="ro-head"><b>${n} 소속 인물 ${list.length}명</b> <span class="muted small">왕 ${cnt['왕']} · 장수 ${cnt['장군']} · 책사 ${cnt['책사']}${(k=>k?` · 태수 ${k}`:'')(list.filter(p=>!p.king&&p.gov&&p.gov.length).length)} · 여자 ${list.filter(p=>p.fem).length} · 남자 ${list.filter(p=>!p.fem).length}</span> <button class="small" id="ro-reroll" title="역사에 없는 가상 인물을 새로 뽑습니다">🎲 가상 인물 재생성</button></div>
    <div class="ro-wrap"><div class="ro-left ${UI.roTab==='map'?'tab-map':'tab-list'}"><div class="ro-tabs"><button class="small" data-rotab="list">👥 인물 명단</button><button class="small" data-rotab="map">🗺 지도에서 보기</button></div><div class="ro-list">${list.map(p=>{const [ic,lb,cl]=ROLE_TAG[p.role]||ROLE_TAG['장군'];const on=UI.opt.playAs===p.name,view=sel&&sel.name===p.name;
      return `<button class="ro-card${on?' on':''}${view?' view':''}" data-p="${esc(p.name)}"><span class="ro-top"><span class="tag ${cl}">${ic} ${lb}</span>${govTag(p)}${p.famous?'<span class="tag">역사</span>':''}</span><b>${esc(p.shown)}</b><small class="muted">${sexText(p.fem)} · ${p.age}세 · ${esc(p.loc)}</small>${p.gov&&p.gov.length?`<small class="ro-gov">${p.king?'👑 도읍 ':'🏯 '}${p.gov.map(g=>esc(g.name)).join('·')}${p.king?'':' 태수'}</small>`:''}<span class="ro-st">${st(p)}</span>${on?'<em>▶ 이 인물로 시작</em>':''}</button>`;}).join('')}
      <button class="ro-card${!UI.opt.playAs?' on':''}" data-p=""><span class="tag">✨ 새 인물</span><b>직접 만들기</b><span class="ro-st muted small">아래에서 고른 역할로 새 인물이 출사합니다</span>${!UI.opt.playAs?'<em>▶ 선택됨</em>':''}</button></div>
      <div class="ro-map"><div class="ro-map-head"><b>🗺 인재가 있는 곳</b> <span class="small muted">${sel&&sel.locId?`📍 <b style="color:#ffe9a8">${esc(sel.shown)}</b> — ${esc(sel.loc)}`:'인물을 누르면 그 인물이 있는 곳을 크게 보여 줍니다'} · 숫자 = 그 고을의 인재 수 (누르면 그곳 인물)</span><span class="ro-zoom"><button class="small${UI.roZoom===1?'':' on'}" data-roz="2">가까이</button><button class="small${UI.roZoom===1?' on':''}" data-roz="1">전체</button></span></div><canvas id="rd-map"></canvas>${(()=>{const rid=UI.roRegion||(sel&&sel.locId);const ps=rid?list.filter(p=>p.locId===rid).sort((a,b)=>(b.king?2:b.gov&&b.gov.length?1:0)-(a.king?2:a.gov&&a.gov.length?1:0)):[];
        return ps.length?`<div class="ro-here"><b class="small">📍 ${esc(ps[0].loc)}의 인물 ${ps.length}명</b> <span class="small muted">플레이할 인물을 선택하세요</span><div class="ro-here-list">${ps.map(p=>{const [ic,lb,cl]=ROLE_TAG[p.role]||ROLE_TAG['장군'];return `<button class="ro-chip${sel&&sel.name===p.name?' on':''}" data-p="${esc(p.name)}">${portraitHTML({...p,nation:NATIONS[p.nation]?p.nation:'백제'},30)}<span><b>${esc(p.shown)}</b> <span class="tag ${cl}">${ic} ${lb}</span>${govTag(p)}<br><small class="muted">${sexText(p.fem)} · ${p.age}세 · 통${p.stats.lead} 무${p.stats.war} 지${p.stats.int} 정${p.stats.pol} 매${p.stats.cha}</small></span></button>`;}).join('')}</div></div>`:'<p class="small muted ro-here">지도의 숫자를 누르면 그 고을의 인재가 모두 나옵니다.</p>';})()}</div></div>
      <div class="ro-side">${rosterDetail(sel)}${sel&&sel.locId&&UI.roTab!=='map'?`<button class="small ro-where" data-rotab="map">📍 ${esc(sel.loc)} — 지도에서 보기</button>`:''}${sel&&!sel.famous&&!sel.king?`<button class="small cust-open" id="ro-cust">${custFor(sel.name)?'✍ 고치는 중 — 누르면 본래대로':'✍ 이 가상 인물 직접 고치기'}</button>${custFor(sel.name)?`<div id="cust-box"></div>`:''}`:''}
        ${!sel?`<div class="cust-mode"><button class="small${custFor(null)?'':' on'}" data-cmode="rand">🎲 무작위로 만들기</button><button class="small${custFor(null)?' on':''}" data-cmode="own">✍ 직접 정하기</button></div>${custFor(null)?`<div id="cust-box"></div>`:'<p class="small muted">새 인물은 아래에서 고른 역할로 출사합니다 (왕을 고르면 지금 왕을 내가 맡습니다). 직접 정하기를 누르면 성별·나이·성격·초상화·능력치·특기를 고를 수 있습니다.</p>'}`:''}
        <button class="primary ro-go" id="ro-pick">▶ ${sel?esc(wRo(sel.shown)):'새 인물로'} 시작</button><p class="small muted ro-go-note">역할·이름·난이도는 아래에서 바꿀 수 있습니다</p></div></div>`;
  $('roster').querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const v=b.dataset.p||null;UI.rosterView=v;{const q=list.find(x=>x.name===v);if(q&&q.locId)UI.roRegion=q.locId;}
    if(!v){UI.opt.playAs=null;UI.opt.newChar=sc.id+'|'+n;}else{UI.opt.newChar=null;UI.opt.playAs=v;const p=list.find(x=>x.name===v);if(p)$('role').value=p.king?'king':p.role==='책사'?'strategist':'general';}
    $('king-name').value='';titleRefresh();sfx('click');});
  $('ro-pick').onclick=()=>{UI.opt.playAs=sel?sel.name:null;if(sel)$('role').value=sel.king?'king':sel.role==='책사'?'strategist':'general';$('btn-start').click();};
  const rc=$('ro-cust');if(rc)rc.onclick=()=>{if(custFor(sel.name))UI.opt.custom=null;else{UI.opt.custom=custNew(sel.name,sel.stats,sel.skills,sel.age,sel);UI.opt.playAs=sel.name;}titleRefresh();};
  $('roster').querySelectorAll('[data-cmode]').forEach(b=>b.onclick=()=>{UI.opt.newChar=nk;UI.opt.custom=b.dataset.cmode==='own'?(custFor(null)?UI.opt.custom:custNew(null)):null;titleRefresh();});
  if($('cust-box'))custRender($('cust-box'));
  // 큰 지도: 고른 인물이 있는 곳(📍)과 고을마다 인재 수 · 숫자를 누르면 그곳 첫 인물을 본다
  {const cv=$('rd-map');if(cv){const marks={};list.forEach(p=>{if(p.locId)marks[p.locId]=(marks[p.locId]||0)+1;});const z=UI.roZoom===1?1:2;
    const center=sel&&sel.locId||list.find(p=>p.king)&&list.find(p=>p.king).locId||+Object.keys(marks)[0];
    drawScenMap(sc,cv,sel&&sel.locId,'📍',{zoom:z,center,marks});
    cv.onclick=e=>{const B0=cv._box;if(!B0)return;const r=cv.getBoundingClientRect(),mx=B0.sx+(e.clientX-r.left)/r.width*B0.sw,my=B0.sy+(e.clientY-r.top)/r.height*B0.sh;
      let best=null,bd=1e9;for(const id of Object.keys(marks)){const d0=MAP_DEF.regions[id-1],d=Math.hypot(d0.x-mx,d0.y-my);if(d<bd){bd=d;best=+id;}}
      if(best&&bd<60){const ps=list.filter(p=>p.locId===best);UI.roRegion=best;if(!ps.some(p=>sel&&p.name===sel.name)){const nx=ps.find(p=>p.king)||ps.find(p=>p.gov&&p.gov.length)||ps[0];UI.rosterView=nx.name;}titleRefresh();}};
    $('roster').querySelectorAll('[data-rotab]').forEach(b=>b.onclick=()=>{UI.roTab=b.dataset.rotab;titleRefresh();sfx('click');});
    $('roster').querySelectorAll('[data-roz]').forEach(b=>b.onclick=()=>{UI.roZoom=+b.dataset.roz;titleRefresh();});}}
  const rr=$('ro-reroll');if(rr)rr.onclick=()=>{UI.opt.seed=1+Math.floor(Math.random()*2e9);UI.opt.playAs=null;UI.rosterView=null;titleRefresh();};
  // 고른 인물이 있으면 역할·이름 칸은 그 인물을 따른다
  const p=list.find(x=>x.name===UI.opt.playAs);$('roles').classList.toggle('locked',!!p&&!p.king);
  if(p&&!p.king){$('btn-start').textContent=`${wRo(p.shown)} 시작`;$('king-name').placeholder=p.shown;$('king-name').disabled=true;if(custFor(p.name))custSync(UI.opt.custom);}else $('king-name').disabled=false;
  if(p&&p.king)$('btn-start').textContent=`${wRo(p.shown)} 시작`;}// 시나리오 미리보기: 그 시대의 그림·설명과 나라별 세력도 (게임을 시작하기 전에 그린다)
let SCEN_IDS=null;
function scenIds(){if(MV.ids)return MV.ids;if(SCEN_IDS)return SCEN_IDS;const ids=new Uint8Array(MASK_W*MASK_H);
  MASK_RLE.forEach((row,y)=>{let x=0;for(const run of row.split(',')){const [v,n]=run.split(':').map(Number);ids.fill(v,y*MASK_W+x,y*MASK_W+x+n);x+=n;}});return SCEN_IDS=ids;}
// 세력도의 나라 색: 게임 안 지도와 같은 또렷한 색. 정해 둔 색이 없는 나라는 제 색의 채도를 올린다
const vividCol=h=>{if(!/^#[0-9a-f]{6}$/i.test(h||''))return h||'#888888';const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;if(d<.06)return h;let l=(M+m)/2,s=d/(1-Math.abs(2*l-1));const t=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;s=Math.min(.8,Math.max(.5,s*1.6));l=clampN(l,.4,.62);const a=s*Math.min(l,1-l),f=n=>{const k=(n+t*2)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0');};return '#'+f(0)+f(8)+f(4);};
const colHex=(()=>{const g=document.createElement('canvas').getContext('2d');return c=>{g.fillStyle='#888888';g.fillStyle=c||'#888888';const v=g.fillStyle;return v[0]==='#'?v:'#888888';};})();
const colRGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
/* ---------- 시나리오마다 나라 색 나누기 ----------
   한 지도 위의 나라들이 서로 헷갈리지 않게 색을 고른다. 고구려·백제·신라처럼 정해 둔 색(NAT_FIX)과 고려·조선·발해의 색은 늘 같고,
   나머지는 제 색에 가까우면서 이웃 나라와 뚜렷이 갈리는 색을 받는다. 미리보기(scenColor)와 게임 안(newGame)이 같은 결과를 쓴다 */
const PAL_SIG={'고려':'#1fbf8f','조선':'#4a7ff0','발해':'#7a62e8','후백제':'#2f86e0','태봉':'#e865a8','왜':'#c98be0','일본':'#c98be0','읍루':'#7fd0c0'};
const PAL_ALL=['#e0483c','#ff8f7a','#f08a2c','#ffc08a','#a8652e','#f0c22e','#fff09a','#a8d648','#7f9a2e','#3fae4e','#9fe8a0','#1fbf8f','#22b8b0','#a5ece6','#2a8a9a','#5fc8ff','#2f86e0','#4a7ff0','#a8b8f8','#7a62e8','#9a5fe0','#d0a5ff','#c94fd8','#ffa0dc','#e865a8','#c0406a','#e8dcc8','#8f9bb0','#b08a78'];
const colLab=(()=>{const M=new Map();return h=>{if(M.has(h))return M.get(h);const [r,g,b]=colRGB(h).map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);}),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b),v=[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.8086757660*s];M.set(h,v);return v;};})();
const labDist=(a,b)=>{const p=colLab(a),q=colLab(b);return Math.hypot((p[0]-q[0])*.8,p[1]-q[1],p[2]-q[2]);};
const PAL_MEMO=new Map();
function scenPal(sc){const own=d=>sc.owners[d.id]||d.owner,key=sc.id+'|'+MAP_DEF.regions.map(own).join();if(PAL_MEMO.has(key))return PAL_MEMO.get(key);
  const cnt={},nb={};for(const d of MAP_DEF.regions){const a=own(d);cnt[a]=(cnt[a]||0)+1;for(const x of d.neighbors){const b=own(MAP_DEF.regions[x-1]);if(a!==b){(nb[a]=nb[a]||new Set()).add(b);(nb[b]=nb[b]||new Set()).add(a);}}}
  const L=Object.keys(cnt),P={},base=n=>vividCol(colHex((sc.extra&&sc.extra[n]||NATIONS[n]||{}).color)),fix=n=>NAT_FIX[n]||PAL_SIG[n];
  for(const n of L)if(NAT_FIX[n])P[n]=NAT_FIX[n];
  for(const n of L)if(!P[n]&&PAL_SIG[n]&&!Object.keys(P).some(x=>labDist(P[x],PAL_SIG[n])<.08))P[n]=PAL_SIG[n];
  const free=L.filter(n=>!P[n]).sort((a,b)=>cnt[b]-cnt[a]||(a<b?-1:1));
  // 모자람: 이웃끼리는 .24, 떨어진 나라끼리는 .13 넘게 떨어져야 한다. 제 색에서 너무 멀어지는 것도 조금 싫어한다
  const bad=(n,c)=>{let s=labDist(c,base(n))*.35;for(const x in P)if(x!==n){const near=nb[n]&&nb[n].has(x),d=labDist(P[x],c),w=near?.24:.13;if(d<w)s+=(near?3:1.6)*Math.pow((w-d)/w,2)+.25;}return s;};
  const best=n=>{let b=null,v=1e9;for(const c of [base(n),...PAL_ALL]){const s=bad(n,c);if(s<v-1e-9){v=s;b=c;}}return b;};
  for(const n of free)P[n]=best(n);for(let k=0;k<4;k++)for(const n of free)P[n]=best(n);
  PAL_MEMO.set(key,P);if(PAL_MEMO.size>80)PAL_MEMO.delete(PAL_MEMO.keys().next().value);return P;}
const scenColor=(sc,n)=>{if(sc.pal)return sc.pal[n]||'#888888';if(sc.owners&&sc.id!=='custom'){const p=scenPal(sc)[n];if(p)return p;}const c=NATIONS[n]?NATIONS[n].color:sc.extra&&sc.extra[n]?sc.extra[n].color:'#888888';return NAT_FIX[n]||(sc.id==='custom'?c:vividCol(c));};
function scenPreview(sc){
  const focus=sc.focus||MAJORS.find(n=>sc.title.includes(n)||sc.desc.slice(0,30).includes(n))||UI.opt.nation;
  $('scen-preview').style.backgroundImage=`url("${encodeURI(scenePath(focus,'palace'))}")`;
  const showYear=sc.year<=0||/^\d+년/.test(sc.title);const hint='<span class="sp-hint">지도에서 나라를 누르면 고르고, <b>두 번 누르면</b> 바로 다음으로</span>';$('sp-head').innerHTML=`${sc.full?'':hint}${esc(sc.full||scT(sc.title))}<small>${sc.full?hint:''}${showYear?scenYear(sc.year)+' · ':''}${(sc.late?scenNations(sc).filter(n=>isMajor(n)||sc.lead&&n===sc.focus):MAJORS).slice(0,3).map(n=>`${n} ${esc(sc.rulers[n]?sc.rulers[n].name:'')}`).join(' · ')}</small>`;
  $('sp-desc').textContent=sc.desc;
  // 땅 주인 세기
  const own={};for(const d of MAP_DEF.regions){const o=sc.owners[d.id]||d.owner;own[o]=(own[o]||0)+1;}
  const order=Object.keys(own).sort((a,b)=>isMajor(b)-isMajor(a)||own[b]-own[a]);
  const ally=new Set((sc.alliances||[]).map(p=>p.join('·')));
  $('sp-legend').innerHTML=order.map(n=>`<span${scenNations(sc).includes(n)?` data-n="${n}" style="cursor:pointer;${n===UI.opt.nation?'color:#f4dfb2;font-weight:bold':''}" title="${n}(으)로 하기"`:''}><i style="background:${scenColor(sc,n)}"></i>${n} ${own[n]}곳${n===UI.opt.nation?' (나)':''}</span>`).join('')+((sc.alliances||[]).length?`<span class="muted">· 동맹: ${[...ally].join(', ')}</span>`:'');
  $('sp-legend').querySelectorAll('[data-n]').forEach(e=>{e.onclick=()=>{UI.opt.nation=e.dataset.n;$('king-name').value='';titleRefresh();};e.ondblclick=()=>{UI.opt.nation=e.dataset.n;UI.opt.playAs=null;titleStep(2);};});
  drawScenMap(sc);
}
function drawScenMap(sc,cvIn,sel,icon='🏕',opt={}){
  const cv=cvIn||$('scen-map'),g=cv.getContext('2d');
  // 고을이 있는 범위만 잘라 보인다 (가장자리 여백 조금)
  const ids0=scenIds();if(!UI._scenBox){let x0=1e9,y0=1e9,x1=0,y1=0;for(let y=0;y<MASK_H;y++)for(let x=0;x<MASK_W;x++)if(ids0[y*MASK_W+x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
    const fx=MAP_W/MASK_W,fy=MAP_H/MASK_H,m=24;UI._scenBox={sx:Math.max(0,x0*fx-m),sy:Math.max(0,y0*fy-m),sw:Math.min(MAP_W,(x1-x0)*fx+m*2),sh:Math.min(MAP_H,(y1-y0)*fy+m*2)};}
  let {sx,sy,sw,sh}=UI._scenBox;
  if(opt.zoom>1&&opt.center){const d0=MAP_DEF.regions[opt.center-1],cw=sw/opt.zoom,ch=sh/opt.zoom;sx=clampN(d0.x-cw/2,sx,sx+sw-cw);sy=clampN(d0.y-ch/2,sy,sy+sh-ch);sw=cw;sh=ch;}
  if(cvIn)cvIn._box={sx,sy,sw,sh};const W=720,H=Math.round(W*sh/sw);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}const k=W/sw;
  const base=img(MAP_BASE);
  if(!base){loadImg(MAP_BASE).then(()=>{if(UI.screen!=='strategy'&&SCENARIOS.find(s=>s.id===UI.opt.scenario)===sc)drawScenMap(sc);});}
  g.fillStyle='#1b2a33';g.fillRect(0,0,W,H);
  if(base)g.drawImage(base,sx,sy,sw,sh,0,0,W,H);
  // 나라 색칠 (마스크를 지도 크기로 늘려 겹친다)
  const ids=scenIds(),c=document.createElement('canvas');c.width=MASK_W;c.height=MASK_H;const cg=c.getContext('2d'),im=cg.createImageData(MASK_W,MASK_H),d=im.data;
  const col=[[0,0,0,0]];for(const r of MAP_DEF.regions){const o=sc.owners[r.id]||r.owner,h=scenColor(sc,o);col[r.id]=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16),o==='중립'?90:o===UI.opt.nation?185:158];}
  for(let i=0;i<ids.length;i++){const v=ids[i];if(!v||!col[v])continue;const cc=col[v],o=i*4;d[o]=cc[0];d[o+1]=cc[1];d[o+2]=cc[2];d[o+3]=cc[3];}
  cg.putImageData(im,0,0);
  const mx=MAP_W/MASK_W,my=MAP_H/MASK_H;g.imageSmoothingEnabled=true;g.drawImage(c,sx/mx,sy/my,sw/mx,sh/my,0,0,W,H);
  if(MV.border)g.drawImage(MV.border,sx/mx,sy/my,sw/mx,sh/my,0,0,W,H);
  // 도읍 표시와 나라 이름
  g.textAlign='center';g.textBaseline='middle';
  for(const [n,id] of Object.entries(sc.capitals||{})){const d0=MAP_DEF.regions[id-1];if(!d0)continue;const x=(d0.x-sx)*k,y=(d0.y-sy)*k;
    g.fillStyle='#ffd54a';g.strokeStyle='#3a2a0a';g.lineWidth=2;g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?4:9;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}g.closePath();g.fill();g.stroke();
    g.font='bold 15px "Malgun Gothic",sans-serif';g.lineWidth=4;g.strokeStyle='#000c';g.strokeText(n,x,y-17);g.fillStyle=n===UI.opt.nation?'#fff3c4':'#ffffff';g.fillText(n,x,y-17);}
  // 방랑군 시작 지도: 고을마다 점, 고른 고을은 금빛 깃발과 이름
  if(cvIn){g.font='11px "Malgun Gothic",sans-serif';for(const d0 of MAP_DEF.regions){const x=(d0.x-sx)*k,y=(d0.y-sy)*k;g.fillStyle=(sc.owners[d0.id]||d0.owner)==='중립'?'#fff':'#0008';g.beginPath();g.arc(x,y,3.5,0,Math.PI*2);g.fill();}
    if(sel){const d0=MAP_DEF.regions[sel-1],x=(d0.x-sx)*k,y=(d0.y-sy)*k;g.strokeStyle='#ffd54a';g.lineWidth=4;g.beginPath();g.arc(x,y,16,0,Math.PI*2);g.stroke();g.fillStyle='#ffd54a';g.font='bold 22px sans-serif';g.fillText(icon,x,y-26);
      g.font='bold 15px "Malgun Gothic",sans-serif';g.lineWidth=4;g.strokeStyle='#000';g.strokeText(d0.displayName,x,y+28);g.fillStyle='#ffe9a8';g.fillText(d0.displayName,x,y+28);}
    // 고을마다 인재 수
    if(opt.marks)for(const [id,c] of Object.entries(opt.marks)){const d0=MAP_DEF.regions[id-1],x=(d0.x-sx)*k+14,y=(d0.y-sy)*k-10;if(x<0||y<0||x>W||y>H)continue;g.fillStyle=+id===sel?'#ffd54a':'#2a6fb0';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.arc(x,y,10,0,Math.PI*2);g.fill();g.stroke();g.fillStyle=+id===sel?'#2a2000':'#fff';g.font='bold 12px sans-serif';g.fillText(c,x,y+.5);
      if(opt.zoom>1&&+id!==sel){g.font='12px "Malgun Gothic",sans-serif';g.lineWidth=3;g.strokeStyle='#000';g.strokeText(d0.displayName,x-14,y+30);g.fillStyle='#e9dfc6';g.fillText(d0.displayName,x-14,y+30);}}}
}
function startGame(){
  newGame(UI.opt);MV.sel=null;enterStrategy();
  const me=meOf(),k=kingOf(G.player),king=G.role==='king';
  const W=G.role==='wander',N=G.nations[G.player],here=R(me.location),desc=SCENARIOS.find(s=>s.id===G.scenario).desc;
  // [그림, 제목, 한 줄]
  const cards=W?[['map','옮겨 다니기',`지금 <b>${esc(here.displayName)}</b> (${esc(here.owner)} 땅)`],['actionPoints',`행동력 ${N.ap}`,'오른쪽 <b>방랑군</b> 판에서 씁니다'],['pmMilitia','의병 모으기','빈 땅, 민심 낮은 곳에서 잘 모입니다'],['recruit','사람 모으기','인재를 찾아 포섭합니다'],['fcFood','식량과 금전','매달 줄고, 떨어지면 흩어집니다'],['pmRise','거병·반란','고을을 빼앗으면 <b>나라를 세웁니다</b>']]
    :[['map','현재 위치',king?`<b>${esc(here.displayName)}</b> · 모든 고을을 다스립니다.`:`<b>${esc(here.displayName)}</b> · 현재 고을에서 내정 가능`],['actionPoints',`행동력 ${N.ap}`,'매월 명령 수행에 사용됩니다.'],['mcForm','출정·수송',king?'<b>모든 고을</b>에서 출정·수송 가능':'<b>현재 고을</b>에서 출정·수송 가능'],['directCommand','전투','참전한 전투를 직접 지휘합니다.'],['alarm','적군','붉은 화살표는 적군의 진군 경로입니다.'],['fcFood','식량','식량은 매월 고을 창고에서 소비됩니다.']];
  modal(`<div class="intro"><div class="in-head">${portraitHTML(me,72)}<div><h2>${esc(me.name)}</h2><div class="in-sub">${W?'나라 없는 방랑군':king?`${G.player}의 왕`:`${G.player} ${me.role} · 왕 ${esc(k.name)}`}</div><small class="muted">${yrT(G.year)}년 ${G.month}월</small></div></div>
    <div class="in-goal">${uic('honorPrize')}<span><b>목표: 천하 통일</b> <small>${W?'나라를 세운 뒤 ':''}모든 세력을 통합하거나 복속시키십시오.</small></span></div>
    <div class="in-grid">${cards.map(([ic,t,d])=>`<div class="in-card">${uic(ic)}<div><b>${t}</b><small>${d}</small></div></div>`).join('')}</div>
    <p class="in-tip">고을을 <b>더블 클릭</b>하면 내정 화면이 열립니다.</p><details class="small"><summary>시대 배경 보기</summary><p>${desc}</p></details>
    <div class="modal-btns"><button class="primary big" onclick="closeModal()">${W?'길을 나서다':'시작'}</button></div></div>`);
}

// ---------- 전략 화면 ----------
function enterStrategy(){
  show('strategy');MV.sel=MV.sel||myRegionId()||G.nations[G.player].capital;mapFocus(MV.sel);if(MV.cam.z<2.8)MV.cam.z=3;MV.overlayKey='';
  renderTop();renderSide();UI.dirtyLog=true;
}
// ---------- 살림 내역: 달마다 들어오고 나가는 금전·식량 ----------
function budgetOf(n){const N=G.nations[n],inG=[],outG=[],inF=[],outF=[];
  if(N.wander){const bu=bandUpkeep(n);outG.push(['병사 급료',bu.troopG],['인물 급료',bu.offG]);outF.push(['병사 군량',Math.round(foodUse(N.band||{}))],['인물 식량',bu.offF]);}
  else{const regs=regionsOf(n);let tax=0,up=0,eat=0,pop=0;for(const r of regs){tax+=regionIncome(r);up+=payOf(r)*(govSkill(r,'logistics')?.85:1);eat+=eatOf(r);pop+=popFood(r);}
    let mu=0;for(const m of G.marches.filter(x=>x.nation===n))mu+=upkeep(m.troops);
    let sg=0,sf=0,fief=0;for(const o of officersOf(n)){if(o.king)continue;const rk=rankOf(o);if(rk){sg+=rk.gold;sf+=rk.food;}if(o.fief)fief+=o.fief/100;}
    const cc=courtCost(n);inG.push(['세금',tax]);
    outG.push(['군사 급료 (주둔군)',up]);if(mu)outG.push(['출정군 급료',mu]);outG.push(['인물 녹봉',sg]);if(fief)outG.push(['식읍',fief]);if(cc.gold)outG.push(['관리비·대군 유지비',cc.gold]);
    outF.push(['주둔군 군량',eat],['백성 양식',pop],['인물 녹봉 (식량)',sf]);if(cc.food)outF.push(['관리비 (식량)',cc.food]);
    const hv=regs.reduce((a,r)=>a+regionHarvest(r)*(1+(r.harvestMod||0)),0);inF.push([G.month===9||G.month===10?'가을 수확':'밭에서 거둠 (달마다)',hv*harvestShare(G.month)]);N._harvest=hv;}
  const sum=a=>a.reduce((s,x)=>s+x[1],0);const netG=sum(inG)-sum(outG),netF=sum(inF)-sum(outF);
  const toHarvest=N.wander?99:G.month<=9?9-G.month:21-G.month;
  const monG=netG<0?N.gold/-netG:99,monF=netF<0?N.food/-netF:99;
  // 주의(노랑): 3달 안에 바닥 / 위험(빨강): 다음 달에 모자람. 식량은 수확 전까지 버티는지도 본다
  const lvG=netG<0&&N.gold+netG<0?2:netG<0&&monG<3?1:0,lvF=netF<0&&N.food+netF<0?2:netF<0&&(monF<3||(!N.wander&&monF<toHarvest&&monF<5))?1:0;
  return {inG,outG,inF,outF,netG,netF,monG,monF,lvG,lvF,toHarvest,harvest:N._harvest||0};}
const lvCls=l=>l===2?' res-danger':l===1?' res-warn':'';
const lvMark=l=>l===2?'<span class="res-alarm" title="다음 달에 모자랍니다">🚨</span>':l===1?'<span class="res-caution" title="곧 바닥납니다">⚠</span>':'';
function budgetDialog(){const N=G.nations[G.player],b=budgetOf(G.player);const f=v=>fmt(Math.round(v));
  const rows=(a,sign,cls)=>a.filter(x=>x[1]>0).map(x=>`<tr><td>${x[0]}</td><td class="num ${cls}">${sign}${f(x[1])}</td></tr>`).join('')||`<tr><td class="muted">없음</td><td></td></tr>`;
  const mon=m=>m>=99?'줄지 않음':m<1?'<b class="red">한 달도 못 버팀</b>':`약 <b>${m.toFixed(1)}</b>달`;
  const box=(t,ic,have,ins,outs,net,m,lv,extra)=>`<div class="bud${lvCls(lv)}"><h4>${ic} ${t} ${lvMark(lv)}</h4><div class="small">지금 <b style="font-size:17px">${f(have)}</b></div>
    <table class="bud-t"><tbody><tr><th colspan="2">들어옴</th></tr>${rows(ins,'+','green')}<tr><th colspan="2">나감</th></tr>${rows(outs,'−','red')}
    <tr class="bud-net"><td>매달 남는 양</td><td class="num ${net<0?'red':'green'}">${net<0?'−':'+'}${f(Math.abs(net))}</td></tr></tbody></table>
    <div class="small">버틸 수 있는 기간: ${mon(m)}${extra||''}</div></div>`;
  const tips=[];if(b.lvG)tips.push(N.wander?'호족·상단의 의뢰(관청)로 금전을 벌거나 병사·인물 수를 줄이세요.':'세율을 올리거나(관청), 시장에서 식량을 팔아 금전을 마련하거나, 병력·인물을 줄이세요.');
  if(b.lvF)tips.push(N.wander?'시장에서 군량을 사거나 의뢰로 식량을 받으세요. 굶으면 병사가 흩어집니다.':'시장에서 금전으로 식량을 사거나, 이웃 나라와 교역하거나, 수확(9·10월)까지 병력을 줄이세요.');
  modal(`<h2>📒 살림 내역 — 달마다 들고 나는 것</h2><p class="small muted">지금 상태로 한 달이 지나면 어떻게 되는지 어림한 값입니다${N.wander?'':' (나라 전체 · 고을 창고를 합친 값)'}.</p>
    <div class="det-cols">${box('금전','💰',N.gold,b.inG,b.outG,b.netG,b.monG,b.lvG)}${box('식량','🌾',N.food,b.inF,b.outF,b.netF,b.monF,b.lvF,N.wander?'':` · 다음 수확까지 ${b.toHarvest}달 (가을 두 달에 약 ${f(b.harvest*1.2)})`)}</div>
    ${tips.length?`<div class="bud-tip">💡 ${tips.join('<br>💡 ')}${N.wander?`<div style="margin-top:6px"><button class="small" onclick="disbandDialog(null)">🏳 병사 해산하기</button></div>`:'<div class="small muted" style="margin-top:4px">고을 병력은 지도에서 고을을 눌러 주둔군 → 🏳 병사 해산, 또는 병영의 부대 칸에서 해산합니다.</div>'}</div>`:'<div class="bud-tip ok">살림이 넉넉합니다.</div>'}
    <div class="modal-btns"><button class="primary" onclick="closeModal()">닫기</button></div>`);}
// 고을 화면에서는 그 고을 창고(금전·식량)를 크게, 나라 전체는 작게 보인다
function resHTML(local){
  const N=G.nations[G.player];const inc=G.lastIncome;
  const ap=N.ap,apm=apMax(G.player),apN=typeof apNoteHTML==='function'?apNoteHTML():'';const bd=budgetOf(G.player),BT=' onclick="budgetDialog()" title="누르면 달마다 들고 나는 내역을 봅니다"';
  if(N.wander){const b=troopsSum(N.band||{}),mon=foodUse(N.band||{})+officersOf(G.player).length*8,left=mon>0?N.food/mon:99;
    return `<div class="res"><small>${yrT(G.year)}년 ${G.month}월 · ${MONTH_SEASON(G.month)}${apN}</small><b title="이번 달 내가 쓸 수 있는 행동력입니다 (● 남음 · ○ 씀). 인재들은 저마다 행동력이 따로 있습니다">내 행동력 <span class="ap-num">${ap}/${apm}</span> <span class="ap-dots">${'●'.repeat(ap)}${'○'.repeat(Math.max(0,apm-ap))}</span>${apOthersTag()}</b></div>
     <div class="res ico clickable${lvCls(bd.lvG)}"${BT}><i class="ri gold">${cic('gold')}</i><div><small>지닌 금전<span class="rx2"> (매달 ${bd.netG<0?'−':'+'}${fmt(Math.abs(Math.round(bd.netG)))})</span></small><b>${fmt(N.gold)}${lvMark(bd.lvG)}</b></div></div>
     <div class="res ico clickable${lvCls(bd.lvF)}"${BT}><i class="ri food">${cic('food')}</i><div><small>지닌 식량<span class="rx2"> (약 ${bd.monF>=99?'∞':bd.monF.toFixed(1)}달 치)</span></small><b>${fmt(N.food)}${lvMark(bd.lvF)}</b></div></div>
     <div class="res ico"><i class="ri troop">⚔</i><div><small><span class="rx">방랑군 </span>병사</small><b>${fmt(b)}</b></div></div>
     <div class="res ico"><i class="ri men">${cic('talent')}</i><div><small><span class="rx">함께하는 </span>인물</small><b>${officersOf(G.player).length}</b></div></div>
     ${fameResHTML()}`;}
  if(local&&R(local).owner!==G.player)local=null;/* 사신으로 간 남의 고을: 그 나라 창고는 보이지 않는다 */
  if(local){const r=R(local),mon=(popFood(r)+eatOf(r));const left=mon>0?(r.food||0)/mon:99;
    return `<div class="res"><small>${yrT(G.year)}년 ${G.month}월 · ${MONTH_SEASON(G.month)}${apN}</small><b title="이번 달 내가 쓸 수 있는 행동력입니다 (● 남음 · ○ 씀). 인재들은 저마다 행동력이 따로 있습니다">내 행동력 <span class="ap-num">${ap}/${apm}</span> <span class="ap-dots">${'●'.repeat(ap)}${'○'.repeat(Math.max(0,apm-ap))}</span>${apOthersTag()}</b></div>
     ${purseResHTML(r)}${fundResHTML(r)}${(()=>{const fl=regionFlow(r),sg=v=>(v<0?'−':'+')+fmt(Math.abs(Math.round(v)));return `<div class="res ico local clickable${fl.g<0&&(r.gold||0)+fl.g<0?' res-warn':''}" onclick="finDialog(${r.id})" title="${esc(r.displayName)} 다음 달: 세금 +${fmt(Math.round(fl.inc))}${fl.cap?' (도읍이라 모두)':' (8할, 2할은 도읍으로)'} · 병사 급료 −${fmt(Math.round(fl.up))}${fl.fund?' · 도읍 자동 보급: 모자라면 채우고, 창고가 '+WORK_FUND+' 아래면 일할 밑천도 보냄':''}"><i class="ri gold">${cic('gold')}</i><div><small>${esc(r.displayName)} 창고 금전 (매달 ${sg(fl.g)})</small><b>${fmt(r.gold||0)}</b></div></div>`;})()}
     <div class="res ico local"><i class="ri food">${cic('food')}</i><div><small>${esc(r.displayName)} 창고 식량 (약 ${left>=99?'∞':left.toFixed(1)}달 치)</small><b style="color:${left<2?'#f2a99b':left<4?'#ffd36b':''}">${fmt(r.food||0)}</b></div></div>
     <div class="res ico"><i class="ri troop">⚔</i><div><small>이 고을 병력</small><b>${fmt(troopsSum(r.troops))}</b></div></div>
     <div class="res ico dim clickable${lvCls(Math.max(bd.lvG,bd.lvF))}"${BT}><div><small>나라 전체 (눌러서 살림 내역)</small><b class="small">금전 ${fmt(N.gold)}${lvMark(bd.lvG)} · 식량 ${fmt(N.food)}${lvMark(bd.lvF)}</b></div></div>`;}
  return `<div class="res"><small>${yrT(G.year)}년 ${G.month}월 · ${MONTH_SEASON(G.month)}${apN}</small><b title="이번 달 내가 쓸 수 있는 행동력입니다 (● 남음 · ○ 씀). 인재들은 저마다 행동력이 따로 있습니다">내 행동력 <span class="ap-num">${ap}/${apm}</span> <span class="ap-dots">${'●'.repeat(ap)}${'○'.repeat(Math.max(0,apm-ap))}</span>${apOthersTag()}</b></div>
   <div class="res ico clickable${lvCls(bd.lvG)}"${BT}><i class="ri gold">${cic('gold')}</i><div><small>나라 금전<span class="rx2"> (매달 ${bd.netG<0?'−':'+'}${fmt(Math.abs(Math.round(bd.netG)))})</span></small><b>${fmt(N.gold)}${lvMark(bd.lvG)}</b></div></div>
   <div class="res ico clickable${lvCls(bd.lvF)}"${BT}><i class="ri food">${cic('food')}</i><div><small>나라 식량<span class="rx2"> (${bd.monF>=99?'매달 늘어남':'약 '+bd.monF.toFixed(1)+'달 치'})</span></small><b>${fmt(N.food)}${lvMark(bd.lvF)}</b></div></div>
   <div class="res ico"><i class="ri troop">⚔</i><div><small>병력</small><b>${fmt(nationTroops(G.player))}</b></div></div>${meOf()?`<div class="res ico" title="내가 몸에 지닌 금전입니다. 의뢰 사례금과 물건을 판 돈이 여기로 들어옵니다"><i class="ri gold">${cic('gold')}</i><div><small>내가 지닌 돈</small><b>${fmt(pkOf())}</b></div></div>`:''}<div class="res ico t2"><i class="ri silk">🧵</i><div><small>비단</small><b>${fmt(N.silk||0)}</b></div></div>
   <div class="res ico t2"><i class="ri land">${cic('townStatus')}</i><div><small>고을</small><b>${regionsOf(G.player).length}</b></div></div>
   <div class="res ico t2"><i class="ri men">${cic('talent')}</i><div><small>인물</small><b>${officersOf(G.player).length}</b></div></div>${fameResHTML()}`;
}
function fameResHTML(){const me=meOf();if(!me)return '';const f=fameOf(me),t=fameTier(f);return `<div class="res ico fame-res" onclick="fameDialog()" title="명성: 누르면 등급과 득을 봅니다"><i class="ri land">${t.icon}</i><div><small>명성<span class="rx"> · ${t.name}</span></small><b>${f}</b></div></div>`;}
function fameDialog(){const me=meOf();modal(`<h2>📣 ${esc(me.name)}의 명성</h2>${fameHTML(me)}<div class="modal-btns"><button onclick="closeModal()">닫기</button></div>`);}
// 지도 색 설명: 보기마다 무슨 색이 무엇인지
function mapModeSet(k){MV.mode=k;MV.overlayKey='';$('map-mode').value=k;renderLegend();}
// 나라 이름 옆: 우리는 그대로, 다른 나라는 첩보·내통으로 안 것만
const lgNat=n=>`<a class="lg-nat" onclick="nationFocus('${n}')" title="누르면 지도에서 어디인지 보여 줍니다">${esc(n)}</a>`;
function lgKnown(n){if(n===G.player)return `<span class="muted">${regionsOf(n).length}곳</span>`;if(n==='중립')return '<span class="muted">주인 없는 땅</span>';
  const i=nationIntelOf(n);if(!i)return '<span class="muted" title="첩보를 보내면 고을 수와 병력을 알 수 있습니다">?</span>';
  return `<span class="lg-kn" title="${i.traitor?'내통자 보고':i.age?i.age+'달 전 첩보':'이번 달 첩보'}">${i.regs==null?'':i.regs+'곳 · '}${fmt(i.troops||0)}명 <small>${i.traitor?'👁 내통':i.age?i.age+'달 전':'이번 달'}</small></span>`;}
// 남의 나라 고을 수·병력: 첩보로 아는 만큼만 (모르면 ?)
const natNo='<span class="muted" title="첩보를 보내면 알 수 있습니다">?</span>';
const natAge=i=>i.traitor?'내통자 보고':i.age?i.age+'달 전 첩보':'이번 달 첩보';
function natKnow(n){const i=nationIntelOf(n);return {i,regs:i&&i.regs!=null?i.regs+'곳':natNo,men:i?fmt(i.troops||0)+'명':natNo,
  line:i?`${i.regs!=null?`고을 ${i.regs}곳 · `:''}병력 ${fmt(i.troops||0)}명 <span class="muted">(${natAge(i)})</span>`:'<span class="muted" title="그 나라 고을에 첩보를 보내면 6달 동안 보입니다">고을·병력 모름 (첩보 필요)</span>'};}
function renderLegend(){
  const el=$('map-legend');if(!el||!G)return;const mode=MV.mode;const pal=(MAP_DEF.modes[mode]||MAP_DEF.modes.faction).palette;
  const sw=(c,t,extra='')=>`<div class="lg ${extra}"><span class="sw" style="background:${c}"></span>${t}</div>`;
  if(UI.lgFold==null){try{UI.lgFold=localStorage.getItem('samguk_lgfold')==='1';}catch(e){UI.lgFold=false;}}
  el.classList.toggle('fold',UI.lgFold);if(UI.lgFold){el.innerHTML='<button class="small lg-open" onclick="legendFold(false)" title="지도 색 설명과 나라 목록을 폅니다">▸ 나라 목록</button>';return;}
  const sy=el.scrollTop;let h='';
  h+=`<div class="lg-tabs">${[['faction','나라별 색'],['ally','동맹별'],['relation','외교 관계'],['terrain','지형'],['economy','경제'],['military','군사']].map(([k,n])=>`<button class="small${mode===k?' on':''}" onclick="mapModeSet('${k}')">${n}</button>`).join('')}</div><button class="lg-fold" onclick="legendFold(true)" title="이 창을 접습니다">◂ 접기</button>`;
  if(mode==='relation'){const L=NATION_IDS.filter(n=>n!==G.player&&n!=='중립'&&G.nations[n]&&G.nations[n].alive&&regionsOf(n).length).map(n=>({n,k:relKind(n),v:Math.round(G.nations[n].relations[G.player]||0)}));
    h+=`<h5>우리와의 관계</h5>`+sw(REL_KIND.me[1],`${lgNat(G.player)} <span class="muted">우리</span>`,'me');for(const k in REL_KIND){const M=L.filter(x=>x.k===k).sort((a,b)=>b.v-a.v);if(M.length)h+=`<div class="lg-rk" style="color:${REL_KIND[k][2]}">${REL_KIND[k][0]}</div>`+M.map(x=>sw(REL_KIND[k][1],`${lgNat(x.n)} <span class="muted">${x.v>0?'+':''}${x.v}</span>`)).join('');}if(G.regions.some(r=>relKind(r.owner)==='none'))h+=sw(REL_KIND.none[1],'빈 땅');}
  else if(mode==='ally')h+=allyLegend(sw);
  else if(mode==='faction'){h+=`<h5>나라별 색</h5>`+NATION_IDS.filter(n=>G.nations[n].alive||regionsOf(n).length).map(n=>sw(natCol(n),`${lgNat(n)} ${lgKnown(n)}${n===G.player?' ← 우리':''}`,n===G.player?'me':'')).join('')+'<div class="lg-n muted">? = 첩보를 보내면 6달 동안 보임</div>';}
  else{const title={terrain:'지형·생활권',economy:'경제·자원',military:'군사·방어'}[mode];h+=`<h5>${title}</h5>`+Object.entries(pal).map(([k,c])=>sw(c,k+(mode==='military'?{'요새':' — 성곽·산성','변방':' — 국경 초소','주둔지':' — 군대가 머무는 곳','일반':' — 보통 고을'}[k]||'':''))).join('');}
  if(UI.lgKey==null)UI.lgKey=innerHeight>=860;/* 낮은 화면에서는 기호 설명을 접어 둔다 */
  h+=`<details class="lg-key"${UI.lgKey?' open':''} ontoggle="UI.lgKey=this.open"><summary>기호 설명</summary><div class="lg"><span style="color:#ffd54a">★</span> 도읍 · <span style="color:#ffd54a">⚑ 나</span> 내 위치</div>${myPost()?`<div class="lg"><span style="color:#8fd0ff">⚑</span> 내 부임지 <span class="muted">${esc(R(myPost()).displayName)}</span></div>`:''}
    <div class="lg"><span class="sw" style="background:#ffd54a;opacity:.5"></span>내 관할 (명령할 수 있는 고을)</div><div class="lg"><span style="color:#ff5b4f">➜</span> 다가오는 적군</div><div class="lg"><span style="color:#ffad4a">➜</span> 이웃 나라 출정</div><div class="lg"><span style="color:#c79cff">┅</span> 첩보로 알아낸 출정</div><div class="lg"><span style="color:#9fd6ff">┅</span> 수송대</div>
    <div class="lg-n muted">고을 아래 숫자 = 병력<br>이웃 땅은 대강, 먼 땅은 ?</div></details>`+specLegend();
  el.innerHTML=h;el.scrollTop=sy;
}
function legendFold(v){UI.lgFold=v;try{localStorage.setItem('samguk_lgfold',v?'1':'0');}catch(e){}renderLegend();}
function renderTop(){
  const k=kingOf(G.player),me=meOf();const loc=me&&me.location?R(me.location).displayName:'—';
  for(const bid of ['tb-nation','rg-me']){const t=$(bid);if(!t)continue;t.innerHTML=`${me?portraitHTML(me,40):k?portraitHTML(k,40):''}<div><b class="tb-nat" style="color:${NATIONS[G.player].color}" title="누르면 나라 정보를 봅니다" onclick="event.stopPropagation();closeQuick();nationInfo()">${G.player}</b> <small>${me?`${isKing()?'왕':me.role} ${esc(me.name)} · ${me.location&&typeof hereLocTag==='function'?hereLocTag(me,loc):'⚑ '+esc(loc)}`:k?esc(k.name):''}</small></div>`;
  {const who=me||k;t.classList.toggle('clickable',!!who);t.title=who?'누르면 내 정보를 봅니다':'';t.onclick=who?()=>{closeQuick&&closeQuick();officerDetail(who.id);}:null;}}
  $('tb-res').innerHTML=resHTML();
  if(UI.screen==='region')$('rg-res').innerHTML=resHTML(UI.region);
}
function renderLog(){
  if(!UI.dirtyLog||!G)return;UI.dirtyLog=false;
  $('logbar').innerHTML=G.log.slice(0,40).map(l=>`<div class="log-${l.kind}"><span class="t">${logT(l.t)}</span>${esc(fixJosa(l.s))}</div>`).join('');
}
function renderSide(){
  if(!G)return;const side=$('side');const id=MV.sel;
  let h='';
  // 다가오는 적군은 맨 위에 크게: 원군을 보내 막는다
  const th=G.marches.filter(m=>m.nation!==G.player&&R(m.to).owner===G.player);
  if(th.length)h+=`<div class="card threat"><h3>⚔ 다가오는 적군</h3>${isKing()||ruleDomain().size?'<div class="small" style="margin:0 0 6px;color:#f2c0b4">막으려면 원군을 보내세요</div>':''}${th.map(m=>`<div class="orow th-row"><span><b style="color:${NATIONS[m.nation].color}">${m.nation}</b> 약 ${fmt(Math.round(troopsSum(m.troops)/500)*500||troopsSum(m.troops))}명${gearSum(m.gear)?' · 병기':''}<br>${esc(R(m.via&&m.via.length?m.via[m.via.length-1]:m.from).displayName)} → <a href="#" onclick="MV.sel=${m.to};mapFocus(${m.to});renderSide();return false"><b>${esc(R(m.to).displayName)}</b></a> <span class="small ${m.delay>0?'muted':'red'}">(${mWhenT(m)})</span><br><span class="small muted">지키는 병력 ${fmt(troopsSum(R(m.to).troops))}명</span></span><span class="th-btns">${aidBtnHTML(m.to)}${isKing()&&allyDefCands(m.to,m.nation).length?`<button class="small" onclick="allyAidDialog(null,${m.to},'${m.nation}')" title="동맹국에 이 고을을 함께 지켜 달라고 청합니다">🤝 동맹 원군</button>`:''}${R(m.to).allyG?`<span class="small" style="color:#9fe0b4">🤝 ${Object.keys(R(m.to).allyG).join('·')} 원군이 지키는 중</span>`:''}${defendBtnHTML(m)}</span></div>`).join('')}<div class="small muted">${guardNote()}</div></div>`;
  if(id){const r=R(id),d=MAP_DEF.regions[id-1];const mine=r.owner===G.player;const N=G.nations[r.owner];
    const gov=r.governor?OFF(r.governor):null;const cap=N&&N.capital===id;
    const tr=treaty(G.player,r.owner);
    h+=`<div class="card sd-town"><h3><span style="color:${NATIONS[r.owner].color}">●</span>${esc(r.displayName)}${cap?'<span class="tag gold">도읍</span>':''}</h3>
      <div class="small muted">${r.owner}${r.owner!==G.player&&tr?` · ${tr}`:''} · ${r.terrain} · ${r.nodeType}${r.displayName!==r.originalName?` · 옛 이름 ${esc(r.originalName)}`:''}${r.modernName?` · 지금의 ${r.modernName}`:''}</div>
      <div class="small" style="margin-top:4px">${TERRAIN_INFO[r.terrain].desc}</div>`;
    if(r.calamity)h+=`<div class="intel" style="border-color:#e0634e"><b>${CALAMITY[r.calamity.k].ico} ${CALAMITY[r.calamity.k].name}</b> <span class="small muted">${r.calamity.until-G.turn>0?r.calamity.until-G.turn+'달 남음':'곧 걷힘'}</span>${mine?' — 곡물창고에서 구휼하고, 역병은 의원에서 치료하세요.':''}</div>`;
    h+=survSideHTML(id);
    if(!mine)h+=intelHTML(id)+infilHTML(id);
    h+=regionPeopleHTML(id,mine);
    if(mine){
      h+=`<div class="kv"><span>인구</span><span>${fmt(r.pop)} (${STAGES[stageOf(r.pop)].name})</span><span>경제</span><span>${r.economy}</span>${specOf(r).length?`<span>특색</span><span class="tip-w">${specHTML(r)}</span>`:''}${cfTag(r)?`<span>도읍의 기틀</span><span class="tip-w">${cfTag(r)}</span>`:''}`;
      if(mine)h+=`<span>태수</span><span>${gov?esc(gov.name):'없음'}</span><span>수입</span><span>매달 약 ${fmt(regionIncome(r))} 금전</span><span>창고</span><span>식량 ${fmt(r.food||0)} · 금전 ${fmt(r.gold||0)}</span><span>월간 식량 수지</span><span title="이달 예상 수확량 − 백성 양식 − 군량. 가을(9·10월)에 크게 늘어납니다">${(v=>`${v<0?'−':'+'}${fmt(Math.abs(v))}`)(foodNet(r))}</span>`;
      h+=`</div>`;
      if(mine)h+=neglectNote(r)+fold('sd-meter',`📈 고을 현황 <span class="fold-sum">농업 ${Math.round(r.agri)} · 상업 ${Math.round(r.comm)}</span>`,meter('농업',r.agri,agriCap(r))+meter('상업',r.comm,commCap(r))+meter('성벽',r.wall,100,'#b9a58a')+meter('방어도',defenseOf(r),100,'#d08a5a')+meter('민심',r.loyalty,100,r.loyalty<30?'#e0634e':'#8fd16a')+meter('치안',r.order)+meter('훈련도',r.train,100,'#7fa6d9'));
      else h+=meter('성벽',r.wall,100,'#b9a58a');
    }
    if(mine)h+=fold('sd-troop',`⚔ 주둔군 <b class="tr-big">${fmt(troopsSum(r.troops))}<small>명</small></b>`,troopsHTML(r.troops)+(troopsSum(r.troops)&&canCmdSquad(id)?`<button class="small" style="margin-top:4px" onclick="disbandDialog(${id})">🏳 병사 해산</button>`:''),false);
    if(mine&&gearSum(r.gear))h+=`<div class="small" style="margin-top:4px"><b>병기·함선</b> ${gearText(r.gear)}</div>`;
    if(mine){const offs=officersOf(G.player).filter(o=>o.location===id);
      h+=fold('sd-offs',`🧑 체류 인물 <span class="fold-sum">${offs.length}명${rnSum(id)}</span>`,`<div class="olist">${offs.map(o=>`<div class="orow clickable" onclick="quickMeet(${o.id},event)" title="눌러서 대화·선물·가르침">${portraitHTML(o,34)}<div>${offName(o)}<div class="muted">${o.role} · 통${o.stats.lead} 무${o.stats.war} 지${o.stats.int} 정${o.stats.pol} 매${o.stats.cha}</div></div></div>`).join('')+rnRows(id,34)||'<div class="muted small">체류 인물 없음</div>'}</div>`,offs.length<=4);
      const here=canManage(id);const gvO=gov;const govDom=gvO&&!gvO.king?domainOf(gvO).size:0;
      if(gvO&&govDom>1)h+=`<div class="small" style="margin-top:2px">태수 <b>${esc(gvO.name)}</b>${rankOf(gvO)?' · '+rankOf(gvO).name:''}${govDom>1?' · 관할 '+govDom+'곳':''}</div>`;
      h+=`<div class="small" style="margin-top:4px">${here?`<b style="color:#ffe9a8">★ ${id===myRegionId()?'현재 거점':'내 관할'} · ${ruleDomain().has(id)?'직접 통치':gov?(gov.king?'왕 ':'태수 ')+esc(gov.name)+' 휘하':'체류 중'}</b>`:`고을 방침: ${r.policy==='manual'?'맡기지 않음':POLICIES[r.policy||'balance']}`}</div>`;
      {const tt=th.filter(m=>m.to===id);if(tt.length)h+=`<div class="intel" style="border-color:#e0634e"><b class="red">⚠ 적군 ${fmt(tt.reduce((a,m)=>a+troopsSum(m.troops),0))}명이 이 고을을 노립니다</b> <span class="small muted">(${tt[0].delay>0?tt[0].delay+'달 뒤':'이번 달 말'})</span>${reinforceSrc(id).length?`<div class="btnrow">${aidBtnHTML(id)}</div>`:""}</div>`;}
      h+=`<div class="btnrow">${here?`<button class="primary" onclick="UI._care=${id};UI.openRegion(${id})">${uic('governmentOffice')} 고을로 들어가기</button>`:''}${canCommand(id)?`<button onclick="marchDialog(${id})">${uic('cmMarch')} 출정</button><button onclick="transferDialog(${id})">${uic('cmMove')} 수송</button>`:''}${!here?`<button onclick="goThere(${id})">이곳으로 가기</button>`:''}${id===myRegionId()&&(isKing()||ruleDomain().size)?`<button onclick="orderBoard({rid:${id}})" title="인재에게 상시 임무 또는 특별 임무를 부여합니다">📋 임무 부여</button>`:isKing()&&id!==myRegionId()?`<button onclick="delegPolicyModal(${id})" title="태수가 일을 맡기는 기준을 바꿉니다">🏯 고을 방침 <small>${polIc(r)}</small></button>`:''}</div>`;}
    else{
      const src=marchSources(id);
      if(src.length)h+=`<div class="btnrow">${src.slice(0,3).map(x=>`<button onclick="marchDialog(${x.r.id},${id})">${esc(x.r.displayName)}에서${x.rt.hops?` (${x.rt.hops}달)`:''}</button>`).join('')}<button class="primary" onclick="pickMarchSource(${id})">🗺 출발할 고을을 지도에서 고르기</button></div>`;
      if(typeof raidButton==='function')h+=raidButton(id);
      else h+=`<div class="small muted" style="margin-top:6px">우리 땅을 지나 닿을 수 없거나, 보낼 병력이 없습니다.</div>`;
    }
    if(mine)h+=bandCardHTML(id);
    if(typeof isWander==='function'&&isWander())h+=wTravelHTML(id)+wJoinHint(id);
    h+=`</div>`;
  }
  // 주변 다른 나라 군대의 움직임
  const seenM=G.marches.filter(m=>m.nation!==G.player&&R(m.to).owner!==G.player&&seenMarch(m));
  if(seenM.length)h+=`<div class="card">${fold('sd-moves',`👁 다른 나라 군대 움직임 <span class="fold-sum">${seenM.length}건</span>`,seenM.map(m=>`<div class="small" style="margin:2px 0"><b style="color:${NATIONS[m.nation].color}">${m.nation}</b> ${esc(R(m.via?m.via[m.via.length-1]:m.from).displayName)} → <b>${esc(R(m.to).displayName)}</b> <span class="muted">(${R(m.to).owner}) 약 ${fmt(Math.round(troopsSum(m.troops)/500)*500||troopsSum(m.troops))}명 · ${mWhenT(m)}${seenMarch(m)==='spy'?' · 첩보':''}</span></div>`).join('')+'<div class="small muted">우리 땅 가까이는 저절로 보이고, 먼 곳은 그 나라에 첩보를 넣어야 보입니다.</div>')}</div>`;

  // 우리 출정·수송
  const ms=G.marches.filter(m=>m.nation===G.player);
  if(ms.length)h+=`<div class="card"><h3>출정군 현황</h3>${ms.map(m=>`<div class="orow" style="justify-content:space-between"><span>${esc(R(m.from).displayName)} → <b>${esc(R(m.to).displayName)}</b> ${fmt(troopsSum(m.troops))}명 <span class="small muted">${m.delay>0?m.delay+'달 뒤 도착':mHold(m)?'⏳ 본부대를 기다리는 중':'이달 말 교전 예정'}</span>${(()=>{const mo=supplyMonths(m.food||0,m.troops);return `<br><span class="small" style="color:${!m.food?'#f2a99b':mo<1.5?'#ffd36b':'#9fd68a'}">🌾 군량 ${fmt(m.food||0)} (약 ${mo.toFixed(1)}달)${m.hungry?' · 굶주림!':''}</span>`;})()}</span>${holdBtnHTML(m)}${canRecall(m)?`<button class="small" onclick="marchRecallUI(${m.id})">${m.turn===G.turn?'취소':'↩ 회군'}</button>`:''}</div>`).join('')}</div>`;
  const cv=(G.convoys||[]).filter(c=>c.nation===G.player);
  if(cv.length)h+=`<div class="card"><h3>이동 중인 인물·수송대·원군</h3>${cv.map(c=>`<div class="orow" style="justify-content:space-between"><span class="small">${c.back?'↩ ':c.aid?'🛡 ':''}${esc(R(c.from).displayName)} → <b>${esc(R(c.to).displayName)}</b> · ${c.aid?aidWhen(c.eta):c.eta+'달 뒤 도착'} · ${[troopsSum(c.cargo.troops)?'병력 '+fmt(troopsSum(c.cargo.troops)):'',c.cargo.food?'식량 '+fmt(c.cargo.food):'',c.cargo.gold?'금전 '+fmt(c.cargo.gold):'',c.cargo.pop?'백성 '+fmt(c.cargo.pop):'',c.officers.length?c.officers.map(i=>OFF(i)?OFF(i).name:'').join('·'):''].filter(Boolean).join(', ')}</span>${!c.back&&canStopTrip(c)?`<button class="small" onclick="tripCancelUI(${c.id})">취소</button>`:''}</div>`).join('')}</div>`;
  // 나라 개요 (방랑군이면 방랑군 지휘판)
  const N=G.nations[G.player];
  if(N.wander){h+=wanderHTML();side.innerHTML=h;wanderBind(side);return;}
  {const sr=MV.sel&&R(MV.sel),on=sr&&sr.owner;if(on&&on!==G.player)h+=sideDiploHTML(on);}/* 국정 현황은 「요약」에 늘 보인다 */
  h+=`<div class="card"><h3>${G.player} 국정 현황</h3><div class="kv"><span>세율</span><span>${taxPct(N.tax||1)}% (${taxName(N.tax||1)})</span><span>도읍</span><span>${esc(R(N.capital).displayName)}</span><span>외교 관계</span><span>${Object.entries(N.treaties).map(([k,t])=>`${k} ${t.type}`).join(', ')||'없음'}</span></div>
    <div class="small muted" style="margin-top:6px">${G.unified?'천하 통일을 이루었습니다':`승리 조건 · 천하 통일<br>남은 나라 <b>${rivalsLeft().length}곳</b>: ${rivalsLeft().map(esc).join(' · ')||'없음'}${(v=>v.length?`<br>우리 속국 ${v.length}곳: ${v.map(esc).join(' · ')}`:'')([...new Set(G.regions.map(r=>r.owner))].filter(n=>n&&n!==G.player&&n!=='중립'&&servesUs(n)))}`} · 우리 고을 ${regionsOf(G.player).length}/${G.regions.length}</div></div>`;
  side.innerHTML=h;renderLegend();MV.domain=[...myDomain()];
}
function cancelMarchUI(id){const m=G.marches.find(x=>x.id===id);if(m){cancelMarch(m);toast('출정을 취소했습니다');refreshAll();}}
// 전략 지도에서 ESC: 내가 있는 고을 화면으로. 떠 있는 것을 닫는 ESC였으면(고을 고르기·작은 창) 그것만 닫는다
addEventListener('keydown',e=>{if(e.code==='Escape')UI._escUsed=!!(UI.mapPick||$('quick-meet')||$('ppl-pop')||$('modal')&&!$('modal').hidden||$('cmd-pop')||$('busy')&&!$('busy').hidden);},true);
function escHome(){const me=G&&!G.over&&meOf();if(!me)return;if(me.travel||me.marching||!me.location){toast(me.marching?'출정 중이라 들어갈 고을이 없습니다':'길을 가는 중이라 들어갈 고을이 없습니다');return;}UI.openRegion(me.location);}
function refreshAll(){btWarm();renderTop();renderSide();UI.dirtyLog=true;if(UI.screen==='region')renderRegion();apSpentCheck();stuckCheck();orderBar();}
// 부하인 나에게 내려온 명령: 화면 오른쪽 위에 늘 보인다
function orderBar(){let b=$('order-bar');const od=G&&!G.over&&G.order&&(UI.screen==='strategy'||UI.screen==='region')?G.order:null;if(!od){if(b)b.remove();return;}
  if(!b){b=document.createElement('div');b.id='order-bar';document.body.appendChild(b);b.onclick=()=>orderDialog();}
  const K=ORDER_KINDS[od.kind],by=OFF(od.by),got=Math.max(0,orderVal(od)-od.start),left=od.until-G.turn,done=got>=od.goal;
  b.className=done?'done':left<=1?'late':'';b.innerHTML=`<b>📜 ${by?esc(by.name):''}의 명령</b> ${esc(R(od.rid).displayName)} ${K.name} ${od.key==='troops'?fmt(Math.round(got))+'/'+fmt(od.goal)+'명':'+'+(Math.round(got*10)/10)+'/'+od.goal} <span class="ob-bar"><i style="width:${Math.min(100,got/od.goal*100)}%"></i></span>${done?'<span class="ob-ok">✓ 해냄 — 달이 바뀌면 보고</span>':`<span class="small">${left<=0?'이번 달까지':left+'달 남음'}</span>`}`;}
function orderDialog(){const od=G.order;if(!od)return;const K=ORDER_KINDS[od.kind],by=OFF(od.by),got=Math.max(0,orderVal(od)-od.start);
  ask('📜 받은 명령',`<div class="nd-head">${by?portraitHTML(by,56):''}<div><b>${by?esc(by.name):''}</b>${by&&by.king?' (왕)':' (태수)'}의 명령</div></div><p><b>${esc(R(od.rid).displayName)}</b>의 ${K.name}${od.key==='troops'?'를':'을'} ${od.key==='troops'?fmt(od.goal)+'명 늘려라':'+'+od.goal+' 올려라'} — 지금 ${od.key==='troops'?fmt(Math.round(got))+'명':'+'+(Math.round(got*10)/10)}</p><p class="small muted">하는 법: ${K.how} · 기한 ${Math.max(0,od.until-G.turn)}달 남음. 해내면 공적 +3·명성·왕의 신임이 오르고, 못 하면 신임이 떨어집니다.</p>`,[{label:'확인',value:1,cls:'primary'}]);}
// 달이 바뀔 때 받은 명령·결과 알림
async function orderFlow(){const list=(G.orderNews||[]).splice(0);for(const n of list){const by=OFF(n.by);if(n.kind==='new'&&n.od){await orderAccept(n);continue;}
  await ask(n.kind==='late'?'📜 기한 초과':n.kind==='new'?'📜 왕의 명령':n.kind==='done'?'📜 명령 완료':'📜 명령 실패',n.d?orderResHTML(n,by):`<div class="nd-head">${by?portraitHTML(by,56):''}<div class="od-msg">${esc(n.msg)}</div></div>${n.kind==='new'?`<p class="small muted">하는 법: ${ORDER_KINDS[n.od.kind].how} · 화면 위쪽 「📜 명령」에서 진행을 볼 수 있습니다. 해내면 공적·명성·신임이 오릅니다.</p>`:''}`,[{label:'확인',value:1,cls:'primary'}]);}if(list.length)refreshAll();}
// ---------- 움직일 수 없는 방랑군: 몇 초 뒤 저절로 다음 달로 ----------
function stuckCheck(){const bar=$('stuck-bar');const why=G&&!G.over&&UI.screen==='strategy'?wStuck():'';
  if(!why||UI.stuckOff===G.turn){if(bar)bar.remove();clearInterval(UI.stuckT);UI.stuckT=null;return;}
  if(bar&&bar.dataset.turn==G.turn)return;if(bar)bar.remove();clearInterval(UI.stuckT);
  const b=document.createElement('div');b.id='stuck-bar';b.dataset.turn=G.turn;const me=meOf(),cap=me&&me.status==='captive';
  b.innerHTML=`<div class="sb-why">${esc(why)}</div><div class="sb-sub">할 수 있는 일이 없어 <b id="sb-n">5</b>초 뒤 다음 달로 넘어갑니다.</div><div class="sb-btns">${!cap&&me&&me.travel&&myTripOn()?'<button onclick="myTripCancel()">✖ 가던 길 멈추기</button>':''}${cap?`<button class="primary" onclick="ransomUI()">💰 몸값 내기 (${fmt(ransomCost(me))}금)</button>`:''}<button onclick="UI.stuckOff=G.turn;stuckCheck()">멈추기</button><button class="primary" onclick="stuckGo()">지금 넘기기 ▶</button></div>`;
  document.body.appendChild(b);let n=5;UI.stuckT=setInterval(()=>{if(!$('stuck-bar')){clearInterval(UI.stuckT);return;}if(!$('modal').hidden||UI.screen!=='strategy')return;n--;const e=$('sb-n');if(e)e.textContent=n;if(n<=0)stuckGo();},1000);}
function stuckGo(){clearInterval(UI.stuckT);UI.stuckT=null;const b=$('stuck-bar');if(b)b.remove();endTurnFlow();}
function ransomUI(){const r=payRansom();toast(r.msg,4000);resSfx(r,'gift');if(r.ok){const b=$('stuck-bar');if(b)b.remove();}refreshAll();}
// 방랑군 판 위쪽: 왜 못 움직이는지, 무엇을 할 수 있는지
function stuckCardHTML(me){const why=stuckWhy(me);if(!why)return '';const cap=me.status==='captive',N=G.nations[G.player];
  let s=`<div class="stuck-card"><b>${esc(why)}</b>`;
  if(cap)s+=`<p class="small">갇혀 있는 동안은 아무 일도 할 수 없습니다. 상대가 달마다 <b>풀어 주기·등용 제안·처형</b> 가운데 하나를 정합니다. 몸값을 내면 바로 풀려날 수 있습니다 (호족은 늘 받고, 나라는 사이가 좋을수록 잘 받음).</p><button class="primary" ${me.ransomT===G.turn?'disabled':''} onclick="ransomUI()">💰 몸값 내고 풀려나기 · 금전 <span class="${N.gold<ransomCost(me)?'cost-lack':''}">${fmt(ransomCost(me))}</span></button>`;
  else if(me.travel)s+=`<p class="small">길 위에서는 다른 일을 할 수 없습니다. 다음 달로 넘기면 계속 갑니다.</p>${myTripOn()?'<button onclick="myTripCancel()">✖ 가던 길 멈추기</button>':''}`;
  else if(me.injured>0)s+=`<p class="small">다 나을 때까지 행동력을 쓰는 일은 할 수 없습니다. 의원에서 치료하면 빨리 낫습니다 (나라에 속했을 때).</p>`;
  return s+'</div>';}
// 방랑군: 지도에서 고른 고을로 가기
function wJoinHTML(id){const r=R(id),by=r.owner,me=meOf();if(!me||!realNation(by)||!kingOf(by))return '';const why=wJoinCheck(by),rk=wJoinRank(by),p=wJoinOdds(by),N=G.nations[G.player];
  return `<div class="w-join"><h4>🏯 ${esc(by)}에 합류 청하기</h4><div class="small">왕 ${esc(kingOf(by).name)} · 받아 줄 듯 <b>${Math.round(p*100)}%</b> · 받으면 <b>${esc(rk.name)}</b>의 ${me.role==='책사'?'책사':'장수'}</div>
    <div class="small muted">무리 ${fmt(troopsSum(N.band||{}))}명과 금전·식량을 바치고 동료와 함께 ${esc(by)}의 신하가 됩니다. 방랑군은 끝나고, 그 나라 장수로 공을 쌓아 갑니다. 명성·능력이 높고 그 나라가 싸움 중일수록 잘 받아 줍니다.</div>
    <button class="primary" ${why?'disabled':''} onclick="wJoinUI('${by}')">🙇 ${esc(by)}에 임관을 청한다 (행동력 1)</button>${why?`<div class="small red">${esc(why)}</div>`:''}</div>`;}
// 지도에서 고른 고을: 합류는 관청에서 한다는 안내 (내가 있는 고을이면 관청으로 바로 가는 단추)
function wJoinHint(id){const r=R(id),by=r.owner,me=meOf();if(!me||!realNation(by)||!kingOf(by))return '';const here=me.location===id&&!me.travel;
  return `<div class="w-join hint"><span class="small">🏯 <b>${esc(by)}</b>에 임관하려면 ${esc(by)}의 고을에 들어가 <b>관청</b>에서 청합니다 <span class="muted">(지금 받아 줄 듯 ${Math.round(wJoinOdds(by)*100)}%)</span></span>${here?` <button class="small primary" onclick="goVisit('office')">🏛 관청으로 가기</button>`:''}</div>`;}
async function wJoinUI(by){const rk=wJoinRank(by);const v=await ask(`🏯 ${by}에 합류`,`<p>${esc(kingOf(by).name)}에게 찾아가 무리를 이끌고 ${esc(by)}에 몸을 맡기겠다고 청합니다.</p><p class="small muted">받아들여지면 <b>${esc(rk.name)}</b> 관등으로 그 나라 장수가 되고, 방랑군은 끝납니다 (무리·금전·식량은 그 고을로). 거절당하면 6달 동안 다시 청할 수 없습니다.</p>`,[{label:'그만두기',value:0},{label:'청한다',value:1,cls:'primary'}]);if(!v)return;
  const r=wAskJoin(by);if(r.joined){sfx('fanfare');await ask('🏯 새 주군',`<p>${esc(r.msg)}</p><p class="small muted">이제 왕에게 건의하며 공을 쌓아 관등을 올리세요.</p>`,[{label:'확인',value:1,cls:'primary'}]);enterStrategy();}else{toast(r.msg,3500);logMsg(r.msg,'war');}refreshAll();}
function wTravelHTML(id){const me=meOf();if(!me||!me.location||id===me.location)return '';const pl=wTripPlan(id);if(!pl)return '';const N=G.nations[G.player],why=wCheck();
  return `<div class="w-travel"><button class="primary" ${why?'disabled':''} onclick="wDo(()=>wTravel(${id}))">🚶 ${esc(R(id).displayName)}(으)로 가기</button>
    <div class="small">${pl.steps===1?'이웃 고을 — 행동력 1, 바로 닿습니다':`${pl.steps}고을 건너 — <b>${pl.months}달</b> 걸립니다 (남은 행동력을 모두 씀, 가는 동안 다른 일 못 함)`} · 식량 <span class="${N.food<pl.food?'cost-lack':''}">${fmt(pl.food)}</span>${why?` · <span class="red">${esc(why)}</span>`:''}</div></div>`;}
// 우리 고을의 떠돌이 무리
function bandCardHTML(id){const bs=bandsAt(id,G.player),hired=(G.bands||[]).filter(b=>b.hiredBy===G.player&&b.region===id);if(!bs.length&&!hired.length)return '';const r=R(id),N=G.nations[G.player];
  return `<div class="band-card"><h4>🏕 수상한 무리</h4>${bs.map(b=>{const c=mercCost(b);return `<div class="band-row"><div><b>${esc(b.name)}</b> <span class="small muted">약 ${fmt(Math.round(bandMen(b)/50)*50)}명 · 훈련 ${b.train}${b.mood>50?' · <span class="red">거칠어짐</span>':''}</span></div>
    <div class="band-acts"><button class="small" ${N.ap<=0?'disabled':''} onclick="bandExpelUI(${b.id})" title="행동력 1 · 성공 ${Math.round(bandExpelOdds(b)*100)}% · 실패하면 행패">🚪 추방 <span class="small muted">${Math.round(bandExpelOdds(b)*100)}%</span></button><button class="small" ${N.ap<=0?'disabled':''} onclick="bandCrushUI(${b.id})" title="행동력 1 · 주둔군으로 쳐서 흩어 버림 (이기면 일부가 투항)">⚔ 토벌·해산</button><button class="small primary" ${(r.gold||0)<c?'disabled':''} onclick="bandHireUI(${b.id})" title="${MERC_MONTHS}달 동안 이 고을 수비군에 합류">💰 용병 고용 <span class="small">${fmt(c)}금</span></button></div></div>`;}).join('')}
    ${hired.map(b=>`<div class="small">🤝 용병 <b>${esc(b.name)}</b> ${fmt(troopsSum(b.lent))}명이 수비군에 있음 · ${Math.max(0,b.until-G.turn)}달 남음</div>`).join('')}
    <div class="small muted">내버려 두면 가끔 노략질합니다. 추방은 다른 고을로 쫓아내고, 용병으로 쓰면 그동안 이 고을을 함께 지킵니다.</div></div>`;}
function bandExpelUI(bid){const r=bandExpel(bid);toast(r.msg,3500);logMsg(r.msg,r.ok?'':'war');resSfx(r,'ok');refreshAll();}
function bandHireUI(bid){const r=bandHire(bid);toast(r.msg,3500);if(r.ok)logMsg(r.msg);resSfx(r,'gift');refreshAll();}
async function bandCrushUI(bid){const b=(G.bands||[]).find(x=>x.id===bid),N=G.nations[G.player];if(!b)return;const r=R(b.region);if(N.ap<=0){toast('행동력이 없습니다');return;}
  const me=meOf(),gov=r.governor?OFF(r.governor):null,cmdr=me&&me.location===r.id&&selfAct(me)?me:gov&&gov.status==='active'&&gov.location===r.id?gov:null;const foe=bandFoe(b);
  let direct='auto',offs=cmdr?[cmdr]:[],tr;
  if(cmdr===me){const p=ask(`⚔ 토벌 편성 — ${b.name}`,`<p class="small">내가 직접 병사를 이끌고 무리를 칩니다. 함께 갈 장수와 병력을 고르세요.</p>`+setupFightHTML(r,foe,false,me),[{label:'그만두기',value:'cancel'},{label:'자동으로 치르기',value:'auto'},{label:'⚔ 직접 싸우기',value:'direct',cls:'primary'}]);fsBind(r);direct=await p;if(direct==='cancel'||direct==null)return;
    tr=UI._fs.troops;offs=[me,...UI._fs.offs.map(id=>OFF(id))].filter(Boolean);}
  else{const rc=fightRecommend(r,foe);tr={};for(const k in rc)tr[k]=Math.min((r.troops[k]||0),rc[k]*1.3>>0);}
  const escort=takeEscortT(r,tr);if(!troopsSum(escort)){returnEscort(r,escort);toast('보낼 병사가 없습니다');return;}
  N.ap--;const spec=npcSpec(r,'도적떼',foe,escort,offs);spec.def.moraleWhy=[['떠돌며 싸워 온 무리',0]];const res=await npcFight(spec,direct==='direct');const lost=npcAfter(r,spec,res,escort);if(cmdr===me)for(const o of offs)if(o!==me)coSpend(o);
  if(res.winner==='att'){const join=Math.round(bandMen(b)*.25/10)*10;const ks=unitsOf(G.player);const k=ks.sword?'sword':Object.keys(ks)[0];r.troops[k]=(r.troops[k]||0)+join;b.troops={};G.bands=G.bands.filter(x=>x!==b);r.order=Math.min(100,r.order+5);
    if(me)addFame(me,cmdr===me?3:1,`${b.name}를 흩어 버림`);logMsg(`${r.displayName}: ${b.name}를 쳐서 흩어 버렸다! ${join?`${fmt(join)}명이 투항해 우리 병사가 되었다. `:''}${lost?`(병사 ${fmt(lost)}명 잃음)`:''}`,'big');}
  else{for(const k in b.troops)b.troops[k]=Math.round(b.troops[k]*.85/10)*10;b.mood=Math.min(100,b.mood+30);r.order=Math.max(0,r.order-5);logMsg(`${r.displayName}: ${b.name} 토벌에 실패했다… (병사 ${fmt(lost)}명 잃음, 치안 −5)`,'war');}
  refreshAll();}
// 컴퓨터 나라의 외교 제안: 동맹(같은 적에 맞서) · 조공과 화친
async function diploAskFlow(){const list=(G.pendingDiplo||[]).splice(0);if(!list.length||!G.nations[G.player]||G.nations[G.player].wander)return;
  for(const d of list){if(!realNation(d.from)||treaty(d.from,G.player))continue;const k=kingOf(d.from),ev=envFace(d);
    const head=`<div class="nd-head">${k?portraitHTML(k,56):''}<div><b style="color:${NATIONS[d.from].color}">${esc(d.from)}</b>의 사신이 왔습니다. <span class="small muted">(${esc(d.from)} 병력 ${natKnow(d.from).men} · 관계 ${Math.round(G.nations[G.player].relations[d.from]||0)})</span></div></div>${envFaceHTML(ev)}`;
    const body=d.kind==='ally'?`<p>"${esc(d.against)}의 기세가 날로 커지니, 우리 두 나라가 손을 잡아 함께 막읍시다."</p><p class="small muted">받아들이면 3년 동안 동맹입니다. 서로 치지 않고, 함께 ${esc(d.against)}에 맞섭니다. (${esc(d.against)} 병력 ${natKnow(d.against).men})</p>`
      :`<p>"우리는 대국과 다툴 뜻이 없습니다. ${d.gift?`작은 정성으로 금전 <b>${fmt(d.gift)}</b>을(를) 바치오니, `:''}부디 싸움을 멈춰 주십시오."</p><p class="small muted">받아들이면 1년 동안 정전입니다 (그동안 서로 치지 못함).</p>`;
    const v=await ask(d.kind==='ally'?`🤝 ${d.from}의 동맹 제안`:`🕊 ${d.from}의 화친 요청`,head+body,[...envJailBtn(ev),{label:'거절한다',value:0},{label:d.kind==='ally'?'동맹을 맺는다':d.gift?'조공을 받고 화친한다':'화친한다',value:1,cls:'primary'}]);
    if(v===-1){if(await envJailAsk(ev,d.from)){envJailIn(ev,d.from,d.kind);continue;}list.push(d);continue;}
    if(v){const m=acceptDiplo(d);if(m){logMsg(m,'big');toast(m,3500);}}else{G.nations[d.from].diploT=G.turn+8;G.nations[d.from].relations[G.player]=clampN((G.nations[d.from].relations[G.player]||0)-5,-100,100);logMsg(`${d.from}의 ${d.kind==='ally'?'동맹 제안':'화친 요청'}을 물리쳤다.`);}}
  refreshAll();}
// 나라가 내 방랑군에게: 용병 제안 · 추방 · 해산 요구 · (버티면) 토벌
async function bandAskFlow(){const a=G.pendingBandAsk;if(!a)return;G.pendingBandAsk=null;const N=G.nations[G.player];if(!N||!N.wander)return;const k=kingOf(a.by),r=R(a.rid),men=troopsSum(N.band||{});
  const head=`<div class="nd-head">${k?portraitHTML(k,56):''}<div><b style="color:${NATIONS[a.by].color}">${esc(a.by)}</b>의 관리가 우리 무리를 찾아왔다. <span class="small muted">(${esc(r.displayName)} · 우리 병사 ${fmt(men)}명)</span></div></div>`;
  const fightIt=async()=>{const {sp,foe}=bandCrackSpec(a.by,a.rid);if(!troopsSum(foe)){const m=`${a.by}의 관군이 오지 않았다.`;toast(m);return;}
    const d=await ask(`⚔ ${a.by} 관군이 쳐들어온다`,`<p>관군 약 <b>${fmt(troopsSum(foe))}</b>명 vs 우리 <b>${fmt(men)}</b>명. 지면 쫓겨나고 사로잡힐 수도 있습니다.</p>`,[{label:'자동으로 치르기',value:'auto'},{label:'⚔ 직접 싸우기',value:'direct',cls:'primary'}]);
    const res=await npcFight(sp,d==='direct');const m=bandCrackAfter(a.by,a.rid,sp,res,foe);logMsg(m,'big');await ask('싸움의 끝',`<p>${esc(m)}</p>`,[{label:'확인',value:1,cls:'primary'}]);};
  if(a.kind==='recruit'){const rk=ranksOf(a.by).find(x=>x.id===a.rank)||wJoinRank(a.by);const v=await ask(`🏯 ${a.by}의 등용 제안`,head.replace('관리가 우리 무리를 찾아왔다','사신이 찾아왔다')+`<p>"그대의 이름을 들으신 ${esc(k?k.name:'우리 왕')}께서 그대를 <b>${esc(rk.name)}</b>(으)로 맞고자 하시오. 거느린 무리도 함께 받아들이겠소."</p><p class="small muted">받아들이면 방랑군은 끝나고 동료와 함께 ${esc(a.by)}의 신하가 됩니다. 무리 ${fmt(men)}명과 금전·식량은 그 나라 고을로 들어갑니다.</p>`,[{label:'거절한다',value:0},{label:'받아들인다',value:1,cls:'primary'}]);
    if(v){const m=wJoinNation(a.by,rk.id);sfx('fanfare');toast(m,4000);enterStrategy();}else{N.joinNo=N.joinNo||{};N.joinNo[a.by]=G.turn+4;logMsg(`${a.by}의 등용 제안을 사양했다.`);}refreshAll();return;}
  if(a.kind==='attack'){await ask(`⚔ ${a.by}의 토벌`,head+`<p>"떠나라는 명을 어겼으니 이제 힘으로 몰아내겠다!"</p>`,[{label:'맞서 싸운다',value:1,cls:'primary'}]);await fightIt();refreshAll();return;}
  if(a.kind==='hire'){const v=await ask(`🤝 ${a.by}의 용병 제안`,head+`<p>"그대들의 무용을 들었소. <b>${a.months}달</b> 동안 우리를 위해 싸워 주면 매달 금전 <b>${fmt(a.pay)}</b>을(를) 주겠소."</p><p class="small muted">받아들이면 ${esc(a.by)}와(과) 사이가 좋아지고, 우리가 머무는 그 나라 고을이 공격받으면 우리 무리가 함께 지킵니다 (싸움에서 병사를 잃을 수 있음).</p>`,[{label:'거절한다',value:0},{label:'받아들인다',value:1,cls:'primary'}]);
    const Bn=G.nations[a.by];if(v){N.merc={by:a.by,until:G.turn+a.months,pay:a.pay};Bn.relations[G.player]=clampN((Bn.relations[G.player]||0)+10,-100,100);addFame(meOf(),1,`${a.by}의 용병이 됨`);logMsg(`${a.by}의 용병이 되었다 (${a.months}달 · 매달 금전 ${fmt(a.pay)}).`,'big');}
    else{Bn.relations[G.player]=clampN((Bn.relations[G.player]||0)-3,-100,100);}refreshAll();return;}
  if(a.kind==='expel'){const v=await ask(`🚪 ${a.by}의 추방 명령`,head+`<p>"무장한 무리가 우리 땅에 머무는 것을 허락할 수 없다. 당장 떠나라!"</p><p class="small muted">버티면 다음 달에 관군이 쳐들어옵니다.</p>`,[{label:'버틴다',value:'stay'},{label:'이웃 고을로 떠난다',value:'go',cls:'primary'}]);
    if(v==='go'){const to=wLeave(a.by);logMsg(`${a.by}의 명에 따라 ${R(to).displayName}(으)로 옮겼다.`);}else{N.watch={r:a.rid,n:0,defy:G.turn};const Bn=G.nations[a.by];Bn.relations[G.player]=clampN((Bn.relations[G.player]||0)-15,-100,100);logMsg(`${a.by}의 추방 명령을 무시했다. 관군이 올 것이다.`,'war');}refreshAll();return;}
  if(a.kind==='disband'){const v=await ask(`⚠ ${a.by}의 해산 요구`,head+`<p>"무기를 내려놓고 무리를 흩어라. 그러면 너그럽게 봐주겠다."</p>`,[{label:'맞서 싸운다',value:'fight'},{label:'이웃 고을로 떠난다',value:'go'},{label:'병사 절반을 흩어 보낸다',value:'half',cls:'primary'}]);
    const Bn=G.nations[a.by];if(v==='half'){shave(N.band,Math.round(men/2));Bn.relations[G.player]=clampN((Bn.relations[G.player]||0)+5,-100,100);logMsg(`${a.by}의 요구대로 병사 ${fmt(Math.round(men/2))}명을 흩어 보냈다.`);}
    else if(v==='go'){const to=wLeave(a.by);Bn.relations[G.player]=clampN((Bn.relations[G.player]||0)-5,-100,100);logMsg(`${a.by}의 요구를 피해 ${R(to).displayName}(으)로 옮겼다.`);}
    else await fightIt();refreshAll();}}
// 지도 고을 정보: 그 나라와 우리의 관계 (약조 · 관계 수치)
function relTipHTML(n){if(n===G.player)return '';const B=G.nations[n];if(n==='중립'||!B||!B.alive)return '<div class="mt-rel"><i>관계</i><b>빈 땅 — 어느 나라 땅도 아님</b></div>';
  const v=Math.round(B.relations[G.player]||0),t=treaty(G.player,n),w=v>=50?'매우 좋음':v>20?'좋음':v>=-20?'보통':v>-50?'나쁨':'원수',vc=v>20?'#9fd68a':v<-20?'#ff9a8a':'#ffe9a8',c=t==='동맹'?'#7fe08a':t===VASSAL?'#ffd54a':t?'#8fd0ff':'#ff8a7a',T=t&&G.nations[G.player].treaties[n];
  return `<div class="mt-rel" style="--rc:${c}"><i>${isWander()?'우리 무리와':'우리와'}</i><b>${t?treatyLabel(n)+(t==='정전'?` (${T.until-G.turn}달 남음)`:''):isWander()?'약조 없음':'약조 없음 · 전쟁 가능'}</b><u style="color:${vc}">관계 ${v>0?'+':''}${v} · ${w}</u></div>`;}
UI.mapHover=(id,e)=>{const tip=$('map-tip');if(!id||!e){tip.hidden=true;return;}const r=R(id);
  // 우리 땅은 늘, 다른 나라 땅은 첩보(6달)나 내통이 있을 때만 태수·인재·병력을 보인다
  const it=intelOf(id),d=it.level==='live'||it.level==='report'?it.d:null;
  let more='';if(d){const offs=(d.officers||[]).map(i=>OFF(i)).filter(Boolean),gov=d.gov?OFF(d.gov):null,tr=troopsSum(d.troops);
    const top=offs.filter(o=>o!==gov).sort((a,b)=>(b.stats.lead+b.stats.war+b.stats.int)-(a.stats.lead+a.stats.war+a.stats.int)).slice(0,3);
    more=`<div class="mt-rows"><span>특색</span><b>${specOf(r).map(k=>specIc(k)+SPECS[k].t).join(' · ')||'없음'}</b><span>태수</span><b>${gov?esc(gov.name)+(gov.king?' 👑':''):'없음'}</b><span>인재</span><b>${offs.length}명${top.length?` <small>(${top.map(o=>esc(o.name)).join(', ')}${offs.length-(gov?1:0)>top.length?' 외':''})</small>`:''}</b><span>병력</span><b>${fmt(tr)}명${tr?` <small>${Object.keys(d.troops).filter(k=>d.troops[k]>0).sort((a,b)=>d.troops[b]-d.troops[a]).slice(0,3).map(k=>UT[k].name).join('·')}</small>`:''}</b><span>성벽</span><b>${Math.round(d.wall||0)}</b></div>${it.level==='report'?`<div class="mt-note">🕵 첩보 · ${it.age?it.age+'달 전':'이번 달'}</div>`:it.traitor?'<div class="mt-note">🤝 내통한 태수가 알려 옴</div>':''}`;}
  else more=`<div class="mt-rows"><span>병력</span><b>${troopInfo(r)}</b></div><div class="mt-note muted">${it.level==='rough'?'이웃이라 병력만 대강 보입니다. 태수·인재는 첩보를 보내야 압니다':'첩보를 보내면 태수·인재·병력을 알 수 있습니다'}</div>`;
  const polLine=r.owner===G.player&&isKing()?(r.id===myRegionId()?`<div class="mt-pol">★ 현재 거점 · 직접 통치</div>`:`<div class="mt-pol">${polIc(r)} 고을 방침: <b>${r.policy==='manual'?'맡기지 않음':esc((POLICIES[r.policy||'balance']||'').replace(/^\S+\s/,''))}</b>${UI.mapPick&&UI.mapPick.deleg?' <small>— 누르면 바꿉니다</small>':''}</div>`):'';
  tip.innerHTML=`<b>${esc(r.displayName)}</b> <span style="color:${NATIONS[r.owner].color}">${r.owner}</span><br><span class="muted">${r.terrain} · ${r.economy} · ${r.nodeType}</span>${relTipHTML(r.owner)}${polLine}${more}`;
  const box=$('map').getBoundingClientRect();tip.hidden=false;tip.style.left=Math.min(box.width-tip.offsetWidth-8,e.clientX-box.left+16)+'px';tip.style.top=Math.min(box.height-tip.offsetHeight-8,e.clientY-box.top+14)+'px';};
UI.mapClick=(id)=>{if(!id)return;
  if(UI.mapPick){const o=UI.mapPick;if(!o.valid.has(id)){toast('빛나는 고을 가운데에서 고르세요');return;}if(o.stay){o.onPick(id);return;}UI.mapPick=null;MV.targets=null;MV.targetColor=null;$('pick-banner').hidden=true;o.onPick(id);return;}
  MV.sel=id;renderSide();};
// 지도에서 찍어 고르기: 대화상자를 잠시 닫고, 고를 수 있는 고을을 빛나게 한다
UI.pickOnMap=(opt)=>{
  closeModal();if(UI.screen!=='strategy')enterStrategy();
  opt.valid=new Set(opt.valid);if(!opt.valid.size){toast('고를 수 있는 고을이 없습니다');opt.onCancel&&opt.onCancel();return;}
  UI.mapPick=opt;MV.targets=[...opt.valid];mapShowPicks(MV.targets);MV.targetColor=opt.color||'#ff6b4a';
  const b=$('pick-banner');b.innerHTML=`<span>🗺 <b>${esc(opt.title)}</b> — 빛나는 고을을 누르세요</span><button id="pick-cancel">취소 (Esc)</button>`;b.hidden=false;
  $('pick-cancel').onclick=()=>UI.cancelPick();
};
UI.cancelPick=()=>{const o=UI.mapPick;if(!o)return;UI.mapPick=null;MV.targets=null;MV.targetColor=null;$('pick-banner').hidden=true;o.onCancel&&o.onCancel();};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&UI.mapPick)UI.cancelPick();});
// 적 고을 to를 칠 수 있는 우리 고을들 (가까운 순)
function marchSources(to){return regionsOf(G.player).filter(r=>canCommand(r.id)).map(r=>({r,rt:marchRoute(G.player,r.id,to)})).filter(x=>x.rt&&troopsSum(x.r.troops)>=100).sort((a,b)=>a.rt.hops-b.rt.hops||troopsSum(b.r.troops)-troopsSum(a.r.troops));}
function pickMarchSource(to){const src=marchSources(to);UI.pickOnMap({title:`${R(to).displayName}을(를) 칠 군대가 떠날 고을`,valid:src.map(x=>x.r.id),color:'#ffd36b',onPick:id=>marchDialog(id,to)});}
function pickMarchTarget(from,back){const ts=marchTargets(from);UI.pickOnMap({title:`${R(from).displayName}에서 칠 곳`,valid:ts.map(x=>x.t.id),onPick:id=>marchDialog(from,id),onCancel:back});}
function marchTargets(from){return G.regions.filter(t=>t.owner!==G.player).map(t=>({t,rt:marchRoute(G.player,from,t.id)})).filter(x=>x.rt&&x.rt.hops<=5).sort((a,b)=>a.rt.hops-b.rt.hops);}
function transferTargets(from){return regionsOf(G.player).filter(t=>t.id!==from).map(t=>({t,p:ownPath(G.player,from,t.id)})).filter(x=>x.p).sort((a,b)=>a.p.length-b.p.length);}

// ---------- 내정 화면 ----------
const PLACES=[
  {id:'office',name:'관청',scene:'office',cmds:['court','march','tax','rebuild','governor','rename']},
  {id:'farm',name:'농경지',scene:'farm',cmds:['develop']},
  {id:'shop',name:'시장',scene:'shop',cmds:['commerce']},
  {id:'inn',name:'주막',scene:'inn',cmds:['search']},
  {id:'smith',name:'대장간',scene:'smith',cmds:['research']},
  {id:'armory',name:'병기고',scene:'armory',cmds:['engine']},
  {id:'granary',name:'곡물창고',scene:'granary',cmds:['relief']},
  {id:'barracks',name:'병영',scene:'barracks',cmds:['recruit','train','march']},
  {id:'wall',name:'성벽·망루',scene:'wall',cmds:['repair','patrol']},
  {id:'clinic',name:'의원',scene:'clinic',cmds:['heal']},
  {id:'temple',name:'사찰',scene:'temple',cmds:['ceremony']},
  {id:'alms',name:'진휼소',scene:'alms',cmds:[]},
  {id:'port',name:'나루터',scene:'port',cmds:['ship','trade'],cond:r=>r.terrain==='강가마을'||r.nodeType==='항구나루'},
  {id:'stable',name:'역참',scene:'stable',cmds:['transfer']},
  {id:'prison',name:'감옥',scene:'prison',cmds:[]},
];
// 사저(왕의 처소)는 관청·궁궐 바로 옆
PLACES.splice(1,0,{id:'home',name:'사저',scene:'home',cmds:[],cond:r=>{const me=typeof meOf==='function'&&meOf();return !!(me&&me.location===r.id&&me.status==='active');}});
UI.openRegion=async id=>{
  const r=R(id);UI.visit=false;
  if(r.owner!==G.player){const me=meOf();if(isWander()&&me&&me.location===id)UI.visit=true;else{toast(isWander()?'방랑군은 지금 머무는 고을에만 들어갈 수 있습니다':'우리 영토의 고을에만 들어갈 수 있습니다');return;}}
  UI.region=id;UI.place=null;show('region');$('scene').hidden=true;
  citySet(r);renderRegion();renderTop();
  cityPreload();
};
// 시설 묶음: 누른 묶음의 시설만 그림으로 보인다 (전체는 글자 목록)
const PLACE_GROUPS=[{id:'gov',name:'정무',icon:'🏛',ids:['office','home','stable','prison']},{id:'econ',name:'경제',icon:'🌾',ids:['farm','shop','granary','port']},{id:'mil',name:'군무',icon:'⚔',ids:['barracks','smith','armory','wall']},{id:'folk',name:'민생',icon:'🍶',ids:['inn','clinic','temple','alms']},{id:'all',name:'전체 시설',icon:'📜',ids:[]}];
const PLACE_DESC={alms:'진휼 시행',office:'세율·복구·태수 임명',farm:'개간·가을 수확',shop:'상업 진흥·곡물 거래',inn:'인재 탐색·소문',smith:'병기 연구·무기 개량',armory:'공성병기 만들기',granary:'구휼·식량 보관',barracks:'징병·훈련·출정',wall:'성벽 보수·순찰',clinic:'부상과 질병 치료',temple:'제사·법회',port:'배 만들기·교역',stable:'병력·물자 수송',prison:'포로 관리·구출',home:'손님·가문·혼인'};
// 시설별 지표: 그 시설이 맡는 발전도·창고·관련 수치
function placeStatsHTML(pid,r){if(pid==='prison')return '';const N=G.nations[G.player],mon=popFood(r)+eatOf(r),kv=(a)=>`<div class="kv">${a.map(([k,v])=>`<span>${k}</span><span>${v}</span>`).join('')}</div>`;
  const lvl=v=>v>=80?'번성':v>=60?'넉넉함':v>=40?'보통':v>=20?'모자람':'황폐';const here=G.officers.filter(o=>o.status==='active'&&o.location===r.id&&o.nation===G.player);
  let t='',b='';
  if(pid==='farm'){t='🌾 농경지 발전도';b=meter('농업',r.agri,agriCap(r),'#c9b24a')+kv([['상태',lvl(Math.min(100,r.agri))],['최대치',devCapHTML(r,'agri')],['예상 수확량',`9·10월 합계 약 ${fmt(regionHarvest(r)*1.2)} · 그 밖에는 월 약 ${fmt(regionHarvest(r)*.08)}`+((r.harvestMod||0)<0?` <span class="red">(재해로 ${Math.round(-r.harvestMod*100)}% 줄어듦)</span>`:'')],['식량 창고',`<b>${fmt(r.food||0)}</b> (약 ${(mon>0?(r.food||0)/mon:99).toFixed(1)}달 치)`],['한 달 식량 소비량',`백성 ${fmt(popFood(r)*coldMul(r))} · 군사 ${fmt(eatOf(r)*coldMul(r)*horseUpMul(r))}${coldMul(r)>1?' <span class="red">(겨울에는 식량 소비량 25% 증가)</span>':''}`],
    ...(landAgri(r)<150?[['땅',`<span style="color:#ffb38a">북방${northRough(r)?'의 거친 땅':' 땅'} — 농업 기반 ${landAgri(r)} (남쪽 150) · 개간 효과 ×0.7 · 겨울 식량 소비 증가</span>`]]:[]),...(herdFood(r)?[[wideOf(r.id)>1&&!['목축','수렵'].includes(r.economy)?'너른 들':'가축·사냥',`달마다 식량 약 ${fmt(herdFood(r))}${r.economy==='목축'?' · 말이 흔해 기병의 급료와 군량 부담이 줄어듦':''}`]]:[])]);}
  else if(pid==='shop'){t='💰 시장 발전도';b=meter('상업',r.comm,commCap(r),'#e8c14a')+kv([['상태',lvl(Math.min(100,r.comm))],['최대치',devCapHTML(r,'comm')],['매달 세금',`약 ${fmt(regionIncome(r))} 금전 ${N.capital===r.id?'(도읍 창고에 전액 보관)':'(8할은 고을 창고, 2할은 도읍 창고)'}`],['금전 창고',`<b>${fmt(r.gold||0)}</b>`],['장터 물품',`물건 ${shopOf(r).length}가지 · 특산품 ${shopSpecials(r).length}가지`]]);}
  else if(pid==='barracks'||pid==='smith'){t=pid==='smith'?'⚒ 대장간 · 무장':'⚔ 병영 · 군사';b=meter('훈련도',r.train,100,'#7fa6d9')+kv([['주둔군',`<b>${fmt(troopsSum(r.troops))}</b>명`],['병과',Object.keys(r.troops).filter(k=>r.troops[k]>0).map(k=>`${UT[k].name} ${fmt(r.troops[k])}`).join(' · ')||'없음'],['징병 가능 인원',`${fmt(maxRecruit(r))}명`],['매달 급료·군량',`금전 ${fmt(payOf(r))} · 식량 ${fmt(eatOf(r))}`],...(dunOn(r)?[['둔전',`병사 ${fmt(DUN.men)}명까지 급료·군량 −${DUN.cut*100}% <span class="small muted">(변방·요새)</span>`]]:[])]);}
  else if(pid==='wall'){t='🏯 성벽·방어';b=meter('성벽',r.wall,100,'#b9a58a')+meter('성벽 내구',Math.round(fortAvg(r)*100),100,fortAvg(r)<.6?'#e0634e':'#c9b48e')+meter('성문 내구',Math.round(gateHpOf(r)*100),100,gateHpOf(r)<.5?'#e0634e':'#c9b48e')+meter('방어도',defenseOf(r),100,'#d08a5a')+meter('치안',r.order)+kv([...(fortHpOf(r)?[['성벽 피해',`<span class="red">${fortStateTxt(r)}</span> · 「성벽 보수」로 복구할 수 있습니다`]]:[]),['망루',`약 ${towersOf(r)}채`],['공성전',isSiege(r)?'적이 오면 성벽 전투가 벌어집니다':'성벽이 낮아 들판에서 싸웁니다'],['전쟁 피해',r.damage>0.01?`<span class="red">${Math.round(r.damage*100)}%</span>`:'없음']]);}
  else if(pid==='granary'){t='🌾 곡물창고';b=kv([['식량',`<b>${fmt(r.food||0)}</b> / ${fmt(granaryCap(r))}${(r.food||0)>granaryCap(r)?' <span class="red">한도를 넘은 식량은 매달 상함</span>':''}`],['버틸 수 있는 기간',`약 ${(mon>0?(r.food||0)/mon:99).toFixed(1)}달`],['한 달 식량 소비량',fmt(mon)]])+meter('민심',r.loyalty,100,r.loyalty<30?'#e0634e':'#8fd16a');}
  else if(pid==='inn'){t='🍶 주막';b=meter('민심',r.loyalty,100,r.loyalty<30?'#e0634e':'#8fd16a')+kv([['이 고을의 아군 인물',pplBtn('us',r.id,pplHere(r).length)],['이 고을의 재야 인물',pplBtn('ron',r.id,G.ronin.filter(x=>x.location===r.id).length)],['인구',fmt(r.pop)]]);}
  else if(pid==='clinic'){const sick=here.filter(o=>o.injured>0||o.sick>0);t='🌿 의원';b=kv([['치료가 필요한 인물',sick.length?sick.map(o=>esc(o.name)).join(', '):'없음'],['의술 특기를 지닌 인물',here.filter(o=>hasSkill(o,'medic')).map(o=>esc(o.name)).join(', ')||'없음']]);}
  else if(pid==='alms'){t='🎁 진휼소';b=meter('민심',r.loyalty,100,r.loyalty<30?'#e0634e':'#8fd16a')+kv([['창고','금전 '+fmt(r.gold||0)+' · 식량 '+fmt(r.food||0)],['비단',fmt(G.nations[G.player].silk||0)+'필'],['이번 달',r.largessTurn===G.turn?'진휼 시행함 · 이달에 또 시행하면 효과 감소':'아직 시행하지 않음']]);}
  else if(pid==='temple'){t='🏯 사찰';b=meter('민심',r.loyalty,100,r.loyalty<30?'#e0634e':'#8fd16a')+meter('치안',r.order);}
  else if(pid==='home'){const me=meOf();t='🏠 '+placeName({id:'home'},r);b=kv([[mateWord(me),me&&me.spouse?esc(me.spouse.name):'없음'],[subWord(me),me&&me.consorts&&me.consorts.length?me.consorts.length+'명':'없음'],['이 고을의 아군 인물',pplBtn('us',r.id,pplHere(r).length)]]);}
  else if(pid==='armory'){t='🛠 병기고';b=kv([['병기·함선',gearText(gearOf(r))||'없음'],['금전 창고',fmt(r.gold||0)]]);}
  else if(pid==='port'){t='⛵ 나루터';b=meter('상업',r.comm,100,'#e8c14a')+kv([['배',SHIP_KEYS.map(k=>gearOf(r)[k]?GEAR[k].name+' '+gearOf(r)[k]+'척':'').filter(Boolean).join(' · ')||'없음']]);}
  else if(pid==='stable'){const cv=(G.convoys||[]).filter(c=>c.nation===G.player&&(c.from===r.id||c.to===r.id));t='🐎 역참';b=kv([['창고',`금전 ${fmt(r.gold||0)} · 식량 ${fmt(r.food||0)}`],['오가는 수송대',cv.length?cv.map(c=>R(c.from).displayName+' → '+R(c.to).displayName+' ('+c.eta+'달)').join('<br>'):'없음'],['이 고을의 아군 인물',pplBtn('us',r.id,pplHere(r).length)]]);}
  else {t='🏛 관청';b=meter('민심',r.loyalty,100,r.loyalty<30?'#e0634e':'#8fd16a')+meter('치안',r.order)+kv([['인구',fmt(r.pop)],['태수',r.governor&&OFF(r.governor)?esc(OFF(r.governor).name):'없음'],['매달 수입',`약 ${fmt(regionIncome(r))} 금전${isNorth(r)&&['철생산','수렵','목축'].includes(r.economy)?' <span class="small muted">(철·모피 교역 +20%)</span>':''}`],...(r.owner&&G.nations[r.owner]&&G.nations[r.owner].capital&&r.id!==G.nations[r.owner].capital?[['도읍까지의 거리',`${capDist(r)}걸음${capDist(r)>5?` <span class="small" style="color:#ffb38a">— 멀어서 도읍에 올라가는 세금 ×${farTaxMul(r).toFixed(2)}, 민심 기준 ${Math.round(loyTarget(r))}</span>`:''}`]]:[]),...(tribeOf(r)&&r.owner!==r.tribe?[['이민족 고을',`<span style="color:#ffb38a">${r.tribe} 사람들 — 민심 기준이 낮고 민심 25 아래면 봉기</span> · 동화 ${Math.floor(r.tribeAsm||0)}/100 <span class="small muted">(민심이 높거나 태수가 있으면 동화가 빨라집니다. 구휼과 법회도 도움이 됩니다.)</span>`]]:[]),['창고',`금전 ${fmt(r.gold||0)} · 식량 ${fmt(r.food||0)}`],
    ...(()=>{const cc=courtCost(G.player);return [['관리·대군 유지비',cc.gold||cc.food?`<span style="color:#ffb38a">매달 금전 ${fmt(cc.gold)} · 식량 ${fmt(cc.food)}</span> <span class="small muted">(인물 ${cc.k}명/${cc.seat}명 · 병사 ${fmt(cc.T)}/${fmt(cc.cap)}명을 넘는 만큼${cc.adm?` · 고을 ${cc.regs}곳 행정비 ${fmt(cc.ag)} (15곳을 넘는 만큼)`:''}, 도읍에서)</span>`:`<span class="small muted">없음 — 인물은 ${cc.seat>cc.regs*CT_PER?`${cc.seat}명까지`:`고을당 ${CT_PER}명`}, 병사는 ${fmt(cc.cap)}명까지 (고을당 2,500명, 너른 고을은 더) 추가 비용이 없습니다 (지금 ${cc.k}명 · ${fmt(cc.T)}명)</span>`]];})()]);}
  return `<div class="card place-stats"><h3>${t}</h3>${b}</div>`;}
// 내 집은 처지에 따라 다른 그림: 왕의 처소 / 태수 관사 / 내 집
function placeScene(p,r){if(p.id==='home'){const me=meOf();return me&&me.king?'royal':me&&r&&r.governor===me.id?'manor':'home';}return p.scene;}
function placeName(p,r){if(p.id==='home'){const me=meOf();return me&&me.king?'왕의 처소':me&&r.governor===me.id?'태수 관사':'사저';}return p.id==='office'&&G.nations[G.player].capital===r.id?'궁궐':p.name;}
// 집무실 단추(courtBtns)와 묶음 탭은 hall.js
function renderRegion(){
  const r=R(UI.region);if(!r)return;
  if(UI.visit){const me=meOf();if(!isWander()||!me||me.location!==r.id){UI.visit=false;enterStrategy();return;}renderVisitRegion(r);return;}
  if(r.owner!==G.player){enterStrategy();return;}
  const cap=G.nations[G.player].capital===r.id;
  $('rg-title').innerHTML=`<b>${esc(r.displayName)}</b><span class="muted">${r.terrain} · ${r.nodeType} · ${STAGES[stageOf(r.pop)].name}${cap?' · 도읍':''}</span>`;
  const gov=r.governor?OFF(r.governor):null;
  // 시설 안에서는 그 시설에 맞는 지표를 맨 위에 크게, 고을 전체 현황은 접어 둔다
  $('rg-stats').innerHTML=(UI.place?placeStatsHTML(UI.place,r):'')+`<div class="card">${fold('rg-info',cic('townStatus','sm')+' 고을 정보',`<div class="kv"><span>인구</span><span>${fmt(r.pop)}</span><span>태수</span><span>${gov?esc(gov.name):'없음'}</span><span>매달 수입</span><span>약 ${fmt(regionIncome(r))} 금전</span><span>가을 수확</span><span>약 ${fmt(regionHarvest(r)*2)} 식량</span><span>창고</span><span>식량 ${fmt(r.food||0)} · 금전 ${fmt(r.gold||0)}</span><span>한 달 식량 소비량</span><span>${fmt(popFood(r)+eatOf(r))} (백성 ${fmt(popFood(r))})</span>${r.damage>0.01?`<span>전쟁 피해</span><span style="color:#f2a99b">${Math.round(r.damage*100)}%</span>`:''}</div>`)}
    ${neglectNote(r)}${fold('rg-meter',`📈 고을 현황 <span class="fold-sum" id="rg-meter-sum">${rgMeterSum(r)}</span>`,`<div id="rg-meters">${rgMeters(r)}</div>`)}
    ${typeof survFold==='function'?survFold(r):''}
    ${fold('rg-troop',`⚔ 주둔군 <b class="tr-big">${fmt(troopsSum(r.troops))}<small>명${gearSum(r.gear)?' · 병기 '+gearSum(r.gear):''}</small></b>`,troopsHTML(r.troops)+(gearSum(r.gear)?`<div class="small" style="margin-top:4px"><b>병기·함선</b> ${gearText(r.gear)}</div>`:''),false)}</div>`;
  {const all=PLACES.filter(p=>!p.cond||p.cond(r));const g=UI.placeGroup||'gov';const grp=PLACE_GROUPS.find(x=>x.id===g)||PLACE_GROUPS[0];
   const tabs=`<div class="pl-groups">${PLACE_GROUPS.map(x=>{const n=x.id==='all'?all.length:all.filter(p=>x.ids.includes(p.id)).length;return n?`<button class="pl-g${x.id===grp.id?' on':''}" data-g="${x.id}">${x.icon} ${x.name} <small>${n}</small></button>`:'';}).join('')}</div>`;
   const list=grp.id==='all'?all:all.filter(p=>grp.ids.includes(p.id)).sort((a,b)=>grp.ids.indexOf(a.id)-grp.ids.indexOf(b.id));
   $('places').innerHTML=tabs+(grp.id==='all'?`<div class="pl-textlist">${list.map(p=>`<button data-p="${p.id}" aria-pressed="${UI.place===p.id}"><b>${placeName(p,r)}</b><small>${PLACE_DESC[p.id]||''}</small></button>`).join('')}</div>`:list.map(p=>`<button data-p="${p.id}" aria-pressed="${UI.place===p.id}"><span class="pl-img" style="background-image:url(&quot;${encodeURI(scenePath(G.player,placeScene(p,r)))}&quot;)"></span><span class="pl-txt"><b>${placeName(p,r)}</b><small>${PLACE_DESC[p.id]||''}</small></span></button>`).join(''));}
  $('places').querySelectorAll('button[data-p]').forEach(b=>b.onclick=()=>UI.openPlace(b.dataset.p));$('places').querySelectorAll('button[data-p]').forEach(b=>{b.onpointerenter=()=>{CV.pick=b.dataset.p;};b.onpointerleave=()=>{if(CV.pick===b.dataset.p)CV.pick=null;};});$('places').querySelectorAll('button[data-g]').forEach(b=>b.onclick=()=>{CV.pick=null;UI.placeGroup=b.dataset.g;UI.lastPlace=null;renderRegion();});
  // 시설 안에서는 목록을 숨기고 그 시설의 명령만 보인다
  const pf=document.querySelector('.places-fold');if(pf)pf.hidden=!!UI.place;
  const bb=$('btn-region-back');if(bb)bb.textContent=UI.place?'◀ 시설 목록':'◀ 전략 지도';
  renderPlace();
}
UI.openPlace=(pid)=>{
  const r=R(UI.region);const p=PLACES.find(x=>x.id===pid);if(!p||p.cond&&!p.cond(r)){toast('이 고을에는 그 시설이 없습니다');return;}
  if(UI.visit&&!VISIT_PLACES[pid]){toast('방랑군은 이 시설에서 할 일이 없습니다 — 주막·시장·관청·역참을 이용하세요',3000);return;}
  {const gg=PLACE_GROUPS.find(x=>x.ids.includes(pid));if(gg&&UI.placeGroup!=='all')UI.placeGroup=gg.id;}
  CV.pick=null;UI.place=pid;UI.lastPlace={r:r.id,p:pid};const key=!UI.visit&&p.id==='office'&&G.nations[G.player].capital===r.id?'palace':placeScene(p,r);
  $('scene-img').src=encodeURI(scenePath(G.player,key));$('scene-cap').textContent=`${r.displayName} · ${placeName(p,r)}`;$('scene').hidden=false;
  renderRegion();
  // 명령 칸이 바로 보이게
  requestAnimationFrame(()=>{const sd=$('place-panel').closest('.side,aside,.rg-side')||$('place-panel').parentElement;if(sd)sd.scrollTop=0;});
  if(typeof sfx==='function'&&PLACE_SFX[p.id])sfx(PLACE_SFX[p.id]);
};
UI.closePlace=()=>{const cp=$('cmd-pop');if(cp)cp.remove();UI.place=null;$('scene').hidden=true;renderRegion();};
UI.cityHover=(f,e)=>{const tip=$('city-tip');{const p=f&&e?FACILITY_PLACE[f.key]:null;document.querySelectorAll('#places button[data-p]').forEach(b=>b.classList.toggle('hov',b.dataset.p===p));}if(!f||!e){tip.hidden=true;return;}const p=PLACES.find(x=>x.id===FACILITY_PLACE[f.key]);
  tip.innerHTML=`<b>${facilityNames[f.key]||f.key}</b>${f.damaged?' <span class="tag red">파손</span>':''}<br><span class="muted">${p?placeName(p,R(UI.region))+' 명령 열기':''}</span>`;
  const box=$('city').getBoundingClientRect();tip.style.left=(e.clientX-box.left+14)+'px';tip.style.top=(e.clientY-box.top+12)+'px';tip.hidden=false;};
function officerSelect(rid,stat,id='off-sel'){
  // 나는 행동력이 남아 있으면 이번 달에 이미 일했어도 직접 맡을 수 있다 (맨 앞에)
  // 그 일에 맞는 내정 특성이 있으면 효과가 크다: 예상 효과(특성 배율 × 능력치 조금)가 큰 순으로
  const ck=id.startsWith('off-')?id.slice(4):null,eff=o=>(typeof statFactor==='function'?statFactor(ST(o,stat)):1)*(ck&&typeof cmdSkillMul==='function'?cmdSkillMul(o,ck):1)*(ck&&typeof bentMul==='function'?bentMul(o,ck)*pubMul(o):1);
  const tr=o=>ck?effSkills(o).filter(k=>SKILLS[k]&&SKILLS[k].kind==='civil'&&(SKILLS[k].cmd||[]).includes(ck)).map(k=>SKILLS[k].icon+SKILLS[k].name).join(''):'';
  const apOK=o=>!usesAP(G.player)||(o.ap||0)>0;const offs=freeOfficers(G.player,rid).filter(o=>apOK(o)&&canBoss(o));{const me=meOf();if(me&&apOK(me)&&!offs.includes(me)&&me.status==='active'&&me.location===rid&&!me.travel&&!me.marching&&me.injured>0&&(me.injSev||1)<2)offs.push(me);}offs.sort((a,b)=>(b.id===G.me)-(a.id===G.me)||eff(b)-eff(a));
  if(!offs.length)return `<span class="small muted no-off">이 고을에 지금 일할 수 있는 인물이 없습니다 — ${noOffWhy(rid)}</span>`;
  // 고른 담당자는 기억해 둔다 (다시 그려도, 다른 시설에 다녀와도 그대로). 이번 달 이미 일한 인물은 흐리게 보여 준다
  UI.offPick=UI.offPick||{};const saved=UI.offPick[id],pickId=offs.some(o=>o.id===saved)?saved:offs[0].id;
  const done=G.officers.filter(o=>o.nation===G.player&&o.status==='active'&&o.location===rid&&(o.busy||(o.ap||0)<=0)&&!offs.includes(o)&&!o.marching&&!o.travel&&canBoss(o));
  return `<select id="${id}" onchange="UI.offPick['${id}']=+this.value;delegRefresh(this)">${offs.map(o=>`<option value="${o.id}" ${o.id===pickId?'selected':''}>${o.id===G.me?'🙋 ':''}${esc(o.name)}${o.injured>0?' (가벼운 부상)':''}${tr(o)?' ★'+tr(o):''} ×${eff(o).toFixed(2)} · ${STAT_NAMES[stat][0]}${ST(o,stat)} · ⚡${o.ap||0}</option>`).join('')}${done.map(o=>`<option disabled>${esc(o.name)} — 행동력을 다 씀${o.id===saved?' (고른 인물)':''}</option>`).join('')}</select>`;
}
// 행동력 집중 고르기 (1~3)
function focusMax(key,oid){const o=OFF(oid)||meOf();if(!usesAP(G.player))return 3;return clampN(o?(o.ap||0):1,1,3);}
function focusPick(key){UI.focus=UI.focus||{};const sel=$('off-'+key),oid=sel?+sel.value:(UI.offPick||{})['off-'+key],mx=focusMax(key,oid),dg=!!delegMode(oid),v=Math.min(UI.focus[key]||1,mx);
  return `<span class="focus-pick" data-fk="${key}" title="${dg?'그 인물의 행동력을 몇이나 들일지 정합니다. 비용도 그만큼 들고, 효과는 2회 ×1.85 · 3회 ×2.6':'행동력을 여럿 한꺼번에 들여 한 번에 크게 합니다. 비용도 그만큼 들고, 효과는 2배 ×1.85 · 3배 ×2.6'}">${[1,2,3].map(n=>`<button class="small${n===v?' on':''}" ${n>mx?'disabled':''} onclick="UI.focus['${key}']=${n};renderPlace()">${dg?'×':'⚡'}${n}</button>`).join('')}</span>`;}
const focusOf=(key,oid)=>Math.max(1,Math.min((UI.focus||{})[key]||1,focusMax(key,oid!=null?oid:(UI.offPick||{})['off-'+key])));
// 시설 명령 칸은 그 고을 창고 기준으로 보이고 판단한다 (금전·식량이 고을마다 따로)
function renderPlace(){if(UI.visit)return renderVisitPlace();const v=at(UI.region,_renderPlace);rgMeterRefresh();return v;}
// 고을 현황 차례: 연 명령 → 들어간(방금 다녀온) 시설 → 고른 묶음에 맞는 수치를 맨 위로 올리고 밝게 보인다
const RG_METER={agri:['농업',r=>r.agri,agriCap],comm:['상업',r=>r.comm,commCap],wall:['성벽',r=>r.wall,()=>100,'#b9a58a'],def:['방어도',r=>defenseOf(r),()=>100,'#d08a5a'],loyalty:['민심',r=>r.loyalty,()=>100,r=>r.loyalty<30?'#e0634e':'#8fd16a'],order:['치안',r=>r.order,()=>100],train:['훈련도',r=>r.train,()=>100,'#7fa6d9']};
const RG_CMD=[[/개간|농사|밭갈이|수로|저수지/,['agri']],[/상업|장려|교역/,['comm']],[/성벽|보수/,['wall','def']],[/순찰|치안/,['order']],[/망루|방어/,['def','wall']],[/훈련|조련/,['train']],[/구휼|진휼|법회|제사|세금|조세/,['loyalty']]];
const RG_PLACE={farm:['agri'],shop:['comm'],port:['comm'],granary:['loyalty','agri'],wall:['wall','def','order'],barracks:['train','def'],smith:['train'],armory:['def','train'],office:['loyalty','order'],prison:['order'],inn:['loyalty'],gamble:['order'],clinic:['loyalty'],temple:['loyalty','order'],alms:['loyalty'],stable:['comm']},RG_GROUP={gov:['loyalty','order'],econ:['agri','comm'],mil:['train','wall','def'],folk:['loyalty','order']};
function rgMeterTop(r){const p=UI.place||(UI.lastPlace&&UI.lastPlace.r===r.id?UI.lastPlace.p:null),k=UI.place&&UI.openCmd&&UI.openCmd[UI.place],c=k&&RG_CMD.find(x=>x[0].test(k));return c?[...new Set([...c[1],...(RG_PLACE[p]||[])])]:RG_PLACE[p]||RG_GROUP[UI.placeGroup||'gov']||[];}
function rgMeterOrder(r){const top=rgMeterTop(r);return [...top,...Object.keys(RG_METER).filter(k=>!top.includes(k))];}
function rgMeters(r){const top=rgMeterTop(r);return rgMeterOrder(r).map((k,i)=>{const M=RG_METER[k],h=meter(M[0],M[1](r),M[2](r),typeof M[3]==='function'?M[3](r):M[3]);return i<top.length?`<div class="rg-hit">${h}</div>`:h;}).join('');}
const rgMeterSum=r=>rgMeterOrder(r).slice(0,2).map(k=>`${RG_METER[k][0]} ${Math.round(RG_METER[k][1](r))}`).join(' · ');
function rgMeterRefresh(){const r=R(UI.region),a=$('rg-meters'),b=$('rg-meter-sum');if(!r)return;if(a)a.innerHTML=rgMeters(r);if(b)b.textContent=rgMeterSum(r);}
// ---------- 방랑군: 머무는 고을 안의 시설에서 일한다 ----------
const VISIT_PLACES={inn:'인재 탐색·포섭·의병 모집·주막 의뢰·연회',shop:'군량 사기·행상',office:'임관 요청 · 호족·상단의 의뢰 · 거병',barracks:'무리 훈련·동료 대련',smith:'무기 손질·의병 무장시키기',farm:'들일을 돕고 곡식 받기',clinic:'동료 치료·부상병 돌보기',temple:'기원·제사 후원',stable:'이웃 고을로 옮기기'};
function renderVisitRegion(r){const N=G.nations[G.player],band=N.band||{};
  $('rg-title').innerHTML=`<b>${esc(r.displayName)}</b><span class="muted">${r.terrain} · ${esc(r.owner)} 땅 · 🏕 방랑군으로 머무는 중</span>`;
  $('rg-stats').innerHTML=`<div class="card place-stats"><h3>🏕 ${esc(G.player)}</h3><div class="kv"><span>병사</span><span><b>${fmt(troopsSum(band))}</b>명</span><span>금전</span><span>${fmt(N.gold)}</span><span>식량</span><span>${fmt(N.food)}</span><span>행동력</span><span>${N.ap}</span><span>명성</span><span>${myFame()} (${fameTier(myFame()).name})</span></div>${troopsSum(band)?`<details class="band-mix" open><summary>⚔ 병사 구성 <span class="muted small">병과별</span></summary>${troopsHTML(band,G.player)}</details>`:''}</div>
    <div class="card"><div class="kv"><span>주인</span><span>${esc(r.owner)}</span><span>인구</span><span>${fmt(r.pop)}</span><span>민심</span><span>${Math.round(r.loyalty)}</span><span>재야 소문</span><span>${G.ronin.filter(p=>p.location===r.id).length}명</span></div></div>`;
  $('places').innerHTML=PLACES.filter(p=>VISIT_PLACES[p.id]&&(!p.cond||p.cond(r))).map(p=>`<button data-p="${p.id}" aria-pressed="${UI.place===p.id}"><span class="pl-img" style="background-image:url(&quot;${encodeURI(scenePath(G.player,p.scene))}&quot;)"></span><span class="pl-txt"><b>${placeName(p,r)}</b><small>${VISIT_PLACES[p.id]}</small></span></button>`).join('');
  $('places').querySelectorAll('button').forEach(b=>b.onclick=()=>UI.openPlace(b.dataset.p));
  const pf=document.querySelector('.places-fold');if(pf)pf.hidden=!!UI.place;
  const bb=$('btn-region-back');if(bb)bb.textContent=UI.place?'◀ 시설 목록':'◀ 전략 지도';
  renderVisitPlace();}
function goVisit(pid){const me=meOf();if(!me||!me.location)return;Promise.resolve(UI.openRegion(me.location)).then(()=>{if(UI.visit&&pid)UI.openPlace(pid);});}
function renderVisitPlace(){const pp=$('place-panel'),r=R(UI.region),N=G.nations[G.player],me=meOf();if(!pp||!r||!me)return;
  if(!UI.place){pp.innerHTML=`<div class="cmd"><h4>🏕 방랑군으로 머무는 중</h4><p>건물이나 시설 단추를 눌러 인재 탐색·군량·의뢰·훈련 등을 할 수 있습니다.</p></div>${typeof mgCardHTML==='function'?mgCardHTML():''}${wayCardHTML()}`;return;}
  const p=PLACES.find(x=>x.id===UI.place),busy=me.status!=='active'||me.marching,dis=N.ap>0&&!busy?'':'disabled';
  const card=(t,sub,body)=>`<div class="cmd"><h4>${t}<span class="small">${sub}</span></h4>${body}</div>`;
  let h=`<div class="place-head"><button onclick="UI.closePlace()">← 시설 목록</button><span class="pl-img" style="background-image:url(&quot;${encodeURI(scenePath(G.player,p.scene))}&quot;)"></span><b>${p.name}</b><small class="muted">${VISIT_PLACES[p.id]}</small></div>`;
  if((busy||!selfAct(me))&&p.id!=='spa')h+=`<p class="small lack-note">${esc(stuckWhy(me))}</p>`;
  if(p.id==='mount'){pp.innerHTML=h+huntHTML(r);return;}if(p.id==='port')h+=fishHTML(r);if(p.id==='spa')h+=spaHTML(r);if(p.id==='shrine')h+=omHTML(r)+vocHTML('sham',r);if(PLACE_HTML[p.id]){pp.innerHTML=h+PLACE_HTML[p.id](r);return;}if(p.id==='temple')h+=vocHTML('monk',r);if(p.id==='barracks')h+=soldHTML(r);if(p.id==='clinic')h+=spaNearHTML(r);
  if(p.id==='inn'){const rp=wRecruitPlan(r),gp=wRegularPlan(r),nr=G.ronin.filter(x=>x.location===r.id&&!x.found).length;
    const qn=(id,mx)=>`<span class="quick">${[100,300,500,1000].filter(n=>n<=mx).map(n=>`<button class="small" data-wq="${id}" data-n="${n}">${n}</button>`).join('')}<button class="small" data-wq="${id}" data-n="${mx}">최대</button></span>`;
    h+=card('📣 의병 모집','행동력 1 · 1명당 금전 0.25',`<p>뜻을 함께할 의병을 모읍니다. 이번 달 이 고을에서 <b>${fmt(rp.left)}</b>명까지 모집할 수 있습니다. 명성과 매력이 높고 고을 민심이 낮을수록 더 많이 모입니다. 모집 비용은 낮고 훈련도는 30입니다.</p>
      <div class="line"><input id="wv-n" type="number" min="10" step="10" max="${rp.left}" value="${Math.min(rp.left,Math.max(10,Math.floor(Math.min(rp.left,N.gold*4)/10)*10))}" style="width:80px">명 ${qn('wv-n',rp.left)}</div>
      <div class="line" style="margin-top:4px"><span id="wv-cost" class="small"></span><button class="primary" ${dis||rp.done?'disabled':''} onclick="wDo(()=>wRecruit(+$('wv-n').value))">의병 모집</button></div>${rp.done?'<p class="small muted">이번 달 이 고을의 의병 모집 한도에 도달했습니다.</p>':''}`);
    h+=card('🛡 정규군 모집','행동력 1 · 병과 선택',`<p>무예를 익힌 병사를 모집합니다. 의병보다 비용이 높고 <b>훈련도는 60</b>입니다. 이번 달 이 고을에서 <b>${fmt(gp.left)}</b>명까지 모집할 수 있습니다.</p>
      <div class="unit-pick compact">${WANDER_REG.map((k,i)=>{const sp=unitSprites(G.player,k)[0];return `<label class="up-card"><input type="radio" name="wg-k" value="${k}" ${i===0?'checked':''}>${sp?portraitHTML({sprite:sp,nation:G.player},34):''}<b>${UT[k].name}</b><small>100명 금전 ${Math.round(gp.price(k)*100)}</small></label>`;}).join('')}</div>
      <div class="line" style="margin-top:4px"><input id="wg-n" type="number" min="10" step="10" max="${gp.left}" value="${Math.max(0,Math.min(gp.left,100,Math.floor(N.gold/Math.max(.01,gp.price(WANDER_REG[0]))/10)*10))}" style="width:80px">명 ${qn('wg-n',gp.left)}</div>
      <div class="line" style="margin-top:4px"><span id="wg-cost" class="small"></span><button class="primary" ${dis||gp.left<10?'disabled':''} onclick="wDo(()=>wRegular(document.querySelector('[name=wg-k]:checked').value,+$('wg-n').value))">정규군 모집</button></div>`);
    h+=card('🔎 인재 탐색','행동력 1 · 미발견 재야 인물 '+nr+'명',`<p>소문을 좇아 이 고을의 재야 인물을 찾아냅니다. 찾은 인물은 아래 「등용」에서 따로 찾아가 설득하거나 겨룹니다.</p><button class="primary" ${dis} onclick="wDo(wSearch)">인재 탐색</button>`);
    if(typeof treatHTML==='function')h+=treatHTML(r);h+=friendHTML(r);h+=recruitHTML(r);
    const foes=G.officers.filter(o=>o.status==='active'&&o.location===r.id&&o.nation!==G.player&&!o.king&&!o.marching);
    if(foes.length)h+=card('🤝 포섭',foes.length+'명 · 행동력 1',`<div class="olist">${foes.map(o=>`<div class="orow" style="justify-content:space-between"><span>${portraitHTML(o,30)} ${esc(o.name)} <span class="small muted">${o.nation} · 충성 ${Math.round(o.loyalty)} · ${bondTag(bondOf(meOf(),o))}</span></span><button class="small primary" ${dis} onclick="wDo(()=>wPersuade(${o.id}))">포섭 (${Math.round(wPersuadeChance(o)*100)}%)</button></div>`).join('')}</div>`);
    h+=card('📋 주막 의뢰',(onCampaign()?'⛔ 출정 중 · ':'')+questN(r)+'건 · 명성·보물',questListHTML(r));h+=huntInnHTML(r)+survCardHTML(r);}
  if(p.id==='shop')h+=`<div class="cmd"><h4>🤝 흥정을 맡을 동료<span class="small">시세</span></h4><p class="small">💰상재·🏪시전 특성이 있는 동료가 맡으면 더 싸게 사고 더 비싸게 팝니다.</p>${traderSelect('w-trader',officersOf(G.player).filter(o=>o.status==='active'))} <span class="small">${wTrader()&&traderMul(wTrader())>1.005?`<b style="color:#9fd68a">시세 +${Math.round((traderMul(wTrader())-1)*100)}%</b>`:'<span class="muted">보통 값</span>'}</span></div>`;
  if(p.id==='shop')h+=shopHTML(r);// 보물 가게: 방랑군도 산다 (내 소지품으로)
  if(p.id==='shop')h+=card('🌾 군량 사기','금전 1 → 식량 '+(4*traderMul(wTrader())).toFixed(1),`<p>가진 금전 <b>${fmt(N.gold)}</b> · 식량 <b>${fmt(N.food)}</b> · 병사와 동료들이 매달 소비하는 식량은 약 ${fmt(Math.round(foodUse(N.band||{})+officersOf(G.player).length*8))}입니다.</p>
    <div class="line"><button class="primary" onclick="wDo(()=>wBuyFood(100))" ${N.gold<100?'disabled':''}>금전 100 → 식량 400</button><button onclick="wDo(()=>wBuyFood(300))" ${N.gold<300?'disabled':''}>금전 300 → 식량 1,200</button><button onclick="wDo(()=>wBuyFood(Math.floor(N.gold/2)))" ${N.gold<20?'disabled':''}>보유 금전의 절반 쓰기</button></div>`);
  if(p.id==='shop'){const keep=Math.round((foodUse(N.band||{})+officersOf(G.player).length*8)*2);
    h+=card('💰 식량 팔기',`식량 ${WSELL} → 금전 1`,`<p>남는 식량을 시장에 내다 팝니다. 파는 값은 사는 값보다 낮으며, 행동력은 들지 않습니다. 두 달 치 식량(약 ${fmt(keep)})은 남겨 두는 것이 좋습니다.</p>
      <div class="line"><input id="ws-n" type="number" min="${WSELL}" step="${WSELL*10}" max="${Math.floor(N.food)}" value="${Math.max(0,Math.min(Math.floor(N.food),Math.floor(Math.max(0,N.food-keep)/60)*60))}" style="width:90px"> 식량 <span class="quick">${[300,600,1200].filter(v=>v<=N.food).map(v=>`<button class="small" data-ws="${v}">${v}</button>`).join('')}<button class="small" data-ws="${Math.max(0,Math.floor(N.food-keep))}">두 달 치만 남기고</button></span></div>
      <div class="line" style="margin-top:4px"><span id="ws-get" class="small"></span><button class="primary" ${N.food<WSELL?'disabled':''} onclick="wDo(()=>wSellFood(+$('ws-n').value))">식량 팔기</button></div>`);}
  if(p.id==='office'){h+=card('🗡 호족·상단의 의뢰',`${wjobsOf(r).filter(j=>!j.done).length}건 · 행동력 1`,wjobsHTML(r));
    if(realNation(r.owner)&&kingOf(r.owner))h+=card(`🙇 임관 요청 — ${esc(r.owner)}`,`받아 줄 듯 ${Math.round(wJoinOdds(r.owner)*100)}% · 행동력 1`,wJoinHTML(r.id).replace(/<h4>.*?<\/h4>/,''));/* 나라에 합류 청하기: 그 나라 고을의 관청에서 */
    h+=wRaiseHTML(r,dis);}
  if(p.id==='smith')h+=craftHTML(r);if(p.id==='inn')h+=wineHTML(r);
  h+=wTownHTML(p.id,r,dis);
  if(p.id==='stable')h+=card('🚶 이웃 고을로 옮기기','행동력 1',`<p>이웃 고을: ${neighborsOf(r.id).map(i=>`<b>${esc(R(i).displayName)}</b> <span class="small muted">(${esc(R(i).owner)})</span>`).join(' · ')}</p><button class="primary" ${dis} onclick="wPickMove()">🗺 지도에서 고르기</button>`);
  pp.innerHTML=h;cmdAccordion(pp,p.id);recruitBind(document);
  // 인원 칸: 빠른 단추와 비용 표시
  const N2=N,upd=()=>{const v=$('wv-n'),g=$('wg-n');if(v&&$('wv-cost')){const n=Math.floor((+v.value||0)/10)*10,c=Math.round(n*.25);$('wv-cost').innerHTML=`금전 <b class="${c>N2.gold?'cost-lack':''}">${fmt(c)}</b> / 가진 ${fmt(N2.gold)} · `;}
    if(g&&$('wg-cost')){const k=(document.querySelector('[name=wg-k]:checked')||{}).value||'sword',n=Math.floor((+g.value||0)/10)*10,c=Math.round(n*wRegularPlan(r).price(k));$('wg-cost').innerHTML=`금전 <b class="${c>N2.gold?'cost-lack':''}">${fmt(c)}</b> / 가진 ${fmt(N2.gold)} · `;}};
  document.querySelectorAll('[data-wq]').forEach(b=>b.onclick=()=>{const i=$(b.dataset.wq);if(i){i.value=b.dataset.n;upd();}});
  {const ws=$('ws-n'),wg=()=>{const v=Math.floor((+ws.value||0)/WSELL)*WSELL;$('ws-get').innerHTML=`→ 금전 <b style="color:#ffe9a8">${fmt(v/WSELL)}</b> · 남는 식량 ${fmt(Math.max(0,N2.food-v))} · `;};if(ws){ws.oninput=wg;document.querySelectorAll('[data-ws]').forEach(b=>b.onclick=()=>{ws.value=b.dataset.ws;wg();});wg();}}
  ['wv-n','wg-n'].forEach(id=>{const i=$(id);if(i)i.oninput=upd;});document.querySelectorAll('[name=wg-k]').forEach(x=>x.onchange=upd);upd();}
// ---------- 부대 (병영) ----------
// 병과마다 한 부대: 머릿수, 부대 훈련도, 특수병 여부. 부대 훈련으로 한 부대만 집중해서 키우고, 고을 특수병으로 바꾼다
function unitsHTML(r){const N=G.nations[G.player],units=unitsOf(G.player),dr=drillOf(r),el=eliteOf(r),spk=regionSpecial(r),sp=SPECIAL_TROOPS[spk];
  const ks=Object.keys(r.troops).filter(k=>r.troops[k]>0);ks.forEach(k=>squadsOf(r,k));const own=canCmdSquad(r.id),mineK=k=>(r.squads[k]||[]).some(x=>x.c===G.me)?1:0;/* 내가 지휘하는 부대가 있는 병과를 맨 앞에 */ks.sort((a,b)=>mineK(b)-mineK(a));if(!ks.length)return `<div class="cmd"><h4>🎌 부대</h4><p class="muted">주둔한 병사가 없습니다.</p></div>`;
  const fo=focusOf('drill');
  const rt=recruitTypes(G.player,r),nk=rt.filter(k=>!(r.troops[k]>0));
  return `<div class="cmd"><h4>🎌 부대 <span class="small muted">한 부대 최대 ${fmt(SQUAD_MAX)}명</span></h4>
    ${sp?`<p class="small sp-note">${spIc(spk)} 이 고을의 특수병: <b>${sp.name}</b> — ${sp.desc}. 대상 ${sp.cls.map(c=>CLS_NAME[c]).join('·')} · 부대 훈련도 50 이상 · 100명당 금전 60 · 행동력 2</p>`:`<p class="small muted">이 고을에서는 특수병을 기를 수 없습니다 (산악·목축·제철·수산·수렵·요새·왕도 고을에서 가능)</p>`}
    <div class="line" style="margin:4px 0">${officerSelect(r.id,'lead','off-drill')}${focusPick('drill')}${own?`<button class="small" onclick="squadDo(()=>autoSquadCmd(${r.id}))" title="지휘관 없는 부대를 큰 부대부터 통솔 높은 인물에게 맡깁니다">${uic('cmLeader')} 지휘관 자동 배정</button>`:''}</div>${own?'':`<p class="small sq-boss">${uic('cmLeader')} 지휘관은 <b>${esc(cmdBossWord(r))}</b>이 정합니다. 부대의 지휘관 칸을 누르면 <b>건의</b>할 수 있습니다.</p>`}
    ${(o=>o?`<p class="small ap-who">훈련·특수병은 <b>${o.id===G.me?'내':esc(o.name)+'의'} 행동력</b>을 씁니다 — 남음 <b>${o.ap||0}</b>/${offAPMax(o)}${isBoss()&&r.id===myRegionId()?` <button class="small" onclick="orderBoard({kind:'train',rid:${r.id}})">📯 기한을 정해 훈련 명령</button>`:''}</p>${purseLine(r,'train',o)}`:'')(pickOff('off-drill'))}
    <div class="ur-total">총 병력 : <b>${fmt(troopsSum(r.troops))}</b>명</div>
    <div class="unit-rows">${ks.map(k=>{const u=UT[k],d=Math.round(dr[k]||0),e=el[k]&&SPECIAL_TROOPS[el[k]],sprite=unitSprites(G.player,k)[0],cost=Math.round((20+r.troops[k]/100*4)*fo),ecost=eliteCost(r,k),
      canE=sp&&!e&&sp.cls.includes(u.cls);
      return `<div class="unit-row${e?' elite':''}"><span class="uc-img">${sprite?`<img src="${encodeURI(posePath(sprite))}" alt="">`:''}</span>
        <div class="ur-main"><b>${e?spIc(el[k])+' '+e.name+' ':''}${u.name}대</b> <small class="muted">${CLS_NAME[u.cls]}</small><br><small>병사 <b>${fmt(r.troops[k])}</b>명</small>
          <small class="muted">평균 훈련도 ${d}${d>=50?' ✓':''}</small>${sqStatHTML(r,k)}${squadRowsHTML(r,k)}</div>
        <div class="ur-btns">${rcBtnHTML(r,k)}<button class="small" id="sqd-${r.id}-${k}" ${pickAP('off-drill')<fo?'disabled':''} onclick="runDrill('${k}')" title="체크한 부대만, 체크가 없으면 이 병과 모든 부대를 훈련 (행동력 ${fo})">${drillBtnHTML(r,k)}</button>
          ${canE?`<button class="small${(r.gold||0)<ecost||d<50?' lack':''}" ${pickAP('off-drill')<2||d<50?'disabled':''} onclick="runElite('${k}')" title="${d<50?'부대 훈련도 50 이상 필요':sp.name+'(으)로 키움 (금전 '+ecost+' · 행동력 2)'}">${spIc(spk)} 특수병 <span class="${(r.gold||0)<ecost?'cost-lack':''}">${ecost}금</span> <small>⚡2</small></button>`:''}</div></div>`;}).join('')}</div>
    ${nk.length?`<div class="line sq-new"><span class="small">➕ 새 병과 부대:</span>${nk.map(k=>`<button class="small" ${pickAP('off-recruit')<=0?'disabled':''} onclick="squadRecruitUI('${k}')">${REGION_UNITS[k]?'★':''}${UT[k].name}</button>`).join('')}</div>`:''}</div>`;}
// 병과 안의 부대들: 머릿수 막대 · 나누기 · 합치기
// 훈련 단추: 체크한 부대가 있으면 그 부대들만, 없으면 그 병과 모든 부대 (비용은 훈련할 머릿수에 따라)
function drillBtnHTML(r,k){const a=squadsOf(r,k),ck=(UI.sqChk&&UI.sqChk[r.id+'|'+k])||new Set(),ix=ck.size?[...ck].filter(i=>a[i]):a.map((x,i)=>i);
  const men=ix.reduce((s,i)=>s+a[i].n,0),cost=drillCost(men,focusOf('drill')),lack=purseHave(r,'train',pickOff('off-drill'))<cost;
  return `🥋 ${ck.size?'고른 부대 ':''}훈련 <span class="${lack?'cost-lack':''}">${fmt(cost)}금</span> <small>⚡${focusOf('drill')}</small>`;}
// 부대 병사의 능력치: 병과 바탕 + 대장간 개량 + 고을 특수병 (전투와 같은 셈). 누르면 부대마다의 훈련·지휘 효과까지
function sqUT(r,k){let u=UT[k];if(typeof techMods==='function')u=techMods(r.owner,u);const sp=SPECIAL_TROOPS[eliteOf(r)[k]];if(sp){u={...u};for(const m in sp.mod)if(m!=='morale'){if(m==='charge')u.charge=(u.charge||2.2)*sp.mod[m];else if(u[m]!=null)u[m]*=sp.mod[m];}}return u;}
const SQ_ST=[['공격','atk',4,'#e0715e'],['방어','def',4.2,'#6fa8d9'],['속도','spd',122,'#9fd68a']],sqPt=(v,mx)=>Math.round(v/mx*100);
function sqStatHTML(r,k){const b=UT[k],u=sqUT(r,k),key=r.id+'|'+k,on=!!(UI.sqSt&&UI.sqSt.has(key));
  const shot=u.adm?Math.max(...Object.values(UT).map(x=>x.adm||0)):0,L=[...SQ_ST,...(shot?[['활','adm',shot,'#e8c14a']]:[])];
  const m=CLS_MATCH[u.cls]||{g:[],b:[]},n1=v=>Math.round(v*10)/10,up=(x,y)=>Math.round(y-x)?` <em>(${x}${y>x?'+':'−'}${Math.abs(y-x)})</em>`:'';
  const sq=squadsOf(r,k).map((x,i)=>{const o=x.c?OFF(x.c):null,c=o&&typeof cmdBonus==='function'?cmdBonus(o,x.h||0):null,t=x.d/350,all=(1+t)*(1+(c?c.atk:0))-1;return `<div><b>${i+1}부대</b> 주는 피해 <b class="g">+${Math.round(all*100)}%</b> <small>훈련 +${Math.round(t*100)}%${c?` · 지휘 ${esc(o.name)} +${Math.round(c.atk*100)}%`:' · 지휘관 없음'}</small> · 사기 <b class="g">+${Math.round(x.d/12+(c?c.mor:0))}</b></div>`;}).join('');
  return `<button type="button" class="sq-stb${on?' on':''}" onclick="sqStatToggle('${key}',this)" title="누르면 병사 능력치를 자세히 봅니다">${L.map(([l,f,mx,c])=>`<span>${l} <b style="color:${c}">${sqPt(u[f],mx)}</b></span>`).join('')}<i>${on?'접기 ▴':'능력치 ▾'}</i></button>
    <div class="sq-std"${on?'':' hidden'}><div class="sq-stg">${L.map(([l,f,mx,c])=>{const v=sqPt(u[f],mx);return `<span>${l==='활'?'활 위력':l}</span><span class="ub"><i style="width:${Math.min(100,v)}%;background:${c}"></i></span><b>${v}${up(sqPt(b[f],mx),v)}</b>`;}).join('')}</div>
      <p>체력 <b>${n1(u.hp)}</b>${u.range?` · 사거리 <b>${Math.round(u.range)}</b>`:''}${u.vsCav?` · 기병에게 공격 <b>×${u.vsCav}</b>`:''} · 징병 100명에 ${b.cost}금</p>
      ${m.g.length||m.b.length?`<p>${m.g.length?`<span class="g">▲ 강함 ${m.g.map(x=>CLS_NAME[x]).join('·')}</span>`:''} ${m.b.length?`<span class="r">▼ 약함 ${m.b.map(x=>CLS_NAME[x]).join('·')}</span>`:''}</p>`:''}<div class="sq-stl">${sq}</div><small class="muted">능력치 100은 개량하지 않은 병과 가운데 최고 수준입니다. 괄호는 대장간 개량·특수병으로 달라진 몫입니다. 지휘 효과는 지휘관이 함께 싸울 때 받습니다.</small></div>`;}
function sqStatToggle(key,b){const S=UI.sqSt=UI.sqSt||new Set(),d=b.nextElementSibling,on=!S.has(key);if(on)S.add(key);else S.delete(key);d.hidden=!on;b.classList.toggle('on',on);b.querySelector('i').textContent=on?'접기 ▴':'능력치 ▾';}
function squadRowsHTML(r,k){const a=squadsOf(r,k);if(!a.length)return '';
  const key=r.id+'|'+k,ck=(UI.sqChk&&UI.sqChk[key])||new Set(),multi=a.length>1;
  return `<div class="sq-list">${a.map((n,i)=>[n,i]).sort((x,y)=>(y[0].c===G.me)-(x[0].c===G.me)||x[1]-y[1]).map(([n,i])=>`<div class="sq-row${ck.has(i)?' chk':''}${n.c===G.me?' mine':''}"><span class="sq-name">${multi?`<input type="checkbox" class="sq-cb" ${ck.has(i)?'checked':''} onchange="sqCheck('${key}',${i},this.checked)" title="합칠 부대로 고르기">`:''}${i+1}부대</span><span class="sq-bar"><i style="width:${Math.round(n.n/SQUAD_MAX*100)}%"></i></span><span class="sq-n">${fmt(n.n)}<small>/${fmt(SQUAD_MAX)}</small></span><span class="sq-d${n.d>=50?' hi':''}" title="이 부대의 훈련도"><i style="width:${Math.round(n.d)}%"></i><b>훈련도 ${Math.round(n.d)}</b></span>${sqCmdChip(r,k,i,n)}
    <span class="sq-acts">${r.id===UI.region&&!rcWhy(r,k)&&n.n<SQUAD_MAX&&meOf()&&meOf().location===r.id?`<button class="tiny sq-add" onclick="squadRecruitUI('${k}',${i})" title="이 부대에 병사를 채웁니다 (징병)">➕ 충원</button>`:''}<button class="tiny" ${n.n<20||sqLocked(r,n)?'disabled':''} onclick="squadSplitUI(${r.id},'${k}',${i})" title="떼어 내거나 여러 부대로 나눕니다">✂ 나누기</button>${canCmdSquad(r.id)?`<button class="tiny sq-dis" onclick="squadDisbandUI(${r.id},'${k}',[${i}])" title="이 부대를 통째로, 또는 원하는 인원만 고향으로 돌려보냅니다 (행동력 없음)">🏳 해산</button>`:''}</span></div>`).join('')}${multi?`<div class="sq-foot"><button class="tiny" id="sqm-${r.id}-${k}" ${ck.size>=2?'':'disabled'} onclick="squadMergeChecked(${r.id},'${k}')">⛓ 고른 부대 합치기${ck.size?` (${ck.size})`:''}</button>${canCmdSquad(r.id)?`<button class="tiny sq-dis" onclick="squadDisbandChecked(${r.id},'${k}')">🏳 고른 부대 해산</button>`:''}<button class="tiny" onclick="sqCheckAll(this)">✔ 모두 고르기</button><span class="small muted sq-tip">줄을 누른 채 아래로 끌면 이어서 골라집니다</span></div>`:''}</div>`;}
function sqCheckAll(b){const L=[...b.closest('.sq-list').querySelectorAll('.sq-cb')],on=L.some(c=>!c.checked);for(const c of L)if(c.checked!==on){c.checked=on;c.dispatchEvent(new Event('change',{bubbles:true}));}b.textContent=on?'✖ 모두 풀기':'✔ 모두 고르기';}
// 부대 줄의 지휘관 칸
function sqCmdChip(r,k,i,x){const o=x.c&&OFF(x.c);if(!canCmdSquad(r.id))return `<button class="tiny sq-cmd ask${o?' on':''}" onclick="sqCmdUI(${r.id},'${k}',${i})" title="지휘관은 ${esc(cmdBossWord(r))}이 정합니다 · 누르면 건의할 수 있습니다">${o?`${uic('cmLeader')} ${esc(o.name)}${o.id===G.me?' (나)':''} <small>호흡 ${Math.round(x.h||0)}</small>`:uic('cmLeader')+' 지휘관 없음'}</button>`;return `<button class="tiny sq-cmd${o?' on':''}" onclick="sqCmdUI(${r.id},'${k}',${i})" title="${o?`${esc(o.name)}이(가) 맡은 부대 · 지휘 호흡 ${Math.round(x.h||0)}/100 — 달마다 쌓여 전투·훈련 보너스가 커집니다`:'이 부대를 맡을 인재를 고릅니다'}">${o?`${uic('cmLeader')} ${esc(o.name)} <small>호흡 ${Math.round(x.h||0)}</small>`:uic('cmLeader')+' 지휘관'}</button>`;}
function sqCmdUI(rid,k,i){const r=R(rid),a=squadsOf(r,k),x=a[i];if(!x)return;const offs=officersOf(r.owner).filter(o=>cmdOK(r,o.id)).sort((p,q)=>ST(q,'lead')-ST(p,'lead'));
  const cur=x.c&&OFF(x.c);
  const rows=offs.map(o=>{const used=cmdUsed(o),cap=cmdCap(o),me=o.id===x.c,full=!me&&used>=cap,cb=cmdBonus(o,me?x.h:0),parts=cmdCapParts(o).map(p=>p[0]).join(' · ');
    return `<div class="sqc-row${me?' on':''}${full?' full':''}">${portraitHTML(o,38)}<div class="sqc-main"><b>${esc(o.name)}</b> <small class="muted">통솔 ${ST(o,'lead')}</small>
      <div class="small">맡은 부대 <b>${used}</b>/${cap} <span class="muted" title="${parts}">(${parts})</span></div>
      <div class="small muted">맡기면 공격 +${Math.round(cb.atk*100)}% · 사기 +${Math.round(cb.mor)}${me?'':' · 지휘 호흡 0부터'}</div></div>
      ${me?'<b class="small">맡는 중</b>':`<button class="small${full?'':' primary'}" ${full?'disabled':''} data-o="${o.id}">${full?'자리 없음':'맡기기'}</button>`}</div>`;}).join('')||'<p class="muted">이 고을에 우리 인물이 없습니다.</p>';
  modal(`<h2>⚑ ${esc(UT[k].name)} ${i+1}부대 지휘관</h2><p class="small muted">${fmt(x.n)}명 · 훈련도 ${Math.round(x.d)}${cur?` · 지금 지휘관 <b>${esc(cur.name)}</b> (지휘 호흡 ${Math.round(x.h||0)}/100)`:''}</p>
    <p class="small">지휘관이 함께 싸우면 통솔만큼 공격이 세지고 사기가 오릅니다. <b>지휘 호흡</b>은 같은 지휘관 밑에서 달마다 쌓여 보너스를 키우고 훈련도 빨라집니다. 지휘관을 바꾸면 지휘 호흡은 0부터.</p>
    <div class="sqc-list">${rows}</div><div class="modal-btns">${cur?'<button id="sqc-off">지휘에서 빼기</button>':''}<button onclick="closeModal()">닫기</button></div>`,box=>{
    box.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{closeModal();squadDo(()=>setSquadCmd(rid,k,i,+b.dataset.o));});
    const off=box.querySelector('#sqc-off');if(off)off.onclick=()=>{closeModal();squadDo(()=>setSquadCmd(rid,k,i,null));};});}
function squadDo(fn){const res=fn();toast(res.msg);if(res.ok)sfx('click');refreshAll();}
async function squadMergeUI(rid,k,i){const a=squadsOf(R(rid),k);const others=a.map((n,j)=>j).filter(j=>j!==i);let j=others[0];
  if(others.length>1){const v=await ask(`⛓ ${UT[k].name} ${i+1}부대에 합치기`,`<p class="small">어느 부대를 합칠까요? (최대 ${fmt(SQUAD_MAX)}명 — 넘는 만큼은 그 부대에 남습니다)</p>`,[...others.map(x=>({label:`${x+1}부대 (${fmt(a[x])}명)`,value:x+1})),{label:'그만두기',value:0}]);if(!v)return;j=v-1;}
  squadDo(()=>squadMerge(rid,k,i,j));}
// 징병할 때 어느 부대에 넣을지 고르는 칸. UI.rcTo = {key:'고을|병과', v:부대 번호 | 'new' | null(아직 안 고름)}
const rcToOf=(r,k)=>{const t=UI.rcTo;if(!t||t.key!==r.id+'|'+k)return null;const a=r.troops[k]>0?squadsOf(r,k):[];return t.v==='new'||a[t.v]&&a[t.v].n<SQUAD_MAX?t.v:null;};
function rcToSet(rid,k,v){UI.rcTo={key:rid+'|'+k,v};document.querySelectorAll('.rc-to').forEach(e=>{const t=document.createElement('div');t.innerHTML=rcToHTML(R(rid),k);if(e.dataset.k===k)e.replaceWith(t.firstChild);});if(UI._rcToCb)UI._rcToCb();}
function rcToHTML(r,k){const a=r.troops[k]>0?squadsOf(r,k):[],v=rcToOf(r,k),b=(x,t,s,dis)=>`<button type="button" class="rc-tb${v===x?' on':''}" ${dis?'disabled':''} onclick="rcToSet(${r.id},'${k}',${x==='new'?"'new'":x})"><b>${t}</b><small>${s}</small></button>`;
  if(!a.length)return `<div class="rc-to" data-k="${k}"><span class="small muted">${UT[k].name} 부대가 아직 없어 새 부대로 모입니다</span></div>`;
  return `<div class="rc-to" data-k="${k}"><span class="small">넣을 부대</span>${a.map((x,i)=>{const o=x.c&&OFF(x.c),full=x.n>=SQUAD_MAX;return b(i,`${i+1}부대 충원`,`${fmt(x.n)}/${fmt(SQUAD_MAX)}명${full?' · 가득 참':''}${o?' · '+esc(o.name):''}`,full);}).join('')}${b('new','➕ 새 부대','훈련도 0부터')}</div>`;}
// 같은 병과 부대가 이미 있는데 어디에 넣을지 고르지 않았으면 묻는다. 그만두면 false
async function rcToAsk(r,k,n){const a=r.troops[k]>0?squadsOf(r,k):[],v=rcToOf(r,k);if(!a.length)return null;if(v!=null)return v;const L=a.map((x,i)=>({x,i})).filter(q=>q.x.n<SQUAD_MAX);if(!L.length)return 'new';
  const res=await ask(`${UT[k].name} ${fmt(n)}명 — 어느 부대에 넣을까요?`,`<p>이 고을에는 이미 <b>${esc(UT[k].name)}</b> 부대가 있습니다. 있던 부대를 충원할 수도, 새 부대를 만들 수도 있습니다.</p><p class="small muted">충원하면 새 병사가 섞여 그 부대의 훈련도가 조금 내려가고, 지휘관은 그대로입니다. 한 부대는 ${fmt(SQUAD_MAX)}명까지이고 넘치는 병사는 새 부대가 됩니다.</p>`,
    [{label:'그만두기',value:0},{label:'새 부대로',value:'new'},...L.slice(0,6).map((q,j)=>{const p=recruitPlace(a,n,q.i)[q.i],o=q.x.c&&OFF(q.x.c);return {label:`${q.i+1}부대 충원 (${fmt(q.x.n)} → ${fmt(p.n)}명 · 훈련도 ${Math.round(q.x.d)} → ${Math.round(p.d)}${o?' · '+o.name:''})`,value:q.i+1,cls:j===0?'primary':''};})]);
  return !res?false:res==='new'?'new':res-1;}
// 부대 창에서 바로 징병: 고른 부대(없으면 자리가 남은 끝 부대)를 채우고, 넘치면 새 부대
async function squadRecruitUI(k,at){const r=R(UI.region),N=G.nations[G.player],mx=maxRecruit(r),a=squadsOf(r,k),free=a.map((x,i)=>i).filter(i=>a[i].n<SQUAD_MAX);
  UI.rcTo={key:r.id+'|'+k,v:at!=null&&free.includes(at)?at:free.length?free[free.length-1]:'new'};const room=()=>{const v=rcToOf(r,k),x=v==='new'||v==null?null:a[v];return x?SQUAD_MAX-x.n:Math.min(SQUAD_MAX,500);};
  if(mx<10){toast('징병 가능한 인구가 없습니다 (달마다 다시 찹니다)');return;}
  const fill=room();UI._sqn=fitRecruitN(r,k,Math.max(10,Math.floor(fill/10)*10));
  const offSel=officerSelect(r.id,'cha','off-sqrc');let oid=+((offSel.match(/<option value="(\d+)" selected/)||[])[1]||0)||null;
  const info=()=>{const n=UI._sqn,lv=false,cost=Math.round(UT[k].cost*n/100),ap=recruitAP(n,lv);const after=recruitPlace(a,n,rcToOf(r,k));return `금전 <b class="${purseHave(r,'recruit',OFF(oid),k)<cost?'cost-lack':''}">${fmt(cost)}</b> <small class="muted">/ 쓸 수 있는 ${fmt(Math.floor(purseHave(r,'recruit',OFF(oid),k)))}</small> · 행동력 <b class="${N.ap<ap?'cost-lack':''}">${ap}</b> · 뽑은 뒤: ${after.map((x,i)=>`${i+1}부대 ${fmt(x.n)}`).join(' · ')}`;};
  const p=ask(`➕ ${UT[k].name} 징병`,`<p class="small">징병 가능 <b>${fmt(mx)}</b>명 · 지금 ${a.length?a.map((x,i)=>`${i+1}부대 ${fmt(x.n)}명`).join(' · '):'부대 없음'} · 부대 최대 ${fmt(SQUAD_MAX)}명</p>${rcToHTML(r,k)}
    <div class="line">${offSel}<input type="number" id="sq-rc-n" min="10" step="10" max="${mx}" value="${UI._sqn}" style="width:90px">명 ${[100,300,500,1000].map(v=>`<button class="small sq-q" data-q="${v}" ${v>mx?'disabled':''}>${v}</button>`).join('')}<button class="small" id="sq-fill">고른 부대 채우기</button><button class="small" id="sq-max">최대</button></div><p class="small" id="sq-info">${info()}</p>`,[{label:'그만두기',value:0},{label:'징병',value:1,cls:'primary'}]);
  const inp=$('sq-rc-n'),upd=v=>{UI._sqn=clampN(Math.floor((+v||0)/10)*10,10,mx);if(v!==undefined)inp.value=UI._sqn;$('sq-info').innerHTML=info();};
  if(inp){inp.oninput=()=>{UI._sqn=clampN(Math.floor((+inp.value||0)/10)*10,10,mx);$('sq-info').innerHTML=info();};$('sq-fill').onclick=()=>upd(Math.max(10,room()));UI._rcToCb=()=>{if($('sq-info'))$('sq-info').innerHTML=info();};document.querySelectorAll('.sq-q').forEach(q=>q.onclick=()=>upd(+q.dataset.q));$('sq-max').onclick=()=>upd(mx);}
  const offId=$('off-sqrc')?+$('off-sqrc').value:null;const sel=$('off-sqrc');oid=offId;if(sel)sel.onchange=()=>{oid=+sel.value;$('sq-info').innerHTML=info();};
  const v=await p,to=rcToOf(r,k);UI._rcToCb=null;UI.rcTo=null;if(!v)return;if(!oid){toast('담당할 인물이 없습니다');return;}
  const wo=OFF(oid),ap0=wo?wo.ap||0:0,res=recruit(G.player,r.id,oid,k,UI._sqn,a.length&&to!=null?to:undefined);if(res.ok)res.msg+=apUsed(wo,ap0);toast(res.msg,3500);resSfx(res,'recruit');if(res.ok)logMsg(`${r.displayName}: ${res.msg}`);refreshAll();}
function runDrill(k){const sel=$('off-drill');if(!sel){toast('담당할 인물이 없습니다');return;}const ck=(UI.sqChk&&UI.sqChk[UI.region+'|'+k]);const wo=OFF(+sel.value),ap0=wo?wo.ap||0:0,res=drillUnit(G.player,UI.region,+sel.value,k,focusOf('drill'),ck&&ck.size?[...ck]:null);if(res.ok)res.msg+=apUsed(wo,ap0);toast(res.msg,3500);resSfx(res,'drill');if(res.ok)logMsg(`${R(UI.region).displayName}: ${res.msg}`);refreshAll();}
function runElite(k){const sel=$('off-drill');if(!sel){toast('담당할 인물이 없습니다');return;}const wo=OFF(+sel.value),ap0=wo?wo.ap||0:0,res=makeElite(G.player,UI.region,+sel.value,k);if(res.ok)res.msg+=apUsed(wo,ap0);toast(res.msg,4000);resSfx(res,'recruit');if(res.ok)logMsg(`${R(UI.region).displayName}: ${res.msg}`,'big');refreshAll();}
// 비용 표시: 창고가 모자라면 빨간 글씨
function costTag(label,need,have){const lack=(have||0)<need;return `<span class="${lack?'cost-lack':'cost-ok'}" title="${lack?'지금 쓸 수 있는 것이 '+fmt(Math.floor(have||0))+'뿐이라 '+fmt(need-(have||0))+' 모자랍니다':''}">${label} ${fmt(need)}</span>`;}
function lackLine(r,g,f){if(!g&&!f)return '';const s=[g?`금전 ${fmt(g-(r.gold||0))}`:'',f?`식량 ${fmt(f-(r.food||0))}`:''].filter(Boolean).join(' · ');return `<p class="lack-note">⚠ ${esc(r.displayName)} 창고에 ${s} 모자랍니다 (창고: 금전 ${fmt(r.gold||0)} · 식량 ${fmt(r.food||0)}). ${canSupplyAsk(r.id)?`다른 고을에 지원을 청하세요. <button class="small" onclick="supplyDialog(${r.id})">🙏 지원 요청</button>`:'다른 고을에서 수송해 오세요.'}</p>`;}
// 병과 카드: 그림·비용·능력·상성
const CLS_NAME={inf:'보병',spear:'창병',shield:'방패병',archer:'궁병',cav:'기병',hacav:'궁기병',support:'지원'};
const CLS_MATCH={inf:{g:['spear','archer'],b:['cav','hacav']},spear:{g:['cav'],b:['archer','inf']},shield:{g:['archer','hacav'],b:['inf','cav']},archer:{g:['inf','spear'],b:['cav','shield']},cav:{g:['archer','hacav'],b:['spear']},hacav:{g:['inf','spear'],b:['shield','archer']},support:{g:[],b:['cav']}};
// 고른 병과의 자세한 능력·상성 (징병 칸 아래 한 곳에만)
const unitPt=(v,mx)=>Math.min(100,Math.round(v/mx*100));// 병과 능력을 100점 만점으로
function unitDetail(k,r){const u=UT[k];if(!u)return '';const m=CLS_MATCH[u.cls]||{g:[],b:[]},bar=(v,max,col)=>`<i style="width:${Math.min(100,v/max*100)}%;background:${col}"></i>`;
  return `<div class="ud-head"><img src="${encodeURI(posePath(unitSprites(G.player,k)[0]))}" alt=""><div><b>${REGION_UNITS[k]?'★ ':''}${u.name}</b> <small class="muted">${CLS_NAME[u.cls]} · 100명 ${u.cost}금 · 주둔 ${fmt((r.troops||{})[k]||0)}</small>${REGION_UNITS[k]?`<div class="small uc-why">고을 특산 — ${REGION_UNITS[k].why}</div>`:''}${u.note?`<div class="small uc-why">${u.note}</div>`:''}</div></div>
    <span class="uc-bars">${[['공격',u.atk,4,'#e0715e'],['방어',u.def,4.2,'#6fa8d9'],['속도',u.spd,122,'#9fd68a']].map(([l,v,mx,c])=>`<span>${l}</span><span class="ub">${bar(v,mx,c)}</span><b class="uc-v">${unitPt(v,mx)}</b>`).join('')}</span><div class="small muted">100이 최고 · 체력 ${u.hp}${u.range?` · 사거리 ${u.range}`:''}${u.vsCav?` · 기병에게 공격 ×${u.vsCav}`:''}</div>
    <div class="uc-m">${m.g.length?`<em class="good">▲ 강함: ${m.g.map(x=>CLS_NAME[x]).join('·')}</em>`:''} ${m.b.length?`<em class="bad">▼ 약함: ${m.b.map(x=>CLS_NAME[x]).join('·')}</em>`:''}</div>`;}
function unitCard(k,sprite,on,r){const u=UT[k],m=CLS_MATCH[u.cls]||{g:[],b:[]},bar=(v,max,col)=>`<i style="width:${Math.min(100,v/max*100)}%;background:${col}"></i>`;
  return `<button class="unit-card${on?' on':''}" data-unit="${k}" title="${u.name}: 체력 ${u.hp} · 공격 ${u.atk} · 방어 ${u.def} · 걸음 ${u.spd}${u.range?' · 사거리 '+u.range:''}${u.vsCav?' · 기병에게 ×'+u.vsCav:''}">
    <span class="uc-img"><img src="${encodeURI(posePath(sprite))}" alt=""></span><b>${REGION_UNITS[k]?'★ ':''}${u.name}</b>${REGION_UNITS[k]?`<small class="uc-why" title="${REGION_UNITS[k].why}">고을 특산</small>`:''}<small>${CLS_NAME[u.cls]} · 100명 ${u.cost}금</small>
    <span class="uc-bars">${[['공',u.atk,4,'#e0715e'],['방',u.def,4.2,'#6fa8d9'],['속',u.spd,122,'#9fd68a']].map(([l,v,mx,c])=>`<span>${l}</span><span class="ub">${bar(v,mx,c)}</span><b class="uc-v">${unitPt(v,mx)}</b>`).join('')}</span>
    <span class="uc-m">${m.g.length?`<em class="good">▲ ${m.g.map(x=>CLS_NAME[x]).join('·')}</em>`:''}${m.b.length?`<em class="bad">▼ ${m.b.map(x=>CLS_NAME[x]).join('·')}</em>`:''}</span>
    <small class="muted">주둔 ${fmt((r.troops||{})[k]||0)}</small></button>`;}
function _renderPlace(){
  const pp=$('place-panel');const r=R(UI.region);
  if(!UI.place){pp.innerHTML=`<div class="cmd"><h4>마을 둘러보기</h4><p>건물이나 시설 단추를 눌러 명령할 수 있습니다. 마을의 성장과 전쟁 피해는 건물과 주민의 모습에 반영됩니다.</p></div>`;return;}
  const p=PLACES.find(x=>x.id===UI.place);const N=G.nations[G.player];
  let h=`<div class="place-head"><button onclick="UI.closePlace()">← 시설 목록</button><span class="pl-img" style="background-image:url(&quot;${encodeURI(scenePath(G.player,placeScene(p,r)))}&quot;)"></span><b>${placeName(p,r)}</b><small class="muted">${PLACE_DESC[p.id]||''}</small></div>`;
  // 내가 없는 고을: 그곳 인물이 방침대로 맡는다 (출정·수송은 왕이라면 명령할 수 있다)
  if(p.id==='prison'&&typeof prisonHTML==='function'){h+=prisonHTML(r);pp.innerHTML=h;return;}
  if(p.id==='home'&&typeof homeHTML==='function'){h+=homeHTML(r);pp.innerHTML=h;return;}
  if(p.id==='mount'){h+=huntHTML(r);pp.innerHTML=h;return;}
  if(PLACE_HTML[p.id]){pp.innerHTML=h+PLACE_HTML[p.id](r);return;}if(p.id==='spa'){h+=spaHTML(r);pp.innerHTML=h;return;}if(p.id==='shrine'){h+=omHTML(r)+vocHTML('sham',r);pp.innerHTML=h;return;}if(p.id==='temple')h+=vocHTML('monk',r);if(p.id==='clinic')h+=spaNearHTML(r);
  if(!canManage(r.id)){const gov=r.governor?OFF(r.governor):null;const me=meOf();
    h+=`<div class="cmd"><h4>위임 중인 고을</h4><p>${gov?`태수 <b>${esc(cJo(gov.name,'이','가'))}</b>`:'이곳 인물들이'} 고을 방침에 따라 내정을 맡습니다. 직접 명령하려면 이 고을로 가야 합니다. 현재 위치: ${me&&me.location?esc(R(me.location).displayName):'알 수 없음'}.</p>
      ${isKing()?`<div class="line" style="flex-wrap:wrap;gap:4px">${Object.entries(POLICIES).map(([k,l])=>`<button class="small" title="${POLICY_DESC[k]}" onclick="setPolicy('${k}')" ${(r.policy||'balance')===k?'class="primary"':''}>${l}</button>`).join('')}<button onclick="setPolicy('manual')" ${r.policy==='manual'?'class="primary"':''}>${uic('plSelf')} 맡기지 않음</button></div>${authHTML(r)}`:'<p class="small muted">방침은 왕이 정합니다.</p>'}
      <div class="line" style="margin-top:6px"><button class="primary" onclick="goThere(${r.id})">🚶 내가 이곳으로 가기</button>${isKing()&&r.owner===G.player?`<button onclick="delegPolicyModal(${r.id})">🏯 고을 방침</button>`:''}</div></div>`;
    if(canCommand(r.id))for(const c of p.cmds){if(c==='march')h+=`<div class="cmd"><h4>출정 (왕 명령)</h4><p>이 고을의 군대를 보냅니다.</p><button class="primary" onclick="marchDialog(${r.id})">출정 편성</button></div>`+(p.id==='barracks'?(typeof raidCardHTML==='function'?raidCardHTML(r):'')+remoteSquadsHTML(r):'');if(c==='transfer')h+=`<div class="cmd"><h4>수송 (왕 명령)</h4><p>이 고을의 병력·물자·백성을 옮깁니다.</p><button class="primary" onclick="transferDialog(${r.id})">수송 편성</button></div>`;}
    if(p.id==='port'&&canCommand(r.id)&&typeof voyHTML==='function')h+=voyHTML(r);/* 왕은 멀리서도 배를 띄운다 */
    pp.innerHTML=h;return;}
  for(const c of p.cmds){
    if(c==='research'){h+=researchHTML(r);continue;}
    if(c==='engine'||c==='ship'){const cm=CMD[c],keys=c==='engine'?ENGINE_KEYS.filter(k=>k!=='hwacha'||techFromOK(G.player,'t_hwacha')):SHIP_KEYS,g=gearOf(r);
      h+=`<div class="cmd"><h4>${cm.name}<span class="small muted">행동력 1</span></h4><p>${cm.desc}</p>
        <div class="gear-pick">${keys.map((k,i)=>{const lk=!techGearOK(G.player,k),first=keys.find(x=>techGearOK(G.player,x));return `<label class="gear-card${lk?' locked':''}" ${lk?`title="대장간에서 ${cJo(TECHS[TECH_OF_GEAR[k]].name,'을','를')} 연구하면 만들 수 있습니다"`:''}><input type="radio" name="gk-${c}" value="${k}" ${k===first?'checked':''} ${lk?'disabled':''}>${lk?'<span class="gc-lock">🔒 연구 필요</span>':''}<img src="${encodeURI(ASSET+GEAR[k].img)}" alt=""><b>${GEAR[k].name}</b><span class="small">금전 ${GEAR[k].cost} · 보유 ${g[k]||0}</span><span class="small muted">${GEAR[k].desc}</span></label>`;}).join('')}</div>
        <div class="line">${officerSelect(r.id,cm.stat,'off-'+c)}<button class="primary" onclick="runGear('${c}')" ${N.ap<=0?'disabled':''}>${c==='engine'?'제작':'건조'}</button></div></div>`;continue;}
    if(CMD[c]){const cm=CMD[c];const fo=FOCUS_CMDS.includes(c)?focusOf(c):1,gc=cm.cost*fo,fc=c==='relief'?600*fo:0;const pw=pickOff('off-'+c)||meOf(),ph=purseHave(r,c,pw),lg=ph<gc,lf=fc>0&&(r.food||0)<fc;
      h+=`<div class="cmd${lg||lf?' lacking':''}" data-cg="${gc}" data-cf="${fc}"><h4>${c==='search'?uic('findTalent2')+' ':''}${cm.name}<span class="small">${gc?costTag('금전',gc,ph):''}${fc?(gc?' · ':'')+costTag('식량',fc,r.food):''} · 행동력 ${fo*cmdAP(c)}</span></h4><p>${cm.desc} <span class="small muted">(담당 인물의 특기에 따라 효과가 달라집니다.)</span></p>${gc?purseLine(r,c,pw):''}<div class="line">${officerSelect(r.id,cm.stat,'off-'+c)}${FOCUS_CMDS.includes(c)?focusPick(c):''}<button class="primary${lg||lf?' lack':''}" onclick="runCmd('${c}')" ${N.ap<fo*cmdAP(c)?'disabled':''}>실행</button></div>${lg?purseWhy(r,c,pw,gc):''}${lackLine(r,lg&&(r.gold||0)<gc?gc:0,lf?fc:0)}</div>`;continue;}
    if(c==='recruit'){const mx=maxRecruit(r);
      const ks=recruitTypes(G.player,r),ou=orderUnitAt(r),sel=UI.rcType&&ks.includes(UI.rcType)?UI.rcType:ou&&ks.includes(ou)?ou:ks[0];const spk=ks.filter(k=>REGION_UNITS[k]);
      h+=`<div class="cmd"><h4>징병<span class="small muted" id="rc-ap">행동력 1</span></h4><p class="small">징병 가능 <b>${fmt(mx)}</b>명 · 병과를 누르고 인원을 정하세요 · 500명까지 ⚡1, 1,500명까지 ⚡2, 그 위 ⚡3</p>
      <p class="small muted" style="margin:2px 0">★ 표시 병과는 해당 고을에서만 징병할 수 있습니다.${spk.length?'':' · 이 고을에는 특산 병과가 없습니다'}</p>
      <div class="unit-names">${ks.map(k=>`<button class="un-chip${k===sel?' on':''}${REGION_UNITS[k]?' sp':''}${k===ou?' od-unit':''}" data-unit="${k}" title="${CLS_NAME[UT[k].cls]} · 100명 ${UT[k].cost}금">${REGION_UNITS[k]?'★':''}${UT[k].name}</button>`).join('')}${recruitTypesAll(G.player,r).filter(k=>!ks.includes(k)).map(k=>`<span class="un-chip locked" title="대장간에서 ${cJo(TECHS[TECH_OF_UNIT[k]].name,'을','를')} 연구하면 징병할 수 있습니다">🔒${UT[k].name}</span>`).join('')}</div>${recruitTypesAll(G.player,r).some(k=>!ks.includes(k))?'<p class="small muted" style="margin:2px 0">🔒 표시 병과는 대장간에서 병기를 연구하면 징병할 수 있습니다.</p>':''}
      <input type="hidden" id="rc-type" value="${sel}">
      <div class="rc-run"><div class="line"><input id="rc-n" type="number" min="10" step="10" value="${fitRecruitN(r,sel,500)}" style="width:72px">명 <span class="quick">${[100,300,500,1000].map(n=>`<button class="small" data-rcn="${n}">${n}</button>`).join('')}</span></div>
      <div class="line" style="margin-top:4px">${officerSelect(r.id,'lead','off-recruit')}<button class="primary" onclick="runRecruit()" ${pickAP('off-recruit')<=0?'disabled':''}>징병</button></div>
      <div id="rc-to-box">${rcToHTML(r,sel)}</div><p class="small" id="rc-info" style="margin:4px 0 0"></p></div>
      <div id="rc-detail" class="rc-detail">${unitDetail(sel,r)}</div>
      <p class="small muted" style="margin:4px 0">⚔ 상성: 창병 ▶ 기병 ▶ 궁병 ▶ 보병·창병 · 방패병은 화살에 강함 · 궁기병은 보병을 맴돌며 쏨</p></div>`;}
    if(c==='march')h+=`<div class="cmd"><h4>출정<span class="small muted">행동력 1</span></h4><p>군대를 적의 고을로 보냅니다. 이웃 고을에는 이달 말에 도착하며, 거리가 멀수록 더 오래 걸립니다.</p>${cmdAskTag(r.id)}<button class="primary" onclick="marchDialog(${r.id})">출정 편성</button></div>`;
    if(c==='transfer')h+=`<div class="cmd"><h4>수송</h4><p>우리 영토 안에서 병력·병기·식량·금전·백성·인물을 옮깁니다. 행동력은 들지 않습니다. 이웃 고을에는 바로 도착하며, 거리가 멀수록 더 오래 걸립니다.</p>${cmdAskTag(r.id)}<button class="primary" onclick="transferDialog(${r.id})">수송 편성</button></div>`+supplyCardHTML(r);
    if(c==='court'){const cap=G.nations[G.player].capital===r.id;h+=`<div class="cmd court"><h4>${cap?'왕의 집무실':'관청 집무실'}</h4><div class="court-grid">
      ${courtBtns(r)}</div>
      <div class="line small" style="margin-top:8px;flex-wrap:wrap;gap:4px"><span class="muted">행동력을 다 쓰면</span>${[['ask','넘기기 전에 묻기'],['auto','다음 달로 자동 진행'],['never','이달에 머물기']].map(([k,l])=>`<button class="small ${(G.apAuto||'ask')===k?'primary':''}" onclick="G.apAuto='${k}';refreshAll()">${l}</button>`).join('')}</div></div>`;continue;}
    if(c==='tax'&&G.nations[G.player].capital===r.id&&isKing())h+=`<div class="cmd"><h4>🏯 도읍의 기틀</h4><p>기틀을 하나 골라 다섯 단계까지 다집니다. ${cfTag(r)||'<b>아직 정하지 않았습니다.</b>'}</p><button class="primary" onclick="cfDialog()">기틀 보기</button></div><div class="cmd"><h4>세율 (나라 전체)</h4><p>세율이 높으면 세금 수입이 늘고 민심이 매달 떨어집니다. 세율을 낮추면 민심이 오릅니다.</p>${taxHTML()}</div>
      <div class="cmd"><h4>🐎 도읍 자동 보급</h4><p>금전과 식량은 고을마다 따로 보관하며, 세금의 2할은 도읍에 보냅니다. 자동 보급을 켜면 도읍에서 부족한 급료와 군량을 보내고, 창고가 거의 빈 고을에는 내정에 쓸 금전도 최대 120까지 보냅니다. 도읍에는 최소 500을 남기며 식량은 수송 중 4분의 1이 줄어듭니다. 자동 보급을 끄면 직접 수송해야 합니다.</p>
        <div class="line"><button onclick="G.autoSupply=true;refreshAll()" ${G.autoSupply!==false?'class="primary"':''}>켜기</button><button onclick="G.autoSupply=false;refreshAll()" ${G.autoSupply===false?'class="primary"':''}>끄기 (고을마다 직접)</button></div></div>`;
    if(c==='governor'){const offs=officersOf(G.player).filter(o=>o.location===r.id);
      const gv=r.governor?OFF(r.governor):null;
      if(!isKing()){h+=govAskHTML(r,gv,offs);continue;}
      h+=`<div class="cmd"><h4>태수 임명</h4><p>태수는 고을의 치안을 높이고 매달 휘하 인물에게 일을 맡깁니다. 정치가 높을수록 더 많은 일을 맡길 수 있고, 관등이 높으면 이웃 고을까지 관할합니다. <b>우리 고을 어디든</b> 태수를 임명할 수 있습니다. 다른 고을에 있는 인물은 새 임지로 보냅니다.</p>${govHTML(r)}</div>`;}
    if(c==='rename')h+=renameCard(r);
  }
  if(p.id==='inn'){const rs=banquetRonin(r.id),gs=[...rs,...banquetGuests(r.id)],me=meOf(),here_=me&&me.location===r.id;
    h+=`<div class="cmd banquet"><h4>🍶 연회 베풀기 <span class="small muted">행동력 1 · 내 매력이 높을수록 효과가 큼</span></h4>
      <p class="small">이 고을에 이 고을의 아군 인물들을 불러 잔치를 엽니다. 손님 모두와 친밀이 오르고 충성도 오릅니다${isKing()?'':' (왕이 아니면 충성은 절반)'}. 손님끼리도 가까워지고, 고을 민심도 조금 오릅니다. <b>이 고을에서 찾은 무소속 인재</b>도 함께 와서 친밀이 오릅니다.</p>
      <div class="guest-row">${gs.length?gs.slice(0,10).map(o=>`<span class="guest" title="${esc(o.name)} · ${o.ron?`무소속 · 친밀 ${Math.round(o.bond||0)}`:`친밀 ${me?bondOf(me,o):'-'} · 충성 ${o.king?'-':Math.round(o.loyalty)}`}">${portraitHTML(o,30)}<small>${esc(o.name)}${o.ron?'<br><em>무소속</em>':''}</small></span>`).join('')+(gs.length>10?`<span class="small muted">외 ${gs.length-10}명</span>`:''):'<span class="small muted">부를 인물이 없습니다</span>'}</div>
      <div class="line" style="gap:6px;flex-wrap:wrap;margin-top:6px">${Object.entries(BANQUET).map(([k,b])=>`<button class="${k==='grand'?'primary':''}" onclick="runBanquet('${k}')" ${!here_||!gs.length||N.ap<=0||N.gold<b.gold||N.food<b.food?'disabled':''}>${k==='grand'?'🎎':'🍶'} ${b.name} <span class="small">금전 ${b.gold} · 식량 ${b.food}</span></button>`).join('')}</div>
      ${here_?'':'<p class="small muted">연회는 내가 이 고을에 있어야 열 수 있습니다.</p>'}</div>`;}
  if(p.id==='inn'){if(typeof treatHTML==='function')h+=treatHTML(r);h+=friendHTML(r);h+=recruitHTML(r);if(typeof inviteHTML==='function'&&meOf()&&meOf().location===r.id)h+=inviteHTML('inn');if(typeof innMateHTML==='function')h+=innMateHTML(r);h+=`<div class="cmd"><h4>📋 주막 의뢰<span class="small">${questN(r)}건 · 명성과 보물을 얻는 일</span></h4>${questListHTML(r)}</div>`;h+=huntInnHTML(r);}
  if(p.id==='inn'){const here=G.ronin.filter(x=>x.location===r.id);h+=`<div class="cmd"><h4>🎋 재야 인물 소문</h4><p>${here.length?here.map(x=>`${esc(cJo(x.name,'이','가'))} 이 근처에 머문다고 한다. (${esc(x.role)})`).join('<br>'):'특별한 소문은 없다.'}</p></div>`;}
  if((p.id==='office'||p.id==='alms')&&typeof largessHTML==='function')h+=largessHTML(r);
  if(p.id==='office'&&typeof exactHTML==='function')h+=exactHTML(r);if(p.id==='office')h+=leaveCardHTML(r);
  if(p.id==='barracks'&&typeof raidCardHTML==='function'&&canCommand(r.id))h+=raidCardHTML(r);
  if(p.id==='shop')h+=grainHTML(r)+shopHTML(r);
  if(p.id==='port'&&typeof voyHTML==='function')h+=voyHTML(r);
  if(p.id==='barracks')h+=unitsHTML(r);
  if(p.id==='smith')h+=craftHTML(r);if(p.id==='inn')h+=wineHTML(r);
  if(p.id==='clinic')h+=opiClinicHTML(r);/* 다친 인물은 「의술」 칸에서 함께 본다 (medic.js) */
  const scr=scrollParent(pp),st0=scr?scr.scrollTop:0;
  pp.innerHTML=h;cmdAccordion(pp,p.id);if(scr)scr.scrollTop=st0;grainBind();recruitBind(document);
  const rt=$('rc-type'),rn=$('rc-n');if(rt){const upd=()=>{const so=$('off-recruit')&&OFF(+$('off-recruit').value),lv=hasSkill(so,'levy');const n=Math.floor((+rn.value||0)/10)*10,need=Math.round(UT[rt.value].cost*n/100*(lv?.75:1)),have=Math.floor(purseHave(r,'recruit',so,rt.value)),lack=have<need;
      const apn=recruitAP(n,lv),apLack=apn>pickAP('off-recruit');$('rc-ap').innerHTML=`행동력 <b class="${apLack?'cost-lack':''}">${apn}</b>`;
      $('rc-info').innerHTML=(apLack?`<span class="lack-note">⚠ ${fmt(n)}명을 모으려면 행동력이 ${apn} 필요합니다 (담당 인물의 남은 행동력 ${pickAP('off-recruit')}) · </span>`:'')+`${costTag('금전',need,have)} 필요 · ${!so||so.id===G.me?'내가':esc(so.name)+'이(가)'} 쓸 수 있는 금전 <b style="color:${lack?'#ff8a7a':'#ffe9a8'}">${fmt(have)}</b>${purseLine(r,'recruit',so,rt.value)}${(()=>{const od=so&&orderOf(so.id);return od&&od.unit&&od.rid===r.id&&od.done<od.goal&&od.unit!==rt.value?`<div class="lack-note">명령은 ${UT[od.unit].name} 징병입니다. ${UT[rt.value].name}은(는) 진행에 들지 않습니다.</div>`:'';})()}${lack?purseWhy(r,'recruit',so,need,rt.value)||` <span class="lack-note">— ${fmt(need-have)} 모자랍니다. 다른 고을에서 수송해 오거나 인원을 줄이세요</span>`:''}`;
      const b=document.querySelector('[onclick="runRecruit()"]');if(b){b.classList.toggle('lack',lack||apLack);b.disabled=apLack;}};
    document.querySelectorAll('[data-unit]').forEach(c=>c.onclick=()=>{UI.rcType=c.dataset.unit;rt.value=c.dataset.unit;if(!UI.rcTouched){const so=$('off-recruit')&&OFF(+$('off-recruit').value);rn.value=fitRecruitN(r,c.dataset.unit,500,hasSkill(so,'levy'));}document.querySelectorAll('[data-unit]').forEach(x=>x.classList.toggle('on',x===c));$('rc-detail').innerHTML=unitDetail(c.dataset.unit,r);if($('rc-to-box'))$('rc-to-box').innerHTML=rcToHTML(r,c.dataset.unit);upd();});
    UI.rcTouched=false;document.querySelectorAll('[data-rcn]').forEach(b=>b.onclick=()=>{rn.value=b.dataset.rcn;UI.rcTouched=true;upd();});rn.oninput=()=>{UI.rcTouched=true;upd();};const os=$('off-recruit');if(os)os.addEventListener('change',upd);upd();}
}
// 행동의 결과에 맞는 소리: 잘 되면 그 일의 소리, 안 되면 낮은 소리
function resSfx(res,kind){if(res&&!res.ok&&res.msg&&!$('toast').hidden){/* 하지 못한 까닭은 붉게, 조금 더 오래 */const t=$('toast');if(!/\bans\b/.test(t.className))t.className='toast t-no';clearTimeout(UI.toastT);UI.toastT=setTimeout(()=>t.hidden=true,4500);}if(typeof actSfx!=='function'||!res)return;actSfx(res.ok?kind:'fail');}
function runCmd(c){const sel=$('off-'+c);if(!sel){toast('담당할 인물이 없습니다');return;}const dm=delegMode(+sel.value);const res=doCommand(G.player,c,UI.region,+sel.value,null,FOCUS_CMDS.includes(c)?focusOf(c,+sel.value):1,dm);toast(res.msg,/임무 [\d.,]+\//.test(res.msg)?4500:dm?3500:2500);if(res.order){resSfx(res,'ok');refreshAll();return;}resSfx(res,CMD_SFX[c]||'ok');if(res.ok){logMsg(`${R(UI.region).displayName}: ${CMD[c].name} — ${res.msg}`);}refreshAll();if(res.ok&&c==='search')citySet(R(UI.region));}
function runBanquet(k){const res=banquet(UI.region,k);toast(res.msg,5000);if(res.ok){logMsg(res.msg,'big');actSfx('banquet');}else actSfx('fail');refreshAll();}
function runGear(c){const sel=$('off-'+c);if(!sel){toast('담당할 인물이 없습니다');return;}const k=(document.querySelector(`input[name="gk-${c}"]:checked`)||{}).value;
  const dm=delegMode(+sel.value);const res=doCommand(G.player,c,UI.region,+sel.value,k,1,dm);toast(res.msg);resSfx(res,CMD_SFX[c]||'armory');if(res.ok&&!res.order)logMsg(`${R(UI.region).displayName}: ${CMD[c].name} — ${res.msg}`);refreshAll();}
async function runRecruit(){const sel=$('off-recruit');if(!sel){toast('담당할 인물이 없습니다');return;}const oid=+sel.value,k=$('rc-type').value,n=Math.floor((+$('rc-n').value||0)/10)*10,to=n>0?await rcToAsk(R(UI.region),k,n):null;if(to===false)return;const res=recruit(G.player,UI.region,oid,k,n,to==null?undefined:to);if(res.ok)UI.rcTo=null;toast(res.msg);resSfx(res,'recruit');if(res.ok)logMsg(`${R(UI.region).displayName}: ${res.msg}`);refreshAll();if(res.ok)citySet(R(UI.region));}
function schemePick(){const ids=G.regions.filter(t=>t.owner!==G.player&&plotAgents(G.player,t.id).length).map(t=>t.id);if(!ids.length){toast('계략을 쓸 수 있는 곳이 없습니다 (4걸음 안에 쉬는 인물 필요)');return;}if(UI.screen!=='strategy')enterStrategy();UI.pickOnMap({title:'계략을 쓸 곳 (첩보·내통·인재 빼 오기)',valid:ids,color:'#c79cff',onPick:id=>plotDialog(id)});}
function govAskHTML(r,gv,offs){const N=G.nations[G.player],cap=N.capital===r.id,noap=N.ap<=0,k=kingOf(G.player);
  const cands=offs.filter(o=>o.id!==G.me&&o.status==='active'&&!o.king&&(!gv||o.id!==gv.id)).sort((a,b)=>ST(b,'pol')-ST(a,'pol'));
  const pct=(id)=>Math.round(proposeOdds('gov',id,r.id)*100);
  return `<div class="cmd"><h4>태수</h4><p>지금 태수: <b>${gv?esc(gv.name):'없음'}</b>. 태수는 고을을 다스리며 휘하 인물에게 일을 맡깁니다. 관등이 높으면 이웃 고을까지 관할합니다.</p>
    <p class="small" style="color:#d9c48f">👑 태수 임명은 <b>${k?esc(cJo(k.name,'이','가')):'왕이'}</b> 맡습니다. 장수·책사는 왕에게 건의할 수 있습니다.</p>
    ${cap?'<p class="small muted">도읍은 왕이 직접 다스립니다.</p>':gv&&gv.id===G.me?`<p class="small" style="color:#ffe9a8">내가 이 고을의 태수입니다 (왕이 맡김). 맡고 싶지 않으면 다른 인물에게 넘기도록 왕에게 추천할 수 있습니다.</p><div class="line" style="flex-wrap:wrap;gap:6px"><button onclick="UI.pet={...(UI.pet||{}),r:${r.id},f:null};petitionDialog('gov')">🙏 다른 인물을 태수로 추천…</button><button class="small" onclick="resignGov(${r.id})">태수 자리 내려놓기</button></div>`
      :`<button onclick="proposeGov(${r.id})" ${noap?'disabled':''}>🙏 나를 태수로 — 왕에게 건의 <span class="small">(행동력 1 · 받아들일 듯 ${pct(G.me)}%)</span></button>`}
    ${!cap&&cands.length&&!(gv&&gv.id===G.me)?`<div class="line" style="margin-top:6px;flex-wrap:wrap"><select id="gov-rec" onchange="$('gov-rec-p').textContent=Math.round(proposeOdds('gov',+this.value,${r.id})*100)+'%'">${cands.map(o=>`<option value="${o.id}">${esc(o.name)} · 정치 ${ST(o,'pol')} · 공적 ${Math.round(o.merit||0)}</option>`).join('')}</select><button onclick="proposeGovFor(${r.id})" ${noap?'disabled':''}>🙏 이 인물을 태수로 추천 <span class="small">(행동력 1 · 받아들일 듯 <span id="gov-rec-p">${pct(cands[0].id)}%</span>)</span></button></div>`:''}
    <p class="small muted">왕의 신임·내 공적·추천하는 사람의 공적이 지금 태수보다 높을수록 잘 받아들여집니다. 공을 쌓으면 왕이 먼저 맡기기도 합니다.</p></div>`;}
function proposeGovFor(id){const sel=$('gov-rec');if(!sel)return;const res=propose('gov',+sel.value,id);toast(res.msg,3500);resSfx(res,'deal');logMsg(res.msg,res.ok?'big':'');refreshAll();}
function resignGov(id){const r=R(id);if(r.governor!==G.me)return;r.governor=null;meOf().govNo=1;autoGovernor(G.player,r,true);const m=`${meOf().name}이(가) ${r.displayName} 태수 자리를 내려놓았다.`;logMsg(m);toast(m);refreshAll();}
function proposeGov(id){const res=propose('gov',G.me,id);toast(res.msg,3500);resSfx(res,'deal');logMsg(res.msg,res.ok?'big':'');refreshAll();}
function setPolicy(k){const r=R(UI.region);r.policy=k;toast(k==='manual'?'이 고을은 맡기지 않습니다 (상시 임무를 정한 인재만 일함)':`고을 방침: ${POLICIES[k]} — ${POLICY_DESC[k]}`);renderPlace();}
function goThere(id){const me=meOf();if(!me)return;if(me.travel&&myTripOn())return myTripCancel();if(me.marching||me.travel){toast('지금은 길 위에 있습니다');return;}
  const msgs=sendOfficers(G.player,[me.id],id);toast(msgs.join(' / ')||'갈 수 없습니다',3000);msgs.forEach(m=>logMsg(m));refreshAll();if(UI.screen==='region')renderRegion();}
// 세율 단계: 몇 퍼센트인지, 나라 전체 매달 세금과 민심이 어떻게 바뀌는지 미리 보여 준다
const TAX_NAMES=['아주 낮음','낮음','보통','높음','아주 높음'];
function taxHTML(){const N=G.nations[G.player],cur=N.tax||1,base=regionsOf(G.player).reduce((a,r)=>a+regionIncome(r),0)/cur;
  return `<div class="tax-grid">${TAX_LEVELS.map((t,i)=>{const on=Math.abs(cur-t)<.05,lo=taxLoyalty(t);
    return `<button class="tax-btn${on?' on':''}" onclick="setTax(${t})"><b class="tx-pct">${taxPct(t)}%</b><span class="tx-name">${TAX_NAMES[i]}</span><span class="tx-gold">💰 매달 ${fmt(Math.round(base*t))}</span><span class="tx-loy" style="color:${lo>0?'#9fd68a':lo<0?'#ff9a8a':'#cdbf9f'}">민심 ${lo>0?'+':''}${lo.toFixed(1)}/달</span></button>`;}).join('')}</div>
    <div class="tax-custom"><span>직접 정하기</span><input type="range" id="tax-rng" min="0" max="40" step="1" value="${taxPct(cur)}" oninput="taxPreview(this.value)"><input type="number" id="tax-num" min="0" max="40" step="1" value="${taxPct(cur)}" oninput="taxPreview(this.value)" onkeydown="if(event.key==='Enter')taxApply()">%<span id="tax-prev" class="small">${taxPrevText(taxPct(cur))}</span><button class="primary" onclick="taxApply()">정하기</button></div>
    <p class="small muted" style="margin:6px 0 0">지금 <b style="color:#ffe9a8">${taxPct(cur)}% (${taxName(cur)})</b> · 세금은 고을 인구·상업·치안에 비례합니다. 민심이 낮으면 반란이 일어나기 쉽습니다.</p>`;}
function setTax(v){G.nations[G.player].tax=v;toast(`세율을 ${taxPct(v)}% (${taxName(v)})로 정했습니다`);refreshAll();if(UI.screen==='region'&&typeof renderPlace==='function')renderPlace();}
// 태수 임명: 왕은 우리 고을 어디든, 어느 인물이든 (다른 고을의 인물이면 그리로 보내고, 닿으면 자리를 맡는다)
function govHTML(r){const regs=regionsOf(G.player).sort((a,b)=>(b.id===r.id)-(a.id===r.id)||a.displayName.localeCompare(b.displayName,'ko'));const t=R(UI.govTarget&&R(UI.govTarget).owner===G.player?UI.govTarget:r.id);
  const gv=t.governor?OFF(t.governor):null,pend=t.govPending?OFF(t.govPending):null;
  const offs=officersOf(G.player).filter(o=>(!o.king||o.id===G.me)&&!o.marching).sort((a,b)=>(b.location===t.id)-(a.location===t.id)||ST(b,'pol')-ST(a,'pol'));
  const lbl=o=>`${o.king?'👑 나 · ':''}${esc(o.name)} (정치 ${ST(o,'pol')}${effSkills(o).filter(isCivil).length?' · '+effSkills(o).filter(isCivil).map(k=>SKILLS[k].icon+SKILLS[k].name).join(''):''}) — ${o.location===t.id?'이 고을':'→ '+esc(R(o.location).displayName)+'에서 부임'}${o.busy?' · 일하는 중':''}`;
  return `<div class="gov-box"><div class="line"><span class="small muted">고을</span><select id="gov-reg" onchange="UI.govTarget=+this.value;renderPlace()">${regs.map(x=>`<option value="${x.id}" ${x.id===t.id?'selected':''}>${esc(x.displayName)}${x.id===r.id?' (여기)':''} — 태수 ${x.governor&&OFF(x.governor)?esc(OFF(x.governor).name):'없음'}</option>`).join('')}</select><button class="small" onclick="UI.pickOnMap({valid:regionsOf(G.player).map(x=>x.id),title:'태수를 임명할 고을을 누르세요',color:'#ffd54a',onPick:id=>{UI.govTarget=id;goCourt();},onCancel:()=>goCourt()})">🗺 지도에서 선택</button></div>
    <p class="small" style="margin:6px 0">지금 태수: <b style="color:#ffe9a8">${gv?esc(gv.name):'없음'}</b>${pend?` · <span style="color:#9fc4ff">${esc(cJo(pend.name,'이','가'))} 새 임지로 가는 중</span>`:''}</p>
    <div class="line"><select id="gov-sel">${offs.map(o=>`<option value="${o.id}" ${t.governor===o.id?'selected':''}>${lbl(o)}</option>`).join('')||'<option value="">임명할 인물 없음</option>'}</select><button class="primary" onclick="setGov(${t.id})">임명</button></div></div>`;}
function setGov(rid){const t=R(rid||UI.region),v=+$('gov-sel').value;if(!v)return;const o=OFF(v);
  for(const x of G.regions){if(x.governor===v&&x!==t)x.governor=null;if(x.govPending===v)x.govPending=null;}
  if(o.location===t.id){t.governor=v;t.govPending=null;toast(`${o.name}을(를) ${t.displayName} 태수로 임명했습니다`);}
  else{const msgs=sendOfficers(G.player,[v],t.id);msgs.forEach(m=>logMsg(m));if(o.location===t.id&&!o.travel){t.governor=v;t.govPending=null;toast(`${o.name}이(가) ${t.displayName}로 옮겨 태수를 맡았습니다`,3200);}
    else if(o.travel||o.location!==t.id){t.govPending=v;toast(`${o.name}을(를) ${t.displayName} 태수로 임명했습니다 — 닿으면 자리를 맡습니다`,3200);}}
  logMsg(`${o.name}을(를) ${t.displayName}의 태수로 임명했다.`);refreshAll();if(UI.screen==='region')renderPlace();}
function doRename(reset){const r=R(UI.region);if(!rnOK(r))return toast('지명은 왕과 그 고을의 태수만 바꿀 수 있습니다',3500);const v=reset?r.originalName:$('rn').value.trim();if(!v)return;const old=r.displayName;r.displayName=v;logMsg(`${old}의 이름을 ${v}(으)로 바꾸었다.`);MV.dirty=true;refreshAll();}

// ---------- 출정 ----------
// ---------- 부대 고르기 (출정·주막 의뢰 공용) ----------
// 부대마다 체크 칸. 지휘관을 고르면 그가 맡은 부대도 함께 골라진다
function squadPickHTML(r,keys,on){const mine=h=>h.includes(`data-c="${G.me}"`)?1:0,rows=keys.flatMap(k=>squadsOf(r,k).map((x,i)=>{const o=x.c&&OFF(x.c);
    return `<label class="msq${o?' cmd':''}" data-c="${x.c||''}"><input type="checkbox" data-sq="${k}:${i}" data-n="${x.n}" onchange="${on}"><b>${esc(UT[k].name)} ${i+1}부대</b><span class="msq-n">${fmt(x.n)}명</span><span class="sq-d${x.d>=50?' hi':''}"><i style="width:${Math.round(x.d)}%"></i><b>훈련도 ${Math.round(x.d)}</b></span>${o?`<span class="msq-c" title="이 인물이 함께 가면 지휘 보너스">⚑ ${esc(o.name)} · 지휘 호흡 ${Math.round(x.h||0)}</span>`:canCmdSquad(r.id)&&sqFreeCmds(r).length?`<select class="small msq-pick" data-sqc="${k}:${i}" data-r="${r.id}" title="이 부대를 맡을 지휘관을 고릅니다"><option value="">⚑ 지휘관 지정…</option>${sqFreeCmds(r).map(c=>`<option value="${c.id}">${esc(c.name)} (통솔 ${ST(c,'lead')} · ${cmdUsed(c)}/${cmdCap(c)})</option>`).join('')}</select>`:`<span class="small muted" title="${canCmdSquad(r.id)?'이 고을에 부대를 더 맡을 인물이 없습니다':'지휘관은 왕이나 태수가 정합니다 (병영에서 건의)'}">지휘관 없음</span>`}</label>`;})).sort((a,b)=>mine(b)-mine(a)).join('');/* 내가 지휘하는 부대 먼저 */
  return rows?`<div class="msq-list">${rows}</div><p class="small muted" title="부대의 일부만 보내려면 병영에서 먼저 나누세요">병력은 부대 단위로 편성합니다. 담당 지휘관이 함께 출정하면 지휘 효과가 적용됩니다.</p>`:'<div class="small muted">데려갈 병사가 없습니다.</div>';}
// 아직 부대를 더 맡을 수 있는 이 고을 인물들 (통솔 높은 순)
function sqFreeCmds(r){return officersOf(r.owner).filter(o=>cmdOK(r,o.id)&&!o.travel&&!o.marching&&cmdUsed(o)<cmdCap(o)).sort((a,b)=>ST(b,'lead')-ST(a,'lead'));}
// 출정 칸에서 지휘관 없는 부대에 바로 지휘관 붙이기 → 그 줄만 바꾸고, 그 인물을 지휘관 목록에서도 고른다
document.addEventListener('change',e=>{const sl=e.target;if(!sl||!sl.matches||!sl.matches('select[data-sqc]')||!sl.value)return;const [k,i]=sl.dataset.sqc.split(':'),rid=+sl.dataset.r,oid=+sl.value;
  const res=setSquadCmd(rid,k,+i,oid);toast(res.msg,2600);if(!res.ok){sl.value='';return;}const o=OFF(oid),lab=sl.closest('.msq'),x=squadsOf(R(rid),k)[+i];
  if(lab){lab.classList.add('cmd');lab.dataset.c=oid;const cb=lab.querySelector('[data-sq]');if(cb&&!cb.checked){cb.checked=true;cb.dispatchEvent(new Event('change',{bubbles:true}));}
    sl.outerHTML=`<span class="msq-c" title="이 인물이 함께 가면 지휘 보너스">⚑ ${esc(o.name)} · 지휘 호흡 ${Math.round((x&&x.h)||0)}</span>`;}
  const box=document.getElementById('modal-box')||document;const oc=box.querySelector(`.check-list input[value="${oid}"]`);if(oc&&!oc.checked){oc.checked=true;oc.dispatchEvent(new Event('change',{bubbles:true}));}
  // 다른 줄의 고르기 목록에서 자리가 찬 인물을 뺀다
  if(cmdUsed(o)>=cmdCap(o))document.querySelectorAll(`select[data-sqc] option[value="${oid}"]`).forEach(op=>op.remove());
  else document.querySelectorAll(`select[data-sqc] option[value="${oid}"]`).forEach(op=>op.textContent=`${o.name} (통솔 ${ST(o,'lead')} · ${cmdUsed(o)}/${cmdCap(o)})`);});
function squadPickSel(box){const sel={};box.querySelectorAll('[data-sq]').forEach(c=>{if(!c.checked)return;const [k,i]=c.dataset.sq.split(':');(sel[k]=sel[k]||[]).push(+i);});return sel;}
function squadPickLink(box,oid,on){if(!box)return;box.querySelectorAll('.msq').forEach(l=>{if(l.dataset.c&&+l.dataset.c===+oid){const c=l.querySelector('[data-sq]');if(c)c.checked=on;}});}
// want(병과별 인원)의 합을 채우도록 부대를 고른다. 부대는 쪼갤 수 없으므로 병과별로 따로 맞추지 않고 전체 인원으로 맞춘다
// ① 병과마다 몫을 넘지 않게 큰 부대부터 ② 모자란 만큼 채우되, 하나로 채워지면 가장 작은 것으로 ③ 없어도 되는 부대는 뺀다
// near면 합에 가장 가깝게(70%·50%), 아니면 합 이상으로(적정·권장). all이면 모두, want가 없으면 모두 풀기
function squadPickFill(box,r,want,all,near){const L=[...box.querySelectorAll('[data-sq]')].map(c=>({c,k:c.dataset.sq.split(':')[0],n:+c.dataset.n||0,on:!!all}));
  if(!all&&want){const lack={};let T=0,sum=0;for(const k in want){lack[k]=want[k]||0;T+=lack[k];}T=Math.min(Math.round(T),L.reduce((q,x)=>q+x.n,0));
    const put=x=>{x.on=true;sum+=x.n;lack[x.k]=(lack[x.k]||0)-x.n;};
    for(const x of [...L].sort((p,q)=>q.n-p.n))if(x.n>0&&x.n<=(lack[x.k]||0)&&sum+x.n<=T)put(x);
    while(sum<T){const left=T-sum;let c=L.filter(x=>!x.on&&x.n>0);if(!c.length)break;const w=c.filter(x=>(want[x.k]||0)>0);if(w.length)c=w;
      const enough=c.filter(x=>x.n>=left),by=(p,q)=>(lack[q.k]||0)-(lack[p.k]||0);const x=enough.length?enough.sort((p,q)=>p.n-q.n||by(p,q))[0]:c.sort((p,q)=>q.n-p.n||by(p,q))[0];
      if(near&&sum>0&&x.n-left>=left)break;put(x);}
    if(!near)for(const x of L.filter(x=>x.on).sort((p,q)=>q.n-p.n))if(sum-x.n>=T){x.on=false;sum-=x.n;}}
  for(const x of L)x.c.checked=x.on;return L.reduce((q,x)=>q+(x.on?x.n:0),0);}
function marchDialog(from,to){
  const a=R(from);if(a.owner!==G.player)return;if(!canCommand(from)){toast('내가 있는 고을에서만 출정을 명령할 수 있습니다');return;}
  const tl=marchTargets(from),targets=tl.map(x=>x.t),hopsOf={};tl.forEach(x=>hopsOf[x.t.id]=x.rt.hops);
  if(!targets.length){toast('칠 수 있는 적 고을이 없습니다');return;}
  if(to&&hopsOf[to]==null)to=null;
  to=to||targets[0].id;
  const offs=freeOfficers(G.player,from).filter(o=>!o.king||true);
  const keys=Object.keys(a.troops).filter(k=>a.troops[k]>0);
  const N=G.nations[G.player],ag=gearOf(a),gk=Object.keys(GEAR).filter(k=>ag[k]>0);
  const srcs=marchSources(to).map(x=>x.r);if(!srcs.includes(a))srcs.unshift(a);
  const thr=G.marches.filter(m=>m.nation!==G.player&&R(m.to).owner===G.player);
  modal(`<h2>⚔ 출정 편성</h2>${thr.length?`<div class="intel" style="border-color:#e0634e;margin-bottom:6px"><b class="red">⚠ 적군이 우리 고을을 노립니다:</b> ${thr.map(m=>reinforceSrc(m.to).length?`<a href="#" onclick="closeModal();reinforceDialog(${m.to});return false">${esc(R(m.to).displayName)} 🛡 원군 보내기</a>`:esc(R(m.to).displayName)).join(' · ')} <span class="small muted">(출정은 적 고을을 치는 명령이고, 지키려면 원군을 보냅니다)</span></div>`:''}
    <div class="line" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>출발지</b><select id="mf">${srcs.map(r=>`<option value="${r.id}" ${r===a?'selected':''}>${esc(r.displayName)} (병력 ${fmt(troopsSum(r.troops))}${r.id===myRegionId()?' · ★나':''})</option>`).join('')}</select><button id="mf-map">🗺 지도에서 선택</button><span class="small muted">${isKing()?'왕은 어느 고을의 군대든 움직일 수 있습니다':ruleDomain().size?'내 관할 고을의 군대를 움직일 수 있습니다':'내가 있는 고을의 군대만, 왕의 허락을 받아 움직일 수 있습니다'}</span></div>
    <div class="line" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>출정 목표</b><select id="mt">${targets.map(t=>`<option value="${t.id}" ${t.id===to?'selected':''}>${esc(t.displayName)} (${t.owner}${treaty(G.player,t.owner)?' · '+treaty(G.player,t.owner):''}${hopsOf[t.id]?` · ${hopsOf[t.id]}달 거리`:' · 이웃'})</option>`).join('')}</select><button id="mt-map" title="지도를 보며 고르기">🗺 지도에서 선택</button><span id="mt-info" class="small muted"></span></div>
    <h3 style="margin:10px 0 4px;font-size:16px">지휘관 <span id="m-cap" class="small" style="font-weight:normal"></span> <span class="small muted" style="font-weight:normal">${capWhy(a)} · ${isKing()?'왕이 직접 출정할 수도 있음':'상위 관직자는 참전 건의를 수락해야 함께 출정할 수 있습니다'}</span></h3>
    <div class="check-list">${offs.map((o,i)=>{const ak=needsAsk(o);return `<label${ak?' class="ask-off"':''}><input type="checkbox" value="${o.id}" ${(offs.some(x=>x.id===G.me)?o.id===G.me:o===offs.find(x=>!needsAsk(x)))?'checked':''}>${portraitHTML(o,30)} ${offName(o)} <span class="muted small">${o.role} · 통솔 ${o.stats.lead} · 무력 ${o.stats.war}</span>${ak?`<span class="ask-tag" title="나보다 높은 분이라 명령할 수 없습니다. 고르면 출정할 때 함께 가자고 건의합니다">🙏 참전 건의 · 수락률 ${Math.round(askOdds(o)*100)}%</span>`:''}</label>`;}).join('')||'<div class="muted">이 고을에 쉬는 장수가 없습니다.</div>'}</div>
    <h3 style="margin:10px 0 4px;font-size:16px">병력 <span class="quick"><button data-fit="1" class="primary" title="목표의 주둔군(아는 만큼)에 맞춰 이길 만큼만 보냅니다">⚖ 적정 편성</button><button data-fit="1.5" title="적정 편성의 1.5배 — 손실을 줄이고 확실히 이깁니다">💪 여유 편성</button><button data-all="1">전군</button><button data-all=".7">70%</button><button data-all=".5">50%</button><button data-all="0">선택 해제</button></span></h3>
    ${keys.length?squadPickHTML(a,keys,'')+`<div hidden>${keys.map(k=>`<input type="range" min="0" max="${a.troops[k]}" step="1" value="0" data-k="${k}"><b data-v="${k}"></b>`).join('')}</div>`:'<div class="muted">병력이 없습니다.</div>'}
    ${gk.length?`<div class="add-bar"><span class="small muted">＋ 공성병기·함선 추가</span>${gk.map(k=>`<button data-add="g${k}"><img class="gear-ico" src="${encodeURI(ASSET+GEAR[k].img)}" alt="">${GEAR[k].name} ${ag[k]}</button>`).join('')}</div>${gk.map(k=>`<div class="slider-row add-row" data-row="g${k}" hidden><span><img class="gear-ico" src="${encodeURI(ASSET+GEAR[k].img)}" alt="">${GEAR[k].name}</span><input type="range" min="0" max="${ag[k]}" step="1" value="0" data-g="${k}"><b data-gv="${k}"></b><span class="muted small">/ ${ag[k]}</span><button class="x" data-rm="g${k}">✕</button></div>`).join('')}`:''}
    <h3 style="margin:10px 0 4px;font-size:16px">🌾 군량 <span class="quick"><button data-fd="need">최소 필요량</button><button data-fd="2">2개월분 추가</button><button data-fd="4">4개월분 추가</button><button data-fd="max">전량 적재</button></span></h3>
    <div class="slider-row food-row"><span>군량 적재량</span><input type="range" id="m-food" min="0" max="${Math.max(0,Math.floor(a.food||0))}" step="10" value="0"><b id="m-food-v"></b><span class="muted small">/ ${fmt(a.food||0)} (${esc(a.displayName)} 창고)</span></div>
    <div class="supply-bar"><i id="m-food-bar"></i><span id="m-food-mk"></span></div><p id="m-food-info" class="small"></p>
    <p id="m-gear" class="small muted"></p>
    <p id="m-fit" class="small" style="color:#ffe9a8"></p><div id="m-pet" class="small pc-box" hidden></div>
    <div class="modal-btns"><div id="m-sum" class="small" style="margin-right:auto;align-self:center;text-align:left;flex:1 1 300px"></div><button onclick="closeModal()">닫기</button><button class="primary" id="m-go" ${N.ap<=0?'disabled':''}>출정 명령 (행동력 1)</button></div>`,box=>{
      const tSl=()=>box.querySelectorAll('input[data-k]'),gSl=()=>box.querySelectorAll('input[data-g]');
      // 고른 부대 → 병과별 병사 수 (숨긴 막대에 담아 아래 계산이 그대로 쓴다)
      const sqSync=()=>{const t=sqSelTroops(a,squadPickSel(box));tSl().forEach(s=>s.value=t[s.dataset.k]||0);};
      const selFrac=(f,near)=>{const w={};for(const k in a.troops)w[k]=(a.troops[k]||0)*f;return squadPickFill(box,a,f>0?w:null,f>=1,near);};
      // 목표에 맞는 병기·배를 기본으로 골라 둔다
      const fitGear=()=>{const t=R(+$('mt').value),siege=isSiege(t),wet=TERRAIN_INFO[t.terrain].key==='river'||roadType(from,t.id)==='해로';
        gSl().forEach(s=>{const kind=GEAR[s.dataset.g].kind;s.value=kind==='engine'?(siege||s.dataset.g==='catapult'?s.max:0):(wet?s.max:0);const on=+s.value>0;s.closest('.add-row').hidden=!on;const b=box.querySelector(`[data-add="g${s.dataset.g}"]`);if(b)b.hidden=on;});};
      let upd=()=>{sqSync();let tot=0;tSl().forEach(s=>{box.querySelector(`[data-v="${s.dataset.k}"]`).textContent=fmt(s.value);tot+=+s.value;});
        gSl().forEach(s=>box.querySelector(`[data-gv="${s.dataset.g}"]`).textContent=s.value);
        const t=R(+$('mt').value);const est=troopInfo(t),river=TERRAIN_INFO[t.terrain].key==='river',sea=roadType(from,t.id)==='해로';
        $('mt-info').textContent=`${t.terrain} · ${t.nodeType} · 주둔군 ${est}${isSiege(t)?' · 공성전(성벽 '+Math.round(t.wall)+')':''}${river?' · 강 전장':''}${sea?' · 바닷길':''}`;
        const gv=k=>{const s=box.querySelector(`[data-g="${k}"]`);return s?+s.value:0;};
        const tips=[];if(isSiege(t))tips.push('공성전: 투석기는 멀리서 성벽을 부수고 충차는 성문을 들이받습니다. 운제를 걸거나, 보병이 메고 간 사다리(분대마다 1~3개)로 성벽을 넘을 수 있습니다 — 보병을 고르고 성벽 조각을 오른쪽 클릭.');
        if(river)tips.push('하천 전투: 수송선 1척당 부교 1개를 설치할 수 있습니다(최대 3개). 공격선은 수상 전투에 참여합니다.');
        {const rt=marchRoute(G.player,from,t.id);if(rt)tips.push(...meetHint([...rt.path,t.id],G.player));}if(sea&&!isSiege(t))tips.push('바다에서 맞서면 해전: 분대마다 배 한 척을 탑니다. 보병은 적선에 건너가 싸우고, 활부대는 갑판에서 쏩니다. 말은 쓸 수 없습니다.');
        if(sea)tips.push(`바닷길: 수송선 ${Math.ceil(tot/500)}척이 필요합니다 (지금 ${gv('transport')}척).`);
        $('m-gear').textContent=tips.join(' ');
        const hp=hopsOf[t.id]||0;
        // 군량: 병과에 맞춘 한 달 소모량, 가는 길 + 싸움 반 달은 꼭 필요하다
        const trs={};tSl().forEach(s=>trs[s.dataset.k]=+s.value);const use=foodUse(trs),need=marchFoodNeed(trs,hp),fs=$('m-food');
        if(!fs.dataset.touched){fs.value=Math.min(+fs.max,marchFoodDefault(trs,hp));}
        const fv=+fs.value,mon=use>0?fv/use:0,go=Math.max(1,hp);$('m-food-v').textContent=fmt(fv);
        const pct=Math.min(100,mon/(go+4)*100);$('m-food-bar').style.width=pct+'%';$('m-food-bar').style.background=fv<need?'#e0634e':mon<go+1.5?'#e8c14a':'#7ad36b';$('m-food-mk').style.left=Math.min(100,(go+.5)/(go+4)*100)+'%';
        $('m-food-info').innerHTML=`<span title="기병은 말 먹이까지 1.6배를 씁니다">월간 군량 소모 <b>${fmt(use)}</b></span> · 보급 가능 기간 <b>약 ${mon.toFixed(1)}개월</b> · <span title="행군 ${go}개월 + 교전 보름">최소 필요량 ${fmt(need)}</span><br>${!use?'<span class="muted">편성된 병력이 없습니다</span>':fv<need?'<span style="color:#f2a99b">보급 부족 · 행군 중 병사 이탈, 사기 크게 하락</span>':mon<go+1.5?'<span style="color:#ffd36b">보급 빠듯 · 장기전 시 사기 하락</span>':'<span style="color:#9fd68a">보급 충분 · 사기 상승</span>'}`;
        $('m-sum').innerHTML=`출정 병력 <b>${fmt(tot)}</b>명 · 군량 ${fmt(fv)} · 잔류 수비군 ${fmt(troopsSum(a.troops)-tot)}명<br>예상 교전 시점 · <b>${hp?`${hp}개월 뒤`:'이달 말'}</b>${hp?` <span class="muted">(우리 땅 ${hp}곳 경유, 적이 대비할 수 있음)</span>`:''}`;};
      const petX=()=>{const men=[...tSl()].reduce((q,v)=>q+(+v.value),0),sh=box.querySelector('[data-g="transport"]');return {from,to:+$('mt').value,men,left:troopsSum(a.troops)-men,food:+$('m-food').value,ships:sh?+sh.value:0,offs:[...box.querySelectorAll('.check-list input:checked')].map(c=>+c.value)};};
      $('mt-map').onclick=()=>pickMarchTarget(from,()=>marchDialog(from,+$('mt').value||to));
      $('mf').onchange=()=>marchDialog(+$('mf').value,+$('mt').value);
      $('mf-map').onclick=()=>{const t=+$('mt').value;const v=marchSources(t).map(x=>x.r.id);UI.pickOnMap({title:`${R(t).displayName}을(를) 칠 군대가 떠날 고을`,valid:v.length?v:[from],color:'#ffd36b',onPick:id=>marchDialog(id,t),onCancel:()=>marchDialog(from,t)});};
      box.querySelectorAll('[data-all]').forEach(b=>b.onclick=()=>{const f=+b.dataset.all;selFrac(f,true);$('m-fit').textContent='';upd();});
      // 적정 병력: 목표 주둔군(첩보·이웃이면 아는 만큼, 모르면 인구로 어림)의 1.6배 (공성전이면 성벽만큼 더)
      box.querySelectorAll('[data-fit]').forEach(b=>b.onclick=()=>{const t=R(+$('mt').value),it=intelOf(t.id);let foe,how;
        if(it.level==='live'||it.level==='report'){foe=troopsSum(it.d.troops);how=it.level==='report'?'첩보로 아는':'알고 있는';}
        else if(it.level==='rough'){foe=Math.round(troopsSum(t.troops)/500)*500||troopsSum(t.troops);how='대강 보이는';}
        else{foe=Math.round(t.pop/22/100)*100;how='인구로 어림한';}
        const mul=(isSiege(t)?1.6+(t.wall||0)/90:1.6)*(+b.dataset.fit);const want=Math.max(300,Math.round(foe*mul/100)*100);
        const have=[...tSl()].reduce((s,x)=>s+(+x.max),0),f=Math.min(1,want/Math.max(1,have)),sent=selFrac(f);
        $('m-fit').textContent=`⚖ ${how} 주둔군 약 ${fmt(foe)}명${isSiege(t)?' · 성벽 '+Math.round(t.wall):''} → ${fmt(want)}명 이상 필요 · ${want>have?`가진 병력이 모자라 모두(${fmt(sent)}명) 보냅니다`:`부대 단위로 ${fmt(sent)}명을 골랐습니다`}`;upd();});
      // 지휘관 수 한도: 보내는 병력에 따라
      const capChk=()=>{const tot=[...tSl()].reduce((s,x)=>s+(+x.value),0),cap=commanderCap(tot,a),cs=[...box.querySelectorAll('.check-list input')];let on=cs.filter(c=>c.checked);
        if(on.length>cap)on.slice(cap).forEach(c=>c.checked=false),on=on.slice(0,cap);cs.forEach(c=>c.disabled=!c.checked&&on.length>=cap);$('m-cap').innerHTML=`<b style="color:#ffe9a8">${on.length}/${cap}명</b>`;};
      const upd0=upd;upd=()=>{upd0();capChk();cmdPetShow($('m-pet'),$('m-go'),'march',petX(),'출정 명령 (행동력 1)',N.ap<=0);};box.querySelectorAll('.check-list input').forEach(c=>c.onchange=()=>{squadPickLink(box,c.value,c.checked);upd();});box.querySelectorAll('[data-sq]').forEach(c=>c.onchange=()=>upd());
      {const on=[...box.querySelectorAll('.check-list input:checked')];on.forEach(c=>squadPickLink(box,c.value,true));if(!box.querySelector('[data-sq]:checked'))selFrac(.7,true);}/* 처음: 고른 장수가 맡은 부대, 없으면 7할 */
      tSl().forEach(s=>s.oninput=upd);gSl().forEach(s=>s.oninput=upd);$('m-food').oninput=()=>{$('m-food').dataset.touched=1;upd();};
      box.querySelectorAll('[data-fd]').forEach(b=>b.onclick=()=>{const trs={};tSl().forEach(s=>trs[s.dataset.k]=+s.value);const hp=hopsOf[+$('mt').value]||0,fs=$('m-food'),k=b.dataset.fd;
        fs.value=k==='max'?fs.max:Math.min(+fs.max,k==='need'?Math.ceil(marchFoodNeed(trs,hp)/10)*10:Math.round(foodUse(trs)*(Math.max(1,hp)+.5+(+k))));fs.dataset.touched=1;upd();});$('mt').onchange=()=>{$('m-fit').textContent='';fitGear();upd();};bindAddRows(box,upd);fitGear();upd();
      $('m-go').onclick=()=>cmdPetGo('march',petX(),say=>{const tr={},gear={};tSl().forEach(s=>tr[s.dataset.k]=+s.value);gSl().forEach(s=>gear[s.dataset.g]=+s.value);
        const ids=[...box.querySelectorAll('.check-list input:checked')].map(c=>+c.value).slice(0,commanderCap(Object.values(tr).reduce((x,y)=>x+y,0),a));
        // 윗사람은 건의해서 받아들여야 함께 간다
        const aj=askJoin(ids);if(aj.no.length){toast(`${aj.no.map(o=>o.name).join('·')}이(가) 건의를 받아들이지 않았습니다`,3500);logMsg(`출정 건의: ${aj.no.map(o=>o.name).join('·')}이(가) 함께 가기를 거절했다.`);}
        const acc=ids.filter(id=>needsAsk(OFF(id))&&aj.ok.includes(id));if(acc.length)logMsg(`출정 건의: ${acc.map(id=>OFF(id).name).join('·')}이(가) 건의를 받아들여 함께 출정한다.`,'big');
        const tid=+$('mt').value;const res=orderMarch(G.player,from,tid,tr,aj.ok,gear,+$('m-food').value,squadPickSel(box));toast((res.ok?say:'')+res.msg,say?4000:undefined);resSfx(res,'march');if(res.ok)actSfx('horn');if(res.ok){logMsg(res.msg);closeModal();refreshAll();askAid(from,tid);}return res.ok;});
    });
}
// 출정 뒤 원군 요청: 예 → 지도에서 원군을 보낼 고을을 고른다 (거리만큼 늦게 같은 목표로 합류)
async function askAid(from,to){
  const cands=regionsOf(G.player).filter(r=>r.id!==from&&troopsSum(r.troops)>=300&&marchRoute(G.player,r.id,to)&&officersOf(G.player).some(o=>o.location===r.id&&aidFree(o)&&o.id!==G.me));
  const m=G.marches.filter(x=>x.nation===G.player&&x.from===from&&x.to===to).pop();const allies=m&&isKing()?allyAidCands(m):[];
  if(!cands.length&&!allies.length)return;
  const yes=await ask('원군 요청',`${esc(R(to).displayName)}(으)로 가는 군대에 원군을 붙일까요?<br><span class="small muted">원군을 청할 고을을 지도에서 고르면, 그 고을 태수가 형편을 살펴 보낼 병력과 장수를 정합니다. ${isKing()?'왕의 명이므로 태수는 따릅니다.':'장수·책사의 요청은 태수가 거절할 수도 있습니다 (행동력 1).'} 먼 고을의 원군은 거리만큼 늦게 닿습니다.</span>`,[{label:'아니요',value:false},...(allies.length?[{label:`🤝 동맹국에 청하기 (${allies.join('·')})`,value:'ally'}]:[]),...(cands.length?[{label:'예, 우리 고을에 원군을 청합니다',value:true,cls:'primary'}]:[])]);
  if(yes==='ally'){await allyAidDialog(m);return;}
  if(!yes)return;
  UI.pickOnMap({title:`${R(to).displayName}에 원군을 보낼 고을을 고르세요`,valid:cands.map(r=>r.id),color:'#7fd0ff',onPick:id=>{
    const res=requestAid(id,to,G.me,isKing());toast(res.msg,4500);resSfx(res,'march');logMsg(res.msg,res.ok?'big':'');refreshAll();}});}
// 동맹국에 원군 청하기 (출정군에 붙이기 · 공격받는 고을 지키기)
async function allyAidDialog(m,defRid,foe){const def=defRid!=null,tgt=def?R(defRid):R(m.to),enemy=def?foe:R(m.to).owner;const list=def?allyDefCands(defRid,foe):allyAidCands(m);if(!list.length){toast('원군을 낼 만한 동맹국이 없습니다');return;}
  UI._aidGift=UI._aidGift||{};const N=G.nations[G.player];
  const row=a=>{const pl=allyPlan(a,def?[defRid]:[m.to,m.from],def),g=UI._aidGift[a]||0,p=allyOdds(a,enemy,pl,g),k=kingOf(a);
    return `<div class="aid-row" data-ally="${a}"><div><b style="color:${NATIONS[a].color}">${esc(a)}</b> <span class="small muted">${k?esc(k.name)+' · ':''}관계 ${Math.round(G.nations[a].relations[G.player]||0)}</span><br><span class="small">${esc(pl.src.displayName)}에서 약 <b>${fmt(troopsSum(pl.tr))}</b>명${pl.threat?' <span class="muted">(자기 이웃에도 적이 있어 적게)</span>':''}</span></div>
      <div class="aid-acts"><span class="small">예물</span>${[0,200,500,1000].map(v=>`<button class="tiny${g===v?' on':''}" data-gift="${a}:${v}" ${v>N.gold?'disabled':''}>${v?v+'금':'없음'}</button>`).join('')}<span class="aid-p">받아들일 듯 <b>${Math.round(p*100)}%</b></span><button class="small primary" data-askally="${a}" ${N.ap<=0?'disabled':''}>🤝 청하기</button></div></div>`;};
  const body=()=>`<p class="small">${def?`${esc(tgt.displayName)}에 ${esc(foe)}군이 다가옵니다. 동맹국에 지켜 달라고 청합니다 — 원군은 그 고을 수비군에 들어와 함께 싸우고, 싸움이 끝나면 살아남은 만큼 돌아갑니다.`:`${esc(tgt.displayName)}(으)로 가는 우리 군에 동맹국 병사를 붙여 함께 칩니다. 원군은 우리 깃발 아래 함께 싸우고, 싸움이 끝나면 살아남은 만큼 제 나라로 돌아갑니다 (점령한 땅은 우리 것).`}</p>
    <p class="small muted">청할 때마다 행동력 1. 사이가 좋거나 같은 적을 두었거나 예물을 보내면 잘 받아들입니다.</p><div class="aid-list">${list.map(row).join('')}</div>`;
  const p=ask(def?`🤝 ${tgt.displayName} — 동맹 원군`:'🤝 동맹국에 원군 청하기',`<div id="aid-box">${body()}</div>`,[{label:'닫기',value:1,cls:'primary'}]);
  const bind=()=>{const box=$('aid-box');if(!box)return;box.querySelectorAll('[data-gift]').forEach(b=>b.onclick=()=>{const [a,v]=b.dataset.gift.split(':');UI._aidGift[a]=+v;box.innerHTML=body();bind();});
    box.querySelectorAll('[data-askally]').forEach(b=>b.onclick=()=>{const a=b.dataset.askally,g=UI._aidGift[a]||0;const res=def?requestAllyDef(defRid,a,foe,g):requestAllyAid(m,a,g);toast(res.msg,4500);resSfx(res,'deal');if(!res.ok)logMsg(res.msg,'war');
      const i=list.indexOf(a);if(i>=0)list.splice(i,1);UI._aidGift[a]=0;if(!list.length){closeModal();refreshAll();return;}box.innerHTML=body();bind();refreshAll();});};
  bind();await p;refreshAll();}
// "＋ 추가" 줄: 누르면 줄이 나타나고(절반으로 채움), ✕로 빼면 0으로 돌아간다
function bindAddRows(box,upd){
  box.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{const row=box.querySelector(`[data-row="${b.dataset.add}"]`);if(!row)return;row.hidden=false;b.hidden=true;
    const s=row.querySelector('input[type=range]');if(s&&+s.value===0){const st=+s.step||1;s.value=Math.floor(+s.max*.5/st)*st||s.max;}upd();});
  box.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{const row=box.querySelector(`[data-row="${b.dataset.rm}"]`);row.hidden=true;
    row.querySelectorAll('input[type=range]').forEach(s=>s.value=0);row.querySelectorAll('input[type=checkbox]').forEach(c=>c.checked=false);
    const c=box.querySelector(`[data-add="${b.dataset.rm}"]`);if(c)c.hidden=false;upd();});}
function transferDialog(from,to){
  const a=R(from);if(!a||a.owner!==G.player)return;if(!canCommand(from)){toast('내가 있는 고을에서만 수송을 명령할 수 있습니다');return;}const tl=transferTargets(from);
  if(!tl.length){toast('보낼 수 있는 우리 고을이 없습니다');return;}
  const etaOf={};tl.forEach(x=>etaOf[x.t.id]=travelMonths(x.p.length-1));
  if(to==null||etaOf[to]==null)to=tl[0].t.id;
  const keys=Object.keys(a.troops).filter(k=>a.troops[k]>0);
  const offs=officersOf(G.player).filter(o=>o.location===from&&!o.busy&&!o.travel&&!o.marching);
  const ag=gearOf(a),gk=Object.keys(GEAR).filter(k=>ag[k]>0),popMax=Math.floor(a.pop*.1/100)*100;
  // 보낼 것만 골라 넣는다: 처음엔 비어 있고 "＋" 단추로 줄을 더한다
  const row=(key,label,attr,max,step)=>`<div class="slider-row add-row" data-row="${key}" hidden><span>${label}</span><input type="range" min="0" max="${max}" step="${step}" value="0" ${attr}><b>0</b><span class="muted small">/ ${fmt(max)}</span><button class="x" data-rm="${key}" title="빼기">✕</button></div>`;
  const sqRow=`<div class="add-row" data-row="sq" hidden><div class="line" style="display:flex;justify-content:space-between;align-items:center"><b class="small">보낼 부대</b><span class="quick"><button class="tiny" data-sqall="1">전부</button><button class="tiny" data-sqall="0">없음</button></span><button class="x" data-rm="sq" title="빼기">✕</button></div>${squadPickHTML(a,keys,'')}</div>`;
  const items=[...(keys.length?[{key:'sq',label:'부대',ico:'⚔',row:sqRow}]:[]),
    {key:'food',label:'식량',ico:'🌾',max:a.food||0,row:row('food','🌾 식량','data-x="food"',Math.max(0,Math.floor(a.food||0)),100)},
    {key:'gold',label:'금전',ico:'💰',max:a.gold||0,row:row('gold','💰 금전','data-x="gold"',Math.max(0,Math.floor(a.gold||0)),50)},
    {key:'pop',label:'백성',ico:'👪',max:popMax,row:row('pop','👪 백성','data-x="pop"',popMax,100)},
    ...gk.map(k=>({key:'g'+k,label:GEAR[k].name,ico:'🛠',row:row('g'+k,`<img class="gear-ico" src="${encodeURI(ASSET+GEAR[k].img)}" alt="">${GEAR[k].name}`,`data-g="${k}"`,ag[k],1)}))].filter(x=>x.max==null||x.max>0);
  const fsrc=regionsOf(G.player).filter(r=>canCommand(r.id));
  modal(`<h2>🐎 수송</h2>
    <div class="line" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>보내는 곳</b><select id="tf">${fsrc.map(r=>`<option value="${r.id}" ${r===a?'selected':''}>${esc(r.displayName)} (병력 ${fmt(troopsSum(r.troops))} · 식량 ${fmt(r.food||0)})</option>`).join('')}</select><button id="tf-map">🗺 지도에서 선택</button></div>
    <div class="line" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>보낼 곳</b><select id="tt">${tl.map(x=>`<option value="${x.t.id}" ${x.t.id===to?'selected':''}>${esc(x.t.displayName)} (주둔 ${fmt(troopsSum(x.t.troops))} · ${etaOf[x.t.id]?etaOf[x.t.id]+'개월 소요':'바로 도착'})</option>`).join('')}</select><button id="tt-map">🗺 지도에서 선택</button></div>
    <div class="add-bar"><span class="small muted">＋ 보낼 것 추가</span>${items.map(x=>`<button data-add="${x.key}">${x.ico} ${x.label}</button>`).join('')}${keys.length?'<button data-addall="1">⚔ 부대 전부</button>':''}${offs.length?'<button data-add="offs">🧑 인물</button>':''}</div>
    <div id="t-rows">${items.map(x=>x.row).join('')}
    <div class="add-row" data-row="offs" hidden><div class="line" style="display:flex;justify-content:space-between;align-items:center"><b class="small">함께 갈 인물</b><button class="x" data-rm="offs">✕</button></div>
    <div class="check-list">${offs.map(o=>`<label><input type="checkbox" value="${o.id}">${portraitHTML(o,26)} ${offName(o)} <span class="muted small">${o.role}</span></label>`).join('')}</div></div></div>
    <p id="t-empty" class="small muted">위의 단추로 보낼 병력·식량·금전·백성·병기·인물을 골라 넣으세요. 백성은 한 번에 인구의 1할까지 옮길 수 있습니다.</p>
    <p id="t-sum" class="small"></p><div id="t-pet" class="small pc-box" hidden></div>
    <div class="modal-btns"><button onclick="closeModal()">닫기</button><button class="primary" id="t-go">보내기</button></div>`,box=>{
      const showSq=()=>{const row=box.querySelector('[data-row="sq"]');if(!row)return;const on=!!box.querySelector('[data-sq]:checked');if(on){row.hidden=false;const b=box.querySelector('[data-add="sq"]');if(b)b.hidden=true;}};
      const petX=()=>{const men=troopsSum(sqSelTroops(a,squadPickSel(box))),v=k=>{const e=box.querySelector(`[data-x="${k}"]`);return e?+e.value:0;};return {from,to:+$('tt').value,men,left:troopsSum(a.troops)-men,food:v('food'),gold:v('gold'),pop:v('pop'),gear:[...box.querySelectorAll('input[data-g]')].reduce((q,e)=>q+(+e.value),0),offs:[...box.querySelectorAll('.check-list input:checked')].map(c=>+c.value)};};
      const upd=()=>{box.querySelectorAll('input[type=range]').forEach(s=>s.nextElementSibling.textContent=fmt(s.value));const t=+$('tt').value;const st=troopsSum(sqSelTroops(a,squadPickSel(box)));cmdPetShow($('t-pet'),$('t-go'),'transfer',petX(),'보내기');
        $('t-empty').hidden=!!box.querySelector('.add-row:not([hidden])');
        $('t-sum').innerHTML=(st?`보내는 병사 <b>${fmt(st)}</b>명 · 남는 수비군 ${fmt(troopsSum(a.troops)-st)}명<br>`:'')+(etaOf[t]?`우리 땅을 따라 <b>${etaOf[t]}달 뒤</b>에 도착합니다 (그동안은 이동 중입니다).`:'이웃한 고을이라 바로 도착합니다.')+(R(t)?`<br><span class="muted">받을 곳 창고: 금전 ${fmt(R(t).gold||0)} · 식량 ${fmt(R(t).food||0)}</span>`:'');};
      box.querySelectorAll('input[type=range]').forEach(s=>s.oninput=upd);$('tt').onchange=upd;bindAddRows(box,upd);upd();
      const ab=box.querySelector('[data-addall]');if(ab)ab.onclick=()=>{box.querySelectorAll('[data-sq]').forEach(c=>c.checked=true);showSq();upd();};
      box.querySelectorAll('[data-sqall]').forEach(b=>b.onclick=()=>{const on=b.dataset.sqall==='1';box.querySelectorAll('[data-sq]').forEach(c=>c.checked=on);upd();});
      box.querySelectorAll('[data-sq]').forEach(c=>c.onchange=upd);
      // 함께 갈 인물을 고르면 그가 맡은 부대도 함께 (지휘관과 부대가 같이 옮긴다)
      box.querySelectorAll('[data-row="offs"] .check-list input').forEach(c=>c.onchange=()=>{squadPickLink(box,c.value,c.checked);const f=()=>{showSq();upd();};/* 끄는 동안 칸이 나타나 줄이 밀리지 않게 손을 뗀 뒤에 */if(document.body.classList.contains('dc-on')){upd();document.addEventListener('pointerup',f,{once:true});}else f();});
      $('tf').onchange=()=>transferDialog(+$('tf').value,+$('tt').value);
      $('tf-map').onclick=()=>UI.pickOnMap({title:'물자를 보낼 고을 (떠나는 곳)',valid:fsrc.map(r=>r.id),color:'#ffd36b',onPick:id=>transferDialog(id,to),onCancel:()=>transferDialog(from,to)});
      $('tt-map').onclick=()=>UI.pickOnMap({title:`${a.displayName}에서 보낼 곳`,valid:tl.map(x=>x.t.id),color:'#7fd0ff',onPick:id=>transferDialog(from,id),onCancel:()=>transferDialog(from,to)});
      $('t-go').onclick=()=>cmdPetGo('transfer',petX(),say=>{const tr={},gear={},ex={gear,sqSel:squadPickSel(box)};box.querySelectorAll('input[data-k]').forEach(s=>tr[s.dataset.k]=+s.value);box.querySelectorAll('input[data-g]').forEach(s=>gear[s.dataset.g]=+s.value);
        box.querySelectorAll('input[data-x]').forEach(s=>ex[s.dataset.x]=+s.value);ex.allowKing=true;
        const ids=[...box.querySelectorAll('.check-list input:checked')].map(c=>+c.value);
        const res=transfer(G.player,from,+$('tt').value,tr,ids,ex);toast((res.ok?say:'')+res.msg,say?4000:3000);resSfx(res,'stable');if(res.ok){logMsg(res.msg);closeModal();refreshAll();}return res.ok;});});
}
// ---------- 행군 화살표를 누르면: 그 군대의 편성 ----------
// 우리 군은 모두, 다른 나라 군대는 첩보가 있으면 자세히, 없으면 대강(어떤 병과가 많은지)만
function marchKnown(m){if(m.nation===G.player)return 'full';const sp=typeof seenMarch==='function'?seenMarch(m):null;if(sp==='spy'||(typeof nationIntelOf==='function'&&nationIntelOf(m.nation)))return 'full';return 'rough';}
// 병사 수: 우리 군은 그대로, 다른 나라 군대는 어림수
const marchMen=m=>{const n=troopsSum(m.troops);return m.nation===G.player?fmt(n)+'명':`약 ${fmt(n<200?Math.max(10,Math.round(n/10)*10):n<1000?Math.round(n/100)*100:Math.round(n/500)*500)}명 추정`;};
const marchLead=m=>{const L=(m.officers||[]).map(i=>OFF(i)).filter(Boolean);return L.length?`${esc(L[0].name)}${L.length>1?` <small class="muted">외 ${L.length-1}명</small>`:''}`:'이름난 장수 없음';};
UI.marchHover=(m,e)=>{mapTipAt(e,`<b style="color:${natCol(m.nation)}">${esc(nationName(m.nation))}</b> ${m.nation===G.player?'출정군':'군대'} → <b>${esc(R(m.to).displayName)}</b><div class="mt-rows"><span>지휘관</span><b>${marchLead(m)}</b><span>병사</span><b>${marchMen(m)}</b><span>도착</span><b>${mWhenT(m)}</b></div><div class="mt-note">눌러서 편성 보기</div>`);};
// 수송대·길 떠난 무리의 병사 그림에 커서를 올렸을 때
UI.walkHover=(w,e)=>{if(w.m)return UI.marchHover(w.m,e);const me=G.player,head=t=>`<b style="color:${natCol(me)}">${esc(nationName(me))}</b> ${t}`;
  if(w.cv){const c=w.cv,t=c.cargo||{},L=(c.officers||[]).map(i=>OFF(i)).filter(Boolean),men=troopsSum(t.troops||{}),load=[t.food>0?`식량 ${fmt(t.food)}`:'',t.gold>0?`금전 ${fmt(t.gold)}`:''].filter(Boolean).join(' · ');return mapTipAt(e,`${head(men||load?'수송대':'일행')} → <b>${esc(R(c.back?c.from:c.to).displayName)}</b><div class="mt-rows">${L.length?`<span>${men||load?'지휘관':'인물'}</span><b>${esc(L[0].name)}${L.length>1?` <small class="muted">외 ${L.length-1}명</small>`:''}</b>`:''}${men?`<span>병사</span><b>${fmt(men)}명</b>`:''}${load?`<span>짐</span><b>${load}</b>`:''}<span>도착</span><b>${esc(etaT(c.eta))}</b></div>`);}
  const k=kingOf(me),N=G.nations[me];mapTipAt(e,`${head('무리')} → <b>${esc(R(N.wTrip.to).displayName)}</b><div class="mt-rows"><span>우두머리</span><b>${k?esc(k.name):'-'}</b><span>병사</span><b>${fmt(troopsSum(N.band||{}))}명</b><span>도착</span><b>${esc(w.lb)}</b></div>`);};
function mapTipAt(e,html){const tip=$('map-tip');tip.innerHTML=html;
  const box=$('map').getBoundingClientRect();tip.hidden=false;tip.style.left=Math.min(box.width-tip.offsetWidth-8,e.clientX-box.left+16)+'px';tip.style.top=Math.min(box.height-tip.offsetHeight-8,e.clientY-box.top+14)+'px';};
function marchInfo(m){const k=marchKnown(m),mine=m.nation===G.player,n=troopsSum(m.troops),col=NATIONS[m.nation].color;
  const ks=Object.keys(m.troops||{}).filter(x=>m.troops[x]>0).sort((a,b)=>m.troops[b]-m.troops[a]);
  const offs=(m.officers||[]).map(i=>OFF(i)).filter(Boolean);const path=[...(m.via||[m.from]),m.to].map(i=>esc(R(i).displayName)).join(' → ');
  const rows=k==='full'?ks.map(x=>{const sp=unitSprites(m.nation,x)[0];return `<div class="tr"><span class="tr-ico">${sp?portraitHTML({sprite:sp,nation:m.nation},30):''}</span><span class="tr-name">${UT[x].name}</span><span class="tr-bar"><i style="width:${Math.round(m.troops[x]/(n||1)*100)}%"></i></span><b>${fmt(m.troops[x])}</b></div>`;}).join('')
    :ks.slice(0,4).map(x=>{const r=m.troops[x]/(n||1);return `<div class="tr"><span class="tr-name">${UT[x].name}</span><span class="tr-bar"><i style="width:${Math.round(r*100)}%"></i></span><b class="small">${r>.35?'많음':r>.15?'꽤 있음':'조금'}</b></div>`;}).join('');
  const mo=mine&&typeof supplyMonths==='function'?supplyMonths(m.food||0,m.troops):null;
  modal(`<h2><span style="color:${col}">⚑</span> ${m.nation} ${mine?'출정군':'군대'} → ${esc(R(m.to).displayName)}</h2>
    <div class="small muted">${path} · ${m.delay>0?`<b>${m.delay}달 뒤</b> 도착`:mHold(m)?`<b>${mWhenT(m)}</b>`:'<b>이번 달 말</b> 전투'}${!mine&&k!=='full'?' · 🕵 그 나라에 첩보를 넣으면 자세히 보입니다':!mine?' · 🕵 첩보로 안 내용':''}</div>
    <div class="det-cols" style="margin-top:8px"><div><h4>병력 ${k==='full'?fmt(n):'약 '+fmt(Math.round(n/500)*500||n)}명</h4><div class="troops2">${rows||'<span class="muted small">없음</span>'}</div>
      ${gearSum(m.gear||{})?`<div class="small" style="margin-top:4px;color:#e8d3a6">${k==='full'?gearText(m.gear):'공성병기·함선을 끌고 옴'}</div>`:''}</div>
      <div><h4>지휘관</h4>${k==='full'?(offs.map(o=>`<div class="orow">${portraitHTML(o,30)}<div>${offName(o)}<div class="muted small">${o.role} · 통${ST(o,'lead')} 무${ST(o,'war')} 지${ST(o,'int')}</div></div></div>`).join('')||'<span class="muted small">지휘관 없음</span>'):offs.length?`<div class="orow">${portraitHTML(offs[0],30)}<div>${esc(offs[0].name)}<div class="muted small">앞장선 장수</div></div></div>${offs.length>1?`<span class="muted small">외 ${offs.length-1}명 (누구인지는 첩보가 있어야 압니다)</span>`:''}`:'<span class="muted small">모름</span>'}
      ${mine?`<h4 style="margin-top:8px">군량</h4><div class="small">🌾 ${fmt(m.food||0)} · 약 ${mo!=null?mo.toFixed(1):'?'}달 버팀${m.hungry?' · <span class="red">굶주림!</span>':''}</div>`:''}</div></div>
    <div class="modal-btns">${!mine&&R(m.to).owner===G.player?aidBtnHTML(m.to,1):''}${mine&&canRecall(m)?`<button onclick="closeModal();marchRecallUI(${m.id})">${m.turn===G.turn?'✖ 출정 취소':'↩ 회군'}</button>`:''}<button onclick="closeModal()">닫기</button></div>`);}
// 원군: 적이 노리는 우리 고을로 보낼 곳을 지도에서 고른다
function reinforceDialog(target){
  const src=regionsOf(G.player).filter(r=>r.id!==target&&canCommand(r.id)&&troopsSum(r.troops)>0&&ownPath(G.player,r.id,target));
  UI.pickOnMap({title:`${R(target).displayName}에 원군을 보낼 고을`,valid:src.map(r=>r.id),color:'#7fd0ff',onPick:id=>transferDialog(id,target)});
}

// ---------- 첩보로 아는 다른 나라 땅 ----------
const loyWord=v=>v>=75?'굳음':v>=50?'보통':v>=30?'흔들림':'불만 많음';
function intelHTML(id){const r=R(id),it=intelOf(id);
  if(!it.level)return `<div class="intel none">🕵 알려진 것이 없습니다. <b>계략 → 첩보</b>로 병력·인구·성벽·인물을 알아 오세요.</div>`;
  if(it.level==='rough')return `<div class="intel none">병력 대강 <b>${troopInfo(r)}명</b> (국경 너머로 본 것) · 방어 ${defenseOf(r)>=60?'단단함':defenseOf(r)>=35?'보통':'허술함'}<br><span class="muted">자세한 규모는 첩보로 알 수 있습니다.</span></div>`;
  const d=it.d;const offs=d.officers.map(OFF).filter(Boolean);
  return `<div class="intel ${it.level}"><div class="small"><b>${it.traitor?'👁 내통자 보고 (늘 보임)':`📜 첩보 — ${it.age?it.age+'달 전':'이번 달'}`}</b></div>
    <div class="kv"><span>인구</span><span>${fmt(d.pop)}</span><span>성벽</span><span>${Math.round(d.wall)}${isSiege(r)?' (공성전)':''}</span><span>🛡 방어도</span><span><b>${defenseOf({...r,wall:d.wall,train:d.train})}</b> · 망루 ${towersOf({...r,wall:d.wall})}</span><span>훈련도</span><span>${Math.round(d.train)}</span><span>민심</span><span>${Math.round(d.loyalty)}</span><span>창고</span><span>식량 ${fmt(d.food)} · 금전 ${fmt(d.gold)}</span></div>
    <div style="margin-top:4px"><b class="small">주둔군</b>${troopsHTML(d.troops,r.owner)}</div>${gearSum(d.gear)?`<div class="small"><b>병기·함선</b> ${gearText(d.gear)}</div>`:''}
    ${intelPeople(d,r)}${nationIntelHTML(r.owner)}</div>`;}
// 첩보로 안 그 나라의 외교 사정
function nationIntelHTML(n){const ni=nationIntelOf(n);if(!ni)return '';const tr=Object.entries(ni.treaties);const rel=Object.entries(ni.relations).filter(([b])=>b!==n&&G.nations[b]&&G.nations[b].alive&&b!=='중립').sort((a,b)=>a[1]-b[1]);
  const word=v=>v>=40?'가까움':v>=10?'괜찮음':v>-20?'데면데면':v>-50?'나쁨':'원수';
  return `<div class="small" style="margin-top:6px"><b>🤝 ${n}의 외교</b> <span class="muted">(${ni.traitor?'내통자 보고':ni.age?ni.age+'달 전 첩보':'이번 달 첩보'})</span><br>
    약조: ${tr.length?tr.map(([b,t])=>b+' '+t).join(' · '):'없음'}<br>사이: ${rel.map(([b,v])=>`<span style="color:${v<-20?'#f2a99b':v>20?'#9fd68a':''}">${b} ${word(v)}</span>`).join(' · ')}<br>
    출정 준비: ${ni.marches.length?ni.marches.map(m=>`<b>${R(m.to).displayName}</b>(${R(m.to).owner}) 약 ${fmt(Math.round(m.size/500)*500)}명${m.delay?' · '+m.delay+'달 뒤':''}`).join(' · '):'없음'} · 나라 병력 약 ${fmt(Math.round(ni.troops/1000)*1000)}</div>`;}
// ---------- 계략 ----------
function plotDialog(target){const r=R(target);if(r.owner===G.player)return;
  const ag=plotAgents(G.player,target).sort((a,b)=>ST(b,'int')+ST(b,'cha')-ST(a,'int')-ST(a,'cha'));const N=G.nations[G.player];
  const it=intelOf(target);const known=it.level==='live'||it.level==='report'?it.d.officers.map(OFF).filter(o=>o&&o.status==='active'&&o.nation===r.owner&&!o.king):[];
  let gov=r.governor?OFF(r.governor):null;if(gov&&(gov.king||gov.nation!==r.owner))gov=null;const rs=ranksOf(G.player);
  const agSel=`<select id="pl-ag">${ag.map(o=>`<option value="${o.id}" ${(o.ap||0)>0?'':'disabled'}>${esc(o.name)} (지${ST(o,'int')} 매${ST(o,'cha')} · ${esc(R(o.location).displayName)}) · ⚡${o.ap||0}</option>`).join('')}</select>`;
  modal(`<h2>🕵 계략 — ${esc(r.displayName)} <span class="muted" style="font-size:15.5px">${r.owner}</span></h2>
    ${ag.length?`<div class="line">맡길 인물 ${agSel}</div>`:`<p class="red">4걸음 안에 쉬고 있는 인물이 없습니다${isKing()?'':' (장수·책사로 플레이할 때는 나만 계략을 쓸 수 있습니다)'}.</p>`}
    <div class="cmd"><h4>첩보 보내기 <span class="small muted">금전 60 · 행동력 1</span></h4><p>병력·창고·인물 등을 알아 옵니다 (6달 동안 표시).</p><button class="primary" data-p="spy" ${!ag.some(o=>(o.ap||0)>0)?'disabled':''}>첩보 보내기</button></div>
    <div class="cmd"><h4>태수 꼬드기기 (내통) <span class="small muted">행동력 1</span></h4><p>${gov?`태수 <b>${esc(gov.name)}</b>${it.level==='report'||it.level==='live'?` (충성 ${loyWord(gov.loyalty)})`:''}`:'꼬드길 태수가 없습니다'}. 넘어오면 우리가 칠 때 성문을 열어 줍니다. 들키면 관계가 나빠집니다.</p>
      ${bribeHTML('sb',gov)}<div class="line"><span class="small" id="sb-val"></span><button class="primary" data-p="suborn" ${!ag.some(o=>(o.ap||0)>0)||!gov?'disabled':''}>꼬드기기</button></div></div>
    <div class="cmd"><h4>인재 빼 오기 (회유·매수) <span class="small muted">행동력 1</span></h4><p>관등과 뇌물로 꾀어 데려옵니다. 충성이 낮을수록 잘 넘어옵니다.</p>
      ${known.length?`<div class="line">데려올 인물 <select id="pl-t">${known.map(o=>`<option value="${o.id}">${esc(o.name)} (${o.role} · 충성 ${loyWord(o.loyalty)})</option>`).join('')}</select></div>
      <div class="line">줄 관등 <select id="pl-rk">${rs.map((x,i)=>`<option value="${x.id}" ${i===Math.floor(rs.length/2)?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>${bribeHTML('lb',known[0])}<div class="line"><span class="small" id="lb-val"></span><button class="primary" data-p="lure" ${!ag.some(o=>(o.ap||0)>0)?'disabled':''}>회유하기</button></div>`:'<p class="small muted">누가 있는지 모릅니다. 먼저 첩보를 보내세요.</p>'}</div>
    <div class="modal-btns"><button onclick="closeModal()">닫기</button></div>`,box=>{
    bribeBind('sb',()=>gov);bribeBind('lb',()=>$('pl-t')?OFF(+$('pl-t').value):null);if($('pl-t'))$('pl-t').onchange=()=>bribeBind('lb',()=>OFF(+$('pl-t').value));
    box.querySelectorAll('button[data-p]').forEach(b=>b.onclick=()=>{const e=+$('pl-ag').value;let res;
      if(b.dataset.p==='spy')res=spy(G.player,e,target);
      if(b.dataset.p==='suborn')res=suborn(G.player,e,target,bribeRead('sb'));
      if(b.dataset.p==='lure')res=lureOfficer(G.player,e,+$('pl-t').value,bribeRead('lb'),$('pl-rk').value);
      logMsg(`계략(${r.displayName}): ${res.msg}`,res.ok?'big':'');toast(res.msg,3500);resSfx(res,'plot');closeModal();MV.sel=target;refreshAll();slOpen('town','info');});});}
// 뇌물 고르기: 금전·비단·식량·보물 (보물은 그림 단추로, 상대가 좋아하면 ♥)
function bribeHTML(id,t){const N=G.nations[G.player],src=[...new Set(bribeItemSrc(G.player))];const opt=(a,u)=>a.map(v=>`<option value="${v}">${v?fmt(v)+u:'없음'}</option>`).join('');
  return `<div class="bribe" id="${id}-box"><div class="line" style="gap:6px;flex-wrap:wrap"><span class="small muted">뇌물</span>
    <label class="small">💰<select id="${id}-g">${opt([0,200,400,800,1500],' 금전')}</select></label>
    <label class="small">🧵<select id="${id}-s" ${(N.silk||0)<5?'disabled':''}>${opt([0,5,10,20,40].filter(v=>v<=(N.silk||0)),'필')}</select></label>
    <label class="small">🌾<select id="${id}-f">${opt([0,500,1000,2000,4000],' 식량')}</select></label></div>
    ${src.length?`<div class="small muted" style="margin-top:4px">보물 ${isKing()?'(나라 보물고)':'(내 소지품)'} — 하나를 고르면 함께 보냅니다</div><div class="ib-grid bribe-items">${src.map(k=>{const it=ITEMS[k],like=t&&it.likes===t.role;return `<button class="item-btn" data-bi="${id}:${k}" title="${esc(it.desc)}"><span class="ib-ico" style="background:${ITEM_KIND_COL[it.kind]||'#555'}">${it.icon}</span><span class="ib-txt"><b>${it.name}${like?' <span class="bp-like">♥</span>':''}</b><small>값 ${fmt(it.price)}${like?' · 좋아함':''}</small></span></button>`;}).join('')}</div>`:'<div class="small muted" style="margin-top:4px">줄 수 있는 보물이 없습니다 (시장에서 살 수 있음)</div>'}</div>`;}
function bribeRead(id){const v=x=>+(($(id+'-'+x)||{}).value||0);const sel=document.querySelector(`[data-bi^="${id}:"].on`);return {gold:v('g'),silk:v('s'),food:v('f'),item:sel?sel.dataset.bi.split(':')[1]:null};}
function bribeBind(id,tf){const box=$(id+'-box');if(!box)return;const upd=()=>{const t=tf(),b=bribeRead(id),v=bribeValue(b,t);const el=$(id+'-val');if(el)el.innerHTML=`뇌물 값 <b style="color:#ffe9a8">${fmt(Math.round(v))}</b> 금전어치${b.item&&t&&ITEMS[b.item].likes===t.role?' <span class="bp-like">♥ 좋아하는 물건 (2배)</span>':''} · `;
    box.querySelectorAll('[data-bi]').forEach(x=>{const k=x.dataset.bi.split(':')[1],like=t&&ITEMS[k].likes===t.role;x.querySelector('b').innerHTML=ITEMS[k].name+(like?' <span class="bp-like">♥</span>':'');});};
  box.querySelectorAll('select').forEach(s=>s.onchange=upd);box.querySelectorAll('[data-bi]').forEach(x=>x.onclick=()=>{const was=x.classList.contains('on');box.querySelectorAll('[data-bi]').forEach(y=>y.classList.remove('on'));if(!was)x.classList.add('on');upd();});upd();}
// ---------- 관등·대우 ----------
function ranksDialog(){const rs=ranksOf(G.player);const edit=isKing();const N=G.nations[G.player];
  const holders=id=>officersOf(G.player).filter(o=>o.rank===id).length;
  const cost=rs.reduce((a,x)=>{const n=holders(x.id);return {g:a.g+x.gold*n,f:a.f+x.food*n,s:a.s+x.silk*n};},{g:0,f:0,s:0});
  modal(`<h2>관등과 대우 — ${G.player}</h2>
    <p class="small">위쪽일수록 높은 관등입니다. 녹봉(매달 금전·식량, 정월에 비단)을 주지 못하면 충성이 떨어지고, 공적에 비해 낮은 관등이면 서운해합니다. 식읍은 높은 관등에게 내리는 땅으로, 충성이 오르는 대신 나라 세금이 조금 줄어듭니다.</p>
    <table class="grid-table"><thead><tr><th>관등</th><th>금전/달</th><th>식량/달</th><th>비단/해</th><th>식읍(호)</th><th>인원</th>${edit?'<th></th>':''}</tr></thead><tbody>
    ${rs.map((x,i)=>`<tr data-i="${i}"><td>${edit?`<input data-f="name" value="${esc(x.name)}" maxlength="8" style="width:90px">`:esc(x.name)}</td>${['gold','food','silk','fief'].map(f=>`<td>${edit?`<input data-f="${f}" type="number" min="0" value="${x[f]}" style="width:64px">`:x[f]}</td>`).join('')}<td class="num">${holders(x.id)}</td>
      ${edit?`<td><button data-a="up" ${i===0?'disabled':''}>▲</button><button data-a="down" ${i===rs.length-1?'disabled':''}>▼</button><button class="danger" data-a="del" ${rs.length<=2?'disabled':''}>✕</button></td>`:''}</tr>`).join('')}</tbody></table>
    <p class="small">지금 녹봉: 매달 금전 ${fmt(cost.g)} · 식량 ${fmt(cost.f)}, 해마다 비단 ${fmt(cost.s)} (가진 비단 ${fmt(N.silk||0)})</p>
    <div class="modal-btns">${edit?`<button id="rk-add">관등 추가</button><button id="rk-reset">나라 기본값으로</button><button class="primary" id="rk-save">저장</button>`:'<span class="small muted">관등은 왕이 정합니다.</span>'}<button onclick="closeModal()">닫기</button></div>`,box=>{
    if(!edit)return;
    const read=()=>{box.querySelectorAll('tr[data-i]').forEach(tr=>{const x=rs[+tr.dataset.i];tr.querySelectorAll('input[data-f]').forEach(inp=>{const f=inp.dataset.f;x[f]=f==='name'?(inp.value.trim()||x.name):Math.max(0,+inp.value||0);});});};
    box.querySelectorAll('button[data-a]').forEach(b=>b.onclick=()=>{read();const i=+b.closest('tr').dataset.i;
      if(b.dataset.a==='up')[rs[i-1],rs[i]]=[rs[i],rs[i-1]];if(b.dataset.a==='down')[rs[i+1],rs[i]]=[rs[i],rs[i+1]];
      if(b.dataset.a==='del'){const gone=rs.splice(i,1)[0];const low=rs[Math.min(i,rs.length-1)];officersOf(G.player).forEach(o=>{if(o.rank===gone.id)o.rank=low.id;});}
      ranksDialog();});
    $('rk-add').onclick=()=>{read();rs.push({id:'c'+(++G.seq),name:'새 관등',gold:10,food:20,silk:0,fief:0});ranksDialog();};
    $('rk-reset').onclick=()=>{const def=makeRanks(G.player);officersOf(G.player).forEach(o=>{const i=rs.findIndex(x=>x.id===o.rank);o.rank=def[clampN(Math.round(i/rs.length*def.length),0,def.length-1)].id;});G.nations[G.player].ranks=def;ranksDialog();};
    $('rk-save').onclick=()=>{read();toast('관등을 저장했습니다');officersDialog();};});}
// 관등 바꾸기·상 내리기: 왕은 바로, 장수·책사는 왕에게 건의 (거절될 수 있음)
function setRankUI(offId,rankId){const res=isKing()?appoint(G.player,offId,rankId):propose('rank',offId,rankId);toast(res.msg,3200);resSfx(res,'bestow');logMsg(res.msg,res.ok?'':'war');refreshAll();officersDialog();}
function giftDialog(offId){const o=OFF(offId);const N=G.nations[G.player];
  modal(`<h2>${portraitHTML(o,48)} ${esc(o.name)}에게 상 내리기 ${disTag(o)}</h2><p class="small">충성 ${Math.round(o.loyalty)} · 공적 ${o.merit||0}. 충성이 낮을수록 상의 효과가 큽니다.${isKing()?'':' 장수·책사는 왕에게 건의합니다 (행동력 1, 거절될 수 있음).'}</p>
    <div class="line" style="flex-wrap:wrap;gap:6px">${Object.entries(GIFTS).map(([k,g])=>`<button data-g="${k}" ${g.gold&&N.gold<g.gold||g.silk&&(N.silk||0)<g.silk?'disabled':''}>${g.name}${g.gold&&k!=='gold'?` (금전 ${g.gold})`:''}</button>`).join('')}</div>
    <p class="small muted">가진 금전 ${fmt(N.gold)} · 비단 ${fmt(N.silk||0)}</p><div class="modal-btns"><button onclick="officersDialog()">돌아가기</button></div>`,box=>{
    box.querySelectorAll('button[data-g]').forEach(b=>b.onclick=()=>{const res=isKing()?bestow(G.player,offId,b.dataset.g):propose('gift',offId,b.dataset.g);toast(res.msg,3200);resSfx(res,'gift');logMsg(res.msg);refreshAll();officersDialog();});});}
const healthTag=o=>`${o.injured>0?`<span class="tag red">${o.injSev>=2?'중상':'부상'} ${o.injured}달</span>`:''}${o.sick>0?`<span class="tag red">${o.sickSev?'중병':'병'}</span>`:''}${o.age>=62?'<span class="tag">노쇠</span>':''}`;
// ---------- 혈연·포로·혼인 ----------
const kinTag=o=>{const k=kinOf(o).length,c=(o.children||[]).length,gr=Object.keys(o.grudge||{}).filter(x=>o.grudge[x]>=20);
  return `${k||c||o.spouse?`<span class="tag" title="혈연 ${k}명 · 자식 ${c}명${o.spouse?' · 배우자 '+o.spouse.name:''}">👪${k+c}</span>`:''}${gr.length?`<span class="tag red" title="원한: ${gr.join(', ')}">원한</span>`:''}${isSworn(meOf(),o)?'<span class="tag gold" title="나와 의형제">🍑</span>':''}`;};
// 포로 처분: 왕은 바로, 장수·책사는 왕에게 건의한다
function captiveUI(id,act){const o=OFF(id);if(!o)return '';let msg;
  if(isKing())msg=captiveAct(o,act);
  else{const k=kingOf(G.player);if(Math.random()<.7){msg=`${k.name}이(가) 건의를 받아들였다 — `+captiveAct(o,act);}else{const a=pick(['hire','free','hire']);msg=`${k.name}이(가) 건의를 물리치고 스스로 정했다 — `+captiveAct(o,a);}}
  logMsg(msg,act==='kill'?'war':'event');G.captives=G.captives.filter(x=>OFF(x)&&OFF(x).status==='captive');refreshAll();return msg;}
function captiveDialog(ids,next){const list=ids.map(OFF).filter(o=>o&&o.status==='captive'&&o.captor===G.player);if(!list.length){if(UI._capOn){UI._capOn=false;closeModal();}next&&next();return;}UI._capOn=true;
  modal(`<h2>⛓ 포로 처분</h2><p class="small">내가 참여한 전투에서 적장을 사로잡았습니다. 지금 바로 처분을 정할 수 있습니다.<br>등용: 우리 편이 될지 묻습니다 (매력·혈연·원한에 따라). 해방: 그 나라와 관계가 좋아지고 은혜를 기억합니다. 처형: 평판이 떨어지고 피붙이들이 원한을 품습니다. 지금 정하지 않으면 포로가 갇힌 고을의 감옥에 직접 가서 정해야 합니다.</p>
    <table class="grid-table"><tbody>${list.map(o=>`<tr><td>${portraitHTML(o,40)}</td><td><b>${esc(o.name)}</b> <span class="muted">${o.nation} · ${o.role}</span>${kinTag(o)}<div class="small muted">통${o.stats.lead} 무${o.stats.war} 지${o.stats.int} 정${o.stats.pol} 매${o.stats.cha} · ${o.age}세${kinIn(o,G.player)?` · 우리 나라에 피붙이·의형제 ${kinIn(o,G.player)}명`:''}${grudgeOf(o,G.player)>=20?' · 우리에게 원한':''}</div></td>
      <td><button class="primary" data-c="${o.id}" data-a="hire">등용</button> <button data-c="${o.id}" data-a="free">해방</button> <button data-c="${o.id}" data-a="ransom" ${o.ransomAsk===G.turn?'disabled':''}>💰 몸값 요구</button> <button class="danger" data-c="${o.id}" data-a="kill">처형</button> <button data-later="${o.id}">나중에 정하기</button><div class="small muted">📍 ${typeof capWhere==='function'?capWhere(o):''}에 가둠</div></td></tr>`).join('')}</tbody></table>
    ${list.length>1?'<div class="modal-btns"><button id="cap-later">모두 나중에 정하기</button></div>':''}`,box=>{
    box.querySelectorAll('button[data-later]').forEach(b=>b.onclick=()=>captiveDialog(ids.filter(x=>x!==+b.dataset.later),next));/* 이 포로만 미룬다 */
    box.querySelectorAll('button[data-c]').forEach(b=>b.onclick=()=>{const cid=+b.dataset.c,msg=captiveUI(cid,b.dataset.a,true);if(b.dataset.a==='ransom'||(OFF(cid)||{}).petT===G.turn)ids=ids.filter(x=>x!==cid);/* 몸값을 부른 포로는 답을 기다리므로 이 창에서 뺀다 */toast(msg,3500);actSfx({hire:'bestow',free:'deal',kill:'drum'}[b.dataset.a]||'ok');captiveDialog(ids,next);});
    const all=box.querySelector('#cap-later');if(all)all.onclick=()=>{UI._capOn=false;closeModal();next&&next();};});}
function matchDialog(ev,next){const me=OFF(ev.me);if(!me||me.spouse){next&&next();return;}
  if(ev.opts.length>2)ev.opts=ev.opts.sort(()=>Math.random()-.5).slice(0,Math.random()<.5?1:2);const one=ev.opts.length===1;
  modal(`<h2>💍 혼담 제의</h2><div class="nd-head">${portraitHTML(me,56)}<div>${one?'한 가문에서':'여러 가문에서'} <b>${cJo(esc(me.name),'과','와')}</b>의 혼인을 제안하였습니다.<br>${one?'혼담을 받아들이시겠습니까?':'어느 혼담을 받아들이시겠습니까?'}</div></div>
    <div class="mt-list">${ev.opts.map(o=>`<div class="cmd"><div><h4>${esc(o.label)}</h4><div class="mt-d">${o.desc.split(' · ').map(x=>`<span>${esc(x)}</span>`).join('')}</div></div><button class="primary" data-m="${o.k}">혼인 수락</button></div>`).join('')}</div>
    <div class="modal-btns"><button data-m="none">혼담 거절</button></div>`,box=>{
    box.querySelectorAll('button[data-m]').forEach(b=>b.onclick=()=>{const msg=resolveMatch(ev,b.dataset.m);if(msg){logMsg(msg,'big');toast(msg,3500);}closeModal();refreshAll();next&&next();});});}
// 달 보고를 닫은 뒤: 새 포로 → 이벤트 차례로
function afterReport(){closeModal();const me=meOf(),fresh=(G.newCaptives||[]).splice(0).filter(id=>{const o=OFF(id);return o&&o.status==='captive'&&o.captor===G.player;}),caps=fresh.filter(id=>me&&me.status==='active'&&OFF(id).capFight===me.id);/* 내가 참여한 전투의 포로만 바로 묻는다. 나머지는 갇힌 고을에 가서 정한다 */
  for(const id of fresh)if(!caps.includes(id))logMsg(`⛓ 사로잡은 ${OFF(id).name}을(를) ${capWhere(OFF(id))} 감옥에 가두었다.`,'event');
  const runPending=()=>{const ev=(G.pending||[]).shift();if(!ev)return;if(ev.kind==='match')matchDialog(ev,runPending);else runPending();};
  captiveDialog(caps,runPending);}
// ---------- 인물 상세 ----------
function officerDetail(id){const o=OFF(id);if(!o)return;const rk=rankOf(o);const loc=o.location?R(o.location):null;
  const bar=(k)=>{const v=o.stats[k],c=ST(o,k),lv=statLv(o,k),x=xpOf(o)[k]||0,a=lv>1?lvNeed(lv-1):0,nx=lv<LV_MAX?lvNeed(lv):null,sk=LV_SKILL.find(q=>q>lv);
    return `<div class="statrow slv" title="${STAT_NAMES[k]} Lv ${lv} · 경험 ${Math.floor(x)}${nx?' / '+nx:' (최고)'}${sk?' · Lv '+sk+'에 새 특기':''}"><span class="muted">${STAT_NAMES[k]}</span><em>Lv ${lv}</em><div><div class="bar"><i style="width:${c}%"></i>${c<v?`<i style="width:${v-c}%;background:#7a3b33;opacity:.7"></i>`:''}</div><div class="bar xp"><i style="width:${nx?Math.round((x-a)/(nx-a)*100):100}%"></i></div></div><b>${c<v?`<span style="color:#f2a99b">${c}</span>/${v}`:c>v?`<span style="color:#9fd6ff" title="소지품 +${c-v}">${c}</span>`:v}</b><small class="muted">${nx?Math.floor(x)+'/'+nx:'최고'}</small></div>`;};
  const health=[o.injured>0?`${o.injSev>=2?'중상':'부상'} (${o.injured}달 더)`:'',o.sick>0?`${o.sickSev?'중병':'병'} (${o.sick}달)`:'',o.age>=62?'노쇠':''].filter(Boolean).join(' · ')||'건강함';
  const kin=kinOf(o);const kids=o.children||[];const gr=Object.entries(o.grudge||{}).filter(([,v])=>v>=5);
  modal(`<div class="det"><div class="det-head">${portraitHTML(o,96)}<div><h2 style="margin:0">${esc(o.name)} ${o.king?'<span class="tag gold">왕</span>':''}${o.id===G.me?'<span class="tag gold">나</span>':''}</h2>
      <div class="muted">${svTag(o)} · ${o.role} · ${sexText(isF(o))} · ${o.age}세 </div>
      <div class="kv" style="margin-top:6px"><span>소재지</span><span>${loc?esc(loc.displayName):'-'}${o.travel?' (이동 중)':o.marching?' (출정)':''}</span>${postOf(o)?`<span>부임지</span><span>${postText(o)}${o.id===G.me&&!o.king&&!o.travel&&!o.marching?` <a href="#" onclick="if(UI.pet)UI.pet.f=null;petitionDialog('post');return false">옮기기 건의</a>`:''}</span>`:''}<span>건강</span><span style="color:${health==='건강함'?'#9fd68a':'#f2a99b'}">${health} · 체력 ${Math.round(o.health||80)}</span>
      <span>공적</span><span>${o.merit||0}</span><span>명성</span><span>${fameTier(fameOf(o)).icon} ${fameOf(o)} (${fameTier(fameOf(o)).name})${o.id===G.me?' <a href="#" onclick="fameDialog();return false">득 보기</a>':''}</span><span>충성${o.nation===G.player?' '+disTag(o):''}</span><span style="color:${o.king||o.id===G.me?'':o.loyalty<35?'#f2a99b':o.loyalty<55?'#ffd36b':'#9fd68a'}">${o.king||o.id===G.me?'-':o.nation!==G.player?Math.round(o.loyalty)+' ('+loyWord(o.loyalty)+', '+o.nation+'에 대한)':Math.round(o.loyalty)+' ('+loyWord(o.loyalty)+')'}</span>${meOf()&&o!==meOf()?`<span>친밀</span><span style="color:#ffe9a8">${bondOf(meOf(),o)} <span class="small muted">(${esc(meOf().name)}과(와))</span></span>`:''}${o.fief?`<span>식읍</span><span>${o.fief}호</span>`:''}</div>
      <div class="det-items"><b class="small">💎 소지품 ${itemsOf(o).length}/${ITEM_HOLD}</b> ${itemsOf(o).length?itemsOf(o).map(itemTag).join(''):'<span class="small muted">지닌 물건 없음</span>'}</div></div></div>
    <div class="det-cols"><div><h4>능력</h4>${['lead','war','int','pol','cha'].map(bar).join('')}<p class="small muted">한 일에 맞는 능력의 경험이 오르고, 레벨이 오르면 그 능력치도 오릅니다. <b>Lv ${LV_SKILL.join('·')}</b>마다 새 특기를 배웁니다. 붉은 숫자는 부상·병·나이로 떨어진 능력입니다.</p></div>
    <div><h4>가족·혈연</h4><div class="kv"><span>성별</span><span>${isF(o)?'여자':'남자'}</span><span>${o.spouse?(isF(o)?'남편':'아내'):'배우자'}</span><span>${o.spouse?esc(o.spouse.name)+({noble:' (귀족 가문)',general:' (장수 집안)',royal:' (왕실)',common:' (백성)'}[o.spouse.kind]||''):'미혼'}</span></div>
      <div class="small" style="margin-top:4px"><b>자식</b> ${kids.length?kids.map(c=>`${c.fem?'딸':'아들'} ${esc(c.name)} ${G.year-c.born}세${c.id?' (출사)':c.role==='왕자'?' (왕실)':''}`).join(' · '):'없음'}</div>
      <div class="small" style="margin-top:4px"><b>혈연</b> ${kin.length?kin.map(k=>`<a href="#" data-k="${k.id}">${esc(k.name)}</a> <span class="muted">(${k.nation}${k.status!=='active'?' · '+({captive:'포로',ronin:'재야'}[k.status]||k.status):''})</span>`).join(' · '):'없음'}</div>
      <div class="small" style="margin-top:4px"><b>원한</b> ${gr.length?gr.map(([n,v])=>`<span class="red">${n} ${Math.round(v)}</span>`).join(' · '):'없음'}</div>
      <p class="small muted">같은 나라에 피붙이가 있으면 충성이 오르고, 피붙이를 죽인 나라에는 원한을 품어 그 나라에 등용되거나 회유되지 않습니다.</p></div></div>
    ${growHTML(o)}${meetHTML(o)}${trainHTML(o)}
    <div class="modal-btns">${typeof relationsDialog==='function'&&OFF(id)&&OFF(id).nation===G.player?`<button onclick="relationsDialog(${id})">🫱 관계도</button>`:''}<button onclick="officersDialog()">인재 목록</button><button class="primary" onclick="closeModal()">닫기</button></div></div>`,box=>{
    box.querySelectorAll('a[data-k]').forEach(a=>a.onclick=e=>{e.preventDefault();officerDetail(+a.dataset.k);});
    box.querySelectorAll('button[data-gr]').forEach(b=>b.onclick=()=>growAct(id,b.dataset.gr));
    box.querySelectorAll('button[data-meet]').forEach(b=>b.onclick=()=>{const [k,arg]=b.dataset.meet.split(':');if(k==='talk'&&talkOpen(id,()=>officerDetail(id)))return;const res=k==='talk'?talkTo(G.me,id):giftTo(G.me,id,arg);toast(res.msg,3500);resSfx(res,k==='talk'?'talk':'gift');if(res.ok)logMsg(res.msg);refreshAll();officerDetail(id);});
    box.querySelectorAll('button[data-tr]').forEach(b=>b.onclick=()=>{const [kind,stat,a,c]=b.dataset.tr.split(':');
      const res=kind==='self'?trainOff(G.player,+a,stat):teach(G.player,+a,+c,stat,kind==='ask');toast(res.msg,3500);resSfx(res,kind==='self'?'train':'learn');if(!res.wait)logMsg(res.msg,res.ok?'':'');refreshAll();officerDetail(id);});});}
// 수련·학문: 왕은 누구에게나, 장수·책사는 나만 (가르침은 사저: court.js teachDialog)
// 지도 옆 "머무는 인물"을 누르면 바로 쓰는 작은 메뉴: 대화·선물·가르침·자세히
function quickMeet(id,ev){if(ev)ev.stopPropagation();const o=OFF(id),me=meOf();{const q=$('quick-meet');if(q)q.remove();}if(UI.qmGift&&UI.qmGift!==id)UI.qmGift=null;if(!o)return;
  const N=G.nations[G.player];const err=me&&o!==me?meetCheck(me,o):null;const mine=o.nation===G.player;
  let h=`<div class="qm-head">${portraitHTML(o,28)}<b>${esc(o.name)}</b><span class="small muted">${o.role}${me&&o!==me?' · 친밀 '+bondOf(me,o):''}</span> ${typeof personaTag==='function'?personaTag(o)+' '+(me&&o!==me?compatTag(me,o):''):''}</div>`;
  if(!me||o===me)h+='';
  else if(err)h+=`<div class="small muted qm-note">${esc(err)}</div>${o.location&&R(o.location).owner===G.player&&!me.travel&&me.location!==o.location?`<button data-q="go">🚶 ${esc(R(o.location).displayName)}(으)로 가기</button>`:''}`;
  else{h+=`<button data-q="talk" ${N.ap<=0?'disabled':''}>🗣 대화하기 <span class="small muted">행동력 1</span></button>`;
    // 선물은 「🎁 선물하기…」 하나로 묶고, 누르면 고를 물건이 펼쳐진다
    if(UI.qmGift===id)h+=`<div class="qm-sub"><button data-q="giftback">◀ 선물 고르기 닫기</button>`+Object.entries(PRESENTS).map(([k,p])=>`<button data-q="gift:${k}" ${p.gold&&N.gold<p.gold||p.silk&&(N.silk||0)<p.silk?'disabled':''}>🎁 ${p.name} <span class="small muted">${p.gold?'금전 '+p.gold:'비단 '+p.silk}${p.likes?' · '+p.likes+'에게 인기':''}</span></button>`).join('')+'</div>';
    else h+=`<button data-q="gifts">🎁 ${o.nation===G.player&&isKing()?'하사·선물':'선물하기'}… <span class="small muted">${Object.keys(PRESENTS).length}가지</span></button>`;
    }
  h+=`<button data-q="detail">👤 자세히 보기</button>`;
  const box=document.createElement('div');box.id='quick-meet';box.className='quick-meet';box.innerHTML=h;document.body.appendChild(box);
  const x=Math.min(innerWidth-box.offsetWidth-8,(ev?ev.clientX:innerWidth/2)-box.offsetWidth-6),y=Math.min(innerHeight-box.offsetHeight-8,ev?ev.clientY-20:100);
  box.style.left=Math.max(8,x)+'px';box.style.top=Math.max(8,y)+'px';
  box.querySelectorAll('button[data-q]').forEach(b=>b.onclick=e=>{e.stopPropagation();const [k,arg]=b.dataset.q.split(':');
    if(k==='detail'||k==='teach'){closeQuick();officerDetail(id);if(k==='teach')setTimeout(()=>{const t=[...document.querySelectorAll('#modal h4')].find(h=>/가르침|수련/.test(h.textContent));if(t)t.scrollIntoView({block:'start',behavior:'smooth'});},60);return;}
    if(k==='go'){closeQuick();goThere(o.location);return;}
    if(k==='gifts'||k==='giftback'){UI.qmGift=k==='gifts'?id:null;const L=parseFloat(box.style.left)+box.offsetWidth+6,T=parseFloat(box.style.top)+20;quickMeet(id,{clientX:L,clientY:T,stopPropagation(){}});return;}
    if(k==='talk'&&talkOpen(id))return;const res=k==='talk'?talkTo(G.me,id):giftTo(G.me,id,arg);toast(res.msg,3500);resSfx(res,k==='talk'?'talk':'gift');if(res.ok)logMsg(res.msg);refreshAll();quickMeet(id,{clientX:parseFloat(box.style.left)+box.offsetWidth+6,clientY:parseFloat(box.style.top)+20,stopPropagation(){}});});}
function closeQuick(){const q=$('quick-meet');if(q)q.remove();UI.qmGift=null;}
document.addEventListener('pointerdown',e=>{const q=$('quick-meet');if(q&&!q.contains(e.target))q.remove();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeQuick();});
// 교류: 나와 이 인물 (같은 고을에 있어야 한다)
function meetHTML(o){const me=meOf();if(!me||o===me||o.status!=='active')return '';const N=G.nations[G.player];const err=meetCheck(me,o);const bond=bondOf(me,o);
  let h=`<div class="cmd" style="margin-top:10px"><h4>🗣 교류 — ${esc(me.name)}과(와) ${esc(o.name)} <span class="small muted">친밀 <b style="color:#ffe9a8">${bond}</b></span></h4>
    <p class="small muted">친밀이 높을수록 가르침을 주고받기 쉽고 충성이 오릅니다. 만나려면 내가 그 인물이 있는 고을에 가 있어야 합니다.</p>`;
  if(err){h+=`<p class="small">${esc(err)}</p>${o.location&&R(o.location).owner===G.player&&!me.travel?`<button onclick="goThere(${o.location});officerDetail(${o.id})">🚶 ${esc(R(o.location).displayName)}(으)로 가기</button>`:''}</div>`;return h;}
  h+=`<div class="line" style="flex-wrap:wrap;gap:6px"><button data-meet="talk" ${N.ap<=0?'disabled':''}>🗣 대화하기 (행동력 1)</button>
    ${Object.entries(PRESENTS).map(([k,p])=>`<button data-meet="gift:${k}" ${p.gold&&N.gold<p.gold||p.silk&&(N.silk||0)<p.silk?'disabled':''}>🎁 ${p.name} <span class="small muted">${p.gold?'금전 '+p.gold:'비단 '+p.silk}${p.likes?' · '+p.likes+'이(가) 좋아함':''}</span></button>`).join('')}</div></div>`;
  return h;}
function trainHTML(o){if(o.nation!==G.player||o.status!=='active')return '';const N=G.nations[G.player];
  const mayAct=x=>isKing()||x===G.me;if(!mayAct(o.id))return '';const free=canAct(o);const ap=!usesAP(G.player)||(o.ap||0)>0;const ks=['lead','war','int','pol','cha'];
  // 다른 인물의 수련·가르침은 내가 그 인물이 있는 고을에 가서 만나야 시킬 수 있다
  const me=meOf(),far=me&&o.id!==G.me?meetCheck(me,o):null;
  let h=`<div class="cmd" style="margin-top:10px"><h4>수련·학문 <span class="small muted">금전 30 · 행동력 1 · 그 능력 경험 +3 · 젊을수록 능력치도 잘 늡니다</span></h4>`;
  if(far){h+=`<p class="small muted">${esc(far)}. 수련은 직접 만나서 시켜야 합니다.</p>${o.location&&R(o.location).owner===G.player&&!me.travel?`<button onclick="goThere(${o.location});officerDetail(${o.id})">🚶 ${esc(R(o.location).displayName)}(으)로 가기</button>`:''}</div>`;return h;}
  if(!free)h+=`<p class="small muted">${esc(o.name)}은(는) 이번 달 임무 중이거나 다쳐서 수련할 수 없습니다.</p>`;
  else h+=`<div class="line" style="flex-wrap:wrap;gap:6px">${ks.map(k=>`<button data-tr="self:${k}:${o.id}" ${!ap||o.stats[k]>=100?'disabled':''}>${typeof uic==='function'?uic('tr'+(k=>k[0].toUpperCase()+k.slice(1))(k)):''}${TRAIN[k]} <span class="muted">${STAT_NAMES[k]} ${o.stats[k]} · Lv ${statLv(o,k)}</span></button>`).join('')}</div>`;
  h+=`</div>`;
  return h;}
// ---------- 육성·특기·소지품 (인물 상세) ----------
function growHTML(o){
  const me=meOf(),mineNation=o.nation===G.player,canPick=mineNation&&(isKing()||o.id===G.me);
  const fromItem=k=>{if(skillsOf(o).includes(k))return '';const id=itemsOf(o).find(i=>ITEMS[i].skill===k);return id?ITEMS[id].name+'에서':'';};
  let h=`<div class="det-cols"><div><h4>특기 <span class="small muted">${skillsOf(o).length}/${SKILL_MAX} · 싸움에서 이기다 깨우치기도 합니다</span></h4><div>${effSkills(o).map(k=>skillTag(k,fromItem(k))).join('')||'<span class="muted small">없음</span>'}</div>
    <div class="skill-list small">${effSkills(o).map(k=>`<div class="sk"><b>${SKILLS[k].icon} ${SKILLS[k].name}</b><span class="muted">${SKILLS[k].active?'[전투 중 사용] ':SKILLS[k].kind==='battle'?'[전투] ':'[내정] '}${SKILLS[k].desc}</span></div>`).join('')}</div>`;
  if(o.skillPick)h+=canPick?`<div class="cmd" style="border-color:#f2d79e"><h4>✨ 새 특기 배우기 — 하나를 고르세요</h4>${o.skillPick.map(k=>`<div class="line" style="margin:3px 0"><button class="primary small" data-gr="learn:${k}">${SKILLS[k].icon} ${SKILLS[k].name}</button> <span class="small muted">${SKILLS[k].desc}</span></div>`).join('')}</div>`:'<p class="small" style="color:#ffe9a8">새 특기를 고를 수 있습니다 (왕이나 본인이 고름).</p>';
  h+=`</div><div><h4>소지품 <span class="small muted">${itemsOf(o).length}/${ITEM_HOLD}</span></h4>`;
  h+=itemsOf(o).length?itemsOf(o).map(id=>`<div class="line" style="margin:3px 0;flex-wrap:wrap">${itemTag(id)}
      ${isKing()&&mineNation&&o.id!==G.me?`<button class="small" data-gr="reclaim:${id}" title="보물고로 거둡니다. 충성이 떨어집니다">거두기</button>`:isKing()&&o.id===G.me?`<button class="small" data-gr="reclaim:${id}" title="보물고에 도로 넣어 두고 신하에게 하사할 수 있게 합니다">보물 반납</button>`:''}
      ${o.id===G.me&&!o.king?`<button class="small" data-gr="deposit:${id}" title="보물고에 반납하면 왕과 가까워지고 공적이 오릅니다">보물 반납</button>`:''}</div>`).join(''):'<p class="small muted">지닌 물건이 없습니다.</p>';
  // 왕: 보물고에서 하사
  const vR=mineNation?(o.location&&R(o.location).owner===G.player&&canVault(o.location)&&(vaultOf(o.location).length||!isKing())?R(o.location):isKing()?capOf(G.player):null):null;
  if(vR&&(isKing()?(!o.king||o.id===G.me):(!o.king))){const T=vaultOf(vR);h+=`<h4 style="margin-top:8px">${o.id===G.me?'🎒 보물 수령':'🎁 보물 하사'} <span class="small muted">${esc(vR.displayName)} 보물고 ${T.length}점${o.id===G.me?' · 능력치·특기가 내게 붙음':' · 충성이 오름'}</span></h4>`+
    (T.length?`<div class="ib-grid">${[...new Set(T)].map(id=>`<button class="item-btn" data-gr="bestow:${id}:${vR.id}" ${itemsOf(o).length>=ITEM_HOLD?'disabled':''} title="${esc(ITEMS[id].desc)}"><span class="ib-ico" style="background:${ITEM_KIND_COL[ITEMS[id].kind]||'#555'}">${ITEMS[id].icon}</span><span class="ib-txt"><b>${ITEMS[id].name}${!o.king&&ITEMS[id].likes===o.role?' <span class="bp-like">♥</span>':''}</b><small>${itemStatTxt(id)}${ITEMS[id].skill?' · '+SKILLS[ITEMS[id].skill].name:''}</small></span></button>`).join('')}</div>`:'<p class="small muted">이 고을 보물고가 비었습니다.</p>');}
  // 나: 내 물건을 선물 (직접 만나야 함)
  if(me&&o.id!==me.id&&o.status==='active'&&itemsOf(me).length){const err=meetCheck(me,o);h+=`<h4 style="margin-top:8px">🎀 내 소지품 선물하기 <span class="small muted">친밀이 크게 오름${o.nation===me.nation?' · 충성도 오름':''}</span></h4>`+
    (err?`<p class="small muted">${esc(err)}</p>`:`<div class="line" style="flex-wrap:wrap;gap:4px">${itemsOf(me).map(id=>`<button class="small" data-gr="give:${id}" ${itemsOf(o).length>=ITEM_HOLD?'disabled':''}>${ITEMS[id].icon} ${ITEMS[id].name}${ITEMS[id].likes===o.role?' ♥':''}</button>`).join('')}</div>`);}
  h+=`<p class="small muted">♥ = 이 인물이 특히 좋아하는 물건 (장군은 무기·갑옷·말, 책사는 책). 소지품은 능력치를 올리고, 어떤 것은 특기를 줍니다(✦).</p></div></div>`;
  return h;}
function growAct(oId,spec){const [k,arg,rid0]=spec.split(':');const rid=rid0!=null&&rid0!==''?+rid0:undefined;let r;
  if(k==='learn')r=learnSkill(oId,arg);else if(k==='reclaim')r=reclaimItem(G.player,oId,arg);else if(k==='deposit')r=depositItem(oId,arg);
  else if(k==='bestow')r=bestowItem(G.player,oId,arg,rid,G.me);else if(k==='give')r=giveItem(G.me,oId,arg);
  if(!r)return;toast(r.msg,3500);resSfx(r,{learn:'learn',bestow:'bestow',give:'gift',reclaim:'ok',deposit:'deal'}[k]||'ok');if(r.ok){logMsg(r.msg,k==='learn'?'big':'');}refreshAll();officerDetail(oId);}
// 시장의 보물 가게: 고을 특산물(★)이 싸게 나오고 석 달마다 물건이 바뀐다
// 시장의 물건은 「물건 사고팔기」 한 칸에 모으고 안에서 분류로만 나눈다 (보물 · 장터 물품 · 안채 선물 · 내 물건 팔기)
const SHOP_TABS=[['gem','💎 보물',r=>gemShopHTML(r)],['bag','🎒 장터 물품',r=>goodsHTML(r)],['silk','🧵 비단',r=>silkShopHTML(r)],['gift','🎀 안채 선물',r=>wgiftShopHTML(r)],['sell','💰 내 물건 팔기',r=>sellOwnHTML(r)]];
// 어디서든 「내 물건 팔기」로 바로 간다
function sellGo(){const me=meOf();if(!me||!me.location)return;UI.shopTab='sell';closeModal();cmdPopClose();UI._popUse=null;pickBack('shop','🛒 물건 사고팔기');}
function silkShopHTML(r){if(isWander()||r.owner!==G.player)return '';const rt=grainRates(r),left=grainLeft(r),have=G.nations[G.player].silk||0;return `<p class="small muted">비단은 하사품과 녹봉, 진휼과 외교 예물로 쓰입니다. 고을 창고의 금전으로 사고팔며, 곡물 거래와 이달 한도를 함께 씁니다 (남은 한도 ${fmt(left)}금).</p>
    <div class="grain-rate"><span>🧵 1필 사기 <b>${fmt(Math.round(rt.silkBuy))}</b>금</span><span>🧵 1필 팔기 <b>${fmt(Math.round(rt.silkSell))}</b>금</span><span class="small muted">가진 비단 ${fmt(have)}필 · 창고 금전 ${fmt(r.gold||0)}</span></div>
    <div class="grain-row"><b>비단</b><input id="gr-silk" type="number" min="1" step="1" value="5" style="width:60px">필 <button class="primary" onclick="grainDo('silkBuy')" ${left<=0||(r.gold||0)<rt.silkBuy?'disabled':''}>사기</button><button onclick="grainDo('silkSell')" ${left<=0||!(have>0)?'disabled':''}>팔기</button></div>`;}
function shopTab(k){UI.shopTab=k;renderPlace();sfx('click');}
function shopHTML(r){const L=SHOP_TABS.map(([k,n,f])=>[k,n,f(r)]).filter(x=>x[2]),on=L.find(x=>x[0]===UI.shopTab)||L[0];return `<div class="cmd"><h4>🛒 물건 사고팔기 <span class="small muted">금전 ${fmt(Math.round(G.nations[G.player].gold))}${pkOf()?` · 지닌 돈 ${fmt(pkOf())}`:''}</span></h4><div class="cp-tabs">${L.map(x=>`<button class="${x===on?'on':''}" onclick="shopTab('${x[0]}')">${x[1]}</button>`).join('')}</div>${on[2]}${on[0]==='sell'||on[0]==='silk'?'':'<p class="small muted">물건값의 1할은 세금으로 이 고을 금고에 들어갑니다.</p>'}</div>`;}
function gemShopHTML(r){const N=G.nations[G.player],me=meOf(),king=isKing();const l=shopOf(r),sp=shopSpecials(r);const left=3-((G.turn||0)-(r.shopTurn||0));
  const full=!king&&me&&itemsOf(me).length>=ITEM_HOLD;
  return `<p class="small muted">${esc(r.economy)} 고을 · ${left}달 뒤 물건이 바뀝니다. ★ = 이 고을 특산물 (15% 싸다). ${king?'산 물건은 나라 보물고에 들어가 신하에게 하사할 수 있습니다.':(typeof isWander==='function'&&isWander()?'산 물건은 내 소지품이 됩니다. 지니면 능력치가 오르고, 동료에게 선물하거나 계략의 꼬드기기에 쓸 수 있습니다.':'산 물건은 내 소지품이 됩니다. 지니거나, 다른 인물에게 선물하거나, 보물고에 반납할 수 있습니다.')}</p>
    ${l.length?l.map(id=>{const pr=shopPrice(r,id);return `<div class="line" style="margin:4px 0;flex-wrap:wrap;gap:6px">${sp.includes(id)?'<b style="color:#ffd36b" title="이 고을 특산물">★</b>':''}${itemTag(id)}<button class="small primary" onclick="shopBuy(${r.id},'${id}')" ${N.gold+(king?0:pkOf())<pr||full?'disabled':''}>${pr} 금전에 사기</button></div>`;}).join(''):'<p class="small muted">물건이 다 팔렸습니다. 곧 새 물건이 들어옵니다.</p>'}
    ${full?`<p class="small" style="color:#f2a99b">이미 ${ITEM_HOLD}가지를 지니고 있어 더 살 수 없습니다.</p>`:''}
    <p class="small muted">특산 — ${esc(sp.map(id=>ITEMS[id].name).join(', ')||'없음')}</p>`;}
// 시장에서 내 물건 팔기 (지닌 물건만 · 보물고 물건은 보물고 창에서)
function sellOwnHTML(r){const me=meOf();if(!me||me.location!==r.id)return '';const its=itemsOf(me);
  return `${gameHTML(r)}<h4 class="so-h">💎 지닌 보물</h4>${its.length?its.map(id=>`<div class="line" style="margin:4px 0;flex-wrap:wrap;gap:6px">${itemTag(id)}<button class="small" onclick="shopSell('${id}')">${sellPrice(r,id)} 금전에 팔기</button></div>`).join(''):'<p class="small muted">지닌 보물이 없습니다.</p>'}
    <p class="small muted">산 값의 절반쯤 받습니다. 값은 ${isWander()?'무리의 금전이':'내가 지닌 돈이'} 됩니다.${!gameN(me)?' 사냥이나 낚시로 얻은 것도 이곳에서 팝니다.':''}${isKing()?' 보물고 물건은 보물고 창에서 팝니다.':''}</p>`;}
// 브라우저 확인창(confirm)은 배포한 곳에서 막히므로 게임 안의 창으로 묻는다
const sureAsk=(title,body,yes)=>typeof yes==='function'?/* 할 일을 함께 넘기면 (임무 부여 창): 그대로 하고, 그만두면 그 창으로 돌아간다 */sureAsk(title,body,'그렇게 한다').then(v=>v?yes():orderBoard()):ask(title,`<p>${body}</p>`,[{label:'그만두기',value:false},{label:yes,value:true,cls:'primary'}]);
async function shopSell(id){const me=meOf(),it=ITEMS[id],r=R(me.location);if(!await sureAsk('💰 물건 팔기',`${cJo(it.name,'을','를')} 금전 ${sellPrice(r,id)}에 파시겠습니까?`,'팔기'))return;const res=sellOwn(me.id,id,r.id);toast(res.msg,3000);resSfx(res,'gift');if(res.ok)logMsg(res.msg);refreshAll();renderPlace();}
// 시장 곡물 거래: 금전 ↔ 식량 (고을 창고)
function grainHTML(r){const rt=grainRates(r),left=grainLeft(r),cap=grainCap(r);const sw=rt.season>1?'가을걷이 뒤라 식량이 쌉니다':rt.season<.9?'보릿고개라 식량이 비쌉니다':rt.season<1?'겨울이라 식량이 조금 비쌉니다':'평소 시세입니다';
  const bq=[100,300,500].filter(v=>v<=left),sq=[500,1000,2000].filter(v=>v*rt.sell<=left);
  return `<div class="cmd grain"><h4>🌾 곡물 거래 <span class="small">행동력 소모 없음 · 남은 한도 ${fmt(left)}금</span></h4>
    <p class="small">고을 창고의 금전으로 식량을 사거나, 남는 식량을 팔아 금전을 얻습니다. 비단은 「물건 사고팔기」에 있습니다. 상업과 농업이 발달할수록 유리한 값에 거래할 수 있습니다. <b>${sw}</b>${rt.skill?' · 태수의 장사 솜씨로 거래 조건 5% 개선':''}</p>
    <div class="line" style="gap:6px;flex-wrap:wrap"><span class="small muted">흥정을 맡을 인물</span>${traderSelect('off-grain',G.officers.filter(o=>o.status==='active'&&o.nation===G.player&&o.location===r.id&&!o.marching))}<span class="small">${rt.tm>1.005?`<b style="color:#9fd68a">시세 +${Math.round((rt.tm-1)*100)}%</b> · 한도 +${Math.round((rt.tm-1)*200)}%`:'<span class="muted">평소 시세</span>'}</span></div>
    <div class="grain-rate"><span>💰 금전 100 → 🌾 식량 <b>${fmt(100*rt.buy)}</b></span><span>🌾 식량 1,000 → 💰 금전 <b>${fmt(1000*rt.sell)}</b></span></div>
    <div class="grain-store small">${esc(r.displayName)} 창고 — 금전 <b>${fmt(r.gold||0)}</b> · 식량 <b>${fmt(r.food||0)}</b></div>
    <div class="grain-row"><b>사기</b><input id="gr-buy" type="number" min="10" step="10" value="${Math.min(100,Math.floor(Math.min(left,r.gold||0)/10)*10)}" style="width:76px">금전 <span class="quick">${bq.map(v=>`<button class="small" data-grb="${v}">${v}</button>`).join('')}<button class="small" data-grb="max">최대</button></span>
      <button class="primary" onclick="grainDo('buy')" ${left<=0||(r.gold||0)<1?'disabled':''}>식량 사기</button><span class="small muted" id="gr-buy-info"></span></div>
    <div class="grain-row"><b>팔기</b><input id="gr-sell" type="number" min="100" step="100" value="${Math.min(1000,Math.floor((r.food||0)/100)*100)}" style="width:76px">식량 <span class="quick">${sq.map(v=>`<button class="small" data-grs="${v}">${fmt(v)}</button>`).join('')}<button class="small" data-grs="half">절반</button></span>
      <button class="primary" onclick="grainDo('sell')" ${left<=0||(r.food||0)<100?'disabled':''}>식량 팔기</button><span class="small muted" id="gr-sell-info"></span></div>
    <p class="small muted">이달 남은 거래 한도 ${fmt(left)} / ${fmt(cap)}금. 상업이 발달하고 흥정에 능한 인물이 맡으면 한도가 늘어납니다. 한도는 달이 바뀌면 초기화됩니다.</p></div>`;}
// 흥정을 맡을 인물 고르기: 상재·시전 특성이 있는 인물이 앞에, 시세가 얼마나 좋아지는지 함께
function traderSelect(id,offs){UI.offPick=UI.offPick||{};const list=offs.slice().sort((a,b)=>traderMul(b)-traderMul(a));if(!list.length)return '<span class="small muted">맡을 인물 없음</span>';
  if(!list.some(o=>o.id===UI.offPick[id]))UI.offPick[id]=list[0].id;
  return `<select id="${id}" onchange="UI.offPick['${id}']=+this.value;renderPlace()">${list.map(o=>{const t=effSkills(o).filter(k=>k==='trade'||k==='market').map(k=>SKILLS[k].icon+SKILLS[k].name).join('');const m=traderMul(o);return `<option value="${o.id}" ${o.id===UI.offPick[id]?'selected':''}>${o.id===G.me?'🙋 ':''}${esc(o.name)}${t?' ★'+t:''} · 시세 ${m>=1?'+':''}${Math.round((m-1)*100)}%</option>`;}).join('')}</select>`;}
function grainBind(){const r=R(UI.region),b=$('gr-buy'),s=$('gr-sell');if(!b||!r)return;
  const upd=()=>{const rt=grainRates(r),left=grainLeft(r);const g=Math.min(+b.value||0,Math.floor(r.gold||0),left),f=Math.min(+s.value||0,Math.floor(r.food||0),Math.floor(left/rt.sell));
    $('gr-buy-info').textContent=g>0?`→ 식량 ${fmt(g*rt.buy)}`:'';$('gr-sell-info').textContent=f>0?`→ 금전 ${fmt(f*rt.sell)}`:'';};
  document.querySelectorAll('[data-grb]').forEach(x=>x.onclick=()=>{b.value=x.dataset.grb==='max'?Math.min(grainLeft(r),Math.floor(r.gold||0)):x.dataset.grb;upd();});
  document.querySelectorAll('[data-grs]').forEach(x=>x.onclick=()=>{s.value=x.dataset.grs==='half'?Math.floor((r.food||0)/200)*100:x.dataset.grs;upd();});
  b.oninput=upd;s.oninput=upd;upd();}
function grainDo(kind){const v=+$(kind==='buy'?'gr-buy':kind==='sell'?'gr-sell':'gr-silk').value;const res=grainTrade(UI.region,kind,v);toast(res.msg,3000);resSfx(res,'gift');if(res.ok)logMsg(res.msg);refreshAll();renderPlace();}
function shopBuy(rid,id){const r=buyItem(G.player,id,rid);toast(r.msg,3000);resSfx(r,'gift');if(r.ok){logMsg(r.msg);}refreshAll();renderPlace();}
// 하사할 사람 고르기: 보물 카드 + 인물 카드 (왕 자신도 '내가 지니기'로 가질 수 있다)
function bestowPicker(id,back,rid){const it=ITEMS[id],k=meOf(),king=isKing();const dom=king?null:domainOf(k);const offs=officersOf(G.player).filter(o=>!o.king&&o!==k&&(king||dom.has(o.location))).sort((a,b)=>a.loyalty-b.loyalty);
  const card=o=>{const full=itemsOf(o).length>=ITEM_HOLD,like=it.likes===o.role,g=Math.round(itemValue(id)*(like?1.5:1));
    return `<button class="bp-off" data-bp="${o.id}" ${full?'disabled title="이미 '+ITEM_HOLD+'가지를 지님"':''}>${portraitHTML(o,40)}<span class="bp-txt"><span class="bp-name">${esc(o.name)} <small class="muted">${o.role}</small>${like?' <span class="bp-like">♥ 좋아함</span>':''}</span><span class="bp-meta">충성 <b style="color:${o.loyalty<60?'#ff9a8a':'#e8d3a6'}">${Math.round(o.loyalty)}</b> → <b style="color:#9fd68a">${Math.min(100,Math.round(o.loyalty+g))}</b> · 소지 ${itemsOf(o).length}/${ITEM_HOLD}</span></span></button>`;};
  const self=k?`<button class="bp-off self" data-bp="${k.id}" ${itemsOf(k).length>=ITEM_HOLD?'disabled':''}>${portraitHTML(k,40)}<span class="bp-txt"><span class="bp-name">${king?'👑':'🙋'} 보물 수령 (내가 지님)</span><span class="bp-meta">${itemStatTxt(id)||'능력치'}${it.skill?' · '+SKILLS[it.skill].name+' 특기':''}가 내게 붙음 · 소지 ${itemsOf(k).length}/${ITEM_HOLD}</span></span></button>`:'';
  modal(`<h2>🎁 보물 하사 — ${it.name}${rid!=null?` <small class="muted">${esc(R(rid).displayName)} 보물고</small>`:''}</h2>${itemCard(id,`<div class="small muted" style="margin-top:2px">${esc(it.desc)}</div>`)}
    <p class="small" style="margin:10px 0 6px">누구에게 내리시겠습니까? <span class="muted">(충성이 낮은 순 · ♥ = 좋아하는 물건이라 충성이 더 오름)</span></p>
    <div class="bp-grid">${self}${offs.map(card).join('')}</div><div class="modal-btns"><button id="bp-back">돌아가기</button></div>`,box=>{
    $('bp-back').onclick=()=>back?back():closeModal();
    box.querySelectorAll('[data-bp]').forEach(b=>b.onclick=()=>{const r=bestowItem(G.player,+b.dataset.bp,id,rid,k?k.id:undefined);toast(r.msg,3500);resSfx(r,'bestow');if(r.ok)logMsg(r.msg);refreshAll();back?back():closeModal();});});}
// 보물고: 나라가 가진 보물과 인물별 소지품 (사는 것은 고을 시장에서)
function treasureDialog(rid){
  const me=meOf(),king=isKing(),own=regionsOf(G.player);if(rid!=null)UI.vaultRid=rid;
  if(UI.vaultRid==null||!R(UI.vaultRid)||R(UI.vaultRid).owner!==G.player){const here=me&&me.location&&R(me.location).owner===G.player?me.location:null;UI.vaultRid=here!=null&&canVault(here)?here:(own.find(r=>canVault(r.id))||capOf(G.player)||own[0]||{}).id;}
  const r=R(UI.vaultRid);if(!r)return toast('보물고가 있는 고을이 없습니다');const T=vaultOf(r),mine=canVault(r.id);
  const holders=officersOf(G.player).filter(o=>itemsOf(o).length);const cnt={};for(const id of T)cnt[id]=(cnt[id]||0)+1;
  const dests=own.filter(x=>x.id!==r.id&&(king||canVault(x.id)||(capOf(G.player)&&x.id===capOf(G.player).id)));
  const cp=capOf(G.player),chips=own.filter(x=>x.id===r.id||vaultOf(x).length||(cp&&x.id===cp.id)||(!king&&canVault(x.id))).map(x=>`<button class="small ${x.id===r.id?'primary':''}" data-vr="${x.id}">${canVault(x.id)?'🔑 ':''}${esc(x.displayName)} ${vaultOf(x).length}</button>`).join('');
  modal(`<h2>💎 보물고·소지품</h2><p class="small muted">보물고는 고을마다 있고, 왕과 그 고을 태수(🔑)가 관리합니다. 고을을 빼앗기면 보물고도 넘어갑니다.</p>
    <div class="line" style="flex-wrap:wrap;gap:4px;margin-bottom:6px">${chips}</div>
    <div class="det-cols"><div><h4>${esc(r.displayName)} 보물고 <span class="small muted">${T.length}점${r.governor!=null&&OFF(r.governor)?' · 태수 '+esc(OFF(r.governor).name):''}</span></h4>${Object.keys(cnt).length?`<div class="ic-grid">${Object.entries(cnt).map(([id,n])=>itemCard(id,`<div class="ic-act">${n>1?`<span class="ic-n">×${n}</span>`:''}${mine?`<button class="small primary" data-tb="${id}">🎁 보물 하사·수령</button><button class="small" data-ts="${id}" title="이 고을 시장에 팝니다. 판 물건은 그 시장에 나와 도로 살 수 있습니다">💰 팔기 ${sellPrice(r,id)}</button>${dests.length?`<select class="small" data-tm="${id}"><option value="">📦 옮기기…</option>${dests.map(x=>`<option value="${x.id}">${esc(x.displayName)}</option>`).join('')}</select>`:''}`:''}</div>`)).join('')}</div>`:'<p class="small muted">비어 있습니다.</p>'}
      ${mine?'':'<p class="small muted">이 고을 보물고는 왕과 이 고을 태수만 다룰 수 있습니다. 내 물건은 내 인물 창에서 반납할 수 있습니다.</p>'}</div>
    <div><h4>🏪 보물은 고을 시장에서</h4><p class="small muted">보물은 시장에서 사고, 지닌 물건도 시장에서 팝니다. 고을마다 특산물이 다르고 석 달마다 바뀝니다.</p>
      ${(()=>{const here=me&&me.location&&R(me.location).owner===G.player?R(me.location):null;const tops=own.map(r=>({r,sp:shopSpecials(r)})).filter(x=>x.sp.length);
        return (here?`<button class="primary" id="tr-shop">🏪 ${esc(here.displayName)} 시장 가기</button>`:'')+`<div class="small" style="margin-top:6px">${tops.slice(0,8).map(x=>`<div><b>${esc(x.r.displayName)}</b> <span class="muted">${x.sp.slice(0,4).map(id=>ITEMS[id].icon+ITEMS[id].name).join(' ')}</span></div>`).join('')}</div>`;})()}</div></div>
    <h4 style="margin-top:10px">누가 무엇을 지녔나</h4>${holders.length?`<table class="grid-table"><tbody>${holders.map(o=>`<tr><td>${portraitHTML(o,26)}</td><td><a href="#" data-det="${o.id}">${esc(o.name)}</a> <span class="muted small">${o.role} · ${STAT_NAMES[topStat(o)]} Lv ${statLv(o,topStat(o))}</span></td><td>${itemsOf(o).map(itemTag).join('')}</td></tr>`).join('')}</tbody></table>`:'<p class="small muted">아직 아무도 소지품이 없습니다.</p>'}
    <div class="modal-btns"><button onclick="officersDialog()">인재 목록</button><button class="primary" onclick="closeModal()">닫기</button></div>`,box=>{
      if($('tr-shop'))$('tr-shop').onclick=()=>{const id=meOf().location;closeModal();UI.openRegion(id);setTimeout(()=>UI.openPlace('shop'),50);};
      box.querySelectorAll('[data-vr]').forEach(b=>b.onclick=()=>treasureDialog(+b.dataset.vr));
      box.querySelectorAll('[data-det]').forEach(a=>a.onclick=e=>{e.preventDefault();officerDetail(+a.dataset.det);});
      box.querySelectorAll('[data-ts]').forEach(b=>b.onclick=async()=>{const it=ITEMS[b.dataset.ts];if(!await sureAsk('💰 보물 팔기',`${cJo(it.name,'을','를')} 금전 ${sellPrice(r,b.dataset.ts)}에 파시겠습니까?`,'팔기'))return;const res=sellTreasure(G.player,b.dataset.ts,r.id);toast(res.msg,3500);resSfx(res,'gift');if(res.ok)logMsg(res.msg);refreshAll();treasureDialog();});
      box.querySelectorAll('[data-tm]').forEach(sl=>sl.onchange=()=>{if(!sl.value)return;const res=moveVault(sl.dataset.tm,r.id,+sl.value);toast(res.msg,3000);if(res.ok)logMsg(res.msg);treasureDialog();});
      box.querySelectorAll('[data-tb]').forEach(b=>b.onclick=()=>bestowPicker(b.dataset.tb,()=>treasureDialog(),r.id));
    });}
// ---------- 인재 ----------
// 인재 목록: 열 제목을 누르면 정렬, 줄을 끌면 여러 명을 한꺼번에 고른다
const OFF_COLS=[['name','이름'],['role','역할'],['lv','최고 Lv'],['ap','행동'],['rank','관등'],['merit','공적'],['loyalty','충성'],['bond','친밀'],['lead','통'],['war','무'],['int','지'],['pol','정'],['cha','매'],['skill','특기·소지품'],['age','나이'],['health','건강'],['loc','소재지']];
function offSortVal(o,k){if(['lead','war','int','pol','cha'].includes(k))return ST(o,k);if(k==='rank')return o.king?-1:rankTier(o);if(k==='loc')return o.location?R(o.location).displayName:'';if(k==='name'||k==='role')return o[k];if(k==='lv')return levelOf(o)*1000+(xpOf(o)[topStat(o)]||0);if(k==='skill')return effSkills(o).length*10+itemsOf(o).length;if(k==='loyalty')return o.king||o.id===G.me?101:o.loyalty;if(k==='bond'){const me=meOf();return !me||o===me?101:bondOf(me,o);}if(k==='health')return -((o.injSev>=2?30:0)+(o.injured||0)*3+(o.sick>0?(o.sickSev?25:12):0)+(o.age>=62?5:0));return o[k]||0;}
// 건강 칸: 건강함 / 부상·중상(남은 달) / 병·중병 / 노쇠
const healthCell=o=>{const t=[];if(o.injured>0)t.push(`<span class="tag red">${o.injSev>=2?'중상':'부상'} ${o.injured}달</span>`);if(o.sick>0)t.push(`<span class="tag red">${o.sickSev?'중병':'병환'} ${o.sick}달</span>`);if(o.age>=62)t.push('<span class="tag">노쇠</span>');return t.join('')||'<span style="color:#9fd68a">건강</span>';};
// 궁궐(왕은 도읍의 궁궐, 신하는 지금 있는 고을의 관청) 집무실로 간다: 인재·관등·대우·외교는 여기서
async function goCourt(){closeModal();if(UI.mapPick){const o=UI.mapPick;o.onCancel=null;UI.cancelPick();}const N=G.nations[G.player],me=meOf();
  let id=isKing()?N.capital:(me&&R(me.location).owner===G.player?me.location:N.capital);if(!id||R(id).owner!==G.player)id=(regionsOf(G.player)[0]||{}).id;if(!id)return;
  await UI.openRegion(id);UI.openPlace('office');}
const inCourt=()=>UI.screen==='region'&&UI.place==='office';
function officersDialog(){
  UI.offSel=UI.offSel||new Set();UI.offSort=UI.offSort||{k:'merit',d:-1};UI.offFilter=UI.offFilter||'all';
  const dom=ruleDomain();const canSend=o=>!o.busy&&!o.marching&&!o.travel&&(isKing()||o.id===G.me||dom.has(o.location));
  let mine=G.officers.filter(o=>o.nation===G.player&&o.status==='active');
  const F=UI.offFilter;mine=mine.filter(o=>F==='all'||(F==='free'&&canSend(o))||(F==='gen'&&o.role==='장군')||(F==='str'&&o.role==='책사')||(F==='hurt'&&(o.injured>0||o.sick>0))||(F==='low'&&!o.king&&o.loyalty<55));
  const {k:sk,d:sd}=UI.offSort;mine.sort((a,b)=>{if(a.king!==b.king&&sk==='rank')return a.king?-1:1;const x=offSortVal(a,sk),y=offSortVal(b,sk);return (typeof x==='string'?x.localeCompare(y,'ko'):x-y)*sd;});
  for(const id of [...UI.offSel])if(!mine.some(o=>o.id===id&&canSend(o)))UI.offSel.delete(id);
  const caps=G.officers.filter(o=>o.status==='captive'&&o.captor===G.player);
  const regs=regionsOf(G.player);
  modal(`<h2>인재 <span class="muted" style="font-size:15.5px">${officersOf(G.player).length}명</span></h2>
    <div class="line" style="display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap"><button class="primary" id="o-send">🗺 지도에서 부임지 고르기</button><button id="o-all">쉬는 인물 모두 선택</button><button id="o-none">선택 해제</button>${isWander()?'<button id="o-treasure">💎 소지품</button>':''}${isKing()&&typeof spreadDialog==='function'?'<button onclick="spreadDialog()">🧭 고르게 나누기</button>':''}<span class="small" id="o-cnt" style="color:#ffe9a8"></span></div>
    <div class="line chips" style="margin-bottom:6px">${[['all','전체'],['free','쉬는 인물'],['gen','장군'],['str','책사'],['hurt','부상·병환'],['low','충성 낮음']].map(([k,l])=>`<button data-f="${k}" class="${F===k?'primary':''}">${l}</button>`).join('')}</div>
    <p class="small muted" style="margin:0 0 6px">줄을 누르거나 <b>끌어서</b> 여러 명을 선택하고, 열 제목을 누르면 정렬합니다. 이름·얼굴을 누르면 자세히 봅니다. ${isKing()?"관등을 고르면 바로 임명합니다.":"관등·상은 왕에게 건의합니다 (행동력 1 · 왕의 신임 "+Math.round(G.favor==null?50:G.favor)+")."}</p>
    <table class="grid-table off-table"><thead><tr><th></th><th></th>${OFF_COLS.map(([k,l])=>`<th data-sort="${k}" class="sortable">${l}${sk===k?(sd<0?' ▼':' ▲'):''}</th>`).join('')}<th></th></tr></thead><tbody>
    ${mine.map(o=>{const can=canSend(o);return `<tr data-row-o="${o.id}" class="${can?'pickable':''} ${UI.offSel.has(o.id)?'picked':''}"><td>${can?`<input type="checkbox" data-o="${o.id}" ${UI.offSel.has(o.id)?'checked':''}>`:''}</td><td data-det="${o.id}" style="cursor:pointer">${portraitHTML(o,30)}</td><td data-det="${o.id}" style="cursor:pointer">${offName(o)}${kinTag(o)}${o.skillPick?' <span class="tag gold" title="새 특기를 고를 수 있습니다">✨</span>':''}</td><td>${o.role}</td><td class="num" title="${STAT_KEYS.map(k=>STAT_NAMES[k]+' Lv '+statLv(o,k)).join(' · ')}">${STAT_NAMES[topStat(o)]} ${levelOf(o)}</td><td class="num">${apCell(o)}</td>
      <td>${o.king?'<span class="tag gold">왕</span>':`<select data-rank="${o.id}">${ranksOf(G.player).map(x=>`<option value="${x.id}" ${o.rank===x.id?'selected':''}>${esc(o.rank===x.id&&rankOf(o)?rankOf(o).name:x.name)}</option>`).join('')}</select>`}</td>
      <td class="num">${o.merit||0}</td><td class="num" style="color:${o.loyalty<35?'#f2a99b':o.loyalty<55?'#ffd36b':''}">${o.king||o.id===G.me?'-':Math.round(o.loyalty)}</td><td class="num" title="나와의 친밀">${(()=>{const me=meOf();if(!me||o===me)return '-';const b=bondOf(me,o);return `<span style="color:${b>=50?'#ffe9a8':b<10?'#a9a294':''}">${b}</span>`;})()}</td>${['lead','war','int','pol','cha'].map(k=>{const v=ST(o,k);return `<td class="num">${v<o.stats[k]?`<span style="color:#f2a99b">${v}</span>`:v>o.stats[k]?`<span style="color:#9fd6ff">${v}</span>`:v}</td>`;}).join('')}<td class="sk-icons" data-det="${o.id}" style="cursor:pointer">${effSkills(o).map(k=>`<span title="${SKILLS[k].name}: ${SKILLS[k].desc}">${SKILLS[k].icon}</span>`).join('')}${itemsOf(o).length?' <span class="muted">|</span> '+itemsOf(o).map(i=>`<span title="${ITEMS[i].name}">${ITEMS[i].icon}</span>`).join(''):''}</td><td class="num">${o.age}</td><td>${healthCell(o)}</td>
      <td>${o.location?esc(R(o.location).displayName):'-'}${o.travel?' <span class="tag">이동 중</span>':o.marching?' <span class="tag">출정</span>':o.busy?' <span class="small muted">(임무 마침)</span>':''}</td><td>${o.king||o.id===G.me?'':`<button class="small" data-gift="${o.id}">상 내리기</button>`}</td></tr>`;}).join('')}
    </tbody></table>
    <p class="small muted">부임: 선택한 인물들을 지도에서 누른 고을로 보냅니다. 이웃 고을은 바로, 먼 고을은 거리만큼 늦게 닿습니다. 태수 자리는 그 고을 관청에서 임명합니다.</p>
    ${caps.length?`<h3 style="margin-top:12px;font-size:16.5px">사로잡은 인물</h3><table class="grid-table"><tbody>${caps.map(o=>`<tr><td>${portraitHTML(o,30)}</td><td>${esc(o.name)} <span class="muted">${o.nation} · ${o.role}</span><br><small class="muted">📍 ${typeof capWhere==='function'?capWhere(o):''}에 갇힘${o.hostage?' · 인질':''}</small></td><td>통${o.stats.lead} 무${o.stats.war} 지${o.stats.int} 정${o.stats.pol} 매${o.stats.cha}</td>
      <td>${!capHere(o)?`<span class="small muted">그 고을에 가야 처분할 수 있습니다</span> ${capGo(o)}`:`${capRight(o)?'':'<span class="small muted">왕의 허락 필요 — 누르면 건의합니다</span> '}<button data-cap="${o.id}" data-act="hire">등용 권유</button> <button data-cap="${o.id}" data-act="free">풀어주기</button> <button data-cap="${o.id}" data-act="ransom" ${o.ransomAsk===G.turn?'disabled':''}>💰 몸값 요구</button> <button class="danger" data-cap="${o.id}" data-act="kill">처형</button>`}</td></tr>`).join('')}</tbody></table>`:''}
    <div class="modal-btns"><button class="primary" onclick="closeModal()">닫기</button></div>`,box=>{
      const picked=()=>[...UI.offSel];
      const cnt=()=>{$('o-cnt').textContent=UI.offSel.size?`${UI.offSel.size}명 선택됨`:'';};
      const setPick=(tr,on)=>{const id=+tr.dataset.rowO,c=tr.querySelector('input[data-o]');if(!c)return;c.checked=on;tr.classList.toggle('picked',on);if(on)UI.offSel.add(id);else UI.offSel.delete(id);};
      // 줄을 누르거나 끌어서 고르기는 dragcheck.js가 체크 칸을 바꿔 준다
      box.querySelectorAll('tr.pickable').forEach(tr=>{const c=tr.querySelector('input[data-o]');if(c)c.onchange=()=>{setPick(tr,c.checked);cnt();};});
      box.querySelectorAll('th[data-sort]').forEach(th=>th.onclick=()=>{const k=th.dataset.sort;UI.offSort=UI.offSort.k===k?{k,d:-UI.offSort.d}:{k,d:['name','role','loc','rank','age'].includes(k)?1:-1};officersDialog();});
      box.querySelectorAll('button[data-f]').forEach(b=>b.onclick=()=>{UI.offFilter=b.dataset.f;officersDialog();});
      cnt();
      $('o-none').onclick=()=>{box.querySelectorAll('tr.pickable').forEach(tr=>setPick(tr,false));cnt();};
      $('o-all').onclick=()=>{box.querySelectorAll('tr.pickable').forEach(tr=>setPick(tr,true));cnt();};
      if($('o-treasure'))$('o-treasure').onclick=()=>treasureDialog();
      box.querySelectorAll('[data-det]').forEach(td=>td.onclick=()=>officerDetail(+td.dataset.det));
      box.querySelectorAll('select[data-rank]').forEach(s=>s.onchange=()=>setRankUI(+s.dataset.rank,s.value));
      box.querySelectorAll('button[data-gift]').forEach(b=>b.onclick=()=>giftDialog(+b.dataset.gift));
      // 관등·하사는 궁궐 집무실에서만: 다른 곳에서 열면 보기만 한다
      if(!inCourt()){box.querySelectorAll('select[data-rank],button[data-gift],#o-ranks').forEach(x=>{x.disabled=true;x.title='관등·대우는 궁궐(관청) 집무실에서 정합니다';});
        const n=document.createElement('div');n.className='court-note';n.innerHTML='🏯 관등을 내리거나 하사하는 일은 <b>궁궐(관청) 집무실</b>에서 합니다. <button class="small primary">궁궐로 가기</button>';n.querySelector('button').onclick=goCourt;box.querySelector('h2').after(n);}
      $('o-send').onclick=()=>{const ids=picked();if(!ids.length){toast('부임시킬 인물을 고르세요 (줄을 누르거나 끌기)');return;}
        const onlyMe=ids.length===1&&ids[0]===G.me;
        UI.pickOnMap({title:`${ids.length}명을 부임시킬 고을`,valid:isKing()||onlyMe?regs.map(r=>r.id):[...ruleDomain()],color:'#ffd36b',onCancel:officersDialog,
          onPick:id=>{const msgs=sendOfficers(G.player,ids,id);UI.offSel.clear();msgs.forEach(m=>logMsg(m));toast(msgs.join(' / ')||'부임시킬 인물이 없습니다',3500);refreshAll();officersDialog();}});};
      box.querySelectorAll('button[data-cap]').forEach(b=>b.onclick=()=>{const msg=captiveUI(+b.dataset.cap,b.dataset.act);if(msg)toast(msg,3200);G.captives=G.captives.filter(id=>OFF(id)&&OFF(id).status==='captive');refreshAll();officersDialog();});
    });
}

// ---------- 외교 ----------
function diploDialog(){
  if(!isKing()){toast('외교는 왕이 합니다');return;}
  const N=G.nations[G.player];
  const list=NATION_IDS.filter(n=>n!==G.player&&G.nations[n].alive);
  modal(`<div class="modal-head"><h2>외교</h2><button class="primary" onclick="closeModal()">닫기</button></div><div class="line" style="justify-content:space-between;align-items:center"><p class="small muted" style="margin:0">나라 사이의 일은 모두 <b>사신</b>이 직접 가서 전합니다. 보낼 사람이 없으면 왕이 몸소 갑니다. 행동력: 선물·교역·정전·화친·파기 1 · 동맹·혼인·속국 2 · 합병 3. 약조를 깨면 모든 나라의 신뢰가 떨어집니다.</p><button id="dp-map">🗺 지도에서 나라 고르기</button></div>
    <table class="grid-table"><thead><tr><th>나라</th><th>왕</th><th>관계</th><th>상태</th><th>고을</th><th>병력</th><th>외교 사정 <small>(첩보)</small></th><th></th></tr></thead><tbody>
    ${list.map(n=>{const B2=G.nations[n];const rel=Math.round(B2.relations[G.player]);const t=treaty(G.player,n);const k=kingOf(n);
      return `<tr><td><a href="#" data-nd="${n}" title="이 나라와의 외교 창"><b style="color:${NATIONS[n].color}">${n}</b></a></td><td>${k?esc(k.name):'-'}</td><td class="num" style="color:${rel>20?'#9fd68a':rel<-20?'#f2a99b':''}">${rel}</td><td>${t?treatyLabel(n)+(t==='정전'?` (${N.treaties[n].until-G.turn}개월)`:''):'전쟁 가능'}</td><td class="num">${natKnow(n).regs}</td><td class="num">${natKnow(n).men}</td><td class="small" style="max-width:190px">${(()=>{const ni=nationIntelOf(n);if(!ni)return '<span class="muted" title="고을에 첩보를 보내면 알 수 있습니다">모름</span>';const tr=Object.entries(ni.treaties).map(([b,t])=>b+' '+t);const foes=Object.entries(ni.relations).filter(([b,v])=>v<=-50&&G.nations[b]&&G.nations[b].alive&&b!=='중립').map(([b])=>b);return `${tr.length?'약조: '+tr.join(', '):'약조 없음'}${foes.length?' · 원수: '+foes.join(', '):''}${ni.marches.length?' · <b style="color:#f2a99b">출정 준비 '+[...new Set(ni.marches.map(m=>R(m.to).displayName))].join(', ')+'</b>':''} <span class="muted">(${natAge(ni)})</span>`;})()}</td>
      <td class="dp-acts"><button data-n="${n}" data-k="gift" title="선물">🎁 선물</button><button data-n="${n}" data-k="trade" title="교역">🔁 교역</button>${t?`<button class="danger" data-n="${n}" data-k="war" title="관계 파기">💔 파기</button>`:`<button data-n="${n}" data-k="truce" title="정전 제의">${uic('dipTruce')} 정전</button>`}${n!=='중립'&&(!t||t==='정전')?`<button data-n="${n}" data-k="peace" title="화친 — 세 해 동안 싸우지 않고 사이가 좋아집니다">🌿 화친</button>`:''}${t!=='동맹'&&t!=='속국'?`<button data-n="${n}" data-k="ally" title="동맹 제의">${uic('dipAlly')} 동맹</button>`:''}${typeof wedDialog==='function'&&n!=='중립'&&!B2.raider&&!B2.wander&&k?`<button data-n="${n}" data-k="wed" title="혼인 동맹">💍 혼인</button>`:''}${vassalBtns(n)}</td></tr>`;}).join('')}
    </tbody></table>`,box=>{
      $('dp-map').onclick=diploPick;box.querySelectorAll('[data-nd]').forEach(a=>a.onclick=e=>{e.preventDefault();nationDiplo(a.dataset.nd);});
      box.querySelectorAll('button[data-n]').forEach(b=>b.onclick=async()=>{const n=b.dataset.n,k=b.dataset.k;if(k==='gift'){giftDialog2(n);return;}if(k==='trade'){tradeDialog(n);return;}if(k==='wed'){wedDialog(n);return;}if(k==='vsm'){vassalMenu(n);return;}
        if(k==='war')return msCut(n,diploDialog);
        if(ENVK[k]&&n!=='중립')return envSendDialog(n,k,diploDialog);const res=diplomacy(G.player,n,k,k==='gift'?300:k==='truce'||k==='ally'?100:0);toast(res.msg,3000);resSfx(res,'deal');logMsg(res.msg,'event');refreshAll();diploDialog();});
    });
}

// 지도에서 나라를 골라 외교 (그 나라 고을을 누르면 그 나라와의 외교 창)
function diploPick(){const valid=G.regions.filter(r=>r.owner!==G.player&&G.nations[r.owner]&&G.nations[r.owner].alive&&!G.nations[r.owner].wander).map(r=>r.id);
  UI.pickOnMap({title:'외교할 나라의 고을을 누르세요',valid,color:'#9fc4ff',onPick:id=>nationDiplo(R(id).owner),onCancel:()=>diploDialog()});}
function nationDiplo(n){const B2=G.nations[n],N=G.nations[G.player];if(!B2||!B2.alive){diploDialog();return;}const rel=Math.round(B2.relations[G.player]||0),t=treaty(G.player,n),k=kingOf(n);
  const col=NATIONS[n]?NATIONS[n].color:'#ccc';
  modal(`<h2><span style="color:${col}">⚑</span> ${n}와(과)의 외교</h2>
    <div class="nd-head">${k?portraitHTML(k,56):''}<div><div><b>${k?esc(k.name):'왕 모름'}</b> <span class="muted small">${n} 왕</span></div>
      <div class="small">관계 <b style="color:${rel>=30?'#9fd68a':rel<=-30?'#ff9a8a':'#e8d3a6'}">${rel}</b> · ${t?`<b style="color:#9fc4ff">${treatyLabel(n)}</b>`:'전쟁 가능'}</div><div class="small">${natKnow(n).line}</div>
      <div class="bar" style="width:220px"><i style="width:${(rel+100)/2}%;background:${rel>=0?'#8fd16a':'#e0634e'}"></i></div></div></div>
    <div class="nd-acts">
      <button data-a="gift"><span>🎁</span><b>선물</b><small>관계를 올림</small></button>
      <button data-a="trade"><span>🔁</span><b>교역 제안</b><small>금전·식량·비단 맞바꾸기</small></button>
      ${t?`<button class="danger" data-a="war"><span>${t==='속국'?'🏴':'💔'}</span><b>${t==='속국'?(lordOf(n)===G.player?'속국 내치기':'독립 선언'):'관계 파기'}</b><small>${t==='속국'?'속국 관계를 끝냄':t+'을 깸 · 신뢰 하락'}</small></button>`:`<button data-a="truce"><span>🕊</span><b>정전 제의</b><small>한 해 동안 서로 치지 않음 · 행동력 ${apOf('truce')}</small></button>`}${!t||t==='정전'?`<button data-a="peace"><span>🌿</span><b>화친</b><small>세 해 동안 싸우지 않고 사이가 좋아짐 · 행동력 ${apOf('truce')}</small></button>`:''}
      ${t!=='동맹'&&t!=='속국'?`<button data-a="ally"><span>🤝</span><b>동맹 제의</b><small>관계가 높아야 함 · 행동력 ${apOf('ally')}</small></button>`:''}<button data-a="wed"><span>💍</span><b>혼인 동맹</b><small>왕실 자녀·인재를 혼인시킴 · 행동력 ${apOf('wed')}</small></button>${vassalCards(n)}</div>
    <p class="small muted">모두 사신이 직접 가서 전하고, 보낼 사람이 없으면 왕이 몸소 갑니다 (남은 행동력 ${N.ap}).</p>
    <div class="modal-btns"><button id="nd-map">🗺 다른 나라 고르기</button><button id="nd-list">외교 목록</button><button class="primary" onclick="closeModal()">닫기</button></div>`,box=>{
    $('nd-map').onclick=diploPick;$('nd-list').onclick=diploDialog;
    box.querySelectorAll('[data-a]').forEach(b=>b.onclick=async()=>{const a=b.dataset.a;if(a==='wed'){wedDialog(n);return;}if(a==='gift'){giftDialog2(n);return;}if(a==='trade'){tradeDialog(n);return;}
      if(a==='war')return msCut(n,()=>nationDiplo(n));
      if(ENVK[a])return envSendDialog(n,a);const res=diplomacy(G.player,n,a,a==='truce'||a==='ally'?100:0);toast(res.msg,3000);resSfx(res,'deal');logMsg(res.msg,'event');refreshAll();nationDiplo(n);});});}
// 교역: 내가 줄 것과 받을 것을 정하면 상대가 받아들일지 미리 보여 준다
function tradeDialog(n){const N=G.nations[G.player],B2=G.nations[n],cap=capOf(G.player),tc=capOf(n);if(!cap||!tc){toast('도읍이 없어 교역할 수 없습니다');return;}
  const myG=Math.floor(at(cap.id,()=>N.gold)),myF=Math.floor(at(cap.id,()=>N.food)),K=tradeKnow(n),fw=K.fw,st=K.st,unk=k=>!st||st[k]==null,can=(k,guess)=>unk(k)?guess:Math.floor(st[k]*.6);// 상대 창고는 첩보로 아는 만큼만
  const row=(id,label,max,step,q)=>`<div class="slider-row"><span>${label}</span><input type="range" min="0" max="${Math.max(0,max)}" step="${step}" value="0" id="${id}"><input type="number" class="tr-num" min="0" max="${Math.max(0,max)}" step="${step}" value="0" data-for="${id}"><span class="muted small">/ ${q?'모름':fmt(Math.max(0,max))}</span></div>`;
  const kn=K.lv==='live'?'<p class="tr-know ok">🤫 내통자가 창고 사정을 알려 줍니다.</p>':K.lv==='report'?`<p class="tr-know">🕵 ${K.age?K.age+'달 전':'이번 달'} 첩보에서 본 창고입니다. 그새 달라졌을 수 있고, 모자라면 사신이 헛걸음합니다.</p>`:`<p class="tr-know none">❔ ${n}의 창고 사정을 모릅니다. 첩보를 보내면 6달 동안 내줄 수 있는 양이 보입니다. 상대에게 없는 만큼 달라고 하면 사신이 헛걸음합니다.</p>`;
  modal(`<h2>🔁 ${cJo(n,'과','와')} 교역</h2><p class="small muted">사신이 도읍 창고에서 싣고 가 건네고, 받은 것은 돌아올 때 가져옵니다 (행동력 1). 상대에게 넉넉히 쳐 줘야 받아들입니다.</p>
    <div class="det-cols"><div><h4>📤 우리가 줄 것 <span class="small muted">${esc(cap.displayName)} 창고</span></h4>${row('tg-gold','💰 금전',myG,10)}${row('tg-food','🌾 식량',myF,50)}${(N.silk||0)>0?row('tg-silk','🧵 비단',Math.floor(N.silk||0),1):''}</div>
      <div><h4>📥 받을 것 <span class="small muted">${st?`${cJo(n,'이','가')} 내줄 수 있는 만큼`:'얼마나 있는지 모름'}</span></h4>${row('tw-gold','💰 금전',can('gold',1000),10,unk('gold'))}${row('tw-food','🌾 식량',can('food',5000),50,unk('food'))}${unk('silk')||st.silk>1?row('tw-silk','🧵 비단',can('silk',50),1,unk('silk')):''}</div></div>${kn}
    <div class="line" style="margin-top:6px;gap:6px;flex-wrap:wrap"><span class="small muted">빠른 제안</span><button class="small" data-q="f2g">식량 → 금전 사기</button><button class="small" data-q="g2f">금전 → 식량 사기</button><button class="small" data-q="fair">상대가 받을 만큼 맞추기</button></div>
    <div class="trade-odds" id="tr-odds"></div>
    <div class="modal-btns"><button id="tr-back">돌아가기</button><button class="primary" id="tr-go" ${N.ap<=0?'disabled':''}>📜 사신 고르기</button></div>`,box=>{
    const v=id=>{const e=$(id);return e?+e.value:0;},set=(id,x)=>{const e=$(id);if(!e)return;e.value=Math.max(0,Math.min(+e.max,Math.round(x/(+e.step||1))*(+e.step||1)));const nb=box.querySelector(`[data-for="${id}"]`);if(nb)nb.value=e.value;};
    const get=()=>({give:{gold:v('tg-gold'),food:v('tg-food'),silk:v('tg-silk')},want:{gold:v('tw-gold'),food:v('tw-food'),silk:v('tw-silk')}});
    const upd=()=>{const {give,want}=get();const o=tradeOdds(n,give,want,fw),empty=!Object.values(give).some(Boolean)&&!Object.values(want).some(Boolean);
      const [w,c]=empty?['주고받을 것을 정하세요','#cdbf9f']:o>=1.25?['기꺼이 받아들일 듯','#9fd68a']:o>=1?['받아들일 듯','#c8e68a']:o>=.85?['망설일 듯 (반반)','#ffd36b']:['거절할 듯','#ff9a8a'];
      $('tr-odds').innerHTML=`상대의 반응: <b style="color:${c}">${w}</b>${empty?'':K.lv==='none'?' <span class="small muted">(형편을 모르니 보통 시세로 어림한 것)</span>':` <span class="small muted">(상대가 보는 값 비율 ${o.toFixed(2)} — 1 이상이면 받아들임${K.lv==='report'?', 첩보 때 형편으로 셈':''})</span>`}`;};
    box.querySelectorAll('input[type=range]').forEach(s=>s.oninput=()=>{const nb=box.querySelector(`[data-for="${s.id}"]`);if(nb)nb.value=s.value;upd();});
    box.querySelectorAll('.tr-num').forEach(nb=>nb.oninput=()=>{const k=nb.dataset.for.split('-'),e=$(nb.dataset.for);if(k[0]==='tw'&&unk(k[1])&&+nb.value>+e.max)e.max=nb.max=Math.min(999999,+nb.value);/* 모르는 것은 더 큰 수도 적어 볼 수 있다 */set(nb.dataset.for,+nb.value||0);upd();});
    box.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const q=b.dataset.q;['tg-gold','tg-food','tg-silk','tw-gold','tw-food','tw-silk'].forEach(i=>set(i,0));
      if(q==='f2g'){set('tg-food',Math.min(myF,2000));const fv=tradeWorth(n,'food',v('tg-food'),fw);set('tw-gold',fv*(1.12-(B2.relations[G.player]||0)/500)**-1*.98);}
      else if(q==='g2f'){set('tg-gold',Math.min(myG,500));const per=tradeWorth(n,'food',100,fw)/100;set('tw-food',v('tg-gold')/per/(1.12-(B2.relations[G.player]||0)/500)*.98);}
      else{const {give,want}=get();}
      if(q==='fair'){const {give,want}=get();}upd();});
    // '맞추기': 받을 것을 그대로 두고 줄 금전을 늘려 비율 1.02로
    box.querySelector('[data-q="fair"]').onclick=()=>{const {give,want}=get();const rel=B2.relations[G.player]||0,need=Object.entries(want).reduce((a,[k,x])=>a+tradeWorth(n,k,x,fw),0)*(1.12-rel/500)*1.02,have=Object.entries(give).reduce((a,[k,x])=>a+tradeWorth(n,k,x,fw),0);
      if(need>have)set('tg-gold',v('tg-gold')+(need-have)+5);upd();};
    $('tr-back').onclick=()=>nationDiplo(n);
    $('tr-go').onclick=()=>{const {give,want}=get();if(!msAny(give)&&!msAny(want))return toast('주고받을 것을 정하세요');if(K.lv==='live'&&!msStock(n,want))return toast(`${cJo(n,'이','가')} 그만큼 내줄 여유가 없습니다`,3500);UI.trKeep={n,give,want};msAsk(n,'trade',{give,want},()=>tradeDialog(n));};
    if(UI.trKeep&&UI.trKeep.n===n){for(const [p,o] of [['tg',UI.trKeep.give],['tw',UI.trKeep.want]])for(const k in o){const e=$(p+'-'+k);if(!e)continue;if(p==='tw'&&unk(k)&&o[k]>+e.max)e.max=o[k];set(p+'-'+k,o[k]);}UI.trKeep=null;}upd();});}
// 선물 고르기: 보낼 것만 더한다
function giftDialog2(n){const N=G.nations[G.player],cap=capOf(G.player),cg=cap?Math.floor(at(cap.id,()=>N.gold)):0,cf=cap?Math.floor(at(cap.id,()=>N.food)):0;const popMax=cap?Math.floor(cap.pop*.1/100)*100:0;
  const row=(key,label,max,step)=>`<div class="slider-row add-row" data-row="${key}" hidden><span>${label}</span><input type="range" min="0" max="${max}" step="${step}" value="0" data-gx="${key}"><b>0</b><span class="muted small">/ ${fmt(max)}</span><button class="x" data-rm="${key}">✕</button></div>`;
  const items=[['gold','💰 금전',Math.max(0,cg),50],['food','🌾 식량',Math.max(0,cf),100],['pop','👪 백성',popMax,100],['silk','🧵 비단',Math.floor(N.silk||0),1]].filter(x=>x[2]>0);
  modal(`<h2>🎁 ${n}에 선물</h2><p class="small muted">사신이 도읍 창고의 금전·식량·비단과 백성을 데리고 갑니다 (행동력 1). 닿은 달에 사이가 좋아집니다. 굶주린 나라는 식량을 더 반깁니다. 지금 관계 ${Math.round(G.nations[n].relations[G.player]||0)}</p>
    <div class="add-bar"><span class="small muted">＋ 보낼 것</span>${items.map(x=>`<button data-add="${x[0]}">${x[1]}</button>`).join('')}</div>${items.map(x=>row(...x)).join('')}
    <div class="modal-btns"><button id="gf-back">돌아가기</button><button class="primary" id="gf-go" ${N.ap<=0?'disabled':''}>📜 사신 고르기</button></div>`,box=>{
    const upd=()=>box.querySelectorAll('input[type=range]').forEach(s=>s.nextElementSibling.textContent=fmt(s.value));box.querySelectorAll('input[type=range]').forEach(s=>s.oninput=upd);bindAddRows(box,upd);
    $('gf-back').onclick=diploDialog;$('gf-go').onclick=()=>{const g={};box.querySelectorAll('input[data-gx]').forEach(s=>g[s.dataset.gx]=+s.value);if(realNation(n)){if(!msAny(g))return toast('보낼 것을 고르세요');return msAsk(n,'gift',{give:g},()=>giftDialog2(n));}const res=giftNation(G.player,n,g);toast(res.msg,3200);resSfx(res,'gift');if(res.ok){logMsg(res.msg,'event');refreshAll();diploDialog();}};});}
// ---------- 보고·저장 ----------
function logDialog(){modal(`<h2>보고</h2><div class="report-list">${G.log.map(l=>`<div class="log-${l.kind}"><span class="muted small">${logT(l.t)}</span> ${esc(l.s)}</div>`).join('')}</div><div class="modal-btns"><button class="primary" onclick="closeModal()">닫기</button></div>`);}
function goTitle(){closeModal();homeAsk();}// 묻기는 home.js
function saveDialog(loadOnly){
  const rows=[1,2,3].map(s=>{const info=saveInfo(s);return `<tr><td>칸 ${s}</td><td>${info||'<span class="muted">비어 있음</span>'}</td><td>${loadOnly?'':`<button data-save="${s}">저장</button>`} ${info?`<button data-load="${s}">불러오기</button> <button class="danger" data-del="${s}" title="이 저장을 지웁니다">🗑 삭제</button>`:''}</td></tr>`;}).join('');
  const auto=saveInfo('auto');
  modal(`<h2>${loadOnly?'불러오기':'저장 · 불러오기'}</h2><table class="grid-table"><tbody>${rows}<tr><td>자동</td><td>${auto||'<span class="muted">없음</span>'}</td><td>${auto?'<button data-load="auto">불러오기</button> <button class="danger" data-del="auto" title="자동 저장을 지웁니다">🗑 삭제</button>':''}</td></tr></tbody></table>
    <div class="save-file">${loadOnly?'':'<button data-fout>📤 파일로 내보내기</button>'}<button data-fin>📥 파일에서 불러오기</button></div>
    <p class="small muted">${!SV.ls&&!SV.db||SV.bad?'<b class="no">이 브라우저는 저장을 막아 두었습니다.</b> 창을 닫으면 저장이 사라지니 파일로 내보내 두세요.':'이 기기의 브라우저에 저장합니다. 매달 초에 자동으로 저장됩니다. 다른 기기로 옮기거나 따로 간직하려면 파일로 내보내세요.'}</p>
    <div class="modal-btns">${loadOnly?'':'<button onclick="goTitle()">🏠 메인 화면</button>'}${loadOnly||typeof mpOpenLive!=='function'?'':`<button onclick="closeModal();mpOpenLive()">${MP.on?'👥 함께 하는 사람 보기':'👥 친구 부르기'}</button>`}<button class="primary" onclick="closeModal()">닫기</button></div>`,box=>{
      {const o=box.querySelector('[data-fout]'),i=box.querySelector('[data-fin]');if(o)o.onclick=()=>saveFileOut();i.onclick=saveFileIn;}
      box.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>{svKeep();toast(saveGame(b.dataset.save)?'저장했습니다':'저장하지 못했습니다. 아래에서 파일로 내보내 보세요',3500);saveDialog();});
      box.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{const s=b.dataset.del,nm=s==='auto'?'자동 저장':'칸 '+s,v=await ask('🗑 저장을 삭제할까요?',`<p><b>${nm}</b> — ${saveInfo(s)||''}</p><p class="small muted">지운 저장은 되살릴 수 없습니다.${loadOnly?'':' 지금 하고 있는 판은 그대로입니다.'}</p>`,[{label:'그대로 두기',value:0},{label:'삭제',value:1,cls:'danger'}]);if(v){svDel(s);toast(cJo(nm,'을','를')+' 삭제했습니다');if(loadOnly&&typeof titleRefresh==='function')titleRefresh();}saveDialog(loadOnly);});
      box.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>{if(loadGame(b.dataset.load)){closeModal();MV.sel=null;enterStrategy();toast('불러왔습니다');}else toast('불러오지 못했습니다');});});
}

// ---------- 다음 달로 ----------
// 행동력을 다 쓰면 다음 달로 갈지 묻는다 (늘 바로 넘어가기 / 묻지 않기를 고를 수 있다)
// 내가 길 위(이동·출정)에 있어 남은 행동력을 쓸 수 없는 상태
let onRoad=()=>{const me=meOf();return !!(me&&me.status==='active'&&(me.travel||me.marching));};
const monthGone=()=>typeof MP!=='undefined'&&MP.on&&(!!MPI.waitR||MP.phase!=='act');// 함께 하기: 이미 이달 일을 마쳤으면 묻지 않는다
function apSpentCheck(){if(!G||G.over||UI.screen==='battle'||UI.screen==='title')return;const N=G.nations[G.player];const prev=UI.lastAp,now=apLeftAll();UI.lastAp=now;
  if(!(prev>0&&now<=0)||UI.apAsking)return;const mode=G.apAuto||'ask';if(mode==='never')return;
  // 행동력을 쓴 것이 아니라 길을 떠나 움직일 수 없게 된 것: 다르게 알린다 (바로 넘어가기를 골랐어도 한 번 묻는다)
  if(onRoad()&&((meOf()||{}).ap||0)>0){setTimeout(async()=>{if(!$('modal').hidden||UI.apAsking||!onRoad()||monthGone())return;UI.apAsking=true;const me=meOf(),c=myConvoy(),stop=myTripOn();
    const v=await ask(me.marching?'⚔ 출정 길에 올랐습니다':'🚶 길을 떠났습니다',`${c?`<b>${esc(R(c.to).displayName)}</b>까지 <b>${c.eta}달</b> 걸립니다. `:''}행동력은 쓰지 않았지만(${me.ap} 남음), 길 위에서는 다른 일을 할 수 없습니다. 다음 달로 넘어갈까요?`,
      [{label:'더 둘러보기',value:'stay'},...(stop?[{label:'✖ 이동 취소',value:'cancel'}]:[]),{label:'다음 달로 ▶',value:'go',cls:'primary'}]);UI.apAsking=false;if(v==='cancel')myTripCancel();else if(v==='go')endTurnFlow();},450);return;}
  if(mode==='auto'){setTimeout(()=>{if(!$('modal').hidden)return;endTurnFlow();},700);return;}
  setTimeout(async()=>{if(!$('modal').hidden||UI.apAsking||monthGone())return;UI.apAsking=true;
    const v=await ask('행동력을 다 썼습니다',`이번 달에 할 수 있는 일을 모두 마쳤습니다. 다음 달로 넘어갈까요?<br><span class="small muted">행동력은 다음 달 초에 다시 찹니다. 수송·인재 부임처럼 행동력을 쓰지 않는 일은 더 할 수 있습니다.</span><div class="ap-how"><b>다음부터 행동력을 다 쓰면</b><br>· <b>저절로 넘기기</b> — 묻지 않고 곧바로 다음 달이 됩니다<br>· <b>이 창 띄우지 않기</b> — 달은 그대로 있고, 내가 「다음 달로 ▶」를 눌러야 넘어갑니다</div>`,
      [{label:'더 둘러보기',value:'stay'},{label:'앞으로 이 창 띄우지 않기',value:'never'},{label:'앞으로 저절로 넘기기',value:'auto'},{label:'다음 달로 ▶',value:'go',cls:'primary'}]);
    UI.apAsking=false;if(v==='never'||v==='auto'){G.apAuto=v;toast(v==='auto'?'이제 행동력을 다 쓰면 저절로 다음 달이 됩니다 (집무실에서 바꿀 수 있음)':'이제 묻지 않습니다. 「다음 달로 ▶」를 눌러야 넘어갑니다 (집무실에서 바꿀 수 있음)',3500);if(v==='auto')endTurnFlow();}
    else if(v==='go')endTurnFlow();},450);}
// 고을 안에서 달을 넘기면 그 고을에 머문다. 보던 고을이나 내가 있는 고을에 싸움·도적이 있으면 전략 지도로
const monthStay=()=>UI.screen==='region'&&!UI.visit&&R(UI.region)?{rid:UI.region,place:UI.place,loc:(meOf()||{}).location,old:new Set(G.log)}:null;
const DANGER=/도적|산적|마적|해적|왜구|봉기|반란|쳐들어|침공|습격|약탈|노략|공격|함락|포위|성을 지켰/;
function monthDanger(b){const me=meOf(),ids=[...new Set([b.rid,me&&me.location].filter(Boolean))];
  return ids.find(id=>{const r=R(id);if(!r)return false;return G.marches.some(m=>m.to===id&&m.nation!==G.player&&r.owner===G.player&&(m.delay||0)<=1)||G.log.some(l=>!b.old.has(l)&&(l.kind==='war'||l.kind==='event'||l.kind==='big')&&l.s.includes(r.displayName)&&DANGER.test(l.s));})||null;}
async function monthBack(b){const me=meOf(),bad=b&&monthDanger(b);
  if(!b||bad||G.over||onRoad()||!R(b.rid)||R(b.rid).owner!==G.player||(me&&me.location!==b.loc)){if(UI.screen!=='strategy'){if(bad)MV.sel=bad;enterStrategy();}refreshAll();return;}
  if(UI.screen!=='region'||UI.region!==b.rid){await UI.openRegion(b.rid);if(b.place)UI.openPlace(b.place);}else{const p=PLACES.find(x=>x.id===UI.place);if(p&&p.cond&&!p.cond(R(b.rid)))UI.closePlace();}refreshAll();}
async function endTurnFlow(){const stay=monthStay();
  // 시설 명령 창이 열려 있으면 닫는다 (다음 달로 넘어간 뒤에도 남아 있지 않게)
  {const cp=document.getElementById('cmd-pop');if(cp)cp.remove();UI.openCmd={};}
  // 지도에서 고르던 중(원군·출정 목표 등)이면 먼저 그만둔다 — 달이 바뀐 뒤에도 안내가 남아 있지 않게
  if(UI.mapPick){const o=UI.mapPick;o.onCancel=null;UI.cancelPick();}
  const N=G.nations[G.player];
  const road=onRoad();if(road?apLeftAll()>0:N.ap>0&&!wStuck()){const ok=await ask('다음 달로',`${road?`나는 길 위에 있어 움직일 수 없지만, 인재들의 행동력이 ${apLeftAll()} 남았습니다`:`아직 내 행동력이 ${N.ap} 남았습니다${apLeftAll()-N.ap>0?` (인재들 ⚡${apLeftAll()-N.ap})`:''}`}. 이대로 다음 달로 넘어갈까요?`,[{label:'더 명령하기',value:false},{label:'다음 달로 ▶',value:true,cls:'primary'}]);if(!ok)return;}
  const tag=`${G.year}.${G.month}`;if(typeof sfx==='function')sfx('turn');
  $('busy').hidden=false;UI.monthRun=true;UI.skipWatchMonth=null;
  try{await endTurn(battleRunner,()=>{});}catch(e){console.error(e);toast('진행 중 오류: '+e.message,5000);}
  $('busy').hidden=true;
  saveGame('auto');
  await monthBack(stay);
  await fateFlow();
  await conquestFlow();
  await bandAskFlow();
  await diploAskFlow();
  await orderFlow();
  if(G.over)UI.monthRun=false;if(G.over&&G.over.way)wayOver();else if(G.over){if(!bgmOnce(G.over.win?'승리':'패배',G.player))sfx(G.over.win?'win':'lose');modal(`<h2>${G.over.win?'천하 통일':'멸망'}</h2><p style="font-size:16.5px">${G.over.msg}</p><p class="muted">${yrT(G.year)}년 ${G.month}월 · 고을 ${regionsOf(G.player).length}곳</p>${G.over.win?'<p class="small">계속 다스리면 넓은 땅을 지켜 내야 합니다. 민심과 충성을 돌보지 않으면 봉기가 일어나고 태수들이 독립합니다.</p>':''}<div class="modal-btns">${G.over.win?'<button class="primary" onclick="keepRuling()">▶ 계속 다스리기</button>':'<button onclick="closeModal()">지도 보기</button>'}<button ${G.over.win?'':'class="primary"'} onclick="location.reload()">처음 화면</button></div>`);return;}
  if(G.pendingFound)await foundDialog();
  if(G.pendingEvents&&G.pendingEvents.length){await eventFlow();await monthBack(stay);}
  await bigEventFlow();
  UI.monthRun=false;// 이번 달 보고
  const items=G.log.filter(l=>l.t===tag);const inc=G.lastIncome||{};
  modal(`<h2 class="rep-h">${cic('report')}${tag.replace('.','년 ')}월 보고</h2>
    <div class="rep-kv">${[['taxRegister','세금',inc.gold||0,'금전',1],['money','급료',inc.up||0,'금전',0],...(inc.food?[['plFarm','수확',inc.food,'식량',1]]:[]),['mcFood','군량',inc.eat||0,'식량',0],['population','백성 양식',inc.popEat||0,'식량',0]].map(([k,n,v,w,up])=>`<div>${uic(k)}<span>${n}</span><b class="${up?'up':'dn'}">${up?'+':'−'}${fmt(v)} <small>${w}</small></b></div>`).join('')}</div>
    ${(()=>{const th=G.marches.filter(m=>m.nation!==G.player&&R(m.to).owner===G.player);return th.length?`<div class="card threat" style="margin-top:8px"><b>⚔ 적군이 다가옵니다</b>${th.map(m=>`<div class="small">${m.nation} 약 ${fmt(Math.round(troopsSum(m.troops)/500)*500||troopsSum(m.troops))}명 · ${esc(R(m.via&&m.via.length?m.via[m.via.length-1]:m.from).displayName)} → <b>${esc(R(m.to).displayName)}</b> (${mWhenT(m)}) · 주둔군 <b style="color:${troopsSum(R(m.to).troops)<troopsSum(m.troops)?'#ff9a8a':'#9fd68a'}">${fmt(troopsSum(R(m.to).troops))}명</b></div>`).join('')}<div class="small muted">${isKing()||ruleDomain().size?"지도 오른쪽 '다가오는 적군'에서 원군을 보낼 수 있습니다.":'원군은 왕이 형편을 보고 보냅니다.'}</div></div>`:'';})()}
    <div class="report-list" style="margin-top:10px">${items.map(l=>`<div class="log-${l.kind}">${esc(l.s)}</div>`).join('')||'<div class="muted">조용한 한 달이었다.</div>'}</div>
    <p class="small muted">${yrT(G.year)}년 ${G.month}월이 되었습니다. ${G.month===9?'가을 수확이 시작됩니다.':G.month===12?'겨울에는 인구가 덜 늘어납니다.':''}</p>
    <div class="modal-btns"><button class="primary" onclick="afterReport()">확인</button></div>`,box=>{nameLinks(box);beRepBtn(box);});
}
// ---------- 나라를 잃음 · 사로잡힘 · 죽음: 끝이 아니라 이어 간다 ----------
async function fateFlow(){
  // 나라가 무너짐 → 방랑군
  if(G.pendingFall){const f=G.pendingFall;G.pendingFall=null;const me=meOf();if(!bgmOnce('패배',G.player))sfx('lose');
    await ask('🏚 나라가 무너졌다',`<p style="font-size:16px"><b>${esc(f.old)}</b>의 마지막 고을을 잃었습니다. 그러나 ${esc(me.name)}은(는) 살아 있습니다.</p>
      <p>${f.captive?'지금은 적에게 사로잡혀 있지만, 풀려나면 ':''}${f.fol.length?`<b>${f.fol.map(esc).join('·')}</b>와(과) `:''}병사 <b>${fmt(f.men)}</b>명이 따르는 <b>방랑군</b>이 되어 다시 일어섭니다. 의병과 인재를 모아 빈 땅에서 거병하거나 반란을 일으켜 나라를 되찾으세요.</p>`,[{label:'🏕 다시 일어선다',value:1,cls:'primary'}]);refreshAll();}
  // 사로잡힘: 상대 나라의 결정
  if(G.pendingCapture){const pc=G.pendingCapture,me=meOf(),k=kingOf(pc.by);let choice='ok';
    if(pc.kind==='hire'){choice=await ask(`⛓ ${esc(pc.by)}의 등용 제안`,`<div class="nd-head">${k?portraitHTML(k,56):''}<div><b>${k?esc(k.name):pc.by}</b>: "그대의 재주가 아깝소. 우리 ${esc(pc.by)}을(를) 섬기지 않겠소?"</div></div>
      <p>받아들이면 <b>${esc(pc.by)}의 ${me.role==='책사'?'책사':'장수'}</b>가 되어 그 나라에서 이어서 플레이합니다${G.nations[G.player]&&!G.nations[G.player].wander&&me.king?' (본래 나라의 왕위는 다른 이가 잇습니다)':''}. 거절하면 계속 갇혀 지내며, 거듭 거절하면 처형될 위험이 커집니다.</p>`,
      [{label:'거절한다',value:'refuse'},{label:`${pc.by}을(를) 섬긴다`,value:'accept',cls:'primary'}]);}
    const msg=meCaptiveResolve(choice);
    if(pc.kind==='free')await ask('🕊 풀려났다',`<p>${esc(msg)}</p>`,[{label:'확인',value:1,cls:'primary'}]);
    else if(pc.kind==='kill'){if(typeof sfx==='function')sfx('lose');await ask('⚰ 처형',`<p style="font-size:16px">${esc(msg)}</p>`,[{label:'…',value:1}]);checkEnd();}
    else if(msg)toast(msg,4000);
    refreshAll();}
  // 죽음: 피붙이·친한 인물로 이어 간다
  if(G.pendingHeir&&G.pendingHeir.length){const dead=OFF(G.deadMe);const hs=G.pendingHeir.map(OFF).filter(o=>o&&o.status==='active');
    if(!hs.length){G.pendingHeir=null;checkEnd();return;}
    const id=await new Promise(res=>{modal(`<h2>🕯 ${dead?esc(dead.name)+'의 죽음':'뒤를 이을 사람'}</h2><p>${dead?esc(dead.name)+'이(가) 세상을 떠났습니다. ':''}뜻을 이어 갈 사람을 고르세요. 피붙이나 아주 가까웠던 인물로 이어서 플레이합니다.</p>
      <div class="bp-grid">${hs.map(o=>{const kin=dead&&kinOf(dead).includes(o),b=dead?bondOf(dead,o):0;return `<button class="bp-off${kin?' self':''}" data-heir="${o.id}">${portraitHTML(o,44)}<span class="bp-txt"><span class="bp-name">${esc(o.name)} <small class="muted">${o.king?'왕':o.role} · ${o.age}세</small></span><span class="bp-meta">${kin?'🩸 피붙이':'🤝 친밀 '+b} · 통${ST(o,'lead')} 무${ST(o,'war')} 지${ST(o,'int')} 정${ST(o,'pol')} 매${ST(o,'cha')}</span></span></button>`;}).join('')}</div>
      <div class="modal-btns"><button id="heir-end">여기서 끝내기</button></div>`,box=>{box.querySelectorAll('[data-heir]').forEach(b=>b.onclick=()=>res(+b.dataset.heir));$('heir-end').onclick=()=>res(0);});});
    closeModal();if(id){takeOverAs(id);toast(`${OFF(id).name}(으)로 이어서 플레이합니다`,3500);refreshAll();}else{G.pendingHeir=null;G.over={win:false,msg:`${dead?dead.name:'나'}의 이야기는 여기서 끝납니다.`};}}
}
// 전투를 물을지: 내가 참가한 전투 / 나와 관련된 전투 / 그 밖의 우리 전투를 따로 기억한다
const WATCH_CAT={join:{n:'⚔ 내가 참가한 전투',s:'내가 참가한 전투',d:'내가 이끄는 군대, 내가 머무는 고을의 싸움',o:[['ask','묻기'],['direct','늘 직접 지휘'],['auto','늘 자동 전투']]},
  rel:{n:'🤝 나와 관련된 전투',s:'나와 관련된 전투',d:'내가 맡은 고을, 내가 보낸 군대, 피붙이·가까운 이가 나선 싸움',o:[['ask','묻기'],['watch','늘 관전'],['auto','늘 결과만']]},
  etc:{n:'🏯 관련 없는 우리 전투',s:'나와 관련 없는 전투',d:'그 밖에 우리나라가 치르는 싸움',o:[['ask','묻기'],['watch','늘 관전'],['auto','늘 결과만']]}};
function watchCfg(){if(!UI.wCfg){let c=null;try{c=JSON.parse(localStorage.getItem('samguk-watch2'));}catch(e){}UI.wCfg={join:'ask',rel:'ask',etc:localStorage.getItem('samguk-watch')==='off'?'auto':'ask',...(c||{})};}return UI.wCfg;}
function watchSet(cat,v){watchCfg()[cat]=v;try{localStorage.setItem('samguk-watch2',JSON.stringify(UI.wCfg));}catch(e){}watchLabel();}
// 내가 없는 싸움이 나와 무슨 관련이 있나 (까닭을 돌려준다, 없으면 '')
function watchKin(spec){const me=meOf();if(!me)return '';if(lateOf(spec).some(l=>l.offs.includes(me.id)))return '내가 원군으로 달려가는 고을';if(spec.byMe)return '내가 보낸 군대';const r=spec.region;if(r.owner===G.player&&r.governor===me.id)return '내가 맡은 고을';if(me.king&&r.owner===G.player&&G.nations[G.player].capital===r.id)return '우리 도읍';
  const L=[...spec.att.officers,...spec.def.officers].filter(o=>o.id!==me.id),k=L.find(o=>kinOf(me).includes(o));if(k)return `피붙이 ${k.name}`;const w=L.find(o=>isSworn(me,o));if(w)return `의형제 ${w.name}`;const f=L.find(o=>bondOf(me,o)>=50);return f?`가까운 ${f.name}`:'';}
function watchLabel(){const b=$('btn-watch');if(!b)return;const c=watchCfg(),off=c.rel==='auto'&&c.etc==='auto';b.textContent=off?'🙈':'👁';b.title='전투가 벌어질 때 물을지 정합니다 — '+Object.keys(WATCH_CAT).map(k=>WATCH_CAT[k].s+': '+WATCH_CAT[k].o.find(x=>x[0]===c[k])[1]).join(' · ');}
function watchDialog(){const c=watchCfg();modal(`<div class="modal-head"><h2>👁 전투가 벌어지면</h2><button onclick="closeModal()">닫기</button></div>${Object.entries(WATCH_CAT).map(([k,x])=>`<div class="cmd"><h4>${x.n}</h4><p class="small muted">${x.d}</p><div class="line" style="gap:4px;flex-wrap:wrap">${x.o.map(([v,l])=>`<button class="small${c[k]===v?' primary':''}" data-wc="${k}:${v}">${l}</button>`).join('')}</div></div>`).join('')}<p class="small muted">다른 나라끼리의 전쟁은 묻지 않고 보고에만 남습니다.</p>`,box=>box.querySelectorAll('[data-wc]').forEach(b=>b.onclick=()=>{watchSet(...b.dataset.wc.split(':'));watchDialog();}));}
// 플레이어가 낀 전투: 직접 지휘하거나 자동으로
async function battleRunner(spec){
  // 내가 있는 곳·내가 이끄는 군대의 전투만 직접 지휘한다. 나머지는 자동으로 치르고 보고에 남긴다
  const me=meOf();const involved=me&&me.status==='active'&&(spec.att.officers.some(o=>o.id===me.id)||spec.def.nation===G.player&&(spec.def.officers.some(o=>o.id===me.id)||!spec.meet&&spec.region.id===me.location&&!me.marching&&!me.travel));/* 함께 하기의 참여자는 이달에 고을을 옮긴 일을 아직 모르므로, 수비 장수 명단에 내가 있으면 낀 것으로 본다 */
  const mine=spec.att.nation===G.player||spec.def.nation===G.player;
  const side=(s,cls)=>`<div class="side-box ${cls}" style="border-color:${NATIONS[s.nation].color}"><b style="font-size:17px;color:${NATIONS[s.nation].color}">${s.nation}</b> ${cls?'수비':'공격'}<br>병력 <b>${fmt(troopsSum(s.troops))}</b>명<br><span class="small">${s.officers.map(o=>esc(o.name)).join(', ')||'지휘관 없음'}</span><div class="small muted">${Object.keys(s.troops).filter(k=>s.troops[k]>0).map(k=>UT[k].name+' '+fmt(s.troops[k])).join(' · ')}</div>${gearSum(s.gear)?`<div class="small" style="color:#e8d3a6">${gearText(s.gear)}</div>`:''}${lateNote(s)}</div>`;
  const cat=involved?'join':watchKin(spec)?'rel':'etc',mode=watchCfg()[cat];
  if(!involved){
    // 내가 없는 전투: 관전할지 묻는다 (설정에서 끌 수 있고, 이번 달만 건너뛸 수도 있다)
    // 우리나라와 상관없는 다른 나라끼리의 전쟁은 묻지 않고 결과만 (보고에 남는다)
    if(!mine||mode==='auto'||(UI.skipWatchMonth||{})[cat]||cat==='etc'&&troopsSum(spec.att.troops)+troopsSum(spec.def.troops)<400)return autoBattle(spec);
    if(mode==='watch'){$('busy').hidden=true;const w=await runBattle(spec,spec.def.nation===G.player?1:0,{watch:true,mine});$('busy').hidden=false;return w;}
    $('busy').hidden=true;const r=spec.region;UI._wNever=false;
    const v=await ask(`${esc(r.displayName)} 전투${mine?'':' — 다른 나라'}`,`<div class="small muted">${r.terrain} · ${r.nodeType}${spec.siege?' · <b style="color:#f2d79e">공성전</b>':''}${seaTag(spec)} · ${mine?(spec.meet?whyFight(spec):spec.att.nation===G.player?'우리 군이 쳐들어갑니다':'적이 우리 고을로 쳐들어왔습니다')+(cat==='rel'?` · <b style="color:#ffd36b">나와 관련된 전투 — ${esc(watchKin(spec))}</b>`:' · 나와 관련 없는 전투'):`${spec.att.nation}이(가) ${spec.def.nation}을(를) 칩니다`}</div>
      <div class="vs">${side(spec.att,'')}<div class="mid">VS</div>${side(spec.def,'r')}</div>
      <p class="small muted">관전: 양쪽 장수들이 알아서 싸우며, 나는 화면 이동과 빨리 감기만 할 수 있습니다. 언제든 결과로 건너뛸 수 있습니다.${mine?'':' 관전하든 안 하든 결과는 같습니다.'}</p>
      <label class="small"><input type="checkbox" onchange="UI._wNever=this.checked"> 앞으로 <b>${WATCH_CAT[cat].s}</b>는 묻지 않고, 지금 고른 대로 하기 <span class="muted">(위쪽 👁 단추에서 바꿀 수 있음)</span></label>`,
      [{label:'이번 달 이런 전투는 결과만 보기',value:'month'},{label:'결과만 보기',value:'auto'},{label:'👁 관전하기',value:'watch',cls:'primary'}],
    );
    if(UI._wNever){UI._wNever=false;watchSet(cat,v==='watch'?'watch':'auto');}
    let res;
    if(v==='watch')res=await runBattle(spec,spec.def.nation===G.player?1:0,{watch:true,mine});
    else{if(v==='month')(UI.skipWatchMonth=UI.skipWatchMonth||{})[cat]=true;res=autoBattle(spec);}
    $('busy').hidden=false;return res;}
  $('busy').hidden=true;
  const pSide=spec.att.nation===G.player?0:1;
  const _unused=(s,cls)=>`<div class="side-box ${cls}" style="border-color:${NATIONS[s.nation].color}"><b style="font-size:17px;color:${NATIONS[s.nation].color}">${s.nation}</b> ${cls?'수비':'공격'}<br>병력 <b>${fmt(troopsSum(s.troops))}</b>명<br><span class="small">${s.officers.map(o=>esc(o.name)).join(', ')||'지휘관 없음'}</span><div class="small muted">${Object.keys(s.troops).filter(k=>s.troops[k]>0).map(k=>UT[k].name+' '+fmt(s.troops[k])).join(' · ')}</div>${gearSum(s.gear)?`<div class="small" style="color:#e8d3a6">${gearText(s.gear)}</div>`:''}</div>`;
  const r=spec.region;
  UI._wNever=false;const choice=mode==='direct'||mode==='auto'?mode:await ask(`${esc(r.displayName)} 전투`,`<div class="small muted">${r.terrain} · ${r.nodeType}${spec.siege?` · <b style="color:#f2d79e">공성전 (성벽 ${Math.round(spec.wall)}${spec.fortHp?` · ${fortStateTxt({fortHp:spec.fortHp})}`:''})</b>`:''} · 🛡 방어도 ${spec.defense!=null?spec.defense:'-'}${spec.gateOpen?' <b style="color:#9fd68a">(내통 — 성문이 열림)</b>':''} · ${whyFight(spec,pSide===0)}${seaTag(spec)}</div>
    <div class="vs">${side(spec.att,'')}<div class="mid">VS</div>${side(spec.def,'r')}</div>
    <p class="small muted">직접 지휘: 실제 병력 규모로 전장에 배치하고 실시간으로 명령합니다. 자동 전투: 병력·훈련·지휘관·성벽으로 결과를 바로 계산합니다.</p>
    <label class="small"><input type="checkbox" onchange="UI._wNever=this.checked"> 앞으로 <b>${WATCH_CAT.join.s}</b>는 묻지 않고, 지금 고른 대로 하기 <span class="muted">(위쪽 👁 단추에서 바꿀 수 있음)</span></label>`,
    [{label:'자동 전투',value:'auto'},{label:'직접 지휘',value:'direct',cls:'primary'}]);
  if(UI._wNever){UI._wNever=false;watchSet('join',choice);}
  let res;
  if(choice==='direct'){res=await runBattle(spec,pSide);}
  else{res=autoBattle(spec);const won=(res.winner==='att')===(pSide===0);
    await ask(won?'승리':'패배',`<p>${esc(r.displayName)} 전투 — ${won?'우리 군이 이겼습니다.':'우리 군이 졌습니다.'}</p><div class="vs"><div class="side-box" style="border-color:${NATIONS[spec.att.nation].color}">${spec.att.nation} 남은 병력 ${fmt(troopsSum(res.att))} / ${fmt(troopsSum(spec.att.troops))}</div><div class="mid">·</div><div class="side-box r" style="border-color:${NATIONS[spec.def.nation].color}">${spec.def.nation} 남은 병력 ${fmt(troopsSum(res.def))} / ${fmt(troopsSum(spec.def.troops))}</div></div>`,[{label:'확인',value:1,cls:'primary'}]);}
  $('busy').hidden=false;
  return res;
}

// ---------- 전투 HUD ----------
// 진형 그림: 병사(점)가 늘어선 모양
const FORM_ICO=(()=>{const svg=pts=>`<svg viewBox="0 0 24 24" width="22" height="22">${pts.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.1" fill="#f2d79e"/>`).join('')}<path d="M12 2 l3 3 h-6z" fill="#e0634e"/></svg>`;
  return {line:svg([[3,12],[7.5,12],[12,12],[16.5,12],[21,12],[3,17],[7.5,17],[12,17],[16.5,17],[21,17]]),
    square:svg([[6,9],[12,9],[18,9],[6,14],[18,14],[6,19],[12,19],[18,19],[12,14]]),
    wedge:svg([[12,8],[8.5,12.5],[15.5,12.5],[5,17],[12,17],[19,17],[2,21.5],[22,21.5]]),
    loose:svg([[4,9],[13,8],[20,11],[8,14],[17,16],[3,19],[11,20],[21,21]])};})();
UI.showBattle=()=>{show('battle');$('bt-sel').innerHTML='';$('bt-skills').innerHTML='';$('bt-cmds').innerHTML='';$('bt-deploy').hidden=true;$('bt-mid').innerHTML='<b>전장을 준비하는 중…</b>';};
UI.hideBattle=()=>{show(SIM.active?'title':'strategy');closeModal();};
UI.battleHud=(on)=>{
  if(!B)return;
  const p=B.player;
  if(B.watch){UI.watchBar();$('bt-deploy').hidden=true;$('bt-skills').innerHTML='';UI.battleHudTick(true);$('bt-sel').innerHTML='';return;}
  // 명령 단추: 그림 + 이름 + 단축키, 세 묶음 (고른 분대 / 진형 / 전군)
  B._hudCtl=!!(B.ctrl&&!B.ctrl.dead);
  const tile=([k,ico,l,key,tip])=>`<button class="tile${k==='flee'?' danger':''}" data-c="${k}" title="${tip}"><span class="ti">${ico}</span><span class="tl">${l}</span>${key?`<kbd>${key}</kbd>`:''}<i class="tcd"></i></button>`;
  const grp=(t,list)=>`<div class="cmd-group"><span class="cg-title">${t}</span><div class="cg-btns">${list.map(tile).join('')}</div></div>`;
  $('bt-cmds').innerHTML=grp('고른 분대',[['all','👥','전체','Q','우리 분대를 모두 고릅니다'],['hold','🛡','자리 지키기','H','고른 분대가 그 자리를 지킵니다 — 가까이 온 적만 상대하고 쫓아가지 않습니다 (고른 분대가 없으면 우리 분대 모두)'],['keep','🔰','진영 유지','V','고른 진형(횡대·방진·쐐기·산개)의 모양을 움직일 때도 싸울 때도 지킵니다. 병사들은 제 칸에서 손 닿는 적만 치고, 쓰러진 자리는 바로 메웁니다. 고른 분대에, 없으면 내가 부리는 분대 모두 · 다시 누르면 풀림'],['fire','🔥','불화살','F','궁병이 불화살을 쏩니다 (비 오면 안 됨)'],['rally','📯','격려','G','장수가 외쳐 주변 분대의 사기를 올립니다 (재사용 30초, 고무 특기면 18초)'],['retreat','↩️','물러서기','R','고른 분대를 우리 쪽 뒤로 물립니다'],['amove','🗡️','공격 이동','A','누른 곳으로 가며 만나는 적과 싸웁니다 (적을 누르면 그 적을 침). 오른쪽 클릭: 빈 땅 = 이동만, 적 = 그 적 공격, 끌기 = 그은 선에 진형'],['engage','🤺','자율 교전','J','명령 없이 5초 넘게 서 있는 분대가 알아서 가까운 적과 싸웁니다 — 고른 분대만 켜고 끔 (고른 분대가 없으면 모두). 분대 카드의 🤺 단추로도 하나씩']])
    +grp('진형',[['form:line',FORM_ICO.line,'횡대','Y','넓게 펼쳐 정면을 막습니다'],['form:square',FORM_ICO.square,'방진','U','네모로 뭉쳐 기병을 막습니다'],['form:wedge',FORM_ICO.wedge,'쐐기','O','뾰족하게 파고듭니다'],['form:loose',FORM_ICO.loose,'산개','P','흩어져 화살 피해를 줄입니다'],['tac:hold',TACTICS.hold.icon,TACTICS.hold.name,TACTICS.hold.kb,`${TACTICS.hold.desc} — 고른 분대(2개 이상)에, 없으면 내가 부리는 분대 모두 · 다시 누르거나 다른 진형을 고르면 풀림`]])
    +grp('전술',Object.entries(TACTICS).filter(([k])=>k!=='hold').map(([k,t])=>['tac:'+k,t.icon,t.name,t.kb,`${t.desc} — 고른 분대(2개 이상)에, 없으면 내가 부리는 분대 모두 · 15초마다`]))
    +(B.ctrl&&!B.ctrl.dead&&B.phase==='fight'?'':grp('전군',[['charge','⚔️','총돌격','E','모든 분대가 가장 가까운 적에게 돌격합니다 (재사용 40초)'],['gather','🚩','집결','Z','모든 분대를 조종 중인 장수(없으면 화면 가운데) 곁으로 모읍니다 (재사용 20초)'],['advance','📍','진격','T','누른 곳으로 진격하며 가는 길에 만나는 적과 싸웁니다. 고른 분대가 없거나 장수를 조종 중이면 우리 분대 모두 (장수 조종 중 오른쪽 클릭은 그 장수 분대만)'],]));
  $('bt-cmds').querySelectorAll('button').forEach(b=>b.onclick=()=>{const c=b.dataset.c;
    if(c.startsWith('tac:')){useTactic(c.slice(4));return;}
    if(c.startsWith('form:'))cmdSel('form',c.slice(5));else if(c==='all'){B.sel=new Set(B.squads.filter(q=>q.side===p&&canPick(q)&&!q.routed&&aliveUnits(q).length));UI.battleSel();}
    else if(c==='engage'){const r=toggleEngageSel();if(r)toast(`${r.all?'우리 분대 모두':'고른 분대 '+r.n+'개'} 자율 교전 ${r.on?'켬 — 명령 없이 5초 넘게 서 있으면 알아서 가까운 적과 싸웁니다 (H로 세운 분대는 제외)':'끔 — 명령을 받을 때까지 그 자리를 지킵니다'}`,3500);UI.battleSel();UI.battleRoster&&UI.battleRoster();}
    else if(c==='charge'||c==='gather'){if(B.phase==='fight')(c==='charge'?allCharge:allGather)();}
    else if(c==='keep')toggleKeep();
    else if(c==='amove'){if(B.phase==='fight'){if(![...B.sel].some(q=>q.side===p&&canCmd(q)))toast('먼저 분대를 고르세요 (Q = 전체 · 아래 분대 목록)',2500);else startAtkMove();}}
    else if(c==='advance'){if(B.phase==='fight'){B.pickAdv=true;BV.cv.style.cursor='crosshair';toast('진격할 곳(또는 칠 적)을 누르세요',2500);}}
    else if(c==='auto'){B.autoPlayer=!B.autoPlayer;b.classList.toggle('on',B.autoPlayer);toast(B.autoPlayer?'우리 군도 컴퓨터가 지휘합니다':'직접 지휘로 돌아왔습니다');}
    else if(c==='flee'){ask(coOn()?'내 부대 퇴각':'전군 퇴각',coOn()?'내가 맡은 분대를 모두 물립니다. 함께 지휘하는 사람의 분대는 남아서 싸웁니다.':'모든 분대를 후퇴시킵니다. 전투는 패배로 끝납니다.',[{label:'계속 싸우기',value:0},{label:'퇴각',value:1,cls:'danger'}]).then(v=>{if(v)retreatAll();});}
    else cmdSel(c);});
  {engageTile();const ab=$('bt-cmds').querySelector('[data-c=auto]');if(ab)ab.classList.toggle('on',!!B.autoPlayer);}
  UI.battleSkills();
  const dep=$('bt-deploy');
  const S=B.sides[p],why=S.moraleWhy.map(([l,v])=>`<span style="color:${v>0?'#9fd68a':'#f2a99b'}">${esc(l)} ${v>0?'+':''}${v}</span>`).join('');
  if(B.phase==='deploy'){dep.hidden=false;dep.innerHTML=`<div class="morale-why" style="margin-bottom:5px">우리 군 사기 <b style="color:${moraleColor(S.morale)}">${S.morale} (${moraleWord(S.morale)})</b> ${why||''} · 적군 사기 <b style="color:${moraleColor(B.sides[1-p].morale)}">${B.sides[1-p].morale}</b></div><b>배치</b> —${B.player===0?'왼쪽':'성 안 / 오른쪽'} 밝은 구역 안에서 분대를 옮기세요<br><span class="small muted">분대 클릭·끌기 = 옮기기 · 빈 곳 끌기 = 여러 분대 고르기 · 오른쪽 클릭 = 고른 분대를 대형 그대로 옮기기 · <b>F1·F2…</b> 장수 고르기 · <b>화살표</b> 화면 이동 · Y·U·O·P 진형 · Ctrl+숫자 부대 지정</span><div class="dp-cls">${[['all','👥','Q'],['inf','⚔️','Alt+1'],['pole','🛡️','Alt+2'],['archer','🏹','Alt+3'],['cav','🐎','Alt+4'],['eng','🪨','Alt+5']].map(([g,ic,k])=>{const n=depCls(g).length;return g==='eng'&&!n?'':`<button class="small" data-dcls="${g}"${n?'':' disabled'} title="${SQ_GRP_NAME[g]}${g==='eng'?'를':' 분대를'} 모두 고릅니다 (${k}${g==='all'?'':' · Shift를 누르면 더하기'})">${ic} ${SQ_GRP_NAME[g]} <b>${n}</b><kbd>${k}</kbd></button>`;}).join('')}</div><div class="eg-pick small">🤺 자율 교전으로 시작 <button class="tiny${engageDef()?' on':''}" data-egdef="1">켬</button><button class="tiny${!engageDef()?' on':''}" data-egdef="0">끔</button> <span class="muted">켜면 명령 없이 서 있는 분대가 알아서 싸웁니다 · 전투 중에도 분대마다 바꿀 수 있음 · 다음 전투에도 기억</span></div><button class="primary" id="bt-go" style="margin-top:6px">전투 시작 (Space)</button>`;$('bt-go').onclick=()=>startFight();
    dep.querySelectorAll('[data-dcls]').forEach(b=>b.onclick=e=>{selectClass(b.dataset.dcls,e.shiftKey);b.blur();});
    dep.querySelectorAll('[data-egdef]').forEach(b=>b.onclick=()=>{G.engageDef=b.dataset.egdef==='1';for(const q of B.squads)if(q.side===B.player)q.engage=null;try{localStorage.setItem('samguk_engage2',G.engageDef?'1':'0');}catch(e){}dep.querySelectorAll('[data-egdef]').forEach(x=>x.classList.toggle('on',x===b));engageTile();UI.battleSel();});
    requestAnimationFrame(()=>{const top=$('bt-cmds').parentElement.getBoundingClientRect().top;dep.style.bottom=Math.max(118,innerHeight-top+8)+'px';dep.style.maxHeight=Math.max(90,Math.min(top,innerHeight-110)-14)+'px';});}// 아래 단추줄·특기줄을 가리지 않게
  else dep.hidden=true;
  UI.battleHudTick(true);UI.battleSel();
};
// ---------- 분대 목록 띠: 우리 분대를 한눈에, 눌러서 고른다 ----------
const RS_ICO={inf:'⚔️',spear:'🔱',shield:'🛡️',archer:'🏹',cav:'🐎',hacav:'🏇',support:'🚩'};
UI.battleRoster=()=>{let el=$('bt-roster');if(!B||B.watch||B.phase!=='fight'){if(el)el.hidden=true;return;}
  if(!el){el=document.createElement('div');el.id='bt-roster';}{const br=document.querySelector('#battle .bt-right');if(br&&el.parentNode!==br)br.insertBefore(el,br.firstChild);}el.hidden=false;// 아래 단추판 맨 위 칸으로 (떠 있지 않게)
  const list=B.squads.filter(q=>q.side===B.player&&!q.ship&&aliveUnits(q).length);const key=list.map(q=>q.id).join(',');
  if(el.dataset.key!==key){el.dataset.key=key;
    el.innerHTML=`<div class="rs-cls"><span class="rs-t">병과</span><button data-rcls="all" title="부릴 수 있는 분대를 모두 고릅니다 (Alt+A · Q · Ctrl+A)">👥 전체<kbd>Alt+A</kbd></button>${SQ_GRP_KEYS.filter(g=>g!=='eng'||list.some(q=>inGrp(q,g))).map((g,i)=>`<button data-rcls="${g}" title="${SQ_GRP_NAME[g]}${g==='eng'?'를':' 분대를'} 모두 고릅니다 (Alt+${i+1} · Shift를 누르면 더하기)">${SQ_GRP_ICO[g]} ${SQ_GRP_NAME[g]}<kbd>Alt+${i+1}</kbd></button>`).join('')}</div>
      <div class="rs-list">${list.map(q=>`<button class="rs-chip" data-rs="${q.id}"><span class="rs-ico">${q.machine?'🪨':RS_ICO[q.ut.cls]||'⚔️'}</span><span class="rs-txt"><span class="rs-nm"></span><span class="rs-n"></span></span><i class="rs-g"></i><i class="rs-m"><b></b></i></button>`).join('')}</div>`;
    el.querySelectorAll('[data-rcls]').forEach(b=>b.onclick=e=>{selectClass(b.dataset.rcls,e.shiftKey);UI.battleRoster();});
    el.querySelectorAll('[data-rs]').forEach(b=>b.onclick=e=>{const q=B.squads.find(x=>x.id===+b.dataset.rs);if(!q)return;
      if(!canCmd(q)){notMine(q);return;}
      if(e.detail>=2){const c=squadCenter(q);B.cam.x=c.x;B.cam.y=c.y;}// 두 번 누르면 화면이 그리로
      const cg=B.ctrl&&!B.ctrl.dead?B.ctrl.sq:null;// 장수 조종 중: 조종은 그대로, 누른 분대만 고른다 (Shift = 더하기)
      if(e.shiftKey||e.ctrlKey){B.sel.has(q)?B.sel.delete(q):B.sel.add(q);}else{B.sel.clear();B.sel.add(q);}
      selFix();UI.battleSel();UI.battleRoster();});}
  const ORD={hold:'대기',move:'이동',attack:'공격',retreat:'퇴각'};
  el.querySelectorAll('[data-rs]').forEach(b=>{const q=B.squads.find(x=>x.id===+b.dataset.rs);if(!q)return;const n=aliveUnits(q).filter(u=>!u.isGen).length,m=Math.round(q.morale||0);
    const nm=q.general?'★'+q.general.officer.name:(q.ut&&q.ut.name||q.name).replace(/대$/,'');b.querySelector('.rs-nm').textContent=nm;b.querySelector('.rs-n').textContent=q.machine?Math.round(q.units[0].hp/q.units[0].mhp*100)+'%':fmt(n*B.fig);
    b.querySelector('.rs-g').textContent=q.group||'';const bar=b.querySelector('.rs-m b');bar.style.width=Math.max(0,Math.min(100,m))+'%';bar.style.background=moraleColor(m);
    b.classList.toggle('sel',B.sel.has(q));b.classList.toggle('eng',!q.machine&&engageOn(q));b.classList.toggle('danger',!q.routed&&m<30);b.classList.toggle('routed',!!q.routed);b.classList.toggle('nocmd',!canCmd(q));b.classList.toggle('fight',q.order==='attack'||aliveUnits(q).some(u=>u.target));
    b.title=`${q.name} · ${fmt(n*B.fig)}명 · 사기 ${m} ${moraleWord(m)} · ${q.routed?'궤주':ORD[q.order]||''} · ${FORMATIONS[q.formation]||''}${q.group?' · 묶음 '+q.group:''}${canCmd(q)?'':coOn()?` · ${q.own>=0?mpbNick(q.own)+' 님':'컴퓨터'}이 지휘`:' · 총대장이 지휘'} — 누르면 고르기, Shift = 더하기, 두 번 = 화면 이동`;});
  el.querySelectorAll('[data-rcls]').forEach(b=>{b.disabled=!list.some(q=>inGrp(q,b.dataset.rcls)&&canCmd(q)&&!q.routed);});
  // 아래 단추줄 바로 위에
};
UI.battleHudTick=(force)=>{
  if(!B||!B.sides)return;
  {const now=performance.now();if(force||!UI._rsT||now-UI._rsT>350){UI._rsT=now;UI.battleRoster();}}
  for(const s of [0,1]){const S=B.sides[s];const al=B.units.filter(u=>u.side===s&&!u.dead&&!u.fled&&!u.isGen&&!u.machine).length;
    const sq=B.squads.filter(q=>q.side===s&&!q.machine&&aliveUnits(q).length);const mor=sq.length?sq.reduce((a,q)=>a+q.morale,0)/sq.length:0;
    const el=$('bt-a'+(B.spec.flip?1-s:s));el.style.borderColor=S.color;
    if(B.spec.duelMode){const o=S.officers[0];el.innerHTML=`<b style="color:${S.color}">${o?esc(o.name):S.nation}</b>${s===0?(o&&o.id!==G.me&&!(typeof thSeat==='function'&&thSeat(o.id))?gdLord(o)===meOf()?' (호위무사)':' (내 편)':' (나)'):''}<small>${o?`무력 ${ST(o,'war')}`:''} · 구경꾼 ${fmt(al*B.fig)}명</small>`;continue;}
    el.innerHTML=`<b style="color:${S.color}">${S.nation}</b>${(B.spec[s===0?'att':'def'].allies||[]).map(a=>` <b style="color:${NATIONS[a.nation].color}" title="동맹군">🤝${a.nation}</b>`).join('')} ${s===0?'공격':'수비'}${s===B.player&&!(B.watch&&!B.mine)?' (우리)':''}<small>병사 ${fmt(al*B.fig)} / ${fmt(S.men)} · 장수 ${S.officers.filter(o=>o.status==='active').map(o=>{const u=B.units.find(x=>x.officer===o);return u&&u.dead?'<s>'+esc(o.name)+'</s>':esc(o.name);}).join(', ')||'없음'}</small>
      <div class="bar" style="margin-top:3px"><i style="width:${mor}%;background:${moraleColor(mor)}"></i></div><small>평균 사기 ${Math.round(mor)} (${moraleWord(mor)})${S.food!=null?(()=>{const tr={};for(const u of B.units)if(u.side===s&&!u.dead&&!u.fled&&!u.machine&&!u.isGen)tr[u.sq.type]=(tr[u.sq.type]||0)+B.fig;const mo=supplyMonths(S.food,tr);return ` · <span style="color:${S.starve?'#f2a99b':mo<1?'#ffd36b':'#9fd68a'}">🌾 ${S.starve?'군량 없음!':fmt(S.food)+' (약 '+mo.toFixed(1)+'달)'}</span>`;})():''}</small>`;}
  UI.battleSkillsTick();
  const t=Math.floor(B.time),mm=String(Math.floor(t/60)).padStart(2,'0'),ss=String(t%60).padStart(2,'0');
  const w=B.weather;const windTxt=w.id==='wind'?` ${['→','↘','↓','↙','←','↖','↑','↗'][Math.round(((Math.atan2(w.wy,w.wx)+Math.PI*2)%(Math.PI*2))/(Math.PI/4))%8]}`:'';
  $('bt-mid').innerHTML=`<b>${B.spec.duelMode?'일기토 · '+esc(B.spec.region.displayName):esc(B.spec.region.displayName)+(B.fort?' 공성전':' 전투')}</b>${B.fieldTags?` <small style="opacity:.8" title="전장의 지역 특성">${B.fieldTags.join(' · ')}</small>`:''}<br>${B.phase==='deploy'?'배치 중':`${mm}:${ss} / ${battleLimit()/60|0}:${String(battleLimit()%60).padStart(2,'0')}${B.spec.hunt?` · 🦌 남은 짐승 ${B.units.filter(u=>u.side===1&&!u.dead).length}`:''}`} · ${skyHud(windTxt)} · 병사 하나 = ${B.fig}명<br>
    <button id="bt-pause" class="small">${B.paused?'▶ 계속':'Ⅱ 멈춤'}</button> <button id="bt-slow" class="small">−</button> <span>${B.speed}×</span> <button id="bt-fast" class="small">+</button> <button id="bt-home" class="small" title="메인 화면으로 (F4)">🏠 메인</button>${B.watch||B.spec.duelMode?'':` <button id="bt-auto" class="small${B.autoPlayer?' on':''}" title="우리 군 전체를 컴퓨터가 지휘합니다">🧠 자동 지휘</button> <button id="bt-watch" class="small" title="우리 군을 컴퓨터에게 맡기고 관전합니다 (분대·장수를 따라가며 확대). 언제든 직접 지휘로 돌아올 수 있습니다">👁 관전</button> <button id="bt-flee" class="small danger" title="모든 분대를 물립니다. 전투는 패배로 끝납니다">🏳️ 퇴각</button>${coOn()?' <button id="bt-give" class="small" title="고른 분대의 지휘를 함께 싸우는 사람에게 넘깁니다 (배치 중에도 됩니다)">🤝 분대 넘기기</button>':''}`}`;if($('bt-give'))$('bt-give').onclick=()=>mpbGiveAsk();
  $('bt-pause').onclick=()=>{B.paused=!B.paused;UI.battleHudTick(true);};$('bt-slow').onclick=()=>{B.speed=Math.max(.5,B.speed-.5);UI.battleHudTick(true);};$('bt-fast').onclick=()=>{B.speed=Math.min(3,B.speed+.5);UI.battleHudTick(true);};
  if($('bt-watch'))$('bt-watch').onclick=()=>toWatch();
  if($('bt-auto')){$('bt-auto').onclick=()=>{B.autoPlayer=!B.autoPlayer;toast(B.autoPlayer?'우리 군도 컴퓨터가 지휘합니다':'직접 지휘로 돌아왔습니다');UI.battleHudTick(true);};
    $('bt-flee').onclick=()=>{ask(coOn()?'내 부대 퇴각':'전군 퇴각',coOn()?'내가 맡은 분대를 모두 물립니다. 함께 지휘하는 사람의 분대는 남아서 싸웁니다.':'모든 분대를 후퇴시킵니다. 전투는 패배로 끝납니다.',[{label:'계속 싸우기',value:0},{label:'퇴각',value:1,cls:'danger'}]).then(v=>{if(v)retreatAll();});};}
  if(B.sel.size&&!B.watch)UI.battleSel();
};
// 특기 단추: 한 번 만들고, 재사용 시간은 글자만 고친다 (다시 그리면 누르던 단추가 사라지므로)
// 장수 카드: 얼굴(누르면 직접 조종) · 체력 · 그 장수의 특기 단추
UI.battleSkills=()=>{const el=$('bt-skills');if(!el||!B)return;if(B.watch){el.innerHTML='';return;}const list=B.sides[B.player].skillList||[];
  const gens=cardGens().map(g=>g.officer);el.classList.toggle('many',gens.length>5);// 장수가 많으면 작게 · 넘치면 스크롤
  el.innerHTML=gens.map(o=>{const sk=list.filter(x=>x.o===o);
    return `<div class="gcard" data-gc="${o.id}"><button class="gc-face" data-ctl="${o.id}" title="${esc(o.name)}을(를) 직접 움직입니다 (${genFk(gens.indexOf(o))||'누르기'} · C · Tab으로 차례로). 배치 중에는 그 장수의 분대를 고릅니다. WASD/빈 곳 클릭 = 이동, 화살표 = 화면 이동, 적 클릭 = 내 분대 공격, Y·U·O·P = 진형, K·L·;·' = 특기, X = 분대 따라오기, Esc = 풀기">${portraitHTML(o,34)}<span class="gc-name">${esc(o.name)}</span>${genFk(gens.indexOf(o))?`<kbd class="gc-fk">${genFk(gens.indexOf(o))}</kbd>`:''}<i class="gc-st"></i><span class="gc-hp"><b></b></span></button>
      ${sk.length?`<div class="gc-sk">${sk.map(({k},i)=>`<button class="t-${SKILLS[k].type||'sup'}" data-sk="${o.id}:${k}" title="[${SKILL_TYPE[SKILLS[k].type]||'지원'}] ${SKILLS[k].name} · 재사용 ${SKILLS[k].cd}초${i<4?' · 단축키 '+SKILL_KEY_TXT[i]+' (이 장수를 조종하거나 그 분대를 고르면)':''}: ${SKILLS[k].desc}"><span>${SKILLS[k].icon}</span><small>${SKILLS[k].name}</small><i></i></button>`).join('')}</div>`:''}</div>`;}).join('')+(list.length?'<div class="sk-legend"><b style="background:#24402a">지원</b><b style="background:#3a2f52">방해</b><b style="background:#4a2420">타격</b><b class="lg-skf" title="특기 단축키(K·L)를 누르면 파란 테두리가 있는 장수의 특기가 나갑니다. 다른 장수의 분대를 고르거나 조종하면 그 장수로 옮겨 갑니다">파란 테두리 = K·L 특기</b></div>':'');
  el.querySelectorAll('[data-sk]').forEach(b=>b.onclick=()=>{const [id,k]=b.dataset.sk.split(':');useSkill(+id,k);UI.battleSkillsTick();});
  el.querySelectorAll('[data-ctl]').forEach(b=>b.onclick=()=>{const o=OFF(+b.dataset.ctl);if(B.phase==='deploy'){const g=genUnitOf(o);if(g)genSelect(g);}else takeControl(o);UI.battleSkillsTick();});
  UI.battleSkillsTick();};
UI.battleSkillsTick=()=>{const el=$('bt-skills');if(!el||!B||B.watch)return;const S=B.sides[B.player];
  // 명령 타일의 재사용 시간 (격려·총돌격·집결)
  const cds={rally:Math.max(0,S.rally||0),charge:Math.max(0,(B.ccd||{}).charge||0),gather:Math.max(0,(B.ccd||{}).gather||0)};
  for(const k in cds){const b=$('bt-cmds').querySelector(`[data-c="${k}"]`);if(!b)continue;const c=cds[k];b.classList.toggle('cd',c>0);const i=b.querySelector('.tcd');if(i)i.textContent=c>0?Math.ceil(c):'';}
  const focus=B.phase==='fight'?skillFocus():null;/* 파란 테두리: K·L 특기가 나갈 장수 (전투 중에만) */el.querySelectorAll('.gcard').forEach(c=>c.classList.toggle('skf',!!focus&&+c.dataset.gc===focus.id));
  el.querySelectorAll('[data-sk]').forEach(b=>{const [id,k]=b.dataset.sk.split(':');const x=S.skillList.find(s=>s.o.id===+id&&s.k===k);if(!x)return;const g=genUnitOf(x.o);const cd=skillCd(B.player,x.o,k);const out=!g||g.dead||g.fled;
    b.disabled=out||cd>0||B.phase!=='fight';const n=focus===x.o?S.skillList.filter(s=>s.o===x.o).indexOf(x)+1:0;b.querySelector('i').textContent=out?'✕':cd>0?Math.ceil(cd):n&&n<=4?SKILL_KEY_TXT[n-1]:'';b.classList.toggle('cd',cd>0);b.classList.toggle('key',!cd&&n>0&&n<=4);b.classList.toggle('on',!!(B.aim&&B.aim.o===x.o&&B.aim.k===k));});
  // 조종 중인 장수의 1~4 특기: 재사용 시간
  document.querySelectorAll('#bt-sel [data-csk]').forEach(b=>{const l=S.skillList.filter(x=>B.ctrl&&x.o===B.ctrl.officer);const x=l[+b.dataset.csk];if(!x)return;const cd=skillCd(B.player,x.o,x.k);b.disabled=cd>0||B.phase!=='fight';b.classList.toggle('cd',cd>0);b.querySelector('i').textContent=cd>0?Math.ceil(cd)+'초':'준비';b.classList.toggle('on',!!(B.aim&&B.aim.o===x.o&&B.aim.k===x.k));});
  el.querySelectorAll('[data-ctl]').forEach(b=>{const o=OFF(+b.dataset.ctl);const g=o&&genUnitOf(o);const out=!g||g.dead||g.fled;const dep=B.phase==='deploy',on=!!(B.ctrl&&B.ctrl.officer===o),pick=!on&&!!g&&B.sel.has(g.sq);b.disabled=out||B.phase!=='fight'&&!dep;b.closest('.gcard').classList.toggle('pick',pick);
    b.closest('.gcard').classList.toggle('on',on);b.closest('.gcard').classList.toggle('out',out);b.querySelector('.gc-st').textContent=out?'쓰러짐':on?'🎮 조종 중':dep?pick?'✔ 고름':'고르기':B.phase==='fight'?'🎮 조종':'';
    const hp=g&&g.mhp?Math.max(0,g.hp/g.mhp):1;const bar=b.querySelector('.gc-hp b');bar.style.width=Math.round(out?0:hp*100)+'%';bar.style.background=hp>.5?'#7ad36b':hp>.25?'#e8c14a':'#e0634e';});};
// 배치 안내판의 병과 단추: 그 병과의 우리 분대, 모두 골랐으면 금색
const depCls=g=>B.squads.filter(q=>q.side===B.player&&canPick(q)&&!q.routed&&aliveUnits(q).length&&inGrp(q,g));
UI.battleSel=()=>{
  if(!B)return;
  if(B.phase==='deploy')document.querySelectorAll('#bt-deploy [data-dcls]').forEach(b=>{const l=depCls(b.dataset.dcls);b.classList.toggle('on',l.length>0&&l.every(q=>B.sel.has(q)));});
  if(!B.watch&&B.phase==='fight'&&B._hudCtl!==!!(B.ctrl&&!B.ctrl.dead)){UI.battleHud(true);return;}/* 장수 조종을 켜고 끌 때 '전군' 묶음이 바뀐다 */
  if(UI.battleRoster)setTimeout(UI.battleRoster,0);const sel=[...B.sel].filter(q=>aliveUnits(q).length);
  const ctl=B.ctrl&&!B.ctrl.dead?`<div class="sqcard ctl-card"><b>🎮 ${esc(B.ctrl.officer.name)} 직접 조종 중</b> <span class="small muted">Esc 풀기</span><div class="ctl-tiles">${[['atk','⚔️','공격','A','A를 누르고 적을 누르면 장수와 장수 분대가 그 적을 쫓아가 싸웁니다. 빈 곳을 누르면 가는 길에 만나는 적과 싸우며 그리로 갑니다 (적을 그냥 클릭·오른쪽 클릭해도 공격)'],['advance','📍','진격','T','누를 곳으로 모든 분대가 진격합니다 (오른쪽 클릭도 됨)'],['gather','🚩','내게 집결','Z','모든 분대를 내 곁으로 모읍니다'],['charge','🐎','총돌격','E','모든 분대가 가까운 적에게 돌격합니다'],['hold','🛡','자리 지키기','H','우리 분대 모두 그 자리를 지킵니다 (가까이 온 적만 상대)'],['follow',B.ctrl.sq.follow?'🚶':'⛔',B.ctrl.sq.follow?'따라옴':'제자리','X','내 분대가 나를 따라올지, 그 자리에 있을지'],['duel','🤺','일기토','','가까운 적 장수에게 일기토를 청합니다 — 이기면 우리 군 사기가 크게 오르고 지면 꺾입니다. 적이 피하면 적의 사기가 떨어집니다 (45초마다)'],['release','🎮','조종 풀기','Esc','직접 조종을 그만둡니다']].map(([k,ic,n,key,d])=>`<button class="ct-tile${k==='atk'?' hot':''}" data-ct="${k}" title="${d}"><kbd>${key}</kbd><span class="ti">${ic}</span><span class="tl">${n}</span></button>`).join('')}</div>
    <div class="ctl-keys"><span><kbd>WASD</kbd>·빈 곳 클릭 = 이동 (화면은 장수를 따라감)</span><span><kbd>화살표</kbd> = 화면만 이동</span><span>적 클릭·<kbd>A</kbd>+클릭 = 공격 (서 있으면 가까운 적과 저절로 싸움)</span>${typeof cmdScope==='function'&&cmdScope().all?'<span>끌기 = 네모 안의 분대 모두 · 다른 분대 클릭 = 그 분대만 · <kbd>⇧클릭</kbd> 함께 → 오른쪽 클릭</span>':'<span class="muted">🎖 내 분대만 부림</span>'}</div>${(()=>{const l=(B.sides[B.player].skillList||[]).filter(x=>x.o===B.ctrl.officer).slice(0,4);return `<div class="ctl-sk">${l.length?l.map((x,i)=>`<button class="t-${SKILLS[x.k].type||'sup'}" data-csk="${i}" title="${esc(SKILLS[x.k].desc)}"><kbd>${["K","L",";","'"][i]}</kbd><span class="cs-ico">${SKILLS[x.k].icon}</span><span class="cs-name">${SKILLS[x.k].name}</span><i></i></button>`).join(''):'<span class="small muted">이 장수는 전투 중에 쓰는 특기가 없습니다 (K·L·;·\' 비어 있음)</span>'}</div>`;})()}</div>`:'';
  // 장수 조종 중에는 진형 단축키가 Shift+숫자
  document.querySelectorAll('#bt-cmds [data-c^="form:"] kbd').forEach((kb,i)=>kb.textContent='YUOP'[i]);
  const many=sel.length>4;
  const sqHTML=(q,many)=>{const n=aliveUnits(q).filter(u=>!u.isGen).length;const ord={hold:'대기',move:'이동',attack:'공격',retreat:'퇴각'}[q.order];
    if(q.machine){const u=q.units[0];return `<div class="sqcard" style="border-color:${B.sides[q.side].color}" data-sq="${q.id}"><b>${esc(q.name)}</b><br>내구 ${Math.round(u.hp/u.mhp*100)}% · ${ord}${q.fire?' · 불':''}${q.wallSeg&&!q.wallSeg.dead?' · 성벽 겨눔':''}</div>`;}
    if(many)return `<div class="sqcard mini" style="border-color:${B.sides[q.side].color}" data-sq="${q.id}" title="${esc(q.name)} · ${FORMATIONS[q.formation]}"><b>${esc(q.name.replace(/대$/,''))}</b><span>${fmt(n*B.fig)}</span><i style="width:${Math.round(q.morale)}%;background:${moraleColor(q.morale)}"></i></div>`;
    return `<div class="sqcard" style="border-color:${B.sides[q.side].color}" data-sq="${q.id}"><b>${esc(q.name)}</b><br>${fmt(n*B.fig)}명 · 사기 <span style="color:${moraleColor(q.morale)}">${Math.round(q.morale)} ${moraleWord(q.morale)}</span>${q.confT>0?' · <span style="color:#c9a8ff">혼란</span>':''}${q.chargeT>0?' · 돌격':''} · ${q.routed?'<span style="color:#f2a99b">궤주</span>':ord} · ${FORMATIONS[q.formation]}${kfTag(q)}${q.fire?' · 불화살':''}${q.side===B.player&&!q.machine?` <button class="eg-t${engageOn(q)?' on':''}" data-eg="${q.id}" title="이 분대의 자율 교전 켜기/끄기 (J)">🤺 ${engageOn(q)?'자율 교전':'자율 끔'}</button>`:''}</div>`;};
  $('bt-sel').classList.toggle('two',!!ctl);
  if(ctl){const cq=B.ctrl.sq,others=sel.filter(q=>q!==cq);
    // 장수 조종 중: 오른쪽 칸에 조종 중인 분대와 함께 고른 분대를 한 줄씩
    const row=q=>{const n=q.machine?0:aliveUnits(q).filter(u=>!u.isGen).length;return `<div class="sqrow" data-sq="${q.id}" style="border-color:${B.sides[q.side].color}" title="${esc(q.name)} — 누르면 화면 이동, ✕ = 빼기"><b>${esc(q.name)}</b><span>${q.machine?Math.round(q.units[0].hp/q.units[0].mhp*100)+'%':fmt(n*B.fig)}<button class="sr-x" data-unsel="${q.id}">✕</button></span><i style="width:${Math.round(q.morale)}%;background:${moraleColor(q.morale)}"></i></div>`;};
    $('bt-sel').innerHTML=`<div class="sel-two">${ctl}<div class="sel-col"><div class="sel-h">🎮 지휘관 분대${sel.includes(cq)?'':' <span class="muted">· 지금은 고르지 않음</span>'}</div>${cq&&aliveUnits(cq).length?sqHTML(cq,false):'<span class="small muted">분대 없음</span>'}
      ${others.length?`<div class="sel-h">${sel.includes(cq)?'함께 고른':'고른'} 분대 ${others.length}개 <span class="muted">· 오른쪽 클릭 = ${sel.includes(cq)?'지휘관과 함께':'이 분대만'} 이동</span></div><div class="sel-rows">${others.map(row).join('')}</div>`:'<div class="small muted">다른 분대를 누르면 그 분대만 고릅니다 (조종은 그대로). 지휘관과 함께 부리려면 Shift+클릭, Shift+Tab = 다음 분대 더하기, Alt+A = 모두</div>'}</div></div>`;}
  else $('bt-sel').innerHTML=sel.length?sel.map(q=>sqHTML(q,many)).join('')
    :'<span class="small muted">분대를 클릭하거나 빈 곳을 끌어서 고르세요. 오른쪽 클릭 = 이동, 적 위에서 오른쪽 클릭 = 공격. Tab = 분대를 차례로 고르기(장수 분대면 장수 조종) · C = 장수 직접 조종. F1·F2… = 장수 고르기. 휠 = 확대, 화살표·WASD·가운데 버튼 끌기 = 화면 이동</span>';
  $('bt-sel').querySelectorAll('[data-ct]').forEach(b=>b.onclick=e=>{e.stopPropagation();const k=b.dataset.ct;if(!B.ctrl)return;
    if(k==='duel')duelChallenge();else if(k==='atk'){B.sel=new Set([B.ctrl.sq]);startAtkMove();}else if(k==='advance'){B.pickAdv=true;addText(B.ctrl.x,B.ctrl.y-84,'진격할 곳을 누르세요','#fff','#334',1);}else if(k==='gather')allGather();else if(k==='charge')allCharge();
    else if(k==='hold'){B.sel=new Set(B.squads.filter(q=>q.side===B.player&&canCmd(q)&&q!==B.ctrl.sq));cmdSel('hold');B.sel=new Set([B.ctrl.sq]);}
    else if(k==='follow')ctrlFollow();
    else if(k==='release')releaseControl();UI.battleSel();UI.battleSkillsTick&&UI.battleSkillsTick();});
  $('bt-sel').querySelectorAll('[data-csk]').forEach(b=>b.onclick=e=>{e.stopPropagation();const l=B.sides[B.player].skillList.filter(x=>B.ctrl&&x.o===B.ctrl.officer);const x=l[+b.dataset.csk];if(x){useSkill(x.o.id,x.k);UI.battleSkillsTick();}});
  $('bt-sel').querySelectorAll('[data-eg]').forEach(b=>b.onclick=e=>{e.stopPropagation();const q=B.squads.find(x=>x.id===+b.dataset.eg);if(!q)return;q.engage=!engageOn(q);engageTile();UI.battleSel();UI.battleRoster&&UI.battleRoster();});
  engageTile();
  $('bt-sel').querySelectorAll('[data-unsel]').forEach(b=>b.onclick=e=>{e.stopPropagation();const q=B.squads.find(x=>x.id===+b.dataset.unsel);if(q)B.sel.delete(q);selFix();UI.battleSel();});
  $('bt-sel').querySelectorAll('.sqcard:not(.ctl-card),.sqrow').forEach(c=>c.onclick=()=>{const q=B.squads.find(x=>x.id===+c.dataset.sq);if(q){const cc=squadCenter(q);B.cam.x=cc.x;B.cam.y=cc.y;if(B.cam.z<1.6)B.cam.z=2;}});
};
UI.battleResult=(res)=>{
  if(!B)return;
  const p=B.player,won=(res.winner==='att')===(p===0);const neutral=B.watch&&!B.mine;const wn=res.winner==='att'?B.sides[0].nation:B.sides[1].nation;
  if(typeof sfx==='function'&&!B.endFx){if(neutral)sfx('deal');else if(won){if(!bgmOnce('승리',G.player))sfx('win');setTimeout(()=>sfx('shout',{vol:1.2}),350);}else if(!bgmOnce('패배',G.player))sfx('lose');}// 승전 나발·함성 / 패전의 구슬픈 피리
  const st=res.stats;const S=B.sides;
  const cas=res.offCas.map(c=>{const o=OFF(c.id);return o?`${esc(o.name)} — ${{dead:'전사',injured:'부상',captured:'포로'}[c.fate]}`:'';}).filter(Boolean);
  modal(`<h2>${neutral?wn+' 승리':won?'승리!':'패배'}</h2><p>${esc(B.spec.region.displayName)} ${B.spec.duelMode?'일기토':B.fort?'공성전':'전투'} · ${res.why==='keep'?(p===0?'내성을 점령했습니다.':'내성을 빼앗겼습니다.'):res.why==='timeout'?'시간이 다 되어 공격군이 물러났습니다.':neutral?(res.winner==='att'?'수비군이 무너졌습니다.':'공격군이 무너졌습니다.'):won?'적군이 무너졌습니다.':'우리 군이 무너졌습니다.'}</p>${wcQuotes(res)}
    <table class="grid-table"><thead><tr><th></th><th>처음</th><th>남음</th><th>쓰러짐</th><th>달아남</th><th>돌아오는 병사</th></tr></thead><tbody>
    ${[0,1].map(s=>`<tr><td><b style="color:${S[s].color}">${S[s].nation}</b>${(B.spec[s?'def':'att'].allies||[]).map(a=>`<b style="color:${NATIONS[a.nation].color}">·${a.nation}</b>`).join('')} ${s===0?'공격':'수비'}</td><td class="num">${fmt(st[s].start*B.fig)}</td><td class="num">${fmt(st[s].alive*B.fig)}</td><td class="num">${fmt(st[s].dead*B.fig)}</td><td class="num">${fmt(st[s].fled*B.fig)}</td><td class="num">${fmt(troopsSum(s===0?res.att:res.def)+(s?Object.values(res.late||{}).reduce((a,t)=>a+troopsSum(t),0):0))}</td></tr>`).join('')}
    </tbody></table>${res.nat&&Object.keys(res.nat).length>2?`<p class="small">나라별 (처음 → 남음): ${Object.entries(res.nat).map(([n,e])=>`<b style="color:${NATIONS[n]?NATIONS[n].color:'#ccc'}">${e.ally?'🤝':''}${n}</b> ${fmt(e.start*B.fig)} → ${fmt(e.alive*B.fig)}`).join(' · ')}</p>`:''}${cas.length?`<p class="small">장수: ${cas.join(' · ')}</p>`:''}${[0,1].map(s=>gearSum(res.gearLost&&res.gearLost[s])?`<p class="small">${S[s].nation}이(가) 잃은 병기·함선: ${gearText(res.gearLost[s])}</p>`:'').join('')}${res.wallLeft!=null&&!(p===0&&won)&&!neutral?`<p class="small muted">${p===1?'우리':'적'} 성벽이 ${Math.round(res.wallLeft*100)}% 남았습니다${res.fortHp?` (성문 ${res.fortHp[14]<=.02?'부서짐':Math.round(res.fortHp[14]*100)+'%'})`:''}. ${p===1?(won?'성벽 보수를 하지 않으면 다음 공성전도 이 상태로 시작합니다.':''):'적이 보수하기 전에 다시 치면 유리합니다.'}</p>`:''}
    <div class="modal-btns">${B.spec.sim?`<button data-simnx="home">◀ 처음 화면</button><button data-simnx="setup">⚙ 설정 바꾸기</button><button class="primary" data-simnx="again">🔁 같은 설정으로 다시</button>`:'<button class="primary" id="bt-close">'+(B.spec.backLabel||'전략 지도로')+'</button>'}</div>`,box=>{if($('bt-close'))$('bt-close').onclick=()=>{closeModal();closeBattle();};
      box.querySelectorAll('[data-simnx]').forEach(b=>b.onclick=()=>{SIM.next=b.dataset.simnx;closeModal();closeBattle();});});
};

// ---------- 주 루프 ----------
let lastT=performance.now(),hudT=0;
function loop(now){
  const dt=Math.min(.1,(now-lastT)/1000);lastT=now;
  try{
    if(UI.screen==='strategy'){mapRender(dt);renderLog();}
    else if(UI.screen==='region'){if($('scene').hidden)cityRender(dt);}
    else if(UI.screen==='battle'&&B){panKeys(dt);battleUpdate(dt);battleRender();hudT-=dt;if(hudT<=0){hudT=.3;UI.battleHudTick();}}
  }catch(e){console.error(e);}
  requestAnimationFrame(loop);
}
function init(){
  titleInit();
  mapInit($('map'));cityInput($('city'));
  BV.cv=$('bt');BV.ctx=BV.cv.getContext('2d');BV.mini=$('bt-mini');battleInput(BV.cv);BV.mini.addEventListener('click',minimapClick);
  $('map-mode').onchange=e=>{MV.mode=e.target.value;MV.overlayKey='';renderLegend();};
  $('btn-me').onclick=()=>{const id=myRegionId();if(!id){toast('내 인물이 없습니다');return;}const cv=(G.convoys||[]).find(c=>c.officers.includes(G.me));MV.sel=cv?cv.to:id;mapFocus(MV.sel);if(MV.cam.z<2.8)MV.cam.z=3;renderSide();};
  $('btn-people').onclick=()=>officersDialog();$('btn-court').onclick=goCourt;$('btn-log').onclick=logDialog;$('btn-save').onclick=()=>saveDialog(false);
  // 소리 단추: 누를 때마다 [음악+효과음] → [효과음만] → [끔]
  const sndLabel=()=>{for(const b of [$('btn-sound'),$('btn-sound-t')])if(b)b.textContent=SND.musicOn&&SND.sfxOn?'🔊':SND.sfxOn?'🔉':'🔇';$('btn-sound').title=$('btn-sound-t').title=SND.musicOn&&SND.sfxOn?'소리: 음악+효과음':SND.sfxOn?'소리: 효과음만':'소리 끔';};
  // 👁 다른 전투 관전 묻기 켜고 끄기
  watchLabel();$('btn-watch').onclick=()=>watchDialog();
  $('btn-sound').onclick=$('btn-sound-t').onclick=()=>{sndInit();if(SND.musicOn&&SND.sfxOn){SND.musicOn=false;musicStop();}else if(SND.sfxOn){SND.sfxOn=false;}else{SND.musicOn=SND.sfxOn=true;SND.track=null;musicPlay(SND.wantTrack||'title');}UI.sound=SND.sfxOn;sndSave();sndLabel();};
  try{const s=JSON.parse(localStorage.getItem('samguk-sound')||'{}');if(s.music===false)SND.musicOn=false;if(s.sfx===false)SND.sfxOn=false;UI.sound=SND.sfxOn;}catch(e){}sndLabel();
  // 글씨 크기: 보통 → 크게 → 아주 크게 (기본 크게, 다음에도 그대로)
  const FS=[[1,'보통','가'],[1.12,'크게','가+'],[1.25,'아주 크게','가++']];
  const fsApply=i=>{UI.fs=i;document.documentElement.style.setProperty('--uiz',FS[i][0]);const b=$('btn-fs');if(b){b.textContent=FS[i][2];b.title='글씨 크기: '+FS[i][1]+' (눌러서 바꾸기)';}};
  {const v=localStorage.getItem('samguk-fs');fsApply(v!=null&&FS[+v]?+v:1);}
  $('btn-fs').onclick=()=>{const i=(UI.fs+1)%FS.length;fsApply(i);localStorage.setItem('samguk-fs',i);toast('글씨 크기: '+FS[i][1]);};
  $('btn-end').onclick=endTurnFlow;if($('btn-region-end'))$('btn-region-end').onclick=endTurnFlow;
  // 시설 안에서는 시설 목록으로, 시설 목록에서는 전략 지도로 한 단계씩 돌아간다
  $('btn-region-back').onclick=()=>{if(UI.place)UI.closePlace();else enterStrategy();};
  $('btn-town').onclick=()=>UI.closePlace();
  addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'){if(e.code==='Escape')e.target.blur();return;}
    if(UI.screen==='battle'){battleKey(e,true);return;}
    if(e.code==='Escape'&&!$('modal').hidden){modalEsc();return;}
    if(UI.screen==='title'&&e.code==='Escape'){titleEsc();return;}
    if(UI.screen==='strategy'&&e.code==='Escape'){if(!UI._escUsed)escHome();return;}
    if(UI.screen==='region'&&e.code==='Escape'){if($('cmd-pop'))cmdPopClose();else if(UI.place)UI.closePlace();else enterStrategy();}});
  addEventListener('keyup',e=>{if(UI.screen==='battle')battleKey(e,false);});
  // 지도 이미지·유닛 이미지를 미리
  loadImg(MAP_BASE);
  requestAnimationFrame(loop);
}
init();

// ---------- 전장 편의: 마우스를 올리면 분대 정보, F1 조작법 ----------
UI.battleTip=(u,e)=>{const el=$('bt-tip');if(!el)return;if(!u||!B||u.dead){el.hidden=true;return;}const q=u.sq,S=B.sides[q.side],mine=q.side===B.player;
  const men=aliveUnits(q).filter(x=>!x.isGen).length*B.fig,ord=q.routed?'무너져 달아나는 중':B.ctrl&&B.ctrl.sq===q?'직접 조종 중':q.follow?'장수를 따라가는 중':q.stay?'자리 지킴':q.order==='attack'||aliveUnits(q).some(x=>x.target)?'싸우는 중':q.tx!=null?'이동 중':'대기';
  const fx=[q.chargeT>0&&'돌격',q.guardT>0&&'방벽',q.drumT>0&&'진군고',q.slowT>0&&'공포(느려짐)',q.confT>0&&'혼란',q.boostT>0&&'고무'].filter(Boolean);
  el.innerHTML=`<b style="color:${S.color}">${esc(q.name||q.ut.name)}</b>${q.elite?` <span class="tag gold">${q.elite.icon} ${q.elite.name}</span>`:''}<br>
    ${u.isGen&&u.officer?`장수 <b>${esc(u.officer.name)}</b> · 체력 ${Math.round(u.hp/u.mhp*100)}%<br>`:''}
    병사 <b>${fmt(men)}</b> · 사기 <b style="color:${moraleColor(q.morale)}">${Math.round(q.morale)}</b> (${moraleWord(q.morale)})${q.drill?` · 부대 훈련 ${Math.round(q.drill)}`:''}<br>
    <span class="muted">${CLS_NAME[q.ut.cls]||''} · ${ord}${fx.length?' · '+fx.join('·'):''}</span>
    ${mine?`<br><small class="muted">${u.isGen?'두 번 누르면 이 장수를 조종':'누르면 고르기 · 두 번 누르면 같은 병과 모두'}</small>`:`<br><small class="muted">우리 분대를 고른 뒤 오른쪽 클릭하면 공격</small>`}`;
  const box=$('bt').getBoundingClientRect();el.style.left=Math.min(box.width-250,e.clientX-box.left+16)+'px';el.style.top=Math.max(4,e.clientY-box.top-10)+'px';el.hidden=false;};
UI.battleHelp=()=>{const el=$('bt-help');if(!el)return;if(!el.hidden){el.hidden=true;return;}
  const row=(k,d)=>`<tr><td><kbd>${k}</kbd></td><td>${d}</td></tr>`;
  el.innerHTML=`<h3>⚔ 전장 조작법 <button class="small" onclick="$('bt-help').hidden=true">닫기 (Shift+/)</button></h3><div class="bh-cols">
    <table><caption>분대 고르기·명령</caption>${row('왼쪽 클릭','분대 고르기 (Shift: 더하기 · Ctrl: 같은 병과 모두)')+row('끌기','네모 안의 분대를 모두 고르기')+row('오른쪽 클릭','빈 곳: 그리로 이동만 · 적: 그 적 공격')+row('화살표 · WASD','화면 이동 — 배치 중에도 (장수를 직접 조종하는 동안에는 화살표만 화면 이동, WASD는 장수 걸음)')+row('A 짧게 → 클릭','공격 이동: 누른 곳으로 가며 만나는 적과 싸움 (적을 누르면 그 적을 침) · 오른쪽 클릭 = 취소 · A를 꾹 누르면 화면이 왼쪽으로')+row('F1~F9 (F4 빼고)','장수 카드 순서대로 — 배치 중: 그 장수의 분대 고르기 · 전투 중: 직접 조종')+row('F4','메인 화면으로 (묻고 나감)')+row('일기토 단추','조종 중인 장수가 가까운 적 장수에게 일기토를 청함 (이기면 사기↑ 지면 사기↓, 피하면 피한 쪽 사기↓)')+row('Alt+A · Q','부릴 수 있는 분대 모두 고르기')+row('J','자율 교전 켜기/끄기 — 고른 분대만 (없으면 모두) · 분대 카드의 🤺 단추로 하나씩')+row('Alt+1~5','보병 · 창·방패 · 궁병 · 기병 · 병기(투석기·연노·화차·충차·운제) 모두 (Shift: 더하기)')+row('B · N · ,','전술: 정면 돌파 · 측면 포위 · 유인 후퇴 (고른 분대 2개 이상, 없으면 모두 · 15초마다)')+row('아래 분대 목록','누르면 고르기 · Shift 더하기 · 두 번 = 화면 이동 · 깜빡임 = 사기가 무너지는 분대')+row('Q / Ctrl+A','우리 분대 모두')+row('I','쉬고 있는 분대만 고르기')+row('Ctrl+1~9','고른 분대를 그 번호 부대로 지정 (브라우저가 Ctrl+숫자를 가로채면 Shift+1~9)')+row('1~9','그 부대 다시 고르기 — 두 번 누르면 화면 이동 · 장수 조종 중엔 조종은 그대로 두고 그 부대만 고름')+row('H · R · F · G','정지 · 물러서기 · 불화살 · 격려')+row('V','진영 유지 켜기/끄기 — 고른 진형(횡대·방진·쐐기·산개)의 모양을 움직일 때도 싸울 때도 지킴')+row('M','굳게 버티기 켜기/끄기 — 근접은 앞, 활·쇠뇌는 뒤, 기병은 양 끝에서 버팀. 앞줄에 명령하면 뒷줄이 따라가며 사거리 안의 적을 쏨 · 일부에게만 따로 명령하면 그 분대는 잠시 벗어남')+row('T','마우스가 있는 곳으로 모두 진격 (가는 길의 적과 싸움)')+row('조종 중 오른쪽 클릭','그 장수와 장수 분대만: 빈 곳은 그리로, 적은 공격 (다른 분대도 함께 골랐으면 고른 분대 모두)')+row('Z','모든 분대를 조종 중인 장수 곁으로 모으기')+row('Y · U · O · P','진형 (횡대·방진·쐐기·산개) — 장수 조종 중에 고른 분대가 없으면 우리 분대 모두')+row('오른쪽 끌기','고른 분대들을 그은 선을 따라 나란히 세움 (적 쪽을 봄)')+row('화면 가장자리','확대했을 때 마우스를 대면 그쪽으로 화면 이동')}</table>
    <table><caption>장수 직접 조종</caption>${row('장수 두 번 클릭','그 장수를 조종 (조종 중엔 한 번)')+row('장수 카드 얼굴','그 장수를 조종')+row('0','주먹밥 먹기 — 장수 체력 15% (시장에서 사서 지닌 만큼, 20초마다)')+row('Tab · Shift+Tab','분대 목록 순서대로 다음 · 앞 분대 고르기 (장수가 이끄는 분대면 그 장수를 조종)')+row('C','고른 분대의 장수 조종')+row('WASD · 빈 곳 클릭','장수 움직이기 — 화면은 장수를 따라간다 (A는 짧게 누르면 공격 명령, 길게 누르면 왼쪽으로 걷기). 화면만 옮기려면 화살표나 가운데 버튼 끌기, 다시 WASD로 걸으면 장수에게 돌아온다')+row('A → 적 클릭 · 적 클릭','장수와 장수 분대가 그 적을 쫓아가 싸운다 (병사와 같은 공격). 멈춰 있으면 손 닿는 적과 저절로 싸운다')+row('A → 빈 곳 클릭','가는 길에 만나는 적과 싸우며 그리로 간다')+row('왼쪽 클릭','빈 곳: 장수 이동 (가는 동안 싸우지 않음) · 적: 공격')+row('Shift+클릭','(왕·태수·총대장) 조종 중에도 다른 분대 고르기 → 오른쪽 클릭으로 명령')+row("K · L · ; · '",'조종 중인 장수의 특기 1~4번째')+row('X','분대가 장수를 따라옴 / 멈춤')+row('Esc','조종 풀기')}</table>
    <table><caption>전군·화면</caption>${row('E','총돌격 (재사용 40초)')+row('Z','집결 (재사용 20초)')+row('Space','멈춤 / 다시 (배치 중엔 싸움 시작)')+row('+ / -','빠르기')+row('휠','확대·축소')+row('가운데 끌기 / Alt+끌기','화면 옮기기')+row('미니맵 클릭','그곳으로 화면 이동')}</table></div>
    <p class="small muted">분대 머리표: ⚔ 싸우는 중 · ➜ 이동 · ⛔ 자리 지킴 · 🚩 장수를 따라감 · 🎮 조종 중 · 💨 무너짐 · [5] 묶음 번호</p>`;el.hidden=false;};
document.addEventListener('click',e=>{if(e.target&&e.target.id==='bt-help-btn')UI.battleHelp();});

// ---------- 방랑군 화면 ----------
function wanderHTML(){const N=G.nations[G.player],me=meOf();if(!me)return '';const r=me.location?R(me.location):null;const band=N.band||{};
  const busy=me.status!=='active'||me.marching;const ap=N.ap>0&&!busy;const dis=ap?'':'disabled';
  let h=`<div class="card wander"><h3>🏕 방랑군 <span class="small muted">${esc(G.player)}</span></h3>`;
  if(busy||!selfAct(me)){h+=stuckCardHTML(me);if(busy){h+=`</div>`;return h;}}
  const rp=wRecruitPlan(r),raise=wRaisePlan();
  h+=`<div class="kv"><span>소재지</span><span><b>${esc(r.displayName)}</b> <span class="muted">(${esc(r.owner)} · 인구 ${fmt(r.pop)} · 민심 ${Math.round(r.loyalty)})</span></span><span>병사</span><span>${fmt(troopsSum(band))}명</span><span>명성</span><span><a href="#" onclick="fameDialog();return false">${myFame()} (${fameTier(myFame()).name})</a> <span class="muted small">(높을수록 의병·인재가 잘 모임)</span></span></div>`;
  h+=fold('wd-band',`⚔ 병사 <span class="fold-sum">${fmt(troopsSum(band))}명</span>`,troopsHTML(band,G.player)+(troopsSum(band)?`<button class="small" style="margin-top:4px" onclick="disbandDialog(null)">🏳 병사 해산 (유지비 줄이기)</button>`:''),false);
  const mates=officersOf(G.player);h+=fold('wd-mates',`🧑 함께하는 인물 <span class="fold-sum">${mates.length}명</span>`,`<div class="olist">${mates.map(o=>`<div class="orow clickable" onclick="officerDetail(${o.id})">${portraitHTML(o,30)}<div>${offName(o)}<div class="muted small">${o.role} · 통${o.stats.lead} 무${o.stats.war} 지${o.stats.int} 정${o.stats.pol} 매${o.stats.cha} · 충성 ${Math.round(o.loyalty)}</div></div></div>`).join('')}</div>`,false);
  h+=`<div class="wd-acts"><button class="primary wd-enter" onclick="goVisit()">🏘 ${esc(r.displayName)} 안으로 들어가기</button>
<div class="small muted" style="text-align:center">또는 지도에서 이 고을을 두 번 누르세요 — 안에서 주막·시장·관청·역참을 고릅니다</div></div></div>`;
  if(false)h+=`<div>
    <button ${dis} onclick="wPickMove()">🚶 이웃 고을로 옮기기</button>
    <button ${dis||rp.done?'disabled':''} onclick="wDo(wRecruit)" title="${rp.done?'이 고을에서는 이번 달 이미 모았습니다':'금전 '+rp.cost}">📣 의병 모집 <span class="small muted">약 ${fmt(rp.n)}명 · 금전 <span class="${N.gold<rp.cost?'cost-lack':''}">${fmt(rp.cost)}</span></span></button>
    <button ${dis} onclick="wDo(wSearch)">🔎 인재 탐색 <span class="small muted">재야 ${G.ronin.filter(p=>p.location===r.id).length}명 소문</span></button>
    <button ${dis} onclick="wDo(wWork)">🗡 의뢰 수행 <span class="small muted">도적 토벌 → 금전·식량·명성</span></button>
    <button ${dis} onclick="questDialog(${r.id})">📋 주막 의뢰 <span class="small muted">맹수·산적 퇴치·보물 찾기 등 (${questN(r)}건)</span></button>
    <div class="line"><button class="small" onclick="wDo(()=>wBuyFood(100))" ${N.gold<100?'disabled':''}>🌾 군량 사기 (금전 100 → 식량 400)</button><button class="small" onclick="wDo(()=>wBuyFood(Math.floor(N.gold/2)))" ${N.gold<20?'disabled':''}>반만큼</button></div></div>`;
  const foes=G.officers.filter(o=>o.status==='active'&&o.location===r.id&&o.nation!==G.player&&!o.king&&!o.marching);
  if(false&&foes.length)h+=fold('wd-pers',`🤝 포섭할 수 있는 인물 <span class="fold-sum">${foes.length}명</span>`,`<div class="olist">${foes.map(o=>`<div class="orow" style="justify-content:space-between"><span>${portraitHTML(o,28)} ${esc(o.name)} <span class="small muted">${o.nation} · 충성 ${Math.round(o.loyalty)}</span></span><button class="small" ${dis} onclick="wDo(()=>wPersuade(${o.id}))">포섭 (${Math.round(wPersuadeChance(o)*100)}%)</button></div>`).join('')}</div>`,false);
  h+=`<p class="small" style="margin:6px 0">🚩 거병·반란${realNation(r.owner)&&kingOf(r.owner)?`과 🏯 ${esc(r.owner)}에 합류 청하기`:''}는 <a href="#" onclick="goVisit('office');return false">관청</a>에서 합니다 (형세: <b>${raise.odds>=1.6?'유리':raise.odds>=1?'대등':'불리'}</b>).</p>`;
  {const bu=bandUpkeep(G.player);h+=`<div class="upkeep-box" title="병사가 800명을 넘거나 인물이 5명 이상이면 더 듭니다"><b>매달 유지비</b> 금전 <b class="${bu.gold>N.gold?'cost-lack':''}">${fmt(bu.gold)}</b> · 식량 <b class="${bu.food>N.food?'cost-lack':''}">${fmt(bu.food)}</b><div class="small muted" hidden>병사 ${fmt(bu.men)}명 급료 ${fmt(bu.troopG)}${bu.bigG?` (800명을 넘어 +${fmt(bu.bigG)})`:''} · 인물 ${bu.k}명 금전 ${fmt(bu.offG)}·식량 ${fmt(bu.offF)}${bu.k>4?' (5명째부터 더 듦)':''}</div></div></div>`;}
  return h;}
function wRaiseHTML(r,dis){const N=G.nations[G.player],band=N.band||{},raise=wRaisePlan();
  const odd=raise.odds,ow=odd>=1.6?['유리','#9fd68a']:odd>=1?['대등','#ffd36b']:['불리','#ff8a7a'];let h='';
  h+=`<div class="cmd wd-raise"><h4>${raise.rebel?'✊ 반란':'🚩 거병'}</h4>
    <p class="small">${raise.rebel?`${esc(r.owner)}의 ${esc(r.displayName)}에서 들고일어납니다. 민심이 낮을수록 백성이 합세합니다 (지금 약 ${fmt(raise.join)}명). ${esc(r.owner)}와(과) 원수가 됩니다.`:`주인 없는 ${esc(r.displayName)}에서 깃발을 올립니다. 그곳 호족의 군사와 싸워야 합니다 (뜻있는 이 약 ${fmt(raise.join)}명 합세).`}</p>
    <div class="kv"><span>우리</span><span>${fmt(raise.ours)}명</span><span>수비군</span><span>${fmt(raise.foe)}명${isSiege(r)?' · 성벽 있음':''}</span><span>형세</span><span style="color:${ow[1]}"><b>${ow[0]}</b></span></div>
    <button class="primary" ${dis||troopsSum(band)<100?'disabled':''} onclick="wRaiseUI()">${raise.rebel?'반란을 일으킨다':'깃발을 올린다'} <span class="small">(남은 행동력 모두)</span></button>
    ${troopsSum(band)<100?'<p class="small lack-note">병사가 100명은 있어야 합니다</p>':''}</div>`;
  return h;}
function wanderBind(el){}
function wDo(fn){const res=fn();toast(res.msg,3500);if(res.ok){logMsg(res.msg);actSfx(res.joined?'learn':'ok');}else actSfx('fail');refreshAll();}
function wPickMove(){const me=meOf();const ids=neighborsOf(me.location);UI.pickOnMap({title:'옮겨 갈 이웃 고을',valid:ids,color:'#ffd36b',onPick:id=>{wDo(()=>wMove(id));MV.sel=id;mapFocus(id);refreshAll();}});}
async function wRaiseUI(){const p=wRaisePlan();const ok=await ask(p.rebel?'반란':'거병',`${esc(p.r.displayName)}에서 ${p.rebel?'반란을 일으킵니다':'깃발을 올립니다'}. 우리 약 ${fmt(p.ours)}명 대 수비군 ${fmt(p.foe)}명.<br>남은 행동력을 모두 쓰고, 다음 달로 넘기면 싸움이 벌어집니다. 지면 살아남은 이들과 이웃 고을로 물러납니다.`,[{label:'그만두기',value:false},{label:p.rebel?'✊ 반란!':'🚩 거병!',value:true,cls:'primary'}]);
  if(!ok)return;const res=wRaise();toast(res.msg,4000);actSfx(res.ok?'shout':'fail');refreshAll();}
async function abdicateDialog(){const p=abdicatePlan();if(!p){toast('지금은 떠날 수 없습니다');return;}
  const ok=await ask(p.me.king?'🚶 퇴위':'🚶 하야',`${esc(p.old)}을(를) 떠나 방랑군이 됩니다. ${p.me.king?'왕위는 태자에게, 태자가 없으면 가장 뛰어난 신하에게 넘어갑니다. ':''}다시 나라를 세우려면 의병과 인재를 모아 빈 땅에서 거병하거나 반란을 일으켜야 합니다.
    <div class="kv" style="margin-top:8px"><span>따를 병사</span><span>약 ${fmt(p.troops)}명</span><span>지닐 재물</span><span>금전 ${fmt(p.gold)} · 식량 ${fmt(p.food)}</span><span>따를 수도 있는 인물</span><span>${p.mates.length?p.mates.map(o=>esc(o.name)).join(', '):'없음 (나와 친한 인물이 같은 고을에 있어야 함)'}</span></div>
    <p class="small lack-note">되돌릴 수 없습니다. ${esc(p.old)}은(는) 이제 컴퓨터가 다스립니다.</p>`,[{label:'머무르기',value:false},{label:p.me.king?'🚶 퇴위한다':'🚶 하야한다',value:true,cls:'primary'}]);
  if(!ok)return;const res=walkAway();toast(res.msg,4000);if(res.ok){logMsg(res.msg,'big');enterStrategy();}refreshAll();}
async function foundDialog(){const pf=G.pendingFound;G.pendingFound=null;if(!pf||!G.nations[pf.nation])return;const t=R(pf.region),def=rebelName(t);
  const name=await new Promise(res=>modal(`<h2>🏯 나라를 세우다</h2><p>${esc(t.displayName)}을(를) 차지했습니다! 새 나라의 이름을 정하세요. 이제 왕이 되어 내정·외교·출정을 모두 정합니다.</p>
    <div class="line"><input id="fd-name" value="${esc(def)}" maxlength="10" style="width:180px"><button class="primary" id="fd-ok">이 이름으로</button></div><p class="small muted">비워 두면 「${esc(def)}」</p>`,box=>{box.querySelector('#fd-ok').onclick=()=>{const v=box.querySelector('#fd-name').value.trim()||def;closeModal();res(v);};}));
  const old=pf.nation;if(!renameNation(old,name))toast('그 이름은 쓸 수 없어 원래 이름을 씁니다');
  logMsg(`새 나라 「${G.player}」이(가) 섰다. ${meOf().name}이(가) 왕이 되었다.`,'big');refillAP(G.player);MV.sel=pf.region;refreshAll();}

// ---------- 잠입 화면 (고른 고을 칸 안) ----------
function infilHTML(id){if(!G||R(id).owner===G.player)return '';const inf=infilOf(),r=R(id),N=G.nations[G.player],me=meOf();
  if(inf&&inf.r===id){const risk=infilRisk(r,inf);
    return `<div class="intel infil-in"><b>🥷 ${esc(r.displayName)} 성안에 잠입해 있다</b> <span class="small">발각 위험 <b style="color:${risk>.35?'#ff8a7a':risk>.18?'#ffd36b':'#9fd68a'}">${Math.round(risk*100)}%</b> · 치안 ${Math.round(r.order)} · 민심 ${Math.round(r.loyalty)}</span>
      <div class="small muted" style="margin-top:4px">🏘 고을에 손쓰기</div><div class="infil-acts">${Object.entries(INFIL_ACTS).filter(([k])=>k!=='discord').map(([k,a])=>`<button class="small" ${N.ap<=0?'disabled':''} title="${a.desc}" onclick="infilDo('${k}')">${a.icon} ${a.name}</button>`).join('')}</div>
      ${(()=>{const ps=infilPeople(r);return `<div class="small muted" style="margin-top:6px">👤 성안의 인물 ${ps.length}명 — 몰래 만나 이간·꼬드기기·암살</div>${ps.length?`<div class="infil-people">${ps.map(o=>`<div class="ip-row"><span class="ip-who">${portraitHTML(o,30)}<span><b>${esc(o.name)}</b>${o.king?' <span class="tag">왕</span>':o.id===r.governor?' <span class="tag">태수</span>':''}<br><small class="muted">${o.role} · 무${ST(o,'war')} · 충성 ${Math.round(o.loyalty)}${o.traitorTo===G.player?' · <b style="color:#9fd68a">내통 중</b>':''}</small></span></span><span class="ip-acts">${Object.entries(INFIL_MEET).map(([k,a])=>{const c=infilMeetChance(k,o),no=k==='sway'&&(o.king||o.traitorTo===G.player&&o.id===r.governor);return `<button class="small${k==='kill'?' danger':''}" ${N.ap<=0||no?'disabled':''} title="${a.desc}" onclick="infilMeetDo('${k}',${o.id})">${a.icon} ${a.name}${k==='discord'?'':` ${Math.round(c*100)}%`}</button>`;}).join('')}</span></div>`).join('')}</div>`:'<div class="small muted">만날 만한 인물이 없다.</div>'}`;})()}
      ${typeof infilCapHTML==='function'?infilCapHTML(r):''}<div class="infil-acts" style="margin-top:6px"><button class="small" onclick="infilDo('leave')">🚪 빠져나오기</button></div>
      <div class="small muted">빠져나올 때까지 이곳에 머뭅니다. 일할수록 발각 위험이 오르고, 달이 바뀌면 조금 가라앉습니다.</div></div>`;}
  const can=infilTargets().includes(id),p=can?infilPlan(r):null;
  return `<div class="intel infil infil-mini"><b>🕵 잠입 · 계략</b>${p?` <span class="small muted">치안 <b>${p.order}</b> (${p.word})</span>`:''}<button class="small primary" onclick="infilMenu(${id})">🕵 잠입·계략 고르기 ▸</button></div>`;}
/* 잠입·계략 고르기 창: 몰래 숨어들기 · 쳐부수고 들어가기 · 사람을 보내는 계략 */
function infilMenu(id){const r=R(id),N=G.nations[G.player],me=meOf(),can=infilTargets().includes(id),p=can?infilPlan(r):null,dis=!can||N.ap<=0||me.injured>0;
  const why=!can?'내가 있는 고을과 그 이웃 고을에만 직접 숨어들 수 있습니다':N.ap<=0?'행동력이 없습니다':me.injured>0?'다쳐서 움직일 수 없습니다':'';
  const card=(k,ic,t,pct,desc,off)=>`<button class="ifm-card" data-k="${k}" ${off?'disabled':''}><span class="ifm-ic">${ic}</span><span><b>${t}${pct!=null?` <em>${Math.round(pct*100)}%</em>`:''}</b><small>${desc}</small></span></button>`;
  modal(`<h2>🕵 ${esc(r.displayName)} — 잠입·계략</h2><p class="small muted">${esc(r.owner)} 땅${p?` · 치안 ${p.order} (${p.word})`:''} · 남은 행동력 ${N.ap}</p>
    <div class="ifm-sec">🥷 직접 숨어들기 <small class="muted">— 실패하면 다치거나 붙잡힐 수 있습니다.</small></div>
    ${card('sneak','🌙','몰래 숨어들기',p?p.sneak:null,'치안이 높을수록 어렵습니다.',dis)}
    ${card('fight','⚔',p&&p.guard?`${esc(p.guard.name)}(무력 ${p.guard.stats.war})을(를) 쓰러뜨리고 들어가기`:p?`파수꾼 ${fmt(p.sentries)}명을 뚫고 들어가기`:'쳐부수고 들어가기',p?p.fight:null,p&&p.guard?'지키는 장수와 맞붙습니다.':'파수꾼과 싸웁니다.',dis)}
    ${why?`<p class="small" style="color:#ffb08a">⚠ ${why}</p>`:''}
    <div class="ifm-sec">📨 사람을 보내서 <small class="muted">— 덜 먹히지만 안전합니다.</small></div>
    ${card('plot','🕵','계략 보내기',null,'첩보·내통·인재 빼 오기·구출을 맡깁니다.',false)}${typeof ourCaptivesAt==='function'&&ourCaptivesAt(id).length?`<p class="small" style="color:#ffd36b">⛓ 이 고을에 우리 사람 ${ourCaptivesAt(id).map(o=>esc(o.name)).join('·')}이(가) 갇혀 있습니다 — 숨어들어 직접 구하거나, 계략으로 맡기세요.</p>`:''}
    <div class="modal-btns"><button onclick="closeModal()">닫기</button></div>`,box=>box.querySelectorAll('.ifm-card').forEach(b=>b.onclick=()=>{const k=b.dataset.k;closeModal();if(k==='plot')plotDialog(id);else infilGo(id,k);}));}
function infilGo(id,mode){const res=infiltrate(id,mode);toast(res.msg,4000);logMsg(res.msg,res.caught?'war':'');actSfx(res.ok?(mode==='fight'?'shout':'plot'):'fail');refreshAll();}
function infilMeetDo(k,oid){const o=OFF(oid);const go=()=>{const res=infilMeet(k,oid);logMsg(res.msg,res.caught?'war':k==='kill'&&res.ok?'big':'');actSfx(res.caught?'fail':k==='kill'?'shout':'plot');if(res.assassination)return assassinEventResult({...res.assassination,msg:res.msg});toast(res.msg,4500);refreshAll();};
  if(k==='kill'){ask('🔪 암살',`${personalEventArt('assassinationAttempt')}<p><b>${esc(o.name)}</b>을(를) 노립니다. 성공할 듯 <b>${Math.round(infilMeetChance('kill',o)*100)}%</b>.</p><p class="small muted">성공하면 죽이거나 크게 다치게 하고, ${esc(o.nation)}과(와)의 사이가 크게 나빠집니다 (관계 −25). 실패하면 맞서 싸우다 다치거나 붙잡히기 쉽습니다.</p>`,[{label:'그만두기',value:0},{label:'🔪 노린다',value:1,cls:'danger'}]).then(v=>{if(v)go();});return;}
  go();}
function infilDo(k){const res=k==='leave'?infilLeave():infilAct(k);toast(res.msg,4000);logMsg(res.msg,res.caught?'war':'');actSfx(res.caught?'fail':k==='arson'?'shout':'plot');refreshAll();}

// ---------- 새 인물·가상 인물의 능력치·특기 직접 정하기 ----------
const CUSTOM_POOL=340,CUST_MIN=25,CUST_MAX=95,CUST_SK=2,STATS5=['lead','war','int','pol','cha'];
const CUSTOM_PRESETS={even:{name:'⚖ 고르게',st:{lead:68,war:68,int:68,pol:68,cha:68}},war:{name:'⚔ 무장형',st:{lead:82,war:92,int:48,pol:45,cha:73}},
  wit:{name:'📜 지장형',st:{lead:62,war:40,int:93,pol:75,cha:70}},gov:{name:'🌾 내정형',st:{lead:55,war:38,int:75,pol:93,cha:79}},lord:{name:'👑 제왕형',st:{lead:78,war:60,int:62,pol:65,cha:75}}};
// for: 고친 가상 인물의 이름 (새 인물이면 null). 가상 인물은 본래 능력 합이 340보다 크면 그만큼을 쓸 수 있다
function custNew(forName,stats,skills,age,p){if(!forName&&!UI.opt.sex)UI.opt.sex='m';const st=stats?{...stats}:{...CUSTOM_PRESETS.even.st};const sum=STATS5.reduce((a,s)=>a+st[s],0);
  return {on:true,for:forName||null,pool:Math.max(CUSTOM_POOL,sum),stats:st,skills:(skills||[]).slice(0,CUST_SK),age:age||24,fem:p?!!p.fem:UI.opt.sex==='f',persona:p?personaOf(p):null,face:null,name:p?p.shown:''};}
// 직접 정하는 인물의 겉모습: 성별·이름·나이·성격·초상화
const custNation=()=>NATIONS[UI.opt.nation]?UI.opt.nation:'백제',custKing=c=>!c.for&&!UI.opt.wander&&$('role').value==='king';
function custWho(c){const p=c.for&&UI._pv&&UI._pv.list.find(x=>x.name===c.for),role=$('role').value;/* 직책을 바꾸면 고른 얼굴도 그 직책 차림으로 */if(c.face&&c.face.p!=null&&!custKing(c)){const wt=p?p.role==='책사':role==='strategist';if(proWit(c.face.p)!==wt)c.face.p^=4;}return {...(p||{role:role==='strategist'?'책사':'장군'}),name:c.for||'새 인물',shown:c.name||c.for,fem:c.fem,age:c.age,stats:c.stats,skills:c.skills,persona:c.persona||undefined,face:c.face,nation:custNation(),king:custKing(c),sprite:p?p.sprite:'x',famNew:!!p&&(!!p.fem!==!!c.fem||p.age!==c.age)};}
const custNameNew=fem=>{try{return fem?femName(custNation()):genName(custNation());}catch(e){return '';}};
function custIdHTML(c){const w=custWho(c),P=c.persona&&PERSONA[c.persona],pm=P&&personaMates(c.persona);
  return `<div class="cust-id"><div class="ci-top"><span class="ci-pv">${portraitHTML(w,92)}</span><div class="ci-f">
      <div class="ci-row"><b>성별</b><span class="ci-seg"><button type="button" class="small${c.fem?'':' on'}" data-csex="m">♂ 남자</button><button type="button" class="small${c.fem?' on':''}" data-csex="f">♀ 여자</button></span></div>
      <div class="ci-row"><b>이름</b><input id="cust-name" maxlength="10" value="${esc(c.for?c.name:$('king-name').value)}" placeholder="${custKing(c)?'비워 두면 본래 왕 이름':'비워 두면 자동'}"><button type="button" class="small" id="cust-nm" title="어울리는 이름을 뽑습니다">🎲</button></div>
      <div class="ci-row"><b>나이</b><input type="range" min="16" max="65" value="${c.age}" id="cust-age"><b class="cr-v" id="cust-age-v">${c.age}세</b></div></div></div>
    <div class="ci-h"><b>성격</b> <span class="small muted">${P?esc(P.d):'자동 — 이름과 능력치에 따라 정해집니다'}</span></div>
    <div class="ci-ps"><button type="button" class="small${P?'':' on'}" data-cps="">자동</button>${Object.entries(PERSONA).map(([k,v])=>`<button type="button" class="small${c.persona===k?' on':''}" data-cps="${k}" title="${esc(v.d)}">${typeof uic==='function'?uic('ps_'+k):''}${v.n}</button>`).join('')}</div>
    ${pm?`<div class="small ci-mate"><span class="g">잘 통함 ${pm.g.join('·')||'없음'}</span> <span class="r">안 맞음 ${pm.b.join('·')||'없음'}</span></div>`:''}
    <div id="cust-faces">${custFacesHTML(c)}</div></div>`;}
// 초상화: 고른 성별·나이·직책에 맞는 것만 보인다. 우리 나라 풍이 먼저
const FACE_WORD={m:[['젊은이','무인','귀족'],['상인','무관','문관'],['어른','노장','학자']],f:[['처자','상인','귀족'],['아낙','장인','귀족'],['어른','장인','귀족']]};
function custFacesHTML(c){const w=custWho(c),own=FACE_C[faceCulture({nation:custNation(),sprite:null})]||0,cs=[own,...[0,1,2].filter(x=>x!==own)],cn=Object.keys(FACE_C),bi=c.age<36?0:c.age<60?1:2,fc=c.face,wits=custKing(c)?[false,true]:[c.for?w.role==='책사':$('role').value==='strategist'],ps=c.persona;
  const pic=(v,face,on,lab,ti,mt)=>`<button type="button" class="ci-face${on?' on':''}${mt?' mt':''}" data-cfc="${v}" title="${ti}">${portraitHTML({...w,king:false,face},64)}<small>${lab}</small></button>`;
  const set=k=>wits.flatMap(wt=>proSet(k,wt,!!c.fem)).map(p=>{const q=FACE_PRO[p],on=!!fc&&fc.p!=null&&((fc.p&~2)|(c.fem?2:0))===p;return pic('p'+p,{p,f:on?fc.f:0},on,q[0],`${cn[k]} ${proWit(p)?'책사':'장군'} · ${q[0]} · ${PERSONA[q[1]].n}`,ps===q[1]);}).join('')
    +[0,1,2].map(i=>{const on=!!fc&&fc.p==null&&fc.c===k&&fc.i===i;return pic(k+':'+i,{c:k,i,f:on?fc.f:0},on,FACE_WORD[c.fem?'f':'m'][bi][i],`${cn[k]} 풍 평상복`);}).join('');
  const far=!!fc&&(fc.p!=null?Math.floor(fc.p/24):fc.c)!==own;
  return `<div class="ci-h"><b>초상화</b> <span class="small muted">${['젊은','중년','노년'][bi]} ${c.fem?'여자':'남자'}만 보입니다 · 나이가 들면 그림도 함께 나이 듭니다${ps?' · ★ 고른 성격에 어울림':''}</span>${fc?`<button type="button" class="small" id="cust-flip">↔ 좌우 바꾸기</button>`:''}</div>
    <div class="ci-faces"><button type="button" class="ci-face auto${fc?'':' on'}" data-cfc=""><span>자동</span></button>${set(own)}</div><details class="ci-far"${far||UI.custFar?' open':''}><summary>다른 나라 풍 보기</summary>${cs.slice(1).map(k=>`<div class="small muted">${cn[k]} 풍</div><div class="ci-faces">${set(k)}</div>`).join('')}</details>`;}
function custSync(c){if(!c.for)return;const w=custWho(c),b=$('btn-start'),g=$('ro-pick'),d=document.querySelector('.ro-side .ro-det'),nm=c.name||c.for;if(b)b.textContent=wRo(nm)+' 시작';if(g)g.textContent='▶ '+wRo(nm)+' 시작';$('king-name').placeholder=nm;if(d)d.outerHTML=rosterDetail(w);}
function custIdBind(box,c,re){const nm=box.querySelector('#cust-name'),put=v=>{if(c.for)c.name=v.trim();else $('king-name').value=v.trim();};
  box.querySelectorAll('[data-csex]').forEach(b=>b.onclick=()=>{const f=b.dataset.csex==='f';if(f===!!c.fem)return;c.fem=f;if(c.for){const p=custPrev(c);c.name=p&&!!p.fem===f?p.shown:custNameNew(f);}else{UI.opt.sex=f?'f':'m';const s=$('my-sex');if(s)s.value=UI.opt.sex;}re();});
  nm.oninput=()=>{put(nm.value);custSync(c);};$('king-name').oninput=()=>{const x=$('cust-name');if(x&&UI.opt.custom&&!UI.opt.custom.for)x.value=$('king-name').value;};box.querySelector('#cust-nm').onclick=()=>{put(custNameNew(c.fem));re();};
  const ag=box.querySelector('#cust-age');ag.oninput=()=>{const z=a=>a<36?0:a<60?1:2,o=z(c.age);c.age=+ag.value;box.querySelector('#cust-age-v').textContent=c.age+'세';/* 나이대가 바뀌면 초상화 목록도 바로 바꾼다 */if(z(c.age)!==o){box.querySelector('#cust-faces').innerHTML=custFacesHTML(c);box.querySelector('.ci-pv').innerHTML=portraitHTML(custWho(c),92);custFaceBind(box,c,re);}};ag.onchange=re;
  box.querySelectorAll('[data-cps]').forEach(b=>b.onclick=()=>{c.persona=b.dataset.cps||null;re();});
  custFaceBind(box,c,re);}
function custFaceBind(box,c,re){const fd=box.querySelector('.ci-far');if(fd)fd.ontoggle=()=>UI.custFar=fd.open;
  box.querySelectorAll('[data-cfc]').forEach(b=>b.onclick=()=>{const v=b.dataset.cfc;if(!v)c.face=null;else if(v[0]==='p')c.face={p:+v.slice(1),f:c.face&&c.face.p===+v.slice(1)?c.face.f:0};else{const [k,i]=v.split(':').map(Number);c.face={c:k,i,f:c.face&&c.face.c===k&&c.face.i===i?c.face.f:0};}re();});
  const fl=box.querySelector('#cust-flip');if(fl)fl.onclick=()=>{c.face={...c.face,f:c.face.f?0:1};re();};}
const custPrev=c=>c.for&&UI._pv&&UI._pv.list.find(x=>x.name===c.for);
const custFor=name=>{const c=UI.opt.custom;return !!(c&&c.on&&(c.for||null)===(name||null));};
function custRender(box){const c=UI.opt.custom;if(!c)return;const used=STATS5.reduce((a,s)=>a+c.stats[s],0),left=c.pool-used;
  const skBtn=([k,s])=>`<button class="skill-tag ${s.kind}${s.active?' act t-'+s.type:''}${c.skills.includes(k)?' on':''}" data-csk="${k}" title="${esc(s.desc)}">${s.icon} ${s.name}</button>`;
  box.innerHTML=`<div class="cust"><div class="cust-head"><b>✍ 직접 정하기</b><span class="cust-left">남은 점수 <b>${left}</b> / ${c.pool}</span></div>${custIdHTML(c)}
    <div class="cust-pre">${Object.entries(CUSTOM_PRESETS).map(([k,v])=>`<button class="small${c.type===k?' on':''}" data-cpre="${k}" title="능력치를 이 유형으로 맞추고, 유형에 맞는 특기 ${CUST_SK}개를 무작위로 붙입니다">${v.name}</button>`).join('')}<span class="small muted">유형을 누르면 능력치와 그 유형에 맞는 특기가 정해집니다</span></div>
    <div class="cust-l">${STATS5.map(s=>`<div class="cust-row"><span class="cr-n">${STAT_NAMES[s]}</span><button class="small" data-cst="${s}" data-d="-5">−5</button><button class="small" data-cst="${s}" data-d="-1">−</button><input class="cr-in" type="number" min="${CUST_MIN}" max="${CUST_MAX}" value="${c.stats[s]}" data-cin="${s}" title="눌러서 숫자를 바로 쳐 넣을 수 있습니다"><button class="small" data-cst="${s}" data-d="1">＋</button><button class="small" data-cst="${s}" data-d="5">＋5</button><span class="cust-bar"><i data-cbar="${s}" style="width:${c.stats[s]}%"></i></span></div>`).join('')}</div>
    <div class="cust-r"><div class="cust-sk-h"><b>특기</b> <span class="small muted">${CUST_SK}개까지 고르세요 (${c.skills.length}/${CUST_SK}) · 마우스를 올리면 설명</span> <button class="small" id="cust-reroll" title="지금 유형에 맞는 특기를 다시 뽑습니다">🎲 ${c.type&&CUSTOM_PRESETS[c.type]?CUSTOM_PRESETS[c.type].name.replace(/^\S+ /,''):'무작위'} 특기 다시 뽑기</button></div>
    <div class="small cust-grow">📈 처음엔 ${CUST_SK}개지만, 능력마다 <b>Lv ${LV_SKILL.join('·')}</b>에 그 능력의 특기를 하나씩 더 배우고(셋 가운데 고름), 싸움을 치르다 <b>실전에서 깨우치기</b>도 합니다 — 최대 ${SKILL_MAX}개.</div>
    <div class="small muted">전투</div><div class="cust-sk">${Object.entries(SKILLS).filter(([k,s])=>s.kind==='battle').map(skBtn).join('')}</div>
    <div class="small muted">내정</div><div class="cust-sk">${Object.entries(SKILLS).filter(([k,s])=>s.kind==='civil').map(skBtn).join('')}</div>
    <p class="small muted">능력치 ${CUST_MIN}~${CUST_MAX}. 단추를 누르고 있으면 계속 오르내리고, 숫자 칸을 눌러 바로 칠 수도 있습니다. 점수를 다 쓰지 않아도 됩니다.</p></div></div>`;
  const re=()=>{custRender(box);sfx('click');};
  box.querySelectorAll('[data-cpre]').forEach(b=>b.onclick=()=>{const t=b.dataset.cpre;c.stats={...CUSTOM_PRESETS[t].st};c.type=t;c.skills=custRollSkills(t,CUST_SK);re();});
  {const rr=box.querySelector('#cust-reroll');if(rr)rr.onclick=()=>{c.skills=custRollSkills(c.type||'even',CUST_SK);re();};}
  // 능력치 바꾸기: 다시 그리지 않고 그 자리만 고친다 (누르고 있는 동안 계속 바뀌도록)
  const setSt=(s,v)=>{const others=STATS5.reduce((a,k)=>a+(k===s?0:c.stats[k]),0);v=Math.round(+v);if(!isFinite(v))v=c.stats[s];
    v=Math.max(CUST_MIN,Math.min(CUST_MAX,v,c.pool-others));const ch=v!==c.stats[s];c.stats[s]=v;
    const inp=box.querySelector('[data-cin="'+s+'"]');if(inp&&document.activeElement!==inp)inp.value=v;const bar=box.querySelector('[data-cbar="'+s+'"]');if(bar)bar.style.width=v+'%';
    const l=box.querySelector('.cust-left b');if(l)l.textContent=c.pool-STATS5.reduce((a,k)=>a+c.stats[k],0);return ch;};
  box.querySelectorAll('[data-cst]').forEach(b=>{const s=b.dataset.cst,dl=+b.dataset.d;let t1=0,t2=0;
    const step=()=>{if(setSt(s,c.stats[s]+dl))sfx('click');};
    const stop=()=>{clearTimeout(t1);clearInterval(t2);t1=t2=0;};
    b.onpointerdown=e=>{e.preventDefault();step();stop();t1=setTimeout(()=>{t2=setInterval(step,Math.abs(dl)>1?110:55);},380);};
    b.onpointerup=b.onpointerleave=b.onpointercancel=stop;b.onclick=e=>e.preventDefault();});
  box.querySelectorAll('[data-cin]').forEach(inp=>{const s=inp.dataset.cin;inp.onfocus=()=>inp.select();
    inp.oninput=()=>{if(inp.value!=='')setSt(s,inp.value);};
    inp.onchange=inp.onblur=()=>{setSt(s,inp.value===''?c.stats[s]:inp.value);inp.value=c.stats[s];};
    inp.onkeydown=e=>{if(e.key==='Enter'){inp.blur();}else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();setSt(s,c.stats[s]+(e.key==='ArrowUp'?1:-1)*(e.shiftKey?5:1));inp.value=c.stats[s];}};});
  box.querySelectorAll('[data-csk]').forEach(b=>b.onclick=()=>{const k=b.dataset.csk;if(c.skills.includes(k))c.skills=c.skills.filter(x=>x!==k);else if(c.skills.length<CUST_SK)c.skills.push(k);else{c.skills.shift();c.skills.push(k);}re();});
  custIdBind(box,c,re);custSync(c);}

// ---------- 시설 명령 접기 ----------
// 처음엔 명령 이름(과 비용)만 한 줄씩 보이고, 누르면 그 명령만 펼쳐져 자세한 내용과 실행 칸이 나온다. 펼친 명령은 기억한다
function scrollParent(el){for(let e=el&&el.parentElement;e;e=e.parentElement){const s=getComputedStyle(e).overflowY;if((s==='auto'||s==='scroll')&&e.scrollHeight>e.clientHeight)return e;}return null;}
// 시설 명령 묶음: 비슷한 명령을 단추 하나로 묶고, 창 위쪽 탭으로 오간다 [명령 이름, 탭에 쓰는 이름]
const CMD_GROUPS={inn:[
  {n:'인재',ic:'findTalent2',m:[[/^인재 (탐색|찾기)/,'인재 탐색'],[/등용/,'재야 인물 등용'],[/^포섭/,'포섭']]},
  {n:'연회·교류',ic:'tavernFeast',m:[[/^연회/,'연회 개최'],[/주막 술자리/,'술자리 초청'],[/^술 사기/,'술 사기'],[/한턱/,'백성 접대'],[/친분/,'친분 쌓기']]},
  {n:'인연',ic:'famInnMate',m:[[/술자리 인연/,'주막에서 인연 맺기']]},
  {n:'의뢰·정보',ic:'tavernQuest',m:[[/주막 의뢰/,'주막 의뢰'],[/재야 인물 소문/,'인재 소문'],[/소문/,'떠도는 소문']]},
  {n:'병사 모집',ic:'conscription',m:[[/^의병 모집/,'의병 모집'],[/^정규군 모집/,'정규군 모집']]}]};
const GRP_CNT=/^(재야 인물 등용|주막 의뢰|친분 쌓기|포섭)$/;
function cmdGroup(pid,cmds,idx,nameNode){const GS=UI._cmdGS=(CMD_GROUPS[pid]||[]).map(g=>({...g,L:cmds.map(c=>{const i=g.m.findIndex(x=>x[0].test(cmdName(c.dataset.key)));if(i<0)return null;const t=g.m[i][1],q=GRP_CNT.test(t)&&/(\d+)(명|건)/.exec((c.querySelector('h4 .small')||{}).textContent||'');return {c,k:c.dataset.key,t,i,cnt:q&&+q[1]?q[0]:''};}).filter(Boolean).sort((a,b)=>a.i-b.i)})).filter(g=>g.L.length);
  const made=[];for(const g of GS){const b=document.createElement('button');b.className='cmd-chip';b._ks=g.L.map(x=>x.k);b.dataset.k=b._ks.join('|');b.innerHTML=`<b>${uic(g.ic)} ${g.n}</b><small>${g.L.map(x=>esc(x.t)+(x.cnt?` <em>${x.cnt}</em>`:'')).join(' · ')}</small>`;
    b.onclick=()=>{const last=(UI.grpLast||{})[pid+g.n];cmdTab(pid,g.L.some(x=>x.k===last)?last:g.L[0].k);};made.push(b);
    for(const x of g.L){const o=[...idx.children].find(q=>q.dataset.k===x.k&&!q._ks);if(o)o.remove();const nn=nameNode(x.c);if(nn)nn.nodeValue=' '+x.t+' ';}}
  idx.prepend(...made);}
function cmdTab(pid,k){UI.openCmd[pid]=k;UI._popUse=null;renderPlace();sfx('click');}
// 묶음 안의 명령을 이름으로 연다 (예: 등용 칸에서 「친분 쌓기」로)
function cmdGo(pid,t){for(const g of UI._cmdGS||[])for(const x of g.L)if(x.t===t)return cmdTab(pid,x.k);toast('지금은 할 수 없습니다');}
function cmdAccordion(pp,pid){UI.openCmd=UI.openCmd||{};const old=$('cmd-pop');if(old)old.remove();
  const cmds=[...pp.children].filter(e=>e.classList.contains('cmd'));if(!cmds.length)return;
  const nameNode=c=>{const h=c.querySelector('h4');return h?[...h.childNodes].find(n=>n.nodeType===3&&n.nodeValue.trim()):null;},keyOf=(c,i)=>{const n=nameNode(c);return n?n.nodeValue.trim():'c'+i;};
  // 명령 이름만 단추로 늘어놓는다 (비용은 작게)
  const idx=document.createElement('div');idx.className='cmd-index';pp.insertBefore(idx,cmds[0]);
  cmds.forEach((c,i)=>{const h=c.querySelector('h4');const k=keyOf(c,i);c.dataset.key=k;c.hidden=true;
    const sub=h&&h.querySelector('.small');if(sub&&!sub.querySelector('.cst'))sub.innerHTML=costMark(sub.innerHTML);const b=document.createElement('button');b.className='cmd-chip';
    {const nn=nameNode(c),im=nn&&h.querySelector(':scope > img'),ic=im?im.outerHTML:cmdIcon(k);if(ic&&!im&&nn){nn.nodeValue=' '+cmdName(nn.nodeValue)+' ';h.insertAdjacentHTML('afterbegin',ic);}b.dataset.k=k;b.innerHTML=`<b>${ic?ic+' '+esc(cmdName(k)):esc(k)}</b>${sub?`<small>${sub.innerHTML}</small>`:''}`;}if(c.classList.contains('lacking'))b.classList.add('lacking');
    b.onclick=()=>{UI.openCmd[pid]=k;UI._popUse=null;renderPlace();sfx('click');};idx.appendChild(b);});
  idx.insertAdjacentHTML('afterend','<p class="small muted cmd-hint">명령을 누르면 자세한 내용과 실행 창이 열립니다.</p>');
  {const dl=typeof delegListHTML==='function'?delegListHTML(UI.region):'';if(dl)idx.insertAdjacentHTML('beforebegin',dl);}
  cmdGroup(pid,cmds,idx,nameNode);
  if(UI.openCmd[pid])cmdPopShow(pp,pid);}
// 고른 명령을 화면 가운데 큰 창으로 (다시 그려도 열린 채로 내용만 새로 고친다)
function cmdPopShow(pp,pid){const k=UI.openCmd[pid];const c=[...pp.querySelectorAll('.cmd')].find(x=>x.dataset.key===k);let pop=$('cmd-pop');
  if(!c){if(pop)pop.remove();UI.openCmd[pid]=null;return;}
  // 명령을 실행한 뒤 이 고을에 더 일할 사람이 없으면 창을 저절로 닫는다 (처음부터 없었으면 까닭을 보여 준다)
  {const me=meOf(),id=pid+'|'+k,use=!c.querySelector('.no-off')&&(!!c.querySelector('select[id^="off-"]')||!usesAP(G.player)||!!me&&(me.ap||0)>0),was=UI._popUse;if(was&&was.id===id&&was.use&&!use){if(pop)pop.remove();UI.openCmd[pid]=null;UI._popUse=null;return;}UI._popUse={id,use};}
  if(!pop){pop=document.createElement('div');pop.id='cmd-pop';pop.className='cmd-pop';document.body.appendChild(pop);pop.onpointerdown=e=>{pop._bgDown=e.target===pop;};pop.onclick=e=>{if(e.target===pop&&pop._bgDown)cmdPopClose();pop._bgDown=false;};}// 바깥(어두운 곳)을 눌렀다 뗐을 때만 닫는다 — 입력 칸에서 끌다가 바깥에서 떼면 닫히지 않게
  pop.innerHTML=`<div class="cmd-pop-box"><button class="cmd-pop-x" onclick="cmdPopClose()">✕</button><div class="cmd-pop-body"></div></div>`;
  c.hidden=false;pop.querySelector('.cmd-pop-body').appendChild(c);
  // 살림 띠: 이 명령을 하면 금전·식량이 몇 달 버틸지 (주의 노랑 · 위험 빨강)
  {const st=document.createElement('div');st.className='cmd-budget';c.insertBefore(st,c.children[1]||null);const rf=()=>{st.innerHTML=cmdBudgetHTML(c);};rf();
    c.querySelectorAll('input,select').forEach(x=>{x.addEventListener('input',rf);x.addEventListener('change',rf);});c.querySelectorAll('[data-rcn],[data-wq],[data-ws],.focus-pick button,[data-fo]').forEach(x=>x.addEventListener('click',()=>setTimeout(rf,0)));}
  pp.querySelectorAll('.cmd-chip').forEach(b=>b.classList.toggle('on',b._ks?b._ks.includes(k):b.dataset.k===k));
  const g=(UI._cmdGS||[]).find(g=>g.L.some(x=>x.c===c));if(g){(UI.grpLast=UI.grpLast||{})[pid+g.n]=k;if(g.L.length>1){const t=document.createElement('div');t.className='cp-tabs';t.innerHTML=g.L.map((x,i)=>`<button data-cpt="${i}" class="${x.k===k?'on':''}">${esc(x.t)}${x.cnt?` <em>${x.cnt}</em>`:''}</button>`).join('');t.querySelectorAll('[data-cpt]').forEach(b=>b.onclick=()=>cmdTab(pid,g.L[+b.dataset.cpt].k));pop.querySelector('.cmd-pop-body').prepend(t);}}}
// 명령이 쓰는 금전·식량(cg·cf)과 늘어나는 매달 유지비(ug·uf)를 어림해 실행 뒤 살림을 보여 준다
// 징병 기본 인원: 창고 금전으로 낼 수 있고, 행동력이 닿고, 뽑은 뒤 급료·군량 때문에 다음 달이 모자라지 않는 가장 큰 수 (cap 이하, 10명 단위)
// 이미 모자란 살림이면 그쪽은 따지지 않고 금전·행동력만 맞춘다. 하나도 못 뽑으면 0
function fitRecruitN(r,k,cap,lvSkill){const N=G.nations[G.player];if(!k||!UT[k])return 0;const b=budgetOf(G.player),mx=Math.min(cap,maxRecruit(r));
  // 살림 단계: 2 = 다음 달 모자람(🚨), 1 = 석 달 안에 바닥(⚠) — 먼저 ⚠도 안 뜨는 수를 찾고, 없으면 🚨만 피한다
  const lvOf=(have,net,cost,up)=>{const after=have-cost,n2=net-up;if(after<0||(n2<0&&after+n2<0))return 2;return n2<0&&after/-n2<3?1:0;};
  const gold=Math.floor(purseHave(r,'recruit')),food=r.food||0,g0=lvOf(gold,b.netG,0,0),f0=lvOf(food,b.netF,0,0);
  const find=lim=>{for(let n=Math.floor(mx/10)*10;n>=10;n-=10){const cost=Math.round(UT[k].cost*n/100*(lvSkill?.75:1));if(cost>gold||recruitAP(n,lvSkill)>N.ap)continue;
    if(lvOf(gold,b.netG,cost,upkeep({[k]:n}))>Math.max(g0,lim-1))continue;if(lvOf(food,b.netF,0,foodUse({[k]:n}))>Math.max(f0,lim-1))continue;return n;}return 0;};
  const p1=find(1),p2=find(2);return p1>=Math.min(100,p2)?p1:p2;}
function cmdCostOf(c){const N=G.nations[G.player];let cg=+c.dataset.cg||0,cf=+c.dataset.cf||0,ug=0,uf=0;const v=id=>{const e=c.querySelector('#'+id);return e?Math.floor((+e.value||0)/10)*10:0;};
  const rt=c.querySelector('#rc-type'),rn=v('rc-n');if(rt&&rn){const k=rt.value;cg+=Math.round(UT[k].cost*rn/100);ug+=upkeep({[k]:rn});uf+=foodUse({[k]:rn});}
  const wv=v('wv-n');if(c.querySelector('#wv-n')&&wv){cg+=Math.round(wv*.25);const t=bandMix(wv);ug+=upkeep(t)*.6;uf+=foodUse(t);}
  const wg=v('wg-n'),wk=c.querySelector('[name=wg-k]:checked');if(wg&&wk){cg+=Math.round(wg*wRegularPlan(R(UI.region)).price(wk.value));ug+=upkeep({[wk.value]:wg})*.6;uf+=foodUse({[wk.value]:wg});}
  const ws=c.querySelector('#ws-n');if(ws){cf+=Math.floor(+ws.value||0);cg-=Math.floor((+ws.value||0)/WSELL*traderMul(wTrader()));}
  return {cg,cf,ug,uf};}
function cmdBudgetHTML(c){const N=G.nations[G.player],b=budgetOf(G.player),k=cmdCostOf(c);if(!k.cg&&!k.cf&&!k.ug&&!k.uf&&!b.lvG&&!b.lvF&&!c.querySelector('.sq-list'))return '';/* 부대 목록은 고르는 동안 줄이 밀리지 않게 늘 띠를 둔다 */
  const side=(ic,name,have,net,cost,up)=>{const after=have-cost,n2=net-up,mon=n2<0?after/-n2:99,lv=after<0||(n2<0&&after+n2<0)?2:n2<0&&mon<3?1:0;
    return {lv,html:`<span class="cb-it${lvCls(lv)}">${ic} ${name} <b>${fmt(Math.round(have))}</b>${cost?` → <b>${fmt(Math.round(after))}</b>`:''} <small>(매달 ${n2<0?'−':'+'}${fmt(Math.abs(Math.round(n2)))}${up?`, 유지비 +${fmt(Math.round(up))}`:''} · ${mon>=99?'줄지 않음':mon<1?'한 달도 못 버팀':'약 '+mon.toFixed(1)+'달'})</small>${lvMark(lv)}</span>`,mon};};
  const g=side(cic('gold','sm'),'금전',N.gold,b.netG,k.cg,k.ug),f=side(cic('food','sm'),'식량',N.food,b.netF,k.cf,k.uf),lv=Math.max(g.lv,f.lv);
  // 실행하지 않아도 이미 그런 처지면 그렇게 알린다 (명령 탓이 아님)
  const g0=side('','',N.gold,b.netG,0,0).lv,f0=side('','',N.food,b.netF,0,0).lv,already=(g.lv===lv?g0:f0)>=lv&&lv>0;
  const msg=already?`${lv===2?'🚨':'⚠'} 이 명령과 상관없이 지금 살림으로도 ${g.lv===lv?'금전':'식량'}이 ${lv===2?'다음 달에 모자랍니다':'석 달 안에 바닥납니다'} — 세금·수송으로 채우거나 병력을 줄이세요.`:lv===2?`🚨 실행하면 ${g.lv===2?'금전':'식량'}이 다음 달에 모자랍니다 — 급료·군량을 못 주면 ${g.lv===2?'민심·충성이':'병사가 흩어지고 백성이'} 떨어집니다.`:lv===1?`⚠ 실행하면 ${g.lv?'금전':'식량'}이 약 ${(g.lv?g.mon:f.mon).toFixed(1)}달 뒤 바닥납니다.`:'';
  return `<div class="cb-row${lvCls(lv)}" onclick="budgetDialog()" title="누르면 살림 내역">${g.html}${f.html}</div>${msg?`<div class="cb-msg${lvCls(lv)}">${msg}</div>`:''}`;}
// ---------- 병사 해산: 병과별로 원하는 만큼 (행동력 없음) ----------
function disbandCardHTML(rid){const r=R(rid);if(!troopsSum(r.troops))return '';
  return `<div class="cmd"><h4>🏳 병사 해산<span class="small muted">행동력 없음</span></h4><p>남는 병사를 고향으로 돌려보내 매달 급료·군량을 줄입니다. 돌아간 병사는 이 고을 인구가 되고 민심이 조금 오릅니다. (다시 쓰려면 징병해야 합니다)</p><button onclick="disbandDialog(${rid})">해산할 병사 고르기</button></div>`;}
function disbandDialog(rid){const N=G.nations[G.player];const r=rid?R(rid):null;const t=r?r.troops:(N.band||{});const ks=Object.keys(t).filter(k=>t[k]>0);if(!ks.length){toast('해산할 병사가 없습니다');return;}
  const row=k=>`<div class="db-row"><span class="db-name">${UT[k]?UT[k].name:k} <span class="small muted">${fmt(t[k])}명</span></span><input type="number" min="0" step="10" max="${t[k]}" value="0" data-db="${k}" style="width:80px"><span class="quick"><button class="small" data-dbq="${k}" data-f=".25">¼</button><button class="small" data-dbq="${k}" data-f=".5">절반</button><button class="small" data-dbq="${k}" data-f="1">모두</button><button class="small" data-dbq="${k}" data-f="0">0</button></span></div>`;
  modal(`<h2>🏳 병사 해산 — ${r?esc(r.displayName)+' 주둔군':'방랑군'}</h2><p class="small">병과마다 돌려보낼 인원을 정하세요. 행동력은 들지 않습니다.${r?' 돌아간 병사는 이 고을 인구가 됩니다.':''}</p>
    <div class="db-list">${ks.map(row).join('')}</div><div id="db-sum" class="db-sum"></div>
    <div class="modal-btns"><button onclick="closeModal()">그만두기</button><button class="primary" id="db-go">해산한다</button></div>`,box=>{
    const ins=[...box.querySelectorAll('[data-db]')];const want=()=>{const w={};ins.forEach(i=>{const v=Math.min(t[i.dataset.db],Math.max(0,Math.floor((+i.value||0)/10)*10));if(v)w[i.dataset.db]=v;});return w;};
    const upd=()=>{const w=want(),men=troopsSum(w),b=budgetOf(G.player),sg=upkeep(w),sf=foodUse(w);const left=troopsSum(t)-men;
      box.querySelector('#db-sum').innerHTML=men?`해산 <b>${fmt(men)}</b>명 → 남는 병사 ${fmt(left)}명<br>매달 <b class="green">금전 ${fmt(Math.round(sg))}</b> · <b class="green">식량 ${fmt(Math.round(sf))}</b> 덜 듦 → 살림 매달 금전 ${b.netG+sg<0?'−':'+'}${fmt(Math.abs(Math.round(b.netG+sg)))} · 식량 ${b.netF+sf<0?'−':'+'}${fmt(Math.abs(Math.round(b.netF+sf)))}${left<troopsSum(t)*.3&&r?'<br><span class="red">⚠ 병력이 크게 줄면 적이 노리기 쉽습니다</span>':''}`:'<span class="muted">해산할 인원을 정하세요</span>';
      box.querySelector('#db-go').disabled=!men;};
    ins.forEach(i=>i.oninput=upd);box.querySelectorAll('[data-dbq]').forEach(b=>b.onclick=()=>{const i=ins.find(x=>x.dataset.db===b.dataset.dbq);i.value=Math.floor(t[b.dataset.dbq]*+b.dataset.f/10)*10;upd();});upd();
    box.querySelector('#db-go').onclick=()=>{const res=disbandTroops(rid,want());toast(res.msg,4000);if(res.ok)logMsg(res.msg);closeModal();refreshAll();if(UI.screen==='region')renderPlace&&renderPlace();};});}
function cmdPopClose(){const pop=$('cmd-pop');if(pop)pop.remove();if(UI.place&&UI.openCmd)UI.openCmd[UI.place]=null;if(UI.place)renderPlace();}

// 창 아래쪽: 내 고을 창고에 지금 얼마나 있는지 (st = 청하는 양이면 받은 뒤의 양도)
function stockLine(r,st){if(!r)return '';const a=(ic,nm,v,p)=>`<span>${ic} ${nm} <b>${fmt(Math.round(v||0))}</b>${p?` <em>→ ${fmt(Math.round((v||0)+p))}</em>`:''}</span>`,dom=[...myDomain()].map(R).filter(x=>x&&x.owner===G.player&&x!==r);
  return `<div class="stock-line"><b>내 물자 · ${esc(r.displayName)}</b>${a('💰','금전',r.gold,st&&st.g)}${a('🌾','식량',r.food,st&&st.f)}${dom.length?`<small class="muted">다른 관할 ${dom.length}곳 금전 ${fmt(Math.round(dom.reduce((s,x)=>s+(x.gold||0),0)))} · 식량 ${fmt(Math.round(dom.reduce((s,x)=>s+(x.food||0),0)))}</small>`:''}</div>`;}
// ---------- 물자 지원 요청 창 ----------
function supplyCardHTML(r){if(!canSupplyAsk(r.id))return '';const nd=supplyNeed(r);
  return `<div class="cmd${nd>=1?' lacking':''}"><h4>🙏 물자 지원 요청<span class="small muted">행동력 1</span></h4><p>다른 고을에 금전·식량을 보내 달라고 청합니다. 그 고을 태수(태수가 없으면 왕)가 자기 창고 사정을 보고 <b>승인할 때만</b> 수송대가 떠납니다. 여유가 적은 고을에 많이 청하면 거절당하기 쉽고, 거절한 고을에는 석 달 동안 다시 청할 수 없습니다.</p><button class="primary" onclick="supplyDialog(${r.id})">지원 요청</button></div>`;}
async function supplyDialog(dstId){const dst=R(dstId);if(!canSupplyAsk(dstId)){toast('내가 다스리는 고을에만 지원을 청할 수 있습니다');return;}
  const N=G.nations[G.player],mon=Math.round(eatOf(dst)+popFood(dst)),fl=regionFlow(dst);
  UI._sup=UI._sup||{};const st=UI._sup[dstId]=UI._sup[dstId]||{g:Math.max(0,Math.min(300,Math.ceil(Math.max(0,150-(dst.gold||0)-fl.g)/50)*50)),f:Math.max(0,Math.ceil(Math.max(0,mon*3-(dst.food||0))/100)*100)};
  if(!st.g&&!st.f)st.g=100;
  const row=s=>{const r=s.r,p=supplyOdds(r.id,dstId,st.g,st.f),no=(G.supNo||{})[r.id]>monthIdx();
    return `<div class="aid-row"><div><b>${esc(r.displayName)}</b> <span class="small muted">${s.j?(s.j.king?'왕 ':'태수 ')+esc(s.j.name):''} · ${s.eta?'이동 '+s.eta+'개월':'이번 달 도착'}</span><br><span class="small">창고 금전 ${fmt(r.gold||0)} · 식량 ${fmt(r.food||0)} — 내줄 만한 몫 <b>금전 ${fmt(s.sp.gold)} · 식량 ${fmt(s.sp.food)}</b></span></div>
      <div class="aid-acts">${no?`<span class="small red">${G.supNo[r.id]-monthIdx()}달 뒤에 다시 청할 수 있음</span>`:`<span class="aid-p">승인할 듯 <b>${Math.round(p*100)}%</b></span><button class="small primary" data-supask="${r.id}" ${N.ap<=0?'disabled':''}>🙏 청하기</button>`}</div></div>`;};
  const body=()=>{const list=supplySources(dstId);return `<p class="small"><b>${esc(dst.displayName)}</b> 창고: 금전 ${fmt(dst.gold||0)} (매달 ${fl.g<0?'−':'+'}${fmt(Math.abs(Math.round(fl.g)))}) · 식량 ${fmt(dst.food||0)} (한 달에 약 ${fmt(mon)} 먹음)</p>
    <div class="line" style="flex-wrap:wrap;gap:4px"><span class="small">금전</span><input id="sup-g" type="number" min="0" step="50" value="${st.g}" style="width:70px">${[0,100,300,500].map(v=>`<button class="tiny" data-supg="${v}">${v}</button>`).join('')}
      <span class="small" style="margin-left:10px">식량</span><input id="sup-f" type="number" min="0" step="100" value="${st.f}" style="width:76px">${[0,300,1000,2000].map(v=>`<button class="tiny" data-supf="${v}">${v}</button>`).join('')}</div>
    <p class="small muted">청할 때마다 행동력 1. 다급하거나 공적이 높거나 적게 청할수록 잘 들어줍니다.</p>
    <div class="aid-list">${list.length?list.map(row).join(''):'<p class="small">청할 만한 우리 고을이 없습니다 (우리 땅으로 이어진 다른 고을이 없음).</p>'}</div>${stockLine(dst,st)}`;};
  const p=ask(`🙏 ${dst.displayName} — 물자 지원 요청`,`<div id="sup-box">${body()}</div>`,[{label:'닫기',value:1,cls:'primary'}]);
  const bind=()=>{const box=$('sup-box');if(!box)return;const re=()=>{box.innerHTML=body();bind();};
    const gi=$('sup-g'),fi=$('sup-f');gi.onchange=()=>{st.tg=1;st.g=Math.max(0,+gi.value||0);re();};fi.onchange=()=>{st.tf=1;st.f=Math.max(0,+fi.value||0);re();};
    box.querySelectorAll('[data-supg]').forEach(b=>b.onclick=()=>{const v=+b.dataset.supg;st.g=v&&st.tg?st.g+v:v;st.tg=1;re();});box.querySelectorAll('[data-supf]').forEach(b=>b.onclick=()=>{const v=+b.dataset.supf;st.f=v&&st.tf?st.f+v:v;st.tf=1;re();});
    box.querySelectorAll('[data-supask]').forEach(b=>b.onclick=()=>{const res=supplyAsk(+b.dataset.supask,dstId,st.g,st.f);toast(res.msg,5000);logMsg(res.msg,res.ok?'':'war');if(typeof resSfx==='function')resSfx(res,'deal');re();refreshAll();});};
  bind();await p;refreshAll();}

// 자율 교전 단추의 켜짐 표시: 고른 분대(없으면 모두)가 모두 켜져 있으면 켬, 일부면 반쯤
function engageTile(){const eb=$('bt-cmds')&&$('bt-cmds').querySelector('[data-c=engage]');if(!eb||!B)return;
  const mine=B.squads.filter(q=>q.side===B.player&&aliveUnits(q).length&&!q.machine);let qs=mine.filter(q=>B.sel.has(q));if(!qs.length)qs=mine;
  const n=qs.filter(engageOn).length;eb.classList.toggle('on',n>0&&n===qs.length);eb.classList.toggle('half',n>0&&n<qs.length);}

// ---------- 점령 뒤 묻기: 이 고을에 남길 병력, 돌아갈 장수, (왕이면) 태수 임명 / (신하면) 태수 자청 ----------
async function conquestFlow(){const list=(G.pendingConq||[]).splice(0);for(const c of list){const t=R(c.rid);if(t&&t.owner===G.player)await conquestDialog(c);}}
async function conquestDialog(c){const t=R(c.rid),back=conquestBack(c),king=isKing(),me=meOf();
  const offs=c.offs.map(OFF).filter(o=>o&&o.status==='active'&&o.location===t.id);
  const st={keep:1,by:null,back:new Set(),gov:king?t.governor||null:undefined,askGov:false};
  const kinds=()=>Object.keys(t.troops).filter(k=>(t.troops[k]||0)>0);
  const foes=neighborsOf(t.id).map(R).filter(x=>x.owner!==G.player&&x.owner!=='중립'&&atWar(G.player,x.owner));
  const body=()=>{const tot=troopsSum(t.troops),stay=!back?tot:st.by?kinds().reduce((a,k)=>a+Math.min(t.troops[k],st.by[k]==null?t.troops[k]:st.by[k]),0):st.keep>=1?tot:tot-Object.values(t.troops).reduce((a,n)=>a+Math.floor(n*(1-st.keep)/10)*10,0);
    const stayOffs=offs.filter(o=>!st.back.has(o.id));const gov=king?(st.gov?OFF(st.gov):null):(t.governor?OFF(t.governor):null);
    const meStay=me&&me.location===t.id&&!st.back.has(me.id);
    return `<p><b>${esc(t.displayName)}</b>을(를) 함락했습니다. 병력 <b>${fmt(tot)}</b>명${offs.length?' · 함께 온 장수 '+offs.length+'명':''}.${foes.length?` <span class="red">이웃에 적국 고을 ${foes.length}곳 (${foes.slice(0,3).map(x=>esc(x.displayName)).join('·')})</span>`:' <span class="muted">이웃에 싸우는 적은 없습니다.</span>'}</p>
    <div class="cq-sec"><h4>⚔ 이 고을에 남길 병력</h4>${back?`<div class="line" style="flex-wrap:wrap;gap:4px">${[[1,'모두'],[.7,'7할'],[.5,'절반'],[.3,'3할']].map(([v,l])=>`<button class="tiny${!st.by&&st.keep===v?' on':''}" data-cqk="${v}">${l}</button>`).join('')}<button class="tiny${st.by?' on':''}" data-cqd="1" title="병과마다 남길 수를 직접 정합니다">✏️ 병과별로</button>
      <span class="small">남김 <b>${fmt(stay)}</b>명 · <b>${esc(back.displayName)}</b>(으)로 돌아감 <b>${fmt(tot-stay)}</b>명</span></div>${st.by?`<div class="cq-trs">${kinds().map(k=>{const have=t.troops[k],kp=Math.min(have,st.by[k]==null?have:st.by[k]);return `<div class="cq-tr"><b>${esc(UT[k]?UT[k].name:k)}</b><small class="muted">${fmt(have)}명</small><span class="small">남김</span><input type="number" min="0" max="${have}" step="10" value="${kp}" data-cqn="${k}"><button class="tiny" data-cqq="${k}:0">0</button><button class="tiny" data-cqq="${k}:h">절반</button><button class="tiny" data-cqq="${k}:a">모두</button><span class="small muted">돌아감 ${fmt(have-kp)}</span></div>`;}).join('')}</div>`:''}`:'<p class="small muted">돌아갈 우리 고을과 길이 이어져 있지 않아 모두 이곳에 남습니다.</p>'}</div>
    ${offs.length?`<div class="cq-sec"><h4>🧑‍🤝‍🧑 함께 온 장수${king?' · 태수 임명':''}</h4><div class="cq-offs">${offs.map(o=>{const bk=st.back.has(o.id);return `<div class="cq-off${bk?' bk':''}">${portraitHTML(o,30)}<div class="cq-nm"><b>${esc(o.name)}</b>${o.id===G.me?' <small>(나)</small>':''}<br><small>정${ST(o,'pol')} 통${ST(o,'lead')} 무${ST(o,'war')} · 공적 ${Math.round(o.merit||0)}</small></div>
      ${back?`<button class="tiny${bk?'':' on'}" data-cqb="${o.id}">${bk?'↩ 돌아감':'🏯 남음'}</button>`:''}${king&&!bk?`<button class="tiny${st.gov===o.id?' on':''}" data-cqg="${o.id}">${st.gov===o.id?'★ 태수':'태수로'}</button>`:''}</div>`;}).join('')}</div>
      ${king?`<div class="line small" style="margin-top:4px"><button class="tiny${st.gov===null?' on':''}" data-cqg="0">태수 비워 두기</button><span class="muted">태수: <b>${gov?esc(gov.name):'없음'}</b> — 남는 장수 가운데서 고릅니다 (돌아가는 장수는 태수가 될 수 없음)</span></div>`:''}</div>`:''}
    ${!king?`<div class="cq-sec"><h4>🏯 태수</h4><p class="small">태수는 왕이 정합니다. 지금 태수: <b>${gov?esc(gov.name):'없음'}</b>${meStay?` · <button class="tiny${st.askGov?' on':''}" data-cqa="1">🙏 내가 맡겠다고 청하기 (${Math.round(proposeOdds('gov',G.me,t.id)*100)}%)</button>`:''}</p></div>`:''}`;};
  const p=ask(`🏯 ${t.displayName} 점령 — 어떻게 할까요?`,`<div id="cq-box">${body()}</div>`,[{label:'기본대로 두기',value:0},{label:'이대로 정하기',value:1,cls:'primary'}]);
  const bind=()=>{const box=$('cq-box');if(!box)return;const re=()=>{box.innerHTML=body();bind();};
    box.querySelectorAll('[data-cqk]').forEach(b=>b.onclick=()=>{st.keep=+b.dataset.cqk;st.by=null;re();});
    box.querySelectorAll('[data-cqd]').forEach(b=>b.onclick=()=>{if(st.by)st.by=null;else{st.by={};for(const k of kinds())st.by[k]=st.keep>=1?t.troops[k]:t.troops[k]-Math.floor(t.troops[k]*(1-st.keep)/10)*10;}re();});
    box.querySelectorAll('[data-cqn]').forEach(i=>i.onchange=()=>{const k=i.dataset.cqn;st.by[k]=clampN(Math.round((+i.value||0)/10)*10,0,t.troops[k]);re();});
    box.querySelectorAll('[data-cqq]').forEach(b=>b.onclick=()=>{const [k,m]=b.dataset.cqq.split(':'),have=t.troops[k];st.by[k]=m==='0'?0:m==='a'?have:Math.round(have/20)*10;re();});
    box.querySelectorAll('[data-cqb]').forEach(b=>b.onclick=()=>{const id=+b.dataset.cqb;st.back.has(id)?st.back.delete(id):st.back.add(id);if(st.gov===id)st.gov=null;re();});
    box.querySelectorAll('[data-cqg]').forEach(b=>b.onclick=()=>{st.gov=+b.dataset.cqg||null;re();});
    box.querySelectorAll('[data-cqa]').forEach(b=>b.onclick=()=>{st.askGov=!st.askGov;re();});};
  bind();const v=await p;if(!v)return;
  const res=conquestApply(c,{keep:st.keep,keepBy:st.by,back:[...st.back],gov:king?st.gov:undefined,askGov:st.askGov});toast(res.msg,5000);logMsg(res.msg);refreshAll();}

// ---------- 전투 중 일기토 창: 강공 ▶ 견제 ▶ 막기 ▶ 강공 (fame.js의 일기토와 같은 규칙) ----------
UI.battleDuel=(mine,foe,mineAsked)=>startFieldDuel(mine,foe,mineAsked);/* 예전 창 방식 (쓰지 않음) */
UI.battleDuelOld=(mine,foe,mineAsked)=>{if(!B)return;const was=B.paused;B.paused=true;UI.duelOn=true;
  const me=mine.side===B.player?mine:foe,en=me===mine?foe:mine,mw=genWar(me),ew=genWar(en);const D={hp:[100,100],log:[],round:0,over:false,last:null};
  const bar=(v,col)=>`<div class="duel-hp"><i style="width:${Math.max(0,v)}%;background:${col}"></i><b>${Math.max(0,Math.round(v))}</b></div>`;
  const face=(u,hp,col)=>`<div class="duel-side">${portraitHTML(u.officer,64)}<b>${esc(u.officer.name)}</b><span class="small muted">무력 ${genWar(u)}</span>${bar(hp,col)}</div>`;
  const render=()=>{const res=D.over?(D.hp[1]<=0?`<div class="duel-res win">🏆 ${esc(en.officer.name)}을(를) 꺾었다! 우리 군 사기가 오른다 <span class="small">(사로잡을 가능성 약 ${Math.round(duelCapChance(me,en)*100)}%)</span></div>`:`<div class="duel-res lose">💥 ${esc(me.officer.name)}이(가) 졌다… 우리 군 사기가 꺾인다 <span class="small">(사로잡힐 가능성 약 ${Math.round(duelCapChance(en,me)*100)}%)</span></div>`):'';
    modal(`<h2>⚔ 전장 일기토 — ${esc(me.officer.name)} 대 ${esc(en.officer.name)}</h2><p class="small muted">강공 ▶ 견제 ▶ 막기 ▶ 강공. 상대의 수를 읽어 이기는 수를 내세요. 무력이 높을수록 더 크게 벱니다. 두 군이 숨죽여 지켜본다 (전투는 멈춤).</p>
      <div class="duel-arena">${face(me,D.hp[0],'#7fd16a')}<div class="duel-vs">VS<div class="small muted">${D.round}합</div></div>${face(en,D.hp[1],'#e0634e')}</div>
      <div class="duel-log">${D.log.slice(-4).map(l=>`<div>${l}</div>`).join('')||'<div class="muted">두 장수가 진 앞으로 말을 몰고 나온다…</div>'}</div>${res}
      <div class="modal-btns">${D.over?'<button class="primary" id="bduel-close">전투로 돌아가기</button>':Object.entries(DUEL_MOVES).map(([k,m])=>`<button class="duel-mv" data-mv="${k}"><span>${m.ic}</span>${m.n}</button>`).join('')}</div>`,box=>{
      box.querySelectorAll('[data-mv]').forEach(b=>b.onclick=()=>move(b.dataset.mv));const cl=$('bduel-close');if(cl)cl.onclick=end;});};
  const move=mv=>{if(D.over)return;D.round++;const keys=Object.keys(DUEL_MOVES);let em=keys[Math.floor(Math.random()*3)];if(D.last&&Math.random()<.35)em=keys.find(k=>DUEL_MOVES[k].beats===D.last);D.last=mv;
    const dmg=(w1,w2,big)=>Math.round((big?22:7)*(1+(w1-w2)/60)*rnd(.85,1.15));const M=DUEL_MOVES;
    let t=`<b>${esc(me.officer.name)}</b> ${M[mv].ic}${M[mv].n} · <b>${esc(en.officer.name)}</b> ${M[em].ic}${M[em].n} — `;
    if(mv===em){const a=dmg(ew,mw,false),b=dmg(mw,ew,false);D.hp[0]-=a;D.hp[1]-=b;t+=`맞부딪쳐 서로 다쳤다 (−${a} / −${b})`;sfx('clash');}
    else if(M[mv].beats===em){const b=dmg(mw,ew,true);D.hp[1]-=b;t+=`<span style="color:#9fd68a">베었다! −${b}</span>`;sfx('hit');}
    else{const a=dmg(ew,mw,true);D.hp[0]-=a;t+=`<span style="color:#ff9a8a">베였다… −${a}</span>`;sfx('hit');}
    D.log.push(t);if(D.hp[0]<=0||D.hp[1]<=0||D.round>=12){D.over=true;if(D.hp[0]>0&&D.hp[1]>0){if(D.hp[0]>=D.hp[1])D.hp[1]=0;else D.hp[0]=0;}sfx(D.hp[1]<=0?'win':'fall');}
    render();};
  const end=()=>{closeModal();UI.duelOn=false;B.paused=was;const w=D.hp[1]<=0;if(w)duelResult(me,en,!mineAsked);else duelResult(en,me,mineAsked);const cap=B.lastDuelCap;
    if(cap)toast(w?`🪢 ${cap.officer.name}을(를) 사로잡았다! 싸움이 끝나면 포로로 데려갑니다`:`🪢 ${cap.officer.name}이(가) 사로잡혔다…`,4500);UI.battleSel();UI.battleSkills&&UI.battleSkills();UI.battleHudTick&&UI.battleHudTick(true);};
  sfx('warcry');render();};
// 적 장수가 청해 왔을 때: 받기 / 피하기 (피하면 우리 사기가 떨어진다)
UI.duelAskDlg=(foe,mine)=>ask('⚔ 적장의 일기토 요청',`<p><b>${esc(foe.officer.name)}</b>(무력 ${genWar(foe)})이(가) 진 앞으로 나와 외친다: "${esc(mine.officer.name)}! 나와서 겨루어라!"</p><p class="small">우리 ${esc(mine.officer.name)} 무력 ${genWar(mine)}. 받아서 이기면 우리 군 사기가 크게 오르고, 지면 크게 꺾입니다. <b>피하면</b> 겁먹었다는 소문에 우리 사기가 떨어집니다 (지는 것보다는 덜).</p>`,
    [{label:'피한다',value:0},{label:'⚔ 받아들인다',value:1,cls:'primary'}]);
UI.battleDuelAsk=async(foe,mine)=>{if(!B||UI.duelOn)return;const was=B.paused;B.paused=true;UI.duelOn=true;
  const v=await UI.duelAskDlg(foe,mine);
  UI.duelOn=false;B.paused=was;
  if(!v){duelRefused(foe,mine);UI.battleSel();return;}
  UI.battleDuel(mine,foe,false);};

// 관전 아래판: 클로즈업 안내와 단추
UI.watchBar=()=>{if(!B||!B.watch)return;const f=B.follow,q=f&&(f.sq||f);
  $('bt-cmds').innerHTML=`<span class="small" style="color:#ffe9a8">👁 관전 중 — <b>분대·장수를 누르면 따라가며 확대</b> · Tab 다음 분대 · V 자동 연출 · Esc/빈 곳 = 풀기 · 휠 확대 · 화살표·WASD 이동 · +/− 빠르기</span>
    <button data-c="dir" class="${B.director?'on':''}" title="가장 치열하게 싸우는 분대를 골라 따라갑니다 (V)">🎥 자동 연출</button>${q?`<button data-c="unf" title="따라가기 풀기 (Esc)">✖ ${esc(f.isGen?f.officer.name:q.machine?q.name:q.ut.name)} 따라가기 풀기</button>`:''}
    ${B.watchDirect?'<button data-c="direct" class="primary" title="다시 직접 지휘합니다">🎮 직접 지휘로</button>':''}<button data-c="skip" class="${B.watchDirect?'':'primary'}">⏭ 결과로 건너뛰기</button>`;
  {const d=$('bt-cmds').querySelector('[data-c=direct]');if(d)d.onclick=()=>toDirect();}
  $('bt-cmds').querySelector('[data-c=skip]').onclick=()=>skipBattle();$('bt-cmds').querySelector('[data-c=dir]').onclick=()=>watchDirector();
  const u=$('bt-cmds').querySelector('[data-c=unf]');if(u)u.onclick=()=>watchStop();};

// ---------- 전장 일기토 판: 두 장수의 무력·체력, 지난 합, 수 단추 (1 강공 · 2 견제 · 3 막기 · Space 맡기기) ----------
const duelMe=u=>B&&B.spec.duelMode&&u.officer.id===G.me?' <b style="color:#ffe27a">(나)</b>':'';
UI.fieldDuelHud=()=>{let el=$('bt-duel');const D=B&&B.duel;$('battle').classList.toggle('dueling',!!D);
  if(!D){if(el)el.hidden=true;return;}
  if(!el){el=document.createElement('div');el.id='bt-duel';$('battle').appendChild(el);}el.hidden=false;
  const A=D.a,E=D.b,M=DUEL_MOVES,bar=(v,col)=>`<div class="fd-hp"><i style="width:${Math.max(0,v)}%;background:${col}"></i><b>${Math.max(0,Math.round(v))}</b></div>`;
  const side=(u,hp,col)=>`<div class="fd-side">${portraitHTML(u.officer,44)}<div><b>${esc(u.officer.name)}</b>${duelMe(u)}<span class="small muted"> 무력 ${genWar(u)}</span>${bar(hp,col)}</div></div>`;
  const last=D.log.slice(-3).reverse().map(r=>`<div>${M[r.mv].ic}${M[r.mv].n} 대 ${M[r.em].ic}${M[r.em].n} — ${r.kind==='win'?`<span style="color:#9fd68a">베었다 −${r.db}</span>`:r.kind==='lose'?`<span style="color:#ff9a8a">베였다 −${r.da}</span>`:`맞부딪침 (−${r.da} / −${r.db})`}</div>`).join('');
  const msg=D.phase==='approach'?'두 장수가 진 앞으로 말을 몰고 나온다… 병사들이 물러나 둘러선다':D.phase==='end'?(D.win===A?`🏆 ${esc(E.officer.name)}을(를) 꺾었다!`:`💥 ${esc(A.officer.name)}이(가) 졌다…`):D.phase==='clash'?'칼과 칼이 부딪친다!':'수를 고르세요 — 강공 ▶ 견제 ▶ 막기 ▶ 강공 (상대가 지난 수를 이기는 수를 노리기도 한다)';
  el.innerHTML=`<div class="fd-top">${side(A,D.hp[0],'#7fd16a')}<div class="fd-vs">VS<small>${D.round}합</small></div>${side(E,D.hp[1],'#e0634e')}</div>
    <div class="fd-msg">${msg}</div>${last?`<div class="fd-log">${last}</div>`:''}
    <div class="fd-btns">${D.view?'':Object.entries(M).map(([k,m],i)=>`<button class="duel-mv" data-fdm="${k}" ${D.phase!=='ready'||D.auto?'disabled':''}><kbd>${i+1}</kbd><span>${m.ic}</span>${m.n}</button>`).join('')+`
      <button class="small${D.auto?' on':''}" data-fdauto title="수를 컴퓨터에게 맡기고 지켜봅니다. 다시 누르면 직접 고릅니다 (Space)">${D.auto?'🎮 직접 고르기':'👁 맡기고 관전'}</button>`}</div>`;
  el.querySelectorAll('[data-fdm]').forEach(b=>b.onclick=()=>fieldDuelMove(b.dataset.fdm));const fa=el.querySelector('[data-fdauto]');if(fa)fa.onclick=()=>fieldDuelAuto();};
// 일기토 상대 고르기 판: 적 장수 목록 (전장에서 눌러도 됨)
UI.duelPick=()=>{let el=$('bt-duelpick');const P=B&&B.pickDuel;
  if(!P){if(el)el.hidden=true;return;}
  if(!el){el=document.createElement('div');el.id='bt-duelpick';$('battle').appendChild(el);}el.hidden=false;const g=P.g;
  const fs=duelFoes(g).sort((a,b)=>Math.hypot(a.x-g.x,a.y-g.y)-Math.hypot(b.x-g.x,b.y-g.y));
  el.innerHTML=`<div class="fd-pick-h">⚔ <b>${esc(g.officer.name)}</b>(무력 ${genWar(g)})이(가) 겨룰 적 장수 — 전장에서 누르거나 아래에서 고르세요</div>
    <div class="fd-pick-l">${fs.map(f=>`<button data-fdp="${f.id}">${portraitHTML(f.officer,30)}<span><b>${esc(f.officer.name)}</b> <small>${f.officer.role}</small><br><small>무력 ${genWar(f)} · 받을 듯 ${Math.round(duelAccept(g,f)*100)}%</small></span></button>`).join('')}</div>
    <button class="small" data-fdpx>그만두기 (Esc)</button>`;
  el.querySelectorAll('[data-fdp]').forEach(b=>b.onclick=()=>{const f=B.units.find(u=>u.id===+b.dataset.fdp);if(f)duelPickDone(f);});el.querySelector('[data-fdpx]').onclick=()=>duelPickCancel();};

// ---------- 대장간: 병기 연구 ----------
function researchHTML(r){const n=G.player,N=G.nations[n],t=techOf(n),cm=CMD.research,ks=techsFor(n);
  const mul=1+(r.economy==='철생산'?.5:r.economy==='군수'||r.economy==='수공업'?.25:0)+(r.comm||0)/250;
  const pick0=t.cur&&ks.includes(t.cur)&&!techDone(n,t.cur)&&techReqOK(n,t.cur)?t.cur:ks.find(k=>!techDone(n,k)&&techReqOK(n,k));
  const card=k=>{const T=TECHS[k],lv=techLv(n,k),done=techDone(n,k),ok=techReqOK(n,k),need=techNeed(n,k),pg=t.prog[k]||0;
    const st=done?`<span class="tc-st done">✔ ${T.max?lv+'단계 (끝)':'연구 완료'}</span>`:!ok?`<span class="tc-st lock">🔒 먼저 「${TECHS[T.req].name}」</span>`:`<span class="tc-st">${T.max?`${lv}→${lv+1}단계 · `:''}${Math.floor(pg)}/${need}</span><span class="tc-bar"><i style="width:${Math.min(100,pg/need*100)}%"></i></span>`;
    const un=T.units?`<span class="small">여는 병과: <b>${T.units.map(u=>UT[u].name).join('·')}</b></span>`:T.gear?`<span class="small">만들 수 있게 됨: <b>${T.gear.map(g=>GEAR[g].name).join('·')}</b></span>`:'';
    return `<label class="tech-card${done?' done':''}${!ok?' lock':''}${k===t.cur?' cur':''}"><input type="radio" name="tk" value="${k}" ${k===pick0?'checked':''} ${done||!ok?'disabled':''}><span class="tc-ic">${techIc(k)}</span><span class="tc-body"><b>${T.name}</b>${k===t.cur&&!done?' <span class="tag">연구 중</span>':''}<span class="small muted">${T.desc}</span>${un}${st}</span></label>`;};
  const unitT=ks.filter(k=>TECHS[k].units),gearT=ks.filter(k=>TECHS[k].gear),upT=ks.filter(k=>TECHS[k].max);
  return `<div class="cmd"><h4>${cm.name}<span class="small">${costTag('금전',TECHS[pick0]?TECHS[pick0].cost:cm.cost,r.gold)} · 행동력 1~3</span></h4><p>${cm.desc}</p>
    <p class="small muted">이 고을의 연구 빠르기 ×${mul.toFixed(2)} (${r.economy}${r.economy==='철생산'?' — 철이 넉넉함':''} · 상업 ${Math.round(r.comm)}) · 연구는 나라 전체에 적용됩니다</p>
    <div class="sel-h">⚔ 새 병과</div><div class="tech-grid">${unitT.map(card).join('')}</div>
    <div class="sel-h">🪨 공성병기 (병기고에서 만들기)</div><div class="tech-grid">${gearT.map(card).join('')}</div>
    <div class="sel-h">🔨 무기·갑옷 개량</div><div class="tech-grid">${upT.map(card).join('')}</div>
    ${pick0?`<div class="line" style="margin-top:6px">${officerSelect(r.id,'int','off-research')}${focusPick('research')}<button class="primary" onclick="runResearch()" ${N.ap<=0?'disabled':''}>연구</button></div>`:'<p class="small muted">연구할 수 있는 것을 모두 마쳤습니다.</p>'}</div>`;}
function runResearch(){const sel=$('off-research');if(!sel){toast('담당할 인물이 없습니다');return;}const k=(document.querySelector('input[name="tk"]:checked')||{}).value;if(!k){toast('무엇을 연구할지 고르세요');return;}
  const dm=delegMode(+sel.value);const res=doCommand(G.player,'research',UI.region,+sel.value,k,focusOf('research',+sel.value),dm);toast(res.msg,3500);resSfx(res,'smith');if(res.ok&&!res.order)logMsg(R(UI.region).displayName+': 병기 연구 — '+res.msg);refreshAll();}

// 세율 직접 정하기 (0~40%)
function taxName(t){const p=t*20;return p<=8?'없다시피 함':p<14?'아주 낮음':p<18?'낮음':p<=22?'보통':p<26?'높음':p<=30?'아주 높음':'가혹함';}
function taxPrevText(p){p=clampN(Math.round(+p||0),0,40);const N=G.nations[G.player],cur=N.tax||1,base=regionsOf(G.player).reduce((a,r)=>a+regionIncome(r),0)/(cur||1),t=p/20,lo=taxLoyalty(t);
  return `${taxName(t)} · 💰 매달 ${fmt(Math.round(base*t))} · <span style="color:${lo>0?'#9fd68a':lo<0?'#ff9a8a':'#cdbf9f'}">민심 ${lo>0?'+':''}${lo.toFixed(1)}/달</span>`;}
function taxPreview(v){const p=clampN(Math.round(+v||0),0,40);const a=$('tax-rng'),b=$('tax-num');if(a&&+a.value!==p)a.value=p;if(b&&document.activeElement!==b)b.value=p;const e=$('tax-prev');if(e)e.innerHTML=taxPrevText(p);}
function taxApply(){const b=$('tax-num');const p=clampN(Math.round(+(b&&b.value)||0),0,40);setTax(p/20);}

// ---------- 맡긴 내정 (화면) ----------
/* 나라의 왕·장수로서 다른 인물을 고르면 '맡기기' (행동력을 쓰지 않고 달 끝에 실행) */
function delegMode(oid){const o=OFF(oid);if(!o||o.id===G.me||isWander())return null;return 'order';}
function delegRefresh(sel){const cmd=sel.closest('.cmd');if(!cmd)return;const key=sel.id.slice(4);const fp=cmd.querySelector('.focus-pick');if(fp&&CMD[key])fp.outerHTML=focusPick(key);delegDecorate(cmd);}
function delegDecorate(root){(root||document).querySelectorAll&&(root.matches&&root.matches('.cmd')?[root]:[...(root||document).querySelectorAll('.cmd')]).forEach(cmd=>{
  const sel=cmd.querySelector('select[id^="off-"]');if(!sel)return;const key=sel.id.slice(4);if(!CMD[key])return;const btn=[...cmd.querySelectorAll('button.primary')].find(b=>/run(Cmd|Gear|Research)/.test(b.getAttribute('onclick')||''));if(!btn)return;
  const dg=!!delegMode(+sel.value),N=G.nations[G.player];if(!btn.dataset.lbl)btn.dataset.lbl=btn.textContent;
  {const hs=cmd.querySelector('h4 .small');if(hs){if(hs.dataset.o==null)hs.dataset.o=hs.innerHTML;const t=dg?hs.dataset.o.replace(/행동력\s*[\d~]+/,'맡은 인물의 행동력'):hs.dataset.o;if(hs._dgT!==t&&(hs._dgT!=null||dg)){hs._dgT=t;hs.innerHTML=t;}}}{const t=dg?'📜 맡기기':btn.dataset.lbl;if(btn._dgT!==t){btn._dgT=t;btn.textContent=t;}}btn.disabled=usesAP(G.player)&&((OFF(+sel.value)||{}).ap||0)<=0;
  let note=cmd.querySelector('.deleg-note');if(!note){note=document.createElement('p');note.className='deleg-note small';btn.closest('.line')?btn.closest('.line').after(note):btn.after(note);}
  const o=OFF(+sel.value),nt=dg?`📜 <b>${esc(o.name)}</b>에게 맡깁니다 — 금전은 지금 내고, 일은 <b>달이 끝날 때</b> 합니다. <b>${esc(o.name)}의 행동력</b>을 씁니다 (남은 ⚡${o.ap||0}/${offAPMax(o)}) · 내 행동력은 그대로`:`⚡ 내가 직접 합니다 — <b>내 행동력</b>을 쓰고 <b>바로</b> 반영됩니다 (남은 ⚡${o.ap||0})`;if(note._dgT!==nt){note._dgT=nt;note.innerHTML=nt;}note.classList.toggle('me',!dg);});}
/* 시설 화면에 '이번 달 맡긴 일' 목록 */
// 같은 사람에게 맡긴 같은 일은 한 줄로 묶는다. 취소는 왕과 그 고을을 다스리는 태수만
const delegKey=d=>[d.region,d.off,d.key,d.arg||''].join('|');
function delegListHTML(rid){const M=new Map();for(const d of G.deleg||[])if(d.region===rid&&d.nation===G.player){const k=delegKey(d),x=M.get(k);if(x){x.c++;x.n+=d.n;x.gold+=d.gold;x.food+=d.food||0;}else M.set(k,{d,k,c:1,n:d.n,gold:d.gold,food:d.food||0});}if(!M.size)return '';const may=isKing()||ruleDomain().has(rid);
  return `<div class="deleg-list"><h4>📜 이번 달 맡긴 일 <span class="small muted">달이 끝날 때 실행</span></h4>${[...M.values()].map(x=>{const d=x.d,o=OFF(d.off);return `<div class="orow">${o?portraitHTML(o,24):''}<span style="flex:1"><b>${o?esc(o.name):'?'}</b> — ${CMD[d.key].name}${d.arg&&TECHS[d.arg]?' ('+TECHS[d.arg].name+')':d.arg&&GEAR[d.arg]?' ('+GEAR[d.arg].name+')':''} <b>${x.n}회</b> <span class="small muted">금전 ${fmt(Math.round(x.gold))}${x.food?' · 식량 '+fmt(x.food):''}</span></span>${!may?'':x.c>1?`<button class="small" title="마지막에 맡긴 것 하나만 취소합니다" onclick="delegUndo('${x.k}')">하나 취소</button><button class="small" onclick="delegUndo('${x.k}',1)">모두 취소</button>`:`<button class="small" onclick="delegUndo('${x.k}')">취소</button>`}</div>`;}).join('')}</div>`;}
function delegUndo(key,all){let n=0,d=null;for(let i=(G.deleg||[]).length-1;i>=0;i--)if(delegKey(G.deleg[i])===key){d=delegCancel(i)||d;n++;if(!all)break;}if(d){toast(`「${CMD[d.key].name}」 ${n>1?n+'건을':'하나를'} 취소하고 비용을 돌려받았습니다`);refreshAll();if(typeof renderPlace==='function')renderPlace();}}
/* 다시 그릴 때마다 맡기기 표시를 붙인다 */
new MutationObserver(()=>{if(UI._dgq)return;UI._dgq=requestAnimationFrame(()=>{UI._dgq=0;if(G&&G.nations&&G.player)delegDecorate(document);});}).observe(document.body,{childList:true,subtree:true});

// 전장 왼쪽 패널은 위 군대 카드 바로 아래에서 시작한다 (카드가 한 줄이든 여러 줄이든 겹치지도 비지도 않게)
{const fitDock=()=>{const a=document.getElementById('bt-a0'),d=document.getElementById('bt-dock'),bt=document.getElementById('battle');if(!a||!d||!bt)return;const ar=a.getBoundingClientRect(),br=bt.getBoundingClientRect();if(!ar.height)return;d.style.top=Math.round(ar.bottom-br.top+8)+'px';};
  if(typeof ResizeObserver==='function'){const a=document.getElementById('bt-a0');if(a)new ResizeObserver(fitDock).observe(a);}addEventListener('resize',fitDock);setInterval(fitDock,1000);}

/* 일할 사람이 없을 때: 사람마다 왜 못 하는지 */
function noOffWhy(rid){const me=meOf(),L=officersOf(G.player).filter(o=>o.status==='active'&&o.location===rid&&canBoss(o)),out=[];
  const dg=(G.deleg||[]).filter(d=>d.region===rid);
  for(const o of L){let w='';const d=dg.find(x=>x.off===o.id);if(o.marching)w='출정 중';else if(o.travel)w='길을 가는 중';else if(o.injured>0)w=(o.injSev>=2?'크게 다쳐':'다쳐')+` 쉬는 중 (${o.injured}달 남음)`;else if(d)w=`맡긴 일(${CMD[d.key].name}) 있음`;else if(o.busy&&o.id!==G.me)w='이번 달 이미 일함';
    if(w)out.push(`${esc(o.name)}${o.id===G.me?'(나)':''} — ${w}`);}
  if(me&&me.location!==rid)out.push(`나는 지금 ${esc((R(me.location)||{}).displayName||'다른 곳')}에 있음`);
  return (out.join(' · ')||'이 고을에 우리 인물이 없음')+'. 다음 달이 되거나, 인재 화면에서 인물을 보내세요';}
/* 일할 사람이 없는 명령 칸은 실행 단추를 막는다 */
{const _dd=delegDecorate;delegDecorate=function(root){_dd(root);(root||document).querySelectorAll&&(root||document).querySelectorAll('.cmd').forEach(cmd=>{if(!cmd.querySelector('.no-off'))return;
  cmd.querySelectorAll('button.primary').forEach(b=>{if(/run(Cmd|Gear|Research|Recruit)/.test(b.getAttribute('onclick')||'')){b.disabled=true;b.title='일할 수 있는 인물이 없습니다';}});});};}

/* 인물 행동력 칸 */
function apCell(o){if(!o||o.status!=='active')return '-';const m=offAPMax(o),a=Math.max(0,o.ap||0);return `<span class="ap-cell${a<=0?' none':''}" title="이번 달 남은 행동력 ${a} / 한 달 ${m} = ${apParts(o).map(x=>x[0]+' '+(x[1]>0?'+':'')+x[1]).join(' · ')}">⚡${a}<small>/${m}</small></span>`;}
function apOthersTag(){if(!G||isWander()||!usesAP(G.player))return '';const road=onRoad(),n=apLeftAll()-(road?0:Math.max(0,(meOf()||{}).ap||0));if(road)return `<small class="ap-others" style="color:#ffcf8a" title="이동하거나 출정한 동안에는 내 행동력을 쓸 수 없습니다${n>0?` · 인재들 남은 행동력 ${n}`:''}">길 위라 쓸 수 없음</small>`;return (n>0?`<small class="ap-others" title="내게 딸린 인재들이 이번 달 더 할 수 있는 일의 합 — 명령을 맡기면 그들의 행동력을 씁니다">인재들 남은 행동력 ${n}</small>`:'');}
{const _sv=offSortVal;offSortVal=function(o,k){if(k==='ap')return (o.ap||0)*10+offAPMax(o);return _sv(o,k);};}
/* 일할 사람이 없을 때 까닭에 '행동력을 다 씀' */
{const _nw=noOffWhy;noOffWhy=function(rid){const s=_nw(rid);const L=officersOf(G.player).filter(o=>o.status==='active'&&o.location===rid&&!o.marching&&!o.travel&&!(o.injured>0)&&(o.ap||0)<=0&&canBoss(o)&&!(G.deleg||[]).some(d=>d.off===o.id));
  if(!L.length)return s;return L.map(o=>`${esc(o.name)}${o.id===G.me?'(나)':''} — 이번 달 행동력을 다 씀`).join(' · ')+' · '+s;};}
const pickOff=id=>{const me=meOf(),L=freeOfficers(G.player,UI.region).filter(o=>(o.ap||0)>0&&canBoss(o)),s=(UI.offPick||{})[id];return L.find(x=>x.id===s)||L.find(x=>x.id===G.me)||L[0]||null;};
/* 징병·부대 훈련 단추: 고를 인물(또는 먼저 골라질 인물)의 행동력 */
function pickAP(id){if(!G||!usesAP(G.player))return 9;const rid=UI.region,me=meOf();const L=freeOfficers(G.player,rid).filter(o=>(o.ap||0)>0&&canBoss(o));if(!L.length)return 0;const s=(UI.offPick||{})[id];const o=L.find(x=>x.id===s)||L.find(x=>x.id===G.me)||L[0];return o.ap||0;}
{const _dr=delegRefresh;delegRefresh=function(sel){if(sel&&/^off-(drill|recruit)$/.test(sel.id)){renderPlace();return;}return _dr.apply(this,arguments);};}
/* 태수 권한 고르기 */
function authHTML(r){if(!isKing())return '';const a=authOf(r);
  return `<div class="auth-row"><b class="small">태수 권한</b>${Object.entries(AUTH).map(([k,x])=>`<button class="small${a===k?' primary':''}" title="${x.d}" onclick="setAuth('${k}')">${x.ic} ${x.n}</button>`).join('')}
    <label class="small"><input type="checkbox" ${G.authAsk?'checked':''} onchange="G.authAsk=this.checked;toast(this.checked?'태수가 출정하기 전에 묻습니다 (모든 고을)':'태수가 묻지 않고 출정합니다')"> 출정 전에 나에게 묻기</label>
    <p class="small muted">${AUTH[a].d}. 정전·동맹 중인 나라는 치지 않고, 고을에 병사 300 이상을 남깁니다. 태수의 지력이 낮으면 적의 힘을 잘못 볼 수 있습니다.</p></div>`;}
function setAuth(k){const r=R(UI.region);if(!r||!AUTH[k])return;r.auth=k;toast(`${r.displayName} 태수 권한: ${AUTH[k].ic} ${AUTH[k].n}`);renderPlace();}
/* 출정 전에 묻기: 달이 넘어간 뒤 태수들의 청을 하나씩 */
async function authAskFlow(){const L=(G.authProps||[]).splice(0);for(const p of L){const r=R(p.rid),t=R(p.to),gov=OFF(p.gov);if(!r||r.owner!==G.player||!t||t.owner===G.player||!gov||gov.status!=='active')continue;
  const v=await ask('📜 태수의 출정 청',`<p><b>${esc(gov.name)}</b>(${esc(r.displayName)} 태수)이(가) ${p.why} <b>${esc(t.displayName)}</b>(${esc(t.owner)})을(를) 치겠다고 청합니다.</p><p>보낼 병력 <b>${fmt(troopsSum(p.send))}</b>명 · 태수가 본 우리 힘 약 <b>${p.ratio.toFixed(1)}배</b></p>`,[{label:'안 된다',value:false},{label:'허락한다',value:true,cls:'primary'}]);
  if(!v){logMsg(`${gov.name}의 출정 청을 물리쳤다.`);continue;}const pa=G.aiPhase;G.aiPhase=true;let res;try{res=orderMarch(G.player,p.rid,p.to,p.send,p.offs,p.gear,p.food);}finally{G.aiPhase=pa;}
  toast(res.msg,3500);if(res.ok)logMsg(`📜 ${gov.name}이(가) 허락을 받고 ${t.displayName}(으)로 출정했다`,'war');}if(L.length)refreshAll();}
{const _of=orderFlow;orderFlow=async function(){await _of.apply(this,arguments);await authAskFlow();};}

/* 고을 화면의 권한 줄: 방침에 따른 전쟁 태도 + 묻기 */
authHTML=function(r){if(!isKing())return '';const a=authOf(r),p=r.policy||'balance';
  return `<div class="auth-row"><span class="small">${p==='manual'?'':POLICY_DESC[p]||''}</span><span class="small">전쟁: <b>${AUTH[a].ic} ${a==='home'?'출정하지 않음':a==='counter'?'반격만':'스스로 출정·계략'}</b></span>
    <label class="small"><input type="checkbox" ${G.authAsk?'checked':''} onchange="G.authAsk=this.checked"> 출정 전에 나에게 묻기</label><button class="small" onclick="delegMap()">🗺 다른 고을 방침 (지도에서 고르기)</button></div>`;};



/* ---------- 고을 방침: 지도에서 고을을 누르고 → 방침을 고른다 ---------- */
function delegRegs(){return regionsOf(G.player).filter(r=>r.id!==myRegionId());}
const polIcon=r=>{const p=r.policy||'balance';return p==='manual'?'✋':(POLICIES[p]||'⚖').split(' ')[0];};
function delegMap(){if(!isKing()){toast('고을 방침은 왕이 정합니다');return;}const regs=delegRegs();if(!regs.length){toast('맡길 고을이 없습니다 (내가 있는 고을은 직접 다스립니다)');return;}
  UI.pickOnMap({title:'고을 방침',valid:regs.map(r=>r.id),color:'#ffd54a',deleg:true,onPick:id=>delegPolicyModal(id),onCancel:()=>delegDone()});}
function delegPolicyModal(id){const r=R(id);if(!r||r.owner!==G.player)return delegMap();const cap=G.nations[G.player].capital,g=r.governor?OFF(r.governor):null,p=r.policy||'balance';
  const border=neighborsOf(r.id).some(x=>R(x).owner!==G.player&&atWar(G.player,R(x).owner));
  const war=x=>{const a=authOf(x);return a==='home'?'출정하지 않음':a==='counter'?'🛡 쳐들어온 적에게 반격만':'⚔ 스스로 출정·계략';};
  const cards=[...Object.entries(POLICIES),['manual','✋ 맡기지 않음']].map(([k,l])=>`<button class="dg-pol${p===k?' on':''}" data-p="${k}"><b>${l}</b><small>${k==='manual'?'태수에게 맡기지 않습니다. 전에 정해 둔 상시 임무만 이어집니다':POLICY_DESC[k]}</small></button>`).join('');
  modal(`<h2>🏯 ${esc(r.displayName)} <span class="small muted">${r.id===cap?'도읍 · ':''}${border?'⚑ 국경 · ':''}태수 ${g&&g.status==='active'?esc(g.name)+` (정${ST(g,'pol')} 지${ST(g,'int')})`:'없음'}</span></h2>
    <p class="small">병력 ${fmt(troopsSum(r.troops))} · 농업 ${Math.round(r.agri)}/${agriCap(r)} · 상업 ${Math.round(r.comm)}/${commCap(r)} · 민심 ${Math.round(r.loyalty)} · 전쟁: <b>${war(r)}</b></p>
    <div class="dg-pols">${cards}</div>
    <label class="small" style="display:block;margin-top:8px"><input type="checkbox" id="auth-ask" ${G.authAsk?'checked':''}> 태수가 출정하기 전에 나에게 묻기 (모든 고을)</label>
    <div class="modal-btns"><button id="dg-done">끝내기</button><button class="primary" id="dg-more">🗺 다른 고을 고르기</button></div>`,box=>{
    box.querySelectorAll('.dg-pol').forEach(b=>b.onclick=()=>{r.policy=b.dataset.p;toast(`${r.displayName}: ${b.dataset.p==='manual'?'✋ 맡기지 않음':POLICIES[b.dataset.p]}`);closeModal();delegMap();});
    box.querySelector('#auth-ask').onchange=e=>{G.authAsk=e.target.checked;};
    box.querySelector('#dg-done').onclick=()=>delegDone();box.querySelector('#dg-more').onclick=()=>{closeModal();delegMap();};});}
function delegDialog(sel){if(sel)return delegPolicyModal(sel);return delegMap();}
/* 위임 고르는 동안: 고을마다 지금 방침 아이콘을 띄운다 */
{const _mr=mapRender;mapRender=function(dt){_mr(dt);try{if(!UI.mapPick||!UI.mapPick.deleg||!MV.V)return;const ctx=MV.ctx,V=MV.V,K=MK;ctx.setTransform(V.s,0,0,V.s,-V.x0*V.s,-V.y0*V.s);
  ctx.textAlign='center';ctx.textBaseline='middle';for(const id of UI.mapPick.valid){const r=R(id),P=MAP_DEF.regions[id-1];if(!r||!P)continue;const q=1/V.s,x=P.x,y=P.y-26*q,s=11*q;/* 화면에서 늘 22px */
    ctx.fillStyle='rgba(30,22,10,.88)';roundRect(ctx,x-s,y-s,s*2,s*2,5*q);ctx.fill();ctx.strokeStyle=authOf(r)==='active'?'#ff8a5a':authOf(r)==='counter'?'#9fc7ff':'rgba(255,220,140,.7)';ctx.lineWidth=2*q;ctx.stroke();
    ctx.font=`${14*q}px "Segoe UI Emoji","Malgun Gothic",sans-serif`;ctx.fillStyle='#fff';{const pi=img(UIC_DIR+UIC_FILE[POL_IC[r.policy||'balance']||'plEven']+'.webp');if(pi)ctx.drawImage(pi,x-9*q,y-9*q,18*q,18*q);else ctx.fillText(polIcon(r),x,y+q);}}}catch(e){}};}

/* ---------- 실시간 일기토 판: 체력·기력, 조작 안내, 마우스 단추 ---------- */
{const _fh=UI.fieldDuelHud;UI.fieldDuelHud=()=>{const D=B&&B.duel;if(!D||!D.rt){D&&(D._rtHud=false);return _fh();}
  let el=$('bt-duel');$('battle').classList.add('dueling');if(!el){el=document.createElement('div');el.id='bt-duel';$('battle').appendChild(el);}el.hidden=false;el.classList.add('rt');
  const A=D.a,E=D.b,side=(u,i,col)=>`<div class="fd-side">${portraitHTML(u.officer,44)}<div><b>${esc(u.officer.name)}</b>${duelMe(u)}<span class="small muted"> 무력 ${genWar(u)}</span>
    <div class="fd-hp"><i id="rt-hp${i}" style="width:100%;background:${col}"></i><b id="rt-hpn${i}">100</b></div><div class="fd-st"><i id="rt-st${i}"></i></div></div></div>`;
  const me=!(D.auto||B.watch||D.view);
  const msg=D.phase==='end'?(D.win===A?`🏆 ${esc(E.officer.name)}을(를) 꺾었다!`:`💥 ${esc(A.officer.name)}이(가) 졌다…`):D.phase==='approach'?'두 장수가 진 앞으로 나온다… 병사들이 물러나 둘러선다':me?'적의 <b>예비 동작</b>(번쩍임·<b style="color:#ff7a5a">!</b>)을 보고 막거나 피하세요. 맞기 직전에 막으면 <b>받아치기</b>':D.view?'👁 '+mduWho(D):'👁 싸움을 맡기고 지켜보는 중';
  el.innerHTML=`<div class="fd-top">${B.spec.flip?side(E,1,'#7fd16a'):side(A,0,'#7fd16a')}<div class="fd-vs">VS<small id="rt-time"></small></div>${B.spec.flip?side(A,0,'#e0634e'):side(E,1,'#e0634e')}</div><div class="fd-msg">${msg}</div>
    <div class="fd-btns rt-btns">${me&&D.phase!=='end'?[['left','◀','A'],['right','▶','D'],['light','⚔ 베기','J'],['heavy','💥 강타 (누르고 있다 떼기)','K'],['block','🛡 막기 (누르고 있기)','L'],['dodge','💨 피하기','Space']].map(([k,l,key])=>`<button class="duel-mv rt-b" data-rt="${k}"><kbd>${key}</kbd>${l}</button>`).join(''):''}
      ${D.phase!=='end'&&!D.view?`<button class="small${D.auto?' on':''}" data-fdauto title="T">${D.auto?'🎮 직접 싸우기 (T)':'👁 맡기고 관전 (T)'}</button>`:''}</div>`;
  el.querySelectorAll('[data-rt]').forEach(b=>{const k=b.dataset.rt;const dn=e=>{e.preventDefault();rtDuelBtn(k,true);b.classList.add('on');},up=e=>{rtDuelBtn(k,false);b.classList.remove('on');};
    b.addEventListener('pointerdown',dn);b.addEventListener('pointerup',up);b.addEventListener('pointerleave',up);});
  const au=el.querySelector('[data-fdauto]');if(au)au.onclick=()=>rtDuelAuto();D._rtHud=true;UI.rtDuelHudTick();};}
UI.rtDuelHudTick=()=>{const D=B&&B.duel;if(!D||!D.rt||!D.fa)return;[D.fa,D.fb].forEach((F,i)=>{const h=$('rt-hp'+i),n=$('rt-hpn'+i),s=$('rt-st'+i);if(h)h.style.width=Math.max(0,F.hp)+'%';if(n)n.textContent=Math.max(0,Math.round(F.hp));
  if(s){s.style.width=F.sta+'%';s.style.background=F.exh?'#8a6a6a':'#f2c94c';}});const t=$('rt-time');if(t)t.textContent=D.phase==='fight'?Math.max(0,Math.ceil(RTD.limit-D.ft))+'초':'';};

/* 왕의 집무실 아이콘 (에셋 19_왕의집무실, 128px) */
const COURT_IC={gold:'01_금전',food:'02_식량',talent:'03_인재',policy:'04_일_방침',rank:'05_관등_대우',diplomacy:'06_외교',expedition:'07_출정',transport:'08_수송',delegateTown:'09_고을_위임',scheme:'10_계략',treasury:'11_보물고',report:'12_보고',townStatus:'13_고을_현황'};
function cic(k,cls){return COURT_IC[k]?`<img class="cic${cls?' '+cls:''}" src="${encodeURI(ASSET+'19_왕의집무실/'+COURT_IC[k]+'.webp')}" alt="">`:'';}

/* ---------- 시나리오 난이도 (다시 짬): 나라마다 힘 = 병력 × 인재 · 성벽 + 땅(북방은 가볍게) + 이름난 장수
   맞닿은 나라 가운데 동맹이 아닌 나라를 동맹끼리 묶어(한 덩어리로 덤빈다) 가장 센 덩어리 + 나머지의 3할을 위협으로 본다 ---------- */
var _scenPowCache;
function scenPower(sc){if(!_scenPowCache)_scenPowCache=new Map();if(_scenPowCache.has(sc))return _scenPowCache.get(sc);const P={};const get=n=>P[n]||(P[n]={regs:0,land:0,W:0,troops:0,wall:0});
  for(const d of MAP_DEF.regions){const o=sc.owners[d.id]||d.owner;if(o==='중립')continue;const node=NODE_INFO[d.nodeType],minor=!MAJORS.includes(scenBase(sc,o)),hab=habOf(d),xm=(sc.extra&&sc.extra[o]&&sc.extra[o].troopMul)||1;
    let w=1;try{w=northRough(d)?.45:isNorth(d)?.7:1;}catch(e){}const p=get(o);p.regs++;p.land+=landWt(d.id);p.W+=w*landWt(d.id);p.troops+=node.troops*(xm>1?1:.4+.6*hab)*wideMul(d,o)*(minor&&xm===1?minorMen(o):1)*xm;p.wall+=node.wall;}
  for(const n in P){const p=P[n],fam=(sc.famous&&sc.famous[n])||[];p.offs=1+fam.length+(sc.virt&&sc.virt[n]!=null?sc.virt[n]:baseOfficerCount(scenBase(sc,n),p.regs,fam.length));
    const star=fam.reduce((a,f)=>{const s=f.stats||{};return a+Math.max(0,((s.war||60)+(s.lead||60)+(s.int||60)-200)/60);},0);/* 이름난 장수·책사의 무게 */
    p.cover=Math.min(1.2,p.offs/Math.max(1,p.regs*.6));p.power=(p.troops/1000)*(.8+.3*p.cover)*(1+p.wall/p.regs/500)+.6*p.W+star*.6;}
  _scenPowCache.set(sc,P);return P;}
function scenDifficulty(sc,n){const P=scenPower(sc),me=P[n];if(!me)return {s:3,word:'보통',stars:'★★★☆☆',why:''};
  const allied=(a,b)=>(sc.alliances||[]).some(p=>p.includes(a)&&p.includes(b));const ownOf=d=>sc.owners[d.id]||d.owner;
  /* 얼마나 사나운가: 백제·신라 1, 시나리오가 정한 값, 그 밖의 작은 나라 .35 */
  const aggro=x=>{const v=(sc.aggro&&sc.aggro[x]!=null)?sc.aggro[x]:(sc.extra&&sc.extra[x]&&sc.extra[x].aggro!=null)?sc.extra[x].aggro:isMajor(x)?1:.35;return v;};
  /* 적이 여러 나라와 맞닿아 있으면 힘이 나뉜다: 그 나라 국경 고을 가운데 우리와 맞닿은 몫 */
  const front=x=>{let all=0,toMe=0;for(const d of MAP_DEF.regions){if(ownOf(d)!==x)continue;let any=false,me2=false;for(const id of d.neighbors||[]){const y=ownOf(MAP_DEF.regions[id-1]);if(y===x||y==='중립'||allied(x,y))continue;any=true;if(y===n)me2=true;}const lw=landWt(d.id);if(any)all+=lw;if(me2)toMe+=lw;}return all?toMe/all:0;};
  const nb=new Set();for(const d of MAP_DEF.regions){if(ownOf(d)!==n)continue;for(const id of d.neighbors||[]){const o=ownOf(MAP_DEF.regions[id-1]);if(o!==n&&o!=='중립'&&P[o])nb.add(o);}}
  const foes=[...nb].filter(x=>!allied(n,x)),friends=[...nb].filter(x=>allied(n,x));
  const eff=x=>P[x].power*Math.min(1.3,.3+.7*aggro(x))*(.35+.65*front(x));
  /* 적끼리 동맹이면 한 덩어리 */const blocs=[];for(const x of foes){let b=blocs.find(B=>B.some(y=>allied(x,y)));if(b)b.push(x);else blocs.push([x]);}
  const bp=b=>b.reduce((a,x)=>a+eff(x),0);blocs.sort((a,b)=>bp(b)-bp(a));
  const threat=blocs.length?bp(blocs[0])+.3*blocs.slice(1).reduce((a,b)=>a+bp(b),0):0;
  const mine=me.power+.4*friends.reduce((a,x)=>a+P[x].power,0);
  const ratio=threat>0?mine/threat:9;let s=ratio>=2.4?1:ratio>=1.5?2:ratio>=.95?3:ratio>=.55?4:5;
  const total=Object.values(P).reduce((a,p)=>a+p.land,0),share=me.land/Math.max(1,total);
  /* 땅이 넓으면 이웃이 연합해 견제하고 다스리는 비용이 든다 */const big=(share>=.35?1:0)+(me.land>25?1:0);s+=big;
  s=Math.max(1,Math.min(5,s));if(sc.diff&&sc.diff[n])s=sc.diff[n];
  const top=blocs[0]?blocs[0].join('·'):'없음';
  const why=`가장 큰 위협: ${top}${blocs.length>1?' (그 밖에 '+blocs.slice(1).map(b=>b.join('·')).join(', ')+')':''} · 우리 힘 ${ratio>=9?'—':ratio.toFixed(1)+'배'} — 병력·인재·성벽·땅, 적의 사나움과 다른 전선에 나뉜 힘으로 어림${share>=.35?' · 땅이 넓어 견제를 받음':''}${me.land>25?' · 다스리는 비용':''}${friends.length?' · 동맹 '+friends.join('·'):''}`;
  return {s,word:['','쉬움','조금 쉬움','보통','어려움','매우 어려움'][s],stars:'★'.repeat(s)+'☆'.repeat(5-s),why,ratio};}

/* 가상 시나리오에서 같은 나라를 여럿 두면 문화(바탕 나라)를 따른다 */
function scenBase(sc,n){const b=(sc&&sc.extra&&sc.extra[n]&&sc.extra[n].base)||LATE_BASE[n]||n;return LATE_BASE[b]||b;}

/* 지도에서 고르는 중에 대화상자(사신·보고 등)가 뜨면 고르기를 그만둔다 — 띠의 「취소」가 창에 가려 눌리지 않던 문제 */
{const _m=modal;modal=function(){if(UI.mapPick){if(UI.mapPick.stay)UI.mapPick.onCancel=null;UI.cancelPick();}return _m.apply(this,arguments);};}

/* 부대 나누기: ✂ 떼어 내기(병사 수) · ➗ 여러 부대로 고르게 나누기(부대 수) */
function squadSplitUI(rid,k,i,mode){const r=R(rid),a=squadsOf(r,k),tot=a[i]?a[i].n:0;if(tot<20){toast('나눌 만큼 병사가 없습니다');return;}
  mode=mode||UI.sqSplitMode||'cut';UI.sqSplitMode=mode;const max=Math.floor((tot-10)/10)*10,def=Math.floor(tot/20)*10,maxN=Math.max(2,Math.min(10,Math.floor(tot/10)));
  const tabs=`<div class="sp-tabs"><button class="small${mode==='cut'?' on':''}" data-m="cut">✂ 병사 수만큼 떼어 내기</button><button class="small${mode==='even'?' on':''}" data-m="even">➗ 여러 부대로 고르게</button></div>`;
  const body=mode==='cut'?`<div class="sp-row"><input id="sp-n" type="number" min="10" max="${max}" step="10" value="${def}"> 명 떼어 냄 <input id="sp-r" type="range" min="10" max="${max}" step="10" value="${def}"></div>
    <div class="sp-q">${[['절반',def],['⅓',Math.floor(tot/30)*10],['¼',Math.floor(tot/40)*10],['100',100],['200',200],['500',500]].filter(([t,v])=>v>=10&&v<=max).map(([t,v])=>`<button class="small" data-v="${v}">${t}</button>`).join('')}</div>`
    :`<div class="sp-row"><input id="sp-n" type="number" min="2" max="${maxN}" step="1" value="2"> 개 부대로 나눔 <input id="sp-r" type="range" min="2" max="${maxN}" step="1" value="2"></div>
    <div class="sp-q">${[2,3,4,5,6,8,10].filter(v=>v<=maxN).map(v=>`<button class="small" data-v="${v}">${v}개</button>`).join('')}</div>`;
  modal(`<h2>✂ ${esc(UT[k].name)} ${i+1}부대 나누기</h2><p class="small muted">지금 ${fmt(tot)}명 (10명 단위).</p>${tabs}${body}
    <p class="small" id="sp-res"></p><div class="modal-btns"><button onclick="closeModal()">그만두기</button><button class="primary" id="sp-go">✂ 나누기</button></div>`,box=>{
    box.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>squadSplitUI(rid,k,i,b.dataset.m));
    const n=box.querySelector('#sp-n'),rg=box.querySelector('#sp-r'),res=box.querySelector('#sp-res');
    const fix=mode==='cut'?v=>clampN(Math.round((+v||0)/10)*10,10,max):v=>clampN(Math.round(+v||2),2,maxN);
    const show=()=>{const v=fix(n.value);if(mode==='cut'){res.innerHTML=`남는 부대 <b>${fmt(tot-v)}</b>명 · 새 부대 <b>${fmt(v)}</b>명`;return;}const p=evenParts(tot,v);res.innerHTML=`<b>${p.length}개 부대</b>: ${p.map(fmt).join(' · ')}명`;};
    n.oninput=()=>{rg.value=fix(n.value);show();};n.onchange=()=>{n.value=fix(n.value);rg.value=n.value;show();};rg.oninput=()=>{n.value=rg.value;show();};
    box.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{n.value=rg.value=b.dataset.v;show();});
    n.onkeydown=e=>{if(e.key==='Enter')box.querySelector('#sp-go').click();};
    box.querySelector('#sp-go').onclick=()=>{const v=fix(n.value);closeModal();clearSqChk(rid,k);squadDo(()=>mode==='cut'?squadSplit(rid,k,i,v):squadSplitN(rid,k,i,v));};show();setTimeout(()=>{n.focus();n.select();},30);});}
/* tot명을 n개로 고르게 (10명 단위, 나머지는 앞 부대부터 10명씩) */
function evenParts(tot,n){const units=Math.floor(tot/10),b=Math.floor(units/n),extra=units-b*n;const p=[];for(let j=0;j<n;j++)p.push((b+(j<extra?1:0))*10);p[0]+=tot-units*10;return p.filter(x=>x>0);}
function squadSplitN(rid,k,i,n){const r=R(rid),a=squadsOf(r,k);if(!a[i])return {ok:false,msg:'나눌 부대가 없습니다'};const d0=a[i].d,x0=a[i],p=evenParts(a[i].n,n);
  if(p.length<2||p.some(x=>x<10))return {ok:false,msg:'나누면 한 부대가 10명보다 적어집니다'};a.splice(i,1,...p.map((v,j)=>j===0?{...x0,n:v}:{n:v,d:d0}));r.squads[k]=a;
  return {ok:true,msg:`${UT[k].name} ${i+1}부대를 ${p.length}개 부대로 나눴다 (${p.map(fmt).join('·')}명)`};}
/* 합치기: 체크한 부대들을 첫 부대 자리에 모은다 (한 부대 최대 SQUAD_MAX, 넘으면 다음 부대로) */
function sqCheck(key,i,on){UI.sqChk=UI.sqChk||{};const s=UI.sqChk[key]=UI.sqChk[key]||new Set();if(on)s.add(i);else s.delete(i);
  const [rid,k]=key.split('|'),b=$('sqm-'+rid+'-'+k);if(b){b.disabled=s.size<2;b.textContent='⛓ 고른 부대 합치기'+(s.size?` (${s.size})`:'');}const db=$('sqd-'+rid+'-'+k);if(db)db.innerHTML=drillBtnHTML(R(+rid),k);
  const cb=document.querySelector(`.sq-cb[onchange*="'${key}',${i},"]`);if(cb)cb.closest('.sq-row').classList.toggle('chk',on);}
function clearSqChk(rid,k){if(UI.sqChk)delete UI.sqChk[rid+'|'+k];}
function squadMergeMany(rid,k,idx){const r=R(rid),a=squadsOf(r,k);idx=[...new Set(idx)].filter(i=>a[i]!=null).sort((x,y)=>x-y);
  if(idx.length<2)return {ok:false,msg:'합칠 부대를 두 개 이상 고르세요'};const tot=idx.reduce((s,i)=>s+a[i].n,0),dm=Math.round(idx.reduce((s,i)=>s+a[i].n*a[i].d,0)/Math.max(1,tot)*10)/10,parts=[];let left=tot;while(left>0){const n=Math.min(SQUAD_MAX,left);parts.push(n);left-=n;}
  const out=[];a.forEach((n,i)=>{if(i===idx[0]){const c0=idx.map(j=>a[j]).find(x=>x.c);out.push(...parts.map((v,j)=>j===0&&c0?{n:v,d:dm,c:c0.c,h:c0.h||0}:{n:v,d:dm}));}else if(!idx.includes(i))out.push(n);});r.squads[k]=out;squadsOf(r,k);
  return {ok:true,msg:`${UT[k].name} ${idx.map(i=>(i+1)+'부대').join('·')}을(를) 합쳐 ${parts.length===1?fmt(parts[0])+'명 한 부대':parts.map(fmt).join('·')+'명 '+parts.length+'개 부대'}로 만들었다 (훈련도 ${Math.round(dm)})`};}
function squadMergeChecked(rid,k){const s=(UI.sqChk&&UI.sqChk[rid+'|'+k])||new Set();const idx=[...s];clearSqChk(rid,k);squadDo(()=>squadMergeMany(rid,k,idx));}


/* 오른쪽 판: 남의 고을을 골랐을 때 그 나라와의 외교 */
function sideDiploHTML(n){const B2=G.nations[n];
  if(n==='중립'||!B2||!B2.alive||!realNation(n))return `<div class="card sd-empty"><h3>🏞 빈 땅 (호족)</h3><div class="small muted">어느 나라에도 속하지 않은 땅입니다. 군대를 보내 차지하거나, 방랑군이면 거병할 수 있습니다.</div></div>`;
  const rel=Math.round(B2.relations[G.player]||0),t=treaty(G.player,n),k=kingOf(n),col=NATIONS[n]?NATIONS[n].color:'#ccc',king=isKing();
  const tl=t?(typeof treatyLabel==='function'?treatyLabel(n):t)+(t==='정전'?` (${G.nations[G.player].treaties[n].until-G.turn}달)`:''):'전쟁 가능';
  const btn=(a,ic,t2,cls='')=>`<button class="small${cls?' '+cls:''}" data-sd="${a}" ${king?'':'disabled'}>${ic} ${t2}</button>`;
  let acts=btn('gift','🎁','선물')+btn('trade','🔁','교역');
  acts+=t?btn('war',t==='속국'?'🏴':'💔',t==='속국'?(lordOf(n)===G.player?'속국 내치기':'독립 선언'):'관계 파기','danger'):btn('truce','🕊','정전 제의');if(!t||t==='정전')acts+=btn('peace','🌿','화친');
  if(t!=='동맹'&&t!=='속국')acts+=btn('ally','🤝','동맹 제의');
  if(typeof vassalOK==='function'){const v=vassalOK(n);if(v.vassal)acts+=btn('vassal','⛓','속국 요구');if(v.annex)acts+=btn('annex','👑','합병 요구');}
  setTimeout(()=>{const s=$('side');if(!s)return;s.querySelectorAll('[data-sd]').forEach(b=>b.onclick=()=>sideDiploDo(n,b.dataset.sd));},0);
  return `<div class="card sd-diplo" style="border-left:3px solid ${col}"><h3><span style="color:${col}">⚑</span> ${esc(n)}와(과)의 외교</h3>
    <div class="nd-head">${k?portraitHTML(k,40):''}<div><b>${k?esc(k.name):'왕 모름'}</b> <span class="small muted">왕</span>
      <div class="small">${natKnow(n).line}</div>
      <div class="small">관계 <b style="color:${rel>=30?'#9fd68a':rel<=-30?'#ff9a8a':'#e8d3a6'}">${rel}</b> · <b style="color:#9fc4ff">${tl}</b></div></div></div>
    <div class="btnrow sd-acts">${acts}</div>
    <div class="small muted">${king?`모두 사신이 직접 가서 전합니다 (남은 행동력 ${G.nations[G.player].ap}).`:`외교는 왕이 합니다. <a href="#" onclick="envVolDialog('${n}');return false">📜 사신을 자청하기</a> ·`} <a href="#" onclick="nationDiplo('${n}');return false">자세히 ▸</a></div></div>`;}
async function sideDiploDo(n,a){if(a==='gift'){giftDialog2(n);return;}if(a==='trade'){tradeDialog(n);return;}
  if(a==='war')return msCut(n,closeModal);
  if(ENVK[a])return envSendDialog(n,a,closeModal);const res=diplomacy(G.player,n,a,a==='truce'||a==='ally'?100:0);toast(res.msg,3000);resSfx(res,'deal');logMsg(res.msg,'event');refreshAll();}
