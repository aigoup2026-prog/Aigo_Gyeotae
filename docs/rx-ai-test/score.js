/* 채점: node docs/rx-ai-test/score.js → 지금 앱(phone.json)과 GPT(gpt-*.json) 비교
   맞음 = 이름·함량이 정답과 똑같음 / 물음 = 확정하지 않고 사람에게 물음 / 조용히 틀림 = 틀렸는데 표시 없음(가장 위험) / 빠짐 */
const fs = require('fs'), path = require('path'), P = require('../../js/rx-parse.js'), OUT = path.join(__dirname, 'out');
const D = require('../../data/' + require('../../data/index.json').drugs).items;
const key = s => P.pretty(String(s || '')).replace(/\([^)]*\)/g, '').replace(/밀리그램|밀리그람/g, 'mg').replace(/\s/g, '').toLowerCase();
const dict = new Set(D.map(x => key(x[0])));
const truth = JSON.parse(fs.readFileSync(path.join(OUT, 'phone.json'), 'utf8')).filter(x => x.rows);
const num = v => parseFloat(String(v == null ? '' : v).replace(/[^0-9.]/g, '')), pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '-';
const zero = () => ({ n: 0, ok: 0, ask: 0, cand: 0, bad: 0, miss: 0, extra: 0, num: 0, numN: 0, numBad: 0 });

function score(name, byId) {
  const all = zero(), grp = {}, ex = [];
  for (const c of truth) {
    const items = byId.get(c.id); if (!items) continue;
    const pairs = [], used = new Set(), m = {};
    c.rows.forEach((r, i) => items.forEach((x, j) => pairs.push([P.dJ(x.name || x.read, r.name) + Math.abs(i - j) * 0.01, i, j])));
    pairs.sort((a, b) => a[0] - b[0]);
    for (const [d, i, j] of pairs) if (d < 0.5 && !(i in m) && !used.has(j)) { m[i] = j; used.add(j); }
    const G = [all, grp[c.lay] = grp[c.lay] || zero(), grp[c.st] = grp[c.st] || zero()], add = k => G.forEach(g => g[k]++);
    c.rows.forEach((r, i) => {
      add('n'); const x = items[m[i]];
      if (!x) { add('miss'); return; }
      if (x.name == null) { add('ask'); if ([...(x.cands || []), ...(x.mg || [])].some(v => key(v) === key(r.name))) all.cand++; }
      else if (key(x.name) === key(r.name)) add('ok');
      else if (name !== '지금 앱' && !dict.has(key(x.name))) add('ask');   /* 사전에 없는 이름은 앱이 노랗게 물어요 */
      else { add('bad'); ex.push(`${c.id}번 ${r.name} → ${x.name}`); }
      for (const k of ['dose', 'freq', 'days']) { all.numN++; if (num(x[k]) === num(r[k])) all.num++; else if (x[k] != null && String(x[k]).trim() !== '') all.numBad++; }
    });
    all.extra += items.filter((x, j) => !used.has(j) && x.name).length;
  }
  console.log(`\n[${name}] 약 ${all.n}줄: 맞음 ${all.ok}(${pct(all.ok, all.n)}) · 물음 ${all.ask}(후보에 정답 ${all.cand}) · 조용히 틀림 ${all.bad} · 빠짐 ${all.miss}(${pct(all.miss, all.n)}) · 없는 약 ${all.extra} · 찾은 줄의 숫자 맞음 ${pct(all.num, all.numN)}(틀린 값 ${all.numBad}/${all.numN})`);
  console.log('  ' + Object.entries(grp).map(([k, g]) => `${k}: 맞음 ${pct(g.ok, g.n)}, 빠짐 ${pct(g.miss, g.n)}`).join(' | '));
  if (ex.length) console.log('  조용히 틀린 것: ' + ex.slice(0, 14).join(' / '));
}

