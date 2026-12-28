/* ==========================================================================
   고을 이름 링크 · 창 폭 맞춤
   - 정보 글에 나오는 고을 이름을 누르면 전략 지도가 그 고을로 옮겨 가 고리로 알려 준다 (mapfind.js townFocus)
     대상: 전략 지도 오른쪽 창·보고 줄, 고을 화면의 정보, 보고·인물 정보·이달의 일 창. 단추·선택 칸·제목 안의 이름은 그대로 둔다
   - 위쪽 막대의 숫자와 표가 자리보다 넓으면 잘리지 않게 조금 줄인다
   ========================================================================== */
const TN_AT=['side','logbar','rg-log','place-panel','rg-stats'],TN_SKIP='button,a,select,textarea,input,summary,label,[onclick],h1,h2,h3,.tn,.no-tn,svg,canvas';
let TN_RE=null,TN_KEY='',TN_ID={};
function tnRe(){const k=G.regions.map(r=>r.displayName).join('|');if(k===TN_KEY)return TN_RE;TN_KEY=k;TN_ID={};for(const r of G.regions)if(r.displayName&&r.displayName.length>1)TN_ID[r.displayName]=r.id;
  const q=Object.keys(TN_ID).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
  return TN_RE=new RegExp(`(^|[^가-힣])(${q})(?=$|[^가-힣]|의|에|을|를|이|가|은|는|로|으로|와|과|도|까지|부터|만|태수|성(?![가-힣]))`,'g');}
function townLinks(root){if(!root||typeof G==='undefined'||!G||!G.regions)return;const re=tnRe(),w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),L=[];for(let n;n=w.nextNode();){if(n.nodeValue.length<2||!n.parentElement||n.parentElement.closest(TN_SKIP))continue;re.lastIndex=0;if(re.test(n.nodeValue))L.push(n);}
  const here=UI.screen==='region'?UI.region:null;
  for(const n of L){const s=n.nodeValue,f=document.createDocumentFragment();let i=0,m;re.lastIndex=0;while((m=re.exec(s))){const id=TN_ID[m[2]],at=m.index+m[1].length;if(id===here)continue;f.append(s.slice(i,at));const a=document.createElement('a');a.className='tn';a.dataset.tn=id;a.title=`지도에서 ${m[2]} 보기`;a.textContent=m[2];f.append(a);i=at+m[2].length;}if(i){f.append(s.slice(i));n.replaceWith(f);}}}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a.tn');if(!a||!G||(typeof repStack==='function'&&repStack()))return;e.preventDefault();e.stopPropagation();if(UI.mapPick&&UI.screen==='strategy'){townFocus(+a.dataset.tn);return;}if(!$('modal').hidden)closeModal();townFocus(+a.dataset.tn);sfx('click');},true);
{const obs=new MutationObserver(ms=>{const S=new Set(ms.map(m=>TN_AT.map(id=>$(id)).find(x=>x&&x.contains(m.target))).filter(Boolean));obs.disconnect();try{S.forEach(townLinks);}catch(e){console.error(e);}watch();});
  function watch(){for(const id of TN_AT)if($(id))obs.observe($(id),{childList:true,subtree:true});}watch();}
{const _ld=logDialog;logDialog=function(){const r=_ld.apply(this,arguments);townLinks($('modal-box'));return r;};}
{const _od=officerDetail;officerDetail=function(){const r=_od.apply(this,arguments);townLinks($('modal-box'));return r;};}
{const _ed=eventsDialog;eventsDialog=function(){const r=_ed.apply(this,arguments);townLinks($('modal-box'));return r;};}

// ---------- 창 폭 맞춤 ----------
function resFit(){for(const id of ['tb-res','rg-res']){const b=$(id);if(!b||!b.clientWidth)continue;b.classList.remove('wrap');b.style.setProperty('--rz',1);for(let i=0,z=1;i<4&&b.scrollWidth>b.clientWidth+1&&z>.74;i++){z=Math.max(.74,z*b.clientWidth/b.scrollWidth*.985);b.style.setProperty('--rz',z.toFixed(3));}if(b.scrollWidth>b.clientWidth+1)b.classList.add('wrap');}}
{const _rt=renderTop;renderTop=function(){const r=_rt.apply(this,arguments);try{resFit();}catch(e){}return r;};}
{let w=0;const ob=new ResizeObserver(es=>{const n=es.map(e=>Math.round(e.contentRect.width)).join();if(n===w)return;w=n;requestAnimationFrame(resFit);});for(const id of ['tb-res','rg-res'])if($(id))ob.observe($(id));}
function tableFit(){const b=$('modal-box');if(!b||$('modal').hidden)return;if(typeof tchTables==='function')tchTables();for(const t of b.querySelectorAll('.grid-table')){t.style.zoom='';if(t.classList.contains('tstack'))continue;/* 휴대폰: 줄이지 않고 카드로 */const p=t.parentElement,room=p.clientWidth-(p===b?parseFloat(getComputedStyle(b).paddingLeft)*2:0);if(t.offsetWidth>room+1)t.style.zoom=Math.max(.68,room/t.offsetWidth*.99).toFixed(3);}}
{const _md=modal;modal=function(){const r=_md.apply(this,arguments);try{tableFit();}catch(e){}return r;};}
window.addEventListener('resize',()=>{resFit();tableFit();});
