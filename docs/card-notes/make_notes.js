/* 돌봄 카드 '특이사항' 시안(2026-11-14): 기본은 최근 한 건만, '전체 이력 보기'를 누르면 이전 기록. 구현 전 시안.
   index.html(?demo) 돌봄 카드 화면에 DOM·CSS만 얹어 헤드리스 크롬으로 렌더. 사용: node docs/card-notes/make_notes.js → out/*.html */
const fs=require("fs"),path=require("path");
const ROOT=path.resolve(__dirname,"..","..");
const src=fs.readFileSync(path.join(ROOT,"index.html"),"utf8");
const OUT=path.join(__dirname,"out");fs.mkdirSync(OUT,{recursive:true});
const FONT=`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800;900&display=swap">`;
const NOANIM=`<style>*{animation:none!important;transition:none!important}.fresh-in,.in,.hin,.open-in,.just-checked,.enter{opacity:1!important}.scroll{scrollbar-width:none}</style>`;
const STUB=`<script>window.pushResync=window.pushResync||function(){};window.pushAskMaybe=window.pushAskMaybe||function(){};window.DB=window.DB||{};</script>`;
const CSS=`
.n-meta{font-size:13.5px;color:var(--faint);font-weight:700}.n-meta b{color:var(--ink2)}
.n-txt{font-size:17px;line-height:1.55;color:var(--ink);word-break:keep-all}
.n-latest{display:flex;flex-direction:column;gap:6px}
.n-more{align-self:flex-start;min-height:40px;padding:4px 2px;font-size:15px;font-weight:700;color:var(--accent)}
.n-hist{display:flex;flex-direction:column;margin-top:2px}
.n-item{position:relative;padding:10px 0 12px 18px;border-left:2px solid var(--line);display:flex;flex-direction:column;gap:4px}
.n-item::before{content:'';position:absolute;left:-6px;top:16px;width:10px;height:10px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 2px #fff}
.n-item.now::before{background:var(--accent)}.n-item:not(.now)::before{background:#CFC8BB}
.n-item .n-txt{font-size:15.5px}
.n-add{display:flex;gap:8px;align-items:center}.n-add .add-input{flex:1;min-height:46px;font-size:15.5px}.n-add .mini.pri{min-height:46px}
.n-warm{background:#FFF7E8;border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:4px}
.n-row{display:flex;gap:12px;align-items:flex-start;background:#FFF7E8;border-radius:14px;padding:11px 13px;text-align:left;width:100%}
.n-row .d{width:46px;text-align:center;font-size:12px;font-weight:800;color:#9A6A12;flex:none}.n-row .d b{display:block;font-size:21px;color:var(--ink);line-height:1.1}
.n-row .n-txt{font-size:16px}.n-row small{display:block;font-size:13px;color:var(--sub);margin-top:2px}
.n-row.old{background:var(--bg)}.n-row.old .d{color:var(--faint)}
.n-head{display:flex;justify-content:space-between;align-items:center}.n-head b{font-size:17px}
.n-count{font-size:13px;color:var(--faint);font-weight:600}
.n-sheet-scrim{position:absolute;inset:0;background:rgba(31,42,46,.4);z-index:40}
.n-sheet{position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:26px 26px 0 0;padding:22px 20px 28px;z-index:41;display:flex;flex-direction:column;gap:12px;max-height:78%;overflow:hidden}
.n-sheet h3{margin:0;font-size:19px;font-weight:900}.n-sheet .n-month{font-size:13px;font-weight:800;color:var(--faint);margin-top:6px}
.n-fold{align-self:stretch;min-height:44px;border-radius:12px;background:#EFEAE1;font-size:15px;font-weight:700;color:var(--sub);text-align:center}
`;
const NOTES=[
 {d:'11/14 (토) 오후 2:10',dd:'14',dw:'토',who:'순자',t:'점심 뒤 어지럽다고 하셔서 30분 누워 계셨어요. 저녁엔 괜찮아지셨어요.'},
 {d:'11/12 (목)',dd:'12',dw:'목',who:'지수',t:'병원에서 혈압약을 5mg에서 10mg으로 늘렸어요. 아침에 어지럼이 있는지 봐 주세요.'},
 {d:'11/9 (월)',dd:'9',dw:'월',who:'순자',t:'밤에 두 번 깨셨어요. 낮잠을 조금 줄여 볼게요.'},
 {d:'11/5 (목)',dd:'5',dw:'목',who:'찬우',t:'주간보호센터 차량이 9시에서 9시 20분으로 바뀌었어요.'}];
