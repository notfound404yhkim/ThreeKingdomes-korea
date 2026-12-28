/* ==========================================================================
   사저 안채: 내 자녀 돌보기
   - 아이마다 달에 한 번, 행동력 1. 나이에 맞는 일을 함께 하면 그 아이의 능력이 조금씩 자란다 (아이.edu, 능력마다 최대 12)
   - 자란 몫은 장성해 인물이 될 때 능력에 그대로 더해진다 (persona.js kidBonus). 정(아이.fond)은 친밀로 이어진다
   ========================================================================== */
const KID_MAX=12,KID_ACT={
  hug:{ic:'🤱',n:'안아 주기',a:[0,2],st:{},d:'정이 깊어집니다',say:['품에 안겨 방긋 웃었다','옷고름을 꼭 쥐고 잠들었다']},
  play:{ic:'🪁',n:'놀아 주기',a:[3,15],st:{war:1,cha:.35},d:'몸이 튼튼해집니다',say:['마당을 뛰어다니며 깔깔 웃었다','나무칼을 휘두르며 장수 흉내를 냈다','연을 쫓아 담을 넘을 뻔했다']},
  read:{ic:'📖',n:'책 읽어 주기',a:[3,15],st:{int:1,pol:.35},d:'지혜가 자랍니다',say:['눈을 반짝이며 다음 이야기를 졸랐다','어려운 글자를 혼자 짚어 읽었다','왜 그러하냐고 끝없이 물었다']},
  walk:{ic:'🌸',n:'함께 나들이',a:[3,15],st:{cha:1,lead:.35},d:'사람을 대하는 법을 배웁니다',say:['저잣거리 사람들에게 먼저 인사했다','동무들을 이끌고 앞장섰다']},
  ride:{ic:'🏹',n:'말타기·활쏘기',a:[8,15],st:{lead:.75,war:.75},d:'장수의 재목으로 자랍니다',say:['처음으로 과녁 한가운데를 맞혔다','말에서 떨어지고도 다시 올라탔다']},
  write:{ic:'🖌',n:'글공부',a:[8,15],st:{pol:1,int:.35},d:'나랏일을 보는 눈이 트입니다',say:['반듯한 글씨로 문장을 지어 보였다','고을 살림을 묻더니 제 생각을 말했다']}};
const kidAge=c=>G.year-c.born,kidEdu=c=>c.edu||(c.edu={});
{const _kb=kidBonus;kidBonus=function(p,c){const b=_kb.apply(this,arguments);if(c&&c.edu)for(const k in c.edu)if(b[k]!=null)b[k]+=Math.round(c.edu[k]);return b;};}
{const _kg=kidGrow;kidGrow=function(p,c){const was=c.grown;_kg.apply(this,arguments);if(!was&&c.grown&&c.fond&&p){const o=OFF(c.id);if(o)addBond(p,o,Math.round(c.fond*.6));}};}
// 이번에 자랄 몫: 내 능력이 높고 아이에게 재능이 있을수록 많이, 이미 많이 배웠으면 적게
function kidGain(p,c,k,w){const cur=kidEdu(c)[k]||0,tal=typeof kidTalent==='function'&&kidAge(c)>=8&&kidTalent(p,c).includes(STAT_NAMES[k])?1.2:1;return Math.round(.6*w*(.65+ST(p,k)/200)*tal*Math.max(.15,1-cur/KID_MAX)*100)/100;}
const kidHere=()=>{const me=meOf();return me&&me.status==='active'&&!me.travel&&!me.marching&&me.location&&R(me.location)?me:null;};
function kidCare(i,key){const me=kidHere(),c=me&&(me.children||[])[i],A=KID_ACT[key],N=G.nations[G.player];if(!c||!A||c.joined||c.id)return toast('지금은 돌볼 수 없습니다');const a=kidAge(c);if(a<A.a[0]||a>A.a[1])return toast('나이에 맞지 않습니다');if(c.careT===G.turn)return toast('이달에는 이미 함께 시간을 보냈습니다');if(usesAP(G.player)&&N.ap<1)return toast('행동력이 없습니다');
  if(usesAP(G.player))N.ap--;c.careT=G.turn;c.fond=Math.min(100,Math.round(((c.fond||0)+(key==='hug'?2:1.5))*10)/10);const up=[];for(const k in A.st){const g=Math.min(kidGain(me,c,k,A.st[k]),KID_MAX-(kidEdu(c)[k]||0));if(g>0){c.edu[k]=Math.round(((c.edu[k]||0)+g)*100)/100;up.push(`${STAT_NAMES[k]} +${g.toFixed(1)}`);}}
  const m=momOf(me,c);if(m&&Math.random()<.35)addAff(m,me,1);const msg=`${A.ic} ${A.n}: ${cJo(c.name,'이','가')} ${pick(A.say)}. (${[...up,'정 +'+(key==='hug'?2:1.5)].join(' · ')})`;logMsg(msg);toast(msg,3500);if(typeof actSfx==='function')actSfx('talk');refreshAll();if(UI.place==='home')renderPlace();}
