/* ============================================================================
   말과 혼잣말
   - 「대화하기」: 이야깃거리를 고르면 상대가 성격대로 대꾸한다. 성격에 맞는 이야기일수록 빨리 가까워진다
     (컴퓨터가 맡은 인물만. 사람이 맡은 인물과는 mpdeal.js 의 이야기 창)
   - 내정 명령을 내리면 내 인물이 상황에 맞는 혼잣말을 한마디 한다 (meSay)
   ============================================================================ */
// 이야깃거리: g 반기는 성격 · b 달갑지 않은 성격 · q 내 말 · y 반김 · m 그저 그럼 · n 시큰둥
const TK={
  war:{i:'⚔',t:'병법을 논한다',g:['cool','ambit'],b:['warm'],role:'장군',q:'“싸우지 않고 이기는 것이 으뜸이라 하였소. 그대라면 어찌 이기겠소?”',
    y:['“이긴 뒤에 싸우는 군사가 있고, 싸우고 나서 이기려는 군사가 있지요. 저는 앞의 것을 따르겠습니다.”','“지세를 먼저 살피고, 군량을 끊고, 그다음에 칼을 뽑겠소. 오랜만에 말이 통하는 분을 만났군요!”'],
    m:['“글로 배운 병법과 싸움터의 병법은 다르더이다.”','“음, 새겨들을 만한 말씀이오.”'],n:['“싸움 이야기는 이제 지긋지긋합니다. 죽어 나가는 것은 늘 백성이지요.”','“칼 이야기는 술맛을 떨어뜨리는구려.”']},
  old:{i:'🏹',t:'옛 싸움 이야기를 나눈다',g:['bold','loyal'],b:['cool'],q:'“그날 강가에서 있었던 싸움을 기억하오? 화살이 비처럼 쏟아졌다지.”',
    y:['“하하! 그때 앞장서던 이의 함성이 아직도 귀에 쟁쟁합니다!”','“쓰러진 벗을 업고 삼십 리를 달린 병사 이야기를 들으셨소? 나는 그런 사람이 좋소.”'],
    m:['“나도 어릴 적 할아버지께 들은 적이 있소.”','“이긴 싸움은 다들 기억하고, 진 싸움은 다들 잊지요.”'],n:['“지난 일을 부풀려 무엇하겠습니까. 앞일이나 헤아리시지요.”','“이야기꾼들이 살을 많이 붙였더이다.”']},
  folk:{i:'🌾',t:'백성의 살림을 걱정한다',g:['warm','just'],b:['sly','ambit'],q:'“지난봄에 굶는 집이 적지 않았다 하오. 창고를 열어야 하지 않겠소?”',
    y:['“그 말씀을 기다렸습니다. 백성이 배부른 뒤에야 나라가 있는 법이지요.”','“어제도 장터에서 우는 아이를 보았습니다. 함께 길을 찾아봅시다.”'],
    m:['“가을걷이가 끝나면 조금 나아지겠지요.”','“관리들이 제 할 일만 해도 반은 풀릴 일이오.”'],n:['“굶는 이를 다 먹이려다가는 창고가 먼저 바닥나겠소.”','“백성은 늘 어렵다고 하지요. 더 큰일을 논합시다.”']},
  realm:{i:'🗺',t:'천하의 앞날을 헤아린다',g:['ambit','just'],b:['care'],q:'“세 나라가 솥발처럼 버티고 섰으나, 언제까지 이러하겠소?”',
    y:['“솥발 하나가 부러지는 날, 그 자리를 누가 차지하느냐가 문제지요. 가슴이 뛰는군요!”','“때는 기다리는 것이 아니라 만드는 것이오. 그대도 그리 생각하는가 보오.”'],
    m:['“하늘의 뜻을 누가 알겠소.”','“백 년 뒤 사람들은 우리를 무어라 적을지….”'],n:['“벽에도 귀가 있습니다. 그런 말씀은 삼가시지요.”','“큰 이야기는 듣기만 해도 어지럽습니다.”']},
  wine:{i:'🍶',t:'술과 노래를 이야기한다',g:['bold','warm'],b:['just'],q:'“햇곡으로 빚은 술이 익었다 하오. 달 밝은 밤에 한잔 어떻소?”',
    y:['“그런 말은 빨리 했어야지! 노래는 내가 부르겠소!”','“좋은 벗과 마시는 술은 석 잔이면 시름을 잊는다 했지요.”'],
    m:['“한 잔이라면 마다하지 않겠소.”','“나는 술보다 안주가 좋더이다.”'],n:['“나랏일 하는 사람이 술 이야기부터 꺼내시다니요.”','“취해서 일을 그르친 이를 여럿 보았습니다.”']},
  home:{i:'🏡',t:'고향 이야기를 나눈다',g:['loyal','warm','care'],b:['ambit'],q:'“고향 마을 앞에 큰 느티나무가 있었소. 그대의 고향은 어떤 곳이오?”',
    y:['“저희 마을에도 있었습니다. 어머니가 그 아래에서 저를 기다리셨지요….”','“개울에서 고기 잡던 생각이 납니다. 언젠가 함께 가 보시지요.”'],
    m:['“떠나온 지 오래되어 이제는 가물가물합니다.”','“산이 깊고 겨울이 긴 곳이었소.”'],n:['“나는 돌아갈 고향보다 나아갈 땅을 생각하오.”','“고향이라… 별로 떠올리고 싶지 않군요.”']},
  poem:{i:'📜',t:'글과 시를 주고받는다',g:['cool','care'],b:['bold'],role:'책사',q:'“‘기러기 떼 지나간 하늘에 달만 남았네.’ 다음 구절을 이어 주시겠소?”',
    y:['“‘변방의 피리 소리, 누구의 꿈을 깨우는가.’ …어떻습니까?”','“글씨에 마음이 비친다더니, 그대의 글은 맑군요.”'],
    m:['“글재주는 없으나 듣는 것은 좋아합니다.”','“한 글자만 고치면 더 좋겠습니다.”'],n:['“으음… 나는 까막눈이나 다름없소. 활이나 쏘러 갑시다!”','“시 한 수에 졸음이 쏟아지는구려.”']},
  hunt:{i:'🐎',t:'사냥과 말을 이야기한다',g:['bold','ambit'],b:['care'],role:'장군',q:'“북쪽 들에서 날쌘 말이 났다 하오. 그런 말을 타고 사슴을 쫓으면 어떻겠소?”',
    y:['“말 이야기라면 밤을 새울 수 있소! 갈기는 무슨 색이라 합디까?”','“지난번 사냥에서 멧돼지를 한 화살에 잡았지요. 다음에는 함께 갑시다!”'],
    m:['“좋은 말 한 필이 집 한 채 값이라지요.”','“나는 걷는 편이 마음 편하오.”'],n:['“작년에 말에서 떨어져 석 달을 누웠습니다. 생각만 해도 허리가 쑤시는군요.”','“산짐승도 새끼가 있을 텐데요.”']},
  rumor:{i:'👂',t:'떠도는 소문을 꺼낸다',g:['sly','cool'],b:['just','loyal'],q:'“요즘 궁 안에 이상한 말이 돈다던데, 들은 것이 있소?”',
    y:['“쉿… 이쪽으로 오시지요. 제가 들은 것은 조금 다릅니다.”','“소문은 열에 아홉이 거짓이지만, 나머지 하나가 값지지요.”'],
    m:['“저잣거리 말을 다 믿을 수야 있겠소.”','“금시초문이오.”'],n:['“남의 뒷말은 하지도 듣지도 않습니다.”','“그런 말을 옮기는 이가 가장 위험한 사람이지요.”']},
  star:{i:'✨',t:'별과 점괘를 이야기한다',g:['care','sly'],b:['cool'],q:'“어젯밤 꼬리 긴 별이 북쪽으로 흘렀소. 무슨 조짐이라 생각하오?”',
    y:['“저도 보았습니다! 일관은 말을 아끼지만, 큰일이 있을 징조라 하더이다.”','“꿈자리까지 뒤숭숭했습니다. 이번 달은 몸을 사리시지요.”'],
    m:['“별이야 늘 흐르는 것 아니겠소.”','“농사에 비가 알맞다는 뜻이면 좋겠군요.”'],n:['“별은 별이고 일은 일이오. 사람이 할 일을 하늘에 미루지 맙시다.”','“점쟁이 주머니만 불려 주는 이야기지요.”']},
  kin:{i:'👨‍👩‍👧',t:'집안과 자식 이야기를 한다',g:['warm','loyal'],b:['ambit','cool'],q:'“집안은 두루 평안하시오? 나이가 드니 핏줄이 먼저 떠오르는구려.”',
    y:['“물어봐 주시니 고맙습니다. 막내가 벌써 활시위를 당기더이다.”','“집안이 편해야 바깥일도 풀리는 법이지요. 언제 한번 저희 집에 들르시지요.”'],
    m:['“무소식이 희소식이라지요.”','“바빠서 얼굴 본 지도 오래입니다.”'],n:['“집안일은 묻지 않으셨으면 좋겠소.”','“나는 일과 혼인한 셈이오.”']},
  trade:{i:'🧵',t:'장사와 재물을 이야기한다',g:['sly','ambit'],b:['just'],q:'“바다 건너 비단이 두 곱으로 뛰었다 하오. 배를 한 척 띄워 보면 어떻겠소?”',
    y:['“눈이 밝으시군요! 저는 소금 쪽도 보고 있습니다만…”','“재물이 있어야 사람도 모이고 군사도 모이지요. 자세히 들어 봅시다.”'],
    m:['“바람 한 번 잘못 불면 다 잃는 장사지요.”','“돈 버는 재주는 타고나는 모양이오.”'],n:['“벼슬하는 사람이 이문을 따지다니, 듣기 거북합니다.”','“재물은 뜬구름 같은 것이라 배웠소.”']}};
