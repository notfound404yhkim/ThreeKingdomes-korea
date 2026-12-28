/* ============================================================================
   실록(實錄) — 이 판에서 일어난 큰일을 해마다 적어 한 권의 역사책으로 남긴다
   G.sil {e:[[해,달,갈래,글]…], own:[[해,'고을 주인 글자열']…], nt:[[나라,빛깔]…], kg:[왕마다 한 기록], pp:[열전], tr:{맺은 약조}, y0,m0}
   - 글감 두 가지: ① 보고 글(logMsg)에서 나라의 일만 골라 담는다 ② 달이 끝날 때 앞달과 견주어 왕·땅·약조·죽음의 달라짐을 적는다
   - 왕이 바뀌거나 나라가 무너지면 사관이 평을 남긴다 (slJudge). 이름난 사람이 죽으면 열전을 적는다 (slLife)
   - 함께 하기: 방장 컴퓨터가 적어서 새로 적은 것만 나눠 준다 ({t:'sil'}). MP_LOCAL이라 0.4초마다 견주는 일에는 끼지 않는다
   ============================================================================ */
MP_LOCAL.add('sil');
const SL_CAT={war:['⚔','전쟁'],king:['👑','왕위'],nat:['🏯','나라'],dip:['🤝','외교'],die:['🕯','죽음'],work:['🏛','공사'],sch:['📖','인재'],fam:['🩸','가문'],game:['🏇','겨루기'],etc:['📜','그 밖']};
const SL_MAX=2600,SL_ABC='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const slJo=(w,a,b)=>cJo(w,a,b),slPlain=s=>josaAuto(String(s).replace(/<[^>]+>/g,'')).replace(/^\s*(?:[\u2600-\u27BF]|\uD83C[\uD000-\uDFFF]|\uD83D[\uD000-\uDFFF]|\uD83E[\uD000-\uDFFF]|\uFE0F)+\s*/,'').trim();
const slNats=()=>NATION_IDS.filter(n=>n!=='중립'&&G.nations[n]&&G.nations[n].alive&&!G.nations[n].raider&&regionsOf(n).length);
let SL_NEW=null,SL_Q=[];// 이번에 새로 적은 것 (함께 하기에서 나눠 줄 몫) · 달이 끝날 때 적을 것
// 함께 하기: 손님이 적을 일은 방장에게 보내고, 방장은 모아 두었다가 달이 끝날 때 적어 모두에게 나눠 준다
function slAdd(k,s,y,m){const S=G&&G.sil;if(!S)return;s=slPlain(s);if(!s)return;y=y==null?G.year:y;m=m||G.month;if(MP.on&&!MP.host){mpTo(0,{t:'sls',k,s});return;}if(MP.on&&!SL_NEW){SL_Q.push([k,s,y,m]);return;}for(let i=S.e.length-1,c=0;i>=0&&c<60;i--,c++){const e=S.e[i];if(e[0]!==y||e[1]!==m)break;if(e[3]===s)return;}
  const e=[y,m,k,s];S.e.push(e);if(SL_NEW)SL_NEW.push(e);if(S.e.length>SL_MAX){const i=S.e.findIndex(x=>x[2]==='etc'||x[2]==='game');S.e.splice(i>=0&&i<SL_MAX/2?i:0,1);}}
function slInit(old){if(!G)return;const S=G.sil={e:[],own:[],nt:[],kg:[],pp:[],tr:{},y0:G.year,m0:G.month};slMap();for(const n of slNats())slKing(n);S.tr=slTreaties();for(const o of G.officers)if(o.status==='dead')o.silEnd=1;slAdd('etc',old?'이 달부터 사관이 붓을 들어 나라의 일을 적기 시작했다.':`${slNats().slice().sort((a,b)=>regionsOf(b).length-regionsOf(a).length).map(n=>`${n} ${regionsOf(n).length}곳`).join(', ')} — 천하의 형세가 이러하였다.`);}
// ---------- 고을 주인 ----------
function slMap(){const S=G.sil,s=G.regions.map(r=>{const n=r.owner||'중립';let i=S.nt.findIndex(x=>x[0]===n);if(i<0){i=S.nt.length;S.nt.push([n,natCol(n)]);}return SL_ABC[Math.min(i,61)];}).join(''),l=S.own[S.own.length-1];
  if(l&&l[0]===G.year&&S.own.length>1){l[1]=s;return;}if(l&&l[1]===s&&S.own.length>1&&S.own[S.own.length-2][1]===s){l[0]=G.year;return;}S.own.push([G.year,s]);}
