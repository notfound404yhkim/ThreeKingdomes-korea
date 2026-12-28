/* ============================================================================
   안채 대화: 짝과 마주 앉아 이야기를 주고받는다 (모양은 talk.js 의 대화 창과 같다)
   - 이야깃거리를 고르면 성격과 사이에 맞게 대꾸하고, 그 말을 어떻게 받을지 한 번 더 고른다. 한 달에 한 번, 행동력 없음
   - 말씨는 사이(친밀)·부르는 말(전하·서방님·부인)·철·아이·다친 몸·샘에 따라 달라진다
   - {me} 짝이 나를 부르는 말 · {you} 내가 짝을 부르는 말 · {kid} 아이 이름
   ============================================================================ */
// g 반기는 성격 · b 달갑지 않은 성격 (home·state·song·hunt 는 spouse.js 의 MTALK_LIKE / MTALK_BAD 를 따른다)
const MTK={
  home:{i:'🏠',t:'집안 살림을 묻는다',q:['“집안일로 고생이 많소. 부족한 것은 없소?”','“곳간 열쇠가 무거워 보이는구려. 힘든 일은 없었소?”'],
    y:['“{me}께서 그리 물어봐 주시니 피로가 다 가십니다. 올해는 장독이 열둘로 늘었습니다.”','“마당에 감나무를 한 그루 심었습니다. 열매가 열리면 가장 먼저 드리겠습니다.”','“아랫사람들이 다들 손발이 맞습니다. 한번 부엌에도 들러 보시지요.”'],
    m:['“늘 하던 일이지요. 염려하지 않으셔도 됩니다.”','“지붕 한쪽이 새어 사람을 불러 두었습니다.”'],n:['“장독 세는 이야기나 하자고 부르셨습니까….”','“살림이야 맡겨 두시고, 바깥 이야기를 들려주시지요.”']},
  state:{i:'🏛',t:'나랏일의 고민을 털어놓는다',q:['“요즘 나랏일로 잠이 오지 않소. 그대 생각은 어떠하오?”','“조정의 말이 둘로 갈렸소. 누구 말을 따라야 할지 모르겠구려.”'],
    y:['“목소리 큰 이보다, 말끝을 흐리는 이의 까닭을 먼저 물어보시지요.”','“{me}께서 흔들리시면 모두가 흔들립니다. 정하셨으면 뒤돌아보지 마십시오.”','“바깥에서 하지 못할 말씀은 여기서 다 하십시오. 제가 듣겠습니다.”'],
    m:['“어려운 일이군요. 그래도 끼니는 거르지 마십시오.”','“저는 잘 모르지만, 백성이 덜 우는 쪽이 옳지 않을까요.”'],n:['“이 방에서만큼은 나랏일을 내려놓으시면 안 되겠습니까.”','“그런 말씀을 들으면 저까지 잠을 설칩니다.”']},
  song:{i:'🎶',t:'노래와 시를 청한다',q:['“오랜만에 그대의 노래를 듣고 싶소.”','“달이 밝구려. 시 한 수 나누면 어떻겠소?”'],
    y:['“(나직이 한 가락을 부르고는) …서툴다고 웃으시면 다시는 부르지 않겠습니다.”','“‘임 계신 곳에도 저 달이 밝으리.’ {me} 생각을 하며 지은 구절입니다.”','“{me}께서 장단을 맞추어 주시면 밤새라도 부르지요.”'],
    m:['“목이 잠겨 오늘은 짧게만 하겠습니다.”','“시는 어렵지만, 듣는 것은 좋아합니다.”'],n:['“노래라니요, 누가 들으면 흉봅니다.”','“저는 가락보다 이야기가 좋습니다만….”']},
  hunt:{i:'🏹',t:'사냥과 말타기를 이야기한다',q:['“날이 풀리면 함께 말을 타고 들에 나가 보지 않겠소?”','“어제 활터에서 과녁을 셋이나 맞혔소!”'],
    y:['“저도 고삐를 잡을 줄 압니다. 뒤처지지나 마십시오!”','“정말이십니까? 그럼 다음에는 저와 내기를 하시지요.”','“바람을 가르고 달리면 속이 다 시원하겠습니다. 언제 가시렵니까?”'],
    m:['“다치지만 않으시면 됩니다.”','“잡은 꿩은 부엌으로 보내 주십시오.”'],n:['“또 사냥 이야기십니까. 저는 문 여는 소리마다 가슴이 철렁합니다.”','“산짐승 잡는 이야기는 듣고 싶지 않습니다.”']},
  first:{i:'🌙',t:'처음 만난 날을 떠올린다',g:['warm','loyal'],b:['cool'],q:['“처음 만난 날을 기억하오? 나는 그날 한마디도 제대로 못 했소.”','“혼례를 올리던 날, 그대 손이 떨리던 것이 생각나는구려.”'],
    y:['“기억하다마다요. {me}의 옷고름이 비뚤어져 있어 웃음을 참느라 혼났습니다.”','“떨린 것은 {me}이셨지요. 술잔이 달그락거렸는걸요.”'],
    m:['“벌써 그렇게 되었나요. 세월이 빠릅니다.”','“그날은 정신이 없어 잘 기억나지 않습니다.”'],n:['“지난 이야기는 어쩐지 쑥스럽습니다. 그만하시지요.”','“그때나 지금이나 말씀은 번지르르하십니다.”']},
  season:{i:'🍃',t:'철 이야기를 한다',g:['care','warm','cool'],b:['ambit'],q:{sp:'“뜰에 꽃이 피었더구려. 함께 보러 나가지 않겠소?”',su:'“날이 몹시 덥구려. 밤바람이라도 쐬러 가겠소?”',au:'“단풍이 고운 때요. 그대는 어느 철이 가장 좋소?”',wi:'“눈이 많이 내렸소. 방은 따뜻하오?”'},
    y:{sp:['“벌써 몇 송이 꺾어 머리맡에 두었습니다. {me}께도 하나 드리지요.”'],su:['“좋습니다. 우물에 담가 둔 참외도 가져가시지요.”'],au:['“오늘부터는 가을이라 하겠습니다. {me}께서 먼저 청해 주신 철이니까요.”'],wi:['“{me}께서 오시니 이제 따뜻합니다. 화로 곁으로 오십시오.”']},
    m:['“철이 바뀌는 줄도 모르고 지냈습니다.”','“몸이 상하기 쉬운 때이니 옷을 껴입으십시오.”'],n:['“꽃이야 해마다 피고 지는 것이지요.”','“한가한 말씀을 하실 만큼 일이 없으십니까?”']},
  kids:{i:'🧒',t:'아이 이야기를 한다',kid:true,g:['warm','care','loyal'],b:[],q:['“{kid}이(가) 요즘 어찌 지내오? 못 본 새 부쩍 컸더구려.”','“{kid}은(는) 누구를 더 닮은 것 같소?”'],
    y:['“어젯밤에는 {me} 흉내를 내며 뒷짐을 지고 걷더군요. 어찌나 우습던지요.”','“고집은 {me}을(를), 웃는 얼굴은 저를 닮았습니다.”','“{kid}이(가) {me}께서 언제 오시느냐고 날마다 묻습니다. 자주 들러 주십시오.”'],
    m:['“탈 없이 크는 것만으로도 고마운 일이지요.”','“요즘은 글을 배우기 싫다고 떼를 씁니다.”'],n:['“아이는 잘 있습니다. …그보다 다른 이야기는 없으십니까?”']},
  kin:{i:'🏘',t:'친정 식구의 안부를 묻는다',g:['just','loyal','care'],b:['sly'],q:['“친정 어른들은 두루 평안하시오? 한번 찾아뵈어야 할 터인데.”','“친정에 보낼 것이 있으면 말하시오. 사람을 시켜 보내리다.”'],
    y:['“잊지 않고 물어봐 주시니 고맙습니다. 다음 편지에 꼭 적겠습니다.”','“집안 어른들께서 {me}을(를) 사위로 두어 든든하다 하셨습니다.”'],
    m:['“무소식이 희소식이라 여기고 있습니다.”','“다들 농사 걱정뿐이지요.”'],n:['“친정 이야기를 꺼내시는 까닭이 따로 있으신지요?”','“…그쪽 이야기는 하고 싶지 않습니다.”']},
  dream:{i:'✨',t:'훗날의 꿈을 나눈다',g:['ambit','bold','sly'],b:['care'],q:['“먼 훗날, 세상이 조용해지면 무엇을 하고 싶소?”','“내 뜻이 이루어지는 날, 그대에게 가장 먼저 보여 주고 싶소.”'],
    y:['“{me}의 이름이 역사에 남는 것을 보고 싶습니다. 저도 그 곁에 적히겠지요?”','“바다 건너까지 가 보고 싶습니다. 약속하신 겁니다?”'],
    m:['“조용한 마을에 작은 집 한 채면 넉넉합니다.”','“글쎄요, 내일 일도 모르는걸요.”'],n:['“큰 꿈은 큰 화를 부른다 하였습니다. 오늘 무사하면 그만이지요.”','“그런 말씀을 하실 때마다 겁이 납니다.”']}};
