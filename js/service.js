/* ============================================================================
   소속 이력: 인물 정보의 나라 이름에 커서를 올리면 언제부터 언제까지 어느 나라 사람이었는지 보인다
   - o.svc = [[해, 달, 나라(null 이면 세상을 떠남), 왕인가, 그 전부터인가], …]  달마다 바뀐 것만 덧붙인다 (모두가 함께 쓰는 인물 자료 안에 있다)
   - 화면을 그릴 때는 저장하지 않고 지금 나라까지 덧붙여 보여 주기만 한다 (함께 하기에서 어긋나지 않게)
   ============================================================================ */
MP_SHARED.add('svcOn');
// 시나리오가 시작되기 전의 이력 (사서에 뚜렷한 것만). [사람들, [[언제부터(null 모름), 나라, 왕], …]] 마지막이 지금 나라
const SV_PAST=(()=>{const 부여파=[null,'부여'],졸본=[null,'졸본부여'],G0=[-36,'고구려'];return {
  bc37:[['고주몽 오이 마리 협보',[부여파,G0]],['재사 무골 묵거',[[null,'재야'],G0]],['소서노 연타발 비류 온조 오간 마려',[졸본,G0]]],
  bc18:[['유리왕 옥지 구추 도조',[부여파,[-18,'고구려']]],['오이 마리 협보',[부여파,G0]],['재사 무골 묵거',[[null,'재야'],G0]],['송양',[[null,'비류국',1],[-35,'고구려']]],['온조왕 비류 소서노 오간 마려 을음',[졸본,G0,[-17,'백제']]]],
  s698:[['대조영 걸걸중상',[[null,'고구려'],[668,'당'],[698,'발해']]],['걸사비우',[[null,'말갈'],[668,'당'],[698,'발해']]],['대무예 대야발 대문예',[[null,'당'],[698,'발해']]],['이해고',[[null,'거란'],[697,'당']]],['이다조',[[null,'말갈'],[null,'당']]]],
  s713:[['대조영',[[null,'고구려'],[668,'당'],[698,'발해']]],['대무예 대야발 대문예',[[null,'당'],[698,'발해']]],['톤유쿡',[[null,'당'],[682,'돌궐']]]],
  s912:[['궁예',[[null,'신라'],[901,'후고구려',1],[911,'태봉']]],['왕건',[[null,'신라'],[896,'후고구려'],[911,'태봉']]],['견훤',[[null,'신라'],[900,'후백제']]]],
  s918:[['왕건',[[null,'신라'],[896,'후고구려'],[911,'태봉'],[918,'고려']]],['신숭겸 유금필 배현경 복지겸 홍유 박술희 환선길 이흔암 최응 태평 왕유',[[null,'태봉'],[918,'고려']]],['견훤',[[null,'신라'],[900,'후백제']]]],
  s1388:[['이성계',[[null,'원'],[1356,'고려'],[1388,'동북면']]],['이지란',[[null,'여진'],[1371,'고려'],[1388,'동북면']]],['*동북면',[[null,'고려'],[1388,'동북면']]]],
  s1392:[['이성계',[[null,'원'],[1356,'고려'],[1392,'조선']]],['이지란',[[null,'여진'],[1371,'고려'],[1392,'조선']]],['*조선',[[null,'고려'],[1392,'조선']]]],
  s1419:[['*조선',[[null,'고려'],[1392,'조선']],45]]};})();
