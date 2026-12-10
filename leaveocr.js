/* Ver 0.15 옛 종이 연차 휴가 신청서 사진 → 글자 읽기 → 신청 내용 찾기
   사진은 이 기기 안에서만 읽습니다 (인터넷으로 보내지 않음). 글자 읽기 부품은 처음 한 번만 받아 옵니다.
   LO.read(file, prog) → {text, items:[{n,c,p,k,am,f,t,d,r,warn}]}, LO.hash(file), LO.key(item) */
(function(root){
'use strict';
const pad=n=>String(n).padStart(2,'0');
/* Ver 0.148 종이 반듯하게 펴기: 사진에서 흰 종이(가장 큰 밝은 덩어리)의 네 귀퉁이를 찾아, 기울기·원근(비스듬히 찍힘)을 바로잡아 직사각형으로 폄.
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
  /* 0.153 네 변이 정말 종이 가장자리인지 확인: 변을 따라 안쪽(종이)과 바깥(바닥)의 밝기 차이가 뚜렷해야 함. 옆에 흰 종이가 겹쳐 있거나 종이가 화면 밖으로 나가면 펴지 않음 */
  const cx=(tl[0]+tr[0]+br[0]+bl[0])/4,cy=(tl[1]+tr[1]+br[1]+bl[1])/4;const G2=(x1,y1)=>{x1=Math.round(x1);y1=Math.round(y1);return x1<0||y1<0||x1>=w||y1>=h?-1:g[y1*w+x1]};
  for(let i=0;i<4;i++){const P=Q[i],N2=Q[(i+1)%4];let ok=0,all=0;const dx=N2[0]-P[0],dy=N2[1]-P[1],L2=Math.hypot(dx,dy);let nx=-dy/L2,ny=dx/L2;const mx=(P[0]+N2[0])/2,my=(P[1]+N2[1])/2;if((cx-mx)*nx+(cy-my)*ny<0){nx=-nx;ny=-ny}
    for(let t=0.1;t<=0.9;t+=0.02){const x1=P[0]+dx*t,y1=P[1]+dy*t,a1=G2(x1+nx*4,y1+ny*4),b1=G2(x1-nx*4,y1-ny*4);all++;if(a1>=0&&b1>=0&&a1-b1>=25)ok++}
    if(ok/all<0.7)return null}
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
/* 0.153 기울기 바로잡기: 글줄이 가장 또렷하게 가로로 늘어서는 각도(±6도)를 찾아 그만큼 돌림 */
function deskew(c){const W=c.width,H=c.height,k=Math.min(1,700/Math.max(W,H)),w=Math.round(W*k),h=Math.round(H*k);const s=document.createElement('canvas');s.width=w;s.height=h;const x=s.getContext('2d');x.drawImage(c,0,0,w,h);const a=x.getImageData(0,0,w,h).data;
  const pts=[];for(let y=0;y<h;y++)for(let x0=0;x0<w;x0++){const i=(y*w+x0)*4;if(a[i]*.3+a[i+1]*.59+a[i+2]*.11<110)pts.push(x0,y)}if(pts.length<200)return c;
  let best=0,bs=-1;for(let d=-6;d<=6.001;d+=0.2){const t=Math.tan(d*Math.PI/180),cnt=new Float64Array(h*2+w);let sc=0;for(let i=0;i<pts.length;i+=2){const r=Math.round(pts[i+1]+pts[i]*t)+w;cnt[r]++}for(let i=0;i<cnt.length;i++)sc+=cnt[i]*cnt[i];if(sc>bs){bs=sc;best=d}}
  if(Math.abs(best)<0.3)return c;const r=-best*Math.PI/180;const o=document.createElement('canvas');o.width=W;o.height=H;const ox=o.getContext('2d');ox.fillStyle='#fff';ox.fillRect(0,0,W,H);ox.translate(W/2,H/2);ox.rotate(r);ox.drawImage(c,-W/2,-H/2);o._ang=best;return o}
/* 0.153 표 선 지우기: 옛 신청서는 칸 선이 많아 글자 읽기가 선을 글자로 잘못 읽거나 칸 안 글을 놓침 → 길게 이어진 가로·세로 선만 흰색으로 지움 (글자는 그대로) */
/* 0.153 고르게 흑백: 그늘진 곳·회색 종이도 글자만 검게 (둘레 평균보다 어두운 점만 검정) */
function binar(d,W,H){const a=d.data,N=W*H,I=new Float64Array((W+1)*(H+1));for(let y=0;y<H;y++){let rs=0;for(let x=0;x<W;x++){rs+=a[(y*W+x)*4];I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+rs}}
  const r=Math.max(8,Math.round(Math.min(W,H)/60)),o=new Uint8Array(N);for(let y=0;y<H;y++){const y0=Math.max(0,y-r),y1=Math.min(H,y+r+1);for(let x=0;x<W;x++){const x0=Math.max(0,x-r),x1=Math.min(W,x+r+1);const m=(I[y1*(W+1)+x1]-I[y0*(W+1)+x1]-I[y1*(W+1)+x0]+I[y0*(W+1)+x0])/((y1-y0)*(x1-x0));o[y*W+x]=a[(y*W+x)*4]<m*0.82-4?0:255}}
  for(let j=0;j<N;j++){const i=j*4;a[i]=a[i+1]=a[i+2]=o[j]}}
function unline(d,W,H,keep){binar(d,W,H);if(keep)keep.bn=new Uint8ClampedArray(d.data);const a=d.data,TH=128,dark=i=>a[i]<TH;const hl=Math.max(50,W*0.05)|0,vl=Math.max(60,H*0.03)|0;const kill=new Uint8Array(W*H);
  for(let y=0;y<H;y++){let st=-1;for(let x=0;x<=W;x++){const dk=x<W&&dark((y*W+x)*4);if(dk&&st<0)st=x;if(!dk&&st>=0){if(x-st>=hl)for(let k=st;k<x;k++)kill[y*W+k]=1;st=-1}}}
  for(let x=0;x<W;x++){let st=-1;for(let y=0;y<=H;y++){const dk=y<H&&dark((y*W+x)*4);if(dk&&st<0)st=y;if(!dk&&st>=0){if(y-st>=vl)for(let k=st;k<y;k++)kill[k*W+x]=1;st=-1}}}
  for(let j=0;j<W*H;j++)if(kill[j]){const i=j*4;a[i]=a[i+1]=a[i+2]=255}}
/* 사진을 글자 읽기 좋게: 바로 세우기, 크기 맞추기(긴 쪽 2000점), 흑백·대비 */
/* 0.206 표 테두리로 펴기: 종이가 다른 종이 위에 겹쳐 있어 종이 가장자리를 못 찾을 때, 인쇄된 표의 굵은 테두리(가장 큰 빈 사각형 덩어리) 네 귀퉁이로 원근·기울기를 바로잡음. 맨 위 표의 위 귀퉁이 + 맨 아래 표의 아래 귀퉁이를 씀 */
function tableQuad(c){const W=c.width,H=c.height,k=Math.min(1,1000/Math.max(W,H)),w=Math.round(W*k),h=Math.round(H*k);
  const s=document.createElement('canvas');s.width=w;s.height=h;const x=s.getContext('2d');x.drawImage(c,0,0,w,h);const a=x.getImageData(0,0,w,h).data;
  const g=new Float32Array(w*h);for(let i=0,j=0;j<w*h;i+=4,j++)g[j]=a[i]*.3+a[i+1]*.59+a[i+2]*.11;
  const I=new Float64Array((w+1)*(h+1));for(let y=0;y<h;y++){let rs=0;for(let x0=0;x0<w;x0++){rs+=g[y*w+x0];I[(y+1)*(w+1)+x0+1]=I[y*(w+1)+x0+1]+rs}}
  const r=Math.max(6,Math.round(Math.min(w,h)/40));const m=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x0=0;x0<w;x0++){const xa=Math.max(0,x0-r),xb=Math.min(w,x0+r+1),ya=Math.max(0,y-r),yb=Math.min(h,y+r+1);const mean=(I[yb*(w+1)+xb]-I[ya*(w+1)+xb]-I[yb*(w+1)+xa]+I[ya*(w+1)+xa])/((xb-xa)*(yb-ya));if(g[y*w+x0]<mean-18)m[y*w+x0]=1}
  const lab=new Int32Array(w*h),q=new Int32Array(w*h);let L=0;const comps=[];
  for(let s0=0;s0<w*h;s0++){if(!m[s0]||lab[s0])continue;L++;let qh=0,qt=0;q[qt++]=s0;lab[s0]=L;let n=0,x0=w,x1=0,y0=h,y1=0,tl=null,tr=null,br=null,bl=null,vtl=1e9,vtr=-1e9,vbr=-1e9,vbl=1e9;
    while(qh<qt){const p=q[qh++];n++;const px=p%w,py=(p/w)|0;if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py;const s1=px+py,d1=px-py;if(s1<vtl){vtl=s1;tl=[px,py]}if(s1>vbr){vbr=s1;br=[px,py]}if(d1>vtr){vtr=d1;tr=[px,py]}if(d1<vbl){vbl=d1;bl=[px,py]}
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const nx=px+dx,ny=py+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const np=ny*w+nx;if(m[np]&&!lab[np]){lab[np]=L;q[qt++]=np}}}
    comps.push({n,x0,x1,y0,y1,q:[tl,tr,br,bl],fill:n/((x1-x0+1)*(y1-y0+1))})}
  /* 표 테두리: 넓고(폭 35% 이상) 높이가 있으며 속이 비어 있음(채움 25% 미만) */
  const T=comps.filter(o=>o.x0>2&&o.y0>2&&o.x1<w-3&&o.y1<h-3&&o.x1-o.x0>w*0.35&&o.y1-o.y0>h*0.06&&o.fill<0.25).sort((a,b)=>(b.x1-b.x0)*(b.y1-b.y0)-(a.x1-a.x0)*(a.y1-a.y0));
  if(!T.length)return null;const R=1/k;return {all:T.map(t=>({q:t.q.map(p=>[p[0]*R,p[1]*R]),bb:[t.x0*R,t.y0*R,t.x1*R,t.y1*R]})),q:T[0].q.map(p=>[p[0]*R,p[1]*R])}}
