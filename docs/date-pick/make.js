/* '다른 날' 버튼이 반응 없는 문제 — 해결책 1~4 시안 (2026-12-05). 앱 코드는 바꾸지 않아요. node make.js → out → make.sh
   칸: 왼쪽 '다른 날을 누르면(날짜 창 뒤)' / 오른쪽 '날짜 창에서 그대로 완료를 누른 뒤'. 아이폰 날짜 창 자체는 그릴 수 없어 그 앞뒤만 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const SRC=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const css=`*{animation:none!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}`;
function setup(KID,ST){
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.me='순자';S.pt='영수';S.grade='3~5등급';S.needs=['치매·기억력'];
  S.restUsed=3;S.rest={kind:0,date:1,sent:false,asked:false,showDateIn:false};S.restReq=null;S.restPop=false;S.mindShare=true;
  if(KID){S.role='admin';S.viewer='지훈';S.screen=null;S.tab='rest';S.from='child';}else{S.role='carer';S.screen=null;S.tab='rest';S.from=null;S.restOpen=true;}
  const cus=n=>{const iso=isoDay(n),[y,m,d]=iso.split('-').map(Number),x=new Date(y,m-1,d);return {w:KD[x.getDay()],d:`${m}/${d}`,ts:x.getTime(),iso};};
  if(ST.box)S.rest.showDateIn=true;
  if(ST.pick!=null){S.rest.custom=cus(ST.pick);S.rest.date=4;}
  render();
  const go=()=>{const el=document.querySelector('[data-act="date-pick"]');if(el)el.scrollIntoView({block:'center'});};
  [200,700,1300].forEach(t=>setTimeout(go,t));}
/* [파일, 기본값 바꾸기, 상태] */
const J=[
 ['n-a',null,{box:1}],['n-b',null,{box:1}],
 ['s1-a',null,{box:1,pick:3}],['s1-b',null,{box:1,pick:3}],
 ['s2-a',"''",{box:1}],['s2-b',"''",{pick:3}],
 ['s3-a','isoDay(5)',{box:1}],['s3-b','isoDay(5)',{box:1}],
 ['s4-a',null,{box:1}],['s4-b',null,{pick:3}],
];
const R=ROOT.split(path.sep).join('/');
for(const kid of [0,1])for(const [f,dv,st] of J){
  let src=SRC;if(dv)src=src.split('value="${R.custom?R.custom.iso:isoDay(3)}"').join('value="${R.custom?R.custom.iso:'+dv+'}"');
  const js=`(${setup})(${kid},${JSON.stringify(st)});`;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${css}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${kid?'k':'c'}-${f}.html`),html);}
