# agent-notes.md — 개발하며 정한 것·배운 것 (에이전트용, 2026-11-13 정리)

> 새 세션이 작업을 시작하기 전에 CLAUDE.md 다음으로 읽는 문서. "왜 이렇게 돼 있나"와 "같은 실수를 반복하지 않기"가 목적이다.
> 사실의 근거는 adr.md(결정), log.md(날짜별 기록), redesign.md(개편 R1)에 있고, 여기는 그것을 한 장으로 압축한 것이다. 바뀌면 이 문서도 같이 고친다.

## 0. 지금 어디까지 와 있나 (2026-11-14 갱신)
- **처방전 AI로 읽기(2026-12-27, rx-ai-design.md·ADR-024)**: 선택 동의한 사람만 약 표 사진을 Vercel AI Gateway→OpenAI gpt-4.1-mini 로. 0042 적용, 12-27부터 모든 가족방에 켬(RX_ROOMS=*, 끄기 RX_AI_ON=0). 앱은 rxAiStatus 가 null 이면 예전 그대로. 동의 문구(ai-1)를 바꾸면 RX_CONSENT 도 바꾼다. 크레딧은 사지 않는다(무료 5달러가 없어짐). 시험: docs/rx-ai-test/app-test.js·server-test.mjs.
- **간병일지 칸 문구 규칙 적용됨(2026-11-29)**: diaryBadge()(포스터 vCard 간병일지 줄) — 본인 오늘 ✓ 오늘 / 가족만 OOO 님 작성 / N일 전(7일 이상 날짜) / 아직 기록이 없어요. 시안 docs/diary-badge/compare2.png.
- **팀 시연판 반영 시작(2026-11-28)**: 기준 파일 docs/team/gyeote_demo.html(우리 앱 v3 포스터판에 팀이 덧붙인 판 — 글꼴·대비 등 목록 밖 변경도 있으니 사용자가 고른 것만 옮긴다). 적용: 처방전·소견서 찍어서 넣기(index.html 맨 끝 블록, '구현 예정'·넣기 막음, 실제 AI 없음), 세부 시간(S.draftClock)·장보기 칩 뺌·쉼 날씨 설명 뺌·탭 바 +4px·돌봄 카드 고치기 검은 줄(11-28). 돌보시는 분 프로필(11-28, 0039 patient_profiles·ADR-023: 건강 칸 따로 동의·서버 check, 저장은 update→없으면 insert, 사진 photos/<room>/profile/). 팀 시연판 목록은 다 옮김.
- **마음 날씨 사진 적용됨(2026-11-25, ADR-022, photo-design.md)**: 남기기 → 바로 한 마디 창(말로 남기기 옆 사진 보내기, 버튼 이대로 남기기), 쉼 탭 B(안내 문구·카메라·사진 보내기), 가족 엄마 마음 큰 카드·오늘 칸·크게 보기(S.photoView). 코드는 index.html 맨 끝 "마음 날씨 사진" 블록(vMindPop·vMind·vKidMind·vKidHome 감싸기, ph-* 누름은 앞단 click capture). 서버 0038·send-push minds.photo·voice-cleanup. 사진 경로 표시는 서명 주소라 `data-photo` 로 그리고 fillPhotos 가 채움.
- **포스터 시안 적용됨(2026-11-20, ADR-021)**: 화면 기준이 팀 `docs/team/곁에 프로토타입 v3_포스터시안.html`. index.html 맨 끝 `<!-- 2026-11-20 팀 포스터 시안 … -->` 아래 스크립트가 vHome·vKidHome(zToday)·vMind·vCard·vDiary·vFamily 를 덮어쓰고 render 를 감싸 날씨 색(zApply)을 칠한다 — **원래 함수는 남아 있지만 화면에 쓰이는 건 덮어쓴 쪽**이니 화면 고칠 때 거기부터 본다. 글꼴 `fonts/poster.css`(구글 원본 조각 그대로). 부탁 읽음 = task_reads(0037, 가족이 오늘 화면을 열면 zMarkRead), 부탁 취소 = DB.unaskTask. 켤 때 노란 로딩 화면 gtSplash(11-19)는 body 맨 위.
- **v3 적용됨(2026-11-14, main 배포)**: 화면 기준은 팀원 **v3_1**(`docs/team/곁에 프로토타입 v3_1.html`, 연동 지시문 같은 폴더). 주 간병인 탭 오늘·쉼·돌봄 카드·설정, **가족은 v3 별도 화면**(screen='child', 탭 오늘·엄마 마음·돌봄 카드·설정 — R2 의 "같은 4탭"·FAMV 화면 분기는 대체됨). 화면에서 뺀 것: 도와주세요(서버는 남김), 알림 켜기/끄기(11-16 설정에 두 칸으로 되살림: vPushSeg), 캘린더 구독(11-17 달력 위 '캘린더 앱에 넣기' 버튼으로 되살림, 시안 C), 역할 관리, 개인정보 링크(11-16 설정 목록 줄 PRIVACY_ROW, 동의 화면은 아직), 시간 정하기, 특이사항. 간병일지 = care_notes(0025: day·하루 한 편·본인 고치기), 엄마 글자 크기 = rooms.big(실시간), 마음 말하기 = mind_tell → send-push 'mind.tell'. Pretendard·html2canvas·jsPDF 동봉, sw v10, 바탕 #F2EEE8. v3 와 일부러 다른 곳: 실사용 '처음부터 다시 시작' 문구(이 폰만 빠짐). 화면을 바꿀 때는 v3 원문을 기준으로 하고, 병합 방법은 log 2026-11-14(v3) 참고.
- **배포 중**: Vercel `https://gyeotae-lake.vercel.app` (main 푸시 = 자동 배포, 1분 안쪽). Supabase 프로젝트 `iopooykizpovoofzejbn`(서울). Phase 1·2 기능 전부 서버 연결 완료(가족방·할 일·당번·달력·돌봄 카드·공유 링크·안부·쉼·도와주세요·푸시·cron 6종·역할 5개·캘린더 구독·일일 도우미 기간 알림).
- **테스트 가족방**: 사용자와 지인들의 방(실명은 레포에 두지 않음, 기록에서는 가명 한서연·윤정호·임도윤·박민호 등). 테스트 방 삭제는 **사용자가 이름을 짚어 요청할 때만** SQL로(이름·id 둘 다 조건). 에이전트가 만든 테스트 방은 같은 턴에 반드시 지운다.
- **개편 R2 적용됨(2026-11-14)**: 역할은 주 간병인(primary)·가족(admin) 둘. 주 간병인 화면 = 팀원 v2_3 그대로, 가족 = 같은 4탭을 `FAMV()`(= !DEMO && role!=='carer') 한 곳에서 분기(인사말·마음 날씨 띠·부탁하기 없음·'내가 할게요'·도와주세요 카드 vSOSFam·쉼 읽기 전용+안부 남기기+대신 신청·가족 탭 vSentCheers). vChild·돕는 분 초대·가입 역할 칩·'자녀 화면 보기'는 `?demo` 전용. 서버: minds 테이블 + minds_shared 뷰(security_invoker) + minds_push 트리거, 무소식 기준 = 오늘 minds 없음, invites.role 에 admin. 돌봄 카드 하단은 '저장하기'(`cardImage()` 캔버스 → cardsave 시트). 기준 `redesign-r2.md`, ADR-016, permissions.md 2역할 표. **미결**: 주 간병인 홈 도와주세요 진입 버튼(v2_3 에 없음), 실기기 앨범 저장·푸시 확인(todo R2-8~10).
- **개편 R1(메인·쉼)**: 시안 결정은 됐으나 R2로 보류. 기준 문서 `redesign.md`, 미적용 마이그레이션 초안 `supabase/drafts/0022_redesign_r1.sql`, 팀 공유 이미지 `docs/redesign-r1/`. 팀원 프로토타입 v2_3(`docs/team/`)의 하늘·슬라이더를 쉼에 채용하는 안까지 시안으로 나옴. **어느 조합으로 갈지·시작 신호는 아직 없음.** 사용자가 "구현 시작"이라고 말하기 전에는 index.html·서버를 바꾸지 않는다.
- **디자인 레퍼런스 시안(2026-11-14, 선택 대기)**: 사용자가 간병천국(케어톡)·효도폰 약 알림 앱을 레퍼런스로 공유. 구조·하늘·슬라이더는 두고 색·상자·글꼴만 바꾼 시안 4장(간병천국 A·B, 효도폰 A·B) `docs/design-ref/out/*.png`, 생성 스크립트 `docs/design-ref/make_ref.js`(index.html ?demo 에 테마 CSS 주입 → 헤드리스 크롬). **사용자가 고르기 전에는 index.html 토큰을 바꾸지 않는다.**
- 파일럿: 3가족·최소 2주, 2026-12-01 시작 목표, 12-15 발표. 시작 전 체크(CLAUDE.md 리마인드·동의서 빈칸·도와주세요 실전송)는 그대로 유효.

