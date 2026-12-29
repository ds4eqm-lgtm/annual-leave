/* 공통 고친 이력 (HIST) — 대표님 프로젝트 지침 50, 2026-12-10
   기록을 넣고·고치고·지울 때마다 누가·언제(초까지)·무엇을·바뀌기 전 → 바뀐 뒤 를 남기고
   [◀ 뒤로 되돌리기]·[앞으로 되돌리기 ▶] 와 이력의 어느 시점으로든 [이 고침 전으로 되돌리기] 를 할 수 있게 합니다.
   되돌린 것도 이력에 남고, 이력은 지워지지 않습니다 (되돌림을 다시 되돌릴 수도 있음).

   쓰는 법 (기기 안에 JSON으로 자료를 두는 프로그램):
   HIST.init({
     name:'운행기록부', ns:'lb',             // 이력은 localStorage[ns+'_hist']
     get:()=>자료객체,                        // 지금 자료 (그대로 고쳐도 되는 실제 객체)
     put:(자료,글)=>{저장; 화면 다시 그리기},   // 되돌릴 때 부름
     who:()=>'고친 사람 이름',
     fields:{hire:'입사일',...},               // 칸 이름 한글 (없으면 원래 이름)
     keys:{emps:'직원',...},                   // 묶음 이름 한글
     skip:['set.ui'],                           // 이력에 안 남길 길 (앞부분 일치)
     depth:2,                                   // 이 깊이를 한 기록으로 봄 (기본 2: 묶음 → 한 줄)
     val:(칸,값)=>'보여 줄 글',              // (있으면) 값 대신 보여 줄 글 (예: 고르기 칸의 이름)
     toast:(t,ms)=>{}, max:3000 })
   HIST.mark('무엇을 했는지')   → 저장한 뒤마다 부름. 바로 전 모습과 견줘 바뀐 기록만 남김 (바뀐 게 없으면 안 남김)
   HIST.undoLast()              → ↶ 직전 취소
   HIST.open()                  → 📜 고친 이력 창 (찾기, 줄마다 [이 고침 전으로 되돌리기], 되돌림은 [다시 하기])
   HIST.buttons(el)             → el 안에 [↶ 직전 취소][📜 고친 이력] 단추를 넣음
   HIST.rows / HIST.ui(opts)    → 함께 쓰는 프로그램(자기 이력이 따로 있는 것)도 같은 모양의 창을 쓰게 함
*/
(function(root){
'use strict';
const H={o:null,log:[],last:null,busy:false};
const css='.hst-bg{position:fixed;inset:0;z-index:2147482000;background:rgba(0,0,0,.5);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:12px 0;font-family:inherit}'+
'.hst-box{background:#fff;color:#222;border-radius:14px;padding:14px;max-width:760px;width:96%;font-size:15px;line-height:1.55;box-shadow:0 6px 30px rgba(0,0,0,.3);position:relative}'+
'.hst-box h3{margin:0 0 6px;font-size:19px}.hst-top{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:6px}'+
'.hst-b{font-size:15px;padding:8px 12px;border:0;border-radius:9px;background:#555;color:#fff;cursor:pointer}.hst-b.u{background:#b3541e}.hst-b.g{background:#2e7d32}.hst-b.x{background:#777}'+
'.hst-b:disabled{opacity:.45;cursor:default}.hst-in{font-size:16px;padding:7px;border:1px solid #bbb;border-radius:8px;flex:1;min-width:160px}'+
'.hst-r{border-top:1px solid #e3e3e3;padding:7px 2px}.hst-r.off{opacity:.55}.hst-t{font-size:13px;color:#666}.hst-w{font-weight:700}'+
'.hst-c{font-size:14px;margin:2px 0 2px 8px}.hst-c del{color:#a33;text-decoration:line-through}.hst-c ins{color:#1b6e3c;text-decoration:none;font-weight:700}'+
'.hst-tag{display:inline-block;font-size:12px;color:#fff;border-radius:6px;padding:1px 6px;margin-right:5px;background:#1f5fa0}.hst-tag.add{background:#1b6e3c}.hst-tag.del{background:#b3261e}.hst-tag.undo{background:#666}'+
'.hst-rb{margin-top:4px;display:flex;gap:6px;flex-wrap:wrap}.hst-rb .hst-b{font-size:13px;padding:5px 9px}.hst-bot{display:flex;justify-content:flex-end;margin-top:10px}'+
'.hst-mid{display:flex;justify-content:flex-end;margin:6px 0}.hst-ask{background:#fff3cd;border-radius:8px;padding:8px;margin:6px 0}';
function st(){if(document.getElementById('hst-css'))return;const s=document.createElement('style');s.id='hst-css';s.textContent=css;document.head.appendChild(s)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const clone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
const J=x=>x===undefined?'':JSON.stringify(x);
function toast(t,ms){try{H.o&&H.o.toast?H.o.toast(t,ms||7000):console.log(t)}catch(e){}}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
/* 오후 05시 24분 00초 처럼 초까지 */
H.when=function(t){const d=new Date(t);if(isNaN(d))return '';const p=n=>String(n).padStart(2,'0'),h=d.getHours();
  return d.getFullYear()+'.'+p(d.getMonth()+1)+'.'+p(d.getDate())+' '+(h<12?'오전 ':'오후 ')+p(h%12||12)+'시 '+p(d.getMinutes())+'분 '+p(d.getSeconds())+'초'};

/* ---------- 바뀐 곳 찾기 ---------- */
const isObj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const idArr=a=>Array.isArray(a)&&a.length>0&&a.every(x=>isObj(x)&&x.id!=null&&x.id!=='')&&new Set(a.map(x=>String(x.id))).size===a.length;
function kids(v){if(Array.isArray(v)&&!v.length)return [];if(isObj(v))return Object.keys(v).map(k=>[k,v[k]]);if(idArr(v))return v.map((x,i)=>[{id:x.id},x,i]);return null}
const segKey=s=>typeof s==='object'?'#'+s.id:String(s);
const pstr=p=>p.map(segKey).join('.');
function skipP(p){const s=pstr(p),L=(H.o&&H.o.skip)||[];return L.some(x=>s===x||s.indexOf(x+'.')===0)}
const strip=v=>{const I=(H.o&&H.o.ignore)||[];if(!I.length||!isObj(v))return v;const o={};for(const k in v)if(!I.includes(k))o[k]=v[k];return o};
function diff(a,b,p,out,depth,ix){
  if(J(a)===J(b))return;if(skipP(p))return;if(isObj(a)&&isObj(b)&&J(strip(a))===J(strip(b)))return;
  const ka=a==null?null:kids(a),kb=b==null?null:kids(b);
  if(p.length>=depth||ka===null||kb===null||Array.isArray(a)!==Array.isArray(b)){const c={p,a:clone(a),b:clone(b)};if(ix){if(ix[0]!=null)c.ia=ix[0];if(ix[1]!=null)c.ib=ix[1]}out.push(c);return}
  const m=new Map();ka.forEach(([k,v,i])=>m.set(segKey(k),[k,v,undefined,i,undefined]));kb.forEach(([k,v,i])=>{const s=segKey(k);if(m.has(s)){m.get(s)[2]=v;m.get(s)[4]=i}else m.set(s,[k,undefined,v,undefined,i])});
  m.forEach(([k,va,vb,ia,ib])=>diff(va,vb,p.concat([k]),out,depth,[ia,ib]))}
H.diff=(a,b,depth)=>{const o=[];diff(a,b,[],o,depth||2);return o};

/* 길 따라 값 넣기 (undefined면 지움) */
function getAt(o,p){let c=o;for(const s of p){if(c==null)return undefined;if(typeof s==='object'){c=Array.isArray(c)?c.find(x=>x&&String(x.id)===String(s.id)):undefined}else c=c[s]}return c}
function setAt(o,p,v,ix){if(!p.length)return clone(v);let c=o;
  for(let i=0;i<p.length-1;i++){const s=p[i],nx=p[i+1];let n=typeof s==='object'?(Array.isArray(c)?c.find(x=>x&&String(x.id)===String(s.id)):undefined):c[s];
    if(n==null){n=typeof nx==='object'?[]:{};if(typeof s==='object'){n=Object.assign({id:s.id},n);c.push(n)}else c[s]=n}c=n}
  const s=p[p.length-1];
  if(typeof s==='object'){if(!Array.isArray(c))return o;const i=c.findIndex(x=>x&&String(x.id)===String(s.id));
    if(v===undefined||v===null){if(i>=0)c.splice(i,1)}else if(i>=0)c[i]=clone(v);else if(ix!=null&&ix<=c.length)c.splice(ix,0,clone(v));else c.push(clone(v))}
  else if(v===undefined)delete c[s];else c[s]=clone(v);return o}
H.getAt=getAt;H.setAt=setAt;

/* ---------- 사람이 읽는 글 ---------- */
function fname(k){const F=(H.o&&H.o.fields)||{};return F[k]||k}
function kname(k){const K=(H.o&&H.o.keys)||{};return K[k]||fname(k)}
function nameOf(v){if(H.o&&H.o.brief){try{const r=H.o.brief(v);if(r!=null)return r}catch(e){}}for(const k of ['name','title','nm','label','lot','car','date','d','no','code','memo']){if(v[k]!=null&&v[k]!=='')return String(v[k]).slice(0,60)}return null}
function brief(v,key){if(key!=null&&H.o&&H.o.val&&(v==null||typeof v!=='object')){try{const r=H.o.val(key,v);if(r!=null)return String(r)}catch(e){}}if(H.o&&H.o.brief&&v&&typeof v==='object'){try{const r=H.o.brief(v);if(r!=null)return r}catch(e){}}if(v===undefined||v===null||v==='')return '(없음)';if(typeof v==='boolean')return v?'예':'아니오';
  if(typeof v!=='object'){const s=String(v);return s.length>80?s.slice(0,80)+'…':s}
  if(Array.isArray(v))return v.length&&v.length<=4&&v.every(x=>typeof x==='number')?v.map(x=>Math.round(x*100)/100).join(' / '):v.length+'개';
  for(const k of ['name','title','nm','label','car','date','d','no','code','memo']){if(v[k]!=null&&v[k]!=='')return String(v[k]).slice(0,60)}
  const s=Object.keys(v).filter(k=>typeof v[k]!=='object').slice(0,3).map(k=>fname(k)+' '+brief(v[k])).join(', ');return s||'{…}'}
function where(p,c){const parts=[];let cur=null;try{cur=H.o?H.o.get():null}catch(e){}
  p.forEach((s,i)=>{let v=getAt(cur,p.slice(0,i+1));if(i===p.length-1&&c)v=c.b!=null?c.b:c.a;
    if(isObj(v)){const nm=nameOf(v);parts.push(nm!=null?nm:(typeof s==='object'?'#'+s.id:i===0?kname(s):fname(s)))}
    else parts.push(typeof s==='object'?'#'+s.id:i===0?kname(s):fname(s))});
  return parts.join(' › ')}
/* 한 줄 바뀜을 "칸: 전 → 후" 들로 */
function detail(c){const a=c.a,b=c.b;
  if(isObj(a)&&isObj(b)){const I=(H.o&&H.o.ignore)||[];const ks=[...new Set(Object.keys(a).concat(Object.keys(b)))].filter(k=>!I.includes(k)&&J(a[k])!==J(b[k]));
    return ks.slice(0,12).map(k=>({k:fname(k),a:brief(a[k],k),b:brief(b[k],k)}))}
  const lk=c.p&&c.p.length?c.p[c.p.length-1]:null,kk=typeof lk==='object'?null:lk;return [{k:'',a:brief(a,kk),b:brief(b,kk)}]}
function kindOf(c){return (c.a===undefined||c.a===null)?'add':(c.b===undefined||c.b===null)?'del':'edit'}
H.kindName={add:'넣음',edit:'고침',del:'지움',undo:'되돌림'};

/* ---------- 기기 안 자료용 ---------- */
function K(){return (H.o.ns||'app')+'_hist'}
function load(){try{H.log=JSON.parse(localStorage.getItem(K())||'[]')}catch(e){H.log=[]}}
function save(){const max=H.o.max||3000;if(H.log.length>max)H.log.splice(0,H.log.length-max);
  for(let i=0;i<4;i++){try{localStorage.setItem(K(),JSON.stringify(H.log));return}catch(e){H.log.splice(0,Math.ceil(H.log.length/3))}}}
H.init=function(o){H.o=Object.assign({depth:2,max:3000,who:()=>'이 기기',fields:{},keys:{},skip:[]},o);load();
  try{H.last=clone(H.o.get())}catch(e){H.last=null}return H};
H.who=()=>{try{return H.o.who()||'이 기기'}catch(e){return '이 기기'}};
/* 저장한 뒤 부름: 바뀐 것만 이력에 */
H.mark=function(what,extra){if(!H.o||H.busy)return null;let now;try{now=H.o.get()}catch(e){return null}
  const ch=H.diff(H.last,now,H.o.depth);H.last=clone(now);if(!ch.length)return null;
  const e=Object.assign({id:uid(),t:Date.now(),who:(extra&&extra.who)||H.who(),w:what||'',ch},extra||{});
  if(!e.w)e.w=ch.length===1?H.kindName[kindOf(ch[0])]+': '+where(ch[0].p,ch[0]):ch.length+'곳 고침';
  H.log.push(e);save();try{H.o.onlog&&H.o.onlog(e)}catch(x){}H.paint();return e};
/* 처음 자료를 바꾸지 않고 이력의 기준만 다시 잡음 (다른 기기에서 받아 왔을 때 등) */
H.rebase=function(){try{H.last=clone(H.o.get())}catch(e){}};
function revertSet(list,label,extra){
  if(!list.length){toast('되돌릴 것이 없습니다');return false}
  H.busy=true;let data;try{data=H.o.get();
    list.slice().sort((x,y)=>y.t-x.t).forEach(e=>{for(let i=e.ch.length-1;i>=0;i--){const c=e.ch[i];const r=setAt(data,c.p,c.a,c.ia);if(!c.p.length)data=r}});
    try{H.o.put(data,label)}catch(x){console.error(x)}   /* put 안에서 저장하며 부르는 mark는 건너뜀 */
  }finally{H.busy=false}
  const ids=list.map(e=>e.id);
  const ne=H.mark(label,Object.assign({u:ids},extra||{}));
  if(ne){list.forEach(e=>{e.by=ne.id});save()}
  H.paint();return true}
/* 지침 51·52·53 (2026-12-11): 되돌리기는 두 방향 짝 [◀ 뒤로 되돌리기] [앞으로 되돌리기 ▶], 알림·미리 보기·이력 모두 연월일 시분초 */
H.BK='◀ 뒤로 되돌리기';H.FW='앞으로 되돌리기 ▶';
const origW=w=>String(w||'').replace(/^(↶|◀|↷|▶) ?(직전 취소: |뒤로 되돌림: |다시 하기: |앞으로 되돌림: )?/,'').replace(/ \((그 기록을 고친|처음 고친) 시각 [^)]*\)$/,'');
/* ◀ 뒤로 되돌리기 = 아직 안 되돌린 가장 최근 고침 하나 */
H.backNext=function(){for(let i=H.log.length-1;i>=0;i--){const e=H.log[i];if(e.by||e.u)continue;return e}return null};
/* 앞으로 되돌리기 = 가장 최근에 뒤로 되돌린 것 (그 뒤 새로 고친 것이 있으면 없음) */
H.fwdNext=function(){for(let i=H.log.length-1;i>=0;i--){const e=H.log[i];if(e.by)continue;if(e.fw)continue;if(e.u)return e;return null}return null};
H.origOf=function(u){const L=(u.u||[]).map(id=>H.log.find(x=>x.id===id)).filter(Boolean);return L.length?L.reduce((a,b)=>a.t<b.t?a:b):null};
H.peek=function(){const b=H.backNext(),f=H.fwdNext(),o=f&&H.origOf(f);
  return {b:b?'「'+b.w+'」 (고친 시각 '+H.when(b.t)+')':'',f:f?'「'+origW(f.w)+'」 (처음 고친 시각 '+(o?H.when(o.t):'모름')+', 뒤로 되돌린 시각 '+H.when(f.t)+')':''}};
H.undoLast=function(){const e=H.backNext();if(!e){toast('뒤로 되돌릴 고침이 없습니다');return}
  if(revertSet([e],'◀ 뒤로 되돌림: '+e.w+' (그 기록을 고친 시각 '+H.when(e.t)+')'))toast('◀ 뒤로 되돌렸습니다: '+e.w+'\n그 기록을 고친 시각 '+H.when(e.t)+'\n(다시 살리려면 [앞으로 되돌리기 ▶])',12000)};
H.redoLast=function(){const f=H.fwdNext();if(!f){toast('앞으로 되돌릴 것이 없습니다');return}const o=H.origOf(f),w=origW(f.w);
  if(H.redo(f.id))toast('앞으로 되돌렸습니다 ▶ '+w+'\n처음 고친 시각 '+(o?H.when(o.t):'모름')+' · 뒤로 되돌린 시각 '+H.when(f.t),12000)};
/* 이 고침 전으로 되돌리기 = 그 고침과 그 뒤 고침(아직 안 되돌린 것) 모두 */
H.toPoint=function(id){const i=H.log.findIndex(e=>e.id===id);if(i<0)return;
  const list=H.log.slice(i).filter(e=>!e.by&&!e.u);const e=H.log[i];
  return revertSet(list,'↶ 되돌림 ('+list.length+'가지): '+H.when(e.t)+' 「'+e.w+'」 전으로')};
/* 되돌림 다시 하기 = 되돌림 고침을 되돌림 */
H.redo=function(id){const e=H.log.find(x=>x.id===id);if(!e||e.by)return false;const o=H.origOf(e);
  const r=revertSet([e],'▶ 앞으로 되돌림: '+origW(e.w)+' (처음 고친 시각 '+(o?H.when(o.t):'모름')+', 뒤로 되돌린 시각 '+H.when(e.t)+')',{fw:1});
  if(r)(e.u||[]).forEach(u=>{const x=H.log.find(y=>y.id===u);if(x)delete x.by});save();H.paint();return r};

/* ---------- 창 ---------- */
function confirmBox(msg,yes){return new Promise(res=>{st();const bg=document.createElement('div');bg.className='hst-bg';bg.style.zIndex='2147482500';bg.style.alignItems='center';
  bg.innerHTML='<div class="hst-box" style="max-width:440px"><div style="white-space:pre-line">'+esc(msg)+'</div><div class="hst-top" style="margin-top:12px;justify-content:flex-end"><button class="hst-b u" data-y>'+esc(yes||'네')+'</button><button class="hst-b x" data-n>아니요</button></div></div>';
  document.body.appendChild(bg);bg.querySelector('[data-y]').onclick=()=>{bg.remove();res(true)};bg.querySelector('[data-n]').onclick=()=>{bg.remove();res(false)}})}
H.confirm=confirmBox;
/* 이력 줄 그리기 (자기 이력 모양이 다른 프로그램도 rows로 넘겨 쓰면 됨)
   row = {id,t,who,w,kind,ch:[{where,k,a,b}],undone:bool,isUndo:bool,canUndo:bool,canRedo:bool} */
function rowHtml(r){const tag=r.isUndo?'undo':(r.kind||'edit');
  const det=(r.ch||[]).slice(0,10).map(c=>'<div class="hst-c">'+(c.where?esc(c.where)+(c.k?' › ':': '):'')+(c.k?esc(c.k)+': ':'')+'<del>'+esc(c.a)+'</del> → <ins>'+esc(c.b)+'</ins></div>').join('')+((r.ch||[]).length>10?'<div class="hst-c">… 그 밖에 '+(r.ch.length-10)+'곳</div>':'');
  return '<div class="hst-r'+(r.undone?' off':'')+'"><span class="hst-tag '+tag+'">'+(r.isFwd?'앞으로':r.isUndo?'뒤로':H.kindName[r.kind]||'고침')+'</span><span class="hst-w">'+esc(r.w)+'</span>'+(r.undone?' <span class="hst-t">(되돌려짐)</span>':'')+
   '<div class="hst-t">'+esc(H.when(r.t))+' · '+esc(r.who||'이름 없음')+'</div>'+det+
   '<div class="hst-rb">'+(r.canUndo?'<button class="hst-b u" data-to="'+esc(r.id)+'" title="이 고침과 그 뒤에 고친 것을 모두 그 전 모습으로 되돌립니다">◀ 이 고침 전으로 뒤로 되돌리기</button>':'')+(r.canRedo?'<button class="hst-b g" data-re="'+esc(r.id)+'" title="뒤로 되돌린 것을 다시 앞으로 돌려 살립니다">이것 앞으로 되돌리기 ▶</button>':'')+'</div></div>'}
H.rowHtml=rowHtml;
/* 함께 쓰는 이력(다른 기기가 쓴 것 포함): 되돌려진 줄은 뒤에서부터 u 로 셈 */
H.undoneOf=function(log){const S=new Set();for(let i=log.length-1;i>=0;i--){const y=log[i];if(S.has(y.id))continue;(y.u||[]).forEach(id=>S.add(id))}return S};
H.rowsFrom=function(log){const U=H.undoneOf(log);return log.slice().reverse().map(e=>Object.assign(myRow(e),{undone:U.has(e.id),canUndo:!U.has(e.id)&&!e.u,canRedo:!!e.u&&!e.fw&&!U.has(e.id)}))};
/* 그 줄과 그 뒤 줄 가운데 효과가 남은 것 (서로 되돌린 짝은 뺌) */
H.since=function(log,id){const i=log.findIndex(e=>e.id===id);if(i<0)return [];const R=log.slice(i),ids=new Set(R.map(e=>e.id)),pair=new Set();
  R.forEach(y=>(y.u||[]).forEach(t=>{if(ids.has(t)){pair.add(t);pair.add(y.id)}}));return R.filter(e=>!pair.has(e.id))};
/* entries 를 최근 것부터 바뀌기 전 값으로 되돌린 자료 */
H.reverse=function(data,entries){entries.slice().sort((x,y)=>y.t-x.t).forEach(e=>{for(let i=e.ch.length-1;i>=0;i--){const c=e.ch[i];const r=setAt(data,c.p,c.a,c.ia);if(!c.p.length)data=r}});return data};
H.newEntry=function(what,ch,extra){const e=Object.assign({id:uid(),t:Date.now(),who:H.who(),w:what||'',ch},extra||{});
  if(!e.w)e.w=ch.length===1?H.kindName[kindOf(ch[0])]+': '+where(ch[0].p,ch[0]):ch.length+'곳 고침';return e};
function myRows(){return H.log.slice().reverse().map(e=>myRow(e))}
function myRow(e){const kinds=new Set(e.ch.map(kindOf));
  return {id:e.id,t:e.t,who:e.who,w:e.w,kind:kinds.size===1?[...kinds][0]:'edit',isUndo:!!e.u,isFwd:!!e.fw,undone:!!e.by,canUndo:!e.by&&!e.u,canRedo:!!e.u&&!e.by&&!e.fw,
    ch:e.ch.reduce((L,c)=>{const wh=kindOf(c)!=='edit'&&c.p.length>1&&isObj(c.a!=null?c.a:c.b)?where(c.p.slice(0,-1)):where(c.p,c);detail(c).forEach(d=>L.push({where:wh,k:d.k,a:d.a,b:d.b}));return L},[])}}
/* 일반 창: opts={title, rows:()=>[], onUndoLast, onTo(id), onRedo(id), note} */
H.ui=function(opts){st();const old=document.getElementById('hst-win');if(old)old.remove();
  const bg=document.createElement('div');bg.className='hst-bg';bg.id='hst-win';let f='',n=200;
  const close=()=>{bg.remove()};
  const draw=()=>{const all=opts.rows();const L=all.filter(r=>!f||(r.w+' '+r.who+' '+JSON.stringify(r.ch||[])+' '+H.when(r.t)).includes(f));
    const show=L.slice(0,n);let html='';const per=Math.max(6,Math.floor((window.innerHeight||700)/110));
    show.forEach((r,i)=>{html+=rowHtml(r);if(i&&i%per===0)html+='<div class="hst-mid"><button class="hst-b x" data-close>닫기 ✕</button></div>'});
    bg.querySelector('.hst-list').innerHTML=html||'<div class="hst-r hst-t">'+(f?'찾는 이력이 없습니다':'아직 고친 이력이 없습니다')+'</div>';
    bg.querySelector('.hst-cnt').textContent='모두 '+all.length+'건'+(f?' · 찾은 것 '+L.length+'건':'')+(L.length>n?' · 처음 '+n+'건만 보임':'');
    const more=bg.querySelector('.hst-more');more.style.display=L.length>n?'':'none';
    const ul=bg.querySelector('[data-last]');ul.disabled=!all.some(r=>r.canUndo);
    bg.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);
    bg.querySelectorAll('[data-to]').forEach(b=>b.onclick=async()=>{const r=all.find(x=>x.id===b.dataset.to);const k=all.filter(x=>x.canUndo&&x.t>=r.t).length;
      const K=all.filter(x=>x.canUndo&&x.t>=r.t).sort((a,b)=>b.t-a.t);
      if(!await confirmBox('아래 고침이 뒤로 되돌아갑니다 (최근 것부터):\n'+K.slice(0,30).map(x=>'· '+H.when(x.t)+'  「'+x.w+'」').join('\n')+(K.length>30?'\n… 그 밖에 '+(K.length-30)+'가지':'')+'\n\n되돌린 것도 이력에 초까지 남고, [앞으로 되돌리기 ▶]로 다시 살릴 수 있습니다.','◀ 뒤로 되돌리기'))return;
      await opts.onTo(r.id);draw()});
    bg.querySelectorAll('[data-re]').forEach(b=>b.onclick=async()=>{const r=all.find(x=>x.id===b.dataset.re);if(!await confirmBox('뒤로 되돌렸던 것을 앞으로 되돌려 다시 살릴까요?\n\n뒤로 되돌린 시각 '+H.when(r&&r.t)+'\n「'+(r?r.w:'')+'」','앞으로 되돌리기 ▶'))return;await opts.onRedo(b.dataset.re);draw()});
    const pk=bg.querySelector('.hst-pk');if(pk){const p=opts.peek?opts.peek():{b:'',f:''};pk.innerHTML='<div>◀ 뒤로 되돌리기를 누르면: '+(p.b?'<b>'+esc(p.b)+'</b> → 이것이 되돌아갑니다':'되돌릴 것 없음')+'</div><div>앞으로 되돌리기 ▶를 누르면: '+(p.f?'<b>'+esc(p.f)+'</b> → 이것이 다시 살아납니다':'앞으로 돌릴 것 없음')+'</div>'}
    const fb=bg.querySelector('[data-fwd]');if(fb){fb.style.display=opts.onFwd?'':'none';fb.disabled=!(opts.peek&&opts.peek().f)}};
  bg.innerHTML='<div class="hst-box"><div class="hst-top"><h3 style="flex:1">📜 '+esc(opts.title||'고친 이력')+'</h3><button class="hst-b x" data-close>닫기 ✕</button></div>'+
   '<div class="hst-t" style="margin-bottom:6px">'+esc(opts.note||'넣고·고치고·지운 것이 모두 남습니다. 누가·언제(초까지)·무엇을, 바뀌기 전(빨강) → 바뀐 뒤(초록). [↶ 이 고침 전으로 되돌리기]는 그 고침과 그 뒤 고침을 한꺼번에 되돌립니다.')+'</div>'+
   '<div class="hst-top"><button class="hst-b u" data-last title="아직 되돌리지 않은 가장 최근 고침 하나를 뒤로 되돌립니다">◀ 뒤로 되돌리기</button><button class="hst-b g" data-fwd title="뒤로 되돌린 것을 다시 앞으로 돌려 살립니다">앞으로 되돌리기 ▶</button><input class="hst-in" placeholder="찾기: 이름·번호·날짜·고친 사람" autocomplete="off"><span class="hst-t hst-cnt"></span></div>'+
   '<div class="hst-t hst-pk" style="margin:0 0 6px;line-height:1.5"></div><div class="hst-list"></div><div class="hst-mid"><button class="hst-b hst-more">더 보기</button></div><div class="hst-bot"><button class="hst-b x" data-close>닫기 ✕</button></div></div>';
  document.body.appendChild(bg);
  bg.querySelector('.hst-in').oninput=e=>{f=e.target.value.trim();draw()};
  bg.querySelector('.hst-more').onclick=()=>{n+=200;draw()};
  bg.querySelector('[data-last]').onclick=async()=>{const r=opts.rows().find(x=>x.canUndo);if(!r)return;
    if(!await confirmBox('뒤로 되돌릴까요? 아래 고침이 되돌아갑니다.\n\n고친 시각 '+H.when(r.t)+'\n「'+r.w+'」','◀ 뒤로 되돌리기'))return;await opts.onUndoLast();draw()};
  bg.querySelector('[data-fwd]').onclick=async()=>{if(!opts.onFwd)return;const p=opts.peek?opts.peek():{f:''};if(!p.f)return;
    if(!await confirmBox('앞으로 되돌릴까요? 아래 것이 다시 살아납니다.\n\n'+p.f,'앞으로 되돌리기 ▶'))return;await opts.onFwd();draw()};
  bg.addEventListener('click',e=>{if(e.target===bg)close()});draw();return {close,draw}};
H.open=function(){return H.ui({title:(H.o.name?H.o.name+' ':'')+'고친 이력',rows:myRows,onUndoLast:()=>H.undoLast(),onFwd:()=>H.redoLast(),peek:()=>H.peek(),onTo:id=>H.toPoint(id),onRedo:id=>H.redo(id)})};
/* 단추 두 개 넣기 */
H.btns=[];
H.buttons=function(el,cls){if(!el)return;st();const a=document.createElement('button'),b=document.createElement('button'),c=document.createElement('button');
  a.type=b.type=c.type='button';a.className=b.className=c.className=cls||'hst-b';a.classList.add('u');c.classList.add('g');a.textContent=H.BK;c.textContent=H.FW;b.textContent='📜 고친 이력';
  a.setAttribute('data-tip','[◀ 뒤로 되돌리기] 바로 전에 넣거나 고치거나 지운 것 하나를 되돌립니다. 누르면 무엇이 언제(연월일 시분초) 고친 것인지 먼저 보여 주고 묻습니다. 되돌린 것도 이력에 초까지 남고 [앞으로 되돌리기 ▶]로 다시 살릴 수 있습니다.');
  c.setAttribute('data-tip','[앞으로 되돌리기 ▶] 뒤로 되돌린 것을 다시 앞으로 돌려 살립니다. 누르면 무엇이 살아나는지와 처음 고친 시각·뒤로 되돌린 시각(초까지)을 먼저 보여 주고 묻습니다. 누른 것도 이력에 초까지 남습니다. 뒤로 되돌린 뒤 새로 고치면 앞으로 돌릴 것은 사라집니다.');
  c.onclick=async()=>{const p=H.peek();if(!p.f){toast('앞으로 되돌릴 것이 없습니다');return}
    if(!await confirmBox('앞으로 되돌릴까요? 아래 것이 다시 살아납니다.\n\n'+p.f,'앞으로 되돌리기 ▶'))return;H.redoLast()};
  b.setAttribute('data-tip','누가·언제(초까지)·무엇을 넣고 고치고 지웠는지, 바뀌기 전 → 바뀐 뒤를 모두 봅니다. 어느 줄이든 [↶ 이 고침 전으로 되돌리기]로 그때 모습으로 돌릴 수 있습니다.');
  a.onclick=async()=>{const e=H.backNext();if(!e){toast('뒤로 되돌릴 고침이 없습니다');return}
    if(!await confirmBox('뒤로 되돌릴까요? 아래 고침이 되돌아갑니다.\n\n고친 시각 '+H.when(e.t)+'\n「'+e.w+'」','◀ 뒤로 되돌리기'))return;H.undoLast()};
  b.onclick=()=>H.open();el.appendChild(a);el.appendChild(c);el.appendChild(b);H.btns.push([a,c]);H.paint()};
H.paint=function(){const p=H.peek();H.btns.forEach(([a,c])=>{a.disabled=!p.b;a.title=p.b?'누르면 되돌아감: '+p.b:'';c.disabled=!p.f;c.title=p.f?'누르면 다시 살아남: '+p.f:''})};
root.HIST=H;
})(typeof window!=='undefined'?window:this);
