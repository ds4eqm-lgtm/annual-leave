/* Ver0.15 옛 종이 연차 휴가 신청서 사진 → 글자 읽기 → 신청 내용 찾기
   사진은 이 기기 안에서만 읽습니다 (인터넷으로 보내지 않음). 글자 읽기 부품은 처음 한 번만 받아 옵니다.
   LO.read(file, prog) → {text, items:[{n,c,p,k,am,f,t,d,r,warn}]}, LO.hash(file), LO.key(item) */
(function(root){
'use strict';
const pad=n=>String(n).padStart(2,'0');
/* 사진을 글자 읽기 좋게: 바로 세우기, 크기 맞추기(긴 쪽 2000점), 흑백·대비 */
async function prep(file){
  let bmp;try{bmp=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){bmp=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('사진을 열지 못했습니다'));i.src=URL.createObjectURL(file)})}
  const w=bmp.width,h=bmp.height,L=Math.max(w,h),s=L>2400?2400/L:L<1400?1400/L:1;
  const c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);const x=c.getContext('2d');x.drawImage(bmp,0,0,c.width,c.height);
  try{const d=x.getImageData(0,0,c.width,c.height),a=d.data;let mn=255,mx=0;const g=new Uint8ClampedArray(a.length/4);
    for(let i=0,j=0;i<a.length;i+=4,j++){const v=a[i]*.3+a[i+1]*.59+a[i+2]*.11;g[j]=v;if(v<mn)mn=v;if(v>mx)mx=v}
    const r=Math.max(40,mx-mn);for(let i=0,j=0;i<a.length;i+=4,j++){const v=Math.max(0,Math.min(255,(g[j]-mn)*255/r));a[i]=a[i+1]=a[i+2]=v}x.putImageData(d,0,0)}catch(e){}
  const thumb=(()=>{const t=document.createElement('canvas'),k=160/Math.max(c.width,c.height);t.width=Math.round(c.width*k);t.height=Math.round(c.height*k);t.getContext('2d').drawImage(c,0,0,t.width,t.height);return t.toDataURL('image/jpeg',.6)})();
  const blob=await new Promise(ok=>c.toBlob(ok,'image/png'));return {blob,thumb}}
async function hash(file){try{const b=await file.arrayBuffer();const h=await crypto.subtle.digest('SHA-256',b);return Array.from(new Uint8Array(h)).slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return file.name+'_'+file.size}}
/* 날짜 찾기: 2025.03.10 / 2025-3-10 / 2025년 3월 10일 / 25.03.10 / 3월 10일 / 3/10 */
function dates(t,yHint){const out=[];
  const re=/(20\d{2}|\d{2})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})\s*일?/g;let m;
  while((m=re.exec(t))){let y=+m[1];if(y<100)y+=2000;const mo=+m[2],d=+m[3];if(mo>=1&&mo<=12&&d>=1&&d<=31&&y>=2000&&y<=2100)out.push({i:m.index,e:re.lastIndex,v:y+'-'+pad(mo)+'-'+pad(d),y:1})}
  const re2=/(\d{1,2})\s*월\s*(\d{1,2})\s*일/g;
  while((m=re2.exec(t))){const i=m.index;if(out.some(o=>i>=o.i&&i<o.e))continue;const mo=+m[1],d=+m[2];if(mo>=1&&mo<=12&&d>=1&&d<=31)out.push({i,e:re2.lastIndex,v:(yHint||'????')+'-'+pad(mo)+'-'+pad(d),y:0})}
  return out.sort((a,b)=>a.i-b.i)}