const slOwners=i=>{const S=G.sil,o={},s=S.own[i][1];for(let k=0;k<s.length;k++)o[k+1]=(S.nt[SL_ABC.indexOf(s[k])]||['중립'])[0];/* 고을을 나누기 전의 기록 */for(const d of MAP_DEF.regions)if(d.of&&!o[d.id])o[d.id]=o[d.of];return o;};
// ---------- 왕의 기록 ----------
const slState=n=>{const L=regionsOf(n),P=L.reduce((a,r)=>a+r.pop,0);return {r:L.length,p:Math.round(P),l:L.length?Math.round(L.reduce((a,r)=>a+r.loyalty*r.pop,0)/Math.max(1,P)):0};};
function slKing(n){const S=G.sil,k=G.nations[n]&&kingOf(n);let c=S.kg.find(x=>x.n===n&&!x.y1);const now=slState(n);
  if(c&&k&&c.id===k.id){c.nm=k.name;c.z=now;c.mx=Math.max(c.mx||0,now.r);return;}
  if(c&&k&&!now.r)return;if(c)slKingEnd(c);
  if(k&&now.r){const nc={id:k.id,nm:k.name,n,y0:G.year,m0:G.month,a:now,z:now,mx:now.r,w:0,l:0,age:k.age};if(isF(k))nc.f=1;S.kg.push(nc);if(c){const kin=(k.kin||[]).includes(c.id);slAdd('king',`${n}에서 ${slJo(k.name,'이','가')} ${kin?`${c.nm}의 뒤를 이어 `:''}왕위에 올랐다. 나이 ${k.age}세.`);}}}
