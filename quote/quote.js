/* 계단 데코타일 시공 견적서 — 대표님 프로젝트 (Ver 0.1 · 0.11 · 0.12 · 0.13 · 0.14 · 0.15 · 0.16 · 0.17 · 0.18 · 0.19 · 0.20, 2026-12-11) */
'use strict';
const VER='0.26'; /* Ver 0.26 (2026-12-29 대표님 지시): 대표님 전용 판은 회사 정보·단가가 저절로 들어감 */ /* Ver 0.25 (2026-12-29 대표님 지시): 누르면 바로 설치되는 주소. 공개 주소에 올리므로 회사 정보·단가는 비우고, 처음 한 번 설정 코드(대표님께만 드림)로 넣음 */ /* Ver 0.24 (2026-12-24 대표님 지시, 모든 프로그램): 저장하지 않고 닫으려 하면 "⚠ 저장하지 않고 닫으려고 합니다" (공통 SAVEWARN) · Ver 0.23 (2026-12-21 대표님 지시, 모든 프로그램): 업데이트해도 관리자 비밀번호 다시 묻지 않기, 지문 그대로 */ /* Ver 0.22 (2026-12-16 대표님 지시, 모든 프로그램): 버전 표기를 'Ver 0.22'처럼 (V 대문자·er 소문자·한 칸 띄움) */ /* Ver 0.21 (2026-12-14 대표님 지시, 모든 프로그램): 새 판이 있으면 오른쪽 위 [⟳ 업데이트] 단추가 빨강·노랑으로 깜빡임 */
const OFFICIAL='https://ds4eqm-lgtm.github.io/annual-leave/quote/';
const ICON_V='2';
const LIVE=location.protocol==='https:';
const APP=window.ALApp||null; /* Ver 0.14 모바일 폰 앱 안에서 열림 */
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function lsG(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lsS(k,v){try{localStorage.setItem(k,v)}catch(e){}}
const p2=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const won=n=>(Math.round(+n||0)).toLocaleString('ko-KR');
const num=v=>{const x=parseFloat(String(v==null?'':v).replace(/[^\d.\-]/g,''));return isFinite(x)?x:0};
const fmtQ=n=>{n=Math.round(n*100)/100;return n.toLocaleString('ko-KR',{maximumFractionDigits:2})};
const hms=t=>{const d=new Date(t),h=d.getHours();return d.getFullYear()+'.'+p2(d.getMonth()+1)+'.'+p2(d.getDate())+' '+(h<12?'오전 ':'오후 ')+p2(h%12||12)+'시 '+p2(d.getMinutes())+'분 '+p2(d.getSeconds())+'초'};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- 기본 단가: Ver 0.25부터 공개판에는 비워 둠 (대표님 단가·회사 정보는 기기에만, 설정 코드로 넣음) ---------- */
const DEF_P={
  base:0,       /* 기본 시공비 (시공 노임 기본) */
  baseMode:'min',    /* min: 시공비 합이 기본보다 적으면 기본으로 맞춤 / add: 기본 + 평당 / off */
  perPy:0,       /* 바닥 평당 시공 노임 */
  perStep:0,     /* 계단 칸당 (참 포함, 시공+자재, 1200 기준) */
  perFloor:0,   /* 계단 층당 */
  stepsPerFloor:18,  /* 한 층 칸 수 (약 16~20) */
  pyPerFloor:6,      /* 한 층 평수 */
  width:1200,
  /* Ver 0.11 (대표님 두 번째 지시) */
  widthPrices:[{w:1200,p:0}],   /* 이 폭까지 칸당 단가. 가장 넓은 것보다 넓으면 폭에 비례 */
  widthOpts:[900,1000,1200,1500],
  tileTypes:[{name:'450각',add:0},{name:'600각',add:0},{name:'우드',add:0}],
  nonsTypes:[{name:'고무',add:0,inc:true},{name:'알루미늄',add:0},{name:'브라스(황동)',add:0},{name:'텅스텐',add:0},{name:'접착식',add:0}],
  removePerStep:0,removePerPy:0,brassRmPerStep:0,waxPerPy:0,
  landMode:'inc',landPerPy:0,
  travelOpts:[]
};
/* 자재: 계단 몫은 계단 단가에 포함(수량만), 바닥 몫은 [자재 포함]이면 단가로 받음
   fEvery 평마다 fQty 개 (바닥), sBasis(py 계단 평 / step 칸 / floor 층) sEvery마다 sQty 개, ceil 올림 */
const DEF_M=[
  {id:'tile',name:'데코타일',spec:'',unit:'평',price:0,fEvery:1,fQty:1,sBasis:'py',sEvery:1,sQty:1,ceil:false},
  {id:'bond',name:'비온돌 접착제',spec:'10kg',unit:'통',price:0,fEvery:8,fQty:1,sBasis:'py',sEvery:8,sQty:1,ceil:true,guess:true},
  {id:'nons',name:'논슬립',spec:'1200',nonsOnly:true,unit:'개',price:0,fEvery:0,fQty:0,sBasis:'step',sEvery:1,sQty:1,ceil:true},
  {id:'sil',name:'실리콘',spec:'',unit:'개',price:0,fEvery:0,fQty:0,sBasis:'floor',sEvery:1,sQty:3,ceil:true},
  {id:'o5',name:'유성본드 (오공본드)',spec:'3kg (논슬립 접착 포함)',unit:'통',price:0,fEvery:0,fQty:0,sBasis:'floor',sEvery:1,sQty:1,sEveryNo:1.5,ceil:true}
];
const DEF_C=[
  {id:'kkase',name:'오늘까세',biz:'',ceo:'',addr:'',tel:''},
  {id:'sero',name:'주식회사 새로고침',biz:'',ceo:'',addr:'',tel:''},
  {id:'hyundai',name:'현대상사 인더스트리 주식회사',biz:'',ceo:'',addr:'',tel:''}
];
const clone=x=>JSON.parse(JSON.stringify(x));
const FOOT_DEF='반품시에는 영수증(카드전표 포함) 필요합니다.';
const PRIV=null; /*PRIV*/ /* Ver 0.26: 대표님 전용 판에만 회사 정보·단가가 들어감 (공개판은 null) */
let db=load();
/* Ver 0.26 (2026-12-29 대표님 지시: 설정 코드 붙여 넣기 없이 저절로) 대표님 전용 판을 한 번 열면 비어 있는 칸만 채워 이 기기에 저장. 뒤에 공개판 업데이트가 와도 저장된 값은 남음 */
(function(){if(!PRIV||db.privDone)return;const P=PRIV.p||{};Object.keys(P).forEach(k=>{const v=db.p[k];const empty=Array.isArray(v)?(!v.length||v.every(x=>x&&typeof x==='object'?!(num(x.p)>0):!(num(x)>0))):!(num(v)>0);if(empty)db.p[k]=clone(P[k])});
  (PRIV.comps||[]).forEach(x=>{let c=db.comps.find(c=>c.id===x.id);if(!c){c={id:x.id,name:x.name||x.id,foot:FOOT_DEF};db.comps.push(c)}['biz','ceo','addr','tel','acct'].forEach(k=>{if(!c[k]&&x[k])c[k]=x[k]})});
  db.privDone=Date.now();store()})();
function load(){let d=null;try{d=JSON.parse(lsG('cq_db')||'null')}catch(e){}
  if(!d||typeof d!=='object')d={};d.v=1;d.p=Object.assign(clone(DEF_P),d.p||{});d.mats=Array.isArray(d.mats)&&d.mats.length?d.mats:clone(DEF_M);
  d.comps=Array.isArray(d.comps)&&d.comps.length?d.comps:clone(DEF_C);d.quotes=Array.isArray(d.quotes)?d.quotes:[];d.adm=d.adm||null;d.comps.forEach(c=>{const df=DEF_C.find(x=>x.id===c.id)||{};['biz','ceo','addr','tel','acct'].forEach(k=>{if(!c[k]&&df[k])c[k]=df[k]});if(c.foot==null)c.foot=FOOT_DEF;if(c.acct==null)c.acct=''});d.title=(!d.title||d.title==='데코타일 시공 견적서'||d.title==='데코타일 계단 견적서')?'계단 데코타일 시공 견적서':d.title;return d}
function store(){lsS('cq_db',JSON.stringify(db))}
function save(what){store();try{HIST.mark(what)}catch(e){}jobSay(what,100)}

/* ---------- 지금 하는 일 (지침 31) ---------- */
let jobTimer=null;
function jobSay(t,pct){$('#jobT').textContent=(pct>=100?'✔ ':'⟳ ')+t+(pct>=0&&pct<100?' '+Math.round(pct)+'%':'');$('#jobB').style.width=Math.max(0,Math.min(100,pct||0))+'%';
  clearTimeout(jobTimer);if(pct>=100)jobTimer=setTimeout(()=>{$('#jobT').textContent='마지막으로 한 일: '+t+' · '+hms(Date.now())},4000)}
/* 메모리 % (지침 36) */
function memDraw(){let t='';try{const m=performance.memory;if(m)t='앱 작업 공간 '+Math.round(m.usedJSHeapSize/m.jsHeapSizeLimit*100)+'%';else t='앱 작업 공간 '+Math.round(JSON.stringify(db).length/1024)+'KB 사용'}catch(e){}$('#mem').textContent=t}
setInterval(memDraw,5000);
/* 현재 접속자 (지침 22): 견적서는 기기마다 따로 저장하므로 이 기기만 */
function onlineDraw(){$('#online').innerHTML='<span class="chip" data-tip="지금 이 프로그램을 쓰는 사람입니다. 견적서는 기기마다 따로 저장되어 이 기기만 보입니다.">🟢 지금 접속: '+esc(lsG('cq_who')||'이 기기')+'</span>'}

/* ---------- 안내 띠 ---------- */
let toastT=null;
function toast(t,ms){$('#toastT').textContent=t;$('#toast').style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>$('#toast').style.display='none',Math.max(ms||7000,5000))}
$('#toastX').onclick=()=>$('#toast').style.display='none';

/* ---------- 창 ---------- */
let sOpenAt=0;
function openS(html,wire){const b=$('#sbox');b.innerHTML='<div class="sbtop"><button class="btn gray sm" data-x>닫기 ✕</button></div>'+html+'<div class="foot"><button class="btn gray" data-x>닫기 ✕</button></div>';
  $('#sbg').style.display='flex';sOpenAt=Date.now();b.querySelectorAll('[data-x]').forEach(x=>x.onclick=closeS);if(wire)wire(b);sxMore();window.scrollTo(0,window.scrollY)}
function closeS(){$('#sbg').style.display='none';$('#sbox').innerHTML=''}
$('#sbg').addEventListener('mousedown',e=>{if(e.target.id==='sbg'&&Date.now()-sOpenAt>800)closeS()});
/* 긴 창: 화면 길이마다 [닫기] (지침 46) */
function sxMore(){const b=$('#sbox');b.querySelectorAll('.sxm').forEach(x=>x.remove());const H=b.scrollHeight,h=innerHeight;if(H<h*2)return;
  const kids=Array.from(b.children);let acc=0;kids.forEach(k=>{acc+=k.offsetHeight;if(acc>h){acc=0;const d=document.createElement('div');d.className='sbtop sxm';d.innerHTML='<button class="btn gray sm">닫기 ✕</button>';d.firstChild.onclick=closeS;k.after(d)}})}
function confirmBox(msg,ok){return new Promise(res=>{openS('<div style="white-space:pre-wrap;font-size:16px">'+esc(msg)+'</div><div class="foot"><button class="btn" id="cfOk">'+esc(ok||'네')+'</button><button class="btn gray" id="cfNo">아니요</button></div>',b=>{b.querySelector('#cfOk').onclick=()=>{closeS();res(true)};b.querySelector('#cfNo').onclick=()=>{closeS();res(false)}})})}

/* ---------- 계산 ---------- */
function qOf(){return cur}
function PP(q){return Object.assign(clone(DEF_P),q.p||{})}
function landPy(q){return (q.lands||[]).reduce((a,l)=>a+num(l.w)*num(l.h)*(num(l.n)||0)/3.3058,0)}
function stairInfo(q){const P=PP(q),fl=num(q.floors);let st=num(q.steps);if(!st&&fl)st=fl*P.stepsPerFloor;
  const spy=fl?fl*P.pyPerFloor:(st?st/P.stepsPerFloor*P.pyPerFloor:0);const flo=fl||(st?st/P.stepsPerFloor:0);const lp=landPy(q);return {fl:flo,st,spy:spy+lp,stairPy:spy,lp,flIn:fl}}
function widthPrice(P,w){const L=(P.widthPrices||[]).filter(r=>r.w>0&&r.p>0).sort((a,b)=>a.w-b.w);if(!L.length)return {p:P.perStep,est:false};
  for(const r of L)if(w<=r.w)return {p:r.p,est:false,upto:r.w};const m=L[L.length-1];return {p:Math.round(m.p*w/m.w/100)*100,est:true,base:m}}
