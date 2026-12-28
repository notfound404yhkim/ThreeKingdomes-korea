/* ==========================================================================
   마을 사람과 가축
   - 마을 그림에서 사람을 누르면 형편에 맞는 말을 하고 사람 소리가 난다. 가축을 누르면 울음소리가 난다
   - 하는 말: 인사 · 전쟁 · 민심 · 풍년과 흉년 · 재해 · 도둑 · 인재 소문. 급한 일일수록 자주 말한다
   ========================================================================== */
// ---------- 소리 ----------
Object.assign(SFX,{
  murmur:(t,v)=>{noise(t,1.1,{vol:.035*v,f:620,q:.6,attack:.3});for(let i=0;i<9;i++){const tt=t+Math.random()*.9,f=130+Math.random()*170;tone(tt,f,.1+Math.random()*.12,{type:'sawtooth',vol:.022*v,attack:.02,glide:f*(.88+Math.random()*.3),filter:{type:'bandpass',f:600+Math.random()*700,q:3}});}},
  sayMan:(t,v)=>{for(let i=0;i<5;i++){const f=120+Math.random()*45;tone(t+i*.12,f,.1,{type:'sawtooth',vol:.06*v,attack:.015,glide:f*(.9+Math.random()*.25),filter:{type:'bandpass',f:650+Math.random()*350,q:3}});}SFX.murmur(t+.1,.6*v);},
  sayWoman:(t,v)=>{for(let i=0;i<5;i++){const f=215+Math.random()*70;tone(t+i*.115,f,.1,{type:'sawtooth',vol:.05*v,attack:.015,glide:f*(.9+Math.random()*.3),filter:{type:'bandpass',f:950+Math.random()*450,q:3}});}SFX.murmur(t+.1,.6*v);},
  sayKid:(t,v)=>{for(let i=0;i<6;i++){const f=330+Math.random()*120;tone(t+i*.09,f,.08,{type:'sawtooth',vol:.045*v,attack:.01,glide:f*(1+Math.random()*.35),filter:{type:'bandpass',f:1400+Math.random()*500,q:3}});}},
  pig:(t,v)=>{for(const d of [0,.24,.5]){tone(t+d,150+Math.random()*30,.15,{type:'sawtooth',vol:.12*v,attack:.01,glide:105,filter:{type:'bandpass',f:520,q:2.5}});noise(t+d,.13,{vol:.12*v,f:430,q:3});}},
  piglet:(t,v)=>{for(const d of [0,.2,.38])tone(t+d,520+Math.random()*90,.14,{type:'sawtooth',vol:.06*v,attack:.01,glide:760,filter:{type:'bandpass',f:1500,q:2.5}});},
  cow:(t,v)=>{tone(t,118,.5,{type:'sawtooth',vol:.15*v,attack:.14,glide:158,filter:{type:'bandpass',f:460,q:1.8}});tone(t+.42,158,1,{type:'sawtooth',vol:.15*v,attack:.05,glide:98,filter:{type:'bandpass',f:560,q:1.6}});},
  calf:(t,v)=>{tone(t,235,.75,{type:'sawtooth',vol:.11*v,attack:.08,glide:190,filter:{type:'bandpass',f:850,q:1.8}});},
  horse:(t,v)=>{for(let i=0;i<9;i++){const f=1050-i*70;tone(t+i*.09,f,.1,{type:'sawtooth',vol:.075*v*(1-i*.06),attack:.01,glide:f*(i%2?1.12:.84),filter:{type:'bandpass',f:1650-i*70,q:1.6}});}noise(t+.9,.4,{vol:.09*v,f:480,q:1.2});},
  donkey:(t,v)=>{for(let i=0;i<3;i++){tone(t+i*.52,560,.2,{type:'sawtooth',vol:.09*v,attack:.02,glide:720,filter:{type:'bandpass',f:1200,q:2}});tone(t+i*.52+.23,235,.26,{type:'sawtooth',vol:.12*v,attack:.02,glide:180,filter:{type:'bandpass',f:620,q:2}});}},
  dog:(t,v)=>{for(const d of [0,.28]){tone(t+d,430,.13,{type:'sawtooth',vol:.17*v,attack:.006,glide:210,filter:{type:'bandpass',f:900,q:1.6}});noise(t+d,.09,{vol:.13*v,f:900,q:1.4});}},
  puppy:(t,v)=>{for(const d of [0,.2,.42])tone(t+d,820,.09,{type:'sawtooth',vol:.09*v,attack:.006,glide:520,filter:{type:'bandpass',f:1700,q:1.8}});},
  hen:(t,v)=>{for(const [d,f,l] of [[0,620,.08],[.16,640,.08],[.32,620,.08],[.5,700,.34]])tone(t+d,f,l,{type:'sawtooth',vol:.08*v,attack:.008,glide:f*(l>.2?1.5:.85),filter:{type:'bandpass',f:1500,q:2.6}});},
  chick:(t,v)=>{for(let i=0;i<5;i++)tone(t+i*.15+Math.random()*.03,3300+Math.random()*400,.07,{vol:.06*v,attack:.005,glide:4300});}
});
const ANI_SAY={127:['pig','꿀꿀!'],128:['pig','꿀꿀, 꿀!'],129:['cow','음머어—'],130:['horse','히히힝!'],131:['hen','꼬꼬댁, 꼬꼬!'],132:['chick','삐약삐약'],133:['dog','멍! 멍!'],134:['donkey','히이호, 히이호!'],135:['piglet','꾸잇, 꾸잇!'],136:['piglet','꿀… 꾸잇!'],137:['calf','음메—'],138:['horse','히잉!'],139:['puppy','왈왈!'],140:['donkey','히힝, 호!']};
const civWho=k=>{const n=+k.slice(3);return n>=99&&n<=101?'kid':[84,85,86,90,91,92,96,97,98].includes(n)?'w':'m';},civOld=k=>{const n=+k.slice(3);return n>=93&&n<=98;};
// 하는 일에 맞는 말
const CIV_JOB={82:['논에 물을 대고 오는 길입니다.','허리 펼 틈이 없네요.'],83:['가마에 불을 넣을 참이에요.'],84:['우물물이 참 시원해요.'],85:['베 한 필 짜는 데 며칠이 걸린답니다.'],86:['장터에 새 물건이 들어왔어요.'],87:['기둥 하나를 깎아도 정성이지요.'],88:['싸게 드릴 테니 구경하고 가세요!'],89:['오늘은 물고기가 제법 잡혔습니다.'],91:['국밥 한 그릇 드시고 가세요.'],92:['김을 매도 매도 끝이 없네요.'],94:['옛날이야기 하나 들려 드릴까?'],95:['이 바구니는 삼 년은 거뜬하다오.'],96:['떨이요, 떨이!'],98:['이 약초가 기침에 잘 듣는다오.'],102:['겨울 나려면 장작을 넉넉히 패야지요.'],103:['비켜 주세요, 짐이 무겁습니다!'],104:['낫질은 새벽에 해야 수월합니다.'],116:['쇠는 뜨거울 때 두드려야 합니다!']};
// 민심과 식량으로 갈리는 말. 둘이 겹치면 겹친 때의 말이 가장 자주 나온다 (eat = 이 고을이 한 달에 먹는 식량)
function townMood(r,m,eat,add){const bad=r.loyalty<45,good=r.loyalty>=70,mon=eat>0?(r.food||0)/eat:99,poor=mon<2.5,rich=mon>=12&&!r.calamity,dry=!r.calamity||r.calamity.k==='drought'||r.calamity.k==='locust',winter=m>=8||m<=2;
  if(bad){add(6,'요즘 관아 눈치만 보다가 숨도 못 쉬겠소. 이러다 난리 나겠어.','수군수군하는 소리 안 들리시오? 사람들 얼굴에 원망이 가득하오.','명색이 고을이라는데, 마음 둘 곳이 없소. 사또가 바뀌어야 하나…');if(r.order<60)add(4,'세금만 걷어가고 치안은 엉망이니, 밤길 다니기가 무섭구먼.');}
  if(good){add(4,'관아에서 신경을 써주니 시장 인심까지 확 살아났소.','아이들 웃음소리가 끊이지 않는 걸 보니, 태평성대가 따로 없구먼.','어디 가셔도 이 고을 칭찬뿐일 거요. 다들 얼굴이 환하오.');if(r.order>=60)add(2,'요즘은 대문 걸어 잠글 일도 없구먼. 이 고을 살기 참 좋소.');}
  if(rich&&!bad){add(4,'밥상에 고기 냄새가 진동하오. 이 고을에 오시길 잘했소.','남는 게 곡식이니 장터가 북적북적하오. 한 그릇 대접하고 싶구먼.');if(winter)add(3,'창고마다 곡식이 넘쳐나니 풍년이 따로 없구먼! 올겨울은 걱정이 없겠소.');}
  if(poor){add(5,'풀뿌리라도 캐러 나가야 할 판이오. 제발 구휼미 좀 풀어주시오.');if(dry)add(5,'가뭄이 들어서인지 죽 한 그릇 구경하기도 힘드오. 배고파 죽겠구먼…','밭은 갈라지고 창고는 텅 비었소. 이대로면 굶어 죽는 사람이 속출할 거요.');}
  if(bad&&poor)add(9,'배는 고프고 원망은 쌓이니, 곧 불씨가 튈 것 같소.');if(good&&poor)add(9,'모두가 허리띠를 졸라매고 있지만, 서로 돕는 덕분에 아직 버틸 만하오.');if(bad&&rich)add(9,'창고엔 곡식이 쌓여 있다는데, 정작 우리 입에 들어오는 건 없구먼.');}
