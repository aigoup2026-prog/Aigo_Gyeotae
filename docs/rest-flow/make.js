/* 쉬는 날 신청 화면 전체 보기 (2026-12-05 사용자 요청) — 주 간병인·가족 화면을 단계마다 한 장씩. 앱 코드는 바꾸지 않아요.
   node docs/rest-flow/make.js → out/*.html → 헤드리스 (make.sh). 지금 index.html 을 그대로 그려요(실사용 화면, ?demo 아님) */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const css=`*{animation:none!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}
.xs-tag{position:fixed;left:12px;top:8px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}`;

/* 화면 안에서: 공통 준비 */
function setup(KID){
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.me='순자';S.pt='영수';S.grade='3~5등급';S.needs=['치매·기억력','약 챙기기'];
  S.restUsed=3;S.rest={kind:0,date:1,sent:false,asked:false};S.restReq=null;S.restOpen=false;S.restStepsOpen=false;S.restPop=false;S.from=null;S.mindShare=true;
  const now=Date.now();S.minds=[[-6,.7],[-5,.3],[-4,.25],[-3,.6],[-2,.2],[-1,.5]].map(([n,v])=>({d:isoDay(n),v,at:now+n*864e5}));
  if(KID){S.role='admin';S.viewer='지훈';S.screen='child';S.ktab='home';}else{S.role='carer';S.screen=null;S.tab='rest';}
  window.REQ=(by,steps,self,org)=>{const r=restDate();S.restReq={dateLabel:r.d,ts:r.ts,kind:0,by,steps,org:org||'',self:!!self};};}
function shot(TAG,POS){render();
  const go=()=>{const sc=[...document.querySelectorAll('#app .scroll')].pop();if(!sc)return;
    if(POS==='bottom')sc.scrollTop=sc.scrollHeight;else if(typeof POS==='number')sc.scrollTop=POS;};
  [200,700,1300].forEach(t=>setTimeout(go,t));
  setTimeout(()=>document.body.insertAdjacentHTML('beforeend','<span class="xs-tag">'+TAG+'</span>'),300);}

/* [파일, 가족?, 준비 코드, 이름, 스크롤] */
const SC=[
 ['c01-rest-tab',0,"",'주 간병인 ① 쉼 탭 (남은 쉬는 날 줄)',0],
 ['c03-pop',0,"S.restPop=true;S._restPopNew=false;",'주 간병인 ② 흐린 날 3일이면 뜨는 추천 창',0],
 ['c04-easy-top',0,"S.restOpen=true;",'주 간병인 ③ 하루 쉬어 가요 (위)',0],
 ['c05-easy-bottom',0,"S.restOpen=true;",'주 간병인 ③ 언제·어떻게 쉴까요 (아래)','bottom'],
 ['c06-asked',0,"S.restOpen=true;S.rest.asked=true;REQ(null,[null,null,null,null],false);",'주 간병인 ④ 가족에게 부탁한 뒤 (아직 아무도 안 맡음)',0],
 ['c07-taken',0,"S.restOpen=true;S.rest.asked=true;REQ('지훈',['지훈',null,null,null],false,'행복주간보호센터 044-123-4567');",'주 간병인 ⑤ 가족이 맡아 진행 중 (1/4)',0],
 ['c08-taken-low',0,"S.restOpen=true;S.rest.asked=true;REQ('지훈',['지훈',null,null,null],false,'행복주간보호센터 044-123-4567');",'주 간병인 ⑤ 진행 중 아래쪽','bottom'],
 ['c09-done',0,"S.restOpen=true;S.rest.asked=true;REQ('지훈',['지훈','지훈','지훈','지훈'],false,'행복주간보호센터');",'주 간병인 ⑥ 쉬는 날 확정',0],
 ['c10-self-steps',0,"S.restOpen=true;REQ('순자',['순자',null,null,null],true,'행복주간보호센터');S.restStepsOpen=true;",'주 간병인 ⑦ 직접 신청 4단계 (위)',0],
 ['c11-self-steps-low',0,"S.restOpen=true;REQ('순자',['순자',null,null,null],true,'행복주간보호센터');S.restStepsOpen=true;",'주 간병인 ⑦ 직접 신청 4단계 (아래)','bottom'],
 ['c12-self-back',0,"S.restOpen=true;REQ('순자',['순자','순자',null,null],true,'행복주간보호센터');S.restStepsOpen=false;",'주 간병인 ⑧ 직접 신청 중 (뒤로 나왔을 때)',0],
 ['c13-nograde',0,"S.restOpen=true;S.grade='없음';",'주 간병인 ⑨ 등급이 없을 때',0],
 ['k01-mind-none',1,"S.ktab='mind';",'가족 ① 엄마 마음 탭 (신청 없음)','bottom'],
 ['k02-mind-req',1,"S.ktab='mind';REQ(null,[null,null,null,null],false);",'가족 ① 엄마 마음 탭 (엄마가 부탁함)','bottom'],
 ['k03-rest-none',1,"S.screen=null;S.tab='rest';S.from='child';",'가족 ② 쉬는 날 화면 (신청 없음, 위)',0],
 ['k04-rest-none-low',1,"S.screen=null;S.tab='rest';S.from='child';",'가족 ② 쉬는 날 화면 (신청 없음, 아래)','bottom'],
 ['k05-steps-new',1,"S.screen=null;S.tab='rest';S.from='child';REQ(null,[null,null,null,null],false);",'가족 ③ 엄마 부탁 · 4단계 (아무도 안 맡음)',0],
 ['k06-steps-new-low',1,"S.screen=null;S.tab='rest';S.from='child';REQ(null,[null,null,null,null],false);",'가족 ③ 4단계 아래쪽','bottom'],
 ['k07-steps-mid',1,"S.screen=null;S.tab='rest';S.from='child';REQ('지훈',['지훈','지훈',null,null],false,'행복주간보호센터 044-123-4567');",'가족 ④ 내가 맡아 진행 중 (2/4)',0],
 ['k08-steps-mid-low',1,"S.screen=null;S.tab='rest';S.from='child';REQ('지훈',['지훈','지훈',null,null],false,'행복주간보호센터 044-123-4567');",'가족 ④ 진행 중 아래쪽 (확정 버튼)','bottom'],
 ['k09-done',1,"S.screen=null;S.tab='rest';S.from='child';REQ('지훈',['지훈','지훈','지훈','지훈'],false,'행복주간보호센터');",'가족 ⑤ 쉬는 날 확정',0],
 ['k10-mind-done',1,"S.ktab='mind';REQ('지훈',['지훈','지훈','지훈','지훈'],false,'행복주간보호센터');",'가족 ⑤ 확정 뒤 엄마 마음 탭','bottom'],
 ['k11-nograde',1,"S.screen=null;S.tab='rest';S.from='child';S.grade='없음';",'가족 ⑥ 등급이 없을 때',0],
];
const R=ROOT.split(path.sep).join('/');
for(const [f,kid,pre,tag,pos] of SC){
  const js=`(${setup})(${kid});${pre}(${shot})(${JSON.stringify(tag)},${JSON.stringify(pos)});`;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${css}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${f}.html`),html);}
console.log(SC.length);
