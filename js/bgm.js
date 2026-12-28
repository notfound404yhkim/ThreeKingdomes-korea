/* ============================================================================
   배경음악: 35_삼국_BGM의 곡을 나라와 상황에 맞춰 튼다 (audio.js의 합성 음악은 곡 파일을 못 읽을 때만)
   - 상황: 시작 화면 · 전략 지도 · 군대가 움직일 때(출정) · 고을(내정) · 야전 · 공성전 · 물에서 싸움(해전) · 승리 · 패배
   - 삼국은 제 나라 곡과 공통곡을 번갈아, 그 밖의 나라는 공통곡에 땅이 가까운 나라의 곡을 섞어 튼다.
   - 화면을 옮겨도 지금 곡이 새 자리에도 어울리면 끊지 않는다. 바꿀 때는 겹치며 부드럽게 넘어간다.
   - 승리·패배 곡은 한 번만 나오고, 끝나면 그 자리의 곡으로 돌아간다.
   - 곡마다 크기가 달라 BGM_DB(평균 크기, dB)로 맞춘다. 파일로 바로 열어도 되도록 <audio>를 그대로 쓴다.
   ============================================================================ */
const BGM_DIR=ASSET+'35_삼국_BGM/MP3/';
const BGM_F={'고구려':{출정:'01_고구려_출정_북방의_군기',전투:'04_고구려_전투_요동의_격돌',내정:'07_고구려_내정_국내성의_새벽',공성전:'10_고구려_공성전_요동의_성문',해전:'13_고구려_해전_압록_물살을_가르며',승리:'16_고구려_승리_북방의_개선',패배:'19_고구려_패배_꺼져_가는_봉화'},
  '백제':{출정:'02_백제_출정_웅진의_나팔',전투:'05_백제_전투_백강의_파도',내정:'08_백제_내정_사비_정원의_바람',공성전:'11_백제_공성전_사비성의_방패',해전:'14_백제_해전_백강의_돛',승리:'17_백제_승리_백제의_개선가',패배:'20_백제_패배_안개_속_귀항'},
  '신라':{출정:'03_신라_출정_금성의_군기',전투:'06_신라_전투_고개의_혈전',내정:'09_신라_내정_금성의_등불',공성전:'12_신라_공성전_산성의_북소리',해전:'15_신라_해전_동해의_맞바람',승리:'18_신라_승리_금성에_울리는_종',패배:'21_신라_패배_빈_깃대'},
  '공통':{출정:'22_공통_출정_길_위의_깃발',전투:'23_공통_전투_들판을_가르는_북',내정:'24_공통_내정_장터의_아침',공성전:'25_공통_공성전_성벽_아래의_밤',해전:'26_공통_해전_물길_위의_군선',승리:'27_공통_승리_승전의_북',패배:'28_공통_패배_돌아오는_길'}};
