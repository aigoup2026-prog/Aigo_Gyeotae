/* v3_1 프로토타입 화면 캡처용(?demo): 주 간병인 4탭 + 가족(별도 화면) 4탭. node docs/v3/make_shots.js → out/*.html → 헤드리스 크롬 */
const fs=require("fs"),path=require("path");
const SRC=path.resolve(__dirname,"..","team","곁에 프로토타입 v3_1.html");
const src=fs.readFileSync(SRC,"utf8");
const OUT=path.join(__dirname,"out");fs.mkdirSync(OUT,{recursive:true});
const NOANIM='<style>*{animation:none!important;transition:none!important}.fresh-in,.in,.hin,.open-in,.just-checked,.enter{opacity:1!important}</style>';
const mk=(name,js)=>fs.writeFileSync(path.join(OUT,name+'.html'),src.replace('</head>',NOANIM+'</head>').replace('</body>','<script>setTimeout(()=>{try{S.obDone=true;S.screen=null;S.from=null;S.restPopDay=isoDay(0);'+js+'}catch(e){document.title="ERR "+e.message;}},900);</script></body>'));
mk('carer-home',"S.tab='home';render();");
mk('carer-rest',"S.tab='rest';render();");
mk('carer-card',"S.tab='card';render();");
mk('carer-set',"S.tab='family';render();");
mk('kid-home',"S.viewer='지수';S.screen='child';S.ktab='home';render();");
mk('kid-mind',"S.viewer='지수';S.screen='child';S.ktab='mind';render();");
mk('kid-card',"S.viewer='지수';S.screen='child';S.ktab='card';render();");
mk('kid-set',"S.viewer='지수';S.screen='child';S.ktab='family';render();");
mk('diary',"S.tab='card';S.diaryOpen=true;render();");
console.log('ok');
