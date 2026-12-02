/* 빼기·추가·개수 조절 시안 (A-1 + C-2 위에) */
const MED = [['기타', '타이레놀정 500mg', '하루 3번 · 3일', '새 약'], ['기타', '뮤코펙트정', '하루 3번 · 3일', '새 약'], ['혈압', '혈압약 암로디핀', '아모디핀정 5mg · 하루 1번 · 30일', '있던 약'], ['기타', '시네츄라시럽', '1회 15ml · 하루 1번 · 3일', '새 약'], ['', '가스모틴정 5mg', '하루 3번 · 3일', '새 약']];
const tag = (c) => c ? `<span class="kpill" style="background:${CAT[c] || '#6E6A63'}">${c}</span>` : '<span class="kpill empty">종류 ▾</span>';
const sumN = (n, sel) => `<div class="ksum"><span class="on" style="background:#151515">전체 ${n}</span><span style="color:${CAT['혈압']}">혈압 1</span><span style="color:#6E6A63">기타 ${n - 2}</span><span style="color:#999;border-style:dashed">종류 안 고름 1</span></div>`;
const xbtn = '<span class="kx" aria-label="빼기">빼기</span>';
const minus = '<span class="kminus">−</span>';
const rowD = (m, opt) => `<div class="rx-num" style="padding:12px 0">
  <div class="hd">${opt && opt.edit ? minus : ''}<span class="rx-tx" style="flex:1;min-width:0"><b>${m[1]}</b><span class="s">${m[2]}</span></span>${tag(m[0])}${opt && opt.x ? xbtn : ''}${opt && opt.drag ? '<span class="kdrag">≡</span>' : ''}</div></div>`;
const newRow = (hl) => `<div class="rx-flag ${hl ? '' : 'ok'}" style="margin:10px 0">
  <div class="h"><span class="q">+</span><span><b>약 이름을 써 주세요</b><small>사진에서 못 찾은 약을 직접 넣어요</small></span>${'<span class="kx" style="margin-left:auto">빼기</span>'}</div>
  <div class="ki"><input placeholder="약 이름 (몰라도 돼요)"></div><div class="klab">종류만 골라도 돼요</div>${chips('', true)}
  <div class="rx-num" style="padding:6px 0 0"><div class="rx-nums"><label>1회<input></label><label>하루 (번)<input></label><label>일수<input></label></div></div></div>`;
