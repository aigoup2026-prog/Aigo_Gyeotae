/* 디자인 레퍼런스 시안(2026-11-14): 간병천국(케어톡)·효도폰 약 알림의 "박스·색·글꼴"만 우리 index.html(?demo, 팀원 v2_3 화면)에 얹는다.
   마음 날씨 하늘·슬라이더·할 일 구조 등 우리 파라미터는 그대로. 사용: node docs/design-ref/make_ref.js → docs/design-ref/out/*.html → 헤드리스 크롬 */
const fs=require("fs"),path=require("path");
const ROOT=path.resolve(__dirname,"..","..");
const src=fs.readFileSync(path.join(ROOT,"index.html"),"utf8");
const OUT=path.join(__dirname,"out");fs.mkdirSync(OUT,{recursive:true});
const FONT=`<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800;900&display=swap">`;
const NOANIM=`<style>*{animation:none!important;transition:none!important}.fresh-in,.in,.hin,.open-in,.just-checked,.enter{opacity:1!important}.scroll{scrollbar-width:none}</style>`;
const STUB=`<script>window.pushResync=window.pushResync||function(){};window.pushAskMaybe=window.pushAskMaybe||function(){};window.DB=window.DB||{};</script>`;
/* 공통: 상태 */
const BASE="S.obDone=true;S.screen=null;S.from=null;S.minds=S.minds.concat([{d:isoDay(0),v:.78,at:Date.now()-3600e3,note:'오늘은 날이 좋아 산책을 다녀왔어요'}]);S.mindShare=true;S.mindEdit=false;";

