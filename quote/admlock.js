/* 공통 관리자 잠금 (대표님 프로젝트 지침 43·44, 2026-12-09)
   기준: 연차유급휴가계산기 Ver0.168·0.169·0.173
   - 관리자 기능은 관리자 비밀번호를 두 번 넣어야 열림 (한 번 열면 그 창을 닫을 때까지 다시 묻지 않음)
   - 틀린 횟수 1~10번, 잠금 시간 1~10분 드롭다운
   - 지문으로 열기: 앱 안이면 window.AdmBio (안드로이드 BiometricPrompt), 브라우저면 WebAuthn 플랫폼 인증(지문·얼굴·Windows Hello)
   - 기계 접근 차단: 비밀번호 시도 1초 5번 / 1분 30번, 일반 요청 1초 30번 / 1분 300번 → 그 기기 60분 막음
   비밀번호는 어디에도 저장하지 않고 PBKDF2 지문(cfg={s,h,n,m,at})만 둡니다.

   쓰는 법:
   ADMLOCK.init({name:'창고 재고', ns:'ws', get:()=>cfg또는null, put:cfg=>저장(null이면 끔), toast:(t,ms)=>{}, shared:true})
     shared  여러 사람이 함께 쓰는 프로그램이면 true (설정 창 안내 글만 달라짐)
   await ADMLOCK.need('분류 지우기')  → true면 진행, false면 멈춤 (비밀번호를 안 정했으면 바로 true)
   ADMLOCK.open()                     → 🔐 관리자 비밀번호 설정 창
   ADMLOCK.hit()                      → 저장·올리기 같은 요청마다 부름. 기계 접근이면 false (그리고 막힘 화면)
   ADMLOCK.rate(key,perSec,perMin)    → 막힌 남은 ms (0이면 통과)
   ADMLOCK.W                          → '⚠' 표시 글자 */
/* 2026-12-11 넓은 글자(전각)·한글 자판 글자 → 보통 글자 (A.norm), 예전 비밀번호는 A.match 로 그대로 열림
   2026-12-10 지침 49 + 비밀번호 칸 보호:
   - 비밀번호 칸은 브라우저가 비밀번호 칸으로 알아보지 못하게 type=text + 글자 가리기(-webkit-text-security, 안 되는 브라우저는 직접 ●로 가림)
     → 크롬·엣지·웨일·삼성 인터넷·파이어폭스·사파리 모두 "비밀번호 저장" 창이 뜨지 않음
   - 저절로 채워지면(자동 완성) 바로 지우고 "직접 쳐 주세요"
   - 비밀번호 칸 복사·잘라내기·붙여넣기·끌어 놓기·오른쪽 단추 막기
   - 관리자 기능은 들어갈 때마다 비밀번호(또는 지문)를 묻고, "이 기기 기억하기"는 처음부터 [하지 않음] */
