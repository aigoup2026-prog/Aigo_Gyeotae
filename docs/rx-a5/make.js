/* A안(있는 칸에 저장) 보여 주기 시안 5개 (2026-12-01): 처방전에서 넣은 약이 돌봄 카드 약 목록에 어떻게 보일지.
   저장 위치는 모두 같음(돌봄 카드 약 줄 + 숨은 정보). 숨은 정보(1회·하루·일수·처방일)를 얼마나 꺼내 보여 줄지만 다름.
   node docs/rx-a5/make.js → out/*.html → 헤드리스 크롬. 앱 코드는 바꾸지 않아요 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const base=`*{animation-duration:0s!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}
.v-r{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:11px 2px;border-bottom:1px solid rgba(21,21,21,.07);font:500 15.5px var(--fb);color:#151515}
.v-r:last-child{border-bottom:0}.v-r .n{min-width:0}.v-r .w{flex:none;text-align:right;color:rgba(21,21,21,.6);font-size:14.5px}
.v-r small{display:block;font-size:12.5px;color:rgba(21,21,21,.55);margin-top:3px}
.v-new{display:inline-block;margin-left:6px;font:700 11.5px var(--fb);color:#F2B43C;background:#151515;border-radius:999px;padding:2px 7px;vertical-align:2px}
.v-hi{background:#FFF1C9;border-radius:12px;padding-left:8px;padding-right:8px}
.v-ch{display:flex;gap:4px;flex-wrap:wrap;margin-top:6px}.v-ch span{font:700 12px var(--fb);border:1.5px solid rgba(21,21,21,.14);background:#fff;border-radius:999px;padding:2px 8px}
.v-dt{font:700 12.5px var(--fb);color:rgba(21,21,21,.5);margin:12px 2px 0;display:flex;align-items:center;gap:8px}.v-dt::after{content:"";flex:1;height:1px;background:rgba(21,21,21,.1)}
.v-bar{height:6px;border-radius:3px;background:rgba(21,21,21,.08);margin-top:7px;overflow:hidden;width:150px}.v-bar i{display:block;height:100%;background:#2F5FC4;border-radius:3px}
.v-ban{display:flex;align-items:center;gap:10px;margin:10px 0 4px;padding:10px 12px;border-radius:14px;background:#FFF1C9;font:600 14px var(--fb);color:#151515}.v-ban b{font-weight:800}.v-ban .x{margin-left:auto;font:700 13px var(--fb);background:#151515;color:#fff;border-radius:10px;padding:6px 10px;white-space:nowrap}`;
const COMMON=`document.body.classList.add('live');S.obDone=true;S.screen=null;S.tab='card';S.install=false;S.pushAsk=false;S.me=S.me||'순자';S.pt='오경희';
  const now=Date.now();S.card.meds=[['혈압약 암로디핀','아침 8시 · 식후'],['치매약 아리셉트','밤 9시 · 자기 전'],['에빅사정 10mg','하루 2번 · 식후 · 28일']];S.card.medNote='';
  S.card.edited='문정란 님이 12/1 수정했어요';S.tasks=(S.tasks||[]).filter(t=>!t.date);S.diary=[];S.cardOpen='meds';render();`;
/* 화면에 줄을 바꿔 끼우는 도우미: 약 패널의 기존 줄(.li)을 지우고 rows HTML 을 넣음 */
const PUT=rows=>`setTimeout(()=>{const p=document.querySelector('#app .z-panel');p.querySelectorAll('.li').forEach(x=>x.remove());
  const h=[...p.children].find(e=>/꼭 드려야 할 약/.test(e.textContent));(h||p.firstElementChild).insertAdjacentHTML('afterend',${JSON.stringify(rows)});
  const s=document.querySelector('#app .scroll');if(s)s.scrollTop=p.offsetTop-150;},250);`;
const R1=`<div class="v-r"><span class="n">혈압약 암로디핀</span><span class="w">아침 8시 · 식후</span></div>
<div class="v-r"><span class="n">치매약 아리셉트</span><span class="w">밤 9시 · 자기 전</span></div>`;
const SC={
 v1:['한 줄 글 + 새 약 표시',PUT(`${R1}<div class="v-r v-hi"><span class="n">에빅사정 10mg<i class="v-new">새 약</i></span><span class="w">하루 2번 · 식후 · 28일</span></div>`)],
 v2:['줄 아래 숫자 칩',PUT(`<div class="v-r"><span class="n">혈압약 암로디핀</span><span class="w">아침 8시 · 식후</span></div>
<div class="v-r"><span class="n">치매약 아리셉트<span class="v-ch"><span>1회 1정</span><span>하루 1번</span><span>28일</span></span></span><span class="w">밤 9시 · 자기 전</span></div>
<div class="v-r v-hi"><span class="n">에빅사정 10mg<i class="v-new">새 약</i><span class="v-ch"><span>1회 1정</span><span>하루 2번</span><span>28일</span></span></span><span class="w">식후</span></div>`)],
 v3:['처방일 소제목',PUT(`<div class="v-dt">11월 28일 처방전</div>
<div class="v-r v-hi"><span class="n">에빅사정 10mg<i class="v-new">새 약</i></span><span class="w">하루 2번 · 식후 · 28일</span></div>
<div class="v-r"><span class="n">치매약 아리셉트<small>처방전과 같은 약이에요</small></span><span class="w">하루 1번 · 자기 전 · 28일</span></div>
<div class="v-dt">직접 적어 둔 약</div>
<div class="v-r"><span class="n">혈압약 암로디핀</span><span class="w">아침 8시 · 식후</span></div>`)],
 v4:['남은 날 막대',PUT(`<div class="v-r"><span class="n">혈압약 암로디핀</span><span class="w">아침 8시 · 식후</span></div>
<div class="v-r"><span class="n">치매약 아리셉트<small>12월 26일까지 · 25일 남음</small><span class="v-bar"><i style="width:11%"></i></span></span><span class="w">밤 9시 · 자기 전</span></div>
<div class="v-r v-hi"><span class="n">에빅사정 10mg<i class="v-new">새 약</i><small>12월 26일까지 · 25일 남음</small><span class="v-bar"><i style="width:11%"></i></span></span><span class="w">하루 2번 · 식후</span></div>`)],
 v5:['맨 위 알림 띠',PUT(`<div class="v-ban"><span><b>11월 28일 처방전</b>에서<br>새 약 1가지가 들어왔어요</span><span class="x">확인했어요</span></div>${R1}
<div class="v-r v-hi"><span class="n">에빅사정 10mg<i class="v-new">새 약</i></span><span class="w">하루 2번 · 식후 · 28일</span></div>`)],
};
const R=ROOT.split(path.sep).join('/');
for(const [k,[,set]] of Object.entries(SC)){
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${COMMON}${set}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}.html`),html);}
console.log('ok');
