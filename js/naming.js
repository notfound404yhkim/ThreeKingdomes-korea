/* ============================================================================
   국가명 변경
   - 저장 자료의 나라 열쇠(고구려·백제…)는 그대로 두고, 화면에 보이는 글자만 새 이름으로 바꾼다.
     병종·음악·그림·외교 기록이 모두 옛 열쇠로 이어져 있어서 열쇠를 바꾸면 끊어지기 때문이다.
   - G.nationLabel = {옛이름: 새이름}. 저장에 함께 남는다.
   - 이름 바로 뒤의 조사는 새 이름의 받침에 맞춘다. (「이(가)」 꼴을 하나로 고르는 일은 ui.js가 한다)
   ============================================================================ */
const NM_JOSA=[['이','가'],['을','를'],['은','는'],['과','와']];
const batchimOf=ch=>{const c=(ch||'').charCodeAt(0)-0xAC00;return c>=0&&c<11172?c%28:-1;};
// 앞 글자에 맞는 조사 (모르는 글자면 그대로)
function josaFit(ch,p){const b=batchimOf(ch);if(b<0)return p;const q=p.replace(/[()]/g,'');if(p==='(으)로'||p==='으로'||p==='로')return b===0||b===8?'로':'으로';for(const [x,y] of NM_JOSA)if(q===x||q===y||q===x+y||q===y+x)return b?x:y;return p;}
let _nlKey='',_nlRe=null;
const nationLabels=()=>typeof G!=='undefined'&&G&&G.nationLabel||null;
const nationName=n=>{const L=nationLabels();return L&&L[n]||n;};
function nlRegex(L){const ks=Object.keys(L).sort((a,b)=>b.length-a.length),key=ks.map(k=>k+'>'+L[k]).join('|');if(key===_nlKey)return _nlRe;_nlKey=key;const e=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  // 한 글자 나라(왜·위·당)는 낱말 속 글자와 헷갈리지 않게 뒤에 오는 말까지 본다
  const alt=ks.map(k=>k==='발해'?'발해(?!만 연안|군왕)':k.length>1?e(k):e(k)+'(?=군|의|에|왕|땅|이\\(|가 |는 |를 |와 |와\\(|로 |[^가-힣]|$)').join('|');
  _nlRe=ks.length?new RegExp('(?<![가-힣])('+alt+')(?:(이\\(가\\)|을\\(를\\)|은\\(는\\)|과\\(와\\)|와\\(과\\)|\\(으\\)로|으로|과의|와의|이|가|은|는|을|를|과|와|로)(?![가-힣]))?','g'):null;return _nlRe;}
function nameText(t){const L=nationLabels(),re=t&&L?nlRegex(L):null;return re?t.replace(re,(m,k,p,off,all)=>{const nw=L[k];if(!nw||(nw!==k&&all.startsWith(nw,off)))return m;return nw+(p?(/의$/.test(p)?josaFit(nw.slice(-1),p[0])+'의':josaFit(nw.slice(-1),p)):'');}):t;}
const NAME_SKIP=new Set(['SCRIPT','STYLE','TEXTAREA','INPUT']);
// 이름이 <b> 안에 있고 조사가 바로 뒤에 따로 있으면 그 조사도 맞춘다
function nameTail(n,ch){let p=n;for(let i=0;i<3&&p&&!p.nextSibling;i++)p=p.parentNode;const x=p&&p.nextSibling;if(x&&x.nodeType===3)x.nodeValue=x.nodeValue.replace(/^(으로|이|가|은|는|을|를|과|와|로)(?![가-힣])/,q=>josaFit(ch,q));}
function nameNode(n){const t=n.nodeValue;if(!t||!nationLabels()||!/[가-힣]/.test(t))return;const pn=n.parentNode;if(!pn||NAME_SKIP.has(pn.nodeName)||pn.closest&&pn.closest('.no-name'))return;const s=nameText(t);if(s===t)return;
  if(pn.nodeName==='OPTION'&&!pn.hasAttribute('value'))pn.setAttribute('value',t.trim());n.nodeValue=s;const L=nationLabels();if(L[t.trim()])nameTail(n,s.trim().slice(-1));}
function nameScan(root){if(!root)return;if(root.nodeType===3){nameNode(root);return;}if(root.nodeType!==1||NAME_SKIP.has(root.nodeName))return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),l=[];let n;while((n=w.nextNode()))l.push(n);l.forEach(nameNode);}
(function(){if(typeof MutationObserver==='undefined')return;new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')nameNode(m.target);else m.addedNodes.forEach(nameScan);}}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
  // 지도·전투 화면의 글자
  const P=CanvasRenderingContext2D.prototype;for(const k of ['fillText','strokeText','measureText']){const f=P[k];P[k]=function(t,...a){if(typeof t==='string'&&nationLabels())t=nameText(t);return f.call(this,t,...a);};}})();
