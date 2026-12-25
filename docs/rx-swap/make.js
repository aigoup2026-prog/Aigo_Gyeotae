/* 시안: 새 약이 카드의 옛 약을 대신할 때(코자정 → 코자플러스정). 앱 코드는 안 바꾸고 docs/rx-dose/test.js 의 띄우기 틀에 그림만 끼워요.
   node docs/rx-swap/make.js → out/s-*.png, compare.png */
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
let t=fs.readFileSync(path.join(__dirname,'../rx-dose/test.js'),'utf8');
function run(shot){
  const T=__T,row=(read,freq,usage)=>({read,dose:'1',freq:String(freq),days:'28',usage:usage||'아침 식후',conf:95,box:{x0:0,y0:0,x1:9,y1:9}});
  window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync(){},resync(){}};
  document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.role='carer';S.screen=null;S.tab='card';render();
  const st=document.createElement('style');st.textContent=`.sw{margin-top:12px;padding:12px 14px 14px;border-radius:14px;background:#FFF4D6;box-shadow:inset 0 0 0 1.5px #F2B43C}.sw p{margin:0;font-size:var(--rx-item);font-weight:700;line-height:1.4}.sw small{display:block;margin-top:3px;font-size:var(--rx-sub);font-weight:500;color:rgba(21,21,21,.65)}
  .ol{border-radius:18px;background:#fff;padding:14px 16px;margin-bottom:10px}.ol b{display:block;font-size:var(--rx-item);font-weight:700}.ol small{font-size:var(--rx-sub);color:rgba(21,21,21,.6)}.rx-dz.nm b{font-size:17px;line-height:1.3}.ctr{text-align:center;margin-top:6px}`;document.head.appendChild(st);
  const old=['코자정 50mg','하루 1번 · 아침 식후',{cat:'혈압'}],card=()=>document.getElementById('rxCard_r1');
  const wait=()=>{const b=document.getElementById('rxOk');b.disabled=true;b.textContent='1가지를 확인하면 넣을 수 있어요';document.getElementById('rxLegend').innerHTML='<span><i style="background:#F2B43C"></i>골라 주세요 1</span>';};
  if(shot==='T'){T.open([['혈압약 암로디핀','아침 8시']],[row('엑스포지정 5/80mg',1)]);const w=document.createTreeWalker(card(),4);let n;while(n=w.nextNode())if(/약 이름이 흐려요/.test(n.data))n.data='카드에 비슷한 약이 있어요. 어떤 약인가요?';return;}
  T.open([old],[row('코자플러스정 50/12.5mg',1)]);const c=card();
  if(shot==='A'){c.classList.add('flag');c.querySelector('.rx-chd').insertAdjacentHTML('afterend','<div class="sw"><p>카드에 코자정 50mg도 있어요.<br>이제 코자정은 안 드세요?</p><div class="rx-big"><button class="p">코자정 빼기</button><button class="w">둘 다 드세요</button></div></div>');wait();}
  if(shot==='B'){c.classList.add('flag');c.innerHTML='<div class="rx-chd"><span class="rx-tx"><b>코자정 대신 드시는 약인가요?</b><span class="s">하루 1번 · 아침 식후 · 28일</span></span></div><div class="rx-dz nm"><div><small>지금 돌봄 카드</small><b>코자정<br>50mg</b></div><i>→</i><div class="n"><small>이번 처방전</small><b>코자플러스정<br>50/12.5mg</b></div></div><div class="rx-big"><button class="p">바꾸기</button><button class="w">둘 다 드세요</button></div><div class="rx-dzf"><button class="rx-link">잘 모르겠어요</button><button class="rx-link">원본에서 보기</button></div>';wait();}
  if(shot==='C'){c.querySelectorAll(':scope > *:not(.rx-chd):not(.rx-big)').forEach(e=>e.remove());c.insertAdjacentHTML('afterend','<p style="margin:16px 4px 8px;font-size:var(--rx-sub);font-weight:600;color:rgba(21,21,21,.6)">카드에 있는데 이번 처방전엔 없는 약 2가지</p><div class="ol"><b>코자정 50mg</b><small>하루 1번 · 아침 식후</small><div class="rx-big"><button class="p">계속 드세요</button><button class="w">카드에서 빼기</button></div></div><div class="ol"><b>아리셉트정 5mg</b><small>하루 1번 · 자기 전</small><div class="rx-big"><button class="p">계속 드세요</button><button class="w">카드에서 빼기</button></div></div>');}
}
const a=t.indexOf('function run(shot){'),b=t.indexOf("const css='");
t=t.slice(0,a)+run+'\n'+t.slice(b).replace(/Promise\.all\(\[go\(''\).*$/s,"Promise.all(['A','B','C','T'].map(go)).then(()=>console.log('ok'));");
t=t.replace("path.resolve(__dirname,'..','..')",JSON.stringify(path.resolve(__dirname,'../..'))).split('t-${k}.png').join('s-${k}.png').split("'rxdt-'").join("'rxsw-'");
const f=path.join(__dirname,'out','_run.js');fs.writeFileSync(f,t.replace("path.join(__dirname,'out')",'__dirname'));
console.log(execFileSync('node',[f],{timeout:50000}).toString());
const L={A:'A. 새 약 카드 안에서 묻기',B:'B. 나란히 비교',C:'C. 처방전에 없는 약 모아 보기',T:'문구 다듬기 (애매한 이름)'},u=p=>'file:///'+p.split(path.sep).join('/');
const h=path.join(__dirname,'compare.html');fs.writeFileSync(h,'<meta charset="utf-8"><style>body{margin:0;background:#EDEAE3;font-family:"Malgun Gothic",sans-serif;padding:36px;display:flex;gap:28px}div{width:393px;flex:none}h2{margin:0 0 16px;font-size:22px}img{width:393px;border-radius:26px;display:block;box-shadow:0 0 0 1px #d6d0c3}</style>'+Object.keys(L).map(k=>`<div><h2>${L[k]}</h2><img src="out/s-${k}.png"></div>`).join(''));
execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--allow-file-access-from-files','--user-data-dir='+path.join(require('os').tmpdir(),'rxsw-cmp'),'--window-size=1730,920','--screenshot='+path.join(__dirname,'compare.png'),u(h)],{stdio:'ignore',timeout:20000});