const MTK2={hold:{i:'🤝',t:'가만히 손을 잡아 준다',g:['warm','loyal','care'],b:['just'],y:'잡은 손에 살며시 힘이 들어온다.',n:'“누가 보면 어쩌시려고요.” 슬며시 손을 뺀다.'},
  joke:{i:'😄',t:'짐짓 농을 던진다',g:['bold','sly','warm'],b:['just','care'],y:'“정말이지, 못 말리겠습니다!” 한참을 함께 웃었다.',n:'“…지금 그런 말씀이 나오십니까.”'},
  vow:{i:'🙏',t:'“꼭 그리하겠소.” 하고 다짐한다',g:['loyal','ambit','just'],b:['sly'],y:'“말씀하신 것, 잊지 않겠습니다.” 눈이 반짝인다.',n:'“약속은 가벼이 하시는 것이 아닙니다.”'},
  hear:{i:'👂',t:'차를 따르며 끝까지 들어 준다',g:['cool','care','just'],b:['bold'],y:'“이렇게 오래 이야기한 것이 얼마 만인지 모르겠습니다.”',n:'“듣고만 계시지 말고 무어라 말씀 좀 해 보십시오!”'}};
const MTK_HI={loyal:['“오셨습니까. 기다리고 있었습니다.”','“오늘은 일찍 드셨군요. 상을 차리라 이르겠습니다.”'],ambit:['“좋은 소식이 있으신 얼굴이군요.”','“바깥일은 뜻대로 되어 가십니까?”'],warm:['“어서 들어오십시오. 손이 이렇게 차가우셔서야….”','“마침 {me} 생각을 하던 참이었습니다.”'],just:['“오셨습니까. 앉으시지요.”','“바쁘신 중에도 들러 주시니 고맙습니다.”'],bold:['“드디어 오셨군요! 심심해서 혼났습니다.”','“발소리만 듣고도 {me}인 줄 알았습니다!”'],cool:['“오셨군요. …차가 식기 전에 드십시오.”','“달이 뜨면 오실 줄 알았습니다.”'],care:['“아무 일 없으셨지요? 낮에 꿈자리가 사나워서요.”','“문단속을 하고 오겠습니다. 잠시만요.”'],sly:['“어머, 길을 잃으신 것은 아니고요?”','“오늘은 무슨 바람이 불어 여기까지 오셨을까.”']};
const mtkMeCall=(w,me)=>me.king?'전하':isF(me)?'부인':'서방님',mtkYouCall=(w,me)=>isF(me)?'서방님':'부인';
const mtkSea=()=>{const m=G.month;return m===12||m<=2?'wi':m<=5?'sp':m<=8?'su':'au';};
const mtkKids=(w,me)=>(me.children||[]).filter(c=>!c.dead&&G.year-c.born>=4&&G.year-c.born<=13&&(c.mother?c.mother===w.name:w===me.spouse));
const mtkBare=s=>String(s||'').replace(/\(.*\)$/,'');
function mtkFill(t,w,me,S){t=t.replace(/\{me\}/g,mtkMeCall(w,me)).replace(/\{you\}/g,mtkYouCall(w,me)).replace(/\{kid\}/g,S&&S.kid||'아이');if(isF(me))t=t.replace('“어머, 길을','“허허, 길을').replace('친정','본가').replace('사위로','며느리로');return typeof josaAuto==='function'?josaAuto(t):t;}
const mtkFit=(w,k)=>{const p=w.persona,T=MTK[k];return T.g?T.g.includes(p)?1:T.b.includes(p)?-1:0:MTALK_LIKE[p].includes(k)?1:MTALK_BAD[p]===k?-1:0;};
function mtkHello(w,me){const a=affOf(w,me);if(me.injured>0||me.sick>0)return pick(['“누워 계셔야지요! 그 몸으로 어디를 다니십니까.”','“상처는 좀 어떠십니까? 약을 새로 달여 두었습니다.”']);if((w.jeal||0)>=30)return pick(['“오늘은 저쪽이 아니라 이쪽으로 오셨군요.”','“…오셨습니까. 바쁘신 줄 알았는데요.”']);if(a<25)return pick(['“…무슨 일로 오셨습니까.”','“오셨군요. 저는 막 쉬려던 참이었습니다만.”']);
  if(w.talkT!=null&&G.turn-w.talkT>=4)return pick(['“얼굴을 잊어버리는 줄 알았습니다.”','“몇 달 만에 이렇게 마주 앉는지 모르겠습니다.”']);if(a>=80&&Math.random()<.5)return pick(['“기다리는 것도 즐겁습니다. {me}께서 꼭 오실 줄 아니까요.”','“오늘 하루 중 이때가 가장 좋습니다.”']);return pick(MTK_HI[w.persona]||MTK_HI.care);}
