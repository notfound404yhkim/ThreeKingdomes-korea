/* ============================================================================
   손에 익는 것들: 숫자 단추 거듭 누르기 · 함께 하는 내정(연계)
   - 숫자 단추(100·300…)는 처음 누르면 그 수가 되고, 거듭 누르면 더해진다. 손으로 쓴 수에도 더해진다. 더해지면 옆에 「0」 단추가 생긴다
   - 같은 달, 같은 고을에서 같은 일을 여러 사람이 하면 뒤에 하는 사람부터 사람 수만큼 능률이 오른다: r.cw = {t 달, 일: [사람]}
   ============================================================================ */
/* ---------- 숫자 단추 ---------- */
const QN_IN={pk:()=>$('pk-n'),rcn:()=>$('rc-n'),wq:b=>$(b.dataset.wq),grb:()=>$('gr-buy'),grs:()=>$('gr-sell')};
function qnOf(b){if(b.classList.contains('sq-q'))return {i:$('sq-rc-n'),v:+b.dataset.q};const p=b.closest('.trb-in');if(p)return {i:p.querySelector('.trb-n'),v:+b.textContent.replace(/[^\d]/g,'')||NaN,all:!/^[\d,]+$/.test(b.textContent.trim())};
  for(const k in QN_IN)if(b.dataset[k]!=null){const i=QN_IN[k](b);return i?{i,v:+(k==='wq'?b.dataset.n:b.dataset[k]),all:!/^[\d,]+$/.test(b.textContent.trim())}:null;}return null;}
const qnSum=(i,a,v)=>{const mx=+i.max,s=Math.max(0,Math.floor(a||0))+v;return i.max!==''&&mx>=0?Math.min(s,mx):s;};
function qnZero(i,b){const p=b.parentNode;if(!p||p.querySelector('.qn-0'))return;const z=document.createElement('button');z.className=b.className.replace(/\b(sq-q|primary)\b/g,'')+' qn-0';z.type='button';z.textContent='0';z.title='처음부터 다시 셉니다';z.onclick=()=>{i.value=0;i._acc=true;i.dispatchEvent(new Event('input',{bubbles:true}));};b.before(z);while(z.previousElementSibling&&z.previousElementSibling.tagName==='BUTTON')p.insertBefore(z,z.previousElementSibling);}
{let hit=null;addEventListener('click',e=>{hit=null;const b=e.target.closest&&e.target.closest('button');if(!b||b.disabled||b.classList.contains('qn-0'))return;const q=qnOf(b);if(q&&q.i&&!q.all&&q.v>0)hit={b,...q,a:+q.i.value||0,acc:!!q.i._acc};else if(q&&q.i)q.i._acc=true;},true);
  addEventListener('click',()=>{const h=hit;hit=null;if(!h||!h.i.isConnected)return;if(h.acc){h.i.value=qnSum(h.i,h.a,h.v);h.i.dispatchEvent(new Event('input',{bubbles:true}));if(h.b.isConnected)qnZero(h.i,h.b);}h.i._acc=true;});
  addEventListener('input',e=>{const t=e.target;if(e.isTrusted&&t&&t.type==='number')t._acc=true;},true);}
/* ---------- 함께 하는 내정 ---------- */
const CW_KEYS=['develop','commerce','repair','patrol','train','relief','ceremony','forge','rebuild','research'],CW_ADD=.08,CW_MAX=.24;
const cwWho=(r,key,not)=>r&&r.cw&&r.cw.t===G.turn?(r.cw[key]||[]).filter(i=>i!==not).map(OFF).filter(Boolean):[];
const cwMul=n=>1+Math.min(CW_MAX,n*CW_ADD);
let CW_NOW=1;{const _cg=cmdGain;cmdGain=function(){return _cg.apply(this,arguments)*CW_NOW;};}
{const _dc=_doCommand;_doCommand=function(n,key,rid,offId,arg,apN,mode){if(mode==='order'||!CW_KEYS.includes(key))return _dc.apply(this,arguments);const r=R(rid),W=cwWho(r,key,offId),was=CW_NOW;let res;CW_NOW=cwMul(W.length);try{res=_dc.apply(this,arguments);}finally{CW_NOW=was;}
  if(res&&res.ok&&r){const o=r.cw&&r.cw.t===G.turn?r.cw:{t:G.turn};r.cw={...o,[key]:[...new Set([...(o[key]||[]),offId])]};
    if(W.length){const a=OFF(offId);for(const b of W.slice(0,3))if(a&&b!==a)addBond(a,b,1);res.msg+=` · 🤝 ${W.slice(0,2).map(o=>o.name).join('·')}${W.length>2?` 외 ${W.length-2}명`:''}의 일을 이어받아 +${Math.round((cwMul(W.length)-1)*100)}%`;}}
  return res;};}
// 명령 창: 이달 먼저 손댄 사람이 있으면 알려 준다
{const _cb=cmdBudgetHTML;cmdBudgetHTML=function(c){const h=_cb.apply(this,arguments)||'',b=c.querySelector('[onclick^="runCmd("]'),k=b?b.getAttribute('onclick').split("'")[1]:null,r=R(UI.region);if(!k||!CW_KEYS.includes(k)||!r)return h;const o=pickOff('off-'+k)||meOf(),W=cwWho(r,k,o&&o.id);if(!W.length)return h;
  return h+`<div class="cw-l">🤝 이달 ${W.slice(0,3).map(x=>esc(x.name)).join(' · ')}${W.length>3?` 외 ${W.length-3}명`:''}이(가) 먼저 손댄 일 — 이어서 하면 능률 <b>+${Math.round((cwMul(W.length)-1)*100)}%</b></div>`;};}
