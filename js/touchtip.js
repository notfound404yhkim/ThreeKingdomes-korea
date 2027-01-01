/* ============================================================================
   손가락으로 보는 설명: 마우스를 올려야 보이던 글을 손가락으로도 본다
   - 지도: 고을을 한 번 누르면 그 고을 설명이 뜨고, 같은 고을을 한 번 더 누르면 창이 열리거나(평소) 그 고을로 정해진다(고르는 중)
   - 특기·보물 같은 설명 글이 단추나 줄 안에 있으면, 처음 누를 때는 설명만 보이고 한 번 더 누르면 그 단추가 눌린다
   - 그 밖에 설명이 달린 단추는 꾹 누르면 설명만 보인다
   ============================================================================ */
const TT={id:null,el:null};
const ttOff=()=>{if(TT.id!=null){TT.id=null;UI.mapHover(null);}};
function ttMap(id,e,note){const x=e.clientX,y=e.clientY;TT.id=id;setTimeout(()=>{if(TT.id!==id||UI.screen!=='strategy')return;UI.mapHover(id,{clientX:x,clientY:y});const tip=$('map-tip'),box=$('map').getBoundingClientRect();tip.insertAdjacentHTML('beforeend',`<div class="mt-note tt-n">👆 ${note}</div>`);const h=tip.offsetHeight,t=y-box.top;tip.style.left=Math.max(6,Math.min(box.width-tip.offsetWidth-6,x-box.left-tip.offsetWidth/2))+'px';tip.style.top=Math.max(6,t-h-26>4?t-h-26:Math.min(box.height-h-6,t+26))+'px';},30);}
{const _mc=UI.mapClick;UI.mapClick=function(id,e){if(!id||!e||e.pointerType!=='touch'||!G){ttOff();return _mc.apply(this,arguments);}const P=UI.mapPick;
    if(P&&!P.valid.has(id)){const r=_mc.apply(this,arguments);if(UI.mapPick)ttMap(id,e,'빛나는 고을 가운데에서 고르세요');return r;}
    if(TT.id===id){ttOff();return _mc.apply(this,arguments);}
    if(!P){if(typeof slOn==='function'&&slOn())slClose();MV.sel=id;if(typeof closeQuick==='function')closeQuick();}sfx('click',{vol:.5});ttMap(id,e,P?'한 번 더 누르면 이 고을로 정합니다':'한 번 더 누르면 창이 열립니다');};}
document.addEventListener('pointerdown',e=>{if(TT.id!=null&&e.target!==$('map'))ttOff();},true);
$('map').addEventListener('pointermove',()=>{if(MV.drag&&MV.drag.moved||MV.pinch)ttOff();});
{const CL='button,a,[onclick],.clickable,label,[data-id],[data-o],[data-v],[data-det],[data-k]';let hold=null,eat=0;
  const tipOf=t=>{const e=t&&t.closest&&t.closest('[data-tip],[title]');return e&&(e.classList.contains('skill-tag')||e.classList.contains('ps-tag')||getComputedStyle(e).cursor.includes('help'))?e:null;};
  addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||!e.target.closest)return;const t=tipOf(e.target);if(!t||TT.el!==t)TT.el=TT.el===t?t:null;
    const b=e.target.closest('button[title],button[data-tip],[onclick][title],[onclick][data-tip]');if(!b||t||b.closest('#modal-box [data-ft],#modal-box [data-op],#battle,.sk-box'))return;const x=e.clientX,y=e.clientY;hold={x,y,t:setTimeout(()=>{hold=null;if(!b.isConnected)return;eat=performance.now();if(typeof tchBuzz==='function')tchBuzz(14);tipShow(b);},480)};},true);
  const end=()=>{if(hold){clearTimeout(hold.t);hold=null;}};addEventListener('pointermove',e=>{if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>10)end();},true);for(const k of ['pointerup','pointercancel'])addEventListener(k,()=>{end();if(eat)eat=performance.now();},true);
  addEventListener('click',e=>{if(eat){const ok=performance.now()-eat<700;eat=0;if(ok){e.stopPropagation();e.preventDefault();return;}}
    if(typeof tchOn!=='function'||!tchOn()||e.pointerType&&e.pointerType!=='touch'||!e.target.closest)return;const t=tipOf(e.target),c=t&&t.closest(CL);if(!t||!c){TT.el=null;return;}if(TT.el===t){TT.el=null;return;}TT.el=t;tipShow(t,'한 번 더 누르면 고릅니다');e.stopPropagation();e.preventDefault();},true);}
