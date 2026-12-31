/* 연차유급휴가 계산 엔진 (근로기준법 제60조·제61조 + 회사 취업규칙)
   - 1년 미만(또는 첫해): 1개월 개근마다 1일, 최대 11일. 최초 1년의 근로가 끝나면 소멸(60조 7항 단서)
   - 1년간 80% 이상 출근: 15일. 3년 이상: 최초 1년을 넘는 계속근로 매 2년마다 1일 가산, 한도 25일
   - 1년간 80% 미만 출근한 해: 그 해 개근한 달 수만큼 1일씩
   - 연차유급휴가는 근로관계가 발생일에도 이어져 있어야 생김 (대법원 2021다227100, 1년 근로 뒤 366일째)
   - 날짜 기간 계산은 민법 제160조 (그 달에 같은 날이 없으면 그 달 말일에 끝남)
   - 사용은 먼저 사라질 연차유급휴가부터 뺌 (선입선출) */
(function(root){
'use strict';
const DAY=86400000;
function pd(s){if(!s)return null;const m=String(s).match(/^(\d{4})-?(\d{1,2})-?(\d{1,2})$/);if(!m)return null;
  const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));return isNaN(d)?null:d}
function fd(d){if(!d)return '';const y=d.getUTCFullYear(),m=d.getUTCMonth()+1,a=d.getUTCDate();return y+'-'+(m<10?'0':'')+m+'-'+(a<10?'0':'')+a}
function dot(d){return d?fd(d).replace(/-/g,'.'):''}
function addD(d,n){return new Date(d.getTime()+n*DAY)}
function dim(y,m){return new Date(Date.UTC(y,m+1,0)).getUTCDate()}
/* 기산일 s부터 n개월 기간이 끝나는 날 (민법 160조) */
function endOf(s,n){const y=s.getUTCFullYear(),m=s.getUTCMonth()+n,d=s.getUTCDate();
  const ty=y+Math.floor(m/12),tm=((m%12)+12)%12;
  if(d<=dim(ty,tm))return addD(new Date(Date.UTC(ty,tm,d)),-1);
  return new Date(Date.UTC(ty,tm,dim(ty,tm)))}
/* n개월 기간을 마친 다음 날 = 연차유급휴가가 생기는 날 */
function after(s,n){return addD(endOf(s,n),1)}
function addMonths(d,n){const y=d.getUTCFullYear(),m=d.getUTCMonth()+n,a=d.getUTCDate(),ty=y+Math.floor(m/12),tm=((m%12)+12)%12;
  return new Date(Date.UTC(ty,tm,Math.min(a,dim(ty,tm))))}
/* 몇 해 근무했을 때 받는 연차유급휴가 (k = 마친 햇수, 1부터) */
function base15(o){return +o.base||15}
function annualDays(k,cap,base){base=base||15;cap=cap||25;return Math.min(cap,base+Math.floor(Math.max(0,k-1)/2))}
/* 재직 기간을 "1년 8개월 26일" 처럼 */
function span(s,e){if(!s||!e||e<s)return '';let y=0,m=0;
  while(after(s,(y+1)*12)<=addD(e,1))y++;
  while(after(s,y*12+m+1)<=addD(e,1))m++;
  const st=after(s,y*12+m),d=Math.round((addD(e,1)-st)/DAY);
  return (y?y+'년 ':'')+(m?m+'개월 ':'')+d+'일'}

/* 사용 종류: cut = 연차유급휴가에서 빼는가 */
const KINDS=[
  {k:'연차',days:1,cut:true},{k:'반차',days:0.5,cut:true},{k:'반반차',days:0.25,cut:true,off:true},
  {k:'하계휴가',days:1,cut:true},{k:'건강검진',days:1,cut:true},{k:'병가',days:1,cut:true},{k:'회사 지정 연차',days:1,cut:true},
  {k:'경조사-본인 결혼',days:5,cut:false},{k:'경조사-배우자 출산',days:20,cut:false},{k:'경조사-자녀 결혼',days:1,cut:false},
  {k:'경조사-배우자·본인 또는 부모 사망',days:5,cut:false},{k:'경조사-조부모·외조부모 사망',days:1,cut:false},
  {k:'경조사-자녀 및 그 배우자 사망',days:3,cut:false},{k:'경조사-형제·자매 사망',days:1,cut:false},
  {k:'특수건강검진',days:1,cut:false},{k:'업무상 재해 휴업',days:1,cut:false},{k:'대체휴무',days:1,cut:false},{k:'기타(빼지 않음)',days:1,cut:false},{k:'무급 휴가',days:1,cut:false,unpaid:true}];
/* 0.97 관리자 지시: 새로 고르는 구분은 이 넷만 (예전 기록의 다른 종류는 그대로 보임) */
const PICK=[['연차','연차유급휴가 (종일, 1일)'],['반차|오전','반차 (오전, 0.5일)'],['반차|오후','반차 (오후, 0.5일)'],['무급 휴가','무급 휴가 (1일, 연차유급휴가에서 빼지 않음 · 급여 없음)'],['회사 지정 연차','회사 지정 연차유급휴가 (택배 없는 날 등, 개별 동의서 함께 출력)']];
/* Ver 0.58 참고사항 (법정 휴가): 관리자가 [실시함]을 체크한 것만 사용 종류에 나옴. 모두 연차유급휴가에서 빼지 않음. att=연차유급휴가 계산 때 출근으로 봄 (60조 6항) */
const LEGAL=[
  {id:'birth',gov:'고용보험 출산전후휴가급여: 우선지원대상기업(중소기업)은 90일(다태아 120일) 모두 고용보험이 지급, 월 상한 220만 원 (2026.01.01 시작분부터, 2025년 210만 원). 회사는 앞 60일 동안 통상임금과 급여의 차액만 부담. 대기업은 앞 60일 회사, 뒤 30일 고용보험. 근로자가 고용24(고용센터)에 신청, 회사는 휴가 확인서 제출.',k:'출산전후휴가',days:90,pay:'앞 60일 유급 (다태아 75일)',law:'근로기준법 74조',att:1,m:'90일(다태아 120일). 출산 뒤 45일(다태아 60일) 이상. 우선지원대상기업은 고용보험이 90일분 지원, 회사는 앞 60일 차액만.'},
  {id:'spouse',gov:'고용보험 배우자 출산휴가급여: 우선지원대상기업은 20일 모두 고용보험이 지급, 20일 상한 1,684,210원 (2026년, 2025년 1,607,650원). 회사는 통상임금과의 차액만 부담. 대기업은 지원 없음 (회사 부담). 근로자가 고용24에 신청.',k:'경조사-배우자 출산',days:20,pay:'유급',law:'남녀고용평등법 18조의2',must:1,m:'20일. 출산일부터 120일 안에 3회까지 나눠 사용함. 경조사 휴가의 배우자 출산을 이 법정 휴가로 봄 (5일→20일).'},
  {id:'loss',gov:'고용보험 유산·사산휴가급여: 출산전후휴가급여와 같음. 우선지원대상기업은 휴가 기간 모두 고용보험 지급 (월 상한 220만 원), 회사는 앞 60일 차액만. 근로자가 고용24에 신청.',k:'유산·사산휴가',days:5,pay:'앞 60일 유급',law:'근로기준법 74조 3항',att:1,m:'임신 11주 이내 5일, 12~15주 10일, 16~21주 30일, 22~27주 60일, 28주 이상 90일 (유산·사산한 날부터).'},
  {id:'ivf',gov:'고용보험 난임치료휴가급여: 우선지원대상기업은 유급 2일분을 고용보험이 지급, 2일 상한 168,420원 (하루 84,210원, 2026년). 대기업은 지원 없음. 근로자가 고용24에 신청.',k:'난임치료휴가',days:1,pay:'연 6일 중 앞 2일 유급',law:'남녀고용평등법 18조의3',m:'1년에 6일. 본인이 난임 치료(인공수정·체외수정 등)를 받으면 남녀 모두.'},
  {id:'prenatal',gov:'지원 없음 (회사 부담, 임금 그대로 지급).',k:'임신 중 정기검진',days:1,pay:'유급 (임금 깎지 않음)',law:'근로기준법 74조의2',m:'임신 28주까지 4주에 1번, 29~36주 2주에 1번, 37주 이후 1주에 1번 정도.'},
  {id:'period',gov:'지원 없음 (무급이라 회사 부담도 없음).',k:'생리휴가',days:1,pay:'무급',law:'근로기준법 73조',m:'여성 근로자가 청구하면 월 1일.'},
  {id:'care',gov:'지원 없음 (무급).',k:'가족돌봄휴가',days:1,pay:'무급',law:'남녀고용평등법 22조의2',m:'1년에 10일. 가족의 질병·사고·노령·자녀 양육.'},
  {id:'parent',gov:'고용보험 육아휴직급여 (근로자에게): 통상임금 100%, 1~3개월 월 상한 250만 원, 4~6개월 200만 원, 7개월부터 160만 원, 하한 70만 원 (6+6 부모 함께 쓰면 더 많음). 회사에는 대체인력지원금 월 140만 원(30인 미만, 30인 이상 130만 원), 대체인력 없이 동료가 나눠 하면 업무분담지원금 월 40만 원(소규모 60만 원). 근로자는 고용24에, 회사 지원금은 회사가 고용24 기업서비스에 신청.',k:'육아휴직',days:1,pay:'무급 (고용보험 급여)',law:'남녀고용평등법 19조',att:1,m:'만 8세 이하·초등 2학년 이하 자녀 1명당 1년 (부모 각 3개월 이상 쓰면 1년 6개월).'},
  {id:'reserve',gov:'회사 지원 없음 (훈련 날 임금은 회사 부담, 동원훈련 보상비는 국가가 근로자에게 직접).',k:'예비군·민방위 훈련',days:1,pay:'휴무 처리, 임금 깎지 않음',law:'예비군법 10조, 민방위기본법 27조',m:'훈련 받은 날은 휴무. 연차유급휴가에서 빼지 않음.'},
  {id:'civic',gov:'지원 없음 (투표 시간 임금은 회사 부담).',k:'공민권 행사(투표 등)',days:0,pay:'필요한 시간을 줌',law:'근로기준법 10조',m:'선거 투표 등. 근로자가 청구하면 필요한 시간을 줌.'}];
LEGAL.forEach(L=>{if(!KINDS.find(x=>x.k===L.k))KINDS.push({k:L.k,days:L.days,cut:false,legal:L.id,att:L.att})});
KINDS.forEach(x=>{const L=LEGAL.find(l=>l.k===x.k);if(L){x.legal=L.id;if(L.must)x.must=1}});
/* Ver 0.59 종류 이름 보여 주기: 저장된 종류(연차, 회사 지정 연차)는 그대로 두고 화면에는 연차유급휴가로 */
function kLabel(k){return String(k||'').replace(/연차(?!유급)/g,'연차유급휴가')}
function kindOf(k){return KINDS.find(x=>x.k===k)||(/^무급/.test(k||'')?{k:k,days:1,cut:false,unpaid:true}:/^경조사|대체휴무|빼지 않음|특수건강검진|업무상 재해/.test(k||'')?{k:k,days:1,cut:false}:{k:k||'연차',days:1,cut:true})}

/* e: {hire, leave, noMonths:[1..11 개근 못 한 달], lowYears:{k:개근 달 수}, uses:[{d,kind,days,memo}]}
   opt: {today, cap, base} */
