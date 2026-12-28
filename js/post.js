/* ==========================================================================
   부임지: 내가 원래 맡아 있는 고을
   - 길을 떠나거나 다른 고을에 머물러도 부임지는 그대로다 (지도에 하늘색 깃발로 보인다)
   - 태수가 되면 그 고을이 부임지가 된다. 왕에게 건의해 다른 고을로 옮길 수도 있다
   - 왕의 부임지는 도읍. 나 말고 다른 인물은 지금 있는(또는 옮겨 가는) 고을
   - 저장: 인물.post={id:고을, n:그때의 나라}
   ========================================================================== */
const postSeat=o=>G.regions.find(r=>r.owner===o.nation&&(r.governor===o.id||r.govPending===o.id))||null;
function postOf(o){if(!o||o.status!=='active'||!o.location)return null;const N=G.nations[o.nation];if(!N||N.wander)return null;if(o.king)return N.capital||o.location;
  const seat=postSeat(o);if(seat)return seat.id;
  if(o.id===G.me){const p=o.post;if(p&&p.n===o.nation&&R(p.id)&&R(p.id).owner===o.nation)return p.id;const l=R(o.location);return l&&l.owner===o.nation?l.id:N.capital||null;}
  const c=(G.convoys||[]).find(c=>!c.back&&c.officers.includes(o.id));return c?c.to:o.location;}
// 내 부임지를 적어 둔다. 고을을 빼앗겼으면 새 부임지를 알린다
function postSync(){const me=meOf();if(!me||me.king||isWander())return;const id=postOf(me),old=me.post;if(!id)return;if(old&&old.id===id&&old.n===me.nation)return;
  me.post={id,n:me.nation};if(old&&old.n===me.nation&&R(old.id).owner!==me.nation)logMsg(`부임지였던 ${R(old.id).displayName}을(를) 잃어 부임지가 ${R(id).displayName}(으)로 바뀌었다.`,'war');}
const myPost=()=>{const me=meOf();return me&&!me.king&&!isWander()?postOf(me):null;};
// 인물 정보에 보이는 말
function postText(o){const id=postOf(o);if(!id)return '';const r=R(id),tag=o.king?'도읍':r.governor===o.id?'태수':r.govPending===o.id?'태수로 부임하는 중':(G.convoys||[]).some(c=>!c.back&&c.to===id&&c.officers.includes(o.id))?'가는 중':o.location!==id||o.travel?'자리를 비움':'';
  return `${esc(r.displayName)}${tag?` <span class="small muted">(${tag})</span>`:''}`;}
// ---------- 부임지 옮기기 ----------
const postPeople=n=>officersOf(n).filter(o=>!o.king&&o.status==='active'&&o.location&&!o.travel&&!o.marching&&R(o.location).owner===n);
const postRegs=(n,o)=>o?regionsOf(n).filter(r=>r.id!==postOf(o)&&(r.id===o.location||ownPath(n,o.location,r.id))):[];
function movePost(o,rid){for(const x of G.regions){if(x.governor===o.id&&x.id!==rid){x.governor=null;}if(x.govPending===o.id&&x.id!==rid)x.govPending=null;}
  if(o.id===G.me)o.post={id:rid,n:o.nation};const r=R(rid);if(o.location===rid)return `${cJo(o.name,'은','는')} 이제 ${r.displayName}에서 일한다`;
  sendOfficers(o.nation,[o.id],rid).forEach(m=>logMsg(m));return `${cJo(o.name,'이','가')} ${r.displayName}(으)로 부임한다`;}
// 길을 떠나기 전에 부임지를 적어 두고, 달이 바뀌거나 화면을 새로 그릴 때 맞춘다
{const _tr=transfer;transfer=function(){try{postSync();}catch(e){}return _tr.apply(this,arguments);};}
{const _rs=renderSide;renderSide=function(){try{postSync();}catch(e){}return _rs.apply(this,arguments);};}
{const _et=endTurn;endTurn=async function(){const res=await _et.apply(this,arguments);try{sstep(postSync);}catch(e){console.error(e);}return res;};}
