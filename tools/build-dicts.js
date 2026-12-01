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
  const url = env('DRUG_API_URL') || 'https://apis.data.go.kr/1471000/DrugPrdtPrmsnInfoService06/getDrugPrdtPrmsnInq06';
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
      if (it.CANCEL_DATE || /취소|취하/.test(it.CANCEL_NAME || '')) continue;
      const mat = String(it.MATERIAL_NAME || it.ITEM_INGR_NAME || it.MAIN_ITEM_INGR || '');
      const ing = (mat.match(/성분명\s*:\s*([^|;]+)/) || [, ''])[1].trim() || mat.split(/[|;,]/)[0].replace(/^.*:/, '').trim();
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
function kcd(file) {
  if (!file) { console.error('상병마스터 CSV 파일 경로를 주세요'); process.exit(1); }
  const txt = fs.readFileSync(file, 'utf8').replace(/^﻿/, ''), lines = txt.split(/\r?\n/).filter(Boolean);
  const head = lines[0].split(',').map(s => s.replace(/"/g, '').trim());
  const ci = head.findIndex(h => /상병기호|상병코드|코드/.test(h)), ni = head.findIndex(h => /한글명|상병명/.test(h));
  if (ci < 0 || ni < 0) { console.error('머리줄에서 상병기호·한글명 칸을 못 찾았어요: ' + head.join(' | ')); process.exit(1); }
  const codes = {};
  for (const l of lines.slice(1)) {
    const c = l.split(',').map(s => s.replace(/"/g, '').trim()); let code = (c[ci] || '').toUpperCase(); const name = c[ni] || '';
    if (!/^[A-Z]\d{2,4}$/.test(code.replace('.', '')) || !name) continue;
    code = code.replace('.', ''); code = code.length > 3 ? code.slice(0, 3) + '.' + code.slice(3) : code; codes[code] = name;
  }
  const out = { v: 1, built: new Date().toISOString().slice(0, 10), source: '건강보험심사평가원 상병마스터', codes };
  const f = path.join(DATA, `kcd-${new Date().getFullYear()}.json`); fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(f, JSON.stringify(out));
  setIndex('kcd', f); console.log(`${f} · ${Object.keys(codes).length}개`);
}
const [cmd, arg] = process.argv.slice(2);
if (cmd === 'drugs') drugs(); else if (cmd === 'kcd') kcd(arg); else console.log('사용법: node tools/build-dicts.js drugs | kcd <파일.csv>');
