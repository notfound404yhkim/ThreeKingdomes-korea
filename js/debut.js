/* ============================================================================
   벼슬길: 이름이 있는 짝(남편·남첩·아내)을 장수·책사·문관으로 내보낸다
   - 「사씨」처럼 성만 알려진 사람은 안 된다. 성과 이름이 다 있어야 한다
   - 내 짝은 친밀 40부터. 내가 왕이면 충성 50이 넘는 우리 신하의 짝도 부를 수 있다. 행동력 1
   - 짝의 자리는 그대로 남는다 (w.off = 새 인물 id, spouse.js의 「인재와의 혼인」과 같은 모양)
   ============================================================================ */
const DEBUT={aff:40,loy:50,min:16,max:62};
const fullName=n=>!!n&&!/씨$/.test(n)&&n.length>=2;
// 벼슬길에 나설 수 있는 사람인가 (h = 짝의 주인)
const debutable=(h,w)=>{const me=meOf();return !!(h&&w&&me&&h.status==='active'&&(h.id===me.id||isKing()&&h.nation===G.player)&&fullName(w.name)&&!mateOff(w)&&w.kind!=='match'&&mateAge(w,h)>=DEBUT.min&&mateAge(w,h)<=DEBUT.max);};
// 지금 못 나서는 까닭
function debutErr(h,w){const me=meOf(),N=G.nations[G.player];if(h.id===me.id){if(affOf(w,h)<DEBUT.aff)return `친밀 ${DEBUT.aff} 필요 (지금 ${Math.round(affOf(w,h))})`;}else if(h.loyalty<DEBUT.loy)return `${h.name}의 충성 ${DEBUT.loy} 필요 (지금 ${Math.round(h.loyalty)})`;
  if(h.travel||h.marching)return `${h.id===me.id?'내가':cJo(h.name,'이','가')} 길 위에 있음`;return usesAP(G.player)&&N.ap<1?'행동력 1 필요':'';}
function debutPath(w){const a=PERSONA_APT[w.persona]||{},S={장수:(a.lead||0)+(a.war||0),책사:(a.int||0)*1.3,문관:(a.pol||0)*.9+(a.cha||0)*.8};return Object.keys(S).sort((x,y)=>S[y]-S[x])[0];}
const debutBtn=(h,i,cls)=>{const w=h&&ftWives(h)[i];if(!debutable(h,w))return '';const e=debutErr(h,w);return `<button class="${cls||''}" ${e?'disabled':''} title="${e||'장수·책사·문관으로 벼슬길에 내보냅니다'}" onclick="debutDialog(${h.id},${i})">🎖 벼슬길${e?` <small class="muted">${esc(e)}</small>`:''}</button>`;};
// 관계도에서 고른 사람(ftNode)의 단추: 이름 있는 짝, 또는 집에 있는 장성한 내 자식
function debutNodeBtn(n){if(!n)return '';if(n.w){const [p,i]=n.key.slice(1).split('.').map(Number);return debutBtn(OFF(p),i);}
  if(n.c&&n.father===ftOff(G.me)&&n.age>=16&&!n.c.joined&&!n.c.id&&!n.c.wed)return `<button onclick="adultDialog({adult:{p:${G.me},name:'${esc(n.c.name)}',born:${n.c.born}}})">🎓 앞날 정하기</button>`;return '';}
