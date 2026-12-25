/* 처방전에서 같은 약의 함량(mg)만 바뀐 경우 — 시안 (2026-12-25). 앱 코드는 바꾸지 않아요.
   (A 를 js/rx.js 에 구현한 뒤에는 '지금' 그림이 예전과 달라요 — 이 스크립트는 기록용, 확인은 test.js)
   예전엔 '있던 약'으로 보고 카드에 옛 함량이 남아요. sh make.sh → out/*.png · compare.png */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out'),R=ROOT.split(path.sep).join('/');fs.mkdirSync(OUT,{recursive:true});
const SRC=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
let RX=fs.readFileSync(path.join(ROOT,'js/rx.js'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const idx=JSON.parse(fs.readFileSync(path.join(ROOT,'data/index.json'),'utf8'));
const DICT=JSON.parse(fs.readFileSync(path.join(ROOT,'data',idx.drugs),'utf8')).items.filter(i=>/^(노바스크정|다이아벡스정|리피토정)/.test(i[0]));
const css=`*{animation:none!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}
.dz-t{margin:0 0 2px;font-size:var(--rx-sub);font-weight:600;color:#6B4A12}
.dz-row{display:flex;align-items:stretch;gap:8px;margin:12px 0 0}.dz-row>div{flex:1;border-radius:14px;background:#fff;padding:10px 12px;box-shadow:inset 0 0 0 1.5px rgba(21,21,21,.12)}
.dz-row small{display:block;font-size:var(--rx-sub);font-weight:600;color:rgba(21,21,21,.6)}.dz-row b{display:block;font-size:24px;font-weight:800;margin-top:2px}
.dz-row i{font-style:normal;align-self:center;font-size:20px;font-weight:800;color:#6B4A12}.dz-row .n{box-shadow:inset 0 0 0 2px #151515}
.dz-big{display:flex;gap:8px;margin-top:10px}.dz-big button{flex:1;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 6px;min-height:calc(var(--rx-btnH) + 6px);border-radius:14px;border:0;font-size:var(--rx-btn);font-weight:700;background:#fff;color:#151515;box-shadow:inset 0 0 0 1.5px rgba(21,21,21,.18)}
.dz-big .p{background:#151515;color:#fff;box-shadow:none}.dz-ft{display:flex;justify-content:space-between;margin-top:6px}
.dz-op{display:flex;flex-direction:column;gap:8px;margin-top:12px}.dz-op .rx-cand{min-height:60px}.dz-op .rx-cand b{font-size:var(--rx-item)}
.dz-old{text-decoration:line-through;color:rgba(21,21,21,.5);font-weight:600}.rx-tag.dz-ch{background:#F2B43C;color:#151515}
.dz-info{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding:8px 12px;border-radius:12px;background:#FFF6DC;font-size:var(--rx-sub);font-weight:600;color:#6B4A12}`;
const HOOK=`;window.__mk=function(V,DICT){
  const S_=AS();S_.card.meds=[['노바스크정 5mg','하루 1번 · 아침 식후',{cat:'혈압'}],['다이아벡스정 500mg','하루 2번 · 식후',{cat:'당뇨'}]];
  ENG.dict=DICT;L.type='rx';
  L.rx=buildRx({issued:'2026-12-24',chips:[],rows:[{read:'노바스크정 10mg',dose:'1',freq:'1',days:'28',usage:'아침 식후',conf:95,box:{x0:0,y0:0,x1:9,y1:9}},{read:'다이아벡스정 500mg',dose:'1',freq:'2',days:'28',usage:'식후',conf:95},{read:'리피토정 10mg',dose:'1',freq:'1',days:'28',usage:'저녁 식후',conf:95}]});
  window.__first=JSON.stringify([L.rx.items[0].name,L.rx.items[0].existing,L.rx.items[0].kind]);
  L.step='read';draw();L.step='rx';showSheet();
  const c=document.getElementById('rxCard_r1'),ok=document.getElementById('rxOk'),lg=document.getElementById('rxLegend');
  const zoom='<button class="rx-link">원본에서 보기</button>';
  if(V==='now')return;
  c.classList.add('flag');
  if(V==='A')c.innerHTML='<div class="rx-chd"><span class="rx-tx"><b>노바스크정 함량이 바뀌었나요?</b><span class="s">하루 1번 · 아침 식후 · 28일</span></span></div>'
    +'<div class="dz-row"><div><small>지금 돌봄 카드</small><b>5mg</b></div><i>→</i><div class="n"><small>이번 처방전</small><b>10mg</b></div></div>'
    +'<div class="dz-big"><button class="p">10mg으로 바꾸기</button><button>5mg 그대로</button></div><div class="dz-ft"><button class="rx-link">둘 다 드세요</button>'+zoom+'</div>';
  if(V==='B')c.innerHTML='<div class="rx-chd"><span class="rx-tx"><b>노바스크정, 어떻게 드시나요?</b><span class="s">카드에 있는 함량과 달라요</span></span></div>'
    +'<div class="dz-op"><button class="rx-cand"><span><b>10mg으로 바뀌었어요</b><small>이번 처방전 · 하루 1번 · 28일</small></span></button><button class="rx-cand"><span><b>5mg 그대로예요</b><small>지금 돌봄 카드 · 하루 1번</small></span></button><button class="rx-cand"><span><b>둘 다 드세요</b><small>5mg도 두고 10mg을 새로 넣어요</small></span></button></div><div style="text-align:right;margin-top:4px">'+zoom+'</div>';
  if(V==='C'){c.classList.remove('flag');c.querySelector('.rx-chd').innerHTML='<span class="rx-tx"><b><span class="dz-old">5mg</span> → 노바스크정 10mg</b><span class="s">하루 1번 · 아침 식후 · 28일</span></span><i class="rx-tag dz-ch">바뀐 약</i>';
    c.querySelector('.rx-chd').insertAdjacentHTML('afterend','<div class="dz-info"><span>카드의 5mg을 10mg으로 바꿔요</span><button class="rx-link">5mg 그대로</button></div>');}
  if(V!=='C'){ok.disabled=true;ok.textContent='바뀐 약 1가지를 골라 주세요';lg.innerHTML='<span>노란 카드 1개를 골라 주시면 넣을 수 있어요</span>';}
};
})();`;
const at=RX.lastIndexOf('})();');RX=RX.slice(0,at)+HOOK;
fs.writeFileSync(path.join(OUT,'rx-mock.js'),RX);
function setup(V,DICT){
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.me='김수연';S.pt='박근호';S.role='carer';S.screen=null;S.tab='card';render();
  if(V==='after'){S.card.meds=[['노바스크정 10mg','하루 1번 · 아침 식후 · 5mg에서 바뀜 (12월 24일 처방전)',{src:'rx',cat:'혈압'}],['다이아벡스정 500mg','하루 2번 · 식후',{cat:'당뇨'}],['리피토정 10mg','하루 1번 · 저녁 식후 · 28일',{src:'rx',isNew:true}]];render();
    document.querySelector('[data-act="card-tile"][data-v="meds"]').click();setTimeout(()=>{const sc=[...document.querySelectorAll('#app .scroll')].pop(),pp=document.querySelector('.z-panel');if(sc&&pp)sc.scrollTop=pp.offsetTop-150},200);}
  else __mk(V,DICT);
}
for(const k of ['now','A','B','C','after']){
  const js=`(${setup})(${JSON.stringify(k)},${JSON.stringify(DICT)});`;
  let html=SRC.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${css}</style></head>`)
    .replace('<script src="/js/rx.js"></script>',`<script src="file:///${R}/js/rx-parse.js"></script><script src="file:///${OUT.split(path.sep).join('/')}/rx-mock.js"></script>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.stack+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}.html`),html);}
const cap=[['now','지금','카드에 5mg이 그대로 남아요'],['A','A 나란히 비교 (추천)','고르기 전에는 넣기 버튼이 안 눌려요'],['B','B 세 가지 중 고르기','‘둘 다 드세요’까지 크게 보여요'],['C','C 저절로 바꾸고 알려 주기','누를 것이 없지만 지나칠 수 있어요'],['after','바꾼 뒤 돌봄 카드','어디서 바뀌었는지 남아요']];
fs.writeFileSync(path.join(__dirname,'compare.html'),`<meta charset="utf-8"><style>@font-face{font-family:P;src:local("Pretendard")}body{margin:0;background:#EDEAE3;font-family:P,"Malgun Gothic",sans-serif;padding:36px;display:flex;gap:28px;width:2125px;box-sizing:content-box}div{width:393px;flex:none}h2{margin:0;font-size:25px}p{margin:6px 0 16px;font-size:18px;color:#5b564c}img{width:393px;border-radius:26px;display:block;box-shadow:0 0 0 1px #d6d0c3}</style>${cap.map(c=>`<div><h2>${c[1]}</h2><p>${c[2]}</p><img src="out/${c[0]}.png"></div>`).join('')}`);
