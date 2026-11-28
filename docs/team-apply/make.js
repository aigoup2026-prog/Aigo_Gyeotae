/* 팀 시연판(gyeote_demo.html) 반영 시안 (2026-11-28). node docs/team-apply/make.js → out/*.html → 헤드리스
   우리 앱(index.html ?demo) 위에 팀 파일의 프로필·처방전 읽기 코드와 바뀐 부분을 덧씌워 '지금(b)' / '바뀐 뒤(a)'를 찍어요. 앱 코드는 바꾸지 않아요.
   팀 파일 사본: docs/team/gyeote_demo.html */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const src0=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').split(String.fromCharCode(13)).join('');
const T=fs.readFileSync(path.join(ROOT,'docs','team','gyeote_demo.html'),'utf8');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);if(i<0||j<0)throw new Error('cut '+a.slice(0,30));return s.slice(i,j);};
/* 팀 파일에서 그대로 가져오는 것 */
const T_CSS=cut(T,'/* ── 할 일: 아침·점심·저녁 옆 세부 시간 ── */','</style>')+cut(T,'/* ── 처방전·소견서 찍어서 넣기 ── */','/* ── 쉼 탭: 작은 글씨를');
const T_JS=cut(T,'/* ── 돌보시는 분 프로필','window.vScan=vScan;');
const T_SCAN_CSS_MIND=`#app .z-mind .z-word{margin-bottom:0;transform:translateY(6px)}#app .z-mind .z-data{margin-top:14px}#app .z-mind .z-ctl{margin-top:0!important;padding-top:14px}`;
const base=`*{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}
#gtSplash{display:none!important}.sbar{display:none!important}body{margin:0;display:block!important;padding:0!important}.phone{margin:0!important;left:0!important;position:relative!important}
.phone{width:393px!important;height:793px!important;border-radius:0!important;box-shadow:none!important;transform:none!important}
nav{margin-bottom:46px!important}nav::after{display:none!important}
.xs-home{position:absolute;left:50%;bottom:8px;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:#151515;z-index:91}
.xs-tag{position:absolute;left:12px;top:8px;z-index:2147483600;background:#151515;color:#fff;font:800 12px Pretendard,sans-serif;padding:4px 10px;border-radius:9px}`;
/* 바뀐 뒤(a)에만: 소스 치환 + CSS + 스크립트 */
const AFTER_SRC=s=>s
  .replace("const SUGGEST=['약 먹기','병원 가기','장보기','산책 30분'];","const SUGGEST=['약 먹기','병원 가기','산책 30분'];")
  .replace("<div class=\"sugs\">${TIMES.map(x=>`<button class=\"sug ${S.draftTime===x?'on':''}\" data-act=\"draft-time\" data-v=\"${x}\">${x}</button>`).join('')}</div>\n        ${S.draftTime?`<div class=\"sugs\"><button class=\"sug ${S.draftAlarm?'on':''}\" data-act=\"draft-alarm\">${ICON.bell} ${TIME_AT[S.draftTime]}에 알려 주기</button></div>`:''}",
    "<div class=\"tm-row\"><div class=\"sugs\">${TIMES.map(x=>`<button class=\"sug ${S.draftTime===x?'on':''}\" data-act=\"draft-time\" data-v=\"${x}\">${x}</button>`).join('')}</div><label class=\"tm-pick ${S.draftClock?'on':''}\"><input type=\"time\" id=\"draftClockIn\" value=\"${S.draftClock||(S.draftTime?TIME_AT[S.draftTime]:'')}\" aria-label=\"세부 시간 정하기\"></label></div>\n        ${S.draftTime?`<div class=\"sugs\"><button class=\"sug ${S.draftAlarm?'on':''}\" data-act=\"draft-alarm\">${ICON.bell} ${S.draftClock||TIME_AT[S.draftTime]}에 알려 주기</button></div>`:''}")
  .replace('<p class="z-post" id="mWord2">${skyWord(v)}</p>','');
const AFTER_CSS=T_CSS+T_SCAN_CSS_MIND+`
#app .z-panel .white.editing{outline:0!important}   /* 검은 줄 없애기 */
nav{margin-bottom:38px!important}                   /* 하단 탭 바 조금 더 아래로 */`;
const AFTER_JS=`(function(){${T_JS}window.vScan=vScan;
  const _c=window.vCard;window.vCard=function(){if(S.ptProf)return vPtProf();const h=_c.apply(this,arguments);
    const tp=document.createElement('template');tp.innerHTML=h;const z=tp.content.querySelector('.z-h');
    if(z)z.querySelector('.z-h2')?.insertAdjacentHTML('beforebegin','<button class="z-pf" data-act="pt-prof">'+pfAv('sm')+'<span>프로필</span></button>');
    const p=tp.content.querySelector('.z-panel');if(p&&S.cardOpen==='meds'&&!S.cardEdit)p.insertAdjacentHTML('afterbegin',SC_BTN);return tp.innerHTML;};
  const _r=window.render;window.render=function(){const x=_r.apply(this,arguments);if(S.scan){document.getElementById('app').insertAdjacentHTML('beforeend',vScan());}return x;};})();`;
/* 화면 */
const CARD="S.obDone=true;S.screen=null;S.tab='card';";
const SH={
 card:[CARD,''],
 meds:[CARD+"S.cardOpen='meds';",''],
 prof:[CARD+"S.ptProf=true;",''],
 profed:[CARD+"S.ptProf=true;S.ptProfEdit=true;",''],
 cam:[CARD+"S.cardOpen='meds';S.scan='cam';",''],
 read:[CARD+"S.cardOpen='meds';S.scan='read';",''],
 done:[CARD+"S.cardOpen='meds';S.scan='done';",''],
 add:["S.obDone=true;S.screen=null;S.tab='home';S.adding=true;S.draft='약 먹기';S.draftTime='아침';S.draftClock='08:30';S.draftRep='once';S.draftDays=[];S._scrollAdd=true;",
      "setTimeout(()=>{const b=document.querySelector('.add-box');if(b)b.scrollIntoView({block:'center'});},200);"],
 mind:["S.obDone=true;S.screen=null;S.tab='rest';S.mindEdit=true;S.mindDraft=.5;",''],
 edit:[CARD+"S.cardOpen='contacts';S.cardEdit='contacts';",''],
};
const R=ROOT.split(path.sep).join('/');
for(const [k,[pre,post]] of Object.entries(SH))for(const v of ['b','a']){
  if(v==='b'&&['prof','profed','cam','read','done'].includes(k))continue;
  const s=v==='a'?AFTER_SRC(src0):src0;
  const js=`${pre}render();setTimeout(()=>{const app=document.getElementById('app');${post}app.insertAdjacentHTML('beforeend','<i class="xs-home"></i><span class="xs-tag">${v==='a'?'바뀐 뒤':'지금'}</span>');},400);`;
  const html=s.replace('<head>',`<head><base href="file:///${R}/">`).replace('</head>',`<style>${base}${v==='a'?AFTER_CSS:''}</style></head>`)
    .replace('</body>',`${v==='a'?`<script>${AFTER_JS}</script>`:''}<script>setTimeout(()=>{try{${js}}catch(e){document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;z-index:2147483647;background:red">'+e.message+'</h1>')}},1300);</script></body>`);
  fs.writeFileSync(path.join(OUT,`${k}-${v}.html`),html);}
console.log('ok');