function tableFlatten(c){const F=tableQuad(c);if(!F)return null;
  /* 표 두 개 이상이면 맨 위 표의 위 두 귀퉁이 + 맨 아래 표의 아래 두 귀퉁이로 더 넓은 사각형 */
  let Q=F.q;if(F.all.length>=2){const A=F.all.slice().sort((a,b)=>a.bb[1]-b.bb[1]);const top=A[0],bot=A[A.length-1];Q=[top.q[0],top.q[1],bot.q[2],bot.q[3]]}
  const [tl,tr,br,bl]=Q;const d=(p,r)=>Math.hypot(p[0]-r[0],p[1]-r[1]);const tw=(d(tl,tr)+d(bl,br))/2,th=(d(tl,bl)+d(tr,br))/2;
  const ang=Math.abs(Math.atan2(tr[1]-tl[1],tr[0]-tl[0]))*180/Math.PI,skew=Math.abs(d(tl,tr)-d(bl,br))/tw+Math.abs(d(tl,bl)-d(tr,br))/th;
  const ox=tl[0],oy=tl[1];const dst=[[ox,oy],[ox+tw,oy],[ox+tw,oy+th],[ox,oy+th]];const M=homo(Q,dst);if(!M)return null;
  const S=c.getContext('2d').getImageData(0,0,c.width,c.height).data,SW=c.width,SH=c.height,W=SW,H=SH;
  const o=document.createElement('canvas');o.width=W;o.height=H;const ox2=o.getContext('2d'),od=ox2.createImageData(W,H),D=od.data;
  for(let v=0;v<H;v++)for(let u=0;u<W;u++){const z=M[6]*u+M[7]*v+1,X=(M[0]*u+M[1]*v+M[2])/z,Y=(M[3]*u+M[4]*v+M[5])/z;const o4=(v*W+u)*4;const x0=Math.floor(X),y0=Math.floor(Y);
    if(x0<0||y0<0||x0>=SW-1||y0>=SH-1){D[o4]=D[o4+1]=D[o4+2]=255;D[o4+3]=255;continue}const fx=X-x0,fy=Y-y0,i00=(y0*SW+x0)*4,i10=i00+4,i01=i00+SW*4,i11=i01+4;
    for(let ch=0;ch<3;ch++)D[o4+ch]=(S[i00+ch]*(1-fx)+S[i10+ch]*fx)*(1-fy)+(S[i01+ch]*(1-fx)+S[i11+ch]*fx)*fy;D[o4+3]=255}
  if(ang<0.3&&skew<0.01)return null;ox2.putImageData(od,0,0);o._tq={Q,dst,ang,skew,n:F.all.length};return o}

