/* ============================================================================
   초상화 고르기: 게임 안의 그림 · 내 컴퓨터의 사진
   - o.face = {u:'data:image/jpeg;base64,…', f 뒤집기, z:1} 이면 그 사진을 쓴다 (224×224 로 줄여 저장과 함께 하기에 부담이 없다)
   - 새 게임 화면의 「직접 정하기」, 게임 중 인물 정보의 「🖼 초상화 바꾸기」 (역사 인물은 그대로 · 나는 언제나)
   - 사진은 이 컴퓨터 안에서만 줄이고, 저장 파일에 담긴다. 함께 하기에서는 같은 방 사람에게도 보인다
   ============================================================================ */
const PIC_S=224,picOK=u=>typeof u==='string'&&u.length<200000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u);
{const _fp=facePath;facePath=function(o){if(o&&o.face&&o.face.u)o={...o,face:null,id:undefined};return _fp.call(this,o);};
  const _ph=portraitHTML;portraitHTML=function(o,size=64){if(o&&!o.anon&&o.face&&picOK(o.face.u))return `<span class="portrait bust pic${o.king?' royal':''}" style="width:${size}px;height:${size}px"><img src="${o.face.u}"${o.face.f?' class="flip"':''} alt="" draggable="false"></span>`;return _ph.apply(this,arguments);};}

// 사진 파일 고르기 → 얼굴에 맞춰 자르기 → cb(그림 글자)
function picPick(cb){const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>{const f=i.files&&i.files[0];if(!f)return;picLoad(f,cb);};i.click();}
function picLoad(f,cb){if(!/^image\//.test(f.type||''))return toast('그림 파일을 골라 주세요');const url=URL.createObjectURL(f),im=new Image();im.onerror=()=>{URL.revokeObjectURL(url);toast('이 그림은 열 수 없습니다. JPG나 PNG 파일로 골라 주세요',4000);};
  im.onload=()=>{URL.revokeObjectURL(url);if(!im.naturalWidth)return toast('이 그림은 열 수 없습니다');picCrop(im,cb);};im.src=url;}
function picCrop(im,cb){const old=$('pic-box');if(old)old.remove();const el=document.createElement('div');el.id='pic-box';el.className='modal';const V=280,W=im.naturalWidth,H=im.naturalHeight,base=V/Math.min(W,H);let z=1,x=0,y=H>W?-(H*base-V)*.18:0;x=-(W*base-V)/2;
  el.innerHTML=`<div class="modal-box pic-in"><h2>🖼 얼굴 맞추기</h2><p class="small muted">그림을 끌어 자리를 잡고, 막대나 마우스 휠로 크기를 맞추세요.</p><canvas width="${V}" height="${V}"></canvas><div class="line" style="justify-content:center"><span class="small">작게</span><input type="range" min="1" max="4" step="0.01" value="1"><span class="small">크게</span></div><div class="modal-btns"><button data-x="n">그만두기</button><button class="primary" data-x="y">이 모습으로</button></div></div>`;
  document.body.appendChild(el);const cv=el.querySelector('canvas'),c=cv.getContext('2d'),rg=el.querySelector('input');
  const fit=()=>{const w=W*base*z,h=H*base*z;x=Math.min(0,Math.max(V-w,x));y=Math.min(0,Math.max(V-h,y));},draw=(g,s)=>{g.imageSmoothingQuality='high';g.fillStyle='#2a2f2c';g.fillRect(0,0,V*s,V*s);g.drawImage(im,x*s,y*s,W*base*z*s,H*base*z*s);};
  const zoom=(nz,px=V/2,py=V/2)=>{nz=Math.min(4,Math.max(1,nz));x=px-(px-x)*nz/z;y=py-(py-y)*nz/z;z=nz;rg.value=z;fit();draw(c,1);};fit();draw(c,1);
  let d=null;cv.onpointerdown=e=>{d=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId);};cv.onpointermove=e=>{if(!d)return;const k=V/cv.getBoundingClientRect().width;x+=(e.clientX-d[0])*k;y+=(e.clientY-d[1])*k;d=[e.clientX,e.clientY];fit();draw(c,1);};cv.onpointerup=cv.onpointercancel=()=>{d=null;};
  cv.onwheel=e=>{e.preventDefault();const b=cv.getBoundingClientRect(),k=V/b.width;zoom(z*(e.deltaY<0?1.1:.91),(e.clientX-b.left)*k,(e.clientY-b.top)*k);};rg.oninput=()=>zoom(+rg.value);
  el.querySelector('[data-x="n"]').onclick=()=>el.remove();
  el.querySelector('[data-x="y"]').onclick=()=>{const o=document.createElement('canvas');o.width=o.height=PIC_S;draw(o.getContext('2d'),PIC_S/V);let u='';for(const q of [.85,.7,.55]){u=o.toDataURL('image/jpeg',q);if(u.length<45000)break;}el.remove();if(!picOK(u))return toast('사진을 저장할 수 없습니다');cb(u);};}
