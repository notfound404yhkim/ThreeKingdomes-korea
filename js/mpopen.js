/* ============================================================================
   함께 하기 ⑤ 하던 판에 방 열기 · 새 유저 중도 참여 받기/끄기
   - 혼자 하던 판에서 위쪽 「👥」 단추로 방을 연다. 기다리는 방 없이 바로 이어 하고, 손님은 코드로 들어온다 (mpJoinNow).
   - MPI.shut = true 이면 시작한 뒤에 처음 오는 사람을 받지 않는다. 하다가 끊긴 사람(이름이 같은 빈자리)은 언제나 돌아올 수 있다.
   ============================================================================ */
const MP_FULL='해당 게임에는 모든 유저가 참여하고 있습니다.';
const mpIsFull=()=>mpLive().length>=MP_MAX;
const mpKnown=nick=>MP.seats.some((s,i)=>i&&s&&s.gone&&s.nick===nick)||MPI.prev.some(p=>p.nick===nick);
// 들어오려는 손님을 막을 까닭 (없으면 빈 글자)
function mpWhyNot(nick){if(MPI.ban&&MPI.ban.has(nick))return '방장이 이 방에서 내보낸 이름입니다.';if(MPI.guests.size+mpLive().length>=MP_MAX)return MP_FULL+` (${MP_MAX}명)`;if(MP.on&&MPI.shut&&!mpKnown(nick))return '방장이 새 유저 중도 참여를 꺼 두었습니다. 함께 하다가 끊긴 분은 그때 쓰던 이름 그대로 들어오시면 됩니다.';return '';}
const mpShutBtn=()=>`<span class="mp-late"><span>새 유저 중도 참여</span><button class="small${MPI.shut?'':' on'}" onclick="mpSetShut(false)">받기</button><button class="small${MPI.shut?' on':''}" onclick="mpSetShut(true)">끄기</button></span>`;
function mpSetShut(v){v=!!v;if(MPI.shut===v)return;MPI.shut=v;if(typeof sfx==='function')sfx('click');if(MP.on){const t=v?'🔒 방장이 새 유저 중도 참여를 껐습니다':'🔓 방장이 새 유저 중도 참여를 받습니다';mpSay(t);mpAll({t:'say',text:t});mpHud();}else mpRoomDraw();}
// 「함께 하기」 칸의 아랫줄
function mpFoot(){if(mpIsFull())return `<div class="mp-f"><small>${MP_FULL}</small></div>`;return MP.host?`<div class="mp-f"><small>방 코드 <b>${MP.code}</b></small> <button class="small" onclick="mpInfo()">자세히</button></div><div class="mp-f">${mpShutBtn()}</div>`:'';}
// 자리가 막 다 찼을 때 모두에게
function mpFullSay(){if(!mpIsFull())return;mpSay('👥 '+MP_FULL);mpAll({t:'say',text:'👥 '+MP_FULL});toast('👥 '+MP_FULL,4000);}
// ---------- 하던 판에 방 열기 ----------
function mpLiveWhy(){if(!G||G.over)return '끝난 판에는 사람을 부를 수 없습니다';if(typeof SIM!=='undefined'&&SIM.active)return '모의 전투에는 사람을 부를 수 없습니다';if(B)return '싸움이 끝난 뒤에 방을 열 수 있습니다';if(typeof LAB!=='undefined'&&LAB.on)return '실험실의 자동 진행을 멈춘 뒤에 방을 열 수 있습니다';if(!$('busy').hidden)return '달이 넘어간 뒤에 방을 열 수 있습니다';const me=meOf();if(!me||me.status!=='active')return '지금은 방을 열 수 없습니다';return '';}
function mpOpenLive(){if(MP.on)return mpInfo();if(MPI.room)return;const w=mpLiveWhy();if(w)return toast(w,3000);closeModal();mpRoomOpen('live');}
function mpLiveStart(){MP.on=true;MPX.on=true;MPI.shut=false;mpoNotes();mpRebase();MP.seqTop=0;mpOff('mp-room');mpBegin();mpSay('👥 방을 열었습니다. 하던 일을 계속하시면 됩니다.');refreshAll();mpInfo();}
// ---------- 방 정보 창 ----------
function mpInfo(){if(!MP.on)return;const L=mpLive(),pick=[...MPI.guests.values()];
  const el=mpBox(`<h2>👥 함께 하기 <small class="muted">${L.length}/${MP_MAX}명</small></h2>${MP.host&&!mpIsFull()?`<div class="mp-code"><span>방 코드</span><b>${MP.code}</b><button data-c>📋 복사</button></div><p class="small muted">친구가 처음 화면에서 <b>🔑 방 참가하기</b>를 누르고 이 코드를 넣으면, 인물을 골라 바로 들어옵니다. 기다리지 않고 하던 일을 계속하셔도 됩니다.</p>`:''}
    ${mpIsFull()?`<p>${MP_FULL}</p>`:''}<div class="mp-list">${L.map(i=>{const o=mpMeOff(i);return `<div class="mp-row">${o?portraitHTML(o,44):'<span class="mp-q">?</span>'}<div><b>${esc(mpSeat(i).nick)}</b>${i===MP.my?' <small class="muted">나</small>':''}${i===0?' <small class="muted">방장</small>':''}<br>${mpWho(o)}</div>${MP.host&&i!==MP.my?`<button class="small mp-kick" onclick="mpKick(${i})">내보내기</button>`:''}</div>`;}).join('')}${pick.map(g=>`<div class="mp-row"><span class="mp-q">?</span><div><b>${esc(g.nick)}</b><br>${mpWho(null)}</div></div>`).join('')}</div>
    ${MP.host?`<div class="mp-lt">${mpShutBtn()}<small class="muted">꺼도 함께 하다가 끊긴 사람은 돌아올 수 있습니다</small></div>`:''}
    <div class="modal-btns">${MP.host?'<button data-e>방 닫기</button>':''}<button class="primary" data-x>계속하기</button></div>`);el.dataset.info='1';
  el.querySelector('[data-x]').onclick=()=>mpOff('mp-room');const c=el.querySelector('[data-c]'),e=el.querySelector('[data-e]');
  if(c)c.onclick=()=>{const t=MP.code;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('방 코드를 복사했습니다'),()=>toast('복사하지 못했습니다. 코드를 직접 적어 주세요: '+t,4000));};
  if(e)e.onclick=mpRoomShut;}