// 두 번째 말: 어떻게 받을까
const TK2={nod:{t:'고개를 끄덕이며 맞장구친다',g:['warm','bold','loyal','sly'],b:['cool'],y:'말끝마다 웃음이 섞인다.',n:'“듣기 좋으라고 하는 말은 아니겠지요?”'},
  argue:{t:'“내 생각은 다르오.” 하고 맞선다',g:['just','cool','ambit'],b:['care','loyal','sly'],y:'“호오… 그렇게 볼 수도 있겠군요.” 눈빛이 달라졌다.',n:'얼굴이 살짝 굳는다.'},
  hear:{t:'말없이 끝까지 들어 준다',g:['care','warm','loyal'],b:['bold'],y:'“이런 이야기까지 할 생각은 없었는데… 고맙습니다.”',n:'“듣고 있는 거요? 사람 참 답답하군!”'}};
const TK_GREET={loyal:['“어서 오십시오. 마침 뵙고 싶던 참이었습니다.”','“무슨 일이든 말씀만 하십시오.”'],ambit:['“나를 찾아온 데에는 까닭이 있겠지요?”','“마침 잘 오셨소. 큰일을 논할 사람이 없던 참이오.”'],warm:['“날이 찬데 안으로 드시지요. 따뜻한 물이라도 내오겠습니다.”','“얼굴이 좋아 보이십니다.”'],just:['“앉으시지요. 돌려 말하는 것은 좋아하지 않습니다.”','“공무로 오셨소, 사사로이 오셨소?”'],bold:['“하하! 이게 누구신가! 어서 앉으시오!”','“마침 심심하던 참이오!”'],cool:['“오셨습니까. 용건부터 들어 보지요.”','“바쁘실 텐데, 드문 걸음이시군요.”'],care:['“누가 따라오지는 않았는지요?”','“…오셨군요. 잠시 문을 닫겠습니다.”'],sly:['“이거 참, 귀한 분이 누추한 곳까지….”','“오실 줄 알았습니다. 소문이 빠르지요.”']};
const TK_COLD='“…무슨 볼일이 있으신지요.”';
// 속마음: 친밀 30부터 물을 수 있다
function tkHeart(me,o){const k=o.nation&&kingOf(o.nation);if(o.king)return pick(['“왕좌는 멀리서 볼 때나 따뜻해 보이는 자리요.”','“잠자리에 들 때마다 백성의 수를 세다 잠이 든다오.”']);if(!k||!realNation(o.nation))return '“매인 데 없는 몸이 편할 때도 있고, 서러울 때도 있지요.”';const L=o.loyalty;
  if(o.traitorTo===G.player&&o.nation!==G.player)return '“약조는 잊지 않았습니다. 때가 되면 성문은 열릴 것입니다.”';
  return L>=80?`“${k===me?'전하':k.name+' 임금'}께서 거두어 주신 은혜를 어찌 잊겠습니까. 이 몸은 다른 뜻이 없습니다.”`:L>=60?'“크게 바라는 것은 없습니다. 다만 애쓴 만큼은 알아주셨으면 하지요.”':L>=40?`“…솔직히 말하자면, ${rankTier(o)>deservedTier(o)?'내 공에 견주어 자리가 낮다고 생각합니다.':'이 나라의 앞날이 걱정스럽소.'}”`:'“(목소리를 낮추며) 좋은 새는 나무를 가려 앉는다 하지 않소. 요즘 그 말이 자주 떠오릅니다.”';}
