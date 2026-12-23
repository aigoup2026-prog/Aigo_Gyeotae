/* 가족 엄마 마음 탭 '(이름) 님 쉬시는 날 · 날짜' 줄바꿈 해결 시안 3개 (2026-12-05). 앱 코드는 바꾸지 않아요.
   node make-wrap.js → out-wrap/*.html → make-wrap.sh. 지금 index.html 을 그린 뒤 그 칸만 시안 모양으로 바꿔 끼워요 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out-wrap');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const css=`*{animation:none!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}
.xw-eb{display:block;font-size:13.5px;font-weight:700;color:var(--sub);margin-bottom:1px}
.xw-go{width:44px;height:44px;border-radius:50%;background:var(--navy);color:#fff;display:flex;align-items:center;justify-content:center;flex:none;margin-left:auto;font-size:24px;font-weight:800;line-height:1}`;
function setup(NAME,N){
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.me=NAME;S.pt='영수';S.grade='3~5등급';S.needs=['치매·기억력','약 챙기기'];
  S.tasks=[];S.slots=[];S.restUsed=3;S.rest={kind:0,date:1,sent:false,asked:true};S.mindShare=true;
  const now=Date.now();S.minds=[[-3,.6],[-2,.2],[-1,.5]].map(([n,v])=>({d:isoDay(n),v,at:now+n*864e5}));
  const r=restDate(),st=Array(4).fill(null).map((_,i)=>i<N?'지훈':null);S.restReq={dateLabel:r.d,ts:r.ts,kind:0,by:N?'지훈':null,steps:st,org:'',self:false};
  S.role='admin';S.viewer='지훈';S.screen='child';S.ktab='mind';}
function shot(V){render();
  const fix=()=>{const b=document.querySelector('.mrest');if(!b||b.dataset.xw)return;b.dataset.xw=1;if(V==='now')return;
    const k=b.querySelector('.k'),v=b.querySelector('.v'),p=b.querySelector('.mpill');const rq=S.restReq,dt=new Date(rq.ts),wd='일월화수목금토'[dt.getDay()];
    const lbl=restLabel(true),stat=v.innerHTML;
    if(V==='v1'){k.innerHTML=lbl;v.innerHTML=`${rq.dateLabel}(${wd}) · ${stat}`;}
    if(V==='v2'){k.outerHTML=`<span class="xw-eb">${dt.getMonth()+1}월 ${dt.getDate()}일 (${wd})</span><span class="k">${lbl}</span>`;}
    if(V==='v3'){k.innerHTML=`${lbl} · ${rq.dateLabel}`;p.outerHTML='<span class="xw-go">›</span>';}};
  [100,500,1200,2000].forEach(t=>setTimeout(fix,t));}
const NAMES=[['n1','서연'],['n2','박민호(남편)']];
const VS=['now','v1','v2','v3'];
const R=ROOT.split(path.sep).join('/');
for(const v of VS)for(const [nk,nm] of NAMES)for(const n of [0,2]){
  const js=`(${setup})(${JSON.stringify(nm)},${n});(${shot})(${JSON.stringify(v)});`;
  fs.writeFileSync(path.join(OUT,`${v}-${nk}-s${n}.html`),src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${css}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`));}
console.log(VS.length*4);
