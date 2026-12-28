'use strict';
/* ============================================================================
   저장소 (가장 먼저 불러온다)
   - 휴대폰은 브라우저 저장소가 좁거나(약 5MB) 막혀 있어 저장이 안 되던 것을 고친다
   - 저장은 눌러 담아(LZW) 다섯에서 열 배쯤 줄이고, localStorage와 IndexedDB 두 곳에 둔다. 한쪽이 막혀도 다른 쪽에서 읽는다
   - 둘 다 막힌 곳에서는 파일로 내보내고 불러올 수 있다 (saveFileOut · saveFileIn)
   담는 꼴: 'SGZ1|' + 머리글(JSON) + '\n' + 눌러 담은 글. 예전 저장(그냥 JSON)도 읽는다
   ============================================================================ */
const SV={ls:true,db:null,mem:new Map(),jobs:new Set(),bad:false,ready:null};
try{localStorage.setItem('samguk-t','1');localStorage.removeItem('samguk-t');}
catch(e){let full=false;try{full=localStorage.length>0;}catch(_){}
  if(!full){SV.ls=false;/* 막힌 곳: 설정들이 오류를 내지 않게 잠깐 기억하는 저장소로 바꾼다 */const m=new Map(),s={getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>{m.set(String(k),String(v));},removeItem:k=>{m.delete(k);},clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size;}};
    try{Object.defineProperty(window,'localStorage',{value:s,configurable:true});}catch(_){}}}

/* ---------- 눌러 담기 (LZW · 한 글자에 15비트) ---------- */
const LZ_MAX=1<<20,lzW=n=>Math.max(1,32-Math.clz32(n-1));
function lzPack(s){if(!s)return '';const at=new Int32Array(65536).fill(-1),al=[];for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);if(at[c]<0){at[c]=al.length;al.push(c);}}
  const T=new Map(),out=[];let next=al.length,buf=0,n=0,part='';const put=(v,w)=>{for(let left=w;left>0;){const k=Math.min(15-n,left);buf=buf<<k|(v>>>left-k&(1<<k)-1);n+=k;left-=k;if(n===15){part+=String.fromCharCode(buf+32);buf=n=0;if(part.length>4095){out.push(part);part='';}}}};
  put(al.length>>>15,15);put(al.length&32767,15);for(const c of al)put(c,16);
  let w=at[s.charCodeAt(0)];for(let i=1;i<s.length;i++){const c=at[s.charCodeAt(i)],k=w*65536+c,h=T.get(k);if(h!==undefined){w=h;continue;}put(w,lzW(next));if(next<LZ_MAX)T.set(k,next++);w=c;}
  put(w,lzW(next));if(n)put(0,15-n);out.push(part);return s.length+'|'+out.join('');}
function lzOpen(p){if(!p)return '';const cut=p.indexOf('|'),len=+p.slice(0,cut);let i=cut+1,buf=0,n=0;const get=w=>{let v=0;for(let left=w;left>0;){if(!n){buf=p.charCodeAt(i++)-32;if(!(buf>=0))throw new Error('저장이 끊겨 있음');n=15;}const k=Math.min(n,left);v=v<<k|(buf>>>n-k&(1<<k)-1);n-=k;left-=k;}return v;};
  const an=get(15)*32768+get(15),D=[];for(let k=0;k<an;k++)D.push(String.fromCharCode(get(16)));
  let next=an,w=D[get(lzW(next))],got=w.length;const out=[w];if(next<LZ_MAX)next++;/* 담는 쪽은 한 칸 앞서 있다 */
  while(got<len){const c=get(lzW(next)),e=c<D.length?D[c]:w+w[0];if(D.length<LZ_MAX)D.push(w+e[0]);if(next<LZ_MAX)next++;out.push(e);got+=e.length;w=e;}
  return out.join('');}

/* ---------- 두 곳에 두기 ---------- */
SV.ready=new Promise(res=>{try{const q=indexedDB.open('samguk',1);q.onupgradeneeded=()=>q.result.createObjectStore('save');q.onerror=()=>res(false);q.onblocked=()=>res(false);
  q.onsuccess=()=>{SV.db=q.result;try{const st=SV.db.transaction('save').objectStore('save'),c=st.openCursor();c.onerror=()=>res(true);c.onsuccess=()=>{const r=c.result;if(!r)return res(true);if(!SV.mem.has(r.key))SV.mem.set(r.key,r.value);r.continue();};}catch(e){res(false);}};}catch(e){res(false);}});