(function(root){
'use strict';
const A={W:'⚠',o:null};
const css='.alk-bg{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font-family:inherit}'+
'.alk-bg.full{background:#1f3b57}.alk-box{background:#fff;color:#222;border-radius:14px;padding:18px;max-width:440px;width:92%;max-height:92vh;overflow:auto;font-size:16px;line-height:1.6;box-shadow:0 8px 30px rgba(0,0,0,.35);box-sizing:border-box}'+
'.alk-box h3{margin:0 0 8px;font-size:19px}.alk-box label{display:block;margin-top:8px}.alk-box input[type=password],.alk-box input[type=text],.alk-box input.alk-pw{font-size:18px;width:100%;box-sizing:border-box;padding:8px;border:1px solid #bbb;border-radius:8px}'+
'.alk-box select{font-size:17px;padding:4px}.alk-note{font-size:14px;color:#555;line-height:1.6}.alk-msg{min-height:24px;color:#c0392b;font-weight:700;margin-top:6px}'+
'.alk-row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}.alk-b{font-size:17px;padding:10px 14px;border:0;border-radius:9px;background:#2e7d32;color:#fff;cursor:pointer;flex:1}'+
'.alk-b.g{background:#777}.alk-b.b{background:#2b5fa8}.alk-b:disabled{opacity:.5}.alk-top{display:flex;justify-content:flex-end;margin:-6px -6px 4px 0}.alk-x{font-size:15px;padding:6px 12px;border:0;border-radius:8px;background:#777;color:#fff;cursor:pointer}'+
'.alk-pw{-webkit-text-security:disc;text-security:disc;font-family:monospace;letter-spacing:2px}.alk-pw.see{-webkit-text-security:none;text-security:none}@keyframes alkAF{from{}to{}}.alk-pw:-webkit-autofill,.alk-pw:autofill{animation-name:alkAF;animation-duration:1ms}'+
/* 2026-12-11 잠금 화면 위에도 새 판 받기·설치 % 띠가 보이게 (잠금 화면에서도 자동 업데이트) */'body:has(.alk-bg)>#upd,body:has(.alk-bg)>#updBar,body:has(.alk-bg)>#updBox{position:fixed!important;top:0;left:0;right:0;z-index:2147483600!important}'+'body:has(.alk-bg) #toast{z-index:2147483601!important}'+
'.alk-warn{background:#fff3cd;border-radius:8px;padding:8px;font-size:14px;line-height:1.6;margin:6px 0}';
function st(){if(document.getElementById('alk-css'))return;const s=document.createElement('style');s.id='alk-css';s.textContent=css;document.head.appendChild(s)}
function K(k){return 'alk_'+A.o.ns+'_'+k}
function lg(k,d){try{const v=localStorage.getItem(K(k));return v==null?d:JSON.parse(v)}catch(e){return d}}
function ls(k,v){try{v==null?localStorage.removeItem(K(k)):localStorage.setItem(K(k),JSON.stringify(v))}catch(e){}}
function sg(k){try{return sessionStorage.getItem(K(k))}catch(e){return null}}
function ss(k,v){try{v==null?sessionStorage.removeItem(K(k)):sessionStorage.setItem(K(k),v)}catch(e){}}
function toast(t,ms){try{A.o.toast?A.o.toast(t,ms||8000):console.log(t)}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const b64=u=>{u=new Uint8Array(u);let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)};
const ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
A.hash=async(pw,s)=>{const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
  return b64(await crypto.subtle.deriveBits({name:'PBKDF2',salt:ub(s),iterations:150000,hash:'SHA-256'},k,256))};
/* 2026-12-11 넓은 글자(전각, 한글 입력기 Shift+Space)로 친 비밀번호 ｅｑｍ９ → eqm9, 한글 자판 상태로 친 ㅁㅠㅊ → abc 로 바꿔 받음
   (띄엄띄엄 보이고 맞는 비밀번호가 틀렸다고 나오던 것 고침). 예전에 넓은 글자로 정한 비밀번호도 A.match 가 열어 줌 */
const HK={'ㄱ':'r','ㄲ':'R','ㄴ':'s','ㄷ':'e','ㄸ':'E','ㄹ':'f','ㅁ':'a','ㅂ':'q','ㅃ':'Q','ㅅ':'t','ㅆ':'T','ㅇ':'d','ㅈ':'w','ㅉ':'W','ㅊ':'c','ㅋ':'z','ㅌ':'x','ㅍ':'v','ㅎ':'g','ㅏ':'k','ㅐ':'o','ㅑ':'i','ㅒ':'O','ㅓ':'j','ㅔ':'p','ㅕ':'u','ㅖ':'P','ㅗ':'h','ㅛ':'y','ㅜ':'n','ㅠ':'b','ㅡ':'m','ㅣ':'l','ㅘ':'hk','ㅙ':'ho','ㅚ':'hl','ㅝ':'nj','ㅞ':'np','ㅟ':'nl','ㅢ':'ml','ㄳ':'rt','ㄵ':'sw','ㄶ':'sg','ㄺ':'fr','ㄻ':'fa','ㄼ':'fq','ㄽ':'ft','ㄾ':'fx','ㄿ':'fv','ㅀ':'fg','ㅄ':'qt'};
const HC='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',HV='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ',HT=['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
A.WIDE=/[！-～　]/;
A.half=v=>String(v==null?'':v).replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/　/g,' ');
A.full=v=>String(v==null?'':v).replace(/[\x21-\x7E]/g,c=>String.fromCharCode(c.charCodeAt(0)+0xFEE0));
A.norm=v=>A.half(v).replace(/[가-힣ㄱ-ㅣ]/g,ch=>{const c=ch.charCodeAt(0);if(c>=0xAC00&&c<=0xD7A3){const i=c-0xAC00;return (HK[HC[Math.floor(i/588)]]||'')+(HK[HV[Math.floor(i%588/28)]]||'')+(HK[HT[i%28]]||'')}return HK[ch]||ch});
A.match=async(x,c)=>{if(!c||!c.s)return false;const n=A.norm(x),L=[];[n,x,A.half(x),A.full(n)].forEach(v=>{if(v&&L.indexOf(v)<0)L.push(v)});
  for(const v of L){let h='';try{h=await A.hash(v,c.s)}catch(e){}if(h&&h===c.h)return true}return false};
A.cfg=()=>{try{const c=A.o.get();return c&&c.h&&c.s?c:null}catch(e){return null}};
A.trustG=()=>lg('trust',null);
A.trustS=(h,days)=>{if(!days){ls('trust',null);return}ls('trust',{h,until:days<0?0:Date.now()+days*86400000,days})};
A.trusted=()=>{const c=A.cfg(),t=A.trustG();return !!(c&&t&&t.h===c.h&&(!t.until||t.until>Date.now()))};
A.ok=()=>{const c=A.cfg();return !c||A.trusted()};   /* 지침 49: 들어갈 때마다 묻기 (세션 기억 안 함) */
A.lock=()=>ss('unlk',null);

/* 기계 접근: key마다 셈. 막힌 남은 ms */
A.rate=function(key,ps,pm){ps=ps||5;pm=pm||30;const now=Date.now();let o=lg('rate_'+key,{})||{};
  if((o.bot||0)>now)return o.bot-now;const t=(o.t||[]).filter(x=>now-x<60000);t.push(now);o.t=t.slice(-(pm+5));
  if(t.filter(x=>now-x<1000).length>=ps||t.length>=pm){o.bot=now+3600000;o.t=[]}
  ls('rate_'+key,o);return (o.bot||0)>now?o.bot-now:0};
A.botLeft=()=>{const now=Date.now();let m=0;['pw','req'].forEach(k=>{const o=lg('rate_'+k,{})||{};m=Math.max(m,(o.bot||0)-now)});return Math.max(0,m)};
A.failG=()=>lg('fail',{})||{};A.failS=f=>ls('fail',f);
A.lockLeft=()=>Math.max(0,(A.failG().until||0)-Date.now(),A.botLeft());
function botScreen(){st();if(document.getElementById('alk-bot'))return;const w=document.createElement('div');w.id='alk-bot';w.className='alk-bg full';
  w.innerHTML='<div class="alk-box"><h3>⛔ 잠시 막혔습니다</h3><div>사람이 할 수 없는 빠르기(1초에 수십 번, 1분에 수백 번)로 요청이 들어와 기계 접근으로 보고 이 기기에서 <b>60분 동안</b> 막았습니다.</div><div class="alk-msg" id="alk-bt"></div></div>';
  document.body.appendChild(w);const t=()=>{const L=A.botLeft();if(L<=0){clearInterval(i);w.remove();return}const s=Math.ceil(L/1000);w.querySelector('#alk-bt').textContent=Math.floor(s/60)+'분 '+(s%60)+'초 남음'};t();const i=setInterval(t,1000)}
A.hit=function(){if(A.rate('req',30,300)>0){botScreen();return false}return true};
A.botCheck=function(){if(A.botLeft()>0)botScreen()};

/* 지문 */
function br(){return root.AdmBio&&root.AdmBio.bioAsk?root.AdmBio:null}
A.bioG=()=>lg('bio',null);A.bioS=v=>ls('bio',v);
/* 2026-12-22 대표님 지시 (모든 프로그램): 지문은 업데이트·비밀번호 바뀜과 상관없이 그대로 씀. 한 번 켜 둔 지문 기록이 있으면(끄지 않았으면) 언제나 지문으로 열림.
   예전에는 비밀번호 지문(h)이 달라지면 지문이 꺼져 비밀번호를 먼저 치고 지문을 다시 켜야 했음 */
A.bioOn=()=>{const c=A.cfg(),b=A.bioG();return !!(c&&b&&!b.off)};
A.bioFix=()=>{try{const c=A.cfg(),b=A.bioG();if(c&&b&&!b.off&&b.h!==c.h){b.h=c.h;b.re=new Date().toISOString();A.bioS(b)}}catch(e){}};
A.bioCan=async()=>{try{const b=br();if(b)return b.bioCan()===0;if(root.AdmBioNone)return false;
  return !!(root.PublicKeyCredential&&PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())}catch(e){return false}};
A.bioAsk=function(enroll){return new Promise(async res=>{const b=br(),nm=A.o.name+' 관리자 확인';
  if(b){root.ADMLOCK_bio=(ok,m)=>{root.ADMLOCK_bio=null;res({ok:!!ok,m:m||''})};b.bioAsk(nm,enroll?'지문을 한 번 대 주시면 다음부터 지문으로 열립니다':'지문을 대 주세요');return}
  try{if(enroll){const c=await navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:A.o.name},user:{id:rnd(16),name:'admin',displayName:'관리자'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000}});res({ok:!!c,cid:c&&b64(c.rawId)});return}
    const g=A.bioG();const c=await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:'public-key',id:ub(g.cid),transports:['internal']}],userVerification:'required',timeout:60000}});res({ok:!!c})}
  catch(e){res({ok:false,m:e&&e.name==='NotAllowedError'?'cancel':String(e&&e.message||e)})}})};