## 1. 사용자가 일하는 방식 (지켜야 할 것)
- **시안 → 선택 → 구현.** 화면이 바뀌는 일은 먼저 시안을 여러 개(보통 3~7개) 만들어 보여 주고 사용자가 고른다. 고른 뒤에도 "구현하지 말고 준비만"이라고 하면 문서·초안·이미지까지만 한다. 묻지 말고 바로 만들어야 하는 것은 시안이고, 묻고 해야 하는 것은 코드 반영이다.
- **시안 전달은 이미지.** 브라우저 창 캡처는 불안정해 **헤드리스 크롬**으로 렌더한다(§6). 묶음은 Claude 아티팩트 링크로도 준다. 시안 HTML은 `docs/redesign-r1/…/review*.html`에 보관(`?only=id&score=n`으로 한 장씩).
- **문구·선택지는 사용자 말이 우선.** 제안은 표로 나란히 보여 주되, 사용자가 "요청 문구 그대로"라고 하면 그대로 확정한다. 앱 말투는 "~해요".
- **설명은 코딩 모르는 사람 기준**으로. 원인·영향·해결안·남는 구멍 순. 추천 하나를 분명히.
- 모든 작업은 커밋 메시지(한국어, 무엇·왜) + log.md 한 줄 + 관련 문서(brd/design/test/permissions/adr) 갱신까지가 한 단위. 커밋 뒤 푸시, 배포 반영은 curl로 확인(§6).
- 사용자가 "나중에"라고 한 것은 todo.md 미결에 적어 둔다(당겨서 새로고침, 같은 번호 재연결, 주 관리자 화면, 익명 계정 정리 cron, 운영자 페이지).

