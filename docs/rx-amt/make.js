/* 시안: 처방전 1회량 보여 주기. 앱 코드는 안 바꾸고 docs/rx-dose/test.js 의 띄우기 틀에 그림만 끼워요. 약은 지어낸 것.
   node docs/rx-amt/make.js → compare.png (확인 화면 A·B·C), compare2.png (돌봄 카드·바뀌었을 때) */
const fs=require('fs'),path=require('path'),os=require('os'),{execFileSync}=require('child_process');
let t=fs.readFileSync(path.join(__dirname,'../rx-dose/test.js'),'utf8');
function run(shot){
  const T=__T,q=s=>document.querySelector(s);
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync(){},resync(){}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.role='carer';S.screen=null;S.tab='card';S.pt='한서연';render();
  const st=document.createElement('style');st.textContent=`.am{background:#F2B43C;color:#151515;border-radius:7px;padding:1px 7px;font-weight:800}
  .am3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}.am3 div{background:#F4F3EF;border-radius:13px;padding:8px 6px;text-align:center}.am3 small{display:block;font-size:var(--rx-sub);font-weight:600;color:rgba(21,21,21,.6)}.am3 b{display:block;font-size:calc(var(--rx-item) + 3px);font-weight:800;margin-top:1px}.am3 .hot{background:#FFF0C4;box-shadow:inset 0 0 0 2px #F2B43C}
  .amw{display:flex;align-items:center;gap:10px;margin-top:10px;padding:10px 12px;border-radius:14px;background:#FFF0C4;box-shadow:inset 0 0 0 1.5px #F2B43C;font-size:var(--rx-item);font-weight:700;line-height:1.35}.amw b{font-size:calc(var(--rx-item) + 5px);font-weight:800;flex:none}`;document.head.append(st);
  const row=(read,dose,freq,usage,days)=>({read,dose:String(dose),freq:String(freq),days:String(days),usage,conf:95,box:{x0:0,y0:0,x1:9,y1:9}});
  const D=[['반 알','하루 1번','자기 전','14일',1],['1알','하루 1번','저녁 식후','7일',0]];
  if('ABC'.includes(shot)){T.open([],[row('라식스정',.5,1,'취침 전',14),row('리피토정 20mg',1,1,'저녁 식후',7)]);
    D.forEach((d,i)=>{const c=document.getElementById('rxCard_r'+(i+1)),s=c.querySelector('.rx-chd .s'),h=c.querySelector('.rx-chd'),am='한 번에 '+d[0];
      if(shot==='A')s.innerHTML=(d[4]?`<span class="am">${am}</span>`:am)+' · '+d.slice(1,4).join(' · ');
      if(shot==='B'){s.textContent=d[2];h.insertAdjacentHTML('afterend',`<div class="am3"><div class="${d[4]?'hot':''}"><small>한 번에</small><b>${d[0]}</b></div><div><small>하루</small><b>${d[1].slice(3)}</b></div><div><small>며칠 치</small><b>${d[3]}</b></div></div>`);}
      if(shot==='C'){s.textContent=(d[4]?'':am+' · ')+d.slice(1,4).join(' · ');if(d[4])h.insertAdjacentHTML('afterend',`<div class="amw"><b>${d[0]}</b><span>한 번에 1알이 아니에요. 처방전과 맞는지 봐 주세요</span></div>`);}});}
  if(shot==='D'||shot==='E'){S.card.meds=shot==='D'?[['라식스정','하루 1번 · 취침 전 · 14일'],['리피토정 20mg','하루 1번 · 저녁 식후 · 7일']]:[['라식스정','한 번에 반 알 · 하루 1번 · 자기 전 · 14일'],['리피토정 20mg','한 번에 1알 · 하루 1번 · 저녁 식후 · 7일']];S.cardOpen='meds';render();
    document.querySelectorAll('.z-panel .li').forEach(l=>{l.firstElementChild.style.flex='none';});q('.scroll').scrollTop=120;}
  if(shot==='F'){T.open([['라식스정','한 번에 1알 · 하루 1번 · 아침 식후',{src:'rx',dose:'1'}]],[row('라식스정',.5,1,'아침 식후',14),row('리피토정 20mg',1,1,'저녁 식후',7)]);
    const c=document.getElementById('rxCard_r1');c.className='rx-card flag';c.innerHTML=`<div class="rx-chd"><span class="rx-tx"><b>라식스정 한 번에 먹는 양이 바뀌었나요?</b><span class="s"><span class="am">한 번에 반 알</span> · 하루 1번 · 아침 식후 · 14일</span></span></div><div class="rx-dz"><div><small>지금 돌봄 카드</small><b>1알</b></div><i>→</i><div class="n"><small>이번 처방전</small><b>반 알</b></div></div><div class="rx-big"><button class="p">반 알로 바꾸기</button><button class="w">1알 그대로</button></div><div class="rx-dzf"><span></span><button class="rx-link">원본에서 보기</button></div>`;
    document.querySelector('#rxCard_r2 .s').textContent='한 번에 1알 · 하루 1번 · 저녁 식후 · 7일';const o=document.getElementById('rxOk');o.disabled=true;o.textContent='1가지를 확인하면 넣을 수 있어요';}
}
const H=1000,u=p=>'file:///'+p.split(path.sep).join('/'),a=t.indexOf('function run(shot){'),b=t.indexOf("const css='");
t=t.slice(0,a)+run.toString()+'\n'+t.slice(b).replace(/Promise\.all\(\[go\(''\).*$/s,"(async()=>{for(const g of ['ABC','DEF'])await Promise.all(g.split('').map(go));console.log('ok')})();").split('793').join(H);
t=t.replace("path.resolve(__dirname,'..','..')",JSON.stringify(path.resolve(__dirname,'../..'))).split('t-${k}.png').join('u-${k}.png').split("'rxdt-'").join("'rxam-'").replace("path.join(__dirname,'out')",'__dirname');
const f=path.join(__dirname,'out','_run.js');fs.writeFileSync(f,t);console.log(execFileSync('node',[f],{timeout:58000}).toString());
const L={A:'A. 글 한 줄에 넣기 (추천)',B:'B. 숫자 세 칸으로 크게',C:'C. 1알이 아닐 때만 띠로 알리기',D:'돌봄 카드 — 지금',E:'돌봄 카드 — 고친 뒤',F:'1회량이 카드와 다를 때'};
for(const [n,ks] of [['compare','ABC'],['compare2','DEF']]){const h=path.join(__dirname,'out',n+'.html');fs.writeFileSync(h,'<meta charset="utf-8"><style>body{margin:0;background:#EDEAE3;font-family:"Malgun Gothic",sans-serif;padding:36px;display:flex;gap:28px}div{width:393px;flex:none}h2{margin:0 0 16px;font-size:19px}img{width:393px;border-radius:26px;display:block}</style>'+[...ks].map(k=>`<div><h2>${L[k]}</h2><img src="u-${k}.png"></div>`).join(''));
  execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--allow-file-access-from-files','--user-data-dir='+path.join(os.tmpdir(),'rxam-'+n),'--window-size=1307,'+(H+120),'--screenshot='+path.join(__dirname,n+'.png'),u(h)],{stdio:'ignore',timeout:20000});}
