/* 한 마디 창 버튼 크기·배치 시안 (2026-11-25, 실제 구현된 화면 위에 덧씌움). node docs/mind-photo/make4.js → out/q-*.html → 헤드리스
   지금 · A 반반 한 줄 · B 반반 + 붙인 사진은 아래 줄 · C 버튼을 글 칸 위로 · D 세로 큰 버튼 · E 글 칸 안 아이콘. 각 '기본'·'사진 붙인 뒤' */
const mk=require('fs').readFileSync(require('path').join(__dirname,'make.js'),'utf8');
const L=new Function('require','__dirname',mk.split('const V={')[0]+';return {PHOTO,base,CAM,src,ROOT,OUT,fs,path};')(require,__dirname);
const {PHOTO,CAM,src,ROOT,OUT,fs,path}=L;
const base=L.base.replace(/\.mp-scrim\{[^}]*\}/,'');
const EQ=`.mpop .p-line>.ob-voice,.mpop .p-line>.p-pb{height:50px;margin:0!important;padding:0 10px;border-radius:14px;justify-content:center;font-size:16px;font-weight:700;background:var(--chip,#F1EEE7);color:var(--ink2,#2C3639);align-self:stretch;width:100%;gap:7px}
.mpop .p-line>.p-pb svg,.mpop .p-line>.ob-voice svg{width:20px;height:20px}
.mpop .p-line>.p-pb.on{background:#E9E4D9;padding:0 6px}.mpop .p-line>.p-pb.on img{width:34px;height:34px;border-radius:10px}`;
const V={
 now:'',
 a:`.mpop .p-line{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px}${EQ}`,
 b:`.mpop .p-line{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px}${EQ}
   .q-att{display:flex;align-items:center;gap:10px;padding:8px;border-radius:14px;background:#F1EEE7}.q-att img{width:52px;height:52px;border-radius:12px;object-fit:cover}.q-att span{flex:1;font-size:15px;font-weight:600;color:#2C3639}.q-att b{width:30px;height:30px;border-radius:50%;background:#E2DED5;display:flex;align-items:center;justify-content:center;font-size:15px}`,
 c:`.mpop .p-line{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px}${EQ}`,
 d:`.mpop .p-line{display:grid!important;grid-template-columns:1fr!important;gap:8px}${EQ}.mpop .p-line>.ob-voice,.mpop .p-line>.p-pb{height:52px;justify-content:flex-start;padding:0 16px}.mpop .p-line>.p-pb.on{padding:0 8px}.mpop .p-line>.p-pb.on .p-xs{margin-left:auto}`,
 e:`.q-wrap{position:relative}.q-wrap textarea{padding-bottom:62px!important;min-height:150px}
   .q-ic{position:absolute;right:10px;bottom:10px;display:flex;gap:8px}.q-ic>*{width:48px;height:48px;border-radius:50%!important;padding:0!important;margin:0!important;justify-content:center;background:var(--chip,#F1EEE7)!important;font-size:0!important;gap:0!important;min-height:0}
   .q-ic svg{width:22px;height:22px}.q-th{position:absolute;left:10px;bottom:10px;display:flex;align-items:center;gap:6px;height:48px;padding:0 8px 0 4px;border-radius:14px;background:#E9E4D9;font:700 14px Pretendard;color:#2C3639}.q-th img{width:40px;height:40px;border-radius:10px;object-fit:cover}.q-th b{width:24px;height:24px;border-radius:50%;background:#D8D2C6;display:flex;align-items:center;justify-content:center;font-size:13px}
   .q-hint{font-size:13px;color:#888;margin-top:-4px}`,
};
/* DOM 옮기기 (b·c·e) */
const DOM={
 b:`const pb=pop.querySelector('.p-pb.on');if(pb){pb.outerHTML='<button class="p-pb">'+CAMS+'사진 바꾸기</button>';pop.querySelector('.p-line').insertAdjacentHTML('afterend','<div class="q-att"><img src="'+PH+'"><span>사진 1장을 같이 보내요</span><b>×</b></div>');}`,
 c:`const ln=pop.querySelector('.p-line'),ta=pop.querySelector('#mindNoteIn');ta.before(ln);`,
 e:`const ln=pop.querySelector('.p-line'),ta=pop.querySelector('#mindNoteIn');const w=document.createElement('div');w.className='q-wrap';ta.before(w);w.append(ta);
    const on=ln.querySelector('.p-pb.on');const ic=document.createElement('div');ic.className='q-ic';ic.append(ln.querySelector('.ob-voice'));
    if(on){on.remove();ic.insertAdjacentHTML('beforeend','<button class="p-pb">'+CAMS+'</button>');w.insertAdjacentHTML('beforeend','<span class="q-th"><img src="'+PH+'">사진 1장<b>×</b></span>');}else ic.append(ln.querySelector('.p-pb'));
    w.append(ic);ln.remove();w.insertAdjacentHTML('afterend','<div class="q-hint">🎙 말로 남기기 · 📷 사진 보내기</div>');`,
};
const R=ROOT.split(path.sep).join('/');
for(const [k,css] of Object.entries(V))for(const st of ['0','1']){
  const pre=`S.obDone=true;S.screen=null;S.tab='rest';S.mindEdit=false;S.mindShare=true;S._mindPopNew=false;S.minds=S.minds.filter(m=>m.d!==isoDay(0));S.minds.push({d:isoDay(0),v:.5,at:Date.now()});S.mindPop='note';S.mindNoteDraft='오늘은 영감이 밤새 잠을 못 잤어';${st==='1'?`S.mindPhotoDraft={blob:null,url:${JSON.stringify(PHOTO)}};`:''}`;
  const js=`${pre}render();setTimeout(()=>{const app=document.getElementById('app'),pop=app.querySelector('.mpop');const PH=${JSON.stringify(PHOTO)},CAMS=${JSON.stringify(CAM)};${DOM[k]||''}app.insertAdjacentHTML('beforeend','<i class="xs-home"></i>');},400);`;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}${css}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`q-${k}${st}.html`),html);}
console.log('ok');
