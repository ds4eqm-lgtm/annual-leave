/* 지시 12: PC와 모바일 폰이 같은 직원 기록을 씀.
   기록은 이 기기에서 비밀번호로 잠근 뒤(AES-GCM 256, PBKDF2 25만 번) 암호문만 인터넷 저장소에 올립니다.
   자리 이름도 비밀번호에서 만들어, 비밀번호를 모르면 어디 있는지도 모릅니다.
   저장소 주소(AL_SYNC_CFG)는 관리자가 정한 뒤 sync_cfg.js에 넣습니다. 없으면 함께 쓰기는 꺼져 있습니다. */
(function(){
'use strict';
const CFG=()=>window.AL_SYNC_CFG||null;
const BASE=()=>'https://firestore.googleapis.com/v1/projects/'+CFG().projectId+'/databases/(default)/documents/'+CFG().col+'/';
const PART=700000;
const te=new TextEncoder(),td=new TextDecoder();
const b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const ub64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const hex=u=>Array.from(new Uint8Array(u)).map(x=>x.toString(16).padStart(2,'0')).join('');
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}}
let st={};try{st=JSON.parse(ls('al_sync')||'{}')||{}}catch(e){st={}}
function stSave(){ls('al_sync',JSON.stringify(st))}
const devId=st.dev||(st.dev='d'+Math.random().toString(36).slice(2,10));stSave();
const SY=window.SY={ready:()=>!!CFG(),on:()=>!!(st.pw&&CFG()),state:'',pct:0,msg:'',busy:false,applying:false,dirty:!!st.dirty,who:{}};
let key=null,docId='';
async function derive(pw){const h=await crypto.subtle.digest('SHA-256',te.encode('annual-leave-sync|'+pw));docId='s'+hex(h).slice(0,40);
  const base=await crypto.subtle.importKey('raw',te.encode(pw),'PBKDF2',false,['deriveKey']);
  key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:te.encode('al-salt|'+docId),iterations:250000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function gz(u,dir){if(typeof CompressionStream==='undefined')return null;const s=new Blob([u]).stream().pipeThrough(dir?new CompressionStream('gzip'):new DecompressionStream('gzip'));return new Uint8Array(await new Response(s).arrayBuffer())}
async function lock(obj){let raw=te.encode(JSON.stringify(obj)),z=0;const c=await gz(raw,1);if(c){raw=c;z=1}
  const iv=crypto.getRandomValues(new Uint8Array(12));const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,raw));return {iv:b64(iv),ct:b64(ct),z}}
async function unlock(iv,ct,z){let raw=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(iv)},key,ub64(ct)));if(z){const d=await gz(raw,0);if(!d)throw new Error('이 브라우저는 압축 풀기를 못 합니다');raw=d}return JSON.parse(td.decode(raw))}
function show(state,pct,msg){SY.state=state;SY.pct=pct;SY.msg=msg||'';if(typeof window.syncDraw==='function')window.syncDraw()}
async function req(method,path,body,q){const r=await fetch(BASE()+path+'?key='+CFG().apiKey+(q||''),{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,cache:'no-store'});
  if(r.status===404)return null;const j=await r.json().catch(()=>({}));if(!r.ok){const e=new Error((j.error&&j.error.message)||('저장소 응답 '+r.status));e.code=r.status;throw e}return j}
const F=o=>{const f={};for(const k in o){const v=o[k];f[k]=typeof v==='number'?{integerValue:String(v)}:{stringValue:typeof v==='string'?v:JSON.stringify(v)}}return {fields:f}};
const G=(d,k)=>{const f=(d.fields||{})[k];if(!f)return undefined;return f.integerValue!==undefined?+f.integerValue:f.stringValue};
async function pull(){show('받는 중',5,'저장소에서 잠긴 기록을 찾는 중');const m=await req('GET',docId);if(!m)return null;
  const rev=G(m,'rev')||0,n=G(m,'n')||1;let ct='';
  if(G(m,'ct')!==undefined)ct=G(m,'ct');else for(let i=0;i<n;i++){show('받는 중',10+Math.round(70*i/n),'잠긴 기록 '+(i+1)+'/'+n+' 칸 받는 중');const p=await req('GET',docId+'_'+rev+'_'+i);if(!p)throw new Error('기록 조각이 아직 다 올라오지 않았습니다. 잠시 뒤 다시 동기화합니다');ct+=G(p,'d')}
  show('받는 중',85,'비밀번호로 여는 중');let data;try{data=await unlock(G(m,'iv'),ct,G(m,'z'))}catch(e){const x=new Error('비밀번호가 맞지 않습니다 (다른 기기에서 정한 비밀번호와 같아야 합니다)');x.pw=1;throw x}
  let who={};try{who=JSON.parse(G(m,'who')||'{}')}catch(e){}
  return {rev,ut:m.updateTime,data,who,by:G(m,'by')||''}}
