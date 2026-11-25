/* 쉼 탭 날짜 ↔ 마음 날씨 여백 시안 (2026-11-24). node docs/rest-gap/make.js → out/*.html → 헤드리스로 찍어 compare.html 로 묶어요.
   ?demo 화면에 아이폰 홈 화면 앱(393×793, 시계 줄 default) 크기를 흉내 내는 CSS 를 덧씌워요. 앱 코드는 바꾸지 않아요 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const base=`*{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}
#gtSplash{display:none!important}.sbar{display:none!important}body{margin:0;display:block!important;padding:0!important}.phone{margin:0!important;left:0!important;position:relative!important}
.phone{width:393px!important;height:793px!important;border-radius:0!important;box-shadow:none!important;transform:none!important}
nav{margin-bottom:46px!important}nav::after{display:none!important}
.xs-home{position:absolute;left:50%;bottom:8px;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:#151515;z-index:91}
.xs-tag{position:absolute;left:50%;transform:translateX(-50%);top:4px;z-index:92;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}`;
const V={
 now:'',
 a:`#app .z-mind .z-pre{margin-top:20px!important}`,
 b:`#app .z-mind .z-pre{margin-top:48px!important}`,
 c:`#app .z-mind .z-pre{margin-top:20px!important}#app .z-mind .z-word{font-size:118px!important;margin:10px 0 8px -4px!important}#app .z-mind .z-data{margin-top:30px!important}#app .z-mind .z-dr{min-height:54px!important}`,
};
const NAME={now:'지금',a:'A',b:'B',c:'C'};
for(const [k,css] of Object.entries(V)){
  const js=`S.obDone=true;S.screen=null;S.tab='rest';if(location.hash==='#rain'){S.mindEdit=true;S.mindDraft=.08;}render();setTimeout(()=>{const app=document.getElementById('app');
    app.insertAdjacentHTML('beforeend','<i class="xs-home"></i><span class="xs-tag">${NAME[k]}</span>');},300);`;
  const html=src.replace('<head>',`<head><base href="file:///${ROOT.split(path.sep).join('/')}/">`).replace('</head>',`<style>${base}${css}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.title='ERR '+e.message}},1200);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}.html`),html);}
console.log('ok');