// 숨은 인물: 갇히기 전의 이력과 갇힌 해 (null 모름)
const SV_JAIL={haemosu:[[[null,'다물군']],-56],yuhwa:[[[null,'부여']],-36],mopalmo:[[[null,'부여']],null],maro:[[[null,'고구려']],22],haeik:[[[null,'고구려']],53],jeonju:[[[null,'후한']],193],biyeon:[[[null,'공손씨']],238],gocheom:[[[null,'서진']],null],danran:[[[null,'단부 선비']],null],yangchim:[[[null,'전연']],370],gobal:[[[null,'고구려']],342],domi:[[[null,'백제']],null],hanju:[[[null,'백제']],null],uhae:[[[null,'우산국',1]],512],mamu:[[[null,'백제']],null],jeokyang:[[[null,'수']],null],hwangwon:[[[null,'고구려']],642],jomiap:[[[null,'신라']],null],pung:[[[null,'백제']],631],heukchi:[[[null,'백제'],[663,'당']],689],gobowon:[[[null,'고구려'],[668,'당']],698],gomungan:[[[null,'고구려'],[668,'돌궐']],null],gwakho:[[[null,'치청']],null],yanggil:[[[null,'북원 호족']],899],neungchang:[[[null,'압해도 호족']],null],gungye:[[[null,'신라'],[901,'후고구려',1],[911,'태봉',1]],918],hagongjin:[[[null,'고려']],1011],haengpyeong:[[[null,'요']],1015],huijong:[[[null,'고려',1]],1211],gwakjaheung:[[[null,'홍건적']],null],joban:[[[null,'고려']],1388],isaek:[[[null,'고려']],1392],wangyo:[[[null,'고려',1]],1392],isukbeon:[[[null,'조선']],1417],gimyeomul:[[[null,'조선']],null]};
const svNow=o=>o.status==='dead'?null:o.status==='ronin'?'재야':o.nation,svKing=o=>o.king&&!(G.nations[o.nation]&&G.nations[o.nation].wander)?1:0;
// 지금까지의 이력 (o 를 고치지 않는다)
function svRead(o){let L=(o.svc||[]).map(e=>e.slice());const n=svNow(o),k=n&&n!=='재야'?svKing(o):0,l=L[L.length-1];
  if(!l){if(n==null)return L;L.push(G.svcOn?[G.year,G.month,n,k]:[G.year,G.month,n,k,1]);return L;}
  if(l[2]!==n&&l[2]!=null||l[2]==null&&n!=null)L.push([G.year,G.month,n,k]);else if(n!=null&&(l[3]||0)!==k)L.push([G.year,G.month,n,k]);
  return L;}
function svSync(){for(const o of G.officers){if(!o.svc&&o.status==='dead')continue;const L=svRead(o);if(!o.svc||L.length!==o.svc.length)o.svc=L;}G.svcOn=1;}
function svInit(){const P=SV_PAST[G.scenario]||[];for(const o of G.officers){delete o.svc;const nm=o.historicalName||o.name,p=(o.famous||o.king)&&P.find(([w,,age])=>(w[0]==='*'?w.slice(1)===o.nation:w.split(' ').includes(nm))&&o.age>=(age||0));
    if(p&&p[1][p[1].length-1][1]===o.nation)o.svc=p[1].map((e,i,A)=>[e[0],1,e[1],i===A.length-1?svKing(o):e[2]||0]);}svSync();}
let SV_RON=new Set(),SV_G=null;const svRon=()=>{if(!G)return;if(SV_G!==G.officers){SV_G=G.officers;SV_RON=new Set();}for(const p of G.ronin||[])SV_RON.add(p.name);};
{const _ng=newGame;newGame=function(){const r=_ng.apply(this,arguments);try{svInit();svRon();}catch(e){console.error(e);}return r;};
  const _ev=events;events=function(){const r=_ev.apply(this,arguments);if(worldPass())try{svSync();svRon();}catch(e){console.error(e);}return r;};
  const _et=endTurn;endTurn=function(){if(!MPX.on)try{svSync();}catch(e){console.error(e);}return _et.apply(this,arguments);};
  const _ra=refreshAll;refreshAll=function(){try{svRon();}catch(e){}return _ra.apply(this,arguments);};
  // 재야에서 불러온 사람: 재야 시절(또는 예전에 섬기던 나라)까지 잇는다
  const _no=newOfficer;newOfficer=function(){const o=_no.apply(this,arguments);try{if(G.svcOn&&o&&SV_RON.has(o.name)){const q=G.officers.find(x=>x!==o&&x.name===o.name&&x.status==='ronin'&&x.svc);o.svc=[...(q?svRead(q):[[null,1,'재야',0]]),[G.year,G.month,o.nation,svKing(o)]];}}catch(e){console.error(e);}return o;};
  const _hf=hidFree;hidFree=function(k){const h=G.hid[k],by=h.by,o=_hf.apply(this,arguments);try{const [A,y]=SV_JAIL[k]||[[],null];o.svc=[...A.map(e=>[e[0],1,e[1],e[2]||0]),[y,1,'옥:'+by,0],[G.year,G.month,o.nation,0]];}catch(e){console.error(e);}return o;};}