const BGM_DB=[0,-29,-30,-23,-23,-25,-26,-23,-30,-30,-34,-31,-24,-27,-30,-21,-21,-20,-26,-29,-37,-36,-33,-28,-32,-35,-26,-29,-27];// 01~28번 곡
const BGM_GOAL=-28,BGM_FADE=1.6;// 맞출 크기(dB) · 겹쳐 넘어가는 시간(초)
const BG={cur:null,old:[],scene:null,list:[],i:0,once:null,pos:{},mul:1,bad:false,timer:null,wait:null};
const bgmVol=f=>Math.min(1,Math.pow(10,(BGM_GOAL-BGM_DB[+f.slice(0,2)])/20));
// 이 나라의 가락: 삼국은 제 것, 다른 나라는 도읍이 가까운 나라의 것을 빌린다
const bgmOwn=n=>{const b=n&&(BGM_F[n]?n:NATIONS[n]?baseOf(n):n);return b!=='공통'&&BGM_F[b]?b:null;};
function bgmKin(n){const own=bgmOwn(n);if(own)return own;const c=typeof G!=='undefined'&&G&&G.nations&&G.nations[n]&&capOf(n),p=c&&MAP_DEF.regions[c.id-1];if(!p)return null;return [['고구려',1540,1000],['백제',1665,1470],['신라',1960,1550]].map(([k,x,y])=>[k,Math.hypot(p.x-x,p.y-y)]).sort((a,b)=>a[1]-b[1])[0][0];}
const bgmSet=(n,kinds)=>{const o=bgmOwn(n),k=o||bgmKin(n),L=[];for(const s of kinds)L.push(o?BGM_F[o][s]:BGM_F['공통'][s]);for(const s of kinds)L.push(o?BGM_F['공통'][s]:k?BGM_F[k][s]:null);return L.filter(Boolean);};
// 지금 화면에 맞는 상황과 곡 차례
function bgmScene(key){
  if(key==='battle'&&typeof B!=='undefined'&&B&&B.spec){const s=B.spec,p=typeof G!=='undefined'&&G?G.player:null,n=[s.att.nation,s.def.nation].includes(p)?p:s.att.nation,wet=s.sea||s.region&&TERRAIN_INFO[s.region.terrain]&&TERRAIN_INFO[s.region.terrain].key==='river';
    const k=s.hunt||s.duelMode||s.npc?'들판':s.siege?'공성전':wet?'해전':'전투';if(k==='들판')return {id:'battle:들판',list:[BGM_F['공통'].전투,BGM_F['공통'].출정]};
    const L=bgmSet(n,[k]);if(k==='공성전'&&B.tod==='night')L.sort((a,b)=>b.startsWith('25')-a.startsWith('25'));/* 밤의 공성은 「성벽 아래의 밤」부터 */return {id:'battle:'+k+n,list:L};}
  const scr=typeof UI!=='undefined'&&UI.screen;
  if(key==='title'||!(typeof G!=='undefined'&&G)||scr==='title'){const o=UI.opt||{},n=(UI.titleStep||1)>1&&!o.wander&&!o.wb?o.nation:null,own=n&&bgmOwn(n);return own?{id:'title:'+own,list:[BGM_F[own].출정,BGM_F[own].내정]}:{id:'title',list:[BGM_F['공통'].출정,BGM_F['공통'].내정]};}
  const n=G.player,W=G.nations[n]&&G.nations[n].wander,on=!W&&(G.marches||[]).some(m=>m.nation===n||R(m.to)&&R(m.to).owner===n);
  if(scr==='region')return {id:'town:'+n,list:bgmSet(n,['내정'])};
  return on?{id:'march:'+n,list:bgmSet(n,['출정'])}:{id:'map:'+n,list:bgmSet(n,['출정','내정'])};}
function bgmTick(){const now=performance.now(),dt=Math.min(.2,(now-(BG.last||now))/1000);BG.last=now;
  const step=e=>{const d=(e.to-e.v),m=dt/(e.fade||BGM_FADE);e.v=Math.abs(d)<=m?e.to:e.v+Math.sign(d)*m;e.a.volume=clampN(e.v*e.g*BG.mul,0,1);};
  if(BG.cur)step(BG.cur);BG.old=BG.old.filter(e=>{step(e);if(e.v<=0){e.a.pause();e.a.removeAttribute('src');return false;}return true;});
  const c=BG.cur;if(c&&!c.once&&c.a.duration&&c.a.duration-c.a.currentTime<BGM_FADE)bgmNext();
  if(!BG.cur&&!BG.old.length){clearInterval(BG.timer);BG.timer=null;}}
