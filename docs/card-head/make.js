/* 돌봄 카드 머리 배치 확인 (2026-12-01): 제목+수정 기록 / 프로필 버튼 + 처방전·소견서 버튼. 실제 index.html 을 그대로 그림.
   node docs/card-head/make.js → out/*.html → 헤드리스 크롬 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const base=`*{animation-duration:0s!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:852px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:852px!important;margin:0!important}`;
const COMMON=`document.body.classList.add('live');S.obDone=true;S.screen=null;S.tab='card';S.install=false;S.pushAsk=false;S.me=S.me||'순자';S.pt='오경희';
  const me=whoAmI(),now=Date.now();S.card.meds=[['혈압약','아침 8시 · 식후']];S.card.routine=[];S.card.calm='심장이 두근두근 마구 뛸때';S.card.contacts=[['이웃','010']];S.card.edited='문정란 님이 11/26 수정했어요';
  S.tasks=(S.tasks||[]).filter(t=>!t.date);S.diary=[{d:isoDay(-5),by:'문정란',at:now-5*864e5,text:'어제 병원 더녀오시고 피곤하신지 일찍 주무신다'}];S.cardOpen=null;`;
const SC={
 normal:`render();`,
 big:`S.big=true;render();`,
 meds:`S.cardOpen='meds';render();`,
 kid:`S.screen='child';S.ktab='card';S.tab='card';render();`,
 long:`S.pt='남궁민수';render();`,
};
const R=ROOT.split(path.sep).join('/');
for(const [k,set] of Object.entries(SC)){
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${COMMON}${set}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}.html`),html);}
console.log('ok');