function slKingEnd(c,why){const d=OFF(c.id);c.y1=G.year;c.m1=G.month;c.end=why||(!d||d.status==='dead'?'dead':d.status==='captive'?'cap':'off');c.txt=slJudge(c);if(SL_NEW)SL_NEW.kg=1;slAdd('king',`${c.n}의 ${slJo(c.nm,'이','가')} ${c.end==='dead'?'세상을 떠났다':c.end==='cap'?'사로잡혀 자리를 잃었다':c.end==='fall'?'나라를 잃었다':'자리에서 물러났다'}. 다스린 지 ${slSpan(c)}. 사관의 평: ${c.txt[0]}`);}
const slMon=c=>((c.y1||G.year)-c.y0)*12+(c.m1||G.month)-c.m0,slSpan=c=>{const m=slMon(c);return m>=12?`${Math.floor(m/12)}년`:`${Math.max(1,m)}달`;};
// 사관의 평 [한 마디, 풀이, 등급]
function slJudge(c){const land=c.z.r-c.a.r,civ=c.z.l-c.a.l,pop=c.a.p?(c.z.p/c.a.p-1)*100/Math.max(1,slMon(c)/12):0,war=c.w-c.l,yr=slMon(c)/12,h=nameHash(c.nm+c.y0),P=L=>L[h%L.length];
  const W=land>=3?3:land<=-3?-3:land>0||land===0&&war>=2?2:land<0||war<=-2?-2:c.w+c.l===0?0:1,C=c.z.l>=70||civ>=10?2:c.z.l>=52&&civ>-8?1:c.z.l<36||civ<=-18?-2:-1;
  const A={3:[`사방으로 군사를 내어 고을 ${land}곳을 더하니 이웃 나라가 그 이름을 두려워하였다`,`말 위에서 나라를 넓혀 고을 ${land}곳을 새로 얻었다`],2:[land>0?`싸움에 능하여 고을 ${land}곳을 넓혔다`:`싸움마다 물러서지 않아 ${c.w}번을 이겼다`],1:['싸움터의 일은 크게 이긴 것도 크게 진 것도 없었다','지킬 만큼 지키고 나아갈 만큼 나아갔다'],0:['재위하는 동안 칼을 뽑지 않았다','싸움을 일으키지 않고 자리를 지켰다'],'-2':[land<0?`싸움에 밀려 고을 ${-land}곳을 잃었다`:`싸움에 나섰으나 ${c.l}번을 졌다`],'-3':[`변방이 거듭 무너져 고을 ${-land}곳을 잃었다`,`적을 막지 못하여 땅이 ${-land}곳이나 줄었다`]}[W];
  const B={2:['백성이 부모처럼 따랐다','길에 굶는 이가 드물고 집집마다 노래가 있었다'],1:['백성은 그럭저럭 편안하였다','나라 살림은 크게 기울지 않았다'],'-1':['백성의 살림을 돌보는 데에는 소홀하였다','거두는 것은 많고 돌려주는 것은 적었다'],'-2':['백성이 굶주리고 원망이 길에 가득하였다','민심이 등을 돌려 고을마다 한숨이 끊이지 않았다']}[C];
  const but=(W>0&&C<0)||(W<0&&C>0);
  const s1=P(A).replace(/다$/,'')+(but?'으나':'고')+' '+P(B)+'.',g=W+C+(yr>=20?1:0)-(c.end==='fall'?3:0)-(c.end==='cap'?1:0);
  const G5=g>=5?['성군','후세가 두고두고 우러를 임금이다']:g>=3?['명군','나라를 일으킨 임금이라 할 만하다']:g>=0?['수성','지킬 것을 지킨 임금이다']:g>=-2?['범군','뜻은 있었으나 힘이 미치지 못하였다']:['암군','뒤에 오는 임금은 이를 거울로 삼아야 한다'];
  const tail=c.end==='fall'?' 끝내 종묘와 사직을 지키지 못하였다.':c.end==='cap'?' 적에게 사로잡힌 것이 한이 되었다.':yr<2?' 다스린 날이 너무 짧았다.':yr>=30?` 자리에 있은 지 ${Math.floor(yr)}년, 한 세대가 그 그늘에서 자랐다.`:'';
  return [s1,`${s1}${tail} ${G5[1]}.`,G5[0]];}
// ---------- 열전 ----------
const SL_BEST={lead:'군사를 거느리는 데 뛰어나 장졸이 믿고 따랐다',war:'힘과 무예가 남보다 뛰어나 싸움터에서 앞장섰다',int:'꾀가 깊어 앞일을 내다보았다',pol:'나랏일에 밝아 고을마다 다스림이 고르게 되었다',cha:'사람을 끄는 힘이 있어 그 집 문 앞에 손님이 끊이지 않았다'};
const SL_PER={warm:'성품이 따뜻하였고',just:'굽은 일을 보고 넘기지 못하였으며',care:'매사에 삼가고 살폈으며',loyal:'의리를 목숨처럼 여겼고',cool:'좀처럼 마음을 드러내지 않았고',bold:'호탕하여 작은 일에 매이지 않았고',sly:'눈치가 빠르고 꾀가 많았으며',ambit:'마음속에 큰 뜻을 품었고'};
function slLife(o,why){const st=Object.keys(STAT_NAMES).sort((a,b)=>ST(o,b)-ST(o,a))[0],kids=(o.children||[]).length,rk=!o.king&&rankOf(o),me=isMeAny(o.id);
  const t=`${o.king?`${o.nation}의 왕이다.`:`${o.nation}의 ${rk?rk.name:o.role}이다.`} ${SL_PER[personaOf(o)]||'됨됨이가 한결같았고'} ${SL_BEST[st]}. ${fameOf(o)>=300?'이름이 이웃 나라에까지 알려졌다. ':fameOf(o)>=80?'고을마다 그 이름을 아는 이가 많았다. ':''}${kids?`자식 ${kids}명을 두었다. `:''}${G.year}년 ${G.month}월, ${o.age}세에 ${why||'세상을 떠났다'}.`;
  const S=G.sil,p={nm:o.name,n:o.nation,y:G.year,m:G.month,a:o.age,t,f:Math.round(fameOf(o)),w:o.king?1:0,me:me?1:0};S.pp.push(p);if(S.pp.length>140)S.pp.shift();if(SL_NEW)(SL_NEW.pp=SL_NEW.pp||[]).push(p);}
