/* 0.366 대표님 지시: 공휴일·선거일 자료를 프로그램과 따로 holidays.json에 두고, 열 때와 [⟳ 공휴일·선거일 최신으로]를 누를 때 새로 받아 맞춤.
   자료 파일은 이 저장소에만 있고 Claude가 공식 자료로 두 번 확인한 뒤 고침. 받은 자료는 날짜 꼴·해(2020~2040)·이름 길이를 검사해 이상하면 쓰지 않음. */
(function(){if(!window.AL)return;const OK=/^\d{4}-\d{2}-\d{2}$/;
const base=(document.currentScript&&document.currentScript.src||location.href).replace(/[^\/]*(\?.*)?$/,'');
const H=window.HOLD={checked:'',src:'',elect:[],added:[],at:'',err:'',base0:Object.assign({},AL.HOL)};
function good(j){if(!j||typeof j!=='object'||!j.hol||typeof j.hol!=='object')return false;const k=Object.keys(j.hol);if(k.length>300)return false;
  return k.every(d=>OK.test(d)&&+d.slice(0,4)>=2020&&+d.slice(0,4)<=2040&&!isNaN(new Date(d))&&typeof j.hol[d]==='string'&&j.hol[d].length>0&&j.hol[d].length<=20&&!/[<>&"]/.test(j.hol[d]))}
function apply(j,from){if(!good(j)){H.err='받은 공휴일 자료의 모양이 이상해 쓰지 않았습니다';return false}
  /* 지난번 자료에서 더했던 날은 먼저 되돌린 뒤 새 자료를 넣음 (자료에서 빠진 임시공휴일도 사라지게) */
  Object.keys(AL.HOL).forEach(d=>{if(!(d in H.base0))delete AL.HOL[d];else AL.HOL[d]=H.base0[d]});
  const add=[];Object.keys(j.hol).forEach(d=>{if(AL.HOL[d]!==j.hol[d])add.push(d);AL.HOL[d]=j.hol[d]});
  const s={};Object.keys(AL.HOL).sort().forEach(d=>s[d]=AL.HOL[d]);Object.keys(AL.HOL).forEach(d=>delete AL.HOL[d]);Object.assign(AL.HOL,s);
  H.checked=String(j.checked||'');H.src=String(j.src||'');H.elect=Array.isArray(j.elect)?j.elect.filter(e=>e&&OK.test(e.d)).slice(0,20):[];H.added=add.sort();H.err='';
  if(from==='net')try{localStorage.setItem('al_hold',JSON.stringify(j))}catch(e){}return true}
try{const c=JSON.parse(localStorage.getItem('al_hold')||'null');if(c)apply(c,'cache')}catch(e){}
H.load=function(){return fetch(base+'holidays.json?t='+Date.now(),{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(j=>{const before=JSON.stringify(AL.HOL);const ok=apply(j,'net');H.at=new Date().toISOString();H.changed=ok&&before!==JSON.stringify(AL.HOL);try{dispatchEvent(new CustomEvent('hold',{detail:H}))}catch(e){}return H})
  .catch(e=>{H.err='공휴일 자료를 받지 못했습니다 ('+(e.message||e)+'). 지난번에 받은 자료로 계산합니다';H.at=new Date().toISOString();try{dispatchEvent(new CustomEvent('hold',{detail:H}))}catch(x){}return H})};
H.load();setInterval(()=>{if(!document.hidden)H.load()},6*3600*1000);
})();