// 방장이 사람을 내보낸다: 그 인물은 컴퓨터가 맡고, 그 이름으로는 이 방에 다시 들어올 수 없다
async function mpKick(i){const s=mpSeat(i);if(!MP.host||i===MP.my||!s||s.gone)return;const e=[...document.querySelectorAll('.mp-kick')].find(b=>b.getAttribute('onclick')===`mpKick(${i})`);if(e&&!e.dataset.sure){e.dataset.sure=1;e.textContent='정말 내보내기';e.classList.add('danger');return;}
  const link=[...MPI.link].find(([l,j])=>j===i);if(!link)return;(MPI.ban=MPI.ban||new Set()).add(s.nick);mpnSend(link[0],{t:'kick'});setTimeout(()=>mpnKick(link[0]),250);}
async function mpRoomShut(){if(MP.phase!=='act'||B){toast('달이 넘어간 뒤에 방을 닫을 수 있습니다',3000);return;}mpOff('mp-room');
  if(mpOthers().length||MPI.guests.size){const v=await ask('방을 닫을까요?','<p>함께 하던 사람과의 연결이 끊기고, 각자 자기 컴퓨터에서 혼자 이어 가게 됩니다. 다른 사람이 맡던 인물은 컴퓨터가 움직입니다.</p>',[{label:'그대로 두기',value:0},{label:'방 닫기',value:1,cls:'danger'}]);if(!v||!MP.on||MP.phase!=='act'||B)return;}
  if(MPI.waitR)mpCancelReady();mpFlush();mpStamp();const st=G.mp;mpClose();if(st&&st.seats.length>1)G.mp=st;else delete G.mp;saveGame('auto');refreshAll();toast('방을 닫았습니다. 혼자 이어서 합니다.',3500);}
// 열린 창은 사람이 드나들 때마다 새로 그린다
{const _h=mpHud;mpHud=function(){const r=_h.apply(this,arguments),e=$('mp-room');if(e&&e.dataset.info&&MP.on)mpInfo();mpOpenBtn();return r;};
  const _c=mpClose;mpClose=function(){const e=$('mp-room');if(e&&e.dataset.info)mpOff('mp-room');MPI.shut=false;const r=_c.apply(this,arguments);mpOpenBtn();return r;};}
