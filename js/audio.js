'use strict';
// ============================================================
//  소리: 파일 없이 Web Audio로 합성하는 나라별 배경음악과 효과음
//  - 배경음악: 오음 음계(궁·상·각·치·우)로 즉석에서 가락을 짓는다
//    고구려 = 북과 나각(뿔나팔)의 굳센 장단 / 백제 = 가야금 같은 뜯는 소리의 부드러운 가락
//    신라 = 종과 편경 같은 맑은 울림 / 가야·그 밖 = 북과 뜯는 소리 / 전투 = 빠른 북과 나팔
//  - 효과음: 시설마다 (대장간 망치, 시장 웅성임·엽전, 사찰 목탁·종, 농경지 새소리, 병영 함성 …)
//    전투 (칼 부딪힘, 활시위, 투석기, 성벽 무너짐, 북, 나팔)
// ============================================================
const SND={ctx:null,master:null,music:null,sfx:null,noiseBuf:null,musicOn:true,sfxOn:true,track:null,timer:null,nextT:0,step:0,phrase:[],lastSfx:{}};
function sndInit(){
  if(SND.ctx)return SND.ctx;
  try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;SND.ctx=new A();}catch(e){return null;}
  const a=SND.ctx;SND.master=a.createGain();SND.master.gain.value=.8;SND.master.connect(a.destination);
  SND.music=a.createGain();SND.music.gain.value=.32;SND.music.connect(SND.master);
  SND.sfx=a.createGain();SND.sfx.gain.value=.7;SND.sfx.connect(SND.master);
  // 잔향 대신 짧은 메아리 (궁궐·사찰의 울림)
  const d=a.createDelay(1);d.delayTime.value=.23;const fb=a.createGain();fb.gain.value=.28;const wet=a.createGain();wet.gain.value=.35;
  SND.music.connect(d);d.connect(fb);fb.connect(d);d.connect(wet);wet.connect(SND.master);
  const len=a.sampleRate*1.5,buf=a.createBuffer(1,len,a.sampleRate),ch=buf.getChannelData(0);for(let i=0;i<len;i++)ch[i]=Math.random()*2-1;SND.noiseBuf=buf;
  try{const s=JSON.parse(localStorage.getItem('samguk-sound')||'{}');if(s.music===false)SND.musicOn=false;if(s.sfx===false)SND.sfxOn=false;}catch(e){}
  return a;
}
// 브라우저는 사용자가 한 번 눌러야 소리를 낸다
// 깨우기(resume)는 시간이 걸리므로, 깨어난 뒤에 기다리던 곡을 튼다
function sndWake(){const a=sndInit();if(!a)return;const go=()=>{if(SND.wantTrack&&!SND.track)musicPlay(SND.wantTrack);};
  if(a.state!=='running')a.resume().then(go,()=>{});else go();}
for(const ev of ['pointerdown','keydown','touchstart'])document.addEventListener(ev,sndWake,{capture:true});
function sndSave(){try{localStorage.setItem('samguk-sound',JSON.stringify({music:SND.musicOn,sfx:SND.sfxOn}));}catch(e){}}

// ---------- 소리 재료 ----------
function tone(t,freq,dur,{type='sine',vol=.2,attack=.005,glide=null,dest=null,detune=0,filter=null,q=1}={}){
  const a=SND.ctx;const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(detune)o.detune.value=detune;
  if(glide)o.frequency.exponentialRampToValueAtTime(Math.max(20,glide),t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  let node=o;if(filter){const f=a.createBiquadFilter();f.type=filter.type||'lowpass';f.frequency.value=filter.f;f.Q.value=filter.q||q;o.connect(f);node=f;}
  node.connect(g);g.connect(dest||SND.sfx);o.start(t);o.stop(t+dur+.05);return o;}
function noise(t,dur,{vol=.2,f=1000,type='bandpass',q=1,attack=.005,sweep=null,dest=null}={}){
  const a=SND.ctx;const s=a.createBufferSource();s.buffer=SND.noiseBuf;const fl=a.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);fl.Q.value=q;
  if(sweep)fl.frequency.exponentialRampToValueAtTime(sweep,t+dur);
  const g=a.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  s.connect(fl);fl.connect(g);g.connect(dest||SND.sfx);s.start(t,Math.random()*.5);s.stop(t+dur+.05);}
