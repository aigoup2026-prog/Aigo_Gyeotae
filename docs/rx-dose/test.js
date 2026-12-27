/* 함량·횟수가 바뀐 약(시안 A) 시험: 진짜 index.html + js/rx.js 를 헤드리스 크롬에서 눌러 봐요. 서버는 흉내(DB 가짜).
   node docs/rx-dose/test.js → 결과 줄, out/t-*.png */
const fs=require('fs'),path=require('path'),os=require('os'),{execFile}=require('child_process');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out'),R=ROOT.split(path.sep).join('/'),O=OUT.split(path.sep).join('/');fs.mkdirSync(OUT,{recursive:true});
const SRC=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const RX=fs.readFileSync(path.join(ROOT,'js/rx.js'),'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px');
const idx=JSON.parse(fs.readFileSync(path.join(ROOT,'data/index.json'),'utf8'));
fs.writeFileSync(path.join(OUT,'t-dict.js'),'window.__D='+JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT,'data',idx.drugs),'utf8')).items));
const at=RX.lastIndexOf('})();');
fs.writeFileSync(path.join(OUT,'t-rx.js'),RX.slice(0,at)+`;window.__T={L,open(meds,rows){ENG.dict=window.__D;AS().card.meds=JSON.parse(JSON.stringify(meds));AS().tasks=[];L.type='rx';L.step='read';draw();L.busy=false;L.rx=buildRx({issued:'2026-12-24',chips:[],rows});L.step='rx';showSheet();return L.rx.items},meds:()=>AS().card.meds,save:saveRx,undo,redraw:redrawSheet,close:closeAll,counts};})();`);
function run(shot){
  const T=__T,out=[],ok=(n,c,x)=>out.push((c?'통과 ':'실패 ')+n+(c?'':' → '+JSON.stringify(x))),W=ms=>new Promise(r=>setTimeout(r,ms));
  const row=(read,freq,usage,o)=>Object.assign({read,dose:'1',freq:String(freq),days:'28',usage:usage||'아침 식후',conf:95,box:{x0:0,y0:0,x1:9,y1:9}},o||{});
  const card=i=>document.getElementById('rxCard_r'+(i||1)),hit=(q,root)=>{const b=(root||document).querySelector(q);if(!b)throw Error('버튼 없음 '+q);b.click()},btn=()=>document.getElementById('rxOk');
  const pick=(v,i)=>hit('[data-act="rx-chg"][data-v="'+v+'"]',card(i));
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync(){},resync(){}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.role='carer';S.screen=null;S.tab='card';render();
  window.DB=typeof DB==='undefined'?{}:DB;let calls=[],fail=false;S.room='r1';S.memberId='m1';
  Object.assign(DB,{saveCard:async c=>{calls.push(JSON.parse(JSON.stringify((c||S.card).meds)));return !fail},addTask:async()=>true,deleteTask:async()=>true,ocrStat:async()=>true,reload(){}});
  const nb=['노바스크정 5mg','하루 1번 · 아침 식후',{cat:'혈압'}];
  return (async()=>{
    T.open([nb],[row('노바스크정 10mg',1)]);
    if(shot==='A')return;
    ok('함량 바뀜: 묻고 넣기 막힘',/함량이 바뀌었나요/.test(card().textContent)&&btn().disabled&&T.counts().pend===1,card().textContent);
    pick('new');ok('바꾸기 뒤 넣기 열림·바뀐 약 표시',!btn().disabled&&/바뀐 약/.test(card().textContent)&&/노바스크정 10mg/.test(card().textContent),card().textContent);
    if(shot==='done')return;
    pick('');ok('다시 고르기',btn().disabled);pick('new');
    calls=[];await T.save();await W(500);
    ok('저장: 줄은 하나, 10mg, 종류·먹는 때 유지, 기록 남음',T.meds().length===1&&T.meds()[0][0]==='노바스크정 10mg'&&T.meds()[0][1]==='한 번에 1알 · 하루 1번 · 아침 식후 · 5mg에서 바뀜 (12월 24일 처방전)'&&T.meds()[0][2].cat==='혈압'&&calls.length===1,T.meds());
    await T.undo();ok('되돌리기: 화면·서버 모두 5mg',JSON.stringify(T.meds())===JSON.stringify([nb])&&JSON.stringify(calls.pop())===JSON.stringify([nb]),[T.meds(),calls]);
    T.open([nb],[row('노바스크정 10mg',1)]);pick('new');fail=true;await T.save();await W(100);ok('저장 실패: 5mg 로 돌아가고 고른 것은 유지',T.meds()[0][0]==='노바스크정 5mg'&&T.L.rx.items[0].chg==='new'&&!btn().disabled,T.meds());fail=false;T.close();
    T.open([nb],[row('노바스크정 10mg',1)]);pick('keep');await T.save();await W(500);ok('그대로: 5mg 안 바뀜',JSON.stringify(T.meds())===JSON.stringify([nb]),T.meds());
    T.open([nb],[row('노바스크정 10mg',1)]);pick('both');await T.save();await W(500);ok('둘 다: 두 줄',T.meds().length===2&&T.meds()[1][0]==='노바스크정 10mg'&&T.meds()[1][2].isNew,T.meds());
    T.open([nb],[row('노바스크정 5mg',1),row('노바스크정 10mg',1)]);ok('처방전에 둘 다 있으면 저절로 둘 다',T.counts().pend===0&&T.L.rx.items[1].chg==='both',T.L.rx.items.map(i=>i.chg));T.close();
    T.open([nb,['노바스크정 10mg','하루 1번']],[row('노바스크정 10mg',1)]);ok('카드에 두 함량이 있으면 안 물음',T.counts().pend===0&&T.L.rx.items[0].famName==='노바스크정 10mg',T.L.rx.items[0].famName);T.close();
    T.open([nb],[row('노바스크정 5mg',1)]);ok('똑같으면 안 물음',T.counts().pend===0&&/있던 약/.test(card().textContent));T.close();
    T.open([nb],[row('노바스크정5밀리그램',1)]);ok('5밀리그램 = 5mg',T.counts().pend===0);T.close();
    T.open([['혈압약 암로디핀','아침 8시 · 식후']],[row('노바스크정 10mg',1)]);ok('카드에 함량이 없으면 안 물음',T.counts().pend===0,card().textContent);T.close();
    T.open([nb],[row('노바스크정 5mg',2,'아침 저녁 식후')]);
    if(shot==='freq')return;
    ok('횟수 바뀜: 물음, 둘 다 없음',/먹는 횟수가 바뀌었나요/.test(card().textContent)&&!/둘 다/.test(card().textContent)&&btn().disabled,card().textContent);
    pick('new');ok('횟수 바꾸면 먹는 때 칩 나옴',!!card().querySelector('[data-act="rx-time"]'));await T.save();await W(500);ok('횟수 저장',T.meds()[0][1].startsWith('한 번에 1알 · 하루 2번 · 아침 저녁 식후 · 28일')&&/하루 1번에서 바뀜/.test(T.meds()[0][1]),T.meds());
    T.open(T.meds(),[row('노바스크정 10mg',2,'아침 저녁 식후')]);pick('new');await T.save();await W(500);ok('두 번째 바뀜: 옛 기록은 지우고 새 기록만',(T.meds()[0][1].match(/에서 바뀜/g)||[]).length===1&&/5mg에서 바뀜/.test(T.meds()[0][1]),T.meds());
    T.open([nb],[row('노바스크정 10mg',2,'아침 저녁 식후')]);ok('둘 다 바뀜',/함량과 먹는 횟수가/.test(card().textContent),card().textContent);T.close();
    T.open([nb],[row('노바스크정 19mg',1)]);
    if(shot==='mg')return;
    ok('사전에 없는 함량: 바꾸기 막고 mg 고르기',/몇 mg인가요/.test(card().textContent)&&card().querySelector('[data-v="new"]').disabled,card().textContent);
    hit('[data-act="rx-chgmg"][data-v="10mg"]',card());pick('new');ok('고른 mg 로',/노바스크정 10mg/.test(card().textContent)&&!btn().disabled,card().textContent);T.close();
    T.open([['노바스크정 2.5mg','하루 1번']],[row('노바스크정 5mg',1)]);ok('소수점 함량',/2\.5mg/.test(card().textContent)&&/바뀌었나요/.test(card().textContent),card().textContent);T.close();
    T.open([['치매약 아리셉트 5mg','하루 1번']],[row('아리셉트정 10mg',1)]);pick('new');ok('적어 둔 별명 유지',/치매약 아리셉트 10mg/.test(card().textContent),card().textContent);T.close();
    T.open([['코자정 50mg','하루 1번']],[row('코자플러스정 50/12.5mg',1)]);ok('다른 제품엔 함량을 안 물음',!/바뀌었나요/.test(card().textContent),card().textContent);if(shot==='swap')return;const sp=v=>hit('[data-act="rx-swap"][data-v="'+v+'"]',card());ok('대신 드시는 약인지 묻고 막힘',/코자정 대신 드시는 약인가요/.test(card().textContent)&&btn().disabled,card().textContent);sp('unsure');ok('잘 모르겠어요: 안내하고 둘 다 둠',/약국이나 병원에 확인/.test(card().textContent)&&!btn().disabled,card().textContent);sp('');ok('다시 고르기로 되돌아감',btn().disabled);sp('both');await T.save();await W(500);ok('코자플러스가 카드에 들어가고 코자정은 그대로',T.meds().length===2&&T.meds()[0][0]==='코자정 50mg'&&/^코자플러스정 50\/12\.5mg$/.test(T.meds()[1][0]),T.meds());
    const kz=[['코자정 50mg','하루 1번 · 아침 식후',{cat:'혈압'}],['아리셉트정 5mg','하루 1번 · 자기 전']];T.open(kz,[row('코자플러스정 50/12.5mg',1)]);hit('[data-act="rx-swap"][data-v="yes"]',card());if(shot==='swapdone')return;ok('바꾸기: 바뀐 약 표시·옛 종류 골라 둠',/바뀐 약/.test(card().textContent)&&T.L.rx.items[0].cat==='혈압',card().textContent);calls=[];await T.save();await W(500);
    ok('바꾸기 저장: 옛 약 자리에 새 약, 기록, 다른 약 그대로',T.meds().length===2&&T.meds()[0][0]==='코자플러스정 50/12.5mg'&&T.meds()[0][1]==='한 번에 1알 · 하루 1번 · 아침 식후 · 28일 · 코자정 50mg에서 바뀜 (12월 24일 처방전)'&&T.meds()[0][2].cat==='혈압'&&T.meds()[1][0]==='아리셉트정 5mg',T.meds());
    await T.undo();ok('바꾸기 되돌리기: 화면·서버 모두 옛 약',JSON.stringify(T.meds())===JSON.stringify(kz)&&JSON.stringify(calls.pop())===JSON.stringify(kz),T.meds());
    T.open(kz,[row('코자플러스정 50/12.5mg',1)]);hit('[data-act="rx-swap"][data-v="yes"]',card());fail=true;await T.save();await W(100);ok('바꾸기 저장 실패: 옛 약 그대로',JSON.stringify(T.meds())===JSON.stringify(kz)&&!btn().disabled,T.meds());fail=false;T.close();
    T.open(kz,[row('코자정 50mg',1),row('코자플러스정 50/12.5mg',1)]);ok('처방전에 옛 약도 있으면 안 물음',T.counts().pend===0,T.L.rx.items);T.close();
    T.open(kz,[row('코자플러스정 50/12.5mg',1)]);hit('[data-act="rx-swap"][data-v="yes"]',card());hit('[data-act="rx-del"]',card());ok('새 약을 빼면 옛 약도 안 빠짐',T.counts().pend===0&&!btn()?.textContent.includes('1가지 넣기')||btn().disabled);T.close();
    T.open(kz,[row('노바스크정 5mg',1)]);ok('안 겹치는 새 약은 안 물음',T.counts().pend===0,card().textContent);T.close();
    T.open([['혈압약 암로디핀','아침 8시']],[row('엑스포지정 5/80mg',1)]);if(shot==='combo')return;ok('성분만 겹치는 복합제: 묻고 막힘',btn().disabled&&/카드에 비슷한 약이 있어요/.test(card().textContent)&&/카드에 있던 약/.test(card().textContent),card().textContent);hit('.rx-best .y, [data-act="rx-pick"]',card());ok('고른 뒤 대신 드시는지 물음',/혈압약 암로디핀 대신/.test(card().textContent)&&btn().disabled,card().textContent);hit('[data-act="rx-swap"][data-v="both"]',card());await T.save();await W(500);ok('고르면 새 약으로 들어감',T.meds().length===2&&T.meds()[1][0]==='엑스포지정 5/80mg',T.meds());
    T.open([nb],[row('노바스크정 10mg',9)]);ok('횟수가 이상하면 숫자 칸도 같이',!!card().querySelector('.rx-nums')&&T.counts().pend===2,T.counts());T.close();
    T.open([nb],[row('노바스크정 5mg',1)]);hit('[data-act="rx-edit"]',card());{const i=card().querySelector('[data-edit="name"]');i.value='노바스크정 10mg';i.dispatchEvent(new Event('input',{bubbles:true}));}ok('이름을 손으로 고쳐도 막힘',btn().disabled);hit('[data-act="rx-edit"]',card());ok('접으면 물음',/바뀌었나요/.test(card().textContent));T.close();
    T.open([nb],[row('노바스크정 10mg',1)]);hit('[data-act="rx-chg"][data-v="keep"]',card());T.L.rx.items[0].freq='2';T.redraw();ok('그대로 뒤 횟수가 또 달라지면 다시 물음',/바뀌었나요/.test(card().textContent));T.close();
    T.open([],[row('자누메트정 50/50Omg',1,'',{conf:50}),row('노바스크정 2.5mg',1)]);ok('소수점 함량 새 약 2.5mg',/노바스크정 2\.5mg/.test(card(2)?card(2).textContent:document.getElementById('rxSheet').textContent),document.getElementById('rxSheet').textContent);T.close();
    T.open([],[row('노바스크정 10mg',1)]);await T.save();await W(500);ok('새 약 저장: 한 번에 먹는 양까지',T.meds().length===1&&T.meds()[0][2].isNew&&T.meds()[0][1]==='한 번에 1알 · 하루 1번 · 아침 식후 · 28일',T.meds());
    /* 한 번에 먹는 양(12-27 시안 A) */
    const am=(n,d,o)=>{T.open([],[row(n,1,'',Object.assign({dose:d},o||{}))]);{const b=card().querySelector('[data-act="rx-pick"]');if(b)b.click()}const s=card().querySelector('.rx-chd .s'),h=s.querySelector('.rx-am');const x=[s.textContent.split(' · ').slice(0,3).join('/'),!!h];T.close();return x};
    let v=am('노바스크정 10mg','0.5');ok('반 알: 노랗게',/한 번에 반 알/.test(v[0])&&v[1],v);v=am('노바스크정 10mg','1');ok('1알: 보통 글',/한 번에 1알/.test(v[0])&&!v[1],v);v=am('하나플루캡슐 45mg','2');ok('캡슐 2알: 노랗게',/한 번에 2알/.test(v[0])&&v[1],v);
    v=am('코대원포르테시럽','10',{unit:'ml'});ok('물약은 ml, 노랗지 않게',/한 번에 10ml/.test(T.L.rx?'':v[0])&&!v[1],v);v=am('노바스크정 10mg','1.5');ok('1.5알',/한 번에 1\.5알/.test(v[0]),v);
    const bd=['라식스정','한 번에 1알 · 하루 1번 · 아침 식후',{cat:'혈압'}];
    T.open([bd],[row('라식스정',1,'',{dose:'0.5'})]);if(shot==='amt')return;ok('1알 → 반 알: 묻고 넣기 막힘',/한 번에 먹는 양이 바뀌었나요/.test(card().textContent)&&/반 알로 바꾸기/.test(card().textContent)&&/1알 그대로/.test(card().textContent)&&btn().disabled,card().textContent);
    pick('new');await T.save();await W(500);ok('바꾸기 저장: 양만 바뀌고 먹는 때·종류 그대로',T.meds().length===1&&T.meds()[0][1]==='한 번에 반 알 · 하루 1번 · 아침 식후 · 1알에서 바뀜 (12월 24일 처방전)'&&T.meds()[0][2].cat==='혈압'&&T.meds()[0][2].dose==='0.5',T.meds());
    T.open(T.meds(),[row('라식스정',1,'',{dose:'0.5'})]);ok('바뀐 뒤 같은 처방전은 안 물음',T.counts().pend===0,card().textContent);T.close();
    T.open([bd],[row('라식스정',1,'',{dose:'0.5'})]);pick('keep');await T.save();await W(500);ok('그대로: 1알 안 바뀜',JSON.stringify(T.meds())===JSON.stringify([bd]),T.meds());
    T.open([['라식스정','아침 8시 · 반 알']],[row('라식스정',1,'',{dose:'0.5'})]);ok('손으로 적은 반 알과 같으면 안 물음',T.counts().pend===0,card().textContent);T.close();
    T.open([['라식스정','아침 8시 · 식후']],[row('라식스정',1,'',{dose:'0.5'})]);ok('카드에 양이 안 적혔으면 견주지 않음',T.counts().pend===0,card().textContent);T.close();
    T.open([['라식스정','아침 1알, 저녁 2알']],[row('라식스정',2,'',{dose:'1'})]);ok('때마다 다른 양이면 견주지 않음',T.counts().pend===0,card().textContent);T.close();
    T.open([['노바스크정 5mg','한 번에 1알 · 하루 1번 · 아침 식후']],[row('노바스크정 10mg',2,'아침 저녁 식후',{dose:'0.5'})]);ok('셋 다 바뀜',/함량, 한 번에 먹는 양, 먹는 횟수가 바뀌었나요/.test(card().textContent)&&/처방전대로 바꾸기/.test(card().textContent),card().textContent);pick('new');await T.save();await W(500);ok('셋 다 저장',T.meds()[0][0]==='노바스크정 10mg'&&T.meds()[0][1].startsWith('한 번에 반 알 · 하루 2번')&&/ · 5mg, 1알, 하루 1번에서 바뀜/.test(T.meds()[0][1]),T.meds());
    T.open(T.meds(),[row('노바스크정 5mg',2,'아침 저녁 식후',{dose:'0.5'})]);pick('new');await T.save();await W(500);ok('다시 바뀌면 옛 기록이 남지 않음',!/1알/.test(T.meds()[0][1])&&(T.meds()[0][1].match(/바뀜/g)||[]).length===1,T.meds());
    T.open([],[row('노바스크정 10mg',1)]);hit('[data-act="rx-edit"]',card());{const i=card().querySelector('[data-num="dose"]');i.value='0.5';i.dispatchEvent(new Event('input',{bubbles:true}));}ok('고치는 중에도 위 글이 바로 바뀜',/한 번에 반 알/.test(card().querySelector('.rx-chd .s').textContent),card().textContent);T.close();
    /* 알아볼 수 없는 줄 모으기(12-27 시안 B) */
    const jr=(t,y,d)=>row(t,1,'',{conf:15,days:d||'28',box:{x0:20,y0:y,x1:980,y1:y+60}}),JK=[row('노바스크정 10mg',1),jr('줘제 ㅅㅣ 잠고',100),jr('시옹 가 간 고부',200,'170'),jr('쿠레 ㅅ 토 1Orn',300)];
    const paper=()=>{const c=document.createElement('canvas');c.width=1000;c.height=400;const g=c.getContext('2d');g.fillStyle='#F4F1EA';g.fillRect(0,0,1000,400);g.fillStyle='#222';g.font='36px "Malgun Gothic"';g.textBaseline='middle';[['조제 시 참고사항',130],['사용기간 교부일로부터 3일간',230],['크레스토정 10mg                    1      1      28',330]].forEach(([t,y])=>g.fillText(t,30,y));return c};
    const jb=()=>document.getElementById('rxJunk'),jk=(i,v)=>hit('[data-act="rx-jk"][data-v="'+v+'"]',jb().querySelectorAll('.jk-r')[i]);
    T.open([],JK);T.L.warp=paper();T.redraw();{const n=T.L.rx.items.filter(i=>i.junk).length;ok('깨진 줄 셋은 한 상자로, 카드는 따로 안 나옴',n===3&&jb().querySelectorAll('.jk-r').length===3&&!card(2)&&jb().querySelectorAll('canvas').length===3,[n,T.L.rx.items.map(i=>[i.read,i.cands])]);}
    ok('고르기 전: 넣기 막힘, 하나로 셈, 약 1가지',btn().disabled&&T.counts().pend===1&&/약 1가지/.test(document.getElementById('rxSheet').textContent),T.counts());
    ok('깨진 줄의 날수는 약 타 오는 날에 안 섞임',!/170일치/.test(document.getElementById('rxSheet').textContent));
    if(shot==='junk'){jk(0,'no');jb().scrollIntoView({block:'center'});return;}
    jk(0,'no');jk(1,'no');ok('둘만 고르면 아직 막힘',btn().disabled&&jb().querySelectorAll('.on').length===2);
    jk(2,'yes');ok('약이에요: 이름 칸이 열리고 종이 조각도 보임',!!card(4)&&!!card(4).querySelector('[data-edit="name"]')&&!!card(4).querySelector('canvas')&&btn().disabled,card(4)&&card(4).textContent);
    if(shot==='junkyes')return;
    ok('나머지는 접힘',!jb()&&/약이 아닌 줄 2개를 뺐어요/.test(document.getElementById('rxSheet').textContent));
    {const i=card(4).querySelector('[data-edit="name"]');i.value='크레스토정 10mg';i.dispatchEvent(new Event('input',{bubbles:true}));}ok('이름을 쓰면 넣기 열림',!btn().disabled,T.counts());
    hit('[data-act="rx-jkopen"]',document);ok('다시 보기: 고른 것 그대로',jb().querySelectorAll('.jk-r').length===2&&jb().querySelectorAll('.on').length===2);
    await T.save();await W(500);ok('저장: 약 두 가지만',T.meds().length===2&&T.meds()[1][0]==='크레스토정 10mg',T.meds());
    T.open([],JK);jk(2,'yes');hit('[data-act="rx-del"]',card(4));ok('약이에요 뒤 빼면 다시 상자로(아니에요)',!card(4)&&T.L.rx.items[3].jk==='no'&&T.L.rx.items[3].on===false);jk(0,'no');jk(1,'no');await T.save();await W(500);ok('모두 아니에요: 읽힌 약만 저장',T.meds().length===1,T.meds());
    {const zr=(d,u)=>({read:'에빅사정 20mg',dose:d,freq:'2',days:'28',unit:u||'',usage:'아침·저녁 식후',conf:95,box:null}),fx=()=>document.querySelector('#rxLayer [data-act="rx-dosefix"]'),tx=()=>document.getElementById('rxSheet').textContent;
    T.open([],[zr('05')]);ok('1회 05: 5알로 받지 않고 넣기 막힘',btn().disabled&&!/5알/.test(tx()),tx());ok('1회 05: 0.5인지 묻기',!!fx()&&/05로 읽혔어요. 0.5가 맞나요/.test(tx()),tx());if(shot==='zero')return;
    fx().click();ok('네: 반 알로, 넣기 열림',T.L.rx.items[0].dose==='0.5'&&!fx()&&!btn().disabled&&/반 알/.test(tx()),tx());
    T.open([],[zr('05')]);{const i=document.querySelector('#rxLayer [data-num="dose"]');i.value='5';i.dispatchEvent(new Event('input',{bubbles:true}));}ok('직접 5로 고치면 그대로 받고 단추는 사라짐',!fx()&&!btn().disabled,T.counts());
    T.open([],[zr('025')]);ok('025 → 0.25',fx()&&fx().dataset.v==='0.25');T.open([],[zr('00')]);ok('00: 짐작 단추 없이 막힘',!fx()&&btn().disabled);
    for(const d of ['0.5','1','10']){T.open([],[zr(d)]);ok('1회 '+d+' 그대로 받음',!fx()&&!btn().disabled)}
    T.open([['에빅사정','한 번에 1알 · 하루 2번',{dose:'1',freq:2,days:28}]],[zr('05')]);ok('있던 약도 05 는 막힘',btn().disabled&&!!fx(),tx());}
    T.open([],[jr('줘제 ㅅㅣ 잠고',100)]);jk(0,'no');ok('남은 약이 없으면 넣기 막힘',btn().disabled);T.close();
  })().catch(e=>out.push('실패 멈춤 → '+e.stack)).then(()=>{if(!shot){const p=document.createElement('pre');p.id='T_OUT';p.textContent=out.join('\n')+'\n끝';document.body.appendChild(p);}});
}
const css='*{animation:none!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const go=k=>new Promise(res=>{const f=path.join(OUT,`t-${k||'run'}.html`);
  fs.writeFileSync(f,SRC.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${css}</style></head>`).replace('<script src="/js/rx.js"></script>',`<script src="file:///${R}/js/rx-parse.js"></script><script src="file:///${R}/js/rx-warp.js"></script><script src="file:///${O}/t-dict.js"></script><script src="file:///${O}/t-rx.js"></script>`)
    .replace('</body>',`<script>window.addEventListener('error',e=>{document.title='ERR '+e.message});setTimeout(()=>(${run})(${JSON.stringify(k)}),1300)</script></body>`));
  const a=['--headless=new','--disable-gpu','--hide-scrollbars','--no-first-run','--allow-file-access-from-files','--user-data-dir='+path.join(os.tmpdir(),'rxdt-'+(k||'run')),'--virtual-time-budget=25000','--window-size=393,793'];
  execFile(CH,a.concat(k?['--screenshot='+path.join(OUT,`t-${k}.png`)]:['--dump-dom'],'file:///'+f.split(path.sep).join('/')),{maxBuffer:1e8,timeout:50000},(e,o)=>res(k?'':(String(o).match(/<pre id="T_OUT">([\s\S]*?)<\/pre>/)||[,'결과 없음 '+(e||'')+(String(o).match(/<title>.*?<\/title>/)||'')])[1]));});
Promise.all([go(''),go('A'),go('done'),go('freq'),go('mg'),go('combo'),go('swap'),go('swapdone'),go('amt'),go('junk'),go('junkyes'),go('zero')]).then(r=>console.log(r[0].replace(/&gt;/g,'>')));
