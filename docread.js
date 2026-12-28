/* Ver 0.5 근로계약서·직원 문서에서 글자 꺼내기 + 직원 정보 찾기
   읽는 파일: 한글(.hwp, .hwpx), 워드(.docx .doc), ODT, RTF, PDF(글자 PDF + 스캔 PDF), 글(.txt), 엑셀, 사진(.jpg .png .heic .tiff .webp .bmp .gif 등, 글자 읽기)
   모든 읽기는 이 기기 안에서만 합니다 (파일을 인터넷으로 보내지 않음). 사진 글자 읽기는 처음 한 번 글자 모양 자료만 받아 옵니다. */
(function(root){
'use strict';
const libs={};
function loadJs(src,alt){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{if(!alt)return no(new Error(src+' 을 받지 못했습니다'));const t=document.createElement('script');t.src=alt;t.onload=ok;t.onerror=()=>no(new Error('읽는 부품을 받지 못했습니다'));document.head.appendChild(t)};document.head.appendChild(s)})}
function need(k){if(libs[k])return libs[k];
  if(k==='zip')libs[k]=window.JSZip?Promise.resolve():loadJs('lib/jszip.min.js','https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
  if(k==='pdf')libs[k]=window.pdfjsLib?Promise.resolve():loadJs('lib/pdf.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js').then(()=>{try{pdfjsLib.GlobalWorkerOptions.workerSrc=new URL('lib/pdf.worker.min.js',location.href).href}catch(e){}});
  if(k==='cfb')libs[k]=window.XLSX?Promise.resolve():loadJs('xlsx.full.min.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
  if(k==='ocr')libs[k]=window.Tesseract?Promise.resolve():loadJs('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
  if(k==='heic')libs[k]=window.heic2any?Promise.resolve():loadJs('https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js');
  if(k==='tif')libs[k]=window.UTIF?Promise.resolve():loadJs('https://cdn.jsdelivr.net/npm/pako@2.1.0/dist/pako.min.js').then(()=>loadJs('https://cdn.jsdelivr.net/npm/utif@3.1.0/UTIF.js'));
  return libs[k]}
/* 0.190·0.191 모든 사진 형식: 브라우저가 못 여는 HEIC(아이폰·갤럭시 고효율 사진)·TIFF(스캐너)는 먼저 보통 그림으로 바꿈. 여러 쪽 TIFF는 쪽마다 */
async function imgPages(file){const x=((file.name||'').match(/\.([a-z0-9]+)$/i)||[])[1]||'';const e=x.toLowerCase();
  if(/^hei[cf]$/.test(e)||/hei[cf]/i.test(file.type||'')){await need('heic');const r=await heic2any({blob:file,toType:'image/jpeg',quality:0.95,multiple:true});return [].concat(r)}
  if(/^tiff?$/.test(e)||/tiff/i.test(file.type||'')){await need('tif');const buf=await file.arrayBuffer();const ifds=UTIF.decode(buf);const out=[];for(const d of ifds){try{UTIF.decodeImage(buf,d);const rgba=UTIF.toRGBA8(d);const c=document.createElement('canvas');c.width=d.width;c.height=d.height;const id=c.getContext('2d').createImageData(d.width,d.height);id.data.set(rgba);c.getContext('2d').putImageData(id,0,0);out.push(await new Promise(ok=>c.toBlob(ok,'image/png')))}catch(err){}}if(!out.length)throw new Error('TIFF 사진을 열지 못했습니다');return out}
  if(/^ps[db]$/.test(e)){/* 0.200 포토샵(.psd .psb): 합쳐진 그림(맨 아래 이미지 자료)을 꺼내 보통 그림으로 바꿈 */const c=psdCanvas(await file.arrayBuffer());return [await new Promise(ok=>c.toBlob(ok,'image/png'))]}
  return [file]}
function psdCanvas(buf){const u=new Uint8Array(buf),dv=new DataView(buf);if(dv.getUint32(0)!==0x38425053)throw new Error('포토샵 파일 모양이 아닙니다');const big=dv.getUint16(4)===2;
  const ch=dv.getUint16(12),H=dv.getUint32(14),W=dv.getUint32(18),dep=dv.getUint16(22),mode=dv.getUint16(24);if(dep!==8&&dep!==16)throw new Error('포토샵 '+dep+'비트 그림은 펴지 못합니다');
  let p=26;p+=4+dv.getUint32(p);p+=4+dv.getUint32(p);if(big){p+=8+Number(dv.getBigUint64(p))}else p+=4+dv.getUint32(p);
  const comp=dv.getUint16(p);p+=2;const bpc=dep/8,rowB=W*bpc,nc=Math.min(ch,mode===4?4:mode===3?3:1);const plane=[];
  if(comp===0){for(let c=0;c<nc;c++){plane.push(u.subarray(p,p+rowB*H));p+=rowB*H}}
  else if(comp===1){const cnt=[];const N=ch*H;for(let i=0;i<N;i++){cnt.push(big?dv.getUint32(p):dv.getUint16(p));p+=big?4:2}
    for(let c=0;c<ch;c++){const out=new Uint8Array(rowB*H);for(let y=0;y<H;y++){const end=p+cnt[c*H+y];let o=y*rowB;while(p<end&&o<(y+1)*rowB){const n=u[p]<128?u[p]:u[p]-256;p++;if(n>=0){out.set(u.subarray(p,p+n+1),o);o+=n+1;p+=n+1}else if(n!==-128){out.fill(u[p],o,o+1-n);o+=1-n;p++}}p=end}if(c<nc)plane.push(out)}}
  else throw new Error('압축된 포토샵 그림 방식('+comp+')은 펴지 못합니다. 포토샵에서 [최대 호환성]을 켜고 저장하거나 PNG·JPG로 저장해 주세요');
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');const id=x.createImageData(W,H),d=id.data;const g=(c,i)=>plane[c][i*bpc];
  for(let i=0;i<W*H;i++){let r,gg,b;if(mode===3&&nc>=3){r=g(0,i);gg=g(1,i);b=g(2,i)}else if(mode===4&&nc>=4){const k=255-g(3,i);r=(255-g(0,i))*k/255;gg=(255-g(1,i))*k/255;b=(255-g(2,i))*k/255}else{r=gg=b=g(0,i)}d[i*4]=r;d[i*4+1]=gg;d[i*4+2]=b;d[i*4+3]=255}
  x.putImageData(id,0,0);return cv}
/* 0.190 사진 글자 읽기 전에 손질: 작은 사진은 키우고(가로 2400px 안팎) 회색으로 바꿔 또렷하게 (원본 파일은 그대로 보관) */
async function ocrPrep(blob){try{const bm=await createImageBitmap(blob);const W=bm.width,H=bm.height;const k=Math.max(1,Math.min(3,2400/Math.max(W,H)));const c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);return c}catch(e){return blob}}
/* 0.190 계약서 사진은 '한 덩어리 글'(6)과 '단 나눔'(4) 두 방식으로 읽어, 근로계약서 낱말이 더 많이 읽힌 쪽을 씀 */
const ocrScore=t=>(String(t).match(/성\s*명|입\s*사|주\s*소|사\s*업\s*장|근\s*로|기\s*본\s*급|계\s*약|연\s*락|생\s*년|부\s*서|직\s*위|임\s*금/g)||[]).length*10+(String(t).match(/[가-힣]/g)||[]).length/50;
async function ocrBest(img,prog,psm){if(psm)return imgText(img,prog,psm);const a=await imgText(img,p=>prog&&prog((p||0)/2),'6');if(ocrScore(a)>=40)return a;const b=await imgText(img,p=>prog&&prog(.5+(p||0)/2),'4');return ocrScore(b)>ocrScore(a)?b:a}
/* 0.190 글자 없는 PDF(스캔본·사진 PDF): 쪽마다 그림으로 그려 글자 읽기 */
async function pdfOcr(buf,prog){await need('pdf');const doc=await pdfjsLib.getDocument({data:new Uint8Array(buf),isEvalSupported:false}).promise;const out=[];
  for(let i=1;i<=doc.numPages;i++){const pg=await doc.getPage(i);const v0=pg.getViewport({scale:1});const sc=Math.min(3,2400/Math.max(v0.width,v0.height));const v=pg.getViewport({scale:sc});const c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:v}).promise;
    out.push(await ocrBest(c,p=>prog&&prog((i-1+(p||0))/doc.numPages)))}return out.join('\n')}
