/* 곁에 — 처방전·소견서 사전 만들기 (개발 PC 에서만 실행. 앱은 결과 JSON 파일만 읽어요)
   rx-design.md §3. 키는 .env 에만(DATA_GO_KR_KEY). 결과에는 키가 들어가지 않아요.

   1) 약 이름 사전 — 식약처 의약품 제품 허가정보(공공데이터포털, 활용 신청 필요)
      node tools/build-dicts.js drugs
      → data/drugs-YYYY-MM.json  {v, built, source, items:[[화면 이름, 성분], …]}  (취소·취하 품목 제외)
      API 주소가 바뀌었으면 .env 에 DRUG_API_URL=… 로 덮어써요.
   2) 병명 사전 — 건강보험심사평가원 상병마스터(엑셀을 CSV 로 저장해서)
      node tools/build-dicts.js kcd <상병마스터.csv>
      → data/kcd-YYYY.json  {v, built, source, codes:{"G30.9":"…", …}}
   출처 표기는 앱 개인정보처리방침·설정 '사용한 자료'에 남겨요(공공누리 조건 확인). */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), DATA = path.join(ROOT, 'data');
function env(k) {
  if (process.env[k]) return process.env[k];
  try { const m = fs.readFileSync(path.join(ROOT, '.env'), 'utf8').match(new RegExp('^' + k + '=(.*)$', 'm')); return m ? m[1].trim().replace(/^["']|["']$/g, '') : ''; } catch (e) { return ''; }
}
const pretty = (nm) => String(nm || '').replace(/\([^)]*\)/g, '').replace(/밀리그람|밀리그램/g, 'mg').replace(/마이크로그램/g, 'mcg').replace(/([가-힣])(\d)/, '$1 $2').replace(/\s+/g, ' ').trim();
/* 앱이 읽을 파일 이름을 data/index.json 에 적어요 */
function setIndex(k, file) { const f = path.join(DATA, 'index.json'); let j = {}; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { } j[k] = path.basename(file); fs.writeFileSync(f, JSON.stringify(j)); }
const ym = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };

async function drugs() {
  const key = env('DATA_GO_KR_KEY'); if (!key) { console.error('.env 에 DATA_GO_KR_KEY 가 없어요. 공공데이터포털에서 활용 신청 후 넣어 주세요.'); process.exit(1); }
  /* 2026-12-02 확인: 서비스 버전 08(06·05 폐기). 필드 ITEM_NAME·ITEM_INGR_NAME(영문)·CANCEL_NAME('정상')·SPCLTY_PBLC */
  const url = env('DRUG_API_URL') || 'https://apis.data.go.kr/1471000/DrugPrdtPrmsnInfoService08/getDrugPrdtPrmsnInq08';
  const rows = 100, map = new Map(); let page = 1, total = Infinity;
  while ((page - 1) * rows < total) {
    const q = new URLSearchParams({ serviceKey: key, pageNo: String(page), numOfRows: String(rows), type: 'json' });
    let j = null;
    for (let t = 0; t < 3 && !j; t++) { try { const r = await fetch(url + '?' + q); if (r.ok) j = await r.json(); } catch (e) { } if (!j) await new Promise(r => setTimeout(r, 1500)); }
    if (!j) { console.error('받기 실패: ' + page + '쪽'); process.exit(1); }
    const body = j.body || (j.response && j.response.body) || {}; total = +body.totalCount || 0;
    let items = body.items || []; if (items.item) items = items.item; if (!Array.isArray(items)) items = [items];
    for (const it of items) {
      const name = it.ITEM_NAME || it.itemName; if (!name) continue;
      if (it.CANCEL_DATE || (it.CANCEL_NAME && it.CANCEL_NAME !== '정상') || /취소|취하/.test(it.CANCEL_NAME || '')) continue;
      /* 한글 성분: 제품명 괄호 속 한글(‘…정500mg(클래리트로마이신)’), 없으면 영문 성분 */
      const par = [...String(name).matchAll(/\(([^)]*[가-힣][^)]*)\)/g)].map(m => m[1]).filter(s => !/수출명|수입|이하/.test(s));
      const mat = String(it.MATERIAL_NAME || it.ITEM_INGR_NAME || it.MAIN_ITEM_INGR || '');
      const ing = (par[0] || '').split(/[,·/]/)[0].trim() || (mat.match(/성분명\s*:\s*([^|;]+)/) || [, ''])[1].trim() || mat.split(/[|;,/]/)[0].replace(/^.*:/, '').trim();
      const nm = pretty(name); if (nm.length < 2 || map.has(nm)) continue;
      map.set(nm, ing.replace(/\s+/g, '').slice(0, 40));
    }
    if (page % 50 === 0) console.log(`${page}쪽 · ${map.size}개`);
    page++;
  }
  const out = { v: 1, built: new Date().toISOString().slice(0, 10), source: '식품의약품안전처 의약품 제품 허가정보(공공데이터포털)', items: [...map.entries()] };
  const f = path.join(DATA, `drugs-${ym()}.json`); fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(f, JSON.stringify(out));
  setIndex('drugs', f); console.log(`${f} · ${out.items.length}개 · ${(fs.statSync(f).size / 1024 | 0)}KB`);
}
/* 엑셀(.xlsx)을 줄 배열로: 첫 시트의 공유 문자열·칸을 읽어요(unzip 필요 — Git Bash 에 있음) */
function xlsxRows(file) {
  const { execFileSync } = require('child_process');
  const rd = (p) => { try { return execFileSync('unzip', ['-p', file, p], { maxBuffer: 1 << 30 }).toString('utf8'); } catch (e) { return ''; } };
  const dec = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const ss = [...rd('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => dec([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(t => t[1]).join('')));
  /* 시트 고르기: 이름에 ‘전체’가 들어간 시트(상병분류기호(전체)) → 없으면 첫 시트 */
  const wb = rd('xl/workbook.xml'), rels = rd('xl/_rels/workbook.xml.rels');
  const relT = Object.fromEntries([...rels.matchAll(/<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g)].map(m => [m[1], m[2]]).concat([...rels.matchAll(/<Relationship[^>]*Target="([^"]+)"[^>]*Id="([^"]+)"/g)].map(m => [m[2], m[1]])));
  const sheets = [...wb.matchAll(/<sheet [^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/g)].map(m => ({ name: dec(m[1]), target: 'xl/' + String(relT[m[2]] || '').replace(/^\/?xl\//, '') }));
  const pick = sheets.find(s => /전체/.test(s.name)) || sheets[0] || { target: 'xl/worksheets/sheet1.xml' };
  const sheet = rd(pick.target), rows = [];
  for (const rm of sheet.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const row = [];
    for (const cm of rm[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const col = cm[1].split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1, attrs = cm[2] || '', inner = cm[3] || '';
      const v = (inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1], is = (inner.match(/<t[^>]*>([\s\S]*?)<\/t>/) || [])[1];
      row[col] = /t="s"/.test(attrs) ? ss[+v] : is != null ? dec(is) : (v != null ? dec(v) : '');
    }
    rows.push(row.map(x => x == null ? '' : String(x)));
  }
  return rows;
}
function kcd(file) {
  if (!file) { console.error('상병마스터 파일 경로를 주세요(.xlsx 또는 .csv)'); process.exit(1); }
  if (/\.xlsx$/i.test(file)) {
    /* 위쪽에 제목 줄([붙임] 등)이 있을 수 있어 ‘상병기호’가 있는 줄을 머리줄로 */
    const rows = xlsxRows(file), hi = rows.findIndex(r => r.some(h => /상병기호|상병코드/.test(h))), head = rows[hi] || [];
    const ci = head.findIndex(h => /상병기호|상병코드/.test(h)), ni = head.findIndex(h => /한글명|상병명/.test(h));
    if (hi < 0 || ci < 0 || ni < 0) { console.error('상병기호·한글명 칸을 못 찾았어요: ' + (rows[0] || []).join(' | ')); process.exit(1); }
    return kcdOut(rows.slice(hi + 1).map(r => [r[ci], r[ni]]), path.basename(file));
  }
  const txt = fs.readFileSync(file, 'utf8').replace(/^﻿/, ''), lines = txt.split(/\r?\n/).filter(Boolean);
  const head = lines[0].split(',').map(s => s.replace(/"/g, '').trim());
  const ci = head.findIndex(h => /상병기호|상병코드|코드/.test(h)), ni = head.findIndex(h => /한글명|상병명/.test(h));
  if (ci < 0 || ni < 0) { console.error('머리줄에서 상병기호·한글명 칸을 못 찾았어요: ' + head.join(' | ')); process.exit(1); }
  return kcdOut(lines.slice(1).map(l => { const c = l.split(',').map(s => s.replace(/"/g, '').trim()); return [c[ci], c[ni]]; }), path.basename(file));
}
function kcdOut(pairs, srcName) {
  const codes = {};
  for (const [c0, n0] of pairs) {
    /* 이름 속 참조 표시 ‘(G30.9†)’·‘(I68.2*)’는 빼요 */
    let code = String(c0 || '').toUpperCase().trim(); const name = String(n0 || '').replace(/\s*\([A-Z]\d{2}(?:\.\d+)?[†*]\)/g, '').trim();
    if (!/^[A-Z]\d{2,4}$/.test(code.replace('.', '')) || !name) continue;
    code = code.replace('.', ''); code = code.length > 3 ? code.slice(0, 3) + '.' + code.slice(3) : code; if (!codes[code]) codes[code] = name;
  }
  const out = { v: 1, built: new Date().toISOString().slice(0, 10), source: '건강보험심사평가원 상병마스터(' + srcName + ')', codes };
  const f = path.join(DATA, `kcd-${new Date().getFullYear()}.json`); fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(f, JSON.stringify(out));
  setIndex('kcd', f); console.log(`${f} · ${Object.keys(codes).length}개`);
}
const [cmd, arg] = process.argv.slice(2);
if (cmd === 'drugs') drugs(); else if (cmd === 'kcd') kcd(arg); else console.log('사용법: node tools/build-dicts.js drugs | kcd <파일.csv>');