/* ?demo 카드의 별명(혈압약 암로디핀·치매약 아리셉트)과 맞춰진 줄은 읽은 글로 다시 맞춰 채점해요 */
const undemo = x => { if (!/^(혈압약|치매약) /.test(x.name || '')) return x; const m = P.matchName(x.read, [], D, 95); return Object.assign({}, x, { name: m.sure ? P.pretty(m.value) : null, cands: (m.cands || []).map(c => P.pretty(c.v)) }); };
score('지금 앱', new Map(truth.map(x => [x.id, x.items.map(undemo)])));
const t = truth.map(x => x.ms).sort((a, b) => a - b); console.log(`  시간(PC, 4장 동시) 가운데 ${t[t.length >> 1]}ms, 최대 ${t[t.length - 1]}ms`);
/* 설계 §3-3 합치기: AI 줄을 폰 줄·약 사전과 견줘 노란 칸을 정하고, 통과 기준(§9)과 비교해요 */
const PHONE = new Map(truth.map(x => [x.id, x.items.map(undemo)])), baseMiss = truth.reduce((a, c) => { const P0 = PHONE.get(c.id); return a + c.rows.filter(r => !P0.some(x => x.name && key(x.name) === key(r.name))).length; }, 0);
function merge(done) {
  let n = 0, sureOk = 0, badPlain = 0, yOk = 0, right = 0, fix = 0, alone = 0, yB = 0, badB = 0, str = 0, strN = 0; const digits = s => (key(s).match(/[\d.\/]+(?=mg|mcg|g)/g) || []).pop() || '';
  for (const c of truth) {
    const g = done.find(x => x.id === c.id); if (!g) continue; const ph = PHONE.get(c.id), used = new Set();
    for (const a of g.rows) {
      const nm = P.pretty(a.name || ''), t = c.rows.map((r, i) => [P.dJ(nm, r.name), i, r]).filter(x => !used.has(x[1])).sort((x, y) => x[0] - y[0])[0], hit = t && t[0] < 0.5 ? t[2] : null; if (hit) used.add(t[1]);
      const near = ph.map(x => [P.dJ(x.name || x.read || '', nm), x]).sort((x, y) => x[0] - y[0])[0], p = near && near[0] < 0.4 ? near[1] : null;
      const same = p && (p.name ? key(p.name) === key(nm) : [...(p.cands || []), ...(p.mg || [])].some(v => key(v) === key(nm)));
      const yellow = a.unclear || !a.name || !dict.has(key(nm)) || (p && !same) || !p, yellowB = a.unclear || !a.name || !dict.has(key(nm)) || (p && !same), ok = !!hit && key(nm) === key(hit.name);
      n++; if (!p) alone++; if (ok && yellowB) yB++; if (!ok && !yellowB) badB++; if (hit) { strN++; if (digits(nm) === digits(hit.name)) str++; }
      if (ok) { right++; if (yellow) yOk++; else sureOk++; if (!ph.some(x => x.name && key(x.name) === key(hit.name))) fix++; } else if (!yellow) badPlain++;
    }
  }
  const line = (ok, s) => console.log('    ' + (ok ? '통과 ' : '미달 ') + s);
  console.log('  앱에 붙였을 때(폰 읽기와 합침):');
  line(fix >= baseMiss / 2, `지금 앱이 바로 못 맞힌 ${baseMiss}줄 중 ${fix}줄을 맞게 읽음 (기준 절반)`);
  line(str / strN >= 0.98, `함량 맞음 ${pct(str, strN)} (기준 98%)`); line(badPlain === 0, `틀렸는데 노란 표시 없음 ${badPlain}줄 (기준 0)`);
  line(yOk / right <= 0.15, `맞는데 괜히 노란 줄 ${yOk}/${right} = ${pct(yOk, right)} (기준 15%)`);
  console.log(`    규칙 나: 폰이 못 찾은 줄(${alone}줄)은 노랗게 하지 않고 '처음 보는 약' 표시만 → 괜히 노란 줄 ${pct(yB, right)}, 표시 없이 틀림 ${badB}줄`);
}
const RE = process.argv[2] === 'mock' ? /^mock-.*\.json$/ : /^gpt-.*\.json$/;
for (const f of fs.readdirSync(OUT).filter(x => RE.test(x))) {
  const j = JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')), done = j.res.filter(x => x.rows);
  score(j.model, new Map(done.map(x => [x.id, x.rows.map(r => ({ read: r.name || '', name: r.unclear || !r.name ? null : P.pretty(r.name), dose: r.dose, freq: r.freq, days: r.days }))])));
  merge(done);
  const ms = done.map(x => x.ms).sort((a, b) => a - b), cost = j.res.reduce((a, x) => a + (x.cost || 0), 0);
  console.log(`  ${done.length}장 · 실패 ${j.res.length - done.length} · 비용 $${cost.toFixed(3)}(한 장 $${(cost / (done.length || 1)).toFixed(4)}) · 시간 가운데 ${ms[ms.length >> 1]}ms, 최대 ${ms[ms.length - 1]}ms`);
}