// 이 고을의 형편에서 나올 말: [무게, 말, …]
function townLines(r,k){const N=G.nations[r.owner],me=meOf(),nm=r.displayName,L=[],add=(w,...s)=>L.push([w,s]),old=civOld(k),kid=civWho(k)==='kid',m=G.month,ss=MONTH_SEASON(m);
  const wars=G.log.filter(l=>l.kind!=='event'&&l.s.includes(nm)&&/함락|쳐들어|물리쳤|지켜|공격|전투|침공/.test(l.s)&&(G.year-+l.t.split('.')[0])*12+m-+l.t.split('.')[1]<=8).length,coming=G.marches.some(x=>x.to===r.id&&x.nation!==r.owner),fresh=r.conqTurn!=null&&G.turn-r.conqTurn<=6;
  if(kid)add(3,'안녕하세요!','같이 숨바꼭질할래요?','저도 커서 장군이 될 거예요!','아저씨 칼 진짜예요?');else add(3,...(old?['어이구, 귀한 분이 오셨구려.','허허, 날이 참 좋소.','젊은이, 밥은 먹었는가?']:['안녕하십니까!','어서 오십시오.','좋은 하루 되십시오.']));
  add(1,...({봄:['꽃이 피니 살 것 같네요.','씨 뿌릴 때라 바쁩니다.'],여름:['날이 푹푹 찌네요.','소나기라도 한줄기 왔으면…'],가을:['하늘이 참 높습니다.','곧 추워지겠지요.'],겨울:['손이 다 얼겠습니다.','군불 땔 나무가 넉넉해야 할 텐데요.']}[ss]||['안녕하십니까.']));
  if(CIV_JOB[k.slice(3)]&&!(ss==='겨울'&&['civ82','civ92','civ104'].includes(k)))add(3,...CIV_JOB[k.slice(3)]);
  if(coming)add(9,'적군이 온다던데 정말입니까?','성문을 닫는다니 어쩌면 좋아요…',kid?'무서워요. 엄마가 집에 있으래요.':'아이들부터 피신시켜야겠습니다.');
  if(wars>=2||r.damage>.25)add(7,'전쟁이 너무 자주 나서 힘들어요.','불탄 집을 언제 다 고칠꼬…',old?'내 평생 난리만 몇 번째인지 모르겠소.':'이제 제발 싸움이 그쳤으면 합니다.');else if(wars)add(4,'지난번 싸움에 옆집 아들이 돌아오지 못했어요.','싸움이 끝나 한시름 놓았습니다.');
  if(fresh)add(5,'나라가 바뀌었다는데 세금은 그대로인가요?','새 주인은 어떤 분이신지…');
  if(r.loyalty<25)add(9,'이대로는 못 살겠소!','관청은 우리 사정을 알기나 합니까?','다들 들고일어나자고 수군댑니다.');else if(r.loyalty<45)add(6,'요즘 살기가 팍팍합니다.','윗분들은 백성 생각은 안 하시나 봐요.','한숨만 나오네요.');else if(r.loyalty>=80)add(4,'요즘처럼 살기 좋은 때가 없습니다.',`${nm}에 살길 잘했지요.`,'나리 덕분에 발 뻗고 잡니다.');
  if((N.tax||1)>1.05&&!isWander())add(4,'세금이 너무 무겁습니다.','거둬 가고 나면 남는 게 없어요.');
  if(r.calamity){const c=r.calamity.k;add(9,...({locust:['메뚜기가 들판을 다 갉아먹었어요!','하늘이 새까맣게 덮였다니까요.'],drought:['논바닥이 쩍쩍 갈라졌습니다.','비가 와야 할 텐데…'],flood:['물이 불어 세간이 다 떠내려갔어요.','둑이 터질 줄 누가 알았겠습니까.'],quake:['땅이 흔들려 혼이 다 나갔습니다.','담이 무너져 밤새 떨었어요.'],plague:['열병이 돈답니다. 가까이 오지 마세요.','약이 모자라요. 도와주십시오.']}[c]||['큰일입니다.']));}
  if((ss==='가을'||m===8)&&!r.calamity){if((r.harvestMod||0)<-.1)add(6,'올해는 흉년이라 겨울이 걱정입니다.','쭉정이만 가득하네요.');else if(r.agri>=45)add(6,'올해는 풍년이네요!','곳간이 가득 차겠습니다.','햅쌀로 떡을 해야겠어요.');}
  const eat=popFood(r)+eatOf(r);if(eat>0&&(r.food||0)<eat*2)add(6,'곡식 창고가 비어 간다는 소문이 있어요.','끼니를 거르는 집이 늘었습니다.');
  {const S=scarNow(r);if(S&&S.war&&S.war.s>.25)add(S.war.age<=2?10:6,...(kid?S.war.fell||S.war.broke?['우리 집이 타 버렸어요…','불이 무서워요.']:['밖에서 쿵쿵 소리가 나서 무서웠어요.']:!(S.war.fell||S.war.broke)?['적을 물리치긴 했는데 고을 꼴이 말이 아닙니다.','담벼락에 박힌 화살이나 뽑고 있소.','군사들 덕에 목숨은 건졌습니다.']:['집이 다 타 버렸습니다. 어디서 자야 할지…','무너진 담부터 다시 쌓아야겠습니다.','건질 만한 살림이라도 있나 뒤지는 중이오.']));if(S&&S.raid&&S.raid.s>.2&&S.raid.win!==false)add(S.raid.age<=2?10:6,...(kid?['나쁜 아저씨들이 우리 송아지를 끌고 갔어요.']:S.raid.fire?['곡물창고에 불이 났을 때는 하늘이 무너지는 줄 알았습니다.']:['곳간을 다 털렸습니다. 겨울을 어떻게 날지…','그놈들이 소까지 끌고 갔어요!','밤마다 또 올까 봐 잠을 못 잡니다.']));}
  if(!kid)townMood(r,m,eat,add);
  if(r.order<40)add(6,'밤에는 도둑이 무서워 못 나갑니다.','어젯밤에도 닭을 도둑맞았어요.');else if(r.order>=85)add(2,'문을 열어 놓고 자도 될 만큼 조용합니다.');
  if(r.comm>=60)add(2,'장터가 날로 붐빕니다.','먼 데서 온 장사꾼도 많아요.');
  // 인재 소문: 이 고을에 있으면 자주, 이웃 고을이면 가끔
  const R0=G.ronin.filter(p=>!p.found&&p.location===r.id),near=G.ronin.filter(p=>!p.found&&neighborsOf(r.id).includes(p.location)&&R(p.location).owner===r.owner),tell=p=>{const s=p.stats||{},t=['war','int','lead','pol','cha'].sort((a,b)=>(s[b]||0)-(s[a]||0))[0];return ({war:'힘이 장사인 젊은이',int:'모르는 게 없다는 선비',lead:'사람을 잘 이끄는 무사',pol:'셈이 밝고 일 처리가 야무진 사람',cha:'누구나 따르는 덕 있는 사람'})[t];};
  if(R0.length){const p=pick(R0);const w=tell(p);add(6,`이 고을에 ${cJo(w,'이','가')} 숨어 지낸답니다.`,`주막에서 ${cJo(w,'을','를')} 봤다는 말이 있어요.`);
    if(!kid)add(7,`소문 들으셨소? 이 고을에는 ${cJo(p.name,'이라는','라는')} 인재가 숨어 있다더군.`,`큰일 치를 그릇을 찾으신다면, ${cJo(p.name,'을','를')} 눈여겨보시오. 이 바닥에선 꽤 이름이 나 있소.`,`어제 주막에서 술 한잔 걸친 ${cJo(p.name,'이','가')} 그러던데… 꽤 범상치 않은 사람이오.`);}
  if(near.length){const p=pick(near);add(3,`${R(p.location).displayName}에 ${cJo(tell(p),'이','가')} 있는 것 같더라고요.`);}
  if(me&&me.location===r.id&&(me.fame||0)>=40)add(3,`혹시 ${me.name} 나리 아니십니까?`,`${me.name} 나리 이야기를 많이 들었습니다!`);
  return L;}
