/* 마음 날씨 + 사진 시안 3차 (2026-11-25): 사용자 결정 — 주 간병인은 마음 날씨 남긴 뒤 '한 마디' 창에서 사진도 같이,
   그때 안 보냈으면 쉼 탭 B(버튼 옆 카메라)로 나중에. node docs/mind-photo/make3.js → out/p*.html. 앱 코드는 바꾸지 않아요 */
const mk=require('fs').readFileSync(require('path').join(__dirname,'make.js'),'utf8');
const L=new Function('require','__dirname',mk.split('const V={')[0]+';return {PHOTO,base,CAM,ALB,src,ROOT,OUT,fs,path};')(require,__dirname);
const {PHOTO,CAM,ALB,src,ROOT,OUT,fs,path}=L;
const base=L.base.replace(/.mp-scrim{[^}]*}/,"")+`
.mpop .p-row{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}.mpop .p-row .btn{flex-direction:column;height:auto;min-height:74px;padding:10px 4px;gap:6px;font-size:15px}
.mpop .p-row .btn svg{width:24px;height:24px}
.p-att{display:flex;align-items:center;gap:10px;padding:8px;border-radius:14px;background:#F1EEE7}.p-att img{width:56px;height:56px;border-radius:12px;object-fit:cover}.p-att span{flex:1;font-size:15px;font-weight:600;color:#2C3639}
.p-att b{width:30px;height:30px;border-radius:50%;background:#E2DED5;display:flex;align-items:center;justify-content:center;font-size:16px;color:#333}
.p-add{display:flex;align-items:center;justify-content:center;gap:8px;height:52px;border-radius:14px;border:1.5px dashed #B9B3A7;font-size:15.5px;font-weight:700;color:#2C3639}.p-add svg{width:22px;height:22px}
.p-big{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:16px;margin-top:8px}
.mp-chip{display:flex;align-items:center;gap:10px;margin-bottom:12px}.mp-chip img{width:52px;height:52px;border-radius:12px;object-fit:cover}
.mp-chip span{font-size:14.5px;font-weight:600;flex:1;line-height:1.35}.mp-chip span small{display:block;font-size:12.5px;font-weight:500;opacity:.7}
.mp-chip b{width:28px;height:28px;border-radius:50%;background:rgba(21,21,21,.12);display:flex;align-items:center;justify-content:center;font-size:15px}
.mp-cam{height:56px;border-radius:16px;border:1.8px solid var(--zink);display:flex;align-items:center;justify-content:center;color:var(--zink);position:relative;background:transparent}
.mp-cam svg{width:24px;height:24px}.mp-cam em{position:absolute;top:-7px;right:-7px;width:22px;height:22px;border-radius:50%;background:var(--zink);color:var(--zbg);font:700 12px/22px Pretendard;font-style:normal;text-align:center}
.p-sent{display:flex;align-items:center;gap:12px;margin-top:14px}.p-sent img{width:64px;height:64px;border-radius:14px;object-fit:cover}.p-sent span{font-size:14.5px;font-weight:600;line-height:1.4}.p-sent small{display:block;font-size:12.5px;font-weight:500;opacity:.7}`;
const CSS2=`
.p-line{display:flex;gap:8px;align-items:center}.p-line .ob-voice{margin:0!important}
.p-pb{display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 14px;border-radius:20px;background:#F1EEE7;font-size:15px;font-weight:700;color:#2C3639}.p-pb svg{width:19px;height:19px}
.p-pb.on{padding:0 6px 0 4px;background:#E9E4D9}.p-pb.on img{width:32px;height:32px;border-radius:16px;object-fit:cover}.p-pb.on b{width:24px;height:24px;border-radius:50%;background:#D8D2C6;display:flex;align-items:center;justify-content:center;font-size:13px}
.p-none{margin-top:8px;font-size:14px;font-weight:600;color:var(--zink);opacity:.62}`;
const CSS3=`.p-x{width:28px;height:28px;border-radius:50%;background:rgba(21,21,21,.12);display:flex;align-items:center;justify-content:center;font-size:15px}`;
const NOTE='오늘은 영감이 밤새 잠을 못 잤어';
const REC=(note)=>`S.minds=S.minds.filter(m=>m.d!==isoDay(0));S.minds.push({d:isoDay(0),v:.5,${note?`note:'${NOTE}',`:''}at:new Date(new Date().setHours(15,12)).toISOString()});`;
const BASE="S.obDone=true;S.screen=null;S.tab='rest';S.mindEdit=false;S.mindShare=true;S._mindPopNew=false;";
const V={
 /* ① 남기기 누른 직후: 한 마디 창에 '사진' 버튼이 하나 더 */
 p1:[BASE+REC(false)+"S.mindPop='ask';",`const m=app.querySelector('.mpop .macts');m.className='macts p-row';m.insertAdjacentHTML('beforeend','<button class="btn line">${CAM}사진 넣기</button>');
   app.querySelector('.mpop .mp-q').textContent='한 마디나 사진을 남기실래요?';app.querySelector('.mpop .mp-x').textContent='없이 남길게요';`],
 /* ② 글로 쓰기: 한 마디 + 사진 붙이기 */
 p2:[BASE+REC(false)+"S.mindPop='note';S.mindNoteDraft='"+NOTE+"';",`{const sv=app.querySelector('.mpop [data-act="mind-note-save"]');if(sv)sv.textContent='이대로 남기기';}const vb=app.querySelector('.mpop .ob-voice');const ln=document.createElement('div');ln.className='p-line';vb.before(ln);ln.append(vb);ln.insertAdjacentHTML('beforeend','<span class="p-pb on"><img src="${PHOTO}">사진 1장<b>×</b></span>');`],
 p2b:[BASE+REC(false)+"S.mindPop='note';S.mindNoteDraft='"+NOTE+"';",`{const sv=app.querySelector('.mpop [data-act="mind-note-save"]');if(sv)sv.textContent='이대로 남기기';}const vb=app.querySelector('.mpop .ob-voice');const ln=document.createElement('div');ln.className='p-line';vb.before(ln);ln.append(vb);ln.insertAdjacentHTML('beforeend','<span class="p-pb">${CAM}사진 보내기</span>');`],
 /* ③ 보낸 뒤 확인 창 */
 p3:[BASE+REC(true)+"S.mindPop='done';",`const q=app.querySelector('.mpop .kquote');q.insertAdjacentHTML('afterend','<img class="p-big" src="${PHOTO}">');q.querySelector('small').textContent='오늘 남긴 한 마디 · 사진 1장';`],
 /* ④ 그때 안 보냈으면: 쉼 탭 B (다시 고르기 옆 카메라) */
 p4:[BASE+REC(true),`const c=app.querySelector('.z-cta');c.classList.remove('one');c.insertAdjacentHTML('afterbegin','<button class="mp-cam">${CAM}</button>');app.querySelector('.z-say').insertAdjacentHTML('afterend','<p class="p-none">오늘은 사진을 남기지 않으셨어요</p>');`],
 /* ⑤ B 로 사진 고른 뒤: 위에 붙은 사진 + 보내기 */
 p5:[BASE+REC(true),`const c=app.querySelector('.z-cta');c.classList.remove('one');c.insertAdjacentHTML('afterbegin','<button class="mp-cam">${CAM}<em>1</em></button>');
   c.querySelector('.z-go').textContent='사진 보내기';
   app.querySelector('.z-say').insertAdjacentHTML('afterend','<div class="p-sent"><img src="${PHOTO}"><span style="flex:1">사진 1장 · 아직 안 보냈어요<small>‘사진 보내기’를 누르면 가족에게 가요</small></span><b class="p-x">×</b></div>');`],
 /* ⑥ 보낸 뒤 쉼 탭 */
 p6:[BASE+REC(true),`const s=app.querySelector('.z-say');s.insertAdjacentHTML('afterend','<div class="p-sent"><img src="${PHOTO}"><span>오늘의 사진 · 가족에게 보냈어요<small>눌러서 크게 보기 · 바꾸기</small></span></div>');`],
};
const R=ROOT.split(path.sep).join('/');
for(const [k,[pre,inj]] of Object.entries(V)){
  const js=`${pre}render();setTimeout(()=>{const app=document.getElementById('app');${inj}app.insertAdjacentHTML('beforeend','<i class="xs-home"></i>');},300);`;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}${CSS2}${CSS3}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:999999;background:red">'+e.message+'</h1>')}},1200);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}.html`),html);}
console.log('ok');
