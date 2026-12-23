/* 처방전·소견서 2단계(화면만) 확인 캡처 (2026-12-01). 실제 index.html + js/rx.js 를 그대로 열고, 버튼을 차례로 눌러 각 화면을 찍어요.
   사진은 합성 이미지(캔버스로 그린 가짜 서류)만 써요 — 실제 처방전 사진은 쓰지 않아요.
   node docs/rx-stage2/make.js → out/*.html → 헤드리스 크롬 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px')
  .replace('<script src="/js/rx.js"></script>','<script src="js/rx.js"></script>');
const base=`*{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:852px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:852px!important;margin:0!important}`;
const COMMON=`window.addEventListener('error',ev=>document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;top:0;background:red;font-size:13px">'+ev.message+' @'+ev.lineno+'</h1>'));document.body.classList.add('live');S.obDone=true;S.screen=null;S.tab='card';S.install=false;S.pushAsk=false;S.me=S.me||'순자';S.pt='오경희';
  const now=Date.now();S.card.meds=[['혈압약 암로디핀','아침 8시 · 식후'],['치매약 아리셉트','밤 9시 · 자기 전']];S.card.medNote='';S.card.edited='문정란 님이 11/26 수정했어요';
  S.tasks=(S.tasks||[]).filter(t=>!t.date);S.diary=[];S.ptInfo={dx:'고혈압'};S.cardOpen=null;render();
  const Q=s=>document.querySelector(s),C=s=>{const e=Q(s);if(!e)throw new Error('없음 '+s);e.click();};
  const W=(ms,f)=>new Promise(r=>setTimeout(()=>{f&&f();r();},ms));
  const typeIn=(sel,v)=>{const e=Q(sel);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));};
  /* 합성 서류 사진: 어두운 책상 위 살짝 기운 흰 종이 + 줄 */
  const paper=()=>new Promise(r=>{const c=document.createElement('canvas');c.width=1200;c.height=1600;const g=c.getContext('2d');g.fillStyle='#3a3530';g.fillRect(0,0,1200,1600);
    g.save();g.translate(600,800);g.rotate(-0.05);g.fillStyle='#fbfaf6';g.fillRect(-470,-660,940,1320);g.fillStyle='#222';g.font='bold 54px sans-serif';g.textAlign='center';g.fillText('처 방 전',0,-560);
    g.fillStyle='#bbb';for(let i=0;i<12;i++)g.fillRect(-400,-460+i*80,700-(i%3)*120,18);g.restore();c.toBlob(b=>r(new File([b],'synthetic.jpg',{type:'image/jpeg'})),'image/jpeg',.9);});`;
const OPEN=`C('[data-act="rx-open"]');await W(80);`;
const AGREE=`${OPEN}C('[data-act="rx-c1"]');C('[data-act="rx-c2"]');C('[data-act="rx-consent-ok"]');await W(400);`;
const CROP=`${AGREE}rxTestPhoto(await paper());await W(400);`;
const RXSHEET=`${CROP}C('[data-act="rx-read"]');await W(3600);`;
const OPSHEET=`${AGREE}C('[data-act="rx-type"][data-v="op"]');rxTestPhoto(await paper());await W(400);C('[data-act="rx-read"]');await W(3600);`;
const SC={
 s01_consent:[`${OPEN}C('[data-act="rx-c1"]');await W(50);`],
 s02_cam:[`${AGREE}`],
 s03_crop:[`${CROP}`],
 s04_read:[`${CROP}C('[data-act="rx-read"]');await W(1500);`],
 s05_rx:[`${RXSHEET}`],
 s06_rx_type:[`${RXSHEET}C('[data-act="rx-typeon"]');await W(80);typeIn('#rxTypeIn','노바');await W(50);`],
 s07_rx_fixed:[`${RXSHEET}C('[data-act="rx-pick"]');await W(50);typeIn('[data-num="freq"]','2');await W(50);document.getElementById('rxSheet').scrollTop=9999;`],
 s08_zoom:[`${RXSHEET}C('[data-act="rx-zoom"]');await W(50);`],
 s09_saved:[`${RXSHEET}C('[data-act="rx-pick"]');await W(50);typeIn('[data-num="freq"]','2');await W(50);C('#rxOk');await W(700);const s=Q('#app .scroll'),p=Q('#app .z-panel');if(s&&p)s.scrollTop=p.offsetTop-260;`],
 s10_banner_after:[`${RXSHEET}C('[data-act="rx-pick"]');await W(50);typeIn('[data-num="freq"]','2');await W(50);C('#rxOk');await W(6500);const s=Q('#app .scroll'),p=Q('#app .z-panel');if(s&&p)s.scrollTop=p.offsetTop-260;`],
 s11_op:[`${OPSHEET}C('[data-act="rx-chip"][data-id="c1"]');await W(50);C('[data-act="rx-chip"][data-id="c4"]');await W(50);typeIn('[data-op="note"]','밤에 자주 깨시면 횟수를 적어 두기');await W(50);`],
 s12_op_bottom:[`${OPSHEET}C('[data-act="rx-chip"][data-id="c1"]');await W(50);C('[data-act="rx-chip"][data-id="c4"]');await W(50);typeIn('[data-op="note"]','밤에 자주 깨시면 횟수를 적어 두기');await W(50);document.getElementById('rxSheet').scrollTop=9999;`],
 s13_op_saved:[`${OPSHEET}C('[data-act="rx-chip"][data-id="c1"]');await W(50);C('[data-act="rx-chip"][data-id="c4"]');await W(50);C('#rxOpOk');await W(800);`],
 b01_consent:[`S.big=true;render();${OPEN}`],
 b05_rx:[`S.big=true;render();${RXSHEET}`],
 b11_op:[`S.big=true;render();${OPSHEET}C('[data-act="rx-chip"][data-id="c1"]');await W(50);C('[data-act="rx-chip"][data-id="c4"]');await W(50);`],
 b03_crop:[`S.big=true;render();${CROP}`],
};
const R=ROOT.split(path.sep).join('/');
for(const [k,[set]] of Object.entries(SC)){
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}</style></head>`)
    .replace('</body>',`<script>setTimeout(async()=>{try{${COMMON}${set}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red;font-size:14px">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}.html`),html);}
