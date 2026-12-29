/* ============================================================================
   관청 집무실 — 단추 여덟 개와 묶음 창
   첫 줄: 임무 부여 · 출정 · 수송 · 계략 (자주 쓰는 명령)
   둘째 줄: 인재 관리 · 건의·지원 · 고을 개발 · 보고·기록 (누르면 첫 창이 바로 열리고 위쪽 탭으로 옮겨 다닌다)
   왕은 한 줄이 더 있다: 외교 · 국가 행사(나라 겨루기)
   - 탭은 modal 이 창 제목(MN.cur.key)을 보고 붙인다. 그래서 어디에서 열어도 같은 탭이 나온다
   - 탭으로 옮긴 창은 ESC의 「이전 창」에 쌓이지 않는다
   ============================================================================ */
const HL={rid:null};
const hlRid=()=>{const r=HL.rid!=null?R(HL.rid):null;return r&&r.owner===G.player?r.id:UI.screen==='region'&&R(UI.region)?UI.region:myRegionId();};
const hlGrad=()=>{const A=!isWander()&&isKing()&&acOf(G.player);return A&&A.g?A.g.length:0;};
// 묶음: 탭 {k,n,on(있을 때만),no(못 여는 까닭),go,re(창 제목),c(셈)} · 탭 안에 sub 가 있으면 아랫줄이 된다
const HUB={
  people:[
    {k:'staff',n:'인사',sub:[
      {k:'list',n:'인재 명단',re:/^인재( \d+명)?$/,go:()=>officersDialog()},
      {k:'rank',n:'관등·대우',re:/^관등/,no:()=>inCourt()?'':'관등·대우는 궁궐(관청) 집무실에서 정합니다',go:()=>ranksDialog()},
      {k:'men',n:'인물 요청',re:/^인물 파견 요청$/,on:()=>!!menAskWhere(),go:()=>menAskDialog()}]},
    {k:'grow',n:'육성',c:hlGrad,re:{test:s=>s===mnKey(`<h2>${acPl(acInfo(G.player))}</h2>`).key},go:()=>academyDialog()},
    {k:'kin',n:'관계·가문',sub:[
      {k:'rel',n:'인물 관계도',re:/^인물 관계도$/,go:()=>relationsDialog()},
      {k:'fam',n:'가문·혼인',re:/^가문 ?혼인$/,go:()=>familyDialog(1)},
      {k:'clan',n:'족보',re:/^가문과 족보$/,on:()=>{const m=meOf();return !!(m&&clMine());},go:()=>clanDialog()}]},
    {k:'vault',n:'보물고',re:/^보물고 ?소지품/,go:()=>treasureDialog()}],
  ask:[
    {k:'cn',n:()=>`군무 건의 ${cnMode(R(hlRid()))}`,re:/^군무 건의/,on:()=>{const r=R(hlRid());return !!r&&r.owner===G.player;},go:()=>counselDialog(hlRid())},
    {k:'sup',n:'지원 요청',re:/물자 지원 요청$/,on:()=>canSupplyAsk(hlRid()),go:()=>supplyDialog(hlRid())},
    {k:'cou',n:'국무회의',re:/^국무회의/,on:()=>!isWander(),no:()=>coNo(),go:()=>councilDialog()}],
  dev:[
    {k:'work',n:'토목 공사',re:/^토목 공사$/,go:()=>worksDialog()},
    {k:'fest',n:'고을 행사',re:/^(고을|지방) ?행사/,on:()=>evHostRole(hlRid())==='gov',go:()=>eventsDialog(hlRid())}],
  fest:[
    {k:'ev',n:'국가 행사',re:/^국가 ?행사/,on:()=>evHostRole(hlRid())==='king',go:()=>eventsDialog(hlRid())},
    {k:'ng',n:'나라 겨루기',re:/^나라 대항 겨루기$/,on:()=>isKing(),go:()=>ngDialog()}],
  log:[
    {k:'rep',n:'보고',re:/^보고$/,go:()=>logDialog()},
    {k:'sil',n:'실록',re:/^실록$/,go:()=>{closeModal();silDialog();}}]};
const hlOn=t=>t.sub?t.sub.some(hlOn):!t.on||!!t.on();
const hlIs=(t,key)=>t.sub?t.sub.some(s=>hlIs(s,key)):t.re.test(key);
function hlFind(key){for(const h in HUB)if(HUB[h].some(t=>hlOn(t)&&hlIs(t,key)))return h;return null;}
function hlGo(h,k,s){let t=HUB[h].find(x=>x.k===k);if(!t)return;if(t.sub)t=t.sub.find(x=>x.k===s)||t.sub.find(x=>hlOn(x)&&!(x.no&&x.no()))||t.sub[0];const no=t.no&&t.no();if(no)return toast(no);
  const st=MN.stack.slice();t.go();if(!$('modal').hidden)MN.stack=st;}
