/* ============================================================================
   함께 하기 ② 통신 (Firebase Realtime Database 시그널링 + WebRTC P2P)
- 방 코드로 만나기: Firebase RTDB(mp_rooms)에서 접속 정보(SDP/ICE)만 주고받고,
     그다음은 두 컴퓨터가 직접 잇는다 (WebRTC).
- 별 모양: 손님은 방장하고만 잇고, 손님끼리의 말은 방장이 넘겨준다.
- 시험용: 주소에 ?mp=local 이 있으면 같은 컴퓨터의 창끼리 잇는다 (BroadcastChannel).
   ============================================================================ */
const MPN_FB_URL='https://theekingdomes-mp-default-rtdb.asia-southeast1.firebasedatabase.app';
const MPN_ICE_PROXY_URL='https://samguk-ice.kyh31445196.workers.dev';
const MPN_FALLBACK_ICE=[{urls:'stun:stun.l.google.com:19302'}];
let MPN_ICE=[];
let _mpnIcePromise=null;
async function mpnEnsureIce(force=false){
  if(!force&&MPN_ICE.length)return MPN_ICE;
  if(!force&&_mpnIcePromise)return _mpnIcePromise;
  _mpnIcePromise=(async()=>{
    try{
      const r=await fetch(MPN_ICE_PROXY_URL,{method:'GET',cache:'no-store'});
      if(!r.ok)throw new Error('ice_http_'+r.status);
      const d=await r.json();
      const list=Array.isArray(d&&d.iceServers)?d.iceServers:(Array.isArray(d)?d:null);
      if(!list||!list.length)throw new Error('ice_empty');
      MPN_ICE=list;
      return MPN_ICE;
    }catch(e){
      console.warn('[mpnet] ICE proxy fallback:',e);
      _mpnIcePromise=null;
      if(!MPN_ICE.length)MPN_ICE=MPN_FALLBACK_ICE.slice();
      return MPN_ICE;
    }
  })();
  return _mpnIcePromise;
}
const MPN_ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',MPN_VER=3;
const MPN_BUILD='20270101204038';// 판 번호: 새로 만들 때마다 바뀐다. 서로 다르면 함께 할 수 없다
const mpnV=()=>MPN_VER+'.'+MPN_BUILD,mpnWhen=v=>{const b=String(v).split('.')[1]||'';return b.length>=12?`${+b.slice(4,6)}월 ${+b.slice(6,8)}일 ${b.slice(8,10)}:${b.slice(10,12)} 판`:'옛 판';};
const mpnRand=n=>{const a=new Uint32Array(n);crypto.getRandomValues(a);return [...a].map(x=>MPN_ABC[x%MPN_ABC.length]).join('');};
const mpnLocal=()=>/[?&]mp=local\b/.test(location.search);
const mpnPid=code=>'samguk-mp'+MPN_VER+'-'+code;
const mpnClean=(k,v)=>{if(typeof v==='string')return /[<>"]/.test(v)?v.replace(/</g,'‹').replace(/>/g,'›').replace(/"/g,'”'):v;
  if(v&&typeof v==='object'&&!Array.isArray(v))for(const q of Object.keys(v))if(/[<>"]|^(__proto__|constructor|prototype)$/.test(q))delete v[q];return v;};
const MPN={sock:null,id:null,roomCode:null,host:false,bc:null,links:new Map(),onOpen:null,onMsg:null,onClose:null,onErr:null,hb:0,re:0,closed:true,_stops:[]};

// ---- 한 사람과의 줄 ----
function mpnLink(id){return {id,pc:null,ch:null,buf:'',bin:[],out:[],inq:[],z:false,open:false,ice:[],ready:false,seen:Date.now(),cid:null,bc:false,pump:false,_gIce:new Set(),_hIce:new Set(),_offerTs:0,_downWhy:null};}
function mpnPush(l,obj,str){const s=str||JSON.stringify(obj);if(l.bc){MPN.bc.postMessage({to:l.id,from:MPN.id,s});return true;}if(!l.ch||l.ch.readyState!=='open')return false;
  if(l.out.length||s.length>MPN_BIG){if(obj&&obj.t==='hb')return true;l.out.push(s);mpnPump(l);return true;}return mpnRaw(l,s);}
const MPN_BIG=20000,MPN_Z=typeof CompressionStream==='function'&&typeof DecompressionStream==='function';
const mpnFlow=async(st,data)=>new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(st)).arrayBuffer());
const mpnWaitBuf=l=>new Promise(ok=>{const c=l.ch;if(!c||c.readyState!=='open'||c.bufferedAmount<1e6)return ok();let t=0;const go=()=>{clearTimeout(t);c.removeEventListener('bufferedamountlow',go);ok();};c.bufferedAmountLowThreshold=250000;c.addEventListener('bufferedamountlow',go);t=setTimeout(go,3000);});
async function mpnPump(l){if(l.pump)return;l.pump=true;const live=()=>l.ch&&l.ch.readyState==='open';try{while(l.out.length&&live()){const s=l.out[0];
    if(s.length>MPN_BIG&&l.z&&MPN_Z){const u=await mpnFlow(new CompressionStream('gzip'),s),N=16000;for(let i=0;i<u.length&&live();i+=N){if(l.ch.bufferedAmount>1e6)while(live()&&l.ch.bufferedAmount>1e6)await mpnWaitBuf(l);if(!live())break;const p=u.subarray(i,i+N),f=new Uint8Array(p.length+1);f[0]=i+N>=u.length?2:1;f.set(p,1);l.ch.send(f);}}
    else{const N=5000;for(let i=0;i<s.length&&live();i+=N){while(live()&&l.ch.bufferedAmount>1e6)await mpnWaitBuf(l);if(live())l.ch.send((s.length<=N?'0':i+N>=s.length?'2':'1')+s.slice(i,i+N));}}
    l.out.shift();}}catch(e){console.warn(e);l.out.length=0;mpnDown(l,'send');}finally{l.pump=false;}}
function mpnRaw(l,s){try{const N=5000;if(s.length<=N)l.ch.send('0'+s);else for(let i=0;i<s.length;i+=N)l.ch.send((i+N>=s.length?'2':'1')+s.slice(i,i+N));return true;}catch(e){console.warn(e);return false;}}
function mpnTake(l,x){if(!l.inq.length&&typeof x==='string')return mpnIn(l,x);l.inq.push(x);if(l.inq.length===1)mpnEat(l);}
async function mpnEat(l){while(l.inq.length){let x=l.inq[0];if(typeof x!=='string')try{x=new TextDecoder().decode(await mpnFlow(new DecompressionStream('gzip'),x));}catch(e){console.warn(e);x='';}if(x&&MPN.links.has(l.id))mpnIn(l,x);l.inq.shift();}}
function mpnBin(l,b){l.seen=Date.now();const u=new Uint8Array(b);l.bin.push(u.subarray(1));if(l.bin.length>2000){l.bin=[];return;}if(u[0]===2){const p=l.bin;l.bin=[];mpnTake(l,new Blob(p));}}
function mpnData(l,s){l.seen=Date.now();const h=s[0];let t;if(h==='0')t=s.slice(1);else{l.buf+=s.slice(1);if(l.buf.length>2e7){l.buf='';return;}if(h!=='2')return;t=l.buf;l.buf='';}mpnTake(l,t);}
function mpnIn(l,t){let m;try{m=JSON.parse(t,mpnClean);}catch(e){return;}l.seen=Date.now();if(!m||m.t==='hb')return;if(m.t==='z'){l.z=true;return;}MPN.onMsg&&MPN.onMsg(l.id,m);}
function mpnUp(l){if(l.open)return;l.open=true;if(MPN_Z&&!l.bc)mpnPush(l,{t:'z'});MPN.onOpen&&MPN.onOpen(l.id);}
function mpnDown(l,why){if(!MPN.links.has(l.id))return;l._downWhy=why||'close';MPN.links.delete(l.id);try{l.pc&&l.pc.close();}catch(e){}if(l.open)MPN.onClose&&MPN.onClose(l.id,why);else MPN.onErr&&MPN.onErr('link',l.id);}
function mpnWire(l,ch){l.ch=ch;ch.binaryType='arraybuffer';ch.onopen=()=>mpnUp(l);ch.onmessage=e=>typeof e.data==='string'?mpnData(l,e.data):mpnBin(l,e.data);ch.onclose=()=>mpnDown(l,'close');}

// ---- Firebase RTDB REST + SSE ----
const fbBase=()=>MPN_FB_URL.replace(/\/+$/,'');
const fbUrl=path=>`${fbBase()}/mp_rooms/${path.split('/').map(encodeURIComponent).join('/')}.json`;
async function fbReq(path,method,body,keep){
  const r=await fetch(fbUrl(path),{method,keepalive:!!keep,cache:'no-store',headers:{'Content-Type':'application/json'},body:body==null?undefined:JSON.stringify(body)});
  if(!r.ok)throw new Error(r.status===401||r.status===403?'blocked':'server');
  const txt=await r.text();
  return txt?JSON.parse(txt):null;
}
function fbWatch(path,onChange){
  let stopped=false,es=null,tm=0;
  const seen=new Map();
  const pull=async()=>{
    if(stopped)return;
    try{
      const d=await fbReq(path,'GET');
      if(!d||typeof d!=='object')return;
      if(Object.prototype.hasOwnProperty.call(d,'sdp')&&d.sdp&&typeof d.sdp==='object'&&d.sdp.type&&d.sdp.sdp){
        const sig=JSON.stringify(d);
        if(seen.get('__obj__')!==sig){seen.set('__obj__',sig);await onChange('sdp',d);}
        return;
      }
      for(const [k,v] of Object.entries(d)){
        if(!v)continue;
        const sig=JSON.stringify(v);
        if(seen.get(k)===sig)continue;
        seen.set(k,sig);
        await onChange(k,v);
      }
    }catch(e){console.warn(e);}
  };
  const connect=()=>{
    if(stopped)return;
    try{
      es=new EventSource(`${fbUrl(path)}?print=silent`);
      es.addEventListener('put',pull);
      es.addEventListener('patch',pull);
      es.onerror=()=>{try{es.close();}catch(e){}if(!stopped){clearTimeout(tm);tm=setTimeout(connect,2500);}};
    }catch(e){tm=setTimeout(connect,2500);}
    pull();
  };
  connect();
  const poll=setInterval(pull,2500);
  return()=>{stopped=true;clearTimeout(tm);clearInterval(poll);try{es&&es.close();}catch(e){}};
}
function mpnPC(l,peerId,role){
  const pc=l.pc=new RTCPeerConnection({iceServers:MPN_ICE});
  pc.onicecandidate=e=>{
    if(!e.candidate||MPN.closed||!MPN.roomCode)return;
    const key=mpnRand(10);
    fbReq(`${MPN.roomCode}/ice/${peerId}/${role}/${key}`,'PUT',{c:e.candidate.toJSON(),ts:Date.now()}).catch(()=>{});
  };
  pc.onconnectionstatechange=()=>{
    const s=pc.connectionState;
    if(s==='failed'||s==='closed')mpnDown(l,s);
    else if(s==='disconnected')setTimeout(()=>{if(pc.connectionState==='disconnected')mpnDown(l,'lost');},12000);
  };
  return pc;
}
async function mpnIceIn(l){if(!l.ready)return;for(const c of l.ice.splice(0))try{await l.pc.addIceCandidate(c);}catch(e){console.warn(e);}}

// ---- 방장 / 손님 ----
function mpnBC(){MPN.bc=new BroadcastChannel('samguk-mp');MPN.bc.onmessage=e=>{const m=e.data;if(m.to!==MPN.id)return;let l=MPN.links.get(m.from);if(m.s==='JOIN'){if(!MPN.host)return;l=mpnLink(m.from);l.bc=true;MPN.links.set(l.id,l);MPN.bc.postMessage({to:l.id,from:MPN.id,s:'OK'});return mpnUp(l);}if(!l)return;if(m.s==='OK')return mpnUp(l);if(m.s==='BYE')return mpnDown(l,'close');mpnIn(l,m.s);};}
async function mpnHost(code){
  if(!MPN_FB_URL||MPN_FB_URL.includes('YOUR-PROJECT'))throw new Error('blocked');
  MPN.host=true;MPN.roomCode=code;MPN.id=mpnPid(code);
  if(mpnLocal()){mpnBC();MPN.closed=false;return;}
  await mpnEnsureIce();
  const cur=await fbReq(`${code}/host`,'GET');
  if(cur&&cur.id&&cur.id!==MPN.id&&Date.now()-(cur.ts||0)<120000)throw new Error('taken');
  await fbReq(`${code}/host`,'PUT',{id:MPN.id,ts:Date.now()});
  MPN.closed=false;
  const stops=[];
  stops.push(fbWatch(`${code}/offers`,async(guestId,m)=>{
    if(MPN.closed||!m||!m.sdp)return;
    const old=MPN.links.get(guestId);
    if(old&&old.pc&&old.pc.signalingState!=='closed'&&old._offerTs===m.ts)return;
    if(old){try{old.pc&&old.pc.close();}catch(e){}}
    const l=mpnLink(guestId);l.cid=m.cid;l._offerTs=m.ts;MPN.links.set(guestId,l);
    const pc=mpnPC(l,guestId,'host');
    pc.ondatachannel=e=>mpnWire(l,e.channel);
    await pc.setRemoteDescription(m.sdp);l.ready=true;await mpnIceIn(l);
    const ans=await pc.createAnswer();await pc.setLocalDescription(ans);
    await fbReq(`${code}/answers/${guestId}`,'PUT',{sdp:{type:pc.localDescription.type,sdp:pc.localDescription.sdp},ts:Date.now()});
  }));
  stops.push(fbWatch(`${code}/ice`,async(guestId,bucket)=>{
    const l=MPN.links.get(guestId);if(!l||!bucket)return;
    const src=bucket.guest||(typeof bucket==='object'&&!bucket.host?bucket:null);
    if(!src||typeof src!=='object')return;
    for(const [k,item] of Object.entries(src)){
      if(!item||typeof item!=='object')continue;
      const cand=item.c||item;
      if(!cand||!cand.candidate||l._gIce.has(k))continue;
      l._gIce.add(k);l.ice.push(cand);await mpnIceIn(l);
    }
  }));
  MPN._stops=stops;
  clearInterval(MPN.hb);
  MPN.hb=setInterval(()=>{if(!MPN.closed)fbReq(`${code}/host/ts`,'PUT',Date.now()).catch(()=>{});},30000);
}
async function mpnJoin(code){
  if(!MPN_FB_URL||MPN_FB_URL.includes('YOUR-PROJECT'))throw new Error('blocked');
  MPN.host=false;MPN.roomCode=code;MPN.id='samguk-g'+mpnRand(14);
  const dst=mpnPid(code),l=mpnLink(dst);MPN.links.set(dst,l);
  if(mpnLocal()){l.bc=true;mpnBC();MPN.closed=false;MPN.bc.postMessage({to:dst,from:MPN.id,s:'JOIN'});}
  else{
    await mpnEnsureIce();
    const host=await fbReq(`${code}/host`,'GET');
    if(!host||!host.id){MPN.links.delete(dst);throw new Error('none');}
    MPN.closed=false;
    const cid='dc_'+mpnRand(10),pc=mpnPC(l,MPN.id,'guest');
    mpnWire(l,pc.createDataChannel(cid,{ordered:true}));
    const offer=await pc.createOffer();await pc.setLocalDescription(offer);
    await new Promise(ok=>{
      if(pc.iceGatheringState==='complete')return ok();
      const t=setTimeout(ok,1800);
      const onState=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);pc.removeEventListener('icegatheringstatechange',onState);ok();}};
      pc.addEventListener('icegatheringstatechange',onState);
    });
    await fbReq(`${code}/offers/${MPN.id}`,'PUT',{cid,sdp:{type:pc.localDescription.type,sdp:pc.localDescription.sdp},ts:Date.now()});
    const stopAns=fbWatch(`${code}/answers/${MPN.id}`,async(k,ans)=>{
      const sdp=ans&&ans.sdp?ans.sdp:ans;
      if(!sdp||!sdp.type||!sdp.sdp||l.ready)return;
      await pc.setRemoteDescription(sdp);l.ready=true;await mpnIceIn(l);
    });
    const stopIce=fbWatch(`${code}/ice/${MPN.id}/host`,async(k,item)=>{
      const cand=item&&(item.c||item);
      if(!cand||!cand.candidate||l._hIce.has(k))return;l._hIce.add(k);l.ice.push(cand);await mpnIceIn(l);
    });
    MPN._stops=[stopAns,stopIce];
  }
  await new Promise((ok,no)=>{
    const t0=Date.now(),iv=setInterval(()=>{
      if(l.open){clearInterval(iv);ok();}
      else if(!MPN.links.has(dst)){clearInterval(iv);no(new Error(l._downWhy==='close'||l._downWhy==='kick'?'none':'link'));}
      else if(Date.now()-t0>25000){clearInterval(iv);MPN.links.delete(dst);no(new Error('timeout'));}
    },100);
  });
  // 이어졌으면 접속 정보를 지켜보던 줄은 놓아 준다. 브라우저가 한 서버에 여는 줄은 여섯까지라, 붙들고 있으면 같은 컴퓨터의 다음 사람이 들어오지 못한다
  for(const fn of MPN._stops||[])try{fn();}catch(e){}MPN._stops=[];
  return dst;
}
function mpnStop(){
  MPN.closed=true;clearInterval(MPN.hb);clearTimeout(MPN.re);
  for(const fn of (MPN._stops||[]))try{fn();}catch(e){}
  MPN._stops=[];
  if(MPN.host&&MPN.roomCode&&!mpnLocal())fbReq(`${MPN.roomCode}`,'DELETE',null,true).catch(()=>{});
  for(const l of MPN.links.values()){if(l.bc)MPN.bc.postMessage({to:l.id,from:MPN.id,s:'BYE'});try{l.pc&&l.pc.close();}catch(e){}}
  MPN.links.clear();
  if(MPN.bc){const b=MPN.bc;MPN.bc=null;setTimeout(()=>b.close(),200);}
}
const mpnSend=(id,obj,str)=>{const l=MPN.links.get(id);return !!l&&l.open&&mpnPush(l,obj,str);};
function mpnKick(id){const l=MPN.links.get(id);if(!l)return;if(l.bc)MPN.bc.postMessage({to:l.id,from:MPN.id,s:'BYE'});mpnDown(l,'kick');}
window.addEventListener('pagehide',()=>{if(!MPN.closed)mpnStop();});