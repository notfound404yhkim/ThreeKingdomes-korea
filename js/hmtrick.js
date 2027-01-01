/* ============================================================================
   회맹의 뒷면: 품은 술 · 사약을 탄 잔 · 웃음 뒤의 칼
   - 품은 술: 지닌 술(me.wine)을 꺼내 모두에게 낸다. 자리의 모든 왕과 사이가 오르고, 그 뒤 잔·덕담·정세 이야기의 효과도 1씩 오른다 (한 회맹에 한 사람 한 번)
   - 사약을 탄 잔: 한 사람에게 권한다. 자리에 사람이 많을수록 성공은 어렵고 들키기 쉽다. 유저가 맡은 왕은 숨지지 않고 크게 앓는다
   - 컴퓨터 왕도 사이가 몹시 나쁘면 아주 드물게 독이 든 잔을 권한다 (m.v). 사이가 나쁜 왕의 잔은 은비녀로 살필 수 있다
   - 웃음 뒤의 칼: 교활하거나 야심 있는 왕은 웃으며 잔을 나눈 뒤 몇 달 안에 약조를 깨고 쳐들어온다. 우리도 똑같이 할 수 있다
   나라 상태 N.smile = {t 노리는 나라, at 치는 달(컴퓨터), until, ok 들키지 않음}   N.lax = {by, until} 방심한 나라의 고을은 방어도가 내려간다
   ============================================================================ */
const HT={def:10,lax:3,keep:6,wine:{tak:1,clear:2,dawn:3,sogok:4,grape:5},pois:{sly:.1,ambit:.07,cool:.04,bold:.03},smile:{sly:.3,ambit:.22,cool:.08,bold:.05}};
const htRel=(a,b)=>(G.nations[a.nation].relations||{})[b.nation]||0;// a 가 b 를 보는 마음
const htFlush=()=>{if(MP.on&&!MPX.pass&&typeof mpFlush==='function')mpFlush();};
const htSay=(m,o,s)=>{if(hmNow()&&!MPX.pass&&hmFind(m.id))hmSay(m,o,s);};
// 사람이 많을수록 성공은 어렵고 들키기 쉽다 (n: 자리의 왕)
const htWin=(a,b,n)=>clampN(poisonOdds(a,b)-.06*(n-2),.12,.5);
const htWinM=(m,a,b)=>clampN(htWin(a,b,hmIn(m).length)+(hpWith(m,a,b,'pois')?.12:0),.12,.62),htOutM=(m,a,b)=>clampN(htOut(a,b,hmIn(m).length)-(hpWith(m,a,b,'pois')?.1:0),.12,.95);// 함께 짠 왕이 있으면 (hmplot.js)
const htOut=(a,b,n)=>clampN(.35+.12*(n-2)-(ST(a,'int')-ST(b,'int'))/300,.2,.95);

// ---------- 품은 술 ----------
function htWine(k){const me=hmMe(),m=hmOf(me),w=WINES[k];if(!m||m.st!=='open'||!w||!wineN(me,k))return;m.u=m.u||{};if(m.u['w:'+me.id])return toast('이 자리에서는 이미 술을 냈습니다');const L=hmIn(m).filter(o=>o!==me),j=jarsFor(L.length+1);if(wineN(me,k)<j)return toast(`왕 ${L.length+1}명이 마시려면 ${j}병이 필요합니다`);
  m.u['w:'+me.id]=1;m.wn=1;me.wine={...me.wine,[k]:wineN(me,k)-j};const v=HT.wine[k];for(const o of L){envRel(me.nation,o.nation,v);envRel(o.nation,me.nation,v);addBond(me,o,Math.max(1,Math.round(w.b/3)));}htFlush();
  hmSay(m,me,`먼 길에 품고 온 ${w.n}이오. 함께 비웁시다.`.replace('주이오','주요'));const A=L.filter(o=>!hmHum(o));if(A.length){const o=pick(A);hmLater(m,1300,x=>hmSay(x,o,k==='grape'?'이런 붉은 술은 처음 보오! 귀한 것을 내셨구려.':k==='tak'?'허허, 이런 수수한 술이 오히려 정겹구려.':'향이 참으로 좋구려. 이 자리를 오래 잊지 못하겠소.'));}
  hmLater(m,700,x=>hmSay(x,null,`${me.nation} 왕이 ${w.n}(을)를 내어 자리가 무르익었습니다. ${L.map(o=>o.nation).join('·')}과(와) 사이 +${v}, 이제 나누는 잔과 이야기도 +1`.replace('(을)를',cJo(w.n,'을','를').slice(w.n.length))));if(typeof actSfx==='function')actSfx('banquet');hmDraw();refreshAll();}