// 탭 줄. key: 지금 열린 창의 제목
function hlBar(h,key){const L=HUB[h].filter(hlOn);if(L.length<2&&!(L[0]&&L[0].sub))return '';const cur=L.find(t=>hlIs(t,key)),b=(t,on,s)=>{const no=t.no&&t.no(),c=t.c&&t.c();return `<button type="button" class="${on?'on':''}" ${no&&!on?`disabled title="${esc(no)}"`:''} onclick="hlGo('${h}','${s?s.k:t.k}'${s?`,'${t.k}'`:''})">${typeof t.n==='function'?t.n():t.n}${c?` <em>${c}</em>`:''}</button>`;};
  const sub=cur&&cur.sub?cur.sub.filter(hlOn):[];
  return `<div class="hl-bar"><div class="hl-tabs">${L.map(t=>b(t,t===cur)).join('')}</div>${sub.length>1?`<div class="hl-sub">${sub.map(t=>b(t,hlIs(t,key),cur)).join('')}</div>`:''}</div>`;}
{const _m=modal;modal=function(){const r=_m.apply(this,arguments);try{const box=$('modal-box');if(G&&!G.over&&!isWander()&&MN.cur&&!$('modal').hidden&&!box.querySelector('.hl-bar')){const h=hlFind(MN.cur.key);if(h)box.insertAdjacentHTML('afterbegin',hlBar(h,MN.cur.key));}}catch(e){console.error(e);}return r;};}
// 탭이 있으면 같은 곳으로 가는 창 아래쪽 단추는 뺀다
const hlTrim=re=>{const box=$('modal-box');if(box&&box.querySelector('.hl-bar'))box.querySelectorAll('.modal-btns button').forEach(b=>{if(re.test(b.textContent))b.remove();});};
{const _f=familyDialog;familyDialog=function(){const r=_f.apply(this,arguments);hlTrim(/인물 관계도|가문과 족보/);return r;};}
{const _l=logDialog;logDialog=function(){const r=_l.apply(this,arguments);hlTrim(/실록 펴기/);return r;};}
// 실록 책에도 같은 탭
{const _d=slDraw;slDraw=function(){const r=_d.apply(this,arguments),b=document.querySelector('#sil-box .sl-book');if(b&&G&&!G.over&&!isWander())b.insertAdjacentHTML('afterbegin',hlBar('log','실록').replace(/hlGo\('log','rep'\)/,"silClose();logDialog()"));return r;};}
{const _c=counselDialog;counselDialog=function(rid){HL.rid=rid==null?UI.region:rid;return _c.apply(this,arguments);};
 const _s=supplyDialog;supplyDialog=function(rid){HL.rid=rid;return _s.apply(this,arguments);};
 const _e=eventsDialog;eventsDialog=function(rid){HL.rid=rid;return _e.apply(this,arguments);};}
// 집무실 단추
function courtBtns(r){const b=(fn,ic,nm,c)=>`<button onclick="${fn}"><span>${ic}</span>${nm}${c?`<em class="hl-n">${c}</em>`:''}</button>`,K=isKing(),w=isWander(),sup=canSupplyAsk(r.id);
  return [K&&r.id!==myRegionId()&&r.owner===G.player?b(`delegPolicyModal(${r.id})`,cic('policy'),'고을 방침'):isBoss()?b('orderBoard({rid:null})',cic('policy'),'임무 부여'):b('dutyDialog()',uic('cmOrder','cic'),'받은 명령'),
    b(`marchDialog(${r.id})`,cic('expedition'),'출정'),b(`transferDialog(${r.id})`,cic('transport'),'수송'),b('schemePick()',cic('scheme'),'계략'),
    b('officersDialog()',cic('talent'),w?'인재':'인재 관리',hlGrad()),b(`counselDialog(${r.id})`,uic('advice','cic'),w?'군무 건의':'건의·지원'),
    w?'':b(`HL.rid=${r.id};worksDialog()`,uic('cmRebuild','cic'),'고을 개발'),b('logDialog()',cic('report'),w?'보고':'보고·기록'),
    K&&!w?b('diploDialog()',cic('diplomacy'),'외교')+b(`eventsDialog(${r.id})`,evIc('court','cic'),'국가 행사'):''].join('');}
