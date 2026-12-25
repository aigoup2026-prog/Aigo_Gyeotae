/* 약 이름 맞추기 시험(진짜 사전): node docs/rx-dose/test-names.js [rx-parse.js 경로]
   ① 정해 둔 보기 ② 이름이 겹치는 다른 제품을 '있던 약'으로 보나 ③ 사전에 있는 약을 똑바로 읽었을 때 함량이 바뀌나 — 4개로 나눠 함께 돌려요 */
const path=require('path'),{fork}=require('child_process'),file=path.resolve(process.argv[2]||path.join(__dirname,'../../js/rx-parse.js'));
const P=require(file),idx=require('../../data/index.json'),dict=require(path.join('../../data',idx.drugs)).items;
const num=s=>(String(s).replace(/\([^)]*\)/g,'').match(/\d[\d.\/]*(?=\s*(?:mg|mcg|g)(?![a-z]))/gi)||[]).pop()||'';
const key=s=>P.pretty(s).replace(/\s*\d[\d.\/]*\s*(mg|mcg|g|ml|그램|밀리리터|단위|%).*$/i,'').replace(/\s/g,'').replace(/(정|캡슐)$/,'');
if(process.argv[3]){
  const k=+process.argv[3]-1,keys=new Map();for(const x of dict){const b=key(x[0]);if(b.length>=2&&!keys.has(b))keys.set(b,P.pretty(x[0]));}
  let pn=0,pb=0,ex=[],sn=0,sb=0,sx=[],same=0,sm=0,t0=Date.now(),ms=0;
  /* ② 앞부분이 겹치는 다른 제품 두 개: 카드 = 짧은 것, 처방전 = 긴 것, 그리고 거꾸로 */
  let i=0;for(const [b,full] of keys){for(let n=b.length-1;n>=2;n--){const o=keys.get(b.slice(0,n));if(!o)continue;if(i++%16===k){for(const [f,r] of [[o,full],[full,o]]){pn++;const m=P.matchName(r,[f],dict,95);if(m.sure&&m.existing){pb++;if(ex.length<(process.env.ALL?999:3))ex.push(f+' ↔ '+r);}}}break;}}
  /* ③ 똑바로 읽은 이름 → 확정된 이름의 함량이 같은가 / 카드에 같은 약이 있으면 있던 약인가 */
  dict.forEach((x,j)=>{if(j%48!==k)return;const r=P.pretty(x[0]);if(!num(r)||r.length<4)return;sn++;const t=Date.now(),m=P.matchName(r,[],dict,95);ms=Math.max(ms,Date.now()-t);if(m.sure){sm++;if(num(P.pretty(m.value))!==num(r)){sb++;if(sx.length<3)sx.push(r+' → '+P.pretty(m.value));}}
    const e=P.matchName(r,[r],dict,95);if(e.sure&&e.existing)same++;});
  /* ④ 사전에 없는 소수점 함량(함량 없이 이름만 있는 약) */
  let gn=0,gb=0,gx=[];dict.forEach((x,j)=>{if(j%480!==k||/\d/.test(x[0]))return;const r=P.pretty(x[0])+' 2.5mg';gn++;const m=P.matchName(r,[],dict,95);if(m.sure&&num(P.pretty(m.value))!=='2.5'){gb++;if(gx.length<2)gx.push(r+' → '+P.pretty(m.value));}});
  process.send({pn,pb,ex,sn,sb,sx,sm,same,gn,gb,gx,ms});process.disconnect();
}else{
  const C=[ // 카드, 읽은 글, 바라는 것(있던=있던 약, 새=새 약, 물음)
  ['코자정 50mg','코자플러스정 50/12.5mg','새|물음'],['코자플러스정 50/12.5mg','코자정 50mg','새|물음'],['혈압약 코자','코자플러스정','물음'],['혈압약 코자','코자정 50mg','있던|물음'],['코자정 50mg','코자정 100mg','있던'],
  ['혈압약 암로디핀','엑스포지정 5/80mg','물음'],['혈압약 암로디핀','노바스크정 5mg','있던'],['혈압약(노바스크)','노바스크정 5mg','있던'],['혈압약노바스크','노바스크정 5mg','있던'],['노바스크','노바스크성 5mg','있던'],['노바스크성 5mg','노바스크정 5mg','있던|물음'],['노바스크정5밀리그램','노바스크정 5mg','있던'],
  ['치매약 아리셉트','아리셉트정 5mg','있던'],['치매약 아리셉트','아리셉트에비스정 5mg','물음'],['아리셉트정 5mg','아리셉트에비스정 5mg','새|물음'],['글루코파지정 500mg','글루코파지엑스알서방정 500mg','새|물음'],['아스피린','아스피린프로텍트정 100mg','물음'],['아스피린프로텍트정 100mg','아스피린프로텍트정 100mg','있던'],
  ['아토르바스타틴','리피토정 10mg','있던'],['자누비아정 100mg','자누메트정 50/500mg','새'],['당뇨약','다이아벡스정 500mg','새'],['타이레놀정 500mg','타이레놀8시간이알서방정 650mg','새|물음'],['타세놀 8시간이알서방정','타세놀정 500mg','새|물음'],['와파린정 2.5mg','와파린정 2.5mg','있던'],['와파린정 5mg','와파린정 2.5mg','있던']];
  let bad=0;for(const [f,r,w] of C){const m=P.matchName(r,[f],dict,95),g=m.sure?(m.existing?'있던':'새'):'물음',ok=w.split('|').includes(g)&&(g!=='물음'||m.cands.some(c=>c.v===f));if(!ok)bad++;console.log(`${ok?'통과':'실패'} 카드 ${f} · 처방전 ${r} → ${g} ${g==='물음'?m.cands.map(c=>P.pretty(c.v)).join(' / '):P.pretty(m.value)}`);}
  console.log(`보기 ${C.length-bad}/${C.length}`);
  Promise.all([1,2,3,4].map(k=>new Promise(r=>fork(__filename,[file,k]).on('message',r)))).then(a=>{const s=k=>a.reduce((x,y)=>x+y[k],0),l=k=>a.flatMap(x=>x[k]).slice(0,process.env.ALL?999:6).join(', ');
    console.log(`② 이름이 겹치는 다른 제품을 있던 약으로 봄 ${s('pb')}/${s('pn')}  ${l('ex')}`);console.log(`③ 확정했는데 함량이 다름 ${s('sb')}/${s('sn')} (확정 ${s('sm')})  ${l('sx')}`);console.log(`   카드에 같은 약 → 있던 약 ${s('same')}/${s('sn')} · 가장 느린 것 ${Math.max(...a.map(x=>x.ms))}ms`);console.log(`④ 이름만 있는 약 + 2.5mg 이 다른 함량으로 ${s('gb')}/${s('gn')}  ${l('gx')}`);});
}
