/* 가족 '오늘' 화면 오른쪽 위 동그란 버튼 시안 (2026-12-03). node docs/kid-me-btn/make.js → out/*.html → 헤드리스
   now = 지금(눌러도 반응 없음) · a = (가) 누르면 가족 설정 시트 · b = (나) 버튼 빼기. 앱 코드는 바꾸지 않아요 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const base=`*{animation-duration:0s!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}
.xs-tag{position:fixed;left:12px;bottom:8px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}
.xs-ring{outline:3px dashed #E0452B;outline-offset:4px}`;
const SC={
 now:['지금 · 눌러도 반응 없음',"setTimeout(()=>{const b=document.querySelector('.z-me');b&&b.classList.add('xs-ring');},200);"],
 a:['(가) 누르면 설정이 열려요',"S.sheet='set';render();"],
 b:['(나) 버튼을 빼요',"setTimeout(()=>{const b=document.querySelector('.z-me');b&&b.remove();},200);"],
};
const R=ROOT.split(path.sep).join('/');
for(const [k,[name,act]] of Object.entries(SC)){
  const js=`window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.role='admin';S.viewer=S.viewer||'지훈';S.screen='child';S.ktab=(new URLSearchParams(location.search).get('t')||'home');render();
    ${act}
    setTimeout(()=>document.body.insertAdjacentHTML('beforeend','<span class="xs-tag">${name}</span>'),300);`;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}.html`),html);}
console.log('ok');