// 속마음: 지금 사이와 집안 사정을 그대로 들려준다
function mtkHeart(w,me){const a=affOf(w,me),n=matesOf(me).length,K=(me.children||[]).length;if((w.jeal||0)>=30)return '“솔직히 말씀드려도 됩니까? 다른 이에게 가시는 발소리를 들을 때마다 등불을 껐습니다.”';if(a<35)return '“아직은 {me}이(가) 어렵습니다. 조금 더 자주 뵈면 나아지겠지요.”';
  if(me.injured>0||me.sick>0)return '“무엇보다 {me}의 몸이 걱정입니다. 이 몸이 대신 아플 수 있다면 좋겠습니다.”';if(!K&&birthOdds(w,me)>0&&a>=45)return '“…우리를 닮은 아이가 뜰에서 뛰노는 꿈을 꾸었습니다. 웃지 마십시오.”';if((G.marches||[]).some(m=>m.nation===me.nation))return '“싸움터로 나간 이들의 식구를 생각하면 밥이 넘어가지 않습니다. {me}만은 꼭 돌아오셔야 합니다.”';
  if(a>=80)return '“다시 태어나도 {me} 곁이면 좋겠습니다. …한 번만 말할 터이니 다시 묻지 마십시오.”';return n>1?'“바라는 것은 많지 않습니다. 가끔은 이렇게 저만 보아 주시면 됩니다.”':'“큰 걱정은 없습니다. 이렇게 이야기 나눌 때가 가장 마음이 놓입니다.”';}
