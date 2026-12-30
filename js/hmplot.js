/* ============================================================================
   회맹의 밀담 — 두 왕이 귓속말로 짜고 셋째 왕을 함께 노린다 (왕이 셋 이상 모인 자리)
   - 사약: 둘 가운데 하나가 잔에 타고 하나가 눈을 돌린다. 성공은 쉬워지고 들키기는 어려워진다 (hmtrick.js htVenom)
   - 자객: 노려진 왕이 돌아가는 길목에 숨긴다. 자리를 먼저 떠나면 피한다
   - 등 뒤: 두 나라가 함께 약조를 깨고 칠 뜻을 품는다 (N.smile)
   - 망신: 그 자리에서 함께 몰아세운다. 숨길 것이 없어 드러날 일도 없다
   귓속말은 두 왕만 본다. 물리친 왕이 노려진 왕에게 일러바칠 수도 있다. 자객이나 사약이 드러나면 둘 다 원수가 된다
   m.pact = [{a,b 짠 두 왕, t 노려진 왕, k 꾀}]   한 회맹에 같은 두 왕의 밀담은 한 번 (m.u['p:..'])   여럿이 할 때 물음은 hmp
   ============================================================================ */
const HP={pois:{i:'🧪',n:'사약을 탄 잔',say:'의 잔에 함께 사약을 타자',d:'성공할 듯 +12% · 들킬 듯 −10%. 들키면 둘 다 원수가 됩니다',ap:1,p:-.16},road:{i:'🗡',n:'돌아가는 길의 자객',say:'이 돌아가는 길목에 자객을 숨기자',d:'회맹이 끝난 뒤 길에서 노립니다. 들키면 둘 다 원수가 됩니다',ap:2,p:-.1},strike:{i:'⚔',n:'함께 등 뒤 치기',say:'의 등 뒤를 함께 치자',d:'두 나라가 몇 달 안에 약조를 깨고 칠 뜻을 품습니다',ap:1,p:0},shame:{i:'😏',n:'여러 왕 앞에서 망신 주기',say:'에게 여러 왕 앞에서 망신을 주자',d:'그 자리에서 함께 몰아세웁니다. 그 왕의 명성 −5, 천하와의 사이도 나빠집니다',ap:1,p:.14}};
const HP_MIND={sly:.12,ambit:.1,cool:.02,bold:.03,care:-.08,warm:-.1,loyal:-.14,just:-.2};
const hpSay=(k,T)=>{const s=HP[k].say,w=`${T.nation} 왕`;return s[0]==='이'?cJo(w,'이','가')+s.slice(1):w+s;};
const hpKey=(a,b)=>hmPair('p',a,b);
// 짜고 노리는 사이라면 함께 짠 왕
const hpWith=(m,a,b,k)=>{const p=(m.pact||[]).find(p=>p.k===k&&p.t===b.id&&(p.a===a.id||p.b===a.id)),o=p&&OFF(p.a===a.id?p.b:p.a);return o&&o.status==='active'&&hmIn(m).includes(o)?o:null;};
// 컴퓨터 왕 P 가 A 의 꾀에 응할 가능성 / 물리친 뒤 T 에게 일러바칠 가능성
const hpOdds=(A,P,T,k)=>{const y=treaty(P.nation,T.nation),z=treaty(P.nation,A.nation);return clampN(.2+htRel(P,A)/170+bondOf(A,P)/220-htRel(P,T)/130+feudOf(P,T)/250+(y==='동맹'?-.3:y?-.08:0)+(z==='동맹'?.14:z?.05:0)+(HP_MIND[personaOf(P)]||0)+HP[k].p,.02,.92);};
const hpTellOdds=(A,P,T)=>clampN(.22+htRel(P,T)/140-bondOf(A,P)/250+({just:.15,loyal:.12,sly:.1,warm:-.05}[personaOf(P)]||0),.02,.75);
function hpNo(m,A,P,T,k){if(k!=='shame'&&[A,P].some(x=>treaty(x.nation,T.nation)===VASSAL))return '속국 사이라 할 수 없음';if(k==='pois'&&!bagN(A,'poison')&&!(hmHum(P)&&bagN(P,'poison')))return '지닌 사약이 없음';if(k==='pois'&&m.u&&m.u[hmPair('v',A,T)])return '이미 경계하고 있음';if(k==='road'&&!hmAway(T))return '제 고을에 있어 길에 오르지 않음';if(k==='strike'&&!hmHum(P)&&!nationNeighbors(P.nation).has(T.nation))return `${cJo(P.nation,'은','는')} 그 나라와 맞닿아 있지 않음`;return '';}
const hpOpen=(m,...L)=>{const x=m&&hmFind(m.id);return x&&x.st==='open'&&hmNow()&&L.every(o=>o&&hmIn(x).includes(o))?x:null;};
const hpWh=(m,o,s)=>hmPut(m.id,{o:o?o.id:0,s,k:'wh'});// 나에게만 보이는 말