/* ───────── 간병천국(케어톡) 토큰: 따뜻한 흰 바탕, 노랑 버튼(검정 글씨), 회색 입력칸, 큰 둥근 흰 카드, 검정 제목, Pretendard ───────── */
const G_BASE=`
:root{--accent:#F2B600;--accent-soft:#FFF3C4;--bg:#FAFAF4;--ink:#111111;--ink2:#333333;--sub:#6B6B6B;--faint:#9A9A9A;--line:#ECECEC;--chip:#F2F2F2;--warm:#FFF7D6;--warm-line:#F5E3A6;--warm-ink:#7A5A00}
body,.phone,button,input,textarea{font-family:Pretendard,'Noto Sans KR',sans-serif}
body{background:#E9E9E2}.phone{background:var(--bg);border-radius:40px}
h1,h2,.hq{font-weight:700;letter-spacing:-.4px}
.white,.task,.htoday,.hweek,.t3-took{border-radius:20px;border:0;box-shadow:0 2px 12px rgba(0,0,0,.04)}
.hchip{background:#F2F2F2;border:0;color:#333;border-radius:12px;font-weight:600}
.hi{color:#777;font-weight:500}
.hprog .bar{background:#F0F0F0;height:8px}.hprog .bar i{background:#F2B600}
.hnext{background:#FFF7D6;border-radius:14px}
.t3-sec{color:#111!important;font-size:17px!important;font-weight:700}
.task .box{border-radius:50%;border-color:#D9D9D9;width:30px;height:30px}.task.done .box{background:#F2B600;border-color:#F2B600}
.t3-ask{background:#FFF3C4!important;border:0!important;color:#7A5A00!important;border-radius:12px!important;font-weight:700!important}
.add-link{color:#9A7300}
.who{background:#F2F2F2;color:#444;border-radius:8px}.who.me{background:#FFF3C4;color:#7A5A00}
.hwd.today b{background:#F2B600;color:#111}.hwd .w{color:#9A9A9A}
.cal-btn{border:0;background:#F2F2F2;color:#333;border-radius:12px}
nav{background:#fff;border-top:1px solid #EEE}nav button{color:#B0B0B0;font-weight:500}nav button.on{color:#111;font-weight:700}nav button.on svg{background:#FFF3C4;border-radius:14px}
.btn.primary{background:#FFC400;color:#111;border-radius:14px;font-weight:700}.btn.line{border:1.5px solid #E5E5E5;border-radius:14px}
.notice b{color:#7A5A00}.empty-note{color:#8A8A8A}.t3-fold{background:#F2F2F2;color:#555}
/* 쉼 */
.msheet{background:var(--bg);border-radius:28px 28px 0 0}
.msl-th{box-shadow:0 2px 8px rgba(0,0,0,.14)}
.mpill{background:#FFC400;color:#111;border-radius:12px;font-weight:700}
.ftog.on{background:#FFC400}
.mday.today svg,.mday.today .no{box-shadow:0 0 0 2px #fff,0 0 0 4px #F2B600}
.mnudge{background:#FFF7D6}.mch b{font-weight:700}.mch span{color:#9A9A9A}
.mshare,.mrest .k{font-weight:600}
`;
/* 간병천국 B: 간병일지 화면처럼 연한 민트 바탕 + 노란 테두리 칩 + 회색 아이콘 타일(할 일 체크를 타일로) + 날짜 토글 느낌 */
const G_B=G_BASE+`
:root{--bg:#EEF3F3}
body{background:#DDE4E4}.phone{background:#EEF3F3}
.white,.task,.htoday,.hweek,.t3-took{border-radius:24px;box-shadow:none}
.hchip{background:#fff;border:1.5px solid #F2B600;color:#111;border-radius:12px}
.task{padding:10px 14px}
.task .box{width:48px;height:48px;border-radius:14px;border:0;background:#F1F1F1}
.task.done .box{background:#FFF3C4}.task.done .box span{color:#7A5A00!important}
.t3-ask{background:#fff!important;border:1.5px solid #F2B600!important;color:#111!important;border-radius:12px!important}
.t3-sec{display:flex;align-items:center;gap:6px}.t3-sec::after{content:'필수';font-size:12px;font-weight:600;color:#C98A00;background:#FFF3C4;padding:2px 7px;border-radius:6px}
.hwd{background:#fff;border-radius:14px;padding:8px 0}.hwd.today{background:#FFF3C4}.hwd.today b{background:transparent;color:#111}
.mpill{background:#fff;border:1.5px solid #F2B600;color:#111}
.msheet{background:#EEF3F3}
.mday svg,.mday .no{border-radius:14px}
.mshare{border-radius:24px}
`;
/* ───────── 효도폰 약 알림 토큰: 연회색 바탕, 초록, 크고 둥근 흰 카드, 오른쪽 큰 동그라미 체크, 색 점, 민트 띠, 떠 있는 알약 모양 탭 ───────── */
const H_BASE=`
:root{--accent:#1B8A4D;--accent-soft:#E6F4EC;--bg:#F3F5F7;--ink:#111;--ink2:#2F3337;--sub:#6B7280;--faint:#9CA3AF;--line:#ECEEF1;--chip:#F1F3F5;--warm:#E6F4EC;--warm-line:#BFE3CD;--warm-ink:#136B3B}
body,.phone,button,input,textarea{font-family:Pretendard,'Noto Sans KR',sans-serif}
body{background:#E3E6EA}.phone{background:var(--bg);border-radius:44px}
h1,h2,.hq{font-weight:700;letter-spacing:-.4px}
.white,.task,.htoday,.hweek,.t3-took{border-radius:22px;border:0;box-shadow:0 1px 2px rgba(0,0,0,.03)}
.hchip{background:#fff;border:0;color:#333;border-radius:999px;box-shadow:0 1px 2px rgba(0,0,0,.05)}
.hi{color:#6B7280;font-weight:500}
.hprog{font-size:16px}.hprog .bar{background:#E5E8EC;height:10px}.hprog .bar i{background:#1B8A4D}
.hnext{background:#E6F4EC;border-radius:16px}
.t3-sec{color:#6B7280!important;font-size:14px!important;font-weight:700;letter-spacing:.2px}
.task{padding:12px 16px 12px 18px;min-height:76px}
.task .box{order:3;margin-left:auto;width:48px;height:48px;border-radius:50%;border:2.5px solid #D5D9DE}
.task.done{opacity:1;background:#E8F5EE}.task.done .box{background:#1B8A4D;border-color:#1B8A4D}.task.done .t{text-decoration:none;color:#111}
.t3-txt .t::before{content:'';display:inline-block;width:10px;height:10px;border-radius:50%;background:#F2B705;margin-right:10px;vertical-align:middle}
.t3-row:nth-of-type(2) .t3-txt .t::before{background:#2F80ED}.t3-row:nth-of-type(3) .t3-txt .t::before{background:#27AE60}.t3-row:nth-of-type(4) .t3-txt .t::before{background:#FF7A45}
.t3-row{position:relative}.t3-ask{left:76px;right:auto!important;top:auto!important;bottom:14px;transform:none!important;background:#E6F4EC!important;border:0!important;color:#136B3B!important;border-radius:999px!important;height:38px!important;font-size:15px!important;padding:0 14px!important}
.task.hasask{padding-bottom:58px}.task.hasask .t3-txt{padding-right:0}
.add-link{color:#1B8A4D}
.who{background:#F1F3F5;color:#555;border-radius:999px}.who.me{background:#E6F4EC;color:#136B3B}
.hwd.today b{background:#1B8A4D;color:#fff}.hwd:first-child .w{color:#D9534F}
.cal-btn{border:0;background:#F1F3F5;color:#1B8A4D;border-radius:999px}
nav{margin:0 44px 30px;border-radius:999px;background:#fff;box-shadow:0 8px 24px rgba(0,0,0,.08);border:1px solid #ECEEF1;padding:6px 10px 6px!important}
nav::after{display:none}.phone::after{content:'';position:absolute;left:50%;bottom:8px;width:134px;height:5px;border-radius:9px;background:#1F2A2E;transform:translateX(-50%);opacity:.85;z-index:5}
nav button{color:#9CA3AF;font-size:12px;min-height:48px;gap:2px}nav button.on{color:#1B8A4D}
nav button svg{width:26px!important;height:26px!important;padding:3px!important}nav button.on svg{background:#1B8A4D;color:#fff;border-radius:50%}
.btn.primary{background:#1B8A4D;border-radius:16px}.btn.line{border:1.5px solid #E5E8EC;border-radius:16px}
.allok{display:flex;align-items:center;justify-content:center;gap:8px;background:#E6F4EC;color:#136B3B;border-radius:16px;min-height:52px;font-size:17px;font-weight:700}
.t3-fold{background:#fff;color:#6B7280}
.allok i{width:22px;height:22px;border-radius:50%;background:#1B8A4D;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:13px}
.empty-note{color:#9CA3AF}
/* 쉼 */
.msheet{background:var(--bg);border-radius:32px 32px 0 0}
.mpill{background:#1B8A4D;color:#fff;border-radius:999px}
.ftog.on{background:#1B8A4D}
.mday svg,.mday .no{border-radius:50%}.mday .no{border:2px dashed #CBD2D9}
.mday.today svg,.mday.today .no{box-shadow:0 0 0 2px #fff,0 0 0 3px #1B8A4D}
.mnudge{background:#E6F4EC}.mch span{color:#9CA3AF}
`;
/* 효도폰 B: 진행 원(1/5) + 이번 주 띠를 동그라미(완료 채움·오늘 테두리·예정 점선)로 + 일요일 빨강 */
const H_B=H_BASE+`
.hprog{flex-direction:row;align-items:center;gap:14px}.hprog .bar{display:none}
.hprog>span{font-size:16px;color:#6B7280;line-height:1.35}.hprog>span b{font-size:21px;display:block;color:#111;margin-top:2px}
.ring{flex:none;width:76px;height:76px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:conic-gradient(#1B8A4D var(--p),#E5E8EC 0)}
.ring span{width:58px;height:58px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:800;color:#111}
.hwd b{width:40px;height:40px;border-radius:50%;border:2px dashed #CBD2D9;display:flex;align-items:center;justify-content:center;color:#6B7280;font-weight:600}
.hwd.past b{background:#1B8A4D;border:0;color:#fff;position:relative}
.hwd.past b::after{content:'✓';position:absolute;right:-4px;top:-4px;width:16px;height:16px;border-radius:50%;background:#fff;color:#1B8A4D;font-size:10px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 1.5px #1B8A4D}
.hwd.today b{background:#fff;border:3px solid #1B8A4D;color:#111}
.hwd .cdots{display:none}
.hwh b{font-size:18px}
`;
const RING_JS=`const hp=document.querySelector('.hprog');if(hp){const sp=hp.querySelector('span');const m=(sp&&sp.textContent.match(/(\\d+)개 중 (\\d+)개/))||[0,4,1];const tot=+m[1],dn=+m[2];const r=document.createElement('div');r.className='ring';r.style.setProperty('--p',Math.round(dn/tot*100)+'%');r.innerHTML='<span>'+dn+'/'+tot+'</span>';hp.insertBefore(r,hp.firstChild);if(sp)sp.innerHTML=TODAY_LABEL+'<b>아직 '+(tot-dn)+'개 남았어요</b>';}
document.querySelectorAll('.hwd').forEach(b=>{const d=b.dataset.v;if(d&&d<isoDay(0))b.classList.add('past');});`;
const ALLOK_JS=`const ht=document.querySelector('.htoday');if(ht){const a=document.createElement('button');a.className='allok';a.innerHTML='<i>✓</i>오늘 할 일 모두 했어요';ht.insertAdjacentElement('afterend',a);}`;