function bgmStart(f,once){const a=new Audio();a.preload='auto';a.src=encodeURI(BGM_DIR+f+'.mp3');const e={a,f,g:bgmVol(f),v:0,to:1,once:!!once,fade:once?.35:BGM_FADE};a.volume=0;
  if(BG.cur){BG.cur.to=0;BG.cur.fade=once?.7:BGM_FADE;BG.old.push(BG.cur);}BG.cur=e;SND.track=SND.wantTrack||'title';
  a.onended=()=>{if(BG.cur!==e)return;if(e.once)bgmOnceEnd();else bgmNext();};a.onerror=()=>{if(BG.cur!==e||!a.getAttribute('src'))return;/* 곡 파일이 없으면 합성 음악으로 */BG.bad=true;bgmHalt();if(SND.wantTrack)musicPlay(SND.wantTrack);};
  const p=a.play();if(p)p.catch(x=>{if(BG.cur===e&&x&&x.name==='NotAllowedError'){/* 아직 누르기 전: 처음 누를 때 다시 튼다 */BG.cur=null;BG.scene=null;BG.once=null;SND.track=null;}});
  if(!BG.timer){BG.last=performance.now();BG.timer=setInterval(bgmTick,60);}}
function bgmNext(){if(!BG.list.length)return;BG.i=(BG.i+1)%BG.list.length;BG.pos[BG.scene]=BG.i;bgmStart(BG.list[BG.i]);}
function bgmGo(sc){clearTimeout(BG.wait);BG.wait=null;BG.scene=sc.id;BG.list=sc.list;const c=BG.cur,k=c&&!c.once?sc.list.indexOf(c.f):-1;if(k>=0){BG.i=k;return;}/* 새 자리에도 맞는 곡이면 이어서 */
  BG.i=sc.id.startsWith('battle')?0:(BG.pos[sc.id]||0)%sc.list.length;bgmStart(sc.list[BG.i]);}
function bgmHalt(){clearTimeout(BG.wait);BG.wait=null;for(const e of [BG.cur,...BG.old])if(e){e.a.onerror=e.a.onended=null;e.a.pause();e.a.removeAttribute('src');}BG.cur=null;BG.old=[];BG.once=null;BG.scene=null;SND.track=null;}
// 승리·패배 곡 한 번. 틀었으면 참 (거짓이면 부른 쪽이 예전 나발·피리 소리를 낸다)
function bgmOnce(kind,n){if(!SND.musicOn||BG.bad||!BG.cur&&!BG.timer)return false;const own=bgmOwn(n)||bgmKin(n),L=[BGM_F['공통'][kind]];if(own)L.push(BGM_F[own][kind],bgmOwn(n)?BGM_F[own][kind]:null);const f=pick(L.filter(Boolean));if(BG.once===kind)return true;clearTimeout(BG.wait);BG.wait=null;BG.once=kind;bgmStart(f,true);return true;}
function bgmOnceEnd(){BG.once=null;BG.scene=null;if(SND.wantTrack)bgmGo(bgmScene(SND.wantTrack));}
{const _mp=musicPlay,_ms=musicStop,_bm=sndBattleMix;
  musicPlay=function(key){if(BG.bad)return _mp(key);SND.wantTrack=key;sndInit();if(!SND.musicOn)return;const sc=bgmScene(key),fight=sc.id.startsWith('battle');if(BG.once&&!fight)return;if(BG.once)BG.once=null;if(sc.id===BG.scene&&BG.cur)return;
    // 지도와 고을을 오갈 때는 잠깐 기다려, 금세 돌아오면 바꾸지 않는다
    if(!BG.cur||fight||sc.list.includes(BG.cur.f)||(BG.scene||'').split(':')[0]==='battle'||sc.id.startsWith('title'))return bgmGo(sc);if(BG.wait)return;BG.wait=setTimeout(()=>{BG.wait=null;if(SND.wantTrack&&SND.musicOn&&!BG.once&&BG.cur)bgmGo(bgmScene(SND.wantTrack));},2500);};
  musicStop=function(){if(!BG.bad)bgmHalt();_ms();};
  sndBattleMix=function(on){BG.mul=on?.7:1;return _bm(on);};}
// 화면은 그대로인데 형편이 바뀐 때 (군대가 떠남·돌아옴)
setInterval(()=>{if(BG.cur&&!BG.once&&!BG.bad&&SND.musicOn&&SND.wantTrack&&SND.wantTrack!=='battle')musicPlay(SND.wantTrack);},4000);
if(SND.wantTrack){const k=SND.wantTrack;musicStop();musicPlay(k);}