// ---------- 귓속말을 건넨다 ----------
function hpDialog(pid,tid){const me=hmMe(),m=hmOf(me),P=OFF(pid);if(!hpOpen(m,me,P))return;const C=hmIn(m).filter(o=>o!==me&&o!==P);if(!C.length)return toast('밀담은 왕이 셋 이상 모인 자리에서 나눌 수 있습니다',3500);if(m.u&&m.u[hpKey(me,P)])return toast('이 자리에서 이미 그 왕과 귓속말을 나누었습니다');
  const T=C.find(o=>o.id===tid)||C.slice().sort((a,b)=>htRel(P,a)-htRel(P,b))[0],hum=hmHum(P),N=G.nations[G.player];
  modal(`<div class="det"><h2>🤫 ${esc(P.name)}에게 귓속말</h2><p class="small muted">누구를 함께 노릴지 고릅니다. 말은 두 사람만 듣습니다. ${hum?'상대가 직접 답합니다. 물리치거나 그 왕에게 일러바칠 수도 있습니다.':'나와 친하고 그 왕과 사이가 나쁠수록 잘 응합니다. 물리친 왕이 일러바칠 수도 있습니다.'} 같은 왕과는 한 자리에서 한 번 나눌 수 있습니다.</p><div class="hm-row hp-t">${C.map(o=>`<button data-t="${o.id}" class="${o===T?'on':''}">${portraitHTML(o,46)}<b>${esc(o.name)}</b><small style="color:${natCol(o.nation)}">${esc(nationName(o.nation))}</small></button>`).join('')}</div><div class="lt-l">${Object.keys(HP).map(k=>{const x=HP[k],no=hpNo(m,me,P,T,k)||(usesAP(G.player)&&N.ap<x.ap?`행동력이 ${x.ap} 필요함`:''),p=hum?0:hpOdds(me,P,T,k),q=(1-p)*hpTellOdds(me,P,T);return `<button class="lt-r" data-k="${k}" ${no?'disabled':''}><span class="lt-i">${x.i}</span><span><b>${x.n}</b><small>${no?`<span class="red">${esc(no)}</span>`:`${x.d} · 행동력 ${x.ap}`}</small></span>${no||hum?'':`<small>응할 듯 <b>${Math.round(p*100)}%</b><br>일러바칠 듯 ${Math.round(q*100)}%</small>`}</button>`;}).join('')}</div><div class="modal-btns"><button onclick="closeModal()">그만두기</button></div></div>`,box=>{box.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>hpDialog(pid,+b.dataset.t));box.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{closeModal();hpGo(m,P,T,b.dataset.k);});});}
function hpGo(m,P,T,k){const me=hmMe(),x=hpOpen(m,me,P,T),N=G.nations[G.player],ap=HP[k].ap;if(!x||x.u&&x.u[hpKey(me,P)]||hpNo(x,me,P,T,k)||usesAP(G.player)&&N.ap<ap)return;const far=hmHum(P)?hmFar(P):-1;if(hmHum(P)&&far<0)return toast('지금은 귓속말을 건넬 수 없습니다');
  if(usesAP(G.player))N.ap-=ap;x.u=x.u||{};x.u[hpKey(me,P)]=1;htFlush();hpWh(x,me,`${hpSay(k,T)}는 말이오. 뜻을 함께하겠소?`);
  // 곁에 있던 사람은 말을 듣지는 못해도 낌새를 챌 때가 있다
  if(MP.on)for(const i of hmSeats(x))if(i!==far&&Math.random()<.35)mpTo(i,{t:'hmr',op:'l',m:x.id,o:0,s:`${me.nation} 왕과 ${P.nation} 왕이 소매로 입을 가리고 귓속말을 나눕니다`,k:''});
  if(far>=0){toast(`🤫 ${P.name}(${mpNickOf(far)}) 님에게 귓속말을 건넸습니다`,3000);refreshAll();hgAsk(far,'hmp',{m:x.id,t:T.id,p:k}).then(v=>{const y=hpOpen(m,me,P,T);if(!y){if(hmNow())toast('🤫 자리가 흩어져 밀담이 없던 일이 되었습니다',4000);return;}hpEnd(y,me,P,T,k,v===1?1:v===2?2:0);});return;}
  const p=hpOdds(me,P,T,k),q=hpTellOdds(me,P,T),v=Math.random()<p?1:Math.random()<q?2:0;setTimeout(()=>{const y=hpOpen(m,me,P,T);if(y)hpEnd(y,me,P,T,k,v);},1300);refreshAll();}