/* 0.206 손글씨 숫자 알아보기: 손으로 쓴 숫자 7만 장(MNIST)으로 익힌 작은 신경망(lib/digits.json, 35KB, 이 기기 안에서만 계산). 글자 읽기(tesseract)가 손글씨 숫자를 거의 못 읽어서 따로 둠 */
let DG=null;async function dgLoad(){if(DG)return DG;const j=await (await fetch(new URL('lib/digits.json',document.baseURI||location.href).href)).json();const L=[];for(let i=0;j['w'+i];i++){const bin=atob(j['w'+i]);const q=new Int8Array(bin.length);for(let k=0;k<bin.length;k++)q[k]=(bin.charCodeAt(k)<<24)>>24;const [r,c]=j['sh'+i];const W=new Float32Array(r*c);for(let k=0;k<W.length;k++)W[k]=q[k]*j['s'+i];L.push({W,r,c,b:j['b'+i]})}DG=L;return L}
function dgRun(v){let x=v;DG.forEach((l,i)=>{const o=new Float32Array(l.c);for(let cI=0;cI<l.c;cI++){let s=l.b[cI];for(let rI=0;rI<l.r;rI++)s+=x[rI]*l.W[rI*l.c+cI];o[cI]=i<DG.length-1?Math.max(0,s):s}x=o});const m=Math.max(...x);const e=Array.from(x,z=>Math.exp(z-m));const t=e.reduce((a,b)=>a+b,0);return e.map(z=>z/t)}
/* 칸 안 손글씨 숫자 나누기: 어두운 점 덩어리 → 인쇄 글자(작음)·표 선(너무 김)·티끌 빼고 → 가로로 겹치는 덩어리 묶기 → 16×16으로 줄여 알아봄 */
async function hwDigits(c,box,minH,mask,thr){await dgLoad();let [x0,y0,x1,y1]=box.map(Math.round);x0=Math.max(0,x0);y0=Math.max(0,y0);x1=Math.min(c.width,x1);y1=Math.min(c.height,y1);const w=x1-x0,h=y1-y0;if(w<6||h<6)return {v:'',p:[]};
  const a=c.getContext('2d').getImageData(x0,y0,w,h).data;const g=new Float32Array(w*h);let sum=0;for(let i=0,j=0;j<w*h;i+=4,j++){g[j]=a[i]*.3+a[i+1]*.59+a[i+2]*.11;sum+=g[j]}const bg=[...g].sort((p,q)=>p-q)[Math.floor(w*h*0.6)];
  const m=new Uint8Array(w*h);for(let j=0;j<w*h;j++)m[j]=g[j]<bg-(thr||45)?1:0;const lab=new Int32Array(w*h),q=new Int32Array(w*h);const C=[];let L=0;
  for(let s0=0;s0<w*h;s0++){if(!m[s0]||lab[s0])continue;L++;let qh=0,qt=0;q[qt++]=s0;lab[s0]=L;let n=0,ax=w,bx=0,ay=h,by=0;while(qh<qt){const p=q[qh++];n++;const px=p%w,py=(p/w)|0;if(px<ax)ax=px;if(px>bx)bx=px;if(py<ay)ay=py;if(py>by)by=py;for(const d of [1,-1,w,-w,w+1,w-1,-w+1,-w-1]){const np=p+d;if(np<0||np>=w*h)continue;const nx=np%w;if(Math.abs(nx-px)>1)continue;if(m[np]&&!lab[np]){lab[np]=L;q[qt++]=np}}}
    C.push({L,n,ax,bx,ay,by})}
  const inMask=o=>{if(!mask)return false;const mx=x0+(o.ax+o.bx)/2,my=y0+(o.ay+o.by)/2;return mask.some(k=>mx>=k[0]&&mx<=k[2]&&my>=k[1]&&my<=k[3])};
  const ok=C.filter(o=>{const ch=o.by-o.ay+1,cw=o.bx-o.ax+1;if(o.n<6||inMask(o))return false;if(ch>h*0.92||cw>w*0.92)return false;if(o.ay<=0&&o.by>=h-1)return false;return true});
  /* 가로로 겹치는 것 묶기 */ok.sort((p,q2)=>p.ax-q2.ax);const G=[];ok.forEach(o=>{const last=G[G.length-1];if(last&&o.ax<=last.bx-Math.min(o.bx-o.ax,last.bx-last.ax)*0.3){last.ax=Math.min(last.ax,o.ax);last.bx=Math.max(last.bx,o.bx);last.ay=Math.min(last.ay,o.ay);last.by=Math.max(last.by,o.by);last.Ls.push(o.L);last.n+=o.n}else G.push({ax:o.ax,bx:o.bx,ay:o.ay,by:o.by,Ls:[o.L],n:o.n})});
  let keep=G.filter(o=>o.by-o.ay+1>=(minH||h*0.3)&&o.n>=12);
  /* 붙여 쓴 숫자(가로로 긴 덩어리)는 세로 잉크가 가장 적은 곳에서 나눔 */
  const med=(()=>{const H2=keep.map(o=>o.by-o.ay+1).sort((p2,q2)=>p2-q2);return H2[H2.length>>1]||h})();const sp=[];
  for(const o of keep){const cw=o.bx-o.ax+1,ch=Math.max(o.by-o.ay+1,med*0.8);const k=Math.round(cw/(ch*0.66));if(k<2){sp.push(o);continue}
    const col=[];for(let xx=o.ax;xx<=o.bx;xx++){let n=0;for(let yy=o.ay;yy<=o.by;yy++)if(o.Ls.includes(lab[yy*w+xx]))n++;col.push(n)}
    const cuts=[];for(let i=1;i<k;i++){const e=Math.round(cw*i/k),r=Math.round(cw/k*0.35);let bi=e,bv=1e9;for(let x2=Math.max(1,e-r);x2<=Math.min(cw-2,e+r);x2++){const v2=col[x2-1]+col[x2]+col[x2+1];if(v2<bv){bv=v2;bi=x2}}cuts.push(bi)}
    let st=0;[...cuts,cw].forEach(ct=>{let ay=1e9,by=-1,n=0;for(let xx=o.ax+st;xx<o.ax+ct;xx++)for(let yy=o.ay;yy<=o.by;yy++)if(o.Ls.includes(lab[yy*w+xx])){n++;if(yy<ay)ay=yy;if(yy>by)by=yy}if(n>=8)sp.push({ax:o.ax+st,bx:o.ax+ct-1,ay,by,Ls:o.Ls,n});st=ct})}
  keep=sp;const out=[],P=[];
  for(const o of keep){const cw=o.bx-o.ax+1,ch=o.by-o.ay+1,k=12/Math.max(cw,ch),nw=Math.max(1,Math.round(cw*k)),nh=Math.max(1,Math.round(ch*k));const src=document.createElement('canvas');src.width=cw;src.height=ch;const sx=src.getContext('2d');const im=sx.createImageData(cw,ch);const Ls=new Set(o.Ls);
    for(let yy=0;yy<ch;yy++)for(let xx=0;xx<cw;xx++){const j=(o.ay+yy)*w+o.ax+xx;const v=Ls.has(lab[j])?Math.max(0,Math.min(255,(bg-g[j])*2.2)):0;const d=(yy*cw+xx)*4;im.data[d]=im.data[d+1]=im.data[d+2]=v;im.data[d+3]=255}sx.putImageData(im,0,0);
    /* 가는 손글씨 선을 MNIST 굵기에 맞춰 조금 두껍게 */const t=document.createElement('canvas');t.width=16;t.height=16;const tx=t.getContext('2d');tx.fillStyle='#000';tx.fillRect(0,0,16,16);tx.imageSmoothingQuality='high';const ox=Math.floor((16-nw)/2),oy=Math.floor((16-nh)/2);const th=Math.max(cw,ch)/12;tx.filter=th>6?'blur(0.4px)':'none';tx.drawImage(src,ox,oy,nw,nh);
    const d2=tx.getImageData(0,0,16,16).data;let mx=0;const v=new Float32Array(256);for(let i=0;i<256;i++){v[i]=d2[i*4];if(v[i]>mx)mx=v[i]}if(mx>0)for(let i=0;i<256;i++)v[i]=Math.min(1,v[i]/mx*1.6);
    const pr=dgRun(v);let bi=0;for(let i=1;i<10;i++)if(pr[i]>pr[bi])bi=i;
    /* 세로 막대 하나(가로:세로 1:3 이상)는 1 */if(cw/ch<0.34){bi=1;pr[1]=Math.max(pr[1],0.9)}
    out.push(bi);P.push(Math.round(pr[bi]*100)/100)}
  return {v:out.join(''),p:P,n:keep.length}}
