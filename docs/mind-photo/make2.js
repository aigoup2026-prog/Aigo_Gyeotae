/* 마음 날씨 + 사진 시안 2차 (2026-11-25): 보내는 쪽 E~I, 가족이 받는 쪽 k1~k5. node docs/mind-photo/make2.js → out/*.html
   make.js 의 예시 사진·공통 CSS 를 그대로 가져와요. 앱 코드는 바꾸지 않아요 */
const mk=require('fs').readFileSync(require('path').join(__dirname,'make.js'),'utf8');
const L=new Function('require','__dirname',mk.split('const V={')[0]+';return {PHOTO,base,CAM,ALB,src,ROOT,OUT,fs,path};')(require,__dirname);
const {PHOTO,CAM,src,ROOT,OUT,fs,path}=L;
const base=L.base+`
.e-att{display:flex;align-items:center;gap:10px;padding:8px;border-radius:14px;background:rgba(255,255,255,.45)}.e-att img{width:46px;height:46px;border-radius:10px;object-fit:cover}.e-att span{flex:1;font-size:14px;font-weight:600}.e-att b{font-size:13px;font-weight:700;text-decoration:underline}
.e-cam{display:inline-flex;align-items:center;gap:6px;height:44px;padding:0 14px;border-radius:12px;border:1.5px solid var(--zink);font-size:14.5px;font-weight:700;color:var(--zink)}.e-cam svg{width:20px;height:20px}
.f-pill{display:inline-flex;align-items:center;gap:8px;margin-top:10px;height:40px;padding:0 14px 0 6px;border-radius:20px;background:rgba(255,255,255,.55);font-size:14px;font-weight:700;color:var(--zink)}.f-pill img{width:30px;height:30px;border-radius:50%;object-fit:cover}
.g-hero{position:absolute;left:0;right:0;top:0;height:330px;z-index:0;background:url("${PHOTO}") center 30%/cover}
.g-hero::after{content:'';position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,.25),rgba(0,0,0,.05) 40%,var(--zbg) 100%)}
.g-on .z-shape{display:none!important}.g-on .z-top,.g-on .z-pre,.g-on .z-word,.g-on .z-post{position:relative;z-index:1;color:#fff!important}.g-on .z-date{color:#fff!important}
.g-chg{position:absolute;right:22px;top:262px;z-index:2;display:flex;align-items:center;gap:6px;height:36px;padding:0 12px;border-radius:18px;background:rgba(0,0,0,.45);color:#fff;font:700 13px Pretendard}.g-chg svg{width:16px;height:16px}
.h-add{margin-top:14px;display:flex;align-items:center;gap:12px;padding:12px;border-radius:16px;border:2px dashed rgba(21,21,21,.35)}.h-add i{width:52px;height:52px;border-radius:12px;background:rgba(255,255,255,.5);display:flex;align-items:center;justify-content:center}.h-add i svg{width:26px;height:26px}
.h-add span{font-size:15px;font-weight:700;line-height:1.35}.h-add small{display:block;font-size:12.5px;font-weight:500;opacity:.7}
.i-two{display:grid!important;grid-template-columns:1fr 1fr!important;gap:10px}.i-ph{display:flex;align-items:center;justify-content:center;gap:8px;height:56px;border-radius:16px;border:1.8px solid var(--zink);font-size:16px;font-weight:700;color:var(--zink)}.i-ph svg{width:22px;height:22px}
.k-ph{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px;margin-top:4px}
.k-card{margin:0 0 12px;border-radius:24px;overflow:hidden;background:#fff;position:relative}.k-card img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}
.k-card .bd{position:absolute;left:12px;top:12px;display:flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:16px;background:rgba(255,255,255,.9);font:800 14px Pretendard;color:#151515}
.k-card .cp{padding:12px 16px 14px;font:600 15px/1.5 Pretendard;color:#2C3639}.k-card .cp small{display:block;color:#888;font-size:12.5px;margin-top:2px}
.mood-ph{background:url("${PHOTO}") center/cover!important;color:#fff!important}.mood-ph::before{content:'';position:absolute;inset:0;border-radius:inherit;background:linear-gradient(rgba(0,0,0,.05),rgba(0,0,0,.55))}.mood-ph>*{position:relative;color:#fff!important}
.vw{position:absolute;inset:0;z-index:97;background:#111;display:flex;flex-direction:column;font-family:Pretendard;color:#fff}
.vw .tp{display:flex;justify-content:space-between;align-items:center;padding:56px 20px 14px;font-size:15px;font-weight:700}.vw .tp b{width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.15);display:flex;align-items:center;justify-content:center;font-size:20px}
.vw img{width:100%;aspect-ratio:1;object-fit:cover;margin-top:30px}.vw .cap{padding:18px 22px}.vw .cap h4{margin:0;font-size:22px}.vw .cap p{margin:6px 0 0;font-size:16px;line-height:1.5;color:#ddd}
.vw .ac{margin-top:auto;display:grid;grid-template-columns:1fr 1.4fr;gap:10px;padding:0 20px 46px}.vw .ac span{height:54px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:700;background:rgba(255,255,255,.14)}.vw .ac span.y{background:#F2B43C;color:#151515}`;
const CARER="S.obDone=true;S.screen=null;S.tab='rest';S.mindEdit=true;S.mindDraft=.5;";
const KID="S.obDone=true;S.screen='child';S.viewer='지민';";
const UP=n=>`app.querySelector('.scroll').insertAdjacentHTML('afterbegin','<style>#app .scroll>*{translate:0 -${n}px}</style>');`;
const V={
 e:[CARER+"S.mindNote=true;",`const nb=app.querySelector('.z-note-b');nb.style.flexWrap='wrap';nb.insertAdjacentHTML('afterbegin','<span class="e-cam">${CAM}사진</span>');app.querySelector('#mindNoteIn').value='오늘은 영감이 밤새 잠을 못 잤어';
   app.querySelector('.z-note').insertAdjacentHTML('beforeend','<div class="e-att"><img src="${PHOTO}"><span>사진 1장</span><b>빼기</b></div>');`],
 f:[CARER,`app.querySelector('.z-post').insertAdjacentHTML('afterend','<div class="f-pill"><img src="${PHOTO}">오늘의 사진 · 바꾸기</div>');`],
 g:[CARER,`const m=app.querySelector('.z-mind');m.classList.add('g-on');m.insertAdjacentHTML('afterbegin','<div class="g-hero"></div><div class="g-chg">${CAM}사진 바꾸기</div>');`],
 h:["S.obDone=true;S.screen=null;S.tab='rest';S.mindEdit=false;S.minds=S.minds.filter(m=>m.d!==isoDay(0));S.minds.push({d:isoDay(0),v:.5,note:'오늘은 영감이 밤새 잠을 못 잤어',at:new Date(new Date().setHours(15,12)).toISOString()});",`const d=app.querySelector('.z-data');d.insertAdjacentHTML('afterend','<div class="h-add"><i>${CAM}</i><span>오늘 한 장 더하기<small>남긴 마음 날씨에 사진을 붙여 가족에게 보여 줘요</small></span></div>');`],
 i:[CARER,`const c=app.querySelector('.z-cta');c.classList.remove('one');c.classList.add('i-two');c.insertAdjacentHTML('afterbegin','<button class="i-ph">${CAM}사진과 함께</button>');`],
 k1:[KID+"S.ktab='mind';",`const p=app.querySelector('.kq3 p');p.insertAdjacentHTML('afterend','<img class="k-ph" src="${PHOTO}">');`+UP(150)],
 k2:[KID+"S.ktab='mind';",`const h=app.querySelector('.bars3');h.insertAdjacentHTML('beforebegin','<div class="k-card"><img src="${PHOTO}"><span class="bd">☁ 오늘 · 구름</span><div class="cp">“오늘은 영감이 밤새 잠을 못 잤어”<small>엄마가 오후 3:12에 남긴 사진</small></div></div>');`],
 k3:[KID+"S.ktab='home';S.mindShare=true;S.minds=S.minds.filter(m=>m.d!==isoDay(0));S.minds.push({d:isoDay(0),v:.5,note:'오늘은 영감이 밤새 잠을 못 잤어',at:new Date().toISOString()});",`const t=app.querySelector('.z-tile.mood');t.classList.add('mood-ph');t.querySelector('.z-dsp').textContent='구름';t.querySelectorAll('small,.z-sub,p').forEach(x=>{if(/아직|골랐/.test(x.textContent))x.textContent='조금 흐려요';});t.insertAdjacentHTML('beforeend','<small style="margin-top:auto;font:700 12.5px Pretendard">📷 사진 1장</small>');`+UP(300)],
 k5:[KID+"S.ktab='mind';",`app.insertAdjacentHTML('beforeend','<div class="vw"><div class="tp"><span>엄마 · 11월 25일 오후 3:12</span><b>×</b></div><img src="${PHOTO}"><div class="cap"><h4>☁ 구름 · 조금 흐려요</h4><p>“오늘은 영감이 밤새 잠을 못 잤어”</p></div><div class="ac"><span>전화</span><span class="y">안부 보내기</span></div></div>');`],
};
const R=ROOT.split(path.sep).join('/');
for(const [k,[pre,inj]] of Object.entries(V)){
  const js=`${pre}render();setTimeout(()=>{const app=document.getElementById('app');${inj}app.insertAdjacentHTML('beforeend','<i class="xs-home"></i>');},300);`;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.title='ERR '+e.message;document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:999999;background:red">'+e.message+'</h1>')}},1200);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}.html`),html);}
/* k4: 잠금 화면 알림 (앱 밖) */
fs.writeFileSync(path.join(OUT,'k4.html'),`<!doctype html><html><head><meta charset="utf-8"><base href="file:///${R}/"><link rel="stylesheet" href="fonts/pretendard.css"><style>
body{margin:0;width:393px;height:793px;background:linear-gradient(160deg,#5A6E8C,#2E3A52);font-family:Pretendard;color:#fff;overflow:hidden;position:relative}
.t{text-align:center;margin-top:70px;font-size:17px;font-weight:600}.c{text-align:center;font-size:84px;font-weight:700;line-height:1;margin-top:4px}
.n{margin:60px 12px 0;border-radius:22px;background:rgba(245,245,245,.85);color:#151515;padding:12px 14px}
.h{display:flex;align-items:center;gap:8px;font-size:13px;color:#555}.h i{width:22px;height:22px;border-radius:6px;background:#F2D45A;display:block}.h span{margin-left:auto}
.n b{display:block;font-size:15.5px;margin-top:8px}.n p{margin:3px 0 0;font-size:15px;line-height:1.4}.n img{display:block;width:100%;aspect-ratio:2/1;object-fit:cover;border-radius:12px;margin-top:10px}
.lab{position:absolute;left:16px;right:16px;bottom:110px;font-size:13.5px;line-height:1.5;color:#dfe5f0;text-align:center}
</style></head><body><div class="t">11월 25일 수요일</div><div class="c">15:12</div>
<div class="n"><div class="h"><i></i>곁에<span>지금</span></div><b>엄마 마음 날씨: 구름 · 사진 1장</b><p>“오늘은 영감이 밤새 잠을 못 잤어”</p><img src="${PHOTO}"></div>
<div class="lab">안드로이드는 알림에 사진이 크게 보여요.<br>아이폰은 글자만 오고, 누르면 앱에서 사진을 봐요.</div></body></html>`);
console.log('ok');