const KW=[['반반차',/반\s*반\s*차/],['반차',/반\s*차/],['하계휴가',/하\s*계\s*휴\s*가|여\s*름\s*휴\s*가/],['건강검진',/건\s*강\s*검\s*진/],['경조사',/경\s*조/],['대체휴무',/대\s*체\s*휴/],['연차',/연\s*차|월\s*차/]];
const CHK='[☑✔✓■●▣√✅◉⊠⊙●■▶]';
const KN=['반반차','반차','하계휴가','건강검진','경조사','대체휴무','연차','기타'];
/* 체크 칸 읽기: 빈 칸은 글자 읽기에서 "ㅁ/□/口"로 나옴. 그 밖의 표시(■ ※ ✔ V m 뽀 등)가 앞에 붙은 종류가 고른 것 */
function boxKind(t){const lines=t.split('\n');let best=null;
  for(const ln of lines){const c=ln.replace(/\s+/g,' ');const hits=[];
    for(const k of KN){const re=new RegExp(k.split('').join('\\s?'),'g');let m;while((m=re.exec(c))){if(k==='반차'&&/반\s?$/.test(c.slice(0,m.index)))continue;if(k==='연차'&&/휴\s?가\s?를|신\s?청/.test(c.slice(m.index,m.index+12)))continue;hits.push({k,i:m.index,e:re.lastIndex})}}
    if(hits.length<2)continue;hits.sort((a,b)=>a.i-b.i);
    const st=hits.map((h,j)=>{let pre=c.slice(j?hits[j-1].e:0,h.i).replace(/\s/g,'');if(!j)pre=pre.replace(/^.*?(구\s?분|분|종\s?류|류)/,'');
      if(/[ㅁ□口ㅇ○]$/.test(pre))return 0;if(pre.length&&/[^가-힣]$|[^가-힣ㅁ□]$|[뽀※■●▣☑✔✓√vVmM]$/.test(pre))return 2;if(/[뽀]$/.test(pre))return 2;return 1});
    const on=hits.filter((h,j)=>st[j]===2);const unk=hits.filter((h,j)=>st[j]===1);
    if(on.length===1)return {k:on[0].k,sure:1};if(!on.length&&unk.length===1&&hits.length-unk.length>=1)best=best||{k:unk[0].k,sure:1}}
  return best}
function kindOf(t,alt){const b=boxKind(t)||(alt?boxKind(alt):null);if(b)return b;
  const one=t.replace(/\n/g,' ');for(const [k,r] of KW){const s=r.source;if(new RegExp(CHK+'\\s*\\(?\\s*(?:'+s+')').test(one))return {k,sure:1}}
  const found=KW.filter(([k,r])=>r.test(one.replace(/연\s*차\s*휴\s*가|휴\s*가\s*신\s*청/g,''))).map(x=>x[0]);
  if(found.length===1)return {k:found[0],sure:1};if(!found.length)return {k:'연차',sure:1};return {k:'연차',sure:0}}
