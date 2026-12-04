/* 며칠 뒤 일정도 가족에게 부탁하기 — 시안 3가지 (2026-12-04). 앱 코드는 바꾸지 않아요.
   node docs/ask-future/make.js → out/*.html → 헤드리스 크롬 393×793 (make.sh)
   now-*   : 지금 (오늘 할 일만 부탁하기가 보여요)
   a-*     : A안 오늘 화면 아래 '다가오는 일정' 묶음에서 부탁하기 / 가족은 오늘 화면 '미리 부탁받은 일'
   b-*     : B안 달력에서 날짜를 누르면 일정마다 부탁하기 / 가족은 달력에서 '내가 할게요'
   c-*     : C안 할 일 넣을 때 '누가 할까요? → 가족에게 부탁' / 가족은 오늘 화면 맨 위 '엄마 부탁' 카드
   화면 조각은 이 파일 안에서만 덮어써요(시안용). 쓰는 모양은 지금 앱의 z-row·z-act·z-sec·cal-ev 그대로 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const base=`*{animation-duration:0s!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}
#app{height:793px!important;max-height:793px!important}
.sheet.cal.show{top:150px!important;bottom:auto!important;height:643px!important;max-height:643px!important;transform:none!important}
.xs-tag{position:fixed;left:12px;top:8px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}
.xs-new{outline:3px dashed #E0452B;outline-offset:3px;border-radius:14px}
/* 날짜 칸: 체크 동그라미 자리에 들어가는 작은 날짜 (z-row 안) */
#app .z-row.af .z-rt{flex-direction:column;align-items:flex-start;gap:3px;min-width:0}#app .z-row.af .z-rt b{white-space:normal}#app .z-row.af .z-rt .s{white-space:normal}
.af-d{flex:none;width:46px;display:flex;flex-direction:column;align-items:center;line-height:1.05;margin-left:-4px}
.af-d b{font-family:var(--fd,inherit);font-size:22px;font-weight:700}
.af-d small{font-size:11.5px;color:var(--zsub,#777);font-weight:600}
.af-in{font-size:12px;font-weight:700;color:#B5562F}
.af-more{font-size:13.5px;font-weight:700;color:var(--zink,#151515);background:rgba(21,21,21,.07);border-radius:999px;padding:6px 12px}

.af-hs{display:flex;gap:10px;overflow-x:auto;margin:10px -24px 0;padding:0 24px 4px;scrollbar-width:none}
.af-hc{flex:none;width:168px;min-height:170px;border-radius:20px;background:#fff;border:1px solid rgba(21,21,21,.1);padding:14px;display:flex;flex-direction:column;gap:4px;text-align:left}
.af-hc .hdt{font-size:13px;color:#666;font-weight:600}.af-hc .hdt b{font-size:26px;color:#151515;font-family:var(--fd,inherit)}
.af-hc .l{font-size:16px;line-height:1.3}.af-hc .st{font-size:12.5px;color:#777;flex:1}.af-hc .z-act{align-self:stretch;justify-content:center}.af-hc .sp{flex:none}
.af-hc.took{background:#F3F0EA}.af-hc.cal{width:120px;align-items:center;justify-content:center;text-align:center;font-weight:700;font-size:14px;background:transparent;border-style:dashed}
.af-wide{display:flex!important;flex-direction:column;gap:8px;margin-top:14px;border-radius:24px;background:#CDE86A;padding:16px 18px;min-height:0!important}
.af-wide .r{display:flex;align-items:center;gap:14px}.af-wide .r .z-num{font-size:46px;line-height:1}.af-wide .r .t{display:flex;flex-direction:column;gap:2px}.af-wide .r .t b{font-size:18px}.af-wide .r .t small{font-size:13px;color:rgba(21,21,21,.65)}
.af-wide .r2{display:flex;justify-content:space-between;align-items:center;gap:8px}.af-wide .af-more{background:rgba(255,255,255,.55)}
.af-wait{font-size:12.5px;color:var(--zsub,#777)}
/* B안: 달력 일정 줄 오른쪽 버튼 */
.cal-ev{align-items:center}.cal-ev>div{flex:1}
.af-calbtn{flex:none;min-height:40px;padding:0 14px;border-radius:999px;font-size:14px;font-weight:700;background:rgba(21,21,21,.07);color:#151515}
.af-calbtn.solid{background:#151515;color:#fff}
.af-calbtn.line{background:transparent;border:1.5px solid rgba(21,21,21,.25);font-weight:600}
/* C안: 할 일 넣기 '누가 할까요' 두 칸 */
.af-who{display:flex;gap:8px}.af-who button{flex:1;min-height:52px;border-radius:14px;border:1.5px solid var(--line,#E7E1D6);background:#fff;font-size:15.5px;font-weight:700;color:#151515;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px}
.af-who button small{font-size:12px;font-weight:500;color:#777}
.af-who button.on{border-color:#151515;background:#151515;color:#fff}.af-who button.on small{color:rgba(255,255,255,.75)}
/* C안 가족: 오늘 화면 맨 위 부탁 카드 */
.af-card{margin-top:14px;border-radius:20px;background:#FFF1C9;padding:14px 14px 6px;display:flex;flex-direction:column}
.af-card .hd{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px}
.af-card .hd b{font-size:16.5px}.af-card .hd span{font-size:13px;color:#6B4A12}
.af-card .z-row{border-top:1px solid rgba(107,74,18,.18)}`;

/* 공용 도우미 (페이지 안에서 돌아요) */
const HELP=`
const DW=iso=>{const [y,m,d]=iso.split('-').map(Number),dt=new Date(y,m-1,d),n=Math.round((dt-startOfToday())/864e5);return {m,d,w:KD[dt.getDay()],n,lab:n===1?'내일':n===2?'모레':n+'일 뒤'};};
const soonIdx=()=>S.tasks.map((t,i)=>i).filter(i=>{const t=S.tasks[i];return !t.gone&&t.date&&t.date>isoDay(0)&&t.date<=isoDay(14);}).sort((a,b)=>S.tasks[a].date<S.tasks[b].date?-1:1);
function afRow(i,kid,mode){const t=S.tasks[i],x=DW(t.date),open=t.ask==='open',took=t.ask&&!open;
  const meta=esc((t.s||'').replace(/\\s*·\\s*/g,', '));
  const st=took?'<span class="s"><em>'+(kid&&t.ask===S.viewer?'내가':esc(josa(t.ask)))+'</em> 맡았어요</span>':open?(kid?'<span class="s af-in">'+x.lab+' · 맡을 가족을 찾아요</span>':'<span class="s af-wait">'+x.lab+' · 맡을 가족 기다리는 중</span>'):'<span class="s af-wait">'+x.lab+(meta?' · '+meta:'')+'</span>';
  const btn=kid?(open?'<button class="z-act solid">내가 할게요</button>':''):(!t.ask?'<button class="z-act quiet">부탁하기</button>':open?'<button class="z-act x-unask">취소</button>':'');
  return '<div class="z-row af"><span class="af-d"><b>'+x.d+'</b><small>'+x.m+'월 '+x.w+'</small></span><div class="z-rt"><b>'+esc(kid?t.l.replace(/^순자 님 /,'엄마 '):t.l)+'</b>'+st+'</div>'+btn+'</div>';}
const calDown=()=>[400,900,1500].forEach(t=>setTimeout(()=>{const e=document.querySelector(".sheet.show");if(e)e.scrollTop=e.scrollHeight;},t));

const NOTILE=h=>h.replace(/<button class="z-tile next"[^]*?<.button>/,'');
function abView(h){const kid=window._kid,v=window._v,list=soonIdx().filter(i=>!kid||S.tasks[i].ask),title=kid?'미리 부탁받은 일':'다가오는 일정';
  const more='<button class="af-more">달력에서 더 보기 ›</button>';let blk='';
  if(v==='v1')blk='<div class="xs-new" style="margin-top:6px"><div class="z-sec"><h2>'+title+'</h2>'+more+'</div><div class="z-list" style="margin-top:6px">'+list.map(i=>afRow(i,kid)).join('')+'</div></div>';
  if(v==='v2'){const cards=list.map(i=>{const t=S.tasks[i],x=DW(t.date),open=t.ask==='open',took=t.ask&&!open;
      const st=took?(kid&&t.ask===S.viewer?'내가':esc(josa(t.ask)))+' 맡았어요':open?(kid?'맡을 가족을 찾아요':'맡을 가족 기다리는 중'):x.lab;
      const b=kid?(open?'<button class="z-act solid">내가 할게요</button>':''):(!t.ask?'<button class="z-act quiet">부탁하기</button>':open?'<button class="z-act x-unask">취소</button>':'');
      return '<div class="af-hc '+(took?'took':'')+'"><span class="hdt"><b>'+x.d+'</b> '+x.m+'월 '+x.w+'요일</span><b class="l">'+esc(kid?t.l.replace(/^순자 님 /,'엄마 '):t.l)+'</b><span class="st">'+st+'</span>'+(b||'<span class="sp"></span>')+'</div>';}).join('');
    blk='<div class="xs-new" style="margin-top:6px"><div class="z-sec"><h2>'+title+'</h2>'+more+'</div><div class="af-hs">'+cards+'<button class="af-hc cal">달력에서<br>더 먼 날 보기 ›</button></div></div>';}
  if(v==='v3'){const wait=list.filter(i=>S.tasks[i].ask==='open').length;
    blk='<div class="xs-new" style="margin-top:2px"><button class="z-fold" aria-expanded="true"><span>'+title+' '+list.length+'개'+(wait?' · <em style="font-style:normal;color:#B5562F">'+(kid?'맡을 일 ':'기다리는 부탁 ')+wait+'</em>':'')+'</span><span class="chev up">⌄</span></button>'+list.map(i=>afRow(i,kid)).join('')+'<button class="z-fold"><span>달력에서 더 먼 날 보기</span><span>›</span></button></div>';
    return NOTILE(h).replace(/<.div>([^<]*<div class="z-bento">)/,blk+'</div>$1');}
  if(v==='v4'){const i=kid?list.find(j=>S.tasks[j].ask==='open'):list.find(j=>!S.tasks[j].ask)??list[0];const t=S.tasks[i],x=DW(t.date),n=list.length;
    const b=kid?'<button class="z-act solid">내가 할게요</button>':'<button class="z-act" style="background:#151515;color:#fff">부탁하기</button>';
    const tile='<div class="z-tile next af-wide xs-new"><span class="k">'+(kid?'엄마 부탁 · 앞으로 일정':'다가오는 일정')+'</span><div class="r"><b class="z-num">'+x.d+'<small class="z-dw">('+x.w+')</small></b><span class="t"><b>'+esc(kid?t.l.replace(/^순자 님 /,'엄마 '):t.l)+'</b><small>'+x.lab+(t.s?' · '+esc(t.s):'')+'</small></span></div><div class="r2">'+b+'<button class="af-more">'+(n>1?'2주 안 '+n+'개 · ':'')+'달력에서 모두 보기 ›</button></div></div>';
    return NOTILE(h).replace('<div class="z-bento">',tile+'<div class="z-bento">');}
  return NOTILE(h).replace('<div class="z-bento">',blk+'<div class="z-bento">');}
const tag=n=>setTimeout(()=>document.body.insertAdjacentHTML('beforeend','<span class="xs-tag">'+n+'</span>'),300);
const toView=(sel,off)=>setTimeout(()=>{const el=document.querySelector(sel),sc=document.querySelector('.scroll');if(el&&sc)sc.scrollTop=el.offsetTop-(off||120);},250);
`;
/* 시연 데이터: 오늘 할 일 4개 + 앞으로 일정 (앱 첫 상태와 같은 이름) */
const DATA=`S.done={0:true};
S.tasks=[{l:'아침 약 드리기',s:'8시 · 식후',r:'매일',alarm:'08:00',pt:1},{l:'센터 귀가 맞이',s:'4시',r:'평일마다',pt:1},{l:'내 혈압약 챙기기',s:'',r:'매일',self:true},{l:'처방약 타 오기',s:'오후 · 약국',pt:1},
  {l:'영수 님 신경과 진료',s:'세종충남대병원 · 오전 10시',r:'',date:isoDay(3),pt:1},
  {l:'김장 김치 가져다 드리기',s:'저녁',r:'',date:isoDay(5),ask:'지훈'},
  {l:'순자 님 건강검진',s:'보건소 · 오전 9시',r:'',date:isoDay(9),ask:ASK9},
  {l:'영수 님 치과 정기검진',s:'오후 2시',r:'',date:isoDay(16),pt:1}];`;

const carer=`document.body.classList.add('live');S.obDone=true;S.screen=null;S.tab='home';S.install=false;S.pushAsk=false;S.role='carer';S.me='순자';`;
const kidS=`window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.role='admin';S.viewer='지훈';S.me='순자';S.screen='child';S.ktab='home';`;


/* 변형별 오늘 화면 덮어쓰기 코드 */
function V(v,kid){const F=kid?'vKidHome':'vHome';
  return 'window._v='+JSON.stringify(v)+';window._kid='+kid+';const _h=window.'+F+';window.'+F+'=function(){return abView(_h());};';}
const SC={
 /* 지금 */
 'now-carer':['지금 · 주 간병인 오늘',carer,"const ASK9=undefined;",``,"render();toView('.z-bento',200);"],
 'now-cal':['지금 · 달력에서 날짜를 눌러도 보기만',carer,"const ASK9=undefined;",``,"S.calSel=isoDay(3);S.sheet='cal';render();calDown();"],

 /* A안 */
 'a-carer':['A안 · 오늘 화면 아래 다가오는 일정',carer,"const ASK9='open';",
   `const _h=window.vHome;window.vHome=function(){let h=_h();const rows=soonIdx().map(i=>afRow(i,false)).join('');
     return h.replace('<div class="z-bento">','<div class="xs-new" style="margin-top:6px"><div class="z-sec"><h2>다가오는 일정</h2><span>2주 안</span></div><div class="z-list" style="margin-top:6px">'+rows+'</div></div><div class="z-bento">');};`,
   "render();toView('.xs-new',150);"],
 'a-kid':['A안 · 가족 오늘 화면',kidS,"const ASK9='open';",
   `const _h=window.vKidHome;window.vKidHome=function(){let h=_h();const rows=soonIdx().filter(i=>S.tasks[i].ask).map(i=>afRow(i,true)).join('');
     return h.replace('<div class="z-bento">','<div class="xs-new" style="margin-top:6px"><div class="z-sec"><h2>미리 부탁받은 일</h2><span>2주 안</span></div><div class="z-list" style="margin-top:6px">'+rows+'</div></div><div class="z-bento">');};`,
   "render();toView('.xs-new',150);"],

 /* B안 */
 'b-carer':['B안 · 달력에서 날짜 → 부탁하기',carer,"const ASK9=undefined;",
   `const _c=window.vCal||vCal;window.vCal=vCal=function(){let h=_c();const sel=S.calSel;
     S.tasks.forEach(t=>{if(t.date!==sel)return;const b=!t.ask?'<button class="af-calbtn xs-new">부탁하기</button>':t.ask==='open'?'<button class="af-calbtn line">부탁 취소</button>':'';
       const key='<b>'+esc(t.l)+'</b>';const at=h.indexOf(key);if(at<0)return;const end=h.indexOf('</div></div>',at)+6;h=h.slice(0,end)+b+h.slice(end);});return h;};`,
   "S.calSel=isoDay(3);S.sheet='cal';render();calDown();"],
 'b-kid':['B안 · 가족 달력에서 내가 할게요',kidS,"const ASK9='open';",
   `const _c=window.vCal||vCal;window.vCal=vCal=function(){let h=_c();const sel=S.calSel;
     S.tasks.forEach(t=>{if(t.date!==sel||t.ask!=='open')return;const key='<b>'+esc(t.l)+'</b>';const at=h.indexOf(key);if(at<0)return;const end=h.indexOf('</div></div>',at)+6;h=h.slice(0,end)+'<button class="af-calbtn solid xs-new">내가 할게요</button>'+h.slice(end);});return h;};
    const _h=window.vKidHome;window.vKidHome=function(){return _h().replace('<span class="k">다가오는 일정</span>','<span class="k">다가오는 일정 <em style="font-style:normal;background:#E0452B;color:#fff;border-radius:999px;padding:1px 7px;font-size:11px">부탁 1</em></span>');};`,
   "S.calSel=isoDay(9);S.sheet='cal';render();calDown();"],

 /* C안 */
 'c-carer':['C안 · 할 일 넣을 때 누가 할까요',carer,"const ASK9=undefined;",
   `const _t=taskAddBox;taskAddBox=function(l){let h=_t(l);if(!S.adding)return h;
     const who='<div style="font-size:15px;color:var(--sub)">누가 할까요?</div><div class="af-who xs-new"><button>내가 할게요<small>내 할 일로 넣어요</small></button><button class="on">가족에게 부탁<small>넣으면 바로 알림이 가요</small></button></div>';
     h=h.replace('<div style="display:flex;gap:8px"><button class="btn line" data-act="add-cancel">','<p class="small" style="margin:-2px 2px 0;color:var(--sub)">날짜를 정한 일만 고를 수 있어요</p>'+who+'<div style="display:flex;gap:8px"><button class="btn line" data-act="add-cancel">');
     return h.replace('>추가하기<','>넣고 부탁하기<');};`,
   "S.adding=true;S.draftWho='pt';S.draft='병원 진료';S.draftTime='오전';S.draftRep='date';S.draftDate=isoDay(10);render();toView('.add-box',90);setTimeout(()=>{const sc=document.querySelector('.scroll'),b=document.querySelector('.af-who');if(sc&&b)sc.scrollTop=b.offsetTop-470;},400);"],
 'c-kid':['C안 · 가족 오늘 화면 맨 위 부탁 카드',kidS,"const ASK9='open';",
   `const _h=window.vKidHome;window.vKidHome=function(){let h=_h();const rows=soonIdx().filter(i=>S.tasks[i].ask==='open').map(i=>afRow(i,true)).join('');
     const card='<div class="af-card xs-new"><div class="hd"><b>엄마가 부탁했어요</b><span>앞으로 일정 1개</span></div>'+rows+'</div>';
     const at=h.indexOf('<h1 class="z-h');return h.slice(0,at)+card+h.slice(at);};`,
   "render();"],
 /* A+B 합친 안: 오늘 화면에는 2주 안 일정 묶음(A), 더 먼 날·지난 일은 달력에서(B). 두 곳 다 부탁하기·내가 할게요 */
 'ab-carer-home':['A+B · 오늘 화면 다가오는 일정',carer,"const ASK9='open';",
   `const _h=window.vHome;window.vHome=function(){let h=_h();const rows=soonIdx().map(i=>afRow(i,false)).join('');
     return h.replace('<div class="z-bento">','<div class="xs-new" style="margin-top:6px"><div class="z-sec"><h2>다가오는 일정</h2><button class=\"af-more\">달력에서 더 보기 ›</button></div><div class="z-list" style="margin-top:6px">'+rows+'</div></div><div class="z-bento">');};`,
   "render();toView('.xs-new',150);"],
 'ab-carer-cal':['A+B · 달력에서도 부탁하기 (2주 넘는 날)',carer,"const ASK9='open';",
   `const _c=window.vCal||vCal;window.vCal=vCal=function(){let h=_c();const sel=S.calSel;
     S.tasks.forEach(t=>{if(t.date!==sel)return;const b=!t.ask?'<button class="af-calbtn xs-new">부탁하기</button>':t.ask==='open'?'<button class="af-calbtn line">부탁 취소</button>':'';
       const key='<b>'+esc(t.l)+'</b>';const at=h.indexOf(key);if(at<0)return;const end=h.indexOf('</div></div>',at)+6;h=h.slice(0,end)+b+h.slice(end);});return h;};`,
   "S.calSel=isoDay(16);S.sheet='cal';render();calDown();"],
 'ab-kid-home':['A+B · 가족 오늘 화면 미리 부탁받은 일',kidS,"const ASK9='open';",
   `const _h=window.vKidHome;window.vKidHome=function(){let h=_h();const rows=soonIdx().filter(i=>S.tasks[i].ask).map(i=>afRow(i,true)).join('');
     return h.replace('<div class="z-bento">','<div class="xs-new" style="margin-top:6px"><div class="z-sec"><h2>미리 부탁받은 일</h2><button class=\"af-more\">달력에서 더 보기 ›</button></div><div class="z-list" style="margin-top:6px">'+rows+'</div></div><div class="z-bento">');};`,
   "render();toView('.xs-new',150);"],
 'ab-kid-cal':['A+B · 가족 달력에서도 내가 할게요',kidS,"const ASK9='open';",
   `S._ab=1;const _c=window.vCal||vCal;window.vCal=vCal=function(){let h=_c();const sel=S.calSel;
     S.tasks.forEach(t=>{if(t.date!==sel||t.ask!=='open')return;const key='<b>'+esc(t.l)+'</b>';const at=h.indexOf(key);if(at<0)return;const end=h.indexOf('</div></div>',at)+6;h=h.slice(0,end)+'<button class="af-calbtn solid xs-new">내가 할게요</button>'+h.slice(end);});return h;};`,
   "S.tasks[7].ask='open';S.calSel=isoDay(16);S.sheet='cal';render();calDown();"],
 /* A+B 변형 4가지 (12-04 사용자 'A+B의 시안 4가지'): 달력(B)은 모두 같고, 오늘 화면에서 보여 주는 모양만 달라요
    v1 목록 묶음(초록 칸 뺌) · v2 가로로 넘기는 카드 · v3 접었다 펴는 줄 · v4 초록 칸을 넓혀 가장 가까운 일정 하나 */
 'v1-carer':['1 · 목록 묶음 (초록 칸 뺌)',carer,"const ASK9='open';",V('v1',false),"render();toView('.xs-new',150);"],
 'v1-kid':['1 · 가족',kidS,"const ASK9='open';",V('v1',true),"render();toView('.xs-new',150);"],
 'v2-carer':['2 · 가로로 넘기는 카드',carer,"const ASK9='open';",V('v2',false),"render();toView('.xs-new',120);"],
 'v2-kid':['2 · 가족',kidS,"const ASK9='open';",V('v2',true),"render();toView('.xs-new',120);"],
 'v3-carer':['3 · 접었다 펴는 줄 (편 모습)',carer,"const ASK9='open';",V('v3',false),"render();toView('.xs-new',150);"],
 'v3-kid':['3 · 가족',kidS,"const ASK9='open';",V('v3',true),"render();toView('.xs-new',150);"],
 'v4-carer':['4 · 초록 칸을 넓혀 가까운 일정 하나',carer,"const ASK9='open';",V('v4',false),"render();toView('.xs-new',330);"],
 'v4-kid':['4 · 가족',kidS,"const ASK9='open';",V('v4',true),"render();toView('.xs-new',330);"],
};
const R=ROOT.split(path.sep).join('/');
for(const [k,[name,who,pre,over,act]] of Object.entries(SC)){
  const js=`${who}${HELP}${pre}${DATA}${over}${act}tag(${JSON.stringify(name)});`;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}.html`),html);}
console.log(Object.keys(SC).join(' '));