function calc(e,opt){opt=opt||{};const today=pd(opt.today)||(()=>{const n=new Date();return new Date(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate()))})();
  const s=pd(e.hire);if(!s)return {err:'입사일을 넣어 주세요'};
  const L=pd(e.leave);if(L&&L<s)return {err:'퇴사일이 입사일보다 빠릅니다'};
  const no=new Set((e.noMonths||[]).map(Number)),low=e.lowYears||{};
  const lastDay=L||null;
  const y1end=endOf(s,12); /* 최초 1년이 끝나는 날 */
  const G=[];
  /* 첫해 매달 */
  for(let i=1;i<=11;i++){const from=after(s,i-1),to=endOf(s,i),at=after(s,i);
    G.push({type:'월',n:i,label:i+'회차',from,to,at,days:no.has(i)?0:1,exp:y1end,why:no.has(i)?'이 달은 개근하지 못함':''})}
  /* 회계연도 기준 (opt.basis==='fy', 회계연도 시작 opt.fyM월 opt.fyD일, 기본 1월 1일)
     입사 다음 회계연도 시작일: 입사한 해 근무일수 비례 15일, 그 뒤 회계연도마다 15일 + 2년마다 1일 (한도) */
  if(opt.basis==='fy'){const fm=(+opt.fyM||1)-1,fdd=+opt.fyD||1;
    let F1=new Date(Date.UTC(s.getUTCFullYear(),fm,Math.min(fdd,dim(s.getUTCFullYear(),fm))));if(F1<=s)F1=addMonths(F1,12);
    const F0=addMonths(F1,-12),onStart=+F0===+s,P=Math.round((F1-s)/DAY),Y=Math.round((F1-F0)/DAY);
    for(let k=0;k<=60;k++){const at=addMonths(F1,12*k);if(lastDay&&at>lastDay)break;if(!lastDay&&at>addMonths(today,12*3))break;
      const full=onStart?k+1:k;let days,why;
      if(full===0){days=Math.round(base15(opt)*P/Y*100)/100;why='입사한 회계연도 근무 '+P+'일 ÷ '+Y+'일 × '+base15(opt)+'일 (비례)'}
      else{days=annualDays(full,opt.cap,opt.base);why=full>=3?'회계연도 근속 '+full+'년 → 가산 '+Math.floor((full-1)/2)+'일'+(days>=(opt.cap||25)?' (한도)':''):'회계연도 1년 근무';
        if(low[full]!=null&&low[full]!==''){days=Math.max(0,Math.min(12,+low[full]||0));why=full+'번째 회계연도 출근율 80% 미만 → 개근한 달 '+days+'개'}}
      const fy=at.getUTCFullYear()-(fm===0&&fdd===1?0:0);
      G.push({type:'년',n:k+1,label:(fm===0&&fdd===1?fy+'년':dot(at)+' 시작')+' 회계연도'+(full===0?' (비례)':''),from:k===0?s:addMonths(F1,12*(k-1)),to:addD(at,-1),at,days,exp:addD(addMonths(at,12),-1),why})}}
  /* 해마다 (최대 60해까지) */
  if(opt.basis!=='fy')for(let k=1;k<=60;k++){const at=after(s,12*k);if(lastDay&&at>lastDay)break;if(!lastDay&&at>addMonths(today,12*3))break;
    let days=annualDays(k,opt.cap,opt.base),why='';
    if(low[k]!=null&&low[k]!==''){days=Math.max(0,Math.min(12,+low[k]||0));why=k+'년째 출근율 80% 미만 → 개근한 달 '+days+'개'}
    else if(k>=3)why='최초 1년 넘는 근속 '+(k-1)+'년 → 가산 '+Math.floor((k-1)/2)+'일'+(days>=(opt.cap||25)?' (한도 '+(opt.cap||25)+'일)':'');
    G.push({type:'년',n:k,label:k+'년차 근무 마침',from:after(s,12*(k-1)),to:endOf(s,12*k),at,days,exp:endOf(s,12*(k+1)),why})}
  const until=lastDay&&lastDay<today?lastDay:today;
  G.forEach(g=>{g.ok=(!lastDay||g.at<=lastDay); /* 퇴사일(마지막 근무일)까지 근로관계가 이어져야 생김 */
    g.got=g.ok&&g.at<=today;g.soon=g.ok&&!g.got;g.left=g.got?g.days:0;g.usedHere=0;
    /* 사용 촉진 통보일 (61조) */
    if(g.type==='월'){g.p1=addMonths(addD(y1end,1),-3);g.p2=addD(addMonths(addD(y1end,1),-1),-1);g.w=10;if(g.at>g.p1){/* 0.114 61조②: 1차 통보 뒤에 생긴 나중 2일 = 1개월 전부터 5일 안 1차, 10일 전까지 2차 */g.p1=addMonths(addD(y1end,1),-1);g.p2=addD(y1end,-10);g.w=5}}else{g.p1=addMonths(addD(g.exp,1),-6);g.p2=addD(addMonths(addD(g.exp,1),-2),-1);g.w=10}});
  const st=pd(e.settled);G.forEach(g=>{g.settled=!!(st&&g.at<st&&g.ok)});
  const grants=G.filter(g=>g.ok&&g.days>0&&!g.settled);
  /* 사용 내역: 날짜 순, 먼저 사라질 연차유급휴가부터 */
  /* 0.274 줄마다 [연차유급휴가에서] 뺌·따로 셈·더함: u.cut(0·1)이 있으면 종류보다 먼저 따르고, u.add=1 이면 그 날짜에 연차유급휴가를 그 일수만큼 더함 (그때 쓰고 있는 연차유급휴가와 같은 날 사라짐) */
  const uses0=(e.uses||[]).map((u,i)=>Object.assign({i},u,{dd:pd(u.d),cut:u.add?false:(u.cut!=null?!!u.cut:kindOf(u.kind).cut),days:+u.days||0})).filter(u=>u.dd&&!(st&&u.dd<st)).sort((a,b)=>a.dd-b.dd||a.i-b.i);
  const uses=uses0.filter(u=>!u.add);
  uses0.filter(u=>u.add&&u.days>0).forEach(u=>{const b=G.filter(g=>g.ok&&g.type!=='더함'&&g.at<=u.dd&&g.exp>=u.dd).sort((a,c)=>c.exp-a.exp)[0];
    const g={type:'더함',add:1,label:'더함 '+dot(u.dd),at:u.dd,from:u.dd,to:u.dd,days:u.days,exp:b?b.exp:addD(addMonths(u.dd,12),-1),ok:true,got:u.dd<=today,soon:u.dd>today,settled:false,usedHere:0,why:'연차유급휴가에 더함'+(u.memo?' · '+u.memo:''),p1:null,p2:null};
    g.left=g.got?g.days:0;G.push(g);grants.push(g)});
  let ahead=0;const cutUses=[];let other=0;const otherBy={};
  const ev=[];grants.forEach(g=>{if(g.got)ev.push({t:g.at,g})});uses.forEach(u=>ev.push({t:u.dd,u}));
  ev.sort((a,b)=>a.t-b.t||(a.g?-1:1));
  ev.forEach(x=>{if(x.g){if(ahead>0){const t=Math.min(ahead,x.g.left);x.g.left-=t;x.g.usedHere+=t;ahead-=t}return}
    const u=x.u;if(!u.cut){other+=u.days;otherBy[u.kind]=(otherBy[u.kind]||0)+u.days;return}
    let need=u.days;u.from=[];
    grants.filter(g=>g.got&&g.at<=u.dd&&g.exp>=u.dd&&g.left>0).sort((a,b)=>a.exp-b.exp||a.at-b.at).forEach(g=>{if(need<=0)return;const t=Math.min(need,g.left);g.left-=t;g.usedHere+=t;need-=t;(g.ul=g.ul||[]).push([u.dd,t,u.am||'']);u.from.push(g.label+' '+t)});
    if(need>0){ahead+=need;u.from.push('앞당겨 사용함 '+need)}cutUses.push(u)});
  const sum=a=>Math.round(a.reduce((p,c)=>p+c,0)*100)/100;
  const got=sum(grants.filter(g=>g.got).map(g=>g.days));
  const soonG=grants.filter(g=>g.soon);
  const used=sum(cutUses.map(u=>u.days));
  /* 남은 연차유급휴가: 오늘(퇴사자는 퇴사일) 기준 아직 사라지지 않은 것 / 이미 사라진 것 */
  let live=0,gone=0;grants.filter(g=>g.got).forEach(g=>{if(g.exp<until&&!(lastDay&&g.exp>=lastDay))gone+=g.left;else live+=g.left});
  const next=soonG[0]||null;
  const r={hire:s,leave:L,today,until,y1end,span:span(s,lastDay||today),
    grants:G,uses,cutUses,
    got,used,remain:Math.round((got-used)*100)/100,live:Math.round((live-ahead)*100)/100,gone:Math.round(gone*100)/100,ahead:Math.round(ahead*100)/100,
    other,otherBy,next,soonTotal:sum(soonG.slice(0,12).map(g=>g.days)),
    year:L?null:(()=>{let k=0;while(after(s,12*(k+1))<=today)k++;return k})()};
  /* 퇴사 정산: 퇴사일까지 남은(사라지지 않은) 연차유급휴가 = 수당 대상 */
  if(L){r.pay=r.live;}
  /* Ver 0.19 한 해 쓰고 마무리: 지금(퇴사자는 퇴사일) 사용할 수 있는 기한 안의 연차유급휴가만 "올해"로 셈. 기한이 지나면 사라짐(이월 없음) */
  const curG=grants.filter(g=>g.got&&g.at<=until&&g.exp>=until&&!(lastDay&&g.exp<lastDay));
  r.cur=curG;r.curGot=sum(curG.map(g=>g.days));r.curUsed=sum(curG.map(g=>g.usedHere));
  r.curEnd=curG.length?curG.reduce((m,g)=>g.exp>m?g.exp:m,curG[0].exp):null;
  r.promo=curG.filter(g=>g.days>0).map(g=>({label:g.label,type:g.type,exp:g.exp,p1:g.p1,p2:g.p2,w:g.w||10,left:Math.round(g.left*100)/100,got:g.days,used:Math.round(g.usedHere*100)/100,dl:(g.ul||[]).map(z=>[ymd(z[0]),z[1],z[2]]),
    st:until>g.exp?'끝':until>=g.p2?'2차':until>=g.p1?'1차':'전'}));
  if(opt.daily){r.dailyWage=+opt.daily;r.money=Math.round((L?r.pay:r.gone)*opt.daily)}
  return r}
/* 통상임금 월급 → 1일 통상임금 (주 40시간, 월 209시간 × 8시간) */
/* Ver 0.431 월 통상임금 (새로고침 근로계약서 식, 노무사 감수): 기본급 + 직책수당 + 식대 + 자가운전보조금 + 피복비.
   연장근로수당(고정이어도)·출산보육수당(자녀 있는 직원만)은 넣지 않음 */
/* Ver 0.432 약정 연장근로 할증 시간 검사. 계약서 근무 시간(출근~퇴근 − 휴게)으로 셈. 통상시급이 계약서에 없으면 ordMo ÷ 월 시간, 그래도 없으면 금액은 적지 않음.
   휴게시간을 계약서에서 못 읽으면(brk null) 단정하지 않고 확인하라고 알림 */
function otItem(pay,wk,brk){if(!pay||!wk||wk.s==null||wk.e==null)return null;const nb=brk==null;const day=Math.round((wk.e-wk.s-(brk||0))/60*100)/100;if(day<=8)return null;
  const needH=Math.round((day-8)*wk.d*365/7/12*1.5*10)/10;const won=n=>Math.round(n).toLocaleString('ko-KR')+'원';const hr=+pay.hourly||(ordMo(pay)&&Math.round(ordMo(pay)/(+pay.hrs||209)))||0;
  const how='계약서 근무 시간 하루 '+day+'시간'+(nb?' (휴게시간을 계약서에서 읽지 못해 빼지 않음)':'')+' × 주 '+wk.d+'일로 셈하면 '+needH+'시간';
  if(pay.ot&&!pay.otH)return null;
  if(pay.otH&&pay.otH+0.05>=needH)return null;
  if(!pay.ot)return {k:'oth',lv:nb?'warn':'bad',t:'하루 '+day+'시간 근무인데 연장근로수당이 계약서에 없음'+(nb?' (휴게시간을 계약서에서 읽지 못해 빼지 않고 셈 · 휴게시간을 확인하세요)':''),fix:'약정 연장근로수당 '+needH+'시간 × 통상시급'+(hr?' '+won(hr)+' = '+won(needH*hr):'')+' 넣기'};
  return {k:'oth',lv:nb?'warn':'bad',t:'약정 연장근로 할증 '+pay.otH+'시간이 모자람: '+how+(nb?' · 계약서의 휴게시간(점심 1시간 등)을 확인하세요. 1시간을 빼면 '+Math.round(Math.max(0,day-1-8)*wk.d*365/7/12*1.5*10)/10+'시간':''),
    fix:nb?'휴게시간이 계약서에 있으면 이 알림은 맞지 않으니 알고 있음에 체크':'약정 연장근로수당을 '+needH+'시간 × 통상시급'+(hr?' '+won(hr)+' = '+won(needH*hr):'')+'으로 올리기'}}
function ordMo(P){P=P||{};return (+P.base||0)+(+P.pos||0)+(+P.meal||0)+(+P.car||0)+(+P.cloth||0)}
function dailyFromMonthly(m,h){h=h||209;return Math.round((+m||0)/h*8)}
/* Ver 0.23 연차유급휴가 규칙: 공휴일(대체공휴일·임시공휴일 포함)과 연휴 뒤 첫 영업일 */
const HOL={/* 0.230 2023~2025도 (옛 기록의 휴일 뒤 첫 영업일 표시용) */'2023-01-01':'새해','2023-01-21':'설','2023-01-22':'설','2023-01-23':'설','2023-01-24':'대체공휴일','2023-03-01':'3·1절','2023-05-01':'근로자의 날','2023-05-05':'어린이날','2023-05-27':'부처님오신날','2023-05-29':'대체공휴일','2023-06-06':'현충일','2023-08-15':'광복절','2023-09-28':'추석','2023-09-29':'추석','2023-09-30':'추석','2023-10-02':'임시공휴일','2023-10-03':'개천절','2023-10-09':'한글날','2023-12-25':'성탄절','2024-01-01':'새해','2024-02-09':'설','2024-02-10':'설','2024-02-11':'설','2024-02-12':'대체공휴일','2024-03-01':'3·1절','2024-04-10':'국회의원 선거','2024-05-01':'근로자의 날','2024-05-05':'어린이날','2024-05-06':'대체공휴일','2024-05-15':'부처님오신날','2024-06-06':'현충일','2024-08-15':'광복절','2024-09-16':'추석','2024-09-17':'추석','2024-09-18':'추석','2024-10-01':'국군의 날 (임시공휴일)','2024-10-03':'개천절','2024-10-09':'한글날','2024-12-25':'성탄절','2025-01-01':'새해','2025-01-27':'임시공휴일','2025-01-28':'설','2025-01-29':'설','2025-01-30':'설','2025-03-01':'3·1절','2025-03-03':'대체공휴일','2025-05-01':'근로자의 날','2025-05-05':'어린이날·부처님오신날','2025-05-06':'대체공휴일','2025-06-03':'대통령 선거','2025-06-06':'현충일','2025-08-15':'광복절','2025-10-03':'개천절','2025-10-05':'추석','2025-10-06':'추석','2025-10-07':'추석','2025-10-08':'대체공휴일','2025-10-09':'한글날','2025-12-25':'성탄절','2026-01-01':'새해','2026-02-16':'설','2026-02-17':'설','2026-02-18':'설','2026-03-01':'3·1절','2026-03-02':'대체공휴일','2026-05-01':'노동절','2026-05-05':'어린이날','2026-05-24':'부처님오신날','2026-05-25':'대체공휴일','2026-06-03':'지방선거','2026-06-06':'현충일','2026-07-17':'제헌절','2026-08-15':'광복절','2026-08-17':'대체공휴일','2026-09-24':'추석','2026-09-25':'추석','2026-09-26':'추석','2026-10-03':'개천절','2026-10-05':'대체공휴일','2026-10-09':'한글날','2026-12-25':'성탄절',
 '2027-01-01':'새해','2027-02-06':'설','2027-02-07':'설','2027-02-08':'설','2027-02-09':'대체공휴일','2027-03-01':'3·1절','2027-05-01':'노동절','2027-05-03':'대체공휴일','2027-05-05':'어린이날','2027-05-13':'부처님오신날','2027-06-06':'현충일','2027-07-17':'제헌절','2027-07-19':'대체공휴일','2027-08-15':'광복절','2027-08-16':'대체공휴일','2027-09-14':'추석','2027-09-15':'추석','2027-09-16':'추석','2027-10-03':'개천절','2027-10-04':'대체공휴일','2027-10-09':'한글날','2027-10-11':'대체공휴일','2027-12-25':'성탄절','2027-12-27':'대체공휴일'};