const ent=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n)).replace(/&amp;/g,'&');
function kind(name){if(/\.(odt|rtf)$/i.test(name))return (name.match(/\.(odt|rtf)$/i)[1]).toLowerCase();const e=(name.match(/\.([a-z0-9]+)$/i)||[])[1];e&&(e.toLowerCase());const x=(e||'').toLowerCase();
  if(x==='psd'||x==='psb')return 'img';if(x==='ai'||x==='eps')return 'ai';if(x==='hwp')return 'hwp';if(x==='hwpx')return 'hwpx';if(x==='docx')return 'docx';if(x==='pdf')return 'pdf';if(x==='txt'||x==='md')return 'txt';
  if(/^(jpe?g|jfif|pjpeg|png|apng|webp|bmp|dib|gif|heic|heif|avif|tiff?|ico|psd|psb)$/.test(x))return 'img';if(/^(xlsx|xls|xlsm|csv|tsv)$/.test(x))return 'sheet';if(x==='doc')return 'doc';return ''}
async function inflateRaw(u8){if(typeof DecompressionStream==='undefined')throw new Error('이 브라우저는 한글(.hwp) 압축을 풀 수 없습니다. 크롬·엣지로 열어 주세요');
  const ds=new DecompressionStream('deflate-raw');const w=ds.writable.getWriter();w.write(u8).catch(()=>{});w.close().catch(()=>{});
  const r=ds.readable.getReader();const parts=[];let n=0;for(;;){let v;try{v=await r.read()}catch(e){break}if(v.done)break;parts.push(v.value);n+=v.value.length}
  const out=new Uint8Array(n);let o=0;parts.forEach(p=>{out.set(p,o);o+=p.length});return out}