/* 2026-12-10 [👆 지문 추가]: 이 기기에 손가락(지문·얼굴)을 더 등록하는 화면을 바로 열고, 다음에 비밀번호로 들어오면 곧바로 이 프로그램에 지문을 켬 */
A.addFinger=function(){ls('wantBio',1);const b=root.AdmBio&&root.AdmBio.addFinger?root.AdmBio:null;
  if(b){toast('👆 모바일 폰 지문 등록 화면을 엽니다. 손가락을 더 등록한 뒤 이 앱으로 돌아오세요. 그다음 비밀번호로 한 번 들어오면 바로 지문으로 열기가 켜집니다',12000);try{b.addFinger()}catch(e){}return}
  const ua=navigator.userAgent,win=/Windows/.test(ua),mac=/Macintosh/.test(ua)&&!('ontouchend' in document),ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&'ontouchend' in document),and=/Android/.test(ua);
  const step=win?'Windows <b>설정 &gt; 계정 &gt; 로그인 옵션 &gt; 지문 인식(Windows Hello)</b> &gt; [다른 손가락 추가]<div class="alk-row"><a class="alk-b b" style="text-decoration:none" href="ms-settings:signinoptions-launchfingerprintenrollment">🪟 Windows 지문 등록 화면 열기</a><a class="alk-b g" style="text-decoration:none" href="ms-settings:signinoptions">로그인 옵션 열기</a></div>'
    :ios?'<b>설정 &gt; Face ID 및 암호</b>(또는 Touch ID 및 암호) &gt; 암호 입력 &gt; [지문 추가] 또는 [대체 외모 설정]'
    :mac?'<b>시스템 설정 &gt; Touch ID 및 암호</b> &gt; [지문 추가]'
    :and?'<b>설정 &gt; 보안 및 개인정보 보호 &gt; 생체 인식 &gt; 지문</b> &gt; [지문 추가] (삼성 모바일 폰 기준)'
    :'기기 설정의 지문(생체 인식) 메뉴에서 손가락을 추가하세요';
  const c=A.cfg(),can=c&&A.ok();
  const w=modal('<div class="alk-top"><button class="alk-x" data-no>닫기</button></div><h3>👆 지문 추가</h3><div class="alk-note">브라우저는 보안 때문에 기기의 지문 등록 화면을 대신 열 수 없는 곳이 많습니다. 아래 순서로 손가락을 더 등록해 주세요.</div><div class="alk-warn">'+step+'</div>'+
    '<div class="alk-note">손가락을 등록한 뒤 '+(can?'아래 [이 기기에서 지문으로 열기 켜기]를 누르면 바로 켜집니다.':'관리자 비밀번호로 한 번 들어오면 바로 지문으로 열기가 켜집니다.')+'</div>'+
    '<div class="alk-row">'+(can?'<button class="alk-b b" id="alkFgOn">👆 이 기기에서 지문으로 열기 켜기</button>':'')+'<button class="alk-b g" data-no>닫기</button></div>');
  w.querySelectorAll('[data-no]').forEach(x=>x.onclick=()=>w.remove());
  const on=w.querySelector('#alkFgOn');if(on)on.onclick=async()=>{if(await A.bioEnroll()){ls('wantBio',null);w.remove()}}};
