/* 실제 약 사전으로 이름 맞추기 시험 (2026-12-02). 지어낸 ‘잘못 읽힌 이름’ → 확정/후보에 정답이 있나, 걸린 시간.
   node docs/rx-stage3/test-dict.js */
const P = require('../../js/rx-parse.js'), path = require('path');
const idx = require('../../data/index.json'), dict = require(path.join('../../data', idx.drugs)).items;
const FAM = ['혈압약 암로디핀', '치매약 아리셉트'];
const CASES = [ // [읽힌 글, 정답에 들어 있어야 할 글자]
  ['노바스크청 5mq', '노바스크'], ['아리셉트정5밀리그램', '아리셉트'], ['뮤코펙트청', '뮤코펙트'], ['시네츄라시럼', '시네츄라'],
  ['가스모틴정 5019', '가스모틴'], ['아모디핀정 Smg', '아모디핀'], ['타이레놀정 500밀리그람', '타이레놀'], ['에빅사정10mg', '에빅사'],
  ['리피토정 1Omg', '리피토'], ['크레스토정 1Omg', '크레스토'], ['다이아벡스정 500', '다이아벡스'], ['아스피린프로텍트정 100mg', '아스피린'],
];
let sure = 0, inCand = 0; const t0 = Date.now();
for (const [read, want] of CASES) {
  const t = Date.now(), m = P.matchName(read, FAM, dict, 80), ms = Date.now() - t;
  const ok = m.sure && (m.value.includes(want) || (m.prod || '').includes(want) || (want === '노바스크' && m.value.includes('암로디핀')) || (want === '아모디핀' && m.value.includes('암로디핀')));
  const c = m.cands.map(x => P.pretty(x.v)), hit = c.some(v => v.includes(want) || (want === '노바스크' && v.includes('암로디핀')));
  if (ok) sure++; else if (hit) inCand++;
  console.log(`${read.padEnd(18)} → ${m.sure ? '확정 ' + P.pretty(m.value) : '후보 ' + c.slice(0, 4).join(', ')} ${ok ? '✓' : hit ? '(후보에 있음)' : '✗'} ${ms}ms`);
}
console.log(`사전 ${dict.length}개 · 확정·맞음 ${sure}/${CASES.length} · 후보에 정답 ${inCand} · 전체 ${Date.now() - t0}ms`);
