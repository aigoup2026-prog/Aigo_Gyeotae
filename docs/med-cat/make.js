/* 약 분류 칩 시안 (2026-12-02 피드백): A = 분류 칩 + 이름 칸, C = 분류별로 묶어 보여 주기. 안마다 2개.
   실제 index.html 돌봄 카드 약 칸에 시안 내용만 끼워 넣어 헤드리스로 그려요. 앱 코드는 바꾸지 않아요 */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').split('env(safe-area-inset-bottom)').join('34px').split('env(safe-area-inset-top)').join('0px').replace('<script src="/js/rx.js"></script>', '<script src="js/rx.js"></script>');
const CAT = { 혈압: '#C24A2C', 당뇨: '#2F5FC4', 치매: '#6B66A6', 영양제: '#3E8A4F', 고지혈: '#9A7B2F', 기타: '#6E6A63' };
const css = `*{animation-duration:0s!important;transition:none!important}#gtSplash{display:none!important}html,body{width:393px!important;height:852px!important;overflow:hidden!important}body.live .phone{width:393px!important;max-width:393px!important;height:852px!important;margin:0!important}
.mc h3{margin:2px 2px 10px;font:700 17px var(--fb)}
.mc-row{background:#fff;border:1.5px solid rgba(21,21,21,.1);border-radius:16px;padding:10px;margin-bottom:10px}
.mc-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.mc-chip{height:34px;padding:0 12px;border-radius:999px;border:1.5px solid rgba(21,21,21,.16);background:#fff;font:700 14px var(--fb);color:#151515;display:inline-flex;align-items:center;gap:5px}
.mc-chip.on{color:#fff;border-color:transparent}
.mc-in{display:flex;gap:6px}.mc-in input{flex:1;min-width:0;height:44px;border-radius:12px;border:1.5px solid rgba(21,21,21,.16);padding:0 10px;font:500 15px var(--fb);background:#fff;color:#151515}
.mc-in input::placeholder{color:rgba(21,21,21,.4)}
.mc-x{width:36px;height:44px;border:0;border-radius:12px;background:rgba(21,21,21,.06);font:700 18px var(--fb);color:#555;flex:none}
.mc-add{font:700 15px var(--fb);color:#2F5FC4;margin:4px 2px 10px}
.mc-btns{display:flex;gap:8px}.mc-btns span{flex:1;height:48px;border-radius:999px;display:grid;place-items:center;font:700 16px var(--fb)}
.mc-btns .c{border:1.5px solid rgba(21,21,21,.14);background:#fff}.mc-btns .s{background:#F2B43C}
.mc-li{display:flex;align-items:center;gap:10px;padding:11px 2px;border-bottom:1px solid rgba(21,21,21,.07);font:500 15.5px var(--fb);color:#151515}
.mc-li:last-child{border-bottom:0}.mc-li .w{margin-left:auto;color:rgba(21,21,21,.6);font-size:14.5px;text-align:right;flex:none}
.mc-tag{flex:none;font:700 12.5px var(--fb);color:#fff;border-radius:999px;padding:3px 9px}
.mc-dot{width:10px;height:10px;border-radius:50%;flex:none}
.mc-nm small{display:block;font-size:12.5px;color:rgba(21,21,21,.5);margin-top:2px}
.mc-g{display:flex;align-items:center;gap:8px;margin:12px 2px 4px;font:800 14.5px var(--fb)}.mc-g i{font-style:normal;font-weight:700;color:rgba(21,21,21,.5)}
.mc-g .bar{flex:1;height:1px;background:rgba(21,21,21,.1)}
.mc-pick{position:relative;flex:none;height:44px;padding:0 10px;border-radius:12px;color:#fff;font:700 14px var(--fb);display:inline-flex;align-items:center;gap:4px;border:0}
.mc-pick.empty{background:#fff;color:#151515;border:1.5px dashed rgba(21,21,21,.3)}
.mc-pop{position:absolute;left:0;top:50px;z-index:3;background:#fff;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.18);padding:10px;display:grid;grid-template-columns:repeat(3,auto);gap:6px;width:max-content}
.mc-sum{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
.mc-sum span{height:34px;padding:0 12px;border-radius:999px;display:inline-flex;align-items:center;gap:6px;font:700 14px var(--fb);background:#fff;border:1.5px solid rgba(21,21,21,.14)}
.mc-sum span b{font-weight:800}.mc-sum span.on{color:#fff;border-color:transparent}
.mc-note{font:500 13px var(--fb);color:rgba(21,21,21,.55);margin:6px 2px 0}`;
const MEDS = [['혈압', '노바스크정 5mg', '아침 8시 · 식후'], ['혈압', '아모디핀정 5mg', '저녁 · 식후'], ['당뇨', '다이아벡스정 500mg', '아침·저녁 · 식후'], ['치매', '아리셉트정 5mg', '밤 9시 · 자기 전'], ['영양제', '', '아침']];
const chipRow = (sel, opt) => `<div class="mc-chips">${Object.keys(CAT).map(c => `<span class="mc-chip ${c === sel ? 'on' : ''}" style="${c === sel ? 'background:' + CAT[c] : ''}">${c}</span>`).join('')}</div>`;
const editA1 = () => `<div class="mc"><h3>꼭 드려야 할 약</h3>
  ${MEDS.slice(0, 2).map(m => `<div class="mc-row">${chipRow(m[0])}<div class="mc-in"><input value="${m[1]}" placeholder="약 이름 (몰라도 돼요)"><input value="${m[2]}" placeholder="먹는 때"><span class="mc-x">×</span></div></div>`).join('')}
  <div class="mc-row" style="border-color:#F2B43C;box-shadow:0 0 0 2px #F2B43C">${chipRow('영양제')}<div class="mc-in"><input value="" placeholder="약 이름 (몰라도 돼요)"><input value="아침" placeholder="먹는 때"><span class="mc-x">×</span></div><p class="mc-note">이름을 몰라도 분류만 골라 두면 돼요</p></div>
  <div class="mc-add">+ 약 추가</div><div class="mc-btns"><span class="c">취소</span><span class="s">저장</span></div></div>`;
