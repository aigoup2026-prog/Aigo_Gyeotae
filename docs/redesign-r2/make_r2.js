/* 팀원 v2_3를 그대로 쓰되 상태만 주입해 주 간병인 4탭·가족 4탭을 캡처용 HTML로 만든다 */
const fs=require("fs");
const src=fs.readFileSync(process.argv[2],"utf8");
const out=process.argv[3];
const NOANIM='<style>/*noanim*/*{animation:none!important;transition:none!important}.fresh-in,.in,.hin,.open-in,.just-checked{opacity:1!important}</style>';
const mk=(name,js)=>{let s=src.replace('</head>',NOANIM+'</head>').replace('</body>','<script>setTimeout(()=>{try{'+js+'}catch(e){document.title="ERR "+e.message;document.body.insertAdjacentHTML("afterbegin","<pre style=\\"position:fixed;z-index:99;background:#fff\\">"+e.stack+"</pre>")}},900);</script></body>');fs.writeFileSync(out+'/'+name+'.html',s);};
const base="S.obDone=true;S.screen=null;S.from=null;";
/* 주 간병인: 팀원 안 그대로 */
mk('carer-home', base+"S.tab='home';render();");
mk('carer-rest', base+"S.tab='rest';render();");
mk('carer-card', base+"S.tab='card';render();");
mk('carer-family', base+"S.tab='family';render();");
/* 가족: 같은 4탭·같은 뼈대, 문구와 주체만 바꿈 (시안용 DOM 손질) */
const famSetup="S.viewer='지수';S.minds=[{d:isoDay(0),v:.72,at:Date.now()-3600e3,note:'오늘은 영감이 밤새 잠을 못 잤어'},{d:isoDay(-1),v:.4,at:Date.now()-90000e3},{d:isoDay(-2),v:.3,at:Date.now()-170000e3},{d:isoDay(-3),v:.8,at:Date.now()-260000e3}];S.mindShare=true;";
mk('fam-home', base+famSetup+"S.tab='home';render();"
 +"const hi=document.querySelector('.hi');if(hi)hi.innerHTML='안녕하세요, <em>지수 님</em>';"
 +"const hq=document.querySelector('.hq');if(hq)hq.textContent='순자 님 오늘 할 일이에요';"
 +"document.querySelectorAll('.who.me').forEach(e=>{e.textContent='순자 님';e.classList.remove('me');});"
 +"const n=document.querySelector('.notice span');if(n)n.innerHTML='순자 님 마음 날씨 <b>맑아요</b> · 한 시간 전<small>“오늘은 영감이 밤새 잠을 못 잤어”</small>';"
 +"document.querySelectorAll('.t3-row .s').forEach(e=>{});");
mk('fam-rest', base+famSetup+"S.tab='rest';S.mindEdit=false;render();"
 +"const o=document.querySelector('.mhero-t .o');if(o)o.textContent='순자 님 오늘 마음 날씨';"
 +"const m=document.querySelector('.mhero-t .m');if(m)m.innerHTML='한 시간 전에 남겼어요 · 가족도 볼 수 있어요';"
 +"const sheet=document.querySelector('.msheet');if(sheet){const b=document.createElement('button');b.className='btn primary big';b.textContent='순자 님에게 안부 남기기';sheet.insertBefore(b,sheet.firstChild);}"
 +"document.querySelectorAll('.mrest .k').forEach(e=>e.textContent='순자 님 쉬는 날 신청');document.querySelectorAll('.mrest .mpill').forEach(e=>e.textContent='대신 신청하기');");
mk('fam-card', base+famSetup+"S.tab='card';render();"
 +"const sm=document.querySelector('.head .small');if(sm)sm.textContent='순자 님이 쓰고 가족이 같이 고쳐요';");
mk('fam-family', base+famSetup+"S.tab='family';render();"
 +"document.querySelectorAll('.btn.line').forEach(b=>{if(/돕는 분/.test(b.textContent))b.remove();});"
 +"document.querySelectorAll('.small').forEach(e=>{if(/사회복지사/.test(e.textContent))e.textContent='가족은 모두 초대·연락처·역할을 관리할 수 있어요.';});"
 +"const lk=document.querySelector('.link-btn');if(lk)lk.textContent='가족 연락처·역할 관리';"
 +"const h1=document.querySelector('h1');if(h1)h1.textContent='가족';");
console.log("made 8");
