/* 간병일지 칸 문구 규칙 적용 스크립트 (2026-11-29 준비 — 사용자가 "적용"이라고 할 때 실행). 시안 docs/diary-badge/compare2.png
   node docs/diary-badge/apply.js → index.html 포스터 vCard 의 '간병일지 <em>오늘 남김/오늘 아직</em>' 을 diaryBadge() 로 바꾸고 sw 번호를 올려요.
   규칙: 오늘 내 일지 → '✓ 오늘'(초록) · 오늘 가족 일지만 → '가장 최근 가족 이름 + 님 작성'(초록, 체크 없음) ·
         오늘 아무도 → '마지막 기록 N일 전'(회색, 7일 이상이면 '마지막 M월 D일') · 기록 없음 → '아직 기록이 없어요'.
   오른쪽 버튼(보기/쓰기)·본문은 그대로. 실행 뒤: 미리보기 확인 → log.md·todo.md → 커밋·푸시·curl */
const fs=require('fs'),path=require('path');
const F=path.resolve(__dirname,'..','..','index.html');
let s=fs.readFileSync(F,'utf8');const crlf=s.includes('\r\n');s=s.replace(/\r\n/g,'\n');
const OLD="<span class=\"k\">간병일지 <em>${dt?'오늘 남김':'오늘 아직'}</em></span>";
if(s.split(OLD).length!==2)throw new Error('간병일지 문구 자리를 못 찾았어요(코드가 바뀌었는지 확인)');
s=s.replace(OLD,"<span class=\"k\">간병일지 ${diaryBadge()}</span>");
const FN=`/* 11-29 간병일지 칸 '간병일지' 옆 문구: 작성자·날짜에 따라 (시안 docs/diary-badge/compare2.png) */
function diaryBadge(){const me=whoAmI(),t=isoDay(0),ds=(S.diary||[]),today=ds.filter(x=>x.d===t);
  const CK='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  if(today.some(x=>x.by===me))return '<em class="db-g">'+CK+' 오늘</em>';
  if(today.length){const w=today.slice().sort((a,b)=>b.at-a.at)[0].by;return '<em class="db-g">'+esc(w)+' 님 작성</em>';}
  if(!ds.length)return '<em class="db-m">아직 기록이 없어요</em>';
  const last=ds.map(x=>x.d).sort().pop(),[y,m,d]=last.split('-').map(Number),n=Math.round((Date.UTC(...t.split('-').map((v,i)=>i===1?v-1:+v))-Date.UTC(y,m-1,d))/864e5);
  return '<em class="db-m">'+(n<7?'마지막 기록 '+n+'일 전':'마지막 '+m+'월 '+d+'일')+'</em>';}
`;
const A='const diaryToday=()=>';
if(s.split(A).length!==2)throw new Error('diaryToday 자리를 못 찾았어요');
s=s.replace(A,FN+A);
const CSS=`<style>
/* 11-29 간병일지 칸 문구 색 (초록 = 오늘 기록 있음, 회색 = 없음) */
#app .z-diary .k em.db-g{color:#2F7D5B!important;font-weight:700!important}
#app .z-diary .k em.db-m{color:rgba(21,21,21,.55)!important}
</style>
`;
const i=s.lastIndexOf('</body>');s=s.slice(0,i)+CSS+s.slice(i);
fs.writeFileSync(F,crlf?s.replace(/\n/g,'\r\n'):s);
[...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((x,k)=>{try{new Function(x[1]);}catch(e){throw new Error('script '+k+': '+e.message);}});
const W=path.resolve(__dirname,'..','..','sw.js');let w=fs.readFileSync(W,'utf8');const n=+w.match(/gyeotae-shell-v(\d+)/)[1]+1;
w=w.replace(/const CACHE = 'gyeotae-shell-v\d+';[^\r\n]*/,"const CACHE = 'gyeotae-shell-v"+n+"';   // v"+n+": 간병일지 칸 문구 규칙");fs.writeFileSync(W,w);
console.log('ok sw v'+n);
