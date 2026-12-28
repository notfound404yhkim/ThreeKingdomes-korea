/* ============================================================================
   승낙·거절 알림: 상대가 답하는 일(가르침·청혼·등용·포섭)의 결과를 얼굴·도장·친밀 막대로 보여 준다
   - 승낙 초록 · 거절 빨강 · 아직 망설임 노랑. 그 밖의 알림도 거절·승낙이면 테두리 색을 맞춘다
   - 일을 하는 함수를 감싸 앞뒤 친밀을 재어 ANS에 적어 두고, 같은 문구의 toast가 뜰 때 카드로 바꾼다
   ============================================================================ */
let ANS=null;
const ANS_NO=/거절했|마다했|물리쳤|받아들이지 않|마음을 열지 않|떠날 마음이 없/,ANS_YES=/받아들였|받아들여|함께하기로 했|혼인했다/;
const ANS_W={yes:'승낙',no:'거절',wait:'망설임'};
const ansSet=(res,st,who,o)=>{if(res&&res.msg)ANS={msg:res.msg,st,who:{...who},...o};return res;};
{const _t=teach;teach=function(n,tid,pid,stat,asking){const t=OFF(tid),p=OFF(pid);if(n!==G.player||!t||!p)return _t.apply(this,arguments);const b0=bondOf(t,p),s0=p.stats[stat],res=_t.apply(this,arguments),who=asking?t:p;
  if(res.ok)return ansSet(res,'yes',who,{b0,b1:bondOf(t,p),gain:`${p.name} ${STAT_NAMES[stat]} ${s0} → ${p.stats[stat]}`});return ANS_NO.test(res.msg)?ansSet(res,'no',who,{b0,b1:bondOf(t,p)}):res;};}
{const _p=propose2;propose2=function(id){const me=meOf(),o=OFF(id);if(!me||!o)return _p.apply(this,arguments);const b0=bondOf(me,o),res=_p.apply(this,arguments);return res.ok||ANS_NO.test(res.msg)?ansSet(res,res.ok?'yes':'no',o,{b0,b1:bondOf(me,o)}):res;};}
{const _r=recruitTry;recruitTry=function(id,offId){const p=roninById(id),res=_r.apply(this,arguments);if(!p||!res.ok)return res;return ansSet(res,res.joined?'yes':'wait',res.joined||{...p,nation:'재야',status:'ronin'},{});};}
{const _w=wPersuade;wPersuade=function(oid){const me=meOf(),o=OFF(oid);if(!me||!o)return _w.apply(this,arguments);const b0=bondOf(me,o),res=_w.apply(this,arguments);return res.ok?ansSet(res,o.nation===G.player?'yes':'wait',o,{b0,b1:bondOf(me,o)}):res;};}
function ansCard(A){const d=A.b0!=null?Math.round(A.b1)-Math.round(A.b0):0,w=v=>Math.max(0,Math.min(100,v/80*100)),lo=Math.min(A.b0,A.b1),hi=Math.max(A.b0,A.b1);
  const txt=A.msg.replace(/\s*친밀 [+−]\d+ \(\d+ → \d+\)/,'').replace(/\s*\(친밀 −\d+\)/,'').trim();
  return `<div class="ans-face">${portraitHTML(A.who,58)}</div><div class="ans-b"><div class="ans-h"><span class="ans-st">${ANS_W[A.st]}</span><b>${esc(A.who.name)}</b></div><div class="ans-t">${esc(txt)}</div>${A.gain?`<div class="ans-g">${esc(A.gain)}</div>`:''}${A.b0!=null?`<div class="ans-bond"><small>친밀</small><span class="ans-bar"><i style="width:${w(lo)}%"></i><u style="left:${w(lo)}%;width:${w(hi)-w(lo)}%"></u></span><b>${Math.round(A.b0)} → ${Math.round(A.b1)}</b>${d?`<em>${d>0?'+':'−'}${Math.abs(d)}</em>`:''}</div>`:''}</div>`;}
{const _ts=toast;toast=function(m,ms){const t=$('toast'),A=ANS&&ANS.msg===m?ANS:null;ANS=null;t.className='toast';const r=_ts.apply(this,A?[m,Math.max(ms||0,4200)]:arguments);
  if(A){try{t.innerHTML=ansCard(A);void t.offsetWidth;t.className='toast ans '+A.st;}catch(e){console.error(e);t.textContent=m;}}else if(typeof m==='string'){if(ANS_NO.test(m))t.className='toast t-no';else if(ANS_YES.test(m))t.className='toast t-yes';}return r;};}
