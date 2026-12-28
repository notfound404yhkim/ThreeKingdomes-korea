/* ============================================================================
   누를 수 없는 단추의 까닭 알림
   - 흐린(disabled) 단추를 누르면 아무 일도 없어 답답하므로, 무엇이 모자란지 알림으로 알려 준다
   - whyNot(단추) → 까닭 글. 못 찾으면 명령 칸·창 안에서만 두루뭉술하게 알린다
   ============================================================================ */
const wnTxt=e=>e?(e.textContent||'').replace(/\s+/g,' ').replace(/^[⚠\s]+/,'').trim():'';
function whyNot(b){if(!G||!G.nations||!G.nations[G.player])return '';const on=b.getAttribute('onclick')||'',cmd=b.closest('.cmd'),me=meOf(),N=G.nations[G.player];
  if(cmd){const sel=cmd.querySelector('select[id^="off-"]'),o=sel&&OFF(+sel.value),fp=b.closest('.focus-pick');
    if(fp){const n=(/=(\d)/.exec(on)||[])[1],w=o||me;return w?`${w.name}의 남은 행동력이 ${w.ap||0}이라 ${n||'그만큼'}번 몫은 할 수 없습니다`:'';}
    const m=/run(?:Cmd|Gear)\('(\w+)'/.exec(on),k=m?m[1]:/runResearch/.test(on)?'research':'';
    if(k&&o&&usesAP(G.player)){const need=cmdAP(k)*(FOCUS_CMDS.includes(k)?focusOf(k,o.id):1);if((o.ap||0)<need)return `${o.name}의 행동력이 모자랍니다 (남은 ${o.ap||0} · 필요 ${need})`;}
    const no=wnTxt(cmd.querySelector('.no-off'))||wnTxt(cmd.querySelector('.lack-note'));if(no)return no.replace(/\s*지원 요청$/,'');}
  const t=b.title||b.getAttribute('data-tip')||'';if(t)return t;
  const ap=cmd&&/행동력\s*(\d+)/.exec(wnTxt(cmd.querySelector('h4')));if(ap&&usesAP(G.player)&&N.ap<+ap[1])return `내 행동력이 모자랍니다 (남은 ${N.ap} · 필요 ${ap[1]})`;
  const cs=[...(cmd||b).querySelectorAll('.cost-lack')].map(wnTxt).filter(Boolean);if(cs.length)return cs.join(' · ')+'이(가) 모자랍니다';
  if(cmd&&usesAP(G.player)&&N.ap<=0)return '이번 달 내 행동력을 다 썼습니다';
  const box=b.closest('.modal-box'),near=box&&[...box.querySelectorAll('.lack-note,.red')].filter(e=>e.offsetParent&&!e.closest('button')).map(wnTxt).find(x=>x.length>5&&x.length<120);if(near)return near;
  return cmd?'지금은 할 수 없습니다. 고르지 않은 것이 있거나 조건이 모자랍니다':'';}
document.addEventListener('pointerdown',e=>{try{if(e.button||typeof UI==='undefined'||UI.screen==='battle')return;const h=document.elementFromPoint(e.clientX,e.clientY),b=h&&h.closest&&h.closest('button:disabled');if(!b)return;const w=whyNot(b);if(!w)return;toast(w,4000);$('toast').className='toast t-no';}catch(x){console.error(x);}},true);
