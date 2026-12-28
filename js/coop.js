/* ============================================================================
   한 나라를 둘이 함께 맡기 (mpsync.js의 mpSeatOf·mpCo와 짝)
   - 나라 몫의 달 계산은 앞자리(왕, 없으면 먼저 온 사람)에서 한 번만 돈다. 나머지 자리는 제 인물 일만 한다
   - 상대가 맡은 인물은 왕이라도 마음대로 부리지 못한다. 왕의 명령도 저절로 내려오지 않는다 (채팅으로 부탁한다)
   ============================================================================ */
// 상대 플레이어가 맡은 인물은 일꾼 목록에서 뺀다
{const _f=freeOfficers;freeOfficers=function(){const L=_f.apply(this,arguments);return MPX.on?L.filter(o=>o.id===G.me||!isMeAny(o.id)):L;};}
{const _d=canDuty;canDuty=function(o){return _d.apply(this,arguments)&&!(MPX.on&&isMeAny(o.id));};}
{const _p=playerNationTurn;playerNationTurn=function(){if(!MPX.on)return _p.apply(this,arguments);if(mpCo())return;const L=G.officers.filter(o=>o.id!==G.me&&o.nation===G.player&&isMeAny(o.id)&&!o.busy);for(const o of L)o.busy=true;try{return _p.apply(this,arguments);}finally{for(const o of L)o.busy=false;}};}
// 나라가 무너지면 저마다 제 무리를 이끈다
// 누가 무리를 이끌고 떠날 때도 상대 플레이어의 인물은 따라가지 않는다 (스스로 정한다)
const coopKeep=f=>function(){if(!MPX.on)return f.apply(this,arguments);const L=G.officers.filter(o=>o.id!==G.me&&isMeAny(o.id)&&o.status==='active');for(const o of L)o.status='_away';try{return f.apply(this,arguments);}finally{for(const o of L)if(o.status==='_away')o.status='active';}};
fallToWander=coopKeep(fallToWander);leaveToWander=coopKeep(leaveToWander);walkAway=coopKeep(walkAway);riseWithRegion=coopKeep(riseWithRegion);
// 왕이 상대 플레이어면 컴퓨터가 그 이름으로 명령을 지어 내지 않는다
{const _i=issueOrder;issueOrder=function(){const old=G.order,r=_i.apply(this,arguments),od=G.order;if(MPX.on&&od&&od!==old&&od.by!==G.me&&isMeAny(od.by)){G.order=old||null;const M=(G.orderNews||[]).filter(x=>x.kind==='new'&&x.od===od).map(x=>x.msg);G.orderNews=(G.orderNews||[]).filter(x=>!(x.kind==='new'&&x.od===od));if(M.length)G.log=G.log.filter(l=>!M.includes(l.s));}return r;};}
// 나라 살림 숫자와 나라 소식은 앞자리의 것을 나눠 받는다
{const _c=checkEnd;checkEnd=function(){try{if(mpCo()){const a=mpSeatOf(G.player);for(const k of ['lastIncome','lastCourt']){const v=mpSeatVal(a,k);if(v)G[k]=mpClone(v);}
    const me=OFF(mpSeatVal(a,'me')),nm=regionsOf(G.player).map(x=>x.displayName),have=new Set((G.log||[]).map(l=>l.s)),T=[G.year+'.'+G.month,G.month>1?G.year+'.'+(G.month-1):(G.year-1)+'.12'],t=(mpSeatVal(a,'log')||[]).filter(l=>T.includes(l.t)&&!have.has(l.s)&&nm.some(x=>l.s.includes(x))&&!(me&&l.s.includes(me.name))&&!/(^|[^가-힣])(나|내|나의|나를|나와|나에게|내가)[ ,.]/.test(l.s)).slice(0,14);if(t.length)G.log=t.map(x=>({...x})).concat(G.log||[]);}}catch(e){console.error(e);}return _c.apply(this,arguments);};}
// 내가 죽었을 때 상대 플레이어가 맡은 인물로는 이어 갈 수 없다
{const _h=heirCandidates;heirCandidates=function(){const L=_h.apply(this,arguments);return MPX.on?L.filter(h=>!isMeAny(h.o.id)):L;};}