function mtkTopics(w,me){const all=Object.keys(MTK).filter(k=>!MTK[k].kid||mtkKids(w,me).length),was=UI._mtWas&&UI._mtWas[w.name]||[];let L=all.filter(k=>!was.includes(k)).sort(()=>Math.random()-.5);const good=L.find(k=>mtkFit(w,k)>0)||all.find(k=>mtkFit(w,k)>0),r=L.slice(0,4);if(good&&!r.some(k=>mtkFit(w,k)>0))r[3]=good;return r.sort(()=>Math.random()-.5);}
{const _mt=mateTalk;mateTalk=function(i){const me=mateAt(),w=me&&matesOf(me)[i];if(!w||w.talkT===G.turn||w.off&&isMeAny(w.off))return _mt.apply(this,arguments);/* 사람이 맡은 인물이 짝이면 전처럼 짧게 */
  wifePersona(w,me);const K=mtkKids(w,me),S=UI.mt={i,nm:w.name,L:[],st:'pick',T:mtkTopics(w,me),sum:0,kid:K.length?mtkBare(givenName(pick(K),me)):''};S.L.push([0,mtkFill(mtkHello(w,me),w,me,S)]);mtkDraw();};}
// 아이를 부를 때는 성을 떼고
function givenName(c,me){const n=String(c.name||''),s=typeof kidSur==='function'?String(kidSur(me,c)||''):'';return s&&n.startsWith(s)&&n.length>s.length?n.slice(s.length).trim()||n:n;}
const mtkMate=()=>{const S=UI.mt,me=mateAt(),w=S&&me&&matesOf(me)[S.i];return w&&w.name===S.nm?w:null;};
function mtkDraw(){const S=UI.mt,me=meOf(),w=mtkMate();if(!w)return closeModal();const know=w.know||{},mark=k=>know[k]==null?'':know[k]>=6?' <span style="color:#ff9ab8">♥</span>':know[k]<0?' <span class="muted">✕</span>':'',a=affOf(w,me);
  const say=([q,t])=>q===2?`<div class="tk-n">${t}</div>`:`<div class="tk-l${q?' me':''}">${q?'':mateFace(w,me,40)}<p>${esc(t)}</p>${q?portraitHTML(me,40):''}</div>`;
  const opt=S.st==='pick'?S.T.map(k=>`<button data-tk="${k}">${MTK[k].i} ${mtkFill(MTK[k].t,w,me,S)}${mark(k)}</button>`).join('')+'<button data-tk="heart">💭 속마음을 묻는다</button>':S.st==='re'?Object.entries(MTK2).map(([k,x])=>`<button data-r="${k}">${x.i} ${esc(x.t)}</button>`).join(''):'';
  modal(`<div class="tk"><div class="tk-h">${mateFace(w,me,72)}<div><b>${esc(w.name)}</b> <span class="tag${w===me.spouse?' gold':''}">${mateRole(w,me)}</span> ${wifeTag(w,me)}<br><small class="muted">${mateOff(w)?mateOff(w).age:mateAge(w,me)}세</small> ${affBar(w,me)}</div></div><div class="tk-b">${S.L.map(say).join('')}</div>
    <div class="tk-o">${opt}</div>${S.st==='pick'?'<p class="small muted">한 달에 한 번 이야기를 나눌 수 있습니다. ♥ 좋아한 이야기 · ✕ 싫어한 이야기</p>':''}<div class="modal-btns"><button data-bye class="${S.st==='end'?'primary':''}">${S.st==='end'?'방을 나선다':'물러난다'}</button></div></div>`,box=>{const b=box.querySelector('.tk-b');b.scrollTop=1e5;
    box.querySelectorAll('[data-tk]').forEach(x=>x.onclick=()=>mtkPick(x.dataset.tk));box.querySelectorAll('[data-r]').forEach(x=>x.onclick=()=>mtkRe(x.dataset.r));box.querySelector('[data-bye]').onclick=()=>{closeModal();UI.mt=null;refreshAll();if(UI.place==='home')renderPlace();};});}