function debutDialog(hid,i){const h=OFF(hid),w=h&&ftWives(h)[i];if(!debutable(h,w))return toast('벼슬길에 나설 수 없습니다');wifePersona(w,h);const e=debutErr(h,w);if(e)return toast(e);const best=debutPath(w),mine=h.id===G.me;
  modal(`<h2>🎖 ${esc(w.name)}의 벼슬길</h2><div class="birth">${mateFace(w,h,84)}<div><b style="font-size:18px">${esc(w.name)}</b> <small class="muted">${mine?'':esc(h.name)+'의 '}${mateRole(w,h)} · ${mateAge(w,h)}세</small><br>${personaTag(w)}<br><small class="muted">${esc(PERSONA[w.persona].d)}</small></div></div>
    <p>어느 길로 내보내시겠습니까? <span class="small muted">행동력 1${mine?'':` · ${esc(h.name)} 충성 +3`}</span></p><div class="mt-list">${Object.entries(KID_PATH).map(([k,x])=>`<div class="cmd"><div><h4>${x.i} ${k}${k===best?' <span class="tag gold">성격에 맞음</span>':''}</h4><small class="muted">${x.d}</small></div><button class="${k===best?'primary':''}" data-db="${k}">${wRo(k)} 내보내기</button></div>`).join('')}</div>
    <p class="small muted">성격에 맞는 길이면 능력치가 더 좋습니다. ${mateRole(w,h)}의 자리는 그대로이고, 다른 인재처럼 일을 맡기고 부대를 이끌게 할 수 있습니다.</p><div class="modal-btns"><button onclick="modalPrev()">그만두기</button></div>`,box=>box.querySelectorAll('[data-db]').forEach(b=>b.onclick=()=>{const res=debut(hid,i,b.dataset.db);closeModal();toast(res.msg,5000);if(typeof resSfx==='function')resSfx(res,'deal');refreshAll();if(UI.screen==='region'&&UI.place==='home')renderPlace();if(res.ok)officerDetail(res.o.id);}));}
// 벼슬하기 전의 얼굴을 그대로 가져간다 (왕실 전용 그림은 짝의 자리로 다시 정해진다)
function debutFace(w,h){try{const x={name:w.name,fem:!isF(h),age:mateAge(w,h),nation:h.nation,sprite:h.sprite,role:'짝',wife:!isF(h)};const m=/(?:연령별|29_남성_초상)\/(\d+)_/.exec(facePath(x));if(!m)return null;const v=+m[1]-(x.fem?101:201);return v<0||v>26?null:{c:Math.floor(v/9),i:v%3,f:nameHash(w.name+'|좌우')%2};}catch(e){return null;}}
function debut(hid,i,path){const h=OFF(hid),w=h&&ftWives(h)[i];if(!debutable(h,w))return {ok:false,msg:'벼슬길에 나설 수 없습니다'};const e=debutErr(h,w);if(e)return {ok:false,msg:e};wifePersona(w,h);const N=G.nations[G.player];if(usesAP(G.player))N.ap--;
  const role=path==='장수'?'장군':'책사',st=rollStats(role),apt=PERSONA_APT[w.persona]||{};if(path==='문관'){st.pol=Math.min(95,st.pol+12);st.int=Math.max(30,st.int-8);}
  for(const k in apt)st[k]=clampN((st[k]||50)+apt[k],15,96);if(path===debutPath(w))for(const k of KID_PATH[path].s)st[k]=clampN(st[k]+4,15,97);
  const home=famOff(w),aff=Math.round(affOf(w,h)),here=h.location&&R(h.location)&&(R(h.location).owner===h.nation||N.wander)?h.location:(capOf(h.nation)||{}).id||h.location,face=h.king&&!isF(h)?null:debutFace(w,h),pid=face||h.king&&!isF(h)||typeof portraitIdOf!=='function'?null:portraitIdOf({name:w.name,fem:!isF(h),age:mateAge(w,h),nation:h.nation,sprite:h.sprite,role:'짝',wife:!isF(h)});
  const o=newOfficer(h.nation,{name:w.name,fem:!isF(h),role,stats:st,age:mateAge(w,h),loyalty:clampN(Math.round(62+aff*.35),0,100),location:here});
  if(path==='문관')o.civil=true;o.persona=w.persona;o.merit=0;o.health=85;if(face)o.face=face;else if(pid)o.portraitIdentity=pid;const rk=ranksOf(h.nation);if(rk&&rk.length)o.rank=rk[rk.length-1].id;
  o.spouse={name:h.name,kind:'match',from:h.id};w.off=o.id;w.gid=o.id;if(w.kind!=='royal')w.from=o.id;linkKin(h,o);if(home&&home!==o&&home!==h)linkKin(home,o);
  for(const c of h.children||[])if(c.id&&OFF(c.id)&&(c.mother?c.mother===w.name:w===h.spouse))linkKin(o,OFF(c.id));
  addBond(h,o,Math.max(25,aff));if(h.id!==G.me)h.loyalty=Math.min(100,h.loyalty+3);
  const msg=`🎖 ${h.name}의 ${mateRole(w,h)} ${cJo(o.name,'이','가')} ${path==='문관'?'문관으로':wRo(path)} 벼슬길에 나섰다 (통${st.lead} 무${st.war} 지${st.int} 정${st.pol} 매${st.cha}).`;logMsg(msg,'big');return {ok:true,msg,o};}