const slNote=o=>o.king||o.famous||isMeAny(o.id)||fameOf(o)>=120||(o.merit||0)>=120;
{const _k=kill;kill=function(o,why,by){if(o)o.silWhy=String(why||'').replace(/^(\S+에게 )?/,'$1');return _k.apply(this,arguments);};}
// ---------- 약조 ----------
function slTreaties(){const T={},L=slNats();for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const t=treaty(L[i],L[j]);if(t==='동맹'||t===VASSAL)T[L[i]+'|'+L[j]]=t;}return T;}
// ---------- 보고 글에서 ----------
const SL_PUB=[['war',/함락했다|막아냈다|무혈 입성/],['nat',/멸망했다|나라를 세웠다|도읍을 옮겼다|독립|나라 이름을|합쳐졌다|합병/],['king',/태자로 세웠다|왕위를|즉위/],['nat',/봉기가 일어|민란/],['dip',/왕실.*혼인|나라의 혼인|책봉/]],
  SL_NO=/Lv \d|특기|📣|늑대|호랑이|멧돼지|곰이|의뢰|주막|임무|보물|치세가 시작|함께 하기 시작|행동력|사로잡은|엿들|모반|밀계|거사를|자객|행방|노름|꿈에|깨우쳤|부임|용병|해적|도적|산적|합병 요구를 물리|^중립|동맹을 맺었다/;
