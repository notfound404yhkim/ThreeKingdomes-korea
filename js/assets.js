'use strict';
// ============================================================
//  이미지 불러오기 (파일로 열어도 되도록 <img>만 쓰고 픽셀은 읽지 않는다)
// ============================================================
const IMG=new Map();
function loadImg(src){
  if(IMG.has(src))return IMG.get(src).p;
  const img=new Image();const rec={img,ok:false,p:null};
  rec.p=new Promise(res=>{img.onload=()=>{rec.ok=true;res(img);};img.onerror=()=>{console.warn('이미지 없음',src);res(null);};});
  img.src=encodeURI(src).replace(/#/g,'%23');IMG.set(src,rec);return rec.p;
}
// 불러온 이미지 (아직이면 null)
function img(src){const r=IMG.get(src);if(!r){loadImg(src);return null;}return r.ok?r.img:null;}
const loadAll=list=>Promise.all(list.map(loadImg));

// 나라 색으로 돌린 유닛 시트: key = 시트id + '|' + 나라
const TINTED=new Map();
const ERA_MOVING_UNITS=new Set(['j1','j2','j3','j4','j5','j6','j7']);
function eraMotionPath(id){
  return ERA_MOVING_UNITS.has(id)?ASSET+'07_유닛동작/시대별_방향/'+id+'_'+SPRITE[id].name+'_상하_시트.webp':null;
}
function setEraMotionFacing(u,dx,dy){
  if(ERA_MOVING_UNITS.has(u.sprite)&&(dx||dy))u.motionY=Math.abs(dy)>=1.15*Math.abs(dx)?Math.sign(dy):0;
}
function unitSheet(id,nation,src=sheetPath(id)){
  const tint=!(SPRITE[id]&&SPRITE[id].dir)&&NATIONS[nation]&&NATIONS[nation].tint;// 짐승·도적·사냥꾼 그림은 나라 색으로 돌리지 않는다
  const base=img(src);
  if(!tint||!base)return base;
  const key=src+'|'+nation;
  if(TINTED.has(key))return TINTED.get(key);
  const c=tintCanvas(base,tint[1]);
  TINTED.set(key,c);return c;
}
// 나라 색 입히기: 옷·깃발 같은 색만 돌리고 사람 피부(살구·갈색 계열)와 검정·흰색은 그대로 둔다
// (예전에는 그림 전체를 hue-rotate 해서 얼굴이 연녹색·보라색이 되었다)
function parseTint(f){const n=(re,d)=>{const m=f.match(re);return m?parseFloat(m[1]):d;};return {hue:n(/hue-rotate\((-?[\d.]+)deg\)/,0),sat:n(/saturate\(([\d.]+)\)/,1),gray:n(/grayscale\(([\d.]+)\)/,0),bri:n(/brightness\(([\d.]+)\)/,1)};}
// 픽셀을 못 읽을 때 쓰는 필터: 색상 돌리기(hue-rotate)를 빼서 피부가 초록·보라로 바뀌지 않게 한다
const safeFilter=f=>(f||'').replace(/hue-rotate\([^)]*\)/g,'').trim()||'none';
function rgb2hsl(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;}return [h,s,l];}
function hsl2rgb(h,s,l){h=((h%360)+360)%360/360;if(!s)return [l*255,l*255,l*255];const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;const f=t=>{t=(t+1)%1;return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p;};return [f(h+1/3)*255,f(h)*255,f(h-1/3)*255];}
// 살구·갈색 계열은 그늘진 곳(어두운 피부)까지 그대로 둔다 — 어두운 쪽을 물들이면 얼굴 그늘이 연녹색이 된다
const isSkin=(h,s,l)=>(h>=0&&h<=46||h>=340)&&s>=.08&&s<=.78&&l>=.12&&l<=.92;
function tintCanvas(base,filter){const c=document.createElement('canvas');c.width=base.naturalWidth||base.width;c.height=base.naturalHeight||base.height;const g=c.getContext('2d');g.drawImage(base,0,0);
  const T=parseTint(filter);let d;try{d=g.getImageData(0,0,c.width,c.height);}catch(e){g.clearRect(0,0,c.width,c.height);g.filter=safeFilter(filter);g.drawImage(base,0,0);return c;}
  const p=d.data;for(let i=0;i<p.length;i+=4){if(p[i+3]<8)continue;let [h,s,l]=rgb2hsl(p[i],p[i+1],p[i+2]);
    if(s<.1||l<.08||l>.95)continue;            // 검정·흰색·잿빛(쇠붙이)은 그대로
    if(isSkin(h,s,l))continue;                    // 피부는 그대로
    h+=T.hue;s=Math.min(1,s*T.sat)*(1-T.gray);l=Math.min(1,l*T.bri);
    const [r,gg,b]=hsl2rgb(h,s,l);p[i]=r;p[i+1]=gg;p[i+2]=b;}
  g.putImageData(d,0,0);return c;}
// 인물 초상 (기본 자세 이미지): 나라 색은 같은 방식으로 입힌 그림을 한 번 만들어 둔다
const TINT_POSE=new Map();
function tintedPose(id,nation,tint){const key=id+'|'+nation;if(TINT_POSE.has(key))return TINT_POSE.get(key);const base=img(posePath(id));if(!base)return null;
  let url=null;try{url=tintCanvas(base,tint).toDataURL();}catch(e){}TINT_POSE.set(key,url);return url;}
function portraitHTML(off,size=64){
  const id=off.sprite;const src=id?posePath(id):'';
  const t=!(SPRITE[id]&&SPRITE[id].dir)&&NATIONS[off.nation]&&NATIONS[off.nation].tint?NATIONS[off.nation].tint[1]:null;
  const tu=t&&id?tintedPose(id,off.nation,t):null;
  // 아직 만들지 못했으면 잠깐 예전 방식(필터)으로 보인다
  return `<span class="portrait" style="width:${size}px;height:${size}px"><img src="${tu||encodeURI(src)}" style="${t&&!tu?`filter:${safeFilter(t)};`:''}" alt=""></span>`;
}
