/* 도형 정렬 점검용 캡처(2026-11-14): 지금 index.html(?demo)을 아이폰 폭 430px 전체 화면으로 여러 상태 렌더. node docs/v3/make_audit.js → out/audit-*.html */
const fs=require("fs"),path=require("path");
const ROOT=path.resolve(__dirname,"..","..");
const src=fs.readFileSync(path.join(ROOT,"index.html"),"utf8");
const W=+(process.env.AW||430),H=+(process.env.AH||932);
const OUT=path.join(__dirname,"out");fs.mkdirSync(OUT,{recursive:true});
const CSS='<style>*{animation:none!important;transition:none!important}.fresh-in,.in,.hin,.open-in,.just-checked,.enter{opacity:1!important}body{display:block!important;background:#F2EEE8!important}.phone{width:'+W+'px!important;height:'+H+'px!important;border-radius:0!important;box-shadow:none!important;transform:none!important}</style>';
const STUB='<script>window.pushResync=function(){};window.pushAskMaybe=function(){};</script>';
const mk=(n,js)=>fs.writeFileSync(path.join(OUT,'audit-'+n+'.html'),src.replace('<head>',`<head><base href="file:///${ROOT.replace(/\\/g,'/')}/">`).replace('</head>',CSS+'</head>').replace('<script src="/js/supabase.js"></script>','<script src="/js/supabase.js"></script>'+STUB).replace('</body>','<script>setTimeout(()=>{try{S.obDone=true;S.screen=null;S.from=null;S.restPopDay=isoDay(0);'+js+'}catch(e){document.title="ERR "+e.message;}},900);</script></body>'));
const K="S.viewer='지수';S.screen='child';";
const V={
 home:"S.tab='home';render();",
 cal:"S.tab='home';S.sheet='cal';render();",
 calsel:"S.tab='home';S.sheet='cal';S.calSel=isoDay(2);render();",
 add:"S.tab='home';S.adding=true;S.draftTime='아침';S.draftRep='weekly';S.draftDays=['월'];render();document.querySelector('.scroll').scrollTop=500;",
 rest:"S.tab='rest';render();",
 rest2:"S.tab='rest';S.mindDraft=.9;render();",
 rest3:"S.tab='rest';S.mindDraft=.1;render();",
 mindpop:"S.tab='rest';S.mindPop='ask';render();",
 restpop:"S.tab='rest';S.restPop=true;render();",
 week:"S.tab='rest';S.sheet='week';render();",
 card:"S.tab='card';render();",
 cardopen:"S.tab='card';S.cardOpen='meds';render();",
 set:"S.tab='family';render();",
 cardedit:"S.tab='card';S.cardOpen='meds';S.cardEdit='meds';S.card.meds.push(['','']);render();document.querySelector('.scroll').scrollTop=400;",
 diary:"S.tab='card';S.diaryOpen=true;render();",
 save:"S.tab='card';S.savePop='done';render();",
 kidhome:K+"S.ktab='home';render();",
 kidmind:K+"S.ktab='mind';render();",
 kidset:K+"S.ktab='family';render();",
 momset:K+"S.ktab='family';S.sheet='momset';render();",
 onb:"S.obDone=false;S.screen='onboard';S.ob=2;render();",
};
for(const [k,js] of Object.entries(V))mk(k,js);
console.log(Object.keys(V).join(' '));