const removed = (nm) => `<div class="kgone"><span>${nm}을(를) 뺐어요</span><span class="kundo">되돌리기</span></div>`;
const addBtn = '<div class="kadd">＋ 약 추가</div>';
const okN = (n, pend) => `<button class="rx-ok" ${pend ? 'disabled' : ''}>${pend ? pend + '가지를 확인하면 넣을 수 있어요' : `확인했어요, ${n + 1}가지 넣기`}</button><p class="rx-fine">기록·공유용이에요. 의료 조언이 아니에요.</p>`;
const refill = `<div class="rx-lab">함께 넣을게요</div><div class="rx-grp"><div class="rx-row"><span class="rx-ck on">${ck}</span><span class="rx-tx" style="flex:1"><b>처방약 타 오기</b><span class="s">12월 26일(토) · 28일치가 끝나는 날</span></span><i class="rx-tag">일정</i></div></div>`;
const hdr = (n, right) => `<div class="rx-lab" style="display:flex;align-items:center;justify-content:space-between">약 ${n}가지${right || ''}</div>`;
const H = head('<span class="done">' + ck + ' 확인할 칸을 모두 봤어요</span>');
/* D1: 줄마다 '빼기' + 아래 '약 추가' */
if (v === 'd1') body = H + sumN(5) + hdr(5) + `<div class="rx-grp">${MED.map(m => rowD(m, { x: 1 })).join('')}</div>` + addBtn + refill + okN(5);
if (v === 'd1b') body = H + sumN(5) + hdr(5) + `<div class="rx-grp">${removed('타이레놀정 500mg')}${MED.slice(1).map(m => rowD(m, { x: 1 })).join('')}${newRow(1)}</div>` + addBtn + refill + okN(5, 1);
/* D2: '고치기'를 누르면 빼기(−)·순서·추가가 나옴 */
if (v === 'd2') body = H + sumN(5) + hdr(5, '<span class="kedit">고치기</span>') + `<div class="rx-grp">${MED.map(m => rowD(m)).join('')}</div>` + refill + okN(5);
if (v === 'd2b') body = H + hdr(4, '<span class="kedit on">다 됐어요</span>') + `<div class="rx-grp">${MED.slice(1).map(m => rowD(m, { edit: 1, drag: 1 })).join('')}</div>` + addBtn + `<p class="knote">− 를 누르면 빠져요. 다 고치면 ‘다 됐어요’</p>` + refill + `<button class="rx-ok" disabled>다 고친 뒤에 넣을 수 있어요</button>`;
/* D3: 개수 조절(− 숫자 +) + 줄마다 빼기 */
const step = (n) => `<span class="kstep"><span>−</span><b>${n}</b><span>＋</span></span>`;
if (v === 'd3') body = H + sumN(5) + `<div class="rx-lab" style="display:flex;align-items:center;justify-content:space-between">넣을 약 개수${step(5)}</div><div class="rx-grp">${MED.map(m => rowD(m, { x: 1 })).join('')}</div>` + refill + okN(5);
if (v === 'd3b') body = H + `<div class="rx-lab" style="display:flex;align-items:center;justify-content:space-between">넣을 약 개수${step(6)}</div><div class="rx-grp">${MED.map(m => rowD(m, { x: 1 })).join('')}${newRow(1)}</div><p class="knote">＋ 를 누르면 빈 줄이 하나 생겨요. − 는 맨 아래 줄부터 빼요(쓴 내용이 있으면 한 번 더 물어봐요)</p>` + refill + okN(6, 1);
/* 고치기: ① 줄 누르면 펼침 / ③ '고치기' → 아래 창 (D-1 빼기 + A-1 종류 칩 + C-2 요약 위에) */
const editLink = '<span class="kfix">고치기 ›</span>';
const rowE = (m) => `<div class="rx-num" style="padding:12px 0"><div class="hd"><span class="rx-tx" style="flex:1;min-width:0"><b>${m[1]}</b><span class="s">${m[2]}</span></span>${tag(m[0])}</div>
  <div class="krow2">${editLink}<span class="kx" style="margin-left:0">빼기</span></div></div>`;
const fields = (m, big) => `<div class="kf ${big ? 'big' : ''}"><label>약 이름<input value="${m[1]}"></label>
  <div class="klab">종류</div>${chips(m[0] === '기타' ? '' : m[0], !big, m[0] === '기타')}
  <div class="rx-nums" style="margin-top:10px"><label>1회<input value="1"></label><label>하루 (번)<input value="3"></label><label>일수<input value="3"></label></div>
  <label style="margin-top:10px">먹는 때<input value="식후 30분" placeholder="예: 아침 식후"></label></div>`;
const rowOpen = (m) => `<div class="rx-num kopen" style="padding:12px 10px;margin:4px -10px;border-radius:16px"><div class="hd"><span class="rx-tx" style="flex:1;min-width:0"><b>${m[1]}</b><span class="s">고치는 중</span></span><span class="kfix on">접기 ⌃</span></div>${fields(m)}
  <div class="krow2" style="margin-top:10px"><span class="kx" style="margin-left:0">이 약 빼기</span></div></div>`;
if (v === 'e1') body = H + sumN(5) + hdr(5) + `<div class="rx-grp">${MED.map(rowE).join('')}</div>` + addBtn + refill + okN(5);
if (v === 'e1b') body = H + sumN(5) + hdr(5) + `<div class="rx-grp">${rowOpen(MED[0])}${MED.slice(1).map(rowE).join('')}</div>` + addBtn + refill + okN(5);
const sheet3 = (m) => `<div class="kdim"></div><div class="ksheet"><div class="rx-grab"></div><div class="rx-top"><div><small>${m[1]}</small><h2 style="font-size:24px">약 고치기</h2></div><button class="rx-circ">${x}</button></div>${fields(m, true)}
  <div class="kbtns"><span class="c">취소</span><span class="s">고친 대로 넣기</span></div><div class="kx" style="margin:12px auto 0;display:flex;justify-content:center;width:max-content">이 약 빼기</div></div>`;
