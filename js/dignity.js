/* ============================================================================
   왕의 위신: 왕과 왕후(벼슬하는 배우자)는 자리에 있는 동안 매력이 오른다
   - 다스리는 고을이 많을수록 크다: 1곳 +7 · 9곳 +12 · 25곳 +17 · 38곳부터 +20
   - 타고난 매력(o.stats.cha)은 그대로다. 왕위에서 물러나거나 고을을 잃으면 그만큼 빠진다. 컴퓨터 나라도 같다
   ============================================================================ */
const DIG={max:20,base:4,k:2.6};
const digAt=n=>{const N=G.nations[n];if(!N||!N.alive||N.wander||n==='중립')return 0;const c=landN(n);return c?Math.min(DIG.max,DIG.base+Math.round(Math.sqrt(c)*DIG.k)):0;};
// 그 나라 왕의 배우자인가
const isQueen=o=>{if(!o||o.king||!o.spouse||!o.spouse.from||o.status!=='active')return false;const N=G.nations[o.nation],k=N&&N.ruler===o.spouse.from&&OFF(N.ruler);return !!(k&&k.king&&k.spouse&&k.spouse.from===o.id);};
function crownDig(o){if(!G||!o||!o.nation||!o.king&&!(o.spouse&&o.spouse.from))return 0;return o.king&&o.status==='active'||isQueen(o)?digAt(o.nation):0;}
{const _od=officerDetail;officerDetail=function(id){const r=_od.apply(this,arguments);try{const o=OFF(id),v=o&&crownDig(o),kv=v&&document.querySelector('#modal-box .det-head .kv');if(kv)kv.insertAdjacentHTML('beforeend',`<span>${o.king?'왕':isF(o)?'왕후':'왕의 배우자'}의 위신</span><span style="color:#ffe9a8">매력 +${v} <span class="small muted">(고을 ${regionsOf(o.nation).length}곳 · 고을이 늘면 +${DIG.max}까지)</span></span>`);}catch(e){console.error(e);}return r;};}
