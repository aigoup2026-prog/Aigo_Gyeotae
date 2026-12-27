/* 시안: 소견서를 두 번 넣을 때 이미 있는 내용 표시하기(A안). 앱 코드는 안 바꾸고 docs/rx-dose/test.js 틀에 그림만 끼워요. 내용은 지어낸 것.
   node docs/rx-op-dup/make.js → compare.png */
const fs=require('fs'),path=require('path'),os=require('os'),{execFileSync}=require('child_process');
let t=fs.readFileSync(path.join(__dirname,'../rx-dose/test.js'),'utf8');
function run(shot){
  const T=__T,q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync(){},resync(){}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.role='carer';S.screen=null;S.tab='card';S.pt='한서연';render();
  const st=document.createElement('style');st.textContent=`
  .od-top{margin:12px 0 0;padding:13px 14px;border-radius:16px;background:#E7F1EC;color:#1F5B41;font-size:var(--rx-body);font-weight:600;line-height:1.45}.od-top b{display:block;font-size:var(--rx-item);font-weight:800}
  .rx-oc.dup{background:#F1F0EB;border:1.5px dashed rgba(21,21,21,.28);color:rgba(21,21,21,.62);flex-wrap:wrap}.rx-oc.dup u{text-decoration:none;font:800 calc(var(--rx-tag) - 1px) var(--fb);background:#DCEBE3;color:#1F5B41;border-radius:6px;padding:3px 7px;white-space:nowrap}
  .od-box{margin-top:10px;padding:14px;border-radius:18px;background:rgba(21,21,21,.05)}.od-box .h{display:flex;justify-content:space-between;align-items:center;gap:10px}.od-box .h b{display:block;font-size:var(--rx-item)}.od-box small{font-size:var(--rx-sub);color:rgba(21,21,21,.62);font-weight:600}
  .od-l{background:#fff;border-radius:18px;padding:4px 14px;margin-top:8px}.od-l div{display:flex;gap:10px;align-items:center;padding:12px 0;font-size:var(--rx-body);font-weight:600;line-height:1.4}.od-l div+div{border-top:1px solid rgba(21,21,21,.08)}.od-l span{flex:1}.od-l small{display:block;font-size:calc(var(--rx-sub) - 1px);color:rgba(21,21,21,.55);font-weight:700}
  .od-l .rx-ck{flex:none}.od-l.old{background:rgba(255,255,255,.55);color:rgba(21,21,21,.6)}`;document.head.append(st);
  const all=shot==='D',I=[['dx','만기발병 알츠하이머병에서의 치매','F00.1',1],['dx','비기질성 불면증','F51.0',0],['note','최근 기억력 저하가 있어 약물 치료를 하고 있음.','',1],['note','밤에 자주 깨고 낮에 졸려 하는 모습이 있음.','',0]].filter(x=>!all||x[3]);
  const V=[['4주 후','2027-01-24',1],['3개월 후','2027-03-27',0]],now=shot==='0';
  T.openOp({issued:'2026-12-27',issuedFound:true,dept:'신경과',diag:'',visit:'',note:'',raw:'',n:9,
    items:I.map((x,i)=>({id:'o'+i,sec:x[0],text:x[1],name:x[2]?x[1]:'',code:x[2],box:null,on:now||!x[3],open:false,mv:false,words:null,dup:x[3]})),visits:V.map((x,i)=>({id:'n'+i,label:x[0],date:x[1],on:now&&i===0,dup:x[2]}))});
  if(now)return;
  const sec=q('.rx-osec'),chip=id=>q(`#rxSheet [data-id="${id}"]`),D=[...I.map((x,i)=>x[3]&&chip('o'+i)),...V.map((x,i)=>x[2]&&chip('n'+i))].filter(Boolean),ok=q('#rxOpOk');
  if(!sec||D.length!==3)throw Error('칩 '+D.length);
  const mark=()=>D.forEach(c=>{c.classList.add('dup');const s=c.querySelector('svg');if(s)s.remove();c.querySelectorAll('em').forEach(e=>e.remove());c.insertAdjacentHTML('beforeend','<u>이미 있어요</u>')});
  if(shot==='A'){mark();sec.insertAdjacentHTML('beforebegin','<div class="od-top"><b>이미 있는 내용 3가지는 빼 두었어요</b>다시 넣으려면 그 내용을 눌러 주세요</div>');ok.textContent='새 내용 2가지 넣기';}
  if(shot==='B'){D.forEach(c=>c.remove());qa('.rx-osh i').slice(0,2).forEach(e=>e.textContent=e.textContent.replace('2개','1개'));const last=qa('.rx-osec').pop();last.insertAdjacentHTML('afterend','<div class="od-box"><div class="h"><span><b>이미 있는 내용 3가지</b><small>또 넣지 않을게요</small></span><button class="rx-link">보기</button></div></div>');ok.textContent='새 내용 2가지 넣기';}
  if(shot==='C'){const L=(o,on)=>o.map(x=>`<div><span class="rx-ck ${on?'on':''}">${on?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':''}</span><span><small>${x[0]}</small>${x[1]}</span></div>`).join('');
    qa('.rx-osec').slice(1).forEach(e=>e.remove());sec.outerHTML=`<div class="rx-lab">새로 넣을 내용 2가지</div><div class="od-l">${L([['병명','비기질성 불면증 (F51.0)'],['소견','밤에 자주 깨고 낮에 졸려 하는 모습이 있음.'],],1)}<div><span class="rx-ck"></span><span><small>다음 진료 · 넣으려면 눌러 주세요</small>3월 27일(토) · 신경과</span></div></div><div class="rx-lab">이미 있는 내용 3가지</div><div class="od-l old">${L([['병명','만기발병 알츠하이머병에서의 치매 (F00.1)'],['소견','최근 기억력 저하가 있어 약물 치료를 하고 있음.'],['다음 진료','1월 24일(일) · 신경과']],0)}</div>`;ok.textContent='새 내용 2가지 넣기';}
  if(shot==='D'){mark();q('#rxT').innerHTML='이미 넣은<br>소견서예요';sec.insertAdjacentHTML('beforebegin','<div class="od-top"><b>새로 넣을 내용이 없어요</b>다시 넣으려면 그 내용을 눌러 주세요</div>');
    ['.rx-legend','.rx-form','.z-ticket','.rx-raw'].forEach(s=>{const e=q('#rxSheet '+s);if(e)e.remove()});qa('#rxSheet .rx-lab').forEach(e=>e.remove());ok.disabled=false;ok.textContent='닫기';}
}
const H=900,u=p=>'file:///'+p.split(path.sep).join('/'),a=t.indexOf('function run(shot){'),b=t.indexOf("const css='"),R=(x,y)=>{if(!t.includes(x))throw Error('못 찾음 '+x);t=t.split(x).join(y)};
t=t.slice(0,a)+run.toString()+'\n'+t.slice(b).replace(/Promise\.all\(\[go\(''\).*$/s,"(async()=>{for(const g of ['0AB','CD'])await Promise.all(g.split('').map(go));console.log('ok')})();").split('793').join(H);
R("close:closeAll,","close:closeAll,openOp(O){AS().tasks=[];L.type='op';L.step='read';draw();L.busy=false;opSync(O);L.op=O;L.step='op';showSheet()},");
R("path.resolve(__dirname,'..','..')",JSON.stringify(path.resolve(__dirname,'../..')));R('t-${k}.png','u-${k}.png');R("'rxdt-'","'rxod-'");R("path.join(__dirname,'out')",'__dirname');
const f=path.join(__dirname,'out','_run.js');fs.writeFileSync(f,t);console.log(execFileSync('node',[f],{timeout:58000}).toString());
const N={0:'지금 (겹쳐도 그대로)',A:'1. 그 자리에 표시 (추천)',B:'2. 아래에 모아 접기',C:'3. 새 것·있는 것 나누기',D:'모두 이미 있을 때 (공통)'},h=path.join(__dirname,'out','compare.html');
fs.writeFileSync(h,'<meta charset="utf-8"><style>body{margin:0;background:#EDEAE3;font-family:"Malgun Gothic",sans-serif;padding:36px;display:flex;gap:28px}div{width:393px;flex:none}h2{margin:0 0 16px;font-size:20px}img{width:393px;border-radius:26px;display:block}</style>'+['0','A','B','C','D'].map(k=>`<div><h2>${N[k]}</h2><img src="u-${k}.png"></div>`).join(''));
execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--allow-file-access-from-files','--user-data-dir='+path.join(os.tmpdir(),'rxod-c'),'--window-size=2149,'+(H+124),'--screenshot='+path.join(__dirname,'compare.png'),u(h)],{stdio:'ignore',timeout:20000});
