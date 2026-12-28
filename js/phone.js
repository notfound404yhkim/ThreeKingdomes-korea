/* ============================================================================
   휴대폰 화면
   - 좁은 화면(폭 820 이하 또는 높이 520 이하)이면 html에 phone을 단다. 배치는 style.css의 「휴대폰」
   - 전략 지도가 화면을 채우고, 고을 정보는 아래(가로로 들면 오른쪽) 단추로 폈다 접는다
   - 지도 양옆의 ◀ ▶ 를 누르고 있으면 지도가 그쪽으로 움직인다. 두 손가락 확대는 mapview.js · city.js
   ============================================================================ */
{const mq=matchMedia('(max-width:820px),(max-height:520px)'),root=document.documentElement,W=document.querySelector('.map-wrap');
  const tab=document.createElement('button');tab.id='side-tab';tab.title='고른 고을의 정보를 폅니다';W.append(tab);
  const label=()=>{const r=G&&MV.sel&&R(MV.sel),on=root.classList.contains('side-on');tab.innerHTML=r?`<b style="color:${natCol(r.owner)}">${esc(r.displayName)}</b> <span>${esc(r.owner==='중립'?'빈 땅':r.owner)}</span> <i>${on?'▼ 접기':'▲ 정보·명령'}</i>`:`<span>고을을 누르세요</span> <i>${on?'▼ 접기':'▲ 펴기'}</i>`;};
  tab.onclick=()=>{root.classList.toggle('side-on');label();MV.dirty=true;if(typeof sfx==='function')sfx('click');};
  {const _rs=renderSide;renderSide=function(){const x=_rs.apply(this,arguments);if(root.classList.contains('phone'))label();return x;};}
  for(const [k,t,c] of [['ArrowLeft','◀','l'],['ArrowRight','▶','r']]){const b=document.createElement('button');b.className='map-nudge '+c;b.textContent=t;b.title='누르고 있으면 지도가 움직입니다';const up=()=>MAP_HELD.delete(k);
    b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch(_){}mapPan(k);};b.onpointerup=b.onpointercancel=b.onlostpointercapture=up;b.oncontextmenu=e=>e.preventDefault();W.append(b);}
  const lay=()=>{root.classList.toggle('phone',mq.matches);if(mq.matches){if(UI.lgFold==null||!UI._lgPh){UI._lgPh=1;UI.lgFold=true;}if(G&&UI.screen==='strategy'){try{renderLegend();}catch(e){}label();}}MV.dirty=true;};
  mq.addEventListener('change',lay);lay();}
