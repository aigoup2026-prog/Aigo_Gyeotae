/* 며칠 뒤 일정 부탁하기 — '지금 디자인을 최대한 그대로' 4안 (2026-12-04 사용자 요청). 앱 코드는 바꾸지 않아요.
   node docs/ask-future/make-w.js → out/w*.html → 헤드리스 (make.sh 가 out/*.html 전부 찍어요)
   w1 초록 칸 오른쪽 위에 작은 '부탁하기' 알약       · 달력 일정 줄에 작은 버튼
   w2 오늘 화면은 그대로, 달력 일정 줄에만 버튼       · 가족 초록 칸에 '부탁 1' 표시
   w3 '다 한 일 1개' 와 같은 접는 줄 '다가오는 일정 3개' · 달력 일정 줄에 작은 버튼
   w4 오늘 화면 그대로, 달력 일정 줄을 누르면 그 줄 안에 버튼이 펼쳐져요(평소 달력 모양 그대로)
   화면 쪽 코드는 진짜 함수로 쓰고 toString 으로 넣어요(따옴표·역슬래시 꼬임 방지) */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const css=`*{animation-duration:0s!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}
.sheet.cal.show{top:150px!important;bottom:auto!important;height:643px!important;max-height:643px!important;transform:none!important}
.xs-tag{position:fixed;left:12px;top:8px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}
.xs-new{outline:3px dashed #E0452B;outline-offset:3px;border-radius:14px}
#app .z-row.af .z-rt{flex-direction:column;align-items:flex-start;gap:3px;min-width:0}#app .z-row.af .z-rt b,#app .z-row.af .z-rt .s{white-space:normal}
.af-d{flex:none;width:46px;display:flex;flex-direction:column;align-items:center;line-height:1.05;margin-left:-4px}.af-d b{font-size:22px;font-weight:700}.af-d small{font-size:11.5px;color:var(--zsub,#777);font-weight:600}
.af-st{font-size:12.5px;color:var(--zsub,#777)}.af-in{font-size:12.5px;font-weight:700;color:#B5562F}
.cal-ev{align-items:center}.cal-ev>div{flex:1}
.af-calbtn{flex:none;min-height:38px;padding:0 13px;border-radius:999px;font-size:13.5px;font-weight:700;background:rgba(21,21,21,.07);color:#151515}
.af-calbtn.solid{background:#151515;color:#fff}.af-calbtn.line{background:transparent;border:1.5px solid rgba(21,21,21,.25);font-weight:600}
.af-pill{position:static;margin-top:5px;padding:5px 10px;border-radius:999px;font-size:12.5px;font-weight:700;background:rgba(255,255,255,.7);color:#151515}
.af-pill.solid{background:#151515;color:#fff}
.af-badge{font-style:normal;background:#E0452B;color:#fff;border-radius:999px;padding:1px 7px;font-size:11px;margin-left:4px;opacity:1}
.cal-ev.af-open{flex-wrap:wrap;border:1.5px solid #151515}.cal-ev .af-exp{flex-basis:100%;display:flex;gap:8px;margin-top:4px}.cal-ev .af-exp .btn{min-height:46px;font-size:15px}`;

