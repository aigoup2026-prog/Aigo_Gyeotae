/* 부탁 읽음 표시 동그라미(이름 첫 글자) 시안 (2026-12-05). 앱 코드는 바꾸지 않아요. node make.js → out/*.html → make.sh */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const base=`*{animation:none!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}
.xs-tag{position:fixed;left:12px;top:8px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}`;
/* 팀 시연판(gyeote_demo.html 1474~1482) 부탁 진행 모양 — 우리 앱에 빠져 있는 것 */
const TEAM=`.ak-st{display:inline-flex;align-items:center;gap:7px;color:var(--sub);font-weight:700}
.ak-dots{display:inline-flex;flex:none}.ak-st>span:last-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.ak-st{max-width:100%}
.ak-dots i{width:19px;height:19px;border-radius:50%;margin-left:-6px;border:2px solid var(--card);display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:9.5px;font-weight:900;color:#fff;background:#CFC8BD}
.ak-dots i:first-child{margin-left:0}
.ak-dots i.on.m{background:#4F6E8C}.ak-dots i.on.j{background:#A06A6A}.ak-dots i.on.h{background:#7C6A93}.ak-dots i.on:not(.m):not(.j):not(.h){background:#6E7D8C}`;
const V={
 o0:['지금 (고치기 전)',''],
 oA:['A 팀 원본 그대로 (작은 동그라미 16px)',TEAM],
 oB:['B 동그라미 조금 크게 (20px · 글자 11px)',TEAM+`.z-rt .ak-dots i{width:20px!important;height:20px!important;font-size:11px!important;margin-left:-5px}.z-rt .ak-dots i:first-child{margin-left:0}.z-rt .ak-st{gap:7px!important}`],
 oC:['C 동그라미 빼고 글자만',`.z-rt .ak-dots{display:none!important}`],
 oD:['D 글자 없는 색 점',TEAM+`.z-rt .ak-dots i{width:9px!important;height:9px!important;font-size:0!important;border:0!important;margin-left:3px!important}.z-rt .ak-dots i:first-child{margin-left:0!important}.z-rt .ak-dots i:not(.on){background:transparent!important;box-shadow:inset 0 0 0 1.5px #B5ADA0}`],
};
function setup(KID,TAG){
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};
  if(window.DB)DB.readAsk=null;
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.pt='kyn';S.mindShare=false;S.minds=[];S.slots=[];S.cheers=[];
  Object.keys(FAM).forEach(k=>delete FAM[k]);
  if(KID){FAM.m={rel:'자녀',c:'m',role:'admin'};S.me='엄마';S.role='admin';S.viewer='m';S.screen='child';S.ktab='home';
    S.tasks=[{id:'t1',l:'병원 가기',k:'hosp',ask:'open',reads:['m'],date:isoDay(0)}];}
  else{FAM.m={rel:'자녀',c:'m',role:'admin'};FAM['민지']={rel:'딸',c:'j',role:'admin'};FAM['현우']={rel:'아들',c:'h',role:'admin'};
    S.me='순자';S.role='carer';S.screen=null;S.tab='home';
    S.tasks=[{id:'t1',l:'병원 가기',k:'hosp',ask:'open',reads:['m'],date:isoDay(0)},{id:'t2',l:'약 타 오기',k:'med',ask:'open',reads:['m','민지','현우'],date:isoDay(0)},{id:'t3',l:'장보기',k:'etc',ask:'open',reads:[],date:isoDay(0)}];}
  S.done={};render();
  setTimeout(()=>document.body.insertAdjacentHTML('beforeend','<span class="xs-tag">'+TAG+'</span>'),300);}
const R=ROOT.split(path.sep).join('/');
for(const [k,[n,c]] of Object.entries(V))for(const kid of [1,0]){
  const tag=n+(kid?' · 가족(1명)':' · 주 간병인(3명)');
  const js=`(${setup})(${kid},${JSON.stringify(tag)});`;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}${c}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}-${kid?'kid':'carer'}.html`),html);}