/* 한글 5.0 (.hwp): 묶음 파일 안 BodyText/SectionN 을 풀고, 문단 글자(꼬리표 67)만 모읍니다 */
function hwpRecords(u8){const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);let p=0;const lines=[];
  while(p+4<=u8.length){const h=dv.getUint32(p,true);p+=4;const tag=h&0x3ff;let size=(h>>>20)&0xfff;if(size===0xfff){if(p+4>u8.length)break;size=dv.getUint32(p,true);p+=4}
    if(p+size>u8.length)break;
    if(tag===67){let s='';for(let i=0;i+1<size;){const c=dv.getUint16(p+i,true);
        if(c<32){if(c===13||c===10){s+='\n';i+=2}else if(c===9){s+='\t';i+=16}else if([0,24,25,26,27,28,29,30,31].includes(c)){i+=2}else{i+=16}}
        else{s+=String.fromCharCode(c);i+=2}}
      lines.push(s.replace(/\n+$/,''))}
    p+=size}
  return lines.join('\n')}
async function hwpText(buf){await need('cfb');const cfb=XLSX.CFB.read(new Uint8Array(buf),{type:'array'});
  const hdr=XLSX.CFB.find(cfb,'FileHeader');if(!hdr)throw new Error('한글 파일 모양이 아닙니다');
  const hc=hdr.content;const flags=hc[36]|(hc[37]<<8)|(hc[38]<<16)|(hc[39]<<24);const comp=!!(flags&1);
  if(flags&2)throw new Error('암호가 걸린 한글 파일입니다. 암호를 푼 뒤 저장해 주세요');
  if(flags&4)throw new Error('배포용 한글 파일이라 글자를 꺼낼 수 없습니다. 다른 이름으로 일반 문서로 저장해 주세요');
  const secs=cfb.FileIndex.map((f,i)=>({f,path:cfb.FullPaths[i]})).filter(x=>/BodyText\/Section\d+$/i.test(x.path)).sort((a,b)=>(+a.path.match(/(\d+)$/)[1])-(+b.path.match(/(\d+)$/)[1]));
  let out=[];for(const s of secs){let d=s.f.content instanceof Uint8Array?s.f.content:new Uint8Array(s.f.content);if(comp)d=await inflateRaw(d);out.push(hwpRecords(d))}
  return out.join('\n')}
function xmlParas(xml,P,T,C){ /* 문단 끝·표 칸 끝을 줄로 바꾸고 꼬리표를 지움 */
  return ent(xml.replace(new RegExp('</'+C+'>','g'),' | ').replace(new RegExp('</'+P+'>','g'),'\n').replace(/<w:tab\/>|<hp:tab[^>]*\/>/g,'\t').replace(/<w:br[^>]*\/>|<hp:lineBreak[^>]*\/>/g,'\n').replace(/<[^>]+>/g,''))}
async function docxText(buf){await need('zip');const z=await JSZip.loadAsync(buf);const f=z.file('word/document.xml');if(!f)throw new Error('워드 문서 모양이 아닙니다');
  return xmlParas(await f.async('string'),'w:p','w:t','w:tc')}
async function hwpxText(buf){await need('zip');const z=await JSZip.loadAsync(buf);const names=Object.keys(z.files).filter(n=>/Contents\/section\d+\.xml$/i.test(n)).sort((a,b)=>(+a.match(/(\d+)\.xml/i)[1])-(+b.match(/(\d+)\.xml/i)[1]));
  if(!names.length)throw new Error('한글(.hwpx) 문서 모양이 아닙니다');let out=[];for(const n of names)out.push(xmlParas(await z.file(n).async('string'),'hp:p','hp:t','hp:tc'));return out.join('\n')}
let DRlay=null;
async function pdfText(buf,prog){await need('pdf');const doc=await pdfjsLib.getDocument({data:new Uint8Array(buf),isEvalSupported:false}).promise;let out=[],lay=[];
  for(let i=1;i<=doc.numPages;i++){const pg=await doc.getPage(i);const tc=await pg.getTextContent();let lastY=null,line='';const L=[];
    tc.items.forEach(it=>{const y=Math.round(it.transform[5]);if(lastY!==null&&Math.abs(y-lastY)>3){L.push(line);line=''}line+=(line&&!/\s$/.test(line)&&!/^\s/.test(it.str)?' ':'')+it.str;lastY=y;if(it.hasEOL){L.push(line);line='';lastY=null}});
    if(line)L.push(line);out.push(L.join('\n'));
    /* Ver 0.74 칸 위치대로 줄 맞춘 글 (근로계약서 급여 표: 이름과 금액이 한 줄에) */
    const G=[];tc.items.filter(it=>String(it.str).trim()).map(it=>({x:it.transform[4],y:it.transform[5],s:it.str})).sort((a,b)=>b.y-a.y||a.x-b.x).forEach(it=>{const g=G.find(g=>Math.abs(g.y-it.y)<=4);if(g)g.a.push(it);else G.push({y:it.y,a:[it]})});
    lay.push(G.sort((a,b)=>b.y-a.y).map(g=>g.a.sort((a,b)=>a.x-b.x).map(x=>x.s).join('  ')).join('\n'));if(prog)prog(i/doc.numPages)}
  DRlay=lay.join('\n');return out.join('\n')}
let ocrW=null;
async function imgText(file,prog,psm){await need('ocr');if(!ocrW){ocrW=await Tesseract.createWorker('kor+eng',1,{logger:m=>{if(prog&&m&&m.progress!=null)prog(m.progress,m.status)}})}
  const m=String(psm||'3');if(ocrW._psm!==m){await ocrW.setParameters({tessedit_pageseg_mode:m,preserve_interword_spaces:'1'});ocrW._psm=m}
  const r=await ocrW.recognize(file);return r.data.text||''}
