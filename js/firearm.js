'use strict';
// ============================================================
//  화약과 조선 시대의 병과 (data.js·lateage3.js 다음, ui.js 앞에 부른다)
//  고려 말~조선: 총통군·편전 사수·팽배수·화차 / 임진왜란 뒤: 조총 포수·살수·편곤 기병
//  UT[k].nat(나라) → 그 나라가 쓰던 병과인가, UT[k].gun → 화약 무기 (전투 규칙은 아래)
// ============================================================
const FA_SET={jp:['일본','왜','왜구','대마도'],nomad:['여진','해서여진','건주여진','동진','금','요','거란','몽골','북원','돌궐','선비','말갈','읍루'],ming:['청','러시아','열강 공관','명','원','송','홍건적','당나라','후량','진']};
/* 나라 갈래: jp 일본 · nomad 북방 · ming 중원 · kr 나머지 (새로 선 나라는 우리 땅의 나라로 본다) */
function faKin(n){const L=[n,NATIONS[n]&&NATIONS[n].base,baseOf(n)];for(const k in FA_SET)if(L.some(x=>FA_SET[k].includes(x)))return k;return 'kr';}
const faIs=(...ks)=>n=>ks.includes(faKin(n));

/* ---------- 병사 그림 ---------- */
for(const [id,name] of [['j1','조선_조총포수'],['j2','일본_조총병'],['j3','조선_총통군'],['j4','조선_팽배수'],['j5','조선_살수'],['j6','조선_편곤기병'],['j7','조선_편전사수']])SPRITE[id]={id,name,nation:'',role:'병사'};

/* ---------- 병과 ---------- */
Object.assign(UT,{
  tong:     {name:'총통군',cls:'archer',hp:9,atk:1.8,def:1.6,spd:47,reach:28,cd:1.2,range:300,rcd:4.8,adm:2.5,vel:900,pierce:true,gun:true,shots:3,cost:170,power:1.2,spr:['j3'],nat:faIs('kr','ming'),
    note:'구리 총통에 화약을 다져 여러 발을 한꺼번에 쏜다. 가까울수록 무섭고, 비가 오면 불이 잘 붙지 않는다.'},
  jochong:  {name:'조총 포수',cls:'archer',hp:9,atk:1.7,def:1.4,spd:49,reach:28,cd:1.2,range:500,rcd:4.6,adm:7.4,vel:1250,pierce:true,gun:true,cost:200,power:1.5,spr:n=>faKin(n)==='jp'?['j2']:['j1'],nat:faIs('kr','ming','jp'),
    note:'날아가는 새도 맞힌다는 조총. 갑옷을 꿰뚫고 말을 놀라게 하지만, 다시 재는 데 오래 걸리고 비에 약하다.'},
  pyeon:    {name:'편전 사수',cls:'archer',hp:8,atk:1.7,def:1.1,spd:51,reach:26,cd:1.2,range:610,rcd:2.7,adm:2.9,vel:640,pierce:true,cost:170,power:1.22,spr:['j7'],nat:faIs('kr'),
    note:'대나무 통에 짧은 화살을 메겨 쏘는 편전. 멀리 날고 깊이 박힌다.'},
  paeng:    {name:'팽배수',cls:'shield',hp:14,atk:2.6,def:3.6,spd:47,reach:30,cd:1.05,block:.8,cost:140,power:1.22,spr:['j4'],nat:faIs('kr','ming'),
    note:'나찰 얼굴을 그린 긴 방패와 환도를 들고 맨 앞줄에 서서 화살을 막는다.'},
  salsu:    {name:'살수',cls:'spear',hp:11,atk:3.2,def:2.6,spd:51,reach:44,cd:1.05,vsCav:2.4,cost:135,power:1.25,spr:['j5'],nat:faIs('kr','ming'),
    note:'세 갈래 당파와 긴 창으로 왜검에 맞서도록 익힌 군사. 포수·사수와 함께 삼수병을 이룬다.'},
  pyeongon: {name:'편곤 기병',cls:'cav',hp:17,atk:4.2,def:2.8,spd:115,reach:36,cd:1.05,charge:2.7,cost:285,power:1.95,spr:['j6'],nat:faIs('kr'),
    note:'도리깨처럼 휘두르는 편곤으로 투구 위를 내리치는 기병.'}
});