const N=JSON.stringify(NOTES);
const PEN=`<button class="pencil" aria-label="특이사항 적기">\${ICON.pencil}</button>`;
const latest=`<div class="n-latest"><div class="n-meta"><b>\${N[0].d}</b> · \${N[0].who}</div><div class="n-txt">\${N[0].t}</div></div>`;
const hist=`<div class="n-hist">\${N.map((n,i)=>\`<div class="n-item \${i?'':'now'}"><div class="n-meta"><b>\${n.d}</b> · \${n.who}</div><div class="n-txt">\${n.t}</div></div>\`).join('')}</div>`;
const rows=(all)=>`\${(${all}?N:N.slice(0,1)).map((n,i)=>\`<div class="n-row \${i?'old':''}"><span class="d">\${n.dw}<b>\${n.dd}</b></span><span><span class="n-txt">\${n.t}</span><small>\${n.who} · \${n.d}</small></span></div>\`).join('')}`;

/* A: 카드 맨 위 구역(종이 안) — 최근 1건 + '전체 이력 보기 (4) ›' → 펼치면 세로 타임라인 */
const A=(open)=>`const N=${N};const p=document.querySelector('.paper');
 p.insertAdjacentHTML('afterbegin',\`<div class="white"><div class="sec-h"><h2>특이사항</h2>${PEN}</div>${open?hist:latest}
   <button class="n-more">\${${open}?'접기 ⌃':'전체 이력 보기 (4) ›'}</button></div>\`);`;
/* B: 종이 바깥 별도 카드(오늘 '이번 주' 상자처럼) — 머리줄에 '이력 보기' 알약, 날짜 블록 줄 */
const B=(open)=>`const N=${N};const p=document.querySelector('.paper');
 p.insertAdjacentHTML('beforebegin',\`<div class="white" style="gap:10px"><div class="n-head"><b>특이사항</b><button class="cal-btn">\${${open}?'접기':'이력 보기 (4)'}</button></div>${rows(open)}
   \${${open}?'':'<span class="small">가족이 같이 보는 메모예요. 병원·약·컨디션 변화를 적어 두세요.</span>'}</div>\`);`;
/* C: 카드 맨 아래 메모(종이 안) — 따뜻한 메모 상자 + 바로 적는 칸 + 이력 링크 */
const C=(open)=>`const N=${N};const p=document.querySelector('.paper');
 p.insertAdjacentHTML('beforeend',\`<div class="white"><div class="sec-h"><h2>특이사항</h2><span class="n-count">최근 · 4건</span></div>
   \${${open}?\`${hist}\`:\`<div class="n-warm"><div class="n-meta"><b>\${N[0].d}</b> · \${N[0].who}</div><div class="n-txt">\${N[0].t}</div></div>\`}
   <div class="n-add"><input class="add-input" placeholder="오늘 특이사항 적기"><button class="mini pri">남기기</button></div>
   <button class="n-more">\${${open}?'접기 ⌃':'전체 이력 보기 (4) ›'}</button></div>\`);
 document.querySelector('.scroll').scrollTop=9999;`;
/* D: 종이 아래 별도 카드 + 이력은 아래 시트로 */
const D=(open)=>`const N=${N};const p=document.querySelector('.paper');
 p.insertAdjacentHTML('afterend',\`<div class="white" style="gap:10px"><div class="n-head"><b>특이사항</b><span class="n-count">가장 최근</span></div>${rows(false)}
   <div style="display:flex;gap:8px"><button class="btn line" style="min-height:46px;font-size:16px">전체 이력 보기 (4)</button><button class="btn primary" style="min-height:46px;font-size:16px">특이사항 적기</button></div></div>\`);
 document.querySelector('.scroll').scrollTop=9999;
 if(${open}){const ph=document.querySelector('.phone');ph.insertAdjacentHTML('beforeend',\`<div class="n-sheet-scrim"></div><div class="n-sheet"><h3>특이사항 이력</h3><span class="small">최근 것이 위예요 · 4건</span>
   <div class="n-month">11월</div>${hist}<button class="n-fold">닫기</button></div>\`);}`;