const viewTag = () => `<div class="mc"><h3>꼭 드려야 할 약</h3>${MEDS.map(m => `<div class="mc-li"><span class="mc-tag" style="background:${CAT[m[0]]}">${m[0]}</span><span class="mc-nm">${m[1] || m[0]}${m[1] ? '' : '<small>이름은 비워 뒀어요</small>'}</span><span class="w">${m[2]}</span></div>`).join('')}</div>`;
const editA2 = () => `<div class="mc"><h3>꼭 드려야 할 약</h3>
  ${MEDS.slice(0, 3).map(m => `<div class="mc-in" style="margin-bottom:8px"><span class="mc-pick" style="background:${CAT[m[0]]}">${m[0]} ▾</span><input value="${m[1]}" placeholder="약 이름 (몰라도 돼요)"><input value="${m[2]}" placeholder="먹는 때" style="max-width:110px"><span class="mc-x">×</span></div>`).join('')}
  <div class="mc-in" style="margin-bottom:8px;position:relative"><span class="mc-pick empty">분류 ▾<span class="mc-pop">${Object.keys(CAT).map(c => `<span class="mc-chip" style="border-color:${CAT[c]};color:${CAT[c]}">${c}</span>`).join('')}</span></span><input value="" placeholder="약 이름 (몰라도 돼요)"><input value="" placeholder="먹는 때" style="max-width:110px"><span class="mc-x">×</span></div>
  <div class="mc-add" style="margin-top:120px">+ 약 추가</div><div class="mc-btns"><span class="c">취소</span><span class="s">저장</span></div></div>`;
const viewDot = () => `<div class="mc"><h3>꼭 드려야 할 약</h3>${MEDS.map(m => `<div class="mc-li"><span class="mc-dot" style="background:${CAT[m[0]]}"></span><span class="mc-nm"><small style="margin:0 0 2px;color:${CAT[m[0]]};font-weight:700">${m[0]}</small>${m[1] || '이름은 비워 뒀어요'}</span><span class="w">${m[2]}</span></div>`).join('')}</div>`;
const groups = () => { const g = {}; MEDS.forEach(m => (g[m[0]] = g[m[0]] || []).push(m)); return g; };
const viewC1 = (fold) => `<div class="mc"><h3>꼭 드려야 할 약 <span style="font-weight:600;color:rgba(21,21,21,.5);font-size:14px">5가지</span></h3>${Object.entries(groups()).map(([c, ms], i) => `<div class="mc-g"><span class="mc-dot" style="background:${CAT[c]}"></span>${c}<i>${ms.length}</i><span class="bar"></span>${fold ? `<i>${i === 0 ? '접기 −' : '펼치기 +'}</i>` : ''}</div>${!fold || i === 0 ? ms.map(m => `<div class="mc-li" style="padding-left:18px"><span class="mc-nm">${m[1] || '이름은 비워 뒀어요'}</span><span class="w">${m[2]}</span></div>`).join('') : ''}`).join('')}</div>`;
const viewC2 = (sel) => { const g = groups(); return `<div class="mc"><h3>꼭 드려야 할 약</h3><div class="mc-sum"><span class="${sel ? '' : 'on'}" style="${sel ? '' : 'background:#151515'}">전체 <b>5</b></span>${Object.entries(g).map(([c, ms]) => `<span class="${sel === c ? 'on' : ''}" style="${sel === c ? 'background:' + CAT[c] : 'color:' + CAT[c] + ';border-color:' + CAT[c] + '55'}">${c} <b>${ms.length}</b></span>`).join('')}</div>
  ${MEDS.filter(m => !sel || m[0] === sel).map(m => `<div class="mc-li"><span class="mc-tag" style="background:${CAT[m[0]]}">${m[0]}</span><span class="mc-nm">${m[1] || m[0]}${m[1] ? '' : '<small>이름은 비워 뒀어요</small>'}</span><span class="w">${m[2]}</span></div>`).join('')}${sel ? '<p class="mc-note">‘전체’를 누르면 모두 보여요</p>' : ''}</div>`; };
const SC = { a1e: editA1(), a1v: viewTag(), a2e: editA2(), a2v: viewDot(), c1v: viewC1(false), c1f: viewC1(true), c2v: viewC2(''), c2f: viewC2('혈압') };
const R = ROOT.split(path.sep).join('/');
for (const [k, html] of Object.entries(SC)) {
  const js = `document.body.classList.add('live');S.obDone=true;S.screen=null;S.tab='card';S.install=false;S.pushAsk=false;S.pt='오경희';S.card.meds=[['a','b'],['c','d'],['e','f'],['g','h'],['i','j']];S.cardOpen='meds';S.cardEdit=null;render();
    setTimeout(()=>{const p=document.querySelector('#app .z-panel');p.innerHTML=${JSON.stringify(html)};const s=document.querySelector('#app .scroll');if(s)s.scrollTop=p.offsetTop-${k.endsWith('e') ? 70 : 150};},250);`;
  fs.writeFileSync(path.join(OUT, k + '.html'), src.replace('<head>', `<head><base href="file:///${R}/">`).replace('</head>', `<style>${css}</style></head>`).replace('</body>', `<script>setTimeout(()=>{try{${js}}catch(e){document.title='ERR '+e.message}},1300);</script></body>`));
}
console.log(Object.keys(SC).join(' '));
