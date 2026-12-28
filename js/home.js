/* ============================================================================
   메인 화면으로 (F4 · 🏠 단추)
   - 게임 중 언제든 묻는다: ① 메인 화면으로 돌아갈까 ② 돌아가기 전에 저장할까 (칸 1~3)
   - 다른 창이 떠 있어도 그 창을 지우지 않도록 따로 띄운다 (#home-ask). 전투는 묻는 동안 멈춘다.
   - 전투 중이거나 달이 넘어가는 중에는 저장할 수 없다: 마지막 자동 저장부터 이어 하게 됨을 알린다.
   ============================================================================ */
function homeCanSave(){if(!G||SIM.active)return false;if(UI.screen==='battle')return false;
  if(UI.monthRun&&!($('modal').hidden&&$('busy').hidden))return false;return $('busy').hidden;}
// 자동 저장이 지금 이 판의 것일 때만 알려 준다 (새 판의 첫 달에는 예전 판의 것이 남아 있다)
function homeAuto(){try{const g=svHead(svText('auto'));return g&&g.player===G.player&&g.scenario===G.scenario&&g.me===G.me&&g.turn<=G.turn&&G.turn-g.turn<=1?saveInfo('auto'):null;}catch(e){return null;}}
function homeOff(){const el=$('home-ask');if(!el)return;el.remove();if(UI._homePause&&B){B.paused=false;if(UI.screen==='battle')UI.battleHudTick(true);}UI._homePause=false;}
function homeBox(html){let el=$('home-ask');if(!el){el=document.createElement('div');el.id='home-ask';el.className='modal';document.body.appendChild(el);}
  el.innerHTML=`<div class="modal-box home-box">${html}</div>`;el.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>homePick(b.dataset.h));const f=el.querySelector('.primary');if(f)f.focus();}
function homeAsk(){if(!G||UI.screen==='title'||$('home-ask'))return;if(UI.screen==='battle'&&B&&!B.paused&&B.phase==='fight'){B.paused=true;UI._homePause=true;UI.battleHudTick(true);}
  homeBox(`<h2>게임을 멈출까요?</h2><p>저장하고 끝내거나, 메인 화면으로 돌아갈 수 있습니다.</p><div class="modal-btns"><button data-h="stay">계속하기</button><button data-h="next">🏠 메인 화면으로</button><button class="primary" data-h="quit">💾 저장하고 종료</button></div>`);}
function homeSaveAsk(){if(homeCanSave()){homeBox(`<h2>${UI._homeQuit?'어느 칸에 저장하고 끝낼까요?':'돌아가기 전에 저장할까요?'}</h2><p class="small muted">저장할 칸을 누르면 저장하고 ${UI._homeQuit?'게임을 끝냅니다':'메인 화면으로 갑니다'}.</p><div class="home-slots">${[1,2,3].map(s=>{const i=saveInfo(s);return `<button data-h="s${s}"><b>칸 ${s}</b><span>${i?esc(i):'비어 있음'}</span><small>${(i?'덮어쓰고 ':'저장하고 ')+(UI._homeQuit?'종료':'나가기')}</small></button>`;}).join('')}</div><div class="modal-btns"><button data-h="stay">취소</button><button class="danger" data-h="go">저장하지 않고 ${UI._homeQuit?'종료':'나가기'}</button></div>`);return;}
  const a=homeAuto(),sim=SIM.active;homeBox(`<h2>지금은 저장할 수 없습니다</h2><p>${sim?'모의 전투는 저장되지 않습니다.':`${UI.screen==='battle'?'전투 중':'달이 넘어가는 중'}에는 저장할 수 없습니다. ${a?`지금 나가면 마지막 자동 저장(<b>${esc(a)}</b>)부터 이어서 할 수 있습니다.`:'이번 판은 아직 자동 저장된 것이 없어, 지금 나가면 진행한 내용이 사라집니다.'}`}</p><div class="modal-btns"><button class="primary" data-h="stay">계속하기</button><button class="danger" data-h="go">그래도 나가기</button></div>`);}
function homePick(k){if(k==='stay')return homeOff();if(k==='next'||k==='quit'){UI._homeQuit=k==='quit';return homeSaveAsk();}if(k==='title')return location.reload();if(k==='go')return UI._homeQuit?homeBye(false):location.reload();
  if(/^s[1-3]$/.test(k)){if(saveGame(k[1])){const q=UI._homeQuit;svWait().then(()=>{if(q)homeBye(true);else location.reload();});}else toast('저장하지 못했습니다. 나가지 않았습니다. 「저장」 창에서 파일로 내보낼 수 있습니다.',5000);}}
// 종료: 창을 닫는다. 브라우저가 막으면(직접 연 탭은 스스로 닫지 못한다) 닫아도 된다고 알린다
function homeBye(saved){UI._bye=true;try{if(typeof bgmHalt==='function')bgmHalt();}catch(e){}homeBox(`<h2>${saved?'저장했습니다':'게임을 멈췄습니다'}</h2><p>이제 이 창을 닫으면 게임이 끝납니다.</p><div class="modal-btns"><button class="primary" data-h="title">🏠 메인 화면으로</button></div>`);const el=$('home-ask');if(el)el.classList.add('bye');setTimeout(()=>{try{window.close();}catch(e){}},700);}
// F4는 어디서나, 묻는 창이 떠 있는 동안에는 다른 단축키가 듣지 않게
window.addEventListener('keydown',e=>{const el=$('home-ask');if(UI._bye){e.stopImmediatePropagation();return;}if(e.key==='F4'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){if(!G||UI.screen==='title')return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)el?homeOff():homeAsk();return;}
  if(el){e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();homeOff();}}},true);
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#bt-home,.btn-home'))homeAsk();});