function htWineAsk(){const me=hmMe(),m=hmOf(me);if(!m)return;const n=hmIn(m).length,j=jarsFor(n),L=Object.keys(WINES).filter(k=>wineN(me,k));
  modal(`<div class="det"><h2>${wineIcon('house')} 품은 술을 꺼낸다</h2><p class="small muted">왕 ${n}명 · ${j}병을 냅니다. 좋은 술일수록 모든 왕과 사이가 더 오르고, 이 자리에서 나누는 잔과 이야기의 효과도 커집니다. 한 자리에서 한 번 낼 수 있습니다.</p><div class="lt-l">${L.map(k=>`<button class="lt-r" data-v="${k}" ${wineN(me,k)<j?'disabled':''}><span class="lt-i">${wineIcon(k)}</span><span><b>${WINES[k].n}</b><small>지닌 것 ${wineN(me,k)}병${wineN(me,k)<j?' · <span class="red">모자람</span>':` · 모든 왕과 사이 +${HT.wine[k]}`}</small></span></button>`).join('')}</div><div class="modal-btns"><button onclick="closeModal()">그만두기</button></div></div>`,box=>box.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{closeModal();htWine(b.dataset.v);}));}

// ---------- 사약을 탄 잔 ----------
// a 가 권한 독배를 b 가 비웠다. F 로 결과를 정해 부를 수 있다 (은비녀로 드러난 때)
function htVenom(m,a,b,F){m=hmFind(m.id);if(!m||m.st!=='open'||!a||!b)return null;const K=hmIn(m),n=K.length;if(!K.includes(a)||!K.includes(b))return null;const win=F?F.win:Math.random()<htWinM(m,a,b),out=F?F.out:Math.random()<htOutM(m,a,b),hum=isMeAny(b.id);m.v=null;b.poisonT=G.turn;const GA=hgOf(a),GB=hgOf(b),KN=out?assassinKin(a,b):null,PT=out?hpWith(m,a,b,'pois'):null,KP=PT?assassinKin(PT,b):null;let dead=false,s;const A=`${a.nation} 왕 ${a.name}`,B=`${b.nation} 왕 ${b.name}`,bn=b.nation;
  if(win){if(!hum&&Math.random()<.5){kill(b,'회맹 자리에서 잔을 비운 뒤 쓰러져 숨졌다',out?a.nation:null);dead=b.status!=='active';if(dead)slainMark(a,b,out,'독',true);}if(!dead){b.sick=Math.max(b.sick||0,3);b.sickSev=true;b.health=Math.max(10,(b.health==null?80:b.health)-15);}}
  if(!win&&!out){htFlush();return {win,out,dead};}
  if(out){for(const x of K)if(x!==a&&x!==PT)envRel(x.nation,a.nation,x===b?-40:-20);const ty=treaty(a.nation,bn);if(ty&&ty!==VASSAL){MS_Q=true;try{breakTreaty(a.nation,bn);}finally{MS_Q=false;}}assassinGrief(a,b,dead,KN);addFame(a,-12,'회맹 자리에서 사약을 씀');if(!GB&&Math.random()<.3)wound(a,false);if(PT){if(dead)slainHeir(PT,b);hpBlame(K,PT,b,dead,KP,a);}}
  s=`🧪 ${R(m.rid).displayName}의 회맹 자리에서 ${win?`${cJo(B,'이','가')} 잔을 비운 뒤 ${dead?'숨졌다':'쓰러져 크게 앓아누웠다'}. `:''}${out?`${win?'':cJo(B,'이','가')+' 받은 잔에서 '}${cJo(A,'이','가')} 사약을 탄 것이 드러났다! 모인 왕들이 모두 등을 돌렸다.`:'아무도 까닭을 모른다.'} 회맹은 그대로 깨졌다.`;
  if(!win&&out)s=`🧪 ${R(m.rid).displayName}의 회맹 자리에서 ${cJo(A,'이','가')} ${B}에게 권한 잔에 사약이 든 것이 드러났다! 모인 왕들이 모두 등을 돌렸고, 회맹은 그대로 깨졌다.`;
  if(PT)s+=` ${PT.nation} 왕 ${PT.name}도 함께 짠 일임이 드러났다!`;
  hmTell(m,s,true);hmNews(m,s,true);if(typeof slAdd==='function')slAdd('dip',s.replace(/^🧪 /,''));if(dead){const e=m.L.find(x=>x.id===b.id);if(e)e.st='no';delete b.hm;}hmDrop(m);htFlush();if(out&&GB)hgAvenge({a:a.id,b:b.id,ga:GA?GA.id:0,gb:GB.id,rid:m.rid,dead:dead?1:0,ids:K.map(x=>x.id)});
  if(hmNow()&&!MPX.pass){toast(s,5500);if(typeof actSfx==='function')actSfx(out?'fail':'plot');refreshAll();}return {win,out,dead,s};}