## 2. 절대 조건 (CLAUDE.md 보강)
- 비밀값(service_role·VAPID 개인키·DB 비밀번호·access token·PUSH_HOOK_SECRET)은 `.env`/Edge secrets/Vault에만. **VAPID 키는 교체하지 않는다**(구독이 전부 깨진다). 파일럿 전 교체 대상은 DB 비밀번호·access token·service_role뿐.
- `?demo`는 프로토타입 그대로. live 전용 요소는 전부 `DEMO ? … : …`로 가린다. 2026-11-10 "가족 연락처·역할 관리" 글자 하나가 demo에도 들어간 것이 유일한 예외(사용자 보류).
- rooms 삭제 코드 금지(예외: 운영자 페이지 ops_room_delete 하나, ADR-018 — 이름 입력+확인 2번+서버 문구 검사+기록), SMS 금지, 다른 방 데이터가 보이는 쿼리·정책 금지, permissions.md에 없는 권한 규칙 금지(표 먼저 → design → test → 코드).
- **함수 권한(2026-11-30, 0040)**: Supabase 는 public 새 함수에 anon·authenticated 실행 권한을 자동으로 준다('revoke from public' 만으로는 안 막힘). 예약 작업·알림용 함수를 새로 만들면 `revoke execute … from public, anon, authenticated` 를 꼭 같이. **알림 연결 트리거 함수(trg_*_push·minds_push)는 반드시 security definer** — 사용자 권한으로 돌면 notify_push 가 막혀 그 표 저장이 실패한다(고쳐 쓸 때 create or replace 에 security definer 를 빼먹지 말 것).
- 데이터 모델·RLS·동의 문구·알림 수신자·외부 라이브러리·유료 전환은 **먼저 묻는다**. 단, 기존 칸을 쓰는 쓰기(예: members.last_seen_at)나 CDN 파일을 같은 버전으로 동봉하는 것은 묻지 않고 했고 문제없었다 — 결과를 분명히 보고하면 된다.