const tkFit=(o,T)=>{const p=personaOf(o);return (T.g.includes(p)?1:T.b.includes(p)?-1:0)+(T.role&&T.role===o.role?.5:0);};
function tkTopics(o){const all=Object.keys(TK),was=(UI._tkWas||{})[o.id]||[];let L=all.filter(k=>!was.includes(k));if(L.length<4)L=all;L=L.slice().sort(()=>Math.random()-.5);/* 맞는 이야기가 하나는 섞이게 */const good=L.find(k=>tkFit(o,TK[k])>0),r=L.slice(0,4);if(good&&!r.includes(good))r[3]=good;return r.sort(()=>Math.random()-.5);}
// 이야기 창. 열었으면 true (사람이 맡은 인물이거나 만날 수 없으면 false → 전처럼 talkTo 가 처리한다)
function talkOpen(id,back){const me=meOf(),o=OFF(id);if(!me||!o||meetCheck(me,o)||typeof mpFoeMe==='function'&&mpFoeMe(id)>=0)return false;if(usesAP(G.player)&&G.nations[G.player].ap<=0)return false;
  const cold=grudgeOf(o,me.nation)>20||bondOf(me,o)<-5;closeQuick&&closeQuick();UI.tk={id,back,L:[[0,cold?TK_COLD:pick(TK_GREET[personaOf(o)]||TK_GREET.care)]],T:tkTopics(o),st:'pick',sum:0};talkDraw();return true;}