/* ---------- 병기: 화차 ---------- */
GEAR.hwacha={name:'화차',kind:'engine',img:'03_병기/j_화차_대기.webp',cost:300,hp:110,def:3,spd:27,range:640,rcd:9,size:104,armor:.4,burn:3,power:190,
  desc:'수레 위에 신기전을 빼곡히 꽂아 한꺼번에 쏘아 올린다. 들판에 모여 선 적에게 무섭고, 비가 오면 더디다.'};
ENGINE_KEYS.splice(2,0,'hwacha');

/* ---------- 연구 ---------- */
Object.assign(TECHS.t_powder,{units:['tong'],desc:'염초를 구워 화약을 만든다 — 총통군, 활·쇠뇌·총 피해 +12%, 투석기·연노·화차 피해 +30%'});
Object.assign(TECHS,{
  t_pyeon:{name:'편전과 통아',icon:'🎋',units:['pyeon'],need:45,cost:110,era:9999,from:1300,nat:faIs('kr'),desc:'짧은 화살을 대나무 통에 메겨 멀리 쏘는 법 — 편전 사수'},
  t_paeng:{name:'팽배 진법',icon:'👹',units:['paeng'],req:'t_shield',need:50,cost:120,era:9999,from:1392,nat:faIs('kr','ming'),desc:'긴 방패를 맨 앞에 벌여 세우는 진법 — 팽배수'},
  t_hwacha:{name:'화차와 신기전',icon:'🎆',gear:['hwacha'],req:'t_powder',need:80,cost:190,era:9999,from:1409,nat:faIs('kr'),desc:'화약통을 단 화살 신기전을 수레에 실어 쏜다 — 화차'},
  t_jochong:{name:'조총 제작',icon:'🔫',units:['jochong'],req:'t_powder',need:100,cost:250,era:9999,from:n=>faKin(n)==='jp'?1543:1593,nat:faIs('kr','ming','jp'),desc:'쇠를 감아 총열을 만들고 화승을 물린다 — 조총 포수'},
  t_samsu:{name:'삼수병 편제',icon:'🔱',units:['salsu'],need:60,cost:150,era:9999,from:n=>faKin(n)==='ming'?1560:1593,nat:faIs('kr','ming'),desc:'포수·사수·살수를 한 대로 묶어 기른다 — 살수'},
  t_pyeongon:{name:'편곤 마상술',icon:'⛓',units:['pyeongon'],need:60,cost:160,era:9999,from:1593,nat:faIs('kr'),desc:'말 위에서 편곤을 휘두르는 법 — 편곤 기병'}
});
for(const k of ['t_powder','t_pyeon','t_paeng','t_hwacha','t_jochong','t_samsu','t_pyeongon']){for(const u of TECHS[k].units||[])TECH_OF_UNIT[u]=k;for(const g of TECHS[k].gear||[])TECH_OF_GEAR[g]=k;}
/* 그 해, 그 나라가 이미 알고 있던 것 (새 게임·새로 선 나라) */
function faGrant(t,year,n){const kin=faKin(n),on=(...ks)=>{for(const k of ks)t.lv[k]=1;};
  if(kin==='kr'){if(year>=1330)on('t_pyeon');if(year>=1377)on('t_powder');if(year>=1400)on('t_paeng');if(year>=1451)on('t_hwacha');if(year>=1594)on('t_samsu');if(year>=1598)on('t_jochong','t_pyeongon');}
  else if(kin==='ming'){if(year>=1368)on('t_powder');if(year>=1400)on('t_paeng');if(year>=1560)on('t_samsu');if(year>=1598)on('t_jochong');}
  else if(kin==='jp'&&year>=1560)on('t_powder','t_jochong');}
