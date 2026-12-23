/* 쉬는 날 이름 바뀌기 전·후 (2026-12-05). 앱 코드는 바꾸지 않아요.
   node make.js → out/*.html → make.sh 가 헤드리스로 찍어요. 전 = 커밋 7cc8af5 의 index.html(out/_before.src), 후 = 지금 index.html */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const fix=s=>s.split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const SRC={a:fix(fs.readFileSync(path.join(OUT,'_before.src'),'utf8')),b:fix(fs.readFileSync(path.join(ROOT,'index.html'),'utf8'))};
const css=`*{animation:none!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}
.sheet.cal.show{top:150px!important;bottom:auto!important;height:643px!important;max-height:643px!important;transform:none!important}`;
function setup(KID){
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.me='서연';S.pt='영수';S.grade='3~5등급';S.needs=['치매·기억력','약 챙기기'];
  S.tasks=[];S.slots=[];S.restUsed=3;S.rest={kind:0,date:1,sent:false,asked:true};S.mindShare=true;
  const now=Date.now();S.minds=[[-3,.6],[-2,.2],[-1,.5]].map(([n,v])=>({d:isoDay(n),v,at:now+n*864e5}));
  const r=restDate();S.restReq={dateLabel:r.d,ts:r.ts,kind:0,by:null,steps:[null,null,null,null],org:'',self:false};
  if(KID){S.role='admin';S.viewer='지훈';S.screen='child';S.ktab='home';}else{S.role='carer';S.screen=null;S.tab='home';}}
function shot(POS){render();const go=()=>{const sc=[...document.querySelectorAll('#app .scroll')].pop();if(sc&&POS==='bottom')sc.scrollTop=sc.scrollHeight;const e=document.querySelector('.sheet.show');if(e)e.scrollTop=e.scrollHeight;};[200,700,1300,2000,3000].forEach(t=>setTimeout(go,t));}
const SC=[
 ['c-home',0,"",0],
 ['c-cal',0,"S.calSel=restDate().ts?isoDay(Math.round((restDate().ts-startOfToday())/864e5)):isoDay(1);S.sheet='cal';",0],
 ['k-cal',1,"S.calSel=isoDay(Math.round((restDate().ts-startOfToday())/864e5));S.sheet='cal';",0],
 ['k-mind',1,"S.ktab='mind';",'bottom'],
];
const R=ROOT.split(path.sep).join('/');
for(const v of ['a','b'])for(const [f,kid,pre,pos] of SC){
  const H=793;const js=`(${setup})(${kid});${pre}(${shot})(${JSON.stringify(pos)});`;
  fs.writeFileSync(path.join(OUT,`${v}-${f}.html`),SRC[v].replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${css.split('793px').join(H+'px')}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`));}
console.log(SC.length*2);
