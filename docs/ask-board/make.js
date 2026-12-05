/* 부탁한 일·부탁받은 일·누가 맡았는지 한눈에 보는 도구 — 시안 4개 (2026-12-05). 앱 코드는 바꾸지 않아요.
   node make.js → out/*.html → make.sh. 위: 주 간병인 / 아래: 가족(지훈)
   1 오늘 화면 '부탁 현황' 접는 줄 · 2 '부탁 모아 보기' 아래 창(상태 칸 나눔) · 3 가족 탭 맨 위 '부탁 보드' · 4 사람별로 묶어 보기 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const SRC=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const css=`*{animation:none!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}
.xs-tag{position:fixed;left:12px;top:8px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}
.xs-new{outline:3px dashed #E0452B;outline-offset:4px;border-radius:16px}
.ab{font-family:var(--fb,Pretendard),sans-serif;color:#1F2430}
.ab-sum{display:flex;align-items:center;justify-content:space-between;width:100%;padding:14px 2px;border:0;border-top:1px solid #E7E1D6;background:none;font:600 15px var(--fb,Pretendard),sans-serif;color:#1F2430}
.ab-sum .chips{display:flex;gap:6px}.ab-c{font-style:normal;font-size:12.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:#F2EEE8;color:#3A3F4E}
.ab-c.wait{background:#FFF0D6;color:#8A5A00}.ab-c.took{background:#E3EEF5;color:#2E5873}.ab-c.done{background:#E6F2E2;color:#3C6B35}
.ab-row{display:flex;align-items:center;gap:10px;padding:10px 2px;border-top:1px solid #F0EBE2}
.ab-d{flex:none;width:42px;text-align:center;line-height:1.1}.ab-d b{display:block;font-size:17px;font-weight:700}.ab-d small{font-size:11px;color:#7A7F8C;font-weight:600}
.ab-t{flex:1;min-width:0}.ab-t b{display:block;font-size:15.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ab-t span{font-size:12.5px;color:#5A6070}
.ab-who{flex:none;display:flex;align-items:center;gap:5px;font-size:13px;font-weight:700}.ab-who .av{width:22px!important;height:22px!important;font-size:10px!important}
.ab-who.wait{color:#8A5A00}.ab-who.wait i{font-style:normal;width:22px;height:22px;border-radius:50%;border:1.5px dashed #C9A35A;display:inline-block}
.ab-btn{flex:none;min-height:34px;padding:0 12px;border-radius:999px;border:0;background:#151515;color:#fff;font-size:13px;font-weight:700}
.ab-dim{position:absolute;inset:0;background:rgba(20,24,32,.45);z-index:900}
.ab-sheet{position:absolute;left:0;right:0;bottom:0;max-height:78%;overflow:hidden;background:#FFFCF7;border-radius:28px 28px 0 0;padding:18px 20px 40px;z-index:901}
.ab-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}.ab-hd b{font-size:20px;font-weight:800}.ab-hd button{height:36px;padding:0 14px;border-radius:999px;border:1px solid #D8D1C5;background:#fff;font-weight:700}
.ab-seg{display:flex;gap:6px;background:#F2EEE8;border-radius:16px;padding:4px;margin-bottom:6px}.ab-seg span{flex:1;text-align:center;padding:9px 0;border-radius:12px;font-size:14px;font-weight:700;color:#5A6070}.ab-seg span.on{background:#fff;color:#1F2430;box-shadow:0 1px 3px rgba(0,0,0,.08)}
.ab-seg em{font-style:normal;margin-left:3px;color:#B5562F}
.ab-card{background:#fff;border-radius:22px;padding:16px;margin:0 0 14px;box-shadow:0 1px 0 rgba(0,0,0,.04)}
.ab-card h3{margin:0 0 10px;font-size:17px;font-weight:800}
.ab-cols{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.ab-col{border-radius:16px;padding:10px 8px;text-align:center}.ab-col b{display:block;font-size:26px;font-weight:800;line-height:1.1}.ab-col span{font-size:12.5px;font-weight:700}
.ab-col.wait{background:#FFF0D6;color:#8A5A00}.ab-col.took{background:#E3EEF5;color:#2E5873}.ab-col.done{background:#E6F2E2;color:#3C6B35}
.ab-ppl{display:flex;flex-direction:column;gap:8px;margin-top:12px}.ab-p{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700}.ab-p .bar{flex:1;height:8px;border-radius:4px;background:#F2EEE8;overflow:hidden}.ab-p .bar i{display:block;height:100%;background:#2E5873;border-radius:4px}
.ab-p .av{width:24px!important;height:24px!important;font-size:10px!important}.ab-p small{font-size:13px;color:#5A6070;font-weight:600;width:44px;text-align:right}
.ab-grp{margin-top:6px}.ab-gh{display:flex;align-items:center;gap:8px;padding:12px 2px 6px;font-size:15px;font-weight:800}.ab-gh .av{width:26px!important;height:26px!important;font-size:11px!important}.ab-gh i{font-style:normal;width:26px;height:26px;border-radius:50%;border:1.5px dashed #C9A35A}
.ab-gh small{font-size:12.5px;color:#7A7F8C;font-weight:600}
.ab-sec{font-size:13px;font-weight:800;color:#7A7F8C;margin:14px 2px 2px}`;
function setup(KID,V,TAG){
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.me='순자';S.pt='영수';S.mindShare=true;
  Object.keys(FAM).forEach(k=>delete FAM[k]);FAM['지훈']={rel:'아들',c:'h',role:'admin'};FAM['민지']={rel:'딸',c:'j',role:'admin'};
  if(KID){S.role='admin';S.viewer='지훈';S.screen='child';S.ktab=V==='v3'?'family':'home';}else{S.role='carer';S.screen=null;S.tab=V==='v3'?'family':'home';}
  const T=[['처방약 타 오기','오후 · 약국',0,'open'],['센터 귀가 맞이','4시',0,'지훈'],['신경과 진료 모시고 가기','오전 10시',3,'민지'],['김장 김치 가져다 드리기','저녁',5,'지훈'],['건강검진 같이 가기','보건소 · 오전 9시',9,'open']];
  S.tasks=T.map(([l,s,n,a])=>({l,s,date:n?isoDay(n):undefined,ask:a,reads:a==='open'?['지훈']:undefined}));S.slots=[];S.done={};render();
  const DW=n=>{const x=new Date();x.setDate(x.getDate()+n);return {d:x.getDate(),w:n===0?'오늘':n===1?'내일':KD[x.getDay()]};};
  const me=S.viewer,nm=l=>KID?l.replace(/^순자 님 /,'엄마 '):l;
  const who=a=>a==='open'?`<span class="ab-who wait"><i></i>기다리는 중</span>`:`<span class="ab-who">${av(a,'xs')}${KID&&a===me?'내가':esc(a)}</span>`;
  const rowH=(x,btn)=>{const d=DW(x[2]);return `<div class="ab-row"><span class="ab-d"><b>${d.d}</b><small>${d.w}</small></span><div class="ab-t"><b>${esc(nm(x[0]))}</b><span>${esc(x[1])}</span></div>${btn&&KID&&x[3]==='open'?'<button class="ab-btn">내가 할게요</button>':who(x[3])}</div>`;};
  const wait=T.filter(x=>x[3]==='open'),took=T.filter(x=>x[3]!=='open'),mine=T.filter(x=>x[3]===me);
  const app=document.getElementById('app'),sc=()=>[...document.querySelectorAll('#app .scroll')].pop();
  const bento=()=>document.querySelector('#app .z-bento');
  if(V==='v1'){const h=`<div class="ab xs-new" style="margin:4px 0 8px"><button class="ab-sum"><span>${KID?'엄마가 부탁한 일':'가족에게 부탁한 일'} ${T.length}개</span><span class="chips"><em class="ab-c wait">기다림 ${wait.length}</em><em class="ab-c took">${KID?'내가 '+mine.length:'맡음 '+took.length}</em><span style="margin-left:4px">⌃</span></span></button>${T.map(x=>rowH(x,1)).join('')}</div>`;
    bento().insertAdjacentHTML('beforebegin',h);}
  if(V==='v2'){const list=(KID?wait:wait).map(x=>rowH(x,1)).join('');
    app.insertAdjacentHTML('beforeend',`<div class="ab-dim"></div><div class="ab-sheet ab xs-new"><div class="ab-hd"><b>${KID?'엄마 부탁 모아 보기':'부탁 모아 보기'}</b><button>닫기</button></div>
      <div class="ab-seg"><span class="on">기다리는 중<em>${wait.length}</em></span><span>${KID?'내가 맡은 일':'맡았어요'}<em>${KID?mine.length:took.length}</em></span><span>다 했어요</span></div>${list}
      <p class="ab-sec">${KID?'내가 맡은 일':'맡았어요'}</p>${(KID?mine:took).map(x=>rowH(x)).join('')}</div>`);
    const tl=document.querySelector('#app .z-tile.next .k');if(tl)tl.insertAdjacentHTML('beforeend','');}
  if(V==='v3'){const ppl=['지훈','민지'].map(n=>{const c=T.filter(x=>x[3]===n).length;return `<div class="ab-p">${av(n,'xs')}<span style="width:44px">${esc(n)}</span><span class="bar"><i style="width:${c/T.length*100}%"></i></span><small>${c}개</small></div>`;}).join('')+`<div class="ab-p"><i style="width:24px;height:24px;border-radius:50%;border:1.5px dashed #C9A35A;display:inline-block"></i><span style="width:44px">아직</span><span class="bar"><i style="width:${wait.length/T.length*100}%;background:#E0A93B"></i></span><small>${wait.length}개</small></div>`;
    const h=`<div class="ab ab-card xs-new" style="margin-top:46px"><h3>${KID?'엄마 부탁 보드':'부탁 보드'}</h3><div class="ab-cols"><div class="ab-col wait"><b>${wait.length}</b><span>기다리는 중</span></div><div class="ab-col took"><b>${took.length}</b><span>맡았어요</span></div><div class="ab-col done"><b>1</b><span>이번 주 다 함</span></div></div><div class="ab-ppl">${ppl}</div></div>`;
    const s=sc(),art=s&&s.querySelector('svg[aria-label*="가족"]');let blk=art;while(blk&&blk.parentElement!==s)blk=blk.parentElement;if(blk)blk.insertAdjacentHTML('beforebegin',h);else if(s)s.insertAdjacentHTML('afterbegin',h);}
  if(V==='v4'){const grp=(hd,items,btn)=>`<div class="ab-grp">${hd}${items.map(x=>rowH(x,btn)).join('')}</div>`;
    const g=[grp(`<div class="ab-gh"><i></i>아직 아무도 안 맡았어요 <small>${wait.length}개</small></div>`,wait,1),grp(`<div class="ab-gh">${av('지훈','xs')}${KID?'내가 맡은 일':'지훈'} <small>${T.filter(x=>x[3]==='지훈').length}개</small></div>`,T.filter(x=>x[3]==='지훈')),grp(`<div class="ab-gh">${av('민지','xs')}민지 <small>1개</small></div>`,T.filter(x=>x[3]==='민지'))].join('');
    bento().insertAdjacentHTML('beforebegin',`<div class="ab xs-new" style="margin:4px 0 8px"><button class="ab-sum"><span>${KID?'엄마 부탁 · 누가 맡았나':'부탁 · 누가 맡았나'}</span><span>⌃</span></button>${g}</div>`);}
  const go=()=>{const s=sc(),el=document.querySelector('.xs-new');if(s&&el&&V!=='v2')s.scrollTop=el.getBoundingClientRect().top+s.scrollTop-(V==='v3'?170:200);};
  [200,700].forEach(t=>setTimeout(go,t));
  setTimeout(()=>document.body.insertAdjacentHTML('beforeend','<span class="xs-tag">'+TAG+'</span>'),300);}
const V={v1:'1 오늘 화면 부탁 현황 접는 줄',v2:'2 부탁 모아 보기 창',v3:'3 가족 탭 맨 위 부탁 보드',v4:'4 사람별로 묶어 보기'};
const R=ROOT.split(path.sep).join('/');
for(const kid of [0,1])for(const [k,n] of Object.entries(V)){
  const js=`(${setup})(${kid},${JSON.stringify(k)},${JSON.stringify(n+(kid?' · 가족':' · 주 간병인'))});`;
  fs.writeFileSync(path.join(OUT,`${kid?'k':'c'}-${k}.html`),SRC.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${css}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`));}