let SL_BUF=[];
{const _l=logMsg;logMsg=function(s,kind){const r=_l.apply(this,arguments);try{if(G&&G.sil&&(!MP.on||MP.host&&SE_RUN>0)&&!(typeof SIM!=='undefined'&&SIM.active)){const t=String(s),p=SL_PUB.find(x=>x[1].test(t));if(p&&!/^💬|소문|합병 요구를 물리|^중립/.test(t))SL_BUF.push([p[0],t,G.year,G.month]);else if(kind==='big'&&!/^(📖|📜|🎓|🏛|🏗|🏹|🤼|🏇|🏅|🩸)/u.test(t)&&!SL_NO.test(t)&&(!MP.on||MPX.pass!=='seat'))SL_BUF.push(['etc',t,G.year,G.month]);if(!MP.on&&!SE_RUN)slFlush();}}catch(e){}return r;};}
function slFlush(){const L=SL_BUF;SL_BUF=[];for(const [k,s,y,m] of L){const t=slPlain(s);slAdd(k,t,y,m);let x=t.match(/^(.+?)군이 (.+?)[을를] 함락했다! \((.+?)\)/);const W=(n,win)=>{const c=G.sil.kg.find(q=>q.n===n&&!q.y1);if(c)c[win?'w':'l']++;};if(x){W(x[1],1);W(x[3],0);}else if(x=t.match(/에서 (.+?)군이 (.+?)군을 막아냈다/)){W(x[1],1);W(x[2],0);}}}
// ---------- 달마다 ----------
function slMonth(){if(!G||G.over&&!G.sil)return;if(!G.sil){slInit(true);return;}const S=G.sil;SL_NEW=[];try{slFlush();for(const q of SL_Q.splice(0))slAdd(...q);
    for(const o of G.officers)if(o.status==='dead'&&!o.silEnd){o.silEnd=1;if(!slNote(o))continue;const l=S.e.slice(-40).reverse().find(e=>e[3].includes(o.name)&&/전사|처형|죽/.test(e[3])),why=o.silWhy||(l&&/전사/.test(l[3])?'싸움터에서 전사했다':l&&/처형/.test(l[3])?'처형되었다':'세상을 떠났다');slLife(o,why);if(!o.king)slAdd('die',`${o.nation}의 ${slJo(o.name,'이','가')} ${why}. 나이 ${o.age}세.`);}
    const live=new Set(slNats());for(const n of live)slKing(n);for(const c of S.kg)if(!c.y1&&!live.has(c.n)){slKingEnd(c,'fall');const d=OFF(c.id);if(!d||d.status!=='active')continue;}
    const T=slTreaties();for(const k in T)if(S.tr[k]!==T[k]){const [a,b]=k.split('|');slAdd('dip',T[k]==='동맹'?`${slJo(a,'과','와')} ${slJo(b,'이','가')} 동맹을 맺었다.`:`${slJo(a,'과','와')} ${b} 사이에 주군과 속국의 의가 맺어졌다.`);}for(const k in S.tr)if(!T[k]){const [a,b]=k.split('|');if(live.has(a)&&live.has(b))slAdd('dip',`${slJo(a,'과','와')} ${b}의 ${S.tr[k]==='동맹'?'동맹이 깨졌다':'주종 관계가 끝났다'}.`);}S.tr=T;
    slMap();}catch(e){console.error(e);}
  const N=SL_NEW;SL_NEW=null;if(MP.on&&MP.host)mpAll({t:'sil',e:N.slice(),pp:N.pp||[],own:S.own.slice(-2),nt:S.nt,kg:S.kg.filter(c=>!c.y1||c.y1===G.year&&c.m1===G.month),n:S.own.length});}
{const _n=newGame;newGame=function(){SL_BUF=[];SL_Q=[];return _n.apply(this,arguments);};}// 첫 장은 판이 다 차려진 뒤(처음 펴거나 첫 달을 넘길 때) 쓴다
// ---------- 함께 하기 ----------
{const _a=mpAdopt;mpAdopt=function(){const s=G&&MP.on?G.sil:null,r=_a.apply(this,arguments);if(s)G.sil=s;return r;};
  const _s=mpStartMsg;mpStartMsg=function(){if(G&&!G.sil)slInit(G.turn>1);const m=_s.apply(this,arguments);m.sil=G.sil;return m;};
  const _g=mpGot;mpGot=function(m,from){if(m.t==='sls'){if(MP.host&&G&&typeof m.s==='string'&&SL_CAT[m.k]&&SL_Q.length<60)slAdd(m.k,m.s.slice(0,240));return;}if(m.t==='sil'){if(MP.host||!G||!Array.isArray(m.e))return;const S=G.sil;if(!S)return;S.e.push(...m.e);if(S.e.length>SL_MAX)S.e.splice(0,S.e.length-SL_MAX);S.pp.push(...(m.pp||[]));S.nt=m.nt||S.nt;if(m.own){S.own.length=Math.min(S.own.length,Math.max(0,m.n-m.own.length));S.own.push(...m.own);}for(const c of m.kg||[]){const i=S.kg.findIndex(x=>x.n===c.n&&x.id===c.id&&x.y0===c.y0&&x.m0===c.m0);if(i>=0)S.kg[i]=c;else S.kg.push(c);}if($('sil-box'))slDraw();return;}
    const r=_g.apply(this,arguments);if(m.t==='start'&&G&&m.sil&&Array.isArray(m.sil.e))G.sil=m.sil;return r;};}
