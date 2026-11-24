/* 시계 줄·홈 막대 쪽 스크롤 영역 시안 (2026-11-24). node docs/scroll-edge/make.js → out/*.html → 헤드리스로 찍어 compare.html 로 묶어요.
   ?demo 화면에 아이폰 홈 화면 앱(시계 글자 흰색, 위 47px·아래 34px 안전 여백)을 흉내 내는 CSS 를 덧씌워요. 앱 코드는 바꾸지 않아요 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const TOP=47,BOT=34; /* 다이내믹 아일랜드 아이폰 안전 여백(대략) */
const base=`*{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition:none!important}
#gtSplash{display:none!important}.sbar{display:none!important}body{display:block!important;margin:0;background:#91AFA5}
.phone{width:390px!important;height:844px!important;border-radius:0!important;box-shadow:none!important;transform:none!important}
nav{margin-bottom:${BOT+12}px!important}nav::after{display:none!important}
.xs-st{position:absolute;left:0;right:0;top:0;height:${TOP}px;z-index:90;display:flex;align-items:center;justify-content:space-between;padding:6px 34px 0 40px;color:#fff;font:600 16px/1 -apple-system,'Pretendard',sans-serif;pointer-events:none}
.xs-isl{position:absolute;left:50%;top:11px;width:122px;height:35px;margin-left:-61px;border-radius:20px;background:#000;z-index:91}
.xs-home{position:absolute;left:50%;bottom:8px;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:#151515;z-index:91}
.xs-tag{position:absolute;left:12px;bottom:${BOT+100}px;z-index:92;background:#151515;color:#fff;font:800 13px Pretendard,sans-serif;padding:6px 11px;border-radius:11px}`;
const V={
 now:`#app{padding-top:${TOP+28}px!important}`, /* 지금: 틀(#app) 위 여백 → 스크롤 영역이 시계 줄 아래에서 시작, 아래는 탭 바 근처에서 끝 */
 b:`#app{padding-top:0!important}html body #app>.scroll.z{padding-top:${TOP+28+4}px!important;margin-bottom:calc(-1 * 72px - ${BOT+12}px)!important;padding-bottom:calc(72px + ${BOT+12+24}px)!important}`,
 a:`#app{padding-top:0!important}html body #app>.scroll.z{padding-top:${TOP+28+4}px!important;margin-bottom:calc(-1 * 72px - ${BOT+12}px)!important;padding-bottom:calc(72px + ${BOT+12+24}px)!important;
   -webkit-mask-image:linear-gradient(to bottom,transparent 0,transparent ${TOP-6}px,#000 ${TOP+30}px);mask-image:linear-gradient(to bottom,transparent 0,transparent ${TOP-6}px,#000 ${TOP+30}px)}`,
};
const NAME={now:'지금',a:'A안',b:'B안'};
for(const [k,css] of Object.entries(V))for(const sc of [0,45]){
  const js=`S.obDone=true;S.screen=null;S.tab='rest';render();setTimeout(()=>{const app=document.getElementById('app'),nv=app.querySelector('nav');app.style.setProperty('--navh',nv.offsetHeight+'px');
    app.insertAdjacentHTML('beforeend','<div class="xs-st"><span>14:04</span><span>5G ▮</span></div><i class="xs-isl"></i><i class="xs-home"></i><span class="xs-tag">${NAME[k]}</span>');
    const go=()=>{const s=app.querySelector('.scroll');s.scrollTop=${sc==='end'?'99999':sc};};go();setTimeout(go,1500);setTimeout(go,3000);},300);`;
  const html=src.replace('<head>',`<head><base href="file:///${ROOT.replace(/\\/g,'/')}/">`).replace('</head>',`<style>${base}${css}${sc?'html body #app>.scroll.z>*{translate:0 -'+sc+'px}':''}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.title='ERR '+e.message}},1200);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}-${sc}.html`),html);}
console.log('ok');
