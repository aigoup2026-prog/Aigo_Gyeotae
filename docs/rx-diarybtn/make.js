/* 간병일지 쪽에 '처방전·소견서 찍기' 버튼 두는 시안 5개 (2026-12-01, 약 칸 배치 보류 → 간병일지 쪽 후보).
   node docs/rx-diarybtn/make.js → out/d*.html → 헤드리스 크롬. 앱 코드는 바꾸지 않아요 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const CAM='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const base=`*{animation-duration:0s!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}
.dv-hi{outline:3px solid #F2B43C;outline-offset:3px}
/* 1: 보기 버튼 옆 노란 동그라미 */
.dv1{position:absolute;right:86px;top:50%;transform:translateY(-50%);width:44px;height:44px;border-radius:50%;background:#F2B43C;color:#151515;display:grid;place-items:center}
/* 2: 일지 카드 바로 아래 검은 띠 */
.dv2{display:flex;align-items:center;gap:12px;width:100%;margin-top:8px;padding:12px 14px;border:0;border-radius:18px;background:#151515;color:#fff;text-align:left;font-family:var(--fb)}
.dv2 .i{width:40px;height:40px;border-radius:12px;background:#F2B43C;color:#151515;display:grid;place-items:center;flex:none}.dv2 b{display:block;font-size:16px}.dv2 small{display:block;font-size:13px;color:rgba(255,255,255,.65);margin-top:2px}
/* 3: 일지 카드 안 아래 줄 알약 */
.dv3{display:inline-flex;align-items:center;gap:6px;margin-top:10px;height:36px;padding:0 14px 0 10px;border-radius:999px;background:#151515;color:#fff;font:700 13.5px var(--fb);align-self:flex-start}.dv3 svg{width:18px;height:18px;color:#F2B43C}
/* 4: 머리 줄 오른쪽 노란 칩 */
.dv4{position:absolute;right:14px;top:12px;display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 11px 0 8px;border-radius:999px;background:#F2B43C;color:#151515;font:700 13px var(--fb)}.dv4 svg{width:16px;height:16px}
/* 5: 일지 창 안 버튼 줄 */
.dv5{display:inline-flex;align-items:center;gap:6px;height:44px;padding:0 14px;border-radius:14px;border:1.5px solid rgba(21,21,21,.16);background:#fff;color:#151515;font:700 14.5px var(--fb)}.dv5 svg{width:18px;height:18px}`;
const COMMON=`document.body.classList.add('live');S.obDone=true;S.screen=null;S.tab='card';S.install=false;S.pushAsk=false;S.me=S.me||'순자';S.pt='정희';
  const me=whoAmI(),now=Date.now();S.card.meds=[['혈압약 암로디핀','아침 8시 · 식후'],['치매약 아리셉트','밤 9시 · 자기 전']];
  S.tasks=(S.tasks||[]).filter(t=>!t.date);S.tasks.push({id:'v1',l:'신경과 재진',s:'',date:'2026-12-26',kind:'hosp',pt:1});
  S.cardOpen=null;const CAM=${JSON.stringify(CAM)};`;
const toDiary=`const s=document.querySelector('#app .scroll');if(s)s.scrollTop=9999;const d=document.querySelector('#app .z-diary');`;
const SC={
 d1:[`S.diary=[{d:isoDay(0),by:me,at:now,text:'오늘은 점심을 잘 드셨어요. 오후에 30분 산책했어요.'}];render();setTimeout(()=>{${toDiary}d.insertAdjacentHTML('beforeend','<span class="dv1 dv-hi" aria-label="처방전·소견서 찍기">'+CAM+'</span>');d.querySelector('.hand').style.paddingRight='96px';},250);`],
 d2:[`S.diary=[{d:isoDay(0),by:me,at:now,text:'오늘은 점심을 잘 드셨어요. 오후에 30분 산책했어요.'}];render();setTimeout(()=>{${toDiary}d.insertAdjacentHTML('afterend','<span class="dv2 dv-hi"><span class="i">'+CAM+'</span><span><b>처방전·소견서 찍기</b><small>사진은 이 폰 밖으로 안 나가요</small></span></span>');if(s)s.scrollTop=9999;},250);`],
 d3:[`S.diary=[{d:isoDay(0),by:me,at:now,text:'오늘은 점심을 잘 드셨어요. 오후에 30분 산책했어요.'}];render();setTimeout(()=>{${toDiary}d.style.display='flex';d.style.flexDirection='column';d.insertAdjacentHTML('beforeend','<span class="dv3 dv-hi">'+CAM+'처방전·소견서 찍기</span>');if(s)s.scrollTop=9999;},250);`],
 d4:[`S.diary=[{d:isoDay(0),by:me,at:now,text:'오늘은 점심을 잘 드셨어요. 오후에 30분 산책했어요.'}];render();setTimeout(()=>{${toDiary}d.insertAdjacentHTML('beforeend','<span class="dv4 dv-hi">'+CAM+'서류 찍기</span>');},250);`],
 d5:[`S.diary=[{d:isoDay(-1),by:me,at:now-864e5,text:'병원 다녀왔어요.'}];S.diaryOpen=true;render();setTimeout(()=>{const a=document.querySelector('#app .zbk-acts');if(a){const last=a.lastElementChild;last.insertAdjacentHTML('beforebegin','<span class="dv5 dv-hi">'+CAM+'서류 찍기</span>');}},250);`],
};
const R=ROOT.split(path.sep).join('/');
for(const [k,[set]] of Object.entries(SC)){
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${COMMON}${set}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}.html`),html);}
console.log('ok');