function matQty(m,q){const S=stairInfo(q),F=num(q.py);const r=x=>m.ceil?Math.ceil(x-1e-9):Math.round(x*100)/100;
  const sb={py:S.spy,step:S.st,floor:S.fl}[m.sBasis]||0;const noN=q.nons==='0';const ev=noN&&m.sEveryNo>0?m.sEveryNo:m.sEvery;
  const s=(m.nonsOnly&&noN)?0:(ev>0&&m.sQty>0&&sb>0?r(sb/ev*m.sQty):0);
  const f=m.fEvery>0&&m.fQty>0&&F>0?r(F/m.fEvery*m.fQty):0;
  const bn={py:'계단 평',step:'계단 칸',floor:'계단 층'}[m.sBasis];
  const how=[(m.nonsOnly&&noN)?'논슬립 안 붙임':ev>0&&m.sQty>0?bn+' '+fmtQ(ev)+'마다 '+fmtQ(m.sQty)+m.unit+(m.sEveryNo>0?(noN?' (논슬립 안 붙여 '+fmtQ(m.sEveryNo)+'층마다)':' (논슬립 안 붙이면 '+fmtQ(m.sEveryNo)+'층마다)'):''):'',m.fEvery>0&&m.fQty>0?'바닥 '+fmtQ(m.fEvery)+'평마다 '+fmtQ(m.fQty)+m.unit:''].filter(Boolean).join(' · ')+(m.ceil?' (올림)':'')+(m.guess?' ※ 추정 기준, 설정에서 고쳐 주세요':'');
  return {s,f,how}}
function calc(q){const P=PP(q),L=[],S=stairInfo(q),F=num(q.py);let labor=0;const TBD=[];
  const tile=(P.tileTypes||[]).find(t=>t.name===q.tile),nt=(P.nonsTypes||[]).find(t=>t.name===q.nonsT);
  const w=num(q.width)||P.width,wp=widthPrice(P,w);
  if(S.st>0||S.fl>0){
    if(q.stairMode==='floor'){const n=S.flIn||Math.round(S.fl*100)/100;L.push({name:'계단 데코타일 시공 (층당 어림)',spec:(q.tile||'')+', 폭 '+w+'mm',qty:n,unit:'층',price:P.perFloor,note:'약 '+P.stepsPerFloor+'칸·'+P.pyPerFloor+'평/층, 폭 1200 이내 기준'})}
    else L.push({name:'계단 데코타일 시공',spec:(q.tile?q.tile+', ':'')+'폭 '+w+'mm',qty:S.st,unit:'칸',price:wp.p,note:'시공+자재'+(P.landMode==='inc'?', 참 포함':'')+(wp.est?' · '+wp.base.w+'보다 넓어 폭 비례':'')});
    labor+=L[L.length-1].qty*L[L.length-1].price;
    const cnt=q.stairMode==='floor'?S.st:L[L.length-1].qty;
    if(tile&&tile.add>0){L.push({name:'데코타일 '+tile.name+' 추가금',spec:'',qty:cnt,unit:'칸',price:tile.add,note:''})}
    if(q.nons!=='0'&&nt&&!nt.inc){L.push({name:'논슬립 '+nt.name,spec:'칸당 추가',qty:cnt,unit:'칸',price:nt.add,note:'',miss:!(nt.add>0)});if(!(nt.add>0))TBD.push('논슬립 '+nt.name+' 칸당 추가금')}
    if(q.method==='remove'){L.push({name:'계단 기존 바닥 철거',spec:'',qty:cnt,unit:'칸',price:P.removePerStep,note:'',miss:!(P.removePerStep>0)});if(!(P.removePerStep>0))TBD.push('계단 철거 칸당')}
    if(q.brass==='sep'){L.push({name:'기존 브라스(황동) 논슬립 철거',spec:'',qty:cnt,unit:'칸',price:P.brassRmPerStep,note:'철거 별도',miss:!(P.brassRmPerStep>0)});if(!(P.brassRmPerStep>0))TBD.push('브라스 논슬립 철거 칸당')}
  }
  if(S.lp>0&&P.landMode==='py'){L.push({name:'참 데코타일 시공',spec:(q.lands||[]).filter(l=>num(l.n)>0).map(l=>(l.name||'참')+' '+l.w+'×'+l.h+'m×'+l.n).join(', '),qty:Math.round(S.lp*100)/100,unit:'평',price:P.landPerPy,note:''});labor+=S.lp*P.landPerPy}
  if(F>0){L.push({name:'바닥 데코타일 시공 노임',spec:q.tile||'',qty:F,unit:'평',price:P.perPy,note:''});labor+=F*P.perPy;
    if(q.method==='remove'){L.push({name:'바닥 기존 바닥 철거',spec:'',qty:F,unit:'평',price:P.removePerPy,note:'',miss:!(P.removePerPy>0)});if(!(P.removePerPy>0))TBD.push('바닥 철거 평당')}}
  if(q.wax==='1'){const wp2=Math.round((S.spy+F)*100)/100;if(wp2>0){L.push({name:'왁스',spec:'계단·참'+(F>0?'·바닥':''),qty:wp2,unit:'평',price:P.waxPerPy,note:'',miss:!(P.waxPerPy>0)});if(!(P.waxPerPy>0))TBD.push('왁스 평당')}}
  if(P.baseMode==='add'&&(labor>0))L.unshift({name:'기본 시공비',spec:'시공 노임 기본',qty:1,unit:'식',price:P.base,note:''});
  else if(P.baseMode==='min'&&labor>0&&labor<P.base)L.push({name:'기본 시공비 맞춤',spec:'최소 '+won(P.base)+'원',qty:1,unit:'식',price:P.base-labor,note:'시공비가 기본보다 적어 맞춤'});
  if(num(q.travel)>0)L.push({name:'지방 경비',spec:'출장',qty:1,unit:'식',price:num(q.travel),note:''});
  const mats=db.mats.map(m=>{const mm=(q.mats&&q.mats.find(x=>x.id===m.id))||m;const r=matQty(mm,q);return Object.assign({m:mm},r)});
  if(F>0&&q.floorMat!=='0')mats.forEach(x=>{if(x.f>0){L.push({name:'바닥 자재: '+x.m.name,spec:x.m.spec,qty:x.f,unit:x.m.unit,price:x.m.price,note:'',miss:!(x.m.price>0),mat:x.m.id});if(!(x.m.price>0))TBD.push('자재 '+x.m.name+' 단가')}});
  (q.extras||[]).forEach(x=>{if(x.name||num(x.qty)||num(x.price))L.push({name:x.name||'(이름 없음)',spec:x.spec||'',qty:num(x.qty),unit:x.unit||'',price:num(x.price),note:'',x:x.id})});
  L.forEach(l=>l.amt=Math.round(l.qty*l.price));
  const sum=L.reduce((a,l)=>a+l.amt,0),disc=num(q.disc);let supply=sum-disc,vat=0,total=supply;
  if(q.vat==='add'){vat=Math.round(supply*0.1);total=supply+vat}else if(q.vat==='in'){vat=Math.round(supply/11);supply=total-vat}
  return {L,sum,disc,supply,vat,total,mats,S,F,TBD,wp,w}}

/* 금액 한글 (일금 ○○원정) */
function hanAmt(n){n=Math.round(n);if(!n)return '영';const d='영일이삼사오육칠팔구'.split(''),u=['','십','백','천'],b=['','만','억','조'];let s='',i=0;
  while(n>0){const c=n%10000;if(c){let t='';String(c).padStart(4,'0').split('').forEach((ch,k)=>{const v=+ch;if(v)t+=(v===1&&k<3?'':d[v])+u[3-k]});s=t+b[i]+s}n=Math.floor(n/10000);i++}return s}

/* ---------- 지금 쓰는 견적 ---------- */
let cur=null;
function blank(){const P=db.p;const comp=lsG('cq_comp')||db.comps[0].id;return {id:uid(),no:'',comp,cust:'',tel:'',addr:'',date:today(),valid:'30',floors:'',steps:'',stepsAuto:true,stairMode:'step',width:'1200',py:'',method:'over',wax:'0',tile:(P.tileTypes[0]||{}).name||'',travel:'0',nons:'1',nonsT:(P.nonsTypes[0]||{}).name||'',brass:'none',lands:[],floorMat:'1',extras:[],disc:'',vat:'add',memo:'',p:clone(db.p),mats:clone(db.mats),at:0}}
function nextNo(date){const k=String(date||today()).replace(/-/g,'');const n=db.quotes.filter(q=>q.no&&q.no.indexOf(k)===0).length+1;return k+'-'+p2(n)}
function fill(){const q=cur;$('#fComp').innerHTML=db.comps.map(c=>'<option value="'+c.id+'"'+(c.id===q.comp?' selected':'')+'>'+esc(c.name)+'</option>').join('');
  $('#fCust').value=q.cust;$('#fTel').value=q.tel;$('#fAddr').value=q.addr;$('#fDate').value=q.date;$('#fValid').value=q.valid;
  const P=PP(q);const opt=(L,v,add)=>L.map(x=>'<option value="'+esc(x[0])+'"'+(String(x[0])===String(v)?' selected':'')+'>'+esc(x[1])+'</option>').join('')+(add?'<option value="__add">'+add+'</option>':'');
  const tl=P.tileTypes.map(t=>[t.name,t.name+(t.add>0?' (칸당 +'+won(t.add)+'원)':'')]);if(q.tile&&!P.tileTypes.some(t=>t.name===q.tile))tl.push([q.tile,q.tile]);$('#fTile').innerHTML=opt(tl,q.tile,'＋ 종류·크기 더하기');
  const nl=P.nonsTypes.map(t=>[t.name,t.name+(t.inc?' (단가에 포함)':t.add>0?' (칸당 +'+won(t.add)+'원)':' (추가금 미정)')]);if(q.nonsT&&!P.nonsTypes.some(t=>t.name===q.nonsT))nl.push([q.nonsT,q.nonsT]);$('#fNonsT').innerHTML=opt(nl,q.nonsT,'＋ 종류 더하기');
  const tv=[[0,'없음 (지방 아님)']].concat(P.travelOpts.map(v=>[v,won(v)+'원']));if(num(q.travel)&&!P.travelOpts.includes(num(q.travel)))tv.push([num(q.travel),won(q.travel)+'원']);$('#fTravel').innerHTML=opt(tv,num(q.travel),'＋ 금액 더하기');
  const wo=P.widthOpts.map(v=>[v,v+'mm'+(v===900?' (석 자)':'')]);const wIn=P.widthOpts.includes(num(q.width));$('#fWidthS').innerHTML=opt(wo,wIn?num(q.width):'__in','')+'<option value="__in"'+(wIn?'':' selected')+'>직접 넣기</option>';
  $('#fWidthS').innerHTML=$('#fWidthS').innerHTML.replace('<option value="__add"></option>','');$('#fWidth').style.display=wIn?'none':'';
  $('#fMethod').value=q.method||'over';$('#fWax').value=q.wax||'0';$('#fNons').value=q.nons||'1';$('#fBrass').value=q.brass||'none';$('#fNonsT').disabled=q.nons==='0';
  $('#fFloors').value=q.floors;$('#fSteps').value=q.steps;$('#fStairMode').value=q.stairMode;$('#fWidth').value=q.width;$('#fPy').value=q.py;$('#fM2').value='';
  $('#fFloorMat').value=q.floorMat;$('#fDisc').value=q.disc;$('#fVat').value=q.vat;$('#fMemo').value=q.memo;
  $('#qNoShow').textContent=q.no?'견적 번호 '+q.no+(q.at?' · 저장 '+hms(q.at):''):'(아직 저장 안 함)';draw()}
const F2K={fMethod:'method',fWax:'wax',fNons:'nons',fBrass:'brass',fComp:'comp',fCust:'cust',fTel:'tel',fAddr:'addr',fDate:'date',fValid:'valid',fFloors:'floors',fSteps:'steps',fStairMode:'stairMode',fWidth:'width',fPy:'py',fFloorMat:'floorMat',fDisc:'disc',fVat:'vat',fMemo:'memo'};
let dirty=false,lastKey=0;
Object.keys(F2K).forEach(id=>{const el=$('#'+id);el.addEventListener('input',()=>{lastKey=Date.now();dirty=true;const k=F2K[id];let v=el.value;
  if(id==='fTel'){const t=telFix(v);if(t!==v){el.value=t;v=t}}
  cur[k]=v;if(id==='fComp')lsS('cq_comp',v);
  if(id==='fFloors'&&cur.stepsAuto){const f=num(v);cur.steps=f?String(Math.round(f*cur.p.stepsPerFloor)):'';$('#fSteps').value=cur.steps}
  if(id==='fSteps')cur.stepsAuto=!v;if(id==='fNons')$('#fNonsT').disabled=v==='0';
  draw()})});