// ---------- 책 펴기 ----------
const SLU={tab:'year',cat:'',nat:'',q:'',i:0,play:0};
function silDialog(tab){if(!G)return;if(!G.sil)slInit(G.turn>1);if(!MP.on)slFlush();SLU.tab=tab||SLU.tab;SLU.i=G.sil.own.length-1;const e=mpEl('sil-box','modal');if(!e.dataset.k){e.dataset.k='1';e.addEventListener('mousedown',x=>{if(x.target===e)silClose();});}if(typeof sfx==='function')sfx('click');slDraw();}
function silClose(){clearInterval(SLU.play);SLU.play=0;mpOff('sil-box');}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('sil-box')){e.stopPropagation();e.preventDefault();silClose();}},true);
const slYr=(y,m)=>`${(+y)<=0?'기원전 '+yrT(y):yrT(y)}년${m?` ${m}월`:''}`;
function slDraw(){const e=$('sil-box');if(!e)return;const S=G.sil,T=[['year','📜 연대기'],['king','👑 임금의 평'],['life','🕯 열전'],['map','🗺 땅의 흐름'],['rise','📈 나라의 흥망']],top=e.querySelector('.sl-body'),y=top&&SLU.keep?top.scrollTop:0;SLU.keep=false;clearInterval(SLU.play);SLU.play=0;
  const B={year:slYear,king:slKings,life:slLives,map:slMapHTML,rise:slRise}[SLU.tab]();
  e.innerHTML=`<div class="sl-book"><div class="sl-top"><b class="sl-ti">실록</b><small>${slYr(S.y0,S.m0)}부터 ${slYr(G.year,G.month)}까지 · 적힌 일 ${S.e.length}</small><button class="small" onclick="slSave()">💾 글로 내려받기</button><button class="small" onclick="silClose()">덮기 ✕</button></div><div class="sl-tabs">${T.map(([k,n])=>`<button class="${SLU.tab===k?'on':''}" data-t="${k}">${n}</button>`).join('')}</div><div class="sl-body">${B}</div></div>`;
  e.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{SLU.tab=b.dataset.t;slDraw();});const bd=e.querySelector('.sl-body');bd.scrollTop=y;
  if(SLU.tab==='year'){bd.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{SLU.cat=b.dataset.c;slDraw();});const s=bd.querySelector('#sl-n');if(s)s.onchange=()=>{SLU.nat=s.value;slDraw();};}
  if(SLU.tab==='map')slMapBind(bd);if(SLU.tab==='rise')slRiseDraw(bd);}
function slYear(){const S=G.sil,ns=S.nt.map(x=>x[0]).filter(n=>n!=='중립'),L=S.e.filter(e=>(!SLU.cat||e[2]===SLU.cat)&&(!SLU.nat||e[3].includes(SLU.nat)));let y=null,h='';for(let i=L.length-1;i>=0;){y=L[i][0];const G0=[];while(i>=0&&L[i][0]===y)G0.unshift(L[i--]);h+=`<div class="sl-yr"><h3>${slYr(y)}</h3>${G0.map(e=>`<p class="sl-${e[2]}"><i title="${(SL_CAT[e[2]]||SL_CAT.etc)[1]}">${(SL_CAT[e[2]]||SL_CAT.etc)[0]}</i><small>${e[1]}월</small> ${esc(e[3])}</p>`).join('')}</div>`;}
  return `<div class="sl-fil"><button class="${SLU.cat?'':'on'}" data-c="">모두</button>${Object.keys(SL_CAT).filter(k=>S.e.some(e=>e[2]===k)).map(k=>`<button class="${SLU.cat===k?'on':''}" data-c="${k}">${SL_CAT[k][0]} ${SL_CAT[k][1]}</button>`).join('')}<select id="sl-n"><option value="">모든 나라</option>${ns.map(n=>`<option ${SLU.nat===n?'selected':''}>${esc(n)}</option>`).join('')}</select></div>${h||'<p class="sl-no">아직 적힌 일이 없습니다.</p>'}`;}
const SL_GR={성군:'#8a5a00',명군:'#3c6b2f',수성:'#3f5f7a',범군:'#6b6048',암군:'#8f2f1c'};
function slKings(){const S=G.sil,L=S.kg.slice().sort((a,b)=>(b.n===G.player)-(a.n===G.player)||a.n.localeCompare(b.n,'ko')||a.y0-b.y0||a.m0-b.m0);let n='',h='';for(const c of L){if(c.n!==n){n=c.n;h+=`<h3 class="sl-nat"><i style="background:${(S.nt.find(x=>x[0]===n)||[,'#888'])[1]}"></i>${esc(n)}</h3>`;}const J=c.y1?c.txt:slJudge(c),o=OFF(c.id);
    h+=`<div class="sl-king">${o?portraitHTML(o,64):''}<div><b>${esc(c.nm)}</b> <span class="sl-gr" style="background:${SL_GR[J[2]]}">${c.y1?J[2]:'재위 중 · '+J[2]+'의 기미'}</span><br><small>${slYr(c.y0,c.m0)} ~ ${c.y1?slYr(c.y1,c.m1):'지금'} (${slSpan(c)}) · 고을 ${c.a.r} → ${c.z.r} · 백성 ${fmt(c.a.p)} → ${fmt(c.z.p)} · 민심 ${c.a.l} → ${c.z.l} · 싸움 ${c.w}승 ${c.l}패</small><p>“${esc(J[1])}”</p></div></div>`;}
  return h||'<p class="sl-no">아직 적힌 임금이 없습니다.</p>';}