// ---------- 위쪽 단추 ----------
function mpOpenBtn(){const b=$('btn-mplive');if(!b)return;b.classList.toggle('on',MP.on);b.title=MP.on?'함께 하기 — 누가 있는지, 방 코드를 봅니다':'친구 부르기 — 지금 하는 판에 방을 열어 친구가 들어오게 합니다';}
{const b=document.createElement('button');b.id='btn-mplive';b.innerHTML='👥<span class="tb-lbl"> 친구</span>';b.onclick=mpOpenLive;const s=$('btn-save');if(s)s.after(b);mpOpenBtn();}

// ---------- 자리를 비운 사람 때문에 모두가 멈추지 않게 ----------
// 달이 넘어가는 동안 뜬 물음(싸움을 어떻게 치를까 등)에 60초 동안 답하지 않으면 첫 단추(맡기기·그만두기)를 누른 것으로 본다
let MPO_ASK=60,MPO_DEP=180,MPO_END=60,MPO_IDLE=90;
{const _a=ask;ask=function(){const p=_a.apply(this,arguments);if(!MP.on||MP.phase!=='month')return p;const box=$('modal-box'),bt=box&&box.querySelector('.modal-btns');if(!bt)return p;const t0=Date.now(),s=document.createElement('p');s.className='small muted mpo-t';bt.before(s);
  const iv=setInterval(()=>{if(!s.isConnected||!MP.on)return clearInterval(iv);if($('modal').hidden)return;const l=MPO_ASK-Math.floor((Date.now()-t0)/1000),b=bt.querySelector('button');s.textContent=`함께 하는 사람들이 기다립니다. ${Math.max(0,l)}초 뒤에는 「${b?b.textContent.trim():''}」(으)로 봅니다`;if(l<=0){clearInterval(iv);if(b)b.click();}},500);return p;};}
// 모두가 나를 기다리는 때인가: 달이 넘어가는 중이거나, 먼저 마친 사람이 있어 시계가 돌 때
const mpoHurry=()=>MP.on&&(MP.phase==='month'||MPI.deadline>0);
// 혼자 치르는 싸움(사냥·약탈·출정)의 배치 시간과 결과 창 (맞대결·함께 지휘는 mpbattle.js가 잰다)
//      싸우는 중에 손을 뗀 지 오래면 자동 지휘로
let MPO_AT=Date.now();for(const ev of ['pointermove','pointerdown','keydown','wheel'])addEventListener(ev,()=>{MPO_AT=Date.now();},{capture:true,passive:true});
setInterval(()=>{if(!B||!mpoHurry())return;
  if(!B.mpv&&!B.hm&&!B.watch&&B.phase==='deploy'){const n=Date.now();if(!B.mpDl)B.mpDl=n+MPO_DEP*1000;const l=B.mpDl-n;if(l<30000&&!B.mpDlS){B.mpDlS=true;toast('⏱ 함께 하는 사람들이 기다립니다. 30초 뒤에 전투를 시작합니다',4000);}if(l<=0)startFight();return;}
  if(B.phase==='fight'&&!B.watch&&!(B.mpv&&!B.mpv.play)&&!B.autoPlayer&&Date.now()-MPO_AT>MPO_IDLE*1000){B.autoPlayer=true;if(!mpbRule())B.paused=false;if(B.ctrl)releaseControl();UI.battleHudTick(true);document.querySelectorAll('#battle [data-c=auto]').forEach(x=>x.classList.add('on'));toast('🤖 손을 뗀 지 오래되어 자동 지휘로 바꿨습니다. 다시 누르면 직접 지휘합니다',5000);}
  if(B.mpv||B.phase!=='end')return;const n=Date.now();if(!B.mpEnd)B.mpEnd=n;else if(n-B.mpEnd>MPO_END*1000&&B.result)closeBattle();},1000);

// 손수 적은 글의 따옴표와 꺾쇠는 보낼 때 다른 글자로 바뀌므로(mpnClean), 함께 하는 동안에는 적을 때부터 바꿔 모두가 같은 글을 갖게 한다
const mpoTidy=n=>{for(const k of ['ti','tx'])if(typeof n[k]==='string')n[k]=mpnClean('',n[k]);return n;};
function mpoNotes(){for(const o of [...G.officers,...G.ronin])for(const n of o.notes||[])mpoTidy(n);}
{const _na=noteAdd;noteAdd=function(o,n){return MP.on?_na.call(this,o,mpoTidy({...n})):_na.apply(this,arguments);};}
