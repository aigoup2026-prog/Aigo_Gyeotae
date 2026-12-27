/* 같은 소견서를 두 번 넣기 시험: 진짜 index.html + js/rx.js, 서버는 흉내(docs/rx-dose/test.js 틀). 내용은 지어낸 것.
   node docs/rx-op-dup/test.js → 결과 줄, result.png */
const fs=require('fs'),path=require('path'),os=require('os'),{execFileSync}=require('child_process'),ROOT=path.resolve(__dirname,'../..');
let t=fs.readFileSync(path.join(__dirname,'../rx-dose/test.js'),'utf8');
function run(shot){
  const T=__T,out=[],ok=(n,c,x)=>out.push((c?'통과 ':'실패 ')+n+(c?'':' → '+(typeof x==='string'?x.slice(0,400):JSON.stringify(x)||''))),W=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync(){},resync(){}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.role='carer';S.screen=null;S.tab='card';S.pt='한서연';
  window.DB=typeof DB==='undefined'?{}:DB;S.room='r1';S.memberId='m1';const calls=[];let k=0,fail='';for(const [n,f] of Object.entries({saveProfile:()=>true,addTask:x=>{x.id='srv'+(++k);return true},saveDiary:()=>({id:'d'+(++k)}),deleteTask:()=>true,deleteDiary:()=>true,saveCard:()=>true,ocrStat:async()=>true,reload(){}}))DB[n]=async(...a)=>{calls.push(n);return n===fail?false:f(...a)};
  const DX=['F00.1 만기발병 알츠하이머병에서의 치매','I10.9 기타 및 상세불명의 원발성 고혈압'],NT=['최근 기억력 저하가 있어 약물 치료를 하고 있음.','보행이 불안정하여 넘어지지 않도록 주의가 필요함.'],PL=['4주 후 신경과 외래에서 다시 진료가 필요함.','3개월 후 인지 기능 검사가 필요함.'];
  const paper=(o={})=>['소견서','진료과 '+(o.dept||'신경과'),'발급일 2026년 12월 27일','상병명',...(o.dx||DX),'소견',...(o.nt||NT),'향후 치료',...(o.pl||PL)].map((text,i)=>({text,conf:95,box:{x0:100,y0:100+i*60,x1:900,y1:140+i*60},words:[]}));
  const open=o=>T.openLines(paper(o)),O=()=>T.L.op,tx=()=>q('#rxSheet').textContent,btn=()=>q('#rxOpOk'),dups=()=>qa('#rxSheet .rx-oc.dup'),clear=()=>{S.tasks=[];S.diary=[];S.ptInfo={dx:'',consent:true};calls.length=0};
  const st=()=>({dx:S.ptInfo.dx,t:S.tasks.map(x=>x.date+' '+x.l),d:S.diary.map(x=>x.text)}),save=async()=>{const p=T.saveOp();await p;await W(600)};
  (async()=>{
    clear();if(shot==='first'){open();return}if(shot==='lost'){open({nt:[NT[0]],pl:['<개월 후 뇌 영상 검사가 필요함.','3개월 후 인지 기능 검사가 필요함.']});return}
    open();ok('처음: 표시 없음',!dups().length&&!q('.rx-odup')&&!btn().disabled&&/확인했어요, 카드에 넣기/.test(btn().textContent),tx());
    ok('처음: 병명 2·소견·첫 날짜가 골라짐',O().diag.includes('F00.1')&&O().diag.includes('I10.9')&&O().note.includes('보행이')&&O().visit.startsWith('1월 24일'),O());
    await save();const a=JSON.stringify(st());ok('처음: 세 곳에 저장',S.tasks.length===1&&S.diary.length===1&&S.ptInfo.dx.includes('F00.1'),st());
    if(shot==='part'){open({dx:[DX[0],'F51.0 비기질성 불면증'],nt:[NT[0],'밤에 자주 깨고 낮에 졸려 하는 모습이 있음.']});return}
    open();if(shot==='all')return;
    ok('두 번째: 이미 넣은 소견서',/이미 넣은소견서예요/.test(tx())&&/새로 넣을 내용이 없어요/.test(tx())&&!btn(),tx());
    ok('두 번째: 3개월 후를 저절로 고르지 않음',!O().visits.some(v=>v.on)&&!O().visit,O().visits);
    const n=calls.length;await save();ok('두 번째: 저장해도 아무것도 안 늘어남',JSON.stringify(st())===a&&calls.length===n,st());
    qa('#rxSheet .rx-oc.dup')[0].click();ok('누르면 다시 들어감(단추도 넣기로)',O().diag.includes('F00.1')&&!!btn()&&!btn().disabled&&/새 내용 1가지 넣기/.test(btn().textContent),btn()&&btn().textContent);
    q('#rxSheet .rx-oc.on').click();ok('다시 누르면 이미 있어요로',!btn()&&dups().length>=4,tx());
    {const v=qa('#rxSheet [data-act="rx-ovisit"]').find(b=>!b.classList.contains('dup'));v.click();ok('3개월 후를 직접 고르면 넣을 수 있음',O().visit.startsWith('3월 27일')&&!btn().disabled,O().visit);await save();ok('일정만 하나 늘고 진단은 그대로',S.tasks.length===2&&S.ptInfo.dx===JSON.parse(a).dx,st());}
    clear();S.diary=[{d:isoDay(0),by:'윤정호',text:'[소견서 정리] 진단: 만기발병 알츠하이머병에서의 치매 (F00.1) · 다음 진료: 1월 24일(일) · 신경과 재진 · 주의할 점: '+NT.join(' '),mine:false}];S.ptInfo.dx='만기발병 알츠하이머병에서의 치매 (F00.1), 기타 및 상세불명의 원발성 고혈압 (I10.9)';S.tasks=[{id:'x',l:'신경과 재진',date:'2027-01-24',kind:'hosp'}];open();ok('다른 가족이 넣은 것도 알아봄',!btn()&&/이미 넣은/.test(tx()),tx());
    clear();S.tasks=[{id:'x',l:'내과 재진',date:'2027-01-24',kind:'hosp'}];open();ok('같은 날 다른 진료과는 새 일정',O().visit.startsWith('1월 24일')&&!dups().length,O().visits);
    S.tasks=[{id:'x',l:'신경과 재진',date:'2027-01-25',kind:'hosp'}];open();ok('같은 진료과 다른 날은 새 일정',O().visit.startsWith('1월 24일'),O().visits);
    S.tasks=[{id:'x',l:'신경과',date:'2027-01-24',kind:'walk'}];open();ok('병원 일정이 아니면 견주지 않음',!dups().length);
    clear();S.diary=[{d:isoDay(0),by:'윤정호',text:'혈압이 증가하고 있음.'}];open({nt:['혈압이 감소하고 있음.']});ok('비슷하지만 다른 문장은 새 내용',O().note.includes('감소')&&!dups().length,O());
    clear();S.ptInfo.dx='만기발병 알츠하이머병에서의 치매 (F00.1)';S.tasks=[{id:'x',l:'신경과 재진',date:'2027-01-24',kind:'hosp'}];open({dx:[DX[0]]});ok('소견만 새로우면 소견만 넣기',O().diag===''&&!!O().note&&!btn().disabled&&q('#rxPrevW').hidden,tx());await save();ok('소견만: 간병일지에만',S.diary.length===1&&S.tasks.length===1&&!/진단:/.test(S.diary[0].text)&&S.ptInfo.dx.split('F00.1').length===2,st());
    clear();S.ptInfo.dx='만기발병 알츠하이머병에서의 치매 (F00.1)';open();ok('일부만 겹침: 몇 가지인지 적힘',dups().length===1&&/이미 있는 내용 1가지는 빼 두었어요/.test(tx())&&/새 내용 \d가지 넣기/.test(btn().textContent),btn()&&btn().textContent);
    {const i=q('#rxSheet [data-op="diag"]');i.value='직접 쓴 병명';i.dispatchEvent(new Event('input',{bubbles:true}));ok('직접 쓰면 개수 대신 보통 단추',/확인했어요, 카드에 넣기/.test(btn().textContent),btn().textContent);}
    clear();S.ptInfo.dx='기타 및 상세불명의 원발성 고혈압 (I10.9)';open({dx:['상세불명 병명']});{const o=O().items.find(i=>i.sec==='dx');Object.assign(o,{code:null,name:'',text:'10.9 기타 및 상세불명의 원발성 고혈압',on:false});T.redraw();ok('코드가 깨져 읽힌 병명도 글로 알아봄',dups().length===1,tx());}
    clear();S.diary=[{d:isoDay(0),by:'윤정호',text:'기타 및 상세불명의 원발성 고혈압 '+NT[0]}];open();ok('긴 문장 속에 붙어 있던 소견도 알아봄',dups().length===1&&!O().note.includes('기억력'),O().note);
    clear();S.ptInfo=null;S.diary=[{d:isoDay(0),by:'윤정호',text:'[소견서 정리] 진단: '+'만기발병 알츠하이머병에서의 치매 (F00.1)'}];open();ok('프로필이 없으면 일지의 진단과 견줌',dups().length===1,tx());
    clear();open();fail='saveDiary';await save();ok('저장 실패: 되돌아가고 다시 넣을 수 있음',S.tasks.length===0&&!S.diary.length&&!S.ptInfo.dx,st());fail='';await save();ok('다시 넣으면 한 번만',S.tasks.length===1&&S.diary.length===1,st());
    await T.undo();await W(100);open();ok('되돌린 뒤에는 다시 새 내용',!dups().length&&!!btn(),tx());T.close();
    clear();const lq=()=>q('#rxSheet .rx-olost'),lb=v=>q('#rxSheet [data-act="rx-olost"][data-v="'+v+'"]');
    open({pl:['<주 후 신경과 외래에서 다시 진료가 필요함.','3개월 후 인지 기능 검사가 필요함.']});ok('숫자 빠진 날짜: 묻고, 뒤 날짜를 대신 고르지 않음',!!lq()&&/몇 주 후인가요/.test(lq().textContent)&&O().visit==='',O());
    lb(4).click();ok('4주를 고르면 날짜가 됨',!lq()&&O().visit.startsWith('1월 24일')&&O().visits.filter(v=>v.on).length===1,O().visits);await save();ok('고른 날짜로 일정 하나',S.tasks.length===1&&S.tasks[0].date==='2027-01-24',st());
    open({pl:['<주 후 신경과 외래에서 다시 진료가 필요함.','3개월 후 인지 기능 검사가 필요함.']});ok('다시 찍음: 날짜를 모르면 다 있다고 하지 않음',!/이미 넣은/.test(tx())&&!!lq(),tx());lb(4).click();ok('같은 날을 고르면 이미 있어요',/이미 넣은/.test(tx())&&!O().visit,tx());
    clear();open({pl:['<개월 후 뇌 영상 검사가 필요함.']});lb(0).click();ok('안 넣기: 묻는 띠가 사라지고 일정 없음',!lq()&&!O().visits.length&&!O().visit&&!btn().disabled,O());
    clear();open({pl:['2주 후 신경과 외래에서 확인.','<개월 후 뇌 영상 검사가 필요함.']});ok('앞 날짜를 읽었으면 그대로 고르고 뒤만 물음',O().visit.startsWith('1월 10일')&&!!lq(),O());
    clear();open({pl:['1개월 후 재활의학과 진료를 권함.']});ok('다음 진료의 진료과는 그 문장에서',O().visit==='1월 27일(수) · 재활의학과 재진'&&O().dept==='신경과',O().visit);await save();ok('일정에도 재활의학과',/재활의학과/.test(S.tasks[0].l),st());open({pl:['1개월 후 재활의학과 진료를 권함.']});ok('그 일정도 두 번 안 들어감',/이미 넣은/.test(tx()),tx());
    clear();S.ptInfo.dx='2형 당뇨병 (E11.9)';open({dx:['E19 28 당뇨병']});ok('2형이 28로 읽혀도 알아보고, 이미 있으면 뺌',O().items.some(i=>i.code==='E11')&&dups().length===1,O().items);T.close();
  })().catch(e=>out.push('실패 멈춤 → '+e.stack)).then(()=>{if(!shot){const p=document.createElement('pre');p.id='T_OUT';p.textContent=out.join('\n')+'\n끝';document.body.appendChild(p);}});
}
const H=960,a=t.indexOf('function run(shot){'),b=t.indexOf("const css='"),R=(x,y)=>{if(!t.includes(x))throw Error('못 찾음 '+x);t=t.split(x).join(y)};
t=t.slice(0,a)+run.toString()+'\n'+t.slice(b).replace(/Promise\.all\(\[go\(''\).*$/s,"Promise.all(['','first','part','all','lost'].map(go)).then(r=>console.log(r[0].replace(/&gt;/g,'>')));").split('793').join(H);
R("close:closeAll,","close:closeAll,saveOp,openLines(l){ENG.dict=window.__D;ENG.kcd=window.__K;closeAll();L.type='op';L.step='read';draw();L.busy=false;L.op=buildOp(l);L.step='op';showSheet()},");
R("path.resolve(__dirname,'..','..')",JSON.stringify(ROOT));R('t-${k}.png','r-${k}.png');R("'rxdt-'","'rxot-'");R("path.join(__dirname,'out')",'__dirname');R('t-${k||','tt-${k||');
fs.mkdirSync(path.join(__dirname,'out'),{recursive:true});
t=t.replace("'window.__D='+","'window.__K='+JSON.stringify(((k)=>k.items||k.codes||k)(JSON.parse(fs.readFileSync(path.join(ROOT,'data/kcd-2026.json'),'utf8'))))+';window.__D='+");
const f=path.join(__dirname,'out','_test.js');fs.writeFileSync(f,t);console.log(execFileSync('node',[f],{timeout:58000,maxBuffer:1e8}).toString());
const N={first:'처음 넣을 때 (그대로)',part:'일부가 이미 있을 때',all:'같은 소견서를 다시 찍었을 때',lost:'날짜 숫자를 못 읽었을 때'},h=path.join(__dirname,'out','result.html');
fs.writeFileSync(h,'<meta charset="utf-8"><style>body{margin:0;background:#EDEAE3;font-family:"Malgun Gothic",sans-serif;padding:36px;display:flex;gap:28px}div{width:393px;flex:none}h2{margin:0 0 16px;font-size:20px}img{width:393px;border-radius:26px;display:block}</style>'+Object.keys(N).map(k=>`<div><h2>${N[k]}</h2><img src="r-${k}.png"></div>`).join(''));
execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--allow-file-access-from-files','--user-data-dir='+path.join(os.tmpdir(),'rxot-c'),'--window-size=1728,'+(H+124),'--screenshot='+path.join(__dirname,'result.png'),'file:///'+h.split(path.sep).join('/')],{stdio:'ignore',timeout:20000});