A.bioEnroll=async function(){const c=A.cfg();if(!c){toast('먼저 관리자 비밀번호를 정해 주세요');return false}
  if(!(await A.bioCan())){toast('이 기기에서는 지문(또는 얼굴·Windows Hello)을 쓸 수 없습니다. 기기 설정에 지문을 먼저 등록해 주세요',10000);return false}
  const r=await A.bioAsk(true);if(!r.ok){if(r.m!=='cancel')toast('지문 등록을 하지 못했습니다: '+(r.m||''),9000);return false}
  A.bioS({h:c.h,cid:r.cid||'',at:new Date().toISOString(),app:!!br()});toast('✔ 이 기기에서 다음부터 지문으로 관리자 기능이 열립니다',9000);return true};

/* 비밀번호 칸: 브라우저가 비밀번호 칸으로 알아보지 못하게 (저장·자동 채움 안 됨) */
const TS=(()=>{try{return CSS.supports('-webkit-text-security','disc')||CSS.supports('text-security','disc')}catch(e){return false}})();
function pwIn(id){return '<input id="'+id+'" class="alk-pw" type="text" name="alk'+Math.random().toString(36).slice(2,9)+'" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" inputmode="text" data-lpignore="true" data-1p-ignore="true" data-bwignore="true" data-form-type="other" aria-label="관리자 확인 칸">'}
const BUL='\u25CF';
function pv(el){return el._m?el._v:el.value}  /* 읽은 뒤 A.norm 으로 맞춤 */
function pc(el){el._v='';el.value=''}
function pwSee(el,on){if(on){el.classList.add('see');if(el._m){el._m=0;el.value=el._v}}else{el.classList.remove('see');if(!TS){el._v=el.value;el._m=1;el.value=BUL.repeat(el._v.length)}}}
function secure(el,say){if(!el||el._sec)return;el._sec=1;el._v='';el._k=0;el._m=TS?0:1;
  const warn=t=>{try{say(t)}catch(e){}};
  const wipe=()=>{pc(el);warn('⚠ 저절로 채워진 글자를 지웠습니다. 비밀번호는 직접 쳐 주세요');};
  ['copy','cut','paste','drop','dragstart','contextmenu'].forEach(ev=>el.addEventListener(ev,e=>{e.preventDefault();e.stopPropagation();warn('⚠ 비밀번호 칸은 복사·붙여넣기를 막아 두었습니다. 직접 쳐 주세요')},true));
  el.addEventListener('keydown',e=>{el._k=Date.now();if((e.ctrlKey||e.metaKey)&&/^[cxv]$/i.test(e.key)){e.preventDefault();warn('⚠ 비밀번호 칸은 복사·붙여넣기를 막아 두었습니다. 직접 쳐 주세요')}},true);
  el.addEventListener('beforeinput',e=>{const t=e.inputType||'';if(/^insertFromPaste|insertFromDrop|insertFromYank|deleteByCut/.test(t)){e.preventDefault();warn('⚠ 비밀번호 칸은 복사·붙여넣기를 막아 두었습니다. 직접 쳐 주세요');return}
    if(t==='insertReplacementText'||(!t&&!el._comp)){e.preventDefault();wipe();return}el._k=Date.now()},true);
  el.addEventListener('animationstart',e=>{if(e.animationName==='alkAF')setTimeout(wipe,0)});
  el.addEventListener('compositionstart',()=>{el._comp=1;el._k=Date.now()});
  el.addEventListener('compositionend',()=>{el._comp=0;el._k=Date.now();el._ce=Date.now();fix()});
  /* 2026-12-11 한글 입력기가 글자를 만드는 중이거나 막 끝낸 때 값을 바꾸면 같은 글자가 두 번 들어감 → 그때는 손대지 않고 칸을 떠날 때 바꿈 (읽을 때도 A.norm) */
  el.addEventListener('blur',()=>{el._ce=0;wide(1)});
  /* 넓은 글자·한글 자판 글자는 칸 안에서 바로 보통 글자로 (masked 칸은 fix가 바꿈) */
  function wide(hg){if(el._m||el._comp||Date.now()-(el._ce||0)<1500)return;const o=el.value;if(!(A.WIDE.test(o)||(hg&&/[가-힣ㄱ-ㅣ]/.test(o))))return;const p=el.selectionStart==null?o.length:el.selectionStart,n=hg?A.norm(o):A.half(o);el.value=n;try{const q=Math.max(0,p+n.length-o.length);el.setSelectionRange(q,q)}catch(e){}}
  let last=0;
  function fix(){if(!el._m||el._comp)return;const d=el.value;let add='',nb=0;for(const ch of d){if(ch===BUL)nb++;else add+=ch}
    const v=el._v,rm=v.length-nb;let c=el.selectionStart==null?d.length:el.selectionStart;let st=Math.max(0,c-add.length);
    add=A.norm(add);const nv=v.slice(0,st)+add+v.slice(st+Math.max(0,rm));el._v=nv;el.value=BUL.repeat(nv.length);try{el.setSelectionRange(st+add.length,st+add.length)}catch(e){}}
  el.addEventListener('input',e=>{const t=e.inputType;const len=pv(el).length;
    if((t===undefined||t==='insertReplacementText')&&Date.now()-el._k>400&&el.value.length>1){wipe();return}
    fix();if(!(e.isComposing||t==='insertCompositionText'))wide();last=pv(el).length});
  /* 처음 2초 동안 손대지 않았는데 글자가 들어오면 자동 채움으로 보고 지움 */
  let n=0;const tm=setInterval(()=>{n++;if(!document.body.contains(el)||n>20){clearInterval(tm);return}if(el.value&&!el._k)wipe()},100)}