/* 그 시대 군대의 짜임 (data.js mixOf) */
function eraMix(n){if(typeof G==='undefined'||!G||!(G.year>=1330)||!NATIONS[n]||n==='중립')return null;const kin=faKin(n);if(kin==='nomad'||n==='원'||n==='왜구'||n==='홍건적')return null;
  const M=kin==='jp'?{longspear:.32,sword:.22,longbow:.16,cav:.06}:kin==='ming'?{spear:.24,sword:.2,cav:.16,xbow:.1,archer:.08}:{spear:.22,sword:.18,archer:.16,cav:.12};
  const A=kin==='jp'?{jochong:.26}:kin==='ming'?{tong:.16,paeng:.1,salsu:.12}:{pyeon:.17,paeng:.14,tong:.07,salsu:.15,jochong:.24,pyeongon:.09};let any=0;
  for(const u in A)if(techLv(n,TECH_OF_UNIT[u])>0){M[u]=A[u];any=1;}if(!any)return null;if(M.jochong&&M.tong)M.tong*=.3;
  const s=Object.values(M).reduce((a,b)=>a+b,0);for(const u in M)M[u]/=s;return M;}
/* 1593년 겨울: 조선이 훈련도감을 두고 삼수병을 기른다 (달이 바뀔 때, match.js 끝에서 건다) */
function faMonthly(){if(G.year<1593||G.year>1600||G.faSu)return;const n='조선',N=G.nations[n];if(!N||!N.alive||!techLv('일본','t_jochong'))return;if(G.year===1593&&G.month<10)return;G.faSu=1;
  const t=techOf(n);t.lv.t_samsu=1;t.lv.t_powder=1;if(!t.lv.t_jochong)t.prog.t_jochong=Math.max(t.prog.t_jochong||0,Math.round(TECHS.t_jochong.need*.6));
  logMsg('🔱 조선이 훈련도감을 두어 포수·사수·살수의 삼수병을 기르기 시작했다. 사로잡은 조총을 본떠 만드는 일도 한창이다.','big');}

// ============================================================
//  전투: 총과 화차
// ============================================================
function gunShoot(u,t){const ut=u.sq.ut;
  if(B.weather.wet&&Math.random()<.45){u.rcdT*=.6;if(Math.random()<.12)addText(u.x,u.y-48,'화약이 젖었다','#dfe8f2','#40525f',.8);return;}/* 비에 젖어 불이 안 붙는다 */
  u.anim={row:1,t:0,dur:.55,hitAt:.5,done:false,fn:()=>{if(t.dead)return;const n=ut.shots||1,z0=30,mx=u.x+u.facing*30,my=u.y+1;
    for(let i=0;i<n;i++){const v=i?pickVictim(t.sq,u)||t:t,d=Math.hypot(v.x-u.x,v.y-u.y),T=Math.max(.06,d/ut.vel+.03),err=(u.sway*.8+B.dif.aim*(u.side===B.player?.6:1)+(isNight()?.02:0)+(n>1?.05:0))*d;
      const tx=v.x+(v.vx||0)*T*.8+gauss()*err*.55,ty=v.y+(v.vy||0)*T*.8+gauss()*err*.55;
      B.arrows.push({x:mx,y:my,z:z0,vx:(tx-mx)/T,vy:(ty-my)/T,vz:(.5*GRAV*T*T-z0)/T,side:u.side,dmg:ut.adm*(u.sq.dmgMul||1)*moraleMul(u.sq.morale)*(u.sq.volleyT>0?1.3:1),pierce:true,gun:true,fire:false,src:u,t:0,sx:u.x});}
    const ax=u.motionY?0:u.facing, ay=u.motionY||0, px=u.x+ax*34, py=u.y-28+ay*10;
    B.fx.push({k:'flash',x:px,y:py,t:0,dur:.16,size:n>1?44:33});
    B.fx.push({k:'powderSmoke',x:px,y:py,t:-.04,dur:.72,size:n>1?61:46,dx:ax*15,dy:ay*6-12});
    if(n>1&&B.fx.length<260)B.fx.push({k:'powderSmoke',x:px-ax*8,y:py+6,t:-.13,dur:.95,size:56,dx:ax*17,dy:-16});
    sfxBattle('gun');}};}