// 악기
const INST={
  drum:(t,v=1,d)=>{tone(t,110,.35,{vol:.5*v,glide:48,dest:d});noise(t,.12,{vol:.18*v,f:180,type:'lowpass',dest:d});},          // 큰북
  janggu:(t,v=1,d)=>{tone(t,190,.12,{vol:.25*v,glide:120,dest:d});noise(t,.05,{vol:.12*v,f:3000,type:'highpass',dest:d});},     // 장구
  pluck:(t,f,v=1,d)=>{tone(t,f,1.1,{type:'triangle',vol:.22*v,attack:.003,dest:d});tone(t,f*2,.35,{type:'sine',vol:.06*v,dest:d});tone(t+.02,f*.999,.9,{type:'triangle',vol:.06*v,dest:d,detune:-8});}, // 가야금
  flute:(t,f,dur,v=1,d)=>{tone(t,f,dur,{type:'sine',vol:.14*v,attack:.08,dest:d});noise(t,dur*.6,{vol:.015*v,f:f*2,q:8,attack:.06,dest:d});}, // 대금
  horn:(t,f,dur,v=1,d)=>{const o=tone(t,f,dur,{type:'sawtooth',vol:.1*v,attack:.06,dest:d,filter:{f:900,q:.8}});const l=SND.ctx.createOscillator(),lg=SND.ctx.createGain();l.frequency.value=5.5;lg.gain.value=f*.012;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+dur);}, // 나각·나발
  bell:(t,f,v=1,d)=>{for(const [m,vv,dd] of [[1,.22,3.2],[2.76,.08,1.6],[5.4,.04,.8],[.5,.1,3.8]])tone(t,f*m,dd,{vol:vv*v,attack:.002,dest:d});},  // 종·편종
  stone:(t,f,v=1,d)=>{tone(t,f,.9,{vol:.16*v,dest:d});tone(t,f*3.1,.25,{vol:.05*v,dest:d});},                                   // 편경
  drone:(t,f,dur,v=1,d)=>{tone(t,f,dur,{type:'sawtooth',vol:.035*v,attack:1,dest:d,filter:{f:400}});tone(t,f*1.5,dur,{type:'sine',vol:.03*v,attack:1.2,dest:d});}
};
// ---------- 배경음악 ----------
// 오음 음계 (헤르츠 비율): 궁 상 각 치 우
const PENTA={pyeong:[1,9/8,5/4,3/2,5/3],gyemyeon:[1,6/5,4/3,3/2,9/5]};
const TRACKS={
  '고구려':{bpm:96,root:146.8,scale:'pyeong',lead:'horn',beat:'drum',pat:[1,0,0,1,0,1,0,0],lead2:'flute',drone:true},
  '백제':{bpm:74,root:196,scale:'gyemyeon',lead:'pluck',beat:'janggu',pat:[1,0,0,0,1,0,1,0],lead2:'flute'},
  '신라':{bpm:66,root:174.6,scale:'pyeong',lead:'bell',beat:'janggu',pat:[1,0,0,0,0,0,1,0],lead2:'stone',drone:true},
  '가야':{bpm:84,root:164.8,scale:'gyemyeon',lead:'pluck',beat:'drum',pat:[1,0,1,0,1,0,0,1],lead2:'flute'},
  battle:{bpm:132,root:130.8,scale:'gyemyeon',lead:'horn',beat:'drum',pat:[1,0,1,1,1,0,1,1],lead2:'horn',drone:true},
  title:{bpm:60,root:196,scale:'pyeong',lead:'flute',beat:null,pat:[],lead2:'bell',drone:true,arp:[0,2,4,2]}
};
const trackOf=n=>TRACKS[n]||TRACKS[baseOf(n)]||TRACKS[NATIONS[n]&&NATIONS[n].tint?'가야':'신라'];
// 가락 짓기: 두 마디 동기를 만들고 되풀이·변주한다
function makePhrase(tr){const len=16,ph=[];let deg=0;
  for(let i=0;i<len;i++){if(i%2===1&&Math.random()<.55){ph.push(null);continue;}deg=clampN(deg+[-2,-1,-1,0,1,1,2][Math.floor(Math.random()*7)],-3,7);ph.push(deg);}
  ph[0]=0;ph[len-2]=null;ph[len-1]=0;return ph;}