/* 0.153 글자 위치까지: 옛 신청서 3. 연차일자 칸(2/27 4/1 …)을 한 줄로 모아 읽으려고 낱말마다 자리(x,y)를 돌려줌. wl = 읽을 글자만 (예: 숫자와 /) */
/* 0.208 빠르게: 글자 읽는 일꾼을 여러 개(PC 3, 모바일 폰 2) 두고 사진 여러 장을 한꺼번에 읽음 */
const wPool=[],wWait=[];const wMax=()=>{const hc=navigator.hardwareConcurrency||2,mob=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent||'');const dm=navigator.deviceMemory||4;return Math.max(1,Math.min(mob?(hc>=8&&dm>=6?3:2):3,hc-1,dm<3?1:3))};
async function wGet(){await need('ocr');const f=wPool.find(w=>!w.busy);if(f){f.busy=true;return f}
  if(wPool.length<wMax()){const o={busy:true,w:null};wPool.push(o);try{o.w=await Tesseract.createWorker('kor',1)}catch(e){wPool.splice(wPool.indexOf(o),1);throw e}return o}
  return new Promise(ok=>wWait.push(ok))}
function wPut(o){const n=wWait.shift();if(n)n(o);else o.busy=false}
async function warm(n){try{const k=Math.min(n||1,wMax());const L=[];for(let i=0;i<k;i++)L.push(wGet());const W=await Promise.all(L);W.forEach(wPut)}catch(e){}}
async function ocrWords(blob,psm,wl){const o=await wGet();try{const w=o.w;await w.setParameters({tessedit_pageseg_mode:String(psm||'11'),tessedit_char_whitelist:wl||'',preserve_interword_spaces:'1'});
  const r=await w.recognize(blob);if(wl)await w.setParameters({tessedit_char_whitelist:''});return (r.data.words||[]).map(w=>({t:w.text,c:w.confidence,x0:w.bbox.x0,y0:w.bbox.y0,x1:w.bbox.x1,y1:w.bbox.y1}))}
  finally{wPut(o)}}