const svKey=s=>'samguk-save-'+s;
function svDb(f){const p=SV.ready.then(()=>new Promise((ok,no)=>{if(!SV.db)return no(new Error('no db'));const t=SV.db.transaction('save','readwrite');f(t.objectStore('save'));t.oncomplete=()=>ok(true);t.onerror=t.onabort=()=>no(t.error);}));SV.jobs.add(p);const end=()=>SV.jobs.delete(p);p.then(end,end);return p;}
const svWait=()=>Promise.race([Promise.allSettled([...SV.jobs]),new Promise(r=>setTimeout(r,2500))]);
const svHead=t=>{if(!t)return null;if(!t.startsWith('SGZ1|')){const g=JSON.parse(t);return {player:g.player,year:g.year,month:g.month,scenario:g.scenario,me:g.me,turn:g.turn,n:g.regions.filter(r=>r.owner===g.player).length,at:0};}return JSON.parse(t.slice(5,t.indexOf('\n')));};
// 담긴 글: 두 곳 가운데 나중 것
function svText(slot){const k=svKey(slot),b=SV.mem.get(k)||null;let a=null;try{a=localStorage.getItem(k);}catch(e){}if(!a||!b||a===b)return a||b;if(!a.startsWith('SGZ1|'))return a;try{return svHead(b).at>svHead(a).at?b:a;}catch(e){return a;}}
const svJSON=t=>t?t.startsWith('SGZ1|')?lzOpen(t.slice(t.indexOf('\n')+1)):t:null;
const svWrap=g=>'SGZ1|'+JSON.stringify({player:g.player,year:g.year,month:g.month,scenario:g.scenario,me:g.me,turn:g.turn,n:g.regions.filter(r=>r.owner===g.player).length,at:Date.now()})+'\n'+lzPack(JSON.stringify(g));
// 담기 → true 두 곳 가운데 하나에라도 담겼다
function svPut(slot,t){const k=svKey(slot);let ok=false;if(SV.ls)try{localStorage.setItem(k,t);ok=true;}catch(e){/* 자리가 모자라면 예전 것을 지우고 한 번 더 */try{localStorage.removeItem(k);localStorage.setItem(k,t);ok=true;}catch(_){console.warn('localStorage',e&&e.name);}}
  SV.mem.set(k,t);const p=svDb(s=>s.put(t,k));p.then(()=>{SV.bad=false;},()=>{if(!ok){SV.bad=true;if(typeof toast==='function')toast('이 브라우저에는 저장할 수 없습니다. 「저장」 창에서 파일로 내보내 주세요',6000);}});return ok||!!SV.db;}
function svDel(slot){const k=svKey(slot);SV.mem.delete(k);try{localStorage.removeItem(k);}catch(e){}svDb(s=>s.delete(k)).catch(()=>{});}
// 브라우저가 자리를 비울 때 이 저장은 지우지 말아 달라고 청한다 (손수 저장할 때 한 번)
function svKeep(){try{if(!SV.kept&&navigator.storage&&navigator.storage.persist){SV.kept=true;navigator.storage.persist().catch(()=>{});}}catch(e){}}

/* ---------- 파일로 내보내기 · 불러오기 ---------- */
async function saveFileOut(slot){const t=slot==null?svWrap(G):svText(slot);if(!t)return toast('내보낼 저장이 없습니다');const h=svHead(t),nm=`삼국시대_${h.player}_${h.year}년${h.month}월.txt`,f=new Blob([t],{type:'text/plain'});
  try{if(matchMedia('(pointer:coarse)').matches&&navigator.canShare){const F=new File([f],nm,{type:'text/plain'});if(navigator.canShare({files:[F]})){await navigator.share({files:[F],title:nm});return toast('저장 파일을 내보냈습니다');}}}catch(e){if(e&&e.name==='AbortError')return;}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nm;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000);toast('저장 파일을 내려받았습니다 — '+nm,4000);}
function saveFileIn(){const i=document.createElement('input');i.type='file';i.onchange=async()=>{const f=i.files[0];if(!f)return;try{const j=svJSON((await f.text()).replace(/^\uFEFF/,'').trimEnd()),g=JSON.parse(j);if(!g||!g.regions||!g.officers||!g.nations)throw 0;SV.mem.set(svKey('file'),j);const ok=loadGame('file');SV.mem.delete(svKey('file'));if(!ok)throw 0;closeModal();MV.sel=null;enterStrategy();toast('파일에서 불러왔습니다');}catch(e){console.warn(e);toast('이 게임의 저장 파일이 아니거나 망가진 파일입니다',4500);}};i.click();}