/* 0.219 손글씨 신청기간은 천천히 꼼꼼히: 칸을 조금씩 옮기고(좌우·위아래) 잉크 기준을 세 가지로 바꿔 9번 읽은 뒤, 맞는 범위(월 1~12, 일 1~31, 연도 20xx) 안에서 가장 많이 나온 값을 씀 */
async function hwVote(c,box,ph,ok){const [x0,y0,x1,y1]=box,w=x1-x0,h=y1-y0;const V={},P={};let first=null;
  const shifts=[[0,0],[-0.06,0],[0.06,0],[0,-0.12],[0,0.12]],thrs=[45,32,60];
  for(const [dx,dy] of shifts)for(const t of (dx||dy?[45]:thrs)){const r=await hwDigits(c,[x0+dx*w,y0+dy*h,x1+dx*w,y1+dy*h],ph,null,t);if(!first)first=r;const v=r.v;if(!v||(ok&&!ok(v)))continue;V[v]=(V[v]||0)+1;P[v]=Math.max(P[v]||0,(r.p||[]).reduce((a,b)=>a+b,0)/Math.max(1,(r.p||[]).length))}
  const best=Object.keys(V).sort((a,b)=>V[b]-V[a]||P[b]-P[a])[0];if(!best)return first||{v:'',p:[]};return {v:best,p:[P[best]],votes:V[best],all:V}}