function talkDraw(){const S=UI.tk,o=S&&OFF(S.id),me=meOf();if(!o||!me)return closeModal();const ap=usesAP(G.player)?G.nations[G.player].ap:9,b=bondOf(me,o),say=([w,t])=>w===2?`<div class="tk-n">${t}</div>`:`<div class="tk-l${w?' me':''}">${w?'':portraitHTML(o,40)}<p>${esc(t)}</p>${w?portraitHTML(me,40):''}</div>`;
  const opt=S.st==='pick'?S.T.map(k=>`<button data-tk="${k}" ${ap>0?'':'disabled'}>${TK[k].i} ${TK[k].t}</button>`).join('')+`<button data-tk="heart" ${ap>0&&b>=30?'':'disabled'} ${b>=30?'':'title="친밀 30부터"'}>💭 속마음을 묻는다${b>=30?'':' <small class="muted">친밀 30부터</small>'}</button>`
    :S.st==='re'?Object.entries(TK2).map(([k,x])=>`<button data-r="${k}">${esc(x.t)}</button>`).join('')
    :`<button class="primary" data-more ${ap>0?'':'disabled'}>🗣 더 이야기한다 <small>행동력 1${ap>0?'':' 부족'}</small></button>`;
  modal(`<div class="tk"><div class="tk-h">${natFace(portraitHTML(o,72),o.nation)}<div><b>${esc(o.name)}</b> ${personaTag(o)} ${compatTag(me,o)}<br><small class="muted">${svTag(o)} · ${esc(o.role)} · ${o.age}세 · 친밀 <b style="color:#ffe9a8">${b}</b> · 내 행동력 ${ap}</small></div></div><div class="tk-b">${S.L.map(say).join('')}</div>
    <div class="tk-o">${opt}</div><div class="modal-btns"><button data-bye>물러난다</button></div></div>`,box=>{const bd=box.querySelector('.tk-b');bd.scrollTop=1e5;
    box.querySelectorAll('[data-tk]').forEach(x=>x.onclick=()=>talkPick(x.dataset.tk));box.querySelectorAll('[data-r]').forEach(x=>x.onclick=()=>talkRe(x.dataset.r));const m=box.querySelector('[data-more]');if(m)m.onclick=()=>{S.T=tkTopics(o);S.st='pick';S.L.push([1,'“한 가지 더 이야기하고 싶소.”']);talkDraw();};
    box.querySelector('[data-bye]').onclick=()=>{closeModal();const f=S.back;UI.tk=null;refreshAll();f&&f();};});}