async function push(obj,prevRev,prevUt,who){show('올리는 중',10,'이 기기에서 잠그는 중');const L=await lock(obj);const rev=(prevRev||0)+1;
  const parts=[];for(let i=0;i<L.ct.length;i+=PART)parts.push(L.ct.slice(i,i+PART));
  const meta={rev,iv:L.iv,z:L.z,n:parts.length,at:new Date().toISOString(),by:(db.set&&db.set.user)||'이 기기',dev:devId,who};
  if(parts.length===1)meta.ct=parts[0];else for(let i=0;i<parts.length;i++){show('올리는 중',15+Math.round(70*i/parts.length),'잠긴 기록 '+(i+1)+'/'+parts.length+' 칸 올리는 중');await req('PATCH',docId+'_'+rev+'_'+i,F({d:parts[i]}))}
  show('올리는 중',90,'마무리하는 중');
  const q=prevUt?'&currentDocument.updateTime='+encodeURIComponent(prevUt):'&currentDocument.exists=false';
  const r=await req('PATCH',docId,F(meta),q);
  if(prevRev)for(let i=0;i<8;i++)req('DELETE',docId+'_'+prevRev+'_'+i).catch(()=>{});
  return {rev,ut:r&&r.updateTime}}
function localPick(){const d=JSON.parse(JSON.stringify(db));if(d.set)delete d.set.user;return d}
function adopt(data){SY.applying=true;try{const keepUser=db.set&&db.set.user;for(const k of Object.keys(db))delete db[k];Object.assign(db,data);db.set=db.set||{};if(keepUser)db.set.user=keepUser;db.hist=db.hist||[];db.emps=db.emps||[];db.companies=db.companies||[];lsS('al_db',JSON.stringify(db))}finally{SY.applying=false}
  try{render()}catch(e){}try{if(typeof reqCount==='function')reqCount()}catch(e){}}
function seen(who){who=Object.assign({},who||{});const now=Date.now();for(const k in who)if(now-(who[k].t||0)>30*86400000)delete who[k];who[devId]={n:(db.set&&db.set.user)||'이 기기',t:now,k:/Android|iPhone|iPad/i.test(navigator.userAgent)?'모바일 폰':'PC'};return who}
let timer=null,poll=null,running=null;
SY.go=function(force){if(!SY.on())return Promise.resolve();/* 0.289 [💾 저장] 누르기 전(저장 안 한 고침이 있는 동안)에는 받거나 합치지 않음 → 저장하면 그때 올리고 합침 */if(typeof TX!=='undefined'&&TX.on&&TX.n){SY.again=false;setTimeout(()=>SY.go(force),5000);return Promise.resolve()}if(running){SY.again=true;return running}
  running=(async()=>{SY.busy=true;try{if(!key)await derive(st.pw);
    for(let tries=0;tries<4;tries++){
      const R=await pull();
      if(!R){const P=await push(localPick(),0,null,seen({}));st.rev=P.rev;st.ut=P.ut;SY.dirty=st.dirty=false;st.last=new Date().toISOString();stSave();SY.who=seen({});show('동기화됨',100,'이 기기 기록을 잠가서 올렸습니다');return}
      SY.who=R.who||{};
      if(R.rev===st.rev&&!SY.dirty&&!force){st.ut=R.ut;st.last=new Date().toISOString();stSave();show('동기화됨',100,'다른 기기와 같습니다');return}
      if(R.rev!==st.rev){
        if(SY.dirty||!st.rev){show('합치는 중',88,'다른 기기 기록과 이 기기 기록을 합치는 중');const mine=localPick();
          adopt(R.data);let s={add:0,mix:0,uN:0};SY.applying=true;try{s=mergeDb(mine,'sync')}finally{SY.applying=false}
          SY.applying=true;try{lsS('al_db',JSON.stringify(db))}finally{SY.applying=false}try{render()}catch(e){}
          if(s.add||s.uN)toast('다른 기기 기록과 합쳤습니다 (직원 '+s.add+'명, 사용 '+s.uN+'건 더함)',8000);SY.dirty=true;if(typeof dkRecover==='function')setTimeout(()=>dkRecover(true).then(()=>typeof ctRecheckAll==='function'&&ctRecheckAll()),500)}
        else{adopt(R.data);st.rev=R.rev;st.ut=R.ut;st.last=new Date().toISOString();stSave();show('동기화됨',100,(R.by||'다른 기기')+'에서 고친 것을 받았습니다');toast('☁ '+(R.by||'다른 기기')+'에서 고친 기록을 받았습니다',6000);return}}
      try{const P=await push(localPick(),R.rev,R.ut,seen(R.who));st.rev=P.rev;st.ut=P.ut;SY.dirty=st.dirty=false;st.last=new Date().toISOString();stSave();SY.who=seen(R.who);show('동기화됨',100,'올렸습니다');return}
      catch(e){if(e.code===400||e.code===409||e.code===412){continue}throw e}}
    throw new Error('다른 기기와 동시에 고치고 있어 잠시 뒤 다시 동기화합니다')}
  catch(e){show(e.pw?'비밀번호 틀림':'동기화 못 함',0,(e.message||String(e))+(e.pw?'':' (인터넷이 되면 저절로 다시 동기화합니다)'));if(e.pw)key=null}
  finally{SY.busy=false;running=null;if(SY.again){SY.again=false;setTimeout(()=>SY.go(),500)}/* 0.295 동기화가 끝나면 구글 캘린더도 맞춤 (바뀐 게 없으면 아무것도 안 함) */try{if(typeof window.gcSoon==='function')window.gcSoon()}catch(e){}}})();return running};
