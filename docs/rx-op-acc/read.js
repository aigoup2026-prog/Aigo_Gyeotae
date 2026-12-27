/* 지어낸 소견서 3가지 양식 × 사진 4장을 앱과 똑같이 읽어 '읽은 줄'을 저장해요(밖으로 보내지 않음). test.js 가 이 줄로 나누기를 시험해요.
   node docs/rx-op-acc/read.js → lines.json  (둘로 나눠 동시에, 1분쯤) */
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process'),ROOT=path.resolve(__dirname,'../..');
const T={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.json':'application/json','.wasm':'application/wasm','.css':'text/css'};
const src=fs.readFileSync(path.join(ROOT,'docs/rx-test-paper/page.js'),'utf8'),base=src.slice(0,src.indexOf('const P=[['));
const tail=part=>`
function op2(){const k=sheet(),{T,R,L}=k;T('소  견  서',W/2,130,64,1,'center');let y=info(k,[['환자 성명','김시험','생년월일','0000년 00월 00일'],['진료과','내과','발급일','2026년 12월 27일']],220)+50;
 const sec=(t,l,h)=>{R(90,y,1474,h);L(330,y,330,y+h);T(t,210,y+h/2,28,1,'center');l.forEach((s,i)=>T(s,356,y+56+i*62,31));y+=h};
 sec('병명',['E11.9  2형 당뇨병','I63.9  상세불명의 뇌경색증','G47.0  수면 개시 및 유지 장애'],240);sec('의견',['식사량이 줄어 체중이 감소하고 있음.','오른쪽 팔의 근력이 약하여 옷 입기에 도움이 필요함.','당뇨병 관리를 위해 발을 매일 살펴보기 바람.'],250);sec('향후 치료',['2주 후 내과 외래에서 혈당을 다시 확인하기로 함.','6개월 후 뇌 영상 검사가 필요함.'],190);foot(k);return k.e}
function op3(){const k=sheet(),{T}=k;T('소  견  서',W/2,130,64,1,'center');let y=260;const P=(s,b)=>{T(s,120,y,32,b);y+=66};
 P('성명: 김시험      진료과: 신경과');P('발급일: 2026년 12월 27일');y+=30;P('상병명',1);P('G20  파킨슨병');P('F32.9  상세불명의 우울에피소드');y+=30;P('소견',1);P('걸음이 느리고 손떨림이 있어 약물 치료를 하고 있음.');P('기분이 가라앉아 있어 보호자의 관심이 필요함.');P('약 먹는 시간을 일정하게 지키는 것이 중요함.');y+=30;P('향후 치료',1);P('8주 후 신경과 외래에서 다시 진료가 필요함.');P('1개월 후 재활의학과 진료를 권함.');foot(k);return k.e}
const D={표1:op(),표2:op2(),줄글:op3()},Q=[[[[.09,.07],[.9,.055],[.93,.94],[.06,.95]],.2,11],[[[.07,.05],[.92,.08],[.9,.95],[.09,.93]],.15,5],[[[.09,.07],[.9,.055],[.93,.94],[.06,.95]],.4,9],[[[.12,.1],[.88,.09],[.91,.9],[.1,.92]],.3,21]];
let last=null;await RxRead(new Image(),Q[0][0],'op',{}).catch(()=>{});const o0=RxParse.opItems;RxParse.opItems=function(l,k,t,g){last={lines:l.map(x=>({text:x.text,box:x.box,words:(x.words||[]).map(w=>({text:w.text,box:w.box}))})),grid:g||null};return o0.apply(this,arguments)};
const J=[];for(const d in D)Q.forEach((q,i)=>J.push([d,i,q]));
for(let j=${part};j<J.length;j+=2){const [d,i,q]=J[j],im=new Image(),u=photo(D[d],...q).toDataURL('image/jpeg',.9);await new Promise(r=>{im.onload=r;im.src=u});last=null;await RxRead(im,q[0],'op',{});await post('/res',Object.assign({n:d+'-'+(i+1),doc:d},last))}
}catch(e){await post('/err',{err:String(e.stack||e)})}await post('/done',{})})();`;
const got=[],go=part=>new Promise(ok=>{let p;const s=http.createServer((q,r)=>{const u=new URL(q.url,'http://x').pathname;if(q.method==='POST'){let b='';q.setEncoding('utf8').on('data',d=>b+=d).on('end',()=>{r.end('ok');if(u==='/done'){p.kill();s.close();return ok()}const o=JSON.parse(b);if(u==='/err')console.log(o.err);else got.push(o)});return}
 const f=path.join(ROOT,decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(ROOT)||/[\\/]\./.test(f.slice(ROOT.length))||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end()}
 r.setHeader('Content-Type',T[path.extname(f)]||'application/octet-stream');r.end(u==='/'?fs.readFileSync(f,'utf8').replace('</body>',()=>'<script>'+base+tail(part)+'</script></body>'):fs.readFileSync(f))});
 s.listen(0,'127.0.0.1',()=>{p=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--user-data-dir='+path.join(os.tmpdir(),'rx-op-acc'+part),`http://127.0.0.1:${s.address().port}/?demo`],{stdio:'ignore'})})});
setTimeout(()=>{console.log('시간 초과',got.length);process.exit(1)},105000);
Promise.all([go(0),go(1)]).then(()=>{got.sort((a,b)=>a.n<b.n?-1:1);const f=__dirname+'/lines.json';fs.writeFileSync(f,'[\n'+got.map(x=>JSON.stringify(x)).join(',\n')+'\n]\n');console.log(got.length+'장',fs.statSync(f).size>>10,'KB');process.exit()});