/* 고르기 칸 + [＋ 더하기] (Ver 0.11) */
function askAdd(title,ph,isNum){return new Promise(res=>{openS('<h3>'+esc(title)+'</h3><input id="adV" '+(isNum?'inputmode="numeric"':'')+' placeholder="'+esc(ph)+'"><div class="foot"><button class="btn green" id="adOk">＋ 더하기</button></div>',b=>{const i=b.querySelector('#adV');i.focus();
  const go=()=>{const v=i.value.trim();closeS();res(v)};b.querySelector('#adOk').onclick=go;i.onkeydown=e=>{if(e.key==='Enter')go()}});$$('#sbox [data-x]').forEach(x=>x.addEventListener('click',()=>res('')))})}
function selWire(id,key,listKey,title,ph,isNum,mk){const el=$('#'+id);el.addEventListener('change',async()=>{lastKey=Date.now();dirty=true;
  if(el.value!=='__add'){cur[key]=el.value;draw();return}
  const v=await askAdd(title,ph,isNum);if(!v){fill();return}const val=isNum?num(v):v;
  [db.p,cur.p].forEach(P=>{P[listKey]=P[listKey]||clone(DEF_P[listKey]);if(!P[listKey].some(x=>(mk?x.name:x)===val))P[listKey].push(mk?mk(val):val)});
  cur[key]=String(val);save(title+': '+v);fill();toast('더했습니다: '+v+(mk?' (칸당 추가금은 ⚙ 단가·회사 설정에서 정함)':''))})}
selWire('fTile','tile','tileTypes','데코타일 종류·크기 더하기','예: 300각, 우드 900',false,v=>({name:v,add:0}));
selWire('fNonsT','nonsT','nonsTypes','논슬립 종류 더하기','예: 스텐',false,v=>({name:v,add:0}));
selWire('fTravel','travel','travelOpts','지방 경비 금액 더하기','예: 80000',true,null);
$('#fWidthS').addEventListener('change',()=>{const v=$('#fWidthS').value;lastKey=Date.now();dirty=true;if(v==='__in'){$('#fWidth').style.display='';$('#fWidth').focus();return}$('#fWidth').style.display='none';cur.width=v;$('#fWidth').value=v;draw()});
/* 참 (Ver 0.11) */
function drawLand(){const X=cur.lands||(cur.lands=[]);$('#landTbl tbody').innerHTML=X.length?X.map((x,i)=>'<tr data-i="'+i+'"><td><span class="ord"><b>'+(i+1)+'</b><button data-lu="'+i+'" title="위로">▲</button><button data-ld="'+i+'" title="아래로">▼</button></span></td>'+
  [['name','예: 1.5층 참','min-width:130px'],['w','예: 1.2','width:80px;text-align:right'],['h','예: 2.4','width:80px;text-align:right'],['n','1','width:60px;text-align:right']].map(([k,ph,st])=>'<td><input data-li="'+i+'" data-k="'+k+'" value="'+esc(x[k]||'')+'" placeholder="'+ph+'" style="'+st+'"'+(k==='name'?'':' inputmode="decimal"')+'></td>').join('')+
  '<td class="num">'+fmtQ(num(x.w)*num(x.h)*num(x.n)/3.3058)+'</td><td><button class="btn red sm" data-ldel="'+i+'">지우기</button></td></tr>').join(''):'<tr><td colspan="7" class="note">참이 있으면 [＋ 참 더하기]를 누릅니다.</td></tr>';
  const lp=landPy(cur);$('#landSum').textContent=lp?' 참 모두 '+fmtQ(X.reduce((a,l)=>a+num(l.n),0))+'개 · '+fmtQ(lp)+'평 ('+fmtQ(lp*3.3058)+'㎡)':'';
  $$('#landTbl input').forEach(el=>el.oninput=()=>{const x=cur.lands[+el.dataset.li];x[el.dataset.k]=el.value;dirty=true;lastKey=Date.now();el.closest('tr').children[5].textContent=fmtQ(num(x.w)*num(x.h)*num(x.n)/3.3058);const lp=landPy(cur);$('#landSum').textContent=lp?' 참 모두 '+fmtQ(cur.lands.reduce((a,l)=>a+num(l.n),0))+'개 · '+fmtQ(lp)+'평':'';draw2()});
  $$('#landTbl [data-ldel]').forEach(b=>b.onclick=()=>{cur.lands.splice(+b.dataset.ldel,1);dirty=true;draw()});
  const mv=(a,b)=>{const X=cur.lands;if(b<0||b>=X.length)return;const [x]=X.splice(a,1);X.splice(b,0,x);dirty=true;draw();if(cur.at)saveCur('참 순서 바꿈: '+(x.name||'참')+' '+(a+1)+'번째 → '+(b+1)+'번째')};
  $$('#landTbl [data-lu]').forEach(b=>b.onclick=()=>mv(+b.dataset.lu,+b.dataset.lu-1));$$('#landTbl [data-ld]').forEach(b=>b.onclick=()=>mv(+b.dataset.ld,+b.dataset.ld+1))}
$('#landAdd').onclick=()=>{cur.lands=cur.lands||[];cur.lands.push({id:uid(),name:cur.lands.length?'':'1.5층 참',w:'',h:'',n:'1'});dirty=true;draw();const ins=$$('#landTbl input[data-k="w"]');ins.length&&ins[ins.length-1].focus()};
$('#fM2').addEventListener('input',()=>{const m=num($('#fM2').value);cur.py=m?String(Math.round(m/3.3058*100)/100):'';$('#fPy').value=cur.py;dirty=true;draw()});
function telFix(v){const d=String(v).replace(/\D/g,'');if(d.length<4)return v;if(/^02/.test(d))return d.length<=9?d.replace(/^(02)(\d{3})(\d{0,4})$/,'$1-$2-$3'):d.replace(/^(02)(\d{4})(\d{0,4}).*$/,'$1-$2-$3');
  if(d.length<=10)return d.replace(/^(\d{3})(\d{3})(\d{0,4})$/,'$1-$2-$3');return d.replace(/^(\d{3})(\d{4})(\d{0,4}).*$/,'$1-$2-$3')}