const degFreq=(tr,deg)=>{const sc=PENTA[tr.scale];const o=Math.floor(deg/5),i=((deg%5)+5)%5;return tr.root*sc[i]*Math.pow(2,o);};
function musicPlay(key){
  SND.wantTrack=key;const a=sndInit();if(!a||!SND.musicOn)return;if(a.state!=='running'){a.resume().then(()=>{if(SND.wantTrack===key&&!SND.track&&a.state==='running')musicPlay(key);},()=>{});return;}
  if(SND.track===key)return;musicStop();SND.track=key;const tr=key==='battle'||key==='title'?TRACKS[key]:trackOf(key);SND.tr=tr;
  SND.phrase=makePhrase(tr);SND.phrase2=makePhrase(tr);SND.step=0;SND.nextT=a.currentTime+.15;
  // 곡이 바뀔 때 부드럽게 들어온다
  SND.music.gain.cancelScheduledValues(a.currentTime);SND.music.gain.setValueAtTime(0,a.currentTime);SND.music.gain.linearRampToValueAtTime(key==='battle'?.42:.45,a.currentTime+1.5);
  SND.timer=setInterval(musicTick,90);}
// 시작 화면: 시나리오를 고를 때는 시작 음악, 나라·인물을 고를 때는 고른 나라의 가락
function titleTrack(){const o=typeof UI!=='undefined'&&UI.opt||{};return (UI.titleStep||1)>1&&!o.wander&&!o.wb&&o.nation?o.nation:'title';}
function musicStop(){clearInterval(SND.timer);SND.timer=null;SND.track=null;}
function musicTick(){const a=SND.ctx;if(!a||!SND.tr)return;const tr=SND.tr,spb=60/tr.bpm/2;// 8분음표
  while(SND.nextT<a.currentTime+.4){const t=SND.nextT,s=SND.step,d=SND.music,bar=Math.floor(s/16);
    // 장단
    if(tr.beat&&tr.pat[s%8])INST[tr.beat](t,s%16===0?1.2:.8,d);
    if(tr.beat==='drum'&&s%16===12&&tr.bpm>100)INST.janggu(t,.8,d);
    // 지속음
    if(tr.drone&&s%32===0)INST.drone(t,tr.root/2,spb*32,1,d);
    // 받침 가락: 가야금이 낮게 받쳐 준다 (시작 화면)
    if(tr.arp&&s%2===0)INST.pluck(t,degFreq(tr,tr.arp[(s/2)%tr.arp.length])/2,s%8===0?.8:.5,d);
    // 가락: 네 마디마다 동기를 새로 짓고, 두 번째 가락은 응답처럼
    const ph=bar%4<2?SND.phrase:SND.phrase2;const deg=ph[s%16];
    if(deg!=null){const f=degFreq(tr,deg);const L=tr.lead;
      if(L==='horn')INST.horn(t,f,spb*1.8,1,d);else if(L==='flute')INST.flute(t,f,spb*2.2,1,d);else if(L==='bell')INST.bell(t,f,.9,d);else INST.pluck(t,f,1,d);}
    if(tr.lead2&&s%8===4&&Math.random()<.5){const f=degFreq(tr,ph[(s+4)%16]??2)*(tr.lead2==='stone'?2:1);if(tr.lead2==='flute')INST.flute(t,f*2,spb*3,.6,d);else if(tr.lead2==='stone')INST.stone(t,f,.7,d);else if(tr.lead2==='bell')INST.bell(t,f,.5,d);else INST.horn(t,f,spb*2,.5,d);}
    if(s%64===63){SND.phrase=Math.random()<.5?makePhrase(tr):SND.phrase;SND.phrase2=makePhrase(tr);}
    SND.step++;SND.nextT+=spb*(s%2===0?1.08:.92);// 살짝 늘어지는 장단
  }}
// ---------- 효과음 ----------
// 전장 바탕 소리: 싸움이 커질수록 커지는 웅성임과 아우성 (level 0~1, null이면 멈춤)
const AMB={src:null,gain:null,f:null};
function battleAmbience(level){const a=SND.ctx;
  const off=level==null||!a||a.state!=='running'||!SND.sfxOn||(typeof UI!=='undefined'&&UI.sound===false);
  if(off){if(AMB.src&&a){AMB.gain.gain.setTargetAtTime(0,a.currentTime,.3);const s=AMB.src;setTimeout(()=>{try{s.stop();}catch(e){}},1500);AMB.src=null;}return;}
  if(!AMB.src){const s=a.createBufferSource();s.buffer=SND.noiseBuf;s.loop=true;const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=500;f.Q.value=.7;
    const lp=a.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1600;const g=a.createGain();g.gain.value=0;s.connect(f);f.connect(lp);lp.connect(g);g.connect(SND.sfx);s.start();AMB.src=s;AMB.gain=g;AMB.f=f;}
  AMB.gain.gain.setTargetAtTime(.06+.34*level,a.currentTime,.6);AMB.f.frequency.setTargetAtTime(380+420*level,a.currentTime,.8);}