## 3. 핵심 설계 결정과 이유 (ADR 압축)
| 주제 | 결정 | 왜 |
|---|---|---|
| 신원 | 익명 계정 + 초대 코드(6자리·24h·1회) + 주 간병인 재연결 숫자(10분) | 어르신·가족에게 회원가입이 가장 큰 장벽 |
| 폰 하나 = 방 하나 | 초대 링크는 폰에 남은 방보다 **항상 먼저** 가입 화면. 다른 방 구성원이면 서버가 `ask_move`로 되묻고 `move:true`면 예전 방에서 뺀다(ADR-014) | 폰이 두 방에 걸치면 RLS·실시간·알림이 섞인다. 서버가 판단해야 옛 앱도 못 걸친다 |
| 처음부터 다시 시작 | 이 폰 연결만 끊음. 주 간병인 행은 user_id만 비움(재연결 가능), 나머지는 행 삭제. **푸시 구독 행도 먼저 삭제**(ADR-008·2026-11-10) | 방 데이터는 절대 지우지 않는다. 구독 행이 남으면 같은 폰이 다음 방에서 저장 못 함(§4) |
| 이름 | 같은 방 안 이름 유니크(인덱스). 겹치면 거부 대신 `이름(관계)` → `이름(2)` 자동 구분 | 화면이 사람을 이름으로 찾는다(FAM 키). B안(ID 키)은 화면 전면 수정이라 보류 |
| 역할 5개 | primary·admin·family·helper·daily(expires_at). 관리=primary+admin, 편집=+family. 표는 permissions.md (ADR-013) | 세부 권한표 대신 역할 구분이 가족에게 설명하기 쉽다 |
| 알림 | Web Push만. 받는 사람은 brd "즉시 알림 표". 알림은 **앱이 앞으로 올 때마다 재동기화**, 가족 화면에 켜기/끄기 줄(ADR-015) | 아이폰 홈 화면 앱은 안 꺼져 "열 때 한 번"으로는 실패가 복구되지 않는다 |
| 무소식 | 1단계 방마다 시각(기본 18:00)에 '먼저 전화' 가족 1명, 2단계 22:00 전원, 주 간병인에게는 30분 먼저(17:30·21:30) 마음 날씨 권하기 (ADR-012→ADR-017, 2026-11-16). 기준 = 오늘 마음 날씨 없음 | |
| 약 알림 | 서버는 시각에 1회, "10분 뒤에"는 폰 안에서만 (ADR-011) | 아이폰 웹 푸시에 버튼 없음 |
| 달력 | 테이블 없이 tasks.date·ended. 캘린더 구독(iCal)은 방당 주소 1개, 지난 60일, 제목 상세("[곁에] 할 일") | 사용자 결정 |
| 일일 도우미 기간 알림 | 전날 18:00·22:59에 본인+관리자 (0021) | 기간이 늘 23:59:59라 자정 직전 알림을 피함 |
| 글꼴·라이브러리 | Noto Sans KR 서브셋·supabase-js 2.49.1 동봉(CDN 금지 환경 대비). sw 셸·캐시 이름 같이 올림 | CDN이 막힌 폰에서 앱이 조용히 멈춘 사례 |