function draw(){const q=cur,R=calc(q);
  $('#lTbl tbody').innerHTML=R.L.length?R.L.map((l,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(l.name)+'</td><td>'+esc(l.spec)+'</td><td class="num">'+fmtQ(l.qty)+'</td><td>'+esc(l.unit)+'</td><td class="num'+(l.miss?' miss':'')+'">'+(l.miss?'단가 없음':won(l.price))+'</td><td class="num">'+won(l.amt)+'</td><td>'+esc(l.note)+'</td></tr>').join(''):'<tr><td colspan="8" class="note">계단 층·칸 수나 바닥 넓이를 넣으면 금액이 나옵니다.</td></tr>';
  $('#miss').innerHTML=(R.TBD.length?'<div class="warnbox">⚠ 아직 정하지 않은 단가가 있어 0원으로 셉니다: '+R.TBD.map(esc).join(', ')+'. [⚙ 단가·회사 설정]에서 넣어 주세요 (이 견적만이면 [⚠ 이 견적 단가 고치기]).</div>':'')+(R.wp.est&&q.stairMode!=='floor'&&R.S.st>0?'<div class="warnbox">ℹ 폭 '+R.w+'mm는 단가표의 가장 넓은 폭('+R.wp.base.w+'mm)보다 넓어 칸당 '+won(R.wp.p)+'원으로 폭에 비례해 셌습니다. 폭별 칸당 단가는 설정에서 더할 수 있습니다.</div>':'');
  $('#tot').innerHTML='<div>합계 '+won(R.sum)+'원</div>'+(R.disc?'<div>깎아 드림 −'+won(R.disc)+'원</div>':'')+(q.vat!=='none'?'<div>공급가액 '+won(R.supply)+'원 · 부가세 '+won(R.vat)+'원'+(q.vat==='in'?' (포함)':'')+'</div>':'')+'<b>총 견적 금액 '+won(R.total)+'원</b><div class="note">일금 '+hanAmt(R.total)+'원정</div>';
  $('#mTbl tbody').innerHTML=R.mats.map(x=>'<tr><td>'+esc(x.m.name)+'</td><td>'+esc(x.m.spec)+'</td><td class="num">'+(x.s?fmtQ(x.s):'-')+'</td><td class="num">'+(x.f?fmtQ(x.f):'-')+'</td><td class="num"><b>'+(x.s+x.f?fmtQ(x.s+x.f):'-')+'</b></td><td>'+esc(x.m.unit)+'</td><td class="note">'+esc(x.how)+'</td></tr>').join('');
  drawX();drawLand()}

/* 더 넣을 줄 (N번째 순서 바꾸기, 지침 54) */
function drawX(){const X=cur.extras||[];$('#xTbl tbody').innerHTML=X.length?X.map((x,i)=>'<tr draggable="true" data-i="'+i+'"><td><span class="ord"><b>'+(i+1)+'</b><button data-up="'+i+'" title="위로">▲</button><button data-dn="'+i+'" title="아래로">▼</button></span></td>'+
  ['name','spec','qty','unit','price'].map(k=>'<td><input data-xi="'+i+'" data-k="'+k+'" value="'+esc(x[k]||'')+'" '+(k==='qty'||k==='price'?'inputmode="decimal" style="width:90px;text-align:right"':k==='unit'?'style="width:60px"':'style="min-width:120px"')+' placeholder="'+({name:'예: 걸레받이',spec:'',qty:'1',unit:'식',price:'0'}[k])+'"></td>').join('')+
  '<td class="num">'+won(num(x.qty)*num(x.price))+'</td><td><button class="btn red sm" data-xd="'+i+'">지우기</button></td></tr>').join(''):'<tr><td colspan="8" class="note">더 넣을 것이 있으면 [＋ 줄 더하기]를 누릅니다.</td></tr>';
  $$('#xTbl input').forEach(el=>el.oninput=()=>{const x=cur.extras[+el.dataset.xi];x[el.dataset.k]=el.value;dirty=true;lastKey=Date.now();const R=calc(cur);
    el.closest('tr').children[6].textContent=won(num(x.qty)*num(x.price));draw2()});
  $$('#xTbl [data-xd]').forEach(b=>b.onclick=()=>{cur.extras.splice(+b.dataset.xd,1);dirty=true;draw()});
  $$('#xTbl [data-up]').forEach(b=>b.onclick=()=>moveX(+b.dataset.up,+b.dataset.up-1));
  $$('#xTbl [data-dn]').forEach(b=>b.onclick=()=>moveX(+b.dataset.dn,+b.dataset.dn+1));
  let from=null;$$('#xTbl tbody tr[data-i]').forEach(tr=>{tr.ondragstart=()=>{from=+tr.dataset.i;tr.classList.add('drag')};tr.ondragend=()=>tr.classList.remove('drag');
    tr.ondragover=e=>{e.preventDefault();tr.classList.add('over')};tr.ondragleave=()=>tr.classList.remove('over');tr.ondrop=e=>{e.preventDefault();tr.classList.remove('over');if(from!=null)moveX(from,+tr.dataset.i)}})}
function draw2(){/* 줄 입력 중에는 입력칸을 다시 그리지 않고 금액만 */const k1=drawX,k2=drawLand;drawX=()=>{};drawLand=()=>{};try{draw()}finally{drawX=k1;drawLand=k2}}
function moveX(a,b){const X=cur.extras;if(b<0||b>=X.length||a===b)return;const [x]=X.splice(a,1);X.splice(b,0,x);dirty=true;draw();
  if(cur.at){saveCur('줄 순서 바꿈: '+(x.name||'이름 없는 줄')+' '+(a+1)+'번째 → '+(b+1)+'번째')}else toast((x.name||'줄')+'을(를) '+(a+1)+'번째에서 '+(b+1)+'번째로 옮겼습니다')}
$('#xAdd').onclick=()=>{cur.extras=cur.extras||[];cur.extras.push({id:uid(),name:'',spec:'',qty:'1',unit:'식',price:''});dirty=true;draw();const ins=$$('#xTbl input[data-k="name"]');ins.length&&ins[ins.length-1].focus()};

/* ---------- 저장 ---------- */
function saveCur(what){const q=cur;if(!q.no)q.no=nextNo(q.date);q.at=Date.now();q.total=calc(q).total;const i=db.quotes.findIndex(x=>x.id===q.id);
  const isNew=i<0;if(isNew)db.quotes.push(clone(q));else db.quotes[i]=clone(q);dirty=false;
  save(what||((isNew?'견적 저장: ':'견적 고침: ')+q.no+' '+(q.cust||'')));$('#qNoShow').textContent='견적 번호 '+q.no+' · 저장 '+hms(q.at);drawList()}
$('#bSave').onclick=()=>{saveCur();toast('저장했습니다 · '+hms(cur.at))};
$('#bNew').onclick=()=>{if(dirty&&(cur.cust||cur.py||cur.floors||cur.steps))saveCur();cur=blank();fill();toast('새 견적을 씁니다')};
setInterval(()=>{if(dirty&&cur.at&&Date.now()-lastKey>4000)saveCur()},3000);
/* Ver 0.24 (2026-12-24 대표님 지시): 아직 한 번도 저장하지 않은 견적(새 견적)을 쓰다가 앱·창을 닫으려 하면 "⚠ 저장하지 않고 닫으려고 합니다".
   한 번 저장한 견적은 고칠 때마다 4초 뒤 저절로 저장되므로, 닫기 전에 남은 고침을 바로 저장한다. 창(설정·단가 등)은 공통 SAVEWARN이 칸마다 묻는다. */
function cqUnsaved(){return dirty&&(cur.cust||cur.py||cur.floors||cur.steps)?['지금 쓰는 견적서 ('+(cur.cust||'받는 분 없음')+(cur.no?' · '+cur.no:' · 새 견적')+') 아직 저장 안 함']:[]}
if(window.SAVEWARN){SAVEWARN.extra=()=>{if(dirty&&cur.at){try{saveCur()}catch(e){}return []}return cqUnsaved()};SAVEWARN.extraSave=()=>{saveCur();toast('저장했습니다 · '+hms(cur.at))};SAVEWARN.exitFn=()=>{dirty=false;toast('저장하지 않았습니다. 한 번 더 ◀ 뒤로를 누르면 닫힙니다',6000)}}

/* ---------- 저장한 견적서 (찾기는 오래된 것부터, 지침 34) ---------- */
function drawList(){const f=$('#qFind').value.trim().toLowerCase();let L=db.quotes.slice();
  if(f)L=L.filter(q=>[q.no,q.cust,q.addr,q.tel,q.memo,(db.comps.find(c=>c.id===q.comp)||{}).name].join(' ').toLowerCase().includes(f)).sort((a,b)=>(a.date+a.no).localeCompare(b.date+b.no));
  else L.sort((a,b)=>(b.date+b.no).localeCompare(a.date+a.no));
  $('#qTbl tbody').innerHTML=L.length?L.map(q=>'<tr data-q="'+q.id+'"'+(q.id===cur.id?' style="background:#fdf4e6"':'')+'><td>'+esc(q.no)+'</td><td>'+esc(q.date)+'</td><td data-hold="cust:'+q.id+'">'+esc(q.cust||'(이름 없음)')+'</td><td>'+esc(q.addr)+'</td><td>'+esc((db.comps.find(c=>c.id===q.comp)||{}).name||'')+'</td><td class="num">'+won(q.total||calc(q).total)+'</td><td><button class="btn sm gray" data-cp="'+q.id+'" data-tip="이 견적을 그대로 베껴 새 견적을 만듭니다 (새 번호).">베끼기</button> <button class="btn sm red" data-del="'+q.id+'">지우기</button></td></tr>').join(''):'<tr><td colspan="7" class="note">'+(f?'찾는 견적서가 없습니다':'저장한 견적서가 없습니다')+'</td></tr>';
  $$('#qTbl tr[data-q]').forEach(tr=>tr.onclick=e=>{if(e.target.closest('button'))return;const q=db.quotes.find(x=>x.id===tr.dataset.q);if(!q)return;if(dirty&&cur.at)saveCur();cur=clone(q);fill();$('#edit').scrollIntoView({behavior:'smooth'});toast('견적 '+q.no+'을(를) 열었습니다')});
  $$('#qTbl [data-cp]').forEach(b=>b.onclick=()=>{const q=db.quotes.find(x=>x.id===b.dataset.cp);if(!q)return;cur=Object.assign(clone(q),{id:uid(),no:'',date:today(),at:0});fill();toast('베꼈습니다. 고친 뒤 [💾 저장]을 누르세요');$('#edit').scrollIntoView({behavior:'smooth'})});
  $$('#qTbl [data-del]').forEach(b=>b.onclick=async()=>{const q=db.quotes.find(x=>x.id===b.dataset.del);if(!q)return;
    if(!await confirmBox('견적 '+q.no+' ('+(q.cust||'이름 없음')+')을(를) 지울까요?\n지운 뒤에도 ◀ 뒤로 되돌리기로 살릴 수 있습니다.','지우기'))return;
    db.quotes=db.quotes.filter(x=>x.id!==q.id);save('견적 지움: '+q.no+' '+(q.cust||''));if(cur.id===q.id){cur=blank();fill()}drawList();toast('지웠습니다 · '+hms(Date.now()))})}
$('#qFind').oninput=drawList;

/* ---------- 견적서 보기·인쇄 (확대 단추, 지침 42) ---------- */
/* A4 가로 한 장을 반으로: 왼쪽 공급자용, 오른쪽 공급받는자용 (Ver 0.13) */
function paperHtml(q){return '<div class="f2"><div class="fhalf">'+formOne(q,'공급자용')+'</div><div class="fcut"></div><div class="fhalf">'+formOne(q,'공급받는자용')+'</div></div>'}
/* 견적서 양식 = 대표님이 보내 준 현대상사 종이 견적서 그대로 (Ver 0.12) */
function stampOf(id){return lsG('cq_stamp_'+id)||''}
function formOne(q,label){const R=calc(q),c=db.comps.find(x=>x.id===q.comp)||db.comps[0],d=String(q.date||'').split('-'),st=stampOf(c.id);
  const rows=R.L.map(l=>'<tr><td class="fi">'+esc(l.name)+(l.spec?' <span class="fs">('+esc(l.spec)+')</span>':'')+'</td><td class="fq">'+fmtQ(l.qty)+(l.unit?' '+esc(l.unit):'')+'</td><td class="fn">'+won(l.price)+'</td><td class="fn">'+won(l.amt)+'</td></tr>');
  if(R.disc)rows.push('<tr><td class="fi">깎아 드림</td><td class="fq"></td><td class="fn"></td><td class="fn">−'+won(R.disc)+'</td></tr>');
  if(q.vat!=='none'){rows.push('<tr><td class="fi">공급가액</td><td class="fq"></td><td class="fn"></td><td class="fn">'+won(R.supply)+'</td></tr>');rows.push('<tr><td class="fi">부가세 (10%)'+(q.vat==='in'?' 포함':'')+'</td><td class="fq"></td><td class="fn"></td><td class="fn">'+won(R.vat)+'</td></tr>')}
  const cond=[q.method==='remove'?'철거 후 시공':'덧시공',q.tile?'데코타일 '+q.tile:'',R.S.st>0?'계단 폭 '+R.w+'mm':'',R.S.st>0?(q.nons==='0'?'논슬립 없음':'논슬립 '+(q.nonsT||'')):'',q.brass==='inc'?'기존 브라스 논슬립 철거 포함':q.brass==='sep'?'기존 브라스 논슬립 철거 별도':'',q.wax==='1'?'왁스 함':'왁스 안 함'].filter(Boolean).join(' · ');
  rows.push('<tr><td class="fi fs" colspan="4">※ '+esc(cond)+(q.addr?' · 현장: '+esc(q.addr):'')+'</td></tr>');
  if(q.memo)rows.push('<tr><td class="fi fs" colspan="4">※ '+esc(q.memo)+'</td></tr>');
  while(rows.length<15)rows.push('<tr><td class="fi">&nbsp;</td><td></td><td></td><td></td></tr>');
  return '<div class="fm"><div class="ft">견 적 서<span class="fwho">('+label+')</span></div>'+
  '<div class="fh"><div class="fl"><div class="fd"><span>'+esc(d[0]||'')+'</span> 년 <span>'+esc(+d[1]||'')+'</span> 월 <span>'+esc(+d[2]||'')+'</span> 일</div><div class="fc"><span>'+esc(q.cust||'')+'</span> 귀하</div>'+(q.no?'<div class="fno">견적 번호 '+esc(q.no)+'</div>':'')+'</div>'+
  '<table class="fsup"><tr><td class="fv" rowspan="4">공<br>급<br>자</td><th>등록번호</th><td colspan="3" class="fbig">'+esc(c.biz)+'</td></tr><tr><th>상 호</th><td class="fnm">'+esc(c.name)+'</td><th class="fsm">성<br>명</th><td class="fceo">'+esc(c.ceo)+(st?'<img class="fst" src="'+st+'" alt="">':'')+'</td></tr><tr><th rowspan="2">사업장<br>주 소</th><td colspan="3">'+esc(c.addr)+'</td></tr><tr><td colspan="3">'+(c.tel?'☎ '+esc(c.tel):'')+'</td></tr></table></div>'+
  '<div class="fsum">합계금액 : <span class="fsv">일금 '+hanAmt(R.total)+'</span> 원정 ( ₩ '+won(R.total)+' )</div>'+
  '<table class="fit"><tr><th style="width:52%">품 목</th><th style="width:14%">수 량</th><th style="width:15%">단 가</th><th>금 액</th></tr>'+rows.join('')+'</table>'+
  '<div class="fa">입금계좌 : '+esc(c.acct||'')+'</div><div class="fa">'+esc(c.foot==null?FOOT_DEF:c.foot)+'</div></div>'}
let zoom=1;
$('#bView').onclick=()=>{if(dirty||!cur.at)saveCur();openS('<div id="zoomBar" class="noprint"><button class="btn sm" id="zIn" data-tip="크게 봅니다">＋ 크게</button><button class="btn sm" id="zOut" data-tip="작게 봅니다">− 작게</button><button class="btn sm gray" id="z1" data-tip="원래 크기로 봅니다">원래 크기</button><button class="btn sm gray" id="zFit" data-tip="화면 폭에 맞춥니다">화면에 맞추기</button><span id="zPct" class="note"></span><span style="flex:1"></span><button class="btn green" id="zPrint" data-tip="인쇄 창을 엽니다. 프린터 대신 [PDF로 저장]을 고르면 PDF 파일이 됩니다.">🖨 인쇄 · PDF 저장</button></div><div id="paperWrap"><div id="paper">'+paperHtml(cur)+'</div></div>',b=>{
  const pw=b.querySelector('#paperWrap'),pa=b.querySelector('#paper');const set=z=>{zoom=Math.max(.3,Math.min(3,z));pa.style.transform='scale('+zoom+')';pa.style.marginBottom=(pa.offsetHeight*(zoom-1))+'px';pa.style.marginRight=(1123*(zoom-1))+'px';b.querySelector('#zPct').textContent=Math.round(zoom*100)+'%'};
  const fit=()=>set((pw.clientWidth-24)/1123);fit();
  b.querySelector('#zIn').onclick=()=>set(zoom*1.2);b.querySelector('#zOut').onclick=()=>set(zoom/1.2);b.querySelector('#z1').onclick=()=>set(1);b.querySelector('#zFit').onclick=fit;
  pw.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();set(zoom*(e.deltaY<0?1.1:1/1.1))}},{passive:false});
  let pd=null,drag=null;pw.addEventListener('touchstart',e=>{if(e.touches.length===2){pd={d:Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY),z:zoom}}},{passive:true});
  pw.addEventListener('touchmove',e=>{if(pd&&e.touches.length===2){e.preventDefault();set(pd.z*Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY)/pd.d)}},{passive:false});pw.addEventListener('touchend',()=>pd=null);
  pw.addEventListener('mousedown',e=>{drag={x:e.clientX,y:e.clientY,l:pw.scrollLeft,t:pw.scrollTop};pw.style.cursor='grabbing'});addEventListener('mousemove',e=>{if(drag){pw.scrollLeft=drag.l-(e.clientX-drag.x);pw.scrollTop=drag.t-(e.clientY-drag.y)}});addEventListener('mouseup',()=>{drag=null;pw.style.cursor=''});
  b.querySelector('#zPrint').onclick=()=>{if(APP&&APP.print){const css=Array.from(document.querySelectorAll('style')).map(x=>x.textContent).join('\n');APP.print('<!DOCTYPE html><html><head><meta charset="utf-8"><style>'+css+'</style></head><body style="background:#fff;margin:0"><div id="printArea" style="display:block"><div id="paper" style="transform:none;width:auto;min-height:0;padding:0">'+paperHtml(cur)+'</div></div></body></html>','견적서_'+(cur.no||''));return}$('#printArea').innerHTML='<div id="paper">'+paperHtml(cur)+'</div>';const t=document.title;document.title='견적서_'+(cur.no||'')+'_'+(cur.cust||'');window.print();document.title=t}})};