const HP_YES=['낮게 말하시오. …좋소, 나도 그자가 눈엣가시였소.','허허, 같은 생각을 하고 있었구려. 함께하리다.','이 말은 무덤까지 가져가는 것이오. 뜻을 함께하겠소.'],HP_NO=['못 들은 것으로 하겠소. 다시는 그런 말을 꺼내지 마시오.','술이 과한 듯하구려. 그 이야기는 여기서 접읍시다.'];
// 답이 정해졌다: 1 뜻을 함께함 · 0 물리침 · 2 물리치고 일러바침. A 는 말을 꺼낸 왕
function hpEnd(m,A,P,T,k,v){const me=hmMe(),mine=A===me,w=mine?P:A;
  if(!hmHum(P))hpWh(m,P,pick(v===1?HP_YES:HP_NO));
  if(v===1){hpJoin(m,A,P,T,k);if(k!=='shame'){const s=`🤫 ${cJo(w.nation+' 왕 '+w.name,'과','와')} 밀담을 맺었다: ${HP[k].n} — ${T.nation} 왕 ${T.name}`,z=mine?A:P;toast(s,4500);logMsg(s,'event');if(mine&&hmHum(P))mpNote(hmFar(P),`🤫 ${cJo(A.nation+' 왕 '+A.name,'과','와')} 밀담을 맺었다: ${HP[k].n} — ${T.nation} 왕 ${T.name}${k==='strike'?`. ${HT.keep}달 안에 그 나라의 외교 창에서 등 뒤를 칠 수 있다`:''}`);hpWh(m,null,k==='pois'?(bagN(z,'poison')?'이제 「그 밖에」에서 사약을 탄 잔을 권할 수 있습니다. 함께 짠 왕이 눈을 돌려 줍니다':'잔은 함께 짠 왕이 권하기로 했습니다'):k==='road'?`${T.nation} 왕이 돌아가는 길목에 자객을 보냈습니다. 결과는 달이 바뀌면 알 수 있습니다`:`${HT.keep}달 안에 ${T.nation}의 외교 창에서 「등 뒤를 친다」를 고를 수 있습니다${hmHum(w)?'':`. ${w.nation}도 몇 달 안에 군사를 일으키기로 했습니다`}`);}}
  else{envRel(P.nation,A.nation,-3);envRel(A.nation,P.nation,-3);const s=`🤫 ${P.nation} 왕 ${cJo(P.name,'이','가')} 밀담을 물리쳤다. (사이 −3)`;if(mine){toast(s,4000);logMsg(s,'event');}if(v===2)hpTold(m,A,P,T,k);}
  htFlush();hmDraw();refreshAll();}
function hpJoin(m,A,P,T,k){envRel(A.nation,P.nation,3);envRel(P.nation,A.nation,3);addBond(A,P,6);if(k==='shame')return hpShame(m,A,P,T);(m.pact=m.pact||[]).push({a:A.id,b:P.id,t:T.id,k});
  if(k==='strike')for(const o of [A,P])G.nations[o.nation].smile={t:T.nation,until:G.turn+(hmHum(o)?HT.keep:8),ok:1,k:o.id,...(hmHum(o)?{}:{at:G.turn+2+Math.floor(Math.random()*3)})};}
