/* ==========================================================================
   전장의 낮밤 · 바람과 불 · 겨울 사기 (날씨 자체는 battle.js pickWeather)
   - 낮밤: 약탈·도적의 습격은 거의 밤, 그 밖의 싸움은 거의 낮. 오래 끌면 낮은 저물고 밤은 샌다
   - 밤: 활 사거리 −15%, 화살이 더 빗나간다. 밤 기습을 당한 쪽은 처음 사기 −6
   - 바람: 불화살의 불이 잘 붙고 오래 타며 바람 부는 쪽으로 번진다. 화계도 더 크다
   - 비·눈: 화계와 불화살을 쓸 수 없다
   - 겨울: 떨어지는 사기가 25% 더 크다
   ========================================================================== */
const WINTER_MO=.25,NIGHT_RNG=.85;
const isRaider=n=>n==='도적떼'||n==='맹수'||!!(typeof G!=='undefined'&&G&&G.nations&&G.nations[n]&&G.nations[n].raider);
const isNightRaid=s=>!!(s.raidMode||isRaider(s.att.nation));
function pickTod(s){if(s.duelMode||s.hunt)return 'day';if(s.tod)return s.tod;const x=Math.random();return isNightRaid(s)?(x<.85?'night':x<.95?'dusk':'day'):x<.88?'day':x<.95?'dusk':'night';}
// 얼마나 어두운가 0~1. 싸움이 길어지면 낮은 저물고 밤은 새벽이 된다
function skyDark(){if(!B||!B.tod)return 0;const r=clampN((B.phase==='fight'?B.time:0)/battleLimit(),0,1);if(B.spec.duelMode||B.spec.hunt)return 0;return B.tod==='day'?clampN((r-.7)/.3,0,1)*.45:B.tod==='dusk'?.38+clampN(r/.5,0,1)*.47:.85-clampN((r-.75)/.25,0,1)*.5;}
const isNight=()=>skyDark()>=.6;
const skyRng=()=>(B.weather.wet?.9:1)*(isNight()?NIGHT_RNG:1);
const windy=()=>B.weather.id==='wind';
const wetWhy=()=>`${B.weather.id==='snow'?'눈이':'비가'} 와서 불이 붙지 않습니다`;
const fireP=p=>windy()?Math.min(.9,p*1.9):p;
const isWinter=()=>MONTH_SEASON(battleMonth(B.spec))==='겨울'&&!B.spec.hunt&&!B.spec.duelMode;
// 겨울: 이번에 떨어진 사기에 얼마를 더 얹는다 (분대마다 매 순간)
function winterMorale(q){if(!B.winter||q.machine)return;if(q.moP!=null&&q.morale<q.moP&&q.morale<(q.base||70))q.morale=Math.max(0,q.morale-(q.moP-q.morale)*WINTER_MO);q.moP=q.morale;}
// 바람: 불이 오래 타고 바람 부는 쪽으로 옮겨붙는다
{const _uf=updFires;updFires=function(dt){_uf.apply(this,arguments);if(!windy())return;const w=B.weather,L=Math.hypot(w.wx,w.wy)||1,add=[];for(const f of B.fires){if(!f.wd){f.wd=1;f.dur*=1.35;}
  if((f.gen||0)<3&&!f.sp&&f.t>1&&B.fires.length+add.length<90&&Math.random()<dt*.45){f.sp=1;const d=rnd(.8,1.5)*f.r,x=f.x+w.wx/L*d+rnd(-12,12),y=f.y+w.wy/L*d+rnd(-12,12);if(y>B.yMin&&y<B.yMax&&!inWaterZone(x,y))add.push({x,y,t:0,dur:rnd(4,6),r:f.r*.92,pow:f.pow?f.pow*.8:undefined,gen:(f.gen||0)+1});}}B.fires.push(...add);};}
{const _sf=startFight;startFight=function(){const was=B.phase,r=_sf.apply(this,arguments);if(was==='deploy'&&B.phase==='fight'&&B.tod==='night'&&isNightRaid(B.spec)){for(const q of B.squads)if(q.side===1&&!q.machine)q.morale=Math.max(20,q.morale-6);addText(BW/2,BH*.3,'🌙 밤을 틈탄 습격!','#e6e2ff','#2a2350',2.6);}return r;};}