/* ---------- 카톡으로 견적 보내기 (지침 20) ---------- */
function quoteText(q){const R=calc(q),c=db.comps.find(x=>x.id===q.comp)||db.comps[0];
  const cond=[q.method==='remove'?'철거 후 시공':'덧시공',q.tile?'데코타일 '+q.tile:'',R.S.st>0?'폭 '+R.w+'mm':'',R.S.st>0?(q.nons==='0'?'논슬립 없음':'논슬립 '+(q.nonsT||'')):'',q.wax==='1'?'왁스 함':''].filter(Boolean).join(' · ');
  return '[견적서] '+c.name+'\n견적 번호 '+(q.no||'')+' · '+q.date+'\n받는 분: '+(q.cust||'')+' 귀하'+(q.addr?'\n현장: '+q.addr:'')+'\n조건: '+cond+'\n\n'+R.L.map((l,i)=>(i+1)+'. '+l.name+(l.spec?' ('+l.spec+')':'')+' '+fmtQ(l.qty)+l.unit+' × '+won(l.price)+' = '+won(l.amt)+'원').join('\n')+
  '\n\n합계 '+won(R.sum)+'원'+(R.disc?'\n깎아 드림 −'+won(R.disc)+'원':'')+(q.vat!=='none'?'\n부가세 '+won(R.vat)+'원'+(q.vat==='in'?' (포함)':''):'')+'\n총 견적 금액 '+won(R.total)+'원 (일금 '+hanAmt(R.total)+'원정)'+(q.memo?'\n\n특기 사항: '+q.memo:'')+(c.acct?'\n입금계좌: '+c.acct:'')}
$('#bSend').onclick=()=>{if(dirty||!cur.at)saveCur();const t=quoteText(cur);cp(t,'견적 내용을 복사했습니다');
  if(APP&&APP.shareText){APP.shareText(t);return}if(MOB&&navigator.share&&!/KAKAOTALK/i.test(UA)){navigator.share({title:'견적서',text:t}).catch(()=>{});return}
  if(AND){location.href='intent:#Intent;action=android.intent.action.SEND;type=text/plain;S.android.intent.extra.TEXT='+encodeURIComponent(t)+';package=com.kakao.talk;end';return}
  if(IOS){location.href='kakaotalk://launch';return}
  tryScheme('kakaotalk://');setTimeout(()=>toast('견적 내용을 복사했습니다. 열린 PC 카카오톡 대화방에 붙여넣어(Ctrl+V) 보내 주세요',9000),400)};

/* ---------- 단가 고치기 (관리자) ---------- */
const PL={base:'기본 시공비 (원)',perPy:'바닥 평당 시공 노임 (원)',perStep:'계단 칸당 (원, 참 포함·시공+자재)',perFloor:'계단 층당 (원)',stepsPerFloor:'한 층 칸 수',pyPerFloor:'한 층 평수',width:'계단 기준 폭 (mm)'};
const PT={base:'시공 노임 기본 금액입니다. 아래 [기본 시공비 적용 방법]에 따라 씁니다.',perPy:'바닥 데코타일 1평을 시공하는 노임입니다.',perStep:'계단 한 칸 값입니다. 계단참 포함, 시공과 자재를 함께 넣은 값입니다 (1200 폭 기준).',perFloor:'계단 한 층 값입니다. [층 수 × 층 단가]로 셀 때 씁니다.',stepsPerFloor:'층 수만 넣었을 때 칸 수를 채우는 기준입니다 (보통 16~20칸).',pyPerFloor:'계단 한 층 넓이(평)입니다. 계단 자재 수량을 셀 때 씁니다.',width:'단가 기준이 되는 계단 폭입니다.'};
const P2L={removePerStep:['계단 철거 칸당 (원)','[철거 후 시공]일 때 계단 한 칸 철거비입니다.'],removePerPy:['바닥 철거 평당 (원)','[철거 후 시공]일 때 바닥 1평 철거비입니다.'],brassRmPerStep:['브라스 논슬립 철거 칸당 (원)','기존 브라스(황동) 논슬립 철거를 [별도]로 받을 때 칸당 값입니다.'],waxPerPy:['왁스 평당 (원)','[왁스 함]일 때 1평 값입니다 (계단·참·바닥 넓이 합).'],landPerPy:['참 평당 (원)','참 값을 [평당 따로]로 셀 때 1평 값입니다.']};
function extraForm(P){P=Object.assign(clone(DEF_P),P);const yl=v=>v>0?'':';background:#fff3cd';
  return '<h3>폭별 칸당 단가</h3><div class="note">"이 폭까지"는 그 폭 이하 계단에 쓰는 칸당 단가입니다. 가장 넓은 폭보다 넓으면 폭에 비례해 셉니다.</div><table id="wpT"><thead><tr><th>이 폭까지 (mm)</th><th>칸당 (원)</th><th></th></tr></thead><tbody>'+
  P.widthPrices.map((r,i)=>'<tr><td><input data-wp="'+i+'" data-k="w" value="'+r.w+'" inputmode="numeric" style="width:110px"></td><td><input data-wp="'+i+'" data-k="p" value="'+r.p+'" inputmode="numeric" style="width:120px"></td><td><button type="button" class="btn sm red" data-wpx="'+i+'">빼기</button></td></tr>').join('')+'</tbody></table><button type="button" class="btn sm" id="wpAdd">＋ 폭 더하기</button>'+
  '<div class="grid" style="margin-top:8px">'+Object.keys(P2L).map(k=>'<label data-tip="'+esc(P2L[k][1])+'">'+P2L[k][0]+'<input data-p="'+k+'" inputmode="numeric" value="'+P[k]+'" style="'+yl(P[k])+'"></label>').join('')+
  '<label data-tip="참 값을 어떻게 셀지 고릅니다.&#10;칸 단가에 포함: 참은 따로 받지 않음 (단가표 &quot;참 포함&quot;)&#10;평당 따로: 참 넓이(평) × 참 평당">참 값<select data-p="landMode"><option value="inc"'+(P.landMode==='inc'?' selected':'')+'>칸 단가에 포함</option><option value="py"'+(P.landMode==='py'?' selected':'')+'>평당 따로</option></select></label>'+
  '<label data-tip="지방 경비 드롭다운에 나올 금액들입니다. 쉼표로 나눠 적습니다.">지방 경비 목록 (원, 쉼표로)<input data-p="travelOpts" value="'+P.travelOpts.join(', ')+'"></label>'+
  '<label data-tip="계단 폭 드롭다운에 나올 폭들입니다 (mm, 쉼표로).">계단 폭 목록 (mm, 쉼표로)<input data-p="widthOpts" value="'+P.widthOpts.join(', ')+'"></label></div>'+
  '<h3>데코타일 종류·크기 (칸당 더 받는 금액)</h3>'+P.tileTypes.map((t,i)=>'<div class="inrow" style="margin:3px 0"><input data-tt="'+i+'" data-k="name" value="'+esc(t.name)+'" style="max-width:200px"><input data-tt="'+i+'" data-k="add" value="'+t.add+'" inputmode="numeric" style="max-width:120px"><span class="note">원/칸</span></div>').join('')+
  '<h3>논슬립 종류 (칸당 더 받는 금액)</h3>'+P.nonsTypes.map((t,i)=>'<div class="inrow" style="margin:3px 0"><input data-nt="'+i+'" data-k="name" value="'+esc(t.name)+'" style="max-width:200px"><input data-nt="'+i+'" data-k="add" value="'+t.add+'" inputmode="numeric" style="max-width:120px'+(t.inc?'':yl(t.add))+'"><label style="flex-direction:row;align-items:center;gap:4px"><input type="checkbox" data-nt="'+i+'" data-k="inc"'+(t.inc?' checked':'')+' style="width:auto">칸 단가에 포함</label></div>').join('')}
function wireExtra(b,P){const wa=b.querySelector('#wpAdd');if(wa)wa.onclick=()=>{readExtra(b,P);P.widthPrices.push({w:1500,p:0});b.querySelector('#exBox').innerHTML=extraForm(P);wireExtra(b,P)};
  b.querySelectorAll('[data-wpx]').forEach(x=>x.onclick=()=>{readExtra(b,P);P.widthPrices.splice(+x.dataset.wpx,1);b.querySelector('#exBox').innerHTML=extraForm(P);wireExtra(b,P)})}
function readExtra(b,P){Object.keys(DEF_P).forEach(k=>{if(!(k in P))P[k]=clone(DEF_P[k])});
  b.querySelectorAll('#exBox [data-p]').forEach(el=>{const k=el.dataset.p;if(k==='landMode')P[k]=el.value;else if(k==='travelOpts'||k==='widthOpts')P[k]=el.value.split(/[,\s]+/).map(num).filter(v=>v>0);else P[k]=num(el.value)});
  b.querySelectorAll('[data-wp]').forEach(el=>P.widthPrices[+el.dataset.wp][el.dataset.k]=num(el.value));
  b.querySelectorAll('[data-tt]').forEach(el=>{const t=P.tileTypes[+el.dataset.tt];t[el.dataset.k]=el.dataset.k==='name'?el.value:num(el.value)});
  b.querySelectorAll('[data-nt]').forEach(el=>{const t=P.nonsTypes[+el.dataset.nt];const k=el.dataset.k;t[k]=k==='inc'?el.checked:k==='name'?el.value:num(el.value)});
  P.tileTypes=P.tileTypes.filter(t=>t.name);P.nonsTypes=P.nonsTypes.filter(t=>t.name)}
function priceForm(P,M,title){return '<h3>'+esc(title)+'</h3><div class="grid">'+Object.keys(PL).map(k=>'<label data-tip="'+esc(PT[k])+'">'+PL[k]+'<input data-p="'+k+'" inputmode="decimal" value="'+P[k]+'"></label>').join('')+
  '<label data-tip="기본 시공비를 어떻게 쓸지 고릅니다.&#10;최소 금액: 시공비(계단+바닥 노임) 합이 기본보다 적으면 기본 금액으로 맞춤&#10;더하기: 기본 시공비를 늘 한 줄 더함&#10;안 씀: 기본 시공비를 쓰지 않음">기본 시공비 적용 방법<select data-p="baseMode"><option value="min"'+(P.baseMode==='min'?' selected':'')+'>최소 금액으로 (적으면 기본으로 맞춤)</option><option value="add"'+(P.baseMode==='add'?' selected':'')+'>늘 더하기 (기본 + 평당·칸당)</option><option value="off"'+(P.baseMode==='off'?' selected':'')+'>안 씀</option></select></label></div>'+
  '<h3>자재 단가와 수량 기준</h3><div class="note">계단 몫은 계단 단가에 들어 있어 수량만 셉니다. 바닥 몫은 [자재 포함]일 때 이 단가로 받습니다. 0은 그 쪽에 쓰지 않음입니다.</div><div class="tblw"><table><thead><tr><th>자재</th><th>규격</th><th>단위</th><th class="num">단가 (원)</th><th>바닥: 몇 평마다</th><th>몇 개</th><th>계단 기준</th><th>몇마다</th><th>몇 개</th><th>올림</th></tr></thead><tbody>'+
  M.map((m,i)=>'<tr><td><input data-m="'+i+'" data-k="name" value="'+esc(m.name)+'" style="min-width:110px"></td><td><input data-m="'+i+'" data-k="spec" value="'+esc(m.spec)+'" style="min-width:90px"></td><td><input data-m="'+i+'" data-k="unit" value="'+esc(m.unit)+'" style="width:52px"></td><td><input data-m="'+i+'" data-k="price" value="'+m.price+'" inputmode="numeric" style="width:90px;text-align:right'+(m.price>0?'':';background:#fff3cd')+'"></td><td><input data-m="'+i+'" data-k="fEvery" value="'+m.fEvery+'" style="width:60px'+(m.guess?';background:#fff3cd':'')+'"></td><td><input data-m="'+i+'" data-k="fQty" value="'+m.fQty+'" style="width:52px"></td><td><select data-m="'+i+'" data-k="sBasis"><option value="py"'+(m.sBasis==='py'?' selected':'')+'>계단 평</option><option value="step"'+(m.sBasis==='step'?' selected':'')+'>계단 칸</option><option value="floor"'+(m.sBasis==='floor'?' selected':'')+'>계단 층</option></select></td><td><input data-m="'+i+'" data-k="sEvery" value="'+m.sEvery+'" style="width:60px'+(m.guess?';background:#fff3cd':'')+'"></td><td><input data-m="'+i+'" data-k="sQty" value="'+m.sQty+'" style="width:52px"></td><td><input type="checkbox" data-m="'+i+'" data-k="ceil"'+(m.ceil?' checked':'')+' style="width:auto"></td></tr>').join('')+'</tbody></table></div>'+
  '<div class="note">노란 칸: 단가가 아직 없거나, 비온돌 접착제 10kg 한 통이 몇 평을 바르는지 정해지지 않아 8평으로 추정해 둔 칸입니다. 유성본드는 논슬립을 안 붙이면 1.5층마다 1통으로 셉니다.</div><div id="exBox">'+extraForm(P)+'</div>'}