## 4. 겪은 버그와 원인 (같은 증상이면 여기부터)
| 증상 | 원인 | 조치 |
|---|---|---|
| "가족방 구성원이 아니에요"·방이 안 만들어짐 | '처음부터 다시 시작' 뒤 sbReady 캐시가 옛 계정. 서버에 행 없는 폰이 캐시 화면 유지 | `uid()`가 세션 재확인(signedOut 때만 재로그인), `resetToStart()`로 첫 화면·가입 화면 |
| 초대 코드로 못 들어옴 ① | 옛 방 캐시가 남은 폰이 링크 열면 첫 화면으로 튕김 | 링크 우선(ADR-014) |
| 시작 단계 '카톡으로 보내기' → "가족방 구성원이 아니에요"·초기화 뒤 "로그인이 필요해요" | R2(11-14)에서 동의 단계 가족방 만들기 조건이 없는 3단계를 봐 실행 안 됨(가족방은 맨 끝에만 생김) + 초기화로 로그아웃된 채 Edge 호출 | 조건 st===4·다음 5로(11-17), db.js Edge 호출 6곳 앞에 uid() 로 재로그인 |
| 초대 코드 넣으면 '숫자를 확인하고 있어요' 무한 로딩 (안드로이드 태블릿 홈 앱, 전에 쓰던 기기) | 서버는 0.6초에 정상 응답. 폰 안 로그인·Edge 요청이 응답 없이 멈추면 시간 제한·오류 처리가 없어 로딩이 안 꺼짐(정확한 멈춤 지점은 기기 기록 없어 미확정) | db.js `timed()` 15초(uid·Edge 호출 전부 `invoke()`), join-code 체인 catch, 로딩 40초 안전망(11-17). **원인 확정**: 뒤에 남은 곁에 창이 로그인 차례(navigator.locks `lock:sb-…-auth-token`)를 쥔 채 멈춤 — 모든 앱 닫으니 풀림 → supabase.js `auth.lock` 을 앱 안 순서만 지키는 appOnlyLock 으로 |
| 초대 코드로 못 들어옴 ② "없는 숫자예요" | `relinkPeek`가 **모든 실패**(익명 로그인 미완료 401·통신·라이브러리 미로드)를 kind none으로 돌려 잘못 안내 | 로그인 뒤 확인, 실패 종류별 문구, peek는 로그인 없이 응답(함수 로그 남김) |
| 푸시 안 옴 ① | 새 방 구성원인데 구독 행 0 → send-push `no_subscription`. 같은 폰의 구독 행이 옛 방에 묶여 endpoint 유니크 충돌 → 옛 방 행 UPDATE가 RLS에 막혀 조용히 실패 | 빠질 때 구독 행 삭제(detach·move), 옛 행 수동 삭제 |
| 푸시 안 옴 ② (재설치하면 됨) | 아이폰 홈 화면 앱이 안 꺼져 저장이 재시도되지 않음 + 재설치로 권한 초기화 | 앞으로 올 때 resync, 켜기/끄기 줄, last_seen_at 기록 |
| 알림 설정이 주 간병인에게만 보임 | vPushRow가 vFamily에만 | 주 관리자=역할 관리 패널 안, 나머지=가족 화면 맨 아래 카드 |
| 승격했는데 화면이 안 바뀜 | 바뀌긴 함(4초 내). 주 관리자 "페이지"가 따로 없고 띠 한 줄+버튼이라 못 느낌 | 방안 3가지 제안, 미결 |
| ICS 깨짐·Deno 번들 실패 | `.join("\n")` 이스케이프, 75옥텟 접기 누락 | 접기 구현 |
| rest 단계 덮어쓰기 | 배열 통째 update 경쟁 | `rest_set_step` jsonb_set RPC |
| 토스트에 이름이 바뀌어 보임 | esc()를 안 거치는 문장에서 '순자'·'영수'가 호칭 치환됨(프로토타입 규칙) | 알려진 한계, 파일럿 가족 이름에 해당하면 손봄 |
| 테스트 이름 | '영수'·'순자'·'엄마'·'아빠'가 들어간 이름은 치환되니 테스트 데이터에 쓰지 않는다 | |
| 뷰가 다른 가족방 행까지 돌려줌 | `create view` 기본은 소유자(postgres) 권한이라 RLS 우회 | 뷰는 반드시 `security_invoker=true` + anon 권한 회수 (0023 7번) |
| 새 핸들러가 안 먹음 | 같은 `case '이름'`이 이미 있어 뒤 것이 죽은 코드 (card-save) | 새 data-act 는 grep 으로 겹침 확인 뒤 붙인다 |
| 아이폰 홈 화면 앱 맨 아래가 탭 바 근처에서 잘림(11-28) | 스크롤 영역이 탭 바 위에서 고정 102px 만 내려가 탭 바(이름 두 줄이면 90)+아래 여백(안전 34+4)을 못 덮음 | 실사용은 탭 바를 #app 맨 아래 absolute 로 띄우고 스크롤 영역을 틀 끝까지(padding 150+안전 여백), 가족 탭 이름은 한 줄('마음'). 원인 확인은 숨은 측정 표시(캡처)로 |
| 공개 앱 키로 예약 작업·알림 함수를 누구나 호출 가능(11-30 점검) | 기본 권한(anon·authenticated EXECUTE) 남음 — push_no_news(2) 로 모든 가족에 가짜 밤 무소식, notify_push 로 가짜 도와주세요 | 0040: 연결 함수 7개 security definer → 8개 함수 권한 회수, 두 계정 시험 |
| 알림을 껐는데 폰 알림이 옴·첫 설정 '알림 받기'가 안 끝남(12-20) | ① checkAlarms 의 폰 알림이 S.pushOff 를 안 봄 ② Push.enable 이 serviceWorker.ready 를 제한 없이 기다림(sw 설치는 파일 하나만 실패해도 통째로 실패) ③ 자동 등록 중 끄면 늦게 끝난 저장이 '끔'을 덮어씀 | push.js 단계별 시간 제한·off 표시로 되돌림, 끄기는 서버 먼저, sw 는 CORE 만 설치 조건. pushState: on·off·fail(확인 못 함)·undefined(확인 중) |
| '알림 받기'가 안 되고 문구도 안 보임(12-20, Z플립8·삼성 인터넷) | 멈춘 곳 = 폰의 허용 창(requestPermission 이 창도 안 띄우고 답도 안 함, 사용자 확인). 폰·브라우저 쪽 문제로 보이나 까닭은 미확정. 안 보인 까닭: ① .toast 50 이 .inapp 60 뒤에 가려짐 ② 40초 뒤 3초만 떴다 사라짐 | .toast 70, S.pushWhy 로 까닭을 버튼 옆에 남김, 허용 창은 6초 뒤 안내. 끝의 '안내 1~6' = 허용 창·준비·알림 서비스 무응답·연결 실패·저장·전체 지연 |
| 삼성 인터넷으로 설치한 앱만 허용 창이 안 뜸(12-20, 유력) | 삼성 인터넷 쪽 결함 보고: requestPermission Promise 가 끝나지 않고 창도 안 뜸, 권한을 손으로 켜도 설치한 앱에는 알림이 안 온다는 보고(One UI 9·Android 17). github.com/SamsungInternet/support/issues/123 의 11-21 댓글. 크롬으로 설치하면 된다고 함. 이 폰에서 크롬 확인은 아직 | push.js askPermission(): 콜백·0.5초 확인·삼성은 3초 뒤 구독 시도. 안내 1 은 크롬 설치로. '켰어요'가 떠도 실제 수신은 따로 확인할 것 |
| 할 일 시간 안내 창이 모양 없이 작은 글자로 나옴(12-20) | 11-14 v3 화면 이식 때 .hask CSS 기본 규칙이 통째로 빠짐(움직임 규칙만 남음) | 팀 포스터 시안 파일에서 되살림. 팀 파일로 CSS 를 바꿀 때 지워지는 규칙을 쓰는 화면이 남았는지 확인 |
| 초대 발급 실패 invites_role_check | role 체크 제약에 새 값이 없음 | 값 추가는 제약도 같이 (0023 6번) |

