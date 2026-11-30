/* 처방전·소견서 A안 예시 (2026-12-01): 확인하고 '넣기'를 누른 뒤, 기존 칸(돌봄 카드 약·할 일 티켓·프로필 진단·간병일지)에 어떻게 보이는지.
   node docs/rx-a/make.js → out/a-*.html → 헤드리스 크롬. 앱 코드는 바꾸지 않아요(화면에 상태만 넣어서 그림) */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const base=`*{animation-duration:0s!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}
.rxa-new{background:#FFF1C9!important;border-radius:12px;box-shadow:0 0 0 6px #FFF1C9}
.rxa-tag{flex:none;margin-left:8px;font:700 12px var(--fb);color:#F2B43C;background:#151515;border-radius:999px;padding:3px 8px;vertical-align:2px;white-space:nowrap;display:inline-block}
.rxa-mark{background:#FFF1C9;border-radius:6px;padding:1px 3px}`;
const COMMON=`document.body.classList.add('live');S.obDone=true;S.screen=null;S.tab='card';S.install=false;S.pushAsk=false;S.me=S.me||'순자';S.pt='정희';
  const me=whoAmI(),now=Date.now();
  S.card.meds=[['혈압약 암로디핀','아침 8시 · 식후'],['치매약 아리셉트','밤 9시 · 자기 전'],
    ['에빅사정 10mg','하루 2번 · 식후 · 28일',{src:'rx',isNew:true}]];
  S.card.medNote=S.card.medNote||'';
  S.tasks=(S.tasks||[]).filter(t=>!t.date);
  S.tasks.push({id:'v1',l:'신경과 재진',s:'소견서에서 옮김',date:'2026-12-26',kind:'hosp',pt:1},{id:'v2',l:'처방약 타 오기',s:'28일치가 끝나는 날 · 처방전에서 옮김',date:'2026-12-26',kind:'med',pt:1});
  S.ptInfo={birth:'1948-03-12',sex:'남',blood:'A형 Rh+',hw:'168cm · 61kg',grade:'',dx:'고혈압, 알츠하이머병 치매 (G30.9)',allergy:'없어요',hosp:'○○병원 신경과, 동네 내과',ins:'국민건강보험',note:'',photo:'',consent:true};
  S.diary=[{d:isoDay(0),by:me,at:now,text:'오늘은 점심을 잘 드셨어요. 오후에 30분 산책했어요.\\n\\n[소견서 정리] 진단: 알츠하이머병 치매 (G30.9) · 다음 진료: 12월 26일(토) 신경과 재진 · 주의할 점: 밤에 자주 깨시면 횟수를 적어 두었다가 진료 때 말씀드리기'}];`;
const SC={
 meds:`S.cardOpen='meds';S._toast='3가지를 돌봄 카드에 넣었어요';S._toastGo='x';render();
   setTimeout(()=>{document.querySelectorAll('#app .z-panel .li').forEach(li=>{const t=li.textContent;if(/에빅사정/.test(t)){li.classList.add('rxa-new');li.firstElementChild.insertAdjacentHTML('beforeend','<i class="rxa-tag">새 약</i>');}});
     const g=document.querySelector('.toast-go');if(g)g.textContent='되돌리기';const sb=document.querySelector('#app .sc-btn .sc-bt');if(sb)sb.innerHTML='<b>처방전·소견서 찍기</b><small>사진은 이 폰 밖으로 안 나가요</small>';document.querySelector('#app .sc-btn .sc-soon')?.remove();const n=document.querySelector('#app .rxa-new');const s=document.querySelector('#app .scroll');if(n&&s)s.scrollTop=n.offsetTop-260;},250);`,
 ticket:`S.cardOpen=null;render();setTimeout(()=>{const s=document.querySelector('#app .scroll');if(s)s.scrollTop=9999;const tk=document.querySelector('#app .z-ticket');if(tk)tk.style.outline='4px solid #F2B43C';},250);`,
 prof:`S.ptProf=true;render();setTimeout(()=>{document.querySelectorAll('#app *').forEach(el=>{if(el.children.length===0&&/G30\\.9/.test(el.textContent))el.innerHTML=el.innerHTML.replace('알츠하이머병 치매 (G30.9)','<span class="rxa-mark">알츠하이머병 치매 (G30.9)</span>');});},250);`,
 diary:`S.diaryOpen=true;render();setTimeout(()=>{document.querySelectorAll('#app .zbk *').forEach(el=>{if(el.children.length===0&&el.textContent.includes('[소견서 정리]'))el.innerHTML=el.innerHTML.replace(/(\\[소견서 정리\\][^<]*)/,'<span class="rxa-mark">$1</span>');});},250);`,
};
const R=ROOT.split(path.sep).join('/');
for(const [k,set] of Object.entries(SC)){
  const js=COMMON+set;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`a-${k}.html`),html);}
console.log('ok');
