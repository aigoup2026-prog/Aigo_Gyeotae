/* 간병일지 칸 문구 2차 시안 (2026-11-29, 사용자 규칙): 오늘 쓴 사람이 나면 '✓ 오늘', 가족이면 'OOO 님 작성',
   오늘 아무도 안 썼으면 '마지막 기록 N일 전'(7일 이상이면 '마지막 M월 D일'), 기록이 하나도 없으면 '아직 기록이 없어요'.
   node docs/diary-badge/make2.js → out/r-*.html → 헤드리스. 앱 코드는 바꾸지 않아요 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const base=`*{animation-duration:0s!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}
#app .z-diary .k em.db-g{color:#2F7D5B!important;font-weight:700!important}#app .z-diary .k em.db-m{color:rgba(21,21,21,.55)!important}`;
/* 화면에서 쓸 문구 함수 (적용할 때 그대로 옮길 것) */
const RULE=`function diaryBadge(){const me=whoAmI(),t=isoDay(0),ds=(S.diary||[]);const today=ds.filter(x=>x.d===t);
  const CK='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  if(today.some(x=>x.by===me))return '<em class="db-g">'+CK+' 오늘</em>';
  if(today.length){const w=today.slice().sort((a,b)=>b.at-a.at)[0].by;return '<em class="db-g">'+esc(w)+' 님 작성</em>';}
  if(!ds.length)return '<em class="db-m">아직 기록이 없어요</em>';
  const last=ds.map(x=>x.d).sort().pop(),[y,m,d]=last.split('-').map(Number),n=Math.round((new Date(t)-new Date(last))/864e5);
  return '<em class="db-m">'+(n<7?'마지막 기록 '+n+'일 전':'마지막 '+m+'월 '+d+'일')+'</em>';}`;
const SC={
 me:['내가 오늘 씀',"S.diary=[{d:isoDay(-3),by:me,text:OLD,at:now-3*864e5},{d:isoDay(0),by:me,text:NEW,at:now}];"],
 fam:['가족(지훈)만 오늘 씀',"S.diary=[{d:isoDay(-3),by:me,text:OLD,at:now-3*864e5},{d:isoDay(0),by:'지훈',text:'점심 드시고 낮잠 1시간 주무셨어요.',at:now}];"],
 both:['나와 가족 둘 다 씀',"S.diary=[{d:isoDay(0),by:'지훈',text:'점심 드시고 낮잠 1시간 주무셨어요.',at:now-3600e3},{d:isoDay(0),by:me,text:NEW,at:now}];"],
 d3:['아무도 안 씀 · 3일 전',"S.diary=[{d:isoDay(-3),by:me,text:OLD,at:now-3*864e5}];"],
 d10:['아무도 안 씀 · 10일 전',"S.diary=[{d:isoDay(-10),by:'지훈',text:OLD,at:now-10*864e5}];"],
 none:['기록이 하나도 없음',"S.diary=[];"],
};
const R=ROOT.split(path.sep).join('/');
for(const [k,[name,set]] of Object.entries(SC)){
  const js=`document.body.classList.add('live');S.obDone=true;S.screen=null;S.tab='card';S.install=false;S.pushAsk=false;S.me=S.me||'순자';
    const me=whoAmI(),now=Date.now(),OLD='병원 동행했어요. 선생님이 낮에 햇볕 쬐며 산책을 자주 하시라고 하셨어요.',NEW='오늘은 점심을 잘 드셨어요. 오후에 30분 산책했어요.';${set}render();
    ${RULE}
    setTimeout(()=>{const em=document.querySelector('.z-diary .k em');if(em)em.outerHTML=diaryBadge();},300);`;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`r-${k}.html`),html);}
console.log('ok');