// 일러바침: 노려진 왕이 꾀를 낸 왕을 경계하고 원한을 품는다
function hpTold(m,A,P,T,k){m.u=m.u||{};m.u[hmPair('v',A,T)]=1;envRel(T.nation,A.nation,-25);envRel(T.nation,P.nation,6);envRel(P.nation,T.nation,3);envRel(A.nation,P.nation,-17);addFeud(A,T,25);const s=`🤫 ${P.nation} 왕 ${cJo(P.name,'이','가')} 귀띔했다. ${A.nation} 왕 ${cJo(A.name,'이','가')} ${T.nation} 왕 ${cJo(T.name,'을','를')} 노리고 있다! (${HP[k].n})`,tell=(o,t)=>{if(!isMeAny(o.id))return;if(o===hmMe())mpTell(t,true);else{const i=hmFar(o);if(i>=0)mpNote(i,t,true);}};
  tell(T,s);tell(A,`🤫 ${P.nation} 왕 ${cJo(P.name,'이','가')} ${T.nation} 왕에게 밀담을 일러바쳤다! ${cJo(T.name,'이','가')} 나를 경계하고 원한을 품었다. (사이 −25)`);
  if(!hmHum(T)){const ask=A===hmMe();hmLater(m,1800,x=>{if(!hmIn(x).includes(T)||!hmIn(x).includes(A))return;hmSay(x,T,`${A.nation} 왕, 방금 참으로 재미있는 말을 들었소. 나를 두고 무엇을 꾸미고 있었소?`);if(ask&&Math.random()<.4)hmLater(x,2200,y=>hmIn(y).includes(T)&&hmLeave(y,T));});}}
function hpShame(m,A,P,T){for(const x of NATION_IDS)if(realNation(x)&&![A.nation,P.nation,T.nation].includes(x))envRel(x,T.nation,hmIn(m).some(o=>o.nation===x)?-6:-3);for(const o of [A,P]){envRel(T.nation,o.nation,-10);envRel(o.nation,T.nation,-4);addFeud(o,T,10);}addFame(T,-5,'회맹 자리에서 망신을 당함');htFlush();
  hmSay(m,A,pick(['{n} 왕께서는 지난 싸움에서 신발도 못 신고 달아나셨다지요?','{n}의 창고에는 쥐가 먹을 곡식도 없다던데, 술은 넉넉히 드시는구려.','{n} 왕의 글씨를 보았는데, 닭이 밟고 간 줄 알았소.']).replace('{n}',T.nation));hmLater(m,1300,x=>{if(!hmHum(P))hmSay(x,P,pick(['하하하! 나도 그 말을 들었소. 온 천하가 아는 이야기 아니오?','허허, 너무 그러지 마시오. 사실이라 더 아프지 않겠소?']));hmSay(x,null,`${T.nation} 왕이 여러 왕 앞에서 망신을 당했습니다 (명성 −5, 천하와의 사이도 나빠짐)`);if(!hmHum(T)&&hmIn(x).includes(T))hmHeat(x,A,T);});}

// ---------- 함께 짠 것이 드러남 ----------
// X 도 함께 꾸몄다. K 는 그 자리에 있던 왕들, not 은 함께 짠 다른 왕
function hpBlame(K,X,b,dead,KN,not){const bn=b.nation;for(const x of K)if(x!==X&&x!==not)envRel(x.nation,X.nation,x===b?-40:-20);const ty=treaty(X.nation,bn);if(ty&&ty!==VASSAL){MS_Q=true;try{breakTreaty(X.nation,bn);}finally{MS_Q=false;}}assassinGrief(X,b,dead,KN);addFame(X,-12,'회맹에서 다른 왕을 해치려 꾸밈');}
// 회맹이 끝나고 돌아가는 길 (세계 몫). Z 는 끝까지 자리에 있던 왕들
function hpRoad(m,Z){for(const p of m.pact||[]){if(p.k!=='road')continue;const a=OFF(p.a),b=OFF(p.b),t=OFF(p.t);if([a,b,t].some(o=>!o||o.status!=='active'||!o.king)||!Z.includes(t)||!hmAway(t))continue;const g=hgWith(t),hum=isMeAny(t.id),av=(ST(a,'int')+ST(b,'int'))/2,win=Math.random()<clampN(.42+(av-ST(t,'int'))/300-(ST(t,'war')-60)/400-(g?.14:0),.1,.62),out=Math.random()<clampN(.36-(av-70)/250+(g?.1:0),.15,.7),KA=out?assassinKin(a,t):null,KB=out?assassinKin(b,t):null,A=`${a.nation} 왕 ${a.name}`,B=`${b.nation} 왕 ${b.name}`,W=`${t.nation} 왕 ${t.name}`,r=R(m.rid).displayName;let dead=false,s='';
  if(win){if(!hum&&Math.random()<.5){kill(t,`${r}의 회맹에서 돌아가던 길에 ${out?`${cJo(a.name,'과','와')} ${cJo(b.name,'이','가')} 함께 보낸`:'누군가 보낸'} 자객의 칼에 쓰러졌다`,out?a.nation:null);dead=t.status!=='active';if(dead){slainMark(a,t,out,'자객',true);if(t.slain)t.slain.r=0;delete t.hm;}}if(!dead)wound(t,true);}
  if(out){hpBlame(Z,a,t,dead,KA,b);if(dead)slainHeir(b,t);hpBlame(Z,b,t,dead,KB,a);}
  if(win||out)s=`🗡 ${r}의 회맹에서 돌아가던 ${cJo(W,'이','가')} 자객을 만나 ${dead?'숨을 거두었다':win?'크게 다쳤다':`${g?`호위무사 ${cJo(g.name,'과','와')} 함께 `:''}물리쳤다`}. ${out?`${cJo(A,'과','와')} ${cJo(B,'이','가')} 함께 꾸민 일임이 드러났다!`:'누가 보낸 자객인지는 아무도 모른다.'}`;
  if(s){logTo(out?[t.nation,a.nation,b.nation]:[t.nation],s,'war');if(typeof slAdd==='function')slAdd('dip',s.replace(/^🗡 /,''));}else if(hum&&(g||Math.random()<.5))hgTell([t.id],'🗡 회맹에서 돌아오는 길목에 수상한 무리가 서성이다가 흩어졌다. 누군가 나를 노리는 듯하다.');
  if(!out)hgTell([a.id,b.id].filter(id=>(OFF(id)||{}).nation!==t.nation),`🤫 ${W}의 길목에 보낸 자객이 ${dead?'뜻을 이루었다':win?'그 왕을 크게 다치게 했다':'때를 놓치고 돌아왔다'}. 우리가 꾸민 일은 드러나지 않았다.`,true);}}