/* ---------- 보여 주기 ---------- */
const svY=y=>y<=0?yrBC(y)+'년':y+'년';
function svRows(o){const L=svRead(o),out=[];L.forEach((e,i)=>{if(e[2]==null)return;const nx=L[i+1],jail=String(e[2]).startsWith('옥:'),n=jail?e[2].slice(2):e[2];let a=e[0]==null?(i?'?':''):svY(e[0])+(e[4]?' 이전':''),b=nx?(nx[0]==null?'?':svY(nx[0])):'현재';
    const t=!i&&nx&&(!a||e[4]&&nx[0]===e[0])?`~ ${b}`:nx&&a===b?(a==='?'?'때를 모름':a):`${a} ~ ${b}`;out.push({t,n:jail?(n==='중립'?'호족들':nationName(n)||n)+'의 옥에 갇힘':nationName(n)||n,c:(NATIONS[n]||{}).color||'#8a8f86',k:!!e[3],jail,now:!nx,end:nx&&nx[2]==null});});return out;}
function svHTML(o){const R0=svRows(o),cp=o.status==='captive'&&o.captor;return `<b class="sv-h">${esc(o.name)}의 소속 이력</b>${R0.map(r=>`<div class="sv-r${r.now?' now':''}"><span class="sv-t">${esc(r.t)}</span><i style="background:${r.jail?'#6a5a48':r.c}"></i><span>${r.jail?'⛓ ':''}${esc(r.n)}${r.k?' <em>왕</em>':''}${r.end?' <small>세상을 떠남</small>':''}</span></div>`).join('')||'<div class="sv-r">남은 기록이 없습니다</div>'}${cp?`<small class="sv-c">⛓ 지금 ${esc(cp==='중립'?'호족들':nationName(cp)||cp)}에 사로잡혀 있음</small>`:''}`;}
const svTag=o=>`<span class="sv-tag" data-svc="${o.id}" tabindex="0">${esc(o.status==='ronin'?'재야':nationName(o.nation)||o.nation||'재야')}</span>`;
function svHide(){const b=$('sv-pop');if(b)b.remove();}
function svShow(el){svHide();const o=OFF(+el.dataset.svc);if(!o)return;const b=document.createElement('div');b.id='sv-pop';b.innerHTML=svHTML(o);document.body.appendChild(b);const r=el.getBoundingClientRect(),w=b.offsetWidth,h=b.offsetHeight;b.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left))+'px';b.style.top=(r.bottom+6+h>innerHeight?Math.max(8,r.top-h-6):r.bottom+6)+'px';}
document.addEventListener('mouseover',e=>{const t=e.target.closest&&e.target.closest('[data-svc]');if(t)svShow(t);else svHide();});
document.addEventListener('focusin',e=>{const t=e.target.closest&&e.target.closest('[data-svc]');if(t&&t.matches(':focus-visible'))svShow(t);});
document.addEventListener('focusout',svHide);document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-svc]');if(t)svShow(t);else svHide();},true);document.addEventListener('wheel',svHide,{passive:true});document.addEventListener('keydown',e=>{if(e.key==='Escape')svHide();},true);