function modal(html,full){st();const w=document.createElement('div');w.className='alk-bg'+(full?' full':'');w.innerHTML='<div class="alk-box">'+html+'</div>';document.body.appendChild(w);lift();return w}
/* 2026-12-11 잠금 창이 떠 있는 동안 업데이트 띠(#upd·#updBar·#updBox)를 body 바로 아래로 옮겨 잠금 창 위에 보이게, 잠금 창이 닫히면 제자리로 */
function lift(){['upd','updBar','updBox'].forEach(id=>{const u=document.getElementById(id);if(!u||u.parentElement===document.body||u._alkPh||(u.parentElement&&u.parentElement.closest('#upd,#updBar,#updBox')))return;const ph=document.createComment('alk-upd');u.parentNode.insertBefore(ph,u);u._alkPh=ph;document.body.appendChild(u)});
  if(!A._mo&&root.MutationObserver){A._mo=new MutationObserver(()=>{if(document.querySelector('.alk-bg'))return;['upd','updBar','updBox'].forEach(id=>{const u=document.getElementById(id);if(u&&u._alkPh){if(u._alkPh.parentNode)u._alkPh.parentNode.insertBefore(u,u._alkPh);u._alkPh.remove();u._alkPh=null}})});A._mo.observe(document.body,{childList:true})}}
function confirmBox(title,body,yes){return new Promise(r=>{const w=modal('<h3>'+title+'</h3><div>'+body+'</div><div class="alk-row"><button class="alk-b b" data-y>'+yes+'</button><button class="alk-b g" data-n>나중에</button></div>');
  w.querySelector('[data-y]').onclick=()=>{w.remove();r(true)};w.querySelector('[data-n]').onclick=()=>{w.remove();r(false)}})}

/* 비밀번호 두 번 넣기 창 */
A.ask=function(what,full){const c=A.cfg();return new Promise(done=>{
  const w=modal((full?'':'<div class="alk-top"><button class="alk-x" data-no>닫기</button></div>')+'<h3>🔐 관리자 확인</h3><div class="alk-note"><b>'+esc(A.o.name)+'</b>'+(what?' · '+esc(what):'')+'<br>관리자만 쓰는 기능입니다. 관리자 비밀번호를 <b>두 번</b> 넣어 주세요.</div>'+
   (A.bioOn()?'<button class="alk-b b" id="alkBio" style="width:100%;margin:10px 0 2px;font-size:19px">👆 지문으로 열기</button><div class="alk-note" style="text-align:center">또는 아래에 비밀번호를 두 번 넣으세요</div>':'')+
   '<label>관리자 비밀번호'+pwIn('alkP1')+'</label><label>한 번 더'+pwIn('alkP2')+'</label><div class="alk-note">비밀번호는 브라우저·모바일 폰에 저장되지 않습니다. 복사·붙여넣기 없이 직접 쳐 주세요.</div>'+
   '<label style="font-size:14px"><input type="checkbox" id="alkSee"> 비밀번호 보기</label>'+
   '<div class="alk-row" style="margin-top:6px"><button class="alk-b g" id="alkAddFg" style="font-size:15px;padding:7px 12px" title="이 기기에 손가락(지문)을 더 등록합니다. 등록한 뒤 비밀번호로 한 번 들어오면 다음부터 지문으로 열립니다">👆 지문 추가</button></div>'+
   '<label style="font-size:15px" title="관리자 본인의 PC·모바일 폰이면 [계속]을 고르세요. 그 기기에서는 다음부터 묻지 않습니다. 직원과 같이 쓰는 기기면 [하지 않음]을 고르세요.">이 기기 기억하기 <select id="alkTrust">'+
   [[-1,'계속 (관리자 본인 기기)'],[30,'30일'],[7,'7일'],[1,'1일'],[0,'하지 않음 (열 때마다 묻기)']].map(x=>'<option value="'+x[0]+'"'+(x[0]===0?' selected':'')+'>'+x[1]+'</option>').join('')+'</select></label>'+
   '<div class="alk-note">처음에는 [하지 않음]이라 들어갈 때마다 묻습니다. 관리자 본인만 쓰는 기기에서만 다른 것을 고르세요.</div><div class="alk-msg" id="alkMsg"></div>'+
   '<div class="alk-row"><button class="alk-b" id="alkGo">🔓 들어가기</button>'+(full?'<button class="alk-b g" id="alkExit">🚪 나가기</button>':'<button class="alk-b g" data-no>닫기</button>')+'</div>',full);
  const q=s=>w.querySelector(s),p1=q('#alkP1'),p2=q('#alkP2'),msg=q('#alkMsg'),go=q('#alkGo');let tm=0;
  const end=v=>{clearInterval(tm);w.remove();done(v)};
  w.querySelectorAll('[data-no]').forEach(b=>b.onclick=()=>end(false));
  if(q('#alkExit'))q('#alkExit').onclick=()=>{try{if(root.AdmBio&&root.AdmBio.exitApp){root.AdmBio.exitApp();return}}catch(e){}try{root.close()}catch(e){}setTimeout(()=>{document.body.innerHTML='<div style="padding:40px;font-size:18px;text-align:center">닫았습니다. 이 창을 닫아 주세요.</div>'},300)};
  q('#alkSee').onchange=e=>{pwSee(p1,e.target.checked);pwSee(p2,e.target.checked)};
  secure(p1,t=>msg.textContent=t);secure(p2,t=>msg.textContent=t);
  q('#alkAddFg').onclick=()=>{A.addFinger();msg.textContent='👆 지문을 등록한 뒤 여기서 비밀번호를 두 번 넣어 들어오면 바로 지문으로 열기가 켜집니다'};
  const tick=()=>{const L=A.lockLeft();if(L>0){const s=Math.ceil(L/1000);msg.textContent=(A.botLeft()>0?'⛔ 사람이 할 수 없는 빠르기로 계속 시도해 기계 접근으로 보고 막았습니다. ':'⛔ 비밀번호를 '+c.n+'번 틀려 ')+Math.floor(s/60)+'분 '+(s%60)+'초 동안 넣을 수 없습니다';p1.disabled=p2.disabled=go.disabled=true}
    else if(go.disabled&&go.textContent!=='확인 중…'){msg.textContent='';p1.disabled=p2.disabled=go.disabled=false}};
  tick();tm=setInterval(tick,1000);
  const keep=()=>{const v=+q('#alkTrust').value;A.trustS(c.h,v)};
  const ok=()=>{A.failS({});ss('unlk',c.h);keep();A.bioFix();end(true);offerBio()};
  const bb=q('#alkBio');if(bb){const bio=async()=>{if(A.lockLeft()>0)return;bb.disabled=true;const r=await A.bioAsk(false);bb.disabled=false;if(r.ok){A.failS({});ss('unlk',c.h);keep();A.bioFix();end(true);return}if(r.m&&r.m!=='cancel')msg.textContent='지문으로 열지 못했습니다: '+r.m+' (비밀번호로 열어 주세요)'};bb.onclick=bio;setTimeout(bio,300)}
  else setTimeout(()=>{if(!p1.disabled)p1.focus()},60);
  const tryGo=async()=>{if(A.lockLeft()>0)return;if(A.rate('pw',5,30)>0){tick();return}const a=A.norm(pv(p1)),b=A.norm(pv(p2)),ra=pv(p1);if(!a||!b){msg.textContent='두 칸 모두 넣어 주세요';return}
    go.disabled=true;go.textContent='확인 중…';const okp=a===b&&await A.match(ra,c);go.textContent='🔓 들어가기';go.disabled=false;
    if(okp){ok();return}
    const f=A.failG();f.n=(f.n||0)+1;pc(p1);pc(p2);
    if(f.n>=c.n){f.n=0;f.until=Date.now()+c.m*60000;A.failS(f);tick()}
    else{A.failS(f);msg.textContent=(a!==b?'두 칸의 비밀번호가 서로 다릅니다':'비밀번호가 맞지 않습니다')+' ('+f.n+'/'+c.n+'번 틀림, '+c.n+'번 틀리면 '+c.m+'분 동안 막힘)';p1.focus()}};
  go.onclick=tryGo;p2.onkeydown=e=>{if(e.key==='Enter')tryGo()};p1.onkeydown=e=>{if(e.key==='Enter')p2.focus()}})};