// 전투 중에는 효과음을 키우고 음악을 줄여 전장 소리가 앞에 오게 한다
function sndBattleMix(on){const a=SND.ctx;if(!a||!SND.sfx)return;SND.sfx.gain.setTargetAtTime(on?1.25:.7,a.currentTime,.4);if(SND.music)SND.music.gain.setTargetAtTime(on?.2:.32,a.currentTime,.6);}
function sfx(kind,opt={}){
  if(!SND.sfxOn||(typeof UI!=='undefined'&&UI.sound===false))return;const a=sndInit();if(!a||a.state==='suspended')return;
  const now=a.currentTime;const gap=opt.gap!=null?opt.gap:.06;if(SND.lastSfx[kind]&&now-SND.lastSfx[kind]<gap)return;SND.lastSfx[kind]=now;const t=now+.01;const v=opt.vol||1;
  const F=SFX[kind];if(F)try{F(t,v);}catch(e){}}
const SFX={
  // 시설
  smith:(t,v)=>{for(let i=0;i<3;i++){const tt=t+i*.32;noise(tt,.08,{vol:.3*v,f:2500,q:3});for(const f of [1250,2210,3330])tone(tt,f,.4,{vol:.05*v});}},                  // 망치 땅 땅 땅
  shop:(t,v)=>{noise(t,1.4,{vol:.06*v,f:600,q:.6,attack:.3});for(let i=0;i<4;i++){const tt=t+.2+Math.random()*1;tone(tt,2600+Math.random()*800,.12,{vol:.05*v});tone(tt+.03,3300,.08,{vol:.03*v});}}, // 웅성임과 엽전
  temple:(t,v)=>{for(let i=0;i<3;i++){const tt=t+i*.45;tone(tt,820,.09,{vol:.25*v,attack:.001,filter:{type:'bandpass',f:900,q:4}});noise(tt,.05,{vol:.12*v,f:1000,q:5});}INST.bell(t+1.5,98,1.3*v);}, // 목탁 셋, 범종
  farm:(t,v)=>{for(let i=0;i<5;i++){const tt=t+i*.18+Math.random()*.08,f=2800+Math.random()*1400;tone(tt,f,.09,{vol:.05*v,glide:f*1.4});tone(tt+.1,f*1.2,.07,{vol:.04*v,glide:f*.9});}noise(t,1.2,{vol:.02*v,f:4000,type:'highpass',attack:.4});}, // 새소리·바람
  barracks:(t,v)=>{noise(t,1,{vol:.18*v,f:500,q:.7,attack:.25,sweep:800});for(const f of [110,138,165])tone(t+.05,f,.9,{type:'sawtooth',vol:.04*v,attack:.2,filter:{f:700}});INST.drum(t,1,SND.sfx);INST.drum(t+.4,1,SND.sfx);}, // 함성과 북
  inn:(t,v)=>{noise(t,1.1,{vol:.05*v,f:700,q:.5,attack:.3});tone(t+.5,1900,.25,{vol:.07*v});tone(t+.53,2600,.2,{vol:.05*v});},                                        // 웅성임과 술잔
  granary:(t,v)=>{noise(t,.5,{vol:.1*v,f:300,q:2,sweep:200});noise(t+.5,.6,{vol:.08*v,f:2500,type:'highpass'});},                                                // 나무문 삐걱, 곡식 쏟음
  wall:(t,v)=>{noise(t,.4,{vol:.25*v,f:140,type:'lowpass'});tone(t,70,.4,{vol:.2*v,glide:40});},                                                                  // 돌 쌓는 쿵
  clinic:(t,v)=>{tone(t,660,1,{vol:.07*v});tone(t+.2,880,1,{vol:.05*v});noise(t,.6,{vol:.04*v,f:5000,type:'highpass'});},                                         // 약초 달그락
  armory:(t,v)=>{noise(t,.6,{vol:.1*v,f:350,q:3,sweep:250});SFX.smith(t+.4,v*.7);},
  port:(t,v)=>{noise(t,1.8,{vol:.12*v,f:500,type:'lowpass',attack:.7});tone(t+.6,1400,.3,{vol:.04*v,glide:1900});tone(t+1,1500,.25,{vol:.03*v,glide:1100});},       // 물결과 갈매기
  stable:(t,v)=>{for(let i=0;i<4;i++){const tt=t+i*.16;noise(tt,.05,{vol:.18*v,f:900,q:3});}tone(t+.7,700,.6,{type:'sawtooth',vol:.05*v,glide:420,filter:{f:1500}});}, // 말발굽과 히힝
  office:(t,v)=>{INST.bell(t,196,.7*v);},
  // 전투
  // 함성: 여러 목소리가 한꺼번에 "와아—" (톱니파에 목소리 대역 필터, 끝을 끌어올림)
  shout:(t,v)=>{for(let i=0;i<7;i++){const tt=t+Math.random()*.25,f=120+Math.random()*110;tone(tt,f,.9+Math.random()*.4,{type:'sawtooth',vol:.045*v,attack:.12,glide:f*(1.15+Math.random()*.25),filter:{type:'bandpass',f:650+Math.random()*450,q:2.5}});}
    noise(t,1.1,{vol:.12*v,f:750,q:.8,attack:.15});},
  // 비명: 한 사람이 쓰러지며 지르는 소리
  cry:(t,v)=>{const f=240+Math.random()*140;tone(t,f,.55,{type:'sawtooth',vol:.08*v,attack:.02,glide:f*.5,filter:{type:'bandpass',f:950,q:2.6}});tone(t,f*1.5,.4,{type:'sawtooth',vol:.03*v,glide:f*.7,filter:{type:'bandpass',f:1600,q:3}});},
  // 말발굽: 땅을 울리는 두두두
  hooves:(t,v)=>{for(let i=0;i<10;i++){const tt=t+i*.09+Math.random()*.03;noise(tt,.06,{vol:.22*v,f:260,type:'lowpass'});tone(tt,70+Math.random()*20,.07,{vol:.08*v});}},
  // 진군 북: 둥— 둥— 둥둥
  march:(t,v)=>{[0,.5,1,1.25].forEach((d,i)=>INST.drum(t+d,(i>1?.9:1.2)*v,SND.sfx));},
  // 징병: 북 두 번, 모여드는 발소리, '와!' 함성 / 훈련: 구령과 함께 칼·창이 맞부딪히는 소리 셋
  recruit:(t,v)=>{INST.drum(t,1.2,SND.sfx);INST.drum(t+.3,1.2,SND.sfx);for(let i=0;i<8;i++)noise(t+.5+i*.09,.05,{vol:.12*v,f:400,q:2});SFX.shout(t+1.2,.8*v);},
  drill:(t,v)=>{for(let i=0;i<3;i++){const tt=t+i*.35,f=200+i*15;tone(tt,f,.18,{type:'sawtooth',vol:.06*v,glide:f*1.3,filter:{type:'bandpass',f:900,q:3}});SFX.clash(tt+.15,v);noise(tt+.15,.1,{vol:.12*v,f:250,type:'lowpass'});}},
  // 행동 효과음
  ok:(t,v)=>{tone(t,880,.12,{vol:.08*v});tone(t+.08,1320,.18,{vol:.07*v});},                                                                                  // 잘 됐다 (딩동)
  fail:(t,v)=>{tone(t,330,.18,{type:'triangle',vol:.1*v,glide:250});tone(t+.15,247,.3,{type:'triangle',vol:.09*v,glide:180});},                               // 안 됐다 (뚜우)
  talk:(t,v)=>{for(let i=0;i<5;i++){const tt=t+i*.11,f=260+Math.random()*90;tone(tt,f,.09,{type:'sawtooth',vol:.03*v,glide:f*1.1,filter:{type:'bandpass',f:900,q:3}});}tone(t+.6,1050,.25,{vol:.05*v});}, // 두런두런 이야기
  gift:(t,v)=>{for(let i=0;i<4;i++)tone(t+i*.07,2400+i*300,.1,{vol:.05*v});INST.bell(t+.3,523,.5*v);},                                                     // 엽전 짤랑 + 종
  bestow:(t,v)=>{INST.drum(t,.8,SND.sfx);[0,4,7].forEach((d,i)=>tone(t+.15+i*.13,392*Math.pow(2,d/12),.35,{type:'triangle',vol:.08*v}));INST.bell(t+.6,784,.6*v);}, // 하사: 북 한 번과 올라가는 가락
  learn:(t,v)=>{[0,2,4,7,12].forEach((d,i)=>tone(t+i*.08,523*Math.pow(2,d/12),.3,{vol:.06*v}));},                                                          // 배움: 반짝이는 오름
  train:(t,v)=>{for(let i=0;i<3;i++){const tt=t+i*.22;noise(tt,.12,{vol:.18*v,f:1800,q:1.5,sweep:600});tone(tt+.08,90,.15,{vol:.15*v,glide:55});}},             // 수련: 휙휙 퍽
  plot:(t,v)=>{tone(t,147,.9,{type:'triangle',vol:.08*v,attack:.2});tone(t+.25,156,.8,{type:'triangle',vol:.06*v,attack:.2});noise(t,.6,{vol:.03*v,f:3000,type:'highpass',attack:.3});}, // 계략: 음산한 울림
  deal:(t,v)=>{INST.bell(t,392,.6*v);INST.bell(t+.35,523,.6*v);},                                                                                            // 외교: 종 두 번
  banquet:(t,v)=>{noise(t,1.6,{vol:.07*v,f:700,q:.5,attack:.3});[0,.25,.5,.62,.75].forEach((d,i)=>INST.janggu(t+d,i===0?1.2:.8,SND.sfx));[0,2,4,2,0].forEach((d,i)=>INST.flute(t+.2+i*.22,degFreq(TRACKS['신라'],d)*2,.3,.8,SND.sfx));tone(t+1.3,1900,.25,{vol:.06*v});tone(t+1.33,2600,.2,{vol:.05*v});}, // 장구 장단·피리·술잔
  clash:(t,v)=>{const r=Math.random();/* 칼·도끼가 방패·창대에 부딪히는 둔탁한 소리: 울리는 음 대신 짧은 타격 + 쿵 + 쇠 긁힘 */
    noise(t,.05,{vol:.4*v,f:1000+r*700,q:.9});tone(t,130+r*50,.09,{type:'triangle',vol:.17*v,glide:65});noise(t+.004,.08,{vol:.1*v,f:3300+r*1600,q:5});
    if(r<.3)noise(t+.01,.12,{vol:.05*v,f:5200,q:8,sweep:3800});},
  // 큰 함성: 수십 명이 한꺼번에 '와아아—' (목소리 열넷 + 낮은 울림, 끝을 끌어올림)
  warcry:(t,v)=>{for(let i=0;i<14;i++){const tt=t+Math.random()*.35,f=105+Math.random()*150,d=1.3+Math.random()*.7;tone(tt,f,d,{type:'sawtooth',vol:.05*v,attack:.18,glide:f*(1.2+Math.random()*.35),filter:{type:'bandpass',f:550+Math.random()*700,q:2.2}});}
    noise(t,1.8,{vol:.22*v,f:650,q:.7,attack:.25});noise(t,1.6,{vol:.14*v,f:180,type:'lowpass',attack:.3});},
  // 쓰러짐: '윽' 하는 짧은 소리와 몸이 땅에 부딪히는 둔탁한 소리
  fall:(t,v)=>{const f=150+Math.random()*90;tone(t,f,.22,{type:'sawtooth',vol:.07*v,attack:.01,glide:f*.6,filter:{type:'bandpass',f:700+Math.random()*300,q:2.5}});
    noise(t+.16,.14,{vol:.32*v,f:220,type:'lowpass'});tone(t+.16,85,.16,{vol:.22*v,glide:48});noise(t+.18,.08,{vol:.08*v,f:1400,q:1});},
  // 설전: 말의 결마다 다른 소리 — 이치는 부채 펴는 소리와 편경, 위세는 큰북과 나각, 감정은 가야금, 고르기는 대금
  deb_reason:(t,v)=>{for(let i=0;i<5;i++)noise(t+i*.018,.02,{vol:.09*v,f:2600+i*300,q:2});INST.stone(t+.1,660,.9*v);INST.stone(t+.24,990,.8*v);},
  deb_might:(t,v)=>{INST.drum(t,.95*v);INST.horn(t+.06,147,.55,1.1*v);INST.drum(t+.22,.55*v);},
  deb_heart:(t,v)=>{[523,440,392,330].forEach((f,i)=>INST.pluck(t+i*.11,f,(.75-.1*i)*v));},
  deb_calm:(t,v)=>{INST.flute(t,440,.5,.8*v);INST.flute(t+.35,523,.7,.8*v);},
  deb_back:(t,v)=>{INST.janggu(t,1.1*v);INST.janggu(t+.13,1.3*v);},                                                                                                 // 되받아침: 장구 두 번
  deb_crit:(t,v)=>{INST.bell(t+.05,123,1.1*v);INST.drum(t+.05,.7*v);},                                                                                              // 급소: 징
  // 맞음: 퍽 (방패·갑옷에 맞는 소리)
  hit:(t,v)=>{noise(t,.06,{vol:.28*v,f:900,q:1.2});tone(t,120,.08,{vol:.14*v,glide:70});},                                   // 칼 부딪힘
  /* 총·화포: 짧고 센 터짐 + 낮은 울림 */
  gun:(t,v)=>{noise(t,.05,{vol:.5*v,f:2400,q:.6});noise(t+.01,.22,{vol:.42*v,f:520,type:'lowpass'});tone(t,120,.2,{type:'triangle',vol:.3*v,glide:42});noise(t+.12,.5,{vol:.08*v,f:300,type:'lowpass'});},
  bow:(t,v)=>{tone(t,115,.09,{type:'triangle',vol:.13*v,glide:62});noise(t,.025,{vol:.12*v,f:1700,q:3});/* 시위 튕김 */noise(t+.04,.42,{vol:.12*v,f:2700,q:1.3,attack:.15,sweep:620});},/* 화살이 바람을 가르는 휙 */                                               // 활시위·화살 소리
  throw:(t,v)=>{tone(t,90,.3,{vol:.3*v,glide:50});noise(t+.05,.6,{vol:.1*v,f:600,q:1,sweep:250});},                                                               // 투석기
  crash:(t,v)=>{noise(t,1.2,{vol:.35*v,f:250,type:'lowpass'});tone(t,60,1,{vol:.25*v,glide:30});for(let i=0;i<5;i++)noise(t+.1+i*.12,.12,{vol:.1*v,f:900+i*200,q:2});}, // 성벽 무너짐
  horn:(t,v)=>{INST.horn(t,220,.9,1.3*v,SND.sfx);INST.horn(t+.9,330,1.2,1.3*v,SND.sfx);},                                                                         // 나발
  drum:(t,v)=>{for(let i=0;i<4;i++)INST.drum(t+i*.25,i===3?1.4*v:v,SND.sfx);},                                                                                    // 북
  gen:(t,v)=>{tone(t,150,.6,{type:'triangle',vol:.15*v,glide:90});noise(t,.3,{vol:.1*v,f:400});},
  win:(t,v)=>{[0,2,4,7].forEach((d,i)=>INST.horn(t+i*.22,degFreq(TRACKS['고구려'],d)*1.5,.5,1,SND.sfx));INST.drum(t,1.3,SND.sfx);},
  lose:(t,v)=>{[4,2,0,-1].forEach((d,i)=>INST.flute(t+i*.35,degFreq(TRACKS['백제'],d),.6,1.2,SND.sfx));},
  click:(t,v)=>{tone(t,1200,.04,{vol:.05*v});},
  // 달이 넘어감: 북 한 번, 책장 넘기는 소리, 큰 종이 두 번 울린다
  turn:(t,v)=>{INST.drum(t,1.2*v,SND.sfx);noise(t+.05,.35,{vol:.13*v,f:2600,q:.7,attack:.08,sweep:900});INST.bell(t+.12,196,1.2*v);INST.bell(t+.6,294,1*v);}
};
// 내정 시설 → 효과음
// 내정 명령마다 그 일에 맞는 소리
const CMD_SFX={develop:'farm',commerce:'shop',trade:'port',repair:'wall',rebuild:'wall',patrol:'wall',train:'drill',forge:'smith',research:'smith',relief:'granary',ceremony:'temple',heal:'clinic',search:'inn',engine:'armory',ship:'port',recruit:'recruit',tax:'office',court:'office'};
function actSfx(kind,opt){if(typeof sfx==='function')sfx(kind,Object.assign({gap:.25},opt||{}));}
const PLACE_SFX={office:'office',farm:'farm',shop:'shop',inn:'inn',smith:'smith',armory:'armory',granary:'granary',barracks:'barracks',wall:'wall',clinic:'clinic',temple:'temple',port:'port',stable:'stable'};