const okM=v=>+v>=1&&+v<=12&&v.length<=2,okD=v=>+v>=1&&+v<=31&&v.length<=2,okY=v=>/^(20[12]\d|2[0-9]|[12]\d)$/.test(v)||/20[12]\d/.test(v);
/* 0.206 이 회사 "휴가 신청서" 양식 손글씨 칸 따로 읽기: 인쇄 글자(성명·주민등록번호·휴가중연락처·신청기간·일부터·일까지·총·일간·구분·귀중)를 기준점으로 손글씨 칸만 잘라 크게, 숫자만 읽게 해서 여러 방식(psm 7·8·13)으로 읽고 많이 나온 값을 씀 */
const toB=c=>new Promise(ok=>c.toBlob(ok,'image/png'));
function cropC(c,x0,y0,x1,y1,sc){x0=Math.max(0,Math.round(x0));y0=Math.max(0,Math.round(y0));x1=Math.min(c.width,Math.round(x1));y1=Math.min(c.height,Math.round(y1));const w=x1-x0,h=y1-y0;if(w<8||h<8)return null;sc=sc||2;const o=document.createElement('canvas');o.width=Math.round(w*sc)+40;o.height=Math.round(h*sc)+40;const x=o.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,o.width,o.height);x.imageSmoothingQuality='high';x.drawImage(c,x0,y0,w,h,20,20,w*sc,h*sc);return o}
async function ocrC(c,box,psm,wl,sc){const k=cropC(c,...box,sc);if(!k)return '';return (await root.DR.ocrWords(await toB(k),psm,wl)).map(w=>w.t).join(' ').trim()}
async function digits(c,box,keep){const V={};const A=[];for(const ps of ['7','8','13']){let t=await ocrC(c,box,ps,'0123456789/|-',2.5);t=t.replace(/[\/|]/g,'1');A.push(t);const v=keep?t.replace(/[^\d-]/g,''):t.replace(/\D/g,'');if(v)V[v]=(V[v]||0)+1}
  const best=Object.keys(V).sort((a,b)=>V[b]-V[a]||b.length-a.length)[0]||'';return {v:best,n:V[best]||0,all:A}}
/* 인쇄 글자(년·월·일 등) 자리: 그 칸을 한글로 한 줄 읽어 낱자 자리를 얻고, 숫자 알아보기에서 뺌 */
async function printedMask(c,box,re){const k=cropC(c,...box,2);if(!k)return [];const W=[...await root.DR.ocrWords(await toB(k),'6',''),...await root.DR.ocrWords(await toB(k),'11','')];return W.filter(w=>re.test(w.t)&&w.c>30&&(w.x1-w.x0)<(w.y1-w.y0)*2.5).map(w=>[box[0]+(w.x0-20)/2-3,box[1]+(w.y0-20)/2-3,box[0]+(w.x1-20)/2+3,box[1]+(w.y1-20)/2+3])}
const snapC=(c,b,mw)=>{const k=cropC(c,...b,1);if(!k)return '';const r=Math.min(1,(mw||640)/k.width);const o=document.createElement('canvas');o.width=Math.round(k.width*r);o.height=Math.round(k.height*r);o.getContext('2d').drawImage(k,0,0,o.width,o.height);return o.toDataURL('image/jpeg',.7)};
function rotC(c,deg){if(!deg)return c;const o=document.createElement('canvas');const q=deg===90||deg===270;o.width=q?c.height:c.width;o.height=q?c.width:c.height;const x=o.getContext('2d');x.imageSmoothingEnabled=false;x.translate(o.width/2,o.height/2);x.rotate(deg*Math.PI/180);x.drawImage(c,-c.width/2,-c.height/2);return o}
/* 0.209 사진 방향 점수: 신청서에 늘 있는 글자(번호·연락처·부터·까지·귀중·구분·신청·기간·휴가)가 몇 개 바로 읽히는지 */
const ANC=[/번\s*호/,/연\s*락|락\s*처/,/^(일?부|부터)/,/^(일?까|까지)/,/귀\s*중/,/구\s*분/,/신\s*청/,/기\s*간/,/휴\s*가/,/성\s*명/];
function ancScore(W){return ANC.filter(re=>W.some(w=>w.c>40&&re.test(w.t))).length}
async function ocrAt(c,px){const k=Math.min(1,px/c.width);let oc=c;if(k<1){oc=document.createElement('canvas');oc.width=Math.round(c.width*k);oc.height=Math.round(c.height*k);const x=oc.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,oc.width,oc.height)}
  return (await root.DR.ocrWords(await toB(oc),'11','')).map(w=>Object.assign({},w,{x0:w.x0/k,x1:w.x1/k,y0:w.y0/k,y1:w.y1/k}))}