function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function addDay(s,n){const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)}
/* 쉬는 날인가 (토·일·공휴일·회사가 더한 쉬는 날). 회사가 뺀 날(일하는 날)은 쉬는 날이 아님 */
function isOff(s,R){R=R||{};if((R.work||[]).includes(s))return false;const w=pd(s).getDay();return w===0||w===6||!!HOL[s]||(R.off||[]).includes(s)}
function holName(s,R){return HOL[s]||((R&&R.off||[]).includes(s)?'회사 쉬는 날':'')}
/* 연휴(쉬는 날이 run일 이상 이어짐) 바로 뒤 첫 영업일이면 그 연휴 [시작,끝] 을 돌려줌 */
function afterBreak(s,R){R=R||{};const run=R.run||3;if(isOff(s,R))return null;let n=0,d=addDay(s,-1),hol=false;while(isOff(d,R)&&n<30){if(HOL[d]||(R.off||[]).includes(d))hol=true;n++;d=addDay(d,-1)}
  if(n>=run&&(hol||R.wk))return {from:addDay(s,-n),to:addDay(s,-1),n};if(R.wk&&n>=2)return {from:addDay(s,-n),to:addDay(s,-1),n};return null}
/* 0.315 대표님 지시: 달력에서 하나씩 눌러 고른 날(떨어진 날 포함). q.ds = 'YYMMDD,YYMMDD' 또는 배열 */
function dsList(q){const v=q&&q.ds;if(!v)return null;const a=(Array.isArray(v)?v:String(v).split(',')).map(x=>String(x).trim()).map(x=>/^\d{6}$/.test(x)?'20'+x.slice(0,2)+'-'+x.slice(2,4)+'-'+x.slice(4):/^\d{4}-\d{2}-\d{2}$/.test(x)?x:'').filter(Boolean);return a.length?[...new Set(a)].sort():null}
function dsTxt(L){let py='';return (L||[]).map(d=>{const y=d.slice(0,4),t=(y!==py?y+'.':'')+d.slice(5,7)+'.'+d.slice(8,10);py=y;return t}).join(', ')}
function dsBlocks(L,R){const B=[];(L||[]).forEach(d=>{const b=B[B.length-1];if(b&&workList(addDay(b[b.length-1],1),d,R).length===1)b.push(d);else B.push([d])});return B}
/* 0.326 대표님 지시: 한 신청서 안에서 날마다 종류가 다를 수 있음. q.dk = q.ds 순서대로 종류 값 ('연차'·'반차|오전'·'반차|오후'·'무급 휴가'·'회사 지정 연차' …) */
function dkUnit(v){const k=String(v||'').split('|')[0];return k==='반차'?0.5:k==='반반차'?0.25:1}
function dkList(q){const v=q&&q.dk;if(!v||!q.ds)return null;const raw=(Array.isArray(q.ds)?q.ds:String(q.ds).split(',')).map(x=>String(x).trim()),K=Array.isArray(v)?v:String(v).split(','),M={};
  raw.forEach((x,i)=>{const d=/^\d{6}$/.test(x)?'20'+x.slice(0,2)+'-'+x.slice(2,4)+'-'+x.slice(4):/^\d{4}-\d{2}-\d{2}$/.test(x)?x:'';if(d&&K[i])M[d]=String(K[i])});
  const L=Object.keys(M).sort();if(!L.length)return null;return L.map(d=>{const w=M[d],k=w.split('|')[0],am=w.split('|')[1]||'';return {d,v:w,k,am,days:dkUnit(w)}})}
function dkShort(x){return x.k==='연차'?'종일':x.k==='반차'?(x.am?x.am+' 반차':'반차'):x.k==='무급 휴가'?'무급':x.k==='회사 지정 연차'?'회사 지정':kLabel(x.k)+(x.am?' '+x.am:'')}
function dkTxt(L){let py='';return (L||[]).map(x=>{const y=x.d.slice(0,4),t=(y!==py?y+'.':'')+x.d.slice(5,7)+'.'+x.d.slice(8,10);py=y;return t+' '+dkShort(x)}).join(', ')}
function dkSum(L){let cut=0;const c={},o=[],r=n=>Math.round(n*100)/100;(L||[]).forEach(x=>{if(kindOf(x.k).cut)cut+=x.days;else c[x.k]=(c[x.k]||0)+x.days});if(cut)o.push('연차유급휴가 '+r(cut)+'일');Object.keys(c).forEach(k=>o.push(kLabel(k)+' '+r(c[k])+'일'));return o.join(', ')}
function dkKinds(L){const o=[];(L||[]).forEach(x=>{const t=dkShort(x);if(!o.includes(t))o.push(t)});return o.join('·')}
/* 0.319 대표님 지시: 직원 화면에서 뺀 설명·규칙과 대표님이 이 앱을 만들며 정한 연차유급휴가 규칙을 한곳에 모은 '연차유급휴가 규정집' (직원 화면·관리자 화면 같은 글) */
/* 0.355 대표님 지시: [＋ 규칙 더하기]로 관리자가 직접 더하는 규칙 (넘으면 관리자 허가)
   t:'wd' 요일 w(2~5)는 1년에 n번까지 / t:'rng' 해마다 f~to(MM-DD) 기간은 허가 / t:'mo' 한 달에 n일까지 */
const WDN='일월화수목금토';
function cxMd(m){const x=String(m||'').split('-');return (+x[0])+'월 '+(+x[1])+'일'}
function cxTxt(x){if(!x)return '';const w=x.why?' ('+x.why+')':'';
  if(x.t==='wd')return WDN[x.w]+'요일은 1년에 '+x.n+'번까지 본인이 정해 쉽니다. 그보다 많으면 관리자 허가가 필요합니다'+w;
  if(x.t==='rng')return '해마다 '+cxMd(x.f)+' ~ '+cxMd(x.to)+w+'에는 관리자 허가가 필요합니다';
  if(x.t==='mo')return '한 달에 '+x.n+'일까지 본인이 정해 쉽니다. 그보다 많으면 관리자 허가가 필요합니다'+w;return ''}
function cxIn(x,d){const md=String(d).slice(5);return x.f<=x.to?(md>=x.f&&md<=x.to):(md>=x.f||md<=x.to)}
/* L: 새로 넣을 날 (문자열 또는 {d,v}), prior: 이미 쓴·신청한 날 [{d,v}] → {날짜:[까닭…]} */
function cxRun(cx,L,prior){const out={},add=(d,m)=>(out[d]=out[d]||[]).push(m),dt=d=>String(d).replace(/-/g,'.');
  const N=(L||[]).map(x=>typeof x==='string'?{d:x,v:1}:{d:x.d,v:x.v==null?1:+x.v}),P=(prior||[]).filter(p=>p&&p.d&&!N.some(n=>n.d===p.d));
  (cx||[]).forEach(x=>{if(!x||!x.t)return;
    if(x.t==='rng'){N.forEach(n=>{if(cxIn(x,n.d))add(n.d,cxMd(x.f)+' ~ '+cxMd(x.to)+(x.why?' ('+x.why+')':'')+' 기간이라 관리자 허가가 필요합니다')});return}
    if(x.t==='wd'){const w=+x.w,n=+x.n||0,C={},S={};[...new Set(P.map(p=>p.d))].sort().forEach(d=>{if(pd(d).getDay()===w){const y=d.slice(0,4);C[y]=(C[y]||0)+1;(S[y]=S[y]||[]).push(d)}});
      N.forEach(o=>{if(pd(o.d).getDay()!==w)return;const y=o.d.slice(0,4);if((C[y]||0)<n){C[y]=(C[y]||0)+1;(S[y]=S[y]||[]).push(o.d)}else add(o.d,WDN[w]+'요일은 1년에 '+n+'번만 쉴 수 있는데 '+((S[y]||[]).length?(S[y].map(dt).join(', ')+'에 이미 썼습니다'):y+'년에는 쓸 수 없습니다')+(x.why?' ('+x.why+')':''))});return}
    if(x.t==='mo'){const n=+x.n||0,M={};P.forEach(p=>{const k=p.d.slice(0,7);M[k]=(M[k]||0)+(+p.v||0)});
      N.forEach(o=>{const k=o.d.slice(0,7),now=(M[k]||0)+o.v;if(now>n+1e-9)add(o.d,k.slice(0,4)+'년 '+(+k.slice(5))+'월은 한 달에 '+n+'일까지인데 이 날을 넣으면 '+now+'일이 됩니다'+(x.why?' ('+x.why+')':''));M[k]=now});}});
  return out}