function talkAdd(o,g){const me=meOf(),b0=bondOf(me,o);addBond(me,o,g);return bondOf(me,o)-b0;}
function talkPick(k){const S=UI.tk,o=OFF(S.id),me=meOf(),N=G.nations[G.player],e=meetCheck(me,o);if(e)return toast(e);if(usesAP(G.player)){if(N.ap<=0)return toast('행동력이 없습니다');N.ap--;}
  const cold=grudgeOf(o,me.nation)>20?4:0,base=3+ST(me,'cha')/16+rnd(0,3)-cold;if(o.nation===me.nation)o.loyalty=Math.min(100,o.loyalty+1);
  if(k==='heart'){S.L.push([1,'“요즘 마음은 어떠하오? 숨김없이 듣고 싶소.”'],[0,tkHeart(me,o)]);const d=talkAdd(o,Math.max(1,Math.round(base*.8)));if(!o.king&&o.nation&&realNation(o.nation))S.L.push([2,`충성 ${Math.round(o.loyalty)} (${loyWord(o.loyalty)}) · 친밀 +${d}`]);S.st='end';}
  else{const T=TK[k],f=tkFit(o,T),w=(UI._tkWas=UI._tkWas||{}),seen=(w[o.id]||[]);w[o.id]=[k,...seen].slice(0,4);const g=Math.max(f<0?0:1,Math.round(base*(f>=1?1.5:f>0?1.25:f<0?.2:.9))),d=talkAdd(o,g);
    S.L.push([1,T.q],[0,pick(f>0?T.y:f<0?T.n:T.m)],[2,f>0?`이야기에 마음이 통한다 · 친밀 +${d}`:f<0?`달갑지 않은 이야기인 듯하다 · 친밀 +${d}`:`친밀 +${d}`]);S.st='re';S.k=k;}
  logMsg(`🗣 ${cJo(o.name,'과','와')} ${k==='heart'?'속마음을 나누었다':'이야기를 나누었다 — '+TK[k].t.replace(/(을|를|이|가)? ?(논한다|나눈다|걱정한다|헤아린다|이야기한다|주고받는다|꺼낸다|한다)$/,'')}. 친밀 ${bondOf(me,o)}`,'event');actSfx('talk');refreshAll();talkDraw();}