async function text(file,prog,psm){DRlay=null;const k=kind(file.name);const buf=k==='img'?null:await file.arrayBuffer();
  if(k==='txt'){try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){return new TextDecoder('euc-kr').decode(buf)}}
  if(k==='docx')return docxText(buf);if(k==='hwpx')return hwpxText(buf);if(k==='hwp')return hwpText(buf);
  if(k==='ai'){/* 0.200 일러스트레이터(.ai): 보통 PDF 호환으로 저장돼 있어 PDF처럼 읽음 */const h=new TextDecoder('latin1').decode(new Uint8Array(buf.slice(0,1024)));if(h.includes('%PDF'))return text(new File([buf],String(file.name).replace(/\.(ai|eps)$/i,'.pdf')),prog,psm);
    const r=new TextDecoder('latin1').decode(buf);const T=[];r.replace(/\(((?:\\.|[^()\\]){1,200})\)\s*(?:Tj|Tx|TX|')/g,(m,x)=>{T.push(x)});const out=T.join('\n');if(out.replace(/\s/g,'').length<20)throw new Error('일러스트레이터 파일에서 글자를 꺼내지 못했습니다. 일러스트레이터에서 [PDF 호환 파일 만들기]를 켜고 저장하거나 PDF로 저장해 주세요');return out}
  if(k==='pdf'){const t=await pdfText(buf.slice(0),prog);if(t.replace(/\s/g,'').length<20){DRlay=null;const o=await pdfOcr(buf,prog);if(o.replace(/\s/g,'').length<10)throw new Error('스캔한 PDF에서 글자를 읽지 못했습니다 (흐리거나 글자가 없는 문서)');return o}return t}
  if(k==='img'){const P=await imgPages(file);const T=[];for(let i=0;i<P.length;i++)T.push(await ocrBest(psm?P[i]:await ocrPrep(P[i]),p=>prog&&prog((i+(p||0))/P.length),psm));return T.join('\n')}
  if(k==='odt'){await need('zip');const z=await JSZip.loadAsync(buf);const f=z.file('content.xml');if(!f)throw new Error('ODT 문서 모양이 아닙니다');return xmlParas(await f.async('string'),'text:p','text:span','table:table-cell')}
  if(k==='rtf'){const r=new TextDecoder('latin1').decode(buf);return r.replace(/\\u(-?\d+)\??/g,(m,n)=>String.fromCharCode((+n+65536)%65536)).replace(/\\'([0-9a-f]{2})/gi,'').replace(/\\par[d]?/g,'\n').replace(/\\[a-z]+-?\d* ?/gi,'').replace(/[{}]/g,'')}
  if(k==='doc'){/* 옛 워드(.doc): 문서 속 글자(UTF-16)를 그대로 꺼냄 */const u=new Uint8Array(buf);let out='',run='';for(let i=0;i+1<u.length;i+=2){const c=u[i]|(u[i+1]<<8);if((c>=0xAC00&&c<=0xD7A3)||(c>=0x20&&c<0x7F)||c===13||c===9||(c>=0x3131&&c<=0x318E)){run+=c===13?'\n':String.fromCharCode(c)}else{if(run.replace(/\s/g,'').length>=4)out+=run+'\n';run=''}}if(run.replace(/\s/g,'').length>=4)out+=run;if(out.replace(/\s/g,'').length<20)throw new Error('옛 워드(.doc)에서 글자를 꺼내지 못했습니다. 워드에서 .docx로 저장해 주세요');return out}
  throw new Error('읽을 수 없는 파일 종류입니다')}

/* ---------- 글자에서 직원 정보 찾기 ---------- */
const LAB={name:'성\\s*명|이\\s*름|근로자\\s*명(?!\\s*의)|사원\\s*명(?!\\s*의)',company:'사\\s*업\\s*체\\s*명|회\\s*사\\s*명|상\\s*호|업\\s*체\\s*명|사업장\\s*명',
  rrn:'주\\s*민\\s*(?:등\\s*록\\s*)?번\\s*호',birth:'생\\s*년\\s*월\\s*일',dept:'부\\s*서(?:\\s*명)?|소\\s*속\\s*부\\s*서',tel:'연\\s*락\\s*처|전\\s*화(?:\\s*번\\s*호)?|휴\\s*대\\s*(?:폰|전\\s*화)|핸\\s*드\\s*폰|H\\.?P',
  addr:'주\\s*소',pos:'직\\s*위|직\\s*급|직\\s*책',job:'업\\s*무\\s*의?\\s*내\\s*용|담\\s*당\\s*업\\s*무|업\\s*무|직\\s*종',place:'근\\s*무\\s*장\\s*소',ceo:'대\\s*표\\s*자|대\\s*표\\s*이\\s*사'};
const STOP='(?=\\s*(?:\\||\\(\\s*서\\s*명|\\(\\s*인\\s*\\)|\\n|'+Object.keys(LAB).filter(k=>k!=='job'&&k!=='place').map(k=>LAB[k]).join('|')+'|$))';
/* 0.134 써진 그대로만: ① 이름표 앞에 한글이 붙어 있으면 이름표가 아님 (퇴직급여보장법의 '직급' 등) ② 이름표와 값 사이에서 줄을 넘지 않음 (칸이 비면 다음 줄 '제 1 조 …'를 읽던 문제) ③ 값 모양 검사 (okVal) */
function okVal(key,v){v=String(v||'').trim();if(!v)return false;if(/^제\s*\d+\s*조|[\[\]【】]|(?:한다|된다|따른다|있다|없다)\.?$|다\.$/.test(v))return false;
  if(key==='addr')return v.length>=6&&/[가-힣]+(?:시|도|구|군|읍|면|동|리|로|길)(?:\s|\d|$)/.test(v);
  /* 0.144 회사 이름을 사람 이름으로 읽지 않음 (사진 계약서에서 '새로고침'을 이름으로 읽던 일) */
  if(key==='name'&&/주식회사|회사|상사|㈜|\(주\)|인더스트리|새로고침|오늘까세|사업장|대표자|사용자/.test(v.replace(/\s+/g,'')))return false;
  if(key==='name'){const n=v.replace(/\(.*?\)|\(?서명\)?|[:：]/g,'').trim();return /^[가-힣]{2,5}(?:\s|$)/.test(n)?!/^[가-힣]{1,4}(?:에|을|를|의|에게|으로)(?:\s|$)/.test(n)&&!/^(?:의|및|등|명의)/.test(n):/^[A-Za-z]/.test(n)}
  if(key==='pos'||key==='dept')return v.length<=12&&!/법|규정|조항|정하는|에서|으로|에게/.test(v);
  return true}
function val(t,key){const re=new RegExp('(?<![가-힣])(?:'+LAB[key]+')(?!\\s*(?:수\\s*당|급\\s*여|비|금\\s*액))[ \\t]*(?:\\([^)\\n]{0,8}\\))?[ \\t]*(?:\\|[ \\t]*)?[:：]?[ \\t]*([^\\n|]*?)'+STOP,'g');let m,out=[];while((m=re.exec(t))){const v=m[1].replace(/[_＿]{2,}/g,'').replace(/\s+/g,' ').trim();if(v&&okVal(key,v))out.push(v);if(re.lastIndex===m.index)re.lastIndex++}return out}
function dateOf(s){if(!s)return '';let m=String(s).match(/(\d{4})\s*[년.\-\/]\s*(\d{1,2})\s*[월.\-\/]\s*(\d{1,2})/);if(m)return m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
  m=String(s).match(/\b(\d{2})\s*[.\-\/]\s*(\d{1,2})\s*[.\-\/]\s*(\d{1,2})\b/);if(m)return '20'+m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');return ''}
const DATE_RE='(\\d{4}\\s*[년.\\-/]\\s*\\d{1,2}\\s*[월.\\-/]\\s*\\d{1,2}\\s*일?)';
function cleanName(v){if(!v)return '';v=v.replace(/\(.*?\)|\s*\(?서명\)?|\s*\(?인\)?$|[:：]/g,'').trim();const m=v.match(/[가-힣]{2,5}|[A-Za-z][A-Za-z ]{1,30}/);return m?m[0].trim():''}
/* 0.140 진짜 번호 모양만 (지역번호·휴대폰 앞자리 확인, 줄을 넘어 이어 붙이지 않음): '092-20-2121'처럼 없는 번호를 읽던 일 막음 */
const TELP=/^(?:01[016789]\d{7,8}|02\d{7,8}|0(?:3[1-3]|4[1-4]|5[1-5]|6[1-4])\d{7,8}|070\d{8}|080\d{7,8}|050\d{8,9})$/;
function phones(s){const L=[];String(s||'').replace(/\d{6}\s*-\s*\d{7}/g,' ').replace(/(^|[^\d])(0\d{1,2}[ \t]*[-.)]?[ \t]*\d{3,4}[ \t]*[-.]?[ \t]*\d{4})(?!\d)/g,(m,a,b)=>{if(TELP.test(b.replace(/\D/g,'')))L.push(b);return m});return L.map(x=>{const d=x.replace(/\D/g,'');if(/^01\d{8,9}$/.test(d))return d.slice(0,3)+'-'+d.slice(3,d.length-4)+'-'+d.slice(-4);if(/^02\d{7,8}$/.test(d))return '02-'+d.slice(2,d.length-4)+'-'+d.slice(-4);return d.slice(0,3)+'-'+d.slice(3,d.length-4)+'-'+d.slice(-4)})}
function parse(raw){
  let t=String(raw||'').replace(/\r/g,'').replace(/ |　/g,' ').replace(/[ \t]+/g,' ');
  const out={birth:'',dept:'',name:'',company:'',rrn:'',tel:'',tel2:'',addr:'',hire:'',end:'',pos:'',job:'',place:'',monthly:'',ceo:'',found:[]};
  /* 사업주 쪽 / 근로자 쪽 나누기 (표준근로계약서 맨 아래 서명 칸) */
  const wIdx=Math.max(t.lastIndexOf('(근로자)'),t.lastIndexOf('( 근로자 )'),t.lastIndexOf('[근로자]'),t.search(/(?:근\s*로\s*자|\(\s*직\s*원\s*\))[\s|)]*(?:\(\s*직\s*원\s*\)[\s|]*)?(주\s*소|성\s*명|연\s*락\s*처)/));
  const eIdx=Math.max(t.lastIndexOf('(사업주)'),t.lastIndexOf('(사용자)'),t.lastIndexOf('[사업주]'));
  const worker=wIdx>=0?t.slice(wIdx):t;const employer=eIdx>=0?t.slice(eIdx,wIdx>eIdx?wIdx:undefined):t;
  const pick=(arr)=>arr.find(Boolean)||'';
  /* 이름 */
  out.name=cleanName(pick(val(worker,'name')))||cleanName((t.match(/([가-힣]{2,5})\s*\(\s*이하\s*["“'‘]?\s*(?:근로자|을)/)||[])[1])||cleanName((t.match(/근\s*로\s*자\s*[:：]\s*([가-힣]{2,5})/)||[])[1])||cleanName(pick(val(t,'name')));
  /* 회사 */
  out.company=(pick(val(employer,'company'))||(t.match(/([^\s(]{2,30})\s*\(\s*이하\s*["“'‘]?\s*(?:사업주|회사|사용자|갑)/)||[])[1]||'').replace(/^[(（]|[)）]$/g,'').replace(/\(?전\s*화.*$/,'').replace(/\s*[(（]\s*$/,'').trim();
  out.ceo=cleanName(pick(val(employer,'ceo')));
  /* 주민번호 */
  const rr=(worker.match(/\d{6}\s*-\s*[1-8]\d{6}/)||t.match(/\d{6}\s*-\s*[1-8]\d{6}/)||[])[0];if(rr)out.rrn=rr.replace(/\D/g,'');
  /* Ver 0.373 뒷자리를 가린 주민번호(900101-1******)도 앞 7자리로 생년월일을 셈 */
  if(!out.rrn){const m7=(worker.match(/(\d{6})\s*-\s*([1-8])\s*[*●○xX＊•·]{3,6}/)||t.match(/(\d{6})\s*-\s*([1-8])\s*[*●○xX＊•·]{3,6}/));if(m7)out.rrn7=m7[1]+m7[2]}
  /* 연락처: 근로자 쪽 번호 (휴대폰 먼저) */
  const wt=phones(val(worker,'tel').join(' '));const wAll=wt.length?wt:phones(wIdx>=0?worker:'');
  const mob=wAll.filter(x=>/^01/.test(x)),land=wAll.filter(x=>!/^01/.test(x));
  out.tel=mob[0]||land[0]||'';out.tel2=mob[0]&&(mob[1]||land[0])?(mob[1]||land[0]):'';
  /* 주소 (근로자 쪽) */
  out.addr=wIdx>=0?pick(val(worker,'addr')):'';
  /* 입사일: 근로개시일 → 계약기간 시작 → 입사일 */
  let m=t.match(new RegExp('최\\s*초\\s*입\\s*사\\s*일[\\s:：|]*'+DATE_RE));if(m){out.hire=dateOf(m[1]);out.hireLab='최초 입사일'}
  if(!out.hire)m=t.match(new RegExp('근\\s*로\\s*개\\s*시\\s*일[\\s:：|]*'+DATE_RE));
  if(m&&!out.hire){out.hire=dateOf(m[1]);out.hireLab='근로개시일'}
  m=t.match(new RegExp('(?:근\\s*로\\s*계\\s*약\\s*기\\s*간|계\\s*약\\s*기\\s*간|근\\s*로\\s*조\\s*건\\s*적\\s*용\\s*기\\s*간)[\\s:：|]*'+DATE_RE+'[\\s|]*(?:부터|~|-)?[\\s|~]*'+DATE_RE+'?'));
  if(m){if(!out.hire){out.hire=dateOf(m[1]);out.hireLab='계약기간 시작'}if(m[2])out.end=dateOf(m[2])}
  if(!out.hire){m=t.match(new RegExp('(?:입\\s*사\\s*일(?:\\s*자)?|채\\s*용\\s*일|근\\s*무\\s*시\\s*작\\s*일|고\\s*용\\s*일)[\\s:：|]*'+DATE_RE));if(m){out.hire=dateOf(m[1]);out.hireLab='입사일'}}
  /* 0.199 입사일 칸 이름 더 넓게: 입사 일자·입사년월일·근무 개시일·근로 시작일·취업일·근무 시작 */
  if(!out.hire){m=t.match(new RegExp('(?:입\\s*사\\s*(?:년\\s*월\\s*일|일\\s*자|날\\s*짜)|근\\s*무\\s*개\\s*시\\s*일|근\\s*로\\s*시\\s*작\\s*일|취\\s*업\\s*일|근\\s*무\\s*시\\s*작|입\\s*사)[\\s:：|)]*'+DATE_RE));if(m){out.hire=dateOf(m[1]);out.hireLab='입사일'}}
  if(!out.hire){m=t.match(new RegExp(DATE_RE+'\\s*부\\s*터'));if(m){out.hire=dateOf(m[1]);out.hireLab='…부터'}}
  /* 직위·업무·근무장소 */
  {const bv=pick(val(worker,'birth'))||pick(val(t,'birth'));out.birth=dateOf(bv);if(out.birth&&+out.birth.slice(0,4)>new Date().getFullYear()-14)out.birth=(+out.birth.slice(0,4)-100)+out.birth.slice(4);
   /* Ver 0.373 생년월일이 68.07.11, 680711, 68년 7월 11일처럼 두 자리 해로 적혀 있어도 읽음 */
   if(!out.birth&&bv){const m=String(bv).match(/(?:^|\D)(\d{2})\s*[년.\-\/]?\s*(\d{1,2})\s*[월.\-\/]?\s*(\d{1,2})(?!\d)/);if(m&&+m[2]>=1&&+m[2]<=12&&+m[3]>=1&&+m[3]<=31){const yy=+m[1],cy=yy>+String(new Date().getFullYear()).slice(2)-14?'19':'20';out.birth=cy+m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0')}}}out.dept=pick(val(worker,'dept')).slice(0,20);
  out.pos=pick(val(t,'pos')).slice(0,20);out.job=(val(t,'job').map(v=>v.replace(/^[:：\s]+/,'')).find(v=>/[가-힣]{2}/.test(v))||'').replace(/^[:：\s]+/,'').slice(0,40);out.place=pick(val(t,'place')).slice(0,40);
  /* 월 임금 */
  m=t.match(/(?:월\s*(?:\(\s*일\s*,?\s*시간\s*\)\s*)?급|월\s*급\s*여|기\s*본\s*급|월\s*임\s*금|월\s*급)\s*[:：]?\s*(?:금\s*)?([\d,]{5,})\s*원/);
  if(m){const n=+m[1].replace(/,/g,'');if(n>=100000)out.monthly=String(n)}
  /* Ver 0.24 근로시간·휴게시간 (예: 09시 00분부터 18시 00분까지, 휴게시간 12:00~13:00) */
  /* Ver 0.47: "1일 8시간"의 8시간은 시각이 아님, 줄이 바뀌어도 다음 두 줄까지 봄, "A ~ B" 짝을 먼저 찾음 */
  const TM=/(오전|오후)?\s*(\d{1,2})\s*(?:시(?!\s*간)|:|：)\s*(?:(\d{1,2})\s*분?)?/g;
  const tOf=x=>{let h=+x[2];const mi=+(x[3]||0);if(x[1]==='오후'&&h<12)h+=12;if(h>24||mi>59)return null;return String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0')};
  const times=seg=>{const o=[];let x;TM.lastIndex=0;while((x=TM.exec(seg))&&o.length<4){const v=tOf(x);if(v)o.push(v)}return o};
  const pair=seg=>{const R=/((?:오전|오후)?\s*\d{1,2}\s*(?:시(?!\s*간)|:|：)\s*(?:\d{1,2}\s*분?)?)\s*(?:부\s*터|~|∼|〜|-|–|에서)\s*((?:오전|오후)?\s*\d{1,2}\s*(?:시(?!\s*간)|:|：)\s*(?:\d{1,2}\s*분?)?)/;const m=seg.match(R);
    if(m){const a=times(m[1])[0],b=times(m[2])[0];if(a&&b&&a<b)return [a,b]}const T=times(seg);if(T.length>=2&&T[0]<T[1])return [T[0],T[1]];return null};
  const segAfter=(re,stop)=>{const m=t.match(re);if(!m)return '';let seg=t.slice(m.index+m[0].length,m.index+m[0].length+200).split('\n').slice(0,3).join(' ');if(stop){const k=seg.search(stop);if(k>=0)seg=seg.slice(0,k)}return seg};
  /* Ver 0.74 같은 말이 여러 번 나오면 (예: 제4조 [근로시간 및 휴게시간]) 시각이 나오는 곳을 차례로 찾음 */
  const pairAny=(re,stop)=>{const g=new RegExp(re.source,'g');let m;while((m=g.exec(t))){let seg=t.slice(m.index+m[0].length,m.index+m[0].length+200).split('\n').slice(0,3).join(' ');if(stop){const k=seg.search(stop);if(k>=0)seg=seg.slice(0,k)}const P=pair(seg);if(P)return P;if(g.lastIndex===m.index)g.lastIndex++}return null};
  let P=pairAny(/(?:소\s*정\s*)?근\s*[로무]\s*시\s*간/,/휴\s*게|근\s*무\s*일|휴\s*일|임\s*금/);if(P){out.ws=P[0];out.we=P[1]}
  if(!out.ws){P=pair(segAfter(/근\s*로\s*일\s*(?:및|과)?\s*근\s*로\s*시\s*간|근\s*무\s*시\s*간|업\s*무\s*시\s*간|출\s*퇴\s*근/,/휴\s*게/));if(P){out.ws=P[0];out.we=P[1]}}
  P=pairAny(/휴\s*게\s*(?:시\s*간)?/,/근\s*[로무]\s*시\s*간|근\s*무\s*일|휴\s*일|임\s*금|\d+\s*\.\s*[가-힣]/);if(P){out.ls=P[0];out.le=P[1]}
  /* 0.93: 직위·부서가 숫자뿐이면 잘못 읽은 것 (엑셀 다른 칸 번호) */if(/^[\d\s.,\-]*$/.test(out.pos))out.pos='';if(/^[\d\s.,\-]*$/.test(out.dept))out.dept='';
  /* 0.93: 고용승계 메모 */{const g=t.match(/[^\n|]*고\s*용\s*승\s*계[^\n|]*/);if(g)out.succ=g[0].replace(/\s+/g,' ').trim().slice(0,60)}
  /* 0.199 계약서에 적힌 날짜를 모두 줄과 함께 모음 (입사일 줄이 없을 때 관리자가 골라 고칠 수 있게). 0.202 윗줄(prev)도 함께, 생년월일은 k='birth' */
  {const seen=new Set();out.dates=[];const LN=String(t).split(/\n/);let bd='';const r7=out.rrn&&out.rrn.length>=7?out.rrn:out.rrn7||'';if(r7){const c=+r7[6];const cy=c===1||c===2||c===5||c===6?'19':c===9||c===0?'18':'20';bd=cy+r7.slice(0,2)+'-'+r7.slice(2,4)+'-'+r7.slice(4,6)}out.birthD=bd;
   let prev='';LN.forEach(ln=>{const re=new RegExp(DATE_RE,'g');let k;while((k=re.exec(ln))){const d=dateOf(k[1]);const y=+d.slice(0,4);if(!d||y<1900||y>new Date().getFullYear()+2)continue;const line=ln.replace(/\s+/g,' ').trim().slice(0,90);const key=d+'|'+line;if(seen.has(key))continue;seen.add(key);
     const it={d,line,prev:prev.slice(0,90)};if(d===bd||/생\s*년\s*월\s*일|출\s*생|성\s*명|생\s*일/.test(line.replace(k[1],''))&&!/입\s*사|개\s*시|계\s*약\s*기\s*간|시\s*작/.test(line))it.k='birth';if(out.dates.length<30)out.dates.push(it)}
     if(ln.trim())prev=ln.replace(/\s+/g,' ').trim()});
   /* 0.202 이름표가 윗줄에 따로 있고 날짜만 다음 줄에 있는 표 (PDF 칸 나눔): 윗줄 끝이 입사일 이름표면 입사일 */
   if(!out.hire){const HL=/(최\s*초\s*입\s*사\s*일|입\s*사\s*(?:일\s*자?|년\s*월\s*일|날\s*짜)?|근\s*로\s*개\s*시\s*일|근\s*무\s*(?:개\s*시|시\s*작)\s*일?|근\s*로\s*시\s*작\s*일|채\s*용\s*일|고\s*용\s*일|취\s*업\s*일)\s*[:：|]?\s*$/;
     const h=out.dates.find(x=>!x.k&&new RegExp('^\\s*'+DATE_RE+'\\s*(?:부\\s*터)?\\s*$').test(x.line)&&HL.test(x.prev));if(h){out.hire=h.d;out.hireLab=(h.prev.match(HL)[1]||'입사일').replace(/\s+/g,'')}}}
  if(out.hire){const h=out.dates.find(x=>x.d===out.hire);out.hireLine=h?h.line:''}
  /* 0.91: 1950년 전이나 2년 뒤 날짜는 잘못 읽은 것 → 비움 */const yOk=d=>{const y=+String(d).slice(0,4);return y>=1950&&y<=new Date().getFullYear()+2};if(out.hire&&!yOk(out.hire))out.hire='';if(out.end&&!yOk(out.end))out.end='';
  out.found=['name','company','rrn','tel','addr','hire','pos','monthly','ws'].filter(k=>out[k]);
  return out}
root.DR={imgPages,ocrWords,warm,wMax,kind,text,parse,need,okVal,lay:()=>DRlay};
})(this);
