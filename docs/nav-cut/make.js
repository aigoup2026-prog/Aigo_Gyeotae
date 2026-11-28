/* 아이폰 홈 화면 앱 맨 아래 잘림 해결 시안 (2026-11-28). node docs/nav-cut/make.js → out/*.html → 헤드리스
   측정값 그대로 흉내: 화면 393×793, 안전 여백 위 0·아래 34, 홈 화면 앱(위 여백 +28). 가족 화면, 돌보시는 분 = 부모님(탭 이름 '유은경 님 마음').
   지금 / A(스크롤 영역을 화면 끝까지, 탭 바는 위에 떠 있게) / A+C1(탭 이름 '마음') / A+C2(이름 그대로 작게 한 줄). 앱 코드는 바꾸지 않아요 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const base=`*{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}#gtSplash{display:none!important}
html,body{width:393px!important;height:793px!important;overflow:hidden!important}body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}
.xs-home{position:fixed;left:50%;bottom:8px;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:#151515;z-index:2147483000}
.xs-tag{position:fixed;left:12px;top:6px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}
.xs-line{position:fixed;left:0;right:0;height:0;border-top:2px dashed #E0452B;z-index:2147483000}`;
/* A: 탭 바를 앱 틀 맨 아래에 띄우고, 스크롤 영역은 틀 끝까지 */
const A=`body.live #app>nav{position:absolute;left:0;right:0;bottom:0;z-index:5}
body.live #app>.scroll:has(+nav),body.live #app.t-flat>.scroll:has(+nav){margin-bottom:0!important;padding-bottom:calc(150px + 34px)!important}`;
const C1=`/* 탭 이름: 이름이 붙어 길어지면 '마음'만 */`;
const C2=`#app nav button{white-space:nowrap}#app nav button.knm{font-size:11px!important;letter-spacing:-.6px!important}`;
const V={now:['',''],a:[A,''],c1:[A+C1,'c1'],c2:[A+C2,'c2']};
const NAME={now:'지금',a:'A',c1:'A+C1',c2:'A+C2'};
const R=ROOT.split(path.sep).join('/');
for(const [k,[css,c]] of Object.entries(V))for(const tab of ['mind','home']){
  const js=`document.body.classList.add('live');document.documentElement.classList.add('pwa');S.obDone=true;S.pRel='부모님';S.pt='유은경';S.me='유은경';S.viewer='오승재';S.screen='child';S.ktab='${tab}';S.install=false;S.pushAsk=false;render();
   setTimeout(()=>{const b=[...document.querySelectorAll('#app nav button')].find(x=>/마음/.test(x.textContent));
     if(b&&'${c}'==='c1'){[...b.childNodes].forEach(n=>{if(n.nodeType===3&&/마음/.test(n.textContent))n.textContent='마음';});}
     if(b&&'${c}'==='c2')b.classList.add('knm');
     const sc=document.querySelector('#app>.scroll');sc.scrollTop=sc.scrollHeight-sc.clientHeight-120;
     setTimeout(()=>{const r=sc.getBoundingClientRect();document.body.insertAdjacentHTML('beforeend','<i class="xs-line" style="top:'+(Math.round(r.bottom)-1)+'px"></i><i class="xs-home"></i><span class="xs-tag">${NAME[k]}</span>');},200);},400);`;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}${css}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}-${tab}.html`),html);}
console.log('ok');