// ---------- 알려 주기 ----------
const skyName=()=>{const d=skyDark();return d>=.6?'🌙 밤':d>=.25?(B.tod==='night'?'🌅 새벽':'🌆 저녁'):'☀ 낮';};
function skyFx(){const L=[];if(isNight())L.push('밤: 활 사거리 −15%, 화살이 더 빗나감');if(windy())L.push('바람: 불이 잘 붙고 바람 부는 쪽으로 번짐');if(B.weather.wet)L.push(`${B.weather.name}: 화계·불화살을 쓸 수 없음, 걸음과 사거리 −10%`);if(B.winter)L.push('겨울: 사기가 더 쉽게 떨어짐');return L;}
function skyHud(wind){const f=skyFx();return `<span class="bt-sky" title="${esc(f.join('\n')||'날씨와 시각에 따른 효과가 없습니다')}">${skyName()} · ${MONTH_SEASON(battleMonth(B.spec))} · ${B.weather.name}${wind}</span>`;}
function skyIntro(){const L=skyFx();if(L.length&&!B.spec.duelMode)toast(L.join('  /  '),5200);}

// ---------- 어둠 ----------
const SKY_C=document.createElement('canvas');
function drawNight(ctx,V){const d=skyDark();if(d<.04)return;const k=4,w=Math.ceil(BV.w/k),h=Math.ceil(BV.h/k);if(SKY_C.width!==w||SKY_C.height!==h){SKY_C.width=w;SKY_C.height=h;}
  const c=SKY_C.getContext('2d');c.globalCompositeOperation='source-over';c.clearRect(0,0,w,h);c.fillStyle=`rgba(9,14,42,${(d*.68).toFixed(3)})`;c.fillRect(0,0,w,h);c.globalCompositeOperation='destination-out';
  const hole=(x,y,r,a)=>{const X=(x-V.x0)*V.s/k,Y=(y-V.y0)*V.s/k,Rr=r*V.s/k;if(X<-Rr||Y<-Rr||X>w+Rr||Y>h+Rr)return;const g=c.createRadialGradient(X,Y,0,X,Y,Rr);g.addColorStop(0,`rgba(0,0,0,${a})`);g.addColorStop(.45,`rgba(0,0,0,${a*.6})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(X-Rr,Y-Rr,Rr*2,Rr*2);};
  // 분대마다 든 횃불, 불, 불화살, 불붙은 것이 둘레를 밝힌다
  for(const q of B.squads){const p=squadCenter(q);if(p.n)hole(p.x,p.y,190,.6);}for(const f of B.fires)hole(f.x,f.y,170,.8);for(const a of B.arrows)if(a.fire)hole(a.x,a.y-a.z,60,.6);for(const u of B.units)if(u.burnT>0&&!u.dead)hole(u.x,u.y-20,110,.7);
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(SKY_C,0,0,BV.w,BV.h);ctx.globalCompositeOperation='lighter';
  for(const f of B.fires.slice(0,50)){const X=(f.x-V.x0)*V.s,Y=(f.y-V.y0)*V.s,Rr=120*V.s;if(X<-Rr||Y<-Rr||X>BV.w+Rr||Y>BV.h+Rr)continue;const g=ctx.createRadialGradient(X,Y,0,X,Y,Rr);g.addColorStop(0,`rgba(255,140,50,${(.16*d).toFixed(3)})`);g.addColorStop(1,'rgba(255,120,40,0)');ctx.fillStyle=g;ctx.fillRect(X-Rr,Y-Rr,Rr*2,Rr*2);}ctx.restore();}