async function htVenomAsk(id){if(hcNo())return;const me=hmMe(),m=hmOf(me),T=OFF(id),N=G.nations[G.player],ap=apOf('poison');if(!m||m.st!=='open'||!hmIn(m).includes(T)||!bagN(me,'poison'))return;const n=hmIn(m).length;if(m.u&&m.u[hmPair('v',me,T)])return toast('이미 경계하고 있습니다');if(usesAP(G.player)&&N.ap<ap)return toast(`행동력이 ${ap} 필요합니다`);
  if(!await sureAsk('🧪 사약을 탄 잔을 권한다',`<b>${esc(T.nation)} 왕 ${esc(T.name)}</b>의 잔에 사약을 탑니다. 사약 1개와 행동력 ${ap}이 듭니다.<br>성공할 듯 <b>${Math.round(htWinM(m,me,T)*100)}%</b> · 들킬 듯 <b class="red">${Math.round(htOutM(m,me,T)*100)}%</b> <span class="small muted">(자리에 왕 ${n}명. 많을수록 어렵고 들키기 쉽습니다)</span>${hpWith(m,me,T,'pois')?`<br>🤫 ${esc(hpWith(m,me,T,'pois').nation)} 왕이 눈을 돌려 줍니다.`:''}<br>들키면 모인 왕들이 모두 등을 돌리고, 맺은 약조가 깨지며, 명성이 12 떨어집니다.${hmHum(T)?' 다른 사람이 맡은 왕이라 숨지지는 않고, 그 사람이 잔을 사양할 수도 있습니다.':''}`,'잔을 권한다'))return;
  const x=hmOf(me);if(!x||x!==hmFind(m.id)&&x.id!==m.id||x.st!=='open'||!hmIn(x).includes(T)||!bagN(me,'poison')||usesAP(G.player)&&N.ap<ap||!hmNow()||hmHum(T)&&hmFar(T)<0)return;if(usesAP(G.player))N.ap-=ap;bagOf(me).poison=Math.max(0,bagN(me,'poison')-1);x.u=x.u||{};x.u[hmPair('v',me,T)]=1;htFlush();hmSay(x,me,pick(HM_CUP));hcUse(x,me);
  if(hmHum(T)){const i=hmFar(T);if(i<0)return;hmBox(x.id).ask={o:T.id,t:Date.now()};mpTo(i,{t:'hmr',op:'cup',m:x.id,v:1});hmDraw();return;}
  const ok=Math.random()<(htRel(T,me)>=-30?.92:.6);hmLater(x,1200,y=>{hmSay(y,T,pick(ok?HM_CUPY:HM_CUPN));if(!ok)return toast('🧪 잔을 받지 않았습니다. 사약만 버렸습니다',3500);hmLater(y,1500,z=>{const r=htVenom(z,me,T);if(r&&!r.win&&!r.out){hmSay(z,null,`${T.nation} 왕의 소매에 잔이 엎질러졌습니다`);toast('🧪 잔이 엎질러져 실패했습니다. 들키지는 않았습니다',4000);}});});refreshAll();}