SY.changed=function(){if(SY.applying||!SY.on())return;SY.dirty=st.dirty=true;stSave();clearTimeout(timer);show('고침 기다림',0,'고친 것을 3초 뒤 올립니다');timer=setTimeout(()=>SY.go(),3000)};
SY.exists=async function(pw){if(!CFG())throw new Error('저장소가 아직 정해지지 않았습니다');await derive(pw);const m=await req('GET',docId);key=null;return !!m};
SY.start=async function(pw){if(!CFG())throw new Error('저장소가 아직 정해지지 않았습니다');if(!pw||pw.length<6)throw new Error('비밀번호는 6자 이상으로 해 주세요');
  const d=st.dev;st={dev:d,pw,rev:0,ut:'',dirty:false};stSave();key=null;docId='';SY.dirty=false;await derive(pw);loop();return SY.go(true)};
SY.stop=function(){const d=st.dev;st={dev:d};stSave();key=null;docId='';clearInterval(poll);show('',0,'')};
/* 0.177 근로계약서 원본·도장 그림도 관리자 기기끼리 동기화: 이 기기에서 한 번 더 잠근(AES-GCM) 암호문만 docId_b<해시>_i 칸에 올림 */
async function bh(id){return 'b'+hex(await crypto.subtle.digest('SHA-256',te.encode(docId+'|'+id))).slice(0,20)}
async function ready(){if(!SY.on())throw new Error('관리자 PC 전송이 꺼져 있습니다');if(!key||!docId)await derive(st.pw)}
SY.blobPut=async function(id,obj){await ready();const L=await lock(obj);const h=await bh(id);const parts=[];for(let i=0;i<L.ct.length;i+=PART)parts.push(L.ct.slice(i,i+PART));
  for(let i=0;i<parts.length;i++)await req('PATCH',docId+'_'+h+'_'+i,F({d:parts[i]}));await req('PATCH',docId+'_'+h,F({iv:L.iv,z:L.z,n:parts.length,at:new Date().toISOString(),dev:devId}));return true};
SY.blobGet=async function(id){await ready();const h=await bh(id);const m=await req('GET',docId+'_'+h);if(!m)return null;const n=G(m,'n')||1;let ct='';
  for(let i=0;i<n;i++){const p=await req('GET',docId+'_'+h+'_'+i);if(!p)return null;ct+=G(p,'d')}return unlock(G(m,'iv'),ct,G(m,'z'))};
SY.blobDel=async function(id){await ready();const h=await bh(id);const m=await req('GET',docId+'_'+h);const n=m?(G(m,'n')||1):1;await req('DELETE',docId+'_'+h).catch(()=>{});for(let i=0;i<n;i++)await req('DELETE',docId+'_'+h+'_'+i).catch(()=>{})};
SY.lastAt=()=>st.last||'';SY.devId=devId;
function loop(){clearInterval(poll);poll=setInterval(()=>{if(SY.on()&&!document.hidden&&!SY.busy)SY.go()},20000)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&SY.on())SY.go()});
window.addEventListener('online',()=>{if(SY.on())SY.go()});
SY.boot=function(){if(SY.on()){SY.go();loop()}};
})();