async function offerBio(){setTimeout(async()=>{const c=A.cfg();if(c&&!A.bioOn()&&lg('wantBio',null)){ls('wantBio',null);if(await A.bioCan()){A.bioEnroll();return}}if(!c||A.bioOn()||lg('bioAsked','')===c.h||!(await A.bioCan()))return;ls('bioAsked',c.h);
  if(await confirmBox('👆 지문으로 열기','다음부터 이 기기에서는 비밀번호 두 번 대신 지문(또는 얼굴·Windows Hello)으로 관리자 기능을 열까요?<br>나중에 [🔐 관리자 비밀번호]에서 켜고 끌 수 있습니다.','지문으로 열기 켜기'))A.bioEnroll()},500)}

/* 관리자 기능 앞에서 부름 */
A.need=async function(what){if(A.botLeft()>0){botScreen();return false}if(A.ok())return true;return A.ask(what)};

/* 🔐 관리자 비밀번호 설정 창 */
A.open=async function(){const c=A.cfg();if(c&&!(await A.need('관리자 비밀번호 설정')))return;
  const n=c?c.n:5,m=c?c.m:10,opt=(a,b,v,u)=>{let h='';for(let i=a;i<=b;i++)h+='<option value="'+i+'"'+(i===v?' selected':'')+'>'+i+u+'</option>';return h};
  const w=modal('<div class="alk-top"><button class="alk-x" data-no>닫기</button></div><h3>🔐 관리자 비밀번호</h3>'+
   '<div class="alk-note">'+esc(A.o.name)+'의 관리자 기능('+A.W+' 표시가 붙은 단추)은 이 비밀번호를 <b>두 번</b> 넣어야 열립니다. 정해 둔 횟수만큼 틀리면 정해 둔 시간 동안 아무도 넣을 수 없습니다.'+
   (A.o.shared?'<br>이 비밀번호는 이 프로그램을 쓰는 <b>모든 기기에 함께</b> 걸립니다. 직원은 평소 일(찾기·기록)은 그대로 하고, '+A.W+' 관리자 기능만 막힙니다.':'')+
   '<br>사람이 할 수 없는 빠르기(1초에 수십 번, 1분에 수백 번)로 시도하면 기계 접근으로 보고 그 기기를 60분 동안 막습니다.<br><b style="color:#c0392b">비밀번호를 잊으면 관리자 기능을 쓸 수 없습니다. 종이에 적어 안전한 곳에 두십시오.</b></div>'+
   '<div style="margin:8px 0">지금: <b>'+(c?'켜짐 ('+c.n+'번 틀리면 '+c.m+'분 막힘)':'꺼짐 (아직 정하지 않음)')+'</b></div>'+
   '<label>'+(c?'새 비밀번호 (횟수·시간만 바꾸려면 비워 두기)':'새 비밀번호 (4자 이상)')+pwIn('alkN1')+'</label>'+
   '<label>새 비밀번호 한 번 더'+pwIn('alkN2')+'</label><div class="alk-note">비밀번호는 브라우저·모바일 폰에 저장되지 않습니다. 복사·붙여넣기 없이 직접 쳐 주세요.</div><label style="font-size:14px"><input type="checkbox" id="alkSee2"> 비밀번호 보기</label>'+
   '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px"><label style="margin:0">틀린 횟수 <select id="alkN">'+opt(1,10,n,'번')+'</select></label><span>틀리면</span><label style="margin:0">잠금 시간 <select id="alkM">'+opt(1,10,m,'분')+'</select></label><span>동안 들어올 수 없음</span></div>'+
   (A.o.shared?'':'<label style="font-size:16px;margin-top:10px"><input type="checkbox" id="alkOpen"'+(c&&c.open?' checked':'')+'> 프로그램을 열 때도 비밀번호 묻기 (프로그램 전체 잠금)</label><div class="alk-note">켜면 프로그램을 열 때마다 먼저 비밀번호(또는 지문)를 묻습니다. "이 기기 기억하기"로 대표님 기기는 묻지 않게 할 수 있습니다.</div>')+
   (c?'<div class="alk-warn"><b>👆 이 기기에서 지문으로 열기</b>: 지금 <b>'+(A.bioOn()?'켜짐':'꺼짐')+'</b><br>켜 두면 이 기기에서는 비밀번호 두 번 대신 지문(또는 얼굴·Windows Hello)으로 열립니다. 지문은 기기 안에만 있고 이 프로그램으로 오지 않습니다. 비밀번호를 바꾸면 다시 켜야 합니다.<div class="alk-row">'+(A.bioOn()?'<button class="alk-b g" id="alkBioOff">지문으로 열기 끄기</button>':'<button class="alk-b b" id="alkBioOn">👆 지문으로 열기 켜기</button>')+'<button class="alk-b b" id="alkAddFg2">👆 지문 추가</button></div></div>':'<div class="alk-row"><button class="alk-b b" id="alkAddFg2">👆 지문 추가</button></div>')+
   (A.trusted()?'<div class="alk-warn">이 기기는 관리자 기기로 기억되어 있어 비밀번호를 묻지 않습니다'+(A.trustG().until?' ('+new Date(A.trustG().until).toLocaleDateString('ko-KR')+'까지)':'')+'.<div class="alk-row"><button class="alk-b g" id="alkForget">이 기기 기억 지우기 (다음부터 다시 묻기)</button></div></div>':'')+
   '<div class="alk-row"><button class="alk-b" id="alkSave">💾 저장</button>'+(c?'<button class="alk-b g" id="alkOff">비밀번호 끄기</button>':'')+'<button class="alk-b g" data-no>닫기</button></div>');
  const q=s=>w.querySelector(s);w.querySelectorAll('[data-no]').forEach(b=>b.onclick=()=>w.remove());
  q('#alkSee2').onchange=e=>{pwSee(q('#alkN1'),e.target.checked);pwSee(q('#alkN2'),e.target.checked)};
  secure(q('#alkN1'),t=>toast(t,6000));secure(q('#alkN2'),t=>toast(t,6000));
  q('#alkAddFg2').onclick=()=>{w.remove();A.addFinger()};
  if(q('#alkBioOn'))q('#alkBioOn').onclick=async()=>{if(await A.bioEnroll()){w.remove();A.open()}};
  if(q('#alkForget'))q('#alkForget').onclick=()=>{A.trustS(null,0);A.lock();toast('이 기기 기억을 지웠습니다. 다음부터 관리자 기능에 비밀번호를 다시 묻습니다',8000);w.remove()};
  if(q('#alkBioOff'))q('#alkBioOff').onclick=()=>{A.bioS(null);toast('이 기기에서 지문으로 열기를 껐습니다',7000);w.remove();A.open()};
  q('#alkSave').onclick=async()=>{const p1=A.norm(pv(q('#alkN1'))),p2=A.norm(pv(q('#alkN2'))),N=+q('#alkN').value,M=+q('#alkM').value;
    if(!c&&p1.length<4){toast('새 비밀번호를 4자 이상 넣어 주세요',6000);return}if(p1&&p1.length<4){toast('새 비밀번호는 4자 이상입니다',6000);return}
    if(p1!==p2){toast('새 비밀번호 두 칸이 서로 다릅니다',6000);return}
    const x=Object.assign({},c||{});if(p1){x.s=b64(rnd(16));x.h=await A.hash(p1,x.s)}x.n=N;x.m=M;x.at=new Date().toISOString();if(q('#alkOpen'))x.open=q('#alkOpen').checked;
    try{await A.o.put(x)}catch(e){toast('저장하지 못했습니다: '+(e&&e.message||e),9000);return}
    ss('unlk',x.h);if(A.trustG())A.trustS(x.h,A.trustG().days||-1);A.failS({});w.remove();toast('✔ 관리자 비밀번호를 저장했습니다 ('+N+'번 틀리면 '+M+'분 막힘). '+A.W+' 관리자 기능은 이제 두 번 넣어야 열립니다',10000);if(p1&&!c)offerBio()};
  if(q('#alkOff'))q('#alkOff').onclick=async()=>{if(!(await confirmBox('비밀번호 끄기','관리자 비밀번호를 끌까요? 그러면 누구나 '+A.W+' 관리자 기능을 쓸 수 있습니다.','끄기')))return;
    try{await A.o.put(null)}catch(e){toast('저장하지 못했습니다',8000);return}A.bioS(null);w.remove();toast('관리자 비밀번호를 껐습니다',8000)}};