// ---------- 국가명 변경 ----------
function setNationName(n,nw){nw=(nw||'').replace(/\s+/g,' ').trim();const L=G.nationLabel||(G.nationLabel={});if(nw&&!/^[가-힣A-Za-z0-9 ]{1,8}$/.test(nw))return {ok:false,msg:'이름은 한글·영문·숫자 1~8자로 지어 주세요'};
  if(nw&&nw!==n&&(NATION_IDS.some(x=>x!==n&&(x===nw||L[x]===nw))||nw==='중립'))return {ok:false,msg:`이미 「${nw}」이라는 나라가 있습니다`};const was=nationName(n);if(!nw||nw===n){if(was===n)return {ok:false,msg:'이름이 그대로입니다'};delete L[n];}else if(nw===was)return {ok:false,msg:'이름이 그대로입니다'};
  const now=nw||n,k=kingOf(n);// 기록에는 옛 이름과 새 이름이 함께 남게, 먼저 옛 이름을 떼어 적는다
  if(nw&&nw!==n)L[n]=nw;G.nationNames=(G.nationNames||[]).concat({t:`${G.year}.${G.month}`,n,was,now});logMsg(`📜 ${k?k.name:'왕'}이(가) 나라 이름을 새로 정했다. 이제 나라 이름은 「${now}」이다.`,'big');if(typeof MV!=='undefined'){MV.dirty=true;MV.overlayKey='';}return {ok:true,msg:`나라 이름을 「${now}」${josaFit(now.slice(-1),'(으)로')} 바꾸었습니다`};}
function doNationName(reset){const e=$('nn');const r=setNationName(G.player,reset?'':e?e.value:'');toast(r.msg,3500);if(r.ok&&typeof sfx==='function')sfx('click');refreshAll();if(UI.screen==='region')renderPlace();nameScan(document.body);}
// 관청·궁궐의 「이름 변경」: 국가명 변경 / 지명 변경
// 이름은 왕과 그 고을의 태수만 바꾼다
const rnOK=r=>!!r&&!isWander()&&r.owner===G.player&&(isKing()||ruleDomain().has(r.id));
function renameCard(r){if(!rnOK(r))return '';const king=isKing()&&!isWander(),t=king?(UI.rnTab||'region'):'region';
  const tabs=king?`<div class="sp-tabs rel-tabs"><button class="${t==='nation'?'on':''}" onclick="UI.rnTab='nation';renderPlace()">${uic('cmNation')} 국가명 변경</button><button class="${t==='region'?'on':''}" onclick="UI.rnTab='region';renderPlace()">${uic('cmTown')} 지명 변경</button><button class="${t==='flag'?'on':''}" onclick="UI.rnTab='flag';renderPlace()">🚩 국기 변경</button></div>`:'';
  const cur=nationName(G.player);
  return `<div class="cmd"><h4>${uic(king?'pmName':'cmTown')} ${king?'이름 변경':'지명 변경'}<span class="small">${king?'국가명 · 지명 · 국기':''}</span></h4>${tabs}${t==='flag'?`<div class="reign-row">${embHTML(G.player,44)}<div><b>${esc(cur)}의 깃발</b><br><small class="muted">지도의 도읍 옆, 화면 위 나라 이름, 싸움터의 장수 깃발에 걸립니다. 함께 하는 사람들에게도 보입니다.</small></div></div>${embGrid()}`:t==='nation'?`<p class="small muted">지도·외교·기록에 새 이름으로 나옵니다. 병사와 그림은 그대로입니다.</p><div class="line"><input id="nn" value="${esc(cur)}" maxlength="8" style="width:140px"><button class="primary" onclick="doNationName()">바꾸기</button>${cur!==G.player?`<button onclick="doNationName(true)">옛 이름으로</button>`:''}</div>`
    :`<p class="small muted">보이는 이름만 바뀌고 소유권·지형·생산은 그대로입니다. 옛 이름: ${esc(r.originalName)}</p><div class="line"><input id="rn" value="${esc(r.displayName)}" maxlength="8" style="width:140px"><button class="primary" onclick="doRename()">바꾸기</button>${r.displayName!==r.originalName?`<button onclick="doRename(true)">옛 이름으로</button>`:''}</div>`}</div>`;}