function kidsHTML(){const me=meOf(),L=(me&&me.children||[]).map((c,i)=>({c,i})).filter(({c})=>!grownHome().includes(c));/* 장성해 집에 있는 아이는 안채 카드에 따로 나온다 */if(!L.length)return '';const N=G.nations[G.player],here=kidHere(),noap=usesAP(G.player)&&N.ap<1;L.sort((a,b)=>!!(a.c.id||a.c.joined)-!!(b.c.id||b.c.joined)||a.c.born-b.c.born);
  const card=({c,i})=>{const a=kidAge(c),o=c.id&&OFF(c.id),grown=o||c.joined||c.wed||a>=16,m=momOf(me,c),face=o?kinFace(`k${me.id}.${i}`,48):`<span class="kid-ic">${uic(a<3?'kidBorn':c.fem?'kidGirl':'kidSon')}</span>`,head=`<b>${esc(c.name)}</b> <span class="tag">${c.fem?'딸':'아들'}</span> <small class="muted">${a}세${m?` · 어머니 ${esc(m.name)}`:''}</small>`;
    if(grown)return `<div class="kid"><div class="kid-f">${face}</div><div class="kid-t">${isF(me)?head.replace('어머니','아버지'):head}<small class="muted">${o?(o.status==='active'?`${esc(o.nation)} ${esc(o.role)} · ${o.location&&R(o.location)?esc(R(o.location).displayName):'—'}`:({dead:'세상을 떠남',captive:'포로로 잡혀 있음',ronin:'재야에 머묾'}[o.status]||'')):c.wed?'혼인해 집을 떠남':'장성해 앞날을 기다리는 중'}</small>${o&&o.status==='active'?`<div class="line"><button class="small" onclick="officerDetail(${o.id})">자세히 보기</button></div>`:''}</div></div>`;
    const e=c.edu||{},done=c.careT===G.turn,acts=Object.entries(KID_ACT).filter(([k,A])=>a>=A.a[0]&&a<=A.a[1]),next=a<3?'세 살이 되면 놀아 주고 책을 읽어 줄 수 있습니다':a<8?'여덟 살이 되면 말타기와 글공부를 가르칠 수 있습니다':'';
    return `<div class="kid"><div class="kid-f">${face}</div><div class="kid-t">${isF(me)?head.replace('어머니','아버지'):head} ${kidLine(me,c)}<div class="kid-s">${['lead','war','int','pol','cha'].map(k=>`<span title="함께 보낸 시간으로 자란 ${STAT_NAMES[k]} (최대 +${KID_MAX}). 장성하면 능력에 더해집니다">${STAT_NAMES[k]}<i><i style="width:${(e[k]||0)/KID_MAX*100}%"></i></i><b>+${(e[k]||0).toFixed(1)}</b></span>`).join('')}<span title="장성하면 친밀로 이어집니다">정 <b>${Math.round(c.fond||0)}</b></span></div>
      <div class="kid-a">${acts.map(([k,A])=>`<button class="small" ${done||!here||noap?'disabled':''} title="${A.d}${Object.keys(A.st).length?' — '+Object.keys(A.st).map(x=>STAT_NAMES[x]).join('·')+' 오름':''}" onclick="kidCare(${i},'${k}')">${A.ic} ${A.n} <small>${Object.keys(A.st).slice(0,A.st.lead&&A.st.war?2:1).map(x=>STAT_NAMES[x]).join('·')||'정'}</small></button>`).join('')}</div>${done?'<small class="muted">이달에는 함께 시간을 보냈습니다</small>':next?`<small class="muted">${next}</small>`:''}</div></div>`;};
  return `<div class="kids"><h4>👶 자녀 ${L.length}명 <small class="muted">아이마다 달에 한 번 · 행동력 1</small></h4>${L.map(card).join('')}</div>`;}
{const _mc=mateCardHTML;mateCardHTML=function(){const h=_mc.apply(this,arguments),k=kidsHTML();return k?h.replace(/<\/div>$/,()=>k+'</div>'):h;};}
