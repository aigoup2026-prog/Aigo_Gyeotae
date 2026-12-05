/* 12-05 2차: A+B 함께 + AI 문구 뺌(글자 인식) → make2 출력 out2. 1차는 make.js 그대로 */
/* 돌봄 카드 '처방전·소견서 찍어서 넣기' 버튼이 약 칸이 비어 있을 때 안 보이는 문제 — 시안 (2026-12-05). 앱 코드는 바꾸지 않아요.
   원인: 약이 없으면 약 칸을 열자마자 고치기 상태가 되고, 버튼은 고치는 중에는 안 붙어요. node make.js → out → make.sh */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out2');fs.mkdirSync(OUT,{recursive:true});
const SRC=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const css=`*{animation:none!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}
.xs-tag{position:fixed;left:12px;top:8px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}
.rx-pill{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 14px;border-radius:999px;background:#151515;color:#fff;font:700 14px var(--fb,Pretendard),sans-serif;border:0}
.rx-pill svg{width:17px;height:17px}.sec-h.rxh{display:flex;align-items:center;justify-content:space-between}
.rx-two{display:flex;gap:8px;margin:6px 0 10px}.rx-two>*{flex:1;margin:0!important;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;gap:6px;font:700 15px var(--fb,Pretendard),sans-serif}
.rx-two .rx-cam{background:#151515;color:#fff;border:0}.rx-two .rx-cam svg{width:18px;height:18px}
.rx-empty{font:500 15px var(--fb,Pretendard),sans-serif;color:#3A3F4E;margin:4px 0 2px}
.rx-self{display:block;text-align:center;width:100%;height:50px;border-radius:16px;border:1.5px solid #D8D1C5;background:#fff;font:700 15px var(--fb,Pretendard),sans-serif;color:#1F2430;margin:4px 0 10px}`;
const SCB=SRC.match(/const SC_BTN=`([^`]*)`/)[1].replace('<i class="sc-ai">AI</i>','').replace('AI가 약 이름과 먹는 때를 읽어 드려요','이미지를 찍어주시면 시스템이 읽어드려요');
const CAM='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
function setup(V,TAG,CAM,SC_BTN){
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.me='순자';S.pt='영수';S.role='carer';S.screen=null;S.tab='card';
  S.card.meds=(V==='full'||V==='editfull')?[['혈압약','아침 식후'],['당뇨약','저녁 식후']]:[];render();
  document.querySelector('[data-act="card-tile"][data-v="meds"]').click();if(V==='editfull'){const e=document.querySelector('.z-panel [data-act="card-edit"]');e&&e.click();}
  setTimeout(()=>{const p=document.querySelector('.z-panel');
    if(V==='A'||V==='editfull')p.insertAdjacentHTML('afterbegin',SC_BTN);
    if(V==='B'){S._cardBak&&(S.card=S._cardBak);S.cardEdit=null;S.card.meds=[];render();const q=document.querySelector('.z-panel');
      q.innerHTML=`<div class="white"><div class="sec-h"><h2 style="font-size:19px">꼭 드려야 할 약</h2></div><p class="rx-empty">아직 적힌 약이 없어요</p></div>${SC_BTN}<button class="rx-self">직접 적을게요</button>`;}
    if(V==='C'){const h=p.querySelector('.sec-h');h.classList.add('rxh');h.insertAdjacentHTML('beforeend',`<button class="rx-pill">${CAM}처방전 찍기</button>`);}
    if(V==='D'){const a=p.querySelector('.add-row');a.outerHTML=`<div class="rx-two">${a.outerHTML}<button class="rx-cam">${CAM}처방전으로 추가</button></div>`;}
    document.querySelectorAll('.sc-btn').forEach(b=>{b.querySelector('.sc-ai')?.remove();const m=b.querySelector('small');if(m)m.textContent='이미지를 찍어주시면 시스템이 읽어드려요';});const sc=[...document.querySelectorAll('#app .scroll')].pop(),pp=document.querySelector('.z-panel');if(sc&&pp)sc.scrollTop=pp.offsetTop-260;
    document.body.insertAdjacentHTML('beforeend','<span class="xs-tag">'+TAG+'</span>');},300);}
const V={full:'① 약이 있을 때',B:'② 약이 비었을 때 — 찍기 / 직접 적기',A:'③ 직접 적을게요 누른 뒤',editfull:'④ 약이 있을 때 연필(고치기) 누른 뒤'};
const R=ROOT.split(path.sep).join('/');
for(const [k,n] of Object.entries(V)){
  const js=`(${setup})(${JSON.stringify(k)},${JSON.stringify(n)},${JSON.stringify(CAM)},${JSON.stringify(SCB)});`;
  const html=SRC.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${css}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}.html`),html);}
