/* 돌봄 카드 저장을 PDF → 이미지로, 링크 만들기 없애기 — 시안 (2026-11-20)
   node docs/card-save-img/make.js → out/*.html (index.html ?demo 에 시안 화면을 덧그려요. 앱 코드는 바꾸지 않아요) */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const W=390,H=844;
const CSS=`<style>*{animation:none!important;transition:none!important}#gtSplash{display:none!important}
body{display:block!important;background:#F2EEE8!important;margin:0}.phone{width:${W}px!important;height:${H}px!important;border-radius:0!important;box-shadow:none!important;transform:none!important}
/* 시안 전용 */
.xs-scrim{position:absolute;inset:0;background:rgba(21,21,21,.42);z-index:50}
.xs-sheet{position:absolute;left:0;right:0;bottom:0;z-index:51;background:#FAFAF8;border-radius:28px 28px 0 0;padding:14px 20px 30px;display:flex;flex-direction:column;gap:14px;font-family:inherit;color:#151515}
.xs-grab{width:44px;height:5px;border-radius:3px;background:#D6D3CC;align-self:center}
.xs-h{display:flex;justify-content:space-between;align-items:flex-end}.xs-h b{font-size:21px;font-weight:800}.xs-h span{font-size:13px;color:rgba(21,21,21,.55)}
.xs-prev{height:330px;border-radius:18px;background:#EDEBE5;display:flex;align-items:center;justify-content:center;overflow:hidden;border:1px solid #E2DFD8}
.xs-prev img{max-height:310px;max-width:92%;border-radius:8px;box-shadow:0 6px 22px rgba(0,0,0,.14)}
.xs-btn{height:58px;border-radius:18px;border:0;font:inherit;font-size:18px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:10px}
.xs-btn.pri{background:#151515;color:#fff}.xs-btn.line{background:#fff;color:#151515;border:1.5px solid #151515}
.xs-btn svg{width:22px;height:22px}
.xs-seg{display:flex;gap:8px}.xs-seg button{flex:1;height:58px;line-height:1.2;border-radius:14px;border:1.5px solid #D6D3CC;background:#fff;font:inherit;font-size:16px;font-weight:800;color:#151515}
.xs-seg button.on{background:#151515;border-color:#151515;color:#fff}.xs-seg small{display:block;font-size:11.5px;font-weight:600;opacity:.65;margin-top:1px}
.xs-note{font-size:13.5px;color:rgba(21,21,21,.6);line-height:1.5;text-align:center}
.xs-tag{position:absolute;left:12px;top:12px;z-index:60;background:#151515;color:#fff;font-size:13px;font-weight:800;padding:6px 12px;border-radius:12px}
</style>`;
const DL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>';
const SEND='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 13v6h14v-6"/></svg>';
/* 시안 화면: 공통 바탕 = 주 간병인 돌봄카드 탭, 링크 칸 없음 */
const base="S.obDone=true;S.screen=null;S.from=null;S.tab='card';S.cardShare=null;S.shared=false;render();";
const prevImg='IMGURL';
const V={
 /* 안 A: 지금 저장 창 그대로, 글자만 사진으로 */
 a:`${base}S.savePop='done';S._saveNew=false;render();const p=document.querySelector('.svpop');
   p.querySelector('.sv-pdf').textContent='PNG';p.querySelector('.sv-t').textContent='사진으로 저장했어요';
   p.querySelector('.sv-s').innerHTML='<span class="sv-file">'+S.pt+'_돌봄카드_11월20일.png</span><br>휴대폰 사진(갤러리)에 저장됐어요.';
   [...p.children].filter(e=>/링크/.test(e.textContent)&&!e.classList.contains('macts')).forEach(e=>e.remove());p.querySelector('.macts').innerHTML='<button class="btn line">카톡으로 보내기</button><button class="btn primary">확인</button>';
   document.getElementById('app').insertAdjacentHTML('beforeend','<span class="xs-tag">A · 바로 저장</span>');`,
 /* 안 B: 미리보기 시트 → 사진 저장 / 보내기 */
 b:`${base}cardImage().then(r=>{const IMGURL=r.url;document.getElementById('app').insertAdjacentHTML('beforeend','<div class="xs-scrim"></div><div class="xs-sheet"><i class="xs-grab"></i><div class="xs-h"><b>돌봄 카드 사진</b><span>한 장으로 저장돼요</span></div><div class="xs-prev"><img src="'+${prevImg}+'"></div><button class="xs-btn pri">${DL}사진으로 저장</button><button class="xs-btn line">${SEND}카톡 등으로 보내기</button></div><span class="xs-tag">B · 미리보기</span>');});`,
 /* 안 C: 미리보기 + PNG/JPG 고르기 */
 c:`${base}cardImage().then(r=>{const IMGURL=r.url;document.getElementById('app').insertAdjacentHTML('beforeend','<div class="xs-scrim"></div><div class="xs-sheet"><i class="xs-grab"></i><div class="xs-h"><b>돌봄 카드 사진</b><span>파일 형식을 골라요</span></div><div class="xs-prev" style="height:270px"><img src="'+${prevImg}+'" style="max-height:250px"></div><div class="xs-seg"><button class="on">PNG<small>글자가 선명해요</small></button><button>JPG<small>파일이 가벼워요</small></button></div><button class="xs-btn pri">${DL}사진으로 저장</button><button class="xs-btn line">${SEND}카톡 등으로 보내기</button></div><span class="xs-tag">C · 형식 고르기</span>');});`,
};
const page=(k,js)=>src.replace('<head>',`<head><base href="file:///${ROOT.replace(/\\/g,'/')}/">`).replace('</head>',CSS+'</head>')
  .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.title='ERR '+e.message;document.body.insertAdjacentHTML('afterbegin','<pre style="position:fixed;z-index:99;background:#fff">'+e.stack+'</pre>');}},1200);</script></body>`);
for(const [k,js] of Object.entries(V))fs.writeFileSync(path.join(OUT,k+'.html'),page(k,js));
/* 이미지 모양 1: 지금 PDF 와 같은 A4 모양을 그대로 사진으로 */
fs.writeFileSync(path.join(OUT,'img-a4.html'),page('img-a4',"document.body.innerHTML='';const el=document.createElement('div');el.className='pcard';el.innerHTML=cardPrintHtml();el.style.cssText='position:static;left:0';document.body.appendChild(el);document.body.style.background='#fff';"));
/* 이미지 모양 2: 폰 화면 비율 세로 카드 (R2 때 만든 cardImage 그림) */
fs.writeFileSync(path.join(OUT,'img-phone.html'),page('img-phone',"cardImage().then(r=>{document.body.innerHTML='';document.body.style.background='#E9E6DF';const i=new Image();i.src=r.url;i.style.cssText='display:block;margin:20px auto;width:380px;box-shadow:0 8px 30px rgba(0,0,0,.15);border-radius:10px';document.body.appendChild(i);});"));
console.log('ok',Object.keys(V).join(' '),'img-a4 img-phone');