function workDays(a,b){const s=new Date(a+'T00:00:00'),e=new Date(b+'T00:00:00');if(!(s<=e))return 0;let n=0;for(const d=new Date(s);d<=e;d.setDate(d.getDate()+1)){const w=d.getDay();if(w&&w<6)n++}return n}
function parse(text,names,alt){const t=String(text||'').replace(/\r/g,'').replace(/[ \t ]+/g,' ');const one=t.replace(/\n/g,' ');const warn=[];
  /* 이름 */
  let n='';const mn=one.match(/(?:성\s*명|이\s*름|신\s*청\s*인|사\s*원\s*명|직\s*원\s*명)\s*[:：|)\]]?\s*([가-힣](?:\s?[가-힣]){1,3})(?![가-힣])/);if(mn)n=mn[1].replace(/\s/g,'');
  if(names&&names.length){const flat=one.replace(/\s/g,'');const hit=names.filter(x=>x&&flat.includes(x));if(hit.length===1&&hit[0]!==n){if(!n||!names.includes(n))n=hit[0]}}
  if(!n)warn.push('이름을 못 찾음');
  /* 회사 */
  let c='';const mc=one.match(/(?:주식회사|㈜|\(주\))\s*([가-힣A-Za-z]{2,12})/);if(mc)c=mc[1];['오늘까세','오늘가세','오늘가스','새로고침','현대상사'].forEach(x=>{if(!c&&one.replace(/\s/g,'').includes(x))c=x});if(c==='오늘가스'||c==='오늘가세')c='오늘까세';
  const mp=one.match(/(?:부\s*서|직\s*위|직\s*급|소\s*속)\s*[:：|]?\s*([가-힣A-Za-z]{1,10})/);const p=mp?mp[1]:'';
  /* 날짜 */
  const yy=(one.match(/(20\d{2})\s*[.\-\/년]/)||[])[1];let D=dates(one,yy);
  let appDate='';const ma=one.match(/(신\s*청\s*일|작\s*성\s*일|제\s*출\s*일|신\s*청\s*날\s*짜|위와\s*같이[^0-9]{0,30})/);
  if(ma){const after=D.find(d=>d.i>=ma.index);if(after){appDate=after.v;D=D.filter(d=>d!==after)}}
  else if(D.length>2){appDate=D[D.length-1].v;D=D.slice(0,-1)}
  const mk=one.match(/(기\s*간|일\s*시|휴\s*가\s*일|사\s*용\s*일|일\s*자)/);let P=mk?D.filter(d=>d.i>=mk.index):D;if(!P.length)P=D;
  let f=P[0]?P[0].v:'',to=P[1]&&P[1].i-P[0].e<40?P[1].v:f;
  if(f&&to&&to<f){const x=f;f=to;to=x}
  if(!f){warn.push('날짜를 못 찾음');f=appDate||'';to=f}
  if(/\?/.test(f)){warn.push('연도를 못 찾음');if(appDate){f=appDate.slice(0,4)+f.slice(4);to=appDate.slice(0,4)+to.slice(4)}}
  /* 종류·일수 */
  const ko=kindOf(t,alt);let k=ko.k;if(!ko.sure)warn.push('종류 확인 필요');
  let am=/오\s*전/.test(one)&&!/오\s*후/.test(one)?'오전':/오\s*후/.test(one)&&!/오\s*전/.test(one)?'오후':'';
  let rest=one;D.concat(appDate?[]:[]).forEach(()=>{});rest=rest.replace(/(20\d{2}|\d{2})\s*[.\-\/년]\s*\d{1,2}\s*[.\-\/월]\s*\d{1,2}\s*일?/g,' ').replace(/\d{1,2}\s*월\s*\d{1,2}\s*일/g,' ');
  let d=0;const md=rest.match(/(?:일\s*수|총|계|기\s*간)[^0-9]{0,8}(\d{1,2}(?:\.\d{1,2})?)\s*일/)||rest.match(/\(\s*(\d{1,2}(?:\.\d{1,2})?)\s*일\s*간?\s*\)/)||rest.match(/(\d{1,2}(?:\.\d{1,2})?)\s*일\s*간/);
  if(md)d=+md[1];if(d>40)d=0;
  if(k==='반차'){d=0.5;to=f}else if(k==='반반차'){d=0.25;to=f}
  else if(!d){d=f&&to?workDays(f,to)||1:1;if(f)warn.push('일수는 날짜로 셈')}
  if(d===0.5&&k==='연차')k='반차';if(d===0.25&&k==='연차')k='반반차';
  const mr=one.match(/(?:사\s*유|내\s*용|목\s*적)\s*[:：|]?\s*([^:：|]{1,40}?)(?=\s*(?:비\s*상|연\s*락|업\s*무|인\s*계|위와|신\s*청|$))/);const r=mr?mr[1].trim():'';
  let rr=/[가-힣]/.test(r)?r:'';if(!rr&&alt){const a2=parse(alt,names);if(a2.r)rr=a2.r}
  return {n,c,p,k,am,f,t:to||f,d,r:rr,app:appDate,warn}}

