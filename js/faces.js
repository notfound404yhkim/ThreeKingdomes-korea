/* ============================================================================
   인물 얼굴 (28_여성_초상 · 29_남성_초상 · 30_왕실_초상 · 32_장군_책사_초상 · 33_역사인물_고유초상)
   - 벼슬하는 장군·책사는 32번(72명, 저마다 젊은·중년·노년 모습)에서 성격과 특기가 맞는 얼굴부터 고른다. 여럿이 겹치지 않게 28·29번 그림도 조금 섞는다
   - 문화(고구려·백제·신라) · 성별 · 나이(젊은 <36 · 중년 <60 · 노년) · 하는 일(장군·책사·재야·왕비·여왕)에 맞는 그림을 고른다
   - 같은 사람은 늘 같은 얼굴. 나이가 들면 중년·노년 그림으로 바뀐다. 절반은 좌우를 뒤집어 겹쳐 보이지 않게 한다
   - 왕과 왕의 본처는 30_왕실_초상(젊은·중년·노년), 여왕과 왕의 첩은 28번의 여왕·왕비 그림. 병사 그림(이름 없는 것)은 그대로
   ============================================================================ */
const FACE_C={'고구려':0,'백제':1,'신라':2},FACE_BAND=['젊은','중년','노년'];
// 32_장군_책사_초상: 나라마다 24명 (여덟씩 젊은·중년·노년이 바탕, 그 안에서 장군 남·남·여·여, 책사 남·남·여·여). 전문|성격|특기
const FACE_PRO="개마기병|loyal|charge,궁기병|ambit|archery,창보병|warm|iron,정찰기병|just|ambush,군략|warm|confuse,정찰|just|rumor,기동|bold|pursuit,병참|cool|logistics,도끼보병|bold|hero,중갑궁병|cool|arrowrain,개마기병|care|horse,성곽수비대|sly|siegeDef,기동|care|horse,산악전|sly|rockfall,군략|loyal|inspire,수성|ambit|guard,기마군|loyal|pursuit,산악정예|ambit|ambush,방패보병|warm|iron,기마군|just|wardrum,외교|warm|virtue,공성|just|siegeAtk,병참|bold|logistics,군략|cool|discipline,수군검병|just|navy,장궁병|bold|archery,방패창병|cool|iron,수군정예|care|navy,외교|cool|virtue,수군|care|navy,병참|sly|logistics,공성|loyal|siegeAtk,공성장군|sly|siegeAtk,검보병|loyal|hero,장궁병|ambit|arrowrain,방패창병|warm|guard,군략|ambit|confuse,정찰|warm|rumor,축성|just|build,교역|bold|craft,수군장군|just|navy,성곽수비대|bold|siegeDef,공성장군|cool|siegeAtk,보병장군|care|wardrum,외교|cool|virtue,수군|care|navy,병참|sly|irrigate,군략|loyal|discipline,장창병|care|iron,창기병|sly|charge,단궁병|loyal|archery,철갑창기병|ambit|horse,병참|loyal|logistics,공성|ambit|siegeAtk,군략|warm|confuse,정찰|just|ambush,중갑병|warm|iron,쇠뇌병|just|arrowrain,산악정예|bold|ambush,수성장군|cool|siegeDef,수성|bold|guard,농정|cool|farm,축성|care|build,군략|sly|inspire,장창병|care|wardrum,철갑창기병|sly|pursuit,성곽수비대|loyal|guard,명사수|ambit|archery,외교|loyal|virtue,병참|ambit|logistics,수리|warm|irrigate,군략|just|discipline".split(',').map(x=>x.split('|'));
const proFem=p=>p%4>=2,proWit=p=>p%8>=4,proSet=(ci,wit,fem)=>[0,8,16].flatMap(b=>[0,1].map(i=>ci*24+b+(wit?4:0)+(fem?2:0)+i));
function proPath(p,b){const c=Math.floor(p/24),b0=(p%24)>>3,q=FACE_PRO[p],tail=`_${Object.keys(FACE_C)[c]}_${proWit(p)?'책사':'장군'}_${FACE_BAND[b]}_${proFem(p)?'여성':'남성'}_${q[0]}_${PERSONA[q[1]].n}`;return '32_장군_책사_초상/'+(b===b0?601+p:'연령별/'+(701+p*2+(b-(b>b0?1:0))))+tail;}
// 33_역사인물_고유초상: 이름(또는 처음 이름)이 맞는 사람만 쓴다. [첫 번호, 나라, 파일 속 이름] — 젊은·중년·말년 차례로 번호가 이어진다
const FACE_ONE={'유주자사 진':[901,'고구려','진'],'진':[901,'고구려','진'],'을파소':[904,'고구려','을파소'],'장수왕':[907,'고구려','장수왕'],'거련':[907,'고구려','장수왕'],'고거련':[907,'고구려','장수왕'],'무령왕':[910,'백제','무령왕'],'부여사마':[910,'백제','무령왕'],'무령왕비':[913,'백제','무령왕비'],'김유신':[916,'신라','김유신']};
const faceOnePath=(q,b)=>`33_역사인물_고유초상/${q[0]+b}_${q[1]}_${q[2]}_${['젊은','중년','말년'][b]}`;
// 이 사람만의 초상이 있는가. 무령왕의 본처는 무령왕비 그림
function faceOne(o,fem){const nm=o.historicalName||o.name;let q=FACE_ONE[nm]||FACE_ONE[o.name];if(q&&(q[0]===913)!==fem)q=null;if(!q&&fem&&faceQueen(o)){const k=typeof G!=='undefined'&&G&&G.nations&&G.nations[o.nation]&&kingOf(o.nation);if(k&&(k.historicalName||k.name)==='무령왕')q=FACE_ONE['무령왕비'];}return q||null;}
const FACE_KING={'고구려':'29','백제':'32','신라':'35'};
// 그림 1·2·3번을 고르는 무게. 남: 평민/무인·장군/귀족·문관·학자, 여: 평민/상인·장인/귀족
const FACE_W={m:{gen:[[.3,.5,.2],[.3,.5,.2],[.3,.5,.2]],wit:[[.25,.05,.7],[.25,.05,.7],[.2,.1,.7]],folk:[[.5,.35,.15],[.6,.15,.25],[.6,.2,.2]]},
  f:{gen:[[.35,.55,.1],[.25,.6,.15],[.3,.5,.2]],wit:[[.1,.25,.65],[0,.3,.7],[.1,.2,.7]],folk:[[.5,.35,.15],[.5,.35,.15],[.5,.35,.15]],wife:[[.2,.15,.65],[.2,.15,.65],[.2,.15,.65]]}};
