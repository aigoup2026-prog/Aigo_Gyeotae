/* 시안: 폰이 깨뜨려 읽어 약 이름을 알아볼 수 없는 줄을 한 곳에 모으기. 앱 코드는 안 바꾸고 docs/rx-dose/test.js 틀에 그림만 끼워요. 약·글은 지어낸 것.
   node docs/rx-junk/make.js → compare.png */
const fs=require('fs'),path=require('path'),os=require('os'),{execFileSync}=require('child_process');
let t=fs.readFileSync(path.join(__dirname,'../rx-dose/test.js'),'utf8');
function run(shot){
  const T=__T,q=s=>document.querySelector(s);
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync(){},resync(){}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.role='carer';S.screen=null;S.tab='card';S.pt='한서연';render();
  const st=document.createElement('style');st.textContent=`.jk-s{display:block;width:100%;height:auto;border-radius:10px;background:#fff;box-shadow:0 0 0 1.5px rgba(21,21,21,.14)}
  .jk-r{padding:12px 0;border-top:1.5px solid rgba(21,21,21,.1)}.jk-r:first-of-type{border-top:0;margin-top:6px}
  .jk-b{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.jk-b button{min-height:48px;display:flex;align-items:center;justify-content:center;text-align:center;border-radius:13px;border:1.5px solid rgba(21,21,21,.18);background:#fff;font-size:var(--rx-item);font-weight:700;color:#151515}.jk-b .on{background:#151515;color:#fff;border-color:#151515}
  .jk-low{margin:4px 0 14px;padding:14px;border-radius:16px;background:rgba(21,21,21,.05);display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:var(--rx-sub);font-weight:600;line-height:1.45}.jk-low b{display:block;font-size:var(--rx-item)}`;document.head.append(st);
  const row=(read,conf,o)=>Object.assign({read,dose:'1',freq:'1',days:'28',usage:'',conf,box:{x0:0,y0:0,x1:9,y1:9}},o);
  T.open([],[row('라식스정',95,{dose:'0.5',usage:'아침 식후'}),row('리피토정 20mg',95,{usage:'저녁 식후'}),row('쿠레 ㅅ 토 1Orn',20,{days:'2B'}),row('줘제 ㅅㅣ 잠고',18,{dose:'',freq:'',days:''}),row('시옹 가 간 고부',15,{dose:'3',freq:'',days:''})]);
  const J=T.L.rx.items.slice(2);J.forEach(i=>{i.kind='name';i.cands=[];i.mg=null;i.ask='phone';i.choice=null;});T.redraw();
  if(shot==='0'){q('#rxSheet').scrollTop=1010;return;}
  const strip=(txt,cols)=>{const c=document.createElement('canvas');c.width=1000;c.height=120;const g=c.getContext('2d');g.fillStyle='#F4F1EA';g.fillRect(0,0,1000,120);g.fillStyle='#222';g.font='40px "Malgun Gothic"';g.textBaseline='middle';g.fillText(txt,24,60);(cols||[]).forEach((v,i)=>g.fillText(v,650+i*120,60));return `<img class="jk-s" alt="종이에서 자른 부분" src="${c.toDataURL()}">`;};
  const P=[strip('크레스토정 10mg',['1','1','28']),strip('조제 시 참고사항'),strip('사용기간 교부일로부터 3일간')],cs=J.map(i=>document.getElementById('rxCard_'+i.id)),box=document.createElement('div');cs[0].before(box);cs.forEach(c=>c.remove());
  const ok=q('#rxOk');box.className='rx-card flag';
  if(shot==='A'){box.innerHTML=`<div class="rx-chd"><span class="rx-tx"><b>알아볼 수 없는 줄이 3개 있어요</b><span class="s">약이 적힌 줄일 수도 있어요. 처방전과 견줘 봐 주세요</span></span></div><div class="rx-big"><button class="p">하나씩 보기</button><button class="w">약이 아니에요</button></div>`;}
  if(shot==='B'){box.innerHTML=`<div class="rx-chd"><span class="rx-tx"><b>이 줄에 약이 있나요?</b><span class="s">글자를 알아볼 수 없어서 종이 그대로 보여 드려요</span></span></div>${P.map((p,i)=>`<div class="jk-r">${p}<div class="jk-b"><button>약이에요</button><button class="${i?'on':''}">아니에요</button></div></div>`).join('')}`;}
  if(shot==='C'){box.className='jk-low';box.innerHTML=`<span><b>알아볼 수 없는 줄 3개</b>카드에 넣지 않아요</span><button class="rx-link">보기</button>`;}
  const n={A:3,B:1,C:0}[shot];if(n){ok.disabled=true;ok.textContent='1가지를 확인하면 넣을 수 있어요';}else{ok.disabled=false;ok.textContent='확인했어요, 2가지 넣기';}
  const lg=q('#rxLegend');if(lg&&n)lg.innerHTML=lg.innerHTML.replace(/골라 주세요 \d+/,'골라 주세요 1');q('#rxSheet').scrollTop=1010;
}
const H=960,u=p=>'file:///'+p.split(path.sep).join('/'),a=t.indexOf('function run(shot){'),b=t.indexOf("const css='");
t=t.slice(0,a)+run.toString()+'\n'+t.slice(b).replace(/Promise\.all\(\[go\(''\).*$/s,"(async()=>{for(const g of ['0A','BC'])await Promise.all(g.split('').map(go));console.log('ok')})();").split('793').join(H);
t=t.replace("path.resolve(__dirname,'..','..')",JSON.stringify(path.resolve(__dirname,'../..'))).split('t-${k}.png').join('u-${k}.png').split("'rxdt-'").join("'rxjk-'").replace("path.join(__dirname,'out')",'__dirname');
const f=path.join(__dirname,'out','_run.js');fs.writeFileSync(f,t);console.log(execFileSync('node',[f],{timeout:58000}).toString());
const L={0:'지금',A:'A. 한 상자로 접어 두기',B:'B. 종이 조각을 보고 고르기 (추천)',C:'C. 넣지 않고 알리기만'},h=path.join(__dirname,'out','compare.html');
fs.writeFileSync(h,'<meta charset="utf-8"><style>body{margin:0;background:#EDEAE3;font-family:"Malgun Gothic",sans-serif;padding:36px;display:flex;gap:28px}div{width:393px;flex:none}h2{margin:0 0 16px;font-size:19px}img{width:393px;border-radius:26px;display:block}</style>'+['0','A','B','C'].map(k=>`<div><h2>${L[k]}</h2><img src="u-${k}.png"></div>`).join(''));
execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--allow-file-access-from-files','--user-data-dir='+path.join(os.tmpdir(),'rxjk-c'),'--window-size=1728,'+(H+120),'--screenshot='+path.join(__dirname,'compare.png'),u(h)],{stdio:'ignore',timeout:20000});
