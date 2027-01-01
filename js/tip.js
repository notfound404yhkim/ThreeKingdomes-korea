/* ============================================================================
   설명 풍선: 물음표 모양 커서가 뜨는 글(특기·보물·잠긴 병과 등)에 대면 바로 설명이 뜬다
   - 브라우저 기본 설명(title)은 늦게 뜨거나 안 보일 때가 있어 직접 그린다. 누르거나 터치해도 나온다
   ============================================================================ */
{let el=null,box=null;
const hide=()=>{el=null;if(box)box.hidden=true;};
const find=t=>{const e=t&&t.closest&&t.closest('[title],[data-tip]');return e&&(e.dataset.tip||e.classList.contains('skill-tag')||getComputedStyle(e).cursor.includes('help'))?e:null;};
const showTip=e=>{if(e===el)return;el=e;if(e.title){e.dataset.tip=e.title;e.removeAttribute('title');}if(!e.dataset.tip)return hide();
  if(!box){box=document.createElement('div');box.id='tipbox';document.body.appendChild(box);}const nm=e.classList.contains('skill-tag')?e.textContent.trim():'',tx=e.dataset.tip;
  box.innerHTML=(nm&&!tx.startsWith(nm.replace(/^[^가-힣]+/,''))?`<b>${esc(nm)}</b>`:'')+`<span>${esc(tx)}</span>`;box.hidden=false;
  const r=e.getBoundingClientRect(),w=box.offsetWidth,h=box.offsetHeight;box.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left+r.width/2-w/2))+'px';box.style.top=(r.top-h-8>4?r.top-h-8:Math.min(innerHeight-h-4,r.bottom+8))+'px';};
window.tipShow=(e,note)=>{el=null;showTip(e);if(note&&box&&!box.hidden)box.insertAdjacentHTML('beforeend',`<small>👆 ${note}</small>`);};
document.addEventListener('pointerover',ev=>{const e=find(ev.target);if(e)showTip(e);else if(el)hide();});
document.addEventListener('pointerdown',ev=>{const e=find(ev.target);if(e)showTip(e);else hide();});
addEventListener('scroll',hide,true);addEventListener('blur',hide);
setInterval(()=>{if(el&&!el.isConnected)hide();},400);}