/* ---------- 주막·사저·역참의 사람 수를 누르면: 누가 있는지 작은 창 ---------- */
const pplHere=r=>G.officers.filter(o=>o.nation===G.player&&o.status==='active'&&o.location===r.id&&!o.marching&&!o.travel);
const pplBtn=(kind,rid,n)=>n?`<button class="ppl-n" title="누르면 누가 있는지 봅니다" onclick="pplPop('${kind}',${rid},this)">${n}명 ▾</button>`:'0명';
const pplOff=()=>{const p=$('ppl-pop');if(p)p.remove();};
function pplPop(kind,rid,el){const old=$('ppl-pop');if(old){const same=old.dataset.k===kind;old.remove();if(same)return;}const r=R(rid),me=meOf(),ron=kind==='ron',L=ron?G.ronin.filter(p=>p.location===rid).sort((a,b)=>!!b.found-!!a.found):pplHere(r).sort((a,b)=>(b.id===G.me)-(a.id===G.me)||(b.king?1:0)-(a.king?1:0)||(b.id===r.governor)-(a.id===r.governor)||bondOf(me||b,b)-bondOf(me||a,a));
  const st=o=>o.injured>0?'부상':o.busy?'이달 일함':'',row=o=>ron?(o.found?`<button class="pp-r" onclick="rnOpen(${rnKey(o)},event)">${rnFace(o,40)}<span><b>${esc(o.name)}</b> <small class="muted">${esc(o.role)} · ${o.age||'?'}세</small><br><small>통${o.stats.lead} 무${o.stats.war} 지${o.stats.int} 정${o.stats.pol} 매${o.stats.cha} · 친밀 ${Math.round(o.bond||0)}</small></span></button>`
      :`<button class="pp-r" onclick="rnOpen(${rnKey(o)},event)">${portraitHTML({anon:true,name:'?'},40)}<span><b>이름 모를 재야 ${esc(o.role)}</b><br><small class="muted">「인재 탐색」이나 술자리에서 만날 수 있습니다</small></span></button>`)
    :`<button class="pp-r" data-pp="${o.id}">${portraitHTML(o,40)}<span><b>${esc(o.name)}</b>${o.id===G.me?' <span class="tag gold">나</span>':o.king?' <span class="tag gold">왕</span>':o.id===r.governor?' <span class="tag">태수</span>':''} <small class="muted">${esc(o.role)} · ${o.age}세${st(o)?' · '+st(o):''}</small><br><small>통${ST(o,'lead')} 무${ST(o,'war')} 지${ST(o,'int')} 정${ST(o,'pol')} 매${ST(o,'cha')}${me&&o!==me?' · 친밀 '+bondOf(me,o):''}</small></span></button>`;
  const d=document.createElement('div');d.id='ppl-pop';d.dataset.k=kind;d.innerHTML=`<div class="pp-h"><b>${ron?'🎋 이 고을의 재야 인물':'🧑 머무는 우리 인물'} ${L.length}명</b><button class="pk-x" onclick="pplOff()">✕</button></div><div class="pp-l">${L.map(row).join('')||'<p class="small muted">아무도 없습니다.</p>'}</div><small class="muted">이름을 누르면 자세히 봅니다</small>`;
  document.body.appendChild(d);d.querySelectorAll('[data-pp]').forEach(b=>b.onclick=()=>{pplOff();officerDetail(+b.dataset.pp);});
  // 숫자 바로 아래에, 화면 밖으로 나가지 않게
  const a=el.getBoundingClientRect(),z=d.getBoundingClientRect().width/(d.offsetWidth||1)||1,w=d.offsetWidth*z,hh=d.offsetHeight*z,x=clampN(a.right-w,6,innerWidth-w-6),y=a.bottom+hh+8>innerHeight?Math.max(6,a.top-hh-6):a.bottom+6;d.style.left=x/z+'px';d.style.top=y/z+'px';}
document.addEventListener('pointerdown',e=>{const p=$('ppl-pop');if(p&&!p.contains(e.target)&&!(e.target.closest&&e.target.closest('.ppl-n')))p.remove();},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('ppl-pop')){pplOff();e.stopImmediatePropagation();}},true);