## 5. 서버 구조 요점 (헤매지 않기)
- 테이블: rooms, members(role·expires_at·last_seen_at·sos_first), tasks, task_done, moods, sos, slots, care_card, cheers, rest_requests, push_subscriptions(endpoint 유니크, member_id cascade), notification_log(dedupe_key), invites, relink_codes, card_links, calendar_feeds. 모두 room_id·uuid·timestamptz.
- RLS 함수: `my_room_ids()`(만료 제외), `my_role()`, `my_primary_room()`(primary·admin), `can_edit()`(+family), `room_members()`(번호 가림). moods·sos insert는 primary 전용 — 구성원 insert 정책을 추가하면 무효가 된다.
- Edge: invite-issue, invite-accept(이름 구분·ask_move·move·구독 행 정리·로그), relink(peek는 무인증), card-share, calendar-feed(no-verify-jwt, `/<code>.ics`), send-push(no-verify-jwt, `x-push-secret`, 이벤트별 수신자·문구·dedupe, `alive()`).
- 푸시 경로: DB 트리거 → `notify_push(event, room, record)` → pg_net(Vault 비밀) → send-push → notification_log(결과: sent / no_subscription / duplicate / failed:코드). 진단은 `notification_log`와 `net._http_response`로 한다(Edge 로그는 MCP 권한 없음, 대시보드에서만).
- cron(UTC): sos-no-response(1분), task-alarm(*/5), no-news-first(*/5), no-news-me1(*/5, 방 시각−30분), no-news-me2(30 12=KST21:30), no-news-second(0 13=KST22), day-roll(0 15=KST0), cleanup(0 19=KST4, 90일 로그·dead 구독·만료 코드·cron 기록 7일), daily-expiry(*/5). "오늘"은 `(now() at time zone 'Asia/Seoul')::date`.
- Realtime: 테이블마다 채널 하나(한 채널에 여러 바인딩 묶으면 이벤트가 안 온다). 토큰 갱신 시 `realtime.setAuth`. minds 도 채널에 포함.
- 특이사항(2026-11-14): `care_notes`(room_id, member_id, body≤500, created_at; select 전원·insert can_edit·delete 본인; realtime, 푸시 없음). 화면은 돌봄 카드 맨 위 `vNotes()`(E안). 돌봄일기 자리의 첫 형태 — 사용자가 "돌봄일기"를 다시 설명하면 여기에 붙인다.
- R2 추가: `minds`(room_id, member_id, day, v 0~1, note, share; unique(room_id, day), primary 만 insert/update) → 화면은 `minds_shared` 뷰(security_invoker, share=false 한 마디 가림)로만 읽는다. 트리거 `minds_push` → 'minds.insert'(share+note 때만) → 가족 전원. `push_no_news` 는 오늘 minds 없음 기준. invites.role 체크에 admin.

