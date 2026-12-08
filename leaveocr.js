/* Ver0.15 옛 종이 연차 휴가 신청서 사진 → 글자 읽기 → 신청 내용 찾기
   사진은 이 기기 안에서만 읽습니다 (인터넷으로 보내지 않음). 글자 읽기 부품은 처음 한 번만 받아 옵니다.
   LO.read(file, prog) → {text, items:[{n,c,p,k,am,f,t,d,r,warn}]}, LO.hash(file), LO.key(item) */
(function(root){
'use strict';
const pad=n=>String(n).padStart(2,'0');
/* Ver0.148 종이 반듯하게 펴기: 사진에서 흰 종이(가장 큰 밝은 덩어리)의 네 귀퉁이를 찾아, 기울기·원근(비스듬히 찍힘)을 바로잡아 직사각형으로 폄.
   찾지 못하거나 미덥지 않으면 펴지 않고 그대로 씀. 원본 사진 파일은 바꾸지 않음 (펴는 것은 글자 읽기용 사본) */
function homo(src,dst){/* dst(u,v) → src(x,y) 8개 미지수 */const A=[],b=[];
  for(let i=0;i<4;i++){const [u,v]=dst[i],[x,y]=src[i];A.push([u,v,1,0,0,0,-u*x,-v*x]);b.push(x);A.push([0,0,0,u,v,1,-u*y,-v*y]);b.push(y)}
  const n=8;for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];[b[c],b[p]]=[b[p],b[c]];const d=A[c][c];if(Math.abs(d)<1e-12)return null;
    for(let r=0;r<n;r++){if(r===c)continue;const f=A[r][c]/d;if(!f)continue;for(let k=c;k<n;k++)A[r][k]-=f*A[c][k];b[r]-=f*b[c]}}
  return b.map((v,i)=>v/A[i][i])}
function findQuad(c){const W=c.width,H=c.height,k=Math.min(1,480/Math.max(W,H)),w=Math.max(8,Math.round(W*k)),h=Math.max(8,Math.round(H*k));
  const s=document.createElement('canvas');s.width=w;s.height=h;const x=s.getContext('2d');x.drawImage(c,0,0,w,h);const a=x.getImageData(0,0,w,h).data;
  const g=new Uint8Array(w*h),hist=new Array(256).fill(0);for(let i=0,j=0;j<w*h;i+=4,j++){const v=(a[i]*.3+a[i+1]*.59+a[i+2]*.11)|0;g[j]=v;hist[v]++}
  /* 오츠 문턱값: 밝은 종이와 어두운 바닥 나누기 */
  let tot=w*h,sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let sB=0,wB=0,best=0,th=128;for(let i=0;i<256;i++){wB+=hist[i];if(!wB)continue;const wF=tot-wB;if(!wF)break;sB+=i*hist[i];const mB=sB/wB,mF=(sum-sB)/wF,bt=wB*wF*(mB-mF)*(mB-mF);if(bt>best){best=bt;th=i}}
  const m=new Uint8Array(w*h);for(let j=0;j<w*h;j++)m[j]=g[j]>th?1:0;
  /* 가장 큰 밝은 덩어리 (글자 구멍은 상관없음, 바깥 귀퉁이만 씀) */
  const lab=new Int32Array(w*h),q=new Int32Array(w*h);let bestN=0,bestL=0,L=0;
  for(let s0=0;s0<w*h;s0++){if(!m[s0]||lab[s0])continue;L++;let qh=0,qt=0;q[qt++]=s0;lab[s0]=L;let n=0;
    while(qh<qt){const p=q[qh++];n++;const px=p%w,py=(p/w)|0;if(px>0&&m[p-1]&&!lab[p-1]){lab[p-1]=L;q[qt++]=p-1}if(px<w-1&&m[p+1]&&!lab[p+1]){lab[p+1]=L;q[qt++]=p+1}if(py>0&&m[p-w]&&!lab[p-w]){lab[p-w]=L;q[qt++]=p-w}if(py<h-1&&m[p+w]&&!lab[p+w]){lab[p+w]=L;q[qt++]=p+w}}
    if(n>bestN){bestN=n;bestL=L}}
  if(bestN<w*h*0.15)return null;
  let tl=null,tr=null,br=null,bl=null,vtl=1e9,vtr=-1e9,vbr=-1e9,vbl=1e9,touch=0;
  for(let y=0;y<h;y++)for(let x0=0;x0<w;x0++){if(lab[y*w+x0]!==bestL)continue;if(x0===0||y===0||x0===w-1||y===h-1)touch++;const s1=x0+y,d1=x0-y;if(s1<vtl){vtl=s1;tl=[x0,y]}if(s1>vbr){vbr=s1;br=[x0,y]}if(d1>vtr){vtr=d1;tr=[x0,y]}if(d1<vbl){vbl=d1;bl=[x0,y]}}
  const Q=[tl,tr,br,bl];const area=Math.abs(Q.reduce((s2,p,i)=>{const n2=Q[(i+1)%4];return s2+p[0]*n2[1]-n2[0]*p[1]},0))/2;
  /* 종이가 화면을 거의 다 채우거나(펼 필요 없음), 네 귀퉁이 모양이 이상하면 펴지 않음 */
  if(area<w*h*0.18||touch>(w+h)*1.2)return null;
  const side=(p,r)=>Math.hypot(p[0]-r[0],p[1]-r[1]);const sides=[side(tl,tr),side(tr,br),side(br,bl),side(bl,tl)];if(Math.min(...sides)<Math.min(w,h)*0.25)return null;
  for(let i=0;i<4;i++){const p=Q[i],n2=Q[(i+1)%4],n3=Q[(i+2)%4];if(((n2[0]-p[0])*(n3[1]-n2[1])-(n2[1]-p[1])*(n3[0]-n2[0]))<=0)return null}
  const fill=bestN/area;if(fill<0.85)return null;
  /* 이미 반듯하면 (귀퉁이가 사진 귀퉁이 가까이) 그대로 */
  const R=1/k;return {q:Q.map(p=>[p[0]*R,p[1]*R]),already:area>w*h*0.93}}
