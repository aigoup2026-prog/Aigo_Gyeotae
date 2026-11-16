/* 운영자 페이지 2단계(쓰기) 시안 — 2026-11-16. node docs/admin-mock/make_write.js → write.html (?only=detail|relink|close-a|close-b)
   admin.html 의 스타일을 그대로 가져와 같은 모양으로 그려요. 서버·앱 코드는 바꾸지 않아요(시안 전용). */
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const css=fs.readFileSync(path.join(ROOT,'admin.html'),'utf8').match(/<style>([\s\S]*?)<\/style>/)[1];
const side=(on)=>`<aside class="side"><div class="brand">곁에 운영<small>파일럿 운영 · 팀 내부</small></div><nav class="nav">
 ${[['오늘 점검판','today'],['가족방','rooms'],['재연결 숫자','relink'],['접근 기록','log']].map(([t,k])=>`<a class="${k===on?'on':''}">${t}${k==='relink'?'<span class="n">2</span>':''}</a>`).join('')}
 </nav><div class="who">운영자 Aigo<br>불러온 시각 15:02<br><button>로그아웃</button></div></aside>`;
const X={
/* A. 가족방 상세 — 구성원 관리 */
detail:`<div class="app">${side('rooms')}<main class="main">
 <div class="top"><div><h1>가족방 2 <span class="pill p-warn" style="vertical-align:6px">무소식 1차 나감</span></h1><p>만든 날 11/03 · 구성원 4명 · 실명 보기 중 (기록됨)</p></div><div style="display:flex;gap:8px"><button class="b">← 점검판</button><button class="b">새로고침</button></div></div>
 <div class="card"><div class="ch"><b>구성원</b><span>버튼을 누르면 확인 창이 한 번 더 떠요 · 실행은 모두 기록돼요</span></div>
 <div class="tw"><table><tr><th>이름</th><th>역할</th><th>앱</th><th>알림</th><th>마지막 접속</th><th></th></tr>
  <tr><td><span class="nm">김성희</span><span class="s">주 간병인 · 010-****-1234</span></td><td><span class="pill p-navy">주 간병인</span></td><td>설치</td><td><span class="pill p-ok">켬</span></td><td class="nw">오늘 14:40</td><td class="nw"><button class="b sm">재연결 숫자 만들기</button></td></tr>
  <tr><td><span class="nm">이수진</span><span class="s">딸</span></td><td><span class="pill p-mute">가족</span></td><td>설치</td><td><span class="pill p-ok">켬</span></td><td class="nw">오늘 09:12</td><td class="nw"><button class="b sm">주 간병인으로 넘기기</button> <button class="b sm" style="color:var(--red)">내보내기</button></td></tr>
  <tr class="hot"><td><span class="nm">이민호</span><span class="s">아들</span></td><td><span class="pill p-mute">가족</span></td><td>설치</td><td><span class="pill p-bad">끊김</span></td><td class="nw">11/15 21:10</td><td class="nw"><button class="b sm">주 간병인으로 넘기기</button> <button class="b sm" style="color:var(--red)">내보내기</button></td></tr>
  <tr><td><span class="nm">박정자</span><span class="s">며느리</span></td><td><span class="pill p-mute">가족</span></td><td>설치</td><td><span class="pill p-mute">구독 없음</span></td><td class="nw">11/12 18:03</td><td class="nw"><button class="b sm">주 간병인으로 넘기기</button> <button class="b sm" style="color:var(--red)">내보내기</button></td></tr>
 </table></div></div>
 <div class="grid2">
  <div class="card"><div class="ch"><b>가족방 설정</b></div>
   <table><tr><td>무소식 알림 시각</td><td class="nw"><b>18:00</b> (주 간병인 17:30)</td><td class="nw"><button class="b sm">바꾸기</button></td></tr>
   <tr><td>쓰지 않는 초대 숫자</td><td class="nw">1개 · 23시간 남음</td><td class="nw"><button class="b sm">취소</button></td></tr></table></div>
  <div class="card" style="border-color:#F3CFC6"><div class="ch"><b style="color:var(--red)">가족방 정리</b></div>
   <p style="font-size:13.5px;color:var(--sub);line-height:1.55">파일럿을 그만두거나 시험용으로 만든 가족방을 정리해요. 무엇이 남고 지워지는지 다음 화면에서 한 번 더 보여 드려요.</p>
   <div><button class="b" style="color:var(--red);border-color:#F3CFC6">가족방 정리하기…</button></div></div>
 </div>
 <p class="foot">주 간병인은 내보낼 수 없어요(먼저 다른 가족에게 넘기기). 앱의 같은 버튼과 규칙이 같아요.</p>
</main></div>
<div style="position:fixed;inset:0;background:rgba(30,35,51,.38);display:flex;align-items:center;justify-content:center">
 <div class="card" style="width:430px;padding:22px 22px 18px;gap:12px;box-shadow:0 12px 40px rgba(0,0,0,.18)">
  <b style="font-size:19px">이민호 님을 가족방 2에서 내보낼까요?</b>
  <p style="font-size:14px;color:var(--sub);line-height:1.6">이 폰은 가족방에서 빠지고 알림도 더 가지 않아요. 남긴 안부·할 일 기록은 그대로 남아요. 다시 들어오려면 새 초대가 필요해요.</p>
  <label style="font-size:13px;font-weight:800;color:var(--sub)">이유 (기록에 남아요)</label>
  <input style="height:42px;border-radius:12px;border:1.5px solid var(--line);padding:0 12px;font:inherit" value="가족 요청 — 폰 바꿈">
  <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:4px"><button class="b">취소</button><button class="b pri" style="background:var(--red);border-color:var(--red)">내보내기</button></div>
 </div></div>`,
/* B. 재연결 숫자 관리 */
relink:`<div class="app">${side('relink')}<main class="main">
 <div class="top"><div><h1>재연결 숫자</h1><p>주 간병인 폰을 바꿨을 때 원래 가족방으로 잇는 6자리 · 10분 · 한 번만 · 서버(Edge Function)에서만 확인</p></div><button class="b pri">＋ 숫자 만들기</button></div>
 <div class="card" style="background:var(--okbg);border-color:#BFDCCB;flex-direction:row;align-items:center;gap:18px">
  <div style="font-size:40px;font-weight:900;letter-spacing:8px;color:var(--ok)">482 913</div>
  <div style="font-size:13.5px;line-height:1.6"><b>가족방 2 · 주 간병인 김성희</b><br>9분 40초 남음 · 이 숫자는 지금만 보여요. 전화로 불러 주세요.<br><span style="color:var(--sub)">새 폰: 첫 화면 → ‘예전에 쓰던 가족방이 있어요’ → 숫자 입력</span></div>
  <button class="b" style="margin-left:auto">취소하기</button></div>
 <div class="card"><div class="ch"><b>최근 발급 (7일)</b><span>숫자는 가려서 보여요</span></div>
 <table><tr><th>가족방</th><th>누가 만들었나</th><th>만든 시각</th><th>숫자</th><th>상태</th><th></th></tr>
  <tr><td>가족방 2</td><td>운영자 Aigo</td><td class="nw">오늘 15:01</td><td>48•••3</td><td><span class="pill p-ok">쓸 수 있음 · 9분</span></td><td><button class="b sm">취소</button></td></tr>
  <tr><td>가족방 1</td><td>가족 a (앱)</td><td class="nw">오늘 11:20</td><td>91•••0</td><td><span class="pill p-navy">사용됨 11:24</span></td><td></td></tr>
  <tr><td>가족방 3</td><td>가족 a (앱)</td><td class="nw">11/14 20:05</td><td>27•••8</td><td><span class="pill p-mute">기한 지남</span></td><td></td></tr>
  <tr><td>가족방 3</td><td>운영자 Aigo</td><td class="nw">11/14 19:58</td><td>63•••1</td><td><span class="pill p-mute">취소함</span></td><td></td></tr>
 </table></div>
 <div class="card"><div class="ch"><b>쓰지 않은 초대 숫자</b><span>가족 초대 · 24시간 · 한 번만</span></div>
 <table><tr><th>가족방</th><th>만든 사람</th><th>남은 시간</th><th></th></tr>
  <tr><td>가족방 2</td><td>주 간병인 A</td><td>23시간</td><td><button class="b sm">취소</button></td></tr>
  <tr><td>가족방 1</td><td>가족 b</td><td>2시간</td><td><button class="b sm">취소</button></td></tr></table></div>
 <p class="foot">999999 는 운영자 페이지 입구라 숫자로 나오지 않아요. 만들기·취소는 모두 접근 기록에 남아요.</p>
</main></div>`,
/* C-1. 가족방 닫기(추천) */
'close-a':`<div class="app">${side('rooms')}<main class="main">
 <div class="top"><div><h1>가족방 2 정리하기</h1><p>안 1 · 닫기 — 지금은 연결만 끊고, 기록은 30일 뒤 사람이 확인하고 지워요</p></div></div>
 <div class="grid2">
  <div class="card"><div class="ch"><b>지금 바로 일어나는 일</b></div><ul style="font-size:14px;line-height:1.9;padding-left:18px">
   <li>구성원 4명 폰이 모두 가족방에서 빠져요 (앱을 열면 첫 화면)</li><li>알림 연결·쓰지 않은 초대·재연결 숫자 정리</li><li>예약 알림(약·무소식)이 더 가지 않아요</li><li>점검판에서 ‘닫힘’으로 따로 모여요</li></ul></div>
  <div class="card"><div class="ch"><b>남는 것</b></div><ul style="font-size:14px;line-height:1.9;padding-left:18px">
   <li>할 일·마음 날씨·돌봄 카드·간병일지 기록 (30일)</li><li>30일 안에는 <b>다시 열기</b>로 되돌릴 수 있어요</li><li>30일 뒤: 점검판에 ‘지울 때가 됐어요’ → 운영자가 확인하고 삭제</li></ul></div>
 </div>
 <div class="card" style="gap:12px"><label style="font-size:13px;font-weight:800;color:var(--sub)">이유 (기록에 남아요)</label>
  <input style="height:44px;border-radius:12px;border:1.5px solid var(--line);padding:0 12px;font:inherit" value="시험용 가족방">
  <div style="display:flex;gap:8px;justify-content:flex-end"><button class="b">취소</button><button class="b pri" style="background:var(--red);border-color:var(--red)">가족방 닫기</button></div></div>
 <p class="foot">CLAUDE.md ‘가족방 데이터 삭제 코드 금지’를 지키는 안이에요. 실제 삭제는 30일 뒤 사람이 확인하고 해요.</p>
</main></div>`,
/* C-2. 바로 삭제 */
'close-b':`<div class="app">${side('rooms')}<main class="main">
 <div class="top"><div><h1>가족방 2 정리하기</h1><p>안 2 · 바로 삭제 — 가족방과 모든 기록을 지금 영구히 지워요</p></div></div>
 <div class="card" style="background:var(--redbg);border-color:#F3CFC6"><div class="ch"><b style="color:var(--red)">되돌릴 수 없어요</b></div>
  <ul style="font-size:14px;line-height:1.9;padding-left:18px"><li>구성원 4명, 할 일 38개, 마음 날씨 12일, 돌봄 카드, 간병일지 6편, 안부 21개, 알림 기록이 모두 지워져요</li><li>구성원 폰은 앱을 열면 첫 화면으로 가요</li><li>지운 뒤에는 운영자도 복구할 수 없어요 (백업 없음, 무료 플랜)</li></ul></div>
 <div class="card" style="gap:12px"><label style="font-size:13px;font-weight:800;color:var(--sub)">확인을 위해 <b style="color:var(--ink)">가족방 2 삭제</b> 라고 적어 주세요</label>
  <input style="height:44px;border-radius:12px;border:1.5px solid var(--line);padding:0 12px;font:inherit" placeholder="가족방 2 삭제">
  <label style="font-size:13px;font-weight:800;color:var(--sub)">이유 (기록에 남아요)</label>
  <input style="height:44px;border-radius:12px;border:1.5px solid var(--line);padding:0 12px;font:inherit" value="시험용 가족방">
  <div style="display:flex;gap:8px;justify-content:flex-end"><button class="b">취소</button><button class="b pri" style="background:var(--red);border-color:var(--red)" disabled>영구 삭제</button></div></div>
 <p class="foot">이 안은 CLAUDE.md ‘가족방(rooms) 데이터를 지우는 코드 절대 금지’ 규칙을 바꿔야 만들 수 있어요.</p>
</main></div>`};
const html=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>운영자 쓰기 시안</title>
<link rel="stylesheet" href="../../fonts/pretendard.css"><style>${css}</style></head><body><div id="r"></div>
<script>const X=${JSON.stringify(X)};const k=new URLSearchParams(location.search).get('only')||'detail';document.getElementById('r').innerHTML=X[k]||Object.keys(X).join(' / ');</script></body></html>`;
fs.writeFileSync(path.join(__dirname,'write.html'),html);console.log('ok',Object.keys(X).join(' '));