// ---------- 컴퓨터 왕끼리의 밀담 (회맹이 열릴 때, 세계 몫) ----------
function hpPlot(m){const L=hmIn(m);if(L.length<3)return;const mate=(a,b)=>L.filter(c=>c!==a&&c!==b&&!hmHum(c)&&htRel(c,a)>=25&&htRel(c,b)<=-15&&treaty(c.nation,b.nation)!==VASSAL).sort((x,y)=>htRel(x,b)-htRel(y,b))[0],add=(a,c,b,k)=>{(m.pact=m.pact||[]).push({a:a.id,b:c.id,t:b.id,k});(m.u=m.u||{})[hpKey(a,c)]=1;};
  if(m.v){const a=OFF(m.v.a),b=OFF(m.v.b),c=mate(a,b);if(c)add(a,c,b,'pois');return;}
  for(const a of L){if(hmHum(a))continue;const b=L.filter(x=>x!==a&&htRel(a,x)<=-50&&hmAway(x)&&treaty(a.nation,x.nation)!==VASSAL).sort((x,y)=>htRel(a,x)-htRel(a,y))[0],c=b&&mate(a,b);if(c&&Math.random()<({sly:.2,ambit:.16,bold:.08,cool:.08}[personaOf(a)]||.02)*(hmHum(b)?.6:1)){add(a,c,b,'road');return;}}}

// ---------- 컴퓨터 왕이 나에게 귓속말을 건넨다 ----------
const hpAskHTML=(c,o)=>{const T=OFF(c.T);return `<div class="hm-ask hp-ask">${portraitHTML(o,34)}<span><b>${esc(o.nation)} ${esc(o.name)}</b> 왕의 귓속말: “${esc(hpSay(c.p,T))}는 말이오.” <small class="muted">${HP[c.p].d}</small></span><button data-q="0">물리친다</button><button class="danger" data-q="3" title="${esc(cJo(T.nation,'과','와'))} 가까워지고 ${esc(cJo(o.nation,'과','와'))}는 크게 틀어집니다">일러바친다</button><button class="primary" data-q="1">🤫 함께한다</button></div>`;};
function hpAns(m,me,k,c,v){const T=OFF(c.T);if(!hpOpen(m,me,k,T)){toast('이미 자리를 떠났습니다');return hmDraw();}hpWh(m,me,v===1?'좋소. 뜻을 함께하겠소.':'그 말은 듣지 않은 것으로 하겠소.');
  if(v===1&&c.p==='pois'&&!m.v){m.v={a:k.id,b:T.id};hmBox(m.id).vd=0;}hpEnd(m,k,me,T,c.p,v===1?1:v===3?2:0);if(v===3){toast(`🤫 ${T.nation} 왕에게 ${k.nation} 왕의 꾀를 일러 주었습니다`,4500);refreshAll();}}