// 받은 잔: 독이 들었거나, 은비녀로 살필 때
function htCup(m,me,o,c,v){const bad=!!c.v;if(bad&&m.v&&m.v.a===o.id)m.v=null;if(c.from!=null)mpTo(c.from,{t:'hmr',op:'cupr',m:m.id});
  if(v===3){hmSay(m,me,'은비녀를 잔에 담가 보겠소. 언짢게 여기지 마시오.');if(bad&&Math.random()<.85)hmLater(m,1200,x=>{hmSay(x,null,'은비녀가 검게 변했습니다!');htVenom(x,o,me,{win:false,out:true});});else hmLater(m,1200,x=>{hmSay(x,null,'은비녀는 그대로였습니다');if(!hmHum(o))hmSay(x,o,'나를 의심하는 것이오? 술맛이 가셨소.');envRel(o.nation,me.nation,-2);htFlush();hmDraw();});return hmDraw();}
  hmSay(m,me,pick(v?HM_CUPY:HM_CUPN));if(v)hmLater(m,1100,x=>{const r=htVenom(x,o,me);if(r&&!r.win&&!r.out){hmSay(x,null,`${me.nation} 왕의 손이 미끄러져 잔이 엎질러졌습니다`);if(c.from!=null)mpNote(c.from,'🧪 잔이 엎질러져 실패했다. 들키지는 않았다.');}});else htFlush();hmDraw();}
{const _hg=hmGot;hmGot=function(q,from){const r=_hg.apply(this,arguments);if(q.op==='cup'&&q.v){const m=hmFind(String(q.m)),c=m&&hmBox(m.id).cup.find(c=>c.from===from);if(c)c.v=1;}return r;};}

// ---------- 회맹이 열릴 때: 속마음을 정한다 (세계 몫) ----------
function htPlot(m){const L=hmIn(m),n=L.length;
  for(const a of L){if(hmHum(a))continue;const p=personaOf(a),N=G.nations[a.nation];
    if(!m.v){const V=L.filter(b=>b!==a&&htRel(a,b)<=-60).sort((x,y)=>htRel(a,x)-htRel(a,y));if(V.length&&Math.random()<(HT.pois[p]||.01)/(n-1))m.v={a:a.id,b:V[0].id};}
    if(!N.smile&&!(N.coWar&&N.coWar.until>=G.turn)){const nb=nationNeighbors(a.nation),V=L.filter(b=>b!==a&&nb.has(b.nation)&&treaty(a.nation,b.nation)!==VASSAL&&powerOf(a.nation)>powerOf(b.nation)*.8);if(V.length&&Math.random()<(HT.smile[p]||.02))N.smile={t:pick(V).nation,at:G.turn+2+Math.floor(Math.random()*3),until:G.turn+8,ok:1,k:a.id};}}}