function readPrice(b,P,M){readExtra(b,P);b.querySelectorAll('[data-p]').forEach(el=>{if(el.closest('#exBox'))return;const k=el.dataset.p;P[k]=k==='baseMode'?el.value:num(el.value)});
  b.querySelectorAll('[data-m]').forEach(el=>{const m=M[+el.dataset.m],k=el.dataset.k;if(k==='ceil')m.ceil=el.checked;else if(['name','spec','unit','sBasis'].includes(k))m[k]=el.value;else{const v=num(el.value);if(m[k]!==v&&(k==='fEvery'||k==='sEvery'))m.guess=false;m[k]=v}})}
$('#bPrice').onclick=async()=>{if(!(await ADMLOCK.need('이 견적 단가 고치기')))return;const P=PP(cur),M=clone(cur.mats||db.mats);
  openS(priceForm(P,M,'이 견적서에만 쓸 단가 ('+(cur.no||'저장 전')+')')+'<div class="foot"><button class="btn" id="pDef" data-tip="기본 단가로 되돌립니다.">기본 단가로</button><button class="btn green" id="pOk">✔ 이 견적에 적용</button></div>',b=>{wireExtra(b,P);
    b.querySelector('#pDef').onclick=()=>{cur.p=clone(db.p);cur.mats=clone(db.mats);closeS();dirty=true;draw();toast('기본 단가로 되돌렸습니다')};
    b.querySelector('#pOk').onclick=()=>{readPrice(b,P,M);cur.p=P;cur.mats=M;closeS();dirty=true;draw();if(cur.at)saveCur('이 견적 단가 고침: '+cur.no);toast('이 견적에 적용했습니다')}})};
$('#bSet').onclick=async()=>{if(!(await ADMLOCK.need('단가·회사 설정')))return;const P=Object.assign(clone(DEF_P),db.p),M=clone(db.mats),C=clone(db.comps);
  openS('<h2>⚙ 단가·회사 설정 <span class="note">⚠ 관리자 전용</span></h2><div class="note">여기서 바꾼 단가는 새로 쓰는 견적부터 씁니다. 이미 저장한 견적서는 그때 단가 그대로입니다.</div>'+priceForm(P,M,'기본 단가')+
    '<h3>회사 정보 (견적서 공급자 칸)</h3>'+C.map((c,i)=>'<div class="grid" style="border-top:1px solid #eee;padding-top:6px;margin-top:6px"><label>'+(i+1)+'. 상호<input data-c="'+i+'" data-k="name" value="'+esc(c.name)+'"></label><label>사업자 번호<input data-c="'+i+'" data-k="biz" value="'+esc(c.biz)+'" placeholder="예: 123-45-67890"></label><label>대표<input data-c="'+i+'" data-k="ceo" value="'+esc(c.ceo)+'"></label><label>주소<input data-c="'+i+'" data-k="addr" value="'+esc(c.addr)+'"></label><label>전화<input data-c="'+i+'" data-k="tel" value="'+esc(c.tel)+'"></label><label data-tip="견적서 아래 [입금계좌 :] 줄에 나옵니다.">입금계좌<input data-c="'+i+'" data-k="acct" value="'+esc(c.acct||'')+'" placeholder="예: 농협은행 OOO 301-…"></label><label data-tip="견적서 맨 아래 안내 줄입니다.">맨 아래 안내<input data-c="'+i+'" data-k="foot" value="'+esc(c.foot==null?FOOT_DEF:c.foot)+'"></label><label data-tip="견적서 성명 칸 위에 찍힐 회사 도장 그림(배경 투명 PNG가 좋음)을 고릅니다.&#10;도장 그림은 이 기기에만 저장되고 인터넷에 올라가지 않습니다. 기기마다 한 번 넣습니다.">도장 그림 (이 기기에만)<span class="inrow">'+(stampOf(c.id)?'<img src="'+stampOf(c.id)+'" style="height:44px">':'<span class="note">없음</span>')+'<input type="file" accept="image/*" data-st="'+c.id+'" style="max-width:190px">'+(stampOf(c.id)?'<button class="btn sm red" type="button" data-stx="'+c.id+'">빼기</button>':'')+'</span></label></div>').join('')+
    '<div class="grid" style="margin-top:8px"><label data-tip="이력에 &quot;누가&quot; 고쳤는지로 남는 이 기기 사용자 이름입니다.">이 기기 사용자 이름<input id="sWho" value="'+esc(lsG('cq_who')||'')+'" placeholder="예: 대표, 김OO"></label></div>'+
    '<div class="foot"><button class="btn gray" id="sDef" data-tip="처음 단가표(2026.12.11) 값으로 되돌립니다. 회사 정보는 그대로입니다.">처음 단가로</button><button class="btn green" id="sOk">✔ 저장</button></div>',b=>{wireExtra(b,P);
    b.querySelectorAll('[data-st]').forEach(f=>f.onchange=()=>{const fl=f.files[0];if(!fl)return;const r=new FileReader();r.onload=()=>{lsS('cq_stamp_'+f.dataset.st,r.result);toast('도장 그림을 넣었습니다 (이 기기)');const img=document.createElement('img');img.src=r.result;img.style.height='44px';f.before(img)};r.readAsDataURL(fl)});
    b.querySelectorAll('[data-stx]').forEach(x=>x.onclick=()=>{try{localStorage.removeItem('cq_stamp_'+x.dataset.stx)}catch(e){}toast('도장 그림을 뺐습니다');x.remove()});
    b.querySelector('#sDef').onclick=async()=>{if(!await confirmBox('기본 단가를 처음 단가표 값으로 되돌릴까요?','되돌리기'))return;db.p=clone(DEF_P);db.mats=clone(DEF_M);save('기본 단가를 처음 값으로');toast('처음 단가로 되돌렸습니다')};
    b.querySelector('#sOk').onclick=()=>{readPrice(b,P,M);b.querySelectorAll('[data-c]').forEach(el=>C[+el.dataset.c][el.dataset.k]=el.value);const w=b.querySelector('#sWho').value.trim();lsS('cq_who',w);onlineDraw();
      db.p=P;db.mats=M;db.comps=C;save('단가·회사 설정 고침');if(!cur.at){cur.p=clone(P);cur.mats=clone(M)}closeS();fill();toast('저장했습니다 · '+hms(Date.now()))}})};
$('#bAdm').onclick=()=>ADMLOCK.open();

/* ---------- 백업 ---------- */
function dl(name,text,type){if(APP&&APP.save){const u=new TextEncoder().encode(text);let b='';for(let i=0;i<u.length;i+=0x8000)b+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));const r=APP.save(name,type||'application/octet-stream',btoa(b));toast(r?'저장했습니다: '+r:'저장하지 못했습니다',8000);return}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'application/octet-stream'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{try{URL.revokeObjectURL(a.href);a.remove()}catch(e){}},3000)}
$('#bBak').onclick=()=>{const d=clone(db);delete d.adm;dl('construction-quote-backup-'+today()+'.json',JSON.stringify(d,null,1),'application/json');toast('백업 파일을 받았습니다 (견적서 '+db.quotes.length+'개)')};
$('#bRes').onclick=()=>$('#resF').click();
$('#resF').onchange=()=>{const f=$('#resF').files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);let n=0;(d.quotes||[]).forEach(q=>{const i=db.quotes.findIndex(x=>x.id===q.id);if(i<0){db.quotes.push(q);n++}else if((q.at||0)>(db.quotes[i].at||0)){db.quotes[i]=q;n++}});
  save('백업 불러옴: 견적서 '+n+'개');drawList();toast('불러왔습니다: 견적서 '+n+'개 (◀ 뒤로 되돌리기로 취소 가능)')}catch(e){toast('백업 파일을 읽지 못했습니다')}$('#resF').value=''};r.readAsText(f)};

/* ---------- 사용법 ---------- */
$('#bHelp').onclick=()=>openS('<h2>사용법 (Ver '+VER+')</h2><div style="line-height:1.8">1. 견적 내는 회사, 받는 분, 연락처, 현장을 넣습니다.<br>2. 계단이면 층 수(칸 수는 저절로)나 실제 칸 수를 넣습니다. 칸당 단가(참 포함, 시공+자재, 폭 1200 기준) 또는 층당 단가로 셉니다.<br>3. 바닥이면 넓이(평)를 넣습니다. 평당 시공 노임, 바닥 자재(데코타일·비온돌 접착제)는 [자재 포함]일 때 자재 단가로 셉니다.<br>4. 시공비 합이 기본 시공비보다 적으면 기본 시공비로 맞춥니다 (설정에서 바꿈).<br>5. [💾 저장] → [📄 견적서 보기·인쇄]에서 인쇄하거나 PDF로 저장, [💬 카톡으로 견적 보내기]로 글로 보냅니다.<br>6. 고친 것은 모두 이력에 남습니다. 위의 [◀ 뒤로 되돌리기]·[앞으로 되돌리기 ▶]로 오갈 수 있습니다.<br>7. 단가·회사 정보는 [⚙ 단가·회사 설정] (관리자 전용)에서 고칩니다.<br>8. 단추나 칸에 마우스를 5초 올려 두면 설명이 뜹니다. 모바일 폰은 1초 길게 누릅니다.<br>9. 🎤 단추: 말로 숫자를 넣습니다 ("삼 층", "이십오 평 반", "일육이팔", "one six" 모두 됩니다).</div>');

/* ---------- 설명 띄우기 (지침 32) ---------- */
let tipT=null,tipPinned=false,hoverEl=null;
function tipOff(){return lsG('cq_tip_off')===today()}
function showTip(el,x,y){if(tipOff())return;const t=el.getAttribute('data-tip');if(!t)return;const b=$('#tip');$('#tipB').textContent=t;b.style.display='block';
  if(!tipPinned){const r=b.getBoundingClientRect();let L=Math.min(innerWidth-r.width-8,Math.max(8,x-20)),T=y+18;if(T+r.height>innerHeight-8)T=Math.max(8,y-r.height-14);b.style.left=L+'px';b.style.top=T+'px'}}
function hideTip(){if(!tipPinned)$('#tip').style.display='none'}
$('#tipX').onclick=()=>{tipPinned=false;$('#tip').style.display='none';$('#tipPin').textContent=''};
$('#tipNo').onclick=()=>{lsS('cq_tip_off',today());$('#tipX').click();toast('오늘은 설명을 더 이상 띄우지 않습니다. 내일 다시 나옵니다')};
$('#tipCopy').onclick=()=>cp($('#tipB').textContent,'설명을 복사했습니다');
(function(){const h=$('#tip .h');let d=null;const mv=e=>{if(!d)return;const p=e.touches?e.touches[0]:e;const b=$('#tip');b.style.left=(p.clientX-d.x)+'px';b.style.top=(p.clientY-d.y)+'px'};
  const st=e=>{const p=e.touches?e.touches[0]:e,r=$('#tip').getBoundingClientRect();d={x:p.clientX-r.left,y:p.clientY-r.top};tipPinned=true;$('#tipPin').textContent='📌 고정됨'};
  h.addEventListener('mousedown',st);h.addEventListener('touchstart',st,{passive:true});addEventListener('mousemove',mv);addEventListener('touchmove',mv,{passive:true});addEventListener('mouseup',()=>d=null);addEventListener('touchend',()=>d=null)})();
document.addEventListener('mouseover',e=>{if(e.sourceCapabilities&&e.sourceCapabilities.firesTouchEvents)return;const el=e.target.closest('[data-tip]');if(el===hoverEl)return;hoverEl=el;clearTimeout(tipT);hideTip();
  if(el){const x=e.clientX,y=e.clientY;tipT=setTimeout(()=>showTip(el,x,y),5000)}});
document.addEventListener('mousedown',e=>{if(!e.target.closest('#tip')){clearTimeout(tipT);hideTip()}});
/* 누르고 있기: 모바일 폰 1초 = 설명(떼도 아무 동작 안 함), 5초 = 고치기 (지침 26) */
let pr=null;
function prStart(e,touch){const p=touch?e.touches[0]:e;if(!touch&&e.button!==0)return;const tp=e.target.closest('[data-tip]'),hold=e.target.closest('[data-hold]');if(!tp&&!hold)return;
  pr={x:p.clientX,y:p.clientY,hold,tip:tp,did:false};
  if(touch&&tp)pr.t1=setTimeout(()=>{if(!pr)return;pr.did=true;showTip(pr.tip,pr.x,pr.y)},1000);
  if(hold){hold.classList.add('holding');pr.t5=setTimeout(()=>{if(!pr)return;pr.did=true;hold.classList.remove('holding');holdEdit(hold.dataset.hold)},5000)}}
