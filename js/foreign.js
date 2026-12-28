/* ============================================================================
   외국 인물: 바닷길과 비단길로 온 사람들 (서역 · 파사 · 천축 · 남해)
   - 이름이 곧 신분이라 FGN 표 하나로 얼굴 · 설명 · 나타나는 해를 정한다 (모두 지어낸 인물)
   - 해안 고을 주막에 재야 인물로 나타나고, 찾아서 친해지면 등용할 수 있다
   - 얼굴 그림: 36_외국인물_초상/반실사/ (같은 이름의 PNG로 바꾸면 그대로 바뀐다)
   ============================================================================ */
const FGN_DIR='36_외국인물_초상/반실사/',FGN_PIC={so:'1001_서역_소그드_남성_상인',sw:'1002_서역_소그드_남성_무사',sf:'1003_서역_소그드_여성',pe:'1004_파사_페르시아_남성_사신',in:'1005_천축_남성_승려',ks:'1006_남해_곤륜_남성_뱃사람',kw:'1007_남해_곤륜_남성_무사',kf:'1008_남해_곤륜_여성'};
const FGN_FROM={so:'서역',sw:'서역',sf:'서역',pe:'파사',in:'천축',ks:'남해',kw:'남해',kf:'남해'};
// 이름: [그림, 나타나는 해, 역할, 통·무·지·정·매, 소개, 여성]
const FGN={
  '구나발라':['in',48,'책사',[38,30,82,70,84],'불경과 약초를 지고 바다를 건너온 천축 승려.'],'달마세나':['in',150,'책사',[52,44,86,66,78],'별을 보고 물길을 읽는 천축 학승.'],
  '사부르':['ks',100,'장군',[68,80,52,48,70],'남해 물길을 손금 보듯 아는 뱃사람. 몬순 바람을 타고 왔다.'],'바라칸':['kw',180,'장군',[74,90,46,38,68],'상선을 지키던 남해의 무사. 씨름판에서 진 적이 없다고 한다.'],'나이마':['kf',230,'책사',[56,50,80,84,86],'향료와 진주를 다루는 남해 상단의 우두머리.',1],
  '안타르':['so',130,'책사',[46,42,78,88,80],'비단길을 스무 번 오갔다는 서역 상인. 저울눈을 속이지 않는다.'],'강사르':['sw',250,'장군',[80,86,58,44,66],'초원에서 말을 배운 서역 무사. 활과 창에 두루 능하다.'],'미흐란':['sf',300,'책사',[50,40,84,82,90],'네 나라 말을 하는 서역 상단의 딸. 셈과 흥정이 빠르다.',1],
  '석반타':['so',330,'책사',[54,48,82,86,72],'유리와 은그릇을 파는 서역 대상.'],'파르나즈':['pe',440,'책사',[60,54,86,84,82],'파사 왕의 글을 지니고 동쪽 끝까지 온 사신.'],'아르다반':['pe',470,'장군',[84,82,72,60,76],'나라를 떠나온 파사의 옛 장수. 철갑 기병을 부릴 줄 안다.'],'잔지르':['kw',500,'장군',[78,92,50,42,72],'먼 서쪽 바다 끝에서 온 거한. 노 하나로 도적 여럿을 물리쳤다.'],'사미라':['kf',540,'장군',[76,78,70,66,84],'제 배를 부리는 남해의 여선주.',1]};
const fgnOf=o=>o&&(FGN[o.fgn]||FGN[o.hn0||o.name])||null;
const fgnTag=o=>{const f=fgnOf(o);return f?`<span class="tag" style="background:#23506a" title="${f[4]}">🌏 ${FGN_FROM[f[0]]}</span>`:'';};
{const _fp=facePath;facePath=function(o){const f=o&&!o.face?fgnOf(o):null;return f?FGN_DIR+FGN_PIC[f[0]]:_fp.apply(this,arguments);};}
// 바다에 닿은 고을 (나루가 없던 곳에도 배를 댈 수 있다)
const COAST=new Set([11,12,14,15,16,20,22,25,28,32,33,36,37,38,39,49,61,66,67,69,70,71,72,73,74,75,77,80,81,82,85,86,87,93,94,95,96,97,98,99,100]);
let fgT=-1;
function fgnArrive(rid){const all=new Set([...G.officers,...G.ronin].map(o=>o.fgn||o.name)),L=Object.keys(FGN).filter(k=>FGN[k][1]<=G.year&&!all.has(k));if(!L.length)return null;const k=pick(L),f=FGN[k],[lead,war,int,pol,cha]=f[3],j=v=>clampN(v+rint(-3,3),1,99),fem=!!f[5],rs=[...COAST].map(R).filter(r=>r&&!r.calamity),r=rid?R(rid):pick(rs);
  const p={name:k,fgn:k,role:f[2],base:'백제',location:r.id,stats:{lead:j(lead),war:j(war),int:j(int),pol:j(pol),cha:j(cha)},age:rint(24,46),fem,sprite:spriteFor('백제',f[2],fem)};G.ronin.push(p);logTo(r.owner,`⛵ ${r.displayName} 나루에 ${FGN_FROM[f[0]]}에서 온 낯선 사람이 내렸다는 소문이 있다.`,'event');return p;}
{const _ng=newGame;newGame=function(){const r=_ng.apply(this,arguments);try{if(G&&!G.sim){const n=G.year<40?0:G.year<250?2:3,mine=[...COAST].map(R).filter(x=>x.owner===G.player);for(let i=0;i<n;i++)fgnArrive(i===0&&mine.length?pick(mine).id:0);}}catch(e){console.error(e);}return r;};}
{const _om=officersMonthly;officersMonthly=function(){const r=_om.apply(this,arguments);try{if(worldPass()&&fgT!==G.turn){fgT=G.turn;const n=G.ronin.filter(p=>p.fgn).length;if(n<4&&Math.random()<.05)fgnArrive();}}catch(e){console.error(e);}return r;};}
{const _jr=joinRonin;joinRonin=function(p){const o=_jr.apply(this,arguments);if(o&&p.fgn){o.fgn=p.fgn;if(p.fem!=null)o.fem=p.fem;}return o;};}
