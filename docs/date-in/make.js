/* 쉼 '다른 날' 날짜 칸 고친 전·후 (2026-12-05). node docs/date-in/make.js → out/*.html → 헤드리스 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const load=f=>fs.readFileSync(f,'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const load2=s=>s.split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const SRC={before:load2(require('child_process').execSync('git show 9094b8f~1:index.html',{cwd:ROOT,maxBuffer:1e8}).toString()),after:load(path.join(ROOT,'index.html'))};
const css=`*{animation:none!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}
.xs-tag{position:fixed;left:12px;top:8px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}`;
function setup(KID,TAG){
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.me='순자';S.pt='영수';S.grade='3~5등급';S.needs=['치매·기억력'];
  S.restUsed=3;S.rest={kind:0,date:1,sent:false,asked:false,showDateIn:true};S.restReq=null;S.restPop=false;S.mindShare=true;
  if(KID){S.role='admin';S.viewer='지훈';S.screen=null;S.tab='rest';S.from='child';}else{S.role='carer';S.screen=null;S.tab='rest';S.from=null;S.restOpen=true;}
  render();
  const go=()=>{const el=document.getElementById('restDateIn');if(el)el.scrollIntoView({block:'center'});};
  [200,700,1300].forEach(t=>setTimeout(go,t));
  setTimeout(()=>document.body.insertAdjacentHTML('beforeend','<span class="xs-tag">'+TAG+'</span>'),300);}
const JOBS=[['carer-before','before',0,'주 간병인 · 전 (빈칸)'],['carer-after','after',0,'주 간병인 · 후 (3일 뒤)'],['family-before','before',1,'가족 · 전 (빈칸)'],['family-after','after',1,'가족 · 후 (3일 뒤)']];
const R=ROOT.split(path.sep).join('/');
for(const [f,v,kid,tag] of JOBS){
  const js=`(${setup})(${kid},${JSON.stringify(tag)});`;
  const html=SRC[v].replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${css}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${f}.html`),html);}
