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
  function norm(s) {
    return String(s || '').toLowerCase().replace(/(\d)o/g, '$10').replace(/(\d)\s*(0?79|019|m9|rng|mq)(?![0-9])/g, '$1mg').replace(/\([^)]*\)/g, '').replace(/밀리그람|밀리그램|미리그람/g, 'mg').replace(/마이크로그램/g, 'mcg')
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

  /* 가족이 적은 이름(‘혈압약 암로디핀’, ‘아리셉트’)과 사전 약이 같은 약인가: 제품 기본 이름 또는 성분 이름의 앞부분이 겹치면 */
  function sameMed(fam, d) {
    const fn = norm(fam), fb = base(fam), db = base(d.v), ig = norm(d.ingr || '');
    if (db.length >= 2 && (fn.includes(db) || (fb.length >= 2 && db.includes(fb)))) return true;
    const words = String(fam).split(/\s+/).map(norm).filter(w => w.length >= 3);
    return ig.length >= 3 && (fn.includes(ig) || words.some(w => ig.startsWith(w) || ig.includes(w)));
  }
  /**
   * 약 이름 맞추기. family: 돌봄 카드 약 이름 [..], dict: [[표시 이름, 성분]..]
   * → { sure, value, existing, cands:[{v, prod, note, d}] }
   */
  function matchName(read, family, dict, conf) {
    const r = norm(read); if (r.length < 2) return { sure: false, value: '', existing: false, cands: [] };
    const rb = base(read);
    /* ① 돌봄 카드 약: 기본 이름이 들어 있거나(‘치매약 아리셉트’ ⊃ ‘아리셉트’) 아주 가까우면 */
    const fam = (family || []).map(f => { const fb = base(f), fn = norm(f); let d = dJ(read, f);
      if (rb.length >= 2 && (fn.includes(rb) || (fb.length >= 2 && rb.includes(fb)))) d = Math.min(d, 0.05);
      else if (rb.length >= 3) { const parts = String(f).split(/\s+/).filter(p => p.length >= 2); for (const p of parts) d = Math.min(d, dJ(rb, p) + 0.05); }
      return { v: f, d, note: '카드에 있던 약', fam: true }; }).sort((a, b) => a.d - b.d);
    /* ② 사전 */
    const rj = jamo(r), L = rj.length; let top = [];
    for (const it of (dict || [])) {
      const nm = it[0], nj = it._j || (it._j = jamo(norm(nm)));
      if (Math.abs(nj.length - L) > Math.max(4, L * 0.4)) continue;
      const mx = Math.ceil(Math.max(L, nj.length) * 0.45), d0 = lev(rj, nj, mx); if (d0 > mx) continue;
      const d = d0 / Math.max(L, nj.length);
      if (top.length < 6 || d < top[top.length - 1].d) { top.push({ v: nm, prod: nm, d, ingr: it[1] || '' }); top.sort((a, b) => a.d - b.d); if (top.length > 6) top.pop(); }
    }
    const f0 = fam[0], d0 = top[0], d1 = top[1];
    /* 확정 규칙: 가족 약과 거의 같음, 또는 사전 1등이 충분히 가깝고 2등과 차이가 남 */
    if (f0 && f0.d <= 0.12) { const prod = d0 && d0.d <= 0.2 ? d0.v : read; return { sure: true, value: f0.v, prod, existing: true, cands: [] }; }
    /* 글자 읽기 확신이 낮은 줄은 사전과 완전히 같을 때만 확정 */
    const lim = conf != null && conf < 60 ? 0 : 0.1;
    if (d0 && d0.d <= lim && (!d1 || d1.d - d0.d >= 0.06)) {
      /* 사전으로 확정된 이름이 가족 약과 같은 약이면 있던 약 (제품 이름 또는 성분 이름이 가족이 적은 이름에 들어 있음) */
      const fx = (family || []).find(f => sameMed(f, d0));
      return { sure: true, value: fx || d0.v, prod: d0.v, existing: !!fx, cands: [] };
    }
    const cands = [];
    /* 사전 1등의 성분이 가족이 적은 이름에 들어 있으면 그 약을 맨 위 후보로 */
    const igF = d0 ? (family || []).find(f => sameMed(f, d0)) : null;
    if (igF) cands.push({ v: igF, prod: d0.v, note: '카드에 있던 약', d: d0.d });
    else if (f0 && f0.d <= 0.45) cands.push({ v: f0.v, prod: d0 ? d0.v : '', note: '카드에 있던 약', d: f0.d });
    for (const t of top) { if (cands.length >= 3) break; if (!cands.some(c => norm(c.v) === norm(t.v))) cands.push({ v: t.v, prod: t.v, note: '약 이름 사전', d: t.d }); }
    return { sure: false, value: '', existing: false, cands };
  }

  /* ── 숫자 줄 다듬기: 글자 읽기에서 흔한 혼동(O→0, l/I/|→1) ── */
  const fixNum = (t) => t.replace(/[Oo○]/g, '0').replace(/[lI|!]/g, '1').replace(/[,]/g, '.');
  const NUMTOK = /^(\d+(?:\.\d+)?|\d\/\d)$/;
  const SKIP = /성명|주민|등록번호|의료기관|요양기관|전화|팩스|면허|교부|발행|처방의|서명|날인|조제|약국|보험|사용기간|합계|총|번호/;
  /* 약 이름처럼 생겼나(제형·용량 낱말) */
  const FORM = /(정|캡슐|서방|시럽|현탁|연고|패취|패치|밀리그|마이크로그)|\d\s*(mg|mcg|m9|rng|mq|0?79)\b/i;
  function partialRow(tok) {
    let t = tok.slice(); if (t.length && /^\d{6,}$/.test(fixNum(t[0]))) t = t.slice(1);
    /* 끝의 숫자 칸만(1~3자리·180 이하) — '5079'(5mg 잘못 읽음) 같은 이름 쪽 숫자는 떼지 않아요 */
    const isCell = (x) => /^\d{1,3}(?:\.\d+)?$/.test(x) && +x <= 180;
    const nums = []; while (t.length && isCell(fixNum(t[t.length - 1])) && nums.length < 3) nums.unshift(fixNum(t.pop()));
    const read = t.join(' ').replace(/^[^가-힣a-zA-Z]+/, '').trim();
    if (!/[가-힣]{2,}/.test(read) || !FORM.test(read) || read.length > 40) return null;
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
      const read = nameT.join(' ').replace(/^[^가-힣a-zA-Z]+/, '').trim();
      if (!/[가-힣]{2,}/.test(read)) continue;
      const doseT = fixNum(tok[idx - 2]), dose = /\//.test(doseT) ? (() => { const [x, y] = doseT.split('/').map(Number); return y ? String(x / y) : doseT; })() : doseT;
      rows.push({ read, dose, freq: fixNum(tok[idx - 1]), days: fixNum(tok[idx]), usage: tok.slice(idx + 1).join(' ').replace(/심후/g, '식후').replace(/[^가-힣0-9a-zA-Z ]/g, '').trim(), conf: l.conf == null ? 90 : l.conf, _li: li });
    }
    rows.forEach(r => { delete r._li; r.usage = /[가-힣]/.test(r.usage) ? r.usage.replace(/[심점]후/g, '식후') : ''; });
    return { issued, rows };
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
  function parseOp(text, kcd, todayIso) {
    const t = String(text || '').replace(/(?<=\d)[Oo]|[Oo](?=\d)/g, '0');
    const issuedFound = dateIn(t), issued = issuedFound || todayIso;
    const codes = [], seen = new Set(); let m; KCD_RE.lastIndex = 0;
    while ((m = KCD_RE.exec(t))) {
      const code = m[1] + m[2] + (m[3] ? '.' + m[3] : ''); if (seen.has(code)) continue;
      const K = kcd || {}; let name = K[code], parent = false;
      if (!name && m[3]) { name = K[m[1] + m[2]]; parent = !!name; }
      if (!name) continue;   /* 사전에 없는 글자 조합은 코드로 보지 않아요(잘못 읽은 글자 걸러내기) */
      seen.add(code); codes.push({ code, name, parent });
    }
    /* 코드 첫 글자가 숫자로 읽힌 경우(I10→110, G30→630): 한글이 있는 줄에서만, 사전에 있는 코드일 때만 */
    const LOOK = { '1': 'I', 'l': 'I', '|': 'I', '6': 'G', '5': 'S', '8': 'B', '0': 'O' };
    for (const line of t.split('\n')) {
      if (!/[가-힣]{2,}/.test(line)) continue;
      const re2 = /(?:^|\s)([1l|658])(\d{2})(?:\.(\d{1,2}))?(?=\s|$|[,)])/g; let x;
      while ((x = re2.exec(line))) {
        const code = LOOK[x[1]] + x[2] + (x[3] ? '.' + x[3] : ''); if (seen.has(code)) continue;
        const name = (kcd || {})[code] || (x[3] ? (kcd || {})[LOOK[x[1]] + x[2]] : ''); if (!name) continue;
        seen.add(code); codes.push({ code, name, parent: !(kcd || {})[code] });
      }
    }
    let dept = ''; for (const d of DEPTS) if (t.includes(d)) { dept = d; break; }
    /* 한 글자 틀린 진료과(‘선경과’→신경과)는 가장 가까운 이름으로 */
    if (!dept) { let best = 1; for (const w of (t.match(/[가-힣]{1,7}과/g) || [])) for (const d of DEPTS) { const x = dJ(w, d); if (x < best && x <= 0.2) { best = x; dept = d; } } }
    const next = [], re = /(\d{1,2})\s*(주|일|개월|달)\s*(?:뒤|후)/g; let n;
    while ((n = re.exec(t))) {
      const k = +n[1], u = n[2]; if (!k) continue;
      const date = u === '주' ? addDays(issued, k * 7) : u === '일' ? addDays(issued, k) : addMonths(issued, k);
      const label = `${k}${u === '달' ? '개월' : u} 후`; if (!next.some(x => x.label === label)) next.push({ label, date });
    }
    return { issued, issuedFound: !!issuedFound, dept, codes, next };
  }

  /* 사전 이름을 화면용으로: '노바스크정5밀리그램(암로디핀베실산염)' → '노바스크정 5mg' */
  function pretty(nm) {
    return String(nm || '').replace(/\([^)]*\)/g, '').replace(/(\d)\s*(0?79|019|m9|rng|mq)(?![0-9])/g, '$1mg').replace(/밀리그람|밀리그램/g, 'mg').replace(/마이크로그램/g, 'mcg').replace(/([가-힣])(\d)/, '$1 $2').replace(/\s+/g, ' ').trim();
  }
  const api = { jamo, norm, base, lev, dJ, matchName, parseRx, parseOp, dateIn, pretty, addDays };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RxParse = api;
})(typeof window !== 'undefined' ? window : globalThis);
