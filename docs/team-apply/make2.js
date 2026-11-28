/* AI 처방전·소견서 읽기만 넣은 시안 + '구현 예정' 표기 (2026-11-28). node docs/team-apply/make2.js → out/p-*.html → 헤드리스
   make.js 의 팀 코드 가져오기 부분을 그대로 써요. 앱 코드는 바꾸지 않아요 */
const fs=require('fs'),path=require('path');
const mk=fs.readFileSync(path.join(__dirname,'make.js'),'utf8');
const L=new Function('require','__dirname',mk.split('/* 바뀐 뒤(a)에만')[0]+';return {T_CSS,T_JS,base,src0,ROOT,OUT};')(require,__dirname);
const {T_CSS,T_JS,base,src0,ROOT,OUT}=L;
const CSS=T_CSS+`
.sc-soon{font-style:normal;flex:none;font:700 12px Pretendard,sans-serif;color:#151515;background:#F2B43C;border-radius:999px;padding:4px 9px}
.sc-soonbar{position:absolute;left:50%;top:104px;transform:translateX(-50%);z-index:3;display:flex;align-items:center;gap:6px;height:32px;padding:0 14px;border-radius:999px;background:#F2B43C;color:#151515;font:700 13.5px Pretendard,sans-serif;white-space:nowrap}
.sc-sheet .sc-soonbar{position:static;transform:none;display:inline-flex;margin:2px 0 4px}
.sr-ok.soon{background:#151515;opacity:1;flex-direction:column;gap:2px;height:62px}.sr-ok.soon small{font-size:12.5px;font-weight:600;color:rgba(255,255,255,.65)}`;
const JS=`(function(){${T_JS}
  const SOON='<span class="sc-soonbar">구현 예정 · 지금은 예시 화면이에요</span>';
  const BTN=SC_BTN.replace('<i class="sc-ai">AI</i>','<i class="sc-soon">구현 예정</i>').replace('AI가 약 이름과 먹는 때를 읽어 드려요','AI가 약 이름과 먹는 때를 읽어 드릴 거예요');
  const _v=vScan;window.vScan=function(){let h=_v();const tp=document.createElement('template');tp.innerHTML=h;const w=tp.content.querySelector('.sc-wrap');
    if(S.scan==='done'){const top=w.querySelector('.sh-top');top&&top.insertAdjacentHTML('afterend',SOON);
      const ok=w.querySelector('.sr-ok');if(ok){ok.classList.add('soon');ok.disabled=true;ok.innerHTML='구현 예정이라 아직 넣지 않아요<small>지금 보이는 약은 예시예요</small>';}}
    else w.insertAdjacentHTML('beforeend',SOON);return tp.innerHTML;};
  const _c=window.vCard;window.vCard=function(){const h=_c.apply(this,arguments);const tp=document.createElement('template');tp.innerHTML=h;
    const p=tp.content.querySelector('.z-panel');if(p&&S.cardOpen==='meds'&&!S.cardEdit)p.insertAdjacentHTML('afterbegin',BTN);return tp.innerHTML;};
  const _r=window.render;window.render=function(){const x=_r.apply(this,arguments);if(S.scan)document.getElementById('app').insertAdjacentHTML('beforeend',window.vScan());return x;};})();`;
const CARD="S.obDone=true;S.screen=null;S.tab='card';S.cardOpen='meds';";
const SH={meds:'',cam:"S.scan='cam';",read:"S.scan='read';",done:"S.scan='done';"};
const R=ROOT.split(path.sep).join('/');
for(const [k,pre] of Object.entries(SH)){
  const js=`${CARD}${pre}render();setTimeout(()=>{document.getElementById('app').insertAdjacentHTML('beforeend','<i class="xs-home"></i>');},400);`;
  const html=src0.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}${CSS}</style></head>`)
    .replace('</body>',`<script>${JS}</script><script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`p-${k}.html`),html);}
console.log('ok');