/* 단추 id 목록을 관리자 기능으로 묶음: {id:'기능 이름'}. 누르면 먼저 비밀번호(또는 지문)를 묻고, 맞으면 그 단추를 다시 눌러 줌. 단추 글자 앞에 ⚠ 가 붙음 */
A.guard=function(map){A.map=Object.assign(A.map||{},map);st();let g=document.getElementById('alk-gcss');if(!g){g=document.createElement('style');g.id='alk-gcss';document.head.appendChild(g)}
  g.textContent=Object.keys(A.map).map(i=>'#'+i+'::before').join(',')+'{content:"⚠ "}';
  if(A._g)return;A._g=1;let pass=null;
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button,[data-alk]');if(!b||!b.id||!A.map[b.id])return;if(pass===b){pass=null;return}
    if(A.botLeft()>0){e.stopImmediatePropagation();e.preventDefault();botScreen();return}if(A.ok()){if(!A.hit()){e.stopImmediatePropagation();e.preventDefault()}return}
    e.stopImmediatePropagation();e.preventDefault();const id=b.id;A.need(A.map[id]).then(ok=>{if(!ok)return;const x=document.getElementById(id)||b;pass=x;x.click()})},true)};
/* 프로그램 전체 잠금 (설정에서 켰을 때만, 함께 쓰는 프로그램은 쓰지 않음) */
let gating=false;
/* 2026-12-22 대표님 지시 (모든 프로그램): 새 판으로 업데이트되어도 비밀번호를 다시 묻지 않고 예전처럼 들어감.
   열어 둔 동안 5초마다 "열려 있음(비밀번호 지문 h, 판 번호, 시각)"을 이 기기에 남기고, 새 판으로 다시 켜졌을 때
   ① 판 번호가 올라갔고 ② 비밀번호가 같고 ③ 마지막으로 열려 있던 때가 10분 안이면 묻지 않고 엶 (업데이트가 여러 번 다시 켜도 됨).
   그냥 껐다 켠 것(같은 판)은 예전처럼 물음. 판 번호는 init의 ver, 없으면 창 제목·화면 왼쪽 위의 "Ver 0.N"에서 읽음 */