// 회맹이 끝날 때까지 아무도 자리에 앉지 않았다면, 컴퓨터 왕끼리의 독배는 여기서 갈린다
function htPlotEnd(m){const A=hmIn(m).filter(o=>!hmHum(o));for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const r=Math.random(),d=r<.75?2+Math.floor(Math.random()*3):r<.9?0:-4;if(d){envRel(A[i].nation,A[j].nation,d);envRel(A[j].nation,A[i].nation,d);}}
  const v=m.v;if(!v)return;const a=OFF(v.a),b=OFF(v.b);m.v=null;if(a&&b&&a.status==='active'&&b.status==='active'&&!hmHum(b))htVenom(m,a,b);}
// ---------- 등 뒤를 친다 ----------
function htStrike(n,t,k){const N=G.nations[n],S=N.smile,ty=treaty(n,t),K=k||kingOf(n),T=kingOf(t);N.smile=null;if(S&&S.ok)G.nations[t].lax={by:n,until:G.turn+HT.lax};if(ty&&ty!==VASSAL){MS_Q=true;try{breakTreaty(n,t);}finally{MS_Q=false;}}envRel(t,n,ty?-10:-30);if(K&&T){addFeud(K,T,20);addFame(K,-8,'웃으며 잔을 나눈 뒤 등을 침');}
  return `🗡 회맹에서 웃으며 잔을 나누던 ${n} 왕 ${K?cJo(K.name,'이','가'):'이'} ${ty?`${t}과의 ${ty} 약조를 깨고 `.replace('과의',cJo(t,'과','와').slice(t.length)+'의'):`${t}의 `}등을 노렸다!${S&&S.ok?` 방심하던 ${t}의 고을은 ${HT.lax}달 동안 방비가 허술하다 (방어도 −${HT.def}).`:''}`;}
function htMonthly(){for(const n of NATION_IDS){const N=G.nations[n];if(!N)continue;if(N.lax&&N.lax.until<G.turn)N.lax=null;const S=N.smile;if(!S)continue;if(!realNation(n)||!realNation(S.t)||S.until<G.turn){N.smile=null;continue;}if(isHuman(n)&&isMeAny((kingOf(n)||{}).id)||S.at==null)continue;
  if(kingOf(n)&&S.k&&kingOf(n).id!==S.k||treaty(n,S.t)===VASSAL){N.smile=null;continue;}/* 새 왕은 그 뜻을 잇지 않는다 */
  if(G.turn>=S.at){const t=S.t,s=htStrike(n,t);N.coWar={t,until:G.turn+6};N.idle=Math.max(N.idle||0,6);if(typeof slAdd==='function')slAdd('dip',s.replace(/^🗡 /,''));logTo(NATION_IDS.filter(x=>x===t||x===n||realNation(x)&&isHuman(x)&&nationNeighbors(x).has(n)),s,'war');}
  else if(G.turn===S.at-1&&isHuman(S.t)&&Math.random()<.55)logTo(S.t,`🗣 ${n} 왕이 회맹에서 돌아온 뒤 군사와 군량을 자주 살핀다는 소문이 있다.`,'event');}}
