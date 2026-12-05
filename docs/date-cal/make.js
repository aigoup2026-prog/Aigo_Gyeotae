/* 쉼 '다른 날' — 아래 날짜 칸 없애고, 누르면 바로 달력 → 고른 날이 버튼에 (2026-12-05 시안 4개). 앱 코드는 바꾸지 않아요.
   node make.js → out/*.html → make.sh. 1 아래 시트 · 2 카드 안 펼침 · 3 가운데 창 · 4 주 단위 넘기기 */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const SRC=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const css=`*{animation:none!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}
body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}
#restDateIn{display:none!important}
.xs-tag{position:fixed;left:12px;top:8px;z-index:2147483000;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}
.cl-dim{position:absolute;inset:0;background:rgba(20,24,32,.45);z-index:900}
.cl-sheet{position:absolute;left:0;right:0;bottom:0;background:#FFFCF7;border-radius:28px 28px 0 0;padding:12px 20px 40px;z-index:901}
.cl-grab{width:44px;height:5px;border-radius:3px;background:#D8D1C5;margin:0 auto 14px}
.cl-pop{position:absolute;left:20px;right:20px;top:50%;transform:translateY(-50%);background:#FFFCF7;border-radius:26px;padding:22px 18px 18px;z-index:901}
.cl-tt{font:800 20px Pretendard,sans-serif;color:#1F2430;margin:0 0 4px}.cl-sub{font:500 14px Pretendard,sans-serif;color:#5A6070;margin:0 0 14px}
.cl-hd{display:flex;align-items:center;justify-content:space-between;margin:2px 0 8px}.cl-hd b{font:800 17px Pretendard,sans-serif;color:#1F2430}
.cl-hd i{font-style:normal;width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#F2EEE8;font:800 18px sans-serif;color:#3A3F4E}
.cl-hd i.off{opacity:.3}
.cl-g{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center}
.cl-g .w{font:700 12px Pretendard,sans-serif;color:#7A7F8C;padding:4px 0}.cl-g .w:first-child{color:#C9604F}
.cl-g span{height:40px;display:flex;align-items:center;justify-content:center;border-radius:50%;font:700 16px Pretendard,sans-serif;color:#1F2430}
.cl-g span.x{color:#C9C3B8;font-weight:500}.cl-g span.su:not(.x){color:#C9604F}
.cl-g span.on{background:var(--accent);color:#fff!important}
.cl-g span.td{box-shadow:inset 0 0 0 1.5px #B5ADA0}
.cl-btn{display:flex;align-items:center;justify-content:center;width:100%;height:56px;border-radius:18px;background:var(--accent);color:#fff;font:800 17px Pretendard,sans-serif;margin-top:14px;border:0}
.cl-row{display:flex;gap:8px;margin-top:14px}.cl-row button{flex:1;display:flex;align-items:center;justify-content:center;height:52px;border-radius:16px;border:0;font:800 16px Pretendard,sans-serif}
.cl-row .no{background:#F2EEE8;color:#3A3F4E}.cl-row .ok{background:var(--accent);color:#fff}
.cl-in{margin-top:10px;background:#fff;border:1px solid var(--line);border-radius:18px;padding:12px 10px 10px}
.cl-in .cl-g span{height:36px;font-size:15px}
.cl-note{font:600 13px Pretendard,sans-serif;color:#3A3F4E;text-align:center;margin-top:8px}
.cl-wk{margin-top:10px;background:#fff;border:1px solid var(--line);border-radius:18px;padding:12px 10px}
.cl-wk .cl-g span{height:auto;flex-direction:column;gap:2px;border-radius:14px;padding:6px 0}.cl-wk .cl-g span small{font:600 11px Pretendard,sans-serif;opacity:.75}
.cl-dots{display:flex;justify-content:center;gap:5px;margin-top:8px}.cl-dots i{width:6px;height:6px;border-radius:50%;background:#D8D1C5}.cl-dots i.on{background:var(--accent)}`;
function setup(KID,V,TAG){
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync:()=>{},resync:()=>{}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.me='순자';S.pt='영수';S.grade='3~5등급';S.needs=['치매·기억력'];
  S.restUsed=3;S.rest={kind:0,date:1,sent:false,asked:false,showDateIn:false};S.restReq=null;S.restPop=false;S.mindShare=true;
  if(KID){S.role='admin';S.viewer='지훈';S.screen=null;S.tab='rest';S.from='child';}else{S.role='carer';S.screen=null;S.tab='rest';S.from=null;S.restOpen=true;}
  const PICK=5,iso=isoDay(PICK),[py,pm,pd]=iso.split('-').map(Number);
  if(V==='done'){const x=new Date(py,pm-1,pd);S.rest.custom={w:KD[x.getDay()],d:`${pm}/${pd}`,ts:x.getTime(),iso};S.rest.date=4;}
  render();
  const btn=document.querySelector('[data-act="date-pick"]');
  const app=document.getElementById('app');
  const t0=new Date();t0.setHours(0,0,0,0);const dOf=n=>{const d=new Date(t0);d.setDate(d.getDate()+n);return d;};
  const lo=dOf(1),hi=dOf(60),sel=new Date(py,pm-1,pd);
  const W='<div class="w">일</div><div class="w">월</div><div class="w">화</div><div class="w">수</div><div class="w">목</div><div class="w">금</div><div class="w">토</div>';
  const month=()=>{const y=t0.getFullYear(),m=t0.getMonth(),f=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate();let h=W;
    for(let i=0;i<f;i++)h+='<span></span>';
    for(let d=1;d<=n;d++){const x=new Date(y,m,d),off=x<lo||x>hi;h+=`<span class="${off?'x':''} ${x.getDay()===0?'su':''} ${+x===+sel?'on':''} ${+x===+t0?'td':''}">${d}</span>`;}
    return `<div class="cl-hd"><i class="off">‹</i><b>${y}년 ${m+1}월</b><i>›</i></div><div class="cl-g">${h}</div>`;};
  const lbl=`${pm}월 ${pd}일 ${KD[sel.getDay()]}요일`;
  if(btn&&V!=='done')btn.classList.add('on');
  const host=btn&&btn.parentElement;
  if(V==='v1')app.insertAdjacentHTML('beforeend',`<div class="cl-dim"></div><div class="cl-sheet"><div class="cl-grab"></div><p class="cl-tt">쉬는 날 고르기</p><p class="cl-sub">내일부터 두 달 안에서 골라요</p>${month()}<button class="cl-btn">${lbl}로 할게요</button></div>`);
  if(V==='v2')host.insertAdjacentHTML('afterend',`<div class="cl-in">${month()}<p class="cl-note">날짜를 누르면 바로 정해져요</p></div>`);
  if(V==='v3')app.insertAdjacentHTML('beforeend',`<div class="cl-dim"></div><div class="cl-pop"><p class="cl-tt">언제 쉬실래요?</p><p class="cl-sub">내일부터 두 달 안에서 골라요</p>${month()}<div class="cl-row"><button class="no">닫기</button><button class="ok">${pm}/${pd} 고르기</button></div></div>`);
  if(V==='v4'){let h=W;const s=new Date(sel);s.setDate(s.getDate()-s.getDay()-7);
    for(let i=0;i<7;i++){const x=new Date(s);x.setDate(s.getDate()+i+7);const off=x<lo;h+=`<span class="${off?'x':''} ${x.getDay()===0?'su':''} ${+x===+sel?'on':''}"><small>${x.getMonth()+1}월</small>${x.getDate()}</span>`;}
    host.insertAdjacentHTML('afterend',`<div class="cl-wk"><div class="cl-hd"><i>‹</i><b>${(()=>{const a=new Date(s);a.setDate(a.getDate()+7);const b=new Date(a);b.setDate(b.getDate()+6);return `${a.getMonth()+1}/${a.getDate()} ~ ${b.getMonth()+1}/${b.getDate()}`;})()}</b><i>›</i></div><div class="cl-g">${h}</div><div class="cl-dots"><i></i><i class="on"></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div>`);}
  const go=()=>{const el=document.querySelector('[data-act="date-pick"]');if(el)el.scrollIntoView({block:V==='v2'||V==='v4'?'start':'center'});const sc=[...document.querySelectorAll('#app .scroll')].pop();if(sc&&(V==='v2'||V==='v4'))sc.scrollTop-=(V==="v2"?190:120);};
  [200,700,1300].forEach(t=>setTimeout(go,t));
  setTimeout(()=>document.body.insertAdjacentHTML('beforeend','<span class="xs-tag">'+TAG+'</span>'),300);}
const V={v1:'1 아래에서 올라오는 달력',v2:'2 카드 안에서 펼쳐지는 달력',v3:'3 가운데 달력 창',v4:'4 한 주씩 넘기는 달력',done:'고른 뒤 (4안 공통)'};
const R=ROOT.split(path.sep).join('/');
for(const kid of [0,1])for(const [k,n] of Object.entries(V)){
  const js=`(${setup})(${kid},${JSON.stringify(k)},${JSON.stringify(n+(kid?' · 가족':' · 주 간병인'))});`;
  const html=SRC.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${css}</style></head>`)
    .replace('</body>',`<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${kid?'k':'c'}-${k}.html`),html);}