if (v === 'e3') body = H + sumN(5) + hdr(5) + `<div class="rx-grp">${MED.map(rowE).join('')}</div>` + addBtn + refill + okN(5);
if (v === 'e3b') { body = H + sumN(5) + hdr(5) + `<div class="rx-grp">${MED.map(rowE).join('')}</div>` + addBtn + refill + okN(5); window.EXTRA = sheet3(MED[0]); }
/* 합친 화면 3안: F-1 기본(꼬리표 오른쪽·아래 고치기/빼기), F-2 한 줄(연필·✕ 아이콘), F-3 큰 카드(칩 늘 보임·큰 단추) */
const pen = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>';
const xs = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>';
const rowF2 = (m) => `<div class="rx-num" style="padding:12px 0"><div class="hd"><span class="rx-tx" style="flex:1;min-width:0"><b>${m[1]}</b><span class="s">${m[2]}</span></span>${tag(m[0])}<span class="kic">${pen}</span><span class="kic red">${xs}</span></div></div>`;
const rowF2open = (m) => `<div class="rx-num kopen" style="padding:12px 10px;margin:4px -10px;border-radius:16px"><div class="hd"><span class="rx-tx" style="flex:1;min-width:0"><b>${m[1]}</b><span class="s">고치는 중</span></span><span class="kfix on">접기 ⌃</span></div>${fields(m)}</div>`;
const cardF3 = (m, open) => `<div class="kcard ${open ? 'kopen' : ''}"><div class="hd" style="display:flex;align-items:flex-start;gap:10px"><span class="rx-tx" style="flex:1;min-width:0"><b style="font-size:19px;display:block">${m[1]}</b><span class="s" style="font-size:15px;display:block;color:rgba(21,21,21,.6);margin-top:3px">${m[2]}</span></span><i class="rx-tag ${m[3] === '새 약' ? 'new' : ''}">${m[3]}</i></div>
  ${open ? fields(m, true) + '<div class="kbig"><span class="c">접기</span><span class="r">이 약 빼기</span></div>' : `<div class="klab">종류</div>${chips(m[0] === '기타' ? '' : m[0], true, m[0] === '기타')}<div class="kbig"><span class="c">고치기</span><span class="r">빼기</span></div>`}</div>`;
if (v === 'f1') body = H + sumN(5) + hdr(5) + `<div class="rx-grp">${MED.map(rowE).join('')}</div>` + addBtn + refill + okN(5);
if (v === 'f1b') body = H + sumN(5) + hdr(5) + `<div class="rx-grp">${rowOpen(MED[0])}${MED.slice(1).map(rowE).join('')}</div>` + addBtn + refill + okN(5);
if (v === 'f2') body = H + sumN(5) + hdr(5, '<span style="font:600 12.5px var(--fb);color:rgba(21,21,21,.5)">연필 = 고치기 · ✕ = 빼기</span>') + `<div class="rx-grp">${MED.map(rowF2).join('')}</div>` + addBtn + refill + okN(5);
if (v === 'f2b') body = H + sumN(4) + hdr(4) + `<div class="rx-grp">${removed('뮤코펙트정')}${rowF2open(MED[0])}${MED.slice(2).map(rowF2).join('')}</div>` + addBtn + refill + okN(4);
if (v === 'f3') body = H + sumN(5) + hdr(5) + MED.slice(0, 3).map(m => cardF3(m)).join('') + MED.slice(3).map(m => cardF3(m)).join('') + addBtn + refill + okN(5);
if (v === 'f3b') body = H + sumN(5) + hdr(5) + cardF3(MED[0], true) + MED.slice(1).map(m => cardF3(m)).join('') + addBtn + refill + okN(5);