async function formRead(c,prog){if(!root.DR||!root.DR.ocrWords)return null;
  /* 0.209 기준 글자는 원래 크기로 읽음 (줄이면 '부터·까지'를 놓침). 기준 글자가 거의 안 보이면 사진이 90도·180도 돌아간 것으로 보고 돌려 보며 가장 잘 읽히는 쪽을 고름 */
  let W0=await ocrAt(c,c.width),rot=0;const sc0=ancScore(W0);
  if(sc0<4){prog&&prog(0.05,'사진이 돌아가 있는지 보는 중');const L=c.width>c.height*1.08?[90,270,180]:[180,90,270];let best={s:sc0,d:0};
    for(const d of L){const s=ancScore(await ocrAt(rotC(c,d),1100));if(s>best.s)best={s,d};if(s>=5)break}
    const land=c.width>c.height*1.08;if(best.d&&(best.s>=Math.max(3,sc0+2)||(land&&best.d!==180&&best.s>sc0))){rot=best.d;c=rotC(c,rot);W0=await ocrAt(c,c.width)}}
const W=W0.filter(w=>w.c>30&&w.t.trim());
  const cy=w=>(w.y0+w.y1)/2,hh=w=>w.y1-w.y0;const same=(a,b)=>Math.abs(cy(a)-cy(b))<Math.max(hh(a),hh(b))*0.9;
  const find=(re,f)=>W.filter(w=>re.test(w.t)&&(!f||f(w)));const one=(re,f)=>find(re,f).sort((a,b)=>b.c-a.c)[0]||null;
  const out={ok:false,notes:[],rot,page:c};const PW=c.width;
  let right=PW*0.86;try{const tq=tableQuad(c);if(tq&&tq.all.length)right=Math.max(...tq.all.map(t=>t.bb[2]))-6}catch(e){}
  const rrnL=one(/번\s*호/),nameL=one(/^성/,w=>!rrnL||same(w,rrnL)),telL=one(/연\s*락|락\s*처/);
  const jumin=rrnL&&(one(/^주/,w=>same(w,rrnL)&&w.x1<=rrnL.x0+5&&w.x0>rrnL.x0-260)||null);const rrnX0=jumin?jumin.x0:rrnL?rrnL.x0-170:PW*0.5;
  prog&&prog(0.1,'양식 칸 찾기');
  const hs=[rrnL,telL,nameL].filter(Boolean).map(hh).sort((a,b)=>a-b);const ph0=hs.length?Math.round(hs[0]*1.05):20;
  out.img={};if(rrnL){const b=[rrnL.x1+20,rrnL.y0-40,right,rrnL.y1+40];out.img.rrn=snapC(c,[rrnL.x0-10,b[1],right,b[3]],520);out.rrn=await hwDigits(c,b,ph0)}
  if(telL){const b=[telL.x1+20,telL.y0-40,right,telL.y1+40];out.img.tel=snapC(c,[telL.x0-10,b[1],right,b[3]],520);out.tel=await hwDigits(c,b,ph0)}
  if(nameL||rrnL){const L=nameL||{x0:PW*0.15,x1:PW*0.2,y0:rrnL.y0,y1:rrnL.y1};out.nameBox=[L.x0+(rrnX0-L.x0)*0.36,L.y0-40,rrnX0-15,L.y1+40]}
  prog&&prog(0.4,'신청기간 손글씨 숫자 읽기');
  const bu=one(/^(일?부|부터|부)/),kk=one(/^(일?까|까지|까)/,w=>!bu||same(w,bu)),ch=one(/총/,w=>!bu||same(w,bu)),ig=one(/일\s*간/,w=>!bu||same(w,bu)),gi=one(/기\s*간/);
  if(bu&&kk){const A=bu.x0-(/^일/.test(bu.t)?0:hh(bu)*1.3),B=kk.x0-(/^일/.test(kk.t)?0:hh(kk)*1.3),S=B-A,y0=Math.min(bu.y0,kk.y0)-48,y1=Math.max(bu.y1,kk.y1)+30;const z=(a,b)=>[A+a*S,y0,A+b*S,y1];out.img.per=snapC(c,[gi?gi.x0-10:A-2*S,y0,ig?ig.x1+10:B+S,y1],720);
    const ph=Math.round(hh(bu)*1.25);const yl=Math.max(gi?gi.x1+18:0,A-1.6*S);out.py=await hwVote(c,[yl,y0,A-0.88*S,y1],ph,okY);out.pm1=await hwVote(c,z(-0.70,-0.47),ph,okM);out.pd1=await hwVote(c,z(-0.30,-0.04),ph,okD);out.pm2=await hwVote(c,z(0.38,0.62),ph,okM);out.pd2=await hwVote(c,z(0.74,0.97),ph,okD);
    if(ch&&ig)out.tot=await hwVote(c,[ch.x1+4,y0,ig.x0-4,y1],ph,v=>+v>=1&&+v<=31)}
  const kd=one(/구\s*분/);if(kd){out.kind=W.filter(w=>same(w,kd)&&w.x0>kd.x1+20).sort((a,b)=>a.x0-b.x0).map(w=>w.t).join('')}
  const ba=one(/바\s*랍|허\s*가\s*하/),si=one(/^신$|신\s*청\s*인/,w=>!ba||w.y0>ba.y1);prog&&prog(0.75,'신청한 날 읽기');
  if(ba){const y0=ba.y1+20,y1=si?si.y0-20:ba.y1+300;const xa=bu&&kk?Math.max(0,bu.x0-(kk.x0-bu.x0)*1.7):PW*0.22,xb=bu&&kk?kk.x0+(kk.x0-bu.x0)*0.5:PW*0.75;const bx=[xa,y0,xb,y1];out.img.app=snapC(c,bx,560);out.app=await hwDigits(c,bx,Math.round(hh(ba)*1.15))}
  const gj=one(/귀\s*중/);if(gj)out.comp=W.filter(w=>same(w,gj)&&w.x1<=gj.x0+5).sort((a,b)=>a.x0-b.x0).map(w=>w.t).join('');
  out.ok=!!(rrnL||bu);return out}