/* ── 화면 안에서 돌 함수 ── */
function page(V,KID,TAG){
  const DW=iso=>{const [y,m,d]=iso.split('-').map(Number),dt=new Date(y,m-1,d),n=Math.round((dt-startOfToday())/864e5);return {m,d,w:KD[dt.getDay()],n,lab:n===1?'내일':n===2?'모레':n+'일 뒤'};};
  const name=t=>esc(KID?t.l.replace(/^순자 님 /,'엄마 '):t.l);
  const soon=()=>S.tasks.map((t,i)=>i).filter(i=>{const t=S.tasks[i];return !t.gone&&t.date&&t.date>isoDay(0)&&t.date<=isoDay(14)&&(!KID||t.ask);}).sort((a,b)=>S.tasks[a].date<S.tasks[b].date?-1:1);
  function row(i){const t=S.tasks[i],x=DW(t.date),open=t.ask==='open',took=t.ask&&!open,meta=esc((t.s||'').replace(/\s*·\s*/g,', '));
    const st=took?`<span class="s"><em>${KID&&t.ask===S.viewer?'내가':esc(josa(t.ask))}</em> 맡았어요</span>`:open?(KID?`<span class="s af-in">${x.lab} · 맡을 가족을 찾아요</span>`:`<span class="s af-st">${x.lab} · 맡을 가족 기다리는 중</span>`):`<span class="s af-st">${x.lab}${meta?' · '+meta:''}</span>`;
    const b=KID?(open?'<button class="z-act solid">내가 할게요</button>':''):(!t.ask?'<button class="z-act quiet">부탁하기</button>':open?'<button class="z-act x-unask">취소</button>':'');
    return `<div class="z-row af"><span class="af-d"><b>${x.d}</b><small>${x.m}월 ${x.w}</small></span><div class="z-rt"><b>${name(t)}</b>${st}</div>${b}</div>`;}
  const TILE=/<button class="z-tile next"[^]*?<\/button>/;
  /* 달력 일정 줄 버튼 (w1·w2·w3: 오른쪽 작은 버튼 / w4: 누른 줄만 펼침) */
  const _c=window.vCal||vCal;window.vCal=vCal=function(){let h=_c();const sel=S.calSel;
    S.tasks.forEach(t=>{if(t.date!==sel)return;const key='<b>'+esc(t.l)+'</b>',at=h.indexOf(key);if(at<0)return;
      const st=h.lastIndexOf('<div class="cal-ev">',at),end=h.indexOf('</div></div>',at)+6;
      if(V==='w4'){if(KID?t.ask!=='open':t.ask)return;
        const exp=KID?'<div class="af-exp xs-new"><button class="btn primary">내가 할게요</button></div>':'<div class="af-exp xs-new"><button class="btn primary">가족에게 부탁하기</button></div>';
        h=h.slice(0,st)+'<div class="cal-ev af-open">'+h.slice(st+20,end)+exp+h.slice(end);return;}
      const b=KID?(t.ask==='open'?'<button class="af-calbtn solid xs-new">내가 할게요</button>':''):(!t.ask?'<button class="af-calbtn xs-new">부탁하기</button>':t.ask==='open'?'<button class="af-calbtn line">부탁 취소</button>':'');
      h=h.slice(0,end)+b+h.slice(end);});return h;};
  /* 오늘 화면 */
  const F=KID?'vKidHome':'vHome',_h=window[F];
  window[F]=function(){let h=_h();
    if(V==='w1'){if(!KID)return h.replace(TILE,m=>m.replace('</button>','<span class="af-pill xs-new">부탁하기</span></button>'));
      const i=soon().find(j=>S.tasks[j].ask==='open'),t=S.tasks[i],x=DW(t.date);
      return h.replace(TILE,`<button class="z-tile next"><span class="k">엄마 부탁</span><b class="z-num">${x.d}<small class="z-dw">(${x.w})</small></b><span class="go">${x.lab} ${name(t)}</span><span class="af-pill solid xs-new">내가 할게요</span></button>`);}
    if(V==='w2'){if(!KID)return h;return h.replace('<span class="k">다가오는 일정</span>','<span class="k">다가오는 일정<em class="af-badge xs-new">부탁 1</em></span>');}
    if(V==='w3'){const L=soon(),wait=L.filter(i=>S.tasks[i].ask==='open').length,open=KID||window._w3open;
      const fold=`<button class="z-fold xs-new" aria-expanded="${!!open}"><span>${KID?'미리 부탁받은 일':'다가오는 일정'} ${L.length}개${wait?` <i class="z-sd am" aria-hidden="true"></i>`:''}</span><span class="chev ${open?'up':''}">⌄</span></button>${open?L.map(row).join(''):''}`;
      const at=KID?h.indexOf('<button class="z-fold" data-act="kslots"'):h.search(/<\/div>\s*<div class="z-bento">/);
      return h.slice(0,at)+fold+h.slice(at);}
    return h;};
  render();
  if(S.sheet==='cal')[400,900].forEach(t=>setTimeout(()=>{const e=document.querySelector('.sheet.show');if(e)e.scrollTop=e.scrollHeight;},t));
  else setTimeout(()=>{const el=document.querySelector('.xs-new'),sc=document.querySelector('.scroll');if(el&&sc)sc.scrollTop=el.getBoundingClientRect().top+sc.scrollTop-430;},250);
  setTimeout(()=>document.body.insertAdjacentHTML('beforeend','<span class="xs-tag">'+TAG+'</span>'),300);
}
function setup(KID,ASK9,ASK16){
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.me='순자';
  if(KID){S.role='admin';S.viewer='지훈';S.screen='child';S.ktab='home';}else{S.role='carer';S.screen=null;S.tab='home';}
  S.done={0:true};
  S.tasks=[{l:'아침 약 드리기',s:'8시 · 식후',r:'매일',alarm:'08:00',pt:1},{l:'센터 귀가 맞이',s:'4시',r:'평일마다',pt:1},{l:'내 혈압약 챙기기',s:'',r:'매일',self:true},{l:'처방약 타 오기',s:'오후 · 약국',pt:1},
    {l:'영수 님 신경과 진료',s:'세종충남대병원 · 오전 10시',r:'',date:isoDay(3),pt:1},
    {l:'김장 김치 가져다 드리기',s:'저녁',r:'',date:isoDay(5),ask:'지훈'},
    {l:'순자 님 건강검진',s:'보건소 · 오전 9시',r:'',date:isoDay(9),ask:ASK9},
    {l:'영수 님 치과 정기검진',s:'오후 2시',r:'',date:isoDay(16),pt:1,ask:ASK16}];}

