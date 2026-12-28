/* ============================================================
   창 안의 창: ESC를 누르면 바로 이전 창으로 돌아간다
   - 창 안을 눌러 연 새 창만 겹쳐 기억한다 (제목이 같으면 같은 창을 다시 그린 것으로 본다)
   - 「닫기」는 모두 닫는다. 묻는 창의 「그만두기」류는 ESC와 같이 이전 창으로 돌아간다
   - 꼭 하나를 골라야 하는 창(거절/받아들임, 후계자 고르기 등)은 ESC로 닫히지 않는다
   ============================================================ */
const MN={stack:[],cur:null,last:null,rev:0,base:null};
// 끝난 일을 알리는 창: 인물 상세를 볼 때만 뒤로 돌아올 수 있게 한다
const MN_FLOW=/승리|패배|천하 통일|멸망|월 보고|죽음|포로 처분|혼담|일기토|즉위|나라를 세우다|자객이|직접 칼을/;
const MN_MUST=/죽음$|뒤를 이을 사람|나라를 세우다|천하 통일|아이가 태어났습니다|의 앞날$/;
const MN_CANCEL=/^\s*(그만두기|그만둔다|더 둘러보기|더 명령하기|계속 간다|계속 싸우기|아니요|닫기|머무르기|취소)/;
// 다녀온 사이에 무언가 바뀌었으면 새로 그리는 창
const MN_REDO={'인물 관계도':()=>relBack(),'왕위 계승':()=>throneDialog(),'왕에게 건의':()=>petitionDialog(),'인재':()=>officersDialog(),'외교':()=>diploDialog(),'포로 목록':()=>prisonersDialog()};
function mnKey(html){const t=document.createElement('template');t.innerHTML=html;const h=t.content.querySelector('h2');if(!h)return {key:'?',det:false};h.querySelectorAll('span,small,img').forEach(x=>x.remove());
  return {key:h.textContent.replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/g,' ').trim()||'?',det:!!t.content.querySelector('.det')};}
const mnByClick=()=>{const e=window.event;return !!(e&&/^(click|contextmenu|change)$/.test(e.type)&&e.target&&e.target.closest&&e.target.closest('#modal-box'));};
function mnStash(){const box=$('modal-box'),sc=[box,...box.querySelectorAll('*')].filter(x=>x.scrollTop>0).map(x=>[x,x.scrollTop]);return {...MN.cur,cls:box.className,rev:MN.rev,sc,nodes:[...box.childNodes]};}
{const _m=modal;modal=function(html,onBind){const box=$('modal-box'),open=!$('modal').hidden&&MN.cur,k=mnKey(html),isAsk=MN.asking;MN.asking=null;
  if(open){const at=MN.stack.findIndex(x=>x.key===k.key);
    if(k.key===MN.cur.key);
    else if(at>=0)MN.stack.length=at;
    else if(mnByClick()&&!MN.cur.ask&&(k.det||!(MN_FLOW.test(MN.cur.key)||box.querySelector('.ev-res')))){MN.stack.push(mnStash());if(MN.stack.length>8)MN.stack.shift();}
    else MN.stack=[];
  }else{MN.stack=[];// 닫자마자 같은 창을 다시 연 것(일을 마치고 새로 그림)이면 그 아래 창들을 이어 둔다
    const l=MN.last;if(l&&performance.now()-l.t<250){const at=l.chain.findIndex(x=>x.key===k.key);if(at>0)MN.stack=l.chain.slice(0,at).filter(x=>x.nodes);}}
  MN.last=null;MN.cur={key:k.key,ask:isAsk||null};if(MN.base==null)MN.base=box.className.replace(/\s*\bft-box\b/,'');box.className=MN.base;
  return _m.call(this,html,onBind);};}
{const _c=closeModal;closeModal=function(){if(!$('modal').hidden&&MN.cur)MN.last={t:performance.now(),chain:[...MN.stack,MN.cur]};MN.stack=[];MN.cur=null;return _c.apply(this,arguments);};}
{const _r=refreshAll;refreshAll=function(){MN.rev++;return _r.apply(this,arguments);};}
// 바로 이전 창으로. 없으면 닫는다
function modalPrev(){const e=MN.stack.pop();if(!e){closeModal();return;}
  const box=$('modal-box');box.replaceChildren(...e.nodes);box.className=e.cls;MN.cur={key:e.key,ask:e.ask};$('modal').hidden=false;for(const [x,v] of e.sc)x.scrollTop=v;
  if(e.rev!==MN.rev&&MN_REDO[e.key])MN_REDO[e.key]();}
function modalEsc(){const c=MN.cur;if(!c){closeModal();return;}
  if(c.ask){if(c.ask.cancel)c.ask.cancel();else toast('하나를 골라 주세요');return;}
  if(MN_MUST.test(c.key)){toast('하나를 골라 주세요');return;}
  modalPrev();}
ask=function(title,body,buttons){return new Promise(res=>{let ci=buttons.length===1?0:buttons.findIndex(b=>MN_CANCEL.test(b.label.replace(/<[^>]*>/g,'')));const one=buttons.length===1;
  const cancel=ci<0?null:()=>{modalPrev();res(buttons[ci].value);};MN.asking={cancel};
  modal(`<h2>${title}</h2><div>${body}</div><div class="modal-btns">${buttons.map((b,i)=>`<button data-i="${i}" class="${b.cls||''}">${b.label}</button>`).join('')}</div>`,box=>{
    box.querySelectorAll('.modal-btns button[data-i]').forEach(btn=>btn.onclick=()=>{const i=+btn.dataset.i;if(i===ci&&!one)return cancel();closeModal();res(buttons[i].value);});});});};