function flatten(c){let F;try{F=findQuad(c)}catch(e){return null}if(!F||F.already)return null;const [tl,tr,br,bl]=F.q;
  const d=(p,r)=>Math.hypot(p[0]-r[0],p[1]-r[1]);let W=Math.round((d(tl,tr)+d(bl,br))/2),H=Math.round((d(tl,bl)+d(tr,br))/2);const cap=2400/Math.max(W,H);if(cap<1){W=Math.round(W*cap);H=Math.round(H*cap)}
  const M=homo(F.q,[[0,0],[W,0],[W,H],[0,H]]);if(!M)return null;
  const sx=c.getContext('2d').getImageData(0,0,c.width,c.height),S=sx.data,SW=c.width,SH=c.height;
  const o=document.createElement('canvas');o.width=W;o.height=H;const ox=o.getContext('2d'),od=ox.createImageData(W,H),D=od.data;
  for(let v=0;v<H;v++)for(let u=0;u<W;u++){const z=M[6]*u+M[7]*v+1,X=(M[0]*u+M[1]*v+M[2])/z,Y=(M[3]*u+M[4]*v+M[5])/z;const o4=(v*W+u)*4;
    const x0=Math.floor(X),y0=Math.floor(Y);if(x0<0||y0<0||x0>=SW-1||y0>=SH-1){D[o4]=D[o4+1]=D[o4+2]=255;D[o4+3]=255;continue}
    const fx=X-x0,fy=Y-y0,i00=(y0*SW+x0)*4,i10=i00+4,i01=i00+SW*4,i11=i01+4;
    for(let ch=0;ch<3;ch++)D[o4+ch]=(S[i00+ch]*(1-fx)+S[i10+ch]*fx)*(1-fy)+(S[i01+ch]*(1-fx)+S[i11+ch]*fx)*fy;D[o4+3]=255}
  ox.putImageData(od,0,0);return o}
/* 사진을 글자 읽기 좋게: 바로 세우기, 크기 맞추기(긴 쪽 2000점), 흑백·대비 */
async function prep(file){
  let bmp;try{bmp=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){bmp=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('사진을 열지 못했습니다'));i.src=URL.createObjectURL(file)})}
  const w=bmp.width,h=bmp.height,L=Math.max(w,h),s=L>2400?2400/L:L<1400?1400/L:1;
  let c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);let x=c.getContext('2d');x.drawImage(bmp,0,0,c.width,c.height);
  let flat=false;const fc=flatten(c);if(fc){c=fc;x=c.getContext('2d');flat=true}
  try{const d=x.getImageData(0,0,c.width,c.height),a=d.data;let mn=255,mx=0;const g=new Uint8ClampedArray(a.length/4);
    for(let i=0,j=0;i<a.length;i+=4,j++){const v=a[i]*.3+a[i+1]*.59+a[i+2]*.11;g[j]=v;if(v<mn)mn=v;if(v>mx)mx=v}
    const r=Math.max(40,mx-mn);for(let i=0,j=0;i<a.length;i+=4,j++){const v=Math.max(0,Math.min(255,(g[j]-mn)*255/r));a[i]=a[i+1]=a[i+2]=v}x.putImageData(d,0,0)}catch(e){}
  const thumb=(()=>{const t=document.createElement('canvas'),k=160/Math.max(c.width,c.height);t.width=Math.round(c.width*k);t.height=Math.round(c.height*k);t.getContext('2d').drawImage(c,0,0,t.width,t.height);return t.toDataURL('image/jpeg',.6)})();
  const blob=await new Promise(ok=>c.toBlob(ok,'image/png'));return {blob,thumb,flat}}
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
async function read(file,prog){if(!root.DR)throw new Error('문서 읽는 부품이 없습니다');prog&&prog(0.02,'사진 바로 세우기·종이 반듯하게 펴기·흑백으로 다듬기');
  const {blob,thumb,flat}=await prep(file);prog&&prog(0.1,'글자 읽기 준비');
  const f2=new File([blob],'photo.png',{type:'image/png'});
  const text=await root.DR.text(f2,(p,s)=>prog&&prog(0.1+p*0.45,s==='recognizing text'?'글자 읽는 중 (1차: 표 칸)':'글자 읽기 준비'),'4');
  const alt=await root.DR.text(f2,(p,s)=>prog&&prog(0.55+p*0.45,'글자 읽는 중 (2차: 체크 칸)'),'3');
  return {text,alt,thumb,flat}}
root.LO={flatten,findQuad,prep,hash,parse,parseAll,read,key,workDays};
})(this);