MONTH_TAIL.push(()=>wstep(htMonthly));
{const _d=defenseOf;defenseOf=function(r){const v=_d.apply(this,arguments),N=r&&G.nations[r.owner];return N&&N.lax&&N.lax.until>=G.turn?Math.max(0,v-HT.def):v;};}
// 우리가 품는 칼
const htSense=(me,T,n)=>clampN(.18+.04*(n-2)+(ST(T,'int')-ST(me,'int'))/200+(personaOf(T)==='care'||personaOf(T)==='sly'?.1:0),.05,.7);
async function htSmile(id){const me=hmMe(),m=hmOf(me),T=OFF(id),N=G.nations[G.player];if(!m||m.st!=='open'||!hmIn(m).includes(T))return;if(!(m.u&&(m.u[hmPair('c',me,T)]||m.u[hmPair('g',me,T)])))return toast('먼저 잔이나 덕담을 나누어 마음을 놓게 해야 합니다',3500);if(treaty(G.player,T.nation)===VASSAL)return toast('속국 사이에서는 할 수 없습니다');if(N.smile&&N.smile.t===T.nation)return toast('이미 그 나라의 등 뒤를 노리고 있습니다');
  if(usesAP(G.player)&&N.ap<1)return toast('행동력이 없습니다');const n=hmIn(m).length;if(!await sureAsk('🗡 웃음 뒤에 칼을 품는다',`<b>${esc(T.nation)}</b>의 마음을 놓게 해 두고 등 뒤를 노립니다.<br>${HT.keep}달 안에 그 나라의 외교 창에서 <b>「등 뒤를 친다」</b>를 고르면, 사신 없이 그 자리에서 약조가 끝나고 그 나라 모든 고을의 방어도가 ${HT.lax}달 동안 ${HT.def} 내려갑니다.<br><span class="small muted">눈치챌 듯 ${Math.round(htSense(me,T,n)*100)}%. 눈치채면 사이가 6 나빠지고 방심하지 않습니다. 등을 치면 명성 −8, 다른 나라들의 믿음도 떨어집니다.</span>`,'칼을 품는다'))return;
  const x=hmOf(me);if(!x||x.st!=='open'||!hmIn(x).includes(T)||usesAP(G.player)&&N.ap<1)return;if(usesAP(G.player))N.ap--;const ok=Math.random()>=htSense(me,T,n);N.smile={t:T.nation,until:G.turn+HT.keep,ok:ok?1:0,k:me.id};if(!ok){envRel(T.nation,me.nation,-6);hmSay(x,T,'그대의 웃음이 오늘따라 차갑게 보이는구려.');}htFlush();toast(ok?`🗡 ${cJo(T.name,'은','는')} 아무것도 눈치채지 못했습니다`:`🗡 ${cJo(T.name,'이','가')} 낌새를 챘습니다. 방심하지 않을 것입니다`,4500);refreshAll();}