/* Ver0.18 누적 신청서: 같은 양식에 달마다 날짜 줄이 하나씩 늘어나는 것 → 날짜 줄마다 한 건씩 */
function lineKind(l){if(/반\s*반\s*차/.test(l))return '반반차';if(/반\s*차|오\s*전|오\s*후/.test(l))return '반차';if(/하\s*계|여\s*름/.test(l))return '하계휴가';if(/건\s*강\s*검\s*진/.test(l))return '건강검진';if(/경\s*조/.test(l))return '경조사';if(/대\s*체/.test(l))return '대체휴무';return ''}
function parseAll(text,names,alt){const base=parse(text,names,alt);const t=String(text||'').replace(/\r/g,'');
  const yy=(t.match(/(20\d{2})\s*[.\-\/년]/)||[])[1];
  const lines=t.split('\n').map(l=>l.replace(/[ \t ]+/g,' ').trim()).filter(Boolean);
  const cand=[];lines.forEach((l,i)=>{if(/신\s*청\s*일|작\s*성\s*일|제\s*출\s*일|위와\s*같이|입\s*사\s*일|생\s*년/.test(l))return;const D=dates(l,yy);if(D.length)cand.push({l,i,D})});
  const tilde=cand.some(c=>c.D.length>=2&&/[~∼\-]|부\s*터/.test(c.l.slice(c.D[0].e,c.D[1].i)));
  const multi=cand.length>=3||(cand.length===2&&!tilde&&!/[~∼]\s*$/.test(cand[0].l)&&!/^\s*[~∼]/.test(cand[1].l)&&cand[1].i-cand[0].i===1&&!/기\s*간/.test(cand[0].l));
  if(!multi)return [base];
  const out=[];cand.forEach(c=>{const f=c.D[0].v;if(/\?/.test(f))return;let to=f;if(c.D.length>=2&&/[~∼]|부\s*터/.test(c.l.slice(c.D[0].e,c.D[1].i)))to=c.D[1].v;
    const rest=c.l.slice(0,c.D[0].i)+' '+c.l.slice(c.D[c.D.length-1].e);let k=lineKind(rest)||'연차';
    let d=0;const md=rest.match(/(\d{1,2}(?:\.\d{1,2})?)\s*일/);if(md&&+md[1]<=40)d=+md[1];
    if(k==='반차')d=0.5;else if(k==='반반차')d=0.25;else if(!d)d=workDays(f,to)||1;if(d===0.5&&k==='연차')k='반차';if(d===0.25&&k==='연차')k='반반차';
    const am=/오\s*전/.test(rest)?'오전':/오\s*후/.test(rest)?'오후':'';
    const rr=(rest.replace(/\d+(\.\d+)?\s*일|반\s*반\s*차|반\s*차|연\s*차|오\s*전|오\s*후|하\s*계\s*휴\s*가|건\s*강\s*검\s*진|^\s*\d+\s*[.)]?/g,' ').match(/[가-힣][가-힣 ]{1,30}/)||[''])[0].trim();
    out.push({n:base.n,c:base.c,p:base.p,k,am,f,t:to,d,r:rr,app:base.app,warn:['누적 신청서 '+cand.length+'줄 중 하나']})});
  return out.length?out:[base]}
function key(it){return [it.n||'',it.f||'',it.k||''].join('|')}
async function read(file,prog){if(!root.DR)throw new Error('문서 읽는 부품이 없습니다');prog&&prog(0.02,'사진 바로 세우기·흑백으로 다듬기');
  const {blob,thumb}=await prep(file);prog&&prog(0.1,'글자 읽기 준비');
  const f2=new File([blob],'photo.png',{type:'image/png'});
  const text=await root.DR.text(f2,(p,s)=>prog&&prog(0.1+p*0.45,s==='recognizing text'?'글자 읽는 중 (1차: 표 칸)':'글자 읽기 준비'),'4');
  const alt=await root.DR.text(f2,(p,s)=>prog&&prog(0.55+p*0.45,'글자 읽는 중 (2차: 체크 칸)'),'3');
  return {text,alt,thumb}}
root.LO={prep,hash,parse,parseAll,read,key,workDays};
})(this);
