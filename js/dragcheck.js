/* ============================================================================
   체크를 끌어서 이어 고르기 (체크로 여럿을 고르는 모든 목록)
   - 줄을 누르면 체크가 바뀌고, 누른 채 끌면 지나가는 줄이 모두 같은 상태가 된다. 빨리 끌어도 건너뛰지 않는다.
   - 목록 위아래 끝에 대고 있으면 저절로 넘어간다.
   - 새 목록을 만들 때는 DC_LISTS에 [묶음, 줄, 누르기 시작할 수 있는 곳]만 더하면 된다. 묶음에 data-max가 있으면 그 수까지만.
   - 값이 바뀌면 체크 칸에 change를 일으키므로 화면마다의 계산은 그대로 돈다. 손가락(터치)은 화면 넘기기를 위해 누르기만 된다.
   ============================================================================ */
const DC_LISTS=[['.ev-pick','label.ev-p'],['.check-list','label'],['.msq-list','label.msq'],['.fs-offs','label.fs-off'],['.sq-list','.sq-row'],['.off-table','tr.pickable'],['.od-mlist','label.od-m']];
(function(){
  let D=null,hit=false,upAt=0,K=null;// K: 마지막으로 고른 줄 (방향키로 이어 고르기)
  const kindOf=t=>{if(!t||!t.closest)return null;for(const L of DC_LISTS){const box=t.closest(L[0]),row=box&&t.closest(L[1]);if(row&&box.contains(row))return {L,box,row};}return null;};
  const cbOf=row=>row.querySelector('input[type=checkbox]');
  function put(k,v){const cb=cbOf(k.row);if(!cb||cb.disabled||cb.checked===v)return;const mx=+k.box.dataset.max||0;
    if(v&&mx&&k.box.querySelectorAll('input[type=checkbox]:checked').length>=mx){if(!D||!D.full){if(D)D.full=true;toast(`${k.box.dataset.max}명까지 고를 수 있습니다`);}return;}
    const top=k.box.scrollTop;cb.checked=v;cb.dispatchEvent(new Event('change',{bubbles:true}));
    if(!k.box.isConnected){const nb=document.querySelector(k.L[0]);if(nb){if(k.L[0]==='.ev-pick')pickCols(nb);if(top)nb.scrollTop=top;}}}// 고를 때마다 창을 다시 그리는 곳: 줄 배치와 자리를 바로 되돌린다
  const rowsOf=(L,box)=>[...box.querySelectorAll(L[1])].filter(r=>cbOf(r)&&r.offsetParent);
  function mark(k,v){const boxes=[...document.querySelectorAll(k.L[0])];K={L:k.L,bi:boxes.indexOf(k.box),i:rowsOf(k.L,k.box).indexOf(k.row),v};}
  const at=(x,y)=>{const k=kindOf(document.elementFromPoint(x,y));if(k&&k.L===D.L){mark(k,D.v);put(k,D.v);}};
  function sweep(x,y){const dx=x-D.x,dy=y-D.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/8));for(let i=1;i<=n;i++)at(D.x+dx*i/n,D.y+dy*i/n);D.x=x;D.y=y;}
  const scroller=el=>{for(let e=el;e&&e!==document.body;e=e.parentElement)if(e.scrollHeight>e.clientHeight+2&&/auto|scroll/.test(getComputedStyle(e).overflowY))return e;return null;};
  function edge(){if(!D||!D.moved)return;if(!D.box.isConnected)D.box=document.querySelector(D.L[0])||D.box;const s=scroller(D.box);if(!s)return;const b=s.getBoundingClientRect(),y=D.py,up=b.top+26-y,dn=y-(b.bottom-26),d=up>0?-up:dn>0?dn:0;if(!d)return;
    const t=s.scrollTop;s.scrollTop+=Math.sign(d)*Math.min(16,3+Math.abs(d)*.25);if(s.scrollTop!==t)at(Math.min(b.right-24,Math.max(b.left+12,D.px)),Math.min(b.bottom-6,Math.max(b.top+6,y)));}
  const stop=()=>{if(!D)return;clearInterval(D.tm);if(D.moved)upAt=performance.now();D=null;document.body.classList.remove('dc-on');};
  document.addEventListener('pointerdown',e=>{hit=false;stop();if(e.button!==0||e.pointerType==='touch')return;const k=kindOf(e.target);if(!k||e.target.closest('button,select,a,textarea,input:not([type=checkbox]),[data-det]')||(k.L[2]&&!e.target.closest(k.L[2])))return;
    const cb=cbOf(k.row);if(!cb)return;if(cb.disabled)return;
    e.preventDefault();hit=true;D={v:!cb.checked,L:k.L,box:k.box,x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,row:k.row,moved:false};D.tm=setInterval(edge,30);document.body.classList.add('dc-on');mark(k,D.v);put(k,D.v);});
  document.addEventListener('pointermove',e=>{if(!D)return;if(!(e.buttons&1)){stop();return;}D.px=e.clientX;D.py=e.clientY;if(!D.moved&&Math.hypot(e.clientX-D.x,e.clientY-D.y)<5)return;D.moved=true;sweep(e.clientX,e.clientY);});
  document.addEventListener('pointerup',stop);document.addEventListener('pointercancel',stop);addEventListener('blur',stop);
  // 줄을 하나 누른 뒤 ↓·↑: 다음 줄도 같은 상태로
  document.addEventListener('keydown',e=>{if(!K||(e.key!=='ArrowDown'&&e.key!=='ArrowUp'))return;const a=document.activeElement;if(a&&/^(SELECT|TEXTAREA)$/.test(a.tagName)||a&&a.tagName==='INPUT'&&a.type!=='checkbox')return;
    const box=document.querySelectorAll(K.L[0])[K.bi];if(!box||!box.offsetParent){K=null;return;}const R0=rowsOf(K.L,box);let i=K.i;const d=e.key==='ArrowDown'?1:-1;do i+=d;while(R0[i]&&cbOf(R0[i]).disabled);if(!R0[i])return;e.preventDefault();e.stopPropagation();
    K.i=i;put({L:K.L,box,row:R0[i]},K.v);const nb=box.isConnected?box:document.querySelectorAll(K.L[0])[K.bi],nr=nb&&rowsOf(K.L,nb)[i];if(nr)nr.scrollIntoView({block:'nearest'});},true);
  // 얼굴 그림을 잡고 끌어도 그림 끌기로 바뀌지 않게
  document.addEventListener('dragstart',e=>{if(D||kindOf(e.target))e.preventDefault();});
  document.addEventListener('click',e=>{
    if(performance.now()-upAt<60){upAt=0;hit=false;e.preventDefault();e.stopImmediatePropagation();return;}// 끌기를 끝낸 자리의 단추가 눌리지 않게
    const k=kindOf(e.target);if(hit&&k&&e.detail>0)e.preventDefault();/* 이미 바꾼 체크가 두 번 바뀌지 않게 */
    else if(k&&e.pointerType==='touch'&&k.L[0]==='.off-table'&&!e.target.closest('button,select,a,input,[data-det]')){const cb=cbOf(k.row);if(cb)put(k,!cb.checked);}
    hit=false;},true);
})();
