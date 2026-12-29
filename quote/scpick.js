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

/* 윈도우: 고른 곳에 아이콘 바로가기를 만드는 PowerShell (작은 .bat 에 담아 한 번 열면 됨, 스스로 지워짐) */
function winPs(o,c){const pref=/Edg\//.test(UA)?'edge':/Whale\//.test(UA)?'whale':'chrome';
  return [
"$ErrorActionPreference='SilentlyContinue'",
"$url="+q(o.url),"$name="+q(o.name),"$pref="+q(pref),
"$h=Join-Path $env:LOCALAPPDATA "+q(o.key+'_icon')+"; New-Item -ItemType Directory -Force $h | Out-Null",
"Get-ChildItem $h -Filter '*.ico' | Remove-Item -Force",
"$ico=Join-Path $h ('icon_'+(Get-Date -Format 'yyMMddHHmmss')+'.ico')",
"try{[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12}catch{}",
"Invoke-WebRequest -UseBasicParsing "+q(o.ico)+" -OutFile $ico",
"$pf=$env:ProgramFiles;$px=${env:ProgramFiles(x86)};$la=$env:LOCALAPPDATA",
"$c=@{chrome=@(\"$pf\\Google\\Chrome\",\"$px\\Google\\Chrome\",\"$la\\Google\\Chrome\");edge=@(\"$px\\Microsoft\\Edge\",\"$pf\\Microsoft\\Edge\");whale=@(\"$pf\\Naver\\Naver Whale\",\"$px\\Naver\\Naver Whale\",\"$la\\Naver\\Naver Whale\")};$n=@{chrome='chrome.exe';edge='msedge.exe';whale='whale.exe'}",
"$exe=$null;foreach($k in @($pref,'chrome','edge','whale')){foreach($e in $c[$k]){$f=\"$e\\Application\\\"+$n[$k];if(!$exe -and (Test-Path $f)){$exe=$f}}}",
"$ws=New-Object -ComObject WScript.Shell",
"function Mk($p){$s=$ws.CreateShortcut($p);if($exe){$s.TargetPath=$exe;$s.Arguments='--app='+$url;$s.WorkingDirectory=Split-Path $exe}else{$s.TargetPath=$url};if(Test-Path $ico){$s.IconLocation=$ico+',0'};$s.Description=$name;$s.Save()}",
"function Fp($w){Join-Path ([Environment]::GetFolderPath($w)) ($name+'.lnk')}",
"$desk=Fp 'Desktop';$start=Fp 'Programs';$boot=Fp 'Startup'",
"Remove-Item ($desk -replace 'lnk$','url'),($desk -replace 'lnk$','html') -Force",
"$done=@();$tip=@()",
c.desk?"Mk $desk;$done+='바탕화면'":"",
(c.startpin||c.bar)?"Mk $start;$done+='시작 메뉴'":"",
c.boot?"Mk $boot;$done+='켤 때 같이 시작'":"Remove-Item $boot -Force",
"function Pin($re){try{$v=@((New-Object -ComObject Shell.Application).Namespace((Split-Path $start)).ParseName((Split-Path $start -Leaf)).Verbs()|?{($_.Name -replace '&','') -match $re});if($v.Count){$v[0].DoIt();return 1}}catch{};0}",
c.startpin?"if(Pin '시작 화면에 고정|Pin to Start'){$done+='시작 화면 고정'}else{$tip+='시작 화면 고정: 시작 → 모든 앱 → 이 프로그램 오른쪽 단추 → [시작 화면에 고정]'}":"",
c.bar?"if(Pin '작업 표시줄에 고정|Pin to taskbar'){$done+='작업 표시줄 고정'}else{$tip+='작업 표시줄 고정: 윈도우가 막습니다. 바탕화면 아이콘 오른쪽 단추 → [작업 표시줄에 고정] (윈도우 11은 [추가 옵션 표시] 안)'}":"",
"ie4uinit.exe -show",
"$m='만들었습니다: '+($done -join ', ');if($tip.Count){$m+=\"`n`n한 번만 직접 해 주세요:`n\"+($tip -join \"`n\")}",
"$ws.Popup($m,0,$name,64)|Out-Null"
  ].filter(Boolean).join('\r\n')}
function winBat(o,c){return '@echo off\r\npowershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -EncodedCommand '+u16(winPs(o,c))+'\r\n(goto) 2>nul & del "%~f0"\r\n'}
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
    ['boot','컴퓨터 켤 때 같이 시작','윈도우를 켜면 저절로 열립니다',false,true],
    ['startpin','시작 화면 고정','시작 메뉴에 넣고 시작 화면에 고정해 봅니다',true,true],
    ['bar','작업 표시줄 고정','윈도우가 막으면 한 번 누르는 곳을 알려 드립니다',true,true],
    ['desk','바탕화면 바로가기','바탕화면에 이 프로그램 아이콘을 만듭니다',true,true]];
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
      (WIN?'<div class="n">[설치]를 누르면 작은 설치 파일을 받습니다. 받은 파일을 한 번 열면 고른 곳에 아이콘이 생기고, 파일은 스스로 지워집니다.</div>':'')+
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
    if(WIN){t('설치 파일을 만드는 중… 100%가 되면 받은 파일을 한 번 열어 주세요',6000);
      save((o.file||o.key)+'_shortcut.bat',winBat(o,c));
      setTimeout(()=>t('✔ 100% 준비됨. 받은 '+(o.file||o.key)+'_shortcut 파일을 한 번 열면 고른 곳에 아이콘이 생깁니다',12000),900);return}
    if(c.desk||c.startpin){if(o.prompt&&o.prompt())return;if(o.phone){o.phone();return}}
    t('이 기기에서는 고른 것을 웹이 대신 할 수 없습니다. 안내대로 한 번만 직접 해 주세요',8000)}};
window.SCP=SCP;
})();