function prEnd(e){if(!pr)return;clearTimeout(pr.t1);clearTimeout(pr.t5);if(pr.hold)pr.hold.classList.remove('holding');if(pr.did&&e&&e.cancelable){e.preventDefault();const el=pr.tip||pr.hold;el.dataset.held='1';setTimeout(()=>delete el.dataset.held,600)}pr=null}
function prMove(e,touch){if(!pr)return;const p=touch?e.touches[0]:e;if(Math.abs(p.clientX-pr.x)>12||Math.abs(p.clientY-pr.y)>12){clearTimeout(pr.t1);clearTimeout(pr.t5);if(pr.hold)pr.hold.classList.remove('holding');pr=null}}
document.addEventListener('touchstart',e=>prStart(e,true),{passive:true});document.addEventListener('touchend',prEnd);document.addEventListener('touchcancel',prEnd);document.addEventListener('touchmove',e=>prMove(e,true),{passive:true});
document.addEventListener('mousedown',e=>{if(!(e.sourceCapabilities&&e.sourceCapabilities.firesTouchEvents))prStart(e,false)});document.addEventListener('mouseup',prEnd);document.addEventListener('mousemove',e=>prMove(e,false));
document.addEventListener('click',e=>{const h=e.target.closest('[data-held]');if(h){e.stopPropagation();e.preventDefault()}},true);
function holdEdit(key){const [k,id]=key.split(':');
  if(k==='title'){openS('<h3>프로그램 제목 고치기 (5초 누르기)</h3><input id="hv" value="'+esc(db.title)+'"><div class="foot"><button class="btn green" id="hOk">✔ 고치기</button></div>',b=>{b.querySelector('#hOk').onclick=()=>{const v=b.querySelector('#hv').value.trim();if(v&&v!==db.title){db.title=v;save('제목 고침: '+v);$('header h1').textContent=v}closeS()}})}
  if(k==='cust'){const q=db.quotes.find(x=>x.id===id);if(!q)return;openS('<h3>받는 분 이름 고치기 (5초 누르기)</h3><div class="note">글자·숫자 모두 넣을 수 있습니다.</div><input id="hv" value="'+esc(q.cust)+'"><div class="foot"><button class="btn green" id="hOk">✔ 고치기</button></div>',b=>{b.querySelector('#hOk').onclick=()=>{const v=b.querySelector('#hv').value.trim();if(v!==q.cust){const o=q.cust;q.cust=v;if(cur.id===q.id){cur.cust=v;$('#fCust').value=v}save('받는 분 이름 고침: '+(o||'없음')+' → '+v);drawList();toast('고쳤습니다. ◀ 뒤로 되돌리기로 되돌릴 수 있습니다')}closeS()}})}}

/* ---------- 말로 넣기 (지침 35) ---------- */
const KD={'영':0,'공':0,'빵':0,'일':1,'이':2,'삼':3,'사':4,'오':5,'육':6,'륙':6,'칠':7,'팔':8,'구':9};
const KN=[['아홉',9],['여덟',8],['일곱',7],['여섯',6],['다섯',5],['하나',1],['한',1],['둘',2],['두',2],['셋',3],['세',3],['석',3],['넷',4],['네',4],['열',10]];
const EN={zero:0,oh:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90,hundred:100,thousand:1000};
function korCard(s){/* 삼백오십, 천육백이십팔, 이만 오천 */let total=0,sec=0,d=null;const U={'십':10,'백':100,'천':1000};
  for(const ch of s){if(ch in KD){d=KD[ch]}else if(ch in U){sec+=(d==null?1:d)*U[ch];d=null}else if(ch==='만'){total+=(sec+(d||0)||1)*10000;sec=0;d=null}else return NaN}return total+sec+(d||0)}
function partVal(p){/* 한 덩어리 → {v,str} */
  if(/^\d+(\.\d+)?$/.test(p))return {v:+p,s:p};
  let q=p;KN.forEach(([w,n])=>{q=q.split(w).join('|'+n+'|')});
  if(q.indexOf('|')>=0){const nums=q.split('|').filter(Boolean);if(nums.every(x=>/^\d+$/.test(x))){const v=nums.reduce((a,b)=>a+ +b,0);return {v,s:String(v)}}}
  if(/^[영공빵일이삼사오육륙칠팔구]+$/.test(p)&&p.length>1){const s=p.split('').map(c=>KD[c]).join('');return {v:+s,s}}
  const v=korCard(p);return isNaN(v)?null:{v,s:String(v)}}
function parseSpoken(t){t=String(t||'').toLowerCase().replace(/[,]/g,'').replace(/(평|층|칸|개|통|원|미터|제곱미터|헤베|mm|밀리)/g,' ').trim();
  let half=false;if(/반\s*$/.test(t)){half=true;t=t.replace(/반\s*$/,'').trim()}
  let dec='';const dm=t.match(/^(.*?)\s*(?:점|\.|point)\s*(.+)$/);if(dm&&!/^\d+\.\d+$/.test(t.replace(/\s/g,''))){t=dm[1];dec=parseSpoken(dm[2]).replace('.','')}
  /* 영어 낱말 */
  const toks=t.split(/\s+/).filter(Boolean).map(w=>w in EN?String(EN[w]):w);
  let out='',prev=null;
  for(const tk of toks){let pv=partVal(tk);if(!pv){const m=tk.match(/\d+(\.\d+)?/);if(m)pv={v:+m[0],s:m[0]};else continue}
    if(prev!=null){const z=(String(prev).match(/0+$/)||[''])[0].length;if(z>0&&pv.s.length<=z){prev=prev+pv.v;continue}out+=String(prev)}prev=pv.v}
  if(prev!=null)out+=String(prev);if(out==='')return '';if(dec)out+='.'+dec;if(half)out=String(+out+0.5);return out}
let rec=null;
document.addEventListener('click',e=>{const b=e.target.closest('[data-mic]');if(!b)return;const id=b.dataset.mic,SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const box=heard=>openS('<h3>🎤 들은 말</h3><div class="note">들은 말을 고칠 수 있습니다. 맞으면 [들은 말 적용]을 누릅니다.</div><input id="hrd" value="'+esc(heard)+'"><div class="note" id="hrdV"></div><div class="foot"><button class="btn gray" id="hrdAgain">🎤 다시 듣기</button><button class="btn green" id="hrdOk">✔ 들은 말 적용</button></div>',bx=>{
    const inp=bx.querySelector('#hrd'),sh=()=>{const v=id==='qFind'?inp.value:parseSpoken(inp.value);bx.querySelector('#hrdV').textContent='넣을 값: '+(v||'(숫자를 못 알아들었습니다)')};inp.oninput=sh;sh();
    bx.querySelector('#hrdAgain').onclick=()=>{closeS();b.click()};
    bx.querySelector('#hrdOk').onclick=()=>{const v=id==='qFind'?inp.value:parseSpoken(inp.value);closeS();if(!v){toast('숫자를 못 알아들었습니다. 다시 말하거나 직접 쳐 주세요');return}const el=$('#'+id);el.value=v;el.dispatchEvent(new Event('input'));toast('넣었습니다: '+v)}});
  if(!SR){box('');toast('이 브라우저는 말로 넣기를 못 합니다. 칸에 직접 쳐 주세요 (크롬·삼성 인터넷·사파리는 됩니다)',8000);return}
  try{rec&&rec.abort()}catch(x){}rec=new SR();rec.lang='ko-KR';rec.interimResults=false;rec.maxAlternatives=1;jobSay('말 듣는 중… 말씀해 주세요',30);
  rec.onresult=ev=>{const t=ev.results[0][0].transcript;jobSay('말 들음',100);box(t)};rec.onerror=ev=>{jobSay('말 듣기 멈춤',100);toast('말을 듣지 못했습니다 ('+(ev.error||'')+'). 마이크 허용을 확인해 주세요')};rec.start()});

/* ---------- 복사 · 주소 나눠 주기 (지침 15·20) ---------- */
const UA=navigator.userAgent,AND=/Android/i.test(UA),IOS=/iPhone|iPad|iPod/i.test(UA)||(/Macintosh/.test(UA)&&navigator.maxTouchPoints>1),MOB=AND||IOS;
function cpOld(t){try{const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.appendChild(a);a.select();a.setSelectionRange(0,t.length);const ok=document.execCommand('copy');a.remove();return ok}catch(e){return false}}
function cp(t,msg){const done=()=>toast(msg||'주소를 복사했습니다. 보낼 곳에 붙여넣어 주세요');
  if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(done,()=>cpOld(t)?done():toast('복사가 막혀 있습니다. 글자를 길게 눌러 복사해 주세요',7000));return}
  cpOld(t)?done():toast('복사가 막혀 있습니다. 글자를 길게 눌러 복사해 주세요',7000)}
const SHARE_TXT=u=>'계단 데코타일 시공 견적서 '+u;
function tryScheme(h){try{const f=document.createElement('iframe');f.style.display='none';f.src=h;document.body.appendChild(f);setTimeout(()=>f.remove(),2000)}catch(e){}}
function andSend(pkg,u,store){return 'intent:#Intent;action=android.intent.action.SEND;type=text/plain;S.android.intent.extra.TEXT='+encodeURIComponent(SHARE_TXT(u))+';package='+pkg+';S.browser_fallback_url='+encodeURIComponent(store)+';end'}
function appSend(u,app){cp(u,'주소를 복사했습니다');const pkg=app==='kakao'?'com.kakao.talk':'com.webcash.bizplay.collabo';
  const fb=()=>{location.href=AND?andSend(pkg,u,'https://play.google.com/store/apps/details?id='+pkg):(app==='kakao'?'kakaotalk://launch':'flow://')};
  if(MOB){if(navigator.share&&!/KAKAOTALK/i.test(UA)){navigator.share({title:'계단 데코타일 시공 견적서',text:SHARE_TXT(u)}).catch(e=>{if(!e||e.name!=='AbortError')fb()})}else fb();return}
  if(app==='kakao'){tryScheme('kakaotalk://');setTimeout(()=>toast('주소를 복사했습니다. 열린 PC 카카오톡 대화방에 붙여넣어(Ctrl+V) 보내 주세요',7000),400)}
  else{window.open('https://flow.team/main.act','_blank');setTimeout(()=>toast('주소를 복사했습니다. 플로우 대화방에 붙여넣어(Ctrl+V) 보내 주세요',7000),400)}}
function qrInto(el,txt){el.innerHTML='';if(window.QRCode){new QRCode(el,{text:txt,width:240,height:240,correctLevel:QRCode.CorrectLevel.L});return}
  const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';s.onload=()=>qrInto(el,txt);s.onerror=()=>el.textContent='(QR 그림을 불러오지 못했습니다. 주소를 복사해 보내 주세요)';document.head.appendChild(s)}
const SU=OFFICIAL;$('#shareUrl').textContent=SU;
$('#sCopy').onclick=()=>cp(SU);$('#sKakao').onclick=()=>appSend(SU,'kakao');$('#sFlow').onclick=()=>appSend(SU,'flow');
$('#sSms').onclick=()=>{cp(SU,'주소를 복사했습니다');if(MOB)location.href='sms:'+(IOS?'&':'?')+'body='+encodeURIComponent(SHARE_TXT(SU));else{location.href='ms-phone:';setTimeout(()=>toast('휴대폰과 연결 앱이 열리면 문자 칸에 붙여넣어(Ctrl+V) 보내 주세요',8000),500)}};
$('#sQr').onclick=()=>{const q=$('#qr');if(q.innerHTML){q.innerHTML='';return}qrInto(q,SU)};
$('#sOther').onclick=()=>{cp(SU,'주소를 복사했습니다');if(APP&&APP.shareText){APP.shareText(SHARE_TXT(SU));return}if(navigator.share)navigator.share({title:'계단 데코타일 시공 견적서',text:SHARE_TXT(SU),url:SU}).catch(()=>{})};

/* ---------- 바로가기 (지침 14·19·21·37) ---------- */
let instEv=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e});
window.addEventListener('appinstalled',()=>{instEv=null;toast('설치했습니다. 바탕화면(홈 화면)에 시공 견적서 아이콘이 생겼습니다',7000)});
function doPrompt(){const e=instEv;instEv=null;try{e.prompt();e.userChoice.then(r=>{if(r&&r.outcome==='accepted')toast('설치했습니다',4000)}).catch(()=>{})}catch(x){}}
const AND_CHROME=u=>'intent://'+u.replace(/^https:\/\//,'')+'#Intent;scheme=https;package=com.android.chrome;end';
function uuid4(){return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return (c==='x'?r:(r&3|8)).toString(16).toUpperCase()})}
function b64bytes(u){let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
function iosShortcut(u,name){fetch(OFFICIAL+'apple-touch-icon.png?v='+ICON_V).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null).then(buf=>{
  const icon=buf?'<key>Icon</key><data>'+b64bytes(new Uint8Array(buf))+'</data>':'';
  const x='<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>PayloadContent</key><array><dict><key>FullScreen</key><true/>'+icon+'<key>IsRemovable</key><true/><key>Label</key><string>'+esc(name)+'</string><key>PayloadDisplayName</key><string>'+esc(name)+'</string><key>PayloadIdentifier</key><string>io.github.ds4eqm-lgtm.construction-quote.webclip</string><key>PayloadType</key><string>com.apple.webClip.managed</string><key>PayloadUUID</key><string>'+uuid4()+'</string><key>PayloadVersion</key><integer>1</integer><key>Precomposed</key><true/><key>URL</key><string>'+esc(u)+'</string></dict></array><key>PayloadDisplayName</key><string>'+esc(name)+' 바로가기</string><key>PayloadIdentifier</key><string>io.github.ds4eqm-lgtm.construction-quote</string><key>PayloadRemovalDisallowed</key><false/><key>PayloadType</key><string>Configuration</string><key>PayloadUUID</key><string>'+uuid4()+'</string><key>PayloadVersion</key><integer>1</integer></dict></plist>\n';
  dl('construction-quote.mobileconfig',x,'application/x-apple-aspen-config');toast('[허용] → 설정 앱 맨 위 [프로필이 다운로드됨] → [설치]를 누르면 홈 화면에 시공 견적서가 생깁니다',12000)})}
