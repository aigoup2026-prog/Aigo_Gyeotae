/* 마음 날씨 + 사진 함께 보내기 시안 (2026-11-25). node docs/mind-photo/make.js → out/*.html → 헤드리스로 찍어 compare.html 로 묶어요.
   ?demo 쉼 탭(구름)에 시안 요소를 덧붙여요. 앱 코드는 바꾸지 않아요. 사진은 SVG 로 그린 예시 그림 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const PHOTO='data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><rect width="300" height="300" fill="#E9D9C2"/><rect x="40" y="30" width="150" height="150" rx="6" fill="#BFDDE8"/><rect x="40" y="30" width="150" height="150" rx="6" fill="none" stroke="#fff" stroke-width="8"/><path d="M115 30v150M40 105h150" stroke="#fff" stroke-width="6"/><circle cx="160" cy="62" r="16" fill="#F7E08A"/><rect y="200" width="300" height="100" fill="#B98A62"/><path d="M215 200c-6-40 4-70 22-92 4 30-6 60-22 92z" fill="#6FA86E"/><path d="M230 200c10-36 30-56 52-66-6 30-24 52-52 66z" fill="#5E9A62"/><rect x="205" y="190" width="50" height="45" rx="6" fill="#D9705F"/><rect x="70" y="205" width="62" height="54" rx="10" fill="#F4F1EA"/><path d="M132 220c18 0 18 26 0 26" fill="none" stroke="#F4F1EA" stroke-width="8"/><ellipse cx="101" cy="208" rx="27" ry="6" fill="#8B5A3C"/></svg>`);
const base=`*{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}
#gtSplash{display:none!important}.sbar{display:none!important}body{margin:0;display:block!important;padding:0!important}.phone{margin:0!important;left:0!important;position:relative!important}
.phone{width:393px!important;height:793px!important;border-radius:0!important;box-shadow:none!important;transform:none!important}
nav{margin-bottom:46px!important}nav::after{display:none!important}
.xs-home{position:absolute;left:50%;bottom:8px;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:#151515;z-index:91}
#app .z-mind .z-pre{margin-top:20px!important}
.ph-th{width:34px;height:34px;border-radius:9px;object-fit:cover;display:block}
.mp-chip{display:flex;align-items:center;gap:10px;margin-bottom:12px}.mp-chip img{width:52px;height:52px;border-radius:12px;object-fit:cover}
.mp-chip span{font-size:14.5px;font-weight:600;flex:1}.mp-chip b{width:28px;height:28px;border-radius:50%;background:rgba(21,21,21,.12);display:flex;align-items:center;justify-content:center;font-size:15px}
.mp-cam{height:56px;border-radius:16px;border:1.8px solid var(--zink);display:flex;align-items:center;justify-content:center;color:var(--zink);position:relative}
.mp-cam svg{width:24px;height:24px}.mp-cam em{position:absolute;top:-7px;right:-7px;width:22px;height:22px;border-radius:50%;background:var(--zink);color:var(--zbg);font:700 12px/22px Pretendard;font-style:normal;text-align:center}
.mp-pola{position:absolute;right:26px;top:118px;width:128px;padding:8px 8px 26px;background:#fff;border-radius:6px;transform:rotate(6deg);box-shadow:0 8px 22px rgba(0,0,0,.18);z-index:3}
.mp-ic svg{width:30px;height:30px;display:block}.mp-pola img{width:100%;aspect-ratio:1;object-fit:cover;display:block;border-radius:2px}.mp-pola small{position:absolute;left:0;right:0;bottom:6px;text-align:center;font:600 11.5px Pretendard;color:#555}
.mp-scrim{position:absolute;inset:0;background:rgba(0,0,0,.38);z-index:95}
.mp-sheet{position:absolute;left:0;right:0;bottom:0;z-index:96;background:#FAFAF8;border-radius:26px 26px 0 0;padding:14px 22px 46px;font-family:Pretendard}
.mp-sheet .gr{width:40px;height:5px;border-radius:3px;background:#D5D2CB;margin:0 auto 16px}
.mp-sheet h3{margin:0;font-size:21px;font-weight:800;color:#151515}.mp-sheet p{margin:6px 0 18px;font-size:15px;color:#666;line-height:1.5}
.mp-sheet .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.mp-sheet .bt{height:96px;border-radius:18px;background:#EEEBE4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-size:16px;font-weight:700;color:#151515}
.mp-sheet .bt svg{width:30px;height:30px}
.mp-sheet .skip{margin-top:12px;height:54px;border-radius:16px;background:#151515;color:#fff;display:flex;align-items:center;justify-content:center;font-size:16.5px;font-weight:700}`;
const CAM='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z"/><circle cx="12" cy="13.2" r="3.6"/></svg>';
const ALB='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/></svg>';
const V={
 a:`const d=app.querySelector('.z-data');d.insertAdjacentHTML('beforeend','<button class="z-dr">${CAM}<span>사진 함께 보내기</span><img class="ph-th" src="${PHOTO}"><i>바꾸기</i></button>');`,
 b:`const c=app.querySelector('.z-cta');c.classList.remove('one');c.insertAdjacentHTML('afterbegin','<button class="mp-cam">${CAM}<em>1</em></button>');
    app.querySelector('.z-ctl').insertAdjacentHTML('afterbegin','<div class="mp-chip"><img src="${PHOTO}"><span>사진 1장을 같이 보내요</span><b>×</b></div>');`,
 c:`app.querySelector('.z-mind').insertAdjacentHTML('beforeend','<div class="mp-pola"><img src="${PHOTO}"><small>오늘의 한 장</small></div>');`,
 c0:`app.querySelector('.z-mind').insertAdjacentHTML('beforeend','<div class="mp-pola" style="background:rgba(255,255,255,.55);box-shadow:none;border:2px dashed rgba(21,21,21,.35)"><div style="aspect-ratio:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#151515;font:700 14px Pretendard"><span class="mp-ic">${CAM}</span>사진 넣기</div><small>눌러서 골라요</small></div>');`,
 d:`app.insertAdjacentHTML('beforeend','<div class="mp-scrim"></div><div class="mp-sheet"><div class="gr"></div><h3>사진도 같이 보낼까요?</h3><p>오늘 있었던 일을 사진 한 장으로 가족에게 보여 줄 수 있어요.</p><div class="two"><div class="bt">${ALB}앨범에서 고르기</div><div class="bt">${CAM}사진 찍기</div></div><div class="skip">사진 없이 보내기</div></div>');`,
};
for(const [k,inj] of Object.entries(V)){
  const js=`S.obDone=true;S.screen=null;S.tab='rest';S.mindEdit=true;S.mindDraft=.5;render();setTimeout(()=>{const app=document.getElementById('app');${inj}app.insertAdjacentHTML('beforeend','<i class="xs-home"></i>');},300);`;
  const html=src.replace('<head>',`<head><base href="file:///${ROOT.split(path.sep).join('/')}/">`).replace('</head>',`<style>${base}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.title='ERR '+e.message}},1200);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}.html`),html);}
console.log('ok');
