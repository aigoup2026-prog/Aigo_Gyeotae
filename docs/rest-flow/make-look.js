/* 가족 쉬는 날 화면 — 회색 글씨 잘 보이게 + '언제 쉬실래요?'·'가족휴가제 기관' 구역 나누기 시안 (2026-12-05). 앱 코드는 바꾸지 않아요.
   node docs/rest-flow/make-look.js → out-look/*.html → 헤드리스 (make-look.sh). 지금 index.html 위에 CSS 만 얹어요 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out-look');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const base=`*{animation:none!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}
.xs-tag{position:fixed;left:12px;top:8px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}`;
/* 쉬는 날 화면 글씨: .small(설명) · .empty-note(기관 안내) · .used 줄. 화면 바탕은 날씨 초록 */
const S='#app .scroll';
const TXT={
 t0:['',''],
 t1:['① 진한 회색',`${S} .small,${S} .empty-note,${S} .used>span:last-child{color:#3A3F4E!important}`],
 t2:['② 거의 검정 + 조금 굵게',`${S} .small,${S} .empty-note,${S} .used>span:last-child{color:#1E2333!important;font-weight:500}`],
 t3:['③ 흰 글씨 (초록 바탕 위만)',`${S} .small,${S} .empty-note{color:rgba(255,255,255,.96)!important;font-weight:500}${S} .white .small,${S} .white .used>span:last-child{color:#3A3F4E!important;font-weight:400}`],
 t4:['④ 바탕과 같은 초록의 진한 색',`${S} .small,${S} .empty-note,${S} .used>span:last-child{color:#1F3B35!important;font-weight:500}`],
};
/* 구역 나누기 (글씨는 ① 진한 회색과 함께) */
const SEC_SEL=`${S}>div:has(>h2)`;
const SEC={
 s1:['A 흰 반투명 칸으로 묶기',`${SEC_SEL}{background:rgba(255,255,255,.55);border-radius:22px;padding:16px 16px 18px}`],
 s2:['B 흰 칸 (지금 위쪽 카드와 같은 모양)',`${SEC_SEL}{background:#FFFCF7;border-radius:22px;padding:16px 16px 18px;box-shadow:0 1px 0 rgba(0,0,0,.04)}${SEC_SEL} .dt:not(.on),${SEC_SEL} .mini{background:#F2EEE8!important;border-color:transparent!important}${SEC_SEL} .opt{background:#F7F4EE!important}`],
 s3:['C 구역마다 위에 흰 선',`${SEC_SEL}{border-top:1.5px solid rgba(255,255,255,.75);padding-top:18px;margin-top:6px}`],
 s4:['D 제목에 짙은 띠 + 선',`${SEC_SEL}>h2{align-self:flex-start;background:#283149;color:#fff;font-size:16px!important;padding:6px 14px;border-radius:999px}${SEC_SEL}{border-top:1.5px solid rgba(255,255,255,.75);padding-top:16px;margin-top:6px}`],
};
function setup(){
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.me='순자';S.pt='영수';S.grade='3~5등급';S.needs=['치매·기억력','약 챙기기'];
  S.restUsed=3;S.rest={kind:0,date:1,sent:false,asked:false};S.restReq=null;S.mindShare=true;
  const now=Date.now();S.minds=[[-6,.7],[-5,.3],[-4,.25],[-3,.6],[-2,.2],[-1,.5]].map(([n,v])=>({d:isoDay(n),v,at:now+n*864e5}));
  S.role='admin';S.viewer='지훈';S.screen=null;S.tab='rest';S.from='child';}
function shot(TAG,POS){render();
  const go=()=>{const sc=[...document.querySelectorAll('#app .scroll')].pop();if(!sc)return;sc.scrollTop=POS==='bottom'?sc.scrollHeight:0;};
  [200,700,1300].forEach(t=>setTimeout(go,t));
  setTimeout(()=>document.body.insertAdjacentHTML('beforeend','<span class="xs-tag">'+TAG+'</span>'),300);}
const JOBS=[];
for(const [k,[n,c]] of Object.entries(TXT))for(const pos of ['top','bottom'])JOBS.push([`${k}-${pos}`,(k==='t0'?'지금':'글씨 '+n)+(pos==='top'?' · 위':' · 아래'),c,pos]);
for(const [k,[n,c]] of Object.entries(SEC))JOBS.push([`${k}-bottom`,'구역 '+n,TXT.t1[1]+c,'bottom']);
const R=ROOT.split(path.sep).join('/');
for(const [f,tag,css,pos] of JOBS){
  const js=`(${setup})();(${shot})(${JSON.stringify(tag)},${JSON.stringify(pos)});`;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}${css}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${f}.html`),html);}
console.log(JOBS.length);