async function htStrikeAsk(t){const N=G.nations[G.player],S=N.smile,ty=treaty(G.player,t);if(!isKing()||!S||S.t!==t||S.until<G.turn)return toast('때를 놓쳤습니다');if(!await sureAsk('🗡 등 뒤를 친다',`${ty?`<b>${esc(t)}</b>과의 ${esc(ty)} 약조를 사신 없이 바로 깹니다. 이제 서로 칠 수 있습니다.`.replace('</b>과의','</b>'+cJo(t,'과','와').slice(t.length)+'의'):`<b>${esc(t)}</b>의 빈틈을 노립니다.`}<br>${S.ok?`그 나라 고을의 방어도가 ${HT.lax}달 동안 ${HT.def} 내려갑니다. 군사를 먼저 갖추어 두세요.`:'이미 눈치채고 있어 방비는 허술하지 않습니다.'}<br><span class="small muted">명성 −8 · 그 나라와 원수가 되고, 다른 나라들의 믿음도 떨어집니다.</span>`,'친다'))return nationDiplo(t);
  if(!N.smile||N.smile.t!==t)return;const s=htStrike(G.player,t,meOf());closeModal();logMsg(s,'war');if(MP.on)for(const i of mpSeatsOf(t))if(i!==MP.my)mpNote(i,s,true);htFlush();toast('🗡 약조를 버렸습니다. 이제 군사를 움직일 때입니다',4500);if(typeof actSfx==='function')actSfx('plot');refreshAll();}
{const _nd=nationDiplo;nationDiplo=function(n){const r=_nd.apply(this,arguments),a=document.querySelector('#modal-box .nd-acts'),S=G.nations[G.player].smile;if(a&&isKing()&&!isWander()&&S&&S.t===n&&S.until>=G.turn){const x=document.createElement('button');x.className='danger';x.innerHTML=`<span>🗡</span><b>등 뒤를 친다</b><small>사신 없이 약조를 깸 · ${S.until-G.turn+1}달 안에</small>`;x.onclick=()=>htStrikeAsk(n);a.append(x);}return r;};}
// ---------- 「그 밖에」의 차림 ----------
function htMore(m,me,T){const u=m.u||{},w=wineSum(me),wd=u['w:'+me.id];return `<button data-m="wine" ${w&&!wd?'':'disabled'}>${wineIcon('house')} 품은 술을 꺼낸다 <small class="muted">${wd?'이미 냄':w?`지닌 술 ${w}병 · 모든 왕과 사이가 오름`:'주막에서 술을 사 와야 함'}</small></button>${T&&hmIn(m).length>2?`<button data-m="pact" ${u[hpKey(me,T)]?'disabled':''}>🤫 ${esc(T.name)}에게 귓속말을 건넨다 <small class="muted">${u[hpKey(me,T)]?'이미 나눔':'둘이 짜고 다른 왕을 노리는 밀담'}</small></button>`:''}${T?`<button data-m="smile">🗡 ${esc(T.nation)}의 등 뒤를 노린다 <small class="muted">웃으며 마음을 놓게 하고 나중에 침 · 행동력 1</small></button>${bagN(me,'poison')?`<button data-m="venom" ${u[hmPair('v',me,T)]?'disabled':''}>${wineIcon('venom')} ${esc(T.name)}에게 사약을 탄 잔을 권한다 <small class="muted">성공할 듯 ${Math.round(htWinM(m,me,T)*100)}% · 들킬 듯 ${Math.round(htOutM(m,me,T)*100)}%</small></button>`:''}`:''}`;}
const htAct=(k,T)=>{if(k==='wine'){htWineAsk();return true;}if(k==='pact'){if(T)hpDialog(T.id);return true;}if(k==='venom'||k==='smile'){if(T)(k==='venom'?htVenomAsk:htSmile)(T.id);return true;}return false;};
// ---------- 자리에 앉아 있는 동안: 독배와 거짓 웃음 ----------
const HT_LINE=['그대와 나는 이제 형제나 다름없소. 무엇이든 말만 하시오.','우리 사이에 군사를 둘 까닭이 무엇이오? 변경의 군사는 쉬게 하시오.','오늘 같은 날이 오래 이어지면 좋겠소. 진심이오.'];
{const _ht=hmTick;hmTick=function(){const r=_ht.apply(this,arguments);try{if(!HMR||HMR.el.hidden)return r;const m=hmFind(HMR.id),me=hmMe();if(!m||m.st!=='open'||!me)return r;const b=hmBox(m.id),t=Date.now();b.t0=b.t0||t;
  if(!b.sm&&t-b.t0>14000){b.sm=1;const k=hmIn(m).find(o=>!hmHum(o)&&(G.nations[o.nation].smile||{}).t===me.nation);if(k){hmSay(m,k,pick(HT_LINE));if(ST(me,'int')>=75&&Math.random()<.4)hmLater(m,1500,x=>{hmPut(x.id,{o:0,s:`${k.name}의 눈은 웃고 있지 않습니다…`,k:''});});else if(!b.cup.length&&!(m.u&&m.u[hmPair('c',me,k)])){hmLater(m,1500,x=>{hmSay(x,k,pick(HM_CUP));b.cup.push({o:k.id,ai:1,t:Date.now()});hmDraw();});}}}
  if(m.v&&!b.vd&&t-b.t0>9000){const a=OFF(m.v.a),o=OFF(m.v.b),L=hmIn(m);if(a&&o&&L.includes(a)&&L.includes(o)){if(o===me&&!b.cup.length){b.vd=1;hmSay(m,a,'지난 일은 이 한 잔에 모두 묻읍시다. 받으시오.');b.cup.push({o:a.id,ai:1,t,v:1});hmDraw();}else if(!hmHum(o)&&hmLead(b)){b.vd=1;m.v=null;htFlush();hmSay(m,a,'지난 일은 이 한 잔에 모두 묻읍시다. 받으시오.');hmLater(m,1500,x=>{hmSay(x,o,pick(HM_CUPY));hmLater(x,1500,y=>htVenom(y,a,o));});}}}}catch(e){console.error(e);}return r;};}
