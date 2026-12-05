/* 돌봄 카드 프로필 버튼·처방전 소견서 버튼 — 예전 모양 다시 보기 (2026-12-05). 커밋마다 index.html 을 꺼내 그대로 그려요.
   node docs/card-revert/make.js → out/*.html → 헤드리스. 앱 코드는 바꾸지 않아요 */
const fs=require('fs'),path=require('path'),{execSync}=require('child_process');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const VER={ /* 이름: [커밋, 설명] */
  r1:['71082e1','11-28 ① 약 칸에 처방전·소견서 버튼 (프로필 없음)'],
  r2:['8daf240','11-28 ② 프로필 처음 넣음'],
  r3:['eab6535','11-28 ③ 프로필 버튼 크게 (12-01 바꾸기 직전)'],
  now:['HEAD','12-01~12-04 (제목 아래 나란히)'],
  after:['WORK','12-05 ③으로 되돌린 뒤 (지금 파일)'],
};
const base=`*{animation-duration:0s!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important}
.xs-tag{position:fixed;left:12px;top:8px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}`;
const COMMON=`document.body.classList.add('live');S.obDone=true;S.screen=null;S.tab='card';S.install=false;S.pushAsk=false;S.me=S.me||'순자';S.pt='오경희';
  const now=Date.now();S.card.meds=[['혈압약','아침 8시 · 식후']];S.card.routine=[];S.card.calm='심장이 두근두근 마구 뛸때';S.card.contacts=[['이웃','010']];S.card.edited='유은경 님이 11/26 수정했어요';
  S.tasks=(S.tasks||[]).filter(t=>!t.date);S.diary=[{d:isoDay(-5),by:'유은경',at:now-5*864e5,text:'어제 병원 다녀오시고 피곤하신지 일찍 주무신다'}];S.cardOpen=null;`;
const SC={card:'render();',meds:"S.cardOpen='meds';render();setTimeout(()=>{const e=document.querySelector('.scroll');const p=document.querySelector('[data-act=rx-open],.rx-open,.cc-rx');if(e&&p)e.scrollTop=p.getBoundingClientRect().top+e.scrollTop-300;},300);"};
const R=ROOT.split(path.sep).join('/');
for(const [v,[c,name]] of Object.entries(VER)){
  const src=(c==='WORK'?fs.readFileSync(path.join(ROOT,'index.html'),'utf8'):execSync(`git show ${c}:index.html`,{cwd:ROOT,maxBuffer:1<<28}).toString('utf8')).split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
  for(const [k,set] of Object.entries(SC)){
    const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}</style></head>`)
      .replace('</body>',`<script>setTimeout(()=>{try{${COMMON}${set}setTimeout(()=>document.body.insertAdjacentHTML('beforeend','<span class="xs-tag">${name}${k==='meds'?' · 약 칸 펼침':''}</span>'),300);}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
    fs.writeFileSync(path.join(OUT,`${v}-${k}.html`),html);}}
console.log('ok');
