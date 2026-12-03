/* 시험용 합성 소견서(2026-12-02, 지어낸 내용). 브라우저 콘솔에서 drawOp('table'|'mixed'|'plain') → 캔버스.
   실제 서류 사진은 쓰지 않아요 */
window.drawOp = (kind) => {
  const c = document.createElement('canvas'); c.width = 1240; c.height = 1754; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1240, 1754); g.fillStyle = '#111'; g.strokeStyle = '#222'; g.lineWidth = 3;
  g.font = 'bold 72px "Noto Sans KR", sans-serif'; g.textAlign = 'center'; g.fillText('소 견 서', 620, 150); g.textAlign = 'left';
  g.font = '40px "Noto Sans KR", sans-serif';
  g.fillText('진료과: 신경과        발급일: 2026년 11월 28일', 120, 260);
  /* 표 모양: 왼쪽 칸 제목, 오른쪽 칸 내용 */
  const row = (y, h, head, lines) => { g.strokeRect(100, y, 1040, h); g.beginPath(); g.moveTo(330, y); g.lineTo(330, y + h); g.stroke(); g.font = 'bold 42px "Noto Sans KR", sans-serif'; g.fillText(head, 130, y + 70); g.font = '40px "Noto Sans KR", sans-serif'; lines.forEach((l, i) => g.fillText(l, 360, y + 70 + i * 66)); };
  /* 글 모양: 제목 줄 아래 내용 */
  const block = (y, head, lines) => { g.font = 'bold 44px "Noto Sans KR", sans-serif'; g.fillText(head, 120, y); g.font = '40px "Noto Sans KR", sans-serif'; lines.forEach((l, i) => g.fillText(l, 150, y + 70 + i * 62)); return y + 70 + lines.length * 62 + 50; };
  if (kind === 'form') {
    /* 병원 양식 흉내: 왼쪽 제목 칸 + 병명 | 질병분류기호 두 칸, 소견 제목은 세로로 한 글자씩, 마지막 줄은 다른 칸(용도) */
    g.clearRect(0, 0, 1240, 400); g.fillStyle = '#fff'; g.fillRect(0, 0, 1240, 400); g.fillStyle = '#111';
    g.font = 'bold 72px "Noto Sans KR", sans-serif'; g.textAlign = 'center'; g.fillText('소 견 서', 620, 150); g.textAlign = 'left';
    const X0 = 100, X1 = 1140, XL = 300, XC = 880, line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    const lab = (t, y) => { g.font = 'bold 40px "Noto Sans KR", sans-serif'; g.fillText(t, X0 + 30, y); }, txt = (t, x, y) => { g.font = '38px "Noto Sans KR", sans-serif'; g.fillText(t, x, y); };
    let y = 260; g.strokeRect(X0, y, X1 - X0, 1180);
    /* 1행 진료과 */ lab('진료과', y + 62); txt('신경과', XL + 30, y + 62); line(XL, y, XL, y + 1180); y += 100; line(X0, y, X1, y);
    /* 2행 병명 (3줄) + 분류기호 칸 */
    lab('병 명', y + 62); txt('질병분류기호', XC + 20, y + 62); line(XC, y, XC, y + 330);
    ['상세불명의 알츠하이머병에서의 치매', '합병증을 동반하지 않은 2형 당뇨병', '본태성(원발성) 고혈압'].forEach((t, i) => txt(t, XL + 30, y + 140 + i * 66));
    ['F00.9', 'E11.9', 'I10'].forEach((t, i) => txt(t, XC + 60, y + 140 + i * 66)); y += 330; line(X0, y, X1, y);
    /* 3행 소견 (제목 세로) */
    ['소', '견'].forEach((t, i) => lab(t, y + 110 + i * 70));
    ['기억력 저하로 약물 치료 중이며, 혈압과 혈당', '관리가 필요함. 낙상에 주의하고 규칙적인', '운동을 권함.', '8주 후 재진 예정.'].forEach((t, i) => txt(t, XL + 30, y + 70 + i * 64)); y += 330; line(X0, y, X1, y);
    /* 4행 발병일 | 진단일 */ lab('발병일', y + 62); txt('2024년 3월', XL + 30, y + 62); line(640, y, 640, y + 100); txt('진단일', 660, y + 62); txt('2026.11.28', 820, y + 62); y += 100; line(X0, y, X1, y);
    /* 5행 용도 */ lab('용 도', y + 62); txt('보호자 제출용', XL + 30, y + 62); y += 100; line(X0, y, X1, y);
    txt('발급일: 2026년 11월 28일', 140, 1560);
    return c;
  }
  if (kind === 'mixed') {
    /* 섞임: 소견 문장이 상병명 칸에, 병명·재진 문장이 소견 칸에 */
    row(330, 260, '상병명', ['E11.9 2형 당뇨병', 'I10 본태성(원발성) 고혈압', '기억력 저하로 약물 치료 중이며,']);
    row(590, 330, '소 견', ['알츠하이머병에서의 치매로 약물 치료 중이며,', '혈압과 혈당 관리가 필요함.', '낙상에 주의하고 규칙적인 운동을 권함.', '8주 후 재진 바람.']);
  } else if (kind === 'table') {
    row(330, 260, '상병명', ['F00.9 상세불명의 알츠하이머병에서의 치매', 'E11.9 합병증을 동반하지 않은 2형 당뇨병', 'I10 본태성(원발성) 고혈압']);
    row(590, 260, '소 견', ['기억력 저하로 약물 치료 중이며, 혈압과', '혈당 관리가 필요함. 낙상에 주의하고', '규칙적인 운동을 권함.']);
    row(850, 130, '향후 치료', ['8주 후 재진 예정']);
  } else {
    let y = block(380, '상병명', ['F00.9 상세불명의 알츠하이머병에서의 치매', 'E11.9 합병증을 동반하지 않은 2형 당뇨병', 'I10 본태성(원발성) 고혈압']);
    y = block(y, '소견', ['기억력 저하로 약물 치료 중이며, 혈압과', '혈당 관리가 필요함. 낙상에 주의하고', '규칙적인 운동을 권함.']);
    block(y, '향후 치료', ['8주 후 재진 예정']);
  }
  return c;
};
/* 앱 흐름 그대로(사진 넣기 → 소견서 → 이대로 읽기, 모서리는 자동) → 확인 시트의 구역별 칩 글 */
window.uiOp = async (kind) => {
  const W = (ms) => new Promise(r => setTimeout(r, ms)), x = document.querySelector('#rxLayer [data-act=rx-close]'); if (x) { x.click(); await W(600); }
  const blob = await new Promise(r => drawOp(kind).toBlob(r, 'image/png'));
  window.rxTestPhoto(new File([blob], 'op.png', { type: 'image/png' })); await W(1500);
  document.querySelector('[data-act=rx-type][data-v=op]').click(); await W(300);
  document.querySelector('[data-act=rx-read]').click();
  for (let i = 0; i < 60 && !document.getElementById('rxSheet'); i++) await W(500);
  await W(600); const t = document.getElementById('rxTime'); if (t) t.remove();
  const sh = document.getElementById('rxSheet');
  return [...sh.querySelectorAll('.rx-osec')].map(s => s.querySelector('.rx-osh').firstChild.nextSibling.textContent + ' :: ' + [...s.querySelectorAll('.rx-oc')].map(b => (b.classList.contains('fl') ? '[!]' : '') + b.querySelector('span').textContent).join(' | '));
};
window.readOp = async (kind) => { const o = await window.RxRead(drawOp(kind), [[0, 0], [1, 0], [1, 1], [0, 1]], 'op'); window._op = o; return { ms: o.ms, raw: o.op.raw.split('\n').filter(Boolean), items: o.op.items.map(i => [i.sec, i.paper, i.code || '', i.text, i.flag ? i.flag.kind + '>' + i.flag.to + ':' + i.flag.why : '']), visits: o.op.visits.map(v => v.label) }; };
