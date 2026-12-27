/* 곁에 — 처방전·소견서: 읽은 글 해석 (rx-design.md §3, 규칙 기반 · 외부 호출 없음)
   - 처방전: 약 표의 줄 → 이름·1회량·하루 횟수·일수·용법, 교부일
   - 약 이름 맞추기: 자모 단위 편집거리로 ① 이 가족 돌봄 카드 약 → ② 약 이름 사전
   - 소견서: KCD 코드·진료과·'N주 후/N일 후/N개월 후' + 발급일 → 다음 진료
   환자 이름·주민번호·의료기관 줄은 담지 않아요(약 줄 모양만 골라 씀). 순수 함수라 Node 에서도 시험 가능. */
(function (root) {
  'use strict';
  /* ── 자모 풀기 ── */
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
  function jamo(s) {
    let o = '';
    for (const ch of s) {
      const c = ch.charCodeAt(0) - 0xAC00;
      if (c >= 0 && c < 11172) { o += CHO[(c / 588) | 0] + JUNG[((c % 588) / 28) | 0]; const j = c % 28; if (j) o += JONG[j]; }
      else o += ch;
    }
    return o;
  }
  /* 비교용으로 다듬기: 공백·괄호 속·제형 꼬리 정리, 밀리그램→mg */
  /* 제형 뒤 용량의 'mg'가 숫자로 읽힌 것 되돌리기: 노바스크정 559→5mg, 에빅사정 10009→10mg, 509→5mg, 5079→5mg */
  const MGFIX = /(정|캡슐|서방정)\s*(\d+?)\s*(0{0,2}9|59|0?79|0?19|609|m9|mq|rng)$/;
  const mgfix = (s) => String(s || '').replace(/(정|캡슐)\s*S\s*mg/g, '$1 5mg').replace(MGFIX, (m, f, n) => f + n + 'mg');
  function norm(s) {
    return mgfix(String(s || '').trim()).toLowerCase().replace(/(\d)o/g, '$10').replace(/(\d)\s*(0?79|019|m9|rng|mq)(?![0-9])/g, '$1mg').replace(/\([^)]*\)/g, '').replace(/밀리그람|밀리그램|미리그람/g, 'mg').replace(/마이크로그램/g, 'mcg')
      .replace(/[\s·.,_\-]/g, '').replace(/m[gq9]$/, 'mg');
  }
  /* 제품 기본 이름(제형·용량 앞까지): '노바스크정5mg' → '노바스크' */
  function base(s) { const n = norm(s); const m = n.match(/^(.+?)(정|캡슐|연질캡슐|서방정|필름코팅정|시럽|산|액|주|패취|패치)?\d/); return (m ? m[1] : n).replace(/(정|캡슐)$/, ''); }
  function lev(a, b, max) {
    const n = a.length, m = b.length; if (Math.abs(n - m) > max) return max + 1;
    let prev = new Array(m + 1), cur = new Array(m + 1); for (let j = 0; j <= m; j++) prev[j] = j;
    for (let i = 1; i <= n; i++) {
      cur[0] = i; let best = cur[0];
      for (let j = 1; j <= m; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (cur[j] < best) best = cur[j]; }
      if (best > max) return max + 1; [prev, cur] = [cur, prev];
    }
    return prev[m];
  }
  /* 0(같음)~1(다름) */
  function dJ(a, b) { const A = jamo(norm(a)), B = jamo(norm(b)), L = Math.max(A.length, B.length) || 1, mx = Math.ceil(L * 0.5); const d = lev(A, B, mx); return Math.min(1, d / L); }

  /* 큰 사전 찾기 묶음: 첫 글자(정규화 뒤)별, 첫 자모별. 한 번 만들어 사전에 붙여 둬요 */
  function dictIndex(dict) {
    if (!dict || dict.length < 2000) return null;
    if (dict._idx) return dict._idx;
    const m = new Map(), byJ = new Map();
    for (const it of dict) { const n = norm(it[0]); if (!n) continue; const c = n[0], j = jamo(c)[0];
      if (!m.has(c)) m.set(c, []); m.get(c).push(it); if (!byJ.has(j)) byJ.set(j, []); byJ.get(j).push(it); }
    m.byJ = byJ; Object.defineProperty(dict, '_idx', { value: m, enumerable: false }); return m;
  }
  /* 제품 이름만(함량·제형 ‘정·캡슐’ 떼고). 이름 속 숫자(타이레놀8시간…)와 ‘플러스·에비스·엑스알’은 남겨요 — 다른 약이니까 */
  function pkey(s) {
    return mgfix(String(s || '')).replace(/\([^)]*\)/g, '').replace(/밀리그람|밀리그램|미리그람|㎎/g, 'mg').replace(/마이크로그램|㎍/g, 'mcg')
      .replace(/\s*\d[\d.,\/]*\s*(mg|mcg|ml|g|그램|밀리리터|단위|%|퍼센트).*$/i, '').replace(/[\s·.,_\-]/g, '').replace(/([가-힣])\d[\d.\/]*$/, '$1').toLowerCase().replace(/(필름코팅정|연질캡슐|경질캡슐|캡슐|정)$/, '');
  }
  /* 돌봄 카드에 적힌 글에서 약 이름일 수 있는 것들: 전체, 낱말마다(괄호 안도), ‘혈압약노바스크’의 뒤쪽 */
  function famKeys(f) {
    const out = [pkey(f)]; for (const w of String(f).replace(/\s+(?=\d+시간)/g, '').split(/[\s()·,]+/)) { const k = pkey(w); if (k) out.push(k, k.replace(/^[가-힣]{1,4}약(?=[가-힣]{2})/, '')); }
    return [...new Set(out)].filter(k => k.length >= 2 && !/^\d/.test(k) && !/약$/.test(k));
  }
  /* 카드 글과 제품 이름의 관계 (12-25): 'same' 같은 제품 · 'near' 한쪽 이름이 다른 쪽 앞부분(코자 ↔ 코자플러스 = 다른 약일 수 있음) · ''
     예전엔 이름이 들어 있기만 하면 같은 약으로 봐서, 새 약이 카드에 안 들어갔어요 */
  function relName(fam, prod) {
    const k = pkey(prod); if (k.length < 2) return ''; const ks = famKeys(fam);
    return ks.includes(k) ? 'same' : ks.some(x => k.startsWith(x) || x.startsWith(k)) ? 'near' : '';
  }
  const isCombo = (s) => /\d\s*(mg)?\s*\/\s*\d/i.test(String(s || ''));
  /* 가족이 성분 이름으로 적은 것(‘혈압약 암로디핀’)까지. 성분이 둘 이상인 약(5/80mg)은 사전에 첫 성분만 있어서 같은 약이라고 하지 않아요 */
  function relMed(fam, d) {
    const r = relName(fam, d.v); if (r) return r;
    const fn = norm(fam), ig = norm(d.ingr || ''), words = String(fam).split(/[\s()]+/).map(norm).filter(w => w.length >= 3);
    return ig.length >= 3 && (fn.includes(ig) || words.some(w => ig.startsWith(w) || ig.includes(w))) ? (isCombo(d.v) ? 'near' : 'same') : '';
  }
  /* 고른 이름으로 견주기: 사전에서 성분을 찾아 relMed 로(‘혈압약 암로디핀’ ↔ ‘엑스포지정 5/80mg’) */
  function relOf(fam, name, dict) {
    const k = pkey(name), idx = dictIndex(dict), hit = k.length >= 2 && ((idx && idx.get(k[0])) || dict || []).find(it => pkey(it[0]) === k);
    return relMed(fam, { v: name, ingr: hit ? hit[1] : '' });
  }
  /* 카드 글이 사전에 있는 제품 이름 그대로인가(‘코자정 50mg’ 은 별명이 아니라 정확한 제품) */
  function isProduct(f, dict) { const k = pkey(f), idx = dictIndex(dict); return /정|캡슐|시럽|주/.test(f) && k.length >= 2 && ((idx && idx.get(k[0])) || dict || []).some(it => pkey(it[0]) === k); }
  /* 이름 끝 함량(소수점 그대로): 읽은 함량과 고른 약의 함량이 다르면 확정하지 않으려고 */
  const strNum = (s) => { const m = pretty(s).match(/(\d[\d.\/]*)\s*(mg|mcg|ml|g)$/i); return m ? m[1] + m[2].toLowerCase() : ''; };
  /**
   * 약 이름 맞추기. family: 돌봄 카드 약 이름 [..], dict: [[표시 이름, 성분]..]
   * → { sure, value, existing, cands:[{v, prod, note, d}] }
   */
  /* 함량 뒤 ‘mg’가 숫자로 읽힌 것(‘500mg’→‘500078’, ‘5mg’→‘5018’·‘508’)을 사전으로 확인하고 되돌려요.
     끝자리가 mg 모양(0·01·07 + 8·9)이면 떼어 보고, 이름이 비슷한 사전 약에 그 함량이 실제로 있을 때만 고쳐요(없는 함량은 안 만듦) */
  const MGTAIL = /^0{0,2}[017]?[89]$/;
  function mgByDict(read, dict) {
    const s = String(read || '').trim(), m = s.match(/^(.*?[가-힣](?:정|캡슐))\s*([0-9OoIl]{2,8})$/) || s.match(/^(.*?[가-힣]{2,})\s+([0-9OoIl]{2,8})$/);   /* ‘정’이 빠진 ‘노바스크 5018’도 */
    if (!m || !dict || !dict.length) return s;
    const name = m[1], dg = m[2].replace(/[Oo]/g, '0').replace(/[Il]/g, '1');
    if (!/[89]$/.test(dg)) return s;
    const nc = /(정|캡슐)$/.test(name) ? name : name + '정';   /* 사전 이름과 견줄 때는 ‘정’을 붙여서 */
    const idx = dictIndex(dict), n0 = norm(name), pool = (idx && idx.get(n0[0])) || dict, near = [];
    for (const it of pool) {
      const p = pretty(it[0]), sm = p.match(STR); if (!sm) continue;
      const st = p.replace(STR, '').trim(); if (Math.abs(st.length - nc.length) > 3) continue;
      const d = dJ(nc, st); if (d <= 0.3) near.push([d, sm[1]]);
    }
    /* 이름이 가장 가까운 약의 함량만 봐요(비슷한 다른 약의 함량으로 잘못 자르지 않게: ‘리피토 2009’ → 20mg, 200mg 아님) */
    const dmin = Math.min(...near.map(x => x[0])), have = new Set(near.filter(x => x[0] <= dmin + 0.05).map(x => x[1]));
    if (have.has(dg)) return s;   /* 그대로 맞는 함량이면 손대지 않아요 */
    for (let k = 1; k <= 4 && k < dg.length; k++) {
      const tail = dg.slice(-k), num = dg.slice(0, -k);
      if (MGTAIL.test(tail) && !/^0\d/.test(num) && have.has(num)) return name + ' ' + num + 'mg';
    }
    return s;
  }
  function matchName(read, family, dict, conf) {
    read = mgByDict(read, dict);
    const r = norm(read); if (r.length < 2) return { sure: false, value: '', existing: false, cands: [] };
    const rb = base(read);
    /* ① 돌봄 카드 약: 기본 이름이 들어 있거나(‘치매약 아리셉트’ ⊃ ‘아리셉트’) 아주 가까우면 */
    const fam = (family || []).map(f => { let d = dJ(read, f);
      const rel = relName(f, read);
      if (rel === 'same') d = Math.min(d, 0.05); else if (rel === 'near') d = Math.max(d, 0.2);
      else if (rb.length >= 3) { const parts = String(f).split(/\s+/).filter(p => p.length >= 2); for (const p of parts) d = Math.min(d, dJ(rb, p) + 0.05); }
      return { v: f, d, note: '카드에 있던 약', fam: true }; }).sort((a, b) => a.d - b.d);
    /* ② 사전 */
    const rj = jamo(r), L = rj.length; let top = [];
    const scan = (list) => {
      for (const it of list) {
        const nm = it[0], nj = it._j || (it._j = jamo(norm(nm)));
        if (Math.abs(nj.length - L) > Math.max(4, L * 0.4)) continue;
        const mx = Math.ceil(Math.max(L, nj.length) * 0.45), d0 = lev(rj, nj, mx); if (d0 > mx) continue;
        const d = d0 / Math.max(L, nj.length);
        if (top.length < 6 || d < top[top.length - 1].d) { if (!top.some(t => t.v === nm)) { top.push({ v: nm, prod: nm, d, ingr: it[1] || '' }); top.sort((a, b) => a.d - b.d); if (top.length > 6) top.pop(); } }
      }
    };
    /* 사전이 크면(실제 사전 4만여 개) 첫 글자 묶음부터 찾고, 가까운 게 없을 때만 전체를 봐요(폰 속도) */
    const idx = dictIndex(dict);
    if (idx) { const k0 = r[0]; scan(idx.get(k0) || []); if (!top.length || top[0].d > 0.2) { const k1 = idx.byJ.get(jamo(k0)[0]); if (k1) scan(k1); } if (!top.length || top[0].d > 0.3) scan(dict); }
    else scan(dict || []);
    /* 사전에 용량 없이 이름만 있는 약(‘에빅사정’ — 10mg 이 기본, 20mg 은 따로)은 기본 이름이 똑같으면 확정하고 읽은 용량을 붙여요
       (그대로 두면 ‘에빅사정 20mg’처럼 용량만 다른 약이 가장 가까워 보여요) */
    {
      const rb = base(read), rs = strNum(read);   /* norm 은 소수점을 지워서 ‘2.5mg’가 ‘25mg’로 붙었어요(12-25) */
      if (rb.length >= 2 && !top.some(t => t.d === 0)) {
        const pool = (idx && idx.get(r[0])) || dict || [];
        const rk = pkey(read), gen = pool.find(it => (!/\d/.test(norm(it[0])) && base(it[0]) === rb && norm(it[0]).replace(/(정|캡슐|시럽|액|산)$/, '') === rb) || (rk.length >= 2 && !strNum(it[0]) && pkey(it[0]) === rk));
        if (gen) { const nm = pretty(gen[0]) + (rs ? ' ' + rs : ''); top = [{ v: nm, prod: nm, d: 0.02, ingr: gen[1] || '' }].concat(top.filter(t => pkey(t.v) !== rk)); }
      }
    }
    const f0 = fam[0], d0 = top[0], d1 = top[1];
    /* 확정 규칙: 가족 약과 거의 같음, 또는 사전 1등이 충분히 가깝고 2등과 차이가 남 */
    /* 사전에 더 가까운 다른 제품이 있고 카드에 적힌 것도 정확한 제품이면, 비슷해 보여도 다른 약이에요 */
    const other = f0 && d0 && d0.d < f0.d && !relMed(f0.v, d0) && isProduct(f0.v, dict);
    if (f0 && f0.d <= 0.12 && !other) { const prod = d0 && d0.d <= 0.2 ? d0.v : read; return { sure: true, value: f0.v, prod, existing: true, cands: [] }; }
    /* 글자 읽기 확신이 낮은 줄은 사전과 완전히 같을 때만 확정 */
    const lim = conf != null && conf < 60 ? 0 : 0.1;
    const s0 = strNum(read), s1 = d0 ? strNum(d0.v) : '', sameStr = !s0 || !s1 || s0 === s1, rels = d0 ? (family || []).map(f => [f, relMed(f, d0)]) : [];
    /* 이름 바로 뒤 함량 숫자가 깨졌는데(‘에빅사정 2082’) 사전에 함량이 따로 있는 약이면 함량 없는 이름으로 확정하지 않고 물어요(12-27) */
    const brk = !!d0 && !s0 && !s1 && /^[^\d]*[가-힣a-z)]\s*\d{2,}(?![\d.\/])/i.test(String(read)) ? ((idx && idx.get(r[0])) || dict || []).filter(it => strNum(it[0]) && base(it[0]) === base(d0.v)) : [];
    if (brk.length) for (const it of brk.slice(0, 3)) if (!top.some(t => t.v === it[0])) top.splice(1, 0, { v: it[0], prod: it[0], d: d0.d + 0.01, ingr: it[1] || '' });
    const fx = (rels.find(x => x[1] === 'same') || [])[0], near = (rels.find(x => x[1] === 'near') || [])[0];
    if (d0 && !brk.length && d0.d <= lim && (!d1 || d1.d - d0.d >= 0.06) && (fx || (sameStr && (!near || isProduct(near, dict))))) {
      /* 사전으로 확정된 이름이 가족 약과 같은 약이면 있던 약 (제품 이름 또는 성분 이름이 가족이 적은 이름에 들어 있음) */
      return { sure: true, value: fx || d0.v, prod: d0.v, existing: !!fx, cands: [] };
    }
    const cands = [];
    /* 사전 1등의 성분이 가족이 적은 이름에 들어 있으면 그 약을 맨 위 후보로 */
    if (fx) cands.push({ v: fx, prod: d0.v, note: '카드에 있던 약', d: d0.d });
    /* 이름이 겹치기만 한 약은 처방전에서 읽은 약을 먼저, 카드 약은 그다음 */
    else if (near) { cands.push({ v: d0.v, prod: d0.v, note: '약 이름 사전', d: d0.d }, { v: near, prod: d0.v, note: '카드에 있던 약', d: d0.d }); }
    else if (f0 && f0.d <= 0.45) cands.push({ v: f0.v, prod: d0 ? d0.v : '', note: '카드에 있던 약', d: f0.d });
    /* 후보는 최대 4개(큰 줄 1 + 칩 3). 너무 안 비슷한 이름(0.4 넘음)은 엉뚱한 약을 고르지 않게 빼요 */
    for (const t of top) { if (cands.length >= 4) break; if (t.d > 0.4) continue; if (!cands.some(c => norm(c.v) === norm(t.v))) cands.push({ v: t.v, prod: t.v, note: '약 이름 사전', d: t.d }); }
    return { sure: false, value: '', existing: false, cands, near: !fx && !!near && d0.d <= lim };
  }

  /* ── 숫자 줄 다듬기: 글자 읽기에서 흔한 혼동(O→0, l/I/|→1) ── */
  const fixNum = (t) => t.replace(/[Oo○]/g, '0').replace(/[lI|!]/g, '1').replace(/[,]/g, '.');
  const NUMTOK = /^(\d+(?:\.\d+)?|\d\/\d)$/;
  const SKIP = /성명|주민|등록번호|의료기관|요양기관|전화|팩스|면허|교부|발행|처방의|서명|날인|조제|약국|보험|사용기간|합계|총|번호/;
  /* 한 글자씩 띄어 읽힌 한글(‘리 피 토 정’)을 붙여요 */
  function collapse(s) {
    const out = []; for (const t of String(s || '').split(/\s+/).filter(Boolean)) { const prev = out[out.length - 1]; if (prev != null && /^[가-힣]$/.test(t) && /[가-힣]$/.test(prev) && (prev.length === 1 || /^[가-힣]$/.test(prev.slice(-1)))) out[out.length - 1] = prev + t; else out.push(t); }
    return out.join(' ');
  }
  /* 문장(낱말 많음·쌍점)은 약 이름 한 개가 아니에요 → 그 안의 약 이름은 칩으로 */
  const nameLike = (s) => { const c = collapse(s); return c.split(/\s+/).length <= 4 && !/[:：]/.test(c) && c.length <= 30; };
  /* 글 속에서 약 이름 조각 찾기: ‘…정 10mg’, ‘…캡슐 20mg’ */
  function drugSegs(text) {
    const c = collapse(text), out = [], re = /[가-힣]{2,15}(?:서방정|정|캡슐|시럽)\s?\d+(?:\.\d+)?(?:\/\d+)?\s?(?:mg|mcg|[0-9a-z]{1,4})?/gi; let m;
    while ((m = re.exec(c))) out.push(mgfix(m[0].trim()));
    return out;
  }
  /* 약 이름처럼 생겼나(제형·용량 낱말) */
  const FORM = /(정|캡슐|서방|시럽|현탁|연고|패취|패치|밀리그|마이크로그)|\d\s*(mg|mcg|m9|rng|mq|0?79)\b/i;
  function partialRow(tok) {
    let t = tok.slice(); if (t.length && /^\d{6,}$/.test(fixNum(t[0]))) t = t.slice(1);
    /* 끝의 숫자 칸만(1~3자리·180 이하) — '5079'(5mg 잘못 읽음) 같은 이름 쪽 숫자는 떼지 않아요 */
    const isCell = (x) => /^\d{1,3}(?:\.\d+)?$/.test(x) && +x <= 180;
    const nums = []; while (t.length && isCell(fixNum(t[t.length - 1])) && nums.length < 3) nums.unshift(fixNum(t.pop()));
    const read = t.join(' ').replace(/^[^가-힣a-zA-Z]+/, '').replace(/^[A-Za-z]{1,2}[ ]+(?=[가-힣])/, '').trim();
    if (!/[가-힣]{2,}/.test(read) || !FORM.test(read) || read.length > 40 || !nameLike(read)) return null;
    /* 남은 숫자는 오른쪽 칸부터: 일수 → 하루 → 1회 (일수 두 자리가 가장 잘 남아요) */
    const slot = { dose: '', freq: '', days: '' }, keys = ['dose', 'freq', 'days'].slice(3 - nums.length);
    nums.forEach((n, i) => { slot[keys[i]] = n; });
    return Object.assign({ read, usage: '' }, slot);
  }
  function dateIn(text) {
    const m = String(text).match(/(20\d{2})\s*[년.\-\/]\s*(\d{1,2})\s*[월.\-\/]\s*(\d{1,2})/);
    if (!m) return null; const y = +m[1], mo = +m[2], d = +m[3]; if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  /**
   * 처방전 글 → { issued, rows:[{read, dose, freq, days, usage, conf, line}] }
   * lines: [{text, conf}] (글자 읽기 결과 줄) 또는 문자열 배열
   */
  /* ① 이름표-숫자 읽기 (12-02): ‘1회 투여량: 1  1일 투여횟수: 3  투약일수: 3’, 약봉투식 ‘1회 1정 1일 3회 3일분’ */
  /* 숫자: 숫자로 시작(뒤에 O·l 이 섞여도 됨), 또는 홀로 선 l·I·|(=1). ‘FOS’의 O 같은 글자 속 O 는 숫자로 안 봐요 */
  const NV = '(\\d\\s*/\\s*\\d|[0-9][0-9lIOo]*(?:[.,][0-9]+)?|[lI|](?=\\s|$))';
  /* 이름표 글자가 잘못 읽혀도(투여량→FOS·SOS, 횟수→뒷수) 이름표와 숫자 사이 숫자 아닌 글자 8자까지는 건너뛰어요 */
  const LAB = {
    dose: new RegExp('(?:^|[^0-9])[1lI|]\\s*회[^0-9\\n]{0,8}?' + NV + '\\s*(정|캡슐|캅셀|포|매|알|ml|mL|ML|mi|m1|rnl|㎖|cc|CC|g|T|C)?'),
    freq: new RegExp('(?:^|[^0-9])[1lI|]\\s*일(?!\\s*분)[^0-9\\n]{0,8}?' + NV + '\\s*(?:회|번)?(?!\\s*일)'),
    days: new RegExp('(?:총\\s*)?투\\s*[여약]\\s*일\\s*수[^0-9\\n]{0,4}?' + NV + '|' + NV + '\\s*일\\s*분')
  };
  function labelVals(text) {
    const t = String(text || ''), out = { n: 0, before: t, unit: '' }; let first = t.length;
    for (const k of ['dose', 'freq', 'days']) {
      const m = t.match(LAB[k]); if (!m) continue;
      const v = (m[1] || m[2] || '').replace(/\s/g, ''); if (!v) continue;
      out[k] = fixNum(v).replace(/,/g, '.'); out.n++; first = Math.min(first, m.index);
      if (k === 'dose' && m[2]) out.unit = m[2].toLowerCase().replace('㎖', 'ml').replace('cc', 'ml').replace(/^(mi|m1|rnl)$/, 'ml');
    }
    out.before = t.slice(0, first);
    if (out.dose && /\//.test(out.dose)) { const [x, y] = out.dose.split('/').map(Number); if (y) out.dose = String(x / y); }
    return out;
  }
  function parseRx(lines) {
    const L = (lines || []).map(l => typeof l === 'string' ? { text: l, conf: 90 } : l);
    const all = L.map(l => l.text).join('\n');
    let issued = null;
    const ki = L.findIndex(l => /교부|발행/.test(l.text)); if (ki >= 0) issued = dateIn(L.slice(ki, ki + 2).map(l => l.text).join(' '));
    if (!issued) issued = dateIn(all);
    const rows = [];
    /* 용법이 다음 줄에 따로 찍힌 경우(‘아침식후’) 앞 약 줄에 붙여요 */
    const USAGE = /식[전후]|식후|식전|취침|자기\s?전|아침|점심|저녁|공복|필요시/;
    for (let li = 0; li < L.length; li++) {
      const l = L[li];
      if (rows.length && rows[rows.length - 1]._li === li - 1 && !rows[rows.length - 1].usage) {
        const u = String(l.text || '').trim().replace(/심후/g, '식후').replace(/펀$/, '전');
        if (u.length <= 14 && !/\d\s+\d/.test(u) && USAGE.test(u)) { rows[rows.length - 1].usage = u.replace(/[^가-힣0-9 ]/g, '').trim(); continue; }
      }
      /* ① 이름표 줄: 같은 줄 앞에 약 이름이 있으면 새 약 줄, 없으면 바로 위(3줄 안) 약 줄의 빈 칸을 채워요 */
      const lv = labelVals(l.text);
      if (lv.n >= 2) {
        const nm = collapse(lv.before).replace(/^[^가-힣a-zA-Z]+/, '').replace(/^[A-Za-z]{1,2}[ ]+(?=[가-힣])/, '').replace(/^\d{6,}\s*/, '').trim();
        const base0 = { conf: l.conf == null ? 90 : l.conf, lab: li };
        if (nm && /[가-힣]{2,}/.test(nm) && FORM.test(nm) && nameLike(nm) && !SKIP.test(nm)) { rows.push(Object.assign({ read: nm, dose: lv.dose || '', freq: lv.freq || '', days: lv.days || '', unit: lv.unit, usage: '', _li: li }, base0)); continue; }
        let prev = rows.length && rows[rows.length - 1];
        /* 바로 위 줄이 약 줄로 안 잡혔으면(‘시네츄라시럼’처럼 제형 글자가 틀림) 그 줄을 약 이름으로 */
        if ((!prev || prev._li < li - 1 || prev.lab != null) && li > 0) {
          const up = collapse(String(L[li - 1].text || '')).replace(/^[^가-힣a-zA-Z]+/, '').replace(/^[A-Za-z]{1,2}[ ]+(?=[가-힣])/, '').trim();
          if (up && /[가-힣]{2,}/.test(up) && nameLike(up) && !SKIP.test(up) && labelVals(up).n < 2 && !/년|월|일$/.test(up)) { prev = { read: up, dose: '', freq: '', days: '', usage: '', conf: Math.min(L[li - 1].conf || 60, 59), _li: li - 1 }; rows.push(prev); }
        }
        if (prev && li - prev._li <= 3 && prev.lab == null) { ['dose', 'freq', 'days'].forEach(k => { if (!prev[k] && lv[k]) prev[k] = lv[k]; }); if (lv.unit) prev.unit = lv.unit; prev.lab = li; prev._li = li; prev.conf = Math.max(prev.conf || 0, 60); }
        continue;
      }
      /* 표 테두리로 읽힌 기호(| ㅣ - : 등 홀로 선 것)는 지워요 — '|'가 숫자 1로 바뀌지 않게 */
      const raw = String(l.text || '').replace(/[\[\]{}“”"']/g, ' ').replace(/(^|\s)[|ㅣ!\-–—:;.,_~]+(?=\s|$)/g, ' ').replace(/(^|\s)[|ㅣ!\-–—:;.,_~]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim(); if (raw.length < 4) continue;
      if (SKIP.test(raw)) continue;
      const tok = raw.split(' ');
      /* 끝에서부터 숫자 3개(1회·하루·일수)를 찾음. 그 뒤 글자는 용법.
         용법 글자가 숫자로 잘못 읽혀 '1 2 28 1' 처럼 남으면, 말이 되는 묶음(하루 1~6·일수 1~180)을 먼저 골라요 */
      let idx = -1, first = -1;
      for (let i = tok.length - 1; i >= 2; i--) {
        const a = fixNum(tok[i - 2]), b = fixNum(tok[i - 1]), c = fixNum(tok[i]);
        if (NUMTOK.test(a) && /^\d+$/.test(b) && /^\d+$/.test(c)) {
          if (first < 0) first = i;
          if (+b >= 1 && +b <= 6 && +c >= 1 && +c <= 180) { idx = i; break; }
        }
      }
      if (idx < 0) idx = first;
      if (idx < 0) {
        /* 숫자 3개를 다 못 읽은 약 줄(작게 찍혀 칸 속 '1'이 사라짐): 약 모양 이름이면 줄은 살리고 빈 숫자는 빨간 칸으로 */
        const part = partialRow(tok);
        if (part) rows.push(Object.assign(part, { conf: l.conf == null ? 90 : Math.min(l.conf, 59), _li: li, partial: true }));
        continue;
      }
      let nameT = tok.slice(0, idx - 2);
      if (nameT.length && /^\d{6,}$/.test(fixNum(nameT[0]))) nameT = nameT.slice(1);   /* 보험 코드 9자리 버림 */
      const read = nameT.join(' ').replace(/^[^가-힣a-zA-Z]+/, '').replace(/^[A-Za-z]{1,2}[ ]+(?=[가-힣])/, '').trim();
      if (!/[가-힣]{2,}/.test(read)) continue;
      const doseT = fixNum(tok[idx - 2]), dose = /\//.test(doseT) ? (() => { const [x, y] = doseT.split('/').map(Number); return y ? String(x / y) : doseT; })() : doseT;
      rows.push({ read, dose, freq: fixNum(tok[idx - 1]), days: fixNum(tok[idx]), usage: tok.slice(idx + 1).join(' ').replace(/심후/g, '식후').replace(/[^가-힣0-9a-zA-Z ]/g, '').trim(), conf: l.conf == null ? 90 : l.conf, _li: li });
    }
    rows.forEach(r => { delete r._li; r.usage = /[가-힣]/.test(r.usage) ? r.usage.replace(/[심점]후/g, '식후') : ''; });
    /* 시럽 1회 양 ‘15ml’의 ml 이 숫자로 읽혀 150·1507·15001 이 된 경우 → 15 + ml */
    rows.forEach(r => {
      if (!/시[럽럼립]|현탁|액$|ml/i.test(r.read + ' ' + (r.unit || ''))) return;
      const m = String(r.dose || '').match(/^(\d{1,2})(0|07|01|001|0l|1)$/);
      if (m && +r.dose > 60) { r.dose = m[1]; r.unit = 'ml'; }
      else if (!r.unit && +r.dose >= 1 && +r.dose <= 60 && /시[럽럼립]|현탁/.test(r.read)) r.unit = 'ml';
    });
    return { issued, rows };
  }

  /* ── B. 글자 위치로 줄·칸 다시 맞추기 ──
     글자 읽기 도구가 묶은 '줄' 대신 낱말 하나하나의 상자(bbox)를 받아, 같은 높이 낱말끼리 한 줄로 묶고
     머리줄(1회 투약량·1일 투여횟수·총 투약일수)이나 표 세로선 위치로 어느 숫자가 어느 칸인지 정해요. */
  const yc = (b) => (b.y0 + b.y1) / 2, xc = (b) => (b.x0 + b.x1) / 2;
  function groupRows(words) {
    const ws = words.filter(w => w.box && String(w.text || '').trim()).slice().sort((a, b) => yc(a.box) - yc(b.box));
    const hs = ws.map(w => w.box.y1 - w.box.y0).sort((a, b) => a - b), h = hs[hs.length >> 1] || 20, rows = [];
    for (const w of ws) {
      const y = yc(w.box), r = rows.find(r => Math.abs(r.y - y) <= h * 0.55);
      if (r) { r.ws.push(w); r.y = (r.y * (r.ws.length - 1) + y) / r.ws.length; } else rows.push({ y, ws: [w] });
    }
    rows.forEach(r => { r.ws.sort((a, b) => a.box.x0 - b.box.x0); r.y0 = Math.min(...r.ws.map(w => w.box.y0)); r.y1 = Math.max(...r.ws.map(w => w.box.y1)); });
    rows.sort((a, b) => a.y - b.y); return { rows, h };
  }
  function findCols(rows, vLines, h) {
    const hd = {};
    for (const r of rows) for (const w of r.ws) {
      const t = String(w.text).replace(/\s/g, '');
      if (/투약량|^1회$/.test(t) && hd.dose == null) hd.dose = { x: xc(w.box), y: r.y };
      if (/투여|횟수|^1일$/.test(t) && hd.freq == null) hd.freq = { x: xc(w.box), y: r.y };
      if (/일수|^총$/.test(t) && hd.days == null) hd.days = { x: xc(w.box), y: r.y };
    }
    let cx = null, top = null;
    if (hd.dose && hd.freq && hd.days && hd.dose.x < hd.freq.x && hd.freq.x < hd.days.x) { cx = [hd.dose.x, hd.freq.x, hd.days.x]; top = Math.max(hd.dose.y, hd.freq.y, hd.days.y) + h * 0.6; }
    let bands = null;
    /* 표 세로선이 있으면 그 사이를 칸으로 (가장 정확) */
    const vs = (vLines || []).map(v => v.x).sort((a, b) => a - b);
    if (cx && vs.length >= 3) {
      const bandOf = (x) => { let l = -1, r = -1; for (const v of vs) { if (v < x) l = v; else if (r < 0) r = v; } return l >= 0 && r >= 0 && r - l < 400 ? [l, r] : null; };
      const b = cx.map(bandOf); if (b.every(Boolean)) bands = b;
    }
    if (!bands && cx) { const g1 = (cx[1] - cx[0]) / 2, g2 = (cx[2] - cx[1]) / 2; bands = [[cx[0] - g1, cx[0] + g1], [cx[1] - g1, cx[1] + g2], [cx[2] - g2, cx[2] + g2]]; }
    /* 머리줄을 못 읽었으면: 숫자 낱말의 가로 위치 무리 중 오른쪽 셋 */
    if (!bands) {
      const xs = []; for (const r of rows) for (const w of r.ws) if (/^\d{1,3}(?:\.\d+)?$/.test(fixNum(String(w.text).trim())) && w.box.x0 > 0) xs.push(xc(w.box));
      xs.sort((a, b) => a - b); const cl = []; for (const x of xs) { const c = cl[cl.length - 1]; if (c && x - c.last < h * 2.2) { c.xs.push(x); c.last = x; } else cl.push({ xs: [x], last: x }); }
      const big = cl.filter(c => c.xs.length >= 2).map(c => c.xs.reduce((a, b) => a + b, 0) / c.xs.length);
      if (big.length >= 3) { const c3 = big.slice(-3), g1 = (c3[1] - c3[0]) / 2, g2 = (c3[2] - c3[1]) / 2; bands = [[c3[0] - g1, c3[0] + g1], [c3[1] - g1, c3[1] + g2], [c3[2] - g2, c3[2] + g2]]; }
    }
    return { bands, top };
  }
  /**
   * words: [{text, conf, box:{x0,y0,x1,y1}}], opt: { vLines, isDrug(read)→bool }
   * → { rows:[{read,dose,freq,days,usage,conf,box}], bands, table:{y0,y1}, lines:[{text,conf,box,drug}] }
   */
  function parseRxWords(words, opt) {
    opt = opt || {}; const isDrug = opt.isDrug || ((s) => FORM.test(s));
    const { rows, h } = groupRows(words || []), { bands, top } = findCols(rows, opt.vLines, h);
    const lines = rows.map(r => ({ text: r.ws.map(w => w.text).join(' '), conf: r.ws.reduce((a, w) => a + (w.conf || 0), 0) / r.ws.length, box: { x0: Math.min(...r.ws.map(w => w.box.x0)), y0: r.y0, x1: Math.max(...r.ws.map(w => w.box.x1)), y1: r.y1 }, r }));
    if (!bands) return { rows: [], bands: null, table: null, lines };
    const left = bands[0][0] - h * 0.3, out = [];
    const cellOf = (r, i) => r.ws.filter(w => { const x = xc(w.box); return x >= bands[i][0] && x < bands[i][1] && /\d/.test(w.text); }).map(w => fixNum(String(w.text).replace(/[^0-9lIO|o./]/g, ''))).join('');
    for (const L of lines) {
      const r = L.r; if (top != null && r.y < top) continue;
      const nameWs = r.ws.filter(w => xc(w.box) < left);
      let read = nameWs.map(w => w.text).join(' ').replace(/^[^가-힣a-zA-Z]+/, '').replace(/^[A-Za-z]{1,2}[ ]+(?=[가-힣])/, '').replace(/^\d{6,}\s*/, '').trim();
      if (!read || !/[가-힣]{2,}/.test(read) || SKIP.test(read) || !nameLike(read) || !isDrug(read)) { L.drug = false; continue; }
      L.drug = true;
      const row = { read, dose: cellOf(r, 0), freq: cellOf(r, 1), days: cellOf(r, 2), usage: r.ws.filter(w => xc(w.box) >= bands[2][1]).map(w => w.text).join(' ').replace(/심후/g, '식후').replace(/[^가-힣0-9 ]/g, '').trim(), conf: L.conf, box: L.box, y: r.y, y0: r.y0, y1: r.y1 };
      out.push(row);
    }
    /* 숫자만 있는 줄(칸 가운데 맞춤으로 이름 줄과 높이가 어긋난 경우)은 바로 위 약 줄의 빈 칸에 채워요 */
    for (const L of lines) {
      if (L.drug) continue; const r = L.r, k = ['dose', 'freq', 'days'];
      const vals = k.map((_, i) => cellOf(r, i)); if (!vals.some(Boolean) || r.ws.some(w => xc(w.box) < left && /[가-힣]/.test(w.text))) continue;
      const near = out.filter(o => Math.abs(o.y - r.y) <= h * 1.6).sort((a, b) => Math.abs(a.y - r.y) - Math.abs(b.y - r.y))[0];
      if (near) k.forEach((kk, i) => { if (!near[kk] && vals[i]) near[kk] = vals[i]; });
    }
    out.forEach(o => { if (!/[가-힣]/.test(o.usage)) o.usage = ''; });
    const table = out.length ? { y0: Math.min(...out.map(o => o.y0)) - h * 0.8, y1: Math.max(...out.map(o => o.y1)) + h * 0.8 } : null;
    return { rows: out, bands, table, lines };
  }

  /* ── 소견서 ── */
  const DEPTS = ['정신건강의학과', '재활의학과', '가정의학과', '비뇨의학과', '이비인후과', '영상의학과', '진단검사의학과', '신경외과', '정형외과', '흉부외과', '산부인과', '소아청소년과', '성형외과', '신경과', '내과', '외과', '안과', '피부과', '치과', '한방내과'];
  const KCD_RE = /(?<![A-Z0-9])([A-Z])\s?(\d{2})(?:\s?\.\s?(\d{1,2}))?(?![0-9])/g;
  function addDays(iso, n) { const [y, m, d] = iso.split('-').map(Number); const x = new Date(y, m - 1, d + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }
  function addMonths(iso, n) { const [y, m, d] = iso.split('-').map(Number); const x = new Date(y, m - 1 + n, d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }
  /**
   * text: 소견서 글 전체, kcd: {코드: 이름}, todayIso: 발급일을 못 찾을 때 기준
   * → { issued, issuedFound, dept, codes:[{code,name,parent}], next:[{label, date}] }
   */
  /* 글 속 진료과 가운데 가장 앞에 나온 것 */
  const deptIn = (s) => { let at = 1e9, d = ''; for (const x of DEPTS) { const i = s.indexOf(x); if (i >= 0 && (i < at || (i === at && x.length > d.length))) { at = i; d = x; } } return d; };
  /* ‘2형 당뇨병’의 ‘형’이 8로 읽힌 것 */
  const fixType = (s) => String(s).replace(/(^|\s)([12])8(?=\s*당뇨)/g, '$1$2형');
  const HNUM = { 한: 1, 두: 2, 세: 3, 석: 3, 네: 4, 넉: 4, 다섯: 5, 여섯: 6 };
  function parseOp(text, kcd, todayIso) {
    const t = fixType(String(text || '').replace(/(?<=\d)[Oo]|[Oo](?=\d)/g, '0'));
    const issuedFound = dateIn(t), issued = issuedFound || todayIso;
    /* 진단 코드: 실제 병명 사전(4만여 개)에서는 잘못 읽힌 코드도 대부분 ‘있는 코드’라서,
       같은 줄에 적힌 병명과 사전 병명이 겹치는지 보고, 비슷하게 생긴 글자(E·G·F·C, O·0, I·1 …)로 바꿔 본 것 중 가장 맞는 걸 골라요 */
    const K = kcd || {}, codes = [], seen = new Set();
    const fixD = (s) => s.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1');
    const CONF = { E: 'EGFC', G: 'GCE', F: 'FEP', C: 'CGEO', O: 'ODQC', D: 'DO', I: 'ITL', T: 'TI', L: 'LI', B: 'BE', S: 'S', P: 'PFR', R: 'RPB', Q: 'QO', K: 'KX', M: 'MN', N: 'NM', H: 'HN', J: 'JI', U: 'UV', V: 'VU', Z: 'Z2' };
    const DIG = { '1': 'ITL', '6': 'GEC', '5': 'SF', '8': 'BE', '0': 'ODC', '2': 'Z' };   /* 숫자로 잘못 읽힌 첫 글자 — 병명이 맞는 쪽으로 */
    const bi = (s) => { const h = String(s).replace(/[^가-힣0-9]/g, ''), o = new Set(); for (let i = 0; i < h.length - 1; i++) o.add(h.slice(i, i + 2)); return o; };
    const fit = (name, line) => { const a = bi(name.replace(/상세불명의|기타|및|에서의/g, '')), b = bi(line); if (!a.size || !b.size) return 0; let hit = 0; a.forEach(x => { if (b.has(x)) hit++; }); return hit / Math.min(a.size, b.size); };
    for (const line of t.split('\n')) {
      const lineH = line.replace(/[A-Za-z0-9.()\-†*]/g, ' '), hasH = /[가-힣]{3,}/.test(lineH);
      const re = /(?<![A-Za-z0-9])([A-Z0-9])\s?([0-9OoIl|]{2})(?:\s?\.\s?([0-9OoIl|]{1,2})|([0-9]{1,2}))?(?![A-Za-z0-9])/g; let x;
      while ((x = re.exec(line))) {
        const f = x[1], d2 = fixD(x[2]), d3 = x[3] ? fixD(x[3]) : (x[4] || '');   /* 점이 빠진 ‘F009’도 F00.9 로 */
        if (/\d/.test(f) && (!hasH || !DIG[f])) continue;   /* 숫자로 시작하면 병명 글이 있는 줄에서만 */
        if (/^\d{2}$/.test(x[2]) === false && !/[A-Z]/.test(f)) continue;
        const letters = /\d/.test(f) ? DIG[f] : (CONF[f] || f), cands = [];
        for (const L of letters) {
          const full = L + d2 + (d3 ? '.' + d3 : ''); let name = K[full], parent = false;
          if (!name && d3) { name = K[L + d2]; parent = !!name; }
          if (name) cands.push({ code: parent ? L + d2 : full, name, parent, orig: L === f, s: hasH ? fit(name, lineH) : 0 });
        }
        if (!cands.length) continue;
        cands.sort((a, b) => b.s - a.s || (b.orig - a.orig));
        let pick = cands[0];
        if (hasH && pick.s < 0.25) pick = cands.find(c => c.orig) || null;   /* 병명이 안 맞으면 읽은 그대로(있을 때만) */
        if (!pick || seen.has(pick.code)) continue;
        seen.add(pick.code); codes.push({ code: pick.code, name: pick.name, parent: pick.parent });
      }
    }
    /* ‘진료과’ 칸에 적힌 것이 먼저(12-27: 본문의 ‘1개월 후 재활의학과’를 이 소견서의 진료과로 잡던 것), 없으면 가장 앞에 나온 것 */
    let dept = ''; for (const l of t.split('\n')) { const m = l.match(/진\s*료\s*과(?:\s*목)?\s*[:：]?\s+(.*)$|진\s*료\s*과(?:\s*목)?\s*[:：]\s*(.*)$/); if (m && (dept = deptIn(m[1] || m[2] || ''))) break; }
    if (!dept) dept = deptIn(t);
    /* 한 글자 틀린 진료과(‘선경과’→신경과)는 가장 가까운 이름으로 */
    if (!dept) { let best = 1; for (const w of (t.match(/[가-힣]{1,7}과/g) || [])) for (const d of DEPTS) { const x = dJ(w, d); if (x < best && x <= 0.2) { best = x; dept = d; } } }
    const next = [], lost = [], re = /(\d{1,2})\s*(주일?|일|[개가]월|달)\s*(?:뒤|후)|(한|두|세|석|네|넉|다섯|여섯)\s*(달)\s*(?:뒤|후)|(일)(주일)\s*(?:뒤|후)/g; let n;
    while ((n = re.exec(t))) {
      const k = n[1] ? +n[1] : n[3] ? HNUM[n[3]] : 1, u = (n[2] || n[4] || n[6]).replace('가월', '개월').replace('주일', '주'); if (!k) continue;
      const date = u === '주' ? addDays(issued, k * 7) : u === '일' ? addDays(issued, k) : addMonths(issued, k);
      const label = `${k}${u === '달' ? '개월' : u} 후`; if (!next.some(x => x.label === label)) next.push({ label, date, at: n.index, dept: deptIn(t.slice(n.index + n[0].length).split(/\n|[.。]|\d+\s*(?:주|개월|달)\s*(?:뒤|후)/)[0]) });
    }
    /* 숫자를 못 읽은 ‘<개월 후’·‘주 후’: 앞이 비었거나 한글·숫자가 아닌 찌꺼기일 때만. 화면에서 몇 주·몇 개월인지 물어봐요 */
    const rl = /(^|[\n\s])([^\s가-힣0-9]{0,3})\s?(주|[개가]월)\s*(?:뒤|후)(?=[\s에,.])/g;
    while ((n = rl.exec(t))) { if (/[0-9한두세석네넉몇수여]\s*$/.test(t.slice(0, n.index + n[1].length))) continue; const at = n.index + n[1].length, line = t.slice(t.lastIndexOf('\n', at - 1) + 1).split('\n')[0].trim(); lost.push({ u: n[3] === '주' ? '주' : '개월', at, line, dept: deptIn(line) }); }
    /* (12-02) 구역 나누기 + 병명 글로 찾기: 코드를 잘못 읽어도(‘『00.9’) 병명 글이 사전 이름과 맞으면 그 코드로 */
    const sections = opSections(t);
    const dxLines = sections.dx.length ? sections.dx : t.split('\n').filter(l => /[가-힣]{4,}/.test(l));
    for (const line of dxLines) {
      const hit = kcdByName(line, kcd, !sections.dx.length);
      if (hit && !seen.has(hit.code) && !codes.some(c => c.name === hit.name || c.code.slice(0, 3) === hit.code.slice(0, 3))) { seen.add(hit.code); codes.push({ code: hit.code, name: hit.name, parent: false, byName: true }); }
    }
    return { issued, issuedFound: !!issuedFound, dept, codes, next, lost, sections };
  }
  /* 소견서 구역: 상병명(dx) · 소견(note) · 향후 치료(plan). 이름·주민번호·의료기관 줄은 담지 않아요 */
  const SEC = [[/^(상\s*병\s*명|진\s*단\s*명|병\s*명|진\s*단)\s*[:：]?\s*/, 'dx'], [/^(임상\s*소견|소\s*견(?!\s*서)|의\s*견|치료\s*내용)\s*[:：]?\s*/, 'note'], [/^(향후\s*치료\s*(계획|의견)?|치료\s*계획|향후\s*계획|향후)\s*[:：_]?\s*/, 'plan']];
  const SKIPL = /성\s*명|주민|등록번호|생년월일|연령|성별|주\s*소|전화|진료과|발행|발급|의료기관|병원|의원|의사|면허|서명|날인|소\s*견\s*서$/;
  function opSections(text) {
    const out = { dx: [], note: [], plan: [] }; let cur = null;
    for (let raw of String(text || '').split('\n')) {
      let l = raw.replace(/[|_]+/g, ' ').replace(/\s{2,}/g, ' ').trim(); if (!l) continue;
      let hit = null; for (const [re, k] of SEC) { if (re.test(l)) { hit = k; l = l.replace(re, '').trim(); break; } }
      if (hit) cur = hit; else if (SKIPL.test(l)) { cur = null; continue; }
      if (cur && l && /[가-힣0-9]/.test(l)) out[cur].push(l);
    }
    return out;
  }
  /* 병명 사전에서 글로 찾기: ① 줄 안에 사전 병명이 통째로 들어 있으면 가장 긴 것 ② 아니면 두 글자 묶음이 가장 많이 겹치는 병명(0.72 이상) */
  function kcdIndex(K) {
    if (K._nx) return K._nx;
    const names = [], inv = new Map();
    for (const code in K) { const nm = K[code], n = String(nm).replace(/\([^)]*[A-Z][^)]*\)/g, '').replace(/[^가-힣0-9]/g, '');   /* ‘(G30.-†)’ 같은 딸린 코드는 빼요 */ if (n.length < 3) continue; const id = names.length; names.push({ code, name: nm, n, bg: new Set() });
      for (let i = 0; i < n.length - 1; i++) { const b = n.slice(i, i + 2); names[id].bg.add(b); }
      names[id].bg.forEach(b => { if (!inv.has(b)) inv.set(b, []); inv.get(b).push(id); }); }
    Object.defineProperty(K, '_nx', { value: { names, inv }, enumerable: false }); return K._nx;
  }
  function kcdByName(line, K, strict) {
    if (!K || !Object.keys(K).length) return null;
    const h = (' ' + String(line).replace(/(\d)\s+(?=[형기차])/g, '$1') + ' ').replace(/\s[^\s가-힣]+(?=\s)/g, ' ').replace(/[^가-힣0-9]/g, '');   /* 한글 없는 낱말(코드 ‘F00.9’)만 빼고 ‘2형’ 같은 숫자는 남겨요 */ if (h.length < (strict ? 5 : 3)) return null;
    const X = kcdIndex(K);
    /* ① 통째로 들어 있음 (짧은 병명이 긴 병명 일부로 걸리지 않게 가장 긴 것) */
    const bg = new Set(); for (let i = 0; i < h.length - 1; i++) bg.add(h.slice(i, i + 2));
    const cnt = new Map(); bg.forEach(b => (X.inv.get(b) || []).forEach(id => cnt.set(id, (cnt.get(id) || 0) + 1)));
    let best = null, bs = 0;
    cnt.forEach((c, id) => {
      const it = X.names[id];
      /* 사전 병명이 줄 안에 통째로: 줄을 얼마나 덮는지(전부 = 1.0). 짧은 병명이 긴 병명 일부로 이기지 않게 */
      if (it.n.length >= 4 && h.includes(it.n)) { const s = it.n.length / h.length + 0.001; if (s > bs) { bs = s; best = it; } if (s >= 0.8) return; }
      const s = 2 * c / (it.bg.size + bg.size); if (s > bs) { bs = s; best = it; }
    });
    return best && bs >= (strict ? 0.85 : 0.72) ? { code: best.code, name: best.name, score: bs } : null;
  }

  /* 문장 안에 들어 있는 병명(4글자 이상 사전 이름이 통째로) — 가장 긴 것. 낱말마다 병명 쪽인지도 알려 줘요 */
  function kcdInLine(line, K) {
    if (!K || !Object.keys(K).length) return null;
    const ws = String(line).split(/\s+/).filter(Boolean), nw = ws.map(w => w.replace(/[^가-힣0-9]/g, ''));
    const h = nw.join(''); if (h.length < 4) return null;
    const X = kcdIndex(K), cnt = new Map();
    for (let i = 0; i < h.length - 1; i++) (X.inv.get(h.slice(i, i + 2)) || []).forEach(id => cnt.set(id, (cnt.get(id) || 0) + 1));
    let best = null;
    cnt.forEach((c, id) => { const it = X.names[id]; if (it.n.length >= 4 && c >= it.bg.size * 0.9 && h.includes(it.n) && (!best || it.n.length > best.n.length || (it.n.length === best.n.length && it.code.length < best.code.length))) best = it; });
    if (!best) return null;
    /* 병명이 걸친 낱말: 글자 자리로 계산(‘치매로’처럼 조사가 붙은 낱말도 병명 쪽) */
    const at = h.indexOf(best.n), end = at + best.n.length; let pos = 0;
    const dxw = nw.map(w => { const a = pos, b = pos + w.length; pos = b; return w.length > 0 && a < end && b > at && (Math.min(b, end) - Math.max(a, at)) >= Math.ceil(w.length / 2); });
    return { code: best.code, name: String(best.name).replace(/\s*\([^)]*[A-Z][^)]*\)/g, ''), words: ws, dx: dxw, whole: dxw.every((d, i) => d || !/[가-힣]/.test(ws[i])) };
  }
  /* 구역 제목: 정확히 맞는 것(SEC) + 한두 글자 틀린 것(‘소건’·‘상병멍’)은 낱말 뒤가 비었거나 ‘:’일 때만 */
  const HEADW = [['상병명', 'dx'], ['진단명', 'dx'], ['병명', 'dx'], ['임상소견', 'note'], ['소견', 'note'], ['의견', 'note'], ['치료내용', 'note'], ['향후치료', 'plan'], ['치료계획', 'plan'], ['향후치료계획', 'plan'], ['향후계획', 'plan']];
  const HEADN = { dx: '상병명', note: '소견', plan: '향후 치료' };
  function headOf(l) {
    for (const [re, k] of SEC) if (re.test(l)) return { k, rest: l.replace(re, '').trim() };
    const m = l.match(/^([가-힣\s]{2,8}?)\s*(?:[:：)\]]|\s{2,}|$)(.*)$/); if (!m) return null;
    const tok = m[1].replace(/\s/g, ''); if (tok.length < 2 || /서$/.test(tok)) return null;
    for (const [w, k] of HEADW) if (Math.abs(w.length - tok.length) <= 1 && dJ(tok, w) <= (w.length <= 2 ? 0.2 : 0.25)) return { k, rest: (m[2] || '').trim() };
    return null;
  }
  const VISIT_RE = /재\s*진|내\s*원|외\s*래|추\s*적\s*관\s*찰|\d+\s*(?:주|개월|달|일)\s*(?:뒤|후)/;
  const SENT_END = /(?:함|음|임|됨|바람|요|다|며|고|중)[.,]?$|[.。]$/;
  /**
   * 소견서 줄(사진 속 위치 포함) → 확인 시트의 문장 칩
   * lines: [{text, box:{x0,y0,x1,y1}}]  (box 가 없으면 종이 위치 판단만 빠져요)
   * → { issued, issuedFound, dept, next, items:[{id, sec:'dx'|'note'|'plan', text, code, name, box, paper, flag}] }
   *   sec = 읽은 순서로 정한 구역, paper = 종이 위 제목 위치로 정한 구역, flag = {kind:'move'|'split', to, why}
   */
  /* (12-02) 표 모양 소견서: 지운 세로선 자리에서 줄을 칸으로 나눠요(세로선을 넘어 한 문장으로 붙던 것) */
  const JUNKW = /^[|_\-—~.,:;'"`·•』『「」\[\]()]+$/;
  const boxU = (a, b) => !a ? b : !b ? a : { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) };
  function cellSplit(L, vl) {
    if (!vl || !vl.length) return L;
    const out = [];
    for (const l of L) {
      const ws = (l.words || []).filter(w => w.box && String(w.text || '').trim() && !JUNKW.test(String(w.text).trim())).sort((a, b) => a.box.x0 - b.box.x0);
      if (!l.box || ws.length < 2) { out.push(l); continue; }
      const yc = (l.box.y0 + l.box.y1) / 2; let seg = [ws[0]];
      /* 한글은 글자마다 낱말로 나올 때가 있어 사이가 좁으면 붙여 써요(띄어쓰기는 글자 높이의 0.3배보다 넓을 때만) */
      const hgt = ws.map(w => w.box.y1 - w.box.y0).sort((a, b) => a - b)[ws.length >> 1] || 1;
      /* 줄 글(l.text)의 띄어쓰기가 낱말 상자보다 정확해서, 칸에 든 낱말이 줄 글 어디부터 어디까지인지 찾아 그대로 잘라요 */
      let cur = 0; const at = ws.map(w => { const t = String(w.text).trim(), i = l.text.indexOf(t, cur); if (i < 0) return null; cur = i + t.length; return [i, cur]; });
      const put = () => { const a = at[ws.indexOf(seg[0])], b = at[ws.indexOf(seg[seg.length - 1])], ok = seg.every(w => at[ws.indexOf(w)]);
        const text = ok && a && b ? l.text.slice(a[0], b[1]).trim() : seg.map((w, i) => (i && w.box.x0 - seg[i - 1].box.x1 > hgt * 0.3 ? ' ' : '') + String(w.text).trim()).join('');
        out.push({ text, box: seg.reduce((x, w) => boxU(x, w.box), null), words: seg }); };
      for (let i = 1; i < ws.length; i++) {
        const a = ws[i - 1].box.x1, b = ws[i].box.x0, cut = vl.some(v => v.x >= a - 3 && v.x <= b + 3 && v.y0 <= yc && v.y1 >= yc);
        if (cut) { put(); seg = [ws[i]]; } else seg.push(ws[i]);
      }
      put();
    }
    return out;
  }
  /* 왼쪽 제목 칸 글(세로로 한 글자씩 쓴 것도 이어 붙여서) → 구역 */
  function labelSec(t) {
    const s = String(t).replace(/[^가-힣]/g, ''); if (!s) return null;
    if (/향후|계획/.test(s)) return 'plan';
    if (/소견|의견|경과|치료|내용/.test(s)) return 'note';
    if (/병명|상병|진단명|질병명|진단/.test(s)) return 'dx';
    for (const [w, k] of HEADW) if (Math.abs(w.length - s.length) <= 1 && dJ(s, w) <= 0.25) return k;
    return 'other';
  }
  const LABELW = /기호|코드|분류|번호|일자|진단일|발병일|구분|비고/;
  /* 표 모양일 때 줄 → (구역, 칸) 행. 가로선 사이 = 한 칸 줄(띠), 띠 맨 왼쪽 칸 = 제목 */
  function tableRows(L, grid, kcd) {
    const H = (grid.hLines || []).slice().sort((a, b) => a - b), V = grid.vLines || [];
    if (H.length < 2 || !V.length) return null;
    const top = H[0], bot = H[H.length - 1], yc = (b) => (b.y0 + b.y1) / 2;
    const band = (b) => { let k = 0; for (const y of H) if (y < yc(b)) k++; return k; };
    const col = (b) => V.filter(v => v.x < b.x0 + 3 && v.y0 <= yc(b) && v.y1 >= yc(b)).length;
    const segs = cellSplit(L, V).filter(s => s.box && s.text.trim());
    const inT = segs.filter(s => yc(s.box) > top && yc(s.box) < bot), outT = segs.filter(s => !inT.includes(s));
    const bands = new Map(); inT.forEach(s => { const k = band(s.box); s.col = col(s.box); if (!bands.has(k)) bands.set(k, []); bands.get(k).push(s); });
    const rows = []; let last = null;
    [...bands.keys()].sort((a, b) => a - b).forEach(k => {
      const ss = bands.get(k), minC = Math.min(...ss.map(s => s.col)), multi = ss.some(s => s.col > minC);
      const lab = multi ? ss.filter(s => s.col === minC).sort((a, b) => a.box.y0 - b.box.y0 || a.box.x0 - b.box.x0) : [];
      let sec = lab.length ? (labelSec(lab.map(s => s.text).join('')) || 'other') : null, body = ss.filter(s => !lab.includes(s));
      /* 제목 칸이 따로 없는 띠(한 칸짜리): 첫 줄이 제목이면 그 구역, 아니면 바로 위 띠를 이어요 */
      if (!lab.length && body.length) { const f = body.sort((a, b) => a.box.y0 - b.box.y0)[0], hd = headOf(f.text); if (hd) { sec = hd.k; f.text = hd.rest; } }
      if (!sec) sec = last; if (lab.length && SKIPL.test(lab.map(s => s.text).join(''))) sec = 'skip';
      body = body.filter(s => s.text && !(LABELW.test(s.text) && !/\d/.test(s.text) && s.text.replace(/[^가-힣]/g, '').length <= 7) && !SKIPL.test(s.text));
      /* 제목 칸을 못 읽었거나 모르는 제목(발병일·용도 …): 띠 전체 글이 문장처럼 길면 소견, 아니면 빼요.
         세로로 쓴 ‘소/견’ 이 ‘A’·‘견’ 처럼 읽혀도 띠 안 글로 판단해요 */
      /* (12-27) 제목을 못 읽은 칸: 줄이 거의 다 병명 사전과 맞으면 병명 칸, 소견 다음 칸이 다시 올 날을 적고 있으면 향후 치료 칸 */
      if ((sec === 'other' || sec == null) && body.length) {
        const tx = body.map(s => s.text).filter(s => s.replace(/[^가-힣]/g, '').length >= 3), dx = tx.filter(s => !/(?:함|음|임|됨|바람)[.]?$/.test(s) && kcdByName(fixType(s), kcd, false));
        if (dx.length && dx.length >= tx.length * 0.6) sec = 'dx';
        else if (last === 'note' && tx.some(s => /(?:주|[개가]월|달|일)\s*(?:뒤|후)/.test(s) && /외래|재진|내원|필요|예정|요함|요망|권|바람|하기로/.test(s))) sec = 'plan';
      }
      if (sec === 'other' || sec == null) { const all = body.map(x => x.text).join(' '), hn = all.replace(/[^가-힣]/g, '').length; sec = hn >= 12 && (/[.。]|(?:함|음|임|됨|바람)(?=[\s.,]|$)/.test(all) || /[,，]/.test(all)) ? 'note' : 'skip'; }
      last = sec;
      /* 같은 높이의 칸 글은 한 줄로(병명 칸 + 분류기호 칸) */
      const lines2 = []; body.sort((a, b) => yc(a.box) - yc(b.box)).forEach(s => { const h = s.box.y1 - s.box.y0, o = lines2.find(x => Math.abs(yc(x.box) - yc(s.box)) < h * 0.5); if (o) o.parts.push(s); else lines2.push({ box: s.box, parts: [s] }); });
      lines2.forEach(x => { x.parts.sort((a, b) => a.box.x0 - b.box.x0); const text = x.parts.map(s => s.text).join(' ').trim(), box = x.parts.reduce((a, s) => boxU(a, s.box), null);
        const rs = sec;
        if (rs && rs !== 'skip' && /[가-힣0-9]/.test(text)) rows.push({ text, box, sec: rs, paper: rs, y: yc(box) }); });
    });
    return { rows, heads: bands.size, outside: outT };
  }
  function opItems(lines, kcd, todayIso, grid) {
    const L = (lines || []).map(l => ({ text: String(l.text || '').replace(/[|_]+/g, ' ').replace(/\s{2,}/g, ' ').trim(), box: l.box || null, words: l.words || null })).filter(l => l.text);
    const all = L.map(l => l.text).join('\n'), p = parseOp(all, kcd, todayIso);
    const tb = grid ? tableRows(L, grid, kcd) : null;
    if (tb && tb.rows.length) return opFinish(tb.rows, kcd, todayIso, p, tb.heads);
    /* ① 제목 줄 찾기 + 읽은 순서 구역 */
    const heads = []; let cur = null; const rows = [];
    for (const l of L) {
      const hd = headOf(l.text);
      if (hd) { cur = hd.k; if (l.box) heads.push({ k: hd.k, y: (l.box.y0 + l.box.y1) / 2, y0: l.box.y0 }); if (hd.rest && /[가-힣0-9]/.test(hd.rest)) { const n = hd.rest.split(' ').length, ws = (l.words || []).filter(w => w.box && String(w.text || '').trim()).slice(-n), rb = ws.length ? ws.reduce((a, w) => ({ x0: Math.min(a.x0, w.box.x0), y0: Math.min(a.y0, w.box.y0), x1: Math.max(a.x1, w.box.x1), y1: Math.max(a.y1, w.box.y1) }), { x0: 1e9, y0: 1e9, x1: -1, y1: -1 }) : l.box; rows.push({ text: hd.rest, box: rb, sec: cur }); } continue; }   /* 제목과 한 줄이면 종이 조각은 제목 뒤 낱말 자리만 */
      if (SKIPL.test(l.text)) { cur = null; continue; }
      if (cur && /[가-힣0-9]/.test(l.text)) rows.push({ text: l.text, box: l.box, sec: cur });
    }
    /* ② 종이 위치 구역: 이 줄 가운데보다 위(또는 같은 높이)에 있는 제목 중 가장 아래 것 */
    const paperOf = (b) => { if (!b || !heads.length) return null; const yc = (b.y0 + b.y1) / 2; let h = null; for (const x of heads) if (x.y0 <= yc && (!h || x.y0 > h.y0)) h = x; return h ? h.k : null; };
    rows.forEach(r => { r.paper = paperOf(r.box); });
    return opFinish(rows, kcd, todayIso, p, heads.length);
  }
  function opFinish(rows, kcd, todayIso, p, nHeads) {
    /* ③ 소견·향후 치료는 문장으로 다시 묶기(종이 줄이 문장 중간에서 끊겨도). 상병명은 줄 하나 = 병명 하나 */
    const uni = (a, b) => !a ? b : !b ? a : { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) };
    const items = []; let acc = null;
    const flush = () => { if (acc) { items.push(acc); acc = null; } };
    for (const r of rows) {
      r.text = fixType(r.text);
      if (r.sec === 'dx') { flush(); items.push({ sec: 'dx', text: r.text, box: r.box, paper: r.paper }); continue; }
      if (acc && (acc.sec !== r.sec || acc.paper !== r.paper)) flush();
      for (const w of r.text.split(' ')) {
        if (!acc) acc = { sec: r.sec, text: '', box: null, paper: r.paper };
        acc.text = acc.text ? acc.text + ' ' + w : w; acc.box = uni(acc.box, r.box);
        if (/[.。]$/.test(w) || (/(?:함|음|임|됨|바람)[.]?$/.test(w))) flush();
      }
      if (acc && /[,，]$/.test(acc.text) === false && SENT_END.test(acc.text) && r.sec === 'plan') flush();
    }
    flush();
    /* 한 줄에 병명 코드가 여럿이면(두 줄이 붙어 읽힘) 코드마다 따로 */
    for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; if (it.sec !== 'dx') continue; const cs = parseOp(it.text, kcd, todayIso).codes; if (cs.length > 1) items.splice(i, 1, ...cs.map(c => ({ sec: 'dx', text: c.name, box: it.box, paper: it.paper, src: it.text }))); }
    /* ④ 코드·병명 붙이기 + 의심 표시 */
    const seen = new Set();
    items.forEach((it, i) => {
      it.id = 'o' + i;
      const one = parseOp(it.text, kcd, todayIso), c = one.codes[0], inl = kcdInLine(it.text, kcd);
      if (it.sec === 'dx') {
        const hit = c || (inl && { code: inl.code, name: inl.name }) || kcdByName(it.text, kcd, false);
        if (hit && !seen.has(hit.code)) { it.code = hit.code; it.name = hit.name; seen.add(hit.code); }
        const sentence = !it.code && it.text.replace(/[^가-힣]/g, '').length >= 6 && (SENT_END.test(it.text) || /[,，]/.test(it.text));
        if (it.paper && it.paper !== 'dx') it.flag = { kind: 'move', to: it.paper, why: 'paper' };
        else if (sentence) it.flag = { kind: 'move', to: VISIT_RE.test(it.text) ? 'plan' : 'note', why: VISIT_RE.test(it.text) ? 'visit' : 'nodict' };
      } else {
        if (c || inl) { it.code = (c || inl).code; it.name = (c || inl).name; }
        if (it.paper && it.paper !== it.sec) { it.flag = { kind: 'move', to: it.paper, why: 'paper' }; if (inl) { it.dxw = inl.dx; it.dxCode = inl.code; it.dxName = inl.name; } }
        else if (inl && !seen.has(inl.code)) {
          it.dxw = inl.dx; it.dxCode = inl.code; it.dxName = inl.name;
          it.flag = inl.whole ? { kind: 'move', to: 'dx', why: 'dict' } : { kind: 'split', to: 'dx', why: it.paper === it.sec ? 'paperboth' : 'mixed' };
        } else if (it.sec === 'note' && VISIT_RE.test(it.text)) it.flag = { kind: 'move', to: 'plan', why: it.paper === 'plan' ? 'paper' : 'visit', hit: (it.text.match(VISIT_RE) || [''])[0].replace(/\s/g, '') };
      }
    });
    return { issued: p.issued, issuedFound: p.issuedFound, dept: p.dept, next: p.next, items, heads: nHeads };
  }

  /* 사전 이름을 화면용으로: '노바스크정5밀리그램(암로디핀베실산염)' → '노바스크정 5mg' */
  function pretty(nm) {
    return mgfix(String(nm || '').replace(/\([^)]*\)/g, '').trim()).replace(/(\d)\s*(0?79|019|m9|rng|mq)(?![0-9])/g, '$1mg').replace(/밀리그람|밀리그램/g, 'mg').replace(/마이크로그램/g, 'mcg').replace(/([가-힣])(\d)/, '$1 $2').replace(/\s+/g, ' ').trim();
  }
  /* 같은 이름의 함량 여럿(‘다이아벡스정’ → 250mg·500mg·1000mg) — 확인 시트에서 mg 를 따로 골라요 */
  const STR = /\s*(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)*)\s*(mg|mcg|ml|g)$/i;   /* 5/80mg 는 통째로 한 함량 */
  function stem(nm) { return pretty(nm).replace(STR, '').trim(); }
  function strengths(name, dict) {
    const st = stem(name); if (st.length < 2) return [];
    const idx = dictIndex(dict), pool = (idx && idx.get(norm(st)[0])) || dict || [], out = new Set();
    for (const it of pool) { const p = pretty(it[0]), m = p.match(STR); if (m && p.replace(STR, '').trim() === st) out.add(m[1] + m[2].toLowerCase()); }
    return [...out].sort((a, b) => parseFloat(a) - parseFloat(b));
  }
  const api = { relOf, relName, isCombo, jamo, norm, base, lev, dJ, matchName, stem, strengths, mgByDict, opSections, kcdByName, kcdInLine, opItems, HEADN, parseRx, labelVals, parseRxWords, groupRows, parseOp, dateIn, pretty, addDays, FORM, drugSegs, nameLike, collapse };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RxParse = api;
})(typeof window !== 'undefined' ? window : globalThis);