const SPR_NATION=(()=>{const m={};for(const k in SPRITE_POOL)for(const id of SPRITE_POOL[k])m[id]=m[id]||k.split('_')[0];return m;})();
function faceCulture(o){const s=SPR_NATION[o.sprite];if(s in FACE_C)return s;const b=NATIONS[o.nation]?baseOf(o.nation):o.nation;if(b in FACE_C)return b;const t=NATIONS[b]&&NATIONS[b].tint;return t&&t[0] in FACE_C?t[0]:'백제';}
// 왕의 첩인가 (벼슬하는 인물)
function faceConsort(o){if(o.consort!=null)return !!o.consort;try{const k=typeof G!=='undefined'&&G&&G.officers&&o.id!=null&&o.nation?kingOf(o.nation):null;return !!(k&&k!==o&&(k.consorts||[]).some(w=>w.name===o.name||mateOff(w)===o));}catch(e){return false;}}
// 왕의 본처인가
function faceQueen(o){if(o.queen!=null)return !!o.queen;try{const k=typeof G!=='undefined'&&G&&G.officers&&o.id!=null&&o.nation?kingOf(o.nation):null;return !!(k&&k!==o&&k.spouse&&(k.spouse.name===o.name||mateOff(k.spouse)===o));}catch(e){return false;}}
// 이 얼굴이 인물의 성격·특기에 얼마나 어울리는가
function proWeight(o,p){const q=FACE_PRO[p];let w=1;try{if(personaOf(o)===q[1])w+=1.2;if((o.skills||[]).includes(q[2]))w+=.5;}catch(e){}return w;}
// 같은 나라의 또래·같은 일을 하는 사람끼리는 무게대로 번갈아 나눠 써서 같은 얼굴이 몰리지 않게 한다. 한 번 정한 자리는 o.fv에 남긴다 {b 나이대,i 그림,f 뒤집기}
function faceSeat(o,b,kind,fem,w){if(o.id==null||typeof OFF!=='function'||!G||OFF(o.id)!==o)return null;if(o.fv&&o.fv.b===b&&o.fv.k===kind)return o.fv;const cnt={},c=faceCulture(o),pro=kind==='gen2'||kind==='wit2'?proSet(FACE_C[c],kind==='wit2',fem):null;
  if(pro&&o.fv&&o.fv.k===kind&&o.fv.p!=null&&pro.includes(o.fv.p)){o.fv.b=b;return o.fv;}/* 나이가 들어도 같은 사람 */
  for(const p of G.officers)if(p!==o&&p.nation===o.nation&&p.fv&&p.fv.b===b&&isF(p)===fem&&faceCulture(p)===c&&(p.status==='active'||p.status==='captive')){const k=(p.fv.p!=null?'p'+p.fv.p:p.fv.i)+'/'+p.fv.f;cnt[k]=(cnt[k]||0)+1;}
  let best=null,h=nameHash((o.hn0||o.name)+'|자리');for(let i=0;i<3;i++)for(let f=0;f<2;f++){if(w[i]<=0)continue;const s=((cnt[i+'/'+f]||0)+.5+((h>>>(i*2+f)*3)%8)/40)/w[i];if(!best||s<best.s)best={s,i,f};}
  if(pro){best.s*=3;for(const p of pro)for(let f=0;f<2;f++){const s=((cnt['p'+p+'/'+f]||0)+.5+((h>>>((p%6)*2+f)*2)%8)/40)/proWeight(o,p);if(s<best.s)best={s,p,i:0,f};}if(best.p!=null)return o.fv={b,k:kind,p:best.p,f:best.f};}
  return o.fv={b,k:kind,i:best.i,f:best.f};}