function hpOffer(m,me,b){const R1=hmIn(m).filter(o=>!hmHum(o)&&!(m.u&&m.u[hpKey(me,o)])&&(htRel(o,me)>=25||bondOf(o,me)>=35));for(const k of R1){const T=hmIn(m).filter(o=>o!==me&&o!==k&&htRel(k,o)<=-25).sort((x,y)=>htRel(k,x)-htRel(k,y))[0];if(!T)continue;const pr=personaOf(k),L=Object.keys(HP).filter(p=>(p==='pois'?['sly','ambit','cool'].includes(pr)&&htRel(k,T)<=-45&&!m.v&&![me,k].some(x=>treaty(x.nation,T.nation)===VASSAL):p==='road'?!['loyal','just','warm'].includes(pr)&&htRel(k,T)<=-45:p==='strike'?!['just','care'].includes(pr)&&!G.nations[k.nation].smile:pr!=='just')&&(p==='pois'||!hpNo(m,me,k,T,p)));if(!L.length)continue;
    m.u=m.u||{};m.u[hpKey(me,k)]=1;htFlush();b.cup.push({o:k.id,ai:1,t:Date.now(),k:'pact',T:T.id,p:pick(L)});hmDraw();return true;}return false;}
{const _ht=hmTick;hmTick=function(){const r=_ht.apply(this,arguments);try{if(!HMR||HMR.el.hidden)return r;const m=hmFind(HMR.id),me=hmMe();if(!m||m.st!=='open'||!me||hmIn(m).length<3)return r;const b=hmBox(m.id),t=Date.now();b.t1=b.t1||t;
  if(!b.po&&t-b.t1>20000&&!b.cup.length&&!b.ask){b.po=1;if(Math.random()<.55)hpOffer(m,me,b);}
  if(!b.pw&&t-b.t1>12000){b.pw=1;const p=(m.pact||[]).find(p=>[p.a,p.b].every(i=>i!==me.id&&!isMeAny(i)));if(p&&Math.random()<.35+ST(me,'int')/200)hpWh(m,null,`${OFF(p.a).nation} 왕과 ${OFF(p.b).nation} 왕이 소매로 입을 가리고 귓속말을 나눕니다${p.t===me.id&&ST(me,'int')>=70?'. 자꾸 이쪽을 보는 것이 마음에 걸립니다. 사이가 나쁜 왕의 잔을 조심하고, 먼저 떠나면 길목을 피할 수 있습니다':''}`);}}catch(e){console.error(e);}return r;};}

// ---------- 다른 사람의 밀담을 받는다 ----------
if(typeof MPD_ICON!=='undefined'){MPD_ICON.hmp='🤫';const _at=mpAskText;mpAskText=function(d){if(d.k!=='hmp')return _at.apply(this,arguments);const a=d.a||{},o=mpMeOff(d.from),T=OFF(+a.t),x=HP[a.p],me=meOf(),m=hmFind(String(a.m)),bad={n:'밀담',t:'알 수 없는 글',h:'',no:'받을 수 없음'};if(!o||!T||!Object.prototype.hasOwnProperty.call(HP,a.p))return bad;const ok=m&&m.st==='open'&&[o,me,T].every(k=>hmIn(m).includes(k));
  return {n:'밀담',t:'귓속말을 건네 왔습니다',y1:'🤫 뜻을 함께한다',n0:'물리친다',no:ok?'':'이미 흩어진 자리',x:ok?`<button class="danger" data-v="2">${esc(T.nation)} 왕에게 일러바친다</button>`:'',late:'답하지 않으면 물리친 것이 됩니다. 이 말은 두 사람만 압니다.',lg:v=>`🤫 ${o.nation} 왕의 밀담을 ${v===1?'받아들였다':v===2?`물리치고 ${T.nation} 왕에게 일러바쳤다`:'물리쳤다'}.`,h:`“<b>${esc(hpSay(a.p,T))}</b>는 말이오. 뜻을 함께하겠소?”<br><small class="muted">${x.i} ${x.n}: ${x.d}. (${esc(cJo(T.nation,'과','와'))}의 관계 ${Math.round((G.nations[G.player].relations||{})[T.nation]||0)})</small>`};};}
