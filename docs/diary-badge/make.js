/* 간병일지 칸 '체크 + 날짜' 문구 시안 (2026-11-29). node docs/diary-badge/make.js → out/*.html → 헤드리스
   아이폰 크기(393×793). 시안마다 '쓴 날'·'안 쓴 날'(마지막 기록 3일 전). 앱 코드는 바꾸지 않아요 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const CK='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const base=`*{animation-duration:0s!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}
.xs-tag{position:fixed;left:12px;top:6px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}
#app .z-diary .k em.db-g{color:#2F7D5B!important;font-weight:700!important}#app .z-diary .k em.db-m{color:rgba(21,21,21,.55)!important}#app .z-diary .k em.db-pill.on{color:#fff!important}#app .z-diary .k em.db-pill.off{color:rgba(21,21,21,.62)!important}
.db-pill{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 9px;border-radius:999px;font-size:12.5px!important;font-weight:700!important;margin-left:8px!important;vertical-align:1px}
.db-pill.on{background:#2F7D5B;color:#fff!important}.db-pill.off{background:rgba(21,21,21,.08);color:rgba(21,21,21,.62)!important}
.db-dot{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;margin-right:5px;vertical-align:-4px}
.db-dot.on{background:#2F7D5B;color:#fff}.db-dot.off{border:1.6px solid rgba(21,21,21,.35)}
.db-strip{display:flex;gap:5px;margin-left:8px;vertical-align:-3px}.db-strip i{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;font:700 10px Pretendard;font-style:normal;background:rgba(21,21,21,.07);color:rgba(21,21,21,.5)}
.db-strip i.on{background:#2F7D5B;color:#fff}.db-strip i.t{outline:1.6px solid #151515;outline-offset:1px}`;
/* 시안: [이름, 쓴 날 html, 안 쓴 날 html] — .z-diary .k 의 '간병일지' 뒤 em 을 바꿔요 */
const V={
 a:['A · ✓ 오늘 / 마지막 기록', `<em class="db-g">${CK} 오늘</em>`, `<em class="db-m">마지막 기록 3일 전</em>`],
 b:['B · ✓ 시각 / 어제·며칠 전', `<em class="db-g">${CK} 오늘 오후 3:12</em>`, `<em class="db-m">오늘 아직 · 마지막 11월 26일</em>`],
 c:['C · 동그라미 + 날짜', `<em><span class="db-dot on">${CK}</span>11월 29일 (오늘)</em>`, `<em><span class="db-dot off"></span>11월 26일이 마지막</em>`],
 d:['D · 알약 배지', `<em class="db-pill on">${CK} 오늘</em>`, `<em class="db-pill off">3일 전</em>`],
 e:['E · 이번 주 점 7개', `<span class="db-strip">${['월','화','수','목','금','토','일'].map((d,i)=>`<i class="${[0,2,5].includes(i)?'on':''} ${i===5?'t':''}">${[0,2,5].includes(i)?CK.replace('width="13" height="13"','width="10" height="10"'):d}</i>`).join('')}</span>`,
   `<span class="db-strip">${['월','화','수','목','금','토','일'].map((d,i)=>`<i class="${[0,2].includes(i)?'on':''} ${i===5?'t':''}">${[0,2].includes(i)?CK.replace('width="13" height="13"','width="10" height="10"'):d}</i>`).join('')}</span>`],
};
const R=ROOT.split(path.sep).join('/');
for(const [k,[name,on,off]] of Object.entries(V))for(const st of ['on','off']){
  const js=`document.body.classList.add('live');S.obDone=true;S.screen=null;S.tab='card';S.install=false;S.pushAsk=false;S.me=S.me||'순자';
    const me=whoAmI(),now=Date.now();S.diary=[{d:isoDay(-3),by:me,text:'병원 동행했어요. 선생님이 낮에 햇볕 쬐며 산책을 자주 하시라고 하셨어요.',at:now-3*864e5}];
    ${st==='on'?"S.diary.push({d:isoDay(0),by:me,text:'오늘은 점심을 잘 드셨어요. 오후에 30분 산책했어요.',at:now});":''}render();
    setTimeout(()=>{const em=document.querySelector('.z-diary .k em');if(em)em.outerHTML=${JSON.stringify(st==='on'?on:off)};
      const d=document.querySelector('.z-diary');d&&d.scrollIntoView({block:'center'});document.body.insertAdjacentHTML('beforeend','<span class="xs-tag">${name} · ${st==='on'?'쓴 날':'안 쓴 날'}</span>');},300);`;
  const html=src.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}-${st}.html`),html);}
console.log('ok');