function slLives(){const L=G.sil.pp.slice().reverse();return L.map(p=>`<div class="sl-life${p.me?' me':''}"><b>${p.w?'👑 ':''}${esc(p.nm)}</b> <small>${esc(p.n)} · ${slYr(p.y)} · ${p.a}세${p.me?' · 내가 살았던 사람':''}</small><p>${esc(p.t)}</p></div>`).join('')||'<p class="sl-no">이름난 사람이 세상을 떠나면 이곳에 그 삶을 적습니다.</p>';}
function slMapHTML(){const S=G.sil;return `<div class="sl-map"><canvas id="sl-cv"></canvas><div class="sl-ctl"><button id="sl-pl">▶ 돌려 보기</button><input type="range" id="sl-r" min="0" max="${S.own.length-1}" value="${Math.min(SLU.i,S.own.length-1)}"><b id="sl-y"></b></div><div id="sl-lg" class="sl-lg"></div><div id="sl-ev"></div></div>`;}
function slMapBind(bd){const S=G.sil,cv=bd.querySelector('#sl-cv'),r=bd.querySelector('#sl-r'),pl=bd.querySelector('#sl-pl'),ex=Object.fromEntries(S.nt);
  const show=()=>{const i=SLU.i=+r.value,o=slOwners(i),y=S.own[i][0],y1=i+1<S.own.length?S.own[i+1][0]:1e9;const o0=UI.opt.nation;UI.opt.nation='';try{drawScenMap({id:'sil',owners:o,capitals:{},rulers:{},extra:{},pal:ex,title:'',desc:''},cv,null,'',{});}catch(e){console.error(e);}finally{UI.opt.nation=o0;}
    bd.querySelector('#sl-y').textContent=i?slYr(y)+(i===S.own.length-1?' (지금)':''):'처음';const c={};for(const k in o)c[o[k]]=(c[o[k]]||0)+1;bd.querySelector('#sl-lg').innerHTML=Object.keys(c).sort((a,b)=>c[b]-c[a]).map(n=>`<span><i style="background:${scenColor({pal:ex},n)}"></i>${esc(n)} ${c[n]}</span>`).join('');
    bd.querySelector('#sl-ev').innerHTML=S.e.filter(e=>e[0]>=y&&e[0]<y1&&['war','nat','king'].includes(e[2])).slice(-7).map(e=>`<p><i>${SL_CAT[e[2]][0]}</i> <small>${slYr(e[0],e[1])}</small> ${esc(e[3])}</p>`).join('')||'<p class="sl-no">큰 싸움 없이 지나간 해입니다.</p>';};
  r.oninput=show;pl.onclick=()=>{if(SLU.play){clearInterval(SLU.play);SLU.play=0;pl.textContent='▶ 돌려 보기';return;}if(+r.value>=S.own.length-1)r.value=0;pl.textContent='⏸ 멈추기';show();SLU.play=setInterval(()=>{if(!$('sl-r')||+r.value>=S.own.length-1){clearInterval(SLU.play);SLU.play=0;pl.textContent='▶ 돌려 보기';return;}r.value=+r.value+1;show();},S.own.length>40?350:800);};if(!img(MAP_BASE))loadImg(MAP_BASE).then(()=>{if($('sl-cv')===cv)show();});show();}