console.log(Object.keys(SC).join(' '));
/* 동작 점검(제목에 결과를 적어요): 되돌리기, Esc 닫기, 닫으면 사진·읽은 글 비움, 노란/빨간 남으면 버튼 꺼짐 */
{const t=`const out=[];${RXSHEET}out.push('btnOff='+Q('#rxOk').disabled);C('[data-act="rx-pick"]');await W(50);out.push('afterPick='+Q('#rxOk').disabled);typeIn('[data-num="freq"]','2');await W(50);out.push('afterFix='+Q('#rxOk').disabled);
 typeIn('[data-num="days"]','400');await W(50);out.push('days400='+Q('#rxOk').disabled+'/'+Q('[data-num="days"]').getAttribute('aria-invalid'));typeIn('[data-num="days"]','28');await W(50);
 const n0=S.card.meds.length;C('#rxOk');await W(700);out.push('meds+'+(S.card.meds.length-n0));C('[data-act="rx-undo"]');await W(100);out.push('undo='+(S.card.meds.length===n0));
 ${OPEN}await W(400);document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await W(100);out.push('escClosed='+!S.rx+'/'+(document.querySelector('#rxLayer .rx-ov').innerHTML===''));
 ${OPEN}await W(300);rxTestPhoto(await paper());await W(400);out.push('photo='+!!document.querySelector('#rxCrop img'));document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await W(100);out.push('cropClosed='+!document.querySelector('#rxCrop'));
 document.title='RESULT '+out.join(' ');`;
 const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}</style></head>`)
    .replace('</body>',`<script>setTimeout(async()=>{try{${COMMON}${t}}catch(e){document.title='ERR '+e.message}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,'t_check.html'),html);}
