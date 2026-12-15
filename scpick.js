/* 공통 바로가기 고르기 (지침 21·37, 2026-12-04)
   오른쪽 위 [📌 바탕화면 바로가기] → "설치하시겠습니까?" → 체크로 고르기
   컴퓨터(모바일 폰) 켤 때 같이 시작 / 시작 화면 고정 / 작업 표시줄(홈 화면) 고정 / 바탕화면(홈 화면) 바로가기
   쓰는 법: SCP.init({name, url, ico, key, btn, phone, prompt})
     name   프로그램 이름 (바로가기 이름)
     url    여는 주소
     ico    윈도우 아이콘(.ico) 주소
     key    localStorage 앞 글자
     btn    [📌 바탕화면 바로가기] 단추
     phone  모바일 폰·맥에서 홈 화면 아이콘을 만드는 프로그램 자체 함수 (설치 창·삼성 인터넷·아이폰 설정 파일 등)
     prompt 설치 창(beforeinstallprompt)이 있으면 띄우고 true, 없으면 false 를 돌려주는 함수 (없어도 됨)
     toast  안내 띠 함수
     winMake 윈도우에서 고른 것(c)으로 직접 만드는 함수 (PC판 자체 방식이 있을 때, 없어도 됨) */
(function(){
const UA=navigator.userAgent;
const WIN=/Windows NT/.test(UA)&&!/Android|iPhone|iPad/.test(UA);
const AND=/Android/i.test(UA);
const IOS=/iPhone|iPad|iPod/i.test(UA)||(/Macintosh/.test(UA)&&navigator.maxTouchPoints>1);
const MAC=!IOS&&/Macintosh|Mac OS X/.test(UA);
function lsG(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lsS(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function b64(u){let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
function u16(t){const u=new Uint8Array(t.length*2);for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);u[i*2]=c&255;u[i*2+1]=c>>8}return b64(u)}
function q(x){return "'"+String(x).replace(/'/g,"''")+"'"}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}

/* 2026-12-15 대표님 PC에서 안랩(AhnLab Safe Transaction)이 PowerShell 설치 파일(.bat → powershell -EncodedCommand)을 'Fileless 기법'으로 막음.
   → 윈도우는 설치 파일·PowerShell을 쓰지 않음. 브라우저(크롬·엣지·웨일) 자체 앱 설치 창을 띄워 [설치]만 누르게 하고(바탕화면·시작 메뉴 아이콘, 주소창 없는 앱 창),
     설치 창이 안 뜨면(이미 설치됨 등) 브라우저 메뉴의 [바로가기 만들기] 자리를 알려 줌. 켤 때 시작·시작 화면·작업 표시줄 고정은 윈도우가 웹에 맡기지 않아 한 번 하는 곳을 알려 줌 */
function bName(){return /Edg\//.test(UA)?'edge':/Whale\//.test(UA)?'whale':'chrome'}
function appsPage(){const b=bName();return b==='edge'?'edge://apps':b==='whale'?'whale://apps':'chrome://apps'}
function menuSteps(){const b=bName();return b==='edge'?'엣지 오른쪽 위 [⋯] → [앱] → [이 사이트를 앱으로 설치] → [설치]':b==='whale'?'웨일 주소창 오른쪽 [설치] 아이콘을 누르거나, 오른쪽 위 [⋯] → [도구 더보기] → [바로가기 만들기]':'크롬 오른쪽 위 [⋮] → [전송, 저장, 공유] → [바로가기 만들기…] → [창으로 열기] 체크 → [만들기] (예전 크롬은 [도구 더보기] 안에 있음)'}
function tipList(c){const L=[],ap=appsPage();if(c.desk)L.push('바탕화면에 아이콘이 안 보이면: 주소창에 '+ap+' → 이 앱 오른쪽 단추 → [바로가기 만들기] → [바탕화면] 체크');if(c.boot)L.push('켤 때 같이 시작: 주소창에 '+ap+' → 이 앱 오른쪽 단추 → [로그인할 때 앱 시작]');if(c.startpin)L.push('시작 화면 고정: 시작 메뉴에서 이 앱 오른쪽 단추 → [시작 화면에 고정]');if(c.bar)L.push('작업 표시줄 고정: 앱을 연 뒤 작업 표시줄 아이콘 오른쪽 단추 → [작업 표시줄에 고정]');return L}
function done(o,msg,c){const L=tipList(c),old=document.getElementById('scpBox');if(old)old.remove();const box=document.createElement('div');box.id='scpBox';
  box.innerHTML='<div class="w"><div class="t">📌 '+esc(o.name)+'</div><div class="n" style="font-size:16px;line-height:1.6">'+msg+'</div>'+(L.length?'<div class="n" style="margin-top:8px;line-height:1.6"><b>윈도우가 웹에 맡기지 않는 것은 한 번만 직접 해 주세요</b><br>'+L.map(x=>'· '+esc(x)).join('<br>')+'</div>':'')+
    '<div class="n">설치 파일·PowerShell을 쓰지 않아 백신이나 은행 보안 프로그램(안랩 등)이 막지 않습니다.</div><div class="r"><button class="go" id="scpOk">확인</button></div></div>';
  document.body.appendChild(box);document.getElementById('scpOk').onclick=()=>box.remove();box.addEventListener('click',e=>{if(e.target===box)box.remove()})}
function winMake(o,c){let app=false;try{app=matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: window-controls-overlay)').matches}catch(e){}
  if(app){done(o,'이미 앱으로 설치되어 지금 앱 창으로 쓰고 있습니다.',c);return}
  if(o.prompt&&o.prompt()){done(o,'브라우저 설치 창이 떴습니다. 그 창의 <b>[설치]</b>만 누르면 바탕화면과 시작 메뉴에 아이콘이 생기고, 주소창 없는 앱 창으로 열립니다.',c);return}
  done(o,'이 화면은 이미 앱으로 설치되어 있거나 브라우저가 설치 창을 띄우지 않습니다. 한 번만 이렇게 해 주세요:<br><b>'+esc(menuSteps())+'</b>',c)}
function save(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'application/octet-stream'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{try{URL.revokeObjectURL(a.href);a.remove()}catch(e){}},3000)}

function css(){if(document.getElementById('scpCss'))return;const s=document.createElement('style');s.id='scpCss';s.textContent=
'#scpBox{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:2147483000;display:flex;align-items:center;justify-content:center;font-family:inherit}'+
'#scpBox .w{background:#fff;color:#17211c;border-radius:14px;padding:18px 20px;max-width:520px;width:92%;max-height:90vh;overflow:auto;box-shadow:0 8px 30px rgba(0,0,0,.35)}'+
'#scpBox .t{font-size:19px;font-weight:700;margin-bottom:6px}'+
'#scpBox label{display:flex;gap:10px;align-items:flex-start;margin:10px 0;font-size:17px;line-height:1.35}'+
'#scpBox label.off{color:#8a8f8c}#scpBox label small{display:block;font-size:13px;color:#5b6660}'+
'#scpBox input{width:22px;height:22px;flex:0 0 auto;margin-top:1px}'+
'#scpBox .n{font-size:14px;color:#5b6660;margin:6px 0;line-height:1.45}'+
'#scpBox .r{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}'+
'#scpBox button{font-size:17px;padding:10px 18px;border-radius:10px;border:1px solid #b7c2bc;background:#f2f5f3;color:#17211c;cursor:pointer}'+
'#scpBox button.go{background:#1e7a4c;border-color:#1e7a4c;color:#fff;font-weight:700}';document.head.appendChild(s)}

/* 기기마다 고를 수 있는 것 (못 하는 것은 흐리게 두고 까닭을 적는다) */
function items(){
  if(WIN)return[
    ['boot','컴퓨터 켤 때 같이 시작','윈도우가 웹에 맡기지 않아 설치한 뒤 한 번만 직접 하는 곳을 알려 드립니다',false,true],
    ['startpin','시작 화면 고정','설치한 뒤 시작 메뉴에서 한 번 누르는 곳을 알려 드립니다',false,true],
    ['bar','작업 표시줄 고정','만든 뒤 한 번 누르는 곳을 알려 드립니다',false,true],
    ['desk','바탕화면 바로가기','브라우저 설치 창에서 [설치]만 누르면 됩니다 (설치 파일 없음)',true,true]];
  if(AND)return[
    ['boot','모바일 폰 켤 때 같이 시작','웹 화면은 안드로이드가 저절로 켜지 못하게 막습니다',false,false],
    ['startpin','앱 목록에 넣기','설치하면 앱 목록에 함께 들어갑니다',true,true],
    ['bar','홈 화면 아래 줄(독) 고정','안드로이드는 직접 끌어 놓아야 합니다. 만든 아이콘을 길게 눌러 아래 줄로 옮겨 주세요',false,false],
    ['desk','홈 화면 아이콘','홈 화면에 이 프로그램 아이콘을 만듭니다',true,true]];
  if(IOS)return[
    ['boot','모바일 폰 켤 때 같이 시작','아이폰·아이패드는 허락하지 않습니다',false,false],
    ['startpin','앱 보관함에 넣기','홈 화면 아이콘을 만들면 함께 들어갑니다',true,false],
    ['bar','홈 화면 아래 줄(독) 고정','만든 아이콘을 길게 눌러 아래 줄로 옮겨 주세요',false,false],
    ['desk','홈 화면 아이콘','홈 화면에 이 프로그램 아이콘을 만듭니다',true,true]];
  return[
    ['boot','컴퓨터 켤 때 같이 시작',MAC?'설치 뒤 Dock 아이콘 오른쪽 단추 → [옵션] → [로그인 시 열기]':'설치 뒤 시스템 설정에서 고를 수 있습니다',false,false],
    ['startpin','앱 목록(Launchpad)에 넣기','설치 창이 뜨면 앱 목록에 들어갑니다',true,true],
    ['bar','Dock(작업 표시줄) 고정','설치 뒤 Dock 아이콘 오른쪽 단추 → [옵션] → [Dock에 유지]',false,false],
    ['desk','바탕화면 바로가기','바탕화면에 이 프로그램 바로가기를 만듭니다',true,true]]}

const SCP={o:null,
  init(o){SCP.o=o;css();if(o.btn){o.btn.style.display='';o.btn.textContent='📌 바탕화면 바로가기';
    o.btn.title='2초 머무르면 나오는 설명: 누르면 "설치하시겠습니까?"를 묻고, 컴퓨터(모바일 폰) 켤 때 같이 시작 · 시작 화면 고정 · 작업 표시줄(홈 화면) 고정 · 바탕화면 바로가기 가운데 원하는 것을 체크로 골라 한 번에 만듭니다. 이미 있으면 새 아이콘으로 바꿉니다';
    o.btn.onclick=SCP.open}},
  open(){const o=SCP.o,made=!!lsG(o.key+'_sc_made');css();
    const old=document.getElementById('scpBox');if(old)old.remove();
    const box=document.createElement('div');box.id='scpBox';
    let saved={};try{saved=JSON.parse(lsG(o.key+'_sc_pick')||'{}')}catch(e){}
    box.innerHTML='<div class="w"><div class="t">📌 '+esc(o.name)+(made?'<br>바로가기를 새 아이콘으로 바꾸시겠습니까?':'<br>바탕화면 바로가기를 설치하시겠습니까?')+'</div>'+
      '<div class="n">원하는 것을 체크하고 [설치]를 눌러 주세요.</div>'+
      items().map(([k,t,s,on,can])=>'<label class="'+(can?'':'off')+'"><input type="checkbox" data-k="'+k+'"'+(can?((k in saved?saved[k]:on)?' checked':''):' disabled')+'><span>'+esc(t)+'<small>'+esc(s)+'</small></span></label>').join('')+
      (WIN?'<div class="n">[설치]를 누르면 브라우저(크롬·엣지·웨일) 앱 설치 창이 뜹니다. 그 창의 [설치]만 누르면 바탕화면과 시작 메뉴에 아이콘이 생깁니다. 설치 파일이나 PowerShell을 쓰지 않아 백신·은행 보안 프로그램이 막지 않습니다.</div>':'')+
      '<div class="r"><button class="go" id="scpGo">'+(made?'새 아이콘으로 설치':'설치')+'</button><button id="scpNo">취소</button></div></div>';
    document.body.appendChild(box);
    box.addEventListener('click',e=>{if(e.target===box)box.remove()});
    document.getElementById('scpNo').onclick=()=>box.remove();
    document.getElementById('scpGo').onclick=()=>{const c={};box.querySelectorAll('input[data-k]').forEach(i=>{if(!i.disabled)c[i.dataset.k]=i.checked});
      lsS(o.key+'_sc_pick',JSON.stringify(c));box.remove();SCP.make(c)}},
  make(c){const o=SCP.o,t=o.toast||(()=>{});
    if(!c.desk&&!c.startpin&&!c.bar&&!c.boot){t('고른 것이 없어 아무것도 만들지 않았습니다',5000);return}
    lsS(o.key+'_sc_made','1');if(o.iconV)lsS(o.key+'_icon_v',o.iconV);
    if(WIN&&o.winMake){o.winMake(c);return}
    if(WIN){winMake(o,c);return}
    if(c.desk||c.startpin){if(o.prompt&&o.prompt())return;if(o.phone){o.phone();return}}
    t('이 기기에서는 고른 것을 웹이 대신 할 수 없습니다. 안내대로 한 번만 직접 해 주세요',8000)}};
window.SCP=SCP;
})();