async function prep(file,rot){
  let bmp;try{bmp=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){bmp=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('사진을 열지 못했습니다'));i.src=URL.createObjectURL(file)})}
  const w=bmp.width,h=bmp.height,L=Math.max(w,h),s=L>2400?2400/L:L<1400?1400/L:1;
  let c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);let x=c.getContext('2d');x.drawImage(bmp,0,0,c.width,c.height);if(rot){c=rotC(c,rot);x=c.getContext('2d')}
  let flat=false;const fc=flatten(c);if(fc){c=fc;x=c.getContext('2d');flat=true}else{try{const tc=tableFlatten(c);if(tc){c=tc;x=c.getContext('2d');flat='표'}}catch(e){}}
  try{const dk=deskew(c);if(dk!==c){c=dk;x=c.getContext('2d');flat=true}}catch(e){}
  const page=document.createElement('canvas');page.width=c.width;page.height=c.height;page.getContext('2d').drawImage(c,0,0);
  try{const d=x.getImageData(0,0,c.width,c.height),a=d.data;let mn=255,mx=0;const g=new Uint8ClampedArray(a.length/4);
    for(let i=0,j=0;i<a.length;i+=4,j++){const v=a[i]*.3+a[i+1]*.59+a[i+2]*.11;g[j]=v;if(v<mn)mn=v;if(v>mx)mx=v}
    const r=Math.max(40,mx-mn);for(let i=0,j=0;i<a.length;i+=4,j++){const v=Math.max(0,Math.min(255,(g[j]-mn)*255/r));a[i]=a[i+1]=a[i+2]=v}x.putImageData(d,0,0);try{const d2=x.getImageData(0,0,c.width,c.height);const kp={};unline(d2,c.width,c.height,kp);c._ul=d2;c._bn=kp.bn}catch(e){}}catch(e){}
  const thumb=(()=>{const t=document.createElement('canvas'),k=160/Math.max(c.width,c.height);t.width=Math.round(c.width*k);t.height=Math.round(c.height*k);t.getContext('2d').drawImage(c,0,0,t.width,t.height);return t.toDataURL('image/jpeg',.6)})();
  const view=await new Promise(ok=>c.toBlob(ok,'image/png'));let blob=view;if(c._ul){const u=document.createElement('canvas');u.width=c.width;u.height=c.height;u.getContext('2d').putImageData(c._ul,0,0);blob=await new Promise(ok=>u.toBlob(ok,'image/png'))}return {blob,view,thumb,flat,page,bn:c._bn?{d:c._bn,w:c.width,h:c.height}:null}}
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