const SC=[ /* [파일, 안, 가족?, 달력 날짜(없으면 오늘 화면), 이름] */
 ['w1-home','w1',0,null,'1 · 초록 칸에 작은 부탁하기'],['w1-cal','w1',0,3,'1 · 달력 일정 줄에도'],['w1-kid','w1',1,null,'1 · 가족 초록 칸에 내가 할게요'],
 ['w2-home','w2',0,null,'2 · 오늘 화면은 그대로'],['w2-cal','w2',0,3,'2 · 달력 일정 줄에만 부탁하기'],['w2-kid','w2',1,9,'2 · 가족 달력에서 내가 할게요'],
 ['w3-home','w3',0,null,'3 · 다가오는 일정 접는 줄 (접힌 모습)'],['w3-open','w3',0,null,'3 · 누르면 펴져요'],['w3-kid','w3',1,null,'3 · 가족 미리 부탁받은 일'],
 ['w4-home','w4',0,null,'4 · 오늘 화면은 그대로'],['w4-cal','w4',0,3,'4 · 달력 일정 줄을 누르면 펼쳐져요'],['w4-kid','w4',1,9,'4 · 가족 달력 줄 눌렀을 때'],
];
const R=ROOT.split(path.sep).join('/');
for(const [f,v,kid,cal,tag] of SC){
  const ask9=kid||v!=='w4'&&f!=='w2-cal'?'open':undefined;
  const js=`(${setup})(${kid},${JSON.stringify(ask9)},undefined);${f==='w3-open'?'window._w3open=1;':''}${cal!=null?`S.calSel=isoDay(${cal});S.sheet='cal';`:''}(${page})(${JSON.stringify(v)},${!!kid},${JSON.stringify(tag)});`;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${css}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${f}.html`),html);}
console.log(SC.map(x=>x[0]).join(' '));