function ruleBook(o){o=o||{};const once=o.once==null?1:+o.once,run=+o.run||2;
  /* Ver 0.380·0.381 (대표님 지시) 규정집을 관리자용·직원용으로 나눔: 줄마다 [관리자만 보기] 체크 하나. 체크 = 관리자만, 풀면 직원에게도 보임. 관리자는 늘 전부 봄.
     o.vis = {줄번호:'a'(관리자만)|'as'(모두)}. 수당·촉진 결과 줄은 처음에 관리자만. o.who 'a' = 관리자 화면, 's' = 직원 화면(기본). o.edit = 체크 단추 보임 */
  const who=o.who==='a'?'a':'s',V=o.vis||{},DEF={'7.5':'a','7.6':'a','7.7':'a','7.8':'a','7.9':'a','8.1':'a','11.1':'a','11.2':'a','11.3':'a','11.4':'a','11.5':'a','12.1':'a','12.2':'a','12.3':'a','12.4':'a','12.5':'a','12.6':'a','13.1':'a','13.2':'a','13.3':'a','13.4':'a','13.5':'a','13.6':'a','13.7':'a','13.8':'a'};let sn=0;
  const ao=id=>(V[id]!=null?String(V[id]):(DEF[id]||'as'))==='a';
  /* Ver 0.383 (대표님 지시) 줄마다 [적용] 체크: 끄면 직원에게는 안 보이고 관리자 화면에는 흐리게 '적용 안 함'. 규정집 글에만 쓰이며 계산은 바꾸지 않음.
     CAL = 지금 프로그램이 이미 그렇게 계산하는 줄 (태그 '프로그램 계산과 같음'), 나머지는 '글로만' */
  const AP=o.app||{},DEFA={'11.3':0,'11.4':0,'11.5':0},CAL={'7.6':1,'7.7':1,'7.8':1,'11.1':1,'11.3':1};
  const on=id=>AP[id]!=null?!!+AP[id]:(DEFA[id]!=null?!!DEFA[id]:true);
  const S=(t,L)=>{sn++;const n=sn;const it=L.map((x,i)=>({id:n+'.'+(i+1),x})).filter(z=>who==='a'||(!ao(z.id)&&on(z.id)));if(o.lines)it.forEach(z=>o.lines.push({id:z.id,x:z.x,ap:on(z.id),a:ao(z.id),t}));if(!it.length)return '';
    const t2=who==='s'&&n===7&&!it.some(z=>/수당/.test(z.x))?t.replace('과 남은 연차유급휴가 수당',''):t;
    return '<h3 style="margin:14px 0 6px;font-size:17px;color:#7a4a12">'+t2+'</h3><ul style="margin:0;padding-left:18px">'+it.map(z=>{const a=ao(z.id);const ap=on(z.id);return '<li style="margin:4px 0'+(who==='a'&&a?';background:#eef4ff;border-radius:4px':'')+(who==='a'&&!ap?';opacity:.55':'')+'">'+(o.edit?'<label class="noprint" style="display:inline-flex;gap:3px;align-items:center;margin-right:4px;font-size:12px;white-space:nowrap;background:'+(ap?'#2e7d32':'#eee')+';color:'+(ap?'#fff':'#444')+';border-radius:5px;padding:0 5px;vertical-align:middle" data-tip="체크하면 이 규칙을 적용합니다. 끄면 직원에게 보이지 않고, 관리자 화면에 흐리게 남습니다.&#10;규정집 글에만 쓰입니다. 프로그램 계산은 바뀌지 않습니다."><input type="checkbox" data-rba="'+z.id+'"'+(ap?' checked':'')+'>적용</label>':'')+(o.edit?'<label class="noprint" style="display:inline-flex;gap:3px;align-items:center;margin-right:6px;font-size:12px;white-space:nowrap;background:'+(a?'#2b5fa8':'#eee')+';color:'+(a?'#fff':'#444')+';border-radius:5px;padding:0 5px;vertical-align:middle" data-tip="체크: 이 줄은 관리자만 봅니다.&#10;풀기: 직원 신청서의 규정집에도 나옵니다 ([적용]이 켜져 있을 때).&#10;바꾸면 직원 화면에도 저절로 바뀌고, 고친 기록에 남아 ◀ 뒤로 되돌리기로 되돌릴 수 있습니다."><input type="checkbox" data-rbv="'+z.id+'"'+(a?' checked':'')+'>관리자만 보기</label>':(who==='a'&&a?'<span class="tag" style="background:#2b5fa8;color:#fff;font-size:11px" data-tip="이 줄은 관리자만 봅니다. 직원 신청서의 규정집에는 나오지 않습니다.">관리자만</span> ':''))+(who==='a'?'<span style="font-size:11px;border-radius:4px;padding:0 4px;margin-right:4px;background:'+(CAL[z.id]?'#fff3cd':'#f2f2f2')+';color:#555" data-tip="'+(CAL[z.id]?'프로그램 계산과 같음: 프로그램이 이미 이 줄대로 계산합니다.&#10;[적용]을 꺼도 계산은 그대로이고, 직원 규정집에서 글만 빠집니다.':'글로만: 안내하는 글입니다. 이 줄은 프로그램 계산에 쓰이지 않습니다.&#10;[적용]을 끄면 직원 규정집에서 빠지고 관리자 화면에 흐리게 남습니다.')+'">'+(CAL[z.id]?'프로그램 계산과 같음':'글로만')+'</span>'+(!ap?'<span style="font-size:11px;color:#c0392b;margin-right:4px" data-tip="[적용]을 끈 줄입니다. 직원에게 보이지 않고 여기에만 흐리게 남습니다. 다시 체크하면 적용됩니다.">적용 안 함</span>':''):'')+z.x+(who==='a'&&typeof o.law==='function'?o.law(z.x,z.id,on(z.id)):'')+'</li>'}).join('')+'</ul>'};
  return '<div class="rbook" style="font-size:15px;line-height:1.65;color:#222">'+
  S('1. 연차유급휴가가 생기는 날',['입사 1년 미만은 한 달 개근할 때마다 1일씩 생깁니다 (모두 11일까지). 수습 기간도 들어갑니다.','회사는 회계연도(1월 1일부터 12월 31일)로 관리합니다. 입사한 첫해는 1년을 다 채우지 못했으니, 다음 해 1월 1일에 입사한 해에 남아 있던 날만큼 생깁니다: 15 × (입사일부터 그 해 12월 31일까지 남아 있던 날수, 토·일·공휴일 포함) ÷ 365.','예: 2026년 5월 26일 입사 (날짜 하나가 1일)','2026년: 7일 생김 — 6월 26일 + 7월 26일 + 8월 26일 + 9월 26일 + 10월 26일 + 11월 26일 + 12월 26일 = 7일','2027년: 13.04일 생김 — ① 1월 26일 + 2월 26일 + 3월 26일 + 4월 26일 = 4일 (매달 1일씩 생기는 날은 2026년 7일 + 2027년 4일 = 11일까지) ② 2026년에 남아 있던 220일만큼 (5월 26일~12월 31일): 15 × 220 ÷ 365 = 9.04일 (1월 1일에 생김) → ① 4일 + ② 9.04일 = 13.04일','220일 = 2026년 5월 26일부터 12월 31일까지: 5월 6 + 6월 30 + 7월 31 + 8월 31 + 9월 30 + 10월 31 + 11월 30 + 12월 31 = 220일','2028년: 15일 생김 — 1월 1일에 한꺼번에 15일 (1년 동안 80% 이상 출근한 경우). 그 뒤 2년마다 1일씩 늘어 최대 25일까지 생깁니다 (이 예에서는 2030년부터 16일).','퇴사할 때는 입사일로도 세어 보고 직원에게 더 많은 쪽으로 정산합니다.'])+
  S('2. 신청하는 법',['미리 협의하고, 쉬는 날보다 5일 전까지 신청합니다.','달력에서 쉬는 날을 하나씩 누릅니다. 다시 누르면 빠지고, 떨어진 날도 함께 고를 수 있습니다.','달력 위 종류 단추(종일, 오전 반차, 오후 반차, 무급, 회사 지정)를 먼저 누르고 날을 누르면 그 종류로 골라집니다. 종류를 바꿔 가며 날마다 섞어 고를 수 있고, 종류 단추를 눌러도 이미 고른 날은 바뀌지 않습니다.','고른 날을 다른 종류로 바꾸려면 그 종류 단추를 누른 뒤 그날을 다시 누릅니다. 같은 종류로 다시 누르면 빠집니다.','[💾 저장하기]를 누른 뒤, 평상시에는 [출력해서 직접 서명하기]로 출력해 직접 서명한 뒤 관리자에게 제출해야 합니다. 다만 특별한 이슈가 있으면 [관리자에게 바로 보내기](또는 카카오톡·문자·플로우)로 바로 보낼 수 있습니다.','관리자가 승인하거나 반려하면 답장이 오고, 승인한 날은 달력에 쓴 날로 바뀝니다.','반차 시각','08시 출근 직원 · 오전 반차: 13:00 출근','08시 출근 직원 · 오후 반차: 밥 안 먹고 가면 13:00 퇴근, 먹고 가면 13:30 퇴근','09시 출근 직원 · 오전 반차: 13:30 출근','09시 출근 직원 · 오후 반차: 밥 안 먹고 가면 13:30 퇴근, 먹고 가면 14:00 퇴근','오전 반차 날과 밥 안 먹고 가는 날의 시각에는 일하는 도중 쉬는 시간 30분이 들어 있습니다 (근로기준법 54조).'])+
  S('3. 달력 보는 법',['파랑은 쓴 날, 주황은 고른 날입니다.','노란 칸은 쓴 월요일입니다 (1년에 '+once+'번 본인이 정해 쉬는 월요일). 출력한 신청서에도 월요일은 노란 칸입니다.','오전 반차는 파란 칸에 흰 글씨로 오전반차, 오후 반차는 황토색 칸에 흰 글씨로 오후반차라고 나옵니다. 고른 반차는 주황 테두리입니다. 출력한 신청서도 같은 색입니다.','점선은 보낸 신청(답을 기다리는 중)입니다.','달력에는 내 날만 보입니다. 날을 누르면 골라지면서 그날 쉬는 다른 사람 이름이 잠깐 나옵니다.','짝이 이미 고른 날은 누르면 칸이 깜빡이고 골라지지 않습니다 (관리자 허가가 필요한 날).','회색 칸은 토요일·일요일·공휴일·회사 쉬는 날이라 고를 수 없습니다.'])+
  S('4. 관리자 허가가 필요한 날',['월요일은 1년에 '+once+'번까지 본인이 정해 쉽니다. 그보다 많으면 관리자 허가가 필요합니다.',(run>=2?'연휴(공휴일이 끼어 '+run+'일 이상 이어 쉼) 뒤 첫 영업일은 관리자 허가가 필요합니다. 공휴일 하루만 쉰 다음 날은 막지 않습니다.':'공휴일 다음 첫 영업일은 관리자 허가가 필요합니다.'),'다만 그 첫 영업일이 월요일이고 그해 월요일이 남아 있으면 월요일 규칙대로 쉴 수 있습니다 (그해 월요일을 그날로 씀).',...(o.cx||[]).map(cxTxt).filter(Boolean),'짝(서로 대신 일하는 사람)을 지은 사람끼리는 같은 날 한 명만 쉽니다. 짝이 없으면 같은 부서 사람이 쉬어도 막지 않습니다.','관리자 허가는 자동 거절이 아닙니다. 사업 운영에 막대한 지장이 있을 때만 날짜를 바꾸고, 까닭을 적어 알립니다 (근로기준법 60조 5항).'])+
  S('5. 반차',['반차는 0.5일이며 오전 반차와 오후 반차가 있습니다.','4시간 이상 이어 일하면 근무 중 30분을 쉽니다 (근로기준법 54조).','반반차(2시간)와 시간 단위 연차유급휴가(시간차)는 쓰지 않습니다.','반차 날의 출근·퇴근·휴게 시각은 2번(신청하는 법)에 있습니다.'])+
  S('6. 회사 지정 연차유급휴가',['택배 없는 날처럼 회사 사정으로 정한 날을 연차유급휴가로 쓸 수 있습니다 (근로자대표와 서면 합의).'])+
  S('7. 사용촉진과 남은 연차유급휴가 수당',['회사는 근로기준법 61조에 따라 직원마다 사용촉진 1차와 2차를 합니다.','1차: 사용 기간이 끝나기 6개월 전을 기준으로 10일 안에, 남은 날을 알리고 쓸 날을 정해 달라고 서면으로 알립니다.','2차: 10일 안에 쓸 날을 정하지 않으면, 끝나기 2개월 전까지 회사가 쓸 날을 정해 서면으로 알립니다.','입사 1년 미만은 1차가 3개월 전 기준 10일 안, 2차가 1개월 전까지입니다.','다만 회사 방침으로, 사용 기한까지 쓰지 못하고 남은 연차유급휴가는 연말에 정산해 수당으로 줍니다. 수당은 통상시급 × 8시간 × 남은 일수입니다.','수당의 통상시급은 그 연차유급휴가를 쓸 수 있는 마지막 달의 급여로 셉니다. 회계연도 기준이면 12월 급여입니다. 그 해 중간(예: 11월)에 급여가 오르면 그 해에 남은 날 모두를 오른 금액으로 셉니다 (나누거나 평균 내지 않음). 급여가 그대로이면 그 금액, 근로자의 동의 등으로 유효하게 내리면 남은 날 모두를 내린 금액으로 셉니다.','다만 다음 해 1월에 오른 급여는 그 전해 12월 31일에 끝난 연차유급휴가에 쓰지 않습니다. 해 중간에 퇴사하면 퇴사할 때의 급여로 셉니다.','입사 1년 미만의 월 단위 연차유급휴가처럼 사용 기한이 12월 31일이 아닌 것은 그 기한이 끝나는 달의 급여로 셉니다.','촉진 통보와 서명은 나중에 다툼이 생길 때를 대비한 기록입니다.'])+
  S('8. 퇴사할 때',['쓰지 못한 연차유급휴가는 수당으로 정산합니다 (입사일 기준과 회계연도 기준 가운데 유리한 쪽).','생긴 날보다 넘게 쓴 연차유급휴가는 정산 동의서에 따라 처리합니다.'])+
  S('9. 본인 주소와 비밀번호',['신청서는 관리자가 보낸 본인 전용 주소로만 엽니다. 다른 직원 기록은 보이지 않습니다.','비밀번호는 4자 이상이며 영문·숫자·특수기호를 쓸 수 있습니다. 영문 대문자와 소문자는 다르게 봅니다. [👁 보기]로 넣은 글자를 확인할 수 있습니다.','주소가 다른 사람에게 넘어갔으면 관리자에게 알려 새 주소를 받습니다. 옛 주소는 막힙니다.'])+
  S('10. 출력',['폰에서는 인쇄 화면 맨 위 [프린터 선택]에서 [모든 프린터]를 눌러 주변 와이파이·네트워크 프린터를 고릅니다. 아이폰은 에어프린트 프린터를 고릅니다.','컴퓨터에서는 바로 인쇄 창이 떠서 프린터를 고르면 됩니다.','카카오톡 안에서 열었으면 [인터넷 앱으로 열기]를 눌러 크롬·삼성 인터넷·사파리에서 인쇄합니다.'])+
  S('11. 수당 계산 기준과 아직 정하지 않은 것 (2026.12.28 관리자 답변)',['급여가 해 중간에 바뀌면, 남은 연차유급휴가 수당은 사용 기한이 끝나는 달의 급여로 남은 날 모두를 계산합니다 (나누거나 평균 내지 않음). 회계연도 기준이면 12월 급여입니다. 예: 1~10월 300만원, 11월부터 400만원이면 남은 날 모두 400만원 기준. 반대로 근로자의 동의 등으로 유효하게 내려 1~10월 400만원, 11월부터 300만원이면 남은 날 모두 300만원 기준 (그대로이면 그 금액).','반차 색: 오전 반차는 칸 위 절반이 파랑에 흰 글씨 "오전반차", 아래 절반에 날짜. 오후 반차는 위 절반에 날짜, 아래 절반이 황토색에 흰 글씨 "오후반차". 월요일에 쓴 날은 날짜 부분이 노란 칸. 달력과 출력한 신청서가 같습니다.','(아직 정하지 않음) 사용 기한이 끝나는 달 중간(예: 12월 15일)에 급여가 오를 때 어느 금액으로 볼지. 지금 프로그램은 기한 마지막 날 받던 급여로 셉니다.','(아직 정하지 않음) 회사 정식 내규의 수당 문구를 바꿀지. 노무사와 확인한 뒤 정합니다.','(아직 정하지 않음) 시간 단위 연차유급휴가. 근로기준법 개정으로 2027년 6월쯤 시행될 것으로 보이며, 세부 기준(대통령령)이 나오면 넣습니다.'])+
  S('12. 근로계약서 연장·야간·휴일 근무 동의',['근로계약서 4조의 연장·야간·휴일 근무 동의 칸은 확인 대상 직원 모두 □ 동의에 체크하고 직원이 직접 서명합니다. 대상은 [📋 재계약 때 고칠 직원] 창 맨 위에서 고릅니다 (처음은 전 직원).','연장근로는 직원과 합의해야 시킬 수 있습니다 (1주 12시간까지, 근로기준법 53조). 합의가 있어야 연장근로를 시키고 연장근로수당(통상임금의 1.5배, 56조)을 줍니다.','08시 출근 18시 퇴근 직원은 하루 9시간이라 날마다 1시간이 연장근로입니다. 이 동의가 있어야 지금 근무 시간과 반차 시각(2번)이 그대로 적용됩니다.','여자 직원(18세 이상)에게 밤 10시부터 아침 6시까지 일이나 휴일 일을 시키려면 그 직원의 동의가 따로 있어야 합니다 (70조 1항). 임신 중이거나 출산 1년이 안 된 직원과 18세 미만은 고용노동부 장관 인가도 받아야 합니다 (70조 2항).','동의는 강제할 수 없습니다. 동의하지 않은 직원에게는 연장·야간·휴일 근무를 시키지 않습니다.','재계약 때 이 칸을 빠뜨리지 않도록 [📋 재계약 때 고칠 직원] 단추가 깜빡입니다. 종이 원본을 확인하면 그 직원 항목 앞에 체크(🔕 알고 있음)합니다.'])+
  S('13. 월 통상임금·통상시급·하루 통상임금 계산 (새로고침 근로계약서 식)',['요약: 월 통상임금 ÷ 209시간 = 통상시급, 통상시급 × 8시간 = 하루 통상임금. 연장근로수당은 통상시급 × 연장 시간(할증 포함), 남은 연차유급휴가 수당은 하루 통상임금 × 남은 일수. 이 식은 회사 근로계약서(주식회사 새로고침) 식이며 노무사 감수를 받은 것입니다 (2026.12.31 관리자 지시).', '월 통상임금 = 기본급 + 직책수당 + 식대 + 자가운전보조금 + 피복비. 모두 모든 직원에게 매달 정해진 금액으로 주는 돈이라 일한 대가로 봅니다. 비과세 식대도 넣습니다.', '넣지 않는 것: 연장·야간·휴일 근로수당 (매달 고정으로 줘도 뺌), 출산보육수당처럼 자녀 있는 직원에게만 주는 수당, 실적에 따라 달라지는 성과급, 밥 먹은 날만 주거나 실제 쓴 만큼 돌려주는 실비 (식대·자가운전보조금·피복비도 실비로 주면 뺌). 기본급 안에 이미 들어 있는 식대는 두 번 더하지 않습니다.', '정기상여금이 있으면 1년 치를 12로 나눈 한 달분을 넣습니다. 재직 조건이 붙어 있어도 넣습니다 (대법원 2024.12.19 전원합의체 판결).', '209시간: 일하는 40시간 + 유급 주휴 8시간 = 1주 48시간, 48 × 365 ÷ 7 ÷ 12 = 약 209시간. 월급을 월 소정근로시간으로 나누어 시급을 내는 방법은 근로기준법 시행령 6조 2항. 주 40시간보다 적게 일하는 직원은 그 직원의 근무시간으로 다시 셉니다 (프로그램이 출근·퇴근·점심 시각으로 저절로 셈).', '계산 보기 (지어낸 숫자, 실제 계약서와 같은 짜임): 기본급 1,900,000 + 식대 200,000 + 자가운전보조금 200,000 + 피복비 10,000 = 월 통상임금 2,310,000원 → 통상시급 2,310,000 ÷ 209 = 11,053원 → 하루 통상임금 11,053 × 8 = 88,424원.', '이어서 (같은 보기): 약정 연장근로 할증 32.6시간 × 11,053원 = 연장근로수당 360,328원 (월급에 따로 적힘, 통상임금에는 넣지 않음). 남은 연차유급휴가 5일 수당 = 88,424 × 5 = 442,120원. 식대 등을 빼고 기본급만 나누면 9,091원이 되어 수당이 모자라게 나갑니다.', '프로그램이 쓰는 통상시급: 급여 기록과 근로계약서 급여 가운데 그 날짜에 맞는 가장 늦은 것 (같은 날짜면 급여 기록이 먼저). 계약서에 통상시급이 적혀 있으면 그것을 쓰고, 위 식과 어긋나면 [📋 재계약 때 고칠 직원]에 알립니다. 통상시급이 적혀 있지 않으면 위 식으로 셉니다 (Ver 0.431부터, 그 전에는 식대 등을 빼고 셈).'])+
  '</div>'}