const slRise=()=>'<p class="sl-cap">해마다 나라가 거느린 고을의 수입니다. 두꺼운 줄이 우리나라입니다.</p><canvas id="sl-gr" width="900" height="420"></canvas><div class="sl-lg" id="sl-gl"></div>';
function slRiseDraw(bd){const S=G.sil,cv=bd.querySelector('#sl-gr'),g=cv.getContext('2d'),W=900,H=420,X0=46,X1=W-20,Y0=H-34,Y1=16,ys=S.own.map(x=>x[0]),a=ys[0],z=Math.max(a+1,ys[ys.length-1]),cnt=S.own.map((_,i)=>{const o=slOwners(i),c={};for(const k in o)c[o[k]]=(c[o[k]]||0)+1;return c;}),ns=S.nt.filter(x=>x[0]!=='중립').map(x=>({n:x[0],c:x[1],m:Math.max(...cnt.map(q=>q[x[0]]||0))})).sort((p,q)=>q.m-p.m).slice(0,12),M=Math.max(5,...ns.map(x=>x.m)),x=y=>X0+(X1-X0)*(y-a)/(z-a),yy=v=>Y0-(Y0-Y1)*v/M;
  g.font='13px "Malgun Gothic",sans-serif';g.textBaseline='middle';for(let v=0;v<=M;v+=M>30?10:5){g.strokeStyle='#b9a77d66';g.beginPath();g.moveTo(X0,yy(v));g.lineTo(X1,yy(v));g.stroke();g.fillStyle='#6b5a38';g.textAlign='right';g.fillText(v,X0-8,yy(v));}g.textAlign='center';const st=Math.max(1,Math.ceil((z-a)/8));for(let y=a;y<=z;y+=st)g.fillText(yrT(y),x(y),Y0+16);
  for(const q of ns.slice().reverse()){g.strokeStyle=q.c;g.lineWidth=q.n===G.player?5:2.4;g.beginPath();S.own.forEach((o,i)=>{const v=yy(cnt[i][q.n]||0),px=x(o[0]);if(i){g.lineTo(px,yy(cnt[i-1][q.n]||0));g.lineTo(px,v);}else g.moveTo(px,v);});if(S.own.length===1)g.lineTo(X1,yy(cnt[0][q.n]||0));g.stroke();}
  bd.querySelector('#sl-gl').innerHTML=ns.map(q=>`<span><i style="background:${q.c}"></i>${q.n===G.player?'<b>':''}${esc(q.n)}${q.n===G.player?'</b>':''} <small>가장 넓을 때 ${q.m}곳</small></span>`).join('');}
function slSave(){const S=G.sil,nt=s=>typeof nameText==='function'?nameText(s):s;let y=null,t=`실록 — ${slYr(S.y0,S.m0)}부터 ${slYr(G.year,G.month)}까지\r\n\r\n[연대기]\r\n`;for(const e of S.e){if(e[0]!==y){y=e[0];t+=`\r\n■ ${slYr(y)}\r\n`;}t+=`  ${e[1]}월  ${nt(e[3])}\r\n`;}t+='\r\n\r\n[임금의 평]\r\n';for(const c of S.kg){const J=c.y1?c.txt:slJudge(c);t+=`\r\n■ ${nt(c.n)} ${c.nm} (${slYr(c.y0,c.m0)} ~ ${c.y1?slYr(c.y1,c.m1):'지금'}) — ${J[2]}\r\n  ${J[1]}\r\n`;}t+='\r\n\r\n[열전]\r\n';for(const p of S.pp)t+=`\r\n■ ${p.nm}\r\n  ${nt(p.t)}\r\n`;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+t],{type:'text/plain;charset=utf-8'}));a.download=`실록_${G.player}_${yrT(G.year)}년.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('실록을 글 파일로 내려받습니다');}
// ---------- 펴는 자리: 보고 창 · 집무실 · 판이 끝난 창 ----------
{const _ld=logDialog;logDialog=function(){const r=_ld.apply(this,arguments),b=document.querySelector('#modal-box .modal-btns');if(b)b.insertAdjacentHTML('afterbegin','<button onclick="silDialog()">📜 실록 펴기</button>');return r;};

  const _m=modal;modal=function(){const r=_m.apply(this,arguments);if(G&&G.over&&G.sil){const b=document.querySelector('#modal-box .modal-btns');if(b&&/처음 화면/.test(b.textContent)&&!b.querySelector('.sl-open')){if(!MP.on)for(const c of G.sil.kg)if(!c.y1&&c.n===G.player)c.z=slState(c.n).r?slState(c.n):c.z;b.insertAdjacentHTML('afterbegin','<button class="sl-open" onclick="silDialog(\'king\')">📜 실록 돌아보기</button>');}}return r;};}
