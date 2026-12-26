/* 앱 시험: 진짜 index.html + js/rx.js 를 헤드리스 크롬에서 눌러 봐요. DB 는 흉내라 진짜 서버·AI 를 부르지 않아요. 지어낸 처방전(out/)만 써요.
   node docs/rx-ai-test/app-test.js → 결과 줄, out/a-*.png (먼저 run.js 로 out/ 을 만들어 둬요) */
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'../..'),OUT=path.join(__dirname,'out'),CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const M={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.json':'application/json','.wasm':'application/wasm','.css':'text/css','.jpg':'image/jpeg'};
function page(shot){
  const out=[],W=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s),ok=(n,c,x)=>out.push((c?'통과 ':'실패 ')+n+(c?'':' → '+JSON.stringify(x===undefined?null:x).slice(0,400)));
  const hit=s=>{const b=q(s);if(!b)throw Error('버튼 없음 '+s);b.click()},till=async(f,ms=50000)=>{const t=Date.now();while(!f()){if(Date.now()-t>ms)throw Error('기다리다 끝남 '+f+' '+((q('#rxSteps')||{}).textContent||'').slice(0,80)+' '+[...document.querySelectorAll('#rxSteps .done')].length);await W(60)}};
  const done=r=>fetch('/done?k='+(shot||''),{method:'POST',body:r.join('\n')});
  (async()=>{
    const T=__T,L=T.L,J=u=>fetch(u).then(r=>r.json());
    window.Push=window.Push||{permission:()=>'granted',iosNeedsInstall:()=>false,sync(){},resync(){}};
    document.body.classList.add('live');S.obDone=true;S.install=false;S.pushAsk=false;S.role='carer';S.screen=null;S.tab='card';S.room='r1';S.memberId='m1';S.pt='한서연';S.card.meds=[];render();
    window.DB=window.DB||{};let st={agreed:false,version:'ai-1'},ans=null,sent=[],cons=[],stats=[],consOk=true;
    const base={rxConsentHas:async()=>true,rxConsentSave:async()=>true,saveCard:async()=>true,addTask:async()=>true,deleteTask:async()=>true,reload(){},ocrStat:async r=>{stats.push(r);return true},rxAiStatus:async()=>st&&{...st},rxAiConsent:async(v,a)=>{cons.push([v,a]);if(consOk&&st)st.agreed=a;return consOk},rxAiRead:async b=>{sent.push(b);return typeof ans==='function'?ans():ans}};
    window.DB=Object.assign({},window.DB,base);
    const ph=await J('/docs/rx-ai-test/out/phone.json'),gp=(await J('/docs/rx-ai-test/out/gpt-openai_gpt_4_1_mini.json')).res;
    const blob=await fetch('/docs/rx-ai-test/out/00-full.jpg').then(r=>r.blob()),g0=gp.find(x=>x.id===0).rows;
    const open=async()=>{T.rxOpen();await till(()=>L.step==='cam');await W(80);rxTestPhoto(blob);await till(()=>L.step==='crop')};
    const read=async()=>{hit('[data-act="rx-read"]');await till(()=>L.step!=='read',55000)};
    const txt=()=>q('#rxLayer').textContent,ls=()=>localStorage.clear();
    if(shot&&shot!=='merge'&&shot!=='fit'&&!/^\d$/.test(shot)){st.agreed=shot!=='ask';ans={ok:true,rows:g0,more:false};if(shot==='wait')ans=()=>new Promise(()=>{});
      await open();if(shot==='crop')return done([]);await read();if(shot==='ask'||shot==='send')return done([]);
      if(shot==='fix'){hit('[data-act="rx-ai-fix"]');return done([])}
      hit('[data-v="k1"]');hit('[data-v="k2"]');hit('[data-act="rx-ai-send"]');if(shot==='wait')return done([]);await till(()=>L.step==='rx');return done(L.rx.items.map(i=>'  결과 '+[i.id,i.ask||'',i.kind,i.name||i.read,i.read,JSON.stringify(i.diff||''),i.box?Math.round(i.box.y0)+'-'+Math.round(i.box.y1):''].join(' | ')));}
    if(shot==='fit'){   /* 모서리 점이 위아래 글·버튼과 안 겹치는지: 폰 크기·큰 글자·AI 줄·사진 모양마다 */
      const lay=q('#rxLayer')||(T.rxOpen(),await till(()=>L.step==='cam'),q('#rxLayer')),pic=(w,h)=>new Promise(r=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').fillRect(0,0,w,h);c.toBlob(r,'image/jpeg')});
      const chk=(n)=>{const H=[...document.querySelectorAll('.rx-hdl')].map(e=>e.getBoundingClientRect()),X=[...document.querySelectorAll('.sc-head,.rx-seg,.rx-cfoot .sc-tip,.rx-cfoot .rx-lock,.rx-cfoot button')].filter(e=>e.offsetHeight).map(e=>[e.className||e.textContent,e.getBoundingClientRect()]);const bad=[];H.forEach((a,i)=>X.forEach(([k,b])=>{if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)bad.push(i+1+' '+k)}));const im=q('.rx-crop').getBoundingClientRect(),hit4=H.every((a,i)=>{const e=document.elementFromPoint(a.left+22,a.top+22);return e&&e.classList.contains('rx-hdl')});ok(n+' ('+Math.round(im.width)+'×'+Math.round(im.height)+')',H.length===4&&!bad.length&&hit4&&im.height>=110,[bad,hit4])};
      const {place}=T;for(const [pw,ph] of [[1200,1700],[1700,1200]]){const b=await pic(pw,ph);for(const [w,h] of [[360,640],[393,793],[412,915]])for(const big of [0,1])for(const ai of [0,1]){
        rxBack&&L.step&&T.closeAll();st=ai?{agreed:true,version:'ai-1'}:null;T.rxOpen();await till(()=>L.step==='cam');await W(60);rxTestPhoto(b);await till(()=>L.step==='crop');const l=q('#rxLayer');l.style.cssText+=';width:'+w+'px!important;height:'+h+'px!important;left:0;top:0';l.classList.toggle('big',!!big);await W(90);L.pts=[[0,0],[1,0],[1,1],[0,1]];T.fitCrop();
        chk([w+'×'+h,big?'큰 글자':'',ai?'AI 켜짐':'',pw>ph?'가로 사진':''].filter(Boolean).join(' '))}}
      return done(out)}
    if(/^\d$/.test(shot)){await rxSetModel('fast');   /* 흐름만 보는 시험이라 빠른 글자 모델로 */
      let phN=0;if(shot==='1'){
      /* 1) 서버가 꺼져 있으면 예전 그대로 */
      st=null;await open();ok('꺼짐: 모서리 화면에 AI 말이 없음',!/AI/.test(txt())&&/이 폰 밖으로 나가지 않아요/.test(txt()),txt());await read();
      ok('꺼짐: 바로 폰 결과, 보낸 것 없음',L.step==='rx'&&L.rx.engine!=='ai'&&/이 폰에서 읽은/.test(txt())&&!sent.length&&!L.ai,L.step);phN=L.rx.items.length;rxBack();await W(400);ok('통계 엔진 phone',stats.length===1&&stats[0].engine==='phone',stats);
      /* 2) 켜짐·동의 전 → 묻기 → 거절 → 다음엔 안 물음 */
      st={agreed:false,version:'ai-1'};await open();await read();ok('동의 전: 묻는 시트, 아직 안 보냄',L.step==='aiask'&&!sent.length&&q('[data-act="rx-ai-yes"]').disabled&&/OpenAI/.test(txt())&&/30일/.test(txt()),L.step);
      hit('[data-act="rx-ai-no"]');ok('이 폰에서만: 폰 결과',L.step==='rx'&&L.rx.items.length===phN&&!sent.length&&!cons.length&&!L.ai);rxBack();await W(400);
      await open();ok('거절 뒤에도 모서리 화면에서 켤 수 있음',!!q('[data-act="rx-ai-ask"]'));await read();ok('거절하면 다시 안 물음',L.step==='rx');rxBack();await W(400);
      /* 3) 모서리 화면에서 켜기: 서버 실패 → 성공 */
      await open();hit('[data-act="rx-ai-ask"]');hit('[data-act="rx-ai-c"]');consOk=false;hit('[data-act="rx-ai-yes"]');await W(80);ok('동의 저장 실패: 켜지지 않음',!L.aiOn.agreed&&!!q('#rxAiSheet')&&/남기지 못했어요/.test(txt()));consOk=true;hit('[data-act="rx-ai-yes"]');await W(80);
      ok('동의 저장: 켜짐',L.aiOn.agreed&&!q('#rxAiSheet')&&!!q('[data-act="rx-ai-off"]')&&cons.at(-1)[0]==='ai-1'&&cons.at(-1)[1]===true,cons);ok('켜지면 "폰 밖으로 안 나가요" 문구 사라짐',!/나가지 않아요/.test(q('.rx-cfoot').textContent));
      hit('[data-act="rx-type"][data-v="op"]');ok('소견서는 AI 말이 없음',!/AI/.test(q('.rx-cfoot').textContent));hit('[data-act="rx-type"][data-v="rx"]');
      }
      /* 4) 보내기 전 확인 */
      if(shot==='2'){st.agreed=true;await open();await read();const b=()=>q('[data-act="rx-ai-send"]');ok('보내기 전 확인 시트',L.step==='aisend'&&b().disabled&&!sent.length);b().click();hit('[data-v="k1"]');ok('하나만으론 안 열림',b().disabled);hit('[data-v="k2"]');ok('둘 다 누르면 열림',!b().disabled);
      const f0=JSON.stringify(L.ai.pts),bx=L.ai.parsed.rows.map(r=>r.box).filter(Boolean),H=L.warp.height;ok('틀 안에 폰이 찾은 약이 모두',bx.length&&bx.every(x=>x.y0/H>L.ai.pts[0][1]&&x.y1/H<L.ai.pts[2][1]),f0);
      hit('[data-act="rx-ai-fix"]');ok('틀 고치기 화면',L.step==='aicrop'&&/약 표만 남겨 주세요/.test(txt())&&!q('.rx-seg'));const h=q('.rx-hdl');h.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true}));ok('틀이 움직임, 찍은 사진 틀은 그대로',JSON.stringify(L.ai.pts)!==f0&&L.pts[0][1]<0.2);
      hit('[data-act="rx-ai-cropok"]');ok('틀을 고치면 두 확인이 다시 꺼짐',L.step==='aisend'&&b().disabled&&!L.ai.k1);
      hit('[data-v="k1"]');hit('[data-v="k2"]');const shown=L.ai.jpg.split(',')[1];ans={ok:true,rows:g0,more:false};b().click();await till(()=>L.step==='rx');
      ok('보여 준 사진 그대로 한 번만 보냄',sent.length===1&&sent[0]===shown);const im=await new Promise(r=>{const i=new Image;i.onload=()=>r(i);i.src='data:image/jpeg;base64,'+sent[0]});ok('크기 제한 안',Math.max(im.width,im.height)<=1600&&sent[0].length<1398104,[im.width,im.height,sent[0].length]);
      ok('AI 결과·문구',L.rx.engine==='ai'&&/AI와 이 폰이/.test(txt())&&!L.ai,L.rx.engine);const pend=T.counts().pend;ok('넣기는 물을 것이 있으면 막힘',q('#rxOk').disabled===!!pend);rxBack();await W(400);ok('닫으면 사진·결과 비움, 통계 엔진 ai',!L.ai&&!L.rx&&!L.warp&&!L.photo&&stats.at(-1).engine==='ai',stats.at(-1));
      }
      /* 5) 실패·늦음·건너뛰기 */
      if(shot==='3'){st=null;await open();await read();phN=L.rx.items.length;rxBack();await W(400);st={agreed:true,version:'ai-1'};
      const send=async()=>{await open();await read();hit('[data-v="k1"]');hit('[data-v="k2"]');hit('[data-act="rx-ai-send"]');await W(50)};
      for(const [why,re] of [['day',/오늘 AI로/],['slow',/늦어져요/],['ai',/읽지 못했어요/]]){ans={ok:false,why};await send();await till(()=>L.step==='rx');ok('실패('+why+'): 폰 결과로 이어 감',L.rx.engine!=='ai'&&L.rx.items.length===phN&&re.test(txt()));rxBack();await W(400);}
      let late;ans=()=>new Promise(r=>late=r);await send();ok('읽는 중 화면',L.step==='airead'&&/이 부분만 보냈어요/.test(txt()));hit('[data-act="rx-ai-phone"]');late({ok:true,rows:g0});await W(400);ok('건너뛰면 늦게 온 답을 버림',L.step==='rx'&&L.rx.engine!=='ai');rxBack();await W(400);
      ans=()=>new Promise(r=>late=r);await send();rxBack();await W(100);late({ok:true,rows:g0});await W(400);ok('기다리다 닫으면 아무 일 없음',!L.step&&!L.rx&&!L.ai);
      }
      /* 6) 끄기 */
      if(shot==='2'){
      await open();hit('[data-act="rx-ai-off"]');await W(80);ok('끄기: 서버에 남기고 꺼짐',!L.aiOn.agreed&&cons.at(-1)[1]===false&&/나가지 않아요/.test(q('.rx-cfoot').textContent),cons);await read();ok('끈 뒤엔 폰 결과로',L.step==='rx'&&L.rx.engine!=='ai');rxBack();await W(400);
      /* 7) 이름 가리기 */
      ok('사람 정보 줄 알아보기',['성명 홍길동','900101-1234567','010-1234-5678','한서연 귀하','환 자 명'].every(T.hide)&&!['노바스크정 5mg 1 1 28','리피토정20밀리그램','665000010 자디앙정 1 2 28'].some(T.hide));}
    }else{
      /* 합치기: 30장의 폰 결과(phone.json)와 진짜 GPT 답으로. 정답과 견줘요 */
      T.rxOpen();await T.engine();const P=RxParse,key=s=>P.pretty(String(s||'')).replace(/\([^)]*\)/g,'').replace(/밀리그램|밀리그람/g,'mg').replace(/\s/g,'').toLowerCase();
      let n=0,right=0,yel=0,bad=[],num=0,only=0,diff=0,miss=0,pages=0,numBad=0,cand=0,fix=0;
      for(const c of ph){const g=gp.find(x=>x.id===c.id);if(!c.rows||!g||!g.rows)continue;pages++;const pr={issued:'2026-12-20',chips:[],rows:c.items.map(x=>({read:x.read,dose:x.dose,freq:x.freq,days:x.days,usage:x.usage||'',conf:80,box:null}))};
        const R=T.merge(g.rows,T.build(pr),pr),hitT=new Set();
        for(const it of R.items){n++;const df=T.diffKeys(it).length;diff+=df?1:0;if(it.ask==='phone'){only++;out.push('  폰만 '+c.id+': '+it.read+' → '+((it.cands||[])[0]||{}).v+' '+[it.dose,it.freq,it.days].join('/'));continue}
          const read=it.kind==='name'?it.read:it.name,t=c.rows.map((r,i)=>[P.dJ(read,r.name),i,r]).filter(x=>!hitT.has(x[1])).sort((a,b)=>a[0]-b[0])[0],real=t&&t[0]<.5?t[2]:null;if(real)hitT.add(t[1]);
          if(it.kind==='name'){if(real&&key(it.read)===key(real.name))yel++;if(real&&(it.cands||[]).some(x=>key(x.v)===key(real.name)))cand++;fix++}
          else if(real&&key(it.name)===key(real.name)){right++;for(const k of ['dose','freq','days'])if(parseFloat(it[k])!==parseFloat(real[k])&&!(it.diff||{})[k])numBad++}else bad.push(c.id+': '+it.name)}
        miss+=c.rows.length-hitT.size}
      out.push(`합치기 ${pages}장 ${n}줄: 바로 맞음 ${right} · 이름 묻기 ${fix}(후보에 정답 ${cand}, 괜히 ${yel}) · 폰만 찾아 묻기 ${only} · 숫자 묻기 ${diff}줄 · 빠짐 ${miss} · 표시 없이 틀린 이름 ${bad.length} · 표시 없이 틀린 숫자 ${numBad}`+(bad.length?' '+bad.join(' / '):''));
      ok('표시 없이 틀린 이름·숫자 0',!bad.length&&!numBad);
      const one=(ai,p,meds)=>{S.card.meds=meds||[];const pr={issued:'2026-12-20',chips:[],rows:p.map(x=>({read:x[0],dose:'1',freq:x[1]||'1',days:'28',usage:'',conf:90}))};L.type='rx';L.rx=T.build(pr);L.rx=T.merge(ai.map(x=>({name:x[0],dose:'1',freq:x[1]||'1',days:'28',usage:'',unclear:!!x[2]})),L.rx,pr);return L.rx.items};
      let a=one([['리피토룬정 20mg']],[['리피토룬정 20mg']]);ok('사전에 없는 이름은 저절로 안 바꾸고 물음',a[0].kind==='name'&&a[0].cands[0].v==='리피토룬정 20mg'&&T.counts().pend===1,a[0]);
      a=one([['노바스크정 5mg']],[['노바스크정 5mg']]);ok('같으면 안 물음',a.length===1&&T.counts().pend===0&&!a[0].aiOnly,a);
      a=one([['노바스크정 5mg','2']],[['노바스크정 5mg','3']]);ok('횟수가 다르면 물음',T.counts().pend===1&&a[0].diff.freq.ph==='3',a);
      a=one([['노바스크정 5mg']],[]);ok('AI만 찾음: 글씨만, 안 막음',a[0].aiOnly&&T.counts().pend===0,a);
      a=one([['노바스크정 5mg',,true]],[]);ok('흐리다고 하면 물음',T.counts().pend===1,a);
      a=one([['노바스크정 5mg']],[['노바스크정 5mg'],['자디앙정 25mg']]);ok('폰만 찾은 약은 남기고 물음',a.length===2&&a[1].ask==='phone'&&T.counts().pend===1,a);
      a=one([['노바스크정 5mg'],['하나플루캡슐 45mg','2']],[['노바스크정 5mg'],['OoLBSe 45밀리그램','2']]);ok('폰이 깨뜨린 같은 줄은 두 번 안 나옴',a.length===2&&a[1].aiOnly&&T.counts().pend===0,a);
      a=one([['노바스크정 5mg'],['하나플루캡슐 45mg','2']],[['노바스크정 5mg'],['OoLBSe 200밀리그램','1']]);ok('함량이 다른 깨진 줄은 남기고 물음',a.length===3&&T.counts().pend===1,a);
      a=one([['글루포민서방정 500mg'],['다이아벡스정 500mg'],['로자틴플러스에프정','2']],[['다이아벡스정 500mg'],['민서방정 1... one',''],['틴플러스에프정 oe 는','']]);ok('앞글자를 놓친 폰 줄은 AI 줄과 하나로',a.length===3&&T.counts().pend===0&&a[0].aiOnly&&a[2].aiOnly,a);
      a=one([['글루포민서방정 500mg'],['다이아민서방정 500mg']],[['민서방정 1... one','']]);ok('뒷글자가 같은 약이 둘이면 합치지 않고 물음',a.length===3&&a.some(x=>x.ask==='phone'),a.map(x=>[x.id,x.ask,x.read]));
      a=one([['글루포민서방정 500mg']],[['민서방정 1... one 는 850mg','2']]);ok('뒷글자가 같아도 함량이 다르면 물음',a.length===2&&a.some(x=>x.ask==='phone'),a.map(x=>[x.id,x.ask,x.read]));
      a=one([['노바스크정 5mg']],[['노바스크정 5mg'],['노바스크정 10mg']]);ok('함량이 다른 폰 줄은 안 버림',a.length===2&&T.counts().pend===1,a);
      a=one([['노바스크정 10mg']],[['노바스크정 10mg']],[['노바스크정 5mg','하루 1번']]);ok('카드와 함량이 다르면 바뀌었는지 물음',T.counts().pend===1&&a[0].existing,a);
      a=one([[null]],[['노바스크정 5mg']]);ok('이름을 못 읽으면 폰 것을 후보로 물음',a.length===1&&a[0].kind==='name'&&/노바스크/.test(a[0].cands[0].v),a);
      a=one([['<img src=x onerror=1>']],[]);T.show();ok('AI 답의 태그는 글자로만',!q('#rxSheet img'),1);
    }
    done(out);
  })().catch(e=>done(out.concat('실패 멈춤 → '+e.stack)));
}
const res={},want=process.argv[2]?process.argv[2].split(','):['1','2','3','fit','merge','ask','send','fix','wait','result','crop'],procs=[];
const cam="Object.defineProperty(navigator,'mediaDevices',{value:undefined,configurable:true});";
const s=http.createServer((rq,r)=>{const u=new URL(rq.url,'http://x');
  if(rq.method==='POST'){let b='';rq.on('data',d=>b+=d).on('end',()=>{r.end('ok');const k=u.searchParams.get('k');res[k]=b;const p=procs.find(x=>x.k===k);if(!/^(\d|merge|fit)$/.test(k))shoot(p).catch(e=>console.log('그림 실패',k,e.message)).then(()=>end(k));else end(k)});return}
  const f=path.join(ROOT,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
  if(/^\/js\/(config|supabase|push)/.test(u.pathname)||/supabase/.test(u.pathname)){r.setHeader('Content-Type',M['.js']);return r.end('')}   /* 진짜 서버에 연결하지 않아요 */
  if(!f.startsWith(ROOT)||/[\\/]\./.test(f.slice(ROOT.length))||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end()}
  r.setHeader('Content-Type',M[path.extname(f)]||'application/octet-stream');
  if(u.pathname==='/')return r.end(fs.readFileSync(f,'utf8').replace('<head>',`<head><script>${cam}</script><style>*{animation:none!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:793px!important;overflow:hidden!important}body.live .phone{width:393px!important;max-width:393px!important;height:793px!important;margin:0!important}#app{height:793px!important;max-height:793px!important}</style>`).replace('</body>',`<script>addEventListener('load',()=>setTimeout(()=>(${page})(${JSON.stringify(u.searchParams.get('t')||'')}),900))</script></body>`));
  if(u.pathname==='/js/rx.js'){const t=fs.readFileSync(f,'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('47px'),i=t.lastIndexOf('})();');return r.end(t.slice(0,i)+';window.__T={L,rxOpen,place,closeAll,fitCrop,counts,engine,merge:aiMerge,build:buildRx,diffKeys,hide:aiHide,show(){L.step="read";draw();L.step="rx";showSheet()}};'+t.slice(i))}
  r.end(fs.readFileSync(f))});
let left=want.length;const end=k=>{const p=procs.find(x=>x.k===k);if(p)p.p.kill();if(--left===0)fin();else next()};
const fin=()=>{procs.forEach(p=>p.p.kill());for(const k of want)if(res[k])console.log(res[k]);const all=Object.values(res).join('\n');console.log('통과',(all.match(/^통과/gm)||[]).length,'실패',(all.match(/^실패/gm)||[]).length,'· 안 끝난 것',want.filter(k=>!(k in res)).join(',')||'없음');s.close();process.exit()};
async function shoot(p){const j=await fetch(`http://127.0.0.1:${p.port}/json`).then(r=>r.json()),ws=new WebSocket(j.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);const call=(id,method,params)=>new Promise(r=>{ws.addEventListener('message',m=>{const d=JSON.parse(m.data);if(d.id===id)r(d.result)});ws.send(JSON.stringify({id,method,params}))});await call(2,'Emulation.setDeviceMetricsOverride',{width:393,height:793,deviceScaleFactor:1,mobile:true});await call(3,'Runtime.evaluate',{expression:'dispatchEvent(new Event("resize"))'});await new Promise(r=>setTimeout(r,500));const g=await call(1,'Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(OUT,`a-${p.k}.png`),Buffer.from(g.data,'base64'));ws.close()}
/* 글자 읽기가 무거워 한 번에 3개까지만 띄워요 */
let at=0;const next=()=>{if(at>=want.length)return;const i=at++,k=want[i];const port=9400+i+Math.floor(Math.random()*400);procs.push({k,port,p:spawn(CH,['--headless=new','--disable-gpu','--no-first-run','--hide-scrollbars','--remote-debugging-port='+port,'--user-data-dir='+fs.mkdtempSync(path.join(os.tmpdir(),'rxapp-')),'--window-size=393,793',`http://127.0.0.1:${s.address().port}/?t=${k}`],{stdio:'ignore'})})};
s.listen(0,'127.0.0.1',()=>{next();next();next()});
setTimeout(fin,(+process.argv[3]||100)*1000);