/* 연차유급휴가 기간 안의 영업일 목록 */
function workList(f,t,R){const out=[];if(!f)return out;t=t&&t>=f?t:f;let d=f,g=0;while(d<=t&&g++<400){if(!isOff(d,R))out.push(d);d=addDay(d,1)}return out}
/* 같은 부서(한 명만 쉬는 부서)인가: 띄어쓰기·'부'·'팀' 빼고 비교 */
function deptKey(x){return String(x||'').replace(/\s/g,'').replace(/(부|팀|파트)$/,'')}
function oneDept(dept,R){const k=deptKey(dept);if(!k)return '';const L=(R&&R.one)||['기획부','영업부'];const m=L.find(x=>deptKey(x)===k);return m?deptKey(m):''}
/* Ver 0.27 회사 연차유급휴가신청서 양식 그대로 (결재란·1.대상자 인적사항·2.내용·3.연차유급휴가일자·귀중) */
function calDays(f,t){if(!f)return 0;t=t&&t>=f?t:f;return Math.round((pd(t)-pd(f))/864e5)+1}
/* Ver 0.73 회사 동의가 필요한 날 (회사 지정, 택배 없는 날, 대체 공휴일, 기념일, 회사 쉬는 날) → 개인 동의서 칸 자동 */
const CONS_RE=/택배|기념일|창립|대체\s*(공)?휴일|회사\s*(휴무|지정|전체|쉬는)|연휴|여름\s*휴가\s*기간|근로자의\s*날|노동절/;
function needCons(q,I){const k=String(q.k||'');if(/회사 지정/.test(k)||(Array.isArray(q.dk)&&q.dk.some(v=>/회사 지정/.test(v))))return true;if(/대체휴무|대체 휴무/.test(k)||!kindOf(k).cut)return false;
  if(CONS_RE.test(String(q.r||'')))return true;const off=((I||{}).R||{}).off||[];return !!(q.f&&off.some(d=>d===q.f||(q.t&&d>=q.f&&d<=q.t)))}
/* 0.300 사용촉진(61조) 알림을 신청서 출력에 붙임: 출력하는 날이 1차 기간(p1부터 10일) 또는 2차 기간(1차 뒤 10일 지나 p2까지) 안일 때만.
   회사 방침(관리자): 촉진을 해도 쓰지 못하고 남은 날은 연말에 정산해 수당으로 지급. 촉진은 다툼에 대비한 서면 기록 */
function promoBox(q,I,E,left){const P=(I&&I.pm)||[];if(!P.length)return '';const t0=new Date(),now=pd(t0.getFullYear()+'-'+String(t0.getMonth()+1).padStart(2,'0')+'-'+String(t0.getDate()).padStart(2,'0'));const D=x=>{const d=pd(x);return d.getFullYear()+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+String(d.getDate()).padStart(2,'0')};
  let ph=0,g=null;for(const x of P){const p1=pd(x.p1),p2=pd(x.p2),e1=addD(p1,(x.w||10)-1),s2=addD(e1,11);if(now>=p1&&now<=e1){ph=1;g=x;break}if(now>=s2&&now<=p2){ph=2;g=x}}
  if(!ph)return '';const L=Math.max(0,Math.round(left*100)/100);
  return '<div style="margin-top:6px;border:1.5px solid #000;padding:5px 8px;font-size:11px;line-height:1.5;page-break-inside:avoid"><b>연차유급휴가 사용촉진 '+ph+'차 알림</b> <span style="font-size:10px">(근로기준법 제61조, '+E(q.c||'회사')+')</span><br>'+
   (ph===1?'회사는 '+E(q.n||'근로자')+' 님에게 아래와 같이 남은 연차유급휴가를 알립니다. 이 알림을 받은 날부터 10일 안에 사용할 날을 정해 회사에 알려 주십시오.':'회사는 '+E(q.n||'근로자')+' 님이 1차 알림 뒤 사용할 날을 정하지 않아, 남은 연차유급휴가의 사용 날을 아래와 같이 정해 알립니다.')+
   '<br>· 남은 연차유급휴가: <b>'+L+'일</b> (이번 신청을 뺀 날) · 사용 기한: <b>'+D(g.exp)+'</b>까지'+
   '<br>· '+(ph===1?'사용할 날 (근로자가 적음)':'회사가 정한 사용 날')+': ________________________________________'+
   (I&&I.pa?'':'<br><span style="font-size:10px">※ 회사 방침: 사용촉진을 했더라도 사용 기한까지 사용하지 못하고 남은 날은 연말에 정산하여 수당으로 지급합니다. 이 알림은 연차유급휴가를 사용하도록 권하는 것입니다.</span>')+
   '<div style="text-align:right;margin-top:3px">위 알림을 받았습니다. 받은 날: &nbsp;&nbsp;&nbsp;&nbsp;년 &nbsp;&nbsp;월 &nbsp;&nbsp;일 &nbsp;&nbsp; 근로자: '+E(q.n||'')+' &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;(서명)</div></div>'}
/* 0.345 대표님 지시: 신청서를 출력하는 날이 사용촉진 1차·2차 기간이면 신청서 뒤에 사용촉진 통보서(촉구서·시기 지정 통보서)를 한 장 더 붙여 함께 인쇄. 직원은 신청서와 통보서에 따로따로 서명 */
/* Ver 0.368 (대표님 지시) 촉구서·지정통보서에 "생긴 날 / 사용한 날 / 남은 날" 표 + 그동안 쉰 날짜. 직원이 이 숫자를 보고 서명함 */
function promoTbl(g,L,E){if(!g||g.got==null)return '';const r=x=>Math.round((+x||0)*100)/100,got=r(g.got),used=r(g.used),now=r(Math.max(0,r(g.left)-r(L))),left=r(L);
  const td='border:1px solid #333;padding:6px 8px;text-align:center',th=td+';background:#f2f2f2;font-weight:700';
  const dl=(g.dl||[]).map(z=>{const d=pd(z[0]),t=+z[1];return (d.getMonth()+1)+'/'+d.getDate()+(t>0&&t<1?(t==0.5?(/오후/.test(z[2]||'')?' 오후반차':/오전/.test(z[2]||'')?' 오전반차':' 반차'):' 반반차'):'')});
  return '<table style="border-collapse:collapse;width:100%;margin:12px 0 4px;font-size:14px"><tr><th style="'+th+'">생긴 날</th><th style="'+th+'">이미 사용한 날</th>'+(now>0?'<th style="'+th+'">이번 신청</th>':'')+'<th style="'+th+';background:#fff3cd">남은 날</th></tr>'+
   '<tr><td style="'+td+';font-size:17px"><b>'+got+'일</b></td><td style="'+td+';font-size:17px"><b>'+used+'일</b></td>'+(now>0?'<td style="'+td+';font-size:17px"><b>'+now+'일</b></td>':'')+'<td style="'+td+';font-size:19px;background:#fff8e1"><b>'+left+'일</b></td></tr></table>'+
   '<div style="font-size:12px;color:#333;margin:0 0 2px">계산: 생긴 날 '+got+'일 − 이미 사용한 날 '+used+'일'+(now>0?' − 이번 신청 '+now+'일':'')+' = 남은 날 '+left+'일'+(g.label?' ('+E(g.label)+')':'')+'</div>'+
   '<div style="font-size:12.5px;border:1px solid #bbb;padding:6px 9px;margin:4px 0 12px;line-height:1.6"><b>이미 사용한 날짜'+(dl.length?' ('+dl.length+'번)':'')+'</b>: '+(dl.length?E(dl.join(', ')):'아직 없음')+'</div>'}
function promoPage(q,I,E,left){const P=(I&&I.pm)||[];if(!P.length)return '';const t0=new Date(),now=pd(t0.getFullYear()+'-'+String(t0.getMonth()+1).padStart(2,'0')+'-'+String(t0.getDate()).padStart(2,'0'));const D=x=>{const d=pd(x);return d.getFullYear()+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+String(d.getDate()).padStart(2,'0')};
  let ph=0,g=null;for(const x of P){const p1=pd(x.p1),p2=pd(x.p2),e1=addD(p1,(x.w||10)-1),s2=addD(e1,11);if(now>=p1&&now<=e1){ph=1;g=x;break}if(now>=s2&&now<=p2){ph=2;g=x}}
  if(!ph)return '';const L=Math.max(0,Math.round(left*100)/100),dt=t0.getFullYear()+'년 '+(t0.getMonth()+1)+'월 '+t0.getDate()+'일',c=E(q.c||'회사'),n=E(q.n||''),ttl=ph===1?'연차유급휴가 사용 촉구서':'연차유급휴가 사용 시기 지정 통보서';
  const body=ph===1?n+' 님의 남은 연차유급휴가는 <b>'+L+'일</b>(이번 신청을 뺀 날)이며, 사용 기한은 <b>'+D(g.exp)+'</b>까지입니다.<br>근로기준법 제61조 제1항 제1호에 따라 알려 드리니, 이 통보를 받은 날부터 10일 안에 남은 연차유급휴가를 사용할 날을 정해 회사에 서면으로 알려 주십시오. 알려 주지 않으면 회사가 사용할 날을 정해 알려 드립니다.<br><br>사용할 날 (근로자가 적음): ______________________________________________':n+' 님이 1차 촉구를 받은 뒤 남은 연차유급휴가의 사용 날을 정하지 않아, 근로기준법 제61조 제1항 제2호에 따라 회사가 사용 날을 아래와 같이 정해 알려 드립니다.<br>남은 연차유급휴가: <b>'+L+'일</b> (이번 신청을 뺀 날) · 사용 기한: <b>'+D(g.exp)+'</b>까지<br><br>회사가 정한 사용 날: ______________________________________________';
  return '<div class="pg pp" style="page-break-before:always;break-before:page;padding-top:6mm;font-size:14px;line-height:1.75"><h1 style="text-align:center;letter-spacing:4px;font-size:24px;margin:0 0 2px">'+ttl+'</h1><div style="text-align:center;color:#444;font-size:12px;margin-bottom:14px">(근로기준법 제61조 · '+ph+'차 · 연차유급휴가신청서와 함께 드림)</div>'+
   '<table style="border-collapse:collapse;width:100%"><tr><td style="border:1px solid #333;padding:6px 10px;background:#f2f2f2;font-weight:700;width:20%;text-align:center">회 사</td><td style="border:1px solid #333;padding:6px 10px">'+c+'</td><td style="border:1px solid #333;padding:6px 10px;background:#f2f2f2;font-weight:700;width:20%;text-align:center">받는 사람</td><td style="border:1px solid #333;padding:6px 10px">'+n+(q.p?' '+E(q.p):'')+'</td></tr></table>'+
   '<div style="border:1px solid #333;padding:14px 16px;margin:14px 0 10px">'+body+promoTbl(g,L,E)+'</div>'+
   (I&&I.pa?'':'<div style="font-size:12.5px;border:1px dashed #888;padding:7px 11px;margin:0 0 18px">※ 회사 방침: 사용촉진을 했더라도 사용 기한까지 사용하지 못하고 남은 연차유급휴가는 연말에 정산하여 수당으로 지급합니다.</div>')+
   '<div style="text-align:center;font-size:15px;letter-spacing:2px;margin:14px 0 18px">'+dt+'</div>'+
   '<div style="text-align:right;font-size:15px">통보한 회사: '+c+' 대표 &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;(인)</div>'+
   '<div style="margin-top:22px;border-top:2px solid #333;padding-top:12px"><b>받은 확인</b><br>위 통보를 받았습니다.<div style="text-align:right;margin-top:10px;font-size:15px">받은 날: '+dt+' &nbsp;&nbsp;&nbsp; 받은 사람: '+n+' &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;(서명)</div></div></div>'}