## 6. 작업 도구와 방법 (검증된 것)
- **DB**: 스크래치패드 `dbtool/run.js "C:/github_Gyeotae" sql "<쿼리>"` / `apply <파일>`. 여러 문장은 한 트랜잭션이라 pg_net 응답·트리거 결과는 **다음 호출**에서 본다. `format('… %s', …) as line` + `grep '"line"'`로 읽기 좋게. SQL 쓰기 중 분류기가 막으면(공유 자원 수정) 사용자에게 SQL을 주고 직접 실행하게 한다.
- **함수 배포**: `npx -y supabase@latest functions deploy <fn> [--no-verify-jwt] --remote=iopooykizpovoofzejbn --yes` — **한 번에 하나씩**(여러 개 묶으면 거부). `--yes` 없으면 에이전트 모드라 멈춘다.
- **배포 확인**: 푸시 뒤 `curl https://gyeotae-lake.vercel.app/<파일>?v=$RANDOM | grep -c <새 문자열>`을 10초 간격 백그라운드 루프. Vercel MCP는 팀 범위 권한이 끊겨 쓰지 못한다.
- **브라우저 테스트**: 미리보기 서버 `static`(5173). 2026-11-14 에는 `localhost`(주 간병인)+`127.0.0.2`(가족) 조합이 됐고 `127.0.0.1` 은 거부됐다. 루프백 원점 `127.0.0.N:5173`마다 **다른 익명 계정**이 된다 — 가족 여러 명 시나리오에 사용(허용된 N은 1~24 정도, 거부되면 localhost). 설치 안내 시트는 `[data-act=install-skip]` 클릭. 테스트 방은 `DB.ensureRoom()`·`DB.issueInvite()`로 만들고 끝나면 SQL로 삭제. 브라우저 창 캡처(screenshot)는 자주 멈춘다 — 시안은 헤드리스 크롬으로.
- **헤드리스 렌더**: `"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --no-first-run --user-data-dir=<임시> --virtual-time-budget=8000 --window-size=440,880 --screenshot=<png> "file:///<html>?only=<id>"`. 구글 폰트(Noto Emoji 등) 로드됨. 진입 애니메이션은 `*{animation:none!important}` 주입.
- **패치 방식**: 한국어가 든 치환은 `node -e`보다 스크립트 파일(Write) + `edit(file,[[old,new]])` 패턴이 안전. index.html은 `<script>` 블록을 `new Function`으로 파싱 검사. 긴 문서 추가는 heredoc `cat >> file <<'EOF'`.
- **Word 문서**: 스크래치패드 `docxbuild`(docx npm). 이미지 전달은 SendUserFile(ASCII 파일명이 안전).
- 아티팩트 시안: 플랫 스타일이면 라이트 단일 테마로 발행해도 됨. `<title>`은 이름, 설명은 description.

## 7. 디자인 원칙 (현재 확정안 기준)
- **R2 뒤 기준은 팀원 v2_3 토큰·화면 그대로.** 가족 화면을 따로 그리지 않는다 — 같은 함수 안에서 `FAMV()`로 문구·버튼만 바꾼다. 저장 이미지는 시안 `docs/redesign-r1/card-save/review4.html` 5번 모양(머리 띠·구역·119 바닥), 미리보기 시트는 B.
- 프로토타입 말투·구조 유지. 어르신 화면은 글자 크게, 그림 해석이 필요 없게. 평면(그림자·그라데이션 없음)이 R1 방향이었으나, 팀원 안의 하늘(그라데이션)을 쉼에 채용하는 시안이 나왔으므로 **최종은 사용자 선택 뒤 redesign.md에 기록된 것**을 따른다.
- 할 일 종류 6종과 색: med #D9705F · meal #6FA86E · walk #3F9DB3 · hosp #C95F93 · sleep #6B66A6 · etc #A8935C. 아이콘은 기본형 이모지(💊🍚🚶🏥🌙📌)를 Noto Emoji 평면 글꼴로, 흰 바탕+색 테두리 동그라미.
- 팀원 토큰(v2_3): accent #1E6B66, bg #F7F4EE, line #E7E1D6, warm #FFF6E4/#F0DDB4/#6B4A12. 팀원 안과 섞을 때는 **팀원 파라미터(색·슬라이더·하늘 그리기 코드)를 그대로** 쓴다 — 비슷하게 새로 그리면 이질감이 난다(2026-11-12 피드백).
- 간병인 본인 상태 팝업: 가운데 카드, "본인의 상태는 어떤가요?" / 좋아요·안 좋아요 / 이대로 보내기, 건너뛰기 줄 작게.

