/* ============================================================================
   마을 화면의 소식 띠: 전략 지도 맨 아래의 상황판을 마을 화면 아래에도 두 줄로 얇게 보인다
   - ▲ 또는 띠의 빈 곳을 누르면 여러 줄로 펼치고, 다시 누르면 접는다. ✕로 감추면 「소식」 단추만 남는다 (다음에도 그대로)
   - 두 번 누르면 알림판을 화면 가득 펼친다 (전략 지도의 알림판도 같다). 다시 두 번 누르거나 ESC로 돌아온다
   ============================================================================ */
{const W=$('rg-news'),L=$('rg-log'),B1=$('rg-log-b'),X=$('rg-log-x'),O=$('rg-log-o'),V=W.parentElement;let top=null,len=-1,g=null,big=false,off=false;try{off=localStorage.getItem('samguk-rglog')==='0';}catch(e){}
const lay=()=>{W.hidden=off;O.hidden=!off;W.classList.toggle('big',big);V.classList.toggle('has-news',!off);B1.textContent=big?'▼':'▲';B1.title=big?'다시 두 줄로 줄입니다':'소식을 더 펼쳐 봅니다';},
  draw=()=>{if(!G||!G.log)return;if(g===G&&top===G.log[0]&&len===G.log.length)return;g=G;top=G.log[0];len=G.log.length;L.innerHTML=G.log.slice(0,40).map(l=>`<div class="log-${l.kind}"><span class="t">${logT(l.t)}</span>${esc(fixJosa(l.s))}</div>`).join('');L.scrollTop=0;try{nameLinks(L);}catch(e){console.error(e);}},
  flip=()=>{big=!big;L.scrollTop=0;lay();sfx('click');},show=v=>{off=!v;big=false;try{localStorage.setItem('samguk-rglog',v?'1':'0');}catch(e){}lay();sfx('click');};
B1.onclick=flip;X.onclick=()=>show(false);O.onclick=()=>show(true);let clk=0;/* 두 번 누르면 크게 보기이므로 한 번 누른 것인지 잠깐 기다린다 */
L.onclick=e=>{clearTimeout(clk);if(e.detail<2&&!e.target.closest('a,button,[onclick],.tn,.nl')&&!String(getSelection()))clk=setTimeout(flip,230);};L.addEventListener('dblclick',()=>clearTimeout(clk));
for(const ev of ['wheel','pointerdown'])W.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
lay();setInterval(()=>{if(UI.screen==='region'&&!off)draw();else if(UI.screen!=='region'&&big){big=false;lay();}},300);
const _or=UI.openRegion;if(_or)UI.openRegion=function(){const r=_or.apply(this,arguments);try{draw();}catch(e){}return r;};}

/* 알림판 크게 보기 */
{let box=null,top=null,len=-1,g=null;const skip='a,button,[onclick],.tn,.nl,input';
const draw=()=>{if(!box||!G||g===G&&top===G.log[0]&&len===G.log.length)return;const first=g!==G;g=G;top=G.log[0];len=G.log.length;const M=[];for(const l of G.log){const m=M[M.length-1];if(m&&m.t===l.t)m.l.push(l);else M.push({t:l.t,l:[l]});}
    const B=box.querySelector('.lf-l'),y=B.scrollTop;B.innerHTML=M.length?M.map(m=>`<section><h3>${logT(m.t)}</h3><div class="lf-c">${m.l.map(l=>`<div class="log-${l.kind}">${esc(fixJosa(l.s))}</div>`).join('')}</div></section>`).join(''):'<p class="muted">아직 소식이 없습니다.</p>';B.scrollTop=first?0:y;try{nameLinks(B);}catch(e){console.error(e);}},
  off=()=>{if(!box)return;box.remove();box=null;g=null;sfx('click');},
  on=()=>{if(box||!G)return;box=document.createElement('div');box.id='log-full';box.innerHTML='<div class="lf-h"><h2>📜 알림판</h2><span class="muted small">두 번 누르거나 ESC를 누르면 원래 크기로 돌아갑니다</span><button class="lf-x">닫기</button></div><div class="lf-l" tabindex="-1"></div>';document.body.append(box);
    box.querySelector('.lf-x').onclick=off;box.addEventListener('click',e=>{if(e.target.closest('a.tn'))setTimeout(off,0);},true);/* 고을 이름을 누르면 접고 지도에서 그 고을을 보인다 */box.addEventListener('dblclick',e=>{if(!e.target.closest(skip)){e.preventDefault();getSelection().removeAllRanges();off();}});draw();box.querySelector('.lf-l').focus({preventScroll:true});sfx('click');};
for(const id of ['logbar','rg-log'])$(id).addEventListener('dblclick',e=>{if(e.target.closest(skip))return;e.preventDefault();getSelection().removeAllRanges();on();});
$('logbar').title='두 번 누르면 크게 봅니다';$('rg-log').title='누르면 펼치고, 두 번 누르면 크게 봅니다';
// 크게 보는 동안에는 글쇠가 뒤의 지도로 새지 않게 한다. 그 위에 뜬 창(인물 상세 등)이 있으면 그 창이 먼저다
window.addEventListener('keydown',e=>{if(!box||!$('modal').hidden||$('ppl-pop')||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;if(e.key==='Escape'){e.preventDefault();off();}e.stopImmediatePropagation();},true);
setInterval(()=>{if(!box)return;if(!G||UI.screen!=='strategy'&&UI.screen!=='region')off();else draw();},300);}