function facePath(o){const c=faceCulture(o),ci=FACE_C[c],fem=isF(o),king=!!o.king||o.role==='왕',age=+o.age||35,b=age<36?0:age<60?1:2,h=nameHash((o.hn0||o.name)+'|얼굴'),x=(h%1000)/1000,D='28_여성_초상/',n=(ci+1)*10;
  // 새 게임 화면에서 직접 고른 얼굴 {c 나라풍 0~2, i 그림 0~2, f 뒤집기}: 나이가 들면 같은 자리의 중년·노년 그림으로
  // {p 32번 그림 0~71, f}: 직접 고른 장군·책사 얼굴
  if(o.face&&o.face.p!=null)return proPath((o.face.p&~2)|(fem?2:0),b);
  if(o.face){const q=o.face,cn=Object.keys(FACE_C)[q.c]||c;return (fem?D+'연령별/':'29_남성_초상/')+((fem?101:201)+q.c*9+b*3+q.i)+'_'+cn+'_'+FACE_BAND[b]+(fem?'여성':'남성')+'_0'+(q.i+1);}
  {const q=faceOne(o,fem);if(q)return faceOnePath(q,b);}
  const royal=q=>'30_왕실_초상/'+(301+ci*6+(q?3:0)+b)+'_'+c+(q?'_왕비_':'_왕_')+FACE_BAND[b];
  if(king)return fem?D+(n+1)+'_'+c+'_여왕':royal(false);if(fem&&faceQueen(o))return royal(true);if(fem&&b<2&&faceConsort(o))return D+(n+2)+'_'+c+'_왕비';
  const folk=o.status==='ronin'||!o.nation&&!o.wife||o.nation==='재야',wit=o.role==='책사',kind=o.wife?'wife':folk?'folk':wit?'wit':'gen';
  if(fem&&wit&&!folk&&(b===1||c==='백제'&&b===0&&age>=26)&&x<.1)return D+(n+3)+'_'+c+'_여성책사';
  let w=(FACE_W[fem?'f':'m'][kind]||FACE_W.m.gen)[b];if(!fem&&c==='백제'&&kind==='gen'&&b!==1)w=b?[.4,.5,.1]:[.4,.25,.35];/* 백제에는 젊은·노년 무인 그림이 없다 */
  const off=kind==='gen'&&o.role==='장군'||kind==='wit',q=faceSeat(o,b,off?kind+'2':kind,fem,w);if(q&&q.p!=null)return proPath(q.p,b);
  if(!q&&off){/* 아직 게임에 들어오지 않은 인물(고르는 화면): 성격·특기가 가장 맞는 얼굴 */const L=proSet(ci,kind==='wit',fem);return proPath(L.map((p,j)=>[p,proWeight(o,p)+((h>>>j*3)%8)/10]).sort((a,b)=>b[1]-a[1])[0][0],b);}
  let y=((h>>>10)%1000)/1000,i=0;while(i<2&&(y-=w[i])>=0)i++;if(q)i=q.i;const id=(fem?101:201)+ci*9+b*3+i;
  return (fem?D+'연령별/':'29_남성_초상/')+id+'_'+c+'_'+FACE_BAND[b]+(fem?'여성':'남성')+'_0'+(i+1);}
{const _ph=portraitHTML;portraitHTML=function(o,size=64){if(o&&o.anon)return `<span class="portrait anon" style="width:${size}px;height:${size}px;font-size:${Math.round(size*.55)}px">?</span>`;if(!o||!o.name)return _ph(o,size);let p=null;try{p=facePath(o);}catch(e){console.error(e);}
  if(!p)return _ph(o.king||o.role==='왕'?{...o,sprite:FACE_KING[faceCulture(o)]||o.sprite}:o,size).replace('class="portrait"','class="portrait royal"');
  const flip=p.startsWith('33_')?0:o.face?o.face.f:o.fv&&(o.fv.p!=null?p.startsWith('32_'):p.endsWith('_0'+(o.fv.i+1)))?o.fv.f:nameHash((o.hn0||o.name)+'|좌우')%2;return `<span class="portrait bust${o.king?' royal':''}" style="width:${size}px;height:${size}px"><img src="${encodeURI(ASSET+p+'.webp')}"${flip?' class="flip"':''} alt="" draggable="false"></span>`;};}
// 벼슬하지 않은 짝과 자란 아이의 얼굴 (그림이 어울리지 않는 어린아이는 이름 첫 글자로)
function mateFace(w,o,size){const x=mateOff(w);if(x)return portraitHTML(x,size);return portraitHTML({name:w.name,fem:!isF(o),age:mateAge(w,o),nation:o.nation,sprite:o.sprite,role:'짝',wife:!isF(o),queen:!!o.king&&w===o.spouse&&!isF(o),consort:!!o.king&&w!==o.spouse&&!isF(o)},size);}
function kinFace(key,size){const n=ftNode(key);if(!n)return '';if(n.o)return portraitHTML(n.o,size);if(n.w){const o=OFF(+n.spouses[0].slice(1));if(o)return mateFace(n.w,o,size);}
  if(n.c&&n.age>=16){const f=OFF(+n.father.slice(1));if(f)return portraitHTML({name:n.name,fem:!!n.c.fem,age:n.age,nation:f.nation,sprite:isF(f)===!!n.c.fem?f.sprite:null,role:'책사'},size);}
  return `<span class="ft-ini${n.w?' w':''}">${esc(n.name.slice(0,1))}</span>`;}