function phoneShortcut(){const u=SCP.o.url,kakao=/KAKAOTALK/i.test(UA),inapp=/KAKAOTALK|NAVER|Line\/|BAND\/|FB_IAB|Instagram|DaumApps|; wv\)/i.test(UA),bip='onbeforeinstallprompt' in window;
  if(instEv){doPrompt();return}
  if(IOS){if(kakao){location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(u);return}if(inapp){toast('사파리로 연 뒤 다시 눌러 주세요',6000);return}iosShortcut(u,SCP.o.name);return}
  if(AND){if(kakao&&!bip){location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(u);return}if(!bip||inapp||!LIVE){location.href=AND_CHROME(u);return}
    toast('크롬 메뉴(⋮) → [홈 화면에 추가]를 누르면 아이콘이 생깁니다',9000);return}
  const mac=/Macintosh/.test(UA);dl('계단데코타일시공견적서'+(mac?'.webloc':'.url'),mac?'<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>URL</key><string>'+esc(u)+'</string></dict></plist>\n':'[InternetShortcut]\r\nURL='+u+'\r\nIconFile='+OFFICIAL+'favicon.ico\r\nIconIndex=0\r\n');toast('바로가기 파일을 받았습니다. 바탕화면으로 옮기면 됩니다',8000)}
SCP.init({name:'계단 데코타일 시공 견적서',url:OFFICIAL,ico:OFFICIAL+'favicon.ico?v='+ICON_V,key:'cq',file:'construction-quote',iconV:ICON_V,btn:$('#bInst'),toast:toast,
  prompt:()=>{if(instEv){doPrompt();return true}return false},phone:phoneShortcut});

if(APP&&APP.shortcut){$('#bInst').onclick=e=>{e.preventDefault();e.stopImmediatePropagation();APP.shortcut()}}
/* ---------- 묻지 않고 저절로 업데이트 (지침 17·31) ---------- */
function verCmp(a,b){const x=String(a).split('.').map(n=>parseInt(n,10)||0),y=String(b).split('.').map(n=>parseInt(n,10)||0);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0?1:-1}return 0}
/* 0.1 → 0.11 → 0.12 … 0.100 처럼 소수점 뒤를 정수로 견줌 */
function getVer(){return fetch('version.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null)}
/* Ver 0.19 잠금 화면(관리자 확인)의 비밀번호 칸에 커서가 있어도 견적서를 쓰는 중이 아니므로 업데이트를 기다리지 않음 */
function busy(){const a=document.activeElement;return (a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&!a.closest('.alk-bg'))||Date.now()-lastKey<20000||$('#sbg').style.display==='flex'}
let updRun=false;
function updGo(j,manual){if(updRun)return;UPDBLINK.on('bUpd','Ver '+j.ver);if(busy()&&!manual){UPDBLINK.on('bUpd','Ver '+j.ver,'쓰고 계신 견적서를 마치면 저절로 바뀝니다. 지금 바로 바꾸려면 이 단추를 누르세요.');setTimeout(()=>updGo(j),15000);jobSay('새 판 Ver '+j.ver+' 있음 · 쓰는 중이라 끝나면 바꿉니다',0);return}
  updRun=true;if(dirty&&cur.at)saveCur();let p=0;const t=setInterval(()=>{p+=20;if(p<=100)jobSay('① 새 판 Ver '+j.ver+' 받기',p===100?99:p);else{clearInterval(t);let q=0;const t2=setInterval(()=>{q+=25;jobSay('새 판 100% 받음 → ② 설치 중',q>=100?99:q);if(q>=100){clearInterval(t2);
    lsS('cq_upd_done',j.ver);(caches&&caches.keys?caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))):Promise.resolve()).catch(()=>{}).then(()=>{if(navigator.serviceWorker)navigator.serviceWorker.getRegistrations().then(R=>Promise.all(R.map(r=>r.update()))).catch(()=>{}).then(()=>location.reload());else location.reload()})}},250)}},250)}
/* Ver 0.21: 앱판이 자기 새 판을 받을 때 진행을 '지금 하는 일'에 보이고, 받는 중·설치 허락 기다림이면 [⟳ 업데이트] 깜빡임 */
window.alAppUpd=function(stage,pct){try{jobSay(stage,pct)}catch(e){}const m=String(stage||'').match(/Ver\s?(0\.\d+)/);
  if(/최신판/.test(stage))UPDBLINK.off('bUpd');else if(/받|설치|허락/.test(stage)&&!/받지 못했/.test(stage))UPDBLINK.on('bUpd',m?'Ver '+m[1]:'',/허락/.test(stage)?'설치 허락을 켜 주시면 바로 설치됩니다.':'앱 새 판을 받아 설치하는 중입니다.')};
function autoUpd(){if(!LIVE)return;getVer().then(j=>{if(j&&j.ver&&verCmp(j.ver,VER)>0)updGo(j);else if(j&&j.ver)UPDBLINK.off('bUpd')})}
$('#bUpd').onclick=()=>{if(APP&&APP.updateNow){APP.updateNow();jobSay('앱 새 판 확인 중',40);return}const b=$('#bUpd');b.textContent='⟳ 확인 중…';b.disabled=true;jobSay('새 판 확인 중',40);getVer().then(j=>{b.textContent='⟳ 업데이트';b.disabled=false;
  if(!j||!j.ver){jobSay('새 판 확인 못 함 (인터넷 연결 확인)',100);toast('새 판을 확인하지 못했습니다. 인터넷 연결을 확인해 주세요');return}
  if(verCmp(j.ver,VER)<=0){UPDBLINK.off('bUpd');jobSay('지금 쓰는 Ver '+VER+'가 최신판입니다',100);toast('지금 쓰는 Ver '+VER+'가 최신판입니다',6000);return}updGo(j,true)})};
(function(){const d=lsG('cq_upd_done');if(d&&verCmp(VER,d)>=0){try{localStorage.removeItem('cq_upd_done')}catch(x){}jobSay('② 설치 100% · 새 판 Ver '+VER+'으로 바뀌었습니다. 견적서는 그대로입니다',100)}})();
if('serviceWorker' in navigator&&LIVE)navigator.serviceWorker.register('sw.js').catch(()=>{});

/* ---------- 관리자 잠금 · 이력 ---------- */
ADMLOCK.init({name:'계단 데코타일 시공 견적서',ns:'cq',ver:()=>VER,get:()=>db.adm,put:c=>{db.adm=c;store()},toast});
HIST.init({name:'계단 데코타일 시공 견적서',ns:'cq',get:()=>db,put:(d,w)=>{db=d;store();if(!db.quotes.find(q=>q.id===cur.id)&&cur.at){cur=blank()}else if(cur.at){const q=db.quotes.find(x=>x.id===cur.id);if(q)cur=clone(q)}fill();drawList()},
  who:()=>lsG('cq_who')||'이 기기',toast,skip:['adm'],depth:2,
  keys:{quotes:'견적서',p:'기본 단가',mats:'자재',comps:'회사',title:'제목'},
  fields:{cust:'받는 분',tel:'연락처',addr:'현장',date:'날짜',floors:'계단 층',steps:'계단 칸',py:'바닥 평',total:'합계',memo:'메모',disc:'깎아 드림',vat:'부가세',comp:'회사',extras:'더 넣은 줄',base:'기본 시공비',perPy:'평당 노임',perStep:'칸당',perFloor:'층당'}});
HIST.buttons($('#hist'),'btn sm');

/* ---------- 시작 ---------- */
$('header h1').textContent=db.title;
cur=blank();fill();drawList();onlineDraw();memDraw();
setTimeout(autoUpd,3000);setInterval(autoUpd,10*60*1000);

/* ---------- Ver 0.25 설정 코드: 회사 정보·단가를 공개 코드에 두지 않고 대표님께만 드린 코드로 한 번 넣기 ---------- */
function setDecode(t){t=String(t||'').trim();const m=t.match(/CQSET1\.([A-Za-z0-9_-]+)/);if(!m)return null;
  try{let b=m[1].replace(/-/g,'+').replace(/_/g,'/');while(b.length%4)b+='=';const bin=atob(b),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
    const o=JSON.parse(new TextDecoder().decode(u));return o&&typeof o==='object'?o:null}catch(e){return null}}
function setNeed(){const h=(db.comps||[]).find(c=>c.id==='hyundai');return !(num(db.p.perStep)>0||num(db.p.base)>0)||(h&&!h.biz)}
async function setApply(t,ask){const o=setDecode(t);if(!o){toast('설정 코드가 아닙니다. CQSET1. 로 시작하는 글자를 통째로 붙여 넣어 주세요.',6000);return false}
  const nc=(o.comps||[]).length,np=Object.keys(o.p||{}).length;
  if(ask&&!(await confirmBox('대표님 회사 정보('+nc+'곳)와 단가('+np+'가지)를 이 기기에 넣을까요?\n넣은 뒤에도 [⚙ 단가·회사 설정]에서 고칠 수 있고, ◀ 뒤로 되돌리기로 취소할 수 있습니다.','넣기')))return false;
  if(o.p)Object.keys(o.p).forEach(k=>{db.p[k]=clone(o.p[k])});
  (o.comps||[]).forEach(x=>{let c=db.comps.find(c=>c.id===x.id);if(!c){c={id:x.id,name:x.name||x.id,foot:FOOT_DEF};db.comps.push(c)}['name','biz','ceo','addr','tel','acct'].forEach(k=>{if(x[k]!=null&&x[k]!=='')c[k]=x[k]})});
  save('회사 정보·단가 넣음 (설정 코드)');if(cur&&!cur.at){cur.p=clone(db.p);cur.mats=clone(db.mats)}try{fill()}catch(e){}
  setBanner();toast('✔ 회사 정보와 단가를 넣었습니다. 이 기기에만 남고 인터넷에는 올라가지 않습니다.',6000);return true}
function setBanner(){let b=$('#setBan');if(!setNeed()){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='setBan';b.className='card';b.style.cssText='border:3px solid #e67e22;background:#fff7e6';
    b.innerHTML='<h2 style="margin-top:0">처음 한 번: 회사 정보와 단가 넣기</h2><div style="font-size:15px;line-height:1.6">이 판은 누구나 받는 공개 주소에 있어서 계좌번호·사업자 정보·단가를 비워 두었습니다.<br>대표님께 따로 드린 <b>설정 코드</b>(CQSET1. 로 시작)를 아래 칸에 붙여 넣고 [넣기]를 누르시면 한 번에 들어갑니다. 넣은 내용은 이 기기에만 남습니다.</div>'+
    '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><input id="setIn" placeholder="CQSET1.… 설정 코드 붙여 넣기" style="flex:1 1 240px;font-size:16px;padding:10px" autocomplete="off"><button class="btn green" id="setGo" data-tip="붙여 넣은 설정 코드로 회사 정보와 단가를 이 기기에 넣습니다.">✔ 넣기</button><button class="btn gray" id="setHand" data-tip="설정 코드 없이 [⚙ 단가·회사 설정]을 열어 직접 칩니다.">⚙ 직접 넣기</button></div>';
    const e=$('#edit');e.parentNode.insertBefore(b,e);
    $('#setGo').onclick=()=>setApply($('#setIn').value,false);$('#setHand').onclick=()=>$('#bSet').click()}}
function setHash(){const h=location.hash||'';if(/CQSET1\./.test(h)){const t=decodeURIComponent(h);try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}setTimeout(()=>setApply(t,true),600)}}
window.addEventListener('hashchange',setHash);setHash();setBanner();