A.ver=function(){try{if(A.o.ver){const v=String(A.o.ver()||'');const m=v.match(/(\d+)\.(\d+)(?:\.(\d+))?/);if(m)return m[3]!=null?+m[1]*1e6+ +m[2]*1e3+ +m[3]:+m[2]}
  let m=String(document.title||'').match(/Ver\s*0\.(\d+)/i);if(m)return +m[1];
  const el=document.querySelector('[id*=ver],[class*=ver]');m=el&&String(el.textContent||'').match(/Ver\s*0\.(\d+)/i);if(m)return +m[1];
  m=String(document.body&&document.body.innerText||'').slice(0,4000).match(/Ver\s*0\.(\d+)/i);return m?+m[1]:0}catch(e){return 0}};
A.UPT=10*60000;
A.liveW=function(){try{const c=A.cfg();if(!c||!A._opened)return;const v=A.ver();if(v)ls('live',{h:c.h,v,t:Date.now()})}catch(e){}};
A.updLive=function(){const c=A.cfg(),P=lg('live',null),v=A.ver();if(!c||!P||!v||P.h!==c.h||!(v>+P.v)||!(Date.now()-P.t<A.UPT))return false;
  A._opened=true;A.bioFix();ls('live',{h:c.h,v:P.v,t:P.t});   /* 옛 판 번호와 시각은 그대로 둬서 10분 안에 또 다시 켜져도 통과 */
  setTimeout(()=>toast('✔ 새 판 Ver 0.'+(v>=1e6?Math.floor(v/1e3)%1e3+'.'+v%1e3:v)+'으로 바뀌었습니다. 업데이트로 다시 열려 비밀번호를 다시 묻지 않았습니다',9000),1200);return true};
A.gate=async function(){const c=A.cfg();if(gating||A._opened||A.o.shared||!c||!c.open||A.ok())return;if(A.updLive())return;gating=true;st();
  const cv=document.createElement('div');cv.id='alk-cover';cv.className='alk-bg full';document.body.appendChild(cv);
  while(!(await A.ask('프로그램 열기',true))){}A._opened=true;A.liveW();cv.remove();gating=false};   /* 한 번 열면 이 창을 닫을 때까지 (다시 열면 또 물음) */
A.init=function(o){A.o=Object.assign({name:'프로그램',ns:'app',shared:false},o);const gt=()=>{A.gate();setInterval(A.gate,1500);setInterval(()=>{if(!document.hidden)A.liveW()},5000);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)A.liveW()});root.addEventListener&&root.addEventListener('pagehide',A.liveW)};if(document.body)setTimeout(gt,0);else document.addEventListener('DOMContentLoaded',gt);if(document.body)A.botCheck();else document.addEventListener('DOMContentLoaded',A.botCheck);return A};
root.ADMLOCK=A;
})(typeof window!=='undefined'?window:this);