const mk=(name,css,js)=>{
  let s=src.replace('<head>',`<head><base href="file:///${ROOT.replace(/\\/g,'/')}/">`)
    .replace('</head>',FONT+NOANIM+`<style>${css}</style>`+'</head>')
    .replace('<script src="/js/supabase.js"></script>','<script src="/js/supabase.js"></script>'+STUB)
    .replace('</body>','<script>setTimeout(()=>{try{'+BASE+js+'}catch(e){document.title="ERR "+e.message;document.body.insertAdjacentHTML("afterbegin","<pre style=\\"position:fixed;z-index:99;background:#fff\\">"+e.stack+"</pre>");}},700);</script></body>');
  fs.writeFileSync(path.join(OUT,name+'.html'),s);
};
const V=[['ganbyeong-a',G_BASE,''],['ganbyeong-b',G_B,''],['hyodo-a',H_BASE,ALLOK_JS],['hyodo-b',H_B,ALLOK_JS+RING_JS]];
for(const [id,css,js] of V){
  mk(id+'-home',css,"S.tab='home';render();"+js);
  mk(id+'-rest',css,"S.tab='rest';render();");
}
/* 한 장 묶음(오늘+쉼) */
const TITLE={'ganbyeong-a':'간병천국 A · 흰 카드·노랑 버튼·회색 칸','ganbyeong-b':'간병천국 B · 연한 민트 바탕·노란 테두리 칩·아이콘 타일','hyodo-a':'효도폰 A · 연회색 바탕·초록·오른쪽 큰 체크·떠 있는 탭','hyodo-b':'효도폰 B · 진행 원 + 이번 주 동그라미 달력'};
for(const [id] of V){
  fs.writeFileSync(path.join(OUT,id+'.html'),`<!doctype html><html lang="ko"><head><meta charset="utf-8">${FONT}<style>body{margin:0;background:#F4F3EE;font-family:Pretendard,'Noto Sans KR',sans-serif;color:#1F2A2E}
  .wrap{padding:22px 26px 26px}h1{font-size:22px;margin:0 0 4px;font-weight:800}p{margin:0 0 16px;font-size:14px;color:#5B6569}.row{display:flex;gap:22px}.row img{width:430px;display:block;border-radius:28px;box-shadow:0 14px 36px rgba(0,0,0,.14)}
  .cap{font-size:13px;color:#8C9396;margin-top:8px;text-align:center}</style></head><body><div class="wrap"><h1>${TITLE[id]}</h1><p>구조·마음 날씨 하늘·슬라이더·할 일 흐름은 곁에 그대로. 바뀐 건 색·상자·글꼴(Pretendard)·버튼 모양뿐이에요.</p>
  <div class="row"><div><img src="${id}-home.png"><div class="cap">오늘</div></div><div><img src="${id}-rest.png"><div class="cap">쉼 · 마음 날씨</div></div></div></div></body></html>`);
}
console.log("made", V.length*2, "pages +", V.length, "sheets");