const GUARD_SAY=r=>[...(G.marches.some(x=>x.to===r.id&&x.nation!==r.owner)?['적이 온다! 모두 제자리를 지켜라!','한 발짝도 물러서지 않겠습니다.']:['이상 없습니다!','성문은 저희가 지키겠습니다.']),...(r.train<40?['훈련이 부족해 걱정입니다.']:r.train>=75?['언제든 싸울 준비가 되어 있습니다!']:[]),...((r.food||0)<eatOf(r)*2?['군량이 넉넉지 않습니다…']:[])];

// ---------- 누르기 ----------
const townActors=()=>CV.city?cityFrame(CV.city,CV.t).filter(t=>t.kind==='actor'&&t.ref):[];
function townActorAt(p){if(!CV.city||!p)return null;return townActors().filter(t=>Math.abs(t.x-p.x)<t.size*.27&&p.y>t.y-t.size*.8&&p.y<t.y+t.size*.08).sort((a,b)=>b.y-a.y)[0]||townNear(p);}
// 그림이 작으니 건물이 없는 곳에서는 조금 빗나가도 가장 가까운 이를 잡는다
function townNear(p){if(facilityAt(p))return null;const lim=20*(CV.V&&CV.V.dpr||1)/(CV.V&&CV.V.s||1);let b=null,bd=lim;for(const t of townActors()){const d=Math.hypot(t.x-p.x,(t.y-t.size*.38-p.y)*.8);if(d<bd){bd=d;b=t;}}return b;}
function townTalk(a){const r=R(CV.rid);if(!r)return;let text='',snd='click';if(a.key.startsWith('animal')){const s=ANI_SAY[a.key.slice(6)]||['dog','…'];snd=s[0];text=s[1];}
  else if(a.key.startsWith('guard')){text=pick(GUARD_SAY(r));snd='sayMan';}
  else{const L=townLines(r,a.key),last=CV.say&&CV.say.text;let x=Math.random()*L.reduce((s,q)=>s+q[0],0),q=L[0];for(const y of L){x-=y[0];if(x<=0){q=y;break;}}text=pick(q[1]);if(text===last)text=pick(pick(L)[1]);snd=({kid:'sayKid',w:'sayWoman',m:'sayMan'})[civWho(a.key)];}
  CV.say={ref:a.ref,key:a.key,text,at:CV.t,for:a.key.startsWith('animal')?1.8:Math.max(3,text.length*.16)};sfx(snd,{gap:.15});}
