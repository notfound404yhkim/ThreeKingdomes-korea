/* ==========================================================================
   재야 인물 보기: 이름을 누르면 정보 창 · 체류 인물 목록 아래쪽에 「(재야)」로 함께 적기
   - 아직 찾지 못한 사람은 이름을 가리고, 찾는 법만 알려 준다
   - 화면을 그리는 일만 한다 (G를 바꾸지 않는다: 함께 하기에서 서로 어긋나지 않게)
   ========================================================================== */
const rnHere=rid=>(G.ronin||[]).filter(p=>p.location===rid).sort((a,b)=>!!b.found-!!a.found);
const rnName=p=>p.found?p.name:'이름 모를 '+(p.role==='책사'?'선비':'무사');
const rnFace=(p,n)=>portraitHTML(p.found?{...p,nation:'재야'}:{anon:true,name:'?'},n);
const rnAbil=p=>{const s=p.stats||{};return `통${s.lead} 무${s.war} 지${s.int} 정${s.pol} 매${s.cha}`;};
const rnTag='<span class="rn-t">(재야)</span>';
// 단추에 적어 둘 열쇠: 고을 번호와 G.ronin 안의 자리 (이름에 따옴표가 있어도 괜찮게 번호로)
const rnKey=p=>G.ronin.indexOf(p);
function rnOpen(i,ev){if(ev)ev.stopPropagation();const p=G.ronin[i];if(!p)return toast('이미 다른 곳으로 떠났습니다');if(typeof closeQuick==='function')closeQuick();pplOff();roninDetail(p);}
// 체류 인물 목록에 덧붙이는 줄
const rnRows=(rid,size=38)=>rnHere(rid).map(p=>`<div class="orow clickable rn-row" onclick="rnOpen(${rnKey(p)},event)" title="눌러서 자세히 보기">${rnFace(p,size)}<div><b>${esc(rnName(p))}</b> ${rnTag}<div class="muted">${esc(p.role)} · ${p.found?rnAbil(p):'아직 누구인지 모름'}</div></div><span class="stay-go">▸</span></div>`).join('');
const rnSum=rid=>{const n=rnHere(rid).length;return n?` · 재야 ${n}명`:'';};

function roninDetail(p){const r=R(p.location),me=meOf(),town=r?esc(r.displayName):'-',mine=r&&(r.owner===G.player||isWander()&&me&&me.location===r.id),inn=mine&&UI.screen==='region'&&UI.region===p.location;
  const go=(t,w)=>inn?`<button class="primary" data-rn="${t}">${w}</button>`:'',end='<button onclick="closeModal()">닫기</button>';
  if(!p.found){modal(`<div class="det rn-det"><div class="det-head">${rnFace(p,96)}<div><h2 style="margin:0">${esc(rnName(p))} ${rnTag}</h2><div class="muted">${esc(p.role)}</div><div class="kv" style="margin-top:6px"><span>머무는 곳</span><span>${town}</span></div></div></div>
      <p>소문만 들릴 뿐 아직 누구인지 모릅니다. ${mine?'주막의 「인재 탐색」으로 찾거나 술자리에 부르면':'이 고을의 주막에서 찾으면'} 이름과 능력을 알 수 있습니다.</p>
      <div class="modal-btns">${go('인재 탐색','🔎 인재 탐색')}${end}</div></div>`,rnBind);return;}
  const st=p.stats||{},duel=needsDuel(p),bar=k=>`<div class="rn-st"><span class="muted">${STAT_NAMES[k]}</span><div class="bar"><i style="width:${Math.min(100,st[k]||0)}%"></i></div><b>${st[k]}</b></div>`;
  modal(`<div class="det rn-det"><div class="det-head">${rnFace(p,96)}<div><h2 style="margin:0">${esc(p.name)} ${rnTag}</h2><div class="muted">${esc(p.role)} · ${sexText(isF(p))} · ${p.age||'?'}세</div>
      <div class="kv" style="margin-top:6px"><span>머무는 곳</span><span>${town}</span><span>소속</span><span>없음 (재야)</span><span>사이</span><span>${bondTag(p.bond||0)}</span>${p.tries?`<span>찾아간 횟수</span><span>${p.tries}번</span>`:''}</div></div></div>
    <h4>능력</h4>${['lead','war','int','pol','cha'].map(bar).join('')}
    <p>${duel?'⚔ 무예로 겨루어 이겨야 따르는 장수입니다. 친밀이 70이 되면 겨루지 않아도 따릅니다.':'🤝 찾아가 말로 청하면 따를 수 있습니다.'+(mine&&me?` 내가 청하면 따를 가망은 <b>${Math.round(recruitChance(p,me)*100)}%</b>입니다.`:'')} 친밀이 높을수록 잘 따릅니다.${inn?'':mine?' 이 고을의 주막에서 청할 수 있습니다.':''}</p>
    <div class="modal-btns">${go('재야 인물 등용',duel?'⚔ 겨루러 가기':'🤝 등용하러 가기')}${inn?'<button data-rn="친분 쌓기">🍶 친분 쌓기</button>':''}${end}</div></div>`,rnBind);}
function rnBind(box){box.querySelectorAll('[data-rn]').forEach(b=>b.onclick=()=>{const t=b.dataset.rn;closeModal();UI.openPlace('inn');cmdGo('inn',t);});}