/* E: 기본은 B(종이 위 별도 카드·날짜 블록 줄·이력 보기 알약), 이력은 A(같은 자리에서 세로 타임라인) — 2026-11-14 사용자 선택 */
const E=(open)=>`const N=${N};const p=document.querySelector('.paper');
 p.insertAdjacentHTML('beforebegin',\`<div class="white" style="gap:10px"><div class="n-head"><b>특이사항</b><span style="display:flex;gap:6px;align-items:center"><button class="cal-btn">\${${open}?'접기':'이력 보기 (4)'}</button>${PEN}</span></div>
   \${${open}?\`${hist}\`:\`${rows(false)}\`}
   \${${open}?'':'<span class="small">가족이 같이 보는 메모예요. 병원·약·컨디션 변화를 적어 두세요.</span>'}</div>\`);`;

const mk=(name,js)=>{
  let s=src.replace('<head>',`<head><base href="file:///${ROOT.replace(/\\/g,'/')}/">`)
    .replace('</head>',FONT+NOANIM+`<style>${CSS}</style>`+'</head>')
    .replace('<script src="/js/supabase.js"></script>','<script src="/js/supabase.js"></script>'+STUB)
    .replace('</body>','<script>setTimeout(()=>{try{S.obDone=true;S.screen=null;S.from=null;S.tab="card";render();'+js+'}catch(e){document.title="ERR "+e.message;document.body.insertAdjacentHTML("afterbegin","<pre style=\\"position:fixed;z-index:99;background:#fff\\">"+e.stack+"</pre>");}},700);</script></body>');
  fs.writeFileSync(path.join(OUT,name+'.html'),s);
};
const V={a:A,b:B,c:C,d:D,e:E};
for(const k of Object.keys(V)){mk(k+'-1',V[k](false));mk(k+'-2',V[k](true));}
const TITLE={a:'A · 카드 맨 위 구역 — 최근 1건, 펼치면 타임라인',b:'B · 종이 바깥 별도 카드 — 오늘 \'이번 주\' 상자처럼, 이력 보기 알약',c:'C · 카드 맨 아래 메모 — 바로 적는 칸이 보임',d:'D · 종이 아래 카드 + 이력은 시트로',e:'E · 기본은 B(별도 카드·날짜 블록) + 이력은 A(같은 자리 타임라인) — 2026-11-14 선택'};
for(const k of Object.keys(V)){
  fs.writeFileSync(path.join(OUT,k+'.html'),`<!doctype html><html lang="ko"><head><meta charset="utf-8">${FONT}<style>body{margin:0;background:#F4F3EE;font-family:'Noto Sans KR',sans-serif;color:#1F2A2E}
  .wrap{padding:22px 26px 26px}h1{font-size:22px;margin:0 0 4px;font-weight:800}p{margin:0 0 16px;font-size:14px;color:#5B6569}.row{display:flex;gap:22px}.row img{width:430px;display:block;border-radius:28px;box-shadow:0 14px 36px rgba(0,0,0,.14)}
  .cap{font-size:13px;color:#8C9396;margin-top:8px;text-align:center}</style></head><body><div class="wrap"><h1>특이사항 ${TITLE[k]}</h1><p>왼쪽: 기본(가장 최근 1건만) · 오른쪽: '전체 이력 보기'를 누른 뒤. 돌봄 카드의 다른 구역은 그대로예요.</p>
  <div class="row"><div><img src="${k}-1.png"><div class="cap">기본</div></div><div><img src="${k}-2.png"><div class="cap">전체 이력 보기</div></div></div></div></body></html>`);
}
console.log("made 8 pages + 4 sheets");