/* 총소리와 연기에 놀란다: 말은 더 크게 놀란다 */
function gunFear(t){const c=t.sq.ut.cls,h=c==='cav'||c==='hacav';t.sq.morale-=(B.fort&&t.side===0?.05:.1)+(h?.16:0);if(h&&!t.isGen&&Math.random()<.12)t.chargeOK=false;}
function drawShot(ctx,a){const L=Math.hypot(a.vx,a.vy)||1,dx=a.vx/L*15,dy=a.vy/L*15;ctx.strokeStyle='rgba(255,226,160,.85)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a.x-dx,a.y-a.z-dy);ctx.lineTo(a.x,a.y-a.z);ctx.stroke();ctx.fillStyle='#2c2622';ctx.fillRect(a.x-1.5,a.y-a.z-1.5,3,3);}
function drawFlash(ctx,f){const k=1-f.t/f.dur;ctx.globalAlpha=k;ctx.fillStyle='#ffb347';ctx.beginPath();ctx.arc(f.x,f.y,f.size*(.6+.4*k),0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff3c4';ctx.beginPath();ctx.arc(f.x,f.y,f.size*.5*k,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
const POWDER_FX_ROWS={flash:0,powderSmoke:1,rocketFlare:2,powderImpact:3};
function drawPowderEffect(ctx,f,sheet){
  const row=POWDER_FX_ROWS[f.k];
  if(!sheet||!Number.isInteger(row))return false;
  const progress=Math.max(0,Math.min(1,f.t/f.dur)), frame=Math.min(3,Math.floor(progress*4));
  const x=f.x+(f.dx||0)*progress,y=f.y+(f.dy||0)*progress;
  const left=-f.size*.5, top=-f.size*(row===3?.72:.5);
  if(f.flip){ctx.save();ctx.translate(x,y);ctx.scale(-1,1);ctx.drawImage(sheet,frame*128,row*128,128,128,left,top,f.size,f.size);ctx.restore();}
  else ctx.drawImage(sheet,frame*128,row*128,128,128,x+left,y+top,f.size,f.size);
  return true;
}
function hwachaRackOrigin(u){
  return {x:u.x+u.facing*u.size*.35,y:u.y-u.size*(u.fy<0?.70:.77)};
}
function singijeonScreenPoint(a,past=0){
  const t=Math.max(0,(a.t||0)-past),offset=Math.max(0,1-t/.18);
  return {
    x:a.x-a.vx*past+(a.launchDX||0)*offset,
    y:a.y-a.z-(a.vy-a.vz)*past+.5*GRAV*past*past+(a.launchDY||0)*offset
  };
}
function drawSingijeon(ctx,a,sprite,smoke){
  const p=singijeonScreenPoint(a),age=a.t||0;
  const shiftRate=age<.18?1/.18:0;
  const ang=Math.atan2(a.vy-a.vz-(a.launchDY||0)*shiftRate,a.vx-(a.launchDX||0)*shiftRate);
  ctx.save();
  if(smoke&&a.fire){
    for(let i=2;i>=1;i--){
      const delay=i*.055;
      if(age<=delay)continue;
      const trail=singijeonScreenPoint(a,delay),size=16+i*7;
      ctx.globalAlpha=i===1?.55:.32;
      ctx.drawImage(smoke,i*128,128,128,128,trail.x-size/2,trail.y-size/2,size,size);
    }
  }
  ctx.globalAlpha=1;ctx.translate(p.x,p.y);ctx.rotate(ang);
  ctx.drawImage(sprite,-34,-11,68,22);
  ctx.restore();
}
/* 화차: 신기전 열여섯 대를 잇달아 쏘아 올린다 */
function hwachaFire(u,t){
  u.burst=16;u.hwachaSalvoSize=u.burst;u.burstT=0;u.burstTg=t;
  if(B.weather.wet)u.rcdT*=1.7;
  sfxBattle('gun');
  B.fx.push({k:'powderSmoke',x:u.x-u.facing*22,y:u.y-34,t:0,dur:1.08,size:78,dx:-u.facing*10,dy:-20});
}
function hwachaShot(u,t){const sq=t&&t.sq,v=sq&&pickVictim(sq,u)||t;if(!v)return;launchArrow(u,v,{dmg:2.7*(u.sq.dmgMul||1),vel:520,fire:!B.weather.wet,sway:.085,z0:46,ox:u.facing*18+rnd(-8,8),oy:rnd(-8,8)});if(u.burst%4===0){
  sfxBattle('bow');
  const {x,y}=hwachaRackOrigin(u);
  B.fx.push({k:'rocketFlare',x,y,t:0,dur:.23,size:57,flip:u.facing<0});
  if(B.fx.length<260)B.fx.push({k:'powderSmoke',x,y,t:-.08,dur:.83,size:62,dx:u.facing*9,dy:-17});
}}
