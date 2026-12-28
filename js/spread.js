/* ============================================================================
   장수 고르게 나누기
   - 나라마다 고을 수의 두 배쯤 인재를 두고(SPR.per), 달마다 사람이 몰린 고을에서 모자란 고을로 조금씩 옮긴다
   - 컴퓨터 나라와 내가 신하인 나라는 저절로. 내가 왕이면 「인재」 창의 단추로 한 번에 나눈다 (길 위의 시간이 든다)
   ============================================================================ */
const SPR={per:2,extra:2,max:60};
const sprAt=o=>{if(!o.travel)return o.location;const c=(G.convoys||[]).find(c=>c.officers&&c.officers.includes(o.id));return c?c.to:o.location;};// 길 위의 사람은 닿을 고을로 센다
const sprWant=regs=>Math.min(SPR.max,regs*SPR.per+SPR.extra);
{const _bc=baseOfficerCount;baseOfficerCount=function(n,regs,fam){const v=_bc.apply(this,arguments);return n==='중립'?v:Math.max(v,sprWant(regs||0)-(fam||0));};}
// 옮길 수 있는 사람: 왕 · 태수 · 나 · 길 위 · 출정 · 다친 사람 · 맡은 임무가 있는 사람은 빼고
const sprFree=o=>o.status==='active'&&!o.king&&!o.travel&&!o.marching&&!(o.injured>0)&&!isMeAny(o.id)&&!dutyOn(o)&&R(o.location)&&R(o.location).governor!==o.id&&R(o.location).govPending!==o.id;
// 사람이 가장 많은 고을에서 가장 적은 고을로, 차이가 둘 이상일 때만. [{o,from,to}]
function spreadPlan(n,max,skip){const cap=G.nations[n]&&G.nations[n].capital,L=regionsOf(n).filter(r=>!skip||!skip.has(r.id));if(L.length<2)return [];const by=new Map(L.map(r=>[r.id,[]]));
  for(const o of officersOf(n)){if(o.status!=='active')continue;const at_=sprAt(o);if(by.has(at_))by.get(at_).push(o);}
  const edge=new Map(L.map(r=>[r.id,neighborsOf(r.id).some(x=>R(x).owner!==n)?1:0])),cnt=id=>by.get(id).length-(id===cap?1:0),out=[];/* 도읍은 한 사람 더 */
  while(out.length<max){const to=L.slice().sort((a,b)=>cnt(a.id)-cnt(b.id)||edge.get(b.id)-edge.get(a.id)||b.pop-a.pop)[0],src=L.filter(r=>cnt(r.id)>=cnt(to.id)+2&&by.get(r.id).some(sprFree));if(!src.length)break;
    const mx=Math.max(...src.map(r=>cnt(r.id))),near=src.filter(r=>cnt(r.id)>=mx-1).map(r=>[r,hopsBetween(r.id,to.id,9)]).sort((a,b)=>a[1]-b[1])[0][0],here=by.get(near.id),F=here.filter(sprFree),wit=by.get(to.id).some(o=>o.role==='책사'),fit=x=>(x.role==='책사')!==wit&&here.filter(y=>y.role===x.role).length>1,o=F.find(x=>!x.famous&&fit(x))||F.find(x=>!x.famous)||F.find(fit)||F[0];/* 이름난 인물은 나중에 */
    here.splice(here.indexOf(o),1);by.get(to.id).push(o);out.push({o,from:near.id,to:to.id});}
  return out;}
{const _am=aiMoves;aiMoves=function(n,regs,offs,myReg){/* 예전의 아무 데나 옮기기는 빼고 병력만 옮긴다 */_am.call(this,n,regs,()=>[],myReg);const skip=n===G.player?ruleDomain():null;if(skip&&myReg)skip.add(myReg);
  for(const m of spreadPlan(n,Math.max(2,Math.ceil(regs.length/3)),skip)){m.o.location=m.to;const t=R(m.to);if(!t.governor&&!t.govPending)t.governor=m.o.id;}};}
// 사람이 모자란 나라는 제 땅의 재야 인재를 맞아들인다 (내가 왕인 나라는 스스로 찾는다)
function spreadHire(n){const N=G.nations[n];if(!N||!N.alive||N.wander||N.raider||n==='중립'||n===G.player&&isKing())return;const L=regionsOf(n),k=officersOf(n).length,lack=sprWant(L.length)-k;if(!L.length||lack<=0||Math.random()>Math.min(.85,.12+lack/Math.max(4,L.length)*.5))return;
  const t=L.slice().sort((a,b)=>officersOf(n).filter(o=>o.location===a.id).length-officersOf(n).filter(o=>o.location===b.id).length)[0],own=G.ronin.filter(p=>!p.found&&!p.bond&&R(p.location)&&R(p.location).owner===n),p=own.length?pick(own):makeRoninNear(t.id);G.ronin=G.ronin.filter(x=>x!==p);
  const o=newOfficer(n,{name:p.name,role:p.role,stats:p.stats,age:p.age,location:t.id,sprite:p.sprite,loyalty:rint(66,86),...(p.fem!=null?{fem:p.fem}:{})});const rs=ranksOf(n);o.rank=rs[rs.length-1].id;if(!t.governor&&!t.govPending)t.governor=o.id;}
{const _om=officersMonthly;officersMonthly=function(n){const r=_om.apply(this,arguments);try{spreadHire(n);}catch(e){console.error(e);}return r;};}
// 내가 왕일 때: 어떻게 나눌지 보여 주고 한 번에 보낸다
function spreadDialog(){if(!isKing())return toast('왕만 온 나라의 인재를 옮길 수 있습니다');const n=G.player,P=spreadPlan(n,60);if(!P.length)return toast('이미 고르게 나뉘어 있습니다');const c={};for(const o of officersOf(n))if(o.status==='active'){const l=sprAt(o);c[l]=(c[l]||0)+1;}const d={...c};for(const m of P){d[m.from]--;d[m.to]=(d[m.to]||0)+1;}
  const one=x=>regionsOf(n).filter(r=>(x[r.id]||0)<=1).length;
  modal(`<h2>🧭 인재 고르게 나누기</h2><p>사람이 몰린 고을에서 모자란 고을로 <b>${P.length}명</b>을 보냅니다. 한 사람 이하인 고을이 <b>${one(c)}곳 → ${one(d)}곳</b>이 됩니다.</p><p class="small muted">태수와 임무를 맡은 사람은 그대로 둡니다. 먼 고을은 닿는 데 여러 달 걸립니다.</p><div class="sp-list">${P.map((m,i)=>`<label><input type="checkbox" data-i="${i}" checked> ${portraitHTML(m.o,28)} <b>${esc(m.o.name)}</b> <small class="muted">${m.o.role}</small> <span>${esc(R(m.from).displayName)} → ${esc(R(m.to).displayName)}</span></label>`).join('')}</div><div class="modal-btns"><button onclick="closeModal()">그만두기</button><button class="primary" data-go>보내기</button></div>`,box=>{
    box.querySelector('[data-go]').onclick=()=>{const S=P.filter((m,i)=>box.querySelector(`[data-i="${i}"]`).checked),by={};for(const m of S)(by[m.to]=by[m.to]||[]).push(m.o.id);let bad=[];for(const t in by)for(const s of sendOfficers(n,by[t],+t)||[])if(/없|못|부족|불가/.test(s))bad.push(s);closeModal();const go=S.filter(m=>m.o.travel||m.o.location===m.to).length;toast(`🧭 ${go}명이 새 고을로 떠났습니다${bad.length?` · ${bad[0]}`:''}`,4500);refreshAll();};});}
