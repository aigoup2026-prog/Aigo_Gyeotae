/* 할 일 넣기 칩 가운데 모음 시안 (2026-11-29). node docs/chip-center/make.js → out/*.html → 헤드리스
   아이폰 홈 화면 앱 크기(393×793, 아래 여백 34). 지금 / A 가운데 정렬 / B 같은 폭 칸(한 줄 꽉) / C 가운데 + 제목도 가운데. 보통·큰 글자 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const base=`*{animation-duration:0s!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}
.xs-tag{position:fixed;left:12px;top:6px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}`;
const A=`.add-box .sugs{justify-content:center}.add-box .tm-row{justify-content:center}.add-box .tm-row .sugs{justify-content:center}`;
const B=`.add-box>.sugs,.add-box .tm-row>.sugs{display:grid!important;grid-auto-flow:row;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:8px}
.add-box>.sugs .sug,.add-box .tm-row .sug{width:100%;justify-content:center;text-align:center;padding-left:4px;padding-right:4px}
.add-box .tm-row{display:grid!important;grid-template-columns:1fr;gap:8px}.add-box .tm-row .tm-pick{flex:none;width:100%}`;
const C=A+`.add-box>div[style*="font-size:17px"],.add-box>div[style*="font-size:15px"]{text-align:center}`;
const V={now:['',"지금"],a:[A,"A · 가운데 정렬"],b:[B,"B · 같은 폭 칸"],c:[C,"C · 가운데 + 제목도"],applied:['',"적용됨(앱 코드)"]};   /* applied = 앱에 넣은 뒤 그대로 */
const R=ROOT.split(path.sep).join('/');
for(const [k,[css,tag]] of Object.entries(V))for(const big of [false,true]){
  const js=`document.body.classList.add('live');S.obDone=true;S.screen=null;S.tab='home';S.install=false;S.pushAsk=false;S.big=${big};S.adding=true;S.draft='약 먹기';S.draftTime='점심';S.draftClock='';S.draftRep=(location.hash==='#wk'?'weekly':'once');S.draftDays=(location.hash==='#wk'?['월','수']:[]);render();
    setTimeout(()=>{const b=document.querySelector('.add-box');b&&b.scrollIntoView({block:'start'});document.querySelector('#app>.scroll').scrollTop-=12;document.body.insertAdjacentHTML('beforeend','<span class="xs-tag">${tag}${big?' · 큰 글자':''}</span>');},300);`;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}${css}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}-${big?'big':'n'}.html`),html);}
console.log('ok');