function talkRe(k){const S=UI.tk,o=OFF(S.id),p=personaOf(o),x=TK2[k],f=x.g.includes(p)?1:x.b.includes(p)?-1:0,d=talkAdd(o,f>0?3:f<0?-2:1);S.L.push([2,'나는 '+x.t.replace(/“|”/g,m=>m)],[f?0:2,f>0?x.y:f<0?x.n:'고개를 끄덕이며 이야기를 맺는다.'],[2,`친밀 ${d>=0?'+':'−'}${Math.abs(d)} (지금 ${bondOf(meOf(),o)})`]);S.st='end';sfx('click');talkDraw();}

/* ---------- 혼잣말 ---------- */
const SAY={
  develop:{l:['땅이 기름져지고 있군….','새로 낸 도랑에 물이 도는구나. 가을이 기다려진다.','돌을 골라내니 제법 밭다운 밭이 되었어.','흙냄새가 좋다. 올해는 굶는 집이 줄겠지.'],w:['언 땅을 파느라 다들 고생이 많군. 봄이 오면 보람이 있을 거야.'],s:['씨 뿌릴 때를 놓치지 않아 다행이군.'],a:['이삭이 무거워 고개를 숙이는구나.']},
  commerce:{l:['저잣거리가 시끌시끌하군. 돈이 도는 소리야.','좌판이 하나둘 느는구나. 장사꾼은 눈치가 빠르지.','길이 닦이니 먼 데 상인도 찾아오겠어.','흥정하는 소리가 노랫소리처럼 들리는군.']},
  repair:{l:['이 정도면 성벽은 조금 더 튼튼해지겠군.','돌 하나하나가 백성의 목숨이다. 빈틈없이 쌓아야지.','성문 경첩까지 손보았으니 한숨 놓이는군.','화살 몇 대쯤은 끄떡없겠어.']},
  patrol:{l:['골목이 조용해졌군. 도둑들도 발 뻗고 자긴 글렀어.','밤길에 아이들 웃음소리가 들리는구나.','수상한 자는 보이지 않는군. 오늘은 이만하면 됐다.','횃불을 하나 더 걸어 두어야겠어.']},
  train:{l:['창끝이 한 줄로 서는구나. 제법 군사다워졌어.','땀을 흘린 만큼 피를 덜 흘리는 법이다.','발소리가 하나로 들리는군. 좋다!','목소리가 커졌어. 이제 싸움터에 세울 만하겠군.']},
  relief:{l:['따뜻한 죽 한 그릇에 사람이 다시 웃는구나.','창고는 비었으나 마음은 채웠으니 되었다.','굶는 아이의 눈을 보고도 창고를 닫아 둘 수야 없지.','오늘 밤은 굴뚝마다 연기가 오르겠군.']},
  ceremony:{l:['향냄새가 마음을 가라앉히는구나.','종소리가 고을 끝까지 퍼졌겠지.','백성들이 함께 두 손을 모으니 든든하군.']},
  search:{l:['초야에 묻힌 이가 아직 많을 터….','주막마다 귀를 열어 두면 언젠가 닿겠지.','사람 하나 얻는 것이 성 하나 얻는 것보다 어렵구나.']},
  heal:{l:['약 달이는 냄새가 진하군. 다들 어서 일어나야 할 텐데.','열이 내렸다니 다행이다.','칼에 베인 상처보다 마음의 상처가 오래가는 법이지.']},
  research:{l:['불꽃 속에서 새 길이 보이는군.','장인들의 눈이 반짝이는구나. 머지않았어.','어제보다 한 치 더 멀리 나아갔다.']},
  forge:{l:['날이 잘 섰군. 머리카락도 베이겠어.','망치 소리가 가락처럼 들리는구나.','녹슨 칼을 쥐여 싸움터에 보낼 수는 없지.']},
  trade:{l:['돛이 바람을 잘 받는군. 무사히 돌아오너라.','바다 건너에는 무엇이 있을까….','뱃사람들 노랫소리가 멀어지는구나.']},
  rebuild:{l:['그을린 기둥을 치우니 새 집이 들어설 자리가 보이는군.','무너진 것은 다시 세우면 된다. 사람만 있다면.','폐허에도 풀은 돋는구나.']},
  engine:{l:['이 덩치가 성벽 앞에 서면 볼만하겠군.','나무와 밧줄이 이런 힘을 내다니.','바퀴에 기름을 더 먹여야겠어.']},
  ship:{l:['새 배에서 나는 소나무 냄새가 좋구나.','용머리가 물살을 가를 날이 머지않았군.','이만하면 거친 물결도 견디겠어.']},
  recruit:{l:['앳된 얼굴도 보이는군… 모두 살려서 돌려보내야 할 텐데.','창을 쥔 손이 아직 어설프구나. 곧 나아지겠지.','이 많은 목숨이 내 말 한마디에 달렸다.']},
  banquet:{l:['오랜만에 다 함께 웃는구나.','술잔이 도니 묵은 서운함도 풀리는군.']},
  order:{l:['맡겼으니 믿고 기다려 보자.','달이 바뀔 즈음이면 소식이 오겠지.']},
  poor:{l:['생각만큼 되지는 않는군….','오늘은 일이 손에 잡히지 않는구나.']}};