- **목소리(11-17, ADR-020)**: 실사용 간병일지·안부·마음 날씨 한 마디의 '말로 …' = 녹음(MediaRecorder, mp4 우선, 1분). 버킷 voices(비공개), 칸 voice_path·voice_sec, 정책은 objects.name 으로 적을 것(하위 질의에서 name 이 members.name 으로 읽힌 버그), my_room_ids() 는 `as t(rid)` 로. 마음 날씨 목소리는 minds_shared 뷰·Storage 정책 둘 다 share 로 가림. 90일 정리 voice-cleanup(KST 04:20). ?demo·이름 칸은 받아 적기.
- **하단 탭 바·가족 탭(11-17, 팀 v3_5 `docs/team/곁에 프로토타입 v3_5 하단 배너 및 설정 수정.html`)**: 탭 바 CSS 는 팀 파일 그대로(유리 캡슐 .22·blur16, 노란 두 겹 동그라미 navSlide, ＋52px, 돌봄카드 흰 글자, 내용 깔기 -102/140). 실사용은 아래 여백 안전 여백+12px, 토스트 114px(실사용 96px+안전 여백). 맨 오른쪽 탭 = **가족**(ICON.fam), 설정은 가족 탭 오른쪽 위 톱니(.set-gear, set-open) → 시트 vSetSheet/vKidSetSheet(글자 크기·알림·사용법/엄마 화면·다시 연결·개인정보·처음부터). 팀 파일의 나머지(유리 토스트·당겨서 새로고침·상단 배너·부탁 취소·구름 흐름)는 미적용.

- **접근성(12-20, 되돌림)**: 4d7aee7 의 초점 되찾기·Esc·안내 읽기·입력 칸 이름표·가족 소식 띠 버튼 나눔은 사용자 요청으로 되돌렸다. 다시 넣자는 말이 있기 전에는 넣지 않는다. 고장 수정 3가지는 살림: .hask 모양, .sh-hd span:not(.av), 쓰던 글 유지(입력할 때마다 S.mindNoteDraft·S.diaryDraft 에 담음. 쓰던 자리·키보드는 다시 그리면 닫힐 수 있음).

## 8. 미결 (사용자 결정 대기)
- R1 은 R2 로 대체(보류). **주 간병인 홈 도와주세요 버튼 위치**(v2_3 에 없음 — 확인 시트·SOS 화면·가족 카드는 살아 있고 진입만 없음, 시안 필요). 돌봄일기(돌봄 카드 쪽에 작게, 사용자 설명 대기). `?demo` 처리(live만 권장).
- 주 관리자 화면 방안(관리 카드 맨 위 / 4탭 / 표시 강화). 같은 번호 재가입 → 기존 행 붙이기. 익명 계정 30일 정리 cron. 당겨서 새로고침. 운영자 페이지(11-16 1단계 읽기 전용 배포: 999999 → /admin.html 운영자 로그인. 남은 것 admin-design.md 맨 위). 가족방 닫기→30일 뒤 삭제. Pro 플랜·백업. 동의서 원본(Docs)에 캘린더·푸시 문장.

## 9. 문서 지도
CLAUDE.md(규칙) → 이 문서 → brd.md(무엇·왜, 1차 변경 표·즉시 알림 표) → cps.md → design.md(데이터·화면·API·cron) → permissions.md(권한표) → redesign.md(R1) → plan.md/todo.md(단계·미결) → test.md(통과 기준) → adr.md(결정 이유) → log.md(날짜별). 참고: stack.md, device-test.md, admin-design.md, calendar-feed-design.md, privacy.html, docs/redesign-r1(시안·이미지), docs/team(팀원 프로토타입).
