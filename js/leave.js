/* ============================================================================
   잘못 눌러 꺼지는 것을 막는다 (뒤로 가기 · 새로고침 · 창 닫기)
   - 게임을 하는 동안 방문 기록에 한 칸을 더 넣어 둔다. 뒤로 가기를 누르면 그 칸만 사라지고, 정말 끝낼지 묻는다
     (저장하고 종료 · 종료 · 계속하기)
   - 새로고침·다른 페이지는 브라우저가 묻는 창을 먼저 띄운다. 머무르기를 고르면 저장할지 이어서 묻는다
   ============================================================================ */
const LV={on:false,ok:false,back:false};
const lvPlay=()=>!!(typeof G!=='undefined'&&G&&!G.over&&UI.screen!=='title'&&!UI._bye&&!LV.ok);
function lvArm(){if(LV.on||!lvPlay())return;try{history.pushState({sg:1},'');LV.on=true;}catch(e){}}
for(const t of ['pointerup','keydown','touchend'])addEventListener(t,()=>setTimeout(lvArm,0),true);
addEventListener('popstate',()=>{if(!LV.on)return;LV.on=false;if(lvPlay()){LV.back=true;leaveAsk();}});
addEventListener('beforeunload',e=>{if(!lvPlay()||!(typeof tchOn==='function'&&tchOn()))return;if(homeCanSave()&&!(MP.on&&MP.phase!=='act'))try{saveGame('auto');}catch(x){}e.preventDefault();e.returnValue='';setTimeout(()=>{if(lvPlay())leaveAsk();},400);});
// 스스로 처음 화면으로 돌아갈 때는 묻지 않는다
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[onclick*="location.reload"]');if(b)LV.ok=true;},true);
{const _hp=homePick;homePick=function(k){if(k==='title'||k==='go'||/^s[1-3]$/.test(k))LV.ok=true;if(k==='lv-save')return leaveSave();if(k==='lv-quit')return leaveBye(false);const r=_hp.apply(this,arguments);if(k==='stay')LV.ok=false;return r;};}
function leaveAsk(){if(UI._bye)return;if($('home-ask'))homeOff();if(UI.screen==='battle'&&B&&!B.paused&&B.phase==='fight'&&!MP.on){B.paused=true;UI._homePause=true;UI.battleHudTick(true);}
  const can=homeCanSave(),a=can?null:homeAuto();homeBox(`<h2>정말 게임을 종료할까요?</h2><p>${can?'저장하고 끝내면 처음 화면의 「불러오기」에서 <b>자동 저장</b>을 골라 이어서 할 수 있습니다.':`${UI.screen==='battle'?'전투 중':'달이 넘어가는 중'}이라 지금은 저장할 수 없습니다. ${a?`마지막 자동 저장(<b>${esc(a)}</b>)부터 이어서 할 수 있습니다.`:'지금 끝내면 진행한 내용이 사라집니다.'}`}${MP.on?'<br>함께 하는 사람들과의 연결도 끊깁니다.':''}</p><div class="modal-btns lv-btns"><button class="primary" data-h="stay">계속하기</button>${can?'<button data-h="lv-save">💾 저장하고 종료</button>':''}<button class="danger" data-h="lv-quit">종료</button></div>`);}
function leaveSave(){if(!saveGame('auto'))return toast('저장하지 못했습니다. 종료하지 않았습니다.',4000);svWait().then(()=>leaveBye(true));}
function leaveBye(saved){LV.ok=true;const back=LV.back&&!LV.on;homeBye(saved);if(back)setTimeout(()=>{try{history.back();}catch(e){}},900);}