const SAY_FAR={ap:['오늘은 여기까지인가. 몸이 천근만근이군.','이달에 할 일은 다 한 것 같구나.']};
function meSay(k,t){const me=meOf();if(!me||me.status!=='active')return;const S=SAY[k];if(!t){if(!S)return;let L=S.l.slice();const m=G.month,x=m===12||m<=2?S.w:m<=5?S.s:m>=9&&m<=11?S.a:null;if(x)L=L.concat(x,x);if(usesAP(G.player)&&G.nations[G.player].ap<=0&&Math.random()<.35)L=SAY_FAR.ap;L=L.filter(x=>x!==UI._sayW);t=pick(L);UI._sayW=t;}
  let el=$('me-say');if(!el){el=document.createElement('div');el.id='me-say';document.body.appendChild(el);}el.innerHTML=`${portraitHTML(me,44)}<p>“${esc(t)}”</p>`;el.classList.remove('on');void el.offsetWidth;el.classList.add('on');clearTimeout(UI._sayT);UI._sayT=setTimeout(()=>el.classList.remove('on'),4600);}
{let last=null;const on={};const grab=(f,k)=>function(){const was=last;last={k:k||null};let r;try{r=f.apply(this,arguments);}finally{const me=last;const end=()=>{if(me.ok)meSay(me.order?'order':me.k);};if(r&&r.then)r.then(end,()=>{});else end();last=was;}return r;};
  const _dc=_doCommand;_doCommand=function(n,key,rid,off,arg,apN,mode){const r=_dc.apply(this,arguments);if(last&&mode!=='exec'&&n===G.player){last.k=key;last.ok=!!(r&&r.ok);last.order=!!(r&&r.order);}return r;};
  runCmd=grab(runCmd);runGear=grab(runGear);runResearch=grab(runResearch);
  const _rr=runRecruit;runRecruit=async function(){let ok=false;const _r=recruit;const r0=_recruit;_recruit=function(){const x=r0.apply(this,arguments);if(x&&x.ok)ok=true;return x;};try{return await _rr.apply(this,arguments);}finally{_recruit=r0;if(ok)meSay('recruit');}};
  const _rb=runBanquet;runBanquet=function(){const t0=JSON.stringify(G.log&&G.log[0]||0),r=_rb.apply(this,arguments);if(JSON.stringify(G.log&&G.log[0]||0)!==t0)meSay('banquet');return r;};}