function consBox(q,I,blank,E){const c=q.c||'회사';const why=q.r?' ('+E(q.r)+')':'';
  return '<div style="margin-top:6px;border:1.5px solid #000;padding:5px 8px;font-size:11px;line-height:1.45;page-break-inside:avoid"><b>회사 지정일 연차유급휴가 사용 개별 동의서</b> <span style="font-size:10px">('+E(c)+')</span><br>본인은 '+E(c)+'가 지정한 위 날'+why+'에 본인의 자유로운 의사로 연차유급휴가를 사용하는 데 동의합니다. 동의하지 않아도 어떠한 불이익도 없으며, 동의하지 않으면 그날은 근무하거나 회사와 따로 정한다는 안내를 받았습니다.<div style="text-align:right;margin-top:3px">'+(blank?'&nbsp;&nbsp;&nbsp;&nbsp;년 &nbsp;&nbsp;&nbsp;월 &nbsp;&nbsp;&nbsp;일':new Date().getFullYear()+'년 '+(new Date().getMonth()+1)+'월 '+new Date().getDate()+'일')+' &nbsp;&nbsp; 동의자: '+E(q.n)+' &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;(서명)</div></div>'}
/* Ver 0.73 회사별 개별 동의서 (여러 명이 한 장에 서명): G=[{c, d, k, r, L:[{n,dp,p}]}] 회사마다 한 장씩 */
function consentSheet(G){const E=x=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const D=s=>{const d=pd(s);return d.getFullYear()+'년 '+(d.getMonth()+1)+'월 '+d.getDate()+'일 ('+'일월화수목금토'[d.getDay()]+')'};
  const one=g=>{let rows='';const N=Math.max(g.L.length,8);for(let i=0;i<N;i++){const x=g.L[i]||{};rows+='<tr><td>'+(x.n?i+1:'')+'</td><td>'+E(x.dp||'')+'</td><td>'+E(x.p||'')+'</td><td>'+E(x.n||'')+'</td><td></td><td></td></tr>'}
    return '<div class="sh"><h1>회사 지정일 연차유급휴가 사용 개별 동의서</h1><table class="i"><tr><th>회사</th><td>'+E(g.c)+'</td></tr><tr><th>날짜</th><td>'+D(g.d)+'</td></tr><tr><th>종류</th><td>'+E(kLabel(g.k||'회사 지정 연차'))+(g.am?' ('+E(g.am)+')':'')+'</td></tr><tr><th>까닭</th><td>'+E(g.r||'')+'</td></tr></table>'+
    '<p class="tx">아래 직원은 '+E(g.c)+'가 지정한 위 날에 본인의 자유로운 의사로 연차유급휴가를 사용하는 데 동의합니다. 동의하지 않아도 어떠한 불이익도 없으며, 동의하지 않는 직원은 그날 근무하거나 회사와 따로 정한다는 안내를 받았습니다. 동의하지 않는 직원은 [동의 여부] 칸에 "아니오"라고 적습니다.</p>'+
    '<table class="l"><tr><th style="width:36px">번호</th><th>부서</th><th>직위</th><th>성명</th><th style="width:80px">동의 여부</th><th style="width:130px">서명</th></tr>'+rows+'</table>'+
    '<div class="dt">'+new Date().getFullYear()+'년 '+(new Date().getMonth()+1)+'월 '+new Date().getDate()+'일</div><div class="to">'+E(g.c)+' 귀중</div>'+
    '<div class="ft">※ 근로기준법 62조의 근로자대표 서면 합의가 없을 때, 직원 한 사람 한 사람의 동의를 받아 두는 서류입니다. 서명은 직원이 직접 손으로 합니다. 3년 이상 보관하십시오.</div></div>'};
  return '<!doctype html><html><head><meta charset="utf-8"><title>개별 동의서</title><style>body{font-family:"Malgun Gothic","Apple SD Gothic Neo",sans-serif;margin:0;padding:20px;color:#111}.sh{max-width:780px;margin:0 auto 30px;page-break-after:always}.sh:last-child{page-break-after:auto}h1{text-align:center;font-size:24px;letter-spacing:2px;margin:10px 0 18px}table{border-collapse:collapse;width:100%}table.i th,table.i td,table.l th,table.l td{border:1px solid #000;padding:6px 8px;font-size:15px}table.i th{width:90px;font-weight:400;background:#f3f3f3}table.l th{font-weight:400;background:#f3f3f3}table.l td{height:34px;text-align:center}.tx{font-size:14px;line-height:1.7;margin:14px 0}.dt{text-align:center;margin-top:22px;font-size:17px}.to{text-align:right;margin-top:22px;font-size:22px;letter-spacing:2px}.ft{font-size:11px;color:#555;margin-top:14px;text-align:center}@media print{body{padding:0}}</style></head><body>'+G.map(one).join('')+'</body></html>'}