window.addEventListener('keydown',e=>{const el=$('pic-box');if(!el)return;e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();el.remove();}},true);

// ---------- 새 게임 화면: 직접 정하기 ----------
{const _cf=custFacesHTML;custFacesHTML=function(c){const u=c.face&&c.face.u,h=_cf.call(this,u?{...c,face:null}:c);let s=h.replace('</button>',`</button><button type="button" class="ci-face pic${u?' on':''}" data-cpic="1" title="내 컴퓨터의 사진을 초상화로 씁니다">${u?portraitHTML({name:'나',face:c.face},64):'<span class="pic-add">📷</span>'}<small>내 사진</small></button>`);
    if(u){s=s.replace('class="ci-face auto on"','class="ci-face auto"').replace('</div>','<button type="button" class="small" id="cust-flip">↔ 좌우 바꾸기</button></div>');}return s;};
  const _cb=custFaceBind;custFaceBind=function(box,c,re){const r=_cb.apply(this,arguments);box.querySelectorAll('[data-cpic]').forEach(b=>b.onclick=()=>picPick(u=>{c.face={u,f:0};re();}));return r;};}

// ---------- 게임 중: 인물 정보 ----------
const picCan=o=>!!(o&&G&&(o.id===G.me||!o.famous&&!(typeof isMeAny==='function'&&isMeAny(o.id))&&o.nation===G.player));
function picSet(id,face){const o=OFF(id);if(!picCan(o))return;if(face)o.face=face;else delete o.face;refreshAll();faceDialog(id);}
function faceDialog(id){const o=OFF(id);if(!picCan(o))return;const fem=isF(o),own=FACE_C[faceCulture(o)],cn=Object.keys(FACE_C),fc=o.face,wit=o.role==='책사',b=o.age<36?0:o.age<60?1:2;
  const pic=(face,on,l)=>`<button class="ci-face${on?' on':''}" data-f='${JSON.stringify(face)}'>${portraitHTML({...o,king:false,face},64)}<small>${l}</small></button>`;
  const set=k=>proSet(k,wit,fem).map(p=>pic({p,f:0},!!fc&&fc.p===p,FACE_PRO[p].split?FACE_PRO[p].split('|')[0]:FACE_PRO[p][0])).join('')+[0,1,2].map(i=>pic({c:k,i,f:0},!!fc&&fc.p==null&&!fc.u&&fc.c===k&&fc.i===i,FACE_WORD[fem?'f':'m'][b][i])).join('');
  modal(`<div class="modal-head"><h2>🖼 ${esc(o.name)}의 초상화</h2><button onclick="officerDetail(${id})">돌아가기</button></div>
    <div class="line" style="gap:12px;align-items:center">${portraitHTML(o,96)}<div><button class="primary" id="pc-file">📷 내 사진 파일에서 고르기</button> <button id="pc-flip">↔ 좌우 바꾸기</button> <button id="pc-auto" ${fc?'':'disabled'}>본래 얼굴로</button><p class="small muted">사진은 이 게임의 저장에만 담깁니다.${MP.on?' 함께 하는 사람의 화면에도 이 사진이 보입니다.':''}</p></div></div>
    ${[own,...[0,1,2].filter(x=>x!==own)].map((k,i)=>`${i?`<div class="small muted">${cn[k]} 풍</div>`:''}<div class="ci-faces">${set(k)}</div>`).join('')}`,box=>{
    box.querySelector('#pc-file').onclick=()=>picPick(u=>picSet(id,{u,f:0}));box.querySelector('#pc-auto').onclick=()=>picSet(id,null);
    box.querySelector('#pc-flip').onclick=()=>{let f=o.face;if(!f){const v=o.fv;f=v&&v.p!=null?{p:v.p,f:v.f}:null;if(!f)return toast('먼저 얼굴을 고르세요');}picSet(id,{...f,f:f.f?0:1});};
    box.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>picSet(id,JSON.parse(b.dataset.f)));});}
{const _od=officerDetail;officerDetail=function(id){const r=_od.apply(this,arguments),o=OFF(id),bt=$('modal-box')&&$('modal-box').querySelector('.det .modal-btns');if(bt&&picCan(o)&&!bt.querySelector('.pc-b')){const b=document.createElement('button');b.className='pc-b';b.innerHTML='🖼 초상화 바꾸기';b.onclick=()=>faceDialog(id);const m=bt.querySelector('.mg-crew');m?m.after(b):bt.prepend(b);}return r;};}
