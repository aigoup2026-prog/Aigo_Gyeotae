/* 가족 '다가오는 일정' 칸의 '부탁 N' 표시 — 위치·색 시안 5개 (2026-12-05). 앱 코드는 바꾸지 않아요. node make.js → out → make.sh */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const SRC=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const css=`*{animation:none!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}
.xs-tag{position:fixed;left:12px;top:8px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}
#app .z-tile.next{position:relative}
.b1{position:absolute;right:12px;top:14px;display:inline-flex;align-items:center;gap:3px;padding:2px 7px;border-radius:999px;background:#151515;color:#fff;font:700 11px var(--fb,Pretendard);font-style:normal;white-space:nowrap;vertical-align:1px}
.b1 i{width:5px;height:5px;border-radius:50%;background:#FF6A4D}
.b2{position:absolute;left:-6px;top:-8px;min-width:26px;height:26px;padding:0 7px;border-radius:13px;background:#E0452B;color:#fff;font:800 13px var(--fb,Pretendard);display:flex;align-items:center;justify-content:center;border:2.5px solid #FAFAF7;font-style:normal}
.b3{white-space:nowrap;display:inline-flex;align-items:center;gap:4px;margin-top:8px;padding:6px 11px;border-radius:999px;background:#fff;color:#1F2430;font:700 12.5px var(--fb,Pretendard);font-style:normal;align-self:flex-start}
.b3 i{width:7px;height:7px;border-radius:50%;background:#E0452B}
.b4{display:block;margin:10px -16px -16px;padding:8px 14px;background:#2F5B2A;color:#fff;font:700 12.5px var(--fb,Pretendard);border-radius:0 0 22px 22px;font-style:normal;text-align:left}
#app .z-tile.next.has4{padding-bottom:44px!important}
.b5{display:inline-flex;align-items:center;margin-left:8px;padding:3px 9px;border-radius:999px;background:#fff;border:2px solid #E0452B;color:#C23A22;font:800 12px var(--fb,Pretendard);font-style:normal;vertical-align:6px;white-space:nowrap}`;
function setup(V,TAG){
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.me='순자';S.pt='영수';S.mindShare=true;
  Object.keys(FAM).forEach(k=>delete FAM[k]);FAM['지훈']={rel:'아들',c:'h',role:'admin'};
  S.role='admin';S.viewer='지훈';S.screen='child';S.ktab='home';
  S.tasks=[{l:'처방약 타 오기',s:'오후 · 약국'},{l:'신경과 진료',s:'오전 10시',date:isoDay(3)},{l:'건강검진 같이 가기',s:'보건소',date:isoDay(9),ask:'open'}];S.slots=[];S.done={};render();
  const tile=document.querySelector('#app .z-tile.next'),bd=tile.querySelector('.cal-badge');
  if(V!=='now'&&bd)bd.remove();
  if(V==='v1')tile.insertAdjacentHTML('beforeend','<em class="b1"><i></i>부탁 1</em>');
  if(V==='v2')tile.insertAdjacentHTML('beforeend','<em class="b2">1</em>');
  if(V==='v3')tile.insertAdjacentHTML('beforeend','<em class="b3"><i></i>부탁 1개 보기</em>');
  if(V==='v4'){tile.classList.add('has4');tile.insertAdjacentHTML('beforeend','<em class="b4">엄마 부탁 1개 기다려요</em>');}
  if(V==='v5')tile.querySelector('.z-num').insertAdjacentHTML('beforeend','<em class="b5">부탁 1</em>');
  setTimeout(()=>{const sc=[...document.querySelectorAll('#app .scroll')].pop();if(sc)sc.scrollTop=0;document.body.insertAdjacentHTML('beforeend','<span class="xs-tag">'+TAG+'</span>');},300);}
const V={now:'지금',v1:'1 칸 오른쪽 위 검은 알약',v2:'2 칸 왼쪽 위 빨간 숫자 (알림처럼)',v3:'3 아래에 흰 알약',v4:'4 칸 아래 진한 초록 띠',v5:'5 날짜 옆 빨간 테두리 (달력 원과 같은 색)'};
const R=ROOT.split(path.sep).join('/');
for(const [k,n] of Object.entries(V)){const js=`(${setup})(${JSON.stringify(k)},${JSON.stringify(n)});`;
  fs.writeFileSync(path.join(OUT,`${k}.html`),SRC.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${css}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`));}