/* Ver 0.74 근로계약서 검사 (재계약 때 고칠 점): 최저임금·연장근로수당·문구 */
const MW={2024:9860,2025:10030,2026:10320,2027:10700};
/* 0.119 계약서 날짜(계약일): ① 계약일·작성일·체결일 칸 ② 날짜만 있는 줄(서명 위 날짜) 가운데 마지막 ③ 계약기간 시작일. 'YYYY-MM-DD' 또는 '' */
/* Ver 0.405: 계약일을 어디서 찾았는지도 알려 줌 (label = 계약일·작성일 이름표, line = 문서 끝 날짜만 있는 줄, period = 계약기간 시작일) */
function ctDate(T0){return ctDateK(T0).d}
function ctDateK(T0){const T=String(T0||'').replace(/\r/g,'');const DR='((?:19|20)\\d{2})\\s*[.\\-/년]\\s*(\\d{1,2})\\s*[.\\-/월]\\s*(\\d{1,2})\\s*일?';
  const ok=m=>{if(!m)return '';const y=+m[1],mo=+m[2],d=+m[3];if(mo<1||mo>12||d<1||d>31)return '';return y+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0')};
  let m=T.match(new RegExp('(?:계약\\s*체결\\s*일|계약\\s*일자?|작성\\s*일자?|체결\\s*일자?)[^\\d\\n]{0,15}'+DR));if(ok(m))return {d:ok(m),k:'label'};
  const L=T.split('\n').map(x=>x.trim()).filter(x=>new RegExp('^[^\\d가-힣]*'+DR+'[^\\d가-힣]*$').test(x));if(L.length){const r=ok(L[L.length-1].match(new RegExp(DR)));if(r)return {d:r,k:'line'}}
  m=T.match(new RegExp('계약\\s*기간[^\\d\\n]{0,20}'+DR));const p=ok(m);return {d:p,k:p?'period':''}}
/* Ver 0.408 (대표님 지시) 적용 시작일 = 계약기간 시작일. 급여는 서명한 날이 아니라 이 날부터 씀 (2026년 12월에 서명, 2027.01.01부터 적용 등) */
function ctStart(T0){const T=String(T0||'').replace(/\r/g,'');const DR='((?:19|20)\\d{2})\\s*[.\\-/년]\\s*(\\d{1,2})\\s*[.\\-/월]\\s*(\\d{1,2})\\s*일?';
  const m=T.match(new RegExp('(?:근로\\s*)?(?:계약\\s*기간|근로\\s*개시\\s*일|적용\\s*기간|적용\\s*일)[^\\d\\n]{0,20}'+DR));if(!m)return '';const y=+m[1],mo=+m[2],d=+m[3];if(mo<1||mo>12||d<1||d>31)return '';return y+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0')}
function ctCheck(T0,now){const T=String(T0||'').replace(/\r/g,'');now=now||new Date();const yr=now.getFullYear();
  const num=x=>+String(x).replace(/[^\d]/g,'');
  /* 0.92: 엑셀 계약서는 금액이 430478.26 처럼 소수·'원' 없이 올 수 있음 → 소수 반올림, '원' 없어도 읽기 */
  const amt=re=>{const R='(?:'+re+')[^\\n\\d]{0,40}?(\\d{1,3}(?:,\\d{3})+|\\d{4,})(\\.\\d+)?';let m=T.match(new RegExp(R+'\\s*원'))||T.match(new RegExp(R+'(?![\\d.,]|\\s*시간)'));return m?Math.round(+(num(m[1])+(m[2]||''))):0};
  const pay={base:amt('기본급(?:\\s*\\(주휴\\s*포함\\))?'),pos:amt('직책수당'),meal:amt('식대'),car:amt('자가\\s*운전\\s*보조금?'),cloth:amt('피복비'),child:amt('출산\\s*보육\\s*수당'),ot:amt('연장\\s*근로\\s*수당'),hourly:amt('통상\\s*시급')};
  let m=T.match(/급여\s*총액[^\d]{0,80}?(\d{1,3}(?:,\d{3})+)\s*원/);pay.total=m?num(m[1]):0;
  m=T.match(/할증\s*([\d.]+)\s*시간/);pay.otH=m?+m[1]:0;m=T.match(/월\s*평균\s*(\d{3})\s*시간/);pay.hrs=m?+m[1]:209;
  if(!pay.base)return null;
  const tm=s=>{const x=String(s).match(/(\d{1,2}):(\d{2})/);return x?+x[1]*60+ +x[2]:null};
  m=T.match(/주\s*(\d)\s*일[^\n\d]{0,10}(\d{1,2}:\d{2})\s*[~∼\-]\s*(\d{1,2}:\d{2})/);const wk=m?{d:+m[1],s:tm(m[2]),e:tm(m[3])}:null;
  /* Ver 0.432 휴게시간: '휴게시간 12:00~13:00', '점심시간 12시~13시', '휴게 1시간' 모두 읽음. 못 읽으면 brk=null (빼지 않고 셌다고 알림) */
  const hm=x=>{const a=String(x).match(/(\d{1,2})\s*(?::|시)\s*(\d{1,2})?/);return a?+a[1]*60+(+a[2]||0):null};
  let brk=null;m=T.match(/(?:휴게|점심|식사)\s*(?:시간)?[^\n\d]{0,12}(\d{1,2}\s*(?::\s*\d{2}|시(?:\s*\d{1,2}\s*분)?))\s*[~∼\-부터]+\s*(\d{1,2}\s*(?::\s*\d{2}|시(?:\s*\d{1,2}\s*분)?))/);
  if(m){const a=hm(m[1]),b=hm(m[2]);if(a!=null&&b!=null&&b>a&&b-a<=180)brk=b-a}
  if(brk==null){m=T.match(/(?:휴게|점심|식사)\s*(?:시간)?[^\n\d]{0,12}(\d(?:\.\d)?)\s*시간/);if(m)brk=Math.round(+m[1]*60)}
  const I=[];const won=n=>Math.round(n).toLocaleString('ko-KR')+'원';
  const inc=pay.base+pay.pos+pay.meal+pay.cloth+pay.child;
  [yr,yr+1].forEach(y=>{const w=MW[y];if(!w)return;const need=w*pay.hrs;if(inc<need){const withCar=inc+pay.car;
    I.push({k:'mw'+y,lv:'bad',t:y+'년 최저임금 미달 위험: 최저임금에 들어가는 돈(기본급+직책수당+식대+피복비+출산보육수당) '+won(inc)+' < '+y+'년 기준 '+won(need)+' (시급 '+w.toLocaleString('ko-KR')+'원 × '+pay.hrs+'시간), '+won(need-inc)+' 모자람',
      fix:pay.car&&withCar>=need?'자가운전보조금 '+won(pay.car)+'을 기본급에 넣기 (월 급여 총액 그대로): 기본급 '+won(pay.base)+' → '+won(pay.base+pay.car)+', 자가운전보조금 0원':'기본급을 '+won(pay.base+(need-inc))+' 이상으로 올리기'+(pay.car?' (자가운전보조금 '+won(pay.car)+'을 넣어도 모자람)':'')})}});
  if(wk&&wk.s!=null&&wk.e!=null){const day=(wk.e-wk.s-(brk||0))/60;if(day>8){const wkH=day*wk.d;const oi=otItem(pay,wk,brk);if(oi)I.push(oi);
    if(wkH>52)I.push({k:'w52',lv:'bad',t:'주 '+wkH+'시간 근무 (주 52시간 넘음)',fix:'근무 시간을 줄이기'})}}
  if(pay.ot&&pay.otH&&pay.hourly&&Math.abs(pay.otH*pay.hourly-pay.ot)>pay.ot*0.01+10)I.push({k:'otc',lv:'warn',t:'연장근로수당 '+won(pay.ot)+'이 할증 '+pay.otH+'시간 × 통상시급 '+won(pay.hourly)+' = '+won(pay.otH*pay.hourly)+'과 다름',fix:'금액을 다시 계산해 맞추기'});
  if(/약정\s*시간을\s*초과한\s*근로/.test(T)&&!/초과한\s*근로[\s\S]{0,60}(가산|50\s*%|1\.5\s*배|150\s*%)/.test(T)){const ok=pay.ot&&pay.otH&&pay.hourly&&Math.abs(pay.otH*pay.hourly-pay.ot)<=pay.ot*0.01+10;I.push({k:'otw',lv:'bad',amtOk:!!ok,t:'5조 ④항: 약정시간을 넘은 연장근로를 "통상임금"만 준다고 되어 있음 (1.5배여야 함)'+(ok?' · 계산 금액은 맞음 ('+won(pay.ot)+' = 할증 '+pay.otH+'시간 × 통상시급 '+won(pay.hourly)+'), 문구 표현만 잘못됨':pay.ot&&pay.otH&&pay.hourly?' · 계산 금액도 다름 (아래 금액 항목 확인)':''),fix:'"…해당 시간분의 통상임금의 50%를 가산하여 지급하고, …"로 고치기'});}
  if(pay.hourly){const om=ordMo(pay),hx=om/pay.hrs;if(Math.abs(hx-pay.hourly)>Math.max(2,pay.hourly*0.003))I.push({k:'ordc',lv:'warn',t:'통상시급 '+won(pay.hourly)+'이 (기본급+직책수당+식대+자가운전보조금+피복비) '+won(om)+' ÷ '+pay.hrs+'시간 = '+won(hx)+'과 다름',fix:'규정집 13번 식으로 통상시급을 다시 계산해 맞추기'})}
  if(/전적/.test(T))I.push({k:'tr',lv:'info',t:'3조 ③항: 다른 회사로의 전적을 미리 동의받는 문구 (판례상 옮길 때 그 직원의 따로 동의가 필요)',fix:'"전적은 직원의 동의를 얻어 한다"로 고치기'});
  if(/동의\s*여부/.test(T))I.push({k:'agr',lv:'info',t:'4조 연장·야간·휴일근무 동의 칸',fix:'□ 동의에 체크하고 직원 서명 받기 (종이 원본 확인)'});
  return {at:fd(now),pay,wk,brk,items:I,bad:I.filter(x=>x.lv!=='info').length}}
function formHtml(q,I){I=I||{};const E=x=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const D=s=>{if(!s)return '';const d=pd(s);return d.getFullYear()+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+String(d.getDate()).padStart(2,'0')};
  const blank=!q.f;const f=blank?new Date():pd(q.f),t=blank?f:pd(q.t||q.f);const n=blank?0:calDays(q.f,q.t);const DS=blank?null:dsList(q),DK=blank?null:dkList(q);
  const per=blank?'&nbsp;&nbsp;&nbsp;&nbsp;년 &nbsp;&nbsp;&nbsp;월 &nbsp;&nbsp;&nbsp;일부터 &nbsp;&nbsp;&nbsp;월 &nbsp;&nbsp;&nbsp;일까지 (총 &nbsp;&nbsp;&nbsp;일간)':f.getFullYear()+'년 '+(f.getMonth()+1)+'월 '+f.getDate()+'일부터 '+(t.getFullYear()!==f.getFullYear()?t.getFullYear()+'년 ':'')+(t.getMonth()+1)+'월 '+t.getDate()+'일까지 (총 '+n+'일간'+(q.d&&q.d!==n?', 연차유급휴가 '+q.d+'일':'')+')';
  const per2=DK?(()=>{let py=0,pm=0;return DK.map(z=>{const x=pd(z.d),yy=x.getFullYear(),mm=x.getMonth()+1;const s=(yy!==py?yy+'년 ':'')+(yy!==py||mm!==pm?mm+'월 ':'')+x.getDate()+'일 '+dkShort(z);py=yy;pm=mm;return s}).join(', ')+' ('+dkSum(DK)+')'})():DS?(()=>{let py=0,pm=0;return DS.map(d=>{const x=pd(d),yy=x.getFullYear(),mm=x.getMonth()+1;const s=(yy!==py?yy+'년 ':'')+(yy!==py||mm!==pm?mm+'월 ':'')+x.getDate()+'일';py=yy;pm=mm;return s}).join(', ')+' (연차유급휴가 '+q.d+'일)'})():per;
  /* Ver 0.370 (대표님 지시) 신청서 칸도 달력과 같게: 오전 반차 = 위 절반 파랑 '오전반차' + 아래 날짜, 오후 반차 = 위 날짜 + 아래 절반 황토 '오후반차' */
  const cell=(x,cls)=>{const hh=x&&(x.h==='a'||x.h==='p');const dd=x?'<span class="cd">'+E(hh?String(x.l).replace(/ 반$/,''):x.l)+'</span>':'',hl=hh?'<span class="hl">'+(x.h==='a'?'오전반차':'오후반차')+'</span>':'';return '<td class="c '+(cls||'')+(x&&x.h==='a'?' ha':x&&x.h==='p'?' hp':'')+'">'+(hh?(x.h==='a'?hl+dd:dd+hl):dd)+'</td>'};
  /* Ver 0.369 칸 수는 직원마다: 이미 사용한 칸 + 남은 날수만큼 흰 칸. 반차를 쓰면 칸이 저절로 늘고, 16칸을 넘으면 줄이 늘어남 */
  const rows=(L,W)=>{const n=Math.max(16,Math.ceil(Math.max(L.length,W)/16)*16),R=[];for(let s=0;s<n;s+=16){let h='';for(let i=s;i<s+16;i++){const x=L[i];h+=cell(x,x?(x.y?'y':'w'):(i<W?'w':'b'))}R.push(h)}return R};
  const wOf=(Z,old)=>Z.cap!=null?Z.dates.length+Math.ceil(Math.max(0,+Z.left||0)-1e-9):old;
  const row=(L,N,G)=>{let h='';for(let i=0;i<N;i++){const x=L[i];h+=cell(x,x?(x.y?'y':'w'):(i<(G||0)?'w':'b'))}return h};
  const B=JSON.parse(JSON.stringify(I.base||{dates:[]})),X=JSON.parse(JSON.stringify(I.ext||{dates:[]}));B.dates=B.dates||[];X.dates=X.dates||[];
  const DKc=DK?DK.filter(z=>kindOf(z.k).cut):null;if(q.f&&!I.ok&&(DKc?DKc.length>0:kindOf(q.k).cut)&&I.base){const RR=I.R||{wk:true};const has=new Set(B.dates.concat(X.dates).map(x=>x.l.split(' ')[0]));let bUs=B.cap!=null?B.dates.reduce((a,x)=>a+(x.t!=null?+x.t:/반반/.test(x.l)?0.25:/ 반/.test(x.l)?0.5:1),0):0;let dd=DKc?DKc.reduce((a,z)=>a+z.days,0):(+q.d||0);
    (DKc?DKc.map(z=>z.d):(DS||workList(q.f,q.t||q.f,RR))).forEach(d=>{const x=pd(d),l=(x.getMonth()+1)+'/'+x.getDate();if(has.has(l))return;const zk=DKc?DKc.find(z=>z.d===d):null,p1=zk?zk.days:DS?dd/DS.length:dd,am=zk?zk.am:(q.am||''),c={l:l+(p1>0&&p1<1?(p1==0.5?' 반':' 반반'):''),y:x.getDay()===1?1:0,h:p1>0&&p1<1?(/오전/.test(am)?'a':/오후/.test(am)?'p':''):''};c.t=p1>0?Math.round(p1*100)/100:1;if(B.cap!=null?(bUs+c.t<=B.cap+1e-9):B.dates.length<(B.got||0)){B.dates.push(c);bUs+=c.t}else X.dates.push(c)});
    let nb=+B.left||0,nx=+X.left||0;if(nb>=dd)nb-=dd;else{nx=Math.max(0,nx-(dd-nb));nb=0}B.left=Math.round(nb*100)/100;X.left=Math.round(nx*100)/100}
  const S=JSON.parse(JSON.stringify(I.sub||{w:[[],[],[],[]],d:[[],[],[],[]]}));if(q.f&&!I.ok&&/대체/.test(q.k||'')){const x=pd(q.f);const L=S.d[Math.floor(x.getMonth()/3)];const l=(x.getMonth()+1)+'/'+x.getDate();if(!L.includes(l))L.push(l)}
  const qrow=k=>[0,1,2,3].map(i=>{const L=S[k][i]||[];let h='';for(let j=0;j<4;j++)h+='<td class="c w">'+(L[j]?'<span class="cd">'+E(L[j])+'</span>':'')+'</td>';return h}).join('');
  const kind=DK?dkKinds(DK)+(q.ht?' ('+q.ht+')':''):kLabel(q.k||'')+(q.am?' ('+q.am+(q.ht?', '+q.ht:'')+')':'');
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>연차유급휴가신청서 '+E(q.n||'')+'</title><style>'+
  'body{font-family:"Malgun Gothic","Apple SD Gothic Neo",sans-serif;margin:0;padding:24px;color:#111}.pg{max-width:780px;margin:0 auto}'+
  '.top{display:flex;justify-content:space-between;align-items:flex-start}.top h1{font-size:30px;letter-spacing:4px;margin:50px 0 0 40px;font-weight:700}'+
  '.ap{border-collapse:collapse;border:2px solid #000}.ap td,.ap th{border:1px solid #000;text-align:center;font-weight:400}.ap th{padding:4px 18px;font-size:15px;white-space:nowrap}.ap .g{width:26px;font-size:15px;line-height:2}.ap td{height:64px;width:90px}'+
  'h3{font-size:17px;margin:22px 0 6px;font-weight:700}table.t{border-collapse:collapse;width:100%;border:2.5px solid #000}table.t th,table.t td{border:1px solid #000;padding:7px 9px;font-size:15px}table.t th{font-weight:400;text-align:center;white-space:nowrap;width:110px}'+
  '.r{color:#c0392b;font-weight:700}.ct{text-align:center}.note{font-size:11px;margin:0 0 4px}'+
  'table.y{border-collapse:collapse;width:100%;border:2.5px solid #000;table-layout:fixed}table.y th,table.y td{border:1px solid #000;font-size:12px;text-align:center;font-weight:400;height:30px;padding:0}table.y .h1{width:34px}table.y .h2{width:70px}'+
  '.c.b{background:#c9dcef}.c.w{background:#fff}.c.y{background:#fff27a}.c.ha,.c.hp{background:#fff;color:#111;padding:0!important;vertical-align:middle}.c.y.ha,.c.y.hp{background:#fff27a}.c.ha .cd,.c.hp .cd{display:flex;align-items:center;justify-content:center;height:22px}.c .hl{display:flex;align-items:center;justify-content:center;height:22px;font-size:9px;font-weight:700;white-space:nowrap;letter-spacing:-.5px;color:#fff}.c.ha .hl{background:#2f6fb3}.c.hp .hl{background:#a9652b}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}.cd{font-size:10px}'+
  '.end{text-align:center;margin-top:40px;font-size:17px;letter-spacing:2px}.dt{text-align:center;margin-top:30px;font-size:17px}.sg{text-align:right;margin-top:34px;font-size:17px;padding-right:20px}.to{text-align:right;margin-top:40px;font-size:26px;letter-spacing:2px}'+
  '.cs .end{margin-top:14px}.cs .dt{margin-top:8px}.cs .sg{margin-top:8px}.cs .to{margin-top:6px;font-size:22px}.cs h3{margin:12px 0 4px}.cs .ap td{height:50px}.cs .top h1{margin-top:30px}.cs table.t th,.cs table.t td{padding:5px 8px}.cs table.y th,.cs table.y td{height:26px}'+
  '@page{size:A4;margin:10mm}@media print{body{padding:0}.pg{zoom:.9}.pg.cs{zoom:.84}.top h1{margin-top:28px}.ap td{height:48px}h3{margin:12px 0 5px}.end{margin-top:16px}.dt{margin-top:12px}.sg{margin-top:12px}.to{margin-top:12px;font-size:22px}table.t th,table.t td{padding:5px 8px}}</style></head><body><div class="pg'+(needCons(q,I)?' cs':'')+'"><div class="top"><h1>연차유급휴가신청서</h1><table class="ap"><tr><td class="g" rowspan="2">결<br>재</td><th>담당</th><th>'+(/오늘\s*까세/.test(q.c||'')?'대표':'대표이사')+'</th></tr><tr><td>'+(I.ok?'':'')+'</td><td style="padding:0">'+(I.ok?(I.sign?'<img src="'+I.sign+'" alt="대표이사 서명" style="max-width:86px;max-height:60px;display:block;margin:auto">':'<span style="color:#c0392b">승인</span>'):'')+'</td></tr></table></div>'+
  '<h3>1. 대상자 인적사항</h3><table class="t"><tr><th>성&nbsp;&nbsp;&nbsp;명</th><td>'+E(q.n)+'</td><th>주민등록번호</th><td>'+E(q.rrn||'')+'</td></tr>'+
  '<tr><th>부 서 명</th><td>'+E(q.dp||'')+'</td><th>직&nbsp;&nbsp;&nbsp;&nbsp;책</th><td>'+E(q.p||'')+'</td></tr>'+
  '<tr><th>입사일자</th><td>'+E(D(q.hd))+'</td><th>연차유급휴가 중 연락처</th><td>'+E(String(q.tel||''))+'</td></tr></table>'+
  '<h3>2. 내&nbsp;&nbsp;&nbsp;&nbsp;용</h3><table class="t"><tr><th style="height:44px">연차유급휴가 신청기간</th><td class="ct">'+(blank?per:E(per2))+'</td></tr><tr><th style="height:44px">연차유급휴가 구분</th><td class="ct">'+E(kind)+'</td></tr><tr><th style="height:44px">사&nbsp;&nbsp;유</th><td class="ct">'+E(q.r||'')+'</td></tr></table>'+
  '<h3>3. 연차유급휴가일자</h3><div class="note">신청시 연차유급휴가사용일 누적하여 기입 / 연차유급휴가발생시 백색 칸으로 변경 / 월요일 휴무 사용시 노랑색 칸으로 변경(1년 1회) / 반차: 오전은 파란 칸에 흰 글씨 오전반차, 오후는 황토 칸에 흰 글씨 오후반차</div>'+
  '<table class="y"><colgroup><col class="h1"><col class="h2">'+'<col>'.repeat(16)+'</colgroup>'+
  (()=>{const one=(nm,Z,W,ok)=>{const R=rows(Z.dates,W);return '<tr><th rowspan="'+(R.length+1)+'">'+nm+'</th><th>잔여<br><span style="font-size:10px;white-space:nowrap">연차유급휴가</span></th><td colspan="16" style="text-align:left;padding-left:12px">'+(ok?E(Z.left)+'일 / '+E(Z.got||0)+'일':'일 / &nbsp;&nbsp;일')+'</td></tr>'+R.map((h,k)=>'<tr>'+(k?'':'<th style="height:44px"'+(R.length>1?' rowspan="'+R.length+'"':'')+'>연차유급<br>휴가일</th>')+h+'</tr>').join('')};
   return one('기본<br>연차유급휴가',B,wOf(B,B.got||0),B.left!=null)+one('근속<br>연차유급휴가',X,wOf(X,X.got||0),X.left!=null&&X.got)})()+'<tr><th rowspan="3">대체<br>근무<br>연차유급휴가</th><th>연차유급<br>휴가발생</th><td colspan="4">1분기</td><td colspan="4">2분기</td><td colspan="4">3분기</td><td colspan="4">4분기</td></tr><tr><th style="height:34px">대체근무일</th>'+qrow('w')+'</tr><tr><th style="height:34px">연차유급<br>휴가일</th>'+qrow('d')+'</tr></table>'+
  '<div class="end">위와 같이 연차유급휴가를 신청하오니 허가하여 주시기 바랍니다.</div><div class="dt">'+(blank?'&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;년 &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;월 &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;일':(()=>{const a=q.at?(/T/.test(String(q.at))?new Date(q.at):pd(String(q.at).slice(0,10))):new Date(); /* 0.308 한국 아침(UTC 전날)에 신청일이 하루 앞서 나오던 것 고침 */return a.getFullYear()+'년 &nbsp;&nbsp; '+(a.getMonth()+1)+'월 &nbsp;&nbsp; '+a.getDate()+'일'})())+'</div>'+
  '<div class="sg">신 청 인: '+E(q.n)+' &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;(서명)</div><div class="to">'+E(q.c||'')+' 귀중</div>'+(needCons(q,I)?consBox(q,I,blank,E):'')+'</div>'+promoPage(q,I,E,(typeof B!=='undefined'?(+B.left||0):0)+(typeof X!=='undefined'?(+X.left||0):0))+'</body></html>'}
/* 0.98 관리자가 더한 구분 [[이름,일수,뺌(1/0)]] */
function addKinds(L){(L||[]).forEach(x=>{const k=String(x[0]||'').trim();if(!k||KINDS.some(y=>y.k===k))return;const d=+x[1]||1,c=!!+x[2];KINDS.push({k,days:d,cut:c,own:1});PICK.push([k,k+' ('+d+'일'+(c?'':', 연차유급휴가에서 빼지 않음')+')'])})}
/* 0.103 숫자를 붙여 쓰면 - 로 나눔 (주민등록번호 6-7, 전화 010-0000-0000 / 02-000-0000 / 031-000-0000) */
function fmtRrn(v){const d=String(v||'').replace(/\D/g,'').slice(0,13);return d.length>6?d.slice(0,6)+'-'+d.slice(6):d}
function fmtTel(v){const d=String(v||'').replace(/\D/g,'').slice(0,11);if(!d)return '';if(/^02/.test(d)){if(d.length<=2)return d;if(d.length<=5)return d.slice(0,2)+'-'+d.slice(2);if(d.length<=9)return d.slice(0,2)+'-'+d.slice(2,d.length-4)+'-'+d.slice(-4);return d.slice(0,2)+'-'+d.slice(2,6)+'-'+d.slice(6,10)}
  if(/^1[5-9]\d{2}/.test(d)&&d.length<=8)return d.length>4?d.slice(0,4)+'-'+d.slice(4):d;
  if(d.length<=3)return d;if(d.length<=6)return d.slice(0,3)+'-'+d.slice(3);if(d.length<=10)return d.slice(0,3)+'-'+d.slice(3,d.length-4)+'-'+d.slice(-4);return d.slice(0,3)+'-'+d.slice(3,7)+'-'+d.slice(7)}
function rrnBlink(t){if(/\*/.test(t.value||'')){t.classList.remove('rrnBad');return}const d=String(t.value||'').replace(/\D/g,'');const bad=(d.length>=13||(d.length>=1&&document.activeElement!==t))&&rrnBad(t.value);t.classList.toggle('rrnBad',!!bad);t.title='';t.dataset.bad=bad||''}
if(typeof document!=='undefined'&&!document.getElementById('rrnBadCss')){const st=document.createElement('style');st.id='rrnBadCss';st.textContent='@keyframes rrnb{50%{background:#e74c3c;color:#fff;border-color:#c0392b}}.rrnBad{animation:rrnb .8s step-end infinite;outline:3px solid #c0392b!important;background:#fdecea}';(document.head||document.documentElement).appendChild(st)}
/* 0.107 전화번호: 숫자만 이어 쳐도, 붙여 넣어도, 중간을 고쳐도, 미리 채워진 값도 하이픈 자동 */
function telFix(v){const s=String(v==null?'':v);if(!s.trim())return '';return s.split(/\s*[\/,]\s*/).map(x=>{if(/[^\d\s\-.()+]/.test(x)||/^\+/.test(x.trim()))return x.trim();const d=x.replace(/\D/g,'');return d.length>=8&&d.length<=11?fmtTel(d):x.trim()}).filter(Boolean).join(' / ')}
function dashAll(root,sel){(root||document).querySelectorAll(sel.tel).forEach(t=>{if(document.activeElement===t)return;const v=telFix(t.value);if(v!==t.value)t.value=v})}
function autoDash(root,sel){root.addEventListener('focusout',ev=>{const t=ev.target;if(!t||!t.matches)return;if(t.matches(sel.rrn))setTimeout(()=>rrnBlink(t),0);if(t.matches(sel.tel)){const v=telFix(t.value);if(v!==t.value){t.value=v;t.dispatchEvent(new Event('change',{bubbles:true}))}}},true);
  /* 0.267 모바일 폰 자판·한글 입력기가 글자를 조합하는 중에는 건드리지 않음 (조합 중에 바꾸면 숫자가 두 번씩 들어감). 조합이 끝나면 하이픈 넣기 */
  root.addEventListener('compositionend',ev=>{const t=ev.target;if(!t||!t.matches||!t.matches(sel.rrn+','+sel.tel))return;setTimeout(()=>t.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'})),0)},true);
  root.addEventListener('input',ev=>{const t=ev.target;if(ev.isComposing)return;if(!t||!t.matches||!t.matches(sel.rrn+','+sel.tel))return;if(/[^\d\s\-*]/.test(t.value))return;if(/\*/.test(t.value))return;
  if(t.matches(sel.rrn))rrnBlink(t);const del=(ev.inputType||'').startsWith('delete');const pos=t.selectionStart==null?t.value.length:t.selectionStart;const nd=t.value.slice(0,pos).replace(/\D/g,'').length;
  if(del&&pos>=t.value.length)return;const v=t.matches(sel.rrn)?fmtRrn(t.value):fmtTel(t.value);if(v===t.value)return;t.value=v;let i=0,c=0;while(i<v.length&&c<nd){if(/\d/.test(v[i]))c++;i++}try{t.setSelectionRange(i,i)}catch(e){}},true);
  /* 미리 채워진 값(관리자 기록·저장값)도 하이픈 넣기: 처음 + 새 칸이 생길 때 */
  const run=()=>dashAll(root.nodeType===9?root:document,sel);run();setTimeout(run,0);
  if(typeof MutationObserver!=='undefined'){let q=0;new MutationObserver(()=>{if(q)return;q=1;setTimeout(()=>{q=0;run()},30)}).observe(root.nodeType===9?root.documentElement:root,{childList:true,subtree:true})}}
/* 0.105 주민등록번호 형식 검사: 13자리, 생년월일이 있는 날, 7번째 1~8 (2020.10 뒤 번호는 끝자리 검증식이 없어 쓰지 않음) */
function rrnBad(v){const d=String(v||'').replace(/\D/g,'');if(!d)return '';if(d.length!==13)return '13자리가 아닙니다 ('+d.length+'자리)';const g=+d[6];if(g<1||g>8)return '7번째 숫자(성별)는 1~8이어야 합니다';
  const c=g<=2||g===5||g===6?1900:2000;const y=c+ +d.slice(0,2),m=+d.slice(2,4),dd=+d.slice(4,6);const t=new Date(Date.UTC(y,m-1,dd));if(m<1||m>12||t.getUTCMonth()!==m-1||t.getUTCDate()!==dd)return '생년월일 '+d.slice(0,6)+'은(는) 없는 날짜입니다';
  if(t>new Date())return '생년월일이 오늘보다 뒤입니다';return ''}
/* 0.169 기계 접근 막기 (대표님 모든 프로그램 규칙): 비밀번호 같은 시도를 사람이 할 수 없는 빠르기(1초에 5번 이상, 1분에 30번 이상)로 하면 그 기기에서 60분 동안 아예 막음.
   key마다 따로 셉니다. 반환: 막힌 남은 ms (0이면 통과). 시도할 때마다 부릅니다. */
function rate(key){const K='al_rate_'+key,now=Date.now();let o={};try{o=JSON.parse(localStorage.getItem(K)||'{}')||{}}catch(e){}
  if((o.bot||0)>now)return o.bot-now;const t=(o.t||[]).filter(x=>now-x<60000);t.push(now);o.t=t.slice(-100);
  const sec=t.filter(x=>now-x<1000).length;if(sec>=5||t.length>=30){o.bot=now+3600000;o.t=[]}
  try{localStorage.setItem(K,JSON.stringify(o))}catch(e){}return (o.bot||0)>now?o.bot-now:0}
/* 0.269 모든 입력 칸(이름·메모·날짜·일수·전화 등): 한글 입력기 전각 모드로 친 넓은 글자(ｅｑｍ ２０２５)를 보통 글자로 바꿈.
   입력기가 글자를 조합하는 동안에는 건드리지 않음 (두 번씩 들어가지 않게). 비밀번호 칸은 따로(PWS) 처리 */
function fwHalf(v){return String(v==null?'':v).replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/　/g,' ')}
if(typeof document!=='undefined'&&!document.__fwOn){document.__fwOn=1;const RX=/[！-～　]/;
  const want=t=>t&&(t.tagName==='TEXTAREA'||(t.tagName==='INPUT'&&/^(text|search|tel|email|url|number|)$/.test(t.getAttribute('type')||'')))&&!(t.classList&&t.classList.contains('pws'))&&!(t.dataset&&t.dataset.pwsN);
  const fix=t=>{const o=t.value;if(!RX.test(o))return;const p=t.selectionStart,n=fwHalf(o);t.value=n;try{if(p!=null)t.setSelectionRange(p,p)}catch(e){}};
  document.addEventListener('compositionstart',ev=>{if(want(ev.target))ev.target._fwc=true},true);
  document.addEventListener('compositionend',ev=>{const t=ev.target;if(!want(t))return;t._fwc=false;setTimeout(()=>{if(!t._fwc){fix(t);t.dispatchEvent(new Event('input',{bubbles:true}))}},0)},true);
  document.addEventListener('input',ev=>{const t=ev.target;if(!want(t)||ev.isComposing||t._fwc)return;fix(t)},true)}
const api={promoTbl,cxTxt,cxRun,cxIn,rate,fwHalf,ctDate,ctDateK,ctStart,telFix,dashAll,rrnBad,fmtRrn,fmtTel,autoDash,addKinds,PICK,MW,ctCheck,needCons,consentSheet,promoBox,kLabel,LEGAL,pd,fd,dot,endOf,after,addMonths,annualDays,span,calc,KINDS,kindOf,dailyFromMonthly,ordMo,otItem,HOL,calDays,formHtml,ymd,addDay,isOff,holName,afterBreak,workList,deptKey,oneDept,dsList,dsTxt,dsBlocks,dkUnit,dkList,dkShort,dkTxt,dkSum,dkKinds,ruleBook};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AL=api;
})(this);