/* Ver 0.18 누적 신청서: 같은 양식에 달마다 날짜 줄이 하나씩 늘어나는 것 → 날짜 줄마다 한 건씩 */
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
/* 0.153 옛 신청서 3. 연차일자 칸의 누적 휴가일(2/27 4/1 …)을 읽음: 숫자와 / 만 읽어 같은 줄에 가장 많이 늘어선 m/d 들을 왼쪽부터 순서대로. 그 줄만 잘라 두 배로 키워 한 번 더 읽어 빠진 칸을 채움 */
const MD=t=>{const m=String(t).match(/^(\d{1,2})\/(\d{1,2})$/);if(!m)return null;const mo=+m[1],d=+m[2];return mo>=1&&mo<=12&&d>=1&&d<=31?{mo,d}:null};
async function cumDates(blob,bn){if(!root.DR||!root.DR.ocrWords)return [];const W=await root.DR.ocrWords(blob,'11','0123456789/');const md=W.map(w=>Object.assign({},w,{v:MD(w.t)})).filter(w=>w.v);if(!md.length)return [];
  const hgt=Math.max(...md.map(w=>w.y1-w.y0));const bands=[];md.forEach(w=>{const cy=(w.y0+w.y1)/2;const b=bands.find(b=>Math.abs(b.cy-cy)<hgt*1.2);if(b){b.a.push(w);b.cy=(b.cy*(b.a.length-1)+cy)/b.a.length}else bands.push({cy,a:[w]})});
  bands.sort((a,b)=>b.a.length-a.a.length);const B=bands[0];const first=B.a.slice().sort((a,b)=>a.x0-b.x0).map(w=>w.v);
  if(!bn)return first;
  /* 칸 나누기: 그 줄 위아래 가로선과, 줄 안의 세로선을 찾아 칸마다 따로 크게 읽음 */
  const {d,w,h}=bn,dk=(x,y)=>d[(y*w+x)*4]<128;const cy=Math.round(B.cy);const xa=0,xb=w-1;
  const rowDark=y=>{let n=0;for(let x=xa;x<xb;x++)if(dk(x,y))n++;return n/(xb-xa)};
  let top=cy,bot=cy;for(let y=cy;y>Math.max(0,cy-hgt*4);y--){if(rowDark(y)>0.45){top=y;break}top=y}for(let y=cy;y<Math.min(h-1,cy+hgt*4);y++){if(rowDark(y)>0.45){bot=y;break}bot=y}
  const y0=top+3,y1=bot-3;if(y1-y0<hgt*0.8)return first;
  const colDark=x=>{let n=0;for(let y=y0;y<y1;y++)if(dk(x,y))n++;return n/(y1-y0)};const xs=[];for(let x=xa;x<xb;x++)if(colDark(x)>0.6){if(xs.length&&x-xs[xs.length-1].b<=2)xs[xs.length-1].b=x;else xs.push({a:x,b:x})}
  const cells=[];for(let i=0;i+1<xs.length;i++){const a=xs[i].b+3,b2=xs[i+1].a-3;if(b2-a>hgt*0.45)cells.push([a,b2])}
  if(cells.length<3)return first;
  const out=[];for(const [a,b2] of cells){const cw=b2-a,ch=y1-y0,k=4;const c=document.createElement('canvas');c.width=cw*k+40;c.height=ch*k+40;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
    const im=x.createImageData(cw,ch);for(let yy=0;yy<ch;yy++)for(let xx=0;xx<cw;xx++){const si=((y0+yy)*w+a+xx)*4,di=(yy*cw+xx)*4;im.data[di]=im.data[di+1]=im.data[di+2]=d[si];im.data[di+3]=255}
    for(let xx=0;xx<cw;xx++){let n=0;for(let yy=0;yy<ch;yy++)if(im.data[(yy*cw+xx)*4]<128)n++;if(n>ch*0.4)for(let yy=0;yy<ch;yy++){const di=(yy*cw+xx)*4;im.data[di]=im.data[di+1]=im.data[di+2]=255}}
    const t=document.createElement('canvas');t.width=cw;t.height=ch;t.getContext('2d').putImageData(im,0,0);let ink=0;for(let i=0;i<im.data.length;i+=4)if(im.data[i]<128)ink++;if(ink<cw*ch*0.01){out.push(null);continue}
    x.imageSmoothingEnabled=true;x.drawImage(t,20,20,cw*k,ch*k);const cb=await new Promise(ok=>c.toBlob(ok,'image/png'));const med=cells.map(q=>q[1]-q[0]).sort((p,q)=>p-q)[cells.length>>1];if(cw>med*1.6){const tx=(await root.DR.ocrWords(cb,'7','0123456789/ ')).map(q=>q.t).join(' ');const L=(tx.match(/\d{1,2}\/\d{1,2}/g)||[]).map(MD).filter(Boolean);L.forEach(v=>out.push(v));continue}
    let best=null,bl=0;for(const ps of ['7','8','13']){const tx=(await root.DR.ocrWords(cb,ps,'0123456789/')).map(q=>q.t).join('').replace(/\s/g,'');let v=MD(tx);if(!v){const m=tx.match(/^(\d{1,2})(\d{2})$/);if(m)v=MD(m[1]+'/'+m[2])}if(v&&tx.length>bl){best=v;bl=tx.length}}
    out.push(best)}
  const got=out.filter(Boolean);return got.length>=first.length?got:first}
/* 해(년) 붙이기: 맨 뒤 날짜가 신청 해(yr)이고, 앞으로 가며 달이 커지면 한 해 전 */
function cumYears(L,yr,lastMo){const out=[];let y=yr,prev=13;if(lastMo&&L.length&&L[L.length-1].mo>lastMo)y=yr-1;for(let i=L.length-1;i>=0;i--){const v=L[i];if(v.mo>prev)y--;prev=v.mo;out.unshift(y+'-'+pad(v.mo)+'-'+pad(v.d))}return out}
async function read(file,prog){if(!root.DR)throw new Error('문서 읽는 부품이 없습니다');prog&&prog(0.02,'사진 바로 세우기·종이 반듯하게 펴기·흑백으로 다듬기');
  let P=await prep(file);prog&&prog(0.1,'글자 읽기 준비');
  /* 0.209 이 회사 양식이면 양식 칸만 읽고 끝 (예전에는 쪽 전체를 두 번 읽고 누적 칸까지 읽어 한 장에 1분 걸림) */
  let form=null;try{form=await formRead(P.page,(p,t)=>prog&&prog(0.1+p*0.85,'양식 칸 읽기: '+t))}catch(e){form=null}
  /* 0.209 돌아간 사진: 바로 세운 뒤 종이 펴기부터 다시 */
  if(form&&form.rot){const r0=form.rot;try{prog&&prog(0.5,'돌아간 사진을 바로 세워 다시 펴는 중');P=await prep(file,r0);const f2=await formRead(P.page,(p,t)=>prog&&prog(0.55+p*0.4,'양식 칸 읽기: '+t));if(f2){form=f2;form.rot=(r0+(f2.rot||0))%360}}catch(e){}}
  const {blob,thumb,flat}=P;if(form&&form.ok&&form.pm1&&form.pm1.v&&form.pd1&&form.pd1.v)return {text:'',alt:'',thumb,flat,cum:[],form};
  const f2=new File([blob],'photo.png',{type:'image/png'});
  const text=await root.DR.text(f2,(p,s)=>prog&&prog(0.1+p*0.45,s==='recognizing text'?'글자 읽는 중 (1차: 표 칸)':'글자 읽기 준비'),'4');
  const alt=await root.DR.text(f2,(p,s)=>prog&&prog(0.55+p*0.45,'글자 읽는 중 (2차: 체크 칸)'),'3');
  let cum=[];try{prog&&prog(0.96,'3. 연차일자 칸 날짜 읽는 중');cum=await cumDates(blob,P.bn)}catch(e){}
  return {text,alt,thumb,flat,cum,form}}
root.LO={formRead,tableFlatten,cumDates,cumYears,flatten,findQuad,prep,hash,parse,parseAll,read,key,workDays};
})(this);
