/* 처방전·소견서 B안 예시 (2026-12-01): 새 표(약·진단·진료 일정)를 따로 만들어 그대로 보여 줄 때의 모습.
   A안(make.js)과 같은 예시 내용. node docs/rx-a/make-b.js → out/b-*.html → 헤드리스 크롬. 앱 코드는 바꾸지 않아요 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const base=`*{animation-duration:0s!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}
.rxa-new{background:#FFF1C9!important;border-radius:12px}
.bx-g{font:700 13px var(--fb);color:rgba(21,21,21,.55);margin:14px 2px 2px;display:flex;justify-content:space-between}.bx-g i{font-style:normal;font-weight:600}
.bx-r{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 6px;border-bottom:1px solid rgba(21,21,21,.07);font:500 15px var(--fb);color:#151515}
.bx-r small{display:block;font-size:12.5px;color:rgba(21,21,21,.55);margin-top:3px}
.bx-c{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;flex:none;max-width:56%}.bx-c span{font:700 12px var(--fb);background:#fff;border:1.5px solid rgba(21,21,21,.14);border-radius:999px;padding:3px 8px}
.bx-dup{outline:2.5px dashed #C24A2C;outline-offset:-2px;border-radius:10px}
.bx-note{font:700 12.5px var(--fb);color:#A23B20;margin:8px 2px 0}
.bx-dx{background:#fff;border-radius:22px;padding:14px 16px;margin-top:10px}.bx-dx h3{margin:0 0 4px;font:700 17px var(--fb)}`;
const COMMON=`document.body.classList.add('live');S.obDone=true;S.screen=null;S.tab='card';S.install=false;S.pushAsk=false;S.me=S.me||'순자';S.pt='정희';
  const me=whoAmI(),now=Date.now();
  S.card.meds=[['혈압약 암로디핀','아침 8시 · 식후'],['치매약 아리셉트','밤 9시 · 자기 전']];S.card.medNote='';
  S.tasks=(S.tasks||[]).filter(t=>!t.date);
  S.tasks.push({id:'v1',l:'신경과 재진',s:'소견서에서 옮김',date:'2026-12-26',kind:'hosp',pt:1});
  S.ptInfo={birth:'1948-03-12',sex:'남',blood:'A형 Rh+',hw:'168cm · 61kg',grade:'',dx:'알츠하이머 치매, 고혈압',allergy:'없어요',hosp:'○○병원 신경과, 동네 내과',ins:'국민건강보험',note:'',photo:'',consent:true};
  S.diary=[{d:isoDay(0),by:me,at:now,text:'오늘은 점심을 잘 드셨어요. 오후에 30분 산책했어요. [소견서 정리] 진단: 알츠하이머병 치매 (G30.9)'}];`;
const SCAN_BTN=`const sb=document.querySelector('#app .sc-btn .sc-bt');if(sb)sb.innerHTML='<b>처방전·소견서 찍기</b><small>사진은 이 폰 밖으로 안 나가요</small>';document.querySelector('#app .sc-btn .sc-soon')?.remove();`;
const MEDS=`<div class="bx-g">처방전에서 옮긴 약 <i>11월 28일 처방</i></div>
<div class="bx-r rxa-new"><span>에빅사정 10mg<small>새 약</small></span><span class="bx-c"><span>1회 1정</span><span>하루 2번</span><span>28일</span></span></div>
<div class="bx-r bx-dup"><span>아리셉트정 5mg<small>처방전</small></span><span class="bx-c"><span>1회 1정</span><span>하루 1번</span><span>28일</span></span></div>
<div class="bx-g">직접 적은 약</div>
<div class="bx-r"><span>혈압약 암로디핀</span><span>아침 8시 · 식후</span></div>
<div class="bx-r bx-dup"><span>치매약 아리셉트</span><span>밤 9시 · 자기 전</span></div>
<p class="bx-note">같은 약(아리셉트)이 두 곳에 보여요 — 합치려면 규칙을 따로 만들어야 해요</p>`;
const DX=`<div class="bx-dx rxa-new"><h3>진단</h3>
<div class="bx-r"><span>알츠하이머병 치매<small>G30.9 · 11월 28일 소견서</small></span><span class="bx-c"><span>소견서</span></span></div>
<div class="bx-r" style="border:0"><span>본태성 고혈압<small>I10 · 11월 28일 소견서</small></span><span class="bx-c"><span>소견서</span></span></div></div>`;
const SC={
 meds:`S.cardOpen='meds';S._toast='3가지를 돌봄 카드에 넣었어요';S._toastGo='x';render();
   setTimeout(()=>{${SCAN_BTN}const p=document.querySelector('#app .z-panel');p.querySelectorAll('.li').forEach(x=>x.remove());
     p.querySelector('.sc-btn').insertAdjacentHTML('afterend',${JSON.stringify(MEDS)});
     const g=document.querySelector('.toast-go');if(g)g.textContent='되돌리기';const s=document.querySelector('#app .scroll'),n=p.querySelector('.bx-g');if(n&&s)s.scrollTop=n.offsetTop-170;},250);`,
 dx:`S.cardOpen=null;render();setTimeout(()=>{document.querySelector('#app .z-cgrid').insertAdjacentHTML('afterend',${JSON.stringify(DX)});
   const s=document.querySelector('#app .scroll');if(s)s.scrollTop=9999;},250);`,
 prof:`S.ptProf=true;render();setTimeout(()=>{document.querySelectorAll('#app *').forEach(el=>{if(el.children.length===0&&el.textContent.trim()==='알츠하이머 치매, 고혈압'){el.classList.add('bx-dup');el.style.padding='2px 4px';el.parentElement.insertAdjacentHTML('afterend','<div class="bx-note" style="text-align:right;padding:0 14px 8px">여기는 그대로 — 진단이 두 곳에 있어요</div>');}});},250);`,
};
const R=ROOT.split(path.sep).join('/');
for(const [k,set] of Object.entries(SC)){
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${COMMON}${set}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`b-${k}.html`),html);}
console.log('ok');