// 말풍선: 말하는 이를 따라다닌다
function townBubble(){const S=CV.say;if(!S||!CV.V||!CV.V.b)return;const age=CV.t-S.at;if(age>S.for){CV.say=null;return;}const a=townActors().find(t=>t.ref===S.ref);if(!a){CV.say=null;return;}
  const V=CV.V,ctx=CV.ctx,q=V.dpr*Math.max(1,Math.min(1.35,innerHeight/900)),X=(a.x-V.b.x)*V.s+V.ox,Y=(a.y-a.size*.84-V.b.y)*V.s+V.oy;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=Math.min(1,age*6,(S.for-age)*3);ctx.font=`600 ${16*q}px "Malgun Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
  const max=270*q,W=[];let ln='';for(const w of S.text.split(' ')){const t=ln?ln+' '+w:w;if(ctx.measureText(t).width>max&&ln){W.push(ln);ln=w;}else ln=t;}W.push(ln);const w=Math.max(...W.map(t=>ctx.measureText(t).width))+24*q,h=W.length*22*q+14*q,cw=CV.cv.width,x=Math.max(6,Math.min(cw-w-6,X-w/2)),up=Y-h-12*q>4,y=up?Y-h-12*q:Y+a.size*V.s*.9+10*q;
  ctx.fillStyle='#fffaf0';ctx.strokeStyle='#5a3d22';ctx.lineWidth=2*q;ctx.beginPath();ctx.roundRect(x,y,w,h,9*q);ctx.fill();ctx.stroke();const tx=Math.max(x+14*q,Math.min(x+w-14*q,X)),by=up?y+h:y,d=up?1:-1;ctx.beginPath();ctx.moveTo(tx-7*q,by-d*1.5*q);ctx.lineTo(tx,by+d*10*q);ctx.lineTo(tx+7*q,by-d*1.5*q);ctx.fill();ctx.beginPath();ctx.moveTo(tx-7*q,by);ctx.lineTo(tx,by+d*10*q);ctx.lineTo(tx+7*q,by);ctx.stroke();
  ctx.fillStyle='#2a1c10';W.forEach((t,i)=>ctx.fillText(t,x+w/2,y+7*q+22*q*(i+.5)));ctx.restore();}
// 마을을 보고 있으면 이따금 멀리서 웅성이는 소리
{const _cr=cityRender;let next=6;cityRender=function(dt){_cr.apply(this,arguments);if(!CV.city)return;try{townBubble();}catch(e){CV.say=null;console.error(e);}
  if(UI.screen==='region'&&!UI.place&&$('modal').hidden&&CV.city.agents.length>=6&&(next-=dt)<0){next=9+Math.random()*8;sfx('murmur',{vol:Math.min(.8,.25+CV.city.agents.length/60)});}};}
{const _cs=citySet;citySet=function(){CV.say=null;return _cs.apply(this,arguments);};}
