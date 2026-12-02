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
window.readOp = async (kind) => { const o = await window.RxRead(drawOp(kind), [[0, 0], [1, 0], [1, 1], [0, 1]], 'op'); window._op = o; return { ms: o.ms, raw: o.op.raw.split('\n').filter(Boolean), items: o.op.items.map(i => [i.sec, i.paper, i.code || '', i.text, i.flag ? i.flag.kind + '>' + i.flag.to + ':' + i.flag.why : '']), visits: o.op.visits.map(v => v.label) }; };
