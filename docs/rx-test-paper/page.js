/* 폰 시험용 처방전·소견서(모두 지어낸 것). 종이 그림 + 비스듬히 찍은 사진(그늘) → 앱과 같은 순서로 읽어 보기 */
(async()=>{
const post=(p,o)=>fetch(p,{method:'POST',body:JSON.stringify(o)});
try{
const load=s=>new Promise((r,j)=>{const e=document.createElement('script');e.src=s;e.onload=r;e.onerror=j;document.head.appendChild(e)});await load('/js/rx-warp.js');
const W=1654,H=2339,FN='"Malgun Gothic",sans-serif';
function sheet(){const e=document.createElement('canvas');e.width=W;e.height=H;const g=e.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle='#111';g.strokeStyle='#222';g.lineWidth=2;g.textBaseline='middle';
 const T=(t,x,y,s=28,b=0,a='left')=>{g.font=(b?'bold ':'')+s+'px '+FN;g.textAlign=a;g.fillText(t,x,y)},R=(x,y,w,h)=>g.strokeRect(x,y,w,h),L=(a,b,c,d)=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()};return{e,g,T,R,L}}
function foot(k){k.g.fillStyle='#666';k.T('앱 시험용으로 지어낸 종이예요. 실제 진료나 조제에 쓸 수 없어요.',W/2,H-70,24,0,'center')}
function info(k,rows,y0){const X=[90,330,830,1070,1564],h=66;rows.forEach((r,i)=>{const y=y0+i*h;k.R(X[0],y,X[4]-X[0],h);[1,2,3].forEach(j=>k.L(X[j],y,X[j],y+h));r.forEach((t,j)=>k.T(t,X[j]+18,y+h/2,26,j%2===0))});return y0+rows.length*h}
function rx(){const k=sheet(),{e,T,R,L}=k;T('처  방  전',W/2,130,64,1,'center');
 let y=info(k,[['교부 연월일','2026년 12월 27일','의료기관','시험내과의원'],['환자 성명','김시험','전화번호','000-0000-0000'],['질병분류기호','G30.1  I10','면허번호','제 00000 호']],220)+50;
 const X=[90,860,1000,1140,1280,1564],hh=84,h=112,rows=[['아리셉트정 5mg','도네페질염산염','1','1','28','취침 전'],['노바스크정 5mg','암로디핀베실산염','1','1','28','아침 식후'],['에빅사정 20mg','메만틴염산염','0.5','2','28','아침·저녁 식후'],['리피토정 10mg','아토르바스타틴칼슘','1','1','28','저녁 식후'],['글루코파지정 500mg','메트포르민염산염','1','2','28','아침·저녁 식후'],['가스모틴정 5mg','모사프리드시트르산염','1','3','14','매 식후 30분']];
 R(90,y,X[5]-90,hh+h*rows.length);X.slice(1,5).forEach(x=>L(x,y,x,y+hh+h*rows.length));['1회량','횟수','일수','용법'].forEach((t,i)=>T(t,(X[i+1]+X[i+2])/2,y+hh/2,26,1,'center'));T('처방 의약품의 명칭',112,y+hh/2,26,1);
 rows.forEach((r,i)=>{const t=y+hh+i*h;L(90,t,X[5],t);T(r[0],112,t+40,34);T('('+r[1]+')',112,t+82,23);[2,3,4].forEach(j=>T(r[j],(X[j-1]+X[j])/2,t+h/2,34,0,'center'));T(r[5],(X[4]+X[5])/2,t+h/2,28,0,'center')});
 y+=hh+h*rows.length+60;T('주사제 처방내역   없음',90,y);T('사용기간   교부일로부터 3일간',90,y+56);foot(k);return e}
function op(){const k=sheet(),{e,T,R,L}=k;T('소  견  서',W/2,130,64,1,'center');
 let y=info(k,[['환자 성명','김시험','생년월일','0000년 00월 00일'],['진료과','신경과','발급일','2026년 12월 27일']],220)+50;
 const sec=(t,lines,h)=>{R(90,y,1474,h);L(330,y,330,y+h);T(t,210,y+h/2,28,1,'center');lines.forEach((s,i)=>T(s,356,y+56+i*62,31));y+=h};
 sec('상병명',['F00.1  만기발병 알츠하이머병에서의 치매','I10.9  기타 및 상세불명의 원발성 고혈압'],180);
 sec('소견',['최근 기억력 저하가 있어 약물 치료를 하고 있음.','밤에 자주 깨고 낮에 졸려 하는 모습이 있음.','보행이 불안정하여 넘어지지 않도록 주의가 필요함.','혈압은 안정적으로 유지되고 있음.'],310);
 sec('향후 치료',['현재 약을 그대로 유지함.','4주 후 신경과 외래에서 다시 진료가 필요함.','3개월 후 인지 기능 검사가 필요함.'],250);
 y+=80;T('위와 같이 소견합니다.',W/2,y,30,0,'center');T('2026년 12월 27일',W/2,y+80,30,0,'center');T('시험병원   신경과   의사  이시험',W/2,y+160,30,0,'center');foot(k);return e}
function photo(doc,p,sh,seed){let s=seed;const rnd=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296,PW=2250,PH=3000,c=document.createElement('canvas');c.width=PW;c.height=PH;const g=c.getContext('2d'),w=doc.width,h=doc.height,v=RxWarp.homography(p.map(a=>[a[0]*PW,a[1]*PH]),[[0,0],[w-1,0],[w-1,h-1],[0,h-1]]),q=doc.getContext('2d').getImageData(0,0,w,h).data,id=g.createImageData(PW,PH),d=id.data;
 for(let y=0;y<PH;y++)for(let x=0;x<PW;x++){const o=(y*PW+x)*4,z=v[6]*x+v[7]*y+1,a=(v[0]*x+v[1]*y+v[2])/z,b=(v[3]*x+v[4]*y+v[5])/z,n=(rnd()-.5)*9,l=1-sh*Math.min(1,Math.max(0,(x/PW+y/PH*.35-.35)/.85));d[o+3]=255;
  if(a<0||b<0||a>=w-1||b>=h-1){const t=6*Math.sin(x/90+Math.sin(y/260)*2);d[o]=(138+t)*l+n;d[o+1]=(104+t)*l+n;d[o+2]=(74+t)*l+n;continue}
  const i=a|0,j=b|0,fx=a-i,fy=b-j,m=(j*w+i)*4,r=m+w*4,V=(q[m]*(1-fx)+q[m+4]*fx)*(1-fy)+(q[r]*(1-fx)+q[r+4]*fx)*fy;d[o]=V*l*.97+n;d[o+1]=V*l*.95+n;d[o+2]=V*l*.9+n}
 g.putImageData(id,0,0);return c}
const P=[[.09,.07],[.9,.055],[.93,.94],[.06,.95]],docs={rx:rx(),op:op()};
for(const t of ['rx','op']){const ph=photo(docs[t],P,t==='rx'?.5:.2,t==='rx'?7:11);await post('/img',{n:t+'-paper.png',d:docs[t].toDataURL('image/png')});const u=ph.toDataURL('image/jpeg',.92);await post('/img',{n:t+'-photo.jpg',d:u});
 for(const [k,src,q] of [['paper',docs[t].toDataURL('image/png'),[[0,0],[1,0],[1,1],[0,1]]],['photo',u,P]]){const im=new Image();await new Promise(r=>{im.onload=r;im.src=src});const o=await RxRead(im,q,t,{});
  await post('/res',t==='rx'?{t,k,ms:o.ms,etc:JSON.stringify(Object.assign({},o.rx,{items:0}),(a,v)=>typeof v==='string'&&v.length>300?v.slice(0,40):v).slice(0,1200),items:o.rx.items.map(i=>[i.name||i.read,i.kind,i.mg?i.mg.sel:'',i.dose,i.freq,i.days,i.usage].join(' | '))}:{t,k,ms:o.ms,op:o.op.items.map(i=>i.sec+' '+(i.code||'')+' '+i.text),visits:o.op.visits.map(v=>v.label+' '+v.date)})}}
}catch(e){await post('/res',{err:String(e.stack||e)})}await post('/done',{})})();