const mtkChg=d=>`친밀 ${d>=0?'+':'−'}${Math.abs(d)}`;
function mtkPick(k){const S=UI.mt,me=meOf(),w=mtkMate();if(!w||S.st!=='pick')return;if(w.talkT===G.turn)return toast('이달에는 이미 이야기를 나누었습니다');w.talkT=G.turn;const F=t=>mtkFill(t,w,me,S);let d;
  if(k==='heart'){d=addAff(w,me,4);if((w.jeal||0)>0)w.jeal=Math.max(0,w.jeal-4);S.L.push([1,F('“요즘 마음은 어떠하오? 숨김없이 듣고 싶소.”')],[0,F(mtkHeart(w,me))],[2,mtkChg(d)]);}
  else{const T=MTK[k],f=mtkFit(w,k),se=mtkSea(),q=Array.isArray(T.q)?pick(T.q):T.q[se],y=Array.isArray(T.y)?T.y:T.y[se];d=addAff(w,me,f>0?5:f<0?-2:3);w.know={...(w.know||{}),[k]:f>0?7:f<0?-2:3};const W=UI._mtWas=UI._mtWas||{};W[w.name]=[k,...(W[w.name]||[])].slice(0,3);
    S.L.push([1,F(q)],[0,F(pick(f>0?y:f<0?T.n:T.m))],[2,f>0?`눈을 빛내며 즐거워한다 · ${mtkChg(d)}`:f<0?`달갑지 않은 이야기인 듯하다 · ${mtkChg(d)}`:mtkChg(d)]);}
  S.k=k;S.sum=d;S.st='re';logMsg(`🗣 ${cJo(w.name,'과','와')} 안채에서 ${k==='heart'?'속마음을':'이야기를'} 나누었다 (${mtkChg(d)}).`);if(typeof actSfx==='function')actSfx('talk');mtkDraw();}
function mtkRe(k){const S=UI.mt,me=meOf(),w=mtkMate();if(!w||S.st!=='re')return;const x=MTK2[k],p=w.persona,f=x.g.includes(p)?1:x.b.includes(p)?-1:0,d=addAff(w,me,f>0?2:f<0?-1:1),t=f>0?x.y:f<0?x.n:'고개를 끄덕이며 살며시 웃는다.';S.sum+=d;S.L.push([2,'나는 '+x.t],[/^“/.test(t)&&/”$/.test(t)?0:2,t],[2,`오늘 이야기로 ${mtkChg(S.sum)} (지금 ${Math.round(affOf(w,me))})`]);S.st='end';sfx('click');mtkDraw();}
